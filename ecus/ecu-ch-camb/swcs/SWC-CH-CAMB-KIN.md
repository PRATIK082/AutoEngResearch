# SWC-CH-CAMB-KIN

**Parent ECU:** `ECU-CH-CAMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

### 5.1 `SWC-CH-CAMB-KIN` — Kinematics and Envelope Limiter

**Architecture & responsibility.** Converts `CH_CAMB_TargetDeg` and `CH_VDC_CAMB_Limit` from `ECU-CH-VDC` into left/right camber and toe references. `R_SpeedLimit` enforces the speed-dependent envelope (`+/-2.9°–5°` high speed, up to `+/-10°` low-speed variant *(assumption adapted from [R9])*); `R_TargetSlew` bounds angle rate to `>= 25°/s` actuator capability *(assumption [R9])* with hysteresis to avoid chatter across speed thresholds.

```mermaid
flowchart TD
  A["CH_CAMB_TargetDeg E2E P05 SecOC"] --> B["R_KinConvert left and right geometry"]
  C["CH_VDC_CAMB_Limit and vehicle speed"] --> D["R_SpeedLimit envelope"]
  B --> D
  D --> E{"Target within speed and VDC envelope"}
  E -- "Yes" --> F["R_TargetSlew rate limited reference"]
  E -- "No" --> G["Saturate to envelope and set C1B02 status"]
  G --> F
  F --> H["CH_CAMB_Ref to CTRL and GUARD"]
```

**Decision flowchart (envelope saturation and fail-safe).**

```mermaid
flowchart TD
  S["5 ms kinematics cycle"] --> A{"E2E P05 and SecOC valid"}
  A -- "No" --> Z["Neutral reference and Dem U0121"]
  A -- "Yes" --> B{"Variant camber feature enabled"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Absolute target within speed envelope"}
  C -- "No" --> D["Saturate target and flag limit active"]
  C -- "Yes" --> E["Apply rate limit"]
  D --> E
  E --> F{"GUARD permits actuation"}
  F -- "No" --> Z
  F -- "Yes" --> G["Publish CH_CAMB_Ref"]
```

**Sequence diagram (target saturation on loss of VDC envelope).**

```mermaid
sequenceDiagram
  participant VDC as ECU-CH-VDC
  participant DIA as SWC-CH-CAMB-DIA
  participant KIN as SWC-CH-CAMB-KIN
  participant GRD as SWC-CH-CAMB-GUARD
  participant CTL as SWC-CH-CAMB-CTRL
  participant DEM as Dem
  VDC->>DIA: CH_CAMB_TargetDeg and CH_VDC_CAMB_Limit P05 SecOC
  DIA->>KIN: Verified target and envelope
  KIN->>GRD: Requested reference and speed
  Note over VDC,KIN: Inject stale VDC envelope and high-speed target
  DIA->>DEM: Report U0121 on timeout
  GRD-->>KIN: Actuation inhibit and neutral reference
  KIN->>CTL: CH_CAMB_Ref neutral
  CTL-->>VDC: CH_CAMB_ActDeg_1 and 2 at neutral
```

**Interface / calibration / failure modes.** IN: `CH_CAMB_TargetDeg`, `CH_VDC_CAMB_Limit`, vehicle speed, variant DID; OUT: `CH_CAMB_Ref` (deg, per side). Calibration: `SpeedAngleTable` *(assumption from [R9])*, `TargetRateLimDegS` 25 *(assumption)*, `SaturateHysteresisDeg` *(illustrative)*. Failure: stale VDC command → neutral + `U0121`; variant mismatch → neutral + `C1B03` *(illustrative)*.
