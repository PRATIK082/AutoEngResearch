# SWC-DCMRL-LATCH

**Parent ECU:** `ECU-BD-DCM-RL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rl.md).

### 5.1 `SWC-DCMRL-LATCH` — Rear Latch, Child Lock and Crash Unlock

**Responsibility.** Convert validated lock, unlock and crash-unlock commands into bounded actuator drives with dual-inverted enables, supervise child-lock mechanism feedback independently of central locking, and report `LOCKED` / `UNLOCKED` / `AJAR` / `AJAR_UNKNOWN` / `CHILDLOCK_ACTIVE` over RTE [Ref 3, Ref 12].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["CAN FD DDM_LockCmd and ChildLockCmd"] --> SEC["SecOC and E2EXf check"]
  CRASH["CAN FD CrashUnlockReq"] --> E2E["Independent E2E monitor"]
  SEC --> ARB["Latch and child-lock arbiter"]
  E2E --> ARB
  SW["Latch primary secondary child-lock and handle switches"] --> DEB["20 ms debounce and plausibility"]
  DEB --> ARB
  ARB --> CHILD["Child-lock veto on interior release"]
  ARB --> DRV["Dual-inverted enable and H-bridge drive"]
  DRV --> ACT["Rear-left lock actuator"]
  ACT --> CUR["Current sense and end-stop"]
  CUR --> ARB
  ARB --> STAT["DoorStatus and ChildLockState to RTE"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms latch runnable entry"] --> CRASHOK["Independent E2E CrashUnlockReq valid"]
  CRASHOK -->|"Yes"| CHK["Child lock engaged"]
  CHK -->|"Yes"| RESPECT["Unlock latch but keep child-lock interior inhibit"]
  CHK -->|"No"| UNLOCK["Bypass comfort auth and unlock latch"]
  CRASHOK -->|"No"| SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Hold last safe latch and child-lock state, Dem security event"]
  SECOK -->|"Yes"| AJAR["Latch AJAR or AJAR_UNKNOWN"]
  AJAR -->|"Yes"| VETO["VETO_AJAR, suppress lock, report status"]
  AJAR -->|"No"| CUT["Actuator current above cut-off"]
  CUT -->|"Yes"| STOP["De-energise actuator, Dem stall DTC"]
  CUT -->|"No"| DRIVE["Bounded 350 ms drive and end-stop check"]
  DRIVE --> CONF["Confirm latch and child-lock state"]
```

#### 5.1.3 Interaction sequence (child-lock contradiction and crash unlock)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMRL-LATCH" as LATCH
  participant "Latch and child-lock hardware" as HW
  participant "Dem" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC freshness"
  LATCH->>HW: "Sample primary secondary and child-lock switch"
  HW-->>LATCH: "Child-lock feedback disagrees for 500 ms"
  LATCH->>DEM: "Dem_SetEventStatus child-lock plausibility DTC"
  LATCH-->>BCM: "DoorStatus VETO_AJAR and ChildLockState UNKNOWN"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Unlock latch, keep child-lock interior inhibit active"
  HW-->>LATCH: "Latch released and child lock still engaged"
  LATCH-->>BCM: "DoorStatus UNLOCKED and ChildLockState ACTIVE"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "LOCKED" as LOCKED
  state "UNLOCKED" as UNLOCKED
  state "LOCK_DRIVE" as LOCK_DRIVE
  state "UNLOCK_DRIVE" as UNLOCK_DRIVE
  state "CHILD_LOCKED" as CHILD_LOCKED
  state "SAFE_FAULT" as SAFE_FAULT
  [*] --> UNLOCKED
  UNLOCKED --> LOCK_DRIVE: "Authenticated lock and no ajar veto"
  LOCK_DRIVE --> LOCKED: "Full latch confirmed"
  LOCK_DRIVE --> SAFE_FAULT: "Overcurrent or 350 ms timeout"
  LOCKED --> CHILD_LOCKED: "Child-lock engaged and feedback valid"
  CHILD_LOCKED --> LOCKED: "Child-lock disengaged and feedback valid"
  CHILD_LOCKED --> UNLOCK_DRIVE: "CrashUnlockReq keeps child-lock inhibit"
  LOCKED --> UNLOCK_DRIVE: "Authenticated unlock or CrashUnlockReq"
  UNLOCK_DRIVE --> UNLOCKED: "Latch released"
  LOCKED --> SAFE_FAULT: "Child-lock contradiction"
  SAFE_FAULT --> UNLOCKED: "Fault cleared and 0x14 or ignition cycle"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `DDM_LockCmd`, `ChildLockCmd`, `CrashUnlockReq`, primary/secondary/child-lock/handle switches, current. Outputs: `DoorStatus`, `ChildLockState`, Dem events. Scheduling: 10 ms cyclic, 5 ms crash-unlock override *(illustrative)*. Calibration: 20 ms debounce, 350 ms actuation cap, 500 ms child-lock plausibility window *(illustrative)*. Failure modes: latch switch contradiction `B2210-01`, child-lock switch fault `B2210-03`, actuator stall `B2210-02`, E2E/SecOC reject `U0100` *(illustrative)* -> hold last safe latch/child-lock state, never bypass engaged child lock.
