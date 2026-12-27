# SWC-ZFL-PWR-EFUSE

**Parent ECU:** `ZCU-FL`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-fl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md).

### 5.2 SWC-2 — `SWC-ZFL-PWR-EFUSE` (Power Distribution / eFuse & Sleep-Wake Supervision)

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  subgraph WAKE["Wake sources"]
    PEPS["Authenticated PEPS wake"]
    CANW["CAN FD partial networking wake"]
    TC10["TC10 Ethernet wake"]
    TIMER["Scheduled timer"]
  end
  subgraph SWC["SWC-ZFL-PWR-EFUSE ASIL-D"]
    ATTR["Wake source attribution"]
    SEQ["Rail sequence arbiter"]
    TRIP["Overcurrent and thermal supervisor"]
    DUAL["Dual-inverted safety rail state"]
    SLEEP["Sleep readiness and quiescence"]
    DEM["Dem event reporter"]
  end
  subgraph HW["Power hardware"]
    SPI["SPI smart power switch array"]
    PMIC["PMIC and safety island supply"]
    RAILS["FL comfort and lighting rails"]
  end
  PEPS --> ATTR
  CANW --> ATTR
  TC10 --> ATTR
  TIMER --> ATTR
  ATTR --> SEQ
  SEQ --> DUAL
  TRIP --> DUAL
  DUAL --> SPI
  SPI --> RAILS
  PMIC --> SEQ
  SEQ --> SLEEP
  SLEEP --> DEM
  TRIP --> DEM
```

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  A["Wake event or cyclic supervisor tick"] --> B{"Wake source authenticated"}
  B -->|No| X["Ignore wake and keep sleep state"]
  B -->|Yes| C{"Supply voltage in valid range"}
  C -->|No| Y["Inhibit non-safety rails and report undervoltage"]
  C -->|Yes| D{"Load channel current below trip threshold"}
  D -->|No| E["Disable channel latch and isolate rail"]
  D -->|Yes| F{"Board temperature below derate threshold"}
  F -->|No| G["Shed lowest priority comfort rail"]
  F -->|Yes| H["Enable rail sequence and set dual-inverted state"]
  E --> Z["Dem eFuse trip DFC and freeze-frame"]
  G --> Z
  H --> Q{"Sleep request and all nodes quiescent"}
  Q -->|No| A
  Q -->|Yes| S["Issue LIN Go-to-Sleep and TC10 sleep"]
```

#### 5.2.3 Sequence diagram

```mermaid
sequenceDiagram
  participant SRC as "Authenticated wake source"
  participant PWR as "SWC-ZFL-PWR-EFUSE"
  participant SW as "Smart power switch array"
  participant ISL as "Safety island"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant DEM as "Dem"
  SRC->>PWR: Wake event and source ID
  PWR->>PWR: Verify authentication and supply range
  PWR->>SW: Enable safety-island and controller rails first
  SW-->>PWR: Power-good status
  PWR->>ISL: Release reset and check dual-inverted state
  PWR->>SW: Staged enable of FL comfort and lighting rails
  SW-->>PWR: Channel current and temperature telemetry
  alt Overcurrent detected
    SW-->>PWR: Trip status channel N
    PWR->>SW: Latch channel N off
    PWR->>DEM: Report eFuse trip DFC
    PWR->>ZGW: Publish degraded eFuseStatus
  else Normal
    PWR->>ZGW: Publish eFuseStatus all rails OK
  end
```

#### 5.2.4 State machine view

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_ATTRIB: Authenticated wake event
  SLEEP --> SLEEP: Unauthenticated wake ignored
  WAKE_ATTRIB --> STAGED_ENABLE: Supply valid and wake attributed
  WAKE_ATTRIB --> UNDERVOLTAGE_HOLD: Supply out of range
  STAGED_ENABLE --> RUN: All required rails power-good
  STAGED_ENABLE --> FAULT_ISOLATED: eFuse trip during inrush
  RUN --> FAULT_ISOLATED: Channel overcurrent or overtemperature
  RUN --> THERMAL_DERATE: Board temperature above threshold
  THERMAL_DERATE --> RUN: Temperature recovered
  FAULT_ISOLATED --> RUN: Channel latched off and remaining rails healthy
  RUN --> SLEEP_PREP: Sleep request and no active load
  SLEEP_PREP --> SLEEP: LIN Go-to-Sleep and TC10 sleep confirmed
  UNDERVOLTAGE_HOLD --> STAGED_ENABLE: Supply recovered
```

#### 5.2.5 Ports, scheduling, calibration and failure modes

| Aspect | Specification |
|---|---|
| Inputs | Wake lines / CAN FD PN / TC10 / timer; PMIC supply voltage and reset status; SPI current and temperature telemetry per eFuse channel; sleep readiness from `SWC-ZFL-RIM-IO` and `SWC-ZFL-ZGW-TSN` |
| Outputs | SPI rail-enable and latch-reset commands; `eFuseStatus` E2E-protected signal; dual-inverted safety-rail state to safety island; Dem events; wake-source attribution to `ECU-NW-CGW` |
| Scheduling | 5 ms cyclic telemetry supervision *(illustrative)*, WCET <= 1 ms *(illustrative)*, ASIL-D partition; wake attributed in interrupt context with bounded deferral; sleep check at 100 ms *(illustrative)* |
| Calibration *(illustrative)* | `RailSequenceDelayMs` per rail, `OvercurrentTripUs`, `OvertemperatureThresholdDegC`, `DerateshedPriorityTable`, `SleepDebounceMs` = 500, `QuiescentTargetMa` = 5 |
| Failure modes | SPI comm loss to smart switches; stuck-on rail MOSFET; false wake attribution; inrush overcurrent trip; board overtemperature; dual-inverted state disagreement |
| Safe state | Latch affected channel off; retain safety-island supply; dual-inverted mismatch drives zone degraded state within FTTI <= 20 ms *(illustrative)* |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B11E0-13` (eFuse channel open/short), `B11E1-0B` (overtemperature derate), `U0100-87` (PMIC/SPI comm loss), `B11E2-62` (wake signal plausibility); DID `0xF190` rail state, `0xF19C` quiescence telemetry, RID `0x0302` rail isolation self-test; write services gated by `0x29` |
