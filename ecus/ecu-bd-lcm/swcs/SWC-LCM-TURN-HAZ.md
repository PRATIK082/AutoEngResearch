# SWC-LCM-TURN-HAZ

**Parent ECU:** `ECU-BD-LCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

### 5.2 `SWC-LCM-TURN-HAZ` — Indicator, Hazard and ESS Timing Monitor

**Responsibility.** Generate in-phase indicator/hazard flash at 90 ± 30/min with ≤1 s ON / ≤1.5 s extinction, keep hazard operable with propulsion off, and gate ESS at 4.0 ± 1.0 Hz above 50 km/h [Ref 1].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  STALK["Turn stalk and hazard switch"] --> VAL["SecOC and E2EXf validation"]
  ESC["EmergencyBrake and VehicleSpeed"] --> GATE["ESS speed and brake gate"]
  VAL --> GEN["In-phase flash generator"]
  GATE --> GEN
  PRIO["Hazard overrides turn and suppresses ESS"] --> GEN
  GEN --> MON["90 +/- 30 per min and 1 s / 1.5 s watchdog"]
  MON --> DRV["Left right and stop lamp outputs"]
  DRV --> TB["Tell-tale and frequency-change output"]
  MON --> FAULT["Timing violation and Dem reporter"]
  FAULT --> DRV
```

Traces: `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-041`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms timing runnable"] --> SUP["Supply above 6.5 V and clock monitor OK"]
  SUP -->|"No"| SAFE["Steady stop lamps if supply permits, Dem clock or supply fault"]
  SUP -->|"Yes"| HAZ["Hazard switch active"]
  HAZ -->|"Yes"| FLASH_H["All indicators 90 +/- 30 per min and hazard tell-tale"]
  HAZ -->|"No"| ESS["EmergencyBrake and speed above 50 km/h"]
  ESS -->|"Yes"| FLASH_E["Stop lamps in phase 4.0 +/- 1.0 Hz"]
  ESS -->|"No"| TURN["Turn stalk left or right"]
  TURN -->|"Yes"| FLASH_T["Selected side 90 +/- 30 per min"]
  TURN -->|"No"| OFF["Indicators OFF, stop lamps follow brake request"]
  FLASH_H --> MON["Emission within 1 s and extinction within 1.5 s"]
  FLASH_E --> MON
  FLASH_T --> MON
  MON -->|"Violation"| FAULT["Fail steady or reduced pattern, Dem timing fault"]
  MON -->|"OK"| PUBLISH["Publish SignallingStatus and tell-tales"]
```

Traces: `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`; flash rate, activation/extinction and ESS normative [Ref 1].

#### 5.2.3 Interaction sequence (emergency braking ESS override)

```mermaid
sequenceDiagram
  participant "ECU-CH-ESC" as ESC
  participant "SWC-LCM-TURN-HAZ" as THZ
  participant "Stop and Indicator Outputs" as OUT
  participant "ECU-IF-ICU" as ICU
  participant "SWC-LCM-DIAG" as DIAG
  ESC->>THZ: "EmergencyBrake and VehicleSpeed 70 km/h E2E"
  THZ->>OUT: "ESS 4 +/- 1 Hz in phase on all stop lamps"
  THZ->>ICU: "Hazard and ESS tell-tale request"
  ESC->>THZ: "Hazard switch activated"
  THZ->>OUT: "Suppress ESS, all indicators 90 +/- 30 per min"
  THZ->>DIAG: "Signalling arbitration status"
  DIAG->>ICU: "Tell-tale consistency check"
```

Traces: `REQ-BODY-EXT-041`, `REQ-BODY-EXT-030`, `SCN-BODY-EXT-026`, `SCN-BODY-EXT-030`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Turn stalk, hazard switch, `EmergencyBrake`, `VehicleSpeed`, `BrakeRequest`, `LampFaultBitmap` from `SWC-LCM-DIAG`, SecOC/E2E status. |
| **Outputs** | Left/right indicator and stop lamp commands, `SignallingStatus`, tell-tale requests, Dem events. |
| **Scheduling** | 5 ms cyclic flash generator with hardware timer for rate stability *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | 90 ± 30 flashes/min, ≤1 s ON / ≤1.5 s extinction, ESS 4.0 ± 1.0 Hz at >50 km/h [Ref 1], tell-tale frequency-change policy on single lamp failure [Ref 4]. |
| **Failure modes / DTC / UDS** | Flash-rate timing violation `B2212-04` *(illustrative)*; indicator open load `B2212-05` *(illustrative)*; ESS speed gate fault `B2212-06` *(illustrative)*; E2E invalid `U0100` *(illustrative)*; `0x19`, `0x22`, `0x31` blink self-test [Ref 6]. |

---
