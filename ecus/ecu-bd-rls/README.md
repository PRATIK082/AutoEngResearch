# ECU-BD-RLS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

# ECU-BD-RLS — Rain / Light Sensor ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-RLS` · **Canonical name:** Rain / Light Sensor ECU · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`)  
**Level chain:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Input provenance:** `DERIVED` (existing `ecus/rain-light-sensor` lineage) · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Conformance intent.** This dossier derives one canonical logical ECU function from the 153-ID catalogue into use cases, all 8 mandatory requirement types, an ASPICE/ISO 26262 V-Model chain with paired test plans, four AUTOSAR Classic software components and their module/coding contracts, DTC/UDS behaviour, and a standards-based reality cross-check. All ASIL, FTTI, cycle times, currents, lux ranges, thresholds, DTC hex values and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-RLS` is the **windscreen-mounted optical rain and ambient-light sensing function**: it modulates an IR emitter, synchronously demodulates reflected IR from the windscreen, measures wide/narrow-angle ambient illuminance, and publishes filtered `RainIntensity`, `AmbientLux`, validity and contamination status to the `ZCU-FL` lighting and wiper decision path *[Ref 3, Ref 13]*. Production RLS is a LIN sensor to the body/wiper controller, which owns the actual lamp and wiper actuation; therefore **the sensor reports measurements and validity only and never decides lamp or wiper actuation**. Catalogue `ASIL-B` is provisional: web-evidence G-07 records QM or ASIL-A sensor integrity with the safety decision allocated to the `ZCU-FL` wiper/lighting path pending OEM HARA.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-RLS`, Rain / Light Sensor ECU, `DERIVED (existing ecus/rain-light-sensor)`, `ZCU-FL`, `S32K3`, `LIN`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` logical sensor function with windscreen smart LIN optical sensor node; catalogue `S32K3`-class zonal MCU *[Ref 3, Ref 13]* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11 on the zone side: LinIf/LinTp, Com/PduR/CanIf, E2E protection on republished CAN FD frames, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN `0x3C`/`0x3D` *[Ref 5, Ref 6, Ref 7]* | Standard-based |
| Safety target | Catalogue `ASIL-B` *(illustrative pending OEM HARA)*; web-evidence G-07 allocates QM/ASIL-A to the sensor and ASIL-B decision to `ZCU-FL` wiper/lighting path; safe state = `validity = INVALID`, lux sentinel `0xFFFF` and sensor-fault status so the zone falls back to manual or fail-to-ON dipped beam and fixed-interval intermittent wiping | [Ref 1, Ref 3, Ref 13], web-evidence G-07 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 8]*; optical sensor RUN <50 mA *(operating-class reference)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with low-Iq LDO <3 µA *[Ref 9]* | [Ref 8, Ref 9, Ref 13], rest *(illustrative)* |
| Thermal envelope | Windscreen optical node ambient -40 to 85 degC; IR emitter duty thermally compensated over temperature *(illustrative)* | *(illustrative)* |
| Timing envelope | **Calibration conflict (unresolved):** BCM baseline 100 ms reporting and 1 s frame-age timeout vs spec 002 20 ms reporting and 60 ms LIN timeout; both profiles are configurable calibration options pending OEM timing specification. **UN R48 Annex 13 normative**: dipped beam ON <=2 s below 1,000 lx, OFF >5 s and <=300 s above 7,000 lx; ADB OFF above 7,000 lx *[Ref 1, Ref 2]*. Optical self-test <=50 ms *(illustrative)*; wake qualification 10 ms and sleep delay 2–5 s *(assumption)* | [Ref 1, Ref 2], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-RLS` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not applicable.** Sensor has no direct actuator loop; fast optical safety reaction is a validity flag consumed by `ZCU-FL`. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Windscreen LIN channel, diagnostic gateway, lux/wiper decision hand-off and E2E republication reside in `ZCU-FL`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Indirect.** `HPC-ADAS` consumes `AmbientLux` via `ZCU-FL` for ADB cut-off above 7,000 lx; `HPC-CENTRAL` manages OTA campaigns. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** `ZCU-FL` lighting/wiper decision can use manual switch state and predicted twilight fallback on RLS INVALID; peer `ZCU-FR` shares ambient status *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The optical sensor node is an intelligent LIN responder with documented HSI and INVALID safe state. |

**Gate path:** `G2` primary + `G4` decision fallback; matches canonical `G2` in [D4 domain](../domains/04-body-comfort-lighting.md) §6 with G-07 safety-decision split.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-RLS` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Ambient lux plus rain intensity for automatic wiper and auto headlamp | Wide-angle ambient channel only; no narrow tunnel channel; optional rain channel |
| `VAR-PSUV-001` | Full rain/light sensor with wide + narrow ambient channels, tunnel bridge and ADB 7,000 lx cut-off input | Both ambient channels; contamination detection; 20 ms or 100 ms LIN profile coding |
| `VAR-CVAN-001` | Ambient lux for auto headlamp; rain input optional | Reinforced 24 V sensor supply protection; tunnel channel coded off |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC holds `validity = INVALID` and lux sentinel `0xFFFF`.

---

## 2. Use-Case Catalogue (`UC-RLS-*`)

ASIL, budgets, counts and currents are *(illustrative)* unless a reference is given. Trace anchors use canonical D4 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | Safety / ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-RLS-01` | Optical initialisation and self-test on wake | KL30 rise, LIN wake or reset | `ZCU-FL`, `ECU-BD-RLS`, optical front end | QM / ASIL-A interface *(G-07)* | Dark/reference ADC and IR emitter check <=50 ms; no VALID measurement until self-test passes; `0xFFFF` sentinel on fail | `REQ-BODY-SYS-007`, [Ref 13] |
| `UC-RLS-02` | Ambient illuminance reporting and ADB 7,000 lx cut-off input | Ambient change, tunnel entry, daylight | `ECU-BD-RLS`, `ZCU-FL`, `ECU-BD-HLD-L/R`, `HPC-ADAS` | ASIL B decision in ZCU path *(G-07)* | Filtered lux with validity and rolling counter; 1,000 lx / 7,000 lx hysteresis dwell timers executed in `ZCU-FL` per UN R48 Annex 13 *[Ref 1, Ref 2]* | `REQ-BODY-EXT-011`, `REQ-BD-RLS` |
| `UC-RLS-03` | Optical rain intensity classification and wiper-pass blanking | Rain droplets on windscreen; wiper stroke status from `ZCU-FL` | `ECU-BD-RLS`, `ECU-BD-WIPER`, `ZCU-FL` | QM / ASIL-A interface | Synchronous IR demodulation with dry-reference drift tracking, wet/dry debounce and wiper-pass blanking; `RainIntensity` 0–100 % *(illustrative)* | `REQ-BODY-WIP-002`, [Ref 13] |
| `UC-RLS-04` | Contamination, stuck-value and INVALID limp-home | Water film, ice, condensation, ADC saturation, LIN timeout | `ECU-BD-RLS`, `ZCU-FL`, `ECU-BD-LCM`, `ECU-BD-WIPER` | ASIL B fallback in ZCU path | Contamination bit or `validity = INVALID` with `0xFFFF` sentinel; `ZCU-FL` deactivates auto-light to manual/fail-to-ON dipped beam and fixed-interval intermittent wiping | `REQ-BODY-EXT-037`, `REQ-BODY-WIP-006` |
| `UC-RLS-05` | Diagnostics, LIN profile calibration and signed rollback | Authorised tester via DoIP/UDS; signed OTA campaign | `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-FL` | QM / security-critical | `0x27`/`0x29` gated `0x2E` lux/rain calibration and `0x31` optical learn; UDSonLIN `0x3C`/`0x3D`; RXSWIN verified on rollback | `REQ-BD-DI-004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; regulatory values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-FN-001` | SYS.2 | The ECU shall perform optical self-test after wake and shall not mark `AmbientLux` or `RainIntensity` VALID until dark/reference, ADC rail and IR emitter checks pass. | Prevent stale or uncalibrated sensor values triggering lamp or wiper action | QM / ASIL-A interface *(G-07)* / P0 | `REQ-BODY-SYS-007`, `REQ-BODY-EXT-025` | Optical bench plus wake-in-darkness HIL | `UC-RLS-01` |
| `REQ-RLS-FN-002` | SWE.1 | The ECU shall publish filtered ambient illuminance in the calibrated range 0–200,000 lux with 1 lux resolution *(illustrative)*, validity, confidence and rolling counter, and shall execute no lamp or wiper actuation. | Normative sensor-only boundary; UN R48 Annex 13 dwell timers stay in `ZCU-FL` | QM / ASIL-A interface *(G-07)* / P0 | `REQ-BODY-EXT-038`, [Ref 1 Annex 13, Ref 2] | Lux-chamber stepped test plus interface boundary audit | `UC-RLS-02` |
| `REQ-RLS-FN-003` | SWE.1 | The ECU shall compute optical rain intensity by synchronous IR demodulation with slow dry-reference tracking, wiper-pass blanking and wet/dry debounce, and shall report contamination and stuck-sensor flags. | Reject sunlight, interior light, single droplets and fouling | QM / P1 | `REQ-BODY-WIP-002`, [Ref 13] | Windscreen spray bench and contamination soak | `UC-RLS-03`, `UC-RLS-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-PT-001` | SYS.2 | **Open calibration conflict (unresolved):** RLS LIN reporting and frame-age supervision shall be configurable between BCM baseline profile (100 ms report, 1 s frame-age timeout, 300 ms / 3-sample darkness qualification) and spec 002 profile (20 ms report, 60 ms LIN timeout, 100 ms ON debounce); the OEM timing specification shall select one profile before series release. | Reconcile two documented illustrative timing profiles | QM / ASIL-A interface *(G-07)* / P0 | `REQ-BD-IF-003`, `REQ-BD-PT-002`, `REQ-BODY-EXT-036` | HIL profile sweep on both timing sets; no declaration of regulatory status | `UC-RLS-02`, `UC-RLS-03` |
| `REQ-RLS-PT-002` | SYS.2 | The zone lighting decision consuming `AmbientLux` shall switch dipped beam ON within 2 s below 1,000 lx and OFF after more than 5 s and no more than 300 s above 7,000 lx, and switch OFF adaptive main beam above 7,000 lx; 1,000–7,000 lx is at manufacturer discretion. | Normative UN R48 Annex 13 and ADB ambient cut-off | ASIL B decision in `ZCU-FL` / P0 | `REQ-BODY-EXT-011`, [Ref 1 Annex 13, para. 6.22.9.4.1.3, Ref 2] | Stepped lux-chamber validation of the zone decision, not the sensor alone | `UC-RLS-02` |
| `REQ-RLS-PT-003` | SWE.3 | Parked quiescent current of the `ECU-BD-RLS` path shall target <100 µA per 12 V ECU *(sourced target)* with low-Iq LDO <3 µA, verified by LV 124 E-19 after 2 h soak; wake on LIN 250 µs–5 ms pulse or KL15. | Prevent battery drain and respect normative LIN wake | QM / P0 | `REQ-BD-PT-004`, [Ref 2, Ref 9] | Sleep-current bench and LIN wake-pulse test | `UC-RLS-01`, `UC-RLS-04` |

### 3.3 Safety requirements (ISO 26262 — sensor integrity with G-07 split)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-SF-001` | SYS.1 | Safety Goal (allocated to `ZCU-FL` lighting/wiper decision, not the sensor): prevent loss of legally required dipped beam or unintended wiper/lamp reaction from a corrupted optical measurement, reaching manual/fail-to-ON dipped beam and bounded wiper fallback within the OEM FTTI *(illustrative)*. | HARA-derived visibility goal with G-07 safety-decision allocation | ASIL B decision / QM–ASIL-A sensor *(G-07)* / P0 | `REQ-BD-SF-001`, `REQ-BODY-EXT-037`, [Ref 1, Ref 13] | HARA, FTA, FMEDA plus sensor-fault injection into the zone decision | `UC-RLS-02`, `UC-RLS-04` |
| `REQ-RLS-SF-002` | SYS.2 | TSR: on ADC saturation, IR emitter open/short, out-of-range lux, stuck value, implausible step, wide/narrow disagreement or contamination confidence loss, the sensor shall set `validity = INVALID` and lux sentinel `0xFFFF`, and report a Dem event; `ZCU-FL` shall then fall back to manual or fail-to-ON dipped beam and fixed-interval wiping. | Deterministic INVALID hand-off | ASIL B decision / QM–ASIL-A sensor *(G-07)* / P0 | `REQ-BD-SF-002`, `REQ-BODY-SYS-007` | Optical, ADC and LIN fault injection | `UC-RLS-04` |
| `REQ-RLS-SF-003` | SWE.1 | SSR: no measurement shall be marked VALID before self-test and at least one calibrated plausibility window is clear; sensor runnables shall be temporally and spatially partitioned from ASIL B zone decision runnables with E2E-protected republication for FFI. | Independence and FFI per ISO 26262 Part 6 | QM / ASIL-A interface with ASIL B zone monitor *(G-07)* / P0 | `REQ-BD-SF-003`, [Ref 4, Ref 5] | Unit fault injection plus zone timing-partition test | `UC-RLS-01`, `UC-RLS-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-SE-001` | SYS.2 | `RLS_LightRainSts` LIN frame and republished CAN FD `AmbientLux` / `RainIntensity` shall carry checksum plus rolling counter and E2E Profile 2 respectively; corrupted or replayed frames shall be rejected by `ZCU-FL` without changing lamp or wiper state and logged. | Prevent forged darkness/rain signals causing glare or wiper misuse | Security-critical / P1 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | Checksum, counter-skip and replay injection on LIN and CAN FD | `UC-RLS-02`, `UC-RLS-03` |
| `REQ-RLS-SE-002` | SWE.1 | `0x2E` writes to lux/rain calibration, contamination thresholds and LIN NAD coding, plus `0x31` EOL optical routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys and anti-rollback counters reside in HSM-backed storage. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 7, Ref 14] | Negative-response and rollback test | `UC-RLS-05` |
| `REQ-RLS-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation and LIN NAD spoofing, and forward security events to `ECU-SY-SEC`; debug SWD/UART port shall be locked in series life. | Bound diagnostic and physical attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 14] | Fuzz test on DoIP, LIN NAD and debug-port lock check | `UC-RLS-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` with N_As 1000 ms *(standard)* routed by the `ZCU-FL` LIN commander. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 7, Ref 15] | UDS conformance and UDSonLIN multi-frame test | `UC-RLS-05` |
| `REQ-RLS-DI-002` | SWE.1 | On optical self-test fail, ADC saturation, emitter fault, stuck value or contamination confidence loss the ECU shall report a Dem event with snapshot of supply voltage, board temperature, raw IR and ambient ADC values, contamination ratio and active LIN profile *(illustrative)*. | Field root cause and debounce evidence | QM / ASIL-A interface / P1 | `REQ-RLS-DIAG-008`, `REQ-BD-DI-003`, [Ref 7] | Fault injection plus DTC snapshot check | `UC-RLS-04` |
| `REQ-RLS-DI-003` | SWE.3 | `0x31` RoutineControl shall cover IR emitter reference calibration, wide/narrow ambient channel offset learn and contamination threshold learn, storing pass/fail plus CRC in NVM; routines are inhibited outside supply 9–16 V and temperature -40 to 85 degC *(illustrative)*. | Traceable EOL calibration with valid-window interlock | QM / P1 | `REQ-BD-DI-004`, [Ref 7] | EOL HIL plus supply/temperature inhibit test | `UC-RLS-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set wide/narrow channel availability, LIN NAD and reporting profile; invalid CRC holds `validity = INVALID` and `0xFFFF` sentinel. | One binary family across variants | QM / ASIL-A interface / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-RLS-05` |
| `REQ-RLS-CF-002` | SWE.2 | Market coding shall select BCM baseline (100 ms / 1 s) or spec 002 (20 ms / 60 ms) illustrative timing profile and UN R48 Annex 13 lux hysteresis ownership at `ZCU-FL` without source forks; LIN NADs and LDF schedules shall be variant-generated. | Resolve timing discrepancy by data, not forks | QM / ASIL-A interface / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 1, Ref 2] | Both-profile HIL plus LDF check | `UC-RLS-02` |
| `REQ-RLS-CF-003` | SWE.3 | Dark-offset, temperature/glass attenuation, rain sensitivity, contamination and stuck-window parameters shall be CRC-protected calibration sets with independent default-to-INVALID values on invalid NVM. | Deterministic behaviour under corrupt calibration | QM / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-RLS-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-IF-001` | SYS.2 | `RLS_LightRainSts` shall be published on LIN 2.2A / ISO 17987 to `ZCU-FL` with ambient lux, rain intensity, validity, contamination, rolling counter and checksum; `ZCU-FL` shall republish E2E Profile 2 protected `AmbientLux` and `RainIntensity` on CAN FD with little-endian byte order *(illustrative)*. | Protected deterministic sensor-to-decision transport | QM / ASIL-A interface / P0 | `REQ-BD-IF-001`, `REQ-BODY-SYS-020`, [Ref 2, Ref 3, Ref 6] | Bus trace plus checksum/counter and E2E fault injection | `UC-RLS-02`, `UC-RLS-03` |
| `REQ-RLS-IF-002` | SWE.2 | LIN channel shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum on application frames and classic checksum on UDSonLIN `0x3C`/`0x3D`, unique NAD, 250 µs–5 ms wake pulse and go-to-sleep command *[Ref 2, Ref 15]*. | Normative LIN framing and diagnostics | QM / P2 | `REQ-BD-IF-003`, [Ref 15] | LIN schedule and checksum-model verification | `UC-RLS-01`, `UC-RLS-05` |
| `REQ-RLS-IF-003` | SWE.1 | The ECU shall report `SensorStatus`, `ContaminationFlag`, `ActiveTimingProfile` and `CalibrationCrc` via `ZCU-FL` diagnostic gateway; it shall not publish lamp, wiper or tell-tale actuation signals. | Strict sensor/decision boundary | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL plus interface boundary audit | `UC-RLS-04`, `UC-RLS-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-RLS-EN-001` | HWE | Sensor and zone interface electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 (notably E-19 closed-circuit current) and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 8] | ISO 16750-2 bench plus EMC chamber | `UC-RLS-04` |
| `REQ-RLS-EN-002` | HWE | Optical front end shall reject sunlight and interior light via synchronous demodulation and temperature-compensated IR duty; ADC reference and saturation checks shall gate validity outside 9–16 V or -40 to 85 degC *(illustrative window)*. | Preserve measurement integrity under environmental stress | QM / ASIL-A interface / P1 | `REQ-BD-EN-003`, [Ref 13] | Solar simulator and thermal chamber | `UC-RLS-03`, `UC-RLS-04` |
| `REQ-RLS-EN-003` | SYS.2 | Parked state shall meet <100 µA per 12 V ECU *(sourced target)* with low-Iq LDO <3 µA and LIN transceiver in sleep-wake capable state; wake on LIN 250 µs–5 ms pulse or KL15 *(normative pulse)*, wake qualification 10 ms and sleep delay 2–5 s *(assumption)*. | Prevent battery drain and preserve wake responsiveness | QM / P0 | `REQ-BD-PT-004`, [Ref 2, Ref 9] | LV 124 E-19 sleep measurement and wake-pulse bench | `UC-RLS-01`, `UC-RLS-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-RLS-001` | Automatic lighting and wiping sensing intent, UN R48 Annex 13 boundary and sensor/decision split | `ATP-RLS-001` (Acceptance Test Plan) | Lux-chamber and spray-bench acceptance, variant coverage | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-002`, [Ref 1, Ref 2] | **Status**: Approved |
| `SYS.1` | `SYS1-RLS-001` | Vehicle safety goal allocated to `ZCU-FL` decision path for visibility under corrupted sensor data, QM/ASIL-A sensor per G-07 *(illustrative)* | `ATP-RLS-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA plus sensor-to-zone fault injection | `REQ-RLS-SF-001`, [Ref 4, Ref 13] | **Status**: Approved |
| `SYS.2` | `SYS2-RLS-001` | Allocation to `ZCU-FL` LIN commander, windscreen optical node, timing-profile selection and INVALID sentinel | `STP-RLS-001` (System Integration Test Plan) | Both timing profiles, bus fault injection, fallback timing | `REQ-RLS-SF-002`, `REQ-RLS-PT-001` | **Status**: Approved |
| `HWE` | `HWE-RLS-001` | Modulated IR emitter, rain/ambient photodiodes, AFE, MCU, LIN transceiver, low-Iq PMIC | `STP-RLS-002` (Hardware Integration Test Plan) | ISO 16750-2, optical self-test, LV 124 E-19, EMC | `REQ-RLS-EN-001`, `REQ-RLS-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-RLS-001` | Software requirements and sensor integrity constraints: validity gating, plausibility, INVALID sentinel, no actuation | `ITP-RLS-001` (SW Requirements Verification / Integration Plan) | Requirements review, self-test gating, FFI | `REQ-RLS-FN-001`, `REQ-RLS-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-RLS-001` | AUTOSAR CP SWC partition, RTE/VFB ports, LIN schedule and `ZCU-FL` E2E republication interface | `ITP-RLS-002` (Software Integration Test Plan) | Timing partition test, LIN schedule and bus trace | `REQ-RLS-IF-001`, `REQ-RLS-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-RLS-001` | Module detailed design: runnables, self-test, demodulation, debounce, plausibility, return codes | `UTP-RLS-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-RLS-PT-003`, `REQ-RLS-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-RLS-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, explicit initialization, validity guard before publication | `UTP-RLS-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-RLS-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-RLS-001` | HARA, FTA, FMEDA and DFA for sensor PL-usability loss, wrong lux, false rain and shared LIN/KL30 causes with `ZCU-FL` decision | Feeds `SYS1-RLS-001` Goal and `SYS2-RLS-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-RLS-001` | System requirements and technical concept for `ECU-BD-RLS` and G-07 split | Traces `DOM-RLS-001` → `HWE-RLS-001` / `SWE1-RLS-001` | System review plus `STP-RLS-001` | **Status**: Approved |
| `ARCH-RLS-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-RLS-001`; `**Implements**: REQ-RLS-IF-001, REQ-RLS-IF-002` | `ITP-RLS-002` | **Status**: Approved |
| `MOD-RLS-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-RLS-001`; `**Implements**: REQ-RLS-FN-001..003, REQ-RLS-DI-002..003` | `UTP-RLS-001` | **Status**: Approved |
| `TRACE-RLS-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` sensing availability → `SYS.2` self-test and profile arbitration → `SWE.1` lux/rain plausibility → `SWE.3` demodulation and debounce → `SWE.4` guarded frame publication | `ATP-RLS-001`, `ITP-RLS-001`, `UTP-RLS-001` |
| Safety (ISO 26262, G-07 split) | `SYS.1` `ZCU-FL` visibility Goal → `SYS.2` INVALID sentinel TSR → `SWE.1` SSR validity gating → `SWE.3` plausibility state machine → `SWE.4` defensive guards | `ATP-RLS-002`, `HAZ-RLS-001`, `UTP-RLS-002` |
| Non-functional / interface | `SYS.1` µA sleep → `SYS.2` LIN checksum + CAN FD E2E → `SWE.1` 60/100 ms vs 1 s open profile → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-RLS-001`, `ITP-RLS-002` |
| Hardware and domain | `DOM` auto light/wiper → `SYS.1` UN R48 Annex 13 boundary → `SYS.2` `ZCU-FL` placement G2+G4 → `HWE` IR/optical/AFE/LIN HSI | `STP-RLS-002`, [Ref 1, Ref 2, Ref 8, Ref 13] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-RLS-001`, `SYS2-RLS-001`, `HWE-RLS-001` and `REQ-RLS-IF-001`.

```mermaid
flowchart TD
  subgraph OPT["Windscreen optical sensor node"]
    IR["Modulated IR emitter and driver"]
    PDW["Wide-angle ambient photodiode"]
    PDN["Narrow-angle tunnel photodiode optional"]
    PDR["Rain reflected IR photodiode"]
    AFE["Transimpedance AFE and ADC reference"]
    NODE["Optical MCU and LIN responder"]
    LDO["Low-Iq PMIC and LIN transceiver"]
  end
  subgraph ZFL["G2 ZCU-FL decision and diagnostic gateway"]
    LIN["LIN commander 19.2 kbit/s and UDSonLIN"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-RAIN-CLASS rain classification"]
    SWC2["SWC-BD-LUX-CLASS ambient lux classification"]
    SWC3["SWC-BD-LIN-IF frame integrity and E2E republication"]
    SWC4["SWC-BD-DIAG faults diagnostics and sleep"]
    DEC["ASIL B lighting and wiper decision runnables"]
    CANFD["CAN FD E2E publisher to lamps ADAS and BCM"]
  end
  IR --> PDR
  PDW --> AFE
  PDN --> AFE
  PDR --> AFE
  AFE --> NODE
  NODE --> LIN
  LDO --> NODE
  LDO --> LIN
  LIN --> SWC3
  SWC3 --> SWC1
  SWC3 --> SWC2
  SWC3 --> SWC4
  SWC1 --> DEC
  SWC2 --> DEC
  SWC4 --> DEC
  DEC --> CANFD
  SWC4 --> CANFD
  CANFD --> LAMPS["ECU-BD-LCM HLD-L HLD-R and WIPER"]
  CANFD --> HPC["HPC-ADAS ADB 7000 lx cut-off"]
```

### Diagram 2 — Optical signal path and fallback topology (HWE / G4)

Traces `REQ-RLS-FN-001`, `REQ-RLS-SF-002`, `REQ-RLS-EN-003`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> LDO["Low-Iq LDO under 3 uA"]
  LDO --> MCU["Optical sensor MCU"]
  LDO --> LINTR["LIN sleep-wake transceiver"]
  MCU -->|"modulated IR duty"| EMIT["IR emitter"]
  EMIT -->|"windscreen reflection"| RXP["Rain photodiode"]
  AMB["Wide and narrow ambient photodiodes"] --> AFE["Demodulator and ADC"]
  RXP --> AFE
  AFE --> MCU
  MCU -->|"lux rain validity counter checksum"| LINTR
  LINTR -->|"LIN 19.2 kbit/s"| ZCU["ZCU-FL LIN commander"]
  ZCU --> VAL{"Self-test and plausibility OK"}
  VAL -->|"Yes"| DEC["ASIL B lamp and wiper decision"]
  VAL -->|"No"| INVALID["INVALID sentinel 0xFFFF and DTC"]
  INVALID --> FALL["Manual or fail-to-ON dipped beam and fixed intermittent wipe"]
  DEC --> FALL
```

### Diagram 3 — Functional decision flow and INVALID branch (FR / ALG)

Realises `REQ-RLS-FN-001`, `REQ-RLS-FN-002`, `REQ-RLS-SF-002`, `REQ-RLS-PT-001`.

```mermaid
flowchart TD
  WAKE["Wake and supply check"] --> SELF{"Optical self-test and ADC rail OK"}
  SELF -->|"No"| INVALID["Set validity INVALID lux sentinel 0xFFFF and report DTC"]
  SELF -->|"Yes"| SAMPLE["Sample IR reflection wide and narrow ambient"]
  SAMPLE --> RANGE{"Range saturation and step plausibility OK"}
  RANGE -->|"No"| DEB{"Debounce confirmed fault"}
  DEB -->|"No"| SAMPLE
  DEB -->|"Yes"| INVALID
  RANGE -->|"Yes"| CONTAM{"Contamination and stuck-sensor check OK"}
  CONTAM -->|"No"| INVALID
  CONTAM -->|"Yes"| FILT["Filter lux and rain with wiper-pass blanking"]
  FILT --> FRAME["Assemble LIN frame with counter and checksum"]
  FRAME --> ZCU["ZCU-FL E2E check and UN R48 Annex 13 dwell timers"]
  INVALID --> ZCU
```

### Diagram 4 — Interaction sequence: RLS reporting and INVALID fallback (SYS.2 / SWE.2)

Realises `REQ-RLS-PT-001`, `REQ-RLS-PT-002`, `REQ-RLS-SE-001`, `REQ-RLS-SF-002`.

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FL LIN commander
  participant SENSE as Optical sensor SWC set
  participant FE as Optical front end
  participant DEC as ZCU-FL lighting and wiper decision
  participant DEM as Dem and FiM
  ZCU->>SENSE: LIN header poll RLS_LightRainSts at configured 20 ms or 100 ms
  FE-->>SENSE: IR reflection wide ambient and narrow ambient ADC samples
  SENSE->>SENSE: Self-test demodulate filter debounce plausibility
  alt Measurement valid
    SENSE-->>ZCU: 0x3D lux rain validity counter checksum
    ZCU->>DEC: E2E protected AmbientLux RainIntensity
    DEC->>DEC: Apply UN R48 Annex 13 ON 2 s and OFF 5 to 300 s timers
  else Self-test fail saturation contamination or LIN timeout
    SENSE-->>ZCU: 0x3D INVALID sentinel 0xFFFF and fault status
    ZCU->>DEM: Report B2214 or U0140 with snapshot
    ZCU->>DEC: Sensor INVALID
    DEC->>DEC: Manual or fail-to-ON dipped beam and fixed intermittent wipe
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-RLS-EN-003`, `REQ-RLS-FN-001`, `REQ-RLS-SF-002`.

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "INIT_AND_OPTICAL_SELFTEST" as INIT
  state "RUN_VALID" as RUN
  state "STANDBY_REDUCED_DUTY" as STANDBY
  state "CONTAMINATION_MONITOR" as CONTAM
  state "LIMP_HOME_INVALID" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> SLEEP
  SLEEP --> INIT: LIN wake 250 us to 5 ms or KL15
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> RUN: Master mode request and self-test pass
  INIT --> LIMP: Self-test failure or calibration CRC invalid
  RUN --> CONTAM: Fouling ice or condensation detected
  CONTAM --> RUN: Contamination cleared and valid window recovered
  CONTAM --> LIMP: Confidence lost
  RUN --> LIMP: ADC saturation emitter fault stuck value or step implausible
  LIMP --> RUN: Fault cleared self-test pass and 3 valid frames
  RUN --> SERVICE: Authorised tester and electrical window valid
  SERVICE --> RUN: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  RUN --> STANDBY: Master standby request
  STANDBY --> SLEEP: LIN go-to-sleep and sleep delay 2 to 5 s
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `RLS_LightRainSts` | `ECU-BD-RLS` optical node → `ZCU-FL` | LIN 2.2A / ISO 17987, enhanced checksum + rolling counter | 20 ms or 100 ms *(open calibration profile)* / 60 ms or 1 s *(matching timeout)* | `validity = INVALID`, lux `0xFFFF` |
| `AmbientLux`, `RainIntensity`, `SensorStatus` | `ZCU-FL` → `ECU-BD-LCM`, `ECU-BD-HLD-L/R`, `ECU-BD-WIPER`, `HPC-ADAS` | CAN FD E2E Profile 2, little-endian | 20–100 ms / 60 ms or 1 s *(profile dependent)* | Hold predicate false → manual/fail-to-ON dipped beam and fixed intermittent wipe |
| `WiperStrokeStatus`, `VehicleSpeed` | `ZCU-FL` / `ECU-CH-ESC` → `ECU-BD-RLS` | LIN / CAN FD checksum + counter | 20–100 ms / 150 ms | No blanking; conservative debounce |
| `DefrostActive`, `HazardCmd` | `ECU-BD-CLIM-Z` / `ECU-BD-LCM` → `ZCU-FL` | CAN FD E2E Profile 2 | Event / 300 ms | No contamination-clear assumption |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and sensor NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 7, Ref 15]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve INVALID safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_OpticalSample` (IR drive and photodiode ADC) | 10 ms | High | QM / ASIL-A interface | 0.9 ms | `SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS` |
| `20ms_FilterAndPlausibility` (demodulation, debounce, contamination) | 20 ms | High | QM / ASIL-A interface | 1.5 ms | `SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS` |
| `20ms_or_100ms_LinResponse` (LIN frame assembly at configured profile) | 20 ms or 100 ms *(profile)* | High | QM / ASIL-A interface | 0.8 ms | `SWC-BD-LIN-IF` |
| `100ms_DiagAndPublish` (E2E republication, Dem, UDS) | 100 ms | Low | QM / ASIL B zone monitor | 1.8 ms | `SWC-BD-LIN-IF`, `SWC-BD-DIAG` |
| Background (NVM, CRC, sleep/wake coordination) | Event | Lowest | QM | 1.5 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 40 KB flash and 12 KB RAM *(illustrative)* for the sensor node plus `ZCU-FL` gateway allocation; static allocation only, no heap.

---

## 6. Per-SWC Detailed Design

Four SWCs implement the domain 04 canonical set (`SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS`, `SWC-BD-LIN-IF`, `SWC-BD-DIAG`). All cycles, thresholds, ADC ranges and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless tied to a numbered reference.

### 6.1 `SWC-BD-RAIN-CLASS` — Optical Rain Classification and Wiper Blanking

**Role / ASIL:** QM / ASIL-A interface *(G-07)*. **Status**: Approved · `**Implements**: REQ-RLS-FN-003, REQ-RLS-EN-002`. AUTOSAR CP: `20ms_FilterAndPlausibility`, RTE ports `IrRaw`, `DryReference`, `WiperStrokeStatus`, `RainIntensityOut`, `RainValidity`.

#### Diagram 6 — `SWC-BD-RAIN-CLASS` block architecture (SWE.2)

```mermaid
flowchart TD
  IR["Modulated IR reflected samples"] --> DEMOD["Synchronous demodulator"]
  DRY["Dry reference drift tracker"] --> NORM["Reflection normalisation"]
  DEMOD --> NORM
  WIPE["Wiper stroke status"] --> BLANK["Wiper-pass blanking window"]
  NORM --> BLANK
  BLANK --> DEB["Wet dry debounce and intensity mapping"]
  DEB --> OUT["RainIntensityOut and RainValidity"]
  DEB --> DIAG["Contamination and stuck counters"]
```

#### Diagram 7 — `SWC-BD-RAIN-CLASS` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Acquire demodulated IR reflection"] --> SELF{"Emitter and ADC within reference window"}
  SELF -->|"No"| INVALID["RainValidity INVALID and Dem event"]
  SELF -->|"Yes"| BLANK{"Wiper pass blanking active"}
  BLANK -->|"Yes"| HOLD["Hold last debounced intensity"]
  BLANK -->|"No"| CONTAM{"Dry reference drift within limit"}
  CONTAM -->|"No"| FLAG["Set contamination flag and check confidence"]
  CONTAM -->|"Yes"| THRESH{"Wet samples exceed debounce"}
  THRESH -->|"Yes"| WET["Map to RainIntensityOut 0 to 100 percent"]
  THRESH -->|"No"| DRY["Map to dry and decrement dwell"]
  FLAG --> INVALID
  WET --> OUT["Publish RainIntensityOut and Validity"]
  DRY --> OUT
  HOLD --> OUT
```

#### Diagram 8 — `SWC-BD-RAIN-CLASS` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant FE as Optical front end
  participant RAIN as SWC-BD-RAIN-CLASS
  participant ZCU as ZCU-FL wiper decision
  participant DEM as Dem and FiM
  FE->>RAIN: Synchronous IR reflection and dry reference ADC
  ZCU->>RAIN: WiperStrokeStatus over LIN
  RAIN->>RAIN: Blank wiper pass and debounce wet dry transitions
  alt Plausible rain measurement
    RAIN-->>ZCU: RainIntensityOut with validity and counter
  else Emitter fault or contamination confidence loss
    RAIN->>DEM: Report B2214-XX with raw ADC snapshot
    RAIN-->>ZCU: RainValidity INVALID
  end
```

### 6.2 `SWC-BD-LUX-CLASS` — Ambient Lux Classification and Plausibility

**Role / ASIL:** QM / ASIL-A interface *(G-07)*; `ZCU-FL` decision consuming lux is ASIL B. **Status**: Approved · `**Implements**: REQ-RLS-FN-002, REQ-RLS-PT-002, REQ-RLS-SF-003`. AUTOSAR CP: `20ms_FilterAndPlausibility`, RTE ports `AmbWideRaw`, `AmbNarrowRaw`, `NtcTemp`, `AmbientLuxOut`, `LuxValidity`.

#### Diagram 9 — `SWC-BD-LUX-CLASS` block architecture (SWE.2)

```mermaid
flowchart TD
  WIDE["Wide-angle ambient ADC"] --> COMP["Dark offset and temperature glass compensation"]
  NARROW["Narrow-angle tunnel ADC optional"] --> COMP
  NTC["Board NTC and ADC reference"] --> COMP
  COMP --> LUX["Lux conversion and median filter"]
  LUX --> PLAUS["Range step stuck and channel agreement"]
  PLAUS --> OUT["AmbientLuxOut and LuxValidity"]
  PLAUS --> DEM["Dem plausibility events"]
```

#### Diagram 10 — `SWC-BD-LUX-CLASS` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Acquire ambient channels"] --> SELF{"Self-test and supply window OK"}
  SELF -->|"No"| INVALID["LuxValidity INVALID sentinel 0xFFFF"]
  SELF -->|"Yes"| SAT{"Channels in 0 to 200000 lux range"}
  SAT -->|"No"| DEB{"Confirmed over 3 samples"}
  DEB -->|"No"| HOLD["Reject sample and hold within frame age"]
  DEB -->|"Yes"| INVALID
  SAT -->|"Yes"| STEP{"Step and stuck-window checks OK"}
  STEP -->|"No"| INVALID
  STEP -->|"Yes"| NARROW{"Wide and narrow channels agree where fitted"}
  NARROW -->|"No"| INVALID
  NARROW -->|"Yes"| FILT["Median or exponential filter to 1 lux resolution"]
  FILT --> OUT["Publish AmbientLuxOut and LuxValidity"]
  HOLD --> OUT
```

#### Diagram 11 — `SWC-BD-LUX-CLASS` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant FE as Ambient photodiodes
  participant LUX as SWC-BD-LUX-CLASS
  participant ZCU as ZCU-FL lighting decision
  participant DEM as Dem and FiM
  FE->>LUX: Wide and narrow ambient ADC plus NTC
  LUX->>LUX: Compensation plausibility and filtering
  alt Lux plausible
    LUX-->>ZCU: AmbientLuxOut and LuxValidity
    ZCU->>ZCU: UN R48 Annex 13 1000 lx ON 2 s and 7000 lx OFF 5 to 300 s
  else Saturation or implausible step or stuck
    LUX->>DEM: Report B2214-XX with snapshot
    LUX-->>ZCU: LuxValidity INVALID and 0xFFFF sentinel
  end
```

### 6.3 `SWC-BD-LIN-IF` — LIN Frame Integrity and E2E Republication

**Role / ASIL:** QM / ASIL-A interface with ASIL B zone monitor *(G-07)*. **Status**: Approved · `**Implements**: REQ-RLS-IF-001, REQ-RLS-IF-002, REQ-RLS-SE-001, REQ-RLS-PT-001`. AUTOSAR CP: LinIf/LinTp plus `ZCU-FL` Com/E2E Transformer, RTE ports `RLS_LightRainSts`, `AmbientLuxE2E`, `RainIntensityE2E`, `TimingProfile`.

#### Diagram 12 — `SWC-BD-LIN-IF` block architecture (SWE.2)

```mermaid
flowchart TD
  LINFR["LIN 0x3D response checksum counter"] --> CHECK["LIN checksum counter and response error check"]
  PROFILE["Coded timing profile 20 ms or 100 ms"] --> SUP["Frame-age supervision"]
  CHECK --> SUP
  SUP --> MAP["Signal mapping and INVALID sentinel injection"]
  MAP --> E2E["AUTOSAR E2E Profile 2 CAN FD republication"]
  E2E --> OUT["RTE AmbientLuxE2E RainIntensityE2E SensorStatus"]
  SUP --> DEM["Dem communication timeout events"]
```

#### Diagram 13 — `SWC-BD-LIN-IF` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Receive LIN RLS_LightRainSts"] --> CS{"Enhanced checksum and rolling counter OK"}
  CS -->|"No"| INVALID["Reject frame set INVALID and report DTC"]
  CS -->|"Yes"| AGE{"Frame age within coded 60 ms or 1 s profile"}
  AGE -->|"No"| INVALID
  AGE -->|"Yes"| VAL{"Sensor validity bit OK"}
  VAL -->|"No"| SENTINEL["Publish INVALID sentinel 0xFFFF with E2E"]
  VAL -->|"Yes"| PUB["Publish filtered values with E2E Profile 2"]
  INVALID --> SENTINEL
```

#### Diagram 14 — `SWC-BD-LIN-IF` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant NODE as Optical LIN responder
  participant IF as SWC-BD-LIN-IF
  participant E2E as AUTOSAR E2E Transformer
  participant DEC as ZCU-FL lighting decision
  participant DEM as Dem and FiM
  NODE-->>IF: 0x3D lux rain validity counter checksum
  IF->>IF: Verify checksum counter and configured profile frame age
  alt Frame valid and sensor VALID
    IF->>E2E: AmbientLux and RainIntensity with Data-ID
    E2E-->>DEC: Protected CAN FD I-PDU
  else Checksum counter timeout or INVALID
    IF->>E2E: INVALID sentinel 0xFFFF and status
    IF->>DEM: Report B2214-08 or U0140
    E2E-->>DEC: Protected INVALID status
  end
```

### 6.4 `SWC-BD-DIAG` — Fault, Sleep and Diagnostics Supervisor

**Role / ASIL:** QM with ASIL B reporting interface *(G-07)*. **Status**: Approved · `**Implements**: REQ-RLS-DI-001..003, REQ-RLS-SE-002..003, REQ-RLS-PT-003, REQ-RLS-CF-001`. AUTOSAR CP: Dem/FiM/Dcm/NvM integration, UDSonLIN gateway, RXSWIN readout, parked-current coordination.

#### Diagram 15 — `SWC-BD-DIAG` block architecture (SWE.2)

```mermaid
flowchart TD
  EV["Dem events from optical rain lux and LIN"] --> FIM["FiM inhibition and INVALID supervisor"]
  UDS["DoIP UDS 0x27 or 0x29"] --> DCM["Dcm session and security handler"]
  DCM --> ROUT["0x31 EOL optical calibration routines"]
  DCM --> GW["UDSonLIN 0x3C 0x3D NAD gateway"]
  FIM --> NVM["NvM snapshot CRC coding and RXSWIN"]
  ROUT --> NVM
  GW --> NODE["Optical LIN responder"]
  FIM --> PUB["SensorStatus and sleep request"]
```

#### Diagram 16 — `SWC-BD-DIAG` decision flowchart (SWE.3)

```mermaid
flowchart TD
  EV["Fault event or diagnostic request"] --> AUTH{"0x27 or 0x29 authorisation valid"}
  AUTH -->|"No"| NRC["Return NRC 0x33 and log security event"]
  AUTH -->|"Yes"| WINDOW{"Supply 9 to 16 V and temperature minus 40 to 85 degC"}
  WINDOW -->|"No"| FREEZE["Freeze DTC setting and deny calibration"]
  WINDOW -->|"Yes"| CRC{"Coding calibration and RXSWIN CRC valid"}
  CRC -->|"No"| LIMP["Default INVALID sentinel and DTC B2214-09"]
  CRC -->|"Yes"| RUN["Execute 0x31 optical routine store snapshot and CRC"]
  RUN --> SLEEP{"No activity after sleep delay"}
  SLEEP -->|"Yes"| PARK["Enter parked ultra-low-current state"]
```

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-FL diagnostic gateway
  participant NODE as Optical LIN responder
  TST->>DCM: 0x27 SecurityAccess or 0x29 Authentication
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl IR reference calibration
  DCM->>DCM: Check supply and temperature window
  DCM->>ZCU: UDSonLIN 0x3C routed to optical NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D calibration result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Sensor publication is guarded by self-test, plausibility and validity before any LIN response is marked VALID; static allocation, bounded loops and explicit initialization are enforced *(illustrative pattern)*.

```c
/* SWE4-RLS-001: defensive optical measurement validity guard, MISRA C:2025 / CERT C style */
#define RLS_LUX_INVALID_SENTINEL 0xFFFFU

typedef struct {
    uint16_t ambient_lux;
    uint16_t rain_percent;
    uint8_t  validity;
    uint8_t  counter;
    uint8_t  checksum;
} RlsFrameType;

static uint32_t g_rls_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_rls_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean RLS_IsSafeEnable(void) {
    return ((g_rls_enable_primary == 0xA55A5AA5U) &&
            (g_rls_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType RLS_PublishFrame(RlsFrameType *frame,
                                       boolean selftest_ok,
                                       boolean plausibility_ok,
                                       uint8_t checksum_ok) {
    Std_ReturnType ret = E_NOT_OK;
    if (frame == NULL_PTR) {
        Dem_ReportErrorStatus(RLS_DEM_NULL_FRAME, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((FALSE == RLS_IsSafeEnable()) || (FALSE == selftest_ok) ||
        (FALSE == plausibility_ok) || (0U == checksum_ok)) {
        frame->ambient_lux = RLS_LUX_INVALID_SENTINEL;
        frame->rain_percent = 0U;
        frame->validity = 0U; /* INVALID */
        Dem_ReportErrorStatus(RLS_DEM_INVALID_SENSOR, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled frame bytes */
    for (uint8_t i = 0U; i < RLS_FRAME_BYTE_COUNT; ++i) {
        (void)RLS_WriteLinByte(i, frame);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 15].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2214-00` | Rain/light sensor aggregate failure | Aggregated sensor fault | `validity = INVALID`, lux `0xFFFF` | `0x19 0x02`, `0x22 0xF190` |
| `B2214-01` | Optical self-test or IR emitter open/short | Dark/reference and emitter current checks | INVALID sentinel, DEM event | `0x22 0xF1B0` raw ADC snapshot |
| `B2214-02` | Ambient ADC saturation or out-of-range lux | Range gate and 3-sample debounce | Reject sample then INVALID | `0x22 0xF1B1` raw lux channels |
| `B2214-03` | Ambient stuck value or implausible step | Stuck counter and gradient check | INVALID; zone falls back to manual/fail-to-ON beam | `0x22 0xF1B1` |
| `B2214-04` | Wide vs narrow ambient channel disagreement | Cross-channel plausibility | INVALID or degraded confidence | `0x22 0xF1B1` |
| `B2214-05` | Rain channel contamination / water film / ice | IR reference ratio and slow drift | Contamination flag then INVALID if confidence lost | `0x31 0x0601`, `0x22 0xF1B2` |
| `B2214-06` | Rain stuck or implausible jump | Debounce and gradient check | Rain INVALID; fixed intermittent wipe fallback | `0x22 0xF1B2` |
| `B2214-07` | Supply outside 9–16 V or temperature outside -40 to 85 degC | Supply and NTC gating | Freeze diagnostics and set INVALID | `0x22 0xF191` |
| `B2214-08` | LIN checksum, counter, Response_Error or frame-age timeout | LIN integrity and timing-profile supervision | Reject frame; `ZCU-FL` fallback | `0x19 0x0A` |
| `B2214-09` | Coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Factory default calibration plus INVALID until self-test passes | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / sensor node | Heartbeat timeout 60 ms or 1 s *(profile dependent)* | Manual/fail-to-ON dipped beam and fixed intermittent wipe | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 7]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 15]*.

---

## Reality Cross-Check

- **RLS 60/100 ms vs 1 s calibration conflict (explicitly unresolved).** The repository documents two competing illustrative profiles for the same LIN RLS sensor: the BCM baseline uses **100 ms reporting, 1 s frame-age timeout and 300 ms / 3-sample darkness qualification (or 1 s debounce)**, whereas spec 002 uses **20 ms reporting, 60 ms LIN timeout and 100 ms ON debounce**. Neither profile is a regulatory limit; the normative requirement is UN R48 Annex 13 (dipped beam ON <=2 s below 1,000 lx; OFF >5 s and <=300 s above 7,000 lx; ADB OFF above 7,000 lx) *[Ref 1, Ref 2]*. Both profiles are carried as configurable calibration options (`REQ-RLS-PT-001`, `REQ-RLS-CF-002`) until the OEM timing specification is issued.
- **Sensor/decision safety split (G-07).** Production RLS is a LIN sensor to the BCM or wiper controller, which makes the wiper and lighting decision; catalogue `ASIL-B` for `ECU-BD-RLS` is therefore provisional. This dossier allocates QM/ASIL-A sensor integrity with ASIL B decision and E2E monitoring in the `ZCU-FL` wiper/lighting path, with `validity = INVALID` and `0xFFFF` sentinel as the safe hand-off *[Ref 3, Ref 13]*. ISO 26262-9:2018 Clause 5.4.9 / Table 1 and DFA over shared LIN/KL30 govern any decomposition or ASIL reallocation *[Ref 4]*.
- **UN R48/R149 lighting boundary (normative, web-verified 2026-12-26).** UN R48 Annex 13 specifies ON <=2 s below 1,000 lx, OFF >5 s and <=300 s above 7,000 lx, with 1,000–7,000 lx at manufacturer discretion; 6.22.9.4.1.3 switches adaptive main beam OFF above 7,000 lx *[Ref 1, Ref 2]*. UN R149 AFS/ADB photometric limits apply to the lamp side (`ECU-BD-HLD-L/R`), not to the sensor itself. The sensor supplies ambient illuminance measured on a horizontal cosine-corrected sensor at the sensor mounting height, consistent with Annex 13 demonstration requirements *[Ref 1, Ref 2]*.
- **µA parked current supersedes mA targets (G-01).** Sourced <100 µA per 12 V ECU target supersedes earlier mA-class budgets, with low-Iq LDO <3 µA and LIN sleep-wake transceiver; validate with LV 124 E-19 after 2 h soak *[Ref 2, Ref 9]*.
- **LIN/UDSonLIN diagnostics.** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames while `0x3C`/`0x3D` diagnostic frames use classic checksum; UDSonLIN N_As is 1000 ms and the LIN commander acts as diagnostic gateway *[Ref 2, Ref 3, Ref 15]*. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and verified rollback *[Ref 7, Ref 14]*.
- **Contradictions and open calibration ledger.** (1) Timing profile conflict 20 ms/60 ms vs 100 ms/1 s must be closed by OEM specification. (2) Sensor ASIL-B vs QM/ASIL-A G-07 allocation must be closed by OEM HARA. (3) Calibration ledger: selected LIN timing profile and darkness/debounce timers; UN R48 Annex 13 lux hysteresis ownership and dwell timers at `ZCU-FL`; wide/narrow channel geometry and tunnel bridge; contamination and stuck-value thresholds; optical self-test limits; µA sleep allocation; LIN NAD and UDSonLIN route map; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. UNECE. [Addendum 47 — UN Regulation No. 48, Revision 13, including Annex 13 automatic switching conditions dipped-beam headlamps](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [R48 Rev.13 Annex 13 PDF](https://unece.org/sites/default/files/2024-12/R048r13e.pdf) (accessed 2026-12-26).
3. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
4. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-4:2018 — system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
9. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
12. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
13. Public rain/light sensor engineering documentation: [MLX75308 system design application note](https://media.melexis.com/-/media/files/documents/application-notes/application-note-mlx75308-system-design.pdf?rev=637668721460000000), [MLX75310 system design application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf) and [LIN-based RLS system design reference](https://www.ti.com/lit/ug/spruhp3/spruhp3.pdf) (accessed 2026-12-26).
14. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
15. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [legacy rain/light sensor working concept](../../../ecus/rain-light-sensor/working-concept.md).

