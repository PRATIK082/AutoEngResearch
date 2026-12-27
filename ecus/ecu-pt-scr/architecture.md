# ECU-PT-SCR Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM homologated emissions owner"] -->|"CAN FD E2E SecOC DefDoseReq"| ZCU["ZCU RR hosting ECU PT SCR"]
    ZCU -->|"LIN 2.2A DEF dosing and heater drive"| ACT["DEF dosing valve and tank heater"]
    ACT -->|"Dose pressure and temp feedback"| ZCU
    NOX["Upstream and downstream NOx sensors"] -->|"CAN FD or LIN E2E"| ZCU
    ZCU -->|"CAN FD E2E raw NOx DEF and local faults"| ECM
    ECM -->|"OBD DTC MIL IUPR OBM status and inducement"| DIAG["OBD port via ECU NW DIAG unencrypted"]
    ZCU -->|"Heartbeat and supply status"| PWR["ECU EN EFUSE and PWR LV CRITICAL"]
    HPC["HPC CENTRAL policy only no dosing authority"] -. advisory .-> ECM
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ZCU RR"]
        S1["SWC PT SCR DOSE CTL ASIL B"]
        S2["SWC PT SCR NOX MODEL ASIL B QM"]
        S3["SWC PT SCR DEF THERM QM B"]
        S4["SWC PT SCR OBM RELAY QM"]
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
        DRV["Dosing and heater drivers with read back"]
        ADC["NOx and DEF sensor interfaces"]
        HSM["HSM secure boot"]
    end
    S1 --> E2E --> COM
    S2 --> SECOC --> COM
    S3 --> DEM
    S4 --> DEM
    S1 --> LIN --> DRV
    ADC --> S2
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT : secure_boot_and_signed_dataset_ok
    LV_BOOT --> PASSIVE_SAFE : boot_or_signature_fail
    INIT --> DOSE_ACTIVE : ecm_request_valid_and_catalyst_in_window
    INIT --> PASSIVE_SAFE : e2e_or_config_mismatch
    DOSE_ACTIVE --> TEMP_INHIBIT : exhaust_temp_below_dosing_window
    TEMP_INHIBIT --> DOSE_ACTIVE : catalyst_temp_recovered
    DOSE_ACTIVE --> DEF_EMPTY : def_level_or_quality_fault
    DOSE_ACTIVE --> SLIP_LIMIT : downstream_nox_or_slip_limit
    SLIP_LIMIT --> DOSE_ACTIVE : slip_cleared
    DOSE_ACTIVE --> PASSIVE_SAFE : zcu_heartbeat_lost_or_dose_fault
    DEF_EMPTY --> PASSIVE_SAFE : def_available_false
    PASSIVE_SAFE --> INIT : fault_cleared_and_ecm_enable
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-PT-SCR-SAF-001`, `REQ-PT-SCR-IF-001`..`004`, `UC-SCR-01`..`UC-SCR-06`.

---
