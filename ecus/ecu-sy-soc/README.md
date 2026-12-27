# ECU-SY-SOC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-soc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md).

# ECU-SY-SOC — Security Operations Centre Interface vECU (IdsR) Deep Per-ECU Dossier

**Canonical ID:** `ECU-SY-SOC` (Security Operations Centre Interface vECU)  
**Domain:** D8 — Safety, Cybersecurity, OTA, Diagnostics & Health  
**Layer:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Active derivation, **Status**: Approved (aligned to [D8 domain specification](../domains/08-safety-cyber-ota-diagnostics.md))  
**Baseline:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (entry `ECU-SY-SOC`, `DERIVED`, `HPC-CENTRAL`, `SEC`), [web-evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md), [coverage manifest](./COVERAGE_MANIFEST.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md).  
**Toolchain reference (local-only; plain-code reference, no link):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`).

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-SOC` is the **vehicle-to-SIEM interface and AUTOSAR `IdsR` reporter** that aggregates qualified security events (`QSEv`) from the distributed on-board IDS chain (security sensors → `IdsM` SEv-to-QSEv filter chains → `Sem`/`Dem` → `IdsR`), applies privacy/consent redaction and time-sync validation, stores events locally in a bounded authenticated queue when the backend link is unavailable, and uploads timestamped evidence over certificate-pinned TLS 1.3 mTLS to the OEM Security Operations Centre. It also exposes read-only incident-export status to authorised diagnostic testers and publishes link/certificate health to `ECU-SY-DEM` and `ECU-SY-VHM`.

Normative and production baseline (retrieved 2026-12-26): AUTOSAR on-board IDS is a **distributed chain**, not a single central IDS box; raw Security Events (`SEv`) are qualified through configurable filter chains into Qualified Security Events (`QSEv`) with optional timestamp, context data and authenticator, forwarded to `Sem`, `Dem` or `IdsR` for SOC/SIEM upload, with an 8-byte IDS Event Frame and a recommended `16 kByte` maximum per individual QSEv (<https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf>, <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf>, <https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf>). Security-event catalogue IDs include `SEV_SECOC_MAC_VERIFICATION_FAILED` (ID 44), `SEV_SECOC_FRESHNESS_NOT_OK` (ID 45, replay indicator when freshness retrieval fails) and `SEV_TLS_CONNECTION_CLOSED` (ID 92) (<https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecurityEventsSpecification.pdf>). SecOC verifies authenticity and freshness of PDU-based in-vehicle communication using an authenticator (MAC) and optional freshness value that is always included in the MAC computation (<https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf>, <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf>).

Regulatory duties: UN R155 [2025/5] (in force 2025-01-10) requires continual post-production monitoring respecting privacy and consent (`7.2.2.4`), detection/response to threats and vulnerabilities (`7.2.2.2`, `7.2.2.3`) and forensic-analysis support; Annex 5 threat 21.1 targets unauthorised deletion/manipulation of system event logs (<https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng>). ISO/SAE 21434:2021 Clause 13 covers incident response and Clause 15 TARA (<https://www.iso.org/standard/70918.html>). ITU-T X.1375 (in-vehicle IDS guidelines), X.1378 (08/2026 IDS evaluation methodology) and X.1381 (Ethernet in-vehicle network security) provide neutral normative context (<https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en>, <https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems>, <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items>).

**Design invariant (freedom from interference, ISO 26262-9 Clause 7):** `ECU-SY-SOC` has **no direct actuator output path**, no OTA activation authority and no write access to `ECU-SY-SAFE` or `ECU-SY-EDR` locked evidence. A backend link loss, certificate expiry or queue overflow shall never trigger a vehicle safety action nor inhibit a safe stop; degradation is reported as diagnostics and health status only.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-SOC` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **No** | SEC-only event reporting; no safety loop or actuator path |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | Receives pre-qualified QSEv over SOME/IP/CAN FD from `ZCU-*` sensors via `ECU-NW-CGW`; no regional I/O |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign? | **Yes — primary** | Cross-zone QSEv correlation, certificate-pinned SIEM upload and incident evidence export belong on `HPC-CENTRAL` |
| `G4` | Safety redundancy or OEM variant portability required? | **Secondary (FFI only)** | Must not affect `ECU-SY-SAFE` heartbeat or `ECU-SY-EDR` locked store; DFA over shared HPC supply, clock and NVM |
| `G5` | Legacy certified supplier black box retained? | **No** | Derived from AUTOSAR IdsR/Sem and mTLS upload functions |

**Committed gate path:** `G3`, with `G4` FFI obligation discharged by isolation from the safety island.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-SOC`, `DERIVED` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-CENTRAL`, virtualised HPC partition with HSM-backed TLS identity; paired with `ECU-SY-SEC` (IdsM/correlator) and `ECU-SY-PKI` (certificate lifecycle) |
| SoC class | HPC partition plus HSM *(illustrative selection: dual high-performance HPC SoC + safety MCU + gateway MCU from catalogue)* |
| OS / middleware | AUTOSAR AP POSIX OS, `ara::com` (SOME/IP + SOME/IP-SD), `IdsR` reporting, StbM/gPTP timebase, Dem/DCM bridge, OpenSSL-equivalent HSM-backed TLS 1.3 |
| Ingress | QSEv from `ECU-SY-SEC`/IdsM over SOME/IP with E2E CRC/counter/DataID, SecOC freshness SEV 44/45, firewall reject SEVs, `ECU-SY-VHM` security summaries, gPTP sync status |
| Egress | Certificate-pinned TLS 1.3 mTLS to OEM SIEM; DoIP ISO 13400-2:2025 (UDP discovery 13400, TCP 13400 unsecured, TLS 3496 optional) routed through `ECU-SY-DCM` for authorised read-only incident export |
| Diagnostics | UDS ISO 14229-1:2026 `0x10`, `0x22` (read-only upload queue/status DID), `0x19` DTC, `0x29` Authentication (APCE/ACR) preferred with `0x27` SecurityAccess fallback; `0x2E`/`0x2F` denied with NRC `0x33`/`0x34` |
| Safety / security | SEC, ISO/SAE 21434:2021, UN R155 [2025/5] `7.2.2.4` and Annex 5 threats 21.1/18.3; release gating by `ECU-SY-BOOT` measured boot |
| Timing / storage | QSEv maximum *(sourced recommendation: 16 kByte per QSEv)*, IDS Event Frame `8 bytes`; queue retention *(illustrative: >= 7 days offline store-and-forward, bounded 16 MByte partition)*; QSEv ingestion-to-enqueue *(illustrative: <= 100 ms p99)*; upload retry backoff *(illustrative: 5 s to 300 s)* |
| Power / environmental | Base HPC partition share *(illustrative: 2-4 W of the 25-45 W `HPC-CENTRAL` envelope, peak 65 W)*; UN R10 EMC, ISO 16750 / LV 124; ambient *(illustrative: -20 to +65 degC)*; sleep contribution *(assumption: < 1.0 W for HPC host)* |

### 1.4 Variant Applicability

| Variant | `ECU-SY-SOC` scope | Upload / retention policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full QSEv aggregation and SIEM upload | Certificate-pinned mTLS, bounded store-and-forward *(illustrative queue sizing)* | D8 Section 8; UN R155 `7.2.2.4` |
| `VAR-PSUV-001` | Included, full IDS/SIEM plus predictive-security health summary | Full QSEv set with extended context data *(assumption)* | D8 Section 8 |
| `VAR-CVAN-001` | Fleet security logging *(assumption: reduced IDS ruleset and upload cadence)* | Same mTLS and tamper-evident queue semantics; reduced QSEv volume | D8 Section 8; UN R155 market applicability |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  SEC["ECU-SY-SEC IdsM and firewall sensors"] --> QSEV["SWC-SOC-QSEV IdsR qualification and deduplication"]
  SECOC["SecOC SEV 44 and 45 freshness alerts"] --> QSEV
  VHM["ECU-SY-VHM security summary"] --> QSEV
  STB["StbM and gPTP timebase"] --> QSEV
  QSEV --> PRIV["SWC-SOC-PRIV consent and privacy redaction"]
  PRIV --> QUEUE["Authenticated bounded store-and-forward queue"]
  PKI["ECU-SY-PKI certificate and revocation status"] --> UPL["SWC-SOC-UPLINK mTLS uploader"]
  QUEUE --> UPL
  UPL --> SIEM["OEM SOC and SIEM over TLS 1.3 mTLS"]
  UPL --> HLTH["SWC-SOC-HEALTH link and certificate health"]
  HLTH --> DEM["ECU-SY-DEM DTC and health status"]
  HLTH --> VHM2["ECU-SY-VHM degradation index"]
  DCM["ECU-SY-DCM read-only diagnostic export"] --> PRIV
  SAFE["ECU-SY-SAFE safety supervisor"] --> ACT["Actuator safe state"]
  UPL -. "FFI barrier ISO 26262-9 Clause 7 no actuator or OTA path" .-> SAFE
```

Diagram 1 traces `REQ-SOC-SAFE-001`, `REQ-SOC-SEC-001` and the D8 plane-separation invariant.

---

## 2. Use Cases

| Use-case ID | Name | Actor / Trigger | Observable outcome | Trace to baseline |
|---|---|---|---|---|
| `UC-SOC-001` | Distributed QSEv aggregation | `IdsM` emits QSEv from SecOC, firewall, UDS and SOME/IP sensors | Deduplicated, time-ordered QSEv with Event Frame, context data and authenticator enqueued with sync status | AUTOSAR FO RS IDS; `REQ-SY-SEC-004` |
| `UC-SOC-002` | Certificate-pinned mTLS forensic upload | Queue has evidence and valid `ECU-SY-PKI` identity | SIEM receives timestamped QSEv over TLS 1.3 mTLS; upload acknowledgement advances durable queue cursor | UN R155 `7.2.2.4`; ISO/SAE 21434 Clause 13 |
| `UC-SOC-003` | Offline store-and-forward and queue overflow | Backend link loss, TLS failure or certificate expiry | Events retained locally in bounded authenticated queue with monotonic sequence; on overflow lowest-priority non-safety events dropped with `SY_SOC_QUEUE_OVERFLOW` DTC; no OTA/safety effect | UN R155 Annex 5 threat 21.1 |
| `UC-SOC-004` | Privacy and consent filtering | QSEv contains location/identifier context outside consent scope | Context data redacted or pseudonymised before upload; redaction audit tag preserved for forensic traceability | UN R155 `7.2.2.4`; ITU-T X.1380 |
| `UC-SOC-005` | Authorised read-only incident export | Tester requests `0x10` + `0x29` APCE and `0x22` upload status DID | Read-only incident summary and link status returned; write/clear attempts denied with NRC `0x33`/`0x34` | ISO 14229-1:2026; `REQ-SY-DIAG-001` |

### 2.1 QSEv Qualification and Upload Decision Flowchart

```mermaid
flowchart TD
  START["Raw SEv or QSEv received from IdsM and sensors"] --> AUTH{"E2E CRC counter DataID and authenticator valid"}
  AUTH -- "No" --> DROP["Drop untrusted event and emit local health event"]
  AUTH -- "Yes" --> SYNC{"StbM gPTP sync status valid"}
  SYNC -- "No" --> TAG["Enqueue with unsynced timestamp and drift flag"]
  SYNC -- "Yes" --> DEDUP["Deduplicate and assign monotonic sequence"]
  TAG --> PRIV["Apply privacy and consent redaction"]
  DEDUP --> PRIV
  PRIV --> CAP{"Authenticated queue capacity available"}
  CAP -- "No" --> OVF["Drop lowest-priority non-safety QSEv and set SY_SOC_QUEUE_OVERFLOW"]
  CAP -- "Yes" --> ENQ["Write CRC and MAC protected queue entry"]
  OVF --> ENQ2["Retain high-priority tamper and intrusion evidence"]
  ENQ --> CERT{"Certificate valid not revoked and mTLS pinned"}
  ENQ2 --> CERT
  CERT -- "No" --> STORE["Hold in local queue and report SY_SOC_TLS_FAIL"]
  CERT -- "Yes" --> UP["TLS 1.3 mTLS upload to SIEM"]
  UP --> ACK{"SIEM acknowledgement received"}
  ACK -- "Yes" --> CURSOR["Advance durable queue cursor and report link healthy"]
  ACK -- "No" --> STORE
```

Diagram 2 realises `UC-SOC-001` through `UC-SOC-005` and cites `REQ-SOC-FUN-001`..`003`, `REQ-SOC-SEC-001` and `REQ-SOC-PERF-002`.

---

## 3. Mandatory Requirements (8 Types, 17 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-FUN-001` | `ECU-SY-SOC` shall aggregate qualified security events from `IdsM`/`IdsR`, SecOC, firewall, UDS and SOME/IP sensors, including `SEV_SECOC_MAC_VERIFICATION_FAILED` (44) and `SEV_SECOC_FRESHNESS_NOT_OK` (45), preserving the 8-byte IDS Event Frame, optional timestamp, context data and authenticator with a monotonic sequence. | `SWE.1` / AUTOSAR FO RS IDS | SEC · P1 | `ATP-SOC-001`, QSEv conformance capture from IdsM bench | `UC-SOC-001` |
| `REQ-SOC-FUN-002` | The reporter shall upload timestamped evidence to the OEM SIEM over certificate-pinned TLS 1.3 mTLS and advance the durable queue cursor only on authenticated acknowledgement, supporting forensic analysis per UN R155 `7.2.2.2` and ISO/SAE 21434 Clause 13. | `SYS.2` / `REQ-SY-SEC-004` | SEC · P1 | `ATP-SOC-002`, mTLS proxy and SIEM emulator | `UC-SOC-002` |
| `REQ-SOC-FUN-003` | On link loss or certificate expiry the reporter shall retain events locally in a bounded authenticated store-and-forward queue with priority-based overflow, preserving tamper/intrusion evidence over low-priority health events. | `SYS.2` / UN R155 Annex 5 threat 21.1 | SEC · P1 | `ATP-SOC-003`, link outage and overflow injection | `UC-SOC-003` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-PERF-001` | QSEv ingestion-to-enqueue latency shall be `<= 100 ms` p99 *(illustrative)* and each individual QSEv shall respect the AUTOSAR recommended `16 kByte` maximum *(sourced recommendation)*; ingestion shall not add measurable latency to safety heartbeat paths. | `SWE.1` / AUTOSAR FO PRS IDS | SEC · P2 | `ITP-SOC-002`, load and latency trace with concurrent safety traffic | `UC-SOC-001` |
| `REQ-SOC-PERF-002` | Offline queue shall retain at least *(illustrative: 7 days of nominal event volume within a 16 MByte bounded partition)*; upload retry backoff *(illustrative: 5 s to 300 s)* shall avoid SIEM flooding while meeting UN R155 reasonable-time response expectations. | `SYS.2` / UN R155 `7.2.2.3` | SEC · P2 | `ATP-SOC-003`, multi-day outage simulation | `UC-SOC-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-SAFE-001` | `ECU-SY-SOC` shall have no direct actuator output, no OTA activation authority and no write access to `ECU-SY-SAFE` or locked `ECU-SY-EDR` evidence; link loss, queue overflow or certificate expiry shall not inhibit a safe stop. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | QM / SEC · P1 | `STP-SOC-003`, DFA and FFI bench with safety-fault injection | `UC-SOC-003` |
| `REQ-SOC-SAFE-002` | Shared HPC supply, clock and NVM resources with `ECU-SY-OTA` and `ECU-SY-VHM` shall be governed by dependent failure analysis; a security-event storm shall not starve safety heartbeats or OTA rollback supervision. | `SYS.2` / `REQ-SY-SAFE-004` | QM / SEC · P1 | `ITP-SOC-004`, event-storm resource contention test | `UC-SOC-001`, `UC-SOC-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-SEC-001` | SIEM transport shall use certificate-pinned TLS 1.3 mTLS with identity and revocation status supplied by `ECU-SY-PKI`; queued evidence shall be CRC/MAC protected with a monotonic, non-rollbackable sequence so unauthorised deletion or manipulation is detectable (UN R155 Annex 5 threat 21.1, ITU-T X.1380). | `SYS.2` / `REQ-SY-SEC-002`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-SOC-004`, MITM, downgrade and queue-tamper negative suite | `UC-SOC-002`, `UC-SOC-003` |
| `REQ-SOC-SEC-002` | Upload shall respect privacy and consent (UN R155 `7.2.2.4`) with auditable redaction of out-of-scope personal context before transmission; no private key material shall leave `ECU-SY-HSM`. | `SYS.1` / UN R155 `7.2.2.4` | SEC · P1 | `ATP-SOC-005`, redaction audit and key-isolation check | `UC-SOC-004` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-DIAG-001` | Read-only upload status, queue depth, last-acknowledgement timestamp and certificate validity shall be readable through named DIDs via `ECU-SY-DCM` using `0x10` + `0x29` Authentication (APCE/ACR; `0x27` SecurityAccess fallback for legacy tools) over DoIP ISO 13400-2:2025. | `SWE.1` / `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SOC-006`, UDS/DoIP positive and negative suite | `UC-SOC-005` |
| `REQ-SOC-DIAG-002` | Any `0x2E`/`0x2F` write, `0x14` clear or `0x11` reset attempting to erase queued evidence shall return NRC `0x33`/`0x34`; health DTC `SY_SOC_TLS_FAIL` *(illustrative)*, `SY_SOC_QUEUE_OVERFLOW` *(illustrative)* and receiver `U0140-87` (FTB `0x87`) shall be readable via `0x19` without suppressing security evidence. | `SWE.1` / `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SOC-006`, destructive-service rejection and DTC read | `UC-SOC-003`, `UC-SOC-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-CFG-001` | SIEM endpoint, certificate pin, QSEv priority map, consent policy, redaction rules and queue bounds shall be CRC-protected variant calibration with last-known-good fallback; reduced fleet logging for `VAR-CVAN-001` is *(assumption)*. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-004` | SEC · P1 | `ATP-SOC-007`, variant matrix and NVM CRC corruption test | `UC-SOC-003`, `UC-SOC-004` |
| `REQ-SOC-CFG-002` | DoIP TLS on port 3496 is an **optional** ISO 13400-2:2025 feature; activation of secured routing and SIEM TLS pinning is an *(assumption)* to be confirmed per vehicle type approval. | `SYS.2` / ISO 13400-2:2025 | SEC · P2 | `ATP-SOC-007`, secured vs unsecured routing-activation conformance | `UC-SOC-002`, `UC-SOC-005` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-IF-001` | QSEv ingress from `ECU-SY-SEC` and zone IDS sensors shall use SOME/IP with E2E CRC/counter/DataID and, where configured, SecOC MAC/freshness or MACsec point-to-point protection (IEEE 802.1AE); replayed or MAC-failed events shall be rejected with a local health event. | `SYS.2` / `REQ-SY-IF-001` | SEC · P1 | `ITP-SOC-002`, replay and freshness fault injection | `UC-SOC-001` |
| `REQ-SOC-IF-002` | Time and identity dependencies shall be sourced from `StbM`/gPTP (IEEE 802.1AS) and `ECU-SY-PKI`; health status shall be published to `ECU-SY-DEM` and `ECU-SY-VHM` over SOME/IP with E2E protection. | `SYS.2` / `REQ-SY-IF-002` | SEC · P2 | `ITP-SOC-003`, timebase loss and certificate revocation test | `UC-SOC-002`, `UC-SOC-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-ENV-001` | The HPC partition shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements; upload activity shall stay within the `HPC-CENTRAL` power *(illustrative: 2-4 W base share)* and thermal *(illustrative: 105 degC junction)* envelope. | `HWE` / `REQ-SY-ENV-001` | QM / SEC · P2 | `ATP-SOC-008`, EMC and thermal-chamber upload run | `UC-SOC-002` |
| `REQ-SOC-ENV-002` | Queue entries, sequence counter and durable cursor shall survive power loss through CRC-checked atomic double-buffered NVM updates with last-known-good fallback; `ECU-SY-SAFE` remains on an independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | SEC · P1 | `ITP-SOC-005`, power-cut-at-write integration rig | `UC-SOC-003` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

### 4.1 Level Chain and Status Gates

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-SOC-DOM-001` | `ATP-SOC-007` | Regulatory scope: UN R155 [2025/5] `7.2.2.2`-`7.2.2.4` and Annex 5 threat 21.1, ISO/SAE 21434:2021 Clause 13, ITU-T X.1375/X.1378/X.1380/X.1381, ISO 26262 FFI across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | QM / SEC | `REQ-SY-DOM-001`, `REQ-SOC-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS-SOC-001` | `STP-SOC-001` | Vehicle-level goal: timely, privacy-compliant, tamper-evident security evidence reaches the OEM SOC for detection, response and forensic analysis without affecting safety or update authority. | QM / SEC | `SYS-SY-001`, `UC-SOC-001`..`005` | **Status**: Approved |
| `HAZ` | `HAZ-SOC-001` | `STP-SOC-002` | Joint HARA/TARA: event-log deletion/manipulation, SIEM impersonation, privacy/consent violation, event-storm resource starvation of safety or update planes; ASIL FFI and TARA treatment decisions. | QM / SEC | `HAZ-SY-001`, `REQ-SOC-SAFE-001` | **Status**: Approved |
| `SYS.2` | `SYS-SOC-002` | `STP-SOC-003` | Allocation to `HPC-CENTRAL` `IdsR` partition, HSM-backed TLS identity via `ECU-SY-PKI`, StbM timebase, bounded authenticated queue, `ECU-SY-DEM`/`VHM` health and `ECU-SY-DCM` read-only export. | QM / SEC | `SYS-SY-002`, `REQ-SOC-SAFE-002` | **Status**: Approved |
| `HWE` | `ARCH-SOC-HWE-001` | `ITP-SOC-001` | HPC partition plus HSM key isolation, NVM queue partition with power-fail atomic cursor, independent safety-island supply/clock, gPTP timebase. | QM / SEC | `ARCH-SY-HWE-001`, `REQ-SOC-ENV-002` | **Status**: Approved |
| `SWE.1` | `REQ-SOC-SWE-001` | `ITP-SOC-002` | Software and SSR: QSEv ingestion and 8-byte Event Frame handling, SecOC SEV 44/45, deduplication, consent redaction, mTLS upload, queue cursors and Dem reporting. | QM / SEC | `REQ-SY-SWE-001`, `REQ-SOC-FUN-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-SOC-SWC-001` | `ITP-SOC-003` | Four SWCs on AUTOSAR AP, `ara::com` ports, runnable scheduling, PKI/HSM/StbM/Dem/DCM interfaces and separation from safety-plane SWCs. **Implements**: `SYS-SOC-002`, `REQ-SOC-SWE-001` | QM / SEC | `ARCH-SY-SWC-001`, `REQ-SOC-IF-001`..`002` | **Status**: Approved |
| `SWE.3` | `MOD-SOC-001` | `UTP-SOC-001` | Module contracts: QSEv filter/dedup table, priority queue with atomic dual-inverted cursor, redaction policy engine, TLS pin verification and retry backoff state. | QM / SEC | `MOD-SY-001`, `MOD-SY-002` | **Status**: Approved |
| `SWE.4` | `MOD-SOC-002` | `UTP-SOC-002` | Code-level constructs: static bounded queue, no dynamic allocation, explicit initialisation, MISRA C:2025 / CERT C guards, constant-time MAC compare and single-exit redaction checks. | QM / SEC | `MOD-SY-002`, `REQ-SOC-ENV-002` | **Status**: Approved |

### 4.2 Paired Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-SOC-001` | Acceptance | `REQ-SOC-FUN-001`, `REQ-SOC-PERF-001` | QSEv aggregation and IDS format conformance | 8-byte Event Frame, QSEv <= 16 kByte *(recommended)*, SecOC SEV 44/45 and monotonic sequence preserved; p99 ingestion <= 100 ms *(illustrative)* | IdsM/Soc co-sim bench | **Status**: Approved |
| `ATP-SOC-002` | Acceptance | `REQ-SOC-FUN-002`, `REQ-SOC-SEC-001` | Certificate-pinned mTLS upload | Valid events acknowledged and cursor advanced; MITM, expired, revoked or unpinned certificate rejected with `SY_SOC_TLS_FAIL` | TLS proxy + SIEM emulator | **Status**: Approved |
| `ATP-SOC-003` | Acceptance | `REQ-SOC-FUN-003`, `REQ-SOC-PERF-002`, `REQ-SOC-ENV-002` | Store-and-forward and priority overflow | Bounded retention and authenticated queue survive power cut; high-priority tamper evidence retained on overflow; retry backoff bounded | Multi-day outage + power-cut rig | **Status**: Approved |
| `ATP-SOC-004` | Acceptance | `REQ-SOC-SEC-001` | Queue anti-tamper | Bit-flip, deletion and sequence regression detected by CRC/MAC and monotonic counter; security event raised | Queue fault injector | **Status**: Approved |
| `ATP-SOC-005` | Acceptance | `REQ-SOC-SEC-002` | Privacy and consent redaction | Out-of-scope context redacted before upload; redaction audit tag present; HSM private keys never exported | Redaction audit bench | **Status**: Approved |
| `ATP-SOC-006` | Acceptance | `REQ-SOC-DIAG-001`, `REQ-SOC-DIAG-002` | Read-only diagnostic export and DTCs | `0x29`/`0x27` gated `0x22` DID read; destructive services return NRC `0x33`/`0x34`; `SY_SOC_TLS_FAIL`, `SY_SOC_QUEUE_OVERFLOW`, `U0140-87` readable | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-SOC-007` | Acceptance | `REQ-SOC-DOM-001`, `REQ-SOC-CFG-001`, `REQ-SOC-CFG-002` | Variant calibration and TLS option confirmation | Correct endpoint/pin/consent per variant; CRC-corrupt calibration falls back; TLS 3496 enablement recorded per vehicle type | Variant matrix + routing-activation test | **Status**: Approved |
| `ATP-SOC-008` | Acceptance | `REQ-SOC-ENV-001` | EMC and thermal upload immunity | No TLS drop or queue corruption within qualified envelope | UN R10 + thermal chamber | **Status**: Approved |
| `STP-SOC-001` | System | `SYS-SOC-001` | Vehicle-level forensic reporting goal | Authentic, privacy-compliant evidence delivered; safe stop unaffected | Full vehicle HIL | **Status**: Approved |
| `STP-SOC-002` | System | `HAZ-SOC-001` | HARA/TARA coverage consistency | Every TARA-high or FFI hazard has TSR/control allocation | Traceability and DFA review | **Status**: Approved |
| `STP-SOC-003` | System | `SYS-SOC-002`, `REQ-SOC-SAFE-001` | Cross-ECU allocation and FFI | SOC faults do not affect `ECU-SY-SAFE`, `ECU-SY-EDR` locked evidence or OTA activation authority | Integrated network + power fault bench | **Status**: Approved |
| `ITP-SOC-001` | Integration | `ARCH-SOC-HWE-001` | HPC/HSM/NVM hardware boundary | HSM key isolation, atomic queue cursor under power cut, independent safety-island supply | Board-level fault injection | **Status**: Approved |
| `ITP-SOC-002` | Integration | `REQ-SOC-IF-001`, `REQ-SOC-SWE-001` | E2E and SecOC freshness interaction | MAC/freshness failures yield SEV 44/45 and never enqueue spoofed QSEv | Bus replay injector | **Status**: Approved |
| `ITP-SOC-003` | Integration | `ARCH-SOC-SWC-001`, `REQ-SOC-IF-002` | StbM, PKI, Dem and DCM integration | Time-sync status, certificate revocation and routed read-only DID access consistent | AP integration bench | **Status**: Approved |
| `ITP-SOC-004` | Integration | `REQ-SOC-SAFE-002` | Event-storm resource contention | Safety heartbeat and rollback supervision unaffected under maximum QSEv rate | Load + safety co-sim | **Status**: Approved |
| `ITP-SOC-005` | Integration | `REQ-SOC-ENV-002` | Atomic queue NVM | CRC/MAC, sequence and cursor remain consistent after write interruption | Power-cut integration rig | **Status**: Approved |
| `UTP-SOC-001` | Unit | `MOD-SOC-001` | Module contracts and defensive guards | Dedup, priority queue, redaction policy, pin check and backoff match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-SOC-002` | Unit | `MOD-SOC-002` | MISRA/CERT and boundary tests | Static bounded queue, zero dynamic allocation, constant-time compare, static analysis clean | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate; no draft artifact may be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is Approved, the derived ID appears in the bidirectional traceability matrix below, and its paired test artifact has a pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Every `REQ-SOC-*` maps to at least one `ATP-SOC-*`; every `SYS-SOC-*` to `STP-SOC-*`; every `ARCH-SOC-*` to `ITP-SOC-*`; every `MOD-SOC-*` to `UTP-SOC-*`.
4. Joint CSMS/TARA and functional-safety FFI sign-off is required for `HAZ-SOC-001`, `STP-SOC-003` and `ATP-SOC-003` because queue storage and CPU share the `HPC-CENTRAL` domain with update and health functions.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-SOC-001` | `REQ-SOC-FUN-001`, `REQ-SOC-PERF-001`, `REQ-SOC-IF-001`, `REQ-SOC-SAFE-002` | `ATP-SOC-001` | `SYS-SOC-001`, `SYS-SOC-002`, `HAZ-SOC-001` | `STP-SOC-001`, `STP-SOC-002`, `STP-SOC-003` | `ARCH-SOC-SWC-001`, `ARCH-SOC-HWE-001` | `ITP-SOC-002`, `ITP-SOC-004` | `MOD-SOC-001`, `MOD-SOC-002` | `UTP-SOC-001`, `UTP-SOC-002` |
| `UC-SOC-002`, `UC-SOC-004` | `REQ-SOC-FUN-002`, `REQ-SOC-SEC-001`..`002`, `REQ-SOC-IF-002` | `ATP-SOC-002`, `ATP-SOC-005` | `SYS-SOC-001`, `SYS-SOC-002`, `HAZ-SOC-001` | `STP-SOC-001`, `STP-SOC-003` | `ARCH-SOC-SWC-001`, `ARCH-SOC-HWE-001` | `ITP-SOC-003` | `MOD-SOC-001` | `UTP-SOC-001` |
| `UC-SOC-003` | `REQ-SOC-FUN-003`, `REQ-SOC-PERF-002`, `REQ-SOC-SAFE-001`..`002`, `REQ-SOC-ENV-002` | `ATP-SOC-003`, `ATP-SOC-004` | `SYS-SOC-002`, `HAZ-SOC-001` | `STP-SOC-002`, `STP-SOC-003` | `ARCH-SOC-HWE-001`, `ARCH-SOC-SWC-001` | `ITP-SOC-001`, `ITP-SOC-005` | `MOD-SOC-001`, `MOD-SOC-002` | `UTP-SOC-001`, `UTP-SOC-002` |
| `UC-SOC-005` | `REQ-SOC-DIAG-001`..`002`, `REQ-SOC-CFG-001`..`002`, `REQ-SOC-ENV-001` | `ATP-SOC-006`, `ATP-SOC-007`, `ATP-SOC-008` | `SYS-SOC-002`, `HAZ-SOC-001` | `STP-SOC-003` | `ARCH-SOC-SWC-001` | `ITP-SOC-003` | `MOD-SOC-001` | `UTP-SOC-001` |

### 4.5 V-Model Development and Verification Arms

```mermaid
flowchart LR
  DOM["DOM REQ-SOC-DOM-001"] --> SYS1["SYS.1 SYS-SOC-001"]
  SYS1 --> HAZ["HAZ HAZ-SOC-001"]
  HAZ --> SYS2["SYS.2 SYS-SOC-002"]
  SYS2 --> HWE["HWE ARCH-SOC-HWE-001"]
  SYS2 --> SWE1["SWE.1 REQ-SOC-SWE-001"]
  SWE1 --> SWE2["SWE.2 ARCH-SOC-SWC-001"]
  SWE2 --> SWE3["SWE.3 MOD-SOC-001"]
  SWE3 --> SWE4["SWE.4 MOD-SOC-002"]
  DOM -. "paired" .-> A1["ATP-SOC-007"]
  SYS1 -. "paired" .-> S1["STP-SOC-001"]
  HAZ -. "paired" .-> S2["STP-SOC-002"]
  SYS2 -. "paired" .-> S3["STP-SOC-003"]
  HWE -. "paired" .-> I1["ITP-SOC-001"]
  SWE1 -. "paired" .-> I2["ITP-SOC-002"]
  SWE2 -. "paired" .-> I3["ITP-SOC-003"]
  SWE3 -. "paired" .-> U1["UTP-SOC-001"]
  SWE4 -. "paired" .-> U2["UTP-SOC-002"]
```

Diagram 3 shows bidirectional pairing for `REQ-SOC-DOM-001` through `MOD-SOC-002`.

---

## 5. SWC Partitioning and Operating-State Machine (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Partition / runnable / trigger | Interface contract | ASIL / SEC |
|---|---|---|---|---|
| `SWC-SOC-QSEV` | Refines `SWC-SY-SOCUPL` ingestion | AUTOSAR AP SEC partition; `IdsrReceive_Run` event-triggered, `Dedup_Run` on QSEv | Consumes SOME/IP QSEv and SecOC SEV 44/45 with E2E; outputs `CanonicalQsev` with sequence and sync status | SEC |
| `SWC-SOC-PRIV` | Privacy, consent and read-only diagnostic gate | AUTOSAR AP SEC partition; `Redact_Run` on `CanonicalQsev`, `ExportGate_Run` on UDS DID | Consumes consent policy and DCM auth verdict; outputs redacted `UploadRecord` plus redaction audit tag and NRC verdict | SEC |
| `SWC-SOC-UPLINK` | Certificate-pinned mTLS SIEM uploader | AUTOSAR AP SEC partition; `Upload_Run` cyclic on queue and link event | Consumes `ECU-SY-PKI` identity/revocation, HSM TLS handle and queue record; outputs SIEM acknowledgement and durable cursor | SEC |
| `SWC-SOC-HEALTH` | Link, certificate, queue and sync health supervision | AUTOSAR AP QM/SEC partition; `Health_Run` cyclic 1 s | Consumes TLS status, queue depth and StbM sync; outputs `SY_SOC_TLS_FAIL`, `SY_SOC_QUEUE_OVERFLOW` Dem events and VHM health summary | QM / SEC |

**Operating modes of `ECU-SY-SOC`:**

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ONLINE: HSM identity valid and StbM sync available
  INIT --> DEGRADED: Certificate invalid or NVM queue CRC fail
  ONLINE --> UPLOADING: QSEv enqueued and mTLS session established
  ONLINE --> OFFLINE: TLS failure or SIEM unreachable
  UPLOADING --> ONLINE: Acknowledgement and durable cursor advance
  UPLOADING --> OFFLINE: Acknowledgement timeout or pin mismatch
  OFFLINE --> UPLOADING: Link restored and certificate revalidated
  OFFLINE --> DEGRADED: Queue overflow or tamper detected
  DEGRADED --> ONLINE: Fault cleared and queue integrity re-verified
```

Diagram 4 realises `UC-SOC-001`..`005` with explicit offline and degraded branches; no transition grants actuator or OTA activation authority.

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-SOC-QSEV` — IdsR Qualification and Deduplication

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  IDSM["ECU-SY-SEC IdsM QSEv over SOME/IP"] --> E2E["E2E CRC counter DataID and SecOC MAC check"]
  SEV44["SecOC SEV 44 MAC fail and SEV 45 freshness fail"] --> E2E
  E2E --> SYNC["StbM timestamp and sync status attach"]
  SYNC --> DED["Dedup by sensor ID event ID and time window"]
  DED --> PRIO["Assign retention priority tamper over health"]
  PRIO --> OUT["CanonicalQsev with monotonic sequence"]
  E2E -- "Integrity or freshness fail" --> REJ["Reject event and emit local health record"]
```

Diagram 5 cites `REQ-SOC-FUN-001`, `REQ-SOC-SAFE-002`, `REQ-SOC-IF-001` and the AUTOSAR SecOC SEV catalogue.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  Q["QSEv received"] --> CHK{"E2E and authenticator and freshness valid"}
  CHK -- "No" --> SAFE["Discard untrusted QSEv and emit SWC-SOC-HEALTH event"]
  CHK -- "Yes" --> DUP{"Duplicate within dedup window"}
  DUP -- "Yes" --> MERGE["Increment duplicate counter on existing record"]
  DUP -- "No" --> SZ{"Payload within 16 kByte recommended maximum"}
  SZ -- "No" --> TRUNC["Reject oversize QSEv and report formatting fault"]
  SZ -- "Yes" --> SEQ["Assign monotonic sequence and priority"]
  SEQ --> ENQ["Forward CanonicalQsev to SWC-SOC-PRIV"]
```

Diagram 6 realises `UC-SOC-001` with fail-safe rejection instead of enqueuing spoofed or malformed evidence.

### 6.2 `SWC-SOC-UPLINK` — Store-and-Forward mTLS Upload Sequence

```mermaid
sequenceDiagram
  participant QUE as "Authenticated QSEv queue"
  participant UPL as "SWC-SOC-UPLINK"
  participant PKI as "ECU-SY-PKI"
  participant HSM as "ECU-SY-HSM"
  participant SIEM as "OEM SOC SIEM"
  participant HLTH as "SWC-SOC-HEALTH"
  QUE->>UPL: Next durable QSEv batch and monotonic cursor
  UPL->>PKI: Query identity and revocation status
  PKI-->>UPL: Valid pinned certificate or revoked verdict
  alt Certificate valid and not revoked
    UPL->>HSM: Request TLS 1.3 mTLS handshake signature
    HSM-->>UPL: Signature with non-exportable private key
    UPL->>SIEM: mTLS upload of timestamped QSEv batch
    SIEM-->>UPL: Authenticated acknowledgement
    UPL->>QUE: Advance CRC-checked durable cursor
    UPL->>HLTH: Report link healthy and last-ack timestamp
  else Revoked, expired or link failure
    UPL->>HLTH: Report SY_SOC_TLS_FAIL and hold cursor unchanged
    HLTH->>HLTH: Schedule bounded retry backoff and retain evidence
  end
```

Diagram 7 cites `REQ-SOC-FUN-002`, `REQ-SOC-FUN-003`, `REQ-SOC-SEC-001` and `REQ-SOC-PERF-002`.

### 6.3 `SWC-SOC-PRIV` and `SWC-SOC-HEALTH` — Redaction and Diagnostic Export

```mermaid
sequenceDiagram
  participant TST as "Authorised tester over DoIP"
  participant DCM as "ECU-SY-DCM"
  participant PRIV as "SWC-SOC-PRIV"
  participant HLTH as "SWC-SOC-HEALTH"
  participant DEM as "ECU-SY-DEM"
  TST->>DCM: 0x10 extended session then 0x29 APCE Authentication
  DCM->>PRIV: Read-only upload status and incident summary DID
  PRIV->>HLTH: Query link status queue depth and sync status
  HLTH-->>PRIV: Health snapshot and active DTC list
  alt Consent and authentication satisfied
    PRIV-->>DCM: 0x22 positive response with redacted summary
    DCM-->>TST: Positive response
  else Unauthenticated or consent denied
    PRIV-->>DCM: NRC 0x33 or 0x34 and security event
  end
  TST->>DCM: 0x2E or 0x14 to clear queued evidence
  DCM->>PRIV: Forward privileged write or clear
  PRIV-->>DCM: Deny with NRC 0x33 or 0x34
  HLTH->>DEM: Report SY_SOC_TLS_FAIL or SY_SOC_QUEUE_OVERFLOW when active
```

Diagram 8 cites `REQ-SOC-SEC-002`, `REQ-SOC-DIAG-001`, `REQ-SOC-DIAG-002` and UN R155 `7.2.2.4`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-SOC` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator or OTA activation path; event-storm CPU/NVM budget bounded; shared HPC supply/clock/NVM DFA with `ECU-SY-OTA` and `ECU-SY-VHM` | `REQ-SOC-SAFE-001`..`002`, `STP-SOC-003`; OEM DFA pending |
| Functional safety | QM / SEC with safety-relevant FFI only; ISO 26262-9:2018 Clause 7; ISO 21448:2022 SOTIF not applicable to event reporting | `HAZ-SOC-001`; OEM HARA confirmation pending |
| Cybersecurity / forensics | AUTOSAR distributed IdsR QSEv chain, SecOC SEV 44/45, certificate-pinned mTLS, tamper-evident queue, consent redaction; UN R155 `7.2.2.4`, Annex 5 threat 21.1; ITU-T X.1375/X.1378/X.1380/X.1381 | `REQ-SOC-SEC-001`..`002`; OEM SIEM schema and TARA pending |
| Diagnostics | `0x10`, `0x29` (preferred) / `0x27` (fallback), `0x22` read-only DID, `0x19` DTC; DoIP TLS 3496 optional per ISO 13400-2:2025; illustrative DTC `SY_SOC_TLS_FAIL`, `SY_SOC_QUEUE_OVERFLOW`, receiver `U0140-87` (FTB `0x87`) | `REQ-SOC-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | 8-byte IDS Event Frame and 16 kByte QSEv recommendation are sourced; ingestion latency, retention, backoff, queue size, endpoint pin and consent policy are *(illustrative)* or *(assumption)* with CRC fallback | `REQ-SOC-CFG-001`..`002`; OEM SIEM contract pending |

---

## Reality Cross-Check

- **AUTOSAR IDS reality:** On-board IDS is a distributed sensor → `IdsM` → `Sem`/`Dem`/`IdsR` chain rather than a single central box; `ECU-SY-SEC` thus owns central correlation/IdsM while `ECU-SY-SOC` maps to IdsR reporting. The 8-byte IDS Event Frame, recommended `16 kByte` QSEv maximum, and SecOC security events `SEV_SECOC_MAC_VERIFICATION_FAILED` (44) and `SEV_SECOC_FRESHNESS_NOT_OK` (45, replay indicator) are documented in public AUTOSAR R23-11/R25-11 specifications. SecOC authenticates and provides freshness using a MAC and optional freshness value always included in MAC computation, so `SEV 45` is a genuine replay signal.
- **Regulatory and privacy reality:** UN R155 [2025/5] `7.2.2.4` explicitly requires continual monitoring of post-registration vehicles while respecting privacy and consent, and Annex 5 threat 21.1 makes event-log tamper detection a regulatory control rather than optional hardening. ISO/SAE 21434:2021 is a voluntary engineering standard referenced by UN R155 only in a footnote; type approval assesses the manufacturer CSMS and vehicle type, not an individual `ECU-SY-SOC`. ITU-T X.1378 (08/2026) adds an IDS evaluation methodology and X.1380 addresses cloud EDR/event storage security.
- **Transport reality:** DoIP ISO 13400-2:2025 defines UDP discovery/TCP 13400 unsecured and **optional** TLS on port 3496; base routed DoIP has no built-in authentication or encryption, so `REQ-SOC-CFG-002` explicitly marks TLS enablement as an *(assumption)* requiring vehicle-type confirmation. AUTOSAR DoIP SWS R24-11 checks the tester source address via `DoIPTesterSA` and sets the "Further action" byte to `0x10` when `0xE0` secured routing activation is configured but not yet performed.
- **Open gaps:** OEM SIEM schema and endpoint pin, CSMS certification evidence, consent/privacy legal policy per market, QSEv volume and retention sizing, exact FTTI/WCET/resource budgets, DTC allocation, IDS rule set, and time-sync drift policy remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

## References

1. AUTOSAR, *Requirements on Intrusion Detection System*, R25-11 FO — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
2. AUTOSAR, *Specification of Intrusion Detection System Manager*, R25-11 CP — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf> — accessed 2026-12-26.
3. AUTOSAR, *Protocol Specification of Intrusion Detection System*, R23-11 FO — <https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
4. AUTOSAR, *Technical Report on Security Events Specification*, R25-11 FO — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecurityEventsSpecification.pdf> — accessed 2026-12-26.
5. AUTOSAR, *Specification of Secure Onboard Communication Protocol*, R24-11 FO — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf> — accessed 2026-12-26.
6. AUTOSAR, *Specification of Communication Management (SecOC embedded in Adaptive Communication Management)*, R24-11 AP — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf> — accessed 2026-12-26.
7. EUR-Lex, *UN Regulation No. 155 [2025/5] (consolidated, in force 2025-01-10)* — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
8. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. ITU-T, *X.1375 (10/2020) — Guidelines for an intrusion detection system for in-vehicle networks* — <https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en> — accessed 2026-12-26.
10. ITU-T, *X.1378 (08/2026) — Evaluation methodology for in-vehicle intrusion detection systems* — <https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems> — accessed 2026-12-26.
11. ITU-T, *X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments* — <https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
12. ITU-T, *X.1381 (03/2023) — Security guidelines for Ethernet-based in-vehicle networks* — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
13. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
14. ISO, *ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), optional TLS and firewall capabilities* — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
15. AUTOSAR, *Specification of Diagnostic over IP*, R24-11 CP — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
16. ISO, *ISO 26262-9:2018 — Dependent failure analysis and freedom from interference* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.

