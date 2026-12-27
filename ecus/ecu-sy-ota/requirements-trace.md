# ECU-SY-OTA Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

## 3. Mandatory Requirements (8 Types, 23 Rows)

All rows inherit the D8 domain requirement catalogue as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-FUN-001` | `ECU-SY-OTA` shall gate every campaign on HSM-verified manifest signature, monotonic anti-rollback counter, non-revoked signing certificate and variant/RXSWIN compatibility before transferring any package block. | `SYS.2` / `REQ-SY-FUN-003`, `REQ-SY-SEC-001` | ASIL-B(D) / SEC · P1 | `ATP-OTA-001`, signed/unsigned/downgrade/revoked matrix HIL | `UC-OTA-001`, `UC-OTA-007` |
| `REQ-OTA-FUN-002` | The UCM Master shall stage encrypted chunks into the inactive A/B slot through `ara::com` `TransferStart`/`TransferData`/`TransferExit` with sequential `blockCounter` from `0x01` (sourced: AUTOSAR R24-11 `[SWS_UCM_00145]`) without modifying the active slot. | `SWE.1` / `REQ-SY-IF-002`, `SWS_UCM_00008` | ASIL-B / SEC · P1 | `ITP-OTA-003`, SOA interface conformance and active-slot hash comparison | `UC-OTA-002` |
| `REQ-OTA-FUN-003` | On any failed precondition the orchestrator shall defer, publish defer reason and retry schedule over SOME/IP, and inform the vehicle user before and after update execution as described in UN R156 Annex 1 item 9.4.2. | `SYS.1` / `UC-SY-004`, `REQ-SY-FUN-003` | QM / ASIL-B · P2 | `ATP-OTA-002`, battery/thermal/standstill sweep | `UC-OTA-003` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-PERF-001` | Manifest signature and certificate status verdict shall be produced within *(illustrative: 200 ms)* of receipt; campaign precondition record shall be evaluated within *(illustrative: 500 ms)*. | `SWE.1` / `REQ-SY-PERF-003`, `NFR-SDV-004` | ASIL-B / SEC · P2 | `ITP-OTA-002`, WCET analysis plus HSM latency trace | `UC-OTA-001` |
| `REQ-OTA-PERF-002` | Failed boot confirmation after activation shall restore the known-good slot within one power cycle *(illustrative: 120 s including boot, per D8 `REQ-SY-PERF-002`)* without workshop intervention. | `SYS.1` / `REQ-SY-PERF-002` | ASIL-B · P1 | `ATP-OTA-004`, power-cycle rollback bench | `UC-OTA-005` |
| `REQ-OTA-PERF-003` | `ECU-SY-OTA` shall preserve UDS response budgets *(illustrative: P2 less than 50 ms, P2* less than 5000 ms after NRC `0x78`, per D8 `REQ-SY-PERF-003`)* while a download is active; download throughput shall be capped *(assumption: below 60 percent of available Ethernet bandwidth)*. | `SWE.1` / `REQ-SY-PERF-003` | ASIL-B · P2 | `ATP-OTA-005`, concurrent download and UDS tester timing trace | `UC-OTA-002`, `UC-OTA-008` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-SAFE-001` | OTA programming, reboot and rollback shall never remove the ability to perform a safe stop; whenever the safety plane loses heartbeat or detects a fault during a campaign, `ECU-SY-OTA` shall abort and request safe slot restoration. | `SYS.2` / `REQ-SY-SAFE-003` | ASIL-B(D) · P1 | `ATP-OTA-004`, `ITP-OTA-004`, safety-fault injection mid-campaign | `UC-OTA-005` |
| `REQ-OTA-SAFE-002` | Freedom from interference: `ECU-SY-OTA` shall have no direct actuator output, shall not write safety-plane state, and shall be isolated from `ECU-SY-SAFE` supply, clock and hard-wired gates; dependent failure analysis shall cover shared power, bus, thermal and key material. | `DOM` / `SYS.2` / `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-OTA-003`, DFA report and FFI bench | `UC-OTA-004`, `UC-OTA-005` |
| `REQ-OTA-SAFE-003` | Any integrity, anti-rollback, boot-confirmation or commit-record failure shall select the signed known-good slot and latch timestamped evidence in `ECU-SY-EDR` and `ECU-SY-DEM`. | `SYS.2` / `REQ-SY-SAFE-003`, `REQ-SY-ENV-004` | ASIL-B(D) · P1 | `ATP-OTA-004`, `ITP-OTA-005`, power-cut during commit write | `UC-OTA-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-SEC-001` | Every manifest, Software Package and authentication tag shall be verified by `ECU-SY-HSM` using non-exportable keys and monotonic counters; tampered, replayed, downgraded or revoked packages shall be rejected before any flash erase. | `SYS.1` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-OTA-001`, HSM negative test suite | `UC-OTA-001`, `UC-OTA-007` |
| `REQ-OTA-SEC-002` | Backend transport shall use certificate-pinned TLS 1.3 through the connectivity gateway and in-vehicle package transfer shall be integrity-protected; `ECU-SY-OTA` shall emit timestamped security events with sync status to `ECU-SY-SOC`. | `SYS.2` / `REQ-SY-SEC-002`, `REQ-SY-SEC-004` | SEC · P1 | `ITP-OTA-003`, MITM/replay and SIEM upload test | `UC-OTA-002`, `UC-OTA-007` |
| `REQ-OTA-SEC-003` | RXSWIN integrity validation data and the set of permissible software versions per RXSWIN shall be protected against unauthorised manipulation and traced to the manufacturer auditable register (UN R156 01 series Annex 1 items 9.3.2 and 9.5). | `SYS.2` / `REQ-SY-CFG-002`, `REQ-SY-CFG-003` | SEC · P1 | `ATP-OTA-006`, register and on-vehicle RXSWIN integrity audit | `UC-OTA-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-DIAG-001` | Diagnostic programming shall enter `0x10 0x02` only after `0x29` Authentication and standstill/voltage gates, apply `0x28` CommunicationControl and `0x85 02` DTC suspension on affected targets, and restore `0x85 01` / `0x28 01` on commit or rollback while preserving safety-relevant fault reporting. | `SWE.1` / `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` | ASIL-B / SEC · P1 | `ATP-OTA-005`, UDS conformance and session-restore check | `UC-OTA-004`, `UC-OTA-008` |
| `REQ-OTA-DIAG-002` | Campaign progress, active/inactive slot, confirmed RXSWIN and failure reason shall be readable through named DIDs/RIDs via `ECU-SY-DCM`; unauthenticated privileged writes shall return NRC `0x33`/`0x34`. | `SWE.1` / `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-OTA-005`, DID/RID read and negative-response suite | `UC-OTA-003`, `UC-OTA-008` |
| `REQ-OTA-DIAG-003` | DoIP routing activation shall enforce logical-address allowlist and, where TLS is explicitly enabled *(assumption: ISO 13400-2:2025 optional TLS activated at vehicle type level)*, certificate validation before UDS dispatch. | `SYS.2` / `REQ-SY-DIAG-002` | SEC · P1 | `ATP-OTA-005`, routing-activation flood and unauthorised-address test | `UC-OTA-008` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-CFG-001` | Campaign scope shall be selected per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` with A/B slots and rollback present in every variant; reduced fleet scope for `VAR-CVAN-001` is *(assumption)*. | `DOM` / `REQ-SY-CFG-001` | ASIL-B / SEC · P1 | `ATP-OTA-007`, variant configuration audit | `UC-OTA-001` |
| `REQ-OTA-CFG-002` | VIN, type-approval identity, variant coding and manifest compatibility record shall be integrity-protected and verified by `ECU-SY-UCM` and `ECU-SY-PKI` before slot activation; mismatched configuration shall block installation. | `SYS.2` / `REQ-SY-CFG-002` | ASIL-B / SEC · P1 | `ATP-OTA-001`, cross-variant image rejection test | `UC-OTA-001`, `UC-OTA-006` |
| `REQ-OTA-CFG-003` | Campaign thresholds (SoC floor, ambient window, retry cadence, boot-confirmation window, A/B margin) shall be CRC-protected calibration with last-known-good fallback; all values in this dossier are *(illustrative)* or *(assumption)* pending OEM freeze. | `DOM` / `REQ-SY-CFG-004` | QM / SEC · P2 | `ATP-OTA-007`, NVM CRC corruption and fallback test | `UC-OTA-003` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-IF-001` | `ECU-SY-OTA` shall expose campaign status, progress and verdict over SOME/IP service interfaces and consume precondition/health summaries from `ECU-SY-VHM` over SOME/IP/DDS with E2E CRC, counter and DataID protection. | `SYS.2` / `REQ-SY-IF-002` | ASIL-B · P2 | `ITP-OTA-003`, SOA conformance and E2E fault injection | `UC-OTA-002`, `UC-OTA-003` |
| `REQ-OTA-IF-002` | Package transfer to UCM shall use `ara::com` UCM service methods `TransferStart`, `TransferData`, `TransferExit`, `ProcessSwPackage`, `Activate`, `Rollback`, `RevertProcessedSwPackages`, `Cancel`, `Finish` and optional `Suspend`/`Resume` (R24-11). | `SWE.2` / `REQ-SY-IF-002`, `SWS_UCM_00385` | ASIL-B / SEC · P1 | `ITP-OTA-003`, UCM service state conformance bench | `UC-OTA-002`, `UC-OTA-004`, `UC-OTA-005` |
| `REQ-OTA-IF-003` | Safety heartbeat and safe-state status from `ECU-SY-SAFE` shall be CAN FD with E2E CRC/counter/DataID and, where configured, SecOC MAC/freshness; E2E failure shall force safe default substitution before any DCM action. | `SYS.2` / `REQ-SY-IF-001` | ASIL-D · P1 | `ITP-OTA-004`, bus fault injector | `UC-OTA-004`, `UC-OTA-005` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-ENV-001` | The host partition shall meet UN R10 EMC and ISO 16750 / LV 124 transient, load-dump and temperature requirements; during programming, additional host power *(illustrative: 5-15 W across active targets)* and thermal headroom shall prevent thermal throttling from interrupting a session. | `HWE` / `REQ-SY-ENV-001`, `REQ-SY-ENV-003` | ASIL-B · P2 | `ATP-OTA-008`, EMC and thermal chamber campaign run | `UC-OTA-002`, `UC-OTA-004` |
| `REQ-OTA-ENV-002` | Commit records, monotonic counters and RXSWIN evidence shall survive power loss during NVM write through CRC-checked atomic double-buffered updates and last-known-good fallback; `ECU-SY-SAFE` remains powered on an independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | ASIL-D / SEC · P1 | `ITP-OTA-005`, power-cut-at-write integration rig | `UC-OTA-005`, `UC-OTA-006` |

---
