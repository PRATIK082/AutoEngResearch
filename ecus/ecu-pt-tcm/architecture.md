# ECU-PT-TCM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver selector and pedal"] --> VCU["ECU PT VCU"]
    VCU --> TCM["ECU PT TCM ASIL D"]
    ECM["ECU PT ECM or PCM"] <-->|"torque intervention"| TCM
    ESC["ECU CH ESC"] -->|"stability truncation"| TCM
    TCM --> SOL["Hydraulic solenoid block and clutches"]
    SOL --> WHEEL["Driveline and wheels"]
    SENS["Input output turbine speed and ATF sensors"] --> TCM
    TMS["ECU PT TMS"] <-->|"ATF cooling demand"| TCM
    HPC["HPC CENTRAL advisory shift policy"] --> TCM
    TCM --> DCM["Dem DCM UDS DoIP"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["ShiftCtl_SW ASIL D"]
        SWC2["ClutchPress_SW ASIL D"]
        SWC3["GearSuperv_SW ASIL D"]
        SWC4["ThermProt_SW ASIL B QM"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Profile 4 and 11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        VRS["VRS and Hall speed inputs"]
        ATF["ATF pressure and temp AFE"]
        DRV["Dual solenoid driver and read-back"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC2 --> DRV
    SWC3 --> DRV
    SWC3 --> WDGM
    SWC4 --> DEM
    VRS --> SWC3
    ATF --> SWC2
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_variant_ok
    LV_BOOT --> SAFE_STATE : boot_or_signature_fail
    INIT_CHECK --> READY : sensors_and_pressure_plausible
    INIT_CHECK --> SAFE_STATE : sensor_or_solenoid_fault
    READY --> SHIFT_ACTIVE : shift_request_and_torque_intervention
    READY --> CREEP : creep_request_and_brake_release
    SHIFT_ACTIVE --> READY : gear_engaged_and_torque_restored
    CREEP --> READY : creep_exit
    READY --> LIMP_HOME : thermal_or_noncritical_hydraulic_fault
    SHIFT_ACTIVE --> SAFE_STATE : tie_up_or_ratio_implausible
    CREEP --> SAFE_STATE : creep_torque_exceeded
    READY --> SAFE_STATE : asil_d_fault_or_bus_loss
    LIMP_HOME --> SAFE_STATE : fault_escalation
    SAFE_STATE --> INIT_CHECK : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-SAF-005`, `REQ-PT-TCM-IF-001`, `UC-TCM-01`..`UC-TCM-06`.

---
