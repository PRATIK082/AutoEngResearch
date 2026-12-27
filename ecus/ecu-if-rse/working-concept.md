# ECU-IF-RSE Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-rse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-RSE` is the rear-seat media and audio-zone function mapped from `USER-39` in the canonical catalogue. In the zonal target it is **not** a separate rear-seat black box with authority over vehicle displays: it is a **quality-managed (QM) guest partition** on `HPC-COCKPIT` [R1], composited onto one or two rear panels over GMSL2 (3 Gbps or 6 Gbps forward, 187 Mbps reverse *(illustrative benchmark)*) and fed from a handheld device over Wi-Fi 6 / HDMI casting *(assumption)*. Rear headphone and rear speaker zones are reached through `ECU-IF-MFM` focus tokens and the `ECU-IF-AUD` / `ECU-IF-AMP` A2B single-main daisy-chain [R4].

The governing engineering constraint is **zone isolation with ASIL-B containment**. Rear video, rear audio and handheld casting must never pre-empt driver tell-tales, AR take-over cues, cluster surfaces or the centre-display direct fail-safe panel pattern. All vehicle state (`veh_speed`, `gear_state`, `power_mode`, `shed_level`) reaches the RSE guest only through the E2E-protected, unidirectional `ECU-IF-CDC` vehicle-state proxy; `HPC-CENTRAL` mediates any cloud catalogue or streaming service, so no QM guest holds an unmediated internet route [R10]. The Type-1 hypervisor enforces MMU/IOMPU isolation, budgeted CPU/GPU/memory/Ethernet and a deny-by-default SOME/IP-SD service allowlist under ISO 26262-9:2018 Clause 6 freedom-from-interference (FFI) rules [R8].

Motion-based lockout is implemented in `SWC-IF-RSE-ZONE`: video playback on any driver-visible surface is inhibited above a calibrated speed threshold *(assumption)*, and rear-zone audio focus is denied while `WARNING_OVERLAY` or `MRM_ACTIVE` is latched by `ECU-IF-MFM`. Driver-visible confirmations of rear-seat settings follow ISO 15005 dialogue-management principles [R5] and ISO 15008 legibility requirements [R6]; single-glance <= 2 s and cumulative <= 12 s eyes-off-road envelopes are used as engineering guidance for any visual-manual task *(NHTSA guideline context)*. ISO 21448:2022 SOTIF analysis covers unintended driver distraction caused by a zone-isolation defect without an internal ECU fault [R7].

Four concrete SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-RSE-MEDIA`, `SWC-IF-RSE-ZONE`, `SWC-IF-RSE-DISP`) with an explicit guest-isolation and policy gate:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-RSE-MEDIA` | Media session, decoder supervision and cast ingress | QM guest | QM(B) intended function |
| `SWC-IF-RSE-ZONE` | Rear audio-zone arbitration and motion/safety lockout | QM guest + ASIL-B containment proxy | QM with ASIL-B containment |
| `SWC-IF-RSE-DISP` | Rear panel composition, GMSL2/HDMI link supervision | QM guest | QM(B) |
| `SWC-IF-RSE-GATE` | Guest isolation, VSS/VISS authorisation and variant policy | Hypervisor QM agent + AP gateway client | QM with ASIL-B containment |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-RSE` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** No actuation loop resides in the RSE guest; warning presentation stays on the `HPC-COCKPIT` safety island | `G1` would activate only if a hard real-time fail-safe tell-tale loop were moved to a dedicated edge ECU *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **Not active.** Rear panels and headphones attach to the cockpit graphics and audio chain; no regional power switching in the RSE guest | Catalogue §6 places `ECU-IF-RSE` on `HPC-COCKPIT` and `ECU-IF-AMP` on `ZCU-RR` |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — decisive.** Video decoding, multi-panel graphics composition, cast sessions and media catalogue orchestration consolidate on `HPC-COCKPIT` | Domain §1; `USER-39` provenance; [R1] |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **PASS — containment only.** Hypervisor FFI barriers and the `ECU-IF-CDC` unidirectional bridge contain the QM guest; independent supervision belongs to the host, not the RSE function | ISO 26262-9:2018 Clause 6–7 [R8]; domain §3.3 `SAF-IF-004` |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** No certified legacy rear-seat algorithm is carried forward | Would activate if a certified legacy rear entertainment module were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` upper tier QM guest partition; `HPC-CENTRAL` mediates external services; `ECU-IF-CDC` publishes vehicle state across the unidirectional bridge | Catalogue §6, G3 |
| SoC class | Cockpit SoC partition with hardware video codec, GPU, MMU/IOMPU and budget scheduler *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD with IEEE 1722 signal-service translation and transport-fault handling), `ara::diag` (UDS ISO 14229-1:2026 over DoIP ISO 13400-2, SOVD), `ara::ucm`, `ara::crypto`, `ara::log`; QM rich-OS media guest; WPA3 cast access; gPTP (IEEE 802.1AS) | [R1]–[R4][R9] |
| External / internal interfaces | GMSL2 rear panel links (3 or 6 Gbps forward, 187 Mbps reverse *(illustrative)*); HDMI 2.x and Wi-Fi 6 casting *(assumption)*; SOME/IP over 100/1000BASE-T1 with MACsec and VLAN separation; E2E-protected CAN FD safety gateway via `ECU-IF-CDC`; A2B rear audio zone via `ECU-IF-AUD` / `ECU-IF-AMP` | [R1][R4]; D5 web evidence §3 *(illustrative)* |
| Supply voltage | 9–16 V nominal LV critical rail; cranking dip to 2.8 V for 15 ms *(assumption, ISO 16750-2 cold-crank example)*; RSE is first load shed | Domain §3.8 `ENV-IF-004`; D5 web evidence §3 |
| Electrical power | `HPC-COCKPIT` active 25–60 W, sleep < 0.5 W *(illustrative / assumption)*; RSE guest incremental 3–12 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; RSE GPU/codec budget throttled before `ECU-IF-IC` safety surface is affected | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07-series vehicle/ESA EMC immunity (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m) and ISO 16750 / LV 124 transients | [R12]; D5 web evidence §2 |
| Timing envelope | Focus denial on `WARNING_OVERLAY` <= 10 ms *(illustrative)*; cast-session teardown <= 100 ms *(illustrative)*; motion-lockout reaction <= 50 ms *(illustrative)*; rear frame-liveness supervision 50 ms *(illustrative)* | Domain §3.2 `PERF-IF-002` *(illustrative)* |
| FFI / safety allocation | QM(B) RSE intended function contained by ASIL-B(B) host partition and `ECU-IF-CDC` bridge; no ASIL decomposition credit is claimed for RSE itself; ISO 26262-9 Clause 6–7 dependent-failure evidence mandatory | ISO 26262-9:2018 [R8]; *(illustrative pending OEM HARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-RSE` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | RSE guest disabled; GPU and codec budget de-allocated *(assumption)* | HUD, premium amplifier and ANC disabled; cluster, eCall and telematics retained | Single-panel centre display config; load-shed order skips RSE |
| `VAR-PSUV-001` (premium SUV) | Dual rear panels, rear audio zone, Wi-Fi/HDMI cast and handheld companion app enabled *(assumption)* | All 18 D5 canonical functions enabled; full A2B daisy-chain and multi-zone composition | Peak GPU/codec budget and thermal ceiling calibrated for full load |
| `VAR-CVAN-001` (commercial van) | RSE disabled *(assumption)* | IVI, navigation, telematics, eCall and digital key retained; gesture, HUD and RSE disabled | Larger ISO 15008 legibility font set for cab viewing distance |

Variant coding is written only under authenticated `0x29` Authentication or `0x27` SecurityAccess into dual-bank storage bound to the vehicle RXSWIN record [R9][R11]; A/B image activation is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

---
