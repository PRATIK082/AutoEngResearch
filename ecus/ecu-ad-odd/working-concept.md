# ECU-AD-ODD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-odd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md).

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-ODD` answers one system question that no single 153-entry ID owns: **is the current vehicle, driver, environment, map and sensor-performance combination still inside the approved ODD, and if not, who forces the transition demand, the AEBS/ADS arbitration and the minimum-risk manoeuvre (MRM)?** It implements an ISO 34503:2023 hierarchical ODD taxonomy instance, monitors ISO 21448:2022 SOTIF triggering conditions (functional insufficiencies with **no E/E fault**), aggregates driver-availability evidence from `ECU-AD-DMS` as *one* input to system-level fallback readiness, asserts the AEBS/ADS mutual-exclusion interlock under UN R152 Supplement 6, and initiates/supervises MRM without ever commanding brake, steer or torque actuators directly.

The three software components are `SWC-ODD-TAXONOMY-EVAL` (ISO 34503 ODD boundary evaluation), `SWC-ODD-SOTIF-TRIGMON` (ISO 21448 SOTIF trigger-condition and sufficiency monitor) and `SWC-ODD-ARBITR-MRM` (AEBS/ADS arbitration, driver-availability escalation and MRM supervision). The last-resort MRM envelope check is mirrored in the independent `SAFETY-ISLAND` supervisor (G1/G4) so that an HPC compute or ODD-vECU failure cannot disable the safe stop.

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | ODD / SOTIF Monitor & Minimum-Risk-Manoeuvre Supervisor vECU | [missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7; §3 boundary rationale |
| Host | `HPC-ADAS` isolated ASIL-D/SIL-3 supervisor partition on [`hpc-adas.md`](./hpc-adas.md), with independent mirrored MRM-authority check on `SAFETY-ISLAND` (`SHARED`) | [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G3/G4 |
| SoC class | Supervisory partition on dual-diverse ADAS SoC class plus lockstep safety MCU on separate power/clock island *(illustrative generic class, not a new silicon BOM)* | [missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 `ara::com` DDS/SOME-IP + SOME/IP-SD, `ara::adi::sensoritf` sensor health, `ara::log`/`ara::diag`, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5 to island, DoIP + UDS ISO 14229-1:2026 (`0x27` + `0x29`) | [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md); [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §2 |
| Safety target | SIL-3 / ASIL-D *(illustrative pending OEM HARA and UN R157 type approval)* for ODD-exit, SOTIF-trigger and MRM-initiation functions; ISO 26262-9:2018 clause 5.4.9 / Table 1 decomposition with `ECU-AD-CTRL` / `ECU-AD-CA`, **plus** ISO 21448:2022 SOTIF argument (ASIL/SIL is not a substitute for SOTIF) | ISO 26262-3:2018; ISO 26262-9:2018; ISO 21448:2022; UN R157 Rev.1 |
| Security target | CAL 3 *(assumption pending OEM TARA)*; signed ODD catalogue and signed SOTIF parameter set, UN R155 CSMS prerequisite for UN R157, UN R156 01 series (in force 2026-06-04) for ODD-catalogue updates | ISO/SAE 21434:2021; UN R155 [2025/5]; UN R156 01 series |
| Placement | `HPC` primary supervisor with `SHARED` independent island fallback mirror; governing gates **G3 + G4 + G1**, sensor and HMI boundaries at **G2 + G5** | [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) |
| Power / thermal | Independent KL30 island branch *(assumption)* 10 s hold-up; `HPC-ADAS` board *(illustrative)* 250 W peak / 45 W cruise, island 8 W peak / 3 W cruise; thermal derate sheds QM inference first, never island MRM or ODD-exit path | ISO 16750-1:2023; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 |
| Timing envelope | ODD taxonomy cycle *(assumption)* 10 ms, SOTIF trigger monitor *(assumption)* 20 ms, arbitration/MRM initiation *(assumption)* 10 ms, sensor-to-motion-request FTTI *(illustrative)* 100–150 ms with ASIL-D island sub-chain <20 ms *(illustrative)*; MRM earliest **10 s** after transition-demand start *(sourced: UN R157 00-series text, subject to applicable 01-series clause)*; MRM deceleration aim **<=4.0 m/s^2** *(sourced: UN R157 Rev.1)* | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3, §1.3; UN R157 Rev.1 |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-ODD` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **Yes for the independent MRM mirror and interlock enforcement** | `ECU-AD-CTRL` / `ECU-AD-CA` on `SAFETY-ISLAND` own final envelope check, E2E Profile 5 CAN FD and independent safe stop; `ECU-AD-ODD` never writes to actuator drivers |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for `ECU-AD-ODD`; yes for rim capture | `ZCU-FL/FR/RL/RR` terminate GMSL2/FPD-Link, USS and corner radar and attach hardware capture timestamps consumed via ISO 23150-20 health |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | System-level ODD boundary evaluation, SOTIF trigger aggregation and AEBS/ADS arbitration run as a partitioned vECU on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes — defining gate for L3 supervision** | `SHARED` split between primary supervisor partition and `SAFETY-ISLAND` mirror; exact ASIL decomposition tuple pending OEM HARA and DFA |
| **G5** | Certified supplier black-box algorithm retained? | **Yes at map, DMS and sensor SEooC boundaries** | [`ECU-AD-MAP`](./ecu-ad-map.md), [`ECU-AD-DMS`](./ecu-ad-dms.md) and sensor front-ends remain SEooC behind documented assumptions of use and ISO 23150 logical interfaces; DMS alone is **never** the ASIL-D fallback proof (G12) |

### 1.2 Variant Applicability

| Variant | `ECU-AD-ODD` content | Homologation / gate implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | L2+ ODD/degradation flags only; MRM supervisor and AEBS/ADS interlock inhibited by signed variant manifest | G3 + G1; no ALKS or L3 claim |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Full UN R157 Rev.1 ALKS ODD taxonomy instance, SOTIF trigger catalogue, driver-availability escalation and MRM supervision | G3 + G4 + G1; UN R157 Rev.1 / UN R155 / UN R156 prerequisites; market-specific ODD bounds |
| `VAR-CVAN-001` *(assumption: commercial van)* | ALKS disabled; reduced-speed ODD and SOTIF monitor support L2+ fail-silent ADAS only | G3 + G1; load-aware SOTIF calibration *(assumption)* |

### 1.3 Supervisor Boundary vs Adjacent vECUs

| Neighbour | Owns | `ECU-AD-ODD` relationship |
|---|---|---|
| [`ECU-AD-ADS`](./ecu-ad-ads.md) | Dual-diverse perception/planning channels, diversity comparator and high-level ADS mode | `ECU-AD-ODD` consumes `DiversityVerdict` and `ODDStatus`, and is the **regulatory ODD/SOTIF/MRM arbitration owner**; boundary must be frozen in `SYS2-ODD-001` to avoid duplicate ODD logic |
| [`ECU-AD-MAP`](./ecu-ad-map.md) | Pose, HD map tile version, road attribute and map-staleness status | Supplies map attributes and tile age; `ECU-AD-ODD` decides whether staleness is an ODD-exit trigger (G8) |
| [`ECU-AD-DMS`](./ecu-ad-dms.md) | Driver gaze/head pose and attention score, typically QM/ASIL-B *(illustrative)* | One input to system-level fallback readiness; `ECU-AD-ODD` combines it with ADS health, environment and HMI acknowledgement (G12) |
| [`ECU-AD-CA`](./ecu-ad-ca.md) / [`ECU-AD-DC`](./ecu-ad-dc.md) | AEBS decision, ADAS mode arbitration, sensor health aggregation | `ECU-AD-ODD` emits `AdsActiveInterlock` for UN R152 Supp. 6 mutual exclusion and receives `SensorHealth` / `ModeStatus` |
| [`ECU-AD-CTRL`](./ecu-ad-ctrl.md) | `SAFETY-ISLAND` request firewall, independent envelope check, MRM actuator commands | `ECU-AD-ODD` issues `MRMRequest` and `TransitionDemand`; island executes and mirrors the safe-stop check |

---
