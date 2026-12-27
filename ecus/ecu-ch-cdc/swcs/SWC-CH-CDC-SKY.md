# SWC-CH-CDC-SKY

**Parent ECU:** `ECU-CH-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

### 5.1 `SWC-CH-CDC-SKY` — Skyhook / Groundhook Law

**Architecture & responsibility.** `R_BodyEst` filters body acceleration, suspension deflection and piston-velocity sensor inputs; `R_SkyGround` computes rebound/compression damping current per corner using skyhook (body velocity) and groundhook (wheel velocity) terms; `R_ModeSched` blends driver comfort/normal/dynamics gains with `ECU-CH-VDC` stability demand, then saturates to `CH_CDC_CurrentLim`.

```mermaid
flowchart TD
  A["Body accel and deflection sensors"] --> B["R_BodyEst filtering and plausibility"]
  C["Piston velocity and wheel accel"] --> B
  D["CH_CDC_Mode and CH_CDC_CurrentLim E2E P05"] --> E["R_ModeSched gain blend"]
  B --> F["R_SkyGround per-corner current law"]
  E --> F
  F --> G{"Current within calibrated characteristic"}
  G -- "Yes" --> H["Slew-limited CH_CDC_Ref to VALVE"]
  G -- "No" --> I["Saturate to conservative bound and flag"]
  I --> H
```

**Decision flowchart (law selection and fail-safe).**

```mermaid
flowchart TD
  S["5 ms damping cycle"] --> A{"E2E P05 and SecOC valid"}
  A -- "No" --> Z["Passive current reference and Dem U0121"]
  A -- "Yes" --> B{"Sensors plausible and FFI_OK"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Stability coordination active"}
  C -- "Yes" --> D["Groundhook weighted current within VDC limit"]
  C -- "No" --> E["Driver mode skyhook weighted current"]
  D --> F["Apply current slew and passive lower bound"]
  E --> F
  F --> G["Publish CH_CDC_Ref"]
```

**Sequence diagram (sensor plausibility fault).**

```mermaid
sequenceDiagram
  participant SEN as Body and piston velocity sensors
  participant SKY as SWC-CH-CDC-SKY
  participant FFI as SWC-CH-CDC-FFI
  participant VAL as SWC-CH-CDC-VALVE
  participant VDC as ECU-CH-VDC
  participant DEM as Dem
  SEN->>SKY: Body acceleration and piston velocity
  Note over SEN,SKY: Inject stuck piston velocity sensor
  SKY->>FFI: Sensor plausibility NOT_OK
  FFI->>VAL: Passive current hold
  SKY->>DEM: Report C1C00 valve sensor implausibility illustrative
  VAL-->>VDC: CH_CDC_ValveCurrent_1..4 at passive current
```

**Interface / calibration / failure modes.** IN: `CH_CDC_Mode`, `CH_CDC_CurrentLim`, body accel, deflection, piston velocity; OUT: `CH_CDC_Ref` (A per corner). Calibration: `SkyKBody`, `GroundKWheel`, `SlewLimAS` *(illustrative)*, `PassiveCurrentA` *(assumption)*. Failure: sensor implausibility → passive hold + `C1C00` *(illustrative)*; stale VDC limit → passive hold + `U0121`.
