# SWC-OTA-UCMFSM

**Parent ECU:** `ECU-SY-OTA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

### 6.2 `SWC-OTA-UCMFSM` — A/B Slot & ARA-UCM State Machine

**Block architecture:** wraps AUTOSAR AP R24-11 UCM three phases — Preparation, Activation, Cleanup — and A/B inactive-slot bookkeeping. Inputs: `VerifiedPackageRef`, `SlotHeader[A/B]`, `DependencyModel`, `SMUpdateSessionVerdict`. Outputs: `TransferStart/Data/Exit`, `ProcessSwPackage`, `Activate`, `RevertProcessedSwPackages`, `Rollback`, `Cancel`, `Finish`, `CommitFlag` (dual-inverted), `ProgressStatus`.

```mermaid
flowchart LR
  PKG["VerifiedPackageRef"] --> PREP["Preparation phase ProcessSwPackage"]
  SLOT["SlotHeader A and B plus free margin"] --> PREP
  DEP["Runtime dependency model"] --> PREP
  PREP --> RES["Resource check and inactive slot write"]
  RES --> ACT["Activation phase dependency check"]
  ACT --> SM["State Management RequestUpdateSession"]
  SM --> VER["EM Verify state and installation validation"]
  VER --> COMMIT["Atomic dual-inverted commit record"]
  VER --> REVERT["RevertProcessedSwPackages or Rollback"]
  COMMIT --> CLEAN["Cleanup phase Finish and package delete"]
  REVERT --> CLEAN
  CLEAN --> STATUS["ProgressStatus over SOME/IP"]
```

Diagram 8 cites `REQ-OTA-FUN-002`, `REQ-OTA-IF-002`, `REQ-OTA-ENV-002` and AUTOSAR R24-11 UCM 7.2.2/7.2.3.

**Activation sequence with State Management and rollback:**

```mermaid
sequenceDiagram
  participant CAMP as SWC-OTA-CAMP
  participant UCM as SWC-OTA-UCMFSM
  participant ARA as ARA-UCM Functional Cluster
  participant SM as State Management
  participant EM as Execution Management
  participant BOOT as ECU-SY-BOOT
  participant DEM as ECU-SY-DEM
  CAMP->>UCM: VerifiedPackageRef and activation request
  UCM->>ARA: TransferStart and TransferData blocks
  ARA-->>UCM: transferState kTransferred after TransferExit
  UCM->>ARA: ProcessSwPackage
  ARA-->>UCM: kProcessing or kProcessingFailed
  UCM->>ARA: Activate
  ARA->>ARA: Check SoftwareCluster runtime dependencies
  ARA->>SM: RequestUpdateSession
  SM-->>ARA: Accepted or kRejected
  alt Session accepted
    SM->>EM: Change FunctionGroup states and Verify
    EM-->>SM: Dependencies satisfied or error
    alt Verification pass
      UCM->>BOOT: Write CRC-checked dual-inverted commit flag
      UCM->>ARA: Finish and delete activated package
      ARA-->>UCM: updateState kPreparing
    else Verification error or session rejected
      ARA-->>UCM: Rollback triggered
      UCM->>DEM: Report activation failure DFC
    end
  else Session rejected
    ARA-->>UCM: ApplicationError kUpdateSessionRejected
    UCM->>ARA: RevertProcessedSwPackages
  end
```

Diagram 9 cites `UC-OTA-004`, `REQ-OTA-IF-002`, `SWS_UCM_00257`, `SWS_UCM_00258`, `SWS_UCM_00024`.

**ARA-UCM and A/B slot state machine:**

```mermaid
stateDiagram-v2
  [*] --> kPreparing
  kPreparing --> kTransferring: TransferStart
  kTransferring --> kTransferred: TransferExit
  kTransferred --> kProcessing: ProcessSwPackage
  kProcessing --> kProcessingFailed: Cancel or CRC fault
  kProcessingFailed --> kPreparing: RevertProcessedSwPackages
  kProcessing --> kActivating: Activate and dependency check pass
  kActivating --> kPreparing: RequestUpdateSession kRejected
  kActivating --> kActivated: EM Verify pass and commit flag written
  kActivating --> kRollback: EM Verify error
  kActivated --> kCleaningUp: Finish
  kRollback --> kCleaningUp: Known-good slot restored
  kCleaningUp --> kPreparing: Cleanup complete
```

Diagram 10 maps directly to AUTOSAR AP R24-11 UCM update states and `REQ-OTA-IF-002`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `VerifiedPackageRef`, `DependencyModel` | Signed manifest + SoftwareCluster metadata | UCM cannot protect against out-of-band downgrade (R24-11 4.1) |
| Input | `SMUpdateSessionVerdict` | `ara::com` SM `UpdateRequest` result | `kRejected` forces return to `kPreparing` |
| Output | `CommitFlag` | Dual-inverted CRC-checked pair | Power-fail atomic; paired with monotonic counter |
| Output | `ProgressStatus`, `RollbackRequest` | SOME/IP / BOOT interface | Reported to `ECU-SY-VHM` and `ECU-SY-BOOT` |

- **Scheduling:** `PackageProcess_Run` event-triggered with WCET *(illustrative: 50 ms per activation step, excluding flash write)*; `Suspend`/`Resume` supported for `kPreparing` and `kCleaningUp` per R24-11 `[SWS_UCM_00387]`; flash programming executed in bounded chunks *(illustrative: 64 KiB per task slice)* to protect UDS P2/P2*.
- **Calibration (all *(illustrative)* / *(assumption)*):** A/B slot size at least 2x active image *(assumption)*; unlocked free margin 20 percent *(assumption)*; commit-record write retry 3 *(illustrative)*; activation state timeout 600 s *(illustrative)*; erase-slice yield 5 ms *(illustrative)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Runtime dependency conflict | SoftwareCluster dependency check / EM Verify error | `Rollback`, report `FAILED` to `UCM_UPDATE_SESSION_REJECTED` production error | `U3004-87` *(illustrative)*; NRC `0x31` on `0x31` routine |
| Update session rejected | `RequestUpdateSession` `kRejected` | Transition `kActivating` to `kPreparing`; `RevertProcessedSwPackages` | `U3005-87` *(illustrative)*; `0x19` readout |
| `cannotBeRemoved` cluster removal attempt | `[SWS_UCM_00245]` | Reject with `ApplicationError kSwclRemovalDenied` | Reject with NRC `0x22` / `0x31` *(illustrative)* |
| Power loss during commit write | Dual-inverted pair or CRC mismatch | Select known-good slot via `ECU-SY-BOOT` | `U3006-87` *(illustrative)*; EDR latch |
| Storage exhaustion during programming | Resource check before `ProcessSwPackage` | Abort with active slot untouched | `U3007-87` *(illustrative)*; NRC `0x31` |
