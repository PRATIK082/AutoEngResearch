# SWC-IF-MFM-SESSION

**Parent ECU:** `ECU-IF-MFM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mfm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md).

### 5.2 `SWC-IF-MFM-SESSION` — Media Session & Guest Broker

**Responsibility:** Register and lease media sessions, enforce single-owner token semantics with bounded leases, and broker guest projection / rear-seat requests through Automotive API Gateway VSS/VISS. AUTOSAR **Adaptive (AP)** QM on `HPC-COCKPIT`. Traces `FR-MFM-001`, `FR-MFM-003`, `SEC-MFM-001`..`004`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  ICU["ECU-IF-ICU apps"] --> REG["Session registration and lease table"]
  RSE["ECU-IF-RSE rear media"] --> REG
  VR["ECU-IF-VR and ECU-IF-WIFI projection"] --> GW["Automotive API Gateway VSS VISS"]
  GW --> AUTH["Scoped guest authorisation"]
  AUTH --> REG
  NAV["ECU-IF-NAV turn prompt"] --> REG
  FOCUS["audio_focus_token from SWC-IF-MFM-FOCUS"] --> ATOM["Atomic owner transfer"]
  REG --> ATOM
  ATOM --> PUB["media_session publisher"]
  ATOM -- "Lease expired or conflict" --> FS["Fail-safe: revoke token and mute QM stream"]
  FS --> DEM["Dem and IdsM reporter"]
```

#### 5.2.2 Decision flowchart — session admission and fail-safe branch (Diagram 7 — `flowchart`)

Traces `SEC-MFM-001`, `SAF-MFM-003`, `FR-MFM-003`.

```mermaid
flowchart TD
  START["Media session request"] --> GUEST["Guest or projection client"]
  GUEST -- "Yes" --> VSS["VSS VISS authorised with scoped token"]
  VSS -- "No" --> FS["Fail-safe: reject request and emit IdsM event"]
  GUEST -- "No" --> LEASE["Within bounded session lease"]
  VSS -- "Yes" --> LEASE
  LEASE -- "No" --> EXPIRE["Fail-safe: expire lease and revoke token"]
  LEASE -- "Yes" --> OWNER["Atomic token transfer from FOCUS"]
  OWNER --> CONFLICT["Conflicting owner detected"]
  CONFLICT -- "Yes" --> EXPIRE
  CONFLICT -- "No" --> ACTIVE["media_session active"]
  FS --> END["End"]
  EXPIRE --> END
  ACTIVE --> END
```

#### 5.2.3 Interaction sequence — guest focus request and denial (Diagram 8 — `sequenceDiagram`)

Traces `UC-MFM-003`, `UC-MFM-005`, `SEC-MFM-001`.

```mermaid
sequenceDiagram
  participant CLT as "Projection or rear-seat client"
  participant GW as "Automotive API Gateway"
  participant SESS as "SWC-IF-MFM-SESSION"
  participant FOCUS as "SWC-IF-MFM-FOCUS"
  participant SOC as "ECU-SY-SOC"
  CLT->>GW: "VSS VISS audio focus request"
  GW->>SESS: "Scoped authorisation context"
  SESS->>FOCUS: "Request token for QM zone"
  FOCUS-->>SESS: "Denied while driver warning active"
  SESS-->>GW: "Focus deferred"
  CLT->>SESS: "Direct spoofed token write"
  SESS-->>CLT: "Rejected with denial"
  SESS->>SOC: "gPTP-stamped focus-theft IdsM event"
```

#### 5.2.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-MFM-SESSION`, QM, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | Media-source registration, VSS/VISS scoped auth, `audio_focus_token`, `power_mode` / `shed_level` | [R2][R7] |
| Outputs | `media_session`, lease/expiry events, IdsM events | D5 §6 signal set |
| Scheduling | Event-driven session transitions; 100 ms lease check *(illustrative)* | *(illustrative)* |
| Calibration | Session lease 30 s *(illustrative)*, max concurrent QM sessions *(illustrative 3)*, VSS permission map | *(illustrative)* + [R2] |
| Failure modes / DTC | Lease expiry or token conflict `U3000` *(illustrative)*; guest policy violation `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `media_session` DID; `0x29` before `0x2E` session-policy writes (`0x27` distinct legacy service [R8]) | [R8] + *(assumption)* |
