# SWC-ODD-SOTIF-TRIGMON

**Parent ECU:** `ECU-AD-ODD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-odd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md).

### 6.2 `SWC-ODD-SOTIF-TRIGMON` — ISO 21448 SOTIF Trigger-Condition & Insufficiency Monitor

**Responsibility:** Detect and classify triggering conditions and functional insufficiencies that produce hazardous behaviour **without an E/E fault**: glare, low reflectivity, occlusion, adverse weather, unusual road users/objects, sensor blind zones, cross-modality disagreement and map/localisation sufficiency loss. Aggregate ISO 23150-20 sensor health and capture-time plausibility, apply signed per-trigger debounce, and publish `SOTIFTriggerMask` plus a sufficiency margin to `SWC-ODD-TAXONOMY-EVAL`. SIL-3 / SOTIF *(illustrative)* — this is a **SOTIF control**, not an ASIL substitution.

#### 6.2.1 Block Architecture

Traces `REQ-ODD-FUN-002`, `REQ-ODD-SAF-002`, `SWE2-ODD-001`.

```mermaid
flowchart LR
  SEN["ISO 23150-20 sensor health and disturbance flags"] --> CLF["Trigger condition classifier"]
  CAM["ECU-AD-CAM-F glare and illumination"] --> CLF
  LID["ECU-AD-LID weather and return quality"] --> CLF
  MAP["ECU-AD-MAP tile age and pose covariance"] --> CLF
  SF["ECU-AD-SF cross modality plausibility"] --> CLF
  PAR["Signed trigger thresholds and debounce"] --> DB["Debounce and margin estimator"]
  CLF --> DB
  DB -->|"Trigger mask"| EVAL["SWC-ODD-TAXONOMY-EVAL"]
  DB -->|"Sustained trigger"| ARB["SWC-ODD-ARBITR-MRM"]
  DB --> LOG["Trigger history DID and EDR reason"]
```

#### 6.2.2 Decision Flowchart (with explicit fail-safe branch)

Traces `REQ-ODD-SAF-002`, `REQ-ODD-PRF-003`, `SWE3-ODD-001`.

```mermaid
flowchart TD
  IN["Periodic SOTIF evaluation 20 ms assumption"] --> FRESH{"Sensor health E2E and timestamps fresh"}
  FRESH -- "No" --> ESC["Fail safe: set sufficiency invalid and demand ODD exit"]
  FRESH -- "Yes" --> COND{"Trigger condition indicator present"}
  COND -- "No" --> OK["Publish SOTIFTriggerMask clear and margin nominal"]
  COND -- "Yes" --> DEB{"Debounce count within calibrated bound"}
  DEB -- "No" --> OK
  DEB -- "Yes" --> SEV{"Severity requires immediate ODD exit"}
  SEV -- "Yes" --> NOW["Publish sustained trigger and immediate ODD exit"]
  SEV -- "No" --> REST["Publish ODD restriction and transition demand"]
  ESC --> ARB["Escalate to SWC-ODD-ARBITR-MRM"]
  NOW --> ARB
  REST --> ARB
```

#### 6.2.3 Sequence Diagram

Traces `REQ-ODD-FUN-002`, `REQ-ODD-DIA-002`, `UC-ODD-002`.

```mermaid
sequenceDiagram
  participant SEN as "ISO 23150-20 sensor health"
  participant MAP as "ECU-AD-MAP"
  participant SF as "ECU-AD-SF plausibility"
  participant MON as "SWC-ODD-SOTIF-TRIGMON"
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  SEN->>MON: "Camera glare and lidar return quality flags"
  MAP->>MON: "Tile age and pose covariance"
  SF->>MON: "Cross modality object set plausibility"
  MON->>MON: "Classify trigger and increment debounce"
  MON->>EVAL: "SOTIFTriggerMask clear transient disturbance"
  Note over SEN,ARB: "Adverse weather plus stale tile sustained beyond debounce"
  SEN-->>MON: "Sustained occlusion and low reflectivity flags"
  MAP-->>MON: "Tile age above calibrated bound"
  MON->>EVAL: "SOTIFTriggerMask set map staleness and occlusion"
  MON->>ARB: "Immediate ODD exit trigger and U1A43 DTC"
```

#### 6.2.4 Sufficiency State Machine

Traces `REQ-ODD-FUN-002`, `REQ-ODD-SAF-002`, `UC-ODD-002`.

```mermaid
stateDiagram-v2
  state "MONITOR nominal sufficiency margin" as MONITOR
  state "TRANSIENT single trigger below debounce" as TRANSIENT
  state "RESTRICTED reduced ODD margin" as RESTRICTED
  state "TRIGGERED sustained trigger ODD exit" as TRIGGERED
  state "INSUFFICIENT health or freshness invalid" as INSUFFICIENT
  state "RECOVERED trigger cleared and margin restored" as RECOVERED
  [*] --> MONITOR
  MONITOR --> TRANSIENT : "trigger indicator present"
  TRANSIENT --> MONITOR : "cleared before debounce limit"
  TRANSIENT --> RESTRICTED : "debounce reached reduced margin"
  RESTRICTED --> MONITOR : "disturbance cleared"
  RESTRICTED --> TRIGGERED : "severity increased or second modality affected"
  MONITOR --> INSUFFICIENT : "sensor health E2E or timestamp invalid"
  INSUFFICIENT --> TRIGGERED : "fail safe ODD exit escalation"
  TRIGGERED --> RECOVERED : "new run cycle and scenario evidence"
  RECOVERED --> MONITOR : "self test pass"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | ISO 23150-1/-2/-20 logical sensor and health services, `ara::adi::sensoritf` flags, weather/illumination estimates, `ECU-AD-MAP` tile age and pose covariance, `ECU-AD-SF` plausibility |
| Outputs | `SOTIFTriggerMask`, `SufficiencyMargin`, trigger history for DID and EDR/DSSAD companion, Dem events |
| Units / byte order | Tile age ms, illuminance lux *(assumption)*, pose covariance m^2, debounce count uint8; big-endian SOME/IP |
| Scheduling | *(assumption)* 20 ms cyclic evaluation, WCET *(assumption: <=5 ms)*, ASIL-D/SOTIF partition isolated from QM inference |
| Calibration | Per-trigger thresholds and debounce counts derived from ISO 34505:2025 scenario generation and ISO 21448:2022 known-unknown analysis; signed and versioned with the ODD catalogue |
| Failure modes | False positive trigger from benign glare, missed occlusion, cross-modality common-cause blind spot, stale `sensoritf` flag, unsigned threshold tampering |
| DTC / UDS *(illustrative)* | `U1A43` sustained SOTIF trigger, `U1A44` sensor health or freshness invalid, `U1A45` sufficiency margin below bound; DID `0xF1E1` trigger history via `0x22`; routine `0x31` trigger catalogue verify |

---
