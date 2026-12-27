# SWC-EN-COOLP-VALVE

**Parent ECU:** `ECU-EN-COOLP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

### 6.2 `SWC-EN-COOLP-VALVE` — Multi-Way Valve Positioning and End-Stop Learning

**Responsibility:** commands the multi-way / 3-way coolant valve to the arbitrated branch position, verifies achieved `valve_pos`, detects end-stop and stall faults, and performs authenticated teaching in service mode. AUTOSAR CP ASIL-B safety path + QM teaching *(illustrative split)*. **Interface contract:** `Valve_Target`, `Valve_Status` (`valve_pos`, `valve_stall`, `end_stop_learned`), LIN/PWM actuator interface, NvM teaching block with CRC.

```mermaid
flowchart TD
    TGT["Valve_Target from FLOW"] --> RNG{"Target within learned end-stop range"}
    RNG -->|"no"| SAFE["Reject and move to safe default"]
    RNG -->|"yes"| DRV["Drive valve actuator with slew limit"]
    POS["Achieved valve_pos and current"] --> CMP{"Position error within tolerance"}
    CMP -->|"no"| STALL["End-stop or gear stall DTC"]
    CMP -->|"yes"| OK["Publish Valve_Status"]
    STALL --> SAFE
```

```mermaid
flowchart TD
    REQ{"Valve request received"} -->|"no"| HOLD["Hold last valid position"]
    REQ -->|"yes"| AUTH{"Service teach mode with 0x29 auth"}
    AUTH -->|"yes"| TEACH["Bounded end-stop sweep and CRC store"]
    AUTH -->|"no"| NORM{"Target corroborated by TSUP"}
    NORM -->|"no"| SAFE["Safe default valve position"]
    NORM -->|"yes"| MOVE["Slew-limited move and position verify"]
    TEACH --> HOLD
    MOVE --> HOLD
```

```mermaid
sequenceDiagram
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    participant DIAG as "SWC-EN-COOLP-DIAG"
    participant ACT as "Multi-way valve LIN or PWM"
    FLOW->>VALVE: "valve_target and safe_default"
    VALVE->>ACT: "position_cmd with slew limit"
    ACT-->>VALVE: "valve_pos actuator_i fault"
    alt "end-stop mismatch"
        VALVE->>DIAG: "Valve stall event"
        VALVE->>ACT: "Move to safe_default"
        VALVE-->>FLOW: "Valve_Status FAULT"
    else "position reached"
        VALVE-->>FLOW: "Valve_Status OK"
    end
```
