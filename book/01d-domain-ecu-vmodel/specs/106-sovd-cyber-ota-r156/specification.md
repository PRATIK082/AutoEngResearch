# Feature Specification: 106 — SOVD / DoIP / UDS Diagnostics, IDS / IdsR / Firewall, OTA Campaign and UN R156 01-Series RXSWIN

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `106-sovd-cyber-ota-r156`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only tooling not linked)  
**Baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153-ID canonical census), D8 domain in [08-safety-cyber-ota-diagnostics.md](../../domains/08-safety-cyber-ota-diagnostics.md), D7 domain in [07-zonal-gateways-and-hpc.md](../../domains/07-zonal-gateways-and-hpc.md), D8 web evidence in [08-safety-cyber-ota-diagnostics.md](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [wave1-c-verification.md](../../audits/wave1-c-verification.md), and [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).  
**Companion artefacts**: [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)

---

## 1. Feature Goal and Design Invariant

**Goal.** Deliver one coherent, verifiable diagnostic, cybersecurity and software-update capability spanning service-oriented vehicle diagnostics (SOVD, ISO 17978-1/-2/-3:2026), DoIP (ISO 13400-2:2025) and UDS (ISO 14229-1:2026), distributed intrusion detection and firewall gating (AUTOSAR R25-11 IdsM/IdsR, SecOC, MACsec), vehicle-level OTA campaign orchestration (AUTOSAR R26-11 V-UCM and per-host UCM) and UN R156 01-series per-approval RXSWIN evidence (`7.1.1.3`, `7.1.4`, `7.2.1.2`, in force 2026-06-04). The feature binds a self-describing SOVD endpoint, a fail-closed DoIP/UDS authorisation chain and a tamper-evident RXSWIN register to the same update-consistency set and the same rollback/safe-state arbiter.

**Primary canonical scope (10 entries).** `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-SY-UCM`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-HSM`, `ECU-SY-PKI`.

**Supporting canonical anchors referenced by the chain.** `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-SY-BOOT`, `ECU-SY-SOC`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL`, `ECU-EN-IBS`, `ECU-EN-EFUSE`.

**Central invariant (fail-closed diagnostics + freedom from interference).** Every privileged diagnostic, update or security operation defaults to **deny**. Trust is established by an explicit, calibrated chain: SOVD OAuth 2.0 + TLS + `SovdProximityChallenge` (mapped onto `0x29` DEXT roles), or UDS `0x29` Authentication (APCE/ACR) over DoIP with optional TLS TCP 3496 and `0xE0` secured routing activation, with a hardened `0x27` SecurityAccess fallback *(assumption)* only for legacy workshop tools. Any failure of TLS, OAuth, proximity, `0x29`/`0x27`, signature, SecOC/MACsec, firewall DPI or IDS policy denies the privileged operation, retains read-only OBD/DoIP RXSWIN readability required by UN R156 `7.2.1.2`, and keeps the safety-plane rollback allow path available. No SOVD, DoIP, firewall, IDS or V-UCM software may write a safety-plane actuator output; the only legal cross-plane interaction is a read-only safe-state/energy vote into the campaign gate and a hard-wired inhibit or safe-state request out of the safety plane. `ASIL-B(D)` notations are decomposed **safety requirements** under ISO 26262-9 Clause 5.4.9/Table 1 with parent safety goals retaining original ASIL pending OEM HARA and dependent failure analysis *(assumption)*.

**Regulatory boundary.** UN R155 [2025/5] CSMS and UN R156 (+ 01 series) SUMS approvals apply to the manufacturer organisation and the vehicle type, **not** to an individual ECU; this specification does not claim ECU-level type approval. All numeric thresholds not quoted from a primary standard are explicitly marked *(illustrative)* or *(assumption)* and are not measured production values.

---

## 2. Scope, Variants and Non-Goals

| Dimension | In scope | Out of scope / boundary |
|---|---|---|
| Diagnostic APIs | SOVD self-describing REST/JSON capability, data, fault, operation and mode resources; SOVD-to-UDS translation; UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x84`, `0x85` | Client-side ODX tooling and backend SIEM portal implementation |
| Transport / security | DoIP ISO 13400-2:2025 (UDP 13400 discovery, TCP 13400, **optional** TLS TCP 3496, `0xE0` secured routing activation), SOVD HTTPS + DNS-SD/mDNS, SecOC, MACsec, firewall DPI, distributed IdsM/IdsR | Cryptographic primitive design; certification of a single ECU |
| Update & evidence | V-UCM campaign vs host UCM split, A/B inactive-slot staging, rollback to previous version or safe state, per-approval RXSWIN register and DID/SOVD readout | SUMS cloud portal and signing-key custody outside the vehicle |
| Variants | `VAR-CEV-001` (BEV), `VAR-PSUV-001` (premium SUV, full SOVD + full IDS/SIEM scope), `VAR-CVAN-001` (commercial van, reduced fleet scope and reduced IDS ruleset *(assumption)*) | Market-specific homologation beyond 01-series transitional dates 2028-09-01 / 2030-09-01 (`13.2`/`13.4`) |

---

## 3. Use-Case Catalogue (`UC-SVD-*`)

| Use Case | Title | Primary Actor | Canonical ECU IDs | Postcondition / Fail-Safe |
|---|---|---|---|---|
| `UC-SVD-001` | Signed campaign offer and per-approval RXSWIN precheck | Backend SUMS / `ECU-D8-SOVD` | `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-HSM` | Reject with zero bytes transferred when any assessed Regulation X approval lacks a dedicated RXSWIN (UN R156 01 `7.1.1.3`/`7.1.4`) |
| `UC-SVD-002` | SOVD discovery, TLS handshake, OAuth role and proximity challenge | Workshop / authorised service client | `ECU-D8-SOVD`, `ECU-NW-FW`, `ECU-SY-PKI`, `ECU-SY-SEC` | Deny privileged method on any TLS/OAuth/proximity failure, HTTP 401 `insufficient-access-rights`, QSEv latched |
| `UC-SVD-003` | SOVD self-describing RXSWIN, version, DFC and campaign history readout | Workshop / fleet client | `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-NW-DIAG` | DEXT/JSON derived data without client ODX; read-only RXSWIN remains available on OBD/DoIP |
| `UC-SVD-004` | DoIP routing activation with optional TLS 3496 and `0xE0` central security | DoIP tester | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-SY-SEC` | Logical-address allowlist + rate limit; unsecured path denied for privileged services when variant gate is enabled |
| `UC-SVD-005` | UDS `0x29` Authentication with hardened `0x27` fallback | Diagnostic tester | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-SY-SEC` | `0x29` APCE/ACR preferred; `0x27` HMAC-SHA256 fallback *(assumption)*; failed auth denies session and emits QSEv |
| `UC-SVD-006` | SOVD-to-UDS translation for Classic ECU resources | `ECU-D8-SOVD` | `ECU-D8-SOVD`, `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-NW-CGW` | Fail-closed read-only on translation timeout or mapping CRC loss; restore `0x28 01` / `0x85 01` |
| `UC-SVD-007` | V-UCM campaign preconditions, signature/digest and anti-rollback gate | `ECU-SY-OTA` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-VHM`, `ECU-NW-CGW` | Unanimous standstill, energy and thermal vote; two-stage HSM verification; rollback counter blocks downgrade |
| `UC-SVD-008` | Distributed IDS/IdsR, firewall DPI and MACsec/SecOC gating of campaign traffic | `ECU-SY-SEC` / `ECU-NW-FW` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-SY-VHM` | SEv-to-QSEv filter drops floods without delaying rollback; safety-plane allow path retained |
| `UC-SVD-009` | Atomic activation, health confirmation and rollback after failed update | `ECU-SY-OTA` / `ECU-SY-UCM` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM`, `ECU-SY-HSM`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Consistency-set rollback or safe state within one power cycle *(illustrative: <= 120 s per host)*; EDR evidence latched |
| `UC-SVD-010` | Dem/EDR evidence, own-event DFC and gPTP-synchronised QSEv reporting | `ECU-SY-SEC` / `ECU-SY-VHM` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-DIAG` | Timestamped, sync-status-tagged evidence protected against unauthorised deletion (UN R155 Annex 5 threat 21.1) |
| `UC-SVD-011` | Diagnostic session coexistence and `0x28`/`0x85` restoration | Workshop tester | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-OTA`, `ECU-SY-UCM` | Communication and DTC setting restored after programming; no partially updated consistency set |
| `UC-SVD-012` | Variant calibration, SOVD 1.1 capability delta and security policy freeze | OEM CSMS/SUMS authority | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-SEC`, `ECU-SY-PKI`, `ECU-SY-VHM` | Explicit variant gates for TLS 3496, `0xE0`, `0x29`/`0x27` and SOVD capability set; all unsourced constants marked |

---

## 4. Hazard and Regulatory Basis (`HAZ-SVD-*`)

| Hazard ID | Hazard / Threat Scenario | Source Basis | Target / Safety Classification | Mitigating Requirements |
|---|---|---|---|---|
| `HAZ-SVD-001` | Unauthorised privileged diagnostic or SOVD command alters software, calibration or safety state | UN R155 [2025/5] Annex 5 threats 12.1–12.4, 13.1; ISO 14229-1:2026; ISO 17978-1:2026 | CAL4 *(assumption)* / ASIL-D *(illustrative)* | `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-003`, `REQ-SVD-DIAG-005` |
| `HAZ-SVD-002` | Update activation while moving, or drive-away permitted during unsafe installation | UN R156 `7.2.2.1.3`, `7.2.2.3`; ISO 26262 HARA *(assumption)* | ASIL-D *(illustrative)*, FTTI <= 500 ms *(illustrative)* | `REQ-SVD-FUN-003`, `REQ-SVD-SAFE-001`, `REQ-SVD-SAFE-002`, `REQ-SVD-IF-002` |
| `HAZ-SVD-003` | DoIP flood, mDNS storm, spoofed SecOC MAC or IDS storm blocks diagnostic recovery or rollback | UN R155 Annex 5 threats 13.1, 18.3, 21.1; ITU-T X.1375 | SEC / availability of safe state | `REQ-SVD-PERF-002`, `REQ-SVD-PERF-003`, `REQ-SVD-SEC-005`, `REQ-SVD-SAFE-004` |
| `HAZ-SVD-004` | Forged, tampered or downgraded package accepted via compromised gateway or signing key | UN R155 Annex 5 M16/M11; ISO/SAE 21434 [RQ-09-03] | CAL4 *(assumption)* | `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003` |
| `HAZ-SVD-005` | 01-series registered vehicle updated without a dedicated RXSWIN for every assessed approval | UN R156 01 series `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 | QM / High regulatory | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`, `REQ-SVD-CFG-002` |
| `HAZ-SVD-006` | Power loss or 12 V brownout during inactive-slot write produces unbootable target | UN R156 `7.2.2.1.1`, `7.2.2.1.2`; ISO 16750-2 | ASIL-D *(illustrative)* | `REQ-SVD-SAFE-005`, `REQ-SVD-ENV-001`, `REQ-SVD-ENV-003`, `REQ-SVD-FUN-005` |
| `HAZ-SVD-007` | Diagnostic, SOVD or IDS traffic starves safety-plane heartbeat or EDR capture | ISO 26262-9 Clause 7 freedom from interference; DFA | ASIL-B(D) decomposed requirement *(assumption)* | `REQ-SVD-SAFE-003`, `REQ-SVD-PERF-001`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-004` |
| `HAZ-SVD-008` | Extended campaign or diagnostic session drains 12 V battery or exceeds thermal headroom | UN R156 `7.2.2.1.2`; ISO 16750-4; UN R10 | QM / High | `REQ-SVD-ENV-001`, `REQ-SVD-ENV-002`, `REQ-SVD-ENV-005`, `REQ-SVD-PERF-004` |

---

## 5. Mandatory Requirement Catalogue (All 8 Types, `REQ-SVD-*`)

### 5.1 Functional Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-FUN-001` | `ECU-SY-OTA` and `ECU-D8-SOVD` shall reject any campaign offer for a registered UN R156 01-series vehicle unless `SWC-SVD-RXSWIN` holds a dedicated, integrity-protected RXSWIN for every Regulation X type approval assessed by the SUMS process (`7.1.1.3`, `7.1.4`), logging the precheck with `ECU-SY-PKI` anchor evidence before package transfer. | P1 | Functional / QM regulatory | `ATP-SVD-FUN-001` |
| `REQ-SVD-FUN-002` | `ECU-D8-SOVD` shall publish self-describing SOVD capability, data, fault, operation and mode resources derived from DEXT `DiagnosticDataElements`/`compuMethod`, and translate Classic ECU requests through `ECU-SY-DCM` / `ECU-NW-DIAG` without requiring client-side ODX. | P1 | Functional / QM + SEC | `ATP-SVD-FUN-002` |
| `REQ-SVD-FUN-003` | `ECU-SY-OTA` (V-UCM) shall gate download and commit on a unanimous E2E-protected precondition vote from `ECU-SY-VHM`, `ECU-EN-IBS` and the safety plane: standstill, parking brake *(assumption)*, battery state of charge >= 30 % *(illustrative)*, supply above calibrated floor *(illustrative: 11.5 V)*, thermal window, free inactive slot and no active safety fault. | P1 | Functional / ASIL-B(D) *(assumption)* | `ATP-SVD-FUN-003` |
| `REQ-SVD-FUN-004` | `ECU-SY-OTA` and per-host `ECU-SY-UCM` shall verify signed manifests, image digests and HSM-monotonic anti-rollback counters via `ECU-SY-HSM` and `ECU-SY-PKI` at both orchestrator and target, allowing downgrade only with an explicit SUMS/CSMS authorised recovery record. | P1 | Functional / ASIL-B / SEC | `ATP-SVD-FUN-004` |
| `REQ-SVD-FUN-005` | `ECU-NW-DIAG` and `ECU-NW-CGW` shall route DoIP/UDS frames only to canonical targets in the signed consistency set, suppress programming frames to non-targets, and trigger coordinated `kCancelling`/`kRollingBack` plus safe-state fallback on interruption, exhausted boot retries *(illustrative: 3)* or energy loss. | P1 | Functional / ASIL-D *(illustrative)* | `ATP-SVD-FUN-005` |

### 5.2 Performance and Timing Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-PERF-001` | SOVD request processing after TLS setup shall meet the calibrated dispatch budget *(illustrative: <= 250 ms)* with mDNS/TLS setup <= 2 s *(assumption)*, OAuth/proximity check <= 3 ms, URI entity routing <= 1 ms, DEXT-to-JSON serialisation <= 20 ms and <= 5 % AP CPU *(assumption)*, without increasing safety-plane heartbeat jitter. | P2 | Performance / QM + ASIL-B(D) *(assumption)* | `ATP-SVD-PERF-001` |
| `REQ-SVD-PERF-002` | DoIP routing activation, `0xE0` secured activation and UDS dispatch shall meet calibrated P2/P2* timing *(illustrative: P2 50 ms, P2* 5000 ms)* under concurrent diagnostic and OTA traffic, with firewall DPI adding <= 5 ms *(illustrative)* per routed frame. | P2 | Performance / ASIL-D gateway *(illustrative)* | `ATP-SVD-PERF-002` |
| `REQ-SVD-PERF-003` | `ECU-SY-SEC` and `ECU-NW-FW` shall detect and rate-limit SecOC freshness, MACsec, mDNS and DoIP activation floods within <= 10 ms local detection *(assumption)* and forward QSEv store-and-forward within <= 15 min *(assumption)* while preserving the rollback safe allow path. | P1 | Performance / SEC | `ATP-SVD-PERF-003` |
| `REQ-SVD-PERF-004` | `ECU-SY-OTA` rollback watchdog shall detect a stalled activation or boot confirmation within its supervision window *(illustrative: 500 ms drive-inhibit reaction FTTI)* and invoke slot fallback or safe state without backend connectivity. | P1 | Performance / ASIL-D *(illustrative)* | `ATP-SVD-PERF-004` |
| `REQ-SVD-PERF-005` | Concurrent SOVD, DoIP, OTA and IdsR traffic shall leave >= 40 % *(illustrative)* spare Ethernet backbone capacity and support <= 8 concurrent SOVD sessions *(assumption)* with bounded JSON buffer *(assumption: 16 384 B)*. | P2 | Performance / QM + SEC | `ATP-SVD-PERF-005` |

### 5.3 Safety Requirements (ISO 26262)

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-SAFE-001` | **Safety Goal:** no SOVD, DoIP/UDS, firewall, IDS or OTA campaign operation shall lead to unsafe driving, unintended drive-away or hazardous loss of safety-relevant functions; FTTI <= 500 ms *(illustrative pending OEM HARA)*. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-SVD-SAFE-001` |
| `REQ-SVD-SAFE-002` | **Technical Safety Requirement:** activation shall occur only after a verified vehicle safe state and energy reserve from E2E-protected inputs; if any consistency-set target fails health checks, all activated clusters shall roll back or the vehicle shall enter a safe state. | P1 | Safety / ASIL-D / ASIL-B(D) decomposed *(assumption)* | `ATP-SVD-SAFE-002` |
| `REQ-SVD-SAFE-003` | **Freedom from Interference:** `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-DIAG`, `ECU-NW-FW` and `ECU-NW-CGW` shall have no write access to safety-plane actuator outputs or `ECU-SY-SAFE` state; MPU/MMU partitioning, scheduling budgets and ISO 26262-9 Clause 7 dependent failure analysis shall evidence coexistence. | P1 | Safety / ASIL-D supporting *(assumption)* | `ATP-SVD-SAFE-003` |
| `REQ-SVD-SAFE-004` | **Fail-Closed Diagnostics:** on any failed TLS handshake, OAuth token validation, `SovdProximityChallenge`, `0x29` APCE/ACR or `0x27` seed-key, DoIP `0xE0`/TLS gate, SecOC/MACsec check, firewall DPI rule or IdsM QSEv policy, the affected diagnostic or update request shall be denied with read-only RXSWIN preserved and the rollback safe allow path unblocked. | P1 | Safety + Security / ASIL-B(D) *(assumption)* + CAL4 *(assumption)* | `ATP-SVD-SAFE-004` |
| `REQ-SVD-SAFE-005` | Slot-state metadata shall be stored dual-inverted with active/pending markers and bounded boot-attempt counters *(illustrative: 3)*; a torn, invalid or counter-exhausted slot shall select the known-good previous slot and latch a timestamped `ECU-SY-EDR` event. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-SVD-SAFE-005` |

### 5.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement Statement | Priority | Type / CAL | Verification |
|---|---|---|---|---|
| `REQ-SVD-SEC-001` | All campaign packages shall be authenticated end to end by signature and digest verification in `ECU-SY-OTA` and each target `ECU-SY-HSM`/`ECU-SY-BOOT` chain, implementing UN R155 [2025/5] Annex 5 M16 against threats 12.1–12.4 and ISO/SAE 21434 [RQ-09-03]. | P1 | Security / CAL4 *(assumption)* | `ATP-SVD-SEC-001` |
| `REQ-SVD-SEC-002` | `ECU-SY-HSM` monotonic non-exportable counters shall prevent downgrade of any updated software cluster; an authorised recovery downgrade shall require a SUMS/CSMS approval token and generate a QSEv with gPTP sync status. | P1 | Security / CAL4 *(assumption)* | `ATP-SVD-SEC-002` |
| `REQ-SVD-SEC-003` | The per-approval RXSWIN-to-approval register in `SWC-SVD-RXSWIN` shall be integrity protected against unauthorised manipulation (UN R156 01-series Annex 1), and RXSWIN updates shall be signed and verified against `ECU-SY-PKI` trust anchors. | P1 | Security / CAL3 *(assumption)* | `ATP-SVD-SEC-003` |
| `REQ-SVD-SEC-004` | `ECU-D8-SOVD` shall enforce TLS per `SovdModuleInstantiation.securePropsForTcp`, OAuth 2.0 role resolution via `SovdAuthorization` derived from `0x29` DEXT `DiagnosticAuthRoles`, and `SovdProximityChallenge` proof for privileged methods; UDS `0x29` APCE/ACR shall be preferred over a hardened `0x27` HMAC-SHA256 fallback *(assumption)*. | P1 | Security / CAL4 *(assumption)* | `ATP-SVD-SEC-004` |
| `REQ-SVD-SEC-005` | `ECU-SY-SEC` and `ECU-NW-FW` shall implement distributed security sensors with AUTOSAR IdsM SEv-to-QSEv filter chains (8-byte Event Frame; recommended max 16 kByte per QSEv) feeding `Sem`/`Dem`/`IdsR` and `ECU-SY-VHM`, deny-by-default stateless/stateful/DPI firewall rules, SecOC Profile 1 (`24Bit-CMAC-8Bit-FV` *(assumption)*) and MACsec GCM-AES-128/256 with >= 2 SAs for hitless SAK rotation. | P1 | Security / CAL3 *(assumption)* | `ATP-SVD-SEC-005` |

### 5.5 Diagnostics Requirements (SOVD / UDS ISO 14229-1 / DoIP ISO 13400-2)

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-DIAG-001` | `ECU-D8-SOVD`, `ECU-SY-OTA` and `ECU-SY-VHM` shall expose per-approval RXSWIN, installed software versions, integrity validation data and campaign history via UDS `0x22` DID on OBD/DoIP and via SOVD data/faults operations, satisfying UN R156 `7.2.1.2` and 01-series Annex 1 readability evidence. | P1 | Diagnostics / QM regulatory | `ATP-SVD-DIAG-001` |
| `REQ-SVD-DIAG-002` | `ECU-NW-DIAG` shall configure DoIP ISO 13400-2:2025 UDP 13400 discovery, TCP 13400 unsecured transport and **optional** TLS 3496 routing activation (`0x0005`, `0x0006`, `0xE0` central security, diagnostic message `0x8001`) explicitly per variant; TLS and the DoIP entity firewall are optional in the standard and shall never be assumed active by default. | P1 | Diagnostics / ASIL-B *(illustrative)* + SEC | `ATP-SVD-DIAG-002` |
| `REQ-SVD-DIAG-003` | UDS `0x27` SecurityAccess and `0x29` Authentication (ISO 14229-1:2026 Edition 4) shall remain distinct services: `0x29` APCE/ACR for DoIP/OTA paths with optional `0x84` secured data transmission, hardened `0x27` fallback *(assumption)* for legacy tools; `0x10`, `0x28` and `0x85` shall map to AUTOSAR UCM `kVerifying`/`kActivated`/`kRollingBack`/`kRollingBackFailed` and restore `0x28 01`/`0x85 01`. | P1 | Diagnostics / ASIL-B *(illustrative)* + SEC | `ATP-SVD-DIAG-003` |
| `REQ-SVD-DIAG-004` | Interrupted or failed updates and denied diagnostic attempts shall remain diagnosable without deleting event logs: own-event DFCs, `ECU-SY-DEM` DTC/freeze-frame and `ECU-SY-EDR` rollback evidence shall be timestamped, gPTP sync-status-tagged and protected against unauthorised deletion or manipulation (UN R155 Annex 5 threat 21.1). | P1 | Diagnostics / ASIL-B / SEC | `ATP-SVD-DIAG-004` |
| `REQ-SVD-DIAG-005` | `ECU-D8-SOVD` shall return HTTP 401 with `error_code` `insufficient-access-rights` on failed access-right verification (`SWS_DM_01376`) and UDS NRC `0x21` on SOVD lock contention (`SWS_DM_01375`), and shall never fabricate target-ECU DTCs. | P2 | Diagnostics / QM + SEC | `ATP-SVD-DIAG-005` |

### 5.6 Configuration and Variant Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-CFG-001` | Each A/B host (`HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` where targeted) shall reserve two independently verifiable slots plus storage margin *(assumption: >= 2x active image size)* with a signed configuration record binding partition layout to variant coding. | P1 | Configuration / ASIL-B(D) *(assumption)* | `ATP-SVD-CFG-001` |
| `REQ-SVD-CFG-002` | A signed vehicle package shall carry variant identifier (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`), VIN/configuration applicability, consistency set and RXSWIN-to-approval mapping; mismatched configuration shall be rejected before download. | P1 | Configuration / QM regulatory | `ATP-SVD-CFG-002` |
| `REQ-SVD-CFG-003` | Per-variant calibration shall pin DoIP TLS 3496 / `0xE0` enablement, `0x29` APCE vs `0x27` fallback, SOVD trusted VLAN and mDNS rate cap *(assumption: <= 4 replies/s)*, OAuth role-to-`0x29` permission matrix, SecOC/MACsec profile and IDS SEv-to-QSEv filter chains *(all numeric values assumption pending OEM CSMS/SUMS freeze)*. | P2 | Configuration / QM + SEC | `ATP-SVD-CFG-003` |
| `REQ-SVD-CFG-004` | `VAR-CVAN-001` may use reduced campaign and IDS scope *(assumption)* while `VAR-PSUV-001` carries full SOVD and SIEM scope; in every variant A/B rollback or safe-state fallback, fail-closed diagnostics and RXSWIN readability shall remain mandatory. | P2 | Configuration / QM regulatory | `ATP-SVD-CFG-004` |
| `REQ-SVD-CFG-005` | `ECU-D8-SOVD` shall restrict its baseline to AUTOSAR AP R25-11 supported SOVD resources/modes, recording the ASAM SOVD 1.1 / ISO 17978-3:2026 feature delta (`area`/`app`/`function` entities, custom modes/capabilities, `symptom` attribute) as an open calibration item pending R26-11 conformance evidence. | P2 | Configuration / QM | `ATP-SVD-CFG-005` |

### 5.7 Interface Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-IF-001` | `ECU-D8-SOVD` shall expose HTTPS/TLS SOVD plus DNS-SD/mDNS (`_sovd._tcp` *(assumption)*) and delegate Classic diagnostic operations to `ECU-SY-DCM` and transport routing to `ECU-NW-DIAG`; AUTOSAR AP DM does not implement the DoIP gateway, so no second DoIP stack shall be allocated to `ECU-D8-SOVD`. | P1 | Interface / QM + SEC | `ATP-SVD-IF-001` |
| `REQ-SVD-IF-002` | Precondition and safe-state signals (standstill, parking brake, energy reserve, thermal headroom, safety fault) shall carry AUTOSAR E2E CRC, sequence counter and DataID protection with freshness timeout *(illustrative: 100 ms)*; a failed E2E check shall defer activation and set a Dem event. | P1 | Interface / ASIL-D *(illustrative)* | `ATP-SVD-IF-002` |
| `REQ-SVD-IF-003` | `ECU-SY-HSM` shall provide a PKCS#11-like internal API for signature verification, hash, monotonic counter read/increment and secure-boot measurement to `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-PKI`, `ECU-SY-SEC`, `ECU-D8-SOVD` and zone bootloaders; private keys shall never leave HSM boundaries. | P1 | Interface / SEC | `ATP-SVD-IF-003` |
| `REQ-SVD-IF-004` | Gateway-routed UDS frames across CAN FD and Ethernet shall preserve E2E/SecOC protection with explicit byte order and signal-to-service translation in `ECU-NW-CGW`; MACsec-protected Ethernet hops shall maintain >= 2 SAs for key rotation without traffic interruption. | P1 | Interface / ASIL-D *(illustrative)* + SEC | `ATP-SVD-IF-004` |
| `REQ-SVD-IF-005` | SOVD status, RXSWIN, DFC/fault evidence and campaign outcome shall be published over SOVD data/faults/update APIs and SOME/IP to `ECU-SY-VHM` and HMI, with OAuth/role and proximity authorization gating privileged operations. | P2 | Interface / QM + SEC | `ATP-SVD-IF-005` |

### 5.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-SVD-ENV-001` | `ECU-EN-IBS`, `ECU-EN-EFUSE` and keep-awake supply shall provide sufficient energy to complete download, verification, flash, activation and recovery including rollback (UN R156 `7.2.2.1.2`); voltage gate thresholds and hysteresis are *(illustrative: 11.5 V activate floor, 10.8 V abort floor)* pending OEM battery validation. | P1 | Environmental / Power / ASIL-D supporting *(assumption)* | `ATP-SVD-ENV-001` |
| `REQ-SVD-ENV-002` | During download and installation, additional host power *(illustrative: 5–15 W across active HPC and ZCU targets)* and thermal headroom shall be reserved so ISO 16750-4 derating or UN R10 EMC disturbance cannot interrupt an active slot write without triggering the rollback watchdog. | P2 | Environmental / EMC / Thermal / QM + ASIL-B(D) *(assumption)* | `ATP-SVD-ENV-002` |
| `REQ-SVD-ENV-003` | Updated hosts and diagnostic interfaces shall survive ISO 16750-2 supply transients, ISO 16750-4 temperature cycling and UN R10 EMC immunity in both active and inactive A/B states, with power-fail supervision resetting a stalled flash or activation step into the known-good slot. | P2 | Environmental / EMC / ASIL-D *(illustrative)* | `ATP-SVD-ENV-003` |
| `REQ-SVD-ENV-004` | Under low-voltage or thermal stress, `ECU-D8-SOVD` and `ECU-SY-SEC` shall shed non-safety SOVD workers and non-essential QSEv correlation while preserving `ECU-SY-SAFE` heartbeat and the rollback safe allow path. | P1 | Environmental / Power / ASIL-B(D) *(assumption)* | `ATP-SVD-ENV-004` |
| `REQ-SVD-ENV-005` | Deferred campaigns and quiescent SOVD/mDNS/IDS services shall respect the variant sleep-current budget *(assumption pending OEM measurement)* and wake only on calibrated triggers without waking safety-plane actuators. | P2 | Environmental / Power / QM | `ATP-SVD-ENV-005` |

---

## 6. Acceptance Criteria (`ATP-SVD-*`)

| ID | Acceptance Criterion | Verifies | Method |
|---|---|---|---|
| `ATP-SVD-FUN-001` | Campaign offer with any assessed approval lacking a dedicated RXSWIN is rejected before transfer with logged reason; complete register accepted | `REQ-SVD-FUN-001` | HIL + SUMS register audit |
| `ATP-SVD-FUN-002` | SOVD capability/data/faults JSON is self-describing via DEXT; Classic resource translation returns correct UDS result without client ODX | `REQ-SVD-FUN-002` | SOVD conformance bench |
| `ATP-SVD-FUN-003` | Unanimous E2E precondition vote blocks activation on standstill, energy, thermal, slot or safety-fault failure with Dem event | `REQ-SVD-FUN-003` | HIL fault injection |
| `ATP-SVD-FUN-004` | Tampered manifest/image/downgrade rejected at orchestrator and target; authorised recovery token accepted with QSEv | `REQ-SVD-FUN-004` | Negative security HIL |
| `ATP-SVD-FUN-005` | Non-targets receive no programming frames; interrupted activation rolls back consistency set or enters safe state | `REQ-SVD-FUN-005` | Multi-ECU bus trace + power cut |
| `ATP-SVD-PERF-001` | SOVD post-TLS dispatch <= 250 ms *(illustrative)*, CPU <= 5 % *(assumption)*, safety heartbeat jitter unchanged | `REQ-SVD-PERF-001` | Timing + load bench |
| `ATP-SVD-PERF-002` | P2/P2* bounds met under concurrent OTA + diagnostics; DPI overhead <= 5 ms *(illustrative)* | `REQ-SVD-PERF-002` | Gateway load test |
| `ATP-SVD-PERF-003` | Flood detection <= 10 ms *(assumption)*, QSEv store-and-forward <= 15 min *(assumption)*, rollback path available | `REQ-SVD-PERF-003` | Flood pentest + IDS timing |
| `ATP-SVD-PERF-004` | Stalled activation or boot confirmation escalates within 500 ms *(illustrative)* with no backend dependency | `REQ-SVD-PERF-004` | Watchdog injection |
| `ATP-SVD-PERF-005` | Backbone spare capacity >= 40 % *(illustrative)*, <= 8 SOVD sessions *(assumption)*, JSON buffer bounded | `REQ-SVD-PERF-005` | Concurrency stress bench |
| `ATP-SVD-SAFE-001` | No unsafe driving or loss of safety function during diagnostic, IDS or campaign fault injection; FTTI <= 500 ms *(illustrative)* | `REQ-SVD-SAFE-001` | Vehicle HIL + HARA/FTA |
| `ATP-SVD-SAFE-002` | Any failing consistency-set target causes coordinated rollback or safe state | `REQ-SVD-SAFE-002` | Multi-target HIL |
| `ATP-SVD-SAFE-003` | MPU/MMU audit and DFA show zero SOVD/OTA/IDS write path to safety-plane actuator outputs | `REQ-SVD-SAFE-003` | Static map audit + DFA review |
| `ATP-SVD-SAFE-004` | Every TLS/OAuth/proximity/`0x29`/`0x27`/`0xE0`/SecOC/MACsec/DPI failure denies privileged op, keeps RXSWIN read-only and rollback allow path | `REQ-SVD-SAFE-004` | Fail-closed negative matrix |
| `ATP-SVD-SAFE-005` | Dual-inverted slot bit-flip, torn metadata and retry exhaustion select known-good slot and latch EDR event | `REQ-SVD-SAFE-005` | Unit + power-cut bench |
| `ATP-SVD-SEC-001` | Signature and digest verified at orchestrator and target; failure blocks activation | `REQ-SVD-SEC-001` | Tampered-package negative test |
| `ATP-SVD-SEC-002` | Monotonic counter blocks downgrade; authorised recovery requires recorded token and emits QSEv | `REQ-SVD-SEC-002` | Downgrade + recovery test |
| `ATP-SVD-SEC-003` | RXSWIN register tamper detected; SUMS-signed update verified against `ECU-SY-PKI` anchor | `REQ-SVD-SEC-003` | Tamper test + PKI audit |
| `ATP-SVD-SEC-004` | SOVD TLS + OAuth + proximity enforced; `0x29` APCE accepted; `0x27` fallback only where calibrated; failures HTTP 401 / NRC | `REQ-SVD-SEC-004` | Auth conformance + pentest |
| `ATP-SVD-SEC-005` | IdsM SEv-to-QSEv, firewall DPI allow/deny, SecOC Profile 1 and MACsec >= 2 SAs verified with hitless SAK rotation | `REQ-SVD-SEC-005` | Protocol + firewall/IDS bench |
| `ATP-SVD-DIAG-001` | RXSWIN, versions, integrity data and history readable via UDS `0x22` DID on OBD/DoIP and SOVD data/faults | `REQ-SVD-DIAG-001` | Tester + SOVD conformance |
| `ATP-SVD-DIAG-002` | DoIP UDP 13400, TCP 13400, optional TLS 3496 and `0xE0` activation explicitly configured and tested per variant | `REQ-SVD-DIAG-002` | DoIP conformance test |
| `ATP-SVD-DIAG-003` | `0x27` and `0x29` behave as distinct services; `0x10`/`0x28`/`0x85` map to UCM states and restore after programming | `REQ-SVD-DIAG-003` | Diagnostic integration bench |
| `ATP-SVD-DIAG-004` | Own-event DFC, Dem DTC/freeze-frame and EDR evidence retained with gPTP sync status and deletion protection | `REQ-SVD-DIAG-004` | Evidence integrity audit |
| `ATP-SVD-DIAG-005` | HTTP 401 `insufficient-access-rights` and UDS NRC `0x21` returned deterministically; no fabricated target DTC | `REQ-SVD-DIAG-005` | Negative SOVD/UDS test |
| `ATP-SVD-CFG-001` | A/B storage margin and signed partition layout match variant coding on every targeted host | `REQ-SVD-CFG-001` | Flash-map inspection |
| `ATP-SVD-CFG-002` | Variant/VIN/consistency-set/RXSWIN mismatch rejected before package transfer | `REQ-SVD-CFG-002` | Manifest negative test |
| `ATP-SVD-CFG-003` | Variant calibration pins DoIP TLS/`0xE0`, `0x29`/`0x27`, VLAN/rate cap, SecOC/MACsec and IDS rulesets | `REQ-SVD-CFG-003` | Configuration audit |
| `ATP-SVD-CFG-004` | Reduced-scope variant retains rollback, fail-closed diagnostics and RXSWIN readability | `REQ-SVD-CFG-004` | Variant matrix HIL |
| `ATP-SVD-CFG-005` | SOVD capability catalogue restricted to R25-11 supported resources; 1.1 delta logged as calibration gap | `REQ-SVD-CFG-005` | Conformance gap ledger |
| `ATP-SVD-IF-001` | SOVD HTTPS/mDNS endpoint delegates Classic operations to `ECU-SY-DCM` and DoIP routing to `ECU-NW-DIAG`; no AP DM DoIP gateway | `REQ-SVD-IF-001` | Interface inspection + trace |
| `ATP-SVD-IF-002` | E2E CRC/counter/DataID and freshness timeout reject stale precondition signals with Dem event | `REQ-SVD-IF-002` | E2E fault injection |
| `ATP-SVD-IF-003` | HSM internal API serves all consumers; private keys non-exportable | `REQ-SVD-IF-003` | HSM API + custody audit |
| `ATP-SVD-IF-004` | SecOC/MACsec protection, byte order and S2S translation verified; >= 2 SAs maintain traffic during SAK rotation | `REQ-SVD-IF-004` | Bus trace + rotation test |
| `ATP-SVD-IF-005` | SOVD/SOME/IP status and RXSWIN reach `ECU-SY-VHM` and HMI only under role/proximity gate | `REQ-SVD-IF-005` | Authorization test |
| `ATP-SVD-ENV-001` | Energy budget covers full campaign plus recovery; low-voltage injection defers or aborts without unbootable target | `REQ-SVD-ENV-001` | Voltage-profile bench + HIL |
| `ATP-SVD-ENV-002` | Additional host power and thermal headroom maintained; derating or EMC disturbance triggers safe abort/rollback | `REQ-SVD-ENV-002` | Thermal chamber + EMC |
| `ATP-SVD-ENV-003` | ISO 16750-2/4 and UN R10 pass in both A/B states; power-fail supervisor resets stalled step | `REQ-SVD-ENV-003` | Environmental + power-fail bench |
| `ATP-SVD-ENV-004` | Load shedding under stress preserves safety heartbeat and rollback allow path | `REQ-SVD-ENV-004` | Stress + HIL |
| `ATP-SVD-ENV-005` | Deferred campaign quiescent current within calibrated sleep budget *(assumption)*, no actuator wake | `REQ-SVD-ENV-005` | Sleep-current bench |

---

## 7. Status Gates and `Implements` Directives (spec-kit-v-model v0.7.2)

| V-Model Artifact | Work Product IDs | Gate Status | Directive |
|---|---|---|---|
| Requirements (`SWE.1`) | `REQ-SVD-*` (40), `HAZ-SVD-*` (8), `UC-SVD-*` (12) | **Status**: Approved | `**Implements**: SYS-SVD-001..010, REQ-SVD-*` |
| Acceptance (`ATP`) | `ATP-SVD-*` (40) | **Status**: Approved | `**Implements**: REQ-SVD-*` |
| System requirements (`SYS.1`) | `SYS-SVD-001..005` | **Status**: Approved | `**Implements**: DOM-SVD-001..004, REQ-SVD-FUN-*, REQ-SVD-SAFE-*, REQ-SVD-DIAG-*` |
| System architecture (`SYS.2`) | `SYS-SVD-006..010` | **Status**: Approved | `**Implements**: SYS-SVD-001..005, REQ-SVD-SEC-*, REQ-SVD-IF-*, REQ-SVD-CFG-*` |
| Hazard analysis | `HAZ-SVD-001..008` | **Status**: Approved | `**Implements**: REQ-SVD-SAFE-*, REQ-SVD-SEC-*, REQ-SVD-ENV-001` |
| Hardware / software architecture (`HWE`/`SWE.2`) | `ARCH-SVD-001..010`, 7 `SWC-SVD-*` | **Status**: Approved | `**Implements**: SYS-SVD-*, REQ-SVD-IF-*, REQ-SVD-CFG-*` |
| System test (`STP`) | `STP-SVD-001..008` | **Status**: Approved | `**Implements**: ATP-SVD-*, SYS-SVD-*` |
| Module design (`SWE.3`) | `MOD-SVD-004..008` | **Status**: Approved | `**Implements**: ARCH-SVD-*, MOD-SVD-001..003, REQ-SVD-*` |
| Code-level design (`SWE.4`) | `MOD-SVD-009..010` | **Status**: Approved | `**Implements**: MOD-SVD-004..008, REQ-SVD-SAFE-004, REQ-SVD-SAFE-005, REQ-SVD-SEC-001` |
| Integration test (`ITP`) | `ITP-SVD-001..008` | **Status**: Approved | `**Implements**: ATP-SVD-*, ARCH-SVD-*` |
| Unit test (`UTP`) | `UTP-SVD-001..008` | **Status**: Approved | `**Implements**: ATP-SVD-*, MOD-SVD-*` |
| Traceability | [traceability-matrix.md](traceability-matrix.md) | **Status**: Approved | `**Implements**: REQ-SVD-* -> ATP-SVD-* / STP-SVD-* / ITP-SVD-* / UTP-SVD-* -> SYS/HWE/SWC -> canonical ECU ID` |

Implementation tasks in [tasks.md](tasks.md) carry explicit `Implements:` directives citing parent `SYS-SVD-*`, `ARCH-SVD-*`, `MOD-SVD-*` and `REQ-SVD-*` IDs; every cited upstream ID is defined in [traceability-matrix.md](traceability-matrix.md).

---

## 8. Working Concept Summary (7 Steps)

1. **Offer & RXSWIN precheck** — `ECU-SY-OTA` and `ECU-D8-SOVD` verify the SUMS-signed per-approval RXSWIN map in `SWC-SVD-RXSWIN` against `ECU-SY-PKI` anchors before any package byte is transferred (UN R156 01 `7.1.1.3`/`7.1.4`, `UC-SVD-001`).
2. **Fail-closed diagnostic admission** — SOVD TLS/OAuth/proximity and DoIP UDP/TCP/optional TLS 3496 with `0xE0` and `0x29` APCE (or calibrated `0x27` fallback) gate every privileged request; any failure denies with read-only RXSWIN preserved (`UC-SVD-002`, `UC-SVD-004`, `UC-SVD-005`).
3. **Self-describing diagnostics & translation** — `ECU-D8-SOVD` serves DEXT-derived JSON capability/data/fault resources and delegates Classic UDS operations to `ECU-SY-DCM` / `ECU-NW-DIAG` with fail-closed read-only fallback on timeout (`UC-SVD-003`, `UC-SVD-006`).
4. **Security gating & correlation** — `ECU-NW-FW`, `ECU-NW-CGW` and `ECU-SY-SEC` enforce deny-by-default firewall DPI, SecOC/MACsec and distributed IdsM SEv-to-QSEv filter chains feeding `ECU-SY-VHM` and SOC upload while preserving the rollback allow path (`UC-SVD-008`).
5. **Campaign verification & staging** — `ECU-SY-OTA` (V-UCM) checks unanimous E2E safe-state/energy/thermal votes from `ECU-SY-VHM`, verifies signature/digest/monotonic counters via `ECU-SY-HSM`, and stages only into inactive A/B slots via `ECU-SY-UCM` (`UC-SVD-007`).
6. **Atomic activation & rollback** — all consistency-set targets confirm health before commit; `kCancelling`/`kRollingBack` and the rollback watchdog restore the previous version or safe state within one power cycle with EDR/Dem/QSEv evidence (`UC-SVD-009`, `UC-SVD-011`).
7. **Evidence & calibration closure** — RXSWIN, versions, DFC/DTC, freeze-frame and gPTP-synchronised QSEv evidence are exposed via UDS DID and SOVD; variant calibrations and the AP R25-11 SOVD 1.1 capability delta are tracked in [Reality Cross-Check](#reality-cross-check) and [plan.md](plan.md) (`UC-SVD-010`, `UC-SVD-012`).

---

## Reality Cross-Check

| Claim / design choice | Primary-source reality | Verdict / calibration action |
|---|---|---|
| SOVD API and AUTOSAR Diagnostic Manager | ISO 17978-1/-2/-3:2026 are the SOVD ISO series (2026); AUTOSAR AP R25-11 `SWS_DM_01369`–`01376` mandates SOVD Server, DNS-SD/mDNS (`01370`), TLS (`01371`), NRC `0x21` lock (`01375`) and HTTP 401 `insufficient-access-rights` (`01376`). AP DM explicitly does **not** implement the DoIP gateway (§4.1.2). | Supported; `REQ-SVD-IF-001`, `REQ-SVD-DIAG-005`. ISO catalogue pages returned HTTP 403 during this run; AUTOSAR AP R25-11 `AUTOSAR_AP_EXP_SOVD.pdf` and `AUTOSAR_AP_SWS_Diagnostics.pdf` were retrieved and indexed via `ctx_index` (2 websearch attempts returned HTTP 429 and were replaced by primary-source indexing). |
| ASAM SOVD 1.1 / ISO 17978-3:2026 support | AUTOSAR AP R25-11 SWS Diagnostics §4.1.3 states SOVD 1.1 / ISO 17978-3:2026 is "not yet (fully) supported": `area`/`app`/`function` entities, custom modes/capabilities and `symptom` attribute unsupported; locks only on Software Cluster subcomponent level. | Open calibration gap (`REQ-SVD-CFG-005`); baseline restricted to R25-11 supported resources pending R26-11 conformance evidence. |
| `0x27` SecurityAccess vs `0x29` Authentication | `0x29` APCE/ACR introduced in ISO 14229-1:2020 and retained in ISO 14229-1:2026 Edition 4 (published 2026-06-05); `0x27` remains standard and dominates fielded ECUs. SOVD `SovdAuthorization` resolves OAuth roles from DEXT `0x29` roles; no SOVD-to-`0x27` bridge is standardised. | Distinguished in `REQ-SVD-DIAG-003`/`REQ-SVD-SEC-004`; `0x27` HMAC-SHA256 fallback is explicitly *(assumption)* and calibration-gated. |
| DoIP TLS 3496 and `0xE0` | ISO 13400-2:2025 classifies TLS on TCP 3496 and DoIP entity firewall as **optional**; AUTOSAR DoIP R24-11 offers `DoIPTesterSA` allowlist and `0xE0` secured routing activation with "Further action" `0x10`. | Not assumed enabled by default (`REQ-SVD-DIAG-002`, `REQ-SVD-CFG-003`); explicit variant gate and test required. |
| UN R156 01 series RXSWIN | 01 series in force 2026-06-04; `7.1.1.3` dedicated RXSWIN per UN Regulation X approval, `7.1.4` no update to registered 01-series vehicle without RXSWIN for every assessed approval, `7.2.1.2` retitled RXSWIN requirements, Annex 1 OBD readability and manipulation protection, `13.2`/`13.4` 2028-09-01 / 2030-09-01 original-series transitions. | Supported (`REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`); OEM SUMS approval-to-RXSWIN register remains open calibration. |
| AUTOSAR R26-11 V-UCM and distributed IDS | AUTOSAR AP R26-11 SWS V-UCM (published 2026-12-01) continues the V-UCM/UCM split introduced in R23-11; on-board IDS is distributed (sensors, IdsM SEv-to-QSEv, Sem, IdsR), 8-byte Event Frame, recommended 16 kByte QSEv max. | Supported (`REQ-SVD-FUN-003`, `REQ-SVD-SEC-005`); `ECU-SY-SEC` is correlator/IdsM, not a single sniffing box. |
| Safety decomposition and plane separation | ISO 26262-9:2018 Cl. 5.4.9/Table 1 decomposes **safety requirements only**, not safety goals; hardware metrics retain parent ASIL; Cl. 7 requires dependent failure analysis evidence. | `ASIL-B(D)` rows marked *(assumption)* with mandatory HARA/DFA independence prerequisite (`REQ-SVD-SAFE-003`). |
| Open calibration gaps | HTTPS TCP 443, `_sovd._tcp` mDNS naming, TLS/cipher profile, OAuth issuer/JWKS pinning, trusted VLAN IDs, mDNS rate cap, role-to-`0x29` permission matrix, ODX/DEXT mapping, RXSWIN DID allocation, `0x29`/`0x27` coexistence, DoIP logical-address map, HSM key hierarchy, SecOC/MACsec profile, IDS QSEv schema, EDR thresholds, SIEM schema, ASIL/CAL/FTTI, voltage/power/sleep budgets, ISO 21448:2022 SOTIF interaction, CSMS/SUMS certification evidence. | All are OEM/variant calibration items; no measured production numbers or invented OEM-specific numeric DTCs are asserted. |

---

## References

All sources accessed **2026-12-26**. Standards-body, regulation, RFC and public-documentation URLs only; local-only tooling and internal playbooks are referenced in plain code, never linked.

1. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series draft amendments (`7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26.
2. [UNECE — UN Regulation No. 156, Software updates and Software Update Management System](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-updates-and-software-update-management), accessed 2026-12-26.
3. [EUR-Lex — Commission Implementing Regulation (EU) 2025/5, UN R155 [2025/5] CSMS](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
4. [ISO 17978-1:2026 — SOVD Part 1: General information, definitions, rules and basic principles](https://www.iso.org/standard/85133.html), accessed 2026-12-26.
5. [ISO 17978-2:2026 — SOVD Part 2: Use cases definition](https://www.iso.org/standard/86586.html), accessed 2026-12-26.
6. [ISO 17978-3:2026 — SOVD Part 3: Application programming interface (API)](https://www.iso.org/standard/86587.html), accessed 2026-12-26.
7. [AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (SOVD)](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), accessed 2026-12-26.
8. [AUTOSAR AP R25-11 — Specification of Diagnostics (`SWS_DM_01369`–`SWS_DM_01376`, SOVD 1.1 limitations, DoIP gateway unsupported by DM)](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
9. [AUTOSAR AP R26-11 — Specification of Vehicle Update and Configuration Management (V-UCM)](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
10. [AUTOSAR FO R25-11 — Requirements on Intrusion Detection System](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), accessed 2026-12-26.
11. [AUTOSAR CP R25-11 — Specification of Intrusion Detection System Manager (IdsM)](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf), accessed 2026-12-26.
12. [AUTOSAR CP R24-11 — Specification of Diagnostic over IP (DoIP)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-26.
13. [AUTOSAR CP R24-11 — Specification of Firewall](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf), accessed 2026-12-26.
14. [AUTOSAR CP R24-11 — Specification of Secure Onboard Communication (SecOC)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26.
15. [AUTOSAR FO R25-11 — Requirements on MACsec](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf), accessed 2026-12-26.
16. [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer, Edition 4 (`0x27` vs `0x29`)](https://www.iso.org/standard/87962.html), accessed 2026-12-26.
17. [ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), Part 2](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
18. [ISO 26262-9:2018 — Functional safety, Part 9: ASIL decomposition and dependent failure analysis](https://www.iso.org/standard/68391.html), accessed 2026-12-26.
19. [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/69801.html), accessed 2026-12-26.
20. [ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering](https://www.iso.org/standard/70918.html), accessed 2026-12-26.
21. [ISO 24089:2023 — Road vehicles, Software update engineering](https://www.iso.org/standard/77796.html), accessed 2026-12-26.
22. [ITU-T X.1375 — Guidelines for an intrusion detection system for in-vehicle networks](https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en), accessed 2026-12-26.
23. [IETF RFC 6749 — The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749), accessed 2026-12-26; [RFC 6762 — Multicast DNS](https://www.rfc-editor.org/rfc/rfc6762), accessed 2026-12-26; [RFC 6763 — DNS-Based Service Discovery](https://www.rfc-editor.org/rfc/rfc6763), accessed 2026-12-26.
24. [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md), [D8 web evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [wave1-c-verification.md](../../audits/wave1-c-verification.md), [ECU-D8-SOVD dossier](../../ecus/ecu-d8-sovd.md), [ECU-SY-OTA dossier](../../ecus/ecu-sy-ota.md), [ECU-SY-SEC dossier](../../ecus/ecu-sy-sec.md), [ECU-NW-DIAG dossier](../../ecus/ecu-nw-diag.md), [ECU-NW-FW dossier](../../ecus/ecu-nw-fw.md) — accessed 2026-12-26.
