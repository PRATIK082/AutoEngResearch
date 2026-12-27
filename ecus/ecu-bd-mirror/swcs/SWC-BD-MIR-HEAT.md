# SWC-BD-MIR-HEAT

**Parent ECU:** `ECU-BD-MIRROR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

### 5.3 `SWC-BD-MIR-HEAT` — Heated Glass and Repeater Coordination

**Responsibility.** Enforce defogger-gated heater duty with thermal derate and coordinate mirror-integrated side repeater phase. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  DEF["DefoggerReq and PowerMode via RTE"] --> GATE["Defogger gate and duty timer"]
  TURN["TurnIndicatorCmd E2E"] --> PHASE["Repeater phase arbiter"]
  CFG["NVM heater and market coding"] --> GATE
  TEMP["Heater current and temperature sense"] --> SUP["Overcurrent and thermal supervisor"]
  GATE --> HS["Heater high-side driver"]
  SUP --> HS
  PHASE --> REP["Side repeater LED driver"]
  SUP --> DEM["Dem event reporting"]
  HS --> GRID["Mirror heater grid"]
```

Traces: `REQ-MIR-FN-003`, `REQ-MIR-EN-003`, `REQ-BODY-MIR-004`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> CFGOK["Variant coding CRC valid"]
  CFGOK -->|"No"| OFF["Heater off, Dem coding fault"]
  CFGOK -->|"Yes"| DEF["DefoggerReq active and timer below max"]
  DEF -->|"No"| OFF
  DEF -->|"Yes"| OC["Heater current above trip or short detected"]
  OC -->|"Yes"| CUT["Hardware cut-off and Dem heater fault"]
  OC -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| PWM["PWM duty derate"]
  TEMP -->|"No"| ON["Heater ON and repeater phase follow"]
  PWM --> OUT["Publish HeaterStatus and RepeaterStatus"]
  ON --> OUT
  OFF --> OUT
  CUT --> OUT
```

Traces: `REQ-MIR-FN-003`, `REQ-MIR-EN-003`, `REQ-BODY-MIR-008`.

#### 5.3.3 Interaction sequence (defogger cycle and heater short)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-HEAT" as HEAT
  participant "Heater High-side" as HS
  participant "Dem" as DEM
  BCM->>DIAG: "DefoggerReq ON via CAN FD SecOC"
  DIAG->>HEAT: "Validated defogger request"
  HEAT->>HS: "Heater gate ON with duty timer"
  HS-->>HEAT: "Current above trip threshold"
  HEAT->>HS: "Hardware cut-off heater group"
  HEAT->>DEM: "Dem_SetEventStatus heater overcurrent"
  BCM->>DIAG: "TurnIndicatorCmd LEFT 90 +/- 30/min"
  DIAG->>HEAT: "Validated repeater phase"
  HEAT->>HS: "Side repeater in-phase flash"
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-FN-003`, `REQ-BODY-MIR-008` [Ref 7].

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `DefoggerReq`, `TurnIndicatorCmd`, `PowerModeState` via RTE; heater current/temperature ADC; NVM market coding. |
| **Outputs** | `HeaterStatus`, `RepeaterStatus`, high-side/PWM heater command, repeater LED phase command, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition; repeater phase derived from `ECU-BD-LCM` timing master *(assumption)*. |
| **Calibration** | Maximum on-time *(illustrative 15 min)*, derate/cut-off temperature *(illustrative 110 °C / 125 °C)*, overcurrent trip, UN R48 flash-rate monitor [Ref 7]. |
| **Failure modes / DTC / UDS** | Heater open `B2220-04` *(illustrative)*; short to ground/battery or overcurrent `B2220-05`; repeater circuit fault reported to lamp diagnostics `B2212` *(illustrative)*; read via `0x19`, output test via `0x2F`. |
