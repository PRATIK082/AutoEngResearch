# SWC-PT-FCU-STACK

**Parent ECU:** `ECU-PT-FCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

### 6.2 `SWC-PT-FCU-STACK` — PEM Stack Air, Humidification, Anode Recirculation and Purge Control

**ASIL:** ASIL-B *(illustrative)* with ASIL-D safe-state interface to `SWC-PT-FCU-SAFE` · **Partition:** AUTOSAR CP R24-11 ASIL-B partition on `ECU-PT-FCU` · **Function:** regulate cathode air flow and back-pressure, humidifier water balance, anode hydrogen recirculation and scheduled/conditional purge to maintain stoichiometry and membrane hydration.

#### Block architecture

```mermaid
flowchart LR
    LIMIT["Stack current limit from PWR"] --> STOICH["Cathode and anode stoichiometry targets"]
    H2STATE["Verified hydrogen state from H2SENS"] --> STOICH
    THERM["Coolant and humidifier state from TMS"] --> HUM["Humidification and thermal feedforward"]
    STOICH --> AIR["Air compressor and backpressure controller"]
    STOICH --> RECIRC["Anode recirculation blower controller"]
    STOICH --> PURGE["Anode purge valve scheduler"]
    HUM --> AIR
    AIR --> ACT["Local actuator drivers with feedback readback"]
    RECIRC --> ACT
    PURGE --> ACT
    ACT --> MON["Stack voltage cell spread and purge burden monitor"]
    MON -->|"starvation or flooding or stuck valve"| SAFE["ASIL D safe state request to SAFE"]
    ACT --> DIAG["Purge counter and degradation journal to DIA"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["Stack_Control 20 ms"] --> VALID["HydrogenState valid and actuator feedback OK"]
    VALID -->|"no"| SAFE["Request ASIL D isolation and log FcuPurgeFault"]
    VALID -->|"yes"| STARV["Cathode air starvation or cell voltage spread above limit"]
    STARV -->|"yes"| DERATE["Request stack power derate to PWR"]
    STARV -->|"no"| FLOOD["Anode flooding or pressure drop indicator active"]
    FLOOD -->|"yes"| PURGE["Open purge valve within bounded duty and duration"]
    FLOOD -->|"no"| NOM["Run scheduled stoichiometry and humidification map"]
    PURGE --> CHECK["Purge valve feedback matches command"]
    NOM --> CHECK
    CHECK -->|"mismatch"| SAFE
    CHECK -->|"match"| JOURNAL["Update purge counter and stack degradation estimate"]
    DERATE --> JOURNAL
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PWR as "SWC PT FCU PWR"
    participant STK as "SWC PT FCU STACK"
    participant ACT as "Air purge and humidifier actuators"
    participant H2 as "SWC PT FCU H2SENS"
    participant SAFE as "SWC PT FCU SAFE"
    participant DIA as "SWC PT FCU DIA"
    PWR->>STK: "Stack current demand and cell voltage spread"
    H2->>STK: "Verified HydrogenState and tank pressure"
    STK->>ACT: "Air stoichiometry backpressure recirculation and purge command"
    ACT-->>STK: "Valve and blower feedback with timestamp"
    alt Feedback mismatch or starvation
        STK->>SAFE: "StackIsolationReq and FcuAirStarvation"
        STK->>PWR: "StackPowerLimit zero"
        STK->>DIA: "FcuPurgeFault or FcuAirStarvation event"
    else Operating point stable
        STK->>PWR: "Confirmed stack operating envelope"
        STK->>DIA: "Purge duty and humidification counter update"
    end
```

#### State / timing view (20 ms control cage)

```mermaid
stateDiagram-v2
    [*] --> STACK_IDLE
    STACK_IDLE --> PURGE_PRE : startup_requested
    PURGE_PRE --> HUMIDIFY : anode_and_cathode_purge_done
    HUMIDIFY --> NOMINAL : membrane_hydration_ready
    NOMINAL --> PURGE_ACTIVE : flooding_or_scheduled_purge
    NOMINAL --> DERATE : air_starvation_or_cell_spread
    PURGE_ACTIVE --> NOMINAL : purge_feedback_verified
    DERATE --> NOMINAL : envelope_restored
    NOMINAL --> FAULT_REQUEST : valve_feedback_mismatch
    DERATE --> FAULT_REQUEST : starvation_persistent
    PURGE_ACTIVE --> FAULT_REQUEST : purge_valve_stuck
    FAULT_REQUEST --> STACK_IDLE : safety_isolation_confirmed
```

| Aspect | Specification |
|---|---|
| Inputs | `StackCurrent_A`, `CellVoltageSpread_mV`, `AnodePressure_bar`, `CathodeAirFlow_gps`, `HumidifierRH_pct`, `CoolantTemp_degC`, `FcuHydrogenState`, actuator feedback words |
| Outputs | Air compressor and back-pressure commands, humidifier valve command, recirculation blower command, purge valve command, `StackIsolationReq`, purge/degradation counters |
| Scheduling | 20 ms periodic *(illustrative)*; WCET 2.0 ms *(assumption)*; purge duty bounded to calibrated duration and interval *(assumption)* |
| Calibration | Stoichiometry targets, humidifier set-points, purge trigger thresholds, max purge duty, cell-voltage spread limit *(all illustrative or assumption pending stack supplier sign-off)* |
| Failure modes | Air compressor stall, humidifier dry-out, anode flooding, membrane dehydration, purge valve stuck-open/stuck-closed, recirculation blower loss |
| DTC / UDS | `P1A62` purge valve stuck, `P1A64` cathode air starvation *(illustrative)*; local Dem `FcuAirStarvation`, `FcuPurgeFault`; RID `0x0321` purge-valve test at standstill *(illustrative)* |
