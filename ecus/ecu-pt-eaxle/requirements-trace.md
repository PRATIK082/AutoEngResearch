# ECU-PT-EAXLE Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-FUN-001` | `SYS.2` / `SWE.1` | In supervised mode, `ECU-PT-EAXLE` shall split the E2E-validated `ECU-PT-VCU` axle torque request between two inverter channels within per-channel capability, ESC truncation and BMS power limits | Bounds axle torque under asymmetric capability | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`; `ECU-PT-VCU`; `ECU-PT-MCU` | `STP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-01`, `UC-EAXLE-05` |
| `REQ-PT-EAXLE-FUN-002` | `SWE.1` | `ECU-PT-EAXLE` shall command differential lock or half-shaft disconnect only when vehicle speed and left/right torque differential are inside the calibrated envelope, with independent position confirmation | Unlock/lock outside envelope destabilises the axle | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-002` | `UTP-EAXLE-002`, `ITP-EAXLE-002` | `UC-EAXLE-03` |
| `REQ-PT-EAXLE-FUN-003` | `SWE.1` | `ECU-PT-EAXLE` shall verify cross-motor actual torque, speed and DC-link coherence against the split command and detect divergence outside the calibrated tolerance band | Early detection of single-channel malfunction prevents yaw disturbance | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-PT-MCU` | `UTP-EAXLE-003`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-FUN-004` | `SWE.1` | `ECU-PT-EAXLE` shall apply the minimum of local thermal caps and any timed `HPC-CENTRAL` advisory split, falling back to local last-valid policy on advisory timeout | HPC policy is supervisory, never a safety torque loop (`G-15`) | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-009`; `G-15` | `ITP-EAXLE-003`, `STP-EAXLE-004` | `UC-EAXLE-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-PERF-001` | `SYS.2` | Axle split supervision shall execute at 2 ms *(illustrative)* with CAN FD command cycle 2–10 ms *(illustrative)* and torque command timeout 20 ms *(illustrative)* | Bounds staleness of dual-motor torque commands | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002` | `STP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-PERF-002` | `SYS.1` | Vehicle-level unintended axle torque shall be driven to the inverter safe state within the OEM HARA FTTI; published examples are <=60 ms for stability-threatening unwanted torque [S-03] and 200 ms / 750 ms for inverter-derived examples [S-04][S-05] | Separates vehicle-level torque FTTI from microsecond power-device protection (`G-10`) | ASIL-C/D *(illustrative)* / P0 | `REQ-PT-PERF-003`; `G-10` | `ATP-EAXLE-002`, `STP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-PERF-003` | `HWE` / `SWE.3` | Inverter DESAT/overcurrent hardware protection (<2 µs reporting, 110 ns response class [S-36][S-38]) shall remain inside `ECU-PT-MCU`, with fault word reported to the coordinator within 10 ms *(illustrative)* | Coordinator supervision cannot replace gate-driver hardware speed | ASIL-D *(illustrative)* / P0 | `G-10`; `ECU-PT-MCU` | `STP-EAXLE-002`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-PERF-004` | `SWE.2` | HPC advisory split timeout shall be 50 ms *(illustrative)* followed by last-valid local policy, with no SOME/IP message in the fast torque path | Enforces `G-11`/`G-15` boundary | ASIL-B / SEC P1 | `G-11`; `G-15` | `ITP-EAXLE-003` | `UC-EAXLE-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-SAF-001` | `SYS.1` | Safety Goal `SG-PT-EAXLE-01`: avoid unintended acceleration or braking axle torque and avoid yaw-destabilising cross-motor torque asymmetry | Published inverter goals span ASIL-C/D unintended torque, ASIL-C unintended braking and ASIL-A loss of drive [S-04]; catalog blanket ASIL-D is *(illustrative pending OEM HARA)* | ASIL-C/D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `G-01` | `ATP-EAXLE-002`, `HAZ-EAXLE-001` | `UC-EAXLE-01`, `UC-EAXLE-02` |
| `REQ-PT-EAXLE-SAF-002` | `SYS.2` | TSR `TSR-PT-EAXLE-01`: cross-motor plausibility shall compare commanded split, actual torque and speed on both channels and transition to safe torque off / ASC / freewheeling coordinated with each inverter safety concept on divergence | Dual-channel independent monitoring prevents single-point unintended torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `G-10` | `STP-EAXLE-002`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-SAF-003` | `SWE.1` | SSR `SSR-PT-EAXLE-01`: all safety-relevant CAN FD signals (`PT_EAXLE_ActualTorque`, both `PT_MCU_ActualTorque`, `EscTqCluPtMaxFast`, `PT_BMS_PowerLimits`) shall be checked for E2E CRC, live counter, Data ID and timeout before use | AUTOSAR E2E return codes must be checked by SWC, not only configured in the transformer | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005` | `UTP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-01`, `UC-EAXLE-05` |
| `REQ-PT-EAXLE-SAF-004` | `SWE.3` / `SWE.4` | Safety enables and split bounds shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects stuck-at and single-point faults per AUTOSAR safety requirements | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006` | `UTP-EAXLE-004`, `ITP-EAXLE-003` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-SAF-005` | `SYS.1` | On any ASIL-D axle fault the defined safe state shall be zero axle torque request to both inverters with inverter safe state confirmed, diff unlocked and propulsion-unavailable flag to `ECU-PT-VCU` | Consistent with D1 safe state and chassis stability expectation | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-CH-ESC` | `ATP-EAXLE-002`, `STP-EAXLE-002` | `UC-EAXLE-02`, `UC-EAXLE-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-SEC-001` | `SYS.2` | Coordinator shall perform authenticated secure boot with HSM-stored keys and reject unsigned torque-vectoring calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 | SEC P0 | `REQ-PT-SEC-001`; [ecu-sy-ota.md](./ecu-sy-ota.md) | `STP-EAXLE-004`, `ITP-EAXLE-003` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-SEC-002` | `SWE.2` | Dual CAN FD torque command and feedback frames shall carry SecOC MAC and freshness with Freshness Manager synchronisation | Prevents spoofed split demands and fabricated actual torque [S-18] | SEC P0 | `REQ-PT-SEC-002`; [ecu-sy-sec.md](./ecu-sy-sec.md) | `ITP-EAXLE-003` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-SEC-003` | `SWE.2` | HPC advisory split service shall be authenticated and rate-limited with no direct write path to fast inverter command PDUs | FFI between Adaptive policy domain and CP safety torque loop (`G-15`) | ASIL-D / SEC P0 | `REQ-PT-SEC-004` | `STP-EAXLE-004`, `ITP-EAXLE-003` | `UC-EAXLE-04` |
| `REQ-PT-EAXLE-SEC-004` | `SYS.2` | Authentication failure counter above calibrated threshold *(illustrative)* shall cause fail-silent rejection, zero split increment and security DTC with audit log | UN R155 containment without disturbing inverter hardware protection | SEC P1 | `REQ-PT-SEC-006` | `ITP-EAXLE-003` | `UC-EAXLE-02` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-DIA-001` | `SWE.1` | Coordinator shall implement UDS `0x10`, `0x27` SecurityAccess, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` and `0x29` Authentication where OEM PKI is deployed, distinguishing `0x27` from `0x29` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001` | `ITP-EAXLE-004` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-DIA-002` | `SWE.1` | Coordinator shall expose DID `0xF190` VIN, `0xF195` serial, `0xF18C` boot SW ID, `0xF430` left/right actual torque and `0xF431` axle split ratio *(illustrative DID allocation)* | Field diagnosis of split and plausibility faults | QM / P1 | `REQ-PT-DIA-002` | `ITP-EAXLE-004` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-DIA-003` | `SWE.1` | RID `0x0430` differential lock test and `0x0431` cross-motor plausibility self-test shall execute only in `SERVICE` with HV de-energised and axle stationary *(illustrative RID allocation)* | Prevents workshop-induced axle movement or yaw event | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003` | `ITP-EAXLE-004`, `STP-EAXLE-002` | `UC-EAXLE-07` |
| `REQ-PT-EAXLE-DIA-004` | `SYS.2` | DTCs `P0A93`, `P1A50`, `P1A51`, `U0100`, `U0293`, `U0300` shall store freeze frame with left/right torque, speed, ESC limit, inverter fault word and split ratio | Diagnosis of dual-channel coherence faults | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-005` | `ITP-EAXLE-004` | `UC-EAXLE-02`, `UC-EAXLE-04` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-CFG-001` | `DOM` / `SYS.1` | Signed configuration shall select `SUPERVISED_DUAL_MOTOR` or `VCU_DUAL_MCU_FALLBACK`, binding motor count, inverter channels, differential hardware presence and axle gear ratio at secure boot | Resolves `G-05` by making production fallback an explicit first-class variant | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`; `G-05` | `ATP-EAXLE-003`, `STP-EAXLE-003` | `UC-EAXLE-06` |
| `REQ-PT-EAXLE-CFG-002` | `SYS.2` | Torque command tolerance band, split limits and thermal caps shall be bound to the signed `ECU-PT-MCU` and `ECU-PT-BMS` datasets; mismatch inhibits `READY` | Aligns tolerance derivation with SAE 2023-01-0548 intent and prevents incoherent split | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `G-10` | `STP-EAXLE-003`, `ITP-EAXLE-002` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-CFG-003` | `SWE.2` | In fallback mode the coordinator shall disable split publication and suppress its own DTCs; `ECU-PT-VCU` and two `ECU-PT-MCU` own the split | Prevents phantom faults and duplicate torque authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-004`; `G-05` | `STP-EAXLE-003`, `ITP-EAXLE-003` | `UC-EAXLE-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-IF-001` | `SWE.2` | `PT_EAXLE_ActualTorque` and per-channel split commands shall carry torque in Nm, speed in rpm, inverter status and DC-link voltage in V, little-endian, E2E Profile 4 with 16-bit counter, 32-bit CRC (0xF4ACFB13) and Data ID | Payload-dependent AUTOSAR P4 selection for CAN FD [S-17] | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-VCU`; `ECU-PT-MCU` | `ITP-EAXLE-001`, `UTP-EAXLE-001` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-IF-002` | `SWE.2` | Fast axle torque path shall use AUTOSAR CP CAN FD `EXP_AIPowertrain` fast/slow torque semantics; SOME/IP and Signal-to-Service Translation shall carry advisory policy only | No Ethernet service in the torque loop (`G-11`) | ASIL-D / SEC P0 | `REQ-PT-SEC-002`; `G-11` | `ITP-EAXLE-001`, `ITP-EAXLE-003` | `UC-EAXLE-04` |
| `REQ-PT-EAXLE-IF-003` | `SYS.2` | `EscTqCluPtMaxFast` / `EscTqCluPtMinFast` and `VlcTqWhlPtMax/Min` from `ECU-CH-ESC` shall take precedence over axle vectoring and advisory split requests | ESC stability truncation authority (`G-16`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`; `ECU-CH-ESC` | `STP-EAXLE-001`, `ITP-EAXLE-001` | `UC-EAXLE-05` |
| `REQ-PT-EAXLE-IF-004` | `SWE.2` | Inverter DESAT/OC fault words and safe-state confirmations from both `ECU-PT-MCU` shall be E2E-protected and aggregated for coordinator plausibility; hardware inverter protection remains local | Separates power-device protection time from vehicle torque FTTI (`G-10`) | ASIL-D *(illustrative)* / P0 | `G-10`; `ECU-PT-MCU` | `ITP-EAXLE-002` | `UC-EAXLE-02` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-EAXLE-ENV-001` | `HWE` | Coordinator electronics shall withstand UN R10 07 series immunity levels (30 V/m ALSE over 90 percent of 20–2000 MHz, 10 V/m over 2000–6000 MHz) and ISO 7637-2 pulses -75 V / +37 V / +10 V on 12 V supply | EMC immunity contributes to the functional-safety external environment | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002` | `STP-EAXLE-005`, `ATP-EAXLE-003` | `UC-EAXLE-01` |
| `REQ-PT-EAXLE-ENV-002` | `HWE` | Coordinator shall meet LV 124 and ISO 16750-1:2023 / ISO 16750-2:2023 environmental and electrical-load requirements in axle-housing ambient | Powertrain-bay thermal and vibration exposure | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-003` | `STP-EAXLE-005` | `UC-EAXLE-04` |
| `REQ-PT-EAXLE-ENV-003` | `HWE` | 12 V control supply shall survive `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance and auxiliary shedding; standby aligned with ~100 µA buck class *(illustrative target)* | Prevents loss of axle supervision at low supply (`G-14`) | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `G-14` | `STP-EAXLE-005`, `ITP-EAXLE-002` | `UC-EAXLE-02` |
| `REQ-PT-EAXLE-ENV-004` | `HWE` | HV-LV isolation and thermal supervision shall align with 100 Ω/V DC / 500 Ω/V AC regulatory floor and inverter junction cap | Axle-mounted electronics share the HV enclosure | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-006` | `STP-EAXLE-005`, `ATP-EAXLE-003` | `UC-EAXLE-04` |

---
