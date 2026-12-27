# SWC-HSM-MONOTONIC

**Parent ECU:** `ECU-SY-HSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

### 6.3 `SWC-HSM-MONOTONIC` — Anti-Rollback Counter & Freshness

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Counter requests"]
    BOOTC["Boot slot counter claim"]
    ACTC["UCM activation counter claim"]
    SECC["SecOC freshness sync request"]
  end
  subgraph MOD["SWC-HSM-MONOTONIC internals"]
    CMP["Monotonic compare"]
    ATOM["Atomic NVM increment"]
    SYNC["Freshness value maintenance"]
    SAT["Saturation and overflow guard"]
  end
  subgraph OUT["Outputs"]
    VERD["Accept or rollback reject verdict"]
    FV["Freshness value"]
    DEM["Dem fault report"]
  end
  BOOTC --> CMP
  ACTC --> CMP
  CMP -->|"Accept"| ATOM
  CMP -->|"Regress"| VERD
  ATOM --> SAT
  SAT --> VERD
  SECC --> SYNC
  SYNC --> FV
  CMP --> DEM
  SAT --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Counter claim or freshness request"] --> CRC["Counter NVM CRC valid and slot locked"]
  CRC -->|"No"| FALL["Fail closed reject activation report SY_HSM_CNTR_FAIL"]
  CRC -->|"Yes"| GE["Claim greater than stored counter"]
  GE -->|"No"| REJ["Reject rollback or replay report SY_HSM_CNTR_REGRESS"]
  GE -->|"Yes"| MAX["Increment does not exceed saturation ceiling"]
  MAX -->|"No"| SAT["Freeze counter and require CSMS key rotation"]
  MAX -->|"Yes"| WR["Atomic dual copy NVM write"]
  WR -->|"Fail"| FALL
  WR -->|"Pass"| OK["Return accepted verdict and new counter"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant BOOT as "ECU-SY-BOOT"
  participant UCM as "ECU-SY-UCM"
  participant MONO as "SWC-HSM-MONOTONIC"
  participant NVM as "Protected counter NVM"
  participant SEC as "ECU-SY-SEC"
  participant DEM as "ECU-SY-DEM"
  BOOT->>MONO: "Read slot A counter before image verify"
  MONO->>NVM: "Load CRC checked counter record"
  NVM-->>MONO: "Stored counter and CRC"
  MONO-->>BOOT: "Counter accept or rollback reject"
  UCM->>MONO: "Commit activation counter increment"
  MONO->>NVM: "Atomic dual copy counter write"
  NVM-->>MONO: "Commit status"
  MONO-->>UCM: "Increment verdict"
  SEC->>MONO: "Request freshness value for SecOC PDU"
  MONO-->>SEC: "Monotonic freshness value or saturation error"
  MONO->>DEM: "Report counter regression or write fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Counter load" as LOAD
  state "Validating" as VAL
  state "Committing" as COM
  state "Saturated" as SAT
  state "Fault fallback" as FB
  [*] --> LOAD
  LOAD --> VAL: "CRC checked record loaded"
  LOAD --> FB: "CRC or lock fault"
  VAL --> COM: "Claim strictly greater than stored counter"
  VAL --> FB: "Regression or replay detected"
  COM --> LOAD: "Atomic write verified"
  COM --> FB: "Torn write detected"
  COM --> SAT: "Counter at saturation ceiling"
  SAT --> LOAD: "CSMS rotation reinitialises counter domain"
  FB --> LOAD: "Last known good counter record restored"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `CounterClaim_IF`, `ActivationCommit_IF`, `FreshnessReq_IF`. Outputs: `CounterVerdict_IF`, `FreshnessValue_IF`, `DemReport_IF`. |
| Scheduling | Event-driven with atomic NVM write <= 20 ms *(illustrative)*; reads served with bounded latency to protect boot timing. |
| Calibration | Counter width 32 or 64 bits *(assumption)*, saturation ceiling, SecOC freshness synchronisation scheme *(pending OEM SecOC parameter)*. |
| Failure modes | Counter regression, torn NVM write, counter saturation, freshness desynchronisation, replay of signed blob. |
| DTC / UDS | Symbolic `SY_HSM_CNTR_REGRESS`, `SY_HSM_CNTR_FAIL`, `SY_HSM_FRESHNESS_SYNC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Strict greater-than compare, dual-copy CRC commit, saturation guard, no decrement path in production firmware. |
