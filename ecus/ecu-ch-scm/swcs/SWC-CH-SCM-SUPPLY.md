# SWC-CH-SCM-SUPPLY

**Parent ECU:** `ECU-CH-SCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

### 6.2 `SWC-CH-SCM-SUPPLY` — Compressor, Dryer and Tank Pressure Management

**Purpose:** maintain tank pressure between hysteresis bounds, supervise compressor current and cylinder-head temperature, and protect against overpressure with software guards backed by a mechanical relief valve.

```mermaid
flowchart LR
  P["Tank pressure kPa"] --> HYST{"Pressure below lower bound"}
  T["Compressor head temp"] --> THERM{"Temp below derate threshold"}
  I["Compressor current"] --> CUR{"Current within envelope"}
  HYST -->|"YES"| THERM
  HYST -->|"NO"| STOP["Compressor off"]
  THERM -->|"YES"| CUR
  THERM -->|"NO"| DER["Thermal derate or trip"]
  CUR -->|"YES"| RUN["Compressor run with duty counter"]
  CUR -->|"NO"| STOP
  RUN --> PUB["Publish tank pressure available to VALVE"]
  DER --> PUB
  STOP --> PUB
```

```mermaid
flowchart TD
  START["100 ms compressor supervision"] --> SAFE{"Tank pressure sensor plausible"}
  SAFE -->|"NO"| HOLD["Inhibit compressor and valves and hold pressure"]
  SAFE -->|"YES"| LOW{"Pressure below lower hysteresis"}
  LOW -->|"NO"| OFF["Compressor off and dryer purge"]
  LOW -->|"YES"| TEMP{"Head temp above trip"}
  TEMP -->|"YES"| TRIP["Thermal trip and yellow warning"]
  TEMP -->|"NO"| CUR{"Compressor current within limit"}
  CUR -->|"NO"| STALL["Stall or short fault and trip"]
  CUR -->|"YES"| ON["Compressor on with duty limit"]
  HOLD --> DTC["Dem event C1C00 plus freeze frame"]
  TRIP --> DTC
  STALL --> DTC
```

```mermaid
sequenceDiagram
  autonumber
  participant TANK as Tank pressure sensor
  participant SUP as SWC CH SCM SUPPLY
  participant VLV as SWC CH SCM VALVE
  participant DIA as SWC CH SCM DIA
  TANK->>SUP: Tank pressure and temperature 100 ms
  SUP->>SUP: Evaluate lower and upper hysteresis
  SUP->>VLV: Tank pressure available true
  Note over TANK,DIA: Inject compressor stall current below expected
  TANK-->>SUP: Pressure stays below lower bound
  SUP->>SUP: Current plausibility fail beyond debounce
  SUP->>VLV: Inhibit fill valve and hold current height
  SUP->>DIA: Dem event C1C00 compressor fault and yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | `CH_SCM_TankPress` (kPa), tank/head temperature, compressor current, dryer state, variant tank volume |
| Outputs | `CH_SCM_CompressorState`, `CH_SCM_TankPress` (kPa), `TankAvailable` flag to `VALVE`, thermal derate status |
| Scheduling | `Task_Supply` 100 ms *(illustrative)*; WCET 0.9 ms *(illustrative)* |
| Calibration | Lower/upper pressure hysteresis, compressor max duty, thermal derate/trip thresholds, stall current band, dryer purge interval — all *(illustrative)* |
| Failure modes | Pressure sensor bias, compressor stall/short, dryer saturation, tank leak, relay welded closed (mechanical relief backstop) |
| DTC / UDS | `C1C00` *(illustrative)*, compressor cycle DID; `0x19`, `0x31` compressor prime RID |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-FUN-001`, `REQ-SCM-ENV-004`. **Status**: Approved *(pending rig calibration)*.
