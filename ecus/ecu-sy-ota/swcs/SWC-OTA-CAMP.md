# SWC-OTA-CAMP

**Parent ECU:** `ECU-SY-OTA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

### 6.1 `SWC-OTA-CAMP` — Campaign & Rollout Policy / Download Verification

**Block architecture (SWE.2/SWE.3):** receives `ManifestSig`, `CertStatus`, `PreconditionVector`, `RxswinCompatibility` and `ChunkBlock` ports; runs `CampaignGate_Run` and `ChunkVerify_Run`; outputs `CampaignVerdict`, `DeferReason`, `RetryTimer`, `VerifiedPackageRef` and `SecurityEventRef`.

```mermaid
flowchart LR
  MAN["Signed manifest and certificate status"] --> GATE["CampaignGate_Run policy matrix"]
  VHM["PreconditionVector from VHM"] --> GATE
  RX["RXSWIN and variant record"] --> GATE
  HSMV["HSM signature and counter verdict"] --> GATE
  GATE --> VERD["CampaignVerdict and DeferReason"]
  VERD --> STORE["Campaign context store CRC protected"]
  CHUNK["Encrypted chunk block"] --> DECRYPT["TLS gateway decryption boundary"]
  DECRYPT --> CHK["ChunkVerify_Run CRC hash and blockCounter order"]
  STORE --> CHK
  CHK --> PASS["VerifiedPackageRef to UCM FSM"]
  CHK --> FAIL["Abort request and SecurityEventRef"]
```

Diagram 5 cites `REQ-OTA-FUN-001`..`003`, `REQ-OTA-SEC-001` and `REQ-OTA-CFG-002`.

**Download and verification sequence:**

```mermaid
sequenceDiagram
  participant BE as OEM backend
  participant GW as Connectivity gateway
  participant CAMP as SWC-OTA-CAMP
  participant SEC as SWC-OTA-SECIF
  participant HSM as ECU-SY-HSM
  participant VHM as ECU-SY-VHM
  participant UCM as SWC-OTA-UCMFSM
  BE->>GW: Signed manifest and campaign metadata over TLS 1.3
  GW->>CAMP: Manifest and certificate chain status
  CAMP->>SEC: Request signature and monotonic counter verification
  SEC->>HSM: Verify manifest signature and counter
  HSM-->>SEC: Verdict pass or reject
  SEC-->>CAMP: Verified or rejected identity
  CAMP->>VHM: Query standstill parking brake 12 V thermal health
  VHM-->>CAMP: PreconditionVector
  CAMP->>CAMP: Evaluate RXSWIN and variant compatibility
  alt All gates pass
    CAMP->>GW: Request chunk stream
    loop Each package block
      GW->>CAMP: Encrypted chunk over TLS 1.3
      CAMP->>CAMP: Check CRC hash and sequential blockCounter
      CAMP->>UCM: Forward verified block via ara::com TransferData
    end
    CAMP->>GW: Transfer complete and progress status SOME/IP
  else Gate or chunk failure
    CAMP->>UCM: Abort and RevertProcessedSwPackages
    CAMP->>SEC: Emit timestamped security or defer event
  end
```

Diagram 6 cites `UC-OTA-001`, `UC-OTA-002`, `UC-OTA-003`, `REQ-OTA-FUN-001`..`003`.

**Campaign policy state machine:**

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> MANIFEST_CHECK: Signed manifest received
  MANIFEST_CHECK --> REJECTED: Signature counter or certificate invalid
  MANIFEST_CHECK --> POLICY_CHECK: HSM verdict pass
  POLICY_CHECK --> REJECTED: RXSWIN or variant mismatch
  POLICY_CHECK --> DEFERRED: Precondition or thermal gate fail
  DEFERRED --> POLICY_CHECK: Retry timer elapsed
  POLICY_CHECK --> DOWNLOADING: All gates pass and user informed
  DOWNLOADING --> VERIFYING: TransferExit received
  VERIFYING --> REJECTED: Chunk CRC or image hash fail
  VERIFYING --> READY: Image integrity tag verified
  READY --> IDLE: Package handed to SWC-OTA-UCMFSM
  REJECTED --> IDLE: Evidence latched and campaign closed
```

Diagram 7 cites `REQ-OTA-FUN-001`..`003`, `REQ-OTA-SEC-003`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `ManifestSig`, `CertStatus`, `MonotonicCounter` | HSM verdict struct, SEC | Consumed only via `SWC-OTA-SECIF` |
| Input | `PreconditionVector` | SOME/IP + E2E CRC/counter/DataID | Standstill, parking brake, 12 V SoC, thermal, health |
| Input | `RxswinCompatibility` | Signed record | Per affected Regulation No. X |
| Input | `ChunkBlock` | TLS 1.3 protected stream | `blockCounter` from `0x01` (sourced: R24-11) |
| Output | `CampaignVerdict`, `DeferReason`, `VerifiedPackageRef`, `SecurityEventRef` | `ara::com` / Dem / SOC | No actuator path |

- **Scheduling:** `CampaignGate_Run` event-triggered on manifest/retry with WCET *(illustrative: 20 ms)*; `ChunkVerify_Run` event-triggered per block with WCET *(illustrative: 8 ms per 64 KiB block)*; periodic `PreconditionPoll_Run` *(illustrative: 1000 ms)* on AP task with lower priority than safety heartbeat consumers.
- **Calibration (all *(illustrative)* / *(assumption)*):** 12 V SoC floor 30 percent *(assumption)*; ambient window -20 to +65 degC *(illustrative)*; retry cadence 15 min with maximum 12 retries *(illustrative)*; downlink cap below 60 percent Ethernet bandwidth *(assumption)*; campaign timeout 30 min *(illustrative)*; failed-authentication threshold 3 attempts *(illustrative)*. All constants CRC-protected with last-known-good fallback per `REQ-OTA-CFG-003`.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Manifest signature or counter invalid | HSM verdict `SY_E_SIG` / `SY_E_ROLLBACK` | Reject before download; emit security event | `U3001-87` *(illustrative)*; `0x19` readout; no privileged session |
| Revoked or expired signing certificate | PKI status check `SY_E_CERT` | Reject campaign; key-rotation alert to `ECU-SY-SOC` | `U3002-87` *(illustrative)*; `0x29` auth denial NRC `0x34` |
| Precondition fail | Gate matrix `SY_E_PRECOND` | Defer with reason and retry timer; active slot untouched | Informational DID *(illustrative: 0xF19A)*; no DTC maturity |
| Chunk CRC / hash / `blockCounter` ordering fault | `ChunkVerify_Run` `SY_E_CHUNK` | Abort transfer; `RevertProcessedSwPackages`; Dem event | `U3003-87` *(illustrative)*; NRC `0x78` then `0x31` on failed routine |
| Lost upstream frames from gateway | E2E / TLS session timeout | Generic loss report rather than attributing absence to an ECU | `U0140-87` (FTB 0x87) per D8 `REQ-SY-DIAG-004` |
