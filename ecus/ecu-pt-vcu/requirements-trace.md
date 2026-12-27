# ECU-PT-VCU Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

## 3. Mandatory Requirement Types (8 Groups, 33 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to gap ledger `G-01`, `G-11`, `G-13`, `G-15`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-VCU` shall acquire dual redundant pedal channels with inverse-slope plausibility and compute driver-requested wheel torque in Nm | Prevents single-channel stuck-pedal unintended acceleration | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`, `REQ-PT-SAF-003`; `ECU-PT-VCU` | `UTP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-FUN-002` | `SYS.2` | `ECU-PT-VCU` shall cap torque by the minimum of BMS discharge power limit, ESC stability truncation, thermal derate and HPC energy policy, with ESC truncation taking precedence | Single arbitration point prevents conflicting propulsion authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`, `REQ-PT-SAF-001`; `ECU-PT-BMS`, `ECU-CH-ESC` | `STP-VCU-001`, `ITP-VCU-001`, `ATP-VCU-001` | `UC-VCU-02` |
| `REQ-PT-VCU-FUN-003` | `SWE.1` | `ECU-PT-VCU` shall split regenerative braking demand within `ECU-PT-BMS` charge-power limit and announce `PropulsionUnavailable` to D2 brake control on safe state | Regen and friction handover must preserve braking | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`; `ECU-PT-BMS`, `ECU-CH-ESC` | `ITP-VCU-002`, `ATP-VCU-001` | `UC-VCU-04` |
| `REQ-PT-VCU-FUN-004` | `SYS.2` | `ECU-PT-VCU` shall dispatch distinct fast-path and slow-path torque requests per AUTOSAR `CP_EXP_AIPowertrain` and supervise actual torque against a calibrated tolerance band | Fast ignition/inverter reaction and slow air-path dynamics need different paths; tolerance prevents false unintended-torque classification (SAE 2023-01-0548) | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`, `REQ-PT-PERF-001`; `ECU-PT-MCU`, `ECU-PT-ECM` | `STP-VCU-001`, `ITP-VCU-002` | `UC-VCU-03` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-PERF-001` | `SYS.1` / `SYS.2` | End-to-end pedal-to-torque FTTI shall be bounded to 20 ms *(illustrative D1 split; compare sourced <= 60 ms unwanted-torque example [S-03])* including acquisition, CAN FD transport, arbitration and inverter reaction | ISO 26262 FTTI allocation for unintended acceleration | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-001`; `ECU-PT-VCU`, `ECU-PT-MCU` | `ATP-VCU-001`, `STP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-PERF-002` | `SYS.2` | `PT_VCU_TorqueCmd` shall cycle at 2–10 ms *(illustrative)* with message-age timeout of 20 ms *(illustrative)* before safe torque off | Bounded staleness prevents actuation on obsolete commands | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-EAXLE`, `ECU-PT-MCU` | `STP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01`, `UC-VCU-08` |
| `REQ-PT-VCU-PERF-003` | `SWE.3` | Dual pedal divergence above 5 percent full scale for more than 20 ms *(illustrative)* shall force torque zero inside the allocated FTTI | Detects stuck or drifted pedal channel before actuation | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-PT-VCU` | `UTP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-PERF-004` | `SWE.2` | ASIL-D torque runnables shall have WCET below 40 percent of the 10 ms task period *(illustrative)* with FFI timing protection against QM SOME/IP translation | Bounded execution and freedom from interference | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-VCU` | `ITP-VCU-003`, `UTP-VCU-002` | `UC-VCU-05` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-SAF-001` | `SYS.1` | Safety Goal `SG-PT-001` (`HAZ-PT-001`): no unintended positive drive torque exceeding driver demand shall occur | ISO 26262-3:2018 HARA safety goal for propulsion | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-VCU` | `ATP-VCU-001`, `STP-VCU-001` | `UC-VCU-01`, `UC-VCU-03` |
| `REQ-PT-VCU-SAF-002` | `SYS.2` | TSR `TSR-PT-001`: ESC stability truncation and velocity-limiter objects shall override propulsion requests on the CAN FD path; no SOME/IP service may override them | Stability truncation has safety priority (`G-11`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-003`; `ECU-CH-ESC` | `STP-VCU-001`, `ITP-VCU-001` | `UC-VCU-02` |
| `REQ-PT-VCU-SAF-003` | `SWE.1` | SSR `SSR-PT-001`: E2E CRC, live counter, Data ID and timeout shall be verified on every torque, power-limit and stability-truncation signal before use; transformer return code checked by SWC | AUTOSAR E2E Library alone is insufficient without network-specific error-detection demonstration | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-VCU` | `ITP-VCU-001`, `UTP-VCU-001` | `UC-VCU-01`, `UC-VCU-08` |
| `REQ-PT-VCU-SAF-004` | `SWE.3` | Safety enables shall use dual-inverted storage with independent read-back and window watchdog supervision in ASIL-D runnables | Detects stuck-at and single-point faults in safety storage | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-VCU` | `UTP-VCU-003` | `UC-VCU-01`, `UC-VCU-06` |
| `REQ-PT-VCU-SAF-005` | `SYS.1` | On any ASIL-D VCU fault the defined safe state shall be torque zero plus propulsion-unavailable flag to D2 brake control and HV safe-state request where applicable | Enables friction-brake handover and prevents uncontrolled propulsion | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-CH-ESC`, `ECU-PT-BMS` | `ATP-VCU-002`, `STP-VCU-002` | `UC-VCU-01`..`04` |
| `REQ-PT-VCU-SAF-006` | `SYS.2` | Closed `VLP-001` split-brain arbitration: bind one signed priority table at secure boot (`HPC-CENTRAL` advisory < `HPC-ADAS` supervision < local ASIL-D pedal/ESC/BMS gates); on divergent accel/decel requests or stale priority table after a zone reset, ignore all SOME/IP requests and hold driver-pedal-only torque under ESC truncation | Prevents two HPCs issuing conflicting authority after zone reset | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`, `ALG-SDV-003`; `HPC-CENTRAL`, `HPC-ADAS` | `STP-VCU-001`, `ITP-VCU-002` | `UC-VCU-02`, `UC-VCU-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-SEC-001` | `SYS.2` | VCU shall perform HSM-backed authenticated secure boot and reject unsigned pedal map, torque map or OTA images | UN R155 CSMS and UN R156 SUMS | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-VCU` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-SEC-002` | `SWE.2` | Safety-related CAN FD frames shall carry SecOC authenticity and freshness (`MAC` + monotonic Freshness Manager counter); backbone SOME/IP on `VAR-PSUV-001` shall use MACsec | Prevents spoofed torque and stability frames; AP SecOC interoperates with CP SecOC | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-VCU`, `ECU-NW-SW` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-08` |
| `REQ-PT-VCU-SEC-003` | `SWE.2` | Diagnostic writes (`0x2E`) and torque-actuator routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess; both remain distinct in ISO 14229-1:2026 | ISO 14229-1:2026 retains `0x27` and `0x29` with different security models | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-VCU` | `ITP-VCU-004`, `UTP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-SEC-004` | `SYS.2` | Propulsion calibration shall not be flashable in `READY` or `HV_PRECHARGE`; failed signature, boot or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-VCU` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-SEC-005` | `SWE.2` | Authentication failure count above calibrated threshold *(illustrative)* shall cause fail-silent frame rejection and latch a security DTC with audit log | Contains replay or spoofing without disturbing hardware HVIL | SEC P1 | `REQ-PT-SEC-006`; `ECU-PT-VCU` | `ITP-VCU-003`, `STP-VCU-004` | `UC-VCU-08` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-DIA-001` | `SWE.1` | VCU shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over DoIP via `ECU-NW-DIAG` and UDSonCAN bench path | Workshop access and OTA staging | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-VCU` | `ITP-VCU-004` | `UC-VCU-07` |
| `REQ-PT-VCU-DIA-002` | `SWE.1` | Expose DID `0xF190` VIN, `0xF18C` boot SW ID, `0xF40C` dual pedal channels, `0xF40D` active torque limits and `0xF40E` E2E counter state *(illustrative DID allocation)* | Root-cause analysis of torque complaints | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-VCU` | `ITP-VCU-004` | `UC-VCU-01`, `UC-VCU-07` |
| `REQ-PT-VCU-DIA-003` | `SWE.1` | RID `0x0307` pedal plausibility self-test and `0x0308` torque-zero output test shall execute only in `SERVICE` with `READY` false and HV de-energised *(illustrative RID)* | Prevents workshop actuation of live propulsion | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003`; `ECU-PT-VCU` | `ITP-VCU-004`, `STP-VCU-002` | `UC-VCU-07` |
| `REQ-PT-VCU-DIA-004` | `SYS.2` | DTCs `U0100`, `U0293`, `P1A10` pedal plausibility, `P1A11` torque command timeout and `P1A12` torque tolerance violation *(illustrative manufacturer-specific)* shall store freeze frame with dual pedal channels, torque limits, ESC truncation and E2E counter | Workshop and safety-case evidence | ASIL-D *(illustrative)* / P1 | `REQ-PT-DIA-005`, `REQ-PT-DIA-006`; `ECU-PT-VCU` | `ITP-VCU-004` | `UC-VCU-01`..`03` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-CFG-001` | `DOM` / `SYS.1` | `VAR-CEV-001` shall activate single-motor BEV torque targets and disable ICE targets; `VAR-PSUV-001` shall activate dual-motor `EAXLE`/`AWD` and hybrid `HCU`/`ISG`; `VAR-CVAN-001` shall activate `ECM`/`TCM`/`PCM` ICE targets | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`; `ECU-PT-VCU` | `ATP-VCU-003`, `STP-VCU-003` | `UC-VCU-02`, `UC-VCU-03` |
| `REQ-PT-VCU-CFG-002` | `SYS.2` | Signed configuration shall bind pedal map, variant max torque, fast/slow split table and E2E profile allocation per PDU at secure boot | Prevents cross-variant torque map mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `G-13` | `STP-VCU-003`, `ITP-VCU-003` | `UC-VCU-07` |
| `REQ-PT-VCU-CFG-003` | `SWE.2` | Variant mismatch between pedal map, inverter limits and `ECU-PT-BMS` pack limits shall inhibit `READY` | Single consistent energy and torque envelope | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-BMS` | `STP-VCU-003`, `ITP-VCU-002` | `UC-VCU-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-IF-001` | `SWE.2` | `PT_VCU_TorqueCmd` on PT-CAN FD shall carry fast and slow wheel torque in Nm, motor speed in rpm, request flags and tolerance band, IEC 60559 little-endian, E2E Profile 4 for extended FD PDU or Profile 11 for <= 8-byte PDU + SecOC MAC | Deterministic shared interpretation, corruption detection and per-PDU profile selection (`G-13`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `G-13`; `ECU-PT-MCU`, `ECU-PT-EAXLE` | `ITP-VCU-001`, `STP-VCU-001` | `UC-VCU-03` |
| `REQ-PT-VCU-IF-002` | `SWE.2` | `PT_BMS_PowerLimits` (charge/discharge kW, pack V, SOC %, max cell deg C) and `CH_ESC_StabilityTorqueLimit` shall be E2E checked with CRC, counter and timeout before arbitration; ESC signal uses CAN FD only | Single energy envelope and stability priority | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`, `REQ-PT-IF-003`; `ECU-PT-BMS`, `ECU-CH-ESC` | `ITP-VCU-001`, `UTP-VCU-001` | `UC-VCU-02` |
| `REQ-PT-VCU-IF-003` | `SWE.2` | Dual pedal channels shall use independent ratiometric inputs with inverse-slope scaling, E2E protection and live counter; divergence above threshold forces torque zero | Detects stuck-at and common-cause sensor faults | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-PT-VCU` | `UTP-VCU-001`, `ITP-VCU-001` | `UC-VCU-01` |
| `REQ-PT-VCU-IF-004` | `SYS.2` | **G-11 prohibition:** SOME/IP services `PT.EnergyPolicy` and `PT.DriveModeState` shall carry application-level freshness counters, be Signal-to-Service translated behind an FFI boundary, and **never** carry `PT_VCU_TorqueCmd`, fast/slow torque, `CH_ESC_StabilityTorqueLimit`, `PT_BMS_PowerLimits`, HVIL or contactor commands | No SOME/IP message may close the torque loop; on timeout VCU holds last valid local policy | ASIL-D / SEC / P0 | `G-11`, `G-15`; `REQ-PT-IF-006` | `STP-VCU-004`, `ITP-VCU-003` | `UC-VCU-05` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-VCU-ENV-001` | `HWE` | VCU shall satisfy UN R10 EMC immunity/emissions and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads including -75 V / +37 V / +10 V ISO 7637-2 pulses on 12 V supply *(sourced UN R10 levels [S-44 reference in D1 evidence])* | Ignition and inverter switching EMI must not perturb torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003` | `STP-VCU-002`, `ATP-VCU-003` | `UC-VCU-01`, `UC-VCU-08` |
| `REQ-PT-VCU-ENV-002` | `HWE` | VCU control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip down to 6 V *(illustrative)* with hold-up capacitance and auxiliary shedding | No unintended torque or reset during crank dip | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-EN-EFUSE` | `STP-VCU-002`, `ITP-VCU-002` | `UC-VCU-06` |
| `REQ-PT-VCU-ENV-003` | `HWE` | Under-hood VCU shall meet 105 deg C ambient class *(illustrative)* and LV 124 electrical/environmental classes | Engine-bay thermal soak | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-VCU-002` | `UC-VCU-06` |
| `REQ-PT-VCU-ENV-004` | `HWE` | Standby current shall align with µA-class SBC standby *(assumption, G-14)* and VCU share of the <= 25 mA aggregate D1 quiescent target *(illustrative)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-004`; `G-14` | `ATP-VCU-003`, `STP-VCU-002` | `UC-VCU-06` |

---
