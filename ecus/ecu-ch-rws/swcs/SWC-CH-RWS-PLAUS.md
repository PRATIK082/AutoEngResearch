# SWC-CH-RWS-PLAUS

**Parent ECU:** `ECU-CH-RWS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

### 6.3 `SWC-CH-RWS-PLAUS` — Dual-Channel Plausibility and Safety Gate

**Purpose:** independently check dual rear angle channels against each other and the yaw-rate/lateral-acceleration model, hold dual-inverted inverter-enable words and command passive-safe neutral on any violation inside the **113 ms** reaction budget. **Implements**: `REQ-RWS-FUN-003`, `REQ-RWS-SAF-003`, `REQ-RWS-PERF-001`.

```mermaid
flowchart LR
  A1["Rear angle channel 1"] --> DIF{"Dual channel divergence check"}
  A2["Rear angle channel 2"] --> DIF
  IMU["IMU yaw rate and lateral accel"] --> YAW{"Yaw residual check"}
  DIF --> INV["Dual inverted enable AND gate"]
  YAW --> INV
  E2E["E2E and SecOC verdicts"] --> INV
  WDG["WdgM and supply status"] --> INV
  RAW["Raw inverter duty from CTRL"] --> INV
  INV -->|"PASS"| OUT["Guarded inverter enable and duty"]
  INV -->|"FAIL"| SAFE["Neutral rear angle, clear enables, UN R79 warning and Dem"]
```

```mermaid
flowchart TD
  START["5 ms independent monitor runnable"] --> INV{"Enable and enable_inv match inverted magic"}
  INV -->|"NO"| SAFE["Fail safe: zero duty, clear enables, neutral target, Dem B1342"]
  INV -->|"YES"| E2E{"E2E P04 P05 and SecOC verdicts OK"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| DUAL{"Dual rear angle divergence within threshold"}
  DUAL -->|"NO"| SAFE
  DUAL -->|"YES"| YAW{"Yaw rate residual within FTT derived bound"}
  YAW -->|"NO"| SAFE
  YAW -->|"YES"| TIME{"Fault reaction latency within 113 ms budget"}
  TIME -->|"NO"| SAFE
  TIME -->|"YES"| PASS["Publish guarded inverter enable and health"]
  SAFE --> WARN["UN R79 warning via DIA plus Dem C1B00"]
  PASS --> END["Report health to DIA"]
  WARN --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  participant SENS as Dual rear angle sensors
  participant IMU as IMU yaw rate
  participant INV as Rear inverter
  participant DIA as SWC CH RWS DIA
  CTRL->>PLAUS: Raw inverter duty request
  SENS->>PLAUS: Angle channel 1 and channel 2
  IMU->>PLAUS: Yaw rate E2E P04
  PLAUS->>INV: Guarded enable and duty
  Note over SENS,INV: Inject single rear angle channel stuck at 0 deg
  SENS-->>PLAUS: Channel divergence above threshold
  PLAUS->>INV: Clear dual inverted enable words and command neutral within 113 ms combined budget
  PLAUS->>DIA: Dem C1B00 plus freeze frame
  DIA-->>DIA: Drive yellow RWS warning per UN R79 Annex 4
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_RWS_AngleAct_1/2`, `CH_RWS_RawDuty`, `CH_IMU_YawRate`, `E2EStatus`, `SupplyHealth` | deg, %, deg/s, enum, bool | Independent monitor core | 5 ms *(illustrative)* |
| Out | `CH_RWS_DriveEnable`, `CH_RWS_NeutralReq`, `CH_RWS_WarnReq` | bool, bool, bool | Guarded VFB -> `CTRL`, CAN FD E2E P05 -> `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_RwsMon` 5 ms *(illustrative)* on lockstep monitor core, WCET 0.9 ms *(illustrative)*; calibration: dual angle divergence threshold and debounce, yaw-rate residual bound (< 5 deg/s / < 3 deg/s *(assumption)*), reaction latency budget 113 ms *(sourced)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual angle divergence | Channel delta > threshold for debounce | Clear enables, neutral rear angle, warn | `C1B00` |
| Yaw-rate residual exceed | Measured yaw vs model beyond bound | Neutral rear angle, VDC alert | `C1B00`, `U0121` |
| Reaction latency overrun | FDTI/FRTI measurement > 113 ms combined | Lock out RWS until authenticated repair | `C1B00` freeze frame |
