# SWC-IF-HUD-OPTREG

**Parent ECU:** `ECU-IF-HUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

### 5.3 SWC-IF-HUD-OPTREG — Optical / Distortion Calibration & Registration

### 5.3.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  IN["Ego pose, lane geometry, eye position"] --> PRE["Plausibility and age check"]
  CAL["Dual-bank distortion LUT and windshield ID"] --> CRC["LUT integrity check"]
  CRC --> WARP["Perspective and wedge distortion warp"]
  PRE --> REG["AR anchor registration"]
  WARP --> REG
  REG --> CONF["Registration confidence gate"]
  CONF --> OUT["World-locked AR geometry to SAFAR"]
  CONF --> DEM["Dem event on invalid calibration"]
```

### 5.3.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  START["Registration cycle"] --> LUT{"LUT CRC and version valid"}
  LUT -->|"no"| FALL["Disable AR registration"]
  LUT -->|"yes"| AGE{"Pose and eye age within budget"}
  AGE -->|"no"| FALL
  AGE -->|"yes"| CONF{"Registration confidence above threshold"}
  CONF -->|"no"| FALL
  CONF -->|"yes"| CLIP{"Anchor inside eyebox and FOV"}
  CLIP -->|"no"| SUPP["Clip or suppress off-eyebox anchor"]
  CLIP -->|"yes"| PUB["Publish AR geometry"]
  FALL --> FLAT["Allow flat tell-tales only"]
```

### 5.3.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant DMS as ECU-AD-DMS
  participant COM as ara::com
  participant OREG as SWC-IF-HUD-OPTREG
  participant DEM as ECU-SY-DEM
  ADAS->>COM: ego_pose and lane_geometry
  DMS->>COM: eye_position
  COM->>OREG: E2E checked inputs
  OREG->>OREG: verify dual-bank LUT CRC
  alt calibration valid and confidence ok
    OREG->>COM: ar_geometry world locked
  else stale pose or LUT mismatch
    OREG->>DEM: report calibration or plausibility event
    OREG->>COM: ar_registration_valid false
  end
```

### 5.3.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Uncalibrated" as UNC
  state "LUT self-test" as TEST
  state "Registered AR" as REG
  state "Flat-only degraded" as FLAT
  state "Calibration fault" as FAULT
  [*] --> UNC
  UNC --> TEST : ignition on or windshield coding change
  TEST --> REG : LUT CRC ok and optical check ok
  TEST --> FAULT : LUT CRC mismatch
  REG --> FLAT : pose stale or confidence low
  REG --> FAULT : repeated registration failure
  FLAT --> REG : plausibility restored
  FAULT --> TEST : authenticated 0x31 recalibration
  REG --> UNC : variant coding change
```

### 5.3.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ego_pose` (m, deg), `lane_geometry` (m), `object_list`, `eye_position` (mm, Hz *(assumption)*), `windshield_id`, `calib_version`, `power_mode`, `veh_speed` (km/h) |
| Outputs | `ar_geometry` (projected screen coordinates + VID in m), `ar_registration_valid`, `distortion_lut_crc`, Dem event requests |
| Scheduling | 16.7 ms cyclic *(illustrative 60 Hz)* on GPU/DPU partition with bounded 8 ms WCET *(illustrative)*; safety-island confidence gate at 10 ms *(illustrative)*; no dynamic allocation |
| Calibration | End-of-line 2D wedge/distortion LUT indexed by windshield part number *(assumption)*; VID scale, yaw/pitch/roll offsets, eyebox parallax gain, thermal-drift coefficients; dual-bank storage with authenticated `0x31` write and CRC |
| Failure modes / DTC | LUT CRC mismatch -> `B2420` *(illustrative)*; distortion out of tolerance -> `B2421` *(illustrative)*; AR misregistration -> `B2422` *(illustrative)*; stale/absent eye position -> `B2426` *(illustrative)*; safe state = suppress world-locked AR, retain flat tell-tales |

---
