# ECU-EN-HEAT Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The `ECU-EN-HEAT` software is partitioned into three AUTOSAR CP SWCs on `ZCU-FR`. `SWC-EN-HEAT-MODE` resolves thermal mode and EXV/compressor speed setpoints from `ECU-EN-TSUP`, `ECU-BD-CLIM-Z` and local sensors with a G3-loss fallback. `SWC-EN-HEAT-COMP` owns the **compressor inverter** motor-control loop and gate-driver commands on `ZCU-FR`. `SWC-EN-HEAT-SAFE` owns pressure, temperature, leakage, HV isolation, E2E/SecOC, comparator consistency, Dem/UDS and OTA staging.

**Diagram 5 — End-to-end heat-pump start and discharge overpressure trip** (traces `UC-HEAT-001`, `UC-HEAT-005`, `REQ-EN-SAF-001`):

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CLIM as "ECU-BD-CLIM-Z"
    participant COOLP as "ECU-EN-COOLP"
    participant MD as "SWC-EN-HEAT-MODE"
    participant CP as "SWC-EN-HEAT-COMP"
    participant SF as "SWC-EN-HEAT-SAFE"
    participant INV as "Compressor Inverter"
    participant DIA as "Dem"
    TSUP->>MD: "thermal_mode and derate_ceiling SOME IP"
    CLIM->>MD: "cabin_heat_request"
    COOLP->>SF: "coolant_flow E2E"
    MD->>MD: "Resolve mode and EXV and speed targets"
    MD->>CP: "comp_speed_setpoint and exv_opening"
    SF->>CP: "Dual inverted gate enable and isolation valid"
    CP->>INV: "3 phase PWM gate commands at 1 ms illustrative"
    Note over INV,SF: "Fault injection: discharge pressure above cut off"
    INV->>SF: "Pressure sensor and comparator trip"
    SF->>INV: "Independent comparator inverter gate off"
    SF->>MD: "EXV safe position request"
    SF->>DIA: "Latch overpressure DTC with freeze frame"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-HEAT-FUN-001`, `REQ-HEAT-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Pressure Equalised" as STBY
    state "COOLING Chiller Or AC" as COOL
    state "HEATING Heat Pump" as HEAT
    state "PRECONDITION Battery Priority" as PRE
    state "LOCAL_FALLBACK G3 Lost" as FALL
    state "DERATE Thermal Or Capacity" as DER
    state "FAULT_SAFE Gate Off" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on thermal demand"
    STBY --> HEAT : "Cabin heat mode and pressure nominal"
    STBY --> COOL : "Cooling or chiller mode and pressure nominal"
    HEAT --> PRE : "Battery fast charge priority override"
    COOL --> PRE : "Battery fast charge cooling priority"
    PRE --> HEAT : "Battery demand satisfied and cabin heat active"
    PRE --> COOL : "Battery demand satisfied and cooling active"
    HEAT --> DER : "Discharge pressure or inverter temp derate"
    COOL --> DER : "Inverter or coolant ceiling derate"
    DER --> HEAT : "Ceiling recovered"
    DER --> COOL : "Ceiling recovered"
    HEAT --> FALL : "G3 TSUP supervision lost"
    COOL --> FALL : "G3 TSUP supervision lost"
    FALL --> STBY : "G3 restored and mode resynchronised"
    STBY --> FLT : "Refrigerant leak or isolation fault"
    HEAT --> FLT : "Overpressure or overcurrent or coolant loss"
    COOL --> FLT : "Overpressure or overcurrent or coolant loss"
    PRE --> FLT : "Runaway precursor escalation"
    DER --> FLT : "Overtemperature cut off"
    FLT --> DIAG : "Compressor stopped and UDS 0x29 unlocked"
    DIAG --> STBY : "Fault cleared and service reset"
    FLT --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-HEAT-MODE` — Heat-Pump Mode, EXV and Priority Fallback

**Responsibility:** Resolves thermal mode (cabin heating/cooling, dehumidify, battery chiller, waste-heat recovery) from `ECU-EN-TSUP` ceilings, `ECU-BD-CLIM-Z` demand and local sensors, issues bounded `comp_speed_setpoint` and EXV opening targets, and enters local safe cooling when G3 supervision is lost. Implements `REQ-HEAT-FUN-001..003`, `REQ-HEAT-PER-003`, `REQ-HEAT-IF-002`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["Supervisory And Local Inputs"]
        TSUP["ECU-EN-TSUP Mode And Ceiling"]
        CLIM["ECU-BD-CLIM-Z Cabin Demand"]
        SENS["Pressure Evap Temp Superheat"]
        BTH["ECU-EN-BTHERM Cell Temp"]
    end
    subgraph SWC["SWC-EN-HEAT-MODE"]
        E2E["E2E Freshness Check"]
        PRIO["Priority And Conflict Resolver"]
        MODSEL["Heat Pump Mode Selector"]
        EXV["EXV And Superheat Scheduler"]
        FALL["Local Safe Cooling Fallback"]
    end
    TSUP --> E2E
    CLIM --> E2E
    BTH --> E2E
    SENS --> EXV
    E2E --> PRIO
    PRIO --> MODSEL
    MODSEL --> EXV
    E2E --> FALL
    FALL --> MODSEL
    EXV --> OUT["RTE Port To SWC-EN-HEAT-COMP And EXV Drivers"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive mode ceiling and cabin battery demands"] --> B{"E2E and SOME IP supervision fresh?"}
    B -->|"no"| F["LOCAL_FALLBACK Bounded safe cooling mode and speed cap"]
    B -->|"yes"| C{"Battery fast charge or runaway precursor active?"}
    C -->|"yes"| D["Select battery chiller or max cooling priority"]
    C -->|"no"| E{"Cabin heat demand with ambient heat pump feasible?"}
    E -->|"yes"| G["Select heat pump heating mode"]
    E -->|"no"| H["Select cabin cooling or standby"]
    D --> I["Compute EXV opening and compressor speed setpoint"]
    G --> I
    F --> I
    H --> I
    I --> J{"Setpoint within superheat and pressure window?"}
    J -->|"no"| Z["FAIL_SAFE Clamp to bounded minimum and request SAFE check"]
    J -->|"yes"| K["Publish comp_speed_setpoint and exv_targets"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CLIM as "ECU-BD-CLIM-Z"
    participant E2E as "Mode E2E Check"
    participant PRIO as "Priority Resolver"
    participant EXV as "EXV And Speed Scheduler"
    participant COMP as "SWC-EN-HEAT-COMP"
    participant SF as "SWC-EN-HEAT-SAFE"
    TSUP->>E2E: "thermal_mode and derate_ceiling"
    CLIM->>E2E: "cabin_heat_request"
    E2E->>PRIO: "Validated demands"
    PRIO->>EXV: "Selected mode and priority"
    EXV->>COMP: "comp_speed_setpoint and exv_targets"
    Note over TSUP,E2E: "Fault injection: G3 supervision timeout"
    E2E->>EXV: "Local safe cooling fallback and speed cap"
    EXV->>SF: "Fallback mode event for Dem"
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Pressure Equalised" as ID
    state "COOLING Cabin Or Chiller" as COOL
    state "HEATING Heat Pump" as HEAT
    state "DEHUMIDIFY" as DEH
    state "BATTERY_PRIORITY" as BPR
    state "LOCAL_FALLBACK Safe Cooling" as FALL
    state "MODE_FAULT" as ERR
    [*] --> ID
    ID --> HEAT : "Heating mode and pressure nominal"
    ID --> COOL : "Cooling mode and pressure nominal"
    HEAT --> DEH : "Dehumidify request"
    DEH --> HEAT : "Dehumidify complete"
    HEAT --> BPR : "Battery fast charge priority"
    COOL --> BPR : "Battery cooling priority"
    BPR --> COOL : "Battery demand satisfied"
    HEAT --> FALL : "G3 supervision lost"
    COOL --> FALL : "G3 supervision lost"
    BPR --> FALL : "G3 supervision lost"
    FALL --> COOL : "G3 restored and resynchronised"
    ID --> ERR : "Sensor plausibility fault"
    HEAT --> ERR : "Superheat out of window"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `thermal_mode`, `derate_ceiling`, `cabin_heat_request`, `cell_t_max`, `coolant_flow` | enum / kW / bool / degC / L/min | E2E CRC + counter + SOME/IP freshness | `ECU-EN-TSUP`, `ECU-BD-CLIM-Z`, `ECU-EN-BTHERM`, `ECU-EN-COOLP` |
| Input | `discharge_p`, `evap_temp`, `superheat_k` | bar / degC / K | Range + dual-sense plausibility | Refrigerant sensors |
| Output | `comp_speed_setpoint`, `exv_opening`, `hp_mode`, `fallback_flag` | rpm / % / enum / bool | Bounded slew + range clamp | `SWC-EN-HEAT-COMP`, EXV drivers |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModeArbiterRunnable` | 100 ms *(illustrative)*, P2 | <= 300 us *(illustrative)* | Bounded priority table |
| `ExvScheduleRunnable` | 50–200 ms *(illustrative)*, P2 | <= 500 us *(illustrative)* | Fixed-point superheat control |

| Calibration item | Value | Status |
|---|---|---|
| `C_TSUP_SUPERVISION_TIMEOUT_MS` | 200 *(illustrative)* | `REQ-HEAT-PER-003` |
| `C_THERMAL_PRIORITY` | battery > HV electronics > cabin > solar *(assumption, mode-dependent)* | `G-D6-07`; pending OEM calibration |
| `C_EXV_SUPERHEAT_WINDOW_K` | *(illustrative, refrigerant dependent)* | OEM refrigerant calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| G3 `ECU-EN-TSUP` supervision lost | SOME/IP timeout + E2E loss | Local bounded safe cooling mode | `U1011` Thermal arbiter lost *(illustrative)*; `0x19`, DID `0xF2A1` *(illustrative)* |
| Priority conflict unresolved | Conflicting mode flags | Default safe cooling + driver derate notice | `U1012` Thermal mode conflict *(illustrative)* |
| Superheat or EXV feedback implausible | Range + travel plausibility | Clamp EXV, request `SAFE` gate check | `U1013` EXV plausibility *(illustrative)*; `0x22` DID `0xF2A2` *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-HEAT-COMP` — Compressor Inverter Drive (`ECU-EN-HEAT` Ownership)

**Responsibility:** Sole owner of the refrigerant compressor inverter drive on `ZCU-FR`: executes 3-phase motor speed/torque control, phase-current and DC-link sensing, slew-limited speed ramp and hardware comparator gate-driver interface. Implements `REQ-HEAT-FUN-001`, `REQ-HEAT-PER-001..002`, `REQ-HEAT-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Compressor Inverter Hardware Owned By ECU-EN-HEAT"]
        HVIN["HV DC Link From ECU-PT-HV-JB"]
        GST["Isolated 3 Phase Gate Driver"]
        CMPH["Comparator Overcurrent And Desat"]
        CUR["Phase Current And HV Voltage Sense"]
        MOT["Electric Refrigerant Compressor Motor"]
        TEMP["Inverter And Motor Temp Sensors"]
    end
    subgraph SWC["SWC-EN-HEAT-COMP"]
        MEAS["Phase Measurement And Observer"]
        SPD["Speed And Torque Regulator"]
        RAMP["Speed Ramp Limiter"]
        MOD["SVPWM Modulator"]
        THM["Inverter Thermal Derate"]
    end
    HVIN --> GST
    GST --> MOT
    CUR --> MEAS
    TEMP --> THM
    MODE["SWC-EN-HEAT-MODE Setpoint"] --> RAMP
    SAFE["SWC-EN-HEAT-SAFE Gate Enable"] --> RAMP
    THM --> SPD
    RAMP --> SPD
    MEAS --> SPD
    SPD --> MOD
    MOD -->|"PWM duty and phase"| GST
    CMPH -->|"hardware independent gate inhibit"| GST
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Compressor Inverter Task Start Illustrative"] --> B{"Gate enable from SWC-EN-HEAT-SAFE valid?"}
    B -->|"no"| Z["FAIL_SAFE Zero PWM duty and disable inverter gate driver"]
    B -->|"yes"| C{"Phase current and HV DC link plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Apply bounded speed ramp from MODE setpoint"]
    D --> E{"Compressor speed within operating window?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Inverter and motor temperature below cut off?"}
    F -->|"no"| Y["Derate speed then trip at cut off"]
    F -->|"yes"| G["Release SVPWM gate commands"]
    Y --> H{"Cut off exceeded?"}
    H -->|"yes"| Z
    H -->|"no"| G
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant MODE as "SWC-EN-HEAT-MODE"
    participant SAFE as "SWC-EN-HEAT-SAFE"
    participant RAMP as "Speed Ramp And Regulator"
    participant GST as "Compressor Inverter Gate Driver"
    participant ADC as "Phase Current And DC Link ADC"
    participant CMPH as "Hardware Comparator"
    MODE->>RAMP: "comp_speed_setpoint"
    SAFE->>RAMP: "Dual inverted gate enable"
    RAMP->>GST: "SVPWM duty and phase via MCAL"
    ADC->>RAMP: "Phase currents and HV DC link voltage"
    alt "Comparator overcurrent or SAFE trip"
        CMPH->>GST: "Independent hardware gate inhibit"
        SAFE->>RAMP: "gate_enable false"
        GST->>SAFE: "Trip acknowledge and feedback"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "SYNC Rotor Alignment" as SYN
    state "RUNNING Speed Regulated" as RUN
    state "DERATE Thermal Or Pressure" as DER
    state "TRIPPED Comparator Or SAFE" as TRIP
    [*] --> INH
    INH --> SYN : "gate_enable true and pressure nominal"
    SYN --> RUN : "Rotor position locked and speed ramp started"
    RUN --> DER : "Inverter temperature or discharge pressure derate"
    DER --> RUN : "Ceiling recovered and ramp complete"
    RUN --> INH : "Thermal demand satisfied and speed zero"
    SYN --> TRIP : "Comparator or sync fault"
    RUN --> TRIP : "Overcurrent or SAFE or E2E loss"
    DER --> TRIP : "Overtemperature cut off"
    TRIP --> INH : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `i_u`, `i_v`, `i_w`, `hv_dc_v`, `inverter_temp`, `motor_temp` | A / V / degC, 12-bit ADC scaled | ADC plausibility + comparator backup | MCAL ADC / compressor inverter |
| Input | `comp_speed_setpoint`, `gate_enable`, `derate_ceiling` | rpm / bool / rpm | E2E + dual-inverted enable | `SWC-EN-HEAT-MODE`, `SWC-EN-HEAT-SAFE` |
| Output | `pwm_duty`, `pwm_phase`, `comp_rpm`, `inverter_i_rms` | per-mille / deg / rpm / A | Bounded slew + comparator backup | Gate driver / CAN FD E2E (`REQ-HEAT-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `CompressorControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)* | Dedicated core, no Ethernet wait |
| `RampAndObserverRunnable` | 1 ms *(illustrative)* | <= 150 us *(illustrative)* | Fixed-point observer, bounded loops |

| Calibration item | Value | Status |
|---|---|---|
| `C_COMP_TASK_MS` / `C_COMP_WCET_US` | 1 ms / <= 400 us *(illustrative)* | `REQ-HEAT-PER-002` |
| `C_COMP_SPEED_RAMP_RPM_PER_MS` | *(illustrative, compressor supplier calibration)* | Compressor mechanical limits |
| `C_COMP_DERATE_START_C` | *(illustrative)* | `REQ-HEAT-ENV-003` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Phase-current sensor offset or saturation | Three-phase sum plausibility | Gate off and request `SAFE` | `U2011` Compressor phase plausibility *(illustrative)*; `0x19`, DID `0xF2A3` *(illustrative)* |
| HV DC-link overvoltage | ADC + independent comparator | Hardware gate inhibit | `U2012` Inverter DC-link overvoltage *(illustrative)* |
| Comparator overcurrent / desat | Comparator trip pin | Latch-off until service reset | `U2013` Inverter overcurrent trip *(illustrative)*; `0x31` inverter self-test |
| Compressor sync loss or locked rotor | Observer + speed feedback | Gate off, verify pressure equalisation | `U2014` Compressor sync lost *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-HEAT-SAFE` — Pressure, Leak, Isolation, Diagnostics and OTA

**Responsibility:** Independent G1/G4 safety supervisor for the `ECU-EN-HEAT` compressor inverter and refrigerant loop. Monitors discharge pressure, evaporator temperature, refrigerant leak/flammable-gas alarm, HV isolation and HVIL, dual-inverted gate-enable storage, E2E/SecOC, Dem/UDS `0x29` Authentication and A/B OTA rollback. Implements `REQ-HEAT-SAF-001..003`, `REQ-HEAT-PER-001`, `REQ-HEAT-SEC-001..002`, `REQ-HEAT-DIA-001..002`, `REQ-HEAT-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Independent Safety Sensors"]
        PRS["Discharge Pressure Switch And Sensor"]
        LEAK["Refrigerant Leak And Gas Sensor"]
        HVIL["HVIL And Isolation Measurement"]
        CMP("Comparator Hardware Trip")
    end
    subgraph SWC["SWC-EN-HEAT-SAFE"]
        FILT["Debounce And Plausibility"]
        R100["ISO 6469-3 UN R100 Evaluator"]
        LEAKE["Leak And Overpressure Evaluator"]
        INH["Dual Inverted Inhibit Latch"]
        E2E["E2E And SecOC Monitor"]
        DEM["Dem And UDS 0x29 Boundary"]
        CFG["Config CRC And OTA Staging"]
    end
    PRS --> FILT
    LEAK --> LEAKE
    HVIL --> R100
    FILT --> LEAKE
    R100 --> INH
    LEAKE --> INH
    E2E --> INH
    INH -->|"hardwired inverter inhibit and shutdown"| CP["SWC-EN-HEAT-COMP And ECU-SY-SAFE"]
    CMP -->|"independent comparator inhibit"| CP
    INH --> DEM
    CFG --> INH
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Continuous compressor and refrigerant supervision"] --> B{"HVIL closed and isolation above ISO 6469-3 UN R100 limit?"}
    B -->|"no"| Z["FAIL_SAFE Comparator inverter inhibit and hardwired shutdown"]
    B -->|"yes"| C{"Discharge pressure and inverter temp below cut off?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Refrigerant leak and coolant flow plausible?"}
    D -->|"no"| Z
    D -->|"yes"| E{"E2E SecOC and dual inverted enable consistent?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Config CRC and version valid?"}
    F -->|"no"| Y["Inhibit inverter and default safe cooling"]
    F -->|"yes"| G["Release bounded compressor gate enable"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "Pressure Leak And Isolation Sensors"
    participant SAF as "SWC-EN-HEAT-SAFE"
    participant CP as "SWC-EN-HEAT-COMP"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "Dem"
    SENS->>SAF: "discharge_p leak_flag isolation_r E2E"
    SAF->>SAF: "Dual inverted enable consistency check"
    SAF->>CP: "gate_enable true"
    Note over SENS,SAF: "Fault injection: discharge pressure above cut off"
    SENS->>SAF: "discharge_p above cut off and comparator trip"
    SAF->>CP: "Hardware independent inverter gate off"
    SAF->>SYSAFE: "Hardwired HV shutdown request if isolation fault"
    SAF->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Active" as MON
    state "FAULT_PENDING Debounce" as PEN
    state "INHIBITED Gate Off" as INH
    state "SERVICE UDS Session" as DIAG
    [*] --> MON
    MON --> PEN : "Pressure leak isolation or E2E anomaly"
    PEN --> MON : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate hardware trip"
    INH --> DIAG : "Compressor stopped and UDS 0x29 unlocked"
    DIAG --> MON : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `discharge_p`, `evap_temp`, `leak_flag`, `isolation_r`, `hvil_state`, `coolant_flow` | bar / degC / bool / ohm/V / bool / L/min | Dual-sense + comparator + E2E | Refrigerant/HV sensors, `ECU-EN-COOLP`, `ECU-PT-HV-JB` |
| Input | `uds_request`, `config_item`, `ota_image` | UDS PDU / CRC struct / signed blob | `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Output | `gate_enable`, `inhibit_discrete`, `shutdown_req_discrete` | bool / discrete / discrete | Dual-inverted storage + comparator | `SWC-EN-HEAT-COMP`, `ECU-SY-SAFE` |
| Output | `heat_fault_event`, `security_event` | uint16 enum + freeze frame | Dem event, no secrets | Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ProtectionRunnable` | 2 ms *(illustrative)*, highest priority | <= 200 us *(illustrative)* | Independent from MODE/COMP tasks |
| `DemReportRunnable` | 100 ms *(illustrative)*, P3 | <= 150 us *(illustrative)* | Fixed-size freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_COMP_MS` | < 20 *(illustrative)* | `REQ-HEAT-PER-001`, pending OEM HARA |
| `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` | 100 / 500 | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26 |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Discharge overpressure | Pressure sensor + independent switch/comparator | Comparator inverter inhibit, EXV safe | `U3011` Discharge overpressure *(illustrative)*; `0x19`, DID `0xF2A4` *(illustrative)* |
| Refrigerant leak / flammable-gas alarm | Leak sensor + charge-model plausibility | Compressor stop, EXV close, occupant warning | `U3012` Refrigerant leak *(illustrative)* |
| Isolation below ISO 6469-3 / UN R100 | Isolation measurement circuit | Hard-wired HV shutdown via `ECU-SY-SAFE` | `U3013` HV isolation fault *(illustrative)* |
| Dual-inverted enable mismatch | Independent storage readback | Permanent inhibit until service reset | `U3014` Safety enable mismatch *(illustrative)*; `0x31` inhibit self-test |
| Config CRC / OTA signature failure | CRC32 + monotonic version + HSM | Inhibit inverter, rollback A/B slot | `U4011` / `U2101` *(illustrative)*; `0x2E`, `0x19` |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed compressor inverter enable */
#include <stdint.h>
#include <stdbool.h>

#define HEAT_ISO_MIN_DC_OHM_PER_V 100U /* normative floor per ISO 6469-3 / UN R100 */

typedef struct {
    uint16_t isolation_ohm_per_v;
    uint16_t discharge_p_bar;
    uint16_t discharge_cutoff_bar;
    bool     hvil_closed;
    bool     leak_clear;
    bool     coolant_flow_ok;
    bool     e2e_valid;
} HeatSafetyInputsType;

/* Returns true only when every independent thermal and HV predicate is satisfied. */
bool Heat_AllowCompressorGate(const HeatSafetyInputsType *in)
{
    bool allow = false;

    if (in != NULL) {
        allow = in->hvil_closed && in->leak_clear && in->coolant_flow_ok &&
                in->e2e_valid &&
                (in->isolation_ohm_per_v >= HEAT_ISO_MIN_DC_OHM_PER_V) &&
                (in->discharge_p_bar < in->discharge_cutoff_bar);
    }
    return allow; /* fail-closed on NULL or any violated safety predicate */
}
```

---
