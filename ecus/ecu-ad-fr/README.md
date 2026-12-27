# ECU-AD-FR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-fr.md).

# ECU-AD-FR — Front / Corner Radar ECU (Multi-Instance): Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-FR` (Front / Corner Radar ECU (multi-instance), `WEB-B`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, CAL, FTTI, latency, cycle, timeout, power, memory and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-FR` is the **multi-instance 76–77 GHz FMCW radar front-end** (one front long-range instance plus corner instances as equipped), hosted at `ZCU-FL` / `ZCU-FR` and supplying `ECU-AD-RC` / `ECU-AD-SF` (front perception/fusion) and `ECU-AD-BSM` (corner occupancy). It performs chirp scheduling, range/Doppler/angle FFT, CFAR detection, clustering and object/track generation within its own supplier-oriented partition, then exports ISO 23150-11 radar detection-level / feature-level and ISO 23150-2 object-level logical data with ISO 23150-20 sensor health, performance and calibration signals. A high-bandwidth raw Doppler / radar-cube export over 100BASE-T1 or 1000BASE-T1 is an optional variant *(assumption)*. It has **no brake or steering authority**: radar objects are consumed by `ECU-AD-RC` / `ECU-AD-SF` and independently checked by `ECU-AD-CA` on `SAFETY-ISLAND` before any UN R152 AEBS request reaches D2.

Working principle in one cycle: (1) `FR-MMICCtrl` configures the FMCW chirp sequence, transmit/receive channels and radome heater via the zone eFuse, monitoring MMIC temperature, PLL lock and antenna mismatch; (2) `FR-DopplerDSP` runs range FFT, Doppler FFT, angle estimation, CFAR peak detection and clustering with static memory caps; (3) `FR-ObjGen` associates detections into tracks, estimates range/range-rate/azimuth/RCS *(illustrative)* and covariance, stamps each object with the hardware capture time referenced to `IEEE 802.1AS` gPTP, and formats ISO 23150-11 / -2 / -20 logical signals; (4) `FR-E2ETx` protects the object stream with AUTOSAR E2E Profile 5 and SecOC (CAN FD for corner objects, 100BASE-T1 + SOME/IP or DDS for front objects), exposes UDS over DoIP, and reports degradation (radome icing, RF interference, E2E faults) to `ECU-AD-DC` via `ECU-AD-RC`.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-FR` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | Radar is a sensor SEooC producer; a radar-only fault must never reach D2 unchecked |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL` (front) and `ZCU-FR` (corner)** (`WEB-B`, G2) | Minimises RF feed loss and harness length; ZCU supplies eFuse power, heater control and capture stamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Consumer on `HPC-ADAS`** — `ECU-AD-RC` / `ECU-AD-SF` | Cross-modal radar-camera association needs the shared timebase and calibrated extrinsics on HPC |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable directly**; radar health feeds `ECU-AD-DC` ODD/health vector | Radar loss degrades ODD/capability, not an independent MRM trigger by itself |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Primary placement rule** — radar MMIC/DSP SEooC behind ISO 23150 / secured gateway | Preserves supplier assumptions of use; consumers integrate only through standardised logical interfaces |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` (front instance) and `ZCU-FR` (corner instances); consumers on `HPC-ADAS` | Baseline catalogue |
| **SoC class** | Radar MMIC (76–77 GHz FMCW) + radar signal-processing MCU / DSP, HSM, radome heater driver *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE on `ZCU-FL/FR` (CAN FD and 100BASE-T1, SOME/IP or DDS publisher, E2E Profile 5, SecOC, Dem/Dcm/NvM, UDS over DoIP via zone gateway); Adaptive `ara::adi::sensoritf` consumer on `HPC-ADAS`; IEEE 802.1AS gPTP | Baseline + standard mapping |
| **Power / thermal** | Front long-range radar head 3–6 W and corner radar 1.5–3 W each *(illustrative)*; radome heater added peak load shed by `ECU-EN-EFUSE` during crank dip; thermal derate reduces non-safety raw-Doppler export before object generation | *(illustrative)* |
| **Memory / compute** | Static ADC/FFT buffers and bounded track pool *(assumption: <=128 detections, <=32 tracks per frame)*; no heap; FFT/DSP WCET measured at worst-case temperature *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for front/corner radar object integrity; ASIL-D *(illustrative)* AEBS safety goal is satisfied only via `ECU-AD-RC` fusion and `ECU-AD-CA` independent evaluation; CAL 2 *(assumption)* for diagnostic/calibration protection | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: front long-range + two corner radars for UN R152 AEBS and UN R151 Amd.1 BSIS *(assumption)* · `VAR-PSUV-001`: front + four corner radars with optional raw Doppler export to `ECU-AD-SF` *(assumption)* · `VAR-CVAN-001`: wider front corridor and heavy-vehicle detection profile *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-FR-001`, `HWE-FR-001`, `REQ-FR-IF-001`, `REQ-FR-SAF-001`):

```mermaid
flowchart LR
  RF["76 to 77 GHz antenna and radome heater"] --> MMIC["FR-MMICCtrl chirp scheduler"]
  EFUSE["ECU-EN-EFUSE heater power"] --> RF
  MMIC --> DSP["FR-DopplerDSP FFT CFAR cluster"]
  DSP --> OBJ["FR-ObjGen tracks and ISO 23150 logical signals"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> OBJ
  OBJ --> TX["FR-E2ETx E2E Profile 5 and SecOC"]
  TX -->|"CAN FD corner objects"| BSM["ECU-AD-BSM"]
  TX -->|"100BASE-T1 front objects"| RC["ECU-AD-RC and ECU-AD-SF"]
  RC -->|"Independent plausibility"| CA["ECU-AD-CA SAFETY-ISLAND"]
  TX -->|"RadarHealth and degradation"| DC["ECU-AD-DC"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| TX
```

Diagram D2 — Radar processing and fail-silent decision (traces `G1`–`G5`, `REQ-FR-SAF-002`, `REQ-FR-FUN-003`):

```mermaid
flowchart TD
  A["Chirp frame and hardware capture stamp"] --> B{"G2 MMIC PLL temperature and heater OK?"}
  B -->|"no"| Z["Fail-silent object output and set U1A1C DTC"]
  B -->|"yes"| C{"ADC sample buffer within static cap?"}
  C -->|"no"| Z
  C -->|"yes"| D["Range Doppler angle FFT and CFAR"]
  D --> E{"Detections and cluster count within caps?"}
  E -->|"no"| Y["Truncate to bounded caps and set overflow flag"]
  E -->|"yes"| F["Track update and ISO 23150 formatting"]
  Y --> F
  F --> G{"G5 E2E Profile 5 and SecOC and timestamp OK?"}
  G -->|"no"| Z
  G -->|"yes"| H["Publish radar object list and SensorHealthInformation"]
```

---

## 2. Use Cases (`UC-FR-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-001`, `UC-AD-004`, `UC-AD-002`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-FR-001` | Long-range front radar detection for UN R152 AEBS | `UC-AD-001` | Front radar calibrated, 76–77 GHz RF healthy, gPTP locked | Time-stamped front object list with range/range-rate/RCS/covariance to `ECU-AD-RC` | MMIC fault, radome icing or E2E error -> fail-silent radar source, `DEGRADED_PERCEPTION` upstream |
| `UC-FR-002` | Corner radar zone objects for UN R151 Amd.1 BSIS bicycle envelope | `UC-AD-004` | Corner radars calibrated, CAN FD healthy | Corner object list covering 5–20 km/h, lateral 0.9–4.25 m, <=30 m rear / <=7 m ahead of front-right corner *(sourced envelope)* | Corner radar loss -> suppress BSM warning and report `U1A1C` / `U1A93` |
| `UC-FR-003` | Lead-vehicle range/range-rate tracking for ACC | `UC-AD-002` | Front radar tracking enabled, ego speed valid | Stable lead track with low range-rate jitter *(illustrative)* | Track coast then drop; ACC cancels via `ECU-AD-DC` on timeout |
| `UC-FR-004` | Radome icing, RF interference and mutual-interference mitigation | `UC-AD-001`, `UC-AD-004` | Heater available, chirp randomisation enabled *(assumption)* | Interference flagged in ISO 23150-20 external-disturbance signal; heater cleared | Persistent interference or heater fault -> radar source quarantine, degradation bit set |
| `UC-FR-005` | Cold start, calibration, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | MMIC self-test pass, alignment calibration hash accepted, UDS/DoIP reachable | Boot/calibration hash mismatch -> golden slot rollback, fail-silent radar output |

Diagram D3 — Use-case to SWC allocation (traces all `UC-FR-*` and `REQ-FR-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-FR-001 UN R152 AEBS front objects"] --> S3["FR-ObjGen"]
  U2["UC-FR-002 UN R151 BSIS corner objects"] --> S3
  U3["UC-FR-003 ACC lead track"] --> S3
  U4["UC-FR-004 icing and RF interference"] --> S1["FR-MMICCtrl"]
  U5["UC-FR-005 calibration and OTA"] --> S4["FR-E2ETx"]
  S1 --> S2["FR-DopplerDSP"]
  S2 --> S3
  S3 --> S4
  S4 --> O1["ECU-AD-RC SF BSM and DC"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-FR-<TYPE>-NNN` and trace back to canonical `ECU-AD-FR` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-FUN-001` | `ECU-AD-FR` shall generate and schedule 76–77 GHz FMCW chirps, control TX/RX channels and radome heater, and monitor MMIC PLL lock, temperature and antenna mismatch *(sourced RF band: public regulatory filing cited in [References](#references))* . | ASIL-B *(illustrative)* / P1 | `UTP-FR-001`, `ITP-FR-003` | `ECU-AD-FR`, `REQ-AD-FUN-002`; `UC-FR-001`, `UC-FR-004` |
| `REQ-FR-FUN-002` | `ECU-AD-FR` shall execute range FFT, Doppler FFT, angle estimation, CFAR detection and clustering with bounded buffers to produce detection-level radar data and ISO 23150-11 feature/advanced-detection signals. | ASIL-B *(illustrative)* / P1 | `UTP-FR-002`, `ITP-FR-004` | `ECU-AD-FR`, `REQ-AD-IF-001`; `UC-FR-001`, `UC-FR-002` |
| `REQ-FR-FUN-003` | `ECU-AD-FR` shall associate detections into tracks, estimate position, radial velocity, azimuth, RCS *(illustrative)* and covariance, attach the hardware capture timestamp referenced to gPTP, and publish ISO 23150-2 potentially-moving-object and ISO 23150-20 sensor health/performance/calibration signals. | ASIL-B *(illustrative)* / P1 | `UTP-FR-003`, `ITP-FR-005` | `ECU-AD-FR`, `REQ-AD-FUN-002`; `UC-FR-001`, `UC-FR-003` |
| `REQ-FR-FUN-004` | `ECU-AD-FR` shall protect outgoing object/detection streams with AUTOSAR E2E Profile 5 and SecOC, support CAN FD (corner) and 100BASE-T1 (front) transport, and provide UDS diagnostics and signed calibration routines. | ASIL-B / CAL 2 *(illustrative)* / P1 | `ITP-FR-006` | `ECU-AD-FR`, `REQ-AD-IF-003`, `REQ-AD-DIA-003`; `UC-FR-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-PRF-001` | Front long-range chirp-to-object cycle shall be 20–60 ms *(illustrative)*; a public regulatory filing for a comparable long-range radar reports 0.36–250 m range, +/-6 deg horizontal at 200 m, 60 ms cycle and up to 24 detected objects *(sourced; not a type-approval limit for this design)*. | ASIL-B *(illustrative)* / P1 | `STP-FR-003` (chamber and HIL timing trace) | `ECU-AD-FR`, `REQ-AD-PRF-001`; `UC-FR-001` |
| `REQ-FR-PRF-002` | Hardware capture timestamp shall reference the `IEEE 802.1AS` gPTP domain with <1 ms capture-to-fusion skew *(assumption)*; loss of gPTP beyond 100 ms holdover *(assumption)* shall set a time-sync degradation flag in the ISO 23150-20 health signal. | ASIL-B *(illustrative)* / P1 | `STP-FR-004` | `ECU-AD-FR`, `REQ-AD-PRF-003`; `UC-FR-001` |
| `REQ-FR-PRF-003` | A 100 ms object-frame timeout or 3-cycle E2E/counter debounce *(illustrative)* shall quarantine the radar source; buffer overflow shall truncate to static caps and set the ISO 23150-20 sensor-performance degradation flag. | ASIL-B *(illustrative)* / P1 | `ITP-FR-007` (fault injection) | `ECU-AD-FR`, `REQ-AD-PRF-005`; `UC-FR-002` |
| `REQ-FR-PRF-004` | The ASIL-B `ECU-AD-FR` DSP/MCU task shall reserve worst-case execution time with static resource groups and bounded loop caps *(assumption: <=128 detections, <=32 tracks)* so health supervision remains schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-FR-008` (load and thermal stress) | `ECU-AD-FR`, `REQ-AD-PRF-007`; `UC-FR-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-SAF-001` | `ECU-AD-FR` implements the allocation of Safety Goal `SG-AD-007` (no hazardous object omission or false-object burst from a radar front-end fault): ASIL-B *(illustrative)* sensor-integrity requirement, with ASIL-D AEBS safety handled downstream in `ECU-AD-RC` fusion and `ECU-AD-CA` independent evaluation per ISO 26262-9:2018 Clause 5 *(illustrative decomposition pending OEM HARA)*. | ASIL-B *(illustrative)* / P1 | `ATP-FR-001`, `STP-FR-005` | `ECU-AD-FR`, `REQ-AD-SAF-001`; `UC-FR-001` |
| `REQ-FR-SAF-002` | Technical Safety Requirement `TSR-FR-001`: detection of MMIC/PLL fault, ADC/FFT buffer overflow, timestamp discontinuity, calibration checksum mismatch, E2E CRC/counter fault, persistent RF interference or radome attenuation shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (fail-silent radar object output, ISO 23150-20 `SensorDefectReason` / `SensorExternalDisturbed` flags, `U1A1C` DTC). | ASIL-B *(illustrative)* / P1 | `STP-FR-006`, `ITP-FR-009` (fault injection) | `ECU-AD-FR`, `REQ-AD-SAF-005`; `UC-FR-001`, `UC-FR-004` |
| `REQ-FR-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-FR` partition and QM zone-gateway/radio partitions on `ZCU-FL/FR` via spatial/temporal isolation, memory protection and resource-group budgets, and between adjacent radar instances (front vs corner) per ISO 26262-9:2018. | ASIL-B *(illustrative)* / P1 | `STP-FR-007`, `ITP-FR-010` | `ECU-AD-FR`; `UC-FR-002` |
| `REQ-FR-SAF-004` | SOTIF measures per ISO 21448:2022 shall address low-radar-cross-section pedestrians/cyclists, rain/ice radome attenuation, multi-path ghost targets and mutual RF interference without E/E faults by CFAR/threshold margins, interference flags and ODD restriction; scenario coverage uses ISO 34505:2025 *(standard)*. | ASIL-B / SOTIF *(illustrative)* / P1 | `ATP-FR-002` (scenario catalogue) | `ECU-AD-FR`, `REQ-AD-SAF-006`; `UC-FR-001`, `UC-FR-004` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-SEC-001` | Radar object streams and health signals shall be protected by AUTOSAR E2E Profile 5 and SecOC on CAN FD / 100BASE-T1, with MACsec on any Ethernet backbone segment and Identity and Access Management authorising consumer subscriptions. | CAL 2 *(assumption)* / P1 | `ITP-FR-011`, `STP-FR-008` | `ECU-AD-FR`, `REQ-AD-SEC-001`; `UC-FR-001` |
| `REQ-FR-SEC-002` | Secure boot with signed radar firmware, signed alignment calibration and HSM-protected SecOC keys shall gate activation of `ECU-AD-FR`; a signature failure shall select the golden A/B slot, fail-silent radar output and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-FR-012` | `ECU-AD-FR`, `REQ-AD-SEC-002`; `UC-FR-005` |
| `REQ-FR-SEC-003` | Diagnostic calibration writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` alignment requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-FR-013` | `ECU-AD-FR`, `REQ-AD-DIA-003`; `UC-FR-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-DIA-001` | `ECU-AD-FR` shall be reachable over DoIP ISO 13400 via the zone gateway for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)*. | QM–ASIL-B / P1 | `ITP-FR-014` | `ECU-AD-FR`, `REQ-AD-DIA-001`; `UC-FR-005` |
| `REQ-FR-DIA-002` | MMIC/PLL fault, ADC/FFT overflow, E2E CRC/counter, frame timeout, timestamp jump, calibration checksum, radome heater fault and RF interference shall set instance-specific DTCs in the `U1A1C` (D3 baseline radar object invalid) and `U1A90`–`U1A9F` range *(assumption)* and set the matching radar-source bit in the `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-FR-009`, `ITP-FR-015` | `ECU-AD-FR`, `REQ-AD-DIA-002`; `UC-FR-001`, `UC-FR-004` |
| `REQ-FR-DIA-003` | Alignment routines (`0x31` RID for azimuth offset, chirp slope, antenna phase and radar extrinsics) shall verify signed payload, checksum and monotonic version before NvM commit; failed commit retains previous valid alignment atomically. | ASIL-B *(illustrative)* / P2 | `ITP-FR-016` | `ECU-AD-FR`, `REQ-AD-DIA-003`, `REQ-FR-SEC-003`; `UC-FR-005` |
| `REQ-FR-DIA-004` | `ECU-AD-FR` shall expose DID values for instance role (front/corner), alignment hash, MMIC temperature, PLL status, interference ratio, radome heater status, degradation bitmask and last pre-event detection snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-FR-010` | `ECU-AD-FR`, `REQ-AD-DIA-004`; `UC-FR-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate one front long-range radar and two corner radars with object-level ISO 23150-11 output only; raw Doppler export disabled. | QM–ASIL-B / P1 | `ATP-FR-003` | `ECU-AD-FR`, `REQ-AD-CFG-001`; `UC-FR-001`, `UC-FR-002` |
| `REQ-FR-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable four corner instances and optional raw Doppler / radar-cube export to `ECU-AD-SF` over 1000BASE-T1 *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-FR-004` | `ECU-AD-FR`, `REQ-AD-CFG-002`; `UC-FR-004` |
| `REQ-FR-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the wider front corridor and heavy-vehicle detection/threshold profile *(assumption)*; unknown or tampered signed variant manifest shall fail-silent every radar instance and set `U1A9E`. | ASIL-B *(illustrative)* / P1 | `ATP-FR-005`, `ITP-FR-017` | `ECU-AD-FR`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-FR-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-IF-001` | Radar-to-fusion logical interfaces shall follow ISO 23150-11:2026 (feature, advanced-detection and detection levels), ISO 23150-2:2026 (potentially moving objects) and ISO 23150-20:2026 (sensor performance, `SensorHealthInformationInterface`, calibration, time-sync, external disturbance); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services on the fusion side *(standard mapping)*. | ASIL-B *(illustrative)* / P1 | `ITP-FR-018` (schema and capability conformance) | `ECU-AD-FR`, `REQ-AD-IF-001`; `UC-FR-001`, `UC-FR-002` |
| `REQ-FR-IF-002` | Consumers shall process radar data by its package capture timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; object attributes shall use SI units (m, m/s, rad, s), little-endian payloads on automotive Ethernet, explicit network byte order in SOME/IP, and a fixed design-time capability vector. | ASIL-B *(illustrative)* / P1 | `ITP-FR-019` | `ECU-AD-FR`, `REQ-AD-IF-002`; `UC-FR-003` |
| `REQ-FR-IF-003` | Periodic radar objects and health streams shall use AUTOSAR E2E Profile 5 (8-bit explicit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit implicit Data ID) plus SecOC MAC; E2E detects faults only, so `FR-E2ETx` and upstream `ECU-AD-RC` / `ECU-AD-BSM` shall own timeout and source-quarantine reactions *(standard: AUTOSAR FO E2E)*. | ASIL-B *(illustrative)* / P1 | `ITP-FR-020` (E2E fault injection) | `ECU-AD-FR`, `REQ-AD-IF-003`; `UC-FR-001` |
| `REQ-FR-IF-004` | Corner instances publish CAN FD radar objects to `ECU-AD-BSM` while the front instance publishes over 100BASE-T1 to `ECU-AD-RC` / `ECU-AD-SF`; `IEEE 802.1AS` gPTP distributes the domain clock, 802.1Qbv schedules safety traffic and MACsec protects the backbone. | ASIL-B *(illustrative)* / P1 | `STP-FR-011`, `ITP-FR-021` | `ECU-AD-FR`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-FR-001`, `UC-FR-002` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-FR-ENV-001` | Radar MMIC, radome, antenna and `ZCU-FL/FR` housing shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity, vibration, chemical and stone-chip loading for exterior bumper mounting; heater status maps to ISO 23150-20 `StatusSensorHeating` semantics *(standard mapping)*. | QM–ASIL-B / P1 | `STP-FR-012` (EMC and environmental qualification) | `ECU-AD-FR`, `REQ-AD-ENV-001`; `UC-FR-004`, `UC-FR-005` |
| `REQ-FR-ENV-002` | During crank dip or eFuse load-shed, radome heaters shall be shed first while MMIC object generation, E2E supervision and `SAFETY-ISLAND` supply remain available with hold-up storage *(assumption: 10 s)*. | ASIL-B *(illustrative)* / P1 | `STP-FR-013` (crank-dip test) | `ECU-AD-FR`, `REQ-AD-ENV-002`; `UC-FR-004` |
| `REQ-FR-ENV-003` | Thermal derate shall first reduce optional raw-Doppler export and non-safety logging; ASIL-B chirp/DSP/object/E2E runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-FR-014` (thermal chamber + DVFS stress) | `ECU-AD-FR`, `REQ-AD-ENV-003`; `UC-FR-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-FR-001` Domain intent | Multi-instance front and corner radar delivers standardised, health-tagged objects for AEBS, ACC and BSIS across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-FR-001` | Vehicle acceptance of UN R152 AEBS and UN R151 BSIS radar scenarios | `ECU-AD-FR` |
| `SYS.1` | `SYS1-FR-001` Vehicle/system requirements | `SG-AD-007` ASIL-B *(illustrative)* sensor-integrity allocation, UN R152 / UN R151 Amd.1 scenario envelopes, SOTIF radome/low-RCS scenario set, FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger analysis | `ATP-FR-002` | Proving-ground and scenario-catalogue acceptance including rain, icing and mutual interference | `ECU-AD-FR`, `REQ-FR-SAF-001` |
| `SYS.2` | `SYS2-FR-001` System allocation and TSR | Allocate front instance to `ZCU-FL`, corner instances to `ZCU-FR`, fusion to `HPC-ADAS`, independent check to `SAFETY-ISLAND`; `TSR-FR-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-FR-001` | System/HIL test of partitioning, source quarantine, FFI and safe state | `ECU-AD-FR`, `REQ-FR-SAF-002` |
| `HWE` | `HWE-FR-001` Hardware requirements | 76–77 GHz MMIC + radar MCU/DSP, HSM, CAN FD and 100BASE-T1, gPTP capture latch, radome heater, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-FR-002` | HW fault injection, RF/antenna/heater fault, EMC/power/temperature qualification | `ECU-AD-FR` |
| `SWE.1` | `SWE1-FR-001` Software requirements / SSR | ISO 23150-11/-2/-20 semantics, timestamp-based processing, static buffer caps, E2E Profile 5 + SecOC check, health and DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-FR-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-FR`, `REQ-FR-FUN-003`, `REQ-FR-IF-003` |
| `SWE.2` | `SWE2-FR-001` Software architecture | Four AUTOSAR Classic SWCs on `ZCU-FL/FR` RTE with VFB ports, HSM/SecOC, `Dem`/`Dcm`/`NvM` and ISO 23150-derived publishers | SWE.2 | Software architectural design | `ITP-FR-002` | SWC integration, scheduling, instance isolation and FFI test | `ECU-AD-FR` |
| `SWE.3` | `SWE3-FR-001` Module / detailed design | Chirp scheduler, fixed-size range/Doppler/angle FFT, CFAR/clustering, track association, ISO 23150 message formatting, E2E protect | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-FR-001` | Module unit test with saturated ADC, ghost target, interference and timestamp-jump vectors | `ECU-AD-FR` |
| `SWE.4` | `SWE4-FR-001` Code-level design | Static FFT/detection/track arrays, bounded loops, integer/fixed-point arithmetic, E2E protected before publish, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-FR-002` | Static analysis, branch coverage *(assumption: 100 % for safety guards)*, WCET and memory measurement | `ECU-AD-FR` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-FR-001`..`ATP-FR-005` | `DOM-FR-001`, `SYS1-FR-001` | `REQ-FR-FUN-*`, `REQ-FR-SAF-004`, `REQ-FR-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-FR-001..005` scenarios pass; UN R152/R151 and SOTIF scenario sets signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-FR-001`..`STP-FR-014` | `SYS2-FR-001`, `HWE-FR-001` | `SYS2-FR-001`, `HWE-FR-001` | `**Status**: Approved` on `HWE` | HIL RF/interference/heater/power fault injection passes; FFI, timebase and EMC budgets verified |
| Integration | `ITP-FR-001`..`ITP-FR-021` | `SWE1-FR-001`, `SWE2-FR-001` | `SWE1-FR-001`, `SWE2-FR-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-11/-2/-20 schema, `ara::adi::sensoritf`, E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-FR-001`..`UTP-FR-004` | `SWE3-FR-001`, `SWE4-FR-001` | `SWE3-FR-001`, `SWE4-FR-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-FR-001` through `UTP-FR-002`):

```mermaid
flowchart LR
  D["DOM-FR-001"] --> S1["SYS1-FR-001"]
  S1 --> S2["SYS2-FR-001"]
  S2 --> H["HWE-FR-001"]
  H --> W1["SWE1-FR-001"]
  W1 --> W2["SWE2-FR-001"]
  W2 --> W3["SWE3-FR-001"]
  W3 --> W4["SWE4-FR-001"]
  A["ATP-FR-001"] -.->|"Verifies"| S1
  ST["STP-FR-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-FR-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-FR-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `FR-MMICCtrl` | FMCW chirp scheduling, TX/RX channel config, radome heater, MMIC/PLL supervision | ASIL-B | `ZCU-FL/FR` Classic power-safe partition | 10 ms control + chirp trigger *(illustrative)* | Chirp config, temperature, VSWR, eFuse status | ADC sample buffers, `MMICHealth`, heater request |
| `FR-DopplerDSP` | Range/Doppler/angle FFT, CFAR, clustering, interference detection | ASIL-B | `ZCU-FL/FR` DSP partition | 20–60 ms frame *(illustrative)* | ADC buffers, static window coefficients | `RadarDetection`, `RadarCluster`, `DSPHealth` |
| `FR-ObjGen` | Track association, RCS/covariance estimation, gPTP stamping, ISO 23150 formatting | ASIL-B | `ZCU-FL/FR` Classic safety partition | 20–60 ms frame | `RadarDetection`, `RadarCluster`, gPTP time | `RadarObjectList`, `SensorHealthInformation` |
| `FR-E2ETx` | E2E Profile 5 + SecOC protection, CAN FD / 100BASE-T1 publication, UDS/Dem interface | ASIL-B / CAL 2 | `ZCU-FL/FR` Classic communication partition | 10 ms + frame event | `RadarObjectList`, health flags, UDS requests | `RadarObjectsTx`, DTC/DID/RID, `RadarHealth` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-FR-FUN-001..004`, `REQ-FR-SAF-002`, `REQ-FR-SAF-004`):

```mermaid
flowchart TD
  A["Chirp trigger and MMIC status"] --> B{"PLL temperature and heater OK?"}
  B -->|"no"| Z["Fail-silent object output and set U1A1C"]
  B -->|"yes"| C["FR-DopplerDSP FFT CFAR cluster"]
  C --> D{"Detection and cluster caps respected?"}
  D -->|"no"| Y["Truncate and set sensor-performance flag"]
  D -->|"yes"| E["FR-ObjGen track and gPTP stamp"]
  Y --> E
  E --> F{"Timestamp and ISO 23150 health OK?"}
  F -->|"no"| Z
  F -->|"yes"| G["FR-E2ETx E2E Profile 5 and SecOC"]
  G --> H{"E2E and link status OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["Publish RadarObjects and SensorHealth"]
```

Diagram D6 — Chirp-to-publication and radome-icing fault sequence (traces `REQ-FR-PRF-001`, `REQ-FR-IF-003`, `STP-FR-006`):

```mermaid
sequenceDiagram
  participant MMIC as "FR-MMICCtrl"
  participant DSP as "FR-DopplerDSP"
  participant OBJ as "FR-ObjGen"
  participant TX as "FR-E2ETx"
  participant RC as "ECU-AD-RC"
  participant DC as "ECU-AD-DC"
  MMIC->>DSP: "ADC samples and chirp capture time"
  DSP->>OBJ: "RadarDetection and RadarCluster"
  OBJ->>TX: "RadarObjectList and ISO 23150 health"
  TX->>RC: "100BASE-T1 objects with E2E and SecOC"
  TX->>DC: "RadarHealth OK"
  Note over MMIC,DC: "Fault injection: radome icing and E2E counter jump"
  MMIC->>TX: "Thermal attenuation and heater fault"
  TX->>RC: "SensorExternalDisturbed and U1A93"
  TX->>DC: "Radar source DEGRADED bit"
```

Diagram D7 — `ECU-AD-FR` operating state machine (traces `REQ-FR-SAF-002`, `REQ-FR-DIA-001`, `UC-FR-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and MMIC BIST" as BOOT
  state "CALIB_CHECK alignment hash and variant" as CALIB
  state "HEATER_WARM radome de-icing and gPTP lock" as WARM
  state "ACTIVE_FULL chirp DSP object publication" as FULL
  state "ACTIVE_DEGRADED reduced power or interference flag" as DEG
  state "FAIL_SILENT no radar object publication" as SILENT
  state "SERVICE UDS diagnostics and alignment" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or MMIC BIST failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "alignment hash or manifest invalid"
  CALIB --> WARM : "signed alignment accepted"
  WARM --> SILENT : "100 ms holdover expired assumption"
  WARM --> FULL : "gPTP lock and radome clear"
  FULL --> DEG : "interference or heater fault flagged"
  DEG --> FULL : "clean spectrum and heater healthy for 500 ms assumption"
  DEG --> SILENT : "E2E debounce or MMIC fault trip"
  FULL --> SILENT : "PLL fault or timestamp jump"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or alignment committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `FR-MMICCtrl` — Chirp Scheduler and RF Supervision

**Role:** configure FMCW chirps, TX/RX channels and radome heater while monitoring PLL lock, temperature and antenna match. Traces `REQ-FR-FUN-001`, `REQ-FR-ENV-001`, `REQ-FR-PRF-001`, `UTP-FR-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ChirpConfig` | in | NvM / UDS `0x2E` | boot + signed update | Start frequency, slope, chirp count, TX mask |
| `MMICStatus` | in | 76–77 GHz MMIC | 1 ms *(assumption)* | PLL lock, die temp, VSWR, ADC clipping |
| `ADCFrameTrigger` | out | `FR-DopplerDSP` | 20–60 ms *(illustrative)* | Hardware capture stamp, chirp index |
| `MMICHealth` | out | `FR-E2ETx` | 10 ms *(illustrative)* | `U1A90` PLL, `U1A91` temp, `U1A94` radome |

Diagram D8 — `FR-MMICCtrl` block architecture:

```mermaid
flowchart LR
  CFG["Signed ChirpConfig"] --> SCH["Chirp and TX RX scheduler"]
  ST["MMIC PLL temp VSWR status"] --> SUP["RF health supervisor"]
  SCH --> ADC["ADCFrameTrigger and capture stamp"]
  SCH --> SUP
  SUP --> HEAT["Radome heater request to eFuse"]
  SUP --> OUT["MMICHealth publisher"]
```

Diagram D9 — `FR-MMICCtrl` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["Chirp cycle request"] --> B{"PLL locked and die temperature OK?"}
  B -->|"no"| Z["Halt chirps and set U1A90 or U1A91"]
  B -->|"yes"| C{"ADC clipping or antenna mismatch in range?"}
  C -->|"no"| D["Schedule chirp and latch capture stamp"]
  C -->|"yes"| Y["Flag radome attenuation and request heater"]
  D --> E["Publish ADCFrameTrigger"]
  Y --> F["Publish MMICHealth degradation"]
  Z --> F
```

Diagram D10 — `FR-MMICCtrl` sequence (normal + radome icing):

```mermaid
sequenceDiagram
  participant MMIC as "FR-MMICCtrl"
  participant RF as "MMIC and radome"
  participant EFUSE as "ECU-EN-EFUSE"
  participant DSP as "FR-DopplerDSP"
  participant TX as "FR-E2ETx"
  MMIC->>RF: "Chirp start slope TX mask"
  RF-->>MMIC: "PLL lock temperature VSWR"
  MMIC->>DSP: "ADCFrameTrigger and capture stamp"
  Note over MMIC,TX: "Fault injection: radome icing attenuates return"
  RF-->>MMIC: "Low return power and heater fault"
  MMIC->>EFUSE: "Radome heater request"
  MMIC->>TX: "MMICHealth degraded U1A94"
```

### 6.2 SWC `FR-DopplerDSP` — FFT, CFAR and Clustering

**Role:** transform bounded ADC frames into radar detections and clusters with interference supervision. Traces `REQ-FR-FUN-002`, `REQ-FR-PRF-004`, `REQ-FR-SAF-004`, `UTP-FR-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ADCFrameTrigger` | in | `FR-MMICCtrl` | 20–60 ms *(illustrative)* | Capture stamp, chirp metadata |
| `WindowCoeff` | in | NvM | boot | Fixed-point window table, CRC |
| `RadarDetection` | out | `FR-ObjGen` | 20–60 ms | Range, Doppler, azimuth, SNR, static cap |
| `DSPHealth` | out | `FR-E2ETx` | 20–60 ms | Overflow, interference ratio, `U1A92` |

Diagram D11 — `FR-DopplerDSP` block architecture:

```mermaid
flowchart LR
  IN["ADC sample buffer"] --> RFFT["Range FFT and windowing"]
  RFFT --> DFFT["Doppler FFT"]
  DFFT --> ANG["Azimuth angle FFT"]
  ANG --> CFAR["CFAR peak detection"]
  CFAR --> CL["Bounded clustering"]
  CL --> OUT["RadarDetection and RadarCluster"]
  CFAR --> INT["Interference and overflow monitor"]
  INT --> HLTH["DSPHealth and U1A92"]
```

Diagram D12 — `FR-DopplerDSP` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["ADC sample buffer"] --> B{"Buffer length within static cap?"}
  B -->|"no"| Z["Truncate and report U1A92"]
  B -->|"yes"| C["Range Doppler angle FFT"]
  C --> D{"Interference floor within bound assumption?"}
  D -->|"no"| Y["Flag RF interference and adapt CFAR threshold"]
  D -->|"yes"| E["CFAR detection and bounded clustering"]
  Y --> E
  E --> F{"Detection count within static cap?"}
  F -->|"no"| Z
  F -->|"yes"| G["Publish RadarDetection and DSPHealth"]
```

Diagram D13 — `FR-DopplerDSP` sequence (normal + interference burst):

```mermaid
sequenceDiagram
  participant MMIC as "FR-MMICCtrl"
  participant DSP as "FR-DopplerDSP"
  participant OBJ as "FR-ObjGen"
  participant TX as "FR-E2ETx"
  MMIC->>DSP: "ADCFrameTrigger and sample buffer"
  DSP->>OBJ: "RadarDetection and RadarCluster"
  Note over MMIC,TX: "Fault injection: mutual RF interference burst"
  MMIC-->>DSP: "Elevated noise floor"
  DSP->>TX: "DSPHealth interference flag U1A92"
  DSP->>OBJ: "Reduced-confidence detections"
```

### 6.3 SWC `FR-ObjGen` — Tracking, Capture Stamping and ISO 23150 Formatting

**Role:** associate radar detections into tracks, estimate object kinematics/covariance, apply gPTP capture time and format ISO 23150-11 / -2 / -20 logical signals. Traces `REQ-FR-FUN-003`, `REQ-FR-PRF-002`, `REQ-FR-IF-001`, `UTP-FR-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RadarDetection` | in | `FR-DopplerDSP` | 20–60 ms | Range, radial velocity, azimuth, SNR |
| `TimeRef_gPTP` | in | `ZCU-FL/FR` gPTP slave | 10 ms | 802.1AS domain time, holdover |
| `RadarObjectList` | out | `FR-E2ETx` | 20–60 ms | SI units, covariance, track ID, timestamp |
| `SensorHealthInformation` | out | `FR-E2ETx` | 20–60 ms | ISO 23150-20 health, calibration, thermal, disturbance |

Diagram D14 — `FR-ObjGen` block architecture:

```mermaid
flowchart LR
  IN["RadarDetection and RadarCluster"] --> ASSOC["Gated detection to track association"]
  TRK["Static track pool"] --> ASSOC
  ASSOC --> KIN["Kinematics RCS and covariance estimate"]
  TIME["gPTP TimeRef"] --> STAMP["Capture timestamp latch"]
  KIN --> STAMP
  STAMP --> FMT["ISO 23150-2 -11 -20 formatter"]
  FMT --> OUT["RadarObjectList and SensorHealth"]
```

Diagram D15 — `FR-ObjGen` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["RadarDetection received"] --> B{"gPTP time valid within holdover assumption?"}
  B -->|"no"| Z["Suppress object publication and set U1A96"]
  B -->|"yes"| C{"Track pool capacity available?"}
  C -->|"no"| Y["Drop weakest track and set performance flag"]
  C -->|"yes"| D["Gated association and kinematics update"]
  D --> E{"Object plausibility and covariance bounds OK?"}
  E -->|"no"| Y
  E -->|"yes"| F["Format ISO 23150 logical signals and publish"]
  Z --> W["Fail-silent radar source"]
  Y --> F
```

Diagram D16 — `FR-ObjGen` sequence (normal + timestamp jump):

```mermaid
sequenceDiagram
  participant DSP as "FR-DopplerDSP"
  participant OBJ as "FR-ObjGen"
  participant TSYNC as "ECU-NW-TSYNC"
  participant TX as "FR-E2ETx"
  participant RC as "ECU-AD-RC"
  DSP->>OBJ: "RadarDetection and RadarCluster"
  TSYNC->>OBJ: "gPTP domain time"
  OBJ->>TX: "RadarObjectList and SensorHealth"
  TX->>RC: "ISO 23150 radar objects with E2E"
  Note over DSP,RC: "Fault injection: timestamp discontinuity"
  DSP-->>OBJ: "Detection with invalid capture stamp"
  OBJ->>TX: "U1A96 and fail-silent gate"
  TX--xRC: "No RadarObjectList published"
```

### 6.4 SWC `FR-E2ETx` — Protection, Publication and Diagnostics

**Role:** apply E2E Profile 5 + SecOC, publish CAN FD / 100BASE-T1 streams, and implement UDS/Dem/Dcm diagnostics and safe-state gating. Traces `REQ-FR-FUN-004`, `REQ-FR-SAF-002`, `REQ-FR-DIA-001`, `UTP-FR-004`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RadarObjectList` | in | `FR-ObjGen` | 20–60 ms | ISO 23150 logical signals |
| `UDS_Request` | in | Tester via DoIP zone gateway | event | ISO 14229-1:2026, `0x27` / `0x29` auth |
| `RadarObjectsTx` | out | `ECU-AD-RC` / `ECU-AD-BSM` | 20–60 ms | CAN FD or 100BASE-T1, E2E Profile 5, SecOC |
| `DTC_DID_RID` | out | `ECU-SY-DEM`, `ECU-AD-DC` | event + 10 ms | `U1A1C`, `U1A90`–`U1A9F`, health DID |

Diagram D17 — `FR-E2ETx` block architecture:

```mermaid
flowchart LR
  IN["RadarObjectList and SensorHealth"] --> GATE["Dual-inverted publication gate"]
  HLTH["MMICHealth DSPHealth time status"] --> GATE
  GATE --> E2E["E2E Profile 5 protect and SecOC MAC"]
  E2E --> PUB["CAN FD and 100BASE-T1 publishers"]
  GATE --> DEM["Dem_ReportErrorStatus and health DID"]
  UDS["Dcm UDS over DoIP"] --> CAL["Signed alignment routine 0x31"]
  CAL --> NVM["NvM alignment and A B slots"]
```

Diagram D18 — `FR-E2ETx` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["RadarObjectList and health flags"] --> B{"Source health and calibration valid?"}
  B -->|"no"| Z["Open dual-inverted gate and report U1A1C"]
  B -->|"yes"| C{"E2E Profile 5 and SecOC generation OK?"}
  C -->|"no"| Z
  C -->|"yes"| D["Publish RadarObjects and SensorHealth"]
  Z --> W["Fail-silent radar output and set DC degradation bit"]
```

Diagram D19 — `FR-E2ETx` sequence (alignment update + fault report):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant TX as "FR-E2ETx"
  participant HSM as "HSM and secure boot"
  participant NVM as "Alignment and A B slots"
  participant RC as "ECU-AD-RC"
  participant DEM as "ECU-SY-DEM"
  TST->>TX: "0x29 Authentication then 0x31 signed alignment"
  TX->>HSM: "Verify signature CRC and monotonic version"
  alt "signature valid"
    HSM-->>TX: "OK"
    TX->>NVM: "Atomic alignment commit"
    TX->>RC: "RadarObjects with E2E and updated calibration hash"
  else "signature invalid"
    HSM-->>TX: "Mismatch"
    TX->>NVM: "Retain previous valid alignment"
    TX->>DEM: "Report U1A9F and security event"
    TX--xRC: "Fail-silent radar output"
  end
```

### 6.5 Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A1C`, `U1A90`–`U1A9F` *(assumption)* with instance ID and status mask | `REQ-FR-DIA-001`, `REQ-FR-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Instance role, alignment hash, MMIC temperature, PLL status, interference ratio, heater status, degradation bitmask, detection snapshot *(assumption)*; writes require `0x27` / `0x29` | `REQ-FR-DIA-004`, `REQ-FR-SEC-003` |
| Routine control | UDS `0x31` | Azimuth offset, chirp slope, antenna phase and radar extrinsics; signed payload, CRC, monotonic version before NvM commit | `REQ-FR-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP zone gateway; golden slot retained; rollback on hash mismatch | `REQ-FR-SEC-002`, `UC-FR-005` |
| Security access / authentication | UDS `0x27` SecurityAccess, `0x29` Authentication | ISO 14229-1:2026 distinguishes `0x27` seed/key from `0x29` certificate-based authentication; alignment writes require authenticated elevation | `REQ-FR-SEC-003`, `REQ-FR-DIA-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-FR-DIA-001` |

Diagram D20 — Signed alignment and A/B rollback sequence (traces `UC-FR-005`, `REQ-FR-SEC-002`, `REQ-FR-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant TX as "FR-E2ETx"
  participant HSM as "HSM and secure boot"
  participant NVM as "Alignment and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>TX: "0x29 Authentication"
  TST->>TX: "0x31 signed alignment payload"
  TX->>HSM: "Verify signature CRC and monotonic version"
  alt "signature valid"
    HSM-->>TX: "Verification OK"
    TX->>NVM: "Atomic alignment commit"
    TX-->>TST: "0x31 positive response"
  else "signature invalid"
    HSM-->>TX: "Verification failed"
    TX->>NVM: "Retain previous valid alignment"
    TX->>DEM: "Report U1A9F and security event"
    TX-->>TST: "0x31 negative response"
  end
  OTA->>TX: "0x34 to 0x37 signed A/B image"
  TX->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>TX: "Activate new slot"
  else "hash invalid"
    HSM-->>TX: "Roll back to golden slot and fail-silent"
    TX->>DEM: "Report U1A90"
  end
```

---

## 7. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware measurement; a comparable public long-range radar filing reports a 60 ms cycle and up to 24 detected objects *(sourced; see [References](#references))*, while the D3 end-to-end FTTI budget is 100–150 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Chirp transmission and ADC capture | `FR-MMICCtrl` | 5–20 ms *(assumption)* | PLL/temp fault -> fail-silent, `U1A90`/`U1A91` |
| Range/Doppler/angle FFT, CFAR, clustering | `FR-DopplerDSP` | 5–15 ms *(assumption)* | Static detection cap, interference flag `U1A92` |
| Track association and ISO 23150 formatting | `FR-ObjGen` | 2–5 ms *(assumption)* | Timestamp jump or track overflow -> quarantine, `U1A96` |
| E2E Profile 5, SecOC and CAN FD / 100BASE-T1 TX | `FR-E2ETx` | 1–3 ms *(assumption)* | Dual-inverted gate open, `U1A1C` |
| **Total chirp start to object publication** | `ECU-AD-FR` | **<=43 ms *(illustrative)* of 20–60 ms frame budget** | Preserves margin for `ECU-AD-RC` fusion and `ECU-AD-CA` supervisor sub-chain |

---

## Reality Cross-Check

- **ISO 23150 status and scope:** ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 (published 2026-06) defines the modular logical/semantic sensor-to-fusion interface; ISO 23150:2023 was withdrawn on 2026-06-29. ISO 23150-11 defines radar feature-level, advanced-detection-level and detection-level interfaces; ISO 23150-20 defines sensor performance, health, calibration, time-sync and external disturbance signals including `SensorHealthInformationInterface`, `SensorDefectReason:kThermalDefect` and `SensorExternalDisturbed`. Raw radar cubes / Doppler ADC data are **outside** ISO 23150 and remain supplier-specific (`https://www.iso.org/standard/87963.html`, `https://www.iso.org/standard/87976.html`, `https://www.iso.org/standard/83293.html`, accessed 2026-12-26).
- **AUTOSAR AP R24-11 `ara::adi::sensoritf`:** ISO 23150 is carried as non-platform `ara::com` services; `SWS_ADI_00005` requires consumers to process by package timestamp, not arrival time; optional signals are fixed at design time by a capability vector; sensor control/calibration is not supported by ADI and is routed through UDS `0x31` (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf`, accessed 2026-12-26).
- **Sourced RF envelope:** a public long-range radar regulatory filing reports 76–77 GHz FMCW, 0.36–250 m range, +/-6 deg horizontal and +/-4.5 deg vertical beam at 200 m, 60 ms cycle and up to 24 detected objects (`https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF`, accessed 2026-12-26); a scientific IEEE implementation confirms 250 m detection using 2x8 TDM-MIMO (`https://ieeexplore.ieee.org/document/9328897`, accessed 2026-12-26). These are evidence anchors for feasibility, **not** type-approval limits for this dossier.
- **UN R151 Amd.1 and UN R152 2026 boundary:** UN R151 Amendment 1 defines the BSIS bicycle information envelope at 5–20 km/h, lateral 0.9–4.25 m, longitudinal <=30 m rear or <=7 m ahead of the front-right corner (`https://unece.org/sites/default/files/2025-05/R151am1.e.pdf`, accessed 2026-12-26); UN R152 (M1/N1 AEBS) covers rear-end in-lane passenger-car, pedestrian and bicycle impacts, and Supplement 6 to the 02 series (ECE/TRANS/WP.29/2026/84, adopted June 2026, entry into force pending) requires AEBS deactivated while an ADS feature is active and automatically reactivated on ADS deactivation (`https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`, accessed 2026-12-26). Radar acquisition continues during ADS; the interlock is enforced upstream in `ECU-AD-DC` / `ECU-AD-CA`, not by disabling the radar sensor.
- **SEooC / FFI caveats:** radar MMIC/DSP firmware is a supplier **Safety Element out of Context**; ASIL-B *(illustrative)* sensor-integrity claims require OEM assumptions of use, ISO 26262-9:2018 Clause 5 decomposition of the ASIL-D AEBS goal across `HPC-ADAS` and `SAFETY-ISLAND`, coexistence/DFA evidence on `ZCU-FL/FR`, and measured FFI for shared `HPC-ADAS` compute (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`, `https://www.iso.org/standard/68391.html`, accessed 2026-12-26). AUTOSAR E2E protects periodic/semi-periodic data and provides detection only; timeout owners are `ECU-AD-RC` / `ECU-AD-BSM`.
- **Production reality gap:** `ECU-AD-FR` is a multi-instance sensor front-end (front long-range plus corner modules), not a single canonical metal ECU; object generation, clustering and optional raw-Doppler export are supplier partition choices. Every ASIL, cycle, range threshold, power and DTC figure not explicitly sourced above remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-FR` is an ASIL-B radar front-end whose loss degrades ODD/capability and must not be the sole trigger or enabler of an MRM manoeuvre. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property pending OEM homologation and G2 evidence.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 23150-11:2026 (radar logical interface), ISO 23150-1:2026 (principles), ISO 23150-2:2026 (object-level) and ISO 23150-20:2026 (supportive and sensor input interfaces): https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
2. Public long-range radar regulatory filing (76–77 GHz FMCW, 0.36–250 m, +/-6 deg horizontal at 200 m, 60 ms cycle, up to 24 objects): https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF — accessed 2026-12-26; IEEE 2x8 TDM-MIMO 250 m radar implementation: https://ieeexplore.ieee.org/document/9328897 — accessed 2026-12-26.
3. UNECE UN R151 Amendment 1 (BSIS bicycle detection envelope): https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26; UN R152 Supplement 6 to 02 series (AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R151/R152 listing: https://unece.org/2020-16 — accessed 2026-12-26.
4. ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`, sensor health/performance signals): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26; AUTOSAR AP R24-11 Platform Design (SEooC): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 5, detection-only semantics) and Requirements on E2E: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26; AUTOSAR FO R24-11 TSN features (802.1AS): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
7. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html — accessed 2026-12-26; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html — accessed 2026-12-26; ISO 11898-1 (CAN FD): https://www.iso.org/standard/86384.html — accessed 2026-12-26; ISO 16750 environmental conditions: https://www.iso.org/standard/68392.html — accessed 2026-12-26; UN R10 EMC: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-10-uniform-provisions-concerning-electromagnetic-compatibility — accessed 2026-12-26.
8. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

