# SWC-BOOT-ROLL

**Parent ECU:** `ECU-SY-BOOT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-boot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md).

### 6.2 `SWC-BOOT-SLOT` and `SWC-BOOT-ROLL` — Confirmation and Rollback Sequence

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM"
  participant SLOT as "SWC-BOOT-SLOT"
  participant SAFE as "ECU-SY-SAFE"
  participant ROLL as "SWC-BOOT-ROLL"
  participant DEM as "ECU-SY-DEM"
  participant EDR as "ECU-SY-EDR"
  UCM->>SLOT: Activate new B slot and controlled Machine reset
  SLOT->>SLOT: Write CRC-checked provisional commit record
  SLOT->>SAFE: Await safety heartbeat and E2E status
  alt Confirmation within window and PKI RXSWIN valid
    SAFE-->>SLOT: Heartbeat healthy
    SLOT->>UCM: BootConfirmStatus confirmed
    UCM->>SLOT: Finish and promote B to active A
  else Confirmation timeout or heartbeat loss
    SAFE-->>ROLL: Heartbeat loss or safe-state fault
    ROLL->>UCM: PrepareRollback per SWS_UCM_00110
    ROLL->>ROLL: Verify known-good slot signature and counter
    ROLL->>DEM: Latch SY_BOOT_ROLLBACK with freeze frame
    ROLL->>EDR: Append write-once rollback evidence
    ROLL->>UCM: Optional ResetMachine into known-good slot
  end
```

Diagram 7 cites `REQ-BOOT-FUN-002`..`003`, `REQ-BOOT-SAFE-002`, `REQ-BOOT-IF-001` and `[SWS_SM_00643]`.
