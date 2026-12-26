# SWC-LWD-WIN: Window One-Touch, Travel Learning and Anti-Pinch

**ECU:** [ECU-BODY-LWD](../README.md) | **Identifier prefix:** `SWC-LWD-WIN` | **Status:** Draft (2026-12-26)
**Architecture:** [architecture.md](../architecture.md) | **Working concept:** [working-concept.md](../working-concept.md) | **Traceability:** [requirements-trace.md](../requirements-trace.md)

## 1. Purpose and Responsibilities

`SWC-LWD-WIN` runs on `ECU-BODY-LWD` and controls one power window: switch debounce, manual and one-touch up/down motion, Hall-based position tracking and travel learning, global-close execution with local anti-pinch, ventilation position, child-lock inhibition, thermal and stall protection, low-voltage inhibit and command supervision. Anti-pinch is the safety-critical function (ASIL B *(illustrative, pending HARA)*) and shall stop and reverse before squeezing force reaches the normative 100 N limit in the 4 mm to 200 mm opening zone (Ref 1, Ref 2). The BCM retains key authentication, remote range and multi-window global-close arbitration (`REQ-BODY-WIN-003`); this SWC never bypasses local anti-pinch supervision.

The dominant field-degradation driver is [`PP-BODY-003`](../../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md): fixed thresholds cause false reversal with cold seal stiffness or low supply voltage. `SWC-LWD-WIN` combines motor-current ripple evidence with Hall-speed deceleration and compensates the threshold for estimated temperature, supply voltage and window position within bounded calibrated limits, while guaranteeing the 100 N ceiling.

**Regulatory note - FMVSS No. 118 versus UNECE R21.** Both regimes require stop and reversal before 100 N squeezing force in the 4 mm to 200 mm zone (FMVSS 118 S5.1; UN R21 5.8.3.1.1), and both exempt the final 4 mm of closing (FMVSS 118 S4(f); UN R21 5.8.2.6). The reopening distance differs: **FMVSS 118 S5.2** requires opening to at least the position at closing initiation, or at least 125 mm more open than at the reversal position, whereas **UNECE R21 5.8.3.1.2** requires at least 50 mm more open. Test-rod stiffness also differs (FMVSS 118 S8.1: 65 N/mm for rods 25 mm or smaller; UN R21 5.8.3.1.3: 10 +/- 0.5 N/mm). The calibration shall satisfy the most stringent applicable market regime; detection-to-reversal command within 100 ms and release travel started within 300 ms *(illustrative, `REQ-BODY-WIN-002`)* are design targets rather than regulatory time limits. See [window-control.md](../../../book/02-domains/body/03-functions/window-control.md) and [specs/003-anti-pinch-window](../../../specs/003-anti-pinch-window/v-model/requirements.md).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface ID | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|---|
| P-WinCmd | `IF-LWD-BUS-002` | `LWD_WinCmd` PDU: `WinDir` (`UP`/`DOWN`/`STOP`), `AutoMode`, `GlobalClose`, `VentReq` (LIN `0x42`, *(illustrative)*) | BCM / `ECU-BODY-DDM` | 20 ms cyclic + event | E2E Profile 1 *(illustrative)*, 300 ms supervision per `REQ-BODY-WIN-009` |
| P-LocalSwitch | `IF-LWD-WIN-002` | `LocalWinSwitch` - `Up`, `Down`, `Auto` | Local switch panel / harness | Event + 10 ms poll | Debounced 20 ms *(illustrative)*; child-lock gated |
| P-Hall | `IF-LWD-WIN-003` | `HallA`, `HallB` quadrature or single-channel pulse | Window motor Hall / encoder | Edge interrupt | No-edge fault timer 100 ms *(illustrative)* |
| P-MotorCurrent | `IF-LWD-WIN-004` | `WinMotorCurrent` ADC counts scaled to mA plus ripple metric | Window shunt / amplifier | 1 ms control loop | Anti-pinch, stall and overcurrent detection |
| P-ChildLock | `IF-LWD-WIN-007` | `ChildLockActive`, `ChildLockValid` | BCM / lockout switch | 20 ms + event | Blocks rear local switches; never disables anti-pinch |
| P-DoorOpen | `IF-LWD-WIN-008` | `DoorOpenState`, `DoorOpenValid` | [SWC-LWD-LATCH](SWC-LWD-LATCH.md) | 10 ms + event | Aborts auto-up and global close |
| P-DiagOverride | `IF-LWD-DIAG-003` | `RoutineRequest` - normalization, actuator test, IO control | [SWC-LWD-DIAG](SWC-LWD-DIAG.md) | Event | Bounded by `ActuatorOverrideAllowed`; cannot bypass anti-pinch |
| P-SupplyTemp | `IF-LWD-DIAG-006` | `SupplyVoltage`, `BoardTemp` | SBC / ADC | 10 ms | Low-voltage auto-up inhibit and thermal I2t compensation |

### Provided Ports (outputs)

| Port | Interface ID | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|---|
| P-MotorDrive | `IF-LWD-WIN-005` | `WinMotorDrive` H-bridge `IN1`, `IN2`, `EN` PWM | Window H-bridge | 1 ms | Safe default OFF; 20 kHz PWM and 100 us dead time *(illustrative)* |
| P-WinStatus | `IF-LWD-WIN-006` | `WinStatus` PDU: `PosCount`, `PosValid`, `Moving`, `Direction`, `AntiPinchEvent`, `ThermalDerate`, `WinFault`, `Counter`, `CRC` | BCM / `ECU-BODY-DDM` | 20 ms cyclic + event | E2E-protected |
| P-FaultEvent | `IF-LWD-DIAG-002` | `FaultEvent`, freeze-frame data (current, voltage, position, Hall period) | [SWC-LWD-DIAG](SWC-LWD-DIAG.md) | Event | Debounced 100 ms *(illustrative)* |
| P-RoutineStatus | `IF-LWD-DIAG-004` | `RoutineStatus` - learned stops, pass/fail | [SWC-LWD-DIAG](SWC-LWD-DIAG.md) | Event | Used for UDS `0x31` normalization |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> IDLE: self test passed and PosValid true
    INIT --> LEARN_REQ: self test passed and PosValid false
    INIT --> FAULT: sensing self test failed
    IDLE --> MANUAL_UP: valid manual up
    IDLE --> MANUAL_DOWN: valid manual down
    IDLE --> AUTO_UP: one touch or global close armed
    IDLE --> AUTO_DOWN: one touch down
    IDLE --> VENT: ventilation target request
    IDLE --> LEARN_REQ: normalization request
    MANUAL_UP --> IDLE: release or upper stop
    MANUAL_DOWN --> IDLE: release or lower stop
    AUTO_UP --> IDLE: upper stop or stop request
    AUTO_DOWN --> IDLE: lower stop or stop request
    AUTO_UP --> REVERSING: pinch hazard detected
    MANUAL_UP --> REVERSING: closing pinch hazard detected
    REVERSING --> IDLE: release distance reached
    VENT --> IDLE: target position reached
    LEARN_REQ --> LEARNING: preconditions valid
    LEARNING --> IDLE: both stops learned
    LEARNING --> FAULT: timeout or Hall fault
    IDLE --> COOLDOWN: thermal limit reached
    COOLDOWN --> IDLE: cool down complete
    MANUAL_UP --> FAULT: Hall or motor circuit fault
    AUTO_UP --> FAULT: sensing fault or overcurrent
    AUTO_UP --> IDLE: door open or command timeout
    FAULT --> LEARN_REQ: fault healed and normalization required
```

- **Command arbitration:** STOP > active reversal > door-open abort > local switch > one-touch > global close. A lower-priority command shall never cancel an active reversal (`REQ-LWD-WIN-003`, `REQ-LWD-WIN-019`).
- **One-touch arming (`REQ-BODY-WIN-001`):** auto-up requires `PosValid = true`, initial/wake anti-pinch self-test passed, healthy Hall and current channels, supply within 9 V to 16 V *(illustrative)*, no thermal/child-lock/fault inhibit and no door-open condition. A momentary second-detent actuation shorter than 300 ms *(illustrative)* triggers one-touch.
- **Travel learning (`REQ-LWD-WIN-005`, `-006`):** Hall counts are accumulated from a reference; upper and lower stops are learned by reduced-torque drives to stall with end-stop current signature detection, stored in CRC-protected double-buffered NVM. Loss of power with invalid NVM CRC sets `PosValid = false` and blocks auto-up/global close until learning succeeds.
- **Anti-pinch detection (`REQ-LWD-WIN-007`..`010`):** the 1 ms loop computes Hall-derived speed and a current-ripple energy metric; a pinch hazard is declared when speed deceleration and ripple exceed the position/temperature/voltage-compensated threshold inside the 4 mm to 200 mm zone. On hazard the up drive is switched off, reverse drive is commanded within 100 ms *(illustrative)*, and reversal continues until the market release distance (125 mm FMVSS 118 S5.2 / 50 mm UN R21 5.8.3.1.2) or original closing position is reached. No anti-pinch bypass exists, including UDS IO control.
- **Thermal and low-voltage protection:** an I2t current-time model derates duty cycle and enters `COOLDOWN` *(30 s illustrative)* before the driver thermal shutoff *(vendor example 150 deg C junction, Ref 4)*. Below 9 V *(illustrative)* auto-up and global close are inhibited, the motor is parked OFF and a new request is required after recovery (`REQ-BODY-WIN-016`).

## 4. Sequence Diagram

One-touch auto-up with obstacle reversal and diagnostic reporting:

```mermaid
sequenceDiagram
    participant SRC as BCM or local switch
    participant WIN as SWC-LWD-WIN
    participant SEN as Hall and current ADC
    participant HBR as Window H-bridge
    participant DIAG as SWC-LWD-DIAG

    SRC->>WIN: auto-up request with E2E counter CRC
    WIN->>WIN: check PosValid supply temperature child lock sensing health
    WIN->>HBR: drive up with soft start
    loop 1 ms control loop
        SEN-->>WIN: Hall edge period and motor current ripple
        WIN->>WIN: compare against compensated threshold in 4-200 mm zone
    end
    SEN-->>WIN: current rise and speed deceleration
    WIN->>HBR: drive off and command reverse within 100 ms illustrative
    HBR-->>WIN: reverse travel started
    WIN->>SRC: WinStatus AntiPinchEvent 1
    WIN->>DIAG: FaultEvent with current voltage position freeze frame
    WIN->>HBR: stop at release distance and return idle
```

## 5. Use Cases

### UC-LWD-WIN-001: One-touch auto-up with anti-pinch reversal

- **Actors:** Driver, `SWC-LWD-WIN`, Hall/current sensing, window H-bridge, BCM.
- **Preconditions:** Window normalized (`PosValid = true`), sensing self-test passed, supply in range, no child-lock or thermal inhibit.
- **Main flow:** Short switch actuation starts auto-up; 1 ms loop monitors current ripple and Hall speed; upper soft stop reached and `IDLE` reported.
- **Alternate / fault flow:** Test rod in 4 mm to 200 mm zone triggers stop-and-reverse, reopening to the required distance and reporting `AntiPinchEvent`.
- **Linked requirements:** `REQ-LWD-WIN-002`, `-007`, `-008`, `-009`, `-010`, `-019`, `-020`.

### UC-LWD-WIN-002: Global close with door-open abort and commander loss

- **Actors:** BCM (authenticated remote/lock hold), `SWC-LWD-WIN`, `SWC-LWD-LATCH`.
- **Preconditions:** BCM has validated remote command and freshness; local anti-pinch armed.
- **Main flow:** Global close drives window up under local anti-pinch; stop when BCM releases command or when any switch/local stop is pressed.
- **Alternate / fault flow:** Door opens (`DoorOpenState = true`) or LIN/CAN command ages beyond 300 ms *(illustrative)* -> abort auto/global closing, keep local manual operation with local anti-pinch, store communication-loss DTC.
- **Linked requirements:** `REQ-LWD-WIN-003`, `-011`, `-017`, `-018`.

### UC-LWD-WIN-003: Travel learning after battery disconnect

- **Actors:** Service tester or driver learn sequence, `SWC-LWD-WIN`, `SWC-LWD-DIAG`.
- **Preconditions:** Supply stable in 9 V to 16 V *(illustrative)*, Hall and current sensing healthy, no obstacle in travel.
- **Main flow:** Reduced-torque drive to upper stop and lower stop; stops stored with CRC in double-buffered NVM; `PosValid` set true and auto-up re-armed.
- **Alternate / fault flow:** Timeout, Hall fault or stall signature missing -> `LEARN_REQ` retained, normalization-required DTC reported.
- **Linked requirements:** `REQ-LWD-WIN-004`, `-005`, `-006`, `REQ-LWD-DIAG-008`.

## 6. Requirements

| ID | Requirement statement | ASIL *(illustrative)* | Source / canonical trace | Verification |
|---|---|---|---|---|
| `REQ-LWD-WIN-001` | The SWC shall debounce local switch inputs for 20 ms *(illustrative)* and execute manual up/down while the switch is held, stopping on release or end stop. | QM | `REQ-BODY-WIN-001` | HIL switch timing |
| `REQ-LWD-WIN-002` | The SWC shall start one-touch auto-up or auto-down only when switch actuation is shorter than 300 ms *(illustrative)*, the window is normalized, supply and sensing are valid, and no child-lock, thermal or fault inhibit applies. | ASIL B (auto-up) | `REQ-BODY-WIN-001` | HIL one-touch matrix |
| `REQ-LWD-WIN-003` | The SWC shall arbitrate commands with priority STOP > active reversal > door-open abort > local switch > one-touch > global close, and shall never cancel an active reversal with a lower-priority command. | ASIL B | `REQ-BODY-WIN-003`, `REQ-BODY-WIN-005` | HIL priority matrix |
| `REQ-LWD-WIN-004` | The SWC shall track window position from Hall edges and detect missing, stuck or implausible edges within 100 ms *(illustrative)*. | ASIL B (position) | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010` | Hall edge injection |
| `REQ-LWD-WIN-005` | The SWC shall learn upper and lower soft stops by reduced-torque end-stop drives and store them in CRC-protected double-buffered NVM. | QM | `REQ-BODY-WIN-010`, `REQ-BODY-WIN-001` | Learn bench / NVM test |
| `REQ-LWD-WIN-006` | The SWC shall set `PosValid = false` and inhibit auto-up and global close after battery disconnect, NVM CRC failure or Hall fault until learning completes. | ASIL B | `REQ-BODY-WIN-010`, `PP-BODY-003` | Battery-disconnect test |
| `REQ-LWD-WIN-007` | The SWC shall arm anti-pinch only when `PosValid = true`, the wake/init sensing self-test passed and no sensing, thermal or supply fault is active, and shall sample current and Hall speed at 1 ms *(illustrative)* in the 4 mm to 200 mm zone. | ASIL B | `REQ-BODY-WIN-002`, `PP-BODY-003` | Bench rod test / SIL |
| `REQ-LWD-WIN-008` | The SWC shall combine motor-current ripple energy and Hall speed deceleration against a threshold compensated for position, estimated temperature and supply voltage, keeping squeezing force below the normative 100 N. | ASIL B | `REQ-BODY-WIN-002`, `PP-BODY-003` | Cold-chamber and low-voltage rod test |
| `REQ-LWD-WIN-009` | On pinch hazard the SWC shall switch the up drive off and command reversal within 100 ms *(illustrative)*. | ASIL B | `REQ-BODY-WIN-002` | Timing measurement in HIL |
| `REQ-LWD-WIN-010` | After reversal the SWC shall reopen to at least the closing-initiation position, at least 125 mm more open (FMVSS 118 S5.2), or at least 50 mm more open (UNECE R21 5.8.3.1.2), per the applicable market. | ASIL B | `REQ-BODY-WIN-002` (normative Ref 1, Ref 2) | Compliance rod test |
| `REQ-LWD-WIN-011` | The SWC shall execute BCM global-close requests with local anti-pinch active on every movement and shall abort when a door opens or a stop/local override occurs. | ASIL B | `REQ-BODY-WIN-003` | HIL global-close test |
| `REQ-LWD-WIN-012` | The SWC shall support a ventilation/partial-open target of 20 mm to 50 mm *(illustrative)* and keep anti-pinch and thermal protection active for every subsequent closing unless the remaining opening is less than 4 mm. | QM | `REQ-BODY-WIN-004` | HIL position test |
| `REQ-LWD-WIN-013` | When child lock is active, the SWC shall reject rear local switch requests while keeping driver master control and anti-pinch active; lockout shall never disable anti-pinch. | ASIL A (lockout) | `REQ-BODY-WIN-005` | HIL child-lock test |
| `REQ-LWD-WIN-014` | The SWC shall estimate I2t thermal load from current and run time, derate duty cycle, inhibit auto-up at the calibrated limit and permit motion again only after cool-down *(30 s illustrative)*. | QM | `REQ-BODY-WIN-006` | Stall and thermal chamber test |
| `REQ-LWD-WIN-015` | The SWC shall detect Hall faults and motor open load, short circuit and overcurrent, stop the affected motor within 100 ms *(illustrative)* and inhibit auto-up and global close. | ASIL B | `REQ-BODY-WIN-007` | HIL fault injection |
| `REQ-LWD-WIN-016` | The SWC shall operate over 9 V to 16 V *(illustrative)*, inhibit auto-up and global close below the sensing-validity threshold *(9 V illustrative)*, park the motor OFF and require a fresh request after recovery. | ASIL A | `REQ-BODY-WIN-010` | Supply ramp test |
| `REQ-LWD-WIN-017` | The SWC shall validate E2E CRC, counter, Data ID and freshness and supervise commander commands with a 300 ms timeout *(illustrative)*. | ASIL B (supervision) | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020`, `-021` | Bus timeout injection |
| `REQ-LWD-WIN-018` | On commander loss the SWC shall abort one-touch and global closing and retain local manual operation with local anti-pinch. | ASIL B | `REQ-BODY-WIN-009` | Network-loss HIL |
| `REQ-LWD-WIN-019` | The SWC shall provide no closing path that bypasses anti-pinch supervision, including UDS IO control or actuator-test routines. | ASIL B | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003` | Diagnostic negative test |
| `REQ-LWD-WIN-020` | The SWC shall report cyclic E2E-protected `WinStatus` with position, validity, movement, anti-pinch event and fault flags, and supply freeze-frame data on fault events. | QM / ASIL B (status) | `REQ-BODY-WIN-008`, `REQ-BODY-WIN-009` | Bus trace / UDS `0x19`/`0x22` |

### 6.1 Scenario Records

#### SCN-LWD-WIN-001 - Normal manual and one-touch down with stop

- **Given:** Power mode ON, `PosValid = true`, sensing healthy, supply 12.6 V *(illustrative)*, no inhibit.
- **When:** Driver presses switch manually, then actuates second detent shorter than 300 ms *(illustrative)*, then briefly presses opposite direction during auto-down.
- **Then:** Manual motion follows switch; one-touch down reaches lower soft stop; opposite press stops motion within 100 ms *(illustrative)* and `IDLE` is reported.
- **Fault Injection:** Boundary actuation at exactly 300 ms *(illustrative)*.
- **Recovery:** Not applicable; no DTC.
- **Linked Requirements:** `REQ-LWD-WIN-001`, `REQ-LWD-WIN-002`, `REQ-LWD-WIN-003`.

#### SCN-LWD-WIN-002 - Ventilation position and closing from partial open

- **Given:** Window normalized, ventilation target 20 to 50 mm *(illustrative)*.
- **When:** Ventilation request is issued, followed by a close request from the partial-open position.
- **Then:** Window stops at the target opening without DTC; subsequent closing keeps anti-pinch armed.
- **Fault Injection:** Supply dip during closing from ventilation position.
- **Recovery:** If sensing validity is lost, auto-up is inhibited until supply and sensing recover; local manual with anti-pinch remains.
- **Linked Requirements:** `REQ-LWD-WIN-012`, `REQ-LWD-WIN-016`.

#### SCN-LWD-WIN-003 - Ventilation target accuracy with learned stops

- **Given:** Stops learned after battery disconnect, `PosValid = true`.
- **When:** Ventilation target is commanded three times followed by stop and restart.
- **Then:** Position stays within calibrated tolerance *(illustrative)* across repetitions and no false anti-pinch trip occurs.
- **Fault Injection:** Missed Hall edge during travel.
- **Recovery:** `PosValid` cleared, normalization required DTC set, auto-up inhibited.
- **Linked Requirements:** `REQ-LWD-WIN-004`, `REQ-LWD-WIN-005`, `REQ-LWD-WIN-012`.

#### SCN-LWD-WIN-004 - Travel learning and NVM CRC failure

- **Given:** Battery disconnected and reconnect, NVM block CRC corrupted or stops out of range.
- **When:** Window is powered and UDS `0x31` normalization is requested.
- **Then:** Before learning, `PosValid = false` and auto-up/global close are inhibited; reduced-torque upper and lower drives learn stops, CRC-protected NVM is written and `PosValid` becomes true.
- **Fault Injection:** Power loss mid-learn, corrupted NVM CRC, Hall stuck during learn.
- **Recovery:** Re-run normalization after fault clearance; DTC heals after successful learn.
- **Linked Requirements:** `REQ-LWD-WIN-004`, `REQ-LWD-WIN-005`, `REQ-LWD-WIN-006`.

#### SCN-LWD-WIN-005 - Anti-pinch reversal with FMVSS 118 test rod

- **Given:** Normalized window in auto-up, anti-pinch armed, 25 mm rod with 65 N/mm stiffness (FMVSS 118 S8.1) at about 100 mm below top edge.
- **When:** Rod is held in the 4 mm to 200 mm closing zone.
- **Then:** Stop and reverse before force reaches 100 N, reverse command within 100 ms *(illustrative)*, reopen to at least the closing-initiation position or at least 125 mm more open than at reversal (FMVSS 118 S5.2), and report `AntiPinchEvent`.
- **Fault Injection:** Obstacle at 4 mm and 200 mm zone boundaries; frozen current reference during closing.
- **Recovery:** Reversal completes to `IDLE`; next closing request is accepted with anti-pinch armed on every attempt.
- **Linked Requirements:** `REQ-LWD-WIN-007`, `REQ-LWD-WIN-008`, `REQ-LWD-WIN-009`, `REQ-LWD-WIN-010`, `REQ-LWD-WIN-020`.

#### SCN-LWD-WIN-006 - Anti-pinch false-reversal regression (`PP-BODY-003`)

- **Given:** Cold chamber at low ambient temperature *(illustrative)* and supply at 9.5 V *(illustrative)*, stiff seal and aged regulator grease.
- **When:** Normal one-touch up is commanded without an obstacle, followed by a true soft-obstacle run with a 10 +/- 0.5 N/mm rod (UN R21 5.8.3.1.3).
- **Then:** Temperature/voltage-compensated threshold prevents false reversal on normal travel; true obstacle still reverses before 100 N and reopens at least 50 mm more open (UN R21 5.8.3.1.2) or the market-required distance.
- **Fault Injection:** Cold seal load, low supply, Hall pulse spacing variation.
- **Recovery:** If adaptation limits are exceeded, inhibit auto-up rather than risk missed pinch; store diagnostic snapshot.
- **Linked Requirements:** `REQ-LWD-WIN-007`, `REQ-LWD-WIN-008`, `REQ-LWD-WIN-010`.

#### SCN-LWD-WIN-007 - No anti-pinch bypass under diagnostic override

- **Given:** Extended diagnostic session with SecurityAccess granted.
- **When:** Tester requests IO control or actuator-test closing motion with anti-pinch disabled.
- **Then:** Request is rejected or executed only with full anti-pinch supervision active; no closing path bypasses the current/Hall hazard gate.
- **Fault Injection:** Forced `AntiPinchEvent` suppression attempt, invalid security level.
- **Recovery:** Session timeout or S3 loss returns to normal supervision.
- **Linked Requirements:** `REQ-LWD-WIN-019`, `REQ-LWD-WIN-008`.

#### SCN-LWD-WIN-008 - Global close with door-open abort and LIN timeout

- **Given:** BCM authenticated global-close command, anti-pinch armed, LIN schedule active.
- **When:** Door opens mid-travel; separately LIN bus is opened for > 300 ms *(illustrative)*.
- **Then:** Door-open condition aborts auto/global closing; LIN timeout aborts one-touch and remote closing while retaining local manual operation with local anti-pinch and storing a communication-loss DTC.
- **Fault Injection:** Corrupted CRC, repeated counter, bus open.
- **Recovery:** Three consecutive fresh valid frames restore remote commands; DTC heals after fault-free cycles.
- **Linked Requirements:** `REQ-LWD-WIN-003`, `REQ-LWD-WIN-011`, `REQ-LWD-WIN-017`, `REQ-LWD-WIN-018`.

#### SCN-LWD-WIN-009 - Child lock, Hall fault and motor circuit faults

- **Given:** Vehicle ON, child lock active for rear local switches, window moving up under one-touch.
- **When:** Rear local switch is pressed; Hall A is stuck low; motor harness open load and short to ground are injected.
- **Then:** Rear local request is ignored while anti-pinch remains active; Hall and motor circuit faults stop the affected motor within 100 ms *(illustrative)*, inhibit auto-up/global close and set DTCs.
- **Fault Injection:** Hall A stuck low, Hall B phase inversion, open load, short to ground.
- **Recovery:** Tester clears DTCs with UDS `0x14` and runs normalization `0x31` after repair.
- **Linked Requirements:** `REQ-LWD-WIN-013`, `REQ-LWD-WIN-015`, `REQ-LWD-WIN-004`.

#### SCN-LWD-WIN-010 - Low-voltage inhibit and thermal cooldown

- **Given:** Supply 12.5 V *(illustrative)*, window normalized, repeated stall cycles on bench.
- **When:** Supply ramps to 8.0 V *(illustrative)* during auto-up; separately the I2t model reaches its limit or the H-bridge thermal flag asserts *(vendor example 150 deg C junction, Ref 4)*.
- **Then:** Below validity threshold auto-up and global close are inhibited, motor is parked OFF and supply DTC is set; on thermal limit drive is disabled until cool-down *(30 s illustrative)* while other windows remain available. No closing motion occurs without valid anti-pinch protection.
- **Fault Injection:** Programmable supply ramp, repeated stall pulses, H-bridge thermal flag via HIL.
- **Recovery:** Supply above 9 V *(illustrative)* and debounce returns to `IDLE` requiring a fresh request; normalization required if `PosValid` was lost; thermal cooldown restores motion.
- **Linked Requirements:** `REQ-LWD-WIN-014`, `REQ-LWD-WIN-016`.

## 7. Internal Data and Error Handling

Static state structure (no heap) contains `WinState`, `PosCount`, `UpperStop`, `LowerStop`, `PosValid`, `HallPeriodUs`, `CurrentRippleEnergy`, `I2tAccumulator`, `ThermalDerate`, `PinchZoneActive`, `ReversalRemaining`, `DebounceCounter` and `FaultFlags`. Return codes are `LWD_WIN_E_OK`, `LWD_WIN_E_E2E`, `LWD_WIN_E_TIMEOUT`, `LWD_WIN_E_HALL`, `LWD_WIN_E_STALL`, `LWD_WIN_E_OVERCURRENT`, `LWD_WIN_E_SUPPLY`, `LWD_WIN_E_PLAUS`. Every error path drives the H-bridge to OFF before setting status and forwarding freeze-frame data to `SWC-LWD-DIAG`. Calibrated ripple thresholds and thermal constants are static const data.

## 8. Scheduling and Resource Notes

`Win_Ctrl1ms` executes current-ripple, Hall-speed and PWM updates with a 250 us WCET budget *(illustrative)*; `HallCapture_ISR` <= 5 us *(illustrative)*; `App_10ms` handles state transitions and learn logic with 300 us *(illustrative)*; `Com_20ms` handles E2E and status. Window state RAM < 512 bytes *(illustrative)*. ASIL B window data and the 1 ms task are isolated from QM diagnostic load by MPU and timing protection (Ref 6).

## 9. Verification

SIL/unit tests cover debounce, arbitration, learning, threshold adaptation and code guards; bench tests cover FMVSS 118 S5.1/S5.2 and UN R21 5.8 rods at warm/cold and 9 V/16 V boundaries; HIL covers `SCN-LWD-WIN-001`..`010` and `SCN-BODY-WIN-001`..`005`.

## 10. Traceability

`REQ-LWD-WIN-001`..`020` trace to `REQ-BODY-WIN-001`..`010`, `REQ-BODY-SYS-006`, `-013`, `-020`, `-021`, `-026`, `-027` and `PP-BODY-003`; see [requirements-trace.md](../requirements-trace.md) and [level-chain.md](../level-chain.md).

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| 100 N limit, 4-200 mm zone, 125 mm FMVSS 118 S5.2 and 50 mm UN R21 5.8.3.1.2 reopening; rod stiffness 65 N/mm and 10 +/- 0.5 N/mm | Ref 1 (49 CFR 571.118), Ref 2 (UNECE R21) | Normative standards |
| Motor-current ripple plus Hall speed detects pinch; cold seal and low voltage require compensation | Ref 3 (Microchip anti-pinch note), [PP-BODY-003](../../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | Vendor note plus repository pattern; thresholds *(illustrative)* |
| H-bridge thermal shutdown example 150 deg C junction with hysteresis | Ref 4 (ST AN4892) | Vendor example; ECU calibration *(illustrative)* |
| 300 ms LIN timeout and 20 ms cycle for window control | [window-control.md](../../../book/02-domains/body/03-functions/window-control.md), Ref 5 (LIN 2.2A) | Canonical baseline *(illustrative)*; LIN 2.2A normative context |
| E2E protection and FFI partitioning for ASIL B functions | Ref 6 (ISO 26262:2018), Ref 7 (AUTOSAR E2E Protocol) | Standards; ASIL B allocation *(illustrative)* |

## References

1. [49 CFR 571.118 - FMVSS No. 118 Power-operated window systems](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25
2. [UN Regulation No. 21 - Safety glazing and window systems](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - accessed 2026-12-25
3. [Microchip - Power window anti-pinch using motor current ripple](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - accessed 2026-12-25
4. [ST - H-bridge hardware design guide AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - accessed 2026-12-25
5. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25
6. [ISO 26262:2018 - Road vehicles functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
7. [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25
