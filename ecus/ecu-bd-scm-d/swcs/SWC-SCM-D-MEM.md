# SWC-SCM-D-MEM

**Parent ECU:** `ECU-BD-SCM-D`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-d.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md).

### 5.1 `SWC-SCM-D-MEM` — Memory Profiles, Recall and Easy Entry/Exit

**Responsibility.** Store/validate profile axis vectors with CRC and sequence counter in double-buffered NVM, arbitrate key-linked recall and easy-entry requests against vehicle-stationary status and manual override, and coordinate exterior mirror profile commands over CAN FD / LIN [Ref 7].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  RECALL["CAN FD MemoryRecallReq and EasyEntryReq"] --> SEC["SecOC and E2EXf check"]
  KEY["Key profile identity from PEPS"] --> AUTH["Profile authorization"]
  SEC --> ARB["Recall arbiter"]
  AUTH --> ARB
  SPEED["VehicleSpeed and gear status"] --> INTER["Stationary interlock"]
  INTER --> ARB
  NVM["Double-buffered NVM profiles"] --> CRC["CRC and sequence counter check"]
  CRC --> ARB
  SW["Manual seat switches"] --> OVERRIDE["Manual override and abort"]
  OVERRIDE --> ARB
  ARB --> TARGET["Validated axis targets to MOTION"]
  ARB --> MIR["MirrorProfileCmd to ZCU-FL"]
  ARB --> DEM["Dem NVM or interlock fault"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms memory runnable entry"] --> SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Reject request, hold position, Dem security event"]
  SECOK -->|"Yes"| NVMCRC["Profile CRC and sequence counter valid"]
  NVMCRC -->|"No"| FALLBACK["Reject profile, retain last valid profile, Dem NVM DTC"]
  NVMCRC -->|"Yes"| ZERO["Vehicle speed zero and no manual switch"]
  ZERO -->|"No"| ABORT["Abort recall within 100 ms, hold position"]
  ZERO -->|"Yes"| SEND["Issue axis targets and mirror profile link"]
  SEND --> MON["Monitor position feedback and obstruction"]
  MON -->|"Invalid feedback or obstruction"| ABORT
  MON -->|"Targets reached"| DONE["Publish MemoryProfileStatus"]
```

#### 5.1.3 Interaction sequence (memory recall abort on manual override)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-SCM-D-MEM" as MEM
  participant "SWC-SCM-D-MOTION" as MOTION
  participant "Local seat switches" as SW
  participant "Dem" as DEM
  BCM->>MEM: "MemoryRecallReq profile 1 with SecOC freshness"
  MEM->>MEM: "Verify NVM CRC sequence counter and speed zero"
  MEM->>MOTION: "Validated axis targets"
  SW->>MOTION: "Manual recline switch pressed"
  MOTION->>MEM: "Manual override abort request"
  MEM->>MOTION: "Abort recall within 100 ms and hold position"
  MEM->>DEM: "Dem_SetEventStatus recall aborted by manual input"
  MEM-->>BCM: "MemoryProfileStatus ABORTED"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "MEM_IDLE" as MEM_IDLE
  state "RECALL_ACTIVE" as RECALL_ACTIVE
  state "EASY_ENTRY" as EASY_ENTRY
  state "ABORTING" as ABORTING
  state "PROFILE_INVALID" as PROFILE_INVALID
  [*] --> MEM_IDLE
  MEM_IDLE --> RECALL_ACTIVE: "Valid profile speed zero and no manual input"
  MEM_IDLE --> EASY_ENTRY: "Authenticated easy-entry request"
  RECALL_ACTIVE --> ABORTING: "Manual switch obstruction or speed nonzero"
  EASY_ENTRY --> ABORTING: "Manual switch or obstruction"
  ABORTING --> MEM_IDLE: "Motors de-energised within 100 ms"
  MEM_IDLE --> PROFILE_INVALID: "NVM CRC or sequence counter fail"
  PROFILE_INVALID --> MEM_IDLE: "Profile relearned and CRC verified"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `MemoryRecallReq`, `EasyEntryReq`, `VehicleSpeed`, key profile identity, manual switches, NVM dataset, axis feedback. Outputs: validated axis targets, `MirrorProfileCmd`, `MemoryProfileStatus`, Dem events. Scheduling: 10 ms cyclic, event-driven NVM write with power-loss-safe double buffer *(assumption)*. Calibration: profile count, recall abort timer 100 ms *(illustrative)*, mirror-link axis map. Failure modes: NVM CRC failure `B2217-04` *(illustrative)*, speed interlock violation `U0100`, E2E/SecOC reject -> reject profile, retain last valid profile, abort recall, no unintended motion.
