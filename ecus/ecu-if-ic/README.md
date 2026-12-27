# ECU-IF-IC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

# ECU-IF-IC — Digital Instrument Cluster ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-IF-IC` — Digital Instrument Cluster ECU (`USER-36`) · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host / SoC class / Stack / Safety / Placement:** `HPC-COCKPIT` safety island · Cockpit SoC + safety island *(illustrative)* · SOME/IP, CAN FD gateway, E2E, GMSL2, AUTOSAR AP R24-11 VSS/VISS boundary · ASIL-B tell-tales *(illustrative pending OEM HARA; SG-D5-001)* · HPC (`G3+G4`)  
**Input provenance:** `USER-36` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · `DERIVED` from [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md)  
**Baseline:** [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; all unsourced numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard. Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-IC-01` | IG_ON / KL30 wake; cold start | `FAILSAFE`, `E2E`, `ECU-EN-PWR` | Safety island and early tell-tale surface ready before any QM guest surface is visible *(assumption order; < 1 s public benchmark)* | `REQ-IF-IC-P02`, `REQ-IF-IC-S03` |
| `UC-IF-IC-02` | ADAS take-over request / MRM state | `E2E`, `TELLTALE`, `ECU-IF-HUD`, `ECU-IF-AUD`, `HPC-ADAS` | E2E-valid tell-tale presented within FTTI *(illustrative 20 ms)* with chime request and QM decoration suppression | `REQ-IF-IC-F01`, `REQ-IF-IC-S01` |
| `UC-IF-IC-03` | E2E CRC/counter/deadline fault on `tell-tale_req` | `E2E`, `TELLTALE`, `ECU-SY-DEM` | Hold last valid tell-tale or defined fail-safe default; `B1291` / `U0100` with gPTP snapshot | `REQ-IF-IC-S02`, `REQ-IF-IC-D01` |
| `UC-IF-IC-04` | QM compositor black screen or GMSL2 link-cut | `FAILSAFE`, `TELLTALE`, `ECU-IF-DISP`, `ECU-IF-AUD` | Safety island drives direct fail-safe panel pattern plus chime request; QM guests quarantined until frame-liveness recovery | `REQ-IF-IC-F03`, `REQ-IF-IC-S03` |
| `UC-IF-IC-05` | ISO 15008 legibility or ISO 16505 mirror-view check | `LEGIB`, `TELLTALE`, `ECU-IF-DISP` | Safe theme fallback on contrast/luminance/stability regression; camera-monitor view inhibited unless ISO 16505 conditions satisfied | `REQ-IF-IC-S04`, `REQ-IF-IC-V01` |
| `UC-IF-IC-06` | Cold-crank dip or junction-temperature rise | `FAILSAFE`, `ECU-EN-TSUP`, `ECU-IF-CDC` | Shed RSE → amplifier → Wi-Fi → centre-display dimming while retaining cluster tell-tales, eCall and key wake | `REQ-IF-IC-E02`, `REQ-IF-IC-E03` |
| `UC-IF-IC-07` | Workshop diagnostic or forensic retrieval | `LEGIB`, `ECU-NW-DIAG`, `ECU-SY-DEM`, `ECU-SY-SOC` | `0x29` + `0x22`/`0x19` read over DoIP/SOVD; `0x85` never masks ASIL-B tell-tale events; RXSWIN DID read | `REQ-IF-IC-D02`, `REQ-IF-IC-D03` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-IC-F01` | Functional | Present E2E-valid mandatory tell-tales (`tell-tale_req`, `gear_state`, `mrm_state`) with strict priority arbitration; QM decoration and ISO 15118-20 charge indicators [R19] shall never pre-empt a safety surface | `FR-IF-001`, `SAF-IF-001`; ISO 15005 dialogue priority [R7] | ATP HIL warning-matrix and priority-contention test | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-ICU` |
| `REQ-IF-IC-F02` | Functional | Render speed, gear, range and power-mode gauges from E2E-protected vehicle state with defined fail-safe default on invalid input | `IF-IF-002`, `SAF-IF-002` | ATP gauge golden-vector and invalid-input test | `ECU-IF-IC`, `ECU-IF-CDC` |
| `REQ-IF-IC-F03` | Functional | Expose a direct panel fallback channel bypassing QM guests when compositor liveness or GMSL2 link fails, and request an acoustic warning from `ECU-IF-AUD` | `SAF-IF-003`, `IF-IF-003` | ATP compositor-hang and link-cut fallback test | `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-IF-AUD` |
| `REQ-IF-IC-F04` | Functional | Enforce ISO 15008 legibility (luminance, contrast, colour combination, character dimensions, image stability) [R8] and ISO 16505 conditions when a camera-monitor mirror view is presented [R9] | ISO 15008:2017 [R8], ISO 16505:2019/Amd 1:2021 [R9] | ATP legibility review and ISO 16505 image-quality/gaze test | `ECU-IF-IC`, `ECU-IF-DISP` |
| `REQ-IF-IC-P01` | Performance / timing | Safety tell-tale onset from valid producer packet to panel render shall be below 20 ms *(illustrative)* and within OEM FTTI *(assumption)* | `PERF-IF-001` *(illustrative)* | STP worst-case CPU/GPU-load HIL latency measurement | `ECU-IF-IC`, `HPC-ADAS` |
| `REQ-IF-IC-P02` | Performance / timing | Safety island and direct tell-tale path shall be ready before any QM guest surface is visible during boot *(assumption)*; < 1 s cold-start target is a public engineering benchmark *(not normative)* | `PERF-IF-004`; D5 web evidence §1.2 *(secondary benchmark)* | STP boot-order trace with delayed QM guest | `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-SY-BOOT` |
| `REQ-IF-IC-P03` | Performance / timing | Cluster speed-update path budget < 16 ms *(secondary industry benchmark, not normative)*; GMSL2 link FEC term 720 ns at 6 Gbps or 1 440 ns at 3 Gbps [R16] | D5 web evidence §1.2; [R16] | STP link-level and end-to-end timing bench | `ECU-IF-IC`, `ECU-IF-DISP` |
| `REQ-IF-IC-S01` | Safety | Safety Goal `SG-D5-001`: the vehicle shall present mandatory warnings and AR take-over cues within the allocated FTTI *(illustrative ASIL-B(B), < 20 ms)* | ISO 26262:2018 HARA allocation *(illustrative)*; `SAF-IF-001` | ATP+FTA/FTA-derived HIL fault-injection campaign | `ECU-IF-IC`, `ECU-IF-HUD`, `HPC-ADAS` |
| `REQ-IF-IC-S02` | Safety | Every `tell-tale_req`, `ar_overlay` and `mrm_state` packet shall carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall hold last valid tell-tale or a defined fail-safe default and report a Dem event | `SAF-IF-002`; ISO 26262 Part 6 E2E practice [R14] *(illustrative)* | STP CRC/counter/deadline fault injection on CAN FD and SOME/IP | `ECU-IF-IC`, `ECU-IF-CDC`, `HPC-ADAS` |
| `REQ-IF-IC-S03` | Safety | MMU/IOMPU isolation, budgeted CPU/GPU/memory/Ethernet scheduling and unidirectional vehicle-state bridge shall demonstrate FFI between QM guests and the ASIL-B safety island; dependent-failure analysis is mandatory | `SAF-IF-004`; ISO 26262-9:2018 Clause 5.4.9, 5.4.10, Clauses 6–7 [R14] | STP resource-starvation and DMA/IOMPU violation campaign | `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-IF-ICU` |
| `REQ-IF-IC-S04` | Safety | On ISO 15008 contrast/luminance/stability regression or ISO 16505 mirror-view prerequisite loss, apply safe theme fallback and inhibit the non-compliant view while retaining all mandatory tell-tales | [R8][R9]; ISO 21448:2022 SOTIF [R15] *(assumption)* | STP legibility fault injection and end-of-line optical check | `ECU-IF-IC`, `ECU-IF-DISP` |
| `REQ-IF-IC-SEC01` | Security | Non-AUTOSAR QM cluster decoration apps shall access permitted vehicle/tell-tale state only via the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation and security-event reporting | `SEC-IF-006`; [R5][R6]; UN R155 [R11] | STP unauthorised VISS path/role test and audit-log check | `ECU-IF-IC`, `ECU-IF-ICU`, `ECU-SY-SOC` |
| `REQ-IF-IC-SEC02` | Security | Backbone traffic shall be MACsec protected and VLAN separated; QM guests shall have no write path to the ASIL-B tell-tale arbitration or direct panel fallback channel | `SEC-IF-002`; [R4][R6]; ISO/SAE 21434 [R13] | STP rogue SOME/IP-SD injection and guest-pivot test | `ECU-IF-IC`, `ECU-NW-FW`, `ECU-SY-SEC` |
| `REQ-IF-IC-SEC03` | Security | Diagnostic writes and routine control shall require `0x29` Authentication; gPTP-stamped security events shall be forwarded to `ECU-SY-SOC` | `SEC-IF-005`; [R2]; UN R155 [R11] | STP auth-bypass and audit-integrity test | `ECU-IF-IC`, `ECU-SY-DEM`, `ECU-SY-SOC` |
| `REQ-IF-IC-D01` | Diagnostics | Expose UDS ISO 14229-1 services via per-SoftwareCluster diagnostic server over DoIP ISO 13400-2 and SOVD; latch `B1291`, `B1342`, `U0100` *(illustrative OEM assignments)* with gPTP-stamped `power_mode`, `veh_speed` and `tell_tale_state` snapshots | `DIAG-IF-001`–`DIAG-IF-003`; [R2] | ITP+STP DTC injection, snapshot and ageing test | `ECU-IF-IC`, `ECU-SY-DEM`, `ECU-NW-DIAG` |
| `REQ-IF-IC-D02` | Diagnostics | Distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026; require `0x29` before `0x2E` tell-tale coding and `0x31` display-liveness routine; `0x85` shall never suppress ASIL-B tell-tale events | `DIAG-IF-004`; [R2] | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-IC`, `ECU-SY-DCM` |
| `REQ-IF-IC-D03` | Diagnostics | Read VIN `F190`, software version `F195`, backlight/partition state DID and RXSWIN plus integrity-validation-data via OBD/DoIP/UDS | `DIAG-IF-003`; UN R156 para 7.2.1.2.2 [R12] | STP DID readback and RXSWIN integrity check | `ECU-IF-IC`, `ECU-SY-OTA` |
| `REQ-IF-IC-V01` | Configuration / variant | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select panel count, tell-tale set, ISO 15008 font/contrast profile and ISO 16505 mirror-view enablement *(assumption)* | `VAR-IF-001`–`VAR-IF-003`; [R8][R9] | ATP variant-matrix BOM and legibility audit | `ECU-IF-IC`, `ECU-IF-DISP` |
| `REQ-IF-IC-V02` | Configuration / variant | Variant coding shall be written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; [R2][R12] | STP unauthorised-write rejection and power-cut-during-write test | `ECU-IF-IC`, `ECU-SY-DEM` |
| `REQ-IF-IC-V03` | Configuration / variant | A/B cluster software activation shall roll back to the last verified image on interrupted flash or failed verified boot while preserving the tell-tale safe state | UN R156 para 7.2.2.1 [R12]; [R3] | STP interrupted-update, rollback and boot-verification test | `ECU-IF-IC`, `ECU-SY-UCM`, `ECU-SY-BOOT` |
| `REQ-IF-IC-I01` | Interface | Safety HMI signals (`tell-tale_req`, `ar_overlay`, `mrm_state`, `safe_heartbeat`) shall travel over E2E-protected CAN FD gateway or direct safety-island I/O with CRC, rolling counter and deadline; GMSL2 carries the display with link CRC and frame-liveness [R16] | `IF-IF-002`; [R16] | ITP bus-level E2E and GMSL2 link-loss test | `ECU-IF-IC`, `ECU-IF-CDC`, `ECU-IF-DISP` |
| `REQ-IF-IC-I02` | Interface | Compositor-to-safety-island arbitration shall expose `surface_prio`, `frame_live` and `gmsl2_link_state` with an explicit direct-panel fallback channel bypassing QM guests | `IF-IF-003` *(illustrative profile)* | ITP fallback-channel isolation test | `ECU-IF-IC`, `ECU-IF-DISP` |
| `REQ-IF-IC-I03` | Interface | Physical units shall be `km/h` for `veh_speed`, `degC` for `amp_temp`, `ms` for `tell_tale_onset` and big-endian encoding for multi-byte SOME/IP payloads *(assumption dictionary)* | `IF-IF-005` *(assumption)* | ITP signal-unit and byte-order golden-vector test | All D5 cluster peers |
| `REQ-IF-IC-E01` | Environmental / EMC / power | Cluster tell-tale path shall meet UN R10 07-series immunity 20 MHz–6 GHz with no degradation of warning lamps or indirect-vision functions; paragraph 3.1.8 RF statement applies where radio transmitters are fitted | [R10] *(public immunity-related-function scope)* | STP ALSE/BCI 20 MHz–6 GHz with active tell-tale monitoring | `ECU-IF-IC`, `ECU-IF-DISP` |
| `REQ-IF-IC-E02` | Environmental / EMC / power | Junction limit 105 degC *(illustrative)* and ambient -40 to +85 degC *(assumption)* shall be enforced by on-die sensors and eFuse coordination; ASIL-B backlight drivers with redundant circuits shall stay flicker-free during cold crank to 2.8 V / 15 ms *(public example)* | `ENV-IF-003`; [R17] | STP thermal-chamber derate and cold-crank optical test | `ECU-IF-IC`, `ECU-EN-TSUP` |
| `REQ-IF-IC-E03` | Environmental / EMC / power | Safety display partition 5–15 W *(illustrative)*; under low-voltage load shedding retain cluster safety surfaces, eCall and digital-key wake last *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` *(illustrative / assumption)* | STP quiescent-current and eFuse shed-sequence test | `ECU-IF-IC`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Every artifact carries `**Status**: Approved` as the target design-baseline gate; `**Implements**:` directives bind implementation tasks to requirement IDs (plain-code tooling: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact | Paired test artifact | Implements | Status | Evidence / acceptance |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-IC-001` domain cluster allocation | `ATP-IF-IC-DOM-001` | `**Implements**: FR-IF-001, SAF-IF-001, PERF-IF-001` | `**Status**: Approved` | Domain §3 and §6 trace review |
| `SYS.1` | `SYS1-IF-IC-002` vehicle warning presentation and SG-D5-001 | `ATP-IF-IC-SYS1-002` | `**Implements**: REQ-IF-IC-F01, REQ-IF-IC-S01` | `**Status**: Approved` | HIL warning matrix and ISO 15005 compliance [R7] |
| `HAZ` | `HAZ-IF-IC-009` ASIL-B(B) tell-tale loss / FFI hazard *(illustrative)* | `STP-IF-IC-HAZ-009` | `**Implements**: REQ-IF-IC-S01, REQ-IF-IC-S02, REQ-IF-IC-S03` | `**Status**: Approved` | FTA, FFI and dependent-failure evidence [R14] |
| `SYS.2` | `SYS2-IF-IC-003` partition, E2E profile and fallback channel | `STP-IF-IC-SYS2-003` | `**Implements**: REQ-IF-IC-I01, REQ-IF-IC-I02, REQ-IF-IC-F03` | `**Status**: Approved` | Interface contract and isolation review [R16] |
| `HWE` | `HWE-IF-IC-004` safety island, GMSL2 link, ASIL-B backlight, eFuse | `STP-IF-IC-HWE-004` | `**Implements**: REQ-IF-IC-E01, REQ-IF-IC-E02, REQ-IF-IC-E03` | `**Status**: Approved` | UN R10 07 immunity, thermal and cold-crank bench [R10][R17] |
| `SWE.1` | `SWE1-IF-IC-005` software requirements per SWC | `ATP-IF-IC-SWE1-005` | `**Implements**: REQ-IF-IC-F01..F04, REQ-IF-IC-D01..D03` | `**Status**: Approved` | Requirements review and bidirectional trace |
| `SWE.2` | `SWE2-IF-IC-006` SWC architecture and dynamic behaviour | `ITP-IF-IC-SWE2-006` | `**Implements**: REQ-IF-IC-P01..P03, REQ-IF-IC-SEC01..SEC03` | `**Status**: Approved` | vECU integration and FFI stress bench |
| `SWE.3` | `SWE3-IF-IC-007` detailed design, E2E runnable and dual-inverted storage | `UTP-IF-IC-SWE3-007` | `**Implements**: REQ-IF-IC-S02, REQ-IF-IC-S03, REQ-IF-IC-V03` | `**Status**: Approved` | Unit test, MISRA/CERT review and MC/DC for ASIL-B(B) |
| `SWE.4` | `SWE4-IF-IC-008` unit verification and code metrics | `UTP-IF-IC-SWE4-008` | `**Implements**: REQ-IF-IC-I03, REQ-IF-IC-D02` | `**Status**: Approved` | Unit coverage and static-analysis report |

```mermaid
flowchart LR
  DOM["DOM-IF-IC-001 with ATP-IF-IC-DOM-001"] --> SYS1["SYS.1 SYS1-IF-IC-002 with ATP-IF-IC-SYS1-002"]
  SYS1 --> SYS2["SYS.2 SYS2-IF-IC-003 with STP-IF-IC-SYS2-003"]
  SYS1 --> HAZ["HAZ HAZ-IF-IC-009 with STP-IF-IC-HAZ-009"]
  SYS2 --> HWE["HWE HWE-IF-IC-004 with STP-IF-IC-HWE-004"]
  SYS2 --> SWE1["SWE.1 SWE1-IF-IC-005 with ATP-IF-IC-SWE1-005"]
  HAZ --> SWE1
  SWE1 --> SWE2["SWE.2 SWE2-IF-IC-006 with ITP-IF-IC-SWE2-006"]
  SWE2 --> SWE3["SWE.3 SWE3-IF-IC-007 with UTP-IF-IC-SWE3-007"]
  SWE3 --> SWE4["SWE.4 SWE4-IF-IC-008 with UTP-IF-IC-SWE4-008"]
  HWE --> TRACE["Bidirectional traceability matrix and safety assessment"]
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  CDC["ECU-IF-CDC E2E vehicle-state proxy"] --> E2E["SWC-IF-IC-E2E verification"]
  ADAS["HPC-ADAS tell-tale and mrm_state"] --> E2E
  E2E --> TEL["SWC-IF-IC-TELLTALE arbitration"]
  TEL --> LEG["SWC-IF-IC-LEGIB ISO 15008 and 16505 guard"]
  LEG --> GMSL["GMSL2 cluster panel and backlight"]
  FS["SWC-IF-IC-FAILSAFE direct panel fallback"] --> GMSL
  FS --> AUD["ECU-IF-AUD chime request"]
  DISP["ECU-IF-DISP compositor frame_live"] --> FS
  TEL --> DEM["ECU-SY-DEM diagnostics"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-IC-E2E` | CRC/counter/deadline verification, dual-channel plausibility, safe-state selection | ASIL-B(B) | 10 ms / event | `R_CrcCounter`, `R_DeadlineMon`, `R_SafeSelect` |
| `SWC-IF-IC-TELLTALE` | Priority arbitration, dual-inverted tell-tale storage, gauge presentation | ASIL-B(B) (arbitration not decomposed) | 10 ms / event | `R_PrioArb`, `R_DualStore`, `R_TellTaleRender` |
| `SWC-IF-IC-FAILSAFE` | Early boot order, frame liveness, direct panel fallback, backlight cold-crank guard | ASIL-B(B) | 10 ms supervisor | `R_BootOrder`, `R_FrameLive`, `R_DirectPanel` |
| `SWC-IF-IC-LEGIB` | ISO 15008 legibility supervision, ISO 16505 camera-monitor gate, QM VSS/VISS bridge | ASIL-B(B) guard / QM(B) decoration | 20 ms / event | `R_LegibilityCheck`, `R_MirrorGate`, `R_VissBridge` |

```mermaid
stateDiagram-v2
  [*] --> IC_RESET
  IC_RESET --> IC_EARLY_TELLTALE: Verified boot and independent supply stable
  IC_EARLY_TELLTALE --> IC_NOMINAL: E2E vehicle state and GMSL2 frame_live valid
  IC_NOMINAL --> IC_WARNING: Valid ASIL-B(B) tell-tale or mrm_state active
  IC_WARNING --> IC_NOMINAL: Warning cleared and debounced
  IC_NOMINAL --> IC_E2E_HOLD: CRC counter or deadline failure
  IC_E2E_HOLD --> IC_NOMINAL: Valid E2E stream restored
  IC_E2E_HOLD --> IC_DISPLAY_SAFE: Hold timeout or multiple channel loss
  IC_NOMINAL --> IC_DISPLAY_SAFE: Compositor hang or GMSL2 link-cut
  IC_DISPLAY_SAFE --> IC_EARLY_TELLTALE: Direct panel acknowledged and fault debounced
  IC_NOMINAL --> IC_LEGIB_FALLBACK: ISO 15008 or ISO 16505 condition lost
  IC_LEGIB_FALLBACK --> IC_NOMINAL: Compliant theme and prerequisites restored
```

---

## 5. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 5.1 `SWC-IF-IC-E2E` — E2E Verification and Safe-State Selection

**Block architecture (Diagram D1).** Traces `REQ-IF-IC-S01`, `REQ-IF-IC-S02`, `REQ-IF-IC-I01`. Every `tell-tale_req` / `mrm_state` / `veh_speed` frame is checked for CRC, rolling counter and deadline; dual-channel plausibility is applied where redundant producers exist *(assumption)*. Invalid frames select a defined fail-safe state and emit a Dem event rather than propagating stale unchecked data to rendering.

```mermaid
flowchart LR
  CAN["CAN FD safety gateway frames"] --> CC["R_CrcCounter verify"]
  SOME["SOME/IP E2E events"] --> CC
  CC --> DL["R_DeadlineMon alive and timeout"]
  DL --> PL["Dual-channel plausibility check"]
  PL --> SS["R_SafeSelect hold last valid or defined default"]
  SS --> TEL["SWC-IF-IC-TELLTALE"]
  SS --> DEM["ECU-SY-DEM B1291 and U0100"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-IC-03`, `REQ-IF-IC-S02`.

```mermaid
flowchart TD
  RX["Producer packet received"] --> CRC{"CRC valid"}
  CRC -- "No" --> FS["R_SafeSelect fail-safe tell-tale default"]
  CRC -- "Yes" --> CNT{"Rolling counter contiguous"}
  CNT -- "No" --> FS
  CNT -- "Yes" --> DL{"Within deadline and plausible"}
  DL -- "No" --> FS
  DL -- "Yes" --> OK["Forward E2E-valid packet to TELLTALE"]
  FS --> HOLD["Hold last valid tell-tale or safe default"]
  HOLD --> DEM["Latch B1291 with gPTP snapshot"]
```

**Sequence diagram (Diagram D3).** E2E corruption, fail-safe hold and recovery (traces `UC-IF-IC-03`, `REQ-IF-IC-D01`).

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant E2E as "SWC-IF-IC-E2E"
  participant TEL as "SWC-IF-IC-TELLTALE"
  participant DEM as "ECU-SY-DEM"
  ADAS->>E2E: tell-tale_req with CRC and counter 7
  E2E->>TEL: Valid packet forwarded
  ADAS--xE2E: Counter jumps to 10 and CRC mismatch
  E2E->>E2E: R_SafeSelect fail-safe hold
  E2E->>TEL: Hold last valid tell-tale or safe default
  E2E->>DEM: Latch B1291 with power_mode snapshot
  ADAS->>E2E: Valid packet counter 8 after debounce
  E2E->>TEL: Clear E2E fault and resume arbitration
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_CrcCounter` + `R_SafeSelect`).** Bounded counter delta, explicit fail-safe branch, no wraparound underflow:

```c
#include <stdint.h>
#include <stdbool.h>

#define IC_E2E_OK      0U
#define IC_E2E_FAILSAFE 1U
#define IC_MAX_DELTA   3U   /* illustrative lost-frame tolerance */

uint8_t Ic_E2EVerify(uint8_t computed_crc, uint8_t rx_crc,
                     uint8_t rx_counter, uint8_t last_counter,
                     bool deadline_ok, bool *hold_last_valid)
{
    uint8_t delta;
    uint8_t rc = IC_E2E_FAILSAFE;
    if (hold_last_valid == NULL) {
        return IC_E2E_FAILSAFE;
    }
    delta = (uint8_t)((rx_counter - last_counter) & 0x0FU); /* 4-bit counter */
    if ((computed_crc == rx_crc) && (deadline_ok == true) &&
        (delta >= 1U) && (delta <= IC_MAX_DELTA)) {
        *hold_last_valid = false;
        rc = IC_E2E_OK;
    } else {
        *hold_last_valid = true;   /* fail-safe: hold last valid or safe default */
        rc = IC_E2E_FAILSAFE;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TellTaleReq` | In | `tell-tale_req`, `mrm_state`, `ar_overlay` | Enum + struct | Event / 10 ms | CRC-8 / 4-bit counter / deadline *(illustrative)* |
| `CH_VehState` | In | `veh_speed`, `gear_state` from `ECU-IF-CDC` | km/h, enum | 20 ms | E2E + plausibility |
| `CH_ValidFrame` | Out | E2E-valid tell-tale set | Bitfield | 10 ms | Internal ASIL-B(B) protected interface |
| `CH_E2EFault` | Out | `e2e_lost` to `TELLTALE`, `FAILSAFE`, `DEM` | Bool + enum | Event | Dual-inverted storage |

**Scheduling and calibration.** 10 ms cyclic / event *(illustrative)*, ≤ 1 ms WCET *(illustrative)* on safety island isolated core. Calibration: CRC-8 / 4-bit counter *(illustrative)*, lost-frame tolerance ≤ 3 *(illustrative)*, deadline 50 ms *(illustrative)*, fault debounce 2 consecutive cycles *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| CRC mismatch or counter jump | `R_CrcCounter` | Hold last valid tell-tale or fail-safe default | `B1291`, `U0100` | `0x19` snapshot; `0x85` denied for tell-tale events |
| Producer deadline expiry | `R_DeadlineMon` | Assert `e2e_lost`; `FAILSAFE` direct panel if persistent | `U0100`, `U3000` | `0x22` DID `F195`; `0x31` E2E loopback routine |
| Dual-channel disagreement | Plausibility comparator | Select safer state; report Dem event | `B1342` | `0x19` occurrence counter; IdsM event |

### 5.2 `SWC-IF-IC-TELLTALE` — Priority Arbitration and Mandatory Presentation

**Block architecture (Diagram D4).** Traces `REQ-IF-IC-F01`, `REQ-IF-IC-S01`, `REQ-IF-IC-S03`. Priority arbitration is ASIL-B(B) and **not decomposed** [R14]. Mandatory tell-tale state is stored as dual-inverted words in safety-island SRAM and checked before every render; QM decoration is composited only after safety surfaces have been granted their layer [domain `SEC-IF-006`].

```mermaid
flowchart LR
  VALID["SWC-IF-IC-E2E valid frames"] --> PA["R_PrioArb ISO 15005 priority matrix"]
  CHIME["ECU-IF-AUD ducking request"] --> PA
  PA --> DS["R_DualStore dual-inverted tell-tale state"]
  DS --> RR["R_TellTaleRender safety island graphics"]
  QM["QM decoration via VSS VISS"] --> GATE["QM layer gate"]
  GATE --> RR
  RR --> LEG["SWC-IF-IC-LEGIB"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-IC-02`, `REQ-IF-IC-F01`, ISO 15005 [R7].

```mermaid
flowchart TD
  EV["Tell-tale or decoration request"] --> SAF{"Mandatory ASIL-B(B) tell-tale active"}
  SAF -- "Yes" --> SUP["Suppress QM decoration and request chime ducking"]
  SAF -- "No" --> PRIO{"Priority conflict between warnings"}
  PRIO -- "Yes" --> HIGH["Select highest safety priority and retain others in queue"]
  PRIO -- "No" --> LEG{"ISO 15008 and ISO 16505 prerequisites OK"}
  LEG -- "No" --> FS["Safe theme fallback and inhibit non-compliant view"]
  LEG -- "Yes" --> RENDER["Render valid tell-tale set"]
  SUP --> RENDER
  HIGH --> RENDER
  FS --> RENDER
```

**Sequence diagram (Diagram D6).** Take-over tell-tale pre-empting QM decoration (traces `REQ-IF-IC-P01`, `REQ-IF-IC-S01`).

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant E2E as "SWC-IF-IC-E2E"
  participant TEL as "SWC-IF-IC-TELLTALE"
  participant AUD as "ECU-IF-AUD"
  participant DISP as "Cluster panel"
  ADAS->>E2E: mrm_state take-over with E2E CRC
  E2E->>TEL: Validated warning request
  TEL->>TEL: R_PrioArb pre-empts QM decoration
  TEL->>AUD: Request warning chime and media ducking
  TEL->>DISP: Render tell-tale within 20 ms illustrative FTTI
  Note over TEL,DISP: "Dual-inverted tell-tale state checked before render"
  TEL->>TEL: Retain warning until valid clear and debounce
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_ValidFrame` | In | Validated `tell-tale_req`, `mrm_state` | Struct | 10 ms | Internal ASIL-B(B) protected channel |
| `CH_DecorReq` | In | QM gauge and ISO 15118 status decoration [R19] | JSON via VSS/VISS | Event | Authorisation claims + QM isolation |
| `CH_RenderCmd` | Out | Priority layer and tell-tale bitfield | Struct | 10 ms | Dual-inverted enable |
| `CH_ChimeReq` | Out | `chime_req` to `ECU-IF-AUD` | Enum | Event | CRC + counter |

**Scheduling and calibration.** 10 ms cyclic / event *(illustrative)*, ≤ 3 ms WCET *(illustrative)*; tell-tale render priority above gauge refresh. Calibration: FTTI < 20 ms *(illustrative pending OEM HARA)*, warning clear debounce 200 ms *(assumption)*, priority matrix from OEM HARA *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Dual-inverted storage mismatch | Hardware comparison trap | Assert `DISPLAY_SAFE` direct panel pattern | `B1342`, `U3000` | `0x19` snapshot; `0x85` denied |
| Priority inversion / QM pre-emption | Layer-arbitration monitor | Force safety surface top layer; quarantine QM decoration | `B1291`, `U2101` | `0x22` partition DID; security event |
| Omitted or latched tell-tale | End-of-line and periodic self-test | Fail-safe panel pattern and chime request | `B1291` | `0x31` display-liveness routine under `0x29` auth |

### 5.3 `SWC-IF-IC-FAILSAFE` — Early Boot, Frame Liveness and Direct Panel Fallback

**Block architecture (Diagram D7).** Traces `REQ-IF-IC-P02`, `REQ-IF-IC-F03`, `REQ-IF-IC-S03`, `REQ-IF-IC-E02`. The supervisor owns boot order so that the tell-tale surface is live before any QM welcome surface is composited *(assumption; < 1 s cold-start public benchmark [D5 web evidence §1.2])*. It monitors `frame_live`, `gmsl2_link_state` and backlight current/temperature; on liveness expiry or link-cut it bypasses QM guests and drives the direct panel fallback plus an acoustic warning request.

```mermaid
flowchart LR
  PWR["ECU-EN-PWR independent supply"] --> BO["R_BootOrder early tell-tale first"]
  QM["QM compositor heartbeat"] --> FL["R_FrameLive liveness monitor"]
  GMSL["GMSL2 link status and FEC"] --> FL
  SENS["Backlight current and die temperature"] --> BC["R_BacklightGuard cold-crank and thermal"]
  FL --> DP["R_DirectPanel fail-safe pattern"]
  BO --> DP
  BC --> DP
  DP --> PANEL["Cluster panel"]
  DP --> AUD["ECU-IF-AUD warning chime"]
  DP --> DEM["ECU-SY-DEM B1291 and B1342"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-IC-04`, `REQ-IF-IC-S03`, `REQ-IF-IC-E02`.

```mermaid
flowchart TD
  TICK["10 ms supervisor tick"] --> LINK{"GMSL2 link and power nominal"}
  LINK -- "No" --> DP["R_DirectPanel bypass QM and assert safe pattern"]
  LINK -- "Yes" --> LIVE{"frame_live within 50 ms illustrative"}
  LIVE -- "No" --> DP
  LIVE -- "Yes" --> CRANK{"Cold crank or junction above 105 degC illustrative"}
  CRANK -- "Yes" --> SHED["Shed RSE amp Wi-Fi dim centre and hold tell-tales"]
  CRANK -- "No" --> NOM["Nominal cluster surface"]
  DP --> CHIME["Request acoustic warning and latch B1291"]
  SHED --> DEM["Report power and thermal state"]
```

**Sequence diagram (Diagram D9).** Compositor freeze, direct panel fallback and recovery (traces `UC-IF-IC-04`, `REQ-IF-IC-F03`).

```mermaid
sequenceDiagram
  participant QM as "QM compositor"
  participant FS as "SWC-IF-IC-FAILSAFE"
  participant PANEL as "Cluster panel"
  participant AUD as "ECU-IF-AUD"
  participant DEM as "ECU-SY-DEM"
  participant BOOT as "ECU-SY-BOOT"
  FS->>PANEL: Early tell-tale surface ready before QM welcome
  QM->>FS: frame_live heartbeat at 16 ms illustrative
  QM--xFS: Heartbeat absent for 50 ms illustrative
  FS->>PANEL: R_DirectPanel bypass QM and assert safe pattern
  FS->>AUD: Request acoustic warning
  FS->>DEM: Latch B1291 with power_mode snapshot
  FS->>BOOT: Quarantine QM guest and request controlled restart
  QM->>FS: Signed boot and frame_live stable
  FS->>PANEL: Clear DISPLAY_SAFE after debounce
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_PwrRail` | In | Independent supply voltage and eFuse state | V, enum | 10 ms | Hardware monitor |
| `CH_FrameLive` | In | `frame_live`, `surface_prio`, `gmsl2_link_state` | Bool, enum | 16 ms *(illustrative)* | Link CRC + frame counter |
| `CH_SensorTemp` | In | `soc_temp`, `backlight_current` | degC, A | 10 ms | Hardware sensor parity |
| `CH_DirectPanel` | Out | Direct fail-safe pattern and backlight enable | Enum + enable | Event | Dual-inverted ASIL-B(B) wire |
| `CH_ShedReq` | Out | Load-shed order to `ECU-IF-CDC` | Enum | Event | Protected channel |

**Scheduling and calibration.** 10 ms cyclic on safety island *(illustrative)*, ≤ 2 ms WCET *(illustrative)*, independent watchdog. Calibration: frame-liveness timeout 50 ms *(illustrative)*, boot-order target safety surface first *(assumption)*, cold-crank ride-through 2.8 V / 15 ms *(public ISO 16750-2 example [R17])*, junction throttle 95 degC and limit 105 degC *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Compositor hang or black screen | `frame_live` expiry | Direct fail-safe panel pattern and chime request | `B1291` | `0x19` snapshot; `0x31` display-liveness routine |
| GMSL2 link-cut or FEC overrun | Link status / FEC counter | Direct panel fallback; isolate link | `B1291`, `B1342` | `0x22` link diagnostics DID |
| Cold-crank backlight brownout | Supply and current monitor | Backlight regulated; shed non-safety loads last | `B1342`, `U2103` | `0x19` occurrence counter; `0x85` denied for safety events |

### 5.4 `SWC-IF-IC-LEGIB` — ISO 15008/16505 Guard and QM Decoration Bridge

**Block architecture (Diagram D10).** Traces `REQ-IF-IC-F04`, `REQ-IF-IC-S04`, `REQ-IF-IC-SEC01`. `R_LegibilityCheck` verifies contrast, luminance, colour combination, character dimensions and image-stability margins per ISO 15008 [R8]; `R_MirrorGate` inhibits any camera-monitor mirror replacement view unless ISO 16505 prerequisites (image quality, gaze angle, field of view) are satisfied [R9]. QM decoration reads permitted state via the AUTOSAR AP R24-11 VSS/VISS gateway [R5][R6].

```mermaid
flowchart LR
  THEME["Variant theme and luminance sensor"] --> LC["R_LegibilityCheck ISO 15008"]
  CMS["Camera-monitor feed"] --> MG["R_MirrorGate ISO 16505"]
  LC --> GATE["Safe theme and layer policy"]
  MG --> GATE
  GATE --> TEL["SWC-IF-IC-TELLTALE render"]
  GW["AUTOSAR AP VSS VISS gateway"] --> VB["R_VissBridge QM decoration only"]
  VB --> GATE
  LC --> DEM["ECU-SY-DEM B2573"]
  MG --> DEM
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `UC-IF-IC-05`, `REQ-IF-IC-S04`.

```mermaid
flowchart TD
  SURF["Cluster surface request"] --> L15008{"ISO 15008 contrast font and stability OK"}
  L15008 -- "No" --> SAFE["Fail-safe high-contrast theme and latch B2573"]
  L15008 -- "Yes" --> CMS{"Camera-monitor mirror view requested"}
  CMS -- "No" --> OK["Render ISO 15008 compliant surface"]
  CMS -- "Yes" --> L16505{"ISO 16505 prerequisites satisfied"}
  L16505 -- "No" --> INHIB["Inhibit mirror view and retain mandatory tell-tales"]
  L16505 -- "Yes" --> OK
  SAFE --> TEL["Forward to TELLTALE"]
  INHIB --> TEL
```

**Sequence diagram (Diagram D12).** Legibility regression and mirror-view inhibition (traces `UC-IF-IC-05`, `REQ-IF-IC-D02`).

```mermaid
sequenceDiagram
  participant SENS as "Ambient and luminance sensors"
  participant LEG as "SWC-IF-IC-LEGIB"
  participant TEL as "SWC-IF-IC-TELLTALE"
  participant CMS as "Camera-monitor feed"
  participant DEM as "ECU-SY-DEM"
  SENS->>LEG: Low contrast margin and high image instability
  LEG->>LEG: R_LegibilityCheck detects ISO 15008 regression
  LEG->>TEL: Apply safe high-contrast theme fallback
  LEG->>DEM: Latch B2573 with power_mode snapshot
  CMS->>LEG: Mirror replacement view available
  LEG->>LEG: R_MirrorGate checks ISO 16505 prerequisites
  LEG->>TEL: Inhibit mirror view while retaining tell-tales
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_LumSensor` | In | Ambient light and panel luminance | lux, cd/m2 | 100 ms | Sensor plausibility |
| `CH_CmsState` | In | Camera-monitor image-quality and gaze status | Struct | Event | E2E from camera-monitor path |
| `CH_VissDecor` | In | QM decoration requests and authorisation claims | JSON over TLS | Event | VSS/VISS gateway deny-by-default [R5] |
| `CH_SafeTheme` | Out | Approved theme ID and mirror-view inhibit flag | Enum, bool | Event | ASIL-B(B) guard channel |

**Scheduling and calibration.** 20 ms cyclic / event *(illustrative)*, ≤ 2 ms WCET *(illustrative)*. Calibration: ISO 15008 contrast/character-height margins per variant and viewing distance [R8]; ISO 16505 image-quality and gaze-angle test procedures [R9]; NHTSA <= 2 s single glance and <= 12 s cumulative eyes-off-road for visual-manual tasks *(secondary guideline [R18])*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Contrast/luminance/stability regression | `R_LegibilityCheck` | Safe high-contrast theme; mandatory tell-tales retained | `B2573` | `0x2E` theme coding under `0x29` auth |
| Camera-monitor prerequisites lost | `R_MirrorGate` | Inhibit mirror replacement view | `B1291`, `B2573` | `0x19` snapshot; ISO 16505 diagnostic record |
| Unauthorised QM decoration | VSS/VISS authorisation check | Deny by default; security event | `U2101` | `0x22` DID `F195`; IdsM log |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant ISL as "Safety island E2E TELLTALE FAILSAFE"
  participant QM as "QM guest decoration"
  participant PANEL as "Cluster panel and backlight"
  participant AUD as "ECU-IF-AUD"
  PWR->>ISL: KL30 wake and independent eFuse supply stable
  ISL->>PANEL: Direct early tell-tale surface ready first
  ISL->>QM: Release verified guest boot
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: "QM decoration only after safety surface confirmed"
  ISL->>ISL: Valid E2E tell-tale_req received and arbitrated
  ISL->>PANEL: Present warning within 20 ms illustrative FTTI
  ISL->>AUD: Request chime and media ducking
  Note over ISL,PANEL: "On frame_live miss ISL bypasses QM and drives direct panel pattern"
```

End-to-end FTTI budget *(illustrative pending OEM HARA)*: E2E reception and verification ≤ 2 ms → priority arbitration ≤ 2 ms → safety-island render ≤ 10 ms → backlight/panel scan ≤ 4 ms → acoustic chime request ≤ 2 ms, total < 20 ms; GMSL2 link FEC contributes 720 ns at 6 Gbps or 1 440 ns at 3 Gbps [R16]. Public benchmarks (< 16 ms speed update, < 1 s cluster cold start) are secondary references, **not** normative FTTI; all internal numbers remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-IC` | Open gap / action |
|---|---|---|---|
| ASIL-B tell-tale rendering is production practice, but FFI claims require dependent-failure evidence | Public cluster ASIL-B tell-tale path [D5 web evidence §1.2]; ISO 26262-9:2018 Clause 5.4.9, 5.4.10, Clauses 6–7 [R14] | ASIL-B(B) `E2E`/`TELLTALE`/`FAILSAFE` + QM(B) decoration with arbitration not decomposed; direct panel fallback included | Complete IOMPU/S2TT page-table plan, shared-cache interference analysis and DFA before claiming decomposition |
| GMSL2 transport and FEC are sourced; display timing benchmarks are not normative | GMSL2 channel specification [R16]; public cluster benchmarks [D5 web evidence §1.2] | FEC 720 ns / 1 440 ns cited from [R16]; 20 ms FTTI, 50 ms touch and < 16 ms speed update are *(illustrative / secondary)* | Replace illustrative FTTI with OEM HARA-derived value and measure panel scan + compositor queue |
| ISO 15008 explicitly excludes superimposed HUD information and maps; ISO 16505 governs mirror replacement | ISO 15008:2017 [R8], ISO 16505:2019/Amd 1:2021 [R9] | `SWC-IF-IC-LEGIB` gates cluster legibility and any regulated camera-monitor view; HUD AR overlays are covered in `ecu-if-hud.md` [R8] limitation noted | Run ISO 15008 optical verification and ISO 16505 gaze/image-quality tests for mirror-equipped variants |
| UN R10 07-series lists warning lamps and indirect vision among immunity-related functions | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | Cluster tell-tale path qualified over 20 MHz–6 GHz including 2–6 GHz radiated immunity | Complete ALSE/BCI test with tell-tale status monitored and publish RF statement if fitted |
| Cold-crank backlight and ASIL-B drivers are production practice | Public cold-crank example 2.8 V / 15 ms before 6 V [R17]; ASIL-B backlight diagnostic context | Independent eFuse and ASIL-B backlight supervision modeled in `FAILSAFE`; 5–15 W partition power is *(illustrative)* | Measure on selected SoC/panel and backlight driver before series calibration |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR QM decoration clients | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | QM decoration behind deny-by-default authorisation with no write path to ASIL-B arbitration | Confirm VISS path catalogue and role claims; audit `0x85` exclusion of safety events |

---

- **Vehicle-level failure-point handoff (`VLP-023` (P0-5)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), thermal-runaway warning presentation must reach the driver on the ASIL-B tell-tale path with independent supply even when the CMU chain or `HPC-CENTRAL` is lost; egress warning proof remains open *(residual vehicle-level proof item)*.
## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation (excludes superimposed HUD information, maps and pictorial images) — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (applies to regulated mirror replacement views) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz, immunity-related functions including warning lamps and indirect vision, paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
16. `[R16]` GMSL2 channel specification (3 Gbps or 6 Gbps forward, 187 Mbps reverse, FEC 720 ns at 6 Gbps / 1 440 ns at 3 Gbps) — https://www.analog.com/media/en/technical-documentation/user-guides/gmsl2-channel-specification-user-guide.pdf — accessed 2026-12-26.
17. `[R17]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.
18. `[R18]` NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
19. `[R19]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface (read-only charging-status tell-tale context; TLS 1.3 for every session) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

