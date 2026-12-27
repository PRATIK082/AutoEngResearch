# ECU-IF-ICU ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-icu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md).

# ECU-IF-ICU — Infotainment Control Unit / IVI Head Unit Deep Dossier

**Canonical ID:** `ECU-IF-ICU` · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `HPC-COCKPIT` (QM guest + ASIL-B safety island) · **Placement:** `HPC` · **Safety target:** ASIL-B warning display *(illustrative pending OEM HARA)*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §6 · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** AUTOSAR AP R24-11 [R1]–[R4], ISO 15005:2017 [R5], ISO 15008:2017 [R6], ISO 26262-9:2018 [R7], UN R155 [2025/5] [R8], UN R156 [R9], ISO/SAE 21434:2021 [R10], UN R144 [R11], UN R10 [R12]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-ICU` is the consumer-facing IVI head unit and HMI shell of the D5 domain, mapped from `USER-31` in the canonical catalogue. It is not a standalone black-box head unit in the zonal target: it is a **virtualised function** hosted on `HPC-COCKPIT` as a quality-managed (QM) rich-OS guest under a Type-1 hypervisor, coexisting with an on-chip **safety island** that owns the ASIL-B warning path [R7]. The QM guest composites navigation, media, climate, phone projection and cabin settings onto the centre display over GMSL2 and accepts touch input; the safety island consumes E2E-protected vehicle state through a **unidirectional vehicle-state bridge** and drives mandatory tell-tales, AR take-over cues and acoustic warnings.

Freedom from interference (FFI) is the governing design constraint. MMU/IOMPU partitioning, budgeted CPU/GPU/memory/Ethernet scheduling and read-only safety-state publication prevent a QM guest hang, memory corruption or malicious content from violating an ASIL-B warning [R7, Clause 6 and Clause 7]. If the QM compositor freezes or renders a black screen, the safety island bypasses the guest and asserts a direct fail-safe panel pattern plus a chime request to `ECU-IF-AUD` (`DISPLAY_SAFE` state). `ECU-IF-ICU` never emits propulsion, braking or steering commands: all driver intent for drive mode, climate and routing is arbitrated through `HPC-CENTRAL`.

External content and back-end channels are never directly routed into the QM guest. `HPC-CENTRAL` terminates cellular, Wi-Fi and cloud TLS sessions, enforces a service allowlist and forwards only authenticated service payloads; in-vehicle backbone frames use MACsec with MKA [R1][R4] and UN R155 attack mitigations [R8].

Four concrete SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-ICU-SHELL`, `SWC-IF-ICU-APPRT`, `SWC-IF-ICU-THEME`; theme and legibility policy is folded into `SHELL` as a module, and `SWC-IF-ICU-VMRM` / `SWC-IF-ICU-WBRG` are added for hypervisor supervision and safety bridging):

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-ICU-VMRM` | Hypervisor / VM Resource Manager | Safety-island supervisor + QM agent | ASIL-B(B) supervisor / QM(B) agent |
| `SWC-IF-ICU-SHELL` | HMI Shell, Navigation & Media Renderer | QM guest | QM(B) intended function |
| `SWC-IF-ICU-WBRG` | Safety Warning & Cluster Bridging | Safety island | ASIL-B(B) (arbitration not decomposed) |
| `SWC-IF-ICU-APPRT` | Adaptive Runtime, Diagnostic & Update Agent | QM guest + AP diagnostic server | QM with ASIL-B containment |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-ICU` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** No actuation loop resides in the ICU; warning presentation is ASIL-B(B) *(illustrative)* with direct fail-safe panel fallback on the safety island | `G1` would activate only if a future architecture moved a hard real-time fail-safe tell-tale actuator loop to a dedicated edge ECU *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **Not active.** Antennas, microphones and class-D amplification terminate on `ZCU-FL` / `ZCU-RR` rims | Catalogue §6 places `ECU-IF-TEL`, `ECU-IF-MIC`, `ECU-IF-WIFI` on `ZCU-FL` and `ECU-IF-AMP` on `ZCU-RR` |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign or ADAS planning → `HPC` | **PASS — decisive.** Graphics composition, warning fusion, media/navigation orchestration and OTA notification consolidate on `HPC-COCKPIT` | Domain §1; [R3] SoftwareCluster updates |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **PASS — supervisor.** Safety island with independent power/clock supervision and direct panel fallback coexisting with QM guests behind FFI barriers | ISO 26262-9:2018 Clause 6 FFI and Clause 7 dependent-failure evidence required [R7]; domain §1 |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** No certified legacy cluster algorithm is carried forward into `ECU-IF-ICU` | Would activate if a certified legacy cluster module were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` upper tier; QM guest partition plus safety-island partition; `HPC-CENTRAL` mediates external channels | Catalogue §6, gates G3+G4 |
| SoC class | Cockpit SoC + Type-1 hypervisor: multi-core CPU, GPU, hardware video codec, NPU, MMU/IOMPU, on-die safety island, HSM *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11: `ara::com` (SOME/IP + SOME/IP-SD; IEEE 1722 signal-service translation; transport-fault handling; MACsec), `ara::diag` (UDS ISO 14229-1 over DoIP ISO 13400-2, SOVD), `ara::ucm`, `ara::crypto`, `ara::log`; QM rich-OS HMI guest; TLS 1.3; gPTP (IEEE 802.1AS) | [R1]–[R4]; catalogue §6 generic stack tags |
| External interfaces | 100/1000BASE-T1 backbone with MACsec and VLAN separation; CAN FD safety gateway with E2E protection; GMSL2 centre display (3 Gbps or 6 Gbps forward, 187 Mbps reverse *(illustrative benchmark)*); I2C/touch panel; A2B control via `ECU-IF-AUD`; GNSS and telematics via `ECU-IF-TEL` | [R1][R4]; D5 web evidence §3 *(illustrative)* |
| Supply voltage | 9–16 V nominal LV critical rail with ride-through for cranking dip to 2.8 V for 15 ms *(assumption)*; independent eFuse for safety island | ISO 16750-2 cold-crank example *(assumption)*; domain §3.8 |
| Electrical power | `HPC-COCKPIT` active 25–60 W, sleep < 0.5 W *(illustrative / assumption)*; safety display partition 5–15 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; on-die sensors drive GPU/CPU throttling before eFuse shedding | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 EMC immunity (BCI 20 MHz–2 GHz + 2–6 GHz for immunity-related functions *(public test scope)*), ISO 16750 / LV 124 load-dump and transient immunity | [R12]; D5 web evidence §3 |
| Timing envelope | Safety tell-tale onset < 20 ms *(illustrative)*; glass-to-command touch response < 50 ms *(illustrative)*; splash <= 1 s and user interaction <= 2 s *(illustrative historical example)*; safety surface ready before QM welcome surface *(assumption)* | Domain §3.2 `PERF-IF-001`, `PERF-IF-004`, `PERF-IF-005`; D5 web evidence §3 |
| FFI / safety allocation | Initial ASIL-B(B) warning goal decomposed to ASIL-B(B) `SWC-IF-ICU-WBRG` safety mechanism + QM(B) `SWC-IF-ICU-SHELL` intended HMI functionality; dependent-failure analysis and FFI evidence mandatory; channel arbitration retains ASIL-B(B) | ISO 26262-9:2018 Clause 5.4.9(c), 5.4.10, Clause 6–7 [R7]; *(illustrative pending OEM HARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-ICU` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Centre IVI, speed/gear/power-mode HMI warning consumer, basic media and navigation retained *(assumption)* | HUD, RSE, premium amplifier and ANC disabled *(assumption)*; cluster and eCall retained | Reduced GPU budget and single-panel GMSL2 config *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full multi-zone HMI shell, navigation, media, phone projection, rear-seat isolation *(assumption)* | All 18 D5 canonical functions enabled *(assumption)*; full A2B daisy-chain and multi-panel composition | Peak GPU/CPU budget and thermal ceiling calibrated for full load *(assumption)* |
| `VAR-CVAN-001` (commercial van) | IVI, navigation, telematics and digital-key HMI with reduced map/audio content *(assumption)* | Gesture, HUD and RSE disabled *(assumption)*; eCall retained | Larger legibility font set under ISO 15008 for cab viewing distance *(assumption)* |

Variant coding is written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R8][R9]; A/B image activation is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-ICU-01` | IG_ON / KL30 wake; cold start | `VMRM`, `WBRG`, `ECU-IF-IC`, `ECU-EN-PWR` | Verified boot brings safety island and cluster tell-tales up before any QM welcome surface is composited *(assumption order)* | `PERF-IF-004`, `SAF-IF-002`, `UC-IF-001` |
| `UC-IF-ICU-02` | ADAS take-over request / MRM state | `WBRG`, `SHELL`, `ECU-IF-HUD`, `ECU-IF-IC`, `ECU-IF-AUD` | E2E-valid AR cue and cluster tell-tale presented within FTTI *(illustrative 20 ms)* with audio ducking and chime | `FR-IF-001`, `SAF-IF-001`, `UC-IF-002` |
| `UC-IF-ICU-03` | QM compositor black screen or frozen frame | `VMRM`, `WBRG`, `ECU-IF-DISP`, `ECU-IF-AUD` | Safety island asserts direct fail-safe panel pattern and acoustic warning; media suppressed until frame-liveness recovery | `SAF-IF-003`, `IF-IF-003`, `UC-IF-003` |
| `UC-IF-ICU-04` | Driver route request under GNSS/cellular loss, or touch interaction while driving | `SHELL`, `ECU-IF-NAV`, `ECU-IF-TEL`, `HPC-CENTRAL` | Cached map and dead-reckoning guidance continue; dialogue complexity is restricted while in motion per ISO 15005 [R5] and visual legibility per ISO 15008 [R6] | `FR-IF-004`, `UC-IF-004` |
| `UC-IF-ICU-05` | Cabin hotspot or phone projection attempt | `APPRT`, `VMRM`, `ECU-NW-FW`, `ECU-SY-SEC` | Guest VLAN with no route to the safety bus; anomalous SOME/IP-SD offers quarantined | `SEC-IF-002`, `UC-IF-010` |
| `UC-IF-ICU-06` | OTA campaign notification and A/B switch | `APPRT`, `VMRM`, `ECU-SY-UCM`, `ECU-SY-BOOT` | Package staged only in `PARK` with no latched ASIL-B tell-tale; verified boot or rollback preserves cluster safety surface | `SEC-IF-004`, `UC-IF-011` |
| `UC-IF-ICU-07` | Workshop diagnostic or forensic retrieval | `APPRT`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SOC` | Authenticated UDS over DoIP or SOVD over HTTPS/TLS reads DTC/DID and gPTP-stamped snapshots; `0x85` never masks safety events | `DIAG-IF-001`, `UC-IF-012` |
| `UC-IF-ICU-08` | Cold-crank dip or junction-temperature rise | `VMRM`, `SHELL`, `ECU-EN-TSUP` | Load shed RSE → amplifier → Wi-Fi → centre display dimming while retaining cluster safety surface, eCall and digital-key wake *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-ICU-F01` | Functional | Present E2E-valid safety tell-tales and AR take-over cues with priority arbitration across centre display, cluster and HUD; QM content never pre-empts a safety surface | `FR-IF-001`, `SAF-IF-001`; ISO 15005 dialogue priority [R5] | ATP warning-matrix and priority-contention test | `ECU-IF-ICU`, `ECU-IF-IC`, `ECU-IF-HUD` |
| `REQ-IF-ICU-F02` | Functional | Composite navigation, media, climate and phone-projection surfaces; request ducking and route chimes around a failed speaker group; enforce driver dialogue and glance policies | `FR-IF-002`, `FR-IF-004`; ISO 15005 [R5], ISO 15008 [R6] | ATP focus-contention and visual-legibility review | `ECU-IF-ICU`, `ECU-IF-AUD`, `ECU-IF-NAV` |
| `REQ-IF-ICU-F03` | Functional | Continue route guidance from cached map on GNSS/cellular loss and dispatch cabin intents only through `HPC-CENTRAL` after occupancy plausibility | `FR-IF-004`; safety-bus isolation *(assumption)* | ATP offline-navigation and negative actuation test | `ECU-IF-ICU`, `ECU-IF-NAV`, `HPC-CENTRAL` |
| `REQ-IF-ICU-P01` | Performance / timing | Safety tell-tale onset from valid producer packet to panel render below 20 ms *(illustrative)* and within OEM FTTI *(assumption)* | `PERF-IF-001` *(illustrative)* | STP worst-case GPU/CPU-load HIL latency measurement | `ECU-IF-ICU`, `ECU-IF-IC` |
| `REQ-IF-ICU-P02` | Performance / timing | Glass-to-command response for centre-display touch input below 50 ms *(illustrative)* under concurrent media and navigation load | `PERF-IF-005` *(illustrative)*; [R6] legibility context | STP load-swept touch-to-photon measurement | `ECU-IF-ICU`, `ECU-IF-DISP` |
| `REQ-IF-ICU-P03` | Performance / timing | Safety island, cluster tell-tale path and direct panel fallback ready before any QM guest welcome surface is visible *(assumption)*; full usable boot <= 2 s *(illustrative historical example)* | `PERF-IF-004` *(assumption)*; D5 web evidence §3 *(illustrative)* | STP boot-order trace with delayed QM guest | `ECU-IF-ICU`, `ECU-IF-CDC` |
| `REQ-IF-ICU-S01` | Safety (ISO 26262) | Safety Goal `SG-D5-001` *(illustrative ASIL-B)*: present mandatory warnings within FTTI; decompose into ASIL-B(B) `WBRG` safety mechanism and QM(B) `SHELL` intended function with dependent-failure analysis and FFI evidence; arbitration/switching retains ASIL-B(B) | ISO 26262-9:2018 Clause 5.4.9(c), 5.4.10, Clause 6–7 [R7]; `SAF-IF-001`, `SAF-IF-004` *(illustrative)* | HAZ HARA/FTA/FMEDA/DFA review plus ATP safety assessment | `ECU-IF-ICU`, `ECU-IF-IC` |
| `REQ-IF-ICU-S02` | Safety (ISO 26262) | `tell-tale_req`, `ar_overlay`, `mrm_state`, `veh_speed`, `gear_state` and `power_mode` carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames hold last valid tell-tale or a defined fail-safe default and report a DTC | `SAF-IF-002` *(illustrative)*; ISO 26262 E2E practice [R7] | STP CRC/counter/deadline fault injection | `ECU-IF-ICU`, `ECU-IF-CDC` |
| `REQ-IF-ICU-S03` | Safety (ISO 26262) | Compositor frame-liveness and black-screen supervision; on timeout the safety island drives a direct fail-safe panel pattern and requests an acoustic warning; diagnostic `0x85` never suppresses ASIL-B tell-tale events | `SAF-IF-003`, `DIAG-IF-004`; [R6] image-instability context | STP frame-freeze and black-screen injection with `0x85` denial test | `ECU-IF-ICU`, `ECU-IF-DISP`, `ECU-IF-AUD` |
| `REQ-IF-ICU-SEC01` | Security (ISO/SAE 21434 / UN R155) | External content and back-end channels use mutual TLS 1.3 with certificate pinning through `HPC-CENTRAL`; no QM guest holds an unmediated internet route; TARA covers back-end spoofing and malicious content injection | `SEC-IF-001`; UN R155 para 7.3.3 and 7.3.7 [R8]; [R10] | STP rogue-certificate and direct-route negative test | `ECU-IF-ICU`, `HPC-CENTRAL` |
| `REQ-IF-ICU-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone traffic protected by MACsec (IEEE 802.1AE) with MKA and VLAN separation; SOME/IP-SD offers restricted to a firewall allowlist; anomalous offers quarantined and logged | `SEC-IF-002`; AUTOSAR AP R24-11 MACsec guidelines [R1][R4]; UN R155 [R8] | STP rogue SOME/IP-SD and MACsec key-rekey test | `ECU-IF-ICU`, `ECU-NW-FW`, `ECU-SY-SEC` |
| `REQ-IF-ICU-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` / `0x27` authentication precedes `0x2E` coding or `0x31` routine execution; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | `SEC-IF-005`; UN R155 Annex 5 Table B2 M11 [R8]; [R10] | STP unauthorized-write rejection and log readback | `ECU-IF-ICU`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-ICU-D01` | Diagnostics (UDS / DoIP / SOVD) | Per-SoftwareCluster UDS server instances share a single DoIP transport; services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` plus SOVD over HTTPS/TLS supported | `DIAG-IF-001`; AUTOSAR AP R24-11 SWS Diagnostics [R2] | ITP multi-cluster addressing and SOVD authorization test | `ECU-IF-ICU`, `ECU-NW-DIAG` |
| `REQ-IF-ICU-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `B1291`, `B1342`, `U0100`, `U3000`, `U2101`, `U2103`, `B22A1`, `B2573` *(illustrative OEM assignments)*; DID `F190` VIN and `F195` software version; occurrence/ageing counters and gPTP-stamped snapshot of `power_mode`, `veh_speed`, `frame_live` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; [R2] | ITP fault-latency and snapshot readback | `ECU-IF-ICU`, `ECU-SY-DEM` |
| `REQ-IF-ICU-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for display liveness and speaker sweep aborts when safety-relevant drive state is active *(assumption)*; `0x85` mask request denied for ASIL-B events | `DIAG-IF-004` *(assumption)*; [R2] | ITP routine-abort and negative-response `0x31` / `0x85` test | `ECU-IF-ICU`, `ECU-SY-DCM` |
| `REQ-IF-ICU-V01` | Configuration / variant | Variant content for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` follows §1.4; disabled functions are not merely hidden but de-allocated from GPU and service budgets *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant-matrix BOM and service-allocation check | `ECU-IF-ICU` |
| `REQ-IF-ICU-V02` | Configuration / variant | Variant coding written only under authenticated `0x2E` into dual-bank storage and bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R9]; [R2] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-ICU`, `ECU-SY-UCM` |
| `REQ-IF-ICU-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched ASIL-B tell-tale; signed image verification, resource check and rollback to previous slot preserve the cluster safety surface | `SEC-IF-004`; AUTOSAR AP R24-11 SWS UCM [R3]; UN R156 [R9] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-ICU`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-ICU-I01` | Interface | Service communication uses SOME/IP + SOME/IP-SD over `ara::com` events, methods and fields with network byte order; IEEE 1722 signal-service translation and transport-fault handling applied where signal bridging is configured | `IF-IF-001`; AUTOSAR AP R24-11 [R1] | ITP service-discovery and byte-order golden-vector test | `ECU-IF-ICU`, `ECU-NW-CGW` |
| `REQ-IF-ICU-I02` | Interface | Safety HMI signals carried over E2E-protected CAN FD gateway or direct safety-island I/O; compositor exposes `surface_prio`, `frame_live` and `gmsl2_link_state` with direct-panel fallback bypassing QM guests | `IF-IF-002`, `IF-IF-003`; [R1] | ITP E2E golden vectors and fallback-path switching | `ECU-IF-ICU`, `ECU-IF-DISP`, `ECU-IF-IC` |
| `REQ-IF-ICU-I03` | Interface | Physical units `km/h` for `veh_speed`, `degC` for `amp_temp`, `dBm` for `tel_rssi`, big-endian multi-byte SOME/IP payloads *(assumption)*; gPTP time base for fault snapshots | `IF-IF-005` *(assumption)*; [R1] | ITP unit/sign-convention and time-sync audit | `ECU-IF-ICU`, `ECU-NW-TSYNC` |
| `REQ-IF-ICU-E01` | Environmental / EMC / thermal / power | EMC type approval and electrical-disturbance immunity per UN R10; ISO 16750 / LV 124 load-dump and cold-crank ride-through to 2.8 V for 15 ms *(assumption)* without cluster backlight flicker | `ENV-IF-001`; [R12]; D5 web evidence §3 *(assumption)* | STP BCI, load-dump and cold-crank bench test | `ECU-IF-ICU` |
| `REQ-IF-ICU-E02` | Environmental / EMC / thermal / power | Junction temperature limit 105 degC *(illustrative)*; 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; on-die sensors enforce CPU/GPU throttle before eFuse shutdown | `ENV-IF-003`, `ENV-IF-004` *(illustrative)* | STP thermal-chamber and power-measurement test | `ECU-IF-ICU`, `ECU-EN-TSUP` |
| `REQ-IF-ICU-E03` | Environmental / EMC / thermal / power | Load-shed order RSE → amplifier → Wi-Fi → centre display dimming while retaining cluster safety surface, eCall and digital-key wake *(assumption)* | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and retained-function audit | `ECU-IF-ICU`, `ECU-EN-PWR` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-ICU-001` | Domain charter: present mandatory driver warnings with FFI from QM content; authenticated external connectivity; no propulsion or braking authority | `ATP-IF-ICU-DOM-001` | Architecture, regulatory scope and variant matrix review against `UC-IF-ICU-01`–`08` | `ECU-IF-ICU` |
| `SYS.1` | `SYS1-IF-ICU-002` | Vehicle-level Safety Goal `SG-D5-001` *(illustrative ASIL-B)*; ISO 15005/15008 HMI obligations [R5][R6]; UN R155/R156 cyber and update obligations [R8][R9] | `ATP-IF-ICU-SYS1-002` | Driver-visible warning matrix, legibility compliance and negative propulsion-command test | `ECU-IF-ICU`, `ECU-IF-IC` |
| `SYS.2` | `SYS2-IF-ICU-003` | TSR/FTTI allocation, G3+G4 host placement, E2E safety channel, unidirectional bridge, MACsec backbone and load-shed order *(illustrative)* | `STP-IF-ICU-SYS2-003` | CRC/counter/deadline injection, IOMPU violation, crank dip and supply-shed order | `ECU-IF-ICU`, `HPC-COCKPIT` |
| `HWE` | `HWE-IF-ICU-004` | Cockpit SoC safety island with independent clock/power supervision, MMU/IOMPU, GMSL2 deserialiser, panel touch controller, HSM, eFuse and thermal sensors | `STP-IF-ICU-HWE-004` | GMSL2 link cut, IOMPU fault, secure-element tamper and junction-temperature limit | `ECU-IF-ICU` |
| `SWE.1` | `SWE1-IF-ICU-005` | SSR: E2E checks, frame-liveness supervision, dialogue priority, TLS/MACsec supervision, UCM authenticity/rollback, Dem reporting and gPTP snapshots | `ATP-IF-ICU-SWE1-005` | SSR conformance including rogue service offers, pin rejection and snapshot readback | `ECU-IF-ICU` |
| `SWE.2` | `SWE2-IF-ICU-006` | AP/CP SWC partitioning (`VMRM`, `SHELL`, `WBRG`, `APPRT`), `ara::com` ports, `ara::diag` SoftwareCluster instances, scheduling and CPU/GPU/memory budgets *(illustrative)* | `ITP-IF-ICU-SWE2-006` | `ara::com` integration, service restart, byte-order vectors and multi-cluster DM addressing [R2] | `ECU-IF-ICU` |
| `SWE.3` | `SWE3-IF-ICU-007` | Module design: resource-budget arbiter, dialogue/priority state machines, E2E verifier, dual-inverted safety storage, OTA staging gate, error codes and return contracts | `UTP-IF-ICU-SWE3-007` | Boundary counter wrap, priority tie, watchdog escalation and rollback-gate unit cases | `ECU-IF-ICU` |
| `SWE.4` | `SWE4-IF-ICU-008` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted enable storage, CRC/counter guard before actuation, MISRA C:2025 and CERT C compliance | `UTP-IF-ICU-SWE4-008` | Bit-flip injection, null/short-frame inputs and static-analysis clean report | `ECU-IF-ICU` |
| `HAZ` | `HAZ-IF-ICU-009` | HARA hazards: suppressed or spoofed warning, delayed tell-tale, black screen, QM-to-ASIL cascading failure, malicious content injection | `STP-IF-ICU-HAZ-009` | HARA/FTA/FMEDA/dependent-failure analysis and FFI independence evidence [R7] | `ECU-IF-ICU` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-ICU-DOM-001` | `DOM` | Domain charter and variant content | CEV/PSUV/CVAN matrix; regulatory applicability | `**Status**: Approved` |
| `ATP-IF-ICU-SYS1-002` | `SYS.1` | Vehicle-visible HMI, ISO 15005/15008 dialogue and legibility, no actuation authority | Warning visibility matrix; negative command test | `**Status**: Approved` |
| `ATP-IF-ICU-SWE1-005` | `SWE.1` | SSR conformance and diagnostic behaviour | E2E verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-ICU-SYS2-003` | `SYS.2` | Host allocation, FFI, E2E, thermal/power and shedding | E2E injection; IOMPU violation; crank dip | `**Status**: Approved` |
| `STP-IF-ICU-HWE-004` | `HWE` | Board-level safety mechanisms and power supervision | GMSL2 link cut; thermal derate; HSM tamper | `**Status**: Approved` |
| `STP-IF-ICU-HAZ-009` | `HAZ` | Safety goal coverage and dependent-failure controls | FTA/FMEDA/DFA; ASIL-B(B) + QM(B) independence | `**Status**: Approved` |
| `ITP-IF-ICU-SWE2-006` | `SWE.2` | SWC integration over `ara::com`, CAN FD gateway, GMSL2 and DoIP/SOVD | Service-discovery failover; golden E2E vectors; DM addressing | `**Status**: Approved` |
| `UTP-IF-ICU-SWE3-007` | `SWE.3` | Module state machines, priority arbitration and OTA staging gate | Counter wrap; priority tie; focus denial; rollback gate | `**Status**: Approved` |
| `UTP-IF-ICU-SWE4-008` | `SWE.4` | Defensive C/C++ units, dual-inverted storage and static bounds | Bit-flip injection; short-frame input; MISRA/CERT clean | `**Status**: Approved` |

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-ICU-001 with ATP-IF-ICU-DOM-001"]
  SYS1["SYS.1 SYS1-IF-ICU-002 with ATP-IF-ICU-SYS1-002"]
  SYS2["SYS.2 SYS2-IF-ICU-003 with STP-IF-ICU-SYS2-003"]
  HWE["HWE HWE-IF-ICU-004 with STP-IF-ICU-HWE-004"]
  HAZ["HAZ HAZ-IF-ICU-009 with STP-IF-ICU-HAZ-009"]
  SWE1["SWE.1 SWE1-IF-ICU-005 with ATP-IF-ICU-SWE1-005"]
  SWE2["SWE.2 SWE2-IF-ICU-006 with ITP-IF-ICU-SWE2-006"]
  SWE3["SWE.3 SWE3-IF-ICU-007 with UTP-IF-ICU-SWE3-007"]
  SWE4["SWE.4 SWE4-IF-ICU-008 with UTP-IF-ICU-SWE4-008"]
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

Diagram D1 — `ECU-IF-ICU` system block architecture (traces `SYS2-IF-ICU-003`, `HWE-IF-ICU-004`, `REQ-IF-ICU-S01`, `REQ-IF-ICU-I02`):

```mermaid
flowchart LR
  subgraph PROD["Vehicle state producers"]
    ADAS["HPC-ADAS MRM and AR overlay"]
    CHAS["ECU-CH-ESC and ECU-CH-SRS"]
    PWR["ECU-EN-PWR power mode"]
    TEL["ECU-IF-TEL GNSS and radio status"]
  end
  subgraph HOST["HPC-COCKPIT virtualised host"]
    HYP["Type-1 hypervisor MMU IOMPU and budget scheduler"]
    SAFE["ASIL-B safety island and independent clock"]
    VMRM["SWC-IF-ICU-VMRM VM Resource Manager"]
    WBRG["SWC-IF-ICU-WBRG Safety Warning and Cluster Bridging"]
    QM["QM rich OS guest"]
    SHELL["SWC-IF-ICU-SHELL HMI Navigation and Media Renderer"]
    APPRT["SWC-IF-ICU-APPRT Adaptive Runtime Diagnostic and Update"]
  end
  subgraph OUT["Displays and acoustics"]
    CENTRE["Centre display over GMSL2"]
    CLUS["ECU-IF-IC digital cluster"]
    HUD["ECU-IF-HUD head-up display"]
    AUD["ECU-IF-AUD ducking and chime"]
  end
  subgraph EXT["Mediated external interfaces"]
    CGW["HPC-CENTRAL service gateway and firewall"]
    UCM["ECU-SY-UCM and ECU-SY-OTA"]
    DEM["ECU-SY-DEM and ECU-SY-SOC"]
  end
  ADAS -- "E2E protected CAN FD or SOME/IP" --> SAFE
  CHAS -- "E2E protected gateway" --> SAFE
  PWR -- "power_mode" --> SAFE
  SAFE --> VMRM
  VMRM -- "unidirectional vehicle-state bridge" --> WBRG
  WBRG -- "ASIL-B(B) tell-tale and AR cue" --> CLUS
  WBRG -- "ASIL-B(B) warning priority" --> HUD
  WBRG -- "surface_prio and frame_live" --> HYP
  WBRG -- "direct fail-safe panel pattern" --> CENTRE
  WBRG -- "ducking and chime request" --> AUD
  HYP -- "budgeted CPU GPU memory" --> QM
  QM --> SHELL
  QM --> APPRT
  SHELL -- "composited surfaces" --> HYP
  HYP -- "GMSL2 priority surface" --> CENTRE
  TEL -- "SOME/IP over MACsec" --> CGW
  CGW -- "authenticated content only" --> APPRT
  APPRT --> SHELL
  UCM -- "signed A/B image" --> APPRT
  VMRM --> DEM
  WBRG --> DEM
  APPRT --> DEM
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-ICU placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No warning presentation only" --> G2{"G2 regional high-channel I/O"}
  G2 -- "No antennas and amplifiers on ZCU rims" --> G3{"G3 cross-zone graphics fusion and OTA"}
  G3 -- "Yes centre HMI and graphics" --> G4{"G4 safety supervisor and variant portability"}
  G4 -- "Yes safety island with independent supply" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place on HPC-COCKPIT with G3 plus G4"]
  G1 -- "Yes future edge fail-safe loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes future certified legacy cluster" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-ICU-VMRM` | Hypervisor partition setup, CPU/GPU/memory/Ethernet budgets, frame-liveness watchdog, guest hang quarantine, load shedding | ASIL-B(B) supervisor / QM(B) agent | 10 ms supervisor, 100 ms report | `R_PartGuard`, `R_BudgetArb`, `R_FrameLive`, `R_GuestRestart` |
| `SWC-IF-ICU-SHELL` | HMI shell, navigation and media composition, ISO 15005 dialogue prioritisation, ISO 15008 legibility/theme policy, touch handling | QM(B) intended function | 16 ms / event | `R_DialogGuarded`, `R_SurfaceComp`, `R_ThemeLegibility`, `R_TouchInput` |
| `SWC-IF-ICU-WBRG` | Unidirectional vehicle-state bridge, E2E CRC/counter/deadline verification, warning priority arbitration, dual-inverted safety storage, direct fail-safe pattern | ASIL-B(B) (arbitration not decomposed) | 10 ms / event | `R_E2EVerify`, `R_WarnArb`, `R_TellTaleDispatch`, `R_FailSafePattern` |
| `SWC-IF-ICU-APPRT` | `ara::com` service binding, `ara::diag` UDS/DoIP/SOVD, `ara::ucm` A/B staging, TLS/MACsec supervision, security-event logging | QM with ASIL-B containment | 20 ms / event | `R_ServiceBind`, `R_DiagDispatch`, `R_UcmStage`, `R_SecEvent` |

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-ICU-VMRM` — Hypervisor / VM Resource Manager

**Block architecture (Diagram D6).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-P03`, `REQ-IF-ICU-E03`. The supervisor runs in the safety island and holds the authoritative partition configuration; a lightweight QM agent reports guest load. IOMPU violations, budget overrun or frame-liveness expiry escalate to quarantine and controlled guest restart, while the safety island keeps the direct panel fallback armed.

```mermaid
flowchart LR
  CFG["Signed hypervisor partition manifest"] --> PG["R_PartGuard MMU IOMPU setup"]
  MON["On-die thermal and current sensors"] --> BA["R_BudgetArb CPU GPU memory and Ethernet"]
  AGENT["QM guest load agent"] --> BA
  BA --> FL["R_FrameLive compositor heartbeat"]
  FL --> DEC{"Budget or liveness breach"}
  DEC -- "No" --> OK["Guest nominal and safety island armed"]
  DEC -- "Yes transient" --> SHED["Load shed RSE amp Wi-Fi display dim"]
  DEC -- "Yes persistent or IOMPU fault" --> QR["R_GuestRestart quarantine and reset"]
  QR --> SAFE["Safety island direct fail-safe pattern"]
  BA --> DEM["Dem event and gPTP snapshot"]
  QR --> DEM
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-ICU-S03`, `REQ-IF-ICU-E02`.

```mermaid
flowchart TD
  TICK["10 ms supervisor tick"] --> IOMPU{"IOMPU violation"}
  IOMPU -- "Yes" --> LOCK["Quarantine guest and lock safety surface"]
  IOMPU -- "No" --> TEMP{"Junction above 105 degC illustrative"}
  TEMP -- "Yes" --> THROT["GPU CPU throttle and DTC B1342"]
  TEMP -- "No" --> BUDGET{"Budget overrun for 3 cycles assumption"}
  BUDGET -- "Yes" --> SHED["Shed RSE then amp then Wi-Fi then dim"]
  BUDGET -- "No" --> LIVE{"frame_live within 50 ms illustrative"}
  LIVE -- "Yes" --> NOM["Nominal"]
  LIVE -- "No" --> ESC["Escalate to WBRG DISPLAY_SAFE"]
  THROT --> DEM["Report Dem and keep tell-tales intact"]
  SHED --> DEM
  ESC --> DEM
```

**Sequence diagram (Diagram D8).** Guest hang, quarantine and recovery (traces `UC-IF-ICU-03`, `REQ-IF-ICU-S03`).

```mermaid
sequenceDiagram
  participant GUEST as QM HMI guest
  participant VMRM as SWC-IF-ICU-VMRM
  participant WBRG as SWC-IF-ICU-WBRG
  participant DISP as ECU-IF-DISP
  participant DEM as ECU-SY-DEM
  GUEST->>VMRM: Report 16 ms frame heartbeat
  VMRM->>DISP: Poll frame_live and surface_prio
  DISP--xVMRM: Heartbeat missing for 50 ms illustrative
  VMRM->>WBRG: Assert compositor_liveness_fault
  WBRG->>DISP: Claim direct fail-safe panel pattern
  WBRG->>VMRM: Acknowledge safety surface held
  VMRM->>GUEST: Quarantine IOMPU and stop GPU budget
  VMRM->>GUEST: Controlled restart after 500 ms assumption
  VMRM->>DEM: Store B1291 with power_mode snapshot
  GUEST->>VMRM: Heartbeat restored and signed boot ok
  VMRM->>WBRG: Clear liveness fault after debounce
```

**State machine (Diagram D9).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-E03`.

```mermaid
stateDiagram-v2
  [*] --> VM_INIT
  VM_INIT --> GUARD: Manifest signature verified
  GUARD --> BUDGET_BREACH: Budget overrun detected
  BUDGET_BREACH --> LOAD_SHED: Shed order active
  LOAD_SHED --> GUARD: Load within budget and temperature nominal
  GUARD --> GUEST_QUARANTINE: IOMPU violation or liveness timeout
  GUEST_QUARANTINE --> GUEST_RESTART: Safety surface acknowledged by WBRG
  GUEST_RESTART --> GUARD: Guest signed boot and heartbeat stable
  GUEST_QUARANTINE --> LOAD_SHED: Thermal or supply shedding active
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_PartManifest` | In | Signed partition and budget manifest | AP manifest | Event | Signature + HSM |
| `CH_GuestLoad` | In | CPU, GPU, memory and frame heartbeat | Percent and ms | 100 ms *(illustrative)* | QM + monotonic counter |
| `CH_SensorTemp` | In | `soc_temp`, `current_draw` | degC, A | 10 ms *(illustrative)* | Hardware sensor parity |
| `CH_VMGuardCmd` | Out | Quarantine, budget cap, restart request | Enumerated | Event | Dual-inverted enable |
| `CH_LivenessFault` | Out | `compositor_liveness_fault` to `WBRG` | Boolean | Event | ASIL-B(B) direct wire |

**Scheduling and calibration.** Supervisor 10 ms cyclic on safety island *(illustrative)*, ≤ 2 ms WCET *(illustrative)*, isolated core and independent watchdog; QM agent 100 ms *(illustrative)*. Calibration: GPU/CPU budget caps per variant *(illustrative)*, frame-liveness timeout 50 ms *(illustrative)*, transient overrun debounce 3 cycles *(assumption)*, guest restart delay 500 ms *(assumption)*, throttle start 95 degC and junction limit 105 degC *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| QM guest hang or black screen | `frame_live` timeout | Quarantine guest; `WBRG` direct fail-safe pattern | `B1291`, `B1342` | `0x19` snapshot; `0x31` display-liveness routine |
| IOMPU / MMU violation | Hypervisor trap | Lock safety surface; suppress QM DMA | `B1342`, `U3000` | `0x22` DID `F195`; security event log |
| Thermal or supply overrun | On-die sensor / eFuse | Throttle then shed RSE → amp → Wi-Fi → dim | `B1342`, `U2103` | `0x19` occurrence counter; `0x85` denied for safety events |
| Watchdog starvation | Independent safety watchdog | Reset QM guest; retain cluster tell-tales | `U3000` | `0x10` extended session for forensic read |

### 5.2 `SWC-IF-ICU-SHELL` — HMI Shell, Navigation & Media Renderer

**Block architecture (Diagram D10).** Traces `REQ-IF-ICU-F01`, `REQ-IF-ICU-F02`, `REQ-IF-ICU-P02`, `REQ-IF-ICU-V01`. Runs entirely in the QM guest as the QM(B) intended function of the ASIL-B(B) + QM(B) decomposition [R7]. `R_DialogGuarded` enforces ISO 15005 dialogue principles (timing/priorities, simplicity, controllability, error tolerance) [R5]; `R_ThemeLegibility` (domain baseline `SWC-IF-ICU-THEME` module) enforces ISO 15008 contrast, colour combination, character dimensions and image instability limits [R6].

```mermaid
flowchart LR
  TOUCH["Touch panel and voice intent"] --> TI["R_TouchInput debounce and plausibility"]
  NAV["SWC-IF-ICU-APPRT nav and media services"] --> DG["R_DialogGuarded priority and motion lockout"]
  TI --> DG
  WBRG["SWC-IF-ICU-WBRG safety overlay request"] --> DG
  DG --> TH["R_ThemeLegibility ISO 15005 and ISO 15008 checks"]
  TH --> SC["R_SurfaceComp compositor client"]
  SC --> HYP["Hypervisor GMSL2 priority surface"]
  DG --> DUCK["Ducking and audio focus request"]
  DUCK --> AUD["ECU-IF-AUD"]
  SC --> DEM["Dem B1291 and B2573"]
```

**Decision flowchart (Diagram D11).** Traces `UC-IF-ICU-02`, `UC-IF-ICU-04`, ISO 15005 [R5] and ISO 15008 [R6].

```mermaid
flowchart TD
  EV["Surface or input event"] --> SAF{"ASIL-B(B) warning overlay active"}
  SAF -- "Yes" --> SUP["Suppress non-safety popups and request ducking"]
  SAF -- "No" --> MOT{"Vehicle in motion indicative"}
  MOT -- "Yes" --> GLANCE{"Single glance and cumulative budget OK"}
  GLANCE -- "No" --> RESTRICT["Restrict to simple dialogue and display warning"]
  GLANCE -- "Yes" --> LEG{"Contrast font size and instability within ISO 15008"}
  LEG -- "No" --> THEME["Apply safe theme fallback and log B2573"]
  LEG -- "Yes" --> RENDER["Render navigation or media surface"]
  MOT -- "No" --> RENDER
  SUP --> RENDER
  RESTRICT --> RENDER
  THEME --> RENDER
```

**Sequence diagram (Diagram D12).** Touch-to-render, warning pre-emption and compositor fallback (traces `REQ-IF-ICU-P02`, `REQ-IF-ICU-S03`).

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant SHELL as SWC-IF-ICU-SHELL
  participant WBRG as SWC-IF-ICU-WBRG
  participant HYP as Hypervisor compositor
  participant AUD as ECU-IF-AUD
  participant DISP as Centre display
  DRV->>SHELL: Touch route selection
  SHELL->>SHELL: R_DialogGuarded checks motion and glance budget
  SHELL->>HYP: Request navigation surface commit
  HYP->>DISP: Present frame over GMSL2
  DISP-->>DRV: Visual feedback within 50 ms illustrative
  WBRG->>SHELL: Pre-empt with ASIL-B(B) take-over cue
  SHELL->>AUD: Request media ducking
  SHELL->>HYP: Release priority surface
  HYP->>DISP: Composite warning surface at high priority
  Note over HYP,DISP: If no frame ack within liveness timeout WBRG drives direct panel pattern
```

**State machine (Diagram D13).** Traces `REQ-IF-ICU-F02`, `REQ-IF-ICU-V01`.

```mermaid
stateDiagram-v2
  [*] --> SHELL_OFF
  SHELL_OFF --> SHELL_BOOT: QM guest verified boot
  SHELL_BOOT --> SHELL_IDLE: Compositor handshake complete
  SHELL_IDLE --> SHELL_NAV_MEDIA: Driver route or media request
  SHELL_NAV_MEDIA --> SHELL_WARNING: ASIL-B(B) overlay pre-emption
  SHELL_WARNING --> SHELL_NAV_MEDIA: Warning cleared and debounced
  SHELL_NAV_MEDIA --> SHELL_RESTRICTED: Motion lockout or glance budget exhausted
  SHELL_RESTRICTED --> SHELL_NAV_MEDIA: Vehicle parked or task simplified
  SHELL_NAV_MEDIA --> SHELL_FALLBACK: VMRM liveness fault
  SHELL_WARNING --> SHELL_FALLBACK: Surface commit timeout
  SHELL_FALLBACK --> SHELL_BOOT: VMRM guest restart
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TouchRaw` | In | Touch coordinates and gesture ID | px and enum | 16 ms *(illustrative)* | Debounce + range check |
| `CH_MediaNavService` | In | SOME/IP nav and media events via `ara::com` | Network byte order | Event | MACsec + allowlist |
| `CH_WarnOverlay` | In | `surface_prio`, `warning_id` from `WBRG` | Enum | Event | ASIL-B(B) direct channel |
| `CH_VehMotion` | In | `veh_speed`, `gear_state` from bridge | km/h, enum | 20 ms *(illustrative)* | E2E CRC/counter |
| `CH_SurfaceCommit` | Out | Compositor layer and theme content | Wayland-like buffer | 16 ms *(illustrative)* | Frame-liveness ack |
| `CH_FocusRequest` | Out | Ducking priority and chime route | Enum | Event | QM request to `ECU-IF-AUD` |

**Scheduling and calibration.** 16 ms render cycle *(illustrative)*, ≤ 6 ms WCET *(illustrative)* on QM guest GPU/CPU budget; touch event priority above media decode. Calibration: single-glance <= 2 s and cumulative eyes-off-road <= 12 s *(NHTSA visual-manual guideline, secondary)*, motion lockout threshold 5 km/h *(assumption)*, contrast and character-height margins per ISO 15008 [R6], debounce 60 ms *(assumption)*, variant font set per §1.4.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Compositor black screen or frozen frame | `frame_live` expiry in `VMRM` | Release priority surface; `WBRG` direct fail-safe pattern | `B1291` | `0x19` snapshot; `0x31` display-liveness routine |
| Contrast / luminance / instability regression | `R_ThemeLegibility` self-check and end-of-line test | Fall back to safe theme; driver warning retained | `B2573` | `0x22` DID `F195`; `0x2E` theme coding under auth |
| Touch stuck or implausible coordinate | `R_TouchInput` range and debounce guard | Ignore channel; keep warning controls reachable | `B1342` | `0x19` occurrence counter |
| Invalid variant theme or map content | Authenticated `0x2E` and signature check | Reject activation; keep dual-bank valid image | `U2101`, `U2103` | `0x27` / `0x29` auth required; `0x85` denied for safety events |

### 5.3 `SWC-IF-ICU-WBRG` — Safety Warning & Cluster Bridging

**Block architecture (Diagram D14).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-S02`, `REQ-IF-ICU-S03`, `REQ-IF-ICU-I02`. Resident on the ASIL-B safety island; the unidirectional vehicle-state bridge accepts only verified producer frames and never permits QM guest writes to safety storage. Warning priority arbitration and channel selection are **not** ASIL-decomposed: the switching element retains ASIL-B(B) per ISO 26262-9:2018 Clause 5.4.9 Note 3 and Clause 5.4.10 [R7].

```mermaid
flowchart LR
  CAN["E2E CAN FD gateway and direct safety I/O"] --> E2E["R_E2EVerify CRC counter deadline"]
  DDS["HPC-ADAS MRM and AR overlay"] --> E2E
  E2E --> ARB["R_WarnArb priority and plausibility"]
  INV["Dual-inverted safety storage"] --> ARB
  ARB --> DISP["R_TellTaleDispatch cluster HUD centre"]
  ARB --> AUD["Ducking and chime request to ECU-IF-AUD"]
  ARB --> FS["R_FailSafePattern direct panel bypass"]
  LIVE["frame_live from VMRM"] --> FS
  ARB --> DEM["Dem B1291 B1342 U0100 U3000"]
  E2E --> DEM
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-ICU-S02`, ISO 26262-9 [R7].

```mermaid
flowchart TD
  RX["Receive vehicle state or warning packet"] --> CRC{"CRC and rolling counter valid"}
  CRC -- "No" --> HOLD["Hold last valid tell-tale or fail-safe default"]
  CRC -- "Yes" --> DL{"Deadline within FTTI budget"}
  DL -- "No" --> HOLD
  DL -- "Yes" --> INVCHECK{"Dual-inverted storage consistent"}
  INVCHECK -- "No" --> SAFE["Assert DISPLAY_SAFE and report U3000"]
  INVCHECK -- "Yes" --> PRIO{"Higher priority than active warning"}
  PRIO -- "Yes" --> OVERRIDE["Override active tell-tale and duck media"]
  PRIO -- "No" --> KEEP["Keep active tell-tale with debounce"]
  HOLD --> DEM["Report U0100 or U3000 snapshot"]
  OVERRIDE --> DEM
  SAFE --> DEM
```

**Sequence diagram (Diagram D16).** ADAS take-over cue, cluster tell-tale and ducking (traces `UC-IF-ICU-02`, `UC-IF-ICU-03`).

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant WBRG as SWC-IF-ICU-WBRG
  participant CLUS as ECU-IF-IC and ECU-IF-HUD
  participant SHELL as SWC-IF-ICU-SHELL
  participant AUD as ECU-IF-AUD
  participant DEM as ECU-SY-DEM
  ADAS->>WBRG: Publish mrm_state and ar_overlay with CRC and counter
  WBRG->>WBRG: R_E2EVerify deadline and dual-inverted storage
  WBRG->>SHELL: Reserve centre safety surface
  WBRG->>AUD: Request ducking and chime
  AUD-->>WBRG: Chime active acknowledgement
  WBRG->>CLUS: Dispatch E2E protected tell-tale and AR cue
  CLUS-->>WBRG: Render acknowledgement within 20 ms illustrative
  Note over WBRG,CLUS: On missed acknowledgement WBRG asserts direct fail-safe panel pattern
  WBRG->>DEM: Store U0100 if producer frames lost
```

**State machine (Diagram D17).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-S03`.

```mermaid
stateDiagram-v2
  [*] --> BRG_INIT
  BRG_INIT --> BRG_ARMED: Dual-inverted storage and clock monitor ok
  BRG_ARMED --> BRG_WARNING: Valid high-priority warning
  BRG_WARNING --> BRG_ARMED: Warning cleared and debounced
  BRG_ARMED --> BRG_FAILSAFE: E2E loss or frame_live timeout
  BRG_WARNING --> BRG_FAILSAFE: Render acknowledgement timeout
  BRG_FAILSAFE --> BRG_ARMED: Producer E2E and compositor stable
  BRG_FAILSAFE --> BRG_LOCKOUT: Persistent storage mismatch or supply fault
  BRG_LOCKOUT --> BRG_INIT: Safety-island reset and self-test
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TellTaleReq` | In | `tell-tale_req`, `ar_overlay`, `mrm_state` | E2E PDU | 10 ms *(illustrative)* / event | CRC-8, 4-bit counter, deadline *(illustrative)* |
| `CH_VehState` | In | `veh_speed`, `gear_state`, `power_mode` | km/h, enum | 20 ms *(illustrative)* | CRC + counter via unidirectional bridge |
| `CH_FrameLive` | In | `frame_live`, `surface_prio` from `VMRM` | Boolean, enum | 10 ms *(illustrative)* | Safety-island direct wire |
| `CH_TellTaleOut` | Out | Cluster and HUD tell-tale command | E2E PDU | 10 ms *(illustrative)* | CRC + counter |
| `CH_FailSafePanel` | Out | Direct panel safety pattern | Parallel / GMSL2 bypass | Event | Dual-inverted enable |
| `CH_DuckReq` | Out | Acoustic warning and ducking request | Enum | Event | Safety-island direct wire |

**Scheduling and calibration.** 10 ms cyclic on safety island *(illustrative)*, ≤ 3 ms WCET *(illustrative)*; event-driven warning pre-emption with independent watchdog and clock monitor. Calibration: FTTI allocation < 20 ms *(illustrative)*, E2E CRC-8 / 4-bit counter / 100 ms timeout *(illustrative)*, warning priority ladder MRM > SRS/eCall > chassis > powertrain > driver information *(assumption)*, fail-safe render-ack timeout 20 ms *(illustrative)*, clear debounce 500 ms *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Lost or corrupted producer frame | CRC, counter or deadline fail | Hold last valid tell-tale or fail-safe default | `U0100` | `0x19` with `power_mode` and `veh_speed` snapshot |
| Dual-inverted safety storage mismatch | Complementary bit check | Lock into `BRG_FAILSAFE` and halt QM updates | `B1342`, `U3000` | `0x22` DID `F190`; `0x31` tell-tale self-test aborted while driving |
| One-shot arbitration or channel fault | Render-ack and tell-tale feedback | Direct fail-safe pattern plus acoustic chime | `B1291` | `0x85` explicitly denied for ASIL-B tell-tale events |
| Stale vehicle state across sleep/wake | Power-mode and counter epoch check | Suppress navigation popups until bridge resync | `U0100`, `U2103` | `0x10` session + `0x19` ageing counters |

### 5.4 `SWC-IF-ICU-APPRT` — Adaptive Runtime, Diagnostic & Update Agent

**Block architecture (Diagram D18).** Traces `REQ-IF-ICU-SEC01`–`SEC03`, `REQ-IF-ICU-D01`–`D03`, `REQ-IF-ICU-V02`, `REQ-IF-ICU-V03`. Integrates `ara::com`, `ara::diag` and `ara::ucm` [R1]–[R3], enforces MACsec/MKA and TLS pinning via `HPC-CENTRAL`, and mediates UDS / SOVD and A/B update staging.

```mermaid
flowchart LR
  CGW["HPC-CENTRAL MACsec VLAN and TLS tunnel"] --> SB["R_ServiceBind ara::com SOME/IP SD allowlist"]
  SB --> DD["R_DiagDispatch ara::diag UDS DoIP SOVD"]
  HSM["ECU-SY-HSM keys and signature"] --> AUTH["0x27 0x29 authentication and 0x2E coding"]
  AUTH --> DD
  DD --> DEM["ECU-SY-DEM and DID F190 F195"]
  UCM["ECU-SY-UCM and ECU-SY-OTA"] --> US["R_UcmStage A B verify and RXSWIN"]
  AUTH --> US
  US --> GATE{"PARK and no latched ASIL-B tell-tale"}
  GATE -- "Yes" --> ACT["Activate new slot and report version"]
  GATE -- "No" --> REJ["Defer staging and keep active slot"]
  DD --> SEC["R_SecEvent gPTP log to ECU-SY-SOC"]
  SB --> SEC
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-ICU-SEC03`, `REQ-IF-ICU-D03`, `REQ-IF-ICU-V03`.

```mermaid
flowchart TD
  REQ["Incoming diagnostic OTA or service request"] --> SOURCE{"MACsec and TLS pin verified"}
  SOURCE -- "No" --> QUAR["Quarantine and security event log"]
  SOURCE -- "Yes" --> AUTH{"0x29 or 0x27 authorization granted"}
  AUTH -- "No" --> NEG["UDS negative response and event log"]
  AUTH -- "Yes" --> TYPE{"Request type"}
  TYPE -- "Coding 0x2E" --> BANK["Dual-bank write bound to RXSWIN"]
  TYPE -- "Routine 0x31" --> DRIVE{"Safety-relevant drive state active"}
  DRIVE -- "Yes" --> ABORT["Abort routine with negative response"]
  DRIVE -- "No" --> RUN["Run display liveness or speaker sweep"]
  TYPE -- "OTA activation" --> PARK{"PARK and no latched ASIL-B tell-tale"}
  PARK -- "No" --> DEFER["Defer activation and retain active slot"]
  PARK -- "Yes" --> VER["Verify signature and resources then switch A B"]
  QUAR --> DEM["Report U2103 or U2101"]
  NEG --> DEM
```

**Sequence diagram (Diagram D20).** Authenticated diagnostic and A/B update (traces `UC-IF-ICU-06`, `UC-IF-ICU-07`, UN R155 M16 [R8], UN R156 [R9]).

```mermaid
sequenceDiagram
  participant TST as Workshop tester
  participant GW as ECU-NW-DIAG and ECU-SY-DCM
  participant APPRT as SWC-IF-ICU-APPRT
  participant WBRG as SWC-IF-ICU-WBRG
  participant UCM as ECU-SY-UCM and ECU-SY-OTA
  participant SOC as ECU-SY-SOC
  TST->>GW: DoIP 0x29 authentication request
  GW->>APPRT: Forward to SoftwareCluster diagnostic server
  APPRT->>APPRT: Verify HSM signature and certificate
  APPRT-->>TST: Positive 0x29 and 0x22 F190 F195 data
  UCM->>APPRT: Stage signed A B package with RXSWIN
  APPRT->>WBRG: Query latched ASIL-B tell-tale
  WBRG-->>APPRT: No latched tell-tale in PARK assumption
  APPRT->>UCM: Resource check and activation approval
  Note over APPRT,UCM: Interrupted activation rolls back to previous verified slot
  APPRT->>SOC: gPTP stamped security event and version record
```

**State machine (Diagram D21).** Traces `REQ-IF-ICU-V02`, `REQ-IF-ICU-V03`, `REQ-IF-ICU-SEC02`.

```mermaid
stateDiagram-v2
  [*] --> AP_BOOT
  AP_BOOT --> AP_RUN: Verified boot and MACsec link up
  AP_RUN --> AP_DIAG_SESSION: Authenticated 0x29 or 0x27 session
  AP_DIAG_SESSION --> AP_RUN: Session closed or timeout
  AP_RUN --> AP_OTA_STAGE: Signed package and RXSWIN received
  AP_OTA_STAGE --> AP_VERIFY: PARK and no latched ASIL-B tell-tale
  AP_VERIFY --> AP_RUN: Signature valid and A B switch committed
  AP_VERIFY --> AP_ROLLBACK: Verification or power cut failure
  AP_ROLLBACK --> AP_RUN: Previous verified slot active
  AP_OTA_STAGE --> AP_RUN: Safety tell-tale latched so staging deferred
  AP_RUN --> AP_QUARANTINE: Rogue SOME/IP SD or MACsec MKA failure
  AP_QUARANTINE --> AP_BOOT: Security reset and key re-agreement
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_SomeIpSd` | In/Out | SOME/IP-SD offers and `ara::com` events | Network byte order | Event | MACsec + firewall allowlist [R1][R4] |
| `CH_DiagReq` | In | UDS ISO 14229-1 over DoIP and SOVD HTTPS/TLS | ISO 14229 / REST | Event | `0x29` / `0x27` auth [R2] |
| `CH_UcmPackage` | In | Signed A/B SoftwareCluster image and RXSWIN | Binary + version | Event | Signature + HSM + rollback [R3][R9] |
| `CH_SafetyLatch` | In | Latched ASIL-B tell-tale status from `WBRG` | Boolean | Event | Safety-island direct wire |
| `CH_DemEvent` | Out | DTC, DID `F190`/`F195`, gPTP snapshot | AUTOSAR DM | Event | Diagonal DM instance per SoftwareCluster [R2] |
| `CH_SecEvent` | Out | Security event to `ECU-SY-SOC` | gPTP-stamped record | Event | UN R155 para 7.3.7 [R8] |

**Scheduling and calibration.** Diagnostic dispatch 20 ms *(illustrative)*, UCM staging event-driven with resource check before activation; DoIP TCP port 13400 shared by per-SoftwareCluster diagnostic server instances [R2]. Calibration: UDS session activation < 2 s *(illustrative)*, `0x29` / `0x27` retry lockout *(assumption)*, MKA re-key threshold per AUTOSAR guidance [R4], RXSWIN version string binding *(assumption)*, `0x85` safety-event mask permanently denied.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Rogue SOME/IP-SD or MACsec MKA failure | Allowlist and MKA state monitor | Quarantine peer; keep safety bridge intact | `U2103` | `0x19` security event; SOVD error response |
| TLS certificate pin rejection | Mutual TLS 1.3 handshake via `HPC-CENTRAL` | Drop channel; no content injection | `U2103` | `0x22` DID `F195`; log to `ECU-SY-SOC` |
| Invalid or interrupted A/B image | Signature, resource check and verified boot | Rollback to previous verified slot | `U2101`, `B1342` | `0x31` / `0x29` auth; RXSWIN readback |
| Unauthorized coding or routine during drive | `0x29` / `0x27` denial and drive-state gate | Negative response; dual-bank unchanged | `U2101` | `0x2E` / `0x31` negative response `0x33`/`0x22` *(illustrative)* |

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — boot-order and warning timing view (traces `REQ-IF-ICU-P01`, `REQ-IF-ICU-P03`, `REQ-IF-ICU-S03`):

```mermaid
sequenceDiagram
  participant PWR as ECU-EN-PWR
  participant ISL as Safety island VMRM and WBRG
  participant QM as QM guest SHELL
  participant PANEL as Centre display and cluster
  PWR->>ISL: KL30 wake and independent supply stabilised
  ISL->>PANEL: Direct fail-safe tell-tale surface ready first
  ISL->>QM: Release verified guest boot
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: QM welcome surface only after safety surface confirmed
  ISL->>QM: Valid E2E warning packet arrives
  QM->>PANEL: Composite warning surface within 20 ms illustrative
  Note over ISL,PANEL: On frame ack miss ISL bypasses QM and drives direct panel pattern
```

End-to-end FTTI budget *(illustrative pending OEM HARA)*: E2E reception and verification ≤ 2 ms → warning arbitration ≤ 2 ms → compositor or direct panel presentation ≤ 10 ms → acoustic chime request ≤ 5 ms, total < 20 ms; touch-to-photon ≤ 50 ms under concurrent media and navigation load *(illustrative)*. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-ICU` | Open gap / action |
|---|---|---|---|
| Mixed-criticality HMI needs FFI evidence, not only hypervisor pre-certification | ISO 26262-9:2018 Clause 5.4.3, 5.4.10, Clause 6–7 [R7] | ASIL-B(B) + QM(B) decomposition is permitted only with dependent-failure analysis and independence evidence; arbitration switching retains ASIL-B(B) | Complete DFA and IOMPU violation campaign before claiming decomposition benefit |
| Driver dialogue and visual presentation are standardised but not timing-normative | ISO 15005:2017 [R5], ISO 15008:2017 [R6] | Dialogue priority, simplicity, error tolerance, contrast, character dimensions and image instability are addressed in `SHELL`; 20 ms FTTI and 50 ms touch budgets are engineering targets *(illustrative)* | Validate glance and legibility in vehicle with ISO 15008 test procedures; do not cite 20 ms as a normative HMI limit |
| AP R24-11 features used by the ICU are real standard concepts | AUTOSAR AP R24-11 Release Overview and SWS Diagnostics [R1][R2] | MACsec, IEEE 1722 signal-service translation, transport-fault handling, per-SoftwareCluster diagnostic servers sharing DoIP and SOVD match [R1][R2] | Confirm stack vendor conformance to R24-11 and DoIP amendment 2023 protocol version 4 |
| Secure update and forensic logging are type-approval obligations | UN R155 [2025/5] para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16 [R8]; UN R156 [R9] | HSM key storage, authenticated A/B staging, RXSWIN binding and gPTP-stamped security events map to M11/M16 and SUMS | Confirm rollback timing and security-event privacy handling with CSMS |
| Boot-order and power numbers are not published by OEMs | D5 web evidence §3 *(illustrative / assumption)* | 25–60 W active, < 0.5 W sleep, 105 degC junction and <= 2 s usable boot are engineering placeholders | Measure on selected SoC, panel set and thermal solution; revise before series calibration |
| Catalogue stack tags include proprietary OS names | Catalogue §6 | This dossier uses neutral generic terms (QM rich OS guest, Type-1 hypervisor) to keep vendor neutrality; mapping to a concrete certified VMM and QM OS remains a platform decision | Reconcile generic stack tags with platform selection in variant coding record |

---
`ECU-IF-ICU` tell-tale integrity and render-deadline controls address `G5-017`, `G5-018`, `G5-021`, `G5-022`, `W7-005` and `W7-007` on shared-SoC QM–ASIL coexistence.

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec support, DDS protocols) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Explanation of MACsec and MKA Protocols implementation and configuration guidelines (IEEE 802.1AE, MKA, VLAN bypass, re-key, security-event logging) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf — accessed 2026-12-26.
5. `[R5]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
6. `[R6]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
7. `[R7]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table A1 threats 12.1–13.1 and Table B2 mitigations M16/M11/M3) — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
10. `[R10]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA and lifecycle requirements) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 144 — Accident Emergency Call Systems (context for retained eCall safety surface during cockpit load shedding) — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

