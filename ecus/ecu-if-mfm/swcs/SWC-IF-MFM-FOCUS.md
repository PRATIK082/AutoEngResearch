# SWC-IF-MFM-FOCUS

**Parent ECU:** `ECU-IF-MFM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mfm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md).

### 5.1 `SWC-IF-MFM-FOCUS` — Audio Focus & Ducking Arbiter

**Responsibility:** Evaluate safety and QM focus requests against the static ISO 15005 priority table, issue `audio_focus_token` and `duck_req` atomically, and report focus theft or starvation as IdsM events. AUTOSAR **Adaptive (AP)** QM on `HPC-COCKPIT`. Traces `FR-MFM-002`, `SAF-MFM-001`, `PERF-MFM-002`, `SEC-MFM-001`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  SAF["E2E tell-tale_req ar_overlay mrm_state and eCall audio"] --> E2E["CRC counter deadline gate"]
  QM["ECU-IF-ICU RSE VR and NAV requests"] --> TBL["Static ISO 15005 priority table"]
  E2E --> TBL
  POL["Focus policy from ECU-SY-SEC"] --> TBL
  TBL --> ARB["Atomic focus token arbiter"]
  ARB --> TOKEN["audio_focus_token"]
  ARB --> DUCK["duck_req to ECU-IF-AUD"]
  ARB --> AUDIT["Focus trace and IdsM reporter"]
  AUDIT --> SEC["ECU-SY-SOC and ECU-SY-DEM"]
  E2E -- "Invalid safety frame" --> FS["Fail-safe: mute QM media and keep safety chime path"]
  FS --> DUCK
```

#### 5.1.2 Decision flowchart — focus arbitration and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SAF-MFM-001`, `SEC-MFM-001`, `IF-MFM-004`.

```mermaid
flowchart TD
  START["Focus request received"] --> SAF["Safety or eCall announcement"]
  SAF -- "Yes" --> E2E["Safety request E2E valid"]
  E2E -- "No" --> FSMUTE["Fail-safe: mute QM media and hold last valid chime"]
  E2E -- "Yes" --> DUCK["Issue duck_req and revoke QM token"]
  SAF -- "No" --> AUTH["Request authorised via VSS VISS"]
  AUTH -- "No" --> DENY["Fail-safe: deny and emit IdsM event"]
  AUTH -- "Yes" --> PRIO["Higher priority than current holder"]
  PRIO -- "No" --> HOLD["Hold current focus"]
  PRIO -- "Yes" --> GRANT["Atomic token transfer with bounded lease"]
  DUCK --> END["End"]
  FSMUTE --> END
  DENY --> END
  HOLD --> END
  GRANT --> END
```

#### 5.1.3 Interaction sequence — ADAS take-over ducking (Diagram 5 — `sequenceDiagram`)

Traces `UC-MFM-002`, `IF-MFM-001`, `IF-MFM-004`.

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant CDC as "ECU-IF-CDC"
  participant FOCUS as "SWC-IF-MFM-FOCUS"
  participant SESS as "SWC-IF-MFM-SESSION"
  participant AUD as "ECU-IF-AUD"
  participant DISP as "ECU-IF-DISP"
  ADAS->>CDC: "take_over_req with E2E"
  CDC->>FOCUS: "Safety announcement request"
  FOCUS->>FOCUS: "Verify E2E and ISO 15005 priority"
  FOCUS->>SESS: "Revoke QM audio_focus_token"
  SESS-->>FOCUS: "Token revoked"
  FOCUS->>AUD: "Issue duck_req and chime request"
  FOCUS->>DISP: "Confirm visual warning coordination"
  AUD-->>FOCUS: "Safety chime active over A2B"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-MFM-FOCUS`, QM, `HPC-COCKPIT` | D5 §6 + *(assumption)* |
| Inputs | E2E `tell-tale_req` / `ar_overlay` / `mrm_state` / eCall audio flag, QM focus requests, `audio_focus_token` state, VSS/VISS auth result | [R1][R2] |
| Outputs | `audio_focus_token`, `duck_req`, Dem/IdsM events | D5 §6 signal set |
| Scheduling | Event-driven arbitration with 50 ms *(illustrative)* ducking budget; 10 ms E2E supervision *(illustrative)* | *(illustrative)* |
| Calibration | Static ISO 15005 priority table [R1], token lease timeout *(illustrative 30 s)*, IdsM starvation threshold | [R1] + *(illustrative)* |
| Failure modes / DTC | Lost `tell-tale_req` / `power_mode` `U0100` *(illustrative)*; focus starvation or token conflict `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `audio_focus_token` / `duck_req` DID; `0x2E` priority-table write requires `0x29` Authentication; `0x85` never masks safety-audio DFCs | [R8] |
