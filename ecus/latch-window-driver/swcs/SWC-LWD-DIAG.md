# SWC-LWD-DIAG: Motor Faults, DTC/UDS and Quiescent Current Supervision

**ECU:** [ECU-BODY-LWD](../README.md) | **Identifier prefix:** `SWC-LWD-DIAG` | **Status:** Draft (2026-12-26)
**Architecture:** [architecture.md](../architecture.md) | **Working concept:** [working-concept.md](../working-concept.md) | **Traceability:** [requirements-trace.md](../requirements-trace.md)

## 1. Purpose and Responsibilities

`SWC-LWD-DIAG` runs on `ECU-BODY-LWD` and owns fault detection and collection for both motors, DTC memory and the UDS diagnostic server, production end-of-line (EOL) routines, and supervision of power-mode transitions, quiescent current and wake reasons. It receives `FaultEvent` records from [SWC-LWD-LATCH](SWC-LWD-LATCH.md) and [SWC-LWD-WIN](SWC-LWD-WIN.md), debounces them before confirming Dem events, stores status bits, occurrence counters and freeze frames in CRC-protected double-buffered NVM, and exposes UDS services over LIN (`0x3C`/`0x3D`) or CAN FD. It is QM with strict freedom-from-interference (FFI) isolation from the ASIL B 1 ms anti-pinch loop and the ASIL A latch veto; diagnostic activity shall never delay safety-relevant control (Ref 5).

Quiescent current and wake-reason supervision directly support [`PP-BODY-001`](../../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) and [`PP-BODY-006`](../../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md): an unconfirmed latch glitch must not wake the network, the LIN transceiver must not hold the bus dominant, and sleep entry must occur only after drives are OFF and NVM is flushed.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface ID | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|---|
| P-FaultEvent | `IF-LWD-DIAG-002` | `FaultEvent` - latch plausibility, latch/window stall, overcurrent, open load, short, Hall fault, anti-pinch event, freeze-frame snapshot | [SWC-LWD-LATCH](SWC-LWD-LATCH.md), [SWC-LWD-WIN](SWC-LWD-WIN.md) | Event | 100 ms debounce *(illustrative)* before confirmed DTC |
| P-RoutineStatus | `IF-LWD-DIAG-004` | `RoutineStatus` - learn and actuator-test result data | [SWC-LWD-LATCH](SWC-LWD-LATCH.md), [SWC-LWD-WIN](SWC-LWD-WIN.md) | Event | Used by UDS `0x31` response |
| P-WakeInfo | `IF-LWD-DIAG-004` | `WakeReason`, `WakeReasonCounter`, `UnplannedWakeFlag` | [SWC-LWD-LATCH](SWC-LWD-LATCH.md), BSW EcuM | Event on wake | Field evidence for `PP-BODY-001` |
| P-UdsRequest | `IF-LWD-DIAG-005` | UDS request PDU (`0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E`) | Tester via BCM/gateway or CAN FD | Event | ISO 14229-1/-7 defaults (Ref 3, Ref 4) |
| P-SupplyTemp | `IF-LWD-DIAG-006` | `SupplyVoltage`, `BoardTemp` | SBC / ADC | 10 ms | Diagnostic validity and freeze-frame content |
| P-Mode | - | `PowerMode`, `SleepRequest`, `S3ServerExpired` | BSW EcuM / ComM | 10 ms / event | Sleep entry and session abort |

### Provided Ports (outputs)

| Port | Interface ID | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|---|
| P-DiagSession | `IF-LWD-DIAG-001` | `DiagSession`, `SecurityLevel`, `ActuatorOverrideAllowed` | [SWC-LWD-LATCH](SWC-LWD-LATCH.md), [SWC-LWD-WIN](SWC-LWD-WIN.md) | Event | Bounded override; automatic abort on session/S3 loss |
| P-RoutineRequest | `IF-LWD-DIAG-003` | `RoutineRequest` - normalization, cinch test, window actuator test, IO control | [SWC-LWD-LATCH](SWC-LWD-LATCH.md), [SWC-LWD-WIN](SWC-LWD-WIN.md) | Event | Preconditions enforced in receiving SWC |
| P-DemEvent | `IF-LWD-DIAG-015` | `Dem_SetEventStatus` / DTC status byte | AUTOSAR Dem / BSW | Event | 3-byte DTC plus status per ISO 14229-1 (Ref 3) |
| P-UdsResponse | `IF-LWD-DIAG-005` | UDS response PDU and NRC `0x78` flow control | Tester via gateway | Event | P2Server_max 50 ms, P2*Server_max 5000 ms, S3Server 5000 ms (Ref 3) |
| P-SleepControl | `IF-LWD-DIAG-013` | `SleepReady`, `GoToSleepRequest`, `DominantTimeoutCheck` | BSW EcuM / LIN or CAN NM | Event | Guards against bus-held-awake drain |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> DEFAULT_SESSION: NVM CRC and self test passed
    INIT --> SAFE_DIAG: NVM corrupt
    DEFAULT_SESSION --> EXTENDED_SESSION: diagnostic session 0x10 03
    DEFAULT_SESSION --> SLEEP_SUPERVISE: S3 expired and drives off
    EXTENDED_SESSION --> SECURED: SecurityAccess 0x27 passed
    EXTENDED_SESSION --> DEFAULT_SESSION: S3 expired or session reset
    SECURED --> ACTIVE_ROUTINE: routine 0x31 or IO control 0x2F
    SECURED --> EXTENDED_SESSION: security timeout
    ACTIVE_ROUTINE --> SECURED: routine complete or aborted
    ACTIVE_ROUTINE --> DEFAULT_SESSION: precondition violation
    DEFAULT_SESSION --> FAULT_COLLECT: fault event debounced
    EXTENDED_SESSION --> FAULT_COLLECT: fault event debounced
    FAULT_COLLECT --> DEFAULT_SESSION: status stored and Dem updated
    SLEEP_SUPERVISE --> DEFAULT_SESSION: wake accepted
    SAFE_DIAG --> DEFAULT_SESSION: NVM recovered
```

- **Fault collection:** incoming `FaultEvent` records are debounced for 100 ms *(illustrative)*; confirmed faults update DTC status bits, occurrence counters and freeze frames (supply voltage, drive state, motor current, Hall/position status, wake reason and frame age) in CRC-protected double-buffered NVM. Writes are asynchronous and wear-filtered so the 1 ms anti-pinch loop is never blocked. Confirmed DTCs heal after a configurable number of fault-free operation cycles *(illustrative)*.
- **Motor stall and overcurrent supervision:** latch stall is detected when cinch current exceeds the stall threshold for longer than the qualification window *(20 ms illustrative)* or the 1.5 s cinch bound expires; window stall and overcurrent/open-load/short-circuit faults are detected from the 1 ms current channel and H-bridge diagnosis. Both trigger immediate safe-state notification to the owning actuator SWC and a `FaultEvent` record.
- **UDS and security:** default session supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x3E`; `0x27`, `0x2E`, `0x2F` and `0x31` require extended session plus SecurityAccess with a persisted failed-attempt counter and lockout *(3 attempts, 10 s delay illustrative)*. No production default keys. Timing follows ISO 14229-1 defaults (Ref 3) and UDSonLIN NAD/`0x3C`/`0x3D` framing (Ref 4).
- **Quiescent current:** `SWC-LWD-DIAG` checks that both H-bridges are off, pending NVM writes are flushed, the LIN transceiver has no dominant timeout fault and the CAN NM channel is in bus-sleep before `SleepReady` is asserted; LIN slaves sleep after about 4 s bus idle and no later than 10 s (Ref 7, Ref 8). Unplanned wake counts are persisted for field diagnosis (`PP-BODY-001`).

## 4. Sequence Diagram

Motor overcurrent fault collection, UDS read and sleep supervision:

```mermaid
sequenceDiagram
    participant WIN as SWC-LWD-WIN
    participant DIAG as SWC-LWD-DIAG
    participant DEM as Dem and NVM
    participant TST as Diagnostic tester
    participant EcuM as EcuM and bus NM

    WIN->>DIAG: FaultEvent window overcurrent with current voltage position snapshot
    DIAG->>DIAG: debounce 100 ms illustrative
    DIAG->>DEM: Dem_SetEventStatus failed and store freeze frame
    TST->>DIAG: UDS 0x19 ReadDTCInformation
    DIAG-->>TST: DTC status occurrence counter and freeze frame
    TST->>DIAG: UDS 0x31 RoutineControl normalization with SecurityAccess
    DIAG->>WIN: RoutineRequest normalization if preconditions hold
    WIN-->>DIAG: RoutineStatus pass
    DIAG-->>TST: positive response
    EcuM->>DIAG: sleep request with S3 expired
    DIAG->>EcuM: SleepReady after drives off NVM flushed and bus sleep
```

## 5. Use Cases

### UC-LWD-DIAG-001: Motor stall and overcurrent fault recording

- **Actors:** Latch/window motor, actuator SWCs, `SWC-LWD-DIAG`, Dem/NVM.
- **Preconditions:** ECU in RUN, actuators available.
- **Main flow:** Actuator SWC reports stall or overcurrent; diagnostic SWC debounces, confirms DTC, stores freeze frame and reports Dem event.
- **Alternate / fault flow:** Repeated transient faults are wear-filtered; DTC heals after fault-free operation cycles.
- **Linked requirements:** `REQ-LWD-DIAG-001`, `-002`, `-003`, `-004`, `-009`, `-014`, `-015`.

### UC-LWD-DIAG-002: UDS session, security and normalization routine

- **Actors:** External tester via gateway, `SWC-LWD-DIAG`, `SWC-LWD-WIN`.
- **Preconditions:** Vehicle stationary, supply in valid range, extended session requested.
- **Main flow:** Tester authenticates with `0x27`, invokes `0x31` normalization, receives learned stop result; `0x19` reads DTCs and `0x14` clears after repair.
- **Alternate / fault flow:** Wrong key increments failed-attempt counter and triggers lockout; precondition violation aborts routine and restores normal supervision.
- **Linked requirements:** `REQ-LWD-DIAG-005`, `-006`, `-007`, `-008`, `-016`.

### UC-LWD-DIAG-003: Quiescent current and wake-reason supervision

- **Actors:** Parked vehicle, latch switch, `SWC-LWD-DIAG`, EcuM, LIN/CAN NM.
- **Preconditions:** Power mode SLEEP-PREP, no active motion.
- **Main flow:** Drives off, NVM flushed, bus sleep verified -> `SleepReady`; parked-current target 120 uA *(illustrative, assumption)* met.
- **Alternate / fault flow:** Unqualified latch bounce increments `WakeReasonCounter` without network wake; bus held dominant or repeated unplanned wakes set diagnostic evidence (`PP-BODY-001`, `PP-BODY-006`).
- **Linked requirements:** `REQ-LWD-DIAG-010`, `-011`, `-012`, `-013`.

## 6. Requirements

| ID | Requirement statement | ASIL / Priority | Source / canonical trace | Verification |
|---|---|---|---|---|
| `REQ-LWD-DIAG-001` | The SWC shall detect latch motor stall and overcurrent from current threshold qualification *(20 ms illustrative)* and bounded cinch timeout, and request immediate H-bridge OFF by `SWC-LWD-LATCH`. | QM / High | `REQ-BODY-SYS-013`, `REQ-BODY-DOOR-004` | Bench current injection |
| `REQ-LWD-DIAG-002` | The SWC shall collect window motor stall, open load, short to ground/battery and overcurrent events from the 1 ms current channel and H-bridge flags, with thermal derate evidence. | QM / High | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-006` | HIL harness fault injection |
| `REQ-LWD-DIAG-003` | The SWC shall debounce Hall/position faults, latch plausibility faults and commander communication loss for 100 ms *(illustrative)* before confirming DTCs. | QM / High | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020` | HIL sensor and bus loss |
| `REQ-LWD-DIAG-004` | The SWC shall store DTC status bytes, occurrence counters and freeze frames in CRC-protected double-buffered NVM, including supply voltage, drive state, current, Hall/position and frame age. | QM / High | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-013` | UDS `0x19`/`0x14` and power-loss test |
| `REQ-LWD-DIAG-005` | The SWC shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` over LIN or CAN FD with ISO 14229-1 default P2 = 50 ms, P2* = 5000 ms and S3 = 5000 ms. | QM / High | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-012`, `-015` | UDS conformance test |
| `REQ-LWD-DIAG-006` | The SWC shall require extended session and SecurityAccess `0x27` (or `0x29` where fitted) for `0x2E`, `0x2F` and `0x31`, with NVM-backed failed-attempt counter and lockout *(3 attempts, 10 s illustrative)*. | Security / High | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016` | Security negative test |
| `REQ-LWD-DIAG-007` | The SWC shall bound EOL and actuator-test routines with a maximum runtime and automatic abort on session loss, supply out of range, door open or safety-precondition violation. | QM / Medium | `REQ-BODY-SYS-015`, `REQ-BODY-SYS-029` | EOL routine HIL test |
| `REQ-LWD-DIAG-008` | The SWC shall coordinate UDS `0x31` normalization with `SWC-LWD-WIN` and report learned stops and pass/fail results. | QM / High | `REQ-BODY-WIN-008`, `REQ-BODY-WIN-010` | UDS routine and learn test |
| `REQ-LWD-DIAG-009` | The SWC shall protect NVM with CRC and double buffering so a power loss during a write leaves the previous valid block intact. | QM / High | `REQ-BODY-SYS-029`, `PP-BODY-003` | Power-cycle interruption test |
| `REQ-LWD-DIAG-010` | The SWC shall store a lost-communication DTC (`U0140`-class *(illustrative)*) when commander frames are absent longer than 100 ms for latch or 300 ms for window one-touch *(illustrative)*. | QM / High | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020` | Network-loss HIL |
| `REQ-LWD-DIAG-011` | The SWC shall supervise quiescent current by gating `SleepReady` on both bridges OFF, NVM flush complete and target 120 uA at 13.5 V and 23 degC *(illustrative, assumption)*. | QM / High | `REQ-BODY-SYS-002`, `-003`, `-005`, `PP-BODY-006` | Sleep-current measurement |
| `REQ-LWD-DIAG-012` | The SWC shall persist wake reasons and unplanned wake counters so repeated unqualified local wakes are detectable in service. | QM / High | `PP-BODY-001`, `REQ-BODY-SYS-003` | 24 h parked-current and wake-counter test |
| `REQ-LWD-DIAG-013` | The SWC shall supervise LIN Go-to-Sleep handling (`0x3C`, about 4 s idle, no later than 10 s, Ref 7, Ref 8), LIN dominant timeout and CAN NM bus-sleep transition in the `LWD-CAN` variant. | QM / High | `REQ-BODY-SYS-002`, `PP-BODY-006` | Bus-sleep trace |
| `REQ-LWD-DIAG-014` | The SWC shall heal confirmed DTCs after a configurable number of fault-free operation cycles *(illustrative)* while preserving occurrence counters. | QM / Medium | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-013` | Repair and heal cycle test |
| `REQ-LWD-DIAG-015` | The SWC shall report Dem event status for all confirmed and pending faults to the AUTOSAR Dem module. | QM / High | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-027` | Fault-injection / Dem trace |
| `REQ-LWD-DIAG-016` | The SWC shall execute in a QM partition with timing protection so that the 100 ms diagnostic task cannot delay the 1 ms anti-pinch loop or the ASIL A latch veto. | QM / High (FFI) | `REQ-BODY-SYS-026`, `REQ-BODY-WIN-002` | WCET / FFI timing analysis |

### 6.1 Scenario Records

#### SCN-LWD-DIAG-001 - Latch motor stall and overcurrent

- **Given:** ECU in RUN, latch cinch active, shunt channel healthy.
- **When:** Latch motor is mechanically stalled so current exceeds stall threshold for 20 ms *(illustrative)*, or a short circuit is injected.
- **Then:** `SWC-LWD-LATCH` cuts the H-bridge; diagnostic SWC stores `LatchMotorStall` or `LatchOvercurrent` with freeze frame and reports Dem event.
- **Fault Injection:** Blocked cinch striker, short to ground on latch output.
- **Recovery:** DTC clears after repair and successful cinch; occurrence counter retained.
- **Linked Requirements:** `REQ-LWD-DIAG-001`, `REQ-LWD-DIAG-004`, `REQ-LWD-DIAG-015`.

#### SCN-LWD-DIAG-002 - Window motor stall, open load and thermal evidence

- **Given:** ECU in RUN, window drive enabled, thermal model active.
- **When:** Window motor is stalled in repeated cycles, then harness is opened.
- **Then:** Stall and I2t limit produce thermal derate and drive disable; open load latches the H-bridge off and stores `WinMotorCircuit` DTC with current/voltage snapshot.
- **Fault Injection:** Mechanical stall, open harness, H-bridge thermal flag via HIL.
- **Recovery:** Cool-down and harness repair; clear DTC with UDS `0x14` and verify heal.
- **Linked Requirements:** `REQ-LWD-DIAG-002`, `REQ-LWD-DIAG-004`, `REQ-LWD-DIAG-014`.

#### SCN-LWD-DIAG-003 - Hall fault and commander loss DTC

- **Given:** Vehicle ON, window moving under one-touch, commander frames cyclic.
- **When:** Hall A is stuck low; separately LIN/CAN frames cease for > 300 ms *(illustrative)*.
- **Then:** Hall fault stops the motor and sets `HallFault`; communication loss sets `U0140`-class DTC while local manual window operation with local anti-pinch remains available.
- **Fault Injection:** Hall stuck low, bus open, corrupted checksum.
- **Recovery:** Restore bus and repair sensor; run normalization `0x31` after DTC clear.
- **Linked Requirements:** `REQ-LWD-DIAG-003`, `REQ-LWD-DIAG-010`, `REQ-LWD-DIAG-008`.

#### SCN-LWD-DIAG-004 - UDS read, clear and NVM power-loss integrity

- **Given:** Confirmed DTCs with freeze frames stored in double-buffered NVM.
- **When:** Tester reads with `0x19` and clears with `0x14`; separately power is removed during an NVM write.
- **Then:** DTC status and snapshots read correctly; after clear, status bits reset while occurrence counters are preserved; after power loss during write, the previous valid NVM block is intact and no false safety state results.
- **Fault Injection:** Power cut mid-NVM write, invalid DTC request length.
- **Recovery:** Rewrite on next valid cycle; negative response for malformed requests.
- **Linked Requirements:** `REQ-LWD-DIAG-004`, `REQ-LWD-DIAG-005`, `REQ-LWD-DIAG-009`, `REQ-LWD-DIAG-014`.

#### SCN-LWD-DIAG-005 - SecurityAccess, lockout and FFI timing

- **Given:** Default session active, diagnostic 100 ms task loaded with EOL activity.
- **When:** Tester requests `0x31` without security, then supplies three wrong keys, then runs a valid routine while 1 ms anti-pinch is active.
- **Then:** Without security NRC `0x33` is returned; three wrong keys trigger lockout *(10 s illustrative)*; valid routine runs without delaying the 1 ms anti-pinch loop beyond its WCET budget.
- **Fault Injection:** Wrong key, session timeout, CPU load stress on QM partition.
- **Recovery:** Lockout expiry or power cycle; routine abort on session loss.
- **Linked Requirements:** `REQ-LWD-DIAG-006`, `REQ-LWD-DIAG-007`, `REQ-LWD-DIAG-016`.

#### SCN-LWD-DIAG-006 - Sleep entry, wake counters and bus dominant timeout

- **Given:** Vehicle parked, no active motion, S3 expired, NVM flushed.
- **When:** HIL injects short latch bounce pulses, then requests sleep; separately LIN transceiver dominant timeout is forced.
- **Then:** Short bounces increment `WakeReasonCounter` without network wake; `SleepReady` is asserted only with drives off and bus asleep; dominant timeout suppresses sleep-ready and records diagnostic evidence (`PP-BODY-001`, `PP-BODY-006`).
- **Fault Injection:** 1-100 ms latch pulse trains, bus held dominant, repeated unplanned wakes.
- **Recovery:** Clear dominant fault and repair latch; sleep current returns to target 120 uA *(illustrative)*.
- **Linked Requirements:** `REQ-LWD-DIAG-011`, `REQ-LWD-DIAG-012`, `REQ-LWD-DIAG-013`.

## 7. Internal Data and Error Handling

Static structures hold `DtcRecord[N]` (3-byte DTC, status byte, occurrence counter, freeze-frame index), `FreeFramePool` (supply, current, position, Hall period, drive state, wake reason, frame age), `DiagSessionState`, `SecurityAttemptCounter`, `LockoutTimer`, `RoutineState`, `WakeReasonCounter` and `NvmActiveBank`. Return codes are `LWD_DIAG_E_OK`, `LWD_DIAG_E_BUSY`, `LWD_DIAG_E_SESSION`, `LWD_DIAG_E_SECURITY`, `LWD_DIAG_E_PRECOND`, `LWD_DIAG_E_NVM`, `LWD_DIAG_E_TIMEOUT`. Any NVM CRC failure falls back to the shadow bank and flags default-safe operation; routine abort always restores actuator SWC supervision.

## 8. Scheduling and Resource Notes

`Diag_Main100ms` performs DTC debounce, NVM write scheduling and wake/wake-reason accounting with a 300 us WCET budget *(illustrative)*; UDS transport segmentation runs in background with P2/P2*/S3 monitoring. Static RAM < 2 KB including freeze-frame pool *(illustrative)*; no dynamic allocation; QM MPU partition and timing protection isolate diagnostic work from ASIL B and ASIL A partitions (Ref 5).

## 9. Verification

Unit tests cover debounce, security lockout, NVM double-buffer fallback and Dem mapping; UDS conformance tests verify service responses and timing; HIL covers `SCN-LWD-DIAG-001`..`006`, 24 h parked-current and wake-counter traces, and FFI timing stress.

## 10. Traceability

`REQ-LWD-DIAG-001`..`016` trace to `REQ-BODY-WIN-006`..`009`, `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-012`..`-016`, `-020`, `-026`, `-027`, `-029`, `PP-BODY-001` and `PP-BODY-006`; see [requirements-trace.md](../requirements-trace.md) and [level-chain.md](../level-chain.md).

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| UDS services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` and default timings P2 50 ms, P2* 5000 ms, S3 5000 ms | Ref 3 (ISO 14229-1), Ref 4 (ISO 14229-7) | Normative standard; OEM overrides possible |
| UDSonLIN uses NAD and `0x3C`/`0x3D` master/slave frames | Ref 4 (ISO 14229-7) | Normative standard; NAD *(illustrative)* |
| AUTOSAR Dem stores DTC status and event data; EcuM validates wake sources | Ref 1 (AUTOSAR Dem), Ref 2 (AUTOSAR EcuM) | Standard |
| LIN sleep after about 4 s idle and no later than 10 s with Go-to-Sleep frame `0x3C` | Ref 7 (LIN 2.2A), Ref 8 (LIN sleep and wake-up) | Normative / vendor documentation |
| ISO 26262 FFI and QM isolation of diagnostic load from ASIL B control | Ref 5 (ISO 26262:2018) | Standard; ASIL allocation *(illustrative)* |
| Repeated latch wake and quiescent drain failure modes | [PP-BODY-001](../../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [PP-BODY-006](../../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) | Repository problem patterns; 120 uA target *(illustrative, assumption)* |

## References

1. [AUTOSAR SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25
2. [AUTOSAR SWS ECU State Manager (fixed state machine)](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - accessed 2026-12-25
3. [ISO 14229-1:2026 - UDS unified diagnostic services](https://www.iso.org/standard/87962.html) - accessed 2026-12-25
4. [ISO 14229-7:2022 - UDS on LIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25
5. [ISO 26262:2018 - Road vehicles functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
6. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25
7. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25
8. [Twincomm - LIN sleep mode and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - accessed 2026-12-25
9. [ST - H-bridge hardware design guide AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - accessed 2026-12-25
