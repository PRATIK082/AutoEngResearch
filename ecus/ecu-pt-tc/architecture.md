# ECU-PT-TC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal demand"] --> ECM["ECU PT ECM or PCM homologated"]
    ECM -->|"boost target and OBD ownership"| TC["ECU PT TC on ZCU FR ASIL B"]
    ZFR["ZCU FR heartbeat and LIN driver"] --> TC
    TC --> ACT["Wastegate or VNT actuator"]
    SENS["Boost pressure and compressor speed sensors"] --> TC
    TC -->|"position boost and DTC mirror"| ECM
    TEMP["Turbine inlet temperature and exhaust"] --> TC
    HPC["HPC CENTRAL advisory pre control"] --> TC
    TC --> DCM["Dem DCM UDS DoIP via gateway"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 ASIL B Partition on ZCU FR"]
        SWC1["BoostCtl_SW"]
        SWC2["WastegateDiag_SW"]
        SWC3["ZcuHeartbeat_SW"]
        SWC4["CompProt_SW"]
    end
    subgraph QM["QM Zonal Body I O Partition"]
        BODY["ZCU body actuators"]
        DCM["Dem and DCM"]
    end
    subgraph BSW["Basic Software"]
        RTE["RTE and VFB with E2E Transformer"]
        LIN["LIN 2.2A and CAN FD COM"]
        WDGM["WdgM alive and logical"]
        MPU["OS MPU and scheduling partition"]
    end
    subgraph HW["Hardware"]
        BOOST["Boost and temp AFE"]
        SAFE["Passive safe actuator driver"]
        HSM["HSM secure boot"]
    end
    SWC1 --> RTE
    SWC2 --> SAFE
    SWC3 --> WDGM
    SWC4 --> SAFE
    BOOST --> SWC4
    RTE --> LIN
    MPU --> BODY
    DCM --> LIN
    HSM --> RTE
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_actuator_variant_ok
    LV_BOOT --> PASSIVE_SAFE : boot_or_signature_fail
    INIT_CHECK --> ACTIVE : heartbeat_and_sensors_plausible
    INIT_CHECK --> PASSIVE_SAFE : actuator_or_sensor_fault
    ACTIVE --> BOOST_LIMIT : compressor_or_turbine_limit_near
    BOOST_LIMIT --> ACTIVE : envelope_recovered
    ACTIVE --> DERATE_REQ : boost_deviation_persistent
    DERATE_REQ --> ACTIVE : boost_recovered
    ACTIVE --> PASSIVE_SAFE : heartbeat_timeout_or_overspeed
    BOOST_LIMIT --> PASSIVE_SAFE : mechanical_limit_breach
    PASSIVE_SAFE --> INIT_CHECK : fault_cleared_and_service_reset
    PASSIVE_SAFE --> [*]
```

**Trace:** `REQ-PT-TC-SAF-001`, `REQ-PT-TC-SAF-002`, `REQ-PT-TC-IF-001`, `UC-TC-01`..`UC-TC-05`.

---
