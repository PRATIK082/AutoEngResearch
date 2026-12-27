# ECU-BD-PEPS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-peps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md).

## 5. Global Architecture and Working Concept Diagrams

### 5.1 ECU context and hardware/software block architecture (SYS.2 / HWE / SWE.2)

Diagram 1 realises `SYS2-PEPS-001`, `HWE-PEPS-001` and `REQ-PEPS-IF-001`..`004`: vehicle policy above, zonal RF/antenna front-end below, and the three application SWCs on AUTOSAR CP with a direct hardware start-enable safe path.

```mermaid
flowchart TD
  subgraph POLICY["G3 policy and orchestration"]
    HPC["HPC-CENTRAL key policy provisioning OTA"]
    SEC["ECU-SY-SEC security event collector"]
  end
  subgraph ZONE["G2 ZCU-FL host S32K3 plus UWB BLE"]
    subgraph APP["AUTOSAR CP application SWCs"]
      RNG["SWC-PEPS-RANGING LF UWB localisation"]
      AUTH["SWC-PEPS-AUTH crypto relay defence"]
      IMMO["SWC-PEPS-IMMO immobiliser start UDS"]
    end
    RTE["RTE and VFB ports runnables E2EXf"]
    BSW["Com PduR CanIf LinIf SecOC CSM Crypto Dcm Dem NvM WdgIf"]
    HSM["HSM key store monotonic counters"]
    SAFE["Dual-inverted hardware start-enable gate and SBC watchdog"]
  end
  subgraph RF["Antennas and front-ends"]
    UWB["UWB HRP-ERDEV anchors exterior and interior"]
    BLE["BLE wake and digital key radio"]
    LF["LF wake antenna drivers and handle capacitive input"]
    NFC["NFC backup and mechanical key path"]
  end
  subgraph BUS["Zone networks and actors"]
    CAN["CAN FD zone access SecOC MAC"]
    LIN["LIN 2.2A handle and antenna responders"]
    DCM["ECU-BD-DCM-FL FR RL RR door locks"]
    PWR["ECU-EN-PWR and powertrain start interface"]
    GW["1000BASE-T1 to HPC-CENTRAL"]
  end
  HPC --> GW
  GW --> RTE
  RTE --> SEC
  UWB --> RNG
  BLE --> RNG
  LF --> RNG
  NFC --> AUTH
  RNG --> AUTH
  AUTH --> IMMO
  IMMO --> RTE
  RTE --> BSW
  BSW --> HSM
  IMMO --> SAFE
  SAFE --> PWR
  BSW --> CAN
  BSW --> LIN
  CAN --> DCM
  LIN --> DCM
  CAN --> GW
```

### 5.2 End-to-end access and start decision flow (FR / ALG / SEC)

Diagram 2 realises `REQ-PEPS-FN-001`..`004`, `REQ-PEPS-SE-001` and `REQ-PEPS-SF-002`, showing decision gates, safe-state branch and sleep return. Diagram timing values are *(illustrative)* except the 5 min auto-set ceiling sourced to UN R116 *[Ref 3]*.

```mermaid
flowchart TD
  WAKE["Wake from LF BLE handle or KL15"] --> D1{"Wake debounce and supply valid"}
  D1 -->|"No"| SLEEP["Return to low-power sleep"]
  D1 -->|"Yes"| RANGE["UWB DS-TWR with STS and LF coarse scan"]
  RANGE --> D2{"STS valid and range within close proximity"}
  D2 -->|"No"| DENY["Deny access and record security event"]
  D2 -->|"Yes"| D3{"Rolling code monotonic and credential valid"}
  D3 -->|"No"| DENY
  D3 -->|"Yes"| D4{"Passive start request or access request"}
  D4 -->|"Start"| D5{"Interior zone brake gear and SecOC fresh"}
  D5 -->|"No"| SAFE["Immobiliser set and start-enable off"]
  D5 -->|"Yes"| GRANT["Dual-inverted start-enable and code interference unset"]
  D4 -->|"Access"| D6{"Latch ajar or handle veto or walk-away"}
  D6 -->|"Veto"| VETO["Suppress lock or unlock and report status"]
  D6 -->|"Approach"| UNLOCK["SecOC unlock command to door modules"]
  D6 -->|"Walk-away"| LOCK["SecOC lock command after all latches full latch"]
  DENY --> D7{"Backup LF NFC or mechanical path valid"}
  D7 -->|"Yes"| GRANT
  D7 -->|"No"| SAFE
  GRANT --> AUTO["5 min auto-set timer when no starter action"]
  UNLOCK --> DIAG["Publish status and Dem snapshot"]
  LOCK --> DIAG
  VETO --> DIAG
  SAFE --> DIAG
  AUTO --> DIAG
  DIAG --> SLEEP
```

---
