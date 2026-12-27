# ECU-AD-BSM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-BSM` evaluates right/left blind-spot zone occupancy from corner radar objects and rear/side camera detections and issues a **visual or tactile warning only**, with **no brake or steering actuation authority**. Its regulatory anchor is **UN Regulation No. 151 Amendment 1** (BSIS for the detection of bicycles): paragraph 5.3.1.4 requires an information signal at the last point of information for a bicycle moving at 5–20 km/h at 0.9–4.25 m lateral separation with an impact position 0–6 m from the vehicle front-right corner, with no signal required when the bicycle is more than 30 m behind or 7 m ahead of the front-right corner; later supplements add a near-front-wheel zone of 0.25–0.9 m lateral and -0.6 m to +0.6 m longitudinal relative to the most forward front wheel centre. Passenger-car adaptation of the heavy-vehicle corridor is *(assumption)*. SOTIF intent derives from ISO 21448:2022 for stationary roadside objects (traffic signs, parked cars, cones), glare, rain and occluded cyclists: UN R151 paragraphs 6.5.8 and 6.7 explicitly require no BSIS activation for stationary objects.

Working principle in one cycle: (1) ingest ISO 23150-1/-2/-11/-13/-20:2026 logical radar/camera objects from `ECU-AD-FR`, `ECU-AD-CAM-R` via `ZCU-FR` / `ZCU-RL` / `ZCU-RR` and `ECU-AD-SF`, time-aligned to `IEEE 802.1AS` gPTP; (2) validate E2E Profile 5 CRC/counter, capability vector, calibration hash and sensor health; (3) transform objects into the vehicle-coordinate BSIS monitoring corridor and apply moving-object / relative-velocity / lateral-separation gates; (4) debounce true occupancies and suppress known stationary false-positive classes; (5) publish a warning request to `HPC-COCKPIT` HMI telltale and a warning-status/degradation signal to `ECU-AD-DC`, with DTC/DID diagnostics.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-BSM` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / emergency steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — BSM is advisory only; emergency functions stay in `ECU-AD-CA` / `ECU-AD-CTRL` | No actuation path exists from BSM; a BSM fault can never command braking or steering |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Corner radars and rear/side cameras terminate at `ZCU-FR` / `ZCU-RL` / `ZCU-RR`** | Minimises analogue loss and harness length; ZCU supplies eFuse power and capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-B vECU partition** | Shares 802.1AS timebase, `WorldModel` DDS topic and cross-corner zone evaluation |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable to BSM** | BSM is an ASIL-B information function; advisory warnings are not part of the MRM path |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at ISO 23150 / AUTOSAR `ara::adi::sensoritf`** | Corner radar and rear camera SEooC assumptions stay in their front-end partitions |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` ASIL-B vECU partition; corner radar and rear/side camera front-ends at `ZCU-FR` / `ZCU-RL` / `ZCU-RR` | Baseline catalogue |
| **SoC class** | ADAS SoC with corner-radar interface and TSN MAC *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS + SOME/IP, `ara::adi::sensoritf`, `ara::diag`/UDS over DoIP); CAN FD warning/status bus with AUTOSAR E2E Profile 5 and SecOC; IEEE 802.1AS gPTP, 802.1Qbv, 802.1CB, MACsec on TSN backbone | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-BSM` vECU share of `HPC-ADAS`: 2–5 W *(illustrative)* within 45 W cruise / 250 W peak HPC envelope *(illustrative)*; corner radar module 2–4 W each *(illustrative)* | *(illustrative)* |
| **Memory / compute** | Static allocation for zone occupancy buffers and object lists; no heap in ASIL-B runnables; <=60 % steady-state CPU reservation for FFI *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for warning correctness (no false-negative for in-corridor bicycles and no hazardous false warning) pending OEM HARA; ISO 21448:2022 SOTIF analysis for stationary-object false alarms and adverse weather | *(illustrative)* |
| **Timing** | Corner-radar object cycle 20 ms TX, 60 ms timeout, 3-cycle debounce *(illustrative)*; rear camera 30–60 fps, 100 ms frame timeout, 3-frame debounce *(illustrative)*; warning latency <=150 ms *(assumption, UN R151 1.4 s pre-collision lead time applies at <=5 km/h vehicle speed)* | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: left/right corner radar with visual BSIS telltale *(assumption)* · `VAR-PSUV-001`: corner radar + rear camera cross-traffic confirmation and near-front-wheel zone *(assumption)* · `VAR-CVAN-001`: UN R151 Amd.1 BSIS bicycle corridor as primary homologation envelope *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-BSM-001`, `HWE-BSM-001`, `REQ-BSM-IF-001`, `REQ-BSM-SAF-001`):

```mermaid
flowchart LR
  CR["Corner radar ECU-AD-FR via ZCU-FR RL RR"] -->|"ISO 23150 radar objects"| SF["ECU-AD-SF world model"]
  CAM["ECU-AD-CAM-R rear and side cameras"] -->|"ISO 23150 camera objects"| SF
  SF -->|"Surround objects and gPTP stamp"| ZO["SWC-AD-BSM-ZONEOCC"]
  VD["Ego speed yaw rate and steering angle"] -->|"VehicleDynamics DDS"| DB["SWC-AD-BSM-DEBOUNCE"]
  ZO --> DB
  DB --> WT["SWC-AD-BSM-WARNTX"]
  WT -->|"Warning request and status"| HMI["HPC-COCKPIT visual and tactile HMI"]
  WT -->|"BSMStatus and degradation"| DC["ECU-AD-DC"]
  HL["SWC-AD-BSM-HEALTH"] -->|"Sensor health and calibration valid"| DB
  HL -->|"UDS over DoIP"| DEM["ECU-SY-DEM and tester"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] -->|"802.1AS timebase"| SF
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-BSM-SAF-002`, `REQ-BSM-SAF-004`):

```mermaid
flowchart TD
  A["Corner radar and rear camera objects"] --> B{"G2 analogue or RF front-end?"}
  B -->|"yes"| B1["Terminate sensors at ZCU-FR RL RR"]
  B -->|"no"| C{"G3 cross-zone occupancy compute?"}
  C -->|"yes"| C1["Host ECU-AD-BSM on HPC-ADAS ASIL-B partition"]
  C -->|"no"| D["Return to sensor-rim allocation"]
  C1 --> E{"G1 or G4 actuation supervisor required?"}
  E -->|"yes"| E1["Not applicable: BSM is advisory only, no actuation"]
  E -->|"no"| F{"G5 certified sensor front-end?"}
  E1 --> F
  F -->|"yes"| F1["Integrate via ISO 23150 and ara::adi::sensoritf"]
  F -->|"no"| G["Evaluate UN R151 Amd.1 corridor occupancy"]
  F1 --> G
  G --> H{"Moving-object gate, false-positive filter, E2E and health all OK?"}
  H -->|"yes"| I["Debounce and publish HMI warning"]
  H -->|"no"| J["Suppress warning and report U1A13 or U1A60"]
```

---
