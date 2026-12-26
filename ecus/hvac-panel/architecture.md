# ECU-BODY-HVAC Software Architecture

**ECU ID:** ECU-BODY-HVAC
**Document scope:** Panel HMI, blower and flap actuator interfaces, CAN/LIN network allocation, power modes, SWC partitioning
**Status:** Draft (illustrative values labelled; 2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

**Related pages:** [README](README.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), [level-chain.md](level-chain.md), [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md).

## 1. Architectural Overview

ECU-BODY-HVAC implements the body-domain climate panel and climate request function. In the reference allocation, the ECU hosts three application SWCs (`SWC-HVAC-HMI`, `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG`) over an AUTOSAR Classic RTE/VFB, with BSW services for LIN/CAN communication, diagnostics, NVM, watchdog and I/O hardware abstraction. The integrated variant additionally owns the blower power stage and flap actuator drivers; the split variant sends `ClimateReq` over LIN to a separate air-handling controller and receives status/feedback back. Both variants are **(illustrative)** OEM architecture choices; the allocation assumption is stated in [README](README.md) Section 1.

The architecture preserves a hardware-safe airflow path: on loss of valid control or on detected actuator/blower fault, the output default commands windshield distribution, fresh-air intake and maximum blower PWM in open loop while removing compressor and PTC requests where pressure/thermal inputs are invalid (`REQ-BODY-CLI-004`, `REQ-BODY-CLI-009`; illustrative safe state pending HARA).

```mermaid
flowchart LR
    subgraph USERDOM["Panel and cabin"]
        ENC["Encoder and button matrix"]
        DISP["Display and backlight LED"]
        SENS["Cabin temp, humidity, PM2.5, pressure"]
    end
    subgraph ECU["ECU-BODY-HVAC (AUTOSAR Classic)"]
        HMI["SWC-HVAC-HMI"]
        CTRL["SWC-HVAC-CTRL"]
        DIAG["SWC-HVAC-DIAG"]
        RTE["RTE / VFB"]
        BSW["BSW: Com, LinIf, CanIf, Dcm, Dem, NvM, WdgM, IoHwAb"]
        MCAL["MCAL: DIO, ADC, PWM, SPI, GPT, LIN, CAN"]
    end
    subgraph NET["Network and actuators"]
        BCM["BCM / ZCU gateway (LIN master, CAN FD)"]
        BLOW["Blower PWM + tach + current"]
        FLAP["Blend, mode, recirc flap actuators + position"]
        HVAC["Compressor and HV PTC (LIN / CAN FD)"]
        CLUS["Cluster / CDC telltale"]
    end
    ENC --> MCAL
    MCAL --> RTE
    RTE --> HMI
    HMI -->|"HmiRequest"| RTE
    RTE --> CTRL
    SENS --> MCAL
    MCAL --> DIAG
    DIAG -->|"Validity and fault flags"| RTE
    CTRL -->|"ClimateReq and WarnReq"| RTE
    RTE --> HMI
    HMI --> MCAL
    MCAL --> DISP
    RTE --> BSW
    BSW --> MCAL
    MCAL <-->|"LIN 2.x / CAN FD"| BCM
    BCM <-->|"VehState, HV state, auth, UDS"| CTRL
    BCM --> CLUS
    CTRL -->|"Blower and flap requests"| DIAG
    DIAG --> MCAL
    MCAL --> BLOW
    MCAL --> FLAP
    CTRL -->|"Compressor and PTC requests"| BSW
    BSW --> MCAL
    MCAL <-->|"LIN / CAN FD"| HVAC
    BLOW -->|"Tach and current"| MCAL
    FLAP -->|"Position feedback"| MCAL
    HVAC -->|"Feedback"| MCAL
    BCM -->|"Safe-state hardware enable"| MCAL
```

**Reading the diagram.** The RTE isolates the three SWCs; `SWC-HVAC-DIAG` owns plausibility and failure flags that gate `SWC-HVAC-CTRL` outputs before the BSW/MCAL actuator path. Blower and flap feedback closes the loop back into `SWC-HVAC-DIAG`. In the split variant the paths from `MCAL` to `BLOW` and `FLAP` terminate at the LIN/CAN boundary and the feedback arrives as network frames instead. The hardware safe-state enable from the BCM or board supervisor is independent of application tasks (illustrative).

## 2. SWC Inventory and Responsibilities

| SWC | Primary responsibility | Key inputs | Key outputs | ASIL (illustrative) |
|---|---|---|---|---|
| [SWC-HVAC-HMI](swcs/SWC-HVAC-HMI.md) | Encoder/button scan and debounce, display rendering, backlight dimming, rear-zone lock, warning telltales, panel frame generation | Encoder quadrature, button matrix, ambient light, `HvacStatus`, `WarnReq` | `HmiRequest`, display/backlight commands, `PanelStatus`, telltales | QM |
| [SWC-HVAC-CTRL](swcs/SWC-HVAC-CTRL.md) | Setpoint and zone arbitration, AUTO/manual state, defrost/demist, recirculation timer, blower/flap/compressor/PTC requests, preconditioning interlocks | `HmiRequest`, `SensorValid`, `VehState`, `HVState`, `WarnReq` | `BlowerReq`, `FlapReq`, `CompressorReq`, `PtcReq`, `HvacStatus`, `WarnReq` | ASIL A (defrost/fail-safe path), QM (comfort) |
| [SWC-HVAC-DIAG](swcs/SWC-HVAC-DIAG.md) | Blower/flap stall detection, sensor plausibility, E2E and timeout supervision, DTC/UDS handling, secured actuator tests | `BlowerFb`, `FlapFb`, raw sensor data, LIN/CAN frames, UDS requests | `SensorValid`, `FaultFlags`, DTC/Dem events, `DiagAuth`, safe-state latch | ASIL A (fail-safe), QM (diagnostics) |

BSW modules used: `Com`, `LinIf`/`LinSM`/`LinTp`, `CanIf`/`CanNm`, `Dcm`, `Dem`, `FiM`, `NvM`, `WdgM`, `WdgIf`, `IoHwAb`, `Adc`, `Pwm`, `Dio`, `Gpt`, `Spi`/`I2C`, `OS`, `RTE` ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25). LIN master scheduling is owned by the BCM; the panel ECU is a LIN slave in the baseline.

## 3. Interface Summary

### 3.1 Interface catalogue

| Interface ID | Name | Direction / Medium | Signals / Content | Period / Timeout (illustrative) | Validity mechanism |
|---|---|---|---|---|---|
| `IF-HVAC-HMI-001` | `PanelInput` | In / DIO + quadrature | Setpoint delta, AUTO, A/C, mode, blower step, front/rear DEFROST, recirc, rear lock | 5 ms scan, 20-50 ms debounce | Stuck-input timer, dual-edge quadrature error |
| `IF-HVAC-HMI-002` | `DisplayBacklight` | Out / SPI + PWM | Setpoint, ambient temp, mode/blower/AUTO/DEFROST icons, fault telltale, dimming level | 50-100 ms update | Display init check, backlight current feedback |
| `IF-HVAC-HMI-003` | `HmiCmd` / `PanelStatus` | Bi-dir / LIN 2.x | Front/rear panel requests, rear-lock state, key illumination request, panel health | 100 ms event/cyclic, heartbeat 1 s, 200 ms supervision | Rolling counter + checksum; timeout fallback per `REQ-BODY-SYS-020` |
| `IF-HVAC-CTRL-001` | `VehState` / `HVState` | In / CAN FD (variant: LIN via BCM) | Speed, gear/Park, IGN, door lock, HV SoC, HV available power, HV isolation/interlock, powertrain availability | 20-100 ms cyclic, 200 ms default supervision | E2E profile with counter and CRC; timeout safe state |
| `IF-HVAC-CTRL-002` | `SensorData` | In / LIN + ADC | Cabin temp, ambient temp, humidity/fogging, PM2.5, refrigerant high-pressure | 100-500 ms cyclic | Range, stuck-signal, rate-of-change, cross-plausibility |
| `IF-HVAC-CTRL-003` | `BlowerDrv` / `BlowerFb` | Out/In / PWM + tach + ADC | Blower duty (0-100 %), tach pulses, motor current, supply voltage | 10 ms control, stall detect <= 2 s | Open/short/stall current and tach deviation |
| `IF-HVAC-CTRL-004` | `FlapDrv` / `FlapFb` | Out/In / Stepper or DC H-bridge + ADC | Blend, mode and recirculation target/actual position, end-stop flag, actuator current | 10 ms control, stall detect <= 5 s | Position deviation, end-stop and over-current |
| `IF-HVAC-CTRL-005` | `CompressorReq` / `PtcReq` + feedback | Bi-dir / LIN or CAN FD | Compressor speed/torque request, PTC power request and outlet temp target, actual speed/power/temp, pressure | 100 ms, request removal <= 100 ms on fault | Counter/checksum, pressure window, HV interlock |
| `IF-HVAC-DIAG-001` | `UdsChannel` | Bi-dir / LIN (UDSonLIN) or DoCAN | UDS 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E, 0x85 | Event-driven | Session and SecurityAccess gating, standstill check |
| `IF-HVAC-DIAG-002` | `BswDiag` | Internal / RTE-BSW | `Dem_SetEventStatus`, `Dcm_GetSesCtrlType`, `NvM_ReadBlock`/`WriteBlock`, `WdgM_CheckpointReached` | Event / 100 ms slice | Return-code handling, watchdog supervision |

### 3.2 LIN frame budget and signal ownership

The baseline LIN sub-bus runs at 19.2 kbit/s maximum per [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) and [Wikipedia: Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network) (accessed 2026-12-25); schedule selection is an **(illustrative)** OEM decision.

| Frame (illustrative) | Publisher -> Subscriber | Cycle (illustrative) | Owned interfaces |
|---|---|---|---|
| `HmiCmd` | HVAC panel -> BCM / HVAC controller | 100 ms + event | `IF-HVAC-HMI-003` |
| `PanelStatus` | HVAC panel -> BCM | 500 ms | `IF-HVAC-HMI-003` |
| `VehState` | BCM -> HVAC panel | 100 ms | `IF-HVAC-CTRL-001` |
| `SensorData` | Sensor node / BCM -> HVAC panel | 200 ms | `IF-HVAC-CTRL-002` |
| `CompressorFb` / `PtcFb` | Compressor / PTC node -> HVAC controller | 100 ms | `IF-HVAC-CTRL-005` |
| `WarnReq` | HVAC controller -> BCM / cluster | 200 ms + event | `IF-HVAC-CTRL-001` |

All cyclic frames carry a 4-bit rolling counter and checksum (illustrative E2E pattern). A missing `HmiCmd` heartbeat for 1 s stores `U0164-87` and holds the last valid setpoint and mode (`REQ-BODY-CLI-010`, `SCN-BODY-CLI-004`).

## 4. Scheduling and Task Model

| Task / Runnable | Period (illustrative) | WCET budget (illustrative) | Criticality | Primary SWC |
|---|---|---|---|---|
| `Encoder_Capture` ISR | Event (quadrature edge) | < 20 us | QM | `SWC-HVAC-HMI` |
| `Hmi_Scan` | 5 ms | <= 0.5 ms | QM | `SWC-HVAC-HMI` |
| `Control_Calc` and `Actuator_Cmd` | 10 ms | <= 1.5 ms | ASIL A (defrost/fail-safe path) | `SWC-HVAC-CTRL` |
| `Stall_Sensor_Plaus` | 10-20 ms | <= 1.0 ms | ASIL A / QM | `SWC-HVAC-DIAG` |
| `Display_Update` and `Backlight_Dim` | 50 ms | <= 1.5 ms | QM | `SWC-HVAC-HMI` |
| `Status_Tx` and `Nvm_Slice` | 100 ms | <= 2.0 ms | QM | `SWC-HVAC-HMI`, `SWC-HVAC-DIAG` |
| `Dem_Debounce` and `Diag_Tx` | 100 ms / event | <= 1.0 ms | QM | `SWC-HVAC-DIAG` |

Actuator command update at least every 100 ms satisfies `REQ-BODY-CLI-001`; a 10 ms control task gives margin for the 1 s defrost entry and <= 100 ms compressor removal budgets in `REQ-BODY-CLI-004` and `REQ-BODY-CLI-006`. No blocking NVM write occurs in the 10 ms control or fail-safe path; NVM uses A/B blocks with CRC (illustrative). WCET, stack and CPU-load figures are **(illustrative)** engineering budgets to be confirmed by timing analysis on target hardware.

## 5. Memory and Resource Allocation

| Resource | Budget (illustrative) | Allocation / protection |
|---|---|---|
| Flash | 128-512 KB depending on variant | Application SWCs, BSW, calibration set, CRC-protected NVM emulation |
| RAM | 16-64 KB depending on variant | Static SWC state, ring buffers for LIN/CAN frames, display frame buffer |
| Data flash / EEPROM | 4-32 KB | Dual A/B setpoint and calibration blocks with CRC-32 and sequence counter |
| Stack | <= 4 KB total (illustrative) | Fixed per-task stack, no recursion, no dynamic allocation in safety-related units |
| Watchdog | WdgM supervised + independent SBC watchdog | Hardware safe-state enable on timeout or undervoltage lockout |

Static allocation, bounded loops, explicit initialisation and dual-inverted safety storage follow [MISRA C:2025](https://misra.org.uk/product/misra-c2025/) and ISO 26262-6 Annex D/E practice (accessed 2026-12-25); the concrete code-level pattern is in [level-chain.md](level-chain.md).

## 6. Startup, Shutdown, and Power Mode Integration

1. **Wake:** local panel activity, LIN/CAN wake frame, or authenticated preconditioning request; transceiver and SBC wake the MCU.
2. **Startup self-test:** MCU/clock/RAM init, NVM dual-copy CRC selection, display init, sensor ADC window check, LIN/CAN stack start; actuator outputs remain inhibited until `VehState` and `HVState` are valid (illustrative <= 2 s wake budget per `SCN-BODY-CLI-001`).
3. **Active:** AUTO or Manual regulation, display and backlighting active, periodic E2E and stall supervision.
4. **Preconditioning:** entered only with Park, IGN OFF, doors locked, SoC >= 20 % (illustrative), no HV isolation/interlock fault, and authenticated request; aborted on unlock, drive gear, HV fault or 30 min timeout (illustrative, `REQ-BODY-CLI-008`).
5. **Degraded / Fail-safe:** single invalid sensor or bus timeout triggers fallback; blower/flap stall or invalid pressure triggers the fail-safe airflow path and warning telltale.
6. **Shutdown to sleep:** remove all actuator requests, display and backlight off, LIN/CAN transceiver to sleep, confirm <= 100 uA target (illustrative).

Power-mode and timing detail is in [working-concept.md](working-concept.md) Sections 4 and 7.

## 7. Diagnostics and Error Handling Architecture

`SWC-HVAC-DIAG` centralises detection and reporting. It receives raw blower/flap feedback and sensor values, applies debounce and plausibility, and publishes `SensorValid` and `FaultFlags` to `SWC-HVAC-CTRL` through the RTE so that invalid data can never drive an actuator command. Demonstration of fault reaction is in [working-concept.md](working-concept.md) Section 8 and [requirements-trace.md](requirements-trace.md).

- **Blower:** open circuit, short to ground, stall and tach/current deviation within 2 s (illustrative, `B1D40-11`, `B1D40-13`, `B1D40-96`).
- **Flaps:** blend/mode/recirculation stall or feedback deviation within 5 s (illustrative, `B1D41-11`, `B1D41-13`, `B1D41-62`), re-homed by UDS 0x31 after repair.
- **Sensors:** cabin/humidity/PM2.5/pressure range, stuck and cross-plausibility checks (`B1D42-62`, `B1D44-62`, `B1D45-11`, `B1D45-13`, illustrative).
- **Network:** `U0164-87` after 1 s missing panel heartbeat, `U0100-87` on powertrain CAN timeout (illustrative, from [Body DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md)).
- **UDS:** 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x14 ClearDiagnosticInformation, 0x2E WriteDataByIdentifier, 0x2F InputOutputControlByIdentifier and 0x31 RoutineControl are gated by extended session, SecurityAccess 0x27 or authenticated 0x29, standstill and a 30 s actuator-test limit (illustrative, [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25).

## 8. Safety and Security Architecture

Freedom from interference between QM HMI/diagnostic comfort paths and the ASIL A defrost/fail-safe path is achieved by RTE port gating, dedicated 10 ms scheduling with bounded WCET, independent watchdog/supply supervision, and hardware-default safe outputs. The `SWC-HVAC-DIAG` validity flags are the single gate for `SWC-HVAC-CTRL` actuator requests; a watchdog or supply reset forces the hardware safe airflow state without relying on application software ([ISO 26262:2018](https://www.iso.org/standard/68383.html), accessed 2026-12-25).

For security, the BCM/gateway filters telematics-originated preconditioning requests and enforces cryptographic authentication; the panel ECU verifies counter/checksum and physical interlocks at the LIN/CAN boundary. UDS writes and actuator overrides require 0x27 or 0x29 authentication, and rejected attempts are logged (illustrative). Requirements are in [level-chain.md](level-chain.md), group `Security Requirements (ISO/SAE 21434)`.

## 9. Traceability

| Architecture element | Upstream body requirements | Body scenarios | Local requirements |
|---|---|---|---|
| `SWC-HVAC-HMI` | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | `REQ-HVAC-HMI-001..010` |
| `SWC-HVAC-CTRL` | `REQ-BODY-CLI-001..009` | `SCN-BODY-CLI-001..005` | `REQ-HVAC-CTRL-001..014` |
| `SWC-HVAC-DIAG` | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-002..005` | `REQ-HVAC-DIAG-001..010` |
| `IF-HVAC-HMI-003`, `IF-HVAC-CTRL-001` | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-010`, `REQ-BODY-SYS-020` | `SCN-BODY-CLI-004` | `REQ-HVAC-CTRL-012`, `REQ-HVAC-DIAG-004` |
| `IF-HVAC-CTRL-003`, `IF-HVAC-CTRL-004` | `REQ-BODY-CLI-009` | `SCN-BODY-CLI-003` | `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-DIAG-001`, `REQ-HVAC-DIAG-002` |

Full bidirectional allocation is in [requirements-trace.md](requirements-trace.md); DOM-to-code chains are in [level-chain.md](level-chain.md) (`CH-HVAC-001` to `CH-HVAC-004`).

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| AUTOSAR Classic RTE/VFB and BSW modules provide the standard partitioning for body ECU software | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) | Standard; accessed 2026-12-25. Specific module set and 5/10/20/50/100 ms task periods are **(illustrative)** |
| LIN 2.x / ISO 17987 is a single-master sub-bus with checksums; CAN FD is specified in ISO 11898-1:2024 | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 11898-1:2024](https://www.iso.org/standard/86384.html); [Wikipedia: Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network) | Standards / secondary source; accessed 2026-12-25. Frame IDs, cycles and 200 ms / 1 s timeouts are **(illustrative)** |
| Automotive HVAC control modules integrate multi half-bridge flap drivers and blower drivers with diagnostics | [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control) | Vendor claim; accessed 2026-12-25. Supports the integrated-variant interface model; driver IC not specified |
| ISO 14229-1 defines UDS services and UDSonLIN is standardised in ISO 14229-7; DoCAN transport in ISO 15765-2 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html); [ISO 15765-2:2024](https://www.iso.org/standard/84211.html) | Standards; accessed 2026-12-25. DTC hex codes, 30 s actuator-test cap and security level assignment are **(illustrative)** |
| ISO 26262:2018 supplies safety goals, TSRs/TSRs and freedom-from-interference practice; MISRA C:2025 guides safety-related C | [ISO 26262:2018](https://www.iso.org/standard/68383.html); [MISRA C:2025](https://misra.org.uk/product/misra-c2025/) | Standards; accessed 2026-12-25. Provisional ASIL A and WCET/RAM budgets are **(illustrative)** |

## References

1. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
2. [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
3. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) - accessed 2026-12-25.
4. [Wikipedia - Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network) - accessed 2026-12-25.
5. [Infineon - HVAC control module](https://www.infineon.com/application/automotive-hvac-control) - accessed 2026-12-25.
6. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
7. [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
8. [ISO 15765-2:2024](https://www.iso.org/standard/84211.html) - accessed 2026-12-25.
9. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
10. [MISRA C:2025](https://misra.org.uk/product/misra-c2025/) - accessed 2026-12-25.
11. [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md).
12. [Body DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md).
