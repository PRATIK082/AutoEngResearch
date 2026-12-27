# ECU-AD-PA Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-PA` detects parking slots, fuses ultrasonic (`ECU-AD-USS`) and surround-view (`ECU-AD-SVC` / `ECU-AD-CAM-R`) close-range inputs, generates a low-speed parking trajectory and emits steering/brake **requests** to `ECU-CH-EPS` and `ECU-CH-BBW` through the `SAFETY-ISLAND` stop gate. It holds **no direct actuation authority**: the safety-corridor monitor can command an immediate emergency stop at any time on USS echo anomaly, corridor violation or supervisor disagreement. Safety intent is ASIL-B with ASIL-D *(illustrative)* decomposition for the close-range obstacle stop path per ISO 26262-9:2018 Clause 5.4.9 / Table 1 pending OEM HARA; SOTIF intent derives from ISO 21448:2022 for low-speed VRU scenarios, blind-zone echoes, cross-traffic and sensor blind spots. UN R151 Amd.1 BSIS and UN R152 AEBS envelopes are **not type-approval anchors for automated parking**, but their VRU detection geometry informs the parking-zone safety corridor and the adjacent advisory warnings.

Working principle in one cycle: (1) ingest USS obstacle map (20–50 ms cycle, 150 ms timeout, 2-cycle echo debounce), surround-view stitched feed and `ECU-AD-SF` / `ECU-AD-MAP` pose, stamped to the `IEEE 802.1AS` gPTP domain clock; (2) validate ISO 23150-1/-2/-14/-20:2026 semantics, LIN checksum / E2E Profile 1 on USS segments, E2E Profile 5 on CAN FD and signed calibration; (3) detect free parking slots and generate a low-speed trajectory with curvature and speed bounds *(assumption: <=5 km/h)*; (4) continuously evaluate the dynamic safety corridor around the planned swept path against all USS/camera obstacles and VRU candidates; (5) gate trajectory requests on corridor clearance, driver/operator authorisation and independent supervisor agreement, or command immediate stop and set `U1A14`.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-PA` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / emergency steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Emergency stop gate stays in `SAFETY-ISLAND` (`ECU-AD-CTRL` / `ECU-AD-CA`)** | Single HPC compute or software fault cannot suppress a close-range obstacle stop request to `ECU-CH-BBW` |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **USS transducers and surround-view cameras terminate at `ZCU-FL/FR/RL/RR`** (`ECU-AD-USS`, `ECU-AD-CAM-R`) | Minimises analogue loss and harness length; ZCU supplies eFuse power and hardware capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-B/D vECU partition** | Shares gPTP timebase, USS obstacle map, surround-view feed and trajectory compute next to `ECU-AD-SF` / `ECU-AD-PLN` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Shared emergency-stop split**: trajectory on `HPC-ADAS`, independent corridor stop in `SAFETY-ISLAND` | Parking is low-speed and driver/operator supervised; ASIL-D *(illustrative)* stop path is decomposed, not a full L3 fail-operational claim |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at ISO 23150 / AUTOSAR `ara::adi::sensoritf`** | `ECU-AD-USS` echo DSP and `ECU-AD-SVC` stitching retain SEooC assumptions; integration occurs through standardised logical interfaces |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` ASIL-B/D vECU partition; independent stop gate on `SAFETY-ISLAND`; USS/camera front-ends at `ZCU-FL/FR/RL/RR` | Baseline catalogue |
| **SoC class** | ADAS SoC with lockstep safety MCU companion, LIN/USS gateway and TSN MAC *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS + SOME/IP, `ara::adi::sensoritf`, `ara::diag`/UDS over DoIP); LIN/USS gateway with LIN checksum / E2E Profile 1; CAN FD to `ECU-CH-EPS` / `ECU-CH-BBW` with E2E Profile 5 and SecOC; IEEE 802.1AS gPTP, 802.1Qbv, 802.1CB, MACsec on TSN backbone | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-PA` vECU share of `HPC-ADAS`: 3–8 W *(illustrative)* within 45 W cruise / 250 W peak HPC envelope *(illustrative)*; safety island 3 W cruise / 8 W peak *(illustrative)*, 10 s hold-up storage *(assumption)* | *(illustrative)* |
| **Memory / compute** | Static allocation for USS obstacle grid and trajectory buffers; <=60 % steady-state CPU reservation to preserve FFI under DVFS and thermal derate *(assumption)*; no heap in ASIL-D stop path | *(assumption)* |
| **Safety target** | ASIL-B trajectory generation with ASIL-D *(illustrative)* decomposition for the emergency-stop path per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative tuple pending OEM HARA)*; ISO 21448:2022 low-speed VRU SOTIF argument | *(illustrative)* |
| **FTTI / timing** | USS cycle 20–50 ms, 150 ms timeout, 2-cycle echo debounce *(illustrative)*; close-range corridor violation to brake request <=100 ms *(assumption)* within D3 100–150 ms FTTI envelope *(illustrative)*; CAN FD request 10 ms TX, 30 ms timeout, 3-cycle debounce *(illustrative)* | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: automated park-in/park-out with USS + rear camera *(assumption)* · `VAR-PSUV-001`: remote parking with surround-view and close-range VRU corridor hold *(assumption)* · `VAR-CVAN-001`: wide-body corridor with larger swept-path safety margin *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-PA-001`, `HWE-PA-001`, `REQ-PA-IF-001`, `REQ-PA-SAF-001`):

```mermaid
flowchart LR
  USS["ECU-AD-USS via ZCU-FL FR RL RR"] -->|"ISO 23150 USS obstacle map and LIN E2E"| SD["SWC-AD-PA-SLOTDET"]
  SVC["ECU-AD-SVC and ECU-AD-CAM-R"] -->|"Surround-view and camera objects"| SD
  MAP["ECU-AD-MAP and ECU-AD-SF"] -->|"Pose and WorldModel"| TP["SWC-AD-PA-TRAJPLAN"]
  SD --> TP
  TP --> SC["SWC-AD-PA-SAFETYCORRIDOR"]
  USS -->|"Close-range obstacle map"| SC
  DRV["Driver or authorised remote operator"] -->|"Authorisation and gear"| SC
  SC --> SG["SWC-AD-PA-STOPGATE"]
  SG -->|"E2E Profile 5 and SecOC CAN FD"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"Checked low-speed request or emergency stop"| ACT["ECU-CH-EPS and ECU-CH-BBW"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] -->|"802.1AS timebase"| SD
  SG -->|"UDS over DoIP"| DEM["ECU-SY-DEM and tester"]
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-PA-SAF-002`, `REQ-PA-SAF-004`):

```mermaid
flowchart TD
  A["USS obstacle map and surround-view feed"] --> B{"G2 analogue or short-reach sensor front-end?"}
  B -->|"yes"| B1["Terminate USS and cameras at ZCU-FL FR RL RR"]
  B -->|"no"| C{"G3 slot detection and trajectory compute?"}
  C -->|"yes"| C1["Host ECU-AD-PA on HPC-ADAS ASIL-B/D partition"]
  C -->|"no"| D["Return to sensor-rim allocation"]
  C1 --> E{"G1 and G4 independent emergency-stop gate required?"}
  E -->|"yes"| E1["Check corridor stop in SAFETY-ISLAND"]
  E -->|"no"| F{"G5 certified front-end algorithms?"}
  E1 --> F
  F -->|"yes"| F1["Integrate via ISO 23150 and ara::adi::sensoritf"]
  F -->|"no"| G["Generate bounded parking trajectory"]
  F1 --> G
  G --> H{"USS echo, camera, corridor, authorisation and supervisor all OK?"}
  H -->|"yes"| I["Publish low-speed EPS and BBW request"]
  H -->|"no"| J["Emergency stop via SAFETY-ISLAND and U1A14 DTC"]
```

---
