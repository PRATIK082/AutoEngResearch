# ECU-PT-FIC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal demand"] --> VCU["ECU PT VCU"]
    VCU --> ECM["ECU PT ECM or PCM"]
    ECM -->|"fuel quantity and torque request"| FIC["ECU PT FIC ASIL D"]
    CRANK["Crank cam VRS sensors"] --> FIC
    RAIL["Rail pressure sensor and metering unit"] <--> FIC
    FIC --> INJ["Peak and hold injector drivers"]
    INJ --> ENG["Combustion and exhaust"]
    CRASH["ECU CH CRASH and ECU SY SAFE"] -->|"hardwired dual cut"| FIC
    ZRL["ZCU RL and ECU PT FUEL"] <-->|"pump PWM and heartbeat"| FIC
    FIC -->|"fuel status and OBD mirror"| ECM
    FIC --> DCM["Dem DCM UDS DoIP"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["InjTiming_SW ASIL D"]
        SWC2["RailPress_SW ASIL D"]
        SWC3["InjectorDiag_SW ASIL D B"]
        SWC4["FuelCut_SW ASIL D"]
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
        VRS["Crank cam VRS inputs"]
        CUR["Injector current read-back"]
        CUT["Dual inverted injector cut"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC1 --> CUR
    SWC2 --> E2E
    SWC3 --> DEM
    SWC4 --> CUT
    SWC4 --> WDGM
    VRS --> SWC1
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_injector_variant_ok
    LV_BOOT --> FUEL_CUT_LATCHED : boot_or_signature_fail
    INIT_CHECK --> SYNC_WAIT : rail_and_driver_self_test_ok
    INIT_CHECK --> FUEL_CUT_LATCHED : rail_or_driver_fault
    SYNC_WAIT --> INJECT_ACTIVE : crank_cam_sync_and_fuel_request
    SYNC_WAIT --> FUEL_CUT_LATCHED : sync_timeout
    INJECT_ACTIVE --> RAIL_LIMIT : rail_pressure_deviation
    RAIL_LIMIT --> INJECT_ACTIVE : rail_recovered
    INJECT_ACTIVE --> FUEL_CUT_LATCHED : stuck_injector_or_overpressure
    INJECT_ACTIVE --> FUEL_CUT_LATCHED : crash_cut_or_torque_zero
    RAIL_LIMIT --> FUEL_CUT_LATCHED : rail_hard_limit_breach
    FUEL_CUT_LATCHED --> INIT_CHECK : fault_cleared_and_rail_depressurised
    FUEL_CUT_LATCHED --> [*]
```

**Trace:** `REQ-PT-FIC-SAF-001`, `REQ-PT-FIC-SAF-002`, `REQ-PT-FIC-IF-001`, `UC-FIC-01`..`UC-FIC-06`.

---
