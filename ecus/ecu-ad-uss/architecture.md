# ECU-AD-USS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-uss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-uss.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `USS-XcvrDrive` | Sequenced transducer pulse scheduling with interference mitigation and echo AFE control | ASIL-B | `ZCU-*` Classic RTE | 20–50 ms *(illustrative)* | `ScheduleCfg`, `TempRaw` | `EchoSamples`, `XcvrStatus` |
| `USS-EchoDSP` | ToF estimation, temperature-compensated range, crosstalk/double-echo rejection | ASIL-B | `ZCU-*` sensor DSP | per sweep *(illustrative)* | `EchoSamples`, `SpeedOfSound` | `Detection`, `Confidence`, `Disturbance` |
| `USS-ObstacleMap` | Bounded zone obstacle and free-space map with coverage and per-transducer health | ASIL-B | `ZCU-*` Classic RTE | 20–50 ms *(illustrative)* | `Detection`, `Confidence`, `SensorHealth` | `ZoneObstacleMap`, `CoverageFlag` |
| `USS-E2ETx` | LIN/CAN FD E2E protection, zone gPTP timestamp mapping and ISO 23150-14/-20 / `ara::adi::sensoritf` gateway publication | ASIL-B | `ZCU-*` interface + AP ADI bridge | 20–50 ms *(illustrative)* | `ZoneObstacleMap`, `DiagStatus` | `ZoneObstacleMap` bus frame, `UFI` / `ADLI` / `UDI`, `SensorHealthInformationService` |
| `USS-DiagThermal` | Transducer open/short self-test, temperature coefficient, contamination/heating/cleaning status and `Dem` reporting | QM | `ZCU-*` diagnostic partition | 100 ms + boot *(illustrative)* | `XcvrStatus`, `TempRaw`, `EFuseState` | `SensorHealth`, `DID`, `DTC` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-USS-FUN-001..004`, `REQ-USS-SAF-004`):

```mermaid
flowchart TD
  A["Scheduled transducer excitation"] --> B["USS-XcvrDrive echo acquisition"]
  B --> C{"Transducer impedance and AFE OK?"}
  C -->|"no"| X["Fail-safe: exclude transducer and report U1A61"]
  C -->|"yes"| D["USS-EchoDSP ToF and temperature compensation"]
  D --> E{"Crosstalk and double echo rejected?"}
  E -->|"no"| Y["Downgrade detection confidence and set disturbance"]
  E -->|"yes"| F["USS-ObstacleMap bounded zone map"]
  F --> G{"Coverage and timestamp valid?"}
  G -->|"no"| Z["Fail-silent: zone kMissing and inhibit automated parking"]
  G -->|"yes"| H["USS-E2ETx publish LIN CAN FD and ISO 23150-14 services"]
```

Diagram D6 — Sweep-to-parking-guard and fault sequence (traces `REQ-USS-PRF-001`, `REQ-USS-IF-001`, `STP-USS-003`):

```mermaid
sequenceDiagram
  participant XD as "USS-XcvrDrive"
  participant DSP as "USS-EchoDSP"
  participant MAP as "USS-ObstacleMap"
  participant TX as "USS-E2ETx"
  participant PA as "ECU-AD-PA"
  participant DEM as "ECU-SY-DEM"
  XD->>DSP: "EchoSamples and temperature"
  DSP->>MAP: "Range in m and confidence"
  MAP->>TX: "ZoneObstacleMap and coverage flag"
  TX->>PA: "E2E protected map and UFI ADLI UDI"
  Note over XD,DEM: "Fault injection: transducer open circuit"
  XD->>DEM: "Report U1A61 and exclude SensorID"
  TX->>PA: "Coverage reduced then kMissing after 3 cycle debounce assumption"
  PA->>PA: "Inhibit automated parking or emergency stop"
```

Diagram D7 — `ECU-AD-USS` operating modes (traces `UC-USS-001..006`, `REQ-USS-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT boot transducer self test" as INIT
  state "NOMINAL full zone coverage" as NOM
  state "REDUCED_COVERAGE partial transducer fault" as RED
  state "ZONE_QUARANTINE kMissing" as QUAR
  state "ROLLBACK golden calibration or A/B slot" as RB
  [*] --> INIT
  INIT --> NOM : "all transducers and calibration valid"
  NOM --> RED : "one transducer open or wet bumper"
  RED --> NOM : "transducer health restored 3 cycles assumption"
  RED --> QUAR : "coverage below corridor threshold assumption"
  NOM --> QUAR : "zone timeout or timestamp skew"
  QUAR --> RB : "signed image or calibration hash invalid"
  RB --> INIT : "golden slot restored"
```

---
