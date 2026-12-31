# SWC-ADAS-PLAN: Behaviour, Motion Planning and Safety Supervision

**SWC ID:** SWC-ADAS-PLAN  
**Runs on:** ECU-ADAS-DC ([README](../README.md), [architecture](../architecture.md), [working concept](../working-concept.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

SWC-ADAS-PLAN turns the fused environment model, sensor health, driver state and vehicle motion state into behaviour decisions and a dynamically feasible motion request for ACC, LKA, AEB and low-speed manoeuvre interfaces. It enforces vehicle-dynamics constraints, applies driver-override priority, and hands every motion request to the independent safety-island monitor before any actuation request can reach the vehicle bus. The functional scope (ACC, LKA, AEB) is **illustrative**; the authoritative feature set and ASIL allocation come from the vehicle HARA and feature specifications.

## 1. Purpose and Responsibilities

**In scope**

- Behaviour planning and feature arbitration for the supported assistance functions (ACC, LKA, AEB and parking/low-speed manoeuvre interfaces as configured; illustrative scope).
- Path and trajectory generation with longitudinal acceleration, lateral steering/curvature, jerk and steering-rate constraints derived from the vehicle-dynamics envelope (illustrative).
- Planning-level safety checks: input validity, ODD/driver-state supervision, driver-override priority, request envelope limiting and deadline supervision.
- Motion-request publication and approval handshake with the independent safety-island monitor, plus feature status, driver warning/takeover-request output to HMI via SWC-ADAS-VIF.
- Diagnostic reporting of disengagements, rejected requests, monitor interventions and configuration faults.

**Out of scope**

- Perception, sensor fusion and sensor health classification ([SWC-ADAS-PERCEPT](SWC-ADAS-PERCEPT.md)).
- Driver gaze/drowsiness/distraction classification ([SWC-ADAS-DMS](SWC-ADAS-DMS.md)).
- Final actuator arbitration, CAN FD/SOME/IP vehicle bus handling, E2E on the vehicle bus and the actuator firewall ([SWC-ADAS-VIF](SWC-ADAS-VIF.md)).
- Chassis brake/steering actuation and stability interventions (EPS, ESC, brake-by-wire; [chassis domain](../../../book/02-domains/chassis/README.md)) and powertrain torque coordination ([powertrain domain](../../../book/02-domains/powertrain/README.md)).
- Rendering telltales/HMI (cockpit/cluster via VIF) and performing the independent safety-island monitor's own checking logic (separate safety-island function described in [architecture.md](../architecture.md)).

**Upstream context.** The [ADAS domain README](../../../book/02-domains/adas/README.md) describes the planning chain, ASIL examples and SOTIF/degradation approach; SAE J3016 defines the driving-automation levels (L0-L5) that bound who performs the dynamic driving task and fallback ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25). The requirement block `REQ-ADAS-PLAN-001..012`, scenarios `SCN-ADAS-PLAN-001..008`, use cases `UC-ADAS-PLAN-001..004` and interfaces `IF-ADAS-PLAN-001..011` are allocated here for the ECU layer. ASIL entries are **illustrative engineering assumptions pending the vehicle HARA** (ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25); public references show that motion-request and planning paths are commonly treated as ASIL D, often with ASIL B(D)/ASIL D decomposed implementations (see [architecture.md section 4](../architecture.md)).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-FusedEnvironmentModel | IF-ADAS-PLAN-001 `FusedEnvironmentModel` (cycle counter, timestamp, object list with pose/velocity/covariance/class/confidence, free space, lanes, ODD flags, E2E) | SWC-ADAS-PERCEPT via `ara::com` service | 50 ms (illustrative) | Timeout 100 ms (illustrative); stale/E2E-failing model invalidates the active plan |
| P-SensorHealth | IF-ADAS-PLAN-002 `SensorHealthStatus` (per-sensor/modality health, degradation level, SOTIF trigger flags, timestamp, validity) | SWC-ADAS-PERCEPT | 100 ms and on change (illustrative) | Timeout 300 ms (illustrative); default = feature restriction/unavailable |
| P-DriverState | IF-ADAS-PLAN-003 `DriverState` (driver presence, attention/gaze state, drowsiness level, distraction level, takeover readiness, validity, timestamp) | SWC-ADAS-DMS | 100 ms and on change (illustrative) | Timeout 300 ms (illustrative); default = driver state unknown -> restrict L2/L3 feature as configured |
| P-VehicleMotionState | IF-ADAS-PLAN-004 `VehicleMotionState` (speed, yaw rate, steering angle, wheel speeds, longitudinal/lateral acceleration, validity, timestamp) | SWC-ADAS-VIF | 10 ms (illustrative) | Timeout 30 ms (illustrative); invalid -> withdraw feature |
| P-DriverInput | IF-ADAS-PLAN-005 `DriverInput` (accelerator/brake request, steering torque/angle, turn stalk, cancel/engage buttons, gear, parking request, E2E, timestamp) | SWC-ADAS-VIF | 10 ms and event (illustrative) | Timeout 30 ms (illustrative); driver brake/steer input always has override priority |
| P-PlanningConfig | IF-ADAS-PLAN-011 `PlanningConfiguration` (signed vehicle-dynamics limits, feature/ODD configuration, model/threshold versions, signature status) | Platform Persistency / UCM via Adaptive AUTOSAR | Startup, update, configuration change | Signature/version check; invalid or mismatched configuration inhibits feature activation (REQ-ADAS-PLAN-012) |
| P-SafetyApproval | IF-ADAS-PLAN-007 `SafetyApproval` (request sequence, approval/rejection status, reason, challenge-response, monitor heartbeat echo) | Independent safety-island monitor (via IPC/SPI/Ethernet) | 10 ms (illustrative) | Timeout 30 ms (illustrative); missing/rejected approval -> no motion request |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-MotionRequest | IF-ADAS-PLAN-006 `MotionRequest` (request ID, timestamp, behaviour mode, longitudinal acceleration request, lateral steering/curvature request, gear/park request, validity, E2E) | Safety-island monitor -> SWC-ADAS-VIF | 20 ms (illustrative) | E2E protected; safe default = zero/no request and feature disengagement; never sent directly to vehicle bus |
| P-SafetyHandshake | IF-ADAS-PLAN-010 `SupervisionHeartbeat` (alive counter, request checksum, state, supervision checkpoints) | Independent safety-island monitor | 10 ms (illustrative) | Challenge-response/alive supervision; failure triggers fallback on the safety island |
| P-FeatureStatus | IF-ADAS-PLAN-008 `FeatureStatus` and `HmiRequest` (active feature, degradation level, engagement state, warning/takeover-request level, telltale request, reason, timestamp) | SWC-ADAS-VIF -> HMI/cockpit and body telltale path | 100 ms and on change (illustrative) | Default on invalid = feature unavailable + warning request where configured; rendered by HMI |
| P-PlanningDiag | IF-ADAS-PLAN-009 `PlanningDiagnosticEvent` (event ID, disengagement/intervention reason, freeze-frame context, DTC request, EDR/DSSAD event trigger where applicable) | Platform diagnostics / event recorder via VIF | Event | Used for UDS DTC storage and event data; no safety-critical actuation depends on this path |

## 3. Internal Behaviour and State Machine

**Functional submodules**

| Submodule | Responsibility | Key input | Key output |
|---|---|---|---|
| Behaviour planner | Select behaviour (lane keeping, follow, emergency braking, parking manoeuvre), manage feature engagement/disengagement and handover escalation | Environment model, health, driver input/state, ODD | Behaviour decision, takeover/MRM request |
| Trajectory and motion planner | Generate a dynamically feasible trajectory and longitudinal/lateral request within speed, acceleration, jerk, curvature and steering-rate limits (illustrative) | Behaviour decision, vehicle motion, environment | Candidate `MotionRequest` |
| Planning safety guard | Check input validity, ODD/driver state, driver-override priority, envelope limits and request freshness before submission; limit or reject infeasible requests | Candidate request, limits, inputs | Guarded request, rejection reason |
| Safety-monitor handshake client | Submit request and heartbeat to the independent safety-island monitor; only output requests carrying valid approval; fail safe on missing approval | Guarded request, `SafetyApproval` | Approved request to VIF path, failure state |
| Diagnostics and event reporter | Record disengagements, monitor interventions, rejected plans and configuration errors with freeze-frame context | Events | `PlanningDiagnosticEvent` |

**Vehicle-dynamics constraints and behaviour rules (illustrative).** The planner shall clip or reject trajectories that exceed configured limits: longitudinal acceleration/deceleration, lateral acceleration, jerk, steering angle and steering rate, and speed-dependent curvature. AEB may request deceleration up to the configured maximum emergency deceleration within the chassis capability; ACC/LKA comfort limits are lower. The exact numerical envelope is a vehicle-dynamics and HARA output, not fixed by this page. Driver brake/steer input above a calibrated override threshold, ESC/ABS intervention, loss of required inputs, or an ODD exit ends or overrides the ADAS request; takeover escalation and MRM request pass through VIF to HMI/chassis/body.

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Standby: init pass and approved configuration
    Standby --> Active: feature engaged and ODD satisfied
    Active --> Degraded: sensor health or driver state limited
    Degraded --> Active: conditions recovered and hysteresis passed
    Active --> Override: driver brake or steering override
    Override --> Standby: feature disengaged by driver
    Active --> Fallback: critical fault or ODD exit or approval lost
    Degraded --> Fallback: ODD exit or no recovery
    Fallback --> Standby: vehicle safe state reached and fault cleared
    Active --> Fault: planner or monitor fatal fault
    Degraded --> Fault: fatal fault
    Fault --> Off: service reset
```

| State | Meaning | Entry guards | Exit conditions |
|---|---|---|---|
| Off | Planner not running or after fatal fault | Power-off, reset, unrecoverable fault | Init pass and approved configuration -> Standby |
| Standby | Ready but no active motion request; output request = none/zero | Init complete; validated config; no latched fault | Driver engages a feature, activation preconditions and ODD are met -> Active |
| Active | Feature engaged; trajectory and motion request published at 20 ms (illustrative) with valid approval | Environment, health, driver state and vehicle motion valid; safety-monitor approval valid; no override | Sensor/driver restriction -> Degraded; driver override -> Override; critical fault, ODD exit or approval loss -> Fallback; fatal -> Fault |
| Degraded | Feature remains available at reduced capability or issues takeover request according to configuration; motion request limited | Sensor health degraded, SOTIF trigger flagged, DMS unavailable/low attention, reduced ODD | Conditions valid for recovery time with hysteresis (illustrative 1 s) -> Active; ODD exit or no recovery -> Fallback |
| Override | Driver command takes priority; ADAS longitudinal/lateral request is cancelled within one control cycle (illustrative); no torque/brake fight | Brake/steer input above override threshold, ESC/ABS intervention, cancel input | Driver releases/cancels -> Standby; driver re-engages only through fresh activation sequence |
| Fallback | Planner no longer proposes normal assistance; requests a handover/MRM through the safety-island fallback path; output request is zero or the validated fallback request from the safety island | Critical fault, unrecovered ODD exit, approval lost, DMS non-response escalation | Vehicle in safe state and fault cleared -> Standby (or Off/Fault) |
| Fault | Planner stopped; no motion request; DTC/event recorded | Fatal internal fault or unrecoverable validation failure | Reset/service -> Off |

**Timing and debounce rules (illustrative).** Input timeouts are 100 ms for the fused model, 300 ms for health/driver state and 30 ms for vehicle motion/driver input. The safety-approval handshake runs at 10 ms and a request without valid approval within 30 ms is not forwarded. Driver override cancels the current request within one 20 ms planning cycle. ODD degradation/recovery uses debounce and hysteresis to avoid mode chatter. All values are engineering assumptions to be replaced by HARA/FTTI-derived budgets.

## 4. Sequence Diagram

The sequence shows an ACC/AEB motion request with independent safety-island approval and driver-override handling. It corresponds to UC-ADAS-PLAN-001, UC-ADAS-PLAN-002 and UC-ADAS-PLAN-003.

```mermaid
sequenceDiagram
    autonumber
    participant P as SWC-ADAS-PERCEPT
    participant D as SWC-ADAS-DMS
    participant V as SWC-ADAS-VIF
    participant PL as SWC-ADAS-PLAN
    participant M as Safety island monitor
    participant H as HMI via VIF
    P->>PL: FusedEnvironmentModel and SensorHealthStatus
    D->>PL: DriverState and validity
    V->>PL: VehicleMotionState and DriverInput
    PL->>PL: Behaviour decision and trajectory generation
    PL->>PL: Check dynamics envelope and driver overrides
    PL->>M: MotionRequest and supervision heartbeat
    alt Request within envelope and inputs valid
        M->>M: Independent limit and plausibility check
        M->>PL: SafetyApproval accepted
        M->>V: Approved request to vehicle interface
    else Envelope exceeded or approval missing
        M->>PL: Rejection and fallback indication
        PL->>H: Feature disengagement and warning request
        M->>V: Fallback or safe request path
    end
    V-->>PL: Vehicle state and actuator feedback
    alt Driver brake or steering override
        V->>PL: DriverInput override above threshold
        PL->>PL: Cancel motion request within one cycle
        PL->>H: Feature disengaged and driver in control
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ADAS-PLAN-001 | Driver engages ACC on a highway with a valid lead vehicle | Validate inputs and ODD -> generate follow trajectory -> check limits -> safety approval -> publish motion request -> adapt to cut-in | Smooth gap/speed control; request approved and forwarded; status reported |
| UC-ADAS-PLAN-002 | Imminent collision detected in the fused environment model | Confirm hazard and TTC -> generate emergency deceleration request within chassis limits -> safety approval -> forward request -> report intervention | AEB request delivered within budget; event/DTC recorded where configured |
| UC-ADAS-PLAN-003 | Driver overrides or ODD exits during assistance | Detect override/ODD exit -> cancel request within one cycle -> request takeover/MRM as appropriate -> report disengagement | Driver in control or safe fallback active; no actuator fight; cause recorded |
| UC-ADAS-PLAN-004 | Planner proposes an out-of-envelope or stale request (fault injection or internal error) | Guard/monitor rejects or limits the request -> output safe zero/fallback request -> log diagnostic event -> require re-engagement | No unapproved motion request reaches VIF; safe degradation; DTC recorded |

### UC-ADAS-PLAN-001: Engage ACC and maintain a safe gap through a cut-in

- **Actor(s):** Driver (initiates/benefits); SWC-ADAS-PERCEPT, SWC-ADAS-VIF, SWC-ADAS-DMS, safety-island monitor (supporting).
- **Goal:** Maintain the set speed and a safe time gap while responding smoothly to a cut-in.
- **Preconditions:** Vehicle in READY; ACC available; valid environment model, vehicle motion state, health and driver state; ODD satisfied; safety-monitor handshake active.
- **Trigger:** Driver activates ACC and sets speed/gap; later a vehicle cuts into the lane.
- **Main Success Scenario:**
  1. PLAN validates inputs, driver request and ODD; feature enters Active.
  2. The behaviour planner selects follow mode and generates a trajectory respecting comfort acceleration/jerk limits (illustrative).
  3. The planning safety guard checks envelope and freshness; PLAN sends `MotionRequest` and heartbeat to the safety-island monitor.
  4. The monitor approves and forwards the request to VIF; VIF arbitrates and transmits it to chassis/powertrain; feedback returns.
  5. When the lead vehicle decelerates or a cut-in is confirmed, PLAN updates the trajectory smoothly and keeps the gap; status is published to HMI.
- **Alternative Scenarios:**
  - **A1 - Cut-in initially supported by radar only:** the object is used with low confidence and conservative limits until corroborated by camera/LiDAR; no harsh braking on an unconfirmed phantom.
  - **A2 - Driver presses accelerator:** driver demand overrides ACC acceleration if permitted by the feature specification; feature status shows override.
  - **A3 - Lead vehicle leaves lane:** behaviour returns to speed control smoothly within jerk limits.
- **Fault Scenarios:**
  - **F1 - Fused model becomes stale or E2E fails:** PLAN cancels the request within one cycle, reports disengagement/takeover request, and stores an event/DTC.
  - **F2 - Safety approval missing for 30 ms (illustrative):** request is not forwarded; PLAN enters Fallback and HMI is warned.
  - **F3 - DMS reports driver eyes-off/drowsy:** PLAN escalates warning and restricts/deactivates ACC according to configuration.
- **Postconditions:**
  - Success: approved ACC motion requests continue; gap and speed within configured tolerances; status visible to driver.
  - Failure / degraded: feature disengaged or restricted with warning; no unapproved/stale request forwarded.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-002, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-009 | SCN-ADAS-PLAN-001 | HIL-PLAN-001, UT-PLAN-001, SIL-PLAN-001 |
| REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-007, REQ-ADAS-PLAN-008 | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | HIL-PLAN-002, HIL-PLAN-004 |

### UC-ADAS-PLAN-002: Trigger AEB deceleration request on imminent collision

- **Actor(s):** Driver and other road users (beneficiaries); PERCEPT, safety-island monitor, VIF, chassis ESC/brake ECU (supporting).
- **Goal:** Deliver a deceleration request in time to avoid or mitigate a collision, within vehicle and actuator limits.
- **Preconditions:** AEB function enabled and available; valid fused model with a confirmed in-path hazard; vehicle speed and actuator status valid; safety approval active.
- **Trigger:** Confirmed object in the ego path with time-to-collision below the configured intervention threshold.
- **Main Success Scenario:**
  1. PERCEPT publishes a confirmed hazard track with covariance and confidence; PLAN assesses collision risk with vehicle motion state.
  2. PLAN generates an emergency deceleration request up to the configured maximum within the chassis capability and marks it as AEB intervention.
  3. The planning guard checks envelope/freshness; the safety-island monitor independently verifies plausibility and limits and forwards the approved request through VIF to ESC/brake.
  4. The actuator applies braking; feedback is returned by VIF; PLAN reports the intervention for event data/DTC and HMI warning.
  5. When the hazard clears or the vehicle stops, the request is released or held per the feature specification.
- **Alternative Scenarios:**
  - **A1 - Driver brakes simultaneously:** driver braking and AEB request are arbitrated; the stronger safe deceleration is applied; the feature does not release the brake unexpectedly.
  - **A2 - Hazard is a phantom target:** cross-modality plausibility prevents or downgrades the track; if the hazard is already confirmed and later rejected, the request is withdrawn without causing instability.
- **Fault Scenarios:**
  - **F1 - Safety monitor rejects the request as exceeding the envelope:** the monitor limits or blocks it and signals fallback; PLAN records the rejection.
  - **F2 - Actuator feedback reports unavailability:** VIF marks the actuator unavailable; PLAN reports degradation and logs a DTC; fallback follows the functional safety concept.
  - **F3 - Low voltage:** VIF inhibits new actuation requests; AEB availability is reported false; the driver is warned.
- **Postconditions:**
  - Success: AEB request approved and forwarded within the timing budget; intervention documented.
  - Failure / degraded: request blocked/limited with explicit reason; no unapproved or stale braking command.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-004, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-009, REQ-ADAS-PLAN-010 | SCN-ADAS-PLAN-002 | HIL-PLAN-003, SIL-PLAN-001, UT-PLAN-001 |
| REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-011 | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | HIL-PLAN-002, HIL-PLAN-005 |

### UC-ADAS-PLAN-003: Hand control back on driver override or ODD exit

- **Actor(s):** Driver (takes back control); DMS, PERCEPT, VIF, safety-island monitor, HMI (supporting).
- **Goal:** Return control cleanly without fighting the driver and escalate to takeover/MRM only as specified.
- **Preconditions:** An assistance feature is Active (ACC/LKA or automated function); driver present or fallback-ready as applicable.
- **Trigger:** Driver applies brake/steering torque above override threshold, presses cancel, or PERCEPT/DMS reports an ODD exit.
- **Main Success Scenario:**
  1. VIF reports driver override or PERCEPT/DMS reports an ODD exit/degraded health.
  2. PLAN stops proposing the normal trajectory; on driver override it cancels the motion request within one control cycle (illustrative) and enters Override -> Standby.
  3. On ODD exit the planner issues a takeover request with escalating warning level through VIF/HMI; if the driver does not respond, it requests the safety-island fallback/MRM path.
  4. VIF returns actuator feedback; PLAN records the disengagement reason and context in diagnostics.
- **Alternative Scenarios:**
  - **A1 - Transient sensor degradation recovers within hysteresis:** the feature remains Active at reduced capability rather than disengaging; the driver is informed.
  - **A2 - Driver re-engages immediately after override:** a fresh engagement sequence is required; old request state is discarded.
- **Fault Scenarios:**
  - **F1 - DMS unavailable:** driver state is unknown; for L2 assistance PLAN restricts/deactivates features per configuration; for L3 it escalates to takeover/MRM.
  - **F2 - HMI output fails:** PLAN cannot deliver warnings; fallback path on the safety island and VIF body/HMI path is used; DTC recorded.
- **Postconditions:**
  - Success: no conflict with driver input; takeover/MRM path active when required; cause recorded.
  - Failure / degraded: defined fallback/MRM request via safety island; driver warning attempted through independent path.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PLAN-003, REQ-ADAS-PLAN-007, REQ-ADAS-PLAN-008 | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | HIL-PLAN-002, HIL-PLAN-004, HIL-PLAN-005 |
| REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-009, REQ-ADAS-PLAN-011 | SCN-ADAS-PLAN-006, SCN-ADAS-PLAN-008 | HIL-PLAN-006, UT-PLAN-004 |

### UC-ADAS-PLAN-004: Block an implausible plan via safety supervision and fall back

- **Actor(s):** Independent safety-island monitor (primary approver); VIF, HMI, diagnostics (supporting).
- **Goal:** Ensure no out-of-envelope, stale or corrupted motion request is forwarded even when the planner itself misbehaves.
- **Preconditions:** Planner Active; safety-monitor handshake and heartbeat running; vehicle motion state valid.
- **Trigger:** Planner proposes a request beyond acceleration/steering/rate limits, misses its deadline, sends inconsistent sequence/checksum, or approval is not received in time.
- **Main Success Scenario:**
  1. PLAN's internal guard or the independent safety-island monitor detects the violation.
  2. The request is limited or rejected; PLAN outputs no request (zero/standby) and enters Fallback when required.
  3. The safety island executes the configured fallback path (handover request, controlled stop/MRM if applicable) through VIF; PLAN reports the event with reason and freeze-frame context.
  4. Re-engagement requires a fresh driver activation and valid inputs; fault is recorded.
- **Alternative Scenarios:**
  - **A1 - Single transient over-limit sample:** rate limiting clamps the request and a debounce/hysteresis check avoids unnecessary disengagement, while the event is still counted.
  - **A2 - Planner failure contained:** hypervisor/PHM restarts the planner process; safety-island fallback remains active during restart; state is reset.
- **Fault Scenarios:**
  - **F1 - Approval channel corrupted or spoofed:** monitor/client rejects invalid responses; request is not forwarded; security/FFI event logged.
  - **F2 - Planner fails to meet deadline:** PHM reports the overrun; request ages out and is not forwarded; fallback is triggered.
- **Postconditions:**
  - Success: no unapproved request reaches VIF; fallback/handover active; fault recorded.
  - Failure / degraded: if the safety island path also fails, VIF's actuator firewall blocks unapproved requests and the vehicle falls back to the chassis/driver path.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-010 | SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-008 | HIL-PLAN-002, HIL-PLAN-006, SIL-PLAN-001 |
| REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-009, REQ-ADAS-PLAN-011, REQ-ADAS-PLAN-012 | SCN-ADAS-PLAN-006, SCN-ADAS-PLAN-005 | HIL-PLAN-002, HIL-PLAN-005, UT-PLAN-004 |

## 6. Requirements

All ASIL entries are illustrative allocations pending the vehicle HARA; they are not a claim of compliance. `Source` cites the domain context, standard or explicit engineering assumption.

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-ADAS-PLAN-001 | Dynamically feasible trajectory generation | SWC-ADAS-PLAN shall generate a trajectory and motion request at a 50 ms planning cycle (illustrative) that respects the configured longitudinal acceleration/deceleration, lateral acceleration, jerk, curvature, steering-angle and steering-rate limits (illustrative), and shall reject or clip any candidate outside the envelope before publication. | Feasible, comfortable motion and prevention of loss-of-control requests; vehicle-dynamics limits are safety constraints. | D | ADAS domain README sections 3 and 5.1; chassis domain README; engineering assumption (illustrative ASIL pending HARA) | Test: SIL unit/algorithm test, HIL scenario replay, vehicle dynamics analysis | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002 | Draft |
| REQ-ADAS-PLAN-002 | ACC longitudinal planning interface | SWC-ADAS-PLAN shall provide an ACC longitudinal planning interface that maintains the set speed and configured time gap to a confirmed lead vehicle, responds smoothly to cut-ins and lead-vehicle deceleration within comfort limits (illustrative), and yields to driver override and ESC/chassis interventions. | Core longitudinal assistance function; must be predictable and overrideable by the driver. | D | ADAS domain README sections 3 and 5.1; SAE J3016 (Level 1/2 scope); engineering assumption | Test: HIL ACC cut-in scenario, SIL, vehicle test | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-003 | Draft |
| REQ-ADAS-PLAN-003 | LKA lateral planning interface | SWC-ADAS-PLAN shall provide a lane-keeping/lane-centring lateral steering request interface that keeps the vehicle within the lane boundaries while lane markings are valid, limits steering rate/angle to the configured envelope, and withdraws with a takeover warning on lane loss, degraded lateral sensing or driver steering override. | Lateral assistance can steer the vehicle; lane loss and override must be handled deterministically. | D | ADAS domain README sections 3 and 5.1; chassis EPS interface; engineering assumption | Test: HIL lane-loss/override scenarios, SIL, vehicle test | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004 | Draft |
| REQ-ADAS-PLAN-004 | AEB deceleration planning interface | SWC-ADAS-PLAN shall provide an AEB deceleration request interface that, on a confirmed in-path hazard with time-to-collision below the configured threshold, requests emergency deceleration up to the configured maximum within chassis capability, marks the intervention for event/DTC reporting, and does not release a latched braking request until the hazard clears or the specified condition ends. | Collision avoidance/mitigation is a safety-critical intervention; must be confirmed, bounded and correctly released. | D | ADAS domain README sections 3 and 5.1 (AEB HARA example); chassis domain README; engineering assumption | Test: HIL AEB scenarios, SIL, proving-ground test | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-005 | Draft |
| REQ-ADAS-PLAN-005 | Planning safety guard and monitor handshake | SWC-ADAS-PLAN shall validate every candidate request against input validity, the vehicle-dynamics envelope and candidate freshness before submission, shall submit each request and a supervision heartbeat to the independent safety-island monitor, and shall not treat a request as approved without a valid matching `SafetyApproval` within 30 ms (illustrative). | The planner runs on a high-performance SoC; an independent monitor must be able to block implausible or stale requests. | D | ISO 26262-9:2018; ADAS domain README section 5.1 (safety island/redundant evaluator practice); NXP safety processor example | Test: HIL fault injection (out-of-envelope request, missing approval), SIL | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | Draft |
| REQ-ADAS-PLAN-006 | Fail-safe request timing and zero-request default | SWC-ADAS-PLAN shall output no motion request (zero/standby) or the safety-island fallback request when approval, input data, or the planning deadline is missed; it shall cancel/replace an active request within 50 ms (illustrative) of detecting loss of validity and shall not repeat stale commands. | Stale or unapproved motion commands can cause unintended braking/steering; fail-safe default is no request. | D | ADAS domain README section 5.1; AUTOSAR E2E Protocol; ISO 26262-3:2018; engineering assumption | Test: HIL timeout/E2E/deadline fault injection, SIL unit test | SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-006, SCN-ADAS-PLAN-008 | Draft |
| REQ-ADAS-PLAN-007 | ODD and driver-state supervision | SWC-ADAS-PLAN shall monitor ODD availability from PERCEPT health and DMS driver state, shall issue a feature restriction/takeover request with escalating warning level when conditions leave the ODD or driver state becomes unavailable/unsuited, and shall request the safety-island fallback/MRM path when the driver does not respond within the configured escalation time (illustrative). | Automated/assisted functions must handle ODD exits and driver unavailability without silent continuation. | D | ISO 21448:2022; SAE J3016_202609; UN R157 01 series; ADAS domain README section 5.1; engineering assumption | Test: HIL ODD-exit and non-response scenarios, SIL | SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | Draft |
| REQ-ADAS-PLAN-008 | Driver override priority | SWC-ADAS-PLAN shall treat driver braking or steering above the calibrated override threshold, feature cancel input and ESC/ABS/chassis intervention as highest priority, shall cancel or yield the ADAS motion request within one 20 ms planning cycle (illustrative) without opposing the driver, and shall require a fresh engagement after override. | The driver must always be able to override assistance; control fight is hazardous. | D | UN R157 01 series (driver override); chassis domain README (driver/chassis authority); ADAS domain README section 5.1; engineering assumption | Test: HIL driver-override and ESC-intervention tests, vehicle test | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | Draft |
| REQ-ADAS-PLAN-009 | E2E-protected motion request and freshness | SWC-ADAS-PLAN shall protect every `MotionRequest` with an AUTOSAR E2E profile (CRC, sequence counter, data ID) and a fresh timestamp/request ID, and shall set a defined invalid/zero state when it cannot produce a valid request. | The motion-request path is safety-critical and crosses the SoC-to-safety-island boundary. | D | AUTOSAR E2E Protocol; ADAS domain README section 5.1; engineering assumption | Test: HIL E2E corruption/replay/timeout tests, integration test | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-006 | Draft |
| REQ-ADAS-PLAN-010 | Planning timing budget and deadline supervision | SWC-ADAS-PLAN shall publish a planning result within 20 ms (illustrative) of receiving a valid fused model and shall report overruns/missed deadlines to Platform Health Management; a late result shall be marked invalid rather than forwarded. | The end-to-end latency budget requires bounded planning latency; late commands are unsafe. | D | ADAS domain README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | Test: HIL WCET/overload tests, timing analysis | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-008 | Draft |
| REQ-ADAS-PLAN-011 | Diagnostics and event recording | SWC-ADAS-PLAN shall emit diagnostic events with reason and freeze-frame context (feature state, speed, sensor health, driver state, rejected-request reason) for disengagements, monitor interventions, ODD exits, deadline misses and configuration faults, and shall request EDR/DSSAD event storage where the feature specification requires it. | Workshop diagnosis, safety monitoring and regulatory event recording need traceable context. | QM | ADAS domain README sections 5.1, 5.3 and 5.4; ISO 14229-1:2026; engineering assumption | Test: HIL diagnostics/event-recording test, integration test | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-006, SCN-ADAS-PLAN-007 | Draft |
| REQ-ADAS-PLAN-012 | Signed configuration and authenticated changes | SWC-ADAS-PLAN shall load only signed, version-compatible planning/vehicle-dynamics configuration and model packages, shall reject mismatches or signature failures with a DTC and feature inhibition, and shall require an authenticated diagnostic session for any configuration or tuning write. | Tampered limits/configuration or unapproved updates could bypass safety constraints. | B | ISO/SAE 21434:2021; UNECE R156 (EUR-Lex 2021/388); ADAS domain README sections 5.2 and 5.4; engineering assumption | Test: HIL/SIL configuration integrity and auth tests, security review | SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | Draft |

### Scenario Records

#### SCN-ADAS-PLAN-001: ACC follow and cut-in response

- **Scenario ID and Title:** SCN-ADAS-PLAN-001 - ACC follow and cut-in response.
- **Preconditions (Given):** Vehicle in READY at 100 km/h (illustrative), ACC Active with a 2 s time gap, valid fused model with confirmed lead vehicle, valid driver state and safety-monitor handshake.
- **Trigger (When):** The lead vehicle decelerates moderately, then a second vehicle cuts in at about 15 m (illustrative) with consistent camera and radar tracks.
- **Expected Behavior (Then):** PLAN generates smooth deceleration and gap-restoration trajectories within comfort limits, the safety monitor approves each request, the motion request is published with E2E within the planning deadline, and feature status remains Active; no harsh braking or duplicate target is produced.
- **Fault Injection:** One delayed radar frame and one camera-only candidate track near the cut-in position; one missed safety approval message.
- **Recovery:** Stale radar is discarded and the camera-only track stays low confidence; a missed approval causes the request not to be forwarded for that cycle and triggers a fallback/re-engagement check if repeated; nominal approval resumes when the handshake recovers.
- **Linked Requirements:** REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-002, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-009.

#### SCN-ADAS-PLAN-002: AEB intervention on a sudden obstacle

- **Scenario ID and Title:** SCN-ADAS-PLAN-002 - AEB intervention on a sudden obstacle.
- **Preconditions (Given):** AEB enabled and available; vehicle at 50 km/h (illustrative); valid fused model, vehicle motion state and actuator status.
- **Trigger (When):** A confirmed pedestrian or stopped vehicle appears in the ego path with time-to-collision below the intervention threshold (illustrative).
- **Expected Behavior (Then):** PLAN confirms hazard, generates an emergency deceleration request up to the configured maximum within chassis capability, the safety monitor approves, the request reaches VIF within the budget, the intervention is marked for event/DTC reporting, and the request is held until the hazard clears or the specified condition ends.
- **Fault Injection:** Driver brakes simultaneously with the AEB request; safety monitor rejects an over-limit request; actuator feedback becomes unavailable; hazard track is withdrawn as a phantom after confirmation.
- **Recovery:** Driver braking and AEB arbitrate to the stronger safe request; rejected/blocked requests trigger fallback and a DTC; unavailable actuators mark AEB unavailable; withdrawal follows the defined release behavior without releasing a latched brake prematurely.
- **Linked Requirements:** REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-004, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-009, REQ-ADAS-PLAN-010, REQ-ADAS-PLAN-011.

#### SCN-ADAS-PLAN-003: Driver override during ACC or LKA

- **Scenario ID and Title:** SCN-ADAS-PLAN-003 - Driver override during ACC or LKA.
- **Preconditions (Given):** ACC or LKA Active; driver holding the steering wheel; valid driver input and vehicle motion signals.
- **Trigger (When):** Driver applies steering torque above the override threshold, then presses the brake, then cancels the feature.
- **Expected Behavior (Then):** PLAN immediately yields/cancels the ADAS motion request within one 20 ms cycle (illustrative), does not oppose the driver, enters Override then Standby, reports the disengagement reason, and requires a fresh engagement to reactivate; no DTC is stored for driver override.
- **Fault Injection:** Stuck steering-torque sensor offset, ESC intervention while ACC is active, cancel button bounce.
- **Recovery:** Sensor plausibility rejects an impossible stuck offset and marks the input invalid; ESC intervention is honoured as priority; button bounce is debounced; fresh engagement after inputs are valid restores standby/active.
- **Linked Requirements:** REQ-ADAS-PLAN-002, REQ-ADAS-PLAN-003, REQ-ADAS-PLAN-008.

#### SCN-ADAS-PLAN-004: Sensor health degradation and ODD exit

- **Scenario ID and Title:** SCN-ADAS-PLAN-004 - Sensor health degradation and ODD exit.
- **Preconditions (Given):** Assisted driving Active; PERCEPT in Nominal; DMS reporting attentive driver.
- **Trigger (When):** PERCEPT reports camera blocked or LiDAR loss with reduced ODD; later the road type or weather leaves the ODD, or DMS becomes unavailable.
- **Expected Behavior (Then):** PLAN restricts the feature (for example reduces speed or disables ACC) while conditions remain recoverable; on ODD exit or unavailable driver state it issues an escalating takeover request; if the driver does not respond within the configured time it requests the safety-island fallback/MRM path; disengagement reason is recorded.
- **Fault Injection:** Simultaneous sensor degradation and DMS timeout; no driver response to takeover; road-type/weather ODD transition; HMI warning path failure.
- **Recovery:** If conditions recover within the hysteresis window before takeover escalation completes, Active resumes with driver notification; otherwise the vehicle reaches the safe fallback state and re-engagement requires a fresh activation.
- **Linked Requirements:** REQ-ADAS-PLAN-003, REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-007, REQ-ADAS-PLAN-008, REQ-ADAS-PLAN-011.

#### SCN-ADAS-PLAN-005: Out-of-envelope request blocked by safety monitor

- **Scenario ID and Title:** SCN-ADAS-PLAN-005 - Out-of-envelope request blocked by safety monitor.
- **Preconditions (Given):** Planner Active; safety-island monitor and heartbeat running; vehicle motion state valid.
- **Trigger (When):** Fault injection makes the planner propose a steering angle or deceleration beyond the configured envelope, or a request with an invalid envelope flag.
- **Expected Behavior (Then):** PLAN's safety guard clips or rejects the candidate; if an invalid request still reaches the monitor, the monitor rejects it and signals fallback; no request is forwarded to VIF; PLAN enters Fallback as configured and records the rejection event.
- **Fault Injection:** Forced out-of-limit acceleration/steering/jerk values, corrupted request checksum, replayed request ID, mismatched approval sequence.
- **Recovery:** After the injected fault is removed and a fresh valid request/approval exchange succeeds, the feature returns to Standby; repeated violations latch Fault until reset; the event is logged.
- **Linked Requirements:** REQ-ADAS-PLAN-004, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-012.

#### SCN-ADAS-PLAN-006: Stale fused input, E2E timeout or network loss

- **Scenario ID and Title:** SCN-ADAS-PLAN-006 - Stale fused input, E2E timeout or network loss.
- **Preconditions (Given):** ACC/LKA Active; all inputs flowing.
- **Trigger (When):** Fused environment model stops arriving beyond 100 ms (illustrative), or fails E2E, or vehicle motion feedback times out beyond 30 ms (illustrative).
- **Expected Behavior (Then):** PLAN invalidates the affected input, cancels the motion request within 50 ms (illustrative) to zero/no request, issues a takeover/disengagement warning, enters Fallback if required, and emits a diagnostic event with freeze-frame context; no stale command is repeated.
- **Fault Injection:** E2E CRC corruption, sequence jump, duplicate/replayed cycle, delayed Ethernet frames, CAN FD feedback loss, recovery after fault.
- **Recovery:** When inputs are valid continuously for the recovery time, the feature returns to Standby and driver can re-engage; DTC heals per diagnostic configuration.
- **Linked Requirements:** REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-009, REQ-ADAS-PLAN-011, REQ-ADAS-PLAN-012.

#### SCN-ADAS-PLAN-007: Driver drowsiness, distraction or unavailable DMS

- **Scenario ID and Title:** SCN-ADAS-PLAN-007 - Driver drowsiness, distraction or unavailable DMS.
- **Preconditions (Given):** L2 assistance Active or L3 automated driving Active (where fitted); DMS reporting driver state.
- **Trigger (When):** DMS reports escalating drowsiness or distraction, or becomes unavailable/invalid beyond its timeout.
- **Expected Behavior (Then):** PLAN increases warning escalation and, for L2, restricts/withdraws assistance as configured; for L3 it issues a takeover request and, if the driver does not respond, requests the safety-island fallback/MRM; driver-state validity and the action taken are visible in feature status/diagnostics.
- **Fault Injection:** DMS output timeout, false drowsy alert, eyes-off while ACC active, driver responds to takeover, driver does not respond.
- **Recovery:** If the driver responds or attention recovers and remains valid for the recovery time, the takeover request de-escalates; otherwise fallback/MRM continues to the safe state; DMS recovery returns normal supervision.
- **Linked Requirements:** REQ-ADAS-PLAN-007, REQ-ADAS-PLAN-008, REQ-ADAS-PLAN-011.

#### SCN-ADAS-PLAN-008: Low voltage or compute deadline miss

- **Scenario ID and Title:** SCN-ADAS-PLAN-008 - Low voltage or compute deadline miss.
- **Preconditions (Given):** Feature Active on the compute SoC; 12 V supply nominal; PHM supervision running.
- **Trigger (When):** Supply voltage falls below the operating threshold or compute load causes the planning cycle to exceed its 20 ms budget (illustrative).
- **Expected Behavior (Then):** PLAN marks the late result invalid, does not forward it, reports the missed deadline to PHM, and when voltage is low VIF inhibits actuation requests; the feature transitions to Fallback/Standby with driver warning and the safety island takes the configured fallback path.
- **Fault Injection:** Supply sag from 12 V to below the operating window, CPU starvation from QM workload, forced WCET overrun, memory pressure, supply recovery.
- **Recovery:** QM workloads are shed first; when timing and supply return to valid ranges and self-tests pass, the planner returns to Standby and requires fresh engagement; overruns are logged as timing faults.
- **Linked Requirements:** REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-010.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `state` | enum Off/Standby/Active/Degraded/Override/Fallback/Fault | Planner state |
| `activeFeature` | enum None/ACC/LKA/AEB/Parking | Engaged function |
| `motionRequest` | struct: id, timestamp, behaviour, accel, steer/curvature, gear, validity, E2E | Current candidate/approved request |
| `approvalStatus` | enum None/Pending/Accepted/Rejected | Safety-island approval state |
| `approvalAge`, `inputAge[source]` | uint16 (ms) | Freshness/timeout supervision |
| `driverOverrideLatched` | bool | Requires fresh engagement after override |
| `oddState` | enum InODD/Reduced/OutOfODD | ODD supervision |
| `driverStateLevel` | enum Attentive/Drowsy/Distracted/Unavailable | From DMS; unknown treated conservatively |
| `limits` | struct: max accel/decel, lateral accel, jerk, steer angle/rate, speed | Signed vehicle-dynamics configuration |
| `takeoverLevel`, `takeoverTimer` | enum / uint16 (ms) | Escalation state and timing |
| `eventSnapshot` | struct | Freeze-frame context for diagnostics |
| `configVersion`, `configSignatureValid` | string / bool | Configuration integrity |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Invalid input range or malformed service data | Schema/range check | Reject input; treat source invalid; degrade or cancel request if required | Diagnostics, HMI/status |
| Stale fused model or E2E failure | Age/timeout and E2E check | Cancel motion request within 50 ms (illustrative); Fallback/takeover as configured | Safety island, VIF/HMI, diagnostics |
| Velocity/steering/actuator feedback invalid | Timeout and plausibility | Withdraw active feature; request fallback; no motion request | Safety island, VIF/HMI, diagnostics |
| Candidate out of dynamics envelope | Internal guard and safety monitor | Clip/reject; no request forwarded; count event; Fallback if repeated | Safety island, diagnostics |
| Missing/rejected safety approval | Approval timeout 30 ms; mismatch check | Do not forward request; cancel active request; Fallback | Safety island, HMI, diagnostics |
| Driver override / ESC intervention | Driver input threshold and chassis status | Cancel/yield within one cycle; Override -> Standby; require fresh engagement | HMI/status, diagnostics |
| ODD exit / sensor degradation | Health/ODD flags and DMS validity | Restrict, issue takeover or Fallback/MRM per configuration; debounce/hysteresis | HMI, safety island, diagnostics |
| Planning deadline miss / PHM overrun | Cycle timer and PHM | Mark result invalid; do not forward; shed QM load; report | PHM, safety island, diagnostics |
| Configuration/model signature or version fault | Signature/CRC/version check | Inhibit feature; DTC; require valid package | Diagnostics, HMI |
| Internal/self-test fault | BIST, memory/clock checks, PHM | Enter Fault; stop requests; safety-island fallback remains responsible for vehicle safe state | Safety island, diagnostics |

## 8. Scheduling and Resource Notes

- **Execution model:** Adaptive AUTOSAR application on the compute SoC safety partition; planning runnable at 20 Hz (50 ms) with a 20 ms (illustrative) response deadline after valid fused-input availability. Safety-monitor handshake and heartbeat run at 10 ms (illustrative) and have higher priority than planning and diagnostics.
- **WCET budget (illustrative):** input validation and state update <= 2 ms; behaviour/trajectory generation <= 8 ms; envelope check and handshake payload <= 2 ms; publication/diagnostics <= 1 ms per 50 ms cycle; deadline supervision by PHM. These are engineering assumptions to be confirmed with measured WCET and the end-to-end latency budget in [working-concept.md](../working-concept.md).
- **Memory:** pre-allocated trajectory/waypoint buffers; bounded logging ring buffer; no blocking allocation in the control path; freeze-frame snapshot copied on event only.
- **Reentrancy and consistency:** double-buffered inputs and request snapshot; sequence counter protects against reading a partially updated model; diagnostics/event reporting is asynchronous and cannot block the planning or handshake cycle.
- **Isolation:** planner cannot write to the safety island, CAN FD driver or actuator path directly; all interaction crosses the controlled `MotionRequest`/`SafetyApproval` boundary described in [architecture.md](../architecture.md). The Linux QM VM has no path to the motion-request interface.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-PLAN-001` trajectory generation and envelope clipping; `UT-PLAN-002` ACC/LKA/AEB request generation; `UT-PLAN-003` driver override and state machine; `UT-PLAN-004` E2E/approval/timeout logic; `UT-PLAN-005` configuration signature/version validation | All states/transitions/limits covered; ASIL D method/coverage per ISO 26262-6; no request leaves the envelope; override always wins; missing approval never yields a forwarded request |
| Integration | `IT-PLAN-001` PERCEPT/VIF/DMS service interfaces; `IT-PLAN-002` safety-monitor request/approval handshake and heartbeat; `IT-PLAN-003` feature status/HMI and diagnostic event paths | Service timeouts/E2E behave as specified; safety monitor rejects out-of-envelope/stale requests; HMI status follows feature state; events include freeze-frame context |
| SIL | `SIL-PLAN-001` closed-loop vehicle model (illustrative) with ACC/AEB/LKA scenarios, sensor degradation, override and fault injection | Trajectories stay within limits; reaction times within budget; fallback/MRM behavior matches scenario expectations |
| HIL | `HIL-PLAN-001` ACC cut-in; `HIL-PLAN-002` override and approval loss; `HIL-PLAN-003` AEB; `HIL-PLAN-004` ODD exit/DMS; `HIL-PLAN-005` out-of-envelope rejection; `HIL-PLAN-006` timeout/low-voltage/deadline miss | Motion request timing <= 20 ms (illustrative); cancel <= 50 ms (illustrative); zero request after invalid input; no unapproved request forwarded; DTCs/events recorded |
| Security | `SEC-PLAN-001` config/model tampering, replay, unauthorised routine write | Invalid/unsigned config rejected; unauthorised writes rejected; security events logged; no safety-limit bypass |
| Vehicle | Proving-ground ACC/AEB/override, ODD boundary and low-voltage tests with chassis/powertrain partners | Behavior matches feature specification and HARA limits; no unintended steering/braking; takeover/MRM verified where applicable |

## 10. Traceability

| Upstream requirement / source | This SWC requirement | Scenario | Test |
|---|---|---|---|
| [ADAS domain README](../../../book/02-domains/adas/README.md) sections 3 and 5.1 (path and motion planning; longitudinal/lateral support; active safety; fallback); [chassis domain](../../../book/02-domains/chassis/README.md); ISO 26262-3:2018 | REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-002, REQ-ADAS-PLAN-003, REQ-ADAS-PLAN-004 | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-003 | HIL-PLAN-001, HIL-PLAN-003, UT-PLAN-001, UT-PLAN-002, SIL-PLAN-001 |
| ADAS domain README section 5.1 (safety island/redundant evaluator; degradation; fail-operational); ISO 26262-9:2018; AUTOSAR E2E Protocol | REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-006, REQ-ADAS-PLAN-009 | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | HIL-PLAN-002, HIL-PLAN-005, IT-PLAN-002, UT-PLAN-004 |
| ISO 21448:2022 (SOTIF); SAE J3016_202609; UN R157 01 series; ADAS domain README section 5.1 (ODD, takeover, MRM) | REQ-ADAS-PLAN-007, REQ-ADAS-PLAN-008 | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | HIL-PLAN-002, HIL-PLAN-004, SIL-PLAN-001 |
| ADAS domain README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | REQ-ADAS-PLAN-010 | SCN-ADAS-PLAN-008 | HIL-PLAN-006, UT-PLAN-003 |
| ADAS domain README sections 5.1, 5.3 and 5.4; ISO 14229-1:2026 | REQ-ADAS-PLAN-011 | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-006 | IT-PLAN-003, HIL-PLAN-004 |
| ADAS domain README sections 5.2 and 5.4; ISO/SAE 21434:2021; UNECE R156 (EUR-Lex 2021/388) | REQ-ADAS-PLAN-012 | SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | HIL-PLAN-005, SEC-PLAN-001, UT-PLAN-005 |

**V-model note.** No ADAS feature specification exists yet in `specs/NNN-*` (repository state checked 2026-12-25). When one is created, `REQ-ADAS-PLAN-NNN` should be mapped to the feature-level `REQ-NNN` -> `SYS-NNN` -> `ARCH-NNN` -> `MOD-NNN` chain and paired ATP/STP/ITP/UTP tests per the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). The consolidated ECU trace is in [requirements-trace.md](../requirements-trace.md).

## 11. References

1. [ADAS/AD domain README](../../../book/02-domains/adas/README.md) (accessed 2026-12-25).
2. [Chassis domain README](../../../book/02-domains/chassis/README.md) and [powertrain domain README](../../../book/02-domains/powertrain/README.md) (accessed 2026-12-25).
3. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018 - Product development at the system level](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018 - ASIL-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
4. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-25).
5. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25).
6. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25).
7. [SAE J3016_202609 - Driving automation taxonomy](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles) and [SAE J3016_202104 PDF hosted by UNECE](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2) (accessed 2026-12-25).
8. [UN R157 01 series amendment (ALKS)](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) and [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227) (accessed 2026-12-25).
9. [UN Regulation No. 156 (software update and SUMS), EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) (accessed 2026-12-25).
10. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-25).
11. [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
12. [AUTOSAR Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf) (accessed 2026-12-25).
13. [NXP - ADAS Domain Controller Safety Processor block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) (accessed 2026-12-25).
14. [TUV SUD - SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf) (accessed 2026-12-25).
