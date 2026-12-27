# SWC-IF-GEST-CLS

**Parent ECU:** `ECU-IF-GEST`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

### 5.2 `SWC-IF-GEST-CLS` — Bounded 3D Gesture Classification

**Block architecture (Diagram D4).** Traces `REQ-IF-GEST-F02`, `REQ-IF-GEST-S01`, `REQ-IF-GEST-V03`. `R_FeatureExtract` derives 3D hand landmarks from depth frames; `R_GestureInfer` runs a signed, variant-approved model with closed-set vocabulary; `R_ConfidenceCal` outputs calibrated confidence and an explicit `unknown` class so out-of-distribution inputs never produce an intent.

```mermaid
flowchart LR
  FRM["SWC-IF-GEST-CAP frame metadata"] --> FE["R_FeatureExtract 3D landmarks"]
  MOD["Signed variant model via UCM"] --> INF["R_GestureInfer NPU closed set"]
  FE --> INF
  INF --> CC["R_ConfidenceCal threshold and unknown class"]
  CC --> GATE["SWC-IF-GEST-GATE"]
  CC --> DEM["ECU-SY-DEM B22A1"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-GEST-02`, `REQ-IF-GEST-S01`, ISO 21448:2022 [R15].

```mermaid
flowchart TD
  INFER["Inference result and confidence"] --> TH{"Confidence above 85 percent assumption"}
  TH -- "No" --> UNK["Fail-safe unknown class and inhibit intent"]
  TH -- "Yes" --> VOC{"Gesture in variant-approved vocabulary"}
  VOC -- "No" --> UNK
  VOC -- "Yes" --> STA["Temporal stability across 3 frames assumption"]
  STA -- "No" --> UNK
  STA -- "Yes" --> PUB["Publish gesture_id with confidence"]
  UNK --> GATE["Request GEST_INHIBITED and log SOTIF counter"]
```

**Sequence diagram (Diagram D6).** Confident gesture versus out-of-distribution inhibition (traces `REQ-IF-GEST-F02`, `REQ-IF-GEST-S01`).

```mermaid
sequenceDiagram
  participant CAP as "SWC-IF-GEST-CAP"
  participant CLS as "SWC-IF-GEST-CLS"
  participant GATE as "SWC-IF-GEST-GATE"
  participant ICU as "ECU-IF-ICU"
  CAP->>CLS: Depth frame and quality metadata
  CLS->>CLS: R_FeatureExtract and R_GestureInfer
  CLS-->>GATE: gesture_id volume_up confidence 92 percent illustrative
  GATE->>ICU: Authorised intent after occupancy and dialogue gate
  CAP->>CLS: Occluded depth frame with low quality
  CLS->>CLS: R_ConfidenceCal assigns unknown class
  CLS->>GATE: Fail-safe inhibition and SOTIF counter
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_FrameMeta` | In | Depth frame + quality | Struct | 30 Hz | Internal CRC |
| `CH_ModelBundle` | In | Signed variant gesture model | Blob + hash | Event | UCM authenticity + signature [R3] |
| `CH_GestureRaw` | Out | `gesture_id`, `confidence`, `unknown_flag` | Enum, percent, bool | Event | CRC + counter |

**Scheduling and calibration.** 30 Hz event *(illustrative)*, ≤ 12 ms WCET *(illustrative)* on NPU budget; inference deadline 150 ms end-to-end *(illustrative)*. Calibration: confidence floor 85 % *(illustrative SOTIF assumption)*, temporal stability 3 frames *(assumption)*, cooldown 500 ms *(assumption)*, closed-set vocabulary per variant [R11].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Model confidence collapse / distribution shift | `R_ConfidenceCal` unknown class | Fail-safe inhibition; SOTIF scenario log | `B22A1`, `U2101` | `0x19` snapshot; `0x31` model-integrity routine |
| NPU overload or deadline miss | Supervisor watchdog | Drop inference frame; retain capture health | `U3000`, `B1342` | `0x22` DID `F195`; no `0x85` suppression of inhibition faults |
| Unsigned or incompatible model | UCM signature/hash check | Reject bundle; roll back to verified model | `U2101` + security event | `0x29` auth required for activation |
