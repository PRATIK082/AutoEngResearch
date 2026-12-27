# SWC-BD-SUNSH-PINCH

**Parent ECU:** `ECU-BD-SUNSH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

### 5.2 `SWC-BD-SUNSH-PINCH` — Anti-Pinch Detection and Reversal Control

**Responsibility.** Detect obstacles before squeezing force exceeds 100 N in the 4–200 mm closing zone using pinch-strip, motor-current and Hall-velocity fusion; discriminate road bumps; command cut-off and compliant reversal per market coding [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. Interface: `PinchStripRaw`, `MotorCurrent`, `HallVelocity`, `SupplyVoltage`, `AmbientTemp` → `ReverseCmd`, `PinchEvent`, `PinchHealthy` [Ref 9, Ref 22].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  STRIP["Leading-edge pinch strip sensor"] --> COND["Strip conditioning and open short detect"]
  CUR["Motor current shunt"] --> NORM["Voltage and temperature normalisation"]
  HALL["Hall velocity and travel"] --> NORM
  VBAT["Supply voltage and ambient"] --> NORM
  CFG["NVM market reversal table and thresholds"] --> FUSE["Multi-sensor fusion and bump filter"]
  COND --> FUSE
  NORM --> FUSE
  ZONE["4 to 200 mm closing zone gate"] --> FUSE
  FUSE -->|"Pinch confirmed"| REV["ReverseCmd and hardware cut-off"]
  FUSE -->|"Strip or sensor fault"| INH["Inhibit one-touch auto-close"]
  REV --> DRIVE["SWC-BD-SUNSH-DRIVE"]
  INH --> COORD["SWC-BD-SUNSH-COORD"]
  FUSE --> DEM["Dem event and snapshot"]
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`, `REQ-SUNSH-SF-002`, `REQ-SUNSH-PT-001`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms pinch runnable"] --> HEALTH["Pinch strip and current sense healthy"]
  HEALTH -->|"No"| INHIB["Cut H-bridge, inhibit one-touch, Dem fault"]
  HEALTH -->|"Yes"| CLOSING["Closing motion active"]
  CLOSING -->|"No"| MONITOR["Monitor only, no reversal command"]
  CLOSING -->|"Yes"| ZONE["Travel inside 4 to 200 mm zone"]
  ZONE -->|"No"| STALLCHK["Stall and thermal check"]
  ZONE -->|"Yes"| FUSE["Strip delta and normalized current rise above floor"]
  FUSE -->|"No"| STALLCHK
  FUSE -->|"Yes"| BUMP["Bump-vs-pinch time arc and Hall deceleration check"]
  BUMP -->|"Bump signature"| MONITOR
  BUMP -->|"Pinch confirmed"| CUT["Hardware comparator cut-off and ReverseCmd"]
  CUT --> TRAVEL["Reopen to market-coded compliant travel"]
  STALLCHK --> MONITOR
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`, `REQ-SUNSH-EN-001`; 100 N and 4–200 mm normative [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5].

#### 5.2.3 Interaction sequence (pinch event and compliant reversal)

```mermaid
sequenceDiagram
  participant "Pinch Strip Current and Hall" as HW
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "Dem and Dcm" as DEM
  participant "Authorised Tester" as TST
  HW-->>PINCH: "Strip delta and current rise inside 4 to 200 mm"
  PINCH->>PINCH: "Normalise for 9 to 16 V and ambient temperature"
  PINCH->>HW: "Hardware comparator cut-off"
  PINCH->>DRIVE: "ReverseCmd target market-coded reopen travel"
  PINCH->>DEM: "Dem pinch event and snapshot"
  TST->>DEM: "0x19 ReadDTCInformation"
  DEM-->>TST: "Pinch event voltage temperature Hall position"
  DRIVE-->>PINCH: "Reopen travel achieved"
```

Traces: `REQ-SUNSH-DI-003`, `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "MONITOR_IDLE" as MONITOR_IDLE
  state "ZONE_ARMED" as ZONE_ARMED
  state "BUMP_EVALUATE" as BUMP_EVALUATE
  state "PINCH_CONFIRMED" as PINCH_CONFIRMED
  state "REVERSING" as REVERSING
  state "SENSOR_FAULT" as SENSOR_FAULT
  [*] --> MONITOR_IDLE
  MONITOR_IDLE --> ZONE_ARMED: "Closing motion inside 4 to 200 mm"
  ZONE_ARMED --> BUMP_EVALUATE: "Sensor delta above calibrated floor"
  BUMP_EVALUATE --> ZONE_ARMED: "Classified as road bump"
  BUMP_EVALUATE --> PINCH_CONFIRMED: "Pinch confirmed before 100 N"
  ZONE_ARMED --> SENSOR_FAULT: "Strip open short or sense saturation"
  PINCH_CONFIRMED --> REVERSING: "Cut-off and ReverseCmd issued"
  REVERSING --> MONITOR_IDLE: "Compliant reopen travel reached"
  SENSOR_FAULT --> MONITOR_IDLE: "Root cause cleared and 0x31 self-test"
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`, `REQ-SUNSH-SF-003`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `PinchStripRaw`, `MotorCurrent`, `HallVelocity`, `HallPosition`, `SupplyVoltage`, `AmbientTemp`, `MarketCoding`. |
| **Outputs** | `ReverseCmd`, hardware comparator enable, `PinchEvent`, `PinchHealthy`, `Dem` snapshots. |
| **Scheduling** | 5 ms cyclic runnable co-scheduled with `SWC-BD-SUNSH-DRIVE`; detection-to-cut-off ≤20 ms and reversal command ≤100 ms *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. |
| **Calibration** | Current rise threshold, strip delta, bump time-arc window, temperature/ageing compensation, reversal travel ≥50 mm (UN R21/GB 11552) or ≥125 mm/initial position/200 mm rod clearance (FMVSS 118 S5.2) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Failure modes / DTC / UDS** | Pinch strip open `B2226-11` *(illustrative)*; strip short `B2226-12` *(illustrative)*; pinch detected `B2226-13` *(illustrative)*; bump misclassification / calibration CRC `B2226-14` *(illustrative)*; services `0x19`, `0x14`, `0x31` pinch self-test, `0x2E` gated threshold write [Ref 10, Ref 11]. |

---
