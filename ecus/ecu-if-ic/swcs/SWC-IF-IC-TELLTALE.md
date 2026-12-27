# SWC-IF-IC-TELLTALE

**Parent ECU:** `ECU-IF-IC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

### 5.2 `SWC-IF-IC-TELLTALE` — Priority Arbitration and Mandatory Presentation

**Block architecture (Diagram D4).** Traces `REQ-IF-IC-F01`, `REQ-IF-IC-S01`, `REQ-IF-IC-S03`. Priority arbitration is ASIL-B(B) and **not decomposed** [R14]. Mandatory tell-tale state is stored as dual-inverted words in safety-island SRAM and checked before every render; QM decoration is composited only after safety surfaces have been granted their layer [domain `SEC-IF-006`].

```mermaid
flowchart LR
  VALID["SWC-IF-IC-E2E valid frames"] --> PA["R_PrioArb ISO 15005 priority matrix"]
  CHIME["ECU-IF-AUD ducking request"] --> PA
  PA --> DS["R_DualStore dual-inverted tell-tale state"]
  DS --> RR["R_TellTaleRender safety island graphics"]
  QM["QM decoration via VSS VISS"] --> GATE["QM layer gate"]
  GATE --> RR
  RR --> LEG["SWC-IF-IC-LEGIB"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-IC-02`, `REQ-IF-IC-F01`, ISO 15005 [R7].

```mermaid
flowchart TD
  EV["Tell-tale or decoration request"] --> SAF{"Mandatory ASIL-B(B) tell-tale active"}
  SAF -- "Yes" --> SUP["Suppress QM decoration and request chime ducking"]
  SAF -- "No" --> PRIO{"Priority conflict between warnings"}
  PRIO -- "Yes" --> HIGH["Select highest safety priority and retain others in queue"]
  PRIO -- "No" --> LEG{"ISO 15008 and ISO 16505 prerequisites OK"}
  LEG -- "No" --> FS["Safe theme fallback and inhibit non-compliant view"]
  LEG -- "Yes" --> RENDER["Render valid tell-tale set"]
  SUP --> RENDER
  HIGH --> RENDER
  FS --> RENDER
```

**Sequence diagram (Diagram D6).** Take-over tell-tale pre-empting QM decoration (traces `REQ-IF-IC-P01`, `REQ-IF-IC-S01`).

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant E2E as "SWC-IF-IC-E2E"
  participant TEL as "SWC-IF-IC-TELLTALE"
  participant AUD as "ECU-IF-AUD"
  participant DISP as "Cluster panel"
  ADAS->>E2E: mrm_state take-over with E2E CRC
  E2E->>TEL: Validated warning request
  TEL->>TEL: R_PrioArb pre-empts QM decoration
  TEL->>AUD: Request warning chime and media ducking
  TEL->>DISP: Render tell-tale within 20 ms illustrative FTTI
  Note over TEL,DISP: "Dual-inverted tell-tale state checked before render"
  TEL->>TEL: Retain warning until valid clear and debounce
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_ValidFrame` | In | Validated `tell-tale_req`, `mrm_state` | Struct | 10 ms | Internal ASIL-B(B) protected channel |
| `CH_DecorReq` | In | QM gauge and ISO 15118 status decoration [R19] | JSON via VSS/VISS | Event | Authorisation claims + QM isolation |
| `CH_RenderCmd` | Out | Priority layer and tell-tale bitfield | Struct | 10 ms | Dual-inverted enable |
| `CH_ChimeReq` | Out | `chime_req` to `ECU-IF-AUD` | Enum | Event | CRC + counter |

**Scheduling and calibration.** 10 ms cyclic / event *(illustrative)*, ≤ 3 ms WCET *(illustrative)*; tell-tale render priority above gauge refresh. Calibration: FTTI < 20 ms *(illustrative pending OEM HARA)*, warning clear debounce 200 ms *(assumption)*, priority matrix from OEM HARA *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Dual-inverted storage mismatch | Hardware comparison trap | Assert `DISPLAY_SAFE` direct panel pattern | `B1342`, `U3000` | `0x19` snapshot; `0x85` denied |
| Priority inversion / QM pre-emption | Layer-arbitration monitor | Force safety surface top layer; quarantine QM decoration | `B1291`, `U2101` | `0x22` partition DID; security event |
| Omitted or latched tell-tale | End-of-line and periodic self-test | Fail-safe panel pattern and chime request | `B1291` | `0x31` display-liveness routine under `0x29` auth |
