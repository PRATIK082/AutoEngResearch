# ECU-SY-DEM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

# ECU-SY-DEM Deep Dossier — Diagnostic Event Manager vECU

**Canonical ID:** `ECU-SY-DEM` · **Canonical name:** Diagnostic Event Manager vECU · **Domain:** `D8` Safety, Cybersecurity, OTA, Diagnostics & Health · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Levels:** `DOM` / `SYS.1` / `HAZ` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Provenance:** `DERIVED` (canonical 153-ID catalogue; realised as AUTOSAR CP Dem with DFC-equivalent diagnostic event management on AP partitions across `ZCU-*` and `HPC-*` hosts)  
**Baseline:** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [`01d` README](../README.md) · [Canonical 153-ID catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 domain V-Model specification](../domains/08-safety-cyber-ota-diagnostics.md) · [D8 web-evidence reality cross-check](../web-evidence/08-safety-cyber-ota-diagnostics.md)  
**Toolchain contract:** Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gates and `Implements`-directive guard. Local-only tooling is referenced in plain code, never linked.  
**Diagram standard:** Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels and no `<br/>`.

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-DEM` is the canonical **fault-event maturity, DTC/DFC storage and function-inhibition coordination function** distributed across `ZCU-*` and `HPC-*` hosts. It receives `Dem_SetEventStatus` / `Dem_ReportErrorStatus` reports from SWCs and BSW modules (E2E CRC/counter/DataID errors, SecOC verify-attempt faults, bus-off, timeouts, sensor plausibility, HSM self-test and thermal/12 V degradation), applies debounce, maps events to DTC/DFC identities with an 8-bit status byte, stores freeze-frame and extended data records in NvM, performs aging and healing, and notifies AUTOSAR FiM to inhibit affected functions on confirmed faults. `ECU-SY-DCM` reads the resulting records via UDS `0x19` (subfunctions `0x01`, `0x02`, `0x04`, `0x06`, `0x0A`), `0x14` clears them in an authenticated diagnostic session, and `ECU-SY-VHM` consumes matured snapshots for health aggregation.

**Central design invariant (freedom from interference):** `ECU-SY-DEM` is a **diagnostic memory and maturity function with no actuator output**. An NvM fault, DTC flooding or `0x85 02` DTC suspension must never suppress safety-relevant fault reporting to `ECU-SY-SAFE`/`ECU-SY-EDR` nor starve safety-plane heartbeat supervision. Conversely, safety-plane latches are captured independently by `ECU-SY-EDR`; Dem mirrors a subset for workshop visibility only. This implements `REQ-SY-SAFE-004`, `REQ-SY-ENV-004` and ISO 26262-9:2018 Clause 7 dependent failure analysis, while protecting event-log integrity against UN R155 [2025/5] Annex 5 threats 20.5 (unauthorised diagnostic data changes) and 21.1 (unauthorised log deletion/manipulation).

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-DEM` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` / `ECU-SY-EDR` retain independent safe-state and forensic latch | Read-only mirror of safety fault events; no write to safety island state |
| `G2` | Zone-local edge | **Primary distributed instances on each `ZCU-*`** for local E2E, bus-off and I/O fault maturity | Event reports from ZCU SWCs/BSW; FiM inhibition notification; NvM persistence |
| `G3` | Central HPC | **Instances on `HPC-CENTRAL` partitions** for HPC/SOA fault events and health feed | Publish matured snapshots to `ECU-SY-VHM` and `ECU-SY-DCM`; align campaign DTC suspension |
| `G4` | Shared trust / safety link | **Paired gate** with `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-SY-EDR` | HSM-backed integrity tag on security-relevant DTC records; authenticated Dem access |
| `G5` | External / cloud interface | **Indirect only** via `ECU-SY-DCM` and `ECU-SY-VHM` | Never accept direct tester or backend writes to DTC/NvM store |

```mermaid
flowchart LR
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE"]
    EDR["ECU-SY-EDR"]
  end
  subgraph G2["G2 zone Dem instances"]
    ZSWC["ZCU SWCs and BSW sensors"]
    ZDEM["ZCU Dem"]
    ZFIM["ZCU FiM"]
  end
  subgraph G3["G3 central HPC Dem"]
    HSWC["HPC SWCs and SOA clients"]
    HDEM["HPC Dem"]
    VHM["ECU-SY-VHM"]
  end
  subgraph G4["G4 shared trust and diagnostics"]
    DCM["ECU-SY-DCM UDS 0x19"]
    HSM["ECU-SY-HSM integrity tag"]
    SEC["ECU-SY-SEC security faults"]
  end
  subgraph G5["G5 external tester"]
    TST["Workshop and fleet tester"]
  end
  ZSWC --> ZDEM
  ZDEM --> ZFIM
  HSWC --> HDEM
  SEC --> HDEM
  SEC --> ZDEM
  HDEM --> VHM
  ZDEM --> VHM
  HDEM --> DCM
  ZDEM --> DCM
  HDEM -. "integrity tag" .-> HSM
  DCM --> TST
  SAFE -. "read only mirror" .-> ZDEM
  EDR -. "read only mirror" .-> HDEM
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `ZCU-*` / `HPC-*` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), `ECU-SY-DEM` row |
| SoC class | AUTOSAR CP/AP partition on ZCU and HPC host SoC *(illustrative; exact silicon per ZCU/HPC dossier)* | Catalogue stack column |
| Stack | AUTOSAR CP Dem R25-11 (`Dem`, `FiM`, `NvM`, `Dcm`), DFC-equivalent event management on AP diagnostic service cluster *(assumption: platform release dependent)*, UDS `0x19` / `0x14` / `0x85` via `ECU-SY-DCM` | [AUTOSAR Dem SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [FiM SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf), accessed 2026-12-26 |
| DTC capacity | *(illustrative: 200-500 DTC slots with 8-32 kB NvM allocation per host, 1-4 freeze frames per DTC)* | D8 web-evidence Section 4; capacity pending OEM diagnostics authority |
| Data elements | 64-bit `DiagnosticDataElements`, freeze-frame and extended data records, DTC status byte per ISO 14229-1:2026 | Dem R25-11 and UDS standard |
| Active power | 0.1-0.4 W per Dem instance *(illustrative)* | Allocation pending host measurement |
| Sleep / quiescent | <= 0.02 W equivalent; NvM retained *(illustrative)* | `REQ-SY-ENV-004` |
| Ambient / junction | -40 to +85 C ambient, <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| Safety / security classification | ASIL-B; `ASIL-B(D)` FFI context for safety-relevant event reporting *(assumption pending OEM HARA)* | `REQ-SY-SAFE-004`, ISO 26262-9 Table 1 |

### 1.3 Variant Applicability

| Variant | Dem deployment | Event / DTC scope | Integrity profile | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | Per ZCU + HPC | Core powertrain, chassis and security-relevant event set *(assumption)* | CRC-protected NvM; HSM tag for security events | D8 Section 8 ledger |
| `VAR-PSUV-001` | Full instance on all hosts | Full event matrix with extended freeze frames | HSM-backed integrity tag on security and OTA events | `REQ-SY-ENV-004`, `ATP-SY-012` |
| `VAR-CVAN-001` | Fleet-logging emphasis | Extended health/degradation event set for `ECU-SY-VHM` | HSM tag plus tamper-evident export via `ECU-SY-SOC` | `REQ-SY-DIAG-004`, UN R155 threat 21.1 |

```mermaid
flowchart TD
  RPT["SWC or BSW reports event status PASSED FAILED PREPASSED"] --> DEC["Debounce counter or time based"]
  DEC -->|"Below threshold"| PASS["No DTC maturity clear pending bit"]
  DEC -->|"Threshold reached"| MAP["Map event to DTC DFC and priority"]
  MAP --> SNAPSHOT["Capture freeze frame and extended data"]
  SNAPSHOT --> NVM["Atomic CRC checked NvM commit"]
  NVM -->|"Write fault"| LKGOOD["Retain last known good record and report SY_DEM_NVM_FAULT"]
  NVM -->|"Pass"| STATUS["Update 8 bit DTC status byte"]
  STATUS --> FIM["Notify FiM to inhibit affected function"]
  FIM --> HEAL["Aging and healing on passing cycles"]
  HEAL --> STATUS
```

---

## 2. Use Cases

| Use-case ID | Name | Actor / trigger | Participants | Observable outcome | Trace |
|---|---|---|---|---|---|
| `UC-DEM-001` | Debounce and DTC maturity | SWC/BSW event status `FAILED` over consecutive cycles | `SWC-DEM-EVENT`, `SWC-DEM-MATURITY`, `ECU-SY-DEM` | Debounce reaches threshold, pending then confirmed DTC status bit set, Dem event stored | `REQ-SY-FUN-004`, `ATP-DEM-001` |
| `UC-DEM-002` | Freeze-frame capture and extended data | Confirmed fault on E2E, SecOC or thermal channel | `SWC-DEM-STORAGE`, `ECU-SY-HSM` | Atomic freeze-frame with StbM sync status and integrity tag for security-relevant events | `REQ-SY-ENV-004`, `UC-SY-007` |
| `UC-DEM-003` | FiM inhibition and healing | Confirmed fault followed by passing operation cycles | `SWC-DEM-FIM`, `SWC-DEM-MATURITY` | Function inhibited on confirmed DTC; inhibition released after heal/aging criteria | `REQ-SY-FUN-004`, `ITP-DEM-004` |
| `UC-DEM-004` | UDS `0x19` readout and `0x14` clear | Authenticated tester via `ECU-SY-DCM` | `SWC-DEM-MATURITY`, `SWC-DEM-STORAGE`, `ECU-SY-DCM` | DTC status mask, snapshot and extended data returned; clear permitted only in secured session | `UC-SY-007`, `ATP-SY-007` |
| `UC-DEM-005` | Programming DTC suspension and restore | OTA campaign `0x85 02` then `0x85 01` | `SWC-DEM-FIM`, `ECU-SY-DCM`, `ECU-SY-UCM` | Non-safety DTC storage suspended during programming; safety-relevant reporting preserved; restore confirmed | `UC-SY-005`, `REQ-SY-DIAG-003` |
| `UC-DEM-006` | Event integrity and health reporting | Dem maturity change or `ECU-SY-VHM` query | `SWC-DEM-STORAGE`, `ECU-SY-VHM`, `ECU-SY-SEC` | Tamper-evident DTC snapshot consumed by health report; unauthorised clear blocked and reported | `UC-SY-012`, `REQ-SY-SEC-004` |

---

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

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-DEM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-DEM-DOM-001"] --> S1["SYS.1 SYS1-DEM-001"]
  S1 --> HAZ["HAZ HAZ-DEM-001"]
  HAZ --> S2["SYS.2 SYS2-DEM-001"]
  S2 --> HWE["HWE ARCH-DEM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-DEM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-DEM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-DEM-001"]
  SW3 --> SW4["SWE.4 MOD-DEM-002"]
  DOM -. "paired" .-> ATP["ATP-DEM-001"]
  S1 -. "paired" .-> STP["STP-DEM-001"]
  HAZ -. "paired" .-> STP2["STP-DEM-002"]
  S2 -. "paired" .-> STP3["STP-DEM-003"]
  HWE -. "paired" .-> ITP["ITP-DEM-001"]
  SW1 -. "paired" .-> ITP2["ITP-DEM-002"]
  SW2 -. "paired" .-> ITP3["ITP-DEM-003"]
  SW3 -. "paired" .-> UTP["UTP-DEM-001"]
  SW4 -. "paired" .-> UTP2["UTP-DEM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-DEM-DOM-001` | `ATP-DEM-001` | Vehicle diagnostics scope: AUTOSAR Dem/DFC maturity, UDS `0x19`/`0x14`, FiM inhibition and UN R155 [2025/5] Annex 5 threats 20.5/21.1 across all variants. | ASIL-B / SEC | `REQ-SY-DOM-001`, `UC-DEM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-DEM-001` | `STP-DEM-001` | Diagnostic integrity goal: mature, store and disclose fault evidence accurately while protecting logs against manipulation and preventing interference with the safety plane. | ASIL-B / SEC | `SYS-SY-001`, `REQ-SY-FUN-004`, `REQ-SY-SEC-004` | **Status**: Approved · `Implements: REQ-DEM-DOM-001` |
| `HAZ` | `HAZ-DEM-001` | `STP-DEM-002` | Joint HARA/TARA: suppressed safety fault, NvM corruption, event storm, unauthorised DTC clear, latent degradation under ISO 21448:2022; ASIL-B(D) decomposition prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-DEM-001` |
| `SYS.2` | `SYS2-DEM-001` | `STP-DEM-003` | Allocation of event reception, maturity, storage and FiM coordination to `ECU-SY-DEM` on `ZCU-*` and `HPC-*`, with G2/G3/G4 gates and independent safety mirror. | ASIL-B / SEC | `SYS-SY-002`, `REQ-SY-IF-003` | **Status**: Approved · `Implements: SYS1-DEM-001`, `HAZ-DEM-001` |
| `HWE` | `ARCH-DEM-HWE-001` | `ITP-DEM-001` | Host NvM with dual-copy CRC-checked blocks, isolated supply/clock from safety island, HSM integrity-tag access and E2E-protected event transport. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-DEM-001` |
| `SWE.1` | `REQ-DEM-SWE-001` | `ITP-DEM-002` | Software requirements and SSR: debounce, DTC status byte, freeze frame, aging/healing, FiM notification, authenticated clear and integrity tag. | ASIL-B / SEC | `REQ-DEM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-DEM-001` |
| `SWE.2` | `ARCH-DEM-SWC-001` | `ITP-DEM-003` | SWC partitioning `SWC-DEM-EVENT`, `SWC-DEM-MATURITY` (refines `SWC-SY-DEMMAT`), `SWC-DEM-STORAGE`, `SWC-DEM-FIM` over CP Dem/NvM/FiM and AP DFC-equivalent service. | ASIL-B / SEC | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-DEM-SWE-001` |
| `SWE.3` | `MOD-DEM-001` | `UTP-DEM-001` | Module design: counter/time debounce, DTC status-bit transition table, priority eviction, dual-copy NvM commit and FiM inhibition state. | ASIL-B / SEC | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-DEM-SWC-001` |
| `SWE.4` | `MOD-DEM-002` | `UTP-DEM-002` | Code-level design: static event table, saturating debounce counters, atomic commit flags, CRC validation and MISRA C:2025 / CERT C guards. | ASIL-B / SEC | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-DEM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-DEM-001` | Acceptance | `REQ-DEM-DOM-001`, `REQ-DEM-FUN-001` | Debounce and DTC maturity | Pending then confirmed status bits set at calibrated threshold; aging/healing transitions correct | Fault injection + Dem trace | **Status**: Approved |
| `ATP-DEM-002` | Acceptance | `REQ-DEM-FUN-002`, `REQ-DEM-SEC-001` | Freeze-frame integrity | Snapshot includes StbM sync status; HSM integrity tag valid; tampered record rejected | Storage probe + HSM verifier | **Status**: Approved |
| `ATP-DEM-003` | Acceptance | `REQ-DEM-PERF-003` | Event storm and priority eviction | Confirmed safety-relevant DTCs preserved; throughput within envelope; SEv emitted | 1000 events/s fault generator | **Status**: Approved |
| `ATP-DEM-004` | Acceptance | `REQ-DEM-SAFE-002` | Safety fault mirror independence | Safety latch present at `ECU-SY-EDR` even when Dem NvM write fails | Dual fault injection | **Status**: Approved |
| `ATP-DEM-005` | Acceptance | `REQ-DEM-SEC-002`, `REQ-DEM-SEC-003` | Clear protection and forensic report | Unauthenticated `0x14` denied `0x33`/`0x34`; tamper attempt reported to SIEM | UDS tester + SIEM emulator | **Status**: Approved |
| `STP-DEM-001` | System | `SYS1-DEM-001` | Diagnostic integrity goal coverage | Every TARA high-risk diagnostic-data path has integrity or authorisation control | Traceability + penetration test | **Status**: Approved |
| `STP-DEM-002` | System | `HAZ-DEM-001`, `REQ-DEM-SAFE-003` | FFI, DFA and SOTIF closure | Safety heartbeat unaffected by Dem fault; shared power/clock/NVM DFA closed; latent degradation flagged | Integrated power/fault bench | **Status**: Approved |
| `STP-DEM-003` | System | `SYS2-DEM-001` | Cross-host allocation | ZCU and HPC Dem instances expose consistent DTC status and health summaries | Vehicle HIL | **Status**: Approved |
| `ITP-DEM-001` | Integration | `ARCH-DEM-HWE-001`, `REQ-DEM-ENV-001` | NvM hardware and EMC isolation | EMC/transient survive without safety island reset; NvM CRC valid | Board-level bench | **Status**: Approved |
| `ITP-DEM-002` | Integration | `REQ-DEM-SWE-001`, `REQ-DEM-IF-001` | SWC/BSW event interface | Event IDs bounded, debounce timing within envelope, status codes deterministic | Integration harness | **Status**: Approved |
| `ITP-DEM-003` | Integration | `ARCH-DEM-SWC-001`, `REQ-DEM-IF-003` | Storage and HSM tag integration | Freeze frame stored atomically with tag; power-cut retains last known good | Power-cut integration rig | **Status**: Approved |
| `ITP-DEM-004` | Integration | `REQ-DEM-FUN-003`, `REQ-DEM-IF-003` | FiM inhibition and healing | Confirmed DTC inhibits function; healed DTC restores inhibition | FiM/Dem integration bench | **Status**: Approved |
| `ITP-DEM-005` | Integration | `REQ-DEM-IF-002`, `REQ-DEM-DIAG-001` | DCM and VHM readout | `0x19` status/snapshot/extended data matches NvM; health summary consistent | UDS tester + VHM probe | **Status**: Approved |
| `ITP-DEM-006` | Integration | `REQ-DEM-SAFE-001`, `REQ-DEM-SEC-003` | Suspension restore and FFI | `0x85 01` restores storage; safety reporting unaffected by `0x85 02`; SEv on tamper | UDS tester + power fault bench | **Status**: Approved |
| `UTP-DEM-001` | Unit | `MOD-DEM-001` | Debounce and status-bit contracts | Counter/time debounce, 8-bit status transitions, eviction priority match spec | C unit harness | **Status**: Approved |
| `UTP-DEM-002` | Unit | `MOD-DEM-002` | Atomic commit and code guards | CRC check before commit, saturating counters, zero dynamic allocation, bounded loops | Static analysis + unit tests | **Status**: Approved |

---

## 5. SWC Partitioning Overview (SWE.2)

| SWC ID | Name | Primary runnable / trigger | Inputs | Outputs | Scheduling *(illustrative)* | ASIL / SEC |
|---|---|---|---|---|---|---|
| `SWC-DEM-EVENT` | Event Reception & Debounce | `EventReceive_Run` on SWC/BSW event report | Event ID, `PASSED`/`FAILED`/`PREPASSED`/`PREFAILED`, E2E status | Debounced verdict, rate-limit decision, SEv on storm | Event-driven, WCET <= 100 us | ASIL-B |
| `SWC-DEM-MATURITY` | DTC/DFC Maturity, Status Byte & Aging | `FaultMaturity_Run` on debounced verdict and operation cycle | Debounced verdict, DTC priority map, aging cycle counter | 8-bit DTC status, confirmation/pending/healing flags | Event-driven plus cycle end, WCET <= 200 us | ASIL-B |
| `SWC-DEM-STORAGE` | Freeze Frame, Extended Data & NvM Persistence | `SnapshotStore_Run` on DTC maturity or `0x19` read | Freeze-frame DID list, StbM time/sync, HSM tag service | Atomic dual-copy NvM record, integrity tag, readout response | Event-driven, store WCET <= 2 ms | ASIL-B / SEC |
| `SWC-DEM-FIM` | Fault-Inhibition & Recovery Coordination | `InhibitionUpdate_Run` on confirmed/healed DTC or `0x85` | DTC status, FiM inhibition mask, programming suspension flag | FiM inhibition requests, `0x85 01` restore confirmation | Event-driven, WCET <= 100 us | ASIL-B |

```mermaid
flowchart LR
  subgraph SRC["Event producers"]
    SWC["Application SWCs"]
    BSW["BSW E2E SecOC CanIf and StbM"]
  end
  subgraph SWCS["ECU-SY-DEM SWCs"]
    EVENT["SWC-DEM-EVENT"]
    MAT["SWC-DEM-MATURITY"]
    STOR["SWC-DEM-STORAGE"]
    FIM["SWC-DEM-FIM"]
  end
  subgraph BSWDEM["AUTOSAR foundation"]
    NVM["NvM dual copy blocks"]
    FIMMOD["FiM"]
    DCM["ECU-SY-DCM"]
  end
  subgraph PARTNERS["Partner vECUs"]
    HSM["ECU-SY-HSM integrity tag"]
    VHM["ECU-SY-VHM health feed"]
    SAFE["ECU-SY-SAFE read only mirror"]
    SEC["ECU-SY-SEC SEv"]
  end
  SWC --> EVENT
  BSW --> EVENT
  EVENT --> MAT
  MAT --> STOR
  MAT --> FIM
  STOR --> NVM
  STOR --> HSM
  FIM --> FIMMOD
  STOR --> DCM
  MAT --> VHM
  MAT -. "read only mirror" .-> SAFE
  EVENT --> SEC
```

---

## 6. Per-SWC Design

### 6.1 `SWC-DEM-EVENT` — Event Reception & Debounce

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Event inputs"]
    EV["Dem_SetEventStatus with PASSED FAILED"]
    E2E["E2E and SecOC status"]
    RATE["Event storm detector"]
  end
  subgraph MOD["SWC-DEM-EVENT internals"]
    BOUND["Event ID bounds and priority lookup"]
    DEB["Counter or time debounce"]
    SAT["Saturating arithmetic and eviction"]
    SEV["SEv emitter"]
  end
  subgraph OUT["Outputs"]
    VERDICT["Debounced FAILED or PASSED verdict"]
    DROP["Rate limit drop and SEv"]
  end
  EV --> BOUND
  E2E --> BOUND
  BOUND --> DEB
  DEB --> SAT
  SAT --> VERDICT
  SAT --> SEV
  RATE --> SEV
  RATE --> DROP
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Event status report"] --> ID["Event ID within configured table"]
  ID -->|"No"| FALL["Reject and report SY_DEM_EVENT_ID_INVALID"]
  ID -->|"Yes"| STORM["Event rate within calibrated budget"]
  STORM -->|"No"| DROP["Drop low priority event emit SEv keep safety relevant events"]
  STORM -->|"Yes"| DEB["Apply counter or time debounce with saturation"]
  DEB --> THR["Threshold reached for FAILED or PASSED"]
  THR -->|"No"| HOLD["Hold debounce state and return OK"]
  THR -->|"Yes"| FWD["Forward debounced verdict to SWC-DEM-MATURITY"]
  FALL --> SEV["Report to ECU-SY-SEC and Dem self fault"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant SWC as "Application or BSW SWC"
  participant EV as "SWC-DEM-EVENT"
  participant MAT as "SWC-DEM-MATURITY"
  participant SAFE as "ECU-SY-SAFE mirror"
  participant SEC as "ECU-SY-SEC"
  SWC->>EV: "Dem_SetEventStatus eventId FAILED"
  EV->>EV: "Validate ID and debounce counter saturation"
  EV-->>SWC: "Status OK or DEM_E_PARAM_INVALID"
  EV->>MAT: "Debounced FAILED verdict with priority"
  EV->>SEC: "SEv on event storm or invalid ID"
  MAT->>SAFE: "Safety relevant fault mirror with E2E CRC counter"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "No fault" as NOF
  state "Prepassed" as PRE
  state "Debouncing fail" as DBF
  state "Failed reported" as FAIL
  state "Debouncing pass" as DBP
  state "Rate limited" as LIM
  [*] --> NOF
  NOF --> DBF: "FAILED report and debounce threshold not reached"
  NOF --> PRE: "PREPASSED report"
  DBF --> NOF: "PASSED report resets debounce"
  DBF --> FAIL: "Debounce threshold reached"
  FAIL --> DBP: "PASSED report and healing debounce"
  DBP --> FAIL: "FAILED report before heal"
  DBP --> NOF: "Healing debounce threshold reached"
  PRE --> NOF: "Operation cycle completes without fault"
  FAIL --> LIM: "Event storm detected"
  LIM --> FAIL: "Rate budget refilled"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `EventReport_IF`, `E2EStatus_IF`, `RateBudget_IF`. Outputs: `DebouncedVerdict_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven, WCET <= 100 us *(illustrative)*; bounded loop over configured event table. |
| Calibration | Debounce threshold and time window per event, storm budget *(all illustrative; pending OEM calibration)*. |
| Failure modes | Invalid event ID, debounce counter overflow, event storm, stale E2E status, priority inversion. |
| DTC / UDS | Symbolic `SY_DEM_EVENT_ID_INVALID`, `SY_DEM_EVENT_STORM` *(illustrative)* via Dem self-event and UDS `0x19`; SEv to `ECU-SY-SEC`. |
| SWE.3 / SWE.4 guards | Static event table, saturating counters, default-deny ID lookup, E2E-checked mirror. |

**MISRA / CERT-oriented C debounce guard pattern (SWE.4).**

```c
/* SWE.4: saturating debounce with explicit state and invalid-ID fail closed */
#include <stdint.h>
#include <stdbool.h>

#define DEM_DEBOUNCE_MAX 127U

typedef struct {
    uint16_t event_id;
    uint8_t  counter;
    bool     active;
} Dem_DebounceType;

bool Dem_DebounceStep(Dem_DebounceType *db, bool failed, uint8_t threshold)
{
    if ((db == NULL) || (!db->active) || (threshold == 0U) ||
        (threshold > DEM_DEBOUNCE_MAX)) {
        return false; /* fail closed on invalid configuration */
    }
    if (failed) {
        if (db->counter < DEM_DEBOUNCE_MAX) {
            db->counter++;
        }
    } else if (db->counter > 0U) {
        db->counter--;
    } else {
        /* keep zero without underflow */
    }
    return (db->counter >= threshold);
}
```

### 6.2 `SWC-DEM-MATURITY` — DTC/DFC Maturity, Status Byte & Aging (refines `SWC-SY-DEMMAT`)

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Debounced inputs"]
    VERD["Debounced FAILED or PASSED"]
    CYCLE["Operation cycle and aging counter"]
    SUSP["0x85 DTC suspension flag"]
  end
  subgraph MOD["SWC-DEM-MATURITY internals"]
    STATUS["8 bit DTC status byte manager"]
    PRIO["DTC priority and capacity eviction"]
    AGE["Aging and healing evaluator"]
    MAP["Event to DTC DFC mapping"]
  end
  subgraph OUT["Outputs"]
    DTC["Matured DTC with status byte"]
    NOTIFY["Storage FiM and VHM notification"]
  end
  VERD --> MAP
  CYCLE --> AGE
  SUSP --> STATUS
  MAP --> STATUS
  STATUS --> PRIO
  AGE --> STATUS
  PRIO --> DTC
  STATUS --> NOTIFY
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Debounced verdict or cycle event"] --> SUSP["0x85 02 suspension active for this event"]
  SUSP -->|"Yes and non safety"| DEFER["Defer storage and retain safety relevant reporting"]
  SUSP -->|"No or safety"| MAT["Update status byte bits 0 to 7"]
  MAT --> CONF["Confirmed DTC or heal criterion met"]
  CONF -->|"Yes"| CAP["Capacity available or evict lowest priority aged DTC"]
  CAP -->|"No"| FALL["Preserve confirmed safety DTC and report SY_DEM_CAPACITY"]
  CAP -->|"Yes"| FIRE["Trigger snapshot FiM and VHM update"]
  DEFER --> CYCLE["Restore 0x85 01 on commit rollback or timeout"]
  FALL --> FIRE
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant EV as "SWC-DEM-EVENT"
  participant MAT as "SWC-DEM-MATURITY"
  participant STOR as "SWC-DEM-STORAGE"
  participant FIM as "SWC-DEM-FIM"
  participant VHM as "ECU-SY-VHM"
  EV->>MAT: "Debounced FAILED verdict with event ID"
  MAT->>MAT: "Set testFailed pendingDTC and confirmedDTC per policy"
  MAT->>STOR: "Request freeze frame for confirmed DTC"
  STOR-->>MAT: "Snapshot commit status"
  MAT->>FIM: "Confirmed DTC inhibit notification"
  MAT->>VHM: "Matured health snapshot"
  EV->>MAT: "Debounced PASSED verdict over healing cycles"
  MAT->>FIM: "Healed DTC release notification"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "No DTC" as NOD
  state "Pending" as PND
  state "Confirmed" as CNF
  state "Healing" as HEA
  state "Aged out" as AGD
  state "Suspended" as SUS
  [*] --> NOD
  NOD --> PND: "Debounced FAILED threshold reached"
  PND --> CNF: "Confirmed in subsequent operation cycle"
  PND --> NOD: "Healed before confirmation"
  CNF --> HEA: "Passing cycles meet healing criteria"
  HEA --> CNF: "FAILED before heal complete"
  HEA --> AGD: "Healing and aging criteria satisfied"
  CNF --> SUS: "0x85 02 non safety suspension"
  SUS --> CNF: "0x85 01 restored"
  AGD --> NOD: "Clear or aging complete"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DebouncedVerdict_IF`, `OperationCycle_IF`, `DtcConfig_IF`, `DtcSuspend_IF`. Outputs: `DtcStatusByte_IF`, `MaturityNotify_IF`. |
| Scheduling | Event-driven plus operation-cycle end, WCET <= 200 us *(illustrative)*. |
| Calibration | Debounce thresholds, confirmation cycles, aging cycles, priority order, DTC status-bit policy *(pending OEM diagnostics authority)*. |
| Failure modes | Status-bit inconsistency, capacity overflow, premature aging, 0x85 suspension of safety event, repeated clear/relearn. |
| DTC / UDS | Symbolic `SY_DEM_CAPACITY`, `SY_DEM_STATUS_CRC` *(illustrative)*; UDS `0x19 0x01`/`0x02`/`0x0A`, `0x14`. |
| SWE.3 / SWE.4 guards | Explicit status-bit transition table, priority-based eviction that never evicts confirmed safety DTCs, CRC-checked status record. |

### 6.3 `SWC-DEM-STORAGE` — Freeze Frame, Extended Data & NvM Persistence

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Storage inputs"]
    SNAP["Freeze frame DID list"]
    EXT["Extended data records"]
    TIME["StbM time and sync status"]
  end
  subgraph MOD["SWC-DEM-STORAGE internals"]
    PACK["Record packing and bounds check"]
    CRC["CRC-checked dual copy commit"]
    TAG["HSM integrity tag for security events"]
    READ["Authenticated readout builder"]
  end
  subgraph OUT["Outputs"]
    NVM["NvM blocks"]
    RESP["0x19 snapshot and extended data"]
    DEM["Dem self fault"]
  end
  SNAP --> PACK
  EXT --> PACK
  TIME --> PACK
  PACK --> TAG
  TAG --> CRC
  CRC --> NVM
  CRC --> DEM
  NVM --> READ
  READ --> RESP
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Freeze frame or extended data request"] --> BOUND["Record size within configured DID list"]
  BOUND -->|"No"| FALL["Reject and report SY_DEM_SNAPSHOT_SIZE"]
  BOUND -->|"Yes"| TAG["Security relevant event requires HSM integrity tag"]
  TAG -->|"Tag fail"| FALL
  TAG -->|"Pass or not required"| DUAL["Dual copy CRC checked NvM write"]
  DUAL -->|"Write fault"| LKGOOD["Roll back to last known good CRC valid block and report SY_DEM_NVM_FAULT"]
  DUAL -->|"Pass"| ACK["Acknowledge maturity and serve 0x19 readout"]
  LKGOOD --> ACK
  FALL --> DEM["Report to Dem self event"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant MAT as "SWC-DEM-MATURITY"
  participant STOR as "SWC-DEM-STORAGE"
  participant STBM as "StbM time"
  participant HSM as "ECU-SY-HSM"
  participant NVM as "NvM dual copy"
  participant DCM as "ECU-SY-DCM"
  MAT->>STOR: "Capture freeze frame for confirmed DTC"
  STOR->>STBM: "Read timestamp and sync status"
  STBM-->>STOR: "Timestamp and sync status"
  STOR->>HSM: "Request integrity tag for security relevant record"
  HSM-->>STOR: "Tag over handle or not required"
  STOR->>NVM: "Atomic dual copy CRC checked commit"
  NVM-->>STOR: "Commit status or fault"
  STOR-->>MAT: "Snapshot commit acknowledgement"
  DCM->>STOR: "0x19 0x04 snapshot request"
  STOR-->>DCM: "CRC verified freeze frame or NRC 0x31"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDL
  state "Packing" as PAC
  state "Tagging" as TAG
  state "Committing" as COM
  state "Verified stored" as VER
  state "Fallback" as FB
  [*] --> IDL
  IDL --> PAC: "Snapshot or readout request"
  PAC --> TAG: "Security relevant event"
  PAC --> COM: "Standard event"
  TAG --> COM: "Integrity tag valid"
  TAG --> FB: "Tag service fault"
  COM --> VER: "Dual copy CRC commit pass"
  COM --> FB: "Torn write or CRC mismatch"
  VER --> IDL: "Record served"
  FB --> IDL: "Last known good record retained and self fault reported"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `SnapshotReq_IF`, `ExtendedData_IF`, `StbM_Time`, `HsmTag_IF`. Outputs: `NvmWrite_IF`, `Readout_IF`, `DemSelfFault_IF`. |
| Scheduling | Event-driven, store WCET <= 2 ms *(illustrative)*; readout bounded by P2/P2* budgets. |
| Calibration | DTC slots *(200-500 illustrative)*, NvM allocation *(8-32 kB illustrative)*, freeze-frame DID list *(1-4 records illustrative)*. |
| Failure modes | Torn NvM write, CRC fault, tampered snapshot, oversized DID list, unsynchronised timestamp, HSM tag denial. |
| DTC / UDS | Symbolic `SY_DEM_NVM_FAULT`, `SY_DEM_SNAPSHOT_SIZE` *(illustrative)*; UDS `0x19 0x04`/`0x06`, NRC `0x31` on out-of-range record. |
| SWE.3 / SWE.4 guards | Dual-copy active/inactive block swap with CRC and sequence counter, static record buffer, bounds check before pack, integrity tag for security records. |

### 6.4 `SWC-DEM-FIM` — Fault-Inhibition & Recovery Coordination

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Inhibition inputs"]
    DTC["Confirmed or healed DTC status"]
    SUSP["0x85 02 programming suspension"]
    CFG["Inhibition mask"]
  end
  subgraph MOD["SWC-DEM-FIM internals"]
    MASK["DTC to function mask evaluator"]
    SAFEDEF["Safe degraded default selector"]
    RESTORE["Restore verifier"]
  end
  subgraph OUT["Outputs"]
    FIMREQ["FiM inhibition requests"]
    REST["0x85 01 restore confirmation"]
    DEM["Dem self fault"]
  end
  DTC --> MASK
  SUSP --> MASK
  CFG --> MASK
  MASK --> SAFEDEF
  SAFEDEF --> FIMREQ
  MASK --> RESTORE
  RESTORE --> REST
  RESTORE --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["DTC status or 0x85 event"] --> SUS["Programming suspension active"]
  SUS -->|"Yes"| HOLD["Suspend non safety inhibition changes safety default retained"]
  SUS -->|"No"| CONF["DTC confirmed and mask maps to function"]
  CONF -->|"No"| REL["Release inhibition when healed"]
  CONF -->|"Yes"| SAFE["Apply safe degraded function default via FiM"]
  REL --> VER["Verify 0x85 01 restore if previously suspended"]
  SAFE --> VER
  VER -->|"Fail"| FALL["Keep safe degraded state and report SY_DEM_FIM_RESTORE"]
  VER -->|"Pass"| ACK["Acknowledge inhibition state to Dem and VHM"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant MAT as "SWC-DEM-MATURITY"
  participant FIM as "SWC-DEM-FIM"
  participant FIMMOD as "AUTOSAR FiM"
  participant APP as "Affected application SWC"
  participant DCM as "ECU-SY-DCM"
  MAT->>FIM: "Confirmed DTC status"
  FIM->>FIMMOD: "FiM_DemTriggerOnEventStatus and inhibit request"
  FIMMOD-->>APP: "Function inhibited safe degraded default"
  DCM->>FIM: "0x85 02 suspend during programming"
  FIM->>FIM: "Hold non safety inhibition changes"
  DCM->>FIM: "0x85 01 restore"
  FIM->>FIMMOD: "Restore verified inhibition state"
  FIMMOD-->>DCM: "Restore confirmation"
  MAT->>FIM: "Healed DTC status"
  FIM->>FIMMOD: "Release inhibition"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Normal" as NRM
  state "Inhibited degraded" as INH
  state "Suspended" as SUS
  state "Restore fault" as RSTF
  [*] --> NRM
  NRM --> INH: "Confirmed DTC with inhibition mask"
  INH --> NRM: "DTC healed and verification passes"
  NRM --> SUS: "0x85 02 programming suspension"
  INH --> SUS: "0x85 02 programming suspension"
  SUS --> INH: "0x85 01 restored with confirmed DTC still present"
  SUS --> NRM: "0x85 01 restored with no confirmed DTC"
  SUS --> RSTF: "Restore verification fails"
  RSTF --> INH: "Safe degraded state retained"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DtcStatus_IF`, `DtcSuspend_IF`, `InhibitMask_IF`. Outputs: `FiMRequest_IF`, `RestoreConfirm_IF`, `DemSelfFault_IF`. |
| Scheduling | Event-driven, WCET <= 100 us *(illustrative)*; no blocking of BSW event reception. |
| Calibration | DTC-to-function inhibition masks and safe degraded defaults *(pending OEM HARA and function safety concept)*. |
| Failure modes | Stale inhibition after heal, unintended release during programming, FiM notification loss, mask configuration CRC fault. |
| DTC / UDS | Symbolic `SY_DEM_FIM_RESTORE`, `SY_DEM_MASK_CRC` *(illustrative)*; UDS `0x85 01`/`0x85 02`, `0x19`. |
| SWE.3 / SWE.4 guards | Dual-inverted inhibit-enable flags, CRC-checked mask table, explicit safe default on unknown DTC. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| NvM torn write or CRC fault | Dual-copy CRC and sequence counter | Last known good DTC block restored; safety mirror unaffected | ASIL-B / one power cycle | `SY_DEM_NVM_FAULT` *(illustrative)*, `0x19` | `REQ-DEM-ENV-003` |
| Event storm or invalid event ID | Rate budget and table bounds | Drop low-priority events, preserve confirmed safety DTCs, emit SEv | ASIL-B · <= 20 ms | `SY_DEM_EVENT_STORM` *(illustrative)*, `0x19` | `REQ-DEM-PERF-003` |
| Unauthorised `0x14` clear or log tampering | `0x29`/`0x27` gate and integrity tag | NRC `0x33`/`0x34`; SEv to `ECU-SY-SOC`; record retained | SEC · P2 | `SY_DEM_TAMPER` *(illustrative)*, `0x19` | `REQ-DEM-SEC-002` |
| FiM inhibition release fault | Restore verification and mask CRC | Retain safe degraded default; report self fault | ASIL-B(D) · <= 20 ms | `SY_DEM_FIM_RESTORE` *(illustrative)*, `0x19` | `REQ-DEM-SAFE-002` |
| `0x85 02` suspension of safety event | Event classification bit | Safety-relevant reporting remains active; non-safety storage deferred and restored with `0x85 01` | ASIL-B · P2 | `SY_DEM_SUSP_CONFLICT` *(illustrative)*, `0x19` | `REQ-DEM-DIAG-003` |
| Capacity exhaustion | Priority eviction guard | Never evict confirmed safety DTC; report capacity fault | ASIL-B · P2 | `SY_DEM_CAPACITY` *(illustrative)*, `0x19` | `REQ-DEM-PERF-003` |

**Cross-ECU contract:** `ECU-SY-DEM` serves `ECU-SY-DCM` UDS `0x19`/`0x14`, notifies AUTOSAR FiM, feeds matured snapshots to `ECU-SY-VHM`, obtains integrity tags from `ECU-SY-HSM`, mirrors safety-relevant events read-only to `ECU-SY-SAFE`/`ECU-SY-EDR`, and emits SEvs to `ECU-SY-SEC`. `0x29` Authentication is preferred over `0x27` SecurityAccess under ISO 14229-1:2026; base DoIP is not authentication.

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| DTC capacity and NvM allocation *(illustrative)* | 200 slots / 8 kB | 500 slots / 32 kB | 350 slots / 16 kB | Pending OEM diagnostics authority |
| Freeze-frame and extended-data DID list | Pending DID map | Pending DID map | Pending DID map + fleet health | Open |
| Debounce and aging cycles | Pending per-event calibration | Pending per-event calibration | Pending per-event calibration | Open |
| HSM integrity-tag scope for security events | Security-relevant subset | All security and OTA events | All security and fleet-export events | Pending CSMS policy |
| FiM inhibition mask and safe defaults | Pending HARA | Pending HARA | Pending HARA | Open |
| DFC/DTC numeric allocation | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **AUTOSAR Dem/FiM reality:** AUTOSAR CP Dem R25-11 provides debouncing, event-to-DTC mapping, DTC priority, aging, post-build configuration, 64-bit `DiagnosticDataElements`, freeze-frame / extended data records and NvM persistence; DCM dispatches UDS services and queries Dem, while FiM inhibits functions on confirmed faults (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf`, accessed 2026-12-26). Direct `FiM_DemTriggerOnEventStatus` interaction is specified in the Dem SWS.
- **Standards boundary:** ISO 14229-1:2026 Edition 4 (published 2026-06-05) governs UDS `0x19` DTC status byte semantics, `0x14` clear and `0x85` ControlDTCSetting; `0x29` Authentication is retained alongside `0x27` SecurityAccess (`https://www.iso.org/standard/87962.html`, `https://simmasoftware.com/uds-security-access-authentication`, accessed 2026-12-26).
- **Regulatory threat mapping:** UN R155 [2025/5] Annex 5 threats 20.5 (unauthorised changes to system diagnostic data) and 21.1 (unauthorised deletion/manipulation of system event logs) make tamper-evident event storage and authenticated clear regulatory controls; ITU-T X.1380 (03/2023) gives cloud-EDR security guidelines (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, `https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en`, accessed 2026-12-26).
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-DEM` as `DERIVED` with `SHARED` placement — Dem is a distributed AUTOSAR BSW module, not a discrete physical ECU. AP uses DFC-equivalent diagnostic event concepts rather than CP DTC structures; the two are bridged through UDS at the tester boundary. No automotive standard mandates "tamper-proof write-once flash" specifically for Dem; CRC/HSM integrity tags are an implementation choice.
- **Unresolved gaps:** numeric DTC/DID/RID allocation, precise freeze-frame content, `0x85` suspension policy during programming, NvM endurance/capacity, HARA/DFA evidence for `ASIL-B(D)` decomposition, and `0x19` readout policy remain open. All numeric figures not directly attributed above are *(illustrative)* or *(assumption)*.

## References

1. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager (debounce, DTC priority, aging, 64-bit DiagnosticDataElements, freeze frame, NvM, FiM interaction) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R25-11 — Specification of Function Inhibition Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf> — accessed 2026-12-26.
3. AUTOSAR CP R25-11 — Specification of Diagnostic Communication Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
4. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer, Edition 4 (`0x14`, `0x19`, `0x27`, `0x29`, `0x85`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
5. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`) — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
6. UN Regulation No. 155 [2025/5] — consolidated CSMS and vehicle cybersecurity regulation, Annex 5 threats 20.5 and 21.1 — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
8. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis Clause 7 — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
9. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF) — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
10. ITU-T X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments — <https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
11. AUTOSAR CP R24-11 — Specification of Diagnostic over IP — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
12. UDS timing fundamentals (P2, P2*, S3 defaults) — <https://udssimulator.com/docs/learn/fundamentals> — accessed 2026-12-26.

