# SWC-IF-ANC-PHASE

**Parent ECU:** `ECU-IF-ANC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-anc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md).

### 5.3 `SWC-IF-ANC-PHASE` — Adaptive Filter & Convergence Monitor

**Block architecture (Diagram D14).** Traces `REQ-IF-ANC-F01`, `REQ-IF-ANC-S01`.

```mermaid
flowchart LR
  REF["Aligned reference vector"] --> FX["R_FxLMS bounded adaptive filter"]
  ERR["Cabin error microphone"] --> SEC["R_SecPath secondary-path model"]
  SEC --> FX
  FX --> CONV["R_Convergence residual and step bound"]
  CONV -- "stable" --> OUT["Bounded anc_secondary output"]
  CONV -- "divergent or clipping" --> MUTE["SWC-IF-ANC-SAFETY hard mute"]
  MUTE --> DEM["B1342 and SOTIF log"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-ANC-S01`, `REQ-IF-ANC-P02`.

```mermaid
flowchart TD
  BLK["1 ms FxLMS block illustrative"] --> CLIP{"Output or coefficient clipped"}
  CLIP -- "Yes" --> MUTE["Freeze coefficients and hard mute"]
  CLIP -- "No" --> RES{"Residual energy above bound assumption"}
  RES -- "Yes" --> GATE["Reduce step size and check instability"]
  RES -- "No" --> NOM["Emit bounded secondary signal"]
  GATE --> PERS{"Instability persists beyond debounce"}
  PERS -- "Yes" --> MUTE
  PERS -- "No" --> NOM
  MUTE --> DEM["Latch B1342 and report SOTIF event"]
```

**Sequence diagram (Diagram D16).** Divergence detection and recovery (traces `UC-IF-ANC-05`).

```mermaid
sequenceDiagram
  participant REF as "SWC-IF-ANC-REF"
  participant PHASE as "SWC-IF-ANC-PHASE"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant DEM as "ECU-SY-DEM"
  REF->>PHASE: Aligned reference vector
  PHASE->>PHASE: Residual energy exceeds bound assumption
  PHASE->>SAFE: Assert filter_divergence
  SAFE->>SAFE: Freeze coefficients and assert hard mute
  SAFE->>DEM: Latch B1342 and gPTP snapshot
  Note over SAFE,DEM: "Chime lane unaffected by ANC mute"
```

**State machine (Diagram D17).** Traces `REQ-IF-ANC-S01`, `REQ-IF-ANC-D03`.

```mermaid
stateDiagram-v2
  [*] --> PHASE_INIT
  PHASE_INIT --> CONVERGING: Secondary-path calibration valid
  CONVERGING --> STABLE: Residual within bound assumption
  CONVERGING --> DIVERGED: Clipping or instability detected
  STABLE --> DIVERGED: Residual escapes bound
  DIVERGED --> PHASE_INIT: 0x31 calibration in PARK
  STABLE --> SHED_MUTE: Supply shedding active
  SHED_MUTE --> PHASE_INIT: Supply restored
```

**Inputs / outputs.** `CH_AlignedRef` (in), `CH_ErrorMic` (in via A2B), `CH_AncSecondary` (out to `SAFETY`), `CH_DivergenceFault` (out to `SAFETY` and `DEM`). DTCs `B1342`, `B22A1` *(illustrative)*; algorithm parameters *(assumption)* require OEM acoustic calibration.
