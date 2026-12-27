# ECU-EN-IMD Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    HV["HV battery DC link HV+ and HV-"] -->|"reinforced isolated sense leads"| IMD["ECU EN IMD on EDGE LOCAL"]
    CHASSIS["Electrical chassis bond"] -->|"chassis reference sense"| IMD
    IMD -->|"hard wired dual channel inhibit <=30 ms"| JB["ECU PT HV JB contactors precharge HVIL"]
    IMD -->|"hard wired safe state demand"| SAFE["ECU SY SAFE independent shutdown"]
    IMD -->|"CAN FD E2E and SecOC R_iso and trip latch"| BMS["ECU PT BMS pack supervision"]
    BMS -->|"U_max and contactor state E2E"| IMD
    JB -->|"HVIL state and contactor feedback E2E"| IMD
    IMD -->|"qualified warning request"| CLU["ECU IF IC and HPC COCKPIT tell tale"]
    CCM["ECU EN CCM charge coupler"] -->|"charging session and AC coupling state"| IMD
    HPC["HPC CENTRAL telemetry mirror only"] -. read only .-> IMD
    TESTER["Authorised tester and OTA backend"] -->|"UDS 0x29 or 0x27"| CGW["ECU NW CGW DoCAN and DoIP"]
    CGW -->|"signed calibration and RXSWIN"| IMD
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R26-11 Application Layer on ECU EN IMD"]
        S1["SWC EN IMD ACQ ASIL B D"]
        S2["SWC EN IMD EST ASIL B D"]
        S3["SWC EN IMD GATE ASIL B D"]
        S4["SWC EN IMD WARN ASIL B interface"]
        S5["SWC EN IMD DIA QM and SEC"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM and FiM"]
        NVM["NvM CRC and dual inverted latch"]
        WDGM["WdgM alive and logical"]
    end
    subgraph HW["IMD Card Hardware"]
        INJ["Injection source and reference resistor"]
        ADC["Isolated sigma delta ADC and demodulator"]
        INH["Dual hard wired inhibit drivers"]
        HSM["HSM secure boot and signature"]
    end
    S1 --> INJ
    INJ --> ADC --> S1
    S1 --> S2 --> S3
    S3 --> INH
    S3 --> S4
    S3 --> NVM
    S5 --> DEM --> COM
    S4 --> E2E --> COM
    COM --> SECOC
    HSM --> SECOC
    HSM --> S5
    WDGM --> S3
```

```mermaid
flowchart LR
    subgraph TOPOLOGY["Measurement and power redundancy topology"]
        HVDC["HV DC bus plus and minus"]
        YCAP["System Y capacitance and inverter common mode"]
        SENSE["Dual reinforced sense and chassis bond"]
        SELF["Switched precision reference resistor self test"]
        EST["Y compensated resistance estimator"]
        ARM["Dual window confirmation and dual inverted latch"]
        INH1["Hard wired inhibit channel A to HV JB"]
        INH2["Hard wired inhibit channel B to ECU SY SAFE"]
        SUP["12 V critical rail with capacitor ride through"]
        FB["Fail silent validity and fail safe inhibit path"]
    end
    HVDC --> YCAP --> SENSE
    SELF --> SENSE
    SENSE --> EST
    EST --> ARM
    ARM --> INH1
    ARM --> INH2
    SUP -->|"undervoltage or eFuse trip"| FB
    EST -->|"self test fail or saturation"| FB
    FB --> ARM
```

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> SELF_TEST : signed_calibration_and_hsm_ok
    BOOT_VERIFY --> INHIBIT_ACTIVE : boot_or_signature_fail
    SELF_TEST --> SETTLING : reference_and_chassis_bond_ok
    SELF_TEST --> INHIBIT_ACTIVE : self_test_or_bond_fault
    SETTLING --> MONITOR_OK : convergence_and_above_floor
    SETTLING --> INHIBIT_ACTIVE : convergence_timeout
    MONITOR_OK --> WARN_ONLY : resistance_degrading_toward_floor
    WARN_ONLY --> MONITOR_OK : resistance_recovered
    WARN_ONLY --> INHIBIT_ACTIVE : floor_breach_confirmed
    MONITOR_OK --> INHIBIT_ACTIVE : floor_breach_confirmed
    INHIBIT_ACTIVE --> SERVICE_RESET : hv_deenergised_and_0x29_authenticated
    SERVICE_RESET --> SELF_TEST : self_test_passed
    MONITOR_OK --> INHIBIT_ACTIVE : internal_fault_or_supply_loss
    INHIBIT_ACTIVE --> [*]
```

**Trace:** `REQ-EN-IMD-SAF-001`, `REQ-EN-IMD-DIA-001`..`005`, `REQ-EN-IMD-IF-001`..`004`, `UC-IMD-01`..`06`.

---
