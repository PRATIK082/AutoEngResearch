# SWC-EN-V2L-INV

**Parent ECU:** `ECU-EN-V2L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md).

### 6.1 `SWC-EN-V2L-INV` — Bidirectional Inverter Control and Soft-Start

**Responsibility:** bounded bidirectional AC current/voltage regulation, soft-start, current limiting, export ceiling enforcement and dual-inverted gate-enable handoff. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC on dedicated core, 1 ms *(illustrative)* cyclic runnable.  
**Interface contract:** reads `ac_v`, `ac_i`, `hv_dc_v`, `export_target_kw`, `bms_discharge_limit`, `thermal_ceiling`, `inhibit_mask`; writes `pwm_duty`, `enable_a`, `enable_b`, `export_kw`, Dem events.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    ADC["AC voltage current and HV DC sense"] --> FILT["Slope filter and ADC plausibility"]
    SET["Rte_Read_ExportTarget and BMSLimit"] --> CLAMP["Ceiling clamp and rate limiter"]
    FILT --> PI["AC current PI regulator with anti-windup"]
    CLAMP --> PI
    PI --> PWM["PWM duty limiter and deadtime"]
    PWM --> DUAL["Dual-inverted safety enable A B"]
    INH["Rte_Read_Inhibit from SYNC ISLAND and DIAG"] --> DUAL
    DUAL --> GATE["Hardware Gate Driver and Desat"]
    PWM --> MON["Independent monitor cross-check"]
    MON --> GATE
```

#### 6.1.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["1 ms inverter runnable"] --> B{"Inhibit flag set?"}
    B -->|"yes"| Z["Zero duty and disable A B"]
    B -->|"no"| C{"State SOFT_START?"}
    C -->|"yes"| D{"AC current below inrush ceiling?"}
    D -->|"yes"| E["Advance soft-start ramp"]
    D -->|"no"| T["Increment inrush timeout counter"]
    T --> U{"Counter above calibrated limit?"}
    U -->|"yes"| Z
    U -->|"no"| E
    C -->|"no"| F{"AC current above export ceiling or BMS limit?"}
    F -->|"yes"| J["Clamp duty to safe export ceiling and set derate flag"]
    F -->|"no"| K["PI update with anti-windup"]
    E --> L["Write dual-inverted enables"]
    J --> L
    K --> L
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant INVC as "SWC-EN-V2L-INV"
    participant ISL as "SWC-EN-V2L-ISLAND"
    participant GATE as "Hardware Gate Driver"
    participant DEM as "Dem"
    RTE->>INVC: "Read ac_v ac_i hv_dc_v and export_target_kw"
    INVC->>ISL: "Request export permission"
    ISL-->>INVC: "Envelope OK or inhibit reason"
    alt "Envelope OK"
        INVC->>GATE: "Ramp duty and set enable_a 0x5A5A enable_b 0xA5A5"
        GATE-->>RTE: "Report export_kw and desat status"
    else "Inhibit or inrush timeout"
        INVC->>GATE: "Clear enable_a and set enable_b to safe inverse"
        INVC->>DEM: "Dem_SetEventStatus FAILED for overcurrent or inhibit"
    end
```

#### 6.1.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "RAMP_INIT" as RI
    state "RAMP_ACTIVE" as RA
    state "REGULATE_EXPORT" as RG
    state "CURRENT_LIMIT" as CL
    state "GATE_OFF" as GO
    [*] --> RI
    RI --> RA : "Interlocks clear and isolation OK"
    RA --> RG : "AC output stable within debounce window"
    RA --> GO : "Inrush trip or soft-start timeout"
    RG --> CL : "Export current above calibrated ceiling"
    CL --> RG : "Current below ceiling with hysteresis"
    RG --> GO : "Isolation HVIL islanding or desat fault"
    CL --> GO : "Sustained short circuit"
    GO --> RI : "Fault cleared and restart command"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `ac_v`, `ac_i`, `hv_dc_v`, `export_target_kw`, `bms_discharge_limit`, `thermal_ceiling`, `inhibit_mask`.
- **Outputs:** `pwm_duty`, `enable_a`, `enable_b`, `export_kw`, `inverter_derate_flag`, Dem events.
- **Scheduling:** 1 ms *(illustrative)* cyclic runnable, WCET <= 400 us *(illustrative)*; inhibit evaluation precedes PI update in the same cycle.
- **Calibration (`MOD-EN-V2L-INV`):** soft-start ramp 50–200 ms *(illustrative)*, 3.6–3.7 kW V2L export ceiling *(sourced class)*, PI gains, inrush ceiling, current-limit hysteresis — CRC-protected.
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-06` (inverter overcurrent/short circuit), `DTC-EN-V2L-07` (soft-start timeout), `DTC-EN-V2L-09` (gate-driver desat/stuck). UDS `0x19` freeze frame + `0x31` inverter self-test *(illustrative)*.
