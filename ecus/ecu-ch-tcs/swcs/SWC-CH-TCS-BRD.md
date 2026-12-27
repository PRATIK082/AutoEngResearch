# SWC-CH-TCS-BRD

**Parent ECU:** `ECU-CH-TCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

### 6.3 `SWC-CH-TCS-BRD` — Differential Brake Arbitration

**Purpose:** request small individual-wheel differential braking only when residual slip remains after torque truncation, and only within the ABS slip ceiling and `ECU-CH-VDC` yaw envelope.

```mermaid
flowchart LR
  RES["Residual driven wheel slip"] --> YAW["VDC yaw error and ABS ceiling"]
  YAW --> CLIP["Clip differential pressure per wheel"]
  CLIP --> OUT["Port CH_TCS_BrakeDiff bar"]
```

```mermaid
flowchart TD
  EN["5 to 10 ms brake arbitration runnable"] --> ACT{"TCS active and torque cut applied"}
  ACT -->|"NO"| ZERO["Differential brake zero"]
  ACT -->|"YES"| ABS{"ABS full cycling active"}
  ABS -->|"YES"| YIELD["Yield to ABS slip ceiling no diff brake"]
  ABS -->|"NO"| YAW{"VDC yaw envelope valid"}
  YAW -->|"NO"| ZERO
  YAW -->|"YES"| RES{"Residual slip above threshold"}
  RES -->|"YES"| BRD["Compute bounded per wheel differential pressure"]
  RES -->|"NO"| ZERO
  BRD --> GATE["Request guarded enable from DIA"]
  ZERO --> GATE
  YIELD --> GATE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TCS_Slip_1..4`, `CH_TCS_RawTorqueCut`, `CH_VDC_YawErr`, `CH_ABS_Active` | ratio, Nm, deg/s, bool | Internal VFB / E2E P04 via `DIA` | 5–10 ms *(illustrative)* |
| Out | `CH_TCS_RawBrakeDiff_1..4` | bar | Internal VFB -> `DIA` | 5–10 ms *(illustrative)* |
| Out | `CH_TCS_BrakeDiff`, `CH_TCS_BrdActive` | bar, bool | E2E P05 to `ECU-CH-ESC` / `ECU-CH-EBCM` | 5–10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Brd` 5–10 ms *(illustrative)*, WCET 0.9 ms *(illustrative)*; calibration: residual slip threshold, maximum differential pressure, thermal derate above 105 C *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Differential brake conflicts with ABS ceiling | `CH_ABS_Active` assertion and monitor direction check | Release differential brake, ABS priority preserved | `C1A12` *(illustrative)* |
| Brake modulator E2E loss | AUTOSAR E2E verdict | Release differential brake, retain driver braking | `U0121`, `C1070`–`C1099` |
