# ECU-EN-TSUP Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["HPC-CENTRAL ASIL-B Arbitration Partition and QM Optimization Partition"]
        ARB["SWC-EN-TSUP-ARB: demand and priority arbitration"]
        CAP["SWC-EN-TSUP-CAP: capacity COP and plausibility"]
        DER["SWC-EN-TSUP-DERATE: ceilings and hysteresis"]
        DIAG["SWC-EN-TSUP-DIAG: Dem UDS config and auth"]
    end
    subgraph MW["AUTOSAR AP and CP Gateway"]
        ARA["ara::com SOME/IP and Some/IP-SD"]
        S2S["SOME/IP to CAN FD S2S and E2E"]
        SECOC["SecOC"]
    end
    subgraph BSW["Platform Services"]
        DEM["Dem and FiM"]
        DCM["Dcm and DoIP UDS"]
        NVM["NvM priority table CRC"]
        TIME["gPTP timebase"]
    end
    ARB --> CAP
    CAP --> DER
    DER --> ARA
    ARA --> S2S
    S2S --> SECOC
    ARB --> DEM
    CAP --> DEM
    DER --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    ARB --> NVM
    CAP --> TIME
    DIAG --> ARB
```

```mermaid
flowchart TD
    START["Collect validated demands and capacities"] --> CRC{"Calibration CRC and E2E valid"}
    CRC -->|"no"| SAFE["Safe state: arbitration_valid false conservative ceilings local fallback"]
    CRC -->|"yes"| PL{"Capacity and sensor plausibility OK"}
    PL -->|"no"| SAFE
    PL -->|"yes"| G1{"G1 G4 hard constraint active"}
    G1 -->|"yes"| LIM["Battery protection priority and ceiling clamp"]
    G1 -->|"no"| PRI["Select calibrated mode-dependent priority table"]
    LIM --> HYST["Apply hysteresis and rate limits"]
    PRI --> HYST
    HYST --> CONF{"Conflicting valve or refrigerant mode"}
    CONF -->|"yes"| REDUCE["Reduce permissive ceiling to conservative value"]
    CONF -->|"no"| OUT["Broadcast loop_priority ptc_duty_ceiling comp_rpm_limit flow_req derate_ceiling"]
    REDUCE --> OUT
```

```mermaid
sequenceDiagram
    participant BTH as "ECU-EN-BTHERM"
    participant CTH as "ECU-EN-CTHERM"
    participant ARB as "SWC-EN-TSUP-ARB"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant DER as "SWC-EN-TSUP-DERATE"
    participant COOLP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    BTH->>ARB: "battery_cooling_demand cell_t_max E2E protected"
    CTH->>ARB: "cabin_heat_req cabin_t"
    ARB->>CAP: "demand vector and mode"
    COOLP->>CAP: "coolant_flow coolant_flow_valid valve_pos"
    HEAT->>CAP: "comp_rpm refrig_p hp_mode_ack"
    CAP->>ARB: "capacity_est capacity_valid"
    ARB->>DER: "loop_priority and constrained demand"
    alt "capacity invalid or G1 G4 constraint"
        DER->>CTH: "ptc_duty_ceiling = conservative"
        DER->>HEAT: "comp_rpm_limit = conservative"
        DER->>COOLP: "flow_req = battery_protection_min"
        DER->>DER: "SWC-EN-TSUP-DIAG reports Dem event"
    else "valid capacity"
        DER->>CTH: "ptc_duty_ceiling and loop_priority"
        DER->>HEAT: "comp_rpm_limit valve_req"
        DER->>COOLP: "flow_req valve_target"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: IG_OFF and sleep" as OFF
    state "INIT: calibration CRC and variant check" as INIT
    state "NOMINAL: calibrated cross-loop arbitration" as NOMINAL
    state "PRIORITIZED: battery or HV electronics priority" as PRIORITIZED
    state "DERATED: conservative ceilings and hysteresis" as DERATED
    state "SHED: power-mode shed caps active" as SHED
    state "SAFE_STATE: arbitration_valid false local fallback" as SAFE_STATE
    OFF --> INIT: "wakeup AND power_mode >= ACCESSORY"
    INIT --> SAFE_STATE: "cal_crc_invalid OR variant_mismatch"
    INIT --> NOMINAL: "valid demands and capacity"
    NOMINAL --> PRIORITIZED: "fast_charge OR high_cell_t OR cold_soak"
    PRIORITIZED --> NOMINAL: "demand_conflict_resolved"
    NOMINAL --> DERATED: "capacity_est_low OR sensor_implausible"
    PRIORITIZED --> DERATED: "G1 G4 hard constraint"
    NOMINAL --> SHED: "shed_level_high"
    SHED --> NOMINAL: "shed_level_cleared"
    DERATED --> SAFE_STATE: "capacity_valid false OR arbitration_timeout"
    SAFE_STATE --> INIT: "fault_cleared AND HPC_restart"
    SAFE_STATE --> OFF: "IG_OFF"
```

---
