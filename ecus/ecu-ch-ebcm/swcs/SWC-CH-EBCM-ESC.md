# SWC-CH-EBCM-ESC

**Parent ECU:** `ECU-CH-EBCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

### 6.2 `SWC-CH-EBCM-ESC` — Yaw Stability, TCS/HSA Merge and ADAS Gate

**Purpose:** compute desired yaw and side-slip derivative, generate ESC differential pressure plus TCS/HSA interventions, and gate ADAS AEB/MRM requests with SOTIF confidence cancellation.

```mermaid
flowchart LR
  OMEGA["Wheel omega and slip"] --> DES["Desired yaw rate model"]
  IMU["Direct yaw rate and accel"] --> ERR["Yaw error and side slip derivative"]
  SAS["Steering angle"] --> DES
  DES --> ERR
  ERR --> ESC["ESC differential brake request"]
  SLIP["Drive wheel slip"] --> TCS["TCS torque cut and brake diff"]
  GRADE["Grade and standstill"] --> HSA["HSA hold pressure"]
  CA["CA AEB MRM SecOC P04"] --> SOTIF{"ODD and confidence valid"}
  SOTIF -->|"YES"| ESC
  SOTIF -->|"NO"| CANCEL["Cancel ADAS request only"]
  ESC --> HYD["SWC CH EBCM HYD"]
  TCS --> HYD
  HSA --> HYD
  CANCEL --> HYD
```

```mermaid
flowchart TD
  IN["5 ms stability runnable"] --> PLAUS{"IMU and steering plausible"}
  PLAUS -->|"NO"| SAFE["Disable ESC yaw and ADAS gate keep ABS and base brake"]
  PLAUS -->|"YES"| SPD{"Speed above 20 km/h and not reverse"}
  SPD -->|"NO"| HSA{"Grade standstill and launch hysteresis"}
  HSA -->|"YES"| HOLD["HSA hold pressure request"]
  HSA -->|"NO"| NORM["No stability intervention"]
  SPD -->|"YES"| YERR{"Yaw error above ESC deadband"}
  YERR -->|"YES"| SOTIF{"ADAS request ODD confidence and SecOC valid"}
  SOTIF -->|"YES"| ADASREQ["Combine ADAS MRM with ESC yaw moment"]
  SOTIF -->|"NO"| DRVYAW["Driver-only ESC yaw moment"]
  YERR -->|"NO"| TCSCHK{"Drive wheel slip above TCS limit"}
  TCSCHK -->|"YES"| TCSREQ["Torque cut and inner rear brake"]
  TCSCHK -->|"NO"| NORM
  SAFE --> OUT["Publish request set to HYD and SAFETY"]
  HOLD --> OUT
  ADASREQ --> OUT
  DRVYAW --> OUT
  TCSREQ --> OUT
  NORM --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as IMU and SAS
  participant ESC as SWC CH EBCM ESC
  participant E2E as SWC CH EBCM SAFETY
  participant HYD as SWC CH EBCM HYD
  IMU->>ESC: Direct yaw rate steering angle wheel omega
  E2E->>ESC: Validated CA MRM request and confidence DID
  ESC->>ESC: Desired yaw model and differential brake request
  ESC->>HYD: ESC yaw moment and ABS ceiling constraint
  Note over IMU,HYD: Inject SOTIF confidence drop during MRM
  E2E->>ESC: Confidence below threshold and ODD exit
  ESC->>HYD: Cancel MRM request and keep driver ESC stability
```

| Aspect | Specification |
|---|---|
| Inputs | Wheel omega/slip, direct yaw rate/lateral/longitudinal accel, steering angle, `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, ODD/confidence DID |
| Outputs | ESC differential pressure request, TCS torque cut/brake diff, HSA hold command, `CH_ESC_YawErr`, ADAS cancellation flag |
| Scheduling | `Task_Ctrl` 2–5 ms *(illustrative)*; WCET 1.6 ms *(illustrative)* |
| Calibration | Desired-yaw model, ESC enable > 20 km/h (sourced UN R13-H Annex 9 Part A 2.2.2), startup plausibility <= 2 min, SOTIF confidence cut-off, HSA hysteresis *(illustrative)* |
| Failure modes | IMU bias, yaw model mismatch, stale ADAS request, TCS/ESC conflict, HSA stuck hold |
| DTC / UDS | `C1145`, `C0055`, `U0293` *(illustrative)*; `0x19`, `0x22` confidence DID |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-FUN-002`, `REQ-EBCM-FUN-004`. **Status**: Approved *(pending SOTIF and track sign-off)*.
