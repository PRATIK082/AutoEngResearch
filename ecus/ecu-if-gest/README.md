# ECU-IF-GEST ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

# ECU-IF-GEST — Gesture Control ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-IF-GEST` — Gesture Control ECU (`USER-37`) · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host / SoC class / Stack / Safety / Placement:** `HPC-COCKPIT` vision partition · Vision SoC partition *(illustrative)* · SOME/IP, DDS, AUTOSAR AP R24-11 VSS/VISS client · QM with ISO 21448:2022 SOTIF false-trigger controls *(illustrative)* · HPC (`G3`)  
**Input provenance:** `USER-37` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · `DERIVED` from [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md)  
**Baseline:** [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; all unsourced numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard. Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-GEST-01` | IG_ON / KL30 wake; cold start | `CAP`, `CLS`, `GATE`, `ECU-AD-DMS` | Sensor health, shutter state and occupancy feed validated before any gesture intent is accepted *(assumption order)* | `REQ-IF-GEST-F01`, `REQ-IF-GEST-P01` |
| `UC-IF-GEST-02` | Driver performs volume swipe while driving | `CAP`, `CLS`, `GATE`, `ECU-IF-MFM`, `ECU-IF-ICU` | E2E-protected gesture intent published within 150 ms *(illustrative)*; ISO 15005 dialogue gating applied [R7] | `REQ-IF-GEST-F02`, `REQ-IF-GEST-S01` |
| `UC-IF-GEST-03` | Passenger gesture or driver gaze away from road | `GATE`, `ECU-AD-DMS`, `ECU-IF-ICU` | Intent inhibited on occupancy/gaze plausibility failure; no HMI action | `REQ-IF-GEST-S02`, `REQ-IF-GEST-I02` |
| `UC-IF-GEST-04` | Camera occlusion, IR interference or model confidence drop | `CAP`, `CLS`, `GATE`, `ECU-SY-DEM` | Fail-safe inhibition of gesture channel; `B22A1` / `U0100` with gPTP snapshot; non-gesture HMI controls remain reachable | `REQ-IF-GEST-S03`, `REQ-IF-GEST-D01` |
| `UC-IF-GEST-05` | Privacy switch engaged or diagnostic camera test requested | `CAP`, `VISS`, `ECU-SY-SOC`, `ECU-NW-DIAG` | Hardware shutter asserted and recording indication active; `0x29` + `0x31` calibration abort while driving | `REQ-IF-GEST-SEC03`, `REQ-IF-GEST-D02` |
| `UC-IF-GEST-06` | OTA model update or variant change to `VAR-CVAN-001` | `VISS`, `CAP`, `ECU-SY-UCM`, `ECU-SY-OTA` | Signed model bundle verified with A/B rollback; gesture service offer removed on van variant; RXSWIN updated | `REQ-IF-GEST-V01`, `REQ-IF-GEST-V03` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-GEST-F01` | Functional | Acquire 3D IR/ToF depth frames, run sensor health and hardware-shutter supervision, and publish `gesture_ready` only after verified boot and occupancy-feed availability *(assumption)* | `FR-IF-004`; D5 web evidence §1.7 *(no public production gesture spec)* | ATP sensor-health and boot-order campaign | `ECU-IF-GEST`, `ECU-AD-DMS` |
| `REQ-IF-GEST-F02` | Functional | Classify the variant-approved gesture vocabulary with confidence metadata and publish `gesture_id` intents only to `ECU-IF-ICU` / `ECU-IF-MFM` through `HPC-CENTRAL` | `FR-IF-004`; ISO 15005:2017 [R7] | ATP gesture-vocabulary confusion-matrix test | `ECU-IF-GEST`, `ECU-IF-ICU`, `HPC-CENTRAL` |
| `REQ-IF-GEST-F03` | Functional | Enforce occupancy, driver gaze and motion plausibility via `ECU-AD-DMS` and `ECU-IF-CDC`; inhibit passenger or glance-unsafe gestures | `FR-IF-004`; [R7] + NHTSA glance envelope [R16] *(assumption)* | ATP passenger-gesture and gaze-away injection | `ECU-IF-GEST`, `ECU-AD-DMS`, `ECU-IF-CDC` |
| `REQ-IF-GEST-F04` | Functional | Return visual confirmation of accepted gestures on `ECU-IF-ICU` with ISO 15008 legible contrast, character size and image stability [R8] | ISO 15008:2017 [R8] | ATP confirmation-legibility review | `ECU-IF-GEST`, `ECU-IF-ICU` |
| `REQ-IF-GEST-P01` | Performance / timing | Gesture completion to intent emission ≤ 150 ms *(illustrative)* on NPU budget under concurrent HMI rendering | `PERF-IF-003` *(illustrative)* | STP load-swept inference-latency bench | `ECU-IF-GEST`, `ECU-IF-ICU` |
| `REQ-IF-GEST-P02` | Performance / timing | SOME/IP-SD subscription and service takeover complete within 100–500 ms *(illustrative)*; intent delivery preserves monotonic ordering | Domain §3.2 `PERF-IF-003` *(illustrative)* | STP link-drop and service-restart test | `ECU-IF-GEST`, `ECU-IF-CDC` |
| `REQ-IF-GEST-P03` | Performance / timing | Visual confirmation glance <= 2 s single and <= 12 s cumulative eyes-off-road *(NHTSA visual-manual guideline)*; no confirmation popup shall pre-empt an ASIL-B tell-tale | [R16] *(secondary guideline)*; ISO 15005 [R7] | STP glance study and warning-pre-emption test | `ECU-IF-GEST`, `ECU-IF-ICU`, `ECU-IF-IC` |
| `REQ-IF-GEST-S01` | Safety | ISO 21448:2022 SOTIF analysis shall cover false-positive and false-negative gesture classification, occlusion, IR interference and model distribution shift; confidence floor and debounce shall gate every published intent [R15] | ISO 21448:2022 [R15] *(assumption calibration)* | ATP SOTIF scenario campaign + STP confidence/debounce injection | `ECU-IF-GEST`, `HPC-CENTRAL` |
| `REQ-IF-GEST-S02` | Safety | On `cabin_occ` or `gaze_plausible` invalid, deny all gesture intents and hold safe inhibition; QM gesture channel shall have no path to propulsion, braking or steering control | `FR-IF-004`; safety-bus isolation *(assumption)* | STP DMS fault injection and negative actuation test | `ECU-IF-GEST`, `ECU-AD-DMS`, `HPC-CENTRAL` |
| `REQ-IF-GEST-S03` | Safety | On camera occlusion, sensor fault or E2E loss of occupancy feed, fail silent by inhibiting the gesture channel, retaining touch/voice HMI controls and reporting a Dem event | `SAF-IF-002` context; ISO 21448:2022 [R15] *(assumption)* | STP occlusion, sensor-unplug and E2E corruption test | `ECU-IF-GEST`, `ECU-SY-DEM`, `ECU-IF-ICU` |
| `REQ-IF-GEST-SEC01` | Security | Non-AUTOSAR cabin applications shall access gesture intents only through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation and security-event reporting | `SEC-IF-006`; [R5][R6]; UN R155 [R11] | STP unauthorised VISS path/role test and audit-log check | `ECU-IF-GEST`, `ECU-IF-ICU`, `ECU-SY-SOC` |
| `REQ-IF-GEST-SEC02` | Security | Backbone SOME/IP traffic shall be MACsec protected and VLAN separated; spoofed `gesture_id` offers shall be blocked at `HPC-CENTRAL` firewall and reported to IdsM | `SEC-IF-002`; [R4][R6] | STP rogue SOME/IP-SD injection test | `ECU-IF-GEST`, `ECU-NW-FW`, `ECU-SY-SOC` |
| `REQ-IF-GEST-SEC03` | Security | A hardware camera shutter/mute line and user-visible recording indication *(assumption)* shall disable capture; raw depth frames shall never leave the vision partition, and diagnostic calibration shall require `0x29` Authentication | `SEC-IF-005`; [R2][R13]; UN R155 [R11] | STP shutter-bypass, raw-frame egress and auth-bypass test | `ECU-IF-GEST`, `ECU-SY-DEM`, `ECU-SY-SOC` |
| `REQ-IF-GEST-D01` | Diagnostics | Expose UDS ISO 14229-1 services via per-SoftwareCluster diagnostic server over DoIP ISO 13400-2 and SOVD; latch `B22A1`, `U0100`, `B1342` *(illustrative OEM assignments)* with gPTP-stamped `power_mode`, `cabin_occ` and `gesture_confidence` snapshots | `DIAG-IF-001`–`DIAG-IF-003`; [R2] | ITP+STP DTC latch, snapshot and ageing test | `ECU-IF-GEST`, `ECU-SY-DEM`, `ECU-NW-DIAG` |
| `REQ-IF-GEST-D02` | Diagnostics | Distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026; require `0x29` before `0x2E` gesture coding and `0x31` depth/ranging calibration; abort `0x31` when driving or privacy shutter is engaged | `DIAG-IF-004`; [R2] | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-GEST`, `ECU-SY-DCM` |
| `REQ-IF-GEST-D03` | Diagnostics | Read VIN `F190`, software version `F195`, model-bundle version DID and RXSWIN plus integrity-validation-data via OBD/DoIP/UDS | `DIAG-IF-003`; UN R156 para 7.2.1.2.2 [R12] | STP DID readback and RXSWIN integrity check | `ECU-IF-GEST`, `ECU-SY-OTA` |
| `REQ-IF-GEST-V01` | Configuration / variant | `VAR-CEV-001` selects reduced gesture set, `VAR-PSUV-001` full set, and `VAR-CVAN-001` disables `ECU-IF-GEST` entirely and removes its service offers *(assumption)* | `VAR-IF-003`; Domain §3.6 | ATP variant service-allowlist and BOM audit | `ECU-IF-GEST`, `ECU-IF-ICU` |
| `REQ-IF-GEST-V02` | Configuration / variant | Gesture vocabulary, confidence threshold and variant coding shall be written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; [R2][R12] | STP unauthorised-write rejection and power-cut-during-write test | `ECU-IF-GEST`, `ECU-SY-DEM` |
| `REQ-IF-GEST-V03` | Configuration / variant | A/B gesture-model updates shall be authenticated by UCM and roll back to the last verified model on interrupted flash or integrity failure | UN R156 para 7.2.2.1 [R12]; [R3] | STP signed/unsigned model and rollback test | `ECU-IF-GEST`, `ECU-SY-UCM` |
| `REQ-IF-GEST-I01` | Interface | Service-oriented gesture transport shall use SOME/IP + SOME/IP-SD over `ara::com` with big-endian network byte order and DDS for intra-partition depth metadata *(assumption profile)* | `IF-IF-001`; AUTOSAR AP R24-11 [R1][R4] | ITP SOME/IP-SD, byte-order and transport-fault test | `ECU-IF-GEST`, `ECU-IF-ICU`, `ECU-AD-DMS` |
| `REQ-IF-GEST-I02` | Interface | Publish `gesture_id`, `gesture_confidence`, `cabin_occ` and `gaze_plausible` status via authorised VSS/VISS paths; units and encodings follow the D5 signal dictionary *(assumption)* | `IF-IF-005`, `SEC-IF-006`; [R5] | ITP VISS path/claim and golden-vector test | `ECU-IF-GEST`, `ECU-AD-DMS`, `ECU-IF-ICU` |
| `REQ-IF-GEST-I03` | Interface | Camera-monitor mirror replacement views are excluded from `ECU-IF-GEST` and routed to the display path governed by ISO 16505 [R9] | ISO 16505:2019/Amd 1:2021 [R9] | ITP interface ownership and negative-routing test | `ECU-IF-GEST`, `ECU-IF-DISP` |
| `REQ-IF-GEST-E01` | Environmental / EMC / power | IR/ToF sensor front-end and vision harness shall meet UN R10 07-series immunity 20 MHz–6 GHz with no unintended gesture intent emitted during irradiation; paragraph 3.1.8 RF statement applies to fitted radio transmitters | [R10] *(public test scope)* | STP ALSE/BCI 20 MHz–6 GHz with active gesture monitoring | `ECU-IF-GEST`, `ECU-IF-DISP` |
| `REQ-IF-GEST-E02` | Environmental / EMC / power | Junction limit 105 degC *(illustrative)* and ambient -40 to +85 degC *(assumption)* shall trigger NPU throttle before eFuse shedding; cold-crank dip to 2.8 V / 15 ms *(public example)* shall not produce false gestures | `ENV-IF-003`; [R17] | STP thermal-chamber and cold-crank false-trigger test | `ECU-IF-GEST`, `ECU-EN-TSUP` |
| `REQ-IF-GEST-E03` | Environmental / EMC / power | Sleep quiescent share < 0.5 W for `HPC-COCKPIT` *(illustrative)*; shed order RSE → amplifier → Wi-Fi → centre-display dimming retains cluster, eCall and key wake while the gesture channel is inhibited first *(assumption)* | `ENV-IF-004` *(illustrative / assumption)* | STP quiescent-current and shed-sequence test | `ECU-IF-GEST`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Every artifact carries `**Status**: Approved` as the target design-baseline gate; `**Implements**:` directives bind implementation tasks to requirement IDs (plain-code tooling: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact | Paired test artifact | Implements | Status | Evidence / acceptance |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-GEST-001` domain gesture allocation | `ATP-IF-GEST-DOM-001` | `**Implements**: FR-IF-004, VAR-IF-003, PERF-IF-003` | `**Status**: Approved` | Domain §3 and §6 trace review |
| `SYS.1` | `SYS1-IF-GEST-002` vehicle cabin-intent and SOTIF boundary | `ATP-IF-GEST-SYS1-002` | `**Implements**: REQ-IF-GEST-F02, REQ-IF-GEST-S01, REQ-IF-GEST-S02` | `**Status**: Approved` | ISO 21448:2022 hazard and negative-actuation campaign [R15] |
| `HAZ` | `HAZ-IF-GEST-009` false-trigger / missed-inhibition SOTIF hazard *(illustrative)* | `STP-IF-GEST-HAZ-009` | `**Implements**: REQ-IF-GEST-S01, REQ-IF-GEST-S02, REQ-IF-GEST-S03` | `**Status**: Approved` | SOTIF scenario matrix and occlusion injection |
| `SYS.2` | `SYS2-IF-GEST-003` partition, occupancy-gate and VSS/VISS allocation | `STP-IF-GEST-SYS2-003` | `**Implements**: REQ-IF-GEST-I01, REQ-IF-GEST-I02, REQ-IF-GEST-SEC01` | `**Status**: Approved` | Interface contract and FFI review [R5][R14] |
| `HWE` | `HWE-IF-GEST-004` IR/ToF sensor, MIPI link, NPU budget, privacy shutter | `STP-IF-GEST-HWE-004` | `**Implements**: REQ-IF-GEST-E01, REQ-IF-GEST-E02, REQ-IF-GEST-E03` | `**Status**: Approved` | UN R10 07 immunity, thermal and shutter bench [R10][R17] |
| `SWE.1` | `SWE1-IF-GEST-005` software requirements per SWC | `ATP-IF-GEST-SWE1-005` | `**Implements**: REQ-IF-GEST-F01..F04, REQ-IF-GEST-D01..D03` | `**Status**: Approved` | Requirements review and bidirectional trace |
| `SWE.2` | `SWE2-IF-GEST-006` SWC architecture and dynamic behaviour | `ITP-IF-GEST-SWE2-006` | `**Implements**: REQ-IF-GEST-P01..P03, REQ-IF-GEST-SEC02..SEC03` | `**Status**: Approved` | vECU integration and falsified-input bench |
| `SWE.3` | `SWE3-IF-GEST-007` detailed design, runnables, confidence/debounce gate | `UTP-IF-GEST-SWE3-007` | `**Implements**: REQ-IF-GEST-S01, REQ-IF-GEST-S02, REQ-IF-GEST-V03` | `**Status**: Approved` | Unit test, MISRA/CERT review and model-output bounds |
| `SWE.4` | `SWE4-IF-GEST-008` unit verification and code metrics | `UTP-IF-GEST-SWE4-008` | `**Implements**: REQ-IF-GEST-I03, REQ-IF-GEST-D02` | `**Status**: Approved` | Unit coverage and static-analysis report |

```mermaid
flowchart LR
  DOM["DOM-IF-GEST-001 with ATP-IF-GEST-DOM-001"] --> SYS1["SYS.1 SYS1-IF-GEST-002 with ATP-IF-GEST-SYS1-002"]
  SYS1 --> SYS2["SYS.2 SYS2-IF-GEST-003 with STP-IF-GEST-SYS2-003"]
  SYS1 --> HAZ["HAZ HAZ-IF-GEST-009 with STP-IF-GEST-HAZ-009"]
  SYS2 --> HWE["HWE HWE-IF-GEST-004 with STP-IF-GEST-HWE-004"]
  SYS2 --> SWE1["SWE.1 SWE1-IF-GEST-005 with ATP-IF-GEST-SWE1-005"]
  HAZ --> SWE1
  SWE1 --> SWE2["SWE.2 SWE2-IF-GEST-006 with ITP-IF-GEST-SWE2-006"]
  SWE2 --> SWE3["SWE.3 SWE3-IF-GEST-007 with UTP-IF-GEST-SWE3-007"]
  SWE3 --> SWE4["SWE.4 SWE4-IF-GEST-008 with UTP-IF-GEST-SWE4-008"]
  HWE --> TRACE["Bidirectional traceability matrix and safety assessment"]
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  SENS["IR ToF cabin sensor and hardware shutter"] --> CAP["SWC-IF-GEST-CAP"]
  CAP --> CLS["SWC-IF-GEST-CLS NPU inference"]
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> GATE["SWC-IF-GEST-GATE"]
  CDC["ECU-IF-CDC veh_speed and power_mode"] --> GATE
  CLS --> GATE
  GATE --> VISS["SWC-IF-GEST-VISS"]
  VISS --> HUB["HPC-CENTRAL allowlisted broker"]
  HUB --> ICU["ECU-IF-ICU HMI shell"]
  HUB --> MFM["ECU-IF-MFM focus manager"]
  VISS --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-GEST-CAP` | Depth-frame acquisition, exposure/IR health, hardware shutter and privacy indication | QM(B) | 30 Hz *(illustrative)* | `R_DepthAcquire`, `R_ShutterGuard`, `R_SensorHealth` |
| `SWC-IF-GEST-CLS` | 3D landmark features, bounded gesture classifier, confidence calibration | QM(B) + SOTIF containment | 30 Hz event *(illustrative)* | `R_FeatureExtract`, `R_GestureInfer`, `R_ConfidenceCal` |
| `SWC-IF-GEST-GATE` | Occupancy, gaze, motion, ISO 15005 dialogue gating, debounce and fail-safe inhibition | QM(B) / ASIL-B(B) inhibition boundary *(illustrative)* | 20 ms / event | `R_OccupancyCheck`, `R_DialogGate`, `R_InhibitSafe` |
| `SWC-IF-GEST-VISS` | Authorised VSS/VISS intent publication, UDS/DoIP/SOVD, privacy/security events | QM with safety-event retention | 50 ms / event | `R_VissPublish`, `R_DiagDispatch`, `R_PrivacyEvent` |

```mermaid
stateDiagram-v2
  [*] --> GEST_OFF
  GEST_OFF --> GEST_INIT: KL30 wake and signed model manifest verified
  GEST_INIT --> GEST_READY: Sensor health shutter open and DMS occupancy valid
  GEST_READY --> GEST_ARMED: Driver gaze plausible and ISO 15005 dialogue allowed
  GEST_ARMED --> GEST_EMIT: Confident debounced gesture intent published
  GEST_EMIT --> GEST_ARMED: Intent acknowledged and cooldown elapsed
  GEST_ARMED --> GEST_INHIBITED: Gaze away passenger-only or motion lockout
  GEST_EMIT --> GEST_INHIBITED: Confidence below floor or occlusion detected
  GEST_INHIBITED --> GEST_READY: Prerequisites restored after debounce
  GEST_READY --> GEST_PRIVACY_OFF: Privacy switch or hardware shutter engaged
  GEST_PRIVACY_OFF --> GEST_INIT: Privacy switch released and signed boot ok
```

---

## 5. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 5.1 `SWC-IF-GEST-CAP` — IR/ToF Capture, Shutter and Sensor Health

**Block architecture (Diagram D1).** Traces `REQ-IF-GEST-F01`, `REQ-IF-GEST-SEC03`, `REQ-IF-GEST-E01`. The sensor front-end produces depth frames only when the hardware shutter is open and the privacy switch is released; `R_SensorHealth` monitors exposure, IR emitter current, temperature and frame cadence before forwarding frames to classification.

```mermaid
flowchart LR
  IR["IR ToF depth sensor"] --> EX["R_DepthAcquire exposure and frame cadence"]
  SW["Hardware privacy shutter switch"] --> SG["R_ShutterGuard hardware interlock"]
  SG --> EX
  EX --> SH["R_SensorHealth IR current and temperature"]
  SH --> CLS["SWC-IF-GEST-CLS"]
  SH --> DEM["ECU-SY-DEM B22A1"]
  SG --> PRIV["SWC-IF-GEST-VISS privacy indication"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-GEST-05`, `REQ-IF-GEST-SEC03`, `REQ-IF-GEST-S03`.

```mermaid
flowchart TD
  FR["Depth-frame tick"] --> SW{"Privacy switch released and shutter open"}
  SW -- "No" --> OFF["Fail-safe stop capture and assert recording-off indication"]
  SW -- "Yes" --> HLTH{"IR current exposure and cadence in range"}
  HLTH -- "No" --> FAULT["Drop frames latch B22A1 and inhibit gesture channel"]
  HLTH -- "Yes" --> FWD["Forward depth frame with quality metadata"]
  OFF --> PRIV["Publish privacy state and security event"]
  FAULT --> GATE["Request GEST_INHIBITED"]
```

**Sequence diagram (Diagram D3).** Privacy-switch engagement and sensor-health inhibition (traces `UC-IF-GEST-04`, `UC-IF-GEST-05`).

```mermaid
sequenceDiagram
  participant DRV as "Driver privacy switch"
  participant CAP as "SWC-IF-GEST-CAP"
  participant CLS as "SWC-IF-GEST-CLS"
  participant GATE as "SWC-IF-GEST-GATE"
  participant SOC as "ECU-SY-SOC"
  CAP->>CLS: Depth frame with quality metadata
  CAP->>CAP: R_SensorHealth detects IR interference and cadence loss
  CAP->>GATE: Inhibit gesture channel
  DRV->>CAP: Privacy switch engaged
  CAP->>CAP: R_ShutterGuard closes hardware shutter
  CAP->>SOC: gPTP-stamped privacy and sensor-fault event
  Note over CAP,SOC: "Raw depth frames never leave the vision partition"
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_ShutterGuard`).** Explicit fail-safe branch, bounded confidence and frame quality:

```c
#include <stdint.h>
#include <stdbool.h>

#define GEST_CONF_MIN_PCT 85U   /* illustrative SOTIF confidence floor */

uint8_t Gest_CaptureGate(bool privacy_switch_released, bool shutter_open,
                         uint8_t sensor_health_ok, uint8_t quality_pct,
                         bool *allow_capture)
{
    uint8_t rc = 1U;                 /* fail-safe: no capture */
    if (allow_capture == NULL) {
        return 1U;
    }
    *allow_capture = false;
    if ((privacy_switch_released == true) && (shutter_open == true) &&
        (sensor_health_ok == 1U) && (quality_pct >= GEST_CONF_MIN_PCT)) {
        *allow_capture = true;
        rc = 0U;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_DepthRaw` | In | IR/ToF depth frames | Frame buffer | 30 Hz *(illustrative)* | MIPI CRC + partition isolation |
| `CH_PrivacySw` | In | Hardware shutter and privacy-switch state | Bool | Event | Dual-inverted hardware interlock |
| `CH_FrameMeta` | Out | Depth frame + quality + timestamp | Struct | 30 Hz | Internal CRC + deadline |
| `CH_CapFault` | Out | `sensor_health_fault` to `GATE` and `DEM` | Enum | Event | Protected internal wire |

**Scheduling and calibration.** 30 Hz *(illustrative)*, ≤ 8 ms WCET *(illustrative)* on vision partition NPU/ISP budget. Calibration: exposure bounds, IR emitter current ceiling and 85 % frame-quality floor *(illustrative SOTIF calibration)*; cold-crank 2.8 V / 15 ms *(public example [R17])* shall not emit false frames.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Camera occlusion or IR interference | `R_SensorHealth` quality/cadence | Inhibit gesture channel; keep touch/voice HMI | `B22A1` | `0x19` snapshot; `0x31` depth-calibration routine |
| Privacy-shutter bypass | `R_ShutterGuard` dual-inverted check | Stop capture; report security event | `B22A1` + security event | `0x22` DID `F195`; IdsM log |
| Sensor thermal or supply fault | Current and die-temperature monitor | Disable IR emitter; report Dem event | `B1342`, `U2103` | `0x19` occurrence counter |

### 5.2 `SWC-IF-GEST-CLS` — Bounded 3D Gesture Classification

**Block architecture (Diagram D4).** Traces `REQ-IF-GEST-F02`, `REQ-IF-GEST-S01`, `REQ-IF-GEST-V03`. `R_FeatureExtract` derives 3D hand landmarks from depth frames; `R_GestureInfer` runs a signed, variant-approved model with closed-set vocabulary; `R_ConfidenceCal` outputs calibrated confidence and an explicit `unknown` class so out-of-distribution inputs never produce an intent.

```mermaid
flowchart LR
  FRM["SWC-IF-GEST-CAP frame metadata"] --> FE["R_FeatureExtract 3D landmarks"]
  MOD["Signed variant model via UCM"] --> INF["R_GestureInfer NPU closed set"]
  FE --> INF
  INF --> CC["R_ConfidenceCal threshold and unknown class"]
  CC --> GATE["SWC-IF-GEST-GATE"]
  CC --> DEM["ECU-SY-DEM B22A1"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-GEST-02`, `REQ-IF-GEST-S01`, ISO 21448:2022 [R15].

```mermaid
flowchart TD
  INFER["Inference result and confidence"] --> TH{"Confidence above 85 percent assumption"}
  TH -- "No" --> UNK["Fail-safe unknown class and inhibit intent"]
  TH -- "Yes" --> VOC{"Gesture in variant-approved vocabulary"}
  VOC -- "No" --> UNK
  VOC -- "Yes" --> STA["Temporal stability across 3 frames assumption"]
  STA -- "No" --> UNK
  STA -- "Yes" --> PUB["Publish gesture_id with confidence"]
  UNK --> GATE["Request GEST_INHIBITED and log SOTIF counter"]
```

**Sequence diagram (Diagram D6).** Confident gesture versus out-of-distribution inhibition (traces `REQ-IF-GEST-F02`, `REQ-IF-GEST-S01`).

```mermaid
sequenceDiagram
  participant CAP as "SWC-IF-GEST-CAP"
  participant CLS as "SWC-IF-GEST-CLS"
  participant GATE as "SWC-IF-GEST-GATE"
  participant ICU as "ECU-IF-ICU"
  CAP->>CLS: Depth frame and quality metadata
  CLS->>CLS: R_FeatureExtract and R_GestureInfer
  CLS-->>GATE: gesture_id volume_up confidence 92 percent illustrative
  GATE->>ICU: Authorised intent after occupancy and dialogue gate
  CAP->>CLS: Occluded depth frame with low quality
  CLS->>CLS: R_ConfidenceCal assigns unknown class
  CLS->>GATE: Fail-safe inhibition and SOTIF counter
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_FrameMeta` | In | Depth frame + quality | Struct | 30 Hz | Internal CRC |
| `CH_ModelBundle` | In | Signed variant gesture model | Blob + hash | Event | UCM authenticity + signature [R3] |
| `CH_GestureRaw` | Out | `gesture_id`, `confidence`, `unknown_flag` | Enum, percent, bool | Event | CRC + counter |

**Scheduling and calibration.** 30 Hz event *(illustrative)*, ≤ 12 ms WCET *(illustrative)* on NPU budget; inference deadline 150 ms end-to-end *(illustrative)*. Calibration: confidence floor 85 % *(illustrative SOTIF assumption)*, temporal stability 3 frames *(assumption)*, cooldown 500 ms *(assumption)*, closed-set vocabulary per variant [R11].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Model confidence collapse / distribution shift | `R_ConfidenceCal` unknown class | Fail-safe inhibition; SOTIF scenario log | `B22A1`, `U2101` | `0x19` snapshot; `0x31` model-integrity routine |
| NPU overload or deadline miss | Supervisor watchdog | Drop inference frame; retain capture health | `U3000`, `B1342` | `0x22` DID `F195`; no `0x85` suppression of inhibition faults |
| Unsigned or incompatible model | UCM signature/hash check | Reject bundle; roll back to verified model | `U2101` + security event | `0x29` auth required for activation |

### 5.3 `SWC-IF-GEST-GATE` — Occupancy, Gaze and ISO 15005 Dialogue Gate

**Block architecture (Diagram D7).** Traces `REQ-IF-GEST-F03`, `REQ-IF-GEST-S02`, `REQ-IF-GEST-S03`. The gate combines `cabin_occ`, `gaze_plausible`, `veh_speed`, `power_mode` and ISO 15005 dialogue suitability before any gesture intent is released; failure drives `R_InhibitSafe` and leaves touch/voice controls reachable.

```mermaid
flowchart LR
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> OG["R_OccupancyCheck E2E verify"]
  CDC["ECU-IF-CDC veh_speed and power_mode"] --> DG["R_DialogGate ISO 15005"]
  CLS["SWC-IF-GEST-CLS gesture_id"] --> DG
  OG --> DG
  DG --> INH["R_InhibitSafe deny or permit"]
  INH --> VISS["SWC-IF-GEST-VISS"]
  INH --> DEM["ECU-SY-DEM B22A1 and U0100"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-GEST-03`, `REQ-IF-GEST-S02`.

```mermaid
flowchart TD
  GEST["Candidate gesture intent"] --> OCC{"Driver occupancy and gaze E2E valid"}
  OCC -- "No" --> SAFE["R_InhibitSafe deny intent and latch U0100"]
  OCC -- "Yes" --> GAZE{"Driver gaze plausible and gesture zone driver"}
  GAZE -- "No" --> SAFE
  GAZE -- "Yes" --> MOT{"ISO 15005 motion suitability and glance budget OK"}
  MOT -- "No" --> SIMPLE["Restrict to simple non-safety dialogue or deny"]
  MOT -- "Yes" --> DEB{"Debounce and cooldown elapsed"}
  DEB -- "No" --> SAFE
  DEB -- "Yes" --> OK["Permit intent publication"]
  SIMPLE --> VISS["Forward to VISS with restriction metadata"]
  SAFE --> VISS
```

**Sequence diagram (Diagram D9).** Passenger gesture and gaze-away inhibition (traces `UC-IF-GEST-03`, `REQ-IF-GEST-S02`).

```mermaid
sequenceDiagram
  participant DMS as "ECU-AD-DMS"
  participant CLS as "SWC-IF-GEST-CLS"
  participant GATE as "SWC-IF-GEST-GATE"
  participant HUB as "HPC-CENTRAL"
  participant DEM as "ECU-SY-DEM"
  DMS->>GATE: cabin_occ driver plus gaze_plausible false
  CLS->>GATE: gesture_id volume_down confidence 90 percent illustrative
  GATE->>GATE: R_OccupancyCheck and R_InhibitSafe deny
  GATE->>HUB: No intent emitted
  GATE->>DEM: Log inhibition event with gPTP snapshot
  DMS--xGATE: E2E counter break on occupancy feed
  GATE->>GATE: Fail-safe inhibit all gesture intents
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_DmsState` | In | `cabin_occ`, `gaze_plausible` | Enum, bool | 20 ms *(illustrative)* | E2E CRC + counter + deadline |
| `CH_VehState` | In | `veh_speed`, `power_mode` via `ECU-IF-CDC` | km/h, enum | 20 ms | E2E from vehicle-state proxy |
| `CH_GestureRaw` | In | `gesture_id`, `confidence` | Enum, percent | Event | Internal CRC |
| `CH_GesturePermit` | Out | `gesture_id`, `restriction`, `permit` | Struct | Event | Signed gateway request |

**Scheduling and calibration.** 20 ms cyclic / event *(illustrative)*, ≤ 2 ms WCET *(illustrative)*. Calibration: motion lockout threshold 5 km/h *(assumption)*, glance budget <= 2 s / <= 12 s *(NHTSA [R16])*, debounce 120 ms and cooldown 500 ms *(assumption)*, ISO 15005 dialogue priority [R7].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| DMS occupancy E2E loss | CRC/counter/deadline | Inhibit all gesture intents; hold touch/voice | `U0100`, `B22A1` | `0x19` snapshot; `0x85` denied for inhibition events |
| Passenger-only or gaze-away gesture | Occupancy/gaze plausibility | Deny intent without HMI action | `B22A1` | `0x22` DID `F195`; SOTIF counter read |
| Dialogue conflict with ASIL-B warning | ISO 15005 priority arbitration | Suppress gesture feedback and confirmation | `U2101` | `0x31` dialogue-gate routine under `0x29` auth |

### 5.4 `SWC-IF-GEST-VISS` — VSS/VISS Intent Broker, Diagnostics and Privacy Events

**Block architecture (Diagram D10).** Traces `REQ-IF-GEST-SEC01`, `REQ-IF-GEST-D01`–`D03`, `REQ-IF-GEST-V01`. Authorised gesture intents are published through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) [R5][R6]; `ara::diag` hosts UDS ISO 14229-1 over DoIP ISO 13400-2 and SOVD [R2], and privacy/security events are gPTP-stamped to `ECU-SY-SOC`.

```mermaid
flowchart LR
  GATE["SWC-IF-GEST-GATE permit"] --> AUTH["R_VissAuth deny-by-default claims"]
  AUTH --> PUB["R_VissPublish gesture_id and confidence"]
  PUB --> HUB["HPC-CENTRAL firewall and IdsM"]
  TST["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS SOVD"]
  DD --> SG["R_SweepGuard drive and privacy interlock"]
  SG --> DEM["ECU-SY-DEM B22A1 and RXSWIN"]
  CAP["SWC-IF-GEST-CAP privacy state"] --> PE["R_PrivacyEvent gPTP stamp"]
  PE --> SOC["ECU-SY-SOC"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-GEST-D02`, `REQ-IF-GEST-SEC01`.

```mermaid
flowchart TD
  REQ["VISS or diagnostic request"] --> AUTH{"Authorisation claim and role valid"}
  AUTH -- "No" --> DENY["Deny by default and report IdsM event"]
  AUTH -- "Yes" --> PATH{"Path in variant allowlist"}
  PATH -- "No" --> DENY
  PATH -- "Yes" --> SVC{"0x2E or 0x31 requested"}
  SVC -- "No read only" --> READ["Serve 0x22 DID and 0x19 DTC snapshot"]
  SVC -- "Yes" --> LOCK{"PARK shutter open and no ASIL-B tell-tale"}
  LOCK -- "No" --> ABORT["Abort routine and retain safety events"]
  LOCK -- "Yes" --> EXEC["Authenticated write or calibration with dual-bank commit"]
  DENY --> SOC["gPTP security event"]
  ABORT --> SOC
```

**Sequence diagram (Diagram D12).** Unauthorised VISS access, privacy-shutter interlock and RXSWIN read (traces `UC-IF-GEST-05`, `REQ-IF-GEST-D02`).

```mermaid
sequenceDiagram
  participant APP as "QM cabin app"
  participant VISS as "SWC-IF-GEST-VISS"
  participant CAP as "SWC-IF-GEST-CAP"
  participant TST as "Workshop tester"
  participant DEM as "ECU-SY-DEM"
  APP->>VISS: VISS subscribe gesture_id without claim
  VISS->>VISS: R_VissAuth deny by default
  TST->>VISS: 0x29 Authentication then 0x31 depth calibration
  VISS->>CAP: Check PARK and shutter state
  CAP-->>VISS: Privacy shutter closed
  VISS-->>TST: Routine aborted with conditionsNotCorrect
  TST->>VISS: 0x22 read F190 F195 model version and RXSWIN DID
  VISS->>DEM: Read signed version and integrity validation data
  VISS-->>TST: Return RXSWIN record
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_GesturePermit` | In | Permitted `gesture_id` and restriction | Struct | Event | Signed internal permit |
| `CH_VissReq` | In | VSS/VISS get/subscribe with token | JSON over TLS | Event | mTLS + role claim [R5] |
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication (`0x27` legacy separate) |
| `CH_PrivacyEvt` | Out | gPTP-stamped shutter/privacy/security event | Struct | Event | MACsec + IdsM |

**Scheduling and calibration.** 50 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: variant allowlist per `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`, `0x85` never suppresses inhibition or privacy events *(assumption policy)*, RXSWIN DID readable over OBD [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unauthorised VISS subscription or spoofed intent | Gateway authorisation and firewall | Deny by default; security event | `U2101` + security event | `0x19` security-event read |
| Calibration requested while driving or shutter closed | `R_SweepGuard` interlock | Abort routine | `U3000` | `0x31` negative response `conditionsNotCorrect` |
| Interrupted model/variant flash | UCM power/resource check | Roll back to verified model and disable gesture channel | `U3000`, `U2101` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant SENS as "IR ToF sensor and shutter"
  participant GEST as "ECU-IF-GEST partitions"
  participant DMS as "ECU-AD-DMS"
  participant HUB as "HPC-CENTRAL"
  participant ICU as "ECU-IF-ICU and ECU-IF-IC"
  SENS->>GEST: Depth frame at 30 Hz illustrative with quality metadata
  DMS->>GEST: cabin_occ and gaze_plausible E2E
  GEST->>GEST: Classify confidence floor and ISO 15005 gate within 150 ms illustrative
  GEST->>HUB: Authorised VSS VISS gesture_id intent
  HUB->>ICU: Forward to HMI shell with glance-bounded confirmation
  Note over GEST,ICU: "On occlusion low confidence gaze away or E2E loss gesture channel fails silent"
  Note over GEST,ICU: "ASIL-B tell-tales on ECU-IF-IC always pre-empt gesture confirmation"
```

End-to-end intent budget *(illustrative pending OEM SOTIF sign-off)*: frame acquisition ≤ 30 ms → NPU inference ≤ 60 ms → confidence/debounce ≤ 30 ms → occupancy/ISO 15005 gate ≤ 10 ms → VSS/VISS + confirmation ≤ 20 ms, total ≤ 150 ms; service-discovery failover 100–500 ms *(illustrative)*. No value in this chain is a normative HMI FTTI; all remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-GEST` | Open gap / action |
|---|---|---|---|
| No public production specification exists for 3D hand-gesture classification; occupancy gating is an assumption | D5 web evidence §1.7 and §5 `CAL-D5-12` | Four SWCs, 85 % confidence floor, 30 Hz frame rate and `ECU-AD-DMS` occupancy gating are explicitly *(illustrative / assumption)* | Validate gesture vocabulary and confidence calibration with OEM human-factors and SOTIF testing |
| False gesture activation is an intended-function hazard without an electronic fault | ISO 21448:2022 [R15] | `SWC-IF-GEST-CLS` closed-set `unknown` class and `SWC-IF-GEST-GATE` inhibit branch implement SOTIF containment; no actuation authority | Complete SOTIF scenario catalogue covering occlusion, sunlight/IR interference and passenger gestures |
| Driver dialogue suitability and glance budgets constrain gesture feedback | ISO 15005:2017 [R7], ISO 15008:2017 [R8], NHTSA glance guidance [R16], ISO 16505 scope note [R9] | ISO 15005 dialogue gate, ISO 15008 legible confirmation and <= 2 s / <= 12 s glance envelope included; ISO 16505 mirror views explicitly owned by display path | Run in-vehicle glance and legibility study; confirm ISO 16505 exclusion in integration review |
| UN R10 07-series extends immunity to 6 GHz and requires an RF statement for fitted transmitters | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | IR/ToF front-end and harness covered by 20 MHz–6 GHz immunity; unintended gesture emission monitored during irradiation | Complete ALSE/BCI immunity test and paragraph 3.1.8 RF statement where applicable |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR cabin apps | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | Gesture intents published behind deny-by-default authorisation with security-event reporting | Confirm concrete VISS path catalogue, role claims and guest-pivot firewall rules |
| Privacy shutter and raw depth-frame confinement are engineering assumptions | D5 web evidence §1.7; ISO/SAE 21434 [R13]; UN R155 [R11] | Hardware shutter, visible recording indication and partition-local depth processing specified; `0x29` gates calibration | Verify hardware interlock cannot be bypassed by QM software and record TARA privacy assets |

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
16. `[R16]` NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
17. `[R17]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

