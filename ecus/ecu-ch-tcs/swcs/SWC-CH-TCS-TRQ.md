# SWC-CH-TCS-TRQ

**Parent ECU:** `ECU-CH-TCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

### 6.2 `SWC-CH-TCS-TRQ` — Bounded Torque Truncation

**Purpose:** compute a non-negative `CH_TCS_TorqueCut` (Nm) bounded by available drive torque, apply a calibrated slew limit to avoid driveline shock and unintended yaw, and coordinate regen truncation on BEV variants.

```mermaid
flowchart LR
  SLIP["Drive slip and excess torque"] --> LIMIT["Bound by available torque and driver demand"]
  VDC["CH_VDC_TorqueLimit"] --> LIMIT
  REGEN["CH_PT_RegenAvail"] --> LIMIT
  LIMIT --> SLEW["Slew rate limiter"]
  SLEW --> RAW["Raw torque cut request to DIA"]
```

```mermaid
sequenceDiagram
  autonumber
  participant SLIP as SWC CH TCS SLIP
  participant TRQ as SWC CH TCS TRQ
  participant DIA as SWC CH TCS DIA
  participant VCU as ECU PT VCU
  participant BRD as SWC CH TCS BRD
  SLIP->>TRQ: Driven wheel slip above target and excess torque
  TRQ->>DIA: Query VDC torque limit and E2E status
  DIA-->>TRQ: Validated VDC limit and powertrain E2E OK
  TRQ->>TRQ: Clamp cut to available torque and apply slew limit
  TRQ->>DIA: Raw CH_TCS_TorqueCut request
  DIA->>VCU: Guarded E2E P05 torque cut request
  VCU-->>DIA: Achieved torque acknowledgement
  DIA-->>TRQ: Residual slip status
  Note over SLIP,VCU: Inject lost communication with powertrain
  DIA-->>TRQ: E2E timeout on powertrain PDU
  TRQ->>DIA: Zero torque cut request within 20 ms budget
  DIA->>VCU: Zero cut release driver demand
  DIA->>BRD: Release differential brake
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TCS_Slip_1..4`, `CH_PT_TorqueAvail`, `CH_VDC_TorqueLimit`, `CH_PT_RegenAvail` | ratio, Nm, Nm, bool | Internal VFB / E2E P05 via `DIA` | 10 ms *(illustrative)* |
| Out | `CH_TCS_RawTorqueCut`, `CH_TCS_RegenInhibit` | Nm, bool | Internal VFB -> `DIA` | 10 ms *(illustrative)* |
| Out | `CH_TCS_TorqueCut`, `CH_TCS_Active` | Nm, bool | E2E P05 via `DIA` to powertrain | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Trq` 10 ms *(illustrative)*, WCET 1.2 ms *(illustrative)*; calibration: slip-to-torque gain, cut slew rate, regen-first vs friction-first blend map, powertrain acknowledgement timeout *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stale torque-cut request | E2E counter/timeout or missing acknowledgement | Zero torque cut, release driver demand | `U0293`, `U0100`, `0x19` |
| Torque cut exceeds available torque | Clamp and monitor cross-check | Reject request, degrade TCS, yellow telltale | `C1A10` *(illustrative)* |
| Regen cut-out without friction replacement | `CH_PT_TorqueActual` vs demanded deceleration mismatch | Inhibit regen-first mode, full friction braking | `C1A11` *(illustrative)* |
