# SWC-PTG-DRIVE

**Parent ECU:** `ECU-BD-PTG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

### 5.2 `SWC-PTG-DRIVE` — H-Bridge, Power Latch and Hardware Cut-Off

**Responsibility.** Convert validated open/close/reversal requests into dual-inverted H-bridge direction enables, supervise the power latch and enforce crash inhibit, stall cut-off and hardware comparator cut-off independent of MCU software [Ref 10, Ref 13].

**Implements**: `SWE1-PTG-001`, `REQ-PTG-FN-003`, `REQ-PTG-SF-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["TailgateCmd and ReversalReq"] --> E2E["RTE E2EXf and SecOC check"]
  CRASH["CrashInhibitClose and ShedCommand"] --> ARB["Drive and latch arbiter"]
  E2E --> ARB
  ARB --> DIR["Dual-inverted direction and latch enable"]
  SUP["eFuse comparator and thermal sense"] --> DIR
  DIR --> HB["H-bridge pre-driver and latch release"]
  HB --> M["Lift motor and power latch"]
  SBC["SBC independent watchdog"] --> CUT["Hardware cut-off gate"]
  CUT --> HB
  ARB --> DEM["Dem stall and latch fault reporting"]
```

Traces: `REQ-PTG-FN-003`, `REQ-PTG-SF-003`, `REQ-PTG-EN-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms drive runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["All H-bridge enables off and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Motor off, hold latch, Dem"]
  E2E -->|"Yes"| INH["Crash inhibit or shed active"]
  INH -->|"Yes"| STOP["Inhibit close, release latch on crash"]
  INH -->|"No"| REV["Pinch pause or reversal active"]
  REV -->|"Yes"| OPEN["Cut or reverse until safe position"]
  REV -->|"No"| TRIP["eFuse or hardware comparator trip"]
  OPEN --> TRIP
  TRIP -->|"Yes"| CUT["Hardware cut-off and latch-off"]
  TRIP -->|"No"| STALL["Motor stall timeout 2 s and no Hall progress"]
  STALL -->|"Yes"| LATCH["Latch DTC and disable drive"]
  STALL -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate"]
  TEMP -->|"No"| DRIVE["Apply dual-inverted enable and drive"]
  DERATE --> DRIVE
  CUT --> DEM["Dem snapshot voltage current position"]
  LATCH --> DEM
```

Traces: `REQ-PTG-FN-003`, `REQ-PTG-SF-003`, `REQ-PTG-EN-003`; stall timeout *(illustrative)*.

#### 5.2.3 Interaction sequence (crash latch release and hardware stall cut-off)

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "SWC-PTG-DRIVE" as DRV
  participant "eFuse and SBC" as HW
  participant "H-bridge and latch" as HB
  participant "Dem" as DEM
  SRS->>DRV: "CrashUnlockReq and CrashInhibitClose with E2E"
  DRV->>HB: "Clear close enable and release power latch"
  DRV->>HB: "Dual-inverted close word invalid"
  HW-->>DRV: "Overcurrent comparator trip"
  HW->>HB: "Hardware cut-off without MCU intervention"
  DRV->>DEM: "Dem stall and overcurrent snapshot"
```

Traces: `REQ-BD-FN-004`, `REQ-PTG-SF-003`, `REQ-PTG-EN-003`, FMVSS 206 [Ref 11].

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "MOTOR_OFF" as OFF
  state "CLOSING" as CLOSE
  state "OPENING" as OPEN
  state "PAUSED" as PAUSE
  state "REVERSING" as REV
  state "STALL_LATCH" as STALL
  state "EFUSE_TRIP" as TRIP
  state "CRASH_INHIBIT" as CRASH
  [*] --> OFF
  OFF --> CLOSE: "E2E OK and close command"
  OFF --> OPEN: "E2E OK and open command"
  CLOSE --> PAUSE: "PinchPauseReq"
  PAUSE --> REV: "Obstacle persists or retry"
  PAUSE --> CLOSE: "Obstacle cleared and confirmed"
  REV --> OPEN: "Safe opening confirmed"
  OPEN --> OFF: "End-stop or height reached"
  CLOSE --> CRASH: "Valid crash or shed inhibit"
  OPEN --> CRASH: "Valid crash or shed inhibit"
  CRASH --> OFF: "Close enables cleared and latch released"
  CLOSE --> STALL: "Stall timeout and no Hall progress"
  CLOSE --> TRIP: "Hardware comparator trip"
  STALL --> OFF: "Fault cleared and calibrated retry"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
```

Traces: `REQ-PTG-FN-003`, `REQ-PTG-SF-003`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `TailgateCmd`, `PinchPauseReq`, `PinchReversalReq`, `CrashInhibitClose`, `ShedCommand`, current/temperature ADC, Hall and latch switch, NVM eFuse curves. |
| **Outputs** | H-bridge PWM and direction, power-latch drive, dual-inverted safety enable word, `DriveStatus`, `LatchState`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; hardware comparator cut-off path <=20 ms *(assumption)*; WCET <=30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | H-bridge current limit, I2t wire curve, stall timeout 2 s *(illustrative)*, derate 110 °C / cut-off 125 °C *(illustrative)*; CRC-protected NVM by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Motor stall `B2211-05` *(illustrative)*; short to ground `B2211-06` *(illustrative)*; overcurrent/thermal cut-back `B2211-07` *(illustrative)*; power latch contradiction `B2211-08` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` [Ref 5, Ref 13]. |

---
