# ECU-SY-DEM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

## 3. Mandatory Requirement Catalogue (8 Types, 26 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-FUN-001` | `ECU-SY-DEM` shall debounce SWC/BSW event reports and mature them into DTC/DFC entries with 8-bit status byte, priority ordering, aging and healing per AUTOSAR Dem R25-11. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-FUN-004` | ASIL-B · P1 | `ATP-DEM-001`, `ITP-DEM-002` | `UC-DEM-001` |
| `REQ-DEM-FUN-002` | `SWC-DEM-STORAGE` shall capture freeze-frame and extended data records including StbM timestamp and sync status on confirmed faults, with integrity tag on security-relevant records via `ECU-SY-HSM`. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-DEM-003`, `ATP-DEM-002` | `UC-DEM-002` |
| `REQ-DEM-FUN-003` | `SWC-DEM-FIM` shall notify FiM to inhibit affected functions on confirmed DTCs and release inhibition on healing or explicit recovery, without asserting any actuator output itself. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-FUN-004` | ASIL-B · P1 | `ITP-DEM-004` | `UC-DEM-003` |
| `REQ-DEM-FUN-004` | `ECU-SY-DEM` shall serve `0x19` status/snapshot/extended-data requests and authenticated `0x14` clear requests through `ECU-SY-DCM`, and supply matured snapshots to `ECU-SY-VHM`. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-DIAG-004` | ASIL-B / SEC · P1 | `ATP-SY-007`, `ITP-DEM-005` | `UC-DEM-004`, `UC-DEM-006` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-PERF-001` | Event reception and debounce processing shall complete within *(illustrative: <= 100 us per event report)* and freeze-frame capture within *(illustrative: <= 2 ms)* without delaying safety heartbeat supervision. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-PERF-004` | ASIL-B · P1 | `ITP-DEM-002`, bus load bench | `UC-DEM-001` |
| `REQ-DEM-PERF-002` | `0x19` DTC/snapshot readout and `0x14` clear shall complete within UDS P2/P2* budgets *(illustrative: P2 <= 50 ms, P2* <= 5000 ms after NRC `0x78`)* for up to *(illustrative: 500)* configured DTC slots. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-PERF-003` | ASIL-B · P1 | `ATP-SY-007`, DoIP/UDS tester | `UC-DEM-004` |
| `REQ-DEM-PERF-003` | Under an event storm *(illustrative: 1000 fault reports/s)*, Dem shall apply per-event rate limiting and priority-based eviction while preserving confirmed safety-relevant DTCs. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-PERF-004` | ASIL-B · P1 | `ATP-DEM-003`, fault injector | `UC-DEM-001` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-SAFE-001` | Freedom from interference: Dem NvM faults, event storms or `0x85 02` suspension shall never suppress `ECU-SY-SAFE` / `ECU-SY-EDR` fault latching, assert actuator outputs or delay safety heartbeats. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-DEM-002`, `ITP-DEM-006` | `UC-DEM-005` |
| `REQ-DEM-SAFE-002` | Safety-relevant event reports shall be mirrored to the independent safety island without depending on Dem NvM availability; FiM inhibition shall default to the safe degraded function on Dem fault. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-SAFE-002` | ASIL-B(D) · P1 | `ATP-DEM-004`, DFA review | `UC-DEM-003` |
| `REQ-DEM-SAFE-003` | Dependent failure analysis shall cover shared power, clock, NvM and bus fabric between `ECU-SY-DEM` and `ECU-SY-SAFE`, with ASIL-B(D) decomposition prerequisites and hardware metric retention recorded *(illustrative pending OEM HARA)*; ISO 21448:2022 SOTIF applies where latent degradation affects intended function without a fault. | `HAZ` / `ECU-SY-DEM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-DEM-002`, SOTIF/DFA review | `UC-DEM-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-SEC-001` | DTC/NvM records shall be protected against unauthorised deletion or manipulation with CRC-checked atomic updates and HSM-backed integrity tags for security-relevant events (UN R155 Annex 5 threats 20.5 and 21.1). | `SYS.1` / `ECU-SY-DEM` · `REQ-SY-SEC-004` | SEC · P1 | `ATP-DEM-005`, NvM probe | `UC-DEM-002`, `UC-DEM-006` |
| `REQ-DEM-SEC-002` | `0x14` ClearDiagnosticInformation and security-event DID writes shall be permitted only in an authenticated diagnostic session using `0x29` Authentication preferred over `0x27`; denial returns NRC `0x33`/`0x34` and emits an SEv. | `SYS.1` / `ECU-SY-DEM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-DEM-004` |
| `REQ-DEM-SEC-003` | Dem shall report tamper attempts, CRC faults and unauthorised clear attempts to `ECU-SY-SEC` / `ECU-SY-SOC` with StbM sync status for UN R155 [2025/5] forensic evidence. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-SEC-004` | SEC · P1 | `ITP-DEM-006`, SIEM emulator | `UC-DEM-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-DIAG-001` | `ECU-SY-DEM` shall maintain the ISO 14229-1:2026 DTC status byte bits (testFailed, testFailedThisOperationCycle, pendingDTC, confirmedDTC, testNotCompletedSinceLastClear, testFailedSinceLastClear, testNotCompletedThisOperationCycle, warningIndicatorRequested) and expose them via `0x19` subfunctions `0x01`, `0x02`, `0x04`, `0x06`, `0x0A`. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-DIAG-004` | ASIL-B · P1 | `ATP-SY-007`, Dem conformance test | `UC-DEM-004` |
| `REQ-DEM-DIAG-002` | Symbolic DFC/DTC placeholders *(illustrative: `SY_DEM_E2E_LOSS`, `SY_DEM_SECOC_FAULT`, `SY_DEM_NVM_FAULT`, `SY_DEM_THERMAL_DERATE`)* shall map to OEM-assigned numeric DTCs and freeze-frame DID lists; no new OEM-specific numeric DTC is invented here. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-CFG-004` | ASIL-B / SEC · P2 | Calibration review | `UC-DEM-001`, `UC-DEM-002` |
| `REQ-DEM-DIAG-003` | `0x85 02` ControlDTCSetting shall suspend only configured non-safety DTC storage during programming and restore `0x85 01` on commit, rollback or session timeout while safety-relevant fault reporting stays active. | `SWE.1` / `ECU-SY-DEM` · `REQ-SY-DIAG-003` | ASIL-B · P1 | `ATP-SY-005`, UDS tester | `UC-DEM-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-CFG-001` | Event-to-DTC mapping, debounce thresholds, aging cycles, freeze-frame DID selection and FiM inhibition masks shall be selected per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` and bound to VIN/type identity. | `DOM` / `ECU-SY-DEM` · `REQ-SY-CFG-001` | ASIL-B / SEC · P1 | `ATP-SY-012`, variant matrix | `UC-DEM-001`..`006` |
| `REQ-DEM-CFG-002` | Dem post-build configuration records and NvM block layouts shall be CRC-protected with last-known-good fallback; corrupted configuration shall inhibit non-safety functions safely and report `SY_DEM_CFG_CRC`. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-CFG-004` | ASIL-B · P1 | `ITP-SY-006`, NVM corruption test | `UC-DEM-006` |
| `REQ-DEM-CFG-003` | DTC capacity, freeze-frame depth and aging policy shall be *(illustrative: 200-500 DTC slots, 1-4 freeze frames, 8-32 kB NvM)* pending OEM diagnostics authority and measured NvM endurance. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-CFG-004` | ASIL-B · P2 | Calibration review | `UC-DEM-002` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-IF-001` | Dem shall expose `Dem_SetEventStatus` / `Dem_ReportErrorStatus` and event-id interfaces to SWCs and BSW modules (E2E, SecOC, bus-off, timeout, thermal), with deterministic event-id bounds and status codes. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-IF-001` | ASIL-B · P1 | `ITP-DEM-002`, `UTP-DEM-001` | `UC-DEM-001` |
| `REQ-DEM-IF-002` | Dem shall provide `Dem_GetDTCByOccurrenceTime` / status / snapshot / extended-data query APIs to `ECU-SY-DCM` over an authenticated internal interface and publish matured health summaries to `ECU-SY-VHM`. | `SYS.2` / `ECU-SY-DEM` · `REQ-SY-IF-002` | ASIL-B · P1 | `ITP-DEM-005`, `ITP-DCM-004` | `UC-DEM-004`, `UC-DEM-006` |
| `REQ-DEM-IF-003` | Dem shall call `FiM_DemTriggerOnEventStatus` / equivalent notification on confirmed or healed DTCs and request an HSM integrity tag for security-relevant records without exporting key material. | `SWE.2` / `ECU-SY-DEM` · `REQ-SY-IF-004` | ASIL-B / SEC · P1 | `ITP-DEM-004`, `ITP-SY-003` | `UC-DEM-003`, `UC-DEM-006` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DEM-ENV-001` | Dem hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `ECU-SY-DEM` · `REQ-SY-ENV-001` | ASIL-B(D) · P1 | `ITP-DEM-001`, EMC bench | `UC-DEM-005` |
| `REQ-DEM-ENV-002` | Active and sleep power shall remain within *(illustrative: 0.1-0.4 W active, <= 0.02 W sleep equivalent)*; thermal throttling shall not disable DTC storage of safety-relevant events. | `HWE` / `ECU-SY-DEM` · `REQ-SY-ENV-003` | ASIL-B · P2 | Thermal bench | `UC-DEM-001` |
| `REQ-DEM-ENV-003` | DTC, freeze-frame and configuration NvM blocks shall survive power-loss during write through CRC-checked atomic dual-copy updates and last-known-good fallback. | `HWE` / `ECU-SY-DEM` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-SY-006`, power-cut rig | `UC-DEM-002` |

---
