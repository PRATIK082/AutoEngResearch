# ECU-AD-TSR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-tsr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-tsr.md).

# ECU-AD-TSR — Traffic Sign Recognition ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-TSR` (Traffic Sign Recognition ECU, `USER-49`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, latency, cycle, timeout, power, memory and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-TSR` is the **traffic-sign detection, classification and speed-limit semantic function** on `HPC-ADAS`, consuming front-camera frames/features from `ECU-AD-CAM-F` via `ZCU-FL` and map speed attributes from `ECU-AD-MAP`. It publishes a confidence-qualified `SpeedLimit` DDS topic to `ECU-AD-ACC` and `ECU-AD-PLN` plus an HMI sign service to `HPC-COCKPIT`. It has **no direct brake, steering or propulsion authority**: `ECU-AD-ACC` and `ECU-AD-PLN` arbitrate any speed adaptation, and the UN R152 AEBS / ADS mutual-exclusion interlock remains owned by `ECU-AD-DC`.

Working principle in one cycle: (1) `TSR-SignDet` ingests gPTP-stamped front-camera frames or ISO 23150-13 camera feature/detection signals and finds circular/rectangular sign candidate ROIs within the calibrated camera geometry; (2) `TSR-Classify` runs a bounded multi-class sign classifier with numerical confidence, sign plausibility (country/region sign catalogue, physical size and position) and supplementary plate/condition parsing *(assumption)*; (3) `TSR-ConfFilter` performs M-of-N temporal debounce, tracks sign persistence and distance, rejects physically impossible speed jumps, and chooses the conservative limit on disagreement or low confidence; (4) `TSR-MapCompare` reconciles the sign-derived limit with `ECU-AD-MAP` speed attributes (map priority vs sign priority by region *(assumption)*), publishes `SpeedLimit` DDS with QoS deadline/liveliness and E2E Profile 5, and exposes calibration/confidence diagnostics via UDS/DoIP.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-TSR` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | A misread speed limit must never by itself cause emergency braking; ACC/PLN arbitrate |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Front camera stays at `ZCU-FL`** (`ECU-AD-CAM-F`); `ECU-AD-TSR` consumes digital frames / ISO 23150-13 features | Minimises analogue loss; `ZCU-FL` supplies eFuse power and capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` vision SoC partition** (`USER-49`, G3) | Needs shared gPTP timebase, NPU inference and proximity to `ECU-AD-MAP`, `ECU-AD-ACC` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable directly**; TSR confidence is one input to `ECU-AD-ADS` ODD checks | Loss of TSR causes conservative speed fallback, not MRM by itself |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Front camera ISP SEooC at `ZCU-FL`; ISO 23150-13 / DDS boundary** | Preserves supplier ISP assumptions; raw GMSL2 frames are outside ISO 23150 |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` vision SoC partition; front camera at `ZCU-FL` | Baseline catalogue |
| **SoC class** | Vision SoC with NPU/DSP inference accelerator and HSM *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS `SpeedLimit`, SOME/IP HMI service, `ara::adi::sensoritf` optional camera feature ingress, `ara::diag`/UDS over DoIP); 1000BASE-T1/100BASE-T1 with 802.1AS gPTP, 802.1Qbv and MACsec | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-TSR` partition share 5–12 W cruise, up to 25 W peak *(illustrative)*; thermal derate reduces non-safety HMI overlays before reducing sign-detection runnables | *(illustrative)* |
| **Memory / compute** | Static ROI and track pools *(assumption: <=32 sign candidates, <=8 active speed-limit tracks)*; model weights hash-verified at boot; <=50 % steady NPU reservation to preserve FFI under DVFS *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for "no hazardous speed-limit over-read" safety requirement; ISO 21448:2022 SOTIF scenario argument for glare, occlusion, weather and adversarial signage; CAL 2 *(assumption)* for model/calibration signature protection | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: speed-limit sign and no-overtaking display to HMI and ACC *(assumption)* · `VAR-PSUV-001`: full sign catalogue, map reconciliation and ADS speed-advisory input *(assumption)* · `VAR-CVAN-001`: heavy-vehicle speed-limit and bridge/weight-sign profile *(assumption)*; unknown signed variant manifest inhibits TSR | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-TSR-001`, `HWE-TSR-001`, `REQ-TSR-IF-001`, `REQ-TSR-SAF-001`):

```mermaid
flowchart LR
  CAM["ECU-AD-CAM-F front camera"] -->|"GMSL2 frames or ISO 23150-13 features"| ZCU["ZCU-FL deserialiser"]
  ZCU -->|"Frame pool and gPTP capture stamp"| DET["TSR-SignDet"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> DET
  DET --> CLS["TSR-Classify"]
  MODEL["Signed model hash and region catalogue"] --> CLS
  CLS --> CF["TSR-ConfFilter"]
  CF --> MAPC["TSR-MapCompare"]
  MAP["ECU-AD-MAP speed attributes"] --> MAPC
  MAPC -->|"SpeedLimit DDS with QoS deadline"| ACC["ECU-AD-ACC and ECU-AD-PLN"]
  MAPC -->|"HMI sign service"| HMI["HPC-COCKPIT"]
  MAPC -->|"TSRHealth and low confidence"| DC["ECU-AD-DC"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| CF
```

Diagram D2 — Recognition and conservative-limit decision (traces `G1`–`G5`, `REQ-TSR-SAF-002`, `REQ-TSR-FUN-003`):

```mermaid
flowchart TD
  A["Front camera frame with capture stamp"] --> B{"Camera health and timestamp OK?"}
  B -->|"no"| Z["Withdraw TSR limit and set U1A70 DTC"]
  B -->|"yes"| C{"Signed model hash and variant manifest valid?"}
  C -->|"no"| Z
  C -->|"yes"| D["TSR-SignDet ROI and TSR-Classify"]
  D --> E{"Classification confidence and physical plausibility OK?"}
  E -->|"no"| Y["Reject candidate and hold previous valid limit briefly assumption"]
  E -->|"yes"| F{"M of N temporal debounce passed?"}
  F -->|"no"| Y
  F -->|"yes"| G{"Sign and map speed attributes consistent?"}
  G -->|"no"| H["Select conservative minimum limit and flag conflict"]
  G -->|"yes"| I["Publish reconciled SpeedLimit"]
  H --> J["Publish conservative SpeedLimit and TSR_LOW_CONFIDENCE"]
  Y --> J
```

---

## 2. Use Cases (`UC-TSR-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-007`, `UC-AD-002`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-TSR-001` | Speed-limit sign detection and HMI display | `UC-AD-007` | Front camera calibrated, signed model loaded, region configured | Detected limit displayed with confidence and expiry | Glare/occlusion or low confidence -> withdraw sign display, `TSR_LOW_CONFIDENCE` |
| `UC-TSR-002` | Speed-limit assist supplied to ACC headway/speed profile | `UC-AD-002` | `ECU-AD-ACC` active, valid `SpeedLimit` DDS | ACC adopts no-greater-than-limit target speed | Map/sign conflict -> conservative minimum limit; timeout -> ACC retains driver-set limit |
| `UC-TSR-003` | Temporary construction / variable speed limit reconciliation with map | `UC-AD-007`, `UC-AD-010` | `ECU-AD-MAP` tile available, sign debounce passed | Temporary limit overrides stale map attribute where region policy permits | Unresolved conflict -> conservative limit plus HMI conflict note |
| `UC-TSR-004` | SOTIF adverse-condition handling (glare, rain, occlusion, sticker tampering) | `UC-AD-007` | ISO 21448:2022 scenario catalogue | Reduced confidence and conservative limit without false high limit | Physical implausibility or confidence collapse -> withdraw TSR contribution |
| `UC-TSR-005` | Cold start, signed model/calibration update, diagnostics and A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | Model hash accepted, UDS/DoIP reachable, signed update activated | Model/image hash mismatch -> golden slot rollback and fail-silent TSR |

Diagram D3 — Use-case to SWC allocation (traces all `UC-TSR-*` and `REQ-TSR-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-TSR-001 HMI speed sign"] --> S4["TSR-MapCompare"]
  U2["UC-TSR-002 ACC speed assist"] --> S4
  U3["UC-TSR-003 map conflict reconciliation"] --> S3["TSR-ConfFilter"]
  U4["UC-TSR-004 SOTIF adverse conditions"] --> S2["TSR-Classify"]
  U5["UC-TSR-005 model update and OTA"] --> S3
  S1["TSR-SignDet"] --> S2
  S2 --> S3
  S3 --> S4
  S4 --> O1["ECU-AD-ACC and ECU-AD-PLN"]
  S4 --> O2["HPC-COCKPIT"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-TSR-<TYPE>-NNN` and trace back to canonical `ECU-AD-TSR` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-FUN-001` | `ECU-AD-TSR` shall ingest front-camera frames or ISO 23150-13 camera feature/detection signals and detect circular and rectangular traffic-sign candidate ROIs within the calibrated camera field of view. | ASIL-B *(illustrative)* / P1 | `UTP-TSR-001`, `ITP-TSR-003` | `ECU-AD-TSR`, `REQ-AD-FUN-008`; `UC-TSR-001` |
| `REQ-TSR-FUN-002` | `ECU-AD-TSR` shall classify sign type and speed value using a signed model and regional sign catalogue, attach numerical confidence and physical plausibility (size, position, country catalogue), and parse supplementary condition plates where enabled *(assumption)*. | ASIL-B *(illustrative)* / P1 | `UTP-TSR-002`, `ITP-TSR-004` | `ECU-AD-TSR`, `REQ-AD-FUN-008`; `UC-TSR-001`, `UC-TSR-004` |
| `REQ-TSR-FUN-003` | `ECU-AD-TSR` shall apply M-of-N temporal debounce *(assumption: 3 of 5 frames)*, track sign persistence and reject implausible speed jumps, selecting the conservative minimum limit on disagreement or low confidence. | ASIL-B *(illustrative)* / P1 | `UTP-TSR-003`, `ITP-TSR-005` | `ECU-AD-TSR`, `REQ-AD-SAF-006`; `UC-TSR-002`, `UC-TSR-004` |
| `REQ-TSR-FUN-004` | `ECU-AD-TSR` shall reconcile sign-derived limits with `ECU-AD-MAP` speed attributes per regional priority policy, publish the `SpeedLimit` DDS topic and HMI sign service, and report confidence and conflict status to `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-006` | `ECU-AD-TSR`, `REQ-AD-FUN-008`; `UC-TSR-002`, `UC-TSR-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-PRF-001` | Camera frame-to-`SpeedLimit` publication latency shall be <=80 ms *(illustrative)* at 30 fps *(illustrative)*; a 100 ms frame timeout or 3-frame fault debounce *(illustrative)* shall withdraw the TSR contribution and set `TSR_LOW_CONFIDENCE`. | ASIL-B *(illustrative)* / P1 | `STP-TSR-003` (HIL latency trace) | `ECU-AD-TSR`, `REQ-AD-PRF-002`; `UC-TSR-001` |
| `REQ-TSR-PRF-002` | `SpeedLimit` DDS publication shall run at 20 ms *(illustrative)* with QoS deadline and liveliness; a deadline miss >50 ms *(illustrative)* shall cause `ECU-AD-ACC` / `ECU-AD-PLN` to fall back to driver/map limit (explicit timeout owner: `TSR-MapCompare`). | ASIL-B *(illustrative)* / P1 | `STP-TSR-004`, `ITP-TSR-007` | `ECU-AD-TSR`, `REQ-AD-PRF-001`; `UC-TSR-002` |
| `REQ-TSR-PRF-003` | Camera capture-to-inference timestamp skew shall be <1 ms *(assumption)* including exposure and rolling-shutter effects; a timestamp discontinuity shall quarantine the frame until 3 consecutive healthy frames *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-TSR-005` | `ECU-AD-TSR`, `REQ-AD-PRF-003`; `UC-TSR-004` |
| `REQ-TSR-PRF-004` | The ASIL-B `ECU-AD-TSR` partition shall reserve worst-case CPU/NPU execution time with static resource groups and <=50 % steady-state compute *(assumption)* so confidence filtering and conservative fallback remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-008` (load and DVFS stress) | `ECU-AD-TSR`, `REQ-AD-PRF-007`; `UC-TSR-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-SAF-001` | `ECU-AD-TSR` implements the allocation of Safety Goal `SG-AD-006` (no hazardous overspeed advisory from a sign-recognition fault): ASIL-B *(illustrative)* requirement; `ECU-AD-ACC` and `ECU-AD-PLN` arbitrate the final speed request and D2/D1 enforce actuator limits. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-001`, `STP-TSR-006` | `ECU-AD-TSR`, `REQ-AD-SAF-003`; `UC-TSR-001`, `UC-TSR-002` |
| `REQ-TSR-SAF-002` | Technical Safety Requirement `TSR-TSR-001`: detection of camera link loss, timestamp jump, model-hash mismatch, confidence collapse, implausible speed jump or E2E/deadline fault shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (withdraw `SpeedLimit` contribution, conservative minimum on conflict, DTC and HMI note). | ASIL-B *(illustrative)* / P1 | `STP-TSR-007`, `ITP-TSR-009` (fault injection) | `ECU-AD-TSR`, `REQ-AD-SAF-005`; `UC-TSR-001`, `UC-TSR-002` |
| `REQ-TSR-SAF-003` | SOTIF measures per ISO 21448:2022 shall address glare, low sun, rain/snow, occlusion, sign tilt, faded signs and adversarial sticker perturbations without an E/E fault by confidence thresholds, physical plausibility, conservative-limit selection and ODD restriction; verification uses scenario-based evaluation under ISO 34505:2025 *(standard)*. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-002` (scenario catalogue) | `ECU-AD-TSR`, `REQ-AD-SAF-006`; `UC-TSR-004` |
| `REQ-TSR-SAF-004` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-TSR` partition and QM vision/HMI partitions via spatial/temporal isolation, memory protection and resource-group budgets; HMI restarts must never suppress the conservative-limit flag or diagnostic snapshot. | ASIL-B *(illustrative)* / P1 | `STP-TSR-008`, `ITP-TSR-010` | `ECU-AD-TSR`; `UC-TSR-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-SEC-001` | Camera feature channels, `SpeedLimit` DDS topics and HMI sign services shall be protected by MACsec on the backbone, E2E/SecOC where applicable, and `ara::com` Identity and Access Management authorisation of subscriptions; tampering with the sign catalogue shall be detectable. | CAL 2 *(assumption)* / P1 | `ITP-TSR-011`, `STP-TSR-009` | `ECU-AD-TSR`, `REQ-AD-SEC-001`; `UC-TSR-001` |
| `REQ-TSR-SEC-002` | Secure boot with signed model weights, signed regional sign catalogue and signed images shall gate activation of `ECU-AD-TSR`; signature or model-hash failure shall select the golden A/B slot, withdraw `SpeedLimit` and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-TSR-012` | `ECU-AD-TSR`, `REQ-AD-SEC-002`; `UC-TSR-005` |
| `REQ-TSR-SEC-003` | Diagnostic and model/catalogue writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-TSR-013` | `ECU-AD-TSR`, `REQ-AD-DIA-003`; `UC-TSR-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-DIA-001` | `ECU-AD-TSR` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)*. | QM–ASIL-B / P1 | `ITP-TSR-014` | `ECU-AD-TSR`, `REQ-AD-DIA-001`; `UC-TSR-005` |
| `REQ-TSR-DIA-002` | Camera link CRC/timeout, timestamp jump, model-hash mismatch, confidence collapse, implausible speed jump, map-conflict unresolved and DDS deadline miss shall set source-specific DTCs in the `U1A70`–`U1A7F` range *(assumption)* and set the `TSR_LOW_CONFIDENCE` bit in the `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-TSR-010`, `ITP-TSR-015` | `ECU-AD-TSR`, `REQ-AD-DIA-002`; `UC-TSR-001`, `UC-TSR-004` |
| `REQ-TSR-DIA-003` | Model/catalogue routines (`0x31` RID for model hash, regional sign list and confidence thresholds) shall verify signed payload, checksum and monotonic version before NvM commit; failed commit retains the previous valid configuration. | ASIL-B *(illustrative)* / P2 | `ITP-TSR-016` | `ECU-AD-TSR`, `REQ-AD-DIA-003`, `REQ-TSR-SEC-003`; `UC-TSR-005` |
| `REQ-TSR-DIA-004` | `ECU-AD-TSR` shall expose DID values for model hash, sign-catalogue revision, last detected sign class/confidence, active `SpeedLimit`, map-conflict flag, degradation bitmask and last pre-event sign snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-TSR-011` | `ECU-AD-TSR`, `REQ-AD-DIA-004`; `UC-TSR-002` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate the home-market speed-limit and no-overtaking sign set with HMI and ACC display only *(assumption)*. | QM / P1 | `ATP-TSR-003` | `ECU-AD-TSR`, `REQ-AD-CFG-001`; `UC-TSR-001` |
| `REQ-TSR-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable the full signed multi-region sign catalogue, map reconciliation and ADS speed-advisory input *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-004` | `ECU-AD-TSR`, `REQ-AD-CFG-002`; `UC-TSR-002`, `UC-TSR-003` |
| `REQ-TSR-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select heavy-vehicle speed-limit and bridge/weight-sign parameters *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent TSR and set `U1A7E`. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-005`, `ITP-TSR-017` | `ECU-AD-TSR`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-TSR-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-IF-001` | Front-camera logical ingress shall follow ISO 23150-13:2026 camera feature/detection semantics and ISO 23150-20:2026 sensor health/calibration semantics where the front-camera module exposes ADI; raw GMSL2 video remains outside ISO 23150 and is mapped via AUTOSAR AP R24-11 `ara::adi::sensoritf` non-platform services *(standard mapping)*. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-018` (schema conformance) | `ECU-AD-TSR`, `REQ-AD-IF-001`; `UC-TSR-001` |
| `REQ-TSR-IF-002` | Consumers shall process camera inputs by package capture timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; `SpeedLimit` shall use SI units (m/s internally, km/h on HMI display), little-endian payloads on automotive Ethernet and explicit network byte order in SOME/IP HMI services. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-019` | `ECU-AD-TSR`, `REQ-AD-IF-002`; `UC-TSR-002` |
| `REQ-TSR-IF-003` | `SpeedLimit` DDS and periodic camera-health streams shall use AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit Data ID) with DDS QoS deadline/liveliness; E2E detects faults only, so `TSR-MapCompare` shall own the timeout and conservative-limit reaction *(standard: AUTOSAR FO E2E)*. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-020` (E2E and deadline fault injection) | `ECU-AD-TSR`, `REQ-AD-IF-003`, `REQ-AD-IF-006`; `UC-TSR-002` |
| `REQ-TSR-IF-004` | `IEEE 802.1AS` gPTP shall provide the single domain timebase, with 802.1Qbv scheduled gates, 802.1CB frame replication/elimination and MACsec on the backbone; `ECU-AD-TSR` shall publish `SpeedLimit` DDS to `ECU-AD-ACC` / `ECU-AD-PLN` and `SignInfo` SOME/IP to `HPC-COCKPIT`. | ASIL-B *(illustrative)* / P1 | `STP-TSR-012`, `ITP-TSR-021` | `ECU-AD-TSR`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-TSR-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-ENV-001` | Front camera and host partition shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity, vibration and chemical loading for front-windscreen mounting; lens icing/soiling status maps to ISO 23150-20 external-disturbance and heating signals *(standard mapping)*. | QM–ASIL-B / P1 | `STP-TSR-013` (environmental qualification) | `ECU-AD-TSR`, `ECU-AD-CAM-F`, `REQ-AD-ENV-001`; `UC-TSR-004`, `UC-TSR-005` |
| `REQ-TSR-ENV-002` | During crank dip or eFuse load-shed, camera lens heater and non-safety HMI overlay refresh shall be shed first while `ECU-AD-TSR` confidence filtering and `SAFETY-ISLAND` supply remain available with hold-up storage *(assumption: 10 s)*. | ASIL-B *(illustrative)* / P1 | `STP-TSR-014` (crank-dip test) | `ECU-AD-TSR`, `REQ-AD-ENV-002`; `UC-TSR-005` |
| `REQ-TSR-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce non-safety HMI and QM inference parallelism; ASIL-B confidence-filter, conservative-limit and diagnostic runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-TSR-015` (thermal chamber + DVFS stress) | `ECU-AD-TSR`, `REQ-AD-ENV-003`; `UC-TSR-004` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-TSR-001` Domain intent | Recognise traffic signs and publish a conservative, confidence-qualified speed limit to ACC/planning and HMI across regions | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-TSR-001` | Vehicle acceptance of sign-assist and speed-limit scenarios | `ECU-AD-TSR` |
| `SYS.1` | `SYS1-TSR-001` Vehicle/system requirements | `SG-AD-006` ASIL-B *(illustrative)* overspeed-advisory goal, ISO 21448:2022 glare/occlusion/sticker scenario envelope, end-to-end FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger analysis | `ATP-TSR-002` | Proving-ground and scenario-catalogue acceptance including adverse weather and tampered signs | `ECU-AD-TSR`, `REQ-TSR-SAF-001` |
| `SYS.2` | `SYS2-TSR-001` System allocation and TSR | Allocate front camera to `ZCU-FL`, `ECU-AD-TSR` to `HPC-ADAS`, arbitration to `ECU-AD-ACC` / `ECU-AD-PLN`; `TSR-TSR-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-TSR-001` | System/HIL test of partitioning, conservative fallback, FFI and safe state | `ECU-AD-TSR`, `REQ-TSR-SAF-002` |
| `HWE` | `HWE-TSR-001` Hardware requirements | Vision SoC with NPU/DSP, HSM, 1000BASE-T1, gPTP, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-TSR-002` | HW fault injection, camera link fault, EMC/power/temperature qualification | `ECU-AD-TSR`, `ECU-AD-CAM-F` |
| `SWE.1` | `SWE1-TSR-001` Software requirements / SSR | ISO 23150-13/-20 semantics, timestamp-based processing, signed model hash, M-of-N debounce, conservative limit, E2E/deadline reaction, DTC/UDS | SWE.1 | SSR, software requirements | `ITP-TSR-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-TSR`, `REQ-TSR-FUN-003`, `REQ-TSR-IF-003` |
| `SWE.2` | `SWE2-TSR-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-B partition | SWE.2 | Software architectural design | `ITP-TSR-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-TSR` |
| `SWE.3` | `SWE3-TSR-001` Module / detailed design | Bounded ROI detector, sign classifier with confidence calibration, temporal track manager, conservative-limit selector and map-reconciliation state machine | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-TSR-001` | Module unit test with glare, tampered sign, sign-jump and map-conflict vectors | `ECU-AD-TSR` |
| `SWE.4` | `SWE4-TSR-001` Code-level design | Static candidate/track pools, integer speed arithmetic, dual-inverted conservative-limit gate, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-TSR-002` | Static analysis, branch coverage *(assumption: 100 % for conservative-limit guards)*, WCET and memory measurement | `ECU-AD-TSR` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-TSR-001`..`ATP-TSR-005` | `DOM-TSR-001`, `SYS1-TSR-001` | `REQ-TSR-FUN-*`, `REQ-TSR-SAF-003`, `REQ-TSR-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-TSR-001..005` scenarios pass; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-TSR-001`..`STP-TSR-015` | `SYS2-TSR-001`, `HWE-TSR-001` | `SYS2-TSR-001`, `HWE-TSR-001` | `**Status**: Approved` on `HWE` | HIL camera/model fault injection passes; FFI, timebase and power/thermal budgets verified |
| Integration | `ITP-TSR-001`..`ITP-TSR-021` | `SWE1-TSR-001`, `SWE2-TSR-001` | `SWE1-TSR-001`, `SWE2-TSR-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-13/-20 (if enabled), `ara::adi::sensoritf`, DDS QoS/E2E, UDS/DoIP verified |
| Unit | `UTP-TSR-001`..`UTP-TSR-004` | `SWE3-TSR-001`, `SWE4-TSR-001` | `SWE3-TSR-001`, `SWE4-TSR-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on conservative-limit guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-TSR-001` through `UTP-TSR-002`):

```mermaid
flowchart LR
  D["DOM-TSR-001"] --> S1["SYS1-TSR-001"]
  S1 --> S2["SYS2-TSR-001"]
  S2 --> H["HWE-TSR-001"]
  H --> W1["SWE1-TSR-001"]
  W1 --> W2["SWE2-TSR-001"]
  W2 --> W3["SWE3-TSR-001"]
  W3 --> W4["SWE4-TSR-001"]
  A["ATP-TSR-001"] -.->|"Verifies"| S1
  ST["STP-TSR-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-TSR-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-TSR-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `TSR-SignDet` | Front-camera sign ROI detection and geometric plausibility gating | ASIL-B | `HPC-ADAS` vision partition | 33.3 ms / 30 fps *(illustrative)* | `FramePool`, capture stamp, intrinsics | `SignCandidateList`, `DetHealth` |
| `TSR-Classify` | Bounded sign classification, confidence calibration, catalogue filtering | ASIL-B | `HPC-ADAS` NPU/DSP partition | 33.3 ms + on candidate *(illustrative)* | `SignCandidateList`, signed model hash, region catalogue | `ClassifiedSign`, `ClassConfidence`, `U1A72` |
| `TSR-ConfFilter` | M-of-N debounce, track persistence, speed-jump veto, conservative minimum limit | ASIL-D *(illustrative safety wrapper)* | `HPC-ADAS` ASIL-B/D partition | 20 ms *(illustrative)* | `ClassifiedSign`, `MapAttributes`, health | `ValidatedLimit`, `TSR_LOW_CONFIDENCE`, DTC |
| `TSR-MapCompare` | Map/sign reconciliation, `SpeedLimit` DDS and HMI publication, timeout owner | ASIL-B | `HPC-ADAS` ASIL-B partition | 20 ms periodic + event *(illustrative)* | `ValidatedLimit`, `MapAttributes` | `SpeedLimit` DDS, `SignInfo` SOME/IP, `TSRHealth` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-TSR-FUN-001..004`, `REQ-TSR-SAF-002`, `REQ-TSR-SAF-003`):

```mermaid
flowchart TD
  A["Front camera frame and capture stamp"] --> B{"Camera health and model hash valid?"}
  B -->|"no"| Z["Withdraw TSR limit and set U1A70 or U1A72"]
  B -->|"yes"| C["TSR-SignDet ROI and geometry gate"]
  C --> D["TSR-Classify with confidence and catalogue filter"]
  D --> E{"Confidence and physical plausibility OK?"}
  E -->|"no"| Y["Reject candidate and mark low confidence"]
  E -->|"yes"| F{"M of N temporal debounce passed?"}
  F -->|"no"| Y
  F -->|"yes"| G{"Sign and map speed attributes agree?"}
  G -->|"no"| H["Select conservative minimum limit"]
  G -->|"yes"| I["Publish reconciled SpeedLimit"]
  H --> J["Publish conservative SpeedLimit and conflict flag"]
  Y --> J
  Z --> J
```

Diagram D6 — Recognition and glare/map-conflict sequence (traces `REQ-TSR-PRF-001`, `REQ-TSR-IF-003`, `STP-TSR-007`):

```mermaid
sequenceDiagram
  participant CAM as "ECU-AD-CAM-F"
  participant ZCU as "ZCU-FL"
  participant DET as "TSR-SignDet"
  participant CLS as "TSR-Classify"
  participant CF as "TSR-ConfFilter"
  participant MC as "TSR-MapCompare"
  participant ACC as "ECU-AD-ACC"
  participant DC as "ECU-AD-DC"
  CAM->>ZCU: "Frame with capture stamp"
  ZCU->>DET: "FramePool and gPTP time"
  DET->>CLS: "SignCandidateList"
  CLS->>CF: "ClassifiedSign and confidence"
  CF->>MC: "ValidatedLimit"
  MC->>ACC: "SpeedLimit DDS with QoS deadline and E2E"
  Note over CAM,DC: "Fault injection: sun glare and stale map speed attribute"
  CAM-->>DET: "Low-confidence sign ROI"
  CLS->>CF: "Confidence below threshold"
  MC->>ACC: "Conservative minimum limit and TSR_LOW_CONFIDENCE"
  MC->>DC: "Map conflict flag and U1A75"
```

Diagram D7 — `ECU-AD-TSR` operating state machine (traces `REQ-TSR-SAF-002`, `REQ-TSR-DIA-001`, `UC-TSR-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "MODEL_CHECK signed model and catalogue hash" as MODEL
  state "SYNC_LOCK gPTP lock and camera bring-up" as SYNC
  state "ACTIVE_CONFIDENT validated sign limit" as CONF
  state "ACTIVE_CONSERVATIVE low confidence or map conflict" as CONS
  state "FAIL_WITHDRAWN no TSR SpeedLimit contribution" as WITHDRAW
  state "SERVICE UDS diagnostics and model update" as SERVICE
  [*] --> BOOT
  BOOT --> WITHDRAW : "signature or self-test failed"
  BOOT --> MODEL : "secure boot pass"
  MODEL --> WITHDRAW : "model hash or manifest invalid"
  MODEL --> SYNC : "signed model accepted"
  SYNC --> WITHDRAW : "100 ms holdover expired assumption"
  SYNC --> CONF : "gPTP lock and camera healthy"
  CONF --> CONS : "low confidence or map conflict"
  CONS --> CONF : "3 healthy frames and conflict resolved assumption"
  CONS --> WITHDRAW : "camera link timeout or E2E debounce trip"
  CONF --> WITHDRAW : "model hash mismatch or timestamp jump"
  WITHDRAW --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or model committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `TSR-SignDet` — Sign ROI Detection and Geometry Gate

**Role:** locate sign candidate bounding boxes in front-camera frames/features and filter by calibrated geometric plausibility. Traces `REQ-TSR-FUN-001`, `REQ-TSR-PRF-003`, `REQ-TSR-IF-001`, `UTP-TSR-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `FramePool` | in | `ECU-AD-CAM-F` via `ZCU-FL` | 30 fps *(illustrative)* | ISO 23150-13 feature/detection or raw frame reference, capture stamp |
| `Intrinsics` | in | `ECU-AD-CAM-F` calibration DID | boot + on update | Signed lens model, CRC |
| `SignCandidateList` | out | `TSR-Classify` | 30 fps | Bounding box, ROI index, geometry score |
| `DetHealth` | out | `TSR-ConfFilter` | 20 ms *(illustrative)* | Frame timeout, timestamp jump, `U1A70` |

Diagram D8 — `TSR-SignDet` block architecture:

```mermaid
flowchart LR
  IN["FramePool and capture stamp"] --> E2E["Timestamp and E2E check"]
  E2E --> ROI["Bounded sign ROI detector"]
  INTR["Signed Intrinsics"] --> GEO["Physical size and position gate"]
  ROI --> GEO
  GEO --> OUT["SignCandidateList publisher"]
  E2E --> HLTH["DetHealth and U1A70"]
  GEO --> HLTH
```

Diagram D9 — `TSR-SignDet` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["Camera frame received"] --> B{"Capture timestamp and E2E OK?"}
  B -->|"no"| Z["Quarantine frame and report U1A70"]
  B -->|"yes"| C["Detect bounded sign ROI candidates"]
  C --> D{"Candidate count within static cap?"}
  D -->|"no"| Y["Truncate to cap and set overflow flag"]
  D -->|"yes"| E{"Geometry size and position plausible?"}
  E -->|"no"| F["Drop implausible ROI"]
  E -->|"yes"| G["Publish SignCandidateList"]
  Y --> G
  Z --> W["Withdraw TSR contribution after debounce"]
  F --> G
```

Diagram D10 — `TSR-SignDet` sequence (normal + frame timeout):

```mermaid
sequenceDiagram
  participant CAM as "ECU-AD-CAM-F"
  participant DET as "TSR-SignDet"
  participant CLS as "TSR-Classify"
  participant CF as "TSR-ConfFilter"
  CAM->>DET: "FramePool and capture stamp"
  DET->>CLS: "SignCandidateList with geometry score"
  Note over CAM,CF: "Fault injection: 100 ms frame timeout"
  CAM-->>DET: "No frame within timeout assumption"
  DET->>CF: "DetHealth CAM_TIMEOUT"
  DET--xCLS: "No SignCandidateList released"
  CF->>CF: "Withdraw TSR SpeedLimit contribution"
```

### 6.2 SWC `TSR-Classify` — Sign Classification and Catalogue Plausibility

**Role:** classify sign type and numeric speed value with calibrated confidence, filtered by signed regional sign catalogue. Traces `REQ-TSR-FUN-002`, `REQ-TSR-SAF-003`, `REQ-TSR-SEC-002`, `UTP-TSR-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `SignCandidateList` | in | `TSR-SignDet` | 30 fps | Bounded ROI array |
| `SignedModel` | in | NvM / `ECU-SY-OTA` | boot + on update | Hash-verified model weights, region catalogue |
| `ClassifiedSign` | out | `TSR-ConfFilter` | 30 fps | Class ID, speed in m/s, confidence `[0..1]` |
| `ClassHealth` | out | `TSR-ConfFilter`, `ECU-SY-DEM` | 30 fps | Model-hash status, `U1A72` |

Diagram D11 — `TSR-Classify` block architecture:

```mermaid
flowchart LR
  IN["SignCandidateList"] --> HASH["Model and catalogue hash gate"]
  MODEL["SignedModel and region catalogue"] --> HASH
  HASH --> NPU["Bounded NPU sign classifier"]
  NPU --> CONF["Confidence calibration and catalogue check"]
  CONF --> OUT["ClassifiedSign publisher"]
  CONF --> HLTH["ClassHealth and U1A72"]
```

Diagram D12 — `TSR-Classify` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["SignCandidateList received"] --> B{"Model and catalogue hash valid?"}
  B -->|"no"| Z["Fail-silent classification and report U1A72"]
  B -->|"yes"| C["Bounded NPU inference"]
  C --> D{"Confidence above region threshold assumption?"}
  D -->|"no"| Y["Reject as low confidence"]
  D -->|"yes"| E{"Speed value and class in regional catalogue?"}
  E -->|"no"| Y
  E -->|"yes"| F["Publish ClassifiedSign with confidence"]
  Y --> G["TSR-ConfFilter keeps conservative fallback"]
  Z --> G
```

Diagram D13 — `TSR-Classify` sequence (normal + tampered model):

```mermaid
sequenceDiagram
  participant DET as "TSR-SignDet"
  participant CLS as "TSR-Classify"
  participant HSM as "HSM model hash"
  participant CF as "TSR-ConfFilter"
  participant DEM as "ECU-SY-DEM"
  DET->>CLS: "SignCandidateList"
  CLS->>HSM: "Verify model weights hash"
  HSM-->>CLS: "Hash OK"
  CLS->>CF: "ClassifiedSign with confidence"
  Note over DET,DEM: "Fault injection: tampered model hash"
  DET-->>CLS: "SignCandidateList"
  CLS->>HSM: "Verify model weights hash"
  HSM-->>CLS: "Hash MISMATCH"
  CLS->>DEM: "Report U1A72 and security event"
  CLS--xCF: "No ClassifiedSign released"
```

### 6.3 SWC `TSR-ConfFilter` — Temporal Debounce and Conservative-Limit Selector

**Role:** enforce M-of-N debounce, veto implausible speed jumps and always select the conservative limit on conflict or low confidence. Traces `REQ-TSR-FUN-003`, `REQ-TSR-SAF-002`, `REQ-TSR-DIA-002`, `UTP-TSR-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ClassifiedSign` | in | `TSR-Classify` | 30 fps | Class ID, speed, confidence |
| `MapAttributes` | in | `ECU-AD-MAP` | event + 100 ms *(illustrative)* | Map speed limit, tile freshness |
| `ValidatedLimit` | out | `TSR-MapCompare` | 20 ms *(illustrative)* | Conservative speed m/s, validity, conflict flag |
| `TSRHealth` | out | `ECU-AD-DC`, `ECU-SY-DEM` | 20 ms | `TSR_LOW_CONFIDENCE`, `U1A73`/`U1A75` |

Diagram D14 — `TSR-ConfFilter` block architecture:

```mermaid
flowchart LR
  IN["ClassifiedSign"] --> DEB["M of N temporal debounce"]
  DEB --> JMP["Implausible speed jump veto"]
  TRK["Static sign track pool"] --> JMP
  JMP --> MIN["Conservative minimum selector"]
  MAP["MapAttributes freshness"] --> MIN
  MIN --> GATE["Dual-inverted validated limit gate"]
  GATE --> OUT["ValidatedLimit publisher"]
  GATE --> HLTH["TSRHealth and DTC"]
```

Diagram D15 — `TSR-ConfFilter` decision flowchart (explicit fail-safe branch):

```mermaid
flowchart TD
  A["ClassifiedSign received"] --> B{"M of N debounce passed?"}
  B -->|"no"| Y["Hold last valid limit for bounded coast and set low confidence"]
  B -->|"yes"| C{"Speed jump within physical bound assumption?"}
  C -->|"no"| Y
  C -->|"yes"| D{"Multiple conflicting limits present?"}
  D -->|"yes"| E["Select minimum speed limit and set conflict flag"]
  D -->|"no"| F["Use validated sign limit"]
  E --> G["Publish ValidatedLimit"]
  F --> G
  Y --> H["Withdraw or degrade after coast timeout"]
```

Diagram D16 — `TSR-ConfFilter` sequence (speed-jump veto + map conflict):

```mermaid
sequenceDiagram
  participant CLS as "TSR-Classify"
  participant CF as "TSR-ConfFilter"
  participant MAP as "ECU-AD-MAP"
  participant MC as "TSR-MapCompare"
  participant DEM as "ECU-SY-DEM"
  CLS->>CF: "ClassifiedSign 120 km/h"
  CF->>CF: "M of N debounce and speed jump check"
  CF->>MC: "ValidatedLimit 120 km/h"
  Note over CLS,DEM: "Fault injection: implausible jump to 30 km/h and stale map tile"
  CLS-->>CF: "ClassifiedSign 30 km/h after 1 frame"
  CF->>DEM: "Report U1A73 speed jump veto"
  MAP-->>CF: "Stale map speed 80 km/h"
  CF->>MC: "Conservative ValidatedLimit 30 km/h with conflict flag"
```

### 6.4 SWC `TSR-MapCompare` — Reconciliation, DDS Publication and Timeout Owner

**Role:** apply regional sign-vs-map priority policy, publish `SpeedLimit` DDS with QoS/E2E, publish HMI sign service, and own the explicit deadline/liveliness reaction. Traces `REQ-TSR-FUN-004`, `REQ-TSR-PRF-002`, `REQ-TSR-IF-003`, `UTP-TSR-004`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ValidatedLimit` | in | `TSR-ConfFilter` | 20 ms | m/s, validity, conflict flag |
| `MapAttributes` | in | `ECU-AD-MAP` | event + 100 ms *(illustrative)* | Map limit m/s, tile freshness |
| `SpeedLimit` | out | `ECU-AD-ACC`, `ECU-AD-PLN` | 20 ms DDS | E2E Profile 5, QoS deadline/liveliness |
| `SignInfo` | out | `HPC-COCKPIT` | event + 100 ms | SOME/IP, sign class, confidence |

Diagram D17 — `TSR-MapCompare` block architecture:

```mermaid
flowchart LR
  IN["ValidatedLimit and MapAttributes"] --> POL["Regional sign versus map priority policy"]
  POL --> MIN["Conservative reconciliation"]
  MIN --> E2E["DDS QoS deadline and E2E Profile 5 protect"]
  E2E --> GATE["Dual-inverted publication gate"]
  GATE --> PUB["SpeedLimit DDS publisher"]
  GATE --> HPUB["SignInfo SOME/IP publisher"]
  GATE --> TO["Timeout owner reaction and U1A76"]
```

Diagram D18 — `TSR-MapCompare` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["ValidatedLimit and MapAttributes"] --> B{"Regional priority policy available?"}
  B -->|"no"| Z["Withdraw SpeedLimit and set U1A76"]
  B -->|"yes"| C{"Sign and map agree?"}
  C -->|"yes"| D["Publish agreed SpeedLimit"]
  C -->|"no"| E{"Map tile fresh and sign confidence high?"}
  E -->|"yes"| F["Apply regional priority and publish with conflict flag"]
  E -->|"no"| G["Publish conservative minimum limit"]
  D --> H{"DDS deadline and E2E OK?"}
  F --> H
  G --> H
  H -->|"no"| Z
  H -->|"yes"| I["Publish SignInfo and TSRHealth"]
```

Diagram D19 — `TSR-MapCompare` sequence (map conflict + DDS deadline miss):

```mermaid
sequenceDiagram
  participant CF as "TSR-ConfFilter"
  participant MAP as "ECU-AD-MAP"
  participant MC as "TSR-MapCompare"
  participant ACC as "ECU-AD-ACC"
  participant HMI as "HPC-COCKPIT"
  participant DEM as "ECU-SY-DEM"
  CF->>MC: "ValidatedLimit"
  MAP->>MC: "MapAttributes with tile freshness"
  MC->>ACC: "SpeedLimit DDS with E2E and QoS deadline"
  MC->>HMI: "SignInfo SOME/IP"
  Note over CF,DEM: "Fault injection: stale map tile and DDS deadline miss"
  MAP-->>MC: "Stale map speed attribute"
  MC->>ACC: "Conservative minimum SpeedLimit and conflict flag"
  MC--xACC: "No publication after 50 ms deadline miss assumption"
  MC->>DEM: "Report U1A76 and TSR_LOW_CONFIDENCE"
  MC->>HMI: "Withdraw sign display with HMI note"
```

### 6.5 Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A70`–`U1A7F` *(assumption)* with status mask and sign snapshot | `REQ-TSR-DIA-001`, `REQ-TSR-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Model hash, catalogue revision, last sign class/confidence, active `SpeedLimit`, map-conflict flag, degradation bitmask, pre-event sign snapshot *(assumption)*; writes require `0x27` / `0x29` | `REQ-TSR-DIA-004`, `REQ-TSR-SEC-003` |
| Routine control | UDS `0x31` | Signed model weights, regional sign catalogue and confidence thresholds; monotonic version before NvM commit | `REQ-TSR-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400; golden slot retained; rollback on hash mismatch | `REQ-TSR-SEC-002`, `UC-TSR-005` |
| Security access / authentication | UDS `0x27` SecurityAccess, `0x29` Authentication | ISO 14229-1:2026 distinguishes `0x27` seed/key from `0x29` certificate-based authentication; model/catalogue writes require authenticated elevation | `REQ-TSR-SEC-003`, `REQ-TSR-DIA-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-TSR-DIA-001` |

Diagram D20 — Signed model update and A/B rollback sequence (traces `UC-TSR-005`, `REQ-TSR-SEC-002`, `REQ-TSR-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant CF as "TSR-ConfFilter"
  participant HSM as "HSM and secure boot"
  participant NVM as "Model and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>CF: "0x29 Authentication"
  TST->>CF: "0x31 signed model and catalogue payload"
  CF->>HSM: "Verify signature CRC and monotonic version"
  alt "signature valid"
    HSM-->>CF: "Verification OK"
    CF->>NVM: "Atomic model commit"
    CF-->>TST: "0x31 positive response"
  else "signature invalid"
    HSM-->>CF: "Verification failed"
    CF->>NVM: "Retain previous valid model"
    CF->>DEM: "Report U1A72 and security event"
    CF-->>TST: "0x31 negative response"
  end
  OTA->>CF: "0x34 to 0x37 signed A/B image"
  CF->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>CF: "Activate new slot"
  else "hash invalid"
    HSM-->>CF: "Roll back to golden slot and withdraw SpeedLimit"
    CF->>DEM: "Report U1A72"
  end
```

---

## 7. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware measurement; the sum is bounded by the D3 100–150 ms FTTI budget *(illustrative)*, with `ECU-AD-ACC` / `ECU-AD-PLN` arbitrating any resulting speed adaptation.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Camera capture, GMSL2 and capture stamp | `ECU-AD-CAM-F`, `ZCU-FL` | 0–20 ms *(assumption)* | Quarantine on >100 ms frame timeout *(illustrative)* |
| Sign ROI detection and geometry gate | `TSR-SignDet` | 2–5 ms *(assumption)* | Static candidate cap, `U1A70` |
| Bounded NPU classification and catalogue filter | `TSR-Classify` | 5–12 ms *(assumption)* | Low-confidence rejection, `U1A72` |
| M-of-N debounce, jump veto, conservative selection | `TSR-ConfFilter` | 1–3 ms *(assumption)* | Withdraw or conservative minimum, `U1A73` |
| Map reconciliation, E2E and DDS publication | `TSR-MapCompare` | 1–3 ms *(assumption)* | DDS deadline/liveliness reaction, `U1A76` |
| **Total capture to SpeedLimit publication** | `ECU-AD-TSR` | **<=45 ms *(illustrative)* of 80 ms display/assist target** | Preserves margin for ACC/PLN arbitration and HMI note |

---

## Reality Cross-Check

- **ISO 23150 and SOTIF baseline:** ISO 23150-13:2026 covers camera feature/detection/advanced-detection logical outputs and ISO 23150-20:2026 covers sensor health, calibration and external disturbance; raw GMSL2 video is outside ISO 23150. ISO 21448:2022 (SOTIF) is the published standard for hazards without E/E faults (glare, occlusion, weather, unusual or tampered signage), complemented by ISO 34505:2025 for scenario-based evaluation (`https://www.iso.org/standard/87965.html`, `https://www.iso.org/standard/87976.html`, `https://www.iso.org/standard/77490.html`, `https://www.iso.org/standard/78954.html`, accessed 2026-12-26).
- **AUTOSAR AP R24-11 and E2E limits:** `ara::adi::sensoritf` carries ISO 23150 as non-platform `ara::com` services with `SWS_ADI_00005` timestamp-based processing and design-time capability vectors; sensor control/calibration is out of ADI scope and routed through UDS `0x31`. AUTOSAR E2E protects periodic/semi-periodic data, provides detection only and does not trigger reactions, so `TSR-MapCompare` explicitly owns DDS deadline/liveliness and timeout fallback (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf`, `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf`, accessed 2026-12-26).
- **ADAS HPC SEooC / FFI caveats:** AUTOSAR Adaptive Platform is at best an SEooC and ISO 26262-9:2018 Clause 5 / Figure 2 governs decomposition, coexistence and dependent failures; shared NPU/GPU/DDR with QM cockpit and other `HPC-ADAS` partitions requires measured FFI evidence. ASIL-B *(illustrative)* on `ECU-AD-TSR` and ASIL-D *(illustrative)* on the `TSR-ConfFilter` safety wrapper are integration-dependent assumptions pending OEM HARA (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`, `https://www.iso.org/standard/68391.html`, accessed 2026-12-26).
- **UN R152 2026 AEBS/ADS boundary:** UN R152 Supplement 6 to the 02 series (ECE/TRANS/WP.29/2026/84, adopted June 2026, entry into force pending) requires AEBS deactivation while an ADS feature is active and automatic reactivation upon ADS deactivation (`https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`, accessed 2026-12-26). `ECU-AD-TSR` supplies speed-limit semantics to ACC/planning/HMI only; it is outside the AEBS/ADS interlock and has no vote in emergency braking.
- **Production reality gap:** `ECU-AD-TSR` is an `HPC-ADAS` virtual ECU partition consuming a shared front camera (`ECU-AD-CAM-F`) rather than a standalone metal TSR box; multi-region sign catalogues and variable-message-sign interpretation are market-specific and require homologation calibration. Every ASIL, latency, confidence threshold, power and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-TSR` is a perception information function whose loss triggers conservative speed fallback, not MRM by itself. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) remains a **forward-looking L3/L4** system-level property pending OEM homologation and G2 evidence.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 23150-13:2026 (camera logical interface) and ISO 23150-20:2026 (sensor performance, health, calibration and common sensor input): https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
2. ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation for functional safety and SOTIF): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26.
3. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26; AUTOSAR AP R24-11 Platform Design (SEooC): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — E2E Protocol Specification and Requirements on E2E: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26; AUTOSAR FO R24-11 TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
6. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html — accessed 2026-12-26; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html — accessed 2026-12-26; ISO 16750 environmental conditions: https://www.iso.org/standard/68392.html — accessed 2026-12-26.
7. UNECE UN R152 Supplement 6 to 02 series (AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R10 EMC: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-10-uniform-provisions-concerning-electromagnetic-compatibility — accessed 2026-12-26.
8. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

