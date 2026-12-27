# SWC-ADS-ODD-SUPERVISOR

**Parent ECU:** `ECU-AD-ADS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ads.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md).

### 6.2 `SWC-ADS-ODD-SUPERVISOR` — ODD, SOTIF & Transition-Demand Supervisor

**Responsibility:** Evaluate ISO 34503:2023 ODD taxonomy elements (road, speed, environment, zone/geofence, network and operational constraints), monitor ISO 21448:2022 SOTIF trigger conditions, consume `ECU-AD-DMS` availability as one input to system-level fallback readiness, enforce the AEBS/ADS interlock, and issue transition demand. SIL-3 / ASIL-D *(illustrative)*.

#### 6.2.1 Block Architecture

Traces `REQ-ADS-FUN-002`, `REQ-ADS-SAF-002`, `REQ-ADS-SAF-005`.

```mermaid
flowchart LR
  CAT["Signed ISO 34503 ODD catalogue"] --> EVAL["ODDElementEvaluator"]
  MAP["ECU-AD-MAP pose and map attributes"] --> EVAL
  TSR["ECU-AD-TSR speed limit"] --> EVAL
  ENV["Weather illumination and sensor disturbance"] --> EVAL
  DIV["SWC-ADS-DIVERSITY-MON verdict"] --> EVAL
  DMS["ECU-AD-DMS availability score"] --> READY["SystemFallbackReadiness"]
  EVAL --> TD["TransitionDemandArbiter"]
  READY --> TD
  TD -->|"ODDStatus and TransitionDemand"| MRM["SWC-ADS-MRM-EDR"]
  TD -->|"AdsActiveInterlock"| CA["ECU-AD-CA and ECU-AD-DC"]
  TD --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-ADS-SAF-002`, `REQ-ADS-SAF-005`, `SWE3-ADS-001`.

```mermaid
flowchart TD
  IN["Periodic ODD evaluation 10 ms assumption"] --> CAT{"Signed ODD catalogue and map tile valid"}
  CAT -- "No" --> EXIT["ODD invalid initiate transition demand"]
  CAT -- "Yes" --> ELEM{"All ISO 34503 ODD elements within bounds"}
  ELEM -- "No" --> EXIT
  ELEM -- "Yes" --> SOTIF{"SOTIF trigger conditions absent"}
  SOTIF -- "No" --> EXIT
  SOTIF -- "Yes" --> READY{"System fallback readiness and diversity nominal"}
  READY -- "No" --> EXIT
  READY -- "Yes" --> INTER["Assert AdsActiveInterlock and permit ADS"]
  EXIT --> REL["Release AdsActiveInterlock on ADS deactivation"]
  REL --> TD["Issue TransitionDemand to MRM coordinator"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-ADS-FUN-002`, `REQ-ADS-SAF-005`, `UC-AD-ADS-002`.

```mermaid
sequenceDiagram
  participant CAT as "Signed ODD catalogue"
  participant MAP as "ECU-AD-MAP"
  participant DMS as "ECU-AD-DMS"
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant CA as "ECU-AD-CA AEBS interlock"
  participant MRM as "SWC-ADS-MRM-EDR"
  CAT->>ODD: "Approved ISO 34503 ODD elements and version hash"
  MAP->>ODD: "Pose road class speed and geofence status"
  DMS->>ODD: "Driver availability score as one input"
  ODD->>CA: "AdsActiveInterlock assert AEBS deactivated"
  MAP-->>ODD: "Approaching motorway exit ODD boundary"
  ODD->>MRM: "Planned ODD exit transition demand"
  ODD->>CA: "AdsActiveInterlock release AEBS reactivated on ADS deactivation"
  DMS-->>ODD: "Driver resumed manual control"
  ODD->>MRM: "Cancel transition demand and exit ADS"
```

#### 6.2.4 ODD Validity State Machine

Traces `REQ-ADS-FUN-002`, `REQ-ADS-SAF-002`, `UC-AD-ADS-001`.

```mermaid
stateDiagram-v2
  state "CATALOGUE_VERIFY signed ODD hash valid" as CATALOGUE_VERIFY
  state "ODD_VALID all elements within bounds" as ODD_VALID
  state "ODD_APPROACH boundary approaching" as ODD_APPROACH
  state "SOTIF_TRIGGER functional insufficiency detected" as SOTIF_TRIGGER
  state "TRANSITION_DEMAND active" as TRANSITION_DEMAND
  state "ODD_INVALID ADS deactivated" as ODD_INVALID
  [*] --> CATALOGUE_VERIFY
  CATALOGUE_VERIFY --> ODD_INVALID : "hash or map tile invalid"
  CATALOGUE_VERIFY --> ODD_VALID : "catalogue approved and environment nominal"
  ODD_VALID --> ODD_APPROACH : "boundary within calibration horizon"
  ODD_APPROACH --> ODD_VALID : "route returns inside ODD"
  ODD_APPROACH --> TRANSITION_DEMAND : "boundary crossed"
  ODD_VALID --> SOTIF_TRIGGER : "glare occlusion weather or map staleness"
  SOTIF_TRIGGER --> TRANSITION_DEMAND : "trigger persists beyond debounce"
  ODD_VALID --> TRANSITION_DEMAND : "fallback readiness lost"
  TRANSITION_DEMAND --> ODD_INVALID : "driver resumed or MRM completed"
  ODD_INVALID --> CATALOGUE_VERIFY : "new run cycle and authenticated service"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Signed ODD catalogue, `ECU-AD-MAP` pose/tile status, `ECU-AD-TSR`, disturbance flags, diversity verdict, `ECU-AD-DMS` availability and system fallback readiness |
| Outputs | `ODDStatus`, `TransitionDemand`, `AdsActiveInterlock`, `NV`/`DMS` health aggregation, Dem events |
| Units / byte order | Speed m/s or km/h with explicit unit tag, geofence polygon in WGS84 degrees, SI units; big-endian SOME/IP |
| Scheduling | 10 ms *(assumption)* cyclic evaluation, WCET *(assumption: <=3 ms)*, ASIL-D partition isolated from QM map tile decoding |
| Calibration | ODD element bounds and SOTIF trigger thresholds per market type approval; DMS is one input only — fallback readiness proven at system level (G12) |
| Failure modes | Stale map tile, GNSS spoofing, misclassified road class, unapproved ODD catalogue, DMS misclassification, interlock latch |
| DTC / UDS *(illustrative)* | `U1A30` ODD catalogue hash, `U1A31` ODD boundary exit, `U1A32` SOTIF trigger sustained, `U1A33` interlock fault; DID `0xF1D1` ODD status via `0x22`; routine `0x31` ODD catalogue verify |

---
