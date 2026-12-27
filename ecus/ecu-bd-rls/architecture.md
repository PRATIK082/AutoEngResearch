# ECU-BD-RLS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-RLS-001`, `SYS2-RLS-001`, `HWE-RLS-001` and `REQ-RLS-IF-001`.

```mermaid
flowchart TD
  subgraph OPT["Windscreen optical sensor node"]
    IR["Modulated IR emitter and driver"]
    PDW["Wide-angle ambient photodiode"]
    PDN["Narrow-angle tunnel photodiode optional"]
    PDR["Rain reflected IR photodiode"]
    AFE["Transimpedance AFE and ADC reference"]
    NODE["Optical MCU and LIN responder"]
    LDO["Low-Iq PMIC and LIN transceiver"]
  end
  subgraph ZFL["G2 ZCU-FL decision and diagnostic gateway"]
    LIN["LIN commander 19.2 kbit/s and UDSonLIN"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-RAIN-CLASS rain classification"]
    SWC2["SWC-BD-LUX-CLASS ambient lux classification"]
    SWC3["SWC-BD-LIN-IF frame integrity and E2E republication"]
    SWC4["SWC-BD-DIAG faults diagnostics and sleep"]
    DEC["ASIL B lighting and wiper decision runnables"]
    CANFD["CAN FD E2E publisher to lamps ADAS and BCM"]
  end
  IR --> PDR
  PDW --> AFE
  PDN --> AFE
  PDR --> AFE
  AFE --> NODE
  NODE --> LIN
  LDO --> NODE
  LDO --> LIN
  LIN --> SWC3
  SWC3 --> SWC1
  SWC3 --> SWC2
  SWC3 --> SWC4
  SWC1 --> DEC
  SWC2 --> DEC
  SWC4 --> DEC
  DEC --> CANFD
  SWC4 --> CANFD
  CANFD --> LAMPS["ECU-BD-LCM HLD-L HLD-R and WIPER"]
  CANFD --> HPC["HPC-ADAS ADB 7000 lx cut-off"]
```

### Diagram 2 — Optical signal path and fallback topology (HWE / G4)

Traces `REQ-RLS-FN-001`, `REQ-RLS-SF-002`, `REQ-RLS-EN-003`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> LDO["Low-Iq LDO under 3 uA"]
  LDO --> MCU["Optical sensor MCU"]
  LDO --> LINTR["LIN sleep-wake transceiver"]
  MCU -->|"modulated IR duty"| EMIT["IR emitter"]
  EMIT -->|"windscreen reflection"| RXP["Rain photodiode"]
  AMB["Wide and narrow ambient photodiodes"] --> AFE["Demodulator and ADC"]
  RXP --> AFE
  AFE --> MCU
  MCU -->|"lux rain validity counter checksum"| LINTR
  LINTR -->|"LIN 19.2 kbit/s"| ZCU["ZCU-FL LIN commander"]
  ZCU --> VAL{"Self-test and plausibility OK"}
  VAL -->|"Yes"| DEC["ASIL B lamp and wiper decision"]
  VAL -->|"No"| INVALID["INVALID sentinel 0xFFFF and DTC"]
  INVALID --> FALL["Manual or fail-to-ON dipped beam and fixed intermittent wipe"]
  DEC --> FALL
```

### Diagram 3 — Functional decision flow and INVALID branch (FR / ALG)

Realises `REQ-RLS-FN-001`, `REQ-RLS-FN-002`, `REQ-RLS-SF-002`, `REQ-RLS-PT-001`.

```mermaid
flowchart TD
  WAKE["Wake and supply check"] --> SELF{"Optical self-test and ADC rail OK"}
  SELF -->|"No"| INVALID["Set validity INVALID lux sentinel 0xFFFF and report DTC"]
  SELF -->|"Yes"| SAMPLE["Sample IR reflection wide and narrow ambient"]
  SAMPLE --> RANGE{"Range saturation and step plausibility OK"}
  RANGE -->|"No"| DEB{"Debounce confirmed fault"}
  DEB -->|"No"| SAMPLE
  DEB -->|"Yes"| INVALID
  RANGE -->|"Yes"| CONTAM{"Contamination and stuck-sensor check OK"}
  CONTAM -->|"No"| INVALID
  CONTAM -->|"Yes"| FILT["Filter lux and rain with wiper-pass blanking"]
  FILT --> FRAME["Assemble LIN frame with counter and checksum"]
  FRAME --> ZCU["ZCU-FL E2E check and UN R48 Annex 13 dwell timers"]
  INVALID --> ZCU
```

### Diagram 4 — Interaction sequence: RLS reporting and INVALID fallback (SYS.2 / SWE.2)

Realises `REQ-RLS-PT-001`, `REQ-RLS-PT-002`, `REQ-RLS-SE-001`, `REQ-RLS-SF-002`.

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FL LIN commander
  participant SENSE as Optical sensor SWC set
  participant FE as Optical front end
  participant DEC as ZCU-FL lighting and wiper decision
  participant DEM as Dem and FiM
  ZCU->>SENSE: LIN header poll RLS_LightRainSts at configured 20 ms or 100 ms
  FE-->>SENSE: IR reflection wide ambient and narrow ambient ADC samples
  SENSE->>SENSE: Self-test demodulate filter debounce plausibility
  alt Measurement valid
    SENSE-->>ZCU: 0x3D lux rain validity counter checksum
    ZCU->>DEC: E2E protected AmbientLux RainIntensity
    DEC->>DEC: Apply UN R48 Annex 13 ON 2 s and OFF 5 to 300 s timers
  else Self-test fail saturation contamination or LIN timeout
    SENSE-->>ZCU: 0x3D INVALID sentinel 0xFFFF and fault status
    ZCU->>DEM: Report B2214 or U0140 with snapshot
    ZCU->>DEC: Sensor INVALID
    DEC->>DEC: Manual or fail-to-ON dipped beam and fixed intermittent wipe
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-RLS-EN-003`, `REQ-RLS-FN-001`, `REQ-RLS-SF-002`.

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "INIT_AND_OPTICAL_SELFTEST" as INIT
  state "RUN_VALID" as RUN
  state "STANDBY_REDUCED_DUTY" as STANDBY
  state "CONTAMINATION_MONITOR" as CONTAM
  state "LIMP_HOME_INVALID" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> SLEEP
  SLEEP --> INIT: LIN wake 250 us to 5 ms or KL15
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> RUN: Master mode request and self-test pass
  INIT --> LIMP: Self-test failure or calibration CRC invalid
  RUN --> CONTAM: Fouling ice or condensation detected
  CONTAM --> RUN: Contamination cleared and valid window recovered
  CONTAM --> LIMP: Confidence lost
  RUN --> LIMP: ADC saturation emitter fault stuck value or step implausible
  LIMP --> RUN: Fault cleared self-test pass and 3 valid frames
  RUN --> SERVICE: Authorised tester and electrical window valid
  SERVICE --> RUN: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  RUN --> STANDBY: Master standby request
  STANDBY --> SLEEP: LIN go-to-sleep and sleep delay 2 to 5 s
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `RLS_LightRainSts` | `ECU-BD-RLS` optical node → `ZCU-FL` | LIN 2.2A / ISO 17987, enhanced checksum + rolling counter | 20 ms or 100 ms *(open calibration profile)* / 60 ms or 1 s *(matching timeout)* | `validity = INVALID`, lux `0xFFFF` |
| `AmbientLux`, `RainIntensity`, `SensorStatus` | `ZCU-FL` → `ECU-BD-LCM`, `ECU-BD-HLD-L/R`, `ECU-BD-WIPER`, `HPC-ADAS` | CAN FD E2E Profile 2, little-endian | 20–100 ms / 60 ms or 1 s *(profile dependent)* | Hold predicate false → manual/fail-to-ON dipped beam and fixed intermittent wipe |
| `WiperStrokeStatus`, `VehicleSpeed` | `ZCU-FL` / `ECU-CH-ESC` → `ECU-BD-RLS` | LIN / CAN FD checksum + counter | 20–100 ms / 150 ms | No blanking; conservative debounce |
| `DefrostActive`, `HazardCmd` | `ECU-BD-CLIM-Z` / `ECU-BD-LCM` → `ZCU-FL` | CAN FD E2E Profile 2 | Event / 300 ms | No contamination-clear assumption |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and sensor NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 7, Ref 15]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve INVALID safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_OpticalSample` (IR drive and photodiode ADC) | 10 ms | High | QM / ASIL-A interface | 0.9 ms | `SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS` |
| `20ms_FilterAndPlausibility` (demodulation, debounce, contamination) | 20 ms | High | QM / ASIL-A interface | 1.5 ms | `SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS` |
| `20ms_or_100ms_LinResponse` (LIN frame assembly at configured profile) | 20 ms or 100 ms *(profile)* | High | QM / ASIL-A interface | 0.8 ms | `SWC-BD-LIN-IF` |
| `100ms_DiagAndPublish` (E2E republication, Dem, UDS) | 100 ms | Low | QM / ASIL B zone monitor | 1.8 ms | `SWC-BD-LIN-IF`, `SWC-BD-DIAG` |
| Background (NVM, CRC, sleep/wake coordination) | Event | Lowest | QM | 1.5 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 40 KB flash and 12 KB RAM *(illustrative)* for the sensor node plus `ZCU-FL` gateway allocation; static allocation only, no heap.

---
