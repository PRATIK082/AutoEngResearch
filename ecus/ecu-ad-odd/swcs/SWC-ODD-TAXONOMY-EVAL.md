# SWC-ODD-TAXONOMY-EVAL

**Parent ECU:** `ECU-AD-ODD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-odd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md).

### 6.1 `SWC-ODD-TAXONOMY-EVAL` — ISO 34503 ODD Taxonomy & Boundary Evaluator

**Responsibility:** Load the signed ODD taxonomy instance, evaluate scenery (road class, lane topology, junction, construction), environmental conditions (weather, illumination, surface), dynamic elements (traffic, vulnerable road users, speed differential) and operational constraints (speed, geofence, time-of-day, network/localisation integrity) against the current pose, map attributes and `SOTIFTriggerMask`; publish `ODDStatus` with the exact violated element vector. SIL-3 / ASIL-D *(illustrative)*; map and localisation providers remain G5 SEooC.

#### 6.1.1 Block Architecture

Traces `REQ-ODD-FUN-001`, `REQ-ODD-CFG-001`, `SWE2-ODD-001`.

```mermaid
flowchart LR
  CAT["Signed ISO 34503 ODD catalogue"] --> VER["Catalogue hash and market verifier"]
  VER --> ELEM["Hierarchical ODD element evaluator"]
  MAP["ECU-AD-MAP pose road and tile age"] --> ELEM
  TSR["ECU-AD-TSR speed limit"] --> ELEM
  TRIG["SWC-ODD-SOTIF-TRIGMON mask"] --> ELEM
  COMP["ECU-AD-CTRL localisation integrity"] --> ELEM
  ELEM --> MASK["ViolatedElementVector and ODDStatus"]
  ELEM -->|"Any element out of bounds"| ARB["SWC-ODD-ARBITR-MRM transition demand"]
  MASK --> ARB
```

#### 6.1.2 Decision Flowchart (with explicit fail-safe branch)

Traces `REQ-ODD-FUN-001`, `REQ-ODD-SAF-001`, `SWE3-ODD-001`.

```mermaid
flowchart TD
  IN["Periodic ODD evaluation 10 ms assumption"] --> SIG{"Signed catalogue hash and market valid"}
  SIG -- "No" --> FAIL["Fail safe: inhibit ADS and request transition demand"]
  SIG -- "Yes" --> FRESH{"Pose map tile and sensor age within budget"}
  FRESH -- "No" --> FAIL
  FRESH -- "Yes" --> ELEM{"All ISO 34503 elements within bounds"}
  ELEM -- "No" --> EXIT["Publish ViolatedElementVector and ODDInvalid"]
  ELEM -- "Yes" --> TRIG{"SOTIFTriggerMask clear"}
  TRIG -- "No" --> EXIT
  TRIG -- "Yes" --> OK["Publish ODDStatus valid and boundary horizon"]
  FAIL --> ARB["Escalate to SWC-ODD-ARBITR-MRM"]
  EXIT --> ARB
```

#### 6.1.3 Sequence Diagram

Traces `REQ-ODD-FUN-001`, `REQ-ODD-DIA-001`, `ITP-ODD-001`.

```mermaid
sequenceDiagram
  participant HSM as "HSM secure boot"
  participant CAT as "Signed ODD catalogue"
  participant MAP as "ECU-AD-MAP"
  participant TRIG as "SWC-ODD-SOTIF-TRIGMON"
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  HSM->>EVAL: "Verified catalogue hash and market manifest"
  CAT->>EVAL: "ISO 34503 taxonomy attributes and bounds"
  MAP->>EVAL: "Pose road class geofence and tile age"
  TRIG->>EVAL: "SOTIFTriggerMask and sufficiency status"
  EVAL->>ARB: "ODDStatus valid with boundary horizon"
  MAP-->>EVAL: "Motorway exit ramp road class change"
  EVAL->>ARB: "ODDStatus invalid ViolatedElementVector road class"
  EVAL->>EVAL: "Report U1A41 boundary exit DTC"
```

#### 6.1.4 Boundary Validity State Machine

Traces `REQ-ODD-FUN-001`, `REQ-ODD-CFG-001`, `UC-ODD-001`.

```mermaid
stateDiagram-v2
  state "CAT_VERIFY signed catalogue hash valid" as CAT_VERIFY
  state "ODD_VALID all elements inside bounds" as ODD_VALID
  state "ODD_APPROACH boundary within horizon" as ODD_APPROACH
  state "ODD_RESTRICTED reduced ODD permitted" as ODD_RESTRICTED
  state "ODD_INVALID ADS not permitted" as ODD_INVALID
  [*] --> CAT_VERIFY
  CAT_VERIFY --> ODD_INVALID : "hash market or pose invalid"
  CAT_VERIFY --> ODD_VALID : "catalogue approved and elements nominal"
  ODD_VALID --> ODD_APPROACH : "boundary within calibration horizon"
  ODD_APPROACH --> ODD_VALID : "route returns inside ODD"
  ODD_APPROACH --> ODD_INVALID : "boundary crossed"
  ODD_VALID --> ODD_RESTRICTED : "environmental margin reduced"
  ODD_RESTRICTED --> ODD_VALID : "margin recovered"
  ODD_RESTRICTED --> ODD_INVALID : "margin lost or SOTIF trigger set"
  ODD_INVALID --> CAT_VERIFY : "new run cycle and authenticated service"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Signed ISO 34503 ODD catalogue, `ECU-AD-MAP` pose/road/tile-age, `ECU-AD-TSR`, `SOTIFTriggerMask`, localisation integrity status |
| Outputs | `ODDStatus`, `ViolatedElementVector`, `BoundaryHorizon`, Dem events |
| Units / byte order | Speed m/s or km/h with explicit unit tag, geofence polygon WGS84 degrees, tile age ms, SI units; big-endian SOME/IP |
| Scheduling | *(assumption)* 10 ms cyclic evaluation, WCET *(assumption: <=3 ms)*, ASIL-D resource group isolated from QM map tile decoding |
| Calibration | ODD element bounds and boundary horizon per market type approval; map-staleness and localisation-insufficiency thresholds from ISO 21448:2022 / ISO 34505:2025 scenario evidence |
| Failure modes | Tampered ODD catalogue, stale map tile, GNSS spoofing, misclassified road class, out-of-market geofence, pose/tile timebase skew |
| DTC / UDS *(illustrative)* | `U1A40` ODD catalogue integrity, `U1A41` ODD boundary exit, `U1A42` map/localisation staleness; DID `0xF1E0` ODD status via `0x22`; routine `0x31` ODD catalogue verify |

---
