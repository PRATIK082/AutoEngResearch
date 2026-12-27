# ECU-IF-VR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

# ECU-IF-VR — Voice Recognition ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-IF-VR` — Voice Recognition ECU (`USER-38`) · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host / SoC class / Stack / Safety / Placement:** `HPC-COCKPIT` NPU partition · Cockpit SoC NPU *(illustrative)* · SOME/IP, cloud TLS 1.3 via `HPC-CENTRAL`, AUTOSAR AP R24-11 VSS/VISS client · QM with ISO 21448:2022 SOTIF false-trigger controls and ISO/SAE 21434 privacy TARA *(illustrative)* · HPC (`G3`)  
**Input provenance:** `USER-38` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · `DERIVED` from [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md)  
**Baseline:** [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; all unsourced numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard. Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-VR-01` | IG_ON / KL30 wake; cold start | `WAKE`, `ASR`, `ECU-IF-MIC`, `ECU-SY-BOOT` | Hardware mute verified open only after privacy policy check; local wake model signed and ready *(assumption order)* | `REQ-IF-VR-F01`, `REQ-IF-VR-SEC03` |
| `UC-IF-VR-02` | Driver wake word plus "navigate to charger" while moving | `WAKE`, `ASR`, `DISPATCH`, `DIALOG`, `HPC-CENTRAL`, `ECU-IF-NAV` | Local intent within 800 ms *(illustrative)* with ISO 15005 dialogue gating; visual confirmation legible per ISO 15008 [R8] | `REQ-IF-VR-F02`, `REQ-IF-VR-S01` |
| `UC-IF-VR-03` | Local ASR low confidence or complex request | `ASR`, `DISPATCH`, `HPC-CENTRAL` | Cloud fallback over mutual TLS 1.3 with certificate pinning; no raw audio outside approved back-end | `REQ-IF-VR-F03`, `REQ-IF-VR-SEC01` |
| `UC-IF-VR-04` | Passenger speech, driver gaze away or false wake in noise | `WAKE`, `DISPATCH`, `ECU-AD-DMS`, `ECU-IF-ICU` | Intent inhibited on occupancy/gaze plausibility failure; no cabin actuation | `REQ-IF-VR-S02`, `REQ-IF-VR-I02` |
| `UC-IF-VR-05` | Hardware privacy switch engaged or microphone short/open | `WAKE`, `DIALOG`, `ECU-IF-MIC`, `ECU-SY-SOC` | Hardware mute interlock asserted with visible recording-off indication; `B22A1` / `U0100` latched | `REQ-IF-VR-SEC03`, `REQ-IF-VR-D01` |
| `UC-IF-VR-06` | Spoken ISO 15118-20 charging-status query or workshop diagnostic | `DISPATCH`, `DIALOG`, `HPC-CENTRAL`, `ECU-EN-ISO15118`, `ECU-NW-DIAG` | Read-only status via `HPC-CENTRAL`; `0x29` + `0x31` ASR calibration aborts while driving; RXSWIN DID read | `REQ-IF-VR-F04`, `REQ-IF-VR-D02` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-VR-F01` | Functional | Perform always-on wake-word spotting from `ECU-IF-MIC` PCM with hardware mute supervision and user-visible recording indication *(assumption)* | `FR-IF-004`; `SEC-IF-005`; D5 web evidence §1.7 | ATP wake-word detection and mute-indication test | `ECU-IF-VR`, `ECU-IF-MIC`, `ECU-IF-ICU` |
| `REQ-IF-VR-F02` | Functional | Run local NPU ASR over a bounded vocabulary and emit `voice_intent` with confidence and mode metadata to `HPC-CENTRAL` / `ECU-IF-ICU` | `FR-IF-004`; ISO 15005:2017 [R7] | ATP local vocabulary and confusion-matrix campaign | `ECU-IF-VR`, `ECU-IF-ICU`, `ECU-IF-NAV` |
| `REQ-IF-VR-F03` | Functional | On local low confidence or complex utterance, fall back to cloud ASR only through mutually authenticated TLS 1.3 at `HPC-CENTRAL` with certificate pinning | `SEC-IF-001`; [R13] | ATP cloud-failover and rogue-endpoint rejection test | `ECU-IF-VR`, `HPC-CENTRAL`, `ECU-NW-CGW` |
| `REQ-IF-VR-F04` | Functional | Handle spoken ISO 15118-20 charging-status queries as read-only intents via `HPC-CENTRAL`; never expose Plug and Charge credentials or charging-control commands to the voice partition [R18] | ISO 15118-20:2022/Amd 1:2026 [R18]; safety-bus isolation *(assumption)* | ATP negative charging-control and credential-isolation test | `ECU-IF-VR`, `ECU-EN-ISO15118`, `HPC-CENTRAL` |
| `REQ-IF-VR-P01` | Performance / timing | Wake-word detection ≤ 200 ms and local ASR intent emission ≤ 800 ms from end of speech *(illustrative)* under concurrent media load | `PERF-IF-003`, `PERF-IF-005` *(illustrative)* | STP load-swept wake and ASR latency bench | `ECU-IF-VR`, `ECU-IF-MIC` |
| `REQ-IF-VR-P02` | Performance / timing | Cloud ASR fallback complete within 2 s *(illustrative)* without dropping active route guidance; SOME/IP-SD takeover 100–500 ms *(illustrative)* | Domain §3.2 `PERF-IF-003` *(illustrative)* | STP link-drop and cloud-timeout failover test | `ECU-IF-VR`, `HPC-CENTRAL`, `ECU-IF-NAV` |
| `REQ-IF-VR-P03` | Performance / timing | Visual confirmation glance <= 2 s single and <= 12 s cumulative eyes-off-road *(NHTSA visual-manual guideline [R17])*; TTS response shall not pre-empt an ASIL-B tell-tale | [R17] *(secondary guideline)*; ISO 15005 [R7] | STP glance study and warning-pre-emption test | `ECU-IF-VR`, `ECU-IF-ICU`, `ECU-IF-AUD` |
| `REQ-IF-VR-S01` | Safety | ISO 21448:2022 SOTIF analysis shall cover false wake, misrecognition, audio injection and acoustic noise; confidence floor and speaker/occupancy plausibility shall gate every intent [R15] | ISO 21448:2022 [R15] *(assumption calibration)* | ATP SOTIF scenario matrix + STP confidence injection | `ECU-IF-VR`, `HPC-CENTRAL` |
| `REQ-IF-VR-S02` | Safety | On `cabin_occ`, `gaze_plausible` or `mic_mute_state` invalid, deny all voice intents and hold safe inhibition; QM voice channel shall have no path to propulsion, braking, steering or charging control | `FR-IF-004`; safety-bus isolation *(assumption)* | STP DMS fault injection and negative actuation test | `ECU-IF-VR`, `ECU-AD-DMS`, `HPC-CENTRAL` |
| `REQ-IF-VR-S03` | Safety | On microphone open/short, A2B loss or E2E failure of occupancy feed, fail silent by inhibiting the voice channel while retaining touch and physical HMI controls and reporting a Dem event | `SAF-IF-002` context; ISO 21448:2022 [R15] *(assumption)* | STP mic-fault, cable-break and E2E corruption test | `ECU-IF-VR`, `ECU-IF-MIC`, `ECU-SY-DEM` |
| `REQ-IF-VR-SEC01` | Security | Cloud ASR sessions shall use mutual TLS 1.3 with certificate pinning; TARA shall cover cellular stalking, IMSI catching, cloud ASR privacy and back-end spoofing [R13] | `SEC-IF-001`; ISO/SAE 21434 [R13]; UN R155 [R11] | STP rogue-base-station and invalid-certificate penetration test | `ECU-IF-VR`, `HPC-CENTRAL`, `ECU-SY-SOC` |
| `REQ-IF-VR-SEC02` | Security | Backbone SOME/IP voice-intent traffic shall be MACsec protected and VLAN separated; spoofed `voice_intent` offers are blocked at `HPC-CENTRAL` firewall and reported to IdsM | `SEC-IF-002`; [R4][R6] | STP rogue SOME/IP-SD injection test | `ECU-IF-VR`, `ECU-NW-FW`, `ECU-SY-SOC` |
| `REQ-IF-VR-SEC03` | Security | Microphone paths shall have a hardware mute interlock independent of QM software and a user-visible recording indication *(assumption)*; diagnostic writes shall require `0x29` Authentication and gPTP-stamped privacy/security events shall reach `ECU-SY-SOC` | `SEC-IF-005`; [R2]; UN R155 [R11] | STP mute-bypass, unauthorized `0x2E` and audit-log integrity test | `ECU-IF-VR`, `ECU-IF-MIC`, `ECU-SY-DEM` |
| `REQ-IF-VR-D01` | Diagnostics | Expose UDS ISO 14229-1 services via per-SoftwareCluster diagnostic server over DoIP ISO 13400-2 and SOVD; latch `B22A1`, `U0100`, `B1342` *(illustrative OEM assignments)* with gPTP-stamped `power_mode`, `mic_mute_state` and `asr_mode` snapshots | `DIAG-IF-001`–`DIAG-IF-003`; [R2] | ITP+STP DTC latch, snapshot and ageing test | `ECU-IF-VR`, `ECU-SY-DEM`, `ECU-NW-DIAG` |
| `REQ-IF-VR-D02` | Diagnostics | Distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026; require `0x29` before `0x2E` vocabulary coding and `0x31` microphone/ASR calibration; abort `0x31` while driving or muted | `DIAG-IF-004`; [R2] | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-VR`, `ECU-SY-DCM` |
| `REQ-IF-VR-D03` | Diagnostics | Read VIN `F190`, software version `F195`, ASR model version DID and RXSWIN plus integrity-validation-data via OBD/DoIP/UDS | `DIAG-IF-003`; UN R156 para 7.2.1.2.2 [R12] | STP DID readback and RXSWIN integrity check | `ECU-IF-VR`, `ECU-SY-OTA` |
| `REQ-IF-VR-V01` | Configuration / variant | `VAR-CEV-001` local-only vocabulary, `VAR-PSUV-001` full local + cloud ASR, and `VAR-CVAN-001` cab-noise robust local set shall be selected by authenticated variant coding *(assumption)* | `VAR-IF-001`–`VAR-IF-003` | ATP variant-matrix BOM and service-allowlist audit | `ECU-IF-VR`, `ECU-IF-ICU` |
| `REQ-IF-VR-V02` | Configuration / variant | Vocabulary, confidence thresholds and variant coding shall be written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; [R2][R12] | STP unauthorised-write rejection and power-cut-during-write test | `ECU-IF-VR`, `ECU-SY-DEM` |
| `REQ-IF-VR-V03` | Configuration / variant | A/B ASR model updates shall be authenticated by UCM and roll back to the last verified model on interrupted flash or integrity failure | UN R156 para 7.2.2.1 [R12]; [R3] | STP signed/unsigned model and rollback test | `ECU-IF-VR`, `ECU-SY-UCM` |
| `REQ-IF-VR-I01` | Interface | Service-oriented voice transport shall use SOME/IP + SOME/IP-SD over `ara::com` with big-endian network byte order and MACsec; microphone PCM arrives over A2B single-main daisy-chain with 16-bit control CRC [R16] | `IF-IF-001`, `IF-IF-002`; [R4][R16] | ITP SOME/IP, byte-order and A2B CRC test | `ECU-IF-VR`, `ECU-IF-MIC`, `ECU-IF-ICU` |
| `REQ-IF-VR-I02` | Interface | Publish `voice_intent`, `asr_mode` and `mic_mute_state` through authorised VSS/VISS paths; units and encodings follow the D5 signal dictionary *(assumption)* | `IF-IF-005`, `SEC-IF-006`; [R5] | ITP VISS path/claim and golden-vector test | `ECU-IF-VR`, `ECU-IF-ICU`, `ECU-AD-DMS` |
| `REQ-IF-VR-I03` | Interface | Regulated camera-monitor mirror replacement views are excluded from `ECU-IF-VR` and governed by ISO 16505 on the display path [R9] | ISO 16505:2019/Amd 1:2021 [R9] | ITP interface ownership and negative-routing test | `ECU-IF-VR`, `ECU-IF-DISP` |
| `REQ-IF-VR-E01` | Environmental / EMC / power | Microphone A2B return, wake-word NPU path and speaker reference shall meet UN R10 07-series immunity 20 MHz–6 GHz with no unintended wake-word trigger during irradiation; paragraph 3.1.8 RF statement applies to fitted radio transmitters | [R10] *(public test scope)* | STP ALSE/BCI 20 MHz–6 GHz with active wake-word monitoring | `ECU-IF-VR`, `ECU-IF-MIC`, `ECU-IF-AMP` |
| `REQ-IF-VR-E02` | Environmental / EMC / power | Junction limit 105 degC *(illustrative)* and ambient -40 to +85 degC *(assumption)* shall trigger NPU throttle before eFuse shedding; cold-crank dip to 2.8 V / 15 ms *(public example)* shall not assert false wake | `ENV-IF-003`; [R17] | STP thermal-chamber and cold-crank false-wake test | `ECU-IF-VR`, `ECU-EN-TSUP` |
| `REQ-IF-VR-E03` | Environmental / EMC / power | Sleep quiescent share < 0.5 W for `HPC-COCKPIT` *(illustrative)*; shed order RSE → amplifier → Wi-Fi → centre-display dimming retains cluster, eCall and key wake while cloud ASR is suspended first *(assumption)* | `ENV-IF-004` *(illustrative / assumption)* | STP quiescent-current and shed-sequence test | `ECU-IF-VR`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Every artifact carries `**Status**: Approved` as the target design-baseline gate; `**Implements**:` directives bind implementation tasks to requirement IDs (plain-code tooling: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact | Paired test artifact | Implements | Status | Evidence / acceptance |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-VR-001` domain voice allocation | `ATP-IF-VR-DOM-001` | `**Implements**: FR-IF-004, SEC-IF-001, SEC-IF-005` | `**Status**: Approved` | Domain §3 and §6 trace review |
| `SYS.1` | `SYS1-IF-VR-002` vehicle voice-intent and SOTIF/privacy boundary | `ATP-IF-VR-SYS1-002` | `**Implements**: REQ-IF-VR-F02, REQ-IF-VR-S01, REQ-IF-VR-S02` | `**Status**: Approved` | ISO 21448:2022 scenario and negative-actuation campaign [R15] |
| `HAZ` | `HAZ-IF-VR-009` false wake / misrecognition SOTIF hazard *(illustrative)* | `STP-IF-VR-HAZ-009` | `**Implements**: REQ-IF-VR-S01, REQ-IF-VR-S02, REQ-IF-VR-S03` | `**Status**: Approved` | SOTIF hazard matrix, mic-fault and audio-injection campaign |
| `SYS.2` | `SYS2-IF-VR-003` partition, mute interlock and VSS/VISS allocation | `STP-IF-VR-SYS2-003` | `**Implements**: REQ-IF-VR-I01, REQ-IF-VR-I02, REQ-IF-VR-SEC01` | `**Status**: Approved` | Interface contract and TARA review [R5][R13] |
| `HWE` | `HWE-IF-VR-004` NPU partition, A2B mic return, hardware mute, eFuse | `STP-IF-VR-HWE-004` | `**Implements**: REQ-IF-VR-E01, REQ-IF-VR-E02, REQ-IF-VR-E03` | `**Status**: Approved` | UN R10 07 immunity, thermal and mute-bypass bench [R10][R16][R17] |
| `SWE.1` | `SWE1-IF-VR-005` software requirements per SWC | `ATP-IF-VR-SWE1-005` | `**Implements**: REQ-IF-VR-F01..F04, REQ-IF-VR-D01..D03` | `**Status**: Approved` | Requirements review and bidirectional trace |
| `SWE.2` | `SWE2-IF-VR-006` SWC architecture and dynamic behaviour | `ITP-IF-VR-SWE2-006` | `**Implements**: REQ-IF-VR-P01..P03, REQ-IF-VR-SEC02..SEC03` | `**Status**: Approved` | vECU integration and cloud-failover bench |
| `SWE.3` | `SWE3-IF-VR-007` detailed design, runnables, intent confidence and mute gate | `UTP-IF-VR-SWE3-007` | `**Implements**: REQ-IF-VR-S01, REQ-IF-VR-S02, REQ-IF-VR-V03` | `**Status**: Approved` | Unit test, MISRA/CERT review and confidence-bound proof |
| `SWE.4` | `SWE4-IF-VR-008` unit verification and code metrics | `UTP-IF-VR-SWE4-008` | `**Implements**: REQ-IF-VR-I03, REQ-IF-VR-D02` | `**Status**: Approved` | Unit coverage and static-analysis report |

```mermaid
flowchart LR
  DOM["DOM-IF-VR-001 with ATP-IF-VR-DOM-001"] --> SYS1["SYS.1 SYS1-IF-VR-002 with ATP-IF-VR-SYS1-002"]
  SYS1 --> SYS2["SYS.2 SYS2-IF-VR-003 with STP-IF-VR-SYS2-003"]
  SYS1 --> HAZ["HAZ HAZ-IF-VR-009 with STP-IF-VR-HAZ-009"]
  SYS2 --> HWE["HWE HWE-IF-VR-004 with STP-IF-VR-HWE-004"]
  SYS2 --> SWE1["SWE.1 SWE1-IF-VR-005 with ATP-IF-VR-SWE1-005"]
  HAZ --> SWE1
  SWE1 --> SWE2["SWE.2 SWE2-IF-VR-006 with ITP-IF-VR-SWE2-006"]
  SWE2 --> SWE3["SWE.3 SWE3-IF-VR-007 with UTP-IF-VR-SWE3-007"]
  SWE3 --> SWE4["SWE.4 SWE4-IF-VR-008 with UTP-IF-VR-SWE4-008"]
  HWE --> TRACE["Bidirectional traceability matrix and safety assessment"]
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  MIC["ECU-IF-MIC A2B PCM and hardware mute"] --> WAKE["SWC-IF-VR-WAKE"]
  WAKE --> ASR["SWC-IF-VR-ASR local NPU"]
  HUB["HPC-CENTRAL mTLS 1.3 cloud ASR"] --> ASR
  ASR --> DISP["SWC-IF-VR-DISPATCH"]
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> DISP
  CDC["ECU-IF-CDC veh_speed and power_mode"] --> DISP
  DISP --> VISS["AUTOSAR AP VSS VISS gateway"]
  VISS --> ICU["ECU-IF-ICU HMI shell"]
  DISP --> DIA["SWC-IF-VR-DIALOG"]
  DIA --> AUD["ECU-IF-AUD ducking and TTS"]
  DIA --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-VR-WAKE` | Always-on wake spotting, hardware mute interlock, recording indication | QM(B) + SOTIF containment | 10 ms audio block | `R_WakeSpot`, `R_MuteGuard`, `R_RecIndication` |
| `SWC-IF-VR-ASR` | Local NPU ASR, authenticated cloud fallback, confidence calibration | QM(B) | Event / streaming | `R_LocalAsr`, `R_CloudFallback`, `R_ConfidenceCal` |
| `SWC-IF-VR-DISPATCH` | Intent allowlist, occupancy/motion plausibility, VSS/VISS publication | QM(B) / ASIL-B(B) inhibition boundary *(illustrative)* | 20 ms / event | `R_IntentAllow`, `R_OccupancyGate`, `R_VissPublish` |
| `SWC-IF-VR-DIALOG` | ISO 15005 dialogue state, ducking/TTS request, UDS/privacy events | QM with safety-event retention | 50 ms / event | `R_DialogState`, `R_DuckReq`, `R_DiagDispatch` |

```mermaid
stateDiagram-v2
  [*] --> VR_OFF
  VR_OFF --> VR_MUTED: KL30 wake with hardware mute asserted until policy check
  VR_MUTED --> VR_LISTEN: Privacy switch released and visible indication active
  VR_LISTEN --> VR_LOCAL_ASR: Valid wake word and confidence above floor
  VR_LOCAL_ASR --> VR_CLOUD_ASR: Local confidence low and cloud allowed by variant
  VR_LOCAL_ASR --> VR_DISPATCH: Confident local intent
  VR_CLOUD_ASR --> VR_DISPATCH: Authenticated TLS 1.3 result within 2 s illustrative
  VR_CLOUD_ASR --> VR_LISTEN: Cloud timeout or certificate rejection
  VR_DISPATCH --> VR_LISTEN: Intent acknowledged or declined by ISO 15005 gate
  VR_LISTEN --> VR_INHIBITED: Gaze away passenger-only or DMS E2E loss
  VR_DISPATCH --> VR_INHIBITED: Occupancy invalid or ASIL-B tell-tale active
  VR_INHIBITED --> VR_LISTEN: Prerequisites restored after debounce
  VR_LISTEN --> VR_MUTED: Hardware privacy switch engaged
```

---

## 5. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 5.1 `SWC-IF-VR-WAKE` — Wake-Word Spotting and Hardware Mute Interlock

**Block architecture (Diagram D1).** Traces `REQ-IF-VR-F01`, `REQ-IF-VR-SEC03`, `REQ-IF-VR-E01`. `R_MuteGuard` verifies the hardware mute line independently of QM software and drives the user-visible recording indication; `R_WakeSpot` runs the always-on keyword model only when capture is permitted. A false wake under RF irradiation or supply dip fails silent by returning to `VR_LISTEN` without emitting an intent.

```mermaid
flowchart LR
  MIC["ECU-IF-MIC A2B PCM"] --> MG["R_MuteGuard hardware mute and indicator"]
  SW["Hardware privacy switch"] --> MG
  MG --> WS["R_WakeSpot always-on keyword model"]
  WS --> ASR["SWC-IF-VR-ASR"]
  MG --> DIA["SWC-IF-VR-DIALOG privacy event"]
  WS --> DEM["ECU-SY-DEM B22A1"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-VR-05`, `REQ-IF-VR-SEC03`, `REQ-IF-VR-S03`.

```mermaid
flowchart TD
  BLK["10 ms audio block"] --> MUTE{"Hardware mute released and privacy switch open"}
  MUTE -- "No" --> OFF["Fail-safe stop capture and assert recording-off indication"]
  MUTE -- "Yes" --> MIC{"A2B PCM and CRC valid"}
  MIC -- "No" --> FAULT["Inhibit wake channel and latch B22A1 or U0100"]
  MIC -- "Yes" --> WAKE{"Wake score above 90 percent assumption"}
  WAKE -- "No" --> IDLE["Stay in VR_LISTEN"]
  WAKE -- "Yes" --> ASR["Forward audio window to local ASR"]
  OFF --> DIA["Report gPTP privacy event"]
  FAULT --> DIA
```

**Sequence diagram (Diagram D3).** Privacy switch, mute interlock and false-wake suppression (traces `UC-IF-VR-05`, `REQ-IF-VR-E01`).

```mermaid
sequenceDiagram
  participant DRV as "Driver privacy switch"
  participant MIC as "ECU-IF-MIC"
  participant WAKE as "SWC-IF-VR-WAKE"
  participant DIA as "SWC-IF-VR-DIALOG"
  participant SOC as "ECU-SY-SOC"
  MIC->>WAKE: A2B PCM block with 16-bit control CRC
  WAKE->>WAKE: R_WakeSpot score above floor
  DRV->>WAKE: Hardware privacy switch engaged
  WAKE->>MIC: Assert hardware mute independent of QM software
  WAKE->>DIA: Recording-off indication and privacy event
  DIA->>SOC: gPTP-stamped privacy state
  Note over WAKE,SOC: "No audio window forwarded after mute assertion"
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_MuteGuard`).** Explicit fail-safe branch and bounded score:

```c
#include <stdint.h>
#include <stdbool.h>

#define VR_WAKE_SCORE_MIN_PCT 90U   /* illustrative SOTIF wake threshold */

uint8_t Vr_WakeGuard(bool hw_mute_released, bool privacy_switch_open,
                     bool a2b_pcm_valid, uint8_t wake_score_pct,
                     bool *start_asr)
{
    uint8_t rc = 1U;                /* fail-safe: no ASR window */
    if (start_asr == NULL) {
        return 1U;
    }
    *start_asr = false;
    if ((hw_mute_released == true) && (privacy_switch_open == true) &&
        (a2b_pcm_valid == true) && (wake_score_pct >= VR_WAKE_SCORE_MIN_PCT)) {
        *start_asr = true;
        rc = 0U;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_MicPcm` | In | Beam-formed 48 kHz PCM from `ECU-IF-MIC` | PCM block | 10 ms | A2B 16-bit control CRC [R16] |
| `CH_PrivacySw` | In | Hardware privacy switch and mute feedback | Bool | Event | Dual-inverted hardware interlock |
| `CH_WakeEvt` | Out | Wake event + audio window to `ASR` | Struct | Event | Internal deadline |
| `CH_MuteState` | Out | `mic_mute_state` and recording indication | Bool | Event | Protected to `DIALOG` and `DISPATCH` |

**Scheduling and calibration.** 10 ms audio block *(illustrative)*, ≤ 3 ms WCET *(illustrative)* on NPU/ISP budget. Calibration: wake score floor 90 % *(illustrative SOTIF assumption)*, false-wake cooldown 1 s *(assumption)*, A2B control CRC [R16], cold-crank 2.8 V / 15 ms *(public example [R17])* shall not force mute-state corruption.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Microphone open/short or A2B loss | `R_MuteGuard` PCM/CRC monitor | Inhibit voice channel; keep touch/physical HMI | `B22A1`, `U0100` | `0x19` snapshot; `0x31` mic-loop routine |
| Hardware mute bypass attempt | Dual-inverted feedback comparison | Force mute and report security event | `B22A1` + security event | `0x22` DID `F195`; IdsM log |
| False wake from RF or acoustic noise | Confidence/cooldown and immunity test | Return to `VR_LISTEN` without intent | `B22A1` | `0x19` occurrence counter |

### 5.2 `SWC-IF-VR-ASR` — Local NPU ASR and Authenticated Cloud Fallback

**Block architecture (Diagram D4).** Traces `REQ-IF-VR-F02`, `REQ-IF-VR-F03`, `REQ-IF-VR-SEC01`, `REQ-IF-VR-V03`. `R_LocalAsr` runs the signed variant model on the NPU; `R_ConfidenceCal` emits confidence and explicit `unknown`; `R_CloudFallback` requests cloud ASR only through `HPC-CENTRAL` with mutual TLS 1.3 and certificate pinning, never exposing raw cabin audio to unauthorized endpoints [R13].

```mermaid
flowchart LR
  WAKE["SWC-IF-VR-WAKE audio window"] --> LA["R_LocalAsr signed NPU model"]
  UCM["ECU-SY-UCM model bundle"] --> LA
  LA --> CC["R_ConfidenceCal closed set and unknown"]
  CC --> CF["R_CloudFallback via HPC-CENTRAL mTLS 1.3"]
  CC --> DISP["SWC-IF-VR-DISPATCH"]
  CF --> DISP
  CF --> DEM["ECU-SY-DEM U2103 and IdsM"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-VR-03`, `REQ-IF-VR-S01`, ISO 21448:2022 [R15].

```mermaid
flowchart TD
  LOCAL["Local ASR hypothesis and confidence"] --> TH{"Confidence above 85 percent assumption"}
  TH -- "No" --> CLOUD{"Cloud enabled by variant and mTLS 1.3 ok"}
  CLOUD -- "No" --> UNK["Fail-safe unknown and inhibit intent"]
  CLOUD -- "Yes" --> SEND["Route through HPC-CENTRAL with certificate pinning"]
  TH -- "Yes" --> VOC{"Intent in variant-approved vocabulary"}
  VOC -- "No" --> UNK
  VOC -- "Yes" --> PUB["Publish local voice_intent with confidence"]
  SEND --> RESP{"Validated cloud result within 2 s illustrative"}
  RESP -- "Yes" --> PUB
  RESP -- "No" --> UNK
  UNK --> DISP["Request GEST-like safe inhibition and SOTIF counter"]
```

**Sequence diagram (Diagram D6).** Local ASR success and authenticated cloud fallback (traces `UC-IF-VR-03`, `REQ-IF-VR-F03`).

```mermaid
sequenceDiagram
  participant WAKE as "SWC-IF-VR-WAKE"
  participant ASR as "SWC-IF-VR-ASR"
  participant HUB as "HPC-CENTRAL"
  participant DISP as "SWC-IF-VR-DISPATCH"
  participant SOC as "ECU-SY-SOC"
  WAKE->>ASR: Wake event and audio window
  ASR->>ASR: R_LocalAsr confidence 72 percent illustrative
  ASR->>HUB: Cloud fallback request over mTLS 1.3 with pinning
  HUB-->>ASR: Validated transcript and intent within 2 s illustrative
  ASR->>DISP: voice_intent asr_mode cloud
  HUB--xASR: Invalid certificate on subsequent attempt
  ASR->>DISP: Fail-safe unknown and inhibit intent
  ASR->>SOC: gPTP-stamped certificate-rejection security event
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_WakeEvt` | In | Wake event + audio window | Struct | Event | Internal deadline |
| `CH_ModelBundle` | In | Signed variant ASR model | Blob + hash | Event | UCM authenticity + signature [R3] |
| `CH_CloudSession` | In / Out | Cloud ASR PDU via `HPC-CENTRAL` | mTLS 1.3 | Event | Mutual TLS 1.3 + cert pinning [R13] |
| `CH_AsrHyp` | Out | `voice_intent`, `confidence`, `asr_mode` | Struct | Event | CRC + monotonic counter |

**Scheduling and calibration.** Event/streaming *(illustrative)*, ≤ 120 ms local ASR WCET *(illustrative)*; end-to-end wake + local intent ≤ 800 ms *(illustrative)*; cloud fallback ≤ 2 s *(illustrative)*. Calibration: confidence floor 85 % *(illustrative SOTIF assumption)*, vocabulary allowlist per variant, cloud pinning store managed with `ECU-SY-PKI` *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Cloud unreachable or certificate reject | mTLS handshake / pin check | Fall back to local or fail-safe unknown | `U2103`, `U0100` | `0x19` snapshot; security-event report |
| Misrecognition / audio injection | Confidence floor and SOTIF scenario gate | Inhibit intent and log SOTIF counter | `B22A1`, `U2101` | `0x31` model-integrity routine under `0x29` auth |
| NPU overload or unsigned model | Watchdog and UCM check | Drop inference; roll back model | `U3000`, `U2101` | `0x22` DID `F195`; `0x85` denied for inhibition faults |

### 5.3 `SWC-IF-VR-DISPATCH` — Intent Allowlist, Occupancy Gate and VSS/VISS Broker

**Block architecture (Diagram D7).** Traces `REQ-IF-VR-F04`, `REQ-IF-VR-S02`, `REQ-IF-VR-SEC02`, `REQ-IF-VR-I02`. `R_IntentAllow` restricts voice intents to the variant allowlist and rejects any actuation or charging-control target; `R_OccupancyGate` checks `cabin_occ`, `gaze_plausible`, `veh_speed` and ASIL-B tell-tale status before `R_VissPublish` forwards through `HPC-CENTRAL` and the AUTOSAR AP R24-11 VSS/VISS gateway [R5][R6].

```mermaid
flowchart LR
  ASR["SWC-IF-VR-ASR voice_intent"] --> IA["R_IntentAllow variant allowlist"]
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> OG["R_OccupancyGate E2E verify"]
  CDC["ECU-IF-CDC veh_speed and tell-tale latch"] --> OG
  IA --> OG
  OG --> PUB["R_VissPublish authorised intent"]
  PUB --> HUB["HPC-CENTRAL firewall and IdsM"]
  HUB --> ICU["ECU-IF-ICU HMI shell"]
  OG --> DEM["ECU-SY-DEM B22A1 and U0100"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-VR-04`, `REQ-IF-VR-S02`, ISO 15005 [R7].

```mermaid
flowchart TD
  INT["Candidate voice_intent"] --> ALLOW{"Intent in variant allowlist and no actuation target"}
  ALLOW -- "No" --> SAFE["R_OccupancyGate deny and log SOTIF event"]
  ALLOW -- "Yes" --> OCC{"cabin_occ gaze and E2E valid"}
  OCC -- "No" --> SAFE
  OCC -- "Yes" --> WARN{"ASIL-B tell-tale or warning active"}
  WARN -- "Yes" --> SUP["Suppress non-safety voice action"]
  WARN -- "No" --> MOT{"ISO 15005 motion suitability and glance OK"}
  MOT -- "No" --> SIMPLE["Restrict to simple dialogue or deny"]
  MOT -- "Yes" --> PUB["Publish via VSS VISS and HPC-CENTRAL"]
  SAFE --> DEM["Latch B22A1 with gPTP snapshot"]
  SUP --> PUB
  SIMPLE --> PUB
```

**Sequence diagram (Diagram D9).** Passenger speech, gaze-away and charging-command denial (traces `UC-IF-VR-04`, `UC-IF-VR-06`).

```mermaid
sequenceDiagram
  participant ASR as "SWC-IF-VR-ASR"
  participant DMS as "ECU-AD-DMS"
  participant DISP as "SWC-IF-VR-DISPATCH"
  participant HUB as "HPC-CENTRAL"
  participant ISO as "ECU-EN-ISO15118"
  participant DEM as "ECU-SY-DEM"
  DMS->>DISP: cabin_occ driver plus gaze_plausible false
  ASR->>DISP: voice_intent set_climate confidence 90 percent illustrative
  DISP->>DISP: R_OccupancyGate deny intent
  DISP->>DEM: Log inhibition event with snapshot
  ASR->>DISP: voice_intent start_charging read-only query
  DISP->>HUB: Forward status query only with no control authority
  HUB->>ISO: Read ISO 15118-20 session status via mTLS 1.3
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_AsrHyp` | In | `voice_intent`, `confidence`, `asr_mode` | Struct | Event | CRC + counter |
| `CH_DmsState` | In | `cabin_occ`, `gaze_plausible` | Enum, bool | 20 ms | E2E CRC/counter/deadline |
| `CH_VehState` | In | `veh_speed`, `power_mode`, `tell_tale_latch` | km/h, enum, bool | 20 ms | E2E from `ECU-IF-CDC` |
| `CH_VoicePermit` | Out | Authorised `voice_intent` via VSS/VISS | JSON over TLS | Event | Deny-by-default claims [R5] |

**Scheduling and calibration.** 20 ms cyclic / event *(illustrative)*, ≤ 3 ms WCET *(illustrative)*. Calibration: variant intent allowlist, motion lockout 5 km/h *(assumption)*, ISO 15005 dialogue priority [R7], NHTSA glance <= 2 s / <= 12 s [R17].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| DMS occupancy E2E loss | CRC/counter/deadline | Deny all voice intents; retain touch/physical HMI | `U0100`, `B22A1` | `0x19` snapshot; `0x85` denied for inhibition events |
| Unauthorised actuation or charging intent | `R_IntentAllow` allowlist | Deny intent; report security/SOTIF event | `U2101` + security event | `0x22` DID `F195`; IdsM log |
| Spoofed `voice_intent` on backbone | MACsec + firewall allowlist | Drop and report IdsM event | `U2101` | `0x19` security-event read |

### 5.4 `SWC-IF-VR-DIALOG` — ISO 15005 Dialogue, Audio Focus and Diagnostics

**Block architecture (Diagram D10).** Traces `REQ-IF-VR-P03`, `REQ-IF-VR-D01`–`D03`, `REQ-IF-VR-SEC03`. `R_DialogState` manages prompt timing, error recovery and controllability under ISO 15005 [R7]; `R_DuckReq` requests TTS ducking from `ECU-IF-AUD` without pre-empting safety chimes; `R_DiagDispatch` provides UDS ISO 14229-1 over DoIP/SOVD with `0x29` Authentication, `0x31` calibration interlock and RXSWIN reporting [R2][R12].

```mermaid
flowchart LR
  DISP["SWC-IF-VR-DISPATCH permitted intent"] --> DS["R_DialogState ISO 15005"]
  DS --> DR["R_DuckReq to ECU-IF-AUD"]
  DS --> ICU["ECU-IF-ICU visual confirmation ISO 15008"]
  TST["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS SOVD"]
  DD --> SG["R_SweepGuard drive and mute interlock"]
  SG --> DEM["ECU-SY-DEM DTC and RXSWIN"]
  WAKE["SWC-IF-VR-WAKE privacy state"] --> PE["gPTP privacy event"]
  PE --> SOC["ECU-SY-SOC"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-VR-D02`, `REQ-IF-VR-P03`.

```mermaid
flowchart TD
  REQ["Prompt or diagnostic request"] --> WARN{"ASIL-B tell-tale or safety chime active"}
  WARN -- "Yes" --> SUP["Fail-safe suppress TTS and visual confirmation"]
  WARN -- "No" --> SVC{"Diagnostic 0x2E or 0x31 requested"}
  SVC -- "No" --> OK["Serve ISO 15005 prompt or 0x22 DID read"]
  SVC -- "Yes" --> AUTH{"0x29 Authentication passed"}
  AUTH -- "No" --> DENY["Deny by default and report IdsM event"]
  AUTH -- "Yes" --> LOCK{"PARK unmuted and no warning latched"}
  LOCK -- "No" --> ABORT["Abort routine and retain safety events"]
  LOCK -- "Yes" --> EXEC["Execute authenticated calibration or coding"]
  SUP --> DEM["Store interlock event"]
  DENY --> SOC["gPTP security event"]
  ABORT --> SOC
```

**Sequence diagram (Diagram D12).** Warning pre-emption, authenticated calibration abort and RXSWIN read (traces `UC-IF-VR-06`, `REQ-IF-VR-D02`).

```mermaid
sequenceDiagram
  participant DISP as "SWC-IF-VR-DISPATCH"
  participant DIA as "SWC-IF-VR-DIALOG"
  participant AUD as "ECU-IF-AUD"
  participant TST as "Workshop tester"
  participant DEM as "ECU-SY-DEM"
  DISP->>DIA: Permitted navigation voice reply
  DIA->>AUD: Request media ducking for TTS
  Note over DIA,AUD: "Safety chime always pre-empts TTS"
  TST->>DIA: 0x29 Authentication then 0x31 mic ASR calibration
  DIA->>DIA: R_SweepGuard checks PARK and mute state
  DIA-->>TST: Routine aborted with conditionsNotCorrect
  TST->>DIA: 0x22 read F190 F195 model version and RXSWIN DID
  DIA->>DEM: Read signed version and integrity validation data
  DIA-->>TST: Return RXSWIN record
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_VoicePermit` | In | Permitted `voice_intent` | Struct | Event | Signed internal permit |
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication (`0x27` legacy separate) |
| `CH_DuckCmd` | Out | TTS duck request and priority | Enum | Event | QM request to `ECU-IF-AUD` |
| `CH_VisConfirm` | Out | ISO 15008 legible confirmation state | Struct | Event | VSS/VISS authorised path |
| `CH_PrivacyEvt` | Out | gPTP-stamped privacy/security event | Struct | Event | MACsec + IdsM |

**Scheduling and calibration.** 50 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: ISO 15005 prompt timeout 2 s *(assumption)*, error-retry count 2 *(assumption)*, `0x85` never suppresses inhibition or privacy events *(assumption policy)*, RXSWIN DID readable over OBD [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| TTS or visual confirmation conflict with warning | ISO 15005 priority arbitration | Suppress prompt; request ducking | `U2101` | `0x19` snapshot; `0x85` denied for safety events |
| Unauthorised `0x2E` / `0x31` | `0x29` Authentication check | Reject request; security event | `U2101` + security event | `0x19` security-event read |
| Interrupted model/variant flash | UCM power/resource check | Roll back to verified model | `U3000`, `U2101` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant VR as "ECU-IF-VR partitions"
  participant DMS as "ECU-AD-DMS"
  participant HUB as "HPC-CENTRAL"
  participant HMI as "ECU-IF-ICU and ECU-IF-AUD"
  MIC->>VR: A2B 48 kHz PCM and hardware mute state
  VR->>VR: Wake word within 200 ms and local ASR within 800 ms illustrative
  DMS->>VR: cabin_occ and gaze_plausible E2E
  VR->>HUB: Authorised VSS VISS voice_intent with confidence
  HUB->>HMI: Forward with glance-bounded confirmation and TTS ducking
  Note over VR,HMI: "On mute gaze away low confidence or E2E loss voice channel fails silent"
  Note over VR,HMI: "ASIL-B tell-tales and safety chimes always pre-empt TTS and confirmation"
```

End-to-end voice budget *(illustrative pending OEM SOTIF sign-off)*: wake spotting ≤ 200 ms → local NPU ASR ≤ 500 ms → confidence/debounce ≤ 50 ms → occupancy/ISO 15005 gate ≤ 20 ms → VSS/VISS + confirmation ≤ 30 ms, total ≤ 800 ms for local intents; cloud fallback ≤ 2 s *(illustrative)*; A2B microphone transport < 50 µs at 48 kHz [R16]. No value in this chain is a normative HMI FTTI; all remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-VR` | Open gap / action |
|---|---|---|---|
| No public production specification for the exact VR SWC split or wake thresholds | D5 web evidence §1.7 and §5 `CAL-D5-12`, `CAL-D5-14` | Four SWCs, 90 % wake floor, 85 % ASR confidence floor and 800 ms / 2 s budgets are *(illustrative / assumption)* | Calibrate against selected NPU model, cab noise and OEM human-factors study |
| Cloud ASR privacy and back-end spoofing are explicit TARA assets | ISO/SAE 21434:2021 [R13], UN R155 [2025/5] [R11], ISO 21448:2022 [R15] | Hardware mute interlock, visible recording indication, mTLS 1.3 pinning and gPTP privacy events model both security and SOTIF containment | Complete TARA for cloud ASR and validate hardware mute cannot be bypassed by QM software |
| ISO 15005 dialogue suitability constrains voice; ISO 15008 constrains visual confirmation | ISO 15005:2017 [R7], ISO 15008:2017 [R8], NHTSA glance guidance [R17], ISO 16505 scope note [R9] | Dialogue state, error recovery, glance budget and ISO 16505 display-path exclusion included | Verify in-vehicle dialogue compliance and glance limits; confirm ISO 16505 ownership in review |
| UN R10 07-series extends immunity to 6 GHz and requires an RF statement for fitted transmitters | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | Microphone return and wake path qualified over 20 MHz–6 GHz with unintended-wake monitoring | Run ALSE/BCI immunity with active wake-word and complete paragraph 3.1.8 RF statement where applicable |
| ISO 15118-20 governs V2G charging communication, not voice command authority | ISO 15118-20:2022 + Amd 1:2026 (TLS 1.3 for every session, Plug and Charge, bidirectional transfer) [R18] | Spoken charging queries are read-only intents via `HPC-CENTRAL`; credentials and control stay in `ECU-EN-ISO15118` | Confirm no charging-command service is reachable via VSS/VISS from QM voice apps |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR cabin clients | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | Voice intents published behind deny-by-default authorisation and security-event reporting | Confirm VISS path catalogue, role claims and `0x85` exclusion of inhibition/privacy events |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (display-path scope boundary for mirror replacement views) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clauses 6–7 FFI and dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
16. `[R16]` A2B single-main multi-subordinate automotive audio bus — AD2426/27/28 datasheet (50 Mbps, < 50 µs at 48 kHz, 16-bit control CRC) — https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf — accessed 2026-12-26.
17. `[R17]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) and NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html · https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
18. `[R18]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface (TLS 1.3 for every session, Plug and Charge, bidirectional power transfer) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

