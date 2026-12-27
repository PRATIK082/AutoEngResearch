# SWC-BD-MIR-FOLD

**Parent ECU:** `ECU-BD-MIRROR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

### 5.1 `SWC-BD-MIR-FOLD` — Fold, Adjustment, Memory and Jam Supervision

**Responsibility.** Convert validated `MirrorFoldCmd`, `MirrorAdjustCmd`, `MemoryRecallCmd` and `GearState` into H-bridge/LIN motor commands with dual-inverted enables, Hall travel feedback and independent current cut-off. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["MirrorFoldCmd and LockState via RTE"] --> E2E["E2EXf and SecOC status gate"]
  IN2["MemoryProfile and GearState"] --> E2E
  CFG["NVM CRC-checked travel limits"] --> ARB["Fold and adjust arbiter"]
  E2E --> ARB
  ARB --> EN["Dual-inverted enable and retry limiter"]
  SENS["Hall travel and motor current ADC"] --> SUP["Jam and stall supervisor"]
  SUP --> EN
  EN --> HB["H-bridge and LIN fold commander"]
  HB --> MOT["Fold and X Y motors"]
  SUP --> FAULT["Fault classifier and cooldown"]
  FAULT --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HB
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-SF-002`, `REQ-MIR-PT-001`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CRC["NVM coding CRC valid"]
  CRC -->|"No"| SAFE["Inhibit auto-fold, hold position, Dem NVM fault"]
  CRC -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Hold last safe position and Dem comm fault"]
  E2E -->|"Yes"| STAT["Stationary P and no manual adjust"]
  STAT -->|"No"| SAFE
  STAT -->|"Yes"| JAM["Current above trip or Hall no-progress"]
  JAM -->|"Yes"| CUT["Hardware cut-off and Dem fold stall"]
  CUT --> COOL["Retry count bounded, cooldown timer start"]
  JAM -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate and travel-time extension"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and drive toward end-stop"]
  DERATE --> CONF["Hall end-stop confirmation"]
  DRIVE --> CONF
  CONF --> END["Publish MirrorFoldStatus and position to DIAG"]
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-SF-003`, `REQ-MIR-DI-003`; force/current/time thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (fold jam and secured fold learn)

```mermaid
sequenceDiagram
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-FOLD" as FOLD
  participant "H-bridge and Hall" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  DIAG->>FOLD: "MirrorFoldCmd FOLD with E2E"
  FOLD->>HW: "Dual-inverted enable and PWM"
  HW-->>FOLD: "Hall no-progress and current spike"
  FOLD->>HW: "Independent hardware cut-off within 2 ms"
  FOLD->>DEM: "Dem_SetEventStatus fold stall with voltage current Hall"
  DCM->>DIAG: "UDS 0x10 then 0x29 Authentication"
  DIAG-->>DCM: "Authentication OK"
  DCM->>DIAG: "UDS 0x31 RoutineControl fold learn"
  DIAG->>FOLD: "Calibrated learn request"
  FOLD-->>DIAG: "Learn result and CRC-protected NVM write"
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-DI-003`, `REQ-MIR-SE-002`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "FOLD_IDLE" as IDLE
  state "FOLDING" as FOLDING
  state "UNFOLDING" as UNFOLDING
  state "JAM_CUT_OFF" as JAM
  state "COOLDOWN" as COOL
  state "SAFE_HOLD" as HOLD
  [*] --> IDLE
  IDLE --> FOLDING: "Valid fold request and stationary"
  IDLE --> UNFOLDING: "Valid unfold request"
  FOLDING --> IDLE: "Hall end-stop confirmed"
  UNFOLDING --> IDLE: "Hall end-stop confirmed"
  FOLDING --> JAM: "Current trip or Hall no-progress"
  UNFOLDING --> JAM: "Current trip or Hall no-progress"
  JAM --> COOL: "Dem stored and retries bounded"
  COOL --> IDLE: "Cooldown expired and self-test pass"
  IDLE --> HOLD: "E2E or SecOC invalid or NVM CRC invalid"
  HOLD --> IDLE: "Valid communication and fault cleared"
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-SF-003`, `REQ-MIR-EN-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `MirrorFoldCmd`, `MirrorAdjustCmd`, `MemoryRecallCmd`, `LockState`, `GearState`, `ShedCommand` via RTE; Hall/current/temperature ADC; NVM travel limits; `E2EXf`/SecOC return codes. |
| **Outputs** | `MirrorFoldStatus`, `MirrorPosEstimate`, `Dem` events, H-bridge PWM and LIN fold frames, dual-inverted enable word to SBC cut-off logic. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; 2 ms hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 11]. |
| **Calibration** | Nominal fold current, trip curve, Hall counts, end-stop timeout, retry bound, cooldown, X/Y travel limits, kerb-tilt angle, memory tolerance *(illustrative)*; CRC-protected NVM per `VAR-*` [Ref 14]. |
| **Failure modes / DTC / UDS** | Fold obstruction `B2220-01` *(illustrative)*; motor stall `B2220-02`; NVM CRC `B2220-05`; E2E invalid `U0140`; SecOC reject `U0100`; read via `0x19`, clear via `0x14`, fold learn via `0x31` behind `0x27`/`0x29` [Ref 16, Ref 17]. |
