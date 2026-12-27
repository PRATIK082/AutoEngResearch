# SWC-EN-TSUP-CAP

**Parent ECU:** `ECU-EN-TSUP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

### 6.2 `SWC-EN-TSUP-CAP` — Capacity Estimation and Sensor Plausibility

**Responsibility:** estimates available cooling/heating capacity from `coolant_flow`, `refrig_p`, compressor acknowledgement, inlet/outlet temperatures and pump/valve status, and invalidates capacity when corroborating evidence is missing or contradictory. AUTOSAR AP ASIL-B *(illustrative)*. **Interface contract:** `coolant_flow_valid`, `pump_rpm`, `valve_pos`, `comp_rpm`, `refrig_p`, `hp_mode_ack`; `capacity_est`, `capacity_valid` to `SWC-EN-TSUP-ARB`.

```mermaid
flowchart TD
    IN["Thermal telemetry and actuator acknowledgement"] --> RNG{"Ranges and freshness OK"}
    RNG -->|"no"| INVALID["capacity_valid false and Dem plausibility event"]
    RNG -->|"yes"| COR{"Flow corroborated by duty current and dT"}
    COR -->|"no"| INVALID
    COR -->|"yes"| ACK{"Compressor and valve ack agree"}
    ACK -->|"no"| INVALID
    ACK -->|"yes"| EST["Bounded fixed-point capacity estimate"]
    EST --> OUT["capacity_est and capacity_valid true"]
```

```mermaid
flowchart TD
    Q{"coolant_flow_valid"} -->|"no"| LOW["Conservative capacity floor only"]
    Q -->|"yes"| H{"Flow within calibrated band"}
    H -->|"no"| LOW
    H -->|"yes"| P{"Refrigerant pressure and compressor ack OK"}
    P -->|"no"| LOW
    P -->|"yes"| N["Compute capacity with fixed-point bounds"]
    N --> S{"Estimate increases beyond rate limit"}
    S -->|"yes"| CAP["Limit increase to calibrated rate"]
    S -->|"no"| OUT["Publish capacity_est"]
    CAP --> OUT
    LOW --> OUT
```

```mermaid
sequenceDiagram
    participant COOLP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant ARB as "SWC-EN-TSUP-ARB"
    COOLP->>CAP: "coolant_flow coolant_flow_valid pump_rpm valve_pos"
    HEAT->>CAP: "comp_rpm refrig_p hp_mode_ack"
    CAP->>CAP: "Cross-check duty flow and dT plausibility"
    alt "plausible"
        CAP->>ARB: "capacity_est and capacity_valid = TRUE"
    else "contradictory"
        CAP->>ARB: "capacity_valid = FALSE and conservative floor"
    end
```
