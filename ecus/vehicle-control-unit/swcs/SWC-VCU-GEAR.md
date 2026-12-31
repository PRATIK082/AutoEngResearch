# SWC-VCU-GEAR: Gear Selection, Shift Interlock and Park Lock Control

**SWC ID:** SWC-VCU-GEAR  
**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**ASIL baseline (illustrative):** ASIL D for gear-state plausibility, direction enable and park lock control (candidate ASIL C/D in HARA); QM for display/comfort conveniences  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Companion pages:** [ECU README](../README.md); [architecture](../architecture.md); [working-concept](../working-concept.md); [requirements-trace](../requirements-trace.md). Upstream domain context: [powertrain domain](../../../book/02-domains/powertrain/README.md), [chassis domain](../../../book/02-domains/chassis/README.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md).

## 1. Purpose and Responsibilities

SWC-VCU-GEAR runs on ECU-PTW-VCU and owns the gear and park-lock state of an electrified powertrain. It reads the shift-by-wire selector (P, R, N, D and shift intent), the brake and accelerator status and vehicle speed; validates shift requests against interlock and plausibility rules; drives the park lock actuator where the actuator is VCU-controlled; broadcasts the confirmed gear/READY/park state to SWC-VCU-TORQUE, SWC-VCU-ENERGY, SWC-VCU-THERMAL and the cluster; and forces the defined safe state on implausible or faulty gear/park-lock conditions.

Shift-by-wire replaces the mechanical lever-to-transmission linkage with an electrical selector and an actuator; the actuator and its control must tolerate electrical faults and prove the achieved park state ([SAE 2007-01-1309](https://doi.org/10.4271/2007-01-1309), accessed 2026-12-25).

**In scope**

- Acquisition and plausibility checking of the shift-by-wire selector request (range plausibility, multiple-signal consistency, debounce, timeout, invalid/implausible codes).
- Gear state machine for P, R, N, D (and transition/inhibit states), including direction change rules.
- Brake and accelerator interlocks for leaving P and for changing direction; speed-based shift inhibition; park engagement speed threshold.
- Park lock actuator control (command generation, motor current/position feedback, end-stop detection and timeout) where the actuator is controlled by the VCU; interface to a smart actuator where it is not.
- Shift plausibility monitoring: selector request vs achieved gear state vs vehicle speed vs park lock feedback; independent monitoring path and safe-state reaction.
- Gear/READY/torque-enable state distribution with E2E protection, and torque sign/direction enable for SWC-VCU-TORQUE.
- Park lock auto-engagement rules on power-off, driver door opening or sleep entry (calibrated).
- Limp-home behaviour on selector or actuator fault, DTC storage, diagnostic routines (park lock calibration/test) and telltale/cluster display requests.
- Configuration and calibration integrity, secured actuator commands and protection against unauthorized remote/digital gear requests.

**Out of scope**

- Torque arbitration and torque command generation ([SWC-VCU-TORQUE](SWC-VCU-TORQUE.md)).
- HV contactor and charging coordination ([SWC-VCU-ENERGY](SWC-VCU-ENERGY.md)).
- Transmission shift execution, clutch control and gear-ratio selection in a multi-speed gearbox or hybrid transmission (TCU); SWC-VCU-GEAR handles the driver-selected operating range P/R/N/D and, where applicable, sends the range/direction request to the TCU.
- Electric parking brake and friction brake holding (ESC/chassis/EPB); SWC-VCU-GEAR coordinates with the park lock actuator only.
- Selector hardware design, illumination and HMI rendering (body/HMI).

**Safety relevance (illustrative).** Unintended release of the park lock or engagement of the wrong direction can cause unintended vehicle movement (roll-away or wrong-direction torque). The gear/park-lock function is therefore a safety-relevant function; the baseline assigns ASIL D (illustrative, to be confirmed by HARA per ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) to gear-state plausibility, direction enable and park-lock control, with park-lock feedback and safe-state reaction as part of the safety concept. Safe state: torque disabled, park lock commanded to the mechanically retained/engaged position where possible, warning active, and no direction enable until a valid shift sequence.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-SELECTOR | IF-VCU-GEAR-001 `ShiftSelector_t` (range request P/R/N/D, shift intent, selector status/counter, E2E status where bus-based) | Shift-by-wire selector via LIN or CAN FD, or discrete/MUX inputs | 10 ms cyclic *(illustrative)* | Timeout 100 ms *(illustrative)*; invalid/implausible codes rejected |
| P-BRAKE | IF-VCU-GEAR-002 `BrakeStatus_t` (brake pressed, brake pressure, switch plausibility) | Hardwired brake switch plus ESC via CAN FD | 10 ms cyclic *(illustrative)* | Secondary pressure signal used for plausibility |
| P-ACCEL | IF-VCU-GEAR-003 `AccelStatus_t` (accelerator pedal position/demand status) | Pedal acquisition / SWC-VCU-TORQUE internal port | 10 ms cyclic | Used for accelerator/park interlock and drive-away transition |
| P-SPEED | IF-VCU-GEAR-004 `VehicleSpeed_t` (signed vehicle speed, wheel speeds, standstill flag) | ESC/chassis ECU and VCU speed estimator | 10 ms cyclic *(illustrative)* | Timeout 50 ms *(illustrative)*; used for shift inhibition thresholds |
| P-PLA | IF-VCU-GEAR-007 `ParkLockFeedback_t` (actuator position, end-stop switches, motor current, temperature/fault) | Park lock actuator sensor / smart actuator | 10 ms cyclic *(illustrative)* | Two-channel position sensing where required for ASIL D |
| P-POWER | IF-VCU-GEAR-011 `PowerMode_t` (ignition/KL15, power mode, driver door/seat-belt status) | BCM / EcuM via CAN FD and hardwired inputs | 20 ms cyclic *(illustrative)* | Used for auto-P and wake conditions |
| P-REMOTE | IF-VCU-GEAR-012 `RemoteGearRequest_t` (remote park/gear request, authentication token/status) | Connectivity / HPC / ADAS parking function via gateway, secured | Event plus 100 ms cyclic *(illustrative)* | Only accepted when authenticated, authorized and in the permitted vehicle state |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-GEARSTATE | IF-VCU-GEAR-005 `GearState_t` (confirmed gear, target gear, READY, park lock state, torque enable, direction, validity, E2E CRC/counter) | [SWC-VCU-TORQUE](SWC-VCU-TORQUE.md), [SWC-VCU-ENERGY](SWC-VCU-ENERGY.md), [SWC-VCU-THERMAL](SWC-VCU-THERMAL.md), cluster, BCM via CAN FD | 10 ms cyclic *(illustrative)* | Safe default: torque enable false, gear invalid/N, park state unknown/fault |
| P-PLACMD | IF-VCU-GEAR-006 `ParkLockCommand_t` (engage/release, motor PWM/current limit, enable, timeout) | Park lock actuator drive (H-bridge/IO or smart actuator via LIN) | 10 ms cyclic, event | Safe default: de-energised; mechanical retention holds park where designed; actuator-specific fail-safe verified in design |
| P-TCU | IF-VCU-GEAR-008 `RangeRequest_t` (selected range/direction request to transmission control) | TCU via CAN FD (multi-speed/hybrid configurations) | 10 ms cyclic *(illustrative)* | Not used in single-speed BEV configuration; E2E protected |
| P-DISPLAY | IF-VCU-GEAR-009 `GearDisplay_t` (gear/READY/park telltale request, shift-inhibit reason) | Cluster/HMI via CAN FD | 10 ms cyclic *(illustrative)* | Driver-facing feedback; QM display with safety-relevant source |
| P-GEARFAULT | IF-VCU-GEAR-010 `GearFault_t` (fault class, limp-home level, safe-state request, telltale request) | DIAG/Dem, cluster, [SWC-VCU-TORQUE](SWC-VCU-TORQUE.md) | Event plus 10 ms cyclic | Used for warning, DTC and torque inhibition |

## 3. Internal Behaviour and State Machine

**Gear and park-lock state machine**

```mermaid
stateDiagram-v2
    [*] --> PowerOff
    PowerOff --> Init: wake or KL15 on
    Init --> Park: self-test passed and selector P
    Init --> Neutral: self-test passed and selector N
    Init --> Fault: self-test failed
    Park --> Neutral: brake pressed and selector N
    Park --> Drive: brake pressed and selector D and shift allowed
    Park --> Reverse: brake pressed and selector R and shift allowed
    Neutral --> Park: selector P and speed below threshold
    Neutral --> Drive: brake pressed and selector D and shift allowed
    Neutral --> Reverse: brake pressed and selector R and shift allowed
    Drive --> Neutral: selector N
    Drive --> Reverse: brake pressed and speed below threshold and selector R
    Drive --> Park: selector P and speed below threshold
    Reverse --> Neutral: selector N
    Reverse --> Drive: brake pressed and speed below threshold and selector D
    Reverse --> Park: selector P and speed below threshold
    Park --> ShiftInhibit: request not allowed
    Neutral --> ShiftInhibit: request not allowed
    Drive --> ShiftInhibit: request not allowed
    Reverse --> ShiftInhibit: request not allowed
    ShiftInhibit --> Park: conditions met or request cleared
    ShiftInhibit --> Neutral: conditions met
    ShiftInhibit --> Drive: conditions met
    ShiftInhibit --> Reverse: conditions met
    Park --> Fault: plausibility or actuator fault
    Neutral --> Fault: plausibility or fatal fault or selector timeout
    Drive --> Fault: plausibility or fatal fault or selector timeout
    Reverse --> Fault: plausibility or fatal fault or selector timeout
    Fault --> Park: fault cleared and park lock confirmed
    Fault --> PowerOff: power off
    Park --> PowerOff: power off with park lock confirmed
    PowerOff --> [*]
    note right of Park: Park lock engaged and confirmed
    note right of ShiftInhibit: Request denied, reason shown, no gear change
    note right of Fault: Torque enable removed, warning, DTC stored
```

**Shift rules (baseline contract; thresholds and debounce are calibration data, illustrative)**

- Leaving P or N for D or R requires brake applied, accelerator not pressed beyond the interlock threshold, selector request valid for the debounce time, vehicle speed below the shift threshold (for example <= 3 km/h for direction change; illustrative), and no active park-lock fault.
- P engagement is accepted only when vehicle speed is below the park-engagement threshold (for example <= 3 km/h, illustrative); above the threshold the request is inhibited, the driver is informed, and the current gear is held. P is never mechanically engaged at speed by the park lock actuator; the VCU refuses the request and records the event.
- Direction change D<->R requires standstill or speed below threshold plus brake pressed; N can be selected from any gear.
- Park lock actuator control: engage request -> drive motor with current limit, monitor position and end-stop/current profile, complete within the actuator travel timeout (illustrative 500 ms), confirm engagement through redundant feedback; release request -> confirm release before torque enable is granted.
- Shift plausibility monitoring: compare selector request, state machine state, achieved gear feedback (where available), vehicle speed and park-lock feedback; reject implausible combinations and enter Fault/safe state if the discrepancy persists.
- Auto-P: on power-off, driver door opening with seat-belt released and standstill, or sleep entry, engage park under the calibrated conditions; never engage park above the park-engagement speed threshold.

Debounce and timeouts (illustrative): selector debounce 50 ms and timeout 100 ms; brake signal timeout 50 ms; speed timeout 50 ms; park-lock actuator travel timeout 500 ms; park-lock feedback discrepancy debounce 100 ms; shift request re-evaluation every 10 ms.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    actor D as Driver
    participant S as Shift selector
    participant G as SWC-VCU-GEAR
    participant B as Brake and speed inputs
    participant P as Park lock actuator
    participant T as SWC-VCU-TORQUE
    participant C as Cluster

    D->>S: Move selector to D
    S->>G: Range request D with selector status
    G->>B: Read brake state and vehicle speed
    B-->>G: Brake pressed, speed 0 km/h
    G->>G: Check interlock and selector plausibility
    alt Shift allowed
        G->>P: Release park lock
        P-->>G: Park lock released and position confirmed
        G->>T: Gear D and torque enable with E2E protection
        G->>C: Display D and READY
        T->>T: Enable drive torque in direction D
    else Shift inhibited
        G->>C: Display shift denied and reason
        G->>G: Keep Park and torque disabled
    end
    D->>S: Move selector to P
    S->>G: Range request P
    G->>B: Check vehicle speed
    B-->>G: Speed 0 km/h
    G->>T: Torque enable off
    T-->>G: Torque zero confirmed
    G->>P: Engage park lock
    P-->>G: Park lock engaged and feedback confirmed
    G->>C: Display P
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-VCU-GEAR-001 Shift from P to D | Driver presses brake and moves selector to D with vehicle stationary | Selector plausibility check, brake/accelerator interlock, release park lock with feedback confirmation, publish gear D and torque enable, display D/READY | Park lock released, gear D active, torque enabled |
| UC-VCU-GEAR-002 Shift D to R at low speed | Brake pressed, vehicle below speed threshold, selector moved to R | Torque enable removed, speed check, direction change with actuator/TCU confirmation, publish reverse enable | Gear R active with reverse torque direction |
| UC-VCU-GEAR-003 Engage park | Selector to P or auto-P condition (power off, door open at standstill) | Torque enable removed, speed check, park lock actuator driven, engagement feedback confirmed, display P | Park lock engaged and confirmed, torque disabled |
| UC-VCU-GEAR-004 Handle shift interlock violation | Shift request without brake, or P/R at speed, or accelerator pressed during shift | Request denied, reason displayed, DTC/event for repeated violations, current gear held | No unsafe gear change; vehicle state unchanged |
| UC-VCU-GEAR-005 Handle park lock actuator fault | Actuator open circuit, stuck, end-stop timeout or feedback mismatch | Torque enable removed, safe-state request, driver warning, DTC stored, recovery conditions checked | Vehicle safely immobilised or fault-locked until service |
| UC-VCU-GEAR-006 Limp-home on selector fault | Selector message timeout, invalid code or plausibility failure | Keep current safe gear or neutral per calibration, limit torque via status, allow P via alternative path/service, warn driver | Controlled reduced mobility or safe stop, DTC stored |

### UC-VCU-GEAR-001 - Shift from P to D

- **Actor(s):** Driver (primary); selector, brake/speed inputs, park lock actuator, SWC-VCU-TORQUE, cluster (supporting).
- **Goal:** Release the park lock and enable forward drive only when the driver's request is plausible and the vehicle is held safely.
- **Preconditions:** ECU awake and self-test passed, HV bus ready (or READY sequence completes), selector at P and park lock confirmed engaged, vehicle stationary.
- **Trigger:** Driver presses brake pedal and moves the selector from P to D.
- **Main Success Scenario:**
  1. SWC-VCU-GEAR validates the selector request (debounce, range plausibility, no invalid code).
  2. It confirms brake applied, accelerator below threshold, speed below shift threshold.
  3. It commands the park lock actuator to release and monitors current/position feedback until release is confirmed within the actuator timeout.
  4. It publishes gear D, READY and torque enable to SWC-VCU-TORQUE and the cluster with E2E protection.
  5. SWC-VCU-TORQUE enables forward torque; the driver can accelerate.
- **Alternative Scenarios:**
  - **A1 - N selected first:** park lock remains engaged, release occurs when D or R is requested with brake.
  - **A2 - Release timeout:** actuator retries within limits; if release still unconfirmed, gear enable is refused, warning shown, DTC stored.
  - **A3 - Brake released before D:** shift denied with "press brake" message; selector request must be re-issued.
- **Fault Scenarios:**
  - **F1 - Park lock position sensor disagrees with command:** see SCN-VCU-GEAR-007; torque enable removed and fault recorded.
  - **F2 - Selector message invalid:** see SCN-VCU-GEAR-005; hold current state, torque limited, DTC.
- **Postconditions:**
  - Success: park lock released and confirmed; gear D active; torque enabled; display shows D/READY.
  - Failure / degraded: park lock remains engaged or state becomes fault; torque disabled; warning and DTC.
- **Linked Requirements and Scenarios:** REQ-VCU-GEAR-001, REQ-VCU-GEAR-002, REQ-VCU-GEAR-004, REQ-VCU-GEAR-005, REQ-VCU-GEAR-008; SCN-VCU-GEAR-001.

### UC-VCU-GEAR-005 - Handle park lock actuator fault

- **Actor(s):** Driver and service technician (indirect); park lock actuator, SWC-VCU-TORQUE, cluster (supporting).
- **Goal:** Prevent unintended vehicle movement and torque when the park lock actuator cannot be controlled or confirmed.
- **Preconditions:** Vehicle stationary or moving slowly, gear state known, park lock actuator commanded during a shift or park request.
- **Trigger:** Actuator motor open/short circuit, position feedback disagrees with command, end-stop not reached within timeout, or park lock unexpectedly releases while commanded engaged.
- **Main Success Scenario:**
  1. SWC-VCU-GEAR detects the actuator or feedback fault within the debounce time.
  2. It removes torque enable and publishes a fault state to SWC-VCU-TORQUE.
  3. It requests the defined safe-state actuator command (for example, de-energise; rely on mechanical retention where the design provides it, or attempt re-engagement within the allowed retry policy).
  4. It requests a driver warning and stores a DTC with actuator current and position snapshot.
  5. It blocks further gear changes until the fault clears and park-lock engagement is confirmed or service intervenes.
- **Alternative Scenarios:**
  - **A1 - Fault during release (P to D):** release is aborted, park remains engaged, torque stays disabled, warning shown.
  - **A2 - Fault during engagement at standstill:** re-engagement retried within the retry limit; if still unconfirmed, the vehicle is held by the service brake/EPB and flagged for service.
- **Fault Scenarios:**
  - **F1 - Actuator unexpectedly releases while parked:** position feedback drops from engaged to released without command; SWC immediately disables torque, warns driver (alarm/notification), stores DTC and attempts re-engagement within the safe-state policy.
  - **F2 - Feedback sensor stuck engaged:** command release produces no position change; actuator drive is stopped at the timeout and a fault is recorded.
- **Postconditions:**
  - Success: no torque, park state either confirmed engaged or explicitly faulted; driver warned; DTC stored.
  - Failure / degraded: persistent fault locks gear function; service calibration/test routine required.
- **Linked Requirements and Scenarios:** REQ-VCU-GEAR-004, REQ-VCU-GEAR-005, REQ-VCU-GEAR-006, REQ-VCU-GEAR-007, REQ-VCU-GEAR-013, REQ-VCU-GEAR-016; SCN-VCU-GEAR-006, SCN-VCU-GEAR-007.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-VCU-GEAR-001 | **Gear selection and plausibility.** The SWC shall acquire the P/R/N/D range request from the shift-by-wire selector, debounce it, reject out-of-range, invalid or implausible codes, and accept a range change only when the request is stable and plausible. | An electrical selector has no mechanical linkage to the transmission, so its request must be validated ([SAE 2007-01-1309](https://doi.org/10.4271/2007-01-1309), accessed 2026-12-25). | D | HAZ-VCU-GR-01 (illustrative); ISO 26262-3 | Unit test, SIL, HIL selector fault injection | SCN-VCU-GEAR-001, SCN-VCU-GEAR-005 | Draft |
| REQ-VCU-GEAR-002 | **Brake and accelerator interlock.** The SWC shall allow P->D, P->R, N->D, N->R and D<->R shifts only while the brake pedal is applied and the accelerator is released (below the calibrated interlock threshold), and shall deny the shift otherwise with a visible reason. | Brake/accelerator interlock prevents unintended drive-away during a shift request. | D | HAZ-VCU-GR-02 (illustrative); powertrain domain driver-interface contract | HIL, test-track | SCN-VCU-GEAR-001, SCN-VCU-GEAR-004 | Draft |
| REQ-VCU-GEAR-003 | **Speed-based shift inhibition.** The SWC shall inhibit P engagement, direction changes and park-lock engagement above the calibrated speed thresholds (for example 3 km/h, illustrative), hold the current valid gear, inform the driver and record the event; P engagement shall never drive the park lock actuator above the threshold. | Engaging a park lock or reversing direction at speed can damage the drivetrain and cause loss of control. | D | HAZ-VCU-GR-03 (illustrative); ISO 26262-3; SAE shift-by-wire context | HIL speed sweep, test-track | SCN-VCU-GEAR-002, SCN-VCU-GEAR-003 | Draft |
| REQ-VCU-GEAR-004 | **Park lock actuator control.** Where the park lock actuator is VCU-controlled, the SWC shall command engage/release with current/force limiting, monitor actuator current and position, complete the movement within the actuator timeout (illustrative 500 ms), and stop the drive on timeout or over-current. | Park lock actuation is the mechanical retention mechanism for P; it needs controlled force and timeout supervision ([SAE 2007-01-1309](https://doi.org/10.4271/2007-01-1309), accessed 2026-12-25). | D | HAZ-VCU-GR-04 (illustrative); actuator supplier specification | Unit test, HIL actuator model, test rig | SCN-VCU-GEAR-001, SCN-VCU-GEAR-006 | Draft |
| REQ-VCU-GEAR-005 | **Park lock feedback confirmation.** The SWC shall confirm park lock engagement and release using the actuator position feedback (redundant where required), compare feedback with the command, detect mismatch or stuck feedback within the debounce time (illustrative 100 ms), and refuse torque enable until release is confirmed. | Unconfirmed park-lock position can lead to unintended movement or blocked drive torque. | D | HAZ-VCU-GR-04 (illustrative); ISO 26262-6 | HIL fault injection, rig test | SCN-VCU-GEAR-007, SCN-VCU-GEAR-006 | Draft |
| REQ-VCU-GEAR-006 | **Shift plausibility monitoring.** The SWC shall independently compare the selector request, gear state, park lock feedback, direction and vehicle speed, detect implausible combinations within the debounce time, and classify the fault for safe-state reaction. | A plausibility monitor detects corruption or stuck signals in the shift path. | D | HAZ-VCU-GR-01 (illustrative); ISO 26262-9 | SIL fault injection, HIL, FMEA/DFA | SCN-VCU-GEAR-005, SCN-VCU-GEAR-007 | Draft |
| REQ-VCU-GEAR-007 | **Safe state on gear fault.** On a gear, selector or park lock fault, the SWC shall remove torque enable, command the safe park-lock state (engage where safe, de-energise per actuator fail-safe design), request a driver warning, store a DTC and block direction enable until the fault clears and park state is confirmed. | The defined safe state prevents unintended movement after a gear-path fault. | D | ISO 26262-3; HAZ-VCU-GR-04 (illustrative) | HIL fault injection, FTA | SCN-VCU-GEAR-006, SCN-VCU-GEAR-007, SCN-VCU-GEAR-008 | Draft |
| REQ-VCU-GEAR-008 | **Gear and READY state distribution.** The SWC shall publish confirmed gear, target gear, READY, park-lock state and torque enable with E2E protection every 10 ms (illustrative) to SWC-VCU-TORQUE, SWC-VCU-ENERGY, SWC-VCU-THERMAL, the cluster and BCM; safe default shall be torque-disabled. | Consumers must receive a consistent, protected gear state; torque must only be enabled for a confirmed direction. | D | REQ-BODY-SYS-021 (E2E pattern); REQ-PWT-IF-001 (illustrative) | E2E conformance test, HIL interface test | SCN-VCU-GEAR-001, SCN-VCU-GEAR-008 | Draft |
| REQ-VCU-GEAR-009 | **Selector input protection and timeout.** The SWC shall verify selector message E2E/frame counter (where bus-based), detect timeout or invalid input within 100 ms (illustrative), and enter the defined fallback (hold current gear, limit torque or neutral/P per calibration). | Loss of selector integrity must not cause an unrequested gear change. | D | REQ-BODY-SYS-020; AUTOSAR E2E Protocol | HIL network fault injection | SCN-VCU-GEAR-005, SCN-VCU-GEAR-008 | Draft |
| REQ-VCU-GEAR-010 | **Drive direction and torque enable.** The SWC shall enable forward torque only in D and reverse torque only in R, disable drive torque in N and P, publish direction and enable with the gear state, and revoke enable on any interlock failure. | Direction correctness is the link between gear state and physical vehicle movement. | D | HAZ-VCU-GR-02 (illustrative); ISO 26262-6 | Unit test, HIL, test-track | SCN-VCU-GEAR-001, SCN-VCU-GEAR-002 | Draft |
| REQ-VCU-GEAR-011 | **Shift timing and comfort.** The SWC shall complete a valid range change and park lock actuation within the calibrated time (illustrative: park lock release plus enable <= 600 ms; direction change torque-handover <= 300 ms after speed condition) and shall avoid torque steps during direction handover. | Shift timing affects driveability and the driver's perception of responsiveness. | B | Engineering assumption; powertrain domain shift performance requirement | HIL timing measurement, test-track | SCN-VCU-GEAR-001, SCN-VCU-GEAR-002 | Draft |
| REQ-VCU-GEAR-012 | **Auto-P and power-off park.** When the vehicle is stationary and the configured conditions occur (power off, driver door open with seat-belt released, or sleep entry), the SWC shall request park lock engagement, confirm engagement and report it before allowing sleep. | Automatic park engagement prevents roll-away when the driver leaves the vehicle. | B | Engineering assumption; body power-mode interface REQ-BODY-SYS-001 | HIL, test-track | SCN-VCU-GEAR-010 | Draft |
| REQ-VCU-GEAR-013 | **Limp-home on selector or actuator fault.** On a selector or actuator fault where safe limited mobility is permitted by the configuration, the SWC shall hold a safe gear per the fallback policy, limit torque via status, allow P engagement where safe, and warn the driver; otherwise it shall command park or neutral and disable torque. | A controlled degraded mode is preferable to an unannounced loss of drive or an uncontrolled gear state. | C | Powertrain domain limp-home category; engineering assumption | HIL, test-track | SCN-VCU-GEAR-011 | Draft |
| REQ-VCU-GEAR-014 | **Diagnostics and service routines.** The SWC shall report gear/park-lock faults to Dem with freeze-frame data, expose gear, selector, actuator position/current and fault status through UDS 0x22, support 0x19/0x14 DTC handling and 0x31 routines for park lock calibration and actuator test with security access. | Gear and park lock faults need service visibility and a defined calibration procedure ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25). | QM | REQ-BODY-SYS-012, REQ-BODY-SYS-013; ISO 14229-1:2026 | Diagnostic tester test on HIL, rig | SCN-VCU-GEAR-012 | Draft |
| REQ-VCU-GEAR-015 | **Secured gear commands and calibration.** The SWC shall accept remote/digital gear or park requests only after authentication and authorization and only in the permitted vehicle state, and shall protect gear/park-lock calibration data with integrity checks and security access. | Remote parking and gear control expand the attack surface; tampered calibration could defeat interlocks ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); UNECE R155, accessed 2026-12-25). | QM | ISO/SAE 21434:2021; UNECE R155; REQ-BODY-SYS-016 | Security test, negative test, configuration integrity test | SCN-VCU-GEAR-013, SCN-VCU-GEAR-012 | Draft |
| REQ-VCU-GEAR-016 | **Park lock actuator electrical and thermal protection.** The SWC shall limit actuator motor current and duty cycle, detect over-current, over-temperature or open/short circuit, shut down the drive within the protection time (illustrative 50 ms) and record a DTC. | Protecting the actuator and wiring prevents thermal damage and stuck-on actuation. | B | Actuator supplier specification (assumption); ISO 26262-6 | HIL electrical fault injection, rig test | SCN-VCU-GEAR-006, SCN-VCU-GEAR-009 | Draft |

### Scenarios

#### SCN-VCU-GEAR-001 - Normal P to D shift and launch

- **Scenario ID:** SCN-VCU-GEAR-001
- **Title:** Normal P to D shift and launch
- **Preconditions:** Vehicle stationary, HV READY, selector P, park lock engaged and confirmed, brake operational.
- **Trigger:** Driver presses brake and moves selector from P to D.
- **Expected Behavior:** Selector request validated; brake/accelerator interlock satisfied; park lock releases and feedback confirms within 500 ms (illustrative); gear D, READY and torque enable published with E2E; cluster shows D; driver can accelerate; monitor reports healthy.
- **Fault Injection:** Brake signal briefly missing for 20 ms (debounced) during the shift.
- **Recovery:** Shift waits until brake is valid for the debounce time; no partial release; no unintended torque.
- **Linked Requirements:** REQ-VCU-GEAR-001, REQ-VCU-GEAR-002, REQ-VCU-GEAR-004, REQ-VCU-GEAR-008, REQ-VCU-GEAR-010, REQ-VCU-GEAR-011

#### SCN-VCU-GEAR-002 - D to R shift at low speed

- **Scenario ID:** SCN-VCU-GEAR-002
- **Title:** D to R shift at low speed
- **Preconditions:** Vehicle moving forward at 2 km/h (below the illustrative 3 km/h threshold), brake pressed, gear D active.
- **Trigger:** Driver moves selector to R.
- **Expected Behavior:** Torque enable removed within 10 ms, speed check passes, reverse direction confirmed, torque enabled only in reverse direction, park lock stays released, cluster shows R; no torque in the wrong direction; smooth handover.
- **Fault Injection:** Speed signal jumps to 15 km/h during the request (implausible/spike) for one cycle.
- **Recovery:** Shift is inhibited for that cycle, torque stays disabled until stable low speed is confirmed; driver must re-request; event logged if repeated.
- **Linked Requirements:** REQ-VCU-GEAR-003, REQ-VCU-GEAR-010, REQ-VCU-GEAR-011

#### SCN-VCU-GEAR-003 - Shift request while vehicle moving above threshold

- **Scenario ID:** SCN-VCU-GEAR-003
- **Title:** Shift request while vehicle moving above threshold
- **Preconditions:** Vehicle moving forward at 30 km/h in gear D.
- **Trigger:** Driver moves selector to P or R, or a remote request for park arrives.
- **Expected Behavior:** Request is denied; current gear D is held; display shows shift denied and reason; park lock actuator is not driven; repeated requests store an event/DTC; no torque interruption beyond the request handling.
- **Fault Injection:** Speed signal drops to 0 km/h while vehicle is actually moving (simulated stuck speed sensor with plausibility conflict from wheel speeds).
- **Recovery:** With conflicting speed signals the SWC uses the conservative (highest plausible) speed, denies the shift and stores a speed plausibility DTC; shift becomes possible only when all speed sources agree below threshold.
- **Linked Requirements:** REQ-VCU-GEAR-003, REQ-VCU-GEAR-006

#### SCN-VCU-GEAR-004 - Brake/accelerator interlock violation

- **Scenario ID:** SCN-VCU-GEAR-004
- **Title:** Brake/accelerator interlock violation
- **Preconditions:** Vehicle stationary, selector P, park lock engaged.
- **Trigger:** Driver moves selector to D while the accelerator is pressed at 40% with the brake released (or both pedals pressed).
- **Expected Behavior:** Shift is denied; park remains engaged; torque stays disabled; cluster shows a shift-denied message; no launch occurs; a calibration-defined event is recorded; the shift succeeds only after brake applied and accelerator released.
- **Fault Injection:** Accelerator pedal position signal stuck at 40% with brake pressed (interlock blocked until plausibility/override rule is met).
- **Recovery:** After the fault clears (or the brake override path is validated per calibration) the shift can be re-requested; no automatic shift occurs without a new request.
- **Linked Requirements:** REQ-VCU-GEAR-002, REQ-VCU-GEAR-010

#### SCN-VCU-GEAR-005 - Selector plausibility failure or signal invalid

- **Scenario ID:** SCN-VCU-GEAR-005
- **Title:** Selector plausibility failure or signal invalid
- **Preconditions:** Vehicle driving in gear D, selector signal valid, no fault.
- **Trigger:** Selector sends an invalid/implausible code, a frozen message with no counter increment, or the selector message times out for more than 100 ms (illustrative).
- **Expected Behavior:** SWC-VCU-GEAR rejects the input, holds the last valid gear or moves to the calibrated fallback, limits torque via status (limp-home), requests driver warning, stores DTC with selector snapshot; no unrequested gear change and no park engagement at speed.
- **Fault Injection:** Short to 12 V on selector signal; frozen selector frame; two contradictory range codes at the same time.
- **Recovery:** Valid selector messages for 500 ms restore normal operation with hysteresis; persistent fault requires service; P can still be requested through the validated path when stationary.
- **Linked Requirements:** REQ-VCU-GEAR-001, REQ-VCU-GEAR-006, REQ-VCU-GEAR-007, REQ-VCU-GEAR-009, REQ-VCU-GEAR-013

#### SCN-VCU-GEAR-006 - Park lock actuator failure or end-stop timeout

- **Scenario ID:** SCN-VCU-GEAR-006
- **Title:** Park lock actuator failure or end-stop timeout
- **Preconditions:** Vehicle stationary, driver requests P from D (or D from P).
- **Trigger:** Park lock actuator motor is open circuit/stuck, over-current occurs, or end-stop is not reached within 500 ms (illustrative).
- **Expected Behavior:** Actuator drive is stopped at the timeout or protection limit; torque enable is removed; safe park state is commanded and reported; driver warned; DTC with current/position snapshot stored; no further gear enable until park state is confirmed or serviced.
- **Fault Injection:** Actuator motor short circuit; position sensor stuck at mid-travel; mechanical jam model.
- **Recovery:** Retry policy limited (for example one retry with cool-down, illustrative); persistent failure locks gear state, requires service routine/calibration after repair.
- **Linked Requirements:** REQ-VCU-GEAR-004, REQ-VCU-GEAR-005, REQ-VCU-GEAR-007, REQ-VCU-GEAR-016

#### SCN-VCU-GEAR-007 - Park lock feedback mismatch or unintended release

- **Scenario ID:** SCN-VCU-GEAR-007
- **Title:** Park lock feedback mismatch or unintended release
- **Preconditions:** Vehicle parked in P, park lock engaged and confirmed, no driver request.
- **Trigger:** Park lock position feedback changes from engaged to released while the command remains engage (unintended release), or feedback disagrees with command during actuation.
- **Expected Behavior:** SWC-VCU-GEAR disables torque immediately, raises a driver warning/alert, attempts re-engagement within the safe-state actuator policy, stores DTC with position/current snapshot; if re-engagement cannot be confirmed, the gear function is locked and the vehicle should be held by the service/EPB brake.
- **Fault Injection:** Sensor stuck released; actuator mechanically slips; command wire open.
- **Recovery:** Re-engagement confirmed and fault cleared -> normal park state; otherwise service required; no automatic torque enable.
- **Linked Requirements:** REQ-VCU-GEAR-005, REQ-VCU-GEAR-006, REQ-VCU-GEAR-007

#### SCN-VCU-GEAR-008 - Network loss of selector or gear-state message

- **Scenario ID:** SCN-VCU-GEAR-008
- **Title:** Network loss of selector or gear-state message
- **Preconditions:** Vehicle driving in gear D, selector and gear-state messages active on CAN FD with E2E.
- **Trigger:** CAN FD bus-off or message loss causes selector timeout and consumers lose the E2E-protected gear state for 300 ms.
- **Expected Behavior:** SWC-VCU-GEAR detects selector timeout, holds a safe fallback (current gear or calibrated neutral), limits torque via status; consumers detect gear-state timeout and apply safe torque reaction; driver warned; DTC stored; no unintended gear change.
- **Fault Injection:** E2E CRC corruption on gear state frames; bus-off recovery; delayed frames.
- **Recovery:** After bus recovery and valid E2E messages for 500 ms, gear state resumes; the driver may need to re-select D or P; persistent network fault leads to safe stop.
- **Linked Requirements:** REQ-VCU-GEAR-008, REQ-VCU-GEAR-009

#### SCN-VCU-GEAR-009 - Low-voltage during shift or park lock actuation

- **Scenario ID:** SCN-VCU-GEAR-009
- **Title:** Low-voltage during shift or park lock actuation
- **Preconditions:** Vehicle stationary, park lock actuator being driven for a P to D release, 12 V nominal.
- **Trigger:** 12 V supply drops to 6 V (illustrative) for 100 ms or ECU resets during actuator movement.
- **Expected Behavior:** No unintended actuator motion or torque enable; actuator drive is disabled or completes safely to a defined state; on reset, feedback is re-read, park state is classified, gear remains disabled until confirmed; DTC for undervoltage stored after recovery.
- **Fault Injection:** Supply dip during engage and during release; ECU reset with actuator mid-travel.
- **Recovery:** After supply recovery, self-test, park-lock position check and a fresh driver shift request are required; if position is unknown, safe park command is attempted or fault lockout.
- **Linked Requirements:** REQ-VCU-GEAR-004, REQ-VCU-GEAR-005, REQ-VCU-GEAR-007, REQ-VCU-GEAR-016

#### SCN-VCU-GEAR-010 - Power-off auto-P engagement and wake

- **Scenario ID:** SCN-VCU-GEAR-010
- **Title:** Power-off auto-P engagement and wake
- **Preconditions:** Vehicle stationary at standstill in gear D, driver door opens with seat-belt released, or ignition switched off.
- **Trigger:** Power-off/auto-P condition occurs; later the vehicle wakes for the next drive.
- **Expected Behavior:** Torque is disabled, park lock engages and engagement is confirmed before the ECU permits sleep; at wake, park state is confirmed engaged, gear state starts in P or N, selector request is evaluated, and no torque is enabled before a valid shift.
- **Fault Injection:** Auto-P engage timeout during power-off; battery voltage low at wake.
- **Recovery:** If engagement cannot be confirmed, the ECU keeps a warning and retries within policy; sleep is blocked or flagged; service required if persistent.
- **Linked Requirements:** REQ-VCU-GEAR-005, REQ-VCU-GEAR-007, REQ-VCU-GEAR-012

#### SCN-VCU-GEAR-011 - Limp-home after selector failure

- **Scenario ID:** SCN-VCU-GEAR-011
- **Title:** Limp-home after selector failure
- **Preconditions:** Vehicle driving in gear D at 40 km/h, selector becomes invalid or stuck, no other fault.
- **Trigger:** Selector signal invalid or plausibility failure persists beyond debounce while the vehicle is moving.
- **Expected Behavior:** SWC-VCU-GEAR holds gear D per the fallback policy, signals limp-home to SWC-VCU-TORQUE (limited torque, driver warning), does not engage park at speed, blocks direction changes, permits P engagement only after standstill; DTC stored.
- **Fault Injection:** Selector stuck reporting R while vehicle moves forward in D.
- **Recovery:** With valid selector messages, normal shift function returns after 500 ms and standstill check; otherwise limited mode continues until service or safe stop.
- **Linked Requirements:** REQ-VCU-GEAR-006, REQ-VCU-GEAR-007, REQ-VCU-GEAR-013

#### SCN-VCU-GEAR-012 - Diagnostics: park lock calibration and DTC read

- **Scenario ID:** SCN-VCU-GEAR-012
- **Title:** Diagnostics: park lock calibration and DTC read
- **Preconditions:** Vehicle stationary in Park, service mode conditions met, park lock DTC stored, tester connected via CAN FD/ISO-TP or DoIP.
- **Trigger:** Tester sends UDS 0x19, 0x22 (gear, actuator position/current), 0x27 SecurityAccess, 0x31 park lock calibration/actuator test routine, 0x2E configuration write and 0x14 clear.
- **Expected Behavior:** DTCs and data read correctly; calibration/test routine runs only with security access, Park, standstill and supply voltage in range; routine updates end-stop reference and verifies engagement/release; 0x2E/0x14 are security-protected; ISO 14229-1 timing respected.
- **Fault Injection:** Routine request while vehicle moving; write attempt without security; calibration routine with actuator fault present.
- **Recovery:** Routine aborts with negative response and no parameter change; fault remains stored; calibration completes successfully only after repair.
- **Linked Requirements:** REQ-VCU-GEAR-014, REQ-VCU-GEAR-015

#### SCN-VCU-GEAR-013 - Tampered or unauthorized remote gear request

- **Scenario ID:** SCN-VCU-GEAR-013
- **Title:** Tampered or unauthorized remote gear request
- **Preconditions:** Vehicle parked, remote parking/gear feature enabled or disabled by configuration, connectivity/gateway reachable.
- **Trigger:** A remote gear or park request arrives with an invalid authentication token, from an unauthorized source, or in a non-permitted vehicle state; a diagnostic write attempts to change park-lock calibration.
- **Expected Behavior:** Request is rejected without any actuator movement or gear change; event is logged with source and reason; rate limiting is applied; no security-sensitive data is exposed in the response.
- **Fault Injection:** Replay of an old valid request; forged source identifier; modified calibration DID write.
- **Recovery:** Legitimate authenticated request succeeds after normal authorization; repeated rejected attempts raise a security event and may temporarily block remote functions.
- **Linked Requirements:** REQ-VCU-GEAR-015

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Range / type (illustrative) | Producer |
|---|---|---|---|
| `stSelectorRequest` | Debounced selector range request | P/R/N/D/Invalid | Selector interface |
| `stGearState` | Confirmed gear state | Park/Neutral/Drive/Reverse/Fault | State machine |
| `stTargetGear` | Pending target gear | same enum | Shift request handler |
| `stParkLockState` | Park lock position state | Engaged/Released/InTransition/Unknown/Fault | Park lock monitor |
| `stParkLockCmd` | Park lock command | Engage/Release/Hold/Off | Safety actuator control |
| `stTorqueEnable` | Torque enable for direction | Boolean + direction | Gear state safety logic |
| `stShiftInhibitReason` | Reason for denied shift | Bitmask | Interlock logic |
| `stSelectorAge` | Time since last valid selector frame | ms | Timeout monitor |
| `stSpeedPlausible` | Speed validity and standstill status | Enum | Speed plausibility |
| `stShiftPlausTripCnt` | Plausibility violation counter | 0..15 | Shift monitor |

**Error detection and reaction table**

| Fault | Detection | Local reaction | Safe state / output | Recovery | DTC (illustrative class) |
|---|---|---|---|---|---|
| Selector invalid code / out-of-range | Range and cross-code plausibility | Reject request, hold last valid gear or fallback | Torque enable per fallback (limited) | Valid selector for 500 ms | Selector plausibility |
| Selector message timeout | Age monitor > 100 ms | Hold gear/fallback, limit torque, warning | Torque limited, no direction change | Valid messages for 500 ms | Selector communication |
| Brake/accelerator interlock conflict | Brake and pedal status check | Deny shift, keep current gear | Park remains engaged / current gear held | New valid request after conditions met | Shift interlock event |
| Shift request above speed threshold | Speed comparison, debounced | Deny request, display reason | Current gear held, actuator not driven | New request when speed below threshold | Shift inhibit event |
| Park lock end-stop timeout / over-current | Actuator current/position and timer | Stop actuator drive immediately | Park state faulted, torque disabled, warning | Limited retry then service lockout | Park lock actuator fault |
| Park lock feedback mismatch | Command vs feedback comparison | Reject state transition, disable torque | Park lock safe command, torque off | Fault cleared and park confirmed | Park lock feedback |
| Unintended park lock release | Feedback changes without command | Disable torque, warn, attempt re-engagement | Torque off, park command engaged | Re-engagement confirmed or service | Park lock unintended release |
| Speed signal implausible / timeout | Wheel speed cross-check and timeout | Use conservative plausible speed, inhibit shifts | Current gear held, torque limited | Valid speed for 500 ms | Speed signal fault |
| ECU undervoltage / reset | SBC voltage monitor, EcuM reset cause | Safe outputs during reset, re-read feedback after boot | Torque disabled, park classification | Fresh shift request after READY | Undervoltage / reset |
| Watchdog / lockstep failure | WdgM, lockstep comparator, Q&A | Reset / independent shutdown | Actuator drive de-energised, torque enable off | Power cycle and self-test | ECU internal fault |
| Configuration/calibration integrity failure | Startup checksum/signature | Block gear function, warning | Park safe command, torque disabled | Authenticated calibration/reflash | Configuration fault |
| Remote request unauthenticated | Authentication/authorization check | Reject request, log security event | No state change | Valid authenticated request | Security event |

## 8. Scheduling and Resource Notes

All periods and budgets are **illustrative engineering assumptions**.

| Task | Period | Priority | WCET budget (illustrative) | Core / partition | ASIL |
|---|---|---|---|---|---|
| `Ge_ActuatorSafety` | 10 ms | Highest | 2 ms | Lockstep core 0 / safety partition | D |
| `Ge_Monitor` | 10 ms | High | 2 ms | Lockstep core 0 / safety partition | D |
| `Ge_Main` | 10 ms | High | 3 ms | Core 3 / ASIL D partition | D |
| `Ge_Diag` | 20 ms | Medium | 2 ms | Core 3 | QM |

- **OS and memory:** AUTOSAR OS memory partitions with MPU; gear and park-lock safety logic and actuator command in the safety partition; no dynamic allocation; calibration data in NvM/Flash with integrity check.
- **Watchdog:** WdgM supervises alive and deadline of the gear tasks; the park lock actuator drive is de-energised by the safety output stage on reset or watchdog failure.
- **Actuator timing:** current-controlled PWM/H-bridge period and current limit are hardware-protected in addition to software timeout; actuator travel timeout 500 ms (illustrative).
- **Cross-core data:** gear state, torque enable and direction communicated to SWC-VCU-TORQUE via Ioc with age checks; publication at 10 ms.

## 9. Verification

| Level | Method | Coverage / acceptance (illustrative) |
|---|---|---|
| Unit | State machine, selector plausibility, interlock and actuator control tests; boundary and back-to-back tests | 100% statement and branch coverage; MC/DC for safety state transition and actuator safety output; MISRA analysis |
| SIL | Plant model with selector, brake, speed and park lock actuator; fault injection (stuck signals, timeouts, jams) | All linked scenarios pass; no unrequested gear change in fault injection; timing within shift targets |
| Interface / integration | E2E and timeout tests on gear state and selector; park lock actuator hardware-in-the-loop test rig | E2E protection verified; actuator current/position behaviour within limits; end-stop detection and timeout verified |
| HIL | Vehicle HIL with chassis/ESC speed and brake, park lock actuator model, TCU model and diagnostic tester | P/R/N/D transitions, inhibit rules, auto-P, fault reactions, DTCs and routines verified |
| Analysis | FMEA, FTA, DFA for gear/park-lock path, common-cause analysis for position sensing and actuator drive | Hazards mitigated; independence of plausibility monitor and actuator command argued |
| Vehicle / rig | Park lock engagement at speed refusal, hill hold/roll-away, direction change, low-voltage and service calibration tests | Vehicle stays safely held; no unintended movement; DTCs readable with CANoe |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (verification work product) |
|---|---|---|---|
| REQ-PWT-SHF-001 (illustrative powertrain domain) | REQ-VCU-GEAR-001, REQ-VCU-GEAR-002, REQ-VCU-GEAR-003, REQ-VCU-GEAR-010, REQ-VCU-GEAR-011 | SCN-VCU-GEAR-001, SCN-VCU-GEAR-002, SCN-VCU-GEAR-003, SCN-VCU-GEAR-004 | TEST-VCU-GEAR-001 |
| REQ-PWT-SAF-002, REQ-PWT-SAF-003 (illustrative) | REQ-VCU-GEAR-005, REQ-VCU-GEAR-006, REQ-VCU-GEAR-007, REQ-VCU-GEAR-016 | SCN-VCU-GEAR-006, SCN-VCU-GEAR-007, SCN-VCU-GEAR-009 | TEST-VCU-GEAR-006 |
| REQ-PWT-IF-001 (illustrative) | REQ-VCU-GEAR-008, REQ-VCU-GEAR-009 | SCN-VCU-GEAR-008 | TEST-VCU-GEAR-008 |
| REQ-PWT-SHF-001 (illustrative), powertrain limp-home category | REQ-VCU-GEAR-013 | SCN-VCU-GEAR-011 | TEST-VCU-GEAR-011 |
| REQ-BODY-SYS-001, REQ-BODY-SYS-023 (power mode and coordinated sleep) | REQ-VCU-GEAR-012 | SCN-BODY-SYS-001, SCN-BODY-SYS-023, SCN-VCU-GEAR-010 | TEST-VCU-GEAR-010 |
| REQ-BODY-SYS-020 (signal timeout and invalid-value handling) | REQ-VCU-GEAR-009 | SCN-BODY-SYS-020, SCN-VCU-GEAR-005, SCN-VCU-GEAR-008 | TEST-VCU-GEAR-005 |
| REQ-BODY-SYS-021 (E2E protection of safety-related signals) | REQ-VCU-GEAR-008 | SCN-BODY-SYS-021, SCN-VCU-GEAR-008 | TEST-VCU-GEAR-008 |
| REQ-BODY-SYS-012, REQ-BODY-SYS-013 (UDS and DTC) | REQ-VCU-GEAR-014 | SCN-VCU-GEAR-012 | TEST-VCU-GEAR-012 |
| REQ-BODY-SYS-016 (cybersecurity), ISO/SAE 21434, UNECE R155 | REQ-VCU-GEAR-015 | SCN-VCU-GEAR-013 | TEST-VCU-GEAR-013 |
| ISO 26262-3 HARA (HAZ-VCU-GR-01..04, illustrative) | REQ-VCU-GEAR-001, REQ-VCU-GEAR-002, REQ-VCU-GEAR-003, REQ-VCU-GEAR-004, REQ-VCU-GEAR-007 | SCN-VCU-GEAR-004, SCN-VCU-GEAR-006, SCN-VCU-GEAR-007 | TEST-VCU-GEAR-007 |

Upstream `REQ-PWT-*` identifiers are proposed, illustrative identifiers from the [powertrain domain README](../../../book/02-domains/powertrain/README.md) sections 6 and 7. The full cross-SWC trace and coverage summary is in [requirements-trace.md](../requirements-trace.md).

## 11. References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform overview. https://www.autosar.org/standards/classic-platform/
2. AUTOSAR CP - Explanation of Application Interfaces of the Powertrain Engine Domain, R23-11. https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf
3. AUTOSAR FO - E2E Protocol Specification, R22-11. https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
4. AUTOSAR CP - Specification of Watchdog Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf
5. AUTOSAR CP - Specification of Operating System, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf
6. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
7. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
8. ISO - ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses. https://www.iso.org/standard/68391.html
9. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
10. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
11. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2. https://www.iso.org/standard/84211.html
12. ISO - ISO 11898-2:2026 CAN - Part 2: High-speed physical medium attachment sublayer. https://www.iso.org/standard/90697.html
13. SAE International 2007-01-1309 - Mechatronics for "Shift by Wire" - A Technical Challenge. https://doi.org/10.4271/2007-01-1309
14. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
15. Infineon - AURIX TC3x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx
16. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
17. Vector - CANoe test tool. https://www.vector.com/int/en/products/products-a-z/software/canoe/
18. Powertrain domain README (repository). ../../../book/02-domains/powertrain/README.md
