# ECU-AD-CTRL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ctrl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ctrl.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-CTRL` is the **fail-operational vehicle-control and request-firewall virtual ECU** for L3/L4 automated driving supervision. It does not own brake or steering motors: it gates every motion request emitted by `ECU-AD-PLN`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-PA` and `ECU-AD-CA`, checks it against vehicle dynamics and actuator envelopes on an independent lockstep safety MCU, and forwards only validated requests to D2 (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`) and D1 (`ECU-PT-VCU`) over E2E-protected CAN FD. On disagreement, ODD exit, map staleness, timebase failure or safety-island supply loss, it executes a **minimum-risk manoeuvre (MRM)** or cancels the request (fail-silent on the L2/AEB path), with hazard warning lamps and a restart lock per UN R157 Rev.1 (01 series). It is a *virtual ECU partition* split across `HPC-ADAS` and `SAFETY-ISLAND`, not a separate metal box.

Working principle in one cycle: (1) receive primary motion requests and ISO 34503:2023 ODD status over DDS with gPTP capture stamps; (2) validate E2E Profile 5 CRC/counter plus an explicit reception-timeout owner because E2E provides detection only; (3) run the independent evaluator on the lockstep safety MCU with separate power, clock and CAN FD transceiver, checking decel/steer limits, plausibility against ego dynamics and dual-inverted safety-enable words; (4) either publish the E2E/SecOC-protected CAN FD motion request or transition to MRM / fail-silent; (5) on severe failure aim for MRM deceleration <=4.0 m/s^2 *(standard aim from UN R157 Rev.1; exception for haptic warning or severe failure)*, activate hazard lamps at MRM start, bring the vehicle to standstill, and lock reactivation until a new engine start/run cycle. AEBS is deactivated while an ADS feature is active and automatically reactivated on ADS deactivation, following UN R152 Supplement 6 to the 02 series paras 5.4.4.1–5.4.4.3 *(adopted June 2026, entry into force pending)*.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-CTRL` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Primary host of G1** — `CTRL-DualInvertEnable` and independent evaluator run on `SAFETY-ISLAND` | Single HPC SoC fault cannot issue an unintended decel or steer request; independent unswitched supply and clock preserve the safe path |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Not hosted here** — sensor termination stays at `ZCU-*` | `ECU-AD-CTRL` consumes only integrity-checked digital DDS/CAN FD inputs |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Primary request firewall on `HPC-ADAS` ASIL-D partition** | Needs low-latency access to `ECU-AD-PLN` trajectory and `ECU-AD-MAP` ODD attributes |
| **G4** | Split L3/L4 fail-operational functions across primary HPC partition and independent safety-island supervisor | **G4 split realised here** — primary partition computes demand, safety island verifies and owns the final enable | Dual-compute diversity and ISO 26262-9:2018 Clause 5 / Table 1 decomposition *(illustrative tuple pending HARA)* |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Upstream boundary only** — sensor SEooC assumptions are consumed via `ara::adi::sensoritf` health signals | No supplier algorithm executes inside the control firewall |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` ASIL-D virtual ECU partition plus `SAFETY-ISLAND` independent lockstep safety MCU | Baseline catalogue |
| **SoC class** | ADAS SoC with hypervisor-isolated ASIL-D partition and separate lockstep safety MCU, independent clock, HSM, dedicated CAN FD transceiver *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS, SOME/IP, `ara::log`, `ara::diag` over DoIP) on `HPC-ADAS`; AUTOSAR Classic RTE / VFB and `Dem`/`Dcm` on `SAFETY-ISLAND`; CAN FD E2E Profile 5 + SecOC, 802.1AS gPTP, 802.1Qbv, MACsec | Baseline + standard mapping |
| **Power / thermal** | Independent unswitched safety branch with 10 s hold-up *(assumption)*; control partition 8–18 W cruise *(illustrative)*; full HPC 120–250 W peak *(illustrative)*; safety MCU reserve is never thermally throttled | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static allocation for firewall runnables, dual-inverted enable words in lockstep-compared RAM, <=60 % steady-state primary compute reservation *(assumption)*; no dynamic allocation in safety path | *(assumption)* |
| **Safety target** | ASIL-D *(illustrative)* for `SG-AD-001` unintended deceleration/steering; ISO 26262-9:2018 Clause 5 decomposition with independent safety-island evaluator *(illustrative tuple pending OEM HARA)*; ISO 21448:2022 SOTIF for ODD/map-staleness trigger conditions | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: L2 emergency-control firewall, fail-silent, no MRM *(assumption)* · `VAR-PSUV-001`: full L3 fail-operational dual-channel firewall with UN R157 MRM *(assumption)* · `VAR-CVAN-001`: heavier-vehicle deceleration and steering envelopes with wider BSIS/AEBS interlock *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-CTRL-IF-001`, `REQ-CTRL-SAF-001`):

```mermaid
flowchart LR
  PLN["ECU-AD-PLN and ECU-AD-LKA requests"] --> FW["CTRL-RequestFirewall HPC-ADAS"]
  ACC["ECU-AD-ACC and ECU-AD-PA requests"] --> FW
  MAP["ECU-AD-MAP ODD and map staleness"] --> MRM["CTRL-MRM"]
  SF["ECU-AD-SF world model and health"] --> FW
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> FW
  FW --> EN["CTRL-DualInvertEnable on SAFETY-ISLAND"]
  EN --> E2E["CTRL-E2ETx CAN FD E2E Profile 5"]
  MRM --> EN
  E2E --> D2["ECU-CH-ESC and ECU-CH-EPS and ECU-CH-BBW"]
  E2E --> D1["ECU-PT-VCU torque arbitration"]
  PWR["ECU-EN-EFUSE independent supply"] --> EN
  EN --> DEM["ECU-SY-DEM and EDR trigger"]
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`, `G4`, `REQ-CTRL-SAF-002`, `REQ-CTRL-SAF-005`):

```mermaid
flowchart TD
  A["Motion request from primary HPC partition"] --> B{"G1 independent evaluator available?"}
  B -->|"no"| Z["Cancel request and fail-silent"]
  B -->|"yes"| C{"G4 dual-channel verdict agrees?"}
  C -->|"no"| D{"L3 active inside ODD?"}
  C -->|"yes"| E{"E2E CRC counter and timeout OK?"}
  E -->|"no"| D
  E -->|"yes"| F{"ODD and map freshness valid?"}
  F -->|"no"| D
  F -->|"yes"| G["Publish E2E Profile 5 CAN FD request"]
  D -->|"yes"| H["CTRL-MRM controlled stop and hazard lamps"]
  D -->|"no"| Z
  H --> I{"Standstill reached?"}
  I -->|"yes"| J["Deactivate MRM and hold restart lock"]
  I -->|"no"| H
```

---
