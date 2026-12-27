# SWC-CH-PED-FEEL

**Parent ECU:** `ECU-CH-PED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

### 6.2 `SWC-CH-PED-FEEL` — Pedal Feel Synthesis and Thermal Derate

**Purpose:** drive the simulator force-feedback actuator to reproduce the signed force-travel curve, adapt feel to regen-blend state, and derate/trip motor current without obstructing the mechanical/hydraulic fallback path.

```mermaid
flowchart LR
  TRAVEL["Validated pedal travel"] --> MAP["Signed force travel curve"]
  REGEN["Regen blend state from VCU"] --> ADAPT["Feel adaptation gain"]
  MAP --> ADAPT
  ADAPT --> CTRL["Force feedback current control"]
  TEMP["Motor temperature"] --> THERM{"Below derate threshold"}
  THERM -->|"YES"| CTRL
  THERM -->|"NO"| DER["Current derate or trip and release feel"]
  CTRL --> OUT["Motor current command"]
  DER --> OUT
```

```mermaid
flowchart TD
  IN["5 ms feel control runnable"] --> FAULT{"Dual channel plausibility OK"}
  FAULT -->|"NO"| OFF["Disable force feedback and release isolation to fallback"]
  FAULT -->|"YES"| TEMP{"Motor temperature above trip"}
  TEMP -->|"YES"| OFF
  TEMP -->|"NO"| CUR{"Motor current within envelope"}
  CUR -->|"NO"| DER["Derate current and set feel degraded flag"]
  CUR -->|"YES"| TRK["Track force travel target with current loop"]
  DER --> PUB["Publish feedback torque and derate status"]
  TRK --> PUB
  OFF --> DTC["Dem motor fault and yellow warning"]
```

```mermaid
sequenceDiagram
  autonumber
  participant DUAL as SWC CH PED DUAL
  participant VCU as ECU PT VCU
  participant FEEL as SWC CH PED FEEL
  participant ACT as Force feedback driver
  participant SAF as SWC CH PED SAFETY
  DUAL->>FEEL: Validated travel A B
  VCU->>FEEL: Regen availability E2E P05
  FEEL->>FEEL: Force travel curve and blend gain
  FEEL->>ACT: Motor current command 5 ms
  Note over DUAL,SAF: Inject feedback motor over-temperature
  ACT-->>FEEL: Motor temperature above trip
  FEEL->>ACT: Zero motor current and release feel
  FEEL->>SAF: Feel degraded flag with demand path intact
```

| Aspect | Specification |
|---|---|
| Inputs | Validated pedal travel/force, regen availability from `ECU-PT-VCU`, motor current and temperature |
| Outputs | `CH_PED_FeedbackTrq` (Nm), feedback motor current command, feel-degraded flag |
| Scheduling | `Task_Feel` 5 ms *(illustrative)*; WCET 0.9 ms *(illustrative)*; MPU-isolated from ASIL-D demand partition |
| Calibration | Force-travel map, regen-blend gain, hysteresis, motor current limit, thermal derate/trip thresholds *(illustrative)* |
| Failure modes | Motor open/short, over-temperature, current-sense drift, feel map mismatch, isolation solenoid stuck |
| DTC / UDS | `C0042` *(illustrative)* feel actuator fault; `0x19`, `0x31` travel characterisation RID |

**Implements:** `SWE1-PED-001`, `REQ-PED-FUN-002`, `REQ-PED-ENV-004`. **Status**: Approved *(pending feel calibration)*.
