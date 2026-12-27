# ECU-PT-PCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

## 3. Mandatory Requirement Types (8 Groups, 32 Rows)

All numeric thresholds without a cited standard clause are *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-FUN-001` | `SWE.1` | `ECU-PT-PCM` shall compute indicated crankshaft torque using AUTOSAR fast (ignition timing) and slow (air path / throttle) torque paths and honour `VlcTqWhlPtMax/Min` and `EscTqCluPtMaxFast` | Preserves standardised powertrain arbitration semantics | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-PCM`; `ECU-PT-VCU` | `UTP-PCM-001`, `ITP-PCM-001` | `UC-PCM-01` |
| `REQ-PT-PCM-FUN-002` | `SWE.1` | `ECU-PT-PCM` shall execute internal gear-shift and clutch-pressure control with local torque intervention without external ECM-TCM round trip | Merged ECU eliminates inter-ECU shift latency | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-PCM`; `ECU-PT-TCM` | `UTP-PCM-002`, `ITP-PCM-001` | `UC-PCM-02` |
| `REQ-PT-PCM-FUN-003` | `SYS.2` | `ECU-PT-PCM` shall supervise total driveline torque by an independent Continuous Torque Monitor (CTM) with multi-level plausibility of pedal, engine indicated torque and clutch state | Detects systematic and random faults in merged functions | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-PCM` | `STP-PCM-002`, `ITP-PCM-002` | `UC-PCM-03` |
| `REQ-PT-PCM-FUN-004` | `SWE.1` | `ECU-PT-PCM` shall retain sole homologated OBD monitoring, readiness, IUPR and MIL logic for engine and emission-related transmission functions | UN R154 §3.10.3 / Annex C5 ownership | QM / P0 | `REQ-PT-DIA-004`; `ECU-PT-PCM`; `ECU-PT-TC` | `ATP-PCM-003`, `ITP-PCM-003` | `UC-PCM-05` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-PERF-001` | `HWE` / `SWE.3` | Crank-synchronous ignition/injection and fast torque path shall execute within 2 ms *(illustrative)* with angular resolution <= 1 deg crank *(assumption)* | Combustion torque requires crank-angle accuracy | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-006`; `ECU-PT-PCM` | `ITP-PCM-001`, `UTP-PCM-001` | `UC-PCM-01` |
| `REQ-PT-PCM-PERF-002` | `SYS.2` | Clutch-pressure inner loop shall execute every 2 ms *(illustrative)* and shift decision every 10 ms *(illustrative)* in independent ASIL-D tasks | Bounds hydraulic response inside merged CPU | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-PCM` | `STP-PCM-001`, `ITP-PCM-001` | `UC-PCM-02` |
| `REQ-PT-PCM-PERF-003` | `SYS.2` | CTM shall detect driver-allowed torque divergence and reach fuel/ignition cut plus clutch-open safe state within 60 ms FTTI *(illustrative; compare sourced 60 ms unwanted-torque example)* | Aligns merged controller with published unwanted-torque bound | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-001`; `ECU-PT-PCM` | `ATP-PCM-002`, `STP-PCM-002` | `UC-PCM-03` |
| `REQ-PT-PCM-PERF-004` | `SWE.2` | QM diagnostic, OBD and calibration runnables shall not exceed their CPU/resource budget; worst-case interference on ASIL-D tasks shall remain within measured margin *(assumption)* | Evidence for ISO 26262-9 coexistence | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-SAF-007`; `ECU-PT-PCM` | `STP-PCM-003`, `ITP-PCM-003` | `UC-PCM-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-SAF-001` | `SYS.1` | Safety Goal `SG-PT-PCM-001`: no unintended positive drive torque exceeding driver demand shall occur from engine, clutch or merged-software malfunction | ISO 26262-3 HARA; ASIL decomposition applied between control and monitoring paths | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-PCM`; `ECU-PT-VCU` | `ATP-PCM-002`, `STP-PCM-002` | `UC-PCM-01`, `UC-PCM-03` |
| `REQ-PT-PCM-SAF-002` | `SYS.2` | TSR `TSR-PT-PCM-01`: simultaneous engagement of two clutches above calibrated speed or loss of crank synchronisation shall command independent fuel/ignition shut-off and neutral | Prevents driveline lock and engine runaway | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-PCM` | `STP-PCM-002`, `ITP-PCM-002` | `UC-PCM-02`, `UC-PCM-03` |
| `REQ-PT-PCM-SAF-003` | `SYS.2` | TSR `TSR-PT-PCM-02`: FFI shall isolate ASIL-D torque/ignition/clutch tasks from QM OBD, calibration, XCP and OTA tasks by MPU memory protection, core scheduling and watchdog supervision | ISO 26262-4 §6.4.6.4 and ISO 26262-9 Clause 6 coexistence | ASIL-D / QM *(illustrative)* / P0 | `REQ-PT-SAF-007`; `ECU-PT-PCM` | `STP-PCM-003`, `ITP-PCM-003` | `UC-PCM-04` |
| `REQ-PT-PCM-SAF-004` | `SWE.1` | SSR `SSR-PT-PCM-01`: E2E CRC, live counter and timeout checks shall be enforced on `PT_VCU_TorqueCmd`, `CH_ESC_StabilityTorqueLimit`, `PT_ECM_IndicatedTorque` and `PT_TCM_GearActual` before use | Corrupted arbitration inputs must never reach injector/clutch drivers | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-PCM` | `UTP-PCM-001`, `ITP-PCM-002` | `UC-PCM-01`, `UC-PCM-03` |
| `REQ-PT-PCM-SAF-005` | `SYS.1` | On any ASIL-D PCM fault the safe state shall be fuel/ignition cut, both clutches open, propulsion-unavailable flag to `ECU-PT-VCU` and ESC friction-brake handover | Single merged ECU must still hand over to brake stability control | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-PCM`; `ECU-CH-ESC` | `ATP-PCM-002`, `STP-PCM-002` | `UC-PCM-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-SEC-001` | `SYS.2` | PCM shall perform authenticated secure boot with HSM keys, verify MPU configuration against signed manifest and reject unsigned engine/transmission calibration | Single HSM/PMIC consolidation increases blast radius of boot compromise | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-PCM` | `STP-PCM-004`, `ITP-PCM-003` | `UC-PCM-06` |
| `REQ-PT-PCM-SEC-002` | `SWE.2` | Safety-related CAN FD frames shall carry SecOC MAC and freshness with a Freshness Manager outside the ASIL-D task cage | Prevents spoofed torque or ESC-limit frames | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-PCM`; `ECU-PT-VCU` | `ITP-PCM-003` | `UC-PCM-01` |
| `REQ-PT-PCM-SEC-003` | `SWE.1` | Diagnostic write (`0x2E`) and routine (`0x31`) services shall use `0x27` SecurityAccess; where PKI-equipped, `0x29` Authentication per ISO 14229-1:2026 with security-event logging | Distinguishes seed-and-key from certificate/challenge authentication | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-PCM` | `ITP-PCM-003`, `UTP-PCM-003` | `UC-PCM-06` |
| `REQ-PT-PCM-SEC-004` | `SYS.2` | Calibration and OTA activation are prohibited in `READY`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter and reset OBD readiness | UN R156 safe state, rollback and OBD integrity | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-PCM` | `STP-PCM-004`, `ITP-PCM-003` | `UC-PCM-05`, `UC-PCM-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-DIA-001` | `SWE.1` | PCM shall implement UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over DoIP via `ECU-NW-DIAG` or CAN FD for legacy benches per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Unified workshop access for merged engine/transmission functions | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-PCM` | `ITP-PCM-003` | `UC-PCM-05`, `UC-PCM-06` |
| `REQ-PT-PCM-DIA-002` | `SWE.1` | PCM shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID, `0xF40E` indicated torque and `0xF40F` gear/ATF data *(illustrative DID allocation)* | Traceable calibration and merged powertrain readout | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-PCM` | `ITP-PCM-003` | `UC-PCM-05` |
| `REQ-PT-PCM-DIA-003` | `SWE.1` | RoutineIdentifiers `0x0303` injector trim and `0x0304` solenoid sweep shall execute only in `SERVICE` with engine stopped, wheels immobilised and fuel rail de-pressurised *(illustrative RID allocation)* | Prevents diagnostic actuation of live injection or clutches | ASIL-D interlock / P0 | `REQ-PT-DIA-003`; `ECU-PT-PCM` | `ITP-PCM-003`, `STP-PCM-002` | `UC-PCM-06` |
| `REQ-PT-PCM-DIA-004` | `SYS.2` | DTCs `P0300`, `P0234`, `P0700`, `P0730`, `P0606` and `U0100` shall be reported with pending/confirmed status, readiness and freeze frame; OBD and OBM data shall be unencrypted at the standard port for ICE and hybrid variants | UN R154 Annex C5 §3.6.1 and UN R180 OBM access | QM / P0 | `REQ-PT-DIA-004`; `ECU-PT-PCM` | `ATP-PCM-003`, `ITP-PCM-003` | `UC-PCM-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` and hybrid `VAR-PSUV-001` shall select merged `ECU-PT-PCM` with FFI partitions and single HSM/PMIC; `VAR-CEV-001` shall disable PCM | Platform-specific consolidation per `REQ-PT-CFG-004` | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-004`; `ECU-PT-PCM`; `ECU-PT-ECM`; `ECU-PT-TCM` | `ATP-PCM-003`, `STP-PCM-003` | `UC-PCM-01` |
| `REQ-PT-PCM-CFG-002` | `SYS.2` | Signed configuration shall bind engine cylinder count, fuel system type, gearbox variant, final drive and CTM tolerance dataset at boot; mismatch with `ECU-PT-VCU` or `ECU-PT-BMS` inhibits `READY` | Prevents cross-variant calibration mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-PCM`; `ECU-PT-VCU` | `STP-PCM-003`, `ITP-PCM-003` | `UC-PCM-01`, `UC-PCM-06` |
| `REQ-PT-PCM-CFG-003` | `SYS.2` | Standalone `ECU-PT-ECM`+`ECU-PT-TCM` and merged `ECU-PT-PCM` shall be mutually exclusive by variant binding; both shall never assert indicated torque or clutch pressure concurrently | Eliminates duplicated propulsion authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-004`; `ECU-PT-PCM` | `STP-PCM-003`, `ITP-PCM-003` | `UC-PCM-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-IF-001` | `SWE.2` | `PT_ECM_IndicatedTorque`, `PT_TCM_GearActual`, `PT_TCM_ClutchPress` shall carry torque in Nm, gear state, input/output speed in rpm and pressure in bar, little-endian, E2E Profile 4 on CAN FD *(illustrative layout)* | Deterministic merged powertrain state publication | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-PCM`; `ECU-PT-VCU` | `ITP-PCM-001`, `UTP-PCM-001` | `UC-PCM-01` |
| `REQ-PT-PCM-IF-002` | `SWE.2` | Crank/cam VRS, injector/ignition pre-driver current, boost/air-mass and shaft-speed inputs shall use range, rate and correlation plausibility checks | Primary combustion and driveline sensors | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-004`; `ECU-PT-PCM` | `ITP-PCM-002`, `UTP-PCM-001` | `UC-PCM-03` |
| `REQ-PT-PCM-IF-003` | `SWE.2` | Fast/slow torque arbitration shall consume `VlcTqWhlPtMax/Min`, `EscTqCluPtMaxFast` and `PT_VCU_TorqueCmd` over CAN FD E2E; ESC truncation shall take precedence | Stability authority exceeds propulsion comfort | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-003`; `ECU-PT-PCM`; `ECU-CH-ESC` | `STP-PCM-001`, `ITP-PCM-002` | `UC-PCM-01` |
| `REQ-PT-PCM-IF-004` | `SYS.2` | Zonal auxiliary actuator commands (`TC_WastegatePos`, `EGR_ValvePos`, `SCR_DefDosing`) shall include LIN checksum/frame counter and ZCU heartbeat supervision; PCM retains OBD diagnosis | Web-evidence G-03: OBD ownership stays with homologated ECU | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-005`; `ECU-PT-PCM`; `ZCU-FR`; `ZCU-RR` | `STP-PCM-003`, `ITP-PCM-003` | `UC-PCM-05` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-PCM-ENV-001` | `HWE` | PCM shall withstand 105 deg C ambient class *(illustrative)*, oil/coolant exposure where transmission-mounted and liquid-cold-plate baseplate limits where fitted | Engine-bay and gearbox thermal soak | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-PCM` | `STP-PCM-005`, `ATP-PCM-003` | `UC-PCM-02` |
| `REQ-PT-PCM-ENV-002` | `HWE` | PCM shall satisfy UN R10 EMC and ISO 7637-2 / ISO 16750-2 transients including load-dump and reverse polarity *(standard scope; levels per OEM)* | Ignition, injector and solenoid switching EMI | QM / P0 | `REQ-PT-ENV-002`; `ECU-PT-PCM` | `STP-PCM-005` | `UC-PCM-01`, `UC-PCM-03` |
| `REQ-PT-PCM-ENV-003` | `HWE` | PCM control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with SBC hold-up and auxiliary shedding | Prevents crank-sensor loss and unintended injection during crank | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-PCM` | `STP-PCM-005`, `ITP-PCM-002` | `UC-PCM-03` |
| `REQ-PT-PCM-ENV-004` | `HWE` | PCM shall meet LV 124 electrical environmental classes; standby current shall be measured against production SBC 60–140 microamp class *(source-quoted)* and aggregate 25 mA D1 budget *(illustrative)* | Fleet parked-energy budget and robustness | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-PCM` | `STP-PCM-005` | `UC-PCM-06` |

---
