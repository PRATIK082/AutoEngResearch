# ECU-EN-COOLP Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["ASIL-B Flow Closure Partition and QM Diagnostics Partition"]
        PWM["SWC-EN-COOLP-PWM: pump speed and motor protection"]
        VALVE["SWC-EN-COOLP-VALVE: valve position and end-stop"]
        FLOW["SWC-EN-COOLP-FLOW: local closure and plausibility"]
        DIAG["SWC-EN-COOLP-DIAG: Dem UDS config and auth"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD + LIN stack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS-Applications"]
        ADC["ADC and IoHwAb"]
        PWMDRV["PWM Driver"]
        NVM["NvM and flow map CRC"]
    end
    FLOW --> PORTS
    PWM --> PORTS
    VALVE --> PORTS
    DIAG --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    ADC --> FLOW
    PWMDRV --> PWM
    FLOW --> PWM
    FLOW --> VALVE
    PWM --> DEM
    VALVE --> DEM
    FLOW --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    OS --> FLOW
    OS --> PWM
    OS --> VALVE
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate local flow demand and sensor set"] --> E2E{"E2E and map CRC valid"}
    E2E -->|"no"| FALL["Use last valid demand with conservative ceiling"]
    E2E -->|"yes"| SENS{"Flow and NTC plausibility OK"}
    SENS -->|"no"| SAFE["Safe state: pump duty 0 valve safe default flow_valid false"]
    SENS -->|"yes"| ERR{"Flow error within deadband"}
    ERR -->|"yes"| HOLD["Hold pump duty and valve position"]
    ERR -->|"no"| STALL{"High duty with near-zero flow"}
    STALL -->|"yes"| SAFE
    STALL -->|"no"| CMD["Compute bounded PWM duty and valve trim"]
    CMD --> LIM{"Pump current and case temp within limits"}
    LIM -->|"no"| DERATE["Derating and Dem stall or thermal event"]
    LIM -->|"yes"| OUT["Dispatch PWM LIN and publish coolant_flow"]
    DERATE --> SAFE
    FALL --> SENS
```

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant BTH as "ECU-EN-BTHERM"
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant PWM as "SWC-EN-COOLP-PWM"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    participant ACT as "Pump and multi-way valve"
    TSUP->>FLOW: "flow_req valve_req loop_priority E2E protected"
    BTH->>FLOW: "battery_cooling_demand"
    FLOW->>VALVE: "valve_target and end_stop_check"
    VALVE->>ACT: "LIN or PWM valve_cmd"
    ACT-->>VALVE: "valve_pos and fault"
    FLOW->>PWM: "pump_speed_target"
    PWM->>ACT: "PWM or LIN pump_speed_cmd"
    ACT-->>FLOW: "coolant_flow inlet_t outlet_t pump_i"
    alt "stall or flow loss"
        FLOW->>PWM: "pump_speed_target = 0"
        FLOW->>VALVE: "valve_safe_default"
        FLOW->>BTH: "coolant_flow_valid = FALSE"
        FLOW->>FLOW: "SWC-EN-COOLP-DIAG reports Dem event"
    else "normal closure"
        FLOW->>TSUP: "coolant_flow pump_rpm valve_pos"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: IG_OFF and sleep" as OFF
    state "INIT: map CRC and end-stop check" as INIT
    state "REGULATE: local flow loop closed" as REGULATE
    state "FALLBACK: last valid local demand" as FALLBACK
    state "DERATED: pump ceiling reduced" as DERATED
    state "TEACH: authenticated end-stop learning" as TEACH
    state "SAFE_STATE: pump off valve default" as SAFE_STATE
    OFF --> INIT: "wakeup AND supply in range"
    INIT --> SAFE_STATE: "map_crc_invalid OR sensor_fault"
    INIT --> REGULATE: "valid flow_req AND sensors plausible"
    INIT --> FALLBACK: "arbitration_absent AND valid_local_demand"
    REGULATE --> DERATED: "shed_level_high OR thermal_derate"
    DERATED --> REGULATE: "ceiling_restored"
    FALLBACK --> REGULATE: "arbitration_restored"
    REGULATE --> SAFE_STATE: "pump_stall OR air_lock OR flow_loss"
    DERATED --> SAFE_STATE: "flow_loss OR sensor_implausible"
    REGULATE --> TEACH: "0x29 auth AND service_mode AND no_thermal_demand"
    TEACH --> INIT: "learning_complete AND crc_stored"
    SAFE_STATE --> INIT: "ignition_cycle AND fault_cleared"
    SAFE_STATE --> OFF: "IG_OFF"
```

---
