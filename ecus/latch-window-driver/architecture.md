# ECU-BODY-LWD: Hardware, Communication and Software Architecture

**ECU:** [ECU-BODY-LWD](README.md) | **Status:** Draft (2026-12-26) | **Level-chain record:** [level-chain.md](level-chain.md)
**Canonical anchors:** `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `REQ-BODY-SYS-002`, `-003`, `-006`, `-013`, `-020`, `-021`, `-026`, `-027`

## 1. Architectural Overview and Hardware Block Diagram

`ECU-BODY-LWD` is a door-local dual-actuator driver built around a 32-bit automotive MCU, a system basis chip (SBC) with low-power wake and window watchdog, two current-monitored H-bridges and local sensing for one powered latch and one power window. The MCU executes three application SWCs over AUTOSAR Classic RTE/VFB: [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md), [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md) and [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md). The BCM (or `ECU-BODY-DDM` as an upper door node) owns command authority and authentication; `ECU-BODY-LWD` owns local sensing, safe-state enforcement, anti-pinch reversal and local latch veto.

```mermaid
flowchart LR
    KL30["KL30 supply and fuse"]
    SBC["SBC: wake logic, watchdog, LDO, undervoltage"]
    MCU["32-bit MCU<br/>ARM M0+ or M4F class"]
    LINPHY["LIN 2.2A transceiver"]
    CANPHY["CAN FD transceiver - LWD-CAN variant"]
    BUS["Body LIN 2.2A or CAN FD"]
    LHB["Latch motor H-bridge and shunt"]
    WHB["Window motor H-bridge and shunt"]
    LM["Powered latch cinch motor"]
    WM["Window lift motor"]
    LS["Latch primary, secondary and ajar switches"]
    HALL["Window Hall A/B or encoder"]
    SW["Local window and latch switches"]
    ADC["Deterministic ADC and ICU front-end"]

    KL30 --> SBC
    SBC --> MCU
    SBC --> LHB
    SBC --> WHB
    MCU --> LINPHY
    MCU --> CANPHY
    LINPHY --- BUS
    CANPHY --- BUS
    MCU -->|"PWM and direction"| LHB
    MCU -->|"20 kHz PWM illustrative"| WHB
    LHB --> LM
    WHB --> WM
    LS -->|"qualified wake and DIO"| MCU
    SW -->|"qualified wake and DIO"| MCU
    HALL -->|"edge capture"| ADC
    LHB -->|"latch current sense"| ADC
    WHB -->|"window current sense"| ADC
    SBC -->|"supply and board temperature"| ADC
    ADC --> MCU
    MCU -->|"wake request"| SBC
```

**Design boundaries.** Both H-bridges have hardware pull-downs that force all outputs OFF during reset, watchdog expiry or undervoltage; hardware overcurrent and thermal cutout operate independently of software (vendor H-bridge practice, Ref 5). Hall edges, current-sense ADC slots and latch switch sampling are reserved ahead of diagnostic conversions so diagnostic activity cannot delay the 1 ms anti-pinch loop (FFI allocation, `REQ-BODY-SYS-026`).

## 2. Power Stages and Motor Drive

| Power stage | Load | Drive concept | Sensing | Safe state and protection |
|---|---|---|---|---|
| Latch H-bridge | 12 V brushed DC cinch/release motor *(illustrative)* | Two half-bridges, direction and current-limited PWM *(illustrative)*; bounded cinch timeout 1.5 s *(illustrative)* | Shunt plus amplifier for stall, end-of-travel current signature and cinch obstacle detection | Both outputs OFF; latch state defaults to fail-safe `DoorAjar = true` on implausibility; hardware overcurrent cut and reset pull-downs |
| Window H-bridge | 12 V brushed DC window lift motor *(illustrative)* | Two half-bridges, 20 kHz PWM with 100 us dead time *(illustrative)*; soft start/stop ramp to limit mechanical shock | Shunt plus amplifier with 1 ms control loop and high sample rate for ripple energy; Hall A/B for position and speed | Both outputs OFF; auto-up and global close inhibited when `PosValid = false`, Hall/current fault active, supply below threshold or thermal limit reached |

The latch cinch path is distinct from the window anti-pinch path: a cinch obstacle triggers reversal and reporting of `CinchObstacle`, while the window anti-pinch path must satisfy the normative 100 N stop-and-reverse and reopening obligations of FMVSS No. 118 S5.1/S5.2 and UN R21 paragraph 5.8 (Ref 1, Ref 2). Neither path may be bypassed by a diagnostic or bus override while in normal operation.

## 3. Sensing: Latch Contacts, Hall and Encoders, Current and Supply

| Sensor channel | Interface ID | Sampling *(illustrative)* | Plausibility and fault reaction |
|---|---|---|---|
| Primary latch switch (half/full mechanical latch) | `IF-LWD-LATCH-001` | 10 ms poll, hardware glitch filter | Requires stability across qualification window; combined with secondary contact and ajar switch |
| Secondary latch and ajar/courtesy switch | `IF-LWD-LATCH-002` | 10 ms poll, wake-capable | Contradiction with primary for longer than fault timer sets fail-safe `DoorAjar = true` and `LatchPlausFault`; primary mitigation of `PP-BODY-001` |
| Handle release switch | `IF-LWD-LATCH-003` | 10 ms poll, wake-capable | Pulled handle vetoes walk-away locking (`REQ-BODY-DOOR-014`) |
| Window Hall A/B or single-channel encoder | `IF-LWD-WIN-003` | Edge capture interrupt, 1 us resolution *(illustrative)* | Missing edges for 100 ms *(illustrative)*, stuck level or speed/current contradiction sets `HallFault`, stops motor and clears `PosValid` |
| Latch and window motor current shunts | `IF-LWD-LATCH-004`, `IF-LWD-WIN-004` | 1 ms ADC slot, high-rate ripple sampling *(illustrative)* | Open load, short to ground/battery, overcurrent and stall detection; ripple metric feeds anti-pinch |
| Supply voltage and board thermistor | `IF-LWD-DIAG-006` | 10 ms ADC | Below 9 V *(illustrative)* inhibits auto-up/global close per `REQ-BODY-WIN-010`; thermal derate above calibrated limit |

Wake-capable latch and switch inputs are qualified before they are allowed to wake the network: a glitch shorter than the qualification window *(80 ms illustrative, following `PP-BODY-001`)* or contradicting the secondary channel must not produce a network wake or increment the unplanned-wake counter. This implements the EcuM wake-validation pattern (Ref 12) and directly addresses repeated-wake drain (`PP-BODY-001`).

## 4. Bus Architecture, PDU Design and Supervision

| Bus variant | Role | Bit rate and cycle *(illustrative)* | Frames / PDUs *(illustrative)* | E2E and timeout |
|---|---|---|---|---|
| Body LIN 2.2A (ISO 17987, Ref 6, Ref 21) | `ECU-BODY-LWD` responder; BCM or `ECU-BODY-DDM` commander | 19.2 kbit/s, 20 ms schedule tick | `0x40 LWD_LatchCmd`, `0x41 LWD_LatchStatus`, `0x42 LWD_WinCmd`, `0x43 LWD_WinStatus`, `0x3C`/`0x3D` UDSonLIN | AUTOSAR E2E Profile 1 CRC + alive counter + Data ID (Ref 11); 100 ms latch command timeout and 300 ms window one-touch/global-close timeout per `REQ-BODY-WIN-009` *(illustrative)* |
| CAN FD (variant `LWD-CAN`, ISO 11898-1/2) | Node on body/zone bus; BCM or `ECU-ZONE-ZCU` peer | 500 kbit/s arbitration, 2 Mbit/s data *(illustrative)* | `LWD_LatchCmdFD`, `LWD_LatchStatusFD`, `LWD_WinCmdFD`, `LWD_WinStatusFD`, NM PDU | E2E/SecOC where ASIL applies *(illustrative)*; CAN NM partial networking for parked sleep (Ref 13) |

**Command acceptance rules.** A command is accepted only if its E2E CRC, Data ID and alive counter are valid, the frame age is within supervision, and local preconditions (latch state, supply, thermal, child lock, sensing health) hold. On timeout, `ECU-BODY-LWD` aborts one-touch and remote closing, keeps local manual window operation with local anti-pinch active, stops active cinch, holds the last confirmed latch state and notifies [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) to store a communication-loss DTC. LIN provides no native authentication; replay and relay defence stays with the BCM access-and-security function.

## 5. SWC List and Responsibilities

| SWC | Primary responsibility | ASIL *(illustrative)* | Key requirement block |
|---|---|---|---|
| [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md) | Latch state qualification, soft-close cinch drive and obstacle reversal, local walk-away veto and confirmation | ASIL A (veto/latch plausibility), QM (cinch comfort) | `REQ-LWD-LATCH-001`..`016` |
| [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md) | Window command arbitration, manual and one-touch drive, travel learning, anti-pinch detection and reversal, thermal/stall inhibit | ASIL B (anti-pinch), QM (comfort) | `REQ-LWD-WIN-001`..`020` |
| [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) | Motor stall/overcurrent collection, DTC/free-frame memory, UDS server, EOL routines, quiescent current and wake-reason monitoring | QM (diagnostics, FFI-gated) | `REQ-LWD-DIAG-001`..`016` |

## 6. Interface Table

| Interface ID | Direction | Name / Content | Counterpart | Notes |
|---|---|---|---|---|
| `IF-LWD-LATCH-001` | In | `PrimaryLatch` switch state | Latch assembly | 10 ms poll; qualified debounce |
| `IF-LWD-LATCH-002` | In | `SecondaryLatch`, `AjarSwitch` | Latch assembly | Dual-channel plausibility against `PP-BODY-001` |
| `IF-LWD-LATCH-003` | In | `HandleRelease` | Door handle | Walk-away veto input |
| `IF-LWD-LATCH-004` | In | `LatchMotorCurrent` | Latch shunt | Stall, end-of-travel and obstacle signature |
| `IF-LWD-LATCH-005` | Out | `LatchMotorDrive` (`IN1`, `IN2`, `EN`) | Latch H-bridge | Safe default OFF; bounded drive timer |
| `IF-LWD-LATCH-006` | Out | `LatchStatus` PDU (`LatchState`, `AjarState`, `CinchState`, `VetoReason`, `LockResult`) | BCM / `ECU-BODY-DDM` | E2E-protected cyclic + event |
| `IF-LWD-WIN-001` | In | `WinCmd` PDU (`WinDir`, `AutoMode`, `GlobalClose`, `VentReq`) | BCM | 300 ms supervision; E2E-checked |
| `IF-LWD-WIN-002` | In | `LocalWinSwitch` (`Up`, `Down`, `Auto`) | Local switch panel | Child-lock gated; 20 ms debounce *(illustrative)* |
| `IF-LWD-WIN-003` | In | `HallA`, `HallB` / encoder pulses | Window motor | Position and speed; no-edge fault supervision |
| `IF-LWD-WIN-004` | In | `WinMotorCurrent` and ripple metric | Window shunt | 1 ms loop; anti-pinch and stall |
| `IF-LWD-WIN-005` | Out | `WinMotorDrive` H-bridge PWM | Window H-bridge | Safe default OFF; break-before-make dead time |
| `IF-LWD-WIN-006` | Out | `WinStatus` PDU (`PosCount`, `PosValid`, `Moving`, `AntiPinchEvent`, `ThermalDerate`, `WinFault`) | BCM | E2E-protected cyclic + event |
| `IF-LWD-WIN-007` | In | `ChildLockActive`, `ChildLockValid` | BCM / lockout switch | Blocks rear local switches; never disables anti-pinch |
| `IF-LWD-WIN-008` | In/Out | `DoorOpenState` from latch; `StopGlobalClose` to BCM | `SWC-LWD-LATCH`, BCM | Door open aborts global close |
| `IF-LWD-BUS-001` | In | `LWD_LatchCmd` PDU (`WalkAwayLockReq`, `CinchReq`, `UnlockReq`, counter, CRC) | BCM / `ECU-BODY-DDM` | E2E Profile 1; 100 ms command timeout *(illustrative)* |
| `IF-LWD-BUS-002` | In | `LWD_WinCmd` PDU (`WinDir`, `AutoMode`, `GlobalClose`, `VentReq`, counter, CRC) | BCM / `ECU-BODY-DDM` | E2E Profile 1; 300 ms one-touch/global-close timeout per `REQ-BODY-WIN-009` |
| `IF-LWD-DIAG-001` | In | `DiagSession`, `SecurityLevel`, `ActuatorOverrideAllowed` | [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) | Bounded override; automatic abort on timeout |
| `IF-LWD-DIAG-002` | Out | `FaultEvent`, freeze-frame data | [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) | Debounced 100 ms *(illustrative)* before confirmed DTC |
| `IF-LWD-DIAG-003` | In | `RoutineRequest` (position learn, actuator test) | [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) | Preconditions enforced in actuator SWC |
| `IF-LWD-DIAG-004` | Out | `RoutineStatus`, `WakeReasonCounter`, `QuiescentState` | [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) | Supports `PP-BODY-001` field diagnosis |
| `IF-LWD-DIAG-005` | In/Out | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` | Tester via gateway | ISO 14229-1/-7 defaults (Ref 8, Ref 9) |
| `IF-LWD-DIAG-006` | In | `SupplyVoltage`, `BoardTemp` | SBC / ADC | Low-voltage and thermal derate inputs |

## 7. Scheduling, Timing and Memory Budget

| Task / interrupt | Period *(illustrative)* | Responsibility | WCET budget *(illustrative)* |
|---|---|---|---|
| `HallCapture_ISR` | Event | Hall edge timestamp capture and position increment | 5 us |
| `Adc_ISR` | 1 ms | Deterministic current and supply sampling, DMA buffer handoff | 10 us |
| `MotorCtrl_1ms` | 1 ms | Window current-ripple and Hall-speed anti-pinch, latch cinch current supervision, PWM update | 250 us |
| `App_10ms` | 10 ms | Latch debounce/plausibility, window state machines, command arbitration | 300 us |
| `Com_20ms` | 20 ms | PDU packing, E2E generation/check, timeout supervision | 300 us |
| `Diag_100ms` | 100 ms | DTC debounce, NVM double-buffer flush, wake-reason and quiescent monitoring | 300 us |

Static memory budgets *(illustrative)*: 40 to 60 KB RAM and 300 to 500 KB flash on the `LWD-SC` MCU, no heap, latch state < 256 bytes, window state < 512 bytes, diagnostic freeze-frame pool < 2 KB, CRC-protected double-buffered NVM block in emulated EEPROM. Timing values require WCET measurement and OEM approval (Ref 10, Ref 14).

## 8. Low-Power Sleep and Wake Architecture

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> WAKE_VALIDATE: qualified bus or local wake
    SLEEP --> SLEEP: glitch or short latch pulse
    WAKE_VALIDATE --> STARTUP: wake reason accepted
    WAKE_VALIDATE --> SLEEP: wake rejected after qualification
    STARTUP --> RUN: self test passed
    STARTUP --> SAFE_STOP: self test failed
    RUN --> DIAG: UDS session active
    RUN --> SAFE_STOP: stall or sensing fault
    DIAG --> RUN: session closed
    SAFE_STOP --> RUN: fault healed and new valid command
    RUN --> SLEEP_PREP: sleep request and drives off
    DIAG --> SLEEP_PREP: S3 timeout and drives off
    SLEEP_PREP --> SLEEP: NVM flushed and bus asleep
```

- **Sleep entry:** both H-bridges off, NVM flush complete, SBC wake sources armed, LIN transceiver in sleep (Go-to-Sleep frame `0x3C` handling per LIN 2.2A; slaves sleep after about 4 s bus idle and no later than 10 s, Ref 6, Ref 7), or CAN NM bus-sleep transition in `LWD-CAN` (Ref 13).
- **Wake validation:** latch and local switch wakes are qualified by duration and secondary-channel agreement before any communication is started; unplanned wake counters are persisted for field diagnosis (`PP-BODY-001`).
- **No surprise motion:** after wake, no motor moves until a fresh E2E-valid command and all local preconditions are satisfied; window auto-up additionally requires valid learned travel (`PosValid = true`).
- **Quiescent target:** 120 uA at 13.5 V and 23 degC *(illustrative, assumption)*; measured on the production harness against the OEM parked-current budget (`REQ-BODY-SYS-005`).

## 9. Startup, Shutdown and Safety Architecture

On startup the MCU checks supply range, watchdog configuration, NVM CRC and switch initial states while H-bridges stay off. `SWC-LWD-WIN` runs an anti-pinch sensing self-test (Hall edge and current channel) before arming auto-up; if it fails, only local manual motion with supervision allowed by `REQ-BODY-WIN-007` is permitted and a DTC is stored. On shutdown, active motion is brought to a controlled safe stop within the 100 ms fault-reaction budget *(illustrative)* before NVM flush.

Safety architecture follows ISO 26262:2018 (Ref 14): ASIL B anti-pinch data and tasks are partitioned from QM diagnostic and EOL work by MPU/timing protection, safety-related PDUs are protected by E2E CRC, counter and Data ID (Ref 11), and hardware pull-downs plus independent current cutout form the hardware disable path. Diagnostic access is protected by SecurityAccess with attempt lockout (ISO/SAE 21434, UN R155; Ref 15, Ref 16), and gateway-orchestrated updates follow UN R156 (Ref 17).

## 10. Traceability Summary

| Architecture element | Canonical trace | Verification |
|---|---|---|
| Dual H-bridge and current-sense path | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`, `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-027` | Bench current injection, thermal test, reset test |
| Hall/encoder and latch switch sensing | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-014`, `PP-BODY-001`, `PP-BODY-003` | HIL signal injection, bounce and cold-seal tests |
| LIN 2.2A / CAN FD and E2E supervision | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | Bus trace, E2E fault injection, network-loss test |
| Sleep/wake and quiescent supervision | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005`, `PP-BODY-001` | Sleep-current measurement, wake counter HIL |
| UDS/Dem and secured routines | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-013`..`-016`, `REQ-BODY-SYS-029` | UDS conformance, security negative tests |

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| Dual H-bridge drive with thermal shutdown and load diagnostics is standard for door actuators | Ref 4 (ST AN2334 door module), Ref 5 (ST AN4892 H-bridge design guide) | Vendor application notes; 20 kHz PWM and 100 us dead time *(illustrative)* |
| LIN 2.2A single-master bus up to 20 kbit/s and 8-byte frames; Go-to-Sleep `0x3C`, sleep after about 4 s idle and no later than 10 s, wake pulse 250 us to 5 ms | Ref 6 (LIN 2.2A), Ref 7 (LIN sleep and wake-up), Ref 20 (LIN-CIA) | Normative / vendor documentation; 19.2 kbit/s and 20 ms cycle *(illustrative)* |
| CAN NM partial networking allows bus-sleep and selective wake in zonal body topologies | Ref 13 (AUTOSAR SWS CAN Network Management) | Standard; CAN FD variant allocation *(illustrative)* |
| EcM / EcuM wake validation and Dem-based fault memory are AUTOSAR Classic mechanisms | Ref 10 (AUTOSAR Classic Platform), Ref 12 (AUTOSAR EcuM), Ref 19 (AUTOSAR Dem) | Standard |
| E2E profiles provide CRC, sequence counter and Data ID protection for safety-related signals | Ref 11 (AUTOSAR E2E Protocol) | Standard; Profile 1 *(illustrative)* |
| 100 N limit and reversal/reopening obligations for power windows | Ref 1 (FMVSS 118 S5.1/S5.2), Ref 2 (UN R21 5.8) | Normative standard |
| UDS timing and UDSonLIN framing | Ref 8 (ISO 14229-7), Ref 9 (ISO 14229-1) | Normative standard |

## References

1. [49 CFR 571.118 - FMVSS No. 118](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25
2. [UN Regulation No. 21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - accessed 2026-12-25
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
15. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25
16. [UN Regulation No. 155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf) - accessed 2026-12-25
17. [UN Regulation No. 156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) - accessed 2026-12-25
18. [MISRA - MISRA C guidelines](https://www.misra.org.uk/) - accessed 2026-12-25
19. [AUTOSAR SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25
20. [LIN-CIA standards](https://www.lin-cia.org/standards) - accessed 2026-12-25
21. [Microchip - LIN overview](https://developerhelp.microchip.com/xwiki/bin/view/applications/lin/overview/) - accessed 2026-12-25
22. [AUTOSAR SWS Communication Manager R21-11](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf) - accessed 2026-12-25
