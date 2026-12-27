# SWC-UCM-TRANS

**Parent ECU:** `ECU-SY-UCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ucm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ucm.md).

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
