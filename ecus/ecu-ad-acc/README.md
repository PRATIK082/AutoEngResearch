# ECU-AD-ACC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

# ECU-AD-ACC — Adaptive Cruise Control ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-ACC` (Adaptive Cruise Control ECU, `USER-42`, domain D3 — ADAS & Autonomous Driving)  
**Host / SoC class / Stack / Safety / Placement:** `HPC-ADAS` · ADAS SoC partition · DDS, SOME/IP · ASIL-D *(illustrative)* · HPC (G3 primary, G1 supervisor split)  
**Input provenance:** `USER-42` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · `DERIVED` from [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. `ECU-AD-ACC` is an architecture-level **virtual ECU (vECU) partition** on `HPC-ADAS`, one of the 22 canonical `ECU-AD-*` functional/virtual anchors rather than a separate production metal ECU. All ASIL, FTTI, cycle, latency, headway, acceleration, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard or regulation with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-ACC-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-002`, `UC-AD-007`, `UC-AD-001`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-ACC-001` | Adaptive cruise control headway regulation with stop-and-go | `UC-AD-002` | Driver engagement, valid lead object, ego speed and gPTP lock | Speed/headway profile within comfort and actuator envelope *(illustrative)* | Lead-object loss → freeze headway briefly *(illustrative: 500 ms)* then cancel; timeout → driver takeover |
| `UC-ACC-002` | Speed-limit assist reconciliation with `ECU-AD-TSR` and `ECU-AD-MAP` | `UC-AD-007` | Front camera calibrated, map tile or sign confidence valid | Conservative speed limit applied to ACC setpoint with HMI notice | Low sign confidence or map/sign conflict → conservative limit and HMI note; no acceleration above limit |
| `UC-ACC-003` | Driver pedal override and AEBS priority arbitration | `UC-AD-001` | `ECU-AD-CA` AEBS path healthy, pedal sensors live | Driver pedal input immediately overrides ACC; AEBS emergency decel overrides ACC request | Override stuck or AEBS disagreement → cancel ACC and delegate to `SAFETY-ISLAND` |
| `UC-ACC-004` | Longitudinal support under L3 ODD supervision and AEBS/ADS mutual exclusion | `UC-AD-010` | `VAR-PSUV-001` hardware present, dual-channel diversity healthy | ACC longitudinal request conforms to ODD; AEBS path deactivated while ADS active and automatically reactivated on ADS deactivation per UN R152 Supp. 6 draft paras 5.4.4.1–5.4.4.2 | ODD exit, dual-channel mismatch or supervisor fault → transition demand / MRM via `SAFETY-ISLAND` |
| `UC-ACC-005` | Cold start, calibration verification, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed headway/envelope calibration hash accepted, UDS/DoIP reachable | Boot or calibration hash mismatch → retain previous valid calibration, golden slot rollback, fail-silent ACC |

Diagram D3 — Use-case to SWC allocation (traces all `UC-ACC-*`, `REQ-ACC-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-ACC-001 headway stop and go"] --> S1["SWC-AD-ACC-HEADWAY"]
  U2["UC-ACC-002 speed limit assist"] --> S2["SWC-AD-ACC-SPEEDPROFILE"]
  U3["UC-ACC-003 override and AEBS priority"] --> S3["SWC-AD-ACC-ARBITER"]
  U4["UC-ACC-004 L3 ODD interlock"] --> S3
  U5["UC-ACC-005 bring-up calibration and OTA"] --> S4["SWC-AD-ACC-REQTX"]
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> O1["SAFETY-ISLAND VCU and ESC"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-ACC-<TYPE>-NNN` and trace back to canonical `ECU-AD-ACC` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-FUN-001` | `ECU-AD-ACC` shall select a lead object from `WorldModel` using the ego lane corridor, range/range-rate bounds and time-to-collision gating, and compute a time-gap headway target. **Status**: Approved | ASIL-D *(illustrative)* / P1 | `UTP-ACC-001`, `ITP-ACC-003` | `ECU-AD-ACC`, `REQ-AD-FUN-003`; `UC-ACC-001` |
| `REQ-ACC-FUN-002` | `ECU-AD-ACC` shall compute a smooth target speed and acceleration/deceleration profile bounded by driver setpoint, `SpeedLimit`, road grade and actuator capability. **Implements**: `SWE1-ACC-001` | ASIL-D *(illustrative)* / P1 | `UTP-ACC-002`, `ITP-ACC-004` | `ECU-AD-ACC`, `REQ-AD-FUN-003`; `UC-ACC-001`, `UC-ACC-002` |
| `REQ-ACC-FUN-003` | `ECU-AD-ACC` shall arbitrate its request against driver pedal override, AEBS emergency deceleration from `ECU-AD-CA`, active ADS mode from `ECU-AD-DC` and independent supervisor agreement, cancelling its own request whenever another authority wins. | ASIL-D *(illustrative)* / P1 | `STP-ACC-006`, `ITP-ACC-005` | `ECU-AD-ACC`, `REQ-AD-SAF-001`, `REQ-AD-FUN-011`; `UC-ACC-003`, `UC-ACC-004` |
| `REQ-ACC-FUN-004` | `ECU-AD-ACC` shall publish active/cancelled state, target headway, lead-track ID, requested acceleration, degradation flags and cancellation reason to `ECU-AD-DC`, `ECU-AD-CA` and `ECU-SY-EDR`. | ASIL-B/D *(illustrative)* / P2 | `ITP-ACC-006` | `ECU-AD-ACC`, `REQ-AD-DIA-004`; `UC-ACC-004`, `UC-ACC-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-PRF-001` | Headway and speed-profile computation shall complete within a 20 ms cycle *(illustrative)*; a deadline miss exceeding 50 ms *(illustrative)* shall cancel the request and set `DEGRADED_PERCEPTION`. | ASIL-D *(illustrative)* / P1 | `STP-ACC-004` (HIL timestamp trace) | `ECU-AD-ACC`, `REQ-AD-PRF-002`, `REQ-AD-PRF-004`; `UC-ACC-001` |
| `REQ-ACC-PRF-002` | Longitudinal motion-request CAN FD frames shall transmit at 10 ms with 30 ms reception timeout and 3-cycle debounce *(illustrative)*; gPTP capture-timestamp alignment shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-007`, `STP-ACC-005` | `ECU-AD-ACC`, `REQ-AD-PRF-003`, `REQ-AD-PRF-004`; `UC-ACC-001` |
| `REQ-ACC-PRF-003` | Driver override and AEBS priority suppression shall take effect within the next 10 ms request cycle *(illustrative)* and in any case within the 100–150 ms end-to-end FTTI budget *(illustrative)* with ASIL-D supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-007` (override and AEBS fault injection) | `ECU-AD-ACC`, `REQ-AD-PRF-001`; `UC-ACC-003` |
| `REQ-ACC-PRF-004` | The ASIL-D `ECU-AD-ACC` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so safety checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-008` (load and DVFS stress) | `ECU-AD-ACC`, `REQ-AD-PRF-007`; `UC-ACC-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-SAF-001` | `ECU-AD-ACC` implements the allocation of Safety Goal `SG-AD-001` (no unintended acceleration or deceleration from a perception or software fault): ASIL-D *(illustrative)* request integrity decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative decomposition pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-ACC-001`, `STP-ACC-008`, fault injection | `ECU-AD-ACC`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-ACC-001`, `UC-ACC-004` |
| `REQ-ACC-SAF-002` | Technical Safety Requirement `TSR-ACC-001`: detection of E2E CRC/counter faults, timestamp discontinuities, lead-target drop, implausible `SpeedLimit`, override/AEBS arbitration fault and envelope violation shall within the FTTI budget drive the safe state (fail-silent cancellation, `ACC_CANCELLED`, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-009`, `ITP-ACC-009` | `ECU-AD-ACC`, `REQ-AD-SAF-005`; `UC-ACC-001`, `UC-ACC-003` |
| `REQ-ACC-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `ECU-AD-ACC` partition and QM NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-ACC-010`, `ITP-ACC-010` | `ECU-AD-ACC`, `REQ-AD-SAF-004`; `UC-ACC-004` |
| `REQ-ACC-SAF-004` | SOTIF measures per ISO 21448:2022 shall address cut-in/cut-out, stationary-vehicle occlusion, low-radar-reflectivity targets, rain/ice attenuation and adversarial speed-sign recognition by cross-modality plausibility, time-gap hysteresis, ODD restriction and degradation flags when no E/E fault is present; UN R152 AEBS envelope (G13) remains the minimum emergency-braking acceptance context and is never suppressed by ACC. | ASIL-B/D *(illustrative)* / P1 | `ATP-ACC-002` (scenario catalogue) | `ECU-AD-ACC`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-ACC-001`, `UC-ACC-002`, `UC-ACC-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-SEC-001` | `WorldModel`, `SpeedLimit`, driver-setpoint and request-release messages shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on CAN FD; Communication Management Identity and Access Management shall authorise every `ara::com` subscription. | CAL 3 *(assumption)* / P1 | `ITP-ACC-011`, `STP-ACC-011` | `ECU-AD-ACC`, `REQ-AD-SEC-001`; `UC-ACC-001` |
| `REQ-ACC-SEC-002` | Secure boot with signed images, signed headway/envelope calibration payloads and model-hash verification shall gate activation of `ECU-AD-ACC`; a signature failure shall select the golden A/B slot, cancel longitudinal requests and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-ACC-012` | `ECU-AD-ACC`, `REQ-AD-SEC-002`; `UC-ACC-005` |
| `REQ-ACC-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-ACC-013` | `ECU-AD-ACC`, `REQ-AD-SEC-004`; `UC-ACC-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-DIA-001` | `ECU-AD-ACC` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-D / P1 | `ITP-ACC-014` | `ECU-AD-ACC`, `REQ-AD-DIA-001`; `UC-ACC-005` |
| `REQ-ACC-DIA-002` | Lead-target drop, E2E counter/timeout, implausible `SpeedLimit`, driver-override fault, AEBS arbitration conflict and calibration checksum faults shall set `U1A12` (ACC cancelled, canonical D3 derivation) and sub-fault DTCs `U1A56`–`U1A5C` *(assumption; OEM allocation pending)*, and set the matching ACC degradation bit in `ECU-AD-DC` health DID. | ASIL-B/D *(illustrative)* / P1 | `STP-ACC-012`, `ITP-ACC-015` | `ECU-AD-ACC`, `REQ-AD-DIA-002`; `UC-ACC-001`, `UC-ACC-003` |
| `REQ-ACC-DIA-003` | Calibration routines (`0x31` RID for time-gap map, maximum acceleration/deceleration, jerk limits and speed-limit hysteresis) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-ACC-016` | `ECU-AD-ACC`, `REQ-AD-DIA-003`; `UC-ACC-005` |
| `REQ-ACC-DIA-004` | `ECU-AD-ACC` shall expose DID values for cancellation reason, target headway, selected lead-track ID, last requested acceleration, override/AEBS state and last pre-event speed profile *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-ACC-013` | `ECU-AD-ACC`, `REQ-AD-DIA-004`; `UC-ACC-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate L2 ACC stop-and-go with regenerative-braking-aware deceleration and standard time-gap settings *(illustrative)*; L3 ODD interlock is not required. | QM–ASIL-D *(illustrative)* / P1 | `ATP-ACC-003` | `ECU-AD-ACC`, `REQ-AD-CFG-001`; `UC-ACC-001` |
| `REQ-ACC-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable map speed-limit preview, full speed-range ACC and L3 ODD interlock with `ECU-AD-ADS` / `ECU-AD-DC` *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-ACC-004` | `ECU-AD-ACC`, `REQ-AD-CFG-002`; `UC-ACC-002`, `UC-ACC-004` |
| `REQ-ACC-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select extended headway and longer stopping-distance calibration plus heavy-vehicle deceleration envelope *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent ACC activation. | ASIL-D *(illustrative)* / P1 | `ATP-ACC-005`, `ITP-ACC-017` | `ECU-AD-ACC`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-ACC-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-IF-001` | Front-object and radar ingress shall follow ISO 23150-1/-2/-11/-20:2026 logical semantics (potentially moving objects, radar detection level, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-018` (schema conformance) | `ECU-AD-ACC`, `REQ-AD-IF-001`; `UC-ACC-001` |
| `REQ-ACC-IF-002` | Consumers shall process sensor and `WorldModel` data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, m/s^2, Nm) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-019` | `ECU-AD-ACC`, `REQ-AD-IF-002`; `UC-ACC-002` |
| `REQ-ACC-IF-003` | Safety-related periodic `WorldModel`, `SpeedLimit` and longitudinal motion-request streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-ACC-ARBITER` and `SWC-AD-ACC-REQTX` shall implement the consumer reaction and timeout supervision. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-020` (E2E fault injection) | `ECU-AD-ACC`, `REQ-AD-IF-003`; `UC-ACC-001` |
| `REQ-ACC-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-ACC` shall publish `AccStatus` DDS and E2E/SecOC-protected CAN FD requests to `SAFETY-ISLAND` → `ECU-PT-VCU` / `ECU-CH-ESC`, and consume `SpeedLimit` SOME/IP from `ECU-AD-TSR`. | ASIL-D *(illustrative)* / P1 | `STP-ACC-014`, `ITP-ACC-021` | `ECU-AD-ACC`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-ACC-002`, `UC-ACC-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-ENV-001` | Host hardware and front sensor modules shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for cabin-HPC and exterior radar-radome mounting locations. | QM–ASIL-D / P1 | `STP-ACC-015` (environmental qualification) | `ECU-AD-ACC`, `REQ-AD-ENV-001`; `UC-ACC-005` |
| `REQ-ACC-ENV-002` | Radar radome and camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and dedicated CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-016` (crank-dip test) | `ECU-AD-ACC`, `REQ-AD-ENV-002`; `UC-ACC-005` |
| `REQ-ACC-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM inference and non-safety logging; ASIL-D headway, speed-profile, arbiter and request runnables and the safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-017` (thermal chamber + DVFS stress) | `ECU-AD-ACC`, `REQ-AD-ENV-003`; `UC-ACC-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-ACC-001` Domain intent | ACC vECU delivers bounded longitudinal headway and speed requests with AEBS/ADS priority across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-ACC-001` | Vehicle acceptance of ACC and speed-limit assist intent | `ECU-AD-ACC` |
| `SYS.1` | `SYS1-ACC-001` Vehicle/system requirements | `SG-AD-001` ASIL-D *(illustrative)* allocation, UN R157 headway concepts, UN R152 AEBS priority, ISO 21448:2022 cut-in/stationary-obstacle scenario envelope, FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals | `ATP-ACC-002` | Proving-ground and scenario-catalogue acceptance including cut-in, glare and low-reflectivity cases | `ECU-AD-ACC`, `REQ-ACC-SAF-001`, `REQ-ACC-SAF-004` |
| `SYS.2` | `SYS2-ACC-001` System allocation and TSR | Allocate front sensors to `ZCU-FL`, `ECU-AD-ACC` to `HPC-ADAS` ASIL-D partition, longitudinal firewall and AEBS priority to `SAFETY-ISLAND`; `TSR-ACC-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-ACC-001` | System/HIL test of partitioning, override/AEBS precedence, FFI and safe-state | `ECU-AD-ACC`, `REQ-ACC-SAF-002` |
| `HWE` | `HWE-ACC-001` Hardware requirements | ADAS SoC + lockstep safety MCU, 100/1000BASE-T1 TSN MAC, CAN FD transceiver, HSM, independent power/clock, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-ACC-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-ACC`, `ECU-PT-VCU`, `ECU-CH-ESC` |
| `SWE.1` | `SWE1-ACC-001` Software requirements / SSR | ISO 23150 lead-object semantics, capability vector, timestamp-based processing, E2E Profile 5 check + reaction, headway/speed-limit hysteresis, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-ACC-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-ACC`, `REQ-ACC-FUN-002`, `REQ-ACC-IF-003` |
| `SWE.2` | `SWE2-ACC-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-D partition, Classic safety-MCU supervisor via RTE/VFB | SWE.2 | Software architectural design | `ITP-ACC-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-ACC` |
| `SWE.3` | `SWE3-ACC-001` Module / detailed design | Lead-object selection gate, time-gap controller, speed-profile jerk limiter, arbitration priority table and bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-ACC-001` | Module unit test with cut-in, stationary-target, speed-limit and fault-input vectors | `ECU-AD-ACC` |
| `SWE.4` | `SWE4-ACC-001` Code-level design | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter and timestamp guard before transmission, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-ACC-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-D guards)*, WCET and memory measurement | `ECU-AD-ACC` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-ACC-001`..`ATP-ACC-005` | `DOM-ACC-001`, `SYS1-ACC-001` | `REQ-ACC-FUN-*`, `REQ-ACC-SAF-001`, `REQ-ACC-SAF-004`, `REQ-ACC-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-ACC-001..005` scenarios pass; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-ACC-001`..`STP-ACC-017` | `SYS2-ACC-001`, `HWE-ACC-001` | `SYS2-ACC-001`, `HWE-ACC-001` | `**Status**: Approved` on `HWE` | HIL fault injection passes; FFI, override/AEBS precedence, timebase and power/thermal budgets verified |
| Integration | `ITP-ACC-001`..`ITP-ACC-021` | `SWE1-ACC-001`, `SWE2-ACC-001` | `SWE1-ACC-001`, `SWE2-ACC-001` | `**Status**: Approved` on `SWE.2` | ISO 23150:2026 schema, `ara::adi::sensoritf` capability vector, E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-ACC-001`..`UTP-ACC-002` | `SWE3-ACC-001`, `SWE4-ACC-001` | `SWE3-ACC-001`, `SWE4-ACC-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-ACC-001` through `UTP-ACC-002`):

```mermaid
flowchart LR
  D["DOM-ACC-001"] --> S1["SYS1-ACC-001"]
  S1 --> S2["SYS2-ACC-001"]
  S2 --> H["HWE-ACC-001"]
  H --> W1["SWE1-ACC-001"]
  W1 --> W2["SWE2-ACC-001"]
  W2 --> W3["SWE3-ACC-001"]
  W3 --> W4["SWE4-ACC-001"]
  A["ATP-ACC-001"] -.->|"Verifies"| S1
  ST["STP-ACC-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-ACC-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-ACC-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-ACC-HEADWAY` (`ACC-Headway`) | Lead-object selection, lane corridor gating and time-gap target computation | ASIL-D | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` ASIL-D partition | In: `WorldModel` lead tracks, `TimeStamp_gPTP`, signed headway calibration; Out: `LeadTarget` (ID, range, range-rate, TTC, time-gap target) |
| `SWC-AD-ACC-SPEEDPROFILE` (`ACC-SpeedProfile`) | Target speed, acceleration/deceleration profile, jerk limiting and speed-limit reconciliation | ASIL-D | Adaptive Platform ASIL-D partition, static resource group | In: `LeadTarget`, `SpeedLimit`, driver setpoint, `VehicleDynamics`; Out: `LongitudinalProfile` (a_target, v_target, limit source) |
| `SWC-AD-ACC-ARBITER` (`ACC-Arbiter`) | Pedal override, AEBS priority, ADS/ODD interlock and supervisor agreement gate with explicit fail-safe branch | ASIL-D | Adaptive Platform ASIL-D partition + dual-inverted Classic safety-MCU latch | In: `LongitudinalProfile`, `DriverOverride`, `ActiveMode`, `AebsPriority`, `SupervisorVerdict`; Out: `ReleaseEnable` (dual-inverted) or `Suppress` |
| `SWC-AD-ACC-REQTX` (`ACC-ReqTx`) | E2E/SecOC encoding, 10 ms CAN FD request publication, health and UDS/DID/RID gateway | ASIL-D | Adaptive Platform ASIL-D partition + Classic CAN FD supervision via RTE/VFB | In: `LongitudinalProfile`, `ReleaseEnable`, E2E status, UDS requests; Out: CAN FD VCU/ESC request via `SAFETY-ISLAND`, `AccStatus` DDS, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-ACC-FUN-001..003`, `REQ-ACC-SAF-002`, `REQ-ACC-SAF-004`):

```mermaid
flowchart TD
  A["WorldModel lead objects and SpeedLimit with gPTP stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A12 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E Profile 5 OK?"}
  C -->|"no"| Y["Quarantine source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["HEADWAY lead selection and time-gap target"]
  D --> E{"Lead track or free-road mode plausible?"}
  E -->|"no"| Y
  E -->|"yes"| F["SPEEDPROFILE acceleration and jerk limits"]
  F --> G{"Driver pedal override or AEBS / ADS priority active?"}
  G -->|"yes"| Z
  G -->|"no"| H{"Supervisor agreement and dual-inverted enable OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["REQTX E2E Profile 5 and SecOC CAN FD"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-ACC-PRF-001`, `REQ-ACC-PRF-003`, `REQ-ACC-SAF-002`, `STP-ACC-009`):

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant TSR as "ECU-AD-TSR"
  participant HW as "SWC-AD-ACC-HEADWAY"
  participant SP as "SWC-AD-ACC-SPEEDPROFILE"
  participant ARB as "SWC-AD-ACC-ARBITER"
  participant RQ as "SWC-AD-ACC-REQTX"
  participant ISL as "SAFETY-ISLAND supervisor"
  SF->>HW: "WorldModel lead tracks and gPTP stamp"
  TSR->>SP: "SpeedLimit SOME/IP service"
  HW->>SP: "LeadTarget with time-gap target"
  SP->>ARB: "LongitudinalProfile and a_target"
  ARB->>RQ: "ReleaseEnable dual-inverted"
  RQ->>ISL: "CAN FD request with E2E Profile 5 and SecOC"
  Note over SF,ISL: "Fault injection: stationary cut-in and AEBS emergency decel"
  SF-->>HW: "Sudden close-range stationary target"
  HW->>SP: "TTC below headway threshold"
  SP->>ARB: "Maximum comfortable decel then AEBS priority"
  ARB->>RQ: "Invalidate ReleaseEnable and set U1A12"
  RQ->>ISL: "Cancellation frame and AEBS delegation"
```

Diagram D7 — `ECU-AD-ACC` operating state machine (traces `REQ-ACC-SAF-002`, `REQ-ACC-DIA-001`, `UC-ACC-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and lead bring-up" as SYNC
  state "ACTIVE_CRUISE speed and headway control" as CRUISE
  state "ACTIVE_STOPGO standstill and creep hold" as STOPGO
  state "CANCELLED driver override or lead loss" as CANC
  state "FAIL_SILENT no request publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> CRUISE : "gPTP lock and engaged by driver"
  CRUISE --> STOPGO : "lead stop below 3 km/h assumption"
  STOPGO --> CRUISE : "lead departs and driver resumes"
  CRUISE --> CANC : "driver pedal override or AEBS priority"
  STOPGO --> CANC : "lead drop or headway timer expiry"
  CANC --> CRUISE : "re-engaged by driver with healthy inputs"
  CANC --> SILENT : "supervisor disagreement or E2E debounce trip"
  CRUISE --> SILENT : "envelope violation or deadline miss"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 `SWC-AD-ACC-HEADWAY` — Lead-Object Selection and Time-Gap Target

**Responsibility:** time-align `WorldModel` lead-object tracks, select the in-path lead by lane corridor and TTC gating, and compute the target time gap with cut-in/cut-out hysteresis. Traces `REQ-ACC-FUN-001`, `REQ-ACC-PRF-001`, `REQ-ACC-IF-001`, `REQ-ACC-SAF-004`, `UTP-ACC-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `WorldModel` | in | `ECU-AD-SF` | 20 ms *(illustrative)* | m, m/s, s; DDS QoS deadline/liveliness, E2E Profile 5, MACsec |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `HeadwayCal` | in | `SWC-AD-ACC-REQTX` | boot + on calibration | Signed time-gap and corridor table, CRC and version |
| `LeadTarget` | out | `SWC-AD-ACC-SPEEDPROFILE` | 20 ms *(illustrative)* | Lead ID, range, range-rate, TTC, time-gap target, degradation |

Diagram D8 — `HEADWAY` block architecture:

```mermaid
flowchart LR
  IN["E2E check and capture-timestamp latch"] --> COR["Ego-lane corridor filter"]
  COR --> TTC["Range-rate and TTC gate"]
  TTC --> HYST["Lead selection with cut-in hysteresis"]
  CAL["Signed headway calibration"] --> HYST
  HYST --> OUT["LeadTarget publisher"]
  HYST --> DEG["Source degradation flags"]
```

Diagram D9 — `HEADWAY` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive WorldModel lead tracks"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report U1A57"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Filter by lane corridor with bounded loops"]
  D --> G{"Plausible lead or free-road condition?"}
  G -->|"no"| H["Hold last lead for 500 ms assumption then request cancel"]
  G -->|"yes"| I["Compute time gap and TTC with hysteresis"]
  I --> J["Publish LeadTarget"]
  E --> K["3-cycle debounce assumption then U1A12 cancellation"]
  F --> K
```

Diagram D10 — `HEADWAY` normal and fault sequence:

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant E2E as "E2E supervision"
  participant SEL as "Lead corridor and TTC"
  participant SP as "SPEEDPROFILE"
  SF->>E2E: "WorldModel with counter CRC DataID"
  E2E->>SEL: "Verified lead tracks and capture time"
  SEL->>SP: "LeadTarget with time-gap target"
  Note over SF,SP: "Fault injection: stationary cut-in and radar dropout"
  SF-->>E2E: "Close-range stationary target then E2E counter jump"
  E2E->>SEL: "Quarantine radar track after 3-cycle debounce assumption"
  SEL->>SP: "TTC collapse then cancellation request"
```

**Scheduling / calibration / failure modes:** `ACC_LeadSelect()` 20 ms periodic *(illustrative)*, WCET 2–4 ms *(assumption)*; static candidate cap *(assumption: <=32 tracks)*; signed headway calibration via `0x31` with monotonic version. Faults: `U1A12` ACC cancelled, `U1A56` timestamp discontinuity (1-cycle), `U1A57` E2E CRC/counter (3-cycle), `U1A58` lead-target drop/implausible TTC (500 ms hold). `Dem_ReportErrorStatus()` on debounced faults; no heap or recursion; MISRA C:2025 / CERT C compliant.

### 6.2 `SWC-AD-ACC-SPEEDPROFILE` — Target Speed, Acceleration and Jerk Limiting

**Responsibility:** transform `LeadTarget`, driver setpoint and `SpeedLimit` into a smooth, jerk-limited longitudinal acceleration/speed profile bounded by vehicle and actuator capability. Traces `REQ-ACC-FUN-002`, `REQ-ACC-PRF-004`, `REQ-ACC-SAF-002`, `UTP-ACC-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LeadTarget` | in | `SWC-AD-ACC-HEADWAY` | 20 ms *(illustrative)* | Range, range-rate, time gap, TTC |
| `SpeedLimit` | in | `ECU-AD-TSR` / `ECU-AD-MAP` | 20–100 ms *(illustrative)* | m/s, confidence, source; SOME/IP + DDS QoS deadline |
| `VehicleDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` | 10 ms *(illustrative)* | m/s, a_actual, grade; E2E Profile 5 |
| `LongitudinalProfile` | out | `SWC-AD-ACC-ARBITER` | 10 ms *(illustrative)* | a_target in m/s^2, v_target in m/s, limit source, digest |

Diagram D11 — `SPEEDPROFILE` block architecture:

```mermaid
flowchart LR
  LT["LeadTarget and driver setpoint"] --> GAP["Time-gap error to desired acceleration"]
  SL["SpeedLimit and map preview"] --> LIM["Conservative speed ceiling"]
  VD["VehicleDynamics and grade"] --> COMP["Feed-forward grade and drag compensation"]
  GAP --> JERK["Jerk-limited profile and actuator clamp"]
  LIM --> JERK
  COMP --> JERK
  JERK --> DIG["Profile digest and bound status"]
  DIG --> OUT["LongitudinalProfile publisher"]
```

Diagram D12 — `SPEEDPROFILE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate LeadTarget, SpeedLimit and dynamics"] --> B{"SpeedLimit E2E and confidence OK?"}
  B -->|"no"| Z["Suppress and report U1A58"]
  B -->|"yes"| C{"SpeedLimit and map conflict?"}
  C -->|"yes"| D["Select conservative lower limit and HMI note"]
  C -->|"no"| E["Compute time-gap acceleration request"]
  D --> E
  E --> F{"a_target within acceleration and jerk envelope?"}
  F -->|"no"| G["Clamp to envelope and set CLIPPED flag"]
  F -->|"yes"| H["Compute profile digest"]
  G --> H
  H --> I["Publish LongitudinalProfile"]
```

Diagram D13 — `SPEEDPROFILE` sequence:

```mermaid
sequenceDiagram
  participant HW as "HEADWAY"
  participant TSR as "ECU-AD-TSR"
  participant VD as "VehicleDynamics"
  participant SP as "SPEEDPROFILE"
  participant ARB as "ARBITER"
  HW->>SP: "LeadTarget and time-gap target"
  TSR->>SP: "SpeedLimit with confidence"
  VD->>SP: "Ego speed grade and acceleration"
  SP->>ARB: "LongitudinalProfile and digest"
  Note over TSR,ARB: "Fault injection: implausible speed limit"
  TSR-->>SP: "Conflicting sign and map speed values"
  SP->>ARB: "Conservative limit or U1A58 suppression"
```

**SWE.3 / SWE.4 design rules:** fixed-point scaling *(assumption)*, compile-time acceleration/jerk tables, bounded loops, dual-inverted enable storage, explicit initialisation and MISRA C:2025 / CERT C compliance; scheduling `ACC_Profile()` 10 ms *(illustrative)*, WCET 1–3 ms *(assumption)*.

### 6.3 `SWC-AD-ACC-ARBITER` — Driver Override, AEBS Priority and Supervisor Gate

**Responsibility:** arbitrate driver pedal override, AEBS emergency deceleration priority, `ECU-AD-DC` active mode / ODD status and `SAFETY-ISLAND` supervisor verdict; hold the dual-inverted release enable only when all gates pass. Traces `REQ-ACC-FUN-003`, `REQ-ACC-SAF-001`, `REQ-ACC-SEC-001`, `UTP-ACC-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `DriverOverride` | in | Pedal sensors / `ECU-PT-VCU` | 10 ms *(illustrative)* | Pedal state, torque request; E2E Profile 5, SecOC |
| `AebsPriority` | in | `ECU-AD-CA` / `ECU-AD-DC` | 10 ms *(illustrative)* | AEBS active/cancel request, E2E Profile 5 |
| `ActiveMode` / `ODDStatus` | in | `ECU-AD-DC` | 10–20 ms *(illustrative)* | SOME/IP service, DDS QoS deadline |
| `SupervisorVerdict` | in | `ECU-AD-CA` / `ECU-AD-CTRL` | 10 ms *(illustrative)* | Independent agreement / cancellation, E2E Profile 5 |
| `ReleaseEnable` | out | `SWC-AD-ACC-REQTX` | 10 ms *(illustrative)* | Dual-inverted 16-bit safety enable + reason code |

Diagram D14 — `ARBITER` block architecture:

```mermaid
flowchart LR
  PED["Driver pedal override"] --> DIAG["Override plausibility and stuck-signal diagnosis"]
  AEBS["AebsPriority and ActiveMode"] --> PRIO["Authority priority table"]
  SUP["SupervisorVerdict"] --> VOTE["Dual-channel agreement check"]
  DIAG --> LATCH["Dual-inverted release latch"]
  PRIO --> LATCH
  VOTE --> LATCH
  LATCH --> OUT["ReleaseEnable or Suppress with reason"]
```

Diagram D15 — `ARBITER` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate override, AEBS, mode and supervisor inputs"] --> B{"Override E2E and plausibility OK?"}
  B -->|"no"| Z["Fail-safe: assume override active, invalidate ReleaseEnable, U1A59"]
  B -->|"yes"| C{"Driver pedal override asserted?"}
  C -->|"yes"| Z
  C -->|"no"| D{"AEBS emergency deceleration or ADS mode interlock active?"}
  D -->|"yes"| Z
  D -->|"no"| E{"Supervisor agreement OK?"}
  E -->|"no"| Z
  E -->|"yes"| F["Set dual-inverted ReleaseEnable"]
```

Diagram D16 — `ARBITER` sequence:

```mermaid
sequenceDiagram
  participant PED as "Driver pedal and VCU"
  participant CA as "ECU-AD-CA AEBS"
  participant ARB as "ARBITER"
  participant ISL as "SAFETY-ISLAND supervisor"
  participant RQ as "REQTX"
  PED->>ARB: "DriverOverride and pedal torque E2E"
  CA->>ARB: "AebsPriority state"
  ISL->>ARB: "SupervisorVerdict agreement"
  ARB->>RQ: "ReleaseEnable dual-inverted"
  Note over PED,RQ: "Fault injection: AEBS emergency deceleration"
  CA-->>ARB: "AebsPriority asserted"
  ARB->>RQ: "Invalidate ReleaseEnable and report U1A12"
```

**Calibration / failure modes:** override threshold and AEBS priority hysteresis signed DID behind `0x27` or `0x29`; `U1A12` ACC cancelled, `U1A59` override fault, `U1A5A` AEBS arbitration conflict, `U1A5B` supervisor mismatch. Latch dual-inverted; any bit-flip or timeout invalidates release. Scheduling: `ACC_Arbitrate()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*.

### 6.4 `SWC-AD-ACC-REQTX` — E2E/SecOC Request Transmission and Diagnostic Gateway

**Responsibility:** protect and publish the 10 ms CAN FD longitudinal request through `SAFETY-ISLAND`, publish `AccStatus` DDS, and serve UDS `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37` diagnostics, signed calibration and A/B rollback. Traces `REQ-ACC-DIA-001..004`, `REQ-ACC-IF-003`, `REQ-ACC-SEC-002`, `UC-ACC-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LongitudinalProfile` | in | `SWC-AD-ACC-SPEEDPROFILE` | 10 ms *(illustrative)* | a_target, v_target, digest |
| `ReleaseEnable` | in | `SWC-AD-ACC-ARBITER` | 10 ms *(illustrative)* | Dual-inverted enable |
| `Longitudinal Request` | out | `SAFETY-ISLAND` → `ECU-PT-VCU` / `ECU-CH-ESC` | 10 ms *(illustrative)* | CAN FD, E2E Profile 5, SecOC MAC |
| `AccStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM`, `ECU-SY-EDR` | 10 ms + event *(illustrative)* | DDS / SOME/IP, degradation mask and DID snapshot |

Diagram D17 — `REQTX` block architecture:

```mermaid
flowchart LR
  REQ["LongitudinalProfile and ReleaseEnable"] --> GATE{"Dual-inverted enable valid?"}
  GATE -->|"no"| CANCEL["Emit cancellation frame and report DTC"]
  GATE -->|"yes"| P5["AUTOSAR E2E Profile 5 protect"]
  P5 --> MAC["SecOC MAC and CAN FD transmit"]
  MAC --> MON["Transmission deadline and ACK monitor"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `REQTX` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Prepare 10 ms longitudinal request"] --> B{"ReleaseEnable dual-inverted pair valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A12"]
  B -->|"yes"| C{"E2E Profile 5 and SecOC context healthy?"}
  C -->|"no"| Z
  C -->|"yes"| D{"CAN FD ACK and deadline within 30 ms assumption?"}
  D -->|"no"| E["3-cycle debounce then U1A57 and request cancel"]
  D -->|"yes"| F["Publish request and AccStatus"]
```

Diagram D19 — `REQTX` calibration and signed A/B rollback sequence (traces `UC-ACC-005`, `REQ-ACC-SEC-002`, `REQ-ACC-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant RQ as "SWC-AD-ACC-REQTX"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>RQ: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>RQ: "0x31 signed headway and envelope calibration"
  RQ->>HSM: "Verify signature and checksum"
  HSM-->>RQ: "Verification verdict"
  alt "signature valid"
    RQ->>NVM: "Commit calibration with monotonic version"
    RQ-->>TST: "0x31 positive response"
  else "signature invalid"
    RQ->>NVM: "Retain previous valid calibration"
    RQ->>DEM: "Report U1A5A and security event"
    RQ-->>TST: "0x31 negative response"
  end
  OTA->>RQ: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  RQ->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>RQ: "Activate new slot"
  else "hash invalid"
    HSM-->>RQ: "Roll back to golden slot and fail-silent"
    RQ->>DEM: "Report U1A5B"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Lead-target drop / ACC cancelled | Lead hold timer and confidence threshold | 500 ms *(illustrative)* | `U1A12` | `0x19`, `0x22` DID cancellation reason, cancel request, driver takeover HMI |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A56` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| E2E CRC / counter / CAN FD ACK loss | AUTOSAR E2E Profile 5 `E2E_P05Check` and ACK monitor | 3 cycles *(illustrative)* | `U1A57` | `0x19`, cancel request, set degradation bit |
| Implausible `SpeedLimit` or lead TTC | Confidence, range and map/sign reconciliation | 3 cycles *(illustrative)* | `U1A58` | `0x19`, conservative limit or cancellation |
| Driver-override stuck / stale | Override plausibility and E2E | 1–3 cycles *(illustrative)* | `U1A59` | `0x19`, assume override active and cancel ACC |
| AEBS arbitration conflict or supervisor mismatch | `AebsPriority` and independent evaluator verdict | 1 cycle *(illustrative)* | `U1A5A` / `U1A5B` | `0x19`, immediate cancellation and AEBS delegation |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A5C` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A12`, `U1A56`–`U1A5C` *(assumption)* with status mask and snapshot | `REQ-ACC-DIA-001`, `REQ-ACC-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Cancellation reason, target headway, lead-track ID, last a_target, override/AEBS state, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-ACC-DIA-003`, `REQ-ACC-DIA-004`, `REQ-ACC-SEC-003` |
| Routine control | UDS `0x31` | Time-gap map, acceleration/deceleration and jerk limits, speed-limit hysteresis; signed payload, checksum and monotonic version before NvM commit | `REQ-ACC-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-ACC-SEC-002`, `UC-ACC-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-ACC-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-ACC-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with supervisor sub-chain <20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Radar/camera capture and gPTP timestamp | `ECU-AD-FR`, `ECU-AD-CAM-F`, `ZCU-FL` | 0–20 ms *(assumption)* | Frame quarantine on timestamp jump or >100 ms timeout *(illustrative)* |
| `WorldModel` lead tracks and `SpeedLimit` | `ECU-AD-SF`, `ECU-AD-TSR` | 20 ms *(illustrative)* | Degrade lead source, `DEGRADED_PERCEPTION` |
| `HEADWAY` lead selection and time gap | `SWC-AD-ACC-HEADWAY` | 2–4 ms *(assumption)* | Truncate tracks to static cap, hold then cancel |
| `SPEEDPROFILE` acceleration and jerk limit | `SWC-AD-ACC-SPEEDPROFILE` | 1–3 ms *(assumption)* | Clamp to envelope or suppress on implausible limit |
| `ARBITER` and `REQTX` E2E/SecOC | `SWC-AD-ACC-ARBITER`, `SWC-AD-ACC-REQTX` | 1–3 ms *(assumption)* | Invalidate dual-inverted enable, fail-silent cancellation |
| Independent supervisor and AEBS check | `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | <20 ms *(illustrative)* | Request cancellation or AEBS/MRM via D2/D1 |
| **Total lead perception to supervisor decision** | `ECU-AD-ACC` + `SAFETY-ISLAND` | **<=50 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for VCU/ESC actuation and AEBS |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-ACC` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**. Production ACC typically shares a domain controller with LKA, AEB and sensor fusion (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)); the four named SWCs are a virtual-ECU partition decomposition.
- **UN R152 AEBS envelope (G13):** UN R152 02 series plus 2026 Supplement 6 defines concrete M1/N1 rear-end AEBS test envelopes (passenger car, pedestrian, bicycle) and AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.2 (adopted June 2026, entry into force pending). `ECU-AD-ACC` is a comfort/longitudinal controller and must never suppress or delay the AEBS path; `ECU-AD-DC` owns mode interlock and `ECU-AD-CA` owns independent emergency deceleration.
- **UN R157 headway and MRM:** UN R157 Rev.1 (01 series) provides ALKS transition-demand and MRM concepts (MRM deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, reactivation only after a new engine start/run cycle). `ECU-AD-ACC` respects those bounds only as an ODD-supervised participant; this dossier makes no general L3 type-approval claim.
- **ISO 23150:2026 series and AUTOSAR:** ISO 23150:2023 is withdrawn and replaced by ISO 23150-1:2026, -2:2026, -11/-12/-13/-14:2026 and -20:2026; ISO 23150 defines a *logical* interface only, so GMSL2 / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds it as non-platform `ara::com` services, `SWS_ADI_00005` mandates processing by package timestamp, and ADI excludes sensor control — calibration therefore routes through UDS `0x31` / OEM service. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID. Event-based `SpeedLimit` topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** cut-in/cut-out, stationary-vehicle occlusion, low reflectivity and adverse weather are functional insufficiencies with no E/E fault; cross-modality plausibility, headway hysteresis and scenario-based V&V per ISO 34505:2025 are required in addition to ASIL-D E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ domain controllers are ASIL-D **fail-silent without redundancy**, so `ECU-AD-ACC` cancels or suppresses longitudinal requests on fault rather than sustaining headway control; dual-compute diversity and UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) are **forward-looking L3/L4** system properties pending OEM homologation and G2 evidence.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, headway, acceleration, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including radar chirp-to-object timestamp latency and the OEM ISO 26262-9:2018 Clause 5.4.9 / Table 1 decomposition tuple.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -11:2026, -20:2026 (sensor-to-fusion logical interface, object-level, radar-specific and sensor health/performance) and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features (IEEE 802.1AS, Qbv, Qci, CB) and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 157 Rev.1 (ALKS transition demand, MRM <=4.0 m/s^2 aim and restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 (02 series + Supplement 6 draft, AEBS M1/N1 envelope and paras 5.4.4.1–5.4.4.2): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf · https://unece.org/2020-16 — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

