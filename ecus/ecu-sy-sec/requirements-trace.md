# ECU-SY-SEC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

## 3. Mandatory Requirement Catalogue (8 Types, 25 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-FUN-001` | `ECU-SY-SEC` shall ingest switch mirror, firewall reject and SecOC/MACsec counter feeds, compute a bounded anomaly score per zone, and emit a security event when the calibrated threshold is exceeded. | `SWE.1` / `ECU-SY-SEC` · `REQ-SY-SEC-002`, `SEC-SDV-002` | SEC · P1 | `ATP-SECSW-001`, replay/flood bench | `UC-SEC-001`, `UC-SEC-005` |
| `REQ-SECSW-FUN-002` | `SWC-SEC-FW` shall enforce ordered allowlist or blocklist rules with a deny-by-default fallback, stateless and stateful header checks, and application-layer inspection for DoIP, SOME/IP and DDS. | `SYS.2` / `ECU-SY-SEC`, `ECU-NW-FW` · `REQ-SY-DIAG-002` | SEC · P1 | `ATP-SECSW-002`, negative protocol fuzz | `UC-SEC-002` |
| `REQ-SECSW-FUN-003` | `SWC-SEC-LOG` shall assemble timestamped security events with anomaly class, rule ID, zone, sync status and integrity tag, and hand them to `ECU-SY-SOC` without blocking the packet path. | `SWE.1` / `ECU-SY-SEC`, `ECU-SY-SOC` · `REQ-SY-SEC-004` | SEC · P1 | `ATP-SECSW-003`, event schema conformance | `UC-SEC-007` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-PERF-001` | Mirror-tap classification shall complete within *(illustrative: 250 us per 1 Gbps frame)* and firewall verdict within *(illustrative: 100 us p99)* so line-rate traffic is not stalled. | `SYS.2` / `ECU-SY-SEC` · `REQ-SY-PERF-004` | SEC · P2 | `ITP-SECSW-002`, traffic-generator latency trace | `UC-SEC-001`, `UC-SEC-002` |
| `REQ-SECSW-PERF-002` | Under a routing-activation or SecOC freshness flood *(illustrative: 5000 frames/s burst)*, token-bucket enforcement shall activate within *(illustrative: 20 ms)* without increasing safety-plane heartbeat jitter *(illustrative: <= 100 us delta)*. | `SYS.2` / `ECU-SY-SEC` · `REQ-SY-PERF-004`, `ATP-SY-009` | SEC · P1 | `ATP-SY-009`, flooded-bench FFI measurement | `UC-SEC-005` |
| `REQ-SECSW-PERF-003` | Event queue ingest shall be non-blocking with *(illustrative: <= 50 us)* worst-case enqueue and *(illustrative: 8 MiB)* bounded ring capacity before store-and-forward spillover to `ECU-SY-SOC`. | `SWE.1` / `ECU-SY-SEC` · `REQ-SY-SEC-004` | SEC · P2 | `UTP-SECSW-002`, queue saturation unit test | `UC-SEC-007` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-SAFE-001` | Freedom from interference: `ECU-SY-SEC` shall never assert an actuator output, write safety-plane state, or starve `ECU-SY-SAFE` heartbeat supervision; every quarantine or lock action shall be a request validated by the safety supervisor. | `DOM` / `SYS.2` · `REQ-SY-SAFE-004`, `SEC-NET-106`, ISO 26262-9 Cl. 7 | ASIL-B(D) · P1 | `STP-SECSW-002`, `ATP-SY-009`, DFA report | `UC-SEC-006` |
| `REQ-SECSW-SAFE-002` | On IDS self-check failure, ruleset CRC error or sensor tap loss, `SWC-SEC-FW` shall fall back to the last known-good signed ruleset with deny-by-default on unmatched external traffic, while preserving safety allowlist rules. | `SYS.2` / `SWE.3` · `REQ-SY-SAFE-004`, `REQ-SY-CFG-004` | ASIL-B(D) · P1 | `ITP-SECSW-003`, CRC corruption fault injection | `UC-SEC-006` |
| `REQ-SECSW-SAFE-003` | Dependent failure analysis shall cover shared power, clock, switch fabric, HSM key material and software image between `ECU-SY-SEC` and `ECU-SY-SAFE`, with evidence recorded for joint safety and CSMS sign-off. | `SYS.1` / `SYS.2` · `HAZ-SY-001`, `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-SECSW-002`, FTA/DFA review | `UC-SEC-006` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-SEC-001` | `SWC-SEC-FW` shall verify SecOC Authenticator and Freshness Value for protected PDUs through HSM-backed cryptographic services, discarding after the configured verify-attempt threshold and incrementing the IDS counter. | `SYS.2` / `SWE.1` · `REQ-SY-SEC-002`, `PRS_SecOc_00309` | SEC · P1 | `ITP-SY-002`, spoof/replay negative test | `UC-SEC-003` |
| `REQ-SECSW-SEC-002` | Ethernet segments shall be protected by `IEEE 802.1AE` MACsec for connectionless confidentiality, frame integrity and data origin authenticity, with SAK and packet-number replay-window supervision at each terminated segment. | `SYS.2` / `HWE` · `REQ-SY-SEC-002`, IEEE 802.1AE-2018 | SEC · P1 | `ATP-SECSW-002`, replay-window fault test | `UC-SEC-004` |
| `REQ-SECSW-SEC-003` | IDS rulesets, firewall manifests and rate-limit profiles shall be integrity-protected and signed; runtime API activation may only select pre-defined rules, and new rules shall enter exclusively through signed manifest deployment. | `SWE.2` / `SYS.2` · `REQ-SY-SEC-002`, `FO_RS_Fw_00009` | SEC · P1 | `ITP-SECSW-003`, unsigned rule rejection | `UC-SEC-002`, `UC-SEC-006` |
| `REQ-SECSW-SEC-004` | `SWC-SEC-LOG` shall timestamp events with synchronisation status, protect event records with an integrity tag and forward them for certificate-pinned mTLS upload supporting UN R155 [2025/5] continual monitoring and forensic capability. | `DOM` / `SWE.1` · `REQ-SY-SEC-004`, UN R155 7.2.2.4, 7.3.7 | SEC · P1 | `ATP-SY-011`, `ATP-SECSW-003` | `UC-SEC-007` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-DIAG-001` | `ECU-SY-SEC` shall report security faults to `ECU-SY-DEM` with symbolic DFC/DTC placeholders *(illustrative: `SY_SEC_IDS_SELFFAULT`, `SY_SEC_FW_RULECRC`, `SY_SEC_SECOC_FLOOD`)* and freeze-frame containing zone, rule ID and StbM sync status. | `SWE.1` / `ECU-SY-SEC` · `REQ-SY-DIAG-004`, D8 Section 7 | ASIL-B / SEC · P1 | `ITP-SECSW-004`, Dem maturity test | `UC-SEC-001`, `UC-SEC-007` |
| `REQ-SECSW-DIAG-002` | Event-log readout and ruleset diagnostics shall be accessible only through `ECU-SY-DCM` in a secured diagnostic session with `0x29` Authentication preferred over `0x27`; denial returns NRC `0x33` or `0x34` and no rule modification occurs. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001`, `UC-SY-008` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-SEC-007` |
| `REQ-SECSW-DIAG-003` | Diagnostic routing-activation flood shall be counted and rate-limited without disturbing legitimate UDS P2 *(illustrative: <= 50 ms)* and P2* *(illustrative: <= 5000 ms after NRC 0x78)* budgets. | `SYS.2` / `ECU-SY-SEC` · `REQ-SY-PERF-003`, `REQ-SY-DIAG-002` | SEC · P2 | `ATP-SECSW-002`, DoIP tester timing trace | `UC-SEC-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-CFG-001` | The three SWCs shall be instantiated per variant superset `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`, with variant-specific IDS rule manifests bound to VIN and type-approval identity. | `DOM` / `SYS.2` · `REQ-SY-CFG-001`, D8 Section 8 | SEC · P1 | `ATP-SY-012`, variant configuration audit | `UC-SEC-002` |
| `REQ-SECSW-CFG-002` | Firewall rule order, token-bucket burst/refill, anomaly-score thresholds, SecOC verify-attempt threshold and MACsec replay window shall be calibrated constants held in a CRC-protected signed configuration with last-known-good fallback. | `SWE.3` / `ECU-SY-SEC` · `REQ-SY-CFG-004` | SEC · P2 | `ITP-SECSW-003`, NVM corruption test | `UC-SEC-001`, `UC-SEC-005` |
| `REQ-SECSW-CFG-003` | Ruleset and key-rotation schedules shall be updated only by signed manifest or `ECU-SY-PKI` rotation order using HSM monotonic counters; revoked or downgraded rulesets shall be rejected. | `SYS.2` / `ECU-SY-PKI` · `REQ-SY-SEC-003`, `REQ-SY-SEC-004` | SEC · P1 | `ATP-SY-010`, downgrade and revocation test | `UC-SEC-004` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-IF-001` | IDS shall consume switch mirror taps, firewall SEvs, SecOC verify-attempt counters and MACsec packet-number counters; all internal SEv payloads use ASCII event codes, zone ID, rule ID and StbM timestamp with sync flag. | `SWE.2` / `ECU-SY-SEC` · `REQ-SY-SEC-002`, `FO_RS_Fw_00011` | SEC · P1 | `ITP-SECSW-001`, SEv schema check | `UC-SEC-001`, `UC-SEC-002` |
| `REQ-SECSW-IF-002` | `SWC-SEC-FW` shall call the `ECU-SY-HSM` PKCS#11-like API for MAC verify, freshness counter read and SAK handling without exporting private key material, and expose rule (de-)activation to the IDS. | `SWE.2` / `ECU-SY-HSM` · `REQ-SY-IF-004`, `ITP-SY-003` | SEC · P1 | `ITP-SY-003`, key-extraction negative test | `UC-SEC-003`, `UC-SEC-004` |
| `REQ-SECSW-IF-003` | `SWC-SEC-LOG` shall publish security events to `ECU-SY-SOC` over an authenticated internal channel and provide a read-only diagnostic DID for secured-session readout; no direct external socket is exposed. | `SWE.2` / `ECU-SY-SOC` · `REQ-SY-IF-002`, `REQ-SY-SEC-004` | SEC · P1 | `ITP-SECSW-004`, socket and DID probe | `UC-SEC-007` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-ENV-001` | `ECU-SY-SEC` hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient, load-dump and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `HPC-CENTRAL` · `REQ-SY-ENV-001` | ASIL-D context / SEC · P1 | `ATP-SY-002`, EMC and environmental qualification | `UC-SEC-006` |
| `REQ-SECSW-ENV-002` | Active and sleep power shall remain within the allocated envelope *(illustrative: 3.5-7.0 W active, <= 0.3 W sleep)* and thermal throttling shall not disable deny-by-default firewalling or event logging. | `HWE` / `SYS.2` · Section 1.2, `REQ-SY-ENV-003` | SEC · P2 | Thermal chamber soak with flood load | `UC-SEC-005`, `UC-SEC-007` |
| `REQ-SECSW-ENV-003` | Ruleset, event-ring and SecOC/MACsec counter state shall survive power-loss during write through CRC-checked atomic updates and last-known-good fallback. | `HWE` / `SWE.4` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-SY-006`, power-cut during NVM write | `UC-SEC-007` |

---
