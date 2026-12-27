# SWC-DCMFL-LATCH

**Parent ECU:** `ECU-BD-DCM-FL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

### 5.1 `SWC-DCMFL-LATCH` — Latch, Lock Actuator and Soft-Close Cinch

**Responsibility.** Sample and plausibility-check latch/child-lock switches, execute lock/unlock and soft-close cinch with stall/timeout cut-off, and honour crash-unlock dominance without child-lock bypass [Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["DDM_LockCmd and CrashUnlockReq"] --> VAL["SecOC MAC and E2EXf check"]
  SW["Half full ratchet and child-lock switches"] --> DEB["Debounce and plausibility"]
  VAL --> ARB["Priority arbiter crash top"]
  DEB --> ARB
  NVM["Confirmed lock and child-lock NVM"] --> ARB
  ARB --> DRV["Lock actuator and cinch H-bridge"]
  DRV --> ACT["Latch lock and cinch motors"]
  ACT --> FB["Latch switch and actuator current feedback"]
  FB --> DEB
  ARB --> FAULT["Stall timeout contradiction detector"]
  FAULT --> DRV
  FAULT --> DEM["Dem and DoorStatus to ZCU-FL"]
```

Traces: `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-028`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUP["Supply in 9 to 16 V and NVM CRC valid"]
  SUP -->|"No"| SAFE["Motor outputs off, latches mechanical, Dem event"]
  SUP -->|"Yes"| CRASH["E2E valid CrashUnlockReq"]
  CRASH -->|"Yes"| UNLOCK["Unlock non-child-locked latch, inhibit cinch and lock"]
  CRASH -->|"No"| PL["Latch switch plausibility OK"]
  PL -->|"No"| UNKNOWN["Hold AJAR_UNKNOWN, suppress auto-lock, Dem"]
  PL -->|"Yes"| E2E["SecOC MAC freshness and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| CINCH["Half-latch and soft-close enabled"]
  CINCH -->|"Yes"| DRIVE["Cinch to full latch, stop within 100 ms or 1.5 s timeout"]
  CINCH -->|"No"| LOCK["Execute lock or unlock actuator command"]
  UNLOCK --> PUBLISH["Publish DDM_DoorStatus and Dem snapshot"]
  DRIVE --> PUBLISH
  LOCK --> PUBLISH
```

Traces: `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-037`; supply and timing *(illustrative)*.

#### 5.1.3 Interaction sequence (half-latch cinch stall)

```mermaid
sequenceDiagram
  participant "ZCU-FL and BCM" as ZFL
  participant "SWC-DCMFL-LATCH" as LAT
  participant "Latch Switches and Cinch Motor" as HW
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Dem" as DEM
  HW-->>LAT: "Half-latch active and full-latch open"
  ZFL->>LAT: "SoftCloseEnabled and lock state"
  LAT->>HW: "Cinch motor drive with current supervision"
  HW-->>LAT: "Full-latch not reached within 1.5 s assumption"
  LAT->>HW: "Cut cinch motor and inhibit soft close"
  LAT->>DIAG: "Cinch stall and ajar status"
  DIAG->>DEM: "Dem_SetEventStatus with current and voltage snapshot"
  LAT-->>ZFL: "DDM_DoorStatus AJAR and cinch fault"
```

Traces: `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-008`, `SCN-BODY-DOOR-006`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `DDM_LockCmd`, `CrashUnlockReq`, half/full/ratchet/child-lock switches, cinch and lock motor current, NVM lock state, SecOC/E2E status. |
| **Outputs** | `DDM_DoorStatus`, `ChildLockState`, `AjarVeto`, lock/cinch H-bridge commands, Dem events. |
| **Scheduling** | 10 ms cyclic runnable with immediate crash-unlock interrupt path *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Switch debounce 20–50 ms and 80 ms wake qualification with plausibility *(illustrative)*, lock feedback 300 ms *(canonical)*, cinch stop ≤100 ms after full latch, cinch timeout 1.5 s *(illustrative)*, contradiction 500 ms *(illustrative)*. |
| **Failure modes / DTC / UDS** | Latch plausibility `B2210-01` *(illustrative)*; lock actuator stall `B2210-02` *(illustrative)*; cinch timeout `B2210-03` *(illustrative)*; crash signal lost `U0100` *(illustrative)*; `0x19`, `0x14`, `0x2F` under `0x27`/`0x29` [Ref 7]. |

---
