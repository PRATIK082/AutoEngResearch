# SWC-CH-VDC-COORD

**Parent ECU:** `ECU-CH-VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

### 6.3 `SWC-CH-VDC-COORD` — Desired Yaw, Envelope and Allocation Planner

**Purpose:** compute desired yaw rate and side-slip target from driver steering and estimated adhesion, derive stability margins (UN R79 / UN R13-H envelope), gate ADAS requests per ISO 21448:2022, and produce a bounded allocation plan for braking, rear steering, camber and propulsion torque.

```mermaid
flowchart LR
  STATE["Validated dynamic state"] --> DES["Desired yaw rate and side slip model"]
  DRV["Driver steering and pedal demand"] --> DES
  DES --> ERR["Yaw error and stability margin"]
  ERR --> ENV["Brake steer torque envelope limits"]
  ADAS["CA AEB MRM and confidence"] --> SOTIF{"ODD valid and confidence above threshold"}
  SOTIF -->|"YES"| ENV
  SOTIF -->|"NO"| CANCEL["Cancel ADAS request only"]
  ENV --> PLAN["Bounded allocation plan"]
  PLAN --> ARB["SWC CH VDC ARB"]
  CANCEL --> ARB
```

```mermaid
flowchart TD
  START["5 ms coordination runnable"] --> CONF{"FUSE confidence OK"}
  CONF -->|"NO"| SAFE["Emit zero supplemental request and driver authority flag"]
  CONF -->|"YES"| YERR{"Yaw error above deadband"}
  YERR -->|"NO"| TRIM["Nominal envelope limits only"]
  YERR -->|"YES"| SOTIF{"ADAS request ODD and confidence valid"}
  SOTIF -->|"NO"| DRIVER["Driver-only stability plan and cancel ADAS"]
  SOTIF -->|"YES"| ALLOC["Allocate brake moment plus steer and torque trim"]
  ALLOC --> CAP{"All actuator commands within per-actuator envelope"}
  CAP -->|"NO"| CLIP["Clip to envelope and recheck priority"]
  CAP -->|"YES"| PUB["Publish bounded allocation plan to ARB"]
  CLIP --> PUB
  TRIM --> PUB
  DRIVER --> PUB
  SAFE --> PUB
```

```mermaid
sequenceDiagram
  autonumber
  participant FUSE as SWC CH VDC FUSE
  participant COORD as SWC CH VDC COORD
  participant E2E as SWC CH VDC E2E
  participant ARB as SWC CH VDC ARB
  FUSE->>COORD: Dynamic state yaw rate ref speed confidence
  E2E->>COORD: CA MRM request ODD status confidence DID
  COORD->>COORD: Desired yaw model and stability margin
  COORD->>ARB: Bounded brake steer torque allocation plan
  Note over E2E,ARB: SOTIF perception degradation confidence drop
  E2E->>COORD: Confidence below threshold and ODD exit
  COORD->>ARB: Cancel ADAS authority retain driver stability plan
  ARB->>ARB: Reset MRM escalation timer
```

| Aspect | Specification |
|---|---|
| Inputs | Validated dynamic state from `FUSE`; driver steering/pedal; `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, ODD and SOTIF confidence DID |
| Outputs | Brake yaw-moment request to `ESC`/`EBCM`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_CAMB_Limit`, `CH_VDC_SteerLimit`, ADAS cancellation flag |
| Scheduling | `Task_Coord` 5 ms *(illustrative)*; WCET 1.4 ms *(illustrative)* |
| Calibration | Desired-yaw gain vs speed and mu, side-slip deadband, UN R79 ASE yaw-rate-change bounds, SOTIF confidence threshold *(illustrative)* |
| Failure modes | Desired-yaw model mismatch, actuator envelope overflow, stale ODD, SOTIF false confidence |
| DTC / UDS | `U0293` lost ADAS message, `C1B00` RWS envelope violation *(illustrative)*; `0x19`, `0x22` confidence DID |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-FUN-002`, `REQ-VDC-FUN-004`. **Status**: Approved *(pending SOTIF trigger validation)*.
