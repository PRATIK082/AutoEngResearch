# ECU-SY-DEM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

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
