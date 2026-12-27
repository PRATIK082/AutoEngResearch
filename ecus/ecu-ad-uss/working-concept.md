# ECU-AD-USS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-uss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-uss.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-USS` is the **ultrasonic / parking sensor ECU family** distributed across `ZCU-FL`, `ZCU-FR`, `ZCU-RL` and `ZCU-RR`, driving bumper transducer arrays *(assumption: 8–12 transducers per zone)* and converting acoustic echo time-of-flight into a close-range obstacle map. It terminates analogue transducer signals at the nearest zone controller, compensates echo range for ambient temperature and vehicle speed, detects transducer open/short and crosstalk, and publishes ISO 23150-14:2026 ultrasonic logical interfaces (UFI / ADLI / UDI) plus ISO 23150-20:2026 health through the zone gateway via AUTOSAR AP R24-11 `ara::adi::sensoritf`. Primary consumer is `ECU-AD-PA` (automated and remote parking) with corroboration from `ECU-AD-SVC` and `ECU-AD-BSM`; it has **no brake or steering authority**.

Working principle in one cycle: (1) schedule sequenced transducer excitation with pseudo-random phase/chirp coding to suppress mutual interference; (2) sample returned echo with analogue front-end gain and temperature-compensated speed-of-sound model; (3) estimate time-of-flight, convert to distance in m with confidence, reject crosstalk and double-echo outliers; (4) aggregate zone detections into a bounded close-range obstacle/free-space map stamped against the zone gPTP domain clock with acoustic propagation and bus transit latency calibration; (5) publish E2E-protected LIN/CAN FD zone data and ISO 23150-14/-20 logical services, and on transducer open/short, timeout or corridor violation fail silent by inhibiting automated parking or requesting emergency stop through `ECU-AD-PA`.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-USS` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision stays in `ECU-AD-CA` / `ECU-AD-CTRL` | USS is close-range perception; parking emergency stop is arbitrated by `ECU-AD-PA` and D2 |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL/FR/RL/RR` bumper ECU function** | Minimises analogue transducer lead length and capacitive loss; eFuse power at the zone |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Not hosted here** — cross-zone obstacle map fusion lives in `ECU-AD-PA` / `ECU-AD-SF` | USS exports ISO 23150-14 logical detections and zone obstacle maps |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not a G4 host** — zone loss triggers parking inhibit, not L3 MRM alone | Close-range acoustic sensing is outside highway ODD |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **G5 boundary realised here** — bumper transducer SEooC publishes ISO 23150-14/-20 logical outputs only | Raw echo waveforms are excluded from ISO 23150 and remain supplier-specific |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` / `ZCU-FR` / `ZCU-RL` / `ZCU-RR` bumper sensor controller, feeding `ECU-AD-PA`, `ECU-AD-SVC`, `ECU-AD-BSM` | Baseline catalogue |
| **SoC class** | Sensor MCU with ultrasonic transducer driver, AFE, temperature sensor and LIN/CAN FD transceiver *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE on zone sensor MCU (LIN / CAN FD, `Dem`/`Dcm`, E2E Profile 1 on LIN or Profile 5 on CAN FD); ISO 23150-14:2026 UFI/ADLI/UDI and ISO 23150-20:2026 health bound via AUTOSAR AP R24-11 `ara::adi::sensoritf` at the zone-to-HPC gateway; IEEE 802.1AS gPTP domain stamping at zone boundary; UDS over DoIP | Baseline + standard mapping |
| **Power / thermal** | 1–3 W per bumper zone *(illustrative)*; transducer drive pulses supplied by zone eFuse; heated/cleaned bumper option reported via `StatusSensorHeating` / `StatusSensorCleaning` *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static echo buffer and obstacle map array *(assumption: <=32 detections per zone, <=12 transducers per zone)*; no heap, bounded loops | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for close-range obstacle-map integrity and timeliness feeding `ECU-AD-PA`; ISO 21448:2022 SOTIF for soft objects, wet bumpers and acoustic occlusion | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: 8 front + 8 rear transducers for park-distance and basic PA *(assumption)* · `VAR-PSUV-001`: 12 sensors across four zones plus surround-view fusion for automated/remote parking *(assumption)* · `VAR-CVAN-001`: extended rear-corridor and trailer-proximity parameters *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-USS-IF-001`, `REQ-USS-SAF-001`):

```mermaid
flowchart LR
  XD["Bumper ultrasonic transducers"] --> DRV["USS-XcvrDrive pulse scheduler"]
  DRV --> AFE["Analogue echo front end and temperature"]
  AFE --> DSP["USS-EchoDSP ToF and crosstalk filter"]
  DSP --> MAP["USS-ObstacleMap zone free space"]
  MAP --> TX["USS-E2ETx LIN and CAN FD"]
  TX --> ZCU["ZCU-FL FR RL RR gateway"]
  ZCU --> ADI["ara::adi::sensoritf UFI ADLI UDI"]
  ADI --> PA["ECU-AD-PA and ECU-AD-SF"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> ZCU
  DG["USS-DiagThermal transducer and icing diagnostics"] --> ADI
  DIAG["Tester via DoIP and ECU-SY-DEM"] --> DG
```

Diagram D2 — Placement-gate and safe-state decision (traces `G2`, `G5`, `REQ-USS-SAF-002`, `REQ-USS-SAF-004`):

```mermaid
flowchart TD
  A["Acoustic echo at bumper transducer"] --> B{"G2 short-reach analogue sensor?"}
  B -->|"yes"| C["Terminate at nearest ZCU bumper controller"]
  B -->|"no"| D["Return to alternative allocation"]
  C --> E{"G5 supplier certified front end?"}
  E -->|"yes"| F["Publish ISO 23150-14 UFI ADLI UDI logical outputs"]
  E -->|"no"| G["Private echo map"]
  F --> H{"Transducer health ToF and timestamp valid?"}
  G --> H
  H -->|"no"| X["Fail-silent: zone kMissing and inhibit automated parking"]
  H -->|"yes"| Z["Publish zone obstacle map to ECU-AD-PA"]
```

---
