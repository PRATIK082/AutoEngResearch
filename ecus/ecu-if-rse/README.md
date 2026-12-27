# ECU-IF-RSE ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-rse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md).

# ECU-IF-RSE — Rear Seat Entertainment ECU Deep Dossier

**Canonical ID:** `ECU-IF-RSE` · **Canonical name:** Rear Seat Entertainment ECU · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `HPC-COCKPIT` QM guest partition · **Placement:** `HPC` · **Safety target:** QM with ASIL-B containment *(illustrative pending OEM HARA)*  
**Provenance:** `USER-39` (master catalogue §6) + `DERIVED` SWC and diagnostic allocation · **Active gates:** `G3`  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §6 · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** ISO 15005:2017 [R5], ISO 15008:2017 [R6], ISO 21448:2022 [R7], ISO 26262-9:2018 [R8], AUTOSAR AP R24-11 [R1]–[R4], ISO 14229-1:2026 [R9], UN R155 [2025/5] [R10], UN R156 01 series [R11]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-RSE-01` | Rear passenger starts a movie from local media or cast source | `MEDIA`, `DISP`, `ZONE`, `ECU-IF-MFM` | Rear panel renders video while driver surfaces remain unaffected; rear audio focus token requested from `ECU-IF-MFM` | `FR-IF-002`, `IF-IF-002`, `UC-IF-009` |
| `UC-IF-RSE-02` | ADAS take-over request / MRM state while rear video is active | `ZONE`, `DISP`, `ECU-IF-CDC`, `ECU-IF-MFM`, `ECU-IF-AUD` | `WARNING_OVERLAY` denies rear focus, ducks rear media and mutes rear video within the calibrated reaction budget *(illustrative 10 ms)* | `FR-IF-001`, `SAF-IF-001`, `UC-IF-002` |
| `UC-IF-RSE-03` | Vehicle exceeds motion-lockout threshold *(assumption)* | `ZONE`, `MEDIA`, `ECU-IF-CDC` | Driver-visible video surfaces are blanked; rear panel continues only if jurisdiction and OEM policy permit *(assumption)*; ISO 15005 dialogue rules apply | `FR-IF-002`, `UC-IF-009` |
| `UC-IF-RSE-04` | Rear GMSL2 link cut or HDMI source hot-unplug | `DISP`, `MEDIA`, `ECU-SY-DEM` | Rear panel displays a neutral fallback pattern, media pauses, `B1291` latches with gPTP-stamped snapshot; driver displays unaffected | `SAF-IF-003`, `DIAG-IF-002`, `UC-IF-003` |
| `UC-IF-RSE-05` | Handheld casting attempt or rogue Wi-Fi direct offer | `GATE`, `MEDIA`, `ECU-IF-WIFI`, `ECU-NW-FW` | WPA3/AP-gateway authorisation enforced; unauthorised casts and anomalous SOME/IP-SD offers denied and logged to `ECU-SY-SOC` | `SEC-IF-002`, `SEC-IF-006`, `UC-IF-010` |
| `UC-IF-RSE-06` | Cold-crank dip or thermal rise under concurrent GPU load | `GATE`, `DISP`, `ECU-EN-PWR`, `ECU-IF-CDC` | RSE is shed first, then amplifier and Wi-Fi, while cluster safety surfaces, eCall and digital-key wake remain retained *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` |
| `UC-IF-RSE-07` | Workshop diagnostic or forensic readback | `GATE`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` | Authenticated UDS over DoIP or SOVD reads DTC, DID `F190`/`F195` and RXSWIN; `0x85` never masks safety-relevant containment events | `DIAG-IF-001`, `DIAG-IF-004`, `UC-IF-012` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-RSE-F01` | Functional | Composite rear-seat media on rear panels and request rear audio-zone focus through `ECU-IF-MFM`; rear content shall never pre-empt driver tell-tales, AR cues or centre safety surfaces | `FR-IF-002`; ISO 15005 dialogue priority [R5] | ATP focus-contention and priority-inversion test | `ECU-IF-RSE`, `ECU-IF-MFM`, `ECU-IF-DISP` |
| `REQ-IF-RSE-F02` | Functional | Enforce motion-based video lockout and `WARNING_OVERLAY` / `MRM_ACTIVE` focus denial; suspend rear audio and video on safety announcement | `FR-IF-001`, `FR-IF-002`; `UC-IF-009` | ATP speed-sweep and MRM injection test | `ECU-IF-RSE`, `ECU-IF-CDC`, `ECU-IF-MFM` |
| `REQ-IF-RSE-F03` | Functional | Accept cast sessions only via authenticated ingress; pause media and display neutral fallback on rear link loss while retaining driver surfaces | `UC-IF-009`; [R1] focus/fault handling | ATP link-cut and cast-teardown test | `ECU-IF-RSE`, `ECU-IF-DISP`, `ECU-IF-WIFI` |
| `REQ-IF-RSE-P01` | Performance / timing | Rear focus denial on safety overlay shall complete below 10 ms *(illustrative)*; motion-lockout reaction below 50 ms *(illustrative)* | `PERF-IF-002` *(illustrative)* | STP worst-case GPU/CPU-load HIL timing | `ECU-IF-RSE`, `ECU-IF-MFM` |
| `REQ-IF-RSE-P02` | Performance / timing | Rear display frame-liveness supervision timeout 50 ms *(illustrative)*; cast-session teardown below 100 ms *(illustrative)* | D5 display envelope *(illustrative)* | STP frame-freeze and source-unplug test | `ECU-IF-RSE`, `ECU-IF-DISP` |
| `REQ-IF-RSE-P03` | Performance / timing | SOME/IP-SD service takeover within 100–500 ms *(illustrative)*; driver-visible confirmation follows ISO 15005 timing principles and <= 2 s single-glance guidance *(guideline context)* | `PERF-IF-003` *(illustrative)*; [R5]; NHTSA guidance [R13] | STP service-restart and glance-task simulation | `ECU-IF-RSE`, `ECU-IF-ICU` |
| `REQ-IF-RSE-S01` | Safety (ISO 26262) | RSE is a QM intended function contained behind ASIL-B(B) host FFI barriers and the `ECU-IF-CDC` unidirectional bridge; no RSE path may write to safety-island arbitration or cluster tell-tale state | ISO 26262-9:2018 Clause 5.4.9, Clause 6–7 [R8]; `SAF-IF-004` *(illustrative)* | HAZ dependent-failure analysis and STP IOMPU/DMA violation test | `ECU-IF-RSE`, `ECU-IF-CDC`, `HPC-COCKPIT` |
| `REQ-IF-RSE-S02` | Safety (ISO 26262) | Vehicle-state signals consumed by RSE (`veh_speed`, `gear_state`, `power_mode`, `shed_level`) carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames force a defined safe lockout default and report a Dem event | `SAF-IF-002` *(illustrative)*; [R8] | STP CRC/counter/deadline fault injection | `ECU-IF-RSE`, `ECU-IF-CDC` |
| `REQ-IF-RSE-S03` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF analysis shall cover unintended driver distraction from zone-isolation malfunction or misleading rear-to-front status promotion, with mitigations verified in HIL and driver-in-the-loop testing *(illustrative)* | ISO 21448:2022 [R7]; ISO 15005 exclusion of failures [R5] | STP SOTIF hazard analysis and DIL distraction test | `ECU-IF-RSE`, `ECU-IF-DISP` |
| `REQ-IF-RSE-SEC01` | Security (ISO/SAE 21434 / UN R155) | Cast ingress uses WPA3 and certificate-pinned companion authentication through `HPC-CENTRAL`; no RSE guest holds an unmediated internet route or raw socket to the safety bus | `SEC-IF-002`, `SEC-IF-006`; UN R155 para 7.3.3 and 7.3.7 [R10]; [R14] | STP rogue-cast and direct-route negative test | `ECU-IF-RSE`, `HPC-CENTRAL`, `ECU-NW-FW` |
| `REQ-IF-RSE-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone traffic uses MACsec (IEEE 802.1AE) with MKA and VLAN separation; SOME/IP-SD offers restricted to firewall allowlist; anomalous offers quarantined and reported to `ECU-SY-SOC` | `SEC-IF-002`; AUTOSAR AP R24-11 MACsec guidelines [R2][R3]; [R10] | STP rogue service-offer and rekey test | `ECU-IF-RSE`, `ECU-SY-SEC` |
| `REQ-IF-RSE-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` Authentication (APCE or ACR) or `0x27` SecurityAccess precedes `0x2E` coding or `0x31` routine execution; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | `SEC-IF-005`; ISO 14229-1:2026 §9.4/§9.6 [R9]; UN R155 Annex 5 M11 [R10] | STP unauthorized-write rejection and audit-log readback | `ECU-IF-RSE`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-RSE-D01` | Diagnostics (UDS / DoIP / SOVD) | Per-SoftwareCluster UDS server instances share a single DoIP transport; services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` plus SOVD over HTTPS/TLS supported | `DIAG-IF-001`; AUTOSAR AP R24-11 SWS Diagnostics [R2] | ITP multi-cluster addressing and SOVD authorization test | `ECU-IF-RSE`, `ECU-NW-DIAG` |
| `REQ-IF-RSE-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `B1291`, `B1342`, `B2573`, `U0100`, `U2101`, `U2103`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and RXSWIN DID readable via standard OBD/DoIP/UDS; occurrence/ageing counters and gPTP-stamped snapshot of `power_mode`, `veh_speed`, `focus_state` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; UN R156 7.2.1.2.2 [R11] | ITP fault-latch and RXSWIN snapshot readback | `ECU-IF-RSE`, `ECU-SY-DEM` |
| `REQ-IF-RSE-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for rear display liveness and audio-zone sweep aborts when safety-relevant drive state is active *(assumption)*; `0x85` never suppresses containment or ASIL-B events | `DIAG-IF-004` *(assumption)*; [R2][R9] | ITP routine-abort and negative-response test | `ECU-IF-RSE`, `ECU-SY-DCM` |
| `REQ-IF-RSE-V01` | Configuration / variant | Variant content for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` follows §1.4; disabled functions are de-allocated from GPU, codec and service budgets rather than merely hidden *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant-matrix BOM and service-allocation audit | `ECU-IF-RSE` |
| `REQ-IF-RSE-V02` | Configuration / variant | Variant coding written only under authenticated `0x2E` into dual-bank storage and bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R11]; [R2] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-RSE`, `ECU-SY-UCM` |
| `REQ-IF-RSE-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched ASIL-B tell-tale; signed image verification and rollback preserve the cluster safety surface | `SEC-IF-004`; AUTOSAR AP R24-11 SWS UCM [R3]; UN R156 [R11] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-RSE`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-RSE-I01` | Interface | Service communication uses SOME/IP + SOME/IP-SD over `ara::com` events, methods and fields with network byte order; IEEE 1722 signal-service translation and transport-fault handling applied where signal bridging is configured | `IF-IF-001`; AUTOSAR AP R24-11 [R1] | ITP service-discovery and byte-order golden-vector test | `ECU-IF-RSE`, `ECU-NW-CGW` |
| `REQ-IF-RSE-I02` | Interface | Rear panels use GMSL2 with link CRC and frame-liveness; rear audio zone uses A2B single-main daisy-chain TDMA (< 50 us bus transport at 48 kHz, 16-bit control CRC) via `ECU-IF-AUD`; HDMI/Wi-Fi cast uses authenticated ingress *(assumption)* | `IF-IF-002`; AD242x A2B reference [R4]; D5 web evidence §3 | ITP GMSL2 link-cut, A2B CRC and cast-ingress test | `ECU-IF-RSE`, `ECU-IF-DISP`, `ECU-IF-AUD` |
| `REQ-IF-RSE-I03` | Interface | Physical units `km/h` for `veh_speed`, `degC` for `panel_temp`, big-endian multi-byte SOME/IP payloads *(assumption)*; gPTP time base for fault snapshots | `IF-IF-005` *(assumption)*; [R1] | ITP unit/sign-convention and time-sync audit | `ECU-IF-RSE`, `ECU-NW-TSYNC` |
| `REQ-IF-RSE-E01` | Environmental / EMC / thermal / power | EMC immunity and emissions per UN R10 07 series; ISO 16750 / LV 124 load-dump and cold-crank ride-through to 2.8 V for 15 ms *(assumption)* without affecting cluster backlight stability | `ENV-IF-001`; [R12]; D5 web evidence §3 | STP BCI 20 MHz–6 GHz, load-dump and cold-crank bench test | `ECU-IF-RSE` |
| `REQ-IF-RSE-E02` | Environmental / EMC / thermal / power | Junction temperature limit 105 degC *(illustrative)*; RSE guest incremental 3–12 W *(illustrative)*; on-die sensors enforce codec/GPU throttle before host safety-surface derate | `ENV-IF-003`, `ENV-IF-004` *(illustrative)* | STP thermal-chamber and power-measurement test | `ECU-IF-RSE`, `ECU-EN-TSUP` |
| `REQ-IF-RSE-E03` | Environmental / EMC / thermal / power | Under crank dip or supply shedding, RSE is shed first, then amplifier → Wi-Fi → centre display dimming, while retaining cluster safety surfaces, eCall and digital-key wake *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and retained-function audit | `ECU-IF-RSE`, `ECU-EN-PWR`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

**Implements directives:** `SYS1-IF-RSE-002` **Implements**: `DOM-IF-RSE-001`, `UC-IF-RSE-01`..`07`; `SYS2-IF-RSE-003` **Implements**: `SYS1-IF-RSE-002`, `HAZ-IF-RSE-009`; `SWE1-IF-RSE-005` **Implements**: `REQ-IF-RSE-F01`..`F03`, `REQ-IF-RSE-P01`..`P03`, `REQ-IF-RSE-S01`..`S03`, `REQ-IF-RSE-SEC01`..`SEC03`, `REQ-IF-RSE-D01`..`D03`, `REQ-IF-RSE-I01`..`I03`, `REQ-IF-RSE-V01`..`V03`, `REQ-IF-RSE-E01`..`E03`; `SWE2-IF-RSE-006` **Implements**: `SWE1-IF-RSE-005`; `SWE3-IF-RSE-007` **Implements**: `SWE2-IF-RSE-006`; `SWE4-IF-RSE-008` **Implements**: `SWE3-IF-RSE-007`.

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-RSE-001` | Domain charter: isolated rear QM entertainment with ASIL-B containment; no authority over driver surfaces; variant content per §1.4 | `ATP-IF-RSE-DOM-001` | Architecture, regulatory scope and variant-matrix review against `UC-IF-RSE-01`–`07` | `ECU-IF-RSE` |
| `SYS.1` | `SYS1-IF-RSE-002` | Vehicle-level containment goal; ISO 15005/15008 HMI obligations [R5][R6]; ISO 21448:2022 SOTIF distraction scope [R7]; UN R155/R156 [R10][R11] | `ATP-IF-RSE-SYS1-002` | Focus-contention matrix, driver-visible legibility and negative safety-write test | `ECU-IF-RSE`, `HPC-COCKPIT` |
| `SYS.2` | `SYS2-IF-RSE-003` | TSR/FTTI allocation, G3 host placement, unidirectional E2E vehicle-state bridge, MACsec VLAN, A2B/GMSL2 boundaries and load-shed order *(illustrative)* | `STP-IF-RSE-SYS2-003` | E2E injection, IOMPU violation, crank dip and shed-order verification | `ECU-IF-RSE`, `HPC-COCKPIT` |
| `HWE` | `HWE-IF-RSE-004` | Cockpit SoC video codec, GPU partition, MMU/IOMPU, GMSL2 serializer/deserialiser, HDMI/Wi-Fi cast front-end, HSM and thermal sensors | `STP-IF-RSE-HWE-004` | GMSL2 link cut, HDMI hot-unplug, IOMPU fault and junction-limit test | `ECU-IF-RSE` |
| `SWE.1` | `SWE1-IF-RSE-005` | SSR: E2E state acceptance, motion lockout, focus denial, cast authorization, VLAN/MACsec supervision, UCM/RXSWIN and Dem reporting | `ATP-IF-RSE-SWE1-005` | SSR conformance including rogue cast, pin rejection and snapshot readback | `ECU-IF-RSE` |
| `SWE.2` | `SWE2-IF-RSE-006` | AP/CP SWC partitioning (`MEDIA`, `ZONE`, `DISP`, `GATE`), `ara::com` ports, `ara::diag` SoftwareCluster instances, scheduling and resource budgets *(illustrative)* | `ITP-IF-RSE-SWE2-006` | `ara::com` integration, SOME/IP-SD failover, E2E vectors and multi-cluster DM addressing [R2] | `ECU-IF-RSE` |
| `SWE.3` | `SWE3-IF-RSE-007` | Module design: focus-token state machine, motion-lockout guard, decoder frame-liveness monitor, cast allowlist and dual-bank variant gate | `UTP-IF-RSE-SWE3-007` | Boundary counter wrap, priority tie, focus denial and rollback-gate unit cases | `ECU-IF-RSE` |
| `SWE.4` | `SWE4-IF-RSE-008` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted enable storage, E2E guard before focus request, MISRA C:2025 and CERT C compliance | `UTP-IF-RSE-SWE4-008` | Bit-flip injection, null/short-frame inputs and static-analysis clean report | `ECU-IF-RSE` |
| `HAZ` | `HAZ-IF-RSE-009` | HARA/SOTIF hazards: rear focus steals safety announcement, driver-visible distraction, QM-to-ASIL cascading failure, unauthorised cast injection | `STP-IF-RSE-HAZ-009` | HARA/FTA/FMEDA/DFA and ISO 21448:2022 SOTIF hazard review [R7][R8] | `ECU-IF-RSE` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-RSE-DOM-001` | `DOM` | Domain charter and variant content | CEV/PSUV/CVAN matrix; regulatory applicability | `**Status**: Approved` |
| `ATP-IF-RSE-SYS1-002` | `SYS.1` | Vehicle-visible HMI, ISO 15005/15008 and SOTIF distraction scope | Focus matrix; negative safety-write test | `**Status**: Approved` |
| `ATP-IF-RSE-SWE1-005` | `SWE.1` | SSR conformance and diagnostic behaviour | E2E verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-RSE-SYS2-003` | `SYS.2` | Host allocation, FFI, E2E, thermal/power and shedding | E2E injection; IOMPU violation; crank dip | `**Status**: Approved` |
| `STP-IF-RSE-HWE-004` | `HWE` | Board and link-level supervision | GMSL2 link cut; HDMI unplug; HSM tamper | `**Status**: Approved` |
| `STP-IF-RSE-HAZ-009` | `HAZ` | Safety and SOTIF goal coverage | HARA/FTA/FMEDA/DFA; SOTIF distraction matrix | `**Status**: Approved` |
| `ITP-IF-RSE-SWE2-006` | `SWE.2` | SWC integration over `ara::com`, GMSL2, A2B and DoIP/SOVD | SOME/IP-SD failover; golden E2E vectors | `**Status**: Approved` |
| `UTP-IF-RSE-SWE3-007` | `SWE.3` | Module state machines, focus arbitration and variant gate | Counter wrap; priority tie; focus denial | `**Status**: Approved` |
| `UTP-IF-RSE-SWE4-008` | `SWE.4` | Defensive C units and dual-inverted storage | Bit-flip injection; short-frame input; MISRA/CERT clean | `**Status**: Approved` |

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-RSE-001 with ATP-IF-RSE-DOM-001"]
  SYS1["SYS.1 SYS1-IF-RSE-002 with ATP-IF-RSE-SYS1-002"]
  SYS2["SYS.2 SYS2-IF-RSE-003 with STP-IF-RSE-SYS2-003"]
  HWE["HWE HWE-IF-RSE-004 with STP-IF-RSE-HWE-004"]
  HAZ["HAZ HAZ-IF-RSE-009 with STP-IF-RSE-HAZ-009"]
  SWE1["SWE.1 SWE1-IF-RSE-005 with ATP-IF-RSE-SWE1-005"]
  SWE2["SWE.2 SWE2-IF-RSE-006 with ITP-IF-RSE-SWE2-006"]
  SWE3["SWE.3 SWE3-IF-RSE-007 with UTP-IF-RSE-SWE3-007"]
  SWE4["SWE.4 SWE4-IF-RSE-008 with UTP-IF-RSE-SWE4-008"]
  TRACE["Bidirectional traceability matrix and safety assessment"]
  DOM --> SYS1
  SYS1 --> SYS2
  SYS1 --> HAZ
  SYS2 --> HWE
  SYS2 --> SWE1
  HAZ --> SWE1
  SWE1 --> SWE2
  SWE2 --> SWE3
  SWE3 --> SWE4
  HWE --> TRACE
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview

Diagram D1 — `ECU-IF-RSE` system block architecture (traces `SYS2-IF-RSE-003`, `HWE-IF-RSE-004`, `REQ-IF-RSE-S01`, `REQ-IF-RSE-I02`):

```mermaid
flowchart LR
  subgraph PROD["Authoritative vehicle state"]
    CDC["ECU-IF-CDC unidirectional state bridge"]
    MFM["ECU-IF-MFM focus manager"]
    PWR["ECU-EN-PWR power mode"]
    SAFE["HPC-COCKPIT safety island"]
  end
  subgraph HOST["HPC-COCKPIT QM rear guest"]
    HYP["Type-1 hypervisor MMU IOMPU and budget scheduler"]
    GATE["SWC-IF-RSE-GATE Isolation and Policy"]
    MEDIA["SWC-IF-RSE-MEDIA Media and Cast"]
    ZONE["SWC-IF-RSE-ZONE Audio Zone and Lockout"]
    DISP["SWC-IF-RSE-DISP Rear Display Links"]
  end
  subgraph OUT["Rear cabin endpoints"]
    RPANEL["Rear panels over GMSL2"]
    RHP["Rear headphones over A2B"]
    CAST["Handheld cast over Wi-Fi or HDMI"]
  end
  subgraph EXT["Mediated external and diagnostics"]
    CGW["HPC-CENTRAL gateway and firewall"]
    AUD["ECU-IF-AUD and ECU-IF-AMP"]
    DEM["ECU-SY-DEM and ECU-SY-SOC"]
  end
  CDC -- "E2E protected state" --> GATE
  PWR -- "shed_level" --> GATE
  SAFE -- "surface_prio and WARNING_OVERLAY" --> ZONE
  MFM -- "audio_focus_token" --> ZONE
  GATE --> MEDIA
  GATE --> DISP
  ZONE -- "focus request and duck" --> MFM
  MEDIA -- "decoded video" --> DISP
  DISP -- "GMSL2 with link CRC" --> RPANEL
  ZONE -- "rear zone audio" --> AUD
  AUD -- "A2B daisy chain" --> RHP
  CAST -- "authenticated WPA3 ingress" --> MEDIA
  CGW -- "allowlisted catalogue only" --> GATE
  GATE --> DEM
  ZONE --> DEM
  DISP --> DEM
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-RSE placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No QM entertainment only" --> G2{"G2 regional high-channel I O"}
  G2 -- "No rear power switching on ZCU" --> G3{"G3 graphics fusion and media"}
  G3 -- "Yes rear video and cast" --> G4{"G4 independent safety supervisor"}
  G4 -- "Host owned not RSE owned" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place on HPC-COCKPIT with G3"]
  G1 -- "Yes future edge fail-safe loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes future certified legacy RSE" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-RSE-MEDIA` | Media session, decoder supervision, authenticated cast ingress and source teardown | QM(B) intended function | 16 ms / event | `R_MediaSession`, `R_DecoderLive`, `R_CastIngress` |
| `SWC-IF-RSE-ZONE` | Rear audio-zone focus request, motion lockout, warning/mRM suspension | QM with ASIL-B containment | 10 ms / event | `R_FocusReq`, `R_MotionLock`, `R_WarnSuspend` |
| `SWC-IF-RSE-DISP` | Rear panel composition, GMSL2/HDMI link supervision, neutral fallback pattern | QM(B) | 16 ms / event | `R_PanelComp`, `R_LinkLive`, `R_NeutralPattern` |
| `SWC-IF-RSE-GATE` | Guest isolation, E2E state acceptance, VSS/VISS authorisation, variant policy and Dem reporting | QM with ASIL-B containment | 20 ms / event | `R_E2EVerify`, `R_ApiAllow`, `R_VariantGate` |

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-RSE-MEDIA` — Media Session, Decoder Supervision & Cast Ingress

**Block architecture (Diagram D6).** Traces `REQ-IF-RSE-F01`, `REQ-IF-RSE-F03`, `REQ-IF-RSE-P02`. Local media and authenticated cast sources enter a single session arbiter; decoder frame liveness and source certificates are checked before any buffer is released to `DISP` or `ZONE`. On certificate expiry or source loss the session tears down and `B1291` is reported without touching driver surfaces.

```mermaid
flowchart LR
  LOCAL["Local media store"] --> SA["R_MediaSession arbitration"]
  CAST["Authenticated cast source"] --> CI["R_CastIngress WPA3 and pin check"]
  CI -- "trusted" --> SA
  CI -- "untrusted" --> DENY["Deny and security event"]
  SA --> DEC["R_DecoderLive frame counter"]
  DEC --> BUF["Bounded media buffer"]
  BUF --> DISP["SWC-IF-RSE-DISP"]
  BUF --> ZONE["SWC-IF-RSE-ZONE"]
  DEC -- "stall or corrupt frame" --> TEAR["Session teardown and B1291"]
  DENY --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
  TEAR --> DEM
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-RSE-S02`, `REQ-IF-RSE-SEC01`.

```mermaid
flowchart TD
  TICK["10 ms media supervision tick"] --> AUTH{"Cast certificate and WPA3 ok"}
  AUTH -- "No" --> BLOCK["Block source and log security event"]
  AUTH -- "Yes" --> STATE{"E2E vehicle state valid"}
  STATE -- "No" --> LOCK["Force playback lockout default"]
  STATE -- "Yes" --> WARN{"WARNING_OVERLAY or MRM_ACTIVE"}
  WARN -- "Yes" --> SUSP["Suspend media and release focus"]
  WARN -- "No" --> LIVE{"Decoder frame alive within 50 ms illustrative"}
  LIVE -- "Yes" --> NOM["Nominal rear playback"]
  LIVE -- "No" --> TEAR["Tear down session and latch B1291"]
  BLOCK --> DEM["Report Dem and keep driver surfaces intact"]
  LOCK --> DEM
  SUSP --> DEM
  TEAR --> DEM
```

**Sequence diagram (Diagram D8).** Safety announcement suspends rear media (traces `UC-IF-RSE-02`, `REQ-IF-RSE-F02`).

```mermaid
sequenceDiagram
  participant CDC as "ECU-IF-CDC"
  participant MFM as "ECU-IF-MFM"
  participant ZONE as "SWC-IF-RSE-ZONE"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant DISP as "SWC-IF-RSE-DISP"
  participant AUD as "ECU-IF-AUD"
  CDC->>ZONE: E2E valid mrm_state and veh_speed
  MFM->>ZONE: WARNING_OVERLAY priority grant denied
  ZONE->>MEDIA: Suspend media session within 10 ms illustrative
  ZONE->>DISP: Blank rear video and show neutral pattern
  ZONE->>AUD: Release rear audio focus and duck
  DISP-->>ZONE: Suspension acknowledged
  MEDIA-->>ZONE: Decoder paused and buffer flushed
  Note over ZONE,AUD: "Driver chime and tell-tales retain priority"
  CDC->>ZONE: MRM cleared and E2E state valid
  ZONE->>MEDIA: Resume only after focus re-grant
```

**State machine (Diagram D9).** Traces `REQ-IF-RSE-F02`, `REQ-IF-RSE-E03`.

```mermaid
stateDiagram-v2
  [*] --> RSE_INIT
  RSE_INIT --> IDLE: Guest boot and E2E state accepted
  IDLE --> PLAYING: Focus granted and source authenticated
  PLAYING --> WARNING_SUSPEND: WARNING_OVERLAY or motion lockout
  WARNING_SUSPEND --> IDLE: Warning cleared and focus re-granted
  PLAYING --> LINK_FALLBACK: GMSL2 or decoder liveness lost
  LINK_FALLBACK --> IDLE: Panel resync and Dem confirmed
  IDLE --> SHED_OFF: Crank dip or thermal shedding level 1
  PLAYING --> SHED_OFF: Shed order RSE first
  SHED_OFF --> IDLE: Supply restored and variant policy ok
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_VehState` | In | `veh_speed`, `gear_state`, `power_mode`, `shed_level` | km/h, enum, enum, enum | 10 ms *(illustrative)* | CRC-8 / 4-bit counter *(illustrative)* |
| `CH_CastOffer` | In | Authenticated cast session and capability | TLS 1.3 / WPA3 | Event | Certificate pin + role allowlist |
| `CH_WarnOverlay` | In | `WARNING_OVERLAY`, `MRM_ACTIVE`, `audio_focus_token` | Enumerated | Event | E2E protected from safety island |
| `CH_FocusReq` | Out | Rear-zone focus request and release | Enumerated | Event | MACsec + SOME/IP-SD allowlist |
| `CH_PanelCmd` | Out | Rear panel surface and neutral fallback | GMSL2 video + control | 16 ms *(illustrative)* | Link CRC + frame liveness |

**Scheduling and calibration.** `MEDIA` 16 ms / event *(illustrative)*, WCET <= 6 ms *(illustrative)* in QM guest; cast teardown <= 100 ms *(illustrative)*; motion-lockout threshold and rear-video regional permission remain *(assumption)* pending OEM policy and market sign-off.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Cast source untrusted or cert expired | Pin check / TLS handshake | Deny ingress; log security event | `U0100`, `B1342` | `0x19` snapshot; `0x29` auth for `0x2E` |
| Decoder stall or corrupt frame | Decoder frame-liveness counter | Tear down session; neutral rear pattern | `B1291` | `0x19` ageing counter; `0x31` display-liveness routine |
| Focus conflict with warning overlay | `WARNING_OVERLAY` latch | Suspend rear audio and video | `B2573`, `B1291` | `0x85` denied for containment events |
| Crank dip or thermal rise | `shed_level` / on-die sensor | First load shed; release GPU and codec budgets | `U2103`, `U2101` | `0x22` DID `F195`; `0x10` extended session |

### 5.2 `SWC-IF-RSE-ZONE` — Rear Audio-Zone Arbitration & Motion Lockout

**Block architecture (Diagram D10).** Traces `REQ-IF-RSE-F02`, `REQ-IF-RSE-S01`, `REQ-IF-RSE-S03`.

```mermaid
flowchart LR
  STATE["E2E veh_speed gear_state power_mode"] --> EV["R_E2EVerify"]
  WARN["WARNING_OVERLAY and MRM_ACTIVE"] --> WL["R_MotionLock"]
  FOC["ECU-IF-MFM focus token"] --> FR["R_FocusReq"]
  EV --> WL
  WL -- "lockout active" --> SUSP["Suspend rear media and audio"]
  WL -- "nominal" --> FR
  FR --> AUD["ECU-IF-AUD rear zone duck"]
  SUSP --> AUD
  WL --> DEM["Dem DFC and SOTIF distraction log"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-RSE-P01`, `REQ-IF-RSE-S03`.

```mermaid
flowchart TD
  EVT["Focus request from rear zone"] --> E2E{"E2E CRC counter and deadline ok"}
  E2E -- "No" --> DENY["Deny focus and hold lockout default"]
  E2E -- "Yes" --> MRM{"MRM or warning overlay active"}
  MRM -- "Yes" --> SUSP["Deny focus and suspend within 10 ms illustrative"]
  MRM -- "No" --> SPD{"Speed above lockout threshold assumption"}
  SPD -- "Yes" --> VID["Inhibit driver-visible video"]
  SPD -- "No" --> TOK["Request token from MFM"]
  VID --> TOK
  DENY --> DEM["Report Dem and retain ASIL-B containment"]
  SUSP --> DEM
```

**Sequence diagram (Diagram D12).** Rear headphones and driver warning contention (traces `UC-IF-RSE-01`, `UC-IF-RSE-02`).

```mermaid
sequenceDiagram
  participant PASS as "Rear passenger"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant ZONE as "SWC-IF-RSE-ZONE"
  participant MFM as "ECU-IF-MFM"
  participant AUD as "ECU-IF-AUD"
  PASS->>MEDIA: Select movie and rear headphones
  MEDIA->>ZONE: Request rear_audio_zone
  ZONE->>MFM: Negotiate audio_focus_token
  MFM-->>ZONE: Token granted for rear zone
  ZONE->>AUD: Route rear stream over A2B daisy chain
  Note over ZONE,AUD: "Driver safety announcement arrives"
  MFM->>ZONE: Revoke token and assert duck_req
  ZONE->>AUD: Pause rear zone and release A2B slots
```

**State machine (Diagram D13).** Traces `REQ-IF-RSE-F02`, `REQ-IF-RSE-S02`.

```mermaid
stateDiagram-v2
  [*] --> ZONE_INIT
  ZONE_INIT --> E2E_WAIT: Await valid vehicle state
  E2E_WAIT --> REAR_ACTIVE: Token granted and no warning
  E2E_WAIT --> LOCKOUT: E2E fault or motion threshold exceeded
  REAR_ACTIVE --> LOCKOUT: Warning overlay or MRM active
  LOCKOUT --> E2E_WAIT: Two consecutive valid frames and Dem confirmed
  REAR_ACTIVE --> E2E_WAIT: Token released by passenger
```

**Inputs / outputs and failure handling.** `CH_VehState` (E2E 10 ms), `CH_FocusToken` (event), `CH_DuckReq` (out to `ECU-IF-AUD`), `CH_LockoutState` (out to `MEDIA` and `DISP`). On E2E loss the zone holds `LOCKOUT` and never grants focus; `0x85` cannot suppress a containment or safety DFC; `0x31` zone sweep aborts when drive state is active *(assumption)*. DTCs `B2573`, `B1291`, `U0100`, `B1342` *(illustrative)*.

### 5.3 `SWC-IF-RSE-DISP` — Rear Panel Composition & Link Supervision

**Block architecture (Diagram D14).** Traces `REQ-IF-RSE-I02`, `REQ-IF-RSE-P02`.

```mermaid
flowchart LR
  VID["Decoded video buffers"] --> COMP["R_PanelComp rear compositor"]
  SAFE["Neutral fallback pattern"] --> COMP
  COMP --> SER["GMSL2 serializer 3 or 6 Gbps illustrative"]
  SER --> PANEL["Rear panel deserialiser"]
  PANEL --> LIVE["R_LinkLive frame and link CRC"]
  LIVE -- "alive" --> COMP
  LIVE -- "timeout or CRC" --> FB["R_NeutralPattern and B1291"]
  FB --> DEM["ECU-SY-DEM"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-RSE-F03`, `REQ-IF-RSE-D02`.

```mermaid
flowchart TD
  FRAME["16 ms compositor tick"] --> LINK{"GMSL2 link CRC and frame_live ok"}
  LINK -- "Yes" --> REN["Render rear surface"]
  LINK -- "No" --> DEB{"Fault persists beyond debounce assumption"}
  DEB -- "No" --> RETRY["Retry link and hold last frame"]
  DEB -- "Yes" --> NEU["Assert neutral rear pattern and latch B1291"]
  NEU --> DEM["Store gPTP snapshot of power_mode and focus_state"]
  RETRY --> DEM
```

**Sequence diagram (Diagram D16).** Rear GMSL2 link cut recovery (traces `UC-IF-RSE-04`).

```mermaid
sequenceDiagram
  participant PANEL as "Rear panel GMSL2"
  participant DISP as "SWC-IF-RSE-DISP"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant DEM as "ECU-SY-DEM"
  DISP->>PANEL: Compose rear surface with link CRC
  PANEL--xDISP: Link CRC error and frame_live expired
  DISP->>MEDIA: Pause media stream
  DISP->>PANEL: Assert neutral fallback pattern
  DISP->>DEM: Store B1291 with gPTP snapshot
  PANEL->>DISP: Link resync and CRC clean for debounce
  DISP->>MEDIA: Request session resume
```

**State machine (Diagram D17).** Traces `REQ-IF-RSE-P02`, `REQ-IF-RSE-E03`.

```mermaid
stateDiagram-v2
  [*] --> LINK_INIT
  LINK_INIT --> RENDER: GMSL2 link CRC clean
  RENDER --> NEUTRAL: Link cut or frame-liveness timeout
  NEUTRAL --> RENDER: Resync and debounce complete
  RENDER --> SHED_OFF: Supply shedding level 1
  NEUTRAL --> SHED_OFF: Supply shedding level 1
  SHED_OFF --> LINK_INIT: Supply restored
```

**Inputs / outputs and failure handling.** `CH_DecVideo` (in), `CH_LinkState` (in from GMSL2 deserialiser), `CH_NeutralCmd` (out), `CH_RearFrameLive` (out to `GATE`). HDMI/Wi-Fi cast source hot-unplug triggers the same neutral fallback without writing to `ECU-IF-DISP` driver surfaces; DTC `B1291`, `B1342` *(illustrative)*; `0x31` rear display liveness routine gated by `0x29` / `0x27` and drive state *(assumption)*.

### 5.4 `SWC-IF-RSE-GATE` — Guest Isolation, Authorisation & Variant Policy

**Block architecture (Diagram D18).** Traces `REQ-IF-RSE-S01`, `REQ-IF-RSE-SEC02`, `REQ-IF-RSE-V01`.

```mermaid
flowchart LR
  BR["ECU-IF-CDC unidirectional bridge"] --> EV["R_E2EVerify"]
  API["VSS VISS vehicle data request"] --> AL["R_ApiAllow deny by default"]
  CFG["Signed variant and coding manifest"] --> VG["R_VariantGate dual bank"]
  HYP["Hypervisor IOMPU and budget agent"] --> EV
  EV --> POL["Isolation policy"]
  AL --> POL
  VG --> POL
  POL --> GUARD["Allowlisted SOME/IP ports and GPU budget"]
  POL --> DEM["Dem and IdsM event to ECU-SY-SOC"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-RSE-SEC01`, `REQ-IF-RSE-V03`.

```mermaid
flowchart TD
  REQ["Guest resource or data request"] --> AUTH{"Role allowlist and MACsec ok"}
  AUTH -- "No" --> QUAR["Quarantine and IdsM security event"]
  AUTH -- "Yes" --> VAR{"Variant grants function"}
  VAR -- "No" --> DEALLOC["Deny and de-allocate GPU codec budget"]
  VAR -- "Yes" --> OTA{"A/B activation in PARK with no ASIL-B latch"}
  OTA -- "No" --> HOLD["Hold current slot and reject activation"]
  OTA -- "Yes" --> PASS["Permit service and budget"]
  QUAR --> DEM["gPTP stamped event to ECU-SY-SOC"]
  DEALLOC --> DEM
```

**Sequence diagram (Diagram D20).** Unauthorised cast and service-offer quarantine (traces `UC-IF-RSE-05`, `REQ-IF-RSE-SEC02`).

```mermaid
sequenceDiagram
  participant CAST as "Handheld cast client"
  participant GATE as "SWC-IF-RSE-GATE"
  participant FW as "ECU-NW-FW"
  participant SOC as "ECU-SY-SOC"
  CAST->>GATE: SOME/IP-SD offer for rear media
  GATE->>FW: Verify role allowlist and MACsec
  FW--xGATE: Offer not on allowlist
  GATE->>CAST: Deny service binding
  GATE->>SOC: gPTP stamped IdsM event
  Note over GATE,SOC: "Safety island partitions untouched"
```

**State machine (Diagram D21).** Traces `REQ-IF-RSE-V02`, `REQ-IF-RSE-V03`.

```mermaid
stateDiagram-v2
  [*] --> GATE_INIT
  GATE_INIT --> NOMINAL: Signed manifest verified
  NOMINAL --> BUDGET_CAP: GPU or codec overrun detected
  BUDGET_CAP --> NOMINAL: Load within budget
  NOMINAL --> QUARANTINE: Unauthorised API or IOMPU fault
  QUARANTINE --> NOMINAL: Guest reset and signed boot ok
  NOMINAL --> OTA_HOLD: Activation outside PARK or ASIL-B latched
  OTA_HOLD --> NOMINAL: Rollback verified
```

**Inputs / outputs and failure handling.** `CH_VehState` (E2E), `CH_ApiReq` (VSS/VISS), `CH_Coding` (authenticated `0x2E`), `CH_GuestCmd` (budget/quarantine), `CH_SecEvent` (to `ECU-SY-SOC`). Dual-bank variant coding and RXSWIN binding per UN R156 [R11]; `0x29` APCE/ACR preferred for coding writes while `0x27` seed-key remains supported for legacy tools [R9]. DTCs `U2101`, `B1342`, `U3000` *(illustrative)*.

### 5.5 Batch SWE.4 defensive C guard (MISRA C:2025 / CERT C intent)

For `SWC-IF-RSE-ZONE` (`R_FocusReq`): static allocation, bounded loops, dual-inverted enable storage, E2E state acceptance before any rear focus request, explicit return codes and Dem guard.

```c
/* MOD-IF-RSE-FOCUS - rear audio-zone focus guard, SWE.4 illustrative */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

typedef enum {
    RSE_FOCUS_OK = 0U,
    RSE_FOCUS_E2E_ERR = 1U,
    RSE_FOCUS_WARN_ACTIVE = 2U,
    RSE_FOCUS_MOTION_LOCK = 3U,
    RSE_FOCUS_SECURE_FAULT = 4U
} Rse_FocusResult;

static uint8_t g_rse_enable = 0x5AU;
static uint8_t g_rse_enable_inv = 0xA5U;
static uint8_t g_rse_last_counter = 0U;

static uint8_t Rse_Crc8_Safe(const uint8_t *data, uint8_t len)
{
    uint8_t crc = 0xFFU;
    uint8_t i;
    uint8_t bit;
    for (i = 0U; i < len; ++i) {          /* bounded loop */
        crc ^= data[i];
        for (bit = 0U; bit < 8U; ++bit) {
            crc = ((crc & 0x80U) != 0U) ? (uint8_t)((crc << 1) ^ 0x07U)
                                        : (uint8_t)(crc << 1);
        }
    }
    return crc;
}

Rse_FocusResult Rse_RequestFocus(const uint8_t *frame, uint8_t len,
                                 bool warning_overlay, uint16_t speed_kmh,
                                 bool *focus_allowed)
{
    uint8_t rx_counter;
    uint8_t rx_crc;
    Rse_FocusResult res = RSE_FOCUS_OK;

    if ((frame == NULL) || (len < 3U) || (focus_allowed == NULL)) {
        return RSE_FOCUS_SECURE_FAULT;
    }
    *focus_allowed = false;               /* deny by default */
    if ((g_rse_enable ^ g_rse_enable_inv) != 0xFFU) {
        return RSE_FOCUS_SECURE_FAULT;    /* dual-inverted storage check */
    }
    rx_counter = (uint8_t)(frame[len - 1U] & 0x0FU);
    rx_crc = frame[len - 2U];
    if (Rse_Crc8_Safe(frame, (uint8_t)(len - 2U)) != rx_crc) {
        return RSE_FOCUS_E2E_ERR;
    }
    if (rx_counter == g_rse_last_counter) {
        return RSE_FOCUS_E2E_ERR;         /* replay or frozen frame */
    }
    g_rse_last_counter = rx_counter;
    if (warning_overlay) {
        res = RSE_FOCUS_WARN_ACTIVE;
    } else if (speed_kmh > 0U) {          /* motion lockout threshold assumption */
        res = RSE_FOCUS_MOTION_LOCK;
    } else {
        *focus_allowed = true;
    }
    if (res != RSE_FOCUS_OK) {
        /* Dem_ReportErrorStatus(DEM_RSE_FOCUS_DENIED, DEM_EVENT_STATUS_FAILED); */
    }
    return res;
}
```

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — focus-contention and load-shed view (traces `REQ-IF-RSE-P01`, `REQ-IF-RSE-F02`, `REQ-IF-RSE-E03`):

```mermaid
sequenceDiagram
  participant CDC as "ECU-IF-CDC"
  participant ISL as "HPC-COCKPIT safety island"
  participant ZONE as "SWC-IF-RSE-ZONE"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant PANEL as "Rear panel"
  CDC->>ISL: Valid E2E mrm_state and veh_speed
  ISL->>ZONE: WARNING_OVERLAY with E2E CRC and counter
  ZONE->>MEDIA: Suspend rear media within 10 ms illustrative
  ZONE->>PANEL: Blank rear video and show neutral pattern
  Note over ISL,PANEL: "Driver tell-tales never routed through RSE guest"
  CDC->>ZONE: shed_level 1 crank dip
  ZONE->>MEDIA: Release GPU codec and A2B rear zone first
```

End-to-end focus-denial budget *(illustrative pending OEM HARA)*: E2E reception and verification <= 2 ms → motion/warning arbitration <= 2 ms → rear media suspension <= 4 ms → rear panel neutral pattern <= 2 ms, total < 10 ms; motion-lockout reaction <= 50 ms *(illustrative)*. ISO 15005 dialogue priorities [R5] and ISO 15008 legibility [R6] constrain any driver-visible confirmation; the < 10 ms value is an engineering target, not a normative HMI limit. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-RSE` | Open gap / action |
|---|---|---|---|
| Rear QM entertainment on a mixed-criticality cockpit host needs FFI evidence, not hypervisor pre-certification alone | ISO 26262-9:2018 Clause 5.4.3, 5.4.10, Clause 6–7 [R8] | RSE is QM(B) contained behind ASIL-B(B) host barriers and the `ECU-IF-CDC` unidirectional bridge; no decomposition credit claimed for RSE | Complete dependent-failure analysis and IOMPU violation campaign before series sign-off |
| ISO 15005 dialogue principles and ISO 15008 legibility are standardised but not timing-normative | ISO 15005:2017 [R5], ISO 15008:2017 [R6] | Driver-visible RSE confirmations follow dialogue priority and legibility policies; <= 2 s single glance is NHTSA guideline context [R13], not an ISO 15005 numeric limit | Validate glance and legibility in vehicle; do not cite the 10 ms focus budget as normative |
| SOTIF covers intended-function distraction without internal fault | ISO 21448:2022 [R7]; ISO 15005 excludes TICS malfunctions [R5] | Zone-isolation malfunction and misleading status promotion are explicitly in scope of `HAZ-IF-RSE-009` | Complete SOTIF hazard analysis and driver-in-the-loop distraction campaign |
| A2B is a single-main daisy-chain, not a ring; bus latency is separate from DSP buffering | AD242x technical reference and A2B 1.0 solutions [R4] | Rear headphone zone uses A2B single-main daisy-chain TDMA with 16-bit SCF/SRF CRC and < 50 us bus transport at 48 kHz | Confirm node count (<= 10 discoverable subnodes on AD242x), cable length (<= 15 m per span) and segment-break reroute strategy |
| MACsec, per-SoftwareCluster UDS/SOVD and UCM rollback are real AP capabilities | AUTOSAR AP R24-11 Release Overview, Diagnostics, UCM [R1]–[R3] | `GATE` and `MEDIA` use allowlisted SOME/IP-SD, MACsec, DoIP/SOVD and signed A/B staging | Confirm stack vendor conformance to R24-11 and DoIP protocol version 4 |
| `0x27` and `0x29` are distinct UDS services in the current edition | ISO 14229-1:2026 §9.4 and §9.6 [R9] | `0x29` APCE/ACR is preferred for certificate-based coding authorization; `0x27` seed-key remains for legacy tools | Record UDS edition per ECU and tester in the diagnostic specification |
| UN R155/R156 security and update obligations apply to connected media guests | UN R155 [2025/5] [R10], UN R156 01 series [R11] | HSM key storage, gPTP-stamped IdsM events, RXSWIN DID and authenticated staging map to CSMS/SUMS controls | Confirm rollback timing, key lifecycle and privacy handling with CSMS |
| Power, thermal and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 3–12 W incremental guest power, 105 degC junction limit, 10 ms focus denial and 50 ms frame-liveness timeout are not OEM published values | Measure on selected SoC, rear panel set and thermal solution before series calibration |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (ara::com IEEE 1722 signal-service translation, transport-fault handling, MACsec, PHM, Platform Health Management) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference and A2B 1.0 Solutions (50 Mbps, 48 kHz superframe 20.83 us, < 50 us deterministic transport, 16-bit SCF/SRF CRC, single-main daisy-chain, up to 50 W bus power) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf · https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html — accessed 2026-12-26.
5. `[R5]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
6. `[R6]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
7. `[R7]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
8. `[R8]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
9. `[R9]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
13. `[R13]` NHTSA — Visual-Manual NHTSA Driver Distraction Guidelines for In-Vehicle Electronic Devices (<= 2 s single glance, <= 12 s cumulative eyes-off-road guidance) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
14. `[R14]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall, Specification of IdsM, Specification of Automotive API Gateway (VSS/VISS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
15. `[R15]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

