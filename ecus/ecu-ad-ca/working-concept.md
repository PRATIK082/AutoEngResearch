# ECU-AD-CA Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ca.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-CA` is the **fail-independent collision-avoidance evaluator and redundant safety channel** to `ECU-CH-CA`, hosted across an `HPC-ADAS` primary partition and the independent lockstep safety MCU on `SAFETY-ISLAND`. It re-evaluates the primary AEBS decision from `ECU-AD-RC` / `ECU-AD-SF` / `ECU-AD-PLN` using a deliberately diverse, simpler TTC/trajectory model, checks the resulting deceleration and emergency-steering requests against vehicle dynamics and UN R152 AEBS envelopes, and forwards only validated E2E-protected CAN FD requests to `ECU-CH-CA`, `ECU-CH-ESC`, `ECU-CH-BBW` and `ECU-CH-EPS`. D2/D1 remain the **physical actuation authority**; `ECU-AD-CA` can veto, cap or cancel a request but cannot bypass D2 brake/steer diagnostics. It also implements the safety side of the UN R152 AEBS / ADS mutual-exclusion interlock coordinated with `ECU-AD-DC`: AEBS is deactivated while an ADS feature is active and automatically reactivated upon ADS deactivation.

Working principle in one cycle: (1) ingest the primary front-object/time-to-collision decision plus ISO 23150-20 derived sensor-health bits through the isolated HPC-to-island bridge; (2) `CA-IndependentEval` recomputes a diverse minimum-time-to-collision and required deceleration on the lockstep safety MCU; (3) `CA-DecelCheck` and `CA-SteerCheck` bound the request against brake/steer envelopes, road friction and UN R152 M1/N1 scenario applicability; (4) `CA-Watchdog` applies the dual-inverted safety enable, lockstep comparison, independent-supply supervision, AEBS/ADS interlock state and E2E Profile 5 + SecOC CAN FD protection; (5) on channel disagreement, watchdog expiry, lockstep fault or supply loss, drive the safe state (cancel or cap request, fault-report to `ECU-SY-DEM` / `ECU-SY-EDR`, and request MRM/fail-silent via `ECU-AD-CTRL` where L3 ADS is active).

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-CA` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Primary placement: `SAFETY-ISLAND` lockstep safety MCU** (`USER-18`, G1, G4) | Survives a single HPC SoC compute, memory or hypervisor fault; independent CAN FD to D2 |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **No RF/analogue termination here** — `ECU-AD-FR` / `ECU-AD-CAM-F` stay at `ZCU-FL` | `ECU-AD-CA` consumes validated object/decision data, not raw sensor links |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **HPC mirror partition only** — comparison input producer, never sole decider | The independent evaluator must not share the primary compute's fault domain |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Shared G1/G4 core** — `ECU-AD-CA` + `ECU-AD-CTRL` on `SAFETY-ISLAND` | Dual-compute diversity, independent power/clock and separate MRM path |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at HPC-to-island bridge and ISO 23150-20 derived health** | Sensory SEooC assumptions stay upstream; `ECU-AD-CA` validates decisions, not sensor algorithms |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` + independent `SAFETY-ISLAND` lockstep safety MCU; direct CAN FD to `ECU-CH-CA` / `ECU-CH-ESC` / `ECU-CH-EPS` | Baseline catalogue |
| **SoC class** | Lockstep ASIL-D safety MCU with separate clock/PLL, independent SRAM/flash and HSM, bridged to ADAS SoC *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE / safe RTE on `SAFETY-ISLAND` (CAN FD E2E Profile 5, SecOC, Dem/Dcm/NvM, UDS over DoIP via gateway); Adaptive `ara::com` on HPC mirror partition; separate safety power supply and watchdog | Baseline + standard mapping |
| **Power / thermal** | Safety island 3 W cruise / 8 W peak *(illustrative)*; 10 s independent supply hold-up after main supply loss *(assumption)*; safety MCU clock never DVFS-throttled | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static object/TTC arrays with compile-time caps; lockstep Core 0/Core 1 cycle-by-cycle compare; no heap, no dynamic allocation; WCET measured at worst-case voltage/temperature *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-D *(illustrative)* safety goal allocation decomposed across HPC primary path and `SAFETY-ISLAND` evaluator per ISO 26262-9:2018 Clause 5 / Figure 2 *(illustrative decomposition tuple pending OEM HARA)*; dependent-failure analysis (DFA) and FFI evidence required | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: UN R152 M1 AEBS rear-end/pedestrian/cyclist channel, brake-only authority *(assumption)* · `VAR-PSUV-001`: brake + emergency-steer plausibility and L3 ADS interlock with `ECU-AD-CTRL` *(assumption)* · `VAR-CVAN-001`: N1 heavy-vehicle braking envelope and longer stopping-distance profile *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-CA-001`, `HWE-CA-001`, `REQ-CA-IF-001`, `REQ-CA-SAF-001`):

```mermaid
flowchart LR
  RC["ECU-AD-RC front-object list"] --> SF["ECU-AD-SF world model"]
  SF -->|"Primary TTC and object decision"| HPC["HPC-ADAS CA mirror partition"]
  HPC -->|"Isolated bridge with E2E and health"| EVAL["CA-IndependentEval SAFETY-ISLAND"]
  DC["ECU-AD-DC AEBS ADS interlock state"] --> WD["CA-Watchdog"]
  PWR["Independent safety supply and clock"] --> WD
  EVAL --> DEC["CA-DecelCheck"]
  EVAL --> STR["CA-SteerCheck"]
  DEC --> WD
  STR --> WD
  WD -->|"Dual-inverted enable and CAN FD E2E Profile 5"| CHCA["ECU-CH-CA and ECU-CH-ESC"]
  WD -->|"Steer plausibility gate"| EPS["ECU-CH-EPS"]
  WD -->|"Veto disagreement and MRM request"| CTRL["ECU-AD-CTRL"]
  WD -->|"Pre-event snapshot"| DEM["ECU-SY-DEM and ECU-SY-EDR"]
```

Diagram D2 — Independent-evaluation and fail-safe decision (traces `G1`–`G5`, `REQ-CA-SAF-002`, `REQ-CA-FUN-004`):

```mermaid
flowchart TD
  A["Primary AEBS or steer decision received"] --> B{"G1 independent supply clock and lockstep OK?"}
  B -->|"no"| Z["Cancel request and set U1A80 DTC"]
  B -->|"yes"| C{"G4 AEBS active and ADS interlock permits?"}
  C -->|"no"| Z
  C -->|"yes"| D["CA-IndependentEval diverse TTC recomputation"]
  D --> E{"Primary and independent verdict agree within bound?"}
  E -->|"no"| Y["Veto request and report U1A1A channel disagreement"]
  E -->|"yes"| F{"Decel and steer within vehicle envelope?"}
  F -->|"no"| Y
  F -->|"yes"| G{"E2E Profile 5 and SecOC CAN FD OK?"}
  G -->|"no"| Z
  G -->|"yes"| H["Dual-inverted enable and forward validated request"]
  Y --> W["Safe state: cancel or cap and request MRM if L3 active"]
```

---
