# ECU-AD-CAM-F Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-f.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-f.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-CAM-F` is the **front mono/stereo camera module** terminating raw optical frames at the sensor rim on `ZCU-FL`. It controls exposure and hardware trigger, runs image-signal processing (black-level correction, demosaic, tone mapping, lens distortion correction), executes initial front-scene detection (vehicles, pedestrians, cyclists, lane markings, free space), attaches a hardware capture timestamp tied to the `IEEE 802.1AS` gPTP domain clock, and publishes ISO 23150-13:2026 camera logical interfaces plus ISO 23150-20:2026 sensor-health/calibration signals to `ECU-AD-RC` / `ECU-AD-SF` via `ara::adi::sensoritf`. It has **no brake or steering authority**; AEB, ACC and LKA decisions remain with `ECU-AD-CA`, `ECU-AD-ACC`, `ECU-AD-LKA` and `ECU-AD-CTRL`.

Working principle in one cycle: (1) synchronise exposure start or exposure midpoint to the gPTP timebase or a hardware FSYNC line; (2) stream raw frames over GMSL2 to the `ZCU-FL` deserialiser (MIPI CSI-2 at the deserialiser; physical link is outside ISO 23150); (3) run ISP with frame CRC and counter check and detect 2D objects, lane features and free space; (4) convert detections into ISO 23150-13 CFI / CADI / CDI logical structures with `TimeStamp`, `InterfaceID`, `NumberOfValidServingSensors` and exposure/rolling-shutter metadata; (5) publish health signals (`SensorHealthInformationInterface`, `SensorExternalDisturbed`, `SensorDefectReason:kThermalDefect`, `SensorInputSignalStatus:kMissing` / `kImplausible`, `StatusSensorHeating`, `StatusSensorCleaning`) and fail silent on frame timeout, ISP CRC fault or unverified calibration.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-CAM-F` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision remains in `ECU-AD-CA` / `ECU-AD-CTRL` | Camera is a perception producer; its detections are checked by an independent channel before actuation |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL` sensor rim** | GMSL2 coax keeps analogue loss and harness mass low; `ZCU-FL` provides eFuse power and hardware capture stamping |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Not hosted here** — cross-modal fusion lives in `ECU-AD-RC` / `ECU-AD-SF` | Front camera exports logical interfaces, not a world model |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Upstream diversity source for G4** — supplies one independent modality to `SAFETY-ISLAND` checks | Camera health and timestamp flags gate L3 ODD supervision without hosting the supervisor |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **G5 boundary realised here** — ISP and front detection remain in the sensor SEooC partition; integration only through ISO 23150 / `ara::adi::sensoritf` | Sensor-internal algorithms are not ported to central HPC; SEooC assumptions of use are documented |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` camera rim module, feeding `ECU-AD-RC` / `ECU-AD-SF` on `HPC-ADAS` | Baseline catalogue |
| **SoC class** | Vision SoC with ISP, NPU accelerator, hardware frame CRC and GMSL2 serializer interface *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE for sensor control and exposure on the camera MCU; ISO 23150-13/-20:2026 logical interface bound via AUTOSAR AP R24-11 `ara::adi::sensoritf` `CameraDetectionsService` / `SensorHealthInformationService` on `HPC-ADAS` side; GMSL2 physical link, 100BASE-T1 to `ZCU-FL`, IEEE 802.1AS gPTP, UDS over DoIP via zone gateway | Baseline + standard mapping |
| **Power / thermal** | Camera module 4–8 W cruise, lens heater up to 6 W *(illustrative)*; crank-dip load-shed of heater while image path remains supplied *(assumption)*; lens icing/heater status reported via `StatusSensorHeating` | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Pre-allocated frame pool sized for 1 active + 1 spare frame *(assumption)*; no heap in ISP/detection path; static detection array cap *(assumption: <=128 2D boxes per frame)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for front-object/detection integrity and timeliness feeding `ECU-AD-RC`; ISO 21448:2022 SOTIF for glare, low contrast, occlusion and lens contamination | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: mono front camera, lane and VRU detection for L2 AEBS/LKA *(assumption)* · `VAR-PSUV-001`: stereo front camera with higher-resolution detection and L3 ODD contribution *(assumption)* · `VAR-CVAN-001`: wider field-of-view and truck/trailer geometrical calibration *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-CAMF-IF-001`, `REQ-CAMF-SAF-001`):

```mermaid
flowchart LR
  OPT["Front CMOS stereo or mono sensors"] --> EXP["CAMF-Exposure trigger and shutter"]
  EXP --> ISP["CAMF-ISP rectify and tone map"]
  ISP --> DET["CAMF-Det 2D objects and lanes"]
  DET --> GMSL["CAMF-GMSL frame pack and CRC"]
  GMSL --> ZCU["ZCU-FL deserialiser and eFuse"]
  ZCU --> ADI["ara::adi::sensoritf CameraDetectionsService"]
  ADI --> RC["ECU-AD-RC and ECU-AD-SF"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> EXP
  TSYNC --> GMSL
  HTR["CAMF-Heater lens defog and status"] --> ADI
  DIAG["Tester via DoIP and ECU-SY-DEM"] --> EXP
```

Diagram D2 — Placement-gate and safe-state decision (traces `G2`, `G5`, `REQ-CAMF-SAF-002`, `REQ-CAMF-SAF-004`):

```mermaid
flowchart TD
  A["Raw optical frame at sensor rim"] --> B{"G2 analogue or short-reach link?"}
  B -->|"yes"| C["Keep exposure ISP and detection at ZCU-FL"]
  B -->|"no"| D["Return to central HPC allocation"]
  C --> E{"G5 supplier certified front end?"}
  E -->|"yes"| F["Expose only ISO 23150-13 and -20 logical interface"]
  E -->|"no"| G["Expose private detections"]
  F --> H{"Frame CRC exposure and timestamp valid?"}
  G --> H
  H -->|"no"| Z["Fail silent and set SensorInputSignalStatus kImplausible"]
  H -->|"yes"| I{"Calibration hash and thermal window OK?"}
  I -->|"no"| Z
  I -->|"yes"| J["Publish CFI CADI CDI and SensorHealthInformationInterface"]
```

---
