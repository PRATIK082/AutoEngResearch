# SWC-EN-CTH-PTC

**Parent ECU:** `ECU-EN-CTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

### 6.1 `SWC-EN-CTH-PTC` — HVAC / Heat-Pump Mode, Refrigerant-Loop Coordination and PTC Staging

**Responsibility:** computes heat/cool demand, selects the HVAC/heat-pump mode, issues `hp_mode_req` and `comp_rpm_limit` to `ECU-EN-HEAT`, stages PTC/coolant-heater duty inside the `ptc_duty_ceiling` from `ECU-EN-TSUP`, and supervises mode acknowledgement. ASIL-B *(illustrative)*.

```mermaid
flowchart TD
    IN1["cabin_t_target and cabin_t from CEIL"] --> DEMAND["HeatCoolDemand"]
    IN2["ptc_duty_ceiling from TSUP"] --> CLAMP["CeilingClamp"]
    IN3["hp_mode_ack and refrig_p and evap_t from HEAT"] --> ACK["ModeAckSupervisor"]
    IN4["coolant_flow from COOLP"] --> FLOW["FlowGate"]
    DEMAND --> MODESEL["ModeSelector"]
    ACK --> MODESEL
    FLOW --> MODESEL
    MODESEL --> HPREQ["HpModeCommand"]
    MODESEL --> PTCSTAGE["PtcStageScheduler"]
    CLAMP --> PTCSTAGE
    PTCSTAGE --> OUT1["ptc_stage and ptc_duty to EFUSE"]
    HPREQ --> OUT2["hp_mode_req and comp_rpm_limit to HEAT"]
    MODESEL --> OUT3["cabin_thermal_state to HMI"]
    ACK -->|"ack_timeout_or_conflict"| ERR["Request safe state via SWC-EN-CTH-SAFE"]
```

```mermaid
flowchart TD
    A["ModeSelector entry"] --> B{"cool_demand"}
    B -->|"yes"| C["hp_mode = COOL; PTC off"]
    B -->|"no"| D{"heat_demand"}
    D -->|"no"| E["hp_mode = IDLE; PTC off"]
    D -->|"yes"| F{"hp_available AND ack_valid AND flow_ok"}
    F -->|"yes"| G["hp_mode = HEAT; comp_rpm_limit = requested"]
    G --> H{"heat_deficit > calibrated threshold"}
    H -->|"yes"| I["PTC assist = min deficit ceiling"]
    H -->|"no"| J["PTC assist = 0"]
    F -->|"no"| K["hp_mode = OFF; comp_rpm_limit = 0"]
    K --> L["PTC_ONLY duty = min demand ceiling"]
    C --> M["Apply rate limit and slew guard"]
    I --> M
    J --> M
    L --> M
    E --> M
    M --> N["Publish mode and PTC stage requests"]
```

```mermaid
sequenceDiagram
    participant CEIL as "SWC-EN-CTH-CEIL"
    participant PTC as "SWC-EN-CTH-PTC"
    participant TSUP as "ECU-EN-TSUP"
    participant HEAT as "ECU-EN-HEAT"
    participant SAFE as "SWC-EN-CTH-SAFE"
    participant EFUSE as "ECU-EN-EFUSE"
    CEIL->>PTC: "cabin_t_target cabin_t defrost_req"
    TSUP->>PTC: "ptc_duty_ceiling via E2E"
    PTC->>PTC: "select mode and clamp PTC stages"
    PTC->>HEAT: "hp_mode_req comp_rpm_limit"
    HEAT-->>PTC: "hp_mode_ack refrig_p"
    alt "ack valid"
        PTC->>EFUSE: "ptc_stage_enable ptc_duty"
    else "ack timeout or mismatch"
        PTC->>SAFE: "mode_conflict_flag"
        SAFE->>HEAT: "comp_rpm_limit = 0"
        SAFE->>EFUSE: "ptc_stage_enable = 0"
    end
```

| Aspect | Design |
|---|---|
| Inputs | `cabin_t_target`, `cabin_t`, `defrost_req` (CEIL); `ptc_duty_ceiling`, `loop_priority` (TSUP, E2E); `hp_mode_ack`, `comp_rpm_act`, `refrig_p`, `evap_t` (HEAT, E2E); `coolant_flow` (COOLP); `power_mode`, `shed_level` (PWR) |
| Outputs | `hp_mode_req`, `comp_rpm_limit` (HEAT); `ptc_stage`, `ptc_duty` (EFUSE / heater power stage); `cabin_thermal_state`, `cabin_derate_status` (HMI); `mode_conflict_flag` (SAFE) |
| Scheduling | Protection-relevant stage clamp in 10 ms *(illustrative)* OS task on ASIL-B partition; mode arbitration and ramp in 100 ms *(illustrative)* task; WCET <= 1 ms / <= 5 ms *(illustrative)* |
| Calibration | PTC stage duty breakpoints, heater ramp rate, `hp_mode_ack` supervision timeout *(illustrative)*, heat-deficit hysteresis, `shed_level` ceiling map per variant *(assumption)* |
| Failure modes / DTC | Mode ack timeout, conflicting refrigerant/PTC state, ceiling E2E loss, coolant-flow loss → `DTC-EN-CTH-01..04` *(illustrative)*; UDS `0x19`/`0x22` DID `F1A1` *(illustrative)* |
