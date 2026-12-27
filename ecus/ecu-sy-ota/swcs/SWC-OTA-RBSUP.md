# SWC-OTA-RBSUP

**Parent ECU:** `ECU-SY-OTA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

### 6.3 `SWC-OTA-RBSUP` — Rollback / RXSWIN & Safety Gate Supervision

**Block architecture:** supervises boot confirmation after activation, evaluates `ECU-SY-SAFE` heartbeats and E2E status, checks RXSWIN assignment and integrity validation data for affected type approvals (UN R156 01 series), and drives rollback requests plus Dem/EDR evidence latching. It never writes safety-plane state or asserts an actuator.

```mermaid
flowchart LR
  BOOT["ECU-SY-BOOT slot header and measured boot"] --> CONF["BootConfirm_Run"]
  SAFE["ECU-SY-SAFE E2E heartbeat and abort"] --> CONF
  CONF --> WIN{"Confirm within boot window"}
  WIN -- "Yes" --> RX["RxswinCheck_Run register and version set"]
  WIN -- "No" --> RB["Rollback request to known-good slot"]
  RX --> VAL{"RXSWIN valid for all affected approvals"}
  VAL -- "No" --> RB
  VAL -- "Yes" --> COMMIT["Confirm active slot and update VHM status"]
  RB --> EDR["EdrLatchReq and Dem_ReportErrorStatus"]
  COMMIT --> EDR
  EDR --> VHM["Campaign result over SOME/IP"]
```

Diagram 11 cites `REQ-OTA-SAFE-001`..`003`, `REQ-OTA-SEC-003`, `REQ-OTA-PERF-002`.

**Rollback and evidence sequence:**

```mermaid
sequenceDiagram
  participant SAFE as ECU-SY-SAFE
  participant BOOT as ECU-SY-BOOT
  participant RB as SWC-OTA-RBSUP
  participant UCM as SWC-OTA-UCMFSM
  participant DEM as ECU-SY-DEM
  participant EDR as ECU-SY-EDR
  participant VHM as ECU-SY-VHM
  BOOT->>RB: Measured boot result and active slot ID
  loop Boot confirmation window
    SAFE->>RB: E2E protected heartbeat and safe-state status
  end
  alt Heartbeats and safety checks pass
    RB->>RB: Verify RXSWIN for every affected Regulation
    RB->>UCM: Confirm activation and publish success
    RB->>EDR: Latch normal confirmation evidence
  else Heartbeat loss E2E fault or boot failure
    SAFE->>RB: Abort campaign request with FTTI bound
    RB->>BOOT: Select signed known-good slot
    RB->>UCM: Rollback request
    RB->>DEM: Report failure DFC with freeze frame
    RB->>EDR: Latch write-once authenticated snapshot
    RB->>VHM: Mark campaign failed
  end
```

Diagram 12 cites `UC-OTA-005`, `UC-OTA-006`, `REQ-SY-SAFE-003`, `REQ-SY-IF-001`.

**Boot-confirmation and RXSWIN state machine:**

```mermaid
stateDiagram-v2
  [*] --> AWAIT_BOOT
  AWAIT_BOOT --> VERIFY_BOOT: Secure boot signature pass
  AWAIT_BOOT --> ROLLBACK: Secure boot or counter fail
  VERIFY_BOOT --> CONFIRM_WINDOW: Heartbeats E2E valid
  VERIFY_BOOT --> ROLLBACK: Safety plane abort or E2E loss
  CONFIRM_WINDOW --> RXSWIN_CHECK: Boot confirmation within window
  CONFIRM_WINDOW --> ROLLBACK: Confirmation timeout
  RXSWIN_CHECK --> ACTIVE_CONFIRMED: All affected RXSWINs valid
  RXSWIN_CHECK --> ROLLBACK: Missing or manipulated RXSWIN
  ROLLBACK --> EVIDENCE_LATCHED: Known-good slot restored and Dem EDR updated
  ACTIVE_CONFIRMED --> EVIDENCE_LATCHED: Confirmation evidence latched
  EVIDENCE_LATCHED --> [*]
```

Diagram 13 realises `REQ-OTA-SAFE-003`, `REQ-OTA-SEC-003`, `REQ-OTA-PERF-002`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `SlotHeader[A/B]`, `MeasuredBootResult` | HSM-verified bootloader output | From `ECU-SY-BOOT` |
| Input | `ZoneHeartbeat[4]`, `E2EStatus` | CAN FD E2E CRC/counter/DataID + SecOC | Domain heartbeat period *(illustrative: 20 ms, three-miss window)* |
| Input | `RxswinRegister` | Integrity-protected signed record | Manufacturer auditable register per UN R156 01 series |
| Output | `RollbackRequest`, `ConfirmVerdict`, `EdrLatchReq`, `DemEventRef` | BOOT / UCM / EDR / Dem | Safety evidence only; no actuator command |

- **Scheduling:** `BootConfirm_Run` triggered on reset and every *(illustrative: 100 ms)* until confirmed; `RxswinCheck_Run` triggered on manifest, pre-activation and post-boot; WCET *(illustrative: 10 ms)*.
- **Calibration (all *(illustrative)* / *(assumption)*):** boot-confirmation window 120 s including boot *(illustrative, per D8 `REQ-SY-PERF-002`)*; supervised heartbeat period 20 ms, three-miss limit, gate assertion 20 ms *(illustrative, per D8 `REQ-SY-PERF-001`)*; RXSWIN cache TTL 24 h *(assumption)*; rollback attempt limit 2 *(illustrative)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Boot confirmation timeout | `CONFIRM_WINDOW` expiry | `Rollback`, latch Dem/EDR, report VHM | `U3008-87` *(illustrative)*; `0x19` freeze frame |
| Safety heartbeat loss or E2E failure during campaign | Three-miss window or CRC/counter/DataID fault | Abort campaign, known-good slot, safety plane asserts independent gate | `U3009-87` *(illustrative)*; safety DFC per `REQ-SY-SAFE-002` |
| RXSWIN missing or integrity mismatch | `RxswinCheck_Run` `SY_E_RXSWIN` | Block activation or roll back; security event to `ECU-SY-SOC` | `U3010-87` *(illustrative)*; `0x29` auth gate for any read of protected register |
| Flash bit-rot / slot header CRC fault | `ECU-SY-BOOT` header check | Select known-good signed slot | `U3011-87` *(illustrative)*; EDR latch |
