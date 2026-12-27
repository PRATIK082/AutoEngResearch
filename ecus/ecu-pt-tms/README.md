# ECU-PT-TMS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

# ECU-PT-TMS — Thermal Management ECU (Supervisory Policy) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-TMS` · **Canonical name:** Thermal Management ECU · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-09` — `HPC-CENTRAL` / `S32G / HPC partition` / `SOME/IP, CAN FD gateway` / `ASIL-B` / `HPC`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Reality ledger:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) gap `G-04`, `G-11`, `G-15`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA and thermal authority-matrix sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-TMS` is the **single supervisory thermal-policy arbitrator** for battery, inverter, powertrain and cabin heat demand on an `HPC-CENTRAL` partition. It resolves web-evidence gap `G-04` by explicitly **deduplicating against the D6 local loop owners**: `ECU-EN-TSUP` (thermal supervisory assist), `ECU-EN-BTHERM` (battery thermal), `ECU-EN-CTHERM` (coolant temperature), `ECU-EN-COOLP` (coolant pump/valve loop closure), `ECU-EN-HEAT` (heat pump) and `ECU-PT-ECM` (engine cooling loop). Production cooling loops close locally; `ECU-PT-TMS` therefore owns **policy arbitration and target setpoints only**, never the pump/fan/valve closed-loop actuator control and never ASIL-D torque or contactor limiting. `ECU-PT-BMS`, `ECU-PT-MCU` and `ECU-PT-ECM` retain final local ASIL-D/ASIL-B thermal derate and HV safe-state authority even when `HPC-CENTRAL` is unavailable.

**Working concept in one paragraph.** `ECU-PT-TMS` ingests temperature, coolant-flow and power-limit state over CAN FD from `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-PT-ECM` and D6 local thermal controllers, plus cabin/comfort requests via SOME/IP services `PT.TmsSetpoints` and `PT.EnergyPolicy` on the MACsec-protected supervisory backbone. A deterministic policy solver ranks **battery-first** safety-relevant thermal demand ahead of inverter, powertrain and cabin comfort, computes target coolant temperatures, pump/fan/valve setpoints and non-safety thermal derate *advisories*, and publishes them with application-level freshness counters. Each local controller compares the advisory against its own hard thermal envelope and closes its local loop. On HPC policy timeout *(illustrative 50 ms)*, MACsec authentication failure, solver divergence or partition reset, `ECU-PT-TMS` emits `TmsPolicyTimeout` and every local controller falls back to its **local safe cooling demand** (pump/fan at minimum safe duty, battery-first derate in `ECU-PT-BMS`, inverter cap in `ECU-PT-MCU`), without removing drive torque or opening contactors. No SOME/IP message may close a torque, HVIL or cooling-safety loop (`G-11`, `G-15`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-TMS`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-TMS` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** Cell overtemperature hardware trip and inverter thermal shutdown are owned locally by `ECU-PT-BMS` / `ECU-PT-MCU` with independent hardware paths | No safety actuator loop on `HPC-CENTRAL` |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not primary.** Pump/fan/valve I/O is D6 and zonal-local | No zonal actuator ownership |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Triggered.** Battery, powertrain, cabin and predictive route/energy state are needed for heat-pump and coolant-path optimisation | Host policy solver on `HPC-CENTRAL` ASIL-B/QM partition with bounded CPU budget |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between HPC policy advisory and local ASIL-D/B thermal enforcement (`BMS`, `MCU`, `ECM`, D6) | Explicit authority matrix (Section 5.3); local fallback mandatory |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Not triggered** for policy layer; cell thermal models stay in `BMS`/`ECU-EN-BTHERM` | Policy solver may be OTA-updated with A/B rollback under UN R156 |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `HPC-CENTRAL`, isolated ASIL-B/QM container with MACsec Ethernet and CAN FD gateway access | Baseline catalogue `USER-09`; shares HPC with `HPC-CENTRAL` dossier ([hpc-central.md](./hpc-central.md)) |
| SoC class | `S32G`/HPC-class automotive compute partition with lockstep safety island option, HSM and TSN/1000BASE-T1 MAC *(illustrative selection from catalogue)* | HSM for MACsec key storage and signed policy image verification |
| Stack | AUTOSAR Adaptive Platform R24-11 `ara::com` SOME/IP + SOME/IP-SD, Signal-to-Service Translation to CAN FD CP signals, MACsec on backbone, UDS over DoIP via `ECU-NW-DIAG` | SOME/IP + Signal-to-Service is supervisory only [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), accessed 2026-12-26 |
| Power / thermal envelope | HPC partition budget *(assumption)*: <= 10 W incremental policy solve, partition CPU <= 20 percent of allocated core; ambient 85 deg C class *(illustrative)* | Thermal policy must not add cooling load to the HPC itself |
| Memory / CPU budget | 16–64 MB partition RAM *(assumption)*; A/B policy image slots with anti-rollback counter per UN R156 | Static worker pool; no unbounded prediction horizon |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for supervisory policy advisory; QM for comfort optimisation; **no ASIL-D safety goal allocated to `ECU-PT-TMS`** | ISO 26262-3 goal-derived allocation (G-01); local `BMS`/`MCU` own thermal safety goals |

### 1.3 Variant applicability

| Variant | `ECU-PT-TMS` configuration *(assumption)* | Active SWC set and local loop owners |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Battery-first coolant loop with single pump and chiller; cabin heating via PTC/heat pump *(illustrative)* | All 4 policy SWCs active; `ECU-EN-BTHERM` + `ECU-EN-COOLP` close battery loop; `ECU-PT-BMS` owns derate |
| `VAR-PSUV-001` (Premium SUV) | Dual-loop battery + powertrain with 3-way valve, heat pump, predictive cabin preconditioning and MACsec SOME/IP backbone *(illustrative)* | All 4 SWCs active; `ECU-EN-TSUP` acts as D6 supervisor/executor of HPC policy, never a second independent arbitrator |
| `VAR-CVAN-001` (Commercial van) | Engine-cooling plus battery/mild-hybrid loop, depot preconditioning and fleet thermal logging *(illustrative)* | All 4 SWCs active with engine-cooling priority map; `ECU-PT-ECM` owns engine fan/thermostat loop |

**Trace:** `REQ-PT-TMS-CFG-001`..`003`, `REQ-PT-FUN-008`, `REQ-PT-IF-006`, `UC-PT-08`, `UC-PT-11`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-TMS-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-TMS-01` Battery-first thermal demand arbitration | `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-PT-TMS` | Cell or coolant temperature crosses derate setpoint *(illustrative)* | Fresh BMS limit and coolant state E2E/SecOC valid | Single ranked setpoint: battery demand wins over inverter/cabin; pump/valve targets sent to D6 local loop owner | Local safe cooling demand on timeout; `BMS` retains cell-limit authority | `UC-PT-08`; `REQ-PT-TMS-FUN-001` |
| `UC-TMS-02` D6 deduplication and single-arbitrator lock | `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-HEAT` | Start-up or policy election | Authority matrix loaded from signed dataset | Exactly one active policy writer; D6 nodes acknowledge `TmsArbitratorId` and suppress duplicate closed-loop arbitration | Fallback to D6 local loop if HPC arbitrator heartbeat lost | `G-04`; `REQ-PT-TMS-FUN-002` |
| `UC-TMS-03` Powertrain and inverter cooling coordination | `ECU-PT-MCU`, `ECU-PT-ECM`, `ECU-PT-TMS` | Inverter coolant outlet or engine coolant temperature above setpoint *(illustrative)* | Local loop feedback valid | Target flow and valve position issued to local owner; non-safety derate advisory to `VCU`/`BMS` | `MCU` local thermal shutdown path unaffected by HPC | `UC-PT-08`; `REQ-PT-TMS-FUN-003` |
| `UC-TMS-04` HPC policy timeout, MACsec failure and local fallback | `ECU-NW-SW`, `HPC-CENTRAL`, local loop controllers | SOME/IP policy freshness expiry or MACsec auth failure | Local controllers supervising freshness counter | `TmsPolicyTimeout` logged; local safe cooling demand active; propulsion and contactors unchanged | Battery-first local cooling + local derate only | `UC-PT-11`, `UC-PT-13`; `REQ-PT-TMS-SAF-001`, `G-15` |
| `UC-TMS-05` Cabin comfort vs energy policy | `ECU-BD-HVAC`, `HPC-CENTRAL`, `ECU-PT-TMS` | Cabin heat request conflicts with battery charging or low SOC *(illustrative)* | Energy policy fresh; standstill or drive state known | Comfort request deferred or down-ranked; driver notification via HMI if calibrated | Comfort shed; safety-relevant battery cooling preserved | `UC-PT-08`; `REQ-PT-TMS-FUN-004` |
| `UC-TMS-06` Workshop diagnostics, signed policy update and rollback | Authorised tester, OTA backend | UDS `0x10 0x03` on DoIP or signed A/B policy package | `0x29` Authentication or `0x27` SecurityAccess passed | DID/RID readout; signed policy activation with anti-rollback; fallback retained | Roll back to last known-good policy slot; local cooling continues | `UC-PT-12`; `REQ-PT-TMS-SEC-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 31 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1/D6 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to the gap ledger `G-04`, `G-11`, `G-15`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-TMS` shall arbitrate battery, inverter, powertrain and cabin heat demand with battery-first priority and emit **advisory** pump/fan/valve target setpoints to D6 local loop owners | Single arbitrator per `G-04` without duplicating local closed loops | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-008`; `ECU-PT-TMS`, `ECU-EN-TSUP`, `ECU-EN-BTHERM` | `ITP-TMS-001`, `ATP-TMS-001` | `UC-TMS-01` |
| `REQ-PT-TMS-FUN-002` | `SYS.2` | `ECU-PT-TMS` shall broadcast `TmsArbitratorId` and accept arbitration only when the signed authority matrix selects `HPC-CENTRAL`; D6 `ECU-EN-TSUP` shall not instantiate a second independent arbitrator | Resolves the `TMS` vs `TSUP` overlap in `G-04` | ASIL-B *(illustrative)* / P0 | `G-04`; `ECU-PT-TMS`, `ECU-EN-TSUP` | `STP-TMS-001`, `STP-TMS-003` | `UC-TMS-02` |
| `REQ-PT-TMS-FUN-003` | `SWE.1` | `ECU-PT-TMS` shall compute non-safety thermal derate advisories from inverter and engine coolant temperature and forward them to `ECU-PT-VCU` and `ECU-PT-BMS` as advisory inputs only | Safety derate stays with local `MCU`/`BMS`/`ECM`; HPC never limits torque directly | ASIL-B/QM *(illustrative)* / P1 | `REQ-PT-FUN-008`; `ECU-PT-MCU`, `ECU-PT-ECM` | `ITP-TMS-002` | `UC-TMS-03` |
| `REQ-PT-TMS-FUN-004` | `SWE.1` | `ECU-PT-TMS` shall rank cabin comfort demand below battery and powertrain thermal demand when battery charge/discharge limits or low SOC require thermal headroom *(illustrative priority policy)* | Avoids comfort-driven loss of propulsion or charging capability | QM / P2 | `REQ-PT-FUN-008`; `ECU-BD-HVAC` | `UTP-TMS-002`, `ITP-TMS-001` | `UC-TMS-05` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-PERF-001` | `SYS.2` | Supervisory thermal policy shall execute at 10–50 ms *(illustrative)* with SOME/IP `PT.TmsSetpoints` freshness counter checked by every local consumer | Bounded staleness of advisory setpoints | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-006`; `ECU-PT-TMS` | `STP-TMS-001`, `ITP-TMS-001` | `UC-TMS-01` |
| `REQ-PT-TMS-PERF-002` | `SYS.2` | On SOME/IP policy timeout *(illustrative 50 ms)*, local loop controllers shall switch to local safe cooling demand within 100 ms *(illustrative)* | HPC outage must never remove cooling or propulsion | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-006`; `G-15` | `STP-TMS-002`, `ITP-TMS-002` | `UC-TMS-04` |
| `REQ-PT-TMS-PERF-003` | `SWE.3` | Policy solver worst-case execution shall remain below 40 percent of its 50 ms supervisory period *(illustrative)* with bounded optimisation horizon | Mixed-criticality HPC partition timing / FFI | ASIL-B/QM *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-TMS` | `ITP-TMS-003`, `UTP-TMS-002` | `UC-TMS-01`, `UC-TMS-05` |
| `REQ-PT-TMS-PERF-004` | `SWE.2` | HPC CAN FD gateway mirror of `TmsPolicyTimeout` and `TmsArbitratorId` shall cycle at 20 ms *(illustrative)* with E2E Profile 4 | Provides CP consumers a deterministic fallback signal independent of Ethernet | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-006`; `ECU-NW-CGW` | `ITP-TMS-002` | `UC-TMS-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-SAF-001` | `SYS.1` | Safety Goal `SG-PT-TMS-001`: a supervisory thermal policy fault shall not remove local battery/inverter thermal protection; local safe cooling demand and local derate remain available *(illustrative pending OEM HARA)* | ISO 26262 goal-derived ASIL (G-01); UN R100 thermal propagation warnings remain with `BMS` | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-007`, `REQ-PT-SAF-008`; `ECU-PT-TMS`, `ECU-PT-BMS` | `ATP-TMS-002`, `STP-TMS-002` | `UC-TMS-04` |
| `REQ-PT-TMS-SAF-002` | `SYS.2` | FFI shall isolate ASIL-B policy supervision from QM comfort optimisation and OTA tasks by adaptive partition separation, CPU/time budgets and memory protection | ISO 26262-4 freedom from interference on shared HPC | ASIL-B/QM *(illustrative)* / P0 | `REQ-PT-SAF-007`; `HPC-CENTRAL` | `STP-TMS-003`, `ITP-TMS-003` | `UC-TMS-05`, `UC-TMS-06` |
| `REQ-PT-TMS-SAF-003` | `SWE.1` | SSR `SSR-PT-TMS-01`: every ingested temperature, flow and power-limit signal shall pass E2E CRC/counter/timeout or SOME/IP freshness check before entering the arbitration solver | Prevents stale or corrupted thermal state causing unsafe cooling demand | ASIL-B *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-TMS` | `ITP-TMS-001`, `UTP-TMS-001` | `UC-TMS-01`, `UC-TMS-04` |
| `REQ-PT-TMS-SAF-004` | `SWE.3` | Policy output shall be range- and rate-limited; dual-inverted `policy_valid` / `policy_valid_inv` words shall gate publication and mismatch shall force local-fallback advertisement | Detects stuck-at validity flags before local controllers consume advisories | ASIL-B *(illustrative)* / P1 | `REQ-PT-SAF-006`; `ECU-PT-TMS` | `UTP-TMS-003` | `UC-TMS-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / MACsec / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-SEC-001` | `SYS.2` | `HPC-CENTRAL` shall perform HSM-backed authenticated boot and reject unsigned thermal policy or authority-matrix images | UN R155 CSMS and UN R156 SUMS | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-TMS` | `STP-TMS-004`, `ITP-TMS-003` | `UC-TMS-06` |
| `REQ-PT-TMS-SEC-002` | `SYS.2` | Supervisory SOME/IP traffic on `VAR-PSUV-001` shall be MACsec protected; CAN FD gateway mirror and local-loop handoff shall use SecOC MAC and freshness | AUTOSAR AP E2E/SecOC with CP interoperability; G-15 supervisory-only qualification | SEC P0 | `REQ-PT-SEC-002`; `G-15` | `STP-TMS-004`, `ITP-TMS-003` | `UC-TMS-04`, `UC-TMS-06` |
| `REQ-PT-TMS-SEC-003` | `SWE.2` | Diagnostic writes (`0x2E`) and policy activation routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess; failed auth count above threshold *(illustrative)* triggers fail-silent and security event log | ISO 14229-1:2026 retains both services with distinct security models | SEC P0 | `REQ-PT-SEC-003`, `REQ-PT-SEC-006`; `ECU-PT-TMS` | `ITP-TMS-004`, `UTP-TMS-003` | `UC-TMS-06` |
| `REQ-PT-TMS-SEC-004` | `SYS.2` | Policy A/B slot activation shall be inhibited while `READY` or `HV_PRECHARGE` *(assumption)*; signature failure or anti-rollback violation shall keep last known-good policy | UN R156 safe-state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-TMS` | `STP-TMS-004` | `UC-TMS-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-DIA-001` | `SWE.1` | `ECU-PT-TMS` shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over DoIP routed by `ECU-NW-DIAG` | Workshop access to policy state and arbitration diagnostics | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-TMS` | `ITP-TMS-004` | `UC-TMS-06` |
| `REQ-PT-TMS-DIA-002` | `SWE.1` | Expose DID `0xF190` VIN, `0xF18C` boot SW ID, `0xF4T0` active arbitrator ID, `0xF4T1` battery-first demand rank and `0xF4T2` policy freshness counter *(illustrative DID allocation)* | Debugging of `G-04` deduplication and `G-15` fallback | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-TMS` | `ITP-TMS-004` | `UC-TMS-02`, `UC-TMS-06` |
| `REQ-PT-TMS-DIA-003` | `SWE.1` | RoutineIdentifier `0x0305` thermal demand arbitration self-test shall execute only with `HVIL` open and propulsion inactive *(illustrative RID)* | Prevents workshop setpoint injection on a live thermal loop | ASIL-B *(illustrative)* / P0 | `REQ-PT-DIA-003`; `ECU-PT-TMS` | `ITP-TMS-004`, `STP-TMS-002` | `UC-TMS-06` |
| `REQ-PT-TMS-DIA-004` | `SYS.2` | DTCs `P0A93` (thermal management performance, mirrored from `BMS` context), `U0100`, `U0293` and local `TmsPolicyTimeout`, `TmsArbitratorConflict`, `TmsFreshnessLoss` shall store freeze frame with battery, inverter and coolant temperature plus policy counter | Field diagnosability of deduplication and fallback events | ASIL-B/QM *(illustrative)* / P1 | `REQ-PT-DIA-005`, `REQ-PT-DIA-006`; `ECU-PT-TMS` | `ITP-TMS-004` | `UC-TMS-04` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-CFG-001` | `DOM` / `SYS.1` | Signed authority matrix shall select `HPC-CENTRAL` as the single `ECU-PT-TMS` arbitrator and bind `ECU-EN-TSUP`, `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-EN-HEAT` as local loop executors per variant | Enforces `G-04` deduplication | ASIL-B *(illustrative)* / P0 | `G-04`; `REQ-PT-CFG-001`..`003` | `ATP-TMS-001`, `STP-TMS-003` | `UC-TMS-02` |
| `REQ-PT-TMS-CFG-002` | `SYS.2` | Variant dataset shall bind coolant circuit topology (single-loop vs dual-loop with 3-way valve), heat-pump availability and battery-first priority table | Different variants require distinct thermal routing | ASIL-B *(illustrative)* / P1 | `REQ-PT-CFG-006`; `ECU-PT-TMS` | `STP-TMS-003`, `ITP-TMS-003` | `UC-TMS-01`, `UC-TMS-05` |
| `REQ-PT-TMS-CFG-003` | `SWE.2` | Configuration mismatch between `ECU-PT-TMS` authority matrix and D6 local controller dataset shall advertise `TmsArbitratorConflict` and force D6 local safe cooling demand | Prevents dual-arbitrator contention | ASIL-B *(illustrative)* / P0 | `G-04`; `ECU-EN-TSUP` | `STP-TMS-003`, `ITP-TMS-002` | `UC-TMS-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-IF-001` | `SWE.2` | SOME/IP service `PT.TmsSetpoints` shall carry target coolant temperature in deg C, pump duty in percent, fan duty in percent, valve position in percent and application-level freshness counter; consumer rejects on counter timeout | Supervisory policy contract with explicit freshness | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-006`; `ECU-PT-TMS`, `ECU-EN-TSUP` | `ITP-TMS-001`, `STP-TMS-001` | `UC-TMS-01`, `UC-TMS-04` |
| `REQ-PT-TMS-IF-002` | `SWE.2` | CAN FD gateway mirror `TmsPolicyStatus` shall carry `TmsArbitratorId`, `TmsPolicyTimeout`, `TmsArbitratorConflict` and derate advisory in percent, little-endian, E2E Profile 4 plus SecOC | Deterministic fallback channel independent of Ethernet | ASIL-B *(illustrative)* / P0 | `REQ-PT-IF-006`; `ECU-NW-CGW` | `ITP-TMS-002` | `UC-TMS-04` |
| `REQ-PT-TMS-IF-003` | `SWE.2` | Ingested `PT_BMS_PowerLimits`, `PT_MCU_CoolantTemp`, `PT_ECM_CoolantTemp` and D6 flow signals shall use CAN FD E2E Profile 4/11 with CRC and live counter per PDU length | AUTOSAR profile-by-payload rule [S-17] | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-002`, `REQ-PT-IF-005`; `ECU-PT-BMS` | `ITP-TMS-001` | `UC-TMS-01` |
| `REQ-PT-TMS-IF-004` | `SYS.2` | **G-11 / G-15 prohibition:** no SOME/IP service shall carry wheel torque, fast/slow engine torque request, HVIL state, contactor command or safety thermal trip; those stay on CAN FD / hard-wired local paths | Ethernet is supervisory only; fail-safe torque and thermal trips stay local CP | ASIL-D / SEC / P0 | `G-11`, `G-15`; `REQ-PT-IF-003`, `REQ-PT-IF-006` | `STP-TMS-004`, `ITP-TMS-003` | `UC-TMS-04` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TMS-ENV-001` | `HWE` | `HPC-CENTRAL` hosting partition shall satisfy UN R10 EMC and ISO 16750 electrical-load requirements at vehicle level *(standard scope; levels by OEM)* | HPC shares power and EMC envelope with vehicle | QM/ASIL-B *(illustrative)* / P1 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003` | `ATP-TMS-003`, `STP-TMS-002` | `UC-TMS-04` |
| `REQ-PT-TMS-ENV-002` | `HWE` | Incremental power budget of the thermal policy partition shall stay <= 10 W *(assumption)*; partition shall not raise HPC cooling demand beyond its allocated enthalpy | Prevents supervisory compute from worsening thermal load | QM / P2 | `REQ-PT-ENV-004`; `HPC-CENTRAL` | `STP-TMS-002` | `UC-TMS-01` |
| `REQ-PT-TMS-ENV-003` | `HWE` | During `PWR-LV-CRITICAL` cold-crank dip, HPC policy timeout shall be detected by D6 local controllers without forcing pump/fan stop or battery cooling loss | Local safe cooling must survive HPC reset | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-005`; `G-15` | `STP-TMS-002`, `ITP-TMS-002` | `UC-TMS-04`, `UC-PT-11` |
| `REQ-PT-TMS-ENV-004` | `HWE` | Thermal policy shall respect UN R100 thermal-propagation driver-warning timing owned by `ECU-PT-BMS`; HPC shall never suppress or delay a BMS warning | Regulatory warning cannot be overridden by comfort policy | ASIL-B *(illustrative)* / P0 | `REQ-PT-ENV-006`; `ECU-PT-BMS` | `ATP-TMS-002`, `STP-TMS-003` | `UC-TMS-01` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain names (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) are plain-code references only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-TMS-001` Domain intent | Single supervisory thermal arbitrator on `HPC-CENTRAL` with D6 local loop deduplication and local safe fallback (`G-04`, `G-15`) | `ATP-TMS-001`, `ATP-TMS-003` | `REQ-PT-TMS-FUN-001`, `REQ-PT-TMS-FUN-002` | **Status**: Approved |
| `SYS.1` | `SYS1-TMS-001` Stakeholder + safety goal | `SG-PT-TMS-001`: supervisory policy fault shall not remove local battery/inverter thermal protection; UN R100 warning preserved | `ATP-TMS-002` | `DOM-TMS-001` | **Status**: Approved |
| `HAZ` | `HAZ-TMS-001` HARA / hazard analysis | Dual arbitrator contention causing coolant starvation, stale policy causing inverter derate loss, comfort override delaying battery cooling; ASIL-B *(illustrative pending OEM HARA)* | `ATP-TMS-002` | `SYS1-TMS-001` | **Status**: Approved |
| `SYS.2` | `SYS2-TMS-001` TSR + allocation | Allocate arbitration policy to `HPC-CENTRAL`, local loop closure to D6 `ECU-EN-TSUP`/`BTHERM`/`COOLP`/`HEAT`, local derate to `BMS`/`MCU`/`ECM`; SOME/IP advisory only | `STP-TMS-001`, `STP-TMS-003`, `STP-TMS-004` | `SYS1-TMS-001`, `REQ-PT-TMS-SAF-002` | **Status**: Approved |
| `HWE` | `HWE-TMS-001` Hardware / platform requirements | `S32G`/HPC partition with HSM, MACsec/1000BASE-T1, CAN FD gateway, bounded CPU/memory, UN R10 / ISO 16750 vehicle-level compliance | `STP-TMS-002` | `SYS2-TMS-001`, `REQ-PT-TMS-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-TMS-001` SSR | E2E/SOME/IP freshness checks, battery-first ranking, rate limiting, dual-inverted validity word, local-fallback advertisement, Dem reporting | `ITP-TMS-001`, `ITP-TMS-002` | `SYS2-TMS-001`, `REQ-PT-TMS-SAF-003` | **Status**: Approved |
| `SWE.2` | `SWE2-TMS-001` SW architecture | 4 AUTOSAR AP SWCs on `ara::com` + CP gateway adapter: `SWC-PT-TMS-ARB`, `SWC-PT-TMS-MODEL`, `SWC-PT-TMS-POLICY-GW`, `SWC-PT-TMS-SAFE`; FFI from QM comfort tasks | `ITP-TMS-003`, `ITP-TMS-004` | `SWE1-TMS-001`, `REQ-PT-TMS-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-TMS-001` Module / detailed design | `Arbitrate_Run`, `ThermalModel_Run`, `PolicyPublish_Run`, `SafeFallback_Run`, `GatewayMirror_Run` with bounded state machines and status enums | `UTP-TMS-001`, `UTP-TMS-002` | `SWE2-TMS-001`, `REQ-PT-TMS-PERF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-TMS-001` Code-level design | Static arrays, bounded loops, dual-inverted `policy_valid`, freshness check before publication, MISRA C:2025 / CERT C for CP gateway glue | `UTP-TMS-003` | `SWE3-TMS-001`, `REQ-PT-TMS-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-TMS-001`..`003` | `DOM-TMS-001`, `SYS1-TMS-001`, `HAZ-TMS-001` | `REQ-PT-TMS-FUN-001`, `REQ-PT-TMS-FUN-002`, `REQ-PT-TMS-SAF-001` | `**Status**: Approved` on `SYS.1` | Vehicle thermal HIL proves one arbitrator, battery-first priority, UN R100 warning intact, local fallback under HPC loss |
| System | `STP-TMS-001`..`004` | `SYS2-TMS-001`, `HWE-TMS-001` | `SYS2-TMS-001`, `HWE-TMS-001`, `REQ-PT-TMS-IF-004` | `**Status**: Approved` on `HWE` | `TmsPolicyTimeout` within 50 ms; D6 local safe cooling < 100 ms; MACsec replay dropped; no SOME/IP torque path |
| Integration | `ITP-TMS-001`..`004` | `SWE1-TMS-001`, `SWE2-TMS-001` | `SWE1-TMS-001`, `SWE2-TMS-001`, `REQ-PT-TMS-DIA-001` | `**Status**: Approved` on `SWE.2` | SOME/IP freshness, CAN FD E2E mirror, `0x29`/`0x27` diagnostic access and RID `0x0305` interlock pass |
| Unit | `UTP-TMS-001`..`003` | `SWE3-TMS-001`, `SWE4-TMS-001` | `SWE3-TMS-001`, `SWE4-TMS-001`, `REQ-PT-TMS-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-validity mismatch advertises fallback; 100 percent branch coverage on safety guards *(illustrative target)* |

```mermaid
flowchart LR
  DOM["DOM TMS 001"] --> S1["SYS1 TMS 001"]
  S1 --> HAZ["HAZ TMS 001"]
  HAZ --> S2["SYS2 TMS 001"]
  S2 --> HWE["HWE TMS 001"]
  S2 --> W1["SWE1 TMS 001"]
  W1 --> W2["SWE2 TMS 001"]
  W2 --> W3["SWE3 TMS 001"]
  W3 --> W4["SWE4 TMS 001"]
  ATP["ATP TMS 001 to 003"] -. verifies .-> S1
  STP["STP TMS 001 to 004"] -. verifies .-> S2
  STP -. verifies .-> HWE
  ITP["ITP TMS 001 to 004"] -. verifies .-> W2
  UTP["UTP TMS 001 to 003"] -. verifies .-> W4
```

---

## 5. ECU Context, Architecture and Authority Matrix

### 5.1 Context boundary and single-arbitrator topology (G-04 deduplication)

```mermaid
flowchart TD
    BMS["ECU PT BMS local ASIL D cell limit owner"] -->|"CAN FD E2E temp and power limits"| TMS["ECU PT TMS HPC CENTRAL single policy arbitrator"]
    MCU["ECU PT MCU local thermal trip"] -->|"CAN FD E2E coolant temp"| TMS
    ECM["ECU PT ECM engine cooling owner"] -->|"CAN FD E2E coolant temp"| TMS
    HPC["HPC CENTRAL energy and route policy"] -->|"SOME/IP MACsec advisory"| TMS
    TMS -->|"SOME/IP PT.TmsSetpoints advisory"| TSUP["ECU EN TSUP D6 executor no second arbitrator"]
    TSUP --> COOLP["ECU EN COOLP local pump and valve loop"]
    TSUP --> BTHERM["ECU EN BTHERM local battery loop"]
    TSUP --> HEAT["ECU EN HEAT heat pump"]
    TMS -->|"CAN FD E2E TmsPolicyStatus mirror"| VCU["ECU PT VCU advisory input only"]
    TMS -->|"CAN FD E2E TmsPolicyStatus mirror"| BMS
    BMS -->|"Local ASIL D derate and UN R100 warning"| PACK["HV battery pack"]
    MCU -->|"Local thermal shutdown independent of HPC"| AX["Traction motor and inverter"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR AP R24-11 Adaptive Applications"]
        S1["SWC PT TMS ARB ASIL B"]
        S2["SWC PT TMS MODEL QM B"]
        S3["SWC PT TMS POLICY GW ASIL B"]
        S4["SWC PT TMS SAFE ASIL B"]
    end
    subgraph MID["ara com and Signal to Service Translation"]
        SOME["SOME/IP and SOME/IP SD with E2E"]
        S2S["Signal to Service Translation"]
    end
    subgraph CP["CAN FD Gateway CP Adapter"]
        E2E["E2E P4 and SecOC"]
        CAN["COM and PduR"]
    end
    subgraph PLAT["HPC Platform"]
        PART["Partition FFI and CPU budget"]
        HSM["HSM and MACsec keys"]
        DEM["Dem and DCM DoIP"]
    end
    S1 --> SOME --> S2S --> CAN
    S3 --> E2E --> CAN
    S4 --> PART
    HSM --> SOME
    S4 --> DEM
```

### 5.2 Operating-mode state machine

```mermaid
stateDiagram-v2
    [*] --> BOOT
    BOOT --> ARBITRATE : secure_boot_and_authority_matrix_ok
    BOOT --> LOCAL_FALLBACK_ADVERTISE : boot_or_signature_fail
    ARBITRATE --> BATTERY_FIRST : battery_demand_present
    ARBITRATE --> POWERTRAIN_MODE : inverter_or_engine_demand_present
    ARBITRATE --> COMFORT_MODE : only_cabin_demand_present
    BATTERY_FIRST --> ARBITRATE : demand_cleared
    POWERTRAIN_MODE --> ARBITRATE : demand_cleared
    COMFORT_MODE --> ARBITRATE : battery_demand_preempts
    ARBITRATE --> LOCAL_FALLBACK_ADVERTISE : policy_timeout_or_macsec_fail
    BATTERY_FIRST --> LOCAL_FALLBACK_ADVERTISE : arbitrator_conflict
    POWERTRAIN_MODE --> LOCAL_FALLBACK_ADVERTISE : validity_mismatch
    LOCAL_FALLBACK_ADVERTISE --> ARBITRATE : freshness_and_auth_restored
    LOCAL_FALLBACK_ADVERTISE --> [*]
```

### 5.3 Single-arbitrator authority matrix (G-04 resolution)

| Function | `ECU-PT-TMS` (`HPC-CENTRAL`) | D6 local owner | Local ASIL-D/B safety owner | Fallback on HPC timeout |
|---|---|---|---|---|
| Battery coolant target and pump/fan setpoint | Ranked policy advisory (`PT.TmsSetpoints`) | `ECU-EN-BTHERM`, `ECU-EN-COOLP` close local loop | `ECU-PT-BMS` cell-limit derate and UN R100 warning | D6 local safe cooling demand; `BMS` local derate |
| Inverter and eAxle cooling | Coolant-path advisory | `ECU-EN-CTHERM`, `ECU-EN-COOLP` | `ECU-PT-MCU` local thermal shutdown / ASC | Local pump/fan minimum safe duty; `MCU` protection unchanged |
| Engine cooling and fan | Coolant-path advisory | `ECU-EN-COOLP`, `ECU-EN-TSUP` executor | `ECU-PT-ECM` fan/thermostat and torque derate | `ECM` local cooling map |
| Heat pump / cabin HVAC | Comfort priority down-rank | `ECU-EN-HEAT`, `ECU-BD-HVAC` | None (QM comfort) | Comfort shed; battery-first preserved |
| Legal OBD/OBM/IUPR | **None** | **None** | `ECU-PT-ECM` / `PCM` (G-03, G-12) | Unaffected |

**Trace:** `REQ-PT-TMS-FUN-001`..`004`, `REQ-PT-TMS-SAF-001`, `REQ-PT-TMS-IF-004`, `UC-TMS-01`..`UC-TMS-06`.

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-TMS-ARB` — Single Thermal Demand Arbitrator

**ASIL:** B *(illustrative)* · **Function:** rank battery, inverter, engine and cabin thermal demand and select the active arbitration mode under the signed authority matrix.

#### Block architecture

```mermaid
flowchart LR
    BAT["Battery demand from BMS and BTHERM"] --> RANK["Priority ranker battery first"]
    INV["Inverter demand from MCU"] --> RANK
    ENG["Engine demand from ECM"] --> RANK
    CAB["Cabin demand from HVAC"] --> RANK
    RANK --> MAT["Signed authority matrix check"]
    MAT --> MODE["Active arbitration mode"]
    MODE --> OUT["Ranked demand and derate advisory"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["Arbitrate_Run 50 ms"] --> AUTH["Authority matrix selects HPC as sole arbitrator"]
    AUTH -->|no| FB["Advertise TmsArbitratorConflict and local fallback"]
    AUTH -->|yes| FRESH["All thermal inputs fresh and E2E valid"]
    FRESH -->|no| FB
    FRESH -->|yes| BATD["Battery demand above threshold"]
    BATD -->|yes| BMODE["Select BATTERY_FIRST and cap comfort"]
    BATD -->|no| PW["Powertrain demand above threshold"]
    PW -->|yes| PMODE["Select POWERTRAIN_MODE"]
    PW -->|no| CM["Select COMFORT_MODE"]
    BMODE --> PUB["Publish ranked demand with rate limit"]
    PMODE --> PUB
    CM --> PUB
    FB --> DEM["Report local Dem event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant MCU as "ECU PT MCU"
    participant ARB as "SWC PT TMS ARB"
    participant TSUP as "ECU EN TSUP D6 executor"
    BMS->>ARB: "Cell temp and discharge charge limit E2E"
    MCU->>ARB: "Inverter coolant temp E2E"
    ARB->>ARB: "Battery first priority and rate limiting"
    ARB->>TSUP: "PT.TmsSetpoints ranked advisory with freshness counter"
    TSUP-->>ARB: "ArbitratorId acknowledgement and local loop state"
    Note over TSUP: "TSUP executes local loop and does not arbitrate a second policy"
```

#### State / timing view (50 ms supervisory cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> RANK : tick_50ms
    RANK --> PUBLISH : authority_and_freshness_ok
    RANK --> FALLBACK : authority_or_freshness_fail
    PUBLISH --> IDLE : rate_limited
    FALLBACK --> IDLE : conflict_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `PT_BMS_PowerLimits`, `CellMaxTemp`, `PT_MCU_CoolantTemp`, `PT_ECM_CoolantTemp`, `HVAC_ComfortReq`, `TmsArbitratorId` |
| Outputs | `TmsDemandRank`, `TmsPumpTarget_Pct`, `TmsValveTarget_Pct`, `TmsDerateAdvisory_Pct` |
| Scheduling | 50 ms periodic *(illustrative)*; WCET 8 ms *(assumption)*; CPU budget <= 20 percent of partition |
| Calibration | `BatteryDerate_Start_degC`, `InverterCoolant_Start_degC`, `DemandRateLimit_PctPerTick`, `ComfortDefer_SocPct` — all *(illustrative)* |
| Failure modes | Stale thermal input, dual arbitrator conflict, rank oscillation, solver overrun |
| DTC / UDS | Local `TmsArbitratorConflict`, `TmsFreshnessLoss`; DID `0xF4T0` arbitrator ID, `0xF4T1` demand rank |

### 6.2 `SWC-PT-TMS-MODEL` — Bounded Thermal State and Demand Prediction

**ASIL:** QM/B *(illustrative)* · **Function:** maintain bounded lumped-parameter thermal model of battery, inverter, coolant and cabin; predict short-horizon demand without unbounded optimisation.

#### Block architecture

```mermaid
flowchart LR
    TEMP["Temperature sensors deg C"] --> FILT["Bounded filter and plausibility"]
    FLOW["Coolant flow and pump duty"] --> LUMP["Lumped RC thermal model"]
    FILT --> LUMP
    LUMP --> PRED["Fixed horizon demand prediction"]
    PRED --> DEM["Thermal headroom and derate advisory"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ThermalModel_Run 50 ms"] --> RANGE["Inputs in calibrated range"]
    RANGE -->|no| RESET["Hold last bounded estimate and flag invalid"]
    RANGE -->|yes| STEP["Fixed step RC model update"]
    STEP --> DIVERGE["Estimate divergence below bound"]
    DIVERGE -->|no| CLAMP["Clamp estimate and report model fault"]
    DIVERGE -->|yes| PRED["Compute bounded horizon headroom"]
    PRED --> OUT["Publish headroom to ARB"]
    RESET --> DEM["Local Dem TmsModelInvalid"]
    CLAMP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "BMS MCU ECM and D6 thermal sensors"
    participant MOD as "SWC PT TMS MODEL"
    participant ARB as "SWC PT TMS ARB"
    SENS->>MOD: "Temperatures deg C and coolant flow l min"
    MOD->>MOD: "Bounded RC step and plausibility clamp"
    alt Model divergence
        MOD->>ARB: "ModelInvalid and last clamped headroom"
    else Model converged
        MOD->>ARB: "Predicted battery and inverter headroom"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> RUNNING : sensors_valid
    INIT --> INVALID : sensor_range_error
    RUNNING --> CLAMPED : divergence_detected
    RUNNING --> RUNNING : tick_50ms
    CLAMPED --> RUNNING : estimate_recovered
    INVALID --> INIT : sensors_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | Cell/pack temperature, inverter coolant outlet, engine coolant, coolant flow, pump duty, ambient |
| Outputs | `BatteryHeadroom_kW`, `InverterHeadroom_kW`, `ThermalModelValid`, `ModelClampCount` |
| Scheduling | 50 ms fixed step *(illustrative)*; WCET 6 ms *(assumption)*; bounded matrix size |
| Calibration | RC thermal capacitances and resistances, `ModelDivergence_Bound_degC` *(illustrative 5 deg C)*, horizon 1–3 s *(illustrative)* |
| Failure modes | Sensor drift, coolant-flow sensor stuck, model divergence, parameter mismatch after HVAC retrofit |
| DTC / UDS | Local `TmsModelInvalid` / `TmsModelClamped`; DID `0xF4T2` model status |

### 6.3 `SWC-PT-TMS-POLICY-GW` — SOME/IP Supervisory Policy and CP Gateway Boundary

**ASIL:** B *(illustrative)* · **Function:** publish MACsec-protected `PT.TmsSetpoints` to D6 executors and mirror a deterministic CAN FD status via `ECU-NW-CGW`; block any torque or HV command service.

#### Block architecture

```mermaid
flowchart LR
    ARB["Ranked demand from ARB"] --> FRESH["Freshness counter and TTL"]
    FRESH --> ALLOW["Service allowlist gate no torque no HV"]
    ALLOW --> SOME["SOME/IP PT.TmsSetpoints MACsec"]
    ALLOW --> MIRROR["Signal to Service to CAN FD E2E P4"]
    AUTH["MACsec and HSM keys"] --> ALLOW
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PolicyPublish_Run 20 ms"] --> VALID["Dual inverted policy valid agrees"]
    VALID -->|no| STOP["Stop publication and advertise local fallback"]
    VALID -->|yes| ALLOW["Requested service in allowlist"]
    ALLOW -->|"torque or HVIL or contactor"| DENY["Deny and log security event"]
    ALLOW -->|"PT.TmsSetpoints or status"| FRESH["Attach freshness counter and publish"]
    FRESH --> ACK["Await D6 executor acknowledgement"]
    ACK --> TIMEOUT["Ack within 50 ms"]
    TIMEOUT -->|no| STOP
    STOP --> DEM["Report TmsPolicyTimeout"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ARB as "SWC PT TMS ARB"
    participant GW as "SWC PT TMS POLICY GW"
    participant SW as "ECU NW SW MACsec"
    participant TSUP as "ECU EN TSUP"
    ARB->>GW: "Ranked setpoints and dual inverted valid"
    GW->>GW: "Freshness counter and allowlist check"
    GW->>SW: "SOME/IP PT.TmsSetpoints over MACsec"
    SW->>TSUP: "Protected advisory service"
    TSUP-->>GW: "ArbitratorId ack and local loop status"
    alt Ack timeout or MACsec fail
        GW->>TSUP: "Local fallback advertisement via CAN FD mirror"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> PUBLISH : tick_20ms_and_valid
    PUBLISH --> AWAIT_ACK : service_sent
    AWAIT_ACK --> PUBLISH : ack_fresh
    AWAIT_ACK --> FALLBACK : ack_timeout_or_auth_fail
    PUBLISH --> FALLBACK : denied_service_logged
    FALLBACK --> IDLE : auth_and_freshness_restored
```

| Aspect | Specification |
|---|---|
| Inputs | Ranked setpoints, `policy_valid`/`policy_valid_inv`, MACsec status, D6 acknowledgements |
| Outputs | SOME/IP `PT.TmsSetpoints`, CAN FD `TmsPolicyStatus` mirror (E2E P4 + SecOC), `TmsPolicyTimeout` |
| Scheduling | 20 ms publication *(illustrative)*; 50 ms consumer timeout *(illustrative)* |
| Calibration | `PolicyFreshness_Timeout_ms` *(illustrative 50 ms)*, `Ack_MissThreshold` *(illustrative 3)*, service-ID allowlist |
| Failure modes | MACsec key expiry, SOME/IP-SD discovery failure, gateway translation drop, spoofed torque service |
| DTC / UDS | `TmsPolicyTimeout`, `TmsServiceDenied`; DID `0xF4T2` freshness counter |

### 6.4 `SWC-PT-TMS-SAFE` — Local-Fallback Advertisement and Partition Supervision

**ASIL:** B *(illustrative)* · **Function:** enforce dual-inverted validity, advertise local safe cooling demand on any HPC policy failure, and supervise FFI/WdgM/OTA rollback.

#### Block architecture

```mermaid
flowchart LR
    SUP["WdgM and partition health"] --> INV["Dual inverted validity gate"]
    E2E["E2E and freshness status"] --> INV
    OTA["A B slot and anti rollback"] --> INV
    INV --> FALL["Local fallback advertisement"]
    FALL --> CAN["CAN FD mirror to BMS MCU VCU"]
    FALL --> DEM["Dem and DCM DoIP"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["SafeFallback_Run 10 ms"] --> WDG["Watchdog and partition healthy"]
    WDG -->|no| FALL["Advertise TmsPolicyTimeout force local fallback"]
    WDG -->|yes| INV["Dual inverted validity agrees"]
    INV -->|no| FALL
    INV -->|yes| OTA["Active slot signature and anti rollback OK"]
    OTA -->|no| FALL
    OTA -->|yes| OK["Allow ARB and POLICY GW to publish"]
    FALL --> DEM["Report local Dem and security event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SUP as "SWC PT TMS SAFE"
    participant ARB as "SWC PT TMS ARB"
    participant BMS as "ECU PT BMS"
    participant MCU as "ECU PT MCU"
    SUP->>SUP: "Check WdgM inverted validity and slot signature"
    alt Any supervisory failure
        SUP->>ARB: "Inhibit policy publication"
        SUP->>BMS: "CAN FD TmsPolicyTimeout E2E P4"
        SUP->>MCU: "CAN FD TmsPolicyTimeout E2E P4"
        Note over BMS,MCU: "Local safe cooling demand and local derate only and torque loop untouched"
    else healthy
        SUP->>ARB: "Publication enable"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> ENABLED : all_supervision_ok
    MONITOR --> FALLBACK : failure_detected
    ENABLED --> MONITOR : tick_10ms
    FALLBACK --> MONITOR : fault_cleared_and_signed_slot_ok
```

| Aspect | Specification |
|---|---|
| Inputs | WdgM status, `policy_valid`/`policy_valid_inv`, E2E status, MACsec status, OTA slot signature |
| Outputs | `TmsPolicyTimeout`, `TmsPublishEnable`, local Dem events |
| Scheduling | 10 ms supervision *(illustrative)*; hardware-independent fallback path via CAN FD mirror |
| Calibration | `FallbackAssert_ms` *(illustrative 10 ms)*, `WdgM_Deadline_ms` *(illustrative 50 ms)* |
| Failure modes | Watchdog starvation, stuck validity word, unsigned A/B slot, gateway freeze |
| DTC / UDS | `TmsPolicyTimeout`, `TmsArbitratorConflict`, `TmsFreshnessLoss`; RID `0x0305` only with HVIL open and propulsion inactive |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection SWC | Safe state | UDS / DID / RID |
|---|---|---|---|---|
| `TmsPolicyTimeout` (local Dem) | SOME/IP or CAN FD advisory freshness expired *(illustrative 50 ms)* | `SWC-PT-TMS-POLICY-GW`, `SWC-PT-TMS-SAFE` | D6 local safe cooling demand; `BMS`/`MCU` local derate | `0x19`, DID `0xF4T2`, freeze frame with battery/inverter/coolant temp |
| `TmsArbitratorConflict` (local Dem) | Authority matrix mismatch or two active arbitrators (`G-04`) | `SWC-PT-TMS-ARB`, `SWC-PT-TMS-SAFE` | HPC inhibits policy publication; D6 local loop | `0x19`, DID `0xF4T0`; `0x22` reads `TmsArbitratorId` |
| `TmsFreshnessLoss` (local Dem) | E2E CRC/counter/timeout on ingested thermal signal | `SWC-PT-TMS-ARB`, `SWC-PT-TMS-SAFE` | Exclude failed input; hold last bounded model estimate | `0x19`, `0x14` |
| `TmsModelInvalid` / `TmsModelClamped` (local Dem) | RC model divergence beyond bound *(illustrative 5 deg C)* | `SWC-PT-TMS-MODEL` | Clamp estimate; ARB falls back to raw threshold table | `0x19`, DID `0xF4T1` |
| `TmsServiceDenied` (security event) | SOME/IP request for torque, HVIL or contactor service | `SWC-PT-TMS-POLICY-GW` | Deny and log to IDS mirror; no effect on local loops | `0x29` Authentication preferred over `0x27` SecurityAccess |
| `P0A93` (context mirror in `BMS`) | Thermal management performance insufficient | `ECU-PT-BMS` (owner), `ECU-PT-TMS` (advisory input) | Battery charge/discharge derate | UN R100 driver tell-tale retained by `BMS`; `ECU-PT-TMS` does not suppress |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-04 — deduplication of `ECU-PT-TMS` against D6 thermal ECUs.** The D1 web-evidence [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) states that production battery, inverter and engine cooling loops are closed locally by `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-EN-HEAT` and engine electronics, while both `ECU-EN-TSUP` and `ECU-PT-TMS` claim central thermal arbitration in the 01c catalogue. This dossier resolves the overlap with a single signed authority matrix (Section 5.3): `ECU-PT-TMS` is the sole HPC policy arbitrator and `ECU-EN-TSUP` is the D6 executor of that policy, never a second independent arbitrator. Local loops remain closed by D6 controllers.
2. **G-11 / G-15 — no SOME/IP in the torque or thermal safety loop.** [AUTOSAR Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) show that Signal-to-Service Translation bridges Classic signal-based control and Adaptive SOME/IP services; [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines powertrain torque interfaces on Classic Platform. [AUTOSAR_ADAPTIVE_AP_RS_CommunicationManagement](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) requires SOME/IP, SOME/IP-SD and E2E as independent layers, which provide supervision but not a deterministic safety torque loop. `REQ-PT-TMS-IF-004` and `REQ-PT-TMS-SAF-001` therefore bind HPC policy as advisory with a CAN FD fail-safe mirror and local fallback.
3. **UN R100 thermal-propagation authority.** UN R100 [2024/1955] ([EUR-Lex 2024/1955](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955)) and the 05-series supplement proposals require RESS thermal-propagation detection and driver warning (5-minute warning window or 2-hour non-propagation). That warning and the thermal-runaway contactor path belong to `ECU-PT-BMS`; `REQ-PT-TMS-ENV-004` forbids HPC comfort or policy logic from suppressing or delaying it.
4. **ISO 14229-1:2026 diagnostic security.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains distinct `0x27` SecurityAccess and `0x29` Authentication (APCE / challenge-response). `REQ-PT-TMS-SEC-003` specifies `0x29` as preferred for DoIP workshop/OTA authentication with `0x27` legacy fallback; the two are never treated as interchangeable.
5. **Catalogue deviations and calibration ledger.** Catalogue row `USER-09` lists `HPC-CENTRAL` / `S32G / HPC partition` / `SOME/IP, CAN FD gateway` / `ASIL-B` / `HPC`, consistent with `G3`, but does not state: (a) the single-arbitrator deduplication rule versus `ECU-EN-TSUP` (`G-04`); (b) the advisory-only boundary versus `BMS`/`MCU` local derate (`G-15`); (c) the CAN FD fallback mirror ownership; (d) partition CPU/memory budget. Open calibration ledger: `BatteryDerate_Start_degC`, `InverterCoolant_Start_degC`, `DemandRateLimit_PctPerTick`, `PolicyFreshness_Timeout_ms`, `Ack_MissThreshold`, `ModelDivergence_Bound_degC`, `ComfortDefer_SocPct` and `FallbackAssert_ms` *(all illustrative)* require OEM thermal and safety sign-off.

---

## References

All sources accessed **2026-12-26**:

1. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
2. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-to-Service Translation) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
3. AUTOSAR — Adaptive Platform overview (SOME/IP, Signal-to-Service Translation) — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
4. AUTOSAR AP R24-11 — Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
5. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
8. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
10. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
12. UNECE, UN Regulation No. 100 [2024/1955] — electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
13. UNECE, UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
14. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
15. VDA QMC — Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)

