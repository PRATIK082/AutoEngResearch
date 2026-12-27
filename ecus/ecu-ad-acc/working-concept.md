# ECU-AD-ACC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-ACC` regulates target headway and speed profile against the lead object, speed-limit input and driver setpoint, emitting longitudinal torque and deceleration **requests** inside the D2 actuator envelope (`ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-CH-BBW`). It holds **no direct actuation authority**: all requests pass through `SAFETY-ISLAND` (`ECU-AD-CTRL` / `ECU-AD-CA`) and D2 arbitration against driver pedal input, stability and diagnostics. Safety intent derives from `SG-AD-001` (no unintended deceleration or acceleration); emergency braking remains with the independent `ECU-AD-CA` / AEBS path, with UN R152 AEBS envelopes (G13) defining the minimum collision-mitigation context that ACC must never mask. SOTIF intent derives from ISO 21448:2022 for cut-in/cut-out, stationary vehicle occlusion, glare, low-reflectivity targets and adverse weather.

Working principle in one cycle: (1) ingest `WorldModel` lead-object tracks from `ECU-AD-SF` / `ECU-AD-RC`, `SpeedLimit` from `ECU-AD-TSR` / `ECU-AD-MAP`, ego speed and driver setpoint, all time-aligned to the `IEEE 802.1AS` gPTP domain clock; (2) validate ISO 23150-1/-2/-11:2026 semantics, E2E Profile 5 CRC/counter, liveliness and signed calibration; (3) select the lead object using lane corridor and time-to-collision gating, then compute a time-gap headway target and a smooth speed/acceleration profile; (4) arbitrate against setpoint, speed limit, AEBS/ADS mode interlock and driver pedal override; (5) emit E2E/SecOC-protected CAN FD requests at 10 ms *(illustrative)* through `SAFETY-ISLAND`, or cancel on any fault.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-ACC` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / emergency steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **AEBS and emergency deceleration supervision stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND`** | `ECU-AD-ACC` is a comfort/longitudinal request producer; an independent channel checks envelope and can override with AEBS |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Front radar/camera front-ends stay at `ZCU-FL`** (`ECU-AD-FR`, `ECU-AD-CAM-F`); `ECU-AD-ACC` consumes digital object streams only | Minimises analogue loss and harness length; `ZCU-FL` supplies eFuse power and capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-D vECU partition** | Shares 802.1AS timebase, `WorldModel` DDS topic and speed-limit services next to `ECU-AD-SF` and `ECU-AD-PLN` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Shared**: primary request on `HPC-ADAS`; independent longitudinal envelope and emergency-brake arbitration in `SAFETY-ISLAND` | Single SoC compute/memory fault cannot silently freeze a stale throttle or deceleration request |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at ISO 23150 / AUTOSAR `ara::adi::sensoritf`** | `ECU-AD-FR` / `ECU-AD-CAM-F` retain sensor SEooC assumptions; `ECU-AD-ACC` integrates at the standardised logical interface |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` ASIL-D vECU partition; independent request firewall on `SAFETY-ISLAND`; front sensor termination at `ZCU-FL` | Baseline catalogue |
| **SoC class** | ADAS SoC with lockstep safety MCU companion and TSN MAC *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS + SOME/IP, `ara::adi::sensoritf`, `ara::diag`/UDS over DoIP); CAN FD to `ECU-PT-VCU` / `ECU-CH-ESC` with E2E Profile 5 and SecOC; IEEE 802.1AS gPTP, 802.1Qbv, 802.1CB, MACsec on TSN backbone | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-ACC` vECU share of `HPC-ADAS`: 2–6 W *(illustrative)* within 45 W cruise / 250 W peak HPC envelope *(illustrative)*; safety island 3 W cruise / 8 W peak *(illustrative)*, 10 s hold-up storage *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static allocation for safety runnables, fixed-size lead-object candidate table; <=60 % steady-state CPU reservation for FFI under DVFS and thermal derate *(assumption)*; no heap in ASIL-D path | *(assumption)* |
| **Safety target** | ASIL-D *(illustrative)* for unintended acceleration/deceleration prevention, decomposed with `SAFETY-ISLAND` per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative tuple pending OEM HARA)*; SOTIF argument per ISO 21448:2022 | *(illustrative)* |
| **FTTI / timing** | End-to-end braking chain 100–150 ms *(illustrative)* with ASIL-D supervisor sub-chain <20 ms *(illustrative)*; motion-request CAN FD TX 10 ms, 30 ms reception timeout, 3-cycle debounce *(illustrative)* | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: L2 ACC stop-and-go with regen-aware deceleration *(assumption)* · `VAR-PSUV-001`: full speed-range ACC with map speed-limit preview and L3 ODD interlock *(assumption)* · `VAR-CVAN-001`: heavier-vehicle headway and longer stopping-distance calibration *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-ACC-001`, `HWE-ACC-001`, `REQ-ACC-IF-001`, `REQ-ACC-SAF-001`):

```mermaid
flowchart LR
  RDR["ECU-AD-FR and ECU-AD-CAM-F via ZCU-FL"] -->|"ISO 23150 front objects"| RC["ECU-AD-RC"]
  RC -->|"FrontObjectList DDS"| SF["ECU-AD-SF world model"]
  TSR["ECU-AD-TSR and ECU-AD-MAP"] -->|"SpeedLimit and MapAttributes"| SP["SWC-AD-ACC-SPEEDPROFILE"]
  SF -->|"WorldModel lead tracks and gPTP stamp"| HW["SWC-AD-ACC-HEADWAY"]
  VCU["ECU-PT-VCU and ECU-CH-ESC"] -->|"Ego speed and actuator capability"| ARB["SWC-AD-ACC-ARBITER"]
  DRV["Driver setpoint and pedal state"] -->|"SOME/IP and CAN FD"| ARB
  HW --> SP
  SP --> ARB
  ARB --> RQ["SWC-AD-ACC-REQTX"]
  RQ -->|"E2E Profile 5 and SecOC CAN FD"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"Checked torque or decel request"| ACT["ECU-PT-VCU and ECU-CH-ESC"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] -->|"802.1AS timebase"| SF
  RQ -->|"UDS over DoIP"| DEM["ECU-SY-DEM and tester"]
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-ACC-SAF-002`, `REQ-ACC-SAF-004`):

```mermaid
flowchart TD
  A["Lead object and speed-limit input at HPC-ADAS"] --> B{"G2 analogue or RF front-end?"}
  B -->|"yes"| B1["Keep front radar and camera at ZCU-FL"]
  B -->|"no"| C{"G3 cross-zone headway and speed profile compute?"}
  C -->|"yes"| C1["Host ECU-AD-ACC on HPC-ADAS ASIL-D partition"]
  C -->|"no"| D["Return to sensor-rim allocation"]
  C1 --> E{"G1 and G4 independent deceleration supervisor required?"}
  E -->|"yes"| E1["Check request and AEBS priority in SAFETY-ISLAND"]
  E -->|"no"| F{"G5 certified sensor front-end?"}
  E1 --> F
  F -->|"yes"| F1["Integrate via ISO 23150 and ara::adi::sensoritf"]
  F -->|"no"| G["Compute bounded longitudinal request"]
  F1 --> G
  G --> H{"Lead track, E2E, timebase, mode, override and envelope all OK?"}
  H -->|"yes"| I["Publish bounded longitudinal request"]
  H -->|"no"| J["Fail-silent cancellation, U1A12 DTC and driver takeover notice"]
```

---
