# SWC-DDM-MIR: Exterior Mirror Adjust, Fold and Heater Control

**ECU:** [ECU-BODY-DDM](../README.md) | **Identifier prefix:** `SWC-DDM-MIR` | **Status:** Draft (2026-12-25, Wave C baseline)

## 1. Purpose and Responsibilities

`SWC-DDM-MIR` runs on the driver-door variant of `ECU-BODY-DDM` (and on passenger-door variants where mirror hardware is fitted) and controls one exterior mirror: X/Y glass adjustment, power fold/unfold including automatic fold on vehicle lock and unfold on unlock, mirror heater activation with timed shutoff, and mirror position feedback over LIN/private LIN. It consumes the lock state from [SWC-DDM-LOCK](SWC-DDM-LOCK.md), receives validated commands from the BCM over the body LIN bus or from the local mirror switch path, drives the mirror motors and heater through H-bridges/relay and MOSFET outputs, and reports faults to [SWC-DDM-DIAG](SWC-DDM-DIAG.md). It does not decide when the vehicle is locked, own central locking, or authenticate key fobs; it does not control the window or door lock actuator. The SWC is compiled only into variants with mirror hardware; on variants without mirrors its ports are tied to safe defaults by variant coding.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface ID | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|---|
| P-MirCmd | `IF-DDM-MIR-001` | `DDM_MirCmd` PDU: `MirrorSelect` (`LEFT`/`RIGHT`), `Axis` (`X`/`Y`), `Dir`, `FoldReq`, `UnfoldReq`, `HeaterReq`, `MemoryRecall`, `MemoryId` (LIN frame `0x24`, 4 bytes, illustrative) | BCM over body LIN; local mirror switch panel via private LIN | 20 ms periodic + event | E2E Profile 1 (illustrative), fresh within 100 ms (illustrative); stale, conflicting or E2E-invalid commands rejected |
| P-PosFeedback | `IF-DDM-MIR-002` | `MirrorPosRaw` - `PotX`, `PotY` (10-bit ADC, illustrative) or `HallX`, `HallY` encoder inputs | Mirror position sensor (potentiometer or Hall encoder) | 10 ms | Position validity check; open/short-at-rail detection; timeout 50 ms (illustrative) |
| P-MirCurrent | `IF-DDM-MIR-004` | `MirrorCurrent` - ADC counts scaled to mA for X, Y, fold and heater loads | H-bridge / heater MOSFET current sense | 1 ms | Used for stall, overcurrent and open-load detection; timeout 5 ms |
| P-LockState | `IF-DDM-MIR-006` | `LockState` (`UNLOCKED`/`LOCKED`/`DEADLOCKED`), `LockStateValid` (internal signal) | [SWC-DDM-LOCK](SWC-DDM-LOCK.md) | 20 ms + event | Source for auto-fold on lock and unfold on unlock; invalid defaults to no automatic fold |
| P-Supply | `IF-DDM-MIR-007` | `SupplyVoltage`, `AmbientTempEstimate` - ADC counts | SBC / IO | 10 ms / 100 ms | Low-voltage inhibit 9 V to 16 V (illustrative); heater temperature gating |
| P-DiagOverride | `IF-DDM-DIAG-004` | `RoutineRequest` - mirror actuator test, fold test, heater test routines | [SWC-DDM-DIAG](SWC-DDM-DIAG.md) | Event | Allowed only when `IF-DDM-DIAG-003` `ActuatorOverrideAllowed` is true |
| P-Mode | - | `PowerMode` (BSW mode manager) | BSW | 10 ms / event | Sleep transition requests safe stop of all mirror drives and heater |

### Provided Ports (outputs)

| Port | Interface ID | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|---|
| P-MirDrive | `IF-DDM-MIR-003` | `MirrorDrive` - `MIR_X_OUT`, `MIR_Y_OUT`, `FOLD_OUT` H-bridge controls and `HEATER_OUT` MOSFET/relay (PWM or on/off) | Mirror motors and heater | 1 ms control loop | Safe default: all outputs off; direction change dead time 100 ms (illustrative) |
| P-MirStatus | `IF-DDM-MIR-005` | `DDM_MirStatus` PDU: `PosX`, `PosY`, `PosValid`, `FoldState` (`FOLDED`/`UNFOLDED`/`MOVING`/`UNKNOWN`), `HeaterState`, `MirFault` (LIN frame `0x25`, 4 bytes, illustrative) | BCM over body LIN | 50 ms periodic + event on change | E2E Profile 1 (illustrative), alive counter; fresh within 150 ms (illustrative) at receiver |
| P-FaultEvent | `IF-DDM-DIAG-002` | `FaultEvent` - DTC candidate (adjust/fold motor open/short/stall, heater open/short, position sensor fault, NVM fault, communication fault), freeze-frame data | [SWC-DDM-DIAG](SWC-DDM-DIAG.md) | Event | Debounced (100 ms, illustrative) before confirmed DTC event |
| P-RoutineStatus | `IF-DDM-DIAG-005` | `RoutineStatus` - routine state, result data (position values, fold state, pass/fail) | [SWC-DDM-DIAG](SWC-DDM-DIAG.md) | Event | Used by actuator tests and EOL routines |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Idle: self-test passed
    Init --> Fault: self-test failed
    Idle --> AdjustX: valid X move request
    Idle --> AdjustY: valid Y move request
    AdjustX --> Idle: request ends or end limit reached or stall
    AdjustY --> Idle: request ends or end limit reached or stall
    Idle --> Folding: manual fold or auto-fold request
    Folding --> Folded: fold position reached
    Folding --> Fault: overcurrent or timeout
    Folded --> Unfolding: unlock or manual unfold request
    Unfolding --> Idle: unfolded position reached
    Unfolding --> Fault: overcurrent or timeout
    Idle --> Heating: valid heater request from BCM
    Heating --> Idle: 15 min max time elapsed or request cleared
    Heating --> Fault: heater overcurrent or open load
    Idle --> Fault: drive short or position sensor fault
    AdjustX --> Fault: position sensor invalid or overcurrent
    AdjustY --> Fault: position sensor invalid or overcurrent
    Fault --> Idle: fault healed and self-test passed
```

- **Position feedback:** X and Y positions are digitised from potentiometer voltages (or Hall counts on encoder variants) with an ADC diagnostic check for short-to-ground/short-to-battery; the raw value is filtered (median of 3 samples plus low-pass) and mapped to a percentage of travel and a count range. Position is reported valid only when the sensor is inside the plausible range and the trace changes when a motor is driven.
- **Adjustment:** a move request drives the selected axis motor in the requested direction while the command stays active or until the travel limit (soft stop derived from plausible position range and stall detection) is reached. Direction reversal waits 100 ms (illustrative) to avoid H-bridge shoot-through and mechanical shock.
- **Fold and auto-fold:** folding is driven by a dedicated motor with stall/current end-stop detection (time limit 10 s, illustrative). Auto-fold is triggered by the rising edge of `LockState = LOCKED` or `DEADLOCKED` while the vehicle speed forwarded by the BCM is below 5 km/h (illustrative) or the vehicle is stationary; auto-unfold is triggered on `UNLOCKED`. If lock state becomes invalid the mirror keeps its current fold state and reports `FoldState = UNKNOWN` after a timeout.
- **Heater:** the heater is switched on only while a valid rear-window defogger/heater request is active from the BCM and supply voltage is in range, and is switched off when the request ends or after a maximum continuous on-time of 15 minutes (illustrative), whichever comes first. A software and hardware over-temperature guard limits heater duty; heater current is monitored for open and short faults.
- **Fail-safe position:** on a position-sensor or adjust-drive fault during driving the mirror stays in its last mechanically reachable position and is not folded automatically; a fold request at speed above 5 km/h (illustrative) is refused unless the variant coding allows manual folding while stationary. On loss of communication all drives are switched off and the heater is turned off.

## 4. Sequence Diagram

Auto-fold on lock and unfold on unlock across the door module:

```mermaid
sequenceDiagram
    participant BCM as BCM
    participant LIN as Body LIN
    participant LOCK as SWC-DDM-LOCK
    participant MIR as SWC-DDM-MIR
    participant MOT as Fold motors and heater
    participant SNS as Position sensors

    BCM->>LIN: DDM_LockCmd LockReq or WalkAwayLockReq, counter n, CRC
    LIN->>LOCK: Rx frame 0x20 with E2E check
    LOCK->>LOCK: drive lock actuator and confirm LOCKED
    LOCK->>MIR: P-LockState LockState = LOCKED, valid
    MIR->>MIR: check vehicle speed below 5 km/h and supply in range
    MIR->>MOT: drive FOLD_OUT to fold
    MOT-->>MIR: end-stop stall current detected
    MIR->>MOT: all fold outputs off
    MIR->>MIR: set FoldState = FOLDED and store in NVM
    MIR->>LIN: DDM_MirStatus FoldState = FOLDED, PosValid, counter n
    LIN->>BCM: Tx frame 0x25 with E2E check
    Note over LOCK,MIR: Later unlock drives unfolding and restores the adjusted position
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-DDM-MIR-001 | Driver moves mirror switch (X/Y) or BCM sends adjust command | Validate command, drive selected motor, monitor position and current, stop on release/limit/stall, report position | Mirror adjusted, position reported valid or fault flagged |
| UC-DDM-MIR-002 | Vehicle lock confirmed by `SWC-DDM-LOCK` | Check speed and supply, drive fold motors, detect end stop, store fold state | Mirrors folded, state reported to BCM |
| UC-DDM-MIR-003 | Rear-window defogger/heater request from BCM | Check supply, switch heater on while request active, monitor current, stop on request end, 15 min max on-time or fault | Glass heated for the timed window, then off |
| UC-DDM-MIR-004 | Unfold request, manual fold or fault during motion | Drive unfold or stop safely, report state, degrade on sensor/drive fault | Safe visible position and fault reported |

### UC-DDM-MIR-001: Mirror X/Y adjustment with position feedback

**Actor(s):** Primary: driver (mirror switch). Supporting: BCM (command routing and status), position sensors, `SWC-DDM-DIAG` (fault recording).

**Goal:** Move the selected exterior mirror glass in the requested axis and direction while updating the BCM with a valid position.

**Preconditions:** `SWC-DDM-MIR` in `Idle`; supply voltage 9 V to 16 V (illustrative); position sensor within plausible range; no active drive fault; parking/comfort conditions allow adjustment (ignition or retained accessory power per BCM; engineering assumption).

**Trigger:** Local mirror switch request or an E2E-valid, fresh `DDM_MirCmd` with `MirrorSelect`, `Axis` and `Dir`.

**Main Success Scenario:**
1. The SWC validates command source (E2E, freshness, variant, selected mirror) and checks the current position against soft travel limits.
2. It drives the corresponding H-bridge (`MIR_X_OUT` or `MIR_Y_OUT`) and samples position feedback and motor current every 1 ms (illustrative control loop; position at 10 ms).
3. When the request ends (switch released or command direction cleared), the drive stops within 50 ms (illustrative) and outputs are switched off.
4. The filtered position is reported in `DDM_MirStatus` (`PosX`, `PosY`, `PosValid = true`) within one 50 ms status period.

**Alternative Scenarios:**
- **A1 - Request at soft travel limit**: The drive is refused or stops immediately, position is reported, no fault is raised.
- **A2 - Direction reversal during a move**: The H-bridge waits 100 ms (illustrative) dead time and then drives the opposite direction.

**Fault Scenarios:**
- **F1 - Motor stalls (end limit, obstruction)**: Overcurrent above threshold for 50 ms (illustrative) stops the drive, position is kept if the sensor is valid, and a stall occurrence is counted; persistent stalls raise a fault event.
- **F2 - Position sensor reads invalid (open/short at rail)**: The drive stops, `PosValid = false` is reported, auto-fold is inhibited and a fault event is sent to `SWC-DDM-DIAG` (`SCN-DDM-MIR-006`).
- **F3 - LIN command timeout (100 ms, illustrative)**: Any active drive stops, the last valid position is kept and the fault is counted (`SCN-DDM-MIR-007`).

**Postconditions:**
- Success: Mirror at the requested position, `PosX`/`PosY` reported with `PosValid = true`.
- Failure / degraded: Drive off, mirror left in the last reachable visible position, `MirFault` set and DTC event forwarded.

**Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| `REQ-DDM-MIR-001`, `REQ-DDM-MIR-002`, `REQ-DDM-MIR-003` | `SCN-DDM-MIR-001` | Unit test, HIL mirror bench, vehicle test |
| `REQ-DDM-MIR-009`, `REQ-DDM-MIR-011` | `SCN-DDM-MIR-005`, `SCN-DDM-MIR-006` | HIL fault injection, DTC test |
| `REQ-DDM-MIR-010` | `SCN-DDM-MIR-006` | HIL sensor fault injection |
| `REQ-DDM-MIR-012`, `REQ-DDM-MIR-013` | `SCN-DDM-MIR-007` | HIL network and voltage fault injection |

**Notes:** Mirror adjustment is a QM comfort/visibility function; the fail-safe requirement (`StR-BODY-MIR-005`) drives the degraded mode so a failed mirror is not left in a folded or misaligned position that removes rearward visibility. The vehicle-speed condition for folding is an engineering assumption to be confirmed with the BCM specification.

### UC-DDM-MIR-002: Auto-fold on lock and unfold on unlock

**Actor(s):** Primary: `SWC-DDM-LOCK` (lock state) and BCM (vehicle speed/status). Supporting: fold motors, `SWC-DDM-DIAG`.

**Goal:** Fold the exterior mirrors when the vehicle is locked and unfolded when it is unlocked, without folding while driving.

**Preconditions:** Mirror in `UNFOLDED` state (for fold), `FoldState` known; supply 9 V to 16 V (illustrative); vehicle speed valid and below 5 km/h (illustrative) or stationary; no active fold fault.

**Trigger:** Valid `LockState = LOCKED` or `DEADLOCKED` from `SWC-DDM-LOCK` (rising edge), or an explicit `FoldReq`/`UnfoldReq` in `DDM_MirCmd`.

**Main Success Scenario:**
1. `SWC-DDM-MIR` receives `P-LockState` and checks speed, supply and current fold state.
2. It drives both mirror fold motors in the fold direction.
3. End stop is detected by motor stall current within 10 s (illustrative); all fold outputs are switched off.
4. `FoldState = FOLDED` is stored in NVM and reported in `DDM_MirStatus`.
5. On a later unlock, `LockState = UNLOCKED` triggers unfolding to the mechanical end stop; the adjusted mirror position remains stored and `FoldState = UNFOLDED` is reported.

**Alternative Scenarios:**
- **A1 - Already folded when lock confirmed**: No drive, `FoldState = FOLDED` is confirmed in status.
- **A2 - Vehicle speed above 5 km/h (illustrative) at lock edge**: Auto-fold is skipped to avoid folding at speed; the fold is not applied on that edge.

**Fault Scenarios:**
- **F1 - Fold motor stalls before end stop or overcurrent**: Drive stops within 50 ms (illustrative), `FoldState = UNKNOWN`/`FAULT` is reported, a fault event is sent to `SWC-DDM-DIAG`.
- **F2 - Lock state invalid/lost**: No new automatic fold or unfold occurs; the mirror keeps its mechanical state and reports `FoldState = UNKNOWN` after 500 ms (illustrative).

**Postconditions:**
- Success: Mirrors folded and reported on lock, unfolded and reported on unlock, fold state persisted across sleep/wake.
- Failure / degraded: Mirror left in a visible position (prefer unfolded on fault at speed), fault reported.

**Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| `REQ-DDM-MIR-004`, `REQ-DDM-MIR-005`, `REQ-DDM-MIR-006` | `SCN-DDM-MIR-002`, `SCN-DDM-MIR-003` | Unit test, HIL, vehicle test |
| `REQ-DDM-MIR-009`, `REQ-DDM-MIR-010`, `REQ-DDM-MIR-011` | `SCN-DDM-MIR-005`, `SCN-DDM-MIR-006` | HIL fault injection, DTC test |
| `REQ-DDM-MIR-015` | `SCN-DDM-MIR-007` | Sleep/wake NVM test |

**Notes:** Auto-fold depends on `SWC-DDM-LOCK` state (see [SWC-DDM-LOCK](SWC-DDM-LOCK.md)); the BCM confirms the lock before auto-fold is required, so the fold occurs after the lock actuator reports `LOCKED`. Open question: whether the OEM requires fold-on-lock with a speed threshold or only while powered/stationary.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-DDM-MIR-001 | Mirror command validation | The SWC shall accept adjust, fold, unfold, heater and memory commands only from E2E-valid, fresh `DDM_MirCmd` frames or debounced local mirror switch inputs, shall reject stale, repeated, conflicting or CRC-invalid commands and shall count rejections for diagnostics. | Corrupted or replayed mirror commands can point the mirror away from the required rearward field of view. | QM | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021` | Unit test, HIL E2E fault injection | SCN-DDM-MIR-001, SCN-DDM-MIR-007 | Draft |
| REQ-DDM-MIR-002 | Mirror X/Y adjustment | On a valid adjust request the SWC shall drive the selected mirror axis motor in the requested direction while the request is active, stop within 50 ms (illustrative) after the request ends or a soft travel limit is reached, and observe the direction-change dead time. | Electrically adjustable mirrors are a basic visibility requirement (`StR-BODY-MIR-001`). | QM | `StR-BODY-MIR-001`; `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | Unit test, HIL mirror bench, vehicle test | SCN-DDM-MIR-001 | Draft |
| REQ-DDM-MIR-003 | Mirror position feedback | The SWC shall digitise the X and Y mirror position sensors every 10 ms, filter the values, validate them against plausible range and movement consistency, and publish `PosX`, `PosY` and `PosValid` in `DDM_MirStatus` every 50 ms (illustrative) and on change. | The BCM and memory functions need a trustworthy mirror position and must detect a failed sensor. | QM | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010`; `StR-BODY-MIR-004` | Unit test, HIL position sweep, fault injection | SCN-DDM-MIR-001, SCN-DDM-MIR-006 | Draft |
| REQ-DDM-MIR-004 | Manual fold and unfold | The SWC shall drive the fold motors to the folded or unfolded end stop within 10 s (illustrative), detect the end stop by stall current signature, stop all outputs and report `FoldState`, refusing fold while the BCM-provided speed exceeds 5 km/h (illustrative) unless variant coding permits it. | Power fold protects mirrors in narrow spaces and car washes (`StR-BODY-MIR-002`). | QM | `StR-BODY-MIR-002`; `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | Unit test, HIL, vehicle test | SCN-DDM-MIR-002 | Draft |
| REQ-DDM-MIR-005 | Auto-fold on lock | On a valid rising edge of `LockState = LOCKED` or `DEADLOCKED` from `SWC-DDM-LOCK`, with valid vehicle speed below 5 km/h (illustrative) and supply in range, the SWC shall fold both mirrors of its side and publish `FoldState = FOLDED`; it shall skip auto-fold when preconditions are not met. | Fold-on-lock is the expected automatic behaviour linked to vehicle locking (`StR-BODY-MIR-002`, `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`). | QM | `StR-BODY-MIR-002`; `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010`; `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` | Unit test, HIL, vehicle test | SCN-DDM-MIR-003 | Draft |
| REQ-DDM-MIR-006 | Auto-unfold on unlock | On a valid `LockState = UNLOCKED` from `SWC-DDM-LOCK` the SWC shall unfold both mirrors to the unfolded end stop within 10 s (illustrative), stop the motors and publish `FoldState = UNFOLDED` with the stored position still valid. | The driver needs unfolded mirrors before driving after unlock. | QM | `StR-BODY-MIR-002`; `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | Unit test, HIL, vehicle test | SCN-DDM-MIR-003 | Draft |
| REQ-DDM-MIR-007 | Mirror heater activation and timed shutoff | While a valid rear-window defogger/heater request is active and supply voltage is within 9 V to 16 V (illustrative), the SWC shall switch the mirror heater on and keep it on until the request ends or a maximum continuous on-time of 15 minutes (illustrative), whichever comes first, and shall report `HeaterState` in `DDM_MirStatus`. | Heated mirror glass preserves visibility in frost and rain (`StR-BODY-MIR-003`, `REQ-BODY-MIR-004`) while limiting energy and thermal load to the defogger cycle. | QM | `REQ-BODY-MIR-004`; `StR-BODY-MIR-003`; `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | Unit test, HIL heater test, chamber test | SCN-DDM-MIR-004 | Draft |
| REQ-DDM-MIR-008 | Heater load and thermal protection | The SWC shall monitor heater current, detect open load and short-circuit faults debounced for 100 ms (illustrative), switch the heater off on overcurrent or over-temperature, and include heater duty in the thermal supervision of the door module. | A shorted heater or stuck relay can drain the battery or overheat the mirror housing. | QM | `StR-BODY-MIR-003`; `REQ-BODY-SYS-027` | HIL fault injection, thermal chamber test, DTC test | SCN-DDM-MIR-004 | Draft |
| REQ-DDM-MIR-009 | Adjust and fold motor stall protection | The SWC shall switch off the affected mirror motor within 50 ms (illustrative) when its current exceeds the stall threshold for more than 50 ms (illustrative), count the occurrence, and allow at most two automatic retries before treating it as a persistent fault. | A stalled mirror motor overheats the drive and can damage the mirror mechanism (`StR-BODY-MIR-005`). | QM | `StR-BODY-MIR-005`; `REQ-BODY-SYS-027` | HIL stall injection, unit test, thermal test | SCN-DDM-MIR-005 | Draft |
| REQ-DDM-MIR-010 | Fail-safe mirror position | On a position-sensor fault or persistent drive fault the SWC shall stop the affected axis, set `PosValid = false` or `MirFault`, keep the mirror in its last reachable visible position, inhibit auto-fold and report the state to the BCM. | The mirror must not be left folded or misaligned when electronics fail (`StR-BODY-MIR-005`). | QM | `StR-BODY-MIR-005` | Unit test, HIL fault injection, vehicle test | SCN-DDM-MIR-006 | Draft |
| REQ-DDM-MIR-011 | Mirror motor open and short detection | The SWC shall detect open load, short to ground and short to battery on the X, Y and fold motor outputs via H-bridge diagnostic feedback and current measurements, debounce each fault for 100 ms (illustrative), switch the outputs off and send a `FaultEvent` with freeze-frame data to `SWC-DDM-DIAG`. | Electrical drive faults must degrade safely and be serviceable. | QM | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-027` | HIL open/short injection, DTC readout test | SCN-DDM-MIR-006 | Draft |
| REQ-DDM-MIR-012 | Communication loss reaction | If no E2E-valid `DDM_MirCmd` has been received for 100 ms (illustrative) the SWC shall stop any active mirror drive within 50 ms (illustrative), turn the heater off, hold the last valid position and fold state, and notify `SWC-DDM-DIAG`. | Lost LIN communication must not leave motors or the heater running unattended. | QM | `REQ-BODY-SYS-020` | HIL network-loss injection, unit test, DTC test | SCN-DDM-MIR-007 | Draft |
| REQ-DDM-MIR-013 | Low-voltage and power-mode behaviour | The SWC shall inhibit new adjust, fold, unfold and heater activations while supply voltage is outside 9 V to 16 V (illustrative) or the power mode is transitioning to sleep, shall stop active drives safely, and shall not start any motion after wake-up without a new valid command. | Low voltage causes slow or partial mirror motion; surprise motion after wake is a safety nuisance. | QM | `REQ-BODY-SYS-006`; `REQ-BODY-SYS-007`; `REQ-BODY-SYS-002` | HIL voltage sweep and sleep/wake tests, unit test | SCN-DDM-MIR-007 | Draft |
| REQ-DDM-MIR-014 | Memory recall and reverse kerb view | On variants with memory mirrors the SWC shall store and recall X/Y positions and reverse kerb-view offsets per configured driver profile in CRC-protected NVM, drive the selected mirror to the stored target only when the vehicle is stationary (below 5 km/h, illustrative) and no manual adjust request is active, stop within tolerance, report `PosValid` and the reached position, and refuse recall when the stored position is invalid; reverse kerb tilt shall hold while reverse remains engaged and conditions are met and restore the stored position afterwards. | Supports seat/mirror memory and reverse kerb view (`StR-BODY-MIR-004`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007`). | QM | `REQ-BODY-MIR-006`; `REQ-BODY-MIR-007`; `StR-BODY-MIR-004`; `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | Unit test, HIL, vehicle test | SCN-DDM-MIR-008 | Draft |
| REQ-DDM-MIR-015 | Fold state persistence | The SWC shall store the fold state, adjusted positions and validity flags in CRC-protected NVM on every completed operation and shall restore them after sleep/wake or reset before accepting commands; on NVM CRC failure it shall mark the fold state `UNKNOWN` and inhibit auto-fold until a manual unfold succeeds. | Prevents an unexpected fold or unfold after wake-up and keeps memory positions across power cycles. | QM | `REQ-BODY-SYS-002`; `REQ-BODY-SYS-003`; `StR-BODY-MIR-004` | Unit test, HIL sleep/wake test, NVM corruption test | SCN-DDM-MIR-007 | Draft |

### 6.1 Scenario Records

#### SCN-DDM-MIR-001: X/Y adjustment and position feedback

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-001 |
| Title | X/Y adjustment and position feedback |
| Preconditions | Mirror unfolded, `PosValid = true`, supply 13.5 V, no active fault. |
| Trigger | Driver selects left mirror and holds the switch right (X) for 600 ms (illustrative), then up (Y) for 400 ms; BCM sends the matching E2E-valid `DDM_MirCmd` frames. |
| Expected Behavior | Each axis moves only while the request is active and stops within 50 ms (illustrative) after release; `DDM_MirStatus` reports the updated `PosX`/`PosY` with `PosValid = true` every 50 ms (illustrative) and on change; no stall or overcurrent is flagged. |
| Fault Injection | Request moves the mirror into the soft travel limit; then a command with conflicting X and Y directions is sent. |
| Recovery | At the soft limit the drive stops without a fault and the position is reported at the limit; the conflicting command is rejected and counted. |
| Linked Requirements | REQ-DDM-MIR-001, REQ-DDM-MIR-002, REQ-DDM-MIR-003 |

#### SCN-DDM-MIR-002: Manual fold and unfold with end-stop detection

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-002 |
| Title | Manual fold and unfold with end-stop detection |
| Preconditions | Mirror unfolded, vehicle stationary, supply 13.5 V, no active fault. |
| Trigger | Manual fold request, then manual unfold request 3 s later. |
| Expected Behavior | Fold motor is driven until stall current indicates the folded end stop (within 10 s, illustrative), outputs switch off, `FoldState = FOLDED` is reported; unfold drives to the unfolded end stop, outputs switch off and `FoldState = UNFOLDED` is reported with the stored position valid. |
| Fault Injection | Fold motor stalls mid-travel because of ice; a second manual fold is requested. |
| Recovery | First stall stops the drive and counts an occurrence; the second retry fails and raises a persistent fault event, `FoldState = FAULT` is reported and auto-fold is inhibited. |
| Linked Requirements | REQ-DDM-MIR-004, REQ-DDM-MIR-009 |

#### SCN-DDM-MIR-003: Auto-fold on lock and unfold on unlock

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-003 |
| Title | Auto-fold on lock and unfold on unlock |
| Preconditions | Vehicle parked, speed 0 km/h, mirrors unfolded, `PosValid = true`, supply 13.5 V. |
| Trigger | BCM executes walk-away locking; `SWC-DDM-LOCK` confirms `LockState = LOCKED`. Later the driver unlocks the vehicle with the key fob. |
| Expected Behavior | On the lock confirmation the mirrors fold and `FoldState = FOLDED` is reported in `DDM_MirStatus`; on unlock the mirrors unfold and `FoldState = UNFOLDED` is reported, with the adjusted position still valid. |
| Fault Injection | Lock state is confirmed while the BCM-provided speed signal is invalid; then the vehicle is unlocked while a fold motor has an open-load fault. |
| Recovery | Invalid speed blocks auto-fold (fold skipped, reported as not folded); the unfold attempt detects the open load, stops, reports `MirFault` and leaves the mirror in its visible unfolded position, with a fault event to `SWC-DDM-DIAG`. |
| Linked Requirements | REQ-DDM-MIR-005, REQ-DDM-MIR-006 |

#### SCN-DDM-MIR-004: Heater activation, timed shutoff and load fault

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-004 |
| Title | Heater activation, timed shutoff and load fault |
| Preconditions | Ambient temperature 2 degC (illustrative), supply 13.5 V, rear-window defogger/heater request active from the BCM. |
| Trigger | Heater request asserted; then a short circuit on the heater output is injected on a second activation. |
| Expected Behavior | Heater switches on while the defogger request is active and supply is in range; it switches off automatically when the request ends or after 15 minutes maximum continuous on-time (illustrative); `HeaterState` is reported in `DDM_MirStatus`. On the short circuit, current exceeds the threshold, heater is switched off within 50 ms (illustrative), fault event is sent to `SWC-DDM-DIAG` and `MirFault` is reported. |
| Fault Injection | Heater current sense shows open load (0 mA) while the heater is commanded on at 0 degC. |
| Recovery | Open load is debounced for 100 ms (illustrative), the heater is switched off for the remainder of the activation and can only be reactivated after the fault is healed and a new request arrives. |
| Linked Requirements | REQ-DDM-MIR-007, REQ-DDM-MIR-008 |

#### SCN-DDM-MIR-005: Adjust and fold motor stall protection

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-005 |
| Title | Adjust and fold motor stall protection |
| Preconditions | Mirror X axis moving, supply 13.5 V. |
| Trigger | Mirror glass is manually blocked so the motor stalls and current rises above the stall threshold. |
| Expected Behavior | The X drive is switched off within 50 ms (illustrative) of the stall threshold being exceeded for 50 ms, outputs remain off, the occurrence is counted, and at most two automatic retries are performed; `PosValid` remains true if the position sensor still reads plausibly. |
| Fault Injection | Blocking persists through two retries and the motor current rises thermally. |
| Recovery | After two failed retries the SWC treats the stall as a persistent fault, emits a fault event with freeze-frame data, reports `MirFault` and refuses further X drives until the fault is healed and a new request is received. |
| Linked Requirements | REQ-DDM-MIR-009 |

#### SCN-DDM-MIR-006: Position sensor and motor open/short fault

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-006 |
| Title | Position sensor and motor open/short fault |
| Preconditions | Mirror unfolded, in use while driving at 50 km/h (illustrative). |
| Trigger | Position sensor X signal shorts to ground; separately, the Y motor output has an open load. |
| Expected Behavior | The X drive stops, `PosValid = false` is reported, auto-fold is inhibited, the mirror remains in its last visible position and a fault event is sent to `SWC-DDM-DIAG`; the Y open load is detected by H-bridge feedback, outputs are switched off and reported. |
| Fault Injection | Sensor returns to plausible range after 2 s while the vehicle is still moving. |
| Recovery | Auto-fold remains inhibited until the vehicle is stationary, the fault is healed for 500 ms (illustrative) and a new valid request/self-test passes; the driver can still adjust the mirror if the sensor is valid again. |
| Linked Requirements | REQ-DDM-MIR-003, REQ-DDM-MIR-010, REQ-DDM-MIR-011 |

#### SCN-DDM-MIR-007: Lost LIN command, low voltage and sleep/wake

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-007 |
| Title | Lost LIN command, low voltage and sleep/wake |
| Preconditions | Mirror folding after lock, supply 13.5 V, LIN schedule active. |
| Trigger | LIN communication from BCM is interrupted during folding; meanwhile supply drops to 8 V and the vehicle then enters sleep and wakes after recharge. |
| Expected Behavior | On the 100 ms (illustrative) command timeout the fold drive stops within 50 ms, heater is off, the last fold state is held and a communication fault is counted; low voltage inhibits new drives and heater; after wake-up the stored fold state and positions are restored from NVM, and `FoldState` is confirmed before accepting commands. |
| Fault Injection | NVM fold-state block is corrupted (CRC mismatch) at wake-up. |
| Recovery | `FoldState = UNKNOWN` is reported, auto-fold is inhibited, and a manual unfold succeeds and restores `FoldState = UNFOLDED` and a valid NVM block. |
| Linked Requirements | REQ-DDM-MIR-001, REQ-DDM-MIR-012, REQ-DDM-MIR-013, REQ-DDM-MIR-015 |

#### SCN-DDM-MIR-008: Memory recall and reverse kerb view

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-MIR-008 |
| Title | Memory recall and reverse kerb view |
| Preconditions | Variant with memory mirrors; two valid stored positions for memory IDs 1 and 2; mirror unfolded; reverse gear signal (via BCM) available. |
| Trigger | BCM sends a `MemoryRecall` command for memory ID 1, then a reverse kerb-view request. |
| Expected Behavior | The mirror drives X and Y to the stored target position, stops within position tolerance, reports `PosValid = true` and the reached position; the reverse kerb-view offsets the passenger mirror Y position to show the kerb and restores it when reverse is left (per BCM command). |
| Fault Injection | A stored memory position is invalid (out of plausible range) or NVM CRC failed. |
| Recovery | Recall is refused, no drive occurs, `PosValid`/`MirFault` is reported to the BCM and a fault event is sent to `SWC-DDM-DIAG`. |
| Linked Requirements | REQ-DDM-MIR-014 |

## 7. Internal Data and Error Handling

**Key state variables:** `mirState`, `posX`, `posY` (filtered counts or percent), `posValid`, `foldState` (`UNFOLDED`, `FOLDED`, `MOVING`, `UNKNOWN`, `FAULT`), `heaterState`, `heaterTimer`, `heaterDuty`, `lastValidCmdCounter`, `lastValidCmdTimestamp`, `foldOccurrenceCount`, `lastSpeedValid`, `nvmMirrorBlock` (CRC-protected).

**Error detection and reaction table:**

| Fault / condition | Detection | Reaction | Recovery | DTC event |
|---|---|---|---|---|
| Adjust/fold motor stall | Current above threshold for 50 ms | Outputs off, occurrence count, up to two retries | New valid request after 200 ms (illustrative) | Yes (candidate if persistent) |
| Motor open/short | H-bridge diagnostic feedback, 100 ms debounce | Outputs off, `MirFault`, auto-fold inhibited on fold fault | Fault absent 500 ms and new request | Yes (candidate) |
| Position sensor open/short-at-rail | ADC range check, movement consistency | Stop affected axis, `PosValid = false`, keep visible position | Sensor plausible and self-test pass | Yes (candidate) |
| Position sensor stuck (no movement while driving) | No change during drive for 200 ms (illustrative) | Stop drive, `PosValid = false` | Plausible change during a slow test drive or service routine | Yes (candidate) |
| Heater open/short/over-temperature | Current sense and thermal model, 100 ms debounce | Heater off, `MirFault` | Fault healed, new request, max on-time not exceeded | Yes (candidate) |
| E2E CRC/counter/stale command | Command validation | Discard frame, increment reject counter | Next fresh valid frame | No |
| LIN command timeout 100 ms | `lastValidCmdTimestamp` age | Stop drives, heater off, hold position/fold state, notify DIAG | Three consecutive valid frames | Yes (U0140-type, via DIAG) |
| Supply < 9 V or > 16 V | ADC supply monitor | Inhibit new drives/heater, stop active drives safely | Valid supply for 200 ms | Yes (candidate, via DIAG) |
| NVM CRC error | NVM read at init/wake | `FoldState = UNKNOWN`, inhibit auto-fold, restore defaults | Manual unfold and NVM rewrite | Yes (candidate) |
| Lock state invalid/lost | `LockStateValid` false for 500 ms (illustrative) | No automatic fold/unfold, keep fold state, `FoldState = UNKNOWN` | Valid lock state from `SWC-DDM-LOCK` | Yes (candidate via DIAG) |

## 8. Scheduling and Resource Notes

- **Task allocation (illustrative, Classic AUTOSAR):** 1 ms motor control and current-monitor runnable (WCET budget 150 us per active axis; worst case 2 axes + heater monitoring 300 us); 10 ms command/position runnable (ADC read, median filter, state machine; WCET budget 250 us); 20 ms command reception and 50 ms status publication runnables (WCET budget 300 us); 100 ms thermal and heater supervision runnable (WCET budget 100 us).
- **ADC sharing:** the mirror position channels and motor-current channels are sampled by the same ADC sequence as the window and lock channels; the schedule reserves deterministic slots so the window anti-pinch 1 ms sampling is never delayed by mirror conversions (illustrative design rule).
- **Stack/heap:** static allocation, no dynamic memory; state data below 384 bytes (illustrative). NVM writes are event-driven and asynchronous, never in the 1 ms loop.
- **Freedom from interference:** mirror functions are QM; they share the MCU with the ASIL B (illustrative) window anti-pinch partition. Mirror tasks and variables are isolated in a QM partition with memory and timing protection (`REQ-BODY-SYS-026`); a mirror task overrun must not starve the window control loop.

## 9. Verification

- **Unit tests:** command validation, X/Y drive timers and soft limits, position filtering and validity checks, fold/unfold state machine, heater timer and temperature gating, stall retry logic, NVM persistence and CRC handling, E2E checks.
- **SIL tests:** state machine coverage, position sensor fault models, current threshold edge cases, command timeout sequences, wake/sleep persistence.
- **HIL tests:** mirror bench with programmable position sensors and motor loads, X/Y sweep and feedback accuracy, fold/unfold end-stop detection, auto-fold on lock/unfold on unlock with `SWC-DDM-LOCK`, heater load and thermal tests, open/short injection on all motor and heater outputs, supply sweep 6 V to 16 V, sleep/wake and quiescent current measurement.
- **Vehicle tests:** mirror adjustment visibility check, auto-fold with key-fob walk-away lock, unfold on unlock, heater defrost performance (engineering validation), reverse kerb-view check on variants with memory.
- **Traceability to tests:** see [requirements-trace.md](../requirements-trace.md).

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-MIR-001` Power mirror adjustment X/Y | REQ-DDM-MIR-001, REQ-DDM-MIR-002, REQ-DDM-MIR-003, REQ-DDM-MIR-010 | SCN-DDM-MIR-001, SCN-DDM-MIR-006, SCN-BODY-MIR-001 | UTP-DDM-MIR-001, ITP-DDM-MIR-001, HIL-DDM-MIR-001 |
| `REQ-BODY-MIR-002` Power fold and auto-fold | REQ-DDM-MIR-004, REQ-DDM-MIR-005, REQ-DDM-MIR-006, REQ-DDM-MIR-009 | SCN-DDM-MIR-002, SCN-DDM-MIR-003, SCN-DDM-MIR-005, SCN-BODY-MIR-002 | ITP-DDM-MIR-002, HIL-DDM-MIR-003, VEH-DDM-MIR-001 |
| `REQ-BODY-MIR-003` Fold jam and thermal protection | REQ-DDM-MIR-009, REQ-DDM-MIR-011 | SCN-DDM-MIR-005, SCN-DDM-MIR-006, SCN-BODY-MIR-003 | UTP-DDM-MIR-002, HIL-DDM-MIR-005 |
| `REQ-BODY-MIR-004` Heated mirror glass | REQ-DDM-MIR-007, REQ-DDM-MIR-008 | SCN-DDM-MIR-004, SCN-BODY-MIR-004 | ITP-DDM-MIR-003, HIL-DDM-MIR-004, cold-chamber test |
| `REQ-BODY-MIR-005` Auto-dimming with reverse override | Not allocated to SWC-DDM-MIR (interior mirror / electrochromic controller) | - | - |
| `REQ-BODY-MIR-006` Mirror memory store and recall | REQ-DDM-MIR-003, REQ-DDM-MIR-014, REQ-DDM-MIR-015 | SCN-DDM-MIR-008, SCN-BODY-MIR-005 | ITP-DDM-MIR-004, HIL-DDM-MIR-008 |
| `REQ-BODY-MIR-007` Reverse kerb tilt | REQ-DDM-MIR-014 | SCN-DDM-MIR-008, SCN-BODY-MIR-005 | ITP-DDM-MIR-004, HIL-DDM-MIR-008 |
| `REQ-BODY-MIR-008` Turn indicator repeater integration | Not allocated to SWC-DDM-MIR (lamp controller) | - | - |
| `REQ-BODY-MIR-009` Diagnostics, safe state and network supervision | REQ-DDM-MIR-001, REQ-DDM-MIR-010, REQ-DDM-MIR-011, REQ-DDM-MIR-012, REQ-DDM-MIR-013, REQ-DDM-MIR-015 | SCN-DDM-MIR-006, SCN-DDM-MIR-007, SCN-BODY-MIR-003, SCN-BODY-MIR-004, SCN-BODY-MIR-005 | ITP-DDM-MIR-005, ITP-DDM-MIR-006, HIL-DDM-MIR-006, HIL-DDM-MIR-007 |
| `REQ-BODY-MIR-010` Camera monitor system readiness and fallback | Not allocated to SWC-DDM-MIR (camera-monitor system controller) | - | - |
| `StR-BODY-MIR-001` to `StR-BODY-MIR-005` | REQ-DDM-MIR-002 to -015 | SCN-DDM-MIR-001 to SCN-DDM-MIR-008 | See [requirements-trace.md](../requirements-trace.md) |
| `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` | REQ-DDM-MIR-001, REQ-DDM-MIR-008, REQ-DDM-MIR-009, REQ-DDM-MIR-011, REQ-DDM-MIR-012, REQ-DDM-MIR-013, REQ-DDM-MIR-015 | SCN-DDM-MIR-004, SCN-DDM-MIR-006, SCN-DDM-MIR-007 | ITP-DDM-MIR-006, HIL-DDM-MIR-007 |
| `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` (lock state for auto-fold, `REQ-BODY-DOOR-014`) | REQ-DDM-MIR-005, REQ-DDM-MIR-006 | SCN-DDM-MIR-003 | ITP-DDM-MIR-002 |
| `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` | All requirements above | SCN-DDM-MIR-001 to SCN-DDM-MIR-008 | See [requirements-trace.md](../requirements-trace.md) |

**Domain scenario mapping:** `SCN-BODY-MIR-001` -> SCN-DDM-MIR-001; `SCN-BODY-MIR-002` -> SCN-DDM-MIR-002, SCN-DDM-MIR-003; `SCN-BODY-MIR-003` -> SCN-DDM-MIR-005, SCN-DDM-MIR-007; `SCN-BODY-MIR-004` -> SCN-DDM-MIR-004; `SCN-BODY-MIR-005` -> SCN-DDM-MIR-006, SCN-DDM-MIR-008.

## 11. References

- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - LIN framing, schedule and sleep/wake behaviour (normative specification); accessed 2026-12-25.
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - platform and E2E concepts; accessed 2026-12-25.
- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) - functional safety vocabulary and ASIL context; accessed 2026-12-25.
- [Mirror control function page](../../../book/02-domains/body/03-functions/mirror-control.md) - `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` and `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` (authoritative upstream); accessed 2026-12-25.
- [Body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [stakeholder needs](../../../book/02-domains/body/04-requirements/stakeholder-needs.md) (`StR-BODY-MIR-001` to `StR-BODY-MIR-005`) and [body traceability overview](../../../book/02-domains/body/04-requirements/traceability.md); accessed 2026-12-25.
- [Body diagnostics page](../../../book/02-domains/body/07-diagnostics/README.md), [DTC catalogue](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) and [body interfaces matrix](../../../book/02-domains/body/06-interfaces/interface-matrix.md) - illustrative mirror DTCs (`B1A01`, `B1A02`, `B1A03`, `B1A04`, `B2CCF-04`) and interface context; accessed 2026-12-25.
- Problem pattern [`PP-BODY-006`](../../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) - LIN sleep current and wake behaviour; accessed 2026-12-25.
- Related body pages: [access-and-security.md](../../../book/02-domains/body/03-functions/access-and-security.md) (`REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`), [door and access deep dive](../../../book/02-domains/body/deep-dives/door-and-access.md).
