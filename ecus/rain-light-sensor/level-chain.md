# Level Chain - ECU-BODY-RLS Optical Rain and Light Sensor (Body / ECU)

**Status:** Draft (illustrative engineering baseline; confirm ASIL, FTTI, DTC and timing against OEM HARA, SOTIF, windscreen optics and frozen RLS timing specification)  
**Owner:** Body domain / rain-light sensor ECU engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**ECU / SWCs:** `ECU-BODY-RLS` with `SWC-RLS-SENSE`, `SWC-RLS-DIAG`  
**Canonical anchors:** `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-038`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `REQ-BODY-SYS-*`, `IF-BCM-LIGHT-003`, `IF-BCM-WIPER-003`, `REQ-RLS-SENSE-001..010`, `REQ-RLS-DIAG-001..009`, spec 002 `FR-001`..`FR-012`, `REQ-IF-002`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229; ISO 17987; UN R48 Annex 13). Sources accessed 2026-12-25/26.

## Scope, Assumptions and Chain Record Index

ECU-BODY-RLS is the windscreen-mounted optical sensor ECU that supplies qualified ambient illuminance, rain intensity, validity and sensor status over the shared LIN-RLS sub-bus to the BCM. It owns measurement, plausibility, contamination detection, integrity-protected reporting, diagnostic event reporting and its invalid sentinel; the BCM owns automatic low-beam arbitration, wiper mode decisions and the resulting fallback actuation (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-037`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`). The interim safety baseline is QM for automatic light sensor input (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`), ASIL A (provisional HARA assumption) for rain-sensing auto-wiping sensor input (`REQ-BODY-WIP-002`), and QM for communication supervision fallback (`REQ-BODY-WIP-006`); a component-level vendor claim for ASIL-B diagnostics and ASIL-A rain channels does not constitute a system ASIL allocation. Non-goals are lamp/wiper actuation, telltale rendering, BCM-side DTC storage for class I/II responders, and BCM timing arbitration.

All numeric values, ASIL assignments, FTTI, DTC numbers, current limits, WCET and memory budgets are marked `(illustrative)` or `(assumption)` unless directly cited from a standard or public datasheet listed in `## References`. **Open calibration item (documented, not resolved):** the BCM baseline (`SWC-BCM-LIGHT`, `IF-BCM-LIGHT-003`, `IF-BCM-WIPER-003`, `REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`, `SCN-BODY-EXT-012`) uses a 100 ms RLS cycle, 1 s frame-age timeout, 300 ms / 3-sample darkness qualification or 1 s debounce, 1 s invalid time and 3 s resume; spec 002 (`REQ-IF-002`, `FR-003`, `FR-004`, `FR-005`, `FR-007`) uses a 20 ms cycle, 60 ms timeout, 100 ms debounce, 500 ms sensor-fault fallback and 5 s heal. All are illustrative and recorded as competing alternatives in [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md); this chain preserves both profiles and does not declare either regulatory.

| Chain record ID | Scope / table | Primary canonical trace |
|---|---|---|
| CH-RLS-001 | Domain Requirements (DOM) | REQ-BODY-EXT-011, REQ-BODY-WIP-002, REQ-BODY-SYS-005 |
| CH-RLS-002 | Functional and Algorithmic Requirements (FR / ALG) | REQ-RLS-SENSE-001, REQ-RLS-SENSE-004, REQ-RLS-DIAG-002 |
| CH-RLS-003 | Non-Functional Requirements (NFR) | REQ-BODY-SYS-005, REQ-BODY-SYS-020, REQ-RLS-SENSE-009 |
| CH-RLS-004 | Interface Requirements (IF) | IF-BCM-LIGHT-003, IF-BCM-WIPER-003, spec 002 REQ-IF-002 |
| CH-RLS-005 | Safety Requirements (ISO 26262) | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-021 |
| CH-RLS-006 | Hardware Requirements (HWE) | REQ-BODY-SYS-006, REQ-BODY-SYS-010, REQ-RLS-DIAG-001 |
| CH-RLS-007 | System-Level Requirements (SYS.1 / SYS.2 / SYS.3) | REQ-BODY-EXT-011, REQ-BODY-EXT-037, REQ-BODY-WIP-002, REQ-BODY-WIP-006 |
| CH-RLS-008 | Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4) | REQ-RLS-SENSE-001..010, REQ-RLS-DIAG-001..009 |
| CH-RLS-009 | Security Requirements (ISO/SAE 21434) | REQ-BODY-SYS-014, REQ-BODY-SYS-018, spec 002 FR-012 |
| CH-RLS-010 | Functional / Algorithmic Chain (light and rain paths) | REQ-RLS-SENSE-001..007, REQ-RLS-DIAG-004 |
| CH-RLS-011 | Safety Chain (ISO 26262) | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020, REQ-BODY-SYS-021 |
| CH-RLS-012 | Non-Functional / Interface Chain | IF-BCM-LIGHT-003, IF-BCM-WIPER-003, spec 002 REQ-IF-002 |
| CH-RLS-013 | Hardware and Domain Chain | REQ-BODY-EXT-011, REQ-BODY-WIP-002, REQ-BODY-SYS-006, REQ-BODY-SYS-010 |

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-RLS-001 | DOM | The sensor shall deliver ambient illuminance and windscreen wetting information enabling the BCM to meet UN R48 Annex 13 automatic dipped-beam limits: ON within no more than 2 s below 1000 lux, OFF after more than 5 s and no more than 300 s above 7000 lux, with manufacturer discretion between thresholds (Standard, accessed 2026-12-25) | Legal installation envelope for automatic low beam | QM / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036; SCN-BODY-EXT-011, SCN-BODY-EXT-012 | Vehicle light-chamber and tunnel test, HIL restbus | SCN-BODY-EXT-011, SCN-BODY-EXT-012, SCN-RLS-SENSE-001 |
| DOM-RLS-002 | DOM | The sensor shall deliver rain intensity enabling intermittent wiping whose dwell decreases with rain intensity and sensitivity while holding the designated halting position, per Regulation (EU) 2021/535 Annex IV point 1.2 (Standard) and `REQ-BODY-WIP-002` | Visibility and EU definition of intermittent wiping | A (provisional assumption) / High | REQ-BODY-WIP-002, REQ-BODY-WIP-006; SCN-BODY-WIP-002, SCN-BODY-WIP-003 | HIL rain sweep, vehicle rain test | SCN-BODY-WIP-002, SCN-BODY-WIP-003, SCN-RLS-SENSE-003 |
| DOM-RLS-003 | DOM | Body power and network policy shall bound RLS quiescent current (<= 100 uA at 12 V and 23 degC, illustrative) and coordinate LIN go-to-sleep/wake with the BCM as LIN master on LIN-RLS, while operating over 9-16 V (ISO 16750-2:2023 code C, Standard) and -40 to +85 degC (illustrative class) | Battery protection, deterministic LIN sleep and electrical robustness | QM / High | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-005, REQ-BODY-SYS-006, REQ-BODY-SYS-023; [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) | Bench sleep-current and HIL sleep/wake test | SCN-RLS-SENSE-005, SCN-BODY-EXT-020 |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-RLS-001 | SWE.1 / SWE.3 | SENSE shall synchronously demodulate modulated IR rain reflection against a tracked dry reference and linearise wide-angle ambient photodiode readings to lux (0..200000 lux, 1 lux resolution, illustrative) with dark-offset, temperature and glass attenuation compensation and median/exponential filtering, rejecting saturated or out-of-range ADC samples | Sunlight rejection and trustworthy lux/rain measurands; vendor principles in Hella and Melexis sources (accessed 2026-12-25) | QM to A (provisional) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-WIP-002; REQ-RLS-SENSE-001, REQ-RLS-SENSE-002, REQ-RLS-SENSE-003; spec 002 REQ-IF-002 | Bench lux/wetting sweep, unit test | SCN-RLS-SENSE-001, SCN-RLS-SENSE-003 |
| ALG-RLS-002 | SWE.1 / SWE.3 | SENSE shall apply counter-based debounce to wet/dry transitions (illustrative 3 samples at 20 ms) and wiper-pass blanking where wiper status is available, and shall qualify lux samples against range, saturation, stuck-value (illustrative 10 s), step/rate-of-change (illustrative > 100000 lux per frame) and wide-versus-narrow channel agreement | Rejects droplets, wiper passes, glare and tunnel spikes without chatter | QM to A (provisional) / High | REQ-BODY-EXT-038, REQ-BODY-WIP-002; REQ-RLS-SENSE-003, REQ-RLS-SENSE-004, REQ-RLS-SENSE-005; spec 002 FR-003, FR-004 | Bench contamination and tunnel sweep, SIL | SCN-RLS-SENSE-002, SCN-RLS-SENSE-003, SCN-RLS-SENSE-004 |
| ALG-RLS-003 | SWE.1 / SWE.3 | SENSE shall assemble `RLS_LightRainSts` with lux, rain intensity, validity, sensor status, contamination bit, monotonic rolling counter and checksum/CRC, publishing a `0xFFFF` lux invalid sentinel (illustrative) on any confirmed fault or out-of-range condition | Shared frame integrity and unambiguous invalid signalling to both BCM consumers | QM to A (provisional) / High | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-EXT-037, REQ-BODY-WIP-006; REQ-RLS-SENSE-006, REQ-RLS-SENSE-007; IF-BCM-LIGHT-003, IF-BCM-WIPER-003; spec 002 REQ-IF-002 | LIN/CAN trace, E2E test, HIL | SCN-RLS-SENSE-001, SCN-RLS-SENSE-004 |
| ALG-RLS-004 | SWE.1 / SWE.3 | DIAG shall monitor IR reference ratio, stuck wet/dry state, slow dry-reference drift and calibration CRC, set a contamination bit after a calibrated persistence window (illustrative), and command LIMP_HOME when confidence is lost so SENSE publishes INVALID rather than inventing a fallback value | Optical contamination and drift are dominant SOTIF hazards; ISO 21448:2022 | A (provisional) / High | REQ-BODY-EXT-037, REQ-BODY-EXT-038, REQ-BODY-WIP-006; REQ-RLS-DIAG-001, REQ-RLS-DIAG-002, REQ-RLS-DIAG-004, REQ-RLS-DIAG-007 | Bench contamination rig, fault injection, unit test | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002 |
| ALG-RLS-005 | SWE.1 / SWE.3 | DIAG shall parameterise fault qualification, heal windows and supervision timers so that the documented BCM baseline (1 s timeout / 1 s invalid / 3 s resume / 300 ms or 1 s debounce) and spec 002 profile (60 ms timeout / 100 ms debounce / 500 ms fault fallback / 5 s heal), all illustrative, remain selectable calibration sets without silent resolution | Preserves the open calibration discrepancy until an OEM timing specification freezes it | QM / Medium | REQ-BODY-EXT-037, REQ-BODY-WIP-006; REQ-RLS-SENSE-010, REQ-RLS-DIAG-009; spec 002 FR-003, FR-004, FR-007 | Configuration-matrix HIL test, review | SCN-RLS-SENSE-005, SCN-RLS-DIAG-004 |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-RLS-001 | SYS.2 / SWE.3 | Sensor sample-to-valid-frame latency (optical sampling plus filtering plus LIN response) <= 40 ms (illustrative), leaving the BCM end-to-end budget <= 300 ms (illustrative; inside the 2 s UN R48 Annex 13 limit), and wake self-test <= 50 ms (illustrative) | Bounded sensor contribution to automatic light and rain-wiping reaction | QM to A (provisional) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-WIP-002; spec 002 FR-001, NFR-001 | Timing measurement on HIL and bench | SCN-RLS-SENSE-001, SCN-RLS-SENSE-005 |
| NFR-RLS-002 | SYS.2 / SWE.3 | Task WCET budgets `Rls_OpticalFast` <= 1 ms/10 ms, `Rls_Measure` <= 2 ms/20 ms, `Rls_Diag` <= 2 ms/100 ms, wake event <= 3 ms (illustrative); static allocation only, stack <= 2 KiB, Flash 64-256 KB and RAM 8-32 KB (illustrative) | Deterministic execution on a low-cost sensor MCU | QM / High | REQ-BODY-SYS-020, REQ-RLS-SENSE-009, REQ-RLS-DIAG-003 | WCET analysis, static analysis, stack measurement | SCN-RLS-SENSE-005 |
| NFR-RLS-003 | HWE / SWE.3 | SLEEP quiescent current <= 100 uA at 12 V and 23 degC (illustrative), operating current < 50 mA (Hella RLS vendor class), and DTC diagnostic freeze outside 9-16 V to avoid nuisance faults during cold crank and load dump | Battery quiescent protection and robust diagnosis | QM / High | REQ-BODY-SYS-005, REQ-BODY-SYS-006, REQ-BODY-SYS-008, REQ-BODY-SYS-009; REQ-BODY-EXT-026 | Bench current and supply-sweep test | SCN-RLS-SENSE-005, SCN-RLS-DIAG-004 |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-RLS-001 | SYS.2 / SWE.2 | Baseline LIN-RLS responder shall publish `IF-RLS-SENSE-002` (`RLS_LightRainSts`, mapped to `IF-BCM-LIGHT-003` and `IF-BCM-WIPER-003`; spec 002 `IF-002` / `RlsAmbientLight`) with lux, rain intensity, validity, status, contamination bit, rolling counter and checksum/CRC; CAN FD variant shall use AUTOSAR E2E CRC/counter/data ID | Integrity and freshness of the shared sensor payload | QM to A (provisional) / High | IF-BCM-LIGHT-003, IF-BCM-WIPER-003; REQ-BODY-SYS-020, REQ-BODY-SYS-021; REQ-RLS-SENSE-006; spec 002 REQ-IF-002 | LIN/CAN trace, E2E conformance test | SCN-RLS-SENSE-001, SCN-RLS-SENSE-004 |
| IF-RLS-002 | SYS.2 / SWE.2 | The sensor cycle and BCM frame-age timeout shall be selectable between the documented illustrative profiles (100 ms / 1 s baseline vs 20 ms / 60 ms spec 002) and frozen only by the OEM timing specification; sensor status and sample validity shall be published in every frame | Keeps the open discrepancy explicit at the wire contract | QM to A (provisional) / High | REQ-RLS-SENSE-010, REQ-RLS-DIAG-009; IF-BCM-LIGHT-003, IF-BCM-WIPER-003; spec 002 FR-005, REQ-IF-002 | HIL restbus in both profiles, review | SCN-RLS-SENSE-001, SCN-RLS-DIAG-004 |
| IF-RLS-003 | SWE.1 / SWE.2 | `IF-RLS-DIAG-002` shall report debounced events to BCM Dem (class I/II baseline) or local Dem/UDSonLIN (class III or CAN FD variant) with freeze-frame snapshot (raw wide/narrow/IR ADC, lux, rain, supply, temperature, calibration version, LIN error counter) and healing parameters per UDS ISO 14229-1 / ISO 14229-7 | Traceable workshop diagnosis and DTC healing | QM / High | REQ-BODY-SYS-012, REQ-BODY-SYS-013; REQ-BODY-WIP-006; REQ-RLS-DIAG-005; [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) | Dem/Dcm integration test, UDS 0x19/0x22/0x14 | SCN-RLS-DIAG-003 |
| IF-RLS-004 | SYS.2 / SWE.2 | `IF-RLS-DIAG-005` shall gate NAD assignment, coding writes, DTC clear and self-test routines on Dcm SecurityAccess 0x27 or Authentication 0x29 with session timeout and attempt lockout, and `IF-RLS-DIAG-004` shall carry power mode and sleep-acknowledge between the power manager, both SWCs and the LIN responder | Secured calibration and coordinated sleep | QM / High | REQ-BODY-SYS-014, REQ-BODY-SYS-018, REQ-BODY-SYS-023, REQ-BODY-SYS-029; REQ-RLS-DIAG-008, REQ-RLS-SENSE-009 | UDS negative-response test, HIL sleep/wake | SCN-RLS-DIAG-003, SCN-RLS-SENSE-005 |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-RLS-001 | SYS.1 | Safety Goal SG-RLS-01: prevent publication of invalid, stale or implausible lux/rain data as VALID so that the BCM does not command inappropriate automatic low beam or rain wiping; ASIL A (provisional) for rain-sensing input and QM for automatic light sensor input, to be confirmed by OEM HARA and SOTIF analysis | Stand-in for direct actuation hazard; sensor blindness, glare and contamination are sensor-specific SOTIF hazards | A (provisional) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-037, REQ-BODY-WIP-002, REQ-BODY-WIP-006; ISO 26262-3:2018; ISO 21448:2022 | HARA, FMEA, HIL fault injection | SCN-BODY-EXT-012, SCN-BODY-WIP-003, SCN-RLS-SENSE-004 |
| SF-RLS-002 | SYS.2 | TSR: the ECU shall verify calibration CRC and optical self-test at startup/wake, gate plausibility and DTC setting to the 9-16 V supply window, detect confirmed sensor faults within the calibrated qualification window and force validity = INVALID plus `0xFFFF` sentinel so that BCM fallback occurs within the BCM FTTI (illustrative 500 ms spec 002 / 1 s baseline; open reconciliation) | ISO 26262 Part 3/4 TSR decomposition and fallback interface to BCM | A (provisional) / High | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020, REQ-BODY-SYS-021; REQ-RLS-DIAG-004, REQ-RLS-DIAG-007 | HIL fault injection, timing analysis | SCN-RLS-DIAG-001, SCN-RLS-DIAG-004 |
| SF-RLS-003 | SWE.1 | SSR: SENSE and DIAG shall check range, saturation, stuck value, step/rate-of-change, wide/narrow agreement and frame counter/checksum on every cycle, freeze DTC setting outside the supply window, and report sensor faults to Dem/BCM with freeze-frame snapshot | ISO 26262 Part 6 software safety requirements and freedom from interference at the BCM boundary | A (provisional) / High | REQ-RLS-SENSE-004, REQ-RLS-SENSE-006, REQ-RLS-SENSE-007, REQ-RLS-DIAG-001, REQ-RLS-DIAG-002, REQ-RLS-DIAG-003 | SIL/unit fault-injection test | SCN-RLS-SENSE-002, SCN-RLS-SENSE-004, SCN-RLS-DIAG-002 |
| SF-RLS-004 | SWE.3 | Module safety mechanism: DIAG maintains statically allocated fault, contamination, debounce and heal counters plus dual-inverted validity storage (`u16_ValidWord` and its complement), SENSE publishes INVALID on any mismatch, and priority is hard fault > calibration fail > LIMP_HOME > DEGRADED > VALID | Independent validity gating that cannot be masked by a single counter corruption | A (provisional) / High | REQ-RLS-DIAG-004, REQ-RLS-DIAG-007, REQ-RLS-SENSE-007; REQ-BODY-SYS-026 | Unit test with counter/memory fault injection | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002 |
| SF-RLS-005 | SWE.4 | Code-level safety guard: publish VALID only when calibration CRC passes, supply is in the diagnostic window, `u16_ValidWord` agrees with its complement, fault mask is zero, counter/checksum are updated and plausibility reject debounce is below limit; otherwise emit `0xFFFF` sentinel and Dem failure with `(void)`-cast status consumption | MISRA C:2025 / CERT C defensive implementation per ISO 26262 Part 6 Annex D/E | A (provisional) / High | REQ-RLS-SENSE-007, REQ-RLS-DIAG-004, REQ-RLS-DIAG-005 | Static analysis, MC/DC unit test, code review | SCN-RLS-SENSE-004, SCN-RLS-DIAG-001 |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-RLS-001 | HWE.1 | Optical front end shall comprise a modulated IR emitter, rain-reflection photodiode, wide-angle ambient photodiode and optional narrow-angle tunnel photodiode with windscreen coupling optics, plus board NTC and ADC reference monitoring (Hella total-reflection and Melexis sunlight-rejection vendor class, accessed 2026-12-25) | Enables rain and ambient measurement with sunlight rejection and drift reference | A (provisional) / High | REQ-BODY-EXT-011, REQ-BODY-EXT-038, REQ-BODY-WIP-002; REQ-RLS-SENSE-001, REQ-RLS-DIAG-001 | Schematic inspection, optical bench test | SCN-RLS-SENSE-001, SCN-RLS-SENSE-002 |
| HWE-RLS-002 | HWE.2 | AFE, ADC (10-12 bit illustrative) and PWM/current-limited IR driver shall provide raw channel validity, rail/saturation flags and drive-current feedback to the MCU, with lockstep or independent watchdog/memory check according to the final safety concept (component-level ASIL-B diagnostics vendor class: onsemi NCV76124, accessed 2026-12-25) | Detects emitter/photodiode/ADC faults and MCU malfunction | A (provisional) / High | REQ-RLS-DIAG-001, REQ-RLS-DIAG-007; REQ-BODY-SYS-020 | Bench fault injection, watchdog fault test | SCN-RLS-DIAG-001 |
| HWE-RLS-003 | HWE.3 | KL30/PMIC power stage and LIN transceiver (CAN FD variant) shall operate over 9-16 V (ISO 16750-2:2023 code C, Standard), survive cold crank, load dump and reverse polarity (`REQ-BODY-SYS-006`..`-009`), meet UN R10 EMC ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25) and support <= 100 uA SLEEP (illustrative) with wake-up break detection | Electrical/EMC robustness and low quiescent drain | QM / High | REQ-BODY-SYS-005..-011, REQ-BODY-SYS-023, REQ-BODY-SYS-026; REQ-RLS-DIAG-003, REQ-RLS-SENSE-009 | ISO 16750-2/-4 and UN R10 bench test, sleep-current measurement | SCN-RLS-SENSE-005, SCN-RLS-DIAG-004 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-RLS-001 | SYS.1 | Vehicle-level ambient light reporting shall enable BCM automatic low-beam ON within 300 ms illustrative (legal maximum 2 s UN R48 Annex 13) below 1000 lux and OFF after more than 5 s and no more than 300 s above 7000 lux, with valid/invalid status always published | Customer-visible automatic lighting with regulatory envelope | QM / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-EXT-038; REQ-RLS-SENSE-001, REQ-RLS-SENSE-003, REQ-RLS-SENSE-010; spec 002 FR-001, FR-003 | HIL and vehicle light-chamber test | SCN-BODY-EXT-011, SCN-BODY-EXT-012, SCN-RLS-SENSE-001 |
| SYS1-RLS-002 | SYS.1 | Vehicle-level rain reporting shall enable BCM intermittent wiping whose dwell decreases with rain intensity and fallback to fixed-interval intermittent with degraded-automatic indication when the RLS signal is invalid or missing | Visibility in rain with defined degraded operation | A (provisional) / High | REQ-BODY-WIP-002, REQ-BODY-WIP-006; REQ-RLS-SENSE-002, REQ-RLS-DIAG-004; SCN-BODY-WIP-003 | HIL rain sweep, vehicle rain test | SCN-BODY-WIP-002, SCN-BODY-WIP-003, SCN-RLS-SENSE-003 |
| SYS2-RLS-001 | SYS.2 | Allocate optical acquisition, lux/rain filtering, debounce, plausibility and frame integrity to `SWC-RLS-SENSE`, and fault/contamination diagnosis, DTC reporting, limp-home sentinel and secured diagnostics to `SWC-RLS-DIAG` on ECU-BODY-RLS; allocate BCM as LIN master, decision maker and class I/II DTC host | ASPICE 4.1 SYS.2/SYS.3 allocation with clear ECU boundary | QM to A (provisional) / High | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020, REQ-BODY-SYS-021; IF-BCM-LIGHT-003, IF-BCM-WIPER-003 | Architecture review, HIL integration test | SCN-RLS-SENSE-004, SCN-RLS-DIAG-001 |
| SYS2-RLS-002 | SYS.2 | Allocate sleep/wake coordination to the BCM LIN schedule manager and RLS power manager with acknowledged go-to-sleep before transceiver sleep, quiescent target <= 100 uA (illustrative), and hold validity INVALID through INIT/SELF-TEST on wake | Prevents quiescent-current drain and false wake activation | QM / High | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-023, REQ-BODY-EXT-025; REQ-RLS-SENSE-009 | HIL sleep/wake and bench current test | SCN-RLS-SENSE-005, SCN-BODY-EXT-020 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-RLS-001 | SWE.1 | SENSE software shall validate raw ADC range, calibration CRC and plausibility, execute lux/rain filtering and debounce, assemble `RLS_LightRainSts` with counter/checksum and publish INVALID plus `0xFFFF` sentinel on any confirmed fault; DIAG software shall classify optical, contamination, supply, communication and calibration faults and report Dem events with freeze frames | Software requirements for safe sensor data and diagnosis | QM to A (provisional) / High | REQ-RLS-SENSE-001..010, REQ-RLS-DIAG-001..009 | SIL/unit test and inspection | SCN-RLS-SENSE-004, SCN-RLS-DIAG-001 |
| SWE2-RLS-001 | SWE.2 | AUTOSAR Classic or bare-metal architecture shall map SENSE and DIAG ports to ADC/PWM/DIO/Gpt drivers, Com/LinIf/LinSM/LinTp (or CanIf/CanTp), NvM, WdgM, Dem and Dcm, with 10 ms fast, 20 ms measure and 100 ms diagnostic tasks (illustrative) and static memory partitions | ASPICE 4.1 SWE.2 allocation and deterministic scheduling | QM to A (provisional) / High | IF-RLS-SENSE-001..003, IF-RLS-DIAG-001..005, REQ-BODY-SYS-021, REQ-RLS-SENSE-009 | Integration test, OS/configuration audit | SCN-RLS-SENSE-001, SCN-RLS-SENSE-005 |
| SWE3-RLS-001 | SWE.3 | `Rls_Measure_MainFunction` (20 ms, illustrative) shall implement the `INIT`, `VALID`, `DEGRADED`, `INVALID` and `SLEEP_PUBLISH` state machine with static const calibration tables, per-sample debounce counters, dual-inverted validity words and return codes `RLS_OK`, `RLS_E_RANGE`, `RLS_E_PLAUS`, `RLS_E_FAULT`, `RLS_E_CFG`, `RLS_E_SLEEP` | Detailed design of measurement, publication and safe-state gating | A (provisional) / High | REQ-RLS-SENSE-001, REQ-RLS-SENSE-004, REQ-RLS-SENSE-007, REQ-RLS-DIAG-004 | Unit test, MC/DC, design inspection | SCN-RLS-SENSE-002, SCN-RLS-SENSE-004 |
| SWE4-RLS-001 | SWE.4 | C implementation shall use static allocation only, bounded loops, explicit initialisation, static const calibration and threshold tables, saturation before frame or register writes, dual-inverted validity guard, rolling counter/checksum generation and `(void)`-cast Dem status consumption; no malloc or unbounded recursion | MISRA C:2025 / CERT C robustness of safety-relevant sensor code | A (provisional) / High | REQ-RLS-SENSE-006, REQ-RLS-SENSE-007, REQ-RLS-DIAG-004, REQ-RLS-DIAG-005 | Static analysis, MC/DC unit test, code review | SCN-RLS-SENSE-004, SCN-RLS-DIAG-001 |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-RLS-001 | SYS.2 / SWE.1 | NAD assignment, calibration/coding writes (0x2E), DTC clear (0x14), actuator or self-test routines (0x2F/0x31) shall be rejected unless Dcm SecurityAccess 0x27 or Authentication 0x29 succeeded, with session timeout, attempt lockout and production lock after EOL; calibration updates shall pass CRC, range and monotonic version checks | Prevents tampering with lux/rain thresholds that could suppress automatic lighting or wiping (UN R155 interface constraint) | QM / High | REQ-BODY-SYS-014, REQ-BODY-SYS-016..-019, REQ-BODY-SYS-029; REQ-RLS-SENSE-008, REQ-RLS-DIAG-008; spec 002 FR-012, NFR-004 | UDS negative-response and tamper test | SCN-RLS-DIAG-003 |
| SEC-RLS-002 | SYS.2 / SWE.2 | Sensor frames shall carry rolling counter and checksum/CRC (or AUTOSAR E2E on CAN FD variant) and the BCM shall reject spoofed or replayed frames; rejected security/diagnostic attempts shall be counted and logged at gateway/vehicle level, with secured debug lock and signed update per UN R156 / ISO 24089 | Protects sensor input integrity and supports CSMS/SUMS evidence | QM / High | REQ-BODY-SYS-017, REQ-BODY-SYS-018, REQ-BODY-SYS-021; REQ-RLS-SENSE-006, REQ-RLS-DIAG-008; ISO/SAE 21434:2021 | HIL fuzzing/replay, debug-port and signature test | SCN-RLS-DIAG-003, SCN-RLS-SENSE-001 |

## Level Chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-RLS-010 | End-to-end functional and algorithmic chain record for ambient light and rain reporting, DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4 | REQ-BODY-EXT-011, REQ-BODY-WIP-002, REQ-RLS-SENSE-001..010, REQ-RLS-DIAG-001..009 | SIL / unit / bench / HIL / vehicle test |
| SYS.1 | SYS1-RLS-001 | Ambient light reporting enables BCM automatic dipped-beam ON within 300 ms illustrative (2 s UN R48 Annex 13) and OFF within 5-300 s above 7000 lux | REQ-BODY-EXT-011, REQ-BODY-EXT-036; spec 002 FR-001 | HIL and vehicle light-chamber test |
| SYS.2 | SYS2-RLS-001 | Allocate lux/rain acquisition, filtering, plausibility and frame integrity to `SWC-RLS-SENSE` and diagnosis/limp-home sentinel to `SWC-RLS-DIAG` on ECU-BODY-RLS; BCM remains LIN master and decision maker | REQ-BODY-EXT-037, REQ-BODY-WIP-006; IF-BCM-LIGHT-003, IF-BCM-WIPER-003 | Architecture review and HIL integration |
| SWE.1 | SWE1-RLS-001 | Validate ADC range and calibration CRC, linearise and filter lux, debounce rain, check plausibility and publish qualified `RLS_LightRainSts` with counter/checksum or `0xFFFF` sentinel | REQ-RLS-SENSE-001, REQ-RLS-SENSE-004, REQ-RLS-SENSE-006, REQ-RLS-SENSE-007; spec 002 REQ-IF-002 | SIL/unit test |
| SWE.3 | SWE3-RLS-001 | `Rls_Measure_MainFunction` holds `INIT`/`VALID`/`DEGRADED`/`INVALID`/`SLEEP_PUBLISH` states, static const linearisation tables, debounce counters and dual-inverted validity words | REQ-RLS-SENSE-001, REQ-RLS-SENSE-004, REQ-RLS-DIAG-004 | Unit test and MC/DC |
| SWE.4 | SWE4-RLS-001 | Static allocation, bounded loops, saturation before frame write, dual-inverted validity guard, rolling counter/checksum generation and Dem status guard in C | REQ-RLS-SENSE-006, REQ-RLS-SENSE-007, REQ-RLS-DIAG-004 | Static analysis and code review |
| SYS.1 | SYS1-RLS-002 | Rain reporting enables BCM intermittent wiping with dwell decreasing with rain intensity and fixed-interval fallback on invalid data | REQ-BODY-WIP-002, REQ-BODY-WIP-006 | HIL rain sweep and vehicle test |
| SYS.2 | SYS2-RLS-001 | Allocate modulated IR demodulation, dry-reference tracking and wiper-pass blanking to `SWC-RLS-SENSE`, with BCM-side dwell mapping preserved | REQ-BODY-WIP-002; IF-BCM-WIPER-003 | HIL restbus and bench wetting test |
| SWE.1 | SWE1-RLS-001 | Detect IR emitter, photodiode, ADC, contamination and drift faults; qualify with debounce; command limp-home invalid sentinel and report Dem events | REQ-RLS-DIAG-001, REQ-RLS-DIAG-002, REQ-RLS-DIAG-004, REQ-RLS-DIAG-005 | SIL/unit fault-injection test |
| SWE.3 | SWE3-RLS-001 | `Rls_Diag_MainFunction` holds static fault/contamination/heal counters, supply classification and priority hard fault > calibration fail > LIMP_HOME > DEGRADED > VALID | REQ-RLS-DIAG-001, REQ-RLS-DIAG-002, REQ-RLS-DIAG-004 | Unit test with fault injection |
| SWE.4 | SWE4-RLS-001 | Defensive C guard emits `0xFFFF` sentinel and Dem fail on any invalid or degraded path with `(void)`-cast status consumption | REQ-RLS-DIAG-004, REQ-RLS-DIAG-005 | Static analysis and MC/DC |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-RLS-011 | End-to-end ISO 26262 safety chain record from Safety Goal to code-level validity guard | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020, REQ-BODY-SYS-021 | HARA, FMEA, fault injection, MC/DC |
| SYS.1 | SF-RLS-001 | Safety Goal SG-RLS-01: never publish invalid, stale or implausible lux/rain data as VALID; BCM fallback preserves visibility and wiping | A (provisional) / BCM FTTI 500 ms spec 002 or 1 s baseline (illustrative; open) | REQ-BODY-EXT-037, REQ-BODY-WIP-002, REQ-BODY-WIP-006 | HARA, FMEA, HIL fault injection |
| SYS.2 | SF-RLS-002 | TSR: startup/wake self-test, calibration CRC, supply-window gating and forced INVALID plus `0xFFFF` sentinel on confirmed fault | A (provisional) / qualification window open calibration item | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-RLS-DIAG-004, REQ-RLS-DIAG-007 | HIL fault injection and timing analysis |
| SWE.1 | SF-RLS-003 | SSR: range, saturation, stuck, step/rate, channel-agreement, counter/checksum checks and Dem freeze-frame reporting | A (provisional) / 20 ms measurement cycle (illustrative) | REQ-RLS-SENSE-004, REQ-RLS-DIAG-001, REQ-RLS-DIAG-002 | SIL/unit fault-injection test |
| SWE.3 | SF-RLS-004 | Module safety mechanism: dual-inverted validity storage, static debounce/heal counters and hard-fault priority over DEGRADED and VALID | A (provisional) / one 20 ms cycle (illustrative) | REQ-RLS-SENSE-007, REQ-RLS-DIAG-004, REQ-BODY-SYS-026 | Unit test and memory fault injection |
| SWE.4 | SF-RLS-005 | Code-level guard: reject VALID unless calibration CRC, supply window, inverted validity words, fault mask and plausibility debounce all pass; emit sentinel and Dem fail otherwise | A (provisional) / same cycle | REQ-RLS-SENSE-007, REQ-RLS-DIAG-005 | Static analysis and MC/DC |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-RLS-012 | End-to-end timing, interface and resource chain record across LIN/CAN, Dem and static C implementation | IF-BCM-LIGHT-003, IF-BCM-WIPER-003, spec 002 REQ-IF-002 | Timing analysis, HIL and static analysis |
| SYS.1 | NFR-RLS-001 | Sensor sample-to-valid-frame latency <= 40 ms illustrative within the <= 300 ms auto-light budget (2 s UN R48 Annex 13); wake self-test <= 50 ms illustrative | REQ-BODY-EXT-011; spec 002 FR-001, NFR-001 | HIL and bench timing measurement |
| SYS.2 | IF-RLS-001 | Shared LIN/CAN `RLS_LightRainSts` payload with rolling counter/checksum or E2E; two selectable illustrative timing profiles (100 ms / 1 s baseline; 20 ms / 60 ms spec 002) | IF-BCM-LIGHT-003, IF-BCM-WIPER-003, spec 002 REQ-IF-002 | LIN/CAN trace, E2E test, HIL restbus |
| SWE.1 | IF-RLS-003 | Dem event reporting with freeze-frame snapshot and healing criteria; diagnostic freeze outside 9-16 V | REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-RLS-DIAG-003, REQ-RLS-DIAG-005 | Dem/Dcm integration test |
| SWE.3 | NFR-RLS-002 | WCET budgets 1 ms/10 ms, 2 ms/20 ms, 2 ms/100 ms; static allocation, stack <= 2 KiB, Flash 64-256 KB, RAM 8-32 KB (illustrative) | REQ-RLS-SENSE-009, REQ-RLS-DIAG-003 | WCET and stack analysis |
| SWE.4 | NFR-RLS-003 | Static const calibration tables, bounded loops, no malloc; SLEEP quiescent current <= 100 uA (illustrative; hardware plus firmware gating) | REQ-BODY-SYS-005, REQ-RLS-SENSE-009 | Static analysis and bench sleep-current test |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-RLS-013 | End-to-end domain-to-hardware chain record for optical front end, power and LIN responder | REQ-BODY-EXT-011, REQ-BODY-WIP-002, REQ-BODY-SYS-006, REQ-BODY-SYS-010 | Regulatory inspection, bench and HIL |
| DOM | DOM-RLS-001 | UN R48 Annex 13 automatic dipped-beam limits and body power/network policy bound the sensor reporting task | REQ-BODY-EXT-011, REQ-BODY-SYS-005, REQ-BODY-SYS-023 | Regulatory inspection, bench and HIL |
| SYS.1 | SYS1-RLS-001 | Vehicle-level ambient and rain reporting enables automatic low beam and rain-sensing wiping with fallback on invalid data | REQ-BODY-EXT-011, REQ-BODY-WIP-002, REQ-BODY-WIP-006 | Vehicle and HIL functional test |
| SYS.2 | SYS2-RLS-002 | Allocate optical front end, PMIC and LIN transceiver to ECU-BODY-RLS with BCM LIN master scheduling and acknowledged go-to-sleep | REQ-BODY-SYS-002, REQ-BODY-SYS-023, REQ-BODY-SYS-026 | Architecture review, sleep/wake test |
| HWE.1 | HWE-RLS-001 | Modulated IR emitter, rain-reflection and wide/narrow ambient photodiodes, coupling optics, NTC and ADC reference | REQ-BODY-EXT-011, REQ-BODY-EXT-038, REQ-BODY-WIP-002 | Schematic and optical bench test |
| HWE.2 | HWE-RLS-002 | AFE, ADC, current-limited IR driver, validity/saturation flags and watchdog or memory monitoring (vendor class: onsemi NCV76124) | REQ-RLS-DIAG-001, REQ-RLS-DIAG-007 | Bench fault injection |
| HWE.3 | HWE-RLS-003 | KL30/PMIC, LIN transceiver (CAN FD variant), 9-16 V envelope, UN R10 EMC and <= 100 uA SLEEP (illustrative) | REQ-BODY-SYS-005..-011, REQ-RLS-DIAG-003 | ISO 16750-2/-4, UN R10 and sleep-current test |

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart TD
    V["Vehicle and Driver<br/>Automatic light and rain wiping"] --> D["Body Domain<br/>REQ-BODY-EXT-011 and REQ-BODY-WIP-002"]
    D --> BCM["ECU-BODY-BCM<br/>SWC-BCM-LIGHT and SWC-BCM-WIPER"]
    BCM --> ECU["ECU-BODY-RLS<br/>Windscreen Optical HW and LIN Responder"]
    ECU --> SWC["SWC-RLS-SENSE and SWC-RLS-DIAG"]
    SWC --> MOD["Rls_Measure_MainFunction and Rls_Diag_MainFunction"]
    MOD --> CODE["SWE.4 MISRA C:2025 Validity and Sentinel Guards"]
```

Cites `DOM-RLS-001`, `DOM-RLS-002`, `SYS1-RLS-001`, `SYS1-RLS-002`, `REQ-BODY-EXT-011`, `REQ-BODY-WIP-002`.

## System Architecture Diagram

```mermaid
flowchart LR
    subgraph OPT["Optical Front End"]
        IR["Modulated IR Emitter"]
        PD["Rain and Ambient Photodiodes"]
    end
    subgraph HW["ECU-BODY-RLS Hardware"]
        AFE["AFE ADC and Demodulator"]
        MCU["Low-Power MCU and PMIC"]
        LIN["LIN Responder or CAN FD Variant"]
    end
    subgraph SW["ECU-BODY-RLS Software"]
        SENSE["SWC-RLS-SENSE"]
        DIAG["SWC-RLS-DIAG"]
        PWR["Power and Sleep Manager"]
    end
    subgraph EXT["Body Domain"]
        BCM["ECU-BODY-BCM Master"]
        DEM["BCM Dem or Local Dem"]
        SAFE["Safe-State Fallback<br/>Manual Lighting and Fixed Intermittent"]
    end
    IR --> PD --> AFE --> MCU
    MCU --> LIN
    AFE --> SENSE
    AFE --> DIAG
    SENSE <--> DIAG
    PWR --> SENSE
    PWR --> DIAG
    PWR --> LIN
    SENSE --> LIN
    DIAG --> LIN
    LIN <-->|"LIN-RLS RLS_LightRainSts"| BCM
    DIAG -->|"Event and Snapshot"| DEM
    BCM -->|"Validity False or Sentinel"| SAFE
```

Cites `SYS2-RLS-001`, `SYS2-RLS-002`, `HWE-RLS-001`..`HWE-RLS-003`, `IF-RLS-001`..`IF-RLS-004`, `SF-RLS-002`.

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
    RAW["Raw IR and Ambient ADC Samples"] --> RANGE{"ADC Range and Saturation OK"}
    RANGE -->|no| INV["Set INVALID and 0xFFFF Sentinel"]
    RANGE -->|yes| FILT["Demodulate Linearise and Filter"]
    FILT --> DEB["Debounce Wet Dry and Lux Transitions"]
    DEB --> PLAUS{"Plausibility Pass<br/>Stuck Step Wide Narrow"}
    PLAUS -->|no| INV
    PLAUS -->|yes| DIAGCHK{"DIAG Fault Mask Zero"}
    DIAGCHK -->|no| INV
    DIAGCHK -->|yes| VALID["Publish Valid Lux Rain Counter Checksum"]
    INV --> EVT["Dem Event with Freeze Frame"]
    INV --> BCMF["BCM Manual Lighting and Fixed Intermittent"]
```

Cites `ALG-RLS-001`..`ALG-RLS-005`, `SF-RLS-003`, `REQ-RLS-SENSE-004`, `REQ-RLS-SENSE-007`, `REQ-RLS-DIAG-004`.

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
    participant BCM as ECU-BODY-BCM LIN Master
    participant COM as LIN Responder and Com
    participant SENSE as SWC-RLS-SENSE
    participant DIAG as SWC-RLS-DIAG
    participant FE as Optical Front End
    participant DEM as BCM Dem or Local Dem
    participant TESTER as Tester via BCM Gateway
    BCM->>COM: LIN header 0x3C poll RLS_LightRainSts
    COM->>SENSE: Frame transmit request
    FE-->>SENSE: Demodulated rain and ambient samples
    SENSE->>SENSE: Filter debounce plausibility
    SENSE->>DIAG: Plausibility metrics
    DIAG-->>SENSE: Fault mask and contamination status
    SENSE-->>COM: Lux rain validity counter checksum
    COM-->>BCM: LIN response 0x3D
    FE-->>DIAG: Saturated or frozen optical reading
    DIAG->>SENSE: Confirm LIMP_HOME
    SENSE-->>COM: Validity false and 0xFFFF sentinel
    COM-->>BCM: Invalid response
    DIAG->>DEM: Event fail with freeze frame
    BCM->>DEM: Store U1C01-87 or B1A00 per baseline
    TESTER->>BCM: UDS 0x19 and 0x22 read
    TESTER->>BCM: UDS 0x2E coding without unlock
    BCM-->>TESTER: Negative response 0x33
    FE-->>SENSE: Valid plausible samples for heal window
    DIAG->>SENSE: Release LIMP_HOME
    SENSE-->>BCM: Valid lux rain and status OK
```

Cites `IF-RLS-001`..`IF-RLS-004`, `SF-RLS-002`, `SEC-RLS-001`, `REQ-BODY-WIP-006`, `SCN-BODY-EXT-012`, `SCN-BODY-WIP-003`.

## SWC and Software Architecture Diagram

```mermaid
flowchart TD
    APP1["SWC-RLS-SENSE<br/>IF-RLS-SENSE-001..002"]
    APP2["SWC-RLS-DIAG<br/>IF-RLS-DIAG-001..005"]
    RTE["AUTOSAR RTE or VFB<br/>Static Ports"]
    BSW["BSW<br/>Com LinIf LinSM LinTp Dem Dcm NvM WdgM"]
    MCAL["MCAL or Bare-Metal Drivers<br/>Adc Pwm Dio Gpt EcuM"]
    HW["Optical AFE PMIC and LIN Transceiver"]
    APP1 --> RTE
    APP2 --> RTE
    APP1 <--> APP2
    RTE --> BSW
    BSW --> MCAL
    MCAL --> HW
```

Cites `SWE1-RLS-001`, `SWE2-RLS-001`, `IF-RLS-001`..`IF-RLS-004`, `NFR-RLS-002`.

## State Flow and State Machine

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> VALID: self test pass and calibration CRC pass
    INIT --> INVALID: self test fail or calibration CRC fail
    VALID --> DEGRADED: transient plausibility reject
    DEGRADED --> VALID: plausible samples pass debounce
    DEGRADED --> INVALID: rejects persist beyond debounce
    VALID --> INVALID: DIAG fault or supply out of range
    INVALID --> HEAL_WAIT: fault cause removed
    HEAL_WAIT --> VALID: heal window and self test pass
    HEAL_WAIT --> INVALID: fault recurs during heal
    VALID --> SLEEP_PUBLISH: LIN go to sleep acknowledged
    DEGRADED --> SLEEP_PUBLISH: LIN go to sleep acknowledged
    INVALID --> SLEEP_PUBLISH: LIN go to sleep acknowledged
    SLEEP_PUBLISH --> INIT: LIN or KL15 wake
    note right of INVALID: Publish validity false and 0xFFFF sentinel
```

Cites `SWE3-RLS-001`, `SF-RLS-002`, `SF-RLS-004`, `REQ-RLS-SENSE-007`, `REQ-RLS-SENSE-009`, `REQ-RLS-DIAG-004`.

## Module Design and Code-Level Design

**SWE.3 module contract (illustrative):**
- Runnable `Rls_Measure_MainFunction`, period 20 ms, WCET <= 2 ms; `Rls_Diag_MainFunction`, period 100 ms, WCET <= 2 ms; `Rls_OpticalFast`, period 10 ms, WCET <= 1 ms.
- Ports: `Rte_Read_RlsRawOptical_*`, `Rte_Read_RlsCalibration_*`, `Rte_Read_RlsDiagStatus_*`, `Rte_Write_RlsFrame_*`, `Rte_Call_RlsEventDem_*`; bare-metal equivalent via static driver interfaces.
- Internal data: static `RlsRawType`, static const calibration table `RlsCalTbl`, `uint8` debounce/stuck/contamination counters, `uint16` rolling counter, `uint16_ValidWord` plus inverted complement `u16_ValidWordInv`, static struct freeze-frame snapshot.
- Error codes: `RLS_OK`, `RLS_E_RANGE`, `RLS_E_PLAUS`, `RLS_E_FAULT`, `RLS_E_CFG`, `RLS_E_SLEEP`; DIAG codes `RLS_DIAG_E_HARD`, `RLS_DIAG_E_CONTAM`, `RLS_DIAG_E_SUPPLY`, `RLS_DIAG_E_CFG`, `RLS_DIAG_E_ACCESS`.
- Priority: hard fault > calibration fail > LIMP_HOME > DEGRADED > VALID; INVALID forces validity = FALSE and `0xFFFF` lux sentinel (illustrative).

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* Static allocation only; no malloc; dual-inverted validity and Dem guard */
#define RLS_LUX_INVALID_SENTINEL 0xFFFFU
#define RLS_DEBOUNCE_LIMIT       3U
#define RLS_SUPPLY_MIN_MV        9000U
#define RLS_SUPPLY_MAX_MV        16000U

typedef struct {
    uint16 u16_LuxFiltered;
    uint16 u16_RainPct;
    uint16 u16_SupplyMv;
    uint16 u16_ValidWord;
    uint16 u16_ValidWordInv;
    uint8  u8_RejectCnt;
    uint8  u8_FaultMask;
    uint8  u8_Counter;
} RlsFrameStateType;

static RlsFrameStateType s_RlsFrame = {
    0xFFFFU, 0U, 0U, 0xA55AU, 0x5AA5U, 0U, 0U, 0U
};

Std_ReturnType Rls_MainFunction(const RlsRawType * const pRaw,
                                const uint16 u16_SupplyMv,
                                const uint8 u8_DiagFaultMask)
{
    Std_ReturnType e_Ret = RLS_OK;
    boolean b_Plausible = FALSE;

    if ((pRaw == NULL_PTR) ||
        (u16_SupplyMv < RLS_SUPPLY_MIN_MV) ||
        (u16_SupplyMv > RLS_SUPPLY_MAX_MV))
    {
        e_Ret = RLS_E_SUPPLY;
    }
    else if ((pRaw->u16_AdcStatus != 0U) || (pRaw->u16_LuxRaw >= RLS_LUX_INVALID_SENTINEL))
    {
        s_RlsFrame.u8_RejectCnt++;
        e_Ret = RLS_E_RANGE;
    }
    else
    {
        b_Plausible = Rls_CheckPlausibility(pRaw, &s_RlsFrame.u8_RejectCnt);
        if (b_Plausible == TRUE)
        {
            s_RlsFrame.u16_LuxFiltered = Rls_LineariseLux(pRaw->u16_LuxRaw);
            s_RlsFrame.u16_RainPct = Rls_FilterRain(pRaw->u16_RainRaw);
        }
        else
        {
            e_Ret = RLS_E_PLAUS;
        }
    }

    if ((e_Ret != RLS_OK) || (u8_DiagFaultMask != 0U) ||
        (s_RlsFrame.u8_RejectCnt >= RLS_DEBOUNCE_LIMIT) ||
        (s_RlsFrame.u16_ValidWord != (uint16)(~s_RlsFrame.u16_ValidWordInv)))
    {
        s_RlsFrame.u16_LuxFiltered = RLS_LUX_INVALID_SENTINEL;
        s_RlsFrame.u16_ValidWord = 0x0000U;
        s_RlsFrame.u16_ValidWordInv = 0xFFFFU;
        (void)Rls_ReportSensorInvalidToBcm(s_RlsFrame.u16_LuxFiltered, u8_DiagFaultMask);
        (void)Dem_SetEventStatus(RLS_EV_SENSOR_INVALID, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        s_RlsFrame.u16_ValidWord = 0xA55AU;
        s_RlsFrame.u16_ValidWordInv = 0x5AA5U;
        s_RlsFrame.u8_Counter = (uint8)((s_RlsFrame.u8_Counter + 1U) & 0x0FU);
        (void)Rls_PublishFrame(&s_RlsFrame);
    }

    return e_Ret;
}
```

Cites `SWE3-RLS-001`, `SWE4-RLS-001`, `SF-RLS-004`, `SF-RLS-005`, `REQ-RLS-SENSE-006`, `REQ-RLS-SENSE-007`, `REQ-RLS-DIAG-004`, `REQ-RLS-DIAG-005`.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Windscreen total-reflection IR rain sensing, sunlight rejection and ECU-owned decision with LIN RLS module | [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [Hella 4th gen brief](https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf), accessed 2026-12-25; [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25 | Vendor claim |
| Sensor-interface ICs with ASIL-B diagnostics and ASIL-A rain channels exist at component level | [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25 | Vendor claim; component-level only, not a system ASIL allocation |
| UN R48 Annex 13 sets 2 s ON below 1000 lux and 5-300 s OFF above 7000 lux but does not mandate sensor cycle or fault timers | [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25; [UNECE R48 Rev.13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf), accessed 2026-12-25 | Standard / Verified |
| Timing discrepancy: 100 ms cycle / 1 s timeout / 300 ms or 1 s debounce / 1 s invalid / 3 s resume vs 20 ms cycle / 60 ms timeout / 100 ms debounce / 500 ms fallback / 5 s heal | [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), accessed 2026-12-26; [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), accessed 2026-12-26; [deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md), accessed 2026-12-26; [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md), accessed 2026-12-26; [spec 002 requirements](../../specs/002-auto-light-control/v-model/requirements.md), accessed 2026-12-26; [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md), accessed 2026-12-26 | (illustrative; open reconciliation, no regulatory mandate) |
| 9-16 V operating envelope, UN R10 EMC, LIN ISO 17987 / LIN 2.2A, UDS ISO 14229-1/7, ASPICE, ISO 26262, SOTIF and ISO/SAE 21434 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25; [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25; [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), accessed 2026-12-25; [ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25; [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25; [ASPICE 4.1](https://www.automotivespice.com/), accessed 2026-12-25; [ISO 26262-3](https://www.iso.org/standard/68385.html), accessed 2026-12-25; [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25 | Standard |
| DTC identifiers `U1C01-87`, `B1A00`, `B1A01`, current/quiescent/WCET/RAM figures and ASIL values are illustrative placeholders pending OEM HARA and hardware selection | [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), accessed 2026-12-26; [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md), accessed 2026-12-26 | (illustrative) / (assumption) |

## References

All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | Hella rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf> | 2026-12-25 |
| 2 | Hella 4th generation rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf> | 2026-12-25 |
| 3 | Melexis MLX75310 application note (vendor) | <https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf> | 2026-12-25 |
| 4 | onsemi NCV76124 rain/light sensor interface datasheet (vendor) | <https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf> | 2026-12-25 |
| 5 | TI OPT3001-Q1 ambient light sensor (vendor) | <https://www.ti.com/product/OPT3001-Q1> | 2026-12-25 |
| 6 | EUR-Lex 2026/2595, UN R48 consolidated text | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 7 | UNECE R48 Rev.13 | <https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf> | 2026-12-25 |
| 8 | EUR-Lex 2026/2583, UN R10 consolidated text | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> | 2026-12-25 |
| 9 | ISO 17987-1:2025, LIN protocol | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 10 | LIN 2.2A Specification Package | <https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf> | 2026-12-25 |
| 11 | ISO 14229-1:2026, UDS | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 12 | ISO 14229-7, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 13 | ISO 16750-2:2023, electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 14 | ISO 26262-3:2018, concept phase | <https://www.iso.org/standard/68385.html> | 2026-12-25 |
| 15 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-25 |
| 16 | ISO/SAE 21434:2021, road vehicle cybersecurity | <https://www.iso.org/standard/70918.html> | 2026-12-25 |
| 17 | ASPICE 4.1 | <https://www.automotivespice.com/> | 2026-12-25 |
| 18 | MISRA C:2025 | <https://www.misra.org.uk/> | 2026-12-26 |
| 19 | SEI CERT C Coding Standard | <https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard> | 2026-12-26 |
| 20 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> | 2026-12-25 |
| 21 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 22 | Repository: [README](README.md), [architecture](architecture.md), [working-concept](working-concept.md), [requirements-trace](requirements-trace.md), [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md), [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md), [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md), [dtc-catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md), [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md), [spec 002 requirements](../../specs/002-auto-light-control/v-model/requirements.md), [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md), [decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Repository relative links | 2026-12-26 |
