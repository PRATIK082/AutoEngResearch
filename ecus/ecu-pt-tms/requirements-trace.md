# ECU-PT-TMS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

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
