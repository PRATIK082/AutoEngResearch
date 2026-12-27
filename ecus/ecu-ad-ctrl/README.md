# ECU-AD-CTRL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ctrl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ctrl.md).

# ECU-AD-CTRL — ADS Vehicle Control / Fail-Operational vECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-CTRL` (ADS Vehicle Control / Fail-Operational vECU, `DERIVED`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-CTRL-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-001`, `UC-AD-002`, `UC-AD-005`, `UC-AD-006`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-CTRL-001` | Gate AEB braking request from `ECU-AD-CA` to `ECU-CH-CA` / `ECU-CH-BBW` | `UC-AD-001` | Ignition on, lockstep safety MCU healthy, gPTP locked | Validated decel request within actuator envelope in <20 ms *(illustrative)* | E2E error or evaluator mismatch -> request cancellation, `U1A21`, `ECU-CH-ESC` retains driver control |
| `UC-CTRL-002` | Regulate ACC longitudinal request and prevent conflicting torque demand | `UC-AD-002` | `ECU-AD-ACC` active, valid ego speed, VCU arbitration OK | Single arbrated decel/accel demand over CAN FD | Conflicting primary requests or timeout -> cancel ACC, report `U1A31` |
| `UC-CTRL-003` | Gate low-speed automated parking steering/brake requests | `UC-AD-005` | `ECU-AD-PA` active, USS corridor valid, speed <=15 km/h *(illustrative)* | Enveloped low-speed request to EPS/BBW | Corridor violation or supervisor mismatch -> emergency stop and parking inhibit |
| `UC-CTRL-004` | Suppress AEBS during active ADS and auto-reactivate on ADS deactivation | `UC-AD-006` | `VAR-PSUV-001`, UN R152 Supp 6 behaviour enabled *(assumption)* | AEBS path deactivated while ADS active; reactivated cleanly on exit | Interlock state mismatch -> ADS exit, `U1A32`, fail-silent |
| `UC-CTRL-005` | Execute UN R157 Rev.1 MRM on ODD exit, map staleness or severe compute failure | `UC-AD-010` | L3 ADS active inside ISO 34503 ODD, driver availability tracked | Transition demand, then controlled stop <=4.0 m/s^2 aim, hazard lamps, restart lock | Independent supply loss or brake envelope violation -> minimum-risk stop on D2 redundant channel |
| `UC-CTRL-006` | Cold start, lockstep self-test, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | Lockstep compare OK, dual-inverted enable asserted, DoIP reachable | Boot mismatch or rollback -> retain golden slot, fail-silent, `U1A35` |

Diagram D3 — Use-case to SWC allocation (traces all `UC-CTRL-*` and `REQ-CTRL-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-CTRL-001 AEB gate"] --> S1["CTRL-RequestFirewall"]
  U2["UC-CTRL-002 ACC arbitration"] --> S1
  U3["UC-CTRL-003 parking gate"] --> S1
  U4["UC-CTRL-004 AEBS ADS interlock"] --> S4["CTRL-MRM"]
  U5["UC-CTRL-005 MRM on ODD exit"] --> S4
  U6["UC-CTRL-006 boot and OTA"] --> S2["CTRL-DualInvertEnable"]
  S1 --> S2
  S4 --> S2
  S2 --> S3["CTRL-E2ETx"]
  S3 --> OUT["D2 and D1 actuators and EDR"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-CTRL-<TYPE>-NNN` and trace back to canonical `ECU-AD-CTRL` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-FUN-001` | `ECU-AD-CTRL` shall validate every primary brake, steer and torque request against actuator envelope and vehicle-dynamics plausibility before forwarding to D2/D1. | ASIL-D *(illustrative)* / P1 | `UTP-CTRL-001`, `ITP-CTRL-003` | `ECU-AD-CTRL`, `REQ-AD-SAF-002`; `UC-CTRL-001` |
| `REQ-CTRL-FUN-002` | `ECU-AD-CTRL` shall implement dual-channel independent evaluation on `SAFETY-ISLAND` and cancel any request on primary/supervisor disagreement. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-004`, `STP-CTRL-003` | `ECU-AD-CTRL`, `REQ-AD-SAF-002`; `UC-CTRL-001` |
| `REQ-CTRL-FUN-003` | `ECU-AD-CTRL` shall deactivate the AEBS activation path during active ADS and reactivate AEBS automatically on ADS deactivation, per UN R152 Supp 6 paras 5.4.4.1–5.4.4.3 *(adopted June 2026, entry into force pending)*. | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-003`, `ITP-CTRL-005` | `ECU-AD-CTRL`, `REQ-AD-FUN-011`; `UC-CTRL-004` |
| `REQ-CTRL-FUN-004` | `ECU-AD-CTRL` shall execute an MRM to standstill with hazard lamps and restart lock on ODD exit, map staleness, severe failure or unresponded transition demand, aiming for deceleration <=4.0 m/s^2 per UN R157 Rev.1 (01 series). | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-004`, `STP-CTRL-006` | `ECU-AD-CTRL`, `REQ-AD-SAF-008`; `UC-CTRL-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-PRF-001` | The independent supervisor sub-chain from request receipt to CAN FD transmission shall complete within 20 ms *(illustrative)* of the 100–150 ms *(illustrative)* end-to-end braking FTTI budget. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-002`, `ITP-CTRL-006` | `REQ-AD-PRF-001`; `UC-CTRL-001` |
| `REQ-CTRL-PRF-002` | Motion-request CAN FD frames shall transmit at 10 ms cycle with a 30 ms reception timeout and 3-cycle debounce *(illustrative)*; the consumer owns the timeout reaction because AUTOSAR E2E provides detection only. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-007`, `UTP-CTRL-002` | `REQ-AD-PRF-004`, `REQ-AD-IF-006`; `UC-CTRL-002` |
| `REQ-CTRL-PRF-003` | On loss of primary compute, the `SAFETY-ISLAND` supply hold-up shall sustain the independent evaluator and CAN FD channel for >=10 s *(assumption)* while executing MRM. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-008` | `REQ-AD-SAF-003`; `UC-CTRL-005` |
| `REQ-CTRL-PRF-004` | gPTP offset discontinuity >1 ms *(assumption)* or capture-to-request timestamp inversion shall veto the affected primary request within 1 cycle *(illustrative)*. | ASIL-D *(illustrative)* / P2 | `ITP-CTRL-008` | `REQ-AD-IF-001`; `UC-CTRL-001` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-SAF-001` | Safety Goal `SG-AD-001`: `ECU-AD-CTRL` shall not issue an unintended deceleration or steering request leading to unreasonable risk; ASIL-D *(illustrative)* decomposition with `ECU-AD-CA` per ISO 26262-9:2018 Clause 5 / Table 1 *(illustrative tuple pending HARA)*. | ASIL-D *(illustrative)* / P1 | `HAZ-CTRL-001`, `ATP-CTRL-001` | `REQ-AD-SAF-001`; `UC-CTRL-001` |
| `REQ-CTRL-SAF-002` | `TSR-CTRL-001`: dual-inverted `enable` / `enable_inv` words, lockstep core compare and independent clock/power shall gate final CAN FD transmission; a single stuck bit shall result in request cancellation. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-003`, `UTP-CTRL-003` | `REQ-AD-SAF-003`; `UC-CTRL-006` |
| `REQ-CTRL-SAF-003` | Functional-safety safe state for L2/AEB/LKA/ACC is request cancellation with driver control retained; for active L3 it is MRM to controlled stop, hazard lamps and restart lock *(assumption pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-002`, `STP-CTRL-006` | `REQ-AD-SAF-005`; `UC-CTRL-005` |
| `REQ-CTRL-SAF-004` | ISO 21448:2022 trigger conditions for map staleness (G8), perception insufficiency and misuse shall drive ISO 34503:2023 ODD exit and ISO 34505:2025 scenario verification; map presence alone confers no ASIL. | ASIL-B *(illustrative)* / P1 | `ATP-CTRL-005`, `STP-CTRL-009` | `REQ-AD-SAF-009`; `UC-CTRL-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-SEC-001` | TARA-driven authentication shall protect motion-request ingress (MACsec on Ethernet backbone, SecOC MAC on CAN FD) and HSM-backed secure boot of both HPC and safety-island images per ISO/SAE 21434:2021 and UN R155 [2025/5]. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-010`, `STP-CTRL-010` | `REQ-AD-SEC-001`; `UC-CTRL-006` |
| `REQ-CTRL-SEC-002` | OTA/RXSWIN updates shall follow UN R156 01 series (in force 2026-06-04) with signed A/B images, rollback to golden slot and preservation of the safety-island image across rollback. | QM / P1 | `ATP-CTRL-006`, `ITP-CTRL-011` | `REQ-AD-SEC-002`; `UC-CTRL-006` |
| `REQ-CTRL-SEC-003` | Diagnostic elevation and calibration writes shall require UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; `0x27` and `0x29` shall not be conflated. | QM / P1 | `ITP-CTRL-012` | `REQ-AD-SEC-004`; `UC-CTRL-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-DIA-001` | `ECU-AD-CTRL` shall report primary/supervisor disagreement, E2E faults, enable-word mismatch and MRM reason via UDS `0x19` DTC `U1A21` and derived codes `U1A31`–`U1A35` *(assumption)* with snapshot. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-013`, `STP-CTRL-011` | `REQ-AD-DIA-001`; `UC-CTRL-005` |
| `REQ-CTRL-DIA-002` | UDS `0x22` DID shall expose dual-channel verdict, gPTP offset, ODD exit reason, MRM state and supervisor supply voltage *(assumption)*; writes via `0x2E` require `0x27` or `0x29`. | QM / P2 | `ITP-CTRL-014` | `REQ-AD-DIA-002`; `UC-CTRL-006` |
| `REQ-CTRL-DIA-003` | UDS `0x31` routine control for envelope calibration and MRM target-stop parameter sets shall verify signed payload and monotonic version before NvM commit. | ASIL-D *(illustrative)* / P2 | `ITP-CTRL-015` | `REQ-AD-DIA-003`; `UC-CTRL-006` |
| `REQ-CTRL-DIA-004` | `ECU-AD-CTRL` shall expose EDR trigger and MRM reason DIDs to `ECU-SY-EDR` and record the last pre-event primary/independent decision hash *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-012` | `REQ-AD-DIA-004`; `UC-CTRL-005` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-CFG-001` | `VAR-CEV-001` shall enable L2 firewall and fail-silent cancellation with MRM disabled *(assumption)*. | QM / P1 | `ATP-CTRL-002` | `REQ-AD-CFG-001`; `UC-CTRL-001` |
| `REQ-CTRL-CFG-002` | `VAR-PSUV-001` shall enable full L3 dual-channel fail-operational firewall, UN R157 MRM and ODD-exit triggers *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-CTRL-004` | `REQ-AD-CFG-002`; `UC-CTRL-005` |
| `REQ-CTRL-CFG-003` | `VAR-CVAN-001` shall load heavier-vehicle decel/steer envelopes, longer stopping-distance margins and AEBS/BSIS interlock parameters *(assumption)*. | ASIL-D *(illustrative)* / P2 | `ATP-CTRL-005` | `REQ-AD-CFG-003`; `UC-CTRL-003` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-IF-001` | Primary motion requests shall arrive over DDS with gPTP timestamp, SI units (m/s^2, Nm, rad), QoS deadline and liveliness; ODD status from `ECU-AD-MAP` shall carry ISO 34503:2023 category attributes. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-001` | `REQ-AD-IF-001`; `UC-CTRL-005` |
| `REQ-CTRL-IF-002` | Outgoing CAN FD motion requests shall use AUTOSAR E2E Profile 5 with counter, CRC-16 and Data ID plus SecOC MAC, 10 ms cycle *(illustrative)*, little-endian byte order. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-002`, `UTP-CTRL-002` | `REQ-AD-IF-003`; `UC-CTRL-001` |
| `REQ-CTRL-IF-003` | Event-triggered SOME/IP or DDS status topics shall have an explicit timeout/liveliness reaction owner; E2E Profile 5 protects periodic data only and provides detection only. | ASIL-D *(illustrative)* / P1 | `ITP-CTRL-008` | `REQ-AD-IF-006`; `UC-CTRL-002` |
| `REQ-CTRL-IF-004` | `ECU-AD-CTRL` shall consume ISO 23150-20:2026 / `ara::adi::sensoritf` `SensorHealthInformationInterface` and `SensorTimeSync` signals from upstream fusion as gating inputs, using package timestamps rather than arrival time. | ASIL-D *(illustrative)* / P2 | `ITP-CTRL-009` | `REQ-AD-IF-001`; `UC-CTRL-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CTRL-ENV-001` | Hardware shall meet UN R10 EMC and ISO 16750 temperature, humidity and mechanical loading for cabin/HPC mounting *(illustrative mounting class)*. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-013` | `REQ-AD-ENV-001`; `UC-CTRL-006` |
| `REQ-CTRL-ENV-002` | Under crank dip or eFuse load-shed, the independent `SAFETY-ISLAND` supply and dedicated CAN FD transceiver shall remain supplied while non-safety HPC loads are shed. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-014` | `REQ-AD-ENV-002`; `UC-CTRL-005` |
| `REQ-CTRL-ENV-003` | Thermal derate shall shed QM inference first; the safety MCU compute and independent enable path shall never be throttled. | ASIL-D *(illustrative)* / P1 | `STP-CTRL-015` | `REQ-AD-ENV-003`; `UC-CTRL-005` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries **Status**: Approved before its paired test plan may verify it, and every **Implements**: directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-CTRL-001` Domain intent | `ECU-AD-CTRL` gates D3 motion requests and executes MRM on ODD exit or severe failure across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-CTRL-001` | Vehicle acceptance of AEB/ACC/ADS control intent | `ECU-AD-CTRL` |
| `SYS.1` | `SYS1-CTRL-001` Vehicle/system requirements | `SG-AD-001` ASIL-D *(illustrative)* allocation, UN R157 Rev.1 MRM aim <=4.0 m/s^2, UN R152 Supp 6 AEBS/ADS interlock, FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals | `ATP-CTRL-002` | Proving-ground and ISO 34505:2025 scenario-catalogue acceptance | `ECU-AD-CTRL`, `REQ-CTRL-SAF-001` |
| `HAZ` | `HAZ-CTRL-001` Hazard analysis and risk assessment | Unintended deceleration, unintended steering, loss of braking on ADS exit; ASIL-D *(illustrative)* pending OEM HARA; SOTIF map-staleness trigger conditions (G8) | SYS.1 / SYS.2 | HARA, FMEA/FTA, SOTIF trigger analysis | `ATP-CTRL-005` | Hazard coverage and trigger-condition scenario sign-off | `REQ-CTRL-SAF-001`, `REQ-CTRL-SAF-004` |
| `SYS.2` | `SYS2-CTRL-001` System allocation and TSR | Split primary firewall on `HPC-ADAS` from independent evaluator on `SAFETY-ISLAND`; `TSR-CTRL-001` dual-channel check and independent supply | SYS.2 / SYS.3 | TSR, system architectural design | `STP-CTRL-001` | System/HIL test of partitioning, FFI, safe state and MRM | `ECU-AD-CTRL`, `REQ-CTRL-SAF-002` |
| `HWE` | `HWE-CTRL-001` Hardware requirements | Lockstep safety MCU, independent power/clock, HSM, dedicated CAN FD transceiver, 10 s hold-up *(assumption)*, UN R10 / ISO 16750 | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-CTRL-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-CTRL` |
| `SWE.1` | `SWE1-CTRL-001` Software requirements / SSR | **Implements**: `SYS2-CTRL-001`, `HWE-CTRL-001`; envelope check, dual-channel verdict, E2E Profile 5 + timeout owner, ISO 34503 ODD/MRM logic | SWE.1 | SSR, software requirements | `ITP-CTRL-001` | Interface, safety-mechanism and diagnostic integration | `REQ-CTRL-FUN-001`, `REQ-CTRL-IF-002` |
| `SWE.2` | `SWE2-CTRL-001` Software architecture | **Implements**: `SWE1-CTRL-001`; four SWCs split between AP DDS/SOME/IP and Classic RTE/CAN FD with partition isolation | SWE.2 | Software architectural design | `ITP-CTRL-002` | SWC integration, scheduling and FFI test | `ECU-AD-CTRL` |
| `SWE.3` | `SWE3-CTRL-001` Module / detailed design | **Implements**: `SWE2-CTRL-001`; bounded envelope checker, dual-inverted enable state machine, E2E guard, MRM deceleration ramp | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-CTRL-001` | Module boundary, disagreement and fault-input unit tests | `ECU-AD-CTRL` |
| `SWE.4` | `SWE4-CTRL-001` Code-level design | **Implements**: `SWE3-CTRL-001`; static allocation, bounded loops, E2E/timestamp guard before actuation, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-CTRL-002` | Static analysis, branch coverage *(assumption: 100 % on ASIL-D guards)*, WCET | `ECU-AD-CTRL` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CTRL-001`..`ATP-CTRL-006` | `DOM-CTRL-001`, `SYS1-CTRL-001`, `HAZ-CTRL-001` | `REQ-CTRL-FUN-*`, `REQ-CTRL-SAF-004`, `REQ-CTRL-CFG-001..003` | `**Status**: Approved` on `SYS.1` and `HAZ` | All `UC-CTRL-001..006` pass; ISO 34505:2025 scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-CTRL-001`..`STP-CTRL-015` | `SYS2-CTRL-001`, `HWE-CTRL-001` | `SYS2-CTRL-001`, `HWE-CTRL-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FFI, independent-supply hold-up and UN R157 MRM verified |
| Integration | `ITP-CTRL-001`..`ITP-CTRL-015` | `SWE1-CTRL-001`, `SWE2-CTRL-001` | `SWE1-CTRL-001`, `SWE2-CTRL-001` | `**Status**: Approved` on `SWE.2` | E2E Profile 5 + SecOC, DDS QoS/liveliness, ODD exit, UDS `0x27`/`0x29`, DoIP verified |
| Unit | `UTP-CTRL-001`..`UTP-CTRL-004` | `SWE3-CTRL-001`, `SWE4-CTRL-001` | `SWE3-CTRL-001`, `SWE4-CTRL-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-CTRL-001` through `UTP-CTRL-002`):

```mermaid
flowchart LR
  D["DOM-CTRL-001"] --> S1["SYS1-CTRL-001"]
  S1 --> HZ["HAZ-CTRL-001"]
  HZ --> S2["SYS2-CTRL-001"]
  S2 --> H["HWE-CTRL-001"]
  H --> W1["SWE1-CTRL-001"]
  W1 --> W2["SWE2-CTRL-001"]
  W2 --> W3["SWE3-CTRL-001"]
  W3 --> W4["SWE4-CTRL-001"]
  A["ATP-CTRL-001"] -.->|"Verifies"| S1
  A -.->|"Verifies"| HZ
  ST["STP-CTRL-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-CTRL-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-CTRL-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `CTRL-RequestFirewall` | Envelope, dynamics and arbitration check on primary motion requests | ASIL-D | `HPC-ADAS` AP + `SAFETY-ISLAND` CP independent evaluator | 10 ms *(illustrative)* | `MotionRequest`, `EgoDynamics`, `ODDStatus`, `TimeStamp_gPTP` | `VerifiedRequest`, `RejectReason`, `DecisionHash` |
| `CTRL-DualInvertEnable` | Dual-inverted enable gate, lockstep compare, independent power/clock supervision | ASIL-D | `SAFETY-ISLAND` CP RTE | 10 ms + event *(illustrative)* | `VerifiedRequest`, `IndependentVerdict`, `SupplyStatus` | `SafetyEnable`, `FaultLatch`, `EDRTrigger` |
| `CTRL-E2ETx` | E2E Profile 5 protect, SecOC MAC, CAN FD transmit and timeout/liveliness supervision | ASIL-D | `SAFETY-ISLAND` CP + AP status bridge | 10 ms TX *(illustrative)* | `SafetyEnable`, `VerifiedRequest`, `MRMRequest` | CAN FD `BrakeSteerTorqueReq`, `TxStatus` DDS |
| `CTRL-MRM` | UN R157 Rev.1 MRM coordination, hazard lamps, standstill and restart lock, AEBS/ADS interlock | ASIL-D | `HPC-ADAS` AP + `SAFETY-ISLAND` CP | event + 10 ms *(illustrative)* | `ODDStatus`, `MapFreshness`, `TransitionDemand`, `AEBSState` | `MRMRequest`, `HazardLampReq`, `MRMReason` DID |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CTRL-FUN-001..004`, `REQ-CTRL-SAF-002`, `REQ-CTRL-SAF-004`):

```mermaid
flowchart TD
  A["Receive primary MotionRequest and ODDStatus"] --> B{"E2E CRC counter and 30 ms timeout OK?"}
  B -->|"no"| Y["Cancel request and report U1A31"]
  B -->|"yes"| C{"gPTP package timestamp valid?"}
  C -->|"no"| Y
  C -->|"yes"| D["CTRL-RequestFirewall envelope and dynamics check"]
  D --> E{"Primary and independent verdict agree?"}
  E -->|"no"| F{"L3 active inside ISO 34503 ODD?"}
  E -->|"yes"| G{"Map freshness and ODD exit clear?"}
  G -->|"no"| F
  G -->|"yes"| H{"Dual-inverted enable words consistent?"}
  H -->|"no"| Y
  H -->|"yes"| I["CTRL-E2ETx publish E2E Profile 5 CAN FD"]
  F -->|"yes"| J["CTRL-MRM controlled stop <=4.0 m/s2 aim and hazard lamps"]
  F -->|"no"| Y
  J --> K{"Standstill and restart lock set?"}
  K -->|"no"| J
  K -->|"yes"| L["Publish MRMReason and EDR trigger"]
```

Diagram D6 — Request-to-actuation and disagreement sequence (traces `REQ-CTRL-PRF-001`, `REQ-CTRL-IF-002`, `STP-CTRL-003`):

```mermaid
sequenceDiagram
  participant PLN as "ECU-AD-PLN and ECU-AD-MAP"
  participant FW as "CTRL-RequestFirewall"
  participant ISL as "CTRL-DualInvertEnable"
  participant TX as "CTRL-E2ETx"
  participant ACT as "D2 and D1 actuators"
  participant EDR as "ECU-SY-EDR"
  PLN->>FW: "MotionRequest and ODDStatus with gPTP stamp"
  FW->>ISL: "VerifiedRequest and decision hash"
  ISL->>ISL: "Independent lockstep evaluation and dual-inverted enable"
  ISL->>TX: "SafetyEnable asserted"
  TX->>ACT: "CAN FD E2E Profile 5 and SecOC MAC"
  Note over PLN,ACT: "Fault injection: map stale or primary independent verdict mismatch"
  PLN-->>FW: "ODDStatus map age beyond TTL assumption"
  FW->>ISL: "Reject and MRM demand"
  ISL->>TX: "MRM request and hazard lamp command"
  TX->>ACT: "Controlled decel <=4.0 m/s2 aim"
  ISL->>EDR: "EDR trigger and MRM reason DID"
```

Diagram D7 — `ECU-AD-CTRL` operating modes (traces `UC-CTRL-001..006`, `REQ-CTRL-SAF-003`):

```mermaid
stateDiagram-v2
  state "INIT lockstep self test and golden slot check" as INIT
  state "ACTIVE L2 firewall fail silent" as L2
  state "ACTIVE L3 dual channel inside ODD" as L3
  state "TRANSITION_DEMAND driver takeover" as TD
  state "MRM controlled stop and hazard lamps" as MRM
  state "STANDSTILL restart lock" as STOP
  state "FAIL_SILENT request cancellation" as FS
  [*] --> INIT
  INIT --> L2 : "enable words valid"
  L2 --> L3 : "ADS activated and ODD valid"
  L3 --> L2 : "ADS deactivated and AEBS reactivated"
  L3 --> TD : "ODD exit or map staleness"
  TD --> L3 : "driver takeover accepted"
  TD --> MRM : "timeout or severe failure"
  L3 --> MRM : "dual channel disagreement"
  L2 --> FS : "E2E or timeout fault"
  L3 --> FS : "supervisor supply loss"
  MRM --> STOP : "standstill reached"
  STOP --> INIT : "new engine start run cycle"
  FS --> L2 : "fault cleared and 3 healthy cycles"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `CTRL-RequestFirewall` — Primary and Independent Request Validation

**Role:** validate longitudinal decel/accel, steering torque/angle and drivetrain torque demands against actuator envelopes, vehicle dynamics and source priority, and produce a signed decision hash for the independent evaluator. Traces `REQ-CTRL-FUN-001`, `REQ-CTRL-PRF-002`, `REQ-CTRL-SAF-001`, `UTP-CTRL-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `MotionRequest` | in | `ECU-AD-PLN`, `ACC`, `LKA`, `PA`, `CA` | 10 ms *(illustrative)* | m/s^2, Nm, rad; DDS QoS deadline/liveliness, E2E Profile 5 on CAN FD ingress |
| `EgoDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` | 10 ms *(illustrative)* | m/s, yaw rate; E2E Profile 5 |
| `ODDStatus` | in | `ECU-AD-MAP`, `ECU-AD-DC` | 20 ms *(illustrative)* | ISO 34503:2023 attributes, map age, confidence |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` bridge | 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `VerifiedRequest` | out | `CTRL-DualInvertEnable` | 10 ms *(illustrative)* | Bounded envelope demand, decision hash |
| `RejectReason` | out | `CTRL-MRM`, `ECU-SY-DEM` | event | Reject code, DTC mapping |

Diagram D8 — `CTRL-RequestFirewall` block architecture:

```mermaid
flowchart LR
  IN["E2E check and timestamp latch"] --> PRI["Source priority and single-owner arbitration"]
  PRI --> ENV["Decel steer torque envelope clamp"]
  ENV --> DYN["Vehicle dynamics plausibility"]
  ODD["ODDStatus and map freshness gate"] --> DYN
  DYN --> HASH["Decision hash and dual-channel comparator"]
  HASH --> OUT["VerifiedRequest publisher"]
  DYN --> REJ["RejectReason and Dem report"]
```

Diagram D9 — `CTRL-RequestFirewall` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Receive MotionRequest"] --> B{"E2E Profile 5 OK and within 30 ms timeout?"}
  B -->|"no"| X["Fail-safe: cancel request and set U1A31"]
  B -->|"yes"| C{"Package timestamp monotonic within 1 ms assumption?"}
  C -->|"no"| X
  C -->|"yes"| D{"ODD valid and map age within TTL assumption?"}
  D -->|"no"| Y["Fail-safe: request MRM or fail-silent"]
  D -->|"yes"| E["Arbitrate single request owner"]
  E --> F{"Within actuator envelope and dynamics limits?"}
  F -->|"no"| X
  F -->|"yes"| G{"Primary and independent verdict equal?"}
  G -->|"no"| Y
  G -->|"yes"| H["Emit VerifiedRequest and decision hash"]
```

Diagram D10 — `CTRL-RequestFirewall` sequence (normal + fault):

```mermaid
sequenceDiagram
  participant SRC as "Primary request producer"
  participant E2E as "E2E and timeout owner"
  participant FW as "CTRL-RequestFirewall"
  participant MON as "SAFETY-ISLAND independent evaluator"
  participant DEM as "ECU-SY-DEM"
  SRC->>E2E: "MotionRequest counter CRC DataID and timestamp"
  E2E->>FW: "Verified payload or E2E_P05 status"
  FW->>MON: "VerifiedRequest and decision hash"
  MON-->>FW: "Independent verdict"
  FW->>SRC: "Ack or rejection reason"
  Note over SRC,DEM: "Fault injection: gPTP timestamp inversion"
  SRC-->>E2E: "Out-of-order timestamp package"
  E2E->>FW: "TimeStampDifference detected"
  FW->>DEM: "Report U1A31 and cancel request"
```

**Scheduling:** `CTRL_FirewallStep()` on ASIL-D core at 10 ms *(illustrative)*, WCET 2–4 ms *(assumption)*; independent evaluator on lockstep safety MCU WCET <=3 ms *(assumption)*; static allocation, bounded loop caps *(assumption: <=8 simultaneous request producers)*.

**SWE.4 code-level guard (MISRA C:2025 / CERT C oriented, static allocation and bounded checks before actuation):**

```c
#include <stdint.h>
#include <stdbool.h>

#define CTRL_MAX_DECEL_MPS2  8U   /* illustrative envelope, scale 0.1 m/s^2 */
#define CTRL_E2E_OK          0U

typedef struct {
    uint16_t counter;
    uint16_t crc16;
    uint32_t package_time_us;
    uint16_t decel_req;
    bool     odd_valid;
    bool     map_fresh;
} Ctrl_RequestType;

static bool Ctrl_TimeMonotonic(uint32_t now_us, uint32_t stamp_us)
{
    uint32_t delta = now_us - stamp_us; /* unsigned wrap per MISRA C:2025 */
    return (delta <= 1000U);            /* 1 ms assumption, calibrate per platform */
}

bool Ctrl_GateRequest(const Ctrl_RequestType *req,
                      uint16_t e2e_status,
                      uint32_t now_us,
                      uint16_t *bounded_decel)
{
    bool gate = false;
    if ((req == NULL) || (bounded_decel == NULL)) {
        return false; /* CERT C ERR-10: never dereference null */
    }
    if ((e2e_status == CTRL_E2E_OK) &&
        Ctrl_TimeMonotonic(now_us, req->package_time_us) &&
        req->odd_valid && req->map_fresh &&
        (req->decel_req <= CTRL_MAX_DECEL_MPS2)) {
        *bounded_decel = req->decel_req;
        gate = true;   /* dual-inverted enable asserted by caller */
    } else {
        *bounded_decel = 0U; /* fail-safe: request cancellation */
    }
    return gate;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Primary/supervisor disagreement | Dual-inverted compare and hash mismatch | immediate | `U1A21` | `0x19` read, request cancellation or MRM, `ECU-SY-EDR` trigger |
| E2E CRC error / counter jump | `E2E_P05Check` + 30 ms timeout owner | 3 cycles *(illustrative)* | `U1A31` | `0x19`, invalidate request source |
| AEBS/ADS interlock mismatch | State cross-check with `ECU-AD-CA` | 2 cycles *(illustrative)* | `U1A32` | `0x19`, `0x22` DID interlock state, ADS exit |
| Map stale / ODD exit | Map age TTL and ISO 34503 attribute check | 1 cycle *(assumption)* | `U1A33` | `0x19`, transition demand then MRM |
| Independent supply or lockstep fault | Voltage monitor and lockstep compare | immediate | `U1A34` | `0x19`, minimum-risk stop on D2 redundant channel |
| A/B image or calibration hash fail | HSM verified boot compare | immediate | `U1A35` | `0x31`/`0x34`–`0x37` rollback to golden slot, fail-silent |

### 6.2 SWC `CTRL-DualInvertEnable` — Independent Safety Gate

**Role:** enforce the independent lockstep evaluator verdict using dual-inverted enable words (`enable`, `enable_inv`), supply/clock monitors and a dedicated CAN FD gate so no single-point stuck fault can enable actuation. Traces `REQ-CTRL-SAF-002`, `REQ-CTRL-PRF-003`, `UTP-CTRL-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `VerifiedRequest` | in | `CTRL-RequestFirewall` | 10 ms *(illustrative)* | Bounded demand + decision hash |
| `IndependentVerdict` | in | `SAFETY-ISLAND` lockstep evaluator | 10 ms *(illustrative)* | Local independent computation |
| `SupplyStatus` | in | `ECU-EN-EFUSE` independent branch | 10 ms *(illustrative)* | Voltage, hold-up state |
| `SafetyEnable` | out | `CTRL-E2ETx` | 10 ms *(illustrative)* | Dual-inverted 16-bit gate words |
| `FaultLatch` / `EDRTrigger` | out | `ECU-SY-DEM`, `ECU-SY-EDR` | event | Latched failure reason |

Diagram D11 — `CTRL-DualInvertEnable` block architecture:

```mermaid
flowchart LR
  A["VerifiedRequest"] --> C["Dual-channel comparator"]
  B["Independent evaluator verdict"] --> C
  C --> D{"Both channels and lockstep OK?"}
  S["Supply and clock monitor"] --> D
  D -->|"yes"| E["Dual-inverted enable word pair"]
  D -->|"no"| F["Latch fault and inhibit CAN FD gate"]
  E --> G["CTRL-E2ETx"]
  F --> H["EDR trigger and Dem report"]
```

Diagram D12 — `CTRL-DualInvertEnable` decision flowchart:

```mermaid
flowchart TD
  A["Enable word evaluation"] --> B{"enable XOR enable_inv all ones?"}
  B -->|"no"| X["Fail-safe: deassert both words and latch U1A34"]
  B -->|"yes"| C{"Lockstep compare and supply OK?"}
  C -->|"no"| X
  C -->|"yes"| D{"Independent verdict equals primary?"}
  D -->|"no"| X
  D -->|"yes"| E["Assert SafetyEnable for one cycle only"]
  E --> F["Feed watchdog and refresh inverted pair"]
```

Diagram D13 — `CTRL-DualInvertEnable` sequence:

```mermaid
sequenceDiagram
  participant FW as "CTRL-RequestFirewall"
  participant IND as "Independent evaluator"
  participant GATE as "CTRL-DualInvertEnable"
  participant TX as "CTRL-E2ETx"
  participant DEM as "ECU-SY-DEM"
  FW->>GATE: "VerifiedRequest and hash"
  IND->>GATE: "IndependentVerdict"
  GATE->>GATE: "Compare enable and enable_inv and supply"
  alt "all checks pass"
    GATE->>TX: "SafetyEnable asserted for single cycle"
  else "stuck bit or supply dip"
    GATE->>TX: "Deassert both enable words"
    GATE->>DEM: "Latch U1A34 and EDR trigger"
  end
```

### 6.3 SWC `CTRL-E2ETx` — Protected CAN FD Transmission and Timeout Owner

**Role:** apply AUTOSAR E2E Profile 5 (counter, CRC-16 polynomial 0x1021, implicit Data ID) and SecOC MAC to outgoing CAN FD motion requests, and act as explicit timeout/liveliness owner for event-driven status topics. Traces `REQ-CTRL-IF-002`, `REQ-CTRL-IF-003`, `REQ-CTRL-PRF-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `SafetyEnable` | in | `CTRL-DualInvertEnable` | 10 ms *(illustrative)* | Dual-inverted gate |
| `VerifiedRequest` / `MRMRequest` | in | `CTRL-RequestFirewall`, `CTRL-MRM` | 10 ms *(illustrative)* | SI units |
| `BrakeSteerTorqueReq` | out | D2/D1 via dedicated CAN FD | 10 ms *(illustrative)* | E2E Profile 5 + SecOC MAC, CRC-16, 8-bit counter |
| `TxStatus` | out | `ECU-AD-DC`, `ECU-SY-EDR` | 20 ms *(illustrative)* | DDS with liveliness deadline |

Diagram D14 — `CTRL-E2ETx` block architecture:

```mermaid
flowchart LR
  A["SafetyEnable and request latch"] --> B{"Enable pair valid?"}
  B -->|"yes"| C["E2E_P05Protect counter CRC DataID"]
  C --> D["SecOC MAC generation in HSM"]
  D --> E["Dedicated CAN FD transceiver"]
  B -->|"no"| F["Transmit zero demand or fail-silent"]
  F --> E
  E --> G["TxStatus and timeout supervision"]
```

Diagram D15 — `CTRL-E2ETx` decision flowchart:

```mermaid
flowchart TD
  A["10 ms TX tick"] --> B{"SafetyEnable pair valid?"}
  B -->|"no"| X["Fail-safe: emit cancellation frame and set U1A31"]
  B -->|"yes"| C{"Ingress DDS status within liveliness deadline?"}
  C -->|"no"| X
  C -->|"yes"| D["E2E_P05Protect and SecOC MAC"]
  D --> E{"HSM MAC and CRC generated?"}
  E -->|"no"| X
  E -->|"yes"| F["Transmit CAN FD and increment counter"]
```

Diagram D16 — `CTRL-E2ETx` sequence:

```mermaid
sequenceDiagram
  participant GATE as "CTRL-DualInvertEnable"
  participant TX as "CTRL-E2ETx"
  participant HSM as "HSM"
  participant BUS as "Dedicated CAN FD"
  participant D2 as "ECU-CH-ESC and ECU-CH-EPS"
  GATE->>TX: "SafetyEnable and bounded demand"
  TX->>HSM: "SecOC MAC request"
  HSM-->>TX: "MAC and counter"
  TX->>BUS: "E2E Profile 5 protected frame"
  BUS->>D2: "10 ms motion request"
  Note over BUS,D2: "Fault injection: 30 ms reception timeout at consumer"
  D2->>D2: "Cancel request and retain driver control"
```

### 6.4 SWC `CTRL-MRM` — UN R157 MRM and ODD Exit Coordinator

**Role:** manage transition demand, MRM deceleration ramp aiming <=4.0 m/s^2 per UN R157 Rev.1, hazard lamp activation at MRM start, standstill detection and restart lock, plus the UN R152 AEBS/ADS mutual exclusion state. Traces `REQ-CTRL-FUN-003`, `REQ-CTRL-FUN-004`, `REQ-CTRL-SAF-004`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ODDStatus` | in | `ECU-AD-MAP`, `ECU-AD-DC` | 20 ms *(illustrative)* | ISO 34503:2023 ODD categories, map age |
| `TransitionDemand` | in | `ECU-AD-ADS`, `ECU-AD-DMS` | event | Driver availability state |
| `AEBSState` | in | `ECU-AD-CA` | 10 ms *(illustrative)* | AEBS active flag |
| `MRMRequest` | out | `CTRL-DualInvertEnable` | 10 ms *(illustrative)* | Bounded decel demand, target stop |
| `HazardLampReq` | out | `ECU-BD-LCM` via gateway | event | Lamp command |
| `MRMReason` | out | `ECU-SY-EDR`, UDS DID | event | Trigger reason code |

Diagram D17 — `CTRL-MRM` block architecture:

```mermaid
flowchart LR
  A["ODD and map freshness evaluator"] --> B["Transition demand timer"]
  C["Compute and supply fault inputs"] --> B
  D["AEBS ADS interlock state"] --> B
  B --> E["MRM decel ramp <=4.0 m/s2 aim"]
  E --> F["Hazard lamp and standstill detector"]
  F --> G["Restart lock and MRMReason DID"]
  E --> H["CTRL-DualInvertEnable"]
```

Diagram D18 — `CTRL-MRM` decision flowchart:

```mermaid
flowchart TD
  A["Monitor ODD map freshness and ADS state"] --> B{"ODD exit or severe failure?"}
  B -->|"no"| C{"ADS active?"}
  C -->|"yes"| D["Hold AEBS deactivated per UN R152 Supp 6"]
  C -->|"no"| E["Reactivate AEBS automatically"]
  B -->|"yes"| F{"Driver responded to transition demand?"}
  F -->|"yes"| G["Hand back to driver and reactivate AEBS"]
  F -->|"no"| H["Start MRM hazard lamps and decel aim <=4.0 m/s2"]
  H --> I{"Standstill reached?"}
  I -->|"no"| H
  I -->|"yes"| J["Set restart lock until new engine start run cycle"]
```

Diagram D19 — `CTRL-MRM` sequence (map-staleness G8 trigger):

```mermaid
sequenceDiagram
  participant MAP as "ECU-AD-MAP"
  participant DC as "ECU-AD-DC"
  participant MRM as "CTRL-MRM"
  participant GATE as "CTRL-DualInvertEnable"
  participant LCM as "ECU-BD-LCM and EDR"
  MAP->>DC: "MapFreshness stale and ODD exit trigger"
  DC->>MRM: "ODDStatus exit category per ISO 34503"
  MRM->>MRM: "Start transition demand timer assumption"
  alt "driver takeover not accepted"
    MRM->>GATE: "MRMRequest bounded decel"
    MRM->>LCM: "Hazard lamps on and MRMReason DID"
    GATE->>GATE: "Independent evaluator checks MRM envelope"
  else "driver takeover accepted"
    MRM->>DC: "Exit ADS and reactivate AEBS"
  end
```

**Diagnostics, calibration and OTA A/B rollback:** see Section 7. Every `MRMReason`, `ODDExitCategory` and `DecisionHash` is logged to `ECU-SY-EDR` and readable via UDS `0x22` DID after `0x27` SecurityAccess or `0x29` Authentication.

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A21` and derived `U1A31`–`U1A35` *(assumption)* with status mask and snapshot | `REQ-CTRL-DIA-001` |
| Read / write DID | UDS `0x22` / `0x2E` | Dual verdict, gPTP offset, ODD exit reason, MRM state, supply voltage *(assumption)*; writes require `0x27` or `0x29` | `REQ-CTRL-DIA-002`, `REQ-CTRL-SEC-003` |
| Routine control | UDS `0x31` | Envelope calibration and MRM target-stop parameters; signed payload, checksum and monotonic version before NvM commit | `REQ-CTRL-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image via DoIP ISO 13400; golden slot retained; safety-island image preserved across rollback | `REQ-CTRL-SEC-002`, `UC-CTRL-006` |
| Security access vs authentication | UDS `0x27` / `0x29` | `0x27` SecurityAccess uses seed/key; `0x29` Authentication uses PKI certificate / challenge-response per ISO 14229-1:2026 | `REQ-CTRL-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-CTRL-DIA-001` |

Diagram D20 — Calibration and signed A/B rollback sequence (traces `UC-CTRL-006`, `REQ-CTRL-SEC-002`, `REQ-CTRL-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant GATE as "CTRL-DualInvertEnable"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>GATE: "0x27 SecurityAccess seed key or 0x29 Authentication"
  TST->>GATE: "0x31 signed envelope calibration"
  GATE->>HSM: "Verify signature checksum and version"
  alt "signature valid"
    HSM-->>GATE: "Verified"
    GATE->>NVM: "Commit calibration with monotonic version"
    GATE-->>TST: "0x31 positive response"
  else "signature invalid"
    GATE->>NVM: "Retain previous valid calibration"
    GATE->>DEM: "Report U1A35 and security event"
    GATE-->>TST: "0x31 negative response"
  end
  OTA->>GATE: "0x34 to 0x37 signed A/B image"
  GATE->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>GATE: "Activate new slot and re-run lockstep self test"
  else "hash invalid"
    HSM-->>GATE: "Roll back to golden slot and fail-silent"
    GATE->>DEM: "Report U1A35"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Primary request ingress and E2E/timeout check | `CTRL-RequestFirewall` | 1–2 ms *(assumption)* | Cancel request, `U1A31` |
| Envelope and dynamics check + decision hash | `CTRL-RequestFirewall` | 2–4 ms *(assumption)* | Cancel request, degrade to L2 fail-silent |
| Independent lockstep evaluation and dual-inverted enable | `CTRL-DualInvertEnable` | <=3 ms *(assumption)* | Deassert enable pair, `U1A34` |
| E2E Profile 5 and SecOC MAC + CAN FD TX | `CTRL-E2ETx` | 1–2 ms *(assumption)* | Emit cancellation frame, `U1A31` |
| ODD / map freshness evaluation and MRM decision | `CTRL-MRM` | 2–5 ms *(assumption)* | Start transition demand then MRM |
| **Total supervisor sub-chain** | `ECU-AD-CTRL` | **<=20 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for D2/D1 brake and steer actuation |

---

## Reality Cross-Check

- **ISO 23150:2026 / AUTOSAR AP R24-11 `ara::adi::sensoritf`:** `ECU-AD-CTRL` is downstream of fusion, but consuming `SensorHealthInformationInterface`, `SensorExternalDisturbed`, `SensorTimeSync`, `SensorDefectReason:kThermalDefect` and `SensorInputSignalStatus:kMissing` / `kImplausible` through `ara::com` non-platform services replaces private health flags. Capability vectors are fixed at design time; ADI does not support sensor control interfaces, so calibration stays with UDS `0x31`. `SWS_ADI_00005` requires processing by the package timestamp, not arrival time; this is enforced in `CTRL-RequestFirewall` (G5/G10).
- **ISO 34503:2023 / ISO 34505:2025 ODD and map staleness (G8):** map staleness is a triggering condition under ISO 21448:2022, not a standalone ASIL. `ECU-AD-MAP` supplies map age and ODD category attributes; `CTRL-MRM` verifies scenario-based exit criteria via ISO 34505:2025 test generation, and map presence never grants ASIL or ODD validity on its own.
- **gPTP timestamp skew:** the +/-500 ns over 7 hops at 100 Mb/s value cited by AUTOSAR is an **AVB link target**, not an automotive capture-skew guarantee; the <1 ms cross-source alignment and 100 ms holdover figures here are *(assumption)* pending calibration of camera exposure/rolling shutter, radar chirp-to-object latency and `ECU-NW-TSYNC` BMCA behaviour. Timestamp inversion vetoes the affected request within one cycle.
- **Safety and decomposition:** AP is at best an SEooC; ASIL-D claims depend on OEM assumptions of use, FFI evidence and an ISO 26262-9:2018 Clause 5.4.9 / Table 1 decomposition tuple. AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; `CTRL-E2ETx` and the D2/D1 consumers own the timeout reaction.
- **Production reality gap:** `ECU-AD-CTRL` is a **virtual function spanning `HPC-ADAS` and `SAFETY-ISLAND`**, not a standalone metal ECU. Dual-SoC L3/L4 fail-operational operation and UN R152 Supp 6 AEBS/ADS mutual exclusion are forward-looking until OEM homologation; production L2+ is commonly ASIL-D fail-silent *(assumption)*. All ASIL, FTTI, cycle, timeout, power, memory and DTC figures remain *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

---

## References

1. ISO 26262-3:2018 (HARA, Safety Goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
2. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/77490.html · https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
3. ISO 23150-1/-2/-20:2026 (logical sensor-to-fusion interface and sensor health/performance/calibration): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`, `SensorHealthInformationInterface`, capability vector): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Platform Design (SEooC status) and Communication Management (MACsec, DDS, transport-fault handling): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (detection only, periodic/mixed-periodic restriction, Profile 5 CRC-16) and TSN features (802.1AS AVB +/-500 ns target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 157 Rev.1 (01 series, <=130 km/h, MRM <=4.0 m/s^2 aim, hazard lamps, restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
8. UNECE UN R152 Supplement 6 to the 02 series draft (AEBS deactivation during active ADS, paras 5.4.4.1–5.4.4.3): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04): https://www.iso.org/standard/70918.html · https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26.
10. IEEE SA — IEEE 802.1AS-2020 (gPTP, superseded by IEEE 802.1AS-2025): https://standards.ieee.org/ieee/802.1AS/7121/ — accessed 2026-12-26.
11. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

