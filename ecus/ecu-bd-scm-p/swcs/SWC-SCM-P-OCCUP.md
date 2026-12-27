# SWC-SCM-P-OCCUP

**Parent ECU:** `ECU-BD-SCM-P`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-p.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-p.md).

### 5.2 `SWC-SCM-P-OCCUP` — Occupant Classification and SRS Validity Interface

**Responsibility.** Acquire pressure/weight or capacitive sensing data, classify vacant / child restraint / adult, monitor sensor plausibility against seat position and load dynamics, and publish classification + validity over an E2E-protected dedicated interface to `ECU-CH-SRS` [Ref 8, Ref 9]. Airbag enable/suppress decisions stay in `ECU-CH-SRS`.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  ELEM["Pressure weight or capacitive sensing element"] --> AFE["Analog front end and filtering"]
  AFE --> ADC["ADC range and open short detection"]
  ADC --> CLS["Classification vacant child restraint adult"]
  SEATPOS["Seat rail position and belt load"] --> PL["Plausibility monitor"]
  ADC --> PL
  PL --> VAL["Validity arbiter"]
  CLS --> VAL
  E2E["RTE E2EXf and SecOC"] --> OUT["OccupancyState and validity to ECU-CH-SRS"]
  VAL --> OUT
  VAL --> DEM["Dem sensor plausibility events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms occupant classification task"] --> RANGE["Sensor raw value within calibrated range"]
  RANGE -->|"No"| INVALID["Set OccupancyValidity INVALID, notify SRS within 100 ms"]
  RANGE -->|"Yes"| OPENSHORT["Open short or stuck signal detected"]
  OPENSHORT -->|"Yes"| INVALID
  OPENSHORT -->|"No"| PLAUS["Classification plausible vs seat position and history"]
  PLAUS -->|"No"| INVALID
  PLAUS -->|"Yes"| E2EOK["E2E and SecOC transmit status OK"]
  E2EOK -->|"No"| INVALID
  E2EOK -->|"Yes"| PUB["Publish class and validity VALID to ECU-CH-SRS"]
  INVALID --> DEM["Dem_SetEventStatus occupant sensor fault"]
```

#### 5.2.3 Interaction sequence (classification fault to SRS default strategy)

```mermaid
sequenceDiagram
  participant "Occupant sensing element" as ELEM
  participant "SWC-SCM-P-OCCUP" as OCCUP
  participant "ECU-CH-SRS" as SRS
  participant "Dem" as DEM
  ELEM-->>OCCUP: "Filtered occupant load and capacitive signature"
  OCCUP->>SRS: "OccupancyState ADULT and validity VALID with E2E"
  ELEM-->>OCCUP: "Open circuit signature out of range"
  OCCUP->>OCCUP: "Set validity INVALID and flag plausibility fail"
  OCCUP->>SRS: "OccupancyValidity INVALID within 100 ms with E2E"
  SRS->>SRS: "Adopt default airbag strategy and airbag indicator"
  OCCUP->>DEM: "Dem_SetEventStatus occupant sensor open with snapshot"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "OCC_INIT" as OCC_INIT
  state "VACANT" as VACANT
  state "CHILD_RESTRAINT" as CHILD_RESTRAINT
  state "ADULT" as ADULT
  state "INVALID" as INVALID
  [*] --> OCC_INIT
  OCC_INIT --> VACANT: "Sensor range and self-test OK with no load"
  VACANT --> CHILD_RESTRAINT: "Plausible child-restraint signature"
  VACANT --> ADULT: "Plausible adult signature"
  CHILD_RESTRAINT --> ADULT: "Plausible adult signature"
  ADULT --> VACANT: "Load removed and stable"
  CHILD_RESTRAINT --> VACANT: "Load removed and stable"
  VACANT --> INVALID: "Range open short or plausibility fault"
  ADULT --> INVALID: "Range open short or plausibility fault"
  CHILD_RESTRAINT --> INVALID: "Range open short or plausibility fault"
  INVALID --> OCC_INIT: "Fault cleared and 0x31 calibration verified"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: pressure/weight or capacitive element, seat rail position, belt load, supply, E2E status. Outputs: `OccupancyState`, `OccupancyValidity`, Dem events. Scheduling: 10 ms cyclic with 100 ms *(illustrative)* SRS reporting interval. Calibration: class thresholds, hysteresis, temperature/ageing compensation, EOL `0x31` classification calibration with checksummed NVM [Ref 9]. Failure modes: element open/short, stuck value, sensor plausibility contradiction, E2E transmit failure -> validity `INVALID` within 100 ms *(illustrative)*, DTC `B2217-09` *(illustrative)*; never force a favourable class on fault.
