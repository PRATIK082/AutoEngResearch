# SWC-SY-SAFEGATE

**Parent ECU:** `ECU-SY-SAFE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-safe.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md).

### 6.2 `SWC-SY-SAFEGATE` — Safety State Arbitration & Minimum-Risk Manoeuvre Request

**Responsibility:** arbitrate the vehicle safety state from `SWC-SY-HBMON` verdicts, hardware monitor faults and limp-home policy; maintain dual-inverted safety state (active-low inhibit plus independent enable, stored as inverted bit pairs with CRC); command hard-wired safe-state outputs and verify readback; request MRM over the local ASIL-D channel; refuse all writes from non-safety planes. ASIL-D.

| Direction | Port / signal | Type / protection | Period | Source / sink |
|---|---|---|---|---|
| In | `SupervisionVerdict`, `SafeDefaultMask` | Static RTE ASIL-D | `10 ms` | `SWC-SY-HBMON` |
| In | Lockstep compare, windowed watchdog status, supply/clock monitor | Hardware register / WdgM | Event / `2 ms` | Board hardware |
| In | `VetoRequest`, `DiagnosticLock` | Read-only RTE / SOME/IP status with authorisation tag | Event | `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-SY-SEC` |
| Out | Dual-inverted hard-wired brake / steer / HV inhibit and telltale | Digital outputs with ADC readback, `<= 1 ms` *(illustrative)* reaction | Event / `2 ms` | Actuator discrete inputs |
| Out | `MRMRequest` (deceleration target, steering-centre inhibit, HV isolate) | Local ASIL-D CAN FD E2E Profile 4 | `10 ms` during trip | `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-PT-VCU` |
| Out | `SafetyStateLatch`, `EvidenceTrigger` | CRC-protected NVM + RTE | On transition | `SWC-SY-FIDIAG`, `ECU-SY-EDR` |

**Scheduling:** `SafeStateOut_Run` on high-priority `2 ms` task *(illustrative)* plus immediate interrupt path for hard-wired inhibit; `GateBIST_Run` at startup. Dual-inverted state writer performs read-verify-write-verify with bounded retry `<= 3` *(illustrative)*.

**Calibration:** arbitration priority order (personal safety > safe stop > limp-home > nominal), `LimpHomeSpeedLimit` `40 km/h`, `LimpHomeDecel` `2.0 m/s2`, `LimpHomeTimeout` `120 s`, `ReadbackDebounce` `2` cycles — all *(illustrative)* and CRC-protected.

**Diagram 10 — `SWC-SY-SAFEGATE` Block Architecture** (traces `REQ-SAFE-FUN-003`, `REQ-SAFE-IF-003`).

```mermaid
flowchart LR
  V["Supervision verdict and safe-default mask"] --> ARB["Priority arbiter and dual-inverted state"]
  HW["Lockstep watchdog supply and clock monitors"] --> ARB
  VETO["Read-only veto and diagnostic lock requests"] --> AUTH["Authorization and FFI gate"]
  AUTH -->|"Decision request only"| ARB
  ARB --> DUAL["Dual-inverted output storage with CRC"]
  DUAL --> DRV["Hard-wired dual drivers and ADC readback"]
  DRV --> ACT["Brake steer HV inhibit and telltale"]
  ARB --> MRM["ASIL-D MRM request generator"]
  MRM --> CAN["Local ASIL-D CAN FD safety channel"]
  ARB --> LATCH["Safety state latch and EDR trigger"]
```

**Diagram 11 — `SWC-SY-SAFEGATE` Arbitration Decision Flowchart** (traces `REQ-SAFE-SAFE-001`, `REQ-SAFE-FUN-001`).

```mermaid
flowchart TD
  START["Arbitration cycle"] --> HWF{"Internal lockstep watchdog or supply fault"}
  HWF -->|"Yes"| HARD["Force hard-wired safe state immediately latch evidence"]
  HWF -->|"No"| DEB{"Supervision verdict LOST or eFuse trip"}
  DEB -->|"Yes"| MRMREQ["Assert MRM request controlled decel steering centre HV isolate"]
  DEB -->|"No"| LIMP{"Active limp-home hold"}
  MRMREQ --> RB{"Output readback matches dual-inverted command"}
  RB -->|"No"| HARD
  RB -->|"Yes"| LATCH["Latch safety state trigger EDR capture"]
  LIMP -->|"Yes"| HOLD["Maintain limp-home inhibit until authorised reset or recovery"]
  LIMP -->|"No"| NOM["Dual-inverted gate released nominal supervision"]
  NOM --> VETO{"Authenticated veto from update or diagnostic plane"}
  VETO -->|"Yes"| HOLD
  VETO -->|"No"| NOM
```

**Diagram 12 — `SWC-SY-SAFEGATE` MRM Request and Hard-Wired Inhibit Sequence** (traces `UC-SAFE-004`, `ATP-SAFE-003`).

```mermaid
sequenceDiagram
  participant HB as SWC-SY-HBMON
  participant FG as SWC-SY-SAFEGATE
  participant HW as Dual-inverted drivers
  participant ESC as ECU-CH-ESC
  participant EPS as ECU-CH-EPS
  participant VCU as ECU-PT-VCU
  participant EDR as ECU-SY-EDR
  HB->>FG: "Verdict LOST heartbeat three-miss"
  FG->>FG: "Write dual-inverted inhibit pair and CRC"
  FG->>HW: "Assert active-low inhibit and independent enable"
  HW-->>FG: "ADC readback of both output lines"
  FG->>ESC: "MRMRequest controlled deceleration E2E P04"
  FG->>EPS: "MRMRequest steering-centre inhibit E2E P04"
  FG->>VCU: "MRMRequest torque inhibit and HV isolate E2E P04"
  FG->>EDR: "EvidenceTrigger with StbM timestamp"
  Note over FG,HW: "Readback mismatch forces hard-wired safe state without software arbitration"
```

**Diagram 13 — `SWC-SY-SAFEGATE` Dual-Inverted Arbitration State Machine** (traces `REQ-SAFE-SAFE-002`, `REQ-SAFE-IF-003`).

```mermaid
stateDiagram-v2
  state "Gate Released Nominal" as REL
  state "Veto Hold" as VETO
  state "MRM Active" as MRM
  state "Hard-Wired Safe State" as HARD
  state "Limp-Home Hold" as LIMP
  state "Latched Safe Stop" as LATCH
  [*] --> HARD
  HARD --> REL : "BIST pass and dual-inverted readback OK"
  REL --> VETO : "Authenticated update or diagnostic veto"
  VETO --> REL : "Veto cleared and channels healthy"
  REL --> MRM : "Verdict LOST or eFuse trip"
  VETO --> MRM : "Verdict LOST or eFuse trip"
  MRM --> HARD : "Output readback mismatch or internal fault"
  MRM --> LIMP : "Speed below threshold and no latching fault"
  MRM --> LATCH : "Latching ASIL-D fault or tamper evidence"
  LIMP --> HARD : "Limp-home timeout expired"
  LIMP --> REL : "All channels restored and authorised reset"
  LATCH --> HARD : "Authorised service clear and power cycle"
```

**Failure modes and DTC/UDS:**

| Failure mode | Detection | Reaction | Symbolic DTC / UDS |
|---|---|---|---|
| Lockstep compare mismatch / internal ECC error | Hardware compare / ECC interrupt | Immediate hard-wired safe state, no software gating | `SY_SAFE_WDG_TRIP`, `SY_SAFE_LOCKSTEP` via `0x19` |
| Dual-inverted output pair disagreement or readback mismatch | ADC readback and inverted-pair compare | Force both lines to inhibit, latch evidence | `SY_SAFE_GATE_MISMATCH` |
| Windowed watchdog expiry | WdgM / hardware watchdog | Hardware-driven safe output, island reset | `SY_SAFE_WDG_TRIP` |
| Unauthorised write to safety state | MPU violation / auth tag reject | Reject request, security event, NRC `0x33`/`0x34` to requester | `SY_SAFE_FFI_DENIED` |
| MRM request E2E transmit fault | E2E Protect status / CAN Tx error | Fall back to hard-wired inhibit and telltale | `SY_SAFE_MRM_TX_FAIL`, `U0140-87` on peer |
