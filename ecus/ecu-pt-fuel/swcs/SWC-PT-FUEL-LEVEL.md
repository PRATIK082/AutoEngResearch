# SWC-PT-FUEL-LEVEL

**Parent ECU:** `ECU-PT-FUEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

### 6.3 `SWC-PT-FUEL-LEVEL` — `LevelSender_SW` (Fuel Level Acquisition and Slosh Filtering)

**Role (QM / ASIL-B *(illustrative)*):** Acquires tank level sender resistance or capacitor probe and tank temperature, applies slosh filtering and stuck-sender detection, and publishes level percentage for range estimation and dry-run protection. Traces `REQ-PT-FUEL-FUN-002`, `REQ-PT-FUEL-SAF-004`.

**Diagram 12 — Block architecture.**

```mermaid
flowchart LR
    SEND["Level sender resistance or capacitance"] --> COND["Signal conditioning and open short detection"]
    TEMP["Tank thermistor"] --> TCOMP["Temperature compensation"]
    COND --> TCOMP
    TCOMP --> FILT["Bounded slosh filter"]
    FILT --> MAP["Tank geometry lookup"]
    MAP --> PUB["FUEL_Level_Pct and sender plausibility"]
    PUB --> DRY["DryRunProt_SW"]
    PUB --> CLUS["Cluster range path"]
```

**Diagram 13 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["100 ms level acquisition tick"] --> OPEN{"Sender open or short detected"}
    OPEN -- "Yes" --> FS["Flag level invalid and hold last plausible value with age counter"]
    OPEN -- "No" --> RATE{"Level change rate within slosh bound"}
    RATE -- "No" --> FILT["Damp sample and increment slosh counter"]
    RATE -- "Yes" --> MAP["Map compensated resistance to percent"]
    FILT --> STUCK{"Sender stuck for calibrated distance"}
    MAP --> STUCK
    STUCK -- "Yes" --> FS
    STUCK -- "No" --> PUB["Publish level percent and plausibility"]
    FS --> DRY["DryRunProt_SW uses current based dry run instead of level"]
```

**Diagram 14 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant TANK as "Level sender and thermistor"
    participant LEV as "LevelSender_SW"
    participant DRY as "DryRunProt_SW"
    participant CLUS as "Cluster range display"
    TANK->>LEV: "Resistance and tank temperature"
    LEV->>LEV: "Open short check and slosh filter"
    LEV-->>CLUS: "FUEL_Level_Pct and plausibility"
    LEV-->>DRY: "Level percent and invalid flag"
    alt Sender open or stuck
      LEV-->>DRY: "Level invalid and age counter"
      DRY->>DRY: "Use pump current dry run criterion"
    end
```

**Diagram 15 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "VALID" as VALID
  state "SLOSH_FILTERING" as SLOSH_FILTERING
  state "SENDER_INVALID" as SENDER_INVALID
  [*] --> INIT
  INIT --> VALID: "Sender within resistance band"
  INIT --> SENDER_INVALID: "Open or short at boot"
  VALID --> SLOSH_FILTERING: "Sample rate exceeds slosh bound"
  SLOSH_FILTERING --> VALID: "Level settles"
  VALID --> SENDER_INVALID: "Open short or stuck sender"
  SENDER_INVALID --> VALID: "Plausible level returns"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-003`).**

| Item | Detail |
|---|---|
| Inputs | Level sender resistance/capacitance, tank thermistor, vehicle standstill signal from ZCU-RL |
| Outputs | `FUEL_Level_Pct`, `Level_Valid`, `Sender_Fault`, tank temperature |
| Scheduling | 100 ms runnable *(illustrative)* |
| Calibration *(illustrative)* | Tank geometry curve, sender resistance band, slosh filter gain vs vehicle acceleration, stuck-sender distance threshold |
| Failure modes and DTC/UDS | Sender open/short/stuck → invalidate level, retain aged last valid value for display, switch dry-run detection to current signature; `0x22` DID `0xF42C`, `0x31` RID `0x0421` |
