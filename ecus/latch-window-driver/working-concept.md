# ECU-BODY-LWD: Working Concept - Latch State, Travel Learning, Anti-Pinch and Sleep/Wake

**ECU:** [ECU-BODY-LWD](README.md) | **Status:** Draft (2026-12-26) | **Architecture:** [architecture.md](architecture.md)
**Canonical anchors:** `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-020`, `-021`, `-027`, `PP-BODY-001`, `PP-BODY-003`

## 1. Purpose and Assumptions

This page describes the measurable engineering concept of `ECU-BODY-LWD`: how latch states are qualified, how window travel is learned, how anti-pinch current/ripple and Hall-speed evidence are combined, and how sleep and wake are controlled without battery drain or surprise actuation. The 100 N closing-force limit, the 4 mm to 200 mm protection zone and the 125 mm (FMVSS No. 118 S5.2) or 50 mm (UN R21 5.8.3.1.2) reopening distances are normative (Ref 1, Ref 2). LIN sleep/wake timings and UDS defaults are from the cited specifications (Ref 6, Ref 7, Ref 9). All other numeric thresholds, debounce windows, budgets and currents are *(illustrative)* or *(assumption)* pending the OEM HARA, calibration and bench measurements.

## 2. Latch State Acquisition and Qualification

`SWC-LWD-LATCH` reads three independent contacts: primary latch (half/full mechanical engagement), secondary latch (full closure) and ajar/courtesy switch, plus the handle release switch. A transition is accepted only when the primary signal is stable for the qualification window and the secondary/ajar channels agree; otherwise a plausibility fault timer runs and fails safe to `DoorAjar = true`. This dual-channel architecture is the direct countermeasure to `PP-BODY-001` ([PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md)), where a single noisy latch wake pin produces periodic parked wake bursts.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> AJAR_UNKNOWN: self test passed
    INIT --> LATCH_FAULT: switch plausibility failed
    AJAR_UNKNOWN --> OPEN: primary open and secondary open
    AJAR_UNKNOWN --> HALF_LATCH: primary half and secondary open
    AJAR_UNKNOWN --> FULL_LATCH: primary full and secondary full
    OPEN --> HALF_LATCH: qualified primary half
    HALF_LATCH --> FULL_LATCH: cinch complete and full agreement
    FULL_LATCH --> CINCHING: soft close request
    CINCHING --> FULL_LATCH: cinch complete and current signature
    CINCHING --> CINCH_REVERSE: cinch obstacle detected
    CINCH_REVERSE --> HALF_LATCH: reversal complete
    FULL_LATCH --> OPEN: qualified release and ajar
    OPEN --> LATCH_FAULT: contradiction timer expired
    FULL_LATCH --> LATCH_FAULT: contradiction timer expired
    LATCH_FAULT --> AJAR_UNKNOWN: repair and power cycle
```

| Latch state | Primary contact | Secondary contact | Ajar switch | Walk-away lock decision (`REQ-BODY-DOOR-014`) |
|---|---|---|---|---|
| `FULL_LATCH` | Full | Closed | Closed | Local veto clear; allow lock actuation and confirmation |
| `HALF_LATCH` | Half | Open | Open or closed | Veto with `VETO_AJAR`; request cinch if enabled |
| `OPEN` | Open | Open | Open | Veto with `VETO_AJAR`; no lock drive |
| `LATCH_FAULT` | Implausible or bouncing | Contradictory | Any | Fail-safe `DoorAjar = true`; veto with `VETO_AJAR`; report `LatchPlausFault` |

**Wake qualification (mitigates `PP-BODY-001`).** The hardware glitch filter removes sub-millisecond noise; software requires a stable latch transition of 80 ms *(illustrative, following `PP-BODY-001`)* and agreement with the secondary channel before requesting network wake. An unconfirmed local event increments a persisted diagnostic counter but does not start communication. A pulled handle while `FULL_LATCH` produces `VETO_HANDLE` for walk-away locking. Cinch drive is bounded to 1.5 s *(illustrative)* and reverses on a current-rise/stall signature when a finger is detected at the latch striker.

## 3. Window Travel Learning and Normalization

One-touch auto-up and global close are allowed only when window travel is normalized (`PosValid = true`). Hall A/B edges (or single-channel pulses in cost-reduced variants) are counted from a defined reference; upper and lower soft stops are learned by a low-torque drive to each end stop with stall-current detection and stored in CRC-protected double-buffered NVM. Battery disconnect, NVM CRC failure, Hall fault or a detected missed edge invalidates `PosValid`, inhibits auto-up/global close and requires a UDS `0x31` normalization routine or a guided learn sequence.

```mermaid
flowchart TD
    REQ["Travel learn request or power-cycle check"]
    NVM["Read double-buffered NVM stops and CRC"]
    VALID{"CRC valid and stops in range"}
    SELF["Hall and current sensing self test"]
    SENSE_OK{"Sensing healthy"}
    UP["Low-torque drive to upper soft stop"]
    UP_OK{"Upper stall signature within timeout"}
    DOWN["Low-torque drive to lower soft stop"]
    DOWN_OK{"Lower stall signature within timeout"}
    STORE["Store stops with CRC and set PosValid true"]
    INHIBIT["Set PosValid false and inhibit auto-up and global close"]
    DTC["Report normalization-required DTC"]

    REQ --> NVM
    NVM --> VALID
    VALID -->|yes| SELF
    VALID -->|no| INHIBIT
    SELF --> SENSE_OK
    SENSE_OK -->|yes| UP
    SENSE_OK -->|no| INHIBIT
    UP --> UP_OK
    UP_OK -->|yes| DOWN
    UP_OK -->|no| INHIBIT
    DOWN --> DOWN_OK
    DOWN_OK -->|yes| STORE
    DOWN_OK -->|no| INHIBIT
    INHIBIT --> DTC
```

Travel resolution is one Hall count per edge *(illustrative)*; position compensation for voltage and temperature is applied inside calibrated limits so that a learned top stop does not drift into the 4 mm exemption band of FMVSS 118 S4(f) (Ref 1).

## 4. Anti-Pinch Current/Ripple and Hall-Speed Detection

The 1 ms window loop samples motor current and Hall edge periods. Motor-current ripple counting and characterisation is an established anti-pinch sensing technique (Ref 3): as a regulator stalls against an obstacle, current rises and the commutation ripple/speed pattern changes. `SWC-LWD-WIN` computes a ripple energy metric and a Hall-derived speed estimate, then compares them against a threshold calibrated for window position, supply voltage and estimated temperature. Cold seal stiffness and low supply voltage increase normal closing load; without compensation these conditions cause false reversal (`PP-BODY-003`, [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md)). Threshold adaptation is bounded so that the normative 100 N limit is never exceeded.

```mermaid
flowchart TD
    CMD["Valid closing request with PosValid true"]
    ARM["Arm anti-pinch and start 1 ms loop"]
    SENSE["Sample current ADC and Hall edge period"]
    PLAUS{"Current and Hall plausibility OK"}
    ZONE{"Opening in 4 to 200 mm protection zone"}
    RIPPLE{"Ripple energy and speed drop exceed calibrated limit"}
    STOP["Switch H-bridge off and latch reverse command"]
    REV["Reverse drive until release distance reached"]
    REPORT["Report AntiPinchEvent and freeze frame"]
    CONT["Continue closing toward learned top stop"]
    SAFE["Safe stop, inhibit auto-up, report Dem event"]

    CMD --> ARM
    ARM --> SENSE
    SENSE --> PLAUS
    PLAUS -->|no| SAFE
    PLAUS -->|yes| ZONE
    ZONE -->|no| CONT
    ZONE -->|yes| RIPPLE
    RIPPLE -->|no| CONT
    RIPPLE -->|yes| STOP
    STOP --> REV
    REV --> REPORT
    CONT --> SENSE
```

**Regulatory note (FMVSS No. 118 versus UNECE R21).** Both regimes require stop and reversal before the squeezing force reaches 100 N in the 4 mm to 200 mm zone, but the reopening obligation differs: FMVSS 118 S5.2 requires opening to at least the position at closing initiation, or at least 125 mm more open than at the reversal position, while UN R21 5.8.3.1.2 requires at least 50 mm more open. The implementation targets the more stringent applicable requirement for the vehicle market; inside the last 4 mm no reversal is required (FMVSS 118 S4(f), UN R21 5.8.2.6). Detection-to-reversal command within 100 ms and release travel started within 300 ms *(illustrative, aligned with `REQ-BODY-WIN-002`)* are design targets; the regulations bound force and travel, not detection time.

**Thermal and stall protection.** An I2t model estimated from motor current and run time derates PWM duty cycle before the driver thermal shutoff *(vendor example: 150 deg C junction with 7 to 15 deg C hysteresis, Ref 5)* and inhibits auto-up until cool-down *(30 s illustrative)*. Stall detection uses a current threshold over a qualification window *(20 ms illustrative)* and cuts the H-bridge within 100 ms *(illustrative, `REQ-BODY-WIN-007`)*.

## 5. Power Modes, Sleep/Wake and Quiescent Budget

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> QUALIFY: bus wake or qualified local wake
    SLEEP --> SLEEP: unqualified latch glitch
    QUALIFY --> RUN: wake reason accepted
    QUALIFY --> SLEEP: wake rejected
    RUN --> ACTIVE_MOTION: valid move command
    ACTIVE_MOTION --> RUN: stop or end stop reached
    ACTIVE_MOTION --> SAFE_STOP: pinch, stall or Hall fault
    RUN --> SAFE_STOP: supply below validity threshold
    SAFE_STOP --> RUN: healed and fresh command
    RUN --> SLEEP_PREP: idle timer and no active motion
    SLEEP_PREP --> SLEEP: drives off and NVM flushed
```

| Power mode | H-bridge state | Communication | Typical current *(illustrative)* |
|---|---|---|---|
| `SLEEP` | Both bridges OFF, hardware pull-downs active | LIN sleep after about 4 s idle and no later than 10 s (Ref 6, Ref 7); CAN NM bus-sleep in `LWD-CAN` (Ref 13) | 120 uA at 13.5 V and 23 degC *(assumption)* |
| `QUALIFY` | OFF | Silent until wake reason validated | 2 mA *(illustrative)* |
| `RUN` | OFF, PWM ready | Cyclic status and E2E supervision active | 25 mA logic only *(illustrative)* |
| `ACTIVE_MOTION` | One bridge active at a time | Status at 20 ms cycle | Supply dependent, up to 20 A window peak *(illustrative)* |
| `SAFE_STOP` | Both bridges OFF | Fault status and Dem event reported | 25 mA *(illustrative)* |
| `SLEEP_PREP` | Both bridges OFF | NVM flush then sleep request | 30 mA transient *(illustrative)* |

Sleep entry requires all drives off, no active learning or cinch, and flushed NVM. After wake, no motor moves until a new E2E-valid command and all local preconditions hold; auto-up additionally requires `PosValid = true`. `PP-BODY-006` ([PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md)) is addressed by guaranteeing LIN dominant timeout in the transceiver and issuing Go-to-Sleep handling before SBC low-power entry.

## 6. Timing and Calibration Budgets

| Budget item | Value | Basis / status |
|---|---|---|
| Latch sample period / stability qualification | 10 ms / 80 ms | *(illustrative)*, qualification follows `PP-BODY-001` |
| Hall no-edge or sensing fault stop | <= 100 ms | *(illustrative)*, aligned with `REQ-BODY-WIN-007` |
| Window pinch detection to reverse command | <= 100 ms (50 ms design target) | *(illustrative)*, aligned with `REQ-BODY-WIN-002` |
| Reopening distance | >= 125 mm (FMVSS 118 S5.2) or >= 50 mm (UN R21 5.8.3.1.2) | Normative (Ref 1, Ref 2) |
| Maximum closing squeezing force | < 100 N in 4 mm to 200 mm opening | Normative (Ref 1, Ref 2) |
| Window command supervision timeout | 300 ms | *(illustrative)*, aligned with `REQ-BODY-WIN-009` |
| Latch command supervision timeout | 100 ms | *(illustrative)* |
| Supply validity range / low-voltage auto-up inhibit | 9 V to 16 V / below 9 V | *(illustrative)*, `REQ-BODY-WIN-010` |
| UDS default timing P2 / P2* / S3 | 50 ms / 5000 ms / 5000 ms | Normative ISO 14229-1 defaults (Ref 9) |

## 7. Degradation and Fault Handling

| Fault | Local reaction | Diagnostic output |
|---|---|---|
| Latch switch contradiction or bounce storm | Fail-safe `DoorAjar = true`, veto walk-away lock, suppress network wake | `LatchPlausFault` DTC, wake-reason counter |
| Cinch motor stall or overcurrent | H-bridge OFF within qualification window, no retry beyond capped count | `LatchMotorStall` / `LatchOvercurrent` DTC with snapshot |
| Hall stuck, missing edges or speed/current contradiction | Stop affected motor, clear `PosValid`, inhibit auto-up and global close | `HallFault` and normalization-required DTC |
| Window motor open load, short or overcurrent | Latch H-bridge OFF, no further drive attempt | `WinMotorCircuit` DTC with current and voltage snapshot |
| Anti-pinch sensing degraded | No powered closing without supervision; local manual motion only where still protected | `AntiPinchDegraded` DTC, `AntiPinchEvent` record |
| Supply below validity threshold | Park motor OFF, inhibit auto-up and global close, require new request on recovery | `SupplyOutOfRange` DTC |
| Commander LIN/CAN loss | Abort auto-up/global close and cinch, local manual window with local anti-pinch retained | `U0140`-class lost-communication DTC *(illustrative)* |

## 8. Traceability of Budgets to Requirements

| Budget / mechanism | `REQ-LWD-*` allocation | Canonical trace |
|---|---|---|
| Latch qualification and wake validation | `REQ-LWD-LATCH-001`..`004`, `REQ-LWD-DIAG-011`..`013` | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-003`, `PP-BODY-001` |
| Cinch bounded drive and obstacle reversal | `REQ-LWD-LATCH-005`..`010` | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-027` |
| Travel learning and `PosValid` gate | `REQ-LWD-WIN-004`..`006`, `REQ-LWD-WIN-015` | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-010` |
| Anti-pinch ripple/Hall detection and reversal | `REQ-LWD-WIN-007`..`010` | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `PP-BODY-003` |
| Thermal, stall, low-voltage and fault reaction | `REQ-LWD-WIN-011`..`014`, `REQ-LWD-DIAG-001`..`005` | `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010` |
| Sleep/wake and quiescent current | `REQ-LWD-DIAG-011`..`014` | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005` |

## 9. Assumptions and Open Items

All numeric values not marked as normative are *(illustrative)* or *(assumption)*: MCU and ADC performance, latch qualification window, current and ripple thresholds, thermal I2t constants, motor peak current, fuse rating, sleep current, frame IDs and DTC numbers. Confirm the OEM HARA ASIL allocation, the applicable FMVSS 118 / UN R21 market regime, the final bus hierarchy (LIN under BCM, LIN under `ECU-BODY-DDM`, or CAN FD node), and the dual-channel latch qualification rule against [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md) and [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md).

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| 100 N maximum squeezing force, 4 mm to 200 mm zone, FMVSS 118 S5.2 125 mm and UN R21 5.8.3.1.2 50 mm reopening | Ref 1 (49 CFR 571.118), Ref 2 (UNECE R21) | Normative standard |
| Motor-current ripple plus Hall speed is used for obstacle detection; cold seal and low voltage require compensation | Ref 3 (Microchip anti-pinch note), [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | Vendor note plus repository pattern; thresholds *(illustrative)* |
| Single-channel latch bounce causes repeated parked wake-ups; dual-channel qualification and wake validation prevent network wake | [PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), Ref 12 (AUTOSAR EcuM) | Repository problem pattern plus AUTOSAR standard; 80 ms window *(illustrative)* |
| H-bridge thermal shutdown example 150 deg C junction with 7 to 15 deg C hysteresis | Ref 5 (ST AN4892) | Vendor example; ECU calibration *(illustrative)* |
| LIN sleep after about 4 s idle and no later than 10 s; Go-to-Sleep frame `0x3C`; wake pulse 250 us to 5 ms | Ref 6 (LIN 2.2A), Ref 7 (LIN sleep and wake-up) | Normative / vendor documentation |
| UDS P2Server_max 50 ms, P2*Server_max 5000 ms, S3Server 5000 ms | Ref 9 (ISO 14229-1) | Normative standard |

## References

1. [49 CFR 571.118 - FMVSS No. 118 Power-operated window systems](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25
2. [UN Regulation No. 21 - Safety glazing and window systems](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - accessed 2026-12-25
3. [Microchip - Power window anti-pinch using motor current ripple](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - accessed 2026-12-25
4. [ST - Complete car door module application note AN2334](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) - accessed 2026-12-25
5. [ST - H-bridge hardware design guide AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - accessed 2026-12-25
6. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25
7. [Twincomm - LIN sleep mode and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - accessed 2026-12-25
8. [ISO 14229-7:2022 - UDS on LIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25
9. [ISO 14229-1:2026 - UDS unified diagnostic services](https://www.iso.org/standard/87962.html) - accessed 2026-12-25
10. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25
11. [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25
12. [AUTOSAR SWS ECU State Manager (fixed state machine)](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - accessed 2026-12-25
13. [AUTOSAR SWS CAN Network Management R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) - accessed 2026-12-25
14. [ISO 26262:2018 - Road vehicles functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
