# ECU-EN-48VDC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The software is partitioned into four AUTOSAR Classic SWCs on the G1 safety MCU. `SWC-EN-48VDC-CONV` owns the deterministic bidirectional buck-boost loop. `SWC-EN-48VDC-NET` owns 48 V / 12 V bus supervision, state-of-power and power-envelope arbitration. `SWC-EN-48VDC-SAFE` owns independent protection, E2E and minimum-risk power partition with authority to inhibit PWM. `SWC-EN-48VDC-DIA` owns Dem/Dcm, authenticated config, SecOC/HSM boundary and OTA staging.

**Diagram 5 — End-to-end buck supply with 48 V actuator peak and fault injection** (traces `UC-48V-001`, `UC-48V-004`, `UC-48V-005`, `REQ-48V-SEC-001`):

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant IBS as "ECU-EN-IBS"
    participant ACT as "ECU-CH-ARS And ECU-CH-ASUS"
    participant NET as "SWC-EN-48VDC-NET"
    participant CONV as "SWC-EN-48VDC-CONV"
    participant SAFE as "SWC-EN-48VDC-SAFE"
    participant DIA as "SWC-EN-48VDC-DIA"
    PWR->>NET: "power_mode shed_level E2E and SecOC"
    IBS->>NET: "lv_soc lv_v charge_acceptance E2E"
    NET->>CONV: "min_envelope current reference and direction buck"
    ACT->>NET: "p48_request_w over 5 ms chassis cycle sourced"
    NET->>ACT: "p48_envelope_w clamped to bus margin"
    SAFE->>CONV: "dual inverted enable consistency check"
    CONV->>CONV: "Buck loop at 250 us illustrative"
    Note over SAFE,CONV: "Fault injection: 12 V overvoltage or comparator overcurrent trip"
    SAFE->>CONV: "Independent PWM inhibit"
    SAFE->>DIA: "Report DTC with freeze frame"
    DIA->>PWR: "Critical rail retained and derate request"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-48V-FUN-001`, `REQ-48V-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Bus Sense" as STBY
    state "BUCK_48_TO_12 Active" as BUCK
    state "BOOST_12_TO_48 Bootstrap" as BOOST
    state "REGEN_TRANSFER Surplus To 12 V" as REGEN
    state "LIMITED Thermal Or Shed Derate" as LIM
    state "FAULT_SAFE PWM Inhibit" as SAFE
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on 48 V or 12 V bus event"
    STBY --> BUCK : "48 V valid and 12 V below setpoint and acceptance OK"
    STBY --> BOOST : "48 V undervoltage confirmed and 12 V reserve OK"
    BUCK --> REGEN : "48 V surplus and IBS acceptance valid"
    REGEN --> BUCK : "12 V below setpoint"
    BUCK --> LIM : "Thermal ceiling or 48 V actuator peak reduced"
    BOOST --> LIM : "12 V approaching critical reserve"
    LIM --> BUCK : "Ceiling recovered and E2E valid"
    LIM --> BOOST : "48 V restart needed and 12 V reserve OK"
    BUCK --> STBY : "12 V at setpoint and current at zero"
    BOOST --> STBY : "48 V above restart threshold"
    STBY --> SAFE : "E2E loss or config CRC mismatch"
    BUCK --> SAFE : "Overcurrent or 12 V overvoltage or enable mismatch"
    BOOST --> SAFE : "12 V critical reserve breach"
    REGEN --> SAFE : "48 V overvoltage or overtemperature cut off"
    LIM --> SAFE : "Precursor latch"
    SAFE --> DIAG : "UDS 0x29 or 0x27 fallback unlocked and 48 V isolated"
    DIAG --> STBY : "Fault cleared and service reset"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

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

### 5.3 SWC-2: `SWC-EN-48VDC-NET` — 48 V / 12 V Power-Net Supervisor

**Responsibility:** Supervises both bus voltage/current/state-of-power, computes 48 V state-of-power and 12 V reserve, arbitrates source priority between `ECU-EN-DCDC` (HV-to-12 V), `ECU-EN-48VDC` (48 V <-> 12 V) and `ECU-EN-IBS`, publishes the bounded 48 V power envelope to `ECU-CH-ASUS` / `ECU-CH-ARS` / `ECU-PT-ISG`, and issues selective shedding requests to `ECU-EN-EFUSE`. Implements `REQ-48V-FUN-001..003`, `REQ-48V-PER-003`, `REQ-48V-IF-002`, `REQ-48V-SAF-005`.

**Diagram 10 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph INPUTS["G2 G3 And G4 Inputs"]
        PWR["ECU-EN-PWR Power Mode"]
        IBS["ECU-EN-IBS 12 V SOC"]
        DCDC["ECU-EN-DCDC HV To 12 V State"]
        EFUSE["ECU-EN-EFUSE Channel Status"]
        CHAS["ECU-CH-ASUS And ECU-CH-ARS And ECU-PT-ISG"]
        TSUP["ECU-EN-TSUP Thermal Ceiling"]
    end
    subgraph SWC["SWC-EN-48VDC-NET"]
        EST["48 V State Of Power Estimator"]
        RES["12 V Critical Reserve Guard"]
        SRC["Source Priority Arbiter"]
        ENV["48 V Power Envelope Publisher"]
        SHED["Selective Shedding Arbitrator"]
        MON["Bus Trend And SOTIF Trigger Monitor"]
    end
    PWR -->|"power_mode shed_level E2E"| SRC
    IBS -->|"lv_soc lv_v E2E"| RES
    DCDC -->|"hv12_available_w E2E"| SRC
    EFUSE -->|"efuse_critical_ok channel_i E2E"| SHED
    TSUP -->|"derate_ceiling E2E"| ENV
    CHAS -->|"p48_request_w"| ENV
    EST --> SRC
    RES --> SRC
    SRC -->|"current_limit direction"| CONV["SWC-EN-48VDC-CONV"]
    SRC --> ENV
    ENV -->|"p48_envelope_w E2E"| CHAS
    SRC --> SHED
    SHED -->|"shed_request E2E"| EFUSE
    MON -->|"droop_trigger"| SAFE["SWC-EN-48VDC-SAFE"]
```

**Diagram 11 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Read power mode 12 V SOC 48 V state of power and requests"] --> B{"All E2E and SecOC checks valid?"}
    B -->|"no"| F["Fail safe: zero transfer request and critical rail hold"]
    B -->|"yes"| C{"12 V above critical reserve?"}
    C -->|"no"| G["Inhibit boost, shed non critical channels, request HV to 12 V support"]
    C -->|"yes"| D{"48 V actuator request within bus envelope?"}
    D -->|"no"| E["Clamp p48_envelope_w to state of power limit and flag droop risk"]
    D -->|"yes"| H{"48 V surplus available for regenerative transfer?"}
    E --> I["Publish clamped envelope via E2E"]
    H -->|"yes"| J["Set direction regenerative and bound by IBS acceptance"]
    H -->|"no"| K{"12 V below setpoint?"}
    K -->|"yes"| L["Set direction buck and select DCDC or 48 V source by priority"]
    K -->|"no"| M["Set current reference zero and hold standby"]
    G --> F
    F --> DIA["Report E2E or envelope DTC via SWC-EN-48VDC-DIA"]
```

**Diagram 12 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INIT Awaiting E2E" as INIT
    state "NORMAL Source Arbitration" as NORM
    state "BUCK_REQUEST 48 To 12" as BUCK
    state "BOOST_REQUEST 12 To 48" as BOOST
    state "REGEN_ARBITRATION Surplus" as REGEN
    state "SHEDDING Selective Loads" as SHED
    state "SUPERVISOR_SAFE Critical Hold" as SAFE
    [*] --> INIT
    INIT --> NORM : "All E2E and SecOC channels valid"
    NORM --> BUCK : "12 V below setpoint and source priority selects 48 V"
    NORM --> BOOST : "48 V below restart and 12 V reserve OK"
    NORM --> REGEN : "48 V surplus and IBS acceptance valid"
    BUCK --> SHED : "Source deficit or thermal ceiling reduced"
    BOOST --> SHED : "12 V approaching critical reserve"
    REGEN --> NORM : "Surplus absorbed"
    SHED --> NORM : "Loads shed and margins recovered"
    BUCK --> NORM : "12 V at setpoint"
    BOOST --> NORM : "48 V restarted"
    INIT --> SAFE : "E2E loss or config CRC mismatch"
    NORM --> SAFE : "SOTIF droop trigger or persistent plausibility fault"
    BUCK --> SAFE : "Critical reserve breach"
    BOOST --> SAFE : "Critical reserve breach"
    SHED --> SAFE : "Shed command failed or eFuse critical status lost"
    SAFE --> INIT : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `power_mode`, `shed_level`, `derate_ceiling`, `hv12_available_w` | enum / W | E2E CRC + counter | `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-DCDC` |
| Input | `lv_soc`, `lv_v`, `lv_acceptance_a`, `efuse_critical_ok` | % / V / A / bool | E2E CRC + counter | `ECU-EN-IBS`, `ECU-EN-EFUSE` |
| Input | `p48_request_w`, `v48_bus`, `i48_bus` | W / V / A | Bounds check + plausibility | `ECU-CH-ASUS`, `ECU-CH-ARS`, `ECU-PT-ISG`, `SWC-EN-48VDC-CONV` |
| Output | `current_limit`, `direction`, `p48_limit_w` | A / enum / W | Local RTE + range/plausibility guard | `SWC-EN-48VDC-CONV` |
| Output | `p48_envelope_w`, `shed_request`, `droop_trigger` | W / bitmask / bool | E2E CRC + counter + SecOC | 48 V actuator ECUs, `ECU-EN-EFUSE`, `SWC-EN-48VDC-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `StateOfPowerRunnable` | 10 ms *(illustrative)*, priority P2 | <= 200 us *(illustrative)* | Bounded fixed-point estimator, no dynamic allocation |
| `EnvelopePublishRunnable` | 5 ms *(illustrative)*, priority P2 | <= 120 us *(illustrative)* | Matches 5 ms sourced chassis control cycle |
| `ShedArbitrationRunnable` | 20 ms *(illustrative)*, priority P3 | <= 250 us *(illustrative)* | Reads double-buffered eFuse status |

| Calibration item | Value | Status |
|---|---|---|
| `C_V48_RESTART_V` | 36 *(illustrative)* | Align with LV 148 48 V bus profile *(assumption)* |
| `C_V12_CRITICAL_RESERVE_V` | 11.0 *(illustrative)* | Above ISO 16750-2 code A 6 V lower limit with reserve |
| `C_P48_ENVELOPE_HYST_W` | 150 *(illustrative)* | Prevent actuator envelope oscillation |
| `C_SOTIF_DROOP_TRIGGER_MS` | 10 *(illustrative)* | ISO 21448:2022 trigger-condition threshold *(assumption)* |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss on power command | CRC, counter, freshness check | Zero transfer request, critical rail hold | `U3011` Power command E2E loss *(illustrative)*; `0x19` security event |
| 12 V critical reserve breach | Dual ADC + IBS plausibility | Inhibit boost, shed non-critical channels | `U3012` 12 V critical reserve *(illustrative)*; `0x22` DID `0xF1A3` |
| 48 V actuator request exceeds state of power | Min-envelope clamp | Clamp `p48_envelope_w`, notify actuator ECUs | `U3013` 48 V envelope conflict *(illustrative)* |
| SOTIF bus droop without E/E fault | Trend monitor vs `C_SOTIF_DROOP_TRIGGER_MS` | Request minimum-risk actuator derate | `U3014` Power-net droop trigger *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-48VDC-SAFE` — Independent Protection and Minimum-Risk Partition

**Responsibility:** Independent safety monitor with authority to inhibit PWM, assert hardware comparator enable disable, request 48 V contactor/eFuse opening and guarantee `PWR-LV-CRITICAL` rail preservation. Owns dual-inverted safety storage, E2E/SecOC freshness supervision, watchdog supervision and FFI barrier against the non-safety power-net arbitration path. Implements `REQ-48V-PER-001`, `REQ-48V-SAF-001..004`, `REQ-48V-ENV-002`.

**Diagram 13 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Independent Hardware Safety Path"]
        CMP["Comparator Overcurrent And 12 V Overvoltage"]
        ENIN["Dual Inverted Enable Pins"]
        EFH["Critical 12 V eFuse Hardware Hold"]
    end
    subgraph SWC["SWC-EN-48VDC-SAFE"]
        DUAL["Dual Inverted Safety Storage"]
        E2E["E2E And SecOC Freshness Guard"]
        WDG["WdgM And Task Supervision"]
        FTTI["FTTI Timer And Trip Arbiter"]
        ISO["Voltage Class Boundary Detector"]
    end
    CONV["SWC-EN-48VDC-CONV"] -->|"enable request and status"| DUAL
    NET["SWC-EN-48VDC-NET"] -->|"power mode and shed state"| E2E
    CMP -->|"hardware trip flag"| FTTI
    E2E -->|"timeout or replay"| FTTI
    WDG -->|"deadline miss"| FTTI
    ISO -->|"48 V above 60 V DC boundary"| FTTI
    FTTI -->|"consistency verified"| ENIN
    FTTI -->|"trip"| EFH
    FTTI -->|"mismatch or timeout"| DUAL
    DUAL -->|"invalidate PWM"| CONV
```

**Diagram 14 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Enter 250 us protection runnable illustrative"] --> B{"Comparator trip or WdgM deadline miss?"}
    B -->|"yes"| F["Fail safe: dual inverted inhibit and critical eFuse hold"]
    B -->|"no"| C{"E2E CRC counter and SecOC freshness valid?"}
    C -->|"no"| F
    C -->|"yes"| D{"enable_a equals NOT enable_b?"}
    D -->|"no"| F
    D -->|"yes"| E{"48 V bus below voltage class B boundary or class B controls active?"}
    E -->|"no"| G["Assert class B boundary report and inhibit until verified"]
    E -->|"yes"| H{"FTTI deadline still inside budget?"}
    H -->|"no"| F
    H -->|"yes"| I["Release safety enable to CONV"]
    F --> DIA["Latch DTC with freeze frame via DIA and request 48 V eFuse open"]
    G --> DIA
```

**Diagram 15 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INIT Hardware Self Test" as INIT
    state "ARMED Dual Inverted Enable" as ARMED
    state "MONITORING Active Protection" as MON
    state "CLASS_B_BOUNDARY Above 60 V DC" as CB
    state "TRIP_SAFE PWM Inhibit" as TRIP
    state "SERVICE_LOCKOUT Awaiting Reset" as LOCK
    [*] --> INIT
    INIT --> MON : "Comparator and dual enable self test passed"
    INIT --> TRIP : "Self test failed"
    MON --> ARMED : "All gates valid and enable pair consistent"
    ARMED --> MON : "Safety enable released"
    MON --> CB : "48 V transient above 60 V DC boundary"
    CB --> MON : "Bus returned and class B controls confirmed"
    MON --> TRIP : "Comparator trip or E2E loss or WdgM miss or FTTI breach"
    ARMED --> TRIP : "Enable mismatch"
    CB --> TRIP : "Class B controls unavailable"
    TRIP --> LOCK : "DTC latched and 48 V eFuse open requested"
    LOCK --> INIT : "UDS 0x29 or 0x27 service reset and hardware verified"
```

**MISRA C:2025 / CERT C-oriented safety guard snippet (`MOD-48V-CODE-001`, SWE.4, illustrative skeleton):**

```c
/* SWE.4: MOD-48V-CODE-001 dual-inverted PWM enable guard (illustrative skeleton) */
#include <stdint.h>
#include <stdbool.h>

#define EN48_SAFE_PATTERN_A (0xA5U)
#define EN48_SAFE_PATTERN_B (0x5AU)

typedef struct {
    uint8_t  enable_a;
    uint8_t  enable_b;
    uint16_t e2e_counter;
    bool     trip_latched;
} En48_SafeState;

/* Returns true only when both inverted patterns and fresh E2E agree. */
bool En48_ReleasePwm(En48_SafeState *state, uint16_t e2e_counter, bool comparator_ok)
{
    bool release = false;

    if ((state == NULL) || (!comparator_ok) || state->trip_latched) {
        return false; /* fail-safe branch: never release on unknown state */
    }
    if (e2e_counter == state->e2e_counter) {
        return false; /* stale or replayed frame */
    }
    state->e2e_counter = e2e_counter;

    if ((state->enable_a == EN48_SAFE_PATTERN_A) &&
        (state->enable_b == EN48_SAFE_PATTERN_B)) {
        release = true;
    } else {
        state->trip_latched = true; /* mismatch latches until service reset */
        release = false;
    }
    return release;
}
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `comparator_trip`, `v12_ov_trip`, `enable_a`, `enable_b` | bool / uint8 | Independent hardware path | Analog comparator and `CONV` |
| Input | `e2e_counter`, `secoc_freshness`, `wdg_alive` | uint16 / bool / bool | CRC + counter + MAC freshness | `NET`, `DIA`, WdgM |
| Output | `pwm_inhibit`, `efuse_48v_open_req`, `critical_rail_hold` | bool / bool / bool | Dual-inverted hardware storage | `CONV`, `ECU-EN-EFUSE`, G4 hardware |
| Output | `class_b_boundary_event` | bool | Dem safety event | `DIA`, `ECU-SY-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `ProtectionRunnable` | 250 us *(illustrative)*, priority P1 | <= 60 us *(illustrative)* | Lockstep core, WCET proven by `UTP-48V-SWE4-001` |
| `E2ECheckRunnable` | 10 ms *(illustrative)*, priority P1 | <= 80 us *(illustrative)* | Schedules independently of `NET` arbitration |
| `SelfTestRunnable` | 100 ms *(illustrative)*, priority P3 | <= 200 us *(illustrative)* | Comparator and dual-inverted enable exercise |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_48V_MS` | 20 *(illustrative)* | Pending OEM HARA |
| `C_HW_TRIP_US` | 10 *(illustrative)* | Comparator + gate-driver turn-off, bench-confirmed |
| `C_E2E_TIMEOUT_MS` | 50 *(illustrative)* | Align with `REQ-48V-SAF-002` |
| `C_CLASS_B_BOUNDARY_V` | 60 V DC ([ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1), accessed 2026-12-26) | Sourced threshold; 48 V transient margin *(assumption)* |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual-inverted enable mismatch | Software readback + comparator | Permanent latch-off until service reset | `U4011` Dual enable mismatch *(illustrative)*; `0x31` inhibit self-test |
| E2E / SecOC replay or freshness loss | CRC + counter + MAC freshness | PWM inhibit and critical rail hold | `U4012` Safety bus authentication fault *(illustrative)* |
| WdgM / task deadline miss | WdgM alive counter + timing hook | Hardware comparator inhibit | `U4013` Safety task timeout *(illustrative)* |
| 48 V transient above 60 V DC | Independent voltage comparator | Class-B boundary event, inhibit until verified | `U4014` Voltage class boundary *(illustrative)*; `0x19` |

### 5.5 SWC-4: `SWC-EN-48VDC-DIA` — Diagnostics, Variant Coding and SecOC Supervisor

**Responsibility:** Implements Dem/Dcm event storage and freeze frames, authenticated variant/configuration management, SecOC/HSM key-handling boundary, UDS `0x27` vs `0x29` privilege policy and UN R156 01-series A/B OTA staging with RXSWIN reporting. Implements `REQ-48V-SEC-001..003`, `REQ-48V-DIA-001..003`, `REQ-48V-CFG-001..003`, `REQ-48V-IF-003`.

**Diagram 16 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["G3 And HSM Boundary"]
        DCM["ECU-SY-DCM And ECU-NW-DIAG"]
        HSM["ECU-SY-HSM Key Store"]
        UCM["ECU-SY-UCM OTA Campaign"]
    end
    subgraph SWC["SWC-EN-48VDC-DIA"]
        SESS["UDS Session And 0x27 0x29 Policy"]
        DID["DID And Routine Dispatcher"]
        DEMG["Dem Event And Freeze Frame"]
        CFG["Authenticated Config And RXSWIN"]
        OTA["A B Slot Staging And Rollback"]
        SEC["SecOC And Key Handle Adapter"]
    end
    DCM -->|"DoIP or CAN FD UDS"| SESS
    HSM -.->|"key handles only no private keys"| SEC
    SESS --> DID
    SESS --> OTA
    DID -->|"0x19 0x22 0x2E 0x31"| DEMG
    CFG -->|"CRC and monotonic version"| SAFE["SWC-EN-48VDC-SAFE"]
    OTA -->|"boot signature and A B switch"| SAFE
    SEC -->|"freshness values"| NET["SWC-EN-48VDC-NET"]
    DEMG -->|"events and freeze frames"| DCM
    OTA -->|"RXSWIN"| UCM
```

**Diagram 17 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive diagnostic or OTA request"] --> B{"Transport authenticated per policy?"}
    B -->|"DoIP path: 0x29 APCE ACR valid?"| C{"HSM certificate and revocation valid?"}
    B -->|"CAN FD legacy path: 0x27 HMAC seed key valid?"| C
    B -->|"no"| F["Fail safe: NRC 0x33 and hold converter in current state"]
    C -->|"no"| F
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| G["Inhibit bidirectional conversion and latch U5011"]
    D -->|"yes"| E{"OTA precondition met and boot signature valid?"}
    E -->|"no"| H["Reject OTA staging and roll back previous verified slot"]
    E -->|"yes"| I["Execute DID read or routine with interlock and log event"]
    F --> DEMG["Log security event without key material"]
    G --> DEMG
    H --> DEMG
```

**Diagram 18 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session 0x29 On DoIP" as EXT
    state "PROGRAMMING Session A B Staging" as PROG
    state "CONFIG_LOCKED Invalid Calibration" as LOCK
    state "SECURITY_LOCKOUT 0x27 Counter" as SECL
    state "ROLLBACK Restoring Previous Slot" as ROLL
    [*] --> DEF
    DEF --> EXT : "0x10 extended and 0x29 APCE ACR success"
    DEF --> SECL : "0x27 consecutive invalid key attempts"
    EXT --> DEF : "S3Server timeout or session return"
    EXT --> PROG : "OTA precondition met and 0x29 session key active"
    PROG --> DEF : "A B switch verified and RXSWIN reported"
    PROG --> ROLL : "Boot signature failure or interrupted update"
    ROLL --> DEF : "Previous verified slot restored and converter inhibited until reset"
    EXT --> LOCK : "Config CRC or monotonic version invalid"
    LOCK --> DEF : "Authenticated config rewrite and service reset"
    SECL --> DEF : "NvM lockout counter expired"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `uds_request`, `transport_id` | ISO-TP / DoIP PDU / enum | TLS (DoIP) + `0x29` or `0x27` privilege gate | `ECU-SY-DCM`, `ECU-NW-DIAG` |
| Input | `hsm_key_handle`, `cert_status`, `boot_slot_status` | handle / enum / enum | No private keys in application RAM | `ECU-SY-HSM`, `ECU-SY-BOOT` |
| Output | `dem_event`, `freeze_frame`, `security_event` | uint32 / struct / uint16 | CRC, no secret payload | `Dem`, `ECU-SY-DCM` |
| Output | `config_valid`, `ota_inhibit`, `rxswin` | bool / bool / string | Authenticated CRC + monotonic version | `SAFE`, `ECU-SY-UCM` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `DcmDispatchRunnable` | Event-driven on UDS request, priority P3 | <= 5 ms *(illustrative)* | Outside G1 250 us protection partition |
| `ConfigVerifyRunnable` | On boot and config write, priority P2 | <= 10 ms *(illustrative)* | HSM calls asynchronous, non-blocking |
| `DemReportRunnable` | Event-driven, priority P3 | <= 2 ms *(illustrative)* | Bounded freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_P2SERVER_MAX_MS` | 50 *(illustrative default)* | [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) sourced secondary UDS timing, verify against licensed ISO 14229-2 |
| `C_UDS_S3SERVER_MS` | 5000 *(illustrative default)* | Same secondary source |
| `C_0x27_LOCKOUT_ATTEMPTS` | 3 *(illustrative)* | HMAC-SHA256 per-device seed/key fallback only |
| `C_OTA_MIN_V12_V` | 12.4 *(illustrative)* | UN R156 01 series sufficient-power precondition |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Invalid or downgraded config | CRC + monotonic version | Inhibit bidirectional conversion | `U5011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite |
| `0x27` brute-force attempt | NvM lockout counter | Lock security level, log event | `U5012` SecurityAccess lockout *(illustrative)*; `0x27` NRC `0x36` |
| `0x29` APCE/ACR certificate revocation failure | HSM cert chain + revocation status | Deny DoIP privilege elevation and programming | `U5013` Authentication rejected *(illustrative)*; no session key derived |
| OTA boot signature failure | HSM signature + boot counter | Rollback previous verified slot, hold converter disabled | `U2101` Boot verification failed *(illustrative)*; RXSWIN unchanged |
| Routine requested while converter live | Current-zero + 48 V contactor precondition | NRC `0x22` conditionsNotCorrect | No DTC; diagnostic log entry |

---
