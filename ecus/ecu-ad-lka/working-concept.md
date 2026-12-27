# ECU-AD-LKA Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-LKA` computes a bounded lane-centring torque or angle **request** from the fused lane model and vehicle dynamics, and forwards it to `ECU-CH-EPS` through the `SAFETY-ISLAND` request firewall (`ECU-AD-CTRL` / `ECU-AD-CA`). It holds **no direct actuation authority**: `ECU-CH-EPS` arbitrates against driver torque, stability and its own diagnostics. Driver override detected by `ECU-BD-COL` always takes priority and immediately suppresses the LKA request. Functional safety intent derives from `SG-AD-001` (no unintended steering request); SOTIF intent derives from ISO 21448:2022 for faded, occluded, snow-covered or glare-degraded lane markings with no E/E fault present.

Working principle in one cycle: (1) ingest time-aligned `WorldModel` lane-boundary and ego-pose data from `ECU-AD-SF` and `ECU-AD-MAP`, stamped against the `IEEE 802.1AS` gPTP domain clock; (2) check ISO 23150-1/-2/-20:2026 semantic validity, E2E Profile 5 CRC/counter, liveliness and calibration hash; (3) fit a bounded cubic-polynomial lane centre path with confidence and curvature limits; (4) compute a feed-forward + feedback steering request clamped to the OEM-calibrated actuator and lateral-acceleration envelope *(illustrative: <=2.0 m/s^2 and <=2.5 Nm on straight dry roads)*; (5) gate the request on driver-override, hands-on/attention state, safe-state rules and independent supervisor agreement before emitting an E2E-protected CAN FD frame at 10 ms *(illustrative)*.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-LKA` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / emergency steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Supervisor stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND`** | `ECU-AD-LKA` is a request producer; an independent channel checks envelope and driver-override before `ECU-CH-EPS` sees any steering request |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Sensor front-ends stay at `ZCU-FL` / `ZCU-RL`** (`ECU-AD-CAM-F`, `ECU-AD-CAM-R`); `ECU-AD-LKA` consumes Ethernet digital lane features only | Minimises analogue loss and harness length; `ZCU-*` supplies eFuse power and hardware capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-D vECU partition** | Shares 802.1AS timebase, `WorldModel` DDS topic and lane/path compute next to `ECU-AD-SF` and `ECU-AD-PLN` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Shared**: primary request on `HPC-ADAS`; safety envelope and cancellation path in `SAFETY-ISLAND` | Single SoC compute/memory fault cannot silently freeze a stale steering torque request |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at ISO 23150 / AUTOSAR `ara::adi::sensoritf`** | Camera/lane-feature SEooC assumptions remain in `ECU-AD-CAM-F`; `ECU-AD-LKA` integrates through the standardised logical interface |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` ASIL-D vECU partition; independent request firewall on `SAFETY-ISLAND`; lane-feature termination at `ZCU-FL` / `ZCU-RL` | Baseline catalogue |
| **SoC class** | ADAS SoC with lockstep safety MCU companion and TSN MAC *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS + SOME/IP, `ara::adi::sensoritf`, `ara::diag`/UDS over DoIP); CAN FD EPS gateway with AUTOSAR E2E Profile 5 and SecOC; IEEE 802.1AS gPTP, 802.1Qbv, 802.1CB, MACsec on TSN backbone; Classic AUTOSAR RTE/CAN FD supervision on safety MCU | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-LKA` vECU share of `HPC-ADAS`: 3–8 W *(illustrative)* within 45 W cruise / 250 W peak HPC envelope *(illustrative)*; safety island 3 W cruise / 8 W peak *(illustrative)*, with 10 s hold-up storage *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static allocation for safety runnables, fixed-size lane polynomial and track arrays; <=60 % steady-state CPU reservation to preserve FFI under DVFS and thermal derate *(assumption)*; no heap in ASIL-D path | *(assumption)* |
| **Safety target** | ASIL-D *(illustrative)* for unintended steering request prevention, decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative tuple pending OEM HARA)*; SOTIF argument per ISO 21448:2022 | *(illustrative)* |
| **FTTI / timing** | End-to-end steering chain 100–150 ms *(illustrative)* with ASIL-D supervisor sub-chain <20 ms *(illustrative)*; motion-request CAN FD TX 10 ms, 30 ms reception timeout, 3-cycle debounce *(illustrative)* | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: L2 lane-keeping assist with torque limited request, driver override on *(assumption)* · `VAR-PSUV-001`: lane centring with map-supported boundary hold and L3 ODD interlock *(assumption)* · `VAR-CVAN-001`: wider-vehicle tracking corridor and reduced maximum lateral acceleration *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-LKA-001`, `HWE-LKA-001`, `REQ-LKA-IF-001`, `REQ-LKA-SAF-001`):

```mermaid
flowchart LR
  CAM["ECU-AD-CAM-F and ECU-AD-CAM-R via ZCU-FL RL"] -->|"ISO 23150 road and lane features"| SF["ECU-AD-SF world model"]
  MAP["ECU-AD-MAP pose and map lane attributes"] -->|"MapAttributes DDS"| SF
  SF -->|"WorldModel lane boundaries and gPTP stamp"| LP["SWC-AD-LKA-LANEPATH"]
  COL["ECU-BD-COL steering column driver torque"] -->|"DriverOverride CAN FD"| OG["SWC-AD-LKA-OVERRIDEGATE"]
  DC["ECU-AD-DC mode arbitration"] -->|"ActiveMode and ODDStatus"| OG
  LP --> TL["SWC-AD-LKA-TORQUELIMIT"]
  TL --> OG
  OG --> RQ["SWC-AD-LKA-REQTX"]
  RQ -->|"E2E Profile 5 and SecOC CAN FD"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"Plausible request or cancel"| EPS["ECU-CH-EPS"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] -->|"802.1AS timebase"| SF
  PWR["ECU-EN-EFUSE and cooling"] -->|"Independent safety supply and derate gate"| ISL
  RQ -->|"UDS over DoIP"| DEM["ECU-SY-DEM and tester"]
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-LKA-SAF-002`, `REQ-LKA-SAF-004`):

```mermaid
flowchart TD
  A["Lane features and WorldModel at HPC-ADAS"] --> B{"G2 analogue or RF front-end?"}
  B -->|"yes"| B1["Keep camera sensing at ZCU-FL and ZCU-RL"]
  B -->|"no"| C{"G3 cross-zone lane and path compute?"}
  C -->|"yes"| C1["Host ECU-AD-LKA on HPC-ADAS ASIL-D partition"]
  C -->|"no"| D["Return to sensor-rim allocation"]
  C1 --> E{"G1 and G4 independent supervisor required?"}
  E -->|"yes"| E1["Check request in SAFETY-ISLAND before EPS"]
  E -->|"no"| F{"G5 certified sensor front-end?"}
  E1 --> F
  F -->|"yes"| F1["Integrate via ISO 23150 and ara::adi::sensoritf"]
  F -->|"no"| G["Compute bounded lane-centring request"]
  F1 --> G
  G --> H{"Lane confidence, E2E, timebase, override and envelope all OK?"}
  H -->|"yes"| I["Publish bounded EPS request"]
  H -->|"no"| J["Fail-silent cancellation, LKA_SUPPRESSED DTC and HMI notice"]
```

---
