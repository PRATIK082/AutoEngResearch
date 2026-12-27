# SWC-SEAT-ROUTE

**Parent ECU:** `ECU-BD-SEAT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

### 5.2 `SWC-SEAT-ROUTE` — Seat Motion and Memory Arbiter

**Responsibility.** Arbitrate local switch, memory recall and HPC seat-position requests, stagger simultaneous motor starts, supervise obstruction and end-stops and inhibit all motion on E2E-valid crash signal [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-FN-004`.

**Implements**: `SWE1-SEAT-001`, `REQ-SEAT-FN-002`, `REQ-SEAT-SF-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  SW["Local seat switches and HPC profile"] --> E2E["RTE E2EXf and SecOC check"]
  MEM["NVM memory profiles"] --> ARB["Position and memory arbiter"]
  CRASH["ECU-CH-SRS crash inhibit"] --> ARB
  E2E --> ARB
  ARB --> STAGGER["Motor-start stagger and end-stop gate"]
  CURR["Motor current and Hall position"] --> OBS["Obstruction and stall detector"]
  OBS --> STAGGER
  STAGGER --> DRV["Seat adjustment and lumbar motors"]
  OBS --> DEM["Dem obstruction reporting"]
  WDG["SBC independent watchdog"] --> DRV
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-SF-002`, `REQ-SEAT-EN-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["10 ms motion runnable entry"] --> CFG["Variant and end-stop CRC valid"]
  CFG -->|"No"| SAFE["Motion disabled and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Motion off, hold position, Dem"]
  E2E -->|"Yes"| CRASH["Crash inhibit active"]
  CRASH -->|"Yes"| STOP["Inhibit all motion"]
  CRASH -->|"No"| STAGGER["Stagger concurrent motor starts"]
  STAGGER --> OBS["Motor obstruction or stall signature"]
  OBS -->|"Yes"| CUT["Cut motors and latch DTC"]
  OBS -->|"No"| END["End-stop or target reached"]
  CUT --> DEM["Dem snapshot current and position"]
  SAFE --> DEM
  HOLD --> DEM
  STOP --> DEM
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-SF-003`; stagger 50–150 ms *(illustrative)*.

#### 5.2.3 Interaction sequence (memory recall with obstruction cut-off)

```mermaid
sequenceDiagram
  participant "HPC" as HPC
  participant "SWC-SEAT-ROUTE" as ROUTE
  participant "Seat motors and Hall" as HW
  participant "Dem" as DEM
  HPC->>ROUTE: "MemoryProfile recall with SecOC and E2E"
  ROUTE->>HW: "Staggered motor start with dual-inverted enable"
  HW-->>ROUTE: "Hall position and motor current"
  HW-->>ROUTE: "Obstruction current rise"
  ROUTE->>HW: "Immediate motor cut-off"
  ROUTE->>DEM: "Dem obstruction event with position snapshot"
  ROUTE-->>HPC: "SeatPosition halted and recall aborted"
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-DI-002`, `REQ-BD-FN-004`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "SEAT_IDLE" as IDLE
  state "SEAT_MOVING" as MOV
  state "SEAT_STAGGER" as STAG
  state "SEAT_OBSTRUCTED" as OBS
  state "SEAT_CRASH_INHIBIT" as CRASH
  [*] --> IDLE
  IDLE --> STAG: "Valid position or memory command"
  STAG --> MOV: "Motor start slot granted"
  MOV --> IDLE: "Target or end-stop reached"
  MOV --> OBS: "Obstruction or stall detected"
  OBS --> IDLE: "Root cause cleared and retry"
  MOV --> CRASH: "Valid crash inhibit"
  STAG --> CRASH: "Valid crash inhibit"
  CRASH --> IDLE: "Crash cleared and explicit reset"
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-SF-003`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SeatPosCmd`, `MemoryProfile`, local switches, crash inhibit, `PowerModeState`, motor current/Hall, end-stop NVM, `E2EXf` status. |
| **Outputs** | Motor direction/PWM, dual-inverted enable word, `SeatPosition`, `MotionStatus`, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; hardware eFuse cut-off independent of scheduler; WCET <=30 % of period *(illustrative)* [Ref 17]. |
| **Calibration** | End-stop offsets, stagger slots 50–150 ms *(illustrative)*, obstruction threshold, stall timeout *(illustrative)*; CRC-protected NVM by `VAR-*`. |
| **Failure modes / DTC / UDS** | Motor obstruction `B2217-04` *(illustrative)*; Hall no-progress `B2217-05` *(illustrative)*; end-stop drift `B2217-06` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, end-stop learn via `0x31` [Ref 5]. |

---
