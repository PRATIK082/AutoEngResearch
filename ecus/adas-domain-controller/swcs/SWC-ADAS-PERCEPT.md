# SWC-ADAS-PERCEPT: Perception and Sensor Fusion

**SWC ID:** SWC-ADAS-PERCEPT  
**Runs on:** ECU-ADAS-DC ([README](../README.md), [architecture](../architecture.md), [working concept](../working-concept.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

SWC-ADAS-PERCEPT is the perception and sensor-fusion software component of the ADAS/AD domain controller (`ECU-ADAS-DC`). It ingests camera, radar, LiDAR and ultrasonic sensor data on a common time base, runs detection and object tracking (a Kalman-filter tracker is used as the illustrative algorithm), fuses the modalities into a timestamped environment model, monitors sensor health, and reports degradation and SOTIF triggering conditions to the planner. The domain context is in the [ADAS/AD domain README](../../../book/02-domains/adas/README.md); safety, security and SOTIF context are in its sections 5.1 and 5.2.

## 1. Purpose and Responsibilities

SWC-ADAS-PERCEPT owns the perception pipeline from the time-aligned sensor boundary to the fused environment-model service consumed by [SWC-ADAS-PLAN](SWC-ADAS-PLAN.md).

**In scope**

- Sensor data ingestion for camera frames, radar detections or objects, LiDAR point clouds, and ultrasonic ranges, including timestamp extraction and freshness checks.
- Alignment of all modalities to the controller time base distributed with gPTP / IEEE 802.1AS and the AUTOSAR Adaptive Time Synchronization functional cluster ([IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/), [AUTOSAR Time Synchronization over Ethernet](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), accessed 2026-12-25).
- Object detection and tracking across modalities, track association and gating, and Kalman-filter state estimation per track as an illustrative algorithm ([Kalman filter overview](https://en.wikipedia.org/wiki/Kalman_filter), [Kalman 1960, DOI 10.1115/1.3662552](https://doi.org/10.1115/1.3662552), accessed 2026-12-25).
- Cross-modality plausibility checks, sensor health supervision (liveness, timeout, E2E, blockage, glare, calibration validity), degradation state, and SOTIF triggering-condition flags.
- Publication of `FusedEnvironmentModel` and `SensorHealthStatus` services with timestamps, covariance, validity and E2E protection.

**Out of scope**

- Behaviour planning, trajectory generation, AEB/ACC/LKA request generation and the independent safety limit monitor (owned by [SWC-ADAS-PLAN](SWC-ADAS-PLAN.md) and the safety island; see [architecture](../architecture.md)).
- Driver monitoring, gaze and fatigue classification (owned by [SWC-ADAS-DMS](SWC-ADAS-DMS.md)).
- Vehicle-bus acquisition, motion-request arbitration and the actuator firewall (owned by [SWC-ADAS-VIF](SWC-ADAS-VIF.md)).
- Sensor cleaning, heating and washer actuation (requested from the body/zonal controller via SWC-ADAS-VIF; see [body domain](../../../book/02-domains/body/README.md)).
- Sensor firmware, raw driver development and serial-deserialiser configuration (platform BSP and sensor supplier responsibility).

**Upstream context.** The [ADAS domain README](../../../book/02-domains/adas/README.md) defines the perception, fusion, health and degradation functions and notes that no `REQ-ADAS-*` block is yet allocated there. This page therefore allocates the SWC block `REQ-ADAS-PERCEPT-001..012`, `SCN-ADAS-PERCEPT-001..008`, `UC-ADAS-PERCEPT-001..004` and `IF-ADAS-PERCEPT-001..009` for the ECU layer and traces to the domain README until a feature-level spec exists in `specs/`. All ASIL allocations below are **illustrative engineering assumptions pending the vehicle HARA** (ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25); they follow the public practice summarised in the domain README where perception is commonly developed to QM-ASIL B.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-CamFrames | IF-ADAS-PERCEPT-001 `CameraFrameSet` (frame ID, camera ID, capture timestamp, exposure metadata, image buffer reference, CRC/integrity status) | Camera drivers / IO via MIPI CSI-2 or GMSL links | Per frame, 10-30 fps per camera (illustrative) | Timeout 100 ms (illustrative); invalid stream marks that camera unavailable. CSI-2 is the MIPI camera serial interface standard ([MIPI CSI-2](https://www.mipi.org/specifications/csi-2), accessed 2026-12-25) |
| P-RadarObjects | IF-ADAS-PERCEPT-002 `RadarDetectionSet` (sensor ID, detection ID, range, azimuth, elevation, radial velocity, RCS, timestamp, validity) | Radar ECUs via CAN FD or Automotive Ethernet | 20 ms (illustrative) | Timeout 60 ms (illustrative); E2E profile per AUTOSAR E2E ([AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-25) |
| P-LidarPoints | IF-ADAS-PERCEPT-003 `LidarPointCloud` (sensor ID, frame ID, timestamp, point coordinates, intensity, return metadata) | LiDAR sensors via 1000BASE-T1 Automotive Ethernet | 10-20 Hz (illustrative) | Timeout 150 ms (illustrative); configured over UDP/TSN with gPTP timestamp |
| P-UltrasonicRanges | IF-ADAS-PERCEPT-004 `UltrasonicRangeSet` (sensor ID, distance, echo confidence, timestamp, validity) | Parking ECU via CAN FD or vehicle interface | 20-50 ms (illustrative) | Timeout 150 ms (illustrative); used for close-range and parking perception only |
| P-TimeBase | IF-ADAS-PERCEPT-005 `TimeBaseStatus` (gPTP/local time, offset, drift estimate, sync quality, grandmaster ID) | Platform Time Synchronization / Ethernet stack | 125 ms sync interval (illustrative gPTP default) | If sync quality is invalid beyond timeout, perception enters Degraded or Fault (section 3); gPTP per IEEE 802.1AS |
| P-EgoMotion | IF-ADAS-PERCEPT-006 `VehicleMotionState` (speed, yaw rate, steering angle, wheel speeds, longitudinal/lateral acceleration, validity, timestamp) | SWC-ADAS-VIF | 10 ms (illustrative) | Timeout 30 ms (illustrative); used for ego-motion compensation, track prediction and sensor alignment |
| P-Calibration | IF-ADAS-PERCEPT-009 `PerceptionConfiguration` (extrinsic/intrinsic calibration, model and label-set version, thresholds, calibration validity flag, signature status) | Platform Persistency / UCM via Adaptive AUTOSAR | Startup, service routine and update | Signed/verified configuration; mismatch or missing calibration blocks Nominal state (REQ-ADAS-PERCEPT-010) |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-FusedEnvironmentModel | IF-ADAS-PERCEPT-007 `FusedEnvironmentModel` (cycle counter, timestamp, object list with pose, velocity, covariance, classification, track age, free-space and lane descriptors, ego-motion used, health/confidence, ODD flags, E2E) | SWC-ADAS-PLAN and safety-island monitor via `ara::com` service | 50 ms cyclic (20 Hz, illustrative) | Timeout 100 ms (illustrative); E2E protected; safe default on invalid = no valid model / feature unavailable |
| P-SensorHealth | IF-ADAS-PERCEPT-008 `SensorHealthStatus` (per-sensor health, blocked/dazzled/calibration flags, active degradation level, SOTIF trigger flags, DTC requests, timestamp) | SWC-ADAS-PLAN, SWC-ADAS-VIF (for HMI and diagnostics), platform diagnostics | 100 ms cyclic and on change (illustrative) | Timeout 300 ms (illustrative); default = degraded, no confidence |

## 3. Internal Behaviour and State Machine

**Functional submodules**

| Submodule | Responsibility | Key input | Key output |
|---|---|---|---|
| Sensor ingestion and time alignment | Receive sensor streams, validate E2E/CRC and sequence, extract capture timestamps, align to the controller time base and drop stale frames | IF-001..006 | Timestamped `SensorSample` records, validity flags |
| Detection and tracking | Run modality-specific detection (camera boxes, radar clusters, LiDAR boxes, ultrasonic obstacles), associate detections to existing tracks with gating, and update each track with a Kalman filter (illustrative) | Timestamped samples | Track list with state, covariance and age |
| Fusion and plausibility | Fuse object tracks and free-space evidence, apply cross-modality corroboration, suppress or flag unsupported hypotheses, produce the environment model | Tracks, ego-motion | `FusedEnvironmentModel` |
| Sensor health and degradation | Monitor liveness, timeout, E2E, blockage, glare, field-of-view occlusion and calibration validity; debounce anomalies; select the active degradation level and SOTIF trigger flags | Validity flags, health indicators | `SensorHealthStatus`, state-machine transitions |
| Configuration and calibration | Load signed calibration/model versions, verify version continuity and validity at startup, during update and after service routines | IF-009 | `calibrationValid`, version IDs, DTC requests |

**Sensor fusion pipeline (illustrative).** The full block diagram is in [architecture.md section 5](../architecture.md). The intended data flow is: camera detections provide classification and lateral position, radar provides range and radial velocity, LiDAR provides 3D geometry and free space, ultrasonic provides close-range occupancy for parking, and ego-motion aligns them across time. A constant-velocity or constant-acceleration Kalman filter per track is illustrative only; production algorithms, sensor sets and tuning are OEM-specific.

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Standby: self-test pass and calibration valid
    Init --> Fault: self-test fail or calibration invalid
    Standby --> Nominal: time sync valid and required sensors healthy
    Nominal --> Degraded: sensor anomaly persists beyond debounce
    Degraded --> Nominal: health restored for recovery time
    Degraded --> Fault: no usable modality or fused model invalid
    Nominal --> Fault: time sync lost beyond timeout
    Fault --> Init: reset or service calibration
```

| State | Meaning | Entry guards | Exit conditions |
|---|---|---|---|
| Init | Load configuration, verify calibration/model signature, run built-in self-test and sensor liveness check | Power-on or reset | Self-test and calibration pass -> Standby; failure -> Fault |
| Standby | Sensors are being acquired and time-aligned; no fused model is published as valid | Init complete | Time base valid and at least the configured minimum sensor set healthy -> Nominal |
| Nominal | Full perception and fusion active; `FusedEnvironmentModel` published with valid confidence | Sensor health score above threshold; time sync valid; calibration valid | Sensor anomaly for longer than its debounce (per modality, illustrative 200-500 ms) -> Degraded; time sync lost beyond timeout (illustrative 150 ms) -> Fault |
| Degraded | Remaining healthy modalities continue within a reduced performance envelope; health flags and reduced ODD are published; planning is requested to restrict the feature | Any modality degraded, blocked, dazzled or timing quality reduced | All affected modalities healthy for the recovery time with hysteresis (illustrative 1 s) -> Nominal; no usable modality or fused model invalid -> Fault |
| Fault | No valid fused model; output marked invalid; DTC requested; recovery requires reset or service | Persistent loss of time base, no usable modality, self-test failure or invalid calibration | Reset and successful Init -> Standby/Init path; service calibration may be required |

**Debounce and timeout rules (illustrative).** A single invalid frame does not change the state: a sensor must fail validity or timing checks for a configured debounce window (for example 200-500 ms depending on modality) before it is declared degraded. Recovery requires a stable valid period (for example 1 s) to avoid chattering. Time-base loss beyond the configured timeout (for example 150 ms) invalidates timestamp alignment and forces Fault because unaligned multi-sensor fusion is not trustworthy. Exact values must be derived from HARA/FTTI and sensor specifications.

## 4. Sequence Diagram

The sequence shows a nominal perception cycle and the health/degradation branch. It corresponds to UC-ADAS-PERCEPT-001 and UC-ADAS-PERCEPT-002.

```mermaid
sequenceDiagram
    autonumber
    participant S as Sensors camera radar LiDAR ultrasonic
    participant T as Time sync and platform drivers
    participant P as SWC-ADAS-PERCEPT
    participant F as Detection tracking and fusion
    participant H as Sensor health monitor
    participant L as SWC-ADAS-PLAN
    S->>T: Frames and detections with device timestamps
    T->>P: Time-aligned samples and gPTP status
    P->>P: Check E2E sequence and freshness
    P->>F: Valid samples and ego-motion
    F->>F: Detect associate and Kalman update tracks
    F->>H: Track quality and sensor validity flags
    H->>H: Debounce and compute health score
    H->>P: Modality health and degradation level
    P->>L: FusedEnvironmentModel with covariance and ODD flags
    P->>L: SensorHealthStatus and SOTIF trigger flags
    alt Health below threshold
        L->>P: Acknowledge reduced ODD and request restriction
    else Nominal
        L->>P: Continue feature operation
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ADAS-PERCEPT-001 | Normal sensor streams and valid time base during assisted driving | Ingest and timestamp -> detect and track -> fuse with plausibility -> publish `FusedEnvironmentModel` and health | Valid fused model at 20 Hz (illustrative); no DTC |
| UC-ADAS-PERCEPT-002 | Camera blocked, radar/LiDAR degraded, or time-sync quality reduced | Detect anomaly -> debounce -> select degraded subset -> publish reduced ODD and health flags -> request feature restriction | Degraded perception output with explicit validity; DTC requested; recovery when healthy |
| UC-ADAS-PERCEPT-003 | Unsupported or spoofed object hypothesis from one modality | Cross-check geometry and kinematics against other modalities -> reject or mark low confidence -> log security/health event | No high-confidence phantom track published; anomaly reported |
| UC-ADAS-PERCEPT-004 | Service calibration, windscreen replacement or software/model update | Load signed configuration -> verify calibration and model version -> pass self-test -> leave Fault/Init | Valid configuration active, or perception stays unavailable with DTC |

### UC-ADAS-PERCEPT-001: Produce fused environment model for assisted driving

- **Actor(s):** SWC-ADAS-PLAN (primary consumer); sensors and platform time sync (supporting).
- **Goal:** Deliver a time-aligned, plausible, E2E-protected environment model to planning at the agreed cycle.
- **Preconditions:** ECU initialised; calibration and model versions valid; time base quality valid; camera, radar and LiDAR streams healthy; vehicle in READY.
- **Trigger:** Cyclic 50 ms perception schedule (illustrative) during an active driving function.
- **Main Success Scenario:**
  1. PERCEPT receives sensor samples with device timestamps and validates E2E/sequence and freshness.
  2. The time-alignment stage converts timestamps to the controller time base and discards stale samples beyond the per-sensor limit.
  3. Detection and tracking associate detections to existing tracks (gating) and update track state with a Kalman filter (illustrative).
  4. Fusion applies cross-modality plausibility and publishes `FusedEnvironmentModel` with object states, covariance, confidence and ODD flags within the planning deadline.
  5. `SensorHealthStatus` reports all modalities nominal; no DTC is raised.
- **Alternative Scenarios:**
  - **A1 - Single sensor frame missing:** the sample is marked invalid; other modalities continue; if the gap exceeds debounce the Degraded transition is taken.
  - **A2 - High-track-load scene:** association/masking limits are applied within the WCET budget; tracks beyond capacity are reported with reduced confidence rather than overrunning the deadline.
- **Fault Scenarios:**
  - **F1 - Integrity check fails on a radar frame:** frame rejected, sensor anomaly counter incremented, DTC after debounce; output continues with remaining modalities.
  - **F2 - Planning does not receive a model within timeout:** consumer treats model invalid and withdraws the feature; PERCEPT reports the missed deadline to PHM.
- **Postconditions:**
  - Success: valid fused model delivered; consumers operate with known confidence.
  - Failure / degraded: explicit invalid or degraded flags; no silent stale data.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PERCEPT-001, REQ-ADAS-PERCEPT-002, REQ-ADAS-PERCEPT-003, REQ-ADAS-PERCEPT-008 | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-003 | HIL-PERCEPT-001, UT-PERCEPT-001, UT-PERCEPT-002 |
| REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-007 | SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006 | HIL-PERCEPT-002, HIL-PERCEPT-003, UT-PERCEPT-004 |

### UC-ADAS-PERCEPT-002: Degrade perception when a sensor is blocked or unavailable

- **Actor(s):** SWC-ADAS-PLAN, SWC-ADAS-VIF/HMI (warning path), platform diagnostics (supporting).
- **Goal:** Maintain a trustworthy reduced perception output and make the limitation visible to the safety chain instead of silently degrading.
- **Preconditions:** Perception in Nominal state; active or standby driving feature.
- **Trigger:** Camera blockage/glare, LiDAR/radar loss, sensor timeout, or reduced time-sync quality.
- **Main Success Scenario:**
  1. The health monitor detects the anomaly from validity, quality, plausibility or timeout indicators.
  2. The anomaly persists beyond the modality debounce; PERCEPT enters Degraded and selects the healthy modality subset.
  3. `FusedEnvironmentModel` is published with reduced ODD/confidence and the affected-sensor mask; `SensorHealthStatus` carries the degradation level and SOTIF trigger flag.
  4. PLAN restricts the feature or requests driver takeover; VIF/HMI may request a driver warning and service diagnostic DTC after confirmation.
  5. When the sensor recovers and stays healthy for the recovery time, PERCEPT returns to Nominal.
- **Alternative Scenarios:**
  - **A1 - Single dropped frame only:** debounce not exceeded; no state change; no DTC.
  - **A2 - Ultrasonic loss at highway speed:** close-range modality marked unavailable; parking functions unavailable; highway long-range fusion unaffected.
- **Fault Scenarios:**
  - **F1 - All long-range modalities lost:** Degraded -> Fault; no valid fused model; PLAN withdraws the feature; safety island fallback path handles takeover/MRM if applicable.
  - **F2 - Time sync lost while sensors still stream:** timestamps cannot be aligned; Fault after time-sync timeout; raw streams are not fused.
- **Postconditions:**
  - Success: degraded output and health flags delivered within the cycle; consumers see the limitation.
  - Failure / degraded: Fault and invalid output; DTC requested; recovery only through validated Init/Standby/Nominal path.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-007, REQ-ADAS-PERCEPT-008 | SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006 | HIL-PERCEPT-002, HIL-PERCEPT-003, SIL-PERCEPT-001 |
| REQ-ADAS-PERCEPT-001, REQ-ADAS-PERCEPT-011 | SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-006 | HIL-PERCEPT-002, IT-PERCEPT-003 |
| REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-008, REQ-ADAS-PERCEPT-012 | SCN-ADAS-PERCEPT-008 | HIL-PERCEPT-006, HIL-PERCEPT-001 |

### UC-ADAS-PERCEPT-003: Reject implausible or spoofed target and report sensor anomaly

- **Actor(s):** SWC-ADAS-PLAN (consumer), security/health monitoring, diagnostics (supporting).
- **Goal:** Prevent a single-modality phantom or corrupted input from becoming a high-confidence object that could trigger a false intervention.
- **Preconditions:** At least two modalities active; cross-modality plausibility configured; perception in Nominal or Degraded state.
- **Trigger:** A camera-only object or projected phantom target, a corrupted radar/LiDAR frame, or a kinematic inconsistency across modalities.
- **Main Success Scenario:**
  1. The ingestion stage verifies integrity/sequence checks where the transport supports them.
  2. Fusion compares the hypothesis against independent geometry/kinematics evidence and configured corroboration rules.
  3. An unsupported single-modality hypothesis is rejected or marked low confidence; it is not published as a confirmed high-confidence object.
  4. PERCEPT increments the anomaly counter, raises a SOTIF/security event to health and diagnostics, and keeps the fused output otherwise stable.
- **Alternative Scenarios:**
  - **A1 - Real object seen by one modality during sensor degradation:** hypothesis is retained with low confidence and an explicit single-modality flag so PLAN can apply conservative limits.
  - **A2 - Transient inconsistency:** dropped after the next fusion cycle without state change.
- **Fault Scenarios:**
  - **F1 - Repeated spoofing/phantom pattern:** anomaly count crosses the security threshold; DTC/security event logged and sensor flagged untrusted; feature restriction reported.
  - **F2 - Corruption passes transport check but fails physical plausibility:** gating rejects impossible motion; event logged; track deleted.
- **Postconditions:**
  - Success: no false high-confidence object; SOTIF/security event visible to the safety chain.
  - Failure / degraded: if corroboration is impossible because all other modalities are unavailable, the affected sensor is marked low-confidence/degraded rather than trusted blindly.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PERCEPT-003, REQ-ADAS-PERCEPT-004, REQ-ADAS-PERCEPT-009 | SCN-ADAS-PERCEPT-005, SCN-ADAS-PERCEPT-003 | HIL-PERCEPT-004, SEC-PERCEPT-001, UT-PERCEPT-003 |
| REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-011 | SCN-ADAS-PERCEPT-005 | HIL-PERCEPT-004, IT-PERCEPT-003 |

### UC-ADAS-PERCEPT-004: Validate calibration and model versions after service or update

- **Actor(s):** Service tester via UDS routine (primary trigger), platform UCM/persistency, diagnostics.
- **Goal:** Ensure only an approved calibration and model combination produces a trusted environment model.
- **Preconditions:** Vehicle stationary; ECU in Init or Standby; calibration/model package signed and available.
- **Trigger:** Startup, windscreen/bumper repair, camera/LiDAR re-alignment routine, or OTA activation.
- **Main Success Scenario:**
  1. PERCEPT loads the calibration and model metadata (IF-ADAS-PERCEPT-009) and verifies signature and version compatibility.
  2. Calibration validity flags and expected sensor geometry are checked; self-test runs.
  3. On success PERCEPT leaves Init for Standby/Nominal when the sensor set is healthy; the calibration-valid flag and version are reported.
  4. An authorised 0x31 alignment routine may update calibration and re-run validation; a failed routine keeps feature activation blocked.
- **Alternative Scenarios:**
  - **A1 - Update rollback:** previous approved calibration/model triple remains active; PERCEPT continues with the prior valid combination.
  - **A2 - New model but old calibration set:** version compatibility check rejects the combination until both are from an approved release.
- **Fault Scenarios:**
  - **F1 - Signature or CRC invalid:** configuration rejected; perception stays in Fault; DTC stored; feature unavailable.
  - **F2 - Calibration drift/out-of-range after repair:** validity flag false; perception unavailable until service alignment passes.
- **Postconditions:**
  - Success: only validated calibration/model active and reported.
  - Failure / degraded: Fault and feature unavailable; diagnostic routine and DTC available.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PERCEPT-009, REQ-ADAS-PERCEPT-010, REQ-ADAS-PERCEPT-011 | SCN-ADAS-PERCEPT-007 | HIL-PERCEPT-005, IT-PERCEPT-003, UT-PERCEPT-005 |
| REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006 | SCN-ADAS-PERCEPT-007 | HIL-PERCEPT-005 |

## 6. Requirements

All ASIL entries are illustrative allocations pending the vehicle HARA; they are not a claim of compliance. `Source` entries cite the originating domain context, standard or explicit engineering assumption.

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-ADAS-PERCEPT-001 | Multi-modal ingestion and timestamping | SWC-ADAS-PERCEPT shall ingest camera, radar, LiDAR and ultrasonic data, verify stream integrity and sequence where supported, attach a controller time-base timestamp, and mark samples older than the configured per-modality age limit as invalid. | Fusion needs a consistent, fresh picture across heterogeneous sensors; stale samples can create phantom or lagging tracks. | B | ADAS domain README section 3 (perception functions); engineering assumption (illustrative ASIL pending HARA) | Test: HIL time-stamp injection, SIL unit test | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-006 | Draft |
| REQ-ADAS-PERCEPT-002 | Time alignment and sync supervision | SWC-ADAS-PERCEPT shall align sensor timestamps to the controller time base distributed by gPTP / AUTOSAR Time Synchronization, shall keep residual alignment error within 10 ms (illustrative), and shall declare perception invalid if time-sync quality is lost beyond the configured timeout (150 ms, illustrative). | Multi-sensor fusion depends on a common time base; misalignment is a SOTIF-relevant functional insufficiency, not only a hardware fault. | B | IEEE 802.1AS; AUTOSAR Time Sync over Ethernet; ISO 21448:2022; engineering assumption | Test: HIL clock-offset sweep, timing analysis | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-002 | Draft |
| REQ-ADAS-PERCEPT-003 | Detection, tracking and fusion | SWC-ADAS-PERCEPT shall detect and associate objects across active modalities and maintain a track state estimate (Kalman filter illustrative) with position, velocity, covariance, classification, track age and confidence, publishing the fused result at 50 ms (illustrative). | Provides the environment model used by planning and active-safety functions. | B | ADAS domain README section 3 (sensor fusion and world model); Kalman filter reference (illustrative algorithm) | Test: SIL with recorded sensor data, HIL scenario replay, unit test | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-003 | Draft |
| REQ-ADAS-PERCEPT-004 | Cross-modality plausibility and phantom rejection | SWC-ADAS-PERCEPT shall check object hypotheses for cross-modality plausibility and kinematic consistency and shall not publish a confirmed high-confidence object that is supported only by a single unverified modality when corroboration is configured; it shall flag or reject implausible hypotheses and report the anomaly. | Reduces false-positive interventions from sensor limitations or spoofing/phantom attacks; supports SOTIF and security. | B | ISO 21448:2022; ADAS domain README sections 5.1 and 5.2; Phantom of the ADAS (ACM CCS 2020) | Test: HIL phantom-target and spoof injection, SIL unit test | SCN-ADAS-PERCEPT-003, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-005 | Draft |
| REQ-ADAS-PERCEPT-005 | Sensor health supervision | SWC-ADAS-PERCEPT shall monitor each sensor for liveness, timeout, E2E/CRC failure, blockage, glare, field-of-view occlusion and calibration validity, debounce anomalies, and expose per-sensor and per-modality health in `SensorHealthStatus`. | Degraded sensing must be detected and communicated so planning can restrict the feature within the safety budget. | B | ADAS domain README section 3 and 5.1; engineering assumption (debounce 200-500 ms illustrative) | Test: HIL fault injection, SIL unit test | SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-007 | Draft |
| REQ-ADAS-PERCEPT-006 | Degradation management | SWC-ADAS-PERCEPT shall continue operating with the remaining healthy modalities when one or more inputs degrade, shall mark the active degradation level and reduced ODD in its outputs, and shall enter Fault without a valid fused model when no usable modality or time base remains. | Graceful degradation preserves useful assistance while making the limitation explicit; avoids silent unsafe operation. | B | ADAS domain README section 5.1 degradation table; ISO 21448:2022 | Test: HIL sensor-loss and time-sync-loss tests, SIL | SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-008 | Draft |
| REQ-ADAS-PERCEPT-007 | SOTIF triggering-condition reporting | SWC-ADAS-PERCEPT shall detect and report configured SOTIF triggering conditions (for example fog/low-sun image quality loss, spray, blockage, heavy occlusion or out-of-distribution confidence drop) through health/confidence and ODD flags so that planning can reduce speed, restrict the ODD or withdraw. | ISO 21448 requires handling functional insufficiencies and triggering conditions even without a malfunction. | B | ISO 21448:2022; ADAS domain README section 5.1; TUV SUD SOTIF whitepaper | Test: HIL fog/glare/blockage scenario injection, SIL | SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006 | Draft |
| REQ-ADAS-PERCEPT-008 | Environment-model publication and freshness | SWC-ADAS-PERCEPT shall publish `FusedEnvironmentModel` at 50 ms (illustrative) with cycle counter, timestamp, validity, covariance, health/ODD flags and E2E protection, and shall not publish a stale model after its validity budget is exceeded; the consumer shall reject stale or E2E-failing output. | Planning and safety monitoring need fresh, integrity-protected data; stale perception is a safety hazard. | B | AUTOSAR E2E Protocol; ADAS domain README section 5.1; engineering assumption | Test: HIL interface timeout/E2E fault injection, integration test | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-003, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-008 | Draft |
| REQ-ADAS-PERCEPT-009 | Secure sensor input validation | SWC-ADAS-PERCEPT shall validate integrity/authenticity mechanisms available on each sensor link (E2E for CAN FD, authenticated or integrity-checked transport where supported), reject or flag corrupted/untrusted input, and record security-relevant sensor anomalies. | Sensor links and inputs are part of the ADAS attack surface (spoofing, blinding, tampering). | B | ISO/SAE 21434:2021; ADAS domain README section 5.2; AUTOSAR E2E Protocol | Test: HIL/SIL spoofing, corruption and replay tests; security review | SCN-ADAS-PERCEPT-005 | Draft |
| REQ-ADAS-PERCEPT-010 | Calibration and model version validation | SWC-ADAS-PERCEPT shall load signed calibration, model and label-set metadata, verify compatibility and signature, and keep perception unavailable or degraded with a DTC when calibration is missing, mismatched or invalid. | Wrong calibration/model versions can cause systematic perception errors; update and service changes must be gated. | B | ADAS domain README sections 5.3 and 5.4; UNECE R156 (EUR-Lex 2021/388); engineering assumption | Test: HIL/service routine test, SIL config-integrity test | SCN-ADAS-PERCEPT-007 | Draft |
| REQ-ADAS-PERCEPT-011 | Diagnostics and calibration routines | SWC-ADAS-PERCEPT shall report DTCs with freeze-frame context for persistent sensor timeout, E2E failure, blockage, invalid calibration and internal faults after debounce, and shall support UDS 0x19/0x22 and the 0x31 calibration/self-test routine through the platform diagnostic service without bypassing security access. | Supports workshop diagnosis, service calibration and fault healing; keeps diagnostic actions authenticated. | QM | ISO 14229-1:2026; ISO 13400-2:2025; ADAS domain README section 5.3 | Test: HIL UDS diagnostic test, integration test | SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-007 | Draft |
| REQ-ADAS-PERCEPT-012 | Timing budget and deadline supervision | SWC-ADAS-PERCEPT shall complete a perception cycle within the allocated 50 ms (illustrative) budget, report execution overruns or missed deadlines to Platform Health Management, and shall not block the time-critical fusion cycle on non-safety logging or QM work. | The sense-to-actuate chain has a bounded latency budget; overload must be detected rather than silently delaying safety outputs. | B | ADAS domain README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | Test: HIL load/overload test, timing analysis | SCN-ADAS-PERCEPT-008 | Draft |

### Scenario Records

#### SCN-ADAS-PERCEPT-001: Nominal synchronized multi-sensor fusion cycle

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-001 - Nominal synchronized multi-sensor fusion cycle.
- **Preconditions (Given):** ECU initialised in Nominal state; gPTP time base valid; camera, radar, LiDAR and ultrasonic streams healthy; calibration and model versions valid; vehicle in READY.
- **Trigger (When):** Cyclic 50 ms perception schedule (illustrative) runs during an active assisted-driving feature.
- **Expected Behavior (Then):** Samples are timestamp-aligned, E2E/sequence and freshness checks pass, tracks are associated and updated, `FusedEnvironmentModel` and nominal `SensorHealthStatus` are published within the deadline with valid E2E and no DTC.
- **Fault Injection:** None in the nominal case; the linked test also injects a duplicated and an out-of-order frame to check freshness and sequence handling.
- **Recovery:** Duplicate/out-of-order frames are discarded as invalid; the next valid cycle continues without state change.
- **Linked Requirements:** REQ-ADAS-PERCEPT-001, REQ-ADAS-PERCEPT-002, REQ-ADAS-PERCEPT-003, REQ-ADAS-PERCEPT-008.

#### SCN-ADAS-PERCEPT-002: Stale sensor frames and time-sync degradation

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-002 - Stale sensor frames and time-sync degradation.
- **Preconditions (Given):** Perception Nominal, active feature, streams healthy.
- **Trigger (When):** A camera frame and later a radar frame arrive with timestamps older than the age limit, and the gPTP sync quality degrades or the time base is lost.
- **Expected Behavior (Then):** Stale samples are marked invalid and excluded; if the gap persists beyond debounce the affected modality is degraded and `SensorHealthStatus` is updated; if time sync is lost beyond 150 ms (illustrative), perception enters Fault and publishes no valid model.
- **Fault Injection:** Forced timestamp offsets, duplicated/reordered frames, gPTP grandmaster loss, clock drift beyond the alignment budget.
- **Recovery:** When valid fresh frames and gPTP sync return and remain stable for the recovery time, perception returns to Nominal; otherwise it stays Fault and a DTC is stored.
- **Linked Requirements:** REQ-ADAS-PERCEPT-001, REQ-ADAS-PERCEPT-002, REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-008.

#### SCN-ADAS-PERCEPT-003: Cut-in vehicle tracking across modalities

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-003 - Cut-in vehicle tracking across modalities.
- **Preconditions (Given):** Perception Nominal at highway speed (illustrative 100 km/h); lead vehicle tracked by camera and radar; LiDAR available.
- **Trigger (When):** A vehicle cuts into the ego lane at about 15 m (illustrative) and is detected first by radar, then by camera/LiDAR within two cycles.
- **Expected Behavior (Then):** Track association keeps a single consistent object identity, the Kalman prediction updates with the new measurements, cross-modality plausibility confirms the track, and covariance/confidence reflect the improved estimate; no duplicate confirmed tracks are published.
- **Fault Injection:** One delayed radar detection and one camera-only false detection near the cut-in position.
- **Recovery:** The delayed detection is discarded as stale; the camera-only hypothesis stays low-confidence until corroborated; normal tracking continues after valid measurements.
- **Linked Requirements:** REQ-ADAS-PERCEPT-003, REQ-ADAS-PERCEPT-004, REQ-ADAS-PERCEPT-008.

#### SCN-ADAS-PERCEPT-004: Camera blocked or dazzled while other modalities continue

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-004 - Camera blocked or dazzled while other modalities continue.
- **Preconditions (Given):** Perception Nominal on a highway; fog, low sun or mud/ice blockage affects the front camera; radar and LiDAR remain healthy.
- **Trigger (When):** Camera image quality drops below threshold or lens blockage is reported and persists beyond the debounce window.
- **Expected Behavior (Then):** PERCEPT enters Degraded, continues fusion with radar and LiDAR, marks camera unavailable and reduces confidence/ODD in `FusedEnvironmentModel`, publishes the SOTIF trigger flag, and requests restriction from PLAN; a DTC is requested after confirmation.
- **Fault Injection:** Simulated lens blockage, extreme glare/low sun, spray, and total camera dropout; LiDAR degraded simultaneously to force a second degradation level.
- **Recovery:** When camera quality returns and remains healthy for the recovery time (illustrative 1 s with hysteresis), Nominal is restored; if no usable modality remains, Fault is entered and no model is published.
- **Linked Requirements:** REQ-ADAS-PERCEPT-004, REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-007, REQ-ADAS-PERCEPT-008.

#### SCN-ADAS-PERCEPT-005: Phantom target or spoofed sensor input

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-005 - Phantom target or spoofed sensor input.
- **Preconditions (Given):** Perception Nominal with camera, radar and LiDAR active; cross-modality plausibility enabled.
- **Trigger (When):** A projected or displayed phantom object appears in camera frames without independent radar/LiDAR geometry or velocity support, or a corrupted frame claiming an impossible kinematic jump arrives on a sensor link.
- **Expected Behavior (Then):** PERCEPT does not publish the hypothesis as a confirmed high-confidence object; it rejects or low-confidence-flags the track, increments the anomaly/security counter, and reports the event in `SensorHealthStatus` without destabilising existing confirmed tracks.
- **Fault Injection:** Split-second projected phantom pedestrian/sign, replayed radar frame with a valid-looking counter range, adversarial image patch, and physically impossible object acceleration.
- **Recovery:** If the anomaly repeats beyond the security threshold the affected sensor is marked untrusted and feature restriction is requested; normal operation resumes only after the sensor/input passes plausibility again and the event is logged; no automatic clearing of security logs.
- **Linked Requirements:** REQ-ADAS-PERCEPT-004, REQ-ADAS-PERCEPT-009.

#### SCN-ADAS-PERCEPT-006: LiDAR or radar loss, timeout and recovery

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-006 - LiDAR or radar loss, timeout and recovery.
- **Preconditions (Given):** Perception Nominal; LiDAR and radar contributing to fusion.
- **Trigger (When):** LiDAR stream stops beyond the 150 ms timeout (illustrative), or radar frames fail E2E/CRC and time out, then later resume.
- **Expected Behavior (Then):** The affected modality is marked invalid after debounce; PERCEPT continues in Degraded with the remaining modalities and reduced ODD or enters Fault if no reliable depth modality remains; the fault is recorded with freeze-frame data.
- **Fault Injection:** Ethernet link loss, UDP packet loss, E2E counter jump, CRC corruption, radar CAN FD timeout, and recovery with valid frames.
- **Recovery:** After valid data has been received continuously for the recovery period the modality is restored and perception returns to Nominal; DTC heals per diagnostic configuration; a repeat fault escalates if configured.
- **Linked Requirements:** REQ-ADAS-PERCEPT-001, REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-007, REQ-ADAS-PERCEPT-008, REQ-ADAS-PERCEPT-011.

#### SCN-ADAS-PERCEPT-007: Invalid calibration or model mismatch after service/update

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-007 - Invalid calibration or model mismatch after service/update.
- **Preconditions (Given):** Windscreen replaced or perception model updated; vehicle stationary for service; ECU restarted or UDS routine invoked.
- **Trigger (When):** PERCEPT loads calibration/model metadata and finds a signature failure, version mismatch, or out-of-range calibration after the alignment routine.
- **Expected Behavior (Then):** Configuration is rejected or flagged invalid, perception stays in Fault/unavailable, `calibrationValid` is false, a configuration/calibration DTC is stored, and feature activation remains blocked until a valid approved combination passes self-test.
- **Fault Injection:** Corrupted calibration CRC, signed but mismatched model/label-set version, failed 0x31 alignment routine, interrupted update with rollback to the previous valid slot.
- **Recovery:** After a valid signed calibration/model set is installed and self-test passes, Init -> Standby/Nominal is permitted and the calibration-valid flag and version are reported; a rollback restores the previous validated set.
- **Linked Requirements:** REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-010, REQ-ADAS-PERCEPT-011.

#### SCN-ADAS-PERCEPT-008: Compute overload, deadline miss or low voltage

- **Scenario ID and Title:** SCN-ADAS-PERCEPT-008 - Compute overload, deadline miss or low voltage.
- **Preconditions (Given):** Perception Nominal; ECU on the compute SoC with PHM supervision; 12 V supply nominal.
- **Trigger (When):** CPU/accelerator load causes the perception cycle to exceed the 50 ms (illustrative) budget, or supply voltage drops below the operating threshold.
- **Expected Behavior (Then):** PHM detects the missed deadline/overrun, QM workloads are shed first, PERCEPT reports degraded timing/invalid freshness rather than publishing a late model; on low voltage the ECU inhibits feature activation and requests safe degradation.
- **Fault Injection:** Synthetic compute load, forced WCET overrun, memory pressure from the Linux VM, supply sag below the operating window and recovery.
- **Recovery:** When load returns within budget and timing supervision reports healthy cycles, Nominal resumes; after supply recovery and self-test the ECU returns to Ready; overruns are logged as timing faults.
- **Linked Requirements:** REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-008, REQ-ADAS-PERCEPT-012.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `state` | enum Init/Standby/Nominal/Degraded/Fault | Current perception state |
| `sensorValid[modality]` | bool | Debounced validity of each modality |
| `sensorAnomalyTimer[modality]` | uint16 (ms) | Debounce timer for degradation entry/recovery |
| `lastSampleAge[modality]` | uint16 (ms) | Freshness supervision |
| `timeSyncQuality`, `timeOffsetEstimate` | enum / int32 (us) | gPTP quality and alignment estimate |
| `calibrationValid`, `calibrationVersion` | bool / string | Calibration and model/label-set identity |
| `tracks[]` | struct: id, position, velocity, covariance, class, age, confidence, health | Track table and Kalman state (illustrative) |
| `degradationLevel` | enum Nominal/Reduced/NoDepth/Blind | Active degradation level mapped to ODD flags |
| `sotifTriggerFlags` | bitfield | Active triggering-condition flags (fog, glare, blockage, spray, etc.) |
| `cycleCounter`, `lastPublishTime` | uint32 / timestamp | Service freshness and E2E sequence |
| `anomalyCounter[modality]` | uint16 | Security/SOTIF anomaly count for thresholds and DTCs |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Invalid input range / malformed descriptor | Range and schema check | Drop the sample; increment invalid counter; keep previous valid data until timeout | Health, diagnostics |
| E2E/CRC failure or sequence jump | E2E check / transport integrity | Reject frame; count error; degrade after debounce | Health, diagnostics, PLAN via status |
| Sensor timeout / stale sample | `lastSampleAge` > limit | Mark modality invalid; select degraded subset; DTC after debounce | PLAN, VIF/HMI, diagnostics |
| Time-sync loss / excessive alignment error | `timeSyncQuality` and offset monitor | Invalidate timestamps; Degraded -> Fault after timeout; stop valid fused output | PLAN, safety island, diagnostics |
| Blockage / glare / occlusion | Image/point-cloud quality and health indicators | Mark affected sensor degraded/unavailable; flag SOTIF trigger; request cleaning via VIF where configured | PLAN, VIF/HMI, diagnostics |
| Cross-modality inconsistency / phantom | Plausibility and kinematics checks | Reject or low-confidence flag hypothesis; log security/SOTIF event | PLAN, diagnostics/security log |
| Calibration/model invalid or mismatch | Signature, CRC, version check | Block Nominal state; DTC; feature unavailable until valid | PLAN, VIF/HMI, diagnostics |
| Deadline miss / WCET overrun | PHM deadline supervision and cycle timer | Shed QM load; mark output late/invalid; report timing fault | PHM, safety island, diagnostics |
| RAM/ROM/clock self-test failure | Startup and runtime BIST / lockstep / ECC | Enter Fault; stop publishing valid model; request restart via platform | Safety island, diagnostics |

## 8. Scheduling and Resource Notes

- **Execution model:** Adaptive AUTOSAR application on the compute SoC safety partition (POSIX OS under the hypervisor; see [architecture.md](../architecture.md)). The service-facing process, time-alignment thread and health monitor are separate scheduled activities; the time-critical fusion stage runs at 50 ms (illustrative) with higher priority than logging and diagnostics.
- **Task/cycle budgets (illustrative):** sensor ingestion and timestamp alignment <= 10 ms; detection and inference <= 30 ms; association/fusion/track management <= 8 ms; health/status publication <= 2 ms; total cycle <= 50 ms with headroom for jitter. These are engineering assumptions to be refined with measured WCET and the end-to-end latency budget in [working-concept.md](../working-concept.md).
- **Compute allocation (illustrative):** camera ISP/GPU/NPU and CPU inference run in the safety VM with bounded budgets; the Linux QM VM may run non-safety tooling/logging only and cannot write directly into perception buffers.
- **Stack/heap:** bounded pools and pre-allocated track/sample buffers; no unbounded heap growth in the cyclic path; track capacity limited and overflow reported as reduced confidence.
- **Reentrancy and data consistency:** double-buffered published model snapshot with sequence counter; reader sees either the previous complete model or the new one; ingestion callbacks only enqueue into bounded lock-free queues; no blocking waits on logging or service discovery in the control path.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-PERCEPT-001` time alignment and stale-frame rejection; `UT-PERCEPT-002` association, gating and Kalman update (illustrative); `UT-PERCEPT-003` plausibility/phantom rejection; `UT-PERCEPT-004` health debounce and state machine; `UT-PERCEPT-005` calibration/version validation | All state transitions, timers and guards exercised; ASIL B code coverage target per ISO 26262-6; no unbounded memory growth; invalid inputs never produce a confirmed high-confidence track |
| Integration | `IT-PERCEPT-001` sensor ingestion and gPTP time-sync interface; `IT-PERCEPT-002` `FusedEnvironmentModel` publication to SWC-ADAS-PLAN; `IT-PERCEPT-003` `SensorHealthStatus` to PLAN/VIF/diagnostics and DTC request path | Service discovery/subscription, E2E, timeouts and invalid handling verified; consumer rejects stale/E2E-failed data; DTC/freeze-frame path verified |
| SIL | `SIL-PERCEPT-001` recorded-data replay and fault injection (dropouts, timestamp offsets, phantom targets, overload) | Scenario library coverage; cross-modality rejection; degradation and recovery timing within limits; reproducible results |
| HIL | `HIL-PERCEPT-001` nominal fusion latency; `HIL-PERCEPT-002` sensor loss/time-sync loss/degradation; `HIL-PERCEPT-003` blockage/glare/fog SOTIF triggers; `HIL-PERCEPT-004` phantom/spoof injection; `HIL-PERCEPT-005` calibration/service routine; `HIL-PERCEPT-006` overload/deadline miss | Fused model cycle <= 50 ms (illustrative); degradation status within one cycle + debounce; no valid output after time-sync loss beyond timeout; DTCs stored; recovery with hysteresis |
| Security | `SEC-PERCEPT-001` sensor input fuzzing, replay, corruption and spoof tests | Malformed/forged input rejected or flagged; no crash, no memory corruption, no bypass to confirmed track; events logged |
| Vehicle | Sensor-rig and proving-ground tests for cut-in, fog, low sun, blockage, calibration after windscreen replacement | Behavior matches SOTIF scenario expectations and OEM limits; no false high-confidence tracks in the tested ODD; DTCs and service routines verified |

## 10. Traceability

| Upstream requirement / source | This SWC requirement | Scenario | Test |
|---|---|---|---|
| [ADAS domain README](../../../book/02-domains/adas/README.md) section 3 (environmental perception; sensor fusion and world model); ISO 21448:2022 | REQ-ADAS-PERCEPT-001, REQ-ADAS-PERCEPT-002, REQ-ADAS-PERCEPT-003 | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-003 | HIL-PERCEPT-001, UT-PERCEPT-001, UT-PERCEPT-002 |
| ADAS domain README sections 3 and 5.1 (degradation table); ISO 21448:2022; TUV SUD SOTIF whitepaper | REQ-ADAS-PERCEPT-004, REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-007 | SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006 | HIL-PERCEPT-002, HIL-PERCEPT-003, SIL-PERCEPT-001, UT-PERCEPT-004 |
| ADAS domain README sections 5.1 and 5.2; ISO 21448:2022; ISO/SAE 21434:2021; ACM CCS 2020 phantom-attack research | REQ-ADAS-PERCEPT-004, REQ-ADAS-PERCEPT-009 | SCN-ADAS-PERCEPT-005 | HIL-PERCEPT-004, SEC-PERCEPT-001, UT-PERCEPT-003 |
| ADAS domain README sections 5.3 and 5.4; UNECE R156 (EUR-Lex 2021/388); ISO 14229-1:2026; ISO 13400-2:2025 | REQ-ADAS-PERCEPT-010, REQ-ADAS-PERCEPT-011 | SCN-ADAS-PERCEPT-007 | HIL-PERCEPT-005, IT-PERCEPT-003, UT-PERCEPT-005 |
| ADAS domain README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | REQ-ADAS-PERCEPT-008, REQ-ADAS-PERCEPT-012 | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-008 | HIL-PERCEPT-001, HIL-PERCEPT-006, IT-PERCEPT-002 |

**V-model note.** No feature specification exists yet for the ADAS domain controller in `specs/NNN-*` (only the body-domain `001-walk-away-locking`, `002-auto-light-control` and `003-anti-pinch-window` features are present in the repository as of 2026-12-25). When an ADAS feature spec is created, each `REQ-ADAS-PERCEPT-NNN` should be mapped to the feature-level `REQ-NNN`/`SYS`/`ARCH`/`MOD` chain and the paired ATP/STP/ITP/UTP tests per the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and [V-model page](../../../book/06-design/v-model-and-spec-kit.md). The full ECU trace is in [requirements-trace.md](../requirements-trace.md).

## 11. References

1. [ADAS/AD domain README](../../../book/02-domains/adas/README.md) - domain scope, perception functions, SOTIF, security and requirement categories (accessed 2026-12-25).
2. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-25).
3. [ISO 26262-9:2018 - ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
4. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-25).
5. [ISO/PAS 8800:2024 - Road vehicles - Safety and artificial intelligence](https://www.iso.org/standard/83303.html) (accessed 2026-12-25).
6. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25).
7. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html) and [ISO 13400-2:2025 - DoIP](https://www.iso.org/standard/13400-2) (accessed 2026-12-25).
8. [IEEE 802.1AS - Timing and Synchronization for Time-Sensitive Applications](https://standards.ieee.org/ieee/802.1AS/7104/) (accessed 2026-12-25).
9. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) and [Explanation of Adaptive Platform Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) (accessed 2026-12-25).
10. [AUTOSAR Time Synchronization over Ethernet Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) (accessed 2026-12-25).
11. [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
12. [AUTOSAR Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf) (accessed 2026-12-25).
13. [MIPI CSI-2 specification](https://www.mipi.org/specifications/csi-2) (accessed 2026-12-25).
14. [Kalman filter overview](https://en.wikipedia.org/wiki/Kalman_filter) and [Kalman, R. E. (1960), A New Approach to Linear Filtering and Prediction Problems, DOI 10.1115/1.3662552](https://doi.org/10.1115/1.3662552) (accessed 2026-12-25).
15. [Nassi et al., Phantom of the ADAS (ACM CCS 2020)](https://dl.acm.org/doi/10.1145/3372297.3423359) (accessed 2026-12-25).
16. [TUV SUD - Safety in ADAS/AD: SOTIF, a risk-based approach (whitepaper)](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf) (accessed 2026-12-25).
17. [UN Regulation No. 156 (software update and SUMS), EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) (accessed 2026-12-25).
18. [QNX OS for Safety](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety) (accessed 2026-12-25).
