# ECU-PT-PCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

# ECU-PT-PCM — Powertrain Control Module (ECM+TCM Merge) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-PCM` · **Canonical name:** Powertrain Control Module (ECM+TCM merge) · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-A3` — `EDGE-LOCAL` / `AURIX TC4x` / `CAN FD, AUTOSAR CP` / `ASIL-D` / `EDGE`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · [web-evidence/01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, FFI evidence and emissions-homologation sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-PCM` is the selectable merged `EDGE-LOCAL` powertrain controller replacing separate `ECU-PT-ECM` and `ECU-PT-TCM` on a single `AURIX TC4x` multicore MCU with one HSM and one system-basis chip (`REQ-PT-CFG-004`). It unifies air-path/ignition/fuel-quantity control, transmission shift and hydraulic pressure control, and a single Continuous Torque Monitor (CTM) that supervises total demanded versus actual driveline torque across both combustion and transmission paths. The central engineering constraint is **freedom from interference (FFI)** between ASIL-D real-time torque/clutch partitions and QM/ASIL-B diagnostics, OBD readiness, calibration and OTA partitions sharing the same silicon, memory, clock and power supply.

**Working concept in one paragraph.** After authenticated boot, signed variant binding and MPU partition setup, `ECU-PT-PCM` initialises crank/cam and shaft-speed acquisition, injector/ignition and solenoid pre-drivers, and the E2E/SecOC communication stack. In `READY`, a 2 ms *(illustrative)* crank-synchronous task computes engine indicated torque and fast-path ignition intervention; a 10 ms *(illustrative)* shift/air-path task coordinates boost, throttle and gear changes through `UnifiedTorque_SW`; a 5 ms *(illustrative)* independent CTM compares driver-allowed torque against an engine-inertia-derived torque estimate and clutch state. On divergence, tie-up, crank-sensor loss or FFI violation, the dual-inverted torque/shut-off path commands fuel/ignition cut plus clutch-open neutral, and emits the propulsion-unavailable flag to `ECU-PT-VCU` and D2 brake control. OBD monitoring and MIL logic remain consolidated in the homologated PCM per UN R154 / UN R83.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-PCM` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended propulsion consequence | **Triggered.** Combined engine torque and clutch engagement can cause unintended acceleration or driveline lock | Retain `EDGE-LOCAL` `AURIX TC4x` with lockstep, hardware shutdown path, external watchdog and crank hold-up |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for core loops; auxiliary boost/EGR/DEF actuators remain zonal via `ZCU-FR`/`ZCU-RR` with OBD ownership in PCM | ZCU hosts passive-safe drivers only; PCM retains homologated OBD monitoring |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for fleet shift/thermal policy | `HPC-CENTRAL` advisory only; no Ethernet in the merged torque loop |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-VCU` arbitrates vehicle torque, `ECU-CH-ESC` truncates stability torque, PCM executes fast/slow path | CAN FD E2E fast/slow torque semantics per AUTOSAR `CP_EXP_AIPowertrain`; ESC precedence |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Diesel/gasoline combustion and transmission algorithms are certified on fixed CP toolchains | Keep on stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; separate QM calibration/OBD by MPU |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, powertrain-mounted merged ECU with single HSM, PMIC/SBC and CAN FD wake-up | Production engine-management SBCs integrate buck/boost pre-regulation, tracking 5 V/3.3 V rails, CAN FD wake-up, VRS interfaces, injector/ignition pre-drivers and watchdog in one AEC-Q100 package; ~5 W at 14 V without loads and ~140 W with loads for an 8-cylinder diesel ECU *(source-quoted motorsport derivative)*, accessed 2026-12-26 |
| SoC class | `AURIX TC4x` multicore lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Core/core and memory-protection partitioning support ASIL-D/QM coexistence per ISO 26262-9 Clause 6 |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, XCP/CCP bench calibration locked in `READY`, CP `EXP_AIPowertrain` fast/slow torque objects ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), accessed 2026-12-26) | Internal torque arbitration is OEM-specific; standard defines only interface objects |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 6–18 W steady without actuator loads, up to 140 W with injector/ignition/solenoid loads *(source-quoted product envelope)*; -40..+105 deg C ambient class *(illustrative)* | SBC standby current 60–140 microamp at room/high temperature *(source-quoted)* versus 2–5 mA illustrative catalogue quiescent — re-baseline in `STP-PCM-005` |
| Memory / CPU budget | 4–8 MB Flash, 512 KB–1 MB RAM *(assumption)*; ASIL-D tasks <= 60 percent CPU load *(assumption)* | Static allocation only; dual A/B calibration slots with anti-rollback counter; MPU enforces QM isolation |
| Safety target | ASIL-D for unintended torque and clutch tie-up goals *(illustrative pending OEM HARA)*; QM for OBD/diagnostics | ISO 26262-9 ASIL decomposition and DFA on shared PMIC/clock/HSM are mandatory for merged ECU |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-PCM` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted; BEV uses `ECU-PT-VCU` + `ECU-PT-MCU`/`ECU-PT-EAXLE` | All PCM SWCs disabled by signed variant configuration |
| `VAR-PSUV-001` (Premium SUV) | Hybrid PHEV merged PCM with e-start coordination to `ECU-PT-HCU`/`ECU-PT-ISG`, torque-converter lock-up and MACsec-protected SOME/IP advisory channel | All 5 SWCs active; CTM covers combined combustion + electric driveline torque |
| `VAR-CVAN-001` (Commercial van) | Diesel merged PCM with UN R83/R154 OBD and UN R180 OBM data access, fleet service diagnostics, zonal boost/EGR/SCR auxiliaries | All 5 SWCs active; heavy-duty ATF thermal derate, IUPR and OBM readiness counters |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-CFG-004`, `REQ-PT-DIA-004`, `UC-PT-04`, `UC-PT-05`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-PCM-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-PCM-01` Unified fast/slow torque delivery | Driver, `ECU-PT-VCU`, `ECU-CH-ESC` | Pedal demand change in `READY` | Dual pedal channels plausible, E2E/SecOC fresh, gear engaged | Fast ignition/injector path plus slow air-path/throttle path deliver bounded indicated torque | Fuel/ignition cut, clutches open, torque zero | `UC-PT-01`, `UC-PT-04`; `REQ-PT-PCM-FUN-001` |
| `UC-PCM-02` Coordinated shift with internal torque intervention | Driver, selector, `ECU-CH-ESC` | Shift-map threshold | Crank/cam and shaft speeds plausible; ESC truncation honoured | Gear engaged with no external ECM-TCM bus latency; clutch slip bounded | Neutral, fuel cut, fixed-gear limp | `UC-PT-05`; `REQ-PT-PCM-FUN-002` |
| `UC-PCM-03` Continuous Torque Monitor divergence containment | `FfiPartition_SW`, `UnifiedTorque_SW` | Actual torque deviates from driver-allowed torque or CTM level 3 trips | Crank angular acceleration and injector duration plausible | Independent shut-off path cuts fuel/ignition and opens clutches within FTTI | Propulsion unavailable to `ECU-PT-VCU`/ESC | `UC-PT-01`; `REQ-PT-PCM-SAF-001` |
| `UC-PCM-04` Shared-resource FFI containment | MPU / watchdog / HSM | QM calibration task overrun, bus flood or failed OTA activation | MPU and WdgM configured at boot | ASIL-D partitions continue unaffected; QM partition reset or fail-silent | ASIL-D safe state if FFI cannot be proven | `UC-PT-12`, `UC-PT-13`; `REQ-PT-PCM-SAF-003` |
| `UC-PCM-05` OBD, IUPR and OBM evidence reporting | Authorised tester, authority | UDS service or standard OBD port request | UN R154 / UN R83 monitoring maturity evaluated | Unencrypted fault codes, readiness, IUPR and time-resolved OBM signals available | OBD readiness reset on calibration tamper | `UC-PT-10`, `UC-PT-12`; `REQ-PT-PCM-DIA-004` |
| `UC-PCM-06` Authorised calibration and signed A/B rollback | Workshop tester, OTA backend | UDS `0x10 0x03` + `0x29` Authentication or signed update | Engine stopped, HV de-energised for hybrid variants, anti-rollback counter valid | Calibration dataset active with signature check; failed activation rolls back | Last known-good slot, drive inhibited on mismatch | `UC-PT-12`; `REQ-PT-PCM-SEC-004` |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain files remain plain code only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-PCM-001` | Merged powertrain controller shall deliver combustion and transmission functions with ASIL-D torque integrity, FFI and UN R154 / UN R83 OBD conformance | `REQ-PT-PCM-SAF-001`, `REQ-PT-PCM-DIA-004` | `ATP-PCM-003` | Regulatory, variant-exclusivity and goal completeness | **Status**: Approved |
| `SYS.1` | `SYS1-PCM-001` | Safety Goals `SG-PT-PCM-001` (no unintended drive torque) and `SG-PT-PCM-002` (no driveline lock / clutch tie-up) with FTTI and safe state | `REQ-PT-PCM-SAF-001`, `REQ-PT-PCM-SAF-005` | `ATP-PCM-002` | HARA coverage, ASIL decomposition, FTTI | **Status**: Approved |
| `HAZ` | `HAZ-PT-PCM-001` | Hazard: merged CPU common-cause failure produces excess engine torque or simultaneous clutch engagement; dependent failure analysis covers shared PMIC, clock and HSM | `REQ-PT-PCM-SAF-001`, `REQ-PT-PCM-SAF-003` | `ATP-PCM-002` | DFA independence and decomposition evidence | **Status**: Approved |
| `SYS.2` | `SYS2-PCM-001` | Allocate 2 ms crank-synchronous task, 2 ms clutch loop, 10 ms shift/air-path task, independent 5 ms CTM and CAN FD E2E/SecOC to `ECU-PT-PCM` | `REQ-PT-PCM-FUN-001`, `REQ-PT-PCM-PERF-001`, `REQ-PT-PCM-IF-001` | `STP-PCM-001` | TSR allocation, WCET and ESC precedence | **Status**: Approved |
| `SYS.2` | `SYS2-PCM-002` | Allocate CTM level-1/2/3 monitoring, independent fuel/ignition shut-off and clutch-open neutral safe state | `REQ-PT-PCM-FUN-003`, `REQ-PT-PCM-SAF-002`, `REQ-PT-PCM-PERF-003` | `STP-PCM-002` | Fault injection on crank, torque and clutch paths | **Status**: Approved |
| `SYS.2` | `SYS2-PCM-003` | Allocate MPU partitions, core scheduling, WdgM supervision and QM resource budgets for FFI; bind signed variant manifest at boot | `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-CFG-001`..`003` | `STP-PCM-003` | Coexistence, interference and variant tests | **Status**: Approved |
| `SYS.2` | `SYS2-PCM-004` | Terminate `0x29` authentication in QM diagnostics partition; SecOC on CAN FD; HSM key storage and signed A/B rollback | `REQ-PT-PCM-SEC-001`..`004` | `STP-PCM-004` | TARA, SecOC freshness, UDS access tests | **Status**: Approved |
| `HWE` | `HWE-PCM-001` | Single HSM/PMIC with lockstep core, MPU, external watchdog, dual-inverted fuel/ignition and clutch shut-off paths, VRS/injector/solenoid drivers and crank hold-up | `REQ-PT-PCM-PERF-004`, `REQ-PT-PCM-ENV-001`..`004` | `STP-PCM-005` | FMEDA, DFA on shared elements, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-PCM-001` | Software safety requirements: CTM tolerance band, E2E checks, dual-inverted cut path, OBD/diagnostic FiM masking that cannot suppress ASIL-D reactions | `REQ-PT-PCM-FUN-003`, `REQ-PT-PCM-SAF-004`, `REQ-PT-PCM-DIA-004` | `ITP-PCM-001`, `UTP-PCM-001` | SSR bidirectional trace and fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-PCM-001` / `ARCH-PCM-001` | Partition 5 SWCs on AUTOSAR CP R24-11: `AirPath_SW`, `ShiftCtl_SW`, `UnifiedTorque_SW`, `FfiPartition_SW`, `ObdMon_SW`; RTE/VFB, E2E, SecOC, WdgM, Dem/DCM | `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-SEC-002`, `REQ-PT-PCM-IF-004` | `ITP-PCM-003` | FFI partitioning, WCET, CPU headroom | **Status**: Approved |
| `SWE.3` | `SWE3-PCM-001` / `MOD-PCM-001` | Module design: `FastTorque_Run`, `AirPath_Run`, `ShiftMerge_Run`, `CtmLevel1_Run`, `CtmLevel2_Run`, `CtmLevel3_Run`, `FfiGuard_Run`, `ObdMon_Run` | `REQ-PT-PCM-PERF-003`, `REQ-PT-PCM-DIA-003` | `UTP-PCM-002`, `UTP-PCM-003` | Control-flow, tolerance bands, debounce | **Status**: Approved |
| `SWE.4` | `SWE4-PCM-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted cut words, E2E check before use, MPU-aware no cross-partition pointers | `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-SAF-004` | `UTP-PCM-004` | Unit MC/DC, static analysis, partition tests | **Status**: Approved |

**Implements directives:** `SWE1-PCM-001` **Implements**: `SYS2-PCM-001`, `SYS2-PCM-002`, `SYS2-PCM-003`; `ARCH-PCM-001` **Implements**: `SWE1-PCM-001`; `MOD-PCM-001` **Implements**: `ARCH-PCM-001`; `SWE4-PCM-001` **Implements**: `MOD-PCM-001`. **Status**: Approved *(pending OEM HARA, FFI evidence and emissions homologation)*.

```mermaid
flowchart LR
    DOM["DOM PCM 001"] --> SYS1["SYS1 PCM 001"]
    SYS1 --> HAZ["HAZ PT PCM 001"]
    HAZ --> SYS2["SYS2 PCM 001 to 004"]
    SYS2 --> HWE["HWE PCM 001"]
    SYS2 --> SWE1["SWE1 PCM 001"]
    SWE1 --> ARCH["ARCH PCM 001"]
    ARCH --> MOD["MOD PCM 001"]
    MOD --> SWE4["SWE4 PCM 001"]
    ATP["ATP PCM 001 to 003"] -. verifies .-> SYS1
    STP["STP PCM 001 to 005"] -. verifies .-> HWE
    ITP["ITP PCM 001 to 003"] -. verifies .-> ARCH
    UTP["UTP PCM 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal selector and crank sensors"] --> PCM["ECU PT PCM ASIL D merged"]
    VCU["ECU PT VCU"] <-->|"fast and slow torque"| PCM
    ESC["ECU CH ESC"] -->|"stability truncation"| PCM
    PCM --> INJ["Injectors ignition and throttle"]
    PCM --> SOL["Transmission hydraulic solenoids"]
    SOL --> WHEEL["Driveline and wheels"]
    ZFR["ZCU FR boost and EGR I O"] <--> PCM
    ZRR["ZCU RR SCR and exhaust I O"] <--> PCM
    HCU["ECU PT HCU hybrid supervisor"] <--> PCM
    HPC["HPC CENTRAL advisory policy"] --> PCM
    PCM --> DCM["Dem DCM UDS DoIP and OBD port"]
    DCM --> TEST["Workshop tester and authority"]
```

```mermaid
flowchart LR
    subgraph ASILD["ASIL D MPU Partition"]
        SWC1["AirPath_SW"]
        SWC2["ShiftCtl_SW"]
        SWC3["UnifiedTorque_SW"]
        SWC4["FfiPartition_SW"]
    end
    subgraph QM["QM and ASIL B MPU Partition"]
        SWC5["ObdMon_SW"]
        DEM["Dem DCM and OBD IUPR"]
        OTA["A B calibration and rollback"]
    end
    subgraph BSW["CP R24-11 BSW"]
        RTE["RTE and VFB with E2E Transformer"]
        SECOC["SecOC and Freshness Manager"]
        WDGM["WdgM ASIL D"]
        MPU["OS MPU and core partitioning"]
    end
    subgraph HW["Hardware"]
        HSM["HSM secure boot and keys"]
        CUT["Dual inverted fuel ignition and clutch cut"]
        WDG["External watchdog"]
    end
    SWC1 --> RTE
    SWC2 --> RTE
    SWC3 --> CUT
    SWC4 --> WDGM
    SWC4 --> MPU
    SWC5 --> DEM
    SWC5 --> OTA
    RTE --> SECOC
    WDGM --> WDG
    HSM --> SECOC
    HSM --> MPU
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_mpu_and_variant_ok
    LV_BOOT --> SAFE_STATE : boot_signature_or_mpu_fail
    INIT_CHECK --> READY : crank_cam_pressure_and_sensors_ok
    INIT_CHECK --> SAFE_STATE : sensor_or_driver_fault
    READY --> ENGINE_RUN : engine_start_and_clutch_engaged
    ENGINE_RUN --> SHIFT_ACTIVE : shift_request_and_internal_intervention
    SHIFT_ACTIVE --> ENGINE_RUN : gear_engaged_and_torque_restored
    ENGINE_RUN --> LIMP_HOME : emissions_or_noncritical_fault
    ENGINE_RUN --> REGEN_FUEL_CUT : overrun_or_hybrid_regen
    REGEN_FUEL_CUT --> ENGINE_RUN : driver_demand_positive
    ENGINE_RUN --> SAFE_STATE : ctm_level3_or_tie_up
    SHIFT_ACTIVE --> SAFE_STATE : ctm_level3_or_clutch_fault
    LIMP_HOME --> SAFE_STATE : fault_escalation
    SAFE_STATE --> INIT_CHECK : service_reset_and_variant_ok
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-PCM-SAF-001`, `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-IF-001`, `UC-PCM-01`..`UC-PCM-06`.

---

## 6. Per-SWC Design (5 SWCs)

Each SWC specifies block architecture, decision flowchart with explicit fail-safe branch, interaction sequence, state/timing view, interface/calibration/failure/DTC contract, and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-PT-PCM-AIR` — `AirPath_SW` — Air-Path, Boost and Fast Engine Torque

**ASIL:** D *(illustrative)* · **Responsibility:** compute indicated crankshaft torque from air mass, rail pressure and ignition timing; execute fast and slow torque requests; supervise throttle, boost and fuel-cut paths. · **Partition:** ASIL-D crank-synchronous / 10 ms *(illustrative)* tasks.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Combustion sensing"]
        CRANK["Crank cam VRS"]
        AIR["Air mass boost and throttle"]
        RAIL["Rail pressure and lambda"]
    end
    subgraph CTRL["Torque control"]
        IND["Indicated torque model"]
        FAST["Fast ignition path"]
        SLOW["Slow air path"]
        ARB["Fast slow arbitration"]
    end
    subgraph OUT["Actuation"]
        INJ["Injector and ignition drivers"]
        CUT["Dual inverted fuel cut"]
        DEM["Dem misfire and boost events"]
    end
    CRANK --> IND
    AIR --> IND
    RAIL --> IND
    IND --> ARB
    FAST --> ARB
    SLOW --> ARB
    ARB --> INJ
    ARB --> CUT
    IND --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FastTorque_Run 2 ms"] --> SYNC["Crank cam synchronisation valid"]
    SYNC -->|no| SAFE["Dual inverted fuel ignition cut"]
    SYNC -->|yes| E2E["Torque requests and limits E2E valid"]
    E2E -->|no| SAFE
    E2E -->|yes| ESC["ESC and VLC limits applied"]
    ESC --> LOW["Indicated torque within fast path capability"]
    LOW -->|yes| SLOWREQ["Delegate residual to slow air path"]
    LOW -->|no| DERATE["Cap fast torque and request air path"]
    SLOWREQ --> OUT["Apply injector duration and ignition timing"]
    DERATE --> OUT
    SAFE --> DEM["Report P0300 or P0606 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant ESC as "ECU CH ESC"
    participant AIR as "AirPath_SW"
    participant DRV as "Injector and ignition drivers"
    participant DEM as "Dem and DCM"
    VCU->>AIR: "PT_VCU_TorqueCmd with E2E Profile 4"
    ESC->>AIR: "EscTqCluPtMaxFast truncation"
    AIR->>AIR: "Arbitrate fast ignition and slow air path"
    alt crank sync lost or E2E fail
        AIR->>DRV: "Dual inverted fuel ignition cut"
        AIR->>DEM: "P0300 or U0100 and freeze frame"
    else torque request valid
        AIR->>DRV: "Injector pulse and ignition advance"
        DRV-->>AIR: "Phase current and misfire feedback"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> STOPPED
    STOPPED --> SYNCING : crank_turn_detected
    SYNCING --> FAST_CONTROL : crank_cam_ratio_plausible
    SYNCING --> SAFE_STATE : sync_timeout
    FAST_CONTROL --> SLOW_ASSIST : torque_below_fast_limit
    SLOW_ASSIST --> FAST_CONTROL : air_path_settled
    FAST_CONTROL --> CUT_STATE : ctm_or_e2e_fault
    CUT_STATE --> STOPPED : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Crank/cam VRS, air mass, manifold pressure, throttle position, rail pressure, lambda, `PT_VCU_TorqueCmd`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min` |
| Outputs | `PT_ECM_IndicatedTorque`, injector duration, ignition advance, electronic throttle setpoint, fuel-cut enable words, misfire/boost Dem events |
| Scheduling | 2 ms *(illustrative)* crank-synchronous fast path, 10 ms *(illustrative)* slow air path; WCET 1.2 ms *(assumption)* |
| Calibration | Fast/slow torque split boundary, ignition efficiency map, air-path PID gains, misfire debounce, boost limit map — all *(illustrative)* |
| Failure modes | Crank/cam tooth loss, air-mass sensor drift, stuck throttle, injector driver short, rail overpressure, E2E counter wrap |
| DTC / UDS | `P0300` Misfire, `P0234` Turbocharger Overboost, `P0088` Rail Pressure Too High, `P0606` PCM Processor Fault, `U0100`; DID `0xF40E` |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-FUN-001`, `REQ-PT-PCM-IF-003`. **Status**: Approved *(pending calibration sign-off)*.

### 6.2 `SWC-PT-PCM-SHIFT` — `ShiftCtl_SW` — Merged Shift and Clutch Pressure Control

**ASIL:** D *(illustrative)* · **Responsibility:** execute gear selection, shift phases and clutch hydraulic pressure regulation internally with local torque intervention, eliminating external ECM-TCM round trip. · **Partition:** ASIL-D 2 ms pressure task + 10 ms shift task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        MAP["Shift map and selector"]
        SENS["Input output pressure ATF"]
        LOCAL["Local torque intervention"]
    end
    subgraph CTL["Merged shift control"]
        GEAR["Target gear and phase"]
        CLUTCH["Clutch pressure loop"]
        TIE["Tie up check"]
    end
    subgraph OUT["Outputs"]
        SOL["Dual solenoid enable and current"]
        PUB["PT_TCM_GearActual and ClutchPress"]
    end
    MAP --> GEAR
    LOCAL --> GEAR
    GEAR --> CLUTCH
    SENS --> CLUTCH
    SENS --> TIE
    CLUTCH --> SOL
    TIE --> SOL
    CLUTCH --> PUB
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["ShiftMerge_Run 10 ms"] --> VAL["Selector shaft and ATF signals valid"]
    VAL -->|no| SAFE["Open clutches and neutral safe state"]
    VAL -->|yes| TIECHK["Both clutch pressures below tie up threshold"]
    TIECHK -->|no| SAFE
    TIECHK -->|yes| LOCK["Local torque intervention acknowledged"]
    LOCK -->|no| ABORT["Abort shift and restore torque"]
    LOCK -->|yes| PHASE["Execute shift phase and pressure loop"]
    PHASE --> DONE["Publish gear and pressure status"]
    ABORT --> DEM["Report P0730 or P0750"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver selector"
    participant SHIFT as "ShiftCtl_SW"
    participant AIR as "AirPath_SW"
    participant SOL as "Hydraulic solenoids"
    participant SUP as "FfiPartition_SW"
    DRV->>SHIFT: "Selector and pedal demand"
    SHIFT->>AIR: "Local fast torque intervention request"
    AIR-->>SHIFT: "Indicated torque reduction confirmed"
    alt tie up or pressure mismatch
        SUP->>SOL: "Dual solenoid enable override low"
        SHIFT->>AIR: "Restore torque and request cut on escalation"
    else shift valid
        SHIFT->>SOL: "Off-going and on-coming solenoid currents"
        SOL-->>SHIFT: "Current and pressure read-back"
        SHIFT->>AIR: "Restore engine torque"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NEUTRAL
    NEUTRAL --> PREPARE : selector_and_speed_valid
    PREPARE --> TORQUE_PHASE : local_intervention_ack
    TORQUE_PHASE --> INERTIA_PHASE : offgoing_clutch_released
    INERTIA_PHASE --> ENGAGE_PHASE : speed_synchronised
    ENGAGE_PHASE --> GEAR_LOCKED : clutch_locked
    GEAR_LOCKED --> NEUTRAL : neutral_requested
    TORQUE_PHASE --> SAFE_STATE : tie_up_detected
    ENGAGE_PHASE --> SAFE_STATE : pressure_divergence
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Selector, vehicle/input/output speed, clutch pressure, ATF temperature, local indicated-torque state, ESC truncation |
| Outputs | Solenoid current commands, dual-inverted enables, `PT_TCM_GearActual`, `PT_TCM_ClutchPress`, hydraulic DTC events |
| Scheduling | 2 ms pressure loop, 10 ms shift decision *(illustrative)*; WCET 1.5 ms *(assumption)* |
| Calibration | Gear maps, fill pressure vs ATF viscosity, shift-phase timers, tie-up threshold — all *(illustrative)* |
| Failure modes | Solenoid stuck, ATF aeration, pressure-sensor bias, correlated shaft-speed loss, local intervention saturation |
| DTC / UDS | `P0700`, `P0730`, `P0741`, `P0750`, `P1A31` *(illustrative)*; RID `0x0304` in `SERVICE` only |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-FUN-002`, `REQ-PT-PCM-SAF-002`. **Status**: Approved *(pending calibration sign-off)*.

### 6.3 `SWC-PT-PCM-TORQUE` — `UnifiedTorque_SW` — Continuous Torque Monitor and Arbitration

**ASIL:** D *(illustrative)* · **Responsibility:** arbitrate driver, VCU, ESC and hybrid-supervisor torque requests across fast/slow paths and run multi-level CTM comparing driver-allowed torque against crank-inertia-derived actual torque; command independent shut-off on violation. · **Partition:** ASIL-D 5 ms independent monitor core.

#### Block architecture

```mermaid
flowchart LR
    subgraph REQ["Torque requests"]
        PEDAL["Dual pedal channels"]
        VCU["ECU PT VCU"]
        ESC["ESC truncation"]
        HCU["ECU PT HCU"]
    end
    subgraph MON["CTM levels"]
        L1["Level 1 sensor plausibility"]
        L2["Level 2 driver allowable model"]
        L3["Level 3 crank torque monitor"]
    end
    subgraph ACT["Arbitration and cut"]
        ARB["Unified torque arbiter"]
        CUT["Independent fuel ignition cut"]
        DEM["Dem and freeze frame"]
    end
    PEDAL --> L2
    VCU --> ARB
    ESC --> ARB
    HCU --> ARB
    L1 --> L2 --> L3 --> ARB
    L3 --> CUT
    ARB --> DEM
    CUT --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["CtmLevel_Run 5 ms"] --> L1["Level 1 pedal speed and torque E2E valid"]
    L1 -->|no| SAFE["Cut fuel ignition and open clutches"]
    L1 -->|yes| L2["Driver allowable torque envelope valid"]
    L2 -->|no| SAFE
    L2 -->|yes| L3["Crank inertia torque within tolerance band"]
    L3 -->|no| SAFE
    L3 -->|yes| ARB["Arbitrate minimum of driver ESC VLC HCU limits"]
    ARB --> WDGM["Service WdgM logical supervision"]
    SAFE --> DEM["Report P0606 or P1Axx and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PED as "Dual pedal sensors"
    participant VCU as "ECU PT VCU"
    participant ESC as "ECU CH ESC"
    participant TORQ as "UnifiedTorque_SW"
    participant CUT as "Independent shut off path"
    participant DEM as "Dem and DCM"
    PED->>TORQ: "Dual channel pedal travel"
    VCU->>TORQ: "Vehicle torque request with E2E"
    ESC->>TORQ: "Stability truncation with E2E"
    alt CTM level 3 divergence or pedal disagreement
        TORQ->>CUT: "Dual inverted fuel ignition and clutch cut"
        TORQ->>DEM: "P0606 or manufacturer specific torque DTC"
        TORQ->>VCU: "Propulsion unavailable"
    else monitored torque plausible
        TORQ->>TORQ: "Arbitrate minimum torque limit"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> L1_MONITOR
    L1_MONITOR --> L2_MONITOR : sensor_plausibility_ok
    L1_MONITOR --> SAFE_STATE : sensor_or_e2e_fault
    L2_MONITOR --> L3_MONITOR : driver_model_ok
    L2_MONITOR --> SAFE_STATE : pedal_divergence
    L3_MONITOR --> ARBITRATE : crank_torque_within_band
    L3_MONITOR --> SAFE_STATE : torque_divergence_confirmed
    ARBITRATE --> L1_MONITOR : cycle_complete
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Dual pedal channels, `PT_VCU_TorqueCmd`, `CH_ESC_StabilityTorqueLimit`, `PT_HCU_SplitReq`, crank angular acceleration, indicated torque, clutch state |
| Outputs | Fast/slow torque allocation, dual-inverted fuel/ignition cut, `PropulsionUnavailable_Flag`, CTM Dem events with freeze frame |
| Scheduling | 5 ms *(illustrative)* CTM; 60 ms FTTI *(illustrative)* reaction budget; WCET 1.5 ms *(assumption)* |
| Calibration | Pedal divergence threshold and debounce *(illustrative 5 percent / 20 ms)*, crank-inertia torque tolerance band, CTM level-3 trip debounce |
| Failure modes | Correlated pedal drift, crank sensor tooth drop-out, modelling error on uneven road, ESC message staleness, CTM false trip |
| DTC / UDS | `P0606` PCM Processor Fault, `P2138` Pedal Position Sensor Correlation *(illustrative)*, `P1A41` Torque monitor divergence *(illustrative)*, `U0100`, `U0121` |

**MISRA C:2025 / CERT C oriented snippet (bounded pedal-difference check without overflow):**

```c
#include <stdint.h>
#include "UnifiedTorque_SW.h"

#define PCM_CUT_A_ACTIVE (0xA5U)
#define PCM_CUT_B_ACTIVE (0x5AU)
#define PCM_CUT_OFF      (0x00U)

void CtmLevel2_Run(const PcmTorqueIn_T *in, PcmCutOut_T *out)
{
    uint16_t diff_pct;
    uint16_t pedal_a;
    uint16_t pedal_b;

    if ((in == NULL) || (out == NULL)) {
        return;
    }
    if ((in->e2e_pedal_a != E2E_OK) || (in->e2e_pedal_b != E2E_OK)) {
        out->cut_a = PCM_CUT_OFF;
        out->cut_b = PCM_CUT_OFF;
        out->torque_zero_req = 1U;
        return;
    }

    pedal_a = in->pedal_a_pct; /* bounded 0..100 by acquisition */
    pedal_b = in->pedal_b_pct;
    diff_pct = (pedal_a > pedal_b) ? (uint16_t)(pedal_a - pedal_b)
                                   : (uint16_t)(pedal_b - pedal_a);

    if (diff_pct > Pcm_Cal_GetPedalDiffLimitPct()) {
        out->cut_a = PCM_CUT_OFF;
        out->cut_b = PCM_CUT_OFF;
        out->torque_zero_req = 1U;
        Pcm_Dem_Report(PCM_DTC_PEDAL_CORRELATION);
    } else {
        out->cut_a = PCM_CUT_A_ACTIVE;
        out->cut_b = PCM_CUT_B_ACTIVE;
        out->torque_zero_req = 0U;
    }
}
```

**Implements:** `SWE1-PCM-001`, `SWE4-PCM-001`, `REQ-PT-PCM-FUN-003`, `REQ-PT-PCM-SAF-001`. **Status**: Approved *(pending calibration sign-off)*.

### 6.4 `SWC-PT-PCM-FFI` — `FfiPartition_SW` — FFI, WdgM and Shared-Resource Guardian

**ASIL:** D *(illustrative)* · **Responsibility:** enforce ISO 26262-9 coexistence on the merged MCU (MPU regions, core scheduling, shared PMIC/clock/HSM dependent-failure monitoring, WdgM alive/logical supervision) and isolate QM diagnostics/OTA/calibration from ASIL-D torque partitions. · **Partition:** ASIL-D supervisor with QM-facing interface.

#### Block architecture

```mermaid
flowchart LR
    subgraph CFG["Boot and runtime checks"]
        MPUCFG["Signed MPU manifest"]
        SHARED["PMIC clock HSM DFA"]
        BUDGET["QM CPU and resource budget"]
    end
    subgraph SUP["Supervision"]
        WDGM["WdgM alive and logical"]
        FFI["Cross partition access guard"]
        WDG["External watchdog service"]
    end
    subgraph ACT["Reaction"]
        PARTRESET["QM partition reset"]
        SAFE["ASIL D safe state if FFI breached"]
    end
    MPUCFG --> FFI
    SHARED --> SAFE
    BUDGET --> FFI
    FFI --> WDGM --> WDG
    FFI --> PARTRESET
    FFI --> SAFE
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FfiGuard_Run 5 ms"] --> MPU["MPU regions match signed manifest"]
    MPU -->|no| SAFE["ASIL D safe state and no watchdog service"]
    MPU -->|yes| SHARED["PMIC clock HSM fault flags clear"]
    SHARED -->|no| SAFE
    SHARED -->|yes| BUDGET["QM CPU and bus budget within limit"]
    BUDGET -->|no| QMRST["Reset QM partition and log FFI event"]
    BUDGET -->|yes| WDGM["All ASIL D runnables alive and logical OK"]
    WDGM -->|no| SAFE
    WDGM -->|yes| SERVICE["Service external watchdog"]
    QMRST --> DEM["Log security and FFI DTC"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BOOT as "Secure boot and HSM"
    participant FFI as "FfiPartition_SW"
    participant QM as "ObdMon_SW and OTA partition"
    participant TORQ as "UnifiedTorque_SW"
    participant WDG as "External watchdog"
    BOOT->>FFI: "Signed MPU manifest and key status"
    alt manifest or shared resource fault
        FFI->>TORQ: "Request ASIL D safe state"
        FFI->>WDG: "Inhibit watchdog service"
    else partitioning valid
        FFI->>QM: "Grant bounded QM CPU and memory window"
        FFI->>TORQ: "Confirm ASIL D alive and logical checks"
        FFI->>WDG: "Service external watchdog"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> BOOT_CONFIG
    BOOT_CONFIG --> MONITOR : mpu_manifest_verified
    BOOT_CONFIG --> SAFE_STATE : manifest_mismatch
    MONITOR --> QM_CONTAINED : qm_budget_exceeded
    QM_CONTAINED --> MONITOR : qm_partition_reset_ok
    MONITOR --> SAFE_STATE : shared_resource_or_alive_fault
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Signed MPU manifest, PMIC/clock/HSM status, per-partition CPU/bus counters, WdgM alive and logical flags |
| Outputs | QM partition reset, external watchdog service enable, ASIL-D safe-state request, FFI event Dem log |
| Scheduling | 5 ms *(illustrative)* supervisor; external watchdog window *(assumption)*; WCET 0.8 ms *(assumption)* |
| Calibration | QM CPU/bus budget limits, watchdog alive window, logical supervision deadlines, HSM fault mask — all *(assumption)* |
| Failure modes | Common-cause PMIC failure, clock jitter, DMA cross-partition write, OTA overrun, watchdog service starvation |
| DTC / UDS | `P0606` PCM Processor Fault, `U0100` internal communication loss, `B1A01` security/FFI event *(illustrative)*; audit via `0x19` |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-PERF-004`. **Status**: Approved *(pending DFA/FFI evidence sign-off)*.

### 6.5 `SWC-PT-PCM-OBD` — `ObdMon_SW` — OBD, IUPR, OBM and Diagnostics

**ASIL:** QM with ASIL-D interlock on routine execution *(illustrative)* · **Responsibility:** execute UN R154 / UN R83 monitoring, readiness and IUPR counters, expose unencrypted OBM/NOx data where applicable, handle UDS `0x10`/`0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x3E` and relay MIL state. · **Partition:** QM MPU partition, 5 ms *(illustrative)* DCM polling.

#### Block architecture

```mermaid
flowchart LR
    subgraph MON["Regulatory monitoring"]
        MISFIRE["Misfire and catalyst monitors"]
        IUPR["IUPR and readiness"]
        OBM["Time resolved OBM data"]
    end
    subgraph DIAG["UDS and safety interlock"]
        DCM["DCM UDS handler"]
        FIU["Routine safety interlock"]
        DEM["Dem and MIL state"]
    end
    MISFIRE --> DEM
    IUPR --> DEM
    OBM --> DCM
    DCM --> FIU --> DEM
    FIU -->|"routine denied"| DCM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    REQ["UDS or OBD request"] --> SESS["Session and 0x27 SecurityAccess or 0x29 Authentication valid"]
    SESS -->|no| DENY["NRC 0x33 or 0x34 and log security event"]
    SESS -->|yes| ROUTINE["Routine 0x31 requested"]
    ROUTINE -->|no| READ["Read DID DTC IUPR OBM data"]
    ROUTINE -->|yes| INTER["Engine stopped rail safe wheels immobilised"]
    INTER -->|no| DENY2["NRC 0x22 conditionsNotCorrect"]
    INTER -->|yes| EXEC["Run injector trim or solenoid sweep"]
    READ --> DEM["Return standardised data"]
    EXEC --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TEST as "Workshop tester or authority"
    participant DCM as "ObdMon_SW and DCM"
    participant AUTH as "0x27 SecurityAccess and 0x29 Authentication"
    participant DEM as "Dem and MIL"
    TEST->>DCM: "UDS 0x22 DID or OBD mode request"
    DCM-->>TEST: "Unencrypted DTC readiness IUPR OBM data"
    TEST->>AUTH: "UDS 0x29 Authentication or 0x27 SecurityAccess"
    AUTH-->>DCM: "Access level granted"
    TEST->>DCM: "UDS 0x31 RoutineControl 0x0303"
    alt engine running or rail pressurised
        DCM-->>TEST: "NRC 0x22 conditions not correct"
    else conditions satisfied
        DCM->>DEM: "Execute injector trim and store adaptation"
        DCM-->>TEST: "Positive response"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED : uds_0x10_0x03
    EXTENDED --> AUTHENTICATED : auth_0x27_or_0x29_ok
    AUTHENTICATED --> PROGRAMMING : uds_0x10_0x02_and_hv_safe
    AUTHENTICATED --> DEFAULT_SESSION : session_timeout
    PROGRAMMING --> DEFAULT_SESSION : reboot_and_rollback_check
    DEFAULT_SESSION --> DEFAULT_SESSION : read_only_obd_access
```

| Aspect | Specification |
|---|---|
| Inputs | Misfire/boost/EGR/SCR monitor results, readiness and IUPR counters, UDS requests from DoIP/CAN FD, authentication result |
| Outputs | Standardised DTC and freeze frame, MIL state, unencrypted OBD/OBM readout, DID/RID responses, calibration write gate |
| Scheduling | 5 ms *(illustrative)* DCM polling; OBD monitor debounce per UN R154 Annex C5; WCET 2 ms *(assumption)* |
| Calibration | Monitor debounce, IUPR denominators, readiness maturity criteria, RID interlocks — all OEM homologation data |
| Failure modes | IUPR counter loss, non-volatile memory full, MIL logic conflict with zonal DTC, diagnostic flood, auth bypass |
| DTC / UDS | `P0300`, `P0234`, `P0700`, `P0730`, `P0606`, `U0100`; services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E`; RIDs `0x0303`, `0x0304` in `SERVICE` only |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-DIA-004`, `REQ-PT-PCM-SEC-003`. **Status**: Approved *(pending emissions homologation sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0300` | Random/multiple cylinder misfire | `AirPath_SW`, `ObdMon_SW` | Fuel/ignition cut on severe misfire, MIL per OBD thresholds | `0x19`, `0x22`, freeze frame |
| `P0234` | Turbocharger overboost | `AirPath_SW`, `ObdMon_SW` | Boost/throttle derate, torque cap | `0x19`, `0x22` |
| `P0606` | PCM processor / CTM / MPU fault | `UnifiedTorque_SW`, `FfiPartition_SW` | Fuel/ignition cut, clutches open | `0x19`, `0x14` |
| `P0700` | Transmission Control System MIL Request pointer | `ObdMon_SW`, `ShiftCtl_SW` | Root-cause DTC in PCM; MIL via PCM | `0x19`, OBD mode |
| `P0730` | Incorrect gear ratio / tie-up | `ShiftCtl_SW`, `UnifiedTorque_SW` | Both clutches open, torque zero | `0x19`, RID `0x0304` blocked in `READY` |
| `P2138` | Accelerator pedal position correlation *(illustrative)* | `UnifiedTorque_SW` | Torque zero, limp/inhibit start | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-VCU` | `AirPath_SW`, `UnifiedTorque_SW` | Hold last valid local limit then torque zero on timeout | `0x19`, `0x14` |
| `U0121` | Lost communication with `ECU-CH-ESC` | `UnifiedTorque_SW` | Inhibit shift, conservative torque cap | `0x19` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **AUTOSAR standardises the interface, not the merged arbitration.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow engine torque paths and arbitration objects (`EngTqCrksftMaxFast`, `EngTqCrksftMinFast`, `TrsmTqCluMaxFastReqforShiftIntv`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`) but explicitly does not standardise the internal arbitration behaviour of the powertrain coordinator. `UnifiedTorque_SW` is therefore an OEM-calibrated arbitration function, not an AUTOSAR-provided black box.
2. **FFI and mixed-criticality coexistence are normative safety work, not a compile flag.** [ISO 26262-4:2018](https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf) §6.4.6.4 requires mixed-ASIL elements to be treated at the highest ASIL unless ISO 26262-9:2018 Clause 6 coexistence criteria are met; §6.4.2.2 requires fault handling time intervals and state transitions per safety mechanism. `FfiPartition_SW` and `HWE-PCM-001` carry the MPU, DFA and watchdog evidence obligations for the single HSM/PMIC merge.
3. **Published hybrid/PCM safety concepts use multi-level Continuous Torque Monitoring.** Public engineering literature on hybrid [PCM functional safety](https://saeindia.org/jbframework/uploads/2021/08/A-functional-safety-concept-and-design-method-for-Hybrid-Electric-Vehicle-powertrain-Jaganathan.pdf) and [P2 hybrid e-motor drive safety](https://doi.org/10.4271/2015-01-0261) describes 3-level monitoring (1oo1D) with ASIL decomposition between function and monitoring and torque-distribution plausibility. `UnifiedTorque_SW` mirrors that pattern, but actual level thresholds and FTTI remain OEM HARA data.
4. **Production power electronics contradict mA-class quiescent assumptions.** [Engine-management SBC documentation](https://www.st.com/resource/en/datasheet/l9758.pdf) and [L9788 multifunction IC documentation](https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf) quote 60–140 microamp standby and <= 120 microamp OFF state, while a production 8-cylinder diesel ECU quotes ~5 W without loads and ~140 W with injector/ignition loads at 14 V ([Bosch Motorsport ECU catalogue](https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf), accessed 2026-12-26). Web-evidence gap G-14 is carried into `REQ-PT-PCM-ENV-004` and `STP-PCM-005`.
5. **OBD ownership follows regulation, not packaging convenience.** [UN R154 [2026/1130] §3.10.3 and Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) define the emission control system around the electronic engine management controller and require unencrypted fault codes, readiness and standardised access; [UN R180 OBM proposal §7.8](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf) adds time-resolved NOx and auxiliary signals. A merged PCM can own these obligations without a separate emissions ECU, but a zonal actuator node cannot (web-evidence G-03). Under UN R180 Annex 5 as amended by [Supplement 1 (ECE/TRANS/WP.29/2026/157)](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf), `ECU-PT-PCM` additionally owns the Excess Exhaust Emissions Driver Warning System (EEEDWS) OBM warning/inducement state, including warning delivery to the ADS when an ADS feature is active (`VLP-015` / `VLP-023` handoff); no zonal D1 actuator may assert Annex 5 inducement directly.
6. **UDS `0x27` and `0x29` are distinct in ISO 14229-1:2026.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) §9.4 defines SecurityAccess (seed-and-key) and §9.6 defines Authentication (APCE certificate exchange / ACR challenge-response). `REQ-PT-PCM-SEC-003` and `ObdMon_SW` keep them separate and log security events.
7. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-PCM` as `WEB-A3` / `EDGE-LOCAL` / `AURIX TC4x` / `ASIL-D` / `EDGE`, consistent with `G1`/`G5`, but does not allocate: (a) DFA evidence for the single shared PMIC/clock/HSM; (b) OBD re-homologation scope when merging ECM+TCM; (c) XCP/CCP bench-calibration lockout enforcement; (d) the variant-exclusivity authority contract with standalone `ECM`+`TCM` and `ECU-PT-HCU`. Open calibration items requiring signed OEM/supplier data: fast/slow torque split boundary, CTM pedal divergence and crank-inertia tolerance band, 60 ms FTTI vs published 60 ms / 200 ms / 750 ms examples, shift and clutch fill maps, MPU/QM CPU budgets, watchdog windows, standby/quiescent targets and OBD readiness/IUPR maturity — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018, Road vehicles — Functional safety — Part 4: Product development at the system level — https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
5. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
8. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
9. UNECE, UN Regulation No. 154 [2026/1130], §3.10.3 and Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
10. UNECE, Proposal for UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
11. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
12. SAE India, A functional safety concept and design method for Hybrid Electric Vehicle powertrain (CTM) — https://saeindia.org/jbframework/uploads/2021/08/A-functional-safety-concept-and-design-method-for-Hybrid-Electric-Vehicle-powertrain-Jaganathan.pdf (accessed 2026-12-26)
13. SAE 2015-01-0261, Functional Safety Development of E-motor Drive System for PHEV — https://doi.org/10.4271/2015-01-0261 (accessed 2026-12-26)
14. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
15. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
16. STMicroelectronics, L9758 Automotive multiple supply for engine control — https://www.st.com/resource/en/datasheet/l9758.pdf (accessed 2026-12-26)
17. STMicroelectronics, L9788 Multifunction IC for automotive engine management system — https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf (accessed 2026-12-26)
18. Bosch Motorsport, Printkatalog 2020 (MS 15.1/15.2 diesel ECU envelopes) — https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf (accessed 2026-12-26)

