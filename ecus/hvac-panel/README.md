# ECU-BODY-HVAC: HVAC Control Panel and Climate Interface

**ECU ID:** ECU-BODY-HVAC
**Domain:** Body
**Folder:** `ecus/hvac-panel/`
**Status:** Draft (working baseline for review, 2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

**Related handbook pages:** [Climate Control](../../book/02-domains/body/03-functions/climate-control.md) (function page, `REQ-BODY-CLI-001..010`, `SCN-BODY-CLI-001..005`), [Body Domain README](../../book/02-domains/body/README.md), [Body ECUs and Components](../../book/02-domains/body/02-ecus-and-components.md), [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [Body Stakeholder Needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md), [Body DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [Body Diagnostic Services](../../book/02-domains/body/07-diagnostics/diagnostic-services.md), [ADR-006 Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ECU Catalogue](../README.md).

## 1. Role and Scope

ECU-BODY-HVAC is the HVAC control panel and climate interface ECU for the body domain. It reads driver and rear-passenger inputs (rotary encoder, push buttons, touch or resistive keypad variants), drives the panel display and backlighting, computes the climate request, and exchanges commands and status with the air-handling control path (blower, blend/mode/recirculation flap actuators, electric compressor and HV PTC heater). It also hosts panel-side diagnostics, fail-safe telltales, and UDS services.

**Allocation assumption (illustrative).** The body function page [Climate Control](../../book/02-domains/body/03-functions/climate-control.md) speaks of an "HVAC control unit" that applies front/rear panel requests received over LIN. In this reference allocation, `ECU-BODY-HVAC` integrates the panel HMI (`SWC-HVAC-HMI`), the climate request and control algorithm (`SWC-HVAC-CTRL`), and diagnostic supervision (`SWC-HVAC-DIAG`), and directly supervises the blower/flap and sensor interfaces in the integrated variant. Where an OEM splits the panel from the air-handling controller, `SWC-HVAC-HMI` remains in the panel ECU and `SWC-HVAC-CTRL` plus `SWC-HVAC-DIAG` map to the separate HVAC control unit; the LIN/CAN boundary moves with that split. This is an **(assumption)** pending the OEM EE architecture allocation.

**In scope**

- Front panel HMI: temperature setpoint encoder, blower and air-distribution buttons, AUTO, A/C, recirculation, MAX DEFROST, rear-zone lock, rear panel inputs, display, dimmable backlighting and climate warning telltales (`REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-010`).
- Climate request generation: AUTO closed-loop regulation, manual override, defrost/demist request, air-quality and recirculation timer, compressor and HV PTC command envelopes, remote preconditioning interlocks (`REQ-BODY-CLI-001`, `REQ-BODY-CLI-004` to `REQ-BODY-CLI-008`).
- Blower and flap actuator interfaces, feedback plausibility, stall detection and fail-safe airflow path (`REQ-BODY-CLI-009`).
- Network supervision, DTC storage, UDS diagnostic services and secured actuator tests (`REQ-BODY-CLI-010`).

**Out of scope**

- High-voltage compressor power electronics, HV PTC heater power stages and refrigerant circuit hardware; the ECU requests torque/power over LIN or CAN FD and supervises feedback only ([Sanden Electrical Compressor](https://www.sanden-europe.com/product/electrical-compressor/), [Webasto High Voltage Heaters](https://www.webasto.com/en-int/newsroom/press-releases/efficient-high-voltage-heaters.html), accessed 2026-12-25).
- Vehicle power-mode arbitration, gateway routing and LIN master scheduling owned by `ECU-BODY-BCM` and `ECU-ZONE-ZCU` ([ECU Catalogue](../README.md)).
- Certified safety-case conclusions and OEM HARA/TARA results; all ASIL values here are provisional engineering assumptions.

**Safety relevance (illustrative baseline).** Following [Climate Control](../../book/02-domains/body/03-functions/climate-control.md), defrost/visibility (`REQ-BODY-CLI-004`), blower and actuator fail-safe (`REQ-BODY-CLI-009`), compressor/refrigerant (`REQ-BODY-CLI-006`) and heating power (`REQ-BODY-CLI-007`) are provisionally **ASIL A** because their failure can reduce forward visibility or release refrigerant/HV energy; other comfort and HMI functions are **QM**, pending a HARA per [ISO 26262:2018](https://www.iso.org/standard/68383.html) (accessed 2026-12-25).

## 2. Variants and Hardware Baseline

**Domain and variant links.** The canonical body-domain anchor is [Climate Control](../../book/02-domains/body/03-functions/climate-control.md) and the [Body Domain README](../../book/02-domains/body/README.md). Vehicle-variant and network-topology context lives in the layers defined by [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md): [Vehicle Variants](../../book/01b-vehicle-variants/README.md), [Variant Matrix](../../book/01b-vehicle-variants/variant-matrix.md) (`VAR-CEV-001` single-zone, `VAR-PSUV-001` multi-zone with preconditioning, `VAR-CVAN-001` cab panel), [Variant-to-ECU Allocation](../../book/01b-vehicle-variants/variant-to-ecu-allocation.md), [Variant-to-Use-Case Matrix](../../book/01b-vehicle-variants/variant-to-use-case-matrix.md) (`UC-VEH-005`), [Network Topology Catalogue](../../book/03b-networks/topology-catalogue.md) and [Signal and Service Catalogue](../../book/03b-networks/signal-and-service-catalogue.md). The variant layer records QM *(assumption)* for the panel HMI; the provisional ASIL A targets in Section 6 follow the function page for defrost/visibility and fail-safe airflow paths and remain pending item-level HARA. The variants below are the ECU-side reference configurations used by this package.

| Variant (illustrative) | MCU / Platform (illustrative) | Memory (illustrative) | Interfaces | Typical Use |
|---|---|---|---|---|
| `HVAC-PANEL-LIN` | 32-bit automotive MCU, Cortex-M0+/M4F class, LIN 2.x slave | 128-256 KB Flash, 16-32 KB RAM, 4-16 KB data flash | LIN slave to BCM/HVAC controller, local encoder/buttons, display, backlight | Entry and mid-range vehicles; panel-only HMI and command originator |
| `HVAC-PANEL-AUTO` | 32-bit automotive MCU with LIN and CAN FD or LIN plus local sensor front end | 256-512 KB Flash, 32-64 KB RAM, 8-32 KB data flash | LIN plus CAN FD gateway path; cabin temp/humidity and PM2.5 sensor inputs; rear-panel LIN | Dual-zone automatic climate, air-quality recirculation, auto-defog |
| `HVAC-CTRL-INTEGRATED` | 32-bit lockstep-capable MCU with SBC/watchdog | 512 KB-1 MB Flash, 64-128 KB RAM, 16-64 KB data flash | LIN/CAN FD plus blower PWM/tach/current, flap stepper/DC drives with position feedback, pressure and NTC ADC | Integrated panel plus air-path controller; direct blower/flap diagnostics |

MCU, memory and safety figures are **(illustrative)** engineering assumptions, not vendor claims. Automotive HVAC control modules with multi half-bridge flap drivers and diagnostic blower outputs are described by [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control) and [IC Navigator HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/) (accessed 2026-12-25).

**Hardware baseline (illustrative)**

- **Supply and power modes:** KL30 permanent feed for sleep/wake, KL15 or CAN/LIN wake for active operation, 9-16 V DC operating window following [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25); sleep current target <= 100 uA at 12 V and 23 degC (illustrative, aligned with `REQ-BODY-SYS-005` in the [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)). Modes: `OFF`, `SLEEP`, `WAKE`, `ACTIVE`, `PRECONDITIONING`, `DEGRADED`, `FAIL_SAFE`.
- **User input:** rotary quadrature encoder with push-select, debounced button matrix, and optional touch front; 20-50 ms debounce (illustrative).
- **Display and backlighting:** segment LCD or TFT over SPI, ambient-light-driven PWM backlight dimming, wake-on-touch or button illumination.
- **Network:** LIN 2.x / [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) (accessed 2026-12-25) frame exchange with BCM/HVAC controller; CAN FD / [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) (accessed 2026-12-25) for vehicle state, HV power availability, cluster warnings and diagnostics in integrated and zonal variants. LIN is single-master with data checksum and error detection ([Wikipedia: Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network), accessed 2026-12-25).
- **Air-path and sensor interfaces:** blower PWM high-side or half-bridge with tach/current feedback; stepper or DC flap actuators with end-stop or potentiometer feedback; cabin temperature NTC, humidity/fogging sensor, PM2.5 sensor and refrigerant pressure sensor ([Sensirion anti-fogging sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor), [Sensirion particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor), accessed 2026-12-25).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| Panel user input | DIO / ADC / quadrature | Setpoint encoder, AUTO, A/C, recirculation, mode, blower, front and rear DEFROST, rear lock | Driver and rear passengers | `IF-HVAC-HMI-001`; 20-50 ms debounce (illustrative), stuck-input guard |
| Panel display and backlight | SPI / PWM | Setpoint, ambient temperature, mode, blower level, AUTO/DEFROST/recirc/rear-lock icons, warning telltales, dimming | Panel display and LED backlight | `IF-HVAC-HMI-002`; dimmable with ambient sensor, off in `SLEEP` |
| LIN command/status bus | LIN 2.x / ISO 17987 | `HmiCmd`, `ClimateReq`, `VehState`, `HvacStatus`, `SensorData`, `CompressorFb`, `PtcFb`, `WarnReq` | BCM (LIN master) or HVAC control unit | `IF-HVAC-HMI-003`, `IF-HVAC-CTRL-002`, `IF-HVAC-CTRL-005`; rolling counter/checksum; 200 ms supervision default per `REQ-BODY-SYS-020`, panel heartbeat 1 s (illustrative) |
| CAN FD backbone (variant) | ISO 11898-1 / 11898-2 | Vehicle speed, gear/Park, ignition, door lock, HV SoC, HV available power, HV isolation/interlock, powertrain availability, cluster warning | BCM, VCU, CDC, ZCU | `IF-HVAC-CTRL-001`; E2E protection and timeout supervision; gateway trust boundary |
| Blowers and flap actuators | PWM / H-bridge / stepper + ADC/DIO | Blower PWM, blower tach and current, blend/mode/recirculation flap drive and position feedback | Blower motor, air-path actuator block | `IF-HVAC-CTRL-003`, `IF-HVAC-CTRL-004`; stall detection within 2 s (blower) and 5 s (flap), illustrative per `REQ-BODY-CLI-009` |
| Climate sensors | Analog / LIN | Cabin temperature, ambient temperature, humidity/windshield fogging, PM2.5, refrigerant high-pressure | Sensor cluster / LIN sensors | `IF-HVAC-CTRL-002`; range, stuck-signal and cross-plausibility checks |
| Diagnostic channel | UDS on LIN or DoCAN | Services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E, 0x85 | Diagnostic tester via BCM/gateway | `IF-HVAC-DIAG-001`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 15765-2:2024](https://www.iso.org/standard/84211.html), accessed 2026-12-25 |

Detailed port-level mapping, cycle times and supervision timeouts are in [architecture.md](architecture.md); timing and degradation behaviour are in [working-concept.md](working-concept.md); upstream traceability is in [requirements-trace.md](requirements-trace.md).

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25) with RTE/VFB, BSW Com/LinIf/CanIf/Dcm/Dem/NvM/WdgM/IoHwAb and MCAL drivers; a Complex Device Driver is used only for quadrature encoder capture and independent hardware safe-state output where required (illustrative).
- **Application SWCs:**
  - [SWC-HVAC-HMI](swcs/SWC-HVAC-HMI.md) - encoder/button scan, display rendering, backlighting, rear-zone lock, telltales and panel frame generation.
  - [SWC-HVAC-CTRL](swcs/SWC-HVAC-CTRL.md) - setpoint/plausibility arbitration, AUTO and manual control, defrost/demist, recirculation timer, blower/flap/compressor/PTC requests and preconditioning interlocks.
  - [SWC-HVAC-DIAG](swcs/SWC-HVAC-DIAG.md) - blower/flap stall detection, sensor fault detection, E2E supervision, DTC/UDS handling and secure actuator-test gating.
- **Scheduling (illustrative):** 5 ms encoder/button scan, 10 ms control and actuator feedback task, 20 ms sensor plausibility, 50 ms status/display update, 100 ms LIN/CAN TX and NVM background slice.

```mermaid
flowchart LR
    USER["Driver and rear panel inputs"] --> HMI["SWC-HVAC-HMI<br/>Encoder, display, backlight"]
    HMI -->|"RTE: HmiRequest"| CTRL["SWC-HVAC-CTRL<br/>AUTO, defrost, setpoint"]
    SENSOR["Cabin, humidity, PM2.5 and pressure sensors"] --> CTRL
    VEH["BCM / VCU / gateway<br/>LIN and CAN FD"] --> CTRL
    CTRL -->|"RTE: Blower, flap, compressor, PTC requests"| DRV["Blower and flap drivers"]
    CTRL -->|"RTE: Panel and warning status"| HMI
    DIAG["SWC-HVAC-DIAG<br/>Stall, sensor fault, DTC, UDS"] --> CTRL
    DIAG --> HMI
    DRV -->|"Tach, current, flap position"| DIAG
    VEH <-->|"UDS and status"| DIAG
```

## 5. Power Modes, Startup, and Shutdown

| Mode | Entry condition | Active loads | Output state |
|---|---|---|---|
| `OFF` | Ignition OFF, no preconditioning or wake request | Panel backlight off, MCU reset or sleep pending | Blower/flap/compressor/PTC requests removed |
| `SLEEP` | No panel activity and no valid wake frame for calibrated timeout (illustrative 10 s) | LIN/CAN transceiver in sleep, SBC low-power | All actuator enables off, <= 100 uA target (illustrative) |
| `WAKE` | Encoder/button activity, LIN/CAN wake, or authenticated preconditioning | MCU and display boot, NVM CRC check, LIN schedule nominal | Actuator requests inhibited until NVM and vehicle state valid |
| `ACTIVE` | Valid KL15/vehicle state and successful startup self-test | Display, backlight, sensors, control loop | Normal AUTO or Manual climate control |
| `PRECONDITIONING` | Authenticated remote request with Park, IGN OFF, doors locked and SoC gates | Blower, PTC and display status report | Abort on unlock, drive gear, HV fault or timeout (illustrative 30 min) |
| `DEGRADED` | Single sensor loss, panel display fault or one bus timeout | Remaining valid inputs and fallback rules | Last valid setpoint held, affected feature disabled, DTC stored |
| `FAIL_SAFE` | Blower/flap stall, invalid pressure, over-temperature or multiple bus losses | Panel warning telltale, safe-state output | Windshield distribution, fresh-air intake, maximum blower command, compressor/PTC inhibited as applicable |

Startup and shutdown timing, load shedding and brown-out recovery are specified in [working-concept.md](working-concept.md).

## 6. Safety and Security

- **Functional safety (illustrative):** Provisional ASIL A safety goals cover forward visibility/defrost (`REQ-BODY-CLI-004`), fail-safe airflow on blower or flap failure (`REQ-BODY-CLI-009`), compressor high-pressure removal (`REQ-BODY-CLI-006`) and PTC thermal envelope (`REQ-BODY-CLI-007`). Provisional FTTI: 1 s defrost entry, <= 2 s blower fault detection, <= 5 s flap stall detection, <= 100 ms compressor request removal (illustrative, from the function page). Safe state: windshield distribution, fresh-air intake, maximum blower command and inhibited compressor/PTC where pressure or thermal limits are invalid. Confidence in these targets requires an item-level HARA per [ISO 26262:2018](https://www.iso.org/standard/68383.html) (accessed 2026-12-25).
- **Security:** LIN has no native sender authentication; the BCM/gateway owns the trust boundary for telematics-originated preconditioning requests. The ECU validates counter/checksum and physical interlocks (Park, IGN OFF, locked doors, SoC, HV isolation), rejects unauthenticated or replayed requests, and requires extended diagnostic session plus [SecurityAccess 0x27](https://www.iso.org/standard/87962.html) or authenticated `0x29` for 0x2E writes and 0x2F/0x31 actuator routines. UN ECE R155/R156 and [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25) provide the cyber-security and update-management framework; logging of rejected requests is an **(assumption)**.

## 7. Diagnostics and Update

UDS services follow [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) over DoCAN or [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-25). Illustrative SAE J2012-style DTCs mirror [Climate Control](../../book/02-domains/body/03-functions/climate-control.md) and the [Body DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md):

| DTC (illustrative) | Failure | Detection | Reaction |
|---|---|---|---|
| `B1D40-11` / `B1D40-13` / `B1D40-96` | Blower short to ground, open circuit or stall | <= 2 s on current/tach mismatch | Fail-safe airflow path, warning telltale |
| `B1D41-11` / `B1D41-13` / `B1D41-62` | Blend, mode or recirculation flap actuator stall or feedback deviation | <= 5 s without feedback following target | Fail-safe airflow path, re-home routine after repair |
| `B1D42-62` / `B1D44-62` | Cabin temperature or humidity sensor implausible | Range, stuck-signal and rate-of-change checks | Fallback to recirculation timer or default setpoint |
| `B1D45-11` / `B1D45-13` | Refrigerant pressure sensor short/open or invalid value | ADC window and plausibility | Remove compressor request <= 100 ms |
| `U0164-87` / `U0100-87` | Missing LIN HVAC panel message / missing powertrain CAN message | 1 s panel heartbeat (illustrative), configured powertrain timeout | Hold last valid setpoint; remove compressor request |
| `B1D49-96` | Panel display or encoder internal fault | Display init / encoder stuck test | Keep safe manual defaults, panel warning |

OTA and calibration updates are routed through the gateway with authenticated packages and rollback per UN ECE R156 and [ISO 24089](https://www.iso.org/standard/81287.html) (accessed 2026-12-25); NVM calibration records carry CRC and sequence checks (illustrative).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Local requirements | Upstream anchors | Scenario anchors |
|---|---|---|---|---|
| [SWC-HVAC-HMI](swcs/SWC-HVAC-HMI.md) | Panel input, display, backlighting, telltales | `REQ-HVAC-HMI-001..010` | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` |
| [SWC-HVAC-CTRL](swcs/SWC-HVAC-CTRL.md) | AUTO/manual control, defrost, air quality, blower/flap/compressor/PTC requests | `REQ-HVAC-CTRL-001..014` | `REQ-BODY-CLI-001..009` | `SCN-BODY-CLI-001..005` |
| [SWC-HVAC-DIAG](swcs/SWC-HVAC-DIAG.md) | Stall and sensor fault detection, DTC/UDS, E2E supervision | `REQ-HVAC-DIAG-001..010` | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-002..005` |

See [requirements-trace.md](requirements-trace.md) for the full matrix and [level-chain.md](level-chain.md) for the DOM-to-code chain (`CH-HVAC-001` to `CH-HVAC-004`).

## 9. Open Questions

1. Confirm whether the OEM allocates panel and air-handling control to one ECU or two ECUs; this determines whether `SWC-HVAC-CTRL` and `SWC-HVAC-DIAG` run locally or in a separate HVAC controller (assumption).
2. Confirm LIN master ownership (BCM versus HVAC control unit) and whether rear panel frames are relayed through the front panel or routed by the BCM (assumption).
3. Derive item-level ASIL and FTTI from the vehicle HARA, especially for defrost visibility and blower/fail-safe airflow (illustrative ASIL A).
4. Confirm sensor suppliers, calibrated fogging threshold, recirculation timer and low-voltage shedding thresholds against vehicle test data (illustrative).
5. Confirm the final DTC allocation and UDS security level with the OEM diagnostic specification (illustrative `B1D4x`/`U1D4x` placeholders).

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| HVAC control modules integrate multi half-bridge flap drivers and blower drivers with diagnostic functions | [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control) | Vendor claim; accessed 2026-12-25. Supports integrated-variant plausibility; exact IC choice not asserted |
| Front windshield defrosting and defogging performance is regulated in the US by 49 CFR 571.103 (FMVSS 103) | [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) | Standard / regulation; accessed 2026-12-25. Defrost entry <= 1 s is an **(illustrative)** control target, not a regulatory limit |
| R1234yf MAC systems require unique fittings, warning labels and high-pressure cutoff / relief per SAE J639 and the EU MAC Directive | [Directive 2006/40/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040); [US EPA MVAC](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) | Regulation / authority; accessed 2026-12-25. 32 bar compressor cutoff threshold is **(illustrative)** |
| Automotive anti-fogging and particulate-matter sensors are production components for automatic climate functions | [Sensirion anti-fogging sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor); [Sensirion particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor) | Vendor claim; accessed 2026-12-25. 85 % RH fogging threshold and 10 min recirculation cap are **(illustrative)** |
| LIN is a single-master sub-bus up to 19.2 kbit/s with data checksum and error detection; CAN FD is standardised in ISO 11898-1 | [Wikipedia: Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network); [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) | Standard / secondary source; accessed 2026-12-25. Bus rates, cycle times and 200 ms / 1 s timeouts are **(illustrative)** |
| Cabin climate loads strongly affect EV range and off-board preconditioning can improve charge-depleting range | [NREL preconditioning study](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf); [MDPI WEVJ 2024](https://www.mdpi.com/2032-6653/15/6/224) | Peer-reviewed / national lab; accessed 2026-12-25. 20 % SoC preconditioning floor and 30 min session limit are **(illustrative)** |
| Supply disturbances are classified by ISO 16750-2; functional safety follows ISO 26262:2018; diagnostics follow ISO 14229 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 26262:2018](https://www.iso.org/standard/68383.html); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Standards; accessed 2026-12-25. 9-16 V window, <= 100 uA sleep and ASIL A targets are **(illustrative)** |

## References

1. [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md) - repository baseline, `REQ-BODY-CLI-001..010`, `SCN-BODY-CLI-001..005`.
2. [49 CFR 571.103 - FMVSS 103](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25.
3. [Directive 2006/40/EC (MAC Directive)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040) - accessed 2026-12-25.
4. [US EPA - Acceptable Refrigerants and their Impacts](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) - accessed 2026-12-25.
5. [Infineon - HVAC control module](https://www.infineon.com/application/automotive-hvac-control) - accessed 2026-12-25.
6. [IC Navigator - Automotive HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/) - accessed 2026-12-25.
7. [Sensirion Automotive - Anti-fogging / Auto-defrost sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor) - accessed 2026-12-25.
8. [Sensirion Automotive - Particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor) - accessed 2026-12-25.
9. [Sanden Europe - Electrical Compressor](https://www.sanden-europe.com/product/electrical-compressor/) - accessed 2026-12-25.
10. [Webasto - High Voltage Heaters for electric vehicles](https://www.webasto.com/en-int/newsroom/press-releases/efficient-high-voltage-heaters.html) - accessed 2026-12-25.
11. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
12. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
13. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
14. [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
15. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) - accessed 2026-12-25.
16. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
17. [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
18. [ISO 15765-2:2024](https://www.iso.org/standard/84211.html) - accessed 2026-12-25.
19. [ISO 24089](https://www.iso.org/standard/81287.html) - accessed 2026-12-25.
20. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
21. [Wikipedia - Local Interconnect Network](https://en.wikipedia.org/wiki/Local_Interconnect_Network) - accessed 2026-12-25.
22. [NREL - Analysis of Off-Board Powered Thermal Preconditioning in Electric Drive Vehicles](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf) - accessed 2026-12-25.
23. [MDPI World Electric Vehicle Journal 15(6):224, 2024](https://www.mdpi.com/2032-6653/15/6/224) - accessed 2026-12-25.
24. [ADR-006 Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md).
