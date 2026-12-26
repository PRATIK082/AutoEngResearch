# ECU-BODY-HLD: Headlamp Driver ECU

**ECU ID:** ECU-BODY-HLD  
**Domain:** Body (exterior lighting)  
**Folder:** `ecus/headlamp-driver/`  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Role and Scope

ECU-BODY-HLD is a compact local headlamp driver ECU that drives, regulates and monitors the front headlamp LED strings and optics. It is the power-electronic and diagnostic slave/node beneath the Body Control Module (BCM) lighting decision logic: the BCM owns light switch interpretation, automatic light control arbitration, turn/hazard and telltale requests, while ECU-BODY-HLD executes the resulting low beam, high beam, daytime running lamp (DRL) and front position lamp commands over the LIN lighting sub-bus (baseline) or CAN FD (variant).

**In scope**

- Low beam, high beam, DRL and front position lamp channel drive with MOSFET/LED driver stages, PWM dimming, current regulation, soft-start, fade-out and supply-voltage compensation.
- Matrix or adaptive front-lighting (AFS) segment pattern execution when fitted, including a defined fallback pattern on invalid or missing pattern data (`REQ-BODY-EXT-043`).
- Cold-lamp inrush limiting, warm-lamp thermal derating and thermal shutdown with hysteresis.
- Per-channel LED open-load, short-to-ground, short-to-battery and overcurrent detection, Dem/DTC storage, UDS diagnostics, end-of-line (EOL) lamp test and node identity verification.
- Defined fail-safe state and hardware-assisted limp-home for the dipped-beam/position path on command loss, supply loss or driver fault (`REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-035`).

**Out of scope**

- Light switch, rain/light sensor acquisition and automatic light control arbitration (BCM and rain/light sensor ECU; see [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md)).
- Turn indicator, stop lamp, reverse and rear fog channel drive (sibling [ECU-BODY-LIGHT](../lighting-driver/README.md) lamp driver / rear lamp node).
- Instrument-cluster telltale rendering and glare-object detection for matrix AFS (cluster and ADAS/headlamp controller; ECU-BODY-HLD only reports lamp faults and executes received beam patterns).
- AUTOSAR BSW diagnostic transport and session-handling implementation; the ECU configures and uses Dem/Dcm services.

**Relationship to the sibling lighting driver.** [ECU-BODY-LIGHT](../lighting-driver/README.md) is the full exterior lighting driver package covering lamp-mode execution, turn/hazard, welcome/goodbye and diagnostics. ECU-BODY-HLD is the smaller, headlamp-local ECU introduced by [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) for the headlamp-driving hardware variant: narrower channel scope, clustered power MOSFETs and constant-current LED drivers, with its own SWC decomposition (`SWC-HL-BEAM`, `SWC-HL-DIAG`). Both ECUs consume the same canonical body requirements (`REQ-BODY-EXT-011..045`) without renumbering them.

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC | Memory (illustrative) | Safety (assumption) | Typical Use |
|---|---|---|---|---|
| HLD-LIN-BASE | 32-bit automotive MCU (Cortex-M0+/M4F class), LIN 2.x controller | 128-256 KB Flash, 16-32 KB RAM | ASIL A local drive path (SEooC assumption), QM DRL/position | Low-content vehicle: 4 channels (low beam, high beam, DRL, front position), LIN slave on LIN-Light |
| HLD-CAN-MATRIX | Lockstep 32-bit automotive MCU (Cortex-M7 class), CAN FD + LIN | 512 KB-1 MB Flash, 64-128 KB RAM | ASIL A local drive path with independent hardware limp-home, QM DRL/position | High-content vehicle: constant-current low/high beam plus 8-16 matrix segments, CAN FD node with E2E |
| HLD-ZONAL | Lockstep 32-bit automotive MCU with safety peripheral island, CAN FD | 512 KB-1 MB Flash, 64-128 KB RAM | ASIL A local drive path (decomposed, subject to HARA) | Zonal E/E architecture: headlamp functions allocated from zone controller/BCM over E2E-protected CAN FD |

The MCU and memory figures are **(illustrative)** engineering assumptions and must be confirmed against the selected LED module and driver IC BOM. The safety claim is a **Safety Element out of Context (SEooC) assumption**: the body-level low-beam safety goal inherits ASIL B (`REQ-BODY-EXT-013`, `REQ-BODY-EXT-035`), while this ECU assumes an ASIL A local drive path under an architecture-level allocation with an independent BCM/SBC limp-home safety element; final ASIL decomposition and confirmation require the vehicle HARA per ISO 26262-3:2018 ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). DRL, front position and diagnostic comfort functions are QM.

**SOTIF assumption (ISO 21448:2022).** Unintended high-beam activation or an incorrect matrix segment pattern can create glare without a deterministic single-point fault, for example when a received beam-pattern command is plausible but inappropriate for the traffic situation. This is treated as a SOTIF concern at the vehicle/function level ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26): ECU-BODY-HLD contributes deterministic command validation, simultaneous high-beam extinguishing on dip and a defined fallback pattern, but does not detect oncoming road users.

**Power supply and wake sources**

- **KL30 (permanent battery):** feeds the MOSFET/LED driver power stage and the SBC/PMIC standby rail so that position/limp-home and diagnostic wake remain available with ignition OFF. Electrical operating range follows ISO 16750-2:2023 functional class C (9-16 V nominal operating window) with defined cold-crank, voltage-drop, load-dump and reverse-polarity behaviour ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).
- **KL15 and network wake:** LIN wake-up (baseline LIN-Light sub-bus, BCM as master), CAN FD partial-networking wake frame (variant) and KL15 ignition are wake sources (assumption).
- **Transceivers:** baseline LIN transceiver as slave on the BCM LIN lighting sub-bus, carrying `IF-BCM-LIGHT-001` exterior lamp requests and `IF-BCM-LIGHT-002` lamp/fault feedback ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25). Variant CAN FD transceiver ([ISO 11898-2:2016](https://www.iso.org/standard/67244.html), accessed 2026-12-25) carries the same logical content with AUTOSAR E2E protection on safety-relevant signals (`REQ-BODY-SYS-021`).
- **Low-power modes:** RUN, STANDBY (wake sources armed, lamp outputs off), SLEEP and LIMP-HOME. SLEEP quiescent-current target <= 100 uA at 12 V and 23 degC (illustrative), aligned with `REQ-BODY-EXT-044` and `REQ-BODY-SYS-005`.

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| LIN-Light sub-bus (baseline) | LIN (ISO 17987) | `IF-BCM-LIGHT-001` headlamp mode/pattern request; `IF-BCM-LIGHT-002` channel state and fault feedback | BCM (LIN master) <-> ECU-BODY-HLD (LIN slave) | Event + 20 ms cyclic request (illustrative); feedback 100 ms, timeout 1 s (illustrative); LIN identifier/checksum supervision |
| CAN FD (variant) | Bus | Headlamp mode, high-beam inhibit, AFS pattern, power mode, supply voltage, channel state and faults with AUTOSAR E2E CRC/counter/data ID | BCM, zone controller / gateway | 20 ms cyclic or event (illustrative); command timeout 100 ms (illustrative) |
| Diagnostic transport | CAN FD ISO-TP or UDSonLIN | UDS 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E, 0x85 | Diagnostic tester via gateway/BCM | ISO 14229-1:2026 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25), ISO 15765-2 ([ISO 15765-2](https://www.iso.org/standard/66574.html), accessed 2026-12-25), ISO 14229-7 ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html), accessed 2026-12-25) |
| LED channel power stage | MOSFET / constant-current buck + high-side switches | Low beam, high beam, DRL, front position, optional matrix segments; PWM and current setpoint | LED headlamp module | Per-channel shunt current sense, driver fault flag and overtemperature readout |
| Supply and thermal sensing | ADC / SBC / NTC | KL30 divider, internal rails, board NTC, driver die temperature | SBC/PMIC, NTC, LED driver IC | Voltage compensation, diagnostic gating and thermal derating |
| Hardware limp-home | Discrete enable line | BCM/SBC fail-safe low-beam/position enable | BCM or SBC -> power stage | Independent of MCU serial control; active while supply is above keep-alive (illustrative 6.5 V) |
| Debug / production | SWD/JTAG (secured) | Programming, calibration, EOL trace | Production tester | Locked in series life per security concept |

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25) with a headlamp Complex Device Driver (CDD) for timing-critical PWM, MOSFET/LED driver serial control and hardware limp-home supervision; the HLD-LIN-BASE variant may use a minimal RTOS or bare-metal stack when ASIL A allocation is not claimed (assumption).
- **Application SWCs:**
  - [SWC-HL-BEAM](swcs/SWC-HL-BEAM.md) - low/high beam, DRL and front position lamp control, soft-start/fade, voltage compensation, high-beam inhibit, matrix pattern fallback and limp-home sequencing.
  - [SWC-HL-DIAG](swcs/SWC-HL-DIAG.md) - open-load and short-circuit detection, thermal derating and shutdown, supply gating, Dem/DTC reporting, UDS support, EOL lamp test and node identity verification.
- **BSW services used:** Com/CanIf/CanTp, LinIf/LinSM/LinTp, Dcm, Dem/FiM, NvM, WdgM, IoHwAb, Adc, Pwm, Dio, Gpt, Spi, OS, RTE.
- **Scheduling (illustrative):** 10 ms fast PWM/ramp task, 20 ms diagnostic and thermal task, 100 ms slow status/NvM task, event-driven communication callbacks and an ISR for hardware fault flags.

```mermaid
flowchart LR
    BCM["BCM lighting arbitration"] -->|"IF-BCM-LIGHT-001 LIN or CAN FD"| COM["Com / LinIf / CanIf"]
    COM --> RTE["AUTOSAR RTE"]
    RTE --> BEAM["SWC-HL-BEAM"]
    RTE --> DIAG["SWC-HL-DIAG"]
    BEAM <--> DIAG
    BEAM --> CDD["Headlamp Control CDD"]
    DIAG -->|"derating and shutdown"| CDD
    CDD --> CC["Constant-current MOSFET LED drivers"]
    CDD --> HS["High-side MOSFET switches"]
    CC --> LAMP["Low beam / high beam / matrix segments"]
    HS --> LAMP
    LAMP -->|"current, temperature, fault feedback"| DIAG
    DIAG --> DEM["Dem / Dcm"]
    DEM -->|"UDS over LIN or CAN FD"| TST["Diagnostic tester"]
    LIMP["Hardware limp-home line"] -->|"BCM or SBC bypass"| CC
    LIMP --> HS
```

Detailed channel and interface allocation is in [architecture.md](architecture.md); operating modes, cold/warm lamp behaviour, failure detection and limp-home timing are in [working-concept.md](working-concept.md); the requirement trace is in [requirements-trace.md](requirements-trace.md); the full vehicle-to-code chain is in [level-chain.md](level-chain.md).

## 5. Power Modes, Startup, and Shutdown

| Mode | Entry condition | Behaviour | Exit / wake |
|---|---|---|---|
| OFF | KL30 removed | All MOSFET outputs off; no function | KL30 applied |
| SLEEP | Network NO_COMMUNICATION and no local wake | MCU standby, LIN/CAN wake armed, LED drivers in low-quiescent state, outputs off | LIN wake, CAN FD partial-networking wake, KL15 |
| STANDBY | Wake detected | SBC/PMIC rails up, MCU boot, NvM coding check, transceiver startup | Valid power mode / lamp request |
| RUN | KL15 on or valid network run request | Full beam execution, thermal and electrical diagnostics, UDS active where permitted | Sleep command, low-voltage shutdown or fault |
| LIMP-HOME | Command loss, driver fault or overtemperature | Hardware-assisted low beam/position fallback where configured; non-essential DRL/matrix disabled; fault latched | Fault-free restart, valid command or power cycle per healing policy |

- **Startup timing (illustrative):** communication ready within 100 ms of wake, first valid lamp command executable within 150 ms, low-beam current reaching target within 300 ms including soft-start (inside the 2 s UN R48 Annex 13 automatic dipped-beam response limit; [UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).
- **Shutdown sequence:** complete any fade-out, disable matrix/high beam before low beam/position in a defined order, store fault and lifetime counters in NvM, park LED drivers in failsafe state, then enter standby and disable non-wake transceivers.
- **Quiescent current:** <= 100 uA per ECU at 12 V and 23 degC (illustrative, `REQ-BODY-EXT-044`, `REQ-BODY-SYS-005`).

## 6. Safety and Security

**Functional safety (ISO 26262, SEooC assumption)**

- **Safety goal (assumed):** avoid unintended loss of dipped beam and avoid unintended high-beam glare. Body-level low-beam requirements carry an ASIL B illustrative baseline (`REQ-BODY-EXT-013`, `REQ-BODY-EXT-035`); ECU-BODY-HLD assumes an ASIL A local drive path under decomposition with an independent BCM/SBC limp-home element, to be confirmed by the vehicle HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25; [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), accessed 2026-12-25). DRL and front position control are QM.
- **Safe state:** on loss of valid BCM requests, invalid E2E/checksum, or supply below the keep-alive threshold (illustrative 6.5 V), enter the defined fail-safe within 100 ms (illustrative): matrix segments and high beam OFF, non-safety loads shed, hardware limp-home low beam/position available while supply is above keep-alive, and all outputs OFF below keep-alive (`REQ-BODY-EXT-027`, `REQ-BODY-EXT-032`). A single faulted LED channel is isolated while the remaining channels stay under BCM request.
- **Mechanisms:** request integrity/timeout supervision, dual-inverted safety enable storage, current-feedback plausibility, thermal derating/shutdown, watchdog (WdgM/SBC), lockstep core in ASIL-capable variants, and an independent hardware limp-home path.
- **SOTIF boundary (ISO 21448:2022):** deterministic fallback on implausible AFS patterns and simultaneous high-beam extinguishing mitigate glare from functional insufficiency; scene understanding remains outside this ECU.

**Cybersecurity (ISO/SAE 21434, UN R155)**

- Secure boot, secure debug lock and signed firmware update with rollback or safe state ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25).
- Diagnostic write services (0x2E coding, 0x2F output control, 0x31 EOL routine, 0x14 DTC clear) and LIN re-addressing require SecurityAccess (0x27) or Authentication (0x29), with session timeout and attempt lockout (`REQ-BODY-EXT-029`, `REQ-BODY-EXT-045`).
- Lighting requests are accepted only from authorized sender IDs with CAN FD E2E CRC/counter/data ID or LIN identifier/checksum; malformed or replayed frames are rejected, counted and logged without changing the safety lamp state.
- Update execution follows UN R156 / ISO 24089 with supply, standstill and signature checks ([UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25; [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

## 7. Diagnostics and Update

**UDS services (ISO 14229-1:2026 / ISO 14229-7:2022):** 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x14 ClearDiagnosticInformation, 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x27/0x29 SecurityAccess/Authentication, 0x2E WriteDataByIdentifier, 0x2F InputOutputControlByIdentifier, 0x31 RoutineControl (EOL lamp test), 0x3E TesterPresent and 0x85 ControlDTCSetting.

**DTC classes (illustrative):** low-beam/high-beam/DRL/position channel open load, short to ground, short to battery and overcurrent; LED driver internal fault; thermal derating and shutdown; supply undervoltage/overvoltage; CAN FD/LIN timeout; E2E/command invalid; NvM coding invalid; LIN node identity conflict. Events are stored in AUTOSAR Dem with debounce, operation cycle, freeze-frame snapshot (supply voltage, board/die temperature, commanded and measured current) and healing per [AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25). DTC numbering is OEM-defined; repository examples include `B1105`, `B1106`, `B1A00-13`, `B1150`, `B1A03-98` in [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md).

**Update path:** signed image download via CAN FD ISO-TP or LIN bootloader; activation gated on signature, supply sufficiency and standstill, with rollback or safe state on interrupted update.

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements |
|---|---|---|---|
| [SWC-HL-BEAM](swcs/SWC-HL-BEAM.md) | Low/high beam, DRL, front position control, soft-start, voltage compensation, high-beam inhibit, matrix fallback, limp-home | REQ-HLD-BEAM-001..010 | REQ-BODY-EXT-011..015, -018, -023, -025, -026, -027, -032, -035, -036, -043, -044 |
| [SWC-HL-DIAG](swcs/SWC-HL-DIAG.md) | Open-load/short-circuit detection, thermal derating/shutdown, supply gating, Dem/DTC, UDS, EOL test, node identity | REQ-HLD-DIAG-001..010 | REQ-BODY-EXT-022, -023, -026, -028, -029, -031, -032, -033, -034, -035, -044, -045 |

The complete requirement-to-body-requirement-to-scenario-to-test matrix is in [requirements-trace.md](requirements-trace.md). Canonical upstream definitions are in [exterior-lighting.md](../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`, `SCN-BODY-EXT-011..020`) and [exterior-lighting.md](../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`).

## 9. Domain, Vehicle and Variant Links

- **Domain:** [Body domain README](../../book/02-domains/body/README.md), [body ECUs and components](../../book/02-domains/body/02-ecus-and-components.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [body interfaces](../../book/02-domains/body/06-interfaces/README.md), [body diagnostics](../../book/02-domains/body/07-diagnostics/README.md).
- **Vehicle E/E architecture:** [book/01-vehicle-ee-architecture/README.md](../../book/01-vehicle-ee-architecture/README.md) (domain-based, zonal and central-HPC topologies and power modes).
- **Vehicle variants and variant-to-ECU allocation:** introduced by [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) and published in [book/01b-vehicle-variants/README.md](../../book/01b-vehicle-variants/README.md), [variant-matrix.md](../../book/01b-vehicle-variants/variant-matrix.md) and [variant-to-ecu-allocation.md](../../book/01b-vehicle-variants/variant-to-ecu-allocation.md). ECU-BODY-HLD is allocated to `VAR-CEV-001` ([compact-ev.md](../../book/01b-vehicle-variants/variants/compact-ev.md)), `VAR-PSUV-001` ([premium-suv.md](../../book/01b-vehicle-variants/variants/premium-suv.md)) and `VAR-CVAN-001` ([commercial-van.md](../../book/01b-vehicle-variants/variants/commercial-van.md)), mapping to the `HLD-LIN-BASE`, `HLD-CAN-MATRIX` and `HLD-ZONAL` hardware variants. Per-variant network topology and timing live in [book/03b-networks/topology-catalogue.md](../../book/03b-networks/topology-catalogue.md).
- **Catalogue:** [ecus/README.md](../README.md) and sibling [lighting-driver](../lighting-driver/README.md), [bcm](../bcm/README.md), [zone-controller](../zone-controller/README.md).
- **Feature specification:** [002-auto-light-control](../../specs/002-auto-light-control/spec.md) (vehicle-level automatic light control that allocates lamp execution to the headlamp/lighting driver ECUs).

## 10. Open Questions

- Confirm the final ASIL allocation and decomposition between BCM safety supervision and ECU-BODY-HLD local drive path in the vehicle HARA; the ASIL A SEooC assumption is provisional.
- Confirm which headlamp channels remain driven by a hardware limp-home line and which rely on driver-IC failsafe defaults.
- Confirm the exact LED module current, inrush and thermal limits to replace the illustrative cold/warm lamp thresholds.
- Confirm whether UDS diagnostics on the LIN variant are carried as UDSonLIN through the BCM master or on CAN FD only.
- Confirm matrix/AFS pattern source and the safe fallback pattern content under SOTIF analysis.

## Reality Cross-Check

| Claim / value | Reality / source | Notes |
|---|---|---|
| 12 V automotive ECUs operate over 9-16 V with defined transients | ISO 16750-2:2023 functional class C ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Normative standard; 6.5 V keep-alive and 18 V cut-off are (illustrative) |
| Dipped-beam automatic activation response limit and lamp installation rules | UN R48 Annex 13 and installation requirements ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); UN R148/R149 device regulations ([UNECE R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25) | Standard; 300 ms ECU target is (illustrative) and stricter than the legal 2 s |
| Multi-channel LED drivers provide PWM, open/short detection and failsafe defaults | TI TPS92664-Q1 16-channel LED matrix manager with 10-bit PWM, LED open/short detection, die temperature and EEPROM failsafe defaults, ISO 26262 documentation up to ASIL B (vendor: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) | Vendor claim; device-class example, not a selected part |
| High-side MOSFET drivers support lamp PWM and logic-pin limp-home | onsemi NCV7755 octal high-side driver with on-chip PWM and limp-home mode for two channels via logic pins (vendor: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) | Vendor claim; pin mapping is (illustrative) |
| LED open-load diagnosis needs blanking and LED-specific thresholds | TI SLVAG33 open-load detection application guide (vendor: [TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25); TI TIDA034 BCM open-load and limp-home reference (vendor: [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25) | Vendor claim; supports PP-BODY-002 false-DTC avoidance |
| Functional safety, SOTIF, cybersecurity and update processes apply | ISO 26262-3:2018 ([ISO](https://www.iso.org/standard/68385.html), accessed 2026-12-25), ISO 21448:2022 ([ISO](https://www.iso.org/standard/77490.html), accessed 2026-12-26), ISO/SAE 21434:2021 ([ISO](https://www.iso.org/standard/70918.html), accessed 2026-12-25), UN R155 ([UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25), UN R156 ([UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25), ISO 24089:2023 ([ISO](https://www.iso.org/standard/77796.html), accessed 2026-12-25) | ASIL A local path is (assumption), not a claimed certified rating |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 2 | UNECE 1958 Agreement, addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> | 2026-12-25 |
| 3 | ISO 26262-3:2018, Concept phase | <https://www.iso.org/standard/68385.html> | 2026-12-25 |
| 4 | ISO 26262-4:2018, Product development at the system level | <https://www.iso.org/standard/68386.html> | 2026-12-25 |
| 5 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-26 |
| 6 | ISO/SAE 21434:2021, Cybersecurity engineering | <https://www.iso.org/standard/70918.html> | 2026-12-25 |
| 7 | ISO 14229-1:2026, UDS application layer | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 8 | ISO 14229-7:2022, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 9 | ISO 15765-2, Diagnostic communication over CAN | <https://www.iso.org/standard/66574.html> | 2026-12-25 |
| 10 | ISO 11898-2:2016, CAN high-speed physical layer | <https://www.iso.org/standard/67244.html> | 2026-12-25 |
| 11 | ISO 17987-1:2025, LIN general information | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 12 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 13 | ISO 24089:2023, Software update engineering | <https://www.iso.org/standard/77796.html> | 2026-12-25 |
| 14 | UN Regulation No. 155, cyber security and CSMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> | 2026-12-25 |
| 15 | UN Regulation No. 156, software update and SUMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> | 2026-12-25 |
| 16 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> | 2026-12-25 |
| 17 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 18 | TI TPS92664-Q1 16-channel LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> | 2026-12-25 |
| 19 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> | 2026-12-25 |
| 20 | TI SLVAG33 open-load detection guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> | 2026-12-25 |
| 21 | TI TIDA034 open-load detection and limp home (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> | 2026-12-25 |
| 22 | Exterior lighting function page (repository) | [exterior-lighting.md](../../book/02-domains/body/03-functions/exterior-lighting.md) | 2026-12-26 |
| 23 | Exterior lighting deep dive (repository) | [exterior-lighting.md](../../book/02-domains/body/deep-dives/exterior-lighting.md) | 2026-12-26 |
| 24 | Body diagnostics DTC catalogue (repository) | [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) | 2026-12-26 |
| 25 | ADR-006 vehicle/variant/network layers (repository) | [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) | 2026-12-26 |
