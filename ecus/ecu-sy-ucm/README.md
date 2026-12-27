# ECU-SY-UCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ucm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ucm.md).

# ECU-SY-UCM — Update & Configuration Manager (AUTOSAR AP UCM) Deep Per-ECU Dossier

**Canonical ID:** `ECU-SY-UCM` (Update & Configuration Manager, AUTOSAR AP UCM)  
**Domain:** D8 — Safety, Cybersecurity, OTA, Diagnostics & Health  
**Layer:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Active derivation, **Status**: Approved (aligned to [D8 domain specification](../domains/08-safety-cyber-ota-diagnostics.md))  
**Baseline:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (entry `ECU-SY-UCM`, `DERIVED`, `HPC-CENTRAL`, `ASIL-B / SEC`), [web-evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md), [coverage manifest](./COVERAGE_MANIFEST.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), sibling [ECU-SY-OTA dossier](./ecu-sy-ota.md).  
**Toolchain reference (local-only; plain-code reference, no link):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`).

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-UCM` is the **AUTOSAR Adaptive Platform host-level Update and Configuration Management functional cluster** on `HPC-CENTRAL`. It receives Software Packages and their manifests from `ECU-SY-OTA` (the vehicle-level V-UCM Master), verifies package integrity and B-partition dependency consistency, stages verified blocks into the inactive A/B slot via `TransferStart`/`TransferData`/`TransferExit` and `ProcessSwPackage`, coordinates `Activate` with State Management (`PrepareUpdate`/`VerifyUpdate`), and resolves the activation by `Finish` (partition swap and copy of the new inactive slot) or `Rollback`/`RevertProcessedSwPackages` on failure. It enforces RXSWIN compatibility per UN R156 01 `7.1.1.3`/`7.1.4` before activation and reports status, DTCs and security events through `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-SOC` and `ECU-SY-EDR`.

AUTOSAR R24-11/R26-11 baseline (retrieved 2026-12-26): the **UCM / V-UCM split** assigns vehicle-wide campaign coordination, backend package reception and multi-target orchestration to **V-UCM**, while per-machine **UCM** processes, activates, verifies, finishes or rolls back its own Software Clusters. V-UCM `[SWS_VUCM_01212]` asks UCMs to `Activate` on transition to `kActivating`; `[SWS_VUCM_01214]` commits (`Finish`) on all campaign UCMs after `VehicleCheck` returns `True` in `kVehicleChecking`; `[SWS_VUCM_01215]` invokes `Rollback` and `RevertProcessedSwPackages` on transition to `kCancelling`; `[SWS_VUCM_01216]` calls `Finish` after successful rollback in `kCancelling` (<https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf>, <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf>). Host UCM `[SWS_UCM_00132]` parses `ActionType` (`kInstall`, `kRemove`, `kUpdate`, `kUpdateConfiguration`) from metadata; `Activate` raises `kVerificationFailed` on State Management verification failure; `[SWS_UCM_00110]` calls `PrepareRollback` per Function Group and optional `ResetMachine`; `[SWS_UCM_00145]` starts `blockCounter` at `0x01` and increments per block (<https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf>, <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf>). Production errors include `UCM_ROLLBACK_FAILED`, `UCM_UPDATE_VERIFICATION_REJECTED`, `HISTORY_RECORD_FAILED` and `UCM_PREPAREROLLBACK_REJECTED`.

Regulatory baseline: UN R156 01 series (in force 2026-06-04) inserts `7.1.1.3` requiring a dedicated RXSWIN for every UN Regulation No. X approval whose type-approval-relevant software is updated and `7.1.4` prohibiting updates to registered 01-series vehicles unless every assessed approval has an assigned RXSWIN; `7.2.1.2` and Annex 1 require RXSWIN manipulation protection and readability (at least via OBD) traced to the auditable register (<https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf>). ISO 24089:2023 (+ Amd 1:2024) specifies organisational and project-level software update engineering without prescribing specific technologies (<https://www.iso.org/standard/77796.html>).

**Design invariant (freedom from interference, ISO 26262-9 Clause 7):** `ECU-SY-UCM` has **no direct actuator output path**, does not initiate backend downloads, does not expose diagnostic services directly and does not enforce authentication or access control on its own (sourced boundary: AUTOSAR AP R24-11 UCM SWS). Those responsibilities are held by `ECU-SY-OTA` (V-UCM), `ECU-SY-HSM`/`ECU-SY-PKI` (trust), `ECU-SY-DCM` (diagnostics) and `ECU-SY-SAFE` (safe state). Update-plane faults shall never inhibit a safe stop.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-UCM` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **No (primary)** | ASIL-B(D) / SEC update cluster; ASIL-D safe-state gate owned by `ECU-SY-SAFE` |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | No regional load drive; staging targets are A/B partitions on `HPC-CENTRAL` |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign? | **Yes — primary** | Host UCM functional cluster sits on `HPC-CENTRAL` AP partition beside V-UCM |
| `G4` | Safety redundancy or OEM variant portability required? | **Yes — secondary (SHARED)** | Independent `ECU-SY-SAFE` supervisor and `ECU-SY-BOOT` rollback authority; DFA over shared HPC resources |
| `G5` | Legacy certified supplier black box retained? | **No** | Derived from AUTOSAR AP UCM functional cluster |

**Committed gate path:** `G3 + G4`, matching the D8 domain derivation row for `ECU-SY-UCM`.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-UCM`, `DERIVED` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-CENTRAL`, AUTOSAR AP partition with A/B inactive slot; paired with `ECU-SY-OTA` (V-UCM), `ECU-SY-HSM`, `ECU-SY-BOOT` and `ECU-SY-SAFE` |
| SoC class | Dual high-performance HPC SoC + safety MCU + HSM *(illustrative selection: HPC partition plus HSM from catalogue)* |
| OS / middleware | AUTOSAR AP POSIX OS, `ara::com` (SOME/IP + SOME/IP-SD), UCM functional cluster R24-11/R26-11, State Management (SM), Execution Management (EM), StbM, Dem/DCM bridge |
| Transfer contract | `TransferStart`, `TransferData`, `TransferExit` with sequential `blockCounter` starting at `0x01` (`[SWS_UCM_00145]`); `ProcessSwPackage` with `ActionType` (`[SWS_UCM_00132]`); `Activate`, `Finish`, `Rollback`, `RevertProcessedSwPackages`, `Cancel`, optional `Suspend`/`Resume`; `GetSwClusterInfo`, `GetSwClusterManifestInfo`, `GetSwPackages` |
| Diagnostics | Diagnostic services are **not** provided by UCM itself; routed through `ECU-SY-DCM` using UDS ISO 14229-1:2026 `0x10 0x02`, `0x29` Authentication (APCE/ACR; `0x27` fallback), `0x22` slot/RXSWIN DID, `0x85 02/01`, `0x28 01/03`, `0x19`, NRC `0x33`/`0x34`, `0x78` ResponsePending; DoIP ISO 13400-2:2025 |
| Safety / security | ASIL-B(D) / SEC *(assumption pending OEM HARA)*; ISO 26262-9 Clause 7 DFA, ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series `7.1.1.3`/`7.1.4`, ISO 24089:2023 |
| Timing / storage | Inactive B partition margin *(assumption: >= 2x active image size per A/B host, per D8 `REQ-SY-CFG-003`)*; manifest + package hash verification *(illustrative: <= 200 ms)*; `Activate` dependency check *(illustrative: <= 2 s)*; activation/rollback resolution within one power cycle *(illustrative: <= 120 s via `ECU-SY-BOOT`)* |
| Power / environmental | HPC partition share *(illustrative: 4-8 W of 25-45 W `HPC-CENTRAL` envelope, peak 65 W)*; campaign incremental draw *(illustrative: 5-15 W across active targets)*; 12 V SoC floor *(assumption: 30 percent)*; junction limit *(illustrative: 105 degC)*; UN R10 EMC, ISO 16750 / LV 124; ambient *(illustrative: -20 to +65 degC)* |

### 1.4 Variant Applicability

| Variant | `ECU-SY-UCM` scope | RXSWIN / A&B policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full host UCM cluster | A/B slots, `Finish`/`Rollback`, dedicated RXSWIN per affected approval | D8 Section 8; UN R156 01 |
| `VAR-PSUV-001` | Included, full campaign scope with predictive-health precondition consumer | Same A/B and RXSWIN policy | D8 Section 8 |
| `VAR-CVAN-001` | Reduced fleet scope *(assumption)* | A/B slots and rollback mandatory in every variant | D8 Section 8 |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  VUCM["ECU-SY-OTA V-UCM master campaign"] --> TRANS["SWC-UCM-TRANS TransferStart Data Exit"]
  HSM["ECU-SY-HSM signature and hash verdict"] --> TRANS
  PKI["ECU-SY-PKI signing identity status"] --> RXSW["SWC-UCM-RXSW per approval RXSWIN gate"]
  TRANS --> BSLOT["Inactive B partition and ProcessSwPackage"]
  BSLOT --> ACT["SWC-UCM-ACT Activate and dependency check"]
  RXSW --> ACT
  SM["AUTOSAR AP SM PrepareUpdate VerifyUpdate"] --> ACT
  ACT --> FIN["Finish commit and partition swap"]
  ACT --> RB["SWC-UCM-RB Rollback and RevertProcessedSwPackages"]
  RB --> BOOT["ECU-SY-BOOT known-good slot and ResetMachine"]
  FIN --> DCM["ECU-SY-DCM status DID and DTC readout"]
  RB --> DEM["ECU-SY-DEM DTC and freeze frame"]
  RB --> EDR["ECU-SY-EDR write-once evidence"]
  SAFE["ECU-SY-SAFE independent safety plane"] --> GATE["Hard-wired safe-state gate"]
  RB -. "FFI barrier ISO 26262-9 Clause 7 no actuator path" .-> SAFE
```

Diagram 1 traces `REQ-UCM-SAFE-001`, `REQ-UCM-IF-001` and the V-UCM/UCM split boundary.

---

## 2. Use Cases

| Use-case ID | Name | Actor / Trigger | Observable outcome | Trace to baseline |
|---|---|---|---|---|
| `UC-UCM-001` | Verified block staging into inactive B slot | V-UCM `TransferStart` / `TransferData` | Sequential `blockCounter` from `0x01` (`[SWS_UCM_00145]`), CRC/hash verified, active A slot untouched | AUTOSAR `[SWS_UCM_00145]`; `REQ-SY-IF-002` |
| `UC-UCM-002` | `ProcessSwPackage` and B-partition dependency check | Verified package registered | `ActionType` parsed (`[SWS_UCM_00132]`), B-partition consistency with installed software checked before activation | AUTOSAR EXP Platform Design 13.4 |
| `UC-UCM-003` | `Activate`, `VerifyUpdate` and `Finish` | V-UCM `kActivating` / `kVehicleChecking` | SM `PrepareUpdate`/`VerifyUpdate` succeed, activation confirmed, V-UCM `VehicleCheck=True` triggers `Finish` (`[SWS_VUCM_01214]`) | `[SWS_VUCM_01212]`, `[SWS_VUCM_01214]` |
| `UC-UCM-004` | `Rollback`, `RevertProcessedSwPackages` and recovery | `kCancelling`, `kVerificationFailed`, safety heartbeat loss or boot confirmation timeout | `PrepareRollback` per Function Group (`[SWS_UCM_00110]`), optional `ResetMachine`, known-good slot restored, `0x85 01`/`0x28 01` restored via DCM | `[SWS_VUCM_01215]`, `[SWS_VUCM_01216]`, `[SWS_UCM_00110]` |
| `UC-UCM-005` | Per-approval RXSWIN gate and read-only DID | Campaign affects type-approval-relevant software | Dedicated RXSWIN for every assessed Regulation No. X approval verified (`7.1.1.3`/`7.1.4`); missing RXSWIN blocks activation; status readable via `ECU-SY-DCM` | UN R156 01 `7.1.1.3`/`7.1.4`, Annex 1 |

### 2.1 UCM Package Activation and Rollback Decision Flowchart

```mermaid
flowchart TD
  START["V-UCM TransferStart and package manifest"] --> BLK{"blockCounter from 0x01 sequential and CRC hash valid"}
  BLK -- "No" --> REVERT["RevertProcessedSwPackages and report failure"]
  BLK -- "Yes" --> ACTTYPE["ProcessSwPackage ActionType parse per SWS_UCM_00132"]
  ACTTYPE --> DEP{"B partition dependency and variant check pass"}
  DEP -- "No" --> REVERT
  DEP -- "Yes" --> RX{"Dedicated RXSWIN for every assessed approval present"}
  RX -- "No" --> DENY["Block activation per R156 01 7.1.4 and report DTC"]
  RX -- "Yes" --> ACT["Activate and SM PrepareUpdate VerifyUpdate"]
  ACT --> VER{"Verification pass and safety heartbeat healthy"}
  VER -- "No" --> RB["Rollback PrepareRollback and optional ResetMachine"]
  VER -- "Yes" --> VC{"V-UCM VehicleCheck True"}
  VC -- "Yes" --> FIN["Finish partition swap and publish new RXSWIN status"]
  VC -- "No" --> RB
  RB --> RBC{"Rollback and RevertProcessedSwPackages succeed"}
  RBC -- "Yes" --> REST["Restore 0x85 01 and 0x28 01 and report campaign failed"]
  RBC -- "No" --> FAIL["Raise UCM_ROLLBACK_FAILED and latch Dem EDR evidence"]
```

Diagram 2 realises `UC-UCM-001` through `UC-UCM-005` and cites AUTOSAR R24-11 UCM/V-UCM requirements and UN R156 01 series.

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

### 4.1 Level Chain and Status Gates

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-UCM-DOM-001` | `ATP-UCM-007` | Regulatory scope: UN R156 + 01 series `7.1.1.3`/`7.1.4`/`7.2.1.2`/Annex 1, UN R155 [2025/5], ISO 24089:2023, ISO/SAE 21434:2021, UN R10/ISO 16750 across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | ASIL-B(D) / SEC | `REQ-SY-DOM-001`, `REQ-UCM-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS-UCM-001` | `STP-UCM-001` | Vehicle-level host-update goal: only verified, dependency-consistent and RXSWIN-compliant software becomes active, with automatic recovery to known-good and safe stop preserved. | ASIL-B(D) / SEC | `SYS-SY-001`, `UC-UCM-001`..`005` | **Status**: Approved |
| `HAZ` | `HAZ-UCM-001` | `STP-UCM-002` | Joint HARA/TARA: corrupted inactive slot, inconsistent B-partition dependencies, activation of unsigned/downgraded package, RXSWIN manipulation, rollback failure, HPC shared-resource starvation; ASIL and TARA allocation. | ASIL-D / SEC | `HAZ-SY-001`, `REQ-UCM-SAFE-001` | **Status**: Approved |
| `SYS.2` | `SYS-UCM-002` | `STP-UCM-003` | Allocation to `HPC-CENTRAL` AP UCM partition, inactive B slot, `ara::com` UCM/SM/EM interfaces, HSM/PKI trust, `ECU-SY-BOOT` rollback authority and `ECU-SY-SAFE` supervisor; FTTI and FFI criteria. | ASIL-B(D) / SEC | `SYS-SY-002`, `REQ-UCM-SAFE-002` | **Status**: Approved |
| `HWE` | `ARCH-UCM-HWE-001` | `ITP-UCM-001` | A/B flash banks with unlocked margin, HSM accelerator, independent safety-island supply and clock, power-fail atomic commit and RXSWIN NVM support. | ASIL-D / SEC | `ARCH-SY-HWE-001`, `REQ-UCM-ENV-002` | **Status**: Approved |
| `SWE.1` | `REQ-UCM-SWE-001` | `ITP-UCM-002` | Software and SSR: `blockCounter`/CRC staging, `ActionType` parsing, dependency check, RXSWIN gate, activation verification, rollback and Dem/DCM reporting. | ASIL-B(D) / SEC | `REQ-SY-SWE-001`, `REQ-UCM-FUN-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-UCM-SWC-001` | `ITP-UCM-003` | Four SWCs on AUTOSAR AP, `ara::com` ports, runnable scheduling, UCM/SM/EM/HSM/DCM interfaces and separation from safety-plane SWCs. **Implements**: `SYS-UCM-002`, `REQ-UCM-SWE-001` | ASIL-B(D) / SEC | `ARCH-SY-SWC-001`, `REQ-UCM-IF-001`..`002` | **Status**: Approved |
| `SWE.3` | `MOD-UCM-001` | `UTP-UCM-001` | Module contracts: sequential `blockCounter` verifier, ActionType/dependency matrix, activation phase FSM, dual-inverted commit record, RXSWIN ledger and rollback decision/error mapper. | ASIL-B(D) / SEC | `MOD-SY-001`, `MOD-SY-002` | **Status**: Approved |
| `SWE.4` | `MOD-UCM-002` | `UTP-UCM-002` | Code-level constructs: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, atomic commit invariant, power-fail-safe NVM update, MC/DC evidence *(assumption: 100 percent MC/DC on ASIL-B(D) activation/rollback gates)*. | ASIL-B(D) / SEC | `MOD-SY-002`, `REQ-UCM-ENV-002` | **Status**: Approved |

### 4.2 Paired Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-UCM-001` | Acceptance | `REQ-UCM-FUN-001`, `REQ-UCM-PERF-001` | Sequential staging and active-slot protection | `blockCounter` from `0x01`, CRC/hash pass, out-of-order or corrupt block rejected, active A hash unchanged | AP transfer bench | **Status**: Approved |
| `ATP-UCM-002` | Acceptance | `REQ-UCM-FUN-002`, `REQ-UCM-IF-001` | `ProcessSwPackage`, dependency and activation conformance | All `ActionType` values, B-partition dependency check, SM `PrepareUpdate`/`VerifyUpdate`, `Finish` after `VehicleCheck=True` | AP UCM/SM co-sim | **Status**: Approved |
| `ATP-UCM-003` | Acceptance | `REQ-UCM-FUN-003`, `REQ-UCM-PERF-002`, `REQ-UCM-SAFE-002` | Rollback and safe-stop preservation | `kCancelling` and `kVerificationFailed` yield `PrepareRollback`, `ResetMachine`, `RevertProcessedSwPackages`; known-good active within one power cycle *(illustrative: <= 120 s)*; Dem/EDR latched | Power-cycle rollback HIL | **Status**: Approved |
| `ATP-UCM-004` | Acceptance | `REQ-UCM-SEC-001` | Trust boundary negative suite | Unsigned, replayed, downgraded and revoked packages rejected before activation; auth remains in `ECU-SY-DCM`/V-UCM | HSM negative test suite | **Status**: Approved |
| `ATP-UCM-005` | Acceptance | `REQ-UCM-SEC-002`, `REQ-UCM-DIAG-002` | RXSWIN per-approval gate and DID | Dedicated RXSWIN per assessed Regulation No. X approval verified; manipulation detected; read-only DID and auditable register consistent | RXSWIN register audit rig | **Status**: Approved |
| `ATP-UCM-006` | Acceptance | `REQ-UCM-DIAG-001`..`002` | Routed UDS/DoIP and session restore | `0x29`/`0x27` gating, `0x85 01`/`0x28 01` restored, NRC `0x33`/`0x34`, `0x78` permitted, `SY_UCM_SLOT_CRC`/`SY_UCM_DEP_FAIL`/`U0140-87` readable | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-UCM-007` | Acceptance | `REQ-UCM-DOM-001`, `REQ-UCM-CFG-001`..`002`, `REQ-UCM-ENV-001` | Variant, calibration and environment | Correct cluster/partition per variant; CRC-corrupt calibration falls back; EMC/thermal campaign immunity | Variant matrix + chamber | **Status**: Approved |
| `ATP-UCM-008` | Acceptance | `REQ-UCM-ENV-001` | Thermal and power campaign envelope | No thermal-throttling abort within qualified power/ambient window | Thermal chamber + UN R10 bench | **Status**: Approved |
| `STP-UCM-001` | System | `SYS-UCM-001` | Vehicle-level host activation and recovery goal | Authentic, dependency-consistent, RXSWIN-compliant activation; known-good recovery without workshop | Full vehicle HIL | **Status**: Approved |
| `STP-UCM-002` | System | `HAZ-UCM-001` | HARA/TARA consistency | Every ASIL-D or TARA-high hazard has TSR and control allocation | Traceability and DFA review | **Status**: Approved |
| `STP-UCM-003` | System | `SYS-UCM-002`, `REQ-UCM-SAFE-001` | Cross-ECU allocation and FFI | Safety plane unaffected by UCM, OTA or DCM faults; shared-resource DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-UCM-001` | Integration | `ARCH-UCM-HWE-001` | A/B hardware boundary | Bank isolation, HSM acceleration, atomic commit under power cut, independent safety supply | Board-level fault injection | **Status**: Approved |
| `ITP-UCM-002` | Integration | `REQ-UCM-IF-002`, `REQ-UCM-SWE-001` | E2E, SecOC and HSM verdict interaction | CRC/counter/DataID and SecOC MAC/freshness independently enforced; integrity failure aborts activation | Bus fault injector | **Status**: Approved |
| `ITP-UCM-003` | Integration | `ARCH-UCM-SWC-001`, `REQ-UCM-IF-001` | `ara::com` UCM/SM/EM integration | Transfer sequence, dependency check, `PrepareUpdate`/`VerifyUpdate`/`PrepareRollback`/`ResetMachine` and status consistent | AP integration bench | **Status**: Approved |
| `ITP-UCM-004` | Integration | `REQ-UCM-SAFE-001`, `REQ-UCM-SAFE-002` | Safety heartbeat during activation | Missed heartbeat or E2E loss aborts activation and requests rollback | Network + supervisor co-sim | **Status**: Approved |
| `ITP-UCM-005` | Integration | `REQ-UCM-ENV-002` | Atomic NVM commit and RXSWIN | Commit record, `blockCounter`, history and RXSWIN remain CRC-valid after write interruption | Power-cut integration rig | **Status**: Approved |
| `UTP-UCM-001` | Unit | `MOD-UCM-001` | Module contracts and defensive guards | `blockCounter`, ActionType/dependency matrix, phase FSM, dual-inverted commit and error mapper match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-UCM-002` | Unit | `MOD-UCM-002` | MISRA/CERT and boundary tests | Zero dynamic allocation, bounded loops, static analysis clean, branch/MC/DC target met | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate; no draft artifact may be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is Approved, the derived ID appears in the bidirectional traceability matrix below, and its paired test artifact has a pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Every `REQ-UCM-*` maps to at least one `ATP-UCM-*`; every `SYS-UCM-*` to `STP-UCM-*`; every `ARCH-UCM-*` to `ITP-UCM-*`; every `MOD-UCM-*` to `UTP-UCM-*`.
4. Joint functional-safety and CSMS/TARA sign-off is required for `HAZ-UCM-001`, `STP-UCM-003` and `ATP-UCM-003` because the update plane shares HPC power, clock, bus and key management with V-UCM and SOC partitions.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-UCM-001`, `UC-UCM-002` | `REQ-UCM-FUN-001`..`002`, `REQ-UCM-PERF-001`, `REQ-UCM-IF-001`, `REQ-UCM-SEC-001` | `ATP-UCM-001`, `ATP-UCM-002`, `ATP-UCM-004` | `SYS-UCM-001`, `SYS-UCM-002`, `HAZ-UCM-001` | `STP-UCM-001`, `STP-UCM-002`, `STP-UCM-003` | `ARCH-UCM-HWE-001`, `ARCH-UCM-SWC-001` | `ITP-UCM-001`, `ITP-UCM-002`, `ITP-UCM-003` | `MOD-UCM-001`, `MOD-UCM-002` | `UTP-UCM-001`, `UTP-UCM-002` |
| `UC-UCM-003` | `REQ-UCM-FUN-002`, `REQ-UCM-SAFE-001`, `REQ-UCM-IF-002`, `REQ-UCM-ENV-001` | `ATP-UCM-002`, `ATP-UCM-008` | `SYS-UCM-001`, `SYS-UCM-002`, `HAZ-UCM-001` | `STP-UCM-001`, `STP-UCM-003` | `ARCH-UCM-SWC-001` | `ITP-UCM-003`, `ITP-UCM-004` | `MOD-UCM-001` | `UTP-UCM-001` |
| `UC-UCM-004` | `REQ-UCM-FUN-003`, `REQ-UCM-PERF-002`, `REQ-UCM-SAFE-001`..`002`, `REQ-UCM-DIAG-001`, `REQ-UCM-ENV-002` | `ATP-UCM-003`, `ATP-UCM-006` | `SYS-UCM-001`, `SYS-UCM-002`, `HAZ-UCM-001` | `STP-UCM-001`, `STP-UCM-002`, `STP-UCM-003` | `ARCH-UCM-HWE-001`, `ARCH-UCM-SWC-001` | `ITP-UCM-004`, `ITP-UCM-005` | `MOD-UCM-001`, `MOD-UCM-002` | `UTP-UCM-001`, `UTP-UCM-002` |
| `UC-UCM-005` | `REQ-UCM-SEC-002`, `REQ-UCM-DIAG-002`, `REQ-UCM-CFG-001`..`002` | `ATP-UCM-005`, `ATP-UCM-006`, `ATP-UCM-007` | `SYS-UCM-002`, `HAZ-UCM-001` | `STP-UCM-002`, `STP-UCM-003` | `ARCH-UCM-SWC-001` | `ITP-UCM-005` | `MOD-UCM-001` | `UTP-UCM-001` |

### 4.5 V-Model Development and Verification Arms

```mermaid
flowchart LR
  DOM["DOM REQ-UCM-DOM-001"] --> SYS1["SYS.1 SYS-UCM-001"]
  SYS1 --> HAZ["HAZ HAZ-UCM-001"]
  HAZ --> SYS2["SYS.2 SYS-UCM-002"]
  SYS2 --> HWE["HWE ARCH-UCM-HWE-001"]
  SYS2 --> SWE1["SWE.1 REQ-UCM-SWE-001"]
  SWE1 --> SWE2["SWE.2 ARCH-UCM-SWC-001"]
  SWE2 --> SWE3["SWE.3 MOD-UCM-001"]
  SWE3 --> SWE4["SWE.4 MOD-UCM-002"]
  DOM -. "paired" .-> A1["ATP-UCM-007"]
  SYS1 -. "paired" .-> S1["STP-UCM-001"]
  HAZ -. "paired" .-> S2["STP-UCM-002"]
  SYS2 -. "paired" .-> S3["STP-UCM-003"]
  HWE -. "paired" .-> I1["ITP-UCM-001"]
  SWE1 -. "paired" .-> I2["ITP-UCM-002"]
  SWE2 -. "paired" .-> I3["ITP-UCM-003"]
  SWE3 -. "paired" .-> U1["UTP-UCM-001"]
  SWE4 -. "paired" .-> U2["UTP-UCM-002"]
```

Diagram 3 shows bidirectional pairing for `REQ-UCM-DOM-001` through `MOD-UCM-002`.

---

## 5. SWC Partitioning and Operating-State Machine (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Partition / runnable / trigger | Interface contract | ASIL / SEC |
|---|---|---|---|---|
| `SWC-UCM-TRANS` | Refines `SWC-SY-UCMACT` transfer path | AUTOSAR AP ASIL-B/SEC partition; `Transfer_Run` on V-UCM block indication, `ProcessSwPackage_Run` on complete package | Consumes `TransferStart`/`TransferData`/`TransferExit` with `blockCounter` from `0x01`, HSM hash verdict; outputs `VerifiedPackageRef` and inactive B slot write status | ASIL-B(D) / SEC |
| `SWC-UCM-ACT` | Refines `SWC-SY-UCMACT` activation path | AUTOSAR AP ASIL-B/SEC partition; `DependencyCheck_Run`, `Activate_Run`, `Finish_Run` | Consumes `VerifiedPackageRef`, RXSWIN gate, SM `PrepareUpdate`/`VerifyUpdate`; outputs activation verdict and `VehicleCheck` readiness | ASIL-B(D) / SEC |
| `SWC-UCM-RB` | Rollback and cancel orchestrator | AUTOSAR AP ASIL-B(D)/SEC partition; `Rollback_Run` on `kCancelling`/`kVerificationFailed`, `Revert_Run` on cancel | Consumes heartbeat status, UCM production errors; invokes `PrepareRollback`, optional `ResetMachine`, `RevertProcessedSwPackages`; outputs Dem/EDR evidence | ASIL-B(D) / SEC |
| `SWC-UCM-RXSW` | Per-approval RXSWIN compatibility gate | AUTOSAR AP SEC partition; `RxswinCheck_Run` on manifest and commit | Consumes VIN, variant coding, UN R156 01 per-approval RXSWIN register and HSM MAC; outputs `RxswinCompatibility` and read-only DID data | ASIL-B / SEC |

**Operating modes of `ECU-SY-UCM`:**

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> PREPARING: V-UCM TransferStart and verified manifest
  PREPARING --> ACTIVATING: ProcessSwPackage and dependency and RXSWIN pass
  PREPARING --> ROLLING_BACK: Block CRC or dependency or RXSWIN fail
  ACTIVATING --> VERIFYING: Activate and SM PrepareUpdate VerifyUpdate
  VERIFYING --> FINISHING: VehicleCheck True and confirmation pass
  VERIFYING --> ROLLING_BACK: kVerificationFailed or heartbeat loss
  FINISHING --> IDLE: Finish and partition swap complete
  ROLLING_BACK --> ROLLED_BACK: PrepareRollback ResetMachine and Revert succeed
  ROLLED_BACK --> IDLE: Restore 0x85 01 and 0x28 01 and report failure
```

Diagram 4 realises the three AUTOSAR UCM phases (preparation, activation, cleaning up) plus the explicit rollback branch.

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-UCM-TRANS` — Staging and `ProcessSwPackage`

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  VUCM["V-UCM TransferStart Data Exit"] --> CNT["Sequential blockCounter verifier starting at 0x01"]
  HSM["ECU-SY-HSM hash verdict"] --> CRC["Per block CRC and whole image hash"]
  CNT --> CRC
  CRC --> BSLOT["Inactive B partition writer"]
  BSLOT --> ACTTYPE["ProcessSwPackage ActionType parser"]
  ACTTYPE --> DEP["B partition dependency and variant check"]
  DEP --> OUT["VerifiedPackageRef to SWC-UCM-ACT"]
  CRC -- "Replay or CRC fail" --> REV["RevertProcessedSwPackages and SY_UCM_SLOT_CRC"]
  DEP -- "Inconsistent" --> REV
```

Diagram 5 cites `REQ-UCM-FUN-001`..`002`, `[SWS_UCM_00145]` and `[SWS_UCM_00132]`.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  BLK["TransferData block received"] --> SEQ{"blockCounter equals expected from 0x01"}
  SEQ -- "No" --> SAFE["Reject block and request RevertProcessedSwPackages"]
  SEQ -- "Yes" --> HASH{"CRC and HSM image hash pass"}
  HASH -- "No" --> SAFE
  HASH -- "Yes" --> SLOT{"Target is inactive B partition only"}
  SLOT -- "No" --> SAFE
  SLOT -- "Yes" --> DEP{"ActionType and dependency check pass"}
  DEP -- "No" --> SAFE
  DEP -- "Yes" --> PKG["Register VerifiedPackageRef and report progress"]
  SAFE --> DTC["Report SY_UCM_SLOT_CRC and preserve active A slot"]
```

Diagram 6 realises `UC-UCM-001`/`UC-UCM-002` with explicit active-slot-preserving fail-safe branch.

### 6.2 `SWC-UCM-ACT`, `SWC-UCM-RB` and `SWC-UCM-RXSW` — Activation and Rollback Sequence

```mermaid
sequenceDiagram
  participant VUCM as "ECU-SY-OTA V-UCM"
  participant ACT as "SWC-UCM-ACT"
  participant RX as "SWC-UCM-RXSW"
  participant SM as "AUTOSAR AP SM"
  participant RB as "SWC-UCM-RB"
  participant BOOT as "ECU-SY-BOOT"
  participant DCM as "ECU-SY-DCM"
  VUCM->>ACT: Activate per SWS_VUCM_01212
  ACT->>RX: Request per approval RXSWIN compatibility
  RX-->>ACT: All assessed approvals have dedicated RXSWIN or deny
  alt RXSWIN and dependency valid
    ACT->>SM: PrepareUpdate and VerifyUpdate
    SM-->>ACT: Verification pass or kVerificationFailed
    alt Verification pass
      VUCM->>ACT: VehicleCheck True then Finish per SWS_VUCM_01214
      ACT->>BOOT: Publish confirmed commit
      ACT->>DCM: Expose new RXSWIN status DID
    else Verification failed or safety heartbeat lost
      ACT->>RB: Trigger Rollback
      RB->>SM: PrepareRollback per SWS_UCM_00110
      RB->>BOOT: Optional ResetMachine into known-good slot
      RB->>VUCM: RevertProcessedSwPackages and kCancelling completion
      RB->>DCM: Restore 0x85 01 and 0x28 01 and report SY_UCM_SLOT_CRC
    end
  else Missing RXSWIN per 7.1.4
    ACT-->>VUCM: Deny activation and cancel campaign
    ACT->>DCM: Expose RXSWIN failure DID and DTC
  end
```

Diagram 7 cites `[SWS_VUCM_01212]`, `[SWS_VUCM_01214]`, `[SWS_VUCM_01215]`, `[SWS_UCM_00110]`, UN R156 01 `7.1.1.3`/`7.1.4` and ISO 14229-1:2026 session restore.

### 6.3 `SWC-UCM-RXSW` — RXSWIN Per-Approval Gate State Machine

```mermaid
stateDiagram-v2
  [*] --> IDLE_RX
  IDLE_RX --> ASSESSING: Manifest affects type approval relevant software
  ASSESSING --> BOUND: Dedicated RXSWIN assigned to every assessed Regulation No. X approval
  ASSESSING --> BLOCKED: Missing RXSWIN per 7.1.4 or MAC manipulation detected
  BOUND --> COMMITTED: Activation confirmed and auditable register updated
  BOUND --> BLOCKED: Commit or register integrity check fail
  COMMITTED --> IDLE_RX: Next campaign manifest
  BLOCKED --> ASSESSING: Valid RXSWIN set provisioned by OEM SUMS
```

Diagram 8 realises `UC-UCM-005` and traces `REQ-UCM-SEC-002`, `REQ-UCM-DIAG-002` and UN R156 01 `7.1.1.3`/`7.1.4`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-UCM` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator output; no direct diagnostic service exposure; no auth enforcement assumed; safety heartbeat aborts activation; shared HPC supply/clock/bus/key DFA | `REQ-UCM-SAFE-001`, `STP-UCM-003`; OEM DFA pending |
| Functional safety | ASIL-B(D) / SEC *(assumption pending OEM HARA)*; ISO 26262-9:2018 Clause 7; ISO 21448:2022 SOTIF not applicable to update management | `HAZ-UCM-001`; OEM HARA pending |
| Cybersecurity / RXSWIN | Consumes HSM/PKI trust only; no authentication, access control, confidentiality or DoS protection of its own (sourced AUTOSAR boundary); UN R156 01 `7.1.1.3`/`7.1.4`/Annex 1 per-approval RXSWIN manipulation protection and OBD readability | `REQ-UCM-SEC-001`..`002`; OEM SUMS register contents pending |
| Diagnostics | Services routed via `ECU-SY-DCM`: `0x10 0x02`, `0x29` (preferred) / `0x27` (fallback), `0x22` slot/RXSWIN DID, `0x85 02/01`, `0x28`, `0x19`, NRC `0x33`/`0x34`, `0x78`; illustrative DTC `SY_UCM_SLOT_CRC`, `SY_UCM_DEP_FAIL`, receiver `U0140-87` (FTB `0x87`) | `REQ-UCM-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | AUTOSAR R24-11 method/requirement IDs and UN R156 01 paragraphs are sourced; timing, throughput, SoC floor, A/B margin, TLS enablement and RXSWIN DID exposure are *(illustrative)* or *(assumption)* with CRC fallback | `REQ-UCM-CFG-001`..`002`; OEM calibration freeze pending |

---

## Reality Cross-Check

- **AUTOSAR UCM/V-UCM split verified:** Public R24-11 and R26-11 specifications confirm V-UCM handles backend/diagnostic package reception, campaign orchestration and `kCancelling` rollback across UCMs, while host UCM handles `ProcessSwPackage`/`Activate`/`Finish`/`Rollback` in three phases (preparation, activation, cleaning up) with B-partition dependency checks. Exact requirement IDs `[SWS_VUCM_01212]`, `[SWS_VUCM_01214]`, `[SWS_VUCM_01215]`, `[SWS_VUCM_01216]`, `[SWS_UCM_00110]`, `[SWS_UCM_00132]` and `[SWS_UCM_00145]` were retrieved directly. Production error codes `UCM_ROLLBACK_FAILED`, `UCM_UPDATE_VERIFICATION_REJECTED`, `HISTORY_RECORD_FAILED` and `UCM_PREPAREROLLBACK_REJECTED` confirm that rollback and history failures are first-class integration concerns.
- **Security boundary reality:** AUTOSAR AP UCM explicitly does **not** initiate updates, manage backend download, expose diagnostic services, or enforce authentication, access control, confidentiality or DoS protection. `ECU-SY-UCM` therefore relies on `ECU-SY-OTA` (V-UCM), `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-SY-PKI` and `ECU-SY-SEC` for those controls; claiming them as UCM features would be a design error.
- **UN R156 01 series and ISO 24089 reality:** 01 series in force 2026-06-04 adds `7.1.1.3` (dedicated RXSWIN per Regulation No. X approval) and `7.1.4` (no update to registered 01-series vehicles unless every assessed approval has an RXSWIN), with Annex 1 manipulation protection and OBD readability. This makes `SWC-UCM-RXSW` a campaign precondition gate rather than a documentation afterthought. ISO 24089:2023 (+ Amd 1:2024) supplies organisational/project update-engineering process context and prescribes no specific technology.
- **Open gaps:** OEM SUMS certification evidence, HARA/TARA, exact partition sizes, campaign throughput, timing/WCET budgets, SoC floor, DTC allocation, RXSWIN register schema, DoIP TLS enablement and OBD DID exposure remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

- **Vehicle-level failure-point handoff (`VLP-014`, `VLP-015` (P0-4)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), whole-campaign cross-host A/B phase barrier and dedicated per-approval RXSWIN preconditions (`7.1.1.3`, `7.1.4`) must be evidenced before any type-approval-relevant activation *(residual vehicle-level proof item)*.
## References

1. AUTOSAR, *Specification of Update and Configuration Management*, R24-11 AP — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
2. AUTOSAR, *Specification of Vehicle Update and Configuration Management*, R24-11 AP (`[SWS_VUCM_01212]`, `[SWS_VUCM_01214]`, `[SWS_VUCM_01215]`, `[SWS_VUCM_01216]`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
3. AUTOSAR, *Specification of Vehicle Update and Configuration Management*, R26-11 AP — <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
4. AUTOSAR, *Explanation of Adaptive Platform Design*, R24-11 AP (Section 13.4 UCM processing and activating phases) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
5. AUTOSAR, *Specification of State Management*, R24-11 AP (`PrepareRollback`, `PrepareUpdate`, `VerifyUpdate`, `ResetMachine`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf> — accessed 2026-12-26.
6. UNECE, *Proposal for a new 01 series of amendments to UN Regulation No. 156*, ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
7. UNECE, *UN Regulation No. 156 — Software update and software update management system* — <https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf> — accessed 2026-12-26.
8. ISO, *ISO 24089:2023 — Road vehicles, software update engineering* — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
9. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
10. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
11. ISO, *ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP)* — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
12. ISO, *ISO 26262-9:2018 — Dependent failure analysis and freedom from interference* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.

