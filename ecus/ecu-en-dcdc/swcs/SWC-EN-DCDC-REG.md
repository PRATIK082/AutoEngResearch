# SWC-EN-DCDC-REG

**Parent ECU:** `ECU-EN-DCDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

### 6.1 `SWC-EN-DCDC-REG` — Soft-Start & Closed-Loop LV Regulation

**Responsibility:** bounded soft-start, inrush limiting, closed-loop LV voltage regulation with current ceiling, feed-forward for cranking dips, and dual-inverted gate-enable handoff. ASIL-D *(illustrative)*.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    ADC["ADC HV DC and LV bus and LV current"] --> FILT["Slope filter and ADC plausibility"]
    FILT --> SS["Soft-start ramp generator"]
    SET["Rte_Read_LvTarget_V and I_Ceiling"] --> CLAMP["Ceiling clamp and rate limiter"]
    SS --> PI["PI voltage regulator with anti-windup"]
    CLAMP --> PI
    FILT --> FF["Load step feed-forward"]
    FF --> PI
    PI --> PWM["Duty cycle limiter"]
    PWM --> DUAL["Dual-inverted safety enable A B"]
    INH["Rte_Read_Inhibit from LIM and PROT"] --> DUAL
    DUAL --> GATE["Gate driver command"]
    PWM --> MON["Independent monitor cross-check"]
    MON --> GATE
```

#### 6.1.2 Decision flowchart (SWE.3)

Control period is 1 ms *(illustrative)* per `REQ-EN-DCDC-PER-001`.

```mermaid
flowchart TD
    A["1 ms runnable entry"] --> B{"Inhibit flag set?"}
    B -->|"yes"| Z["Zero duty and disable A B"]
    B -->|"no"| C{"State SOFT_START?"}
    C -->|"yes"| D{"LV_V below ramp target and I below inrush ceiling?"}
    D -->|"yes"| E["Advance ramp by calibrated step"]
    D -->|"no"| F{"LV_V within tolerance for debounce window?"}
    F -->|"yes"| G["Transition to REGULATE"]
    F -->|"no"| T["Soft-start timeout counter increment"]
    T --> U{"Counter above calibrated limit?"}
    U -->|"yes"| Z
    U -->|"no"| E
    C -->|"no"| H{"LV_V above overvoltage ceiling?"}
    H -->|"yes"| Z
    H -->|"no"| I{"LV_I above current ceiling?"}
    I -->|"yes"| J["Clamp duty to current limit and set limp flag"]
    I -->|"no"| K["PI update with anti-windup"]
    J --> L["Write dual-inverted enables"]
    K --> L
    E --> L
    G --> K
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant REG as "SWC-EN-DCDC-REG"
    participant LIM as "SWC-EN-DCDC-LIM"
    participant GATE as "Hardware Gate Driver"
    participant DEM as "Dem"
    RTE->>REG: "Read lv_bus_v dcdc_i hv_dc_v and lv_target"
    REG->>LIM: "Request enable permission"
    LIM-->>REG: "Envelope OK or inhibit reason"
    alt "Envelope OK"
        REG->>REG: "Ramp duty and run PI control"
        REG->>GATE: "Set enable_a and inverted enable_b and PWM duty"
        GATE-->>RTE: "Report lv_bus_v convergence"
    else "Inhibit or soft-start timeout"
        REG->>GATE: "Clear enable_a and set enable_b to safe inverse"
        REG->>DEM: "Dem_SetEventStatus FAILED for soft-start or inhibit"
    end
```

#### 6.1.4 State machine / timing view (SWE.3)

```mermaid
stateDiagram-v2
    state "RAMP_INIT" as RI
    state "RAMP_ACTIVE" as RA
    state "REGULATE" as RG
    state "CURRENT_LIMIT" as CL
    state "GATE_OFF" as GO
    [*] --> RI
    RI --> RA : "Envelope granted and HV within window"
    RA --> RG : "LV target reached within debounce window"
    RA --> GO : "Ramp timeout or inrush trip"
    RG --> CL : "LV current above calibrated ceiling"
    CL --> RG : "Current below ceiling with hysteresis"
    RG --> GO : "Overvoltage or inhibit or monitor mismatch"
    CL --> GO : "Sustained short circuit"
    GO --> RI : "Fault cleared and restart command"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_bus_v`, `dcdc_i`, `hv_dc_v`, `lv_target_v`, `i_ceiling_a`, `inhibit_mask`, `shed_level`; ADC raw values with hardware plausibility flags.
- **Outputs:** `pwm_duty`, `enable_a`, `enable_b`, `dcdc_mode`, `lv_critical_ok`, `limp_flag`, Dem events.
- **Scheduling:** 1 ms *(illustrative)* cyclic runnable, WCET <= 400 us *(illustrative)*; ADC sampling synchronized to PWM valley; inhibit evaluation precedes PI update in the same cycle.
- **Calibration (`MOD-EN-DCDC-REG`):** soft-start step/ramp duration 50–200 ms *(illustrative)*, LV target 13.5–14.5 V *(illustrative)*, PI gains, inrush ceiling, overvoltage ceiling, debounce window, current-limit hysteresis — all CRC-protected per `REQ-EN-DCDC-CFG-002`.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-01` (LV undervoltage/collapse), `DTC-EN-DCDC-02` (LV overvoltage/load dump), `DTC-EN-DCDC-05` (secondary overcurrent/short circuit), `DTC-EN-DCDC-07` (soft-start timeout), `DTC-EN-DCDC-10` (gate driver desat/stuck). UDS `0x19` freeze frame + `0x31` RID soft-start self-test *(illustrative)*.
