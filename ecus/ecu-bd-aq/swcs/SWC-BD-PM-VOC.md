# SWC-BD-PM-VOC

**Parent ECU:** `ECU-BD-AQ`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

### 5.1 `SWC-BD-PM-VOC` — PM/VOC Acquisition and Recirculation Advice

**Responsibility.** Validate PM2.5/VOC LIN frames, compute a bounded `AirQualityIndex` and `RecircAdvice`, enforce the 10-min continuous recirculation boundary and fresh-air/defrost dominance. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  LIN["LIN PM2.5 VOC frame with checksum counter"] --> VAL["Range rate plausibility and freshness"]
  CFG["NVM AQI curves and recirc timer"] --> AQI["Bounded AQI and RecircAdvice"]
  VAL --> AQI
  DEF["DefrostReq and VehicleState via RTE"] --> OVR["Defrost and recirc dominance"]
  OVR --> AQI
  AQI --> OUT["CAN FD and SOME/IP publisher to HVAC and HPC"]
  VAL --> FAULT["Sensor fault classifier"]
  FAULT --> DEM["Dem event reporting"]
  FAULT --> OVR
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-SF-003`, `REQ-BODY-CLI-005`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["100 ms runnable entry"] --> CFGOK["NVM AQI curve CRC valid"]
  CFGOK -->|"No"| SAFE["Fresh-air default, auto-recirc disabled, Dem NVM fault"]
  CFGOK -->|"Yes"| LINOK["LIN checksum counter range and plausibility OK"]
  LINOK -->|"No"| SAFE2["Fresh-air default, U1D43-87, auto-recirc disabled"]
  LINOK -->|"Yes"| DEF["DefrostReq active"]
  DEF -->|"Yes"| FRESH["Force fresh air and suppress recircAdvice"]
  DEF -->|"No"| TIMER["Continuous recirc below 10 min limit"]
  TIMER -->|"No"| FRESH
  TIMER -->|"Yes"| CALC["Compute bounded AQI and RecircAdvice"]
  CALC --> PUB["Publish validated AQI and advice"]
  FRESH --> PUB
  SAFE --> PUB
  SAFE2 --> PUB
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-DI-003`, `REQ-AQ-SF-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (PM sensor timeout and defrost override)

```mermaid
sequenceDiagram
  participant "LIN PM VOC Sensor" as SENS
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-PM-VOC" as PM
  participant "ECU-BD-HVAC" as HVAC
  participant "Dem" as DEM
  SENS-->>DIAG: "PM2.5 concentration with checksum and counter"
  DIAG->>PM: "Validated PM2.5 frame via RTE"
  PM->>HVAC: "AirQualityIndex and RecircAdvice"
  SENS-->>DIAG: "Frame timeout 500 ms"
  DIAG->>PM: "PMValid false"
  PM->>HVAC: "Fresh-air default and auto-recirc disabled"
  PM->>DEM: "Dem_SetEventStatus U1D43-87 with snapshot"
  HVAC->>DIAG: "DefrostReq ON SecOC"
  DIAG->>PM: "Defrost dominance"
  PM->>HVAC: "Fresh air forced, recircAdvice suppressed"
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-PT-001`, `REQ-AQ-DI-003` [Ref 1].

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "MONITOR" as MON
  state "AUTO_RECIRC_ADVICE" as ADV
  state "FRESH_AIR_DEFAULT" as FRESH
  state "DEFROST_SUPPRESS" as SUP
  state "SENSOR_FAULT" as FAULT
  [*] --> MON
  MON --> ADV: "Valid PM VOC and recirc below limit"
  ADV --> FRESH: "10 min continuous recirc reached"
  ADV --> SUP: "DefrostReq active"
  MON --> SUP: "DefrostReq active"
  MON --> FAULT: "LIN timeout or implausible data"
  FAULT --> FRESH: "Fresh-air default and Dem stored"
  SUP --> MON: "Defrost cleared and purge complete"
  FRESH --> ADV: "Valid sensor and recirc timer reset"
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-SF-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `PM2_5Conc`, `VOCIndex`, `PMValid` via LIN/RTE; `DefrostReq`, `VehicleState` via CAN FD E2E; NVM AQI curves. |
| **Outputs** | `AirQualityIndex`, `RecircAdvice`, `FreshAirDefaultFlag`, `Dem` events. |
| **Scheduling** | 100 ms cyclic runnable in QM partition; LIN timeout supervision 500 ms *(illustrative)*. |
| **Calibration** | PM/VOC scaling curves, AQI band thresholds, recirc timer *(illustrative 10 min)*, fresh-air purge timer *(illustrative)* [Ref 1]. |
| **Failure modes / DTC / UDS** | PM2.5 sensor LIN timeout `U1D43-87` *(canonical climate catalogue)*; implausible VOC `B2222-02` *(illustrative)*; read via `0x19`, sensor communication check via `0x31`. |
