# D5 — Infotainment, Connectivity & HMI V-Model Domain Specification

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Level coverage:** `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D5 architecture baseline](../../01c-sdv-zonal-architecture/domains/05-infotainment-connectivity-hmi.md)  
**Toolchain contract (plain-code references, local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.  

---

## 1. Scope, charter and regulatory envelope

D5 is the only domain where quality-managed consumer software and safety-relevant driver information share one physical compute host (`HPC-COCKPIT`), and where external radio exposure (cellular, Wi-Fi, Bluetooth, UWB, GNSS, C-V2X relay) is widest. The two governing engineering problems are therefore **freedom from interference (FFI)** between QM guests and an ASIL-B *(illustrative allocation)* safety island, and **authenticated external connectivity** under ISO/SAE 21434 [R7], UN R155 [R5], UN R156 [R6] and ISO 24089 practices.

Placement follows the G1–G5 gates of the architectural baseline: `HPC-COCKPIT` consolidates graphics, fusion and service orchestration (G3) plus a safety supervisor with independent power/clock supervision (G4); `ZCU-FL` terminates antennas, microphones, eCall and the digital-key secure element (G2+G4); `ZCU-RR` terminates the digital audio ring and class-D amplification (G2); `HPC-CENTRAL` mediates all back-end, OTA and security channels so no cockpit QM guest holds an unmediated internet route. **G1** (hard real-time ASIL-D edge loop) and **G5** (retained certified legacy black-box ECU) are not triggered by the 18 D5 entries *(assumption)*; they become active only if a future architecture separates a fail-safe tell-tale actuator loop onto a dedicated edge ECU or carries forward a certified legacy cluster module.

Regulatory anchors specific to D5: **UN R144 Rev.1** for Accident Emergency Call Components/Devices/Systems and its ten-element Minimum Set of Data (MSD) in Annex 12 Table 11 [R12], **ETSI TS 126 267 / 3GPP TS 26.267** for the 140-byte in-band modem over the cellular voice channel [R13], and **EU Regulation 2015/758** plus **Commission Delegated Regulation 2025/1871** for the 112-based eCall MSD and 5 + 60 + 5 min backup-power endurance [R14]; **ISO 15005:2017** for driver dialogue management while in motion [R8], **ISO 15008:2017** for image quality and legibility of dynamic visual presentation [R9], and **ISO 16505:2019/Amd 1:2021** where a display presents camera-monitor/mirror-replacement imagery [R15]; **3GPP TS 23.287 Release 16** over PC5 (LTE/NR sidelink) and Uu (unicast) for connectivity relay context [R10][R11]; **UN R10 07 series** with the paragraph 3.1.8 RF-band/power/antenna statement and 20 MHz–6 GHz immunity [R17]; and **AUTOSAR AP R24-11** Firewall, IdsM and Automotive API Gateway (VSS/VISS) for guest API authorisation [R16]. Normative eCall transport is the in-band voice modem (or a documented NG-eCall IMS path) on an independent supply; mutual TLS 1.3 applies to back-end and OTA channels, not to the legacy circuit-switched eCall MSD. D5 never emits propulsion or braking commands: all driver intent for drive mode, climate and routing is arbitrated through `HPC-CENTRAL`.

---

## 2. Use-case catalogue (UC-IF-*)

| Use case ID | Actor / trigger | Primary D5 IDs | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-IF-001` | IG_ON / KL30 wake; cold start | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC` | `ECU-EN-PWR`, `ECU-BD-PEPS` | Verified boot brings the safety island and cluster tell-tales up before any QM welcome surface is composited *(assumption order)* | `FR-IF-001`, `PERF-IF-004`, `SAF-IF-002` |
| `UC-IF-002` | ADAS take-over request / MRM state | `ECU-IF-HUD`, `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-IF-AUD` | `HPC-ADAS`, `ECU-SY-SAFE`, `ECU-IF-MFM` | E2E-valid AR cue and cluster tell-tale presented within FTTI *(illustrative 200 ms)* with audio ducking and chime | `FR-IF-001`, `SAF-IF-001`, `SAF-IF-002`, `PERF-IF-001` |
| `UC-IF-003` | Compositor black-screen or frozen frame | `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD` | `ECU-SY-DEM`, `ECU-IF-AUD` | Safety island asserts direct fail-safe tell-tale pattern and acoustic warning; media suppressed until frame-liveness recovery | `SAF-IF-003`, `IF-IF-003`, `DIAG-IF-003` |
| `UC-IF-004` | Driver route request; GNSS or cellular loss | `ECU-IF-NAV`, `ECU-IF-MFM`, `ECU-IF-TEL` | `ECU-NW-TSYNC`, `ECU-CH-ESC` | Turn-by-turn guidance continues from cached map and dead-reckoning feed *(assumption)*; eCall path remains independent | `FR-IF-004`, `PERF-IF-003`, `ENV-IF-004` |
| `UC-IF-005` | Voice wake-word or 3D hand gesture | `ECU-IF-MIC`, `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MFM` | `ECU-AD-DMS`, `ECU-BD-CLIM-Z`, `HPC-CENTRAL` | Intent dispatched through `HPC-CENTRAL` only after occupancy and gaze plausibility; never routes to safety actuation *(assumption)* | `FR-IF-004`, `SEC-IF-005`, `IF-IF-002` |
| `UC-IF-006` | Authenticated handset approach; unlock | `ECU-IF-DKEY`, `ECU-IF-WIFI` | `ECU-BD-PEPS`, `ECU-SY-HSM` | Distance-bound UWB ranging and certificate verification precede SecOC access token; replay or relay denied | `FR-IF-005`, `SEC-IF-003` |
| `UC-IF-007` | SRS crash signal or manual SOS press | `ECU-IF-ECL`, `ECU-IF-TEL` | `ECU-CH-SRS`, `ECU-NW-CGW` (best-effort only) | Ten-element MSD (automatic activation, test call, position trust, vehicle type, VIN, propulsion storage type, timestamp, latitude, longitude, direction per UN R144 Rev.1 Annex 12 Table 11 [R12]), encoded within <= 140 bytes and sent via ETSI TS 126 267 in-band modem over voice [R13], with 5 + 60 + 5 min backup supply [R14] and no `HPC-CENTRAL` dependency | `FR-IF-003`, `SAF-IF-005`, `ENV-IF-002` |
| `UC-IF-008` | Cabin audio playback and ANC | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-ANC`, `ECU-IF-MIC` | `ECU-PT-VCU`, `ECU-IF-MFM` | A2B single-main daisy-chain TDMA streams (< 50 us bus transport [R18]) with phase-cancelled road noise; warning ducking overrides media and reroutes chimes around a failed subordinate/segment | `FR-IF-002`, `PERF-IF-002`, `ENV-IF-003` |
| `UC-IF-009` | Rear passenger media session | `ECU-IF-RSE`, `ECU-IF-MFM`, `ECU-IF-DISP` | `ECU-IF-AUD` | Rear audio zone and display remain isolated; rear content cannot pre-empt driver tell-tales or centre safety surfaces | `FR-IF-002`, `VAR-IF-003`, `IF-IF-005` |
| `UC-IF-010` | Cabin hotspot or phone projection | `ECU-IF-WIFI`, `ECU-IF-ICU` | `ECU-NW-FW`, `ECU-SY-SEC` | Guest VLAN with WPA3 and no route to the safety bus; anomalous SOME/IP offers are quarantined | `SEC-IF-002`, `VAR-IF-004`, `IF-IF-001` |
| `UC-IF-011` | OTA campaign notification and A/B switch | `ECU-SY-UCM`, `ECU-IF-ICU`, `ECU-IF-CDC`, `ECU-IF-DISP` | `ECU-SY-OTA`, `ECU-SY-BOOT`, `ECU-SY-HSM` | Package staged only in `PARK` with no latched ASIL-B tell-tale; verified boot or rollback to previous slot preserves the cluster safety surface | `SEC-IF-004`, `DIAG-IF-004`, `VAR-IF-004` |
| `UC-IF-012` | Tester diagnostic or forensic retrieval | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-IF-CDC` | `ECU-SY-DEM`, `ECU-SY-SOC`, `ECU-NW-TSYNC` | Authenticated UDS over DoIP or SOVD over HTTPS/TLS reads DTC/DID and gPTP-stamped cockpit fault snapshots; `0x85` never masks safety events | `DIAG-IF-001`, `DIAG-IF-002`, `SEC-IF-005` |

---

## 3. Mandatory requirement catalogue (all 8 types)

All rows cite canonical IDs and standards. Engineering numbers not directly quoted from a cited standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R12]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-IF-001` | The domain shall present E2E-valid safety tell-tales and AR take-over cues with priority arbitration across cluster, HUD and compositor surfaces | SG-D5-001; ISO 26262 HARA allocation *(illustrative ASIL-B)*; [R8] dialogue priority principles | ATP HIL warning matrix, priority inversion injection, driver-visible capture | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP`, `ECU-IF-CDC` |
| `FR-IF-002` | The domain shall arbitrate audio focus, duck media on safety announcements and route chimes to retained A2B daisy-chain subordinates | `UC-IF-008`, `UC-IF-009`; audio-zone isolation *(assumption)*; A2B single-main multi-subordinate topology [R18] | ATP focus-contention test; A2B daisy-chain break chime reroute test | `ECU-IF-MFM`, `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-RSE` |
| `FR-IF-003` | On automatic SRS trigger or manual SOS press, the eCall module shall autonomously transmit the ten-element UN R144 Rev.1 Annex 12 MSD (<= 140 bytes) over the ETSI TS 126 267 in-band voice modem or a documented NG-eCall IMS path, establish bidirectional audio on an independent supply, and indicate a fault if unavailable without depending on `HPC-CENTRAL` | UN R144 Rev.1 Parts Ia/Ib/II/III and Annex 12 Table 11 [R12]; ETSI TS 126 267 [R13]; EU 2015/758 [R14] | ATP network-simulator MSD field and byte-cap check, speech-channel extraction, impact sled functional check and HPC-unavailable test [R12][R13] | `ECU-IF-ECL`, `ECU-IF-TEL`, `ECU-IF-IC` |
| `FR-IF-004` | Navigation, voice and gesture shall operate with offline fallbacks and dispatch cabin intents only through `HPC-CENTRAL` after driver-occupancy plausibility | [R8] dialogue suitability while in motion; safety-bus isolation *(assumption)* | ATP GNSS-denied and cloud-denied scenario; intent-bus allowlist check | `ECU-IF-NAV`, `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MIC` |
| `FR-IF-005` | Digital key shall verify distance-bound UWB ranging and certificate validity before issuing a SecOC access token to `ECU-BD-PEPS` | UN R155 Annex threat coverage for keyless entry [R5]; ISO/SAE 21434 TARA [R7] | ATP relay-attack and replay-counter test with secure element | `ECU-IF-DKEY`, `ECU-IF-WIFI`, `ECU-IF-CDC` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-IF-001` | Safety tell-tale onset from E2E-valid producer packet to panel render shall be below 20 ms *(illustrative)* and within the OEM FTTI *(assumption)* | Baseline D5 timing envelope *(illustrative)* | STP worst-case CPU-load HIL latency measurement | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP` |
| `PERF-IF-002` | A2B daisy-chain transport latency is < 50 us at 48 kHz main sync [R18]; DSP/ducking buffer and focus switch shall complete below 10 ms *(illustrative)*; amplifier thermal derate shall act before output-stage shutdown *(assumption)* | AD242x deterministic transport [R18]; DSP buffer envelope *(illustrative)* | STP bus-transport measurement plus audio-loop latency and derate ramp test | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-ANC`, `ECU-IF-MIC` |
| `PERF-IF-003` | SOME/IP-SD subscription and service takeover shall complete within 100–500 ms *(illustrative)*; cellular failover to Wi-Fi or cached map shall preserve active route guidance *(assumption)* | Baseline D5 service-discovery envelope *(illustrative)* | STP link-drop failover and service-restart test | `ECU-IF-TEL`, `ECU-IF-NAV`, `ECU-IF-WIFI`, `ECU-IF-MFM` |
| `PERF-IF-004` | The safety island, cluster tell-tale path and direct panel fallback shall be ready before any QM guest surface is visible during boot *(assumption)* | G4 supervisor boot-order policy *(assumption)* | STP boot-order trace with delayed QM guest | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC` |
| `PERF-IF-005` | Glass-to-command response for centre-display touch input shall stay below 50 ms *(illustrative)* under concurrent media and navigation load | Baseline D5 display envelope *(illustrative)*; [R9] legibility context | STP load-swept touch-to-photon measurement | `ECU-IF-DISP`, `ECU-IF-ICU`, `ECU-IF-NAV` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-IF-001` | Safety Goal `SG-D5-001`: the vehicle shall present mandatory warnings and AR take-over cues within the allocated FTTI *(illustrative ASIL-B)* | ISO 26262:2018 HARA/Safety Goal; baseline D5 *(illustrative allocation)* | ATP+FTA/FTA-derived HIL fault-injection campaign | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP` |
| `SAF-IF-002` | Every `tell-tale_req`, `ar_overlay` and `mrm_state` packet shall carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall hold the last valid tell-tale or a defined fail-safe default and report a Dem event | ISO 26262 Part 6 E2E practice; baseline D5 E2E profile *(illustrative)* | STP CRC/counter/deadline fault injection on CAN FD and SOME/IP | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-CDC`, `HPC-ADAS` |
| `SAF-IF-003` | The compositor shall supervise frame liveness and black-screen conditions; on timeout the safety island shall drive a direct fail-safe panel pattern and request an acoustic warning | Baseline D5 `DISPLAY_SAFE` safe state *(illustrative)*; [R9] | STP compositor hang and GMSL2 link-cut injection | `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-AUD` |
| `SAF-IF-004` | Hypervisor MMU/IOMPU isolation, budgeted CPU/memory/Ethernet scheduling and a unidirectional vehicle-state bridge shall demonstrate FFI between QM guests and the ASIL-B safety island | ISO 26262:2018 Part 6 Annex D/E FFI *(illustrative partition budget)* | STP resource-starvation and DMA/IOMPU violation tests | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-ICU` |
| `SAF-IF-005` | Under low-voltage load shedding, cluster safety surfaces, eCall and digital-key wake shall be retained last *(assumption order)*; where a backup supply is fitted, eCall shall survive the impact profile and operate >= 5 min voice + 60 min registered idle/call-back + >= 5 min voice | UN R144 Rev.1 paras 7.6.1 / 17.6.4 / 26.7.1 and Annexes 9/11 [R12]; EU 2025/1871 [R14]; load-shedding order *(assumption)* | STP supply dip, eFuse shed sequence, sled test and backup-power endurance verification [R12][R14] | `ECU-IF-ECL`, `ECU-IF-IC`, `ECU-IF-DKEY`, `ECU-IF-AMP` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-IF-001` | External back-end and OTA channels shall use mutual TLS 1.3 with certificate pinning; normative eCall MSD transport remains the in-band voice modem [R13] or authenticated NG-eCall IMS path and shall not be gated on cockpit TLS credentials; TARA shall cover cellular stalking, IMSI catching, cloud ASR privacy and back-end spoofing | ISO/SAE 21434 Clause 15 TARA [R7]; UN R155 [R5]; ETSI TS 126 267 [R13] | STP rogue-base-station and invalid-certificate penetration test plus eCall-without-TLS-credential check | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-VR`, `ECU-IF-ICU` |
| `SEC-IF-002` | Backbone traffic shall be protected by MACsec and VLAN separation; SOME/IP service offers shall be restricted to a firewall allowlist enforced at `HPC-CENTRAL`, with IdsM event reporting | AUTOSAR AP R24-11 Communication Management MACsec [R1], Firewall and IdsM [R16]; UN R155 [R5] | STP rogue SOME/IP-SD injection, MACsec key-rollover and IdsM alert test | `ECU-IF-CDC`, `ECU-IF-TEL`, `ECU-IF-WIFI`, `ECU-IF-MFM` |
| `SEC-IF-006` | Non-AUTOSAR cockpit guest access to vehicle data shall pass through the AUTOSAR AP Automotive API Gateway (VSS/VISS) with authorisation checks, deny-by-default allowlisting and security-event reporting to `ECU-SY-SOC` | AUTOSAR AP R24-11 Automotive API Gateway [R16]; UN R155 [R5] | STP unauthorised VISS path/role test and gateway audit-log check | `ECU-IF-ICU`, `ECU-IF-MFM`, `ECU-IF-CDC`, `ECU-SY-SEC` |
| `SEC-IF-003` | Digital-key keys and SecOC keys shall reside in a secure element/HSM; UWB ranging shall enforce distance-bound and rolling-counter checks against relay and replay | UN R155 key-storage control M11 [R5]; ISO/SAE 21434 [R7] | STP UWB relay/replay bench with HSM fault injection | `ECU-IF-DKEY`, `ECU-IF-WIFI`, `ECU-SY-HSM` |
| `SEC-IF-004` | Cockpit A/B software images shall be authenticated and version-reported by UCM, with RXSWIN recording, resource check, validation and rollback to a known functional state | AUTOSAR AP R24-11 SWS UCM [R3]; UN R156 [R6] | STP signed/unsigned package, interrupted flash and rollback test | `ECU-IF-ICU`, `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-SY-OTA` |
| `SEC-IF-005` | Microphone paths shall have a hardware mute interlock and user-visible recording indication *(assumption)*; diagnostic writes shall require `0x29` authentication and security events shall be gPTP-stamped to `ECU-SY-SOC` | UN R155 incident monitoring [R5]; AUTOSAR AP R24-11 DM authorization [R2] | STP mute-bypass, unauthorized `0x2E` and audit-log integrity test | `ECU-IF-MIC`, `ECU-IF-VR`, `ECU-IF-ANC`, `ECU-SY-DEM` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-IF-001` | Each D5 SoftwareCluster diagnostic function shall expose UDS ISO 14229-1 services through a per-cluster diagnostic server instance sharing the DoIP ISO 13400-2 transport, and support SOVD over HTTPS/TLS where AP is present | AUTOSAR AP R24-11 SWS Diagnostics [R2]; EXP SOVD [R4] | ITP+STP UDS/SOVD conformance and multi-cluster addressing test | `ECU-IF-ICU`, `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-TEL` |
| `DIAG-IF-002` | DFC/DTC memory shall store occurrence and ageing counters plus gPTP-stamped snapshots of `power_mode`, `veh_speed` and `tls_session_state` *(illustrative snapshot set)* | Baseline D5 diagnostics contract *(illustrative)*; [R2] | ITP fault-latch, snapshot and ageing test | All 18 D5 canonical IDs via `ECU-SY-DEM` |
| `DIAG-IF-003` | Representative DTCs shall include `U0100`, `B1291`, `B1342`, `U3000`, `B22A1`, `B2573`, `U2101` and `U2103` *(illustrative OEM DTC assignments)*, with DID `F190` VIN, `F195` software version and an explicit RXSWIN plus integrity-validation-data DID readable via standard OBD/DoIP/UDS interface | Baseline D5 DTC table *(illustrative OEM DTCs)*; UN R156 para 7.2.1.2.2 RXSWIN readability [R6] | STP DTC injection/readback, RXSWIN DID read via OBD and integrity-validation-data check | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-AMP`, `ECU-IF-MIC`, `ECU-IF-ICU`, `ECU-IF-CDC` |
| `DIAG-IF-004` | Routine Control `0x31` (speaker sweep, display liveness, eCall self-test, UWB ranging calibration) shall abort when safety-relevant drive state is active *(assumption)*; `0x85` shall never suppress ASIL-B tell-tale events | Baseline D5 routine interlock *(assumption)*; [R2] session/security gating | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-AMP`, `ECU-IF-DISP`, `ECU-IF-ECL`, `ECU-IF-DKEY`, `ECU-SY-DEM` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-IF-001` | `VAR-CEV-001` (compact EV) shall disable HUD, rear-seat entertainment, premium amplifier and ANC content *(assumption)* while retaining cluster, eCall and telematics | Baseline D5 variant content *(assumption)* | ATP variant-matrix BOM and service-offer audit | `ECU-IF-IC`, `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-HUD` |
| `VAR-IF-002` | `VAR-PSUV-001` (premium SUV) shall enable all 18 D5 canonical functions *(assumption)* with full A2B daisy-chain and multi-zone display composition | Baseline D5 variant content *(assumption)* | ATP full-feature functional coverage run | All 18 D5 canonical IDs |
| `VAR-IF-003` | `VAR-CVAN-001` (commercial van) shall retain IVI, navigation, telematics, eCall and digital key with reduced map/audio content *(assumption)*; gesture, HUD and RSE disabled | Baseline D5 variant content *(assumption)* | ATP variant service-allowlist check | `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-DKEY`, `ECU-IF-GEST` |
| `VAR-IF-004` | Variant coding shall be written only under authenticated `0x2E` into dual-bank storage and bound to the vehicle RXSWIN record | UN R156 unique software identification and protection [R6]; [R2] | STP unauthorized-write rejection, power-cut during write and RXSWIN readback | `ECU-IF-CDC`, `ECU-IF-ICU`, `ECU-SY-DEM` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-IF-001` | Service-oriented D5 communication shall use SOME/IP + SOME/IP-SD over `ara::com` events, methods and fields with network byte order; IEEE 1722 signal-service translation and transport-fault handling shall be applied where signal bridging is configured | AUTOSAR AP R24-11 Release Overview and SW Architecture [R1] | ITP SOME/IP-SD, wire-byte-order and transport-fault test | `ECU-IF-CDC`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-MFM` |
| `IF-IF-002` | Safety HMI signals (`tell-tale_req`, `ar_overlay`, `mrm_state`) shall be carried over E2E-protected CAN FD gateway or direct safety-island I/O with CRC, rolling counter and timeout; A2B single-main daisy-chain TDMA (< 50 us transport at 48 kHz, 16-bit control/status CRC) carries `mic_pcm`, `a2b_stream` and `anc_ref`; GMSL2 carries display links with link CRC and frame-liveness | Baseline D5 protocol matrix *(illustrative profiles)*; [R1]; AD242x A2B datasheet [R18] | ITP bus-level E2E, A2B 16-bit CRC and daisy-chain break test, GMSL2 link-loss test | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-AUD`, `ECU-IF-MIC`, `ECU-IF-AMP` |
| `IF-IF-003` | Compositor-to-safety-island arbitration shall expose `surface_prio`, `frame_live` and `gmsl2_link_state` with an explicit direct-panel fallback channel that bypasses QM guests | Baseline D5 `DISPLAY_SAFE` interface *(illustrative)* | ITP fallback-channel isolation test | `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD` |
| `IF-IF-004` | C-V2X relay context (`cam_relay`, `v2x_link_quality`) shall be consumed from `ECU-AD-V2X` over PC5 or Uu path status without placing C-V2X message origination in D5 | 3GPP TS 23.287 Rel-16 PC5/Uu model [R10]; TR 137 985 NR sidelink modes [R11] | ITP interface contract and negative origination test | `ECU-IF-TEL`, `ECU-IF-NAV`, `ECU-IF-ICU` |
| `IF-IF-005` | Physical units and sign conventions shall be `km/h` for `veh_speed`, `degC` for `amp_temp`, `dBm` for `tel_rssi`, and explicit big-endian encoding for multi-byte SOME/IP payloads *(assumption)* | Baseline D5 signal dictionary *(assumption)* | ITP signal-unit conformance and byte-order golden-vector test | All 18 D5 canonical IDs |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-IF-001` | Radio, display and amplifier electronic assemblies shall meet UN R10 07-series vehicle/ESA EMC immunity and emissions (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m) and ISO 16750 / LV 124 load-dump and transient immunity; the manufacturer shall publish the paragraph 3.1.8 RF-band, power-level and antenna-position statement per market | UN R10 07 series [R17]; ISO 16750 / LV 124 environmental practice *(standards cited in repository baseline)* | STP EMC chamber (20 MHz–6 GHz), RF-statement audit and load-dump bench test | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-WIFI`, `ECU-IF-DKEY`, `ECU-IF-AMP`, `ECU-IF-IC` |
| `ENV-IF-002` | eCall electronic components shall remain operational after the prescribed impact test and shall have backup power for MSD and voice transmission (5 min voice + 60 min registered idle/call-back + 5 min voice where a backup supply is fitted) | UN R144 Rev.1 paras 7.6.1 / 26.7.1 and Annexes 9 / 11 [R12]; EU 2025/1871 [R14] | STP sled test plus 5 + 60 + 5 min backup-power endurance verification [R12][R14] | `ECU-IF-ECL`, `ECU-IF-TEL` |
| `ENV-IF-003` | `HPC-COCKPIT` junction temperature limit 105 degC *(illustrative)* and `ECU-IF-AMP` thermal derate above 85 degC *(illustrative)* shall be enforced by on-die sensors and eFuse coordination | Baseline D5 thermal envelope *(illustrative)* | STP thermal-chamber derate and shutdown test | `ECU-IF-AMP`, `ECU-IF-ICU`, `ECU-IF-DISP`, `ECU-IF-IC` |
| `ENV-IF-004` | Quiescent targets are below 0.5 W for `HPC-COCKPIT` sleep and below 0.05 W for eCall standby *(assumption)*; cranking below 12 V *(illustrative)* triggers shed order RSE → amplifier → Wi-Fi → centre display dimming while retaining cluster, eCall and key wake | Baseline D5 power envelope *(illustrative / assumption)* | STP quiescent-current and crank-dip load-shed test | `ECU-IF-CDC`, `ECU-IF-ECL`, `ECU-IF-DKEY`, `ECU-IF-AMP`, `ECU-IF-RSE` |

---

## 4. V-Model level chain and paired verification

### 4.1 Eight-level derivation chain (DOM → SWE.4)

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-D5-IF-001` | Domain intent: present mandatory driver warnings with FFI from QM media; authenticated external connectivity and regulatory eCall/OTA compliance; no D5 propulsion or braking authority | All 18 `ECU-IF-*` | `**Status**: Approved` DOM review | `ATP-IF-001` |
| `SYS.1` | `SYS1-IF-001` | Vehicle-level safety goal `SG-D5-001` *(illustrative ASIL-B)*, UN R144 emergency-call obligation [R12], ISO 15005/15008 HMI obligations [R8][R9], UN R155/R156 cybersecurity and update obligations [R5][R6] | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-ECL`, `ECU-IF-TEL` | `**Status**: Approved` SYS.1 review + HARA | `ATP-IF-002` |
| `SYS.2` | `SYS2-IF-001` | TSR/FTTI allocation, G2/G3/G4 host placement, E2E protected safety channel, unidirectional bridge, radio rim and audio rim boundaries, load-shed order *(illustrative)* | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-TEL`, `ECU-IF-AMP`, `ECU-IF-DKEY` | `**Status**: Approved` SYS.2 review + TARA | `STP-IF-001` |
| `HWE` | `HWE-IF-001` | SoC safety island, hypervisor MMU/IOMPU, GMSL2 deserialisers, A2B daisy-chain transceivers, 5G/LTE and GNSS front-end, UWB anchors, secure element, class-D output stage, independent eCall backup supply | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-AMP`, `ECU-IF-ECL`, `ECU-IF-DKEY`, `ECU-IF-MIC` | `**Status**: Approved` HWE review | `STP-IF-002` |
| `SWE.1` | `SWE1-IF-001` | SSR: E2E CRC/counter/deadline checks, compositor frame liveness, audio-focus state, mutual TLS session supervision, UCM authenticity and rollback, Dem reporting and DTC snapshots | `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-IF-MFM`, `ECU-IF-TEL`, `ECU-IF-ECL` | `**Status**: Approved` SWE.1 review | `STP-IF-003` |
| `SWE.2` | `SWE2-IF-001` | AUTOSAR AP/CP SWC partitioning, `ara::com` service ports/safety-island proxy, `ara::diag` DM instances, `ara::ucm` update orchestration, runnable scheduling and CPU/memory budgets *(illustrative)* | All 18 `ECU-IF-*` (per-ID SWCs in §6) | `**Status**: Approved` SWE.2 review | `ITP-IF-001` |
| `SWE.3` | `SWE3-IF-001` | Module design: tell-tale supervisor state machine, priority arbiter, E2E verifier, ducking controller, MSD builder, UWB distance-bound checker, OTA staging gate; error codes and return contracts | `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-IF-AUD`, `ECU-IF-MFM`, `ECU-IF-ECL`, `ECU-IF-DKEY` | `**Status**: Approved` SWE.3 review | `UTP-IF-001` |
| `SWE.4` | `SWE4-IF-001` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted safety storage, CRC/counter guard before actuation, MISRA C:2025 and CERT C compliance | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-CDC`, `ECU-IF-ECL` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-IF-002` |

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-001` | `DOM` | Validate domain charter, regulatory scope and variant content against `UC-IF-001`–`UC-IF-012` | Variant matrix CEV/PSUV/CVAN; regulatory applicability check | `**Status**: Approved` |
| `ATP-IF-002` | `SYS.1` | Validate vehicle-visible HMI, eCall MSD fields [R12], dialogue principles [R8][R9] and no-authority-over-propulsion invariant | Driver-visible warning matrix; MSD content audit; negative propulsion-command test | `**Status**: Approved` |
| `STP-IF-001` | `SYS.2` / `HWE` | Validate host allocation, FFI, E2E, thermal/power, EMC [R12] and supply-shedding | CRC/counter/deadline injection; IOMPU violation; crank dip; sled and EMC tests | `**Status**: Approved` |
| `STP-IF-002` | `HWE` | Validate board-level safety mechanisms and independent eCall backup supply | GMSL2 link cut; A2B daisy-chain break; secure-element tamper; backup hold-up | `**Status**: Approved` |
| `STP-IF-003` | `SWE.1` | Validate SSR conformance including TLS pinning, MACsec allowlist, UCM rollback and Dem snapshots | Rogue SOME/IP-SD; certificate rejection; interrupted A/B update; snapshot readback | `**Status**: Approved` |
| `ITP-IF-001` | `SWE.2` | Validate SWC integration over `ara::com`, CAN FD gateway, A2B and GMSL2 with service restart and byte-order vectors | SOME/IP-SD failover; E2E golden vectors; DM multi-cluster addressing [R2] | `**Status**: Approved` |
| `UTP-IF-001` | `SWE.3` | Validate module state machines, priority arbitration, focus transitions, MSD encoding and UWB distance-bound guard | Boundary counter wrap; priority tie; focus denial; relay-attack vector | `**Status**: Approved` |
| `UTP-IF-002` | `SWE.4` | Validate defensive C/C++ unit behaviour, dual-inverted enable storage, static bounds and return codes | Bit-flip injection; null/short-frame input; MISRA/CERT static-analysis clean report | `**Status**: Approved` |

### 4.3 Spec Kit + v-model traceability discipline

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` → `ATP` → `SYS` → `STP` → `HAZ` → `ARCH` → `ITP` → `MOD` → `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Every requirement row in §3 maps to at least one canonical `ECU-IF-*` ID and one level-chain ID in §4.1; the `Implements`-directive guard is enforced by referencing explicit requirement IDs in implementation tasks rather than free-text directives. Local-only toolchain directories are referenced as plain code only and never linked from published Markdown.

### 4.4 `Implements` directives and gate status

| Development artefact | `Implements` directive (explicit requirement IDs) | Paired test artefact | Status gate |
|---|---|---|---|
| `CH-D5-IF-001` / `ATP-IF-001` | `Implements: FR-IF-001..005`, `VAR-IF-001..004` | `ATP-IF-001` | `**Status**: Approved` |
| `SYS1-IF-001` / `HAZ-D5-001` | `Implements: SAF-IF-001`, `SAF-IF-005`, `FR-IF-003` | `ATP-IF-002` | `**Status**: Approved` |
| `SYS2-IF-001` / `HAZ-D5-002` | `Implements: PERF-IF-001..005`, `SAF-IF-002..004`, `SEC-IF-001..006` | `STP-IF-001` | `**Status**: Approved` |
| `HWE-IF-001` / `ARCH-IF-HW-001` | `Implements: IF-IF-002`, `ENV-IF-001..004`, `SAF-IF-003` | `STP-IF-002` | `**Status**: Approved` |
| `SWE1-IF-001` | `Implements: DIAG-IF-001..004`, `SEC-IF-004`, `SEC-IF-006`, `IF-IF-001` | `STP-IF-003` | `**Status**: Approved` |
| `SWE2-IF-001` / `ARCH-IF-SW-001` | `Implements: IF-IF-001..005`, `VAR-IF-004`, `SEC-IF-002` | `ITP-IF-001` | `**Status**: Approved` |
| `SWE3-IF-001` / `MOD-IF-001` | `Implements: MOD-IF-IC-E2E`, `MOD-IF-MFM-FOCUS`, `MOD-IF-ECL-MSD`, `MOD-IF-DKEY-RANGE` | `UTP-IF-001` | `**Status**: Approved` |
| `SWE4-IF-001` / `MOD-IF-002` | `Implements: SAF-IF-002`, `SAF-IF-004`, dual-inverted safety storage and E2E-before-actuation guards | `UTP-IF-002` | `**Status**: Approved` |

---

## 5. Function and module design + working concept

### 5.1 Block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-IF-001`, `HWE-IF-001` and `SAF-IF-004`: radio and acoustic hardware stay on the zone rims, while geometry and services consolidate on `HPC-COCKPIT` with a safety island supervised by `HPC-CENTRAL`.

```mermaid
flowchart LR
  subgraph RIM["ZCU-FL radio and acoustic rim"]
    TEL["ECU-IF-TEL modem front-end"]
    ECL["ECU-IF-ECL eCall"]
    WIFI["ECU-IF-WIFI combo radio"]
    DKEY["ECU-IF-DKEY secure element"]
    MIC["ECU-IF-MIC mic array"]
  end
  subgraph HPCK["HPC-COCKPIT virtualised upper tier"]
    HYP["ECU-IF-DISP compositor and hypervisor"]
    QM["QM guests ICU NAV AUD VR GEST RSE ANC MFM"]
    SAFE["Safety island IC HUD CDC proxy"]
  end
  subgraph REAR["ZCU-RR acoustic rim"]
    AMP["ECU-IF-AMP class-D DSP"]
  end
  subgraph CENTRAL["HPC-CENTRAL orchestration"]
    CGW["ECU-NW-CGW service gateway"]
    SEC["ECU-SY-SEC IDS and firewall"]
    UCM["ECU-SY-OTA and UCM"]
  end
  subgraph PROD["Vehicle state producers"]
    ADAS["HPC-ADAS ADAS and MRM"]
    CHAS["ECU-CH-ESC and ECU-CH-SRS"]
    ENER["ECU-EN-PWR power mode"]
  end
  TEL -- "mutual TLS 1.3 tunnel" --> CGW
  ECL -- "Best effort status only HPC not required" --> CGW
  CGW --> SEC
  SEC -- "service allowlist" --> HYP
  UCM -- "signed A/B image" --> HYP
  TEL -- "SOME/IP over 100BASE-T1" --> QM
  MIC -- "A2B daisy chain TDMA" --> QM
  AMP -- "A2B daisy chain" --> QM
  PROD -- "secured CAN FD and SOME/IP" --> SAFE
  SAFE -- "E2E protected warning packet" --> HYP
  HYP -- "GMSL2 priority surface" --> SAFE
```

### 5.2 Decision flowchart — warning priority, audio focus and connectivity failover (Diagram 2 — `flowchart`)

Traces `FR-IF-001`, `FR-IF-002`, `SAF-IF-002`, `SEC-IF-002` and `PERF-IF-003`. Priority order is *(assumption)*: restraint/brake warning > ADAS take-over > HV isolation and charging fault > powertrain derate > navigation guidance > entertainment ducking.

```mermaid
flowchart TD
  START["New HMI or media event"] --> SAF["Is event a safety tell-tale or AR overlay"]
  SAF -- "Yes" --> E2E["Verify E2E CRC and rolling counter"]
  E2E -- "Invalid" --> DEM["Report Dem DFC and hold last safe tell-tale"]
  E2E -- "Valid" --> PRIO["Apply warning priority arbitration"]
  PRIO --> DUCK["Request audio ducking via ECU-IF-MFM"]
  DUCK --> SURF["ECU-IF-DISP promotes safety surface"]
  SURF --> ACK["Confirm render within FTTI budget"]
  ACK -- "Timeout" --> FALL["Safety island direct tell-tale pattern"]
  SAF -- "No" --> FOCUS["ECU-IF-MFM audio focus check"]
  FOCUS -- "Focus denied" --> QUEUE["Defer announcement and log event"]
  FOCUS -- "Focus granted" --> ROUTE["ECU-IF-AUD selects A2B subordinate"]
  ROUTE --> NET["Check radio link and authentication state"]
  NET -- "Cellular down" --> FALLBACK["Fail over to Wi-Fi or stored offline map"]
  NET -- "Auth failed" --> QUARANTINE["Isolate guest and report to ECU-SY-SEC"]
  FALLBACK --> END["Commit HMI state"]
  QUARANTINE --> END
  DEM --> END
  FALL --> END
  QUEUE --> END
```

### 5.3 Interaction sequence — AR take-over cue, cluster tell-tale and eCall (Diagram 3 — `sequenceDiagram`)

Traces `UC-IF-002`, `UC-IF-007`, `SAF-IF-001`, `SEC-IF-001` and `FR-IF-003`; fault-injection note covers `SAF-IF-003`.

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant ADAS as HPC-ADAS
  participant CDC as ECU-IF-CDC
  participant SAFE as ECU-IF-IC and ECU-IF-HUD
  participant DISP as ECU-IF-DISP
  participant AUD as ECU-IF-AUD and ECU-IF-MFM
  participant TEL as ECU-IF-TEL and ECU-IF-ECL
  ADAS->>CDC: Publish ar_overlay and mrm_state over DDS
  CDC->>SAFE: Forward E2E protected warning packet
  SAFE->>SAFE: Verify CRC counter and deadline
  SAFE->>DISP: Claim safety surface at high priority
  DISP->>AUD: Request ducking for chime
  AUD->>DRV: Play take-over chime via A2B
  DISP->>DRV: Render AR cue and cluster tell-tale
  Note over SAFE,DISP: If render ack misses FTTI, safety island drives direct panel pattern
  DRV->>TEL: Press SOS or SRS crash signal arrives
  TEL->>TEL: Trigger AECD in-band modem on independent supply
  TEL->>TEL: Encode ten MSD fields within 140 bytes per R144 Annex 12 and TS 126 267
  TEL->>DRV: Establish 112 voice call and transmit MSD independent of HPC
  TEL->>CDC: Best effort status to suppress popups when HPC available
```

### 5.4 Operational state machine (Diagram 4 — `stateDiagram-v2`)

Traces `PERF-IF-004`, `SAF-IF-005`, `SEC-IF-004` and `ENV-IF-004`. `OTA_STAGED` is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_COCKPIT: KL30 wake from DKEY or ECL or IG_ON
  BOOT_COCKPIT --> ACTIVE: Hypervisor guests and safety island ready
  ACTIVE --> WARNING_OVERLAY: Safety tell-tale or AR cue received
  WARNING_OVERLAY --> ACTIVE: Warning cleared and acknowledged
  ACTIVE --> AUDIO_DEGRADED: A2B daisy-chain break or amp fault
  AUDIO_DEGRADED --> ACTIVE: Ring recovered
  ACTIVE --> CONNECTIVITY_DEGRADED: Cellular and Wi-Fi unavailable
  CONNECTIVITY_DEGRADED --> ACTIVE: Link restored and auth OK
  ACTIVE --> DISPLAY_SAFE: Compositor black-screen or frozen-frame
  DISPLAY_SAFE --> BOOT_COCKPIT: Guest restart and compositor resync
  ACTIVE --> OTA_STAGED: UCM session with ignition off
  OTA_STAGED --> BOOT_COCKPIT: A/B switch and rollback check
  ACTIVE --> PARK: IG_OFF with stay-alive timer
  PARK --> OFF: Quiescent timer expiry or low 12V
  WARNING_OVERLAY --> DISPLAY_SAFE: Safety surface render timeout
  OTA_STAGED --> ACTIVE: Latched safety tell-tale rejects staging
```

### 5.5 SWC and AUTOSAR service architecture (Diagram 5 — `flowchart`)

Traces `SWE2-IF-001`, `IF-IF-001`, `SEC-IF-002` and `DIAG-IF-001`. Adaptive applications use `ara::com`, `ara::diag`, `ara::ucm`, `ara::crypto` and `ara::log` per AUTOSAR AP R24-11 [R1][R2][R3]; the safety island runs a deterministic Classic/Local-Platform supervisor path isolated from QM guests.

```mermaid
flowchart TB
  subgraph AP["AUTOSAR Adaptive Platform guest - HPC-COCKPIT"]
    ICU["SWC-IF-ICU-SHELL"]
    NAV["SWC-IF-NAV-ROUTE"]
    AUD["SWC-IF-AUD-MIX"]
    MFM["SWC-IF-MFM-FOCUS"]
    UCM["SWC-IF-CDC-BOOTORCH"]
    ARA["ara::com SOME/IP SD and ara::diag DM and ara::ucm and ara::crypto"]
    ICU --> ARA
    NAV --> ARA
    AUD --> ARA
    MFM --> ARA
    UCM --> ARA
  end
  subgraph SAFEAPP["Safety island - isolated ASIL-B path"]
    ST["SWC-IF-IC-TELLTALE"]
    E2E["SWC-IF-IC-E2E"]
    FS["SWC-IF-IC-FAILSAFE"]
    ST --> E2E
    E2E --> FS
  end
  subgraph BSW["Platform services and network bindings"]
    SECCOM["MACsec VLAN firewall and IdsM"]
    VSS["Automotive API Gateway VSS VISS allowlist"]
    E2EP["E2E profile and SecOC"]
    DIAGP["UDS DoIP and SOVD HTTPS"]
    TSN["1000BASE-T1 gPTP TSN and CAN FD gateway"]
    A2B["A2B daisy chain TDMA and GMSL2 links"]
  end
  ARA --> SECCOM
  ARA --> VSS
  VSS --> SECCOM
  ARA --> DIAGP
  ARA --> E2EP
  E2EP --> TSN
  SECCOM --> TSN
  ARA --> A2B
  TSN -- "unidirectional signal bridge" --> E2E
  FS -- "direct panel pattern" --> A2B
```

### 5.6 Authenticated diagnostic, OTA and incident containment sequence (Diagram 6 — `sequenceDiagram`)

Traces `UC-IF-011`, `UC-IF-012`, `SEC-IF-004`, `SEC-IF-005`, `DIAG-IF-001` and `DIAG-IF-004`; uses SOVD/UDS dual-path semantics of AUTOSAR AP R24-11 [R2][R4] and R156 rollback obligations [R6].

```mermaid
sequenceDiagram
  participant TST as Tester or OTA backend
  participant GW as ECU-NW-DIAG and ECU-NW-CGW
  participant DM as AP Diagnostic Manager
  participant UCM as AP UCM and ECU-SY-OTA
  participant SAFE as ECU-IF-IC safety island
  participant SOC as ECU-SY-SEC and ECU-SY-SOC
  TST->>GW: Request 0x29 authentication over DoIP or SOVD HTTPS
  GW->>SOC: Verify role and certificate chain
  SOC-->>GW: Grant scoped diagnostic session
  GW->>DM: Forward authenticated 0x2A stream and 0x19 DTC read
  DM-->>TST: Return gPTP-stamped snapshot and DFC list
  TST->>UCM: Stage signed A/B cockpit package
  UCM->>SAFE: Query latched ASIL-B tell-tale state
  SAFE-->>UCM: Report latched warning or clear in PARK
  alt Safety tell-tale latched
    UCM-->>TST: Reject staging and log security event
  else PARK and no latched warning
    UCM->>UCM: Verify signature and RXSWIN and install inactive slot
    UCM->>SAFE: Request boot-switch supervision
    Note over UCM,SAFE: Failed measured boot restores previous verified slot
    UCM-->>TST: Report success or rollback with updated RXSWIN
  end
```

### 5.7 Safety tell-tale supervisor module state machine (Diagram 7 — `stateDiagram-v2`)

Traces `SWE3-IF-001`, `SAF-IF-002`, `SAF-IF-003` and `UTP-IF-001`. Inputs: `tell-tale_req`, `crc_ok`, `counter_ok`, `deadline_ok`, `render_ack`, `direct_panel_cmd`.

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> E2E_CHECK: Safety island boot complete
  E2E_CHECK --> PRESENT: E2E valid and priority granted
  E2E_CHECK --> LATCH: E2E invalid or deadline expired
  PRESENT --> E2E_CHECK: New tell-tale request
  PRESENT --> LATCH: Render ack timeout
  PRESENT --> DIRECT_PANEL: Compositor black-screen detected
  LATCH --> E2E_CHECK: Two consecutive valid frames and Dem confirmed
  LATCH --> DIRECT_PANEL: Fail-safe pattern required
  DIRECT_PANEL --> E2E_CHECK: Panel liveness and compositor resync OK
  DIRECT_PANEL --> DEGRADED: Direct panel fault or acoustic fallback active
  DEGRADED --> E2E_CHECK: Recovered panel and cleared DFC
```

### 5.8 Module design and code-level design (`SWE.3` / `SWE.4`)

**`MOD-IF-IC-E2E`** (`SWC-IF-IC-E2E`, `SWE3-IF-001`): ports `tell-tale_req_in` (E2E-protected 8-byte payload, CRC-8 / 4-bit counter *(illustrative)*), `dem_event_out`, `supervisor_cmd_out`. Runnable `RE_E2E_Verify` executes on a deterministic 10 ms cycle *(illustrative)* on the safety island. Internal data: static `uint8_t last_valid_state`, dual-inverted `uint8_t safety_enable` / `uint8_t safety_enable_inv`, `uint16_t accepted_counter`, `uint32_t fault_debounce_ms`, `uint8_t crc_len_window`. Return codes: `IF_E2E_OK`, `IF_E2E_CRC_ERR`, `IF_E2E_COUNTER_ERR`, `IF_E2E_TIMEOUT`, `IF_E2E_SECURE_FAULT`. Any non-OK result latches the last valid safe tell-tale or fail-safe default and reports a Dem DFC; no QM guest can clear the latch.

**`MOD-IF-MFM-FOCUS`** (`SWC-IF-MFM-FOCUS`): priority-ordered token manager over `audio_focus_token`, `duck_req` and `media_session`; rejects rear-zone focus while `WARNING_OVERLAY` is active *(assumption)*.

**`MOD-IF-ECL-MSD`** (`SWC-IF-ECL-MSD`): builds the ten UN R144 Rev.1 Annex 12 Table 11 MSD elements [R12] from signed vehicle-state proxy and GNSS, with `position_can_be_trusted` derived from GNSS integrity and last-known-fix age *(assumption)*; encodes the <= 140-byte in-band modem payload per ETSI TS 126 267 [R13] or NG-eCall IMS payload, on the independent backup supply [R14].

**`MOD-IF-DKEY-RANGE`** (`SWC-IF-DKEY-UWB`): checks UWB range bound, rolling counter and secure-element certificate before emitting `key_token`; rejects relay-sized ranges *(assumption threshold)*.

**SWE.4 code-level guard (MISRA C:2025 / CERT C intent, static allocation, no dynamic memory, bounded loop, dual-inverted storage, E2E before actuation, Dem guard):**

```c
/* MOD-IF-IC-E2E - defensive tell-tale acceptance guard, SWE.4 illustrative */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

typedef enum {
    IF_E2E_OK = 0U,
    IF_E2E_CRC_ERR = 1U,
    IF_E2E_COUNTER_ERR = 2U,
    IF_E2E_TIMEOUT = 3U,
    IF_E2E_SECURE_FAULT = 4U
} If_E2eResult;

static uint8_t g_safe_enable = 0x5AU;
static uint8_t g_safe_enable_inv = 0xA5U;
static uint8_t g_last_valid_telltale = 0U;
static uint8_t g_last_counter = 0U;
static uint16_t g_timeout_ticks = 0U;

static uint8_t If_Crc8_Safe(const uint8_t *data, uint8_t len)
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

If_E2eResult If_E2E_Accept(const uint8_t *frame, uint8_t len,
                           uint16_t tick_delta, uint8_t *telltale_out)
{
    uint8_t rx_counter;
    uint8_t rx_crc;
    If_E2eResult res = IF_E2E_OK;

    if ((frame == NULL) || (len < 2U) || (telltale_out == NULL)) {
        return IF_E2E_SECURE_FAULT;
    }
    if ((g_safe_enable ^ g_safe_enable_inv) != 0xFFU) {
        return IF_E2E_SECURE_FAULT;       /* dual-inverted storage check */
    }
    rx_counter = (uint8_t)(frame[len - 1U] & 0x0FU);
    rx_crc = frame[len - 2U];
    if (If_Crc8_Safe(frame, (uint8_t)(len - 2U)) != rx_crc) {
        res = IF_E2E_CRC_ERR;
    } else if (tick_delta > 20U) {        /* illustrative 10 ms ticks */
        res = IF_E2E_TIMEOUT;
    } else if (rx_counter == g_last_counter) {
        res = IF_E2E_COUNTER_ERR;
    } else {
        g_last_counter = rx_counter;
        g_last_valid_telltale = frame[0];
        *telltale_out = frame[0];
    }
    if (res != IF_E2E_OK) {
        *telltale_out = g_last_valid_telltale; /* hold last safe state */
        /* Dem_ReportErrorStatus(DEM_IF_E2E_LOST, DEM_EVENT_STATUS_FAILED); */
    } else {
        g_timeout_ticks = 0U;
    }
    return res;
}
```

### 5.9 Working concept

1. At KL30 wake (`UC-IF-001`), the safety island and `ECU-IF-CDC` vehicle-state proxy boot first; `ECU-IF-DISP` only composites QM surfaces after the direct panel fallback path passes self-test *(assumption order)*.
2. `ECU-NW-CGW` and `ECU-SY-SEC` enforce the SOME/IP service allowlist and MACsec on the backbone [R1]; `ECU-IF-TEL` terminates all cellular traffic and forwards authenticated services into `HPC-COCKPIT` without exposing raw sockets from QM guests [R5].
3. On an ADAS take-over request (`UC-IF-002`), `HPC-ADAS` publishes `ar_overlay` and `mrm_state`; `ECU-IF-CDC` crosses the unidirectional bridge; `ECU-IF-IC` / `ECU-IF-HUD` verify E2E before priority arbitration; `ECU-IF-DISP` promotes the safety surface; `ECU-IF-MFM` ducks media and `ECU-IF-AUD` plays the chime over the A2B daisy-chain [R18].
4. If rendering misses FTTI or frame liveness fails (`UC-IF-003`), the safety island bypasses the compositor and drives a direct fail-safe tell-tale pattern, while `ECU-SY-DEM` records a gPTP-stamped DFC.
5. Connectivity loss (`UC-IF-004`) degrades navigation to cached map/dead reckoning and voice to local ASR; eCall retains independent modem, antenna, in-band voice path and backup supply [R12][R13][R14] with `HPC-CENTRAL` used only for best-effort status.
6. Cabin convenience (`UC-IF-005`, `UC-IF-008`, `UC-IF-009`) is mediated by `ECU-IF-MFM` focus tokens, `HPC-CENTRAL` intent routing and the Automotive API Gateway VSS/VISS allowlist [R16]; rear entertainment can never pre-empt driver safety surfaces.
7. OTA (`UC-IF-011`) is gated by `PARK`, no latched safety tell-tale, sufficient 12 V supply and authenticated UCM/RXSWIN verification, with rollback on failed measured boot [R3][R6]; guest API paths are authorised by the VSS/VISS gateway with IdsM event reporting [R16].

### 5.10 Cross-domain handoff contracts

| Handoff | Provider -> consumer | Contract / signals | Failure / safe state |
|---|---|---|---|
| Warning & MRM presentation | `HPC-ADAS` / `ECU-CH-ESC` -> `ECU-IF-CDC` -> `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP` | `tell-tale_req`, `ar_overlay`, `mrm_state` with CRC, rolling counter, deadline; unidirectional bridge; ISO 15005 priority / ISO 15008 legibility [R8][R9]; ISO 16505 if mirror replacement [R15] | Hold last valid tell-tale or direct fail-safe panel pattern; Dem DFC |
| Cabin audio & ANC | `ECU-IF-MFM` -> `ECU-IF-AUD` -> `ECU-IF-AMP` (`ZCU-RR`) and `ECU-IF-MIC` (`ZCU-FL`) | A2B single-main daisy-chain TDMA, 48 kHz main sync, < 50 us transport, 16-bit control CRC [R18]; `audio_focus_token`, `duck_req` | Reroute chime around broken daisy-chain segment; mute ANC on mic fault |
| Crash trigger & emergency call | `ECU-CH-SRS` -> `ECU-IF-ECL` -> 112 PSAP | Hardwired `srs_crash`; ten MSD fields (<= 140 bytes) over in-band modem [R12][R13]; independent 5 + 60 + 5 min supply [R14] | Visual eCall fault tell-tale; no `HPC-CENTRAL` or cockpit TLS dependency |
| Power mode & shed order | `ECU-EN-PWR` -> `ECU-IF-CDC`, `ECU-IF-DKEY`, `ECU-IF-ECL` | `power_mode`, `shed_level`, stay-alive; shed RSE -> AMP -> Wi-Fi -> dimming while retaining cluster, eCall, key wake *(assumption order)* | Retain safety surfaces and eCall under crank dip [R17] |
| Security, OTA & diagnostics | `ECU-SY-SEC` / `ECU-SY-OTA` / `ECU-NW-DIAG` -> `ECU-IF-CDC`, `ECU-IF-ICU`, `ECU-IF-TEL` | MACsec/VLAN, AP Firewall + IdsM + VSS/VISS gateway [R16], UCM signed A/B + RXSWIN DID [R3][R6], UDS `0x29` / `0x19` / `0x2E` / `0x31` over DoIP/SOVD [R2] | Reject unsigned packages and unauthorised writes; rollback on failed measured boot; `0x85` never masks safety events |

---

## 6. Complete 18-row per-canonical-ID derivation table

Safety, SoC class, SWC names, gates, signal sets and DTCs are *(illustrative / assumption)* engineering allocations pending OEM HARA, TARA and platform sign-off. Gate column names the active G1–G5 placement gates; gate justification is derived from the G1–G5 definitions in the baseline architecture.

| Canonical ID | Role | Host / runtime | SoC class *(illustrative)* | Stack | SWCs | Safety *(illustrative)* | Gate G1-G5 | Signals / services | Failure modes / DTC *(illustrative)* |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-IF-ICU` | IVI head unit and HMI shell | `HPC-COCKPIT` QM guest | Cockpit SoC + hypervisor | SOME/IP, AUTOSAR AP, TLS 1.3 | `SWC-IF-ICU-SHELL`, `SWC-IF-ICU-APPRT`, `SWC-IF-ICU-THEME` | QM media / ASIL-B warning consumer | G3+G4 | `veh_speed`, `gear_state`, `power_mode`, `hmi_theme` | Guest hang, black screen; `B1291`, `B1342`, `U0100` |
| `ECU-IF-TEL` | Telematics and back-end tunnel (regional RF SKU) | `ZCU-FL` modem + `HPC-CENTRAL` service | 5G/LTE modem SoC | SOME/IP, TLS 1.3, DoIP, gPTP | `SWC-IF-TEL-BACKEND`, `SWC-IF-TEL-GNSS`, `SWC-IF-TEL-LINKMON` | QM / ASIL-B relay supervision *(illustrative; HARA/TARA split pending)* | G2+G3+G4 | `tel_rssi`, `sim_state`, `data_session`, `gnss_pos` | No SIM, attach failure, cert reject, regional band mismatch; `U0100`, `U2103` |
| `ECU-IF-NAV` | Navigation and route guidance vECU | `HPC-COCKPIT` partition | Cockpit SoC partition | SOME/IP, DDS, GNSS | `SWC-IF-NAV-MAP`, `SWC-IF-NAV-ROUTE`, `SWC-IF-NAV-DEADRECK` | QM / ASIL-B guidance cue *(illustrative)* | G3 | `gnss_pos`, `wheel_speed`, `route_eta`, `turn_cue` | GNSS loss, stale map; `U0100`, `B1342` |
| `ECU-IF-AUD` | Audio source mix and ducking | `HPC-COCKPIT` partition | Audio DSP / cockpit SoC | SOME/IP, A2B, MOST legacy bridge | `SWC-IF-AUD-MIX`, `SWC-IF-AUD-DUCK`, `SWC-IF-AUD-A2BTX` | QM *(illustrative)* | G3 | `audio_focus_token`, `duck_req`, `a2b_stream`, `chime_req` | A2B daisy-chain break, ducking failure; `B2573`, `U0100` |
| `ECU-IF-HUD` | Head-up AR warning overlay | `HPC-COCKPIT` safety partition | Graphics SoC + safety island | SOME/IP, GMSL2, E2E | `SWC-IF-HUD-AR`, `SWC-IF-HUD-E2E`, `SWC-IF-HUD-PANELLIVE` | ASIL-B AR overlay *(illustrative)* | G3+G4 | `ar_overlay`, `ttc_advisory`, `hud_brightness`, `hud_fault` | Projection fault, frozen AR cue; `B1291`, `B1342`, `U0100` |
| `ECU-IF-IC` | Digital instrument cluster tell-tales | `HPC-COCKPIT` safety island | Cockpit SoC + safety island | SOME/IP, CAN FD gateway, E2E | `SWC-IF-IC-TELLTALE`, `SWC-IF-IC-E2E`, `SWC-IF-IC-FAILSAFE` | ASIL-B tell-tales *(illustrative)* | G3+G4 | `tell-tale_req`, `veh_speed`, `gear_state`, `safe_heartbeat` | E2E loss, panel black-screen; `B1291`, `B1342`, `U0100` |
| `ECU-IF-GEST` | 3D hand-gesture classification | `HPC-COCKPIT` vision partition | Vision SoC partition | SOME/IP, DDS | `SWC-IF-GEST-CAP`, `SWC-IF-GEST-CLS`, `SWC-IF-GEST-GATE` | QM *(illustrative)* | G3 | `gesture_id`, `cabin_occ`, `gaze_plausible` | Camera occlusion, false gesture; `B22A1`, `U0100` |
| `ECU-IF-VR` | Wake-word, local ASR and intent dispatch | `HPC-COCKPIT` NPU partition | Cockpit SoC NPU | SOME/IP, cloud TLS 1.3 | `SWC-IF-VR-WAKE`, `SWC-IF-VR-ASR`, `SWC-IF-VR-DISPATCH` | QM *(illustrative)* | G3 | `voice_intent`, `mic_mute_state`, `asr_mode` | Mic short, cloud unreachable; `B22A1`, `U0100` |
| `ECU-IF-RSE` | Rear-seat media and audio zone | `HPC-COCKPIT` guest partition | Cockpit SoC partition | SOME/IP, Wi-Fi, HDMI | `SWC-IF-RSE-MEDIA`, `SWC-IF-RSE-ZONE`, `SWC-IF-RSE-DISP` | QM *(illustrative)* | G3 | `rse_session`, `rear_audio_zone`, `focus_state` | Focus steal, rear display fault; `B1291`, `U0100` |
| `ECU-IF-AMP` | Class-D amplification and speaker protection | `ZCU-RR` | Audio DSP + class-D stage | A2B, CAN FD | `SWC-IF-AMP-CH`, `SWC-IF-AMP-THERM`, `SWC-IF-AMP-SPKPROT` | QM *(illustrative)* | G2+G3 proxy | `amp_temp`, `speaker_oc`, `a2b_ring_state` | Overtemperature, speaker short/open; `B2573`, `B1342` |
| `ECU-IF-CDC` | Cockpit/cluster domain controller and vehicle-state proxy | `HPC-COCKPIT` | Cockpit SoC | SOME/IP, AUTOSAR AP | `SWC-IF-CDC-VSTATE`, `SWC-IF-CDC-PWRMODE`, `SWC-IF-CDC-BOOTORCH` | ASIL-B proxy *(illustrative)* | G3+G4 | `veh_speed`, `gear_state`, `power_mode`, `shed_level` | Stale vehicle state, boot race; `U0100`, `B1342` |
| `ECU-IF-ANC` | Active noise cancellation vECU | `HPC-COCKPIT` audio partition | Audio DSP | A2B, CAN FD | `SWC-IF-ANC-REF`, `SWC-IF-ANC-PHASE`, `SWC-IF-ANC-SAFETY` | QM *(illustrative)* | G3 | `anc_ref`, `wheel_speed`, `mic_mute_state` | Anti-phase instability, mic fault; `B22A1`, `U0100` |
| `ECU-IF-DKEY` | Smartphone digital key and wake authority | `ZCU-FL` + distributed UWB anchors | Secure element + UWB/BLE | SecOC, SOME/IP, TLS 1.3 | `SWC-IF-DKEY-UWB`, `SWC-IF-DKEY-CERT`, `SWC-IF-DKEY-TOKEN` | ISO/SAE 21434 security + HARA-driven drive-permission inhibit *(illustrative)* | G2+G4 | `uwb_range`, `key_token`, `wake_req` | UWB relay, replay, cert expiry; `U0100`, `B1342`, security event |
| `ECU-IF-ECL` | eCall / emergency services module (AECC/AECD) | `ZCU-FL` autonomous + `HPC-CENTRAL` best-effort status proxy | Modem + GNSS | ETSI TS 126 267 in-band voice modem / NG-eCall IMS, UDS, SOME/IP status | `SWC-IF-ECL-TRIG`, `SWC-IF-ECL-MSD`, `SWC-IF-ECL-AUDIO` | Regulated AECS (UN R144 Rev.1 [R12], EU 2015/758 [R14]); ASIL-B *(illustrative; split HARA/TARA pending)* | G2+G4 | `msd_payload`, `sos_trig`, `srs_crash`, `ecall_state` | No network, backup supply depleted, antenna fault, HPC unavailable (non-essential); `U0100`, `B1342` |
| `ECU-IF-WIFI` | Wi-Fi / Bluetooth / UWB combo radio | `ZCU-FL` | Combo wireless SoC | SOME/IP, TLS 1.3, WPA3 | `SWC-IF-WIFI-AP`, `SWC-IF-WIFI-PROJ`, `SWC-IF-WIFI-RFMON` | QM *(illustrative)* | G2 | `hotspot_state`, `phone_proj`, `rf_rssi` | Rogue AP, VLAN escape, RF jam; `U0100`, security event |
| `ECU-IF-DISP` | Display and graphics compositor vECU | `HPC-COCKPIT` GPU partition | GPU partition / hypervisor | Wayland compositor *(assumption)*, SOME/IP, GMSL2 | `SWC-IF-DISP-COMP`, `SWC-IF-DISP-LIVE`, `SWC-IF-DISP-PRIO` | ASIL-B composition guard *(illustrative)* | G3+G4 | `surface_prio`, `frame_live`, `gmsl2_link_state` | Black screen, frozen frame, link break; `B1291`, `B1342` |
| `ECU-IF-MIC` | Cabin microphone array front-end | `ZCU-FL` | Audio MCU | A2B, LIN | `SWC-IF-MIC-BEAM`, `SWC-IF-MIC-VAD`, `SWC-IF-MIC-MUTE` | QM *(illustrative)* | G2 | `mic_pcm`, `vad_flag`, `mic_mute_state` | Mic open/short, hardware mute bypass; `B22A1`, `U0100` |
| `ECU-IF-MFM` | Media and audio-focus flow manager | `HPC-COCKPIT` partition | Cockpit SoC partition | SOME/IP, DDS | `SWC-IF-MFM-FOCUS`, `SWC-IF-MFM-SESSION`, `SWC-IF-MFM-ROUTE` | QM *(illustrative)* | G3 | `audio_focus_token`, `media_session`, `duck_req` | Focus starvation, ducking failure; `U0100`, `B1342` |

**Coverage check:** 18/18 canonical D5 IDs; every row supplies role, host, SoC class, stack, SWCs, safety allocation, active G1–G5 gates, signals/services and failure modes/DTC.

---

## 7. Open calibration ledger

1. OEM HARA/TARA sign-off on ASIL-B versus QM split for `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP` and `ECU-IF-ECL`, including measured FTTI and tell-tale onset latency *(illustrative today)*.
2. Measured glass-to-command latency and compositor frame-liveness budget under worst-case GPU and CPU contention.
3. Hypervisor partition budget (CPU, GPU, RAM, IOMPU, Ethernet TSN queues) and FFI evidence per ISO 26262:2018 Part 6 Annex D/E.
4. A2B single-main daisy-chain node count (<= 16 for AD2437 / <= 15 m per span for AD242x), 48 kHz main sync, < 50 us transport, 16-bit control CRC, cable length and segment-break fault-isolation strategy across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` [R18].
5. UN R144 Rev.1 type-approval scope, ETSI TS 126 267 in-band modem vs NG-eCall IMS path, ten Annex 12 Table 11 MSD fields, 140-byte cap, impact-test component boundaries and 5 + 60 + 5 min backup-power endurance for target markets [R12][R13][R14].
6. UWB anchor geometry, relay-attack resistance test plan and digital-key certificate lifecycle with `ECU-SY-PKI`.
7. ISO 15005 dialogue priority compliance and ISO 15008 legibility/luminance verification for cluster, HUD and centre display under sunlight and night conditions [R8][R9].
8. Quiescent-current allocation for `ZCU-FL` stay-alive and `HPC-COCKPIT` sleep against vehicle targets.
9. TARA sign-off for back-end API, cloud ASR privacy, microphone hardware mute and DoIP/SOVD authentication [R2][R7].
10. C-V2X relay boundary calibration with `ECU-AD-V2X` for 3GPP TS 23.287 Rel-16 PC5 and Uu path-status reporting, including out-of-coverage sidelink [R10][R11].
11. Regional RF SKU matrix for `ECU-IF-TEL` (NR/LTE bands, MIMO, GNSS L1/L5) and UN R10 07-series paragraph 3.1.8 band/power/antenna statement plus 20 MHz–6 GHz immunity evidence [R17].
12. AUTOSAR AP R24-11 Firewall, IdsM and Automotive API Gateway VSS/VISS authorisation rules for cockpit QM guests, plus ISO 16505 camera-monitor applicability if mirror replacement is enabled [R15][R16].

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| AUTOSAR AP R24-11 supports service-oriented cockpit functions with MACsec protection, IEEE 1722 signal-service translation, transport-fault handling, per-SoftwareCluster UDS/SOVD diagnostic servers and UCM rollback | [R1], [R2], [R3], [R4] (accessed 2026-12-26) | The repository's exact SWC names, E2E profile parameters and partition budgets are *(illustrative / assumption)*, not an AUTOSAR-mandated configuration |
| External connectivity must be governed by CSMS/TARA and authenticated OTA with RXSWIN integrity and rollback | [R5], [R6], [R7] (accessed 2026-12-26) | No vehicle-specific TARA, key lifecycle or back-end PKI design is published here; threat ratings remain to be calibrated |
| eCall functional scope, MSD content and post-impact operational/backup-power obligations are legally specified, including **ten** MSD element fields in UN R144 Rev.1 Annex 12 Table 11; transport is ETSI TS 126 267 in-band modem (<= 140 bytes over voice) or NG-eCall IMS, with EU 2015/758 / 2025/1871 5 + 60 + 5 min backup endurance where fitted | [R12], [R13], [R14] (accessed 2026-12-26) | Emergency-call markets outside UN R144 scope, additional-data protocols and privacy processing are explicitly out of scope of UN R144 clause 1.2; UN R100 is EV battery safety and is not an eCall citation; `HPC-CENTRAL` and cockpit TLS credentials are non-essential to normative eCall |
| Driver dialogue priority and dynamic display legibility are standardised ergonomic concerns, not purely stylistic HMI choices; ISO 16505 applies when a display replaces mirrors | [R8], [R9], [R15] (accessed 2026-12-26) | ISO 15005 excludes TICS failures/malfunctions, so the fail-safe tell-tale path is covered by ISO 26262 safety mechanisms rather than ISO 15005 alone; ISO 15008 excludes superimposed HUD information, maps and pictorial images; numeric luminance/font thresholds are not asserted here |
| A2B is a single-main, multi-subordinate daisy-chain (50 Mbps, < 50 us deterministic transport at 48 kHz, 16-bit control/status CRC), not a closed ring; 10 ms DSP buffering is separate from bus latency | [R18] (accessed 2026-12-26) | Exact node count, cable length and segment-break speaker reroute strategy remain *(assumption)* pending platform selection |
| AUTOSAR AP R24-11 adds Firewall, IdsM and Automotive API Gateway (VSS/VISS) authorisation for non-AUTOSAR cockpit guests, plus RXSWIN via OBD and UN R10 07-series RF statements | [R16], [R6], [R17] (accessed 2026-12-26) | Guest allowlist policy, key lifecycle and per-market RF band/power/antenna statement remain to be calibrated |
| C-V2X over PC5 (LTE/NR sidelink) and Uu (unicast) is a 3GPP TS 23.287 Rel-16 architecture, supporting D5 only as a connectivity/relay consumer | [R10], [R11] (accessed 2026-12-26) | D5 does not originate safety-critical V2X messages; PC5 congestion control and message-set ownership stay in `ECU-AD-V2X` |
| Hypervisor consolidation of QM guests and an ASIL-B safety island matches the architectural baseline with G3+G4 placement | [D5 baseline](../../01c-sdv-zonal-architecture/domains/05-infotainment-connectivity-hmi.md) and [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (2026-12-26) | Exact SoC selection, ASIL allocation, FFI proof and latency budgets are *(illustrative)* and require OEM HARA and timing measurement |
| G1 and G5 are not triggered in D5 | G1–G5 gate definitions in [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) (2026-12-26) | A future certified legacy cluster carry-over would activate G5; a hard real-time ASIL-D edge tell-tale loop would activate G1 |

---
`FR-IF-001`, `PERF-IF-001`, `SAF-IF-001` and `SEC-IF-001` are grounded in `G5-017`, `G5-018`, `G5-019`, `G5-020`, `G5-021`, `G5-022`, `G5-023`, `G2-015`, `G2-016`, `G2-017`, `W7-005`, `W7-007` and `W7-009` on tell-tale integrity, QM–ASIL coexistence, rendering deadlines, app cadence and timing/common-cause interference.

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (ara::com MACsec, IEEE 1722 signal-service translation, transport fault conditions) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Explanation of Service-Oriented Vehicle Diagnostics (SOVD Gateway, mDNS/DNS-SD, SOVD-to-UDS translation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf — accessed 2026-12-26.
5. `[R5]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (CSMS, Annex threat/mitigation catalogue including OTA M16, key storage M11, back-end M3) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
6. `[R6]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, user information, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
7. `[R7]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (lifecycle requirements and Clause 15 TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
8. `[R8]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
9. `[R9]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
10. `[R10]` 3GPP TS 23.287 V16.6.0 (ETSI TS 123 287) — Architecture enhancements for 5GS to support V2X services (PC5 LTE/NR, Uu unicast) — https://www.etsi.org/deliver/etsi_ts/123200_123299/123287/16.06.00_60/ts_123287v160600p.pdf — accessed 2026-12-26.
11. `[R11]` 3GPP TR 137 985 V16.2.0 — LTE; 5G, V2X (NR sidelink broadcast, unicast and groupcast, sidelink HARQ) — https://www.etsi.org/deliver/etsi_TR/137900_137999/137985/16.02.00_60/tr_137985v160200p.pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 144 Rev.1 — Accident Emergency Call Systems (AECC/AECD/AECS, impact resistance, paras 7.6.1 / 17.6.4 / 26.7.1 backup power, Annex 12 Table 11 ten MSD elements) — https://unece.org/transport/documents/2023/02/standards/un-regulation-no-144-rev1 · base text https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf — accessed 2026-12-26.
13. `[R13]` ETSI TS 126 267 V17.0.0 (3GPP TS 26.267) — eCall in-band modem, <= 140-byte MSD over voice channel, 20 ms speech frames — https://www.etsi.org/deliver/etsi_ts/126200_126299/126267/17.00.00_60/ts_126267v170000p.pdf — accessed 2026-12-26.
14. `[R14]` Regulation (EU) 2015/758 — 112-based eCall MSD via EN 15722, and Commission Delegated Regulation (EU) 2025/1871 — 5 + 60 + 5 min backup verification — https://eur-lex.europa.eu/eli/reg/2015/758/oj/eng · https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng — accessed 2026-12-26.
15. `[R15]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (mirror replacement) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
16. `[R16]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall, Specification of IdsM, Specification of Automotive API Gateway (VSS/VISS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
17. `[R17]` UN Regulation No. 10, 07 series (entry into force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj — accessed 2026-12-26.
18. `[R18]` A2B single-main multi-subordinate automotive audio bus — AD2426/27/28 datasheet and A2B generations overview (50 Mbps, < 50 us at 48 kHz, 16-bit control CRC, daisy-chain) — https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf · https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
