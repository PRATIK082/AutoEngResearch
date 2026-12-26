# Level Chain - Exterior Lighting (Body Domain / BCM and Lighting Driver)

**Document ID:** `CH-BODY-EXT-001`  
**Status:** Draft (illustrative thresholds and interim ASIL allocations labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Body domain / BCM lighting and lighting-driver engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-EXT-011..045`, `SCN-BODY-EXT-011..030`, `REQ-BCM-LIGHT-001..009`, `REQ-LIGHT-BEAM-001..011`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; UN R48/R121/R148/R149/R150)

## 1. Feature scope and assumptions

This document decomposes the exterior lighting feature from vehicle/domain intent down to MISRA C:2025 code-level constructs. It covers automatic low-beam control with hysteresis, manual switch override, DRL, turn indicator and hazard, high beam, stop, reverse and fog lamp interlocks, tell-tales, LED open-load and short detection, limp-home, bus-loss and low-voltage fail-safe, sleep/wake and secured diagnostics. Operational states are OFF/SLEEP, MANUAL, AUTO, DEGRADED/LIMP-HOME and DIAGNOSTIC OVERRIDE; lamp functions are allocated between `SWC-BCM-LIGHT` in the BCM and `SWC-LIGHT-BEAM` in the lighting driver / lamp ECU.

All ASIL values are interim allocations pending an ISO 26262-3 item HARA: `REQ-BODY-EXT-013` low-beam output ASIL B, `REQ-BODY-EXT-016` turn indicator ASIL B, `REQ-BODY-EXT-019` stop lamp ASIL A, `REQ-BODY-EXT-023` / `REQ-BODY-EXT-032` communication loss and lamp ECU fail-safe ASIL A, `REQ-BODY-EXT-035` dipped-beam failure tell-tale and limp-home ASIL B, and QM for the remaining regulation-driven convenience functions. The 300 ms automatic dipped-beam activation target is an illustrative engineering target inside the UN R48 Annex 13 legal limit of 2 s below 1,000 lx; it is not prescribed by UNECE R48, R148, R149 or R150. UN R48 Annex 13 thresholds (< 1,000 lx ON within 2 s; > 7,000 lx OFF after > 5 s and <= 300 s) are normative. LIN/CAN FD topology, 20-100 ms cycles, 100-200 ms supervision timeouts, 9 V / 6.5 V supply thresholds and 100 microamps sleep quiescent current are architecture assumptions or illustrative calibrations, not universal standards. Non-goals: matrix AFS pixel control law, headlamp levelling mechanics and interior lighting (cited only at interfaces).

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-EXT-001 | DOM | Exterior lighting shall satisfy UN R48 installation and switching provisions, including Annex 13 automatic dipped-beam bands, and shall use type-approved devices under UN R148, UN R149 and UN R150 as applicable. | Type approval requires installation rules and device rules to be kept separate. | QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-014`, `REQ-BODY-EXT-033`; UN R48 Annex 13 | Regulatory inspection / HIL | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-021`, `SCN-BODY-EXT-023` |
| DOM-EXT-002 | DOM | The BCM shall be the lighting decision owner and LIN master; lamp ECUs or lighting drivers shall execute channel control with local fail-safe defaults, and the headlamp control unit shall own matrix/AFS beam computation where fitted. | Clear authority avoids conflicting lamp commands on partial failure. | QM / High | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-027`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-043`; `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM` | Architecture inspection / HIL | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-024` |
| DOM-EXT-003 | DOM | Regulated tell-tales shall use UN R121 colours and conditions and shall never indicate a condition that is not active except during a bulb check. | Driver feedback is a homologation and safety-of-use requirement. | QM / High | `REQ-BODY-EXT-030`, `REQ-BODY-EXT-042`; UN R121 | Inspection / HIL tell-tale harness | `SCN-BODY-EXT-013`, `SCN-BODY-EXT-030` |
| DOM-EXT-004 | DOM | Exterior courtesy lighting (welcome, goodbye) shall be non-flashing, smooth-faded, restricted to permitted lamps and battery-protected; ESS shall activate only under the UN R48 6.23 conditions. | Prevents misuse of courtesy lamps and false emergency signals. | QM / Medium | `REQ-BODY-EXT-024`, `REQ-BODY-EXT-039`, `REQ-BODY-EXT-040`, `REQ-BODY-EXT-041`; `REQ-BCM-LIGHT-007` | Vehicle test / HIL | `SCN-BODY-EXT-020`, `SCN-BODY-EXT-029`, `SCN-BODY-EXT-030` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-EXT-001 | SWE.1 / SWE.3 | In READY and AUTO, sample ambient illuminance at 100 ms (illustrative), qualify darkness with 3-of-5 samples (illustrative), reject transients shorter than 300 ms (illustrative) and command low beam ON within 300 ms (illustrative; UN R48 Annex 13 limit 2 s below 1,000 lx). | Debounce suppresses overpass flicker while meeting the legal ON response. | QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-038`; `REQ-BCM-LIGHT-001`, `REQ-LIGHT-BEAM-002` | SIL / HIL with programmable light source | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-021` |
| ALG-EXT-002 | SWE.1 / SWE.3 | Apply hysteresis with turn-ON illuminance 1,200 lx (illustrative, >= 1,000 lx) and turn-OFF illuminance 4,500 lx (illustrative, <= 7,000 lx); after bright ambient return keep dipped beam ON for an exit delay of 15-60 s (illustrative, within the > 5 s and <= 300 s legal window). | Prevents threshold chatter at dawn and tunnel exits. | QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-038`; `REQ-BCM-LIGHT-002` | SIL / HIL / vehicle tunnel test | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-021` |
| ALG-EXT-003 | SWE.1 / SWE.3 | Check rain/light sensor plausibility (range, stuck value, rate of change, narrow-angle tunnel vs wide-angle ambient agreement); if invalid for more than 1 s (illustrative), disable AUTO, fail-to-ON dipped beam when switch is AUTO or follow manual state, illuminate the AUTO-unavailable indication and store a DTC; resume AUTO only after 3 s (illustrative) of valid data. | Fail-to-ON is safer than fail-to-OFF in darkness; plausibility rejects stuck or saturated sensors. | QM / High | `REQ-BODY-EXT-037`, `REQ-BODY-EXT-022`; `REQ-BCM-LIGHT-004`; `SCN-BODY-EXT-022` | HIL fault injection / SIL unit test | `SCN-BODY-EXT-022`, `SCN-BODY-EXT-027` |
| ALG-EXT-004 | SWE.1 / SWE.3 | Give manual light switch positions OFF, POS, LOW, HIGH priority over AUTO within one 50 ms processing cycle (illustrative), permit AUTO re-engagement at any time, and enforce lamp precedence brake > low beam > position > high beam > fog > DRL > parking, including DRL re-ON above 15 km/h or after 100 m (UN R48 6.19.7.2) and DRL suppression next to a direction indicator (6.19.7.6/7). | Driver override is mandatory under UN R48 6.2.7.6 and prevents illegal combinations or masked indicators. | QM / High | `REQ-BODY-EXT-012`, `REQ-BODY-EXT-014`, `REQ-BODY-EXT-015`, `REQ-BODY-EXT-020`, `REQ-BODY-EXT-021`; `REQ-BCM-LIGHT-003`, `REQ-LIGHT-BEAM-008` | HIL / bench switch sequence test | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-013`, `SCN-BODY-EXT-016` |
| ALG-EXT-005 | SWE.1 / SWE.3 | Flash turn indicators and hazard warning in phase at 90 +/- 30 flashes per minute (UN R48 6.5.9, 6.6.7.1); give hazard priority over turn and keep hazard operable when propulsion cannot operate (UN R48 6.6.9); enable high beam only with low beam active and switch all high beams OFF on dip or glare detection (6.1.7.1, 6.1.9.3.5); activate ESS only above 50 km/h (UN R48 6.23) with an emergency braking signal. | Conspicuity timing, glare avoidance and hazard availability are regulatory. | ASIL B (illustrative; pending HARA) / High | `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-018`, `REQ-BODY-EXT-041`; `REQ-BCM-LIGHT-005`, `REQ-LIGHT-BEAM-007` | HIL flash-rate measurement / vehicle test | `SCN-BODY-EXT-014`, `SCN-BODY-EXT-015`, `SCN-BODY-EXT-030` |
| ALG-EXT-006 | SWE.1 / SWE.3 | Detect LED open-load, short-to-ground, short-to-battery and overcurrent by comparing current-sense feedback with the commanded setpoint only during PWM on-time, debounce for 3 consecutive samples or 200 ms (illustrative), disable the affected channel, keep unaffected channels active, report fault status and request the failure tell-tale. | PWM/off-phase sampling causes false open-load indications; channel isolation preserves remaining light. | ASIL B (illustrative; `REQ-BODY-EXT-013`, `REQ-BODY-EXT-035`) / High | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-035`; `REQ-BCM-LIGHT-006`, `REQ-LIGHT-BEAM-010` | Bench open/short fault injection / HIL | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-023`, `SCN-BODY-EXT-027` |
| ALG-EXT-007 | SWE.1 / SWE.3 | On BCM request timeout (100 ms illustrative), loss of LIN/CAN frames, driver reset or overtemperature, apply the defined limp-home state within 100 ms (illustrative): retain low beam and position lamps at fallback intensity when hardware limp-home is asserted, keep hardwired stop/turn/position paths while supply > 6.5 V (illustrative), extinguish high beam, fog and welcome, and require a fresh valid request after recovery. | Bounds exposure to communication and control-path loss without uncontrolled glare or darkness. | ASIL A (illustrative; pending HARA) / High | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-027`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-034`; `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-006`, `REQ-LIGHT-BEAM-011` | HIL fault injection / bench limp-home test | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-019`, `SCN-BODY-EXT-023`, `SCN-BODY-EXT-024` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-EXT-001 | SYS.1 | Automatic low-beam ON response shall not exceed the UN R48 Annex 13 limit of 2 s below 1,000 lx and OFF delay shall be > 5 s and <= 300 s above 7,000 lx; the 300 ms ON target is an illustrative engineering target. | Separates legal envelope from OEM calibration target. | QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`; UN R48 Annex 13 | HIL timing measurement / vehicle test | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-021` |
| NFR-EXT-002 | SYS.2 | Lamp command application within the driver <= 50 ms (illustrative), status feedback cycle 20 ms (illustrative), LIN request 20 ms (illustrative), CAN FD vehicle signals 20 ms (illustrative), and fault-to-limp-home <= 100 ms (illustrative). | Deterministic end-to-end latency keeps the vehicle-level response inside the legal envelope. | ASIL B (illustrative) / High | `REQ-BCM-LIGHT-001`, `REQ-LIGHT-BEAM-001`, `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-010`; `IF-BCM-LIGHT-001` | HIL timing / WCET analysis | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-018` |
| NFR-EXT-003 | SWE.1 | `ExtLight_MainFunction` WCET <= 2 ms and RAM <= 4 KB, ROM <= 32 KB (all illustrative); static allocation only, no dynamic memory in safety-related units; quiescent current per lamp ECU <= 100 microamps in sleep (illustrative) and sleep entry within 2 s / wake restore within 200 ms (illustrative). | Bounds CPU load, memory and battery drain for always-connected lamp nodes. | QM / Medium | `REQ-BODY-EXT-025`, `REQ-BODY-EXT-044`; `SCN-BODY-EXT-026` | Static analysis / bench current measurement | `SCN-BODY-EXT-020`, `SCN-BODY-EXT-026` |
| NFR-EXT-004 | SWE.3 | Load shedding shall progress in defined priority order (welcome/goodbye first, then DRL and dimming) below 9 V (illustrative); brake, turn, position and required low beam remain available while supply > 6.5 V (illustrative), and outputs switch OFF with an undervoltage DTC below 6.5 V; normal operation restores only after supply > 9 V for 500 ms (illustrative). | Protects cold-crank and weak-battery starting while preserving safety-relevant signals. | QM / High | `REQ-BODY-EXT-026`, `REQ-LIGHT-BEAM-004`, `REQ-LIGHT-BEAM-008`; `SCN-BODY-EXT-025` | Programmable-supply bench test / HIL | `SCN-BODY-EXT-017`, `SCN-BODY-EXT-025` |
| NFR-EXT-005 | SWE.4 | Confirm DTCs after 40 fault-free operation cycles (illustrative, AUTOSAR Dem healing) and report no unintended lamp activation during EMC immunity testing to the OEM test plan (ISO 16750-2 supply transients). | Deterministic healing avoids latent faults and false service visits; EMC immunity prevents phantom lighting. | QM / Medium | `REQ-BODY-EXT-026`, `REQ-BODY-EXT-028`; `SCN-BODY-EXT-027` | HIL / EMC bench / Dem inspection | `SCN-BODY-EXT-017`, `SCN-BODY-EXT-027` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-EXT-001 | SYS.2 / SWE.2 | `IF-BCM-LIGHT-001` carries exterior lamp requests (low beam, high beam, DRL, position, turn L/R, brake, reverse, fog, welcome/goodbye) from `SWC-BCM-LIGHT` to the lighting driver over LIN at 20 ms (illustrative); `IF-LIGHT-BEAM-001`/`002` carry mode and auto-light requests with request counter and CRC, with E2E check before actuation and 100 ms (illustrative) timeout. | Integrity protection and supervision prevent corrupted or stale commands from changing lamp state. | ASIL B (illustrative) / High | `REQ-BODY-EXT-027`, `REQ-LIGHT-BEAM-005`; `IF-BCM-LIGHT-001`, `IF-LIGHT-BEAM-001`, `IF-LIGHT-BEAM-002` | HIL fault injection / E2E unit test | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-024` |
| IF-EXT-002 | SYS.2 / SWE.2 | `IF-BCM-LIGHT-003` carries ambient illuminance and validity from the rain/light sensor over LIN at 100 ms (illustrative) with 1 s (illustrative) timeout; `IF-BCM-LIGHT-002` carries per-lamp status, open load, short and overtemperature feedback at 100 ms (illustrative) with 1 s timeout; `IF-BCM-LIGHT-007` carries vehicle speed over CAN FD at 20 ms (illustrative). | Bounded freshness of sensor and feedback signals enables deterministic fallback. | QM / High | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-027`; `IF-BCM-LIGHT-002`, `IF-BCM-LIGHT-003`, `IF-BCM-LIGHT-007` | HIL timeout injection / bus trace | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-024` |
| IF-EXT-003 | SYS.2 / SWE.2 | `IF-BCM-LIGHT-004` carries tell-tale requests to the instrument cluster over CAN FD at 50 ms plus event (illustrative); `IF-LIGHT-BEAM-006`/`IF-LIGHT-BEAM-010` style status feedback publishes applied lamp state, duty, fade status, limp-home flag and fault summary at 20 ms (illustrative) with E2E protection on safety-relevant states. | Closes the control loop between requested, applied and displayed lamp state. | ASIL B (illustrative) / High | `REQ-BODY-EXT-030`, `REQ-BODY-EXT-042`; `REQ-LIGHT-BEAM-010`; `IF-BCM-LIGHT-004`, `IF-LIGHT-BEAM-006` | HIL interface test / tell-tale harness | `SCN-BODY-EXT-013`, `SCN-BODY-EXT-023` |
| IF-EXT-004 | SYS.2 / SWE.1 | Diagnostics use ISO 14229-1 UDS 0x19 (DTC/status), 0x14 (clear), 0x22 (freeze frame), 0x2E (configuration write in secured session only), 0x2F (output override, standstill only), 0x31 (lamp self-test), 0x27/0x29 (SecurityAccess), plus UDSonLIN for lamp nodes; LIN auto-addressing uses position discovery per `REQ-BODY-EXT-031`. | Standard diagnostic access must not become an unauthorised actuator path. | QM / Medium | `REQ-BODY-EXT-028`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-045`; `REQ-BCM-LIGHT-009`, `REQ-LIGHT-BEAM-009` | HIL diagnostic test / security negative test | `SCN-BODY-EXT-024`, `SCN-BODY-EXT-027`, `SCN-BODY-EXT-028` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-EXT-001 | SYS.1 | Safety Goal: prevent loss of minimum forward and rear visibility and prevent unintended glare or misleading signalling during darkness, tunnels and manoeuvres (item-level HARA to confirm final ASIL allocations). | Loss of low beam or stop/turn signalling is a high-severity hazard; glare from unintended high beam is a hazard to other road users. | ASIL B / ASIL A (illustrative; pending HARA) / High | `REQ-BODY-EXT-013`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-019`, `REQ-BODY-EXT-035`; ISO 26262-3 | HARA / FTA / FMEA / vehicle test | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-016`, `SCN-BODY-EXT-023` |
| SF-EXT-002 | SYS.2 | TSR: on loss of BCM-driver communication, driver reset, or single low-beam channel failure, enter the defined limp-home state within 100 ms (illustrative), keep the remaining low beam or backup beam active and request the failure tell-tale; FTTI <= 300 ms (illustrative) for low-beam degradation, with safe state = degraded-partial or fail-safe replacement per UN R48 5.12.1/5.24. | Bounds fault exposure and preserves a usable light signal. | ASIL B (illustrative; FTTI 300 ms illustrative) / High | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-035`; `REQ-LIGHT-BEAM-006`; `StR-BODY-EXT-005` | HIL fault injection / FTA | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-023`, `SCN-BODY-EXT-024` |
| SF-EXT-003 | SWE.1 | SSR: verify E2E CRC and rolling counter on lamp mode and auto-light requests before actuation, check sensor plausibility (range, stuck, rate) and lamp feedback freshness, fail-to-ON dipped beam on sensor fault in AUTO, and report Dem events with freeze-frame data; freedom from interference between QM welcome/animation and ASIL B lamp paths by task and memory partitioning. | Prevents corrupted commands and QM animation from violating safety lamp outputs. | ASIL B (illustrative) / High | `REQ-BODY-EXT-029`, `REQ-BODY-EXT-037`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`; `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-010` | SIL fault injection / static FFI analysis | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-022` |
| SF-EXT-004 | SWE.3 | Module safety mechanism: dual-inverted storage of the critical low-beam and stop-lamp enable flags (enable and inverse_enable compared before every `Rte_Write`), channel-wise open-load debounce synchronised to PWM on-time, and immediate high-beam inhibit on timeout or fault. | Detects single-bit corruption of safety enables and avoids false open-load diagnosis during PWM off-time. | ASIL B / ASIL A (illustrative) / High | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-033`; `REQ-LIGHT-BEAM-007`, `REQ-LIGHT-BEAM-011` | Unit test / fault injection at module boundary | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-023` |
| SF-EXT-005 | SWE.4 | Code-level safety guard: explicit initialization of all state and fault structures, bounded loops over a fixed channel count, E2E check + dual-inverted enable comparison before any lamp output write, Dem_SetEventStatus reporting on invalid or implausible input, and safe-state default on every `else` branch. | Defensive C patterns satisfy MISRA C:2025 / CERT C and ensure a defined safe state. | ASIL B (illustrative) / High | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-032`; `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-006` | Static analysis / MC/DC unit test | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-022` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-EXT-001 | HWE.1 | The rain/light sensor shall provide ambient illuminance, narrow-angle tunnel channel, rain status and a validity flag over LIN (or PWM plus LIN diagnostics), mounted behind the windscreen near the rear-view mirror; light switches and hazard switch shall be hardwired or LIN inputs with wake capability. | Sensor validity and mounting position underpin UN R48 Annex 13 compliance and hazard wake. | QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-037`; `IF-BCM-LIGHT-003`, `IF-BCM-LIGHT-006` | Bench sensor test / schematic inspection | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-026` |
| HWE-EXT-002 | HWE.2 | Lamp outputs shall use constant-current LED drivers, high-side switches or low-side/matrix managers with current-sense feedback, PWM dimming and soft-start; an H-bridge is not the default output stage for unidirectional LED loads. Optional hardware limp-home line (LH pin or discrete PWM/enable) shall drive a defined fallback pattern when the primary control path fails. | Current regulation and sense feedback enable open-load detection; hardware fallback survives MCU loss. | ASIL A (illustrative) / High | `REQ-BODY-EXT-013`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-033`; `REQ-LIGHT-BEAM-003`, `REQ-LIGHT-BEAM-006`; `IF-LIGHT-BEAM-007` | Bench waveform / limp-home test / schematic review | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-023`, `SCN-BODY-EXT-025` |
| HWE-EXT-003 | HWE.3 | Drivers shall implement cycle-by-cycle overcurrent limit, output under/overvoltage protection, open-pin monitoring, undervoltage lockout and thermal warning/derating; TI TPS92682-Q1 typical thermal warning > 150 degC and shutdown > 175 degC are vendor claims, not universal limits. | Protects harness, LED strings and driver silicon and preserves partial lighting by derating. | QM / High | `REQ-BODY-EXT-033`, `REQ-BODY-EXT-034`; `REQ-LIGHT-BEAM-004` | Thermal chamber / bench fault injection | `SCN-BODY-EXT-017`, `SCN-BODY-EXT-023`, `SCN-BODY-EXT-025` |
| HWE-EXT-004 | HWE.1-HWE.3 | Power supply shall cover 9-16 V nominal operation and ISO 16750-2:2023 code C cold-crank and load-dump transients with reverse-polarity protection; hardwired brake and local stop/turn/position fallback paths shall remain active above the 6.5 V keep-alive threshold (illustrative); LIN daisy-chain or SNPD node discovery shall tolerate a single node fault where fitted. | Supply continuity and node isolation maintain regulated signals during cranking and bus faults. | ASIL A (illustrative; thresholds illustrative) / High | `REQ-BODY-EXT-026`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-044`; `REQ-LIGHT-BEAM-011` | Programmable-supply bench / daisy-chain fault injection | `SCN-BODY-EXT-017`, `SCN-BODY-EXT-024`, `SCN-BODY-EXT-025` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-EXT-001 | SYS.1 | The vehicle shall provide automatic and manual exterior lighting that meets UN R48 Annex 13 switching bands and response times, regulated flash rates and tell-tales, and shall preserve minimum visibility and signalling under sensor, actuator, communication and supply faults. | Customer-visible function and safety intent at vehicle level. | ASIL B / ASIL A / QM by function (illustrative) / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-013`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-019`, `REQ-BODY-EXT-035` | Vehicle test / HIL / regulatory inspection | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-018`, `SCN-BODY-EXT-021` |
| SYS1-EXT-002 | SYS.1 | Vehicle-level timing: automatic dipped-beam ON <= 2 s below 1,000 lx (UN R48 Annex 13), OFF delay > 5 s and <= 300 s above 7,000 lx, all stop lamps ON simultaneously within 100 ms (illustrative), and hazard availability with propulsion OFF. | Bounds driver-visible reaction and regulatory compliance. | ASIL A / QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-019`, `REQ-BODY-EXT-036` | Vehicle timing measurement / HIL | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-016`, `SCN-BODY-EXT-030` |
| SYS2-EXT-001 | SYS.2 | Allocate automatic light control, mode arbitration, LIN master schedule, fail-safe supervision, tell-tale requests and diagnostics to BCM/`SWC-BCM-LIGHT`; allocate channel current control, PWM soft-start, E2E supervision, open-load detection and local limp-home to lighting driver/`SWC-LIGHT-BEAM`; allocate camera-based AFS to the headlamp control unit where fitted. | Maps system functions to ECUs, SWCs and hardware elements per ASPICE 4.1 SYS.2/SYS.3. | ASIL B / ASIL A / QM (illustrative) / High | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-027`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-043`; `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM` | Architecture review / HIL integration | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-022`, `SCN-BODY-EXT-024` |
| SYS2-EXT-002 | SYS.2 | Define system interfaces and timeouts: LIN lamp command and feedback 20 ms/100 ms (illustrative), RLS 100 ms/1 s (illustrative), CAN FD vehicle signals 20 ms/100 ms (illustrative), CAN frame timeout 100 ms (illustrative) and LIN timeout 200 ms (illustrative), with stale-value discard and three consecutive valid cycles (illustrative) before normal control resumes. | Deterministic supervision bounds exposure to stale or missing signals. | ASIL B (illustrative for safety lamp paths) / High | `REQ-BODY-EXT-027`, `REQ-BCM-LIGHT-004`; `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-006`; `IF-BCM-LIGHT-001`..`IF-BCM-LIGHT-004` | HIL timeout injection / bus trace | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-024` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-EXT-001 | SWE.1 | `SWC-BCM-LIGHT` shall read the debounced light switch, ambient illuminance, power mode, vehicle speed, crash signal and lamp feedback, compute the lamp mode and tell-tale requests, validate RLS plausibility and feedback age, and notify DEM on invalid or failed signals. | Specifies observable software behaviour independent of implementation. | ASIL B / QM (illustrative) / High | `REQ-BCM-LIGHT-001`..`REQ-BCM-LIGHT-009`; `REQ-BODY-EXT-037` | SIL / requirements review | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| SWE1-EXT-002 | SWE.1 | `SWC-LIGHT-BEAM` shall validate E2E CRC, counter, value range and 100 ms timeout (illustrative) on BCM requests, apply lamp precedence and PWM soft-start (100 ms on / 150 ms off, illustrative), enforce high-beam inhibit, detect LED open/short faults in PWM on-time and report status at 20 ms (illustrative), applying limp-home on timeout or fault. | Makes safety mechanisms and degradation behaviour verifiable in software. | ASIL B / ASIL A (illustrative) / High | `REQ-LIGHT-BEAM-001`..`REQ-LIGHT-BEAM-011`; `REQ-BODY-EXT-033` | SIL / unit test / HIL | `SCN-LIGHT-BEAM-001`, `SCN-LIGHT-BEAM-004`, `SCN-LIGHT-BEAM-007` |
| SWE2-EXT-001 | SWE.2 | Partition `SWC-BCM-LIGHT` and `SWC-BCM-DIAG` in the BCM and `SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG` and `SWC-LIGHT-WELCOME` in the lamp ECU over AUTOSAR Classic RTE/VFB; map `P-RlsAmbient`, `P-ExtLampReq`, `P-LampFeedback`, `P-TelltaleReq` and `P-LampChCtrl` to Com/LinIf, Dem, Dcm, NvM, IoHwAb and the LED driver CDD, and schedule safety lamp runnables in a higher-priority 20 ms task than QM welcome/animation. | AUTOSAR layering and task partitioning provide freedom from interference and deterministic timing. | ASIL B / QM / High | `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`; `IF-BCM-LIGHT-001`..`IF-BCM-LIGHT-007`, `IF-LIGHT-BEAM-001`..`IF-LIGHT-BEAM-008` | Integration test / RTE configuration inspection | `SCN-BCM-LIGHT-001`, `SCN-LIGHT-BEAM-002` |
| SWE3-EXT-001 | SWE.3 | Implement `ExtLight_MainFunction` (20 ms illustrative) and `ExtLight_AutoLight` (100 ms illustrative) with explicit mode state, hysteresis thresholds, 3-of-5 ON qualification (illustrative), exit-delay timer, dual-inverted safety enable storage, channel fault counters and defined error return codes (`EXT_OK`, `EXT_E_INVAL`, `EXT_E_E2E`, `EXT_E_TIMEOUT`, `EXT_E_FAULT`). | Detailed design makes state transitions and error handling testable at unit level. | ASIL B (illustrative) / High | `REQ-BCM-LIGHT-001`..`REQ-BCM-LIGHT-008`; `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-006` | Unit test / MCDC | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002`, `SCN-LIGHT-BEAM-004` |
| SWE3-EXT-002 | SWE.3 | Implement lamp-channel control and diagnosis with a static const channel map, PWM on-time-gated current comparison, 3-sample fault debounce (illustrative), per-channel disable without affecting unaffected channels, thermal derating ceiling and limp-home request via `IF-LIGHT-BEAM-007`. | Bounded static tables and per-channel isolation support ASIL B integrity and diagnosability. | ASIL B / ASIL A (illustrative) / High | `REQ-LIGHT-BEAM-003`, `REQ-LIGHT-BEAM-004`, `REQ-LIGHT-BEAM-009`, `REQ-LIGHT-BEAM-010`, `REQ-LIGHT-BEAM-011` | Unit test / bench fault injection | `SCN-LIGHT-BEAM-003`, `SCN-LIGHT-BEAM-004`, `SCN-BODY-EXT-023` |
| SWE4-EXT-001 | SWE.4 | Implement safety-related lamp guards in MISRA C:2025 / CERT C compliant C using static allocation, explicit initialization, fixed-bound loops, named constants, E2E CRC/counter check and dual-inverted enable comparison before actuation, with `Dem_SetEventStatus` calls on sensor plausibility and E2E failure. | Code-level rules prevent undefined behaviour and detect single-point corruption. | ASIL B (illustrative) / High | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-037`; `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-006` | Static analysis / MISRA check / unit test | `SCN-BODY-EXT-018`, `SCN-BODY-EXT-022` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-EXT-001 | SYS.2 / SWE.1 | Accept lighting commands only from authorised senders and message identifiers; reject out-of-range, unauthenticated or replayed lighting requests, remote welcome/goodbye requests without timeout, and log rejected security events per ISO/SAE 21434 and UN R155. | Spoofed commands could extinguish low beam at night or dazzle with high beam. | QM / High | `REQ-BODY-EXT-029`, `REQ-BODY-SYS-015` | Penetration test / negative HIL test | `SCN-BODY-EXT-019`, `SCN-BODY-EXT-028` |
| SEC-EXT-002 | SWE.1 / SWE.2 | Reject unauthenticated UDS 0x2E/0x2F/0x31 and LIN auto-addressing or configuration frames after production lock; require SecurityAccess 0x27 or 0x29 authenticated session and standstill for diagnostic lamp override, and inhibit override while the vehicle is moving. | Prevents persistent calibration or addressing tampering and unsafe actuator override. | QM / High | `REQ-BODY-EXT-028`, `REQ-BODY-EXT-045`, `REQ-BODY-EXT-029`; `REQ-BCM-LIGHT-009`, `REQ-LIGHT-BEAM-009` | Security negative test / diagnostic HIL | `SCN-BODY-EXT-027`, `SCN-BODY-EXT-028` |
| SEC-EXT-003 | SYS.2 / SWE.3 | Protect variant coding and lamp channel mapping with CRC in NvM; on invalid configuration apply the documented default mapping, reject the configuration and report a DTC; validate E2E freshness before any limp-home bypass or hardware LH line assertion. | Corrupted coding or forged bypass must not light the wrong lamp or defeat the safe state. | QM / High | `REQ-BODY-EXT-045`, `REQ-BODY-SYS-029`; `REQ-LIGHT-BEAM-009`, `IF-LIGHT-BEAM-007` | Unit test / fault injection / inspection | `SCN-BODY-EXT-024`, `SCN-BODY-EXT-028` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-EXT-002 | Functional and algorithmic chain record for exterior lighting, DOM -> SWE.4 | `REQ-BODY-EXT-011`, `REQ-BCM-LIGHT-001`, `REQ-LIGHT-BEAM-002` | HIL / SIL / unit test |
| SYS.1 | SYS1-EXT-001 | Vehicle provides automatic/manual low beam within UN R48 Annex 13 bands, regulated flash and tell-tales, and minimum visibility under faults. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-013`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-019` | Vehicle test / regulatory inspection |
| SYS.2 | SYS2-EXT-001 | Allocate ALC, arbitration, LIN master and supervision to BCM/`SWC-BCM-LIGHT`; channel control, E2E, open-load detection and local limp-home to `SWC-LIGHT-BEAM`. | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-027`; `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM` | Architecture review / HIL integration |
| SWE.1 | SWE1-EXT-001 | `SWC-BCM-LIGHT` computes lamp mode with 3-of-5 darkness qualification, E_on/E_off hysteresis, exit delay and manual priority; reports DEM faults. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-003`, `REQ-BCM-LIGHT-004` | SIL / requirements test |
| SWE.2 | SWE2-EXT-001 | RTE/VFB ports `P-RlsAmbient`, `P-ExtLampReq`, `P-LampFeedback`, `P-TelltaleReq` map through Com/LinIf, Dem and IoHwAb to the lamp CDD. | `IF-BCM-LIGHT-001`..`IF-BCM-LIGHT-004`; `IF-LIGHT-BEAM-001`..`IF-LIGHT-BEAM-006` | Integration test / RTE inspection |
| SWE.3 | SWE3-EXT-001 | `ExtLight_MainFunction` and `ExtLight_AutoLight` implement state transitions, debounce counters, dual-inverted enables, channel fault counters and error return codes. | `REQ-BCM-LIGHT-001`..`REQ-BCM-LIGHT-008`; `REQ-LIGHT-BEAM-005` | Unit test / MCDC |
| SWE.4 | SWE4-EXT-001 | Static-const calibration table, bounded loop, plausibility check, E2E CRC/counter guard, dual-inverted comparison and Dem reporting before output write. | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-037`; `REQ-LIGHT-BEAM-005` | Static analysis / unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-EXT-003 | ISO 26262 safety chain record for exterior lighting, Safety Goal -> code guard | `REQ-BODY-EXT-013`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-035` | HARA / FTA / fault injection |
| SYS.1 | SF-EXT-001 | Safety Goal: prevent loss of minimum forward/rear visibility and unintended glare or misleading signalling. | ASIL B / ASIL A (illustrative; pending HARA) | `REQ-BODY-EXT-013`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-019`, `REQ-BODY-EXT-035` | HARA / FTA / vehicle test |
| SYS.2 | SF-EXT-002 | TSR: limp-home within 100 ms (illustrative) on communication loss or channel failure, remaining beam/substitute active, failure tell-tale; FTTI <= 300 ms (illustrative). | ASIL B / FTTI <= 300 ms (illustrative) | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-035`; `REQ-LIGHT-BEAM-006` | HIL fault injection / FTA |
| SWE.1 | SF-EXT-003 | SSR: E2E CRC/counter verification, sensor plausibility, feedback freshness, fail-to-ON dipped beam on sensor fault, FFI between QM animation and safety lamps. | ASIL B (illustrative) | `REQ-BODY-EXT-037`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`; `REQ-LIGHT-BEAM-005` | SIL fault injection / FFI analysis |
| SWE.3 | SF-EXT-004 | Dual-inverted safety enable storage, PWM on-time-gated open-load debounce, immediate high-beam inhibit on timeout/fault. | ASIL B / ASIL A (illustrative) | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-033`; `REQ-LIGHT-BEAM-007`, `REQ-LIGHT-BEAM-011` | Unit test / module fault injection |
| SWE.4 | SF-EXT-005 | Explicit initialization, bounded loops, E2E and dual-inverted guard before output write, Dem_SetEventStatus on invalid input, safe default on every else branch. | ASIL B (illustrative) | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-032`; `REQ-LIGHT-BEAM-006` | Static analysis / MC/DC unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-EXT-004 | Non-functional and interface chain record for exterior lighting, timing -> UDS/DEM | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-028`, `IF-BCM-LIGHT-001` | HIL timing / static analysis |
| SYS.1 | NFR-EXT-001 | ALC ON <= 2 s below 1,000 lx; OFF delay > 5 s and <= 300 s above 7,000 lx (UN R48 Annex 13); 300 ms target illustrative. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036` | HIL timing / vehicle test |
| SYS.2 | NFR-EXT-002 | Driver apply <= 50 ms, status 20 ms, LIN request 20 ms, fault-to-limp-home <= 100 ms (all illustrative). | `REQ-BCM-LIGHT-001`, `REQ-LIGHT-BEAM-001`, `REQ-LIGHT-BEAM-005`, `REQ-LIGHT-BEAM-010` | HIL timing / WCET budget |
| SWE.1 | IF-EXT-002 | RLS 100 ms with 1 s timeout; lamp feedback 100 ms with 1 s timeout; CAN FD speed 20 ms (illustrative). | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-037`; `IF-BCM-LIGHT-002`, `IF-BCM-LIGHT-003` | HIL timeout injection |
| SWE.3 | NFR-EXT-004 | Load shedding below 9 V (illustrative), safety lamps above 6.5 V (illustrative), restore after 500 ms above 9 V (illustrative). | `REQ-BODY-EXT-026`, `REQ-LIGHT-BEAM-004` | Programmable-supply bench test |
| SWE.4 | NFR-EXT-005 | WCET <= 2 ms, RAM <= 4 KB, ROM <= 32 KB (illustrative), static allocation, Dem healing after 40 fault-free cycles (illustrative). | `REQ-BODY-EXT-025`, `REQ-BODY-EXT-028`, `REQ-BODY-EXT-044` | Static analysis / bench current measurement |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-EXT-005 | Hardware and domain chain record for exterior lighting, DOM -> HWE.3 | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-044` | Regulatory inspection / bench test |
| DOM | DOM-EXT-001 | UN R48 installation and Annex 13 automatic switching with UN R148/R149/R150 device approval split. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-033`; UN R48 Annex 13 | Regulatory inspection |
| SYS.1 | SYS1-EXT-001 | Vehicle visibility and signalling function with regulated response and safe degradation. | `REQ-BODY-EXT-013`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-035` | Vehicle test / HIL |
| SYS.2 | SYS2-EXT-002 | LIN/CAN FD signal cycles and timeouts, stale-value discard and fail-safe lighting state. | `REQ-BODY-EXT-027`, `REQ-BCM-LIGHT-004`; `IF-BCM-LIGHT-001` | HIL timeout injection |
| HWE.1 | HWE-EXT-001 | Rain/light sensor with validity flag, narrow/wide ALS channels, hardwired or LIN switches with hazard wake. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-037` | Sensor bench / schematic review |
| HWE.2 | HWE-EXT-002 | Constant-current LED driver, high-side/low-side or matrix stage, current sense, PWM soft-start, hardware limp-home line (no default H-bridge for LEDs). | `REQ-BODY-EXT-013`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-033` | Bench waveform / limp-home test |
| HWE.3 | HWE-EXT-003 | Overcurrent, open-pin, UVLO and thermal warning/derating/shutdown; TI TPS92682-Q1 150/175 degC typical are vendor claims. | `REQ-BODY-EXT-033`, `REQ-BODY-EXT-034`, `REQ-BODY-EXT-026` | Thermal chamber / supply bench |

## Vehicle-to-Stack Context Diagram

Traces `DOM-EXT-001`, `SYS1-EXT-001`, `SYS2-EXT-001`, `SWE1-EXT-001`, `SWE2-EXT-001`, `SWE3-EXT-001` and `SWE4-EXT-001` from driver intent to code-level guards.

```mermaid
flowchart TD
    V["Vehicle and Driver<br/>switch stalk, hazard, brake, ambient light"] --> D["Body Domain<br/>UN R48 R148 R149 R150<br/>DOM-EXT-001"]
    D --> S1["SYS.1 Vehicle Function<br/>ALC, DRL, turn, stop, fog, tell-tales<br/>SYS1-EXT-001"]
    S1 --> S2["SYS.2 Allocation<br/>BCM decision owner, LIN master<br/>lamp ECU channel control<br/>SYS2-EXT-001"]
    S2 --> HWE["HWE.1-HWE.3<br/>RLS, LED driver, current sense<br/>KL30 supply, LH fallback<br/>HWE-EXT-001"]
    S2 --> SWC["SWE.2 SWC Layer<br/>SWC-BCM-LIGHT and SWC-LIGHT-BEAM<br/>AUTOSAR RTE VFB"]
    SWC --> SWE1["SWE.1 Software Requirements<br/>hysteresis, plausibility, E2E, Dem<br/>SWE1-EXT-001"]
    SWE1 --> MOD["SWE.3 Module Design<br/>ExtLight_MainFunction, ExtLight_AutoLight<br/>dual-inverted enables<br/>SWE3-EXT-001"]
    MOD --> CODE["SWE.4 Code Guards<br/>MISRA C 2025, CRC counter, Dem<br/>SWE4-EXT-001"]
```

## System Architecture Diagram

Traces `SYS2-EXT-001`, `SYS2-EXT-002`, `HWE-EXT-001`..`HWE-EXT-004`, `IF-EXT-001`..`IF-EXT-004` and `SF-EXT-002`; shows the rain/light sensor -> BCM -> lighting driver -> LED/load chain and the safe-state path.

```mermaid
flowchart LR
    subgraph SENS["Sensors and switches"]
        RLS["Rain and Light Sensor<br/>ambient lux, tunnel ALS, validity"]
        SW["Light stalk and hazard switch"]
        CANIN["CAN FD vehicle signals<br/>brake, speed, gear, crash"]
        CAM["Front camera and ADAS"]
    end
    subgraph POWER["Power and networks"]
        PWR["KL30 KL15 supply<br/>9-16 V, cold crank"]
        LINBUS["LIN master schedule"]
        CANBUS["CAN FD backbone"]
        LH["Hardware limp-home line<br/>and hardwired brake"]
    end
    subgraph ECUS["ECUs"]
        BCM["BCM<br/>SWC-BCM-LIGHT<br/>ALC and arbitration"]
        HCU["Headlamp Control Unit<br/>AFS and adaptive main beam"]
        LD["Lighting Driver / Lamp ECU<br/>SWC-LIGHT-BEAM<br/>current control and diagnosis"]
        IC["Instrument Cluster<br/>UN R121 tell-tales"]
        DIAG["Dem Dcm and Tester<br/>UDS ISO 14229"]
    end
    subgraph LOADS["Actuators and loads"]
        LED["LED strings and lamp modules<br/>low beam, DRL, stop, turn, fog"]
        SAFE["Safe-state path<br/>degraded partial, limp-home, fail-safe"]
    end
    RLS -->|"LIN 100 ms / validity"| BCM
    SW -->|"hardwired or LIN"| BCM
    CANIN -->|"CAN FD 20 ms"| BCM
    CAM -->|"CAN FD or private"| HCU
    BCM <-->|"CAN FD"| HCU
    BCM -->|"CAN FD tell-tales"| IC
    BCM <-->|"LIN 20 ms command and feedback"| LINBUS
    LINBUS <--> LD
    BCM -->|"discrete LH and brake fallback"| LH
    LH --> LD
    HCU -->|"SPI UART or CAN"| LD
    LD -->|"PWM constant current"| LED
    LD --> SAFE
    LED -->|"current sense feedback"| LD
    BCM <-->|"E2E and Dem events"| DIAG
    LD <-->|"status and DTC"| DIAG
    PWR --> BCM
    PWR --> LD
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-EXT-001`, `ALG-EXT-002`, `ALG-EXT-003`, `ALG-EXT-006`, `ALG-EXT-007` and `SF-EXT-003`: auto-light hysteresis, sensor plausibility fallback, E2E command check and LED open-load detection.

```mermaid
flowchart TD
    A["Sample RLS 100 ms<br/>ambient lux, tunnel ALS, validity"] --> B{"Range, stuck, rate<br/>and dual-channel plausibility"}
    B -->|"invalid over 1 s"| F["Disable AUTO, fail-to-ON low beam<br/>AUTO-unavailable tell-tale, Dem event"]
    F --> F2["Resume AUTO after 3 s valid data"]
    F2 --> A
    B -->|"valid"| C{"Switch manual override"}
    C -->|"POS LOW OFF HIGH"| M["Apply manual priority within 50 ms"]
    C -->|"AUTO"| D["Hysteresis E_on 1200 lx<br/>E_off 4500 lx illustrative"]
    D --> E{"3 of 5 samples dark<br/>and shadow not under 300 ms"}
    E -->|"dark qualified"| G["Command low beam ON<br/>300 ms illustrative target"]
    E -->|"bright"| H{"Exit delay 15-60 s elapsed<br/>legal 5-300 s"}
    H -->|"no"| I["Hold low beam ON"]
    H -->|"yes"| J["Withdraw low beam request"]
    M --> K["E2E CRC counter and 100 ms timeout check"]
    G --> K
    J --> K
    K -->|"invalid or timeout"| L["Limp-home state<br/>fallback low beam and position<br/>high beam fog welcome OFF"]
    K -->|"valid"| N["Apply lamp precedence and PWM soft-start"]
    N --> O{"PWM on-time current sense<br/>below setpoint for 3 samples"}
    O -->|"open load or short"| P["Disable affected channel<br/>keep other channels, Dem and tell-tale"]
    O -->|"normal"| Q["Publish applied state at 20 ms"]
    L --> P
```

## Interaction Sequence Diagram

Traces `ALG-EXT-003`, `ALG-EXT-006`, `ALG-EXT-007`, `IF-EXT-001`..`IF-EXT-003` and `SF-EXT-002`: normal auto-light activation, sensor fault injection, LED open-load fault with limp-home and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant RLS as Rain Light Sensor
    participant BCM as BCM SWC-BCM-LIGHT
    participant RTE as AUTOSAR RTE
    participant DRV2 as Lighting Driver SWC-LIGHT-BEAM
    participant DEM as Dem and Cluster
    participant TST as Tester
    DRV->>BCM: Switch AUTO and READY
    RLS->>BCM: LIN ambient lux and validity 100 ms
    BCM->>BCM: Plausibility and 3 of 5 darkness qualification
    BCM->>RTE: Rte_Write P-ExtLampReq low beam ON with CRC counter
    RTE->>DRV2: IF-BCM-LIGHT-001 command 20 ms
    DRV2->>DRV2: E2E check and PWM soft-start
    DRV2-->>BCM: IF-LIGHT-BEAM-006 applied state and current
    BCM->>DEM: Telltale low beam ON
    Note over RLS,BCM: Fault injection 1: sensor stuck and implausible over 1 s
    RLS--xBCM: Missing or invalid LIN frame
    BCM->>BCM: Sensor timeout and plausibility fail
    BCM->>DRV2: Fail-to-ON low beam request AUTO unavailable
    BCM->>DEM: Dem_SetEventStatus RLS_PLAUS_FAILED and AUTO tell-tale
    DRV2->>DEM: Driver status feedback
    Note over DRV2,BCM: Fault injection 2: low beam LED string open load
    DRV2->>DRV2: PWM on-time current below setpoint 3 samples
    DRV2->>BCM: Open-load fault flag and limp-home active
    BCM->>DEM: Dipped beam failure tell-tale and Dem event
    DRV2->>DRV2: Disable faulted channel keep backup low beam
    RLS->>BCM: Valid lux and validity for 3 s
    BCM->>DRV2: New valid lamp request after recovery
    TST->>BCM: UDS 0x19 read DTC and freeze frame
    BCM-->>TST: DTC status after 40 fault-free cycles healing illustrative
```

## SWC and Software Architecture Diagram

Traces `SWE2-EXT-001`, `IF-EXT-001`..`IF-EXT-004` and `SF-EXT-003`; shows AUTOSAR Classic layers, RTE/VFB, SWCs, runnables and interfaces for BCM and lighting driver.

```mermaid
flowchart TD
    subgraph APP_BCM["BCM Application SWCs"]
        BCL["SWC-BCM-LIGHT<br/>ExtLight_MainFunction<br/>ExtLight_AutoLight"]
        BDIAG["SWC-BCM-DIAG<br/>secured routine gating"]
        BPWR["SWC-BCM-PWR<br/>power mode and load shedding"]
    end
    subgraph APP_LAMP["Lamp ECU Application SWCs"]
        LBEAM["SWC-LIGHT-BEAM<br/>LampCtrl_MainFunction<br/>LampDiag_MainFunction"]
        LDIAG["SWC-LIGHT-DIAG<br/>derating and fault aggregation"]
        LWEL["SWC-LIGHT-WELCOME<br/>QM fade and animation"]
    end
    RTE["AUTOSAR RTE and VFB<br/>P-RlsAmbient P-ExtLampReq P-LampFeedback<br/>P-TelltaleReq P-LampChCtrl"]
    subgraph BSW["AUTOSAR BSW"]
        COM["Com LinIf LinTp CanIf CanTp<br/>E2E protection"]
        DEM["Dem and Dcm<br/>UDS 0x19 0x22 0x2E 0x2F 0x31"]
        NVM["NvM CRC coding map"]
        ECM["EcuM WdgM IoHwAb"]
    end
    MCAL["MCAL<br/>Lin Can Adc Pwm Dio Gpt"]
    CDD["LED Driver CDD and SBC<br/>current sense, limp-home LH pin, hardware fallback"]
    BCL --> RTE
    BDIAG --> RTE
    BPWR --> RTE
    RTE --> LBEAM
    RTE --> LDIAG
    RTE --> LWEL
    BCL --> COM
    LBEAM --> COM
    BCL --> DEM
    LBEAM --> DEM
    LBEAM --> NVM
    BCL --> ECM
    COM --> MCAL
    DEM --> MCAL
    NVM --> MCAL
    MCAL --> CDD
    CDD --> RTE
```

## State Flow and State Machine

Traces `ALG-EXT-001`..`ALG-EXT-007`, `SF-EXT-002` and `SWE3-EXT-001`; operational, degraded, safe and diagnostic states of the exterior lighting controller.

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> MANUAL: valid wake and power RUN
    SLEEP --> HAZARD_WAKE: hazard switch active
    HAZARD_WAKE --> MANUAL: propulsion available
    MANUAL --> AUTO: switch AUTO and valid RLS
    MANUAL --> MANUAL: switch POS LOW OFF HIGH
    MANUAL --> WELCOME_GOODBYE: authenticated unlock or exit
    WELCOME_GOODBYE --> MANUAL: timer expiry or speed above 5 km/h
    AUTO --> AUTO_BRIGHT: ambient above E_off with exit delay
    AUTO --> AUTO_DARK: 3 of 5 samples dark
    AUTO_DARK --> AUTO_BRIGHT: bright for exit delay
    AUTO_BRIGHT --> AUTO_DARK: dark qualified
    AUTO --> SENSOR_FALLBACK: RLS invalid over 1 s
    AUTO_DARK --> SENSOR_FALLBACK: RLS implausible
    SENSOR_FALLBACK --> AUTO: valid RLS for 3 s
    MANUAL --> LOAD_SHED: supply below 9 V
    AUTO_DARK --> LOAD_SHED: supply below 9 V
    LOAD_SHED --> MANUAL: supply above 9 V for 500 ms
    MANUAL --> LIMP_HOME: bus timeout or driver fault
    AUTO_DARK --> LIMP_HOME: LED open load or LH asserted
    LIMP_HOME --> SAFE_OFF: supply below 6.5 V
    LIMP_HOME --> MANUAL: fresh valid request and fault cleared
    SAFE_OFF --> MANUAL: supply restored and propulsion cycle
    MANUAL --> DIAG_OVERRIDE: secured session and standstill
    DIAG_OVERRIDE --> MANUAL: override timer expiry or session end
```

## Module Design and Code-Level Design

**SWE.3 module contract:** `ExtLight_MainFunction` runs at 20 ms (illustrative) with `Rte_Read_P-RlsAmbient`, `Rte_Read_P-LgtSwitch`, `Rte_Read_P-LampFeedback`, `Rte_Read_P-PowerMode`, `Rte_Write_P-ExtLampReq`, `Rte_Write_P-TelltaleReq` and `Dem_SetEventStatus`. `ExtLight_AutoLight` runs at 100 ms (illustrative). Internal data: `ExtLight_StateType` (enum), `ExtLight_CalibType` (static const E_on 1200 lx, E_off 4500 lx, ON qualification 3 of 5, exit delay 20 s, all illustrative), `ExtLight_FaultCnt[EXT_LAMP_CH_MAX]` (fixed bound, PWM on-time gated), `ExtLight_Enable` and `ExtLight_EnableInv` dual-inverted critical storage, exit-delay timer and RLS validity timer. Return codes: `EXT_OK`, `EXT_E_INVAL`, `EXT_E_E2E`, `EXT_E_TIMEOUT`, `EXT_E_FAULT`. Error handling: invalid RLS or E2E failure commands safe fail-to-ON low beam in AUTO, suppresses high beam, reports Dem and never leaves the state undefined; WCET <= 2 ms and RAM <= 4 KB (illustrative). `SWC-LIGHT-BEAM` uses an analogous `LampCtrl_MainFunction` contract with `P-LampChCtrl` and `P-LimpHomHw` per `IF-LIGHT-BEAM-004` / `IF-LIGHT-BEAM-007`.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; all thresholds illustrative):**

```c
/* Static allocation, explicit init, bounded loops, E2E and Dem guards */
#include "ExtLight_Types.h"
#include "Dem.h"

#define EXT_RLS_MIN_LUX_U16      (0U)
#define EXT_RLS_MAX_LUX_U16      (20000U)
#define EXT_DARK_ON_LUX_U16      (1200U)
#define EXT_BRIGHT_OFF_LUX_U16   (4500U)
#define EXT_ON_QUALIFY_U8        (3U)
#define EXT_RLS_TIMEOUT_MS_U16   (1000U)
#define EXT_RLS_RESUME_MS_U16    (3000U)
#define EXT_LAMP_CH_MAX          (4U)

typedef struct {
    uint16 u16_AmbientLux;
    uint16 u16_AgeMs;
    uint8  u8_Valid;
    uint8  u8_Crc;
    uint8  u8_Counter;
} ExtLight_RlsInputType;

static ExtLight_RlsInputType s_Rls;
static uint8 s_u8_DarkSamples;
static uint16 s_u16_RlsFaultMs;
static uint16 s_u16_RlsValidMs;
static uint16 s_u16_LowBeamEnable;
static uint16 s_u16_LowBeamEnableInv;

static uint8 ExtLight_CheckCrc8(const ExtLight_RlsInputType * const p_In)
{
    uint8 u8_Calc = (uint8)(p_In->u16_AmbientLux ^ (uint16)p_In->u8_Counter);
    u8_Calc ^= (uint8)(p_In->u16_AmbientLux >> 8);
    return u8_Calc;
}

ExtLight_ResultType ExtLight_MainFunction(const ExtLight_RlsInputType * const p_Rls,
                                          const uint8 u8_AutoSelected,
                                          uint16 * const p_u16_LowBeamCmd)
{
    ExtLight_ResultType e_Ret = EXT_OK;
    uint8 u8_Idx;

    if ((p_Rls == NULL) || (p_u16_LowBeamCmd == NULL))
    {
        e_Ret = EXT_E_INVAL;
        (void)Dem_SetEventStatus(EXT_DEM_RLS_PLAUS, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        s_Rls = *p_Rls;
        s_u8_DarkSamples = 0U;

        if ((s_Rls.u8_Valid == 0U) ||
            (s_Rls.u16_AgeMs > EXT_RLS_TIMEOUT_MS_U16) ||
            (s_Rls.u16_AmbientLux < EXT_RLS_MIN_LUX_U16) ||
            (s_Rls.u16_AmbientLux > EXT_RLS_MAX_LUX_U16) ||
            (ExtLight_CheckCrc8(&s_Rls) != s_Rls.u8_Crc))
        {
            s_u16_RlsFaultMs += 20U;
            s_u16_RlsValidMs = 0U;
            (void)Dem_SetEventStatus(EXT_DEM_RLS_PLAUS, DEM_EVENT_STATUS_FAILED);
            e_Ret = EXT_E_E2E;
        }
        else
        {
            s_u16_RlsFaultMs = 0U;
            s_u16_RlsValidMs += 20U;
            (void)Dem_SetEventStatus(EXT_DEM_RLS_PLAUS, DEM_EVENT_STATUS_PASSED);

            for (u8_Idx = 0U; u8_Idx < (uint8)EXT_LAMP_CH_MAX; u8_Idx++)
            {
                /* Fixed-bound channel plausibility loop; no dynamic allocation */
                if (s_Rls.u16_AmbientLux <= EXT_DARK_ON_LUX_U16)
                {
                    s_u8_DarkSamples++;
                }
            }
        }

        /* Fail-to-ON in AUTO on sensor fault; resume only after 3 s valid */
        if ((u8_AutoSelected != 0U) &&
            ((s_u16_RlsFaultMs > EXT_RLS_TIMEOUT_MS_U16) ||
             (s_u8_DarkSamples >= EXT_ON_QUALIFY_U8) ||
             (s_u16_RlsValidMs < EXT_RLS_RESUME_MS_U16)))
        {
            s_u16_LowBeamEnable = 0x5A5AU;
            s_u16_LowBeamEnableInv = (uint16)(~s_u16_LowBeamEnable);
        }
        else
        {
            s_u16_LowBeamEnable = 0xA5A5U;
            s_u16_LowBeamEnableInv = (uint16)(~s_u16_LowBeamEnable);
        }

        if (s_u16_LowBeamEnable != (uint16)(~s_u16_LowBeamEnableInv))
        {
            (void)Dem_SetEventStatus(EXT_DEM_ENABLE_CORRUPT, DEM_EVENT_STATUS_FAILED);
            e_Ret = EXT_E_FAULT;
        }
        else
        {
            *p_u16_LowBeamCmd = s_u16_LowBeamEnable;
        }
    }
    return e_Ret;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UN R48 Annex 13 automatic dipped-beam envelope: ON <= 2 s below 1,000 lx, OFF > 5 s and <= 300 s above 7,000 lx, manufacturer discretion between 1,000 and 7,000 lx; manual dipped beam always possible (6.2.7.6). | [UN R48 consolidated 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | Standard |
| UN R48 installation and interlock provisions: 5.12.1, 5.24 fail-safe replacement; 6.2.8.2 / 6.22.8.2 failure tell-tales; 6.5.9 / 6.6.7.1 flash rate 90 +/- 30 flashes per minute; 6.6.9 hazard with propulsion OFF; 6.23 ESS above 50 km/h; 6.24.9 exterior courtesy lamps; UN R121 tell-tale colours. | [UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) | Standard |
| Device regulation split: R148 light-signalling devices, R149 road-illumination devices (4.13 failure signal), R150 retro-reflective devices. R150 is not a source for active lamp control clauses. | [UN R148/R149/R150 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160) | Standard |
| 300 ms automatic low-beam ON target, 100 ms/20 ms cycles, 100-200 ms timeouts, 9 V / 6.5 V thresholds, 100 microamps sleep quiescent current and interim ASIL allocations are OEM/engineering assumptions, not mandated by UNECE or ISO standards. | [Reality-check report](../../../../docs/reality-check/REALITY_CHECK_REPORT.md) | (illustrative) / (assumption) |
| LED open-load detection is harder than for halogen; PWM and freewheeling can cause false open-load indications, so diagnosis is synchronised to PWM on-time with debounce. | [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), [TI TPS92682-Q1](https://www.ti.com/lit/ds/symlink/tps92682-q1.pdf) | Vendor claim / Verified engineering explanation |
| Exterior lamps are unidirectional loads; constant-current LED drivers, high-side or low-side/matrix stages are typical, with an H-bridge reserved for leveling/swivel or bidirectional actuators. | [TI TPS92682-Q1](https://www.ti.com/lit/ds/symlink/tps92682-q1.pdf), [Elmos lighting overview](https://www.elmos.com/fileadmin/elmos-website/landing-pages/virtual-booth/documents/elmos-lighting-2023_01.pdf) | Vendor claim / Verified |
| LIN/CAN FD topology and daisy-chain auto-addressing are architectural choices; use GitHub-renderable `flowchart`, `sequenceDiagram`, `stateDiagram-v2` and avoid deprecated `block-beta` syntax. | [ISO 17987-1](https://www.iso.org/standard/85125.html), [ISO 11898-2](https://www.iso.org/standard/67244.html), [Mermaid block docs](https://mermaid.js.org/syntax/block.html) | Standard / Verified |
| Supplier LED drivers claim ASIL B capability / SEooC development; interim ASIL B/A/QM splits here remain subject to the OEM item HARA. | [Elmos lighting overview](https://www.elmos.com/fileadmin/elmos-website/landing-pages/virtual-booth/documents/elmos-lighting-2023_01.pdf), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | Vendor claim / Standard |

## References

1. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
2. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 (Standard).
3. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
4. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard).
5. [MISRA C:2025](https://www.misra.org.uk/) and [CERT C](https://wiki.sei.cmu.edu/confluence/display/seccode/SEI+CERT+Coding+Standard) - accessed 2026-12-25 (Standard).
6. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [AUTOSAR Dem R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard).
7. [UN R48 consolidated 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) - accessed 2026-12-25 (Standard).
8. [UNECE addenda R121-R140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140) and [UNECE addenda R141-R160 (R148, R149, R150)](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160) - accessed 2026-12-25 (Standard).
9. [ISO 14229-1:2026 UDS](https://www.iso.org/standard/87962.html), [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25 (Standard).
10. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) - accessed 2026-12-25 (Standard).
11. [TI TPS92682-Q1 datasheet](https://www.ti.com/lit/ds/symlink/tps92682-q1.pdf), [TI TIDA034 open-load and limp-home](https://www.ti.com/lit/an/tida034/tida034.pdf), [TI SLDA038 SNPD](https://www.ti.com/lit/an/slda038/slda038.pdf) - accessed 2026-12-25 (Vendor claim).
12. [NXP ASL3417SHN limp-home driver](https://www.nxp.com/docs/en/data-sheet/ASL3417SHN.pdf), [Elmos lighting portfolio](https://www.elmos.com/fileadmin/elmos-website/landing-pages/virtual-booth/documents/elmos-lighting-2023_01.pdf), [HELLA LED headlamp ECUs](https://www.hella.com/techworld/za/technical/automotive-lighting/electronic-control-units-in-contemporary-vehicles-with-led-headlamps) - accessed 2026-12-25 (Vendor claim).
13. [ams OSRAM rain light tunnel sensing](https://ams-osram.com/applications/automotive-mobility/rain-light-tunnel-sensing) - accessed 2026-12-25 (Vendor claim).
14. [Mermaid flowchart documentation](https://mermaid.js.org/syntax/flowchart.html), [Mermaid sequence diagram documentation](https://mermaid.js.org/syntax/sequenceDiagram.html), [Mermaid state diagram documentation](https://mermaid.js.org/syntax/stateDiagram.html) - accessed 2026-12-25 (Verified).
15. Repository baselines: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Function page](../03-functions/exterior-lighting.md), [Deep dive](../deep-dives/exterior-lighting.md), [SWC-BCM-LIGHT](../../../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), [SWC-LIGHT-BEAM](../../../../ecus/lighting-driver/swcs/SWC-LIGHT-BEAM.md), [Reality-check report](../../../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26 (Verified).

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
