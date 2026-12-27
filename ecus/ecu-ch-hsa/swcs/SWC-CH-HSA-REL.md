# SWC-CH-HSA-REL

**Parent ECU:** `ECU-CH-HSA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

### 6.3 `SWC-CH-HSA-REL` — Launch Hysteresis and Release Ramp

**Purpose:** compute the grade-dependent drive-torque release threshold, observe actual rearward motion during the transition and command a bounded pressure release ramp that avoids rollback and drive/brake fighting. **Implements**: `REQ-HSA-FUN-003`, `REQ-HSA-PERF-001`.

```mermaid
flowchart LR
  GRADE["CH_HSA_GradeEst percent"] --> HYST["Grade torque hysteresis model"]
  VCU["CH_VCU_DriveTorqueAct Nm"] --> CMP{"Drive torque above hysteresis"}
  HYST --> CMP
  WSS["Wheel speed and accel"] --> OBS["Rollback observer"]
  CMP -->|"YES"| RAMP["Bounded pressure release ramp"]
  CMP -->|"NO"| KEEP["Hold pressure"]
  OBS -->|"Rollback above limit"| RAMP
  RAMP --> OUT["Port CH_HSA_ReleaseOk and ramp rate"]
  KEEP --> OUT
```

```mermaid
flowchart TD
  START["10 ms launch release runnable"] --> GVALID{"Grade estimate valid"}
  GVALID -->|"NO"| SAFE["Fail safe: ReleaseOk false, HOLD clears enable and releases"]
  GVALID -->|"YES"| TORQ{"Drive torque above m g sin theta plus margin"}
  TORQ -->|"NO"| ROLL{"Observed rollback beyond calibrated threshold"}
  ROLL -->|"YES"| SAFE
  ROLL -->|"NO"| KEEP["ReleaseOk false: maintain hold"]
  TORQ -->|"YES"| RATE{"Ramp rate within calibrated limit"}
  RATE -->|"NO"| CLIP["Clip ramp to limit and continue"]
  RATE -->|"YES"| REL["ReleaseOk true: progressive release"]
  CLIP --> REL
  SAFE --> DONE["Report state and Dem if persistent"]
  KEEP --> DONE
  REL --> DONE
```

```mermaid
sequenceDiagram
  autonumber
  participant VCU as ECU PT VCU
  participant GRADE as SWC CH HSA GRADE
  participant REL as SWC CH HSA REL
  participant HOLD as SWC CH HSA HOLD
  participant ESC as ESC EBCM pressure loop
  VCU->>REL: CH_VCU_DriveTorqueAct Nm E2E P05
  GRADE->>REL: Grade 15 percent valid
  REL->>REL: Compute hysteresis torque plus rollback margin
  REL->>HOLD: ReleaseOk false while torque below threshold
  HOLD->>ESC: Maintain hold pressure
  VCU->>REL: Drive torque crosses hysteresis
  REL->>HOLD: ReleaseOk true plus bounded ramp rate
  HOLD->>ESC: Progressive valve release
  ESC-->>REL: Wheel pressure feedback and zero rollback
  Note over VCU,ESC: Inject stale drive-torque E2E timeout
  REL->>HOLD: Torque invalid, ReleaseOk false with safe release request
  HOLD->>ESC: Clear hold enable and preserve driver service braking
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_VCU_DriveTorqueAct`, `CH_HSA_GradeEst` | Nm, % | E2E P05 + internal VFB | 10 ms *(illustrative)* |
| In | `CH_WSS_1..4`, `CH_ESC_PressAct` | rad/s, bar | Internal ASIL-D VFB | 5–10 ms *(illustrative)* |
| Out | `CH_HSA_ReleaseOk`, `CH_HSA_RampRate` | bool, bar/s | Internal ASIL-D VFB -> `HOLD` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_HsaRel` 10 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; calibration: mass proxy *(assumption)*, driveline efficiency eta, torque margin, pressure ramp bar/s, rollback threshold m *(illustrative)*; NvM signed and variant bound.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stale drive torque | E2E timeout > 100 ms *(illustrative)* | ReleaseOk false and safe release branch | `U0293` |
| Rollback observer threshold exceed | Rearward speed > 0.2 m/s *(illustrative)* | Escalate release or cancel hold with warning | `C0040` |
