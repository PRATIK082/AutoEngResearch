# ECU-BD-AGS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-AGS-001`, `SYS2-AGS-001`, `HWE-AGS-001` and `REQ-AGS-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers and regulators"]
    ECM["ECU-PT-ECM and ECU-PT-TMS cooling demand"]
    TSUP["ECU-EN-TSUP battery thermal request"]
    CENT["HPC-CENTRAL drive mode and signed OTA"]
    CRASH["ECU-CH-CRASH and ECU-CH-PED-PROT impact confidence"]
    PWR["ECU-EN-PWR power mode and crank shed"]
  end
  subgraph ZFL["G2 ZCU-FL QM partition and FFI boundary"]
    CANFD["CAN FD gateway E2E Profile 2 and SecOC"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    ARB["SWC-BD-AGS-ARBIT aero thermal arbiter"]
    THERM["SWC-BD-AGS-THERM cooling margin and derate"]
    MOT["SWC-BD-AGS-MOTION position and obstruction control"]
    DIAG["SWC-BD-AGS-DIAG faults UDS and sleep"]
    LIN["LIN commander channel and UDSonLIN gateway"]
    EFUSE["Smart eFuse aero group and current sense"]
    HARD["Discrete hardwired crash fail-open enable"]
    ASIL["Isolated ASIL-B and ASIL-D hood crash partitions"]
  end
  subgraph NODE["G5 persistent smart edge actuator node"]
    HBR["H-bridge motor driver and current sense"]
    POS["Hall and potentiometer position feedback"]
    SPRING["Mechanical return spring fail-open to OPEN"]
    SHUT["Front grille shutter and lower aero flap"]
    NTC["Actuator NTC temperature sensor"]
  end
  ECM --> CANFD
  TSUP --> CANFD
  CENT --> CANFD
  CRASH --> CANFD
  PWR --> CANFD
  CANFD --> RTE
  RTE --> ARB
  RTE --> THERM
  RTE --> DIAG
  THERM --> ARB
  ARB --> MOT
  DIAG --> MOT
  MOT --> LIN
  DIAG --> EFUSE
  CRASH -->|"SecOC confidence PDU"| HARD
  HARD --> EFUSE
  EFUSE --> HBR
  LIN --> HBR
  HBR --> SHUT
  SPRING -->|"passive OPEN on power loss"| SHUT
  SHUT --> POS
  NTC --> HBR
  POS --> LIN
  HBR --> LIN
  ASIL -.->|"FFI boundary no shared ports"| RTE
  EFUSE -.->|"independent eFuse group"| ASIL
```

### Diagram 2 — Power and signal path with fail-open hardware topology (HWE / G2 + G5)

Traces `REQ-AGS-SF-002`, `REQ-AGS-SF-004`, `REQ-AGS-EN-002`, `REQ-AGS-EN-003`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> SBC["Low-Iq SBC and LIN wake"]
  SBC --> MCU["ZCU-FL QM aero partition"]
  KL30 --> EFAERO["Aero eFuse with I2t and sense"]
  KL30 --> EFASIL["Separate ASIL crash and hood eFuse"]
  EFAERO --> HBR["Smart shutter LIN responder H-bridge"]
  MCU -->|"LIN 19.2 kbit/s and payload counter"| HBR
  CRASH["ECU-CH-CRASH confidence"] -->|"CAN FD E2E and SecOC"| MCU
  CRASH -->|"Discrete hardwired veto"| EFASIL
  EFASIL -->|"De-energise aero driver only"| HBR
  HBR --> MOTOR["Shutter DC motor"]
  MOTOR --> GEAR["Worm gear and return spring"]
  GEAR --> FLAP["Grille slats and aero flap"]
  FLAP --> POS["Position Hall and end-stop switch"]
  POS --> HBR
  HBR -->|"current NTC and position status"| MCU
  COMP["Hardware overtemperature and stall cut-off"] -->|"local isolate"| HBR
  SPRING["Spring-return OPEN mechanical path"] -->|"no power required"| FLAP
  EFASIL --> SAFE["ASIL hood and crash rails unaffected"]
```

### Diagram 3 — Functional decision flow and fail-open safe branch (FR / ALG)

Realises `REQ-AGS-FN-001`, `REQ-AGS-FN-002`, `REQ-AGS-SF-002`, `REQ-AGS-SF-004`.

```mermaid
flowchart TD
  CMD["Receive speed cooling demand target angle and crash confidence"] --> E2E{"E2E and SecOC valid"}
  E2E -->|"No"| OPEN["Command OPEN and hold closure inhibit"]
  E2E -->|"Yes"| CRASH{"Pedestrian impact or crash veto"}
  CRASH -->|"Yes"| OPEN
  CRASH -->|"No"| COOL{"Cooling demand or thermal ceiling active"}
  COOL -->|"Yes"| OPEN
  COOL -->|"No"| SHED{"Crank shed or IG off or LIN timeout"}
  SHED -->|"Yes"| OPEN
  SHED -->|"No"| CODING{"Variant coding and calibration CRC valid"}
  CODING -->|"No"| OPEN
  CODING -->|"Yes"| POS{"Position sensor plausible"}
  POS -->|"No"| OPEN
  POS -->|"Yes"| DRIVE["Drive bounded closure ramp with current monitor"]
  DRIVE --> OBST{"Obstruction current signature"}
  OBST -->|"Yes"| REV["Single reversal then OPEN and latch closure inhibit"]
  OBST -->|"No"| CONF{"Target angle confirmed within 500 ms"}
  CONF -->|"No"| DIAG["Report Dem stall DTC and OPEN"]
  CONF -->|"Yes"| PUB["Publish AgsPosition and AgsStatus"]
  OPEN --> PUB
  REV --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: cooling demand, obstruction and diagnostics (SYS.2 / SWE.2)

Realises `REQ-AGS-PT-001`, `REQ-AGS-SF-002`, `REQ-AGS-SE-001`, `REQ-AGS-DI-002`.

```mermaid
sequenceDiagram
  participant ECM as "ECU-PT-ECM cooling demand"
  participant ZCU as "ZCU-FL CAN FD gateway"
  participant ARB as "SWC-BD-AGS-ARBIT"
  participant MOT as "SWC-BD-AGS-MOTION"
  participant NODE as "LIN smart shutter responder"
  participant DIAG as "SWC-BD-AGS-DIAG"
  ECM->>ZCU: "CoolingOverrideReq E2E Profile 2 CRC counter Data-ID"
  ZCU->>ARB: "RTE cooling demand with E2E status"
  ARB->>ARB: "Arbitrate speed drag benefit and thermal margin"
  alt Cooling margin sufficient and no crash veto
    ARB->>MOT: "Bounded closure target angle"
    MOT->>NODE: "LIN position command with enhanced checksum and counter"
    NODE-->>MOT: "Measured angle motor current and NTC"
    MOT-->>ZCU: "AgsPosition and AgsStatus nominal"
  else Obstruction stall or LIN 150 ms timeout
    NODE-->>MOT: "Current spike or missing responder frame"
    MOT->>NODE: "Single reversal then OPEN command"
    MOT->>DIAG: "Report shutter stall or LIN Dem event"
    DIAG->>ZCU: "B2280 DTC snapshot to ECU-PT-ECM as raw evidence"
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-AGS-EN-003`, `REQ-AGS-FN-003`, `REQ-AGS-PT-003`, `REQ-AGS-SF-004`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "OPEN_HOLD" as OPEN
  state "CLOSURE_RAMP" as RAMP
  state "CLOSED_AERO" as CLOSED
  state "THERMAL_OPEN_OVERRIDE" as THERMAL
  state "OBSTRUCTION_REVERSAL" as REVERSE
  state "CRASH_LOCK_OPEN" as CRASH
  state "FAIL_OPEN_LIMP" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: "LIN wake 250 us to 5 ms or CAN FD wake"
  INIT --> OPEN: "Coding CRC and spring travel self-test pass"
  INIT --> LIMP: "Coding CRC or self-test failure"
  OPEN --> RAMP: "High speed cooling margin and no veto"
  RAMP --> CLOSED: "Target angle confirmed"
  RAMP --> OPEN: "Cooling demand or timeout"
  CLOSED --> OPEN: "Cooling override or crank shed"
  CLOSED --> THERMAL: "Actuator NTC above 95 degC"
  THERMAL --> OPEN: "Derated and opened"
  THERMAL --> LIMP: "Cut-out threshold 110 degC"
  RAMP --> REVERSE: "Obstruction current signature"
  REVERSE --> LIMP: "Second stall or repeated obstruction"
  CLOSED --> LIMP: "Stall LIN timeout or eFuse trip"
  OPEN --> CRASH: "PedImpactConf or AgsCrashOpen E2E and SecOC"
  RAMP --> CRASH: "PedImpactConf or AgsCrashOpen E2E and SecOC"
  CLOSED --> CRASH: "PedImpactConf or AgsCrashOpen E2E and SecOC"
  CRASH --> SERVICE: "Authenticated 0x29 reset and no active impact"
  LIMP --> SERVICE: "Fault cleared and authenticated reset"
  OPEN --> SERVICE: "Tester present and standstill under 5 km/h"
  SERVICE --> OPEN: "0x31 routine complete and CRC stored"
  SERVICE --> LIMP: "Calibration CRC invalid"
  OPEN --> PARKED: "IG off and sleep delay 2 to 5 s"
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `CoolingOverrideReq`, `ThermalLimitFlag` | `ECU-PT-ECM` / `ECU-PT-TMS` / `ECU-EN-TSUP` → `ZCU-FL` → `ECU-BD-AGS` | CAN FD / SOME-IP gateway, E2E Profile 2 | 100 ms / 300 ms | OPEN |
| `AgsTargetAngle`, `VehicleSpeed`, `AmbientTemp`, `HoodClosedState`, `DriveModeState` | `HPC-CENTRAL`, `ZCU-FL` → `ECU-BD-AGS` | CAN FD E2E Profile 2 + counter | 100 ms / 300 ms | OPEN |
| `AgsCrashOpen`, `PedImpactConf` | `ECU-CH-CRASH`, `ECU-CH-PED-PROT` → `ZCU-FL` → `ECU-BD-AGS` | CAN FD E2E Profile 5 + SecOC MAC/freshness plus discrete hardwired de-energise [Ref 6] | Event / 100 ms *(assumption)* | LOCK OPEN until authenticated reset |
| `AgsCmd`, `AgsReversalCmd` | `ECU-BD-AGS` → LIN smart shutter and aero-flap NADs | LIN 2.2A / ISO 17987, 19.2 kbit/s, enhanced checksum + payload counter [Ref 4, Ref 5] | 50 ms / 150 ms | Responder spring-return OPEN |
| `AgsPosition`, `AgsStatus`, `AgsFaultBitmap`, `AgsThermalEvidence`, `AgsShedAck` | `ECU-BD-AGS` → `ZCU-FL`, `ECU-PT-ECM` / `PCM`, `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via gateway | 200 ms / 500 ms | Report fault; no MIL/IUPR or hood/restraint signal published |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27` SecurityAccess or `0x29` Authentication gate, UDSonLIN `0x3C`/`0x3D` [Ref 7, Ref 13] | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve OPEN safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | Partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_ObstructionSense` (current signature and reversal guard) | 10 ms | Medium | QM non-ASIL; actuator node local | 0.6 ms | `SWC-BD-AGS-MOTION` |
| `50ms_AgsCmdAndLinTx` (position ramp, LIN schedule) | 50 ms | Medium | QM non-ASIL | 1.2 ms | `SWC-BD-AGS-MOTION` |
| `100ms_CommandInput` (E2E/SecOC status, crash veto, cooling demand) | 100 ms | Medium-High for veto gate | QM with ASIL-B FFI interface | 1.0 ms | `SWC-BD-AGS-ARBIT`, `SWC-BD-AGS-THERM` |
| `200ms_DiagAndPublish` (Dem, UDS, status PDU, raw evidence mirror) | 200 ms | Low | QM non-ASIL | 1.8 ms | `SWC-BD-AGS-DIAG` |
| Background (NVM, CRC, sleep coordination) | Event | Lowest | QM non-ASIL | 2.0 ms | `SWC-BD-AGS-DIAG` |

Flash/RAM budget: 56 KB flash and 16 KB RAM *(illustrative)* in `ZCU-FL` QM partition plus 32 KB flash / 8 KB RAM *(illustrative)* in the LIN actuator responder; static allocation only, no heap; CPU budget capped to protect ASIL-B/D `ZCU-FL` timing partitions.

---
