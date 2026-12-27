# ECU-BD-HLD-L Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-HLD-001`, `SYS2-HLD-001`, `HWE-HLD-001` and `REQ-HLD-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    ADAS["HPC-ADAS ADB shading and AFS predicates"]
    CENT["HPC-CENTRAL power mode coding and OTA"]
    RLS["ECU-BD-RLS ambient lux and wiper state"]
    COL["ECU-BD-COL manual stalk override"]
  end
  subgraph ZFL["G2 ZCU-FL zone and G4 peer"]
    CANFD["CAN FD zone access E2E Profile 2 and SecOC"]
    SWC1["SWC-BD-ADB-BEAN command decoder"]
    SWC2["SWC-BD-LED-CURR current and thermal control"]
    SWC3["SWC-BD-DRL-LEVEL DRL turn and leveling"]
    SWC4["SWC-BD-FAULT-DIAG limp-home and diagnostics"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    LIN["LIN commander channel and UDSonLIN"]
    SAFE["Hardware overcurrent comparator and eFuse cut-off"]
  end
  subgraph LAMP["Front-left lamp hardware"]
    MATRIX["LED matrix segments and constant-current driver"]
    DRL["DRL and turn LED channels"]
    LEV["Leveling servo and position sensor"]
    THERM["NTC thermal sensors and current sense ADC"]
  end
  PEER["G4 ECU-BD-HLD-R and ECU-BD-LCM peer fallback"]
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
  SWC2 --> LIN
  SWC3 --> LIN
  LIN --> MATRIX
  LIN --> DRL
  LIN --> LEV
  THERM --> SWC2
  THERM --> SWC4
  SWC4 --> SAFE
  SAFE --> MATRIX
  SWC4 --> CANFD
```

### Diagram 2 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-HLD-FN-001`, `REQ-HLD-FN-002`, `REQ-HLD-SF-002` and `REQ-HLD-PT-002`.

```mermaid
flowchart TD
  CMD["Receive AdbShadingMask AfsSignal Lux Speed Steer"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| LIMP["Disable ADB and command compliant Class C low beam"]
  E2E -->|"Valid"| PRED{"UN R48 class predicates satisfied"}
  PRED -->|"No"| CLC["Select Class C default passing beam"]
  PRED -->|"Yes"| MODE["Select V E W T or AHB shading from predicates"]
  MODE --> THERM{"Thermal current or leveling plausibility OK"}
  THERM -->|"No"| DERATE["Derate matrix current then fall back to Class C"]
  THERM -->|"Yes"| APPLY["Apply symmetric bean mask and constant-current setpoints"]
  APPLY --> FB["Read segment current NTC and leveling feedback"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot and assert AFS tell-tale"]
  CONF -->|"Yes"| PUB["Publish LampFaultBitmap AfsModeState AdbActive"]
  LIMP --> DIAG
  DERATE --> DIAG
  CLC --> PUB
  DIAG --> PUB
```

### Diagram 3 — Interaction sequence: ADB shading and command-loss fallback (SYS.2 / SWE.2)

Realises `REQ-HLD-PT-001`, `REQ-HLD-SE-001`, `REQ-HLD-SF-002`.

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS shading planner
  participant ZCU as ZCU-FL CAN FD gateway
  participant DEC as SWC-BD-ADB-BEAN
  participant DRV as SWC-BD-LED-CURR
  participant DIAG as SWC-BD-FAULT-DIAG
  participant LIN as Matrix driver responder
  ADAS->>ZCU: AdbShadingMask Profile 2 CRC counter SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>DEC: RTE command with E2E check status
  DEC->>DEC: Check counter delta Data-ID and UN R48 predicates
  alt E2E and predicates valid
    DEC->>DRV: Segment mask and current limits
    DRV->>LIN: Scheduled matrix setpoint frames
    LIN-->>DRV: Segment current bitmap and NTC temperature
    DRV-->>DEC: Confirmation over two frames
    DEC->>ZCU: AfsModeState AdbActive LampFaultBitmap
  else Counter jump or MAC failure or 100 ms timeout
    DEC->>DIAG: Report lost communication and ADB inhibit
    DIAG->>DRV: Force compliant Class C low beam
    DIAG->>ZCU: Non-flashing AFS failure tell-tale request
    ZCU->>ADAS: ADB unavailable status
  end
```

### Diagram 4 — Operational state machine (SWE.3)

Realises `REQ-HLD-EN-003`, `REQ-HLD-SF-002`, `REQ-HLD-PT-002` and `[Ref 1]`.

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
  SLEEP --> INIT: Wake qualified and signed boot verified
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
  CLASS_C --> LIMP: E2E SecOC thermal ADC or leveling fault
  ADB --> LIMP: Asymmetric shading or peer disagreement
  LIMP --> CLASS_C: Fault cleared and diagnostic reset
  CLASS_C --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> CLASS_C: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  CLASS_C --> SLEEP: IG off and sleep delay elapsed
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `AdbShadingMask` | `HPC-ADAS` → `ZCU-FL` → `ECU-BD-HLD-L` | CAN FD, E2E Profile 2, SecOC MAC *[Ref 6, Ref 7]* | 20 ms / 100 ms | Compliant Class C low beam |
| `AfsControlSignal` (V/E/W/T) | `HPC-ADAS` / `ECU-BD-RLS` → `ECU-BD-HLD-L` | CAN FD E2E Profile 2 | 20 ms / 100 ms | Class C neutral state *[Ref 1, Ref 3]* |
| `AmbientLux`, `WiperActive`, `VehicleSpeed`, `SteerAngle` | `ECU-BD-RLS`, `ECU-CH-ESC`, `ZCU-FL` | CAN FD / LIN, E2E or checksum + counter | 20–50 ms / 150 ms | Hold predicate false → Class C |
| `LevelingCmd` | `HPC-ADAS` / `ECU-BD-HLD-LCM` → `ECU-BD-HLD-L` | CAN FD E2E Profile 2 | 50 ms / 200 ms | Nominal leveling held, ADB disabled on implausible feedback |
| `MatrixSetpoint`, `DrlTurnCmd` | `ECU-BD-HLD-L` → LIN matrix responder | LIN 2.2A / ISO 17987, 19.2 kbit/s, checksum + payload counter | 20 ms / 150 ms | Responder hardware default low beam |
| `LampFaultBitmap`, `AfsModeState`, `AdbActive`, `TellTaleReq` | `ECU-BD-HLD-L` → `ECU-BD-LCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via zone gateway | 100 ms / 300 ms | Report fault, non-flashing AFS tell-tale *[Ref 1]* |
| `ShedCommand`, `EFuseTrip` | `ECU-EN-PWR` / `ECU-EN-EFUSE` → `ZCU-FL` | CAN FD E2E + hardware eFuse group | Event / 100 ms | Keep compliant exterior lighting |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 8]* | P2 50 ms, P2* 5000 ms, S3 5000 ms *(standard)* | Deny writes, preserve Class C safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, current/thermal ADC) | 10 ms | Highest | ASIL B | 1.2 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-FAULT-DIAG` |
| `20ms_BeamMatrix` (mask arbitration, current setpoints) | 20 ms | High | ASIL B | 2.5 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-LED-CURR` |
| `20ms_LinMatrixTx` (LIN schedule slot) | 20 ms | High | ASIL B | 1.0 ms | `SWC-BD-LED-CURR`, `SWC-BD-DRL-LEVEL` |
| `50ms_LightingAndLeveling` (DRL/turn cadence, leveling) | 50 ms | Medium | ASIL B / QM | 1.5 ms | `SWC-BD-DRL-LEVEL` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-FAULT-DIAG` |
| Background (NVM, calibration CRC, welcome ramp) | Event | Lowest | QM | 3.0 ms | `SWC-BD-FAULT-DIAG` |

Flash/RAM budget: 96 KB flash and 24 KB RAM *(illustrative)* within the `ZCU-FL` ASIL B partition; static allocation only, no heap.

---
