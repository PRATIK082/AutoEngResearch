# SWC-IF-VR-ASR

**Parent ECU:** `ECU-IF-VR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

### 5.2 `SWC-IF-VR-ASR` — Local NPU ASR and Authenticated Cloud Fallback

**Block architecture (Diagram D4).** Traces `REQ-IF-VR-F02`, `REQ-IF-VR-F03`, `REQ-IF-VR-SEC01`, `REQ-IF-VR-V03`. `R_LocalAsr` runs the signed variant model on the NPU; `R_ConfidenceCal` emits confidence and explicit `unknown`; `R_CloudFallback` requests cloud ASR only through `HPC-CENTRAL` with mutual TLS 1.3 and certificate pinning, never exposing raw cabin audio to unauthorized endpoints [R13].

```mermaid
flowchart LR
  WAKE["SWC-IF-VR-WAKE audio window"] --> LA["R_LocalAsr signed NPU model"]
  UCM["ECU-SY-UCM model bundle"] --> LA
  LA --> CC["R_ConfidenceCal closed set and unknown"]
  CC --> CF["R_CloudFallback via HPC-CENTRAL mTLS 1.3"]
  CC --> DISP["SWC-IF-VR-DISPATCH"]
  CF --> DISP
  CF --> DEM["ECU-SY-DEM U2103 and IdsM"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-VR-03`, `REQ-IF-VR-S01`, ISO 21448:2022 [R15].

```mermaid
flowchart TD
  LOCAL["Local ASR hypothesis and confidence"] --> TH{"Confidence above 85 percent assumption"}
  TH -- "No" --> CLOUD{"Cloud enabled by variant and mTLS 1.3 ok"}
  CLOUD -- "No" --> UNK["Fail-safe unknown and inhibit intent"]
  CLOUD -- "Yes" --> SEND["Route through HPC-CENTRAL with certificate pinning"]
  TH -- "Yes" --> VOC{"Intent in variant-approved vocabulary"}
  VOC -- "No" --> UNK
  VOC -- "Yes" --> PUB["Publish local voice_intent with confidence"]
  SEND --> RESP{"Validated cloud result within 2 s illustrative"}
  RESP -- "Yes" --> PUB
  RESP -- "No" --> UNK
  UNK --> DISP["Request GEST-like safe inhibition and SOTIF counter"]
```

**Sequence diagram (Diagram D6).** Local ASR success and authenticated cloud fallback (traces `UC-IF-VR-03`, `REQ-IF-VR-F03`).

```mermaid
sequenceDiagram
  participant WAKE as "SWC-IF-VR-WAKE"
  participant ASR as "SWC-IF-VR-ASR"
  participant HUB as "HPC-CENTRAL"
  participant DISP as "SWC-IF-VR-DISPATCH"
  participant SOC as "ECU-SY-SOC"
  WAKE->>ASR: Wake event and audio window
  ASR->>ASR: R_LocalAsr confidence 72 percent illustrative
  ASR->>HUB: Cloud fallback request over mTLS 1.3 with pinning
  HUB-->>ASR: Validated transcript and intent within 2 s illustrative
  ASR->>DISP: voice_intent asr_mode cloud
  HUB--xASR: Invalid certificate on subsequent attempt
  ASR->>DISP: Fail-safe unknown and inhibit intent
  ASR->>SOC: gPTP-stamped certificate-rejection security event
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_WakeEvt` | In | Wake event + audio window | Struct | Event | Internal deadline |
| `CH_ModelBundle` | In | Signed variant ASR model | Blob + hash | Event | UCM authenticity + signature [R3] |
| `CH_CloudSession` | In / Out | Cloud ASR PDU via `HPC-CENTRAL` | mTLS 1.3 | Event | Mutual TLS 1.3 + cert pinning [R13] |
| `CH_AsrHyp` | Out | `voice_intent`, `confidence`, `asr_mode` | Struct | Event | CRC + monotonic counter |

**Scheduling and calibration.** Event/streaming *(illustrative)*, ≤ 120 ms local ASR WCET *(illustrative)*; end-to-end wake + local intent ≤ 800 ms *(illustrative)*; cloud fallback ≤ 2 s *(illustrative)*. Calibration: confidence floor 85 % *(illustrative SOTIF assumption)*, vocabulary allowlist per variant, cloud pinning store managed with `ECU-SY-PKI` *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Cloud unreachable or certificate reject | mTLS handshake / pin check | Fall back to local or fail-safe unknown | `U2103`, `U0100` | `0x19` snapshot; security-event report |
| Misrecognition / audio injection | Confidence floor and SOTIF scenario gate | Inhibit intent and log SOTIF counter | `B22A1`, `U2101` | `0x31` model-integrity routine under `0x29` auth |
| NPU overload or unsigned model | Watchdog and UCM check | Drop inference; roll back model | `U3000`, `U2101` | `0x22` DID `F195`; `0x85` denied for inhibition faults |
