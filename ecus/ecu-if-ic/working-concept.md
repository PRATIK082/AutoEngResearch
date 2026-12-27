# ECU-IF-IC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-IF-IC` is the **digital instrument cluster** mapped from `USER-36`. Unlike the QM IVI head unit, its mandatory tell-tales and driver-warning surfaces are rendered by an ASIL-B pre-certified graphics path or on-die **safety island** on `HPC-COCKPIT`, with a direct panel fallback channel that bypasses all QM guests [public production architecture context, D5 web evidence §1.2]. Safety Goal `SG-D5-001` requires the vehicle to present mandatory warnings and AR take-over cues within the allocated FTTI *(illustrative ASIL-B, < 20 ms pending OEM HARA)*.

`ECU-IF-IC` consumes E2E-protected `tell-tale_req`, `veh_speed`, `gear_state`, `mrm_state` and `safe_heartbeat` over the CAN FD safety gateway and SOME/IP with CRC, rolling counter and deadline supervision. QM gauge decoration, trip data and ISO 15118-20 charging-status indicators [R19] come through a **unidirectional vehicle-state bridge** and are never allowed to pre-empt an ASIL-B tell-tale. If E2E verification fails, the cluster holds the last valid tell-tale or applies a defined fail-safe default, drives a direct panel pattern and reports a Dem event; if the QM compositor freezes or GMSL2 link fails, the safety island asserts `DISPLAY_SAFE` directly [domain `SAF-IF-003`].

Freedom from interference (FFI) is the governing architectural constraint: MMU/IOMPU partitioning, budgeted CPU/GPU/memory/Ethernet scheduling and unidirectional state publication prevent a QM guest hang, shared-cache interference or malicious content from violating an ASIL-B tell-tale [R14, Clause 5.4.9, 5.4.10, Clause 6–7]. Initial ASIL-B(B) warning goal decomposes into ASIL-B(B) `SWC-IF-IC-E2E` / `SWC-IF-IC-TELLTALE` / `SWC-IF-IC-FAILSAFE` safety mechanisms and QM(B) decorative HMI; arbitration and the switching logic retain ASIL-B(B) and are **not decomposed** *(illustrative pending OEM HARA and dependent-failure analysis)*.

ISO 15005:2017 governs dialogue priority and timing [R7], ISO 15008:2017 governs luminance, contrast, character dimensions and image stability for dynamic visual information [R8], and ISO 16505:2019/Amd 1:2021 applies when the cluster presents a regulated camera-monitor mirror replacement view [R9]. Non-AUTOSAR QM applications read permitted cluster state only through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation [R5][R6].

Four SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-IC-TELLTALE`, `SWC-IF-IC-E2E`, `SWC-IF-IC-FAILSAFE`) with `SWC-IF-IC-LEGIB` for ISO 15008 / ISO 16505 legibility and mirror-replacement supervision:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-IC-E2E` | E2E CRC/counter/deadline verification, dual-channel plausibility, safe-state selection | Safety island | ASIL-B(B) |
| `SWC-IF-IC-TELLTALE` | Mandatory tell-tale arbitration, priority matrix, gauge and power-safe state presentation | Safety island | ASIL-B(B) (arbitration not decomposed) |
| `SWC-IF-IC-FAILSAFE` | Early-cluster boot order, compositor frame liveness, direct panel fallback, backlight cold-crank supervision | Safety island + direct panel I/O | ASIL-B(B) |
| `SWC-IF-IC-LEGIB` | ISO 15008 legibility/contrast/theme checks, ISO 16505 camera-monitor gate, QM VSS/VISS decoration bridge | Safety-island guard + QM guest | ASIL-B(B) guard / QM(B) decoration |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-IC` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative)* / fail-safe actuator loop | **Not active.** Tell-tale rendering is ASIL-B(B) *(illustrative)*; no propulsion/brake/steer actuator loop in the cluster | `G1` would activate only if an ASIL-D hard real-time tell-tale actuator loop were moved to a dedicated edge ECU *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count → `ZCU` | **Not active.** Cluster panel and backlight are cockpit-local GMSL2; regional I/O stays on `ZCU` rims | Catalogue §6; domain §6 |
| `G3` | Cross-zone fusion, graphics, cloud/PKI, OTA → `HPC` | **PASS — decisive.** Warning fusion, gauge composition and multi-display priority arbitration consolidate on `HPC-COCKPIT` | Domain §1 |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **PASS — decisive.** Safety island with independent supply/clock, direct panel fallback and early boot before QM guests | ISO 26262-9:2018 Clause 6 FFI [R14]; D5 web evidence §1.2 |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU | **Not active.** No certified legacy cluster algorithm is carried forward | Would activate if a certified legacy cluster module were retained *(assumption)* |

```mermaid
flowchart TD
  START["ECU-IF-IC placement assessment"] --> G1{"G1 ASIL-D actuator loop"}
  G1 -- "No ASIL-B tell-tale rendering" --> G2{"G2 regional high-channel I/O"}
  G2 -- "No cockpit-local GMSL2 panel" --> G3{"G3 cross-zone warning fusion"}
  G3 -- "Yes HPC-COCKPIT graphics" --> G4{"G4 independent safety supervisor"}
  G4 -- "Yes safety island and direct panel fallback" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place on HPC-COCKPIT with G3 plus G4"]
  G1 -- "Yes future edge fail-safe loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes legacy certified cluster" --> LEG["Activate G5 dedicated ECU via gateway"]
```

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` safety island partition plus QM decoration guest; `ECU-IF-CDC` provides unidirectional vehicle-state proxy; `HPC-CENTRAL` mediates external channels | Catalogue §6, gates G3+G4 |
| SoC class | Cockpit SoC with on-die ASIL-B-capable safety island, MMU/IOMPU, HSM, hardware graphics path and direct panel/backlight driver *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD, E2E protection, MACsec), `ara::diag` (UDS ISO 14229-1 over DoIP ISO 13400-2, SOVD), `ara::ucm`, `ara::crypto`; safety-island native runnables; gPTP (IEEE 802.1AS) | [R1]–[R6] |
| External interfaces | E2E-protected CAN FD safety gateway (`tell-tale_req`, `veh_speed`, `gear_state`, `mrm_state`); 100/1000BASE-T1 backbone with MACsec and VLAN separation; GMSL2 cluster link (3 Gbps or 6 Gbps forward, 187 Mbps reverse; FEC adds 720 ns at 6 Gbps or 1 440 ns at 3 Gbps [R16]); I2C/GMSL2 backlight control | [R4][R16] |
| Supply voltage | 9–16 V nominal LV critical rail with eFuse independent from QM guest rail; cold-crank dip to 2.8 V for 15 ms before recovery to 6 V *(public ISO 16750-2 cold-crank example, applied as assumption)* | [R17] |
| Electrical power | Safety display partition 5–15 W *(illustrative)* within `HPC-COCKPIT` 25–60 W active and < 0.5 W sleep *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; ASIL-B backlight drivers with redundant circuits and cold-crank diagnostics *(public production practice)* | [R16]/D5 web evidence §1.2 *(illustrative)* |
| EMC / environment | UN R10 07 series vehicle/ESA immunity 20 MHz–6 GHz; warning lamps and driver visibility via indirect vision systems are explicitly immunity-related functions; paragraph 3.1.8 RF statement where radio transmitters are fitted | [R10] *(public test scope)* |
| Timing envelope | Safety tell-tale onset from valid producer packet to panel render < 20 ms *(illustrative; OEM FTTI pending HARA)*; industry benchmark < 16 ms cluster speed update *(secondary benchmark, not normative)*; early cluster cold start < 1 s and < 300 ms kernel-to-application *(public engineering examples, not normative)* | `PERF-IF-001`, `PERF-IF-004`; D5 web evidence §1.2 |
| Safety / FFI allocation | ASIL-B(B) `E2E` + `TELLTALE` + `FAILSAFE` + `LEGIB` guard; QM(B) decoration; ISO 26262-9:2018 Clause 5.4.9(c), 5.4.10, Clauses 6–7 dependent-failure analysis mandatory; arbitration not decomposed | [R14]; *(illustrative pending OEM HARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-IC` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Two-panel cluster, speed/gear/power/charge tell-tales and ISO 15008 legible warnings *(assumption)* | HUD, RSE and premium amplifier disabled *(assumption)*; eCall retained | Reduced GPU budget; single GMSL2 panel *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full multi-view cluster, AR cue bridging, optional camera-monitor mirror view under ISO 16505 *(assumption)* | All 18 D5 functions enabled *(assumption)* | Higher GMSL2 bandwidth and ISO 16505 gaze/image-quality test obligation [R9] |
| `VAR-CVAN-001` (commercial van) | Cluster with larger ISO 15008 font set for cab viewing distance, fleet warning set *(assumption)* | Gesture, HUD and RSE disabled *(assumption)*; eCall retained | Recalibrated character height and contrast margins [R8] |

Variant coding is written only under `0x29` Authentication + `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R2][R12]. A/B image activation is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

---
