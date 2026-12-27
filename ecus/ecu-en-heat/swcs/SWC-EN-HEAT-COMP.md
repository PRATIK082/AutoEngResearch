# SWC-EN-HEAT-COMP

**Parent ECU:** `ECU-EN-HEAT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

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
