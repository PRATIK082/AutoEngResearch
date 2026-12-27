# ECU-PT-PCM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal selector and crank sensors"] --> PCM["ECU PT PCM ASIL D merged"]
    VCU["ECU PT VCU"] <-->|"fast and slow torque"| PCM
    ESC["ECU CH ESC"] -->|"stability truncation"| PCM
    PCM --> INJ["Injectors ignition and throttle"]
    PCM --> SOL["Transmission hydraulic solenoids"]
    SOL --> WHEEL["Driveline and wheels"]
    ZFR["ZCU FR boost and EGR I O"] <--> PCM
    ZRR["ZCU RR SCR and exhaust I O"] <--> PCM
    HCU["ECU PT HCU hybrid supervisor"] <--> PCM
    HPC["HPC CENTRAL advisory policy"] --> PCM
    PCM --> DCM["Dem DCM UDS DoIP and OBD port"]
    DCM --> TEST["Workshop tester and authority"]
```

```mermaid
flowchart LR
    subgraph ASILD["ASIL D MPU Partition"]
        SWC1["AirPath_SW"]
        SWC2["ShiftCtl_SW"]
        SWC3["UnifiedTorque_SW"]
        SWC4["FfiPartition_SW"]
    end
    subgraph QM["QM and ASIL B MPU Partition"]
        SWC5["ObdMon_SW"]
        DEM["Dem DCM and OBD IUPR"]
        OTA["A B calibration and rollback"]
    end
    subgraph BSW["CP R24-11 BSW"]
        RTE["RTE and VFB with E2E Transformer"]
        SECOC["SecOC and Freshness Manager"]
        WDGM["WdgM ASIL D"]
        MPU["OS MPU and core partitioning"]
    end
    subgraph HW["Hardware"]
        HSM["HSM secure boot and keys"]
        CUT["Dual inverted fuel ignition and clutch cut"]
        WDG["External watchdog"]
    end
    SWC1 --> RTE
    SWC2 --> RTE
    SWC3 --> CUT
    SWC4 --> WDGM
    SWC4 --> MPU
    SWC5 --> DEM
    SWC5 --> OTA
    RTE --> SECOC
    WDGM --> WDG
    HSM --> SECOC
    HSM --> MPU
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_mpu_and_variant_ok
    LV_BOOT --> SAFE_STATE : boot_signature_or_mpu_fail
    INIT_CHECK --> READY : crank_cam_pressure_and_sensors_ok
    INIT_CHECK --> SAFE_STATE : sensor_or_driver_fault
    READY --> ENGINE_RUN : engine_start_and_clutch_engaged
    ENGINE_RUN --> SHIFT_ACTIVE : shift_request_and_internal_intervention
    SHIFT_ACTIVE --> ENGINE_RUN : gear_engaged_and_torque_restored
    ENGINE_RUN --> LIMP_HOME : emissions_or_noncritical_fault
    ENGINE_RUN --> REGEN_FUEL_CUT : overrun_or_hybrid_regen
    REGEN_FUEL_CUT --> ENGINE_RUN : driver_demand_positive
    ENGINE_RUN --> SAFE_STATE : ctm_level3_or_tie_up
    SHIFT_ACTIVE --> SAFE_STATE : ctm_level3_or_clutch_fault
    LIMP_HOME --> SAFE_STATE : fault_escalation
    SAFE_STATE --> INIT_CHECK : service_reset_and_variant_ok
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-PCM-SAF-001`, `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-IF-001`, `UC-PCM-01`..`UC-PCM-06`.

---
