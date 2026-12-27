# SWC-SEC-IDS

**Parent ECU:** `ECU-SY-SEC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

### 6.1 `SWC-SEC-IDS` — Network IDS & Anomaly Detection

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Sensor inputs"]
    TAP["Switch mirror tap"]
    SEV["Firewall SEv stream"]
    SOC_M["SecOC verify counters"]
    MKS["MACsec packet number counters"]
    CLK["StbM synchronized clock"]
  end
  subgraph MOD["SWC-SEC-IDS internals"]
    NORM["Feature normalization"]
    SCORE["Bounded anomaly score"]
    HYST["Hysteresis and debounce"]
    CLASS["Severity classifier"]
    REQ["Quarantine request builder"]
  end
  subgraph OUT["Outputs"]
    ALERT["Security event to SWC-SEC-LOG"]
    ACT["Rule activation to SWC-SEC-FW"]
    SAFEREQ["Request only to ECU-SY-SAFE"]
  end
  TAP --> NORM
  SEV --> NORM
  SOC_M --> NORM
  MKS --> NORM
  CLK --> SCORE
  NORM --> SCORE
  SCORE --> HYST
  HYST --> CLASS
  CLASS --> ALERT
  CLASS --> ACT
  CLASS --> REQ
  REQ --> SAFEREQ
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Tap event or calibrated cyclic trigger"] --> SELF["Ruleset CRC and tap liveness OK"]
  SELF -->|"No"| FALL["Use last known good ruleset and report SY_SEC_IDS_SELFFAULT"]
  SELF -->|"Yes"| FEAT["Normalize rate freshness and topology features"]
  FEAT --> THR["Score above calibrated threshold"]
  THR -->|"No"| CLEAR["Decrement debounce and remain in monitoring"]
  THR -->|"Yes"| DEB["Debounce reaches calibrated count"]
  DEB -->|"No"| CLEAR
  DEB -->|"Yes"| SEVCLASS["Classify severity low medium high"]
  SEVCLASS -->|"Low"| LOGONLY["Emit alert to SWC-SEC-LOG"]
  SEVCLASS -->|"Medium"| RATE["Request rate limit activation"]
  SEVCLASS -->|"High"| QUAR["Request VLAN quarantine from ECU-SY-SAFE"]
  RATE --> LOGONLY
  QUAR --> LOGONLY
  FALL --> LOGONLY
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant SW as "Switch mirror"
  participant FW as "SWC-SEC-FW"
  participant IDS as "SWC-SEC-IDS"
  participant HSM as "ECU-SY-HSM"
  participant SAFE as "ECU-SY-SAFE"
  participant LOG as "SWC-SEC-LOG"
  SW->>IDS: "Mirrored Ethernet frames and SecOC reject counters"
  FW->>IDS: "Firewall SEv on deny by default match"
  IDS->>HSM: "Verify signed IDS ruleset manifest"
  HSM-->>IDS: "Signature verdict and monotonic counter"
  IDS->>IDS: "Normalize features and apply anomaly hysteresis"
  IDS->>FW: "Rule activation request for rate limit"
  FW-->>IDS: "Pre-defined rule activated or rejected"
  IDS->>SAFE: "Quarantine request only no actuator authority"
  SAFE-->>IDS: "Safety allowlist and inhibit confirmed unchanged"
  IDS->>LOG: "Timestamped alert with zone rule ID and sync status"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Initializing" as INIT
  state "Monitoring" as MON
  state "Debouncing" as DEB
  state "Mitigating" as MIT
  state "Degraded fallback" as DEG
  [*] --> INIT
  INIT --> MON: "Ruleset signature and tap liveness pass"
  INIT --> DEG: "Ruleset CRC or signature fail"
  MON --> DEB: "Score above threshold"
  DEB --> MON: "Debounce not reached or score clears"
  DEB --> MIT: "Debounce reached and severity classified"
  MIT --> MON: "Quarantine acknowledged and rate restored"
  MIT --> DEG: "Activation rejected or self check fault"
  DEG --> MON: "Last known good ruleset verified and tap restored"
  DEG --> DEG: "Emit SY_SEC_IDS_SELFFAULT"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `MirrorTap_IF`, `SEv_IF`, `SecOCStats_IF`, `MACsecStats_IF`, `StbM_Time`. Outputs: `Alert_IF`, `RuleActivation_IF`, `QuarantineRequest_IF` (request only). |
| Scheduling | `AnomalyScore_Run` event-driven on tap batch plus 10 ms cyclic *(illustrative)*, WCET <= 1.5 ms *(illustrative)*, CPU <= 5 percent of one A-core equivalent *(illustrative)*. |
| Calibration | Threshold, debounce count, hysteresis margin, burst window, per-zone feature weights *(all illustrative; pending TARA and fleet baseline)*; CRC-protected signed ruleset with last-known-good fallback. |
| Failure modes | Tap loss, ruleset CRC fault, feature overflow, counter wrap, false-positive storm, monotonic counter regression. |
| DTC / UDS | Symbolic `SY_SEC_IDS_SELFFAULT`, `SY_SEC_TAP_LOSS`, `SY_SEC_RULE_CRC` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; secured-session DID read only with `0x29` Authentication, NRC `0x33`/`0x34` on denial. |
| SWE.3 / SWE.4 guards | Static feature table, bounded loop over <= *(illustrative: 64)* rules, saturating arithmetic, dual-inverted quarantine-request enable, CRC check before activation, Dem report on every self-fault. |
