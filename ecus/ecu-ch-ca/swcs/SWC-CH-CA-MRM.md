# SWC-CH-CA-MRM

**Parent ECU:** `ECU-CH-CA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

### 6.2 `SWC-CH-CA-MRM` — Minimum-Risk Manoeuvre Supervision

**Purpose:** compute a bounded lateral path / steering request for ADS fallback or unavoidable collision, constrained by available lateral clearance, road friction and `ECU-CH-VDC` yaw stability envelope; cancel when driver control or ODD is lost.

```mermaid
flowchart LR
  FALL["ADS fallback and driver status"] --> MRM["MRM trajectory candidate"]
  PRED["Prediction and clearance"] --> MRM
  VDC["VDC yaw envelope"] --> CLIP["Clip lateral steer request"]
  MRM --> CLIP
  CLIP --> OUT["Port CA_MRM_SteerReq candidate"]
```

```mermaid
flowchart TD
  EN["50 ms MRM runnable"] --> FALL{"ADS fallback active and ODD valid"}
  FALL -->|"NO"| IDLE["No MRM request"]
  FALL -->|"YES"| CLR{"Lateral clearance and yaw envelope sufficient"}
  CLR -->|"NO"| CANCEL["Cancel MRM and request safe stop"]
  CLR -->|"YES"| BOUND["Compute bounded steer and decel candidate"]
  BOUND --> EVAL["Send to SOTIF and independent evaluator"]
  CANCEL --> EVAL
  IDLE --> EVAL
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | ADS fallback status, driver monitoring, lateral clearance, `CH_VDC_YawEnvelope` | enum, m, deg/s | E2E P04 + SecOC for VDC envelope | 50 ms *(illustrative)* |
| Out | `CA_MRM_SteerReq` candidate, `CA_MRM_Active` | deg, bool | To `SOTIF` / independent evaluator | 50 ms *(illustrative)* |

**Scheduling & calibration:** 50 ms service *(illustrative)*, WCET 3.0 ms *(illustrative)*; calibration: lateral acceleration limit, steer slew, clearance margin, ODD fallback policy *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Driver regain / ODD exit during MRM | Driver monitoring and ODD monitor | Cancel MRM request, return to driver control | `CA_SOTIF_Trigger`, `0x19` |
| Lateral clearance misestimate | Independent evaluator and VDC rejection | Cancel MRM, safe stop via brake channel | `U0293` *(illustrative)* |
