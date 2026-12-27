# ECU-PT-TCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-FUN-001` | `SWE.1` | `ECU-PT-TCM` shall compute target gear from selector, vehicle speed, pedal demand and shift map, and request torque intervention from `ECU-PT-ECM`/`ECU-PT-PCM` per AUTOSAR fast/slow path semantics | Coordinated shift avoids clutch slip and driveline shock | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-TCM`; `ECU-PT-ECM`; `ECU-PT-PCM` | `UTP-TCM-001`, `ITP-TCM-001` | `UC-TCM-01` |
| `REQ-PT-TCM-FUN-002` | `SWE.1` | `ECU-PT-TCM` shall regulate clutch pressure by closed-loop solenoid current control with fill-time adaptation over ATF temperature and ageing | Maintains repeatable shift time and creep torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-TCM` | `UTP-TCM-002`, `ITP-TCM-001` | `UC-TCM-01`, `UC-TCM-02` |
| `REQ-PT-TCM-FUN-003` | `SYS.2` | `ECU-PT-TCM` shall supervise actual gear ratio from input/output speed sensors against commanded gear and inhibit engagement on implausibility | Prevents wrong-gear or simultaneous-clutch torque path | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM` | `ITP-TCM-002`, `STP-TCM-002` | `UC-TCM-03` |
| `REQ-PT-TCM-FUN-004` | `SWE.1` | `ECU-PT-TCM` shall detect solenoid open/short, pressure-sensor offset and speed-sensor drop-out and report standardised DTCs with freeze frame | Field diagnosability and OBD compliance | ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-004`; `ECU-PT-TCM`; `ECU-SY-DCM` | `ITP-TCM-003`, `UTP-TCM-003` | `UC-TCM-05` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-PERF-001` | `SYS.2` | Shift decision and torque-intervention request shall execute every 10 ms *(illustrative)* with maximum jitter 1 ms *(illustrative)* | Bounds staleness of engine-torque intervention during shift | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-TCM`; `ECU-PT-ECM` | `STP-TCM-001`, `ITP-TCM-001` | `UC-TCM-01` |
| `REQ-PT-TCM-PERF-002` | `HWE` / `SWE.3` | Clutch-pressure current loop shall execute every 2 ms *(illustrative)* with solenoid-current read-back within 1 ms *(illustrative)* | Hydraulic fill dynamics require fast inner loop | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-006`; `ECU-PT-TCM` | `ITP-TCM-001`, `UTP-TCM-002` | `UC-TCM-01`, `UC-TCM-02` |
| `REQ-PT-TCM-PERF-003` | `SYS.2` | Clutch tie-up or ratio implausibility shall reach both-clutches-open safe state within 100 ms FTTI *(illustrative)*; FTTI shall be reconciled with published 300 ms DCT process-safety-time example | Bounds unintended driveline torque or blocking | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM` | `STP-TCM-002`, `ATP-TCM-002` | `UC-TCM-03` |
| `REQ-PT-TCM-PERF-004` | `SYS.2` | `PT_TCM_GearActual` shall cycle at 10 ms *(illustrative)* with 20 ms *(illustrative)* message-age timeout before torque-intervention withdrawal | Prevents actuation on obsolete gear state | ASIL-D *(illustrative)* / P1 | `REQ-PT-IF-001`; `ECU-PT-TCM`; `ECU-PT-VCU` | `ITP-TCM-002` | `UC-TCM-06` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-SAF-001` | `SYS.1` | Safety Goal `SG-PT-TCM-001`: the transmission shall not block the output shaft by simultaneous engagement of two clutches or produce unintended drive torque above driver demand | ISO 26262-3 HARA for DCT clutch tie-up and unintended creep; ASIL is goal-derived *(published ASIL-C / 300 ms example)* | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM`; `ECU-PT-ECM` | `ATP-TCM-002`, `STP-TCM-002` | `UC-TCM-03` |
| `REQ-PT-TCM-SAF-002` | `SYS.2` | TSR `TSR-PT-TCM-01`: creep torque shall be bounded by comparing engine torque contribution, input speed and vehicle speed; excess creep torque within FTTI shall command neutral and torque zero | Prevents low-speed unintended acceleration during creep | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM`; `ECU-CH-ESC` | `STP-TCM-002`, `ITP-TCM-002` | `UC-TCM-02`, `UC-TCM-03` |
| `REQ-PT-TCM-SAF-003` | `SWE.1` | SSR `SSR-PT-TCM-01`: every safety-related signal (`PT_TCM_GearActual`, `PT_TCM_ClutchPress`, `TrsmTqCluMaxFastReqforShiftIntv`, `ZCU_Heartbeat`) shall pass E2E CRC, live counter and timeout validation before use | AUTOSAR E2E Library alone is insufficient without profile and network analysis | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-TCM` | `UTP-TCM-004`, `ITP-TCM-002` | `UC-TCM-01`, `UC-TCM-06` |
| `REQ-PT-TCM-SAF-004` | `SWE.3` / `SWE.4` | Solenoid safety enables shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects stuck-at and single-point faults in clutch actuation path | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-TCM` | `UTP-TCM-004`, `ITP-TCM-003` | `UC-TCM-02`, `UC-TCM-03` |
| `REQ-PT-TCM-SAF-005` | `SYS.1` | On any ASIL-D TCM fault the defined safe state shall be both clutches open, engine torque intervention to zero, propulsion-unavailable flag to `ECU-PT-VCU` and ESC friction-brake handover | Matches D1 safe state and preserves brake-system arbitration | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-TCM`; `ECU-PT-VCU` | `ATP-TCM-002`, `STP-TCM-002` | `UC-TCM-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-SEC-001` | `SYS.2` | TCM shall perform authenticated secure boot with HSM-stored keys and reject unsigned shift maps, clutch fill tables or OTA images | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-TCM` | `STP-TCM-004`, `ITP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-SEC-002` | `SWE.2` | Safety-related CAN FD frames shall carry SecOC MAC and freshness; E2E CRC shall be distinct from the CAN FD link CRC | Prevents spoofed gear or torque-intervention frames | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-TCM`; `ECU-PT-ECM` | `ITP-TCM-003` | `UC-TCM-06` |
| `REQ-PT-TCM-SEC-003` | `SWE.1` | Diagnostic write (`0x2E`) and routine (`0x31`) services shall require `0x27` SecurityAccess; where PKI-equipped, `0x29` Authentication (APCE/ACR) per ISO 14229-1:2026 shall be used with security-event logging | Distinguishes `0x27` seed-and-key from `0x29` certificate/challenge authentication | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-TCM` | `ITP-TCM-003`, `UTP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-SEC-004` | `SYS.2` | Calibration shall not be flashable in `READY`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-TCM` | `STP-TCM-004`, `ITP-TCM-003` | `UC-TCM-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-DIA-001` | `SWE.1` | TCM shall implement UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x3E` over DoIP via `ECU-NW-DIAG` or CAN FD for legacy benches per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-TCM` | `ITP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-DIA-002` | `SWE.1` | TCM shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID and `0xF40C` actual gear, ATF temperature and clutch pressure *(illustrative DID allocation)* | Traceable calibration and workshop readout | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-TCM` | `ITP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-DIA-003` | `SWE.1` | RoutineIdentifier `0x0304` solenoid sweep and clutch adaptation shall execute only in `SERVICE` with wheels immobilised and engine stopped *(illustrative RID allocation)* | Prevents diagnostic actuation of live driveline | ASIL-D interlock / P0 | `REQ-PT-DIA-003`; `ECU-PT-TCM` | `ITP-TCM-003`, `STP-TCM-002` | `UC-TCM-05` |
| `REQ-PT-TCM-DIA-004` | `SYS.2` | DTCs `P0700`, `P0730`, `P0741`, `P0750`, `P0711`, `P0299` follow-on, `U0100`, `U0121` and `P1A31` shall store freeze frame with input/output speed, ATF temperature, gear and E2E counter state | UN R154 / UN R83 OBD and safety-case evidence; `P0700` is a MIL request pointer whose root cause resides in TCM | QM / ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-004`, `REQ-PT-DIA-005`; `ECU-PT-TCM`; `ECU-PT-ECM` | `ATP-TCM-003`, `ITP-TCM-003` | `UC-TCM-03`, `UC-TCM-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall activate TCM shift/clutch SWCs with UN R83/R154 OBD calibration; `VAR-CEV-001` shall disable TCM by signed variant data | Variant-specific propulsion topology | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-003`; `ECU-PT-TCM` | `ATP-TCM-003`, `STP-TCM-003` | `UC-TCM-01` |
| `REQ-PT-TCM-CFG-002` | `SYS.2` | Signed configuration data shall bind gear-count, clutch topology, solenoid current map and final-drive ratio at secure boot | Prevents cross-gearbox calibration mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-TCM` | `STP-TCM-003`, `ITP-TCM-003` | `UC-TCM-01`, `UC-TCM-05` |
| `REQ-PT-TCM-CFG-003` | `SYS.2` | When merged `ECU-PT-PCM` is selected per `REQ-PT-CFG-004`, standalone `ECU-PT-TCM` shall be disabled by variant binding; both shall never own clutch/torque authority concurrently | Eliminates duplicate torque and clutch authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-004`; `ECU-PT-TCM`; `ECU-PT-PCM` | `STP-TCM-003`, `ITP-TCM-003` | `UC-TCM-01`, `UC-TCM-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-IF-001` | `SWE.2` | `PT_TCM_GearActual` and `PT_TCM_ClutchPress` shall carry gear state, input/output speed in rpm, clutch pressure in bar and torque-intervention request, little-endian, E2E Profile 4 on CAN FD with CRC, live counter and Data ID *(illustrative layout)* | Deterministic shared interpretation and corruption detection | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-TCM`; `ECU-PT-ECM`; `ECU-PT-VCU` | `ITP-TCM-001`, `UTP-TCM-004` | `UC-TCM-01` |
| `REQ-PT-TCM-IF-002` | `SWE.2` | Input/output/turbine speed sensors and ATF pressure/temperature shall be acquired as dual-channel or plausibility-paired signals with range and rate-of-change checks | Primary gear-ratio and hydraulic state inputs | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-004`; `ECU-PT-TCM` | `ITP-TCM-002`, `UTP-TCM-001` | `UC-TCM-03` |
| `REQ-PT-TCM-IF-003` | `SWE.2` | Fast torque intervention (`TrsmTqCluMaxFastReqforShiftIntv`) and ESC priority truncation (`EscTqCluPtMaxFast`) shall use AUTOSAR powertrain AI semantics over CAN FD; ESC truncation shall take precedence over shift requests | Stability authority overrides comfort shifting | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-003`; `ECU-PT-TCM`; `ECU-CH-ESC` | `STP-TCM-001`, `ITP-TCM-002` | `UC-TCM-01`, `UC-TCM-06` |
| `REQ-PT-TCM-IF-004` | `SYS.2` | Advisory shift-point services from `HPC-CENTRAL` shall use SOME/IP with freshness counters and no write path to clutch solenoid enables | FFI between central policy and ASIL-D mechatronic loop | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-IF-006`; `ECU-PT-TCM`; `HPC-CENTRAL` | `ITP-TCM-003` | `UC-TCM-01` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-ENV-001` | `HWE` | Oil-immersed or transmission-mounted TCM electronics shall withstand 105 deg C ambient class and ATF immersion up to 150 deg C *(illustrative)* with sealed connector rating >= IP6K9K *(assumption)* | Transmission thermal soak and fluid exposure | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-TCM` | `STP-TCM-005`, `ATP-TCM-003` | `UC-TCM-04` |
| `REQ-PT-TCM-ENV-002` | `HWE` | TCM shall satisfy UN R10 EMC immunity/emissions and ISO 7637-2 / ISO 16750-2 electrical transients including load-dump and reverse polarity *(standard scope; levels per OEM)* | Ignition and solenoid switching EMI environment | QM / P0 | `REQ-PT-ENV-002`; `ECU-PT-TCM` | `STP-TCM-005` | `UC-TCM-01`, `UC-TCM-06` |
| `REQ-PT-TCM-ENV-003` | `HWE` | TCM control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance and auxiliary shedding | No unintended clutch engagement or solenoid chatter during crank | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-TCM` | `STP-TCM-005`, `ITP-TCM-002` | `UC-TCM-02` |
| `REQ-PT-TCM-ENV-004` | `HWE` | TCM shall meet LV 124 electrical environmental classes and quiescent-current budget aligned with production SBC standby class *(60–140 microamp source-quoted example)* | Fleet parked-energy and component robustness | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-TCM` | `STP-TCM-005` | `UC-TCM-05` |

---
