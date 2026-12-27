# SWC-SRF-DRIVE

**Parent ECU:** `ECU-BD-SRF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

### 5.2 `SWC-SRF-DRIVE` — H-Bridge Motor Drive and Hardware Cut-Off

**Responsibility.** Convert validated tilt/slide and reversal requests into dual-inverted H-bridge direction enables with current/temperature supervision; enforce crash inhibit, cold-crank shed, motor stall cut-off and hardware comparator cut-off independent of MCU software [Ref 12, Ref 13].

**Implements**: `SWE1-SRF-001`, `REQ-SRF-FN-003`, `REQ-SRF-SF-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["RoofCmd and ReversalReq"] --> E2E["RTE E2EXf and SecOC check"]
  CRASH["CrashInhibitClose and ShedCommand"] --> ARB["Drive arbiter"]
  E2E --> ARB
  ARB --> DIR["Dual-inverted direction enable"]
  SUP["eFuse comparator and thermal sense"] --> DIR
  DIR --> HB["H-bridge pre-driver"]
  HB --> M["Tilt and slide motor"]
  SBC["SBC independent watchdog"] --> CUT["Hardware cut-off gate"]
  CUT --> HB
  ARB --> DEM["Dem stall and cut-off reporting"]
```

Traces: `REQ-SRF-FN-003`, `REQ-SRF-SF-003`, `REQ-SRF-EN-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms drive runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["All H-bridge enables off and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Motor off, hold last safe state, Dem"]
  E2E -->|"Yes"| INH["Crash inhibit or shed active"]
  INH -->|"Yes"| STOP["Inhibit closing, allow opening or stop"]
  INH -->|"No"| REV["Reversal request active"]
  REV -->|"Yes"| OPEN["Drive reverse until compliant opening"]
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

Traces: `REQ-SRF-FN-003`, `REQ-SRF-EN-003`; stall timeout *(illustrative)*.

#### 5.2.3 Interaction sequence (crash inhibit and hardware stall cut-off)

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "SWC-SRF-DRIVE" as DRV
  participant "eFuse and SBC" as HW
  participant "H-bridge" as HB
  participant "Dem" as DEM
  SRS->>DRV: "CrashUnlockReq and CrashInhibitClose with E2E"
  DRV->>HB: "Clear close enable, allow opening"
  DRV->>HB: "Dual-inverted close word invalid"
  HW-->>DRV: "Overcurrent comparator trip"
  HW->>HB: "Hardware cut-off without MCU intervention"
  DRV->>DEM: "Dem stall and overcurrent snapshot"
```

Traces: `REQ-BD-FN-004`, `REQ-SRF-SF-003`, `REQ-SRF-EN-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "MOTOR_OFF" as OFF
  state "CLOSING" as CLOSE
  state "OPENING" as OPEN
  state "REVERSING" as REV
  state "STALL_LATCH" as STALL
  state "EFUSE_TRIP" as TRIP
  state "CRASH_INHIBIT" as CRASH
  [*] --> OFF
  OFF --> CLOSE: "E2E OK and close command"
  OFF --> OPEN: "E2E OK and open command"
  CLOSE --> REV: "PinchReversalReq"
  REV --> OPEN: "Compliant travel confirmed"
  OPEN --> OFF: "End-stop reached"
  CLOSE --> CRASH: "Valid crash or shed inhibit"
  OPEN --> CRASH: "Valid crash or shed inhibit"
  CRASH --> OFF: "All close enables cleared"
  CLOSE --> STALL: "Stall timeout and no Hall progress"
  CLOSE --> TRIP: "Hardware comparator trip"
  OPEN --> TRIP: "Hardware comparator trip"
  STALL --> OFF: "Fault cleared and calibrated retry"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
```

Traces: `REQ-SRF-FN-003`, `REQ-SRF-SF-003`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `RoofCmd`, `ReversalReq`, `CrashInhibitClose`, `ShedCommand`, `PowerModeState`, current and temperature ADC, Hall feedback, NVM eFuse curves. |
| **Outputs** | H-bridge PWM and direction, dual-inverted safety enable word, `DriveStatus`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; hardware comparator cut-off path <=20 ms *(assumption)*; WCET <=30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | H-bridge current limit, I2t wire curve, stall timeout 2 s *(illustrative)*, derate 110 °C / cut-off 125 °C *(illustrative)*; CRC-protected NVM by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Motor stall `B2211-04` *(illustrative)*; short to ground `B2211-05` *(illustrative)*; overcurrent/thermal cut-back `B2211-06` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` [Ref 5, Ref 13]. |

---
