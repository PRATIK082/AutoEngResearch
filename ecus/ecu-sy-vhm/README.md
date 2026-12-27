# ECU-SY-VHM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

# ECU-SY-VHM Deep Dossier — Vehicle Health Monitoring ECU

**Canonical ID:** `ECU-SY-VHM` · **Canonical name:** Vehicle Health Monitoring ECU · **Domain:** `D8` Safety, Cybersecurity, OTA, Diagnostics & Health · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Levels:** `DOM` / `SYS.1` / `HAZ` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Provenance:** `USER-58` (canonical 153-ID catalogue; realised as a virtualised health-aggregation function on `HPC-CENTRAL`, with ZCU-local cache fallback)  
**Baseline:** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [`01d` README](../README.md) · [Canonical 153-ID catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 domain V-Model specification](../domains/08-safety-cyber-ota-diagnostics.md) · [D8 web-evidence reality cross-check](../web-evidence/08-safety-cyber-ota-diagnostics.md)  
**Toolchain contract:** Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gates and `Implements`-directive guard. Local-only tooling is referenced in plain code, never linked.  
**Diagram standard:** Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels and no `<br/>`.

---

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

## 2. Use Cases

| Use-case ID | Name | Actor / trigger | Participants | Observable outcome | Trace |
|---|---|---|---|---|---|
| `UC-VHM-001` | Cross-zone health aggregation | 1 s cyclic or on-change Dem/EDR event | `SWC-VHM-INGEST`, `ECU-SY-DEM`, `ECU-SY-EDR`, ZCU caches | Integrity-checked health vector with StbM sync status assembled; corrupted source quarantined | `UC-SY-012`, `REQ-SY-FUN-004` |
| `UC-VHM-002` | Degradation index and OTA health gate | `ECU-SY-OTA` campaign precondition query | `SWC-VHM-DEGRADE`, `SWC-VHM-FLEET`, `ECU-SY-OTA` | Bounded index and per-subsystem verdict returned; degraded thermal/12 V defers campaign | `UC-SY-004`, `ATP-SY-004` |
| `UC-VHM-003` | Workshop health report readout | Authenticated tester via `ECU-SY-DCM` or SOME/IP service | `SWC-VHM-REPORT`, `ECU-SY-DCM`, `ECU-SY-HSM` | Signed health report with degradation index and RXSWIN status; denied without `0x29` | `UC-SY-007`, `REQ-SY-DIAG-001` |
| `UC-VHM-004` | Cloud fleet health upload | 60 s checkpoint or alert via `ECU-SY-SOC` | `SWC-VHM-REPORT`, `ECU-SY-SOC`, `ECU-SY-PKI` | Certificate-pinned mTLS store-and-forward upload with timestamp sync status | `UC-SY-011`, `REQ-SY-SEC-004` |
| `UC-VHM-005` | RXSWIN health compliance summary | UN R156 01-series fleet or regulatory query | `SWC-VHM-FLEET`, `ECU-SY-PKI`, `ECU-SY-UCM` | Dedicated RXSWIN per UN Regulation X approval reported with manipulation-protection status | `REQ-SY-CFG-002`, UN R156 01 series `7.1.1.3` |
| `UC-VHM-006` | HPC heartbeat loss and ZCU cache fallback | VHM/HPC restart or loss of central health service | `SWC-VHM-INGEST`, ZCU caches, `ECU-SY-OTA` | Local ZCU health retained; VHM reports stale-cache status; OTA defers activation | `REQ-SY-SAFE-004`, `ATP-VHM-003` |

---

## 3. Mandatory Requirement Catalogue (8 Types, 25 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-FUN-001` | `ECU-SY-VHM` shall ingest integrity-checked Dem DTC/DFC snapshots, EDR latch digests, thermal/12 V/mileage signals and ZCU local caches into a synchronised per-subsystem health vector. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-FUN-004` | QM / ASIL-B · P1 | `ATP-VHM-001`, `ITP-VHM-002` | `UC-VHM-001` |
| `REQ-VHM-FUN-002` | `SWC-VHM-DEGRADE` shall compute a bounded degradation index and per-subsystem verdicts, and provide a health precondition verdict to `ECU-SY-OTA` before campaign activation. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-FUN-003` | ASIL-B · P1 | `ATP-SY-004`, `ITP-VHM-003` | `UC-VHM-002` |
| `REQ-VHM-FUN-003` | `SWC-VHM-REPORT` shall expose signed health reports over SOME/IP and DDS and via `ECU-SY-DCM` DID readout, including software/RXSWIN status and timestamp sync status. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-IF-002` | QM / ASIL-B / SEC · P1 | `ATP-VHM-002`, `ITP-VHM-004` | `UC-VHM-003` |
| `REQ-VHM-FUN-004` | `SWC-VHM-FLEET` shall maintain RXSWIN health compliance summary per UN R156 01 series and trend data for predictive maintenance and service scheduling. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-CFG-002` | QM / SEC · P2 | `ATP-VHM-004`, `ITP-VHM-005` | `UC-VHM-005` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-PERF-001` | Health vector aggregation and degradation index computation shall complete within *(illustrative: <= 20 ms per 1 s cycle)* with bounded input fan-in and no blocking of safety heartbeat supervision. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-PERF-004` | ASIL-B context · P1 | `ITP-VHM-002`, HPC load bench | `UC-VHM-001` |
| `REQ-VHM-PERF-002` | OTA health precondition verdict shall be returned within *(illustrative: <= 100 ms)* over SOME/IP so V-UCM campaign scheduling is not stalled. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-FUN-003` | ASIL-B · P1 | `ATP-SY-004`, SOA integration bench | `UC-VHM-002` |
| `REQ-VHM-PERF-003` | Health report publication and cloud upload queue shall be non-blocking with *(illustrative: <= 50 us)* enqueue and *(illustrative: 4 MiB)* store-and-forward ring capacity. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-SEC-004` | SEC · P2 | `ITP-VHM-004`, SIEM/fleet emulator | `UC-VHM-004` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-SAFE-001` | Freedom from interference: `ECU-SY-VHM` shall never assert an actuator output, write safety-plane state or starve `ECU-SY-SAFE` heartbeat supervision; on VHM fault, OTA campaign shall defer and ZCU caches retain local health. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-SAFE-004` | ASIL-B(D) FFI context · P1 | `STP-VHM-002`, `ITP-VHM-006` | `UC-VHM-006` |
| `REQ-VHM-SAFE-002` | Health verdicts supplied to `ECU-SY-OTA` shall fail safe: on missing/stale source data or CRC fault the verdict shall be "defer campaign" rather than "healthy", and never remove the ability to perform a safe stop. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-SAFE-003` | ASIL-B(D) · P1 | `ATP-VHM-003`, `UTP-VHM-001` | `UC-VHM-002`, `UC-VHM-006` |
| `REQ-VHM-SAFE-003` | Dependent failure analysis shall cover shared power, clock, HPC partition and SOME/IP fabric between `ECU-SY-VHM` and `ECU-SY-SAFE`; ISO 21448:2022 SOTIF analysis shall address latent thermal/12 V degradation affecting intended function without a single fault *(assumption pending OEM HARA/SOTIF)*. | `HAZ` / `ECU-SY-VHM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-VHM-002`, SOTIF/DFA review | `UC-VHM-002` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-SEC-001` | Health reports shall be integrity-protected with CRC and HSM-backed signature before SOME/IP/DDS publication or cloud upload, and shall carry StbM timestamp plus sync status for UN R155 [2025/5] forensic continuity. | `SYS.1` / `ECU-SY-VHM` · `REQ-SY-SEC-004` | SEC · P1 | `ATP-VHM-002`, HSM verifier | `UC-VHM-003`, `UC-VHM-004` |
| `REQ-VHM-SEC-002` | Cloud health upload shall use certificate-pinned mTLS with store-and-forward buffering via `ECU-SY-SOC`; revoked or expired certificates shall block upload and emit a security event. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-SEC-003` | SEC · P1 | `ATP-SY-011`, mTLS emulator | `UC-VHM-004` |
| `REQ-VHM-SEC-003` | RXSWIN and software-configuration summary shall be manipulation-protected and sourced from `ECU-SY-PKI`; an inconsistent RXSWIN register shall be reported to `ECU-SY-SEC` and block update-readiness assertions. | `SYS.1` / `ECU-SY-VHM` · `REQ-SY-SEC-004` | SEC · P1 | `ATP-VHM-004`, PKI test authority | `UC-VHM-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-DIAG-001` | `ECU-SY-VHM` shall expose symbolic DFC/DTC placeholders *(illustrative: `SY_VHM_SOURCE_CRC`, `SY_VHM_INDEX_SAT`, `SY_VHM_CACHE_STALE`, `SY_VHM_RXSWIN_MISMATCH`)* with freeze-frame of source ID, degradation index and sync status through `ECU-SY-DEM`. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-DIAG-004` | QM / ASIL-B · P1 | `ITP-VHM-005`, Dem maturity test | `UC-VHM-001`, `UC-VHM-005` |
| `REQ-VHM-DIAG-002` | Health report and RXSWIN DID readout shall be accessible only through `ECU-SY-DCM` in a secured session with `0x29` Authentication preferred over `0x27`; denial returns NRC `0x33` or `0x34` without disclosing fleet topology. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-VHM-003` |
| `REQ-VHM-DIAG-003` | VHM diagnostic readout shall report source-freshness and StbM sync status explicitly; unsynchronised timestamps shall be flagged in the report rather than silently accepted. | `SWE.1` / `ECU-SY-VHM` · `REQ-SY-DIAG-004` | ASIL-B / SEC · P2 | `ITP-VHM-004`, time-fault bench | `UC-VHM-001`, `UC-VHM-004` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-CFG-001` | Source list, degradation weights, OTA health-gate thresholds and report cadence shall be selected per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` and bound to VIN/type-approval identity. | `DOM` / `ECU-SY-VHM` · `REQ-SY-CFG-001` | QM / ASIL-B · P1 | `ATP-SY-012`, variant matrix | `UC-VHM-001`..`006` |
| `REQ-VHM-CFG-002` | RXSWIN-to-UN-Regulation-X approval register and manipulation-protection status shall be maintained per UN R156 01 series `7.1.1.3`, with `7.1.4` update precondition reflected in the OTA health verdict. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-CFG-002` | SEC · P1 | `ATP-VHM-004`, register audit | `UC-VHM-005` |
| `REQ-VHM-CFG-003` | Calibration constants and health history ring shall be CRC-protected with last-known-good fallback; a CRC fault shall produce a defer-campaign verdict and `SY_VHM_SOURCE_CRC`. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-CFG-004` | ASIL-B · P1 | `ITP-SY-006`, NVM corruption test | `UC-VHM-002` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-IF-001` | `SWC-VHM-INGEST` shall consume Dem/EDR snapshots, ZCU local caches, thermal/12 V/mileage signals and RXSWIN status over authenticated internal SOME/IP/DDS channels with CRC, counter and DataID protection. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-IF-001` | QM / ASIL-B · P1 | `ITP-VHM-002`, bus fault injector | `UC-VHM-001` |
| `REQ-VHM-IF-002` | `ECU-SY-VHM` shall publish health summaries over SOME/IP and DDS, provide the OTA precondition verdict to `ECU-SY-OTA`, and hand off cloud health reports to `ECU-SY-SOC` for TLS 1.3 mTLS upload. | `SYS.2` / `ECU-SY-VHM` · `REQ-SY-IF-002` | QM / ASIL-B / SEC · P1 | `ITP-VHM-003`, `ITP-VHM-004` | `UC-VHM-002`, `UC-VHM-004` |
| `REQ-VHM-IF-003` | `SWC-VHM-REPORT` shall request HSM signing handles and StbM time/sync status without exporting private keys, and expose a read-only health DID through `ECU-SY-DCM`. | `SWE.2` / `ECU-SY-VHM` · `REQ-SY-IF-004` | SEC · P1 | `ITP-SY-003`, `ITP-VHM-004` | `UC-VHM-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-VHM-ENV-001` | VHM hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `ECU-SY-VHM` · `REQ-SY-ENV-001` | ASIL-B(D) FFI · P1 | `ITP-VHM-001`, EMC bench | `UC-VHM-006` |
| `REQ-VHM-ENV-002` | Active and sleep power shall remain within *(illustrative: 1.0-2.5 W active, <= 0.1 W sleep equivalent)*; thermal throttling shall not disable health verdict provision to `ECU-SY-OTA`. | `HWE` / `ECU-SY-VHM` · `REQ-SY-ENV-003` | QM / ASIL-B · P2 | Thermal bench | `UC-VHM-002` |
| `REQ-VHM-ENV-003` | Health history ring, degradation calibration and RXSWIN summary shall survive power-loss during write through CRC-checked atomic updates and last-known-good fallback. | `HWE` / `ECU-SY-VHM` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-SY-006`, power-cut rig | `UC-VHM-005` |

---

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-VHM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-VHM-DOM-001"] --> S1["SYS.1 SYS1-VHM-001"]
  S1 --> HAZ["HAZ HAZ-VHM-001"]
  HAZ --> S2["SYS.2 SYS2-VHM-001"]
  S2 --> HWE["HWE ARCH-VHM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-VHM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-VHM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-VHM-001"]
  SW3 --> SW4["SWE.4 MOD-VHM-002"]
  DOM -. "paired" .-> ATP["ATP-VHM-001"]
  S1 -. "paired" .-> STP["STP-VHM-001"]
  HAZ -. "paired" .-> STP2["STP-VHM-002"]
  S2 -. "paired" .-> STP3["STP-VHM-003"]
  HWE -. "paired" .-> ITP["ITP-VHM-001"]
  SW1 -. "paired" .-> ITP2["ITP-VHM-002"]
  SW2 -. "paired" .-> ITP3["ITP-VHM-003"]
  SW3 -. "paired" .-> UTP["UTP-VHM-001"]
  SW4 -. "paired" .-> UTP2["UTP-VHM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-VHM-DOM-001` | `ATP-VHM-001` | Vehicle health scope: `USER-58` workshop/fleet diagnostics, UN R155 [2025/5] forensic continuity, UN R156 01-series RXSWIN health and ISO 24089:2023 update readiness across variants. | QM / ASIL-B / SEC | `REQ-SY-DOM-001`, `UC-VHM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-VHM-001` | `STP-VHM-001` | Health and compliance goal: provide accurate, integrity-protected vehicle health and RXSWIN status for service, fleet and OTA gating without impairing safe stop. | QM / ASIL-B / SEC | `SYS-SY-001`, `REQ-SY-FUN-003`, `REQ-SY-SEC-004` | **Status**: Approved · `Implements: REQ-VHM-DOM-001` |
| `HAZ` | `HAZ-VHM-001` | `STP-VHM-002` | Joint HARA/TARA/SOTIF: stale health masking, tampered fleet report, RXSWIN mismatch, HPC loss, latent thermal/12 V degradation; ASIL-B(D) FFI prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-VHM-001` |
| `SYS.2` | `SYS2-VHM-001` | `STP-VHM-003` | Allocation of ingest, degradation, report and fleet/RXSWIN functions to `ECU-SY-VHM` on `HPC-CENTRAL`, with G3/G4/G5 gates and ZCU cache fallback. | QM / ASIL-B / SEC | `SYS-SY-002`, `REQ-SY-IF-002` | **Status**: Approved · `Implements: SYS1-VHM-001`, `HAZ-VHM-001` |
| `HWE` | `ARCH-VHM-HWE-001` | `ITP-VHM-001` | HPC partition resources, HSM signing handle access, StbM/gPTP time base, CRC-checked NVM health ring and supply/clock separation from safety island. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-VHM-001` |
| `SWE.1` | `REQ-VHM-SWE-001` | `ITP-VHM-002` | Software requirements and SSR: integrity-checked ingest, bounded degradation index, fail-safe verdict, signed report, RXSWIN summary and store-and-forward handoff. | QM / ASIL-B / SEC | `REQ-VHM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-VHM-001` |
| `SWE.2` | `ARCH-VHM-SWC-001` | `ITP-VHM-003` | SWC partitioning `SWC-VHM-INGEST`, `SWC-VHM-DEGRADE` (refines `SWC-SY-VHMAGG`), `SWC-VHM-REPORT`, `SWC-VHM-FLEET` over SOME/IP/DDS, HSM, PKI and OTA ports. | QM / ASIL-B / SEC | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-VHM-SWE-001` |
| `SWE.3` | `MOD-VHM-001` | `UTP-VHM-001` | Module design: source-freshness table, saturating degradation index, validation bands, RXSWIN register checker and signed report layout. | QM / ASIL-B / SEC | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-VHM-SWC-001` |
| `SWE.4` | `MOD-VHM-002` | `UTP-VHM-002` | Code-level design: static health vector, bounded fan-in loops, saturating arithmetic, explicit sync-status emission and MISRA C:2025 / CERT C guards. | QM / ASIL-B / SEC | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-VHM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-VHM-001` | Acceptance | `REQ-VHM-DOM-001`, `REQ-VHM-FUN-001` | Multi-source health aggregation | Dem/EDR/thermal/12 V/RXSWIN sources fused with sync status; corrupted sources quarantined | Vehicle HIL with injected source faults | **Status**: Approved |
| `ATP-VHM-002` | Acceptance | `REQ-VHM-FUN-003`, `REQ-VHM-SEC-001` | Signed health report and secured DID | HSM signature valid; unauthenticated DID read denied `0x33`/`0x34`; sync status present | UDS tester + HSM verifier | **Status**: Approved |
| `ATP-VHM-003` | Acceptance | `REQ-VHM-SAFE-001`, `REQ-VHM-SAFE-002` | Fail-safe verdict and HPC loss | Missing/stale sources or VHM fault produce defer-campaign verdict; safety heartbeat unchanged; ZCU cache retained | HPC reset + bus fault injection | **Status**: Approved |
| `ATP-VHM-004` | Acceptance | `REQ-VHM-FUN-004`, `REQ-VHM-SEC-003` | RXSWIN compliance summary | Dedicated RXSWIN per approval reported; tampered register detected and SEv emitted | PKI test authority + register audit | **Status**: Approved |
| `STP-VHM-001` | System | `SYS1-VHM-001` | Health and compliance goal coverage | Every TARA high-risk report and RXSWIN path has integrity/authorisation control | Traceability + penetration test | **Status**: Approved |
| `STP-VHM-002` | System | `HAZ-VHM-001`, `REQ-VHM-SAFE-003` | FFI, DFA and SOTIF closure | Safety plane unaffected by VHM fault; shared power/clock/bus DFA closed; latent degradation flagged | Integrated power/bus fault bench | **Status**: Approved |
| `STP-VHM-003` | System | `SYS2-VHM-001` | Cross-host allocation and cache fallback | HPC fusion and ZCU cache fallback consistent across variants | Vehicle HIL | **Status**: Approved |
| `ITP-VHM-001` | Integration | `ARCH-VHM-HWE-001`, `REQ-VHM-ENV-001` | Hardware and EMC isolation | EMC/transient survive without safety island reset; NVM CRC valid | Board-level bench | **Status**: Approved |
| `ITP-VHM-002` | Integration | `REQ-VHM-SWE-001`, `REQ-VHM-IF-001` | E2E ingest and Dem/EDR integration | CRC/counter/DataID faults detected; sources quarantined with symbolic DFC | Bus fault injector + Dem trace | **Status**: Approved |
| `ITP-VHM-003` | Integration | `ARCH-VHM-SWC-001`, `REQ-VHM-PERF-002` | OTA health verdict SOA interface | SOME/IP verdict within latency budget; defer on stale sources | V-UCM integration bench | **Status**: Approved |
| `ITP-VHM-004` | Integration | `REQ-VHM-IF-003`, `REQ-VHM-SEC-002` | HSM signing and SOC mTLS handoff | Signature valid; store-and-forward delivers after link drop; sync status preserved | HSM + mTLS fleet emulator | **Status**: Approved |
| `ITP-VHM-005` | Integration | `REQ-VHM-DIAG-001`, `REQ-VHM-CFG-002` | Dem self-report and RXSWIN register link | Symbolic DFC matured; RXSWIN mismatch from PKI blocks readiness | UDS tester + PKI emulator | **Status**: Approved |
| `ITP-VHM-006` | Integration | `REQ-VHM-SAFE-001`, `REQ-VHM-ENV-003` | NVM power-cut and FFI | Health ring CRC-valid after write interruption; safety plane unaffected by VHM reset | Power-cut rig | **Status**: Approved |
| `UTP-VHM-001` | Unit | `MOD-VHM-001` | Index and verdict contracts | Source freshness, saturation, validation bands and RXSWIN register check match spec | C/C++ unit harness | **Status**: Approved |
| `UTP-VHM-002` | Unit | `MOD-VHM-002` | Code guards and boundaries | Static vector, bounded fan-in loops, no dynamic allocation, explicit sync-status field | Static analysis + unit tests | **Status**: Approved |

---

## 5. SWC Partitioning Overview (SWE.2)

| SWC ID | Name | Primary runnable / trigger | Inputs | Outputs | Scheduling *(illustrative)* | ASIL / SEC |
|---|---|---|---|---|---|---|
| `SWC-VHM-INGEST` | Telemetry & Diagnostic Snapshot Ingest | `IngestRun_Run` on 1 s cyclic and on-change Dem/EDR event | Dem snapshots, EDR latch digest, thermal/12 V, mileage, ZCU cache, E2E status | Integrity-checked health vector, source-freshness flags, self DFC | 1 s cyclic + event-driven, WCET <= 10 ms | QM / ASIL-B |
| `SWC-VHM-DEGRADE` | Degradation Index & Health Scoring (refines `SWC-SY-VHMAGG`) | `DegradeScore_Run` on valid health vector | Health vector, calibration weights, OTA threshold bands | Bounded degradation index, subsystem verdict, OTA precondition verdict | Event-driven, WCET <= 10 ms | QM / ASIL-B |
| `SWC-VHM-REPORT` | Workshop, Cloud & OTA Health Report Publisher | `PublishReport_Run` on request or 60 s checkpoint | Degradation index, HSM handle, StbM sync status, RXSWIN summary | Signed SOME/IP/DDS report, health DID, mTLS upload handoff | Event-driven + periodic, WCET <= 30 ms | QM / ASIL-B / SEC |
| `SWC-VHM-FLEET` | Predictive Maintenance & RXSWIN Compliance | `FleetTrend_Run` on health checkpoint or RXSWIN change | Health history ring, RXSWIN register, mileage, UN Regulation X approval map | Trend alerts, service schedule, RXSWIN compliance summary | Periodic/cyclic, WCET <= 20 ms | QM / SEC |

```mermaid
flowchart LR
  subgraph SRC["Health sources"]
    DEM["ECU-SY-DEM"]
    EDR["ECU-SY-EDR read only"]
    ZCACHE["ZCU local health caches"]
    SENS["Thermal 12 V and mileage"]
    PKI["ECU-SY-PKI RXSWIN"]
  end
  subgraph SWCS["ECU-SY-VHM SWCs"]
    ING["SWC-VHM-INGEST"]
    DEG["SWC-VHM-DEGRADE"]
    REP["SWC-VHM-REPORT"]
    FLT["SWC-VHM-FLEET"]
  end
  subgraph OUT["Consumers"]
    OTA["ECU-SY-OTA V-UCM"]
    DCM["ECU-SY-DCM health DID"]
    SOA["SOME/IP and DDS clients"]
    SOC["ECU-SY-SOC mTLS"]
    HSM["ECU-SY-HSM signing"]
    DEMOUT["ECU-SY-DEM self events"]
  end
  DEM --> ING
  EDR --> ING
  ZCACHE --> ING
  SENS --> ING
  PKI --> ING
  ING --> DEG
  DEG --> REP
  DEG --> FLT
  DEG --> OTA
  REP --> DCM
  REP --> SOA
  REP --> SOC
  REP --> HSM
  FLT --> OTA
  ING --> DEMOUT
  FLT --> DEMOUT
```

---

## 6. Per-SWC Design

### 6.1 `SWC-VHM-INGEST` — Telemetry & Diagnostic Snapshot Ingest

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Source channels"]
    DEM["Dem DTC and freeze frame"]
    EDR["EDR latch digest"]
    ZCU["ZCU cached health"]
    PHY["Thermal 12 V mileage"]
  end
  subgraph MOD["SWC-VHM-INGEST internals"]
    E2E["CRC counter DataID check"]
    FRESH["Source freshness and StbM sync"]
    NORM["Normalization to health vector"]
    QUAR["Source quarantine and DFC"]
  end
  subgraph OUT["Outputs"]
    VEC["Validated health vector"]
    FLAG["Source freshness flags"]
  end
  DEM --> E2E
  EDR --> E2E
  ZCU --> E2E
  PHY --> E2E
  E2E --> FRESH
  FRESH --> NORM
  FRESH --> QUAR
  NORM --> VEC
  QUAR --> FLAG
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Health source message received"] --> E2E["CRC counter DataID and integrity tag valid"]
  E2E -->|"No"| FALL["Quarantine source emit SY_VHM_SOURCE_CRC and mark stale"]
  E2E -->|"Yes"| FRESH["Age within calibrated freshness window"]
  FRESH -->|"No"| FALL
  FRESH -->|"Yes"| SYNC["StbM sync status available"]
  SYNC -->|"No"| DEG["Accept with sync status unsynchronized flag"]
  SYNC -->|"Yes"| NORM["Normalize into per subsystem health vector"]
  DEG --> NORM
  NORM --> OUT["Publish vector and freshness flags to SWC-VHM-DEGRADE"]
  FALL --> OUT
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant DEM as "ECU-SY-DEM"
  participant EDR as "ECU-SY-EDR"
  participant ZCU as "ZCU health cache"
  participant ING as "SWC-VHM-INGEST"
  participant STBM as "StbM time"
  participant DEMSELF as "ECU-SY-DEM self event"
  DEM->>ING: "Matured DTC status and health snapshot with CRC"
  EDR->>ING: "Read only latch digest"
  ZCU->>ING: "Cached thermal and 12 V health"
  ING->>STBM: "Read timestamp and sync status"
  STBM-->>ING: "Timestamp and sync status"
  ING->>ING: "Validate E2E freshness and normalize"
  ING->>DEMSELF: "Report SY_VHM_SOURCE_CRC on corrupt or stale source"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Collecting" as COL
  state "Validating" as VAL
  state "Normalized" as NRM
  state "Degraded ingest" as DEG
  [*] --> COL
  COL --> VAL: "Source batch received"
  VAL --> NRM: "CRC freshness and sync checks pass"
  VAL --> DEG: "Source CRC stale or unsynchronized"
  NRM --> COL: "Next 1 s cycle"
  DEG --> COL: "Quarantine logged and next cycle started"
  DEG --> NRM: "Last known good cache restored"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DemSnapshot_IF`, `EdtDigest_IF`, `ZcuCache_IF`, `Thermal12V_IF`, `StbM_Time`. Outputs: `HealthVector_IF`, `FreshnessFlags_IF`, `DemReport_IF`. |
| Scheduling | 1 s cyclic plus on-change event, WCET <= 10 ms *(illustrative)*; bounded source fan-in. |
| Calibration | Source freshness window, E2E DataID list, ZCU cache age limit, sync-status policy *(all illustrative; pending OEM calibration)*. |
| Failure modes | Corrupt source CRC, stale ZCU cache, unsynchronised time, EDR digest unavailable, unbounded source count. |
| DTC / UDS | Symbolic `SY_VHM_SOURCE_CRC`, `SY_VHM_CACHE_STALE` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Static source table, bounded loop, CRC/counter/DataID check before normalisation, explicit sync-status field. |

### 6.2 `SWC-VHM-DEGRADE` — Degradation Index & Health Scoring (refines `SWC-SY-VHMAGG`)

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Scoring inputs"]
    VEC["Validated health vector"]
    FLAG["Source freshness flags"]
    W["Calibrated weights and bands"]
  end
  subgraph MOD["SWC-VHM-DEGRADE internals"]
    WSUM["Weighted bounded index"]
    SAT["Saturation and stale penalty"]
    BAND["Nominal degraded critical bands"]
    VERD["OTA precondition verdict builder"]
  end
  subgraph OUT["Outputs"]
    IDX["Degradation index and subsystem verdict"]
    OTA["Health precondition to ECU-SY-OTA"]
    FLT["Trend input to SWC-VHM-FLEET"]
  end
  VEC --> WSUM
  FLAG --> SAT
  W --> WSUM
  WSUM --> SAT
  SAT --> BAND
  BAND --> VERD
  VERD --> IDX
  VERD --> OTA
  IDX --> FLT
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Validated health vector"] --> FRESH["All mandatory sources fresh"]
  FRESH -->|"No"| FALL["Return defer campaign verdict with stale source flag"]
  FRESH -->|"Yes"| IDX["Compute saturating weighted degradation index"]
  IDX --> BAND["Index within calibrated band"]
  BAND -->|"Nominal"| OK["Return nominal verdict allow OTA if other gates pass"]
  BAND -->|"Degraded"| DEG["Return degraded verdict defer non safety OTA"]
  BAND -->|"Critical or saturation"| CRIT["Return critical verdict defer campaign request service"]
  OK --> PUB["Publish signed index and verdict"]
  DEG --> PUB
  CRIT --> PUB
  FALL --> PUB
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant ING as "SWC-VHM-INGEST"
  participant DEG as "SWC-VHM-DEGRADE"
  participant OTA as "ECU-SY-OTA"
  participant REP as "SWC-VHM-REPORT"
  ING->>DEG: "Health vector and freshness flags"
  DEG->>DEG: "Compute bounded index and band"
  OTA->>DEG: "Campaign health precondition query"
  DEG-->>OTA: "Nominal degraded or defer verdict with source detail"
  DEG->>REP: "Degradation index subsystem verdict and sync status"
  DEG->>DEG: "Flag ISO 21448 SOTIF latent degradation if applicable"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Nominal" as NOM
  state "Degraded" as DEG
  state "Critical" as CRT
  state "Stale or unknown" as STU
  [*] --> STU
  STU --> NOM: "All mandatory sources fresh and index in nominal band"
  STU --> DEG: "Minor source missing with bounded penalty"
  NOM --> DEG: "Index crosses degraded threshold"
  DEG --> CRT: "Index crosses critical threshold or saturation"
  CRT --> DEG: "Index recovers below critical threshold"
  DEG --> NOM: "Index recovers to nominal band"
  NOM --> STU: "Mandatory source stale or VHM self fault"
  DEG --> STU: "Freshness loss"
  CRT --> STU: "Freshness loss"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `HealthVector_IF`, `FreshnessFlags_IF`, `DegradeConfig_IF`. Outputs: `DegradationIndex_IF`, `OtaHealthVerdict_IF`, `TrendData_IF`. |
| Scheduling | Event-driven on vector, WCET <= 10 ms *(illustrative)*; OTA verdict served within <= 100 ms *(illustrative)*. |
| Calibration | Weights, nominal/degraded/critical bands, stale-source penalty *(all illustrative; pending OEM HARA/SOTIF and fleet validation)*. |
| Failure modes | Weight table CRC fault, index overflow, stale mandatory source, latent degradation without DTC (SOTIF), band oscillation. |
| DTC / UDS | Symbolic `SY_VHM_INDEX_SAT`, `SY_VHM_CONFIG_CRC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Saturating arithmetic, CRC-checked weight table, hysteresis between bands, explicit defer on any unknown state. |

**MISRA / CERT-oriented C saturation guard pattern (SWE.4).**

```c
/* SWE.4: saturating weighted degradation index with freshness gate */
#include <stdint.h>
#include <stdbool.h>

#define VHM_INDEX_MAX 100U

typedef struct {
    uint16_t penalty;
    bool     fresh;
    bool     safety_relevant;
} Vhm_SubsystemType;

uint16_t Vhm_ComputeIndex(const Vhm_SubsystemType *sub, uint32_t count,
                          bool config_crc_ok)
{
    uint32_t sum = 0U;
    uint32_t idx;

    if ((sub == NULL) || (!config_crc_ok) || (count == 0U)) {
        return VHM_INDEX_MAX; /* fail safe: defer campaign on invalid input */
    }
    for (idx = 0U; idx < count; ++idx) {
        if (!sub[idx].fresh) {
            return VHM_INDEX_MAX; /* stale mandatory source means unknown health */
        }
        sum += (uint32_t)sub[idx].penalty;
        if (sum > VHM_INDEX_MAX) {
            sum = VHM_INDEX_MAX; /* saturate, never wrap */
        }
    }
    return (uint16_t)sum;
}
```

### 6.3 `SWC-VHM-REPORT` — Workshop, Cloud & OTA Health Report Publisher

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Report inputs"]
    IDX["Degradation index and verdict"]
    RX["RXSWIN compliance summary"]
    DID["Health DID request"]
  end
  subgraph MOD["SWC-VHM-REPORT internals"]
    AUTH["Session and auth level check"]
    PACK["Report builder with sync status"]
    SIGN["HSM signing handle call"]
    QUEUE["Store and forward ring"]
  end
  subgraph OUT["Outputs"]
    SOA["Signed SOME/IP DDS report"]
    UDS["Health DID positive or NRC"]
    SOC["Handoff to ECU-SY-SOC"]
  end
  IDX --> PACK
  RX --> PACK
  DID --> AUTH
  AUTH --> PACK
  PACK --> SIGN
  SIGN --> QUEUE
  QUEUE --> SOA
  QUEUE --> SOC
  AUTH --> UDS
  PACK --> UDS
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Health report or DID request"] --> AUTH["Service requires 0x29 or hardened 0x27 for DID"]
  AUTH -->|"No and DID"| NRC["NRC 0x34 or 0x33 with SEv"]
  AUTH -->|"Yes or internal SOA"| SYNC["StbM sync status available"]
  SYNC -->|"No"| FLAG["Mark sync status unsynchronized in report"]
  SYNC -->|"Yes"| PACK["Pack index verdict RXSWIN and source digests"]
  FLAG --> PACK
  PACK --> SIGN["HSM signing handle valid"]
  SIGN -->|"No"| FALL["Fail closed emit signed report unavailable and SY_VHM_SIGN_FAIL"]
  SIGN -->|"Yes"| ENQ["Non blocking enqueue to SOC and SOA"]
  ENQ --> OUT["Publish report and retain store and forward copy"]
  NRC --> SEV["Report SEv to ECU-SY-SEC"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant DCM as "ECU-SY-DCM"
  participant REP as "SWC-VHM-REPORT"
  participant HSM as "ECU-SY-HSM"
  participant SOC as "ECU-SY-SOC"
  participant STBM as "StbM time"
  participant SEC as "ECU-SY-SEC"
  DCM->>REP: "Health DID read in 0x29 secured session"
  REP->>REP: "Verify auth level and DID permissions"
  REP->>STBM: "Read timestamp and sync status"
  STBM-->>REP: "Timestamp and sync status"
  REP->>HSM: "Sign report digest via handle"
  HSM-->>REP: "Signature or fault"
  REP-->>DCM: "Signed health report or NRC 0x34"
  REP->>SOC: "Store and forward handoff for mTLS upload"
  REP->>SEC: "SEv on unauthenticated read or signing fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDL
  state "Authorizing" as AUT
  state "Signing" as SIG
  state "Queueing" as QUE
  state "Degraded evidence" as DEG
  [*] --> IDL
  IDL --> AUT: "DID or periodic report trigger"
  AUT --> SIG: "Auth and pack pass"
  AUT --> DEG: "Auth denied with security event"
  SIG --> QUE: "HSM signature valid"
  SIG --> DEG: "HSM signing unavailable"
  QUE --> IDL: "Published and store-and-forward copy retained"
  DEG --> IDL: "Unsigned or denied status reported"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DegradationIndex_IF`, `RxswinSummary_IF`, `DidRequest_IF`, `AuthLevel_IF`, `StbM_Time`. Outputs: `SignedReport_IF`, `HealthDid_IF`, `SocUpload_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven + 60 s checkpoint *(illustrative)*, WCET <= 30 ms; non-blocking enqueue <= 50 us *(illustrative)*. |
| Calibration | Report cadence, ring size *(4 MiB illustrative)*, DID number, signature scope *(pending OEM fleet schema)*. |
| Failure modes | Unauthenticated DID read, HSM signing fault, unsynced timestamp, queue overflow, revoked upload certificate. |
| DTC / UDS | Symbolic `SY_VHM_SIGN_FAIL`, `SY_VHM_QUEUE_FULL` *(illustrative)* via `ECU-SY-DEM`; UDS `0x22` DID, NRC `0x33`/`0x34`. |
| SWE.3 / SWE.4 guards | Static report buffer, sync-status always present, auth checked before pack, bounded ring with overwrite of oldest non-safety record. |

### 6.4 `SWC-VHM-FLEET` — Predictive Maintenance & RXSWIN Compliance

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Fleet inputs"]
    HIST["Health history ring"]
    RX["RXSWIN register from ECU-SY-PKI"]
    ODO["Mileage and operating cycles"]
  end
  subgraph MOD["SWC-VHM-FLEET internals"]
    TREND["Bounded trend and service predictor"]
    RXCHK["RXSWIN per approval checker"]
    ALERT["Maintenance and compliance alerts"]
  end
  subgraph OUT["Outputs"]
    SCHED["Service schedule and fleet summary"]
    READY["Update readiness and RXSWIN status"]
    DEM["Dem self event"]
  end
  HIST --> TREND
  ODO --> TREND
  RX --> RXCHK
  TREND --> ALERT
  RXCHK --> ALERT
  ALERT --> SCHED
  ALERT --> READY
  RXCHK --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Checkpoint or RXSWIN change"] --> RX["Every UN Regulation X approval has dedicated RXSWIN"]
  RX -->|"No"| FALL["Set RXSWIN noncompliant report SY_VHM_RXSWIN_MISMATCH and block update readiness"]
  RX -->|"Yes"| INT["Register manipulation protection status valid"]
  INT -->|"No"| FALL
  INT -->|"Yes"| TREND["Evaluate bounded health trend and service band"]
  TREND --> ALERT["Publish service alert and update readiness"]
  FALL --> SEV["Report SEv to ECU-SY-SEC and DFC to ECU-SY-DEM"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant PKI as "ECU-SY-PKI"
  participant FLT as "SWC-VHM-FLEET"
  participant HSM as "ECU-SY-HSM"
  participant OTA as "ECU-SY-OTA"
  participant SOC as "ECU-SY-SOC"
  participant DEM as "ECU-SY-DEM"
  PKI->>FLT: "RXSWIN to UN Regulation X approval register"
  FLT->>HSM: "Verify register integrity tag"
  HSM-->>FLT: "Tag verdict"
  FLT->>FLT: "Check 7.1.1.3 dedicated RXSWIN and 7.1.4 precondition"
  FLT-->>OTA: "Update readiness and RXSWIN compliance status"
  FLT->>SOC: "Predictive maintenance fleet summary"
  FLT->>DEM: "SY_VHM_RXSWIN_MISMATCH on missing or tampered RXSWIN"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Collecting trend" as COL
  state "Compliant nominal" as NOM
  state "Service due" as SRV
  state "RXSWIN noncompliant" as RXF
  [*] --> COL
  COL --> NOM: "RXSWIN register valid and trend nominal"
  COL --> RXF: "Missing or tampered RXSWIN"
  NOM --> SRV: "Trend crosses service threshold"
  SRV --> NOM: "Service reset and trend nominal"
  NOM --> RXF: "RXSWIN register inconsistency detected"
  RXF --> NOM: "Signed CSMS register restored and verified"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `HealthHistory_IF`, `RxswinRegister_IF`, `Odometer_IF`, `HsmTag_IF`. Outputs: `ServiceSchedule_IF`, `UpdateReadiness_IF`, `DemReport_IF`, `SecurityEvent_IF`. |
| Scheduling | Periodic checkpoint + on-change RXSWIN event, WCET <= 20 ms *(illustrative)*. |
| Calibration | Trend window, service thresholds, RXSWIN register schema *(pending OEM CSMS/SUMS and fleet policy)*. |
| Failure modes | Missing dedicated RXSWIN, tampered register, history ring CRC fault, odometer rollback, trend false positive. |
| DTC / UDS | Symbolic `SY_VHM_RXSWIN_MISMATCH`, `SY_VHM_HIST_CRC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`; SEv to `ECU-SY-SEC`. |
| SWE.3 / SWE.4 guards | Monotone odometer check, CRC-checked history ring, exact per-approval RXSWIN presence check, default noncompliant on unknown approval. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| Corrupt or stale health source | E2E CRC/counter/DataID and freshness window | Quarantine source; defer-campaign verdict; safety plane unchanged | ASIL-B · <= 100 ms | `SY_VHM_SOURCE_CRC`, `SY_VHM_CACHE_STALE` *(illustrative)*, `0x19` | `REQ-VHM-SAFE-002` |
| VHM/HPC restart or heartbeat loss | HPC supervisor and ZCU cache status | ZCU local health retained; OTA campaign deferred; no actuator effect | ASIL-B(D) · <= 60 ms | `SY_VHM_CACHE_STALE` *(illustrative)*, `0x19` | `REQ-VHM-SAFE-001` |
| HSM signing fault or revoked upload cert | Handle verdict and PKI revocation status | Withhold signed report; queue store-and-forward; SEv to `ECU-SY-SOC` | SEC · P2 | `SY_VHM_SIGN_FAIL` *(illustrative)*, `0x19` | `REQ-VHM-SEC-001` |
| Unauthenticated health DID readout | `0x29`/`0x27` auth gate in `ECU-SY-DCM` | NRC `0x33`/`0x34`; no fleet topology disclosure | SEC · P2 | `SY_VHM_AUTH_DENY` *(illustrative)*, `0x19` | `REQ-VHM-DIAG-002` |
| RXSWIN missing or manipulated | Per-approval register check and integrity tag | Block update readiness; report `SY_VHM_RXSWIN_MISMATCH` and SEv | SEC · P2 | `SY_VHM_RXSWIN_MISMATCH` *(illustrative)*, `0x19` | `REQ-VHM-SEC-003` |
| Latent thermal/12 V degradation without DTC | SOTIF degradation trend and saturation guard | Degraded verdict and service alert; OTA deferred if outside band | QM / ASIL-B · P2 | Symbolic health alert *(illustrative)* | `REQ-VHM-SAFE-003`, ISO 21448:2022 |

**Cross-ECU contract:** `ECU-SY-VHM` consumes integrity-checked snapshots from `ECU-SY-DEM`, read-only latch digests from `ECU-SY-EDR`, RXSWIN status from `ECU-SY-PKI` and signing handles from `ECU-SY-HSM`; it supplies a fail-safe health precondition verdict to `ECU-SY-OTA`, publishes signed SOME/IP/DDS health reports, exposes a secured DID via `ECU-SY-DCM`, and hands off cloud uploads to `ECU-SY-SOC`. It never writes safety-plane state or asserts actuator outputs.

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| Degradation weights and bands *(illustrative)* | Basic thermal/12 V/DTC | Full predictive trend model | Uptime and RXSWIN emphasis | Pending OEM HARA/SOTIF and fleet validation |
| Report cadence and ring size *(illustrative)* | 1 s in-vehicle / 4 MiB ring | 1 s / 4 MiB ring | 1 s / 8 MiB fleet ring | Open |
| OTA health gate thresholds | Battery/thermal floor pending | Battery/thermal floor pending | Battery/thermal plus RXSWIN gate | Pending UN R156 01-series calibration |
| RXSWIN register scope | Type approvals present | Type approvals present | Full registered 01-series approvals | Pending CSMS/SUMS register |
| Health DID and DFC numeric map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **Catalogue provenance and deployment reality:** `ECU-SY-VHM` is the one `USER-58` entry in this D8 batch (canonical catalogue line: `ECU-SY-VHM | Vehicle Health Monitoring ECU | USER-58 | HPC-CENTRAL | HPC partition | SOME/IP, DDS, cloud TLS | QM / ASIL-B | HPC`), whereas `ECU-SY-HSM`, `ECU-SY-DCM` and `ECU-SY-DEM` are `DERIVED` shared functions (`https://github.com/AutoEngResearch/AutoEngResearch` catalogue baseline: [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)); VHM is a virtualised HPC function fed by distributed Dem/EDR/ZCU caches, not a standalone physical box.
- **Regulatory grounding:** UN R156 01 series (in force 2026-06-04) inserts `7.1.1.3` requiring a dedicated RXSWIN for every UN Regulation X type approval whose approval-relevant software is updated, `7.1.4` forbidding software updates to registered 01-series vehicles without an assigned RXSWIN, and `7.2.1.2` requiring RXSWIN readability via OBD/DoIP; ISO 24089:2023 (+ Amd 1:2024) addresses software update engineering without prescribing specific technologies (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, `https://www.iso.org/standard/77796.html`, referenced from D8 web-evidence, accessed 2026-12-26). UN R155 [2025/5] Annex 5 threats 20.5/21.1 motivate integrity-protected health and forensic evidence (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, accessed 2026-12-26).
- **Middleware and diagnostic reality:** AUTOSAR CP Dem R25-11 provides debounce, event-to-DTC mapping, freeze frame, aging and NvM persistence; VHM is a consumer of those matured snapshots and of EDR latch digests, with health DID exposure through `ECU-SY-DCM` under ISO 14229-1:2026 `0x29` Authentication preferred over `0x27` (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.iso.org/standard/87962.html`, accessed 2026-12-26).
- **Contradictions and open calibration:** the 01c catalogue assigns `QM / ASIL-B` without an OEM HARA; ISO 26262-9:2018 Table 1 permits decomposition of safety **requirements**, never the safety goal, and hardware metric targets remain at the parent ASIL — hence `ASIL-B(D)` markings here are illustrative pending HARA/DFA. ISO 21448:2022 SOTIF applies to latent degradation affecting intended function without a single fault; no universal degradation-index formula or threshold exists in public standards, so all bands and weights are *(illustrative)*.
- **Unresolved gaps:** RXSWIN-to-approval register contents, health DID/RID numeric allocation, fleet report schema, HPC/ZCU cache failover timing, CSMS/SUMS evidence, SOTIF validation of latent degradation and power/CPU budgets remain open.

- **Vehicle-level failure-point handoff (`VLP-015`, `VLP-028` (P1-5)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), RXSWIN health compliance summary and variant-frozen timing / RXSWIN manifests must be auditable per approval so mismatched calibration cannot ship across `VAR-*` *(residual vehicle-level proof item)*.
## References

1. UN Regulation No. 155 [2025/5] — consolidated CSMS and vehicle cybersecurity regulation, Annex 5 threats 20.5 and 21.1, post-production monitoring — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
2. UNECE proposal ECE/TRANS/WP.29/2025/142 — 01 series amendments to UN Regulation No. 156 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, in force 2026-06-04) — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
3. UNECE UN Regulation No. 156 — Software update and software update management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
4. ISO 24089:2023 (+ Amd 1:2024) — Road vehicles, software update engineering — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
5. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
6. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer, Edition 4 (`0x19`, `0x22`, `0x27`, `0x29`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
7. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`) — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
10. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF) — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
11. ITU-T X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments — <https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
12. AUTOSAR AP R26-11 — Specification of Vehicle Update and Configuration Management (V-UCM campaign and RXSWIN context) — <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.

