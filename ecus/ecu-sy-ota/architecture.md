# ECU-SY-OTA Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

## 5. SWC Partitioning and Software Architecture (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Primary runnable / trigger | ASIL / SEC |
|---|---|---|---|
| `SWC-OTA-CAMP` | Refines `SWC-SY-CAMPAIGN` | `CampaignGate_Run` on manifest event; `ChunkVerify_Run` on TransferData indication | ASIL-B(D) / SEC |
| `SWC-OTA-UCMFSM` | Refines `SWC-SY-UCMACT` | `PackageProcess_Run` on verified package; `Activation_Run` on Activate call | ASIL-B(D) / SEC |
| `SWC-OTA-RBSUP` | Combines `SWC-SY-BOOTVER` interface with campaign-level `RollbackSupervise_Run` | `BootConfirm_Run` after Machine reset; `RxswinCheck_Run` on manifest and commit | ASIL-B(D) / SEC |
| `SWC-OTA-SECIF` | Refines `SWC-SY-HSMAPI` client and `SWC-SY-DCMFSM` adapter for OTA | `CryptoVerify_Run` on crypto response; `DcmAdapter_Run` on UDS indication | SEC / ASIL-B |

```mermaid
flowchart LR
  subgraph AP["AUTOSAR Adaptive Platform on HPC-CENTRAL"]
    CAMP["SWC-OTA-CAMP Campaign and Verification"]
    UCMFSM["SWC-OTA-UCMFSM A/B and ARA-UCM FSM"]
    RBSUP["SWC-OTA-RBSUP Rollback RXSWIN Safety Gate"]
    SECIF["SWC-OTA-SECIF HSM and UDS Adaptor"]
    ACOM["ara::com SOME/IP and UCM service"]
    SM["State Management and Execution Management"]
    DEM["Dem and StbM"]
  end
  subgraph SAFE["Independent Safety Plane G4"]
    SAFEG["ECU-SY-SAFE ASIL-D supervisor"]
    EDR["ECU-SY-EDR write-once evidence"]
  end
  GW["Connectivity gateway TLS 1.3"] --> CAMP
  VHM["ECU-SY-VHM precondition record"] --> CAMP
  CAMP --> SECIF
  SECIF --> HSM["ECU-SY-HSM sign verify counters"]
  CAMP --> UCMFSM
  UCMFSM --> ACOM
  UCMFSM --> SM
  UCMFSM --> RBSUP
  SECIF --> DCM["ECU-SY-DCM UDS and DoIP"]
  DCM --> DEM
  RBSUP --> BOOT["ECU-SY-BOOT A/B bootloader"]
  RBSUP --> DEM
  RBSUP --> EDR
  SAFEG -- "E2E heartbeat and abort request only" --> RBSUP
  RBSUP -- "No actuator command or safety-plane write" --> SAFE
```

Diagram 4 realises `ARCH-OTA-SWC-001` and `REQ-OTA-IF-001`..`003`.

---
