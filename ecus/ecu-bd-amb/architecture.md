# ECU-BD-AMB Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-AMB-001`, `SYS2-AMB-001`, `HWE-AMB-001` and `REQ-AMB-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    CENT["HPC-CENTRAL cabin HMI coding and OTA"]
    CDC["ECU-IF-CDC infotainment theme UI"]
    BCM["ECU-BD-BCM power mode and shed authority"]
    DOOR["ECU-BD-DOOR door ajar and welcome event"]
  end
  subgraph ZFL["G2 ZCU-FL QM partition and FFI boundary"]
    CANFD["CAN FD and SOME-IP gateway E2E Profile 2"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-RGB-MIX colour and gamma mixer"]
    SWC2["SWC-BD-THEME-SYNC event and fade coordinator"]
    SWC3["SWC-BD-LED-DRIVE channel supervisory driver"]
    SWC4["SWC-BD-DIAG faults diagnostics and sleep"]
    LIN["LIN commander channel and UDSonLIN gateway"]
    EFUSE["Smart eFuse ambient group and current sense"]
    ASIL["Isolated ASIL B partitions exterior lighting and restraint"]
  end
  subgraph NODES["Persistent LIN RGB responder nodes"]
    RGB1["Dashboard and door RGB constant-current strips"]
    RGB2["Footwell and perimeter RGB strips"]
    NTC["NTC thermal sensors and channel current ADC"]
  end
  CENT --> CANFD
  CDC --> CANFD
  BCM --> CANFD
  DOOR --> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC2
  RTE --> SWC4
  SWC2 --> SWC1
  SWC1 --> SWC3
  SWC4 --> SWC3
  SWC3 --> LIN
  LIN --> RGB1
  LIN --> RGB2
  EFUSE --> RGB1
  EFUSE --> RGB2
  NTC --> LIN
  SWC4 --> EFUSE
  SWC4 --> CANFD
  ASIL -.->|"FFI boundary no shared ports"| RTE
  EFUSE -.->|"independent power group"| ASIL
```

### Diagram 2 — Power and signal path with FFI isolation topology (HWE / G2)

Traces `REQ-AMB-SF-001`, `REQ-AMB-SF-002`, `REQ-AMB-EN-003`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> SBC["Low-Iq SBC and LIN wake"]
  SBC --> MCU["ZCU-FL QM ambient partition"]
  KL30 --> EFAMB["Ambient eFuse with I2t and sense"]
  KL30 --> EFASIL["Separate ASIL B lighting eFuse"]
  EFAMB --> LINNODE["LIN RGB LED responder"]
  MCU -->|"LIN 19.2 kbit/s and counter"| LINNODE
  LINNODE --> STRIP["RGB LED light guides"]
  STRIP --> NTC["NTC and current sense"]
  NTC --> LINNODE
  LINNODE -->|"checksum and counter"| MCU
  COMP["Hardware overtemperature and short cut-off"] -->|"local isolate"| LINNODE
  MCU -->|"shed ack only"| BCM["ECU-BD-BCM crank shed"]
  EFASIL --> ASIL["ASIL B exterior lighting unaffected"]
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-AMB-FN-001`, `REQ-AMB-FN-002`, `REQ-AMB-SF-002`, `REQ-AMB-EN-003`.

```mermaid
flowchart TD
  CMD["Receive RgbTheme DriveMode Welcome and ShedCommand"] --> E2E{"E2E CRC counter Data-ID valid"}
  E2E -->|"Invalid"| HOLD["Hold last safe theme or off and log event"]
  E2E -->|"Valid"| CRASH{"Crash or emergency off request"}
  CRASH -->|"Yes"| OFF["Force all ambient channels off"]
  CRASH -->|"No"| SHED{"Crank shed or parked sleep active"}
  SHED -->|"Yes"| OFF
  SHED -->|"No"| THERM{"NTC and eFuse current within limits"}
  THERM -->|"No"| DERATE["Derates or isolate channel and report DTC"]
  THERM -->|"Yes"| MIX["Gamma-correct RGB mix and bounded fade"]
  MIX --> LIN["Publish LIN frames with checksum and payload counter"]
  LIN --> FB["Read per-channel current and NTC feedback"]
  FB --> CONF{"Two consecutive frames confirm"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot"]
  CONF -->|"Yes"| PUB["Publish AmbientStatus and AmbientFaultBitmap"]
  HOLD --> DIAG
  OFF --> PUB
  DERATE --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: theme sync, LIN failure and diagnostics (SYS.2 / SWE.2)

Realises `REQ-AMB-PT-001`, `REQ-AMB-SE-001`, `REQ-AMB-DI-002`.

```mermaid
sequenceDiagram
  participant HMI as HPC-CENTRAL theme HMI
  participant ZCU as ZCU-FL CAN FD gateway
  participant SYNC as SWC-BD-THEME-SYNC
  participant MIX as SWC-BD-RGB-MIX
  participant NODE as LIN RGB responder
  participant DIAG as SWC-BD-DIAG
  HMI->>ZCU: RgbTheme E2E Profile 2 CRC counter Data-ID
  ZCU->>SYNC: RTE theme with E2E status
  SYNC->>SYNC: Check drive mode door ajar and crash veto
  alt E2E valid and power mode RUN
    SYNC->>MIX: Target RGB and fade slope
    MIX->>NODE: LIN RGB frame with enhanced checksum and counter
    NODE-->>MIX: Channel current NTC and Response_Error
    MIX-->>ZCU: AmbientStatus nominal
  else Channel short or LIN 150 ms timeout
    NODE-->>SYNC: Response_Error or missing frame
    SYNC->>DIAG: Report ambient channel Dem event
    DIAG->>NODE: Isolate eFuse channel and preserve ASIL B rails
    DIAG->>ZCU: B2219 DTC snapshot
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-AMB-EN-003`, `REQ-AMB-FN-002`, `REQ-AMB-PT-002`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "ACCESS_STANDBY" as STANDBY
  state "THEME_IDLE" as IDLE
  state "FADE_TRANSITION" as FADE
  state "WELCOME_RAMP" as WELCOME
  state "THERMAL_DERATE" as DERATE
  state "LIMP_OFF_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: LIN wake 250 us to 5 ms or local switch
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> IDLE: Power mode RUN and coding CRC valid
  INIT --> LIMP: Coding CRC or self-test failure
  IDLE --> FADE: RgbTheme or drive-mode change
  FADE --> IDLE: Fade complete and channels confirmed
  IDLE --> WELCOME: Unlock welcome event
  WELCOME --> IDLE: Welcome delay elapsed
  IDLE --> DERATE: NTC above 95 degC or current limit
  FADE --> DERATE: Thermal limit during transition
  DERATE --> IDLE: Temperature recovered
  DERATE --> LIMP: Cut-out threshold 110 degC
  IDLE --> LIMP: E2E LIN timeout short circuit or crash off
  FADE --> LIMP: Channel fault or crash off
  LIMP --> IDLE: Fault cleared and authenticated reset
  IDLE --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> IDLE: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  IDLE --> STANDBY: IG off and standby timer elapsed
  STANDBY --> PARKED: Sleep delay 2 to 5 s and LIN go-to-sleep
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `RgbTheme`, `AmbientLampCmd` | `HPC-CENTRAL` / `ECU-IF-CDC` → `ZCU-FL` → `ECU-BD-AMB` | CAN FD / SOME-IP gateway, E2E Profile 2 | 100 ms / 300 ms | Hold last theme or off |
| `DriveModeState`, `WelcomeEvent`, `DoorAjarState` | `HPC-CENTRAL`, `ECU-BD-PEPS`, `ECU-BD-DOOR` → `ECU-BD-AMB` | CAN FD E2E or checksum + counter | 100 ms / 300 ms | No theme transition |
| `ShedCommand`, `CrashOffReq` | `ECU-EN-PWR`, `ECU-BD-BCM` → `ECU-BD-AMB` | CAN FD E2E Profile 2 | Event / 300 ms | All ambient off |
| `RgbSetpoint`, `FadeCmd` | `ECU-BD-AMB` → LIN RGB responders | LIN 2.2A / ISO 17987, 19.2 kbit/s, enhanced checksum + payload counter | 50 ms / 150 ms | Responder hardware off or last safe intensity |
| `AmbientStatus`, `AmbientFaultBitmap`, `ShedAck` | `ECU-BD-AMB` → `ECU-BD-BCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via gateway | 200 ms / 500 ms | Report fault; no ASIL B signal published |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 7, Ref 15]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | Partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `20ms_FadeTick` (fade ramp, event latch) | 20 ms | Medium-Low | QM non-ASIL | 0.8 ms | `SWC-BD-THEME-SYNC` |
| `50ms_RgbMixAndLinTx` (gamma mix, LIN schedule) | 50 ms | Medium-Low | QM non-ASIL | 1.5 ms | `SWC-BD-RGB-MIX`, `SWC-BD-LED-DRIVE` |
| `100ms_CommandInput` (E2E status, shed/crash veto) | 100 ms | Medium-Low | QM non-ASIL | 0.9 ms | `SWC-BD-THEME-SYNC`, `SWC-BD-DIAG` |
| `200ms_DiagAndPublish` (Dem, UDS, status PDU) | 200 ms | Low | QM non-ASIL | 1.8 ms | `SWC-BD-DIAG` |
| Background (NVM, CRC, sleep coordination) | Event | Lowest | QM non-ASIL | 2.0 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 48 KB flash and 14 KB RAM *(illustrative)* in `ZCU-FL` QM partition; static allocation only, no heap; CPU budget capped to protect ASIL B timing partitions.

---
