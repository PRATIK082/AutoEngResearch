# ECU-BD-SCM-R Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-SCMR-001`, `SYS2-SCMR-001`, `HWE-SCMR-001` and `REQ-SCMR-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    CENT["HPC-CENTRAL comfort policy coding and OTA"]
    BCM["ECU-BD-BCM power mode and shed authority"]
    SRS["ECU-CH-SRS restraint consumer"]
    COL["ECU-BD-COL rear switch input"]
  end
  subgraph ZRL["G2 ZCU-RL or ZCU-RR and G4 peers"]
    CANFD["CAN FD zone access E2E Profile 2 and SecOC"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-SEAT-FOLD fold and trap control"]
    SWC2["SWC-BD-SEAT-HEAT heater regulation"]
    SWC3["SWC-BD-OCCUP rear occupancy classification"]
    SWC4["SWC-BD-DIAG fault limp-home and diagnostics"]
    LIN["LIN commander channel and UDSonLIN gateway"]
    EFUSE["Smart eFuse group and current sense"]
  end
  subgraph EDGE["Persistent smart rear seat edge nodes"]
    FOLD["Fold motor H-bridge Hall and latch sensors"]
    HEAT["Heater mat NTC and power switch"]
    MAT["Rear occupancy pressure or ultrasonic mat"]
  end
  PEER["G4 ZCU-FL SCM-D and SCM-P peer shed mirror"]
  CENT --> CANFD
  BCM --> CANFD
  COL --> CANFD
  PEER <--> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC2
  RTE --> SWC3
  RTE --> SWC4
  SWC4 --> SWC1
  SWC4 --> SWC2
  SWC4 --> SWC3
  SWC1 --> LIN
  SWC2 --> EFUSE
  SWC4 --> EFUSE
  LIN --> FOLD
  LIN --> HEAT
  EFUSE --> HEAT
  EFUSE --> FOLD
  MAT --> LIN
  FOLD --> LIN
  HEAT --> LIN
  SWC3 --> CANFD
  SWC4 --> CANFD
  CANFD --> SRS
```

### Diagram 2 — Power and signal path with redundancy topology (HWE / G1 / G4)

Traces `REQ-SCMR-EN-002`, `REQ-SCMR-EN-003`, `REQ-SCMR-SF-002`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> SBC["Low-Iq SBC and wake unit"]
  SBC --> MCU["Zonal MCU ASIL B partition"]
  KL30 --> EF1["Rear heater eFuse with I2t"]
  KL30 --> EF2["Fold motor eFuse with I2t"]
  MCU -->|"LIN command and enable"| NODE["Smart seat edge node"]
  EF1 --> HEAT["Rear heater mat"]
  EF2 --> NODE
  NODE --> HBR["Local H-bridge and hardware comparator"]
  HBR --> MOTOR["Fold recline motor"]
  HEAT --> NTC["NTC and current sense feedback"]
  MOTOR --> HALL["Hall and latch feedback"]
  NTC --> NODE
  HALL --> NODE
  NODE -->|"checksum and counter"| MCU
  EF1 -->|"analog current sense"| MCU
  EF2 -->|"analog current sense"| MCU
  COMP["Independent trap comparator"] -->|"hardware cut-off"| HBR
  HALL --> COMP
  PEER["G4 peer ZCU state mirror"] <-->|"CAN FD heartbeat"| MCU
  SBC -->|"undervoltage reset"| MCU
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-SCMR-FN-001`, `REQ-SCMR-FN-002`, `REQ-SCMR-SF-002`, `REQ-SCMR-EN-003`.

```mermaid
flowchart TD
  CMD["Receive SeatFoldCmd SeatHeatCmd ShedCommand and occupancy raw"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| SAFE["Cut H-bridge and heater outputs mark occupancy INVALID"]
  E2E -->|"Valid"| SHED{"Crank shed or eFuse trip active"}
  SHED -->|"Yes"| HEATOFF["Shed rear heater first fold frozen"]
  SHED -->|"No"| OCC{"Occupancy self-test and plausibility OK"}
  OCC -->|"No"| INV["Publish OccupancyState INVALID and inhibit fold"]
  OCC -->|"Yes"| FOLD{"Trap current Hall contradiction or stall"}
  FOLD -->|"Yes"| REV["Hardware cut-off then reverse and DTC snapshot"]
  FOLD -->|"No"| THERM{"NTC below derate threshold and supply OK"}
  THERM -->|"No"| DERATE["Derates or switch off heater channel"]
  THERM -->|"Yes"| APPLY["Apply fold motion and heater duty cycle"]
  APPLY --> FB["Read Hall latch NTC and eFuse current"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot and inhibit actuator"]
  CONF -->|"Yes"| PUB["Publish FoldLatchState HeaterFaultBitmap OccupancyState"]
  SAFE --> DIAG
  HEATOFF --> PUB
  INV --> PUB
  REV --> DIAG
  DERATE --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: fold trap reversal and diagnostics (SYS.2 / SWE.2)

Realises `REQ-SCMR-PT-001`, `REQ-SCMR-SE-001`, `REQ-SCMR-SF-002`, `REQ-SCMR-DI-002`.

```mermaid
sequenceDiagram
  participant BCM as ECU-BD-BCM fold authority
  participant ZCU as ZCU-RL CAN FD gateway
  participant FOLD as SWC-BD-SEAT-FOLD
  participant NODE as Smart rear seat edge node
  participant DIAG as SWC-BD-DIAG
  BCM->>ZCU: SeatFoldCmd Profile 2 CRC counter SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>FOLD: RTE command with E2E check status
  alt E2E valid and occupancy plausible
    FOLD->>NODE: LIN fold enable and direction with payload counter
    NODE->>NODE: Drive H-bridge and sample Hall latch and motor current
    NODE-->>FOLD: Position counter latch status and current
    FOLD-->>ZCU: FoldLatchState and FoldPos
  else Trap current or Hall contradiction
    NODE->>NODE: Hardware comparator cut-off within 20 ms
    NODE-->>FOLD: Trap flag and current snapshot
    FOLD->>NODE: Reverse command within 100 ms
    FOLD->>DIAG: Report fold trap Dem event
    DIAG->>ZCU: DTC B2217-04 snapshot and fold inhibit
    ZCU->>BCM: Fold aborted status
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-SCMR-EN-003`, `REQ-SCMR-SF-002`, `REQ-SCMR-PT-003`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "ACCESS_STANDBY" as STANDBY
  state "IDLE_MONITOR" as IDLE
  state "HEATER_REGULATE" as HEAT
  state "FOLD_ACTIVE" as FOLD
  state "TRAP_REVERSE" as REVERSE
  state "THERMAL_DERATE" as DERATE
  state "LIMP_HOME_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: LIN wake 250 us to 5 ms or local switch
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> IDLE: Power mode RUN and auth valid
  INIT --> LIMP: NVM CRC or self-test failure
  IDLE --> HEAT: SeatHeatCmd valid and not shed
  IDLE --> FOLD: SeatFoldCmd valid standstill and unoccupied
  FOLD --> REVERSE: Trap current or Hall contradiction
  REVERSE --> IDLE: Reversal travel complete and DTC stored
  HEAT --> DERATE: NTC above derate threshold
  DERATE --> HEAT: Temperature recovered
  DERATE --> IDLE: Cut-out threshold reached
  IDLE --> LIMP: E2E SecOC LIN timeout or eFuse trip
  HEAT --> LIMP: NTC short or heater overcurrent
  FOLD --> LIMP: Stall or latch fault
  LIMP --> IDLE: Fault cleared and authenticated reset
  IDLE --> SERVICE: Tester present speed under 5 km/h and unoccupied
  SERVICE --> IDLE: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  IDLE --> STANDBY: IG off and standby timer elapsed
  STANDBY --> PARKED: Sleep delay 2 to 5 s and LIN go-to-sleep
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `SeatFoldCmd` | `ECU-BD-BCM` / `HPC-CENTRAL` → `ZCU-RL/RR` → `ECU-BD-SCM-R` | CAN FD, E2E Profile 2, SecOC MAC *[Ref 6, Ref 8]* | 50 ms / 300 ms | Freeze fold, hold latch safe state |
| `SeatHeatCmd`, `ShedCommand` | `HPC-CENTRAL`, `ECU-EN-PWR` → `ECU-BD-SCM-R` | CAN FD E2E Profile 2 | 100 ms / 300 ms | Heater off |
| `OccupancyState`, `OccupancyValidity` | `ECU-BD-SCM-R` → `ECU-CH-SRS` / `ECU-BD-BCM` | CAN FD E2E Profile 2, gateway SOME/IP | 50 ms / 300 ms | INVALID sentinel, no restraint assertion |
| `FoldLatchState`, `FoldPos`, `HeaterFaultBitmap` | `ECU-BD-SCM-R` → `ECU-BD-BCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2 | 100 ms / 300 ms | Report fault, inhibit actuator |
| `FoldMotorCmd`, `HeaterDutyCmd`, `OccupancyRaw` | `ECU-BD-SCM-R` → LIN smart edge nodes | LIN 2.2A / ISO 17987, 19.2 kbit/s, checksum + payload counter | 20 ms / 150 ms | Edge-node hardware safe state (H-bridge off) |
| `RearSeatShedAck`, `PeerShedMirror` | `ECU-BD-SCM-R` ↔ `ZCU-FL` / `SCM-D` / `SCM-P` | CAN FD E2E Profile 2 | 100 ms / 300 ms | Treat peer loss as shed active |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-RL/RR` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 9, Ref 16]* | P2 50 ms, P2* 5000 ms, S3 5000 ms *(standard)* | Deny writes, preserve safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, Hall, NTC, eFuse sense) | 10 ms | Highest | ASIL B | 1.0 ms | `SWC-BD-SEAT-FOLD`, `SWC-BD-DIAG` |
| `20ms_FoldControl` (trap discriminator, H-bridge command) | 20 ms | High | ASIL B | 1.8 ms | `SWC-BD-SEAT-FOLD` |
| `50ms_HeaterAndOccupancy` (NTC loop, mat classification) | 50 ms | Medium | ASIL B / QM | 2.0 ms | `SWC-BD-SEAT-HEAT`, `SWC-BD-OCCUP` |
| `20ms_LinSeatTx` (LIN schedule slot) | 20 ms | High | ASIL B / QM | 1.0 ms | `SWC-BD-SEAT-FOLD`, `SWC-BD-SEAT-HEAT` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-DIAG` |
| Background (NVM, calibration CRC, sleep coordination) | Event | Lowest | QM | 2.5 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 72 KB flash and 18 KB RAM *(illustrative)* within the `ZCU-RL`/`ZCU-RR` ASIL B partition; static allocation only, no heap.

---
