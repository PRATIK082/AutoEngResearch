# ECU-PT-EGR Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

## 5. ECU Context and Software Architecture

### 5.1 Context boundary and signal/power path

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM homologated emissions owner"] -->|"CAN FD E2E SecOC EgrRateReq"| ZCU["ZCU FR hosting ECU PT EGR"]
    ZCU -->|"LIN 2.2A valve and bypass drive"| ACT["EGR valve and cooler bypass actuator"]
    ACT -->|"Position and differential pressure feedback"| ZCU
    ZCU -->|"CAN FD E2E raw evidence and local faults"| ECM
    ECM -->|"OBD DTC MIL IUPR OBM status"| DIAG["OBD port via ECU NW DIAG unencrypted"]
    ZCU -->|"Heartbeat and supply status"| PWR["ECU EN EFUSE and PWR LV CRITICAL"]
    HPC["HPC CENTRAL policy only no EGR authority"] -. advisory .-> ECM
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ZCU FR"]
        S1["SWC PT EGR VALVE CTL ASIL B"]
        S2["SWC PT EGR FLOW EST ASIL B QM"]
        S3["SWC PT EGR OBD RELAY QM"]
        S4["SWC PT EGR ZCU IO ASIL B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P11 and P4"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        LIN["LinSM and LinIf"]
        DEM["Dem and DCM"]
        WDGM["WdgM alive and logical"]
    end
    subgraph HW["Zonal Hardware"]
        DRV["Solenoid driver with read back"]
        ADC["Differential pressure and temp ADC"]
        HSM["HSM secure boot"]
    end
    S1 --> E2E --> COM
    S2 --> SECOC --> COM
    S3 --> DEM
    S4 --> LIN --> DRV
    ADC --> S2
    S4 --> WDGM
    HSM --> SECOC
```

### 5.2 Operating-mode state machine

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT : secure_boot_and_signed_dataset_ok
    LV_BOOT --> PASSIVE_SAFE : boot_or_signature_fail
    INIT --> EG_ACTIVE : ecm_request_valid_and_heartbeat_fresh
    INIT --> PASSIVE_SAFE : e2e_or_config_mismatch
    EG_ACTIVE --> BYPASS : cold_or_hot_cooler_guard
    BYPASS --> EG_ACTIVE : temperature_recovered
    EG_ACTIVE --> COKING_LIMIT : flow_deviation_above_threshold
    COKING_LIMIT --> EG_ACTIVE : trimmed_within_map
    EG_ACTIVE --> PASSIVE_SAFE : zcu_heartbeat_lost_or_stall
    BYPASS --> PASSIVE_SAFE : supply_undervoltage
    PASSIVE_SAFE --> INIT : fault_cleared_and_ecm_enable
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-PT-EGR-SAF-001`, `REQ-PT-EGR-IF-001`..`004`, `UC-EGR-01`..`UC-EGR-06`.

---
