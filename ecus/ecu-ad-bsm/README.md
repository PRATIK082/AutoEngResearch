# ECU-AD-BSM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

# ECU-AD-BSM — Blind Spot Monitoring ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-BSM` (Blind Spot Monitoring ECU, `USER-43`, domain D3 — ADAS & Autonomous Driving)  
**Host / SoC class / Stack / Safety / Placement:** `HPC-ADAS` · ADAS SoC + corner radar · DDS, CAN FD · ASIL-B *(illustrative)* · HPC (G3 primary, G2 corner sensor termination)  
**Input provenance:** `USER-43` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · `DERIVED` from [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. `ECU-AD-BSM` is an architecture-level **virtual ECU (vECU) partition** on `HPC-ADAS`, one of the 22 canonical `ECU-AD-*` functional/virtual anchors rather than a separate production metal ECU. All ASIL, FTTI, cycle, latency, debounce, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard or regulation with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-BSM-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-004`, `UC-AD-001`, `UC-AD-005`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-BSM-001` | BSIS right-side bicycle detection during urban right turn | `UC-AD-004` | Corner radar and rear camera calibrated, bicycle 5–20 km/h at 0.9–4.25 m lateral separation *(UN R151 Amd.1 para 5.3.1.4)* | Information signal at last point of information with impact position 0–6 m from front-right corner; no signal required beyond 30 m rear / 7 m front | Corner radar loss → suppress warning and report `DEGRADED_PERCEPTION`; never actuates |
| `UC-BSM-002` | Stationary-object false-alarm rejection (traffic sign, parked car, cone) | `UC-AD-004` | Ego-speed and relative-velocity inputs valid | No warning for stationary roadside objects per UN R151 paras 6.5.8 and 6.7 | Relative-velocity gate or classification uncertain → conservative suppression with diagnostic event, not a hazardous false warning |
| `UC-BSM-003` | Rear cross-traffic information while reversing out of a parking bay | `UC-AD-005` | Low speed, rear camera and corner radars healthy, `ECU-AD-PA` aware of BSM status | Timely visual/tactile warning to driver; no parking trajectory authority | Source loss → suppress warning, set degradation bit, `ECU-AD-PA` informed |
| `UC-BSM-004` | BSM advisory status in AEBS/ADS mode arbitration context | `UC-AD-001`, `UC-AD-010` | `ECU-AD-DC` active mode valid | BSM warning status remains advisory; AEBS/ADS paths remain independent | Mode service failure → suppress warning, fail-silent status to `ECU-AD-DC` |
| `UC-BSM-005` | Cold start, calibration verification, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed corner-radar alignment hash accepted, UDS/DoIP reachable | Boot or calibration hash mismatch → retain previous valid calibration, golden slot rollback, fail-silent BSM |

Diagram D3 — Use-case to SWC allocation (traces all `UC-BSM-*`, `REQ-BSM-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-BSM-001 BSIS bicycle corridor"] --> S1["SWC-AD-BSM-ZONEOCC"]
  U2["UC-BSM-002 stationary false-alarm rejection"] --> S2["SWC-AD-BSM-DEBOUNCE"]
  U3["UC-BSM-003 rear cross traffic"] --> S1
  U4["UC-BSM-004 advisory mode status"] --> S3["SWC-AD-BSM-WARNTX"]
  U5["UC-BSM-005 bring-up calibration and OTA"] --> S4["SWC-AD-BSM-HEALTH"]
  S1 --> S2
  S2 --> S3
  S4 --> S2
  S3 --> O1["HPC-COCKPIT HMI and ECU-AD-DC"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-BSM-<TYPE>-NNN` and trace back to canonical `ECU-AD-BSM` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-FUN-001` | `ECU-AD-BSM` shall evaluate right/left blind-spot and rear cross-traffic zone occupancy from ISO 23150 corner-radar objects and rear-camera detections, transformed to vehicle coordinates using signed extrinsics. **Status**: Approved | ASIL-B *(illustrative)* / P1 | `UTP-BSM-001`, `ITP-BSM-003` | `ECU-AD-BSM`, `REQ-AD-FUN-005`; `UC-BSM-001`, `UC-BSM-003` |
| `REQ-BSM-FUN-002` | `ECU-AD-BSM` shall apply UN R151 Amendment 1 BSIS detection envelope criteria (bicycle 5–20 km/h, lateral separation 0.9–4.25 m, impact position 0–6 m from front-right corner, with no information signal required beyond 30 m rear / 7 m front) as minimum acceptance criteria for right-side warning calibration, plus close-proximity front-wheel-zone criteria where equipped. **Implements**: `SWE1-BSM-001` | ASIL-B *(illustrative)* / P1 | `ATP-BSM-001`, `STP-BSM-004` | `ECU-AD-BSM`, `REQ-AD-FUN-005`; `UC-BSM-001` |
| `REQ-BSM-FUN-003` | `ECU-AD-BSM` shall debounce genuine moving-object occupancies and suppress warnings for stationary roadside objects (traffic signs, parked cars, cones) per UN R151 paras 6.5.8 and 6.7; it shall issue warnings only via visual/tactile HMI and shall have no brake or steering actuation interface. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-002`, `UTP-BSM-002` | `ECU-AD-BSM`, `REQ-AD-FUN-005`; `UC-BSM-002` |
| `REQ-BSM-FUN-004` | `ECU-AD-BSM` shall publish warning state, left/right occupancy bits, sensor degradation mask and suppression reason to `HPC-COCKPIT` HMI and `ECU-AD-DC`. | QM–ASIL-B *(illustrative)* / P2 | `ITP-BSM-006` | `ECU-AD-BSM`, `REQ-AD-DIA-002`; `UC-BSM-003`, `UC-BSM-004` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-PRF-001` | Corner-radar object cycle shall be 20 ms TX with 60 ms timeout and 3-cycle debounce *(illustrative)*; rear camera 30–60 fps with 100 ms frame timeout and 3-frame debounce *(illustrative)*; zone occupancy evaluation shall complete within a 20 ms cycle *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-005` (HIL timestamp trace) | `ECU-AD-BSM`, `REQ-AD-PRF-004`, `REQ-AD-PRF-005`; `UC-BSM-001` |
| `REQ-BSM-PRF-002` | Warning issuance latency from object capture to HMI telltale shall be <=150 ms *(assumption)*; for vehicle speeds <=5 km/h the 1.4 s advance-warning criterion from UN R151 Amd.1 para 6.5.10 *(sourced)* shall be met by the warning timing calibration. | ASIL-B *(illustrative)* / P1 | `STP-BSM-006`, `ATP-BSM-001` | `ECU-AD-BSM`, `REQ-AD-PRF-004`; `UC-BSM-001` |
| `REQ-BSM-PRF-003` | gPTP capture-timestamp alignment across corner radars and rear camera shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes; E2E Profile 5 counter/timeout faults shall quarantine the affected source after 3 cycles *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-007`, `ITP-BSM-007` | `ECU-AD-BSM`, `REQ-AD-PRF-003`; `UC-BSM-001`, `UC-BSM-003` |
| `REQ-BSM-PRF-004` | The ASIL-B `ECU-AD-BSM` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so warnings remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-008` (load and DVFS stress) | `ECU-AD-BSM`, `REQ-AD-PRF-007`; `UC-BSM-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-SAF-001` | `ECU-AD-BSM` implements ASIL-B *(illustrative)* warning integrity: no hazardous omission of an in-corridor bicycle and no hazardous false warning that provokes an unsafe steering manoeuvre; ASIL determined by OEM HARA pending confirmation. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-003`, `STP-BSM-008`, fault injection | `ECU-AD-BSM`, `REQ-AD-SAF-005`; `UC-BSM-001`, `UC-BSM-002` |
| `REQ-BSM-SAF-002` | Technical Safety Requirement `TSR-BSM-001`: detection of E2E CRC/counter faults, timestamp discontinuities, corner-radar timeout, calibration checksum mismatch, warning-latch stuck-active and degraded-source conditions shall drive the safe state (suppress warning, `BSM_UNAVAILABLE`, DTC report) within 150 ms *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-009`, `ITP-BSM-009` | `ECU-AD-BSM`, `REQ-AD-DIA-002`; `UC-BSM-001` |
| `REQ-BSM-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-BSM` partition and QM HMI/NPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-B *(illustrative)* / P1 | `STP-BSM-010`, `ITP-BSM-010` | `ECU-AD-BSM`, `REQ-AD-SAF-004`; `UC-BSM-004` |
| `REQ-BSM-SAF-004` | SOTIF measures per ISO 21448:2022 shall address stationary roadside objects, occlusion by parked vehicles, bicycle lateral-motion prediction error, glare, heavy rain and corner-radar blind zones via cross-modality plausibility, relative-motion gating and degradation flags when no E/E fault is present. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-002`, `ATP-BSM-004` (scenario catalogue) | `ECU-AD-BSM`, `REQ-AD-SAF-006`; `UC-BSM-001`, `UC-BSM-002`, `UC-BSM-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-SEC-001` | `WorldModel`, corner-radar and HMI warning messages shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on CAN FD; Communication Management Identity and Access Management shall authorise every `ara::com` subscription. | CAL 2 *(assumption)* / P1 | `ITP-BSM-011`, `STP-BSM-011` | `ECU-AD-BSM`, `REQ-AD-SEC-001`; `UC-BSM-001` |
| `REQ-BSM-SEC-002` | Secure boot with signed images, signed corner-radar/camera extrinsic calibration and model-hash verification shall gate activation of `ECU-AD-BSM`; a signature failure shall select the golden A/B slot, suppress warnings and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-BSM-012` | `ECU-AD-BSM`, `REQ-AD-SEC-002`; `UC-BSM-005` |
| `REQ-BSM-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-BSM-013` | `ECU-AD-BSM`, `REQ-AD-SEC-004`; `UC-BSM-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-DIA-001` | `ECU-AD-BSM` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-B / P1 | `ITP-BSM-014` | `ECU-AD-BSM`, `REQ-AD-DIA-001`; `UC-BSM-005` |
| `REQ-BSM-DIA-002` | Corner-radar loss, E2E counter/timeout, camera frame timeout, warning-latch fault, calibration checksum mismatch and exterior-lighting/thermal faults shall set `U1A13` (BSM unavailable, canonical D3 derivation) and sub-fault DTCs `U1A60`–`U1A65` *(assumption; OEM allocation pending)*, and set the matching BSM degradation bit in `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-BSM-012`, `ITP-BSM-015` | `ECU-AD-BSM`, `REQ-AD-DIA-002`; `UC-BSM-001` |
| `REQ-BSM-DIA-003` | Calibration routines (`0x31` RID for corner-radar alignment, BSIS corridor geometry, rear-camera extrinsics and stationary-object filter thresholds) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-BSM-016` | `ECU-AD-BSM`, `REQ-AD-DIA-003`; `UC-BSM-005` |
| `REQ-BSM-DIA-004` | `ECU-AD-BSM` shall expose DID values for left/right occupancy, active warning state, suppression reason, last corner-radar health, calibration hash and last pre-event object snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-BSM-013` | `ECU-AD-BSM`, `REQ-AD-DIA-004`; `UC-BSM-003` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate left/right corner radar occupancy with visual telltale and UN R151 Amd.1 right-side bicycle envelope *(assumption)*. | QM–ASIL-B *(illustrative)* / P1 | `ATP-BSM-005` | `ECU-AD-BSM`, `REQ-AD-CFG-001`; `UC-BSM-001` |
| `REQ-BSM-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable rear-camera cross-traffic confirmation and the near-front-wheel zone (0.25–0.9 m lateral, -0.6 to +0.6 m longitudinal relative to front-wheel centre) *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-006` | `ECU-AD-BSM`, `REQ-AD-CFG-002`; `UC-BSM-003` |
| `REQ-BSM-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the UN R151 Amd.1 BSIS bicycle corridor as primary homologation envelope and wider blind-spot zone geometry *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent BSM warning output. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-007`, `ITP-BSM-017` | `ECU-AD-BSM`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-BSM-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-IF-001` | Corner-radar and rear-camera ingress shall follow ISO 23150-1/-2/-11/-13/-20:2026 logical semantics (potentially moving objects, radar/camera technology-specific levels, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-018` (schema conformance) | `ECU-AD-BSM`, `REQ-AD-IF-001`; `UC-BSM-001` |
| `REQ-BSM-IF-002` | Consumers shall process sensor data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, rad) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-019` | `ECU-AD-BSM`, `REQ-AD-IF-002`; `UC-BSM-003` |
| `REQ-BSM-IF-003` | Safety-related periodic corner-radar, camera and warning-status streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-BSM-DEBOUNCE` and `SWC-AD-BSM-WARNTX` shall implement the consumer reaction and timeout supervision. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-020` (E2E fault injection) | `ECU-AD-BSM`, `REQ-AD-IF-003`; `UC-BSM-001` |
| `REQ-BSM-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-BSM` shall publish `BsmWarning` SOME/IP/DDS to `HPC-COCKPIT` HMI and `BsmStatus` to `ECU-AD-DC`, with no CAN FD brake or steering request interface. | ASIL-B *(illustrative)* / P1 | `STP-BSM-014`, `ITP-BSM-021` | `ECU-AD-BSM`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-BSM-001`, `UC-BSM-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-ENV-001` | Host hardware and corner sensor modules shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity, vibration and chemical loading for exterior corner-radar and rear-camera mounting locations. | QM–ASIL-B / P1 | `STP-BSM-015` (environmental qualification) | `ECU-AD-BSM`, `REQ-AD-ENV-001`; `UC-BSM-005` |
| `REQ-BSM-ENV-002` | Corner-radar radome and rear-camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while `HPC-ADAS` core supply remains protected *(assumption)*; heater fault shall set a degradation flag rather than a false occupancy warning. | ASIL-B *(illustrative)* / P1 | `STP-BSM-016` (crank-dip test) | `ECU-AD-BSM`, `REQ-AD-ENV-002`; `UC-BSM-005` |
| `REQ-BSM-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM logging and non-safety inference; ASIL-B zone-occupancy, debounce, warning and health runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-017` (thermal chamber + DVFS stress) | `ECU-AD-BSM`, `REQ-AD-ENV-003`; `UC-BSM-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-BSM-001` Domain intent | BSM vECU delivers blind-spot and rear cross-traffic warnings within UN R151 Amd.1 BSIS envelope without actuation authority | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-BSM-001` | Vehicle acceptance of BSIS warning intent | `ECU-AD-BSM` |
| `SYS.1` | `SYS1-BSM-001` Vehicle/system requirements | ASIL-B *(illustrative)* warning integrity, UN R151 Amd.1 para 5.3.1.4 bicycle envelope and stationary-object non-activation paras 6.5.8/6.7, ISO 21448:2022 weather/occlusion scenarios | SYS.1 Extract | HARA, Safety Goals | `ATP-BSM-002` | Proving-ground and scenario-catalogue acceptance including traffic sign, parked cars, cones and glare | `ECU-AD-BSM`, `REQ-BSM-SAF-001`, `REQ-BSM-SAF-004` |
| `SYS.2` | `SYS2-BSM-001` System allocation and TSR | Allocate corner sensors to `ZCU-FR/RL/RR`, `ECU-AD-BSM` to `HPC-ADAS` ASIL-B partition, HMI warning gateway to `HPC-COCKPIT`; `TSR-BSM-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-BSM-001` | System/HIL test of partitioning, warning suppression, FFI and advisory-only boundary | `ECU-AD-BSM`, `REQ-BSM-SAF-002` |
| `HWE` | `HWE-BSM-001` Hardware requirements | ADAS SoC, corner-radar interfaces, 100/1000BASE-T1 TSN MAC, CAN FD transceiver, HSM, independent power/clock, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-BSM-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-BSM`, `ECU-AD-FR`, `ECU-AD-CAM-R` |
| `SWE.1` | `SWE1-BSM-001` Software requirements / SSR | ISO 23150 object semantics, capability vector, timestamp-based processing, E2E Profile 5 check + reaction, UN R151 corridor gates, stationary false-positive filter, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-BSM-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-BSM`, `REQ-BSM-FUN-002`, `REQ-BSM-IF-003` |
| `SWE.2` | `SWE2-BSM-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-B partition, advisory-only HMI gateway | SWE.2 | Software architectural design | `ITP-BSM-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-BSM` |
| `SWE.3` | `SWE3-BSM-001` Module / detailed design | Vehicle-coordinate zone transform, relative-motion corridor gates, M-of-N occupancy debounce, stationary-object veto and bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-BSM-001` | Module unit test with bicycle, pedestrian, traffic-sign, parked-car and fault-input vectors | `ECU-AD-BSM` |
| `SWE.4` | `SWE4-BSM-001` Code-level design | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter and timestamp guard before warning publication, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-BSM-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-B safety guards)*, WCET and memory measurement | `ECU-AD-BSM` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-BSM-001`..`ATP-BSM-007` | `DOM-BSM-001`, `SYS1-BSM-001` | `REQ-BSM-FUN-*`, `REQ-BSM-SAF-001`, `REQ-BSM-SAF-004`, `REQ-BSM-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-BSM-001..005` scenarios pass; UN R151 Amd.1 corridor and stationary-object cases signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-BSM-001`..`STP-BSM-017` | `SYS2-BSM-001`, `HWE-BSM-001` | `SYS2-BSM-001`, `HWE-BSM-001` | `**Status**: Approved` on `HWE` | HIL fault injection passes; FFI, warning latency, timebase and power/thermal budgets verified |
| Integration | `ITP-BSM-001`..`ITP-BSM-021` | `SWE1-BSM-001`, `SWE2-BSM-001` | `SWE1-BSM-001`, `SWE2-BSM-001` | `**Status**: Approved` on `SWE.2` | ISO 23150:2026 schema, `ara::adi::sensoritf` capability vector, E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-BSM-001`..`UTP-BSM-002` | `SWE3-BSM-001`, `SWE4-BSM-001` | `SWE3-BSM-001`, `SWE4-BSM-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-BSM-001` through `UTP-BSM-002`):

```mermaid
flowchart LR
  D["DOM-BSM-001"] --> S1["SYS1-BSM-001"]
  S1 --> S2["SYS2-BSM-001"]
  S2 --> H["HWE-BSM-001"]
  H --> W1["SWE1-BSM-001"]
  W1 --> W2["SWE2-BSM-001"]
  W2 --> W3["SWE3-BSM-001"]
  W3 --> W4["SWE4-BSM-001"]
  A["ATP-BSM-001"] -.->|"Verifies"| S1
  ST["STP-BSM-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-BSM-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-BSM-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-BSM-ZONEOCC` (`BSM-ZoneOcc`) | Vehicle-coordinate transform, BSIS corridor geometry and radar/camera object occupancy mapping | ASIL-B | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` ASIL-B partition | In: `WorldModel` surround objects, `TimeStamp_gPTP`, signed zone calibration; Out: `ZoneCandidate` (side, range, lateral, relative velocity, class) |
| `SWC-AD-BSM-DEBOUNCE` (`BSM-Debounce`) | Relative-motion and stationary-object veto, M-of-N occupancy debounce and SOTIF plausibility | ASIL-B | Adaptive Platform ASIL-B partition, static resource group | In: `ZoneCandidate`, `VehicleDynamics`, `SensorHealthMask`; Out: `ConfirmedOccupancy` + suppression reason |
| `SWC-AD-BSM-WARNTX` (`BSM-WarnTx`) | HMI warning publication, status/degradation broadcast and advisory-only boundary enforcement | ASIL-B | Adaptive Platform ASIL-B partition + Classic CAN FD supervision via RTE/VFB | In: `ConfirmedOccupancy`, `ActiveMode`; Out: `BsmWarning` SOME/IP/DDS to `HPC-COCKPIT`, `BsmStatus` to `ECU-AD-DC` |
| `SWC-AD-BSM-HEALTH` (`BSM-Health`) | Sensor health, E2E/timebase supervision and UDS/DID/RID calibration gateway | ASIL-B | Adaptive Platform ASIL-B partition + safety diagnostics bridge | In: E2E status, gPTP state, UDS requests; Out: `SensorHealthMask`, degradation bits, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-BSM-FUN-001..003`, `REQ-BSM-SAF-002`, `REQ-BSM-SAF-004`):

```mermaid
flowchart TD
  A["Corner radar and rear camera objects with gPTP stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent warning suppression and U1A13 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E Profile 5 OK?"}
  C -->|"no"| Y["Quarantine source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["ZONEOCC vehicle-coordinate corridor mapping"]
  D --> E{"UN R151 Amd.1 corridor and moving-object gate passed?"}
  E -->|"no"| X["Suppress stationary or out-of-zone object"]
  E -->|"yes"| F["DEBOUNCE M-of-N occupancy and cross-modality plausibility"]
  F --> G{"Occupancy confirmed and health mask healthy?"}
  G -->|"no"| Z
  G -->|"yes"| H["WARNTX advisory HMI warning and status"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-BSM-PRF-001`, `REQ-BSM-SAF-002`, `REQ-BSM-SAF-004`, `STP-BSM-009`):

```mermaid
sequenceDiagram
  participant FR as "ECU-AD-FR corner radar via ZCU-FR"
  participant SF as "ECU-AD-SF"
  participant ZO as "SWC-AD-BSM-ZONEOCC"
  participant DB as "SWC-AD-BSM-DEBOUNCE"
  participant WT as "SWC-AD-BSM-WARNTX"
  participant HMI as "HPC-COCKPIT HMI"
  FR->>SF: "ISO 23150 corner radar objects with capture time"
  SF->>ZO: "Surround objects and gPTP stamp"
  ZO->>DB: "ZoneCandidate with lateral separation and relative velocity"
  DB->>WT: "ConfirmedOccupancy right side"
  WT->>HMI: "BsmWarning visual telltale"
  Note over FR,HMI: "Fault injection: stationary traffic sign and corner radar E2E loss"
  FR-->>SF: "Stationary sign then WRONGSEQUENCE frame"
  SF->>ZO: "Stationary object gated out and source quarantined"
  ZO->>DB: "No moving-object candidate"
  DB->>WT: "Suppress warning and set U1A60"
  WT->>HMI: "Warning cleared and degradation status"
```

Diagram D7 — `ECU-AD-BSM` operating state machine (traces `REQ-BSM-SAF-002`, `REQ-BSM-DIA-001`, `UC-BSM-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and sensor bring-up" as SYNC
  state "ACTIVE_FULL dual-source zone monitoring" as FULL
  state "ACTIVE_DEGRADED single-source or reduced ODD" as DEG
  state "WARNING_ISSUED confirmed occupancy" as WARN
  state "FAIL_SILENT warning suppressed" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and corner sources healthy"
  FULL --> WARN : "UN R151 corridor occupancy confirmed"
  WARN --> FULL : "occupancy cleared with debounce"
  FULL --> DEG : "one source quarantined"
  WARN --> DEG : "radar source quarantined"
  DEG --> FULL : "sources recovered for 500 ms assumption"
  DEG --> SILENT : "second source fault or recovery timeout"
  FULL --> SILENT : "E2E debounce trip or latch fault"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 `SWC-AD-BSM-ZONEOCC` — Corridor Geometry and Zone Occupancy Mapping

**Responsibility:** transform ISO 23150 object coordinates into the vehicle frame, apply the UN R151 Amd.1 BSIS bicycle corridor and near-front-wheel zone geometry, and emit zone candidates with relative velocity. Traces `REQ-BSM-FUN-001`, `REQ-BSM-FUN-002`, `REQ-BSM-PRF-001`, `REQ-BSM-IF-001`, `UTP-BSM-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `WorldModel` | in | `ECU-AD-SF` | 20 ms *(illustrative)* | m, m/s, s; DDS QoS deadline/liveliness, E2E Profile 5, MACsec |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `ZoneCalibration` | in | `SWC-AD-BSM-HEALTH` | boot + on calibration | Signed corridor geometry, radar/camera extrinsics, CRC and version |
| `ZoneCandidate` | out | `SWC-AD-BSM-DEBOUNCE` | 20 ms *(illustrative)* | Side, range, lateral separation, relative velocity, class, confidence |

Diagram D8 — `ZONEOCC` block architecture:

```mermaid
flowchart LR
  IN["E2E check and capture-timestamp latch"] --> XFORM["Vehicle-coordinate transform"]
  XFORM --> COR["UN R151 Amd.1 corridor gate"]
  CAL["Signed zone geometry and extrinsics"] --> COR
  COR --> REL["Relative velocity and lateral separation"]
  REL --> OUT["ZoneCandidate publisher"]
  REL --> DEG["Coverage and blind-zone flags"]
```

Diagram D9 — `ZONEOCC` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive WorldModel surround objects"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report U1A61"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Transform to vehicle coordinates with bounded loops"]
  D --> G{"Within lateral 0.9 to 4.25 m and longitudinal envelope?"}
  G -->|"no"| H["Discard out-of-zone object"]
  G -->|"yes"| I["Compute relative velocity and impact position"]
  I --> J["Publish ZoneCandidate with confidence"]
  E --> K["3-cycle debounce assumption then U1A13 suppression"]
  F --> K
```

Diagram D10 — `ZONEOCC` normal and fault sequence:

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant E2E as "E2E supervision"
  participant ZO as "Zone transform and corridor gate"
  participant DB as "DEBOUNCE"
  SF->>E2E: "WorldModel with counter CRC DataID"
  E2E->>ZO: "Verified surround objects and capture time"
  ZO->>DB: "ZoneCandidate right side with relative velocity"
  Note over SF,DB: "Fault injection: corner radar timeout and raw CRC"
  SF-->>E2E: "60 ms timeout and CRC error"
  E2E->>ZO: "Quarantine corner radar after 3-cycle debounce assumption"
  ZO->>DB: "Coverage degradation flag and no candidate"
```

**Scheduling / calibration / failure modes:** `BSM_ZoneMap()` 20 ms periodic *(illustrative)*, WCET 2–4 ms *(assumption)*; static object cap *(assumption: <=128 objects)*; signed corridor/extrinsics via `0x31` with monotonic version. Faults: `U1A13` BSM unavailable, `U1A60` timestamp discontinuity (1-cycle), `U1A61` E2E CRC/counter (3-cycle), `U1A62` calibration/extrinsics mismatch (immediate). `Dem_ReportErrorStatus()` on debounced faults; no heap or recursion; MISRA C:2025 / CERT C compliant.

### 6.2 `SWC-AD-BSM-DEBOUNCE` — Moving-Object Veto and Occupancy Debounce

**Responsibility:** reject stationary roadside objects per UN R151 paras 6.5.8 and 6.7, apply M-of-N occupancy debounce and cross-modality plausibility, and compute warning hysteresis. Traces `REQ-BSM-FUN-002`, `REQ-BSM-FUN-003`, `REQ-BSM-SAF-004`, `UTP-BSM-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ZoneCandidate` | in | `SWC-AD-BSM-ZONEOCC` | 20 ms *(illustrative)* | Range, lateral, relative velocity, class |
| `VehicleDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` | 10 ms *(illustrative)* | m/s, yaw rate, steering angle; E2E Profile 5 |
| `SensorHealthMask` | in | `SWC-AD-BSM-HEALTH` | 10 ms *(illustrative)* | Per-source validity and degradation bits |
| `ConfirmedOccupancy` | out | `SWC-AD-BSM-WARNTX` | 20 ms *(illustrative)* | Left/right occupancy, confidence, suppression reason |

Diagram D11 — `DEBOUNCE` block architecture:

```mermaid
flowchart LR
  ZC["ZoneCandidate and VehicleDynamics"] --> MV["Relative-motion and stationary-object veto"]
  MV --> CM["Radar and camera cross-modality plausibility"]
  CM --> MFN["M-of-N occupancy debounce"]
  HM["SensorHealthMask"] --> MFN
  MFN --> HYST["Warning hysteresis and suppression reason"]
  HYST --> OUT["ConfirmedOccupancy publisher"]
```

Diagram D12 — `DEBOUNCE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate ZoneCandidate and VehicleDynamics"] --> B{"Relative-motion gate passed?"}
  B -->|"no"| X["Veto stationary sign, parked car or cone"]
  B -->|"yes"| C{"Radar and camera plausibility agree?"}
  C -->|"no"| Y["Hold candidate tentative and set SOTIF degradation"]
  C -->|"yes"| D{"M-of-N hits within debounce window?"}
  D -->|"no"| Y
  D -->|"yes"| E{"SensorHealthMask healthy?"}
  E -->|"no"| Z["Fail-safe suppress warning and report U1A63"]
  E -->|"yes"| F["Publish ConfirmedOccupancy"]
```

Diagram D13 — `DEBOUNCE` sequence:

```mermaid
sequenceDiagram
  participant ZO as "ZONEOCC"
  participant MV as "Motion veto"
  participant MFN as "M-of-N debounce"
  participant WT as "WARNTX"
  ZO->>MV: "ZoneCandidate with relative velocity"
  MV->>MFN: "Moving bicycle candidate or stationary veto"
  MFN->>WT: "ConfirmedOccupancy right side"
  Note over ZO,WT: "Fault injection: stationary traffic sign"
  ZO-->>MV: "Zero relative velocity at sign position"
  MV->>WT: "Veto candidate and log suppression reason U1A64"
```

**SWE.3 / SWE.4 design rules:** fixed-point relative-motion thresholds *(assumption)*, compile-time M-of-N constants, bounded loops, explicit initialisation, no heap or recursion, MISRA C:2025 / CERT C compliance; scheduling `BSM_Debounce()` 20 ms *(illustrative)*, WCET 1–2 ms *(assumption)*. Faults: `U1A13` BSM unavailable, `U1A63` health mask invalid, `U1A64` stationary-object veto diagnostic event (informational), `U1A65` warning-latch stuck.

### 6.3 `SWC-AD-BSM-WARNTX` — Advisory HMI Warning Publication

**Responsibility:** publish `BsmWarning` to `HPC-COCKPIT` HMI and `BsmStatus` to `ECU-AD-DC` with E2E/SecOC protection, enforcing the advisory-only boundary (no actuation interface). Traces `REQ-BSM-FUN-003`, `REQ-BSM-FUN-004`, `REQ-BSM-DIA-001`, `UTP-BSM-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ConfirmedOccupancy` | in | `SWC-AD-BSM-DEBOUNCE` | 20 ms *(illustrative)* | Left/right bits, confidence, suppression reason |
| `ActiveMode` | in | `ECU-AD-DC` | 10–20 ms *(illustrative)* | SOME/IP service, DDS QoS deadline |
| `BsmWarning` | out | `HPC-COCKPIT` HMI telltale | 20 ms + event *(illustrative)* | SOME/IP + CAN FD status, E2E Profile 5, SecOC |
| `BsmStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM` | 20 ms + event *(illustrative)* | DDS, degradation mask, warning state |

Diagram D14 — `WARNTX` block architecture:

```mermaid
flowchart LR
  OCC["ConfirmedOccupancy and ActiveMode"] --> LATCH["Warning latch with hysteresis"]
  LATCH --> CHK{"Advisory-only and E2E context valid?"}
  CHK -->|"no"| SUPP["Suppress warning and report U1A65"]
  CHK -->|"yes"| P5["E2E Profile 5 and SecOC protect"]
  P5 --> PUB["BsmWarning and BsmStatus publication"]
```

Diagram D15 — `WARNTX` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Prepare HMI warning state"] --> B{"ConfirmedOccupancy valid and fresh?"}
  B -->|"no"| Z["Fail-safe clear warning and report U1A13"]
  B -->|"yes"| C{"Warning latch stuck-active beyond hysteresis?"}
  C -->|"yes"| Z
  C -->|"no"| D{"E2E Profile 5 and SecOC context healthy?"}
  D -->|"no"| Z
  D -->|"yes"| E["Publish BsmWarning and BsmStatus"]
```

Diagram D16 — `WARNTX` sequence:

```mermaid
sequenceDiagram
  participant DB as "DEBOUNCE"
  participant DC as "ECU-AD-DC"
  participant WT as "WARNTX"
  participant HMI as "HPC-COCKPIT HMI"
  DB->>WT: "ConfirmedOccupancy right side"
  DC->>WT: "ActiveMode advisory permitted"
  WT->>HMI: "BsmWarning telltale with E2E"
  Note over DB,HMI: "Fault injection: warning latch stuck active"
  DB-->>WT: "Occupancy cleared and hysteresis expired"
  WT->>HMI: "Warning cleared and U1A65 reported"
```

**Calibration / failure modes:** warning hysteresis and telltale activation delay signed DID via `0x2E` behind `0x27` or `0x29`; `U1A13` BSM unavailable, `U1A65` warning latch stuck. Scheduling: `BSM_WarnTx()` 20 ms *(illustrative)*, WCET <1 ms *(assumption)*.

### 6.4 `SWC-AD-BSM-HEALTH` — Sensor Health, Timebase and Diagnostic Gateway

**Responsibility:** monitor E2E/timebase/thermal health of corner radars and rear camera, publish `SensorHealthMask`, and serve UDS `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37` diagnostics, signed calibration and A/B rollback. Traces `REQ-BSM-DIA-001..004`, `REQ-BSM-SEC-002`, `UC-BSM-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| E2E / gPTP status | in | `ECU-AD-SF`, `ECU-NW-TSYNC` | 10 ms *(illustrative)* | `E2E_P05Check` status, holdover flag |
| `SensorHealthMask` | out | `SWC-AD-BSM-DEBOUNCE`, `ECU-AD-DC` | 10 ms *(illustrative)* | Per-source validity and degradation bits |
| UDS over DoIP | in/out | Tester, `ECU-SY-OTA`, `ECU-SY-DEM` | event | ISO 14229-1 services, ISO 13400 transport |

Diagram D17 — `HEALTH` block architecture:

```mermaid
flowchart LR
  E2E["E2E status and gPTP holdover"] --> HB["Health aggregator and debounce"]
  THERM["Thermal and radome heater state"] --> HB
  HB --> MASK["SensorHealthMask publisher"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `HEALTH` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Aggregate sensor health inputs"] --> B{"Calibration hash and signed variant manifest valid?"}
  B -->|"no"| Z["Fail-silent BSM and report U1A62"]
  B -->|"yes"| C{"E2E and gPTP within debounce limits?"}
  C -->|"no"| Y["Set source degradation bit and quarantine"]
  C -->|"yes"| D["Publish SensorHealthMask OK"]
  Y --> E["3 healthy cycles assumption then clear degradation"]
```

Diagram D19 — `HEALTH` calibration and signed A/B rollback sequence (traces `UC-BSM-005`, `REQ-BSM-SEC-002`, `REQ-BSM-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant HL as "SWC-AD-BSM-HEALTH"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>HL: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>HL: "0x31 signed corner radar alignment and BSIS corridor"
  HL->>HSM: "Verify signature and checksum"
  HSM-->>HL: "Verification verdict"
  alt "signature valid"
    HL->>NVM: "Commit calibration with monotonic version"
    HL-->>TST: "0x31 positive response"
  else "signature invalid"
    HL->>NVM: "Retain previous valid calibration"
    HL->>DEM: "Report U1A62 and security event"
    HL-->>TST: "0x31 negative response"
  end
  OTA->>HL: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  HL->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>HL: "Activate new slot"
  else "hash invalid"
    HSM-->>HL: "Roll back to golden slot and fail-silent"
    HL->>DEM: "Report U1A66"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| BSM warning unavailable | Health mask or source loss | 3 cycles *(illustrative)* | `U1A13` | `0x19`, `0x22` DID suppression reason, clear warning, set degradation bit |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A60` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| E2E CRC / counter / corner-radar timeout | AUTOSAR E2E Profile 5 `E2E_P05Check`, 60 ms timeout | 3 cycles *(illustrative)* | `U1A61` | `0x19`, quarantine radar, set degradation bit |
| Calibration or variant manifest invalid | Signed hash compare at boot | immediate | `U1A62` | `0x31` rollback to previous valid calibration, fail-silent |
| Health mask invalid / stationary veto failure | Mask E2E and plausibility check | 3 cycles *(illustrative)* | `U1A63` / `U1A64` | `0x19`, suppress warning and report diagnostic |
| Warning latch stuck-active | Hysteresis timeout monitor | 1 cycle *(illustrative)* | `U1A65` | `0x19`, clear telltale, fail-silent BSM |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A66` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A13`, `U1A60`–`U1A66` *(assumption)* with status mask and snapshot | `REQ-BSM-DIA-001`, `REQ-BSM-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Left/right occupancy, warning state, suppression reason, last corner-radar health, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-BSM-DIA-003`, `REQ-BSM-DIA-004`, `REQ-BSM-SEC-003` |
| Routine control | UDS `0x31` | Corner-radar alignment, BSIS corridor geometry, rear-camera extrinsics, stationary-object filter thresholds; signed payload, checksum and monotonic version before NvM commit | `REQ-BSM-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-BSM-SEC-002`, `UC-BSM-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-BSM-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-BSM-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; warning latency is bounded by <=150 ms *(assumption)* while UN R151 Amd.1 para 6.5.10 requires an information signal 1.4 s before collision for vehicle speeds <=5 km/h *(sourced)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Corner radar / camera capture and gPTP timestamp | `ECU-AD-FR`, `ECU-AD-CAM-R`, `ZCU-*` | 0–20 ms *(assumption)* | Source quarantine on 60 ms radar timeout / 100 ms camera timeout |
| `WorldModel` surround objects | `ECU-AD-SF` | 20 ms *(illustrative)* | Degrade source, `DEGRADED_PERCEPTION` |
| `ZONEOCC` transform and corridor gate | `SWC-AD-BSM-ZONEOCC` | 2–4 ms *(assumption)* | Truncate object list to static cap, set coverage flag |
| `DEBOUNCE` veto and hysteresis | `SWC-AD-BSM-DEBOUNCE` | 1–2 ms *(assumption)* | Suppress warning on health-mask invalid |
| `WARNTX` E2E/SecOC and HMI publish | `SWC-AD-BSM-WARNTX` | <1 ms *(assumption)* | Clear telltale, fail-silent |
| **Total capture-to-HMI warning latency** | `ECU-AD-BSM` + HMI | **<=50 ms *(assumption)* of the 150 ms budget** | Preserves margin for false-positive veto and telltale rendering |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-BSM` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**; corner radar and rear camera front-ends remain at zone controllers (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)). Its warning-only boundary is explicit: no CAN FD brake or steering request interface exists.
- **UN R151 Amendment 1 BSIS envelope (G13, verified against retrieved primary text):** UN R151 Amd.1 para 5.3.1.4 requires the BSIS information signal at the last point of information for a bicycle moving 5–20 km/h at 0.9–4.25 m lateral separation with an impact position 0–6 m relative to the vehicle front-right corner; no signal is required when the relative longitudinal distance from the front-right corner is >30 m to the rear or >7 m to the front. Para 6.5.10 credits 1.4 s advance warning for vehicle speeds <=5 km/h and specifies `dc` for speeds >25 km/h where stopping distance exceeds 15 m. Paras 6.5.8 and 6.7 require no activation when passing a traffic sign and demonstration of non-activation for other stationary objects such as parked cars and traffic cones. Supplement 3/4 add a near-front-wheel zone (0.25–0.9 m lateral, -0.6 to +0.6 m longitudinal relative to the most forward front wheel centre) and the first-point-of-information boundary. UN R151 in its original scope targets bicycles and heavy-vehicle blind-spot information; passenger-car corridor adaptation remains *(assumption)* pending OEM homologation basis.
- **UN R152 AEBS boundary:** UN R152 02 series plus Supplement 6 (adopted by WP.29 on 2026-06-24, **not yet in force**, with 12-month transitional provision para 12.3.3) covers M1/N1 rear-end AEBS for passenger car, pedestrian and bicycle and establishes AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3. BSM is neither AEBS nor ADS; it never participates in emergency braking.
- **ISO 23150:2026 series and AUTOSAR (verified against ISO catalogue):** ISO 23150:2023 (Edition 2) is **withdrawn** and replaced by the published 2026 multi-part series ISO 23150-1:2026 (general principles), -2:2026 (object-level: potentially moving, road, static and free-space objects), -11/-12/-13/-14/-15:2026 (technology-specific) and -20:2026 (supportive sensor performance, health, calibration and common sensor input interfaces). Electrical, mechanical and raw-data interfaces are explicitly excluded, so GMSL2 / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds the logical interface via non-platform `ara::com` services; `SWS_ADI_00005` mandates processing by package timestamp and ADI excludes sensor control, so calibration routes through UDS `0x31`. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID. Event-based HMI topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** stationary-object false alarms, glare, occlusion and rain attenuation are functional insufficiencies without E/E faults; UN R151 stationary-object test cases plus ISO 34505:2025 scenario-based evaluation complement ASIL-B E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-BSM` is an ASIL-B advisory information function whose loss suppresses warnings and degrades ODD awareness, never an MRM actuator. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property requiring OEM homologation and independent actuation paths (G2), not a BSM failure-reaction claim.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including corner-radar/camera capture-skew measurement and OEM HARA confirmation of ASIL-B.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. UNECE UN Regulation No. 151 Amendment 1 — Blind Spot Information System for the Detection of Bicycles, para 5.3.1.4, 6.5.8, 6.5.10, 6.7: https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26; UN R151 regulation page: https://unece.org/transport/documents/2021/08/standards/un-regulation-no-151-blind-spot-information-system-detection — accessed 2026-12-26.
2. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
3. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
4. ISO 34505:2025 (scenario evaluation) and ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78954.html · https://www.iso.org/standard/78952.html — accessed 2026-12-26.
5. ISO 23150-1:2026, -2:2026, -11:2026, -13:2026, -14:2026, -20:2026 and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
6. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
7. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 152 02 series Supplement 6 draft (ECE/TRANS/WP.29/2026/84, adopted 2026-06-24, entry into force pending): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R155 / R156 01 series: https://unece.org/2020-16 — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10, ISO/SAE 21434:2021: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

