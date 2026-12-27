# ECU-SY-VHM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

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
