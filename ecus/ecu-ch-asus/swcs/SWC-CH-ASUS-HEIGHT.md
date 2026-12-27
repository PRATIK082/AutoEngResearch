# SWC-CH-ASUS-HEIGHT

**Parent ECU:** `ECU-CH-ASUS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

### 6.1 `SWC-CH-ASUS-HEIGHT` — Corner Height and Load Estimation

**Purpose:** decode four LIN height-sensor frames, cross-check against air-spring pressures and body acceleration, estimate vehicle load and derive a plausibilised target height clipped to the `ECU-CH-VDC` stability envelope.

```mermaid
flowchart LR
  LIN["4 LIN corner height sensors"] --> DEB["Stale frame and range debounce"]
  PRS["Air spring pressure sensors"] --> PLAUS["Pressure vs height plausibility"]
  BODY["Body accel and roll rate"] --> PLAUS
  DEB --> PLAUS
  PLAUS --> LOAD["Load and corner height estimate"]
  VDC["VDC speed and stability envelope"] --> CLIP["Target height clip"]
  LOAD --> CLIP
  CLIP --> OUT["Port CH_ASUS_Height_1..4 and CH_ASUS_HeightState"]
```

```mermaid
flowchart TD
  START["50 ms height runnable"] --> LINOK{"All LIN height frames fresh and in range"}
  LINOK -->|"NO"| DB{"Fault persistent over debounce"}
  DB -->|"NO"| START
  DB -->|"YES"| DEG["Mark corner degraded and request hold"]
  LINOK -->|"YES"| PLAUS{"Pressure and body accel plausible"}
  PLAUS -->|"NO"| DEG
  PLAUS -->|"YES"| ENV{"VDC stability envelope active"}
  ENV -->|"YES"| CLIP["Restrict height change rate and target"]
  ENV -->|"NO"| NORM["Normal height target from mode and load"]
  CLIP --> PUB["Publish height error and target"]
  NORM --> PUB
  DEG --> OUT["Publish hold state to VALVE and DIA"]
  PUB --> OUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | LIN corner height frames, air-spring pressures, body accel | mm, bar, m/s² | LIN timeout/range check; E2E P05 for CAN body accel | 20–50 ms *(illustrative)* |
| In | `CH_VDC_Envelope`, `CH_CPL_HeightReq` | enum / mm | E2E P05 + SecOC via `DIA` | 5 ms *(sourced `[R25]`)* / 50 ms *(illustrative)* |
| Out | `CH_ASUS_Height_1..4`, `CH_ASUS_HeightErr`, `CH_ASUS_HeightState` | mm, mm, bitfield | Internal ASIL-B VFB | 50 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Height` 50 ms *(illustrative)*, WCET 0.9 ms *(illustrative)*; calibration: height zero offsets, LIN timeout, pressure-to-height map, envelope height bounds, load thresholds *(illustrative)*.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| LIN height sensor open or stale | Frame timeout or range violation | Exclude corner, hold current height, inhibit valves | `C1C00` *(illustrative family)*, `0x19` freeze frame |
| Pressure vs height implausibility | Cross-sensor divergence > threshold *(illustrative)* | Inhibit levelling, passive-safe hold | `C1C01` *(illustrative)* |
