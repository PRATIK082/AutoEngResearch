# SWC-IF-RSE-DISP

**Parent ECU:** `ECU-IF-RSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-rse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md).

### 5.3 `SWC-IF-RSE-DISP` — Rear Panel Composition & Link Supervision

**Block architecture (Diagram D14).** Traces `REQ-IF-RSE-I02`, `REQ-IF-RSE-P02`.

```mermaid
flowchart LR
  VID["Decoded video buffers"] --> COMP["R_PanelComp rear compositor"]
  SAFE["Neutral fallback pattern"] --> COMP
  COMP --> SER["GMSL2 serializer 3 or 6 Gbps illustrative"]
  SER --> PANEL["Rear panel deserialiser"]
  PANEL --> LIVE["R_LinkLive frame and link CRC"]
  LIVE -- "alive" --> COMP
  LIVE -- "timeout or CRC" --> FB["R_NeutralPattern and B1291"]
  FB --> DEM["ECU-SY-DEM"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-RSE-F03`, `REQ-IF-RSE-D02`.

```mermaid
flowchart TD
  FRAME["16 ms compositor tick"] --> LINK{"GMSL2 link CRC and frame_live ok"}
  LINK -- "Yes" --> REN["Render rear surface"]
  LINK -- "No" --> DEB{"Fault persists beyond debounce assumption"}
  DEB -- "No" --> RETRY["Retry link and hold last frame"]
  DEB -- "Yes" --> NEU["Assert neutral rear pattern and latch B1291"]
  NEU --> DEM["Store gPTP snapshot of power_mode and focus_state"]
  RETRY --> DEM
```

**Sequence diagram (Diagram D16).** Rear GMSL2 link cut recovery (traces `UC-IF-RSE-04`).

```mermaid
sequenceDiagram
  participant PANEL as "Rear panel GMSL2"
  participant DISP as "SWC-IF-RSE-DISP"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant DEM as "ECU-SY-DEM"
  DISP->>PANEL: Compose rear surface with link CRC
  PANEL--xDISP: Link CRC error and frame_live expired
  DISP->>MEDIA: Pause media stream
  DISP->>PANEL: Assert neutral fallback pattern
  DISP->>DEM: Store B1291 with gPTP snapshot
  PANEL->>DISP: Link resync and CRC clean for debounce
  DISP->>MEDIA: Request session resume
```

**State machine (Diagram D17).** Traces `REQ-IF-RSE-P02`, `REQ-IF-RSE-E03`.

```mermaid
stateDiagram-v2
  [*] --> LINK_INIT
  LINK_INIT --> RENDER: GMSL2 link CRC clean
  RENDER --> NEUTRAL: Link cut or frame-liveness timeout
  NEUTRAL --> RENDER: Resync and debounce complete
  RENDER --> SHED_OFF: Supply shedding level 1
  NEUTRAL --> SHED_OFF: Supply shedding level 1
  SHED_OFF --> LINK_INIT: Supply restored
```

**Inputs / outputs and failure handling.** `CH_DecVideo` (in), `CH_LinkState` (in from GMSL2 deserialiser), `CH_NeutralCmd` (out), `CH_RearFrameLive` (out to `GATE`). HDMI/Wi-Fi cast source hot-unplug triggers the same neutral fallback without writing to `ECU-IF-DISP` driver surfaces; DTC `B1291`, `B1342` *(illustrative)*; `0x31` rear display liveness routine gated by `0x29` / `0x27` and drive state *(assumption)*.
