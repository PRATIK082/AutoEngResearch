# SWC-EN-SOL-MPPT

**Parent ECU:** `ECU-EN-SOLAR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

### 5.2 SWC-1: `SWC-EN-SOL-MPPT` — PV String Measurement and MPPT Control

**Responsibility:** Samples per-string PV voltage and current, detects irradiance/shading transitions, computes a bounded perturb-and-observe / incremental-conductance duty step and publishes `mppt_duty` and `solar_available_power` to `SWC-EN-SOL-PROT`. Implements `REQ-SOL-FUN-001`, `REQ-SOL-PER-002`, `REQ-SOL-IF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["PV String Front End"]
        VS["String Voltage Sensor"]
        IS["String Current Sensor"]
        PWM["Buck Boost PWM Driver"]
    end
    subgraph SWC["SWC-EN-SOL-MPPT"]
        FILT["PV Measurement Filter"]
        PO["P and O Incremental Conductance MPPT"]
        SHADE["Partial Shade Restart Detector"]
        STEP["Bounded Duty Step Limiter"]
    end
    VS --> FILT
    IS --> FILT
    FILT --> PO
    SHADE --> PO
    PO --> STEP
    STEP -->|"mppt_duty"| PWM
    STEP --> OUT["RTE Port To SWC-EN-SOL-PROT"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample PV string voltage and current"] --> B{"Measurements inside hardware range and plausible?"}
    B -->|"no"| Z["FAIL_SAFE Duty zero and request PROT string isolation"]
    B -->|"yes"| C["Compute PV power P equals V times I"]
    C --> D{"Irradiance drop or partial shading detected?"}
    D -->|"yes"| E["Restart MPP scan from bounded duty window"]
    D -->|"no"| F{"Power increased with last perturbation?"}
    F -->|"yes"| G["Keep perturbation direction"]
    F -->|"no"| H["Reverse perturbation direction"]
    E --> I["Apply bounded duty step and slew limit"]
    G --> I
    H --> I
    I --> J["Publish mppt_duty and solar_available_power"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "PV String ADC"
    participant FILT as "Measurement Filter"
    participant MPPT as "MPPT Controller"
    participant PROT as "SWC-EN-SOL-PROT"
    participant PWM as "Buck Boost PWM"
    HW->>FILT: "v_pv and i_pv"
    FILT->>MPPT: "Filtered PV operating point"
    MPPT->>MPPT: "P and O or incremental conductance step"
    MPPT->>PROT: "solar_available_power"
    PROT-->>MPPT: "charge_acceptance_ceiling"
    MPPT->>PWM: "Bounded mppt_duty"
    alt "ADC implausible or string open"
        FILT->>PROT: "pv_measurement_fault"
        MPPT->>PWM: "Duty zero"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Dark Or Disabled" as ID
    state "SCAN MPP Sweep" as SC
    state "TRACKING At MPP" as TR
    state "SHADE_RESTART" as SH
    state "LIMITED Charge Acceptance Cap" as LIM
    state "MPPT_FAULT" as ERR
    [*] --> ID
    ID --> SC : "Irradiance above wake threshold illustrative"
    SC --> TR : "MPP located"
    TR --> SH : "Partial shading or irradiance step"
    SH --> SC : "Bounded scan restart"
    TR --> LIM : "LV charge acceptance ceiling reduced"
    LIM --> TR : "Ceiling recovered"
    ID --> ERR : "String open or short plausibility"
    TR --> ERR : "ADC out of range"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `v_pv`, `i_pv`, `pv_temp` | V / A / degC, 12-bit ADC scaled | Range + open/short plausibility | MCAL ADC / PV string sensors |
| Input | `charge_acceptance_ceiling` | W | Local RTE + range check | `SWC-EN-SOL-PROT` |
| Output | `mppt_duty`, `solar_available_power`, `pv_fault` | per-mille / W / enum | Bounded slew + duty clamp | PWM driver, `SWC-EN-SOL-PROT` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `PvSampleRunnable` | 100 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Fixed-point power computation |
| `MpptStepRunnable` | 200 ms *(illustrative)*, P2 | <= 200 us *(illustrative)* | Bounded duty step and scan window |

| Calibration item | Value | Status |
|---|---|---|
| `C_MPPT_PERIOD_MS` | 100–500 *(illustrative)* | D6 baseline line 225 |
| `C_MPPT_DUTY_STEP_MAX` | *(illustrative, converter dynamics dependent)* | OEM PV converter calibration |
| `C_PV_WAKE_IRRADIANCE` | *(illustrative)* | PV panel area dependent |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| PV string open or short circuit | V/I plausibility window | Duty zero, request string isolation | `U1011` PV string fault *(illustrative)*; `0x19`, DID `0xF1F1` *(illustrative)* |
| PV ADC saturation or offset | Redundant range check | Duty zero, latch fault | `U1012` PV measurement plausibility *(illustrative)*; `0x22` DID `0xF1F2` *(illustrative)* |
| MPPT tracking instability | Power oscillation counter | Fall back to constant-voltage track | `U1013` MPPT instability *(illustrative)* |
