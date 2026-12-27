# SWC-BD-WAKE

**Parent ECU:** `ECU-BD-KICK`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

### 5.3 `SWC-BD-WAKE` — Wake Qualification, Vehicle-State Veto and Command Issuance

**Responsibility.** Qualify wake events before releasing the MCU, arbitrate vehicle-state vetoes and load shedding, and issue `TailgateOpenReq` only on a dual-inverted granted authorisation word. Interface: `WakeSource`, `VehicleState`, `ShedCommand`, `KickAuth` → `TailgateOpenReq`, `WakeAck`, `SleepRequest` [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  AFE["Analogue wake comparator"] --> SBC["SBC wake qualification"]
  SBC --> ARB["Wake source arbiter"]
  LIN["LIN dominant wake 250 us to 5 ms"] --> ARB
  PWR["ECU-EN-PWR and ShedCommand"] --> ARB
  ARB --> VETO["Vehicle-state veto speed PARK tailgate moving"]
  AUTH["Dual-inverted KickAuth from AUTH-GATE"] --> ISSUE["Command issuance and freshness counter"]
  VETO --> ISSUE
  ISSUE --> SEC["SecOC MAC and E2EXf at PduR and RTE"]
  SEC --> PTG["ECU-BD-PTG over CAN FD"]
  ISSUE --> SLEEP["Sleep delay and uA sleep controller"]
  SLEEP --> SBC
  WDG["SBC independent watchdog"] --> SLEEP
```

Traces: `REQ-KICK-PT-002`, `REQ-KICK-PT-003`, `REQ-KICK-SF-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Wake or 10 ms runnable"] --> VALID["Wake source qualified by SBC"]
  VALID -->|"No"| SLEEP["Return to SLEEP_ARMED, no CAN FD traffic"]
  VALID -->|"Yes"| MOV["Vehicle speed zero, PARK and tailgate idle"]
  MOV -->|"No"| SLEEP
  MOV -->|"Yes"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| SLEEP
  SHED -->|"No"| WORD["Dual-inverted KickAuth valid"]
  WORD -->|"No"| DENY["Deny, Dem auth fault, no command"]
  WORD -->|"Yes"| FRESH["Freshness and MAC assembled"]
  FRESH --> SEND["Emit TailgateOpenReq over CAN FD"]
  SEND --> DONE["Start calibrated sleep delay after ack or timeout"]
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-SF-003`, `REQ-KICK-PT-003`; sleep delay *(assumption 2–5 s)*.

#### 5.3.3 Interaction sequence (wake, shed and sleep)

```mermaid
sequenceDiagram
  participant "AFE and SBC" as HW
  participant "SWC-BD-WAKE" as WAKE
  participant "ECU-EN-PWR" as PWR
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "ECU-BD-PTG" as PTG
  participant "SWC-BD-DIAG" as DIAG
  HW->>WAKE: "Qualified wake qualifier and LIN wake pulse"
  PWR->>WAKE: "VehicleState RUN and ShedCommand none"
  AUTH->>WAKE: "Dual-inverted KickAuth granted"
  WAKE->>PTG: "TailgateOpenReq with SecOC MAC and E2E"
  PTG-->>WAKE: "TailgateStatus opening"
  WAKE->>DIAG: "Wake source and sleep reason counters"
  PWR->>WAKE: "ShedCommand cold crank"
  WAKE->>HW: "Sleep request and electrode AFE armed"
```

Traces: `REQ-KICK-PT-002`, `REQ-KICK-PT-003`, `REQ-KICK-IF-003`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "SLEEP_ARMED" as SLEEP_ARMED
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "VETO_CHECK" as VETO_CHECK
  state "COMMAND_ISSUE" as COMMAND_ISSUE
  state "HOLD_DENIED" as HOLD_DENIED
  state "SLEEP_DELAY" as SLEEP_DELAY
  [*] --> SLEEP_ARMED
  SLEEP_ARMED --> WAKE_QUALIFY: "Valid wake qualifier"
  WAKE_QUALIFY --> VETO_CHECK: "SBC and MCU awake"
  WAKE_QUALIFY --> SLEEP_ARMED: "Glitch rejected"
  VETO_CHECK --> COMMAND_ISSUE: "Vetoes clear and KickAuth granted"
  VETO_CHECK --> HOLD_DENIED: "Veto active or auth invalid"
  COMMAND_ISSUE --> SLEEP_DELAY: "Command ack or timeout"
  HOLD_DENIED --> SLEEP_DELAY: "Denial logged"
  SLEEP_DELAY --> SLEEP_ARMED: "Sleep delay elapsed and no new wake"
```

Traces: `REQ-KICK-PT-002`, `REQ-KICK-SF-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WakeQualifier`, `WakeSource`, `VehicleState`, `ShedCommand`, `TailgateStatus`, dual-inverted `KickAuth`, WdgM trigger. |
| **Outputs** | `TailgateOpenReq` (SecOC + E2EXf), `WakeAck`, `SleepRequest`, wake/sleep reason counters. |
| **Scheduling** | 10 ms cyclic runnable plus wake interrupt path in `ZCU-RR`; LIN wake pulse 250 µs–5 ms [Ref 13]; SBC independent watchdog *(assumption)*. |
| **Calibration** | Sleep delay 2–5 s *(assumption)*, wake debounce 20 ms *(illustrative)*, LIN frame timeout 150 ms *(illustrative)*, cold-crank shed order [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. |
| **Failure modes / DTC / UDS** | Spurious wake storm `B2224-11` *(illustrative)*; watchdog reset `B2224-12` *(illustrative)*; CAN FD timeout to `ECU-BD-PTG` `U0100` *(illustrative)*; read via `0x19`, clear via `0x14`, wake history via `0x22` DID [Ref 11]. |

---
