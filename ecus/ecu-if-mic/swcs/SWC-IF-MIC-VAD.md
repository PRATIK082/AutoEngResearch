# SWC-IF-MIC-VAD

**Parent ECU:** `ECU-IF-MIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md).

### 5.2 `SWC-IF-MIC-VAD` — Voice Activity & Consumer Gating

**Responsibility:** Compute `vad_flag`, wake-word pre-gate and signal quality, and publish `mic_pcm` only to allowlisted consumers with a live recording indication. AUTOSAR **Classic (CP)** QM on `ZCU-FL`. Traces `FR-MIC-002`, `SEC-MIC-002`, `IF-MIC-002`, `PERF-MIC-003`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  PCM["Beamformed zone PCM"] --> VAD["VAD and SNR estimator"]
  GATE["Wake-word pre-gate"] --> VAD
  ALLOW["Consumer allowlist from ECU-SY-SEC"] --> PUB["Authorised PCM publisher"]
  REC["Recording indication state"] --> PUB
  VAD --> PUB
  PUB --> AUD["ECU-IF-AUD"]
  AUD --> VR["ECU-IF-VR and cloud ASR gate"]
  PUB --> ANC["ECU-IF-ANC reference"]
  PUB -- "Unauthorised consumer" --> FS["Fail-safe: drop stream and emit IdsM event"]
  FS --> SOC["ECU-SY-SOC"]
```

#### 5.2.2 Decision flowchart — VAD publication and fail-safe branch (Diagram 7 — `flowchart`)

Traces `SEC-MIC-002`, `FR-MIC-002`, `SAF-MIC-002`.

```mermaid
flowchart TD
  START["PCM frame ready"] --> MUTE["Hardware mute open and E2E valid"]
  MUTE -- "No" --> FS["Fail-safe: suppress PCM and log mute state"]
  MUTE -- "Yes" --> CONS["Consumer in allowlist"]
  CONS -- "No" --> DENY["Fail-safe: drop frame and emit IdsM event"]
  CONS -- "Yes" --> REC["Recording indication asserted"]
  REC -- "No" --> SUP["Fail-safe: hold PCM until indication confirmed"]
  REC -- "Yes" --> VAD["Compute vad_flag and publish"]
  VAD --> CLOUD{"Cloud ASR export requested"}
  CLOUD -- "Yes and authorised" --> OK["Forward via Automotive API Gateway"]
  CLOUD -- "Yes and unauthorised" --> DENY
  CLOUD -- "No" --> LOCAL["Local consumers only"]
  FS --> END["End"]
  DENY --> END
  SUP --> END
  OK --> END
  LOCAL --> END
```

#### 5.2.3 Interaction sequence — wake-word intent and privacy gate (Diagram 8 — `sequenceDiagram`)

Traces `UC-MIC-002`, `SEC-MIC-002`, `IF-MIC-003`.

```mermaid
sequenceDiagram
  participant BEAM as "SWC-IF-MIC-BEAM"
  participant VAD as "SWC-IF-MIC-VAD"
  participant SEC as "ECU-SY-SEC and Automotive API Gateway"
  participant IC as "ECU-IF-IC recording indication"
  participant AUD as "ECU-IF-AUD"
  participant VR as "ECU-IF-VR"
  BEAM->>VAD: "Beamformed driver-zone PCM"
  VAD->>IC: "Assert user-visible recording indication"
  IC-->>VAD: "Indication active"
  VAD->>SEC: "Check consumer allowlist and cloud-export policy"
  SEC-->>VAD: "Local voice consumer authorised"
  VAD->>AUD: "Publish mic_pcm and vad_flag"
  AUD->>VR: "Forward to local ASR wake-word gate"
  VAD->>SEC: "gPTP-stamped privacy state event"
```

#### 5.2.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-MIC-VAD`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | Beamformed `mic_pcm`, wake-word pre-gate, consumer allowlist, recording-indication status | [R4][R8] |
| Outputs | `vad_flag`, gated `mic_pcm`, IdsM privacy/security events | D5 §6 signal set |
| Scheduling | 10 ms VAD frame *(illustrative)*; event-triggered mute/allowlist update | *(illustrative)* |
| Calibration | VAD SNR threshold *(assumption)*, wake-word pre-gate window *(illustrative)*, cloud-export consent policy | *(illustrative / assumption)* |
| Failure modes / DTC | Unauthorised consumer `U3000` *(illustrative)*; lost `mic_mute_state` `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `vad_flag` / `mic_mute_state` DID; `0x29` required for allowlist or cloud-export policy writes | [R5] |
