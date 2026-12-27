# SWC-DOOR-POLICY

**Parent ECU:** `ECU-BD-DOOR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-door.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md).

### 5.1 `SWC-DOOR-POLICY` — Central Lock, Ajar Veto and Crash Unlock

**Responsibility.** Arbitrate lock/unlock, child-lock and crash-unlock requests with fixed priority, enforce ajar/key-in-cabin veto and latch plausibility, and distribute confirmed status over CAN FD [Ref 2, Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["WalkAwayLockReq and LockCmd"] --> SEC["SecOC MAC and E2EXf check"]
  IN2["ECU-CH-SRS CrashUnlockReq"] --> E2EC["Independent E2E monitor"]
  IN3["Latch half full ratchet and child-lock switches"] --> PL["Latch debounce and plausibility"]
  SEC --> ARB["Fixed priority arbiter"]
  E2EC --> ARB
  PL --> ARB
  NVM["Double-buffered NVM lock and child-lock state"] --> ARB
  ARB --> LOCK["Lock and unlock command publisher"]
  ARB --> CHILD["Child-lock protective state"]
  ARB --> VETO["Ajar and cabin-credential veto"]
  LOCK --> GW["To SWC-DOOR-GW-DIAG and DCUs"]
  CHILD --> GW
  VETO --> DEM["Dem and security event log"]
```

Traces: `REQ-DOOR-FN-001`, `REQ-DOOR-FN-002`, `REQ-DOOR-SF-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUPPLY["Supply within 9 to 16 V and NVM CRC valid"]
  SUPPLY -->|"No"| SAFE["De-energise motors, hold mechanical latches, Dem event"]
  SUPPLY -->|"Yes"| CRASH["E2E valid CrashUnlockReq"]
  CRASH -->|"Yes"| UNLOCK["Bypass comfort auth, unlock non-child-locked doors"]
  CRASH -->|"No"| LATCH["Latch plausibility OK"]
  LATCH -->|"No"| UNKNOWN["Hold AJAR_UNKNOWN, suppress auto-lock, Dem event"]
  LATCH -->|"Yes"| VETO["Ajar or key in cabin or AJAR_UNKNOWN"]
  VETO -->|"Yes"| HOLD["Inhibit walk-away lock, keep doors unlocked"]
  VETO -->|"No"| E2E["SecOC MAC freshness and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| CHILD["Child-lock feedback matches command"]
  CHILD -->|"No"| PROTECT["Fail protective child-lock state, exterior handle retained"]
  CHILD -->|"Yes"| EXEC["Execute lock or unlock and publish confirmed state"]
  UNLOCK --> PUBLISH["Publish DoorStatus and Dem snapshot"]
  EXEC --> PUBLISH
```

Traces: `REQ-BODY-DOOR-015`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-037`; supply window *(illustrative)*.

#### 5.1.3 Interaction sequence (crash unlock overriding walk-away)

```mermaid
sequenceDiagram
  participant "ECU-BD-PEPS" as PEPS
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DOOR-POLICY" as POL
  participant "DCU FL to RR" as DCU
  participant "Dem" as DEM
  PEPS->>BCM: "WalkAwayLockReq with key outside zone"
  BCM->>POL: "LockCmd CAN FD with SecOC and E2E"
  POL->>DCU: "Latch state check before lock"
  SRS->>POL: "CrashUnlockReq independent E2E top priority"
  POL->>DCU: "Unlock non-child-locked doors, inhibit closing"
  DCU-->>POL: "Confirmed unlock status and child-lock echo"
  POL->>DEM: "Dem_SetEventStatus crash unlock with voltage snapshot"
  POL-->>BCM: "DoorStatus unlocked and auto-lock inhibited"
```

Traces: `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WalkAwayLockReq`, `LockCmd`, `CrashUnlockReq`, `KeyZoneStatus`, latch half/full/ratchet/child-lock switches, NVM lock/armed state, SecOC/E2E status. |
| **Outputs** | `DDM_LockCmd`, `ChildLockState`, `DoorStatus`, `AjarVeto`, crash-unlock override, Dem events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL A *(published HARA)* partition; immediate E2E crash interrupt path; WCET <= 30 % of period *(illustrative)* [Ref 8, Ref 9]. |
| **Calibration** | Latch debounce 20–50 ms and 80 ms wake qualification with plausibility *(illustrative)*, walk-away 2 s *(canonical)*, crash unlock 500 ms *(illustrative)*, ajar warning 200 ms *(canonical)*, child-lock feedback mismatch 500 ms *(illustrative)*. |
| **Failure modes / DTC / UDS** | Latch plausibility `B2210-01` *(illustrative)*; lock actuator stall `B2210-02` *(illustrative)*; child-lock mismatch `B2210-03` *(illustrative)*; crash signal lost `U0100` *(illustrative)*; SecOC replay `U0100` *(illustrative)*; `0x19`, `0x14`, `0x2F` under `0x27`/`0x29` [Ref 7]. |

---
