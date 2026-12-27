# SWC-CH-ARS-TORQ

**Parent ECU:** `ECU-CH-ARS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

### 6.2 `SWC-CH-ARS-TORQ` — VDC Envelope Clipping and Torque Allocation

**Purpose:** clip the requested anti-roll torque to the `ECU-CH-VDC` stability envelope, 48 V/thermal budget and torque slew limit, then convert torque into split-bar actuator angle targets. **Implements**: `REQ-ARS-FUN-001`, `REQ-ARS-FUN-003`, `REQ-ARS-SAF-004`.

```mermaid
flowchart LR
  REQ["VDC torque request and envelope"] --> ENVELOPE["Envelope clip min max"]
  ROLL["CH_ARS_RollRate and RollEst"] --> GAIN["Roll attenuation law"]
  GAIN --> ENVELOPE
  PWR["48 V voltage and thermal budget"] --> LIMIT["Torque and slew limit"]
  ENVELOPE --> LIMIT
  LIMIT --> ALLOC["Split bar torque to angle allocator"]
  ALLOC --> OUT["Port CH_ARS_TorqueCmd and angle target"]
```

```mermaid
flowchart TD
  START["5 ms torque clipping runnable"] --> HEART{"VDC envelope E2E and heartbeat OK"}
  HEART -->|"NO"| SAFE["Fail safe: zero torque, passive bar retained, Dem U0121"]
  HEART -->|"YES"| ROLLOK{"Roll estimate valid"}
  ROLLOK -->|"NO"| SAFE
  ROLLOK -->|"YES"| CLIP{"Torque within VDC envelope"}
  CLIP -->|"NO"| CLAMPTORQUE["Clip to VDC envelope bound"]
  CLIP -->|"YES"| SLEW{"Slew rate within limit"}
  CLAMPTORQUE --> SLEW
  SLEW -->|"NO"| CLIPSLEW["Limit torque slew"]
  SLEW -->|"YES"| PWRCHK{"48 V and thermal budget OK"}
  CLIPSLEW --> PWRCHK
  PWRCHK -->|"NO"| DERATE["Derate torque toward zero"]
  PWRCHK -->|"YES"| PUB["Publish torque cmd and split bar angle target"]
  DERATE --> PUB
  SAFE --> OUT["Zero torque to ACT and warning to DIAG"]
  PUB --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC central chassis
  participant DIAG as SWC CH ARS DIAG
  participant ROLL as SWC CH ARS ROLL
  participant TORQ as SWC CH ARS TORQ
  participant ACT as SWC CH ARS ACT
  VDC->>DIAG: 5 ms torque envelope E2E P04
  DIAG->>TORQ: Validated VDC torque envelope
  ROLL->>TORQ: Roll angle roll rate and validity
  TORQ->>TORQ: Clip torque to VDC envelope and slew
  TORQ->>ACT: CH_ARS_TorqueCmd and split bar angle target
  Note over VDC,ACT: Inject VDC heartbeat loss above 20 ms
  DIAG-->>TORQ: E2E timeout and VDC envelope invalid
  TORQ->>ACT: Zero torque command and passive safe request
  TORQ->>DIAG: Dem U0121 and yellow chassis warning
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_VDC_ARS_TorqueLim`, `CH_ARS_TorqueReq`, `CH_ARS_RollEst` | Nm, Nm, deg | E2E P04 + internal VFB | 5 ms *(sourced)* |
| In | `CH_ARS_PowerAvail`, `CH_ARS_Temp` | bool, C | Internal VFB / ADC | 5 ms *(sourced)* |
| Out | `CH_ARS_TorqueCmd`, `CH_ARS_AngleTarget`, `CH_ARS_EnvelopeState` | Nm, deg, enum | Internal ASIL-B VFB -> `ACT` | 5 ms *(sourced)* |

**Scheduling & calibration:** `Task_ArsTorq` 5 ms *(sourced)*, WCET 0.9 ms *(illustrative)*; calibration: VDC envelope scaling, torque slew limit, 48 V thermal derate threshold above 105 C *(illustrative)*, split-bar geometry factor.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Torque beyond VDC envelope | Request outside clipped bound | Clip to bound, report diagnostic event | `C1C00` |
| VDC heartbeat loss | E2E timeout > 20 ms *(illustrative)* | Zero torque, passive bar retained | `U0121`, `U0293` |
| 48 V undervoltage / thermal | Supply or board temp out of range | Derate toward zero and warn | `C1C00` freeze frame |
