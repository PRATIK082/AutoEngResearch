# ECU-PT-MCU Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

## 3. Mandatory Requirement Types (8 Structured Groups, 29 Rows)

Each row uses the eight-column record format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical `ECU-PT-*` IDs from the [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and parent [domain derivation](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements (`REQ-MCU-FUN-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-MCU` shall execute field-oriented current control with resolver feedback and gate-driver DESAT/UVLO hardware shutdown | Traction inverter must self-protect faster than software loops [S14] | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-005`; `ECU-PT-MCU`, `ECU-PT-EAXLE` | `STP-MCU-002`, `ITP-MCU-001` | `UC-MCU-01`, `UC-MCU-03` |
| `REQ-MCU-FUN-002` | `SWE.1` | `FocTorqueCtl_SW` shall convert E2E-validated shaft torque request into `Id`/`Iq` references using MTPA below base speed and field weakening above base speed, with regeneration torque bounded by `PT_BMS_PowerLimits` | Single coherent torque-to-current law prevents overcurrent and reverse-torque conflict | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`, `REQ-PT-FUN-002`; `ECU-PT-MCU`, `ECU-PT-VCU` | `ITP-MCU-001`, `UTP-MCU-001` | `UC-MCU-01` |
| `REQ-MCU-FUN-003` | `SWE.1` | `GateDriverDesatGuard_SW` shall generate six centroid-aligned PWM channels with configurable deadtime and cross-conduction interlock, and shall latch STO on any gate-driver fault word or hardware FLT_n assertion | Deadtime plus mutual interlock plus DESAT forms a layered bridge-short defence [S14] | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-005`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002`, `UTP-MCU-002` | `UC-MCU-03` |

### 3.2 Performance / timing requirements (`REQ-MCU-PERF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-PERF-001` | `SYS.2` / `SWE.2` | Inverter current-control task shall execute at 10–20 kHz PWM *(illustrative)* with current-loop runnable period <= 100 us *(illustrative)* and WCET below 40 percent of its period *(illustrative)* | Current loop must settle within a fraction of the electrical time constant | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-006`; `ECU-PT-MCU` | `ITP-MCU-002`, `UTP-MCU-002` | `UC-MCU-01` |
| `REQ-MCU-PERF-002` | `HWE` / `SWE.3` | Phase-current deviation above 10 percent of request for more than 5 ms *(illustrative)*, or DESAT/UVLO assertion, shall trip the gate driver in hardware independent of the application runnable | Commutation faults need microsecond-to-low-millisecond reaction *(assumption)*; confirms [S14] layered shutdown | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-003`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002` | `UC-MCU-03` |
| `REQ-MCU-PERF-003` | `SWE.1` | `PT_VCU_TorqueCmd` message age exceeding 20 ms *(illustrative)* or E2E sequence loss beyond configured `MaxDeltaCounter` shall force STO within 10 ms *(illustrative)* | AUTOSAR E2E detects loss/repetition but does not guarantee actuality [S6]; receiver must implement timeout | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`, `REQ-PT-SAF-005`; `ECU-PT-VCU`, `ECU-PT-MCU` | `ITP-MCU-001`, `STP-MCU-001` | `UC-MCU-01`, `UC-MCU-07` |

### 3.3 Safety requirements (`REQ-MCU-SAF-*`, ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-SAF-001` | `SYS.1` | Inherit Safety Goal `SG-PT-001`: no unintended positive drive torque exceeding driver demand shall occur (HARA `HAZ-PT-001`, FTTI 20 ms *(illustrative)*) | ISO 26262:2018 Part 3 HARA safety goal [S1]; electrical-shock and thermal hazards are treated separately under UN R100 / ISO 6469-3 | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-MCU`, `ECU-PT-VCU` | `ATP-MCU-001`, `STP-MCU-001` | `UC-MCU-01` |
| `REQ-MCU-SAF-002` | `SYS.2` | TSR for the inverter: independent torque-limit supervision shall verify commanded `Id`/`Iq` and realised phase currents against the pulse-count/wheel-speed plausibility envelope and force STO on divergence | Detect single-point current-sense, PWM or calculation faults before excess shaft torque [S2] | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`, `REQ-PT-SAF-006`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002` | `UC-MCU-01`, `UC-MCU-05` |
| `REQ-MCU-SAF-003` | `HWE` | Hardware safety mechanisms shall include lockstep core, independent window watchdog, PMIC voltage/clock monitor, hard-wired HVIL and STO, DESAT/UVLO/OCP comparators, and dual-inverted safety-enable storage | ASIL-D hardware architectural metrics require high single-point and latent fault coverage [S2], [S15] | ASIL-D *(illustrative)* / P0 | `HWE-PT-002`, `HWE-PT-004`, `REQ-PT-SAF-006`; `ECU-PT-MCU` | `STP-MCU-002`, `STP-MCU-004` | `UC-MCU-03`, `UC-MCU-06` |
| `REQ-MCU-SAF-004` | `SWE.1` | SSR `SSR-PT-001`: E2E CRC/counter/Data ID and freshness shall be verified before any torque command reaches the PWM peripheral; failure shall hold the last safe state (STO) | AUTOSAR E2E Profile 4 is detection only; consumer provides reaction [S4], [S6] | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-MCU`, `ECU-PT-VCU` | `ITP-MCU-001`, `UTP-MCU-001` | `UC-MCU-01`, `UC-MCU-07` |
| `REQ-MCU-SAF-005` | `SWE.3` / `SWE.4` | Safety enables shall use dual-inverted `enable` / `enable_inv` storage with independent read-back before gate release, and MISRA C:2025-bounded runnables with no dynamic allocation | Detect stuck-at faults in safety storage and avoid systematic timing faults | ASIL-D *(illustrative)* / P0 | `SWE4-PT-003`, `REQ-PT-SAF-006`; `ECU-PT-MCU` | `UTP-MCU-001`, `UTP-MCU-002` | `UC-MCU-01`, `UC-MCU-03` |
| `REQ-MCU-SAF-006` | `SYS.1` | Defined safe state on any ASIL-D inverter fault shall be STO plus active discharge request and propulsion-unavailable flag to D2 brake control | `REQ-PT-SAF-008` handover to friction braking | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-MCU`, `ECU-PT-HV-JB` | `ATP-MCU-001`, `STP-MCU-002` | `UC-MCU-03`, `UC-MCU-04` |

### 3.4 Security requirements (`REQ-MCU-SEC-*`, ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-SEC-001` | `SYS.2` | `ECU-PT-MCU` shall perform HSM-anchored authenticated secure boot and reject unsigned inverter calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 secure boot | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-MCU` | `STP-MCU-004`, `ITP-MCU-003` | `UC-MCU-07` |
| `REQ-MCU-SEC-002` | `SWE.2` | Safety-related CAN FD frames consumed by `ECU-PT-MCU` shall carry AUTOSAR SecOC authenticity and freshness; `VAR-PSUV-001` supervisory Ethernet traffic shall use MACsec | Prevent spoofed torque command or thermal-policy injection | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-MCU`, `ECU-PT-VCU` | `STP-MCU-004`, `ITP-MCU-003` | `UC-MCU-07` |
| `REQ-MCU-SEC-003` | `SWE.1` | Inverter calibration write `0x2E` and routine `0x31` shall require UDS `0x27` SecurityAccess, or `0x29` SecureAccess where supported, with security-event logging | ISO 14229-1 diagnostic access control | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-MCU` | `ITP-MCU-003`, `UTP-MCU-002` | `UC-MCU-07` |
| `REQ-MCU-SEC-004` | `SYS.2` | Calibration shall not be flashable in `READY` or `HV_PRECHARGE`; failed signature, boot or A/B activation shall roll back to the last known-good slot with anti-rollback counter | UN R156 authenticated update and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-MCU` | `STP-MCU-004`, `ITP-MCU-003` | `UC-MCU-07` |

### 3.5 Diagnostics requirements (`REQ-MCU-DIA-*`, UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-DIA-001` | `SWE.1` | `ECU-PT-MCU` shall support UDS ISO 14229-1 `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x3E` over DoIP via the central gateway or CAN FD for legacy benches *(illustrative service set)* | Common workshop access | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-MCU` | `ITP-MCU-003` | `UC-MCU-07` |
| `REQ-MCU-DIA-002` | `SWE.1` | Inverter DTCs `P0A93`, `U0293`, `U0100`, `P0AA6` and `P1Axx` *(illustrative OEM-specific range)* shall store freeze frame with torque request, resolved angle, DC-link voltage, phase currents, junction estimate and E2E counter state | Root-cause analysis of safety events | ASIL-D *(illustrative)* / P1 | `REQ-PT-DIA-005`; `ECU-PT-MCU` | `ITP-MCU-003`, `STP-MCU-002` | `UC-MCU-03`, `UC-MCU-04` |
| `REQ-MCU-DIA-003` | `SWE.2` | Dem event debounce, DTC aging and FiM denials shall be coordinated so QM diagnostic tasks cannot mask or delay ASIL-D STO transitions | Freedom from interference between diagnostics and control | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-006`, `REQ-PT-SAF-007`; `ECU-PT-MCU` | `ITP-MCU-003`, `UTP-MCU-002` | `UC-MCU-07` |

### 3.6 Configuration / variant requirements (`REQ-MCU-CFG-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-CFG-001` | `DOM` / `SYS.1` | Variant-bound calibration shall select single-motor (`VAR-CEV-001`), dual-motor front/rear role (`VAR-PSUV-001`), or non-fitted (`VAR-CVAN-001` ICE) inverter parameters at secure boot from signed data | Prevent cross-variant power-stage mismatch | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`, `REQ-PT-CFG-006`; `ECU-PT-MCU` | `ATP-MCU-001`, `STP-MCU-004` | `UC-MCU-01` |
| `REQ-MCU-CFG-002` | `SWE.2` | Mismatch between inverter current/speed limits, `ECU-PT-BMS` pack limits and `ECU-PT-VCU` pedal/torque map shall inhibit `READY` | Prevent cross-variant calibration mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-MCU`, `ECU-PT-VCU`, `ECU-PT-BMS` | `ITP-MCU-003` | `UC-MCU-02`, `UC-MCU-07` |

### 3.7 Interface requirements (`REQ-MCU-IF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-IF-001` | `SWE.2` | `PT_VCU_TorqueCmd` on PT-CAN FD shall carry wheel/shaft torque in Nm, speed limit in rpm and torque-limit flags, IEC 60559 little-endian with AUTOSAR E2E Profile 4 (16-bit Length, 16-bit Counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit Data ID) *(illustrative signal layout; profile fields sourced from [S8])* | Deterministic shared interpretation and corruption detection | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-VCU`, `ECU-PT-MCU` | `ITP-MCU-001`, `STP-MCU-001` | `UC-MCU-01` |
| `REQ-MCU-IF-002` | `SWE.2` | `PT_BMS_PowerLimits` shall carry charge/discharge power in kW, pack voltage in V, SOC in percent and max cell temperature in deg C, little-endian with E2E Profile 4/11 *(illustrative layout)* | Common energy envelope for regen and drive caps | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-BMS`, `ECU-PT-MCU` | `ITP-MCU-001` | `UC-MCU-01`, `UC-MCU-04` |
| `REQ-MCU-IF-003` | `SWE.2` | `PT_MCU_ActualTorque` shall report realised torque in Nm, DC-link voltage in V, inverter temperature in deg C, STO state and E2E status at 10 ms *(illustrative)* cycle; resolver/ADC raw channels are internal to the ECU | Closed-loop supervision by `VCU`/`EAXLE` and workshop visibility | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`, `REQ-PT-DIA-005`; `ECU-PT-MCU`, `ECU-PT-EAXLE` | `STP-MCU-001`, `ITP-MCU-002` | `UC-MCU-01`, `UC-MCU-04` |
| `REQ-MCU-IF-004` | `HWE` / `SWE.2` | Hard-wired HVIL loop, STO enable line and active-discharge command shall bypass CAN FD, Ethernet and the application scheduler; gate-driver FLT_n and SPI fault word are sampled by the safety monitor | Hardware trip cannot depend on bus availability | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-004`, `REQ-PT-FUN-005`; `ECU-PT-MCU`, `ECU-PT-HV-JB` | `STP-MCU-002` | `UC-MCU-03`, `UC-MCU-06` |

### 3.8 Environmental / EMC / thermal / power requirements (`REQ-MCU-ENV-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-ENV-001` | `HWE` | Inverter control electronics shall withstand 105 deg C ambient class with liquid-cold-plate baseplate and gate-driver junction below 125 deg C *(illustrative)* | Under-hood and power-module thermal soak | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-MCU` | `STP-MCU-002` | `UC-MCU-04` |
| `REQ-MCU-ENV-002` | `HWE` | Inverter HV enclosure and harness shall meet UN R10 EMC immunity and UN R100 direct/indirect contact, isolation resistance and water-exposure requirements | SiC switching EMI and HV shock prevention [S9], [S10] | QM / ASIL-D interface *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-006`; `ECU-PT-MCU` | `ATP-MCU-002`, `STP-MCU-003` | `UC-MCU-03`, `UC-MCU-06` |
| `REQ-MCU-ENV-003` | `HWE` | Control electronics shall remain operational during cold-crank LV dip on `PWR-LV-CRITICAL` with hold-up capacitance and auxiliary shedding *(assumption)* | No gate glitch or contactor chatter during crank dip | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002` | `UC-MCU-06` |
| `REQ-MCU-ENV-004` | `HWE` | Inverter electronics shall meet LV 124 electrical environmental test classes and 3–8 mA *(illustrative)* quiescent current contribution | Component electrical robustness and parked-energy budget | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-MCU` | `STP-MCU-002`, `ATP-MCU-002` | `UC-MCU-06` |

---
