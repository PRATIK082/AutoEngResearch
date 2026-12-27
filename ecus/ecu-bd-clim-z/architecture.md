# ECU-BD-CLIM-Z Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-CLIMZ-001`, `SYS2-CLIMZ-001`, `HWE-CLIMZ-001` and `REQ-CLIMZ-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers and clients"]
    CENT["HPC-CENTRAL HMI coding and OTA"]
    RLS["ECU-BD-RLS ambient lux and rain"]
    BCM["ECU-BD-BCM defrost switch and crank shed"]
    REAR["ZCU-RL and ZCU-RR rear zone bridge"]
  end
  subgraph ZFL["G2 ZCU-FL climate function"]
    CANFD["CAN FD and SOME-IP gateway E2E Profile 2"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-ZONE-SETPOINT zone and defrost arbitration"]
    SWC2["SWC-BD-AIR-DIST flap and blower control"]
    SWC3["SWC-BD-REAR-BRIDGE rear LIN gateway"]
    SWC4["SWC-BD-DIAG faults diagnostics and sleep"]
    LIN["LIN commander flap and blower channel"]
    EFUSE["Smart eFuse front and rear blower groups"]
  end
  subgraph AHU["Air-handling edge modules"]
    FLAP["5 to 8 LIN blend and mode flap actuators"]
    BLOWF["Front blower LIN power module"]
    BLOWR["Rear blower LIN power module"]
    SENS["Cabin and rear temperature and humidity sensors"]
  end
  CENT --> CANFD
  RLS --> CANFD
  BCM --> CANFD
  REAR <--> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC4
  SWC1 --> SWC2
  SWC1 --> SWC3
  SWC4 --> SWC2
  SWC4 --> SWC3
  SWC2 --> LIN
  SWC3 --> LIN
  SWC2 --> EFUSE
  EFUSE --> BLOWF
  EFUSE --> BLOWR
  LIN --> FLAP
  LIN --> BLOWF
  LIN --> BLOWR
  SENS --> CANFD
  FLAP --> LIN
  BLOWF --> LIN
  BLOWR --> LIN
  SWC4 --> CANFD
```

### Diagram 2 — Power and signal path with defrost redundancy topology (HWE / G1 / G4)

Traces `REQ-CLIMZ-SF-001`, `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-EN-002`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> EFDEF["Front defrost blower eFuse with I2t"]
  KL30 --> EFFRONT["Front comfort blower eFuse"]
  KL30 --> EFREAR["Rear blower eFuse"]
  EFDEF --> BLOWF["Front blower power stage"]
  EFFRONT --> BLOWF
  EFREAR --> BLOWR["Rear blower power stage"]
  MCU["ZCU-FL ASIL B defrost partition"] -->|"LIN DefrostCmd"| BLOWF
  MCU -->|"LIN FlapPosCmd"| FLAP["Mode and recirculation flaps"]
  FLAP --> Hall["Hall end-stop feedback"]
  Hall -->|"checksum and counter"| MCU
  BLOWF --> Cur["Blower current and thermal sense"]
  Cur --> MCU
  COMP["Hardware stall and overcurrent cut-off"] -->|"independent cut"| BLOWF
  COMP -->|"spring return fresh air"| FLAP
  PEER["G4 ZCU-RL peer defrost mirror"] <-->|"CAN FD heartbeat"| MCU
  PEER -->|"rear blower defrost fallback"| BLOWR
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-CLIMZ-FN-001`, `REQ-CLIMZ-FN-002`, `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-EN-003`.

```mermaid
flowchart TD
  CMD["Receive ClimateSetpoint DefrostReq ShedCommand and sensors"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| LIMP["Command fresh-air defrost default and report DTC"]
  E2E -->|"Valid"| DEF{"Defrost or demist request active"}
  DEF -->|"Yes"| MAX["Recirculation OFF defrost flap and max available blower"]
  DEF -->|"No"| SHED{"Crank shed active"}
  SHED -->|"Yes"| REAROFF["Shed rear blower while keeping front defrost capability"]
  SHED -->|"No"| THERM{"Blower current and flap Hall plausible"}
  THERM -->|"No"| STALL["Isolate fault command defrost default if achievable"]
  THERM -->|"Yes"| APPLY["Compute zone setpoints and bounded flap and blower commands"]
  APPLY --> LIN["Publish LIN frames with checksum and payload counter"]
  LIN --> FB["Read flap Hall blower current and cabin temperature"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot"]
  CONF -->|"Yes"| PUB["Publish DefrostActive ClimateZoneStatus BlowerFaultBitmap"]
  LIMP --> DIAG
  MAX --> PUB
  REAROFF --> PUB
  STALL --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: defrost override and flap stall fallback (SYS.2 / SWE.2)

Realises `REQ-CLIMZ-PT-002`, `REQ-CLIMZ-SE-001`, `REQ-CLIMZ-SF-002`.

```mermaid
sequenceDiagram
  participant BCM as ECU-BD-BCM defrost switch
  participant ZCU as ZCU-FL CAN FD gateway
  participant ZONE as SWC-BD-ZONE-SETPOINT
  participant AIR as SWC-BD-AIR-DIST
  participant NODE as LIN flap and blower responders
  participant DIAG as SWC-BD-DIAG
  BCM->>ZCU: DefrostReq E2E Profile 2 and SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>ZONE: RTE defrost request with E2E status
  alt E2E valid and blower healthy
    ZONE->>AIR: Defrost priority recirculation OFF and max blower
    AIR->>NODE: LIN mode flap and blower frames with counter
    NODE-->>AIR: Hall flap position blower current and temperature
    AIR-->>ZCU: DefrostActive and ClimateZoneStatus
  else Flap stall or E2E failure or eFuse trip
    NODE-->>AIR: Stall or Response_Error
    AIR->>NODE: Fresh-air defrost default and blower stage limit
    AIR->>DIAG: Report B2216-02 or B2216-04 snapshot
    DIAG->>ZCU: Defrost degraded warning request
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-CLIMZ-EN-003`, `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-PT-002`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "ACCESS_STANDBY" as STANDBY
  state "ZONE_REGULATE" as ZONE
  state "DEFROST_PRIORITY" as DEFROST
  state "REAR_ZONE_BRIDGE" as REAR
  state "FLAP_STALL_RECOVERY" as STALL
  state "THERMAL_DERATE" as DERATE
  state "LIMP_DEFROST_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: LIN wake 250 us to 5 ms or preconditioning wake
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> ZONE: Power mode RUN and coding CRC valid
  INIT --> LIMP: Coding CRC or self-test failure
  ZONE --> DEFROST: Defrost or demist request valid
  ZONE --> REAR: Rear setpoint active and rear bus healthy
  REAR --> ZONE: Rear request complete or rear timeout
  DEFROST --> ZONE: Defrost cleared and demist hysteresis elapsed
  ZONE --> STALL: Flap Hall no-progress or stall
  DEFROST --> DERATE: Blower current or junction limit
  DERATE --> DEFROST: Temperature recovered
  DERATE --> LIMP: Blower thermal cut-off
  STALL --> ZONE: Reversal or recovery complete
  STALL --> LIMP: Stall persists with defrost flap blocked
  ZONE --> LIMP: E2E SecOC LIN timeout or eFuse trip
  DEFROST --> LIMP: Defrost E2E failure or blower loss
  LIMP --> ZONE: Fault cleared and authenticated reset
  ZONE --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> ZONE: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  ZONE --> STANDBY: IG off and standby timer elapsed
  STANDBY --> PARKED: Sleep delay 2 to 5 s and LIN go-to-sleep
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `DefrostReq` | `ECU-BD-BCM` / `ECU-BD-RLS` / `HPC-CENTRAL` → `ZCU-FL` → `ECU-BD-CLIM-Z` | CAN FD, E2E Profile 2, SecOC MAC | 50 ms / 300 ms | Local fresh-air defrost default |
| `ClimateSetpoint`, `AirDistCmd`, `RearSetpoint` | `HPC-CENTRAL` / `ZCU-RL/RR` → `ECU-BD-CLIM-Z` | CAN FD E2E Profile 2, SOME/IP client gateway | 100 ms / 300 ms | Hold last zone setpoint, defrost unaffected |
| `ShedCommand`, `EFuseTrip` | `ECU-EN-PWR`, `ECU-EN-EFUSE` → `ZCU-FL` | CAN FD E2E + hardware eFuse group | Event / 100 ms | Shed rear blower first, preserve front defrost |
| `FlapPosCmd`, `BlowerDutyCmd` | `ECU-BD-CLIM-Z` → LIN flap/blower responders | LIN 2.2A / ISO 17987, 19.2–20 kbit/s, enhanced checksum + counter | 20–50 ms / 150 ms | Spring return fresh-air flap, responder blower off |
| `DefrostActive`, `ClimateZoneStatus`, `BlowerFaultBitmap` | `ECU-BD-CLIM-Z` → `ECU-BD-BCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via gateway | 100 ms / 300 ms | Report defrost degraded, no exterior-light command |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 7, Ref 16]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve defrost-safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, flap Hall, blower current) | 10 ms | Highest | ASIL B | 1.2 ms | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-DIAG` |
| `20ms_DefrostAndBlower` (defrost priority, blower duty) | 20 ms | High | ASIL B | 2.0 ms | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-AIR-DIST` |
| `50ms_LinAirDistTx` (flap/blower LIN schedule) | 50 ms | High | ASIL B / QM | 1.6 ms | `SWC-BD-AIR-DIST`, `SWC-BD-REAR-BRIDGE` |
| `100ms_ZoneRegulation` (setpoint math, rear bridge) | 100 ms | Medium | QM | 2.4 ms | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-REAR-BRIDGE` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-DIAG` |
| Background (NVM, CRC, parked low-Iq coordination) | Event | Lowest | QM | 2.8 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 88 KB flash and 22 KB RAM *(illustrative)* within `ZCU-FL`; static allocation only, no heap.

---
