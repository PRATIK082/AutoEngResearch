# SWC-EN-WPT-RES

**Parent ECU:** `ECU-EN-WPT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wpt.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md).

### 5.3 SWC-2: `SWC-EN-WPT-RES` — Resonant Inverter, Rectification and Thermal Control

**Responsibility:** Executes the 79–90 kHz resonant inverter frequency/phase control and active rectification into the HV DC link, clamps transfer power to `min(signed ISO 15118-20 WPT schedule, BMS charge acceptance, thermal ceiling)` and executes gate-off on `transfer_gate` loss or comparator trip. Implements `REQ-WPT-FUN-002`, `REQ-WPT-PER-002..004`, `REQ-WPT-ENV-003`, `REQ-WPT-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Resonant Power Hardware"]
        GA["GA Pad Magnetic Coupling"]
        COMP["Compensation Network And VA Coil"]
        INV["Resonant Inverter And Active Rectifier"]
        CMP["Comparator Overcurrent And Overtemp Trip"]
        TEMP["Coil And Inverter Temp Sensors"]
    end
    subgraph SWC["SWC-EN-WPT-RES"]
        SYNC["Frequency And Phase Sync"]
        PWR["Power Ceiling Arbiter"]
        REG["Resonant Regulator"]
        RAMP["Slew And Gate Modulator"]
        THM["Coil Thermal Derate"]
    end
    GA --> COMP
    COMP --> INV
    TEMP --> THM
    ISO["ECU-EN-ISO15118 Signed Schedule"] --> PWR
    BMS["ECU-PT-BMS Charge Limit E2E"] --> PWR
    THM --> PWR
    FOD["SWC-EN-WPT-FOD Transfer Gate"] --> RAMP
    COMP --> SYNC
    SYNC --> REG
    PWR --> REG
    REG --> RAMP
    RAMP -->|"PWM frequency phase"| INV
    CMP -->|"hardware independent inhibit"| INV
    INV -->|"HV DC link"| HVJB["ECU-PT-HV-JB"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Resonant Task Start Illustrative"] --> B{"transfer_gate from SWC-EN-WPT-FOD true?"}
    B -->|"no"| Z["FAIL_SAFE Zero PWM duty and disable resonant inverter"]
    B -->|"yes"| C{"E2E and ADC plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute P_ref min signed schedule BMS thermal"]
    D --> E{"Frequency and phase locked in 79 to 90 kHz band?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Coil and inverter temperature within limits?"}
    F -->|"no"| Y["Apply linear thermal derate then trip at cut off"]
    F -->|"yes"| G["Release bounded frequency phase commands"]
    Y --> H{"Cut off threshold exceeded?"}
    H -->|"yes"| Z
    H -->|"no"| G
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant BMS as "ECU-PT-BMS"
    participant PWR as "Power Ceiling Arbiter"
    participant REG as "Resonant Regulator"
    participant FOD as "SWC-EN-WPT-FOD"
    participant INV as "Resonant Inverter"
    ISO->>PWR: "Signed WPT power schedule TLS 1.3"
    BMS->>PWR: "bms_charge_limit E2E SecOC"
    PWR->>REG: "p_ref_clamped and thermal_derate"
    FOD->>REG: "transfer_gate true"
    REG->>INV: "Frequency phase and PWM via MCAL"
    alt "Comparator trip or FOD LOD inhibit"
        FOD->>INV: "Independent hardware gate off"
        FOD->>PWR: "transfer_gate false"
        INV->>INV: "Field decay verification"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "SYNC_LOCKED Frequency Capture" as SYN
    state "TRANSFERRING Regulated" as TRF
    state "DERATE Thermal Or Schedule" as DER
    state "TRIPPED Comparator Or FOD" as TRIP
    [*] --> INH
    INH --> SYN : "transfer_gate true and DIPS aligned"
    SYN --> TRF : "Frequency phase locked and current zero"
    TRF --> DER : "Thermal or signed schedule ceiling reduced"
    DER --> TRF : "Ceiling recovered and ramp complete"
    TRF --> INH : "Session complete and field decay confirmed"
    SYN --> TRIP : "Comparator or sync fault"
    TRF --> TRIP : "FOD LOD or comparator or E2E loss"
    DER --> TRIP : "Thermal cut off"
    TRIP --> INH : "Fault cleared and field decay verified"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `va_current`, `va_voltage`, `hv_dc_v`, `coil_temp`, `inverter_temp` | A / V / degC, 12-bit ADC scaled | ADC plausibility + comparator backup | MCAL ADC / temperature sensors |
| Input | `signed_wpt_power_kw`, `bms_charge_limit_a`, `thermal_ceiling_kw`, `transfer_gate` | kW / A / kW / bool | E2E + SecOC + range check | `ECU-EN-ISO15118`, `ECU-PT-BMS`, `SWC-EN-WPT-FOD` |
| Output | `pwm_freq_khz`, `pwm_phase`, `hv_dc_v`, `coil_temp` | kHz / deg / V / degC | Bounded slew + comparator backup | Resonant inverter / CAN FD E2E (`REQ-WPT-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ResonantControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)* | Dedicated safety core, no Ethernet wait |
| `ThermalDerateRunnable` | 20 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Fixed-point thermal map |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPT_FREQ_BAND_KHZ` | 79–90 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 |
| `C_WPT_POWER_CLASS_KVA` | WPT1 3.7 / WPT2 7.7 / WPT3 11.1 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408) accessed 2026-12-26 |
| `C_WPT_DERATE_START_C` | *(illustrative, coil/inverter supplier calibration)* | `REQ-WPT-ENV-003` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VA coil or resonant current sensor plausibility fault | Redundant current sum + range check | Gate off + field decay | `U2011` WPT current plausibility *(illustrative)*; `0x19`, DID `0xF1E3` *(illustrative)* |
| Resonant inverter overcurrent / DC-link overvoltage | ADC + independent comparator | Hardware inhibit | `U2012` Resonant inverter trip *(illustrative)*; `0x31` inverter self-test |
| Coil or inverter overtemperature | Dual temperature sensors | Linear derate then latch-off | `U2013` WPT overtemperature *(illustrative)* |
| Frequency lock loss | Sync monitor | Inhibit gate, verify field decay | `U2014` Resonant sync lost *(illustrative)* |
