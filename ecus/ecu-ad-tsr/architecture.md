# ECU-AD-TSR Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-tsr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-tsr.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `TSR-SignDet` | Front-camera sign ROI detection and geometric plausibility gating | ASIL-B | `HPC-ADAS` vision partition | 33.3 ms / 30 fps *(illustrative)* | `FramePool`, capture stamp, intrinsics | `SignCandidateList`, `DetHealth` |
| `TSR-Classify` | Bounded sign classification, confidence calibration, catalogue filtering | ASIL-B | `HPC-ADAS` NPU/DSP partition | 33.3 ms + on candidate *(illustrative)* | `SignCandidateList`, signed model hash, region catalogue | `ClassifiedSign`, `ClassConfidence`, `U1A72` |
| `TSR-ConfFilter` | M-of-N debounce, track persistence, speed-jump veto, conservative minimum limit | ASIL-D *(illustrative safety wrapper)* | `HPC-ADAS` ASIL-B/D partition | 20 ms *(illustrative)* | `ClassifiedSign`, `MapAttributes`, health | `ValidatedLimit`, `TSR_LOW_CONFIDENCE`, DTC |
| `TSR-MapCompare` | Map/sign reconciliation, `SpeedLimit` DDS and HMI publication, timeout owner | ASIL-B | `HPC-ADAS` ASIL-B partition | 20 ms periodic + event *(illustrative)* | `ValidatedLimit`, `MapAttributes` | `SpeedLimit` DDS, `SignInfo` SOME/IP, `TSRHealth` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-TSR-FUN-001..004`, `REQ-TSR-SAF-002`, `REQ-TSR-SAF-003`):

```mermaid
flowchart TD
  A["Front camera frame and capture stamp"] --> B{"Camera health and model hash valid?"}
  B -->|"no"| Z["Withdraw TSR limit and set U1A70 or U1A72"]
  B -->|"yes"| C["TSR-SignDet ROI and geometry gate"]
  C --> D["TSR-Classify with confidence and catalogue filter"]
  D --> E{"Confidence and physical plausibility OK?"}
  E -->|"no"| Y["Reject candidate and mark low confidence"]
  E -->|"yes"| F{"M of N temporal debounce passed?"}
  F -->|"no"| Y
  F -->|"yes"| G{"Sign and map speed attributes agree?"}
  G -->|"no"| H["Select conservative minimum limit"]
  G -->|"yes"| I["Publish reconciled SpeedLimit"]
  H --> J["Publish conservative SpeedLimit and conflict flag"]
  Y --> J
  Z --> J
```

Diagram D6 — Recognition and glare/map-conflict sequence (traces `REQ-TSR-PRF-001`, `REQ-TSR-IF-003`, `STP-TSR-007`):

```mermaid
sequenceDiagram
  participant CAM as "ECU-AD-CAM-F"
  participant ZCU as "ZCU-FL"
  participant DET as "TSR-SignDet"
  participant CLS as "TSR-Classify"
  participant CF as "TSR-ConfFilter"
  participant MC as "TSR-MapCompare"
  participant ACC as "ECU-AD-ACC"
  participant DC as "ECU-AD-DC"
  CAM->>ZCU: "Frame with capture stamp"
  ZCU->>DET: "FramePool and gPTP time"
  DET->>CLS: "SignCandidateList"
  CLS->>CF: "ClassifiedSign and confidence"
  CF->>MC: "ValidatedLimit"
  MC->>ACC: "SpeedLimit DDS with QoS deadline and E2E"
  Note over CAM,DC: "Fault injection: sun glare and stale map speed attribute"
  CAM-->>DET: "Low-confidence sign ROI"
  CLS->>CF: "Confidence below threshold"
  MC->>ACC: "Conservative minimum limit and TSR_LOW_CONFIDENCE"
  MC->>DC: "Map conflict flag and U1A75"
```

Diagram D7 — `ECU-AD-TSR` operating state machine (traces `REQ-TSR-SAF-002`, `REQ-TSR-DIA-001`, `UC-TSR-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "MODEL_CHECK signed model and catalogue hash" as MODEL
  state "SYNC_LOCK gPTP lock and camera bring-up" as SYNC
  state "ACTIVE_CONFIDENT validated sign limit" as CONF
  state "ACTIVE_CONSERVATIVE low confidence or map conflict" as CONS
  state "FAIL_WITHDRAWN no TSR SpeedLimit contribution" as WITHDRAW
  state "SERVICE UDS diagnostics and model update" as SERVICE
  [*] --> BOOT
  BOOT --> WITHDRAW : "signature or self-test failed"
  BOOT --> MODEL : "secure boot pass"
  MODEL --> WITHDRAW : "model hash or manifest invalid"
  MODEL --> SYNC : "signed model accepted"
  SYNC --> WITHDRAW : "100 ms holdover expired assumption"
  SYNC --> CONF : "gPTP lock and camera healthy"
  CONF --> CONS : "low confidence or map conflict"
  CONS --> CONF : "3 healthy frames and conflict resolved assumption"
  CONS --> WITHDRAW : "camera link timeout or E2E debounce trip"
  CONF --> WITHDRAW : "model hash mismatch or timestamp jump"
  WITHDRAW --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or model committed"
```

---
