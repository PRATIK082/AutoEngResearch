# ECU-IF-GEST Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-IF-GEST` is the **3D hand-gesture classification** vECU mapped from `USER-37`. It captures in-cabin infrared / time-of-flight depth frames, classifies a bounded gesture vocabulary with an NPU model and publishes `gesture_id` intents to the HMI shell (`ECU-IF-ICU`) through `HPC-CENTRAL` after driver-occupancy and gaze plausibility from `ECU-AD-DMS` *(assumption gating contract; no public production specification for 3D hand-gesture classification was found in the D5 evidence corpus)*.

The governing risk is not an electronic fault alone but **intended-function misclassification**: an unintended gesture triggering a volume, climate or route action while driving is an ISO 21448:2022 SOTIF hazard [R15]. `ECU-IF-GEST` therefore carries no vehicle actuation authority; all intents are low-consequence cabin commands mediated by `HPC-CENTRAL`, subject to ISO 15005:2017 dialogue suitability, timeliness, controllability and error tolerance [R7], with visual confirmation legible under ISO 15008:2017 [R8] and a <= 2 s single glance / <= 12 s cumulative eyes-off-road visual-manual budget *(secondary NHTSA guideline [R16])*. Any regulated camera-monitor mirror replacement view remains out of scope of `ECU-IF-GEST` and is governed by ISO 16505:2019/Amd 1:2021 on the display path [R9].

Privacy is a first-class design constraint: a hardware camera shutter/mute line and user-visible recording indication *(assumption)* prevent covert cabin imaging; depth frames are processed on the vision partition and are never exported raw to cloud services. Non-AUTOSAR cabin applications consume gesture events only via the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation and security-event reporting [R5][R6].

Four SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-GEST-CAP`, `SWC-IF-GEST-CLS`, `SWC-IF-GEST-GATE`) with `SWC-IF-GEST-VISS` for the VSS/VISS intent gateway, diagnostics and privacy-event agent:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-GEST-CAP` | IR/ToF frame acquisition, exposure control, hardware shutter and sensor health | QM vision partition | QM(B) |
| `SWC-IF-GEST-CLS` | 3D hand/landmark feature extraction, bounded NPU gesture classification, confidence output | QM vision partition | QM(B) with SOTIF containment |
| `SWC-IF-GEST-GATE` | Occupancy, gaze, motion and ISO 15005 dialogue gating; debounce and fail-safe inhibition | QM vision partition + safety-supervised gate | QM(B) / ASIL-B(B) inhibition boundary *(illustrative)* |
| `SWC-IF-GEST-VISS` | VSS/VISS authorised intent publication, UDS/DoIP/SOVD diagnostics, privacy/security events | QM AP diagnostic server | QM with safety-event retention |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-GEST` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative)* / fail-safe actuator loop | **Not active.** No actuator loop; gesture output is QM cabin intent behind `HPC-CENTRAL` | `G1` would activate only if gestures were fused into an ASIL-D safety actuation path *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count → `ZCU` | **Not active.** IR/ToF sensor is cockpit-local; no regional power switching in `ECU-IF-GEST` | Catalogue §6; domain §6 |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA → `HPC` | **PASS — decisive.** Vision inference, occupancy fusion from `ECU-AD-DMS` and HMI intent arbitration consolidate on `HPC-COCKPIT` | Domain §1; D5 web evidence §1.7 |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **Not active for gesture inference.** Inhibition boundary inherits `HPC-COCKPIT` G4 supervisor; no independent safety supply allocated to the camera | ISO 26262-9:2018 Clause 6 FFI [R14]; *(assumption)* |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU | **Not active.** No certified legacy gesture ECU is carried forward | Would activate if a certified legacy gesture module were retained *(assumption)* |

```mermaid
flowchart TD
  START["ECU-IF-GEST placement assessment"] --> G1{"G1 ASIL-D actuator loop"}
  G1 -- "No QM cabin intent" --> G2{"G2 regional high-channel I/O"}
  G2 -- "No cockpit-local IR ToF sensor" --> G3{"G3 cross-zone vision fusion"}
  G3 -- "Yes vision partition on HPC-COCKPIT" --> G4{"G4 independent safety supervisor"}
  G4 -- "Inherited HPC inhibition boundary" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place G3 vECU on HPC-COCKPIT"]
  G1 -- "Yes future safety actuation" --> EDGE["Activate G1 edge supervisor"]
  G5 -- "Yes legacy certified gesture ECU" --> LEG["Activate G5 dedicated ECU via gateway"]
```

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` vision partition; `ECU-AD-DMS` supplies `cabin_occ` and `gaze_plausible`; `HPC-CENTRAL` brokers cabin intents | Catalogue §6, gates G3 |
| SoC class | Vision SoC partition with NPU, IR/ToF depth front-end and hardware privacy shutter *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD, DDS, MACsec), `ara::diag` (UDS ISO 14229-1 over DoIP ISO 13400-2, SOVD), `ara::ucm`, Automotive API Gateway VSS/VISS [R1]–[R6]; gPTP (IEEE 802.1AS) | [R1]–[R6] |
| External interfaces | 100/1000BASE-T1 backbone with MACsec and VLAN separation; DDS intra-partition depth-metadata transport *(assumption)*; MIPI CSI-2 IR/ToF sensor link *(assumption)*; VSS/VISS event publication over TLS [R5] | [R4][R5]; catalogue §6 |
| Supply voltage | 9–16 V nominal LV rail; cold-crank dip to 2.8 V for 15 ms then recovery to 6 V *(public ISO 16750-2 cold-crank example, applied as assumption)* | [R17] |
| Electrical power | Share of `HPC-COCKPIT` 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; vision gesture partition 2–6 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; NPU inference rate reduced before eFuse load shedding | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07 series vehicle/ESA immunity 20 MHz–6 GHz (10 V/m over > 90 % of 2–6 GHz, minimum 8 V/m above 2 GHz); paragraph 3.1.8 published RF statement applies to fitted radio transmitters near the cabin sensor harness | [R10] *(public test scope)* |
| Timing envelope | Gesture classification and intent emission ≤ 150 ms from gesture completion *(illustrative)*; SOME/IP-SD service takeover 100–500 ms *(illustrative)*; visual confirmation glance <= 2 s *(NHTSA guideline [R16])* | `PERF-IF-003`; [R7][R16] |
| Safety / SOTIF allocation | QM(B) intended gesture function; ISO 21448:2022 SOTIF analysis for false activation, missed inhibition and model distribution shift [R15]; no ASIL allocation to inference; ASIL-B(B) inhibition boundary *(illustrative pending OEM HARA)* | [R14][R15]; *(illustrative)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-GEST` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Bounded volume, track-skip and climate-fan gesture set *(assumption)* | HUD, RSE and premium amplifier disabled *(assumption)* | Reduced NPU model and single IR sensor *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full gesture vocabulary with multi-zone rear-seat isolation *(assumption)* | All 18 D5 functions enabled *(assumption)* | Higher NPU budget and multi-camera occupancy fusion |
| `VAR-CVAN-001` (commercial van) | **Gesture disabled** per domain `VAR-IF-003` *(assumption)* | Cluster, telematics, eCall and digital key retained | Service offer removed from allowlist and variant coding record |

Variant coding is written only under `0x29` Authentication + `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R2][R12]. Model-bundle activation is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

---
