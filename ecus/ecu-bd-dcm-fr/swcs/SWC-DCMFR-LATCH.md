# SWC-DCMFR-LATCH

**Parent ECU:** `ECU-BD-DCM-FR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md).

### 5.1 `SWC-DCMFR-LATCH` — Latch, Lock, Crash Unlock and Mirror Supervision

**Responsibility.** Convert validated lock, unlock, crash-unlock and mirror commands into bounded actuator drives with dual-inverted enables, sample latch switches with 20 ms debounce *(illustrative)*, and report `LOCKED` / `UNLOCKED` / `AJAR` / `AJAR_UNKNOWN` over RTE [Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["CAN FD DDM_LockCmd and MirrorFoldCmd"] --> SEC["SecOC and E2EXf check"]
  CRASH["CAN FD CrashUnlockReq"] --> E2E["Independent E2E monitor"]
  SEC --> ARB["Latch and mirror arbiter"]
  E2E --> ARB
  SW["Latch primary secondary and handle switches"] --> DEB["20 ms debounce and plausibility"]
  DEB --> ARB
  ARB --> DRV["Dual-inverted enable and H-bridge drive"]
  DRV --> ACT["Lock actuator and mirror fold heater"]
  ACT --> CUR["Current sense and thermal feedback"]
  CUR --> ARB
  ARB --> STAT["DoorStatus and MirrorStatus to RTE"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms latch runnable entry"] --> CRASHOK["Independent E2E CrashUnlockReq valid"]
  CRASHOK -->|"Yes"| UNLOCK["Bypass comfort auth, unlock latch, inhibit close"]
  CRASHOK -->|"No"| SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Hold last safe latch state, Dem security event"]
  SECOK -->|"Yes"| AJAR["Latch AJAR or AJAR_UNKNOWN"]
  AJAR -->|"Yes"| VETO["VETO_AJAR, suppress lock, report status"]
  AJAR -->|"No"| CUT["Actuator current above cut-off"]
  CUT -->|"Yes"| STOP["De-energise actuator, Dem stall DTC"]
  CUT -->|"No"| DRIVE["Bounded 350 ms drive and end-stop check"]
  DRIVE --> CONF["Confirm latch state and publish DoorStatus"]
```

#### 5.1.3 Interaction sequence (ajar veto and crash unlock)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMFR-LATCH" as LATCH
  participant "Latch and mirror hardware" as HW
  participant "Dem" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC freshness"
  LATCH->>HW: "Sample primary and secondary latch switches"
  HW-->>LATCH: "Primary open secondary closed"
  LATCH-->>BCM: "DoorStatus VETO_AJAR lock suppressed"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Bounded unlock drive and mirror fold inhibit"
  HW-->>LATCH: "Full latch released and unlock confirmed"
  LATCH->>DEM: "Dem_SetEventStatus crash unlock activated"
  LATCH-->>BCM: "DoorStatus UNLOCKED"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "LOCKED" as LOCKED
  state "UNLOCKED" as UNLOCKED
  state "LOCK_DRIVE" as LOCK_DRIVE
  state "UNLOCK_DRIVE" as UNLOCK_DRIVE
  state "VETO_AJAR" as VETO_AJAR
  state "SAFE_FAULT" as SAFE_FAULT
  [*] --> UNLOCKED
  UNLOCKED --> LOCK_DRIVE: "Authenticated lock and no ajar veto"
  LOCK_DRIVE --> LOCKED: "Full latch confirmed"
  LOCK_DRIVE --> SAFE_FAULT: "Overcurrent or 350 ms timeout"
  LOCKED --> UNLOCK_DRIVE: "Authenticated unlock or CrashUnlockReq"
  UNLOCK_DRIVE --> UNLOCKED: "Latch released"
  LOCKED --> VETO_AJAR: "Primary latch opens"
  VETO_AJAR --> LOCK_DRIVE: "Latch closed and new lock request"
  LOCKED --> UNLOCKED: "CrashUnlockReq top priority"
  SAFE_FAULT --> UNLOCKED: "Fault cleared and 0x14 or ignition cycle"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `DDM_LockCmd`, `CrashUnlockReq`, `MirrorFoldCmd`, `MirrorHeatCmd`, latch/handle switches, current/temperature. Outputs: `DoorStatus`, `MirrorStatus`, Dem events. Scheduling: 10 ms cyclic, 5 ms crash-unlock override task *(illustrative)*. Calibration: 20 ms debounce, 350 ms actuation cap, mirror thermal foldback *(illustrative)*. Failure modes: latch switch contradiction `B2210-01` *(illustrative)*, actuator stall `B2210-02`, mirror fold obstruction `B2220-01`, E2E/SecOC reject `U0100` *(illustrative)* -> hold last safe latch state, no unintended motion.
