# ECU-SY-UCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ucm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ucm.md).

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
