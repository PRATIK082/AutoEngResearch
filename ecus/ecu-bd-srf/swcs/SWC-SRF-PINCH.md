# SWC-SRF-PINCH

**Parent ECU:** `ECU-BD-SRF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

### 5.1 `SWC-SRF-PINCH` — Dual-Channel Pinch Detector and Reversal Arbiter

**Responsibility.** Fuse motor current, Hall velocity/position and optional pinch-strip feedback to detect obstructions before 100 N in the 4–200 mm zone while rejecting road bumps per QC/T 1210-2024 para 4.1.1 [Ref 8, Ref 10, Ref 12]; command immediate H-bridge cut-off and reversal within FHTI.

**Implements**: `SWE1-SRF-001`, `REQ-SRF-FN-001`, `REQ-SRF-FN-002`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CURR["Motor current and derivative"] --> FUSE["Dual-channel plausibility fusion"]
  HALL["Hall velocity and position"] --> FUSE
  STRIP["Optional pinch strip"] --> FUSE
  BUMP["Chassis acceleration and road-bump model"] --> FUSE
  CFG["NVM pinch thresholds and market coding"] --> FUSE
  FUSE --> REV["Reversal and cut-off decision"]
  REV --> DRV["SWC-SRF-DRIVE H-bridge"]
  REV --> DEM["Dem reversal event"]
  WDG["SBC watchdog"] --> REV
```

Traces: `REQ-SRF-FN-001`, `REQ-SRF-SF-002`, `REQ-SRF-CF-003`, [Ref 8, Ref 12].

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["2 ms pinch runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["Inhibit express close, current-only pinch, Dem"]
  CFG -->|"Yes"| ZONE["Closing in 4 to 200 mm zone"]
  ZONE -->|"No"| MON["Monitor current and Hall plausibility"]
  ZONE -->|"Yes"| BUMP["Road-bump signature vs pinch signature"]
  BUMP -->|"Bump only"| MON
  BUMP -->|"Pinch on current OR Hall OR strip"| REV["Cut H-bridge and command reverse"]
  MON --> PL["Sensor plausibility fault"]
  PL -->|"Yes"| SAFE2["Motor off and Dem sensor fault"]
  PL -->|"No"| OUT["Publish PinchStatus"]
  REV --> TRAVEL["Drive reversal until compliant opening"]
  TRAVEL --> DEM["Dem reversal and nuisance counter"]
  SAFE --> DEM
  SAFE2 --> DEM
```

Traces: `REQ-SRF-FN-002`, `REQ-SRF-DI-002`; thresholds *(illustrative)* pending 100 N test-bench calibration.

#### 5.1.3 Interaction sequence (obstruction reversal with dual-channel confirmation)

```mermaid
sequenceDiagram
  participant "SWC-SRF-DRIVE" as DRV
  participant "SWC-SRF-PINCH" as PINCH
  participant "Current and Hall sensing" as SENS
  participant "H-bridge" as HB
  participant "Dem" as DEM
  DRV->>PINCH: "Closing active and zone 4 to 200 mm"
  SENS-->>PINCH: "Current slope rising and Hall velocity falling"
  PINCH->>HB: "Immediate cut-off within FHTI"
  PINCH->>DRV: "Reversal request with dual-inverted word"
  DRV->>HB: "Reverse enable and PWM"
  HB-->>SENS: "Motor current and Hall position"
  SENS-->>PINCH: "Opening confirmed >= compliant travel"
  PINCH->>DEM: "Dem pinch reversal with current and position snapshot"
```

Traces: `REQ-SRF-PT-001`, `REQ-SRF-SF-002`, `REQ-SRF-FN-001`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "PINCH_IDLE" as IDLE
  state "MONITOR_CLOSE" as MON
  state "BUMP_REJECT" as BUMP
  state "REVERSING" as REV
  state "SENSOR_FAULT" as FAULT
  state "COMPLIANT_OPEN" as OPEN
  [*] --> IDLE
  IDLE --> MON: "Close command valid"
  MON --> BUMP: "Bump signature classified"
  BUMP --> MON: "Close motion resumed"
  MON --> REV: "Pinch signature on either channel"
  REV --> OPEN: "Compliant reopening position reached"
  OPEN --> IDLE: "Reset and command cleared"
  MON --> FAULT: "Channel disagreement or ADC invalid"
  FAULT --> IDLE: "Fault cleared and relearned"
```

Traces: `REQ-SRF-FN-001`, `REQ-SRF-FN-002`, `REQ-SRF-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Motor current and derivative, Hall velocity/position, pinch-strip state, chassis acceleration, NVM pinch thresholds, market predicate coding, `PowerModeState`. |
| **Outputs** | `PinchReversalReq`, `HBridgeCutOffReq`, `PinchStatus`, `NuisanceReversalCount`, `Dem` events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL-B partition; hardware comparator path independent of scheduler; WCET <= 30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | Current slope threshold, Hall velocity drop, bump filter window, temperature/ageing compensation, reversal travel predicate *(illustrative)* to be calibrated against 100 N / 4–200 mm test-bench traces across 9–16 V and −30 °C to 80 °C [Ref 8, Ref 12]. |
| **Failure modes / DTC / UDS** | Pinch reversal event `B2211-01` *(illustrative)*; current-sensor plausibility `B2211-02` *(illustrative)*; Hall channel disagreement `B2211-03` *(illustrative)*; reversal timeout `B2211-04` *(illustrative)*; read via `0x19`, clear via `0x14`, pinch learn via `0x31` [Ref 5]. |

---
