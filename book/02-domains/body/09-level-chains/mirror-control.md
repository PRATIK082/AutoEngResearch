# Level Chain - Mirror Control (Body / Front Door Modules)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Body domain / front door module (DDM, PDM) and BCM coordination  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-MIR-001..010`, `SCN-BODY-MIR-001..005`, `StR-BODY-MIR-001..005`, `REQ-DDM-MIR-001..015`, `SWC-DDM-MIR`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434:2021, MISRA C:2025, CERT C)

## Feature scope and assumptions

This level chain decomposes exterior and interior mirror control: X/Y power adjustment, manual and auto power fold/unfold, fold jam and thermal protection, heated glass, electrochromic auto-dimming with reverse override, CRC-protected memory store and recall, reverse kerb tilt, mirror-integrated turn indicator repeater, and camera-monitor system (CMS) readiness and fallback. It traces the body-domain feature requirements `REQ-BODY-MIR-001..010` and scenarios `SCN-BODY-MIR-001..005` to the door-module software requirements `REQ-DDM-MIR-001..015` and `SWC-DDM-MIR` ports, with BCM, passenger door mirror module, interior mirror controller, lamp controller and CMS controller allocated where the canonical page does not allocate the function to `SWC-DDM-MIR`.

Functional safety baseline is QM (body-domain allocation recorded on the canonical mirror page and in `book/02-domains/body/README.md`), with a mirror-replacing CMS flagged as an illustrative ASIL A/B HARA candidate; all FTTI, ASIL, DTC, pin, current and debounce numbers not traced to a cited regulation or vendor service manual are marked `(illustrative)` or `(assumption)`. Non-goals: no new OEM DTC allocation, no type-approval claim, no certification claim for the QM-to-ASIL-B coexistence argument, and no claim of regulated pinch protection for folding mirrors.

**Chain record index (additive, non-canonical identifiers):**

| Chain record | Canonical feature anchor | Canonical scenario anchor |
|---|---|---|
| CH-BODY-MIR-001 | REQ-BODY-MIR-001 | SCN-BODY-MIR-001 |
| CH-BODY-MIR-002 | REQ-BODY-MIR-002 | SCN-BODY-MIR-002, SCN-BODY-MIR-003 |
| CH-BODY-MIR-003 | REQ-BODY-MIR-003 | SCN-BODY-MIR-003 |
| CH-BODY-MIR-004 | REQ-BODY-MIR-004 | SCN-BODY-MIR-004 |
| CH-BODY-MIR-005 | REQ-BODY-MIR-005 | SCN-BODY-MIR-004 |
| CH-BODY-MIR-006 | REQ-BODY-MIR-006 | SCN-BODY-MIR-005 |
| CH-BODY-MIR-007 | REQ-BODY-MIR-007 | SCN-BODY-MIR-005 |
| CH-BODY-MIR-008 | REQ-BODY-MIR-008 | SCN-BODY-MIR-001 |
| CH-BODY-MIR-009 | REQ-BODY-MIR-009 | SCN-BODY-MIR-001..005 |
| CH-BODY-MIR-010 | REQ-BODY-MIR-010 | SCN-BODY-MIR-005 |

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-MIR-001 | DOM | The vehicle shall provide an adequate rearward field of view via adjustable exterior and interior mirrors or an approved CMS device for indirect vision, with activation, default-view and availability behaviour per UNECE R46 para 15.2.1 and 16.1.1 where a CMS replaces a mirror. | Rearward visibility is a legal/regulatory requirement; mirrors must be adjustable from the driving position. | QM / High (CMS HARA candidate ASIL A/B, illustrative) | StR-BODY-MIR-001; REQ-BODY-MIR-001; REQ-BODY-MIR-010 | Inspection, type-approval review, vehicle test | SCN-BODY-MIR-001, SCN-BODY-MIR-005 |
| DOM-MIR-002 | DOM | The OEM feature policy shall provide power fold and auto-fold on lock/unlock, X/Y memory recall for at least two driver profiles and reverse kerb tilt on variants so coded. | Mirror protection in narrow spaces and car washes; multi-driver comfort and kerb visibility. | QM / Medium | StR-BODY-MIR-002; StR-BODY-MIR-004; REQ-BODY-MIR-002; REQ-BODY-MIR-006; REQ-BODY-MIR-007 | Inspection of variant coding, vehicle test | SCN-BODY-MIR-002, SCN-BODY-MIR-005 |
| DOM-MIR-003 | DOM | Exterior mirror-integrated side direction indicators, where fitted, shall flash in phase with the other direction indicators on the same side at 90 +/- 30 flashes per minute (UNECE R48 para 6.5). | Side visibility of turning intention for other road users. | QM / High | UNECE R48 para 6.5; REQ-BODY-MIR-008 | Type-approval inspection, bench phase and frequency measurement | SCN-BODY-MIR-001 |
| DOM-MIR-004 | DOM | Heated mirror glass shall be slaved to the rear-window defogger request as the baseline OEM policy, with low-temperature activation allowed only as a variant option. | Visibility in frost, mist and rain with bounded energy and thermal load. | QM / Medium | StR-BODY-MIR-003; REQ-BODY-MIR-004; REQ-DDM-MIR-007 | Inspection, cold-chamber vehicle test | SCN-BODY-MIR-004 |
| DOM-MIR-005 | DOM | Mirror control shall expose cross-domain interfaces to the BCM/zone controller, HMI/memory switch, lighting controller, CMS monitor and diagnostic tester while respecting body power-mode and network-management policy. | Vehicle-wide coordination of lock state, gear, defogger, memory profiles and service access. | QM / High | REQ-BODY-MIR-009; REQ-BODY-MIR-010; REQ-BODY-SYS-020; IFM-04 | Architecture inspection, integration test | SCN-BODY-MIR-002..005 |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-MIR-001 | SWE.1 / SWE.3 | On a valid adjust request in ACC or RUN, drive the selected X or Y motor while the request is active, apply a direction-change dead time of 100 ms (illustrative), stop within 100 ms (illustrative) at body level and within 50 ms (illustrative) at SWC level after release or invalid request, and stop at the calibrated travel limit without sustained stall current. | Basic rearward-visibility adjustment; prevents gear and motor damage at end stops. | QM / High | REQ-BODY-MIR-001; REQ-DDM-MIR-002; SCN-BODY-MIR-001 | Unit test, HIL motor-bench test, vehicle test | SCN-BODY-MIR-001 |
| ALG-MIR-002 | SWE.1 / SWE.3 | Digitise X/Y position sensors every 10 ms (illustrative), apply a median or low-pass filter, validate against plausible range and movement consistency, and publish `PosX`, `PosY`, `PosValid` every 50 ms (illustrative) and on change; invalidate the affected axis on stuck, open or rail-short readings. | Memory recall and reverse tilt require trustworthy position feedback; failed sensors must not drive the mirror blindly. | QM / High | REQ-DDM-MIR-003; REQ-DDM-MIR-010; REQ-BODY-MIR-006; REQ-BODY-MIR-009; StR-BODY-MIR-004 | Unit test, HIL position sweep, sensor fault injection | SCN-BODY-MIR-001, SCN-BODY-MIR-005 |
| ALG-MIR-003 | SWE.1 / SWE.3 | Drive the fold motor to the end stop by reversing H-bridge polarity within 10 s (illustrative), detect the end stop by stall-current signature, trigger auto-fold on a valid rising edge of `LockState = LOCKED` or `DEADLOCKED` and auto-unfold on `UNLOCKED`, and inhibit fold above 5 km/h (illustrative) unless variant coding permits it. | Protects mirrors when parked; avoids unexpected folding while driving. | QM / High | REQ-BODY-MIR-002; REQ-DDM-MIR-004; REQ-DDM-MIR-005; REQ-DDM-MIR-006; REQ-BODY-DOOR-014 | Unit test, HIL lock-edge test, vehicle test | SCN-BODY-MIR-002 |
| ALG-MIR-004 | SWE.1 / SWE.3 | On fold end-stop timeout, over-current or absence of expected motion, switch off the affected motor within 500 ms (illustrative) at body level and 50 ms (illustrative) at SWC level, allow at most two automatic retries in the same direction, and lock out further fold requests for 3 to 10 min (vendor example) after repeated consecutive cycles. | Prevents fold-motor overheating, mechanism damage and battery drain. | QM / Medium | REQ-BODY-MIR-003; REQ-DDM-MIR-009; StR-BODY-MIR-005 | HIL blocked-mirror and cycle-limit injection, bench thermal test | SCN-BODY-MIR-003 |
| ALG-MIR-005 | SWE.1 / SWE.3 | Energize the mirror heater grid only while a valid rear-window defogger request is active and supply is within 9 V to 16 V (illustrative), switch off at request end or after 15 min maximum continuous on-time (illustrative), and switch off on over-current or over-temperature after 100 ms debounce (illustrative). | Restores glass visibility while limiting thermal load and battery drain. | QM / Medium | REQ-BODY-MIR-004; REQ-DDM-MIR-007; REQ-DDM-MIR-008; StR-BODY-MIR-003 | Unit test, HIL heater load injection, cold-chamber test | SCN-BODY-MIR-004 |
| ALG-MIR-006 | SWE.1 / SWE.3 | Dim the interior electrochromic mirror and fitted exterior electrochromic mirrors from ambient and glare sensor inputs, force all electrochromic elements to high reflectance (clear) while reverse gear is engaged, and default to clear within 1 s (illustrative) on sensor or drive fault. | Reduces headlight glare without leaving the driver with a dark mirror while reversing. | QM / Medium | REQ-BODY-MIR-005; StR-BODY-MIR-001 | Bench optical and sensor test, HIL reverse-signal injection | SCN-BODY-MIR-004 |
| ALG-MIR-007 | SWE.1 / SWE.3 | Store X/Y positions of both exterior mirrors per driver profile (at least two) in CRC-protected NVM; recall only when vehicle speed is below 5 km/h (illustrative) and no manual adjust request is active, with recall tolerance +/- 1.0 degree (illustrative); refuse recall on invalid CRC or implausible feedback and record a DTC. | Repeatable multi-driver visibility without unexpected motion while driving. | QM / Medium | REQ-BODY-MIR-006; REQ-DDM-MIR-014; REQ-DDM-MIR-015; StR-BODY-MIR-004 | Unit test, HIL position feedback test, NVM corruption test | SCN-BODY-MIR-005 |
| ALG-MIR-008 | SWE.1 / SWE.3 | When reverse gear is engaged and reverse tilt is enabled, tilt the passenger-side mirror downward by 5 degrees (vendor example) from its stored position within 3 s (illustrative), hold while reverse remains engaged, and return to the stored position within 3 s (illustrative) after reverse disengages; abort and hold last visible position on sensor fault or boundary overlap with memory recall. | Shows the kerb and rear wheel during parking manoeuvres; avoids conflicting motion requests. | QM / Low | REQ-BODY-MIR-007; REQ-DDM-MIR-014; SCN-DDM-MIR-008 | HIL and vehicle test with position-sensor check | SCN-BODY-MIR-005 |
| ALG-MIR-009 | SWE.1 / SWE.3 | Flash the mirror repeater LED in phase with same-side front and rear indicators, and manage CMS activation on vehicle opening, default field of view, 120 s post-switch-off operation, reactivation within 1 s on front-door opening in the following 300 s and within 7 s thereafter (UNECE R46), removing non-safety overlays and warning the driver when the required view is unavailable. | Regulatory side-indicator phasing and indirect-vision readiness with graceful degradation. | QM / High | REQ-BODY-MIR-008; REQ-BODY-MIR-010; UNECE R46 para 15.2.1 and 16.1.1; UNECE R48 para 6.5 | HIL timing and phase test, display failure injection, type-approval review | SCN-BODY-MIR-001, SCN-BODY-MIR-005 |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-MIR-001 | SYS.2 / SWE.3 | Fault reaction FTTI is 100 ms (illustrative) from fault detection to output de-energization; task periods are 1 ms motor current/control (WCET 150 us per active axis, illustrative), 10 ms command and position (WCET 250 us, illustrative), 20 ms command reception and 50 ms status publication (WCET 300 us, illustrative), 100 ms thermal supervision (WCET 100 us, illustrative). | Deterministic real-time reaction bounds for stall, open load and communication loss. | QM / High | REQ-BODY-MIR-009; REQ-DDM-MIR-009; REQ-DDM-MIR-012; SWC-DDM-MIR | WCET analysis, HIL timing measurement | SCN-BODY-MIR-003, SCN-BODY-MIR-005 |
| NFR-MIR-002 | SWE.3 | Mirror SWC state data shall remain below 384 bytes (illustrative) with static allocation only and no dynamic memory; NVM writes shall be event-driven and asynchronous; ADC slots shall be reserved so window anti-pinch 1 ms sampling is never delayed by mirror conversions (illustrative design rule). | Bounded RAM and freedom from timing interference with higher-criticality window control. | QM, FFI support for ASIL B (illustrative) window anti-pinch / High | REQ-BODY-SYS-026; SWC-DDM-MIR | Static analysis, RAM map inspection, timing trace | SCN-BODY-MIR-003 |
| NFR-MIR-003 | SYS.2 | Command supervision timeout is 100 ms (illustrative) at `SWC-DDM-MIR` and 200 ms (illustrative) for `BCM_Mirror_AdjustReq`, `BCM_Mirror_FoldReq` and `BCM_Mirror_HeatReq`; BCM shall detect passenger door mirror module LIN communication error within 1 s (vendor example B2CCF-04). | Lost LIN/CAN inputs must not leave motors or heater unattended. | QM / High | REQ-BODY-MIR-009; REQ-DDM-MIR-012; REQ-BODY-SYS-020; B2CCF-04 | HIL network-loss injection, timeout measurement | SCN-BODY-MIR-003 |
| NFR-MIR-004 | SYS.2 / HWE | Sleep quiescent current contribution of mirror drive and sensing channels shall be within the door-module sleep budget (illustrative: <= 100 uA per channel, assumption); fold state, adjusted positions and validity flags shall be restored from CRC-protected NVM before accepting commands after sleep/wake or reset. | Flat-battery prevention and predictable position after power cycles. | QM / Medium | REQ-BODY-SYS-002; REQ-BODY-SYS-003; REQ-DDM-MIR-015 | Sleep/wake current measurement, NVM corruption test | SCN-BODY-MIR-002, SCN-BODY-MIR-005 |
| NFR-MIR-005 | SYS.2 | Operating supply range is 9 V to 16 V (illustrative); mirror motors and heater are inhibited below 9 V for 500 ms (illustrative) per ISO 16750-2 voltage conditions, and no automatic motion shall start after wake-up or reset without a new valid command. | Low voltage causes slow or partial motion; surprise motion after wake is a safety nuisance. | QM / High | REQ-BODY-SYS-006; REQ-BODY-SYS-007; REQ-BODY-MIR-009; REQ-DDM-MIR-013 | HIL supply sweep 6 V to 16 V, sleep/wake test | SCN-BODY-MIR-003 |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-MIR-001 | SYS.2 / SWE.2 | BCM/switch panel -> front door modules: `BCM_Mirror_AdjustReq`, `BCM_Mirror_FoldReq`, `BCM_Mirror_HeatReq` on CAN FD `FR_MIRROR_CMD` 0x224 or LIN-Door `LIN_DOOR_CMD` 0x30 (frame IDs illustrative), event plus 50 ms / 100 ms cyclic while active, with E2E Profile 11 or LIN checksum and 200 ms (illustrative) receiver timeout. | Single-source command path with freshness and corruption detection. | QM / High | REQ-BODY-MIR-001..004; REQ-DDM-MIR-001; signal-catalogue.md section 6; IFM-04 | CAN/LIN trace inspection, E2E fault injection | SCN-BODY-MIR-001..004 |
| IF-MIR-002 | SYS.2 / SWE.2 | Front door modules -> BCM: `DM_Mirror_Status` (`PosX`, `PosY`, `PosValid`, `FoldState`, `HeaterState`, `MirFault`) on CAN FD `FR_MIRROR_STATUS` 0x225 or LIN-Door `LIN_DOOR_STATUS` 0x31 (illustrative), 50 ms cyclic plus event, with E2E protection and 300 ms (illustrative) receiver timeout. | HMI, memory coordination and diagnostics need timely mirror status. | QM / High | REQ-BODY-MIR-001; REQ-BODY-MIR-003; REQ-BODY-MIR-009; REQ-DDM-MIR-003; IF-DDM-MIR-005 | Signal trace inspection, HIL status test | SCN-BODY-MIR-001, SCN-BODY-MIR-005 |
| IF-MIR-003 | SWE.1 / SWE.2 | Local switch panel over private LIN supplies debounced `MirrorSelect`, `Axis`, `Dir`, `FoldReq`, `UnfoldReq`, `HeaterReq`, `MemoryRecall`, `MemoryId` in `DDM_MirCmd` (LIN frame 0x24, illustrative); `SWC-DDM-MIR` required ports `IF-DDM-MIR-001`, `IF-DDM-MIR-002`, `IF-DDM-MIR-004`, `IF-DDM-MIR-006`, `IF-DDM-MIR-007` and `IF-DDM-DIAG-004` use E2E Profile 1 (illustrative) with 100 ms (illustrative) freshness limit. | Rejects stale, repeated, conflicting or CRC-invalid switch and bus commands. | QM / High | REQ-DDM-MIR-001; REQ-DDM-MIR-002; REQ-DDM-MIR-003; SCN-DDM-MIR-007 | Unit test, HIL E2E fault injection | SCN-BODY-MIR-001, SCN-BODY-MIR-003 |
| IF-MIR-004 | SYS.2 / SWE.2 | Cross-function inputs: `P-LockState` (`LockState`, `LockStateValid`) from `SWC-DDM-LOCK` via `IF-DDM-MIR-006`, plus BCM/vehicle speed, gear/reverse, defogger request and `PowerMode`; invalid lock state for 500 ms (illustrative) inhibits automatic fold/unfold and sets `FoldState = UNKNOWN`. | Auto-fold, auto-dimming, reverse tilt and heater depend on trusted vehicle state. | QM / High | REQ-BODY-MIR-002; REQ-BODY-MIR-004; REQ-BODY-MIR-005; REQ-BODY-MIR-007; REQ-DDM-MIR-005; REQ-BODY-SYS-020 | HIL invalid-signal injection, integration test | SCN-BODY-MIR-002, SCN-BODY-MIR-004, SCN-BODY-MIR-005 |
| IF-MIR-005 | SYS.2 / SWE.2 | Diagnostics over UDS ISO 14229-1 and UDSonLIN ISO 14229-7: 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation, 0x22 ReadDataByIdentifier, 0x2E WriteDataByIdentifier, 0x2F InputOutputControlByIdentifier (tester-present release illustrative 5 s), 0x31 RoutineControl for fold synchronization/teach, 0x27 SecurityAccess; DTC B2CCF-04 (vendor example) plus illustrative B1A00-11/-12/-13, B1A01-11/-12/-13, B1A02, B1A03-1C/-29, B1A04-11/-12/-13, B1A05-11/-13, B1A06-11/-29, B1A07-16. | Serviceability with freeze-frame data and controlled actuator tests. | QM / Medium | REQ-BODY-MIR-009; REQ-BODY-SYS-013; REQ-DDM-MIR-011; IF-DDM-DIAG-002; dtc-catalogue.md | UDS test, DTC injection and healing test | SCN-BODY-MIR-001..005 |
| IF-MIR-006 | SYS.2 | CMS controller -> monitor and instrument cluster: video stream with link integrity status and driver warning; lighting driver -> mirror repeater lamp current/PWM output in phase with same-side indicators. | Indirect vision readiness warning and legal side-indicator operation. | QM, CMS HARA candidate ASIL A/B (illustrative) / High | REQ-BODY-MIR-008; REQ-BODY-MIR-010; IFM-04 | Display and lamp phase HIL test, failure injection | SCN-BODY-MIR-001, SCN-BODY-MIR-005 |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-MIR-001 | SYS.1 | Safety Goal (HARA candidate, QM baseline): prevent unintended mirror movement or loss of the required field of view while driving, including electrochromic mirrors stuck dark, fold/recall above speed limit and CMS view loss; confirm ASIL allocation by ISO 26262-3:2018 HARA, with candidate ASIL A/B (illustrative) for a mirror-replacing CMS. | Rearward visibility and driver distraction hazards from surprise motion or obscured view. | QM (baseline, HARA assumption); CMS ASIL A/B candidate (illustrative) | StR-BODY-MIR-001; StR-BODY-MIR-005; REQ-BODY-MIR-005; REQ-BODY-MIR-009; REQ-BODY-MIR-010; ISO 26262-3:2018 | HARA, FTA, FMEA, hazard analysis review | SCN-BODY-MIR-003..005 |
| SF-MIR-002 | SYS.2 | TSR (FTTI 100 ms, illustrative): de-energize affected motor and heater outputs and hold the mirror in its last valid visible position within 100 ms (illustrative) on open circuit, short to ground/battery, stall, position-sensor fault or communication timeout; inhibit fold, memory recall and reverse tilt above 5 km/h (illustrative); force electrochromic mirrors clear within 1 s (illustrative) on reverse or fault. | Safe state retains a usable rearward field of view and prevents thermal or electrical hazard. | QM / High | REQ-BODY-SYS-027; REQ-BODY-MIR-003; REQ-BODY-MIR-005; REQ-BODY-MIR-009; REQ-DDM-MIR-010 | HIL fault injection, FTTI measurement, vehicle test | SCN-BODY-MIR-003, SCN-BODY-MIR-004, SCN-BODY-MIR-005 |
| SF-MIR-003 | SWE.1 | SSR: verify E2E CRC/counter/freshness on every command, debounce motor/heater faults for 100 ms (illustrative), validate position plausibility and NVM CRC, report confirmed failures to `SWC-DDM-DIAG`, and keep mirror tasks and variables in a QM partition with memory and timing protection against the coexisting ASIL B (illustrative) window anti-pinch partition. | Freedom from interference and detection of corrupted commands, sensors and stored positions. | QM; FFI support for ASIL B (illustrative) / High | REQ-BODY-SYS-021; REQ-BODY-SYS-026; REQ-DDM-MIR-001; REQ-DDM-MIR-009..012; ISO 26262-6:2018 | SIL fault injection, partition and E2E inspection | SCN-BODY-MIR-003, SCN-BODY-MIR-005 |
| SF-MIR-004 | SWE.3 | Module safety mechanism: dual-inverted safety-enable storage, command-age timeout, stall retry counter and fold cooldown lockout, sensor plausibility gate, safe-state transition on any fault latch, and Dem event reporting with freeze-frame data via `P-FaultEvent`. | Single-point or latent faults in module state must default to outputs off. | QM / High | REQ-DDM-MIR-009; REQ-DDM-MIR-010; REQ-DDM-MIR-011; REQ-DDM-MIR-012; REQ-DDM-MIR-013 | Unit test, SIL fault injection, state coverage | SCN-BODY-MIR-003 |
| SF-MIR-005 | SWE.4 | Code-level safety guard: check E2E and plausibility before writing any H-bridge or heater register, verify inverted-enable consistency, use bounded loops and explicit initialization with static allocation only, and call `Dem_SetEventStatus` on confirmed failure without blocking the 1 ms motor task. | Prevents defensive logic from being bypassed by stale or malformed data. | QM / High | REQ-DDM-MIR-010; REQ-DDM-MIR-012; REQ-BODY-MIR-009; MISRA C:2025; CERT C | Static analysis, unit test, code review | SCN-BODY-MIR-003, SCN-BODY-MIR-005 |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-MIR-001 | HWE.1 | Provide full H-bridges with polarity reversal and current feedback for X, Y and fold motors, plus protected high-side outputs for heater grid and repeater lamp; sample motor current at 1 ms (illustrative) with short-to-ground, short-to-battery and open-load diagnostics; channel current limits and pin assignments are `(illustrative)` / `(assumption)`. | Actuator drive, end-stop stall signature detection and electrical fault containment. | QM / High | REQ-BODY-MIR-001; REQ-BODY-MIR-002; REQ-BODY-MIR-009; REQ-DDM-MIR-011; IF-DDM-MIR-003; IF-DDM-MIR-004 | Schematic inspection, bench current measurement, HIL fault injection | SCN-BODY-MIR-001..003 |
| HWE-MIR-002 | HWE.1 | Provide X/Y position sensing via potentiometer with 4 V to 6 V sensor supply (vendor example, Nissan T33 terminal data) or Hall encoder into a 10-bit ADC channel (illustrative), with rail-short and open-circuit detection and deterministic ADC slot allocation. | Enables closed-loop memory recall, reverse tilt and sensor plausibility. | QM / High | REQ-DDM-MIR-003; REQ-DDM-MIR-010; REQ-BODY-MIR-006; IF-DDM-MIR-002 | ADC sweep bench test, sensor fault injection | SCN-BODY-MIR-005 |
| HWE-MIR-003 | HWE.2 | Door-module SBC/PMIC shall supply the logic and sensor rails from battery-fed mirror circuits (vendor example, Chrysler Pacifica), monitor 9 V to 16 V operating range (illustrative), enforce under-voltage inhibit and hardware pull-down safe-off of motor and heater enables on reset, and meet the module sleep quiescent-current budget. | Battery-fed convenience operation with safe reset and low standby drain. | QM / High | REQ-BODY-SYS-006; REQ-BODY-SYS-007; REQ-BODY-MIR-009; REQ-DDM-MIR-013 | Supply sweep, reset safe-off test, quiescent-current measurement | SCN-BODY-MIR-003 |
| HWE-MIR-004 | HWE.2 | Heater grid shall be driven either by the defogger relay in the high-current configuration or by the front door control module in the low-current configuration (vendor example, Chrysler Pacifica), with current sense and thermistor or ambient-temperature input for over-current and over-temperature shutoff; element resistance and current thresholds are `(illustrative)`. | Thermal protection of glass, housing and wiring. | QM / Medium | REQ-BODY-MIR-004; REQ-DDM-MIR-007; REQ-DDM-MIR-008 | Bench current and thermal chamber test | SCN-BODY-MIR-004 |
| HWE-MIR-005 | HWE.3 | Hardware safety mechanisms and EMC: output driver thermal shutdown and current limiting, LIN/CAN transceivers compliant with ISO 17987 and ISO 11898, protected sensor inputs, and reset default of all H-bridge and heater enables to OFF; EMC immunity levels are `(assumption)` pending the OEM component specification. | Hardware-level fail-safe and coexistence with window anti-pinch circuitry in the same door module. | QM, supports ASIL B (illustrative) FFI / High | REQ-BODY-MIR-009; REQ-BODY-SYS-027; REQ-DDM-MIR-011; ISO 17987; ISO 11898 | EMC test, reset fault-injection test, FMEA | SCN-BODY-MIR-003 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-MIR-001 | SYS.1 | The vehicle shall provide power X/Y adjustment, manual and auto fold/unfold, heated glass, auto-dimming with reverse override, two-profile memory recall, reverse kerb tilt, in-phase repeater indication and CMS readiness/fallback as observable driver-facing behaviour, with regulatory compliance per UNECE R46 and UNECE R48 where applicable. | Vehicle-level customer-visible intent and homologation scope. | QM / High | REQ-BODY-MIR-001..010; StR-BODY-MIR-001..005; SCN-BODY-MIR-001..005 | Vehicle test, type-approval inspection | SCN-BODY-MIR-001..005 |
| SYS2-MIR-001 | SYS.2 | Allocate X/Y, fold and heater drive plus position sensing to the front door modules (DDM and PDM or passenger mirror control module), BCM/zone controller for lock state, speed, gear, defogger and memory profile coordination, switch panel over private LIN, interior mirror controller for electrochromic dimming, lamp controller for repeater and CMS controller for indirect vision; connect over CAN FD and LIN-Door per `IFM-04`. | Matches production LIN switch panel, door-module motor control and BCM coordination architectures. | QM / High | REQ-BODY-MIR-001; REQ-BODY-MIR-002; REQ-BODY-MIR-009; REQ-BODY-SYS-020; REQ-DDM-MIR-001; IFM-04 | Architecture review, HIL integration test | SCN-BODY-MIR-001..005 |
| SYS2-MIR-002 | SYS.2 | Allocate hardware-disable gates and safe state: speed below 5 km/h (illustrative) for fold/recall/reverse tilt, supply 9 V to 16 V (illustrative), E2E command validation, 100 ms (illustrative) output de-energization on fault, and BCM detection of passenger door mirror module LIN error within 1 s (vendor example B2CCF-04) with dependent auto functions inhibited. | Contains actuator and communication faults before visibility or thermal harm. | QM / High | REQ-BODY-MIR-003; REQ-BODY-MIR-009; REQ-BODY-SYS-027; REQ-DDM-MIR-009..013; B2CCF-04 | HIL fault-injection test, FTTI measurement | SCN-BODY-MIR-002, SCN-BODY-MIR-003, SCN-BODY-MIR-005 |
| SYS2-MIR-003 | SYS.2 / SYS.3 | Supply variant coding for auto-fold, reverse tilt, heater, memory, repeater and CMS plus calibration of heater on-time, stall thresholds and reverse-tilt angle; protect coding with integrity checks and verify integrated behaviour on mirror bench, HIL and vehicle. | Variant portability and controlled calibration without unintended feature activation. | QM / Medium | REQ-BODY-SYS-029; REQ-BODY-MIR-002; REQ-BODY-MIR-007; REQ-DDM-MIR-014; REQ-DDM-MIR-015 | Coding integrity test, HIL and vehicle sign-off | SCN-BODY-MIR-002, SCN-BODY-MIR-005 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-MIR-001 | SWE.1 | `SWC-DDM-MIR` shall validate commands, drive X/Y adjustment and position feedback, perform manual/auto fold and unfold, control timed heating, and store/recall memory and reverse kerb tilt per `REQ-DDM-MIR-001..008` and `REQ-DDM-MIR-014..015`; auto-dimming, repeater and CMS remain allocated to their owning controllers. | Software requirement allocation consistent with the canonical SWC traceability table. | QM / High | REQ-DDM-MIR-001; REQ-DDM-MIR-002; REQ-DDM-MIR-003; REQ-DDM-MIR-004; REQ-DDM-MIR-005; REQ-DDM-MIR-006; REQ-DDM-MIR-007; REQ-DDM-MIR-008; REQ-DDM-MIR-014; REQ-DDM-MIR-015 | SIL, unit test | SCN-DDM-MIR-001..004, SCN-DDM-MIR-008 |
| SWE1-MIR-002 | SWE.1 | `SWC-DDM-MIR` shall implement stall protection, fail-safe position, motor open/short detection, communication-loss reaction and low-voltage/power-mode behaviour with debounced `FaultEvent` reporting to `SWC-DDM-DIAG` per `REQ-DDM-MIR-009..013`. | Software safety requirements for fault containment and serviceability. | QM / High | REQ-DDM-MIR-009; REQ-DDM-MIR-010; REQ-DDM-MIR-011; REQ-DDM-MIR-012; REQ-DDM-MIR-013; REQ-BODY-SYS-021 | SIL fault injection, unit test | SCN-DDM-MIR-005..007 |
| SWE2-MIR-001 | SWE.2 | Implement `SWC-DDM-MIR` in AUTOSAR Classic with required ports `IF-DDM-MIR-001/002/004/006/007` and `IF-DDM-DIAG-004`, provided ports `IF-DDM-MIR-003/005` and `IF-DDM-DIAG-002/005`, RTE/VFB connections to `SWC-DDM-LOCK` and `SWC-DDM-DIAG`, BSW Com/DEM/DCM/EcuM/NvM, and task periods 1/10/20/50/100 ms (illustrative) in a QM partition. | Establishes software architecture, scheduling and FFI boundaries. | QM / High | SWC-DDM-MIR; REQ-DDM-MIR-001; REQ-BODY-SYS-026 | Integration test, RTE configuration inspection | SCN-DDM-MIR-001..008 |
| SWE3-MIR-001 | SWE.3 | Detailed design shall define runnables (`Mir_CmdRx`, `Mir_PosSample`, `Mir_MotorCtrl1ms`, `Mir_Ctrl10ms`, `Mir_StatusTx50ms`, `Mir_Thermal100ms`), the mirror operating state machine, internal state variables (`mirState`, `posX`, `posY`, `posValid`, `foldState`, `heaterTimer`, `foldOccurrenceCount`, `nvmMirrorBlock`), and typed return codes (`MIR_OK`, `MIR_E_INV_CMD`, `MIR_E_E2E`, `MIR_E_PLAUS`, `MIR_E_STALL`, `MIR_E_SUPPLY`, `MIR_E_NVM`). | Module-level determinism and testable error handling. | QM / High | REQ-DDM-MIR-003; REQ-DDM-MIR-009; REQ-DDM-MIR-014; REQ-DDM-MIR-015; SCN-DDM-MIR-008 | Unit test, state coverage | SCN-BODY-MIR-003, SCN-BODY-MIR-005 |
| SWE4-MIR-001 | SWE.4 | Code-level design shall use static allocation, bounded loops, explicit initialization, MISRA C:2025 and CERT C compliant constructs, dual-inverted safety-enable variables, E2E CRC/counter and plausibility guards before output writes, and non-blocking `Dem_SetEventStatus` calls. | Defensive implementation consistent with the ISO 26262 software safety mechanism. | QM / High | REQ-DDM-MIR-001; REQ-DDM-MIR-010; REQ-DDM-MIR-012; REQ-BODY-MIR-009; MISRA C:2025 | Static analysis, MISRA check, unit test | SCN-BODY-MIR-003, SCN-BODY-MIR-005 |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-MIR-001 | SYS.2 / SWE.1 | Accept adjust, fold, unfold, heater and memory commands only from authorized nodes with valid checksum/counter or AUTOSAR E2E protection (Profile 11 on CAN FD, Profile 1 or LIN checksum on LIN, illustrative); reject stale, repeated, conflicting or CRC-invalid commands, count rejections and enforce speed and power-mode gates; align threat analysis with ISO/SAE 21434 and UNECE R155. | Forged or replayed CAN/LIN frames must not fold or misalign mirrors while driving. | QM / High | REQ-BODY-MIR-009; REQ-DDM-MIR-001; REQ-BODY-SYS-021; ISO/SAE 21434:2021; UNECE R155 | Penetration test, HIL E2E and replay injection | SCN-BODY-MIR-002, SCN-BODY-MIR-003 |
| SEC-MIR-002 | SWE.1 / SWE.2 | Gate 0x2E variant coding and calibration, 0x2F actuator override and 0x31 fold synchronization/teach routines with extended session and SecurityAccess (0x27); verify coding CRC integrity and store a DTC on mismatch. | Prevents unauthorized changes to auto-fold, reverse-tilt angle, heater on-time and stall thresholds. | QM / High | REQ-BODY-SYS-029; REQ-BODY-MIR-009; ISO 14229-1:2026 | Diagnostic security test, coding CRC fault injection | SCN-BODY-MIR-002, SCN-BODY-MIR-005 |
| SEC-MIR-003 | SYS.2 / SWE.2 | Permit diagnostic actuator override only when `IF-DDM-DIAG-003` `ActuatorOverrideAllowed` is true, release automatically on tester-present timeout (illustrative: 5 s) or session change, and log security events in accordance with the body-domain security concept. | Avoids persistent tester control of mirror motors and supports R155 event evidence. | QM / Medium | IF-DDM-DIAG-003; IF-DDM-DIAG-004; REQ-DDM-MIR-001; ISO/SAE 21434:2021 | UDS session test, security event log inspection | SCN-BODY-MIR-003 |
| SEC-MIR-004 | SYS.2 / SWE.1 | Verify CMS video link integrity and monitor plausibility, accept only approved safety-related overlays within the UNECE R46 2.5% per-overlay limit, detect camera tampering or lens obstruction, and warn the driver with fallback to the optical mirror in dual-function designs. | Prevents video or overlay injection and maintains the required indirect field of view. | QM, CMS HARA candidate ASIL A/B (illustrative) / High | REQ-BODY-MIR-010; UNECE R46 para 15.2.1 and 16.1.1; ISO/SAE 21434:2021 | Video-link fault injection, overlay limit check, tamper test | SCN-BODY-MIR-005 |

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-MIR-011 | Functional and algorithmic chain record for mirror control | `REQ-BODY-MIR-001`..`010`; `REQ-DDM-MIR-001`..`015` | Chain trace review |
| SYS.1 | SYS1-MIR-001 | Vehicle provides adjustable, foldable, heated, dimmable, memory-equipped mirror vision with reverse kerb tilt, repeater indication and CMS fallback. | REQ-BODY-MIR-001..010; StR-BODY-MIR-001..005 | Vehicle test, type-approval inspection |
| SYS.2 | SYS2-MIR-001 | Allocate X/Y, fold and heater actuation to DDM/PDM, coordination to BCM, dimming to interior mirror controller, repeater to lamp controller and indirect vision to CMS. | REQ-BODY-MIR-001, -002, -009; REQ-DDM-MIR-001; IFM-04 | Architecture review, HIL integration test |
| SWE.1 | SWE1-MIR-001 | `SWC-DDM-MIR` specifies E2E-valid command acceptance, X/Y drive, 10 ms position filtering, end-stop fold detection, timed heater, CRC-protected memory and reverse tilt. | REQ-DDM-MIR-001..008, -014, -015 | Unit test, SIL |
| SWE.3 | SWE3-MIR-001 | Runnables and state machine execute command gates, sensor plausibility, stall retry/cooldown, memory target interpolation and typed error codes. | REQ-DDM-MIR-003, -009, -014, -015; SCN-DDM-MIR-008 | Unit test, state coverage |
| SWE.4 | SWE4-MIR-001 | Static, MISRA C:2025 compliant step function checks E2E, speed, supply and inverted-enable consistency before writing H-bridge or heater outputs. | REQ-DDM-MIR-001, -010, -012; REQ-BODY-MIR-009 | Static analysis, unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-MIR-012 | ISO 26262 safety chain record for mirror visibility and safe-state protection | `REQ-BODY-MIR-003`; `REQ-BODY-MIR-005`; `REQ-BODY-MIR-009`; `REQ-DDM-MIR-010` | Safety analysis review |
| SYS.1 | SF-MIR-001 | Safety Goal: no unintended mirror movement or loss of required field of view while driving; electrochromic reverse override and CMS view readiness. | QM baseline; CMS candidate ASIL A/B (illustrative) / HARA pending | StR-BODY-MIR-001, -005; REQ-BODY-MIR-005, -009, -010 | HARA, FTA, FMEA |
| SYS.2 | SF-MIR-002 | TSR: de-energize affected output, hold last valid visible position, inhibit fold/recall above 5 km/h (illustrative), force EC mirrors clear on reverse or fault. | QM / FTTI 100 ms (illustrative) | REQ-BODY-SYS-027; REQ-BODY-MIR-003, -005, -009; REQ-DDM-MIR-010 | HIL fault injection, FTTI measurement |
| SWE.1 | SF-MIR-003 | SSR: E2E CRC/counter/freshness, 100 ms fault debounce (illustrative), position plausibility, NVM CRC, Dem reporting and QM partition FFI. | QM; supports ASIL B (illustrative) window anti-pinch | REQ-BODY-SYS-021, -026; REQ-DDM-MIR-001, -009..012 | SIL fault injection, partition inspection |
| SWE.3 | SF-MIR-004 | Dual-inverted safety enable, command-age timeout, stall retry limit and fold cooldown lockout, safe-state transition and freeze-frame fault event. | QM / FTTI 100 ms (illustrative) | REQ-DDM-MIR-009..013; SCN-BODY-MIR-003 | Unit test, SIL fault injection |
| SWE.4 | SF-MIR-005 | E2E and plausibility gate before actuation, inverted-enable consistency check, static allocation, bounded loops and Dem guard. | QM / FTTI 100 ms (illustrative) | REQ-DDM-MIR-010, -012; REQ-BODY-MIR-009; MISRA C:2025 | Static analysis, code review, unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-MIR-013 | Non-functional and interface chain record for timing, CAN FD, LIN and diagnostics | `IF-MIR-001`..`006`; `SWC-DDM-MIR` | Interface review |
| SYS.1 | NFR-MIR-001 | Fault reaction FTTI 100 ms (illustrative); CMS reactivation within 1 s and 7 s (UNECE R46); repeater 90 +/- 30 flashes per minute (UNECE R48). | REQ-BODY-MIR-008, -009, -010 | Timing measurement, type-approval inspection |
| SYS.2 | NFR-MIR-003 | `BCM_Mirror_AdjustReq` / `FoldReq` / `HeatReq` 200 ms timeout (illustrative), `DM_Mirror_Status` 50 ms cyclic, BCM passenger LIN loss detection <= 1 s (vendor B2CCF-04). | REQ-BODY-MIR-009; REQ-BODY-SYS-020; B2CCF-04 | HIL network-loss injection, bus trace |
| SWE.1 | IF-MIR-003 | `DDM_MirCmd` E2E Profile 1 (illustrative) with 100 ms freshness limit; 100 ms motor fault debounce (illustrative) and 50 ms stall switch-off. | REQ-DDM-MIR-001, -009, -011 | SIL E2E and fault-debounce test |
| SWE.3 | NFR-MIR-002 | 1 ms / 10 ms / 50 ms / 100 ms runnable periods, WCET 150/250/300/100 us (illustrative), state data below 384 bytes (illustrative), static NVM buffer. | SWC-DDM-MIR; REQ-BODY-SYS-026 | WCET analysis, RAM map, timing trace |
| SWE.4 | SWE4-MIR-001 | Bounded constant-time E2E and plausibility checks; no dynamic allocation; non-blocking Dem call in the 1 ms path. | REQ-DDM-MIR-010, -012; REQ-BODY-MIR-009 | Static analysis, timing measurement |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-MIR-014 | Hardware and domain chain record for position sensors, H-bridges, heaters and power | `REQ-BODY-MIR-001`..`004`; `REQ-BODY-MIR-009`; `HWE-MIR-001`..`005` | Hardware review |
| DOM | DOM-MIR-001 | Rearward visibility and indirect-vision regulatory intent (UNECE R46, UNECE R48), OEM fold/memory/heater policy. | StR-BODY-MIR-001..005; REQ-BODY-MIR-001, -008, -010 | Regulation review, OEM policy inspection |
| SYS.1 | SYS1-MIR-001 | Vehicle-level mirror functions and safe visibility behaviour across all operational and degraded modes. | REQ-BODY-MIR-001..010; SCN-BODY-MIR-001..005 | Vehicle test, HARA |
| SYS.2 | SYS2-MIR-002 | HW/SW allocation: door-module H-bridge and heater outputs, position ADC, LIN/CAN network, speed and supply gates, BCM LIN supervision. | REQ-BODY-MIR-002, -009; REQ-BODY-SYS-027; REQ-DDM-MIR-013 | HIL fault injection, architecture review |
| HWE.1 | HWE-MIR-001 | H-bridges for X/Y and fold motors with polarity reversal and current sense; protected high-side heater and repeater outputs; limits `(illustrative)`. | REQ-BODY-MIR-001, -002, -009; REQ-DDM-MIR-011 | Bench current test, schematic review |
| HWE.2 | HWE-MIR-002 | 4 V to 6 V potentiometer sensor supply (vendor Nissan) or Hall encoder, 10-bit ADC (illustrative), SBC/PMIC voltage monitor and reset safe-off. | REQ-DDM-MIR-003, -013; REQ-BODY-SYS-006, -007 | ADC sweep, supply sweep, reset test |
| HWE.3 | HWE-MIR-005 | Output short-circuit and thermal shutdown, ISO 17987 LIN and ISO 11898 CAN FD transceivers, hardware enable pull-down default and EMC `(assumption)`. | REQ-BODY-MIR-009; REQ-BODY-SYS-027 | EMC test, reset fault injection, FMEA |

## Vehicle-to-Stack Context Diagram

Traces `DOM-MIR-001`, `SYS1-MIR-001`, `REQ-BODY-MIR-001..010` down to `SWE4-MIR-001` across the body domain, front door module and `SWC-DDM-MIR`.

```mermaid
flowchart TD
    DRV["Vehicle / Driver"] --> DOM["Body domain intent: visibility, UNECE R46 and R48"]
    DOM --> BCM["BCM / Zone controller: lock, speed, gear, defogger, memory"]
    DOM --> SYS1["SYS.1: vehicle mirror functions and safety goal"]
    SYS1 --> SYS2["SYS.2: allocate DDM, PDM, interior mirror, lamp and CMS"]
    BCM --> BUS["CAN FD and LIN-Door networks"]
    BUS --> ECU["ECU-BODY-DDM / PDM: HWE.1 to HWE.3"]
    SYS2 --> ECU
    ECU --> HW["H-bridges, position ADC, heater and repeater drivers"]
    ECU --> RTE["AUTOSAR RTE / VFB"]
    RTE --> SWC["SWC-DDM-MIR: command, position, fold, heater, memory"]
    SWC --> MOD["SWE.3 runnables: Mir_Ctrl10ms and Mir_MotorCtrl1ms"]
    MOD --> CODE["SWE.4 guards: E2E, plausibility, dual-inverted enable, Dem"]
    CODE --> HW
    HW --> ACT["X/Y motors, fold actuator, heater grid, puddle or repeater lamp"]
```

## System Architecture Diagram

Traces `SYS2-MIR-001`, `SYS2-MIR-002`, `HWE-MIR-001..005`, `IF-MIR-001..006` and `REQ-BODY-MIR-002`, `REQ-BODY-MIR-009`, `REQ-BODY-MIR-010`; includes mirror motors, heaters, fold actuator, door modules, networks, power and safe-state path.

```mermaid
flowchart LR
    subgraph VEH["Vehicle inputs"]
        SW["Mirror selector and adjust switch"]
        MSW["Memory and driver profile switch"]
        LCK["PEPS / lock state"]
        SPD["Speed, gear and defogger signals"]
    end
    subgraph NET["Networks"]
        LINP["Private LIN switch panel"]
        LINB["LIN-Door"]
        CAN["CAN FD body backbone"]
    end
    subgraph CTR["Coordination ECUs"]
        BCM["BCM / Zone controller"]
        IMS["Interior mirror ECU: electrochromic and reverse override"]
        CMS["CMS controller and monitor"]
    end
    subgraph DDM["ECU-BODY-DDM"]
        DDM_SW["SWC-DDM-LOCK and SWC-DDM-MIR"]
        DDM_DRV["H-bridge X/Y and fold actuator driver"]
        DDM_HTR["Heater and repeater high-side driver"]
        DDM_ADC["Position ADC and current sense"]
        DDM_PWR["SBC / PMIC 9 V to 16 V monitor"]
    end
    subgraph PDM["Passenger door module / mirror controller"]
        PDM_SW["Mirror control SWC"]
        PDM_DRV["H-bridge X/Y, fold and heater"]
    end
    subgraph ACT["Mirror hardware"]
        MXY["X/Y adjust motors"]
        FOLD["Fold actuator motors"]
        HEAT["Mirror heater grids"]
        REP["Repeater and puddle lamp"]
    end
    SW --> LINP --> BCM
    MSW --> BCM
    LCK --> BCM
    SPD --> BCM
    BCM --> LINB
    BCM --> CAN
    CAN --> IMS
    CAN --> CMS
    LINB --> DDM_SW
    LINB --> PDM_SW
    CAN --> DDM_SW
    DDM_SW --> DDM_DRV
    DDM_SW --> DDM_HTR
    DDM_ADC --> DDM_SW
    DDM_PWR --> DDM_SW
    DDM_DRV --> MXY
    DDM_DRV --> FOLD
    DDM_HTR --> HEAT
    DDM_HTR --> REP
    PDM_SW --> PDM_DRV
    PDM_DRV --> MXY
    PDM_DRV --> FOLD
    PDM_DRV --> HEAT
    DDM_PWR --> DDM_DRV
    DDM_PWR --> DDM_HTR
    DDM_SW -->|"Fault: outputs off, hold last visible position, Dem DTC"| SAFE["Safe-state path"]
    PDM_SW -->|"LIN loss <= 1 s: inhibit dependent auto functions"| SAFE
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-MIR-001..009`, `SF-MIR-002`, `SF-MIR-003`, `REQ-BODY-MIR-001..010` with command validation, debounce, plausibility, obstacle or stall checks and the safe-state branch.

```mermaid
flowchart TD
    START["Command or vehicle event"] --> E2E{"E2E CRC, counter and freshness valid?"}
    E2E -->|"No"| REJECT["Reject command, increment reject counter"]
    E2E -->|"Yes"| DEB{"Switch debounce and conflict check pass?"}
    DEB -->|"No"| REJECT
    DEB -->|"Yes"| GATE{"Speed, supply, power mode and lock state permitted?"}
    GATE -->|"No"| HOLD["Hold last valid position and fold state"]
    GATE -->|"Yes"| SENS{"Position sensor range and movement plausible?"}
    SENS -->|"No"| SAFE["Safe state: outputs off, PosValid false, Dem DTC"]
    SENS -->|"Yes"| BRANCH{"Requested function"}
    BRANCH -->|"X/Y adjust"| DRV["Drive selected axis, 10 ms feedback filter"]
    BRANCH -->|"Fold or unfold"| OBST{"Obstacle or stall current signature?"}
    OBST -->|"Yes"| RETRY{"Retries below limit and cooldown inactive?"}
    RETRY -->|"Yes"| DRV
    RETRY -->|"No"| LOCKOUT["Fold lockout 3 to 10 min vendor example, Dem DTC"]
    OBST -->|"No"| DRV
    BRANCH -->|"Memory recall"| MEM{"Stationary, NVM CRC valid and no manual request?"}
    MEM -->|"No"| HOLD
    MEM -->|"Yes"| DRV
    BRANCH -->|"Reverse kerb tilt"| REV{"Reverse engaged and recall inactive?"}
    REV -->|"No"| HOLD
    REV -->|"Yes"| DRV
    BRANCH -->|"Heater"| HTR{"Defogger active, supply valid and on-time below max?"}
    HTR -->|"No"| HOLD
    HTR -->|"Yes"| HLOAD{"Heater current and temperature within window?"}
    HLOAD -->|"No"| SAFE
    HLOAD -->|"Yes"| HON["Energize heater grid with 100 ms fault debounce"]
    DRV --> MON{"Current, end-stop and timeout within limits?"}
    MON -->|"No"| SAFE
    MON -->|"Yes"| DONE["Update status, NVM on completion, publish DM_Mirror_Status"]
    SAFE --> REC["Recover only after healed fault, new valid command and re-teach"]
    LOCKOUT --> REC
```

## Interaction Sequence Diagram

Traces `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007`, `REQ-BODY-MIR-009`, `REQ-DDM-MIR-001`, `REQ-DDM-MIR-012`, `REQ-DDM-MIR-014`, `SCN-BODY-MIR-005` and `SCN-DDM-MIR-008` for memory recall and fault recovery with position-sensor injection.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant BCM as BCM
    participant LIN as CAN FD / LIN-Door
    participant LOCK as SWC-DDM-LOCK
    participant MIR as SWC-DDM-MIR
    participant DEM as Dem / SWC-DDM-DIAG
    participant TST as Diagnostic Tester

    DRV->>BCM: Select memory profile M1 and unlock vehicle
    BCM->>LIN: BCM_Mirror_AdjustReq and MemoryRecall M1 with E2E counter
    LIN->>MIR: Rx DDM_MirCmd with CRC and counter check
    MIR->>MIR: Check speed below 5 km/h, supply 9 V to 16 V, NVM CRC
    LOCK->>MIR: P-LockState UNLOCKED and valid
    MIR->>MIR: Read CRC-protected target X/Y for M1
    MIR->>MIR: Drive X/Y motors with 10 ms position feedback
    Note over MIR: Fault injection: passenger Y sensor out of range
    MIR->>MIR: Stop affected Y axis, set PosValid false, hold visible position
    MIR->>DEM: P-FaultEvent sensor implausible with freeze-frame
    DEM->>LIN: Confirm DTC B1A03-1C illustrative
    MIR->>LIN: DM_Mirror_Status PosValid false, MirFault true
    LIN->>BCM: Status received with E2E check
    BCM->>DRV: HMI warns memory and reverse tilt unavailable on affected axis
    DRV->>TST: Request 0x31 fold synchronization and position teach
    TST->>MIR: 0x27 SecurityAccess then 0x31 RoutineControl
    MIR->>MIR: Re-teach sensor, verify plausible movement, rewrite NVM with CRC
    MIR->>DEM: Dem_SetEventStatus PASSED on healed fault
    DRV->>BCM: Engage reverse gear
    BCM->>LIN: Reverse gear valid
    LIN->>MIR: Reverse tilt request with E2E counter
    MIR->>MIR: Check stationary, sensor valid, no active recall
    MIR->>MIR: Tilt passenger mirror 5 deg vendor example then restore on drive
    MIR->>LIN: DM_Mirror_Status final PosX, PosY, PosValid true
```

## SWC and Software Architecture Diagram

Traces `SWE2-MIR-001`, `SWE3-MIR-001`, `REQ-DDM-MIR-001..015`, `IF-MIR-001..005` for AUTOSAR Classic `SWC-DDM-MIR` partitioning, RTE/VFB ports, runnables and BSW/MCAL layers.

```mermaid
flowchart TD
    subgraph APP["AUTOSAR Classic Application Layer - QM partition"]
        LOCK["SWC-DDM-LOCK"]
        MIR["SWC-DDM-MIR"]
        DIAG["SWC-DDM-DIAG"]
        subgraph RR["MIR runnables"]
            R1["Mir_CmdRx 20 ms"]
            R2["Mir_PosSample 10 ms"]
            R3["Mir_MotorCtrl1ms"]
            R4["Mir_Ctrl10ms state machine"]
            R5["Mir_StatusTx50ms"]
            R6["Mir_Thermal100ms"]
        end
    end
    subgraph RTE_LAYER["AUTOSAR RTE / VFB"]
        RTE["RTE ports: IF-DDM-MIR-001..007 and IF-DDM-DIAG-002..005"]
    end
    subgraph BSW["BSW"]
        COM["Com / LinIf / CanIf / E2E Protection"]
        DEM["Dem / Dcm"]
        NVM["NvM CRC-protected mirror block"]
        ECUM["EcuM / Mode Manager / WdgM"]
    end
    subgraph MCAL["MCAL"]
        ADC["ADC: position and current channels"]
        PWM["PWM / DIO: H-bridge and heater enables"]
        COMM["LIN / CAN FD transceivers"]
    end
    LOCK --> RTE
    MIR --> R1
    MIR --> R2
    MIR --> R3
    MIR --> R4
    MIR --> R5
    MIR --> R6
    MIR --> RTE
    DIAG --> RTE
    RTE --> COM
    RTE --> DEM
    RTE --> NVM
    RTE --> ECUM
    COM --> COMM
    DEM --> COMM
    NVM --> MCAL
    ECUM --> MCAL
    R3 --> PWM
    R2 --> ADC
    R6 --> PWM
```

## State Flow and State Machine

Traces `ALG-MIR-003`, `ALG-MIR-004`, `ALG-MIR-007`, `ALG-MIR-008`, `SWE3-MIR-001` and `REQ-DDM-MIR-004..015`; covers operational, degraded, lockout, heater, safe and sleep states.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Idle : NVM CRC valid and supply in range
    Init --> Degraded : NVM CRC failure, fold state unknown
    Idle --> Adjusting : valid adjust request and speed permitted
    Idle --> Folding : fold request and speed below limit
    Idle --> Unfolding : unlock or unfold request
    Idle --> MemoryRecall : profile recall and stationary
    Idle --> ReverseTilt : reverse engaged and sensor valid
    Idle --> HeaterOn : defogger request and supply valid
    Adjusting --> Idle : request released or travel limit reached
    Folding --> Unfolding : unfold request before end stop
    Folding --> Lockout : stall, obstacle or repeated cycles
    Folding --> Idle : end-stop stall signature detected
    Unfolding --> Idle : unfolded end stop detected
    Unfolding --> Lockout : stall or over-current
    MemoryRecall --> Idle : target reached within tolerance
    MemoryRecall --> Degraded : NVM CRC invalid or position implausible
    ReverseTilt --> Idle : reverse disengaged and stored position restored
    HeaterOn --> Idle : defogger off, max on-time or load fault
    Idle --> SafeState : motor short, sensor fault, comm timeout or low voltage
    Adjusting --> SafeState : stall or plausibility fault
    Folding --> SafeState : electrical fault
    MemoryRecall --> SafeState : position sensor fault
    ReverseTilt --> SafeState : position sensor fault
    Degraded --> Idle : manual unfold and successful re-teach
    Lockout --> Idle : cooldown expired and new valid request
    SafeState --> Degraded : outputs off and fault latched
    Degraded --> Sleep : power mode sleep transition
    Idle --> Sleep : power mode sleep transition
    Sleep --> Init : wake with valid NVM and no automatic motion
```

## Module Design and Code-Level Design

**SWE.3 module contract:** `SWC-DDM-MIR` / `MirCtrl` (illustrative values from `SWC-DDM-MIR` section 8).

| Contract item | Definition | Source anchor |
|---|---|---|
| Task period and WCET | `Mir_MotorCtrl1ms` 1 ms / 150 us per active axis; `Mir_Ctrl10ms` 10 ms / 250 us; `Mir_CmdRx` 20 ms and `Mir_StatusTx50ms` 50 ms / 300 us; `Mir_Thermal100ms` 100 ms / 100 us (illustrative) | REQ-DDM-MIR-002, REQ-DDM-MIR-009, SWC-DDM-MIR |
| Required ports | `Rte_Read_P-MirCmd` (`IF-DDM-MIR-001`), `Rte_Read_P-PosFeedback` (`IF-DDM-MIR-002`), `Rte_Read_P-MirCurrent` (`IF-DDM-MIR-004`), `Rte_Read_P-LockState` (`IF-DDM-MIR-006`), `Rte_Read_P-Supply` (`IF-DDM-MIR-007`), `Rte_Read_P-DiagOverride` (`IF-DDM-DIAG-004`), `Rte_Read_P-Mode` | REQ-DDM-MIR-001, REQ-DDM-MIR-013 |
| Provided ports | `Rte_Write_P-MirDrive` (`IF-DDM-MIR-003`), `Rte_Write_P-MirStatus` (`IF-DDM-MIR-005`), `Rte_Write_P-FaultEvent` (`IF-DDM-DIAG-002`), `Rte_Write_P-RoutineStatus` (`IF-DDM-DIAG-005`) | REQ-DDM-MIR-003, REQ-DDM-MIR-011, REQ-DDM-MIR-015 |
| Internal data | `mirState`, `posX`, `posY`, `posValid`, `foldState`, `heaterState`, `heaterTimer`, `heaterDuty`, `lastValidCmdCounter`, `lastValidCmdTimestamp`, `foldOccurrenceCount`, `cooldownTimer`, `s_enable`, `s_enable_inv`, `nvmMirrorBlock` with CRC (static, below 384 bytes, illustrative) | REQ-DDM-MIR-003, REQ-DDM-MIR-014, REQ-DDM-MIR-015 |
| Error handling and return codes | `MIR_OK`, `MIR_E_INV_CMD`, `MIR_E_E2E`, `MIR_E_PLAUS`, `MIR_E_STALL`, `MIR_E_SUPPLY`, `MIR_E_NVM`; any confirmed error latches `MirFault`, forces outputs off and reports `P-FaultEvent` with freeze-frame data; no dynamic allocation and no blocking Dem calls in the 1 ms path | REQ-DDM-MIR-009..013, REQ-BODY-MIR-009 |
| Safety and security guards | E2E CRC/counter/freshness check, speed and supply gates, position plausibility, dual-inverted enable, fold retry and cooldown limit, SecurityAccess-gated diagnostic override | REQ-BODY-SYS-021, REQ-BODY-SYS-026, REQ-BODY-SYS-029 |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):** static allocation, single exit, E2E and plausibility checks before actuation, dual-inverted safety enable, bounded loop-free step and non-blocking Dem reporting.

```c
/* SWE.4 - Mir_CtrlStep (illustrative, MISRA C:2025 / CERT C patterns) */
#include "MirCtrl_Types.h"

#define MIR_CMD_MAX_AGE_TICKS      10U   /* 100 ms at 10 ms task (illustrative) */
#define MIR_SPD_INHIBIT_KPH         5U   /* illustrative */
#define MIR_SUPPLY_MIN_MV        9000U   /* illustrative */
#define MIR_SUPPLY_MAX_MV       16000U   /* illustrative */
#define MIR_STALL_CURRENT_MA     2500U   /* illustrative */

static uint8_t s_enable = 0U;
static uint8_t s_enable_inv = 0xFFU;
static uint8_t s_fault_latch = 0U;

static boolean Mir_EnableIsConsistent(void)
{
    return ((s_enable ^ s_enable_inv) == 0xFFU);
}

void Mir_CtrlStep(const Mir_InputType * const in, Mir_OutputType * const out)
{
    if ((in != NULL_PTR) && (out != NULL_PTR))
    {
        boolean b_e2e_ok;
        boolean b_env_ok;
        boolean b_release;

        b_e2e_ok = ((in->crc_ok == TRUE) &&
                    (in->counter_age < MIR_CMD_MAX_AGE_TICKS) &&
                    (in->cmd != MIR_CMD_INVALID));
        b_env_ok = ((in->speed_kph < MIR_SPD_INHIBIT_KPH) &&
                    (in->supply_mv >= MIR_SUPPLY_MIN_MV) &&
                    (in->supply_mv <= MIR_SUPPLY_MAX_MV) &&
                    (in->pos_valid == TRUE) &&
                    (Mir_EnableIsConsistent() == TRUE));
        b_release = ((b_e2e_ok == TRUE) && (b_env_ok == TRUE) &&
                     (s_fault_latch == 0U) && (in->override_active == FALSE));

        if (b_release == TRUE)
        {
            s_enable = 1U;
            s_enable_inv = 0xFEU;
            out->drive = Mir_MapCommand(in->cmd);
            if (in->axis_current_ma > MIR_STALL_CURRENT_MA)
            {
                s_fault_latch = 1U;
                out->drive = MIR_DRIVE_OFF;
                (void)Dem_SetEventStatus(MIR_EV_STALL,
                                         DEM_EVENT_STATUS_FAILED);
            }
        }
        else
        {
            s_enable = 0U;
            s_enable_inv = 0xFFU;
            out->drive = MIR_DRIVE_OFF;
            if (b_e2e_ok == FALSE)
            {
                (void)Dem_SetEventStatus(MIR_EV_CMD_E2E,
                                         DEM_EVENT_STATUS_FAILED);
            }
        }
    }
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Power-fold switch sends status over LIN to the driver door module, which drives its fold motor and relays the command to the passenger module over CAN; fold direction is set by reversing voltage/ground polarity. | [Chrysler 2025 Pacifica service manual](https://lemon-manuals.la/Chrysler/2025/Pacifica%20Select%2C%204WD/Repair%20and%20Diagnosis/Body%20%26%20Frame/Power%20Mirrors%20%28Service%20Information%29/Switch%2C%20Power%20Foldaway%20Mirror/Description%20And%20Operation/Description%20And%20Operation/Operation/) ; [Ford 2023 Edge ST service manual](https://lemon-manuals.gy/Ford/2023/Edge%20ST/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20947%20%28Rear%20View%20Mirrors%29/Description%20And%20Operation/Rear%20View%20Mirrors%20-%20System%20Operation%20and%20Component%20Description/System%20Operation%20-%20Exterior%20Power%20Fold%20%28With%20Auto-Fold%29/) | Vendor claim, accessed 2026-12-25; two independent OEM manuals agree |
| Auto-fold folds mirrors on lock after P, ignition off and driver-door open/close; repeated fold/unfold cycles lock the system out for approximately 3 to 10 min and synchronization is needed after replacement or uncommanded folding. | [Ford 2023 Edge ST / Lincoln Nautilus service manual](https://lemon-manuals.gy/Ford/2023/Edge%20ST/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20947%20%28Rear%20View%20Mirrors%29/Description%20And%20Operation/Rear%20View%20Mirrors%20-%20System%20Operation%20and%20Component%20Description/System%20Operation%20-%20Exterior%20Power%20Fold%20%28With%20Auto-Fold%29/) | Vendor claim, accessed 2026-12-25; variant-specific, not a universal requirement |
| Mirror heads contain two X/Y motors, a heating element and glass; heaters are energized with the rear defogger relay or by the front door control module following CAN defogger messages. | [Chrysler Pacifica - Power Operated Outside Rear View Mirrors](https://lemon-manuals.la/Chrysler/2025/Pacifica%20Select%2C%204WD/Repair%20and%20Diagnosis/Body%20%26%20Frame/Power%20Mirrors%20%28Service%20Information%29/Description%20And%20Operation/Description%20And%20Operation/Operation/Power%20Operated%20Outside%20Rear%20View%20Mirrors/) ; [Chrysler Pacifica - Mirror, Outside Rearview](https://lemon-manuals.la/Chrysler/2025/Pacifica%20Select%2C%204WD/Repair%20and%20Diagnosis/Body%20%26%20Frame/Power%20Mirrors%20%28Service%20Information%29/Mirror%2C%20Outside%20Rearview/Description%20And%20Operation/Description%20And%20Operation/Operation/) | Vendor claim, accessed 2026-12-25 |
| BCM detects LIN communication error with the passenger door mirror control module within 1 s and stores B2CCF-04; mirror sensor supply terminal data list 4 V to 6 V. | [Nissan Rogue T33 - B2CCF-04](https://www.nirogue.com/dtc_circuit_diagnosis_b2ccf_04_passenger_door_mirror_control_module-4998.html) ; [Nissan Rogue T33 - ECU Diagnosis Information](https://www.nirogue.com/ecu_diagnosis_information_passenger_door_mirror_control_module-4993.html) | Vendor claim, accessed 2026-12-25 |
| Driver door module folds/unfolds outside mirrors, lowers passenger mirror by 5 degrees on reverse signal and saves/recalls positions for up to two drivers. | [Hyundai Equus VI - Driver Door Module](https://www.heqmanual.com/driver_door_module_ddm_description_and_operation-1413.html) | Vendor claim, accessed 2026-12-25; calibration example, not a standard |
| CMS activation on vehicle opening, T1 = 120 s availability after engine switch-off, reactivation within 1 s on front-door opening during T2 = 300 s and within 7 s after T2, and 2.5% per-overlay limit. | [UNECE R46 Revision 7](https://unece.org/sites/default/files/2024-02/R046r7e%281%29.pdf) ; [R046r7am1e](https://unece.org/sites/default/files/2025-01/R046r7am1e.pdf) | Standard, accessed 2026-12-25; re-verify clause wording against the current consolidated text before type approval |
| Side direction indicators on one side switched together and flashing in phase at 90 +/- 30 flashes per minute. | [UNECE R48 amendment R048r12am5e](https://www.marklines.com/statics/unece/pdf_201808/R048r12am5e.pdf) | Standard, accessed 2026-12-25; confirm applicable R48 series for target market |
| Power mirror functions are QM in the body baseline; a mirror-replacing CMS is an illustrative ASIL A/B HARA candidate; mixed-criticality FFI follows ISO 26262-6 and ISO 26262-9. | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) ; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) ; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | Standard + (illustrative) ASIL assumption, accessed 2026-12-25 |
| AUTOSAR Classic RTE, SWC and BSW layering; UDS ISO 14229-1 and UDSonLIN ISO 14229-7; LIN ISO 17987 and CAN FD ISO 11898; MISRA C:2025 and CERT C defensive code patterns. | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) ; [AUTOSAR CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) ; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) ; [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) ; [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) ; [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) | Standard, accessed 2026-12-25/26 |
| Open-load false alarm risk when PWM / freewheeling is active on high-side load drivers. | [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf) ; [TI SLVAG33](https://www.ti.com/lit/pdf/slvag33) ; [onsemi NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) | Vendor claim, accessed 2026-12-25; motivates 100 ms debounce (illustrative) |
| 100 ms FTTI, 1/10/20/50/100 ms task periods, 384 bytes state, 9 V to 16 V supply, 5 km/h speed inhibit, 100 ms command timeout and all B1Axx DTCs except B2CCF-04. | Canonical `book/02-domains/body/03-functions/mirror-control.md`, `ecus/door-module/swcs/SWC-DDM-MIR.md`, `book/02-domains/body/07-diagnostics/dtc-catalogue.md` | (illustrative), accessed 2026-12-26; OEM-specific values pending calibration |

## References
1. [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [Level-chain template](../../../../templates/level-chain-template.md) - accessed 2026-12-26 (Standard, repository baseline).
2. [Mirror Control canonical function page](../03-functions/mirror-control.md) - accessed 2026-12-26 (Verified repository anchor: `REQ-BODY-MIR-001..010`, `SCN-BODY-MIR-001..005`).
3. [SWC-DDM-MIR canonical SWC page](../../../../ecus/door-module/swcs/SWC-DDM-MIR.md) - accessed 2026-12-26 (Verified repository anchor: `REQ-DDM-MIR-001..015`).
4. [Body signal catalogue](../06-interfaces/signal-catalogue.md) and [interface matrix](../06-interfaces/interface-matrix.md) - accessed 2026-12-26 (Verified repository anchor: `IFM-04`, `BCM_Mirror_*`, `DM_Mirror_Status`).
5. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
6. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
7. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard; relevant to CMS field-of-view adequacy).
8. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard).
9. [MISRA C:2025](https://www.misra.org.uk/) and [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard / consensus coding rules).
10. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR CP SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AUTOSAR CP SWS Dcm R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25 (Standard).
11. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) - accessed 2026-12-25 (Standard).
12. [UNECE R46 Revision 7](https://unece.org/sites/default/files/2024-02/R046r7e%281%29.pdf), [R046r7am1e](https://unece.org/sites/default/files/2025-01/R046r7am1e.pdf), [R046r8am.1e](https://unece.org/sites/default/files/2025-08/R046r8am.1e.pdf) - accessed 2026-12-25 (Standard; clause wording pending consolidated re-check).
13. [UNECE R48 amendment R048r12am5e](https://www.marklines.com/statics/unece/pdf_201808/R048r12am5e.pdf), [49 CFR 571.108](https://www.law.cornell.edu/cfr/text/49/571.108) - accessed 2026-12-25 (Standard).
14. [Chrysler 2025 Pacifica Service Manual - Power Foldaway Mirror Switch](https://lemon-manuals.la/Chrysler/2025/Pacifica%20Select%2C%204WD/Repair%20and%20Diagnosis/Body%20%26%20Frame/Power%20Mirrors%20%28Service%20Information%29/Switch%2C%20Power%20Foldaway%20Mirror/Description%20And%20Operation/Description%20And%20Operation/Operation/), [Power Operated Outside Rear View Mirrors](https://lemon-manuals.la/Chrysler/2025/Pacifica%20Select%2C%204WD/Repair%20and%20Diagnosis/Body%20%26%20Frame/Power%20Mirrors%20%28Service%20Information%29/Description%20And%20Operation/Description%20And%20Operation/Operation/Power%20Operated%20Outside%20Rear%20View%20Mirrors/) - accessed 2026-12-25 (Vendor claim).
15. [Ford 2023 Edge ST Service Manual - Exterior Power Fold](https://lemon-manuals.gy/Ford/2023/Edge%20ST/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20947%20%28Rear%20View%20Mirrors%29/Description%20And%20Operation/Rear%20View%20Mirrors%20-%20System%20Operation%20and%20Component%20Description/System%20Operation%20-%20Exterior%20Power%20Fold%20%28With%20Auto-Fold%29/) - accessed 2026-12-25 (Vendor claim).
16. [Nissan Rogue T33 - Door Mirror System](https://www.nirogue.com/system_description_system_door_mirror_system-4991.html), [B2CCF-04](https://www.nirogue.com/dtc_circuit_diagnosis_b2ccf_04_passenger_door_mirror_control_module-4998.html) - accessed 2026-12-25 (Vendor claim).
17. [Hyundai Equus VI - Driver Door Module](https://www.heqmanual.com/driver_door_module_ddm_description_and_operation-1413.html) - accessed 2026-12-25 (Vendor claim).
18. [US 5,193,029](https://patents.google.com/patent/US5193029A/en), [US 7,064,310 B2](https://patents.google.com/patent/US7064310B2/en), [US 7,679,488 B2](https://patents.google.com/patent/US7679488B2/en) - accessed 2026-12-25 (Vendor prior art on electrochromic reverse override).
19. [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), [TI SLVAG33](https://www.ti.com/lit/pdf/slvag33), [onsemi NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) - accessed 2026-12-25 (Vendor claim on open-load detection and high-side drivers).

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Reality-check sources](../../../../docs/reality-check/SOURCES.md)*
