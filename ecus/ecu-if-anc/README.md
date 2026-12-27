# ECU-IF-ANC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-anc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md).

# ECU-IF-ANC — Active Noise Cancellation vECU Deep Dossier

**Canonical ID:** `ECU-IF-ANC` · **Canonical name:** Active Noise Cancellation vECU · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `HPC-COCKPIT` audio partition · **Placement:** `HPC` · **Safety target:** QM intended function with safety-chime containment *(illustrative pending OEM HARA)*  
**Provenance:** `DERIVED` (master catalogue §6) + `DERIVED` A2B, SOTIF and diagnostic allocation · **Active gates:** `G3`  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §6 · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** AD242x A2B technical reference [R1], ISO 21448:2022 [R2], ISO 15005:2017 [R3], ISO 15008:2017 [R4], ISO 26262-9:2018 [R5], ISO 14229-1:2026 [R6], UN R10 07 series [R7], UN R155 [2025/5] [R8], UN R156 01 series [R9]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-ANC` is the active noise cancellation vECU derived in the canonical catalogue and hosted in the `HPC-COCKPIT` audio partition. It consumes **phase-aligned reference microphones** from `ECU-IF-MIC` (`ZCU-FL`) plus powertrain order and wheel-speed references (`wheel_speed`, `engine_order` via `ECU-PT-VCU` / CAN FD gateway), computes an anti-phase secondary signal using an adaptive filtered-x least mean squares (FxLMS) controller *(illustrative algorithm choice)*, and injects that secondary signal into the cabin audio path through `ECU-IF-AUD` and the `ECU-IF-AMP` A2B single-main daisy-chain [R1]. A2B's deterministic two-sample transport latency (< 50 us at 48 kHz main sync, 20.83 us superframe, 16-bit SCF/SRF CRC) is the enabling property for road-noise cancellation: phase alignment does not drift with daisy-chain node position [R1][R10].

The governing engineering constraint is **hard mute on any reference or convergence fault**. A corrupted microphone stream, A2B control CRC failure, clock slip or divergent adaptive filter can turn anti-phase cancellation into positive feedback (howling / instability) or mask safety-relevant exterior sounds (horn, siren, pedestrian cues). `SWC-IF-ANC-SAFETY` therefore owns an independent hardware-capable mute interlock and convergence supervisor: any non-OK verdict mutes the ANC secondary injection within a calibrated window *(illustrative 10 ms)* while leaving media playback and the `ECU-IF-AUD` safety chime lane intact. Microphone paths carry a hardware mute interlock and user-visible recording indication, and diagnostic writes require `0x29` Authentication [R6][R8].

ISO 21448:2022 SOTIF is the primary safety lens because unintended acoustic masking and false-convergence instability are intended-function hazards without an internal hardware fault [R2]. ISO 15005 dialogue principles constrain any driver-facing ANC status or voice interaction [R3], and ISO 15008 applies to any dynamic visual status shown on the centre display or cluster [R4].

Four concrete SWCs are derived, extending the three domain-baseline names (`SWC-IF-ANC-REF`, `SWC-IF-ANC-PHASE`, `SWC-IF-ANC-SAFETY`) with an explicit A2B sync supervisor:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-ANC-REF` | Reference microphone/order alignment and plausibility | Audio DSP partition | QM(B) |
| `SWC-IF-ANC-PHASE` | Adaptive FxLMS filter, secondary-path model and convergence monitor | Audio DSP partition | QM(B) |
| `SWC-IF-ANC-SAFETY` | Instability, mic-mute and acoustic-masking supervisor with hard mute | Audio DSP + hardware interlock | QM with ASIL-A chime containment |
| `SWC-IF-ANC-A2B` | A2B daisy-chain sync, 16-bit CRC and reference-channel supervision | Audio DSP comms partition | QM(B) |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-ANC` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** ANC is a comfort function whose failure safe state is mute; no ASIL-D actuator loop | `G1` would activate only if acoustic warning actuation were ASIL-D *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **Not active.** Reference microphones terminate at `ZCU-FL` (`ECU-IF-MIC`) and class-D speakers at `ZCU-RR` (`ECU-IF-AMP`); ANC computation belongs to the central audio partition | Catalogue §6; domain §6 allocation |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — decisive.** Multi-zone reference fusion, adaptive filter compute and coordination with `ECU-IF-AUD` media/chime mixing consolidate on `HPC-COCKPIT` | Domain §1; [R1] |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **Not active as host gate.** Hard mute interlock is local to the audio path; independent safety supervision belongs to the `HPC-COCKPIT` safety island | Would activate if ANC were integrated with a safety-island acoustic path *(assumption)* |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** No certified legacy ANC black-box algorithm is carried forward | Would activate if a certified legacy RNC module were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` audio DSP partition; reference path via `ECU-IF-MIC` (`ZCU-FL`) and output injection via `ECU-IF-AUD` / `ECU-IF-AMP` (`ZCU-RR`) | Catalogue §6, G3 |
| SoC class | Audio DSP / cockpit SoC audio partition with SIMD/FMAC, A2B main or subordinate interface, hardware mute interlock and HSM access *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD, MACsec) for control and diagnostics; A2B single-main daisy-chain TDMA for phase-aligned PCM; CAN FD E2E for `wheel_speed`, `engine_order`, `power_mode`; UDS ISO 14229-1:2026 over DoIP/SOVD gateway; gPTP time base | [R1][R6][R11] |
| External / internal interfaces | A2B single-main daisy-chain (50 Mbps, 48 kHz main sync, 20.83 us superframe, < 50 us transport, 16-bit SCF/SRF CRC, up to 32 up/down channels, <= 15 m per span for AD242x); `mic_pcm`, `anc_ref`, `duck_req`, `mic_mute_state`, `wheel_speed`, `anc_active` | [R1][R10]; D5 web evidence §3 |
| Supply voltage | 9–16 V nominal LV critical rail; cold-crank dip to 2.8 V for 15 ms *(assumption, ISO 16750-2 example)*; ANC muted before amplifier shedding | Domain §3.8 `ENV-IF-004` |
| Electrical power | Included in `HPC-COCKPIT` 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; ANC DSP slice 1–5 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; DSP clock throttled before `ECU-IF-AMP` thermal shutdown | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07-series vehicle/ESA EMC immunity (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m) and ISO 16750 / LV 124 transients | [R7]; D5 web evidence §2 |
| Timing envelope | A2B transport < 50 us at 48 kHz [R1]; DSP/ducking buffer < 10 ms *(illustrative)*; ANC hard-mute reaction < 10 ms *(illustrative)*; filter convergence bounded *(assumption)* | `PERF-IF-002`; [R1] |
| FFI / safety allocation | QM(B) ANC intended function contained from ASIL-A chime lane by independent mute interlock; external acoustic masking controlled by ISO 21448:2022 SOTIF measures | ISO 26262-9:2018 [R5]; ISO 21448:2022 [R2]; *(illustrative pending OEM HARA/TARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-ANC` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | ANC disabled; GPU/DSP budget de-allocated, hard mute permanently asserted *(assumption)* | HUD, RSE and premium amplifier disabled; cluster, eCall and telematics retained | Reduced A2B node count and no secondary injection path |
| `VAR-PSUV-001` (premium SUV) | Full road-noise cancellation with cabin error microphones and order tracking enabled *(assumption)* | All 18 D5 canonical functions enabled; full A2B daisy-chain | Peak DSP load, secondary-path calibration and exterior-warning audibility validation |
| `VAR-CVAN-001` (commercial van) | Reduced-order cab noise control or disabled depending on cab acoustic package *(assumption)* | IVI, navigation, telematics, eCall and digital key retained; gesture, HUD and RSE disabled | Different reference-mic geometry and warning-masking analysis |

Variant coding is written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R6][R9]; A/B activation is rejected while any ANC hard-mute or safety-chime fault is latched *(assumption policy)*.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-ANC-01` | IG_ON; A2B reference-channel discovery and sync | `A2B`, `REF`, `ECU-IF-MIC`, `ECU-IF-AUD` | Phase-aligned 48 kHz reference microphones locked; secondary-path calibration valid before ANC enable | `FR-IF-002`, `IF-IF-002`, `UC-IF-008` |
| `UC-IF-ANC-02` | Road noise at cruising speed | `REF`, `PHASE`, `SAFETY`, `ECU-IF-AMP` | Adaptive anti-phase signal injected over A2B with bounded convergence and no howling | `FR-IF-002`, `PERF-IF-002`, `UC-IF-008` |
| `UC-IF-ANC-03` | ADAS take-over chime or horn/siren detected | `SAFETY`, `ECU-IF-AUD`, `ECU-IF-MFM` | ANC muted or ducked within 10 ms *(illustrative)*; safety chime and exterior alerts remain audible | `FR-IF-001`, `SAF-IF-003`, `UC-IF-002` |
| `UC-IF-ANC-04` | Reference microphone open/short or A2B 16-bit CRC failure | `A2B`, `REF`, `SAFETY`, `ECU-SY-DEM` | ANC secondary injection hard-muted; `B22A1` / `B2573` latches with gPTP snapshot; media and chime unaffected | `SEC-IF-005`, `DIAG-IF-003`, `UC-IF-008` |
| `UC-IF-ANC-05` | Filter divergence or positive-feedback instability | `PHASE`, `SAFETY`, `ECU-SY-DEM` | Convergence monitor forces hard mute and `B1342`; re-enable only after verified calibration | `SAF-IF-001`, `DIAG-IF-002` |
| `UC-IF-ANC-06` | Driver or passenger privacy mute switch actuated | `SAFETY`, `ECU-IF-MIC`, `ECU-IF-ICU` | Hardware mic mute interlock asserts; recording indication shown; ANC muted if reference path lost | `SEC-IF-005`, `UC-IF-005` |
| `UC-IF-ANC-07` | Workshop ANC calibration or fault readback | `SAFETY`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` | `0x29`/`0x27` precedes `0x31` calibration; routine aborts in drive state; `0x85` never masks mic-mute or instability events | `DIAG-IF-004`, `UC-IF-012` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-ANC-F01` | Functional | Compute phase-aligned anti-phase secondary signal from A2B reference microphones and powertrain order inputs and inject through `ECU-IF-AUD` / `ECU-IF-AMP` | `FR-IF-002`; A2B deterministic transport [R1][R10] | ATP road-noise attenuation and phase-alignment bench test | `ECU-IF-ANC`, `ECU-IF-MIC`, `ECU-IF-AUD` |
| `REQ-IF-ANC-F02` | Functional | Mute or duck ANC secondary injection when safety chime, exterior-warning audio or mic hardware mute is active; media playback and chime lane remain intact | `FR-IF-001`, `SEC-IF-005` | ATP chime/horn/mute contention test | `ECU-IF-ANC`, `ECU-IF-AUD`, `ECU-IF-MIC` |
| `REQ-IF-ANC-F03` | Functional | Prevent ANC enable until reference-channel discovery, 48 kHz sync and secondary-path calibration pass; force hard mute on fault | `UC-IF-008`; [R1] | ATP boot-order and calibration-gate test | `ECU-IF-ANC`, `SWC-IF-ANC-A2B` |
| `REQ-IF-ANC-P01` | Performance / timing | A2B bus transport < 50 us at 48 kHz main sync [R1]; DSP/ducking buffer < 10 ms *(illustrative)* | `PERF-IF-002` [R1] *(illustrative DSP buffer)* | STP bus transport and audio-loop latency measurement | `ECU-IF-ANC`, `ECU-IF-MIC` |
| `REQ-IF-ANC-P02` | Performance / timing | Hard-mute reaction to reference CRC failure, mic fault or filter divergence below 10 ms *(illustrative)*; convergence bound *(assumption)* | `PERF-IF-002` *(illustrative)* | STP mic open/short, CRC and divergence fault injection | `ECU-IF-ANC`, `ECU-IF-AMP` |
| `REQ-IF-ANC-P03` | Performance / timing | SOME/IP-SD service takeover within 100–500 ms *(illustrative)*; gPTP-stamped fault snapshot captured within 50 ms *(illustrative)* | `PERF-IF-003` *(illustrative)* | STP link-drop failover and snapshot timing test | `ECU-IF-ANC`, `ECU-NW-TSYNC` |
| `REQ-IF-ANC-S01` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF analysis shall cover unintended masking of horn, siren and pedestrian cues and unintended positive-feedback instability without internal fault; independent hard-mute interlock is the safe state | ISO 21448:2022 [R2]; ISO 15005 failure exclusion context [R3] | HAZ SOTIF hazard analysis plus STP acoustic-masking and howling test | `ECU-IF-ANC`, `ECU-IF-AUD` |
| `REQ-IF-ANC-S02` | Safety (ISO 26262) | ANC is QM(B) contained from the ASIL-A *(illustrative pending OEM HARA)* chime lane by independent mute interlock; no ANC path may attenuate chime amplitude or delay chime onset | ISO 26262-9:2018 Clause 6–7 [R5] | HAZ FTA/FMEDA/DFA plus STP chime-audibility test | `ECU-IF-ANC`, `ECU-IF-AMP` |
| `REQ-IF-ANC-S03` | Safety (ISO 26262) | Reference PCM, `wheel_speed` and `engine_order` inputs carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter on gateway signals; 16-bit A2B SCF/SRF CRC [R1])*; invalid inputs force hard mute and report a Dem event | `SAF-IF-002`; AD242x technical reference [R1] | STP CRC/counter/deadline fault injection | `ECU-IF-ANC`, `ECU-IF-MIC`, `ECU-PT-VCU` |
| `REQ-IF-ANC-SEC01` | Security (ISO/SAE 21434 / UN R155) | Microphone and ANC paths have a hardware mute interlock and user-visible recording indication; unauthorised microphone activation or audio injection is denied and logged | `SEC-IF-005`; UN R155 incident monitoring [R8] | STP mute-bypass and rogue audio-injection negative test | `ECU-IF-ANC`, `ECU-IF-MIC`, `ECU-SY-SOC` |
| `REQ-IF-ANC-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone traffic protected by MACsec (IEEE 802.1AE) with MKA and VLAN separation; A2B control configuration authenticated by `ECU-IF-AUD`; SOME/IP-SD offers restricted to firewall allowlist | AUTOSAR AP R24-11 secure communication [R11]; UN R155 [R8] | STP rogue control-frame and MACsec rekey test | `ECU-IF-ANC`, `ECU-NW-FW` |
| `REQ-IF-ANC-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` Authentication (APCE or ACR) or `0x27` SecurityAccess precedes `0x2E` coding or `0x31` calibration; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | `SEC-IF-005`; ISO 14229-1:2026 §9.4/§9.6 [R6]; UN R155 M11 [R8] | STP unauthorized-write rejection and audit-log readback | `ECU-IF-ANC`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-ANC-D01` | Diagnostics (UDS / DoIP / SOVD) | UDS ISO 14229-1:2026 services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` supported over DoIP/SOVD gateway via ANC SoftwareCluster diagnostic instance | `DIAG-IF-001`; [R6][R11] | ITP multi-cluster addressing and SOVD authorization test | `ECU-IF-ANC`, `ECU-NW-DIAG` |
| `REQ-IF-ANC-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `B22A1`, `B2573`, `B1342`, `U0100`, `U2101`, `U2103`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and RXSWIN DID readable via standard OBD/DoIP/UDS; occurrence/ageing counters and gPTP-stamped snapshot of `mic_mute_state`, `power_mode`, `anc_ref` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; UN R156 7.2.1.2.2 [R9] | ITP fault-latch, snapshot and RXSWIN readback | `ECU-IF-ANC`, `ECU-SY-DEM` |
| `REQ-IF-ANC-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for ANC secondary-path calibration and A2B loopback aborts when safety-relevant drive state is active *(assumption)*; `0x85` never suppresses mic-mute or instability events | `DIAG-IF-004` *(assumption)*; [R6] | ITP routine-abort and negative-response test | `ECU-IF-ANC`, `ECU-SY-DCM` |
| `REQ-IF-ANC-V01` | Configuration / variant | ANC enablement and microphone geometry for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` follow §1.4; disabled functions are de-allocated from DSP load and A2B channels, not merely muted *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant BOM and A2B slot-map audit | `ECU-IF-ANC` |
| `REQ-IF-ANC-V02` | Configuration / variant | Variant coding written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R9]; [R6] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-ANC`, `ECU-SY-UCM` |
| `REQ-IF-ANC-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched ANC hard-mute or safety-chime fault; signed verification and rollback preserve mute safe state | `SEC-IF-004`; AUTOSAR AP R24-11 SWS UCM [R11]; UN R156 [R9] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-ANC`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-ANC-I01` | Interface | A2B single-main daisy-chain uses 48 kHz main sync, 20.83 us superframe, < 50 us transport, 16-bit SCF/SRF CRC and phase-aligned TDM channels; `mic_pcm`, `anc_ref` and `mic_mute_state` follow the D5 signal dictionary [R1] | `IF-IF-002`; AD242x technical reference [R1] | ITP A2B golden-vector and phase-skew measurement | `ECU-IF-ANC`, `ECU-IF-MIC`, `ECU-IF-AUD` |
| `REQ-IF-ANC-I02` | Interface | CAN FD / SOME/IP gateway carries E2E-protected `wheel_speed`, `engine_order`, `power_mode` and `duck_req` with CRC, rolling counter and deadline; units `km/h` and `rpm` *(assumption)* | `IF-IF-001`, `IF-IF-005` *(assumption)* | ITP E2E injection and unit audit | `ECU-IF-ANC`, `ECU-IF-CDC`, `ECU-PT-VCU` |
| `REQ-IF-ANC-I03` | Interface | Big-endian multi-byte SOME/IP payloads *(assumption)*; gPTP time base for fault snapshots and security events | `IF-IF-005` *(assumption)*; [R11] | ITP byte-order golden-vector and time-sync audit | `ECU-IF-ANC`, `ECU-NW-TSYNC` |
| `REQ-IF-ANC-E01` | Environmental / EMC / thermal / power | UN R10 07-series vehicle/ESA EMC immunity and emissions; ISO 16750 / LV 124 load-dump and cold-crank ride-through to 2.8 V for 15 ms *(assumption)* without howling or unsafe output | `ENV-IF-001`; [R7]; D5 web evidence §2 | STP BCI 20 MHz–6 GHz and load-dump bench test | `ECU-IF-ANC` |
| `REQ-IF-ANC-E02` | Environmental / EMC / thermal / power | Junction temperature limit 105 degC *(illustrative)*; ANC DSP slice 1–5 W *(illustrative)* within `HPC-COCKPIT` 25–60 W / < 0.5 W sleep *(illustrative / assumption)*; DSP throttle before amplifier shutdown | `ENV-IF-003`, `ENV-IF-004` *(illustrative)* | STP thermal-chamber and power-measurement test | `ECU-IF-ANC`, `ECU-EN-TSUP` |
| `REQ-IF-ANC-E03` | Environmental / EMC / thermal / power | Under crank dip or supply shedding, ANC is muted before amplifier media shedding while cluster safety surface, eCall and digital-key wake remain retained *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and mute-first audit | `ECU-IF-ANC`, `ECU-EN-PWR`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

**Implements directives:** `SYS1-IF-ANC-002` **Implements**: `DOM-IF-ANC-001`, `UC-IF-ANC-01`..`07`; `SYS2-IF-ANC-003` **Implements**: `SYS1-IF-ANC-002`, `HAZ-IF-ANC-009`; `SWE1-IF-ANC-005` **Implements**: `REQ-IF-ANC-F01`..`F03`, `REQ-IF-ANC-P01`..`P03`, `REQ-IF-ANC-S01`..`S03`, `REQ-IF-ANC-SEC01`..`SEC03`, `REQ-IF-ANC-D01`..`D03`, `REQ-IF-ANC-I01`..`I03`, `REQ-IF-ANC-V01`..`V03`, `REQ-IF-ANC-E01`..`E03`; `SWE2-IF-ANC-006` **Implements**: `SWE1-IF-ANC-005`; `SWE3-IF-ANC-007` **Implements**: `SWE2-IF-ANC-006`; `SWE4-IF-ANC-008` **Implements**: `SWE3-IF-ANC-007`.

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-ANC-001` | Domain charter: phase-aligned road-noise cancellation with hard-mute safe state and containment from chime lane | `ATP-IF-ANC-DOM-001` | Architecture, SOTIF scope and variant matrix review against `UC-IF-ANC-01`–`07` | `ECU-IF-ANC` |
| `SYS.1` | `SYS1-IF-ANC-002` | Vehicle-level acoustic-masking and chime-availability goals; ISO 21448:2022 [R2]; ISO 15005/15008 [R3][R4]; UN R155/R156 [R8][R9] | `ATP-IF-ANC-SYS1-002` | Exterior-warning audibility matrix and negative chime-attenuation test | `ECU-IF-ANC`, `HPC-COCKPIT` |
| `SYS.2` | `SYS2-IF-ANC-003` | TSR/FTTI allocation, G3 host placement, A2B daisy-chain phase budget, hard-mute interlock and shed priority *(illustrative)* | `STP-IF-ANC-SYS2-003` | CRC/sync injection, divergence trip, crank dip and mute-first audit | `ECU-IF-ANC`, `HPC-COCKPIT` |
| `HWE` | `HWE-IF-ANC-004` | Cockpit audio DSP slice, A2B transceiver, hardware mic mute interlock, reference ADC/PDM front-end and thermal sensors | `STP-IF-ANC-HWE-004` | Mic open/short, hardware mute bypass, A2B fault and thermal-limit bench | `ECU-IF-ANC` |
| `SWE.1` | `SWE1-IF-ANC-005` | SSR: reference plausibility, convergence supervision, hard mute, mic-privacy interlock, UCM/RXSWIN and Dem reporting | `ATP-IF-ANC-SWE1-005` | SSR conformance including rogue audio injection and snapshot readback | `ECU-IF-ANC` |
| `SWE.2` | `SWE2-IF-ANC-006` | SWC partitioning (`REF`, `PHASE`, `SAFETY`, `A2B`), `ara::com` ports, `ara::diag` SoftwareCluster instance and DSP budgets *(illustrative)* | `ITP-IF-ANC-SWE2-006` | A2B integration, phase-skew vectors, E2E gateway and UDS addressing [R6] | `ECU-IF-ANC` |
| `SWE.3` | `SWE3-IF-ANC-007` | Module design: reference alignment, FxLMS step-size/convergence guard, dual-inverted mute enable and calibration gate | `UTP-IF-ANC-SWE3-007` | Divergence boundary, counter wrap, mute hysteresis and rollback-gate cases | `ECU-IF-ANC` |
| `SWE.4` | `SWE4-IF-ANC-008` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted mute storage, CRC before injection, MISRA C:2025 and CERT C compliance | `UTP-IF-ANC-SWE4-008` | Bit-flip injection, NaN/clipping inputs and static-analysis clean report | `ECU-IF-ANC` |
| `HAZ` | `HAZ-IF-ANC-009` | SOTIF/HARA hazards: acoustic masking of exterior warnings, positive-feedback howling, mic privacy bypass, QM-to-chime cascading failure | `STP-IF-ANC-HAZ-009` | ISO 21448:2022 SOTIF analysis plus HARA/FTA/FMEDA/DFA [R2][R5] | `ECU-IF-ANC` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-ANC-DOM-001` | `DOM` | Domain charter and variant enablement | CEV/PSUV/CVAN matrix; SOTIF scope | `**Status**: Approved` |
| `ATP-IF-ANC-SYS1-002` | `SYS.1` | Exterior-warning audibility and chime containment | Horn/siren masking test; negative attenuation | `**Status**: Approved` |
| `ATP-IF-ANC-SWE1-005` | `SWE.1` | SSR conformance and diagnostic behaviour | CRC verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-ANC-SYS2-003` | `SYS.2` | A2B topology, hard mute, EMC and shedding | Divergence trip; crank dip; EMC BCI | `**Status**: Approved` |
| `STP-IF-ANC-HWE-004` | `HWE` | Board-level mic-mute interlock and power supervision | Mic bypass; A2B fault; thermal limit | `**Status**: Approved` |
| `STP-IF-ANC-HAZ-009` | `HAZ` | SOTIF and safety goal coverage | SOTIF hazard matrix; FTA/FMEDA/DFA | `**Status**: Approved` |
| `ITP-IF-ANC-SWE2-006` | `SWE.2` | SWC integration over A2B, CAN FD gateway and UDS | Phase-skew vectors; chime contention | `**Status**: Approved` |
| `UTP-IF-ANC-SWE3-007` | `SWE.3` | Module convergence guard and mute state machine | Divergence boundary; mute hysteresis | `**Status**: Approved` |
| `UTP-IF-ANC-SWE4-008` | `SWE.4` | Defensive C units and dual-inverted mute storage | Bit-flip injection; clipping input; MISRA/CERT clean | `**Status**: Approved` |

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-ANC-001 with ATP-IF-ANC-DOM-001"]
  SYS1["SYS.1 SYS1-IF-ANC-002 with ATP-IF-ANC-SYS1-002"]
  SYS2["SYS.2 SYS2-IF-ANC-003 with STP-IF-ANC-SYS2-003"]
  HWE["HWE HWE-IF-ANC-004 with STP-IF-ANC-HWE-004"]
  HAZ["HAZ HAZ-IF-ANC-009 with STP-IF-ANC-HAZ-009"]
  SWE1["SWE.1 SWE1-IF-ANC-005 with ATP-IF-ANC-SWE1-005"]
  SWE2["SWE.2 SWE2-IF-ANC-006 with ITP-IF-ANC-SWE2-006"]
  SWE3["SWE.3 SWE3-IF-ANC-007 with UTP-IF-ANC-SWE3-007"]
  SWE4["SWE.4 SWE4-IF-ANC-008 with UTP-IF-ANC-SWE4-008"]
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

Diagram D1 — `ECU-IF-ANC` system block architecture (traces `SYS2-IF-ANC-003`, `HWE-IF-ANC-004`, `REQ-IF-ANC-S01`, `REQ-IF-ANC-I01`):

```mermaid
flowchart LR
  subgraph RIM["Rim endpoints and vehicle producers"]
    MIC["ECU-IF-MIC reference microphones ZCU-FL"]
    VCU["ECU-PT-VCU engine order and wheel_speed"]
    AUD["ECU-IF-AUD A2B main and audio mix"]
    AMP["ECU-IF-AMP class-D output ZCU-RR"]
  end
  subgraph HOST["HPC-COCKPIT audio partition"]
    A2B["SWC-IF-ANC-A2B Sync and 16-bit CRC"]
    REF["SWC-IF-ANC-REF Reference Alignment"]
    PHASE["SWC-IF-ANC-PHASE Adaptive Filter"]
    SAFE["SWC-IF-ANC-SAFETY Hard Mute and Interlock"]
  end
  subgraph EXT["Safety and diagnostics"]
    CHIME["Safety chime lane retained"]
    DEM["ECU-SY-DEM and ECU-SY-SOC"]
    CDC["ECU-IF-CDC power_mode and shed_level"]
  end
  MIC -- "A2B daisy chain 48 kHz" --> A2B
  A2B --> REF
  VCU -- "E2E CAN FD order and speed" --> REF
  REF --> PHASE
  PHASE --> SAFE
  SAFE -- "secondary injection" --> AUD
  AUD -- "A2B daisy chain" --> AMP
  AUD -- "chime lane isolated" --> CHIME
  CDC -- "power_mode and shed_level" --> SAFE
  MIC -- "mic_mute_state hardware interlock" --> SAFE
  SAFE --> DEM
  A2B --> DEM
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-ANC placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No mute is safe state" --> G2{"G2 regional high-channel I O"}
  G2 -- "No mics on ZCU-FL and amps on ZCU-RR" --> G3{"G3 cross-zone signal fusion and DSP"}
  G3 -- "Yes multi-zone reference fusion" --> G4{"G4 independent safety supervisor"}
  G4 -- "Host safety island not ANC owned" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place on HPC-COCKPIT with G3"]
  G1 -- "Yes future ASIL-D acoustic loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes certified legacy RNC module" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-ANC-REF` | Reference PCM alignment, order tracking and plausibility | QM(B) | 48 kHz sample block / 1 ms *(illustrative)* | `R_RefAlign`, `R_OrderTrack`, `R_RefPlaus` |
| `SWC-IF-ANC-PHASE` | Adaptive FxLMS filter, secondary-path model and convergence estimate | QM(B) | 1 ms audio block *(illustrative)* | `R_FxLms`, `R_SecPath`, `R_Convergence` |
| `SWC-IF-ANC-SAFETY` | Hard-mute interlock, acoustic-masking guard, mic-privacy gate and Dem reporting | QM with ASIL-A chime containment | 1 ms / event | `R_MuteInterlock`, `R_ChimeGuard`, `R_SotifMask` |
| `SWC-IF-ANC-A2B` | A2B subordinate/main sync, 16-bit SCF/SRF CRC and reference-channel supervision | QM(B) | Superframe 20.83 us [R1] | `R_SyncLock`, `R_CrcSupervise`, `R_ChannelMap` |

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-ANC-A2B` — A2B Sync & Reference Channel Supervisor

**Block architecture (Diagram D6).** Traces `REQ-IF-ANC-I01`, `REQ-IF-ANC-S03`.

```mermaid
flowchart LR
  BUS["A2B daisy chain from ECU-IF-MIC"] --> TRX["A2B transceiver 48 kHz main sync"]
  TRX --> SYNC["R_SyncLock 20.83 us superframe"]
  TRX --> CRC["R_CrcSupervise 16-bit SCF and SRF"]
  SYNC --> MAP["R_ChannelMap phase aligned mic slots"]
  CRC -- "clean" --> MAP
  CRC -- "fault" --> MUTE["Assert channel_fault to SAFETY"]
  MAP --> REF["SWC-IF-ANC-REF"]
  MUTE --> DEM["B22A1 and B2573"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-ANC-S03`, `REQ-IF-ANC-P02`.

```mermaid
flowchart TD
  SUP["Superframe 20.83 us illustrative"] --> SYNC{"48 kHz sync and 16-bit CRC ok"}
  SYNC -- "No" --> DEB{"Fault beyond debounce assumption"}
  DEB -- "No" --> RETRY["Retry and hold mute"]
  DEB -- "Yes" --> MUTE["Assert hard mute and latch B22A1"]
  SYNC -- "Yes" --> MAP{"Reference slot map authorised"}
  MAP -- "No" --> DENY["Reject map and log security event"]
  MAP -- "Yes" --> NOM["Forward phase-aligned PCM to REF"]
  MUTE --> SAFE["SWC-IF-ANC-SAFETY hard mute"]
  DENY --> DEM["gPTP event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** A2B reference CRC failure and hard mute (traces `UC-IF-ANC-04`).

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant A2B as "SWC-IF-ANC-A2B"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant AUD as "ECU-IF-AUD"
  participant DEM as "ECU-SY-DEM"
  MIC->>A2B: Upstream SRF with reference PCM and 16-bit CRC
  MIC--xA2B: SRF CRC error and mic open load
  A2B->>SAFE: Assert reference_channel_fault
  SAFE->>AUD: Hard mute anc_secondary within 10 ms illustrative
  AUD->>AUD: Keep media and safety chime lane active
  A2B->>DEM: Latch B22A1 with mic_mute_state snapshot
```

**State machine (Diagram D9).** Traces `REQ-IF-ANC-F03`, `REQ-IF-ANC-P02`.

```mermaid
stateDiagram-v2
  [*] --> ANC_A2B_INIT
  ANC_A2B_INIT --> SYNCED: 48 kHz lock and CRC clean
  SYNCED --> FAULT: SCF or SRF CRC failure
  FAULT --> SYNCED: Clean frames for debounce and re-calibration
  SYNCED --> SHED_MUTE: shed_level requests ANC mute
  FAULT --> SHED_MUTE: Supply shedding active
  SHED_MUTE --> ANC_A2B_INIT: Supply restored
```

**Inputs / outputs.** `CH_A2BPair` (in/out, 50 Mbps, 48 kHz, 16-bit SCF/SRF CRC [R1]), `CH_RefPcm` (out to `REF`), `CH_ChannelFault` (out to `SAFETY` and `DEM`), `CH_ChannelMap` (signed from `ECU-IF-AUD`). DTCs `B22A1`, `B2573`, `U0100` *(illustrative)*; `0x31` A2B loopback gated by `0x29`/`0x27`.

### 5.2 `SWC-IF-ANC-REF` — Reference Alignment & Order Tracking

**Block architecture (Diagram D10).** Traces `REQ-IF-ANC-F01`, `REQ-IF-ANC-S03`.

```mermaid
flowchart LR
  PCM["Phase-aligned mic PCM from A2B"] --> AL["R_RefAlign delay compensation"]
  ORD["E2E wheel_speed and engine_order"] --> OT["R_OrderTrack order synthesis"]
  AL --> PL["R_RefPlaus range rate and clipping check"]
  OT --> PL
  PL -- "valid" --> PHASE["SWC-IF-ANC-PHASE"]
  PL -- "invalid" --> MUTE["SWC-IF-ANC-SAFETY hard mute"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-ANC-S03`, `REQ-IF-ANC-P03`.

```mermaid
flowchart TD
  BLK["1 ms reference block illustrative"] --> E2E{"Gateway order and speed E2E ok"}
  E2E -- "No" --> MUTE["Hard mute and latch U0100"]
  E2E -- "Yes" --> MIC{"Mic PCM in range and not clipped"}
  MIC -- "No" --> MUTE
  MIC -- "Yes" --> SKEW{"Phase skew within calibrated window assumption"}
  SKEW -- "No" --> MUTE
  SKEW -- "Yes" --> NOM["Forward aligned references to PHASE"]
  MUTE --> DEM["Dem DFC and gPTP snapshot"]
```

**Sequence diagram (Diagram D12).** Reference alignment on speed ramp (traces `UC-IF-ANC-01`, `UC-IF-ANC-02`).

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant VCU as "ECU-PT-VCU"
  participant REF as "SWC-IF-ANC-REF"
  participant PHASE as "SWC-IF-ANC-PHASE"
  MIC->>REF: A2B 48 kHz reference PCM with deterministic latency
  VCU->>REF: E2E wheel_speed and engine_order
  REF->>REF: Compensate fixed bus delay and verify plausibility
  REF->>PHASE: Aligned reference vector
  Note over REF,PHASE: "Order reference tracks powertrain without phase drift"
```

**State machine (Diagram D13).** Traces `REQ-IF-ANC-F03`, `REQ-IF-ANC-S03`.

```mermaid
stateDiagram-v2
  [*] --> REF_INIT
  REF_INIT --> ALIGNED: Discovery sync and plausibility ok
  ALIGNED --> REF_INVALID: CRC order or clipping fault
  REF_INVALID --> ALIGNED: Two consecutive valid frames and Dem confirmed
  ALIGNED --> SHED_MUTE: Crank dip or supply shedding
  REF_INVALID --> SHED_MUTE: Supply shedding active
  SHED_MUTE --> REF_INIT: Supply restored
```

**Inputs / outputs.** `CH_RefPcm` (A2B), `CH_OrderSpeed` (E2E CAN FD / SOME/IP), `CH_AlignedRef` (out), `CH_RefFault` (out to `SAFETY`), `CH_DemEvent`. DTCs `B22A1`, `U0100`, `B1342` *(illustrative)*; physical units `km/h` for `wheel_speed` and `rpm` for `engine_order` *(assumption)*.

### 5.3 `SWC-IF-ANC-PHASE` — Adaptive Filter & Convergence Monitor

**Block architecture (Diagram D14).** Traces `REQ-IF-ANC-F01`, `REQ-IF-ANC-S01`.

```mermaid
flowchart LR
  REF["Aligned reference vector"] --> FX["R_FxLMS bounded adaptive filter"]
  ERR["Cabin error microphone"] --> SEC["R_SecPath secondary-path model"]
  SEC --> FX
  FX --> CONV["R_Convergence residual and step bound"]
  CONV -- "stable" --> OUT["Bounded anc_secondary output"]
  CONV -- "divergent or clipping" --> MUTE["SWC-IF-ANC-SAFETY hard mute"]
  MUTE --> DEM["B1342 and SOTIF log"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-ANC-S01`, `REQ-IF-ANC-P02`.

```mermaid
flowchart TD
  BLK["1 ms FxLMS block illustrative"] --> CLIP{"Output or coefficient clipped"}
  CLIP -- "Yes" --> MUTE["Freeze coefficients and hard mute"]
  CLIP -- "No" --> RES{"Residual energy above bound assumption"}
  RES -- "Yes" --> GATE["Reduce step size and check instability"]
  RES -- "No" --> NOM["Emit bounded secondary signal"]
  GATE --> PERS{"Instability persists beyond debounce"}
  PERS -- "Yes" --> MUTE
  PERS -- "No" --> NOM
  MUTE --> DEM["Latch B1342 and report SOTIF event"]
```

**Sequence diagram (Diagram D16).** Divergence detection and recovery (traces `UC-IF-ANC-05`).

```mermaid
sequenceDiagram
  participant REF as "SWC-IF-ANC-REF"
  participant PHASE as "SWC-IF-ANC-PHASE"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant DEM as "ECU-SY-DEM"
  REF->>PHASE: Aligned reference vector
  PHASE->>PHASE: Residual energy exceeds bound assumption
  PHASE->>SAFE: Assert filter_divergence
  SAFE->>SAFE: Freeze coefficients and assert hard mute
  SAFE->>DEM: Latch B1342 and gPTP snapshot
  Note over SAFE,DEM: "Chime lane unaffected by ANC mute"
```

**State machine (Diagram D17).** Traces `REQ-IF-ANC-S01`, `REQ-IF-ANC-D03`.

```mermaid
stateDiagram-v2
  [*] --> PHASE_INIT
  PHASE_INIT --> CONVERGING: Secondary-path calibration valid
  CONVERGING --> STABLE: Residual within bound assumption
  CONVERGING --> DIVERGED: Clipping or instability detected
  STABLE --> DIVERGED: Residual escapes bound
  DIVERGED --> PHASE_INIT: 0x31 calibration in PARK
  STABLE --> SHED_MUTE: Supply shedding active
  SHED_MUTE --> PHASE_INIT: Supply restored
```

**Inputs / outputs.** `CH_AlignedRef` (in), `CH_ErrorMic` (in via A2B), `CH_AncSecondary` (out to `SAFETY`), `CH_DivergenceFault` (out to `SAFETY` and `DEM`). DTCs `B1342`, `B22A1` *(illustrative)*; algorithm parameters *(assumption)* require OEM acoustic calibration.

### 5.4 `SWC-IF-ANC-SAFETY` — Hard Mute & Acoustic-Masking Guard

**Block architecture (Diagram D18).** Traces `REQ-IF-ANC-F02`, `REQ-IF-ANC-S01`, `REQ-IF-ANC-SEC01`.

```mermaid
flowchart LR
  SEC["anc_secondary from PHASE"] --> MUTE["R_MuteInterlock dual inverted enable"]
  FAULT["Reference CRC mic or divergence fault"] --> MUTE
  CHIME["chime_req and exterior alert flag"] --> GUARD["R_ChimeGuard"]
  MASK["SOTIF acoustic masking monitor"] --> SOTIF["R_SotifMask"]
  GUARD --> MUTE
  SOTIF --> MUTE
  MUTE -- "enabled" --> AUD["ECU-IF-AUD secondary injection"]
  MUTE -- "muted" --> SAFE["Media and chime lane intact"]
  MUTE --> DEM["B22A1 B1342 and gPTP snapshot"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-ANC-S02`, `REQ-IF-ANC-E03`.

```mermaid
flowchart TD
  TICK["1 ms safety gate illustrative"] --> HW{"Hardware mic mute active"}
  HW -- "Yes" --> OFF["Assert hard mute and recording indication"]
  HW -- "No" --> FLT{"Reference CRC or divergence fault"}
  FLT -- "Yes" --> OFF
  FLT -- "No" --> CHIME{"chime_req or exterior alert"}
  CHIME -- "Yes" --> OFF
  CHIME -- "No" --> SHED{"shed_level active"}
  SHED -- "Yes" --> OFF
  SHED -- "No" --> MASK{"SOTIF masking guard permissive"}
  MASK -- "Yes" --> ON["Permit bounded secondary injection"]
  MASK -- "No" --> OFF
  OFF --> DEM["Report Dem and keep chime lane audible"]
```

**Sequence diagram (Diagram D20).** Chime and mic-privacy mute contention (traces `UC-IF-ANC-03`, `UC-IF-ANC-06`).

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD"
  participant MIC as "ECU-IF-MIC"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant OUT as "Cabin audio and chime lane"
  AUD->>SAFE: chime_req and duck_req
  SAFE->>OUT: Hard mute anc_secondary within 10 ms illustrative
  AUD->>OUT: Assert chime on retained lane
  MIC->>SAFE: Hardware mic_mute_state asserted
  SAFE->>OUT: Keep ANC muted and confirm recording indication
  Note over SAFE,OUT: "Exterior horn and siren cues remain audible"
```

**State machine (Diagram D21).** Traces `REQ-IF-ANC-F02`, `REQ-IF-ANC-S01`.

```mermaid
stateDiagram-v2
  [*] --> ANC_MUTED
  ANC_MUTED --> ACTIVE: All references valid and chime guard permissive
  ACTIVE --> ANC_MUTED: Chime exterior alert mic mute or fault
  ACTIVE --> ANC_MUTED: Supply shedding or thermal limit
  ANC_MUTED --> ACTIVE: Fault cleared and calibration confirmed
```

**Inputs / outputs.** `CH_AncSecondary` (in), `CH_FaultVec` (in), `CH_ChimeReq` (in), `CH_MicMute` (hardware interlock), `CH_HardMuteCmd` (out to `ECU-IF-AUD`), `CH_SecEvent` (out to `ECU-SY-SOC`). Dual-inverted mute enable storage; `0x85` denied for mic-mute and instability events; `0x31` calibration aborts when drive state is active *(assumption)*. DTCs `B22A1`, `B1342`, `U2103`, `U3000` *(illustrative)*.

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — reference-to-secondary and hard-mute timing view (traces `REQ-IF-ANC-P01`, `REQ-IF-ANC-P02`, `REQ-IF-ANC-S02`):

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant A2B as "SWC-IF-ANC-A2B"
  participant REF as "SWC-IF-ANC-REF"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant AUD as "ECU-IF-AUD"
  MIC->>A2B: 48 kHz reference PCM with 16-bit SCF CRC
  A2B->>REF: Phase-aligned PCM within 50 us bus transport
  REF->>SAFE: Aligned reference and order vector
  SAFE->>AUD: Bounded anc_secondary injection
  AUD->>MIC: chime_req arrives
  SAFE->>AUD: Hard mute anc_secondary within 10 ms illustrative
  Note over SAFE,AUD: "Safety chime amplitude unaffected by ANC"
```

End-to-end control budget: A2B bus transport < 50 us at 48 kHz [R1] + DSP/ducking buffer < 10 ms *(illustrative)* + hard-mute reaction < 10 ms *(illustrative)*. The < 50 us figure is a published transport bound [R1]; the 10 ms buffer and mute values are engineering targets requiring OEM acoustic calibration. Exterior-warning audibility and howling margins are evaluated under ISO 21448:2022 SOTIF [R2] and remain open items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-ANC` | Open gap / action |
|---|---|---|---|
| A2B deterministic two-sample latency and phase alignment are explicitly motivated for ANC/RNC | AD242x Technical Reference and A2B applications article [R1][R10] | `ECU-IF-ANC` relies on < 50 us bus transport at 48 kHz and 16-bit SCF/SRF CRC rather than an unbounded network; daisy-chain is single-main, not a ring | Confirm node count, cable length, clock main selection and secondary-path phase calibration on selected acoustic package |
| SOTIF addresses unintended function hazards without internal fault | ISO 21448:2022 [R2]; ISO 15005 excludes TICS failures [R3] | Acoustic masking of horn/siren/pedestrian cues and positive-feedback instability are captured in `HAZ-IF-ANC-009` | Complete SOTIF hazard analysis and exterior-warning audibility verification |
| ISO 15005 and ISO 15008 govern driver dialogue and visual presentation but not acoustic DSP algorithms | ISO 15005:2017 [R3], ISO 15008:2017 [R4] | Driver-visible ANC status follows dialogue priority and legibility policies; no numeric acoustic attenuation is asserted as normative | Validate any driver-facing status in vehicle; derive acoustic targets from OEM calibrated tests |
| Hardware mic mute and user-visible recording indication are design controls, not a published numeric requirement | `SEC-IF-005` in D5 domain §3.4; UN R155 incident monitoring [R8] | `SWC-IF-ANC-SAFETY` owns a hardware-capable mute interlock and links `mic_mute_state` to the recording indication | Confirm interlock topology and privacy case with OEM TARA |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R6] | `0x29` APCE/ACR preferred for calibration/coding authorization; `0x27` retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R10 07-series EMC immunity covers 20 MHz–6 GHz for immunity-related ESA functions | UN R10 07 series [R7]; D5 web evidence §2 | EMC immunity is in scope for the audio DSP and reference harness; no unsafe output allowed during BCI injection | Confirm BCI test levels, harness routing and mute behaviour under disturbance |
| UN R155/R156 security and update obligations apply to ANC firmware | UN R155 [2025/5] [R8], UN R156 01 series [R9] | HSM key storage, authenticated coding, signed A/B staging, RXSWIN DID and gPTP-stamped events map to CSMS/SUMS | Confirm rollback timing and key lifecycle with CSMS |
| Power, thermal and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 1–5 W DSP slice, 105 degC junction limit, 10 ms DSP buffer and 10 ms hard mute are not OEM published values | Measure on selected DSP and acoustic package before series calibration |

---

## References

1. `[R1]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference and A2B 1.0 Solutions (50 Mbps, 48 kHz superframe 20.83 us, < 50 us deterministic transport, 16-bit SCF/SRF CRC, single-main daisy-chain, up to 50 W bus power) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf · https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html — accessed 2026-12-26.
2. `[R2]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
3. `[R3]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
4. `[R4]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
5. `[R5]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
6. `[R6]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
7. `[R7]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
10. `[R10]` A2B applications article (deterministic phase-aligned latency motivation for ANC/RNC and in-car communications) — https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html — accessed 2026-12-26.
11. `[R11]` AUTOSAR Adaptive Platform R24-11 — Release Overview, Specification of Diagnostics and Specification of Update and Configuration Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
12. `[R12]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

