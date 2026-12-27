# SWC-SG-TINT-RAMP

**Parent ECU:** `ECU-BD-SG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

### 5.1 `SWC-SG-TINT-RAMP` — Bounded Electrochromic Ramp and Fail-Clear

**Responsibility.** Convert validated glare differential and manual/privacy requests into a bounded capacitive-load voltage ramp with hysteresis; discharge to clear (0 V) on any driver, insulation, thermal, LIN or supply fault [Ref 2, Ref 4, Ref 5].

**Implements**: `SWE1-SG-001`, `REQ-SG-FN-001`, `REQ-SG-FN-003`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  GLARE["GlareDifferential and validity"] --> HYST["Hysteresis and target transmittance"]
  MAN["Manual override and privacy request"] --> ARB["Tint arbiter"]
  HYST --> ARB
  CFG["NVM tint curve and variant map"] --> ARB
  ARB --> LIMIT["Ramp rate and voltage limiter"]
  FB["Cell voltage and charge current"] --> LIMIT
  LIMIT --> DAC["DAC and capacitive-load driver"]
  FAULT["Insulation thermal LIN or watchdog fault"] --> DIS["Fast discharge to clear"]
  DIS --> DAC
  ARB --> DEM["Dem event reporting"]
  SBC["SBC independent watchdog"] --> DIS
```

Traces: `REQ-SG-FN-001`, `REQ-SG-SF-002`, `REQ-SG-EN-003`.

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms ramp runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| CLEAR["Discharge to clear and Dem NVM fault"]
  CFG -->|"Yes"| FAULT["Driver insulation thermal or watchdog fault"]
  FAULT -->|"Yes"| CLEAR
  FAULT -->|"No"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| CLEAR
  SHED -->|"No"| VAL["Sensor and command validity OK"]
  VAL -->|"No"| HOLD["Hold conservative clear or last safe tint"]
  VAL -->|"Yes"| TARGET["Compute target transmittance with hysteresis"]
  TARGET --> RAMP["Rate-limit voltage and check charge budget"]
  RAMP --> DRIVE["Publish TintLevel and driver voltage with counter"]
  CLEAR --> DEM["Dem event with voltage current lux snapshot"]
  HOLD --> DEM
```

Traces: `REQ-SG-FN-003`, `REQ-SG-SF-003`; ramp rate and hysteresis *(illustrative)*.

#### 5.1.3 Interaction sequence (glare ramp then insulation fault clear)

```mermaid
sequenceDiagram
  participant "SWC-SG-AMBIENT-IN" as AMB
  participant "SWC-SG-TINT-RAMP" as RAMP
  participant "Tint driver and cell" as HW
  participant "Dem" as DEM
  AMB->>RAMP: "GlareDifferential 250 lx validity true"
  RAMP->>HW: "Bounded tint ramp with counter"
  HW-->>RAMP: "Cell voltage and charge current"
  HW-->>RAMP: "Insulation resistance below threshold"
  RAMP->>HW: "Fast discharge to 0 V clear"
  RAMP->>DEM: "Dem insulation fault with voltage current lux snapshot"
  RAMP-->>AMB: "Automatic dimming inhibited"
```

Traces: `REQ-SG-FN-003`, `REQ-SG-DI-002`, `REQ-SG-EN-003`; threshold *(illustrative)*.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "TINT_CLEAR" as CLEAR
  state "TINT_RAMP_DARK" as DARK
  state "TINT_HOLD" as HOLD
  state "TINT_DISCHARGE" as DIS
  state "TINT_FAULT" as FAULT
  [*] --> CLEAR
  CLEAR --> DARK: "Valid glare or privacy request"
  DARK --> HOLD: "Target reached or manual pause"
  HOLD --> DARK: "New valid darker request"
  HOLD --> CLEAR: "Glare cleared or shed command"
  DARK --> DIS: "Fault or watchdog or LIN timeout"
  HOLD --> DIS: "Fault detected"
  DIS --> FAULT: "Cell discharged to clear"
  FAULT --> CLEAR: "Root cause cleared and relearned"
```

Traces: `REQ-SG-FN-001`, `REQ-SG-FN-003`, `REQ-SG-SF-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `GlareDifferential`, `AmbientLuxStatus`, manual override, privacy request, cell voltage/current, junction temperature, NVM tint curve. |
| **Outputs** | `TintLevel`, LIN driver voltage/counter frames, fast-discharge request, `TintFaultBitmap`, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition, spatially/temporally separated from any ASIL safety partition for FFI; WCET <=30 % of period *(illustrative)* [Ref 1]. |
| **Calibration** | Glare-to-transmittance map, ramp rate, hysteresis, voltage/current limits, insulation threshold, discharge time *(illustrative)*; verified with ISO 11983 switching-time and switching-cycle methods [Ref 2]. |
| **Failure modes / DTC / UDS** | HV tint driver fault `B2218-01` *(illustrative)*; insulation leakage `B2218-02` *(illustrative)*; ramp stall `B2218-03` *(illustrative)*; thermal cut-back `B2218-04` *(illustrative)*; read via `0x19`, clear via `0x14`, tint learn via `0x31` [Ref 8]. |

---
