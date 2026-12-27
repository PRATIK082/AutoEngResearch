# ECU-EN-CTHERM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["ASIL-B Safety Partition and QM Comfort Partition"]
        PTC["SWC-EN-CTH-PTC: mode and refrigerant loop coordination plus PTC staging"]
        CEIL["SWC-EN-CTH-CEIL: cabin comfort and airflow optimisation"]
        SAFE["SWC-EN-CTH-SAFE: plausibility compressor and PTC protection"]
        DIAG["SWC-EN-CTH-DIAG: Dem UDS config and secure access"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD + LINstack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS-Applications"]
        ADC["ADC and IoHwAb"]
        NVM["NvM and config CRC"]
    end
    PTC --> PORTS
    CEIL --> PORTS
    SAFE --> PORTS
    DIAG --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    SAFE --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    ADC --> SAFE
    ADC --> CEIL
    OS --> PTC
    OS --> CEIL
    OS --> SAFE
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate cabin demand and ceilings"] --> E2E{"E2E and config CRC valid"}
    E2E -->|"no"| SAFE["Enter SAFE_STATE: PTC off compressor request zero"]
    E2E -->|"yes"| PL{"Sensor plausibility OK"}
    PL -->|"no"| SAFE
    PL -->|"yes"| DEF{"Defrost or demist demand"}
    DEF -->|"yes"| AIR["Force windshield airflow and inhibit recirc"]
    DEF -->|"no"| COMF["Apply comfort airflow map"]
    AIR --> MODE{"Cabin heat or cool demand"}
    COMF --> MODE
    MODE -->|"heat"| HP{"Heat-pump available and acknowledged"}
    HP -->|"yes"| HPON["HP_ONLY or HP_PTC_ASSIST within ptc_duty_ceiling"]
    HP -->|"no"| PTC["PTC_ONLY or coolant heater within ceiling"]
    MODE -->|"cool"| COOL["COOL: hp_mode = COOL and PTC inhibited"]
    MODE -->|"idle"| IDLE["IDLE: ventilation only"]
    HPON --> LIMIT{"Coolant case temp and PTC current within limits"}
    PTC --> LIMIT
    COOL --> LIMIT
    LIMIT -->|"no"| DERATE["DERATE duty or latch cut-out"]
    LIMIT -->|"yes"| OUT["Dispatch LIN blower flap and CAN FD commands"]
    DERATE --> DEM["Report Dem event and freeze frame"]
```

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CTH as "ECU-EN-CTHERM"
    participant HEAT as "ECU-EN-HEAT"
    participant BTH as "ECU-EN-BTHERM"
    participant COOLP as "ECU-EN-COOLP"
    participant DRV as "Driver HMI"
    TSUP->>CTH: "ptc_duty_ceiling and loop_priority"
    BTH->>CTH: "battery_cooling_demand"
    CTH->>CTH: "arbitrate cabin demand against ceiling"
    CTH->>HEAT: "hp_mode_req and comp_rpm_limit"
    HEAT-->>CTH: "hp_mode_ack and refrig_p"
    COOLP-->>CTH: "coolant_flow and valve_pos"
    alt "flow low or mode mismatch"
        CTH->>HEAT: "comp_rpm_limit = 0"
        CTH->>DRV: "cabin_derate_status"
        CTH->>CTH: "SWC-EN-CTH-DIAG reports Dem event"
    else "normal"
        CTH->>DRV: "cabin_thermal_state"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: IG_OFF and sleep" as OFF
    state "INIT: RTE and config CRC check" as INIT
    state "HP_ONLY: heat pump active" as HP_ONLY
    state "HP_PTC_ASSIST: staged PTC boost" as HP_PTC_ASSIST
    state "PTC_ONLY: heat pump unavailable" as PTC_ONLY
    state "COOL: cooling and dehumidify" as COOL
    state "DEFROST: windshield priority" as DEFROST
    state "DERATED: ceiling enforced" as DERATED
    state "SAFE_STATE: PTC off and cut-out" as SAFE_STATE
    OFF --> INIT: "wakeup AND power_mode >= ACCESSORY"
    INIT --> SAFE_STATE: "config_crc_invalid OR sensor_fault"
    INIT --> HP_ONLY: "heat_demand AND hp_available"
    INIT --> PTC_ONLY: "heat_demand AND hp_unavailable"
    INIT --> COOL: "cool_demand"
    HP_ONLY --> HP_PTC_ASSIST: "heat_deficit > threshold AND ceiling > 0"
    HP_PTC_ASSIST --> HP_ONLY: "cabin_target_reached"
    HP_ONLY --> COOL: "demand_switches_to_cool"
    PTC_ONLY --> DEFROST: "defrost_request"
    DEFROST --> HP_PTC_ASSIST: "defrost_cleared AND hp_available"
    HP_ONLY --> DERATED: "ptc_duty_ceiling_reduced OR shed_level_high"
    DERATED --> HP_ONLY: "ceiling_restored"
    HP_PTC_ASSIST --> SAFE_STATE: "overtemp OR overcurrent OR stuck_relay"
    PTC_ONLY --> SAFE_STATE: "coolant_flow_loss OR plausibility_fault"
    SAFE_STATE --> INIT: "ignition_cycle AND fault_cleared"
    SAFE_STATE --> OFF: "IG_OFF"
```

---
