# SWC-CH-CA-PRED

**Parent ECU:** `ECU-CH-CA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

### 6.1 `SWC-CH-CA-PRED` — TTC and Conflict Prediction

**Purpose:** consume gPTP-synchronised object tracks and ego motion, reject stale tracks, compute time-to-collision and required deceleration for each relevant obstacle, and output a bounded candidate deceleration within ODD limits.

```mermaid
flowchart LR
  OBJ["gPTP object tracks and lanes"] --> STALE["Timestamp and staleness guard"]
  EGO["Ego speed yaw and accel"] --> TTC["TTC and conflict prediction"]
  STALE --> TTC
  TTC --> BOUND["Bound decel to ODD and friction envelope"]
  BOUND --> OUT["Port CA_CandidateDecel and CA_TTC"]
```

```mermaid
flowchart TD
  START["50 ms prediction service"] --> STALE{"Object tracks fresh and time aligned"}
  STALE -->|"NO"| CANCEL["Publish no request and SOTIF stale trigger"]
  STALE -->|"YES"| TTC{"Conflict predicted within ODD horizon"}
  TTC -->|"NO"| MON["Monitor only"]
  TTC -->|"YES"| BOUND["Compute bounded decel and confidence"]
  BOUND --> OUT["Publish candidate request to SOTIF and MRM"]
  CANCEL --> OUT
  MON --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `ara::com` object tracks, lanes, ego motion, map ODD | SI units, gPTP timestamp | Timestamp plausibility, `ara::iam` service auth | 50 ms *(illustrative)* |
| Out | `CA_CandidateDecel`, `CA_TTC`, `CA_PredConfidence` | m/s², s, ratio | To `SOTIF` / `MRM` within HPC + cross-check to island | 50 ms *(illustrative)* |

**Scheduling & calibration:** 50 ms service *(illustrative)*, WCET 4.0 ms *(illustrative)*; calibration: TTC horizon, object confirmation hysteresis, decel bound, ODD geometry; UN R152 AEB acceptance scenario targets remain type-approval gates.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stale or unsynchronised object tracks | gPTP timestamp and age check | Cancel AEB/MRM, set SOTIF trigger | `U0293`, `CA_SOTIF_Trigger` *(illustrative)* |
| Prediction out of ODD bounds | Independent evaluator range check | Reject candidate request | `U0293` / `C1A20` *(illustrative)* |
