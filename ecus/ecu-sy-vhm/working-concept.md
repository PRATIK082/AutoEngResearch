# ECU-SY-VHM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-VHM` is the canonical **Vehicle Health Monitoring ECU** on `HPC-CENTRAL`. It aggregates matured DTC/DFC snapshots from distributed `ECU-SY-DEM` instances, pre-fault and latch digests from `ECU-SY-EDR`, thermal/12 V/state-of-charge degradation signals, mileage and operating-cycle counters, and RXSWIN/software-configuration status from `ECU-SY-PKI` and `ECU-SY-UCM`. It computes a bounded degradation index and per-subsystem health verdicts, exposes them via SOME/IP and DDS to vehicle applications and via certificate-pinned cloud TLS (through `ECU-SY-SOC`) to workshop, fleet and CSMS/SUMS backends, and supplies an authoritative health precondition verdict to `ECU-SY-OTA` (AUTOSAR V-UCM campaign gating). Under UN R156 01 series (in force 2026-06-04), it also maintains the vehicle-side RXSWIN health summary used to verify that every UN Regulation X type-approval software configuration carries a dedicated RXSWIN.

**Central design invariant (freedom from interference):** `ECU-SY-VHM` is a **QM / ASIL-B monitoring and reporting function with no actuator output and no write access to safety-plane state**. A VHM reset, health-report corruption or cloud-link loss must not alter `ECU-SY-SAFE` safe-state inhibit, `ECU-SY-EDR` forensic latch, or OTA rollback authority; on HPC heartbeat loss, ZCU instances retain local health caches and `ECU-SY-OTA` defers campaign activation. Conversely, diagnostic and security events consumed by VHM are integrity-checked (CRC and HSM-backed tag where applicable) so tampered health reports cannot mask UN R155 [2025/5] Annex 5 threat 21.1 log manipulation. This implements `REQ-SY-SAFE-004`, ISO 26262-9:2018 Clause 7 dependent failure analysis and ISO 21448:2022 SOTIF where latent degradation affects intended function without a single fault.

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-VHM` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` / `ECU-SY-EDR` own hard-wired safe state and forensic latch | Read-only EDR latch digest and safety status; never asserts safe-state output |
| `G2` | Zone-local edge | **Not primary host**; ZCUs cache local thermal/12 V health when HPC is unavailable | Ingest ZCU health cache snapshots over authenticated SOME/IP; no direct I/O control |
| `G3` | Central HPC | **Primary host** (`HPC-CENTRAL`) for cross-zone fusion, degradation index and OTA health verdict | Publish SOME/IP/DDS health summary; provide health precondition to `ECU-SY-OTA` |
| `G4` | Shared trust / safety link | **Paired gate** with `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-PKI`, `ECU-SY-HSM` | Integrity-checked snapshots, HSM-signed health report, RXSWIN register status |
| `G5` | External / cloud interface | **Indirect only** via `ECU-SY-SOC` certificate-pinned mTLS | Store-and-forward health report to workshop/fleet/CSMS backend; never accept direct backend actuator commands |

```mermaid
flowchart LR
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE"]
    EDR["ECU-SY-EDR"]
  end
  subgraph G2["G2 zone local caches"]
    ZDEM["ZCU Dem and thermal 12 V"]
    ZCACHE["ZCU local health cache"]
  end
  subgraph G3["G3 central HPC primary host"]
    ING["SWC-VHM-INGEST"]
    DEG["SWC-VHM-DEGRADE"]
    REP["SWC-VHM-REPORT"]
    FLT["SWC-VHM-FLEET"]
  end
  subgraph G4["G4 shared trust and health sources"]
    DEM["ECU-SY-DEM"]
    PKI["ECU-SY-PKI"]
    HSM["ECU-SY-HSM"]
    OTA["ECU-SY-OTA and V-UCM"]
  end
  subgraph G5["G5 external cloud boundary"]
    SOC["ECU-SY-SOC"]
    BACK["CSMS SUMS and fleet backend"]
  end
  ZDEM --> ZCACHE
  ZCACHE --> ING
  DEM --> ING
  EDR -. "read only latch digest" .-> ING
  SAFE -. "read only status" .-> ING
  PKI --> ING
  ING --> DEG
  DEG --> REP
  DEG --> FLT
  REP --> OTA
  FLT --> OTA
  REP --> HSM
  REP --> SOC
  SOC --> BACK
  DEG -. "health verdict only" .-> OTA
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `HPC-CENTRAL` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), `ECU-SY-VHM` row (`USER-58`) |
| SoC class | HPC partition *(illustrative; exact HPC silicon per `hpc-central.md`)* | Catalogue SoC class column |
| Stack | SOME/IP, DDS, cloud TLS 1.3 via `ECU-SY-SOC`, AUTOSAR AP service-oriented health publication, Dem/EDR/PKI internal clients, HSM signing handle | `REQ-SY-IF-002`, D8 domain Section 3.7 |
| Active power | 1.0-2.5 W *(illustrative)* | Allocation budget pending HPC partition measurement |
| Sleep / quiescent | <= 0.1 W equivalent; retained diagnostic wake on configured events *(illustrative)* | `REQ-SY-ENV-002` analogue |
| Ambient / junction | -40 to +85 C ambient, <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| CPU / memory | <= 4 percent of one A-core equivalent; 16 MiB RAM and 4 MiB NVM health history ring *(illustrative)* | Trend buffer sizing pending fleet reporting policy |
| Publication cadence | *(illustrative: 1 s in-vehicle health summary, 60 s NVM health checkpoint, on-change alert publication)* | Pending OEM fleet schema and measurement |
| Safety / security classification | QM / ASIL-B for health-verdict provision to OTA; SEC for report integrity and mTLS upload *(assumption pending OEM HARA/TARA)* | `REQ-SY-SAFE-004`, `REQ-SY-SEC-004` |

### 1.3 Variant Applicability

| Variant | VHM deployment | Health report scope | OTA health gate | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | Included on `HPC-CENTRAL` | Basic DTC/thermal/12 V summary and RXSWIN status | Required before campaign activation | D8 Section 8 ledger |
| `VAR-PSUV-001` | Included, predictive maintenance profile | Full degradation trends, EDR latch digest, fleet analytics | Full precondition and boot-confirmation health feed | `REQ-SY-FUN-003`, `ATP-SY-004` |
| `VAR-CVAN-001` | Included, uptime and service scheduling profile | Uptime/degradation and RXSWIN compliance emphasis for registered 01-series vehicles | RXSWIN health gate plus fleet defer policy | UN R156 01 series `7.1.1.3`/`7.1.4`, `REQ-SY-CFG-001` |

```mermaid
flowchart TD
  IN["Dem EDR thermal 12 V mileage and RXSWIN inputs"] --> E2E["CRC E2E and integrity tag check"]
  E2E -->|"Invalid"| QUAR["Exclude source emit SY_VHM_SOURCE_CRC and degrade verdict"]
  E2E -->|"Valid"| NORM["Normalize to per subsystem health vector"]
  NORM --> IDX["Bounded degradation index with saturation"]
  IDX --> THR["Threshold vs OTA and maintenance bands"]
  THR -->|"Nominal"| OK["Publish nominal health verdict"]
  THR -->|"Degraded"| LIM["Publish degraded verdict and defer non safety OTA"]
  THR -->|"Critical or input loss"| FALL["Fail safe verdict defer campaign request service"]
  QUAR --> LIM
  OK --> SIGN["HSM sign health report and publish"]
  LIM --> SIGN
  FALL --> SIGN
```

---
