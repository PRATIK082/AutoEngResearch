# SWC-HCKP-WARN-OVERLAY

**Parent ECU:** `HPC-COCKPIT`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

### 6.2 `SWC-HCKP-WARN-OVERLAY` — ASIL-B Safety HMI, Cluster Tell-Tale & Warning Overlay

**Allocation & partition:** AUTOSAR CP/AP ASIL-B safety VM with direct GMSL2 display path independent of QM compositor · **ASIL / SEC** *(illustrative)*: ASIL-B / P1 · **Primary requirements:** `REQ-HCKP-FR-001`, `REQ-HCKP-PERF-004`, `REQ-HCKP-SF-001`, `REQ-HCKP-SF-003` · **Domain SWC ancestors:** `SWC-HPC-WARN-OVERLAY`, `ECU-IF-IC`, `ECU-IF-HUD`

Receives E2E/SecOC-protected tell-tale and warning requests from `ECU-SY-SAFE`, `HPC-ADAS` and `HPC-CENTRAL`, validates priority and plausibility, and composites ASIL-B warning overlays and cluster tell-tales directly onto the cluster/HUD display path without depending on the QM graphics compositor. Preserves direct tell-tales during OTA rollback and QM guest restart.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    SAFE["Tell-tale requests from ECU-SY-SAFE"]
    ADA["ADS takeover and MRM warning from HPC-ADAS"]
    VSTATE["Vehicle speed and mode from HPC-CENTRAL"]
    DMS["Driver attention warning"]
    TIME["Dual-domain StbM and sync status"]
  end
  subgraph SWC["SWC-HCKP-WARN-OVERLAY ASIL-B safety VM"]
    E2E["E2E and SecOC verify"]
    PRI["Warning priority arbiter"]
    PLA["Plausibility and staleness check"]
    REN["Deterministic safety overlay render"]
    DIR["Direct display path guard"]
    ACKR["Acknowledgement publisher"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    CLU["Direct cluster tell-tale and warning overlay"]
    HUD["Direct HUD safety warning"]
    ACK["Warning presentation acknowledgement"]
    DEM["Dem events"]
  end
  SAFE --> E2E
  ADA --> E2E
  VSTATE --> PLA
  DMS --> PRI
  E2E --> PRI
  PRI --> PLA
  PLA -->|Valid| REN
  PLA -->|Invalid| DEMR
  TIME --> REN
  REN --> DIR
  DIR --> CLU
  DIR --> HUD
  DIR --> ACKR
  ACKR --> ACK
  DEMR --> DEM
```

*Diagram basis:* `REQ-HCKP-FR-001`, `REQ-HCKP-PERF-004`, `REQ-HCKP-SF-003`.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive tell-tale or warning overlay request"] --> N1{E2E CRC counter DataID and SecOC MAC OK}
  N1 -->|No| SAFE["Fail-safe: Assert highest-priority default safety tell-tale on direct display path"]
  N1 -->|Yes| N2{Signal freshness, priority and plausibility OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Direct display path and sync status trusted}
  N3 -->|No| HOLD["Hold last safe state; inhibit stale or corrupted warning suppression and QM overlay takeover"]
  N3 -->|Yes| ACT["Execute deterministic cluster/HUD safety overlay and presentation acknowledgement"]
  SAFE --> DEM["Report Dem DFC `U10C3-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* A corrupted or stale warning request never suppresses an active higher-priority tell-tale; loss of direct display path asserts default safety indication and reports Dem DFC (`REQ-HCKP-FR-001`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant SAFE as "ECU-SY-SAFE"
  participant ADA as "HPC-ADAS"
  participant DMS as "SWC-HCKP-DMS-HMI"
  participant WARN as "SWC-HCKP-WARN-OVERLAY"
  participant DIR as "Direct cluster and HUD display path"
  participant DEM as "Dem"
  participant EDR as "ECU-SY-EDR"
  SAFE->WARN: Tell-tale request with E2E and SecOC
  ADA->WARN: ADS takeover or MRM warning
  DMS->WARN: Driver attention warning
  WARN->>WARN: Check E2E MAC freshness and priority
  WARN->DIR: Render highest-priority safety overlay
  DIR-->>WARN: Display presentation confirmation
  alt Corrupted request or display link loss
  WARN->DEM: Report warning or display DFC
  WARN->EDR: Latch warning-presentation evidence
  WARN->DIR: Assert default safety tell-tale
  else Request valid
  WARN->SAFE: Publish presentation acknowledgement
  end
```

*Sequence basis:* `UC-HCKP-002`, `REQ-HCKP-PERF-004`, ISO 15005 HMI principles.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ARMED: Direct display path and E2E keys ready
  ARMED --> ACTIVE: Tell-tale and overlay assertions enabled
  ACTIVE --> OVERRIDE: Higher-priority safety warning received
  OVERRIDE --> ACTIVE: Warning cleared and acknowledgement sent
  ACTIVE --> DEFAULT_TELLTALE: Corrupted request or display fault
  DEFAULT_TELLTALE --> ACTIVE: Fault cleared and direct path confirmed
  ACTIVE --> SLEEP: Park sleep with stay-alive wake
```

| Aspect | Specification |
|---|---|
| Inputs | E2E/SecOC-protected tell-tale requests from `ECU-SY-SAFE`, ADS warnings from `HPC-ADAS`, vehicle speed and mode from `HPC-CENTRAL`, DMS warning, dual-domain `StbM` status |
| Outputs | Direct cluster and HUD tell-tale/warning overlay; presentation acknowledgement; Dem and EDR evidence |
| Scheduling / WCET | 10 ms cyclic warning arbitration *(illustrative)*; direct display path first-frame <= 500 ms after wake and overlay <= 100 ms *(illustrative)* |
| Calibration *(illustrative)* | `WarningAssertionBudgetMs` = 100, `TellTalePriorityTable`, `StalenessTimeoutMs`, `DisplayBrightnessMin` *(all illustrative)* |
| Failure modes | Corrupted or replayed tell-tale PDU, stale warning, GMSL2 display link loss, QM compositor interference, blanked cluster |
| Safe state | Assert highest-priority or default safety tell-tale on direct display path, report Dem DFC and latch EDR evidence |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C3-68` (invalid tell-tale), `U10C4-13` (display link loss), `U10C5-68` (QM overlay interference); `0x22` DID `0xF1C2` tell-tale state, `0x31` RID display self-test *(illustrative)* |
