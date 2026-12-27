# SWC-EN-OBC-PFC

**Parent ECU:** `ECU-EN-OBC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

### 5.3 SWC-2: `SWC-EN-OBC-PFC` — PFC & AC/DC Power Conversion Control

**Responsibility:** Deterministic 1 ms *(illustrative)* execution of totem-pole PFC shaping, AC phase-current regulation, DC-link voltage control, `AC_BPT` reverse-current control and slew-rate-limited current referencing from `min(CP_limit, EVSE_digital_limit, BMS_limit, thermal_ceiling)`. Implements `REQ-OBC-FUN-001`, `REQ-OBC-FUN-003`, `REQ-OBC-PER-002`, `REQ-OBC-IF-002`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph ADCHW["MCAL And Hardware"]
        ADC["Phase Current And Voltage ADC"]
        GDRV["Isolated SiC Gate Driver"]
        CMP["Hardware Comparator Trip"]
    end
    subgraph SWC["SWC-EN-OBC-PFC"]
        MEAS["Phase Measurement And RMS"]
        PLL["Grid Sync And Phase Lock"]
        LIM["Current Ceiling Arbiter"]
        CTRL["PFC And AC DC Regulator"]
        RAMP["Slew Rate And PWM Modulator"]
        BPT["AC_BPT Reverse Controller"]
    end
    ADC --> MEAS
    MEAS --> PLL
    MEAS --> CTRL
    LIM --> RAMP
    LIM --> BPT
    PLL --> CTRL
    CTRL --> RAMP
    BPT --> RAMP
    RAMP -->|"PWM duty and phase"| GDRV
    CMP -->|"hardware overcurrent inhibit"| GDRV
    SAFE["SWC-EN-OBC-SAFE"] -->|"gate_enable and derate_ceiling"| LIM
    EVCC["SWC-EN-OBC-EVCC"] -->|"evse_current_limit_a"| LIM
    CCM["ECU-EN-CCM via RTE"] -->|"cp_limit_a"| LIM
```

**Diagram 12 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Task Start Illustrative"] --> B{"Gate enable from SWC-EN-OBC-SAFE valid?"}
    B -->|"no"| Z["Zero PWM duty and disable gate drivers"]
    B -->|"yes"| C{"E2E and ADC plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute I_ref equals min CP EVSE BMS thermal"]
    D --> E{"AC_BPT dispatch active?"}
    E -->|"yes"| F["Execute reverse-current control and anti-islanding guard"]
    E -->|"no"| G["Execute PFC shaping and DC link voltage loop"]
    F --> H{"Phase current and DC link within limits?"}
    G --> H
    H -->|"no"| Y["Ramp to zero and request SAFE trip"]
    H -->|"yes"| I{"Slew-rate limiter converged?"}
    I -->|"no"| J["Apply bounded slew step to PWM"]
    I -->|"yes"| K["Release PWM duty and phase commands"]
    Y --> Z
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant ADC as "MCAL ADC"
    participant MEAS as "Measurement And PLL"
    participant LIM as "Ceiling Arbiter"
    participant CTRL as "PFC Regulator"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant GDRV as "SiC Gate Driver"
    ADC->>MEAS: "Phase currents and AC DC voltages"
    MEAS->>LIM: "ac_rms_i hv_dc_v pll_lock"
    SAFE->>LIM: "gate_enable and derate_ceiling"
    LIM->>CTRL: "i_ref_clamped and mode AC or AC_BPT"
    CTRL->>CTRL: "Current loop and PFC duty computation"
    CTRL->>GDRV: "PWM duty and phase via MCAL"
    alt "Comparator overcurrent or thermal trip"
        SAFE->>GDRV: "Hardware independent inhibit"
        SAFE->>LIM: "gate_enable false"
        GDRV->>CTRL: "Trip acknowledge and feedback"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "PRECHARGE DC Link Ramp" as PRE
    state "PFC_REGULATING Forward" as FWD
    state "BPT_REGULATING Reverse" as REV
    state "SLEW_LIMITED Derate" as SLEW
    state "TRIPPED Comparator Or SAFE" as TRIP
    [*] --> INH
    INH --> PRE : "gate_enable true and grid sync locked"
    PRE --> FWD : "DC link within window and current zero"
    FWD --> REV : "AC_BPT dispatch and SAFE interlock valid"
    REV --> FWD : "Dispatch ended and current zero"
    FWD --> SLEW : "CP or thermal ceiling reduced"
    REV --> SLEW : "Ceiling reduced or grid guard active"
    SLEW --> FWD : "Ceiling recovered and ramp complete"
    SLEW --> REV : "Signed dispatch valid and ramp complete"
    FWD --> INH : "Session complete and PWM zero"
    PRE --> TRIP : "Overcurrent or DC link fault"
    FWD --> TRIP : "Comparator or SAFE or E2E loss"
    REV --> TRIP : "Anti-islanding or reverse-power fault"
    SLEW --> TRIP : "Thermal cut-off or plausibility fault"
    TRIP --> INH : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `i_a`, `i_b`, `i_c`, `v_ac`, `hv_dc_v`, `ac_rms_i`, `obc_temp` | A / V / degC, 12-bit ADC counts scaled | ADC plausibility + range check | MCAL ADC / `SWC-EN-OBC-SAFE` |
| Input | `cp_limit_a`, `evse_current_limit_a`, `bms_charge_limit_a`, `derate_ceiling_a`, `gate_enable` | A / bool | E2E + dual-inverted enable check | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-EVCC`, `ECU-EN-CCM` |
| Output | `pwm_duty`, `pwm_phase`, `bpt_mode`, `ac_rms_i`, `hv_dc_v` | per-mille / deg / enum / A / V | Bounded slew, comparator backup | Gate driver / CAN FD E2E (`REQ-OBC-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `PfcControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)*, aligned with `REQ-OBC-PER-002` | Dedicated safety core, no Ethernet wait |
| `RmsAndPllRunnable` | 1 ms *(illustrative)* | <= 150 us *(illustrative)* | Fixed-point arithmetic, bounded loops |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)* plus immediate on gate change | <= 100 us *(illustrative)* | Double-buffered inputs |

| Calibration item | Value | Status |
|---|---|---|
| `C_PFC_TASK_MS` / `C_PFC_WCET_US` | 1 ms / <= 400 us *(illustrative)* | `REQ-EN-PER-002` |
| `C_PFC_CURRENT_SLEW_A_PER_MS` | *(illustrative, to be set from EVSE response sequence)* | IEC 61851-1 Table A.6 response timing ([IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf), accessed 2026-12-26) |
| `C_PFC_DERATE_START_COOLANT_C` | 65 degC *(illustrative)* | D6 baseline |
| `C_PFC_PF_TARGET` | > 0.98 at rated load *(assumption)* | Typical PFC engineering target, not standard-mandated |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Phase-current sensor offset or saturation | Redundant phase sum / neutral plausibility *(illustrative)* | Ramp to zero, request `SAFE` inhibit | `U2011` AC current plausibility *(illustrative)*; `0x22` DID `0xF1A2` `ac_rms_i` *(illustrative)* |
| DC-link overvoltage | ADC + independent comparator | Hardware inhibit + software inhibit | `U2012` HV DC link overvoltage *(illustrative)*; freeze frame |
| Hardware comparator overcurrent | Comparator trip pin | Latch-off until service reset | `U2013` Gate drive overcurrent *(illustrative)*; `0x31` gate-driver test *(illustrative)* |
| Grid phase-lock loss or `AC_BPT` islanding | PLL / grid guard | Inhibit reverse power, leave forward charge gated by `SAFE` | `U2014` Grid sync lost *(illustrative)* |
