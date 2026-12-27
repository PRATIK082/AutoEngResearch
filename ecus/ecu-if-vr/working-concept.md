# ECU-IF-VR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-IF-VR` is the **wake-word, local ASR and intent-dispatch** vECU mapped from `USER-38`. It receives beam-formed cabin microphone PCM over the A2B single-main daisy-chain via `ECU-IF-MIC` (`ZCU-FL`), performs always-on wake-word detection and local NPU automatic speech recognition, and falls back to cloud ASR only over mutually authenticated TLS 1.3 terminated at `HPC-CENTRAL` [domain `SEC-IF-001`]. It emits `voice_intent`, `asr_mode` and `mic_mute_state` to `ECU-IF-ICU` / `ECU-IF-MFM` through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) [R5][R6]; **all cabin intents are arbitrated by `HPC-CENTRAL` after occupancy plausibility**, and `ECU-IF-VR` never issues propulsion, braking, steering or charging-control commands.

Two risk classes govern the design. First, **SOTIF false activation** (unintended wake-word or misrecognised command while driving) is an intended-function hazard analysed under ISO 21448:2022 [R15] and constrained by ISO 15005:2017 dialogue suitability, timeliness, controllability and error tolerance [R7]. Second, **privacy and cybersecurity**: microphone paths require a hardware mute interlock and user-visible recording indication *(assumption)* [domain `SEC-IF-005`], cloud ASR privacy and back-end spoofing are explicit ISO/SAE 21434 TARA assets [R13], and UN R155 [2025/5] incident monitoring requires gPTP-stamped security events [R11]. Spoken ISO 15118-20 charging commands (for example, a charge-session status query) are treated as read-only intents forwarded to `HPC-CENTRAL`; charging-control authority and TLS 1.3 contract certificates remain with `ECU-EN-ISO15118` [R18].

Visual confirmation of voice intents on `ECU-IF-ICU` follows ISO 15008:2017 [R8] with a <= 2 s single glance / <= 12 s cumulative eyes-off-road visual-manual envelope *(secondary NHTSA guideline [R17])*; ISO 16505:2019/Amd 1:2021 applies only to regulated camera-monitor views on the display path [R9]. Four SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-VR-WAKE`, `SWC-IF-VR-ASR`, `SWC-IF-VR-DISPATCH`) with `SWC-IF-VR-DIALOG` for ISO 15005 dialogue management, audio-ducking requests and diagnostic/privacy event handling:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-VR-WAKE` | Always-on wake-word spotting, hardware mute interlock, visible recording indication | QM NPU partition + hardware mute | QM(B) with SOTIF containment |
| `SWC-IF-VR-ASR` | Local NPU ASR, authenticated cloud fallback, confidence and speaker plausibility | QM NPU partition | QM(B) |
| `SWC-IF-VR-DISPATCH` | Intent allowlist, occupancy/motion check, VSS/VISS publication through `HPC-CENTRAL` | QM partition + AP gateway client | QM(B) / ASIL-B(B) inhibition boundary *(illustrative)* |
| `SWC-IF-VR-DIALOG` | ISO 15005 dialogue timing/error recovery, ducking and TTS request, UDS/privacy events | QM AP diagnostic server | QM with safety-event retention |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-VR` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative)* / fail-safe actuator loop | **Not active.** Voice intents are QM cabin requests behind `HPC-CENTRAL`; no actuator loop | `G1` would activate only if voice control were fused into an ASIL-D safety actuation path *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count → `ZCU` | **Not active for ASR.** Microphone array front-end and hardware mute terminate on `ZCU-FL` (`ECU-IF-MIC`); only A2B PCM and IP cross to `HPC-COCKPIT` | Catalogue §6; domain §6 |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA → `HPC` | **PASS — decisive.** NPU wake/ASR, cloud fallback session policy and multi-zone intent arbitration consolidate on `HPC-COCKPIT` | Domain §1; [R5] |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **Not active for voice inference.** Inhibition boundary inherits `HPC-COCKPIT` G4 supervisor; hardware mic mute is independent of QM software | ISO 26262-9:2018 Clause 6 FFI [R14]; *(assumption)* |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU | **Not active.** No certified legacy voice ECU is carried forward | Would activate if a certified legacy emergency voice module were retained *(assumption)* |

```mermaid
flowchart TD
  START["ECU-IF-VR placement assessment"] --> G1{"G1 ASIL-D actuator loop"}
  G1 -- "No QM voice intent" --> G2{"G2 regional microphone and mute I/O"}
  G2 -- "No mic on ZCU-FL" --> G3{"G3 cross-zone NPU and cloud policy"}
  G3 -- "Yes HPC-COCKPIT NPU partition" --> G4{"G4 independent safety supervisor"}
  G4 -- "Inherited inhibition boundary" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place G3 vECU on HPC-COCKPIT"]
  G1 -- "Yes future safety actuation" --> EDGE["Activate G1 edge supervisor"]
  G5 -- "Yes legacy certified voice ECU" --> LEG["Activate G5 dedicated ECU via gateway"]
```

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` NPU partition; `ECU-IF-MIC` (`ZCU-FL`) supplies beam-formed PCM over A2B; `HPC-CENTRAL` terminates cloud TLS 1.3 and firewall policy | Catalogue §6, gates G3 |
| SoC class | Cockpit SoC with NPU, hardware audio trust zone and HSM *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD, MACsec), `ara::diag` (UDS ISO 14229-1 over DoIP ISO 13400-2, SOVD), `ara::ucm`, `ara::crypto`, Automotive API Gateway VSS/VISS [R1]–[R6]; mutual TLS 1.3 via `HPC-CENTRAL`; gPTP (IEEE 802.1AS) | [R1]–[R6]; domain `SEC-IF-001` |
| External interfaces | A2B deterministic 48 kHz microphone return (< 50 µs transport, 16-bit control CRC [R16]); 100/1000BASE-T1 backbone with MACsec/VLAN separation; VSS/VISS authorised intent publication over TLS [R5] | [R4][R5][R16] |
| Supply voltage | 9–16 V nominal LV rail; cold-crank dip to 2.8 V for 15 ms then recovery to 6 V *(public ISO 16750-2 cold-crank example, applied as assumption)* | [R17] |
| Electrical power | Share of `HPC-COCKPIT` 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; wake-word always-on partition 1–3 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; NPU throttle before eFuse load shedding | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07 series vehicle/ESA immunity 20 MHz–6 GHz with no unintended wake-word trigger during irradiation; paragraph 3.1.8 published RF statement applies to fitted radio transmitters | [R10] *(public test scope)* |
| Timing envelope | Wake-word detection ≤ 200 ms *(illustrative)*; local ASR intent emission ≤ 800 ms *(illustrative)*; cloud fallback ≤ 2 s *(illustrative)*; SOME/IP-SD takeover 100–500 ms *(illustrative)*; visual confirmation glance <= 2 s *(NHTSA [R17])* | `PERF-IF-003`; [R7][R17] |
| Safety / SOTIF allocation | QM(B) voice function; ISO 21448:2022 SOTIF analysis for false wake, misrecognition and audio injection [R15]; ASIL-B(B) inhibition boundary *(illustrative pending OEM HARA)*; ISO/SAE 21434 TARA for cloud ASR privacy and microphone abuse [R13] | [R14][R15]; *(illustrative)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-VR` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Local-only wake-word and bounded climate/navigation/media vocabulary *(assumption)* | HUD, RSE and premium amplifier disabled *(assumption)*; eCall retained | Smaller local ASR model; cloud fallback disabled by variant coding *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full local + cloud ASR, multi-zone voice, ISO 15118 charging-status queries *(assumption)* | All 18 D5 functions enabled *(assumption)* | Full NPU budget and mTLS cloud session policy |
| `VAR-CVAN-001` (commercial van) | Cab-noise robust local commands with reduced vocabulary *(assumption)*; gesture and RSE disabled | Cluster, telematics, eCall and digital key retained | Higher wake-word confidence floor for cab noise *(assumption)* |

Variant coding is written only under `0x29` Authentication + `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R2][R12]. ASR model activation is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

---
