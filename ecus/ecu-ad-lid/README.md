# ECU-AD-LID ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

# ECU-AD-LID — LiDAR ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-LID` (LiDAR ECU, `USER-46`, domain D3 — ADAS & Autonomous Driving)  
**Host / SoC class / Stack / Safety / Placement:** `HPC-ADAS` (shared with roof/front sensor head at `ZCU-FL`) · FPGA / ADAS SoC · 1000BASE-T1, PTP · ASIL-B *(illustrative)* · SHARED (G5 sensor SEooC + G3 fusion hosting)  
**Input provenance:** `USER-46` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · `DERIVED` from [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. `ECU-AD-LID` is an architecture-level **virtual ECU (vECU) partition** spanning sensor-head front-end and `HPC-ADAS` packetisation/time-sync functions — one of the 22 canonical `ECU-AD-*` functional/virtual anchors rather than a separate production metal ECU. All ASIL, FTTI, cycle, latency, range, point-rate, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard or regulation with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-LID` controls a LiDAR sensor head, measures time-of-flight returns with a time-to-digital converter (TDC), stamps each point cloud against the `IEEE 802.1AS` gPTP domain clock, packetises it into ISO 23150-1/-2/-12/-20:2026 logical interfaces and publishes it over 1000BASE-T1 + DDS to `ECU-AD-SF` (world model), `ECU-AD-RC` (front-object support) and `ECU-AD-DC` (sensor health). It produces **perception data only** and has **no actuation authority**. Safety intent is ASIL-B *(illustrative)* for point-cloud integrity and timeliness; ISO 21448:2022 SOTIF governs aerosol backscatter, low-reflectivity targets, cover-glass soiling, direct sunlight and partial-scans without an E/E fault. UN R157 Rev.1, UN R152 and UN R151 Amd.1 envelopes are **context only** (ODD/AEBS/BSIS consumers of the world model), not LiDAR type-approval anchors.

Working principle in one cycle: (1) `LID-LaserCtrl` drives laser/APD or SPAD firing under IEC 60825-1 Class 1 eye-safety interlocks *(assumption: Class 1)* and monitors laser current, APD bias and temperature; (2) `LID-TDC` converts return pulses to range using calibration constants and rejects saturated/out-of-range returns; (3) `LID-PtpStamp` latches the 802.1AS hardware capture timestamp per scan slice and monitors gPTP holdover; (4) `LID-Packetise` forms ISO 23150 point-cloud/feature objects with CRC-32, sensor performance and health/calibration signals, and enforces a **partial-scan veto** so a truncated 360-degree or sector scan is never published as a complete frame; (5) health and diagnostic state is reported via DDS/SOME/IP and UDS over DoIP.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-LID` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / emergency steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | LiDAR is a perception producer; point-cloud faults are consumed by `ECU-AD-SF` and checked before any request |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Optical head and analogue TDC/APD front-end stay at the sensor rim / `ZCU-FL`** | Minimises analogue loss and harness length; ZCU supplies eFuse power and hardware PTP timestamping |
| **G3** | Centralise cross-zone fusion and compute-bound perception on `HPC-ADAS` | **Point-cloud packetisation and higher-level feature formatting on `HPC-ADAS`** | Shares 802.1AS timebase and 1000BASE-T1 backbone with `ECU-AD-SF` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable to LiDAR itself** | LiDAR feeds diverse-channel supervision; it is not an MRM actuator or supervisor |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Primary gate: `G5` sensor-head SEooC partition**, integrated at ISO 23150 logical boundary | Optical/SPAD/TDC front-end stays supplier-certified; `ECU-AD-LID` integrates only through standardised logical interfaces |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | Sensor head at roof/front rim with `ZCU-FL` power/PTP termination; packetisation vECU on `HPC-ADAS` | Baseline catalogue |
| **SoC class** | FPGA / ADAS SoC with TDC/SPAD interface, 1000BASE-T1 MAC and hardware PTP timestamp latch *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS + SOME/IP, `ara::adi::sensoritf`, `ara::diag`/UDS over DoIP); 1000BASE-T1 with IEEE 802.1AS gPTP, 802.1Qbv, 802.1CB FRER, MACsec; DDS QoS deadline/liveliness and CRC-32 point-cloud payload protection | Baseline + standard mapping |
| **Power / thermal** | Sensor head 8–15 W *(illustrative)*; `ECU-AD-LID` vECU share of `HPC-ADAS` 3–8 W *(illustrative)* within 45 W cruise / 250 W peak HPC envelope *(illustrative)*; optical window heater load-shed on crank dip *(assumption)* | *(illustrative)* |
| **Memory / compute** | Static ring buffers for scan slices *(assumption: 2 slices: active + pre-allocated spare)*; FPGA bounded point pipeline; <=60 % steady-state compute reservation for FFI *(assumption)*; no heap in safety path | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for point-cloud integrity, timestamp validity and partial-scan veto pending OEM HARA; ISO 21448:2022 SOTIF argument for weather/soiling and low-reflectivity targets | *(illustrative)* |
| **Timing** | Point-cloud rate 10–20 Hz with 150 ms timeout and partial-scan veto *(illustrative)*; gPTP capture-timestamp alignment <1 ms *(assumption)* with 100 ms holdover *(assumption)*; cross-sensor capture-to-fusion skew must be measured per modality (`G10`) | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: LiDAR optional / not fitted *(assumption)* · `VAR-PSUV-001`: roof LiDAR with full 10–20 Hz point cloud for L3 ODD diversity *(assumption)* · `VAR-CVAN-001`: front-sector LiDAR with reduced point rate and wider corridor *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-LID-001`, `HWE-LID-001`, `REQ-LID-IF-001`, `REQ-LID-SAF-001`):

```mermaid
flowchart LR
  HEAD["Optical head laser APD SPAD and TDC at sensor rim"] -->|"Raw range slices and hardware capture time"| ZCU["ZCU-FL eFuse and 1000BASE-T1 link"]
  ZCU -->|"1000BASE-T1 and 802.1AS gPTP"| CTRL["SWC-AD-LID-LASERCTRL"]
  CTRL --> TDC["SWC-AD-LID-TDC"]
  STAMP["SWC-AD-LID-PTPSTAMP"] -->|"Scan slice timebase"| TDC
  TDC --> PKT["SWC-AD-LID-PACKETISE"]
  STAMP --> PKT
  PKT -->|"ISO 23150 point cloud and health DDS"| SF["ECU-AD-SF world model"]
  PKT -->|"Front object support"| RC["ECU-AD-RC"]
  PKT -->|"SensorHealthInformationInterface"| DC["ECU-AD-DC"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] -->|"802.1AS timebase"| STAMP
  PKT -->|"UDS over DoIP"| DEM["ECU-SY-DEM and tester"]
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-LID-SAF-002`, `REQ-LID-SAF-004`):

```mermaid
flowchart TD
  A["Optical return and gPTP hardware stamp"] --> B{"G2 analogue optical or RF front-end?"}
  B -->|"yes"| B1["Keep laser APD and TDC in sensor head at rim"]
  B -->|"no"| C{"G3 cross-zone point-cloud packetisation?"}
  C -->|"yes"| C1["Host packetisation vECU on HPC-ADAS"]
  C -->|"no"| D["Return to sensor-rim allocation"]
  C1 --> E{"G1 or G4 actuation or MRM supervisor?"}
  E -->|"yes"| E1["Not applicable: LiDAR feeds SAFETY-ISLAND diversity"]
  E -->|"no"| F{"G5 certified sensor-head SEooC?"}
  E1 --> F
  F -->|"yes"| F1["Integrate via ISO 23150 and ara::adi::sensoritf"]
  F -->|"no"| G["Publish point cloud with capture stamp"]
  F1 --> G
  G --> H{"Laser interlock, scan completeness, gPTP, CRC-32 and health all OK?"}
  H -->|"yes"| I["Publish full point cloud and health"]
  H -->|"no"| J["Partial-scan veto, fail-silent publication and U1A16 DTC"]
```

---

## 2. Use Cases (`UC-LID-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-010`, `UC-AD-001`, `UC-AD-002`, `UC-AD-005`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-LID-001` | 360-degree point cloud for L3 ODD world-model diversity | `UC-AD-010` | `VAR-PSUV-001` roof LiDAR fitted, gPTP lock, laser Class 1 interlock healthy *(assumption)* | Full point cloud with capture time, performance and health signals to `ECU-AD-SF` / `ECU-AD-ADS` | Partial scan, timestamp jump or APD fault → partial-scan veto, `DEGRADED_PERCEPTION`, ODD re-evaluation |
| `UC-LID-002` | Front-object geometry support for AEB/ACC under low radar reflectivity | `UC-AD-001`, `UC-AD-002` | Front sector calibrated against radar/camera extrinsics | Time-aligned point cloud supports object confirmation in `ECU-AD-RC` / `ECU-AD-SF` | Aerosol backscatter or low-reflectivity target → confidence downgrade, no false object promotion |
| `UC-LID-003` | Low-speed close-range obstacle and VRU geometry for parking | `UC-AD-005` | Low speed, LiDAR fitted, USS/camera diversity healthy | Point-cloud obstacle contour handed to `ECU-AD-PA` safety corridor | Cover-glass soiling or sector dropout → inhibit LiDAR contribution, USS/camera fallback |
| `UC-LID-004` | Partial-scan veto and degraded-source arbitration | `UC-AD-010` | `ECU-AD-DC` sensor-health orchestration active | Truncated scan quarantined before fusion; remaining modalities continue within ODD | Repeated partial scans or 150 ms timeout → source quarantine, ODD restriction or transition demand |
| `UC-LID-005` | Cold start, calibration verification, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed intrinsic/extrinsic calibration accepted, UDS/DoIP reachable | Boot or calibration hash mismatch → retain previous valid calibration, golden slot rollback, fail-silent LiDAR |

Diagram D3 — Use-case to SWC allocation (traces all `UC-LID-*`, `REQ-LID-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-LID-001 L3 ODD diversity"] --> S4["SWC-AD-LID-PACKETISE"]
  U2["UC-LID-002 front object support"] --> S2["SWC-AD-LID-TDC"]
  U3["UC-LID-003 parking obstacle geometry"] --> S2
  U4["UC-LID-004 partial scan veto"] --> S4
  U5["UC-LID-005 bring-up calibration and OTA"] --> S3["SWC-AD-LID-PTPSTAMP"]
  U5 --> S1["SWC-AD-LID-LASERCTRL"]
  S1 --> S2
  S3 --> S2
  S2 --> S4
  S4 --> O1["ECU-AD-SF RC and DC"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-LID-<TYPE>-NNN` and trace back to canonical `ECU-AD-LID` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-FUN-001` | `ECU-AD-LID` shall drive laser/APD or SPAD firing within eye-safety interlocks and monitor laser current, APD bias, motor/scan health and optical window temperature. **Status**: Approved | ASIL-B *(illustrative)* / P1 | `UTP-LID-001`, `ITP-LID-003` | `ECU-AD-LID`, `REQ-AD-FUN-001`; `UC-LID-001`, `UC-LID-005` |
| `REQ-LID-FUN-002` | `ECU-AD-LID` shall convert return pulses into calibrated range/intensity points with a bounded TDC pipeline and reject saturated, out-of-range and invalid returns. **Implements**: `SWE1-LID-001` | ASIL-B *(illustrative)* / P1 | `UTP-LID-002`, `ITP-LID-004` | `ECU-AD-LID`, `REQ-AD-FUN-001`; `UC-LID-002` |
| `REQ-LID-FUN-003` | `ECU-AD-LID` shall attach 802.1AS hardware capture timestamps to every scan slice, packetise point clouds into ISO 23150 logical interfaces with sensor performance and health/calibration signals, and veto partial or truncated scans before publication. | ASIL-B *(illustrative)* / P1 | `STP-LID-004`, `ITP-LID-005` | `ECU-AD-LID`, `REQ-AD-FUN-001`, `REQ-AD-DIA-002`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-FUN-004` | `ECU-AD-LID` shall publish sensor health, calibration validity, thermal/aerosol degradation flags and partial-scan status to `ECU-AD-DC` and `ECU-AD-SF`. | ASIL-B *(illustrative)* / P2 | `ITP-LID-006` | `ECU-AD-LID`, `REQ-AD-DIA-002`; `UC-LID-004`, `UC-LID-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-PRF-001` | LiDAR point-cloud input shall run at 10–20 Hz *(illustrative)* with 150 ms timeout *(illustrative)* and partial-scan veto; a deadline miss exceeding 150 ms shall quarantine the source and set `DEGRADED_PERCEPTION`. | ASIL-B *(illustrative)* / P1 | `STP-LID-005` (HIL timestamp trace) | `ECU-AD-LID`, `REQ-AD-PRF-006`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-PRF-002` | gPTP capture-timestamp alignment across sensor modalities shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes; the AVB +/-500 ns over 7 hops at 100 Mb/s figure cited by AUTOSAR is a network synchronisation target, **not** a guaranteed scan-skew or automotive capture-skew bound (`G10`). | ASIL-B *(illustrative)* / P1 | `STP-LID-006` | `ECU-AD-LID`, `REQ-AD-PRF-003`, `REQ-AD-IF-005`; `UC-LID-001` |
| `REQ-LID-PRF-003` | Point-cloud packetisation and CRC-32 over 1000BASE-T1 shall complete within 10 ms of scan slice closure *(illustrative)*; DDS QoS deadline/liveliness shall detect publication overrun and trigger partial-scan veto. | ASIL-B *(illustrative)* / P1 | `ITP-LID-007` | `ECU-AD-LID`, `REQ-AD-PRF-002`; `UC-LID-001` |
| `REQ-LID-PRF-004` | The ASIL-B `ECU-AD-LID` vECU partition shall reserve worst-case FPGA/CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so timestamp and veto checks remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-LID-008` (load and DVFS stress) | `ECU-AD-LID`, `REQ-AD-PRF-007`; `UC-LID-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-SAF-001` | `ECU-AD-LID` implements ASIL-B *(illustrative)* point-cloud integrity and timeliness safety requirements allocated from `SG-AD-001` context, with partial-scan veto and health reporting to `ECU-AD-SF` / `ECU-AD-DC`; decomposition and ASIL determination remain pending OEM HARA. | ASIL-B *(illustrative)* / P1 | `ATP-LID-001`, `STP-LID-007`, fault injection | `ECU-AD-LID`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-SAF-002` | Technical Safety Requirement `TSR-LID-001`: detection of CRC-32/E2E faults, timestamp discontinuities, partial or frozen scans, laser/APD faults, calibration checksum mismatch and thermal exceedance shall drive the safe state (partial-scan veto, fail-silent publication, `LID_DEGRADED`, DTC report) within the 150 ms timeout *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-LID-008`, `ITP-LID-009` | `ECU-AD-LID`, `REQ-AD-DIA-002`; `UC-LID-004` |
| `REQ-LID-SAF-003` | Freedom from interference shall be demonstrated between ASIL-B `ECU-AD-LID` partitions and QM point-cloud rendering / NPU / DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-B *(illustrative)* / P1 | `STP-LID-009`, `ITP-LID-010` | `ECU-AD-LID`, `REQ-AD-SAF-004`; `UC-LID-001` |
| `REQ-LID-SAF-004` | SOTIF measures per ISO 21448:2022 shall address rain/fog/snow aerosol backscatter, black low-reflectivity targets, direct sunlight, cover-glass soiling/icing and partial occlusion by issuing performance/degradation flags and ODD restrictions to `ECU-AD-DC` / `ECU-AD-SF` when no E/E fault is present; UN R157 / R152 / R151 envelopes are consumer context only. | ASIL-B *(illustrative)* / P1 | `ATP-LID-002`, `ATP-LID-003` (scenario catalogue) | `ECU-AD-LID`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-LID-001`, `UC-LID-002`, `UC-LID-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-SEC-001` | Point-cloud streams and health/performance services shall be protected by MACsec on the TSN backbone, CRC-32 payload integrity and DDS QoS liveliness; Communication Management Identity and Access Management shall authorise every `ara::adi::sensoritf` subscription. | CAL 3 *(assumption)* / P1 | `ITP-LID-011`, `STP-LID-010` | `ECU-AD-LID`, `REQ-AD-SEC-001`; `UC-LID-001` |
| `REQ-LID-SEC-002` | Secure boot with signed FPGA bitstream, signed images, signed intrinsic/extrinsic calibration and model-hash verification shall gate activation of `ECU-AD-LID`; a signature failure shall select the golden A/B slot, veto point-cloud publication and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-LID-012` | `ECU-AD-LID`, `REQ-AD-SEC-002`; `UC-LID-005` |
| `REQ-LID-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-LID-013` | `ECU-AD-LID`, `REQ-AD-SEC-004`; `UC-LID-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-DIA-001` | `ECU-AD-LID` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-B / P1 | `ITP-LID-014` | `ECU-AD-LID`, `REQ-AD-DIA-001`; `UC-LID-005` |
| `REQ-LID-DIA-002` | Partial scan, 150 ms timeout, CRC-32/payload fault, timestamp jump, laser/APD fault, thermal exceedance, cover-glass soiling and calibration checksum faults shall set `U1A16` (LiDAR degraded, canonical D3 derivation) and sub-fault DTCs `U1A80`–`U1A86` *(assumption; OEM allocation pending)*, and set the matching LiDAR degradation bit in `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-LID-011`, `ITP-LID-015` | `ECU-AD-LID`, `REQ-AD-DIA-002`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-DIA-003` | Calibration routines (`0x31` RID for TDC range offset, intensity correction, sensor intrinsics and vehicle extrinsics) shall verify signed payload and checksum before NvM/FPGA commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-LID-016` | `ECU-AD-LID`, `REQ-AD-DIA-003`; `UC-LID-005` |
| `REQ-LID-DIA-004` | `ECU-AD-LID` shall expose DID values for scan completeness, last gPTP sync error, laser/APD health, window temperature/soiling estimate, calibration hash and last pre-event point-cloud digest *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-LID-012` | `ECU-AD-LID`, `REQ-AD-DIA-004`; `UC-LID-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall not require LiDAR hardware; the vECU capability vector reports absent and consumers remain radar/camera-based. | QM / P2 | `ATP-LID-004` | `ECU-AD-LID`, `REQ-AD-CFG-001`; `UC-LID-001` |
| `REQ-LID-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable roof LiDAR at 10–20 Hz with full 360-degree sector health and L3 ODD diversity contribution *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-LID-005` | `ECU-AD-LID`, `REQ-AD-CFG-002`; `UC-LID-001` |
| `REQ-LID-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select front-sector point-cloud parameters and reduced point rate *(assumption)*; an unknown or tampered signed variant manifest or FPGA bitstream shall fail-silent LiDAR activation. | ASIL-B *(illustrative)* / P1 | `ATP-LID-006`, `ITP-LID-017` | `ECU-AD-LID`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-LID-002` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-IF-001` | Point-cloud and feature ingress/egress shall follow ISO 23150-1/-2/-12/-20:2026 logical semantics (object level, lidar-specific level, sensor performance and health/calibration/performance interfaces); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-B *(illustrative)* / P1 | `ITP-LID-018` (schema conformance) | `ECU-AD-LID`, `REQ-AD-IF-001`; `UC-LID-001` |
| `REQ-LID-IF-002` | Consumers shall process sensor data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, s, rad, intensity normalized) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-B *(illustrative)* / P1 | `ITP-LID-019` | `ECU-AD-LID`, `REQ-AD-IF-002`; `UC-LID-002` |
| `REQ-LID-IF-003` | Point-cloud payloads over 1000BASE-T1 shall use CRC-32 with DDS QoS deadline/liveliness, and periodic health/performance streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-LID-PACKETISE` shall implement the consumer reaction and partial-scan veto. | ASIL-B *(illustrative)* / P1 | `ITP-LID-020` (E2E/CRC fault injection) | `ECU-AD-LID`, `REQ-AD-IF-003`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec on the 1000BASE-T1 backbone; `ECU-AD-LID` shall publish `PointCloud` DDS and `SensorHealthInformationInterface` to `ECU-AD-SF`, `ECU-AD-RC` and `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `STP-LID-013`, `ITP-LID-021` | `ECU-AD-LID`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-LID-001`, `UC-LID-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-ENV-001` | Sensor head and host hardware shall meet UN R10 electromagnetic compatibility, IEC 60825-1 laser product safety *(assumption: Class 1)* and ISO 16750 mechanical, temperature, humidity, vibration and chemical loading for roof/front exterior mounting locations. | QM–ASIL-B / P1 | `STP-LID-014` (environmental and laser safety qualification) | `ECU-AD-LID`, `REQ-AD-ENV-001`; `UC-LID-005` |
| `REQ-LID-ENV-002` | Optical window heater and defroster shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `HPC-ADAS` core and `SAFETY-ISLAND` branch remain supplied with hold-up storage *(assumption: 10 s)*; heater fault shall set a soiling/icing degradation flag rather than publish corrupt points. | ASIL-B *(illustrative)* / P1 | `STP-LID-015` (crank-dip test) | `ECU-AD-LID`, `REQ-AD-ENV-002`; `UC-LID-005` |
| `REQ-LID-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM point-cloud visualisation and non-safety logging; ASIL-B laser-interlock, TDC, timestamp and partial-scan-veto runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-LID-016` (thermal chamber + DVFS stress) | `ECU-AD-LID`, `REQ-AD-ENV-003`; `UC-LID-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-LID-001` Domain intent | LiDAR vECU delivers time-stamped, integrity-protected point clouds and health to D3 fusion across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-LID-001` | Vehicle acceptance of LiDAR diversity and ODD contribution | `ECU-AD-LID` |
| `SYS.1` | `SYS1-LID-001` Vehicle/system requirements | ASIL-B *(illustrative)* point-cloud integrity, UN R157 / R152 / R151 consumer context, ISO 21448:2022 aerosol/soiling/low-reflectivity scenario envelope, 150 ms timeout | SYS.1 Extract | HARA, Safety Goals | `ATP-LID-002` | Proving-ground and scenario-catalogue acceptance including rain, fog, sunlight and soiled cover glass | `ECU-AD-LID`, `REQ-LID-SAF-001`, `REQ-LID-SAF-004` |
| `SYS.2` | `SYS2-LID-001` System allocation and TSR | Split supplier-certified sensor head at rim (`G5`) and packetisation vECU on `HPC-ADAS` (`G3`), 1000BASE-T1 + gPTP to `ECU-AD-SF`; `TSR-LID-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-LID-001` | System/HIL test of partitioning, partial-scan veto, FFI and safe-state | `ECU-AD-LID`, `REQ-LID-SAF-002` |
| `HWE` | `HWE-LID-001` Hardware requirements | FPGA/ADAS SoC, TDC/SPAD interface, 1000BASE-T1 MAC, hardware PTP latch, HSM, independent power/clock, IEC 60825-1, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-LID-002` | HW fault injection, laser safety, EMC/power/temperature qualification | `ECU-AD-LID`, `ECU-AD-SF` |
| `SWE.1` | `SWE1-LID-001` Software requirements / SSR | ISO 23150 lidar semantics, capability vector, timestamp-based processing, CRC-32/E2E Profile 5, partial-scan veto, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-LID-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-LID`, `REQ-LID-FUN-003`, `REQ-LID-IF-003` |
| `SWE.2` | `SWE2-LID-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-B partition, sensor-head SEooC behind secured gateway | SWE.2 | Software architectural design | `ITP-LID-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-LID` |
| `SWE.3` | `SWE3-LID-001` Module / detailed design | Laser interlock state machine, bounded TDC range conversion, hardware timestamp latch, scan-completeness check and bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-LID-001` | Module unit test with saturation, partial-scan, timestamp-jump and fault-input vectors | `ECU-AD-LID` |
| `SWE.4` | `SWE4-LID-001` Code-level design | Static ring buffers, bounded loops, explicit initialisation, CRC-32 and timestamp guard before publication, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-LID-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-B guards)*, WCET and memory measurement | `ECU-AD-LID` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-LID-001`..`ATP-LID-006` | `DOM-LID-001`, `SYS1-LID-001` | `REQ-LID-FUN-*`, `REQ-LID-SAF-001`, `REQ-LID-SAF-004`, `REQ-LID-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-LID-001..005` scenarios pass; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-LID-001`..`STP-LID-016` | `SYS2-LID-001`, `HWE-LID-001` | `SYS2-LID-001`, `HWE-LID-001` | `**Status**: Approved` on `HWE` | HIL fault injection passes; FFI, partial-scan veto, timebase and power/thermal/laser budgets verified |
| Integration | `ITP-LID-001`..`ITP-LID-021` | `SWE1-LID-001`, `SWE2-LID-001` | `SWE1-LID-001`, `SWE2-LID-001` | `**Status**: Approved` on `SWE.2` | ISO 23150:2026 schema, `ara::adi::sensoritf` capability vector, CRC-32/E2E/MACsec, UDS/DoIP verified |
| Unit | `UTP-LID-001`..`UTP-LID-002` | `SWE3-LID-001`, `SWE4-LID-001` | `SWE3-LID-001`, `SWE4-LID-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-LID-001` through `UTP-LID-002`):

```mermaid
flowchart LR
  D["DOM-LID-001"] --> S1["SYS1-LID-001"]
  S1 --> S2["SYS2-LID-001"]
  S2 --> H["HWE-LID-001"]
  H --> W1["SWE1-LID-001"]
  W1 --> W2["SWE2-LID-001"]
  W2 --> W3["SWE3-LID-001"]
  W3 --> W4["SWE4-LID-001"]
  A["ATP-LID-001"] -.->|"Verifies"| S1
  ST["STP-LID-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-LID-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-LID-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-LID-LASERCTRL` (`LID-LaserCtrl`) | Eye-safety interlock, laser/APD bias control and optical/thermal health monitoring | ASIL-B | Sensor-head SEooC partition behind G5 secured gateway + Adaptive health service | In: `LaserCmd`, temperature, cover-glass heater state; Out: `FiringEnable`, `LaserHealth`, interlock status |
| `SWC-AD-LID-TDC` (`LID-TDC`) | Bounded TDC range/intensity conversion, saturation and out-of-range rejection | ASIL-B | FPGA / Adaptive ASIL-B partition on `HPC-ADAS` | In: `RawReturnSlice`, `FiringEnable`, signed TDC calibration; Out: `CalibratedPoints`, return-quality flags |
| `SWC-AD-LID-PTPSTAMP` (`LID-PtpStamp`) | 802.1AS hardware timestamp latch, scan-slice timebase and holdover supervision | ASIL-B | Adaptive ASIL-B partition + hardware PTP latch at `ZCU-FL` | In: `gPTP_TimeNs`, holdover flag, PPS; Out: `SliceTimestamp`, `TimebaseValid`, sync error DID |
| `SWC-AD-LID-PACKETISE` (`LID-Packetise`) | ISO 23150 point-cloud packetisation, CRC-32, partial-scan veto and UDS/DID/RID gateway | ASIL-B | Adaptive ASIL-B partition + Classic diagnostics bridge | In: `CalibratedPoints`, `SliceTimestamp`, `LaserHealth`, UDS requests; Out: `PointCloud` DDS, `SensorHealthInformationInterface`, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-LID-FUN-001..003`, `REQ-LID-SAF-002`, `REQ-LID-SAF-004`):

```mermaid
flowchart TD
  A["Laser firing and optical returns with hardware PTP stamp"] --> B{"Laser interlock and calibration bitstream valid?"}
  B -->|"no"| Z["Fail-silent point-cloud veto and U1A16 DTC"]
  B -->|"yes"| C{"Scan slice complete and timestamp valid?"}
  C -->|"no"| Y["Partial-scan veto and set LID_DEGRADED"]
  C -->|"yes"| D["LASERCTRL and TDC bounded range conversion"]
  D --> E{"Saturation, aerosol and thermal quality within bounds?"}
  E -->|"no"| Y
  E -->|"yes"| F["PACKETISE ISO 23150 point cloud and CRC-32"]
  F --> G{"DDS QoS deadline and MACsec healthy?"}
  G -->|"no"| Z
  G -->|"yes"| H["Publish PointCloud and SensorHealthInformationInterface"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-LID-PRF-001`, `REQ-LID-PRF-002`, `REQ-LID-SAF-002`, `STP-LID-008`):

```mermaid
sequenceDiagram
  participant HEAD as "Optical head and TDC"
  participant ZCU as "ZCU-FL and 1000BASE-T1"
  participant ST as "SWC-AD-LID-PTPSTAMP"
  participant PK as "SWC-AD-LID-PACKETISE"
  participant SF as "ECU-AD-SF"
  participant DC as "ECU-AD-DC"
  HEAD->>ZCU: "Raw return slice with hardware capture pulse"
  ZCU->>ST: "802.1AS timebase and slice pulse"
  ST->>PK: "SliceTimestamp and TimebaseValid"
  HEAD->>PK: "CalibratedPoints over 1000BASE-T1"
  PK->>SF: "PointCloud DDS with CRC-32 and QoS deadline"
  PK->>DC: "SensorHealthInformationInterface"
  Note over HEAD,DC: "Fault injection: truncated scan and timestamp jump"
  HEAD-->>PK: "Partial sector returns and 150 ms timeout"
  ST-->>PK: "gPTP holdover expired"
  PK->>SF: "Partial-scan veto and no publication"
  PK->>DC: "LID_DEGRADED and U1A80"
```

Diagram D7 — `ECU-AD-LID` operating state machine (traces `REQ-LID-SAF-002`, `REQ-LID-DIA-001`, `UC-LID-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed bitstream and boot" as BOOT
  state "CALIB_CHECK signed intrinsics and extrinsics" as CALIB
  state "SYNC_LOCK gPTP holdover and laser interlock" as SYNC
  state "ACTIVE_FULL full point cloud publication" as FULL
  state "ACTIVE_DEGRADED aerosol or soiling flags" as DEG
  state "VETO partial scan or timestamp invalid" as VETO
  state "FAIL_SILENT no point-cloud publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "bitstream or signature invalid"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and eye-safety interlock closed"
  FULL --> DEG : "aerosol backscatter or cover-glass soiling"
  DEG --> FULL : "quality recovered for 500 ms assumption"
  FULL --> VETO : "partial scan or timestamp jump"
  DEG --> VETO : "150 ms timeout"
  VETO --> FULL : "complete healthy scan recovered"
  VETO --> SILENT : "repeated veto or laser APD fault"
  FULL --> SILENT : "CRC-32 or thermal fault debounce trip"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 `SWC-AD-LID-LASERCTRL` — Eye-Safety Interlock and Optical Health

**Responsibility:** supervise IEC 60825-1 Class 1 *(assumption)* firing interlocks, laser current, APD/SPAD bias, cover-glass heater and optical window temperature, and publish `FiringEnable` plus laser health. Traces `REQ-LID-FUN-001`, `REQ-LID-SAF-002`, `REQ-LID-ENV-001`, `UTP-LID-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LaserCmd` | in | `ECU-AD-LID` scan scheduler | 10–20 Hz *(illustrative)* | Firing pattern, sector ID, eye-safety mode |
| `OpticalTelemetry` | in | Sensor head | 10 ms *(illustrative)* | mA, V, deg C, window contamination estimate |
| `FiringEnable` | out | `SWC-AD-LID-TDC` | per scan slice | Dual-inverted interlock + reason code |
| `LaserHealth` | out | `SWC-AD-LID-PACKETISE`, `ECU-AD-DC` | 10 ms *(illustrative)* | Class 1 interlock status, APD bias, heater/soiling flags |

Diagram D8 — `LASERCTRL` block architecture:

```mermaid
flowchart LR
  CMD["LaserCmd and OpticalTelemetry"] --> CLASS["Class 1 eye-safety interlock check"]
  CLASS --> BIAS["Laser current and APD bias regulator"]
  BIAS --> THERM["Thermal and window soiling monitor"]
  THERM --> LATCH["Dual-inverted firing enable"]
  LATCH --> OUT["FiringEnable and LaserHealth"]
```

Diagram D9 — `LASERCTRL` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate firing request and optical telemetry"] --> B{"Eye-safety interlock and enclosure closed?"}
  B -->|"no"| Z["Fail-safe disable firing and report U1A82"]
  B -->|"yes"| C{"Laser current, APD bias and temperature in range?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Window heater or soiling fault active?"}
  D -->|"yes"| E["Permit firing if safe, set soiling degradation flag"]
  D -->|"no"| F["Set dual-inverted FiringEnable"]
  E --> F
```

Diagram D10 — `LASERCTRL` sequence:

```mermaid
sequenceDiagram
  participant SCH as "Scan scheduler"
  participant HEAD as "Optical head telemetry"
  participant LC as "LASERCTRL"
  participant TDC as "TDC"
  participant PK as "PACKETISE"
  SCH->>LC: "LaserCmd for next scan slice"
  HEAD->>LC: "Laser current APD bias window temperature"
  LC->>TDC: "FiringEnable dual-inverted"
  LC->>PK: "LaserHealth OK"
  Note over HEAD,PK: "Fault injection: APD bias out of range"
  HEAD-->>LC: "Bias fault and cover-glass icing"
  LC->>TDC: "Disable FiringEnable and report U1A82"
```

**Scheduling / failure modes:** `LID_LaserGuard()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*; dual-inverted interlock; faults `U1A16` LiDAR degraded, `U1A80` timestamp discontinuity (PTP), `U1A81` FPGA/bitstream fault, `U1A82` laser/APD interlock fault (immediate), `U1A83` thermal/soiling exceedance. MISRA C:2025 / CERT C compliant; no heap or recursion.

### 6.2 `SWC-AD-LID-TDC` — Bounded Range and Intensity Conversion

**Responsibility:** convert raw TDC return slices into calibrated range/intensity points using signed calibration constants, rejecting saturated and out-of-range returns with deterministic loop bounds. Traces `REQ-LID-FUN-002`, `REQ-LID-PRF-003`, `REQ-LID-IF-001`, `UTP-LID-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RawReturnSlice` | in | Optical head via `ZCU-FL` | 10–20 Hz *(illustrative)* | TDC ticks, intensity, sector ID; CRC-32 |
| `FiringEnable` | in | `SWC-AD-LID-LASERCTRL` | per scan slice | Dual-inverted interlock |
| `TdcCalibration` | in | `SWC-AD-LID-PACKETISE` | boot + on calibration | Signed range offset, intensity LUT, CRC and version |
| `CalibratedPoints` | out | `SWC-AD-LID-PACKETISE` | 10–20 Hz *(illustrative)* | Range in m, normalized intensity, quality flags |

Diagram D11 — `TDC` block architecture:

```mermaid
flowchart LR
  RAW["RawReturnSlice and FiringEnable"] --> SAT["Saturation and range gate"]
  SAT --> CONV["Fixed-point tick to metres conversion"]
  CAL["Signed TDC calibration and intensity LUT"] --> CONV
  CONV --> QUAL["Return-quality and aerosol filter"]
  QUAL --> OUT["CalibratedPoints publisher"]
```

Diagram D12 — `TDC` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive RawReturnSlice"] --> B{"FiringEnable dual-inverted valid?"}
  B -->|"no"| Z["Discard slice and report U1A82"]
  B -->|"yes"| C{"CRC-32 and slice bound valid?"}
  C -->|"no"| E["Report U1A84 and request partial-scan veto"]
  C -->|"yes"| D["Convert ticks with static cap on returns"]
  D --> G{"Returns saturated or beyond calibrated range?"}
  G -->|"yes"| H["Drop invalid returns and set quality flags"]
  G -->|"no"| I["Publish CalibratedPoints"]
  H --> I
```

Diagram D13 — `TDC` sequence:

```mermaid
sequenceDiagram
  participant HEAD as "Optical head"
  participant LC as "LASERCTRL"
  participant TDC as "TDC"
  participant PK as "PACKETISE"
  HEAD->>LC: "Firing request and telemetry"
  LC->>TDC: "FiringEnable dual-inverted"
  HEAD->>TDC: "RawReturnSlice with CRC-32"
  TDC->>PK: "CalibratedPoints and quality flags"
  Note over HEAD,PK: "Fault injection: saturated return burst"
  HEAD-->>TDC: "Saturated ticks exceeding static cap"
  TDC->>PK: "Truncated points and U1A84 quality flag"
```

**SWE.3 / SWE.4 design rules:** fixed-point tick-to-metre scaling *(assumption)*, static return-array cap *(assumption: <=65536 points per slice)*, bounded loops, explicit initialisation, MISRA C:2025 / CERT C compliance; `LID_TdcConvert()` WCET 3–6 ms *(assumption)*.

### 6.3 `SWC-AD-LID-PTPSTAMP` — Hardware Timebase and Holdover Supervision

**Responsibility:** latch 802.1AS hardware capture timestamps for scan slices, monitor gPTP holdover and BMCA discontinuities, and publish `SliceTimestamp` plus `TimebaseValid`. Traces `REQ-LID-PRF-002`, `REQ-LID-FUN-003`, `REQ-LID-IF-004`, `UTP-LID-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `gPTP_TimeNs` / PPS | in | `ECU-NW-TSYNC` via `ZCU-FL` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover and discontinuity flags |
| `SlicePulse` | in | Optical head | per scan slice | Hardware capture strobe |
| `SliceTimestamp` | out | `SWC-AD-LID-PACKETISE` | per scan slice | 64-bit domain timestamp, quality |
| `TimebaseValid` | out | `SWC-AD-LID-TDC`, `SWC-AD-LID-PACKETISE` | 10 ms *(illustrative)* | Boolean + last gPTP sync error DID |

Diagram D14 — `PTPSTAMP` block architecture:

```mermaid
flowchart LR
  PTP["802.1AS domain time and PPS"] --> BMCA["BMCA and discontinuity monitor"]
  PULSE["Scan slice hardware strobe"] --> LATCH["Hardware timestamp latch"]
  BMCA --> HOLD["Holdover timer 100 ms assumption"]
  LATCH --> VAL["SliceTimestamp and TimebaseValid"]
  HOLD --> VAL
```

Diagram D15 — `PTPSTAMP` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate 802.1AS state and slice strobe"] --> B{"gPTP locked and no phase discontinuity?"}
  B -->|"no"| C{"Holdover within 100 ms assumption?"}
  C -->|"no"| Z["Fail-safe TimebaseValid false and U1A80"]
  C -->|"yes"| D["Latch hardware strobe with holdover flag"]
  B -->|"yes"| D
  D --> E{"Timestamp delta within 1 ms assumption?"}
  E -->|"no"| Z
  E -->|"yes"| F["Publish SliceTimestamp and TimebaseValid"]
```

Diagram D16 — `PTPSTAMP` sequence:

```mermaid
sequenceDiagram
  participant TSYNC as "ECU-NW-TSYNC"
  participant HEAD as "Optical head"
  participant ST as "PTPSTAMP"
  participant PK as "PACKETISE"
  TSYNC->>ST: "802.1AS domain time and PPS"
  HEAD->>ST: "Slice hardware strobe"
  ST->>PK: "SliceTimestamp and TimebaseValid"
  Note over TSYNC,PK: "Fault injection: grandmaster switch and timestamp jump"
  TSYNC-->>ST: "Phase discontinuity and 100 ms holdover expiry"
  ST->>PK: "TimebaseValid false and U1A80"
```

**Calibration / failure modes:** per-modality capture latency and scan-start offset calibrated via `0x31` signed DID; `U1A80` timestamp discontinuity/holdover expiry. Scheduling: `LID_TimeGuard()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*.

### 6.4 `SWC-AD-LID-PACKETISE` — ISO 23150 Packetisation, Partial-Scan Veto and Diagnostics

**Responsibility:** assemble `CalibratedPoints`, `SliceTimestamp` and `LaserHealth` into ISO 23150 point-cloud/feature objects with CRC-32, enforce the partial-scan veto, publish sensor performance/health interfaces and serve UDS diagnostics, signed calibration and A/B rollback. Traces `REQ-LID-DIA-001..004`, `REQ-LID-SAF-002`, `REQ-LID-SEC-002`, `UC-LID-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CalibratedPoints` / `SliceTimestamp` | in | `SWC-AD-LID-TDC`, `SWC-AD-LID-PTPSTAMP` | 10–20 Hz *(illustrative)* | m, domain time, quality flags |
| `PointCloud` | out | `ECU-AD-SF`, `ECU-AD-RC` | 10–20 Hz *(illustrative)* | ISO 23150 DDS, CRC-32, MACsec, QoS deadline |
| `SensorHealthInformationInterface` | out | `ECU-AD-DC` | 10 ms + event *(illustrative)* | ISO 23150-20:2026 health/performance/calibration |
| UDS over DoIP | in/out | Tester, `ECU-SY-OTA`, `ECU-SY-DEM` | event | ISO 14229-1 services, ISO 13400 |

Diagram D17 — `PACKETISE` block architecture:

```mermaid
flowchart LR
  IN["CalibratedPoints and SliceTimestamp"] --> COMP{"Scan completeness and timebase valid?"}
  COMP -->|"no"| VETO["Partial-scan veto and U1A85"]
  COMP -->|"yes"| ISO["ISO 23150 point-cloud and feature formatting"]
  ISO --> CRC["CRC-32 and MACsec DDS publication"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration bitstream and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `PACKETISE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Assemble scan slice"] --> B{"LaserHealth and TimebaseValid OK?"}
  B -->|"no"| Z["Fail-silent veto and U1A16"]
  B -->|"yes"| C{"All sectors received and 150 ms deadline met?"}
  C -->|"no"| Z
  C -->|"yes"| D["Format ISO 23150 object and lidar-specific signals"]
  D --> E{"CRC-32 and signed calibration hash valid?"}
  E -->|"no"| Z
  E -->|"yes"| F["Publish PointCloud and SensorHealthInformationInterface"]
```

Diagram D19 — `PACKETISE` calibration and signed A/B rollback sequence (traces `UC-LID-005`, `REQ-LID-SEC-002`, `REQ-LID-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant PK as "SWC-AD-LID-PACKETISE"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration bitstream and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>PK: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>PK: "0x31 signed TDC intrinsic and vehicle extrinsic calibration"
  PK->>HSM: "Verify signature and checksum"
  HSM-->>PK: "Verification verdict"
  alt "signature valid"
    PK->>NVM: "Commit calibration with monotonic version"
    PK-->>TST: "0x31 positive response"
  else "signature invalid"
    PK->>NVM: "Retain previous valid calibration and bitstream"
    PK->>DEM: "Report U1A86 and security event"
    PK-->>TST: "0x31 negative response"
  end
  OTA->>PK: "0x34 to 0x37 signed A/B image and FPGA bitstream under UN R156 01 series"
  PK->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>PK: "Activate new slot"
  else "hash invalid"
    HSM-->>PK: "Roll back to golden slot and fail-silent"
    PK->>DEM: "Report U1A81"
  end
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| LiDAR degraded / partial-scan veto | Sector completeness and 150 ms timeout | 1 cycle *(illustrative)* | `U1A16` / `U1A85` | `0x19`, `0x22` DID scan completeness, veto publication, set degradation bit |
| Timestamp discontinuity / holdover expiry | gPTP delta >1 ms *(assumption)*, 100 ms holdover | 1 cycle *(illustrative)* | `U1A80` | `0x19`, veto publication, re-evaluate `SYNC_LOCK` |
| FPGA bitstream / boot hash invalid | HSM secure boot and signed bitstream | immediate | `U1A81` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |
| Laser / APD interlock fault | Dual-inverted interlock and bias range | immediate | `U1A82` | `0x19`, disable firing, fail-silent |
| Thermal or cover-glass soiling / icing | Temperature and contamination estimate | 3 cycles *(illustrative)* | `U1A83` | `0x19`, degradation flag, heater request |
| CRC-32 / E2E / saturated return overflow | CRC-32 check, E2E Profile 5, static return cap | 2 cycles *(illustrative)* | `U1A84` | `0x19`, quarantine slice, partial-scan veto |
| Calibration signature invalid | Signed hash compare on `0x31` / boot | immediate | `U1A86` | `0x31` rollback to previous valid calibration, fail-silent |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A16`, `U1A80`–`U1A86` *(assumption)* with status mask and snapshot | `REQ-LID-DIA-001`, `REQ-LID-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Scan completeness, last gPTP sync error, laser/APD health, window temperature/soiling, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-LID-DIA-003`, `REQ-LID-DIA-004`, `REQ-LID-SEC-003` |
| Routine control | UDS `0x31` | TDC range offset, intensity correction, intrinsics and vehicle extrinsics; signed payload, checksum and monotonic version before NvM/FPGA commit | `REQ-LID-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image and FPGA bitstream via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-LID-SEC-002`, `UC-LID-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-LID-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-LID-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the 10–20 Hz point-cloud rate and 150 ms timeout *(illustrative)* within the D3 100–150 ms end-to-end FTTI context *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| Laser firing, optical return and hardware strobe | Sensor head at rim | 0–20 ms *(assumption)* | Eye-safety interlock disables firing on fault |
| `LASERCTRL` interlock and optical health | `SWC-AD-LID-LASERCTRL` | <1 ms *(assumption)* | Dual-inverted firing disable, `U1A82` |
| `TDC` bounded range conversion | `SWC-AD-LID-TDC` | 3–6 ms *(assumption)* | Static return cap, quality flag, `U1A84` |
| `PTPSTAMP` hardware latch and holdover | `SWC-AD-LID-PTPSTAMP` | <1 ms *(assumption)* | `TimebaseValid` false, `U1A80` |
| `PACKETISE` ISO 23150 formatting and CRC-32 | `SWC-AD-LID-PACKETISE` | 2–4 ms *(assumption)* | Partial-scan veto, `U1A16` |
| **Total scan slice closure to DDS publication** | `ECU-AD-LID` | **<=10 ms *(illustrative)* of 50–100 ms scan period** | Preserves margin for `ECU-AD-SF` alignment and fusion |

---

## Reality Cross-Check

- **Virtual/functional vECU nature and G5 sensor SEooC:** `ECU-AD-LID` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors with a **shared** placement: the optical/SPAD/TDC head is a supplier-certified `G5` sensor-rim SEooC, while ISO 23150 packetisation and health services are an `HPC-ADAS` vECU partition. It is **not 22 separate production metal ECUs**, and LiDAR is optional on base trims (`G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)).
- **ISO 23150:2026 series (verified against ISO catalogue):** ISO 23150:2023 (Edition 2) is **withdrawn** and replaced by ISO 23150-1:2026 (general principles), -2:2026 (object-level: potentially moving, road, static and free-space objects), -11/-12/-13/-14/-15:2026 (technology-specific; **-12:2026 is LiDAR-specific**) and -20:2026 (supportive sensor performance, sensor health information, sensor calibration and common sensor input interfaces). Electrical, mechanical and raw-data interfaces are excluded, so 1000BASE-T1 / GMSL2 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds the logical interface as non-platform `ara::com` services; `SWS_ADI_00005` mandates processing by package timestamp, not arrival time, and ADI excludes sensor control, so calibration routes through UDS `0x31`. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **Time-sync reality (`G10`):** the widely cited +/-500 ns over 7 hops at 100 Mb/s figure from AUTOSAR TSN explanation is an **AVB network synchronisation target**, not a guaranteed LiDAR scan-to-camera capture skew. Real association error is dominated by laser firing schedule, scan-start offset, SPAD/TDC latency and camera rolling-shutter skew; the <1 ms cross-modality budget and 100 ms holdover here are *(assumption)* items on the open calibration checklist.
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID. CRC-32 point-cloud integrity and DDS QoS deadline/liveliness are complementary measures; event-based health topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** aerosol backscatter in rain/fog/snow, black low-reflectivity targets, sunlight saturation, cover-glass soiling and partial occlusion are functional insufficiencies with no E/E fault; scenario-based V&V per ISO 34505:2025, degradation flags and ODD restriction complement ASIL-B E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **UN R151 Amd.1 / UN R152 / UN R157 envelopes (G13):** UN R151 Amd.1 defines a BSIS bicycle envelope (5–20 km/h, 0.9–4.25 m lateral, impact position 0–6 m from front-right corner, no signal required beyond 30 m rear / 7 m front) and UN R152 02 series plus Supplement 6 (adopted 2026-06-24, **not yet in force**, para 12.3.3 transitional provision) defines M1/N1 AEBS scope and AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3; UN R157 Rev.1 Revises ALKS MRM (<=4.0 m/s^2 aim, hazard lamps at MRM start, reactivation only after a new engine start/run cycle). These are **consumer context** for `ECU-AD-SF` / `ECU-AD-ADS` / `ECU-AD-BSM`, not LiDAR type-approval limits.
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN, including signed FPGA bitstream integrity *(assumption)*.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-LID` is a sensor-rim SEooC plus `HPC-ADAS` vECU partition whose fault sets health/degradation flags and partial-scan veto rather than sustaining control. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property (G2) requiring diverse redundant sensing and OEM homologation, not a LiDAR-node property.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, range, point-rate, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including ISO 60825-1 laser class confirmation, measured capture skew and OEM HARA.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -12:2026, -20:2026 and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87964.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features (IEEE 802.1AS, AVB +/-500 ns target, Qbv/Qci/CB) and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 157 Rev.1 (ALKS transition demand, MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft (ECE/TRANS/WP.29/2026/84, adopted 2026-06-24, entry into force pending): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R151 Amendment 1 (BSIS bicycle envelope): https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 16750, UN R10, IEC 60825-1 (laser product safety): https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

