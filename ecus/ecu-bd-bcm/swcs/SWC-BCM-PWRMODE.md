# SWC-BCM-PWRMODE

**Parent ECU:** `ECU-BD-BCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

### 5.2 `SWC-BCM-PWRMODE` — Vehicle State and Power-Mode Arbitration

**Responsibility.** Arbitrate wake and power modes, distribute `VehicleState` and `ShedCommand` to body consumers, execute central lock/alarm policy and guarantee crash-unlock dominance over comfort authentication [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  W1["KL15 and PEPS wake"] --> ARB["Priority arbiter"]
  W2["SOME/IP PowerModeState"] --> SEC["SecOC and E2E status"]
  W3["CAN FD ShedCommand"] --> SEC
  W4["ECU-CH-SRS CrashUnlockReq"] --> E2EC["Independent E2E monitor"]
  SEC --> ARB
  E2EC --> ARB
  NVM["Double-buffered NVM lock and armed state"] --> ARB
  ARB --> VST["VehicleState and PowerMode publisher"]
  ARB --> LOCK["Central lock and ajar veto policy"]
  ARB --> ALARM["Alarm supervision and tamper latch"]
  LOCK --> GW["To SWC-BCM-GW-DIAG and door responders"]
  ALARM --> DEM["Dem and security event log"]
  ARB --> LAMP["To SWC-BCM-LAMP-EFUSE"]
  ARB --> WDG["WdgM alive and safe-state latch"]
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-002`, `REQ-BCM-SF-003`, `REQ-BCM-IF-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  ENTRY["10 ms arbitration runnable"] --> CRASH["CrashUnlockReq E2E valid"]
  CRASH -->|"Yes"| ESCAPE["CRASH_ESCAPE: unlock all, lamps ON, inhibit close"]
  CRASH -->|"No"| FRESH["SecOC and E2E on power and shed commands OK"]
  FRESH -->|"No"| LASTSAFE["Hold last safe local state and Dem timeout"]
  FRESH -->|"Yes"| SHED["ShedCommand active or supply below crank threshold"]
  SHED -->|"Yes"| PRIO["Drop comfort loads only, retain lighting and PEPS"]
  SHED -->|"No"| KL15["KL15 ON or authenticated RUN"]
  KL15 -->|"Yes"| RUN["RUN mode publish"]
  KL15 -->|"No"| WAKE["Qualified wake source present"]
  WAKE -->|"Yes"| ACCESS["ACCESS mode, check walk-away preconditions"]
  WAKE -->|"No"| SLEEP["Request sleep after debounce and NVM save"]
  ACCESS --> AJAR["All latches closed and no fob inside"]
  AJAR -->|"No"| VETO["VETO_AJAR: suppress lock, report status"]
  AJAR -->|"Yes"| LOCKCMD["Issue locked command and confirm two cycles"]
```

Traces: `REQ-BCM-FN-002`, `REQ-BCM-FN-004`, `REQ-BCM-SF-003`, `REQ-BCM-PT-003`.

#### 5.2.3 Interaction sequence (walk-away, crank and crash priority)

```mermaid
sequenceDiagram
  participant "ECU-BD-PEPS" as PEPS
  participant "ECU-BD-DCM-FL" as DCM
  participant "ECU-EN-PWR" as PWRMGR
  participant "ECU-CH-SRS" as SRS
  participant "SWC-BCM-PWRMODE" as PM
  participant "SWC-BCM-GW-DIAG" as GW
  participant "Dem" as DEM
  PEPS->>GW: "WalkAwayLockReq SecOC MAC and freshness"
  GW->>PM: "Authenticated WalkAwayLockReq"
  PM->>GW: "LatchState query via LIN"
  GW-->>PM: "One latch AJAR"
  PM->>DEM: "Dem ajar veto event"
  PM-->>GW: "VETO_AJAR, no lock command"
  PWRMGR->>PM: "ShedCommand cold crank"
  PM->>PM: "Enter CRANK_SHED, retain lighting and unlock"
  SRS->>GW: "CrashUnlockReq E2E valid"
  GW->>PM: "Crash priority override"
  PM->>GW: "UnlockPolicy to all door NADs"
  GW-->>PM: "Latch confirmation after two frames"
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-002`, `REQ-BCM-IF-001`, `REQ-BCM-IF-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE" as WAKE
  state "ACCESS" as ACCESS
  state "RUN" as RUN
  state "CRANK_SHED" as CRANK_SHED
  state "CRASH_ESCAPE" as CRASH_ESCAPE
  state "DEGRADED_ZONE" as DEGRADED_ZONE
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake source qualified"
  WAKE --> ACCESS: "PEPS or local switch authenticated"
  WAKE --> RUN: "KL15 ON"
  ACCESS --> RUN: "Start request and immobiliser OK"
  RUN --> CRANK_SHED: "Supply dip or ShedCommand"
  CRANK_SHED --> RUN: "Supply recovered and state resync"
  RUN --> SLEEP: "KL15 OFF and sleep debounce elapsed"
  ACCESS --> SLEEP: "No wake for parked timeout"
  RUN --> CRASH_ESCAPE: "CrashUnlockReq E2E valid"
  ACCESS --> CRASH_ESCAPE: "CrashUnlockReq E2E valid"
  CRASH_ESCAPE --> DEGRADED_ZONE: "Crash latch cleared and peer mirror check"
  RUN --> DEGRADED_ZONE: "Peer ZCU heartbeat loss"
  DEGRADED_ZONE --> RUN: "Full zone authority restored"
```

Traces: `REQ-BCM-FN-004`, `REQ-BCM-PT-001`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | KL15/KL30 discrete, PEPS `WalkAwayLockReq`, `KeyAuthStatus`, door `LatchState` / `DoorAjar`, `ShedCommand`, `PowerModeState`, `CrashUnlockReq`, NVM lock/armed state. |
| **Outputs** | `VehicleState`, `PowerMode`, `LockPolicy`, `CrashEscapeActive`, `AlarmState`, `ShedAck`, `Dem` events, `WdgM` alive. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; crash path event-triggered with priority above comfort runnables; FFI enforced by OS partition and timing budget *(assumption)* [Ref 1, Ref 8]. |
| **Calibration** | Walk-away confirmation window 2 s *(illustrative)*; switch/latch debounce 20 ms *(illustrative)*; crank voltage threshold *(illustrative, ISO 16750-2 starting profile reference [Ref 5])*; parked-current sleep delay *(assumption)*; shed priority table by `VAR-*` [Ref 6]. |
| **Failure modes / DTC / UDS** | SOME/IP power-mode timeout `U0140` *(illustrative)*; lost SRS heartbeat without crash assertion *(no spurious unlock)*; NVM CRC invalid `B2215-05` *(illustrative)*; SecOC freshness rollback `U0100` *(illustrative)*; alarm tamper `B2215-06` *(illustrative)*; read via `0x19`, clear via `0x14`, power-mode DID via `0x22` [Ref 4, Ref 5]. |

---
