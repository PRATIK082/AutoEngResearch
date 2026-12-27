# ECU-IF-ANC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-anc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md).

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
