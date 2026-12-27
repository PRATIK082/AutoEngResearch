# ECU-IF-ICU Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-icu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md).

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
