# ECU-BODY-DDM: Software and Communication Architecture

**ECU:** [ECU-BODY-DDM](README.md) | **Scope:** SWC decomposition, interfaces, LIN schedule/PDU design, E2E and timeout strategy, scheduling, memory and startup/shutdown | **Status:** Draft (2026-12-25, Wave C baseline)

## 1. Architectural Overview and Block Diagram

`ECU-BODY-DDM` is a single-MCU, Classic AUTOSAR-style ECU. The body LIN transceiver connects the MCU to the BCM (LIN master, gateway to CAN FD/Ethernet); a second LIN transceiver makes the DDM master of a door-local private LIN sub-bus for smart motor/switch nodes. Fast sensor signals (window Hall, mirror position, motor current, latch switch contacts) and all motor/heater drives are hardwired to the MCU through IO/HW abstraction and H-bridge/relay drivers. Every actuator output has a hardware pull-down so all drives are off during reset. Four application SWCs ([SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md), [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md), [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md)) communicate only through RTE ports; none accesses a peripheral or another SWC's memory directly.

```mermaid
flowchart LR
    subgraph EXT["Vehicle network"]
        GW["Gateway / CAN FD and Ethernet backbone"]
        BCM["BCM - LIN master, access and security"]
        GW --- BCM
    end
    subgraph DDM["ECU-BODY-DDM"]
        LINB["Body LIN slave transceiver"]
        LINP["Private LIN master transceiver"]
        SBC["SBC - supply, watchdog, wake logic"]
        MCU["MCU - Cortex-M4F class, MPU, ADC, PWM, timers"]
        LOCK["SWC-DDM-LOCK"]
        WIN["SWC-DDM-WIN"]
        MIR["SWC-DDM-MIR"]
        DIAG["SWC-DDM-DIAG"]
        IO["IoHwAb - ADC, PWM, DIO, input capture"]
        HB["Window and lock H-bridges, mirror H-bridges, heater MOSFET"]
        NVM["NvM / DTC memory"]
    end
    PLIN["Private LIN sub-bus"]
    LOAD["Window motor, lock actuator, mirror motors, mirror heater, position sensors"]
    NODES["Smart motor nodes, latch switch node, local switch panel"]
    SW["Latch switches, handle switches, Hall sensors, current sense"]

    BCM -->|"Body LIN 2.2A: frames 0x20 to 0x25, 0x3C, 0x3D"| LINB
    LINB --> MCU
    MCU --> LINP
    LINP -->|"Private LIN frames 0x30 to 0x35"| PLIN
    PLIN --> NODES
    MCU --> LOCK
    MCU --> WIN
    MCU --> MIR
    MCU --> DIAG
    LOCK --> MIR
    LOCK --> WIN
    LOCK --> DIAG
    WIN --> DIAG
    MIR --> DIAG
    DIAG --> LOCK
    DIAG --> WIN
    DIAG --> MIR
    LOCK --> IO
    WIN --> IO
    MIR --> IO
    DIAG --> NVM
    IO --> HB
    IO -->|"Hardwired sensors"| SW
    HB --> LOAD
    SBC --> MCU
```

Node count is kept small; the detailed port list is in section 3 and in each SWC page.

## 2. SWC List and Responsibilities

| SWC | Responsibilities | Owned interface IDs | Key requirements | Document |
|---|---|---|---|---|
| `SWC-DDM-LOCK` | Latch switch acquisition/debounce, latch classification and plausibility, lock/unlock/deadlock actuation, child-lock enforcement, handle release detection, door-ajar reporting, walk-away lock execution and anti-lock-in veto, communication-loss fail-safe | `IF-DDM-LOCK-001` to `IF-DDM-LOCK-008` | `REQ-DDM-LOCK-001` to `REQ-DDM-LOCK-018` | [SWC-DDM-LOCK.md](swcs/SWC-DDM-LOCK.md) |
| `SWC-DDM-WIN` | Window command validation and arbitration, manual and one-touch motion, anti-pinch detection/reversal (Hall speed + current ripple), position learning, child-lock inhibit, stall/thermal protection, anti-pinch self-test | `IF-DDM-WIN-001` to `IF-DDM-WIN-008` | `REQ-DDM-WIN-001` to `REQ-DDM-WIN-022` | [SWC-DDM-WIN.md](swcs/SWC-DDM-WIN.md) |
| `SWC-DDM-MIR` | Mirror X/Y adjust, fold/unfold, auto-fold on lock, heater with timed shutoff, position feedback, fail-safe position, fold-state persistence | `IF-DDM-MIR-001` to `IF-DDM-MIR-007` | `REQ-DDM-MIR-001` to `REQ-DDM-MIR-015` | [SWC-DDM-MIR.md](swcs/SWC-DDM-MIR.md) |
| `SWC-DDM-DIAG` | UDS server over LIN via gateway, session/security management, DTC storage/snapshots/aging, motor open/short and Hall fault collection, U0140-type lost communication, actuator tests and EOL routines | `IF-DDM-DIAG-001` to `IF-DDM-DIAG-011` | `REQ-DDM-DIAG-001` to `REQ-DDM-DIAG-020` | [SWC-DDM-DIAG.md](swcs/SWC-DDM-DIAG.md) |

**Cross-SWC signal flow:**

| Signal | From | To | Interface ID | Semantics | Protection |
|---|---|---|---|---|---|
| `LockState`, `DeadlockState` | SWC-DDM-LOCK | SWC-DDM-MIR | `IF-DDM-MIR-006` | Trigger auto-fold on lock, auto-unfold on unlock; `LockStateValid` false blocks automatic motion | Internal RTE signal, range-checked, 20 ms periodic + event |
| `ChildLockActive`, `ChildLockValid` | SWC-DDM-LOCK | SWC-DDM-WIN | `IF-DDM-WIN-007` | Blocks rear local window switch commands; invalid treated as active | Internal RTE signal, 20 ms periodic + event |
| `FaultEvent` | SWC-DDM-LOCK, -WIN, -MIR | SWC-DDM-DIAG | `IF-DDM-DIAG-002` | DTC candidate, fault type, occurrence, freeze-frame data | Internal queue with sequence, event |
| `DiagSession`, `SecurityLevel`, `ActuatorOverrideAllowed` | SWC-DDM-DIAG | SWC-DDM-LOCK, -WIN, -MIR | `IF-DDM-DIAG-003` | Gates diagnostic actuator override; re-locked on session change/timeout/reset | Internal RTE signal, event + 20 ms |
| `RoutineRequest` | SWC-DDM-DIAG | SWC-DDM-LOCK, -WIN, -MIR | `IF-DDM-DIAG-004` | START/STOP/REQUEST_RESULTS for actuator tests/EOL | Internal RTE signal, event; validated in target SWC |
| `RoutineStatus` | SWC-DDM-LOCK, -WIN, -MIR | SWC-DDM-DIAG | `IF-DDM-DIAG-005` | Routine state and result data | Internal RTE signal, event |

## 3. Interface Table

All interface IDs are defined once in the owning SWC page and referenced here; the counterpart column names the peer SWC, BSW module or physical device.

| Interface ID | Owner | Direction (DDM view) | Counterpart | Signal / PDU | Type | Period / event | Timeout / validity |
|---|---|---|---|---|---|---|---|
| `IF-DDM-LOCK-001` | SWC-DDM-LOCK | In | Latch switch harness / IO | `PrimaryLatch`, `SecondaryLatch`, `AjarSwitch` | Digital IO, 3 inputs per door | Event + 10 ms poll | 20 ms debounce (illustrative); plausibility check |
| `IF-DDM-LOCK-002` | SWC-DDM-LOCK | Out | Lock actuator H-bridge / relays | `LockMotorDrive` (`LOCK_OUT`, `UNLOCK_OUT`, `DEADLOCK_OUT`) | Digital/PWM output | Event | Safe default off; 350 ms max drive |
| `IF-DDM-LOCK-003` | SWC-DDM-LOCK | In | Current-sense amplifier | `LockMotorCurrent` | ADC | 1 ms | 5 ms stale timeout (illustrative) |
| `IF-DDM-LOCK-004` | SWC-DDM-LOCK | In | BCM via body LIN | `DDM_LockCmd` (frame `0x20`) | LIN PDU, 4 bytes | 20 ms + event | E2E Profile 1, 100 ms timeout |
| `IF-DDM-LOCK-005` | SWC-DDM-LOCK | Out | BCM via body LIN | `DDM_DoorStatus` (frame `0x21`) | LIN PDU, 6 bytes | 20 ms + event | E2E Profile 1, alive counter |
| `IF-DDM-LOCK-006` | SWC-DDM-LOCK | In | Child-lock actuator feedback switch | `ChildLockPosition` | Digital IO | Event / 20 ms | Rear variants only; plausible range check |
| `IF-DDM-LOCK-007` | SWC-DDM-LOCK | In | Interior/exterior handle switch | `HandleReleaseSwitch` | Digital IO | Event | Debounced; harness open defaults to no electrical lock change |
| `IF-DDM-LOCK-008` | SWC-DDM-LOCK | Out | SBC wake pin | `WakeRequest` | Digital output | Event | 10 ms glitch filter (illustrative) |
| `IF-DDM-WIN-001` | SWC-DDM-WIN | In | BCM via body LIN / local switch panel via private LIN | `DDM_WinCmd` (frame `0x22`) | LIN PDU, 4 bytes | 20 ms + event | E2E Profile 1, 300 ms timeout (aligned with `REQ-BODY-WIN-009`) |
| `IF-DDM-WIN-002` | SWC-DDM-WIN | In | Local window switch panel | `Up`, `Down`, `Auto` | Digital IO | Event + 10 ms poll | 20 ms debounce (illustrative) |
| `IF-DDM-WIN-003` | SWC-DDM-WIN | In | Window motor Hall sensor | `HallA`, `HallB` | Input capture | Edge interrupt | No-edge timeout 100 ms while driving |
| `IF-DDM-WIN-004` | SWC-DDM-WIN | In | Window H-bridge current-sense amplifier | `WinMotorCurrent` | ADC | 1 ms (10 to 20 kHz sampling for ripple, illustrative) | 5 ms stale timeout |
| `IF-DDM-WIN-005` | SWC-DDM-WIN | Out | Window motor H-bridge | `WinMotorDrive` (`IN1`, `IN2`, `EN`) | PWM 20 kHz (illustrative) | 1 ms control loop | Safe default off; dead time 100 us |
| `IF-DDM-WIN-006` | SWC-DDM-WIN | Out | BCM via body LIN | `DDM_WinStatus` (frame `0x23`) | LIN PDU, 6 bytes | 20 ms + event | E2E Profile 1, alive counter |
| `IF-DDM-WIN-007` | SWC-DDM-WIN | In | SWC-DDM-LOCK (internal) | `ChildLockActive`, `ChildLockValid` | Internal RTE signal | 20 ms + event | Invalid treated as child lock active |
| `IF-DDM-WIN-008` | SWC-DDM-WIN | In | SBC / IO supply monitor | `SupplyVoltage` | ADC | 10 ms | Valid window 9 V to 16 V (illustrative) |
| `IF-DDM-MIR-001` | SWC-DDM-MIR | In | BCM via body LIN / mirror switch panel | `DDM_MirCmd` (frame `0x24`) | LIN PDU, 4 bytes | 20 ms + event | E2E Profile 1, 100 ms timeout |
| `IF-DDM-MIR-002` | SWC-DDM-MIR | In | Mirror position potentiometer / encoder | `PotX`, `PotY` or `HallX`, `HallY` | ADC / input capture | 10 ms | Plausible range; 50 ms stale timeout |
| `IF-DDM-MIR-003` | SWC-DDM-MIR | Out | Mirror X/Y/fold H-bridges and heater | `MIR_X_OUT`, `MIR_Y_OUT`, `FOLD_OUT`, `HEATER_OUT` | PWM / digital output | 1 ms control loop | Safe default off; direction dead time 100 ms |
| `IF-DDM-MIR-004` | SWC-DDM-MIR | In | Mirror and heater current-sense | `MirrorCurrent` | ADC | 1 ms | 5 ms stale timeout |
| `IF-DDM-MIR-005` | SWC-DDM-MIR | Out | BCM via body LIN | `DDM_MirStatus` (frame `0x25`) | LIN PDU, 4 bytes | 50 ms + event | E2E Profile 1, alive counter |
| `IF-DDM-MIR-006` | SWC-DDM-MIR | In | SWC-DDM-LOCK (internal) | `LockState`, `LockStateValid` | Internal RTE signal | 20 ms + event | Invalid blocks auto-fold |
| `IF-DDM-MIR-007` | SWC-DDM-MIR | In | SBC / IO | `SupplyVoltage`, `AmbientTempEstimate` | ADC / internal estimate | 10 ms / 100 ms | Heater gating below 20 degC (illustrative) |
| `IF-DDM-DIAG-001` | SWC-DDM-DIAG | In/out | BCM LIN master / gateway | LIN diagnostic frames `0x3C` request and `0x3D` response (NAD, PCI, SID, data) | LIN TP PDU | Event (diagnostic schedule slot) | Transport timeout 1 s (illustrative); UDS P2/P2*/S3 timing |
| `IF-DDM-DIAG-002` | SWC-DDM-DIAG | In | SWC-DDM-LOCK, -WIN, -MIR | `FaultEvent` | Internal queue | Event | Debounce per fault type (100 ms illustrative) |
| `IF-DDM-DIAG-003` | SWC-DDM-DIAG | Out | SWC-DDM-LOCK, -WIN, -MIR | `DiagSession`, `SecurityLevel`, `ActuatorOverrideAllowed`, `TesterPresentActive` | Internal RTE signal | Event / 20 ms | Re-locked on session change, S3 timeout, reset |
| `IF-DDM-DIAG-004` | SWC-DDM-DIAG | Out | SWC-DDM-LOCK, -WIN, -MIR | `RoutineRequest` | Internal RTE signal | Event | Automatic STOP at routine timeout/abort |
| `IF-DDM-DIAG-005` | SWC-DDM-DIAG | In | SWC-DDM-LOCK, -WIN, -MIR | `RoutineStatus` | Internal RTE signal | Event | Result validity flag |
| `IF-DDM-DIAG-006` | SWC-DDM-DIAG | In/out | NvM / BSW | DTC memory, snapshot, coding/configuration block, reset reason | NvM blocks (CRC-protected) | Event (asynchronous) | Job completion status; CRC on read |
| `IF-DDM-DIAG-007` | SWC-DDM-DIAG | In | LinIf / Com / BSW | `CommAliveStatus`: alive counter, per-frame reception, bus error counters | Internal signal | 10 ms | Feeds 100 ms timeout and U0140-type DTC |
| `IF-DDM-DIAG-008` | SWC-DDM-DIAG | Out | EcuM / BSW | `ResetRequest` | Internal RTE signal | Event | Issued after NVM flush and response |
| `IF-DDM-DIAG-009` | SWC-DDM-DIAG | In | Build config / NvM / SWCs | Identification and configuration DID data | Internal signal | On request | Range/CRC validation |
| `IF-DDM-DIAG-010` | SWC-DDM-DIAG | In | Security module / NvM | Seed/key state, failed-attempt counter, lockout timer | Internal signal | Event | Persisted across reset |
| `IF-DDM-DIAG-011` | SWC-DDM-DIAG | Out | Application SWCs / Com | `ActiveDtcSummary`, `WarningIndicatorRequested` | Internal signal | 100 ms | Used for fault flags in status PDUs |

## 4. LIN Cluster, Schedule and PDU Design

### 4.1 Cluster topology

- **Body LIN cluster ("LIN-Door" variant in the body interfaces pages):** the BCM is the only LIN master and schedules all frames. `ECU-BODY-DDM` is one slave among the body LIN slaves (other slaves such as rain/light sensor, seat switch modules or lamp drivers may share the bus or use separate LIN channels depending on the vehicle topology; engineering assumption). The BCM also acts as the diagnostic gateway between CAN FD/Ethernet and the LIN cluster.
- **Private LIN cluster:** the DDM is the only master of a door-local LIN sub-bus. It carries commands/status to smart window/mirror motor nodes, the latch switch node and the local switch panel where those are not hardwired. The private bus never connects to the vehicle backbone; all vehicle-level signals are relayed by the body LIN PDUs. Private LIN frame IDs below are illustrative placeholders.
- **LIN 2.2A rules that drive the design:** one master schedules every frame using a schedule table; slave nodes only transmit inside the header slot assigned by the master; frames carry 1 to 8 data bytes; bit rate is at most 20 kbit/s (19.2 kbit/s used here, illustrative); the LIN Description File (LDF) holds frame, signal and schedule definitions; diagnostic frames `0x3C` (master request) and `0x3D` (slave response) carry UDS transport PDUs ([LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [LIN-CIA standards](https://www.lin-cia.org/standards)). Frame IDs `0x00` to `0x3B` are application frames, `0x3C`/`0x3D` are diagnostic frames and `0x3E`/`0x3F` are reserved; IDs used here are illustrative project allocations.
- **Checksum:** enhanced checksum (covers protected identifier and data) for application frames and classic checksum for diagnostic frames is the assumed LIN 2.x configuration (illustrative; confirm per frame in the LDF against LIN 2.2A).

### 4.2 Body LIN frame and PDU table (illustrative)

| Frame ID | Publisher | Subscriber | PDU / signals (bit layout illustrative) | Bytes | Schedule slot | Protection |
|---|---|---|---|---|---|---|
| `0x20` | BCM | DDM | `DDM_LockCmd`: `LockReq` (1), `UnlockReq` (1), `DeadlockReq` (1), `WalkAwayLockReq` (1), `ChildLockReq` (1), `Reserved` (3), `AliveCounter` (4), `CRC8` (8), `DataId` in profile (8) | 4 | Tick 0, every 20 ms | E2E Profile 1, enhanced checksum |
| `0x21` | DDM | BCM | `DDM_DoorStatus`: `DoorAjar` (1), `LatchState` (2), `LockState` (2), `DeadlockState` (1), `ChildLockState` (2), `LockResult` (3), `LatchFault` (1), `CommFault` (1), `AliveCounter` (4), `CRC8` (8) | 6 | Tick 1, every 20 ms | E2E Profile 1, enhanced checksum |
| `0x22` | BCM | DDM | `DDM_WinCmd`: `WinSelect` (2), `WinDir` (2), `AutoMode` (1), `GlobalClose` (1), `GlobalOpen` (1), `VentReq` (1), `Stop` (1), `AliveCounter` (4), `CRC8` (8), reserved | 4 | Tick 2, every 20 ms | E2E Profile 1, enhanced checksum |
| `0x23` | DDM | BCM | `DDM_WinStatus`: `PosCount` (10), `PosValid` (1), `Moving` (1), `Direction` (1), `AntiPinchEvent` (1), `ThermalDerate` (1), `WinFault` (3), `AliveCounter` (4), `CRC8` (8) | 6 | Tick 3, every 20 ms | E2E Profile 1, enhanced checksum |
| `0x24` | BCM | DDM | `DDM_MirCmd`: `MirrorSelect` (1), `Axis` (1), `Dir` (1), `FoldReq` (1), `UnfoldReq` (1), `HeaterReq` (1), `MemoryRecall` (1), `MemoryId` (2), `AliveCounter` (4), `CRC8` (8), reserved | 4 | Tick 4, every 20 ms (event-triggered option) | E2E Profile 1, enhanced checksum |
| `0x25` | DDM | BCM | `DDM_MirStatus`: `PosX` (8), `PosY` (8), `PosValid` (1), `FoldState` (2), `HeaterState` (1), `MirFault` (3), `AliveCounter` (4), `CRC8` (8), reserved | 4 | Tick 5, every 50 ms (every 5th 10 ms tick) | E2E Profile 1, enhanced checksum |
| `0x3C` | LIN master (BCM) | addressed slave | Diagnostic master request frame: NAD, PCI, SID/parameters | 8 | Diagnostic window (tick 7/8 when a diagnostic session is active) | LIN checksum, UDS/ISO 14229-7 transport |
| `0x3D` | addressed slave (DDM) | LIN master (BCM) | Diagnostic slave response frame: NAD, PCI, SID + 0x40 / NRC | 8 | Diagnostic window | LIN checksum, UDS/ISO 14229-7 transport |

**Signal definitions (illustrative):**
- `LatchState`: `00` = `AJAR`, `01` = `PRIMARY_LATCHED` (half-latched), `10` = `FULLY_LATCHED`, `11` = invalid/fault.
- `LockState`: `00` = `UNLOCKED`, `01` = `LOCKED`, `10` = `DEADLOCKED`, `11` = fault/unknown.
- `LockResult`: `000` = none, `001` = OK, `010` = ALREADY_LOCKED, `011` = VETO_AJAR, `100` = VETO_HANDLE, `101` = FAILED, `110` = REJECTED, `111` = reserved.
- `FoldState`: `00` = UNFOLDED, `01` = FOLDED, `10` = MOVING, `11` = UNKNOWN/FAULT. `MirFault`: bit flags for X/Y/fold/heater/position/comm.
- `WinFault`: bit flags for motor/Hall/anti-pinch/thermal/comm. `PosCount` is the Hall pulse count with 0 at the learned lower stop.

### 4.3 Private LIN frame table (DDM as master, illustrative)

| Frame ID | Publisher | Subscriber | PDU / signals | Schedule |
|---|---|---|---|---|
| `0x30` | DDM | Window motor node | `WinMotorCmd`: direction, PWM level, enable | 10 ms |
| `0x31` | Window motor node | DDM | `WinMotorStatus`: Hall counts, current, node fault | 10 ms |
| `0x32` | Latch switch node | DDM | `LatchSwitchStatus`: primary, secondary, ajar, handle, child lock (if remote node) | 10 ms |
| `0x33` | DDM | Mirror motor node | `MirCmd`: X/Y direction, fold, heater, PWM | 20 ms |
| `0x34` | Mirror motor node | DDM | `MirStatus`: position counts, current, fault | 20 ms |
| `0x35` | Local switch panel | DDM | `DoorSwitchStatus`: window switches, mirror switch, child-lock switch | 10 ms |

Hardwired Hall, current-sense, position-ADC and latch-switch signals are still read directly for the safety-critical anti-pinch chain (1 ms current and Hall edge capture) so that anti-pinch does not depend on the private LIN schedule (engineering assumption). The private LIN node list and frame IDs are placeholders to be replaced by the LDF and wiring diagram.

### 4.4 Schedule table and timing

The illustrative schedule uses a 10 ms time base; a full 8-byte LIN frame at 19.2 kbit/s occupies roughly 3 to 4 ms including header, response and inter-frame space (illustrative - calculate from the LIN 2.2A bit timing with the chosen oscillator tolerance). The body LIN schedule fits the six application frames in a 20 ms period:

| Tick (10 ms) | Slot 0 | Slot 1 | Slot 2 | Slot 3 | Slot 4 | Slot 5 | Slot 6 | Slot 7 |
|---|---|---|---|---|---|---|---|---|
| Even (0, 2, 4 ...) | `0x20` LockCmd | `0x22` WinCmd | `0x24` MirCmd | `0x3C` diagnostic request (or spare) | `0x3D` diagnostic response (or spare) | `0x21` DoorStatus | `0x23` WinStatus | spare |
| Odd (1, 3, 5 ...) | `0x20` LockCmd | `0x22` WinCmd | `0x24` MirCmd | `0x3C` diagnostic request (or spare) | `0x3D` diagnostic response (or spare) | `0x25` MirStatus | spare | spare |

- **PDU packing:** each PDU is packed once in the 20 ms Com task and copied to the LIN frame buffer; signals with safety relevance (lock/window command and status) carry E2E control fields (alive counter + CRC). Signal layout must be generated from the LDF/ARXML (COM configuration), not hand-coded twice.
- **Latency budget (illustrative):** a command waiting for its next schedule slot incurs at most 20 ms slot wait plus about 4 ms frame time; the DDM reaction adds 1 ms (motor loop) to 10 ms (state machine); a status change is reported on the next frame of that PDU. End-to-end DDM lock reaction to BCM confirmation is therefore about 30 to 60 ms plus actuator time (350 ms maximum), well inside the 2 s walk-away locking budget of `REQ-BODY-DOOR-014` (see [working-concept.md](working-concept.md) section 7).
- **Diagnostic scheduling:** diagnostic frames share the schedule in reserved slots with lower priority than application frames. The BCM only enables the diagnostic slots when a tester session is active. Because a diagnostic request/response may wait for the next slot, response timing is checked against P2Server_max (50 ms default) and NRC `0x78` is used when a routine needs longer; P2*Server_max (5000 ms default) and S3Server (5000 ms default) apply ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [uds-services.md](../../book/03-platform/diagnostics/uds-services.md)).

## 5. End-to-End Protection and Timeouts

### 5.1 E2E protection

Safety-related signals (lock command/status, window command/status, child-lock state) are protected end to end with AUTOSAR E2E Profile 1 (CRC-8 + 4-bit alive counter for PDUs up to 8 bytes, illustrative) with a fixed Data ID per PDU, implemented with the AUTOSAR E2E library (`REQ-BODY-SYS-021`; [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf)). E2E detects corruption, loss, repetition, delay and insertion of stale frames; it is **not** authentication - authenticity of the vehicle-level command is established at the BCM (key-fob authentication, `REQ-BODY-SYS-017`), and the LIN segment relies on the trusted BCM master plus physical access protection (ISO/SAE 21434 TARA). Mirror PDUs carry the same E2E structure for consistency although their function is QM.

**Receiver E2E state machine (illustrative, applied per PDU):**

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Valid: two consecutive frames with good CRC and advancing counter
    Valid --> Invalid: CRC error or wrong DataId or repeated counter
    Valid --> Invalid: timeout without frame
    Invalid --> Valid: three consecutive frames with good CRC and advancing counter
    Valid --> Init: communication loss fault reported
    Invalid --> Init: session reset or wake-up
```

- **Counter rule:** a frame is accepted only when its alive counter differs from the last accepted counter and the received frame is inside the timeout window; the same counter value twice (replay/duplicate) is treated as invalid. On E2E failure the PDU data is discarded and the SWC keeps its last valid state; repeated failures trigger the timeout action in section 5.2.
- **Timeout supervision:** each RX PDU has a reception deadline measured from the last E2E-valid frame (not from any raw frame). The E2E library state machine plus the Com timeout monitoring generate the timeout indication used by the SWCs.
- **Local safety reaction is never delegated to the LIN bus:** anti-pinch reversal is computed in the 1 ms local loop from local Hall/current signals; a corrupted, stale or missing command can at most cause the window to stop or auto-up to be refused, never to close without supervision. The BCM is the only source of lock/window/mirror commands; the DDM does not accept commands from the private LIN segment unless they are local switch inputs validated by the DDM itself.

### 5.2 Timeout and freshness table

| PDU / signal | Cycle | Reception timeout | Threshold | Reaction on timeout / E2E failure | DTC candidate |
|---|---|---|---|---|---|
| `DDM_LockCmd` (`0x20`) | 20 ms | 100 ms | 3 missed frames (illustrative; tighter than the 200 ms CAN FD timeout in `REQ-BODY-DOOR-009` and the 300 ms BCM timeout in `specs/001` REQ-010) | No new lock/unlock/deadlock drive; active drive completes or aborts safely; hold last confirmed lock state; reject commands until 3 fresh valid frames | `U0140-87` lost communication (via DIAG); `LockResult = FAILED/REJECTED` reporting if a walk-away request was pending |
| `DDM_WinCmd` (`0x22`) | 20 ms | 300 ms | 15 missed frames at 20 ms (illustrative, aligned with `REQ-BODY-WIN-009`) | Stop one-touch and global-close motion within 50 ms; hold position; keep local manual operation with local anti-pinch available; resume LIN commands after 3 fresh valid frames | `U0140-87`-type if communication stays lost; window position kept if valid |
| `DDM_MirCmd` (`0x24`) | 20 ms | 100 ms | 3 missed frames (illustrative) | Stop mirror drives and heater within 50 ms; hold position and fold state | `U0140-87`-type |
| `DDM_DoorStatus` (`0x21`) at BCM | 20 ms | 100 ms | 3 missed frames (illustrative) | BCM treats door state invalid; no driver warning from stale data; BCM records DTC (BCM-owned) | BCM-side network DTC (not DDM) |
| `DDM_WinStatus` (`0x23`) at BCM | 20 ms | 100 ms | 3 missed frames (illustrative) | BCM stops global close and marks window state unknown | BCM-side network DTC |
| `DDM_MirStatus` (`0x25`) at BCM | 50 ms | 150 ms | 3 missed frames (illustrative) | BCM marks mirror state unknown | BCM-side network DTC |
| Diagnostic request (LIN TP) | on demand | 1 s per frame/segment (illustrative) | Transport timeout | Reassembly buffer discarded; no service executed | No DTC |
| Local switch inputs | 10 ms poll | 50 ms stuck/implausible (illustrative) | Debounce + stuck check | Treat as no request; flag input fault | Latch/switch plausibility DTC candidate |
| Sensor inputs (Hall, current, position) | 1 ms to 10 ms | 100 ms no-edge / 5 ms stale (illustrative) | Per-sensor | Safe stop of affected drive, auto-up inhibit if anti-pinch chain affected | Hall/motor/position DTC candidate |

## 6. Scheduling, Timing and Memory

### 6.1 Task and interrupt model (illustrative, AUTOSAR OS)

| Task / ISR | Period / trigger | Priority | WCET budget | Content |
|---|---|---|---|---|
| `MotorCtrl_1ms` | 1 ms | Application high | 250 us | Window anti-pinch loop: current sample, Hall speed/ripple metric, PWM update, lock/mirror drive timers, motor thermal accumulator |
| `HallCapture_ISR` | Each Hall edge | Interrupt high | 5 us | Timestamp capture, edge counters, glitch filter |
| `Adc_ISR` / DMA | 1 ms timer trigger | Interrupt medium | 10 us | Copy ADC results (current, supply, position) to lock-free buffers |
| `App_10ms` | 10 ms | Application medium | 300 us | Latch debounce/classification, door state machine, local switch handling, command arbitration |
| `Com_20ms` | 20 ms | Application medium | 300 us | Body LIN PDU pack/unpack, E2E compute/check, timeout supervision, status publication triggers |
| `Status_50ms` | 50 ms | Application low | 150 us | Mirror status, supply/thermal supervision, NVM write scheduling requests |
| `Diag_100ms` | 100 ms + event | Background | 300 us | DTC processing, routine supervision, NvM jobs, UDS deferred work |
| `Startup` | Once after reset | Startup | 20 ms total (illustrative) | Self-test, NvM read, state reconstruction before first status frames |

- **CPU load:** sum of typical WCET budgets is below 20 to 25 percent of an 80 MHz Cortex-M4F-class core with margin for interrupts and BSW (illustrative; confirm with timing analysis and WCET measurement).
- **Interrupt latency:** Hall capture and motor current sampling have bounded latency; the 1 ms motor task is never blocked by LIN, NvM or diagnostic work. NvM jobs run asynchronously in the background and are polled.
- **Data consistency:** ISR-to-task data (Hall counters, ADC values) are single-writer with sequence counters or lock-free double buffers; no dynamic memory allocation; MISRA C:2012/C:2025 coding rules recommended (engineering assumption aligned with `specs/003-anti-pinch-window` REQ-CN-003).

### 6.2 Memory budget (illustrative)

| Resource | Allocation | Notes |
|---|---|---|
| Flash | 1 MB class MCU: about 400 to 600 KB for application + Classic AUTOSAR BSW + bootloader | Variant `DDM-DR`; reduced flash on rear variants (512 KB class) |
| RAM | 128 KB class: about 40 to 60 KB stack + data + BSW buffers; 1 ms task stack 512 bytes, 10 ms task 1 KB, Com 1 KB, Diag 2 KB (illustrative) | MPU-aligned partitions for ASIL B / ASIL A / QM |
| NVM (emulated EEPROM or data flash) | 16 KB class: DTC memory + snapshots (about 1 KB), configuration/coding (about 1 KB), learned window/mirror positions (about 0.5 KB), reset reasons/counters (about 0.5 KB), spare + wear-levelling headroom | CRC-protected, double-buffered blocks; end-of-line coding stored separately |
| ADC / PWM / timers | ADC channels: window current, lock current, mirror current (x2), heater current, supply voltage, board thermistor, mirror position (x2), spare (about 10 channels); PWM: window H-bridge 2, mirror axes 3, heater 1, lock 1 to 3; input capture: Hall 2 to 4; diagnostic LIN uses UART/LIN peripheral | Pin budget in [working-concept.md](working-concept.md) section 4 |

## 7. Startup and Shutdown Sequence

```mermaid
sequenceDiagram
    participant SRC as Wake source
    participant SBC as SBC and supply
    participant BSW as BSW startup and NvM
    participant APP as Application SWCs
    participant LIN as Body LIN
    participant PLIN as Private LIN

    SRC->>SBC: body LIN wake pulse or latch/handle wake edge
    SBC->>BSW: release reset when supply valid
    BSW->>BSW: clock init, RAM and ROM CRC self-test, watchdog start, NvM read
    BSW->>APP: initialize SWCs and RTE
    APP->>APP: reconstruct lock, window position, mirror fold state from NVM and debounced switches
    APP->>PLIN: start private LIN schedule and poll nodes
    APP->>LIN: first DDM_DoorStatus, DDM_WinStatus, DDM_MirStatus frames within 100 ms
    Note over APP,LIN: Commands accepted only after state reconstruction and E2E valid
    LIN->>APP: Go-to-Sleep frame 0x3C data 00 FF or bus idle
    APP->>APP: stop drives, complete NVM writes, publish last status
    APP->>PLIN: private LIN go-to-sleep, stop private schedule
    APP->>SBC: request low-power mode
    SBC->>SBC: enter sleep after bus idle, quiescent current target 150 uA
```

**Startup (illustrative timing):**

| Step | Budget | Notes |
|---|---|---|
| Wake event to SBC reset release | 5 ms | LIN wake pulse 250 us to 5 ms per LIN 2.2A; latch wake glitch filter 10 ms |
| Reset release to BSW/application initialized | 20 ms | Clock, self-test, NvM read, RTE start |
| State reconstruction and switch qualification | 30 ms | Debounced latch state, window/mirror position from NVM with CRC check |
| First E2E status frames on body LIN | 100 ms from wake | Within the first body LIN schedule periods |
| Commands accepted | After state reconstruction + E2E valid | Contradictory commands refused until requalified |

**Shutdown (illustrative timing and rules):**

| Step | Budget | Notes |
|---|---|---|
| Detect Go-to-Sleep (`0x3C`, `00 FF ...`) or bus idle ~4 s | per LIN schedule | LIN 2.2A rule: prepared to sleep after about 4 s, must sleep no later than 10 s after bus idle |
| Stop all drives safely | 50 ms | Window/lock/mirror H-bridges off, heater off |
| Flush NVM writes | 50 ms | DTC, learned position, fold state, reset reason committed with CRC |
| Stop private LIN schedule and request SBC sleep | 20 ms | Private nodes receive their own go-to-sleep |
| SBC sleep entry and quiescent current | 100 ms after request | 150 uA target at 13.5 V, 23 degC (illustrative) |

- **Reset sources:** power-on/brown-out reset, watchdog reset, `0x11` diagnostic reset and debug reset. The reset reason is stored in NVM (`REQ-DDM-DIAG-019`); after any reset all outputs are hardware-off, the self-test runs and the state is reconstructed before commands are accepted.
- **Low-voltage behaviour:** below 9 V or above 16 V (illustrative) no new drives start, active drives stop safely and the actuators inhibit until the supply is valid for 200 ms (illustrative); the state is retained if the stop was controlled with valid sensor feedback (`REQ-DDM-LOCK-016`, `REQ-DDM-WIN-015`, `REQ-DDM-MIR-013`).

## 8. Freedom from Interference, Safety and Security Architecture

| Partition / function | ASIL (illustrative, pending HARA) | Memory / timing protection | Safe state | Key requirements |
|---|---|---|---|---|
| Window anti-pinch detection and reversal (`SWC-DDM-WIN` 1 ms loop, Hall, current sensing) | ASIL B | Dedicated MPU region, timing protection, watchdog alive supervision, E2E-protected command input | Motor drive off, auto-up inhibited when position/sensing invalid | `REQ-DDM-WIN-004` to `REQ-DDM-WIN-009`, `-018` to `-021`, `REQ-BODY-SYS-021`, `-026`, `-027` |
| Latch state, ajar reporting and lock command validation (`SWC-DDM-LOCK` state machine) | ASIL A | Separate MPU region and timing budget; safety inputs not writable by QM tasks | Last confirmed lock/latch state held; deadlock refused on ajar/moving; mechanical release free | `REQ-DDM-LOCK-001` to `REQ-DDM-LOCK-004`, `REQ-BODY-SYS-026` |
| QM functions (comfort auto-down, mirror adjust/fold/heater, child-lock gate, diagnostics) | QM | MPU-isolated from safety partitions; a QM failure must not corrupt safety data or starve the 1 ms task | Outputs off on reset; auto-up unaffected by QM faults | `REQ-BODY-SYS-026` |
| Supervision (SBC watchdog, WdgM, RAM/ROM/CRC, supply monitor) | Supports ASIL B | Hardware watchdog, clock/voltage monitors, program-flow supervision | Reset with all outputs off | `REQ-DDM-DIAG-020`, `REQ-BODY-SYS-018` |

- **Safety architecture:** the ASIL B (illustrative) anti-pinch path is self-contained in the DDM: local Hall/current sensing, local reversal logic, local H-bridge shutoff. LIN commands only request motion and are E2E-protected; the safety case does not rely on LIN for obstacle reaction. ASIL decomposition or freedom from interference from QM software follows ISO 26262-6 and ISO 26262-9 (`REQ-BODY-SYS-025`, `REQ-BODY-SYS-026`).
- **Security architecture:** no external network port on the DDM; the trust boundary is the BCM LIN master/gateway. Secure boot and debug lock protect the firmware (`REQ-BODY-SYS-018`); diagnostic services are session/security gated with persistent lockout (`REQ-DDM-DIAG-009`, `-010`); software update is orchestrated by the BCM/gateway (UN R156). Threat analysis follows ISO/SAE 21434 and UN R155 (`REQ-BODY-SYS-016`).

## 9. Traceability Summary

| Architectural element | SWCs / components | Body requirements | Body scenarios |
|---|---|---|---|
| Body LIN slave communication, E2E, timeouts | Com, LinIf, E2E, `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR` | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-WIN-001`, `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` |
| Latch/lock/child-lock/walk-away lock execution | `SWC-DDM-LOCK` | `REQ-BODY-DOOR-001`, `-002`, `-003`, `-007`, `-008`, `-009`, `-010`, `-011` to `-030` (especially `-014`) | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| Window control and anti-pinch | `SWC-DDM-WIN` | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` |
| Mirror control | `SWC-DDM-MIR` | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` |
| UDS server, DTCs, EOL routines | `SWC-DDM-DIAG`, DCM, DEM, NvM | `REQ-BODY-SYS-012` to `REQ-BODY-SYS-016`, `-029` | `SCN-BODY-SYS-012` to `SCN-BODY-SYS-016`, `-029` |
| Power modes, startup/shutdown, NVM | EcuM, SBC, NvM, all SWCs | `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-007` | `SCN-BODY-SYS-002`, `-003`, `-005`, `-006`, `-007` |
| Internal architecture verification | Integration tests | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | `SCN-BODY-SYS-026`, `SCN-BODY-SYS-027` |

Full requirement-to-scenario-to-test mapping: [requirements-trace.md](requirements-trace.md). Budgets and calculations: [working-concept.md](working-concept.md).

## 10. References

- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - frame structure, schedule tables, checksum, diagnostic frames, go-to-sleep and wake-up (normative specification); accessed 2026-12-25.
- [LIN-CIA standards](https://www.lin-cia.org/standards) and [Microchip LIN overview](https://developerhelp.microchip.com/xwiki/bin/view/applications/lin/overview/) - LIN 2.2A and ISO 17987 context; accessed 2026-12-25.
- [Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - Go-to-Sleep frame, 4 s/10 s sleep timing, 250 us to 5 ms wake pulse; accessed 2026-12-25.
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - Classic AUTOSAR architecture, RTE, Com, LinIf, NvM, DCM, DEM, WdgM; accessed 2026-12-25.
- [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - E2E profiles, CRC, alive counter, Data ID and state machine; accessed 2026-12-25.
- [AUTOSAR SWS Diagnostic Communication Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) and [Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - DCM/DEM behaviour; accessed 2026-12-25.
- [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) - UDS application layer and UDSonLIN; accessed 2026-12-25.
- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf), [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) - functional safety, cybersecurity and software-update context; accessed 2026-12-25.
- Repository pages: [ECU-BODY-DDM README](README.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md), [uds-services.md](../../book/03-platform/diagnostics/uds-services.md), [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md), [gateways-and-networks.md](../../book/01-vehicle-ee-architecture/gateways-and-networks.md), [window-control.md](../../book/02-domains/body/03-functions/window-control.md), [mirror-control.md](../../book/02-domains/body/03-functions/mirror-control.md), [body interfaces README](../../book/02-domains/body/06-interfaces/README.md), [body diagnostics README](../../book/02-domains/body/07-diagnostics/README.md), [specs/001-walk-away-locking/v-model/requirements.md](../../specs/001-walk-away-locking/v-model/requirements.md), [specs/003-anti-pinch-window/v-model/requirements.md](../../specs/003-anti-pinch-window/v-model/requirements.md); accessed 2026-12-25.
