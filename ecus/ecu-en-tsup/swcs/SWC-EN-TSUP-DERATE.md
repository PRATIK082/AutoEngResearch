# SWC-EN-TSUP-DERATE

**Parent ECU:** `ECU-EN-TSUP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

### 6.3 `SWC-EN-TSUP-DERATE` — Ceiling Computation, Hysteresis and Broadcast

**Responsibility:** converts arbitrated demand and capacity estimate into bounded `ptc_duty_ceiling`, `comp_rpm_limit`, `flow_req` and `derate_ceiling`, applies hysteresis and rate limits, and publishes E2E-protected outputs to zone actuators while authorizing local fallback on arbitration loss. AUTOSAR AP ASIL-B *(illustrative)*. **Interface contract:** `loop_priority`, `capacity_est`, `shed_level`, `cal_crc`; output SOME/IP and CAN FD signal groups with E2E.

```mermaid
flowchart TD
    IN["Priority capacity shed level"] --> V{"cal_crc and arbitration_valid"}
    V -->|"no"| SAFE["arbitration_valid false conservative ceilings local fallback"]
    V -->|"yes"| CAP{"capacity_valid"}
    CAP -->|"no"| SAFE
    CAP -->|"yes"| TBL["Compute base ceilings from calibrated table"]
    TBL --> SHED["Apply shed_level and coolant derate point"]
    SHED --> HYST["Hysteresis and rate limit"]
    HYST --> OUT["Broadcast loop_priority ptc_duty_ceiling comp_rpm_limit flow_req derate_ceiling"]
    SAFE --> OUT
```

```mermaid
flowchart TD
    CHG{"Ceiling change requested"} -->|"no"| HOLD["Hold last valid ceilings"]
    CHG -->|"yes"| VAL{"Demand and capacity valid"}
    VAL -->|"no"| DOWN["Step down to conservative ceiling"]
    VAL -->|"yes"| DIR{"Increase or decrease"}
    DIR -->|"increase"| RATE["Rate-limited increase with hysteresis"]
    DIR -->|"decrease"| FAST["Fast decrease within FTTI"]
    RATE --> OUT["E2E-protected ceiling broadcast"]
    FAST --> OUT
    DOWN --> OUT
    HOLD --> OUT
```

```mermaid
sequenceDiagram
    participant ARB as "SWC-EN-TSUP-ARB"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant DER as "SWC-EN-TSUP-DERATE"
    participant CTH as "ECU-EN-CTHERM"
    participant HEAT as "ECU-EN-HEAT"
    participant COOLP as "ECU-EN-COOLP"
    ARB->>DER: "loop_priority and arbitrated_demand"
    CAP->>DER: "capacity_est capacity_valid"
    DER->>DER: "Apply shed and calibrated derate hysteresis"
    alt "invalid capacity or CRC"
        DER->>CTH: "ptc_duty_ceiling = conservative"
        DER->>HEAT: "comp_rpm_limit = conservative"
        DER->>COOLP: "flow_req = battery_protection_min"
    else "valid"
        DER->>CTH: "ptc_duty_ceiling and loop_priority"
        DER->>HEAT: "comp_rpm_limit valve_req"
        DER->>COOLP: "flow_req valve_target"
    end
```
