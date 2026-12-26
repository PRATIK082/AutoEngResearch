# SWC-ADAS-DMS: Driver Monitoring System

**SWC ID:** SWC-ADAS-DMS  
**Runs on:** ECU-ADAS-DC compute SoC safety partition (Adaptive AUTOSAR; see [README](../README.md), [architecture](../architecture.md), [working concept](../working-concept.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

SWC-ADAS-DMS is the camera-based driver-monitoring component of `ECU-ADAS-DC`. It controls an in-cabin near-infrared (NIR) camera and IR illuminator, estimates gaze/head pose and eye-openness indicators, classifies drowsiness and distraction (illustrative), and publishes a debounced, validity-tagged `DriverState` to [SWC-ADAS-PLAN](SWC-ADAS-PLAN.md) and a warning request to HMI via [SWC-ADAS-VIF](SWC-ADAS-VIF.md). It is designed around privacy-by-design and sensor-fallback requirements: raw camera frames stay inside the SWC and are not stored or transmitted, and when vision is unavailable the SWC declares degraded/unavailable state so planning can restrict L2 assistance or escalate takeover/MRM for automated driving. The domain and SOTIF context are in the [ADAS domain README](../../../book/02-domains/adas/README.md).

## 1. Purpose and Responsibilities

**In scope**

- NIR camera capture (private CSI-2/GMSL link) and synchronised IR illumination control with current/duty-cycle limits and adaptive intensity (illustrative).
- Face/eye detection and tracking; gaze-zone and head-pose estimation; eye-openness/PERCLOS, blink and yawn indicators; drowsiness and distraction classification with confidence (illustrative algorithms).
- Time filtering, debounce and hysteresis of driver-state outputs; takeover-readiness/receptivity indication for automated-driving functions.
- Publication of `DriverState` (presence, attention, drowsiness level, distraction level, validity, confidence, timestamp) and warning/telltale requests for drowsiness/distraction and DMS-unavailable conditions.
- Sensor health, occlusion/blinding detection, fallback to indirect driver-activity indicators (steering activity/hands-on state from VIF) and SOTIF triggering-condition reporting.
- Privacy enforcement (no raw image retention/transmission, no biometric identification) and security controls for model/config/camera integrity.
- Diagnostic events and DTC requests for camera blocked, IR fault, persistent face loss, internal fault, model/calibration invalid.

**Out of scope**

- HMI rendering, chime/display content and cockpit UX (cockpit/infotainment domain; DMS only requests warnings through VIF/HMI).
- Plan-level warning escalation, ACC/LKA/AEB decisions and takeover/MRM arbitration ([SWC-ADAS-PLAN](SWC-ADAS-PLAN.md) and the safety island; see [architecture](../architecture.md)).
- Steering-wheel hands-on/touch sensing hardware and driver-input acquisition ([SWC-ADAS-VIF](SWC-ADAS-VIF.md) supplies steering torque/activity context).
- Occupant monitoring for airbag decisions, seat occupancy, seat-belt reminders or restraint control (body/restraint domain).
- Biometric identification, facial recognition, driver profiling or any use of raw images beyond immediate in-memory feature extraction.

**Regulatory context.** Regulation (EU) 2019/2144 lists driver drowsiness and attention warning (DDAW) and advanced driver distraction warning (ADDW) among advanced vehicle systems, with Article 6(3) requiring that those systems do not continuously record or retain data other than what is necessary, that data are not accessible or made available to third parties at any time and are immediately deleted after processing; recital 10 states such safety systems should function without biometric information, including facial recognition ([Regulation (EU) 2019/2144](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng), accessed 2026-12-25). The DDAW delegated act (EU) 2021/1341 provides the related technical/performance framework ([Commission Delegated Regulation (EU) 2021/1341](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng), accessed 2026-12-25), and personal-data processing must also satisfy the GDPR ([Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj), accessed 2026-12-25). The exact feature set, performance thresholds and type-approval obligations are OEM- and market-specific.

**Upstream and ID allocation.** This page allocates `REQ-ADAS-DMS-001..012`, `SCN-ADAS-DMS-001..008`, `UC-ADAS-DMS-001..004` and `IF-ADAS-DMS-001..007` for the ECU layer. ASIL entries are **illustrative allocations pending the vehicle HARA and feature-level SOTIF analysis** (ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). Public domain guidance in the [ADAS README](../../../book/02-domains/adas/README.md) treats driver monitoring as QM-ASIL B in many designs, with higher integrity possibly required when DMS gates an L3 takeover; that question is listed as open.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-DmsCamera | IF-ADAS-DMS-001 `DmsCameraFrame` (frame ID, capture timestamp, exposure/gain metadata, NIR frame buffer reference, integrity status) | DMS camera driver / IO via private MIPI CSI-2 or GMSL link | 30-60 fps (illustrative) | Timeout 100 ms (illustrative); missing/stale or invalid frame -> degraded/fallback; CSI-2 is the MIPI camera serial interface ([MIPI CSI-2](https://www.mipi.org/specifications/csi-2), accessed 2026-12-25) |
| P-VehicleContext | IF-ADAS-DMS-003 `DmsVehicleContext` (steering angle/torque or hands-on state where available, speed, gear, power mode, driver-door/seat status, validity, timestamp) | SWC-ADAS-VIF | 10-20 ms (illustrative) | Timeout 50 ms (illustrative); used for indirect fallback indicators and operating-state gating; default = unavailable fallback |
| P-DmsConfig | IF-ADAS-DMS-007 `DmsConfiguration` (camera calibration/mounting, model and label-set version, thresholds, illumination limits, signature status) | Platform UCM / persistency | Startup, service routine, update | Signed and version-checked; invalid/mismatch -> DMS unavailable (REQ-ADAS-DMS-012) |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-IrIllumination | IF-ADAS-DMS-002 `IrIlluminationControl` (enable, current/duty setpoint, strobe sync to exposure, fault feedback, eye-safety limit state) | IR LED driver / camera hardware interface | Per frame / event | Synchronised to exposure; safe default = off; current/duty limited (eye-safety) |
| P-DriverState | IF-ADAS-DMS-004 `DriverState` (driver present, attention/eyes-on-road state, drowsiness level/score, distraction level/score, gaze-zone and head-pose summary, takeover readiness, confidence, validity, timestamp, E2E) | SWC-ADAS-PLAN via `ara::com` service; safety-island monitor via PLAN | 100 ms and on change (illustrative) | Timeout 300 ms (illustrative); E2E protected; safe default = state unknown/unavailable; no raw imagery |
| P-DmsWarning | IF-ADAS-DMS-005 `DmsWarning` / `DmsStatus` (drowsiness warning, distraction warning, DMS unavailable/blocked warning, warning level, telltale request, validity, timestamp) | SWC-ADAS-VIF -> HMI/cockpit and body telltale path | Event and 100 ms (illustrative) | Rendered by HMI/cluster; DMS never displays directly; default on invalid = warning/unavailable request |
| P-DmsDiagEvent | IF-ADAS-DMS-006 `DmsDiagnosticEvent` (camera/IR/internal fault, face-lost duration, config/model fault, security event, privacy audit event; no raw imagery) | Platform diagnostics / security log via VIF | Event and on change | Used for UDS DTC/freeze-frame and privacy/security audit; derived metadata only |

## 3. Internal Behaviour and State Machine

**Functional submodules**

| Submodule | Responsibility | Key input | Key output |
|---|---|---|---|
| IR capture and illumination control | Acquire NIR frames, synchronise strobe with exposure, adapt intensity to cabin light, enforce current/duty/eye-safety limits and detect IR driver faults | IF-001, IF-007 | Timed NIR frames, illumination status |
| Face/eye tracking and features | Detect face and eye landmarks, estimate gaze zone/head pose, eye openness/PERCLOS, blink and yawn indicators (illustrative) | NIR frames, calibration | Per-frame feature set with confidence |
| Drowsiness and distraction classifier | Map features to drowsiness and distraction levels/scores with confidence; optionally combine indirect vehicle/steering indicators during fallback | Features, IF-003 | Raw levels/scores, confidence |
| Time filter and warning logic | Debounce/hysteresis, sustained threshold timers, warning escalation and recovery; emit `DriverState` and `DmsWarning` | Raw levels, context | `DriverState`, `DmsWarning` |
| Health, fallback and SOTIF monitor | Detect occlusion, blinding, no-face, low-light, sunglasses/face covering, extreme head pose, camera/IR fault; select fallback indicators or unavailable state; report trigger conditions | Frame quality, confidence, IF-003 | `dmsHealth`, fallback state, SOTIF flags |
| Privacy and security guard | Keep raw frames volatile, delete immediately after feature extraction, block raw frame output/storage, verify model/config signature, detect camera tamper/replay | Frame buffer policy, IF-007 | Privacy audit events, security events |

**Illustrative detection concept.** The NIR camera and illuminator allow eye/face tracking in low cabin light without visible flash (engineering assumption; wavelength, power and eye-safety limits are hardware-supplier and regulatory design inputs). Feature extraction and classification run on the compute SoC within the safety partition; the algorithm family (classical CV, CNN, temporal model) is illustrative and must be validated for diverse drivers, skin tones, eyewear, face coverings and lighting conditions. Thresholds and timers are OEM-calibrated and are not fixed by this page.

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Init: power on and feature enabled
    Init --> Monitoring: camera and IR self-test pass and config valid
    Init --> Fault: camera or IR fault or config invalid
    Monitoring --> Degraded: face occluded or low confidence beyond debounce
    Degraded --> Monitoring: face and confidence recovered for recovery time
    Degraded --> Unavailable: no face or occlusion beyond timeout
    Monitoring --> Fault: camera or IR hardware fault
    Unavailable --> Init: reset or service or configuration reload
    Fault --> Init: reset or service
```

| State | Meaning | Entry guards | Exit conditions |
|---|---|---|---|
| Off | DMS not powered or disabled by vehicle power mode/configuration (where permitted by regulation) | Power-off, feature disabled | Power on and enabled -> Init |
| Init | Load signed configuration/model, calibrate/verify camera and IR illuminator self-test, check privacy settings | Power-on/reset | Self-test and config valid -> Monitoring; failure -> Fault |
| Monitoring | Face detected with sufficient quality; gaze/head pose/eye features and drowsiness/distraction outputs valid | Camera frames and IR healthy; face confidence above threshold; config valid | Occlusion/blinding/no-face/low confidence for debounce (illustrative 500 ms) -> Degraded; hardware fault -> Fault |
| Degraded | Vision unreliable; if configured and available, indirect fallback indicators (steering activity/hands-on) are used with lower confidence; output states `valid=degraded`; warning/unavailable indication raised if limits exceeded | Face missing/low quality, occlusion, sunglasses/night conditions, temporary blinding | Face/quality restored for recovery time (illustrative 1 s) -> Monitoring; no face/occlusion beyond timeout (illustrative 2 s) -> Unavailable |
| Unavailable | No trustworthy driver state; `DriverState` output marked invalid/unavailable; PLAN restricts or escalates per configuration; DMS-unavailable warning requested | Persistent occlusion/no-face, degraded timeout, missing context for fallback | Reset, service or re-initialisation -> Init; recovery to Monitoring only if camera/IR and config valid |
| Fault | DMS stopped; no driver-state output; DTC/security event recorded | Camera/IR hardware fault, self-test failure, invalid signed config/model | Reset/service -> Init |

**Debounce and timeout rules (illustrative).** Face loss or low confidence must persist beyond a short debounce (for example 500 ms) before Degraded, and beyond a longer timeout (for example 2 s) before Unavailable, so that a glance or a blink does not cause nuisance transitions. Warning thresholds use sustained evidence (for example eyes-off-road or drowsiness indicators beyond a configured 2-4 s window, illustrative) and hysteresis to avoid chattering. Recovery requires stable valid frames/confidence for the recovery time. All numbers are engineering assumptions to be calibrated and validated against the DDAW/ADDW requirements and OEM specifications.

## 4. Sequence Diagram

The sequence shows a normal monitoring cycle with warning escalation and the degraded/fallback branch. It corresponds to UC-ADAS-DMS-001, UC-ADAS-DMS-002 and UC-ADAS-DMS-003.

```mermaid
sequenceDiagram
    autonumber
    participant CAM as DMS NIR camera and IR driver
    participant D as SWC-ADAS-DMS
    participant H as Health and fallback monitor
    participant V as SWC-ADAS-VIF
    participant PL as SWC-ADAS-PLAN
    participant HMI as HMI via VIF
    V->>D: Vehicle context steering activity and power mode
    CAM->>D: NIR frame with capture timestamp
    D->>CAM: Synchronised IR illumination setpoint
    D->>D: Face and eye features and classification
    H->>H: Check quality occlusion and confidence
    alt Face and quality valid
        D->>D: Debounce drowsiness and distraction scores
        D->>PL: DriverState valid with levels and take over readiness
        opt Threshold exceeded
            D->>V: DmsWarning request for HMI
            V->>HMI: Warning and telltale request
        end
    else Occluded or low confidence
        H->>H: Check debounce and fallback availability
        D->>PL: DriverState degraded or unavailable
        D->>V: DmsWarning DMS unavailable
        PL->>HMI: Feature restriction or takeover escalation
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ADAS-DMS-001 | Vehicle in READY with driver assistance or automated driving active | Capture NIR frames -> track face/eye/gaze -> classify drowsiness/distraction -> debounce -> publish valid `DriverState` | Valid driver state at 10 Hz (illustrative); no warning if attentive; no raw data retained |
| UC-ADAS-DMS-002 | Drowsiness or distraction threshold exceeded | Confirm sustained indicator -> compute warning level -> publish `DriverState` and `DmsWarning` -> escalate/recover with hysteresis | Warning delivered to HMI/PLAN; state recovers after attentive period; event logged without imagery |
| UC-ADAS-DMS-003 | Camera occluded, IR fault, face not found or indirect fallback required | Detect quality loss -> debounce -> Degraded/Unavailable -> use indirect indicators if valid -> notify PLAN/HMI | `DriverState` marked degraded/unavailable; PLAN restricts/requests takeover; DMS-unavailable warning raised |
| UC-ADAS-DMS-004 | Unsigned model update, camera tamper or privacy audit request | Reject invalid config/model -> log security event -> keep DMS unavailable -> audit shows no raw retention/transmission | Only signed config active; raw frames never persisted or exported; security event recorded |

### UC-ADAS-DMS-001: Monitor driver attention and drowsiness during assisted driving

- **Actor(s):** Driver (monitored), SWC-ADAS-PLAN and HMI (consumers), SWC-ADAS-VIF (context/warning path).
- **Goal:** Provide a trustworthy, continuous driver-state signal without retaining or exposing raw camera imagery.
- **Preconditions:** ECU awake; DMS enabled; camera and IR self-test passed; signed config/model valid; vehicle in READY.
- **Trigger:** Cyclic 100 ms driver-state evaluation while assisted/automated driving is available or active.
- **Main Success Scenario:**
  1. DMS captures NIR frames synchronized with IR illumination within eye-safety/current limits.
  2. Feature extraction estimates face presence, gaze zone, head pose, eye openness/PERCLOS and blink/yawn indicators (illustrative).
  3. The time filter debounces scores and classifies attention/drowsiness/distraction with confidence; raw frames are deleted immediately after feature extraction.
  4. `DriverState` is published at 10 Hz (illustrative) with timestamp, validity and E2E; confidence is nominal.
  5. No warning is requested while the driver remains attentive; health reports Monitoring.
- **Alternative Scenarios:**
  - **A1 - Brief glance or blink:** debounce prevents a state change or warning; evidence is smoothed.
  - **A2 - Indirect context available:** steering activity/hands-on state is consumed for fallback use if vision degrades, but does not override valid vision outputs.
- **Fault Scenarios:**
  - **F1 - Frame missing beyond 100 ms (illustrative):** health monitor enters Degraded; output marked degraded/unavailable; PLAN is informed.
  - **F2 - Model/config invalid:** Init fails to Fault; DMS unavailable; DTC/security event; feature restrictions apply.
- **Postconditions:**
  - Success: valid driver state delivered; no raw frames stored/exported; audit counters consistent.
  - Failure / degraded: explicit degraded/unavailable state; no false "attentive" output; PLAN handles restriction.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-DMS-001, REQ-ADAS-DMS-002, REQ-ADAS-DMS-004, REQ-ADAS-DMS-011 | SCN-ADAS-DMS-001 | HIL-DMS-001, UT-DMS-001, UT-DMS-002 |
| REQ-ADAS-DMS-008, REQ-ADAS-DMS-010 | SCN-ADAS-DMS-001, SCN-ADAS-DMS-006 | PRIV-DMS-001, IT-DMS-003 |

### UC-ADAS-DMS-002: Issue drowsiness or distraction warning

- **Actor(s):** Driver (warning recipient), HMI/cockpit (rendering), SWC-ADAS-PLAN, SWC-ADAS-VIF (supporting).
- **Goal:** Warn the driver reliably when sustained drowsiness or distraction is detected and report the state to planning.
- **Preconditions:** DMS Monitoring; driver present; camera quality valid; valid calibration.
- **Trigger:** Sustained eye-closure/PERCLOS or off-road gaze/head pose exceeds configured thresholds (illustrative).
- **Main Success Scenario:**
  1. The classifier reports rising drowsiness or distraction with confidence above threshold.
  2. The time filter requires sustained evidence beyond the configured window and applies hysteresis.
  3. DMS publishes `DriverState` with elevated level/score and raises `DmsWarning` with warning level to VIF/HMI; PLAN applies its configured warning/restriction policy.
  4. When the driver returns to attentive behavior for the recovery window, the warning de-escalates; the event (timestamps, levels, no imagery) is logged for diagnostics.
- **Alternative Scenarios:**
  - **A1 - False positive suppression:** a single frame or short glance never triggers a warning; confidence drops when quality is poor.
  - **A2 - Driver corrective action:** after warning and recovery, state returns to attentive; no DTC is stored for normal drowsiness warnings.
- **Fault Scenarios:**
  - **F1 - Warning output path (HMI/VIF) fails:** DMS records a diagnostic event; PLAN/safety-island fallback path handles driver alerting; DTC stored.
  - **F2 - Threshold oscillation near boundary:** hysteresis prevents repeated on/off warnings; state remains stable.
- **Postconditions:**
  - Success: warning delivered and visible; `DriverState` updated; recovery logic active.
  - Failure / degraded: warning path failure logged; degraded/unavailable handling if confidence lost.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-DMS-002, REQ-ADAS-DMS-003, REQ-ADAS-DMS-004, REQ-ADAS-DMS-005 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003 | HIL-DMS-002, UT-DMS-002, UT-DMS-003 |
| REQ-ADAS-DMS-007, REQ-ADAS-DMS-010 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003 | HIL-DMS-004, IT-DMS-003 |

### UC-ADAS-DMS-003: Degrade to fallback indicators when vision is unavailable

- **Actor(s):** SWC-ADAS-PLAN, HMI, driver, SWC-ADAS-VIF (context provider).
- **Goal:** Avoid asserting driver attentiveness when vision is blocked or unreliable, and provide the best available degraded state.
- **Preconditions:** DMS Monitoring; camera/IR operational; vehicle context available (steering activity, speed, power mode).
- **Trigger:** Camera occluded, IR illuminator fails, extreme cabin light/sunglasses cause low confidence, or no face is detected beyond debounce.
- **Main Success Scenario:**
  1. Health monitor detects low quality/occlusion/no-face and enters Degraded after debounce.
  2. DMS marks `DriverState` as degraded (or unavailable when no reliable fallback indicator exists); if configured, indirect indicators (steering activity, hands-on) provide a conservative fallback state.
  3. `DmsWarning`/status reports DMS unavailable/blocked; PLAN restricts L2 assistance or escalates takeover/MRM for automated driving; DTC is requested after persistent failure.
  4. When the camera/IR recovers and quality is valid for the recovery period, DMS returns to Monitoring.
- **Alternative Scenarios:**
  - **A1 - Temporary occlusion (hand, glance, sun):** debounce avoids a transition; output remains valid if quality recovers quickly.
  - **A2 - Fallback indicators unavailable:** output becomes Unavailable/unknown; PLAN must not assume the driver is attentive.
- **Fault Scenarios:**
  - **F1 - IR illuminator driver fault / over-current:** illumination is shut off safely; DMS enters Fault or Degraded; DTC stored.
  - **F2 - Persistent no-face (driver looking away/absent):** Unavailable after timeout; PLAN escalates takeover/MRM as configured; event logged.
- **Postconditions:**
  - Success: transparent degraded/unavailable state, driver warning, planning restriction.
  - Failure / degraded: Fault; DMS unavailable until reset/service; no false attentive state.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-DMS-001, REQ-ADAS-DMS-004, REQ-ADAS-DMS-006, REQ-ADAS-DMS-010, REQ-ADAS-DMS-011 | SCN-ADAS-DMS-004, SCN-ADAS-DMS-005 | HIL-DMS-003, HIL-DMS-005, UT-DMS-004 |
| REQ-ADAS-DMS-005, REQ-ADAS-DMS-007 | SCN-ADAS-DMS-004, SCN-ADAS-DMS-008 | HIL-DMS-004, PRIV-DMS-001 |

### UC-ADAS-DMS-004: Enforce privacy and reject tampered input or model

- **Actor(s):** Platform diagnostics/security monitoring (consumer), service tester, driver (privacy beneficiary).
- **Goal:** Ensure raw imagery never leaves volatile processing memory and that only authenticated, signed models/configurations can affect driver state.
- **Preconditions:** DMS Init or Monitoring; signed configuration/model package available; diagnostic/audit interface accessible with authorisation.
- **Trigger:** Model/config update, camera tamper/replay suspicion, or a privacy audit check.
- **Main Success Scenario:**
  1. DMS verifies model/config signature and version before activation; unsigned or incompatible packages are rejected.
  2. Raw frames are processed only in protected volatile buffers and deleted immediately after feature extraction; no raw-image interface, storage or transmission exists.
  3. Security checks detect anomalous camera input (for example patterned IR replay or implausible frame statistics) and mark the input untrusted; only derived state/audit events leave the SWC.
  4. A privacy audit confirms no raw frame retention/transmission and only metadata/audit counters are exposed; DTC/security event logged where required.
- **Alternative Scenarios:**
  - **A1 - Update rollback:** previous signed model/config stays active; DMS continues with the previous valid version.
  - **A2 - Authorised service routine:** authenticated 0x31 self-test/calibration runs; raw frames remain inaccessible to the tester.
- **Fault Scenarios:**
  - **F1 - Unsigned/mismatched model or config:** rejected; DMS unavailable/Fault; security event and DTC.
  - **F2 - Camera tamper/replay detected:** input marked untrusted; `DriverState` degraded/unavailable; event logged; planning restricts feature.
- **Postconditions:**
  - Success: only signed config active; no raw imagery retained/exported; audit clean.
  - Failure / degraded: DMS unavailable; security event recorded; no false attentive output.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-DMS-008, REQ-ADAS-DMS-009, REQ-ADAS-DMS-012 | SCN-ADAS-DMS-006, SCN-ADAS-DMS-007 | PRIV-DMS-001, SEC-DMS-001, UT-DMS-005 |
| REQ-ADAS-DMS-010, REQ-ADAS-DMS-011 | SCN-ADAS-DMS-007 | HIL-DMS-006, IT-DMS-003 |

## 6. Requirements

All ASIL entries are illustrative allocations pending the vehicle HARA and SOTIF analysis. `Source` cites the regulatory context, standard or explicit engineering assumption.

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-ADAS-DMS-001 | IR camera capture and illumination control | SWC-ADAS-DMS shall capture NIR frames from the driver camera, synchronise IR illumination with exposure, adapt intensity to cabin lighting, limit illuminator current/duty cycle to the configured eye-safety envelope, and switch illumination off in a fault or non-monitoring state. | Reliable eye/face imaging in low light without unsafe or distracting illumination; illumination fault must fail safe. | B | ADAS domain README sections 2 and 3 (in-cabin DMS camera; driver monitoring); engineering assumption (illustrative; eye-safety limits are hardware/regulatory inputs) | Test: bench optical/IR current measurement, HIL fault injection, UT-DMS-001 | SCN-ADAS-DMS-001, SCN-ADAS-DMS-004 | Draft |
| REQ-ADAS-DMS-002 | Gaze, head pose and fatigue/distraction classification | SWC-ADAS-DMS shall estimate driver presence, gaze zone/off-road gaze, head pose, eye openness/PERCLOS, blink and yawn indicators and classify drowsiness and distraction levels with confidence; the algorithms are illustrative and shall be validated across diverse drivers, eyewear, skin tones, face coverings and lighting conditions. | These are the core perception features for DDAW/ADDW and driver-state supervision; performance limitations are SOTIF-relevant. | B | Regulation (EU) 2019/2144 (DDAW/ADDW scope); Commission Delegated Regulation (EU) 2021/1341; ISO 21448:2022; ISO/PAS 8800:2024; ADAS domain README section 3 | Test: SIL/recorded-data validation, HIL closed-loop scenarios, diverse-driver test matrix | SCN-ADAS-DMS-001, SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-008 | Draft |
| REQ-ADAS-DMS-003 | Time filtering, debounce and hysteresis | SWC-ADAS-DMS shall time-filter and debounce drowsiness/distraction indicators, require sustained evidence beyond configured persistence windows (illustrative 2-4 s for warnings; 500 ms for face loss), apply hysteresis on warning set/clear, and expose configurable thresholds without allowing them to bypass minimum safety limits. | Prevent single-frame false alarms and warning chatter while reacting promptly to sustained impairment. | B | ISO 21448:2022; Regulation (EU) 2021/1341 framework; engineering assumption (timers illustrative) | Test: SIL replay and HIL threshold/timing tests, UT-DMS-003 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003 | Draft |
| REQ-ADAS-DMS-004 | Driver-state service publication | SWC-ADAS-DMS shall publish `DriverState` at 10 Hz (illustrative) and on significant change with driver presence, attention state, drowsiness level/score, distraction level/score, gaze/head-pose summary, takeover-readiness indicator, confidence, validity, timestamp and E2E protection; stale or invalid state shall be marked unavailable. | Planning and HMI need a consistent, integrity-protected driver-state signal with explicit validity. | B | AUTOSAR E2E Protocol; ADAS domain README sections 3 and 5.1; engineering assumption | Test: HIL interface/E2E/timeout test, IT-DMS-001 | SCN-ADAS-DMS-001, SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-004, SCN-ADAS-DMS-005 | Draft |
| REQ-ADAS-DMS-005 | Drowsiness, distraction and unavailable warnings | SWC-ADAS-DMS shall request a drowsiness warning, distraction warning and DMS-unavailable/blocked warning through `DmsWarning` to HMI/VIF when thresholds are exceeded or DMS becomes unavailable, with a warning level and validity, and shall not claim driver attentiveness when state is unknown. | Regulatory driver warnings and transparent failure indication; silence must never imply attentiveness. | B | Regulation (EU) 2019/2144 Article 6 and recital 10; Commission Delegated Regulation (EU) 2021/1341; ADAS domain README section 3 | Test: HIL warning path and escalation test, vehicle HMI verification | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-004, SCN-ADAS-DMS-008 | Draft |
| REQ-ADAS-DMS-006 | Sensor failure and fallback | SWC-ADAS-DMS shall detect camera occlusion/blinding, IR illuminator fault, no-face and low-confidence conditions, debounce them, enter Degraded/Unavailable, use indirect driver-activity indicators (for example steering activity/hands-on from VIF) only as a lower-confidence fallback where configured, and report DMS availability and validity to PLAN/HMI. | Vision can be blocked by hands, sunlight, eyewear or faults; planning must receive an explicit degraded/unavailable state and never a false attentive result. | B | ISO 21448:2022; ADAS domain README sections 3 and 5.1; engineering assumption | Test: HIL occlusion/blinding/IR-fault/no-face scenarios, SIL replay, UT-DMS-004 | SCN-ADAS-DMS-004, SCN-ADAS-DMS-005, SCN-ADAS-DMS-008 | Draft |
| REQ-ADAS-DMS-007 | SOTIF triggering-condition monitoring | SWC-ADAS-DMS shall monitor and report configured SOTIF triggering conditions (for example sunglasses/IR-absorbing eyewear, face covering, extreme head pose, occupant out of frame, strong ambient IR/sunlight, diverse skin tones/age, camera angle) and shall reduce confidence or declare state unavailable rather than output an unsupported attentive/drowsy classification. | ISO 21448 requires performance-limitation and triggering-condition management even without hardware/software faults. | B | ISO 21448:2022; TUV SUD SOTIF whitepaper; ADAS domain README section 5.1 | Test: SOTIF scenario matrix in SIL/HIL and test-track/vehicle trials | SCN-ADAS-DMS-004, SCN-ADAS-DMS-008 | Draft |
| REQ-ADAS-DMS-008 | Privacy by design and data minimisation | SWC-ADAS-DMS shall process camera frames only in volatile protected memory, shall not store, record, export or transmit raw images, shall immediately delete frames after feature extraction, shall output only derived driver-state/derived metadata, and shall not perform biometric identification or facial recognition. | Regulation (EU) 2019/2144 Article 6(3) and recital 10 require no unnecessary retention/external access and no biometric identification including facial recognition; GDPR applies to personal data. | QM | Regulation (EU) 2019/2144 Article 6(3), recital 10; Regulation (EU) 2016/679 (GDPR); engineering assumption | Test: privacy audit, memory/bus/network trace inspection, code review; PRIV-DMS-001 | SCN-ADAS-DMS-001, SCN-ADAS-DMS-006 | Draft |
| REQ-ADAS-DMS-009 | Model/config integrity and camera tamper detection | SWC-ADAS-DMS shall load only signed, version-compatible DMS models and configuration, shall reject unsigned or mismatched packages, shall restrict raw-frame/debug access to authenticated authorised service, and shall detect implausible camera input/tampering (for example IR pattern replay) and mark the input untrusted. | Driver-state output influences safety restrictions; a tampered model/camera or leaked raw imagery is a safety/privacy/security risk. | B | ISO/SAE 21434:2021; UNECE R155; ADAS domain README section 5.2; engineering assumption | Test: security/tamper tests, config signature tests, code review; SEC-DMS-001 | SCN-ADAS-DMS-007 | Draft |
| REQ-ADAS-DMS-010 | Diagnostics and privacy audit events | SWC-ADAS-DMS shall report DTCs with freeze-frame context for camera blocked, IR fault, persistent face loss, internal faults, and invalid/mismatched model/config, and shall expose privacy audit evidence (frame buffer counters, zero retention/transmission checks) without exposing raw imagery; UDS 0x19/0x22 and authenticated 0x31 self-test/calibration routines shall be supported through the platform. | Workshop diagnosis, security forensics and privacy compliance verification need structured events without compromising privacy. | QM | ISO 14229-1:2026; ISO 13400-2:2025; Regulation (EU) 2019/2144 Article 6(3); ADAS domain README section 5.3 | Test: HIL UDS diagnostic and audit test, IT-DMS-003 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-005, SCN-ADAS-DMS-006, SCN-ADAS-DMS-007 | Draft |
| REQ-ADAS-DMS-011 | Timing budget and deadline supervision | SWC-ADAS-DMS shall publish driver state within 150 ms (illustrative) from frame capture, maintain the 10 Hz output cadence, and report execution overruns/missed deadlines to Platform Health Management; a late result shall be marked invalid rather than published as current. | Driver-state latency matters for warning/takeover timing; late data must not be treated as current. | B | ADAS domain README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | Test: HIL timing/WCET/overload tests, timing analysis | SCN-ADAS-DMS-001, SCN-ADAS-DMS-004, SCN-ADAS-DMS-005 | Draft |
| REQ-ADAS-DMS-012 | Configuration and calibration validation | SWC-ADAS-DMS shall load signed camera-mount calibration, model version and thresholds at startup/update, verify signature and compatibility, and keep DMS unavailable or degraded with a DTC when configuration is missing, mismatched or invalid; reconfiguration shall require an authenticated session. | Wrong calibration/model versions cause systematic driver-state errors; update and service changes must be gated. | B | ISO/SAE 21434:2021; UNECE R156 (EUR-Lex 2021/388); ADAS domain README sections 5.3 and 5.4; engineering assumption | Test: HIL/SIL config integrity tests, service routine test, UT-DMS-005 | SCN-ADAS-DMS-007 | Draft |

### Scenario Records

#### SCN-ADAS-DMS-001: Attentive driver nominal monitoring

- **Scenario ID and Title:** SCN-ADAS-DMS-001 - Attentive driver nominal monitoring.
- **Preconditions (Given):** ECU initialised; DMS in Monitoring; camera and IR self-test passed; signed config/model valid; driver seated, eyes on road, well-lit cabin in NIR range; vehicle in READY.
- **Trigger (When):** Cyclic 100 ms driver-state evaluation runs during assisted driving.
- **Expected Behavior (Then):** NIR frames are captured with synchronized illumination within current/duty limits, face/gaze/eye features and classification produce an attentive state with nominal confidence, `DriverState` is published at 10 Hz (illustrative) with valid E2E and timestamp, no warning is requested, and raw frames are deleted after feature extraction.
- **Fault Injection:** One dropped frame, a brief glance away, and a blink during the cycle.
- **Recovery:** Dropped frame does not exceed timeout; brief glance/blink is smoothed by the time filter and updated within the next cycles; no false warning and no state change.
- **Linked Requirements:** REQ-ADAS-DMS-001, REQ-ADAS-DMS-002, REQ-ADAS-DMS-004, REQ-ADAS-DMS-008, REQ-ADAS-DMS-011.

#### SCN-ADAS-DMS-002: Drowsiness onset and recovery

- **Scenario ID and Title:** SCN-ADAS-DMS-002 - Drowsiness onset and recovery.
- **Preconditions (Given):** DMS Monitoring; driver attentive; valid calibration; active assisted-driving feature.
- **Trigger (When):** Driver exhibits sustained long eye closure/rising PERCLOS or yawning beyond the configured persistence window (illustrative 2-4 s).
- **Expected Behavior (Then):** Drowsiness level/score rises with confidence, time filter confirms sustained evidence, `DriverState` is updated, `DmsWarning` escalates and HMI/PLAN receive the warning level; when the driver becomes attentive for the recovery window, the warning de-escalates with hysteresis; metadata event is logged without imagery.
- **Fault Injection:** Brief eye closure that does not exceed the persistence window, warning path delay, threshold-boundary oscillation.
- **Recovery:** Brief closure does not trigger a warning; path delay does not lose state (warning delivered with timestamp or DTC if path failed); hysteresis prevents repeated on/off warnings; state returns to attentive after sustained recovery.
- **Linked Requirements:** REQ-ADAS-DMS-002, REQ-ADAS-DMS-003, REQ-ADAS-DMS-004, REQ-ADAS-DMS-005, REQ-ADAS-DMS-010.

#### SCN-ADAS-DMS-003: Distraction detection and warning escalation

- **Scenario ID and Title:** SCN-ADAS-DMS-003 - Distraction detection and warning escalation.
- **Preconditions (Given):** DMS Monitoring; driver present; camera quality valid; L2 assistance Active.
- **Trigger (When):** Driver gaze/head pose moves off-road (for example looking at a phone or centre console) and stays off-road beyond the configured persistence window.
- **Expected Behavior (Then):** Distraction level rises, `DriverState` reports the distraction state and confidence, `DmsWarning` requests a distraction warning, PLAN escalates warning/reduces or withdraws assistance per configuration, and the event is recorded without raw imagery; state recovers after sustained attention.
- **Fault Injection:** Repeated quick glances (should not trigger), head pose near threshold, HMI warning channel unavailable.
- **Recovery:** Quick glances are debounced; boundary case uses hysteresis; HMI channel failure causes a diagnostic event and fallback warning path (VIF/body telltale path) where available; sustained attention clears the warning.
- **Linked Requirements:** REQ-ADAS-DMS-002, REQ-ADAS-DMS-003, REQ-ADAS-DMS-004, REQ-ADAS-DMS-005, REQ-ADAS-DMS-010.

#### SCN-ADAS-DMS-004: Camera occlusion, IR fault or difficult eyewear/lighting

- **Scenario ID and Title:** SCN-ADAS-DMS-004 - Camera occlusion, IR fault or difficult eyewear/lighting.
- **Preconditions (Given):** DMS Monitoring; vehicle context (steering activity/hands-on) available; fallback configured.
- **Trigger (When):** Camera is occluded by a hand/object, IR illuminator driver reports a fault, strong sunlight or IR-absorbing sunglasses cause low confidence, or no face is detected.
- **Expected Behavior (Then):** After debounce DMS enters Degraded (then Unavailable beyond timeout), marks `DriverState` degraded/unavailable with validity and confidence, uses indirect steering-activity/hands-on indicators only as a lower-confidence fallback where configured, raises the DMS-unavailable warning, and prompts PLAN to restrict L2 or escalate takeover/MRM; IR current is shut off safely on driver fault; DTC requested after persistent failure.
- **Fault Injection:** Simulated occlusion, IR LED open/short, direct sunlight, dark cabin, sunglasses, face covering, camera lens contamination, persistent no-face.
- **Recovery:** When frames and confidence are valid for the recovery period (illustrative 1 s), Monitoring resumes and available warning clears; persistent no-face remains Unavailable; IR/lens fault requires service or cleaning; no false attentive state during fault.
- **Linked Requirements:** REQ-ADAS-DMS-001, REQ-ADAS-DMS-004, REQ-ADAS-DMS-005, REQ-ADAS-DMS-006, REQ-ADAS-DMS-007, REQ-ADAS-DMS-011.

#### SCN-ADAS-DMS-005: Frame timeout, low voltage or deadline miss

- **Scenario ID and Title:** SCN-ADAS-DMS-005 - Frame timeout, low voltage or deadline miss.
- **Preconditions (Given):** DMS Monitoring; compute SoC under PHM supervision; 12 V supply nominal.
- **Trigger (When):** Camera frames stop beyond 100 ms (illustrative), compute load causes the 150 ms (illustrative) frame-to-output deadline to be missed, or supply voltage falls below the operating threshold.
- **Expected Behavior (Then):** DMS marks the affected output invalid/unavailable, does not publish late state as current, reports the missed deadline/timeout to PHM, requests DMS-unavailable warning and degrades safely; during low voltage the ECU inhibits/withdraws outputs and restarts cleanly.
- **Fault Injection:** Camera link dropout, forced WCET overrun, memory/CPU pressure from QM workload, supply sag and recovery.
- **Recovery:** After valid frames/timing and supply return, Init/self-test passes and Monitoring resumes after the recovery time; QM workloads are shed first; overruns logged as timing faults.
- **Linked Requirements:** REQ-ADAS-DMS-004, REQ-ADAS-DMS-006, REQ-ADAS-DMS-010, REQ-ADAS-DMS-011.

#### SCN-ADAS-DMS-006: Privacy audit, no raw image retention or transmission

- **Scenario ID and Title:** SCN-ADAS-DMS-006 - Privacy audit, no raw image retention or transmission.
- **Preconditions (Given):** DMS Monitoring; privacy audit tooling and memory/bus/network monitoring active; normal driving session with warnings and without warnings.
- **Trigger (When):** Auditor inspects memory, storage, service/network traffic and diagnostic interfaces for any raw-frame retention or export while DMS is processing frames and emitting warnings.
- **Expected Behavior (Then):** Raw frames exist only in volatile processing buffers and are overwritten/deleted immediately after feature extraction; no raw image is stored in NVM/storage, written to logs or transmitted over service/diagnostic interfaces; only derived `DriverState`, warning levels and metadata/audit counters leave the SWC; no biometric identity template is created.
- **Fault Injection:** Attempted diagnostic read of raw frame buffer, crash/dump scenario, power loss during processing, logging enabled at maximum verbosity.
- **Recovery:** No raw image is recoverable from persistent storage, dump or logs; unauthorised raw-frame read attempts are rejected and logged; after restart, audit counters confirm zero retained frames.
- **Linked Requirements:** REQ-ADAS-DMS-008, REQ-ADAS-DMS-010.

#### SCN-ADAS-DMS-007: Tampered camera input or unsigned model update

- **Scenario ID and Title:** SCN-ADAS-DMS-007 - Tampered camera input or unsigned model update.
- **Preconditions (Given):** DMS Init or Monitoring; signed configuration/model policy enforced; security logging active.
- **Trigger (When):** An unsigned or version-mismatched DMS model/config package is offered, or the camera input shows an implausible IR pattern/tamper/replay.
- **Expected Behavior (Then):** Invalid package is rejected and the previous valid configuration (if any) remains or DMS stays unavailable with DTC; tampered camera input is marked untrusted and `DriverState` becomes degraded/unavailable; a security event is logged with context; no false attentive output is produced.
- **Fault Injection:** Unsigned model, modified threshold file, replayed IR pattern, camera connector tamper, attempted debug/raw-frame access.
- **Recovery:** Installing a valid signed package or restoring the camera/connection and passing self-test allows Init/Monitoring; security logs are retained; DTC heals per diagnostic configuration.
- **Linked Requirements:** REQ-ADAS-DMS-009, REQ-ADAS-DMS-010, REQ-ADAS-DMS-012.

#### SCN-ADAS-DMS-008: Diverse driver, face covering or extreme head pose (SOTIF)

- **Scenario ID and Title:** SCN-ADAS-DMS-008 - Diverse driver, face covering or extreme head pose (SOTIF).
- **Preconditions (Given):** DMS Monitoring; test matrix includes diverse ages, skin tones, eyewear, face coverings, beards, hairstyles and head poses; vehicle in READY.
- **Trigger (When):** Driver with sunglasses/face covering or an extreme head pose (for example looking down or turning) yields low confidence or features outside the validated training distribution.
- **Expected Behavior (Then):** DMS monitors configured triggering conditions, reduces confidence or declares Degraded/Unavailable rather than outputting an unsupported attentive or drowsy classification; warning/unavailable state is conveyed to PLAN/HMI; the event is recorded as a SOTIF trigger condition for field monitoring.
- **Fault Injection:** Sunglasses at night, medical face mask, passenger leaning into frame, hand near face, strong IR sunlight, occupant out of frame, diverse-driver dataset slices with poor confidence.
- **Recovery:** When face/quality returns within the validated envelope, Monitoring resumes; systematic low-confidence groups are logged for model improvement; no false attentive state in low-confidence cases.
- **Linked Requirements:** REQ-ADAS-DMS-002, REQ-ADAS-DMS-005, REQ-ADAS-DMS-006, REQ-ADAS-DMS-007.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `state` | enum Off/Init/Monitoring/Degraded/Unavailable/Fault | DMS operating state |
| `frameAge`, `lastFrameTimestamp` | uint16 (ms) / timestamp | Frame freshness and latency measurement |
| `irSetpoint`, `irMeasuredCurrent`, `irFault` | uint16 / bool | Illumination control and feedback |
| `faceDetected`, `faceConfidence`, `gazeZone`, `headPose` | bool / float / enum / struct | Per-frame tracking outputs (illustrative) |
| `eyeOpenness`, `perclos`, `blinkRate`, `yawnScore` | float | Fatigue indicators (illustrative) |
| `drowsinessLevel`, `distractionLevel`, `confidence` | enum / float | Debounced classification output |
| `thresholdTimers` | uint16 (ms) | Persistence windows for warnings and face loss |
| `fallbackActive`, `fallbackSource` | bool / enum | Indirect-indicator fallback state |
| `sotifTriggerFlags` | bitfield | Active triggering conditions (sunglasses, occlusion, lighting, pose, etc.) |
| `dmsAvailable`, `stateValid` | bool | Validity flags for consumers |
| `privacyCounters` (framesProcessed, framesRetained, framesExported) | uint32 | Audit evidence; retained/exported expected 0 |
| `configVersion`, `configSignatureValid`, `modelVersion` | string / bool | Model/config identity |
| `securityTamperFlag` | bool | Camera tamper/replay detection |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Invalid/missing camera frame | Frame age > 100 ms or transport integrity failure | Enter Degraded after debounce; mark output degraded/unavailable; request DTC if persistent | PLAN/HMI, diagnostics |
| Face not detected / low confidence | Face detector and quality monitor | Debounce; Degraded -> Unavailable after timeout; use indirect fallback only if configured; never report attentive when unknown | PLAN/HMI, diagnostics |
| Occlusion / sunlight / eyewear (SOTIF trigger) | Quality and confidence indicators, trigger-condition monitor | Reduce confidence or mark unavailable; flag SOTIF condition; no unsupported classification | PLAN/HMI, diagnostics/field monitoring |
| IR illuminator fault / over-current | Driver fault flag, current feedback | Switch illumination off; Fault/Degraded; DTC; eye-safety default off | PLAN/HMI, diagnostics |
| Camera tamper/replay suspicion | Frame statistics, pattern plausibility, integrity checks | Mark input untrusted; degraded/unavailable; security event; no false attentive output | PLAN/HMI, security log |
| Invalid/mismatched model or config | Signature/CRC/version check | Reject package; keep previous valid config or enter Fault; DTC/security event | Diagnostics, HMI |
| Deadline miss / overrun | Cycle/frame-age timer and PHM | Mark result invalid; do not publish late state as current; shed QM load; report | PHM, PLAN/HMI, diagnostics |
| Warning/HMI output path failure | Service/diagnostic acknowledgment or timeout | Store diagnostic event; fallback warning path via VIF/body/safety island where available | PLAN/safety island, diagnostics |
| RAM/ROM/clock/self-test failure | Startup/runtime BIST, lockstep/ECC, watchdog | Fault; no output; reset via platform; illumination off | Safety island, diagnostics |
| Attempted raw-frame access/export | Interface/access policy and privacy audit | Deny request; log security/privacy event; raw frames remain in volatile processing only | Security log, diagnostics |

## 8. Scheduling and Resource Notes

- **Execution model:** Adaptive AUTOSAR application on the compute SoC safety partition (POSIX OS under the hypervisor; see [architecture.md](../architecture.md)). Camera capture/illumination sync runs at frame rate (30-60 fps, illustrative); inference runs on CPU/GPU/NPU within the safety VM budget; the filter/warning/publication runnable runs at 10 Hz (100 ms) with higher priority than diagnostics/logging.
- **WCET / latency budget (illustrative):** capture + IR sync <= 5 ms; feature extraction and classification <= 100 ms; filtering and publication <= 5 ms; total frame-to-`DriverState` <= 150 ms with 10 Hz output. These are engineering assumptions to be refined with measured WCET and the end-to-end takeover/warning budget in [working-concept.md](../working-concept.md).
- **Memory:** bounded frame ring (for example two or three buffers, illustrative); zero-copy where possible; pre-allocated feature/inference buffers; no raw frame logging; derived-state and audit counters in small protected buffers; no dynamic allocation in the cyclic path.
- **Reentrancy and data consistency:** double-buffered `DriverState` snapshot with sequence counter and timestamp; E2E applied at publication; camera callback enqueues frame descriptors only; inference and filter stages are single-writer; privacy buffer zeroisation/overwrite policy enforced before reuse.
- **Isolation:** DMS cannot call chassis/VIF actuation paths directly; `DriverState` is consumed by PLAN, and warnings go through VIF/HMI. Raw camera buffers are not shared with the Linux QM VM; debug/raw-frame access is locked and authenticated.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-DMS-001` IR capture/illumination timing and limits; `UT-DMS-002` feature/classification logic with recorded fixtures; `UT-DMS-003` debounce/hysteresis/warning timing; `UT-DMS-004` fallback/degradation state machine; `UT-DMS-005` config/model signature validation | All states/timers/thresholds covered; no false attentive output when invalid; illumination limits respected; ASIL B coverage per ISO 26262-6; privacy buffer zeroisation verified |
| Integration | `IT-DMS-001` `DriverState` service to PLAN with E2E/timeout; `IT-DMS-002` `DmsWarning` to VIF/HMI; `IT-DMS-003` diagnostics/DTC and privacy audit event path | Service E2E/timeouts verified; warning path delivers levels; DTCs readable; audit events contain no imagery |
| SIL | `SIL-DMS-001` recorded-video and synthetic scenario replay covering drowsy/distracted/occluded/diverse-driver cases and fault injection | Detection/fallback/hysteresis behavior within scenario tolerances; no unvalidated attentive output; latency budget met on target-equivalent platform |
| HIL | `HIL-DMS-001` nominal attentive cycle; `HIL-DMS-002` drowsiness/distraction warning escalation; `HIL-DMS-003` occlusion/IR fault/no-face fallback; `HIL-DMS-004` SOTIF/diverse-driver triggers; `HIL-DMS-005` timeout/low-voltage/deadline miss; `HIL-DMS-006` warning path failure and recovery | Latency <= 150 ms (illustrative); 10 Hz cadence; correct warning/fallback transitions; DTCs stored; recovery within limits |
| Privacy | `PRIV-DMS-001` memory/storage/bus/network/diagnostic audit for raw-frame retention or export | No raw image retained, stored, exported or transmitted; zeroisation verified; privacy event path works; no biometric template created |
| Security | `SEC-DMS-001` unsigned/mismatched model/config, camera replay/tamper, raw-frame/debug access, fuzzing of camera metadata | Invalid packages/inputs rejected; untrusted input degrades state; no raw-frame access; events logged; no crash/memory corruption |
| Vehicle | Test-track/real-vehicle trials with diverse drivers, eyewear, lighting, seating positions and warning/takeover observation | Meets DDAW/ADDW and OEM performance expectations within the validated ODD; no false attentive outputs; warnings perceivable |

## 10. Traceability

| Upstream requirement / source | This SWC requirement | Scenario | Test |
|---|---|---|---|
| [ADAS domain README](../../../book/02-domains/adas/README.md) sections 2 and 3 (in-cabin DMS camera; driver monitoring and HMI); ISO 21448:2022; ISO/PAS 8800:2024 | REQ-ADAS-DMS-001, REQ-ADAS-DMS-002, REQ-ADAS-DMS-007 | SCN-ADAS-DMS-001, SCN-ADAS-DMS-008 | HIL-DMS-001, HIL-DMS-004, UT-DMS-002, SIL-DMS-001 |
| ADAS domain README sections 3 and 5.1; SAE J3016 (driver supervision/fallback role); ISO 21448:2022 | REQ-ADAS-DMS-003, REQ-ADAS-DMS-004, REQ-ADAS-DMS-006 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-004, SCN-ADAS-DMS-005 | HIL-DMS-002, HIL-DMS-003, HIL-DMS-005, IT-DMS-001, UT-DMS-003, UT-DMS-004 |
| Regulation (EU) 2019/2144 Article 6(3) and recital 10 (DDAW/ADDW; no unnecessary retention; no biometric identification); Commission Delegated Regulation (EU) 2021/1341; GDPR | REQ-ADAS-DMS-005, REQ-ADAS-DMS-008 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-006 | PRIV-DMS-001, HIL-DMS-002, IT-DMS-002, IT-DMS-003 |
| Regulation (EU) 2019/2144; Commission Delegated Regulation (EU) 2021/1341; ADAS domain README section 5.1 | REQ-ADAS-DMS-005 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-004 | HIL-DMS-002, HIL-DMS-004, IT-DMS-002 |
| ADAS domain README sections 5.2, 5.3 and 5.4; ISO/SAE 21434:2021; UNECE R155; UNECE R156; ISO 14229-1:2026; ISO 13400-2:2025 | REQ-ADAS-DMS-009, REQ-ADAS-DMS-010, REQ-ADAS-DMS-012 | SCN-ADAS-DMS-007, SCN-ADAS-DMS-005, SCN-ADAS-DMS-006 | SEC-DMS-001, HIL-DMS-006, IT-DMS-003, UT-DMS-005 |
| ADAS domain README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | REQ-ADAS-DMS-011 | SCN-ADAS-DMS-005 | HIL-DMS-005, UT-DMS-004 |

**V-model note.** No ADAS feature specification exists yet in `specs/NNN-*` (checked 2026-12-25). When one is created, map `REQ-ADAS-DMS-NNN` into the feature-level `REQ`/`SYS`/`ARCH`/`MOD` chain and paired ATP/STP/ITP/UTP tests per the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). Consolidated trace: [requirements-trace.md](../requirements-trace.md).

## 11. References

1. [ADAS/AD domain README](../../../book/02-domains/adas/README.md) (accessed 2026-12-25).
2. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html) and [ISO 26262-9:2018 - ASIL-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
3. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) and [ISO/PAS 8800:2024 - Road vehicles - Safety and artificial intelligence](https://www.iso.org/standard/83303.html) (accessed 2026-12-25).
4. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25).
5. [Regulation (EU) 2019/2144 - General Safety Regulation](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng) (accessed 2026-12-25).
6. [Commission Delegated Regulation (EU) 2021/1341 - driver drowsiness and attention warning systems](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng) (accessed 2026-12-25).
7. [Regulation (EU) 2016/679 - General Data Protection Regulation](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25).
8. [UNECE R155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25).
9. [UN Regulation No. 156, EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) (accessed 2026-12-25).
10. [ISO 14229-1:2026 - UDS application layer](https://www.iso.org/standard/87962.html) and [ISO 13400-2:2025 - DoIP](https://www.iso.org/standard/13400-2) (accessed 2026-12-25).
11. [SAE J3016_202609 - Driving automation taxonomy](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles) (accessed 2026-12-25).
12. [MIPI CSI-2 specification](https://www.mipi.org/specifications/csi-2) (accessed 2026-12-25).
13. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf) (accessed 2026-12-25).
14. [TUV SUD - Safety in ADAS/AD: SOTIF, a risk-based approach (whitepaper)](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf) (accessed 2026-12-25).
