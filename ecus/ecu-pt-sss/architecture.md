# ECU-PT-SSS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver brake pedal and torque demand"] --> VCU["ECU PT VCU torque arbitration"]
    VCU -->|"CAN FD E2E torque and standstill"| SSS["ECU PT SSS EDGE LOCAL"]
    ESC["ECU CH ESC speed and stability"] -->|"CAN FD E2E VehicleSpeed and brake"| SSS
    ECM["ECU PT ECM combustion and fuel cut"] <-->|"CAN FD E2E crank handshake"| SSS
    HCU["ECU PT HCU hybrid split"] <-->|"CAN FD E2E restart request"| SSS
    PWR["ECU EN EFUSE and PWR LV CRITICAL"] -->|"Supply status and hold up"| SSS
    SSS -->|"Dual hard wired enable and read back"| STR["12 V starter relay or 48 V BSG low voltage MOS"]
    STR --> ENG["Combustion engine"]
    HPC["HPC CENTRAL advisory drive mode only"] -. SOME/IP advisory .-> VCU
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        S1["SWC PT SSS CRANK GUARD ASIL D"]
        S2["SWC PT SSS RESTART CTL ASIL D"]
        S3["SWC PT SSS PWR MON ASIL D"]
        S4["SWC PT SSS DIA SAFE QM B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM"]
        WDGM["WdgM alive and logical"]
        WDGI["WdgIf and external watchdog"]
    end
    subgraph HW["Hardware"]
        INV["Dual inverted starter enable"]
        RDBK["Relay contact read back"]
        PMIC["PMIC and 6 V hold up"]
        HSM["HSM secure boot"]
    end
    S1 --> E2E --> COM
    S2 --> INV --> RDBK --> S1
    S3 --> PMIC
    S4 --> DEM
    S1 --> WDGM --> WDGI
    HSM --> SECOC --> COM
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> ENGINE_RUNNING : secure_boot_and_guards_ok
    LV_BOOT --> CRANK_INHIBIT : boot_or_signature_fail
    ENGINE_RUNNING --> AUTO_STOP : standstill_and_stop_permit_true
    ENGINE_RUNNING --> CRANK_INHIBIT : gear_or_speed_guard_violation
    AUTO_STOP --> CRANKING : restart_demand_and_starter_budget_ok
    AUTO_STOP --> ENGINE_RUNNING : stop_aborted_before_fuel_cut
    CRANKING --> ENGINE_RUNNING : combustion_confirmed
    CRANKING --> CRANK_ABORT : timeout_or_relay_fault
    CRANK_ABORT --> LIMP_HOME : starter_cooldown_or_retry_limit
    LIMP_HOME --> ENGINE_RUNNING : fault_cleared_and_service_reset
    CRANK_INHIBIT --> [*]
```

**Trace:** `REQ-PT-SSS-SAF-001`..`004`, `REQ-PT-SSS-IF-001`..`004`, `UC-SSS-01`..`UC-SSS-06`.

---
