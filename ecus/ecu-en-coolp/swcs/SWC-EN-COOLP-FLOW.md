# SWC-EN-COOLP-FLOW

**Parent ECU:** `ECU-EN-COOLP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

### 6.3 `SWC-EN-COOLP-FLOW` — Local Flow Closure, Estimation and Plausibility

**Responsibility:** closes the local hydraulic loop using measured `coolant_flow`, pump duty/current and inlet/outlet NTC `ΔT`; computes bounded flow error and pump speed target; detects stall, air-lock and sensor implausibility. AUTOSAR CP ASIL-B *(illustrative)*. **Interface contract:** `flow_req`, `valve_req` from CAN FD/S2S; `coolant_flow`, `coolant_flow_valid`, `pump_speed_target`, `valve_target` to peer SWCs and `ECU-EN-TSUP`/`ECU-EN-BTHERM`.

```mermaid
flowchart TD
    DEMAND["Local flow demand and last valid fallback"] --> EST["Flow and dT plausibility estimator"]
    SENS["Hall or dp flow and NTC inlet outlet"] --> EST
    EST --> PL{"Sensor corroboration OK"}
    PL -->|"no"| INVALID["coolant_flow_valid false and derate"]
    PL -->|"yes"| ERR["Compute bounded flow error"]
    ERR --> STALL{"Duty high and flow near zero"}
    STALL -->|"yes"| SAFE["Pump zero valve default Dem event"]
    STALL -->|"no"| PID["Bounded duty and valve trim"]
    PID --> OUT["Publish coolant_flow and targets"]
    INVALID --> SAFE
```

```mermaid
flowchart TD
    IN{"E2E demand valid"} -->|"no"| LAST["Use last valid local demand with conservative ceiling"]
    IN -->|"yes"| V{"coolant_flow_valid"}
    LAST --> V
    V -->|"no"| FAIL["Safe state and flow_loss DTC"]
    V -->|"yes"| D{"Measured flow matches requested band"}
    D -->|"yes"| OK["Maintain closed-loop regulation"]
    D -->|"no"| ADJ{"Flow deficit with high pump current"}
    ADJ -->|"yes"| BLOCK["Blocked valve or air-lock safe state"]
    ADJ -->|"no"| TRIM["Trim pump duty within bounded rate"]
    TRIM --> OK
```

```mermaid
sequenceDiagram
    participant SENS as "Flow and NTC sensors"
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant PWM as "SWC-EN-COOLP-PWM"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    participant BTH as "ECU-EN-BTHERM"
    SENS->>FLOW: "coolant_flow inlet_t outlet_t"
    FLOW->>FLOW: "Check range slope and dT corroboration"
    alt "plausible"
        FLOW->>PWM: "Adjusted pump_speed_target"
        FLOW->>VALVE: "Verified valve_target"
        FLOW->>BTH: "coolant_flow_valid = TRUE"
    else "implausible or flow loss"
        FLOW->>PWM: "pump_speed_target = 0"
        FLOW->>VALVE: "safe_default"
        FLOW->>BTH: "coolant_flow_valid = FALSE"
    end
```
