# ECU-BODY-HLD Software and Hardware Architecture

**ECU:** ECU-BODY-HLD (headlamp driver ECU)  
**Companion pages:** [README.md](README.md) - catalogue entry, variants and safety assumptions; [working-concept.md](working-concept.md) - operating modes, warm/cold lamp, failure detection and limp-home; [requirements-trace.md](requirements-trace.md) - traceability matrix; [level-chain.md](level-chain.md) - vehicle-to-code chains.  
**Status:** Draft (working baseline, 2026-12-26). All numeric thresholds not cited from a public standard are *(illustrative)* or *(assumption)*.  
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Architecture Overview and Context

ECU-BODY-HLD is a local headlamp power-and-control ECU placed in or near the headlamp housing. The BCM remains the sole lighting arbitration owner: it interprets the light switch and automatic light control request and sends headlamp mode requests over the baseline LIN-Light sub-bus or the CAN FD variant. ECU-BODY-HLD converts those requests into regulated MOSFET/LED driver channel setpoints, supervises channel health and reports channel state and faults back to the BCM.

The software is partitioned into two application SWCs plus a Complex Device Driver (CDD):

- [SWC-HL-BEAM](swcs/SWC-HL-BEAM.md) - low/high beam, DRL and front position lamp control, soft-start/fade, voltage compensation, high-beam inhibit, matrix segment fallback and limp-home sequencing (`REQ-HLD-BEAM-001..010`).
- [SWC-HL-DIAG](swcs/SWC-HL-DIAG.md) - open-load and short-circuit detection, thermal derating/shutdown, supply-window gating, Dem/DTC reporting, UDS support, EOL test and node identity verification (`REQ-HLD-DIAG-001..010`).
- **Headlamp Control CDD** - the only software unit allowed to write PWM, current-setpoint, MOSFET enable and matrix segment registers. It arbitrates channel ownership with fixed priority: safe state > thermal/electrical shutdown cap > limp-home path > BEAM safety lamps > DRL/position > time-limited diagnostic override.

AUTOSAR Classic Platform ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25) provides the runtime for the HLD-CAN-MATRIX and HLD-ZONAL variants; the HLD-LIN-BASE variant may use a minimal AUTOSAR/bare-metal stack where the simplified hardware baseline and QM/ASIL A decomposition allow it (assumption). The CDD exists because timing-critical current regulation, blanking-window sampling and hardware limp-home supervision are not covered by standard MCAL drivers.

**Architecture context constraints:** UN R48 installation and UN R148/R149 device rules define the lamp-level envelope ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25), while ISO 16750-2:2023 code C defines the 9-16 V electrical operating window ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25). Canonical upstream requirements are `REQ-BODY-EXT-011..045` and cross-cutting `REQ-BODY-SYS-005`, `-020`, `-021`, `-023`.

## 2. Hardware Block Diagram and Channel Map

```mermaid
flowchart LR
    subgraph EXT["External context"]
        BCM["BCM lighting arbitration"]
        KL30["KL30 battery and ground"]
        LAMP["Headlamp LED modules"]
    end
    subgraph NET["Communication and supervision"]
        LIN["LIN transceiver ISO 17987"]
        CAN["CAN FD transceiver ISO 11898"]
        SBC["SBC PMIC watchdog and wake"]
    end
    subgraph CTRL["MCU and safety logic"]
        MCU["MCU core lockstep in ASIL variants"]
        CDD["Headlamp Control CDD"]
        LIMP["Discrete limp-home gate"]
    end
    subgraph PWR["Power stage and sensing"]
        CC["Constant-current buck MOSFET drivers"]
        HS["High-side MOSFET switches"]
        SENSE["Shunt current sense and ADC"]
        THERM["Board NTC and driver die temp"]
    end
    BCM -->|"IF-BCM-LIGHT-001 LIN baseline"| LIN
    BCM -->|"CAN FD variant with E2E"| CAN
    LIN --> MCU
    CAN --> MCU
    KL30 --> SBC
    KL30 --> CC
    KL30 --> HS
    SBC -->|"5 V and 3.3 V rails"| MCU
    SBC -->|"watchdog and reset"| MCU
    MCU --> CDD
    CDD --> CC
    CDD --> HS
    CC -->|"CH1 low beam and CH2 high beam"| LAMP
    CC -->|"CH5 to CHn matrix segments"| LAMP
    HS -->|"CH3 DRL and CH4 front position"| LAMP
    LAMP --> SENSE
    SENSE --> MCU
    THERM --> MCU
    BCM -->|"hardware limp-home enable"| LIMP
    SBC -->|"fail-safe enable"| LIMP
    LIMP -->|"bypass gate"| CC
    LIMP -->|"bypass gate"| HS
```

**Channel allocation (illustrative; confirm with LED module and driver datasheets)**

| Channel | Load | Output stage | Nominal current (illustrative) | Diagnostics |
|---|---|---|---|---|
| CH1 | Left low beam LED string | N-channel MOSFET constant-current buck with PWM dimming | 1.5-2.0 A at 12 V | Shunt current, open load, short to ground/battery, overcurrent |
| CH2 | Left high beam LED string | N-channel MOSFET constant-current buck with PWM dimming | 1.8-2.5 A at 12 V | Shunt current, open load, short, overcurrent |
| CH3 | Left DRL LED string | High-side MOSFET switch with PWM current regulation | 0.6-0.9 A at 12 V | Shunt current, open load, short, overcurrent |
| CH4 | Front position LED string | High-side MOSFET switch with PWM dimming | 0.2-0.4 A at 12 V | Shunt current, open load, short, overcurrent |
| CH5..CHn | Matrix/AFS segments (variant only) | Multi-channel constant-current LED matrix manager over SPI/UART | 8-16 channels, 50-300 mA each (illustrative) | Per-segment open/short flag, die temperature |

A right-hand headlamp uses the same ECU type with mirrored channel identity established during LIN node discovery / variant coding (`REQ-BODY-EXT-031`, `REQ-BODY-EXT-045`). Example device classes referenced for feasibility are a 16-channel automotive LED matrix manager with 10-bit PWM and EEPROM failsafe defaults (vendor: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) and an octal high-side driver with on-chip PWM and logic-pin limp-home (vendor: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25). These are device-class examples, not selected parts.

## 3. Power Supply, Pin and Resource Allocation

| Resource | Baseline HLD-LIN-BASE (illustrative) | Matrix/CAN variant HLD-CAN-MATRIX (illustrative) | Purpose |
|---|---|---|---|
| KL30 input | Direct to buck and high-side stages; reverse-polarity and load-dump protection | Same, with higher-current path sizing | Lamp power and standby rail |
| SBC/PMIC | 5 V / 3.3 V buck, watchdog, wake and undervoltage reset | Same plus fail-safe output pin | MCU supply, reset, watchdog, limp-home gate |
| Communication | 1 LIN controller + transceiver (ISO 17987) | 1 CAN FD controller + transceiver (ISO 11898) and optional LIN | `IF-BCM-LIGHT-001/002` logical content, UDS |
| LED driver control | 4 PWM + 4 enable DIO, SPI to constant-current device | 8-12 PWM, SPI/UART to matrix manager | Channel setpoints and segment patterns |
| Analog feedback | 4-6 ADC inputs (shunt amplifiers, KL30 divider, NTC) | 8-12 ADC inputs including driver die temperature | Open/short, thermal derating, supply gating |
| Digital feedback | 2-4 DIO fault flags | 4-8 DIO fault flags and limp-home status | Fast fault capture into CDD ISR |
| Debug | SWD/JTAG, secured | SWD/JTAG, secured | Programming and EOL; locked in series life |

Supply classification (illustrative, aligned with `REQ-BODY-EXT-026`, `REQ-BODY-EXT-032`, `REQ-BODY-SYS-006`): operating window 9-16 V (ISO 16750-2:2023 code C), diagnostic-freeze below 9 V during cold crank and above 16 V during load dump, keep-alive threshold 6.5 V, and hardware output cut-off below 6.5 V or above 18 V. SLEEP quiescent target <= 100 uA at 12 V and 23 degC. Harness, fuse and PCB copper must be sized from the measured worst-case simultaneous lamp current; the figures in section 2 are estimates only.

## 4. Interface Catalogue

| Interface ID | Name | Direction | Type / data | Period / trigger | Safety / integrity |
|---|---|---|---|---|---|
| `IF-HLD-BEAM-001` | `BcmHeadlampModeReq` | Required | Low beam, high beam, DRL, position, AFS pattern enable bitfield | Event + 20 ms cyclic (illustrative) | LIN checksum or CAN FD E2E CRC/counter/data ID; 100 ms timeout (illustrative) |
| `IF-HLD-BEAM-002` | `BcmHighBeamInhibit` | Required | Boolean inhibit + ambient condition validity | Event + 20 ms cyclic | Validity flag and E2E; inhibit overrides high beam |
| `IF-HLD-BEAM-003` | `SupplyVoltage` / `PowerMode` | Required | KL30 mV and power-mode enum | 20 ms cyclic | Range check; used for compensation and safe-state gating |
| `IF-HLD-BEAM-004` | `BeamCfgNvM` | Required | CRC-protected channel map and calibration mirror | Startup + NvM change | CRC fallback to safe default coding |
| `IF-HLD-BEAM-005` | `LampChCtrl` | Provided | Per-channel PWM duty, current setpoint, ramp step | 10 ms | CDD writes only after E2E, supply, derating and fault-mask checks |
| `IF-HLD-BEAM-006` | `HeadlampStateReport` | Provided | Actual channel state, measured current, duty, limp-home flag | 20 ms / 100 ms on `IF-BCM-LIGHT-002` | E2E-protected on CAN FD variant |
| `IF-HLD-BEAM-007` | `LimpHomeCtrl` | Provided | Discrete limp-home gate request and status | Event | Dual-inverted enable word in CDD |
| `IF-HLD-DIAG-001` | `ChCurrentFeedback` | Required | Per-channel filtered current in mA | 10 ms / 20 ms | ADC plausibility and range checks |
| `IF-HLD-DIAG-002` | `DriverFaultFlag` / `DieTemp` / `BoardNtc` | Required | Latched hardware fault bits and temperatures | 10 ms / 20 ms | ISR latch plus task confirmation |
| `IF-HLD-DIAG-003` | `SupplyVoltageDiag` | Required | KL30 mV filtered for diagnostic gating | 20 ms | Freeze outside 9-16 V window (illustrative) |
| `IF-HLD-DIAG-004` | `DiagEventDem` | Provided | Debounced event ID, status and freeze frame | Event | AUTOSAR Dem/FiM per [AUTOSAR SWS Dem R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25) |
| `IF-HLD-DIAG-005` | `FaultStatusBroadcast` | Provided | Per-channel fault mask and thermal status | 20 ms | Consumed by BEAM for fault containment |
| `IF-HLD-DIAG-006` | `DeratingCmd` / `ChannelShutdownCmd` | Provided | Current ceiling percentage and channel disable mask | 20 ms | Highest arbitration priority in CDD |
| `IF-HLD-DIAG-007` | `UdsDiagCtrl` | Required / Provided | Dcm service requests, DID/RID data, security state | Event | SecurityAccess 0x27 / Authentication 0x29 interlock |
| `IF-HLD-DIAG-008` | `NodeIdentityStatus` | Provided | LIN logical address, position identity, lock state | Startup + event | Address-dependent outputs held off until verified |

External bus frames are the canonical BCM interfaces `IF-BCM-LIGHT-001` (lamp requests) and `IF-BCM-LIGHT-002` (lamp status and fault feedback), documented in [bcm/architecture.md](../bcm/architecture.md) and [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md). `IF-HLD-*` IDs above are internal ECU ports.

## 5. Software Architecture, Scheduling and Memory

```mermaid
flowchart TD
    subgraph BSW["AUTOSAR Classic BSW"]
        COM["Com / CanIf / CanTp / LinIf / LinSM"]
        DCM["Dcm"]
        DEM["Dem / FiM"]
        NVM["NvM"]
        WDGM["WdgM / Wdg"]
        IO["IoHwAb / Adc / Pwm / Dio / Spi / Gpt"]
    end
    RTE["AUTOSAR RTE and VFB ports"]
    subgraph APP["Application layer"]
        BEAM["SWC-HL-BEAM ASIL A assumed"]
        DIAG["SWC-HL-DIAG ASIL A / QM assumed"]
    end
    CDD["Headlamp Control CDD priority arbiter"]
    ISR["Hardware fault ISR"]
    BSW --> RTE
    RTE --> BEAM
    RTE --> DIAG
    BEAM <-->|"IF-HLD-BEAM-005, IF-HLD-DIAG-005"| DIAG
    DIAG -->|"IF-HLD-DIAG-006 derating and shutdown"| CDD
    BEAM -->|"IF-HLD-BEAM-005 lamp setpoints"| CDD
    ISR -->|"fault flags"| DIAG
    CDD --> IO
    DIAG -->|"IF-HLD-DIAG-004"| DEM
    DIAG <-->|"IF-HLD-DIAG-007"| DCM
    BEAM <-->|"IF-HLD-BEAM-004"| NVM
    WDGM -->|"supervision"| APP
```

| Task / unit | Period (illustrative) | Responsibility | WCET budget (illustrative) | RAM / stack (illustrative) |
|---|---|---|---|---|
| `OsTask_HldFast` | 10 ms | CDD PWM ramp, voltage compensation, E2E/timeout check, ISR-debounced fault gate | <= 2 ms | <= 1 KB |
| `OsTask_Beam` | 20 ms | `HldBeam_MainFunction` mode state, high-beam inhibit, matrix fallback | <= 3 ms | <= 2 KB |
| `OsTask_Diag` | 20 ms | `HldDiag_MainFunction` open/short debounce, thermal curve, Dem reporting | <= 4 ms | <= 3 KB |
| `OsTask_Slow` | 100 ms | Status report, NvM storage, voltage filtering, aging | <= 5 ms | <= 1 KB |
| `Hld_FaultIsr` | Event | Latch driver fault pins and overcurrent comparators | <= 20 us | <= 128 B |

No dynamic memory allocation is permitted in safety-related units; all lookup tables (thermal derating, voltage compensation, LIN address map) are `static const` in Flash. ASIL-assumed BEAM/CDD/diagnostic-monitor runnables are separated from QM diagnostic/comfort runnables by MPU/OS partitioning (illustrative). Message integrity on the CAN FD variant follows AUTOSAR E2E profile protection ([AUTOSAR SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf), accessed 2026-12-25).

## 6. Startup and Shutdown

1. **Power-on:** KL30 applied; SBC/PMIC releases MCU reset after supply is inside the operating window; secured boot checks image signature and NvM coding CRC.
2. **Initialization (illustrative 100 ms):** MCAL/PWM/ADC/SPI init, LED driver failsafe default check, Dem/NvM/LinIf/CanIf init, CDD dual-inverted enable gate initialized to disabled, lamp outputs OFF.
3. **Identity and request validity:** on the LIN baseline, BCM-led node discovery assigns the logical address and position identity; address-dependent channels remain disabled until identity verification completes (illustrative 500 ms, `REQ-BODY-EXT-031`). On CAN FD, E2E CRC/counter/data ID and sender authorization are checked before actuation.
4. **Run:** first valid `IF-BCM-LIGHT-001` lamp request releases the CDD enable gate; cold-lamp soft-start ramps current to target (illustrative 100 ms ramp, 300 ms to full low-beam current).
5. **Shutdown / sleep:** on sleep command, fade outputs out, disable high beam and matrix segments first, write fault/lifetime data to NvM, park LED drivers in failsafe state, then enter MCU standby with wake sources armed (`REQ-BODY-EXT-025`, `REQ-BODY-EXT-044`).

## 7. Fault Handling Across Architecture Layers

| Fault | Detection layer | Reaction | Trace |
|---|---|---|---|
| Open load / LED string open | DIAG current sense outside window after blanking and debounce (illustrative 200 ms) | Isolate channel, publish `FaultStatusBroadcast`, request telltale via `IF-BCM-LIGHT-002`, keep other channels under BCM request | REQ-BODY-EXT-022, -033; REQ-HLD-DIAG-001 |
| Short to ground / battery / overcurrent | Hardware comparator latch + DIAG confirmation (illustrative 40 ms) | Immediate PWM disable of affected channel, Dem event, remaining channels available | REQ-BODY-EXT-033; REQ-HLD-DIAG-002 |
| Overtemperature | Board NTC / driver die temperature vs static const curve | Derate current to a critical-lamp floor (illustrative 30 %) then thermal shutdown with hysteresis and bounded retry | REQ-BODY-EXT-034; REQ-HLD-DIAG-004 |
| Command timeout / E2E or LIN checksum error | BEAM / CDD supervision (illustrative 100 ms timeout) | Enter defined fail-safe within 100 ms (illustrative); hardware limp-home path where configured | REQ-BODY-EXT-027, -032; REQ-HLD-BEAM-007, -008 |
| Supply below keep-alive / above cut-off | SBC and ADC supply monitor | Shed non-safety loads, freeze diagnostics outside 9-16 V, cut outputs below 6.5 V (illustrative) | REQ-BODY-EXT-026, -032 |
| Unauthorized diagnostic write / LIN re-addressing | Dcm security state and node identity check | Reject with negative response, log security event, keep address-dependent outputs locked | REQ-BODY-EXT-029, -045; REQ-HLD-DIAG-009 |

## 8. Open Questions

- Final hardware channel split between constant-current buck stages and high-side MOSFET switches after LED module selection.
- Exact blanking window, open-load threshold and thermal derating curve from the selected LED driver datasheet and lamp thermal simulation.
- Whether the hardware limp-home line originates from the BCM or the SBC fail-safe output in each vehicle variant.
- Confirmation of the ASIL A local drive path assumption and its interface to BCM safety supervision in the vehicle HARA.

## Reality Cross-Check

| Claim / value | Reality / source | Notes |
|---|---|---|
| AUTOSAR Classic BSW with CDD is a valid architecture for timing-critical lamp control | AUTOSAR Classic Platform ([AUTOSAR](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25) | Normative platform; CDD use is an engineering (assumption) |
| CAN FD E2E and LIN transports for body lamp nodes | ISO 11898-2:2016 ([ISO](https://www.iso.org/standard/67244.html), accessed 2026-12-25); ISO 17987-1:2025 ([ISO](https://www.iso.org/standard/85125.html), accessed 2026-12-25); AUTOSAR SWS E2ELibrary ([AUTOSAR](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf), accessed 2026-12-25) | Standard; topology per vehicle variant is (assumption) |
| 9-16 V operating window and transient requirements | ISO 16750-2:2023 code C ([ISO](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Standard; 6.5 V / 18 V thresholds are (illustrative) |
| LED matrix manager and high-side driver device classes | TI TPS92664-Q1 ([TI](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25); onsemi NCV7755 ([onsemi](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) | Vendor claim; channel numbers and currents are (illustrative) |
| Dem event and freeze-frame reporting | AUTOSAR SWS Diagnostic Event Manager R20-11 ([AUTOSAR](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25); ISO 14229-1:2026 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25) | Standard; DTC IDs are OEM-defined |
| Lighting installation and road-illumination regulation | UN R48 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); UNECE R141-R160 ([UNECE](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25) | Standard; ECU implements the control/feedback that supports type approval |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> | 2026-12-25 |
| 2 | AUTOSAR SWS E2ELibrary R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf> | 2026-12-25 |
| 3 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 4 | ISO 11898-2:2016, CAN high-speed physical layer | <https://www.iso.org/standard/67244.html> | 2026-12-25 |
| 5 | ISO 17987-1:2025, LIN general information | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 6 | ISO 14229-1:2026, UDS application layer | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 7 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 8 | UN Regulation No. 48, installation of lighting | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 9 | UNECE addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> | 2026-12-25 |
| 10 | TI TPS92664-Q1 LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> | 2026-12-25 |
| 11 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> | 2026-12-25 |
| 12 | BCM architecture (repository) | [architecture.md](../bcm/architecture.md) | 2026-12-26 |
| 13 | BCM lighting SWC (repository) | [SWC-BCM-LIGHT.md](../bcm/swcs/SWC-BCM-LIGHT.md) | 2026-12-26 |
