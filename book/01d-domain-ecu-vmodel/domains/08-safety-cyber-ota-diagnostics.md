# D8 V-Model Domain Specification — Safety, Cybersecurity, OTA & Diagnostics

**Layer:** `01d` living engineering handbook · **Domain:** `D8` · **Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Levels:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [`01d` README](../README.md) · [Canonical 153-ID catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 zonal architecture baseline](../../01c-sdv-zonal-architecture/domains/08-safety-cyber-ota-diagnostics.md) · [Level-chain baseline](../../01c-sdv-zonal-architecture/level-chain.md)  
**Toolchain contract:** GitHub Spec Kit (`specify`) + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gates, `Implements`-directive guard and bidirectional traceability. Local-only tooling is referenced in plain code (`spec-kit-v-model`), never linked.  
**Governing standards:** ISO 26262:2018 (Parts 2–9), ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 (original series in force 2021-01-22 + 01 series in force 2026-06-04), ISO 24089:2023 (+ Amd 1:2024), ISO 14229-1:2020 (introduced UDS `0x29` Authentication; superseded by ISO 14229-1:2026 Edition 4, which retains `0x29`), ISO 13400-2:2025 (DoIP), AUTOSAR CP/AP (DCM, Dem, SecOC, UCM/V-UCM, IdsM/IdsR), ISO 16750 / LV 124 / UN R10.

---

## 1. Scope, Baseline Trace and Design Invariant

This specification derives the complete Spec Kit + V-Model domain contract for all **12 canonical D8 entries** (`ECU-SY-BOOT`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-HSM`, `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-SY-SOC`, `ECU-SY-UCM`, `ECU-SY-VHM`) from vehicle-level intent to module and code-level constructs. It inherits `DOM-SDV-004`, `SYS1-SDV-002`, `SYS2-SDV-003`, `NFR-SDV-001`, `NFR-SDV-004`, `SF-SDV-001`..`SF-SDV-004`, `SEC-SDV-001`..`SEC-SDV-003`, `IF-SDV-003`, `ALG-SDV-004`, `SWE2-SDV-001`, `SWE3-SDV-001`..`SWE3-SDV-003`, `SWE4-SDV-001` and network routes `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-014`, `NET-TOPO-015`, `NET-TOPO-016`.

**Central invariant (freedom from interference, ISO 26262-9 Clause 7 / dependent failure analysis):** the **safety plane** (`ECU-SY-SAFE`, `ECU-SY-EDR`, direct safe-state I/O with independent supply and clock) is strictly separated from the **update, diagnostic and security plane** (`ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-SEC`, `ECU-SY-PKI`, `ECU-SY-SOC`, `ECU-SY-VHM`). A compromised or failed update/security/diagnostic function may only request a diagnostic lock, a zone quarantine or a supervisor decision; it must never assert an actuator output or bypass an ISO 26262 safe-state inhibit. Conversely, a safety fault must be latched in tamper-evident storage and exposed through diagnostics and vehicle health monitoring. This realises `SEC-NET-106`, `HWE-SDV-002`, `HWE-SDV-003` and the ASIL decomposition rule of ISO 26262-9 Table 1: decomposed safety requirements are allocated to sufficiently independent elements, with dependent failure analysis covering common-cause and cascading failures (shared power, clock, bus, key material or software image).

All ASIL, FTTI, latency, power, current, storage, heartbeat and debounce figures not defined by a cited standard are explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA and timing/thermal validation. No OEM-specific numeric DTC is invented here; diagnostic event names are symbolic placeholders to be allocated by the OEM diagnostics authority.

---

## 2. Use-Case Catalogue

| Use-case ID | Name | Actor / Trigger | Canonical D8 participants | Observable outcome | Trace to baseline |
|---|---|---|---|---|---|
| `UC-SY-001` | Secure boot and chain-of-trust | Power-on / reset of any HPC, ZCU or edge host | `ECU-SY-BOOT`, `ECU-SY-HSM`, `ECU-SY-SAFE` | Measured boot verifies signed image and monotonic anti-rollback counter before application start; failed chain selects known-good slot | `SEC-SDV-001`, `NFR-SDV-004`, `SWE2-SDV-001` |
| `UC-SY-002` | Safety supervisor heartbeat and safe-state inhibit | Periodic zone / HPC heartbeat, eFuse trip, bus-guardian fault | `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DEM` | Missed heartbeat or plausibility fault asserts independent safe-state gate and latches evidence | `SF-SDV-001`, `SF-SDV-002`, `SF-SDV-004`, `NFR-SDV-001` |
| `UC-SY-003` | Crash / pre-fault forensic capture | Crash pulse or supervisor latch | `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-SY-VHM` | Write-once tamper-evident snapshot with synchronised timestamp; read-only retrieval in secured session | `SF-SDV-003`, `SWE3-SDV-003` |
| `UC-SY-004` | Authenticated OTA campaign download | Backend signed campaign manifest via connectivity gateway | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-VHM` | Preconditions checked; encrypted chunks staged in inactive A/B slot; active slot untouched | `ALG-SDV-004`, `SEC-SDV-001`, `NET-TOPO-015` |
| `UC-SY-005` | A/B installation, activation and boot confirmation | Campaign verified and vehicle in safe window | `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-SY-BOOT`, `ECU-SY-SAFE` | Inactive slot programmed under programming session; commit flag written; controlled reboot confirms or rolls back within one power cycle | `NFR-SDV-004`, `SEC-SDV-001` |
| `UC-SY-006` | Automatic rollback and campaign failure reporting | Boot confirmation timeout, heartbeat loss or safety fault | `ECU-SY-BOOT`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-VHM` | Known-good slot restored; evidence latched; campaign marked failed without workshop tool | `NFR-SDV-004`, `ALG-SDV-004` |
| `UC-SY-007` | Workshop DoIP/UDS diagnostic routing | External tester routing activation | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM`, ZCU gateway | Allowlisted logical address, UDS session and authentication gates, `0x19` DTC/freeze-frame readout | `IF-SDV-003`, `SEC-SDV-003`, `NET-TOPO-014` |
| `UC-SY-008` | Privileged diagnostic write and actuator routine gating | Tester requests `0x2E` / `0x2F` / `0x10 0x02` | `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-SY-SAFE` | `0x29` Authentication plus standstill/voltage gates required; denial returns NRC `0x33`/`0x34`; no actuator assertion on auth failure | `SEC-SDV-003`, `SEC-NET-106` |
| `UC-SY-009` | Intrusion detection and in-vehicle countermeasure | Spoofed SecOC MAC, MACsec anomaly, DoIP flood, firewall reject | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-SOC`, `ECU-SY-SAFE` | Token-bucket drop, VLAN quarantine request, timestamped event upload; safety allowlist untouched | `SEC-SDV-002`, `SEC-NET-101`..`105` |
| `UC-SY-010` | Certificate enrolment, revocation and key rotation | Revoked certificate, key age limit, backend rotation order | `ECU-SY-PKI`, `ECU-SY-HSM`, `ECU-SY-SOC`, `ECU-SY-OTA` | HSM-protected X.509 lifecycle with monotonic counter; revoked key cannot sign or verify packages | `SEC-SDV-001`..`003`, UN R155 / R156 |
| `UC-SY-011` | Security incident reporting and forensic upload | Detected attack or vulnerability response | `ECU-SY-SOC`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-SY-EDR` | Store-and-forward mTLS SIEM upload with timestamp sync status; evidence export for approval-authority reporting | `SEC-SDV-003`, UN R155 post-production monitoring |
| `UC-SY-012` | Vehicle health aggregation and maintenance reporting | DTC maturity, EDR latch, thermal / 12 V degradation, fleet query | `ECU-SY-VHM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-OTA` | Degradation index and workshop/cloud health report; OTA preconditions suppressed on active safety fault | `SYS2-SDV-003`, `ALG-SDV-004` |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row cites the canonical D8 IDs and baseline chain IDs as single source of truth. Requirement IDs follow `REQ-SY-<TYPE>-NNN` (Spec Kit `REQ` namespace) and link to `ATP` acceptance tests in Section 4.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-FUN-001` | On boot, each host shall verify image signature and monotonic anti-rollback counter via `ECU-SY-HSM` before transferring control; on failure it shall select the last known-good signed slot. | `SYS.2` / `ECU-SY-BOOT`, `ECU-SY-HSM` · `SEC-SDV-001` | ASIL-B / SEC · P1 | `ATP-SY-001`, HIL fault injection on signature and counter regression | `UC-SY-001`, `UC-SY-006` |
| `REQ-SY-FUN-002` | `ECU-SY-SAFE` shall supervise zone/HPC heartbeats, eFuse status and bus-guardian plausibility, and on timeout or plausibility loss shall assert an independent safe-state gate through hard-wired outputs. | `SYS.1` / `ECU-SY-SAFE` · `SF-SDV-001`, `SF-SDV-002` | ASIL-D · P1 | `ATP-SY-002`, fault-injection bench with independent power domain | `UC-SY-002` |
| `REQ-SY-FUN-003` | `ECU-SY-OTA` (AUTOSAR V-UCM vehicle-level campaign coordination) shall gate campaign execution on signed manifest, per-approval RXSWIN presence, A/B inactive slot availability, standstill, parking brake, 12 V state of charge, thermal window and absence of active safety-relevant faults, deferring when any gate fails; `ECU-SY-UCM` (host UCM) shall perform per-ECU `ProcessSwPackage`, `Activate`, `VerifyUpdate`, `Finish` or `Rollback`. | `SYS.2` / `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` · `ALG-SDV-004`, UN R156 01-series `7.1.4` | ASIL-B / SEC · P1 | `ATP-SY-004`, campaign gate matrix HIL | `UC-SY-004`, `UC-SY-005` |
| `REQ-SY-FUN-004` | `ECU-SY-DEM` shall debounce and mature SWC fault reports into DTC/DFC entries with freeze-frame snapshots and healing, and `ECU-SY-DCM` shall expose them through UDS `0x19` without asserting any actuator output. | `SWE.1` / `ECU-SY-DEM`, `ECU-SY-DCM` · `SWE3-SDV-001`, `IF-SDV-003` | ASIL-B · P1 | `ATP-SY-007`, UDS `0x19` conformance test | `UC-SY-007`, `UC-SY-012` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-PERF-001` | `ECU-SY-SAFE` shall detect a supervised heartbeat loss and assert the safe-state gate within the OEM HARA FTTI *(illustrative: heartbeat period 20 ms, three-miss window <= 60 ms, gate assertion <= 20 ms)*. | `SYS.2` / `ECU-SY-SAFE` · `NFR-SDV-001` | ASIL-D · P1 | `ATP-SY-002`, WCET analysis + timing fault injection | `UC-SY-002` |
| `REQ-SY-PERF-002` | A failed boot confirmation after A/B activation shall restore the known-good slot within one power cycle *(illustrative: <= 120 s including boot)* without workshop intervention. | `SYS.1` / `ECU-SY-BOOT`, `ECU-SY-UCM` · `NFR-SDV-004` | ASIL-B · P1 | `ATP-SY-006`, power-cycle rollback test | `UC-SY-006` |
| `REQ-SY-PERF-003` | `ECU-SY-DCM` shall enforce UDS P2 and P2* response budgets *(illustrative: P2 <= 50 ms default, P2* <= 5000 ms after NRC 0x78)* across DoIP and UDSonCAN routes. | `SWE.1` / `ECU-SY-DCM` · `IF-SDV-003`, `NET-TOPO-009` | ASIL-B · P2 | `ATP-SY-007`, tester timing trace | `UC-SY-007`, `UC-SY-008` |
| `REQ-SY-PERF-004` | `ECU-SY-SEC` shall detect and rate-limit a diagnostic routing-activation or SecOC freshness flood *(illustrative: token-bucket burst and refill calibration pending TARA)* without increasing safety-plane heartbeat jitter. | `SYS.2` / `ECU-SY-SEC` · `SEC-SDV-002` | SEC · P2 | `ATP-SY-009`, flooded-bench load test with FFI measurement | `UC-SY-009` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-SAFE-001` | Safety Goal: the vehicle shall maintain the ability to perform a safe stop and minimal-risk manoeuvre under single-zone, single-HPC or single-backbone loss through an independent safety plane. | `SYS.1` / `ECU-SY-SAFE` · `SF-SDV-001`, `SYS1-SDV-002` | ASIL-D · P1 | `ATP-SY-002`, `HAZ-SY-001`, FTA / FMEDA | `UC-SY-002` |
| `REQ-SY-SAFE-002` | Technical Safety Requirement: `ECU-SY-SAFE` shall use independent supply and clock, lockstep or program-flow monitoring, dual-inverted safety state and a windowed watchdog to detect internal random faults within the FTTI. | `SYS.2` / `HWE` / `ECU-SY-SAFE` · `SF-SDV-004`, `HWE-SDV-002` | ASIL-D · P1 | `ATP-SY-002`, `ITP-SY-003`, silicon fault injection | `UC-SY-002` |
| `REQ-SY-SAFE-003` | Safety Mechanism: OTA and boot-shall-not remove the ability to perform a safe stop; any update that fails integrity, anti-rollback or boot confirmation shall fall back to the signed known-good slot and latch evidence in `ECU-SY-EDR` and `ECU-SY-DEM`. | `SYS.2` / `ECU-SY-BOOT`, `ECU-SY-UCM`, `ECU-SY-EDR` · `NFR-SDV-004`, `SF-SDV-003` | ASIL-B(D) · P1 | `ATP-SY-006`, `ITP-SY-004`, rollback + evidence check | `UC-SY-005`, `UC-SY-006` |
| `REQ-SY-SAFE-004` | Freedom from interference per ISO 26262-9 Clause 7: security, OTA and diagnostic elements shall be prevented from asserting actuator outputs or corrupting safety-plane state; dependent failure analysis shall cover shared power, clock, bus and key material. | `DOM` / `SYS.2` / `ECU-SY-SEC`, `ECU-SY-SAFE` · `SEC-NET-106`, `HWE-SDV-003` | ASIL-B(D) · P1 | `ATP-SY-002`, `ATP-SY-009`, DFA report review | `UC-SY-002`, `UC-SY-009` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-SEC-001` | TARA treatment: software images, boot chain and manifests shall be cryptographically signed and verified by `ECU-SY-HSM` with monotonic anti-rollback counters so tampered or downgraded firmware is rejected. | `SYS.1` / `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-UCM` · `SEC-SDV-001` | SEC · P1 | `ATP-SY-001`, `ATP-SY-004`, signature/rollback negative tests | `UC-SY-001`, `UC-SY-004` |
| `REQ-SY-SEC-002` | In-vehicle CAN FD and Ethernet traffic shall be protected by SecOC freshness/MAC and MACsec or equivalent integrity mechanisms, with deny-by-default firewalling and distributed intrusion detection (`ECU-NW-FW`, ZCU and `ECU-SY-DCM` sensors → `IdsM` SEv-to-QSEv filter chain → `Sem`/`Dem` → `IdsR` → `ECU-SY-SOC`); `ECU-SY-SEC` acts as central correlator/IDS manager; keys stay inside HSM isolated keystores. | `SYS.2` / `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-SOC` · `SEC-SDV-002`, `SEC-NET-101`..`105` | SEC · P1 | `ATP-SY-009`, spoof/replay/flood penetration test | `UC-SY-009` |
| `REQ-SY-SEC-003` | `ECU-SY-PKI` shall manage X.509 enrolment, renewal, revocation and scheduled key rotation through HSM-protected handles and monotonic counters; revoked or expired identities shall be rejected for OTA, DoIP TLS and SIEM sessions. | `SYS.2` / `ECU-SY-PKI`, `ECU-SY-HSM` · `SEC-SDV-001`..`003` | SEC · P1 | `ATP-SY-010`, revoked-certificate and downgrade test | `UC-SY-010` |
| `REQ-SY-SEC-004` | `ECU-SY-SOC` and `ECU-SY-SEC` shall record timestamped security events with sync status and upload via certificate-pinned mTLS with store-and-forward buffering to support UN R155 [2025/5] post-production monitoring and incident response. | `DOM` / `ECU-SY-SOC`, `ECU-SY-VHM` · `SEC-SDV-003` | SEC · P1 | `ATP-SY-011`, link-loss buffering and evidence-export test | `UC-SY-011` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-DIAG-001` | `ECU-SY-DCM` shall implement UDS session handling (`0x10`), `0x29` Authentication preferred over `0x27` SecurityAccess, NRC generation (`0x33`/`0x34`/`0x35`..`0x37`) and standstill/voltage gates before `0x2E`/`0x2F`/programming services. | `SWE.1` / `ECU-SY-DCM` · `IF-SDV-003`, `SEC-SDV-003` | ASIL-B / SEC · P1 | `ATP-SY-008`, UDS conformance and negative-response test | `UC-SY-008` |
| `REQ-SY-DIAG-002` | DoIP routing activation shall enforce a logical-address allowlist and, where TLS is enabled *(assumption: ISO 13400-2:2025 optional TLS on TCP 3496 explicitly activated)*, certificate validation plus `0xE0` secured routing activation before UDS dispatch to ZCU and edge targets. | `SYS.2` / `ECU-SY-DCM`, `ECU-NW-DIAG` · `NET-TOPO-014`, `NET-TOPO-008` | SEC · P1 | `ATP-SY-007`, routing-activation flood and unauthorised-address test | `UC-SY-007` |
| `REQ-SY-DIAG-003` | Programming sessions shall use `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension on affected ECUs, restoring `0x85 01` / `0x28 01` on commit or rollback, while preserving safety-relevant fault reporting. | `SWE.1` / `ECU-SY-DCM`, `ECU-SY-UCM` · `ALG-SDV-004` | ASIL-B · P1 | `ATP-SY-005`, session-state and restored-communication check | `UC-SY-005` |
| `REQ-SY-DIAG-004` | `ECU-SY-EDR` evidence shall be retrievable only in a secured diagnostic session with authenticated write-once read path; receiver-side loss of expected upstream frames shall be logged as generic `U0140-87` (FTB 0x87) rather than attributed to an absent ECU. | `SWE.1` / `ECU-SY-EDR`, `ECU-SY-DEM` · `SF-SDV-003`, `SWE3-SDV-001` | ASIL-D / SEC · P2 | `ATP-SY-003`, secured-session read and integrity verification | `UC-SY-003`, `UC-SY-012` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-CFG-001` | The 12 D8 IDs shall form a superset selected per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`; `ECU-SY-SAFE` and `ECU-SY-EDR` are mandatory in every variant, while OTA campaign scope and IDS ruleset may be reduced *(assumption pending variant CSMS/SUMS freeze)*. | `DOM` / all D8 · `SEC-SDV-001`, variant baseline | ASIL-D / SEC · P1 | `ATP-SY-012`, variant configuration audit | `UC-SY-001`..`UC-SY-012` |
| `REQ-SY-CFG-002` | Variant coding, manifest compatibility and VIN/type-approval identity shall be integrity-protected and checked by `ECU-SY-UCM` and `ECU-SY-PKI` before any slot activation; mismatched configuration shall block installation. | `SYS.2` / `ECU-SY-UCM`, `ECU-SY-PKI` · `SEC-SDV-001`, `ALG-SDV-004` | ASIL-B / SEC · P1 | `ATP-SY-005`, cross-variant image rejection test | `UC-SY-005` |
| `REQ-SY-CFG-003` | Each A/B host shall reserve two independently verifiable software slots and an unlocked storage margin *(assumption: at least 2x active image size per A/B host)* with a signed configuration record describing a dedicated RXSWIN per affected UN Regulation No. X type approval (UN R156 01-series `7.1.1.3`), readable via UDS DID on the OBD/DoIP interface, protected against unauthorised manipulation, and checked as an update precondition for already-registered 01-series vehicles (`7.1.4`). | `SYS.2` / `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-PKI`, `ECU-SY-DCM` · `NFR-SDV-004`, UN R156 01 series | ASIL-B / SEC · P1 | `ATP-SY-004`, RXSWIN-to-approval register, DID readout and slot-capacity audit | `UC-SY-004`, `UC-SY-005` |
| `REQ-SY-CFG-004` | DTC/DFC numbering, freeze-frame content, EDR trigger thresholds, campaign preconditions and SIEM event schema shall be calibrated by the OEM diagnostics authority and CSMS/SUMS team; calibration constants shall be CRC-protected with last-known-good fallback. | `DOM` / `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-OTA`, `ECU-SY-SOC` · Section 8 ledger | QM / SEC · P2 | `ATP-SY-012`, CRC fault and fallback test | `UC-SY-003`, `UC-SY-012` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-IF-001` | Safety-plane heartbeat and safe-state status shall be carried on CAN FD with E2E CRC/counter/DataID protection and, where configured, SecOC MAC/freshness; E2E failure shall command safe default substitution before any DCM action. | `SYS.2` / `ECU-SY-SAFE`, `ECU-NW-CGW` · `IF-SDV-001`, `IF-SDV-002` | ASIL-D · P1 | `ITP-SY-002`, E2E CRC/counter fault injection | `UC-SY-002` |
| `REQ-SY-IF-002` | `ECU-SY-OTA` shall expose campaign status over SOME/IP and receive encrypted package chunks via the connectivity gateway over TLS 1.3; `ECU-SY-VHM` shall publish health summaries over SOME/IP/DDS and cloud TLS. | `SYS.2` / `ECU-SY-OTA`, `ECU-SY-VHM` · `NET-TOPO-015`, `SYS2-SDV-003` | ASIL-B / SEC · P2 | `ITP-SY-004`, SOA interface conformance test | `UC-SY-004`, `UC-SY-012` |
| `REQ-SY-IF-003` | Diagnostic transport shall support DoIP ISO 13400-2 over Ethernet, UDSonCAN ISO 14229-3 / UDSonLIN ISO 14229-7 via ZCU gateway and ISO-TP segmentation, with byte order, DID/RID mapping and P2/P2* timeouts defined per target. | `SWE.2` / `ECU-SY-DCM`, `ECU-SY-DEM` · `IF-SDV-003`, `NET-TOPO-009` | ASIL-B · P1 | `ITP-SY-005`, multi-transport UDS routing test | `UC-SY-007` |
| `REQ-SY-IF-004` | `ECU-SY-HSM` shall expose a PKCS#11-like internal API for sign/verify, key derivation, monotonic counter read/increment and secure boot measurement to `ECU-SY-BOOT`, `ECU-SY-PKI`, `ECU-SY-SEC` and `ECU-SY-DCM` without exporting private key material. | `SWE.2` / `ECU-SY-HSM` · `SEC-SDV-001`, `SEC-SDV-002` | SEC · P1 | `ITP-SY-003`, API and key-extraction negative test | `UC-SY-001`, `UC-SY-008`, `UC-SY-010` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SY-ENV-001` | D8 hardware shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump, transient and temperature requirements; the safety island shall remain operational during OTA programming and transient supply disturbances. | `HWE` / `ECU-SY-SAFE`, `ECU-SY-EDR`, all hosts · `HWE-SDV-002` | ASIL-D · P1 | `ATP-SY-002`, EMC and environmental qualification | `UC-SY-002`, `UC-SY-005` |
| `REQ-SY-ENV-002` | `ECU-SY-SAFE` and `ECU-SY-EDR` shall use an independent supply domain with retained sleep current *(illustrative: <= 1 mA and <= 0.5 mA respectively)* and shall remain powered whenever HV or motion is possible. | `HWE` / `ECU-SY-SAFE`, `ECU-SY-EDR` · `HWE-SDV-002` | ASIL-D · P1 | `ATP-SY-002`, sleep-current and power-domain isolation test | `UC-SY-002`, `UC-SY-003` |
| `REQ-SY-ENV-003` | During campaign download and installation, additional host power *(illustrative: 5–15 W across active HPC and ZCU targets)* and thermal headroom shall be reserved so thermal throttling does not interrupt a programming session below the campaign power floor *(assumption: 30 percent state-of-charge floor)*. | `SYS.2` / `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` · power budget baseline | ASIL-B · P2 | `ATP-SY-004`, thermal chamber campaign run | `UC-SY-004`, `UC-SY-005` |
| `REQ-SY-ENV-004` | `ECU-SY-HSM` key retention, `ECU-SY-EDR` non-volatile evidence retention and `ECU-SY-DEM` DTC storage shall survive power-loss during write through CRC-checked atomic updates and last-known-good fallback. | `HWE` / `ECU-SY-HSM`, `ECU-SY-EDR`, `ECU-SY-DEM` · `SWE3-SDV-001` | ASIL-D / SEC · P1 | `ITP-SY-006`, power-cut during NVM write test | `UC-SY-003`, `UC-SY-006` |

---

## 4. Spec Kit + v-Model Artifact Chain

### 4.1 Level Chain (DOM → SWE.4) with Paired Development and Verification Artifacts

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-SY-DOM-001` | `ATP-SY-012` | Vehicle-level regulatory and OEM policy scope: ISO 26262, ISO/SAE 21434, UN R155 [2025/5], UN R156 (+ 01 series) and ISO 24089 obligations across all variants. | ASIL-D / SEC | `DOM-SDV-004`, `UC-SY-001`..`012` | **Status**: Approved |
| `SYS.1` | `SYS-SY-001` | `STP-SY-001` | Vehicle safety goal and cybersecurity goal: maintain safe stop/MRM under single-zone, single-HPC or backbone loss; prevent unauthorised update, diagnostic privilege escalation and key downgrade. | ASIL-D / SEC | `REQ-SY-SAFE-001`, `REQ-SY-SEC-001`, `SYS1-SDV-002` | **Status**: Approved |
| `HAZ` | `HAZ-SY-001` | `STP-SY-002` | HARA/TARA joint analysis: hazards from loss of safety supervision, corrupted update image, spoofed diagnostic session and key compromise; ASIL allocation and TARA risk treatment decisions. | ASIL-D / SEC | `SF-SDV-001`..`004`, `SEC-SDV-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS-SY-002` | `STP-SY-003` | Allocation of TSR and cybersecurity controls to `ECU-SY-*` hosts, networks and HW/SW elements; FTTI, A/B rollback, plane separation and dependent failure criteria. | ASIL-D / SEC | `REQ-SY-SAFE-002`..`004`, `SYS2-SDV-003` | **Status**: Approved |
| `HWE` | `ARCH-SY-HWE-001` | `ITP-SY-001` | Independent safety-island supply/clock, lockstep or program-flow monitor, hard-wired safe-state drivers, per-host HSM/secure element, tamper-evident non-volatile recorder. | ASIL-D / SEC | `HWE-SDV-002`, `HWE-SDV-003`, `REQ-SY-ENV-001` | **Status**: Approved |
| `SWE.1` | `REQ-SY-SWE-001` | `ITP-SY-002` | Software requirements and SSR: heartbeat supervision, E2E checks, signed manifest gates, UDS session/auth FSM, Dem maturity, EDR latch and security event logging. | ASIL-D / ASIL-B / SEC | `REQ-SY-FUN-001`..`004`, `REQ-SY-DIAG-001`..`004` | **Status**: Approved |
| `SWE.2` | `ARCH-SY-SWC-001` | `ITP-SY-003` | SWC partitioning on AUTOSAR CP/AP, RTE/VFB ports, runnable scheduling, SecOC/HSM API, DoIP/UDS/ISO-TP gateways and safety-plane isolation boundary. | ASIL-D / SEC | `SWE2-SDV-001`, `REQ-SY-IF-001`..`004` | **Status**: Approved |
| `SWE.3` | `MOD-SY-001` | `UTP-SY-001` | Module/detailed design: state machines, debounce and dual-inverted safety storage, CRC/E2E verifiers, atomic slot commit, error codes and Dem reporting contracts. | ASIL-D / ASIL-B / SEC | `SWE3-SDV-001`..`003`, `REQ-SY-SAFE-003` | **Status**: Approved |
| `SWE.4` | `MOD-SY-002` | `UTP-SY-002` | Code-level design and unit verification constructs: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, defensive dual-inverted enable checks and unit test evidence. | ASIL-D / ASIL-B / SEC | `SWE4-SDV-001`, `REQ-SY-ENV-004` | **Status**: Approved |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-SY-001` | Acceptance | `REQ-SY-FUN-001`, `REQ-SY-SEC-001` | Secure boot signature and anti-rollback | Valid chain boots; tampered image and counter regression rejected; known-good slot selected | HIL boot bench + signed/unsigned image set | **Status**: Approved |
| `ATP-SY-002` | Acceptance | `REQ-SY-SAFE-001`, `REQ-SY-PERF-001` | Safe-state FTTI and internal supervisor fault detection | Gate asserted within FTTI *(illustrative: <= 20 ms)* under heartbeat loss, eFuse trip and lockstep fault | Fault injection with independent supply monitor | **Status**: Approved |
| `ATP-SY-003` | Acceptance | `REQ-SY-DIAG-004` | EDR tamper-evidence and secured retrieval | Write-once CRC valid; unauthenticated read denied; timestamp sync status present | Secured diagnostic session + storage probe | **Status**: Approved |
| `ATP-SY-004` | Acceptance | `REQ-SY-FUN-003`, `REQ-SY-CFG-003` | OTA precondition gate matrix | Every failed precondition defers campaign with active slot untouched | Campaign HIL with battery/thermal/standstill simulation | **Status**: Approved |
| `ATP-SY-005` | Acceptance | `REQ-SY-DIAG-003`, `REQ-SY-CFG-002` | Programming session and variant compatibility | `0x10 0x02` / `0x28` / `0x85 02` applied, `0x85 01` / `0x28 01` restored; cross-variant image blocked | UDS tester + campaign log | **Status**: Approved |
| `ATP-SY-006` | Acceptance | `REQ-SY-PERF-002`, `REQ-SY-SAFE-003` | Automatic rollback within one power cycle | Known-good slot active after boot-confirmation failure; Dem/EDR evidence latched | Power-cycle rollback bench | **Status**: Approved |
| `ATP-SY-007` | Acceptance | `REQ-SY-DIAG-001`, `REQ-SY-DIAG-002` | DoIP/UDS routing, timing and `0x19` readout | Allowlist enforced; P2/P2* met; DTC and freeze frame returned | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-SY-008` | Acceptance | `REQ-SY-DIAG-001` | Privileged write gating | `0x29` Authentication and standstill/voltage required; NRC `0x33`/`0x34` on denial; no actuator assertion | Negative UDS test suite | **Status**: Approved |
| `ATP-SY-009` | Acceptance | `REQ-SY-SEC-002`, `REQ-SY-PERF-004` | IDS/SecOC/flood countermeasures | Spoof/replay/flood dropped, event uploaded, safety allowlist unaffected | Network traffic generator | **Status**: Approved |
| `ATP-SY-010` | Acceptance | `REQ-SY-SEC-003` | Certificate revocation and key rotation | Revoked/expired identity rejected; rotated key active with incremented counter | PKI test authority + HSM probe | **Status**: Approved |
| `ATP-SY-011` | Acceptance | `REQ-SY-SEC-004` | Incident upload store-and-forward | Buffered timestamped events delivered after link restore; evidence export complete | mTLS SIEM emulator with link drop | **Status**: Approved |
| `ATP-SY-012` | Acceptance | `REQ-SY-CFG-001`, `REQ-SY-CFG-004` | Variant configuration and calibration fallback | Superset selection per variant; CRC fault falls back to last-known-good calibration | Variant matrix + NVM corruption test | **Status**: Approved |
| `STP-SY-001` | System | `SYS-SY-001` | Vehicle-level safety and security goals | Zone/HPC/backbone loss produces safe state; external attack surfaces blocked | Full vehicle HIL / SIL | **Status**: Approved |
| `STP-SY-002` | System | `HAZ-SY-001` | HARA/TARA coverage consistency | Every ASIL-D/TARA-high hazard has TSR and control allocation | Traceability and DFA review | **Status**: Approved |
| `STP-SY-003` | System | `SYS-SY-002` | Cross-ECU allocation and FFI | Safety plane unaffected by OTA, IDS or DCM faults; shared-resource DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-SY-001` | Integration | `ARCH-SY-HWE-001` | Safety-island hardware mechanisms | Independent supply/clock and lockstep fault detection verified | Board-level fault injection | **Status**: Approved |
| `ITP-SY-002` | Integration | `REQ-SY-SWE-001` | E2E and SecOC interaction | E2E CRC/counter/DataID and SecOC MAC/freshness both enforced independently | Bus fault injector | **Status**: Approved |
| `ITP-SY-003` | Integration | `ARCH-SY-SWC-001`, `REQ-SY-IF-004` | HSM API and SWC integration | Sign/verify, key derivation and counter APIs functional; private keys never exported | HSM integration bench | **Status**: Approved |
| `ITP-SY-004` | Integration | `REQ-SY-IF-002` | OTA download and status SOA interfaces | TLS chunks staged, SOME/IP status consistent, active slot untouched | SOA integration test | **Status**: Approved |
| `ITP-SY-005` | Integration | `REQ-SY-IF-003` | Multi-transport UDS routing | DoIP-to-CAN/LIN gateway forwarding within P2/P2* | Gateway integration bench | **Status**: Approved |
| `ITP-SY-006` | Integration | `REQ-SY-ENV-004` | Atomic NVM update under power loss | DTC, EDR and slot metadata remain CRC-valid after write interruption | Power-cut integration rig | **Status**: Approved |
| `UTP-SY-001` | Unit | `MOD-SY-001` | Module contracts and defensive guards | Debounce, dual-inverted state, E2E verifiers and error codes match module spec | Unit test harness (C/C++) | **Status**: Approved |
| `UTP-SY-002` | Unit | `MOD-SY-002` | Code-level MISRA/CERT and boundary tests | Static allocation, bounded loops, zero dynamic allocation, branch coverage *(assumption: 100 percent MC/DC for ASIL-D units)* | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate between V-Model levels; draft artifacts carry `**Status**: Draft` and cannot be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is `Approved`, the derived ID appears in the bidirectional traceability matrix, and the paired test artifact has a recorded pass criterion. Direct implementation jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Requirement-to-test pairing is mandatory: every `REQ-SY-*` maps to at least one `ATP`; every `SYS-SY-*` to `STP`; every `ARCH-SY-*` to `ITP`; every `MOD-SY-*` to `UTP`.
4. Safety/security co-sign-off: `HAZ-SY-001` and `ATP-SY-002`/`ATP-SY-009` require joint functional-safety and CSMS/TARA approval because of the freedom-from-interference invariant.
5. `ASIL-B(D)` prerequisite: every decomposed requirement (`REQ-SY-SAFE-003`, `REQ-SY-SAFE-004`) shall record its parent safety requirement, decomposition scheme per ISO 26262-9 Clause 5 Table 1, retained hardware metric target at the original ASIL, and sufficient-independence / dependent failure analysis evidence per Clause 7 before status promotion.
6. Architectural boundary guard: `ECU-SY-OTA` maps to AUTOSAR V-UCM vehicle campaign coordination while `ECU-SY-UCM` maps to host UCM activation/rollback; `ECU-SY-SEC` maps to the central correlator/IDS manager while distributed sensors, `IdsM`, `Sem` and `IdsR` are allocated to hosts per the AUTOSAR on-board IDS pipeline.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-SY-001` | `REQ-SY-FUN-001`, `REQ-SY-SEC-001` | `ATP-SY-001` | `SYS-SY-001`, `HAZ-SY-001` | `STP-SY-001` | `ARCH-SY-HWE-001`, `ARCH-SY-SWC-001` | `ITP-SY-003` | `MOD-SY-001`, `MOD-SY-002` | `UTP-SY-001`, `UTP-SY-002` |
| `UC-SY-002` | `REQ-SY-SAFE-001`, `REQ-SY-PERF-001` | `ATP-SY-002` | `SYS-SY-001`, `SYS-SY-002` | `STP-SY-001`, `STP-SY-003` | `ARCH-SY-HWE-001` | `ITP-SY-001`, `ITP-SY-002` | `MOD-SY-001`, `MOD-SY-002` | `UTP-SY-001`, `UTP-SY-002` |
| `UC-SY-004`/`005`/`006` | `REQ-SY-FUN-003`, `REQ-SY-SAFE-003`, `REQ-SY-DIAG-003` | `ATP-SY-004`, `ATP-SY-005`, `ATP-SY-006` | `SYS-SY-002`, `HAZ-SY-001` | `STP-SY-003` | `ARCH-SY-SWC-001` | `ITP-SY-004`, `ITP-SY-006` | `MOD-SY-001`, `MOD-SY-002` | `UTP-SY-001`, `UTP-SY-002` |
| `UC-SY-007`/`008` | `REQ-SY-DIAG-001`, `REQ-SY-DIAG-002` | `ATP-SY-007`, `ATP-SY-008` | `SYS-SY-002` | `STP-SY-003` | `ARCH-SY-SWC-001` | `ITP-SY-005` | `MOD-SY-001`, `MOD-SY-002` | `UTP-SY-001`, `UTP-SY-002` |
| `UC-SY-009`/`010`/`011` | `REQ-SY-SEC-002`..`004` | `ATP-SY-009`..`011` | `SYS-SY-001`, `HAZ-SY-001` | `STP-SY-001`, `STP-SY-003` | `ARCH-SY-HWE-001`, `ARCH-SY-SWC-001` | `ITP-SY-003` | `MOD-SY-001`, `MOD-SY-002` | `UTP-SY-001`, `UTP-SY-002` |
| `UC-SY-003`/`012` | `REQ-SY-DIAG-004`, `REQ-SY-CFG-001`..`004` | `ATP-SY-003`, `ATP-SY-012` | `SYS-SY-001`, `SYS-SY-002` | `STP-SY-001` | `ARCH-SY-HWE-001`, `ARCH-SY-SWC-001` | `ITP-SY-006` | `MOD-SY-001`, `MOD-SY-002` | `UTP-SY-001`, `UTP-SY-002` |

---

## 5. Function and Module Design

### 5.1 SWC Partitioning (SWE.2)

| SWC ID | Host canonical ID | Primary runnable / trigger | Inputs | Outputs | ASIL / SEC |
|---|---|---|---|---|---|
| `SWC-SY-BOOTVER` | `ECU-SY-BOOT` | `BootVerify_Run` on reset | Slot headers, HSM signature result, rollback counter | Active-slot selection, boot measurement, Dem event | ASIL-B / SEC |
| `SWC-SY-CAMPAIGN` | `ECU-SY-OTA` (V-UCM) | `CampaignGate_Run` on manifest event | Signed manifest, RXSWIN-to-approval map, VHM health, battery/standstill/parking state | Precondition verdict, download progress, defer/retry/cancel command | ASIL-B / SEC |
| `SWC-SY-UCMACT` | `ECU-SY-UCM` | `SlotInstall_Run` on verified package | Package chunks, compatibility record, commit flag | Inactive-slot write, activation commit, rollback request | ASIL-B / SEC |
| `SWC-SY-HBMON` | `ECU-SY-SAFE` | `Supervise_Run` every 20 ms *(illustrative)* | Zone/HPC heartbeats, eFuse, bus-guardian status | Safe-state gate, watchdog servicing, EDR latch request | ASIL-D |
| `SWC-SY-SAFEGATE` | `ECU-SY-SAFE` | `SafeStateOut_Run` on monitor trip | Dual-inverted safety state, program-flow monitor | Hard-wired braking/steering/HV inhibit request | ASIL-D |
| `SWC-SY-EDRCAP` | `ECU-SY-EDR` | `Capture_Run` on latch/crash pulse | Circular pre-fault buffer, crash pulse, StbM time | Authenticated write-once snapshot, integrity tag | ASIL-D / SEC |
| `SWC-SY-DCMFSM` | `ECU-SY-DCM` | `DcmDispatch_Run` on UDS indication | DoIP/UDS request, `0x29` auth proof, session timers | Positive response / NRC, programming-session gate | ASIL-B / SEC |
| `SWC-SY-DEMMAT` | `ECU-SY-DEM` | `FaultMaturity_Run` on fault report | SWC faults, E2E errors, bus-off, timeout | DTC/DFC, debounce maturity, freeze frame, healing | ASIL-B |
| `SWC-SY-IDS` | `ECU-SY-SEC` (central correlator / `IdsM`, with distributed sensors and `IdsR` at `ECU-SY-SOC`) | `AnomalyScore_Run` on tap event | Switch mirror, firewall rejects, SecOC/MACsec counters, SEv from ZCU/CGW/DCM sensors | QSEv filter-chain verdict, token-bucket drop, VLAN quarantine request, alert | SEC |
| `SWC-SY-HSMAPI` | `ECU-SY-HSM` | `CryptoDispatch_Run` on API call | Sign/verify/derive requests, monotonic counter | Signature verdict, MAC, key handle, counter value | SEC |
| `SWC-SY-PKILIFE` | `ECU-SY-PKI` | `CertLifecycle_Run` on renewal/revocation | CSR response, revocation list, VIN/type identity | X.509 store update, key-rotation schedule | SEC |
| `SWC-SY-SOCUPL` | `ECU-SY-SOC` | `EventUpload_Run` on alert/timer | Security events, timestamp sync status, certificate | mTLS SIEM upload, evidence export, queue ack | SEC |
| `SWC-SY-VHMAGG` | `ECU-SY-VHM` | `HealthAggregate_Run` on event/timer | Dem/EDR snapshots, thermal and 12 V health, mileage | Degradation index, workshop/cloud health report | QM / ASIL-B |
| `SWC-SY-SIGE2E` | `ECU-NW-CGW` / ZCU | `E2ECheck_Run` on PDU reception | CAN FD / SOME/IP PDU, CRC, counter, DataID | Validated signal or safe default substitution | ASIL-B(D) |

### 5.2 Module Design Contract and Code-Level Pattern (SWE.3 / SWE.4)

**`MOD-SY-001` — safety supervisor and gate module (`SWC-SY-HBMON`, `SWC-SY-SAFEGATE`):**
- Ports: `ZoneHeartbeat[4]` (uint8 counter + E2E CRC + DataID), `EfuseStatus`, `BusGuardianPlausibility`, `SafeGateCmd` (dual-inverted pair `gate_pos`/`gate_inv`), `EdrLatchReq`, `DemEventRef`.
- Internal data: static `uint32 missed_count[4]`, `uint16 windowed_watchdog_key`, `uint32 dual_inverted_state` (bitwise complement invariant), `uint8 program_flow_step`, circular heartbeat history *(illustrative: 16 entries)*.
- Error handling: return codes `SY_OK`, `SY_E_E2E`, `SY_E_TIMEOUT`, `SY_E_PLAUSIBILITY`, `SY_E_WDG`, `SY_E_LOCKSTEP`; every non-`SY_OK` path asserts the safe gate and calls `Dem_ReportErrorStatus` plus `Edr_LatchRequest`.
- Code-level rules (SWE.4): no dynamic allocation; bounded `for` loops over compile-time constant zone count; explicit initialisation of all state; dual-inverted storage verified by `gate_pos == (uint32)~gate_inv` before output; E2E CRC/counter/DataID checked before any state transition; MISRA C:2025 and CERT C compliant; no security-plane API call inside the safe-state path.

```c
/* SWE.4 illustrative ASIL-D guard, static allocation, bounded loops */
#define SY_ZONE_COUNT 4U
#define SY_MISS_LIMIT 3U

typedef struct {
    uint32 missed[SY_ZONE_COUNT];
    uint32 gate_pos;
    uint32 gate_inv;
    uint16 wdg_key;
} SySafeState;

static SySafeState sy_state; /* explicit zero-init at boot */

uint8 Sy_Supervise(const SyHeartbeatPdu *pdus, uint32 now_ms) {
    uint8 z;
    for (z = 0U; z < SY_ZONE_COUNT; ++z) {
        if (Sy_E2E_Check(&pdus[z]) != SY_OK) {
            sy_state.missed[z]++;
        } else if (Sy_FreshnessCheck(&pdus[z], now_ms) != SY_OK) {
            sy_state.missed[z]++;
        } else {
            sy_state.missed[z] = 0U;
        }
        if (sy_state.missed[z] >= SY_MISS_LIMIT) {
            sy_state.gate_pos = SY_SAFE_ASSERT_VALUE;
            sy_state.gate_inv = (uint32)(~SY_SAFE_ASSERT_VALUE);
            break;
        }
    }
    if ((sy_state.gate_pos == SY_SAFE_ASSERT_VALUE) &&
        (sy_state.gate_inv == (uint32)(~SY_SAFE_ASSERT_VALUE))) {
        (void)Dem_ReportErrorStatus(SY_DFC_SAFE_TIMEOUT, DEM_EVENT_STATUS_FAILED);
        (void)Edr_LatchRequest();
        return SY_E_TIMEOUT;
    }
    return SY_OK;
}
```

**`MOD-SY-002` — OTA/UCM commit and UDS auth module (`SWC-SY-CAMPAIGN`, `SWC-SY-UCMACT`, `SWC-SY-DCMFSM`):**
- Ports: `ManifestSig`, `RollbackCounter`, `SlotHeader[A/B]`, `PreconditionVector`, `AuthChallenge`/`AuthResponse` (`0x29`), `SessionLevel`, `NrcCode`, `CommitFlag`.
- Internal data: campaign FSM state, atomic double-buffered commit record with CRC, monotonic counter shadow, session P2/P2* timers, failed-auth counter.
- Error handling: `SY_E_SIG`, `SY_E_ROLLBACK`, `SY_E_PRECOND`, `SY_E_SLOT_CRC`, `SY_E_AUTH_DENIED`; all errors leave the active slot untouched, restore `0x85 01` / `0x28 01` where a programming session was active, and emit a security event to `ECU-SY-SOC` plus a Dem/DFC entry.
- Code-level rules: signature and monotonic counter verified by `ECU-SY-HSM` before any flash erase; no privileged UDS service dispatched unless `0x29` authentication and standstill/voltage gates pass; NRC `0x33`/`0x34` on denial; no dynamic allocation; all commit writes CRC-checked and power-fail atomic.

### 5.3 Working Concept

At power-on, `ECU-SY-BOOT` asks `ECU-SY-HSM` to verify the signed slot header and monotonic anti-rollback counter before launching applications; failure falls back to the known-good slot and records a Dem/EDR event (`UC-SY-001`). During normal driving, `ECU-SY-SAFE` runs on an independent supply and clock, checking E2E-protected heartbeats from zones and the central HPC; a three-miss timeout, eFuse trip or plausibility deviation asserts hard-wired safe-state outputs and triggers an authenticated write-once capture in `ECU-SY-EDR` (`UC-SY-002`, `UC-SY-003`). Security monitoring via `ECU-SY-SEC` and `ECU-SY-PKI` protects SecOC/MACsec keys, firewall rules and X.509 identities; any detection can lock diagnostics or quarantine a VLAN but can never assert an actuator (`UC-SY-009`..`UC-SY-011`).

An OTA campaign begins only when `ECU-SY-OTA` observes a signed manifest and all preconditions (signature, battery, standstill, parking brake, thermal window, healthy zones, free A/B slot, no active safety fault). Encrypted chunks are staged into the inactive slot while the vehicle keeps running the active slot. `ECU-SY-HSM` verifies the package and anti-rollback counter, `ECU-SY-DCM` enters programming session `0x10 0x02` with `0x28` and `0x85 02`, and `ECU-SY-UCM` writes the inactive slot and commit record. After controlled reboot, the boot chain and `ECU-SY-SAFE` heartbeats must confirm within the boot-confirmation window; otherwise `ECU-SY-BOOT` restores the known-good slot within one power cycle and latches evidence (`UC-SY-004`..`UC-SY-006`). Workshop diagnostics enter via DoIP routing activation, UDS `0x10`/`0x29` authentication and `0x19` DTC/freeze-frame readout through `ECU-SY-DCM` and `ECU-SY-DEM` (`UC-SY-007`, `UC-SY-008`), while `ECU-SY-VHM` aggregates health for workshop and cloud reporting (`UC-SY-012`).

---

## 6. Diagram Views

Diagram labels are quoted ASCII only; Mermaid types are restricted to `flowchart`, `sequenceDiagram` and `stateDiagram-v2` per `docs/ADR-005-mermaid-and-sysml-v2-diagram-standard.md`. Diagrams realise `REQ-SY-FUN-001`..`004`, `REQ-SY-SAFE-001`..`004`, `REQ-SY-SEC-001`..`004` and `REQ-SY-DIAG-001`..`004`.

### 6.1 Block Architecture and Plane Separation (flowchart LR)

```mermaid
flowchart LR
  BACK["Backend PKI and update authority"] --> TCU["ECU-IF-TEL connectivity gateway"]
  TCU --> OTA["ECU-SY-OTA campaign orchestrator"]
  TCU --> SOC["ECU-SY-SOC SIEM client"]
  subgraph UPLANE["Update diagnostic and security plane"]
    OTA --> UCM["ECU-SY-UCM slot manager"]
    OTA --> PKI["ECU-SY-PKI certificate lifecycle"]
    UCM --> DCM["ECU-SY-DCM UDS FSM"]
    DCM --> DEM["ECU-SY-DEM DTC and freeze frame"]
    SEC["ECU-SY-SEC IDS and firewall"] --> PKI
    SEC --> SOC
    HSM["ECU-SY-HSM trust anchor"] --> BOOT["ECU-SY-BOOT secure bootloader"]
    HSM --> UCM
    HSM --> PKI
    VHM["ECU-SY-VHM health aggregator"] --> DEM
  end
  subgraph SPLANE["Independent safety plane"]
    SAFE["ECU-SY-SAFE supervisor and watchdog"] --> GATE["Hard-wired safe-state gate"]
    SAFE --> EDR["ECU-SY-EDR write-once recorder"]
  end
  DCM -. "diagnostic lock request only" .-> SAFE
  SEC -. "quarantine request only" .-> SAFE
  BOOT --> SAFE
  SAFE --> EDR
  EDR --> VHM
  DEM --> VHM
  TST["Workshop tester DoIP"] --> DCM
```

### 6.2 OTA Campaign Decision Flowchart (flowchart TD)

```mermaid
flowchart TD
  START["Signed manifest received"] --> SIG{"HSM signature and anti-rollback valid"}
  SIG -- "No" --> REJECT["Reject campaign and log security event"]
  SIG -- "Yes" --> GATES{"All preconditions pass"}
  GATES --> CHK1{"Battery above floor and standstill"}
  CHK1 -- "No" --> DEFER["Defer campaign and report VHM"]
  CHK1 -- "Yes" --> CHK2{"Zones healthy and no active safety fault"}
  CHK2 -- "No" --> DEFER
  CHK2 -- "Yes" --> CHK3{"Inactive A/B slot and RXSWIN compatible"}
  CHK3 -- "No" --> DEFER
  CHK3 -- "Yes" --> STAGE["Download encrypted chunks to inactive slot"]
  STAGE --> INTEG{"Chunk CRC and image hash pass"}
  INTEG -- "No" --> REJECT
  INTEG -- "Yes" --> PROG["Programming session 0x10 0x02 with 0x28 and 0x85 02"]
  PROG --> COMMIT["Write commit flag and monotonic counter"]
  COMMIT --> REBOOT["Controlled reboot into new slot"]
  REBOOT --> CONF{"Secure boot and supervisor heartbeats confirm in window"}
  CONF -- "Yes" --> ACTIVE["Flip active slot and restore 0x85 01 and 0x28 01"]
  CONF -- "No" --> ROLL["Rollback to known-good slot and latch Dem EDR"]
  ROLL --> REPORT["Mark campaign failed in VHM"]
  ACTIVE --> DONE["Campaign complete"]
```

### 6.3 Authenticated OTA and Boot Confirmation Sequence (sequenceDiagram)

```mermaid
sequenceDiagram
  participant BE as "OEM backend"
  participant TCU as "ECU-IF-TEL"
  participant OTA as "ECU-SY-OTA V-UCM and UCM"
  participant HSM as "ECU-SY-HSM"
  participant DCM as "ECU-SY-DCM"
  participant BOOT as "ECU-SY-BOOT"
  participant SAFE as "ECU-SY-SAFE"
  participant EDR as "ECU-SY-EDR"
  participant VHM as "ECU-SY-VHM"
  BE->>TCU: "Signed manifest and encrypted package over TLS 1.3"
  TCU->>OTA: "Chunk stream and campaign metadata"
  OTA->>HSM: "Verify manifest signature and monotonic counter"
  HSM-->>OTA: "Verification pass or reject"
  OTA->>VHM: "Query preconditions health battery standstill parking thermal"
  VHM-->>OTA: "Preconditions pass"
  OTA->>DCM: "Request programming session 0x10 0x02"
  DCM->>DCM: "Enforce 0x29 Authentication and voltage gates"
  DCM-->>OTA: "Programming gate granted with 0x28 and 0x85 02"
  OTA->>HSM: "Verify staged image signature"
  HSM-->>OTA: "Image verified"
  OTA->>BOOT: "Write commit flag and rollback counter to inactive slot"
  BOOT->>BOOT: "Reboot into new slot and verify measured boot"
  BOOT->>SAFE: "Request boot confirmation heartbeat supervision"
  SAFE-->>BOOT: "Heartbeats and safety checks pass within window"
  BOOT->>VHM: "Report confirmed active slot"
  VHM->>DCM: "Restore 0x85 01 and 0x28 01"
  SAFE->>EDR: "Latch normal confirmation evidence"
```

### 6.4 UDS Session, Auth and Programming State Machine (stateDiagram-v2)

```mermaid
stateDiagram-v2
  [*] --> DEFAULT_SESSION
  DEFAULT_SESSION --> EXTENDED_SESSION: "UDS 0x10 0x03 accepted"
  DEFAULT_SESSION --> PROGRAMMING_SESSION: "UDS 0x10 0x02 with 0x29 auth pass"
  EXTENDED_SESSION --> AUTH_PENDING: "UDS 0x29 Authentication challenge issued"
  AUTH_PENDING --> AUTHENTICATED: "Certificate or proof verified by HSM"
  AUTH_PENDING --> DENIED: "Invalid proof or revoked certificate"
  DENIED --> DEFAULT_SESSION: "NRC 0x33 or 0x34 returned"
  AUTHENTICATED --> PRIVILEGED: "Standstill and voltage gates pass for 0x2E or 0x2F"
  AUTHENTICATED --> PROGRAMMING_SESSION: "UDS 0x10 0x02 granted"
  PROGRAMMING_SESSION --> COMM_SUSPENDED: "UDS 0x28 and 0x85 02 applied"
  COMM_SUSPENDED --> RESTORING: "Commit or rollback completed"
  RESTORING --> DEFAULT_SESSION: "UDS 0x85 01 and 0x28 01 restored"
  EXTENDED_SESSION --> DEFAULT_SESSION: "P2 or S3 timeout"
  AUTHENTICATED --> DEFAULT_SESSION: "S3 timeout"
```

### 6.5 Safety Supervisor Heartbeat and EDR Latch Sequence (sequenceDiagram)

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL"
  participant HPC as "HPC-CENTRAL"
  participant SAFE as "ECU-SY-SAFE"
  participant ACT as "Safety island brake and steer interface"
  participant EDR as "ECU-SY-EDR"
  participant DEM as "ECU-SY-DEM"
  participant VHM as "ECU-SY-VHM"
  ZCU->>SAFE: "E2E protected ZoneHeartbeat and eFuse status every 20 ms illustrative"
  HPC->>SAFE: "E2E protected orchestration heartbeat and mode state"
  SAFE->>SAFE: "Check dual-inverted state windowed watchdog and program flow"
  Note over SAFE: "Three missed heartbeats within 60 ms illustrative or eFuse trip"
  SAFE->>ACT: "Assert independent hard-wired safe-state gate within 20 ms illustrative"
  SAFE->>EDR: "Latch pre-fault circular buffer and actuator snapshot"
  SAFE->>DEM: "Report supervisor and heartbeat loss event"
  EDR-->>VHM: "Authenticated write-once record with StbM timestamp"
  VHM->>VHM: "Update degradation index and workshop health report"
```

### 6.6 Security Incident, Key Rotation and PKI State Machine (stateDiagram-v2)

```mermaid
stateDiagram-v2
  [*] --> MONITORING
  MONITORING --> DETECTED: "Spoofed SecOC MAC, MACsec anomaly or DoIP flood"
  DETECTED --> MITIGATING: "Token-bucket drop and VLAN quarantine request"
  MITIGATING --> LOGGED: "Timestamped event with sync status sent to SOC"
  LOGGED --> CORRELATED: "SOC correlates with backend threat feed"
  CORRELATED --> ROTATION_REQ: "Certificate revoked or key age limit reached"
  ROTATION_REQ --> ROTATING: "PKI provisions new HSM handle with monotonic counter"
  ROTATING --> MONITORING: "Updated SecOC and MACsec keyset active"
  CORRELATED --> MONITORING: "False positive cleared after rule review"
  MONITORING --> SAFE_UNCHANGED: "Any security action requested"
  SAFE_UNCHANGED --> MONITORING: "Safety allowlist and inhibit confirmed unaffected"
```

### 6.7 Diagnostic Routing and Dem Fault Maturity Flowchart (flowchart TD)

```mermaid
flowchart TD
  TST["Workshop tester DoIP routing activation"] --> ALLOW{"Logical address allowlisted and TLS valid"}
  ALLOW -- "No" --> NRC33["Reject routing activation and log security event"]
  ALLOW -- "Yes" --> SESS{"UDS 0x10 session granted"}
  SESS --> AUTH{"0x29 Authentication pass for privileged service"}
  AUTH -- "No" --> NRC34["Return NRC 0x33 or 0x34 and keep read-only"]
  AUTH -- "Yes" --> GATE{"Standstill and voltage gates pass"}
  GATE -- "No" --> NRC34
  GATE -- "Yes" --> EXEC["Dispatch 0x2E or 0x2F or 0x19 to target"]
  EXEC --> E2E{"E2E CRC counter and DataID valid"}
  E2E -- "No" --> SAFEDEF["Safe default substitution and Dem E2E fault"]
  E2E -- "Yes" --> MAT["Dem debounce and maturity counter update"]
  MAT --> THRESH{"Maturity threshold reached"}
  THRESH -- "No" --> HEAL["Healing counter or clear pending"]
  THRESH -- "Yes" --> DTC["Store DTC and freeze frame and expose via 0x19"]
  DTC --> VHM["Aggregate into VHM health report"]
```

### 6.8 TARA Incident Response and Forensic Upload Sequence (sequenceDiagram)

```mermaid
sequenceDiagram
  participant SEC as "ECU-SY-SEC IdsM"
  participant HSM as "ECU-SY-HSM"
  participant PKI as "ECU-SY-PKI"
  participant SOC as "ECU-SY-SOC IdsR"
  participant EDR as "ECU-SY-EDR"
  participant SAFE as "ECU-SY-SAFE"
  participant BE as "Backend SIEM"
  SEC->>HSM: "Request integrity check on IDS ruleset and SecOC counters"
  HSM-->>SEC: "Ruleset verdict and monotonic counter status"
  SEC->>SOC: "Timestamped QSEv incident classification with sync status"
  EDR->>SOC: "Tamper-evident crash or fault snapshot on authenticated read"
  SOC->>BE: "Certificate-pinned mTLS upload or local queue on link loss"
  BE-->>SOC: "Takedown and campaign feedback"
  SOC->>PKI: "Trigger certificate renewal and key rotation"
  PKI->>HSM: "Provision new key handle with incremented counter"
  HSM->>SEC: "Updated SecOC freshness and MACsec keyset"
  SOC->>SAFE: "Request diagnostic write lock only"
  SAFE-->>SOC: "Confirm safety allowlist and safe-state inhibit independent"
```

---

## 7. Complete 12-Row Per-Canonical-ID Derivation Table

Gate notation follows the G1–G5 placement gates of [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4: `G1` safety-critical edge/island (ASIL-D, short FTTI), `G2` zone-local edge I/O, `G3` central HPC (cross-zone fusion, cloud/PKI, OTA campaign), `G4` shared primary plus independent safety-island supervisor, `G5` legacy certified black-box algorithm retained on a dedicated ECU via a secured gateway. No D8 logical function is a G5 legacy black-box; backend/cloud-facing D8 functions are placed under `G3` (and `G4` where a safety-island boundary applies). DTC labels are symbolic *(illustrative)* pending OEM diagnostics authority allocation; `U0140-87` (FTB 0x87) is the baseline receiver-side generic loss-of-communication example.

| Canonical ID | Role | Host | SoC class *(illustrative)* | Stack | SWCs | Safety / Security | Gate (G1-G5) | Signals / Services | Failure modes / DTC |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-SY-OTA` | OTA Update ECU / Campaign Orchestrator (V-UCM) | `HPC-CENTRAL` | HPC partition plus HSM | V-UCM, UCM, A/B, TLS 1.3, DoIP | `SWC-SY-CAMPAIGN`, `SWC-SY-VHMAGG` (consumer) | ASIL-B / SEC | G3 | Campaign manifest, SOME/IP status, chunk stream, `ATP-SY-004` | Signature/battery/thermal gate fail, backend timeout; active slot untouched; illustrative DTC: `SY_OTA_PRECOND_FAIL`, `SY_OTA_SIG_FAIL` |
| `ECU-SY-VHM` | Vehicle Health Monitoring ECU | `HPC-CENTRAL` | HPC partition | SOME/IP, DDS, cloud TLS | `SWC-SY-VHMAGG` | QM / ASIL-B, mTLS | G3 | Dem/EDR snapshots, degradation index, cloud health report | Heartbeat loss at HPC, NVM health CRC fault; no safety effect, ZCU caches local health; illustrative DTC: `SY_VHM_NVM_CRC` |
| `ECU-SY-SEC` | Security / TARA & Intrusion Detection ECU | `HPC-CENTRAL` | HSM-equipped central gateway SoC | IDS/IPS, SecOC, MACsec, switch mirror | `SWC-SY-IDS` | SEC, firewall/safety FFI | G3 + G4 | Switch mirror taps, firewall rejects, SecOC/MACsec counters, IDS alerts | Sensor tap loss, self-check fault, key/counter anomaly; fail-closed external writes, safety allowlist unaffected; illustrative DTC: `SY_SEC_IDS_SELFFAULT` |
| `ECU-SY-HSM` | Hardware Security Module / Key Management ECU | `HPC-CENTRAL` + `ZCU-*` | HSM / secure element per host | PKCS#11-like API, Secure Boot, SHE | `SWC-SY-HSMAPI` | SEC, hardware key isolation | G3 + G4 | Sign/verify request, key derivation, rollback counter, SecOC freshness | Counter regression, signature verify fail, HSM health fault; reject package/key and block downgrade; illustrative DTC: `SY_HSM_COUNTER_REG` |
| `ECU-SY-SAFE` | Safety Supervisor / Watchdog & Fail-Safe ECU | `SAFETY-ISLAND` | ASIL-D lockstep MCU *(illustrative: AURIX TC4x class from catalogue)* | CAN FD, direct safe-state I/O | `SWC-SY-HBMON`, `SWC-SY-SAFEGATE` | ASIL-D, independent supply/clock | G1 + G4 | Zone/HPC heartbeats, eFuse, bus-guardian plausibility, hard-wired safe-state gate | Lockstep mismatch, heartbeat 3-miss / 60 ms *(illustrative)*, eFuse trip; gate asserts safe state <= 20 ms *(illustrative)*; illustrative DTC: `SY_SAFE_WDG_TRIP`, `SY_SAFE_EFUSE` |
| `ECU-SY-DCM` | Diagnostics Communication Manager vECU | `HPC-CENTRAL` + `ZCU-*` | AUTOSAR CP/AP partition | UDS ISO 14229-1:2020/:2026, DoIP ISO 13400-2:2025, ISO-TP | `SWC-SY-DCMFSM` | ASIL-B / SEC, `0x29` auth preferred over `0x27` | G3 + G4 | `0x10`, `0x19`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x85`, NRC `0x33`/`0x34` | Session timeout, unauthorised write/actuator routine, routing-activation flood; NRC `0x33`/`0x34`, read-only diagnostics; illustrative DTC: `SY_DCM_AUTH_DENIED` |
| `ECU-SY-DEM` | Diagnostic Event Manager vECU | `ZCU-*` / `HPC-*` | AUTOSAR CP/AP partition | Dem / DTC / DFC, UDS `0x19`, freeze frame | `SWC-SY-DEMMAT` | ASIL-B, HSM-backed event integrity where applicable | G3 + G4 | SWC fault reports, E2E/MPQ errors, bus-off and timeout events, DTC snapshot | NVM CRC failure, event storm, debounce overflow; preserve last-known-good DTC set, suspend non-safety DTC during programming; `U0140-87` (FTB 0x87), illustrative `SY_DEM_NVM_CRC` |
| `ECU-SY-EDR` | Vehicle Data Recorder / Event Data Recorder | `SAFETY-ISLAND` | ASIL-D MCU + tamper-evident flash/FRAM | CAN FD, secured write-once storage, StbM | `SWC-SY-EDRCAP` | ASIL-D / SEC, authenticated write-once | G1 + G4 | Pre-fault circular buffer, crash pulse, safe-state latch, read-only secured retrieval | Storage write verify/CRC fail, latch trigger loss; flag evidence degradation to VHM/Dem, no actuator effect; illustrative DTC: `SY_EDR_STORAGE_FAULT` |
| `ECU-SY-SOC` | Security Operations Centre Interface vECU (IdsR) | `HPC-CENTRAL` | HPC partition | TLS 1.3 mTLS, SIEM upload, IDS correlation | `SWC-SY-SOCUPL` | SEC, certificate-pinned mTLS | G3 | `ECU-SY-SEC` alerts, VHM security summaries, timestamp sync status, evidence export | Backend link loss, certificate expiry; queue timestamped events locally, store-and-forward, no OTA activation; illustrative DTC: `SY_SOC_TLS_FAIL` |
| `ECU-SY-PKI` | Certificate / PKI Provisioning vECU | `HPC-CENTRAL` | HSM-backed HPC partition | X.509, TLS, UN R155/R156 lifecycle | `SWC-SY-PKILIFE` | SEC, HSM-protected private keys | G3 | CSR/certificate responses, HSM key handles, VIN and type-approval identity, revocation list | Revoked/expired certificate, CSR failure, invalid clock; reject revoked identity, re-enrol after valid timebase; illustrative DTC: `SY_PKI_CERT_REVOKED` |
| `ECU-SY-BOOT` | Firmware / Bootloader Orchestrator vECU | `HPC-*` + `ZCU-*` | Secure bootloader partition per host | Signed A/B, rollback, HSM verify | `SWC-SY-BOOTVER` | ASIL-B / SEC, measured boot | G3 + G4 | A/B slot headers, HSM signature result, rollback counter, UCM activation flag | Invalid slot signature, boot confirmation timeout, counter regression; restore known-good A slot within one power cycle *(illustrative: <= 120 s)* and latch Dem/EDR; illustrative DTC: `SY_BOOT_ROLLBACK` |
| `ECU-SY-UCM` | Update & Configuration Manager | `HPC-CENTRAL` | AUTOSAR AP partition | UCM, manifest, signed packages, A/B slot manager | `SWC-SY-UCMACT` | ASIL-B / SEC, variant-coding integrity | G3 + G4 | Campaign packages, manifests, vehicle-state gates, HSM verdict, activation commit | Manifest incompatibility, slot write integrity error, interrupted programming; abort or roll back, restore `0x85 01` / `0x28 01`, report failure in VHM; illustrative DTC: `SY_UCM_SLOT_CRC` |

---

## 8. Variant Mapping and Calibration Ledger

Variant superset selection follows the canonical baseline *(assumption pending variant CSMS/SUMS freeze)*:

| D8 canonical ID | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Note |
|---|---|---|---|---|
| `ECU-SY-SAFE`, `ECU-SY-EDR` | Included | Included | Included | G1+G4 safety island mandatory in every variant |
| `ECU-SY-DCM`, `ECU-SY-DEM` | Included | Included | Included (fleet readout emphasis) | Distributed AUTOSAR vECU modules |
| `ECU-SY-HSM`, `ECU-SY-BOOT` | Per HPC/ZCU host | Per HPC/ZCU host | Per HPC/ZCU host | Shared G3+G4 trust anchor |
| `ECU-SY-OTA`, `ECU-SY-UCM` | Included | Included (full campaign scope) | Reduced fleet scope *(assumption)* | A/B slots and rollback in every variant |
| `ECU-SY-SEC`, `ECU-SY-PKI`, `ECU-SY-SOC` | Reduced IDS ruleset *(assumption)* | Full IDS/SIEM | Fleet security logging | UN R155/R156 obligations per market |
| `ECU-SY-VHM` | Included | Predictive maintenance | Uptime and service scheduling | Consumes Dem/EDR snapshots from all variants |

Open calibration items (all numeric values *(illustrative)* or *(assumption)*): HSM family and key-rotation interval; SecOC freshness synchronisation; OTA state-of-charge floor, ambient temperature window, campaign timeout and boot-confirmation window; A/B partition size and free-space margin; heartbeat period, debounce counter and safe-state FTTI; DTC/DFC numbering, freeze-frame content, EDR thresholds and retrieval authorisation; SIEM event schema, timestamp sync-status semantics and evidence-retention duration.
- Regulatory calibration (UN R156 01 series, in force 2026-06-04): maintain an RXSWIN-to-UN-Regulation-X approval register, protect RXSWINs against unauthorised manipulation, expose RXSWIN via a UDS DID on the OBD/DoIP interface, and gate every update to an already-registered 01-series vehicle on an assigned RXSWIN for every assessed approval (`7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1); record original-series 2028-09-01 / 2030-09-01 transition exposure (`13.2`/`13.4`).
- Middleware boundary calibration: split `ECU-SY-OTA` (V-UCM vehicle campaign, dependencies, `kCancelling`) from `ECU-SY-UCM` (host UCM `ProcessSwPackage`/`Activate`/`VerifyUpdate`/`Finish`/`Rollback` and production errors such as `UCM_ROLLBACK_FAILED`); allocate distributed IDS sensors, `IdsM` SEv-to-QSEv filter chain, `Sem`/`Dem` and `IdsR` across `ECU-NW-FW`, ZCUs, `ECU-SY-DCM`, `ECU-SY-SEC` and `ECU-SY-SOC`.
- Diagnostic authorisation calibration: `0x29` APCE over TLS DoIP / `0xE0` secured routing activation for the OTA path with a hardened `0x27` HMAC-SHA256 per-device fallback for legacy workshop tools; pin ISO 14229-1:2026 as current edition and note 2020 as the introduction point of `0x29`.
- Functional-safety calibration: complete HARA/DFA and record parent safety requirement, decomposition scheme, retained hardware metric target and independence evidence for every `ASIL-B(D)` requirement before promotion.

---

## Reality Cross-Check

- **Standards boundary and `ASIL-B(D)` discipline:** ISO 26262:2018 Part 9 Clause 5 Table 1 permits decomposition of **safety requirements** (never the safety goal) over sufficiently independent elements, with hardware metric targets retained at the original ASIL; Clause 7 requires dependent failure analysis covering common-cause and cascading failures over shared power, clock, bus, key material and software image. The `ASIL-B(D)` allocation in `REQ-SY-SAFE-003`/`REQ-SY-SAFE-004` therefore requires recorded HARA/DFA independence evidence before sign-off; the D8 safety-plane separation is a dependent-failure control, not merely an ASIL tailoring label. This domain specification derives an architecture-level superset and does **not** claim that any single ECU or firewall rule is R155/R156 certified — type approval applies to the vehicle type and the manufacturer CSMS/SUMS.
- **UN R155 [2025/5] and UN R156 (original + 01 series):** R155 (consolidated edition incorporating Supplement 3, in force 10 January 2025) requires a certified CSMS and post-production monitoring/detection/response plus forensic data. R156 original series (in force 22 January 2021) requires a certified SUMS, auditable RXSWIN registers, update authenticity/integrity, protection against downgrade and rollback or safe-state recovery. The **01 series** (adopted by WP.29 in November 2025, **in force 4 June 2026**) inserts `7.1.1.3` requiring the SUMS to assign a **dedicated RXSWIN for every UN Regulation No. X type approval** whose type-approval-relevant software is updated, and `7.1.4` forbidding software updates to already-registered 01-series vehicles unless every assessed approval has an assigned RXSWIN; `7.2.1.2` is retitled "Requirements for RXSWIN", Annex 1 adds RXSWIN manipulation protection and readability (at least via OBD), and transitional provisions `13.2`/`13.4` set 1 September 2028 / 1 September 2030 for original-series approvals. A single vehicle-wide software-version string is therefore insufficient: `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-UCM` and `ECU-SY-VHM` must support the per-approval RXSWIN register, DID read path and campaign precondition gate.
- **ISO 24089:2023 (+ Amd 1:2024)** addresses software update engineering at organisational and project level (campaign management, vehicle configuration, update package and verification), which is why `ECU-SY-OTA`/`ECU-SY-UCM` carry campaign gating and RXSWIN compatibility checks in addition to transport security.
- **UDS/DoIP reality:** `0x29` Authentication was introduced in ISO 14229-1:2020 (APCE/ACR, mutual authentication, optional DHE session key for `0x84`) and is retained in **ISO 14229-1:2026 Edition 4** (published 2026-06-05, cancels and replaces 2020 + Amd 1:2022); `0x27` SecurityAccess remains in the standard and dominates fielded ECUs, so variant authorisation must define `0x29` APCE for DoIP/OTA plus a hardened `0x27` fallback for legacy workshop tooling. ISO 13400-2:2025 specifies **optional** TLS (port 3496) and DoIP entity firewall capabilities — base DoIP transport has no built-in authentication or encryption, so TLS enablement in `UC-SY-007` is an explicit *(assumption)* that must be confirmed at vehicle type level.
- **AUTOSAR middleware reality:** since R23-11 the UCM Master split into **V-UCM** (vehicle-wide campaign coordination, backend and dependency checks, `kCancelling`) and per-host **UCM** (`ProcessSwPackage`, `Activate`, `VerifyUpdate`, `Finish`, `Rollback`, production errors such as `UCM_ROLLBACK_FAILED`), with a dedicated V-UCM SWS in R26-11. AUTOSAR on-board IDS is distributed (sensors → `IdsM` SEv-to-QSEv filter chains → `Sem`/`Dem` → `IdsR` → SOC/SIEM, 8-byte Event Frame, recommended 16 kByte QSEv maximum), so `ECU-SY-OTA` maps to V-UCM, `ECU-SY-UCM` to host UCM, `ECU-SY-SEC` to the central correlator/IDS manager and `ECU-SY-SOC` to IdsR reporting.
- **Deployment reality:** AUTOSAR DCM, Dem, SecOC, UCM/V-UCM and IdsM/IdsR are platform-independent software modules instantiated across CP/AP hosts; the 12 canonical IDs identify architectural functions and their hosting partitions, not necessarily 12 discrete physical boxes. `ECU-SY-SAFE` and `ECU-SY-EDR` are the only D8 functions requiring dedicated safety-island hardware.
- **Unresolved gaps:** OEM HARA/TARA, CSMS/SUMS certification evidence, HSM silicon selection, exact FTTI/WCET budgets, DTC allocation, EDR trigger thresholds and SIEM schema remain open (Section 8). All ASIL, FTTI, power, current, timing and storage figures in this document are *(illustrative)* or *(assumption)*.
`REQ-SY-FUN-001`, `REQ-SY-SAFE-001`, `REQ-SY-SEC-001` and `REQ-SY-DIAG-001` respond to `W1-019`, `W1-020`, `W2-026`, `W2-028`, `W3-044`, `W4-015`, `W4-016`, `W4-033`, `W6-003`, `W6-005`, `W6-019`, `G2-023`, `G2-024` and `G3-017` on safety/cyber conflict resolution, authenticated diagnostics, secure boot, anti-rollback and CSMS/SUMS evidence.

## References

1. ISO 26262-9:2018 — ASIL-oriented safety analyses, ASIL decomposition Table 1, coexistence and dependent failure analysis — <https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf> — accessed 2026-12-26.
2. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering (TARA, CSMS alignment, lifecycle) — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
3. UN Regulation No. 155 [2025/5] (consolidated text incorporating Supplement 3, entry into force 10 January 2025), EUR-Lex — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
4. UNECE UN Regulation No. 155 official document page — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
5. UNECE UN Regulation No. 156 (software update and SUMS) official document page — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
6. UNECE proposal for the 01 series of amendments to UN Regulation No. 156 (RXSWIN and SUMS provisions), ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
7. EUR-Lex publication of original UN R156 [2021/388] (in force 2021-01-22; RXSWIN definition §2.2 and OBD/readability §7.2.1.2) — <https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:42021X0388> — accessed 2026-12-26.
8. ISO 24089:2023 — Road vehicles, software update engineering — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
9. ISO 14229-1:2020 — Unified diagnostic services, application layer (including `0x29` Authentication) — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
10. ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), optional TLS and firewall capabilities — <https://iso.org/standard/13400-2> — accessed 2026-12-26.
11. AUTOSAR Classic and Adaptive Platform specifications (DCM, Dem, SecOC, UCM) — <https://www.autosar.org/standards/> — accessed 2026-12-26.
12. ITU-T X.1381 (03/2023) — Security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
13. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4, published 2026-06-05; cancels and replaces 2020 + Amd 1:2022, retains `0x29` Authentication) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
14. AUTOSAR AP R26-11 — Specification of Vehicle Update and Configuration Management (V-UCM) — <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
15. AUTOSAR FO/CP R25-11 — Requirements on Intrusion Detection System and Specification of Intrusion Detection System Manager (`IdsM`/`IdsR`, SEv-to-QSEv) — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf> ; <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf> — accessed 2026-12-26.
16. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (`DoIPTesterSA` allowlist, `0xE0` secured routing activation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
17. ECE/TRANS/WP.29/GRVA/2025/28 — Justification for mandatory RXSWIN in UN R156 01 series — <https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
