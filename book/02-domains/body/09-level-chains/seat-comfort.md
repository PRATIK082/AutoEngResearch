# Level Chain - Seat Comfort (Body Domain / Seat Control Module)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Body domain / Seat Control Module (SCM) owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-SEAT-001..025`, `SCN-BODY-SEAT-001..020`, `REQ-SEAT-POS-001..018`, `REQ-SEAT-MEM-001..014`, `REQ-SEAT-HVAC-001..014`, `REQ-SEAT-OCC-001..014`, `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive; ISO 14229; ISO 11898; ISO 17987; ISO 24089)

## Feature scope and assumptions

This chain covers power seat position adjustment, memory store and recall with driver-key association, heating, ventilation, massage, lumbar support, easy entry/exit and occupant/buckle detection for the front seats. The observed vehicle behaviour spans manual held-switch control, stationary automatic positioning, closed-loop thermal comfort, advisory occupancy reporting and deterministic safe-state degradation on communication, sensor or supply faults. ASIL A/B allocations, FTTI values, timing thresholds, current limits and DTC codes in this document are **(illustrative)** or **(assumption)** pending the vehicle HARA and OEM calibration; the cited supplier ASIL B capability is a vendor claim, not a HARA outcome. Non-goals are certified occupant classification for airbag suppression (owned by the restraint ECU and a certified OCS per `REQ-SEAT-OCC-013`), seat structure/crashworthiness certification and body-domain gateway security policy.

**Chain record index (CH-BODY-SEAT-NNN):**

| Chain record | Chain scope | Primary canonical anchors |
|---|---|---|
| CH-BODY-SEAT-001 | Domain policy and regulatory scope | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-009`, `StR-BODY-SEAT-001..005` |
| CH-BODY-SEAT-002 | Functional and algorithmic decomposition | `REQ-BODY-SEAT-001..025`, `SCN-BODY-SEAT-001..020` |
| CH-BODY-SEAT-003 | Non-functional and interface decomposition | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SEAT-010` |
| CH-BODY-SEAT-004 | Functional safety chain | `REQ-BODY-SEAT-002`, `-003`, `-005`, `-007`, `-009`, `-014`, `-016`, `-019` |
| CH-BODY-SEAT-005 | Hardware and domain chain | `REQ-BODY-SEAT-002`, `-004`, `-007`, `-010`, `-015`, `-017` |
| CH-BODY-SEAT-006 | Software architecture and module design | `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC` |
| CH-BODY-SEAT-007 | Code-level guards and diagnostics | `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-002..004`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-020` |
| CH-BODY-SEAT-008 | Cybersecurity and diagnostic boundary | `REQ-BODY-SEAT-025`, `REQ-SEAT-OCC-014`, `REQ-SEAT-MEM-012` |
| CH-BODY-SEAT-009 | All seven diagram and design views | `SCN-BODY-SEAT-001..020`, `REQ-SEAT-POS-001..018`, `REQ-SEAT-MEM-001..014`, `REQ-SEAT-HVAC-001..014`, `REQ-SEAT-OCC-001..014` |

> Table columns for every requirement group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`.

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-SEAT-001 | DOM | The body domain shall provide manual multi-axis seat adjustment and comfort activation as customer-visible functions bounded by calibrated travel, pressure, run-time and current envelopes (illustrative). | Ergonomic intent with predictable stop-on-release and bounded actuator duty. | QM / High | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-008`, `StR-BODY-SEAT-001` | Inspection / Vehicle demonstration | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-014` |
| DOM-SEAT-002 | DOM | The body domain shall support driver-key-associated memory profiles (slots 1-3 illustrative) and easy entry/exit subordinate to stationary state, with retention across KL30 loss and no accidental overwrite. | Multiple-driver personalisation must not produce unexpected motion or lost profiles. | QM / High | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-012`, `REQ-BODY-SEAT-023`, `StR-BODY-SEAT-002` | Inspection / Vehicle test | `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-015` |
| DOM-SEAT-003 | DOM | The body domain shall publish occupancy and buckle status for belt-reminder support while keeping certified occupant classification and airbag enable/suppress decisions in the restraint domain (FMVSS No. 208). | Preserves regulatory boundary between advisory body occupancy and certified restraint classification. | B / High | `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-024`, `StR-BODY-SEAT-005`, `REQ-SEAT-OCC-013` | Inspection / HIL interface review | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-020` |
| DOM-SEAT-004 | DOM | The body domain shall gate seat comfort and automatic motion on vehicle power mode and network health, and shall protect memory, calibration and actuator overrides through authenticated diagnostics. | Cross-domain power, diagnostic and security policy for a LIN/CAN-connected comfort ECU. | QM / High | `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-025`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | Inspection / Penetration test | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-018`, `SCN-BODY-SEAT-019`, `SCN-BODY-SEAT-020` |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-SEAT-001 | SWE.1 / SWE.3 | Sample local switches (5 ms illustrative), debounce 20-50 ms (illustrative), reject conflicting directions and stuck inputs (>30 s illustrative), arbitrate manual over LIN jog over automatic requests, and cap simultaneous axes (default 2, illustrative). | Prevents chatter, runaway and harness over-current while keeping driver input authoritative. | B / High | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-011`, `REQ-SEAT-POS-001`, `REQ-SEAT-POS-002`, `REQ-SEAT-POS-003` | SIL unit test / HIL switch-fault injection | `SCN-BODY-SEAT-001` |
| ALG-SEAT-002 | SWE.1 / SWE.3 | Update signed axis position from Hall pulses, learn end stops, enforce learned soft limits, scale current limits with supply and thermal `I^2t` state (illustrative), and stop within 100 ms (illustrative) on missing/implausible pulses or stall (200-300 ms illustrative window). | Position feedback and adaptive current protection bound motion and prevent overheating. | B / High | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-015`, `REQ-SEAT-POS-004`, `REQ-SEAT-POS-005`, `REQ-SEAT-POS-006`, `REQ-SEAT-POS-007`, `REQ-SEAT-POS-008` | SIL pulse injection / HIL Hall-loss and short test | `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-016` |
| ALG-SEAT-003 | SWE.1 / SWE.3 | Detect pinch during automatic motion when motor current rise and Hall pulse slowdown agree, stop within 100 ms (illustrative), reverse up to 20 mm or 2 s (illustrative), and block further automatic motion in that direction until a new explicit request; manual-motion stall stops without automatic reversal (assumption). | Prevents entrapment during unattended recall while avoiding surprising reversal under driver control. | B / High | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-016`, `REQ-SEAT-POS-009`, `REQ-SEAT-POS-010` | HIL obstacle fixture / Bench pinch-rig / Vehicle test | `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-019` |
| ALG-SEAT-004 | SWE.1 / SWE.3 | Enforce set-plus-slot store handshake within 5 s (illustrative), verify driver-key-to-slot association, store A/B redundant NVM records with magic, version, variant, sequence and CRC-32, validate before recall, sequence driver-critical axes first (illustrative), abort within 100 ms (illustrative) on cancel/inhibit, and orchestrate easy entry/exit. | Guards against corrupt or unintended recall targets and preserves the preferred driving position. | A / High | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-012`, `REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-014`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-023`, `REQ-SEAT-MEM-001`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-005`, `REQ-SEAT-MEM-006`, `REQ-SEAT-MEM-007`, `REQ-SEAT-MEM-008`, `REQ-SEAT-MEM-009`, `REQ-SEAT-MEM-010`, `REQ-SEAT-MEM-013` | SIL handshake and CRC tests / HIL power-cut during write / Bench NVM test | `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-018` |
| ALG-SEAT-005 | SWE.1 / SWE.3 | Regulate cushion and backrest heater PWM from NTC feedback with 2 s duty ramp (illustrative), supply compensation, rate-of-rise runaway detection, first-order thermal model plausibility, latched cut-off within 1 s (illustrative) above calibrated limit (65 degC illustrative) or NTC/current fault, and run bounded ventilation, massage (20 min illustrative) and lumbar (15 s illustrative) cycles. | Provides stable comfort while preventing burns, material damage and actuator overheat. | B / High | `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-018`, `REQ-BODY-SEAT-019`, `REQ-BODY-SEAT-020`, `REQ-BODY-SEAT-021`, `REQ-BODY-SEAT-022`, `REQ-SEAT-HVAC-001`, `REQ-SEAT-HVAC-002`, `REQ-SEAT-HVAC-003`, `REQ-SEAT-HVAC-004`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-006`, `REQ-SEAT-HVAC-007`, `REQ-SEAT-HVAC-008`, `REQ-SEAT-HVAC-009`, `REQ-SEAT-HVAC-010`, `REQ-SEAT-POS-012` | Bench thermal-chamber / HIL sensor-fault injection / SIL controller test | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-017` |
| ALG-SEAT-006 | SWE.1 / SWE.3 | Sample buckle (10 ms illustrative) and pressure/occupancy sensor (20 ms illustrative), temperature-compensate and hysteresis-bound classification (EMPTY, CHILD_RESTRAINT, PET, ADULT, UNKNOWN), cross-check buckle and stability, publish validity-tagged status within 100 ms (illustrative), and apply vacant/child comfort interlock only on valid data. | Timely advisory occupancy supports belt reminders and safe energy policy without false inhibits. | B / High | `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-024`, `REQ-SEAT-OCC-001`, `REQ-SEAT-OCC-002`, `REQ-SEAT-OCC-003`, `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-005`, `REQ-SEAT-OCC-006`, `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-008`, `REQ-SEAT-OCC-010`, `REQ-SEAT-OCC-011`, `REQ-SEAT-OCC-013` | Bench calibrated-load sweep / SIL plausibility matrix / HIL interlock test | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-020` |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-SEAT-001 | SYS.2 / SWE.3 | De-energise motors within 100 ms (illustrative) on release, abort or safety-relevant signal timeout (default 200 ms illustrative); remove heater power within 1 s (illustrative) on thermal or NTC fault; FTTI 100 ms illustrative for unintended motion. | Bounds exposure to entrapment and burn hazards. | B / High | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-010`, `REQ-SEAT-POS-006`, `REQ-SEAT-POS-014`, `REQ-SEAT-HVAC-005` | Bench timing measurement / HIL fault injection | `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-018` |
| NFR-SEAT-002 | SYS.2 / SWE.1 | Publish `VehState`-gated motion status within 10 ms (illustrative), memory and comfort status every 100 ms (illustrative), occupancy status within 100 ms of change (illustrative), with consistent sequence counters and stale-data flags. | Consumers require fresh, integrity-checked status for HMI, belt reminder and recall coordination. | B / High | `REQ-SEAT-POS-015`, `REQ-SEAT-MEM-011`, `REQ-SEAT-HVAC-013`, `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-008` | SIL timing test / HIL bus-load and latency test | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-020` |
| NFR-SEAT-003 | SWE.3 / HWE | 10 ms motion and memory cycle WCET <= 1.5 ms (illustrative), RAM <= 1.5 kB and ROM <= 12 kB (illustrative), NVM writes coalesced in coarse counter increments, peak motor current 40 A (illustrative reference design), sleep current below 100 uA (illustrative). | Bounds CPU load, EEPROM wear, harness thermal load and quiescent battery drain. | QM / Medium | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-008`, `REQ-SEAT-MEM-009`, `REQ-SEAT-OCC-011` | WCET analysis / Bench current measurement / EEPROM wear analysis | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-005` |
| NFR-SEAT-004 | SYS.2 / SWE.4 | Diagnosability with ISO 14229-1 status bits, freeze-frame snapshot, debounce and healing criteria (3-40 fault-free cycles illustrative); graceful degradation retains manual adjustment when non-safety NVM copy or comfort channel fails. | Supports right-first-time service and availability without masking safety faults. | QM / High | `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-017`, `REQ-SEAT-POS-018`, `REQ-SEAT-MEM-014`, `REQ-SEAT-HVAC-013`, `REQ-SEAT-OCC-012`, `REQ-SEAT-MEM-013` | HIL UDS 0x19/0x14 test / Fault-injection healing test | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-020` |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-SEAT-001 | SYS.2 / SWE.2 | Validate CAN FD `VehState` (ISO 11898-1) with E2E CRC, sequence counter and data ID (`REQ-BODY-SYS-021`), default timeout 200 ms and vehicle-state staleness limit 500 ms (illustrative); carry LIN command/status frames per ISO 17987-3/-4 up to 20 kbit/s; diagnostics use UDSonLIN via gateway. | LIN has no native cryptographic protection; E2E-protected vehicle state must gate automatic motion. | A / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SEAT-010`, `REQ-SEAT-POS-014`, `REQ-SEAT-MEM-010`, `REQ-SEAT-HVAC-012` | HIL bus fault injection / E2E conformance test | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-019` |
| IF-SEAT-002 | SWE.2 / SWE.3 | Exchange RTE/VFB ports `MemCmd`, `MemStatus`, `TargetMoveReq`, `AxisFeedback`, `ComfortCmd`, `ComfortStatus` and `IF-SEAT-OCC-008` between `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC` and `SWC-SEAT-OCC` with counters and stale-data detection. | Single motion authority and integrity-checked inter-SWC handoff prevent conflicting commands. | B / High | `REQ-SEAT-POS-015`, `REQ-SEAT-MEM-006`, `REQ-SEAT-MEM-011`, `REQ-SEAT-HVAC-001`, `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-010`, `SCN-BODY-SEAT-011` | SIL interface test / RTE integration test | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012` |
| IF-SEAT-003 | HWE / SWE.2 | Acquire Hall pulses, motor/heater current sense (400 us sample illustrative), zone NTC ADC, buckle switch and OCS pressure element; drive H-bridge PWM (20-25 kHz illustrative), heater and blower high-side switches, lumbar pump/valve and massage actuator. | Private sensor and actuator paths carry the safety-relevant feedback and safe-state gates. | B / High | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-015`, `REQ-SEAT-POS-003`, `REQ-SEAT-POS-004`, `REQ-SEAT-HVAC-002`, `REQ-SEAT-HVAC-004`, `REQ-SEAT-OCC-002` | Bench waveform test / HIL sensor-in-the-loop test | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-016` |
| IF-SEAT-004 | SYS.2 / SWE.1 | Support UDS 0x22, 0x2E, 0x2F, 0x31, 0x19, 0x14, 0x27, 0x29, 0x3E and 0x85 through the gateway, with SecurityAccess/Authentication and stationary masks; report memory-loss DTC `B1E50` (illustrative) alongside `B1B10`, `B1C01`, `B1D01` and `B1F01` (illustrative examples). | Serviceability and protection of memory, calibration and actuator overrides. | QM / High | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-012`, `REQ-SEAT-MEM-014`, `REQ-SEAT-POS-017`, `REQ-SEAT-HVAC-014` | UDS conformance test / Penetration test | `SCN-BODY-SEAT-020` |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-SEAT-001 | SYS.1 | Safety Goal: prevent unintended automatic seat motion while the vehicle is moving or stationary status is invalid, and keep automatic motion subordinate to explicit occupant override. | Displacement of the driver from pedals or steering control is a vehicle-level hazard. | ASIL A (illustrative HARA) | `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-014`, `REQ-BODY-SEAT-023`, `SCN-BODY-SEAT-015` | HARA / Vehicle stationary-interlock test | `SCN-BODY-SEAT-015` |
| SF-SEAT-002 | SYS.1 | Safety Goal: prevent occupant entrapment during powered motion and thermal injury or fire from heated seats. | Pinch and burn hazards drive ASIL B targets pending vehicle HARA. | ASIL B (illustrative HARA) | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-016`, `REQ-BODY-SEAT-019` | HARA / Bench pinch-rig and thermal test | `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-017` |
| SF-SEAT-003 | SYS.2 | TSR: enforce speed-zero and Park interlocks on E2E-protected vehicle state, provide a hardware-safe de-energise path within 100 ms (illustrative FTTI) and inhibit automatic recall on stale or invalid feedback. | Translates Safety Goals into system architecture and safe-state timing. | ASIL A / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-SEAT-MEM-005`, `REQ-SEAT-MEM-010`, `REQ-SEAT-POS-016`, `SCN-BODY-SEAT-005` | HIL fault injection / FTA and FMEA | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-019` |
| SF-SEAT-004 | SYS.2 | TSR: independent current-plus-Hall anti-pinch path and independent hardware thermal cut-off (vendor pad thermostat example 70 degC) as a layer separate from closed-loop comfort software, with FFI from QM comfort tasks. | Independent protection avoids common-cause software failure. | ASIL B / FTTI 100 ms motion and 1 s thermal (illustrative) | `REQ-BODY-SEAT-016`, `REQ-BODY-SEAT-019`, `REQ-SEAT-POS-009`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-008` | HIL and bench fault injection / FFI analysis | `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` |
| SF-SEAT-005 | SWE.1 | SSR: verify `VehState` CRC/counter, Hall plausibility, NTC range/rate/thermal-model plausibility, and report `UNKNOWN`/`INVALID` occupancy with validity false within 100 ms (illustrative) on any fault. | Software safety requirements provide detection and deterministic invalid reporting. | ASIL B (illustrative) | `REQ-SEAT-POS-004`, `REQ-SEAT-POS-014`, `REQ-SEAT-MEM-004`, `REQ-SEAT-HVAC-004`, `REQ-SEAT-HVAC-007`, `REQ-SEAT-OCC-005`, `REQ-SEAT-OCC-007` | SIL fault-injection test / Inspection | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-020` |
| SF-SEAT-006 | SWE.3 | Module safety mechanism: dual-axis current and Hall anti-pinch gate, latched heater cut-off requiring cool-down plus new request, A/B NVM CRC selection with recall disabled when both copies are invalid. | Module-level mechanisms enforce safe state without relying on a single sensor or record. | ASIL B (illustrative) | `REQ-SEAT-POS-006`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-HVAC-005`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` | Unit test / HIL fault injection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` |
| SF-SEAT-007 | SWE.4 | Code-level guard: dual-inverted motion enable, hardware-safe pin park on every cycle start, bounded-loop CRC verification before target generation, and Dem reporting including illustrative memory-loss DTC `B1E50`. | Defensive implementation prevents a single bit flip or stale value from enabling motion. | ASIL B (illustrative) | `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-014`, `SCN-BODY-SEAT-012` | Static analysis / Unit test / Fault injection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-SEAT-001 | HWE.1 | KL30/KL31 supply operates over 9 V to 16 V (vendor specification [4], [7] on function page); stop all outputs below about 9 V (illustrative), resume above 9.5 V hysteresis (illustrative) only on a new request, survive crank/brown-out to 6 V (illustrative) without unintended motion, and meet sleep current below 100 uA (illustrative). | Prevents erratic low-voltage actuation and battery drain. | A / High | `REQ-BODY-SEAT-010`, `REQ-SEAT-POS-013`, `REQ-SEAT-POS-016`, `REQ-SEAT-HVAC-012`, `REQ-SEAT-OCC-011`, `SCN-BODY-SEAT-018` | Bench supply profile / HIL brown-out test | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-018` |
| HWE-SEAT-002 | HWE.2 | Provide H-bridge motor drivers with PWM 20-25 kHz (illustrative), dead time on direction change, soft start/stop, current-sense sampling at 400 us (illustrative), short/desaturation diagnostics and safe pin park; reference peak budget 30 A main / 10 A medium / 40 A total (illustrative reference design). | Bounds inrush, shoot-through and harness heating; implements the hardware safe-state path. | B / High | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-015`, `REQ-SEAT-POS-002`, `REQ-SEAT-POS-003`, `REQ-SEAT-POS-007`, `REQ-SEAT-POS-016`, `SCN-BODY-SEAT-001` | Bench waveform and short-circuit test / FMEA | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-017` |
| HWE-SEAT-003 | HWE.3 | Provide per-axis Hall pulse capture, zone NTC ADC with open/short window (illustrative <0.6 V or >5 V for >1 s), high-side heater and blower switches with current feedback, an independent hardware thermal cut-off (70 degC vendor thermostat example), buckle switch input and occupant pressure/capacitive sensing element. | Sensor and actuator hardware provide the independent detection and cut-off layers. | B / High | `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-015`, `REQ-BODY-SEAT-019`, `REQ-SEAT-POS-004`, `REQ-SEAT-HVAC-004`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-008`, `REQ-SEAT-OCC-001`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` | Bench thermal and sensor fault injection | `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` |
| HWE-SEAT-004 | HWE.1 / HWE.2 / HWE.3 | Provide A/B redundant NVM with CRC-32 calculation support and wear endurance, ISO 17987 LIN transceiver and ISO 11898 CAN FD transceiver, EMC-hardened private harness, and wake-up lines from LIN, door and ignition. | Retains integrity across power loss and supports network supervision and low quiescent current. | A / Medium | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-017`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-009`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-019` | Bench power-cut and EMC test / NVM endurance test | `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-019` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-SEAT-001 | SYS.1 | The vehicle shall allow manual multi-axis adjustment at any time with a valid request, and shall permit memory recall and easy entry/exit only when the vehicle is stationary in Park with valid driver-key-to-slot association and no manual override. | Customer-visible convenience subordinate to driver control and vehicle state. | A / High | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-023`, `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-015` | Vehicle test / HIL state matrix | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-015` |
| SYS1-SEAT-002 | SYS.1 | The vehicle shall provide closed-loop heated seats with over-temperature protection, bounded ventilation, massage and lumbar comfort, advisory occupancy/buckle reporting and deterministic output shutoff on network or supply loss. | Comfort, thermal safety and regulatory belt-reminder support at vehicle level. | B / High | `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-018`, `REQ-BODY-SEAT-024`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014` | Vehicle and bench thermal test / HIL fault injection | `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014` |
| SYS2-SEAT-001 | SYS.2 | Allocate switch scan, Hall/current acquisition, H-bridge drive, NVM and thermal cut-off to the SCM; allocate `VehState` E2E and command filtering to the BCM/gateway; allocate certified occupant classification to the OCS/restraint chain over LIN; connect SCM to BCM via LIN and CAN FD with hardware-safe de-energise path. | Defines the ECU, network and safe-state allocation of `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` and `REQ-BODY-SYS-027`. | B / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-014`, `REQ-BODY-SEAT-024`, `REQ-SEAT-POS-014`, `REQ-SEAT-OCC-004`, `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-019` | HIL network fault injection / Architecture inspection | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-019` |
| SYS2-SEAT-002 | SYS.2 | Allocate software to four AUTOSAR SWCs (`SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`) over RTE/VFB, with single motion authority in POS, A/B NVM in MEM, independent latched heater protection in HVAC and advisory boundary in OCC; gate diagnostic actuator override on 0x27/0x29 and stationary state. | Separates QM comfort from ASIL A/B motion and thermal paths and preserves FFI. | B / High | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-003`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-POS-017`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` | HIL integration test / Inspection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-017`, `SCN-BODY-SEAT-020` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-SEAT-001 | SWE.1 | `SWC-SEAT-POS` shall debounce switches, arbitrate manual/LIN/automatic requests, enforce learned limits and 2-axis current budget, capture Hall counts, detect stall/short/pinch, drive PWM with dead time and publish signed axis state within 10 ms (illustrative). | Software requirements for the single motion authority. | B / High | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-003`, `REQ-SEAT-POS-001`, `REQ-SEAT-POS-002`, `REQ-SEAT-POS-004`, `REQ-SEAT-POS-005`, `REQ-SEAT-POS-006`, `REQ-SEAT-POS-009`, `REQ-SEAT-POS-011`, `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-003` | SIL unit test / HIL fault injection | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-016` |
| SWE1-SEAT-002 | SWE.1 | `SWC-SEAT-MEM` shall enforce the set-plus-slot handshake, build CRC-32 records with sequence numbers, maintain A/B redundancy, validate copies at boot and recall, reject recall outside stationary/Park/key-association preconditions, and orchestrate easy entry/exit with cancel and anti-clash checks. | Software requirements for trustworthy memory and automatic positioning. | A / High | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-012`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-023`, `REQ-SEAT-MEM-001`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-005`, `REQ-SEAT-MEM-006`, `REQ-SEAT-MEM-007`, `REQ-SEAT-MEM-008`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-015` | SIL CRC and sequence tests / HIL bench power-cut | `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-015` |
| SWE1-SEAT-003 | SWE.1 | `SWC-SEAT-HVAC` and `SWC-SEAT-OCC` shall execute closed-loop heater PWM with rate-of-rise and thermal-model plausibility, latched cut-off, ventilation/massage/lumbar run-time limits, occupancy buckle plausibility, `UNKNOWN`/`INVALID` fallback and validity-tagged status; HVAC comfort interlock shall apply only to valid occupancy. | Software requirements for thermal safety and advisory occupancy reporting. | B / High | `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-024`, `REQ-SEAT-HVAC-002`, `REQ-SEAT-HVAC-004`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-007`, `REQ-SEAT-HVAC-009`, `REQ-SEAT-HVAC-010`, `REQ-SEAT-HVAC-011`, `REQ-SEAT-OCC-003`, `REQ-SEAT-OCC-005`, `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-010`, `REQ-SEAT-OCC-013`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-020` | SIL model/plausibility test / Bench thermal test / HIL interlock test | `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-013`, `SCN-BODY-SEAT-014`, `SCN-BODY-SEAT-020` |
| SWE2-SEAT-001 | SWE.2 | Partition the AUTOSAR Classic software into `SWC-SEAT-POS` (5/10 ms), `SWC-SEAT-MEM` (10 ms), `SWC-SEAT-HVAC` (10 ms) and `SWC-SEAT-OCC` (20 ms) over RTE/VFB, with BSW Com/DEM/Dcm/NvM/CrcIf/EcuM/WdgM/Adc/Pwm/Dio and MCAL drivers; safety-relevant runnables run with FFI from QM comfort tasks. | ASPICE SWE.2 architectural allocation and deterministic scheduling. | B / High | `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`, `REQ-SEAT-POS-015`, `REQ-SEAT-MEM-011`, `REQ-SEAT-HVAC-013`, `REQ-SEAT-OCC-004`, `SCN-BODY-SEAT-011` | RTE integration test / Scheduling and WCET analysis | `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-017` |
| SWE3-SEAT-001 | SWE.3 | Implement module contracts with explicit state machines, E2E and undervoltage gates, dual-inverted motion enable, A/B NVM CRC selection, latched heater cut-off and Dem reporting with snapshot; selected invalid memory reports illustrative DTC `B1E50` and disables recall/easy entry until secured restoration and normalisation. | SWE.3 detailed design converts SSR into runnable logic and error handling. | A / High | `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-013`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-012`, `REQ-SEAT-OCC-007`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` | Unit test / SIL state-machine coverage | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-018` |
| SWE4-SEAT-001 | SWE.4 | Implement safety-relevant units in C with static allocation, no dynamic memory, bounded loops, explicit initialisation, strict type casts, CRC and E2E verification before actuation, hardware-safe pin parking, and MISRA C:2025 / CERT C compliance with zero required violations. | Code-level defensiveness prevents implementation faults from defeating safety mechanisms. | B / High | `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-014`, `REQ-SEAT-POS-016`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-020` | Static analysis / Unit test / Fault injection | `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-020` |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-SEAT-001 | SYS.2 / SWE.1 | Enforce trust at the BCM/gateway boundary for LIN and CAN commands: message filtering, rate limiting, E2E CRC/counter/data ID (`REQ-BODY-SYS-021`) and anti-replay validation of `OccCtrl`; reject stale or duplicated frames and count integrity failures. | LIN has no native sender authentication; spoofed or replayed commands could cause unintended motion. | CAL assumption / High | `REQ-BODY-SYS-021`, `REQ-BODY-SEAT-010`, `REQ-SEAT-POS-014`, `REQ-SEAT-OCC-014`, `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-019` | HIL replay and fuzz test / Penetration test | `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-019` |
| SEC-SEAT-002 | SWE.1 / SWE.2 | Require extended diagnostic session with SecurityAccess 0x27 or Authentication 0x29 and vehicle-stationary state for UDS 0x2E/0x2F/0x31 writes affecting memory, calibration or actuator outputs; time-limit overrides (5 s illustrative), keep safety interlocks active, leave data unchanged and log rejected attempts. | Diagnostic actuator and calibration writes are high-impact assets in the TARA. | CAL assumption / High | `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-012`, `REQ-SEAT-POS-017`, `REQ-SEAT-HVAC-014`, `REQ-SEAT-OCC-009`, `SCN-BODY-SEAT-020` | HIL security matrix / Penetration test | `SCN-BODY-SEAT-020` |
| SEC-SEAT-003 | SWE.1 / SWE.4 | Protect NVM memory profiles, current positions, learned limits and OCS calibration with CRC-32, variant binding and sequence counters across A/B copies; on both copies invalid disable recall, report illustrative `B1E50`, and allow restoration only through a secured routine plus normalisation. | Prevents tampering or silent corruption from yielding unsafe recall targets. | CAL assumption / High | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-017`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-012`, `REQ-SEAT-OCC-009`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-012` | Bench bit-flip and power-cut test / Static analysis | `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-012` |
| SEC-SEAT-004 | SYS.2 / SWE.2 | Apply secure boot, authenticated flashing and signed OTA images with rollback protection under UN R155 CSMS, ISO 24089 / UN R156 update management, and log security events for monitoring and incident response; preserve memory profiles and calibration across updates. | Protects the supply chain and update path while maintaining availability of personalisation. | CAL assumption / Medium | `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-012`, `REQ-SEAT-OCC-009`, `SCN-BODY-SEAT-020` | Secure-boot and OTA rollback test / Inspection | `SCN-BODY-SEAT-020` |

## Level chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-SEAT-002 | Functional and algorithmic chain record for seat comfort, DOM -> SWE.4 | `REQ-BODY-SEAT-001..025`; `SCN-BODY-SEAT-001..020`; `REQ-SEAT-POS-001..018`; `REQ-SEAT-MEM-001..014`; `REQ-SEAT-HVAC-001..014`; `REQ-SEAT-OCC-001..014` | Chain trace review / SIL and HIL |
| SYS.1 | SYS1-SEAT-001 | Driver adjusts axes by held switch and stops within 100 ms illustrative on release; no automatic motion while vehicle moving. | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-011`, `SCN-BODY-SEAT-001` | Vehicle test / Bench timing |
| SYS.1 | SYS1-SEAT-002 | Driver stores and recalls key-associated memory profiles and uses easy entry/exit only when stationary in Park. | `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-023`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-015` | Vehicle test / HIL |
| SYS.1 | SYS1-SEAT-003 | Vehicle provides thermal comfort, advisory occupancy/buckle reporting and safe output shutoff on faults. | `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-013` | Vehicle and bench test |
| SYS.2 | SYS2-SEAT-001 | Allocate SCM/BCM/OCS/RCM, LIN/CAN FD links, E2E protection and hardware safe-state de-energise path. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SEAT-010`, `SCN-BODY-SEAT-005` | HIL / Architecture analysis |
| SYS.2 | SYS2-SEAT-002 | Allocate four SWCs, A/B NVM, anti-pinch and thermal cut-off gates, and authenticated diagnostic gateway access. | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-017`, `REQ-SEAT-MEM-003`, `SCN-BODY-SEAT-012` | HIL / Inspection |
| SWE.1 | SWE1-SEAT-001 | Specify switch debounce, Hall plausibility, anti-pinch, thermal cut-off and advisory classification behaviour. | `REQ-SEAT-POS-001`, `REQ-SEAT-POS-009`, `REQ-SEAT-MEM-005`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-OCC-005`, `SCN-BODY-SEAT-016` | SIL / Inspection |
| SWE.1 | SWE1-SEAT-002 | Specify E2E checks, NVM integrity validation, fault debounce and Dem snapshot/healing behaviour. | `REQ-SEAT-POS-014`, `REQ-SEAT-MEM-004`, `REQ-SEAT-HVAC-007`, `REQ-SEAT-OCC-006`, `SCN-BODY-SEAT-017` | SIL / HIL |
| SWE.3 | SWE3-SEAT-001 | Implement runnable sequencing, dual-axis current-plus-Hall anti-pinch, A/B CRC selection and latched heater cut-off. | `REQ-SEAT-POS-006`, `REQ-SEAT-MEM-003`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-OCC-007`, `SCN-BODY-SEAT-002` | Unit test / SIL |
| SWE.3 | SWE3-SEAT-002 | Implement state machine and safe-state transitions for sleep, reset, watchdog, undervoltage and LIN timeout. | `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-007`, `REQ-SEAT-HVAC-012`, `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-018` | Unit test / HIL |
| SWE.4 | SWE4-SEAT-001 | Implement static-allocation C with dual-inverted enable, CRC/A-B validation and Dem reporting of illustrative `B1E50` memory loss. | `REQ-SEAT-MEM-002`, `REQ-SEAT-POS-016`, `REQ-BODY-SEAT-017`, `SCN-BODY-SEAT-012`, `SCN-BODY-SEAT-020` | Static analysis / Unit test |
| SWE.4 | SWE4-SEAT-002 | Apply bounded loops, explicit initialisation and E2E/undervoltage guards before any actuation output. | `REQ-SEAT-POS-014`, `REQ-SEAT-HVAC-008`, `REQ-SEAT-OCC-014`, `SCN-BODY-SEAT-019` | Static analysis / Unit test |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-SEAT-004 | ISO 26262 safety chain record for seat comfort, Safety Goal -> code guard | `REQ-BODY-SEAT-002`, `-003`, `-005`, `-007`, `-009`, `-014`, `-016`, `-019`; `SCN-BODY-SEAT-003`, `-004`, `-015` | HARA / FTA / Fault injection |
| SYS.1 | SF-SEAT-001 | Safety Goal: no unintended automatic motion while moving or when stationary status is invalid. | ASIL A (illustrative HARA) | `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-014`, `SCN-BODY-SEAT-015` | HARA / Vehicle test |
| SYS.1 | SF-SEAT-002 | Safety Goal: prevent entrapment and thermal injury from powered seat movement and heating. | ASIL B (illustrative HARA) | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-007`, `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-004` | HARA / Bench test |
| SYS.2 | SF-SEAT-003 | TSR: speed-zero/Park E2E interlock, safe-state output de-energise and recall inhibit on invalid feedback. | ASIL A / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-SEAT-MEM-005`, `REQ-SEAT-POS-016` | HIL fault injection / FTA |
| SYS.2 | SF-SEAT-004 | TSR: anti-pinch reversal and independent hardware thermal cut-off separate from comfort control. | ASIL B / FTTI 100 ms motion, 1 s thermal (illustrative) | `REQ-BODY-SEAT-016`, `REQ-BODY-SEAT-019`, `REQ-SEAT-POS-009`, `REQ-SEAT-HVAC-005` | HIL and bench fault injection |
| SWE.1 | SF-SEAT-005 | SSR: CRC/counter E2E, Hall plausibility, NTC range/rate/model plausibility, `UNKNOWN`/`INVALID` occupancy fallback. | ASIL B (illustrative) | `REQ-SEAT-POS-004`, `REQ-SEAT-POS-014`, `REQ-SEAT-HVAC-004`, `REQ-SEAT-OCC-007` | SIL / HIL |
| SWE.3 | SF-SEAT-006 | Module safety mechanism: current-plus-Hall anti-pinch gate, latched heater off, A/B NVM CRC selection with recall disabled when both copies fail. | ASIL B (illustrative) | `REQ-SEAT-POS-006`, `REQ-SEAT-MEM-004`, `REQ-SEAT-HVAC-005`, `SCN-BODY-SEAT-016`, `SCN-BODY-SEAT-017` | Unit test / Fault injection |
| SWE.4 | SF-SEAT-007 | Code-level guard: dual-inverted motion enable, hardware-safe pin park and Dem reporting including illustrative `B1E50` memory loss. | ASIL B (illustrative) | `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-014`, `SCN-BODY-SEAT-012` | Static analysis / Unit test |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-SEAT-003 | Non-functional and interface chain record for seat comfort, timing and E2E | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SEAT-010`, `REQ-SEAT-OCC-014` | Chain trace review / Timing and bus tests |
| SYS.1 | NFR-SEAT-001 | Stop/abort <= 100 ms illustrative, heater cut-off <= 1 s illustrative at vehicle level. | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-010`, `SCN-BODY-SEAT-004` | Vehicle / Bench timing |
| SYS.2 | NFR-SEAT-002 | LIN ISO 17987 up to 20 kbit/s, CAN FD ISO 11898, E2E `VehState`, 200 ms default timeout illustrative. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-SEAT-POS-014`, `SCN-BODY-SEAT-005` | HIL / Bus analysis |
| SWE.1 | NFR-SEAT-003 | Axis feedback 10 ms, memory and comfort status 100 ms, occupancy status 100 ms illustrative. | `REQ-SEAT-POS-015`, `REQ-SEAT-MEM-011`, `REQ-SEAT-HVAC-013`, `REQ-SEAT-OCC-004` | SIL / HIL timing |
| SWE.3 | NFR-SEAT-004 | 10 ms task WCET <= 1.5 ms, RAM <= 1.5 kB, ROM <= 12 kB illustrative; bounded NVM wear. | `REQ-SEAT-MEM-009`, `REQ-SEAT-OCC-011`, `SCN-BODY-SEAT-012` | WCET analysis / Unit test |
| SWE.4 | NFR-SEAT-005 | Static allocation and MISRA C:2025/CERT C compliance; UDS 0x22/0x2E/0x2F/0x31/0x19/0x14/0x27/0x29 gated by 0x27 or 0x29. | `REQ-BODY-SEAT-025`, `REQ-SEAT-MEM-012`, `REQ-SEAT-HVAC-014`, `SCN-BODY-SEAT-020` | Static analysis / Penetration test |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-SEAT-005 | Hardware and domain chain record for seat comfort, DOM -> HWE.3 | `REQ-BODY-SEAT-002`, `-004`, `-007`, `-010`, `-015`, `-017`; `SCN-BODY-SEAT-001`, `-004`, `-012` | Chain trace review / Bench test |
| DOM | DOM-SEAT-001 | Vehicle ergonomic comfort policy, driver-key memory association and FMVSS 208 occupancy boundary. | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-009`, `StR-BODY-SEAT-001`, `StR-BODY-SEAT-002`, `StR-BODY-SEAT-005` | Inspection |
| SYS.1 | SYS1-SEAT-001 | Customer-visible multi-axis adjustment, memory recall, heating, ventilation, massage, lumbar and easy entry/exit. | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-018`, `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-014` | Vehicle test |
| SYS.2 | SYS2-SEAT-001 | SCM LIN/CAN FD allocation and independent hardware safe-state path. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`, `REQ-BODY-SEAT-010` | HIL / FMEA |
| HWE.1 | HWE-SEAT-001 | KL30/KL31 9 V to 16 V vendor window, undervoltage stop 9 V illustrative, sleep below 100 uA illustrative. | `REQ-BODY-SEAT-010`, `REQ-SEAT-POS-013`, `REQ-SEAT-HVAC-012`, `SCN-BODY-SEAT-018` | Bench supply profile |
| HWE.2 | HWE-SEAT-002 | H-bridge PWM 20-25 kHz illustrative, 400 us current sense illustrative, 30 A/10 A/40 A reference peak illustrative, dead time and safe pin park. | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-003`, `REQ-SEAT-POS-003`, `REQ-SEAT-POS-007`, `SCN-BODY-SEAT-001` | Bench waveform / short test |
| HWE.3 | HWE-SEAT-003 | Hall sensors, NTC ADC open/short detection, independent 70 degC vendor thermal cut-off example, OCS pressure element and A/B NVM. | `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-015`, `REQ-BODY-SEAT-017`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-OCC-001`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-016` | Bench thermal and sensor test |

## Vehicle-to-Stack Context Diagram

Chain record `CH-BODY-SEAT-009`, view 1. Context traces `DOM-SEAT-001`, `SYS1-SEAT-001`, `SYS1-SEAT-002`, `REQ-BODY-SEAT-001` and `REQ-BODY-SEAT-010`.

```mermaid
flowchart TD
    V["Vehicle / Driver"] --> D["Body Domain: BCM and gateway"]
    V --> SW["Seat switch pack and HMI"]
    SW --> E["Seat Control Module SCM"]
    D --> E
    E --> HW["HWE: H-bridge, heater switches, Hall and NTC, OCS sensor"]
    HW --> ACT["Seat motors, heater mats, blower, lumbar and massage"]
    E --> RTE["AUTOSAR RTE / VFB"]
    RTE --> SWC["SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-HVAC, SWC-SEAT-OCC"]
    SWC --> MOD["Module runnables and state machines"]
    MOD --> CODE["SWE.4 MISRA C:2025 guards and Dem reporting"]
```

## System Architecture Diagram

Chain record `CH-BODY-SEAT-005`, view 2. Architecture traces `SYS2-SEAT-001`, `SYS2-SEAT-002`, `HWE-SEAT-001..004`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` and `REQ-BODY-SEAT-010`.

```mermaid
flowchart LR
    subgraph EXT["Vehicle and Networks"]
        SWP["Seat switch pack and door memory switch"]
        BCM["BCM / Body domain controller"]
        OCS["Occupant detection ECU"]
        RCM["Restraint control module"]
        TST["Diagnostic tester"]
    end
    subgraph SCM["Seat Control Module HWE"]
        MCU["MCU and KL30 / KL31 power"]
        LIN["LIN transceiver ISO 17987"]
        CAN["CAN FD transceiver ISO 11898"]
        HBR["H-bridge motor drivers"]
        HSD["High-side heater and blower switches"]
        SEN["Hall, current sense, NTC and buckle inputs"]
        TCO["Independent hardware thermal cut-off"]
        NVM["A/B NVM with CRC"]
    end
    subgraph ACT["Actuators"]
        MOT["Position motors fore/aft, height, recline, cushion"]
        LUM["Lumbar pump and valve"]
        MAS["Massage actuator"]
        MAT["Cushion and backrest heater mats"]
        FAN["Ventilation blowers"]
    end
    SWP -->|"hardwired or LIN"| MCU
    BCM -->|"CAN FD E2E VehState"| CAN
    BCM <-->|"LIN command and status"| LIN
    OCS -->|"LIN OccupancyStatus"| RCM
    OCS -->|"comfort interlock"| BCM
    TST -->|"UDS via gateway"| BCM
    LIN --> MCU
    CAN --> MCU
    MCU --> HBR
    MCU --> HSD
    MCU --> NVM
    SEN --> MCU
    HBR --> MOT
    HBR --> LUM
    HSD --> MAT
    HSD --> FAN
    HSD --> MAS
    MAT -->|"thermal feedback"| TCO
    TCO -->|"hardware disable"| HSD
    MCU -->|"safe-state gate"| HBR
```

## Functional and Algorithmic Flow Diagram

Chain record `CH-BODY-SEAT-002`, view 3. Flow traces `ALG-SEAT-001..006`, `REQ-BODY-SEAT-002..007`, `REQ-BODY-SEAT-016` and `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-016`.

```mermaid
flowchart TD
    A["Switch, HMI, BCM and OCC inputs"] --> B{"E2E CRC, counter and timeout valid?"}
    B -->|"no"| SAFE["Safe state: de-energise outputs, hold position, set DTC"]
    B -->|"yes"| C{"KL30 above 9 V undervoltage threshold?"}
    C -->|"no"| SAFE
    C -->|"yes"| D["Debounce, stuck-switch check and request arbitration"]
    D --> E{"Request type"}
    E -->|"manual"| F["H-bridge PWM, soft start, 2-axis current budget"]
    E -->|"memory store"| G["Set plus slot within 5 s, capture Hall counts, write inactive NVM copy"]
    E -->|"recall or easy entry"| H{"Park, speed zero, key-to-slot valid, NVM A/B CRC valid?"}
    H -->|"no"| REJ["Reject automatic motion, report status and DTC"]
    H -->|"yes"| I["TargetMoveReq with priority axis sequence"]
    E -->|"heating or comfort"| J["NTC closed-loop PWM, rate-of-rise and thermal model"]
    E -->|"occupant"| K["Classify, cross-plausibility, publish validity-tagged status"]
    F --> L{"Hall pulse and current plausible?"}
    I --> L
    L -->|"no: stall or pinch"| REV["Stop within 100 ms, reverse up to 20 mm, block auto direction"]
    L -->|"yes"| M["Update position and limits, publish status"]
    G --> N{"NVM read-back CRC valid?"}
    N -->|"no"| O["Discard write, keep last valid copy, set DTC B1E50 illustrative"]
    N -->|"yes"| M
    J --> P{"NTC or temperature limit ok?"}
    P -->|"no"| Q["Heater off within 1 s, latch until cool-down, hardware cut-off"]
    P -->|"yes"| M
    K --> M
    REJ --> SAFE
    REV --> SAFE
    Q --> SAFE
```

## Interaction Sequence Diagram

Chain record `CH-BODY-SEAT-006`, view 4. Sequence traces `REQ-SEAT-MEM-001..006`, `REQ-SEAT-POS-009`, `REQ-SEAT-POS-011`, `REQ-SEAT-POS-015`, `REQ-SEAT-MEM-014`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-011`, `SCN-BODY-SEAT-016` and `SCN-BODY-SEAT-020`, including driver-key association, undervoltage/memory-loss fault injection and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant BCM as BCM / Gateway
    participant MEM as SWC-SEAT-MEM
    participant RTE as AUTOSAR RTE
    participant POS as SWC-SEAT-POS
    participant DEM as Dem
    participant TST as Diagnostic Tester
    DRV->>BCM: Key fob unlock and driver key ID
    BCM->>MEM: MemCmd store request with key ID and slot 1
    MEM->>POS: Rte_Read_AxisPosition via RTE
    POS-->>MEM: Signed Hall counts and limit-learned flag
    MEM->>MEM: Validate CRC and write inactive NVM copy A or B
    MEM-->>BCM: MemStatus store confirmed
    DRV->>BCM: Recall slot 1 pressed
    BCM->>MEM: MemCmd recall with key ID and E2E VehState
    MEM->>MEM: Check both NVM copies CRC and sequence
    alt both copies invalid
        MEM->>DEM: Report memory loss DTC B1E50 illustrative
        MEM-->>BCM: MemStatus recall rejected indeterminate
    else valid copy selected
        MEM->>RTE: Rte_Write_TargetMoveReq target vector
        RTE->>POS: TargetMoveReq
        POS->>POS: PWM drive and Hall current monitoring
        alt obstacle detected
            POS->>RTE: Axis fault and anti-pinch abort
            RTE->>MEM: Abort acknowledgement
            POS->>DEM: Report pinch DTC with snapshot
        else target reached
            POS-->>MEM: TargetReached within 5 Hall counts illustrative
            MEM-->>BCM: MemStatus recall complete
        end
    end
    TST->>BCM: UDS 0x22 and 0x19 read memory status and DTC
    BCM->>MEM: Secured diagnostic read via 0x27 session
    MEM-->>TST: NVM health and DTC status
```

## SWC and Software Architecture Diagram

Chain record `CH-BODY-SEAT-006`, view 5. AUTOSAR Classic allocation traces `SWE2-SEAT-001`, `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC` and `IF-SEAT-002`. In zonal architectures the gateway/HPC side may use AUTOSAR Adaptive SOME/IP services, while the seat ECU retains Classic deterministic control.

```mermaid
flowchart TD
    subgraph APP["Application Layer AUTOSAR Classic"]
        POS["SWC-SEAT-POS: 5 ms switch scan / 10 ms motion"]
        MEM["SWC-SEAT-MEM: 10 ms recall and NVM"]
        HVAC["SWC-SEAT-HVAC: 10 ms thermal and comfort"]
        OCC["SWC-SEAT-OCC: 20 ms classification"]
    end
    subgraph RTEVFB["RTE and VFB"]
        PORTS["RTE ports: VehState, MemCmd, TargetMoveReq, AxisFeedback, ComfortStatus, OccupancyStatus"]
    end
    subgraph BSW["Basic Software"]
        COM["Com / LinIf / PduR / E2E"]
        DEM["Dem / Dcm / FiM"]
        NVM["NvM / CrcIf / MemIf"]
        ECUM["EcuM / WdgM / WdgIf"]
        IO["Adc / Pwm / Dio / Gpt"]
    end
    subgraph MCAL["MCAL and Drivers"]
        DRV["LIN and CAN FD drivers, H-bridge and high-side drivers"]
    end
    POS --> PORTS
    MEM --> PORTS
    HVAC --> PORTS
    OCC --> PORTS
    PORTS --> COM
    PORTS --> DEM
    PORTS --> NVM
    PORTS --> ECUM
    PORTS --> IO
    COM --> DRV
    IO --> DRV
```

## State Flow and State Machine

Chain record `CH-BODY-SEAT-007`, view 6. State machine traces `SWE3-SEAT-001`, `SWE3-SEAT-002`, `SF-SEAT-006`, `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-013`, `REQ-SEAT-HVAC-012`, `REQ-SEAT-OCC-007` and `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-015`, `SCN-BODY-SEAT-018`.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> IDLE : self test and NVM validation pass
    INIT --> NVM_RECOVERY : both NVM copies invalid
    NVM_RECOVERY --> IDLE : secured restore and normalisation
    IDLE --> MANUAL_MOVE : valid debounced switch
    IDLE --> MEMORY_STORE : set plus slot within window
    IDLE --> AUTO_RECALL : Park speed zero and valid slot
    IDLE --> EASY_ENTRY : ignition off or door open in Park
    IDLE --> COMFORT_ACTIVE : valid heat ventilation or massage request
    MANUAL_MOVE --> IDLE : switch released or limit reached
    MEMORY_STORE --> IDLE : record verified in NVM
    AUTO_RECALL --> IDLE : target reached or user cancel
    EASY_ENTRY --> IDLE : restore complete or user cancel
    COMFORT_ACTIVE --> IDLE : request off or occupancy auto off
    IDLE --> DEGRADED : single axis or NVM copy fault
    MANUAL_MOVE --> SAFE_STATE : Hall loss overcurrent or LIN timeout
    AUTO_RECALL --> SAFE_STATE : obstacle or invalid vehicle state
    COMFORT_ACTIVE --> SAFE_STATE : NTC fault or overtemperature
    DEGRADED --> SAFE_STATE : supply below undervoltage threshold
    SAFE_STATE --> IDLE : fault healed and new explicit request
    IDLE --> SLEEP : sleep request and quiescent gate
    SLEEP --> INIT : LIN wake or ignition event
```

## Module Design and Code-Level Design

Chain record `CH-BODY-SEAT-007`, view 7. Design traces `SWE3-SEAT-001`, `SWE4-SEAT-001`, `SF-SEAT-006`, `SF-SEAT-007`, `REQ-SEAT-MEM-002..004`, `REQ-SEAT-MEM-013`, `REQ-SEAT-POS-014`, `REQ-SEAT-POS-016`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-025`, `SCN-BODY-SEAT-012` and `SCN-BODY-SEAT-020`.

**SWE.3 module contract (`SWC-SEAT-MEM`, module `SeatMem`):**

| Contract item | Definition |
|---|---|
| Runnable and task | `SeatMem_Cyclic_10ms` in 10 ms cyclic task; `SeatMem_Init` at wake/reset; `SeatMem_MainFunction_Nvm` for A/B write jobs. |
| Required ports | `Rte_Read_VehState` (CRC, counter, speed, gear, power mode, key ID), `Rte_Read_MemCmd` (store, slot, recall, easy entry), `Rte_Read_AxisFeedback` (signed Hall counts, target-reached, limit-learned, fault), `Rte_Read_SupplyMv`. |
| Provided ports | `Rte_Write_TargetMoveReq`, `Rte_Write_MemStatus`, `Rte_Write_MemStatusIndeterminate`, `Rte_Write_PwmEnable`, `Rte_Write_Direction`; BSW `NvM_ReadBlock`, `NvM_WriteBlock`, `CrcIf_Calc`, `Dem_SetEventStatus`. |
| Internal data | `SeatMem_RecordType` [2] A/B copies: magic, version, variant, sequence, CRC-32, 5 signed axis positions and learned limits; `u8_ActiveCopy`, `u16_MotionEnable`, `u16_MotionEnableInv`, `u8_SourceCounter`. Static allocation only. |
| Error handling | Return codes `SEAT_OK`, `SEAT_E_E2E`, `SEAT_E_UNDERVOLT`, `SEAT_E_NVM_CRC`, `SEAT_E_INHIBIT`; on both copies invalid inhibit recall/easy entry, park outputs, report illustrative `B1E50`; single valid copy sets `B1B11-49` illustrative and schedules background repair. |
| Budgets (illustrative) | WCET <= 1.5 ms per 10 ms cycle, RAM <= 1.5 kB, ROM <= 12 kB, NVM write only at move end, learning and shutdown when supply > 9 V. |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* Static allocation, bounded loops, explicit init, E2E and Dem guards */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#define SEAT_MEM_MAGIC_U32        (0x53454154UL)
#define SEAT_MEM_AXES_U8          (5U)
#define SEAT_ENABLE_OK_U16        (0xA55AU)
#define SEAT_ENABLE_INV_U16       (0x5AA5U)
#define SEAT_VEHSTATE_TIMEOUT_U16 (200U)
#define SEAT_UV_CUTOFF_MV_U16     (9000U)
#define SEAT_DTC_B1E50_U32        (0xB1E50UL) /* illustrative memory loss */
#define SEAT_DTC_B1F02_U32        (0xB1F02UL) /* illustrative VehState E2E loss */

typedef struct {
    uint32_t u32_Magic;
    uint16_t u16_Version;
    uint16_t u16_Variant;
    uint32_t u32_Sequence;
    uint32_t u32_Crc32;
    int16_t  i16_AxisPos[SEAT_MEM_AXES_U8];
} SeatMem_RecordType;

typedef enum {
    SEAT_OK = 0,
    SEAT_E_E2E = 1,
    SEAT_E_UNDERVOLT = 2,
    SEAT_E_NVM_CRC = 3,
    SEAT_E_INHIBIT = 4
} SeatMem_ReturnType;

static SeatMem_RecordType ast_Records[2U];
static uint16_t u16_MotionEnable;
static uint16_t u16_MotionEnableInv;
static uint8_t  u8_ActiveCopy;

static bool SeatMem_IsE2EValid(const VehStateType * const pst_VehState)
{
    bool b_Valid = false;
    if (pst_VehState != NULL)
    {
        b_Valid = ((pst_VehState->u8_Crc == SeatMem_CalcCrc(pst_VehState)) &&
                   (pst_VehState->u16_AgeMs <= SEAT_VEHSTATE_TIMEOUT_U16));
    }
    return b_Valid;
}

static void SeatMem_ParkSafeOutputs(void)
{
    u16_MotionEnable = 0U;
    u16_MotionEnableInv = 0xFFFFU;
    (void)Rte_Write_PwmEnable(0U);
    (void)Rte_Write_Direction(0U);
}

SeatMem_ReturnType SeatMem_Cyclic_10ms(const VehStateType * const pst_VehState,
                                       const MemCmdType * const pst_MemCmd,
                                       uint16_t u16_SupplyMv)
{
    SeatMem_ReturnType e_Ret = SEAT_E_INHIBIT;
    uint8_t u8_Copy;
    uint8_t u8_ValidCount = 0U;
    uint8_t u8_BestCopy = 0U;
    uint32_t u32_BestSequence = 0UL;

    SeatMem_ParkSafeOutputs();

    if (!SeatMem_IsE2EValid(pst_VehState))
    {
        e_Ret = SEAT_E_E2E;
        (void)Dem_SetEventStatus(SEAT_DTC_B1F02_U32, DEM_EVENT_STATUS_FAILED);
    }
    else if (u16_SupplyMv < SEAT_UV_CUTOFF_MV_U16)
    {
        e_Ret = SEAT_E_UNDERVOLT;
    }
    else
    {
        for (u8_Copy = 0U; u8_Copy < 2U; u8_Copy++)
        {
            if ((ast_Records[u8_Copy].u32_Magic == SEAT_MEM_MAGIC_U32) &&
                (ast_Records[u8_Copy].u32_Crc32 ==
                 SeatMem_CalcCrc32(&ast_Records[u8_Copy])) &&
                (SeatMem_AreAxesInRange(&ast_Records[u8_Copy])))
            {
                u8_ValidCount++;
                if (ast_Records[u8_Copy].u32_Sequence > u32_BestSequence)
                {
                    u32_BestSequence = ast_Records[u8_Copy].u32_Sequence;
                    u8_BestCopy = u8_Copy;
                }
            }
        }
        if (u8_ValidCount == 0U)
        {
            /* Both A/B copies invalid: inhibit recall and report DTC B1E50 (illustrative) */
            (void)Dem_SetEventStatus(SEAT_DTC_B1E50_U32, DEM_EVENT_STATUS_FAILED);
            (void)Rte_Write_MemStatusIndeterminate(true);
            e_Ret = SEAT_E_NVM_CRC;
        }
        else
        {
            u8_ActiveCopy = u8_BestCopy;
            if (SeatMem_IsRecallAllowed(pst_VehState, pst_MemCmd,
                                        &ast_Records[u8_ActiveCopy]))
            {
                u16_MotionEnable = SEAT_ENABLE_OK_U16;
                u16_MotionEnableInv = SEAT_ENABLE_INV_U16;
                if ((u16_MotionEnable == SEAT_ENABLE_OK_U16) &&
                    (u16_MotionEnableInv == SEAT_ENABLE_INV_U16))
                {
                    (void)Rte_Write_TargetMoveReq(&ast_Records[u8_ActiveCopy]);
                    e_Ret = SEAT_OK;
                }
            }
        }
    }
    return e_Ret;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Level labels and ASPICE 4.1 process mapping (SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4), SWE.3/SWE.4 repository convention | [ASPICE 4.1](https://www.automotivespice.com/), [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard |
| HARA -> Safety Goal -> TSR -> SSR -> module mechanism -> code guard; E2E and FFI practice | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | Standard |
| SOTIF relevance for unintended motion and functional insufficiencies | [ISO 21448:2022](https://www.iso.org/standard/77490.html) | Standard |
| TARA, CAL, R155 CSMS and R156 update-management interface constraints | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155/R156 VCA guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) | Standard / Verified |
| UDS services, DTC status bits, debugging and secure diagnostic access | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [AUTOSAR CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Standard |
| LIN frame transport and 12 V physical layer up to 20 kbit/s; CAN FD data link | [ISO 17987-3:2025](https://www.iso.org/standard/85127.html), [ISO 17987-4:2025](https://www.iso.org/standard/85128.html), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) | Standard |
| AUTOSAR Classic RTE/VFB, SWC, BSW layering and NvM/Dem/Dcm interaction | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR CP SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) | Standard |
| Software update engineering and rollback protection | [ISO 24089:2023](https://www.iso.org/standard/77796.html), [AUTOSAR AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) | Standard |
| FMVSS No. 208 occupant crash protection and belt-reminder context | [49 CFR 571.208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) | Standard |
| Static allocation, bounded loops and defensive coding pattern | [MISRA C:2025](https://www.misra.org.uk/), [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) | Standard |
| 30 A/10 A/40 A peak current, 400 us current-sense sample, 20-25 kHz PWM and below 100 uA sleep target | [TI TIDUED3 seat reference design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) | Vendor claim / (illustrative) |
| Seat module and critical motor movement up to ASIL B capability | [FORVIA Hella memory seat module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron automotive chassis](https://www.bitron.com/en/industries/automotive/chassis) | Vendor claim (not a HARA result) |
| 65 degC function-page heater threshold and 70 degC vendor pad thermostat example; rate-of-rise runaway example | [Seat comfort function page](../03-functions/seat-comfort.md), [Seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [Webasto CARBONTECH manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), [Nissan QX70 seat climate service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf) | Verified (service/vendor examples) / (illustrative) |
| Example DTCs B1E50, B1B10, B1C01, B1D01 and B1F01 are non-OEM examples | [Seat comfort function page diagnostics](../03-functions/seat-comfort.md), [Saab WIS B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-troubles-codes/dtc-b1925-or-b2170-with-memory) | (illustrative) / Verified example |
| ASIL A/B, FTTI 100 ms, 200 ms timeout, 1 s heater cut-off, 20 mm/2 s reversal, 9 V undervoltage stop, RAM/ROM/WCET budgets | [Seat comfort function page](../03-functions/seat-comfort.md), [Seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [SWC-SEAT-POS](../../../../ecus/seat-module/swcs/SWC-SEAT-POS.md) | (illustrative) / (assumption) |
| LIN has no native cryptographic protection; gateway filtering and counter/checksum anti-replay | [Murvay et al. - Designing security for in-vehicle networks](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf), [LIN Consortium specification 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) | Verified / Standard |

## References

1. [ASPICE 4.1 - Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
2. [ISO 26262-1:2018 Vocabulary](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018 Software product development](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 (Standard).
3. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
4. [ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard).
5. [ISO 14229-1:2020 UDS application layer](https://www.iso.org/standard/72439.html) - accessed 2026-12-25 (Standard).
6. [ISO 17987-3:2025 LIN protocol](https://www.iso.org/standard/85127.html), [ISO 17987-4:2025 LIN 12 V/24 V physical layer](https://www.iso.org/standard/85128.html) - accessed 2026-12-25 (Standard).
7. [ISO 11898-1:2015 CAN data link layer](https://www.iso.org/standard/63648.html) - accessed 2026-12-25 (Standard).
8. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR CP SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard).
9. [ISO 24089:2023 Software update engineering](https://www.iso.org/standard/77796.html), [AUTOSAR AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25 (Standard).
10. [MISRA C:2025](https://www.misra.org.uk/), [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard).
11. [49 CFR 571.208 FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) - accessed 2026-12-25 (Standard).
12. [TI TIDUED3 - 14-way power seat control module reference design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25 (Vendor claim).
13. [FORVIA Hella memory seat module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron automotive chassis](https://www.bitron.com/en/industries/automotive/chassis) - accessed 2026-12-25 (Vendor claim).
14. [Webasto CARBONTECH seat heating manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), [Nissan QX70 seat climate control service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf), [Saab WIS B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-troubles-codes/dtc-b1925-or-b2170-with-memory) - accessed 2026-12-25 (Verified service examples).
15. [Murvay et al. - Designing security for in-vehicle networks: a BCM-centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf), [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25 (Reference / Normative).
16. [UK VCA - Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 (Verified, regulator guidance).
17. Internal canonical sources: [Seat comfort function page](../03-functions/seat-comfort.md), [Seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [SWC-SEAT-POS](../../../../ecus/seat-module/swcs/SWC-SEAT-POS.md), [SWC-SEAT-MEM](../../../../ecus/seat-module/swcs/SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](../../../../ecus/seat-module/swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](../../../../ecus/seat-module/swcs/SWC-SEAT-OCC.md), [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26.

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Spec Kit V-Model Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
