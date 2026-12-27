# SWC-PT-EAXLE-DIFF

**Parent ECU:** `ECU-PT-EAXLE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

### 6.2 `SWC-PT-EAXLE-DIFF` — `DiffLock_SW` (Differential Lock and Disconnect Interlock)

**Role (ASIL-B *(illustrative)*):** Controls axle differential lock or half-shaft disconnect actuator with speed/torque-differential interlocks and position confirmation, reverting to passive-safe unlock on loss of command. Traces `REQ-PT-EAXLE-FUN-002`, `REQ-PT-EAXLE-SAF-005`.

**Diagram 8 — Block architecture.**

```mermaid
flowchart LR
    CMD["Lock or disconnect request"] --> GATE["Speed and torque delta envelope gate"]
    SPD["Axle wheel speed L and R"] --> GATE
    DT["Left right torque delta"] --> GATE
    GATE --> DRV["Locker driver with dual channel inhibit"]
    DRV --> ACT["Differential lock or disconnect actuator"]
    POS["Actuator position sensor"] --> MON["Position confirmation and timeout"]
    ACT --> POS
    MON -- "Mismatch or timeout" --> UNLOCK["Passive safe unlock"]
    MON -- "Confirmed" --> PUB["Publish Locker_State"]
```

**Diagram 9 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["10 ms differential control tick"] --> SUP{"Supervised mode and actuator equipped"}
    SUP -- "No" --> PASSIVE["Hold passive safe unlock no command"]
    SUP -- "Yes" --> ENV{"Speed and torque delta inside lock envelope"}
    ENV -- "No" --> UNLOCK["Command unlock and report inhibit"]
    ENV -- "Yes" --> CMD{"Lock requested and E2E valid"}
    CMD -- "No" --> UNLOCK
    CMD -- "Yes" --> DRV["Drive lock actuator"]
    DRV --> POS{"Position confirmed before timeout"}
    POS -- "No" --> UNLOCK
    POS -- "Yes" --> LOCKED["Publish locked state"]
```

**Diagram 10 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant SPLT as "AxleSplit_SW"
    participant DIFF as "DiffLock_SW"
    participant ACT as "Locker actuator and position sensor"
    participant ESC as "ECU CH ESC"
    SPLT->>DIFF: "Lock request with axle speed and torque delta"
    ESC-->>DIFF: "Stability inhibit flag"
    alt Stability inhibit or envelope exceeded
      DIFF->>ACT: "Command passive safe unlock"
      DIFF-->>SPLT: "Lock inhibited and DTC"
    else Conditions satisfied
      DIFF->>ACT: "Energise lock actuator"
      ACT-->>DIFF: "Position confirmed"
      DIFF-->>SPLT: "Locker_State locked"
    end
```

**Diagram 11 — State view.**

```mermaid
stateDiagram-v2
  state "UNLOCKED" as UNLOCKED
  state "LOCKING" as LOCKING
  state "LOCKED" as LOCKED
  state "UNLOCKING" as UNLOCKING
  state "INHIBITED" as INHIBITED
  [*] --> UNLOCKED
  UNLOCKED --> LOCKING: "Request inside speed and torque envelope"
  LOCKING --> LOCKED: "Position confirmed before timeout"
  LOCKING --> INHIBITED: "Timeout or speed exceedance"
  LOCKED --> UNLOCKING: "Release request or envelope exit"
  UNLOCKING --> UNLOCKED: "Position confirmed"
  INHIBITED --> UNLOCKED: "Passive safe unlock confirmed"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-002`).**

| Item | Detail |
|---|---|
| Inputs | Lock/disconnect request, axle speed L/R, torque delta, ESC inhibit, actuator position, E2E status |
| Outputs | `Locker_Cmd`, `Locker_State`, Dem `P1A51` and inhibit event |
| Scheduling | 10 ms runnable *(illustrative)* |
| Calibration *(illustrative)* | Max lock speed, max torque delta, actuator travel timeout, unlock hysteresis |
| Failure modes and DTC/UDS | Actuator stuck, position sensor open, speed exceedance → passive-safe unlock, `0x19`, RID `0x0430` in `SERVICE` with axle stationary |
