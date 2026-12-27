# SWC-BD-DRL-LEVEL

**Parent ECU:** `ECU-BD-HLD-L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

#### Diagram 16 — `SWC-BD-DRL-LEVEL` state machine (SWE.3)

```mermaid
stateDiagram-v2
  state "DRL_OFF" as OFF
  state "DRL_DIMMED" as DIM
  state "DRL_DAYTIME" as DAY
  state "TURN_ACTIVE" as TURN
  state "LEVEL_TRACKING" as TRACK
  state "LEVEL_FAULT" as LFAULT
  state "CRASH_HAZARD" as HAZ
  [*] --> OFF
  OFF --> DAY: Ignition ON and no low beam
  OFF --> DIM: Low beam active
  DAY --> TURN: Turn or hazard command
  DIM --> TURN: Turn or hazard command
  TURN --> DIM: Cadence end and low beam active
  TURN --> DAY: Cadence end and no low beam
  DAY --> TRACK: LevelingCmd valid
  DIM --> TRACK: LevelingCmd valid
  TRACK --> LFAULT: Servo stall or Hall implausible
  LFAULT --> TRACK: Recovery and end-of-range learn valid
  TRACK --> HAZ: Validated crash signal
  HAZ --> DIM: Crash cleared and reset
```
