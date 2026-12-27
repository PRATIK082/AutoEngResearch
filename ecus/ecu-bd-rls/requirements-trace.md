# ECU-BD-RLS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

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
