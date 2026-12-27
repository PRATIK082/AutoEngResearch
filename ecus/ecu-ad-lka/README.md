# ECU-AD-LKA ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

# ECU-AD-LKA — Lane-Keeping Assist ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-LKA` (Lane-Keeping Assist ECU, `USER-41`, domain D3 — ADAS & Autonomous Driving)  
**Host / SoC class / Stack / Safety / Placement:** `HPC-ADAS` · ADAS SoC partition · DDS, CAN FD EPS gateway · ASIL-D *(illustrative)* · HPC (G3 primary, G1 supervisor split)  
**Input provenance:** `USER-41` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · `DERIVED` from [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. `ECU-AD-LKA` is an architecture-level **virtual ECU (vECU) partition** on `HPC-ADAS`, one of the 22 canonical `ECU-AD-*` functional/virtual anchors rather than a separate production metal ECU. All ASIL, FTTI, cycle, latency, torque, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard or regulation with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-LKA-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-003`, `UC-AD-001`, `UC-AD-002`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-LKA-001` | Highway lane-keeping assist and lane centring with bounded EPS request | `UC-AD-003` | Ignition on, front camera calibrated, `ECU-BD-COL` override healthy, speed within ODD *(assumption: 60–130 km/h)* | Bounded torque/angle request centred in detected lane with confidence and curvature limits | Lane confidence below threshold → cancel with HMI; EPS reject or supervisor mismatch → request cancellation via `SAFETY-ISLAND` |
| `UC-LKA-002` | Driver override and hands-on takeover precedence | `UC-AD-003` | LKA active, steering-column torque sensor live | Driver torque immediately supersedes assistance and suppresses request within 10 ms *(illustrative)* | Override signal stale or stuck → assume override active, cancel LKA and report `U1A11`/`U1A50` |
| `UC-LKA-003` | Lane-centring support during ACC stop-and-go and curve approach | `UC-AD-002` | `ECU-AD-ACC` active, `WorldModel` and `ECU-AD-MAP` pose valid | Smooth lateral path consistent with lead-object corridor and speed-limit input | Lead-object loss or map staleness → hold last bounded path briefly *(illustrative: 200 ms)* then cancel if lane confidence drops |
| `UC-LKA-004` | L3 ODD interlock and AEBS/ADS mutual exclusion coordination | `UC-AD-010`, `UC-AD-001` | `VAR-PSUV-001` hardware present, dual-channel diversity healthy | LKA request participates in ODD-monitored lateral control; AEBS path deactivated while ADS active and reactivated on ADS deactivation per UN R152 Supp. 6 draft paras 5.4.4.1–5.4.4.2 | ODD exit, channel divergence or supervisor fault → transition demand / MRM via `SAFETY-ISLAND` |
| `UC-LKA-005` | Cold start, calibration verification, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed lane calibration hash accepted, UDS/DoIP reachable | Boot or calibration hash mismatch → retain previous valid calibration, golden slot rollback, fail-silent LKA |

Diagram D3 — Use-case to SWC allocation (traces all `UC-LKA-*`, `REQ-LKA-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-LKA-001 lane centring"] --> S1["SWC-AD-LKA-LANEPATH"]
  U2["UC-LKA-002 driver override"] --> S3["SWC-AD-LKA-OVERRIDEGATE"]
  U3["UC-LKA-003 ACC curve support"] --> S2["SWC-AD-LKA-TORQUELIMIT"]
  U4["UC-LKA-004 L3 ODD interlock"] --> S3
  U5["UC-LKA-005 bring-up calibration and OTA"] --> S4["SWC-AD-LKA-REQTX"]
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> O1["SAFETY-ISLAND and ECU-CH-EPS"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-LKA-<TYPE>-NNN` and trace back to canonical `ECU-AD-LKA` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-FUN-001` | `ECU-AD-LKA` shall compute a bounded lane-centring path from ISO 23150 road/lane-boundary features and `WorldModel` ego pose, including curvature, confidence and boundary type. **Status**: Approved | ASIL-D *(illustrative)* / P1 | `UTP-LKA-001`, `ITP-LKA-003` | `ECU-AD-LKA`, `REQ-AD-FUN-004`; `UC-LKA-001` |
| `REQ-LKA-FUN-002` | `ECU-AD-LKA` shall convert the lane path into a bounded steering torque or angle request limited by vehicle speed, lateral acceleration and actuator envelope. **Implements**: `SWE1-LKA-001` | ASIL-D *(illustrative)* / P1 | `UTP-LKA-002`, `ITP-LKA-004` | `ECU-AD-LKA`, `REQ-AD-FUN-004`; `UC-LKA-001`, `UC-LKA-003` |
| `REQ-LKA-FUN-003` | `ECU-AD-LKA` shall suppress its request immediately on driver override from `ECU-BD-COL`, on LKA deactivation by `ECU-AD-DC`, or on EPS rejection, and shall never command steering without independent supervisor agreement. | ASIL-D *(illustrative)* / P1 | `STP-LKA-006`, `ITP-LKA-005` | `ECU-AD-LKA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-002`; `UC-LKA-002` |
| `REQ-LKA-FUN-004` | `ECU-AD-LKA` shall publish lane confidence, active/suppressed state, request digest and degradation flags to `ECU-AD-DC`, `ECU-AD-CA` and `ECU-SY-EDR` for mode arbitration and event recording. | ASIL-B/D *(illustrative)* / P2 | `ITP-LKA-006` | `ECU-AD-LKA`, `REQ-AD-DIA-004`; `UC-LKA-004`, `UC-LKA-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-PRF-001` | Lane-path update and request computation shall complete within a 20 ms cycle *(illustrative)*; a deadline miss exceeding 50 ms *(illustrative)* shall cancel the request and set `DEGRADED_PERCEPTION`. | ASIL-D *(illustrative)* / P1 | `STP-LKA-004` (HIL timestamp trace) | `ECU-AD-LKA`, `REQ-AD-PRF-002`, `REQ-AD-PRF-004`; `UC-LKA-001` |
| `REQ-LKA-PRF-002` | Motion-request CAN FD frames shall transmit at 10 ms with 30 ms reception timeout and 3-cycle debounce *(illustrative)*; gPTP capture-timestamp alignment shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-007`, `STP-LKA-005` | `ECU-AD-LKA`, `REQ-AD-PRF-003`, `REQ-AD-PRF-004`; `UC-LKA-001`, `UC-LKA-003` |
| `REQ-LKA-PRF-003` | Driver-override suppression shall take effect on the next 10 ms request cycle *(illustrative)* and in any case within the 100–150 ms end-to-end FTTI budget *(illustrative)* with ASIL-D supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-007` (override fault injection) | `ECU-AD-LKA`, `REQ-AD-PRF-001`; `UC-LKA-002` |
| `REQ-LKA-PRF-004` | The ASIL-D `ECU-AD-LKA` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so safety checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-008` (load and DVFS stress) | `ECU-AD-LKA`, `REQ-AD-PRF-007`; `UC-LKA-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-SAF-001` | `ECU-AD-LKA` implements the allocation of Safety Goal `SG-AD-001` (no unintended steering request from a perception or software fault): ASIL-D *(illustrative)* request integrity decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative decomposition pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-LKA-001`, `STP-LKA-008`, fault injection | `ECU-AD-LKA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-LKA-001`, `UC-LKA-004` |
| `REQ-LKA-SAF-002` | Technical Safety Requirement `TSR-LKA-001`: detection of E2E CRC/counter faults, timestamp discontinuities, lane-confidence collapse, driver-override stuck/frozen state, request envelope violation and supervisor disagreement shall within the FTTI budget drive the safe state (fail-silent request cancellation, `LKA_SUPPRESSED`, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-009`, `ITP-LKA-009` | `ECU-AD-LKA`, `REQ-AD-SAF-005`; `UC-LKA-001`, `UC-LKA-002` |
| `REQ-LKA-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `ECU-AD-LKA` partition and QM NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-LKA-010`, `ITP-LKA-010` | `ECU-AD-LKA`, `REQ-AD-SAF-004`; `UC-LKA-004` |
| `REQ-LKA-SAF-004` | SOTIF measures per ISO 21448:2022 shall address faded or obscured lane paint, glare, snow/ice coverage, construction-zone temporary markings and cut-in occlusion by lane-confidence gating, map-supported boundary hold and ODD restriction when no E/E fault is present. | ASIL-B/D *(illustrative)* / P1 | `ATP-LKA-002` (scenario catalogue) | `ECU-AD-LKA`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-LKA-001`, `UC-LKA-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-SEC-001` | `WorldModel`, `MapAttributes`, driver-override and request-release messages shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on CAN FD; Communication Management Identity and Access Management shall authorise every `ara::com` subscription. | CAL 3 *(assumption)* / P1 | `ITP-LKA-011`, `STP-LKA-011` | `ECU-AD-LKA`, `REQ-AD-SEC-001`; `UC-LKA-001` |
| `REQ-LKA-SEC-002` | Secure boot with signed images, signed lane-calibration payloads and model-hash verification shall gate activation of `ECU-AD-LKA`; a signature failure shall select the golden A/B slot, cancel steering requests and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-LKA-012` | `ECU-AD-LKA`, `REQ-AD-SEC-002`; `UC-LKA-005` |
| `REQ-LKA-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-LKA-013` | `ECU-AD-LKA`, `REQ-AD-SEC-004`; `UC-LKA-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-DIA-001` | `ECU-AD-LKA` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-D / P1 | `ITP-LKA-014` | `ECU-AD-LKA`, `REQ-AD-DIA-001`; `UC-LKA-005` |
| `REQ-LKA-DIA-002` | Lane-confidence loss, E2E counter/timeout, override-stuck, request-envelope rejection, supervisor mismatch and calibration checksum faults shall set `U1A11` (LKA suppressed, canonical D3 derivation) and sub-fault DTCs `U1A50`–`U1A54` *(assumption; OEM allocation pending)*, and set the matching LKA degradation bit in the `ECU-AD-DC` health DID. | ASIL-B/D *(illustrative)* / P1 | `STP-LKA-012`, `ITP-LKA-015` | `ECU-AD-LKA`, `REQ-AD-DIA-002`; `UC-LKA-001`, `UC-LKA-002` |
| `REQ-LKA-DIA-003` | Calibration routines (`0x31` RID for lateral-acceleration envelope, torque limits, lane-confidence hysteresis and camera-to-vehicle extrinsic alignment) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-LKA-016` | `ECU-AD-LKA`, `REQ-AD-DIA-003`; `UC-LKA-005` |
| `REQ-LKA-DIA-004` | `ECU-AD-LKA` shall expose DID values for active suppression reason, last lane confidence, request digest, override state and last pre-event lane path *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-LKA-013` | `ECU-AD-LKA`, `REQ-AD-DIA-004`; `UC-LKA-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate L2 lane-keeping assist with torque-limited request and driver-override supervision *(illustrative envelope)*; L3 ODD interlock is not required. | QM–ASIL-D *(illustrative)* / P1 | `ATP-LKA-003` | `ECU-AD-LKA`, `REQ-AD-CFG-001`; `UC-LKA-001` |
| `REQ-LKA-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable map-supported lane-boundary hold, wider speed range and L3 ODD interlock with `ECU-AD-ADS` / `ECU-AD-DC` *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-LKA-004` | `ECU-AD-LKA`, `REQ-AD-CFG-002`; `UC-LKA-004` |
| `REQ-LKA-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the wider vehicle corridor and reduced maximum lateral acceleration profile *(illustrative)*; an unknown or tampered signed variant manifest shall fail-silent LKA activation. | ASIL-D *(illustrative)* / P1 | `ATP-LKA-005`, `ITP-LKA-017` | `ECU-AD-LKA`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-LKA-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-IF-001` | Lane and road-boundary ingress shall follow ISO 23150-1/-2/-12/-13/-20:2026 logical semantics (moving/road/static objects, camera detection level, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-018` (schema conformance) | `ECU-AD-LKA`, `REQ-AD-IF-001`; `UC-LKA-001` |
| `REQ-LKA-IF-002` | Consumers shall process sensor and `WorldModel` data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, rad, Nm) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-019` | `ECU-AD-LKA`, `REQ-AD-IF-002`; `UC-LKA-003` |
| `REQ-LKA-IF-003` | Safety-related periodic `WorldModel`, driver-override and EPS motion-request streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E provides detection only, so `SWC-AD-LKA-OVERRIDEGATE` and `SWC-AD-LKA-REQTX` shall implement the consumer reaction. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-020` (E2E fault injection) | `ECU-AD-LKA`, `REQ-AD-IF-003`; `UC-LKA-001`, `UC-LKA-002` |
| `REQ-LKA-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-LKA` shall publish `LkaStatus` DDS and an E2E/SecOC-protected CAN FD EPS request through `SAFETY-ISLAND`, and consume `DriverOverride` CAN FD from `ECU-BD-COL`. | ASIL-D *(illustrative)* / P1 | `STP-LKA-014`, `ITP-LKA-021` | `ECU-AD-LKA`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-LKA-001`, `UC-LKA-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-ENV-001` | Host hardware and sensor front-ends shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for cabin-HPC and exterior camera mounting locations. | QM–ASIL-D / P1 | `STP-LKA-015` (environmental qualification) | `ECU-AD-LKA`, `REQ-AD-ENV-001`; `UC-LKA-005` |
| `REQ-LKA-ENV-002` | Camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and dedicated CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-016` (crank-dip test) | `ECU-AD-LKA`, `REQ-AD-ENV-002`; `UC-LKA-005` |
| `REQ-LKA-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM vision inference and non-safety logging; the ASIL-D lane-path, override, torque-limit and request runnables and the safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-017` (thermal chamber + DVFS stress) | `ECU-AD-LKA`, `REQ-AD-ENV-003`; `UC-LKA-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-LKA-001` Domain intent | Lane-keeping assist vECU delivers bounded lane-centring request with driver-override precedence across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-LKA-001` | Vehicle acceptance of LKA/ACC/lane-centring intent | `ECU-AD-LKA` |
| `SYS.1` | `SYS1-LKA-001` Vehicle/system requirements | `SG-AD-001` ASIL-D *(illustrative)* allocation, UN R157 lane-keeping concepts, ISO 21448:2022 faded-lane scenario envelope, FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals | `ATP-LKA-002` | Proving-ground and scenario-catalogue acceptance including glare, snow and construction cases | `ECU-AD-LKA`, `REQ-LKA-SAF-001`, `REQ-LKA-SAF-004` |
| `SYS.2` | `SYS2-LKA-001` System allocation and TSR | Allocate camera front-ends to `ZCU-FL/RL`, `ECU-AD-LKA` to `HPC-ADAS` ASIL-D partition, request firewall to `SAFETY-ISLAND`; `TSR-LKA-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-LKA-001` | System/HIL test of partitioning, override precedence, FFI and safe-state | `ECU-AD-LKA`, `REQ-LKA-SAF-002` |
| `HWE` | `HWE-LKA-001` Hardware requirements | ADAS SoC + lockstep safety MCU, 100/1000BASE-T1 TSN MAC, CAN FD transceiver, HSM, independent power/clock, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-LKA-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-LKA`, `ECU-CH-EPS`, `ECU-BD-COL` |
| `SWE.1` | `SWE1-LKA-001` Software requirements / SSR | ISO 23150 lane semantics, capability vector, timestamp-based processing, E2E Profile 5 check + reaction, override gate, envelope clamp, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-LKA-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-LKA`, `REQ-LKA-FUN-002`, `REQ-LKA-IF-003` |
| `SWE.2` | `SWE2-LKA-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-D partition, Classic safety-MCU supervisor via RTE/VFB | SWE.2 | Software architectural design | `ITP-LKA-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-LKA` |
| `SWE.3` | `SWE3-LKA-001` Module / detailed design | Bounded lane-polynomial fit, speed/lateral-accel envelope clamp, dual-inverted override latch, request validation and bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-LKA-001` | Module unit test with curve, faded-lane, override and fault-input vectors | `ECU-AD-LKA` |
| `SWE.4` | `SWE4-LKA-001` Code-level design | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter and timestamp guard before transmission, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-LKA-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-D guards)*, WCET and memory measurement | `ECU-AD-LKA` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-LKA-001`..`ATP-LKA-005` | `DOM-LKA-001`, `SYS1-LKA-001` | `REQ-LKA-FUN-*`, `REQ-LKA-SAF-001`, `REQ-LKA-SAF-004`, `REQ-LKA-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-LKA-001..005` scenarios pass; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-LKA-001`..`STP-LKA-017` | `SYS2-LKA-001`, `HWE-LKA-001` | `SYS2-LKA-001`, `HWE-LKA-001` | `**Status**: Approved` on `HWE` | HIL fault injection passes; FFI, override latency, timebase and power/thermal budgets verified |
| Integration | `ITP-LKA-001`..`ITP-LKA-021` | `SWE1-LKA-001`, `SWE2-LKA-001` | `SWE1-LKA-001`, `SWE2-LKA-001` | `**Status**: Approved` on `SWE.2` | ISO 23150:2026 schema, `ara::adi::sensoritf` capability vector, E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-LKA-001`..`UTP-LKA-002` | `SWE3-LKA-001`, `SWE4-LKA-001` | `SWE3-LKA-001`, `SWE4-LKA-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-LKA-001` through `UTP-LKA-002`):

```mermaid
flowchart LR
  D["DOM-LKA-001"] --> S1["SYS1-LKA-001"]
  S1 --> S2["SYS2-LKA-001"]
  S2 --> H["HWE-LKA-001"]
  H --> W1["SWE1-LKA-001"]
  W1 --> W2["SWE2-LKA-001"]
  W2 --> W3["SWE3-LKA-001"]
  W3 --> W4["SWE4-LKA-001"]
  A["ATP-LKA-001"] -.->|"Verifies"| S1
  ST["STP-LKA-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-LKA-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-LKA-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-LKA-LANEPATH` (`LKA-LanePath`) | Lane-boundary association, polynomial centre-path fit and lane-confidence estimation | ASIL-D | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` ASIL-D partition | In: `WorldModel` lane features, `MapAttributes`, `TimeStamp_gPTP`, signed lane extrinsics; Out: `LanePath` (c0/c1/c2/c3, confidence, boundary type) |
| `SWC-AD-LKA-TORQUELIMIT` (`LKA-TorqueLimit`) | Feed-forward + feedback steering request computation and envelope clamping | ASIL-D | Adaptive Platform ASIL-D partition, static resource group | In: `LanePath`, `VehicleDynamics`, signed envelope calibration; Out: `BoundedSteerReq` (torque/angle, lateral-accel bound, request digest) |
| `SWC-AD-LKA-OVERRIDEGATE` (`LKA-OverrideGate`) | Driver-override, mode/ODD interlock and supervisor agreement gate with explicit fail-safe branch | ASIL-D | Adaptive Platform ASIL-D partition + dual-inverted Classic safety-MCU latch | In: `DriverOverride` CAN FD, `ActiveMode`, `ODDStatus`, `SupervisorVerdict`; Out: `ReleaseEnable` (dual-inverted) or `Suppress` |
| `SWC-AD-LKA-REQTX` (`LKA-ReqTx`) | E2E/SecOC encoding, 10 ms CAN FD request publication, health and UDS/DID/RID gateway | ASIL-D | Adaptive Platform ASIL-D partition + Classic CAN FD supervision via RTE/VFB | In: `BoundedSteerReq`, `ReleaseEnable`, E2E status, UDS requests; Out: CAN FD EPS request to `SAFETY-ISLAND`, `LkaStatus` DDS, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-LKA-FUN-001..003`, `REQ-LKA-SAF-002`, `REQ-LKA-SAF-004`):

```mermaid
flowchart TD
  A["WorldModel lane features with gPTP capture stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A11 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E Profile 5 OK?"}
  C -->|"no"| Y["Quarantine lane source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["LANEPATH bounded polynomial fit"]
  D --> E{"Lane confidence above threshold and SOTIF checks OK?"}
  E -->|"no"| Y
  E -->|"yes"| F["TORQUELIMIT envelope clamp"]
  F --> G{"Driver override or mode interlock active?"}
  G -->|"yes"| Z
  G -->|"no"| H{"Supervisor agreement and dual-inverted enable OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["REQTX E2E Profile 5 and SecOC CAN FD"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-LKA-PRF-001`, `REQ-LKA-PRF-003`, `REQ-LKA-SAF-002`, `STP-LKA-009`):

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant LP as "SWC-AD-LKA-LANEPATH"
  participant TL as "SWC-AD-LKA-TORQUELIMIT"
  participant OG as "SWC-AD-LKA-OVERRIDEGATE"
  participant RQ as "SWC-AD-LKA-REQTX"
  participant ISL as "SAFETY-ISLAND supervisor"
  participant EPS as "ECU-CH-EPS"
  SF->>LP: "WorldModel lane boundaries and gPTP stamp"
  LP->>TL: "LanePath with confidence and curvature"
  TL->>OG: "BoundedSteerReq and request digest"
  OG->>RQ: "ReleaseEnable dual-inverted"
  RQ->>ISL: "CAN FD request with E2E Profile 5 and SecOC"
  ISL->>EPS: "Independently checked steering request"
  Note over SF,EPS: "Fault injection: faded lane markings and driver override"
  SF-->>LP: "Low lane confidence and timestamp jump"
  LP->>OG: "Degrade lane path and suppress request"
  OG->>RQ: "Invalidate ReleaseEnable and set U1A11"
  RQ->>ISL: "Cancellation frame and suppression reason"
```

Diagram D7 — `ECU-AD-LKA` operating state machine (traces `REQ-LKA-SAF-002`, `REQ-LKA-DIA-001`, `UC-LKA-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and lane bring-up" as SYNC
  state "ACTIVE_FULL lane centring with supervisor" as FULL
  state "ACTIVE_DEGRADED map held boundary or reduced ODD" as DEG
  state "SUPPRESSED driver override or lane loss" as SUP
  state "FAIL_SILENT no request publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and lane confidence high"
  FULL --> DEG : "map-supported boundary hold active"
  DEG --> FULL : "lane confidence recovered for 500 ms assumption"
  FULL --> SUP : "driver override or faded lane detected"
  DEG --> SUP : "map staleness or confidence collapse"
  SUP --> FULL : "override cleared and lane confidence restored"
  SUP --> SILENT : "suppression timeout or supervisor disagreement"
  FULL --> SILENT : "E2E debounce trip or envelope violation"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 `SWC-AD-LKA-LANEPATH` — Lane-Boundary Association and Centre-Path Fit

**Responsibility:** time-align ISO 23150 lane features and `WorldModel` ego pose, associate left/right boundaries, fit a bounded cubic polynomial centre path and emit lane confidence with SOTIF degradation flags. Traces `REQ-LKA-FUN-001`, `REQ-LKA-PRF-001`, `REQ-LKA-IF-001`, `REQ-LKA-SAF-004`, `UTP-LKA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `WorldModel` | in | `ECU-AD-SF` | 20 ms *(illustrative)* | m, s, rad; DDS QoS deadline/liveliness, E2E Profile 5, MACsec |
| `MapAttributes` | in | `ECU-AD-MAP` | 20 ms *(illustrative)* | Lane width and curvature attributes, signed map tile version |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `LanePath` | out | `SWC-AD-LKA-TORQUELIMIT` | 20 ms *(illustrative)* | c0..c3 coefficients, confidence, boundary type, capture time |

Diagram D8 — `LANEPATH` block architecture:

```mermaid
flowchart LR
  IN["E2E check and capture-timestamp latch"] --> ASSOC["Left and right boundary association"]
  ASSOC --> FIT["Bounded cubic polynomial fit"]
  CAL["Signed lane extrinsics and map tile version"] --> FIT
  FIT --> CONF["Confidence and SOTIF plausibility gate"]
  CONF --> OUT["LanePath publisher"]
  CONF --> DEG["Lane degradation flags"]
```

Diagram D9 — `LANEPATH` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive WorldModel lane features"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report U1A51"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Associate boundaries with bounded index loops"]
  D --> G{"Left and right boundary confidence valid?"}
  G -->|"no"| H["Map-supported boundary hold or confidence collapse"]
  G -->|"yes"| I["Fit polynomial with curvature bound"]
  H --> J["Publish LanePath with DEGRADED flag"]
  I --> J
  E --> K["3-cycle debounce assumption then fail-silent U1A11"]
  F --> K
```

Diagram D10 — `LANEPATH` normal and fault sequence:

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant E2E as "E2E supervision"
  participant FIT as "Boundary fit"
  participant TL as "TORQUELIMIT"
  SF->>E2E: "WorldModel with counter CRC DataID"
  E2E->>FIT: "Verified lane features and capture time"
  FIT->>TL: "LanePath coefficients and confidence"
  Note over SF,TL: "Fault injection: glare-induced lane dropout"
  SF-->>E2E: "Low-confidence boundary and timestamp jump"
  E2E->>FIT: "Quarantine lane source after 3-cycle debounce assumption"
  FIT->>TL: "Confidence collapse and suppression request"
```

**Scheduling / calibration / failure modes:** `LKA_LaneFit()` 20 ms periodic *(illustrative)*, WCET 3–5 ms *(assumption)*; static boundary buffer *(assumption: <=16 boundaries)*; signed lane extrinsics via `0x31` with monotonic version. Faults: `U1A11` lane confidence collapse (immediate suppression), `U1A50` timestamp discontinuity (1-cycle), `U1A51` E2E CRC/counter (3-cycle debounce), `U1A52` map/lane disagreement (3-cycle). `Dem_ReportErrorStatus()` on debounced faults; no heap or recursion; MISRA C:2025 / CERT C compliant.

### 6.2 `SWC-AD-LKA-TORQUELIMIT` — Steering Request Computation and Envelope Clamp

**Responsibility:** convert `LanePath` and `VehicleDynamics` into a feed-forward + feedback steering torque/angle request clamped to speed-dependent torque, lateral-acceleration and curvature limits. Traces `REQ-LKA-FUN-002`, `REQ-LKA-PRF-004`, `REQ-LKA-SAF-002`, `UTP-LKA-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LanePath` | in | `SWC-AD-LKA-LANEPATH` | 20 ms *(illustrative)* | Coefficients, confidence, capture time |
| `VehicleDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` via `SAFETY-ISLAND` | 10 ms *(illustrative)* | m/s, yaw rate, steering angle; E2E Profile 5 |
| `EnvelopeCal` | in | `SWC-AD-LKA-REQTX` | boot + on calibration | Signed torque/accel table, CRC and version |
| `BoundedSteerReq` | out | `SWC-AD-LKA-OVERRIDEGATE` | 10 ms *(illustrative)* | Nm or rad, request digest, envelope status |

Diagram D11 — `TORQUELIMIT` block architecture:

```mermaid
flowchart LR
  LP["LanePath and VehicleDynamics"] --> FF["Feed-forward curvature term"]
  LP --> FB["Lateral error and heading feedback"]
  FF --> SUM["Bounded request summation"]
  FB --> SUM
  ENV["Speed-dependent envelope lookup table"] --> CLAMP["Torque and lateral-accel clamp"]
  SUM --> CLAMP
  CLAMP --> DIG["Request digest and envelope status"]
  DIG --> OUT["BoundedSteerReq publisher"]
```

Diagram D12 — `TORQUELIMIT` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["LanePath and VehicleDynamics valid"] --> B{"Vehicle dynamics E2E and plausibility OK?"}
  B -->|"no"| Z["Suppress request and report U1A53"]
  B -->|"yes"| C["Feed-forward plus feedback with bounded gains"]
  C --> D{"Requested torque within speed-dependent envelope?"}
  D -->|"no"| E["Clamp to envelope and set CLIPPED flag"]
  D -->|"yes"| F["Compute request digest"]
  E --> G{"Clipped deviation within hysteresis limit?"}
  G -->|"no"| Z
  G -->|"yes"| F
  F --> H["Publish BoundedSteerReq"]
```

Diagram D13 — `TORQUELIMIT` sequence:

```mermaid
sequenceDiagram
  participant LP as "LANEPATH"
  participant VD as "VehicleDynamics"
  participant FF as "Feed-forward and feedback"
  participant CL as "Envelope clamp"
  participant OG as "OVERRIDEGATE"
  LP->>FF: "LanePath coefficients and confidence"
  VD->>CL: "Ego speed and yaw rate with E2E"
  FF->>CL: "Raw steering request"
  CL->>OG: "BoundedSteerReq and digest"
  Note over VD,OG: "Fault injection: implausible ego speed"
  VD-->>CL: "E2E counter jump and speed spike"
  CL->>OG: "Suppress request and report U1A53"
```

**SWE.3 / SWE.4 design rules:** fixed-point arithmetic with documented scaling *(assumption)*, compile-time gain tables, bounded loops, dual-inverted `enable` / `enable_inv` words, explicit initialisation and MISRA C:2025 / CERT C compliance. Illustrative defensive guard pattern (batch-level C snippet):

```c
/* SWE4-LKA-001: illustrative defensive guard for ASIL-D LKA request */
typedef struct {
    uint16_t enable;
    uint16_t enable_inv;   /* dual-inverted safety storage */
    uint16_t e2e_counter;
} LkaSafetyState;

static LkaSafetyState lka_state = {0U, 0xFFFFU, 0U};

static bool Lka_RequestValid(const LkaBoundedReq *req,
                             const LkaOverrideState *ovr,
                             const LkaSupervisorVerdict *sup)
{
    bool ok = false;
    if ((req == NULL) || (ovr == NULL) || (sup == NULL)) {
        return false;
    }
    if ((lka_state.enable ^ lka_state.enable_inv) != 0xFFFFU) {
        return false; /* dual-inverted storage corrupted */
    }
    if (E2E_CheckProfile5(req->payload, req->crc, req->counter) != E_OK) {
        return false; /* CRC or counter failure */
    }
    if (ovr->driver_override || (ovr->status_valid == false)) {
        return false; /* driver always wins; stale override fails safe */
    }
    if (sup->agreement != AD_AGREE_OK) {
        return false; /* independent evaluator mismatch */
    }
    ok = (req->torque <= LKA_ENVELOPE_TORQUE_MAX) &&
         (req->lat_accel <= LKA_ENVELOPE_LAT_ACCEL_MAX);
    return ok;
}
```

Every rejection path reports a Dem event, sets `U1A11` and suppresses the request; no rejection path may fall through to CAN FD transmission. Scheduling: `LKA_Envelope()` 10 ms *(illustrative)*, WCET 1–2 ms *(assumption)*.

### 6.3 `SWC-AD-LKA-OVERRIDEGATE` — Driver Override, Mode Interlock and Supervisor Gate

**Responsibility:** arbitrate driver override from `ECU-BD-COL`, `ECU-AD-DC` active mode / ODD status and `SAFETY-ISLAND` supervisor verdict; hold the dual-inverted release enable only when all safety gates pass. Traces `REQ-LKA-FUN-003`, `REQ-LKA-SAF-001`, `REQ-LKA-SEC-001`, `UTP-LKA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `DriverOverride` | in | `ECU-BD-COL` | 10 ms *(illustrative)* | Boolean + torque threshold, E2E Profile 5, SecOC MAC |
| `ActiveMode` / `ODDStatus` | in | `ECU-AD-DC` | 10–20 ms *(illustrative)* | SOME/IP service, DDS QoS deadline |
| `SupervisorVerdict` | in | `ECU-AD-CA` / `ECU-AD-CTRL` | 10 ms *(illustrative)* | Independent agreement / cancellation, E2E Profile 5 |
| `ReleaseEnable` | out | `SWC-AD-LKA-REQTX` | 10 ms *(illustrative)* | Dual-inverted 16-bit safety enable + reason code |

Diagram D14 — `OVERRIDEGATE` block architecture:

```mermaid
flowchart LR
  OVR["DriverOverride and column torque"] --> DIAG["Override plausibility and stuck-signal diagnosis"]
  MOD["ActiveMode and ODDStatus"] --> ARB["Mode and interlock arbiter"]
  SUP["SupervisorVerdict"] --> VOTE["Dual-channel agreement check"]
  DIAG --> LATCH["Dual-inverted release latch"]
  ARB --> LATCH
  VOTE --> LATCH
  LATCH --> OUT["ReleaseEnable or Suppress with reason"]
```

Diagram D15 — `OVERRIDEGATE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate override, mode and supervisor inputs"] --> B{"Override E2E and plausibility OK?"}
  B -->|"no"| Z["Fail-safe: assume override active, invalidate ReleaseEnable, U1A50"]
  B -->|"yes"| C{"Driver override or hands-off policy violated?"}
  C -->|"yes"| Z
  C -->|"no"| D{"ActiveMode permits LKA and ODD valid?"}
  D -->|"no"| Z
  D -->|"yes"| E{"Supervisor agreement OK?"}
  E -->|"no"| Z
  E -->|"yes"| F["Set dual-inverted ReleaseEnable"]
```

Diagram D16 — `OVERRIDEGATE` sequence:

```mermaid
sequenceDiagram
  participant COL as "ECU-BD-COL"
  participant DC as "ECU-AD-DC"
  participant OG as "OVERRIDEGATE"
  participant ISL as "SAFETY-ISLAND supervisor"
  participant RQ as "REQTX"
  COL->>OG: "DriverOverride and column torque E2E"
  DC->>OG: "ActiveMode and ODDStatus"
  ISL->>OG: "SupervisorVerdict agreement"
  OG->>RQ: "ReleaseEnable dual-inverted"
  Note over COL,RQ: "Fault injection: driver torque override"
  COL-->>OG: "Override asserted with valid E2E"
  OG->>RQ: "Invalidate ReleaseEnable and report U1A11"
```

**Calibration / failure modes:** override torque threshold and hysteresis signed DID via `0x2E` / `0x31` behind `0x27` or `0x29`; `U1A11` LKA suppressed, `U1A50` override stuck/stale, `U1A54` supervisor mismatch. Latch is dual-inverted; any bit-flip or timeout immediately invalidates release. Scheduling: `LKA_OverrideCheck()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*.

### 6.4 `SWC-AD-LKA-REQTX` — E2E/SecOC Request Transmission and Diagnostic Gateway

**Responsibility:** protect and publish the 10 ms CAN FD EPS request through `SAFETY-ISLAND`, publish `LkaStatus` DDS, and serve UDS `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37` diagnostics, signed calibration and A/B rollback. Traces `REQ-LKA-DIA-001..004`, `REQ-LKA-IF-003`, `REQ-LKA-SEC-002`, `UC-LKA-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `BoundedSteerReq` | in | `SWC-AD-LKA-TORQUELIMIT` | 10 ms *(illustrative)* | Nm/rad + digest |
| `ReleaseEnable` | in | `SWC-AD-LKA-OVERRIDEGATE` | 10 ms *(illustrative)* | Dual-inverted enable |
| `EPS Motion Request` | out | `SAFETY-ISLAND` → `ECU-CH-EPS` | 10 ms *(illustrative)* | CAN FD, E2E Profile 5, SecOC MAC |
| `LkaStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM`, `ECU-SY-EDR` | 10 ms + event *(illustrative)* | DDS / SOME/IP, degradation mask and DID snapshot |

Diagram D17 — `REQTX` block architecture:

```mermaid
flowchart LR
  REQ["BoundedSteerReq and ReleaseEnable"] --> GATE{"Dual-inverted enable valid?"}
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
  A["Prepare 10 ms EPS request"] --> B{"ReleaseEnable dual-inverted pair valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A11"]
  B -->|"yes"| C{"E2E Profile 5 and SecOC context healthy?"}
  C -->|"no"| Z
  C -->|"yes"| D{"CAN FD ACK and deadline within 30 ms assumption?"}
  D -->|"no"| E["3-cycle debounce then U1A51 and request cancel"]
  D -->|"yes"| F["Publish request and LkaStatus"]
```

Diagram D19 — `REQTX` calibration and signed A/B rollback sequence (traces `UC-LKA-005`, `REQ-LKA-SEC-002`, `REQ-LKA-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant RQ as "SWC-AD-LKA-REQTX"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>RQ: "0x29 Authentication"
  TST->>RQ: "0x31 signed lane envelope calibration"
  RQ->>HSM: "Verify signature and checksum"
  HSM-->>RQ: "Verification verdict"
  alt "signature valid"
    RQ->>NVM: "Commit calibration with monotonic version"
    RQ-->>TST: "0x31 positive response"
  else "signature invalid"
    RQ->>NVM: "Retain previous valid calibration"
    RQ->>DEM: "Report U1A52 and security event"
    RQ-->>TST: "0x31 negative response"
  end
  OTA->>RQ: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  RQ->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>RQ: "Activate new slot"
  else "hash invalid"
    HSM-->>RQ: "Roll back to golden slot and fail-silent"
    RQ->>DEM: "Report U1A55"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Lane confidence collapse / suppressed request | Lane confidence threshold and SOTIF plausibility | 1–3 cycles *(illustrative)* | `U1A11` | `0x19`, `0x22` DID suppression reason, cancel request and HMI notice |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A50` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| E2E CRC / counter / CAN FD ACK loss | AUTOSAR E2E Profile 5 `E2E_P05Check` and ACK monitor | 3 cycles *(illustrative)* | `U1A51` | `0x19`, cancel request, set degradation bit |
| Map/lane calibration mismatch | Signed calibration hash and extrinsic bound check | immediate | `U1A52` | `0x31` rollback to previous valid calibration, fail-silent |
| Implausible vehicle dynamics / envelope violation | E2E + speed/lateral-accel range check | 3 cycles *(illustrative)* | `U1A53` | `0x19`, clamp then suppress, report supervisor |
| Supervisor disagreement or override stuck | Independent evaluator verdict / override plausibility | 1 cycle *(illustrative)* | `U1A54` | `0x19`, immediate cancellation via `SAFETY-ISLAND` |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A55` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` security event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A11`, `U1A50`–`U1A55` *(assumption)* with status mask and snapshot | `REQ-LKA-DIA-001`, `REQ-LKA-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Suppression reason, lane confidence, override state, request digest, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-LKA-DIA-003`, `REQ-LKA-DIA-004`, `REQ-LKA-SEC-003` |
| Routine control | UDS `0x31` | Lane envelope, torque limits, confidence hysteresis, camera-to-vehicle extrinsics; signed payload, checksum and monotonic version before NvM commit | `REQ-LKA-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-LKA-SEC-002`, `UC-LKA-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-LKA-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-LKA-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with supervisor sub-chain <20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Camera capture and gPTP timestamp | `ECU-AD-CAM-F`, `ZCU-FL` | 0–20 ms *(assumption)* | Frame quarantine on timestamp jump or >100 ms timeout *(illustrative)* |
| `WorldModel` lane features and alignment | `ECU-AD-SF` | 20 ms *(illustrative)* | Degrade lane source, `DEGRADED_PERCEPTION` |
| `LANEPATH` association and polynomial fit | `SWC-AD-LKA-LANEPATH` | 3–5 ms *(assumption)* | Truncate boundaries to static cap, set confidence collapse |
| `TORQUELIMIT` request and clamp | `SWC-AD-LKA-TORQUELIMIT` | 1–2 ms *(assumption)* | Clamp to envelope or suppress on implausible dynamics |
| `OVERRIDEGATE` and `REQTX` E2E/SecOC | `SWC-AD-LKA-OVERRIDEGATE`, `SWC-AD-LKA-REQTX` | 1–3 ms *(assumption)* | Invalidate dual-inverted enable, fail-silent cancellation |
| Independent supervisor check | `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | <20 ms *(illustrative)* | Request cancellation or MRM via D2/D1 |
| **Total lane perception to supervisor decision** | `ECU-AD-LKA` + `SAFETY-ISLAND` | **<=50 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for `ECU-CH-EPS` actuation |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-LKA` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**. Production topologies typically integrate LKA into a domain controller sharing compute with ACC/AEB and sensor perception; the four named SWCs are a virtual-ECU partition decomposition (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)).
- **ISO 23150:2026 series:** ISO 23150:2023 (Edition 2) is withdrawn and replaced by ISO 23150-1:2026 (general principles), -2:2026 (object-level), -11/-12/-13/-14:2026 (radar / lidar / camera / ultrasonic technology-specific logical interfaces) and -20:2026 (sensor performance/health). ISO 23150 defines a *logical* interface only, so GMSL2 / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds it as non-platform `ara::com` services; `SWS_ADI_00005` mandates processing by package timestamp, and ADI does not support sensor control/calibration — calibration therefore routes through UDS `0x31` / OEM service.
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID, and the consumer must implement timeout/liveliness and debounce reaction (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** faded lane markings, glare, snow and construction-zone confusion are functional insufficiencies with no E/E fault; lane confidence gating, ODD restriction and scenario-based V&V per ISO 34505:2025 are required in addition to ASIL-D E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **UN R157 / UN R152 envelopes:** UN R157 Rev.1 (01 series) provides ALKS lane-keeping and MRM concepts (MRM deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, reactivation only after a new engine start/run cycle); this dossier does **not** claim general L3 type approval. UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.2 (adopted June 2026, entry into force pending) require AEBS deactivation while ADS is active and automatic reactivation on ADS deactivation; `ECU-AD-DC` owns that interlock, which `ECU-AD-LKA` respects via `ActiveMode` (`G7`).
- **AUTOSAR / ISO 14229 / UN R156 baseline:** AUTOSAR R26-11 (published 2026-12-01) is the current platform baseline; ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ domain controllers are ASIL-D **fail-silent without redundancy**, so `ECU-AD-LKA` cancels or suppresses steering requests on fault rather than sustaining lateral control; dual-compute diversity and UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) are **forward-looking L3/L4** system properties pending OEM homologation and G2 evidence.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, torque, lateral-accel, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including camera rolling-shutter skew and OEM HARA decomposition tuple per ISO 26262-9:2018 Clause 5.4.9 / Table 1.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -20:2026 (sensor-to-fusion logical interface, object-level and sensor health/performance) and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features (IEEE 802.1AS, Qbv, Qci, CB) and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 157 Rev.1 (ALKS transition demand, lane-keeping and MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 to 02 series draft (AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.2): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication) and ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

