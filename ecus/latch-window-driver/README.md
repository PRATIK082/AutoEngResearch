# ECU-BODY-LWD: Latch and Window Driver ECU

**ECU ID:** `ECU-BODY-LWD` | **Domain:** Body | **Status:** Draft architecture baseline (2026-12-26)
**Owned SWCs:** [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md), [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md), [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md)
**Related documents:** [architecture.md](architecture.md) | [working-concept.md](working-concept.md) | [requirements-trace.md](requirements-trace.md) | [level-chain.md](level-chain.md)

## 1. Role and Scope

`ECU-BODY-LWD` is an illustrative door-local smart actuator ECU that combines two electrically driven door functions in one compact driver: a **powered latch / soft-close cinch motor** with redundant latch position sensing, and a **power window lift motor** with Hall position tracking and current-ripple anti-pinch supervision. It is a LIN 2.2A responder on the body LIN sub-bus under the BCM (or under the door module `ECU-BODY-DDM` in a two-tier door architecture), with an optional CAN FD variant for zonal body topologies. Safety-critical sensing (latch contacts, Hall edges, motor current and supply voltage) and both H-bridge power stages are local to `ECU-BODY-LWD`; the BCM retains key-fob authentication, vehicle lock policy, global-close arbitration and CAN FD gateway routing.

The ECU contributes directly to the canonical walk-away locking chain `REQ-BODY-DOOR-014` (ASIL QM at vehicle policy level, with an illustrative ASIL A local latch/ajar safety veto): when the BCM issues a walk-away lock command after all key fobs leave the interior zone, `ECU-BODY-LWD` validates the local latch state and reports a veto if the door is ajar or the handle is pulled, then drives the latch cinch motor and confirms closure (`SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`). For window closing it implements the normative 100 N squeezing-force limit, stop-and-reverse and reopening obligations of FMVSS No. 118 S5.1/S5.2 and UN Regulation No. 21 paragraph 5.8 (Ref 1, Ref 2) for `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`, aligned with the approved feature spec [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md) and [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md).

**In scope:** latch primary/secondary/ajar sensing and debounce, latch motor H-bridge with soft-close cinch and obstacle reversal, local anti-lock-in veto and lock confirmation, window manual/one-touch up/down, travel learning and normalization, anti-pinch current-ripple and Hall-speed detection, window thermal and stall protection, child-lock inhibit, low-power sleep with qualified wake, local DTC memory and UDS diagnostics.

**Out of scope (owned elsewhere):** key-fob authentication, passive-entry localisation, replay/relay defence and alarm policy (BCM access-and-security function); vehicle-level walk-away decision, telltales and HMI (BCM); global-close multi-window arbitration, remote range checks and CAN FD gateway routing (BCM / zone controller); mirror adjustment, folding and heating (door module `ECU-BODY-DDM`); sunroof and roof-panel drives; OTA campaign management (gateway). See [door-control.md](../../book/02-domains/body/03-functions/door-control.md), [window-control.md](../../book/02-domains/body/03-functions/window-control.md) and [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md) for the domain-owned functions.

| Canonical body allocation | Domain page | Requirement block | Scenario block | `ECU-BODY-LWD` allocation |
|---|---|---|---|---|
| Door latch, ajar, central lock and walk-away locking | [door-control.md](../../book/02-domains/body/03-functions/door-control.md), [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md) | `REQ-BODY-DOOR-014` (plus door latch/ajar context `REQ-BODY-DOOR-001`..`010`) | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` (plus `SCN-BODY-DOOR-001`..`010`) | [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md): local latch qualification, cinch drive, anti-lock-in veto, confirmation |
| Power window one-touch and anti-pinch | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` | [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md): window motion, travel learning, anti-pinch reversal, thermal/stall inhibit |
| Diagnostics, power modes and fault handling | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) | `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-013`, `-015`, `-020`, `-021`, `-026`, `-027` | `SCN-BODY-SYS-002`, `-003`, `-006`, `-013`, `-020`, `-021`, `-026`, `-027` | [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) with all SWCs: DTC/UDS, quiescent current, wake validation |
| Feature specifications | [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md), [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md) | `REQ-001`..`REQ-015`, `REQ-IF-*`, `REQ-NF-*` (spec-local IDs) | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002` | Local actuator execution of both feature specs; authentication and arbitration stay in the BCM |

**System context block diagram** (illustrative bus allocation; see section 9 for open items):

```mermaid
flowchart LR
    GW["Gateway and CAN FD backbone"]
    BCM["ECU-BODY-BCM<br/>Access policy, LIN commander, gateway"]
    DDM["ECU-BODY-DDM<br/>Door module, optional upper node"]
    subgraph LWD["ECU-BODY-LWD - smart latch and window driver"]
        LATCH["SWC-LWD-LATCH"]
        WIN["SWC-LWD-WIN"]
        DIAG["SWC-LWD-DIAG"]
        HW["MCU, SBC, dual H-bridges, current sense, Hall and latch IO"]
        LATCH --> HW
        WIN --> HW
        DIAG --> HW
    end
    BUS["Body LIN 2.2A - or CAN FD variant"]
    SWITCH["Local window and latch switch inputs"]
    ACT["Latch cinch motor, window lift motor, latch switches, Hall, current shunts"]

    GW --- BCM
    BCM ---|"Vehicle-level lock and window commands"| DDM
    DDM ---|"Body LIN - upper node"| BUS
    BCM ---|"Body LIN - commander"| BUS
    BUS --- LWD
    LWD ---|"Hardwired qualified switch and wake lines"| SWITCH
    LWD ---|"Dual H-bridge PWM, Hall and shunt analog"| ACT
```

## 2. Variants and Hardware Baseline

| Variant | MCU / PMIC baseline *(illustrative)* | Memory *(illustrative)* | Bus | Safety allocation *(illustrative, pending HARA)* | Typical use |
|---|---|---|---|---|---|
| `LWD-WIN` | Arm Cortex-M0+/M4F class 32-bit automotive MCU, 48 to 80 MHz, SBC with window watchdog and wake logic | 256 KB flash, 32 KB SRAM, 8 KB emulated NVM | LIN 2.2A slave | ASIL B capable for anti-pinch; QM latch relay/cinch | Window lift with anti-pinch plus conventional latch switch sensing |
| `LWD-SC` | Same MCU family with second H-bridge and enhanced current-sense ADC | 512 KB flash, 64 KB SRAM, 16 KB emulated NVM | LIN 2.2A slave | ASIL B anti-pinch, ASIL A illustrative latch/ajar veto | Powered soft-close latch plus window lift |
| `LWD-CAN` | Lockstep-capable 32-bit MCU, CAN FD controller and transceiver | 512 KB flash, 64 KB SRAM, 16 KB emulated NVM | CAN FD node (ISO 11898-1/2) with LIN local sub-bus option | ASIL B / ASIL A illustrative | Zonal architecture, direct CAN FD connection to BCM or zone controller |

- **Power supply:** KL30 and GND; no dedicated KL15 wire. Validated operating window 9 V to 16 V at ECU terminals *(illustrative, to be confirmed against OEM electrical-load profile)*, aligned with `REQ-BODY-WIN-010` and `REQ-BODY-SYS-006`; cold-crank, load-dump and reverse-polarity survival per `REQ-BODY-SYS-007`..`009` (ISO 16750-2 context). A 25 A module fuse *(illustrative)* protects the dual H-bridge supply.
- **Wake sources:** LIN bus wake pulse (dominant pulse 250 us to 5 ms per LIN 2.2A, Ref 6), CAN FD wake / partial-networking frame in the `LWD-CAN` variant, and hardwired latch/ajar and local switch wake inputs. Every local wake pin is glitch-qualified before network wake is requested; this is the primary mitigation of `PP-BODY-001` ([PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md)).
- **Actuator drives:** latch motor H-bridge with current-limited cinch and reversal; window motor H-bridge with 20 kHz PWM *(illustrative)* and break-before-make dead time. Hardware pull-downs force both bridges OFF during reset, undervoltage or watchdog failure (Ref 5).
- **Sensing:** redundant latch primary/secondary contacts and ajar/courtesy switch, window Hall A/B quadrature or single-channel pulse output, latch and window current shunts with amplified ADC channels, supply voltage ADC and board thermistor.

## 3. Inputs, Outputs and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| Body LIN 2.2A (ISO 17987) | Bus, `ECU-BODY-LWD` responder | `LWD_LatchCmd` (`0x40`), `LWD_LatchStatus` (`0x41`), `LWD_WinCmd` (`0x42`), `LWD_WinStatus` (`0x43`), diagnostic frames `0x3C`/`0x3D` (frame IDs *(illustrative)*) | BCM or `ECU-BODY-DDM` as LIN commander | 19.2 kbit/s *(illustrative)*, 20 ms schedule tick *(illustrative)*, AUTOSAR E2E Profile 1 CRC/counter *(illustrative)*, 300 ms command supervision for window one-touch/global close aligned with `REQ-BODY-WIN-009`; 100 ms lock/latch command timeout *(illustrative)* |
| CAN FD (variant `LWD-CAN`) | Bus node | `LWD_LatchStatusFD`, `LWD_WinStatusFD`, `LWD_CmdFD`, NM PDU | BCM / `ECU-ZONE-ZCU` | ISO 11898-1/2; CAN NM partial networking for parked sleep (Ref 13); SecOC/E2E where ASIL applies *(illustrative)* |
| Hardwired sensor inputs | IO | Primary latch, secondary latch, ajar switch, handle release, local window switch, Hall A/B, latch and window current sense, supply voltage, board temperature | Latch assembly, Hall sensor, shunts, SBC | 10 ms latch sampling with qualification per `PP-BODY-001`; 1 ms current ADC and Hall edge capture for anti-pinch (all *(illustrative)*) |
| Hardwired actuator outputs | IO | Latch H-bridge `IN1`/`IN2`/`EN`, window H-bridge `IN1`/`IN2`/`EN`, wake request to SBC | Latch cinch motor, window lift motor | Safe default OFF; hardware overcurrent/thermal cutout and reset pull-downs |
| Diagnostic interface | UDS over LIN (or CAN FD) | `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` (Ref 8, Ref 9) | External tester via BCM/gateway or direct CAN FD | P2Server_max 50 ms, P2*Server_max 5000 ms after NRC `0x78`, S3Server 5000 ms (ISO 14229-1 defaults, Ref 9) |
| Power | KL30 / GND | Supply, wake, ground | Fuse box / door harness | Sleep current target 120 uA at 13.5 V and 23 degC *(illustrative, assumption)* |

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform (R20-11 or later, Ref 10) with RTE/VFB, Com/LinIf/LinSM/LinTp or CanIf/CanNm, Dcm, Dem, NvM, WdgM, EcuM, IoHwAb and the E2E library (Ref 11); a static cyclic executive in C is a valid cost-reduced alternative *(assumption)*. No dynamic memory allocation in safety-related SWCs.
- **Application SWCs:** [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md) (latch state, cinch, local veto), [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md) (one-touch, travel learning, anti-pinch), [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) (stall/overcurrent, DTC/UDS, quiescent current supervision).
- **Scheduling:** `MotorCtrl_1ms` (current ripple, Hall speed, H-bridge PWM), `HallCapture_ISR` and `Adc_ISR`, `App_10ms` (latch debounce, state machines), `Com_20ms` (PDU/E2E), `Diag_100ms` (DTC/NVM) *(illustrative)*; details in [architecture.md](architecture.md).
- **Cross-SWC interactions:** `SWC-LWD-LATCH` publishes `LatchState`, `AjarState` and `VetoReason` to `SWC-LWD-WIN` (door-open abort of global close) and consumes `ChildLockActive` from the BCM/window lockout; all SWCs publish `FaultEvent` snapshots to `SWC-LWD-DIAG`, which returns `ActuatorOverrideAllowed` and `RoutineRequest` for bounded EOL/actuator tests.

```mermaid
flowchart TD
    APP["Application SWCs"]
    LATCH["SWC-LWD-LATCH"]
    WIN["SWC-LWD-WIN"]
    DIAG["SWC-LWD-DIAG"]
    RTE["AUTOSAR RTE / VFB"]
    BSW["BSW: Com, LinIf or CanIf, Dcm, Dem, NvM, WdgM, EcuM"]
    MCAL["MCAL: PWM, ADC, ICU, DIO, LIN or CAN"]
    HW["Dual H-bridge, latch switches, Hall, shunts, SBC"]

    APP --> LATCH
    APP --> WIN
    APP --> DIAG
    LATCH --> RTE
    WIN --> RTE
    DIAG --> RTE
    RTE --> BSW
    BSW --> MCAL
    MCAL --> HW
    HW -->|"Hall edges, current, latch contacts"| MCAL
```

## 5. Power Modes, Startup and Shutdown

Power modes are `SLEEP`, `WAKE_VALIDATE`, `STARTUP`, `RUN`, `DIAG`, `SAFE_STOP` and `SLEEP_PREP` *(illustrative)*. On wake, the ECU validates the wake reason against qualified latch/switch or bus sources before requesting communication; unqualified local glitches do not wake the network (mitigates `PP-BODY-001`). During `STARTUP` both H-bridges remain off until supply, watchdog, Hall and current-sense self-tests pass; `SWC-LWD-WIN` then requires travel learning if `PosValid` is false. On `SLEEP_PREP` all drives are off, pending NVM writes are flushed, and LIN Go-to-Sleep handling follows LIN 2.2A (about 4 s bus idle, no later than 10 s, Ref 6, Ref 7). No motion is permitted on wake without a fresh validated command. Quiescent-current and timing budgets are in [working-concept.md](working-concept.md).

## 6. Safety and Security

- **Functional safety (ISO 26262, Ref 14):** Safety Goal 1 is to prevent occupant pinch injury during window closing by stopping and reversing before 100 N and reopening to the regulated position (ASIL B *(illustrative)*, 100 N normative per Ref 1 and Ref 2); Safety Goal 2 is to prevent unintended latch locking, false ajar reporting or cinch entrapment (ASIL A *(illustrative)*). Safe state: both H-bridges OFF, auto-up and cinch inhibited, fail-safe `DoorAjar = true` on latch implausibility, local veto on walk-away lock. FFI separates the ASIL B window partition from QM diagnostic/EOL load.
- **Known field-degradation mechanisms:** `PP-BODY-001` (repeated wake from latch bounce, [PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md)) is addressed by dual-channel latch qualification and wake-reason counters; `PP-BODY-003` (false anti-pinch reversal with cold seals and low voltage, [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md)) is addressed by temperature/voltage-compensated current-ripple thresholds and Hall speed-drop gating.
- **Cybersecurity (ISO/SAE 21434, UN R155/R156, Ref 15, Ref 16, Ref 17):** LIN provides no native authentication; the BCM owns key authentication, replay and relay defence. `ECU-BODY-LWD` verifies E2E integrity, counter freshness and local range/state preconditions, protects UDS `0x27`/`0x2E`/`0x31` with SecurityAccess and attempt lockout, and supports signed update orchestrated by the gateway.

## 7. Diagnostics and Update

[SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) owns DTC detection and reporting for latch plausibility, latch motor stall/overcurrent, window Hall faults, window motor open/short/overcurrent, thermal shutdown, supply out of range, lost commander communication (`U0140`-class illustrative network DTC) and anti-pinch events; DTC status, occurrence counters and freeze frames are stored in CRC-protected double-buffered NVM. UDS `0x19` and `0x14` read/clear faults, `0x22` reads position and calibration DIDs, `0x31` runs travel learning and actuator tests, and `0x2F` supports bounded IO control only with an active extended session and security level. Firmware update is gateway-orchestrated over the diagnostic channel with version readback and rollback at system level (UN R156 context).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key SWC Requirements | Linked Body Requirements | Linked Body Scenarios |
|---|---|---|---|---|
| [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md) | Latch state acquisition/debounce, soft-close cinch, cinch obstacle detection, local walk-away veto and lock confirmation | `REQ-LWD-LATCH-001` to `REQ-LWD-LATCH-016` | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-001`..`010` (latch/ajar subset), `REQ-BODY-SYS-002`, `-003`, `-020`, `-021`, `-027` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-DOOR-001`, `SCN-BODY-SYS-002`, `-003` |
| [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md) | Window manual/one-touch drive, travel learning, anti-pinch current-ripple and Hall-speed detection, reversal, thermal/stall/low-voltage inhibit | `REQ-LWD-WIN-001` to `REQ-LWD-WIN-020` | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`, `REQ-BODY-SYS-005`, `-006`, `-013`, `-020`, `-021`, `-027` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005`, `SCN-BODY-SYS-020`, `-021` |
| [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) | Motor stall and overcurrent supervision, DTC/UDS server, EOL routines, quiescent-current and wake-reason monitoring | `REQ-LWD-DIAG-001` to `REQ-LWD-DIAG-016` | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-008`, `REQ-BODY-SYS-002`, `-003`, `-005`, `-012`..`-016`, `-020`, `-027` | `SCN-BODY-WIN-004`, `SCN-BODY-SYS-002`, `-003`, `-013`, `-015` |

The complete allocation from canonical body requirements and problem patterns to `REQ-LWD-*` records is in [requirements-trace.md](requirements-trace.md); the vehicle-to-code chain with nine requirement groups, four chains and seven views is in [level-chain.md](level-chain.md).

## 9. Open Questions

- **Bus hierarchy:** confirm whether `ECU-BODY-LWD` is a LIN 2.2A responder under the BCM, under `ECU-BODY-DDM` as an upper node, or a CAN FD node in a zonal architecture; reconcile the 100 ms latch-frame timeout *(illustrative)* with the 300 ms window one-touch/global-close timeout in `REQ-BODY-WIN-009`.
- **Soft-close scope:** confirm which variants fit a powered cinch motor and whether cinch obstacle reversal is required in addition to window anti-pinch.
- **ASIL and HARA:** confirm ASIL B (window anti-pinch) and ASIL A (latch/ajar veto) *(illustrative)* against the OEM HARA and `REQ-BODY-SYS-024`/`-025`.
- **Regulatory market split:** confirm applicability of FMVSS No. 118 versus UN Regulation No. 21 and the allowed degraded closing mode when anti-pinch sensing has failed; note the FMVSS 118 S5.2 125 mm / UN R21 5.8.3.1.2 50 mm reopening difference.
- **Calibration and budgets:** all MCU speeds, memory sizes, fuse rating, sleep current, debounce/timeout values, current thresholds, frame IDs, DTC numbers and FTTI figures are *(illustrative)* or *(assumption)* pending OEM specifications and bench measurement.
- **Wake qualification:** agree the dual-channel latch qualification rule from `PP-BODY-001` (80 ms stable latch plus agreeing secondary channel, illustrative) with the BCM network-management strategy.

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| Closing power windows must stop and reverse before squeezing force reaches 100 N in the 4 mm to 200 mm zone and reopen to the required distance (125 mm under FMVSS 118 S5.2, 50 mm under UN R21 5.8.3.1.2) | Ref 1 (49 CFR 571.118 S5.1/S5.2), Ref 2 (UNECE R21 paragraph 5.8) | Normative standard; both regimes cited because market applicability is open |
| Motor-current ripple together with Hall-speed monitoring is an established anti-pinch detection technique; cold seal stiffness and low voltage drive false-reversal risk | Ref 3 (Microchip anti-pinch application note), [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | Vendor application note plus repository problem pattern; thresholds are *(illustrative)* |
| LIN 2.2A is single-master, single-wire, up to 20 kbit/s with 8-byte frames; Go-to-Sleep frame `0x3C`, approximate 4 s bus idle to sleep (no later than 10 s), wake pulse 250 us to 5 ms | Ref 6 (LIN 2.2A specification), Ref 7 (LIN sleep and wake-up), Ref 20 (LIN-CIA) | Normative / vendor documentation; 19.2 kbit/s and 20 ms tick are *(illustrative)* |
| H-bridge drivers provide thermal shutdown and current-limit diagnostics; a 150 deg C junction example with hysteresis is a vendor implementation choice | Ref 5 (ST H-bridge hardware design guide), Ref 4 (ST door module application note) | Vendor example; ECU-specific threshold *(illustrative)* |
| AUTOSAR Classic with RTE, Com/LinIf, Dcm, Dem, NvM, EcuM and E2E is standard body-ECU practice; EcuM validates wake sources | Ref 10 (AUTOSAR Classic Platform), Ref 11 (AUTOSAR E2E), Ref 12 (AUTOSAR ECU State Manager) | Standard / architecture practice; variant choice *(illustrative)* |
| UDS default timing P2Server_max 50 ms, P2*Server_max 5000 ms, S3Server 5000 ms; UDSonLIN uses `0x3C`/`0x3D` with NAD | Ref 8 (ISO 14229-7), Ref 9 (ISO 14229-1) | Normative standard; OEM overrides possible |
| ISO 26262 functional safety, ISO/SAE 21434 cybersecurity and UN R155/R156 conformity are the governing frameworks for body actuator ECUs | Ref 14 (ISO 26262:2018), Ref 15 (ISO/SAE 21434), Ref 16 (UN R155), Ref 17 (UN R156) | Normative standards; ASIL allocations *(illustrative)* pending HARA |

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
15. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25
16. [UN Regulation No. 155 - Cybersecurity and cybersecurity management system](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf) - accessed 2026-12-25
17. [UN Regulation No. 156 - Software updates and software update management system](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) - accessed 2026-12-25
18. [MISRA - MISRA C guidelines](https://www.misra.org.uk/) - accessed 2026-12-25
19. [AUTOSAR SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25
20. [LIN-CIA standards](https://www.lin-cia.org/standards) - accessed 2026-12-25
21. [Microchip - LIN overview](https://developerhelp.microchip.com/xwiki/bin/view/applications/lin/overview/) - accessed 2026-12-25
22. [AUTOSAR SWS Communication Manager R21-11](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf) - accessed 2026-12-25
