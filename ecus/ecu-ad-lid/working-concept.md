# ECU-AD-LID Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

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
