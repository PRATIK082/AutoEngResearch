# Level Chain - Automatic Low-Beam Control (Body Domain / BCM and Lighting Driver)

**Status:** Draft (values not fixed by a cited regulation are marked `(illustrative)` or `(assumption)`; confirm against OEM HARA, timing specification and diagnostic specification)  
**Owner:** Body domain / `ECU-BODY-BCM` and `ECU-BODY-LIGHT`  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `REQ-BCM-LIGHT-001..009`, `REQ-LIGHT-BEAM-001..010`, `REQ-001..013`, `REQ-NF-001..004`, `REQ-IF-001..004`, `REQ-CN-001..004`  
**Normative basis:** [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229-1; ISO 11898; ISO 17987; ISO 24089)

## Feature scope and assumptions

This document decomposes the flagship automatic low-beam control feature anchored on `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012` from the [exterior lighting function page](../../book/02-domains/body/03-functions/exterior-lighting.md) down through the BCM SWC `SWC-BCM-LIGHT` ([SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md)) and the lighting-driver SWC `SWC-LIGHT-BEAM` ([SWC-LIGHT-BEAM](../../ecus/lighting-driver/swcs/SWC-LIGHT-BEAM.md)) to module contracts and MISRA C:2025 code-level guards. The observable intent is: vehicle in READY, light switch in AUTO, valid ambient darkness -> low beam ON within `<= 300 ms` (illustrative internal target), low-beam telltale ON, DRL transitions to position mode; fault injection of an invalid light-sensor value -> manual lighting default plus DTC (for example `B1145`, illustrative per the handbook, or `B1A00`, illustrative per [spec 002](spec.md)).

**Regulatory accuracy and timing discrepancy (explicit, not silently reconciled):**
- UN Regulation No. 48 is the **installation** regulation: Annex 13 requires automatic dipped-beam ON within no more than 2 s below 1000 lux, OFF after more than 5 s and no more than 300 s above 7000 lux, and leaves behaviour between those thresholds to the manufacturer. UN R148 covers light signalling devices (for example position and DRL), UN R149 covers road illumination devices (headlamps/low beam), UN R150 covers retro-reflective devices, and UN R121 covers controls, tell-tales and indicators. **No 300 ms auto-light transition is mandated by UN R48, R148, R149 or R150**; the 300 ms value is an illustrative OEM target stricter than the legal 2 s ceiling ([REALITY CHECK REPORT](../../docs/reality-check/REALITY_CHECK_REPORT.md), section 4.3).
- Existing documents disagree on sensor supervision and qualification: [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md) uses a 1 s RLS frame-age timeout and 3 consecutive valid samples / 300 ms darkness qualification (all illustrative), while [spec 002 requirements](v-model/requirements.md) uses a 60 ms RLS LIN timeout and 100 ms ON debounce (also illustrative), and the [exterior lighting page](../../book/02-domains/body/03-functions/exterior-lighting.md) lists a 100 ms RLS cycle with 500 ms timeout and a 1 s debounce in `SCN-BODY-EXT-012`. These are documented as competing illustrative design alternatives pending a frozen functional timing specification; this chain cites each value with its owning document and does not declare one regulatory.

**Safety, security and non-goals:** ASIL A (illustrative) is allocated to automatic activation, degradation and lamp-failure reaction, with QM for convenience, calibration and logging; `REQ-BCM-LIGHT-005`/`-006` carry provisional ASIL B (illustrative) allocations pending the body HARA. Non-goals are ADB/matrix glare masking, headlamp levelling, telltale rendering in the cluster and wiper rain processing. ID discipline: `CH-SPEC-002-NNN` records are the level-chain rows in section 2; level-tagged IDs `DOM-ALC-NNN`, `SYS1-ALC-NNN`, `SYS2-ALC-NNN`, `HWE-ALC-NNN`, `SWE1-ALC-NNN`, `SWE2-ALC-NNN`, `SWE3-ALC-NNN`, `SWE4-ALC-NNN`, `NFR-ALC-NNN`, `IF-ALC-NNN`, `SF-ALC-NNN`, `SEC-ALC-NNN` and `ALG-ALC-NNN` appear in the Level column and in the four chain tables in section 3.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-001 | DOM / DOM-ALC-001 | Vehicle-level exterior lighting shall satisfy UN R48 Annex 13 installation timing (ON within 2 s below 1000 lux; OFF after more than 5 s and no more than 300 s above 7000 lux), with R148/R149/R150/R121 device and telltale scope kept separate; the 300 ms activation target is `(illustrative)`. | Homologation requires correct installation timing and the correct device-family split. | QM / High | `REQ-BODY-EXT-011`, `REQ-CN-001`, UN R48 Annex 13, UN R148, UN R149, UN R150 | Inspection / regulatory test | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012` |
| CH-SPEC-002-002 | DOM / DOM-ALC-002 | OEM feature policy: AUTO is available only in READY, manual switch positions always take precedence, high beam and flash remain unblocked, and automatic lighting shall not produce unintended activation outside READY or on invalid sensor data. | Driver authority and no-unintended-light-output policy. | ASIL A (illustrative) / High | `REQ-BODY-EXT-012`, `REQ-BODY-EXT-018`, `REQ-009`, `FR-008` | Inspection / HIL test | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-013` |
| CH-SPEC-002-003 | DOM / DOM-ALC-003 | Cross-domain interfaces shall expose power mode from `SWC-BCM-PWR`, low-beam telltale requests to the instrument cluster, and a shared RLS LIN frame with `SWC-BCM-WIPER` without cross-SWC state corruption. | Body domain orchestration and telltale consistency. | QM / High | `REQ-BODY-SYS-028`, `REQ-BODY-EXT-030`, `IF-BCM-LIGHT-004`, `SWC-BCM-LIGHT` | Inspection / integration test | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-001` |
| CH-SPEC-002-004 | DOM / DOM-ALC-004 | SOTIF sensor limitations (tunnel exit, low sun, glare, dirty windshield, fog) and electrical/climatic envelopes (9 V to 16 V per ISO 16750-2 code C; -40 degC to +85 degC `(illustrative)`) shall be analysed and validated. | Sensor-based automation can misclassify ambient light; environmental stress must not cause flicker. | QM with ASIL A (illustrative) timing aspect / High | `REQ-CN-002`, `REQ-CN-003`, `REQ-BODY-EXT-026`, ISO 21448:2022 | Analysis / HIL and environmental test | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-017` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-005 | SYS.1 / SYS1-ALC-001 | With vehicle READY, switch AUTO, and a valid debounced darkness request from the rain/light sensor, the low beam shall turn ON within `<= 300 ms` `(illustrative target; UN R48 Annex 13 ceiling is 2 s)`, the low-beam telltale shall turn ON, and DRL shall transition to position mode. | Core customer-visible intent of `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012`. | ASIL A (illustrative) / P1 | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `REQ-001`, `REQ-LIGHT-BEAM-002` | HIL timing test / vehicle test | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-002` |
| CH-SPEC-002-006 | SWE.1 / ALG-ALC-001 | Ambient-light evaluation shall apply hysteresis with 1000 lux darkness and 7000 lux brightness thresholds per UN R48 Annex 13, an OFF delay of 5 s to 300 s above 7000 lux, a hold state between thresholds, and an ON debounce and tunnel bridge whose values are `(illustrative; 100 ms / 2 s in spec 002, 300 ms / 3 samples in SWC-BCM-LIGHT, 1 s in SCN-BODY-EXT-012)`. | Prevents chatter at dusk, bridges and tunnels while satisfying the legal window. | QM with ASIL A (illustrative) timing relevance / P1 | `REQ-BODY-EXT-011`, `REQ-004`, `REQ-BCM-LIGHT-002`, `MOD-002` | SIL test / HIL sweep | `SCN-BODY-EXT-011`, `SCN-BCM-LIGHT-001` |
| CH-SPEC-002-007 | SWE.1 / ALG-ALC-002 | On low-beam activation the BCM shall coordinate the lamp-mode precedence so DRL is extinguished or moved to position mode, position/tail lamps are ON, and the low-beam telltale reflects actual applied lamp status including a failure indication when requested low beam is not applied. | `SCN-BODY-EXT-012` expected behaviour and UN R121 telltale consistency. | QM / P1 | `SCN-BODY-EXT-012`, `REQ-002`, `REQ-003`, `REQ-BODY-EXT-030`, `REQ-LIGHT-BEAM-008` | HIL test / bench test | `SCN-BODY-EXT-012`, `SCN-LIGHT-BEAM-002` |
| CH-SPEC-002-008 | SWE.1 / ALG-ALC-003 | The BCM shall reject ambient-light values that are out of range (above 200000 lux `(illustrative)`), the `0xFFFF` invalid sentinel `(illustrative)`, electrically shorted/open, stuck, or implausible (step greater than 100000 lux `(illustrative)`), or fail CRC/counter/status checks, and shall default to manual lighting (AUTO -> position only, low beam OFF) with fault indication and DTC `B1145` `(illustrative)` within 500 ms `(illustrative)`. | Fault-injection field of `SCN-BODY-EXT-012`; prevents unsafe automation on bad sensor data. | ASIL A (illustrative) / P1 | `SCN-BODY-EXT-012`, `REQ-005`, `REQ-BCM-LIGHT-004`, `REQ-IF-002`, `MOD-003` | HIL fault injection / SIL test | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-009 | SWE.3 / ALG-ALC-004 | The fault manager shall enter FAULT on active sensor, communication or driver faults, hold manual fallback while the fault persists, return to AUTO only after valid frames and healthy driver feedback for 5 s `(illustrative)`, and keep DTCs latched across power cycles until an authorised UDS clear. | Avoids lamp chatter and hidden faults during recovery. | ASIL A (illustrative) / P1 | `REQ-007`, `REQ-008`, `REQ-BODY-EXT-028`, `MOD-007`, `MOD-008` | HIL fault injection / UDS test | `SCN-BCM-LIGHT-002`, `SCN-BODY-EXT-020` |
| CH-SPEC-002-010 | SWE.3 / ALG-ALC-005 | On lighting-driver open-load, short, overcurrent, overtemperature or internal fault, `SWC-LIGHT-BEAM` shall qualify the fault, allow at most 3 retries with 1 s cooldown `(illustrative)`, de-energise the affected channel, report fault status to the BCM within 500 ms `(illustrative)`, and keep unaffected channels in limp-home. | LED/open-load detection is more complex than for halogen and PWM freewheeling can cause false open-load indications. | ASIL A (illustrative) / P1 | `REQ-006`, `REQ-011`, `REQ-BODY-EXT-022`, `REQ-BODY-EXT-023`, `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-010`, `MOD-006` | HIL open-load injection / bench test | `SCN-BODY-EXT-018`, `SCN-LIGHT-BEAM-004` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-011 | SYS.1 / NFR-ALC-001 | The 99th percentile ambient-light-to-low-beam latency shall be `<= 300 ms` `(illustrative)` at `<= 70 %` CPU load; the OFF command shall be issued within 100 ms `(illustrative)` after OFF-delay expiry. | Makes the `REQ-BODY-EXT-011` target testable and decomposable. | ASIL A (illustrative) / P1 | `REQ-NF-001`, `REQ-001`, `REQ-BODY-EXT-011`, `SYS-002` | HIL timing measurement | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-001` |
| CH-SPEC-002-012 | SYS.2 / NFR-ALC-002 | The lighting function shall run in a 10 ms cyclic task with WCET `<= 5 ms`, stack `<= 4 KiB`, CPU contribution `<= 30 %`, and no dynamic allocation after init `(all illustrative)`; code shall target MISRA C:2025 and CERT C. | Deterministic real-time behaviour under ISO 26262-6. | ASIL A (illustrative) / P1 | `REQ-NF-002`, `NFR-002`, `SWC-BCM-LIGHT`, `REQ-CN-002` | WCET analysis / static analysis | `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-001` |
| CH-SPEC-002-013 | SYS.2 / NFR-ALC-003 | The ASIL A `(illustrative)` path shall use E2E CRC/counter checks, program-flow and watchdog supervision, RAM/ROM integrity checks, and memory partitioning from QM functions; sensor-fault FTTI shall be `<= 500 ms` `(illustrative)` for fallback. | Freedom from interference and bounded fault reaction time per ISO 26262-6/-9. | ASIL A (illustrative) / P1 | `REQ-NF-003`, `REQ-CN-003`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `MOD-010` | Inspection / fault injection | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-014 | SWE.3 / NFR-ALC-004 | Outside READY or below 9 V (ISO 16750-2 code C lower bound), automatic lighting shall reset debounce/hysteresis/tunnel timers, drive outputs to the defined off/sleep state without unintended flashes, and be ready within 300 ms `(illustrative)` after READY returns; quiescent current shall meet the body budget `(assumption)`. | Prevents battery drain and spurious flashes during brownout and sleep/wake. | QM with ASIL A (illustrative) no-unintended-activation aspect / P1 | `REQ-010`, `REQ-BODY-EXT-025`, `REQ-BODY-EXT-026`, `REQ-BODY-SYS-005`, `REQ-LIGHT-BEAM-004` | HIL brownout / sleep-wake cycle test | `SCN-BODY-EXT-017`, `SCN-BODY-EXT-020` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-015 | SYS.2 / IF-ALC-001 | `SWC-BCM-LIGHT` shall receive ambient illuminance (0 to 200000 lux, 1 lux resolution, `0xFFFF` invalid sentinel, sensor status, rolling counter, CRC `(illustrative)`) from the RLS over LIN 2.2A (ISO 17987) at 20 ms period with 60 ms timeout `(spec 002 illustrative)`, while `IF-BCM-LIGHT-003` specifies 100 ms period with 1 s frame-age timeout and `SCN-BODY-EXT-012` uses a 1 s debounce `(all illustrative; open reconciliation)`. | Sensor contract with explicit E2E and supervision fields; discrepancy kept visible. | ASIL A (illustrative) / P1 | `REQ-IF-002`, `IF-BCM-LIGHT-003`, `REQ-BCM-LIGHT-004`, `SYS-002` | HIL restbus / stress test | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-016 | SYS.2 / IF-ALC-002 | `SWC-BCM-LIGHT` shall receive `LightSwitchSts` (OFF, AUTO, POSITION, LOW_BEAM plus high-beam/flash passthrough, counter, CRC, validity) at 20 ms period with 50 ms timeout `(spec 002 illustrative)`; `IF-BCM-LIGHT-006` documents a 30 ms switch debounce `(illustrative)`. | Validated time-bounded driver-intent input. | QM with ASIL A (illustrative) override aspect / P1 | `REQ-IF-001`, `IF-BCM-LIGHT-006`, `REQ-BCM-LIGHT-003`, `SYS-001` | HIL test / inspection | `SCN-BODY-EXT-013`, `SCN-BCM-LIGHT-001` |
| CH-SPEC-002-017 | SYS.2 / IF-ALC-003 | BCM-to-driver commands shall use `BcmLampModeReq` / `BcmAutoLightReq` (`IF-LIGHT-BEAM-001` / `IF-LIGHT-BEAM-002`, E2E protected, 20 ms cyclic, 100 ms timeout `(illustrative)`), mapped to `IF-BCM-LIGHT-001` on the LIN baseline; driver feedback shall use `LampStateReport` / `LampChFeedback` (`IF-LIGHT-BEAM-006` / `IF-LIGHT-BEAM-005`) and `IF-BCM-LIGHT-002`. | Clear ECU boundary and command-feedback supervision. | ASIL A (illustrative) / P1 | `REQ-IF-003`, `IF-BCM-LIGHT-001`, `IF-BCM-LIGHT-002`, `IF-LIGHT-BEAM-001`, `IF-LIGHT-BEAM-006`, `REQ-LIGHT-BEAM-010` | Integration / HIL test | `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-002`, `SCN-LIGHT-BEAM-004` |
| CH-SPEC-002-018 | SYS.2 / IF-ALC-004 | `SWC-BCM-LIGHT` shall publish `LowBeamTelltaleSts` over body CAN FD (ISO 11898-2, 500 kbit/s, 20 ms cycle `(illustrative)`) via `IF-BCM-LIGHT-004` and expose lighting DTCs, freeze frames and DIDs over UDS on CAN (ISO 14229-1 / ISO 15765) with services 0x19, 0x14, 0x22, 0x27; telltale acknowledgement timeout 200 ms `(illustrative)`. | Vehicle bus and service diagnostic contract. | QM / P1 | `REQ-IF-004`, `IF-BCM-LIGHT-004`, `REQ-BODY-EXT-028`, `REQ-BCM-LIGHT-006`, `REQ-012` | UDS conformance test / HIL | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-019 | SYS.1 / SF-ALC-001 | Safety Goal: avoid loss of low-beam visibility in darkness and avoid unintended low-beam activation when the function is not requested; ASIL A `(illustrative; body HARA pending)`. NXP public HARA example rates "light not available during night driving" as S3/E2/C2 with low beam ASIL B `(vendor background, not this item's allocation)`. | Item-level safety intent; low beam is safety-relevant at night. | ASIL A (illustrative) / P1 | `REQ-BODY-EXT-011`, `REQ-CN-003`, `REQ-BODY-SYS-027`, ISO 26262-3 | HARA / safety analysis | `SCN-BODY-EXT-012` |
| CH-SPEC-002-020 | SYS.2 / SF-ALC-002 | TSR: on invalid RLS data or loss of sensor/driver communication, the BCM shall reach the safe degraded state within FTTI `<= 500 ms` `(illustrative)` by defaulting to manual lighting, keeping position lamps ON in AUTO with low beam OFF (or maintaining a required substitute low beam/limp-home where R48 6.2.8.2 applies), and requesting fault indication. | Safe state is availability of required lighting or informed degradation, not blind all-lamps-OFF. | ASIL A (illustrative) / P1 | `REQ-005`, `REQ-BODY-SYS-027`, `REQ-BCM-LIGHT-004`, `REQ-LIGHT-BEAM-006` | Fault injection / FTA | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002`, `SCN-LIGHT-BEAM-004` |
| CH-SPEC-002-021 | SWE.1 / SF-ALC-003 | SSR: every safety-relevant RLS and lamp command frame shall be checked for CRC, rolling counter, data ID, range and plausibility; program-flow monitoring and memory partitioning shall isolate ASIL A `(illustrative)` logic from QM diagnostics and calibration. | ISO 26262-6/-9 E2E and freedom-from-interference practice. | ASIL A (illustrative) / P1 | `REQ-NF-003`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `SF-ALC-002` | SIL fault injection / inspection | `SCN-BCM-LIGHT-002`, `SCN-BODY-EXT-019` |
| CH-SPEC-002-022 | SWE.3 / SF-ALC-004 | The ambient filter and state-machine modules (`MOD-002`, `MOD-003`, `MOD-004`, `MOD-006`) shall qualify dark/bright transitions and fault flags with debounce counters, gate actuation on a dual-inverted safety enable, and report Dem events only after debounce. | Counter-based/time-based debounce and independent storage prevent single-point spurious actuation. | ASIL A (illustrative) / P1 | `MOD-002`, `MOD-003`, `MOD-004`, `MOD-006`, `REQ-BODY-EXT-028`, `REQ-008` | Unit test / module inspection | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-023 | SWE.4 / SF-ALC-005 | Code-level guards shall use statically allocated bounded loops, explicit initialisation, validation before `Rte_Write_*` actuation, dual-inverted enable comparison, LED open-load detection with retry ceiling, and `Dem_SetEventStatus()` failure reporting. | MISRA C:2025 / CERT C defensive pattern for safety-related units. | ASIL A (illustrative) / P1 | `REQ-NF-002`, `REQ-NF-003`, `REQ-011`, `MOD-006`, `MOD-010` | Static analysis / unit test | `SCN-BODY-EXT-018`, `SCN-BCM-LIGHT-002` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-024 | HWE.1 / HWE-ALC-001 | The rain/light sensor hardware shall provide ambient illuminance over LIN 2.2A with a defined invalid sentinel and fault-status pin/flag; TI OPT3001-Q1 is a vendor component-level ambient light sensor reference `(vendor claim; not a regulation)`. | Component-level source of the ambient signal. | QM with ASIL A (illustrative) input aspect / High | `REQ-IF-002`, `IF-BCM-LIGHT-003`, `SRC-015` in [SOURCES](../../docs/reality-check/SOURCES.md) | Bench sensor test / inspection | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-025 | HWE.2 / HWE-ALC-002 | The BCM shall provide LIN master and CAN FD transceivers, 9 V to 16 V supply supervision (ISO 16750-2 code C), a watchdog/MCU supervision path, and a hardware limp-home output line (`IF-LIGHT-BEAM-007`) to the lighting driver `(pin numbers and current limits are assumptions)`. | Physical layer and independent safe-state path. | ASIL A (illustrative) / High | `REQ-CN-002`, `REQ-BODY-EXT-026`, `IF-LIGHT-BEAM-007`, `REQ-NF-003` | Bench / EMC test | `SCN-BODY-EXT-017`, `SCN-LIGHT-BEAM-004` |
| CH-SPEC-002-026 | HWE.2 / HWE-ALC-003 | The lighting-driver power stage shall support per-channel current/voltage sense, open-load detection in OFF and ON states, short-to-ground/short-to-battery and overtemperature detection, PWM dimming and limp-home; onsemi NCV7755 and TI TIDA034 / SLVAG33 document such mechanisms and PWM freewheeling false-open-load caveats `(vendor claims)`. | LED open-load detection differs from halogen and requires qualification against PWM artefacts. | ASIL A (illustrative) / High | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-023`, `REQ-LIGHT-BEAM-003`, `REQ-LIGHT-BEAM-006`, `SRC-016`, `SRC-017`, `SRC-002` | Bench load/open-load test | `SCN-BODY-EXT-018`, `SCN-LIGHT-BEAM-003`, `SCN-LIGHT-BEAM-004` |
| CH-SPEC-002-027 | HWE.3 / HWE-ALC-004 | The LED lamp assemblies shall satisfy the applicable UN R149 road-illumination device requirements; voltage compensation across 9 V to 16 V and thermal derating shall protect the LED matrix without extinguishing unaffected channels `(intensity limits illustrative)`. | Device-level homologation and thermal survivability. | QM with ASIL A (illustrative) availability aspect / High | `REQ-BODY-EXT-013`, `REQ-LIGHT-BEAM-004`, `REQ-LIGHT-BEAM-009`, `REQ-011` | Photometric / thermal test | `SCN-BODY-EXT-018`, `SCN-LIGHT-BEAM-004` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-028 | SYS.1 / SYS1-ALC-002 | Vehicle-level degradation: on light-sensor invalid value or LIN/CAN/driver communication loss while AUTO is active, the feature shall fall back to manual switch lighting, indicate the fault to the driver, store a DTC, and resume AUTO only after validated recovery. | Required fault-injection and recovery behaviour of `SCN-BODY-EXT-012`. | ASIL A (illustrative) / P1 | `SCN-BODY-EXT-012`, `REQ-005`, `REQ-BODY-SYS-027`, `REQ-008` | HIL fault injection / vehicle test | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-019` |
| CH-SPEC-002-029 | SYS.2 / SYS2-ALC-001 | System allocation: `ECU-BODY-BCM` hosts `SWC-BCM-LIGHT` for sensor plausibility, hysteresis, arbitration, telltales and diagnostics; `ECU-BODY-LIGHT` hosts `SWC-LIGHT-BEAM` and `SWC-LIGHT-DIAG` for channel drive, voltage compensation, open-load/short detection and limp-home, connected by LIN 2.2A and CAN FD. | Splits decision and actuation across the two ECUs consistent with existing architecture. | ASIL A (illustrative) / P1 | `REQ-CN-002`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `SYS-003`, `ARCH-003` | Architecture inspection / integration test | `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-002` |
| CH-SPEC-002-030 | SYS.2 / SYS2-ALC-002 | Timing allocation `(illustrative)`: `<= 100 ms` sensor acquisition/debounce, `<= 10 ms` state evaluation, `<= 190 ms` LIN/CAN transport and lamp-driver turn-on, giving `<= 300 ms` end-to-end; BCM-to-driver command timeout 100 ms and RLS timeout 60 ms or 1 s depending on the variant timing baseline. | Decomposes the latency target across ECU boundaries. | ASIL A (illustrative) / P1 | `REQ-NF-001`, `REQ-IF-002`, `REQ-IF-003`, `SYS-002`, `SYS-006` | Timing analysis / HIL measurement | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-001` |
| CH-SPEC-002-031 | SYS.3 / SYS2-ALC-003 | HW/SW allocation: LIN/CAN transceivers, supply monitor, hardware limp-home line and LED power stages are hardware safety elements; Dem event storage, UDS handling and E2E checks are BSW/SWC elements; the hardware limp-home gate can keep low beam and position lamps available when the primary control path is lost. | Independent hardware path supports the degraded safe state. | ASIL A (illustrative) / P1 | `REQ-BODY-EXT-023`, `REQ-LIGHT-BEAM-006`, `IF-LIGHT-BEAM-007`, `SYS-005`, `ARCH-006` | FMEA / HIL fault injection | `SCN-BODY-EXT-018`, `SCN-LIGHT-BEAM-004` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-032 | SWE.1 / SWE1-ALC-001 | `SWC-BCM-LIGHT` software shall validate each RLS frame (CRC, counter, data ID, status, lux range, step and stuck checks), debounce darkness, default to manual lighting and report a Dem event within 500 ms `(illustrative)` on invalid data. | Software-level realisation of `REQ-BODY-EXT-011` fault injection. | ASIL A (illustrative) / P1 | `REQ-005`, `REQ-BCM-LIGHT-004`, `REQ-IF-002`, `SWE1-ALC-001`, `MOD-003` | SIL test / unit test | `SCN-BCM-LIGHT-002`, `SCN-BODY-EXT-012` |
| CH-SPEC-002-033 | SWE.1 / SWE1-ALC-002 | Software shall command low beam ON, request the low-beam telltale and transition DRL to position mode through the mapped outputs within the allocated cycle, and shall withdraw them with hysteresis and OFF delay when brightness persists. | Behavioural software decomposition of activation and deactivation. | QM with ASIL A (illustrative) timing relevance / P1 | `REQ-002`, `REQ-003`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-LIGHT-BEAM-002`, `MOD-004` | SIL / HIL test | `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-002` |
| CH-SPEC-002-034 | SWE.2 / SWE2-ALC-001 | AUTOSAR Classic architecture shall place `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM` above RTE/VFB with BSW Com, LinIf/CanIf, E2E, Dcm, Dem, NvM, WdgM and Os; runnables map to `BcmFast10ms`, `BcmBody20ms` and the driver 10 ms/20 ms cycles `(illustrative)`, with atomic per-cycle lamp requests. | Matches the existing BCM and lighting-driver SWC architecture. | ASIL A (illustrative) / P1 | `REQ-CN-002`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `ARCH-003`, `ARCH-004`, `MOD-004` | Integration test / architecture inspection | `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-001` |
| CH-SPEC-002-035 | SWE.3 / SWE3-ALC-001 | Module design shall define `MOD-002` ambient lux filter and hysteresis, `MOD-003` sensor fault classifier, `MOD-004` lighting mode state machine and `MOD-006` driver feedback and lamp fault monitor with static data structures, bounded loops, explicit return codes (`ALC_RET_OK`, `ALC_RET_INVALID_FRAME`, `ALC_RET_SENSOR_FAULT`, `ALC_RET_LAMP_FAULT`) and WCET/RAM budgets `(illustrative)`. | Detailed design contract for unit construction and verification. | ASIL A (illustrative) / P1 | `MOD-002`, `MOD-003`, `MOD-004`, `MOD-006`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004` | Unit test / design inspection | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-036 | SWE.3 / SWE3-ALC-002 | The state machine shall implement `Init`, `Off`, `AutoWait`, `AutoNight`, `HysteresisHold`, `FaultManual`, `DriverLimpHome` and `Goodbye` with guard conditions for READY/AUTO, debounced darkness, bright persistence, 5 s heal `(illustrative)`, manual switch override and low-voltage load shedding. | Prevents contradictory states and defines degraded recovery. | ASIL A (illustrative) / P1 | `REQ-008`, `REQ-009`, `REQ-010`, `REQ-BCM-LIGHT-003`, `MOD-004` | Unit test / state-transition coverage | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002`, `SCN-BODY-EXT-020` |
| CH-SPEC-002-037 | SWE.4 / SWE4-ALC-001 | Code-level implementation shall use static allocation, bounded loops, explicit initialisation, single-exit return paths where practical, dual-inverted storage for the low-beam safety enable, and E2E verification before `Rte_Write_*` actuation, conforming to MISRA C:2025 and CERT C. | Defensive coding rules for mixed-criticality safety software. | ASIL A (illustrative) / P1 | `REQ-NF-002`, `REQ-NF-003`, `NFR-002`, `MOD-010` | Static analysis / MISRA check / unit test | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| CH-SPEC-002-038 | SWE.4 / SWE4-ALC-002 | The lamp-fault code path shall qualify LED open-load flags with a retry ceiling and current threshold `(illustrative)`, de-energise only the affected channel, avoid PWM freewheeling false-open-load artefacts, and call `Dem_SetEventStatus()` for both failed and passed states. | Ensures diagnosed, serviceable and non-overreacting lamp fault handling. | ASIL A (illustrative) / P1 | `REQ-006`, `REQ-011`, `REQ-BODY-EXT-022`, `REQ-LIGHT-BEAM-010`, `MOD-006` | Unit test / HIL open-load injection | `SCN-BODY-EXT-018`, `SCN-LIGHT-BEAM-004` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-SPEC-002-039 | SYS.2 / SEC-ALC-001 | LIN and CAN FD lighting signals shall carry E2E freshness/integrity protection (rolling counter, CRC, data ID) and reject spoofed or replayed frames so that no unintended low-beam activation or extinguishing occurs; legacy unauthenticated CAN/LIN remains a documented residual risk. | TARA threat: spoofed sensor or lamp frames cause visibility or glare hazards. | Security / P1 | `REQ-NF-004`, `REQ-BODY-EXT-029`, `REQ-BODY-SYS-021`, `SEC-BCM-LIGHT-001` | Security negative test / inspection | `SCN-BODY-EXT-019`, `SCN-BCM-LIGHT-005` |
| CH-SPEC-002-040 | SWE.1 / SEC-ALC-002 | Diagnostic writes (0x2E), output overrides (0x2F) and lamp test routines (0x31) shall require an authenticated extended session (0x27 SecurityAccess or 0x29 SecureAccess where deployed), vehicle standstill and valid supply voltage; unauthorised requests shall receive a negative response. | Prevents service functions from disabling lighting in traffic. | Security / P1 | `REQ-BODY-EXT-028`, `REQ-BODY-EXT-029`, `REQ-BCM-LIGHT-009`, `REQ-013`, `SEC-BCM-LIGHT-001` | Security negative test | `SCN-BCM-LIGHT-005`, `SCN-BODY-EXT-019` |
| CH-SPEC-002-041 | SYS.2 / SEC-ALC-003 | Calibration and variant configuration (thresholds, debounce, tunnel timing, channel map) shall be CRC- and signature-verified with monotonic versioning; rejected or tampered blocks shall retain factory defaults, log a tamper event, and authenticated updates shall follow UN R156 / ISO 24089. | Protects safety-relevant thresholds and supports UN R155/R156 compliance. | Security / P2 | `REQ-013`, `REQ-CN-004`, `REQ-BODY-SYS-029`, `REQ-LIGHT-BEAM-009`, `ARCH-008`, `ARCH-010` | Tamper injection / inspection | `SCN-BCM-LIGHT-005`, `SCN-LIGHT-BEAM-006` |

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-002-042 | Functional and algorithmic chain record for auto light control, DOM -> SWE.4 | `REQ-BODY-EXT-011`; `SCN-BODY-EXT-012`; `REQ-001`..`REQ-008` | Chain trace review |
| SYS.1 | SYS1-ALC-001 | READY + AUTO + valid darkness -> low beam ON `<= 300 ms` `(illustrative; UN R48 Annex 13 ceiling 2 s)`, telltale ON, DRL to position. | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `REQ-001` | HIL timing / vehicle test |
| SYS.2 | SYS2-ALC-001 | Allocate decision to `ECU-BODY-BCM / SWC-BCM-LIGHT` and channel drive to `ECU-BODY-LIGHT / SWC-LIGHT-BEAM`; define E2E-protected LIN/CAN contracts. | `REQ-CN-002`, `SYS-003`, `ARCH-003`, `REQ-BCM-LIGHT-001` | Architecture inspection / integration test |
| SWE.1 | ALG-ALC-003 | Validate RLS CRC/counter/status/range/step/stuck, apply 1000/7000 lux hysteresis and ON debounce with documented variant discrepancy, fall back to manual default plus DTC on invalid data. | `REQ-005`, `REQ-IF-002`, `REQ-BCM-LIGHT-004`, `MOD-002` | SIL / HIL fault injection |
| SWE.3 | SWE3-ALC-001 | Implement `MOD-002`/`MOD-003`/`MOD-004` static filters, hysteresis state and mode arbitration with explicit return codes and dual-inverted enable. | `MOD-002`, `MOD-003`, `MOD-004`, `REQ-008` | Unit test / branch coverage |
| SWE.4 | SWE4-ALC-001 | Bounded static C implementation checks E2E and plausibility before `Rte_Write_P_LowBeamReq`, reports Dem failure on invalid sensor and calls `Dem_SetEventStatus()` on open load. | `REQ-NF-002`, `REQ-NF-003`, `MOD-006`, `MOD-010` | Static analysis / unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-SPEC-002-043 | ISO 26262 safety chain record for auto light control, Safety Goal -> code guard | ASIL A (illustrative) | `REQ-BODY-EXT-011`; `REQ-BODY-SYS-027`; `REQ-005` | Chain trace review / HARA |
| SYS.1 | SF-ALC-001 | Safety Goal: avoid loss of low-beam visibility in darkness and avoid unintended low-beam activation. | ASIL A (illustrative) | `REQ-BODY-EXT-011`, `REQ-CN-003` | HARA / safety review |
| SYS.2 | SF-ALC-002 | TSR: on invalid RLS or lost communication, enter manual fallback with position lamps ON, fault telltale and hardware limp-home where configured; DTC stored. | ASIL A (illustrative); FTTI `<= 500 ms` (illustrative) | `REQ-005`, `REQ-BODY-SYS-027`, `REQ-BCM-LIGHT-004`, `REQ-LIGHT-BEAM-006` | Fault injection / FTA |
| SWE.1 | SF-ALC-003 | SSR: E2E CRC/counter/data ID, range and plausibility checks, supervision timers, memory partitioning from QM. | ASIL A (illustrative) | `REQ-NF-003`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | SIL fault injection / inspection |
| SWE.3 | SF-ALC-004 | Module safety mechanism: debounce counters, fault classifier, dual-inverted low-beam enable and limp-home policy in `MOD-002`..`MOD-007`. | ASIL A (illustrative) | `MOD-003`, `MOD-004`, `MOD-007`, `REQ-008` | Unit test / module inspection |
| SWE.4 | SF-ALC-005 | Code-level guarded actuation: static allocation, bounded loop, plausibility gate, LED open-load retry ceiling and Dem reporting. | ASIL A (illustrative) | `REQ-011`, `REQ-BODY-EXT-022`, `MOD-006` | Static analysis / unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-002-044 | Non-functional and interface chain record for auto light control, latency -> Dem/UDS | (illustrative values) | `REQ-NF-001`..`REQ-NF-004`; `REQ-IF-001`..`REQ-IF-004` | Chain trace review / HIL |
| SYS.1 | NFR-ALC-001 | 99th percentile activation latency `<= 300 ms` `(illustrative)`; legal UN R48 Annex 13 ceiling 2 s. | `REQ-NF-001`, `REQ-BODY-EXT-011` | HIL timing measurement |
| SYS.2 | NFR-ALC-002 | 10 ms task, WCET `<= 5 ms`, stack `<= 4 KiB`, CPU `<= 30 %`, static allocation `(illustrative)`; LIN/CAN budgets 60 ms RLS, 50 ms switch, 100 ms driver path `(spec 002 illustrative)`. | `REQ-NF-002`, `REQ-NF-001`, `REQ-IF-001`..`REQ-IF-003` | WCET analysis / timing test |
| SWE.1 | IF-ALC-001 | RLS LIN 2.2A frame format with lux range, invalid sentinel, status, counter and CRC; documented alternative 1 s timeout / 300 ms qualification in `IF-BCM-LIGHT-003`. | `REQ-IF-002`, `IF-BCM-LIGHT-003`, `SYS-002` | Restbus / conformance test |
| SWE.3 | IF-ALC-003 | BCM-to-driver `BcmLampModeReq` / `BcmAutoLightReq` E2E cycle and feedback mapping to `LampStateReport` / `LampChFeedback`; atomic lamp request per cycle. | `REQ-IF-003`, `IF-LIGHT-BEAM-001`, `IF-LIGHT-BEAM-006`, `MOD-005` | Integration test |
| SWE.4 | SWE4-ALC-002 | Bounded Dem reporting and open-load qualification code with current threshold `(illustrative)`, retry limit 3 `(illustrative)` and no dynamic allocation. | `REQ-012`, `REQ-BODY-EXT-022`, `MOD-006`, `MOD-008` | Static analysis / unit test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-002-045 | Hardware and domain chain record for auto light control, DOM -> HWE.3 | `REQ-BODY-EXT-011`; `REQ-CN-002`; `REQ-BODY-EXT-022` | Chain trace review / bench test |
| DOM | DOM-ALC-001 | UN R48 Annex 13 installation timing, R148/R149/R150/R121 scope, 300 ms illustrative OEM target. | `REQ-BODY-EXT-011`, `REQ-CN-001` | Regulatory review |
| SYS.1 | SYS1-ALC-001 | Vehicle READY + AUTO + darkness -> low beam ON, telltale ON, DRL to position. | `SCN-BODY-EXT-012`, `REQ-001` | HIL / vehicle test |
| SYS.2 | SYS2-ALC-003 | Hardware limp-home gate, RLS LIN master, CAN FD telltale bus and BSW Dem/UDS allocation. | `REQ-BODY-EXT-023`, `IF-LIGHT-BEAM-007`, `SYS-005`, `ARCH-006` | FMEA / HIL fault injection |
| HWE.1 | HWE-ALC-001 | Ambient light sensor component (TI OPT3001-Q1 vendor reference) and LIN slave interface. | `REQ-IF-002`, `SRC-015` | Bench sensor test |
| HWE.2 | HWE-ALC-002 | BCM LIN/CAN transceivers, 9 V to 16 V supply monitor, watchdog and limp-home line. | `REQ-CN-002`, `REQ-BODY-EXT-026`, `IF-LIGHT-BEAM-007` | Bench / EMC test |
| HWE.3 | HWE-ALC-004 | LED driver power stage with open-load/short/thermal diagnostics, voltage compensation and UN R149 lamp device compliance. | `REQ-BODY-EXT-022`, `REQ-LIGHT-BEAM-004`, `REQ-LIGHT-BEAM-006`, `SRC-016` | Photometric / open-load bench test |

## Vehicle-to-Stack Context Diagram

Traces `DOM-ALC-001`, `SYS1-ALC-001`, `SYS2-ALC-001`, `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012` from vehicle intent to code-level guards.

```mermaid
flowchart TD
    V["Vehicle / Driver: READY and AUTO switch"] --> DOM["Body Domain: REQ-BODY-EXT-011 and SCN-BODY-EXT-012"]
    DOM --> SYS1["SYS.1: low beam ON <= 300 ms target, telltale ON, DRL to position"]
    SYS1 --> BCM["ECU-BODY-BCM / SWC-BCM-LIGHT"]
    SYS1 --> DRV["ECU-BODY-LIGHT / SWC-LIGHT-BEAM"]
    BCM --> SWE["SWE.1 / SWE.2: RTE ports, E2E, plausibility, arbitration"]
    DRV --> SWE
    SWE --> MOD["SWE.3: MOD-002 filter, MOD-003 fault classifier, MOD-004 state, MOD-006 lamp monitor"]
    MOD --> CODE["SWE.4: static guards, dual-inverted enable, Dem_SetEventStatus"]
```

## System Architecture Diagram

Traces `SYS2-ALC-001`, `SYS2-ALC-003`, `HWE-ALC-001`..`HWE-ALC-004`, `IF-ALC-001`..`IF-ALC-004` and `REQ-CN-002`; includes rain/light sensor, BCM, lighting driver, LED matrix and the safe-state/hardware limp-home path.

```mermaid
flowchart LR
    RLS["Rain / Light Sensor: LIN 2.2A ambient lux and status"] -->|"IF-BCM-LIGHT-003"| BCM["ECU-BODY-BCM: SWC-BCM-LIGHT, Dem, NvM"]
    SW["Light Switch: hardwired or steering-column LIN"] -->|"IF-BCM-LIGHT-006"| BCM
    GW["Gateway / Power Mode: CAN FD READY, speed"] -->|"IF-BCM-LIGHT-007"| BCM
    BCM -->|"IF-BCM-LIGHT-001 / BcmLampModeReq"| LD["ECU-BODY-LIGHT: SWC-LIGHT-BEAM and SWC-LIGHT-DIAG"]
    BCM -->|"IF-BCM-LIGHT-004 / CAN FD"| CL["Instrument Cluster: low beam and fault telltale"]
    LD -->|"IF-BCM-LIGHT-002 / LampStateReport"| BCM
    LD --> MATRIX["LED Matrix and Power Stages: low beam, DRL, position"]
    BCM -->|"IF-LIGHT-BEAM-007 hardware limp-home line"| SAFE["Safe State Path: limp-home low beam and position"]
    SAFE --> MATRIX
    SUP["9 V to 16 V Supply and Watchdog"] --> BCM
    SUP --> LD
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-ALC-001`, `ALG-ALC-003`, `REQ-004`, `REQ-005` and `REQ-BCM-LIGHT-001`/`-002`/`-004`; shows E2E/plausibility gates, ambient hysteresis and the manual-default + DTC safe-state branch.

```mermaid
flowchart TD
    START["10 ms cycle: READY and AUTO and valid supply"] --> RX["Read RLS LIN frame"]
    RX --> E2E{"CRC, counter, data ID, status OK"}
    E2E -->|no| FAULT["Manual default: AUTO -> position only, low beam OFF, telltale fault"]
    FAULT --> DTC["Dem failure B1145 illustrative, latch DTC"]
    E2E -->|yes| PL{"Range, step, stuck plausibility OK"}
    PL -->|no| FAULT
    PL -->|yes| HYST{"Hysteresis: dark below 1000 lux, bright above 7000 lux"}
    HYST -->|dark for debounce| CMD["Command low beam ON within 300 ms illustrative target"]
    HYST -->|bright for 5 s to 300 s OFF delay| OFF["Withdraw low beam, restore DRL"]
    HYST -->|between 1000 and 7000 lux| HOLD["Hold previous lamp state"]
    CMD --> DRL["DRL -> position mode, telltale ON"]
    DRL --> OLD{"Driver open load or short detected"}
    OLD -->|qualified after retry limit| LIMP["De-energise affected channel, limp-home, Dem event"]
    OLD -->|healthy| DONE["LampStateReport confirms applied state"]
```

## Interaction Sequence Diagram

Traces `SCN-BODY-EXT-012`, `REQ-001`, `REQ-005`, `REQ-BCM-LIGHT-001`/`-004`, `IF-ALC-001`..`IF-ALC-004` and the light-sensor invalid fault injection with manual fallback, DTC storage and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant RLS as Rain/Light Sensor LIN
    participant BCM as SWC-BCM-LIGHT in BCM
    participant RTE as RTE and Dem
    participant LD as SWC-LIGHT-BEAM in Driver ECU
    participant CL as Instrument Cluster
    DRV->>BCM: READY and light switch AUTO
    RLS->>BCM: Valid ambient lux below 1000 lx plus CRC and counter
    BCM->>BCM: Plausibility, debounce and hysteresis check
    BCM->>RTE: Rte_Write_P_LowBeamReq true
    RTE->>LD: BcmLampModeReq with E2E protection
    LD-->>BCM: LampStateReport low beam ON and DRL to position
    BCM->>CL: IF-BCM-LIGHT-004 low beam telltale ON
    RLS->>BCM: Fault injection invalid status or out-of-range lux
    BCM->>BCM: Reject sample and enter FaultManual within 500 ms illustrative
    BCM->>RTE: Dem_SetEventStatus RLS invalid failed
    BCM->>LD: Manual fallback request position ON and low beam OFF
    BCM->>CL: AUTO unavailable and lamp failure telltale
    RLS->>BCM: Valid lux and status stable for 5 s illustrative
    BCM->>RTE: Dem_SetEventStatus RLS invalid passed
    BCM->>LD: Resume automatic low beam request after heal
    BCM->>CL: Low beam telltale ON and fault indication cleared
```

## SWC and Software Architecture Diagram

Traces `SWE2-ALC-001`, `REQ-CN-002`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `ARCH-003`..`ARCH-006` and `MOD-001`..`MOD-011` across AUTOSAR Classic layers, RTE/VFB, runnables and BSW services.

```mermaid
flowchart TD
    subgraph BCM_APP["ECU-BODY-BCM Application Layer"]
        LIGHT["SWC-BCM-LIGHT: Rlc_MainFunction10ms and Rlc_Mode20ms"]
        PWR["SWC-BCM-PWR: power mode"]
        DIAG["SWC-BCM-DIAG: UDS and secure access"]
        WIPER["SWC-BCM-WIPER: shared RLS frame"]
    end
    subgraph BCM_RTE["AUTOSAR Classic RTE and VFB"]
        RTE1["RTE ports: P-RlsAmbient, P-LgtSwitch, P-ExtLampReq, P-TelltaleReq, P-LampFailure"]
    end
    subgraph BCM_BSW["BSW and MCAL"]
        BSW1["Com, LinIf, CanIf, E2E, Dcm, Dem, NvM, WdgM, Os, IoHwAb"]
        MCAL1["LIN and CAN FD drivers, ADC, PWM, digital I/O"]
    end
    subgraph LD_APP["ECU-BODY-LIGHT Application Layer"]
        BEAM["SWC-LIGHT-BEAM: lamp mode, soft-start, limp-home"]
        LDIAG["SWC-LIGHT-DIAG: open load, short and thermal"]
    end
    subgraph LD_RTE["Driver RTE and CDD"]
        RTE2["RTE ports: P-BcmLampModeReq, P-LampChFeedback, P-LampChCtrl"]
        CDD["Lighting Control CDD and LED matrix power stages"]
    end
    LIGHT --> RTE1
    PWR --> RTE1
    DIAG --> RTE1
    WIPER --> RTE1
    RTE1 --> BSW1 --> MCAL1
    BSW1 -->|"LIN / CAN FD with E2E"| RTE2
    BEAM --> RTE2
    LDIAG --> RTE2
    RTE2 --> CDD
```

## State Flow and State Machine

Traces `SWE3-ALC-002`, `REQ-008`, `REQ-009`, `REQ-010`, `REQ-BCM-LIGHT-001`..`-004` and `MOD-004`; covers operational, hysteresis, degraded, limp-home and recovery states.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Off: init complete and outputs safe
    Off --> AutoWait: READY and switch AUTO and RLS valid
    Off --> Position: switch POS
    Off --> LowBeamManual: switch LOW
    AutoWait --> AutoNight: dark debounced
    AutoWait --> FaultManual: RLS invalid or LIN timeout
    AutoNight --> HysteresisHold: lux between 1000 and 7000
    HysteresisHold --> AutoNight: dark persists
    HysteresisHold --> AutoWait: bright persists 5 s to 300 s
    AutoNight --> FaultManual: sensor invalid or driver comm loss
    AutoNight --> DriverLimpHome: driver open load or thermal fault
    FaultManual --> AutoWait: valid frames and health for 5 s
    FaultManual --> Position: switch POS while fault active
    FaultManual --> LowBeamManual: switch LOW while fault active
    DriverLimpHome --> FaultManual: fault reported to BCM and DTC stored
    DriverLimpHome --> AutoNight: channel healthy and fresh command
    AutoNight --> Goodbye: READY released and goodbye enabled
    AutoWait --> Off: switch OFF or READY released
    LowBeamManual --> Off: switch OFF or READY released
    Goodbye --> Off: fade timer expired
```

## Module Design and Code-Level Design

**SWE.3 module contract** (traces `SWE3-ALC-001`, `MOD-002`, `MOD-003`, `MOD-004`, `MOD-006`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`):

| Module / Runnable | Task and period `(illustrative)` | Ports (AUTOSAR RTE) | Internal data structures | Error handling / return codes | Budget `(illustrative)` |
|---|---|---|---|---|---|
| `MOD-002` Ambient Lux Filter and Hysteresis / `Rlc_Ambient10ms` | `BcmFast10ms`, 10 ms | `Rte_Read_P_RlsAmbient`, `Rte_Read_P_PowerMode`, `Rte_Write_P_AmbientState` | `darkDebounceCnt`, `brightTimer`, `tunnelTimer`, `lastValidLux`, `stuckCnt` | `ALC_RET_OK`, `ALC_RET_INVALID_FRAME`; invalid sample resets debounce | WCET `<= 0.3 ms`, RAM `<= 320 B` |
| `MOD-003` Sensor Fault Classifier / `Rlc_SensorFault10ms` | `BcmFast10ms`, 10 ms | `Rte_Read_P_RlsAmbient`, `Rte_Call_Dem_SetEventStatus` | `lastCounter`, `faultMask`, `healTimer` | Range, `0xFFFF` sentinel, step `> 100000 lux`, stuck and CRC/counter gates; `ALC_RET_SENSOR_FAULT` | WCET `<= 0.3 ms`, RAM `<= 256 B` |
| `MOD-004` Lighting Mode State Machine / `Rlc_Mode20ms` | `BcmBody20ms`, 20 ms | `Rte_Read_P_LgtSwitch`, `Rte_Read_P_AmbientState`, `Rte_Read_P_FaultMask`, `Rte_Write_P_LowBeamReq`, `Rte_Write_P_DrlModeReq`, `Rte_Write_P_TelltaleReq` | `lightingMode`, dual-inverted `lowBeamEnable` / `lowBeamEnableInv`, `healTimer` | Manual precedence, 5 s heal gate, atomic per-cycle output update | WCET `<= 0.8 ms`, RAM `<= 192 B` |
| `MOD-006` Driver Feedback and Lamp Fault Monitor / `Rlc_LampMonitor20ms` | `BcmBody20ms`, 20 ms | `Rte_Read_P_LampFeedback`, `Rte_Call_Dem_SetEventStatus`, `Rte_Write_P_LampFailure` | `oldRetryCnt[ALC_CH_MAX]`, `lampFaultMask`, `cooldownTimer` | Open-load/short/overtemperature qualification, retry ceiling 3, `ALC_RET_LAMP_FAULT` | WCET `<= 0.5 ms`, RAM `<= 320 B` |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; thresholds, constants and DTC/event symbols are assumptions until calibrated and mapped to the OEM diagnostic specification):** includes sensor plausibility, LED open-load detection, dual-inverted safety storage and Dem reporting.

```c
#include <stdint.h>
#include <stdbool.h>

#define ALC_LUX_INVALID          0xFFFFU
#define ALC_LUX_MAX              200000U
#define ALC_LUX_DARK             1000U
#define ALC_LUX_BRIGHT           7000U
#define ALC_STEP_MAX             100000U
#define ALC_STUCK_LIMIT          50U         /* illustrative */
#define ALC_DEBOUNCE_TICKS       10U         /* 100 ms at 10 ms (spec 002 illustrative) */
#define ALC_OLD_RETRY_MAX        3U          /* illustrative */
#define ALC_MIN_LED_CURRENT_MA   25U         /* illustrative */
#define ALC_CRC_DATA_ID          0x2AU       /* illustrative */
#define ALC_ENABLE_OK            0x5A3CU
#define ALC_ENABLE_INV           0xA5C3U

#define DEM_ALC_RLS_INVALID      0U          /* illustrative Dem event id -> B1145 */
#define DEM_ALC_LB_OPEN_LOAD     1U          /* illustrative Dem event id -> B1105 */
#define DEM_EVENT_STATUS_PASSED  0x00U
#define DEM_EVENT_STATUS_FAILED  0x01U

typedef enum
{
    ALC_RET_OK = 0,
    ALC_RET_INVALID_FRAME,
    ALC_RET_SENSOR_FAULT,
    ALC_RET_LAMP_FAULT
} Alc_ReturnType;

typedef struct
{
    uint16_t luxRaw;
    uint8_t  sensorStatus;
    uint8_t  counter;
    uint8_t  crc;
} Alc_RlsFrameType;

typedef struct
{
    uint16_t lowBeamEnable;
    uint16_t lowBeamEnableInv;
    uint16_t darkDebounceCnt;
    uint16_t stuckCnt;
    uint16_t oldRetryCnt;
    uint16_t lastValidLux;
    uint8_t  lastCounter;
    bool     darkState;
    bool     manualFallback;
} Alc_StateType;

/* Static allocation only; explicit initialization; dual-inverted safety enable. */
static Alc_StateType alc_state =
{
    ALC_ENABLE_INV, ALC_ENABLE_OK, 0U, 0U, 0U, 0U, 0U, false, true
};

extern void Dem_SetEventStatus(uint16_t eventId, uint8_t status);
extern void Rte_Write_P_LowBeamReq(bool lowBeamReq);

static uint8_t Alc_Crc8(const uint8_t *payload, uint8_t len)
{
    uint8_t crc = 0x00U;
    uint8_t idx = 0U;

    for (idx = 0U; idx < len; idx++)
    {
        crc ^= payload[idx];
    }
    return crc;
}

static bool Alc_FrameCrcOk(const Alc_RlsFrameType *frame)
{
    uint8_t payload[5];
    bool ok = false;

    payload[0] = (uint8_t)(frame->luxRaw & 0xFFU);
    payload[1] = (uint8_t)((frame->luxRaw >> 8) & 0xFFU);
    payload[2] = frame->sensorStatus;
    payload[3] = frame->counter;
    payload[4] = ALC_CRC_DATA_ID;

    if (Alc_Crc8(payload, 5U) == frame->crc)
    {
        ok = true;
    }
    return ok;
}

static bool Alc_SensorPlausible(const Alc_RlsFrameType *frame)
{
    uint16_t delta = 0U;
    bool plausible = false;

    if ((frame->sensorStatus == 0U) &&
        (frame->luxRaw != ALC_LUX_INVALID) &&
        (frame->luxRaw <= ALC_LUX_MAX) &&
        (frame->counter != alc_state.lastCounter) &&
        (Alc_FrameCrcOk(frame)))
    {
        if (frame->luxRaw >= alc_state.lastValidLux)
        {
            delta = (uint16_t)(frame->luxRaw - alc_state.lastValidLux);
        }
        else
        {
            delta = (uint16_t)(alc_state.lastValidLux - frame->luxRaw);
        }

        if ((delta <= ALC_STEP_MAX) && (alc_state.stuckCnt < ALC_STUCK_LIMIT))
        {
            plausible = true;
        }
    }
    return plausible;
}

static void Alc_SetLowBeamEnable(bool enable)
{
    if (enable)
    {
        alc_state.lowBeamEnable = ALC_ENABLE_OK;
        alc_state.lowBeamEnableInv = ALC_ENABLE_INV;
    }
    else
    {
        alc_state.lowBeamEnable = ALC_ENABLE_INV;
        alc_state.lowBeamEnableInv = ALC_ENABLE_OK;
    }
}

Alc_ReturnType Alc_MainFunction(const Alc_RlsFrameType *frame,
                                uint16_t ledCurrentmA,
                                bool lampCmdActive,
                                bool openLoadDetected)
{
    Alc_ReturnType ret = ALC_RET_OK;

    if ((frame == NULL) || (!Alc_SensorPlausible(frame)))
    {
        alc_state.manualFallback = true;
        alc_state.darkDebounceCnt = 0U;
        alc_state.stuckCnt = 0U;
        Alc_SetLowBeamEnable(false);
        Dem_SetEventStatus(DEM_ALC_RLS_INVALID, DEM_EVENT_STATUS_FAILED);
        ret = ALC_RET_SENSOR_FAULT;
    }
    else
    {
        alc_state.lastCounter = frame->counter;
        if ((alc_state.manualFallback) && (!alc_state.darkState))
        {
            alc_state.stuckCnt = 0U;
        }
        else
        {
            if (frame->luxRaw == alc_state.lastValidLux)
            {
                if (alc_state.stuckCnt < ALC_STUCK_LIMIT)
                {
                    alc_state.stuckCnt++;
                }
            }
            else
            {
                alc_state.stuckCnt = 0U;
            }
            alc_state.lastValidLux = frame->luxRaw;
        }

        if (!alc_state.manualFallback)
        {
            if (frame->luxRaw < ALC_LUX_DARK)
            {
                if (alc_state.darkDebounceCnt < ALC_DEBOUNCE_TICKS)
                {
                    alc_state.darkDebounceCnt++;
                }
                if (alc_state.darkDebounceCnt >= ALC_DEBOUNCE_TICKS)
                {
                    alc_state.darkState = true;
                }
            }
            else if (frame->luxRaw > ALC_LUX_BRIGHT)
            {
                /* OFF delay 5 s to 300 s per UN R48 Annex 13 is supervised by MOD-002. */
                alc_state.darkState = false;
                alc_state.darkDebounceCnt = 0U;
            }
            else
            {
                /* Hysteresis band 1000 lux to 7000 lux: hold previous state. */
            }
        }

        if ((openLoadDetected) && (lampCmdActive))
        {
            if (alc_state.oldRetryCnt < ALC_OLD_RETRY_MAX)
            {
                alc_state.oldRetryCnt++;
            }
            else
            {
                Dem_SetEventStatus(DEM_ALC_LB_OPEN_LOAD, DEM_EVENT_STATUS_FAILED);
                ret = ALC_RET_LAMP_FAULT;
            }
        }
        else
        {
            alc_state.oldRetryCnt = 0U;
            Dem_SetEventStatus(DEM_ALC_LB_OPEN_LOAD, DEM_EVENT_STATUS_PASSED);
        }

        if ((alc_state.darkState) &&
            (!alc_state.manualFallback) &&
            (ret == ALC_RET_OK) &&
            (ledCurrentmA >= ALC_MIN_LED_CURRENT_MA))
        {
            Alc_SetLowBeamEnable(true);
        }
        else
        {
            Alc_SetLowBeamEnable(false);
        }
        Dem_SetEventStatus(DEM_ALC_RLS_INVALID, DEM_EVENT_STATUS_PASSED);
    }

    /* Actuate only when dual-inverted safety storage agrees. */
    if ((alc_state.lowBeamEnable == ALC_ENABLE_OK) &&
        (alc_state.lowBeamEnableInv == ALC_ENABLE_INV))
    {
        Rte_Write_P_LowBeamReq(true);
    }
    else
    {
        Rte_Write_P_LowBeamReq(false);
    }
    return ret;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UN R48 Annex 13: automatic dipped beam ON within no more than 2 s below 1000 lux; OFF after more than 5 s and no more than 300 s above 7000 lux; manufacturer discretion between thresholds. | [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE R48 Rev.13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) | Standard / Verified |
| No regulation mandates a 300 ms auto-light transition or a universal lux threshold; R48 is installation, R148 is light signalling devices, R149 is road illumination devices, R150 is retro-reflective devices, R121 is controls and tell-tales. | [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md); [UNECE addenda R141-160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160); [UNECE R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) | Verified / Standard |
| Timing discrepancy: 300 ms illustrative target vs 1 s RLS timeout and 300 ms / 3-sample qualification in `SWC-BCM-LIGHT` vs 60 ms RLS timeout and 100 ms debounce in spec 002 vs 1 s debounce in `SCN-BODY-EXT-012`. | [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md); [spec 002 requirements](v-model/requirements.md); [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md); [Reality Check Report section 4.3](../../docs/reality-check/REALITY_CHECK_REPORT.md) | (illustrative; open reconciliation, no regulatory mandate) |
| LED open-load detection is harder than halogen and PWM freewheeling can cause false open-load indications; smart drivers report open-load/OFF or ON, short and overtemperature. | [TI SLVAG33](https://www.ti.com/lit/pdf/slvag33); [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf); [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) | Vendor claim |
| DTC identifiers `B1145`, `B1A00`, `B1105`, `B1150` and UDS service set are illustrative placeholders, not an OEM diagnostic specification; `U0140` is a receiver-side lost-communication code. | [exterior lighting diagnostics](../../book/02-domains/body/03-functions/exterior-lighting.md); [spec 002 requirements](v-model/requirements.md); [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | (illustrative) / Verified |
| ASIL A for ALC and QM for convenience/diagnostics are provisional; an NXP public lighting HARA example uses S3/E2/C2 and ASIL B for low beam as vendor background only. | [exterior lighting safety](../../book/02-domains/body/03-functions/exterior-lighting.md); [ISO 26262-3](https://www.iso.org/standard/68385.html) | (assumption) / Vendor claim |
| 9 V to 16 V supply envelope is ISO 16750-2:2023 code C; -40 degC to +85 degC is an illustrative climatic class. | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) | Standard / (illustrative) |
| AUTOSAR Classic layers, RTE, Com, Dem, Dcm, NvM, WdgM and E2E protection are normative platform mechanisms. | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [AUTOSAR PRS E2E R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); [AUTOSAR SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Standard |

## References
1. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard; SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4).
2. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
3. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
4. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard).
5. [MISRA C:2025](https://www.misra.org.uk/) and [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard).
6. [UNECE R48 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60), [UNECE R148/R149/R150/R155/R156 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), [EUR-Lex 2026/2595 R48 Annex 13](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), [UNECE R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) - accessed 2026-12-25 (Standard / Verified via archive capture where live host blocked).
7. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR PRS E2E R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard).
8. [ISO 14229-1](https://www.iso.org/standard/72439.html), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25 (Standard).
9. [TI OPT3001-Q1](https://www.ti.com/product/OPT3001-Q1), [TI SLVAG33](https://www.ti.com/lit/pdf/slvag33), [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) - accessed 2026-12-25 (Vendor claim; component-level evidence, not regulatory).
10. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html), [UN R10 / EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng) - accessed 2026-12-25 (Standard).
11. Repository anchors: [decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md), [SOURCES](../../docs/reality-check/SOURCES.md), [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), [SWC-LIGHT-BEAM](../../ecus/lighting-driver/swcs/SWC-LIGHT-BEAM.md), [spec 002](spec.md), [V-Model requirements](v-model/requirements.md), [system design](v-model/system-design.md), [architecture design](v-model/architecture-design.md), [module design](v-model/module-design.md) - accessed 2026-12-26 (Verified repository baseline; numeric timing and DTC values marked (illustrative)).

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [Level-chain template](../../templates/level-chain-template.md) | [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md)*
