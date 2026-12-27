# ECU-SY-UCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ucm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ucm.md).

## 3. Mandatory Requirements (8 Types, 17 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-FUN-001` | `ECU-SY-UCM` shall accept `TransferStart`/`TransferData`/`TransferExit` with sequential `blockCounter` starting at `0x01` (`[SWS_UCM_00145]`), verify per-block CRC/hash and stage only into the inactive B partition, leaving the active A slot unchanged. | `SWE.1` / AUTOSAR `[SWS_UCM_00145]` | ASIL-B / SEC · P1 | `ATP-UCM-001`, staged-block hash and active-slot integrity bench | `UC-UCM-001` |
| `REQ-UCM-FUN-002` | The cluster shall parse `ActionType` (`kInstall`, `kRemove`, `kUpdate`, `kUpdateConfiguration`) in `ProcessSwPackage` (`[SWS_UCM_00132]`), perform B-partition dependency and variant coding checks, and coordinate `Activate` with State Management `PrepareUpdate`/`VerifyUpdate` before `Finish` or `Rollback`. | `SWE.1` / `[SWS_UCM_00132]`, `[SWS_VUCM_01212]`, `[SWS_VUCM_01214]` | ASIL-B / SEC · P1 | `ATP-UCM-002`, AP UCM/SM conformance bench | `UC-UCM-002`, `UC-UCM-003` |
| `REQ-UCM-FUN-003` | On `kCancelling`, `kVerificationFailed`, dependency failure, safety fault or boot-confirmation timeout, UCM shall execute `Rollback` (`PrepareRollback` per Function Group, optional `ResetMachine`) and `RevertProcessedSwPackages`, restoring last-known-good software and diagnostic communication settings. | `SYS.2` / `[SWS_VUCM_01215]`, `[SWS_VUCM_01216]`, `[SWS_UCM_00110]` | ASIL-B(D) / SEC · P1 | `ATP-UCM-003`, rollback HIL and power-cycle recovery | `UC-UCM-004` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-PERF-001` | Manifest and package hash verdict shall be produced within *(illustrative: 200 ms)*, and `Activate` dependency check within *(illustrative: 2 s)*; download throughput shall be capped *(assumption: below 60 percent of available Ethernet bandwidth)* to preserve UDS timing. | `SWE.1` / `REQ-SY-PERF-003` | ASIL-B · P2 | `ITP-UCM-002`, WCET and concurrent UDS timing trace | `UC-UCM-001`, `UC-UCM-002` |
| `REQ-UCM-PERF-002` | Activation resolution by `Finish` or known-good rollback shall complete within one power cycle *(illustrative: <= 120 s including boot via `ECU-SY-BOOT`)*; rollback shall not require workshop tools. | `SYS.1` / `REQ-SY-PERF-002` | ASIL-B(D) · P1 | `ATP-UCM-003`, power-cycle rollback bench | `UC-UCM-004` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-SAFE-001` | `ECU-SY-UCM` shall have no direct actuator output path, shall not write `ECU-SY-SAFE` state, and shall abort activation and request rollback whenever safety heartbeats or E2E checks fail during activation or verification. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | ASIL-B(D) · P1 | `STP-UCM-003`, DFA and FFI bench with safety-fault injection | `UC-UCM-003`, `UC-UCM-004` |
| `REQ-UCM-SAFE-002` | Any slot-write integrity error, interrupted programming or commit-record corruption shall select the signed known-good slot and latch timestamped evidence in `ECU-SY-DEM` and `ECU-SY-EDR`; safety-relevant DTC reporting shall remain active even when `0x85 02` suspends non-safety DTCs. | `SYS.2` / `REQ-SY-SAFE-003` | ASIL-B(D) · P1 | `ATP-UCM-003`, `ITP-UCM-004`, power-cut-at-write rig | `UC-UCM-004` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-SEC-001` | UCM shall not assume authentication, access control, confidentiality or DoS protection; it shall consume only `ECU-SY-HSM`-verified package signatures, `ECU-SY-PKI` identity/revocation status and monotonic anti-rollback verdicts before `Activate` (AUTOSAR AP R24-11 UCM boundary). | `SYS.2` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-UCM-004`, unsigned/replayed/downgraded/revoked package negative suite | `UC-UCM-002`, `UC-UCM-003` |
| `REQ-UCM-SEC-002` | RXSWIN integrity validation data and the set of permissible software versions per RXSWIN shall be protected against unauthorised manipulation and traced to the manufacturer auditable register (UN R156 01 `7.1.1.3`/`7.1.4`, Annex 1). | `SYS.2` / UN R156 01 Annex 1 | SEC · P1 | `ATP-UCM-005`, per-approval register and manipulation audit | `UC-UCM-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-DIAG-001` | Diagnostic access shall be routed exclusively through `ECU-SY-DCM` with `0x10 0x02`, `0x29` Authentication (APCE/ACR; hardened `0x27` fallback), `0x28` CommunicationControl and `0x85 02` DTC suspension on affected targets; `0x85 01` and `0x28 01` shall be restored on commit or rollback. | `SWE.1` / `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` | ASIL-B / SEC · P1 | `ATP-UCM-006`, UDS/DoIP session-restore conformance | `UC-UCM-004` |
| `REQ-UCM-DIAG-002` | Active/inactive slot, package status, confirmed RXSWIN and failure reason shall be readable through named DIDs/RIDs via `ECU-SY-DCM`; unauthenticated privileged writes return NRC `0x33`/`0x34`, long operations may use `0x78` ResponsePending; illustrative DTC `SY_UCM_SLOT_CRC`, `SY_UCM_DEP_FAIL` and receiver `U0140-87` (FTB `0x87`) shall be readable via `0x19`. | `SWE.1` / `REQ-SY-DIAG-001`, UN R156 `7.2.1.2` | ASIL-B / SEC · P1 | `ATP-UCM-006`, DID/RID read and negative-response suite | `UC-UCM-003`, `UC-UCM-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-CFG-001` | Software-cluster manifests, variant coding, A/B partition bounds, RXSWIN-to-approval mapping and campaign thresholds shall be CRC-protected variant calibration with last-known-good fallback; reduced `VAR-CVAN-001` fleet scope is *(assumption)*. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-003` | ASIL-B / SEC · P1 | `ATP-UCM-007`, variant matrix and NVM CRC corruption test | `UC-UCM-002`, `UC-UCM-005` |
| `REQ-UCM-CFG-002` | DoIP TLS (port 3496) is optional in ISO 13400-2:2025; secured routing activation and RXSWIN DID exposure per Annex 1 ("at least via OBD") are *(assumptions)* to be confirmed at vehicle type level. | `SYS.2` / ISO 13400-2:2025 | SEC · P2 | `ATP-UCM-007`, routing-activation and OBD DID conformance | `UC-UCM-005` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-IF-001` | UCM shall expose `ara::com` UCM service methods `TransferStart`, `TransferData`, `TransferExit`, `ProcessSwPackage`, `Activate`, `Finish`, `Rollback`, `RevertProcessedSwPackages`, `Cancel` and optional `Suspend`/`Resume`, and interact with State Management `PrepareUpdate`/`VerifyUpdate`/`PrepareRollback`/`ResetMachine` and Execution Management per AUTOSAR AP R24-11. | `SWE.2` / `REQ-SY-IF-002` | ASIL-B / SEC · P1 | `ITP-UCM-003`, UCM/SM service state conformance bench | `UC-UCM-001`..`004` |
| `REQ-UCM-IF-002` | HSM verification verdicts, `ECU-SY-PKI` status, `ECU-SY-SAFE` heartbeat over CAN FD (E2E CRC/counter/DataID, SecOC MAC/freshness where configured) and SOME/IP progress status shall be consumed with E2E protection and published to `ECU-SY-OTA`, `ECU-SY-VHM` and `ECU-SY-DCM`. | `SYS.2` / `REQ-SY-IF-001` | ASIL-B · P1 | `ITP-UCM-002`, `ITP-UCM-004`, bus fault injector | `UC-UCM-003`, `UC-UCM-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-UCM-ENV-001` | Host partition shall meet UN R10 EMC and ISO 16750 / LV 124 transient, load-dump and temperature requirements; additional campaign power *(illustrative: 5-15 W across active targets)* and thermal headroom shall avoid throttling-induced abort. | `HWE` / `REQ-SY-ENV-001`, `REQ-SY-ENV-003` | ASIL-B · P2 | `ATP-UCM-008`, EMC and thermal-chamber campaign run | `UC-UCM-001`, `UC-UCM-003` |
| `REQ-UCM-ENV-002` | A/B commit records, `blockCounter`, RXSWIN status and history records shall survive power loss through CRC-checked atomic double-buffered updates with last-known-good fallback; `ECU-SY-SAFE` remains powered on an independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | ASIL-D / SEC · P1 | `ITP-UCM-005`, power-cut-at-write integration rig | `UC-UCM-004`, `UC-UCM-005` |

---
