# ECU-PT-VCU Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

## 5. ECU Context and Software Architecture

### 5.1 Torque-loop boundary and G-11 separation

```mermaid
flowchart TD
    DRV["Driver dual pedal channels"] --> VCU["ECU PT VCU ASIL D torque coordinator"]
    BMS["ECU PT BMS power limits E2E"] -->|"CAN FD P4 SecOC"| VCU
    ESC["ECU CH ESC stability truncation E2E"] -->|"CAN FD P4 SecOC"| VCU
    TMS["ECU PT TMS thermal derate advisory"] -->|"CAN FD mirror"| VCU
    VCU -->|"CAN FD fast slow torque E2E SecOC"| MCU["ECU PT MCU inverter"]
    VCU -->|"CAN FD torque E2E SecOC"| EAX["ECU PT EAXLE and AWD"]
    VCU -->|"CAN FD torque intervention"| ECM["ECU PT ECM TCM PCM HCU ISG"]
    HPC["HPC CENTRAL SOME/IP energy policy"] -. "Signal to Service advisory only" .-> GW["SWC PT VCU POLICY GW FFI boundary"]
    GW -. "Last valid local policy on timeout" .-> VCU
    VCU -->|"Propulsion unavailable"| ESC
    VCU -->|"Safe torque off"| STO["Zero torque and active discharge"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        S1["SWC PT VCU PEDAL PLAUS ASIL D"]
        S2["SWC PT VCU TORQUE ARB ASIL D"]
        S3["SWC PT VCU E2E GUARD ASIL D"]
        S4["SWC PT VCU POLICY GW QM B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        S2S["Signal to Service Translation"]
        DEM["Dem and DCM"]
        WDGM["WdgM alive and logical"]
        FIM["FiM and safe state"]
    end
    subgraph HW["Hardware"]
        PED["Dual ratiometric pedal ADC"]
        INV["Dual inverted torque enable"]
        PMIC["PMIC and 6 V hold up"]
        HSM["HSM secure boot"]
    end
    S1 --> PED
    S1 --> S2
    S3 --> E2E --> COM
    S3 --> SECOC --> COM
    S2 --> INV
    S4 --> S2S --> COM
    S2 --> WDGM
    S2 --> DEM
    HSM --> SECOC
```

### 5.2 Operating-mode state machine

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_variant_ok
    LV_BOOT --> SAFE_TORQUE_OFF : boot_or_signature_fail
    INIT_CHECK --> READY : pedal_e2e_bms_esc_and_config_ok
    INIT_CHECK --> SAFE_TORQUE_OFF : config_or_e2e_mismatch
    READY --> DRIVE : gear_D_or_R_and_torque_demand
    READY --> REGEN : deceleration_and_bms_charge_limit_positive
    READY --> LIMP_HOME : non_critical_propulsion_fault
    DRIVE --> REGEN : deceleration_demand
    REGEN --> DRIVE : acceleration_demand
    DRIVE --> LIMP_HOME : torque_tolerance_or_thermal_limit
    LIMP_HOME --> READY : fault_cleared_and_service_reset
    DRIVE --> SAFE_TORQUE_OFF : asil_d_fault_or_esc_zero_or_e2e_fail
    REGEN --> SAFE_TORQUE_OFF : bms_limit_zero_or_hvil_open
    READY --> SAFE_TORQUE_OFF : hvil_open_or_supply_undervoltage
    SAFE_TORQUE_OFF --> INIT_CHECK : fault_cleared_and_supply_ok
    SAFE_TORQUE_OFF --> [*]
```

**Trace:** `REQ-PT-VCU-SAF-001`..`005`, `REQ-PT-VCU-IF-001`..`004`, `UC-VCU-01`..`UC-VCU-08`.

---
