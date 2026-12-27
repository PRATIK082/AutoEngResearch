# ECU-AD-PA ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

# ECU-AD-PA — Parking Assist ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-PA` (Parking Assist ECU, `USER-44`, domain D3 — ADAS & Autonomous Driving)  
**Host / SoC class / Stack / Safety / Placement:** `HPC-ADAS` · ADAS SoC partition · DDS, USS gateway · ASIL-B/D *(illustrative)* · HPC (G3 primary, G1 stop-gate supervisor split, G2 USS termination)  
**Input provenance:** `USER-44` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · `DERIVED` from [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. `ECU-AD-PA` is an architecture-level **virtual ECU (vECU) partition** on `HPC-ADAS`, one of the 22 canonical `ECU-AD-*` functional/virtual anchors rather than a separate production metal ECU. All ASIL, FTTI, cycle, latency, distance, speed, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard or regulation with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-PA-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-005`, `UC-AD-004`, `UC-AD-001`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-PA-001` | Automated park-in with USS obstacle map and surround-view slot detection | `UC-AD-005` | Low speed, gear selected, USS array and surround-view healthy, driver authorises | Planned low-speed trajectory executed with close-range obstacle clearance | USS echo anomaly → emergency stop via `SAFETY-ISLAND` and `U1A14` |
| `UC-PA-002` | Remote parking with close-range VRU safety corridor hold | `UC-AD-005` | `VAR-PSUV-001` hardware present, authorised operator, camera coverage valid | Trajectory pauses when a pedestrian or bicycle enters the swept-path corridor | Corridor violation or low camera confidence → immediate stop, no resumption until clear |
| `UC-PA-003` | Rear cross-traffic advisory coordination with `ECU-AD-BSM` | `UC-AD-004`, `UC-AD-005` | BSM status and rear camera live | BSM warning suppresses automated parking manoeuvre until corridor is clear | BSM degradation → conservative stop or inhibit automated parking |
| `UC-PA-004` | Low-speed front obstacle support and AEBS/ADS mode awareness | `UC-AD-001`, `UC-AD-010` | `ECU-AD-DC` active mode valid, front perception available | Close-range fused front object handed to parking safety corridor | Front perception degradation or ADS mode active → inhibit automated parking; AEBS/ADS mutual exclusion remains owned by `ECU-AD-DC` |
| `UC-PA-005` | Cold start, calibration verification, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed USS/camera extrinsic calibration accepted, UDS/DoIP reachable | Boot or calibration hash mismatch → retain previous valid calibration, golden slot rollback, fail-silent parking |

Diagram D3 — Use-case to SWC allocation (traces all `UC-PA-*`, `REQ-PA-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-PA-001 automated park-in"] --> S1["SWC-AD-PA-SLOTDET"]
  U2["UC-PA-002 remote parking VRU corridor"] --> S3["SWC-AD-PA-SAFETYCORRIDOR"]
  U3["UC-PA-003 rear cross traffic"] --> S1
  U4["UC-PA-004 front obstacle and mode"] --> S2["SWC-AD-PA-TRAJPLAN"]
  U5["UC-PA-005 bring-up calibration and OTA"] --> S4["SWC-AD-PA-STOPGATE"]
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> O1["SAFETY-ISLAND EPS and BBW"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-PA-<TYPE>-NNN` and trace back to canonical `ECU-AD-PA` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-FUN-001` | `ECU-AD-PA` shall detect parking slots from USS obstacle maps and surround-view camera features and publish slot geometry with validity and confidence. **Status**: Approved | ASIL-B *(illustrative)* / P1 | `UTP-PA-001`, `ITP-PA-003` | `ECU-AD-PA`, `REQ-AD-FUN-006`; `UC-PA-001`, `UC-PA-003` |
| `REQ-PA-FUN-002` | `ECU-AD-PA` shall generate a low-speed trajectory bounded by curvature, speed and swept-path limits from pose, slot geometry and nearby obstacles. **Implements**: `SWE1-PA-001` | ASIL-B *(illustrative)* / P1 | `UTP-PA-002`, `ITP-PA-004` | `ECU-AD-PA`, `REQ-AD-FUN-006`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-FUN-003` | `ECU-AD-PA` shall continuously monitor the dynamic safety corridor and command an immediate stop when a close-range obstacle or VRU violates the corridor, when USS echo is anomalous, or when authorisation is withdrawn; the emergency-stop path is ASIL-D *(illustrative)* decomposed with `SAFETY-ISLAND`. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-006`, `ITP-PA-005` | `ECU-AD-PA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-FUN-004` | `ECU-AD-PA` shall publish active slot, trajectory status, corridor-clearance bits, stop reason and sensor degradation mask to `ECU-AD-DC`, `ECU-AD-BSM`, `HPC-COCKPIT` HMI and `ECU-SY-EDR`. | ASIL-B/D *(illustrative)* / P2 | `ITP-PA-006` | `ECU-AD-PA`, `REQ-AD-DIA-004`; `UC-PA-003`, `UC-PA-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-PRF-001` | USS obstacle map ingress shall run at 20–50 ms cycle with 150 ms timeout and 2-cycle echo debounce *(illustrative)*; trajectory and corridor evaluation shall complete within a 20 ms cycle *(illustrative)*. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-004` (HIL timestamp trace) | `ECU-AD-PA`, `REQ-AD-PRF-004`, `REQ-AD-PRF-005`; `UC-PA-001` |
| `REQ-PA-PRF-002` | Corridor violation to emergency-stop brake request shall complete within 100 ms *(assumption)* inside the D3 100–150 ms FTTI budget *(illustrative)*, with ASIL-D supervisor sub-chain <20 ms *(illustrative)*; CAN FD request TX 10 ms, 30 ms timeout, 3-cycle debounce *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-005`, `STP-PA-007` | `ECU-AD-PA`, `REQ-AD-PRF-001`, `REQ-AD-PRF-004`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-PRF-003` | gPTP capture-timestamp alignment across USS and camera modalities shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes; LIN checksum / E2E Profile 1 fault debounce 2 cycles *(illustrative)* and E2E Profile 5 CAN FD debounce 3 cycles *(illustrative)*. | ASIL-B/D *(illustrative)* / P1 | `ITP-PA-007`, `STP-PA-008` | `ECU-AD-PA`, `REQ-AD-PRF-003`; `UC-PA-001` |
| `REQ-PA-PRF-004` | The ASIL-B/D `ECU-AD-PA` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so emergency-stop checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-PA-008` (load and DVFS stress) | `ECU-AD-PA`, `REQ-AD-PRF-007`; `UC-PA-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-SAF-001` | `ECU-AD-PA` implements Safety Goal `SG-AD-001` allocation for parking (no unintended low-speed motion or failure to stop on close-range obstacle): ASIL-B/D *(illustrative)* decomposed between `HPC-ADAS` trajectory/corridor and independent `SAFETY-ISLAND` stop gate per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative tuple pending OEM HARA)*. | ASIL-B/D *(illustrative)* / P1 | `ATP-PA-001`, `STP-PA-009`, fault injection | `ECU-AD-PA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-SAF-002` | Technical Safety Requirement `TSR-PA-001`: detection of USS echo anomaly, LIN/E2E CRC or counter faults, timestamp discontinuities, corridor violation, authorisation loss and supervisor disagreement shall drive the safe state (immediate stop, `PA_EMERGENCY_STOP`, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-010`, `ITP-PA-009` | `ECU-AD-PA`, `REQ-AD-SAF-005`; `UC-PA-001` |
| `REQ-PA-SAF-003` | Freedom from interference shall be demonstrated between ASIL-B/D `ECU-AD-PA` partitions and QM surround-view rendering / NPU / DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-PA-011`, `ITP-PA-010` | `ECU-AD-PA`, `REQ-AD-SAF-004`; `UC-PA-002` |
| `REQ-PA-SAF-004` | SOTIF measures per ISO 21448:2022 shall address low-speed VRU cross-traffic, USS crosstalk, tow-ball/curb false echoes, camera glare, occluded children and blind-zone echoes by cross-modality plausibility, swept-path corridor margins, ODD restriction and degradation flags when no E/E fault is present; UN R151 Amd.1 BSIS and UN R152 AEBS envelopes inform adjacent VRU geometry but are not parking type-approval anchors. | ASIL-B/D *(illustrative)* / P1 | `ATP-PA-002`, `ATP-PA-003` (scenario catalogue) | `ECU-AD-PA`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-PA-001`, `UC-PA-002`, `UC-PA-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-SEC-001` | USS obstacle map, surround-view feed, operator authorisation and low-speed motion requests shall be protected by MACsec on the TSN backbone, SecOC/AUTOSAR E2E on CAN FD and LIN checksum/E2E Profile 1 on USS segments; Identity and Access Management shall authorise `ara::com` subscriptions and remote-parking commands. | CAL 3 *(assumption)* / P1 | `ITP-PA-011`, `STP-PA-012` | `ECU-AD-PA`, `REQ-AD-SEC-001`; `UC-PA-002` |
| `REQ-PA-SEC-002` | Secure boot with signed images, signed USS/camera extrinsic calibration and model-hash verification shall gate activation of `ECU-AD-PA`; a signature failure shall select the golden A/B slot, inhibit parking motion and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-PA-012` | `ECU-AD-PA`, `REQ-AD-SEC-002`; `UC-PA-005` |
| `REQ-PA-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-PA-013` | `ECU-AD-PA`, `REQ-AD-SEC-004`; `UC-PA-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-DIA-001` | `ECU-AD-PA` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-D / P1 | `ITP-PA-014` | `ECU-AD-PA`, `REQ-AD-DIA-001`; `UC-PA-005` |
| `REQ-PA-DIA-002` | USS echo anomaly, LIN/E2E CRC or counter faults, camera frame timeout, corridor violation, trajectory timeout, authorisation loss and calibration checksum faults shall set `U1A14` (PA emergency stop, canonical D3 derivation) and sub-fault DTCs `U1A70`–`U1A76` *(assumption; OEM allocation pending)*, and set the matching PA degradation bit in `ECU-AD-DC` health DID. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-013`, `ITP-PA-015` | `ECU-AD-PA`, `REQ-AD-DIA-002`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-DIA-003` | Calibration routines (`0x31` RID for USS transducer offsets, surround-view extrinsics, swept-path safety margin and stop distance) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-PA-016` | `ECU-AD-PA`, `REQ-AD-DIA-003`; `UC-PA-005` |
| `REQ-PA-DIA-004` | `ECU-AD-PA` shall expose DID values for stop reason, active slot ID, corridor-clearance bitmask, last USS obstacle snapshot, authorisation state and last trajectory digest *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-PA-014` | `ECU-AD-PA`, `REQ-AD-DIA-004`; `UC-PA-002` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate USS + rear-camera park-in/park-out with driver authorisation and standard swept-path margin *(illustrative)*. | QM–ASIL-D *(illustrative)* / P1 | `ATP-PA-004` | `ECU-AD-PA`, `REQ-AD-CFG-001`; `UC-PA-001` |
| `REQ-PA-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable remote parking with surround-view, close-range VRU corridor hold and enhanced USS crosstalk filtering *(assumption)*. | ASIL-B/D *(illustrative)* / P1 | `ATP-PA-005` | `ECU-AD-PA`, `REQ-AD-CFG-002`; `UC-PA-002` |
| `REQ-PA-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select wider vehicle swept-path corridor and larger stopping margin *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent parking activation. | ASIL-D *(illustrative)* / P1 | `ATP-PA-006`, `ITP-PA-017` | `ECU-AD-PA`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-PA-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-IF-001` | USS and camera ingress shall follow ISO 23150-1/-2/-13/-14/-20:2026 logical semantics (object level, camera and ultrasonic specific levels, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-B/D *(illustrative)* / P1 | `ITP-PA-018` (schema conformance) | `ECU-AD-PA`, `REQ-AD-IF-001`; `UC-PA-001` |
| `REQ-PA-IF-002` | Consumers shall process sensor data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, rad) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-B/D *(illustrative)* / P1 | `ITP-PA-019` | `ECU-AD-PA`, `REQ-AD-IF-002`; `UC-PA-002` |
| `REQ-PA-IF-003` | USS LIN segments shall use LIN checksum / AUTOSAR E2E Profile 1 *(assumption)*; safety-related periodic CAN FD low-speed requests and `WorldModel` streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-PA-SAFETYCORRIDOR` and `SWC-AD-PA-STOPGATE` shall implement the consumer reaction. | ASIL-D *(illustrative)* / P1 | `ITP-PA-020` (E2E fault injection) | `ECU-AD-PA`, `REQ-AD-IF-003`; `UC-PA-001` |
| `REQ-PA-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-PA` shall publish `PaStatus` DDS and E2E/SecOC-protected CAN FD requests to `SAFETY-ISLAND` → `ECU-CH-EPS` / `ECU-CH-BBW`, and consume `BsmStatus` from `ECU-AD-BSM`. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-015`, `ITP-PA-021` | `ECU-AD-PA`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-PA-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-ENV-001` | Host hardware and USS/camera front-ends shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity, vibration and chemical loading for bumper and exterior camera mounting locations. | QM–ASIL-D / P1 | `STP-PA-016` (environmental qualification) | `ECU-AD-PA`, `REQ-AD-ENV-001`; `UC-PA-005` |
| `REQ-PA-ENV-002` | Rear/surround camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` stop branch and dedicated CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-017` (crank-dip test) | `ECU-AD-PA`, `REQ-AD-ENV-002`; `UC-PA-005` |
| `REQ-PA-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM surround-view rendering and non-safety logging; ASIL-B/D slot, trajectory, corridor and stop runnables and the safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-018` (thermal chamber + DVFS stress) | `ECU-AD-PA`, `REQ-AD-ENV-003`; `UC-PA-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-PA-001` Domain intent | Parking assist vECU delivers low-speed assisted manoeuvres with immediate close-range obstacle stop across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-PA-001` | Vehicle acceptance of automated/remote parking intent | `ECU-AD-PA` |
| `SYS.1` | `SYS1-PA-001` Vehicle/system requirements | ASIL-B/D *(illustrative)* allocation, ISO 21448:2022 low-speed VRU scenario envelope, corridor stop <=100 ms *(assumption)*, USS 150 ms timeout | SYS.1 Extract | HARA, Safety Goals | `ATP-PA-002` | Proving-ground and scenario-catalogue acceptance including children, curb/tow-ball echoes and glare | `ECU-AD-PA`, `REQ-PA-SAF-001`, `REQ-PA-SAF-004` |
| `SYS.2` | `SYS2-PA-001` System allocation and TSR | Allocate USS/camera front-ends to `ZCU-FL/FR/RL/RR`, `ECU-AD-PA` to `HPC-ADAS` ASIL-B/D partition, stop gate to `SAFETY-ISLAND`; `TSR-PA-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-PA-001` | System/HIL test of partitioning, stop precedence, FFI and safe-state | `ECU-AD-PA`, `REQ-PA-SAF-002` |
| `HWE` | `HWE-PA-001` Hardware requirements | ADAS SoC + lockstep safety MCU, LIN/USS gateway, 100/1000BASE-T1 TSN MAC, CAN FD transceiver, HSM, independent power/clock, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-PA-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-PA`, `ECU-AD-USS`, `ECU-AD-CAM-R` |
| `SWE.1` | `SWE1-PA-001` Software requirements / SSR | ISO 23150 USS/camera semantics, capability vector, timestamp-based processing, LIN checksum/E2E Profile 1 and CAN FD E2E Profile 5, corridor stop, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-PA-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-PA`, `REQ-PA-FUN-002`, `REQ-PA-IF-003` |
| `SWE.2` | `SWE2-PA-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-B/D partitions, Classic safety-MCU stop gate via RTE/VFB | SWE.2 | Software architectural design | `ITP-PA-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-PA` |
| `SWE.3` | `SWE3-PA-001` Module / detailed design | Slot geometry filter, low-speed trajectory optimiser, swept-path corridor check and dual-inverted stop latch with bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-PA-001` | Module unit test with slot, USS echo anomaly, VRU intrusion and fault-input vectors | `ECU-AD-PA` |
| `SWE.4` | `SWE4-PA-001` Code-level design | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter and timestamp guard before request/stop transmission, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-PA-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-D stop guards)*, WCET and memory measurement | `ECU-AD-PA` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-PA-001`..`ATP-PA-006` | `DOM-PA-001`, `SYS1-PA-001` | `REQ-PA-FUN-*`, `REQ-PA-SAF-001`, `REQ-PA-SAF-004`, `REQ-PA-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-PA-001..005` scenarios pass; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-PA-001`..`STP-PA-018` | `SYS2-PA-001`, `HWE-PA-001` | `SYS2-PA-001`, `HWE-PA-001` | `**Status**: Approved` on `HWE` | HIL fault injection passes; FFI, stop latency, timebase and power/thermal budgets verified |
| Integration | `ITP-PA-001`..`ITP-PA-021` | `SWE1-PA-001`, `SWE2-PA-001` | `SWE1-PA-001`, `SWE2-PA-001` | `**Status**: Approved` on `SWE.2` | ISO 23150:2026 schema, `ara::adi::sensoritf` capability vector, LIN/E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-PA-001`..`UTP-PA-002` | `SWE3-PA-001`, `SWE4-PA-001` | `SWE3-PA-001`, `SWE4-PA-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-PA-001` through `UTP-PA-002`):

```mermaid
flowchart LR
  D["DOM-PA-001"] --> S1["SYS1-PA-001"]
  S1 --> S2["SYS2-PA-001"]
  S2 --> H["HWE-PA-001"]
  H --> W1["SWE1-PA-001"]
  W1 --> W2["SWE2-PA-001"]
  W2 --> W3["SWE3-PA-001"]
  W3 --> W4["SWE4-PA-001"]
  A["ATP-PA-001"] -.->|"Verifies"| S1
  ST["STP-PA-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-PA-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-PA-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-PA-SLOTDET` (`PA-SlotDet`) | USS/camera slot detection and free-space geometry | ASIL-B | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` partition | In: `UssObstacleMap`, surround-view objects, `TimeStamp_gPTP`, signed extrinsics; Out: `ParkingSlot` (geometry, confidence, validity) |
| `SWC-AD-PA-TRAJPLAN` (`PA-TrajPlan`) | Low-speed trajectory generation with curvature/speed/swept-path bounds | ASIL-B | Adaptive Platform partition, static resource group | In: `ParkingSlot`, `Pose`, `WorldModel`; Out: `ParkingTrajectory` (waypoints, curvature, v_max, digest) |
| `SWC-AD-PA-SAFETYCORRIDOR` (`PA-SafetyCorridor`) | Dynamic swept-path corridor check against USS/camera obstacles and VRU candidates | ASIL-D *(illustrative)* | Adaptive Platform ASIL-D partition | In: `ParkingTrajectory`, `UssObstacleMap`, `BsmStatus`, `VehicleDynamics`; Out: `CorridorVerdict` (clear / violation / stop) |
| `SWC-AD-PA-STOPGATE` (`PA-StopGate`) | Dual-inverted stop latch, E2E/SecOC request or emergency-stop transmission and UDS/DID/RID gateway | ASIL-D *(illustrative)* | Adaptive Platform ASIL-D partition + Classic safety-MCU stop gate via RTE/VFB | In: `CorridorVerdict`, `OperatorAuthorisation`, UDS requests; Out: CAN FD EPS/BBW request or stop via `SAFETY-ISLAND`, `PaStatus` DDS, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-PA-FUN-001..003`, `REQ-PA-SAF-002`, `REQ-PA-SAF-004`):

```mermaid
flowchart TD
  A["USS obstacle map and surround-view feed with gPTP stamp"] --> B{"Capability vector, LIN checksum and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent emergency stop and U1A14 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E checks OK?"}
  C -->|"no"| Y["Quarantine source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["SLOTDET slot geometry and free space"]
  D --> E{"Slot confidence and pose valid?"}
  E -->|"no"| Y
  E -->|"yes"| F["TRAJPLAN bounded low-speed trajectory"]
  F --> G{"SAFETYCORRIDOR clear of obstacles and VRU?"}
  G -->|"no"| Z
  G -->|"yes"| H{"Authorisation and independent supervisor agreement OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["STOPGATE E2E Profile 5 and SecOC CAN FD"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-PA-PRF-001`, `REQ-PA-PRF-002`, `REQ-PA-SAF-002`, `STP-PA-010`):

```mermaid
sequenceDiagram
  participant USS as "ECU-AD-USS via ZCU-FL FR RL RR"
  participant SVC as "ECU-AD-SVC"
  participant SD as "SWC-AD-PA-SLOTDET"
  participant TP as "SWC-AD-PA-TRAJPLAN"
  participant SC as "SWC-AD-PA-SAFETYCORRIDOR"
  participant SG as "SWC-AD-PA-STOPGATE"
  participant ISL as "SAFETY-ISLAND supervisor"
  USS->>SD: "UssObstacleMap with LIN checksum and capture time"
  SVC->>SD: "Surround-view objects and calibration valid"
  SD->>TP: "ParkingSlot geometry and confidence"
  TP->>SC: "ParkingTrajectory and swept-path envelope"
  SC->>SG: "CorridorVerdict clear"
  SG->>ISL: "Low-speed EPS and BBW request with E2E Profile 5"
  Note over USS,ISL: "Fault injection: USS echo anomaly and VRU intrusion"
  USS-->>SC: "Implausible echo jump then 150 ms timeout"
  SC->>SG: "CorridorVerdict violation and U1A14"
  SG->>ISL: "Emergency stop request and cancellation frame"
```

Diagram D7 — `ECU-AD-PA` operating state machine (traces `REQ-PA-SAF-002`, `REQ-PA-DIA-001`, `UC-PA-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and USS bring-up" as SYNC
  state "ACTIVE_FULL dual-source parking manoeuvre" as FULL
  state "ACTIVE_DEGRADED reduced speed and margin" as DEG
  state "CORRIDOR_HOLD obstacle or VRU in corridor" as HOLD
  state "EMERGENCY_STOP immediate brake through safety island" as STOP
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> STOP : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> STOP : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> STOP : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and operator authorisation"
  FULL --> HOLD : "VRU or obstacle in swept-path corridor"
  HOLD --> FULL : "corridor clear for 500 ms assumption"
  FULL --> DEG : "camera or USS redundancy reduced"
  DEG --> HOLD : "corridor violation"
  HOLD --> STOP : "violation persists or brake required"
  FULL --> STOP : "USS echo anomaly, E2E debounce trip or supervisor mismatch"
  STOP --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 `SWC-AD-PA-SLOTDET` — USS/Camera Slot Detection

**Responsibility:** time-align USS obstacle maps and surround-view objects, filter crosstalk/false echoes and publish parking slot geometry with validity and confidence. Traces `REQ-PA-FUN-001`, `REQ-PA-PRF-001`, `REQ-PA-IF-001`, `REQ-PA-SAF-004`, `UTP-PA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `UssObstacleMap` | in | `ECU-AD-USS` via `ZCU-*` | 20–50 ms *(illustrative)* | m, s; LIN checksum / E2E Profile 1, ISO 23150-14:2026 |
| `SurroundObjects` | in | `ECU-AD-SVC` / `ECU-AD-CAM-R` | 20 ms *(illustrative)* | m, rad; DDS QoS deadline/liveliness, E2E Profile 5 |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `ParkingSlot` | out | `SWC-AD-PA-TRAJPLAN` | 20 ms *(illustrative)* | Slot corners, width/length, confidence, validity |

Diagram D8 — `SLOTDET` block architecture:

```mermaid
flowchart LR
  IN["LIN and E2E check plus timestamp latch"] --> ECHO["USS crosstalk and false-echo filter"]
  ECHO --> FUSE["USS and surround-view slot fusion"]
  CAL["Signed extrinsics and slot calibration"] --> FUSE
  FUSE --> CONF["Slot geometry and confidence gate"]
  CONF --> OUT["ParkingSlot publisher"]
```

Diagram D9 — `SLOTDET` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive UssObstacleMap and SurroundObjects"] --> B{"LIN checksum and E2E Profile 5 OK?"}
  B -->|"no"| E["Increment fault counter and report U1A71"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Filter USS echoes with bounded loops"]
  D --> G{"Slot boundaries agree across USS and camera?"}
  G -->|"no"| H["Mark slot unconfirmed and degrade source"]
  G -->|"yes"| I["Publish ParkingSlot with confidence"]
  E --> K["2-cycle USS or 3-cycle camera debounce then U1A14 stop"]
  F --> K
```

Diagram D10 — `SLOTDET` normal and fault sequence:

```mermaid
sequenceDiagram
  participant USS as "ECU-AD-USS"
  participant SVC as "ECU-AD-SVC"
  participant E2E as "Integrity supervision"
  participant SD as "SLOTDET"
  participant TP as "TRAJPLAN"
  USS->>E2E: "UssObstacleMap and LIN checksum"
  SVC->>E2E: "SurroundObjects with E2E Profile 5"
  E2E->>SD: "Verified obstacle map and capture time"
  SD->>TP: "ParkingSlot geometry and confidence"
  Note over USS,TP: "Fault injection: USS crosstalk and 150 ms timeout"
  USS-->>E2E: "Implausible echo then timeout"
  E2E->>SD: "Quarantine USS after 2-cycle debounce assumption"
  SD->>TP: "Unconfirmed slot and stop recommendation"
```

**Scheduling / calibration / failure modes:** `PA_SlotDetect()` 20 ms periodic *(illustrative)*, WCET 2–4 ms *(assumption)*; static transducer cap *(assumption: <=16 channels, <=64 echoes)*; signed USS/camera extrinsics via `0x31`. Faults: `U1A14` PA emergency stop, `U1A70` timestamp discontinuity, `U1A71` LIN/E2E CRC/counter, `U1A72` USS echo anomaly/crosstalk. MISRA C:2025 / CERT C compliant; no heap or recursion.

### 6.2 `SWC-AD-PA-TRAJPLAN` — Low-Speed Trajectory Generation

**Responsibility:** compute a bounded, jerk-limited low-speed parking trajectory from slot geometry, pose and obstacle constraints, with a digest for supervisor checking. Traces `REQ-PA-FUN-002`, `REQ-PA-PRF-004`, `REQ-PA-SAF-002`, `UTP-PA-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ParkingSlot` | in | `SWC-AD-PA-SLOTDET` | 20 ms *(illustrative)* | Geometry, confidence |
| `Pose` / `WorldModel` | in | `ECU-AD-MAP`, `ECU-AD-SF` | 20 ms *(illustrative)* | m, rad; DDS QoS deadline, E2E Profile 5 |
| `TrajectoryCal` | in | `SWC-AD-PA-STOPGATE` | boot + on calibration | Signed curvature, speed and swept-path margin table |
| `ParkingTrajectory` | out | `SWC-AD-PA-SAFETYCORRIDOR` | 20 ms *(illustrative)* | Waypoints, curvature, v_max, digest |

Diagram D11 — `TRAJPLAN` block architecture:

```mermaid
flowchart LR
  SLOT["ParkingSlot and Pose"] --> INIT["Candidate path generation"]
  INIT --> OPT["Curvature and clearance optimisation"]
  CAL["Signed speed and margin table"] --> OPT
  OPT --> BOUND["Speed jerk and curvature clamp"]
  BOUND --> DIG["Trajectory digest"]
  DIG --> OUT["ParkingTrajectory publisher"]
```

Diagram D12 — `TRAJPLAN` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate slot, pose and WorldModel"] --> B{"Pose E2E and localisation confidence OK?"}
  B -->|"no"| Z["Suppress trajectory and report U1A73"]
  B -->|"yes"| C{"Feasible collision-free path exists?"}
  C -->|"no"| Z
  C -->|"yes"| D["Compute curvature-bounded path with static iteration cap"]
  D --> E{"v_max and swept-path margin within calibration?"}
  E -->|"no"| F["Reduce speed and widen margin or abort"]
  E -->|"yes"| G["Publish ParkingTrajectory with digest"]
  F --> G
```

Diagram D13 — `TRAJPLAN` sequence:

```mermaid
sequenceDiagram
  participant SD as "SLOTDET"
  participant MAP as "ECU-AD-MAP"
  participant TP as "TRAJPLAN"
  participant SC as "SAFETYCORRIDOR"
  SD->>TP: "ParkingSlot geometry and confidence"
  MAP->>TP: "Pose and localisation confidence"
  TP->>SC: "ParkingTrajectory and swept-path digest"
  Note over MAP,SC: "Fault injection: pose drift or infeasible slot"
  MAP-->>TP: "Low confidence and pose jump"
  TP->>SC: "Abort trajectory and request U1A73"
```

**SWE.3 / SWE.4 design rules:** fixed-point waypoint representation *(assumption)*, static iteration bound *(assumption: <=32 optimiser iterations)*, bounded loops, explicit initialisation, MISRA C:2025 / CERT C compliance; scheduling `PA_TrajPlan()` 20 ms *(illustrative)*, WCET 4–7 ms *(assumption)*.

### 6.3 `SWC-AD-PA-SAFETYCORRIDOR` — Dynamic Corridor and VRU Monitor

**Responsibility:** continuously check the swept-path corridor against all USS/camera obstacles and VRU candidates, including low-speed cross-traffic and occluded-zone assumptions, and emit `CorridorVerdict`. Traces `REQ-PA-FUN-003`, `REQ-PA-SAF-001`, `REQ-PA-SAF-004`, `UTP-PA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ParkingTrajectory` | in | `SWC-AD-PA-TRAJPLAN` | 20 ms *(illustrative)* | Waypoints, swept-path envelope, digest |
| `UssObstacleMap` | in | `ECU-AD-USS` | 20–50 ms *(illustrative)* | m, confidence, LIN checksum / E2E Profile 1 |
| `BsmStatus` | in | `ECU-AD-BSM` | 20 ms *(illustrative)* | Rear cross-traffic warning and degradation |
| `CorridorVerdict` | out | `SWC-AD-PA-STOPGATE` | 10 ms *(illustrative)* | CLEAR / HOLD / VIOLATION with reason |

Diagram D14 — `SAFETYCORRIDOR` block architecture:

```mermaid
flowchart LR
  TRAJ["ParkingTrajectory and swept-path envelope"] --> SWEPT["Occupancy grid projection"]
  OBS["UssObstacleMap and camera objects"] --> GATE["Dynamic obstacle and VRU gate"]
  BSM["BsmStatus and VehicleDynamics"] --> GATE
  SWEPT --> VERDICT["Corridor verdict and hysteresis"]
  GATE --> VERDICT
  VERDICT --> OUT["CorridorVerdict publisher"]
```

Diagram D15 — `SAFETYCORRIDOR` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate swept path against obstacles and VRU"] --> B{"USS and camera health valid?"}
  B -->|"no"| Z["Fail-safe VIOLATION and U1A14 stop"]
  B -->|"yes"| C{"Any obstacle or VRU inside safety corridor?"}
  C -->|"yes"| H["HOLD or VIOLATION with stop distance check"]
  C -->|"no"| D{"BsmStatus rear cross-traffic warning active?"}
  D -->|"yes"| H
  D -->|"no"| E["Corridor CLEAR with margin status"]
  H --> F{"Time to stop within calibrated brake envelope?"}
  F -->|"no"| Z
  F -->|"yes"| G["Publish HOLD and inhibit trajectory request"]
```

Diagram D16 — `SAFETYCORRIDOR` sequence:

```mermaid
sequenceDiagram
  participant TP as "TRAJPLAN"
  participant USS as "ECU-AD-USS"
  participant BSM as "ECU-AD-BSM"
  participant SC as "SAFETYCORRIDOR"
  participant SG as "STOPGATE"
  TP->>SC: "ParkingTrajectory and swept-path envelope"
  USS->>SC: "UssObstacleMap"
  BSM->>SC: "BsmStatus rear cross traffic"
  SC->>SG: "CorridorVerdict clear"
  Note over USS,SG: "Fault injection: child enters swept path"
  USS-->>SC: "Close-range obstacle inside corridor"
  SC->>SG: "CorridorVerdict VIOLATION and U1A14"
```

**Failure modes / DTC:** `U1A14` PA emergency stop, `U1A74` corridor violation, `U1A75` rear cross-traffic inhibit. Scheduling: `PA_CorridorCheck()` 10 ms *(illustrative)*, WCET 1–3 ms *(assumption)*; fixed-size grid cells, no heap.

### 6.4 `SWC-AD-PA-STOPGATE` — Dual-Inverted Stop Latch and Diagnostic Gateway

**Responsibility:** hold the dual-inverted motion/stop latch, protect and publish 10 ms CAN FD requests or immediate emergency-stop frames through `SAFETY-ISLAND`, publish `PaStatus`, and serve UDS diagnostics, signed calibration and A/B rollback. Traces `REQ-PA-DIA-001..004`, `REQ-PA-SAF-002`, `REQ-PA-SEC-002`, `UC-PA-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CorridorVerdict` | in | `SWC-AD-PA-SAFETYCORRIDOR` | 10 ms *(illustrative)* | CLEAR / HOLD / VIOLATION |
| `OperatorAuthorisation` | in | Driver / remote operator via `ECU-AD-DC` | event + 10 ms *(illustrative)* | Authenticated authorisation token, E2E Profile 5 |
| `Low-Speed Request / Stop` | out | `SAFETY-ISLAND` → `ECU-CH-EPS` / `ECU-CH-BBW` | 10 ms *(illustrative)* | CAN FD, E2E Profile 5, SecOC MAC |
| `PaStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM`, `ECU-SY-EDR` | 10 ms + event *(illustrative)* | DDS, degradation mask and DID snapshot |

Diagram D17 — `STOPGATE` block architecture with SWE.4 guard pattern:

```mermaid
flowchart LR
  VER["CorridorVerdict and OperatorAuthorisation"] --> LATCH{"Dual-inverted enable pair valid?"}
  LATCH -->|"no"| STOP["Emit emergency stop frame and U1A14"]
  LATCH -->|"yes"| P5["AUTOSAR E2E Profile 5 and SecOC"]
  P5 --> TX["CAN FD EPS and BBW request"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `STOPGATE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Prepare 10 ms parking request"] --> B{"CorridorVerdict VIOLATION or authorisation lost?"}
  B -->|"yes"| Z["Fail-safe emergency stop and U1A14"]
  B -->|"no"| C{"Dual-inverted enable pair valid?"}
  C -->|"no"| Z
  C -->|"yes"| D{"E2E Profile 5 and SecOC context healthy?"}
  D -->|"no"| Z
  D -->|"yes"| E{"CAN FD ACK and deadline within 30 ms assumption?"}
  E -->|"no"| F["3-cycle debounce then U1A71 and emergency stop"]
  E -->|"yes"| G["Publish request and PaStatus"]
```

Diagram D19 — `STOPGATE` calibration and signed A/B rollback sequence (traces `UC-PA-005`, `REQ-PA-SEC-002`, `REQ-PA-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant SG as "SWC-AD-PA-STOPGATE"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>SG: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>SG: "0x31 signed USS extrinsics and corridor margin"
  SG->>HSM: "Verify signature and checksum"
  HSM-->>SG: "Verification verdict"
  alt "signature valid"
    SG->>NVM: "Commit calibration with monotonic version"
    SG-->>TST: "0x31 positive response"
  else "signature invalid"
    SG->>NVM: "Retain previous valid calibration"
    SG->>DEM: "Report U1A72 and security event"
    SG-->>TST: "0x31 negative response"
  end
  OTA->>SG: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  SG->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>SG: "Activate new slot"
  else "hash invalid"
    HSM-->>SG: "Roll back to golden slot and fail-silent"
    SG->>DEM: "Report U1A76"
  end
```

**SWE.4 illustrative defensive corridor-stop guard pattern** *(illustrative)*:

```c
/* SWE4-PA-001: illustrative ASIL-D corridor stop guard */
typedef struct {
    uint16_t motion_enable;
    uint16_t motion_enable_inv;  /* dual-inverted safety storage */
    uint16_t e2e_counter;
} PaStopGateState;

static PaStopGateState pa_gate = {0U, 0xFFFFU, 0U};

static bool Pa_MotionPermitted(const PaCorridorVerdict *cor,
                               const PaOperatorAuth *auth,
                               const PaSupervisorVerdict *sup)
{
    if ((cor == NULL) || (auth == NULL) || (sup == NULL)) {
        return false;
    }
    if ((pa_gate.motion_enable ^ pa_gate.motion_enable_inv) != 0xFFFFU) {
        return false; /* dual-inverted storage corrupted */
    }
    if ((cor->state != PA_CORRIDOR_CLEAR) || (auth->authorised == false)) {
        return false; /* corridor violation or authorisation withdrawn */
    }
    if (E2E_CheckProfile5(cor->payload, cor->crc, cor->counter) != E_OK) {
        return false; /* CRC or counter failure */
    }
    return (sup->agreement == AD_AGREE_OK);
}
```

Every rejection path issues an emergency stop via `SAFETY-ISLAND`, reports a Dem event and sets `U1A14`; no rejection path may fall through to motion transmission.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| PA emergency stop / corridor violation | Corridor verdict and stop gate | immediate | `U1A14` | `0x19`, `0x22` DID stop reason, emergency stop via `SAFETY-ISLAND` |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A70` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| LIN / E2E CRC or counter / CAN FD ACK loss | LIN checksum / `E2E_P05Check` and ACK monitor | 2 cycles USS, 3 cycles CAN FD *(illustrative)* | `U1A71` | `0x19`, quarantine source, emergency stop |
| USS echo anomaly or calibration invalid | Echo plausibility and signed hash | 2 cycles / immediate | `U1A72` | `0x31` rollback to previous valid calibration, fail-silent |
| Pose/localisation low confidence | `ECU-AD-MAP` confidence and jump check | 3 cycles *(illustrative)* | `U1A73` | `0x19`, abort trajectory, emergency stop |
| Corridor violation / rear cross-traffic inhibit | Swept-path grid and `BsmStatus` | immediate | `U1A74` / `U1A75` | `0x19`, hold or stop, inhibit resumption |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A76` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A14`, `U1A70`–`U1A76` *(assumption)* with status mask and snapshot | `REQ-PA-DIA-001`, `REQ-PA-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Stop reason, active slot ID, corridor-clearance bitmask, last USS snapshot, authorisation state, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-PA-DIA-003`, `REQ-PA-DIA-004`, `REQ-PA-SEC-003` |
| Routine control | UDS `0x31` | USS transducer offsets, surround-view extrinsics, swept-path safety margin, stop distance; signed payload, checksum and monotonic version before NvM commit | `REQ-PA-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-PA-SEC-002`, `UC-PA-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-PA-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-PA-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the <=100 ms corridor-to-stop *(assumption)* and D3 100–150 ms FTTI envelope *(illustrative)* with supervisor sub-chain <20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| USS echo and camera capture with gPTP timestamp | `ECU-AD-USS`, `ECU-AD-CAM-R`, `ZCU-*` | 0–20 ms *(assumption)* | 2-cycle USS debounce / 150 ms timeout quarantine |
| `SLOTDET` filtering and slot fusion | `SWC-AD-PA-SLOTDET` | 2–4 ms *(assumption)* | Mark slot unconfirmed, stop demand |
| `TRAJPLAN` bounded trajectory | `SWC-AD-PA-TRAJPLAN` | 4–7 ms *(assumption)* | Static iteration cap, abort trajectory |
| `SAFETYCORRIDOR` and `STOPGATE` E2E/SecOC | `SWC-AD-PA-SAFETYCORRIDOR`, `SWC-AD-PA-STOPGATE` | 1–3 ms *(assumption)* | Invalidate dual-inverted enable, emergency stop |
| Independent supervisor stop gate | `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | <20 ms *(illustrative)* | Direct emergency stop via `ECU-CH-BBW` |
| **Total corridor violation to stop decision** | `ECU-AD-PA` + `SAFETY-ISLAND` | **<=50 ms *(assumption)* of the 100 ms budget** | Preserves margin for `ECU-CH-BBW` friction brake |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-PA` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**; production parking stacks commonly combine USS gateway, surround-view and trajectory functions in a domain or parking controller (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)). The four named SWCs are a virtual-ECU partition decomposition.
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** low-speed VRU intrusion, USS crosstalk, tow-ball/curb false echoes and camera glare are functional insufficiencies without E/E faults and require scenario-based V&V per ISO 34505:2025 plus ODD restriction and corridor margins in addition to ASIL-B/D E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **UN R151 Amd.1 BSIS / UN R152 AEBS envelopes (G13):** UN R151 Amd.1 para 5.3.1.4 defines a concrete bicycle BSIS envelope (5–20 km/h, 0.9–4.25 m lateral separation, impact position 0–6 m from front-right corner, no signal required beyond 30 m rear / 7 m front) and paras 6.5.8 / 6.7 require non-activation for stationary objects; UN R152 02 series plus Supplement 6 (adopted 2026-06-24, **not yet in force**, para 12.3.3 12-month transition) defines M1/N1 AEBS rear-end/pedestrian/bicycle scope and AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3. Neither regulation type-approves automated parking; both inform adjacent VRU geometry and the AEBS/ADS mode boundary owned by `ECU-AD-DC`. UN R157 Rev.1 MRM applies to ALKS, not parking.
- **ISO 23150:2026 series and AUTOSAR (verified against ISO catalogue):** ISO 23150:2023 is **withdrawn** and replaced by ISO 23150-1:2026, -2:2026 (potentially moving, road, static and free-space object interfaces), -11/-12/-13/-14/-15:2026 (technology-specific; -14 is ultrasonic specific) and -20:2026 (supportive sensor performance, health, calibration and common sensor input interfaces). Electrical, mechanical and raw-data interfaces are excluded, so GMSL2 / LIN / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds the logical interface via non-platform `ara::com` services, `SWS_ADI_00005` mandates processing by package timestamp, and ADI excludes sensor control, so calibration routes through UDS `0x31`. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID, while USS LIN segments rely on LIN checksum / E2E Profile 1 *(assumption)*. Event-based authorisation and HMI topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ parking stacks are **fail-silent without redundancy**, so `ECU-AD-PA` inhibits manoeuvres and holds a safe stop on fault; any dual-channel fail-operational emergency stop is **forward-looking** and confined to the parking ODD pending OEM homologation. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a highway-ALKS system-level concept (G2) and is not claimed as parking type approval.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, speed, margin, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including USS/camera capture-skew measurement and the OEM ISO 26262-9:2018 Clause 5.4.9 / Table 1 decomposition tuple for the ASIL-D stop path.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -13:2026, -14:2026, -20:2026 and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 151 Amendment 1 (BSIS bicycle envelope para 5.3.1.4, stationary-object paras 6.5.8 and 6.7): https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft (ECE/TRANS/WP.29/2026/84, adopted 2026-06-24, entry into force pending): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R157 Rev.1: https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 17987 (LIN), ISO 16750, UN R10: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

