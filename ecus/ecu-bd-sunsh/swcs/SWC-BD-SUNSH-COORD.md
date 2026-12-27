# SWC-BD-SUNSH-COORD

**Parent ECU:** `ECU-BD-SUNSH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

### 5.3 `SWC-BD-SUNSH-COORD` — Roof/Shade/Tint Interlock and Power-Mode Arbitration

**Responsibility.** Validate external close/open commands, arbitrate roof panel (`ECU-BD-SRF`), shade and smart glass (`ECU-BD-SG`) conflicts, enforce cold-crank load shedding and crash closing inhibit [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8. Interface: `SunshadeReq`, `VehicleState`, `ShedCommand`, `CrashUnlockReq`, `RoofPanelState`, `TintLevel` → `SunshadeCmd`, `SunshadeStatus`, `InterlockState`.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  SW["Roof switch and HPC-CENTRAL request"] --> VAL["Command validation and SecOC or E2E"]
  BCM["ECU-BD-BCM VehicleState ShedCommand and CrashUnlockReq"] --> VAL
  SRF["ECU-BD-SRF RoofPanelState"] --> ARB["Roof shade tint interlock arbiter"]
  SG["ECU-BD-SG TintLevel"] --> ARB
  E2E["RTE E2EXf status"] --> VAL
  VAL --> ARB
  ARB -->|"Interlocks clear"| PINCHH["PinchHealthy gate"]
  PINCHH -->|"Healthy"| AUTO["One-touch or manual close enable"]
  PINCHH -->|"Fault"| MAN["Manual close only, one-touch inhibited"]
  AUTO --> DRIVE["SWC-BD-SUNSH-DRIVE"]
  MAN --> DRIVE
  ARB --> DEM["Dem interlock and timeout reporting"]
```

Traces: `REQ-SUNSH-FN-003`, `REQ-SUNSH-IF-003`, `REQ-SUNSH-PT-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms coord runnable"] --> AUTH["Command E2E and SecOC OK"]
  AUTH -->|"No"| DENY["Ignore command, hold stopped, Dem comm fault"]
  AUTH -->|"Yes"| CRASH["CrashUnlockReq valid"]
  CRASH -->|"Yes"| INHIB["Inhibit all closing, open shade if safe"]
  CRASH -->|"No"| POWER["VehicleState RUN or ACCESS and no shed"]
  POWER -->|"No"| DENY
  POWER -->|"Yes"| ROOF["RoofPanelState idle and tint not ramping"]
  ROOF -->|"No"| DEFER["Defer shade motion and report InterlockState"]
  ROOF -->|"Yes"| HEALTH["PinchHealthy true"]
  HEALTH -->|"No"| MANUAL["One-touch inhibited, manual close permitted"]
  HEALTH -->|"Yes"| ISSUE["Issue SunshadeCmd with dual-inverted enable"]
```

Traces: `REQ-SUNSH-FN-003`, `REQ-SUNSH-SF-003`, `REQ-SUNSH-IF-003`; manual-close policy *(illustrative)*.

#### 5.3.3 Interaction sequence (shed, crash and roof interlock)

```mermaid
sequenceDiagram
  participant "HPC-CENTRAL" as HPC
  participant "ECU-BD-BCM" as BCM
  participant "ECU-BD-SRF" as SRF
  participant "SWC-BD-SUNSH-COORD" as COORD
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "Dem" as DEM
  HPC->>COORD: "SunshadeReq close over SOME/IP with sequence counter"
  SRF->>COORD: "RoofPanelState tilting"
  COORD->>DRIVE: "Close deferred, InterlockState roof active"
  BCM->>COORD: "ShedCommand cold crank"
  COORD->>DRIVE: "Comfort shade shed, H-bridge off"
  BCM->>COORD: "CrashUnlockReq with E2E"
  COORD->>DEM: "Dem crash closing inhibit event"
  COORD-->>DRIVE: "All closing motion inhibited"
```

Traces: `REQ-SUNSH-PT-003`, `REQ-SUNSH-IF-003`, `REQ-SUNSH-FN-003`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "COORD_INIT" as COORD_INIT
  state "IDLE" as IDLE
  state "ARBITRATING" as ARBITRATING
  state "MOTION_ENABLED" as MOTION_ENABLED
  state "INTERLOCK_DEFER" as INTERLOCK_DEFER
  state "SHED_OR_CRASH_INHIBIT" as SHED_OR_CRASH_INHIBIT
  [*] --> COORD_INIT
  COORD_INIT --> IDLE: "Variant coding and NVM CRC valid"
  COORD_INIT --> SHED_OR_CRASH_INHIBIT: "Coding invalid, safe-off"
  IDLE --> ARBITRATING: "Authorised SunshadeReq received"
  ARBITRATING --> MOTION_ENABLED: "Power mode roof tint and pinch gates clear"
  ARBITRATING --> INTERLOCK_DEFER: "Roof or tint conflict"
  ARBITRATING --> SHED_OR_CRASH_INHIBIT: "ShedCommand or CrashUnlockReq"
  MOTION_ENABLED --> IDLE: "Command complete or timeout"
  INTERLOCK_DEFER --> IDLE: "Interlock cleared and request re-issued"
  SHED_OR_CRASH_INHIBIT --> IDLE: "Power restored and no crash active"
```

Traces: `REQ-SUNSH-FN-003`, `REQ-SUNSH-CF-001`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SunshadeReq`, `VehicleState`, `ShedCommand`, `CrashUnlockReq`, `RoofPanelState`, `TintLevel`, `PinchHealthy`, `SunshadeStatus`. |
| **Outputs** | `SunshadeCmd`, `InterlockState`, `Dem` events, wake/sleep reason counters. |
| **Scheduling** | 10 ms cyclic runnable in `ZCU-FL`; SOME/IP 300 ms timeout *(illustrative)* holds safe-off; local 5 ms drive/pinch tasks remain independent of Ethernet [Ref 1, Ref 3]. |
| **Calibration** | Interlock conflict table, shed priority (comfort shade before exterior lighting and emergency unlock), wake/sleep delays 2–5 s *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. |
| **Failure modes / DTC / UDS** | SOME/IP power-mode timeout `U0140` *(illustrative)*; SecOC/E2E failure `U0100` *(illustrative)*; interlock timeout `B2226-21` *(illustrative)*; read via `0x19`, clear via `0x14`, status via `0x22` DID [Ref 10, Ref 11]. |

---
