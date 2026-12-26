# Level Chain - HVAC Control Panel and Climate Interface (ECU-BODY-HVAC, Body Domain)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and target hardware)
**Document chain IDs:** `CH-HVAC-001` (functional), `CH-HVAC-002` (safety), `CH-HVAC-003` (non-functional / interface), `CH-HVAC-004` (hardware and domain)
**Owner:** Body / HVAC panel engineering
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4
**Canonical anchors:** `REQ-BODY-CLI-001` to `REQ-BODY-CLI-010`, `SCN-BODY-CLI-001` to `SCN-BODY-CLI-005`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-020`, `REQ-HVAC-HMI-001` to `REQ-HVAC-HMI-010`, `REQ-HVAC-CTRL-001` to `REQ-HVAC-CTRL-014`, `REQ-HVAC-DIAG-001` to `REQ-HVAC-DIAG-010`, `SWC-HVAC-HMI`, `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG`
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5 / SWE.1-SWE.6 / HWE.1-HWE.4, ISO 26262:2018, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic, ISO 14229, ISO 11898, ISO 17987)

This document decomposes `ECU-BODY-HVAC` from vehicle/domain intent to module design and MISRA C:2025 code-level constructs across `SWC-HVAC-HMI` (panel HMI), `SWC-HVAC-CTRL` (climate request and control algorithm) and `SWC-HVAC-DIAG` (stall/sensor faults, DTC/UDS), following [architecture.md](architecture.md), [working-concept.md](working-concept.md) and [requirements-trace.md](requirements-trace.md). All ASIL, FTTI, debounce, timeout, current, pressure and temperature values are provisional **(illustrative)** or **(assumption)** pending the item-level HARA/TARA and calibration; provisional ASIL A applies to defrost/visibility, fail-safe airflow, compressor pressure removal and PTC thermal envelope, with QM for comfort, HMI and diagnostics, consistent with [Climate Control](../../book/02-domains/body/03-functions/climate-control.md). Explicit non-goals: no HV power electronics or refrigerant hardware design, no certified HARA/TARA conclusions, and no redefinition of canonical `REQ-BODY-*` or `SCN-BODY-*` IDs. Level-chain IDs (`CH-HVAC-NNN`, `DOM-HVAC-NNN`, `SYS1-HVAC-NNN`, `SYS2-HVAC-NNN`, `HWE-HVAC-NNN`, `SWE1-HVAC-NNN`, `SWE2-HVAC-NNN`, `SWE3-HVAC-NNN`, `SWE4-HVAC-NNN`, `ALG-HVAC-NNN`, `NFR-HVAC-NNN`, `IF-HVAC-NNN`, `SF-HVAC-NNN`, `SEC-HVAC-NNN`) are additive.

> Requirement table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-HVAC-001 | DOM | The body domain shall provide front and rear climate panel control, AUTO regulation, manual override, defrost/demist, air-quality recirculation and remote preconditioning interfaces. | Customer-visible comfort and visibility feature set. | QM / ASIL A (illustrative) | REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-003, REQ-BODY-CLI-004, REQ-BODY-CLI-005, REQ-BODY-CLI-008 | Inspection | SCN-BODY-CLI-001, SCN-BODY-CLI-002, SCN-BODY-CLI-005 |
| DOM-HVAC-002 | DOM | The HVAC panel ECU shall be a LIN sub-bus node to the BCM/HVAC controller, with CAN FD vehicle-state, HV-state and diagnostic paths in integrated and zonal variants. | LIN is a low-cost body sub-bus; gateway owns CAN FD trust boundary. | QM / High | REQ-BODY-CLI-002, REQ-BODY-CLI-010, REQ-BODY-SYS-020; IF-HVAC-HMI-003, IF-HVAC-CTRL-001 | Inspection / Architecture analysis | SCN-BODY-CLI-004 |
| DOM-HVAC-003 | DOM | Regulatory scope shall include FMVSS 103 / 49 CFR 571.103 defrost and defog performance, the EU MAC Directive and SAE J639 refrigerant safety for R1234yf systems, plus UN ECE R155/R156 for security and updates. | Forward visibility and A2L refrigerant safety; cyber and update management. | ASIL A / QM (illustrative) | REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-008 | Inspection / Regulatory review | SCN-BODY-CLI-002, SCN-BODY-CLI-005 |
| DOM-HVAC-004 | DOM | The ECU shall meet the body power-domain budget: 9-16 V operating window (illustrative), clean reset without unintended blower/flap/compressor/PTC actuation, and sleep current <= 100 uA at 12 V and 23 degC (illustrative). | Quiescent-current and supply-disturbance requirements across body ECUs. | QM / High | REQ-BODY-SYS-005, REQ-BODY-CLI-009, REQ-BODY-CLI-010 | Analysis / Bench supply sweep | SCN-BODY-CLI-002 |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-HVAC-001 | SWE.1 / SWE.3 | `SWC-HVAC-HMI` shall scan the encoder and button matrix every 5 ms, debounce 20-50 ms (illustrative), reject stuck inputs and quadrature errors, and publish `HmiRequest` with a rolling counter. | Bounce, stuck-switch and lost-edge protection. | QM / High | REQ-HVAC-HMI-001, REQ-HVAC-CTRL-002; REQ-BODY-CLI-002 | SIL unit test / Bench switch bounce | SCN-HVAC-HMI-001; SCN-BODY-CLI-001 |
| ALG-HVAC-002 | SWE.1 / SWE.3 | `SWC-HVAC-CTRL` shall arbitrate front and rear setpoints (default 22 degC, illustrative), enforce the front-panel rear-control lock, hold Manual until AUTO is explicitly selected, and apply valid panel requests within 200 ms (illustrative). | Driver authority, dual-zone independence and rear lockout. | QM / High | REQ-HVAC-CTRL-001, REQ-HVAC-CTRL-002, REQ-HVAC-CTRL-004, REQ-HVAC-HMI-005; REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-003 | SIL mode matrix / HIL response | SCN-HVAC-CTRL-001, SCN-HVAC-HMI-002; SCN-BODY-CLI-001 |
| ALG-HVAC-003 | SWE.1 / SWE.3 | `SWC-HVAC-CTRL` shall regulate AUTO mode to the setpoint band (illustrative 22 +/- 1.5 degC) using filtered cabin temperature with deadband and hysteresis, updating blower, blend, mode, recirculation, compressor and PTC requests at least every 100 ms (illustrative). | Comfort regulation without actuator hunting. | QM / High | REQ-HVAC-CTRL-003, REQ-HVAC-CTRL-014; REQ-BODY-CLI-001 | SIL closed-loop test / Climatic chamber | SCN-HVAC-CTRL-001; SCN-BODY-CLI-001 |
| ALG-HVAC-004 | SWE.1 / SWE.3 | `SWC-HVAC-CTRL` shall enter Defrost within 1 s (illustrative) on front-defrost button or auto-defog, select fresh air with recirculation closed, windshield distribution and maximum blower, request PTC heating or compressor dehumidification within safe envelopes, and hold until cancelled. | Forward visibility and regulatory defrost performance. | ASIL A (illustrative) | REQ-HVAC-CTRL-005, REQ-HVAC-CTRL-008, REQ-HVAC-CTRL-013; REQ-BODY-CLI-004, REQ-BODY-CLI-007 | FMVSS 103 chamber test / HIL timing | SCN-HVAC-CTRL-003; SCN-BODY-CLI-002, SCN-BODY-CLI-003 |
| ALG-HVAC-005 | SWE.1 / SWE.3 | `SWC-HVAC-CTRL` shall select fresh or recirculated air from PM2.5 and humidity inputs, cap continuous recirculation at 10 min (illustrative), force fresh air during Defrost, and remove the compressor request within 100 ms (illustrative) on pressure above 32 bar (illustrative), invalid pressure or feedback loss. | Air quality, fog prevention and refrigerant overpressure protection. | ASIL A / QM (illustrative) | REQ-HVAC-CTRL-006, REQ-HVAC-CTRL-007; REQ-BODY-CLI-005, REQ-BODY-CLI-006 | HIL sensor and pressure fault injection | SCN-HVAC-DIAG-003, SCN-HVAC-CTRL-005; SCN-BODY-CLI-001, SCN-BODY-CLI-005 |
| ALG-HVAC-006 | SWE.1 / SWE.3 | `SWC-HVAC-CTRL` shall gate remote preconditioning on Park, IGN OFF, locked doors, SoC >= 20 % (illustrative), no HV isolation/interlock fault and gateway authentication, and abort on unlock, drive gear, HV fault or 30 min timeout (illustrative). | Prevent unauthorised or unsafe HV activation. | QM / High | REQ-HVAC-CTRL-009, REQ-HVAC-HMI-006, REQ-HVAC-DIAG-010; REQ-BODY-CLI-008 | HIL interlock matrix / Penetration test | SCN-HVAC-CTRL-004; SCN-BODY-CLI-005 |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-HVAC-001 | SYS.1 / SYS.2 | Reaction budgets (illustrative): defrost entry <= 1 s, panel request <= 200 ms, AUTO command update <= 100 ms, compressor removal <= 100 ms, blower fault <= 2 s, flap stall <= 5 s, wake <= 2 s. | Bounded reaction to visibility, pressure and thermal hazards. | ASIL A / QM (illustrative) | REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-009; SCN-BODY-CLI-001 | HIL timing measurement / Fault injection | SCN-BODY-CLI-001, SCN-BODY-CLI-002, SCN-BODY-CLI-003 |
| NFR-HVAC-002 | SWE.2 / SWE.3 | WCET budgets (illustrative): encoder ISR < 20 us, 5 ms HMI scan <= 0.5 ms, 10 ms control task <= 1.5 ms, 20 ms plausibility <= 1.0 ms, 50 ms display <= 1.5 ms, 100 ms TX/NVM slice <= 2.0 ms; no blocking NVM write in the control path. | Deterministic scheduling and freedom from interference. | ASIL A / QM (illustrative) | architecture.md Section 4; REQ-HVAC-CTRL-003, REQ-HVAC-DIAG-001 | Timing analysis / HIL CPU-load test | SCN-HVAC-CTRL-001, SCN-HVAC-DIAG-001 |
| NFR-HVAC-003 | SWE.3 / SWE.4 | Static memory only: A/B NVM record buffers, static frame and display buffers, bounded fixed-size loops, no dynamic allocation or recursion in safety-related units (illustrative). | MISRA C:2025 and ISO 26262-6 deterministic resource use. | ASIL A / QM (illustrative) | architecture.md Section 5; REQ-HVAC-CTRL-014, REQ-HVAC-DIAG-009 | Static analysis / Stack and RAM measurement | CH-HVAC-003 |
| NFR-HVAC-004 | SYS.2 / SWE.3 | Startup and sleep targets (illustrative): dual-copy NVM CRC pass before actuator enable, first LIN status <= 100 ms after wake, wake <= 2 s, sleep <= 100 uA at 12 V and 23 degC; fault healing after 3-5 fault-free cycles or 40 communication cycles. | Wake responsiveness, parasitic-drain control and serviceability. | QM / High | REQ-BODY-SYS-005, REQ-HVAC-CTRL-014, REQ-HVAC-DIAG-008; SCN-BODY-CLI-001 | Bench sleep-current / HIL wake and healing | SCN-BODY-CLI-001, SCN-BODY-CLI-004 |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-HVAC-001 | SYS.2 / SWE.2 | LIN 2.x / ISO 17987 frames `HmiCmd`, `PanelStatus`, `VehState`, `SensorData`, `CompressorFb` and `PtcFb` shall carry rolling counter and checksum with 200 ms supervision default (per `REQ-BODY-SYS-020`) and 1 s panel heartbeat (illustrative). | Command, E2E and status exchange with BCM/HVAC controller. | ASIL A / QM (illustrative) | REQ-BODY-SYS-020, REQ-BODY-CLI-002, REQ-BODY-CLI-010; IF-HVAC-HMI-003, IF-HVAC-CTRL-002 | HIL LIN fault injection / Bus-load analysis | SCN-BODY-CLI-004 |
| IF-HVAC-002 | SYS.2 | CAN FD body backbone / ISO 11898-1 terminates at BCM/gateway in the baseline; integrated variants carry `VehState`, `HVState` and cluster `WarnReq` over CAN FD with E2E protection and configured timeouts (illustrative 200 ms). | Topology and gateway trust boundary. | QM / High | REQ-BODY-CLI-008, REQ-BODY-CLI-010, REQ-BODY-SYS-020; IF-HVAC-CTRL-001 | Restbus HIL / Network trace | SCN-BODY-CLI-004, SCN-BODY-CLI-005 |
| IF-HVAC-003 | SWE.2 / SWE.1 | Internal RTE/VFB ports `HmiRequest`, `SensorValid`, `FaultFlags`, `BlowerReq`, `FlapReq`, `CompressorReq`, `PtcReq` and `WarnReq` shall carry validity flags and sequence counters; no actuator request shall execute while `SensorValid` or E2E is invalid. | Atomic SWC-to-SWC safety gating. | ASIL A / QM (illustrative) | REQ-HVAC-CTRL-002, REQ-HVAC-CTRL-010, REQ-HVAC-DIAG-004; SWC-HVAC-HMI, SWC-HVAC-CTRL, SWC-HVAC-DIAG | SIL/RTE interface test | SCN-HVAC-CTRL-002, SCN-HVAC-CTRL-005 |
| IF-HVAC-004 | SYS.2 / SWE.1 | UDS (ISO 14229-1, ISO 14229-7 UDSonLIN, ISO 15765-2 DoCAN) services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E and 0x85 shall enforce extended session, SecurityAccess or authenticated 0x29, standstill and a 30 s actuator-override cap (illustrative). | Prevent unsafe actuator motion and unauthorised calibration writes. | QM / High | REQ-BODY-CLI-010; REQ-HVAC-DIAG-006, REQ-HVAC-DIAG-007 | HIL session/security matrix / Penetration test | SCN-BODY-CLI-003, SCN-BODY-CLI-005 |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-HVAC-001 | SYS.1 | Safety Goal SG-HVAC-01 (illustrative HARA): prevent loss of front windshield visibility caused by failed defrost, blower or air-distribution actuation, including during cold soak and low-voltage disturbance. | HARA for forward visibility. | ASIL A (illustrative) | REQ-BODY-CLI-004, REQ-BODY-CLI-009; REQ-HVAC-CTRL-005, REQ-HVAC-CTRL-011 | HARA / FTA / HIL fault injection | SCN-BODY-CLI-002, SCN-BODY-CLI-003 |
| SF-HVAC-002 | SYS.2 | TSR-HVAC-01 (illustrative): on blower open/short/stall <= 2 s, flap stall/deviation <= 5 s, invalid pressure or multiple bus losses, command the fail-safe airflow path (windshield distribution, fresh-air intake, maximum blower open loop) and warn the driver; FTTI <= 2 s / <= 100 ms for pressure removal (illustrative). | Bounded reaction with defined safe state. | ASIL A / FTTI <= 2 s (illustrative) | REQ-BODY-CLI-006, REQ-BODY-CLI-009; REQ-HVAC-CTRL-007, REQ-HVAC-CTRL-011, REQ-HVAC-DIAG-001, REQ-HVAC-DIAG-002 | HIL fault injection / Bench stall test | SCN-BODY-CLI-003, SCN-BODY-CLI-005 |
| SF-HVAC-003 | SWE.1 | SSR (illustrative): E2E counter/checksum before any actuator or HV request, sensor range/stuck/rate plausibility, dual-inverted safety enable, latched safe state and Dem failure reporting. | ISO 26262-6 software safety mechanisms and Annex D/E patterns. | ASIL A (illustrative) | REQ-HVAC-CTRL-002, REQ-HVAC-CTRL-010, REQ-HVAC-DIAG-003, REQ-HVAC-DIAG-004, REQ-HVAC-DIAG-005 | SIL fault-injection / Inspection | SCN-BODY-CLI-003, SCN-BODY-CLI-004 |
| SF-HVAC-004 | SWE.3 | Module safety mechanism (illustrative): `Ctrl_ValidateAndGate` shall block blower, flap, compressor and PTC outputs on invalid `SensorValid` or `FaultFlags`, latch the fail-safe airflow request and request hardware safe-state output. | Last-line module-level gate before actuation. | ASIL A (illustrative) | REQ-HVAC-CTRL-010, REQ-HVAC-CTRL-011, REQ-HVAC-DIAG-009 | Unit fault-injection test / Design inspection | CH-HVAC-002; SCN-BODY-CLI-003 |
| SF-HVAC-005 | SWE.4 | Code-level safety guard (illustrative): dual-inverted enable check (`0x5A` / `0xA5`), static buffers, bounded loops, E2E CRC/counter verification before `Rte_Write_*`, explicit init and `Dem_SetEventStatus` failure reporting. | Defensive C constructs against undefined behaviour and stale commands. | ASIL A (illustrative) | REQ-HVAC-DIAG-004, REQ-HVAC-DIAG-005, REQ-HVAC-DIAG-009 | Static analysis / MISRA check / SIL test | CH-HVAC-002; SCN-BODY-CLI-004 |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-HVAC-001 | HWE.1 | SBC/PMIC and supply front end shall support 9-16 V operation (illustrative), reverse-battery and load-dump protection, filtered KL30 ADC sense, independent watchdog and sleep current <= 100 uA at 12 V and 23 degC (illustrative). | Supply disturbance immunity and safe reset. | ASIL A / QM (illustrative) | REQ-BODY-SYS-005, REQ-BODY-CLI-009; IF-HVAC-CTRL-003 | Bench supply ramp / EMC test | SCN-BODY-CLI-002 |
| HWE-HVAC-002 | HWE.1 / HWE.2 | Panel input hardware shall provide quadrature encoder capture, debounced button matrix with diagnostic bias, ambient-light ADC, display SPI and backlight PWM with current sense. | Reliable user input and dimmable HMI. | QM / High | IF-HVAC-HMI-001, IF-HVAC-HMI-002; REQ-HVAC-HMI-001, REQ-HVAC-HMI-007 | Bench IO sweep / Display init test | SCN-HVAC-HMI-001 |
| HWE-HVAC-003 | HWE.2 | Air-path drivers shall provide blower PWM half-bridge or high-side with tach/current feedback, and stepper or DC H-bridge flap drivers with end-stop or potentiometer position feedback and over-current shutdown. | Actuator control and stall detection. | ASIL A (illustrative) | REQ-BODY-CLI-009; IF-HVAC-CTRL-003, IF-HVAC-CTRL-004 | Bench waveform / Stall and open-load test | SCN-BODY-CLI-003 |
| HWE-HVAC-004 | HWE.2 / HWE.3 | Sensor front ends shall provide NTC cabin/ambient dividers with open/short bias, humidity and PM2.5 sensor interfaces, and refrigerant pressure ratiometric ADC with window supervision; LIN 2.x and CAN FD transceivers shall meet ISO 17987 and ISO 11898-2 with EMC per UN ECE R10. | Detect wiring faults and meet network/EMC regulations. | ASIL A / QM (illustrative) | REQ-BODY-CLI-005, REQ-BODY-CLI-006; IF-HVAC-CTRL-002, IF-HVAC-DIAG-001 | Bench sensor sweep / EMC / LIN conformance | SCN-BODY-CLI-002, SCN-BODY-CLI-005 |
| HWE-HVAC-005 | HWE.3 | Hardware safety mechanisms shall force the blower/flap safe-state outputs on watchdog reset, undervoltage lockout or invalid supply, and gate HV compressor/PTC request lines independently of application tasks. | Ultimate safe state independent of software. | ASIL A (illustrative) | REQ-BODY-CLI-006, REQ-BODY-CLI-009, REQ-BODY-SYS-027; REQ-HVAC-DIAG-009 | Bench reset and brown-out test / FMEA | SCN-BODY-CLI-003, SCN-BODY-CLI-005 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-HVAC-001 | SYS.1 | The vehicle shall provide panel-controlled automatic and manual front/rear climate, defrost and demist, air-quality recirculation, and authenticated preconditioning, with outputs de-energised on safety-relevant faults. | Customer-visible vehicle function and safe state. | ASIL A / QM (illustrative) | REQ-BODY-CLI-001 to REQ-BODY-CLI-010 | Vehicle test / HIL | SCN-BODY-CLI-001 to SCN-BODY-CLI-005 |
| SYS1-HVAC-002 | SYS.1 | The vehicle shall preserve front windshield visibility and refrigerant/thermal safety on blower or flap failure, invalid pressure, low voltage, network loss or reset, with stored DTCs and a driver-visible warning. | Vehicle-level safety goals and diagnosticability. | ASIL A (illustrative) | REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-007, REQ-BODY-CLI-009, REQ-BODY-CLI-010 | HIL fault injection / Vehicle test | SCN-BODY-CLI-002, SCN-BODY-CLI-003, SCN-BODY-CLI-004, SCN-BODY-CLI-005 |
| SYS2-HVAC-001 | SYS.2 | `ECU-BODY-HVAC` shall allocate `REQ-BODY-CLI-001` to `REQ-BODY-CLI-010` to `SWC-HVAC-HMI`, `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG` and BSW/CDD as recorded in [requirements-trace.md](requirements-trace.md) Section 2. | Bidirectional single-source-of-truth allocation. | QM / High | REQ-BODY-CLI-001 to REQ-BODY-CLI-010; REQ-HVAC-HMI-001, REQ-HVAC-CTRL-001, REQ-HVAC-DIAG-001 | Trace inspection / HIL | All SCN-BODY-CLI-* |
| SYS2-HVAC-002 | SYS.2 | SYS.3 allocation (illustrative): panel encoder/display, sensors, blower/flap drives and transceivers to HWE; runnables and RTE ports to the three SWCs; LIN/CAN, Dem, Dcm, NvM, WdgM and SBC supervision to BSW/CDD; FTTI 1 s defrost / <= 2 s blower stall / <= 100 ms compressor removal. | Hardware/software partitioning and TSR flow-down. | ASIL A / QM (illustrative) | REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-009; architecture.md Sections 2-4 | Architecture inspection / HIL | SCN-BODY-CLI-002, SCN-BODY-CLI-003, SCN-BODY-CLI-005 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-HVAC-001 | SWE.1 | `SWC-HVAC-HMI` software requirements shall cover debounce, quadrature error detection, display/backlight control, rear lock, telltales, `HmiCmd` counter/checksum and display-fault fallback. | Reliable panel input and HMI status. | QM / High | REQ-HVAC-HMI-001 to REQ-HVAC-HMI-010; REQ-BODY-CLI-002, REQ-BODY-CLI-003 | SIL unit test / HIL panel test | SCN-HVAC-HMI-001 to SCN-HVAC-HMI-004 |
| SWE1-HVAC-002 | SWE.1 | `SWC-HVAC-CTRL` software requirements and SSR shall cover AUTO regulation, manual/defrost arbitration, plausibility gating, recirculation timer, compressor/PTC envelopes, preconditioning interlocks and fail-safe airflow. | Software safety requirements flow-down for visibility and HV requests. | ASIL A / QM (illustrative) | REQ-HVAC-CTRL-001 to REQ-HVAC-CTRL-014; REQ-BODY-CLI-001 to REQ-BODY-CLI-009 | SIL / HIL fault-injection test | SCN-HVAC-CTRL-001 to SCN-HVAC-CTRL-005 |
| SWE1-HVAC-003 | SWE.1 | `SWC-HVAC-DIAG` software requirements and SSR shall cover blower/flap stall detection, sensor plausibility, E2E supervision, DTC/Dem reporting, UDS service gating and safe-state latch. | Fault detection and diagnostic conformance. | ASIL A / QM (illustrative) | REQ-HVAC-DIAG-001 to REQ-HVAC-DIAG-010; REQ-BODY-CLI-009, REQ-BODY-CLI-010 | SIL fault-injection / UDS conformance | SCN-HVAC-DIAG-001 to SCN-HVAC-DIAG-004 |
| SWE2-HVAC-001 | SWE.2 | AUTOSAR Classic architecture shall partition the three SWCs over the RTE/VFB with explicit ports and BSW dependencies (Com, LinIf, CanIf, Dcm, Dem, NvM, WdgM, IoHwAb, MCAL). | Statically configured real-time ECU baseline. | QM / High | SWC-HVAC-HMI, SWC-HVAC-CTRL, SWC-HVAC-DIAG; IF-HVAC-003 | Integration test / Architecture inspection | CH-HVAC-003 |
| SWE3-HVAC-001 | SWE.3 | `Ctrl_ValidateAndGate` module contract shall define runnables, static zone/request structures, AUTO/Defrost/FailSafe state transitions, dual-copy NVM selection, error codes and fallback paths. | Detailed design basis for climate control unit. | ASIL A / QM (illustrative) | REQ-HVAC-CTRL-003, REQ-HVAC-CTRL-005, REQ-HVAC-CTRL-010, REQ-HVAC-CTRL-014 | Unit test / Design inspection | CH-HVAC-001, CH-HVAC-002 |
| SWE3-HVAC-002 | SWE.3 | `Diag_StallAndPlaus` module contract shall define debounce counters, fixed-size feedback windows, actuator stall timers, E2E check results and Dem event mapping. | Detailed design basis for fault detection unit. | ASIL A / QM (illustrative) | REQ-HVAC-DIAG-001, REQ-HVAC-DIAG-002, REQ-HVAC-DIAG-003, REQ-HVAC-DIAG-005 | Unit test / Fault-injection test | CH-HVAC-002, SCN-HVAC-DIAG-001 |
| SWE4-HVAC-001 | SWE.4 | Safety-related C units shall use static allocation, bounded loops, explicit initialisation, essential-type discipline, parenthesised controlling expressions and boolean conditions aligned with MISRA C:2025 and CERT C. | Eliminate undefined behaviour and unbounded resource use. | ASIL A / QM (illustrative) | REQ-HVAC-CTRL-010, REQ-HVAC-DIAG-004, REQ-HVAC-DIAG-009 | Static analysis / MISRA check / Unit test | CH-HVAC-002, CH-HVAC-003 |
| SWE4-HVAC-002 | SWE.4 | E2E and safe-state code pattern shall verify rolling counter and checksum, dual-inverted safety enable, sensor validity and pressure window before `Rte_Write_*` of compressor/PTC/blower requests, reporting failures to Dem and gating outputs into the fail-safe airflow path. | Prevent stale or corrupted commands from reaching actuators. | ASIL A (illustrative) | REQ-HVAC-CTRL-007, REQ-HVAC-CTRL-011, REQ-HVAC-DIAG-004, REQ-HVAC-DIAG-005 | Static analysis / SIL bit-flip and timeout test | CH-HVAC-002, SCN-BODY-CLI-004 |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-HVAC-001 | SYS.2 / SWE.1 | Because LIN has no native sender authentication, the BCM/gateway shall filter and authenticate telematics-originated preconditioning requests and the panel ECU shall validate counter/checksum plus physical interlocks at the trust boundary. | ISO/SAE 21434 TARA and LIN authentication limitation. | QM / High | REQ-BODY-CLI-008, REQ-HVAC-CTRL-009, REQ-HVAC-DIAG-004 | Gateway HIL / Penetration test | SCN-BODY-CLI-005 |
| SEC-HVAC-002 | SYS.2 / SWE.1 | Write and actuator-override services (0x2E, 0x2F, 0x31) shall require extended diagnostic session and SecurityAccess 0x27 or authenticated 0x29, standstill and a 30 s cap (illustrative); rejected attempts shall be logged. | Protect NVM calibration and prevent unsafe actuator motion. | QM / High | REQ-BODY-CLI-010; REQ-HVAC-DIAG-006, REQ-HVAC-DIAG-007, REQ-HVAC-DIAG-010 | HIL session/security matrix / Log inspection | SCN-BODY-CLI-003, SCN-BODY-CLI-005 |
| SEC-HVAC-003 | SYS.2 | NVM setpoint/calibration updates and OTA packages shall carry CRC and sequence checks and be routed through the authenticated gateway with rollback capability per UN ECE R156 and ISO 24089. | Prevent tampering with safety-relevant calibration and ensure update resilience. | QM / High | REQ-BODY-CLI-010, REQ-HVAC-CTRL-014 | NVM bit-flip test / Update HIL | SCN-BODY-CLI-001 |

## Level Chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-HVAC-001 | Vehicle provides automatic/manual climate, defrost, air-quality recirculation and preconditioning with fault reaction. | REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-004, REQ-BODY-CLI-008 | Vehicle test / HIL |
| SYS.1 | SYS1-HVAC-002 | Vehicle preserves front visibility and refrigerant safety on actuator, sensor and bus faults. | REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-009 | HIL fault injection / Vehicle test |
| SYS.2 | SYS2-HVAC-001 | Allocate requirements to `SWC-HVAC-HMI`, `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG` and BSW over LIN/CAN FD. | REQ-BODY-CLI-001 to REQ-BODY-CLI-010; requirements-trace.md Section 2 | Trace inspection / HIL |
| SWE.1 | SWE1-HVAC-002 | Specify AUTO loop, defrost arbitration, plausibility gating, recirculation timer and fail-safe airflow as software requirements. | REQ-HVAC-CTRL-001 to REQ-HVAC-CTRL-014; REQ-BODY-CLI-001, REQ-BODY-CLI-004 | SIL / HIL fault injection |
| SWE.3 | SWE3-HVAC-001 | `Ctrl_ValidateAndGate` implements debounced input arbitration, AUTO/Defrost state machine, bounded filters and dual-copy NVM selection. | REQ-HVAC-CTRL-003, REQ-HVAC-CTRL-005, REQ-HVAC-CTRL-014 | Unit test / Design inspection |
| SWE.4 | SWE4-HVAC-002 | C guard verifies E2E counter/checksum, dual-inverted safety enable and sensor validity before writing actuator requests. | REQ-HVAC-CTRL-007, REQ-HVAC-CTRL-011, REQ-HVAC-DIAG-004 | Static analysis / SIL bit-flip |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | SF-HVAC-001 | Safety Goal SG-HVAC-01: prevent loss of front windshield visibility from failed defrost, blower or flap actuation. | ASIL A (illustrative) | REQ-BODY-CLI-004, REQ-BODY-CLI-009 | HARA / FTA / HIL |
| SYS.1 | SYS1-HVAC-002 | Safety context: preserve windshield visibility and compressor/PTC safe state on hardware and network faults. | ASIL A (illustrative) | REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-009 | HARA / HIL fault injection |
| SYS.2 | SF-HVAC-002 | TSR-HVAC-01: fail-safe airflow path on blower/flap stall, invalid pressure or bus loss; hardware safe-state gate. | ASIL A / FTTI <= 2 s and <= 100 ms pressure (illustrative) | REQ-BODY-CLI-006, REQ-BODY-CLI-009; REQ-HVAC-CTRL-011 | HIL fault injection / Bench stall |
| SWE.1 | SF-HVAC-003 | SSR: E2E counter/checksum, sensor plausibility, dual-inverted enable, latched safe state and Dem reporting. | ASIL A (illustrative) | REQ-HVAC-CTRL-010, REQ-HVAC-DIAG-003, REQ-HVAC-DIAG-004 | SIL fault injection / Inspection |
| SWE.3 | SF-HVAC-004 | `Ctrl_ValidateAndGate` blocks all actuator/HV outputs on invalid `SensorValid` or `FaultFlags` and latches fail-safe airflow. | ASIL A (illustrative) | REQ-HVAC-CTRL-010, REQ-HVAC-CTRL-011, REQ-HVAC-DIAG-009 | Unit fault injection |
| SWE.4 | SF-HVAC-005 | C guard checks `0x5A` / `0xA5` dual-inverted enable, E2E CRC/counter, static buffers and bounded loops before `Rte_Write_*`. | ASIL A (illustrative) | REQ-HVAC-DIAG-004, REQ-HVAC-DIAG-005, REQ-HVAC-DIAG-009 | Static analysis / MISRA check |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | NFR-HVAC-001 | Vehicle reaction budgets: defrost <= 1 s, blower fault <= 2 s, flap stall <= 5 s, compressor removal <= 100 ms (illustrative). | REQ-BODY-CLI-001, REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-009 | HIL timing measurement |
| SYS.1 | SYS1-HVAC-001 | Vehicle-level cadence budgets cover AUTO command update <= 100 ms and panel request <= 200 ms (illustrative). | REQ-BODY-CLI-001, REQ-BODY-CLI-002 | HIL timing measurement |
| SYS.2 | NFR-HVAC-004 | Wake <= 2 s, first LIN status <= 100 ms, sleep <= 100 uA at 12 V and 23 degC, healing after calibrated fault-free cycles (illustrative). | REQ-BODY-SYS-005, REQ-HVAC-CTRL-014, REQ-HVAC-DIAG-008 | Bench sleep-current / HIL |
| SWE.1 | IF-HVAC-003 | RTE/VFB ports carry validity flags and sequence counters; invalid `SensorValid` or E2E blocks actuator requests. | REQ-HVAC-CTRL-002, REQ-HVAC-CTRL-010, REQ-HVAC-DIAG-004 | SIL/RTE interface test |
| SWE.3 | NFR-HVAC-002 | 5/10/20/50/100 ms task model with WCET <= 1.5 ms on the 10 ms control task and no blocking NVM call (illustrative). | architecture.md Section 4; REQ-HVAC-CTRL-003 | Timing analysis / HIL CPU load |
| SWE.4 | NFR-HVAC-003 | Static allocation, bounded loops, no recursion or dynamic allocation in safety-related units (illustrative). | architecture.md Section 5; REQ-HVAC-CTRL-014 | Static analysis / Stack measurement |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | DOM-HVAC-001 | Body domain requires panel climate control, defrost, air quality and preconditioning under FMVSS 103 and MAC rules. | REQ-BODY-CLI-001, REQ-BODY-CLI-004, REQ-BODY-CLI-005, REQ-BODY-CLI-006 | Inspection / Regulatory review |
| DOM | DOM-HVAC-004 | Power-domain constraints require 9-16 V operation, clean reset and <= 100 uA sleep at 12 V and 23 degC (illustrative). | REQ-BODY-SYS-005, REQ-BODY-CLI-009, REQ-BODY-CLI-010 | Inspection / Bench supply sweep |
| SYS.1 | SYS1-HVAC-002 | Vehicle preserves visibility and refrigerant/thermal safety under hardware, actuator and network faults. | REQ-BODY-CLI-004, REQ-BODY-CLI-006, REQ-BODY-CLI-009 | HIL / Vehicle test |
| SYS.2 | SYS2-HVAC-002 | Partition panel I/O, sensors, blower/flap drives and transceivers into HWE; SWCs and BSW into software. | architecture.md Sections 2-4; REQ-BODY-CLI-004, REQ-BODY-CLI-009 | Architecture inspection / HIL |
| HWE.1 | HWE-HVAC-001 | Supply front end 9-16 V, reverse-battery/load-dump protection, independent watchdog and <= 100 uA sleep (illustrative). | REQ-BODY-SYS-005, REQ-BODY-CLI-009 | Bench supply sweep / EMC |
| HWE.2 | HWE-HVAC-003 | Blower PWM with tach/current feedback and flap stepper/DC drives with position feedback and over-current shutdown. | REQ-BODY-CLI-009; IF-HVAC-CTRL-003, IF-HVAC-CTRL-004 | Bench stall / Open-load test |
| HWE.3 | HWE-HVAC-005 | Hardware safe-state outputs on watchdog reset, undervoltage lockout or invalid supply; independent HV request gating. | REQ-BODY-CLI-006, REQ-BODY-CLI-009, REQ-BODY-SYS-027 | Bench reset / Brown-out / FMEA |

## Vehicle-to-Stack Context Diagram

`CH-HVAC-001` and `CH-HVAC-004` anchor this context view from vehicle intent to code-level guards (`REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009`).

```mermaid
flowchart TD
    VEH["Vehicle and driver (DOM / SYS.1)"] --> BODY["Body domain and BCM / gateway"]
    BODY --> ECU["ECU-BODY-HVAC: panel, sensors, blower and flap HW"]
    ECU --> HWE["HWE.1-HWE.3: supply, drivers, safe-state outputs"]
    ECU --> RTE["SWE.2: AUTOSAR RTE / VFB and BSW"]
    RTE --> SWC["SWE.1: SWC-HVAC-HMI, SWC-HVAC-CTRL, SWC-HVAC-DIAG"]
    SWC --> MOD["SWE.3: Ctrl_ValidateAndGate, Diag_StallAndPlaus"]
    MOD --> CODE["SWE.4: E2E and dual-inverted safety C guards"]
    CODE --> ACT["Blower, flap, compressor and PTC requests"]
```

## System Architecture Diagram

`CH-HVAC-003` and `CH-HVAC-004` anchor the system boundaries (`REQ-BODY-CLI-002`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010`).

```mermaid
flowchart LR
    SUB["Panel encoder, buttons and display"] --> ECU["ECU-BODY-HVAC"]
    SEN["Cabin temp, humidity, PM2.5, pressure"] --> ECU
    ECU <-->|"LIN 2.x / CAN FD"| BCM["BCM / gateway (LIN master)"]
    BCM <-->|"VehState, HVState, auth, UDS"| VCU["VCU and telematics"]
    BCM --> CLUS["Cluster warning telltale"]
    ECU --> BLOW["Blower PWM with tach and current"]
    ECU --> FLAP["Blend, mode, recirc flap actuators"]
    ECU <-->|"Requests and feedback"| HV["Compressor and HV PTC"]
    ECU --> SAFE["Hardware safe-state airflow path"]
    BCM -->|"Independent safety enable"| SAFE
```

## Functional and Algorithmic Flow Diagram

`CH-HVAC-001` covers debounce, plausibility, AUTO/Defrost decision gates and the safe-state branch (`REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`).

```mermaid
flowchart TD
    IN["HmiRequest and sensor frames"] --> E2E{"Counter and checksum valid?"}
    E2E -->|"no"| SAFE["Hold last valid setpoint + DTC"]
    E2E -->|"yes"| PLAUS{"Sensor and VehState plausible?"}
    PLAUS -->|"no"| SAFE
    PLAUS -->|"yes"| DEF{"Defrost or auto-defog?"}
    DEF -->|"yes"| DCMD["Fresh air, recirc closed, windshield, max blower, heat"]
    DEF -->|"no"| AUTO{"AUTO selected?"}
    AUTO -->|"yes"| ACMD["Closed-loop blend, blower, mode, recirc, compressor, PTC"]
    AUTO -->|"no"| MCMD["Bounded manual panel request"]
    DCMD --> GATE{"Actuator feedback within limits?"}
    ACMD --> GATE
    MCMD --> GATE
    GATE -->|"yes"| OUT["Validated actuator and HV requests"]
    GATE -->|"no"| FS["Fail-safe airflow + warning + Dem event"]
```

## Interaction Sequence Diagram

`CH-HVAC-001`, `CH-HVAC-002` and `CH-HVAC-003` anchor fault injection and recovery (`REQ-BODY-CLI-002`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`).

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant HMI as SWC-HVAC-HMI
    participant CTRL as SWC-HVAC-CTRL
    participant DIAG as SWC-HVAC-DIAG
    participant RTE as RTE and BSW
    participant DEM as Dem and Dcm
    DRV->>HMI: Press front Defrost
    HMI->>RTE: HmiCmd with counter and checksum
    RTE->>CTRL: HmiRequest via RTE
    CTRL->>DIAG: Request sensor validity
    DIAG-->>CTRL: SensorValid true
    CTRL->>RTE: Blower and flap requests
    RTE->>DEM: Report blower stall after 2 s
    DEM-->>DIAG: FaultFlags blower stall
    DIAG-->>CTRL: Inhibit normal actuator path
    CTRL->>RTE: Fail-safe airflow and WarnReq
    RTE->>HMI: Warning telltale
    DRV->>DEM: UDS 0x19 and 0x22 read after repair
    DEM-->>DRV: DTC snapshot and live values
```

## SWC and Software Architecture Diagram

`SWE2-HVAC-001` anchors the AUTOSAR Classic partitioning (`REQ-HVAC-HMI-001`, `REQ-HVAC-CTRL-001`, `REQ-HVAC-DIAG-001`, `REQ-BODY-CLI-010`).

```mermaid
flowchart LR
    APP[Application SWCs] --> HMI["SWC-HVAC-HMI<br/>Hmi_Scan, Display_Update"]
    APP --> CTRL["SWC-HVAC-CTRL<br/>Control_Calc, Actuator_Cmd"]
    APP --> DIAG["SWC-HVAC-DIAG<br/>Stall_Sensor_Plaus, Dem_Debounce"]
    HMI --> RTE["AUTOSAR RTE / VFB<br/>HmiRequest, WarnReq"]
    CTRL --> RTE
    DIAG --> RTE
    RTE --> BSW["BSW: Com, LinIf, CanIf, Dcm, Dem, NvM, WdgM, IoHwAb"]
    BSW --> MCAL["MCAL: DIO, ADC, PWM, SPI, GPT, LIN, CAN"]
    MCAL --> HW["Panel, sensors, blower and flap hardware"]
```

## State Flow and State Machine

`SWE3-HVAC-001` and `SF-HVAC-002` anchor the operational, degraded and fail-safe states (`REQ-BODY-CLI-004`, `REQ-BODY-CLI-008`, `REQ-BODY-CLI-009`, `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005`).

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Sleep: startup ok and no wake
    Init --> Active: NVM CRC and vehicle state valid
    Sleep --> Wake: panel activity or bus wake
    Wake --> Active: self test passed
    Active --> Auto: AUTO selected
    Active --> Manual: panel override
    Active --> Defrost: defrost button or auto defog
    Auto --> Defrost: fogging detected
    Manual --> Defrost: defrost button
    Defrost --> Auto: defrost cancelled and AUTO latched
    Defrost --> Manual: defrost cancelled and Manual latched
    Active --> Preconditioning: authenticated request and safety gates
    Preconditioning --> Active: driver entry or timeout
    Active --> Degraded: single sensor or bus timeout
    Degraded --> Active: valid input restored
    Active --> FailSafe: blower or flap stall or pressure fault
    Auto --> FailSafe: blower or flap stall or pressure fault
    Manual --> FailSafe: blower or flap stall or pressure fault
    Defrost --> FailSafe: blower or flap stall or pressure fault
    Preconditioning --> FailSafe: pressure or HV fault
    Degraded --> FailSafe: second independent fault
    FailSafe --> Active: ignition cycle and faults healed
    Active --> Sleep: inactivity timeout
    Degraded --> Sleep: inactivity timeout
```

## Module Design and Code-Level Design

**SWE.3 module contract (`Ctrl_ValidateAndGate` / `Diag_StallAndPlaus`, illustrative):**
- Runnable `Control_Calc` in the 10 ms task, WCET <= 1.5 ms; static input/output snapshots, no heap or recursion.
- Ports: `Rte_Read_HmiRequest`, `Rte_Read_SensorData`, `Rte_Read_SensorValid`, `Rte_Read_FaultFlags`, `Rte_Write_BlowerReq`, `Rte_Write_FlapReq`, `Rte_Write_CompressorReq`, `Rte_Write_PtcReq`, `Rte_Write_WarnReq`.
- Internal data: dual-inverted safety enable (`u8_SafeEnable` / `u8_SafeEnableInv`), static `HvacCtrlStateType`, fixed-size 8-sample feedback window, dual A/B NVM record with CRC-32 and sequence counter.
- Error handling and return codes: `HVAC_OK`, `HVAC_E_E2E`, `HVAC_E_SENSOR`, `HVAC_E_STALL`, `HVAC_E_PRESSURE`, `HVAC_E_TIMEOUT`; any non-OK code latches `HVAC_STATE_FAIL_SAFE`, writes the fail-safe airflow requests and reports to Dem (`REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-DIAG-005`).

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* Static allocation only; no dynamic memory; E2E and dual-inverted safety gate before actuation */
#define HVAC_ENABLE_OK_U8 (0x5AU)
#define HVAC_ENABLE_INV_U8 (0xA5U)
#define HVAC_E2E_MAX_DELTA_U8 (1U)

typedef struct
{
    uint8 u8_Counter;
    uint16 u16_Checksum;
    uint16 u16_Pressure_mbar;
    uint8 u8_SensorValid;
    uint8 u8_FaultFlags;
} HvacInputSnapshotType;

static HvacInputSnapshotType s_InputSnapshot = { 0U, 0U, 0U, 0U, 0U };
static uint8 s_u8_SafeEnable = HVAC_ENABLE_OK_U8;
static uint8 s_u8_SafeEnableInv = HVAC_ENABLE_INV_U8;
static uint8 s_u8_LastE2ECounter = 0U;
static boolean s_b_FailSafeLatched = FALSE;

static boolean Hvac_E2ECheck(const HvacInputSnapshotType * const p_In)
{
    uint8 u8_Delta;
    boolean b_Ok;

    u8_Delta = (uint8)(((uint16)p_In->u8_Counter + 16U - (uint16)s_u8_LastE2ECounter) & 0x0FU);
    if ((u8_Delta >= 1U) && (u8_Delta <= HVAC_E2E_MAX_DELTA_U8))
    {
        b_Ok = (p_In->u16_Checksum == (uint16)(p_In->u8_Counter ^ p_In->u16_Pressure_mbar));
    }
    else
    {
        b_Ok = FALSE;
    }
    s_u8_LastE2ECounter = p_In->u8_Counter;
    return b_Ok;
}

void Ctrl_ValidateAndGate(const HvacInputSnapshotType * const p_In)
{
    boolean b_E2EOk;
    boolean b_SafetyEnableOk;

    b_E2EOk = Hvac_E2ECheck(p_In);
    b_SafetyEnableOk = ((s_u8_SafeEnable == HVAC_ENABLE_OK_U8) &&
                        (s_u8_SafeEnableInv == HVAC_ENABLE_INV_U8));

    if ((b_E2EOk == TRUE) &&
        (b_SafetyEnableOk == TRUE) &&
        (p_In->u8_SensorValid != 0U) &&
        (p_In->u8_FaultFlags == 0U) &&
        (p_In->u16_Pressure_mbar <= 32000U))
    {
        s_b_FailSafeLatched = FALSE;
        (void)Rte_Write_BlowerReq(HVAC_BLOWER_NORMAL);
        (void)Rte_Write_CompressorReq(HVAC_COMPRESSOR_NORMAL);
    }
    else
    {
        s_b_FailSafeLatched = TRUE;
        (void)Rte_Write_BlowerReq(HVAC_BLOWER_FAIL_SAFE_MAX);
        (void)Rte_Write_FlapReq(HVAC_FLAP_WINDSHIELD_FRESH_AIR);
        (void)Rte_Write_CompressorReq(HVAC_COMPRESSOR_OFF);
        (void)Rte_Write_PtcReq(HVAC_PTC_OFF);
        (void)Rte_Write_WarnReq(TRUE);
        (void)Dem_SetEventStatus(HVAC_EVT_E2E_OR_SENSOR_FAULT, DEM_EVENT_STATUS_FAILED);
    }
}
```

The 32000 mbar pressure comparison is **(illustrative)** and maps to `REQ-BODY-CLI-006` / `REQ-HVAC-CTRL-007`; fail-safe requests implement `REQ-BODY-CLI-004` / `REQ-BODY-CLI-009` / `REQ-HVAC-CTRL-011`; Dem reporting implements `REQ-BODY-CLI-010` / `REQ-HVAC-DIAG-005`. All numeric constants are illustrative pending calibration.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| Automotive HVAC control modules integrate multi half-bridge flap drivers and blower drivers with diagnostic functions | [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control); [IC Navigator HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/) | Vendor claim; accessed 2026-12-25. Integrated-variant allocation is **(assumption)** |
| FMVSS 103 / 49 CFR 571.103 governs windshield defrosting and defogging; EU MAC Directive and SAE J639 govern R1234yf safety | [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103); [Directive 2006/40/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040); [US EPA MVAC](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) | Regulation / authority; accessed 2026-12-25. 1 s defrost and 32 bar pressure values are **(illustrative)** |
| LIN 2.x / ISO 17987 and CAN FD / ISO 11898-1 are the body sub-bus and backbone standards; UDS is ISO 14229 | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 11898-1:2024](https://www.iso.org/standard/86384.html); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) | Standards; accessed 2026-12-25. Frame cycles, counter widths and timeouts are **(illustrative)** |
| ASPICE 4.1 defines SYS.1-SYS.3, HWE.1-HWE.3 and SWE.1-SWE.4 outcome labels; ISO 26262:2018 supplies HARA, safety goals, TSRs and SSR; ISO/SAE 21434 covers TARA | [ASPICE 4.1](https://www.automotivespice.com/); [ISO 26262:2018](https://www.iso.org/standard/68383.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Standards; accessed 2026-12-25. Provisional ASIL A and FTTI values are **(illustrative)** |
| MISRA C:2025 and CERT C support static allocation, bounded loops, explicit initialisation and defensive code patterns | [MISRA C:2025](https://misra.org.uk/product/misra-c2025/); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) | Standards; accessed 2026-12-25. C snippet and budgets are **(illustrative)** |
| Anti-fogging and PM2.5 sensors are production components for adaptive climate functions | [Sensirion anti-fogging sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor); [Sensirion particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor) | Vendor claim; accessed 2026-12-25. 85 % RH and 10 min timer are **(illustrative)** |

## References

1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - repository baseline.
2. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25.
3. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
4. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
5. [MISRA C:2025](https://misra.org.uk/product/misra-c2025/) - accessed 2026-12-25.
6. [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-25.
7. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
8. [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
9. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) - accessed 2026-12-25.
10. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
11. [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
12. [49 CFR 571.103 - FMVSS 103](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25.
13. [Directive 2006/40/EC (MAC Directive)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040) - accessed 2026-12-25.
14. [US EPA - Acceptable Refrigerants and their Impacts](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) - accessed 2026-12-25.
15. [Infineon - HVAC control module](https://www.infineon.com/application/automotive-hvac-control) - accessed 2026-12-25.
16. [IC Navigator - Automotive HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/) - accessed 2026-12-25.
17. [Sensirion Automotive - Anti-fogging / Auto-defrost sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor) - accessed 2026-12-25.
18. [Sensirion Automotive - Particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor) - accessed 2026-12-25.
19. [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md).
20. [Architecture](architecture.md) | [Working Concept](working-concept.md) | [Requirements Trace](requirements-trace.md).
