# SWC-IF-CDC-BOOTORCH

**Parent ECU:** `ECU-IF-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md).

### 5.3 `SWC-IF-CDC-BOOTORCH` — Verified Boot & Safety-First Sequencing

**Block architecture (Diagram D14).** Traces `REQ-IF-CDC-F03`, `REQ-IF-CDC-V03`, `REQ-IF-CDC-P02`.

```mermaid
flowchart LR
  ROM["Immutable boot ROM and HSM"] --> MB["R_MeasuredBoot signature check"]
  AB["Signed A/B image slots"] --> MB
  MB -- "verified" --> ORD["R_BootOrder safety island first"]
  MB -- "reject" --> RB["R_Rollback previous slot"]
  ORD --> PANEL["Direct fail-safe tell-tale surface"]
  ORD --> QM["Release verified QM guest boot"]
  UCM["ECU-SY-UCM campaign"] --> UG["R_UcmGate PARK and no ASIL-B latch"]
  UG --> AB
  UG --> DEM["RXSWIN and gPTP boot audit"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-CDC-V03`, `REQ-IF-CDC-P02`.

```mermaid
flowchart TD
  WAKE["KL30 wake"] --> SIG{"A B image signature valid"}
  SIG -- "No" --> RB["Rollback to previous slot and report B1342"]
  SIG -- "Yes" --> PARK{"Activation in PARK and no ASIL-B latch"}
  PARK -- "No" --> HOLD["Hold current slot and reject activation"]
  PARK -- "Yes" --> ISL["Boot safety island and direct panel surface first"]
  ISL --> SELF{"Panel fallback self-test ok"}
  SELF -- "No" --> DEG["Degraded acoustic warning and U3000"]
  SELF -- "Yes" --> QM["Release QM guest welcome surface"]
```

**Sequence diagram (Diagram D16).** Safety-first boot order (traces `UC-IF-CDC-01`).

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant BOOT as "SWC-IF-CDC-BOOTORCH"
  participant ISL as "ASIL-B safety island"
  participant QM as "QM guest"
  participant PANEL as "Cluster and centre panel"
  PWR->>BOOT: KL30 wake and independent supply stabilised
  BOOT->>ISL: Verify signed image and start safety island
  ISL->>PANEL: Direct fail-safe tell-tale surface ready first
  BOOT->>QM: Release verified guest boot after self-test
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: "QM welcome surface only after safety surface confirmed"
```

**State machine (Diagram D17).** Traces `REQ-IF-CDC-V02`, `REQ-IF-CDC-V03`.

```mermaid
stateDiagram-v2
  [*] --> ROM_CHECK
  ROM_CHECK --> SAFETY_BOOT: Signature and measured boot ok
  ROM_CHECK --> ROLLBACK: Signature invalid or boot fail
  SAFETY_BOOT --> SAFETY_READY: Direct panel fallback self-test ok
  SAFETY_BOOT --> DEGRADED: Panel fault acoustic fallback
  SAFETY_READY --> QM_RELEASE: Safety surface acknowledged
  QM_RELEASE --> NOMINAL: Guest heartbeat stable
  NOMINAL --> OTA_STAGE: Authenticated PARK staging
  OTA_STAGE --> ROM_CHECK: Verified A B switch
  OTA_STAGE --> ROLLBACK: Interrupted update or rollback
  ROLLBACK --> SAFETY_BOOT: Previous slot verified
```

**Inputs / outputs and failure handling.** `CH_BootRom` (in), `CH_UcmPackage` (in), `CH_SafetyRelease` (out), `CH_QmRelease` (out), `CH_RxswinDid` (out to `DEM`). RXSWIN DID readable via standard OBD/DoIP/UDS per UN R156 7.2.1.2.2 [R10]; DTCs `B1342`, `U3000`, `U2101` *(illustrative)*.
