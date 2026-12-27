# ECU-PT-FCU Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    TANK["Compressed H2 storage tank pressure and temperature sensors"] -->|"isolated analogue and PSI5"| FCU["ECU PT FCU EDGE LOCAL ASIL D"]
    LEAK["Cabin and stack bay H2 concentration sensors"] -->|"isolated analogue and HW comparator"| FCU
    CRASH["ECU CH CRASH PSI5 and CAN FD"] -->|"E2E SecOC crash PDU"| FCU
    FCU -->|"dual inverted H2 shutoff and vent commands with feedback"| VALVES["H2 shutoff and safe vent valve manifold"]
    FCU -->|"stack contactor open request E2E"| HVJB["ECU PT HV JB contactors and HVIL"]
    FCU -->|"air compressor humidifier backpressure and anode purge"| STACK["PEM fuel cell stack and air H2 loops"]
    FCU -->|"stack power limit E2E"| DCDC["ECU EN DCDC DC DC converter"]
    FCU -->|"FC unavailable and stack limit E2E"| VCU["ECU PT VCU torque and energy arbitration"]
    BMS["ECU PT BMS RESS limits and isolation"] -->|"CAN FD E2E"| FCU
    TMS["ECU PT TMS coolant and thermal state"] -->|"CAN FD E2E"| FCU
    VCU -->|"display only warning text and state"| HMI["HPC COCKPIT display only"]
    TESTER["Authorised tester and OTA backend"] -->|"UDS 0x29 or 0x27 write gate"| CGW["ECU NW CGW DoCAN and DoIP"]
    CGW -->|"signed calibration and RXSWIN"| FCU
    HPC["HPC CENTRAL advisory energy mirror only"] -. read only .-> VCU
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer on ECU PT FCU"]
        S1["SWC PT FCU H2SENS ASIL D"]
        S2["SWC PT FCU STACK ASIL B"]
        S3["SWC PT FCU PWR ASIL B"]
        S4["SWC PT FCU SAFE ASIL D"]
        S5["SWC PT FCU DIA QM and SEC"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM and FiM"]
        NVM["NvM CRC dual inverted journal"]
        WDGM["WdgM alive and logical"]
        ADC["Isolated ADC and PSI5 driver"]
    end
    subgraph HW["ECU PT FCU Hardware"]
        HSM["HSM secure boot and signature"]
        HWINT["Hardware H2 leak comparator"]
        DRV["Dual channel valve drivers"]
        SBC["Independent safety SBC and watchdog"]
    end
    S1 --> ADC --> HWINT
    HWINT -->|"direct interrupt"| S4
    S1 --> E2E --> COM
    COM --> SECOC
    S1 --> S4
    S2 --> S4
    S3 --> S4
    S3 --> COM
    S4 --> DRV
    S4 --> NVM
    S4 --> WDGM
    S5 --> DEM --> COM
    HSM --> SECOC
    HSM --> S5
    SBC --> WDGM
    SBC --> DRV
```

```mermaid
flowchart LR
    subgraph REDUNDANCY["Hydrogen containment and power redundancy topology"]
        P1["Primary H2 concentration and tank pressure channels"]
        P2["Secondary independent HW comparator leak interrupt"]
        C1["Crash PDU from ECU CH CRASH"]
        V1["E2E and SecOC verification gate"]
        V2["Independent ASIL D safety supervisor"]
        ACT["Dual inverted shutoff valve and contactor open path"]
        EV["Vent interlock isolation feedback check"]
        SUP["Independent safety SBC supply monitor"]
        FB["Fail safe spring close stack isolate no vent"]
    end
    P1 --> V1
    P2 --> V2
    C1 --> V1
    V1 --> V2
    V2 --> ACT
    ACT --> EV
    SUP -->|"undervoltage or reset"| FB
    V1 -->|"MAC or counter fail"| FB
    V2 -->|"sensor disagreement"| FB
    EV -->|"isolation feedback missing"| FB
    FB --> ACT
```

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> PRESTART_CHECK : signed_dataset_and_hsm_ok
    BOOT_VERIFY --> FAIL_SAFE : boot_or_signature_fail
    PRESTART_CHECK --> STACK_READY : leak_pressure_and_valves_ok
    PRESTART_CHECK --> FAIL_SAFE : leak_or_valve_fault
    STACK_READY --> STACK_ACTIVE : stack_power_authorised
    STACK_ACTIVE --> POWER_DERATE : limit_or_thermal_constraint
    POWER_DERATE --> STACK_ACTIVE : limit_restored
    STACK_ACTIVE --> FAIL_SAFE : leak_or_starvation_or_supervision_loss
    POWER_DERATE --> FAIL_SAFE : pressure_or_valve_fault
    STACK_ACTIVE --> POST_CRASH_LATCH : crash_signal_received
    POST_CRASH_LATCH --> FAIL_SAFE : isolation_and_evidence_latched
    FAIL_SAFE --> PRESTART_CHECK : authenticated_clear_and_leak_free
    FAIL_SAFE --> [*]
```

**Trace:** `REQ-PT-FCU-SAF-001`..`005`, `REQ-PT-FCU-DIA-001`..`005`, `REQ-PT-FCU-IF-001`..`004`, `UC-FCU-01`..`06`.

---
