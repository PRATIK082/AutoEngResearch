# SWC-HVAC-BLOWER

**Parent ECU:** `ECU-BD-HVAC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

### 5.2 `SWC-HVAC-BLOWER` — Blower Drive, eFuse and Thermal Supervision

**Responsibility.** Convert validated `BlowerDuty` and `DefrostBlowerDuty` into a LIN blower-module speed request with ZCU eFuse current and temperature supervision; enforce crank shedding priority and hardware cut-off independent of MCU software [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-08, G-09.

**Implements**: `SWE1-HVAC-001`, `REQ-HVAC-FN-003`, `REQ-HVAC-EN-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  IN1["BlowerDuty and DefrostBlowerDuty"] --> E2E["RTE E2EXf check"]
  SHED["ShedCommand from ECU-EN-PWR"] --> ARB["Duty arbiter and shed gate"]
  E2E --> ARB
  ADC["ADC current sense and die temperature"] --> SUP["eFuse I2t supervisor"]
  CFG["NVM eFuse trip curve and wire gauge"] --> SUP
  ARB --> LIN["LIN 2.2A commander to blower module"]
  SUP --> ARB
  SUP --> DEM["Dem stall overcurrent thermal event"]
  HW["Hardware comparator cut-off"] --> LIN
  WDG["SBC independent watchdog"] --> HW
```

Traces: `REQ-HVAC-FN-003`, `REQ-HVAC-SF-002`, `REQ-HVAC-EN-003`, G-09.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFG["Variant and eFuse CRC valid"]
  CFG -->|"No"| SAFE["Safe-off with defrost-capable flag and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID OK"]
  E2E -->|"No"| HOLD["Hold last safe duty and Dem E2E fault"]
  E2E -->|"Yes"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| MIN["Apply defrost minimum duty or shed comfort blower"]
  SHED -->|"No"| TRIP["eFuse I2t or hardware comparator trip"]
  MIN --> TRIP
  TRIP -->|"Yes"| CUT["Hardware cut-off and Dem overcurrent"]
  TRIP -->|"No"| STALL["Blower stall signature current high and no speed feedback"]
  STALL -->|"Yes"| LATCH["Latch DTC and disable blower group"]
  STALL -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate, retain defrost minimum if possible"]
  TEMP -->|"No"| DRIVE["Publish LIN blower duty with counter"]
  DERATE --> DRIVE
  LATCH --> DEM["Dem event with voltage current temperature snapshot"]
  CUT --> DEM
```

Traces: `REQ-HVAC-FN-003`, `REQ-HVAC-EN-003`, `REQ-HVAC-PT-002`; trip and derate thresholds *(illustrative)*.

#### 5.2.3 Interaction sequence (blower stall and diagnostic readback)

```mermaid
sequenceDiagram
  participant "SWC-HVAC-DEFROST" as DEF
  participant "SWC-HVAC-BLOWER" as BLOW
  participant "Blower module and eFuse" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  DEF->>BLOW: "DefrostBlowerDuty 60 percent with E2E"
  BLOW->>HW: "LIN blower speed command with counter"
  HW-->>BLOW: "Current sense and speed feedback"
  HW-->>BLOW: "Stall signature and I2t threshold exceeded"
  BLOW->>HW: "Hardware cut-off and latch-off"
  BLOW->>DEM: "Dem_SetEventStatus blower stall with snapshot"
  DCM->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>DCM: "DTC B2216-03 and snapshot"
  BLOW-->>DEF: "BlowerStatus degraded"
```

Traces: `REQ-HVAC-DI-001`, `REQ-HVAC-DI-003`, `REQ-HVAC-SF-002`; DTC hex illustrative.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "BLOWER_OFF" as OFF
  state "BLOWER_RUN" as RUN
  state "CRANK_SHED" as SHED
  state "THERMAL_DERATE" as DERATE
  state "STALL_LATCH" as STALL
  state "EFUSE_TRIP" as TRIP
  [*] --> OFF
  OFF --> RUN: "E2E OK and duty above zero"
  RUN --> SHED: "ShedCommand cold crank"
  SHED --> RUN: "Supply recovered and resync complete"
  RUN --> DERATE: "Junction above derate threshold"
  DERATE --> RUN: "Temperature recovered"
  RUN --> STALL: "Stall signature confirmed"
  RUN --> TRIP: "Hardware comparator trip"
  STALL --> OFF: "Root cause cleared and calibrated retry"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
  OFF --> RUN: "Defrost demand overrides comfort shed"
```

Traces: `REQ-HVAC-FN-003`, `REQ-HVAC-EN-003`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `BlowerDuty`, `DefrostBlowerDuty`, `ShedCommand`, `PowerModeState` via RTE; ADC current/temperature; LIN speed feedback; NVM eFuse curves; `E2EXf` return code. |
| **Outputs** | `BlowerStatus`, `BlowerFaultBitmap`, `Dem` events, LIN blower speed frame with counter, dual-inverted hardware cut-off enable. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; immediate hardware comparator interrupt path for overcurrent cut-off; WCET <= 30 % of period *(illustrative)* [Ref 6, Ref 7]. |
| **Calibration** | Per-channel nominal current, I2t curve, wire gauge, derate start 105 °C / cut-off 125 °C, stall debounce *(illustrative)*; CRC-protected NVM selected by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Blower open load `B2216-01` *(illustrative)*; short to ground `B2216-02` *(illustrative)*; motor stall `B2216-03` *(illustrative)*; overcurrent/thermal cut-back `B2216-04` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` [Ref 5, Ref 13]. |

---
