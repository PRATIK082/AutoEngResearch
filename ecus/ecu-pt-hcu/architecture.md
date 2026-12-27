# ECU-PT-HCU Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal and drive mode"] --> VCU["ECU PT VCU"]
    VCU --> HCU["ECU PT HCU ASIL D supervisor"]
    BMS["ECU PT BMS power limits"] --> HCU
    ESC["ECU CH ESC stability truncation"] --> HCU
    HCU --> ECM["ECU PT ECM or PCM"]
    HCU --> ISG["ECU PT ISG"]
    HCU --> MCU["ECU PT MCU or EAXLE"]
    TCM["ECU PT TCM or PCM gear state"] --> HCU
    SSS["ECU PT SSS mutually exclusive"] <-->|"variant authority"| HCU
    HPC["HPC CENTRAL advisory PT.EnergyPolicy"] --> HCU
    HCU --> DCM["Dem DCM UDS DoIP"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["TorqueSplit_SW ASIL D"]
        SWC2["RestartState_SW ASIL D"]
        SWC3["FuelCutSup_SW ASIL B D"]
        SWC4["EnergyArb_SW ASIL B"]
        SWC5["TorqueMonitor_SW ASIL D"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Profile 4 and 11"]
        SECOC["SecOC MAC and freshness"]
        S2S["Signal to Service advisory bridge"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        SUP["12 V and SOC sense inputs"]
        CUT["Dual inverted cut and restart inhibit"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC2 --> CUT
    SWC3 --> CUT
    SWC4 --> S2S
    SWC5 --> WDGM
    SUP --> SWC2
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_hybrid_variant_ok
    LV_BOOT --> SAFE_STATE : boot_or_signature_fail
    INIT_CHECK --> READY_EV : bms_limits_and_isg_plausible
    INIT_CHECK --> SAFE_STATE : sensor_or_bus_fault
    READY_EV --> E_START : restart_interlocks_ok
    E_START --> READY_HEV : engine_fired_and_torque_blend_ok
    E_START --> SAFE_STATE : restart_timeout_or_interlock_lost
    READY_HEV --> ENGINE_ONLY : electric_derate_or_soc_low
    ENGINE_ONLY --> READY_HEV : electric_limits_recovered
    READY_HEV --> REGEN : deceleration_and_bms_charge_limit_positive
    REGEN --> READY_HEV : accelerator_demand_positive
    READY_EV --> LIMP_HOME : advisory_policy_loss_or_thermal_derate
    READY_HEV --> SAFE_STATE : split_divergence_or_bms_timeout
    ENGINE_ONLY --> SAFE_STATE : total_torque_monitor_trip
    LIMP_HOME --> SAFE_STATE : fault_escalation
    SAFE_STATE --> INIT_CHECK : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-002`, `REQ-PT-HCU-IF-001`, `UC-HCU-01`..`UC-HCU-06`.

---
