# ECU-PT-BMS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    VEH["Vehicle energy request and driver IG_ON"] --> VCU["ECU PT VCU"]
    VEH --> EVSE["EVSE ISO 15118 20"]
    EVSE --> GATE["ChargeGate_Iso15118_SW"]
    GATE --> BMS["ECU PT BMS ASIL D master"]
    BMS --> CMU["ECU PT CMU n slaves"]
    BMS --> JB["ECU PT HV JB contactors"]
    JB --> PACK["HV battery pack and HVIL"]
    BMS --> MCU["ECU PT MCU inverter"]
    BMS --> TMS["ECU PT TMS thermal"]
    BMS --> DEM["Dem and DCM UDS DoIP"]
    DEM --> TESTER["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["CellMon_SocSoh_SW ASIL D"]
        SWC2["HvSafety_Contactor_SW ASIL D"]
        SWC3["ThermalBalance_Diag_SW ASIL B D"]
        SWC4["ChargeGate_Iso15118_SW QM B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Library Profile 4 and 1"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        AFE["Isolated CMU chain"]
        HVIL["HVIL and IMD inputs"]
        DRV["Dual contactor driver and read-back"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC2 --> HVIL
    SWC2 --> DRV
    SWC3 --> DEM
    SWC4 --> SECOC
    SWC1 --> WDGM
    SWC2 --> WDGM
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
    AFE --> SWC1
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_config_ok
    LV_BOOT --> SAFE_STATE : boot_or_signature_fail
    INIT_CHECK --> HV_PRECHARGE : hv_request_and_all_interlocks_ok
    INIT_CHECK --> SAFE_STATE : imd_or_hvil_or_cell_fault
    HV_PRECHARGE --> READY : dclink_converged
    HV_PRECHARGE --> SAFE_STATE : precharge_timeout
    READY --> CHARGING : iso15118_session_authenticated
    READY --> DRIVE : vcu_ready_handshake
    CHARGING --> READY : charge_session_stopped
    DRIVE --> DERATE : thermal_or_power_limit
    DERATE --> DRIVE : limits_recovered
    DRIVE --> SAFE_STATE : asil_d_fault
    CHARGING --> SAFE_STATE : isolation_or_tls_fault
    DERATE --> SAFE_STATE : cell_limit_breach
    SAFE_STATE --> INIT_CHECK : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-BMS-SAF-005`, `REQ-PT-BMS-IF-001`, `REQ-PT-BMS-SAF-003`, `UC-BMS-01`..`UC-BMS-05`.

---
