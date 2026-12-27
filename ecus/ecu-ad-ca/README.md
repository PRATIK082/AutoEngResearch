# ECU-AD-CA ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ca.md).

# ECU-AD-CA — Collision Avoidance (Redundant Channel to ECU-CH-CA): Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-CA` (Collision Avoidance (redundant channel to ECU-CH-CA), `USER-18`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, CAL, FTTI, latency, cycle, timeout, power, memory and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-CA-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-001`, `UC-AD-010`, `UC-AD-003`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-CA-001` | UN R152 AEBS forward collision braking with independent evaluator | `UC-AD-001` | Front radar/camera calibrated, ASIL-D island healthy, AEBS enabled | Validated deceleration request forwarded to `ECU-CH-CA` / `ECU-CH-ESC` within FTTI | Primary/independent disagreement -> veto, `U1A1A`; D2 brake fault -> D2 fail-safe |
| `UC-CA-002` | Emergency steering avoidance plausibility gate | `UC-AD-003`, `UC-AD-001` | `VAR-PSUV-001`, lane/friction estimate valid | Bounded steer angle/torque request forwarded to `ECU-CH-EPS` | Steer envelope violation or EPS reject -> cancel request, no unvalidated steer |
| `UC-CA-003` | AEBS/ADS mutual exclusion under UN R152 Supplement 6 | `UC-AD-010`, `UC-AD-001` | `ECU-AD-DC` mode state distributed to island | AEBS deactivated while ADS active; automatic reactivation on ADS deactivation | Interlock state stale or mismatch -> AEBS fail-silent, report `U1A83` |
| `UC-CA-004` | Independent-supply loss and lockstep fault reaction | `UC-AD-010` | Safety island hold-up storage available | Request cancelled safely, D2 retains driver control, MRM requested if L3 active | Lockstep compare error or supply loss -> dual-inverted gate open, `U1A80` and EDR snapshot |
| `UC-CA-005` | Cold start, lockstep self-test, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | Lockstep BIST pass, calibration hash accepted, UDS/DoIP reachable | BIST or signature failure -> golden slot rollback, fail-silent island |

Diagram D3 — Use-case to SWC allocation (traces all `UC-CA-*` and `REQ-CA-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-CA-001 UN R152 AEBS braking"] --> S1["CA-IndependentEval"]
  U2["UC-CA-002 emergency steer gate"] --> S3["CA-SteerCheck"]
  U3["UC-CA-003 AEBS ADS interlock"] --> S4["CA-Watchdog"]
  U4["UC-CA-004 supply and lockstep fault"] --> S4
  U5["UC-CA-005 BIST and OTA"] --> S4
  S1 --> S2["CA-DecelCheck"]
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S4 --> O1["ECU-CH-CA ESC EPS and ECU-AD-CTRL"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-CA-<TYPE>-NNN` and trace back to canonical `ECU-AD-CA` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-FUN-001` | `ECU-AD-CA` shall independently recompute time-to-collision and required deceleration from validated front-object data using a diverse algorithm on the lockstep safety MCU, without trusting the primary HPC decision result. | ASIL-D *(illustrative)* / P1 | `UTP-CA-001`, `ITP-CA-003` | `ECU-AD-CA`, `REQ-AD-SAF-001`; `UC-CA-001` |
| `REQ-CA-FUN-002` | `ECU-AD-CA` shall verify primary deceleration requests against the recomputed requirement, UN R152 M1/N1 AEBS scenario envelope and vehicle braking/friction limits, capping or cancelling requests outside bounds. | ASIL-D *(illustrative)* / P1 | `UTP-CA-002`, `ITP-CA-004` | `ECU-AD-CA`, `REQ-AD-FUN-001`; `UC-CA-001` |
| `REQ-CA-FUN-003` | `ECU-AD-CA` shall verify emergency-steering requests against lane, friction and actuator envelopes where equipped, and cancel any unvalidated steering request before it reaches `ECU-CH-EPS`. | ASIL-D *(illustrative)* / P1 | `UTP-CA-003`, `ITP-CA-005` | `ECU-AD-CA`, `REQ-AD-FUN-004`; `UC-CA-002` |
| `REQ-CA-FUN-004` | `ECU-AD-CA` shall implement the AEBS/ADS interlock with `ECU-AD-DC` (AEBS deactivated during active ADS, automatically reactivated on ADS deactivation per UN R152 Supplement 6 to 02 series paras 5.4.4.1–5.4.4.3 *(standard)*) and gate all CAN FD safety requests on a dual-inverted enable. | ASIL-D *(illustrative)* / P1 | `ITP-CA-006`, `STP-CA-004` | `ECU-AD-CA`, `REQ-AD-FUN-011`; `UC-CA-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-PRF-001` | Independent evaluation, plausibility check and CAN FD transmission shall complete within a 10 ms cycle *(illustrative)* and a supervisor sub-chain <20 ms *(illustrative)* inside the D3 end-to-end FTTI budget of 100–150 ms *(illustrative)*; deadline overrun shall cancel the pending request. | ASIL-D *(illustrative)* / P1 | `STP-CA-003` (HIL timing trace) | `ECU-AD-CA`, `REQ-AD-PRF-001`; `UC-CA-001` |
| `REQ-CA-PRF-002` | Lockstep core compare mismatch shall be detected within 1 ms *(assumption)* and open the dual-inverted safety gate before any new CAN FD request is emitted. | ASIL-D *(illustrative)* / P1 | `STP-CA-005` (lockstep fault injection) | `ECU-AD-CA`; `UC-CA-004` |
| `REQ-CA-PRF-003` | Primary-decision and sensor-health inputs shall have a 30 ms timeout *(illustrative)* with 3-cycle debounce *(illustrative)*; stale inputs shall cancel AEBS/steer requests rather than hold the last valid command. | ASIL-D *(illustrative)* / P1 | `ITP-CA-007` | `ECU-AD-CA`, `REQ-AD-PRF-002`; `UC-CA-001` |
| `REQ-CA-PRF-004` | The independent safety supply shall sustain the lockstep MCU and safety CAN FD channel for 10 s *(assumption)* after main supply loss, with brown-out detection triggering request cancellation and `U1A80`. | ASIL-D *(illustrative)* / P1 | `STP-CA-006` (power dip test) | `ECU-AD-CA`, `REQ-AD-ENV-002`; `UC-CA-004` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-SAF-001` | `ECU-AD-CA` implements the allocation of Safety Goal `SG-AD-001` (no unintended deceleration or steering request from a perception/compute fault): ASIL-D *(illustrative)* Safety Goal decomposed across the HPC primary path and `SAFETY-ISLAND` evaluator using a tuple permitted by ISO 26262-9:2018 Clause 5 / Figure 2 *(illustrative decomposition pending OEM HARA)*, with documented independence (power, clock, CAN FD, software diversity) and dependent-failure analysis. | ASIL-D *(illustrative)* / P1 | `ATP-CA-001`, `STP-CA-007`, DFA review | `ECU-AD-CA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-002`; `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-SAF-002` | Technical Safety Requirement `TSR-CA-001`: detection of channel disagreement, lockstep mismatch, E2E CRC/counter fault, timeout, supply brown-out, calibration checksum mismatch or interlock-state conflict shall within FTTI 100–150 ms *(illustrative)* drive the safe state (cancel/cap request, dual-inverted gate open, `U1A1A` / `U1A80` DTC and EDR pre-event snapshot); if L3 ADS is active, escalate to `ECU-AD-CTRL` MRM/fail-silent. | ASIL-D *(illustrative)* / P1 | `STP-CA-008`, `ITP-CA-008` (fault injection) | `ECU-AD-CA`, `REQ-AD-SAF-005`; `UC-CA-001`, `UC-CA-003`, `UC-CA-004` |
| `REQ-CA-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `SAFETY-ISLAND` partition and all HPC-ADAS QM/ASIL-B partitions sharing the SoC package, including bridge bandwidth arbitration, thermal dependence and common-cause power/clock failures per ISO 26262-9:2018; shared GPU/NPU/DDR FFI is a prerequisite of the primary-path decomposition, not of the island itself. | ASIL-D *(illustrative)* / P1 | `STP-CA-009`, `ITP-CA-009` | `ECU-AD-CA`; `UC-CA-004` |
| `REQ-CA-SAF-004` | SOTIF measures per ISO 21448:2022 shall address false-positive/unjustified AEBS triggers from glare, low-reflectivity targets, occlusion and SOTIF sensor limits without E/E faults by independent plausibility, UN R152 scenario gating and ODD restriction; scenario coverage uses ISO 34505:2025 *(standard)*. | ASIL-D / SOTIF *(illustrative)* / P1 | `ATP-CA-002` (scenario catalogue) | `ECU-AD-CA`, `REQ-AD-SAF-006`; `UC-CA-001` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-SEC-001` | Safety CAN FD channels and the HPC-to-island bridge shall be protected by AUTOSAR E2E Profile 5 (CRC, counter, Data ID) and SecOC MAC; MACsec protects any Ethernet segment of the bridge; every subscription is authorised by Communication Management Identity and Access Management. | CAL 3 *(assumption)* / P1 | `ITP-CA-010`, `STP-CA-010` | `ECU-AD-CA`, `REQ-AD-SEC-001`; `UC-CA-001` |
| `REQ-CA-SEC-002` | Secure boot, signed calibration and model/threshold parameters, HSM-protected SecOC keys and lockstep BIST shall gate activation of `ECU-AD-CA`; a signature or BIST failure shall open the dual-inverted gate, select the golden A/B slot and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-CA-011` | `ECU-AD-CA`, `REQ-AD-SEC-002`; `UC-CA-005` |
| `REQ-CA-SEC-003` | Diagnostic threshold or calibration writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-CA-012` | `ECU-AD-CA`, `REQ-AD-DIA-003`; `UC-CA-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-DIA-001` | `ECU-AD-CA` shall be reachable for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)* over DoIP via the safety gateway, without opening a direct external path to the safety CAN FD bus. | QM–ASIL-D / P1 | `ITP-CA-013` | `ECU-AD-CA`, `REQ-AD-DIA-001`; `UC-CA-005` |
| `REQ-CA-DIA-002` | Channel disagreement (`U1A1A` from D3 baseline), lockstep mismatch, E2E CRC/counter, bridge timeout, supply brown-out, interlock conflict and BIST failure shall set source-specific DTCs in the `U1A80`–`U1A8F` range *(assumption)* and write a pre-event snapshot to `ECU-SY-EDR` / `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P1 | `STP-CA-011`, `ITP-CA-014` | `ECU-AD-CA`, `REQ-AD-DIA-002`; `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-DIA-003` | Calibration routines (`0x31` RID for TTC thresholds, deceleration caps, steer envelope and interlock policy) shall verify signed payload, checksum and monotonic version before NvM commit; failed commit retains the previous valid parameter set atomically. | ASIL-D *(illustrative)* / P2 | `ITP-CA-015` | `ECU-AD-CA`, `REQ-AD-DIA-003`, `REQ-CA-SEC-003`; `UC-CA-005` |
| `REQ-CA-DIA-004` | `ECU-AD-CA` shall expose DID values for ASIL decomposition identifier, lockstep BIST result, primary/independent TTC delta, active AEBS/ADS interlock state, supply hold-up status, degradation bitmask and last pre-event object snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-CA-012` | `ECU-AD-CA`, `REQ-AD-DIA-004`; `UC-CA-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate the UN R152 M1 AEBS brake-only independent channel with passenger-car deceleration envelope *(assumption)*; emergency-steer check is disabled. | ASIL-D *(illustrative)* / P1 | `ATP-CA-003` | `ECU-AD-CA`, `REQ-AD-CFG-001`; `UC-CA-001` |
| `REQ-CA-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable brake and emergency-steer plausibility plus the L3 ADS interlock with `ECU-AD-CTRL` *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-CA-004` | `ECU-AD-CA`, `REQ-AD-CFG-002`; `UC-CA-002`, `UC-CA-003` |
| `REQ-CA-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the N1 heavy-vehicle braking envelope and longer stopping-distance TTC thresholds *(assumption)*; unknown or tampered signed variant manifest opens the dual-inverted gate and sets `U1A8E`. | ASIL-D *(illustrative)* / P1 | `ATP-CA-005`, `ITP-CA-016` | `ECU-AD-CA`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-CA-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-IF-001` | The HPC-to-island bridge shall carry ISO 23150-2 derived front objects and ISO 23150-20 derived `SensorHealthInformationInterface` flags (converted to a bounded safety-MCU payload with CRC/counter), not raw sensor streams; raw GMSL2/radar links remain outside ISO 23150 *(standard mapping + assumption)*. | ASIL-D *(illustrative)* / P1 | `ITP-CA-017` (schema and health-mapping conformance) | `ECU-AD-CA`, `REQ-AD-IF-001`; `UC-CA-001` |
| `REQ-CA-IF-002` | Bridge and CAN FD payloads shall use SI units (m, m/s, m/s^2, rad), little-endian byte order, explicit generation timestamps processed by package time rather than arrival time, and a fixed design-time capability vector. | ASIL-D *(illustrative)* / P1 | `ITP-CA-018` | `ECU-AD-CA`, `REQ-AD-IF-002`; `UC-CA-001` |
| `REQ-CA-IF-003` | Periodic safety CAN FD requests shall use AUTOSAR E2E Profile 5 (8-bit explicit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit implicit Data ID) plus SecOC MAC; E2E detects faults only, so `CA-Watchdog` shall own the timeout, counter-jump and request-cancellation reaction *(standard: AUTOSAR FO E2E)*. | ASIL-D *(illustrative)* / P1 | `ITP-CA-019` (E2E fault injection) | `ECU-AD-CA`, `REQ-AD-IF-003`; `UC-CA-001`, `UC-CA-004` |
| `REQ-CA-IF-004` | The independent safety CAN FD channel shall be electrically and logically separate from the primary HPC CAN FD path, with `IEEE 802.1AS` gPTP distributing the domain time over the TSN backbone, 802.1Qbv scheduled gates and MACsec on the bridge; `ECU-AD-DC` shall publish the authenticated AEBS/ADS interlock state to `CA-Watchdog`. | ASIL-D *(illustrative)* / P1 | `STP-CA-013`, `ITP-CA-020` | `ECU-AD-CA`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-CA-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CA-ENV-001` | Safety-island MCU, independent power/clock module and safety CAN FD transceiver shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity and vibration loading; EMC upset shall not open both primary and independent channels simultaneously (DFA). | ASIL-D *(illustrative)* / P1 | `STP-CA-014` (EMC and dependent-failure qualification) | `ECU-AD-CA`, `REQ-AD-ENV-001`; `UC-CA-004` |
| `REQ-CA-ENV-002` | During crank dip or main-supply loss, the independent safety supply shall hold the lockstep MCU and CAN FD channel for 10 s *(assumption)* while non-safety HPC partitions shed load; brown-out detection shall open the dual-inverted gate. | ASIL-D *(illustrative)* / P1 | `STP-CA-015` (crank-dip and supply-cut test) | `ECU-AD-CA`, `REQ-AD-ENV-002`; `UC-CA-004` |
| `REQ-CA-ENV-003` | The safety MCU shall operate at its qualified clock and voltage across the full temperature range with no DVFS throttling; worst-case ambient plus self-heating shall be covered by thermal qualification so safety WCET remains valid. | ASIL-D *(illustrative)* / P1 | `STP-CA-016` (thermal chamber and WCET re-measurement) | `ECU-AD-CA`, `REQ-AD-ENV-003`; `UC-CA-004` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-CA-001` Domain intent | Independent ASIL-D collision-avoidance evaluator and redundant channel to `ECU-CH-CA` across brake and steer paths | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-CA-001` | Vehicle acceptance of UN R152 AEBS and ADS-interlock scenarios | `ECU-AD-CA` |
| `SYS.1` | `SYS1-CA-001` Vehicle/system requirements | `SG-AD-001` ASIL-D *(illustrative)* allocation, UN R152 M1/N1 scenario envelope, UN R152 Supp.6 AEBS/ADS interlock, FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals, DFA plan | `ATP-CA-002` | Proving-ground and scenario-catalogue acceptance including glare and low-reflectivity cases | `ECU-AD-CA`, `REQ-CA-SAF-001` |
| `SYS.2` | `SYS2-CA-001` System allocation and TSR | Allocate primary path to `HPC-ADAS`, evaluator/gate to `SAFETY-ISLAND` lockstep MCU, actuation arbitration to D2; `TSR-CA-001` | SYS.2 / SYS.3 | TSR, system architectural design, decomposition tuple | `STP-CA-001` | System/HIL test of independence, decomposition, DFA, FFI and safe state | `ECU-AD-CA`, `REQ-CA-SAF-002` |
| `HWE` | `HWE-CA-001` Hardware requirements | Lockstep ASIL-D safety MCU, separate power/clock, independent CAN FD, HSM, 10 s hold-up, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms, DFA | `STP-CA-002` | HW fault injection, lockstep BIST, EMC/power/temperature qualification | `ECU-AD-CA` |
| `SWE.1` | `SWE1-CA-001` Software requirements / SSR | ISO 23150-2/-20 derived ingress, diverse TTC, brake/steer envelopes, dual-inverted gate, AEBS/ADS interlock, E2E reaction, DTC/UDS | SWE.1 | SSR, software requirements | `ITP-CA-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-CA`, `REQ-CA-FUN-001`, `REQ-CA-IF-003` |
| `SWE.2` | `SWE2-CA-001` Software architecture | Four AUTOSAR Classic SWCs on `SAFETY-ISLAND` safe RTE/RTE with isolated HPC-to-island bridge and separate safety CAN FD | SWE.2 | Software architectural design | `ITP-CA-002` | SWC integration, scheduling, lockstep and FFI test | `ECU-AD-CA` |
| `SWE.3` | `SWE3-CA-001` Module / detailed design | Diverse TTC estimator, deceleration/steer envelope bounds, interlock state machine, dual-inverted request gate and BIST sequencer | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-CA-001` | Module unit test with disagreement, timeout, supply dip and interlock-conflict vectors | `ECU-AD-CA` |
| `SWE.4` | `SWE4-CA-001` Code-level design | Static arrays, integer/fixed-point arithmetic, bounded loops, dual-inverted gate and E2E check before CAN FD transmit, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-CA-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-D guards)*, WCET and memory measurement | `ECU-AD-CA` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CA-001`..`ATP-CA-005` | `DOM-CA-001`, `SYS1-CA-001` | `REQ-CA-FUN-*`, `REQ-CA-SAF-004`, `REQ-CA-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-CA-001..005` scenarios pass; UN R152 and SOTIF scenario sets signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-CA-001`..`STP-CA-016` | `SYS2-CA-001`, `HWE-CA-001` | `SYS2-CA-001`, `HWE-CA-001` | `**Status**: Approved` on `HWE` | HIL lockstep, power-cut, DFA, FFI and EMC fault injection passes; FTTI budget verified |
| Integration | `ITP-CA-001`..`ITP-CA-020` | `SWE1-CA-001`, `SWE2-CA-001` | `SWE1-CA-001`, `SWE2-CA-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-derived bridge schema, E2E/SecOC/MACsec, interlock and UDS/DoIP verified |
| Unit | `UTP-CA-001`..`UTP-CA-004` | `SWE3-CA-001`, `SWE4-CA-001` | `SWE3-CA-001`, `SWE4-CA-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on ASIL-D guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-CA-001` through `UTP-CA-002`):

```mermaid
flowchart LR
  D["DOM-CA-001"] --> S1["SYS1-CA-001"]
  S1 --> S2["SYS2-CA-001"]
  S2 --> H["HWE-CA-001"]
  H --> W1["SWE1-CA-001"]
  W1 --> W2["SWE2-CA-001"]
  W2 --> W3["SWE3-CA-001"]
  W3 --> W4["SWE4-CA-001"]
  A["ATP-CA-001"] -.->|"Verifies"| S1
  ST["STP-CA-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-CA-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-CA-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `CA-IndependentEval` | Diverse TTC and required-deceleration recomputation on lockstep MCU | ASIL-D | `SAFETY-ISLAND` lockstep core 0/1 | 10 ms periodic *(illustrative)* | Bounded front objects, ego speed, sensor-health bits | `IndependentTTC`, `RequiredDecel`, `Verdict` |
| `CA-DecelCheck` | Primary braking-request plausibility, UN R152 envelope and friction cap | ASIL-D | `SAFETY-ISLAND` lockstep core 0/1 | 10 ms periodic | `IndependentTTC`, primary decel request, friction estimate | `ValidatedDecel`, `DecelVeto`, `U1A1A` |
| `CA-SteerCheck` | Emergency-steering plausibility against lane, friction and EPS envelope | ASIL-D | `SAFETY-ISLAND` lockstep core 0/1 | 10 ms periodic | Lane/pose hint, primary steer request, friction | `ValidatedSteer`, `SteerVeto` |
| `CA-Watchdog` | Dual-inverted enable, lockstep/supply monitor, AEBS/ADS interlock, E2E CAN FD TX | ASIL-D | `SAFETY-ISLAND` supervisory core + HSM | 10 ms monitor + interrupt *(illustrative)* | All verdicts, `AEBS_ADS_Interlock`, supply/BIST status | `SafetyReqTx`, `MRMRequest`, DTC/EDR snapshot |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CA-FUN-001..004`, `REQ-CA-SAF-002`, `REQ-CA-FUN-011`):

```mermaid
flowchart TD
  A["Primary decision and ISO 23150-derived front objects"] --> B{"Lockstep supply clock and BIST OK?"}
  B -->|"no"| Z["Open dual-inverted gate and report U1A80"]
  B -->|"yes"| C{"AEBS ADS interlock permits AEBS?"}
  C -->|"no"| Z
  C -->|"yes"| D["CA-IndependentEval diverse TTC"]
  D --> E{"Primary and independent verdict agree?"}
  E -->|"no"| Y["Veto and report U1A1A"]
  E -->|"yes"| F["CA-DecelCheck envelope and friction cap"]
  F --> G["CA-SteerCheck lane and EPS envelope"]
  G --> H{"All checks and E2E Profile 5 OK?"}
  H -->|"no"| Y
  H -->|"yes"| I["Dual-inverted enable and transmit CAN FD"]
  Y --> W["Cancel request and request MRM if L3 ADS active"]
```

Diagram D6 — AEBS decision and channel-disagreement sequence (traces `REQ-CA-PRF-001`, `REQ-CA-IF-003`, `STP-CA-008`):

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant HPC as "HPC-ADAS CA mirror"
  participant EVAL as "CA-IndependentEval"
  participant DEC as "CA-DecelCheck"
  participant WD as "CA-Watchdog"
  participant DC as "ECU-AD-DC"
  participant CH as "ECU-CH-CA and ECU-CH-ESC"
  participant EDR as "ECU-SY-EDR"
  SF->>HPC: "Front objects and primary TTC decision"
  HPC->>EVAL: "Bounded decision payload with E2E"
  EVAL->>DEC: "IndependentTTC and RequiredDecel"
  DEC->>WD: "ValidatedDecel"
  DC->>WD: "AEBS ADS interlock state ACTIVE_AEBS"
  WD->>CH: "Dual-inverted enable and CAN FD E2E Profile 5"
  Note over SF,EDR: "Fault injection: lockstep mismatch and ADS activation"
  HPC-->>EVAL: "Divergent primary TTC"
  EVAL->>WD: "Channel disagreement U1A1A"
  DC-->>WD: "ADS_ACTIVE"
  WD->>CH: "Cancel pending request and deactivate AEBS"
  WD->>EDR: "Pre-event snapshot and U1A1A U1A83"
```

Diagram D7 — `ECU-AD-CA` operating state machine (traces `REQ-CA-SAF-002`, `REQ-CA-DIA-001`, `UC-CA-003`):

```mermaid
stateDiagram-v2
  state "BOOT_BIST secure boot and lockstep BIST" as BOOT
  state "POLICY_CHECK signed thresholds and interlock config" as POLICY
  state "MONITORING evaluating but interlock inhibits AEBS" as MON
  state "ARMED_AEBS dual-inverted gate ready" as ARM
  state "ACTIVE_REQUEST validated request transmitted" as ACT
  state "FAIL_SAFE gate open and request cancelled" as FS
  state "SERVICE UDS diagnostics and calibration" as SVC
  [*] --> BOOT
  BOOT --> FS : "BIST lockstep or signature failed"
  BOOT --> POLICY : "BIST pass"
  POLICY --> FS : "threshold hash or manifest invalid"
  POLICY --> MON : "signed policy accepted"
  MON --> ARM : "AEBS enabled and ADS inactive"
  ARM --> ACT : "primary and independent verdicts agree"
  ACT --> ARM : "hazard cleared"
  ACT --> FS : "channel disagreement or E2E fault"
  ARM --> MON : "ADS activated per UN R152 Supp.6"
  MON --> ARM : "ADS deactivated and AEBS reactivated"
  MON --> FS : "supply loss or watchdog timeout"
  FS --> SVC : "authenticated diagnostic session"
  SVC --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `CA-IndependentEval` — Diverse TTC and Required Deceleration

**Role:** recompute collision time and required deceleration from bounded front-object data using a deliberately different algorithm from the HPC primary path. Traces `REQ-CA-FUN-001`, `REQ-CA-PRF-001`, `REQ-CA-SAF-001`, `UTP-CA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `SafeObjectFrame` | in | HPC-to-island bridge (`ECU-AD-SF` / `ECU-AD-RC`) | 10 ms *(illustrative)* | ISO 23150-2/-20 derived objects and health, E2E, CRC/counter |
| `EgoSpeed` | in | `SAFETY-ISLAND` CAN FD gateway | 10 ms | m/s, E2E Profile 5 |
| `IndependentTTC` | out | `CA-DecelCheck`, `CA-SteerCheck` | 10 ms | s, m/s^2, lockstep-compared |
| `EvalHealth` | out | `CA-Watchdog` | 10 ms | Timeout, health-mask, `U1A81` |

Diagram D8 — `CA-IndependentEval` block architecture:

```mermaid
flowchart LR
  IN["SafeObjectFrame and EgoSpeed"] --> E2E["E2E and timestamp gate"]
  E2E --> FILT["Bounded lead-object selection"]
  FILT --> TTC["Diverse constant-acceleration TTC"]
  TTC --> REQ["Required deceleration computation"]
  REQ --> CMP["Primary versus independent verdict comparator"]
  CMP --> OUT["IndependentTTC and Verdict"]
  E2E --> HLTH["EvalHealth and U1A81"]
```

Diagram D9 — `CA-IndependentEval` decision flowchart (explicit fail-safe branch):

```mermaid
flowchart TD
  A["SafeObjectFrame received"] --> B{"E2E counter CRC and timestamp OK?"}
  B -->|"no"| Z["Set U1A81 and invalidate verdict"]
  B -->|"yes"| C{"Sensor health mask permits AEB objects?"}
  C -->|"no"| Z
  C -->|"yes"| D["Compute diverse TTC and required deceleration"]
  D --> E{"Primary and independent TTC within bound assumption?"}
  E -->|"no"| Y["Flag channel disagreement U1A1A"]
  E -->|"yes"| F["Publish IndependentTTC and Verdict"]
  Y --> W["CA-Watchdog cancels request"]
  Z --> W
```

Diagram D10 — `CA-IndependentEval` sequence (normal + divergence):

```mermaid
sequenceDiagram
  participant BR as "HPC-to-island bridge"
  participant EV as "CA-IndependentEval"
  participant DEC as "CA-DecelCheck"
  participant WD as "CA-Watchdog"
  participant DEM as "ECU-SY-DEM"
  BR->>EV: "SafeObjectFrame with E2E and health mask"
  EV->>DEC: "IndependentTTC and RequiredDecel"
  Note over BR,DEM: "Fault injection: primary TTC diverges from independent TTC"
  BR-->>EV: "Primary TTC 0.4 s versus independent 2.1 s"
  EV->>WD: "Channel disagreement U1A1A"
  EV->>DEM: "Report U1A1A with pre-event snapshot"
  WD--xDEC: "No validated request forwarded"
```

### 6.2 SWC `CA-DecelCheck` — Braking Envelope and UN R152 Conformance

**Role:** bound the validated deceleration request by recomputed physical need, road friction and UN R152 M1/N1 AEBS scenario applicability. Traces `REQ-CA-FUN-002`, `REQ-CA-SAF-002`, `REQ-CA-CFG-001`, `UTP-CA-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `IndependentTTC` | in | `CA-IndependentEval` | 10 ms | s, m/s^2 |
| `PrimaryDecelReq` | in | HPC-to-island bridge | 10 ms | m/s^2, E2E |
| `FrictionEstimate` | in | `ECU-CH-ESC` via safety gateway | 20 ms *(illustrative)* | dimensionless mu, E2E |
| `ValidatedDecel` | out | `CA-Watchdog` | 10 ms | m/s^2, capped or zero, lockstep-compared |

Diagram D11 — `CA-DecelCheck` block architecture:

```mermaid
flowchart LR
  IN["IndependentTTC and PrimaryDecelReq"] --> NEED["Required deceleration lower bound"]
  MU["FrictionEstimate and brake envelope"] --> CAP["Friction and actuator cap"]
  NEED --> CMP["Compare request to need and cap"]
  CAP --> CMP
  CMP --> OUT["ValidatedDecel or zero veto"]
  CMP --> HLTH["U1A82 decel plausibility"]
```

Diagram D12 — `CA-DecelCheck` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["PrimaryDecelReq and IndependentTTC"] --> B{"AEBS scenario envelope applies?"}
  B -->|"no"| Z["Cancel AEBS request and report U1A82"]
  B -->|"yes"| C{"Request within friction and actuator cap?"}
  C -->|"no"| Y["Cap to physical maximum or cancel"]
  C -->|"yes"| D{"Request at least required minimum?"}
  D -->|"no"| Y
  D -->|"yes"| E["Publish ValidatedDecel"]
  Z --> W["CA-Watchdog opens dual-inverted gate"]
  Y --> W
```

Diagram D13 — `CA-DecelCheck` sequence (normal + friction cap):

```mermaid
sequenceDiagram
  participant EV as "CA-IndependentEval"
  participant DEC as "CA-DecelCheck"
  participant ESC as "ECU-CH-ESC"
  participant WD as "CA-Watchdog"
  EV->>DEC: "IndependentTTC and RequiredDecel"
  ESC->>DEC: "FrictionEstimate"
  DEC->>WD: "ValidatedDecel within cap"
  Note over EV,WD: "Fault injection: low-friction surface"
  ESC-->>DEC: "Low mu estimate"
  DEC->>WD: "Capped ValidatedDecel and U1A82"
```

### 6.3 SWC `CA-SteerCheck` — Emergency Steering Plausibility

**Role:** validate any emergency-steering contribution against lane boundaries, friction and EPS actuator envelope before the request reaches `ECU-CH-EPS`. Traces `REQ-CA-FUN-003`, `REQ-CA-CFG-002`, `UTP-CA-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `PrimarySteerReq` | in | HPC-to-island bridge | 10 ms | rad or Nm, E2E |
| `LanePoseHint` | in | `ECU-AD-SF` derived bounded lane model | 20 ms *(illustrative)* | m, rad, validity |
| `ValidatedSteer` | out | `CA-Watchdog` | 10 ms | Bounded steer request or zero |
| `SteerHealth` | out | `CA-Watchdog`, `ECU-SY-DEM` | 10 ms | Envelope violation, `U1A84` |

Diagram D14 — `CA-SteerCheck` block architecture:

```mermaid
flowchart LR
  IN["PrimarySteerReq and LanePoseHint"] --> LANE["Lane boundary plausibility"]
  MU["Friction and EPS envelope"] --> CAP["Steer torque angle cap"]
  LANE --> GATE["Steer plausibility gate"]
  CAP --> GATE
  GATE --> OUT["ValidatedSteer or zero"]
  GATE --> HLTH["SteerHealth and U1A84"]
```

Diagram D15 — `CA-SteerCheck` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["PrimarySteerReq received"] --> B{"Steer feature enabled in signed variant?"}
  B -->|"no"| Z["Cancel steer request"]
  B -->|"yes"| C{"LanePoseHint valid and request inside lane?"}
  C -->|"no"| Y["Cancel and report U1A84"]
  C -->|"yes"| D{"Request within friction and EPS cap?"}
  D -->|"no"| Y
  D -->|"yes"| E["Publish ValidatedSteer"]
  Z --> W["CA-Watchdog transmits zero steer"]
  Y --> W
```

Diagram D16 — `CA-SteerCheck` sequence (envelope violation):

```mermaid
sequenceDiagram
  participant HPC as "HPC-ADAS CA mirror"
  participant STR as "CA-SteerCheck"
  participant WD as "CA-Watchdog"
  participant EPS as "ECU-CH-EPS"
  participant DEM as "ECU-SY-DEM"
  HPC->>STR: "PrimarySteerReq and LanePoseHint"
  STR->>WD: "ValidatedSteer"
  WD->>EPS: "CAN FD E2E Profile 5 steer gate OK"
  Note over HPC,DEM: "Fault injection: steer request beyond EPS envelope"
  HPC-->>STR: "Implausible steer torque"
  STR->>DEM: "Report U1A84"
  STR->>WD: "Zero ValidatedSteer"
  WD->>EPS: "Cancel steer request"
```

### 6.4 SWC `CA-Watchdog` — Dual-Inverted Gate, Interlock and Safety TX

**Role:** enforce lockstep, independent supply and watchdog supervision, apply the UN R152 AEBS/ADS interlock, protect CAN FD requests with E2E Profile 5 + SecOC, and drive fail-safe/MRM escalation. Traces `REQ-CA-FUN-004`, `REQ-CA-SAF-002`, `REQ-CA-PRF-002`, `REQ-CA-DIA-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ValidatedDecel`, `ValidatedSteer` | in | `CA-DecelCheck`, `CA-SteerCheck` | 10 ms | Bounded physical requests |
| `AEBS_ADS_Interlock` | in | `ECU-AD-DC` | event + 10 ms | `ACTIVE_AEBS`, `ADS_ACTIVE`, `INHIBITED`, E2E |
| `SupplyBISTStatus` | in | Independent power/clock and lockstep monitor | 1 ms *(assumption)* | Brown-out, clock monitor, BIST result |
| `SafetyReqTx` | out | `ECU-CH-CA`, `ECU-CH-ESC`, `ECU-CH-EPS` | 10 ms | CAN FD E2E Profile 5 + SecOC, dual-inverted enable |
| `MRMRequest` | out | `ECU-AD-CTRL` | event | Fault verdict, MRM escalation |

Diagram D17 — `CA-Watchdog` block architecture:

```mermaid
flowchart LR
  IN["ValidatedDecel ValidatedSteer"] --> GATE["Dual-inverted safety enable"]
  IL["AEBS ADS Interlock"] --> GATE
  SUP["Supply clock lockstep BIST"] --> GATE
  GATE --> E2E["E2E Profile 5 protect and SecOC MAC"]
  E2E --> TX["Safety CAN FD publisher"]
  GATE --> MRM["MRM request to ECU-AD-CTRL"]
  GATE --> DEM["Dem_ReportErrorStatus and EDR snapshot"]
```

**SWE.4 MISRA/CERT-oriented C guard snippet** (`**Status**: Approved`, `**Implements**: SWE4-CA-001`, `REQ-CA-FUN-004`, `REQ-CA-SAF-002`):

```c
/* MISRA C:2025 / CERT C oriented dual-inverted safety gate (illustrative) */
#include <stdint.h>
#include <stdbool.h>

#define CA_ENABLE_MAGIC 0xA55Au
#define CA_INTERLOCK_ACTIVE_AEBS 1u
#define CA_INTERLOCK_ADS_ACTIVE  2u

typedef struct {
    bool     lockstep_ok;
    bool     supply_ok;
    bool     e2e_ok;
    bool     decel_plausible;
    bool     steer_plausible;
    uint8_t  interlock_state;
} CA_SafetyInputs;

typedef struct {
    bool     enable;
    bool     enable_inv; /* dual-inverted word checked by independent hardware */
    uint8_t  deny_reason;
} CA_GateOutput;

CA_GateOutput CA_EvaluateGate(const CA_SafetyInputs *in)
{
    CA_GateOutput out = { false, true, 0u }; /* fail-safe default */

    if (in == NULL) {
        out.deny_reason = 1u;
        return out;
    }
    if ((!in->lockstep_ok) || (!in->supply_ok) || (!in->e2e_ok)) {
        out.deny_reason = 2u; /* independent hardware or communication fault */
        return out;
    }
    if (in->interlock_state == CA_INTERLOCK_ADS_ACTIVE) {
        out.deny_reason = 3u; /* UN R152 Supp.6 AEBS deactivated during ADS */
        return out;
    }
    if (in->interlock_state != CA_INTERLOCK_ACTIVE_AEBS) {
        out.deny_reason = 4u; /* interlock state unknown or stale */
        return out;
    }
    if ((!in->decel_plausible) && (!in->steer_plausible)) {
        out.deny_reason = 5u;
        return out;
    }
    out.enable = true;
    out.enable_inv = false;
    out.deny_reason = 0u;
    return out;
}
```

Diagram D18 — `CA-Watchdog` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["Validated requests and interlock state"] --> B{"Lockstep supply and BIST OK?"}
  B -->|"no"| Z["Open dual-inverted gate and report U1A80"]
  B -->|"yes"| C{"Interlock equals ACTIVE_AEBS?"}
  C -->|"no"| Z
  C -->|"yes"| D{"E2E Profile 5 and SecOC OK?"}
  D -->|"no"| Z
  D -->|"yes"| E["Set dual-inverted enable and transmit CAN FD"]
  Z --> F["Cancel request and log U1A1A or U1A80"]
  F --> G["Escalate MRM if L3 ADS active"]
```

Diagram D19 — `CA-Watchdog` sequence (power dip + interlock conflict):

```mermaid
sequenceDiagram
  participant SUP as "Independent supply monitor"
  participant DC as "ECU-AD-DC"
  participant WD as "CA-Watchdog"
  participant CH as "ECU-CH-CA and ECU-CH-ESC"
  participant EDR as "ECU-SY-EDR"
  SUP->>WD: "Supply clock and lockstep OK"
  DC->>WD: "AEBS_ADS_Interlock ACTIVE_AEBS"
  WD->>CH: "Dual-inverted enable and validated request"
  Note over SUP,EDR: "Fault injection: main supply dip and stale interlock"
  SUP-->>WD: "Brown-out detected"
  DC-->>WD: "Interlock state timeout"
  WD->>CH: "Dual-inverted gate open and request cancelled"
  WD->>EDR: "Pre-event snapshot U1A80 U1A83"
```

### 6.5 Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A1A`, `U1A80`–`U1A8F` *(assumption)* with status mask and pre-event snapshot | `REQ-CA-DIA-001`, `REQ-CA-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Decomposition ID, BIST result, TTC delta, interlock state, hold-up status, degradation bitmask, pre-event object snapshot *(assumption)*; writes require `0x27` / `0x29` | `REQ-CA-DIA-004`, `REQ-CA-SEC-003` |
| Routine control | UDS `0x31` | Signed TTC/deceleration/steer thresholds and interlock policy; monotonic version before NvM commit | `REQ-CA-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP safety gateway; golden slot retained; rollback on hash mismatch | `REQ-CA-SEC-002`, `UC-CA-005` |
| Security access / authentication | UDS `0x27` SecurityAccess, `0x29` Authentication | ISO 14229-1:2026 distinguishes `0x27` seed/key from `0x29` certificate-based authentication; threshold writes require authenticated elevation | `REQ-CA-SEC-003`, `REQ-CA-DIA-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-CA-DIA-001` |

Diagram D20 — Signed threshold calibration and A/B rollback sequence (traces `UC-CA-005`, `REQ-CA-SEC-002`, `REQ-CA-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP gateway"
  participant WD as "CA-Watchdog"
  participant HSM as "HSM and secure boot"
  participant NVM as "Threshold and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>WD: "0x29 Authentication"
  TST->>WD: "0x31 signed threshold and interlock payload"
  WD->>HSM: "Verify signature CRC and monotonic version"
  alt "signature valid"
    HSM-->>WD: "Verification OK"
    WD->>NVM: "Atomic threshold commit"
    WD-->>TST: "0x31 positive response"
  else "signature invalid"
    HSM-->>WD: "Verification failed"
    WD->>NVM: "Retain previous valid threshold set"
    WD->>DEM: "Report U1A8F and security event"
    WD-->>TST: "0x31 negative response"
  end
  OTA->>WD: "0x34 to 0x37 signed A/B image"
  WD->>HSM: "Verify active slot image hash and BIST"
  alt "hash and BIST valid"
    HSM-->>WD: "Activate new slot"
  else "hash or BIST invalid"
    HSM-->>WD: "Roll back to golden slot and keep gate open"
    WD->>DEM: "Report U1A80"
  end
```

---

## 7. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware measurement; the sum is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with a supervisor sub-chain <20 ms *(illustrative)*, preserving margin for D2/D1 brake and steer actuation.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Primary object and decision bridge | `ECU-AD-RC`, `ECU-AD-SF`, `HPC-ADAS` | 20–40 ms *(assumption)* | 30 ms bridge timeout, request cancellation |
| Diverse TTC and required deceleration | `CA-IndependentEval` | 1–3 ms *(assumption)* | Verdict invalid, `U1A81` |
| Brake envelope and UN R152 check | `CA-DecelCheck` | 1–2 ms *(assumption)* | Cap or cancel, `U1A82` |
| Steer envelope check | `CA-SteerCheck` | 1–2 ms *(assumption)* | Cancel steer, `U1A84` |
| Dual-inverted gate, E2E/SecOC and CAN FD TX | `CA-Watchdog` | 1–3 ms *(assumption)* | Gate open, `U1A1A` / `U1A80` |
| **Total supervisor sub-chain** | `ECU-AD-CA` on `SAFETY-ISLAND` | **<=10 ms *(illustrative)* of 20 ms supervisor budget** | Preserves margin for D2/D1 actuation within FTTI |

---

## Reality Cross-Check

- **ISO 26262-9 and ASIL decomposition:** ISO 26262-9:2018 Clause 5.4.9 / Figure 2 governs ASIL-oriented requirements decomposition, coexistence criteria and dependent-failure analysis (`https://www.iso.org/standard/68391.html`, accessed 2026-12-26). The ASIL-D *(illustrative)* allocation across `HPC-ADAS` and `SAFETY-ISLAND` requires an OEM HARA-selected decomposition tuple, independence rationale (separate power, clock, CAN FD, diverse software) and DFA; no ASIL status is granted by calling an MCU "safety".
- **SEooC / FFI caveats on the HPC side:** AUTOSAR Adaptive Platform is at best an SEooC (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`, accessed 2026-12-26). Shared GPU/NPU/DDR FFI between the primary perception/planning path and QM partitions on `HPC-ADAS` must be measured; the safety island's independence relies on physical separation, not hypervisor configuration alone. Public partitioning literature confirms production L2+ domain controllers are commonly ASIL-D **fail-silent without redundancy**, so dual-compute L3/L4 fail-operational claims remain forward-looking pending homologation (`https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation`, accessed 2026-12-26).
- **ISO 23150 boundary:** ISO 23150-1/-2/-20:2026 defines the logical sensor-to-fusion interface including object-level and sensor-health/calibration/performance signals; `ECU-AD-CA` does not ingest raw ISO 23150 sensor streams directly but consumes bounded, health-tagged front-object and decision data across the isolated HPC-to-island bridge *(assumption)*. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so `CA-Watchdog` owns timeout and cancellation.
- **UN R152 2026 AEBS/ADS boundary:** UN R152 (M1/N1 AEBS) covers rear-end in-lane collision with passenger car, pedestrian and bicycle; Supplement 6 to the 02 series (ECE/TRANS/WP.29/2026/84, adopted by WP.29 in June 2026, entry into force pending) inserts paras 5.4.4.1–5.4.4.3 requiring AEBS deactivation upon activation of an ADS feature, preventing AEBS activation while ADS is active, and automatic reactivation upon ADS deactivation (`https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`, accessed 2026-12-26). `REQ-CA-FUN-004` and `CA-Watchdog` implement the island-side enforcement of this interlock in coordination with `ECU-AD-DC`; market applicability and entry-into-force status remain an open homologation item.
- **SOTIF and scenario evaluation:** ISO 21448:2022 (SOTIF) governs hazards without E/E faults and ISO 34505:2025 provides scenario-based evaluation; independent TTC recomputation reduces random hardware/systematic compute faults but cannot by itself prove freedom from unreasonable risk for glare, occlusion or unusual objects (`https://www.iso.org/standard/77490.html`, `https://www.iso.org/standard/78954.html`, accessed 2026-12-26).
- **Production reality gap:** `ECU-AD-CA` is a shared functional channel rather than a separate production metal box; `ECU-CH-CA` and D2 brake/steer ECUs retain final actuation authority and their own diagnostics. Every ASIL, FTTI, cycle, timeout, hold-up power and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Figure 2 decomposition, coexistence, dependent failures): https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO 26262-4:2018 (system-level product development): https://www.iso.org/standard/68386.html — accessed 2026-12-26.
2. ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26.
3. UNECE UN R152 Supplement 6 to 02 series (ECE/TRANS/WP.29/2026/84, AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R157 Rev.1 (ALKS MRM aim <=4.0 m/s^2): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R151/R152 listing: https://unece.org/2020-16 — accessed 2026-12-26.
4. ISO 23150-1/-2/-20:2026 — Logical interface between sensors and data fusion unit: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Platform Design (SEooC): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26; AUTOSAR FO R24-11 — E2E Protocol Specification and Requirements on E2E: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26.
6. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html — accessed 2026-12-26; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html — accessed 2026-12-26; ISO 11898-1 (CAN FD): https://www.iso.org/standard/86384.html — accessed 2026-12-26.
7. ISO/SAE 21434:2021 (cybersecurity engineering): https://www.iso.org/standard/70918.html — accessed 2026-12-26; ISO 16750 environmental conditions: https://www.iso.org/standard/68392.html — accessed 2026-12-26; UN R10 EMC: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-10-uniform-provisions-concerning-electromagnetic-compatibility — accessed 2026-12-26.
8. Production partitioning and safety-island context: https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26.
9. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

