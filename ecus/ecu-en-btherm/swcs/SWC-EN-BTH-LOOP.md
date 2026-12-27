# SWC-EN-BTH-LOOP

**Parent ECU:** `ECU-EN-BTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-btherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md).

### 6.2 `SWC-EN-BTH-LOOP` — Battery Coolant Flow and Valve Control

**Responsibility:** bounded closed-loop pump duty and multi-port valve control, chiller request to `ECU-EN-HEAT`, flow estimation and local safe-cooling fallback when `ECU-EN-TSUP` advisories are unavailable. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Control SWC with RTE ports to `ECU-EN-COOLP` actuator gateway and `ECU-EN-HEAT`.  
**Interface contract:** reads `coolant_in_t`, `coolant_out_t`, `coolant_flow`, `prec_level`, `loop_priority`, `thermal_capacity`; writes `pump_duty`, `valve_pos`, `chiller_req`, `flow_ok`.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SET["Rte_Read_TargetCellTemp and LoopPriority"] --> CLAMP["Bounded setpoint clamp and rate limiter"]
    FLOW["Coolant flow and inlet outlet temp"] --> EST["Flow estimator and pump curve plausibility"]
    EST --> PI["PI pump duty controller with anti-windup"]
    CLAMP --> PI
    PREC["prec_level from SWC-EN-BTH-PRECURSOR"] --> OVER["Max cooling override"]
    OVER --> PI
    PI --> LIM["Duty ceiling and stall detection"]
    LIM --> OUT["pump_duty valve_pos chiller_req"]
    FB["HPC advisory timeout"] --> OVER
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["10 ms loop runnable"] --> B{"Inhibit or prec_level 2?"}
    B -->|"yes"| MAX["Command maximum safe cooling duty and valve"]
    B -->|"no"| C{"HPC advisory valid?"}
    C -->|"no"| D["Local fallback minimum safe battery cooling"]
    C -->|"yes"| E{"Flow below calibrated floor?"}
    D --> E
    E -->|"yes"| F["Pump stall or leak flag and derate request"]
    E -->|"no"| G["PI duty and valve update within rate limits"]
    F --> MAX
    G --> H{"Actuator feedback matches command?"}
    H -->|"no"| MAX
    H -->|"yes"| I["Publish flow_ok and pump_duty"]
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant CTRL as "SWC-EN-BTH-LOOP"
    participant COOLP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    participant DER as "SWC-EN-BTH-DERATE"
    RTE->>CTRL: "Read flow target loop priority and flow sensor"
    CTRL->>COOLP: "Command pump_duty and valve_pos with E2E"
    COOLP-->>CTRL: "Report actual pump_rpm valve_pos and coolant_flow"
    alt "Flow below floor or actuator mismatch"
        CTRL->>DER: "Request coolant-loss derate ceiling"
        CTRL->>HEAT: "Request chiller support if available"
        CTRL->>RTE: "Set flow_ok false and Dem event"
    else "Flow plausible"
        CTRL->>RTE: "Set flow_ok true"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `coolant_in_t`, `coolant_out_t`, `coolant_flow`, `pump_rpm`, `valve_pos`, `loop_priority`, `thermal_capacity`, `prec_level`.
- **Outputs:** `pump_duty`, `valve_pos`, `chiller_req`, `flow_ok`, `coolant_loss_flag`.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable; local fallback activates within one cycle of advisory timeout.
- **Calibration (`MOD-EN-BTH-LOOP`):** pump curve, flow floor, PI gains, valve transit limits, chiller request ceiling; 1.5–3.5 L/min study window *(illustrative, study-specific)*.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-03` (coolant flow loss / pump stall), `DTC-EN-BTH-04` (valve end-stop / actuator mismatch), `DTC-EN-BTH-08` (HPC advisory loss fallback active). UDS `0x31` pump/valve actuation RID *(illustrative)*.
