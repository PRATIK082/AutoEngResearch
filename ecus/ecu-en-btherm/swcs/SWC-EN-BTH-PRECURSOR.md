# SWC-EN-BTH-PRECURSOR

**Parent ECU:** `ECU-EN-BTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-btherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md).

### 6.1 `SWC-EN-BTH-PRECURSOR` — Thermal-Runaway Precursor Detection

**Responsibility:** acquire and plausibility-check cell temperature, rise rate and cell-voltage drop indicators; classify severity levels 0..2 with debounce; drive dual-inverted safe-state storage and hard-wired escalation. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC on dedicated core, 10 ms *(illustrative)* cyclic runnable with higher priority than loop control.  
**Interface contract:** RTE reads `cell_t_max`, `cell_tr_rate`, `cell_v_drop`, `coolant_flow`, `iso_res_ohm_per_v` (E2E/SecOC protected); writes `prec_level`, `escalation_req`, `inhibit_mask`, Dem events; hard-wired escalation output to independent safety monitor.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    CAN["CAN FD E2EXf and SecOC I-PDU"] --> PL["Signal plausibility and timeout check"]
    ADC["Redundant coolant ADC inputs"] --> PL
    PL --> FILT["Slope filter and rate-of-rise estimator"]
    FILT --> DEB["Level 1 and Level 2 debounce counters"]
    CFG["Authenticated precursor threshold map CRC"] --> DEB
    DEB --> LVL["Severity classifier 0 1 2"]
    LVL --> DUAL["Dual-inverted safety storage A B"]
    LVL --> HW["Hardwired escalation line"]
    DUAL --> HW
    LVL --> DEM["Dem event reporting"]
```

#### 6.1.2 Decision flowchart (SWE.3)

Control period is 10 ms *(illustrative)* per `REQ-EN-BTH-PER-001`.

```mermaid
flowchart TD
    A["10 ms precursor runnable"] --> B{"E2E and SecOC status OK?"}
    B -->|"no"| Z["Level 0 safe cooling with Dem E2E event"]
    B -->|"yes"| C{"Sensor plausibility OK?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Level 2 rate temperature or voltage-drop criteria met?"}
    D -->|"yes"| E["Increment Level 2 debounce"]
    E --> F{"Debounce above calibrated limit?"}
    F -->|"yes"| G["Assert hardwired thermal event and clear enable A B"]
    F -->|"no"| H["Hold Level 1 maximum cooling"]
    D -->|"no"| I{"Level 1 criteria met?"}
    I -->|"yes"| H
    I -->|"no"| J["Level 0 normal control and decay debounce counters"]
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant PREC as "SWC-EN-BTH-PRECURSOR"
    participant MON as "Independent Safety Monitor"
    participant BMS as "ECU-PT-BMS"
    participant DEM as "Dem"
    RTE->>PREC: "Read cell_t_max cell_tr_rate cell_v_drop and coolant_flow"
    PREC->>PREC: "Run plausibility slope filter and debounce"
    alt "Level 2 precursor"
        PREC->>MON: "Assert dual-inverted escalation and hardwired line"
        MON->>BMS: "Independent thermal-event notification"
        PREC->>DEM: "Dem_SetEventStatus FAILED for DTC-EN-BTH-02"
    else "Level 1 precursor"
        PREC->>RTE: "Write prec_level 1 and max cooling flag"
        PREC->>DEM: "Dem_SetEventStatus FAILED for DTC-EN-BTH-01"
    else "Normal"
        PREC->>RTE: "Write prec_level 0"
    end
```

#### 6.1.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "MONITOR Level 0" as M0
    state "WARN Level 1" as M1
    state "TRIP Level 2" as M2
    state "PLAUSIBILITY_FAULT" as PF
    [*] --> M0
    M0 --> M1 : "Level 1 criteria met and debounced"
    M1 --> M2 : "Level 2 criteria met and debounced"
    M2 --> M1 : "Service reset and recovered"
    M1 --> M0 : "Recovered with hysteresis"
    M0 --> PF : "E2E or ADC plausibility fault"
    PF --> M0 : "Signals valid for debounce window"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `cell_t_max`, `cell_tr_rate`, `cell_v_drop`, `coolant_flow`, `coolant_in_t`, `iso_res_ohm_per_v`, `prec_threshold_map_crc`.
- **Outputs:** `prec_level`, `escalation_req`, `enable_a`, `enable_b`, `inhibit_mask`, Dem events.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable, WCET <= 800 us *(illustrative)*; plausibility runs before debounce in the same cycle.
- **Calibration (`MOD-EN-BTH-PRECURSOR`):** Level 1/2 temperature ceilings, rise-rate threshold, voltage-drop threshold, debounce counts and hysteresis — chemistry-specific *(assumption)*, CRC-protected per `REQ-EN-BTH-CFG-002`.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-01` (Level 1 precursor), `DTC-EN-BTH-02` (Level 2 escalation), `DTC-EN-BTH-05` (sensor plausibility), `DTC-EN-BTH-06` (E2E/SecOC loss). UDS `0x19` freeze frame + `0x22` `prec_level` *(illustrative)*.
