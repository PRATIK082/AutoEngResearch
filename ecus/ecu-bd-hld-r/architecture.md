# ECU-BD-HLD-R Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-HLDR-001`, `SYS2-HLDR-001`, `HWE-HLDR-001` and `REQ-HLDR-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    ADAS["HPC-ADAS ADB shading and AFS predicates"]
    CENT["HPC-CENTRAL power mode coding and OTA"]
    RLS["ECU-BD-RLS ambient lux and wiper state"]
    COL["ECU-BD-COL manual stalk override"]
  end
  subgraph ZFR["G2 ZCU-FR zone and G4 peer"]
    CANFD["CAN FD zone access E2E Profile 2 and SecOC"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-ADB-BEAN command decoder"]
    SWC2["SWC-BD-DRL-TURN DRL turn and ESS"]
    SWC3["SWC-BD-LEVELING servo and peer symmetry"]
    SWC4["SWC-BD-THERM-DERATE thermal diag and limp-home"]
    LIN["LIN commander channel and UDSonLIN"]
    SAFE["Hardware overcurrent comparator and eFuse cut-off"]
  end
  subgraph LAMP["Front-right lamp hardware"]
    MATRIX["LED matrix segments and constant-current driver"]
    DRL["DRL and turn LED channels"]
    LEV["Leveling servo and position sensor"]
    THERM["NTC thermal sensors and current sense ADC"]
  end
  PEER["G4 ECU-BD-HLD-L and ECU-BD-LCM peer symmetry"]
  ADAS --> CANFD
  CENT --> CANFD
  RLS --> CANFD
  COL --> CANFD
  PEER <--> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC4
  SWC1 --> SWC2
  SWC1 --> SWC3
  SWC4 --> SWC2
  SWC4 --> SWC3
  SWC1 --> LIN
  SWC2 --> LIN
  SWC3 --> LIN
  LIN --> MATRIX
  LIN --> DRL
  LIN --> LEV
  THERM --> SWC4
  SWC4 --> SAFE
  SAFE --> MATRIX
  SWC4 --> CANFD
```

### Diagram 2 — Power and signal path with redundancy topology (HWE / G1 / G4)

Traces `REQ-HLDR-EN-002`, `REQ-HLDR-EN-003`, `REQ-HLDR-SF-002`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> EFUSE["Smart eFuse right lamp group"]
  EFUSE --> DRV["LED matrix constant-current driver"]
  EFUSE --> MCU["ZCU-FR ASIL B control partition"]
  MCU -->|"LIN MatrixSetpoint"| DRV
  DRV --> MAT["Right LED matrix and DRL channels"]
  MAT --> SENSE["Per-segment current and NTC sensing"]
  SENSE --> DRV
  DRV -->|"checksum and counter"| MCU
  COMP["Hardware overcurrent comparator"] -->|"independent cut-off"| DRV
  SENSE --> COMP
  MCU <-->|"PeerShadingState CAN FD"| LEFT["ECU-BD-HLD-L peer"]
  CORR["Hardware correlation comparator"] -->|"safe Class C default"| DRV
  MCU --> CORR
  LEFT --> CORR
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-HLDR-FN-001`, `REQ-HLDR-FN-002`, `REQ-HLDR-SF-002`, `REQ-HLDR-PT-002`.

```mermaid
flowchart TD
  CMD["Receive AdbShadingMask AfsSignal Lux Speed Steer"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| LIMP["Disable ADB and command compliant Class C low beam"]
  E2E -->|"Valid"| PRED{"UN R48 class predicates satisfied"}
  PRED -->|"No"| CLC["Select Class C default passing beam"]
  PRED -->|"Yes"| MODE["Select V E W T or AHB shading from predicates"]
  MODE --> SYM{"Peer symmetry and leveling plausible"}
  SYM -->|"No"| LIMP
  SYM -->|"Yes"| THERM{"Thermal current or lux dwell OK"}
  THERM -->|"No"| DERATE["Derate matrix current then fall back to Class C"]
  THERM -->|"Yes"| APPLY["Apply symmetric bean mask and constant-current setpoints"]
  APPLY --> FB["Read segment current NTC and leveling feedback"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot and assert AFS tell-tale"]
  CONF -->|"Yes"| PUB["Publish LampFaultBitmap AfsModeState AdbActive PeerShadingState"]
  LIMP --> DIAG
  DERATE --> DIAG
  CLC --> PUB
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: right ADB shading, symmetry and fallback (SYS.2 / SWE.2)

Realises `REQ-HLDR-PT-001`, `REQ-HLDR-SE-001`, `REQ-HLDR-SF-002`.

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS shading planner
  participant ZCU as ZCU-FR CAN FD gateway
  participant DEC as SWC-BD-ADB-BEAN
  participant DRV as Constant-current driver responder
  participant DIAG as SWC-BD-THERM-DERATE
  participant LEFT as ECU-BD-HLD-L peer
  ADAS->>ZCU: AdbShadingMask Profile 2 CRC counter SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>DEC: RTE command with E2E check status
  DEC->>LEFT: Request PeerShadingState symmetry check
  LEFT-->>DEC: PeerShadingState and heartbeat
  alt E2E valid predicates and symmetry OK
    DEC->>DRV: LIN MatrixSetpoint with payload counter
    DRV-->>DEC: Segment current bitmap and NTC temperature
    DEC->>ZCU: AfsModeState AdbActive LampFaultBitmap
  else Counter jump MAC failure asymmetry or 100 ms timeout
    DEC->>DIAG: Report lost communication or asymmetry
    DIAG->>DRV: Force compliant Class C low beam
    DIAG->>ZCU: Non-flashing AFS failure tell-tale request
    ZCU->>ADAS: ADB unavailable status
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-HLDR-EN-003`, `REQ-HLDR-SF-002`, `REQ-HLDR-PT-002`.

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "INIT_AND_SELFTEST" as INIT
  state "CLASS_C_LOW_BEAM" as CLASS_C
  state "AFS_AUTO_ACTIVE" as AFS_AUTO
  state "ADB_SHADING_ACTIVE" as ADB
  state "THERMAL_DERATE" as DERATE
  state "LIMP_HOME_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> SLEEP
  SLEEP --> INIT: LIN wake 250 us to 5 ms and signed boot verified
  INIT --> CLASS_C: Predrive segment and ADC check passed
  INIT --> LIMP: Predrive fault or invalid coding
  CLASS_C --> AFS_AUTO: UN R48 predicates valid and AFS enabled
  CLASS_C --> ADB: ADB enabled and protected shading valid
  AFS_AUTO --> ADB: Glaring vehicle detected and E2E valid
  ADB --> AFS_AUTO: Object cleared or ambient above 7000 lx
  ADB --> CLASS_C: Manual neutral state or command timeout
  AFS_AUTO --> CLASS_C: Class C predicate or manual low beam
  ADB --> DERATE: Junction temperature or current limit exceeded
  DERATE --> ADB: Temperature recovered and current nominal
  DERATE --> CLASS_C: Derate exhausted
  CLASS_C --> LIMP: E2E SecOC thermal ADC or symmetry fault
  ADB --> LIMP: Asymmetric shading or peer disagreement
  LIMP --> CLASS_C: Fault cleared and diagnostic reset
  CLASS_C --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> CLASS_C: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  CLASS_C --> SLEEP: IG off and parked low-Iq delay elapsed
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `AdbShadingMask` | `HPC-ADAS` → `ZCU-FR` → `ECU-BD-HLD-R` | CAN FD, E2E Profile 2, SecOC MAC *[Ref 6, Ref 8]* | 20 ms / 100 ms | Compliant Class C low beam |
| `AfsControlSignal` (V/E/W/T) | `HPC-ADAS` / `ECU-BD-RLS` → `ECU-BD-HLD-R` | CAN FD E2E Profile 2 | 20 ms / 100 ms | Class C neutral state *[Ref 1, Ref 3]* |
| `AmbientLux`, `WiperActive`, `VehicleSpeed`, `SteerAngle` | `ECU-BD-RLS`, `ECU-CH-ESC`, `ZCU-FR` | CAN FD / LIN, checksum + counter | 20–50 ms / 150 ms | Hold predicate false → Class C |
| `LevelingCmd` | `HPC-ADAS` / `ECU-BD-LCM` → `ECU-BD-HLD-R` | CAN FD E2E Profile 2 | 50 ms / 200 ms | Nominal leveling held, ADB disabled on implausible feedback |
| `PeerShadingState` | `ECU-BD-HLD-R` ↔ `ECU-BD-HLD-L` | CAN FD E2E Profile 2 | 20 ms / 100 ms | Class C on peer disagreement or heartbeat loss |
| `MatrixSetpoint`, `DrlTurnCmd` | `ECU-BD-HLD-R` → LIN matrix responder | LIN 2.2A / ISO 17987, 19.2 kbit/s, enhanced checksum + counter | 20 ms / 150 ms | Responder hardware default low beam |
| `LampFaultBitmap`, `AfsModeState`, `AdbActive`, `TellTaleReq` | `ECU-BD-HLD-R` → `ECU-BD-LCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via zone gateway | 100 ms / 300 ms | Non-flashing AFS failure tell-tale *[Ref 1]* |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FR` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 9, Ref 17]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve Class C safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, current/thermal ADC) | 10 ms | Highest | ASIL B | 1.2 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-THERM-DERATE` |
| `20ms_BeamMatrix` (mask arbitration, current setpoints) | 20 ms | High | ASIL B | 2.5 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-THERM-DERATE` |
| `20ms_LinMatrixTx` (LIN schedule slot) | 20 ms | High | ASIL B | 1.0 ms | `SWC-BD-THERM-DERATE`, `SWC-BD-DRL-TURN` |
| `50ms_LightingAndLeveling` (DRL/turn cadence, leveling) | 50 ms | Medium | ASIL B / QM | 1.5 ms | `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-THERM-DERATE` |
| Background (NVM, calibration CRC, parked low-Iq coordination) | Event | Lowest | QM | 3.0 ms | `SWC-BD-THERM-DERATE` |

Flash/RAM budget: 96 KB flash and 24 KB RAM *(illustrative)* within `ZCU-FR` ASIL B partition; static allocation only, no heap.

---
