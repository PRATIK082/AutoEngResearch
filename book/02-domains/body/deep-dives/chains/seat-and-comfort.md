# Level Chain - Seat and Comfort Advanced Behaviour (Body / ECU-BODY-SEAT)

**Status:** Draft (deep-dive extension; illustrative values labelled; confirm against OEM HARA, LDF and project-specific architecture)  
**Owner:** Body domain / `ECU-BODY-SEAT` seat comfort owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Level-chain record ID:** `CH-BODY-SEATDD-001` (group anchors `CH-BODY-SEATDD-001`..`CH-BODY-SEATDD-009`)  
**Canonical anchors:** `REQ-BODY-SEAT-011`..`REQ-BODY-SEAT-025`, `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020`, `REQ-BODY-SEAT-001`..`REQ-BODY-SEAT-010`, `SCN-BODY-SEAT-001`..`SCN-BODY-SEAT-005`, `REQ-SEAT-MEM-001`..`REQ-SEAT-MEM-014`, `REQ-SEAT-POS-001`..`REQ-SEAT-POS-018`, `REQ-SEAT-HVAC-001`..`REQ-SEAT-HVAC-014`, `REQ-SEAT-OCC-001`..`REQ-SEAT-OCC-014`, `SWC-SEAT-MEM`, `SWC-SEAT-POS`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`, `StR-BODY-SEAT-001`..`StR-BODY-SEAT-005`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229-1/-7; ISO 11898-1/2; ISO 17987; ISO 24089)

## 1. Feature scope and assumptions

This deep-dive level chain decomposes advanced seat and comfort behaviour from vehicle/domain intent down to a MISRA C:2025 code-level stored-profile validation and Dem guard in `ECU-BODY-SEAT`. It extends the function baseline `REQ-BODY-SEAT-001`..`REQ-BODY-SEAT-010` with `REQ-BODY-SEAT-011`..`REQ-BODY-SEAT-025` and `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020`: multi-position memory with key-fob/driver profile selection, easy entry/easy exit, lumbar and massage, closed-loop heating and ventilation thermal limits, occupant detection plausibility, undervoltage memory preservation and the illustrative DTC `B1E50-49`. The complementary feature-level chain is [Seat Comfort Level Chain](../../09-level-chains/seat-comfort.md); this document is the deep-dive counterpart and cites the canonical pages directly rather than duplicating their ID blocks.

Operational states cover manual adjustment, set/store, one-touch and press-and-hold recall, easy entry/exit and restore, comfort delivery with thermal derating and cut-off, low-voltage hold, NVM recovery and secured diagnostic control. ASIL targets, FTTI, voltage thresholds, current limits, NVM layout, DTC codes, pin numbers and task periods are engineering assumptions or illustrative values unless attributed to a cited standard or datasheet; they must be confirmed by a project HARA per ISO 26262-3 and by the supplier LDF/normalization data. Non-goals are the certified restraint Occupant Classification System (OCS) and airbag decision, mechanical seat structure, and type-approval confirmation of belt-reminder timing, which remain owned by the restraint and homologation authorities.

## 2. Requirement groups

> Every group uses the eight columns `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`. Group anchors are `CH-BODY-SEATDD-001`..`CH-BODY-SEATDD-009` in this order.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-SEATDD-001 | DOM | The vehicle shall offer up to three key-fob or driver-profile-linked seat memory positions (illustrative) with associated mirror and comfort preferences, and shall treat profile linkage as an OEM feature policy subject to a privacy retention concept (assumption). | Personalisation is a customer-visible body-domain feature; key linkage must not leak driver behaviour data. | QM / High | `REQ-BODY-SEAT-004`; `REQ-BODY-SEAT-012`; `StR-BODY-SEAT-002` | Inspection / vehicle test / privacy review | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012` |
| DOM-SEATDD-002 | DOM | Easy entry and easy exit shall be permitted only with the vehicle stationary in Park, shall move the driver seat rearward by a calibrated travel (OEM examples 40/80/150 mm, 50.8 mm and 55 mm; illustrative for this architecture) and shall restore the recorded driving position on ignition ON or ACC, with immediate cancellation on driver override. | Eases entry/exit without displacing the driver from pedals while driving. | ASIL A (assumption) | `REQ-BODY-SEAT-005`; `REQ-BODY-SEAT-023`; `StR-BODY-SEAT-002` | Vehicle test / HIL | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-019` |
| DOM-SEATDD-003 | DOM | Heated-seat surface temperature limits shall be defined by the OEM thermal specification (illustrative: level set points 40 degC cushion and 42 degC backrest from patent example; absolute cut-off 65 degC function-page example and 70 degC vendor thermostat example), and belt-reminder presentation shall satisfy FMVSS 208 visual warning and audible first-phase timing (Standard). | Regulatory belt reminder and burn-risk policy bound the comfort function envelope. | ASIL B for thermal cut-off (assumption) / QM for reminder | `REQ-BODY-SEAT-006`; `REQ-BODY-SEAT-007`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; 49 CFR 571.208 | Homologation / thermal bench test | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` |
| DOM-SEATDD-004 | DOM | Occupant detection classification used for belt reminder and comfort interlock is body-level advisory data; the seat module shall not alter the certified OCS classification transmitted to the restraint ECU and shall flag implausible or missing occupant data (illustrative DTC `B1E50-49`). | Protects the safety boundary between body comfort and restraint decisions. | ASIL B (assumption) | `REQ-BODY-SEAT-009`; `REQ-BODY-SEAT-024`; `SCN-BODY-SEAT-020` | Safety analysis / HIL | `SCN-BODY-SEAT-020` |
| DOM-SEATDD-005 | DOM | Stored seat memory profiles, current axis positions and learned limits shall survive loss of KL30 and interrupted NVM writes without corrupting the last valid record, so battery reconnection or undervoltage events do not force a full recalibration (illustrative policy). | Preserves driver position and prevents wrong-position recall after power cycles. | ASIL A (assumption) | `REQ-BODY-SEAT-004`; `REQ-BODY-SEAT-017`; `StR-BODY-SEAT-002` | Bench power-cut test / NVM fault injection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| DOM-SEATDD-006 | DOM | Diagnostic modification of memory profiles, calibration and actuator overrides shall require authenticated access per ISO/SAE 21434 and UNECE R155/R156 lifecycle constraints, with denied writes logged; domain coordination with gateway diagnostic firewall is assumed. | Prevents tampering with safety-relevant seat configuration and settings. | QM / High | `REQ-BODY-SEAT-010`; `REQ-BODY-SEAT-025`; `SCN-BODY-SEAT-020` | Security assessment / inspection | `SCN-BODY-SEAT-020` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-SEATDD-001 | SWE.1 / SWE.3 | On key-fob or driver-profile authentication, select the bound memory slot (1, 2 or 3, illustrative) and publish the selected profile ID; accept a store only when a valid SET request precedes or accompanies a slot request within 5 s (illustrative; BMW E46 documents a 7 s set window). | Prevents accidental overwrite and links profile identity to stored axis targets. | QM / High | `REQ-BODY-SEAT-012`; `REQ-SEAT-MEM-001`; `SCN-BODY-SEAT-012` | SIL / HIL test | `SCN-BODY-SEAT-012` |
| ALG-SEATDD-002 | SWE.1 / SWE.3 | Execute one-touch recall when the vehicle is stationary in Park and either the driver door is open or ignition is OFF (illustrative conditions); in all other permitted states move only while the recall button is held and stop within 100 ms (illustrative) on release, manual switch operation or any recall-inhibit condition. | Balances convenience with driver interruption authority. | ASIL A (assumption) | `REQ-BODY-SEAT-013`; `REQ-SEAT-MEM-005`; `REQ-SEAT-MEM-006`; `SCN-BODY-SEAT-011` | HIL / vehicle test | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-015` |
| ALG-SEATDD-003 | SWE.1 / SWE.3 | Reject recall and easy entry/exit requests without issuing any target motion when vehicle speed > 0 km/h, gear is not Park, or speed/gear status is missing, stale or invalid after a 200 ms (illustrative) supervision timeout. | Unintended automatic movement while driving can displace the driver from controls. | ASIL A (assumption) | `REQ-BODY-SEAT-014`; `REQ-SEAT-MEM-005`; `REQ-SEAT-MEM-010`; `SCN-BODY-SEAT-015` | HIL fault injection / vehicle test | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-019` |
| ALG-SEATDD-004 | SWE.1 / SWE.3 | Count signed Hall pulses per axis using commanded direction, learn hard/soft end stops from current rise and pulse slowdown, and stop and de-energise an axis within 100 ms (illustrative) when no Hall edge occurs for 200 ms (illustrative) while energized or when the axis stalls before a learned limit; set a DTC and disable automatic recall until normalization. | Loss of position feedback causes uncontrolled travel or wrong recall targets. | ASIL B (assumption) | `REQ-BODY-SEAT-015`; `REQ-SEAT-POS-004`; `REQ-SEAT-POS-006`; `SCN-BODY-SEAT-016` | HIL fault injection / bench test | `SCN-BODY-SEAT-016` |
| ALG-SEATDD-005 | SWE.1 / SWE.3 | During automatic motion detect an obstacle from correlated motor current rise and Hall pulse slowdown, stop the affected axis within 100 ms (illustrative), reverse up to 20 mm or 2 s (illustrative), report the event and block further automatic motion in the same direction until a new explicit user request. | Prevents entrapment of occupants and cargo during powered seat travel. | ASIL B (assumption) | `REQ-BODY-SEAT-003`; `REQ-BODY-SEAT-016`; `REQ-SEAT-POS-009`; `SCN-BODY-SEAT-019` | Obstacle-fixture bench test / HIL | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-019` |
| ALG-SEATDD-006 | SWE.1 / SWE.3 | Build each memory record from all tracked axis counts, learned-limit flags, magic, version, variant, monotonic sequence and CRC16; write only the inactive A/B copy, verify read-back, then commit by sequence increment; on interrupted write or CRC mismatch select the last valid copy or a safe default and report DTC `B1C01-49` (illustrative). | Guarantees atomic profile updates and preserves the previous valid profile across power loss. | ASIL A (assumption) | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-002`; `REQ-SEAT-MEM-003`; `REQ-SEAT-MEM-004`; `SCN-BODY-SEAT-018` | Power-cut bench test / NVM fault injection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| ALG-SEATDD-007 | SWE.1 / SWE.3 | When easy entry/exit is enabled and stationary in Park, save the current driver position, request rearward travel on ignition OFF or driver door opening, and restore on ignition ON or ACC; cancel immediately on any manual seat, memory recall or mirror switch input and persist the saved position using the A/B NVM protocol. | Preserves the preferred driving position while honouring driver override. | ASIL A (assumption) | `REQ-BODY-SEAT-023`; `REQ-SEAT-MEM-008`; `REQ-SEAT-MEM-009`; `SCN-BODY-SEAT-015` | HIL / vehicle test | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-019` |
| ALG-SEATDD-008 | SWE.1 / SWE.3 | Regulate cushion and backrest heater duty by PWM from 10 ms (illustrative) filtered NTC readings toward the calibrated level target with a 2 s (illustrative) duty ramp; derate near the level limit and switch off the affected zone within 1 s (illustrative) on NTC open/short, absolute over-temperature, overcurrent or open load, and set a DTC. | Stable comfort with burn and fire prevention independent of normal control. | ASIL B for cut-off (assumption) / QM for regulation | `REQ-BODY-SEAT-018`; `REQ-BODY-SEAT-019`; `REQ-SEAT-HVAC-002`; `REQ-SEAT-HVAC-005`; `SCN-BODY-SEAT-013` | Bench thermal test / fault injection | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-017` |
| ALG-SEATDD-009 | SWE.1 / SWE.3 | Drive ventilation fans by PWM with soft start and detect stall/open load (1 s illustrative debounce); execute timed massage pump/valve sequences with a 20 min (illustrative) auto-off and wear cycle counter in NVM; drive lumbar actuator to learned limit or 15 s (illustrative) timeout and hold position de-energized. | Protects fans, pumps and lumbar actuators from thermal overload and endless run. | QM / High | `REQ-BODY-SEAT-020`; `REQ-BODY-SEAT-021`; `REQ-BODY-SEAT-022`; `REQ-SEAT-HVAC-009`; `REQ-SEAT-HVAC-010`; `REQ-SEAT-POS-012`; `SCN-BODY-SEAT-014` | Bench endurance / HIL fault injection | `SCN-BODY-SEAT-014` |
| ALG-SEATDD-010 | SWE.1 / SWE.3 | Cross-check occupancy status against buckle switch, sensor stability and power mode, debounce buckle 20-50 ms (illustrative), publish occupancy and buckle state within 100 ms (illustrative) of a change, and on implausible OCS data beyond 500 ms (illustrative) flag the BCM and restraint path and report illustrative DTC `B1E50-49` without altering OCS classification. | Timely belt-reminder data with a defined fail-safe on occupant plausibility loss. | ASIL B (assumption) | `REQ-BODY-SEAT-024`; `REQ-SEAT-OCC-003`; `REQ-SEAT-OCC-006`; `REQ-SEAT-OCC-008`; `SCN-BODY-SEAT-020` | HIL / SIL fault injection | `SCN-BODY-SEAT-020` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-SEATDD-001 | SYS.2 / SWE.3 | Motor command-loss and Hall-loss stop within 100 ms (illustrative), LIN/CAN vehicle-state supervision timeout 200 ms (illustrative), heater cut-off within 1 s (illustrative) and occupancy status publication within 100 ms (illustrative) of a debounced change. | Bounds motion, thermal and reminder reaction latency. | ASIL B (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; `REQ-SEAT-POS-014` | Timing measurement / HIL | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-020` |
| NFR-SEATDD-002 | SWE.2 / SWE.3 | Static allocation only, no dynamic memory, bounded loops, task WCET budget 0.8 ms in `SeatMotion20ms` and 0.4 ms in `SeatFast10ms`, approximately 3 KB stack and 4 to 6 % CPU (all illustrative); confirm on target MCU. | Fits a cost-sensitive seat MCU while bounding interference. | ASIL B (assumption) | `SWC-SEAT-MEM`; `SWC-SEAT-POS`; `SWC-SEAT-HVAC`; `SWC-SEAT-OCC`; `REQ-BODY-SYS-020` | WCET / static analysis | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-014` |
| NFR-SEATDD-003 | SYS.2 / SWE.1 | Quiescent current target 100 uA at 12 V and 23 degC (illustrative, aligned with body sleep budget); inhibit new NVM writes and stop all motion below about 9 V, recover above about 9.5 V (illustrative), with comfort outputs off in sleep. | Protects battery and preserves stored profiles during undervoltage. | ASIL A for NVM (assumption) | `REQ-BODY-SYS-005`; `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-018`; `REQ-SEAT-POS-013`; `REQ-SEAT-HVAC-012` | Current measurement / HIL undervoltage sweep | `SCN-BODY-SEAT-018` |
| NFR-SEATDD-004 | SYS.2 / HWE.3 | NVM endurance and retention shall cover memory sets, position updates at move end and usage counters with wear levelling and power-fail-safe A/B record commit (counts and years illustrative, supplier-dependent). | Prevents wear-out from frequent position writes and power-loss corruption. | ASIL A (assumption) | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-003`; `REQ-SEAT-MEM-009` | NVM endurance test / power-cut test | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| NFR-SEATDD-005 | SYS.2 / SWE.1 | Diagnosability: store freeze-frame data (KL30 voltage, per-axis counts and motor current, NTC ADC, heater duty, speed, gear, ignition, OCS validity) in an NVM area separate from seat memory records; heal confirmed DTCs after 3 fault-free cycles or ignition cycle as specified (illustrative), including `B1E50-49`. | Enables service diagnosis without erasing diagnostic evidence on memory failure. | QM / High | `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; `REQ-BODY-SEAT-025`; `REQ-SEAT-POS-018`; `SCN-BODY-SEAT-020` | UDS 0x19 snapshot test | `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` |
| NFR-SEATDD-006 | SYS.1 / SWE.1 | Degradation availability: on Hall, NVM or occupant plausibility fault, inhibit automatic recall/easy entry and comfort interlock as applicable while keeping manual held-switch adjustment and independent hardware thermal cut-off available (assumption). | Ensures a defined safe state without total loss of manual control. | ASIL B (assumption) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; `REQ-SEAT-MEM-013` | Fault injection / FMEA | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-020` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-SEATDD-001 | SYS.2 / SWE.2 | LIN 2.x / ISO 17987 sub-bus between `ECU-BODY-BCM` (master) and `ECU-BODY-SEAT` (slave) carries adjustment jog/target, memory set/slot/recall, comfort commands, vehicle state, key-profile ID and status frames at 10.4 or 20 kbit/s (illustrative); 50-100 ms cyclic plus event frames with counter/checksum and 200 ms command timeout (illustrative). | Deterministic body link with a defined stop-on-timeout default. | ASIL A (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SYS-014`; `IF-SEAT-MEM-002`; `IF-SEAT-POS-002` | LIN trace / HIL fault injection | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-019` |
| IF-SEATDD-002 | SYS.2 / SWE.2 | CAN FD (ISO 11898-1/2) body bus from door module/BCM carries key-fob driver profile ID, memory request, speed, gear, ignition/ACC and door status with E2E protection and 20-50 ms cycle (illustrative); BCM translates to LIN slave frames in this baseline. | Links OEM key/profile and vehicle-state sources to the seat ECU with supervision. | ASIL A (assumption) | `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-014`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-010` | CAN trace / HIL | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-015` |
| IF-SEATDD-003 | SYS.2 / HWE.2 | Private I/O: one PWM H-bridge with current-sense ADC and Hall pulse input per axis; NTC ADC per heater zone; PWM high-side heater, fan and massage/lumbar drivers (PWM 20-25 kHz motor illustrative; heater 10 Hz-1 kHz vendor guidance illustrative). | Local closed-loop actuation and sensing for safe motion and thermal control. | ASIL B (assumption) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-018`; `REQ-SEAT-POS-003`; `REQ-SEAT-HVAC-002` | Bench test / schematic inspection | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-016` |
| IF-SEATDD-004 | SYS.2 / SWE.1 | Occupancy and buckle interface: OCS status received on CAN FD (50-100 ms illustrative) or private LIN, buckle discrete scanned every 10 ms (illustrative); publish occupancy and buckle status on CAN FD via BCM within 100 ms (illustrative) of a change with validity flag. | Feeds belt reminder and comfort interlock without modifying restraint classification. | ASIL B (assumption) | `REQ-BODY-SEAT-024`; `IF-SEAT-OCC-008`; `REQ-SEAT-OCC-008`; `REQ-SEAT-OCC-010` | HIL / bus trace | `SCN-BODY-SEAT-020` |
| IF-SEATDD-005 | SYS.2 / SWE.1 | UDS (ISO 14229-1, UDSonLIN ISO 14229-7 over ISO 17987-2): `0x22`, `0x2E`, `0x2F`, `0x31`, `0x27`/`0x29`, `0x19`, `0x14`, `0x3E`, `0x85`; illustrative DTCs `B1B05-86`, `B1C01-49`, `B1C02-55`, `B1D01-49`, `B1D02-13`, `B1E01-97`, `B1E20-97`, `B1F01-87`, `B1F02-87` and `B1E50-49` (occupant detection circuit fault or implausible classification). | Standardised diagnostics with explicit illustrative codes aligned with the deep dive. | QM / High | `REQ-BODY-SEAT-025`; `REQ-BODY-SEAT-024`; `SCN-BODY-SEAT-020`; ISO 14229-1 | UDS integration test | `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` |
| IF-SEATDD-006 | SWE.2 / SWE.3 | AUTOSAR Classic `NvM` interface manages two redundant profile/position blocks (A/B) with CRC, sequence number and read-back verification; stored in a separate NVM area from DTC snapshot data (assumption). | Provides block management and separation of memory from diagnostic evidence. | ASIL A (assumption) | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-003`; `REQ-SEAT-MEM-004` | Integration test / fault injection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| IF-SEATDD-007 | SYS.2 / HWE.2 | Power interface: KL30 permanent fused logic and actuator supplies plus KL15/ACC switched wake; 9-16 V operating window per ISO 16750-2 Code C (Standard), undervoltage mask below 9 V illustrative and de-energise threshold 9 V / recovery 9.5 V illustrative. | Defines power-mode and voltage boundaries for motion inhibition and memory preservation. | ASIL A (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-017`; `REQ-SEAT-POS-013`; ISO 16750-2 | Bench supply sweep / HIL | `SCN-BODY-SEAT-018` |
| IF-SEATDD-008 | SYS.2 / SWE.1 | Gateway diagnostic firewall and optional SecOC/authenticated CAN FD protection on safety-relevant frames (assumption); rejected diagnostic writes are logged in diagnostic event memory alongside DTC `B1E50-49` fault status. | Addresses CAN/LIN spoofing and unauthenticated actuator control risks. | Security / High | `REQ-BODY-SEAT-025`; `REQ-BODY-SEAT-024`; `SCN-BODY-SEAT-020` | Penetration test / gateway integration test | `SCN-BODY-SEAT-020` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-SEATDD-001 | SYS.1 | Safety Goal: prevent unintended automatic seat movement, occupant entrapment and driver displacement from pedals/controls during memory recall, easy entry/exit or fault reactions; ASIL A for recall/inhibit, NVM integrity and easy entry, ASIL B for Hall/stall, anti-pinch, thermal cut-off and occupant validity (assumption pending HARA). | Dominant hazards of powered seat adjustment and comfort actuation. | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-BODY-SEAT-023` | HARA / FTA / FMEA | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-019` |
| SF-SEATDD-002 | SYS.2 | TSR: inhibit automatic motion unless stationary in Park with valid speed/gear; stop affected axis within 100 ms (illustrative FTTI) on Hall pulse loss, command timeout, anti-pinch or undervoltage; reverse up to 20 mm or 2 s (illustrative) on obstacle; de-energise all H-bridges via an independent hardware disable gate (assumption). | Converts the safety goal into system timing, safe state and independent disable. | ASIL B (assumption) / FTTI 100 ms (illustrative) | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-SEAT-POS-016` | Fault injection / HIL | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-019` |
| SF-SEATDD-003 | SWE.1 | SSR: supervise `IF-SEATDD-001`/`IF-SEATDD-002` counters, checksums and freshness, check speed/gear/door plausibility and A/B NVM CRC before issuing `TargetMoveReq`, default to all motors OFF and automatic recall inhibited on timeout, invalid state or undervoltage, and report Dem events. | Software-level detection and safe default before any actuator command. | ASIL B (assumption) / 200 ms timeout (illustrative) | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-005` | SIL / fault injection | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-018` |
| SF-SEATDD-004 | SWE.3 | Module safety mechanism: bounded stall and pulse-loss timers, anti-pinch reversal cap, automatic-motion inhibit latch after confirmed fault, dual-inverted drive-enable storage and A/B NVM sequence arbitration that rejects an unverified profile. | Prevents endless drive, unintended resume at unknown position and recall of corrupted targets. | ASIL B (assumption) / 100 ms (illustrative) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-003` | Unit test / fault injection | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018` |
| SF-SEATDD-005 | SWE.4 | Defensive code guard: static const limits, explicit initialisation, bounded loops, dual-inverted enable words `0xA5U`/`0x5AU`, CRC16 plus magic/version/variant/range validation of the stored profile before actuation, and `Dem_SetEventStatus` on failure. | Implements ISO 26262 Part 6 and MISRA C:2025 / CERT C defensive patterns at code level. | ASIL B (assumption) | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-013` | Static analysis / unit test | `SCN-BODY-SEAT-018` |
| SF-SEATDD-006 | SYS.1 / HWE.3 | Thermal Safety Goal and independent mechanism: remove heater power within 1 s (illustrative) on NTC fault, absolute over-temperature or heater circuit fault using an independent hardware comparator/thermostat path in addition to software PWM derating; ASIL B assumed. | Independent cut-off prevents occupant burn when software control fails. | ASIL B (assumption) / 1 s (illustrative) | `REQ-BODY-SEAT-007`; `REQ-BODY-SEAT-019`; `REQ-SEAT-HVAC-005`; `REQ-SEAT-HVAC-006` | Thermal bench test / comparator fault injection | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-017` |
| SF-SEATDD-007 | SYS.2 / SWE.1 | Occupant plausibility and freedom from interference: flag missing or implausible occupant status to BCM and restraint path with illustrative `B1E50-49`, never alter OCS classification, and partition ASIL B motion/thermal tasks from QM comfort and diagnostic tasks by timing and memory protection (assumption). | Prevents wrong belt-reminder decisions and cross-domain interference. | ASIL B (assumption) / 500 ms plausibility (illustrative) | `REQ-BODY-SEAT-024`; `REQ-SEAT-OCC-006`; `REQ-SEAT-OCC-007`; `REQ-SEAT-OCC-013` | FFI analysis / HIL | `SCN-BODY-SEAT-020` |
| SF-SEATDD-008 | SYS.1 / SWE.1 | SOTIF (ISO 21448) handling of performance limitations: anti-pinch calibration against obstacle stiffness, occupancy sensor misclassification for child restraint or objects, and NTC thermal-model error are functional-insufficiency risks mitigated by conservative limits, plausibility cross-checks and manual override; not classified as random hardware failures. | Documents known performance limits outside ISO 26262 malfunction coverage. | ASIL B (assumption) | `REQ-BODY-SEAT-016`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024` | SOTIF analysis / obstacle and thermal testing | `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-019`, `SCN-BODY-SEAT-020` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-SEATDD-001 | HWE.1 | MCU of 32-bit automotive class (illustrative: Arm Cortex-M4F with lockstep option or external watchdog/SBC), 256-512 KB Flash, 32-64 KB RAM and 8-32 KB EEPROM/data flash (illustrative variant SEAT-DRV), LIN 2.x / ISO 17987 transceiver with bus wake and dominant timeout. | Provides compute, safety supervision and bus wake for the motion path. | ASIL B capable (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-017`; `REQ-BODY-SYS-014` | Schematic inspection / bench test | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-018` |
| HWE-SEATDD-002 | HWE.2 | One 12 V H-bridge with shunt current sense and PWM (20-25 kHz illustrative) per adjustment axis, edge-triggered Hall pulse inputs, and a hardware enable/disable gate that de-energises all bridges on undervoltage, watchdog or reset (assumption). | Enables closed-loop position control and a fail-safe output path. | ASIL B (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-015`; `REQ-SEAT-POS-003`; `REQ-SEAT-POS-016` | Bench current/stall test / FMEA | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018` |
| HWE-SEATDD-003 | HWE.2 | Per-zone heater high-side PWM driver with current sense and NTC ADC divider (about 10 kOhm at 20 degC and 3 kOhm at 50 degC vendor example), plus independent hardware thermal comparator or bi-metal thermostat (Webasto example opens at 70 degC, vendor claim); fan, massage pump/valve and lumbar drivers with current monitoring. | Provides sensing and an independent thermal cut-off path. | ASIL B (assumption for comparator) | `REQ-BODY-SEAT-018`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-020`; `REQ-BODY-SEAT-021`; `REQ-BODY-SEAT-022` | Thermal bench test / sensor fault injection | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-017` |
| HWE-SEATDD-004 | HWE.2 | Occupancy pressure/bridge sensor excitation with ratiometric ADC and temperature channel, plus discrete buckle switch input with open/short bias diagnostics; sensor excitation disabled in sleep (illustrative). | Supports plausibility checks and quiescent-current compliance. | ASIL B (assumption) | `REQ-BODY-SEAT-024`; `REQ-SEAT-OCC-001`; `REQ-SEAT-OCC-002`; `REQ-SEAT-OCC-011` | Bench sensor sweep / sleep-current test | `SCN-BODY-SEAT-020` |
| HWE-SEATDD-005 | HWE.3 | Two-copy A/B NVM (external SPI/I2C EEPROM or on-chip data flash) with brown-out detection and undervoltage write lockout below 9 V (illustrative); KL30 loss mid-write must leave the previous valid copy intact and readable. | Guarantees undervoltage memory preservation and power-fail-safe profile commit. | ASIL A (assumption) | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-003`; `REQ-SEAT-MEM-006` | Power-cut and brown-out bench test | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| HWE-SEATDD-006 | HWE.3 | Supply tolerance 9-16 V per ISO 16750-2 Code C (Standard), separate fused logic and actuator supplies (Jaguar/Land Rover example), driver thermal shutdown and overcurrent limits sized to actuator datasheets (illustrative), EMC filtering on LIN and Hall harnesses. | Prevents nuisance resets and harness-induced false Hall or LIN faults. | ASIL B (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-019`; ISO 16750-2 | EMC / thermal / supply-disturbance test | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-SEATDD-001 | SYS.1 | The vehicle shall store and recall up to three key-fob or driver-profile-linked seat positions (illustrative) with set-then-slot confirmation, one-touch or press-and-hold recall, and easy entry/exit with restore and driver override. | Customer-visible advanced seat positioning intent. | ASIL A (assumption) | `REQ-BODY-SEAT-012`; `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-023`; `SCN-BODY-SEAT-011` | Vehicle test / HIL | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-015` |
| SYS1-SEATDD-002 | SYS.1 | The vehicle shall provide closed-loop heating, ventilation, massage and lumbar comfort with bounded thermal levels, and shall report occupancy and buckle status within 100 ms (illustrative) while never altering restraint OCS classification. | Comfort delivery and belt-reminder support with clear safety boundary. | ASIL B for thermal and occupancy validity (assumption) | `REQ-BODY-SEAT-018`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-021`; `REQ-BODY-SEAT-024` | Vehicle / bench test | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-020` |
| SYS1-SEATDD-003 | SYS.1 | The vehicle shall prevent unintended seat motion while driving or during faults, reverse on obstacle entrapment, and preserve valid memory records across KL30 loss and undervoltage events; preliminary ASIL A/B targets follow `REQ-BODY-SEAT-013`..`017`, `-019`, `-023`, `-024` pending HARA. | Links OEM intent to the ISO 26262 safety goals. | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-BODY-SEAT-017`; `SCN-BODY-SEAT-018` | HARA / safety analysis | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-019` |
| SYS1-SEATDD-004 | SYS.1 | Diagnostic access to memory profiles, calibration and actuator overrides shall be authenticated and logged, and the seat shall recover from undervoltage or corrupted NVM without unsafe motion or silent data loss. | Security and availability intent across service and field power events. | QM / High | `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-025`; `SCN-BODY-SEAT-020` | Security test / power-cut test | `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-020` |
| SYS2-SEATDD-001 | SYS.2 | Allocate memory/profile arbitration and A/B NVM management to `SWC-SEAT-MEM`, motor control/Hall/anti-pinch to `SWC-SEAT-POS`, thermal comfort to `SWC-SEAT-HVAC`, occupancy plausibility to `SWC-SEAT-OCC` and secured diagnostics to `SWC-SEAT-DIAG` on `ECU-BODY-SEAT`; BCM owns LIN master scheduling and CAN FD gateway. | Fixes ASPICE SYS.3 ECU/SWC boundaries and supplier interfaces. | ASIL A / ASIL B (assumption) | `SWC-SEAT-MEM`; `SWC-SEAT-POS`; `SWC-SEAT-HVAC`; `SWC-SEAT-OCC`; `REQ-BODY-SYS-014` | Architecture inspection / HIL | `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020` |
| SYS2-SEATDD-002 | SYS.2 | Allocate key-profile ID, memory request, speed, gear, ignition and door status to CAN FD (ISO 11898-1/2) with E2E into the BCM, and switchpack/comfort/vehicle-state distribution to LIN 2.x / ISO 17987 with 200 ms (illustrative) supervision timeout; no automatic motion from LIN alone. | Separates safety-relevant vehicle-state distribution from local switch access. | ASIL A (assumption) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-014`; `REQ-SEAT-MEM-010`; `IF-SEAT-MEM-004` | Bus trace / HIL fault injection | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-019` |
| SYS2-SEATDD-003 | SYS.2 | Allocate dual-copy NVM with magic, version, variant, sequence and CRC16 plus undervoltage write lockout below 9 V (illustrative) to `HWE-SEATDD-005` and `SWC-SEAT-MEM`; inhibit automatic recall when both copies are invalid and require normalization (UDS `0x31`). | Protects stored profiles across interrupted writes and battery disconnection. | ASIL A (assumption) | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-013` | Power-cut bench / UDS test | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| SYS2-SEATDD-004 | SYS.2 | Allocate TSR timing: 100 ms (illustrative) Hall-loss and command-loss motor stop, 1 s (illustrative) thermal cut-off with independent hardware comparator, 500 ms (illustrative) occupant plausibility debounce reporting illustrative `B1E50-49`, and all-motors-OFF safe state. | Distributes FTTI and safe-state responsibilities across HW and SW. | ASIL B (assumption) / FTTI 100 ms (illustrative) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; `SCN-BODY-SEAT-020` | Fault injection / HIL | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` |
| SYS2-SEATDD-005 | SYS.2 | Allocate secured diagnostics (`0x27` or `0x29`, `0x2E`, `0x2F`, `0x31`) and DTC snapshot storage to `SWC-SEAT-DIAG` and `Dem`, interlocked with stationary condition and separate from seat memory NVM; gateway firewall filters diagnostic and motion frames (assumption). | Prevents unauthenticated profile tampering and unsafe actuator overrides. | QM / Security High | `REQ-BODY-SEAT-025`; `REQ-BODY-SEAT-019`; `REQ-SEAT-MEM-012`; `REQ-SEAT-HVAC-014` | Penetration / UDS test | `SCN-BODY-SEAT-020` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-SEATDD-001 | SWE.1 | `SWC-SEAT-MEM`, `SWC-SEAT-POS`, `SWC-SEAT-HVAC` and `SWC-SEAT-OCC` shall implement `REQ-SEAT-MEM-001`..`014`, `REQ-SEAT-POS-001`..`018`, `REQ-SEAT-HVAC-001`..`014` and `REQ-SEAT-OCC-001`..`014` respectively, covering key-profile selection, easy entry/exit, comfort thermal limits and occupant plausibility. | Single software requirement allocation for the deep-dive scope. | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-011`..`REQ-BODY-SEAT-024`; `SWC-SEAT-MEM`; `SWC-SEAT-POS` | SIL / inspection | `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020` |
| SWE1-SEATDD-002 | SWE.1 | SSR: validate E2E counter/checksum and freshness of LIN/CAN frames, check Park/speed/gear/door plausibility, verify A/B NVM CRC before recall, and default to motors OFF, recall/easy-entry inhibited and comfort cut-off on timeout, undervoltage or NVM recovery; report Dem events including illustrative `B1E50-49`. | Defines software safe-state reaction before module design. | ASIL B (assumption) | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-024`; `REQ-SEAT-OCC-007` | SIL / fault injection | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-020` |
| SWE1-SEATDD-003 | SWE.1 | During undervoltage below 9 V (illustrative), stop all motors and comfort loads within one control cycle, abandon any in-progress A/B NVM write without erasing the active copy, clear the write-in-progress flag on recovery above 9.5 V (illustrative) and re-validate both copies before permitting recall. | Preserves stored memory during brown-out and power cut. | ASIL A (assumption) | `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-018`; `REQ-SEAT-POS-013`; `REQ-SEAT-MEM-006` | SIL / undervoltage HIL | `SCN-BODY-SEAT-018` |
| SWE1-SEATDD-004 | SWE.1 | Reject UDS `0x2E`, `0x2F` and `0x31` requests that change memory, calibration or actuator outputs unless extended session with valid SecurityAccess `0x27` or Authentication `0x29`, stationary condition and valid supply are met; log rejected attempts and enforce 30 s (illustrative) time-limited actuator override. | Protects memory profiles and actuators against misuse. | QM / Security High | `REQ-BODY-SEAT-025`; `REQ-SEAT-MEM-012`; `REQ-SEAT-HVAC-014`; `REQ-SEAT-POS-017` | UDS negative-response test / penetration test | `SCN-BODY-SEAT-020` |
| SWE2-SEATDD-001 | SWE.2 | AUTOSAR Classic allocation: application SWCs `SWC-SEAT-MEM`, `SWC-SEAT-POS`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`, `SWC-SEAT-DIAG` over RTE/VFB; BSW `Com`, `LinIf`, `LinTp`, `CanIf`, `CanNm`, `Dem`, `Dcm`, `NvM`, `EcuM`, `WdgM`, `IoHwAb` and MCAL drivers; tasks `SeatFast10ms`, `SeatMotion20ms`, `SeatSlow100ms` (illustrative). | Matches the `ECU-BODY-SEAT` baseline architecture and task partitioning. | ASIL B (assumption) | `SWC-SEAT-MEM`; `SWC-SEAT-POS`; `SWC-SEAT-HVAC`; `SWC-SEAT-OCC`; `REQ-BODY-SYS-014` | Integration test / inspection | `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020` |
| SWE2-SEATDD-002 | SWE.2 | VFB ports connect profile ID and `MemCmd` to `SWC-SEAT-MEM`, `TargetMoveReq` and axis feedback between `SWC-SEAT-MEM` and `SWC-SEAT-POS`, `OccupancyStatus` from `SWC-SEAT-OCC` to `SWC-SEAT-HVAC` comfort interlock, and `ComfortCmd`/`ComfortStatus` to BCM; all ports use explicit validity and counter fields. | Defines deterministic SWC-to-SWC contracts via RTE. | ASIL A (assumption) | `IF-SEAT-MEM-002`; `IF-SEAT-MEM-003`; `IF-SEAT-OCC-008`; `IF-SEAT-HVAC-006` | RTE integration test | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-020` |
| SWE2-SEATDD-003 | SWE.3 | Map ASIL B motion, thermal and occupancy runnables to `SeatFast10ms` and `SeatMotion20ms` with WdgMAlive/Timeout supervision and memory partitioning from QM comfort and diagnostic runnables (assumption). | Bounds WCET and provides freedom from interference. | ASIL B (assumption) | `REQ-BODY-SYS-020`; `SWC-SEAT-POS`; `SWC-SEAT-HVAC`; `SWC-SEAT-OCC` | Timing / FFI analysis | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` |
| SWE3-SEATDD-001 | SWE.3 | `Mem_MainFunction` (20 ms illustrative) runs key-profile selection, set-window evaluation, A/B NVM record validation and easy entry/exit sequencing; `Mem_ValidateProfile` returns `MEM_E_OK`, `MEM_E_CRC`, `MEM_E_RANGE`, `MEM_E_SEQ` or `MEM_E_NVM_BUSY` and never issues motion on invalid profiles. | Concrete module design for memory recall and undervoltage preservation. | ASIL A (assumption) | `REQ-SEAT-MEM-001`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-005`; `REQ-SEAT-MEM-013` | Unit test / SIL | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-018` |
| SWE3-SEATDD-002 | SWE.3 | `Pos_MainFunction` (10 ms illustrative) implements Hall pulse accumulation, end-stop learning, pulse-loss and anti-pinch detection with a bounded reverse counter, and dual-inverted drive-enable storage; `Hvac_ThermalControl` (20 ms illustrative) implements NTC filtering, PWM derating and cut-off latch. | Separates motion safety and thermal safety mechanisms into testable modules. | ASIL B (assumption) | `REQ-SEAT-POS-004`; `REQ-SEAT-POS-006`; `REQ-SEAT-POS-009`; `REQ-SEAT-HVAC-004`; `REQ-SEAT-HVAC-005` | Unit test / fault injection | `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-019` |
| SWE3-SEATDD-003 | SWE.3 | `Occ_Plausibility` (20 ms illustrative) debounces buckle state, cross-checks OCS validity, sensor stability, vehicle power mode and message age, and reports illustrative DTC `B1E50-49` after 500 ms (illustrative) of implausible data; `SWC-SEAT-OCC` shall not issue restraint suppression commands. | Isolates body-level plausibility from restraint decision authority. | ASIL B (assumption) | `REQ-SEAT-OCC-006`; `REQ-SEAT-OCC-007`; `REQ-SEAT-OCC-013`; `REQ-BODY-SEAT-024` | Unit test / SIL | `SCN-BODY-SEAT-020` |
| SWE3-SEATDD-004 | SWE.3 | State machine defines `INIT`, `IDLE`, `PROFILE_SELECT`, `MANUAL_ADJUST`, `RECALL_ACTIVE`, `EASY_ENTRY`, `EASY_EXIT_RESTORE`, `COMFORT_ACTIVE`, `THERMAL_DERATE`, `UNDERVOLTAGE_HOLD`, `NVM_RECOVERY`, `DIAG_CONTROL`, `SAFE_STATE` and `SLEEP` with explicit guard conditions and Dem reporting on entry to degraded states. | Gives a complete operational, degraded and safe-state definition. | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-023` | State-transition coverage / HIL | `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020` |
| SWE4-SEATDD-001 | SWE.4 | Safety-related seat code shall use static allocation only, explicit initialisation, bounded loops, `static const` calibration tables and no pointer type punning, in line with MISRA C:2025 and CERT C. | Prevents undefined behaviour, dynamic memory faults and unbounded WCET. | ASIL B (assumption) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-004`; `REQ-SEAT-POS-018` | Static analysis / unit test | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-018` |
| SWE4-SEATDD-002 | SWE.4 | Before any recall or easy-entry motion, validate both stored profile copies with CRC16 over raw bytes plus magic, version, variant, monotonic sequence and per-axis learned-limit range; require dual-inverted enable words `0xA5U`/`0x5AU` and valid stationary input before releasing H-bridge enable. | Prevents actuation on corrupted, stale or tampered memory profiles. | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-014`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-008` | Static analysis / unit test / fault injection | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-018` |
| SWE4-SEATDD-003 | SWE.4 | Report `Dem_SetEventStatus` with illustrative DTCs `B1C01-49` (NVM CRC), `B1B05-86` (Hall pulse loss), `B1D01-49` (heater over-temperature) and `B1E50-49` (occupant plausibility) using debounce counters and freeze-frame data; never suppress a confirmed safety fault during sleep or recovery. | Ensures diagnosability and traceable fault-healing behaviour. | ASIL B (assumption) for reporting integrity | `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; `REQ-BODY-SEAT-025`; `SCN-BODY-SEAT-020` | Dem integration test / static analysis | `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` |
| SWE4-SEATDD-004 | SWE.4 | Guard all hardware register accesses with `volatile`, mask signed/unsigned conversions on Hall counts and NTC ADC values, bound retry loops with compile-time constants, and require satisfaction of the 9 V (illustrative) undervoltage gate before initiating an NVM write. | Prevents integer wrap, unbounded loops and mid-write brown-out corruption. | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-017`; `REQ-SEAT-HVAC-004` | Static analysis / unit test | `SCN-BODY-SEAT-018` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-SEATDD-001 | SYS.2 / SWE.1 | Key-fob or driver-profile-linked memory data shall be minimised, protected by NVM CRC and access control, and covered by a privacy retention rationale (assumption); profile ID on the bus is not an authentication credential by itself. | Prevents privacy leakage and profile spoofing. | Security / Medium | `REQ-BODY-SEAT-012`; `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-025` | Privacy review / security test | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012` |
| SEC-SEATDD-002 | SYS.2 / SWE.1 | LIN has no native authentication; `ECU-BODY-BCM` and `ECU-BODY-SEAT` shall validate frame counter, checksum, range and switch consistency, rate-limit recall/easy-entry requests and rely on gateway filtering so physical LIN injection cannot force unsafe motion (ISO/SAE 21434, UN R155). | Mitigates spoofing and replay on the low-cost switchpack bus. | Security / High | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-025`; `REQ-SEAT-POS-014` | Penetration test / SIL | `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-019` |
| SEC-SEATDD-003 | SWE.2 / SWE.3 | UDS `0x2E`, `0x2F` and `0x31` affecting memory, calibration or outputs shall require extended session plus SecurityAccess `0x27` or Authentication `0x29`, stationary interlock and a time-limited return to ECU control (30 s illustrative); rejected attempts shall be logged in diagnostic event memory. | Prevents unauthenticated memory tampering and forced motor or heater actuation. | Security / High | `REQ-BODY-SEAT-025`; `REQ-SEAT-MEM-012`; `REQ-SEAT-HVAC-014`; `REQ-SEAT-POS-017` | UDS negative-response / penetration test | `SCN-BODY-SEAT-020` |
| SEC-SEATDD-004 | SYS.2 / HWE.3 | Safety calibration, stored profiles and firmware shall be integrity-checked with versioned, authenticated updates per ISO 24089 and secure boot (assumption); an invalid NVM checksum disables recall and easy entry and falls back to manual adjustment. | Protects against corrupted or malicious updates and persistent NVM tampering. | Security / High | `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-025`; `REQ-SEAT-MEM-013`; ISO 24089 | Fuzz / OTA negative test | `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-020` |
| SEC-SEATDD-005 | SYS.2 / SWE.1 | Occupancy and buckle status frames shall carry validity and E2E protection on the restraint gateway path; the seat module shall accept OCS data as read-only input and log implausible or stale status with illustrative DTC `B1E50-49`, never issuing airbag deploy or suppress outputs. | Prevents spoofed occupancy from influencing restraint decisions. | Security / High | `REQ-BODY-SEAT-024`; `REQ-SEAT-OCC-014`; `REQ-SEAT-OCC-013`; `SCN-BODY-SEAT-020` | Gateway fuzz / HIL | `SCN-BODY-SEAT-020` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-SEATDD-002 | Functional and algorithmic chain record for seat memory, easy entry/exit and comfort control | `REQ-BODY-SEAT-011`..`REQ-BODY-SEAT-025`; `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020` | Chain trace review |
| SYS.1 | SYS1-SEATDD-001 | Key-fob/driver-profile memory store and recall, one-touch or press-and-hold, easy entry/exit with restore and override | `REQ-BODY-SEAT-012`; `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-023`; `SCN-BODY-SEAT-011` | Vehicle test / HIL |
| SYS.2 | SYS2-SEATDD-001 | `ECU-BODY-SEAT` SWC allocation (MEM, POS, HVAC, OCC, DIAG), BCM LIN master and CAN FD gateway; A/B NVM allocation | `SWC-SEAT-MEM`; `SWC-SEAT-POS`; `SWC-SEAT-HVAC`; `SWC-SEAT-OCC`; `REQ-BODY-SYS-014` | Architecture inspection / HIL |
| SWE.1 | SWE1-SEATDD-001 | Implement `REQ-SEAT-MEM-001`..`014`, `REQ-SEAT-POS-001`..`018`, `REQ-SEAT-HVAC-001`..`014`, `REQ-SEAT-OCC-001`..`014` with E2E, plausibility, undervoltage hold and secured diagnostics | `REQ-BODY-SEAT-011`..`REQ-BODY-SEAT-025`; `REQ-SEAT-MEM-004`; `REQ-SEAT-OCC-006` | SIL / inspection |
| SWE.3 | SWE3-SEATDD-001 | `Mem_MainFunction` validates A/B profiles, applies set window and Park/speed inhibit, sequences easy entry/exit and returns typed error codes | `REQ-SEAT-MEM-001`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-005`; `REQ-SEAT-MEM-008` | Unit test / SIL |
| SWE.4 | SWE4-SEATDD-002 | CRC16 plus magic/version/variant/sequence/range validation and dual-inverted `0xA5U`/`0x5AU` enable gate before any recall motion | `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-014`; `REQ-SEAT-MEM-004` | Static analysis / unit test / fault injection |
| SWE.4 | SWE4-SEATDD-003 | Dem reporting of illustrative `B1C01-49`, `B1B05-86`, `B1D01-49` and `B1E50-49` with debounce and freeze-frame data | `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024`; `SCN-BODY-SEAT-020` | Dem integration test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-SEATDD-003 | ISO 26262 safety chain record for unintended motion, entrapment, thermal cut-off and occupant plausibility | `REQ-BODY-SEAT-013`..`REQ-BODY-SEAT-016`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024` | Safety analysis review |
| SYS.1 | SF-SEATDD-001 | Safety Goal: prevent unintended automatic seat movement, entrapment and driver displacement; thermal and occupancy validity sub-goals | ASIL A / ASIL B (assumption) | `REQ-BODY-SEAT-013`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024` | HARA / FTA / FMEA |
| SYS.2 | SF-SEATDD-002 | TSR: stationary/Park inhibit, Hall-loss and anti-pinch stop with bounded reversal, independent hardware disable gate, 1 s thermal cut-off | ASIL B (assumption) / FTTI 100 ms and 1 s (illustrative) | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-SEAT-POS-016` | Fault injection / HIL |
| SWE.1 | SF-SEATDD-003 | SSR: E2E/counter and freshness supervision, speed/gear/door plausibility, A/B NVM CRC gate, all-motors-OFF safe default and Dem report | ASIL B (assumption) / 200 ms (illustrative) | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-005` | SIL / fault injection |
| SWE.3 | SF-SEATDD-004 | Module safety mechanism: bounded stall/pulse-loss timers, anti-pinch reverse cap, automatic-retry inhibit latch, dual-inverted drive enable | ASIL B (assumption) / 100 ms (illustrative) | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016`; `REQ-SEAT-MEM-003` | Unit test / fault injection |
| SWE.4 | SF-SEATDD-005 | Defensive code guard: static const limits, bounded loops, CRC16 + profile range/variant check before actuation, `Dem_SetEventStatus` on failure | ASIL B (assumption) / before actuation | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-004`; `REQ-SEAT-MEM-013` | Static analysis / unit test |
| SYS.2 | SF-SEATDD-007 | Occupant plausibility and FFI: read-only OCS interface, illustrative `B1E50-49` flag, timing/memory partition from QM comfort tasks | ASIL B (assumption) / 500 ms (illustrative) | `REQ-BODY-SEAT-024`; `REQ-SEAT-OCC-006`; `REQ-SEAT-OCC-007` | FFI analysis / HIL |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-SEATDD-004 | Non-functional and interface chain record for timing, LIN/CAN FD, undervoltage and UDS diagnostics | `IF-SEATDD-001`..`IF-SEATDD-008`; `NFR-SEATDD-001`..`NFR-SEATDD-006` | Interface review |
| SYS.1 | NFR-SEATDD-001 | 100 ms (illustrative) motor stop, 200 ms (illustrative) state supervision, 1 s (illustrative) thermal cut-off, 100 ms (illustrative) occupancy publish | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-019`; `REQ-BODY-SEAT-024` | Timing measurement / HIL |
| SYS.2 | IF-SEATDD-001 | LIN 2.x / ISO 17987 command and status with counter/checksum and 200 ms (illustrative) timeout; CAN FD key-profile and vehicle state with E2E | `REQ-BODY-SEAT-011`; `REQ-BODY-SYS-014`; `IF-SEAT-MEM-002` | LIN/CAN trace / HIL |
| SWE.1 | NFR-SEATDD-003 | Undervoltage below 9 V (illustrative) stops motion/comfort, blocks NVM writes and preserves active copy; 100 uA (illustrative) sleep budget | `REQ-BODY-SEAT-017`; `REQ-BODY-SYS-005`; `REQ-SEAT-POS-013` | Supply sweep / sleep-current test |
| SWE.3 | NFR-SEATDD-002 | Static allocation, WCET 0.8 ms in `SeatMotion20ms` and 0.4 ms in `SeatFast10ms`, about 3 KB stack (all illustrative) | `SWC-SEAT-MEM`; `SWC-SEAT-POS`; `REQ-BODY-SYS-020` | WCET / static analysis |
| SWE.4 | IF-SEATDD-005 | UDS `0x22`/`0x2E`/`0x2F`/`0x31`/`0x27`/`0x29`/`0x19`/`0x14` with illustrative DTCs including `B1E50-49` and Dem freeze-frame | `REQ-BODY-SEAT-025`; `REQ-BODY-SEAT-024`; ISO 14229-1 | UDS integration test |
| SWE.4 | SEC-SEATDD-003 | Authenticated and stationary-interlocked diagnostic writes with 30 s (illustrative) actuator override cap and event logging | `REQ-BODY-SEAT-025`; `REQ-SEAT-MEM-012` | Penetration / UDS test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-SEATDD-005 | Hardware and domain chain record for H-bridges, Hall, heater cut-off and dual-copy NVM | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-019`; ISO 16750-2 | Hardware review |
| DOM | DOM-SEATDD-005 | Stored memory profiles and learned limits shall survive KL30 loss and interrupted writes without corruption; key-profile linkage is an OEM policy with privacy rationale | `REQ-BODY-SEAT-017`; `REQ-BODY-SEAT-012`; `StR-BODY-SEAT-002` | Policy review / bench power-cut test |
| SYS.1 | SYS1-SEATDD-003 | Vehicle safety goal to prevent unintended motion and entrapment, and preserve profiles across power loss | `REQ-BODY-SEAT-014`; `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-016` | HARA / vehicle test |
| SYS.2 | SYS2-SEATDD-003 | Dual-copy NVM A/B with CRC16 and sequence, undervoltage write lockout below 9 V (illustrative), and recall inhibit on invalid records | `REQ-BODY-SEAT-017`; `REQ-SEAT-MEM-003`; `REQ-SEAT-MEM-013` | HIL / power-cut bench test |
| HWE.1 | HWE-SEATDD-001 | 32-bit automotive MCU with lockstep or external watchdog/SBC, LIN 2.x / ISO 17987 transceiver and bus wake (illustrative) | `REQ-BODY-SEAT-011`; `REQ-BODY-SEAT-017` | Schematic inspection / bench test |
| HWE.2 | HWE-SEATDD-002 | Per-axis H-bridge with PWM, current sense, Hall pulse input and independent hardware disable gate; heater HSD/PWM with NTC and independent comparator | `REQ-BODY-SEAT-015`; `REQ-BODY-SEAT-018`; `REQ-BODY-SEAT-019` | Bench stall / thermal test |
| HWE.3 | HWE-SEATDD-005 | Two-copy A/B NVM with brown-out detection and undervoltage write lockout, 9-16 V ISO 16750-2 Code C tolerance and EMC hardening | `REQ-BODY-SEAT-017`; `REQ-SEAT-POS-013`; ISO 16750-2 | Brown-out / EMC / NVM endurance test |

## Vehicle-to-Stack Context Diagram

Cites `DOM-SEATDD-001`..`DOM-SEATDD-006`, `SYS1-SEATDD-001`..`SYS1-SEATDD-003`, `SYS2-SEATDD-001`, `SWE2-SEATDD-001`, `SWE3-SEATDD-001`, `SWE4-SEATDD-002` and canonical anchors `REQ-BODY-SEAT-011`..`REQ-BODY-SEAT-025`, `SCN-BODY-SEAT-011`..`SCN-BODY-SEAT-020`.

```mermaid
flowchart TD
    VEH["Vehicle and driver: key fob, switches, thermal comfort, occupancy"] --> DOM["DOM: OEM profile policy, FMVSS 208, NVM retention, UNECE R155"]
    DOM --> SYS1["SYS.1: memory recall, easy entry/exit, thermal and safety goals"]
    SYS1 --> SYS2["SYS.2: ECU-BODY-SEAT allocation, BCM LIN master, TSR and FTTI"]
    SYS2 --> HWE["HWE: H-bridges, Hall, NTC, heater PWM, A/B NVM, KL30 monitor"]
    SYS2 --> SWE1["SWE.1: SWC-SEAT-MEM, POS, HVAC, OCC requirements and SSR"]
    SWE1 --> SWE2["SWE.2: AUTOSAR Classic RTE / VFB, BSW, tasks"]
    SWE2 --> SWE3["SWE.3: Mem_MainFunction, Pos_MainFunction, Hvac_ThermalControl"]
    SWE3 --> SWE4["SWE.4: MISRA C 2025 CRC and stored-profile validation, Dem guards"]
    SWE4 --> SAFE["Safe state: motors OFF, recall inhibited, heater cut-off, last valid NVM"]
```

## System Architecture Diagram

Cites `SYS2-SEATDD-001`..`SYS2-SEATDD-005`, `HWE-SEATDD-001`..`HWE-SEATDD-006`, `IF-SEATDD-001`..`IF-SEATDD-007` and `SF-SEATDD-002`, showing the seat ECU, motor/heater/ventilation/occupant architecture and the safe-state path.

```mermaid
flowchart LR
    KEY["Key fob and driver profile"] --> DOOR["Door module / BCM"]
    DOOR -->|"CAN FD with E2E profile ID and vehicle state"| BCM["ECU-BODY-BCM LIN master"]
    SWP["Door and seat switchpacks"] -->|"LIN ISO 17987"| BCM
    BCM -->|"IF-SEATDD-001 LIN commands"| ECU["ECU-BODY-SEAT AUTOSAR Classic"]
    OCS["Restraint OCS ECU"] -->|"read-only occupancy status"| BCM
    BCM -->|"vehicle state and OCS status"| ECU
    PWR["KL30 and KL15 fused power"] --> ECU
    ECU --> HB["Per-axis H-bridge and current sense"]
    HB --> MOT["Fore-aft height recline tilt lumbar motors"]
    MOT --> HALL["Hall pulse feedback"]
    HALL --> ECU
    ECU --> HSD["Heater PWM high-side and NTC ADC"]
    HSD --> MAT["Cushion and backrest heater mats"]
    HSD --> CMP["Independent hardware thermal comparator"]
    CMP -->|"hardware disable"| HSD
    ECU --> FAN["Ventilation fan and massage pump / valve drivers"]
    ECU --> OCCIF["Occupancy sensor excitation and buckle discrete"]
    OCCIF --> BCM
    ECU --> NVM["A/B NVM with CRC and sequence"]
    ECU -->|"UDSonLIN secured diagnostics"| TST["Diagnostic tester via gateway"]
    ECU --> SAFE["Safe state: all motors and heaters OFF, recall inhibited"]
```

## Functional and Algorithmic Flow Diagram

Cites `ALG-SEATDD-001`..`ALG-SEATDD-010`, `SF-SEATDD-003` and `SF-SEATDD-004`, covering key-profile selection, set-then-slot, A/B CRC validation, recall inhibit, Hall/anti-pinch and undervoltage branches from `REQ-BODY-SEAT-012`..`REQ-BODY-SEAT-019` and `REQ-BODY-SEAT-023`.

```mermaid
flowchart TD
    START["Key profile ID and memory command"] --> DEB{"Set request within 5 s illustrative"}
    DEB -->|"yes"| STORE["Build A/B record with CRC16 and sequence"]
    DEB -->|"no recall or easy entry"| INH{"Stationary in Park and speed gear valid"}
    INH -->|"no"| REJECT["Reject automatic motion and report status"]
    INH -->|"yes"| CRC{"A/B CRC magic version variant range valid"}
    CRC -->|"no"| REC["NVM recovery: inhibit recall and report B1C01-49"]
    CRC -->|"yes"| UV{"KL30 above 9 V illustrative"}
    UV -->|"no"| HOLD["Undervoltage hold: stop motors, abort NVM write"]
    UV -->|"yes"| TRG{"Target within learned limits"}
    TRG -->|"no"| REC
    TRG -->|"yes"| MOVE["Issue TargetMoveReq and energize axis H-bridge"]
    MOVE --> MON{"Hall pulses present and current plausible"}
    MON -->|"pulse loss or stall"| STOP["Stop axis within 100 ms illustrative and Dem DTC"]
    MON -->|"obstacle current and pulse agree"| REV["Stop and reverse up to 20 mm or 2 s illustrative"]
    MON -->|"valid"| DONE{"Target reached or cancel input"}
    DONE -->|"yes"| SAVE["Persist current positions via inactive A/B copy"]
    DONE -->|"no"| MOVE
    STOP --> SAFE["Safe state: automatic recall inhibited until normalization"]
    REV --> SAFE
    STORE --> SAVE
```

## Interaction Sequence Diagram

Cites `SF-SEATDD-002`, `SF-SEATDD-003`, `IF-SEATDD-001`, `IF-SEATDD-006`, `NFR-SEATDD-003` and `ALG-SEATDD-006`, illustrating seat memory recall with an undervoltage fault, interrupted A/B NVM write rollback and recovery per `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` and `REQ-BODY-SEAT-017`.

```mermaid
sequenceDiagram
    participant DRV as Driver and Key Fob
    participant BCM as BCM and Gateway
    participant ECU as ECU-BODY-SEAT
    participant MEM as SWC-SEAT-MEM
    participant RTE as RTE and NvM
    participant POS as SWC-SEAT-POS
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>BCM: Key fob profile 2 and door open in Park
    BCM->>ECU: IF-SEATDD-002 profile ID vehicle state and recall request
    ECU->>RTE: Rte_Read profile and vehicle state with E2E check
    RTE-->>MEM: Valid stationary and Park status
    MEM->>RTE: NvM_ReadBlock copy A and copy B
    RTE-->>MEM: Both copies with CRC16 and sequence
    MEM->>MEM: Validate magic version variant range and CRC16
    MEM->>RTE: Rte_Write TargetMoveReq slot 2
    RTE->>POS: TargetMoveReq with profile ID
    POS->>POS: Energize axes with Hall pulse supervision
    POS-->>MEM: Motion active and axis counts
    Note over ECU,RTE: Fault injection - KL30 drops below 9 V illustrative mid-recall
    ECU->>POS: Undervoltage stop all motors within 100 ms illustrative
    POS->>POS: De-energise H-bridges and set dual-inverted disable
    MEM->>RTE: Abort inactive A/B copy write and keep last valid copy
    MEM->>DEM: Dem_SetEventStatus NVM write interrupted and low voltage
    DEM-->>TST: Snapshot KL30 voltage axis counts sequence and CRC
    Note over DRV,ECU: Recovery - KL30 returns above 9.5 V illustrative
    DRV->>BCM: Ignition ON and new recall request
    BCM->>ECU: Revalidated profile ID and vehicle state
    ECU->>RTE: NvM_ReadBlock copy A and copy B
    MEM->>MEM: Select higher sequence valid copy and verify range
    MEM->>RTE: Rte_Write TargetMoveReq slot 2
    RTE->>POS: TargetMoveReq after undervoltage recovery
    POS-->>MEM: Target reached and Hall counts valid
    MEM->>RTE: NvM_WriteBlock inactive copy with CRC16 and read-back
    MEM->>DEM: Dem_SetEventStatus faults PASSED after good cycles
    TST->>ECU: UDS 0x19 ReadDTCInformation snapshot
    ECU-->>TST: Voltage position and NVM record status
```

## SWC and Software Architecture Diagram

Cites `SWE2-SEATDD-001`..`SWE2-SEATDD-003`, `SWE3-SEATDD-001`..`SWE3-SEATDD-004`, `IF-SEATDD-001`..`IF-SEATDD-006` and `SEC-SEATDD-003`, showing AUTOSAR Classic layers, RTE/VFB, SWCs, runnables and interfaces.

```mermaid
flowchart TD
    subgraph APP["Application SWC layer"]
        MEM["SWC-SEAT-MEM: Mem_MainFunction 20 ms and Mem_ValidateProfile"]
        POS["SWC-SEAT-POS: Pos_MainFunction 10 ms anti-pinch and Hall"]
        HVAC["SWC-SEAT-HVAC: Hvac_ThermalControl 20 ms and comfort state"]
        OCC["SWC-SEAT-OCC: Occ_Plausibility 20 ms and buckle debounce"]
        DIAG["SWC-SEAT-DIAG: secured UDS 0x2E 0x2F 0x31 gate"]
    end
    subgraph RTEVFB["AUTOSAR RTE and VFB"]
        RTE["RTE ports: MemCmd TargetMoveReq SeatPosCmd ComfortCmd OccupancyStatus"]
    end
    subgraph BSW["BSW"]
        COM["Com LinIf LinTp CanIf CanNm with E2E"]
        NVM["NvM dual A/B blocks and CRC"]
        DEM["Dem and Dcm UDSonLIN and event memory"]
        ECUM["EcuM WdgM IoHwAb and power mode"]
    end
    MCAL["MCAL: ADC PWM DIO GPT LIN and SPI / I2C"]
    MEM --> RTE
    POS --> RTE
    HVAC --> RTE
    OCC --> RTE
    DIAG --> RTE
    RTE --> COM
    RTE --> NVM
    RTE --> DEM
    RTE --> ECUM
    COM --> MCAL
    NVM --> MCAL
    ECUM --> MCAL
    DEM --> COM
```

## State Flow and State Machine

Cites `SWE3-SEATDD-001`..`SWE3-SEATDD-004`, `SF-SEATDD-002`, `NFR-SEATDD-003` and `REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-019`, `REQ-BODY-SEAT-023`, covering operational, degraded and safe states.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> IDLE: NVM CRC and variant valid
    INIT --> NVM_RECOVERY: CRC or variant invalid
    NVM_RECOVERY --> IDLE: normalized and valid copy stored
    NVM_RECOVERY --> SAFE_STATE: both copies invalid
    IDLE --> PROFILE_SELECT: valid key profile or set request
    PROFILE_SELECT --> IDLE: store confirmed and read back
    PROFILE_SELECT --> RECALL_ACTIVE: parked recall request and valid profile
    IDLE --> RECALL_ACTIVE: one touch or held recall in allowed state
    IDLE --> MANUAL_ADJUST: manual switch held
    MANUAL_ADJUST --> IDLE: switch released or timeout
    IDLE --> EASY_ENTRY: ignition OFF or door open in Park
    EASY_ENTRY --> EASY_EXIT_RESTORE: ignition ON or ACC
    EASY_EXIT_RESTORE --> IDLE: restore complete
    EASY_ENTRY --> IDLE: driver cancel input
    IDLE --> COMFORT_ACTIVE: valid heat vent massage or lumbar request
    COMFORT_ACTIVE --> THERMAL_DERATE: NTC near calibrated level limit
    THERMAL_DERATE --> COMFORT_ACTIVE: temperature recovered
    THERMAL_DERATE --> SAFE_STATE: over temperature or NTC fault
    COMFORT_ACTIVE --> IDLE: request off or ignition OFF
    IDLE --> DIAG_CONTROL: extended session and security access active
    DIAG_CONTROL --> IDLE: return to ECU control or timeout
    RECALL_ACTIVE --> IDLE: target reached or cancel input
    RECALL_ACTIVE --> UNDERVOLTAGE_HOLD: KL30 below 9 V illustrative
    RECALL_ACTIVE --> SAFE_STATE: Hall pulse loss or obstacle reversal cap
    EASY_ENTRY --> UNDERVOLTAGE_HOLD: KL30 below 9 V illustrative
    UNDERVOLTAGE_HOLD --> IDLE: supply recovered and A/B profile revalidated
    SAFE_STATE --> IDLE: fault healed and axis normalized
    IDLE --> SLEEP: sleep conditions and outputs off
    SLEEP --> INIT: wake on LIN door or ignition
```

## Module Design and Code-Level Design

**SWE.3 module contract:** `Mem_MainFunction` in `SWC-SEAT-MEM`, 20 ms period (illustrative), non-reentrant. Required ports: `Rte_Read_P-KeyProfileId`, `Rte_Read_P-MemCmd`, `Rte_Read_P-VehState`, `Rte_Read_P-SeatPosStatus`, `Rte_Read_P-KL30Voltage`, `NvM_ReadBlock`, `NvM_WriteBlock`, `Dem_SetEventStatus`. Provided ports: `Rte_Write_P-TargetMoveReq`, `Rte_Write_P-MemStatus`, `Rte_Call_NvM_WriteAll` (illustrative). Internal data: `st_CopyA` and `st_CopyB` static raw profile buffers (40 bytes each illustrative), `st_ActiveProfile` decoded target vector of 6 signed int16 axes (illustrative), `u16_ActiveSeq`, `u8_WriteInProgress`, `u8_Enable` and `u8_EnableInv` dual-inverted drive-enable words, and static const calibration limits. Error handling return codes: `MEM_E_OK`, `MEM_E_CRC`, `MEM_E_MAGIC`, `MEM_E_VERSION`, `MEM_E_VARIANT`, `MEM_E_SEQ`, `MEM_E_RANGE`, `MEM_E_NOT_PARKED`, `MEM_E_UNDERVOLT`, `MEM_E_NVM_BUSY`, `MEM_E_INHIBIT`; WCET 0.8 ms, stack about 1 KB, RAM about 1.5 KB (all illustrative). On any error the module clears both enable words, inhibits automatic motion, keeps the last valid copy and calls `Dem_SetEventStatus` with the corresponding event ID.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):** CRC16-CCITT validation of both stored A/B profile copies over raw bytes (no pointer punning), magic/version/variant/sequence/range checks, dual-inverted safety enable gate, undervoltage and stationary precondition checks before actuation, and Dem reporting including illustrative `B1E50-49` for occupant plausibility.

```c
/* SWE.4 illustrative - static allocation and CRC / stored-profile validation */
#include "SeatMem_Types.h"

#define SEATDD_RAW_LEN          (40U)      /* illustrative NVM record size */
#define SEATDD_CRC_LEN          (38U)      /* bytes before 2-byte CRC16 */
#define SEATDD_SEQ_OFFSET       (12U)
#define SEATDD_MAGIC            (0x53454BU) /* 'SEB' */
#define SEATDD_VERSION          (0x0002U)
#define SEATDD_VARIANT_DRV      (0x11U)     /* illustrative */
#define SEATDD_AXIS_COUNT       (6U)
#define SEATDD_ENABLE_OK        (0xA5U)
#define SEATDD_ENABLE_INV       (0x5AU)
#define SEATDD_UV_STOP_MV       (9000U)     /* 9 V illustrative */
#define SEATDD_EV_NVM_CRC       (0xB1C149U) /* B1C01-49 illustrative */
#define SEATDD_EV_OCC_PLUS      (0xB1E550U) /* B1E50-49 illustrative */

typedef struct {
    uint32 u32_Magic;
    uint16 u16_Version;
    uint16 u16_Variant;
    uint32 u32_Seq;
    int16  s16_Target[SEATDD_AXIS_COUNT];
} SeatDD_ProfileType;

typedef struct {
    uint8  au8_Raw[SEATDD_RAW_LEN];
    uint16 u16_StatusCode;
} SeatDD_CopyType;

static SeatDD_CopyType   st_Copy[2U];
static SeatDD_ProfileType st_ActiveProfile;
static uint8             u8_Enable;
static uint8             u8_EnableInv;
static uint32            u32_ActiveSeq;
static const int16       s16_MaxTicks[SEATDD_AXIS_COUNT] = {
    12000, 6000, 8000, 5000, 4000, 3000 /* illustrative learned limits */
};

static uint16 SeatDD_Crc16Ccitt(const uint8 * const pu8_Data, const uint16 u16_Len)
{
    uint16 u16_Crc = 0xFFFFU;
    uint16 u16_Idx;
    uint8  u8_Bit;
    for (u16_Idx = 0U; u16_Idx < u16_Len; ++u16_Idx)
    {
        u16_Crc ^= ((uint16)pu8_Data[u16_Idx] << 8);
        for (u8_Bit = 0U; u8_Bit < 8U; ++u8_Bit)
        {
            if ((u16_Crc & 0x8000U) != 0U)
            {
                u16_Crc = (uint16)((u16_Crc << 1) ^ 0x1021U);
            }
            else
            {
                u16_Crc = (uint16)(u16_Crc << 1);
            }
        }
    }
    return u16_Crc;
}

static uint32 SeatDD_GetBe32(const uint8 * const pu8_Src)
{
    return (((uint32)pu8_Src[0U] << 24) |
            ((uint32)pu8_Src[1U] << 16) |
            ((uint32)pu8_Src[2U] << 8)  |
            ((uint32)pu8_Src[3U]));
}

static int16 SeatDD_GetBe16(const uint8 * const pu8_Src)
{
    return (int16)(((uint16)pu8_Src[0U] << 8) | (uint16)pu8_Src[1U]);
}

static uint8 SeatDD_ValidateCopy(const SeatDD_CopyType * const pst_Copy,
                                 SeatDD_ProfileType * const pst_Out)
{
    uint8  u8_Result = MEM_E_CRC;
    uint16 u16_Crc;
    uint16 u16_Off;
    uint8  u8_Axis;
    uint16 u16_Calc;

    if ((pst_Copy != NULL_PTR) && (pst_Out != NULL_PTR))
    {
        u16_Calc = SeatDD_Crc16Ccitt(&pst_Copy->au8_Raw[0U], SEATDD_CRC_LEN);
        u16_Crc = (uint16)(((uint16)pst_Copy->au8_Raw[SEATDD_CRC_LEN] << 8) |
                           (uint16)pst_Copy->au8_Raw[SEATDD_CRC_LEN + 1U]);
        if (u16_Calc == u16_Crc)
        {
            pst_Out->u32_Magic   = SeatDD_GetBe32(&pst_Copy->au8_Raw[0U]);
            pst_Out->u16_Version = (uint16)SeatDD_GetBe16(&pst_Copy->au8_Raw[4U]);
            pst_Out->u16_Variant = (uint16)SeatDD_GetBe16(&pst_Copy->au8_Raw[6U]);
            pst_Out->u32_Seq     = SeatDD_GetBe32(&pst_Copy->au8_Raw[SEATDD_SEQ_OFFSET]);
            u16_Off = 16U;
            for (u8_Axis = 0U; u8_Axis < SEATDD_AXIS_COUNT; ++u8_Axis)
            {
                pst_Out->s16_Target[u8_Axis] = SeatDD_GetBe16(&pst_Copy->au8_Raw[u16_Off]);
                u16_Off = (uint16)(u16_Off + 2U);
            }
            if ((pst_Out->u32_Magic != SEATDD_MAGIC) ||
                (pst_Out->u16_Version != SEATDD_VERSION) ||
                (pst_Out->u16_Variant != SEATDD_VARIANT_DRV))
            {
                u8_Result = MEM_E_VARIANT;
            }
            else
            {
                u8_Result = MEM_E_OK;
                for (u8_Axis = 0U; u8_Axis < SEATDD_AXIS_COUNT; ++u8_Axis)
                {
                    if (pst_Out->s16_Target[u8_Axis] > s16_MaxTicks[u8_Axis])
                    {
                        u8_Result = MEM_E_RANGE;
                    }
                }
            }
        }
    }
    return u8_Result;
}

static void SeatDD_DisableDrive(void)
{
    u8_Enable    = 0U;
    u8_EnableInv = 0U;
}

static uint8 SeatDD_AuthorizeRecall(const uint16 u16_Kl30Mv,
                                    const boolean b_StationaryPark,
                                    const boolean b_OccPlausible)
{
    uint8    u8_Result = MEM_E_OK;
    uint8    u8_Idx;
    uint32   u32_BestSeq = 0U;
    boolean  b_Found = FALSE;
    SeatDD_ProfileType st_Cand;

    SeatDD_DisableDrive();
    if (!b_OccPlausible)
    {
        (void)Dem_SetEventStatus(SEATDD_EV_OCC_PLUS, DEM_EVENT_STATUS_FAILED);
    }
    if ((u16_Kl30Mv < SEATDD_UV_STOP_MV) || (!b_StationaryPark))
    {
        u8_Result = ((u16_Kl30Mv < SEATDD_UV_STOP_MV) ?
                     MEM_E_UNDERVOLT : MEM_E_NOT_PARKED);
    }
    else
    {
        for (u8_Idx = 0U; u8_Idx < 2U; ++u8_Idx)
        {
            if (SeatDD_ValidateCopy(&st_Copy[u8_Idx], &st_Cand) == MEM_E_OK)
            {
                if ((!b_Found) || (st_Cand.u32_Seq > u32_BestSeq))
                {
                    st_ActiveProfile = st_Cand;
                    u32_ActiveSeq = st_Cand.u32_Seq;
                    u32_BestSeq = st_Cand.u32_Seq;
                    b_Found = TRUE;
                }
            }
        }
        if (!b_Found)
        {
            u8_Result = MEM_E_CRC;
            (void)Dem_SetEventStatus(SEATDD_EV_NVM_CRC, DEM_EVENT_STATUS_FAILED);
        }
        else
        {
            u8_Enable    = SEATDD_ENABLE_OK;
            u8_EnableInv = SEATDD_ENABLE_INV;
        }
    }
    if (u8_Result != MEM_E_OK)
    {
        SeatDD_DisableDrive();
    }
    return u8_Result;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 defines SYS.1-SYS.5 and SWE.1-SWE.6; this repository documents `SWE.3 = module/detailed design` and `SWE.4 = code-level design` | [Requirement Decomposition Standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [ASPICE 4.1](https://www.automotivespice.com/) | Standard / Verified (repo convention) |
| ISO 26262:2018 safety chain HARA -> Safety Goal -> TSR -> SSR -> safety mechanism -> defensive code; ASIL A/B values in this chain are preliminary | [ISO 26262:2018](https://www.iso.org/standard/68383.html) and [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | Standard / (assumption) |
| MISRA C:2025 and CERT C: static allocation, bounded loops, explicit initialisation, E2E and Dem guards before actuation | [MISRA](https://www.misra.org.uk/) and [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) | Standard |
| LIN has no built-in security; UDS `0x2F`, `0x22`, `0x2E`, `0x31` have been abused when unauthenticated; gateway filtering recommended | [Murvay et al., BCM security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) | Verified (peer-reviewed) |
| Key-fob/driver profile linkage, 3 slots, 5 s set window and privacy retention rules | [BMW E46 Central Body Electronics](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) (3 slots in NVM, 7 s set window); [AUMOVIO seat comfort systems](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html) (key-personalised memory, vendor claim) | Verified (slot count and set window) / (illustrative) for 5 s and key linkage |
| Hall pulse feedback, end-stop learning, NVM storage of positions and limits, soft stops and anti-pinch | [Jaguar XF seat modules](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/); [BMW E6x Body Electronics III](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST402%20Body%20Electronics%20III/08%20E6x%20Body%20Electronics.pdf); [Bitron chassis seat control modules](https://www.bitron.com/en/industries/automotive/chassis) | Verified / Vendor claim |
| Easy entry/exit rearward travel 40/80/150 mm, 50.8 mm and 55 mm, cancel on driver input, restore on ACC/ignition ON | [Nissan Quest ADP service manual](https://jdmfsm.info/Auto/Japan/Nissan/Quest/E52%20Quest%20%282011-2016%29/2016%20Quest%20E52%20Service%20Manual%20USDM%20%28SM16E00E52U0%29/ADP.pdf); [Lincoln Aviator front seats](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html); [Dodge Ram memory seat module description](https://workshop-manuals.com/dodge/ram_3500_2wd/l6-6.7l_dsl_turbo/relays_and_modules/relays_and_modules_body_and_frame/memory_positioning_module/component_information/description_and_operation/memory_seat_module_description/page_38/) | Verified (OEM examples, not a single OEM allocation) |
| Heating set points 40 degC cushion and 42 degC backrest; absolute cut-off 65 degC function-page example; Webasto thermostat opens at 70 degC | [WO2021126576A1](https://patents.google.com/patent/WO2021126576A1/en); [Webasto CARBONTECH installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) | (illustrative) / Vendor claim |
| NTC ~10 kOhm at 20 degC and 3 kOhm at 50 degC; DTC B1C57 for open passenger heater thermistor; Saab below 0.6 V or above 5 V for more than 1 s disables heated seat | [Honda Insight DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf); [Saab 9-5 WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory) | Verified (OEM service examples) |
| FMVSS 208 belt warning visual and audible first-phase >= 30 s; OCS is a restraint-system function external to the seat module | [49 CFR 571.208 (eCFR)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208); [US6578871 B2](https://patents.google.com/patent/US6578871) | Standard / Verified |
| DTC `B1E50-49` for occupant detection circuit fault or implausible classification, and `B1C01-49` for NVM checksum mismatch | [Seat and Comfort Deep Dive](../seat-and-comfort.md) | (illustrative) aligned with deep-dive base code B1E50 |
| LIN-slave power seat reference with Hall feedback and NVM; 100 uA sleep budget and 9-16 V ISO 16750-2 Code C | [TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ECU-BODY-SEAT README](../../../../../ecus/seat-module/README.md) | Vendor claim / Standard / (illustrative) |

## References
1. [Requirement Decomposition Standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (Standard / repo baseline)
2. Spec Kit + V-Model Playbook (`../../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26 (Standard / repo baseline)
3. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-26 (Standard)
4. [ISO 26262:2018](https://www.iso.org/standard/68383.html) and [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) - accessed 2026-12-26 (Standard)
5. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html) - accessed 2026-12-26 (Standard)
6. [ISO/SAE 21434:2021 preview](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) - accessed 2026-12-26 (Standard)
7. [MISRA C:2025](https://www.misra.org.uk/) and [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard)
8. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-26 (Standard)
9. [ISO 14229-1 (UDS)](https://www.iso.org/standard/72439.html) and [ISO 17987 (LIN)](https://www.iso.org/standard/63971.html) - accessed 2026-12-26 (Standard)
10. [ISO 11898-1/2 (CAN FD)](https://www.iso.org/standard/86384.html) and [ISO 24089 (OTA)](https://www.iso.org/standard/80985.html) - accessed 2026-12-26 (Standard)
11. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) and [49 CFR 571.208 (FMVSS 208)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) - accessed 2026-12-26 (Standard)
12. [Seat and Comfort Deep Dive](../seat-and-comfort.md) - accessed 2026-12-25 (canonical `REQ-BODY-SEAT-011`..`025`, `SCN-BODY-SEAT-011`..`020`, `B1E50-49` illustrative)
13. [Seat Position, Memory and Comfort Control function page](../../03-functions/seat-comfort.md) - accessed 2026-12-25 (canonical `REQ-BODY-SEAT-001`..`010`)
14. [ECU-BODY-SEAT README](../../../../../ecus/seat-module/README.md) and SWCs [SWC-SEAT-MEM](../../../../../ecus/seat-module/swcs/SWC-SEAT-MEM.md), [SWC-SEAT-POS](../../../../../ecus/seat-module/swcs/SWC-SEAT-POS.md), [SWC-SEAT-HVAC](../../../../../ecus/seat-module/swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](../../../../../ecus/seat-module/swcs/SWC-SEAT-OCC.md) - accessed 2026-12-25
15. [BMW E46 Central Body Electronics (ST034)](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) and [BMW E6x Body Electronics III (ST402)](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST402%20Body%20Electronics%20III/08%20E6x%20Body%20Electronics.pdf) - accessed 2026-12-25 (Verified)
16. [Jaguar XF seat modules](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/), [Lincoln Aviator front seats](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html), [Nissan Quest ADP service manual](https://jdmfsm.info/Auto/Japan/Nissan/Quest/E52%20Quest%20%282011-2016%29/2016%20Quest%20E52%20Service%20Manual%20USDM%20%28SM16E00E52U0%29/ADP.pdf) - accessed 2026-12-25 (Verified)
17. [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron chassis seat control modules](https://www.bitron.com/en/industries/automotive/chassis), [AUMOVIO seat comfort systems](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html), [HIRAIN seat control solutions](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html) - accessed 2026-12-25 (Vendor claim)
18. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf), [TI Smart Power Switch Seat Heater Reference Design](https://www.ti.com/lit/ug/tidud91/tidud91.pdf), [Webasto CARBONTECH installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25 (Vendor claim)
19. [Saab 9-5 WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), [Honda Insight DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf), [Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153) - accessed 2026-12-25 (Verified OEM examples)
20. [WO2021126576A1 Automatic seat thermal comfort control](https://patents.google.com/patent/WO2021126576A1/en), [US6578871 B2 Occupant weight detection](https://patents.google.com/patent/US6578871) - accessed 2026-12-25 (Patent examples, illustrative)
21. [Murvay et al. - BCM centered in-vehicle network security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25 (Verified)
22. [Seat Comfort Feature-Level Chain](../../09-level-chains/seat-comfort.md) - accessed 2026-12-26 (canonical `REQ-BODY-SEAT-001`..`010` chain counterpart)

---
*See also: [Decomposition standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Seat and Comfort Deep Dive](../seat-and-comfort.md)*
