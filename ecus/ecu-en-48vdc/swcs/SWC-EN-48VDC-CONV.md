# SWC-EN-48VDC-CONV

**Parent ECU:** `ECU-EN-48VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

### 5.2 SWC-1: `SWC-EN-48VDC-CONV` — Bidirectional Buck-Boost Conversion Control

**Responsibility:** Deterministic 250 us *(illustrative)* execution of synchronous buck (48 V -> 12 V), boost (12 V -> 48 V) and regenerative surplus transfer from a single bounded current reference `min(thermal_ceiling, 12 V_acceptance, converter_limit, shed_level)`. Owns phase synchronisation, current ramp slew limiting, dual-inverted PWM release handshake and comparator-trip supervision. Implements `REQ-48V-FUN-001..003`, `REQ-48V-PER-002`, `REQ-48V-IF-002`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph ADCHW["MCAL And Hardware"]
        SHUNT["48 V And 12 V Shunts And Bus ADC"]
        MOS["Low Voltage MOS Buck Boost Stage"]
        CMP["Comparator Overcurrent And 12 V Overvoltage Trip"]
    end
    subgraph SWC["SWC-EN-48VDC-CONV"]
        MEAS["Bus Measurement And Plausibility"]
        ARB["Single Current Ceiling Arbiter"]
        DIR["Direction And Mode Selector"]
        REG["Current And Voltage Regulator"]
        RAMP["Slew Rate And PWM Modulator"]
        TRIP["Trip Latch And Restart Guard"]
    end
    NET["SWC-EN-48VDC-NET"] -->|"p48_limit_w shed_level thermal_ceiling"| ARB
    SAFE["SWC-EN-48VDC-SAFE"] -->|"enable_a enable_b invalidate"| RAMP
    SHUNT --> MEAS
    MEAS --> ARB
    ARB --> DIR
    DIR --> REG
    REG --> RAMP
    RAMP -->|"dual inverted PWM"| MOS
    CMP -->|"hardware trip status"| TRIP
    TRIP -->|"inhibit request"| SAFE
    MOS -->|"48 V and 12 V bus power"| BUSES["48 V Terminal 40 And 12 V Terminal 30"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive current ceiling and bus measurements"] --> B{"Dual channel bus plausibility valid?"}
    B -->|"no"| F["Fail safe: inhibit PWM and request critical rail hold"]
    B -->|"yes"| C{"Comparator trip latched?"}
    C -->|"yes"| F
    C -->|"no"| D{"Direction selected by NET supervisor?"}
    D -->|"buck 48 V to 12 V"| E{"12 V below setpoint and 48 V in window?"}
    D -->|"boost 12 V to 48 V"| G{"48 V restart needed and 12 V reserve OK?"}
    E -->|"no"| H["Set current reference zero and return standby"]
    E -->|"yes"| I["Apply slew limited buck current loop"]
    G -->|"no"| H
    G -->|"yes"| J["Apply slew limited boost current loop"]
    I --> K{"Dual inverted enable match before PWM release?"}
    J --> K
    K -->|"no"| F
    K -->|"yes"| L["Release PWM and run continuous trip supervision"]
    F --> DIA["Latch DTC with freeze frame via SWC-EN-48VDC-DIA"]
```

**Diagram 9 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Awaiting Ceiling" as IDLE
    state "BUCK_REGULATING 48 To 12" as BUCK
    state "BOOST_BOOTSTRAP 12 To 48" as BOOST
    state "REGEN_SURPLUS 48 To 12" as REGEN
    state "RAMP_LIMITED Slew Control" as RAMP
    state "TRIP_LATCHED PWM Inhibit" as TRIP
    [*] --> IDLE
    IDLE --> BUCK : "Valid ceiling and buck direction and buses in window"
    IDLE --> BOOST : "Valid ceiling and bootstrap request and reserve OK"
    BUCK --> REGEN : "48 V surplus detected"
    REGEN --> BUCK : "12 V below setpoint"
    BUCK --> RAMP : "Ceiling reduced or thermal derate"
    BOOST --> RAMP : "12 V reserve threshold approaching"
    RAMP --> BUCK : "Ceiling recovered in buck direction"
    RAMP --> BOOST : "Ceiling recovered in bootstrap direction"
    BUCK --> IDLE : "Current reference zero"
    BOOST --> IDLE : "48 V restarted"
    REGEN --> IDLE : "Surplus absorbed"
    IDLE --> TRIP : "Plausibility or E2E or config fault"
    BUCK --> TRIP : "Comparator overcurrent or 12 V overvoltage or enable mismatch"
    BOOST --> TRIP : "12 V critical reserve breach"
    REGEN --> TRIP : "48 V overvoltage or overtemperature"
    RAMP --> TRIP : "Precursor latch"
    TRIP --> IDLE : "Service reset and verified healthy hardware"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `p48_limit_w`, `shed_level`, `derate_ceiling`, `lv_soc`, `lv_acceptance_a` | W / enum / A | E2E CRC + counter (`REQ-48V-SAF-002`) | `SWC-EN-48VDC-NET` |
| Input | `v48_a`, `v48_b`, `v12_a`, `v12_b`, `i_conv`, `t_baseplate` | V / A / degC | Dual-channel plausibility + range guard | MCAL ADC shunts and NTC |
| Input | `enable_a`, `enable_b`, `invalidate` | bool / bool / bool | Dual-inverted safety storage | `SWC-EN-48VDC-SAFE` |
| Output | `pwm_h`, `pwm_l`, `direction` | PWM duty / enum | Hardware comparator trip + dual-inverted guard | Low-voltage MOS gate driver |
| Output | `trip_status`, `conv_fault_code` | bool / uint16 | Dem event port | `SWC-EN-48VDC-SAFE`, `SWC-EN-48VDC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `CurrentLoopRunnable` | 250 us *(illustrative)*, priority P1 | <= 100 us *(illustrative)* | Lockstep safety core, no blocking calls |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)*, priority P2 | <= 150 us *(illustrative)* | Double-buffered ceiling from `NET` |
| `TripLatchRunnable` | Event-driven on comparator IRQ, priority P1 | <= 20 us *(illustrative)* | Direct hardware inhibit path independent of scheduler |

| Calibration item | Value | Status |
|---|---|---|
| `C_F_SWITCH_KHZ` | 100–250 *(illustrative)* | Align with LV 148 / UN R10 conducted emission margin |
| `C_I_SLEW_A_PER_US` | 0.5 *(illustrative)* | Prevent 12 V bus voltage excursion on mode reversal |
| `C_V12_SETPOINT_V` | 13.5–14.8 *(illustrative)* | Inside ISO 16750-2 code A 6–16 V window |
| `C_V12_OV_TRIP_V` | Above 18 V long-term overvoltage test *(assumption pending OEM clamp)* | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Comparator overcurrent trip | Hardware comparator IRQ + latch | PWM inhibit, latch-off until service reset | `U2011` Converter overcurrent *(illustrative)*; `0x19`, `0x31` gate-driver self-test |
| 12 V overvoltage | Independent 12 V comparator + dual ADC | Buck disable, 48 V derate request, critical eFuse holds | `U2012` 12 V bus overvoltage *(illustrative)*; `0x19` freeze frame |
| 48 V / 12 V shunt plausibility mismatch | Cross-check shunts against bus voltage derivative | Inhibit bidirectional transfer, preserve critical rail | `U2013` Bus measurement plausibility *(illustrative)*; `0x22` DID `0xF1A2` |
| Overtemperature cut-off | Baseplate NTC + comparator | Derate then latch-off | `U2014` Power stage overtemperature *(illustrative)* |
