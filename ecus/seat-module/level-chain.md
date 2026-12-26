# Level Chain - Seat Control Module (ECU-BODY-SEAT, Body Domain)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, DTC list and target hardware)  
**Document chain ID:** CH-ECU-SEAT-001  
**Owner:** Body / Seat ECU engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-025`, `REQ-SEAT-POS-001` to `REQ-SEAT-POS-018`, `REQ-SEAT-MEM-001` to `REQ-SEAT-MEM-014`, `REQ-SEAT-HVAC-001` to `REQ-SEAT-HVAC-014`, `REQ-SEAT-OCC-001` to `REQ-SEAT-OCC-014`, `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5 / SWE.1-SWE.6 / HWE.1-HWE.4, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic, ISO 14229, ISO 11898, ISO 17987, ISO 24089)

## 1. Feature scope and assumptions

This document decomposes the ECU-BODY-SEAT Seat Control Module from vehicle/domain intent to MISRA C:2025 code-level constructs across all four application SWCs: `SWC-SEAT-POS` (motion, Hall feedback, anti-pinch, lumbar), `SWC-SEAT-MEM` (memory store, CRC/A-B NVM, recall and easy entry/exit), `SWC-SEAT-HVAC` (closed-loop heating, thermal cut-off, ventilation and massage), and `SWC-SEAT-OCC` (advisory body-level occupant classification and buckle interface). The baseline is an AUTOSAR Classic LIN-slave seat module behind the BCM, with the BCM/gateway connecting to the CAN FD body backbone and restraint gateway as described in [architecture.md](architecture.md) and [requirements-trace.md](requirements-trace.md).

All ASIL targets (provisional ASIL B for motion/anti-pinch, heater thermal cut-off and occupancy classification; ASIL A for automatic target execution, LIN-loss supervision, memory persistence and recovery; QM for status and diagnostics) are **(illustrative)** pending the seat HARA per ISO 26262-3:2018. All FTTI, debounce, timeout, NTC, voltage, current, temperature, memory-size and quiescent-current numbers are **(illustrative)** or **(assumption)** unless sourced in the Reality Cross-Check table. `B1E50` / `B1E50-49` is the canonical **illustrative** body-level seat occupant-detection circuit/implausible-classification DTC, not an OEM allocation; position-memory CRC and undervoltage faults use the illustrative ECU codes `B1B10-49`, `B1B11-49`, `B1B12-54` and `B1B41-16`.

Explicit non-goals: `SWC-SEAT-OCC` is **not** a certified restraint occupancy classification system (OCS) and issues no airbag deployment or suppression commands (`REQ-SEAT-OCC-013`); Adaptive AUTOSAR, SOME/IP and direct seat CAN FD OCS interfaces are out of scope for this ECU baseline (assumption; gateway architecture to be confirmed by OEM). Chain IDs are additive (`CH-ECU-SEAT-NNN`, `DOM-SEAT-NNN`, `SYS1-SEAT-NNN`, `SYS2-SEAT-NNN`, `HWE-SEAT-NNN`, `SWE1-SEAT-NNN`, `SWE2-SEAT-NNN`, `SWE3-SEAT-NNN`, `SWE4-SEAT-NNN`, `ALG-SEAT-NNN`, `NFR-SEAT-NNN`, `IF-SEAT-NNN`, `SF-SEAT-NNN`, `SEC-SEAT-NNN`) and never redefine canonical `REQ-*` IDs.

> Requirement table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-SEAT-001 | DOM | The body domain shall provide manual multi-axis seat adjustment, memory store/recall, easy entry/exit, heating, ventilation, massage, lumbar and advisory occupant/buckle status for the front seats. | Customer-visible body feature set and HMI contract. | QM / High | REQ-BODY-SEAT-001, REQ-BODY-SEAT-004, REQ-BODY-SEAT-005, REQ-BODY-SEAT-006, REQ-BODY-SEAT-008, REQ-BODY-SEAT-009, REQ-BODY-SEAT-024 | Inspection | CH-ECU-SEAT-001; SCN-BODY-SEAT-001, SCN-BODY-SEAT-005 |
| DOM-SEAT-002 | DOM | The seat module shall be a LIN sub-bus responder to the BCM, while vehicle speed, gear/Park, ignition and occupant gateway data traverse the CAN FD body backbone through the BCM. | LIN is a low-cost body sub-bus with no native authentication; gateway owns CAN FD trust boundary. | QM / High | REQ-BODY-SEAT-009, REQ-BODY-SEAT-010, REQ-BODY-SYS-020; IF-SEAT-POS-002, IF-SEAT-OCC-003 | Inspection / Architecture analysis | CH-ECU-SEAT-002; SCN-BODY-SEAT-005 |
| DOM-SEAT-003 | DOM | Regulatory context shall cover FMVSS No. 208 belt-reminder behaviour, UN R155/R156 cyber and update management, and ISO 21448 SOTIF for unintended seat motion; occupant classification in this ECU is advisory body-level status only. | Restraint OCS is a separate certified safety element; belt reminder needs occupancy and buckle status. | QM / High (illustrative) | REQ-BODY-SEAT-009, REQ-BODY-SEAT-024, REQ-SEAT-OCC-013, REQ-SEAT-OCC-008 | Inspection / Boundary review | SCN-BODY-SEAT-005, SCN-BODY-SEAT-020 |
| DOM-SEAT-004 | DOM | The seat ECU shall meet the body power-domain budget: 9-16 V operating window (vendor minimum 9 V), clean reset without unintended actuation during undervoltage, and sleep current <= 100 uA at 12 V, 23 degC (illustrative). | Quiescent-current and load-dump requirements across body ECUs. | QM / High | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-005, REQ-BODY-SYS-006, REQ-BODY-SYS-007 | Analysis / Bench supply sweep | SCN-BODY-SYS-002, SCN-BODY-SYS-005, SCN-BODY-SYS-006 |
| DOM-SEAT-005 | DOM | Diagnostics shall use UDS services 0x22, 0x2E, 0x2F, 0x31, 0x19 and 0x14 over UDSonLIN via the BCM, with gateway security and illustrative SAE J2012-style body DTCs including `B1E50` for occupant detection circuit/implausible classification. | Common body diagnostic infrastructure and non-OEM illustrative hex DTC policy. | QM / High | REQ-BODY-SEAT-025, REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014, REQ-BODY-SYS-015 | Inspection / HIL UDS test | SCN-BODY-SEAT-020 |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-SEAT-001 | SWE.1 / SWE.3 | `SWC-SEAT-POS` shall scan local switches every 5 ms, debounce 20-50 ms (illustrative), reject conflicting directions and inputs held > 30 s (illustrative), and arbitrate at most the configured simultaneous axis count. | Bounce, stuck-switch and current-budget protection. | QM / ASIL B (illustrative) | REQ-SEAT-POS-001, REQ-SEAT-POS-002; REQ-BODY-SEAT-001, REQ-BODY-SEAT-011 | SIL unit test / Bench switch bounce | SCN-SEAT-POS-001, SCN-SEAT-POS-008 |
| ALG-SEAT-002 | SWE.1 / SWE.3 | `SWC-SEAT-POS` shall count signed Hall pulses, enforce learned soft/hard limits, detect stall by missing pulses (200-300 ms illustrative) and detect obstacles by joint current rise plus Hall slowdown, stopping within 100 ms and reversing up to 20 mm or 2 s (illustrative). | Entrapment and runaway motion prevention. | ASIL B (illustrative) | REQ-SEAT-POS-004, REQ-SEAT-POS-006, REQ-SEAT-POS-007, REQ-SEAT-POS-009, REQ-SEAT-POS-011; REQ-BODY-SEAT-002, REQ-BODY-SEAT-003, REQ-BODY-SEAT-015, REQ-BODY-SEAT-016 | SIL / HIL obstacle fixture / Bench | SCN-SEAT-POS-003, SCN-SEAT-POS-005; SCN-BODY-SEAT-003, SCN-BODY-SEAT-016 |
| ALG-SEAT-003 | SWE.1 / SWE.3 | `SWC-SEAT-MEM` shall encode each slot record with all axis counts, learned limits, magic, version, variant, sequence and CRC-32, reject out-of-range targets, write only the inactive A/B copy, verify read-back/CRC before switching the active pointer, and select the valid copy with highest sequence at boot. | Storage integrity and interrupted-write safety. | ASIL A (illustrative) | REQ-SEAT-MEM-002, REQ-SEAT-MEM-003, REQ-SEAT-MEM-004, REQ-SEAT-MEM-009; REQ-BODY-SEAT-004, REQ-BODY-SEAT-012, REQ-BODY-SEAT-017 | SIL CRC/bit-flip / Bench power-cut | SCN-SEAT-MEM-001, SCN-SEAT-MEM-005, SCN-SEAT-MEM-006; SCN-BODY-SEAT-012 |
| ALG-SEAT-004 | SWE.1 / SWE.3 | `SWC-SEAT-MEM` shall permit recall/easy entry only when speed is zero, gear is Park and `VehState` is valid, check anti-clash/safe position (illustrative), hand off `TargetMoveReq` to `SWC-SEAT-POS`, and abort within one 10 ms task cycle on manual input, obstacle, state loss or vehicle motion. | Prevent automatic motion while driving or into a rear occupant. | ASIL A (illustrative) | REQ-SEAT-MEM-005, REQ-SEAT-MEM-006, REQ-SEAT-MEM-007, REQ-SEAT-MEM-008, REQ-SEAT-MEM-010; REQ-BODY-SEAT-005, REQ-BODY-SEAT-013, REQ-BODY-SEAT-014, REQ-BODY-SEAT-023 | SIL inhibit matrix / HIL cancel injection | SCN-SEAT-MEM-003, SCN-SEAT-MEM-004, SCN-SEAT-MEM-007; SCN-BODY-SEAT-011, SCN-BODY-SEAT-015 |
| ALG-SEAT-005 | SWE.1 / SWE.3 | `SWC-SEAT-HVAC` shall regulate cushion and backrest heater zones by PWM with NTC feedback toward the level target band, ramp duty over 2 s (illustrative), compensate for 9-16 V supply and start only when NTC, current and supply are valid. | Closed-loop comfort with bounded inrush. | QM (illustrative) | REQ-SEAT-HVAC-001, REQ-SEAT-HVAC-002, REQ-SEAT-HVAC-003; REQ-BODY-SEAT-006, REQ-BODY-SEAT-018 | Bench thermal chamber / SIL controller test | SCN-SEAT-HVAC-001; SCN-BODY-SEAT-004, SCN-BODY-SEAT-013 |
| ALG-SEAT-006 | SWE.1 / SWE.3 | `SWC-SEAT-HVAC` shall remove heater power within 1 s (illustrative) on NTC above calibrated cut-off (function page illustrative 65 degC), NTC open/short (service example < 0.6 V or > 5 V for > 1 s), rate-of-rise runaway (service example >= 2 degC over 4 checks between 45-70 degC), first-order thermal model divergence or heater stuck-on; the cut-off shall latch until cool-down and a new request. | Burn/fire hazard mitigation with independent sensor and model paths. | ASIL B (illustrative) | REQ-SEAT-HVAC-004, REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-006, REQ-SEAT-HVAC-007, REQ-SEAT-HVAC-008; REQ-BODY-SEAT-007, REQ-BODY-SEAT-019 | Bench thermal cut-off / HIL fault injection / SIL model test | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008; SCN-BODY-SEAT-017 |
| ALG-SEAT-007 | SWE.1 / SWE.3 | `SWC-SEAT-OCC` shall sample pressure ADC and sensor temperature every 20 ms, temperature-compensate and filter, classify EMPTY / CHILD_RESTRAINT / PET / ADULT / UNKNOWN with hysteresis, cross-check buckle state and stuck/step signals, and force UNKNOWN/INVALID with health false within 100 ms (illustrative) on fault. | Avoid false occupancy class from sensor drift, wiring fault or buckle mismatch. | ASIL B (illustrative) | REQ-SEAT-OCC-001, REQ-SEAT-OCC-003, REQ-SEAT-OCC-005, REQ-SEAT-OCC-006, REQ-SEAT-OCC-007; REQ-BODY-SEAT-009, REQ-BODY-SEAT-024 | Bench calibrated-load sweep / SIL plausibility matrix | SCN-SEAT-OCC-002, SCN-SEAT-OCC-003, SCN-SEAT-OCC-005; SCN-BODY-SEAT-005 |
| ALG-SEAT-008 | SWE.1 / SWE.3 | `SWC-SEAT-OCC` shall publish `OccupancyStatus` and `OccupancyComfortStatus` with advisory tag and rolling counter/checksum every 100 ms or on change, support belt-reminder status within 100 ms after debounce, and use a conservative default in `SWC-SEAT-HVAC` when status is invalid. | Belt-reminder timing and safe comfort interlock without restraint authority. | ASIL B / QM (illustrative) | REQ-SEAT-OCC-004, REQ-SEAT-OCC-008, REQ-SEAT-OCC-010, REQ-SEAT-OCC-013; REQ-BODY-SEAT-008, REQ-BODY-SEAT-024 | HIL latency / SIL interlock matrix / Boundary inspection | SCN-SEAT-OCC-008, SCN-SEAT-HVAC-009; SCN-BODY-SEAT-020 |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-SEAT-001 | SYS.2 | FTTI and reaction budgets (illustrative): anti-pinch stop <= 100 ms, motion safe stop after LIN loss <= 100 ms (200 ms command timeout), heater cut-off <= 1 s, occupancy UNKNOWN/INVALID <= 100 ms, automatic-motion abort within one 10 ms cycle. | Bounded reaction to hazards before physical harm. | ASIL B / ASIL A (illustrative) | REQ-BODY-SEAT-003, REQ-BODY-SEAT-007, REQ-BODY-SEAT-009, REQ-BODY-SEAT-010, REQ-BODY-SEAT-016 | HIL fault injection / Timing measurement | SCN-BODY-SEAT-003, SCN-BODY-SEAT-004, SCN-BODY-SEAT-005 |
| NFR-SEAT-002 | SWE.2 / SWE.3 | WCET budgets (illustrative): Hall ISR < 20 us per edge, 10 ms motor task <= 1.5 ms, 5 ms switch scan <= 0.5 ms, 20 ms thermal and occupancy tasks <= 1 ms, 50 ms status <= 1.5 ms, 100 ms NVM slice <= 2 ms; no blocking NVM call in the motion path. | Deterministic scheduling and freedom from interference. | ASIL B / QM (illustrative) | architecture.md Section 4; REQ-SEAT-POS-016, REQ-SEAT-MEM-003, REQ-SEAT-HVAC-013, REQ-SEAT-OCC-011 | Worst-case timing analysis / HIL load test | SCN-SEAT-POS-010, SCN-SEAT-MEM-006 |
| NFR-SEAT-003 | SWE.3 / SWE.4 | Static memory only: A/B record buffers approximately 2 x 600 B, static axis state and snapshot buffers, bounded fixed-size loops, no dynamic allocation or recursion in safety-related units (illustrative). | MISRA C:2025 and ISO 26262-6 deterministic resource use. | ASIL B / ASIL A (illustrative) | architecture.md Section 5; REQ-SEAT-MEM-003, REQ-SEAT-POS-016 | Static analysis / RAM and stack measurement | CH-ECU-SEAT-004 |
| NFR-SEAT-004 | SYS.2 | Startup and sleep targets (illustrative): boot NVM CRC pass <= 50 ms before motion permitted, first LIN status frame <= 100 ms after wake, occupancy settle <= 500 ms or 2 s timeout, sleep <= 100 uA at 12 V, 23 degC. | Wake responsiveness without parasitic drain. | QM / High | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-005; REQ-SEAT-MEM-004, REQ-SEAT-OCC-011 | Bench sleep-current / HIL wake timing | SCN-BODY-SYS-002, SCN-BODY-SYS-003, SCN-BODY-SYS-005 |
| NFR-SEAT-005 | SWE.3 / SWE.4 | Fault persistence and diagnosability: Dem event status, enable conditions, debounce and snapshot (position, Hall, current, NTC, pressure, supply, temperature); healing after 3 consecutive fault-free cycles or 500 ms valid frames (illustrative). | Serviceability and UDS 0x19/0x14 conformance. | QM / High | REQ-SEAT-POS-018, REQ-SEAT-MEM-014, REQ-SEAT-HVAC-013, REQ-SEAT-OCC-012; REQ-BODY-SYS-012, REQ-BODY-SYS-013 | HIL fault injection / UDS snapshot read | SCN-BODY-SEAT-020 |
| NFR-SEAT-006 | SYS.2 / SWE.3 | Graceful degradation: one invalid NVM copy falls back to the valid copy with `B1B11-49`; both invalid disable recall/easy-entry while manual motion remains available; occupancy fault never disables seat motion; comfort interlock uses conservative default. | Availability without unsafe automatic action. | ASIL A / ASIL B (illustrative) | REQ-SEAT-MEM-004, REQ-SEAT-MEM-013, REQ-SEAT-OCC-007; REQ-BODY-SEAT-004, REQ-BODY-SEAT-009, REQ-BODY-SEAT-017 | HIL degradation matrix / Bench power-cut | SCN-SEAT-MEM-005, SCN-SEAT-OCC-004; SCN-BODY-SEAT-018 |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-SEAT-001 | SYS.2 / SWE.2 | LIN 2.2A / ISO 17987 sub-bus frames `SeatPosCmd`, `VehState`, `MemCmd`, `ComfortCmd`, `OccCtrl`, `SeatPosStatus`, `MemStatus`, `ComfortStatus`, `OccupancyStatus` shall carry rolling counter/checksum with 200-500 ms supervision timeouts (illustrative). | Command, E2E and status exchange with BCM. | ASIL A / QM (illustrative) | REQ-SEAT-POS-014, REQ-SEAT-MEM-010, REQ-SEAT-HVAC-012, REQ-SEAT-OCC-014; REQ-BODY-SEAT-010 | HIL LIN fault injection / Bus load analysis | SCN-BODY-SEAT-005, SCN-BODY-SEAT-019 |
| IF-SEAT-002 | SYS.2 | CAN FD body backbone (ISO 11898-1) terminates at BCM/gateway; `VehState` and advisory `OccupancyStatus` cross the gateway to the restraint domain, with no direct seat CAN FD OCS command path in this baseline (assumption). | Trust boundary and architecture allocation. | QM / High | REQ-BODY-SEAT-009, REQ-BODY-SEAT-024, REQ-BODY-SYS-020; architecture.md Section 3.2 | Architecture inspection / Gateway HIL | SCN-BODY-SEAT-005, SCN-BODY-SEAT-020 |
| IF-SEAT-003 | SWE.2 | Internal RTE/VFB ports `IF-SEAT-POS-007` (`AxisStateFeedback`), `IF-SEAT-MEM-005` (`TargetMoveReq`) and `IF-SEAT-OCC-008` (`OccupancyComfortStatus`) shall include sequence counters and stale-data detection at 100-500 ms (illustrative). | Consistent atomic SWC-to-SWC exchange. | ASIL A / ASIL B (illustrative) | REQ-SEAT-POS-015, REQ-SEAT-MEM-006, REQ-SEAT-OCC-010; SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-OCC | SIL/RTE interface test | SCN-SEAT-MEM-002, SCN-SEAT-HVAC-009 |
| IF-SEAT-004 | SYS.2 / SWE.1 | UDS (ISO 14229-1, ISO 14229-7 UDSonLIN via BCM) services 0x22, 0x2E, 0x2F, 0x31, 0x19, 0x14 shall enforce extended session, SecurityAccess 0x27 or authenticated 0x29, stationary/Park interlock and 5 s actuator override limit (illustrative). | Prevent unauthorized memory/calibration writes or actuator misuse. | QM / High | REQ-SEAT-POS-017, REQ-SEAT-MEM-012, REQ-SEAT-HVAC-014, REQ-SEAT-OCC-009; REQ-BODY-SEAT-025 | HIL security/session matrix / Penetration test | SCN-SEAT-POS-010, SCN-SEAT-MEM-009, SCN-SEAT-HVAC-010, SCN-SEAT-OCC-007 |
| IF-SEAT-005 | HWE / SYS.2 | Hardware IO interface shall provide Hall pulse inputs, local switch and buckle DIO with diagnostic bias, NTC/pressure/current/KL30 ADC, H-bridge and heater/fan/pump PWM high-sides, LIN transceiver and SBC/PMIC supply monitor. | Physical-layer realization of all four SWC ports. | ASIL B (illustrative) | IF-SEAT-POS-001, IF-SEAT-POS-004, IF-SEAT-POS-005, IF-SEAT-POS-006, IF-SEAT-HVAC-003, IF-SEAT-HVAC-004, IF-SEAT-OCC-001, IF-SEAT-OCC-002 | Schematic inspection / Bench IO test | CH-ECU-SEAT-002 |
| IF-SEAT-006 | SWE.1 / SWE.3 | Diagnostic event interface shall report illustrative DTCs `B1B01` to `B1B05` (POS), `B1B10` to `B1B12` (MEM), `B1B20` to `B1B27` (HVAC), `B1B30` to `B1B35` (OCC), `B1B40-49`/`B1B41-16` (platform), plus body-level illustrative `B1E50-49` for occupant detection circuit/implausible classification. | Single canonical diagnostic mapping across handbook and ECU pages. | QM / High | REQ-SEAT-POS-018, REQ-SEAT-MEM-014, REQ-SEAT-HVAC-013, REQ-SEAT-OCC-012; REQ-BODY-SEAT-009, REQ-BODY-SEAT-025 | HIL UDS 0x19/0x14 / DTC snapshot check | SCN-BODY-SEAT-020 |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-SEAT-001 | SYS.1 | Safety Goal SG-SEAT-01 (illustrative HARA): prevent unintended, runaway or obstructed powered seat movement that can entrap or displace an occupant, including during memory recall and easy entry/exit. | HARA for powered seat motion. | ASIL B (illustrative) | REQ-BODY-SEAT-003, REQ-BODY-SEAT-005, REQ-BODY-SEAT-016, REQ-SEAT-POS-009 | HARA / FTA / HIL obstacle test | SCN-BODY-SEAT-003, SCN-BODY-SEAT-011, SCN-BODY-SEAT-016 |
| SF-SEAT-002 | SYS.2 | TSR-SEAT-01 (illustrative): de-energise affected H-bridge within 100 ms on over-current, Hall loss/implausibility, anti-pinch, LIN timeout or undervoltage, park direction/enable in hardware-safe combination, and inhibit automatic recall until normalised; FTTI <= 100 ms (illustrative). | Diverse software and hardware disable path. | ASIL B / FTTI <= 100 ms (illustrative) | REQ-BODY-SEAT-010, REQ-BODY-SEAT-015, REQ-BODY-SEAT-016; REQ-SEAT-POS-007, REQ-SEAT-POS-014, REQ-SEAT-POS-016 | HIL fault injection / Bench reset output test | SCN-SEAT-POS-003, SCN-SEAT-POS-006, SCN-SEAT-POS-007 |
| SF-SEAT-003 | SYS.1 / SYS.2 | Safety Goal SG-SEAT-02 / TSR-SEAT-02 (illustrative): prevent seat heater over-temperature and burn; cut heater power within 1 s (illustrative) with latched off state and independent bimetal thermostat/fuse as last-resort hardware protection. | Thermal runaway and stuck-on FET hazard. | ASIL B / FTTI <= 1 s (illustrative) | REQ-BODY-SEAT-007, REQ-BODY-SEAT-019; REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-006, REQ-SEAT-HVAC-007, REQ-SEAT-HVAC-008 | Bench thermal chamber / HIL stuck-on fault injection | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-008; SCN-BODY-SEAT-004, SCN-BODY-SEAT-017 |
| SF-SEAT-004 | SWE.1 | SSR for all four SWCs (illustrative): E2E rolling counter/checksum before command execution, NVM CRC-32 and sequence validation before recall, occupancy/buckle plausibility, thermal model plausibility, dual-inverted safety enables and safe-state latching. | ISO 26262-6 software safety mechanisms and Annex D/E patterns. | ASIL B / ASIL A (illustrative) | REQ-SEAT-POS-014, REQ-SEAT-MEM-004, REQ-SEAT-HVAC-007, REQ-SEAT-OCC-006, REQ-SEAT-OCC-014 | SIL fault-injection / Inspection | SCN-BODY-SEAT-005, SCN-BODY-SEAT-016 |
| SF-SEAT-005 | SWE.3 / SWE.4 | Module safety mechanisms and code guards (illustrative): static allocation, bounded loops, explicit initialization, CRC and range check before `TargetMoveReq`, undervoltage gate, thermal latch plus hardware cutoff request, UNKNOWN/INVALID occupancy default, and Dem failure reporting. | Last-line defensive constructs in safety-related units. | ASIL B / ASIL A (illustrative) | REQ-SEAT-MEM-002, REQ-SEAT-MEM-004, REQ-SEAT-HVAC-005, REQ-SEAT-OCC-007 | Static analysis / Unit fault-injection test | CH-ECU-SEAT-004; SCN-BODY-SEAT-018 |
| SF-SEAT-006 | SYS.2 | Freedom from interference (FFI): advisory `SWC-SEAT-OCC` classification shall not command restraint systems or alter a certified OCS, and platform watchdog/supply supervision shall be independent of application SWC task failures. | Prevent safety-related interference across mixed-criticality elements. | ASIL B / QM boundary (illustrative) | REQ-SEAT-OCC-013, REQ-SEAT-POS-016, REQ-BODY-SEAT-009, REQ-BODY-SYS-027 | Architecture inspection / FFI analysis / HIL reset test | SCN-BODY-SEAT-005, SCN-BODY-SEAT-020 |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-SEAT-001 | HWE.1 | SBC/PMIC and supply front end shall support KL30 9-16 V operation (vendor minimum 9 V), reverse-battery and load-dump protection, filtered KL30 ADC sense, an independent watchdog and sleep current <= 100 uA (illustrative). | Supply disturbance immunity and safe reset. | ASIL B / High (illustrative) | REQ-BODY-SYS-005, REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-SEAT-POS-013, REQ-SEAT-POS-016, REQ-SEAT-HVAC-012 | Bench supply ramp / EMC test | SCN-SEAT-POS-006; SCN-BODY-SYS-006 |
| HWE-SEAT-002 | HWE.1 / HWE.2 | One 12 V H-bridge per adjustment axis with PWM generation, dead time, current sense and hardware current limit; Hall open-collector pulse capture by timer/GPIO interrupt; direction and enable pins default to a hardware-safe park combination on reset. | Motor drive, position feedback and fail-safe output state. | ASIL B (illustrative) | REQ-SEAT-POS-003, REQ-SEAT-POS-004, REQ-SEAT-POS-007, REQ-SEAT-POS-008; IF-SEAT-POS-004, IF-SEAT-POS-005 | Bench waveform / HIL current fault injection | SCN-SEAT-POS-001, SCN-SEAT-POS-004, SCN-BODY-SEAT-015 |
| HWE-SEAT-003 | HWE.2 | Heater high-side PWM drivers with current feedback and an independent thermostat/fuse path (vendor pad example 71 W at 13.8 V with 40 degC close / 70 degC open bimetal thermostat). | Independent hardware protection against stuck-on software/FET failure. | ASIL B (illustrative) | REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-008; IF-SEAT-HVAC-004 | Bench thermal cut-off / Stuck-on FET test | SCN-SEAT-HVAC-004; SCN-BODY-SEAT-017 |
| HWE-SEAT-004 | HWE.1 / HWE.2 | Sensor front ends shall provide NTC divider with open/short bias (service example < 0.6 V or > 5 V for > 1 s), pressure sensor excitation with supply monitor and differential/ratiometric ADC, and buckle switch diagnostic bias. | Detect wiring faults instead of trusting raw ADC values. | ASIL B (illustrative) | REQ-SEAT-HVAC-004, REQ-SEAT-OCC-001, REQ-SEAT-OCC-002; IF-SEAT-HVAC-003, IF-SEAT-OCC-001, IF-SEAT-OCC-002 | Bench sensor sweep / Fault injection | SCN-SEAT-HVAC-003, SCN-SEAT-OCC-004, SCN-BODY-SEAT-020 |
| HWE-SEAT-005 | HWE.2 / HWE.3 | LIN 2.2A / ISO 17987 transceiver to BCM, CAN FD body backbone via BCM (ISO 11898-1), EMC per UN R10 and board pin allocation per [working-concept.md](working-concept.md) Section 3. | Network physical layer and EMC compliance. | QM / High | REQ-BODY-SEAT-010, REQ-SEAT-POS-014, REQ-SEAT-OCC-014; REQ-BODY-SYS-020 | EMC test / LIN conformance / Schematic inspection | SCN-BODY-SEAT-005 |
| HWE-SEAT-006 | HWE.3 | Hardware safety mechanisms shall include heater supply cutoff request on stuck-on detection, hardware motor-enable safe park on watchdog reset or undervoltage lockout, and NVM device write protect below the operating supply window. | Independent of software for ultimate safe state. | ASIL B / ASIL A (illustrative) | REQ-SEAT-HVAC-008, REQ-SEAT-POS-016, REQ-SEAT-MEM-003, REQ-BODY-SYS-027 | Bench reset/brown-out test / FMEA | SCN-SEAT-MEM-006; SCN-BODY-SEAT-018 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-SEAT-001 | SYS.1 | The vehicle shall provide manual and automatic seat positioning, memory storage/recall, easy entry/exit, closed-loop heating, ventilation, lumbar and massage within calibrated limits, with outputs de-energised on safety-relevant faults. | Customer-visible vehicle function and safe state. | ASIL B / ASIL A / QM (illustrative) | REQ-BODY-SEAT-001, REQ-BODY-SEAT-002, REQ-BODY-SEAT-004, REQ-BODY-SEAT-005, REQ-BODY-SEAT-006, REQ-BODY-SEAT-008, REQ-BODY-SEAT-011, REQ-BODY-SEAT-012, REQ-BODY-SEAT-013, REQ-BODY-SEAT-014, REQ-BODY-SEAT-018, REQ-BODY-SEAT-020, REQ-BODY-SEAT-021, REQ-BODY-SEAT-022, REQ-BODY-SEAT-023 | Vehicle test / HIL | SCN-BODY-SEAT-001, SCN-BODY-SEAT-011, SCN-BODY-SEAT-014, SCN-BODY-SEAT-015 |
| SYS1-SEAT-002 | SYS.1 | The vehicle shall prevent entrapment/runaway motion, heater over-temperature, and unintended actuation during undervoltage, LIN loss, reset or sleep, with diagnostic fault storage. | Vehicle-level safety goals and safe state. | ASIL B (illustrative) | REQ-BODY-SEAT-003, REQ-BODY-SEAT-007, REQ-BODY-SEAT-009, REQ-BODY-SEAT-010, REQ-BODY-SEAT-016, REQ-BODY-SEAT-019, REQ-BODY-SEAT-025; REQ-BODY-SYS-006, REQ-BODY-SYS-007 | HIL fault injection / Vehicle test | SCN-BODY-SEAT-003, SCN-BODY-SEAT-004, SCN-BODY-SEAT-005, SCN-BODY-SEAT-017 |
| SYS1-SEAT-003 | SYS.1 | The vehicle shall receive advisory front-passenger occupancy, buckle and validity status for belt-reminder support and restraint-gateway fallback, without seat-module restraint authority. | FMVSS 208 belt reminder and scope boundary. | ASIL B advisory (illustrative) | REQ-BODY-SEAT-009, REQ-BODY-SEAT-024, REQ-SEAT-OCC-013 | HIL latency / Boundary inspection | SCN-BODY-SEAT-005, SCN-BODY-SEAT-020 |
| SYS2-SEAT-001 | SYS.2 | ECU-BODY-SEAT shall allocate `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-025` to `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC` and platform BSW/CDD as recorded in [requirements-trace.md](requirements-trace.md) Section 2. | Bidirectional single-source-of-truth allocation. | QM / High | REQ-BODY-SEAT-001 to REQ-BODY-SEAT-025; SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-HVAC, SWC-SEAT-OCC | Trace inspection / HIL | All SCN-BODY-SEAT-* |
| SYS2-SEAT-002 | SYS.2 | SYS.3 allocation (illustrative): motion/Hall/current and thermal/NTC/pressure sensing to HWE; runnables and RTE ports to the four SWCs; LIN, Dem, Dcm, NvM, WdgM and SBC supervision to BSW/CDD; FTTI 100 ms motion / 1 s heater. | Hardware/software partitioning and TSR flow-down. | ASIL B / ASIL A (illustrative) | REQ-BODY-SEAT-010, REQ-BODY-SEAT-015, REQ-BODY-SEAT-019; architecture.md Sections 2-4 | Architecture inspection / HIL | SCN-BODY-SEAT-003, SCN-BODY-SEAT-004, SCN-BODY-SEAT-005 |
| SYS2-SEAT-003 | SYS.2 | Network allocation shall place seat frames on the LIN sub-bus to BCM with 200-500 ms supervision (illustrative), CAN FD vehicle-state and occupancy gateway at BCM, and UDSonLIN diagnostics through BCM. | Topology matches repository reality check and LIN trust boundary. | QM / High | REQ-BODY-SEAT-010, REQ-BODY-SEAT-025, REQ-BODY-SYS-020; IF-SEAT-POS-002, IF-SEAT-OCC-003 | Restbus HIL / Network trace | SCN-BODY-SEAT-005, SCN-BODY-SEAT-019, SCN-BODY-SEAT-020 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-SEAT-001 | SWE.1 | `SWC-SEAT-POS` software requirements and SSR shall cover switch debounce, Hall plausibility, adaptive current limits, anti-pinch, LIN/supply supervision and safe stop on sleep/reset/watchdog. | Software safety requirements flow-down for motion. | ASIL B / ASIL A (illustrative) | REQ-SEAT-POS-001 to REQ-SEAT-POS-018; REQ-BODY-SEAT-001, REQ-BODY-SEAT-003, REQ-BODY-SEAT-015 | SIL unit/fault-injection test | SCN-SEAT-POS-001 to SCN-SEAT-POS-010 |
| SWE1-SEAT-002 | SWE.1 | `SWC-SEAT-MEM` software requirements and SSR shall cover CRC-32 record encoding, A/B sequence selection, boot validation, recall inhibit/cancel, anti-clash check and NVM diagnostics. | Integrity of automatic positioning. | ASIL A (illustrative) | REQ-SEAT-MEM-001 to REQ-SEAT-MEM-014; REQ-BODY-SEAT-004, REQ-BODY-SEAT-017 | SIL record/sequence test / HIL NVM corruption | SCN-SEAT-MEM-001 to SCN-SEAT-MEM-009 |
| SWE1-SEAT-003 | SWE.1 | `SWC-SEAT-HVAC` software requirements and SSR shall cover closed-loop PWM, NTC open/short, absolute and rate-of-rise cut-off, thermal model plausibility and stuck-on detection. | Thermal hazard prevention. | ASIL B / QM (illustrative) | REQ-SEAT-HVAC-001 to REQ-SEAT-HVAC-014; REQ-BODY-SEAT-007, REQ-BODY-SEAT-019 | SIL controller/model test / Bench thermal | SCN-SEAT-HVAC-001 to SCN-SEAT-HVAC-010 |
| SWE1-SEAT-004 | SWE.1 | `SWC-SEAT-OCC` software requirements and SSR shall cover pressure/buckle acquisition, hysteresis classification, cross-plausibility, UNKNOWN/INVALID fail-safe, calibration CRC and anti-replay. | Fault-tolerant advisory status. | ASIL B / QM (illustrative) | REQ-SEAT-OCC-001 to REQ-SEAT-OCC-014; REQ-BODY-SEAT-009, REQ-BODY-SEAT-024 | SIL plausibility matrix / HIL fault injection | SCN-SEAT-OCC-001 to SCN-SEAT-OCC-009 |
| SWE2-SEAT-001 | SWE.2 | AUTOSAR Classic software architecture shall partition the four application SWCs over the RTE/VFB with explicit ports and BSW dependencies (LinIf/Com, Dem, Dcm, NvM, WdgM, IoHwAb, MCAL). | Statically configured real-time ECU baseline. | QM / High | SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-HVAC, SWC-SEAT-OCC; IF-SEAT-POS-007, IF-SEAT-MEM-005, IF-SEAT-OCC-008 | Integration test / Architecture inspection | CH-ECU-SEAT-003 |
| SWE2-SEAT-002 | SWE.2 | Task model shall assign Hall capture ISR, 5 ms switch scan, 10 ms motor control, 20 ms thermal and occupancy classification, 50 ms status and 100 ms NVM/diagnostic slices with defined WCET (illustrative). | Timing predictability and FFI. | ASIL B / QM (illustrative) | architecture.md Section 4; REQ-SEAT-POS-016, REQ-SEAT-MEM-003 | Timing analysis / HIL CPU-load test | CH-ECU-SEAT-003 |
| SWE3-SEAT-001 | SWE.3 | `SeatPos_Ctrl` and `SeatMem_Record` module contracts shall define runnables, static axis/record structures, state transitions, error codes and abort paths for POS and MEM. | Detailed design basis for unit implementation. | ASIL B / ASIL A (illustrative) | REQ-SEAT-POS-009, REQ-SEAT-POS-015, REQ-SEAT-MEM-002, REQ-SEAT-MEM-004 | Unit test / Design inspection | CH-ECU-SEAT-004; SCN-SEAT-MEM-005 |
| SWE3-SEAT-002 | SWE.3 | `SeatHvac_Thermal` and `SeatOcc_Classify` module contracts shall define runnables, per-zone thermal and calibration structures, latch/debounce states and error codes for HVAC and OCC. | Detailed design basis for thermal and plausibility units. | ASIL B (illustrative) | REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-007, REQ-SEAT-OCC-006, REQ-SEAT-OCC-007 | Unit test / Design inspection | CH-ECU-SEAT-004; SCN-SEAT-HVAC-008 |
| SWE4-SEAT-001 | SWE.4 | Safety-related C units shall use static allocation, bounded loops, explicit initialisation, essential-type discipline, parenthesised controlling expressions and boolean conditions aligned with MISRA C:2025 and CERT C. | Eliminate undefined behaviour and unbounded resource use. | ASIL B / ASIL A (illustrative) | REQ-SEAT-POS-016, REQ-SEAT-MEM-003, REQ-SEAT-HVAC-005, REQ-SEAT-OCC-007 | Static analysis / MISRA check / Unit test | CH-ECU-SEAT-004 |
| SWE4-SEAT-002 | SWE.4 | Position memory CRC/sequence and undervoltage code pattern shall gate `TargetMoveReq` on valid CRC, axis range, stationary vehicle and KL30 above the undervoltage stop threshold, reporting `B1B11-49` / `B1B10-49` and body-level illustrative `B1E50-49` when the advisory occupant path is unavailable. | Prevent recall from corrupted profile or brown-out. | ASIL A (illustrative) | REQ-SEAT-MEM-002, REQ-SEAT-MEM-004, REQ-SEAT-POS-013; REQ-BODY-SEAT-004, REQ-BODY-SEAT-009 | Static analysis / SIL bit-flip and brown-out test | SCN-SEAT-MEM-005, SCN-BODY-SEAT-018 |
| SWE4-SEAT-003 | SWE.4 | Occupant classification plausibility code pattern shall validate rolling counter/checksum, ADC window, stuck-signal variation and buckle/empty mismatch with bounded debounce, forcing UNKNOWN/INVALID and Dem `B1B32-29` / illustrative `B1E50-49` without any restraint command. | Never emit a false confident class on faulty input. | ASIL B (illustrative) | REQ-SEAT-OCC-006, REQ-SEAT-OCC-007, REQ-SEAT-OCC-014, REQ-SEAT-OCC-013 | SIL plausibility injection / Static analysis | SCN-SEAT-OCC-005; SCN-BODY-SEAT-020 |
| SWE4-SEAT-004 | SWE.4 | Heater thermal cut-off code pattern shall check NTC ADC window, absolute temperature limit, rate-of-rise and bounded thermal-model divergence, latch the affected zone off, request hardware supply cutoff and report `B1B24-29` / `B1B27-11` (illustrative). | Safe thermal state with latch and hardware backup. | ASIL B (illustrative) | REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-006, REQ-SEAT-HVAC-007, REQ-SEAT-HVAC-008 | SIL thermal ramp / Bench cut-off test | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-008 |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-SEAT-001 | SYS.2 / SWE.1 | Because LIN has no native sender authentication, the BCM/gateway shall filter and rate-limit remote/phone-key seat commands and the seat ECU shall validate counter/checksum and physical plausibility at the LIN trust boundary. | ISO/SAE 21434 TARA and LIN-CIA limitation. | QM / High | REQ-BODY-SEAT-010, REQ-BODY-SEAT-025, REQ-SEAT-POS-014 | Gateway HIL / Penetration test | SCN-BODY-SEAT-005, SCN-BODY-SEAT-020 |
| SEC-SEAT-002 | SYS.2 / SWE.1 | Memory, calibration and actuator override services (0x2E, 0x2F, 0x31) shall require extended diagnostic session, SecurityAccess 0x27 or authenticated 0x29, and stationary/Park interlock; rejected attempts shall be logged. | Protect NVM presets, calibration and actuator control. | QM / High | REQ-BODY-SEAT-025, REQ-BODY-SYS-014, REQ-SEAT-POS-017, REQ-SEAT-MEM-012, REQ-SEAT-HVAC-014, REQ-SEAT-OCC-009 | HIL security/session/stationary matrix | SCN-SEAT-POS-010, SCN-SEAT-MEM-009, SCN-SEAT-HVAC-010, SCN-SEAT-OCC-007 |
| SEC-SEAT-003 | SWE.1 / SWE.4 | `OccCtrl`, `OccupancyStatus` and LIN command frames shall use rolling counter and checksum with anti-replay rejection; persistent integrity failure sets illustrative `B1B35-87` / `B1E50-49`. | Detect forged or replayed commands and status. | ASIL B / QM (illustrative) | REQ-SEAT-OCC-014, REQ-SEAT-POS-014, REQ-BODY-SEAT-009 | SIL replay injection / HIL frame corruption | SCN-SEAT-OCC-009; SCN-BODY-SEAT-020 |
| SEC-SEAT-004 | SYS.2 | Secure boot and signed UDSonLIN/OTA image update through the BCM bootloader with rollback protection shall align with ISO 24089 and UN R156 (assumption for this ECU baseline). | R156 SUMS and ISO 24089 update engineering. | QM / High | REQ-BODY-SYS-015, REQ-BODY-SEAT-025 | Secure-boot test / Update rollback test | SCN-BODY-SYS-015 |
| SEC-SEAT-005 | SWE.3 / SWE.4 | Cryptographic keys shall not be stored in seat-memory NVM blocks; security-event counters and rejected-write snapshots shall be reported through Dem/Dcm without exposing key material. | Key handling and forensic diagnosability. | QM / High | REQ-SEAT-MEM-012, REQ-SEAT-MEM-014, REQ-SEAT-OCC-009, REQ-SEAT-OCC-012 | NVM inspection / HIL rejected-write log | SCN-SEAT-MEM-009, SCN-SEAT-OCC-007 |

## 3. Level chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-SEAT-001 | Vehicle-level seat positioning, memory, comfort and advisory occupancy behaviour with safe state on fault across all four SWCs. | REQ-BODY-SEAT-001 to REQ-BODY-SEAT-025 | Vehicle test / HIL |
| SYS.1 | SYS1-SEAT-003 | Vehicle-level advisory occupancy and buckle status for belt reminder and restraint-gateway fallback. | REQ-BODY-SEAT-009, REQ-BODY-SEAT-024, REQ-SEAT-OCC-013 | HIL latency / Boundary inspection |
| SYS.2 | SYS2-SEAT-001 | Allocate function to `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`, platform BSW and HWE; define LIN/CAN FD boundary and automatic-motion inhibits. | REQ-BODY-SEAT-001 to REQ-BODY-SEAT-025; REQ-BODY-SYS-020 | HIL restbus / Trace inspection |
| HWE | HWE-SEAT-002 | H-bridge per axis with current sense and Hall capture; heater high-sides with NTC; pressure sensor and buckle IO; LIN transceiver and SBC. | IF-SEAT-POS-004, IF-SEAT-POS-005, IF-SEAT-HVAC-003, IF-SEAT-OCC-001 | Bench IO and motor/thermal tests |
| SWE.1 | SWE1-SEAT-001 | Software requirements and SSR for debounce, Hall/anti-pinch, CRC/A-B recall, closed-loop thermal cut-off and occupancy plausibility. | REQ-SEAT-POS-001 to REQ-SEAT-POS-018; REQ-SEAT-MEM-001 to REQ-SEAT-MEM-014; REQ-SEAT-HVAC-001 to REQ-SEAT-HVAC-014; REQ-SEAT-OCC-001 to REQ-SEAT-OCC-014 | SIL / Inspection |
| SWE.2 | SWE2-SEAT-001 | AUTOSAR Classic RTE/VFB port map and task schedule connecting the four SWCs to BSW CDD drivers. | SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-HVAC, SWC-SEAT-OCC; architecture.md Section 4 | Integration test / Timing analysis |
| SWE.3 | SWE3-SEAT-001 | Module contracts: `SeatPos_Ctrl`, `SeatMem_Record`, `SeatHvac_Thermal`, `SeatOcc_Classify` with static data, bounded loops and state machines. | ALG-SEAT-001, ALG-SEAT-003, ALG-SEAT-006, ALG-SEAT-007 | Unit test / Design inspection |
| SWE.4 | SWE4-SEAT-002 | MISRA C:2025 guards: CRC-32/sequence and undervoltage before recall, plausibility before class reporting, thermal cut-off latch, Dem reporting. | ALG-SEAT-002, ALG-SEAT-003, ALG-SEAT-006, ALG-SEAT-007 | Static analysis / SIL fault injection |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | SF-SEAT-001 | Safety Goal SG-SEAT-01: prevent unintended or obstructed seat motion and heater burn; advisory occupancy boundary. | ASIL B (illustrative) | REQ-BODY-SEAT-003, REQ-BODY-SEAT-007, REQ-BODY-SEAT-009, REQ-BODY-SEAT-016, REQ-BODY-SEAT-019 | HARA / FTA / Vehicle test |
| SYS.1 | SF-SEAT-003 | Safety Goal SG-SEAT-02: prevent heater over-temperature and burn with independent hardware thermostat backup. | ASIL B; FTTI <= 1 s (illustrative) | REQ-BODY-SEAT-007, REQ-BODY-SEAT-019, REQ-SEAT-HVAC-005 | Bench thermal / HIL |
| SYS.2 | SF-SEAT-002 | TSR-SEAT-01/02: hardware disable gate, CRC/inhibit rules, independent thermostat, safe-state latch and FFI boundary. | ASIL B; FTTI <= 100 ms motion / <= 1 s heater (illustrative) | REQ-BODY-SEAT-010, REQ-BODY-SEAT-015, REQ-BODY-SEAT-016, REQ-BODY-SEAT-019 | HIL fault injection / FFI analysis |
| HWE | HWE-SEAT-003 | Hardware current limit, safe enable park on reset, independent heater thermostat/fuse and SBC watchdog/supply monitor. | ASIL B (illustrative) | REQ-SEAT-POS-007, REQ-SEAT-POS-016, REQ-SEAT-HVAC-008, REQ-BODY-SYS-027 | Bench fault injection / FMEA |
| SWE.1 | SF-SEAT-004 | SSR: E2E counter/checksum, NVM CRC-32/sequence, Hall/NTC/pressure plausibility, thermal model and dual-inverted enable. | ASIL B / ASIL A (illustrative) | REQ-SEAT-POS-014, REQ-SEAT-MEM-004, REQ-SEAT-HVAC-007, REQ-SEAT-OCC-006, REQ-SEAT-OCC-014 | SIL fault injection |
| SWE.2 | SWE2-SEAT-002 | Task/WCET separation keeps 10 ms motion stop path independent of 100 ms NVM and diagnostic slices; WdgM supervises tasks. | ASIL B (illustrative) | architecture.md Section 4; REQ-SEAT-POS-016, REQ-SEAT-MEM-003 | Timing analysis / HIL reset test |
| SWE.3 | SF-SEAT-005 | Module safety mechanisms: valid-copy selection, anti-pinch state, thermal latch, UNKNOWN/INVALID classification and bounded error codes. | ASIL B / ASIL A (illustrative) | REQ-SEAT-MEM-004, REQ-SEAT-POS-009, REQ-SEAT-HVAC-005, REQ-SEAT-OCC-007 | Unit fault injection |
| SWE.4 | SWE4-SEAT-003 | Defensive code guards: CRC/counter/range checks before actuation, undervoltage gate, boolean conditions, static storage, Dem failure report. | ASIL B / ASIL A (illustrative) | REQ-SEAT-MEM-002, REQ-SEAT-HVAC-005, REQ-SEAT-OCC-014 | Static analysis / MC/DC unit test (illustrative) |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | NFR-SEAT-001 | Vehicle reaction budgets (illustrative): 100 ms motion stop, 1 s heater cut-off, 100 ms occupancy advisory fault reporting. | REQ-BODY-SEAT-003, REQ-BODY-SEAT-007, REQ-BODY-SEAT-009, REQ-BODY-SEAT-010 | HIL timing measurement |
| SYS.1 | NFR-SEAT-004 | Vehicle startup and sleep budgets (illustrative): boot NVM CRC <= 50 ms, first LIN status <= 100 ms, sleep <= 100 uA. | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-005, REQ-SEAT-OCC-011 | Bench sleep-current / HIL wake |
| SYS.2 | IF-SEAT-001 | LIN 2.2A frames/counters/timeouts to BCM, CAN FD via BCM, UDSonLIN diagnostics, sleep <= 100 uA (illustrative). | REQ-BODY-SEAT-010, REQ-BODY-SEAT-025, REQ-BODY-SYS-020, REQ-BODY-SYS-005 | Restbus HIL / Bench supply |
| HWE | HWE-SEAT-001 | 9-16 V supply window, SBC monitor, Hall/NTC/pressure ADC front ends and LIN/CAN FD physical interfaces. | IF-SEAT-POS-006, IF-SEAT-HVAC-003, IF-SEAT-OCC-001, IF-SEAT-POS-002 | Bench supply sweep / Schematic inspection |
| SWE.1 | IF-SEAT-004 | UDS session/security/stationary interlock for 0x2E/0x2F/0x31, Dem event IDs and snapshot content. | REQ-SEAT-POS-017, REQ-SEAT-MEM-012, REQ-SEAT-HVAC-014, REQ-SEAT-OCC-009 | HIL UDS matrix |
| SWE.2 | SWE2-SEAT-001 | RTE/VFB ports, task periods (5/10/20/50/100 ms) and WCET budgets (illustrative). | architecture.md Sections 3-4; REQ-SEAT-POS-015, REQ-SEAT-MEM-006, REQ-SEAT-OCC-010 | Timing analysis / Integration test |
| SWE.3 | NFR-SEAT-003 | Static RAM buffers (~2 x 600 B A/B copies illustrative), bounded loops and asynchronous NVM slice. | architecture.md Section 5; REQ-SEAT-MEM-003 | RAM/stack measurement / Design inspection |
| SWE.4 | NFR-SEAT-005 | Static allocation, explicit initialization, bounded CRC and filter loops, Dem failure and healing counters. | REQ-SEAT-POS-018, REQ-SEAT-MEM-014, REQ-SEAT-HVAC-013, REQ-SEAT-OCC-012 | Static analysis / Unit test |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | DOM-SEAT-001 | Vehicle/domain feature intent, body network boundary, regulatory context and power/diagnostic policy. | REQ-BODY-SEAT-001, REQ-BODY-SEAT-009, REQ-BODY-SEAT-025, REQ-BODY-SYS-005 | Inspection |
| DOM | DOM-SEAT-002 | LIN sub-bus behind BCM and CAN FD body backbone with gateway trust boundary and UDSonLIN diagnostics. | REQ-BODY-SEAT-009, REQ-BODY-SEAT-010, REQ-BODY-SEAT-025, REQ-BODY-SYS-020 | Architecture inspection |
| SYS.1 | SYS1-SEAT-002 | Vehicle safety goals and safe state on undervoltage, LIN loss, obstacle, over-temperature and occupancy fault. | REQ-BODY-SEAT-003, REQ-BODY-SEAT-007, REQ-BODY-SEAT-010 | HARA / HIL |
| SYS.2 | SYS2-SEAT-002 | Allocation to HWE sensors/actuators, four SWCs, RTE and BSW with FTTI and disable gates. | REQ-BODY-SEAT-015, REQ-BODY-SEAT-019; architecture.md Section 2 | Architecture inspection / HIL |
| HWE.1 | HWE-SEAT-001 | SBC/PMIC, 9-16 V supply protection, KL30 sense, watchdog and sleep-current budget (illustrative). | REQ-BODY-SYS-005, REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-SEAT-POS-013 | Bench supply/EMC test |
| HWE.2 | HWE-SEAT-002 | H-bridge motor drivers with current sense, Hall capture, heater high-sides with NTC, fan/pump/lumbar drivers, pressure/buckle sensor front ends and LIN transceiver. | IF-SEAT-POS-004, IF-SEAT-POS-005, IF-SEAT-HVAC-003, IF-SEAT-OCC-001, IF-SEAT-OCC-002 | Bench load/sensor test |
| HWE.3 | HWE-SEAT-006 | Hardware safety mechanisms: safe enable park on reset, hardware current limit, independent heater thermostat/fuse, NVM write inhibit under low voltage and UN R10 EMC. | REQ-SEAT-POS-016, REQ-SEAT-HVAC-008, REQ-SEAT-MEM-003 | FMEA / Bench fault injection |

### Per-SWC Explicit Level Chains (SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

#### SWC-SEAT-POS (Motion, Hall Feedback, Anti-Pinch, Lumbar) - CH-ECU-SEAT-101

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-SEAT-101 | Prevent unintended or obstructed powered seat motion while enabling manual multi-axis and lumbar adjustment. | REQ-BODY-SEAT-001, REQ-BODY-SEAT-002, REQ-BODY-SEAT-003, REQ-BODY-SEAT-011, REQ-BODY-SEAT-015, REQ-BODY-SEAT-016, REQ-BODY-SEAT-022 | HIL / Vehicle obstacle test |
| SYS.2 | SYS2-SEAT-101 | Allocate motion path to `SWC-SEAT-POS` plus H-bridge/Hall HWE; TSR stop <= 100 ms (illustrative) on current, Hall or LIN fault. | REQ-SEAT-POS-003 to REQ-SEAT-POS-011, REQ-SEAT-POS-014, REQ-SEAT-POS-016; REQ-BODY-SYS-027 | HIL fault injection |
| HWE | HWE-SEAT-101 | Per-axis 12 V H-bridge with PWM, hardware current limit, current ADC, Hall pulse timer capture and hardware-safe direction/enable park on reset. | IF-SEAT-POS-001, IF-SEAT-POS-004, IF-SEAT-POS-005, IF-SEAT-POS-006 | Bench waveform/current test |
| SWE.1 | SWE1-SEAT-101 | Debounce and arbitration, signed Hall counting, learned limit enforcement, stall/anti-pinch current-plus-pulse criterion, LIN and supply supervision, DTC snapshot. | REQ-SEAT-POS-001 to REQ-SEAT-POS-018 | SIL / HIL |
| SWE.2 | SWE2-SEAT-101 | RTE ports `IF-SEAT-POS-001` to `-009`; Hall ISR < 20 us, 5 ms switch scan, 10 ms <= 1.5 ms motor task (illustrative). | SWC-SEAT-POS; architecture.md Section 4 | Timing analysis / Integration test |
| SWE.3 | SWE3-SEAT-101 | `SeatPos_Ctrl` runnable, per-axis static state struct, manual/auto/reversing/blocked state machine, bounded axis loop and error codes `E_OK`, `E_NOT_OK`, `E_POS_FAULT`. | REQ-SEAT-POS-009, REQ-SEAT-POS-015, REQ-SEAT-POS-016 | Unit test / Design inspection |
| SWE.4 | SWE4-SEAT-101 | Static arrays, explicit initialization, dual-inverted direction/enable storage, boolean controlling expressions, non-blocking stop before Dem report. | REQ-SEAT-POS-003, REQ-SEAT-POS-016, REQ-SEAT-POS-018 | MISRA static analysis / SIL |

#### SWC-SEAT-MEM (Memory Store, CRC/A-B NVM, Recall, Easy Entry/Exit) - CH-ECU-SEAT-102

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-SEAT-201 | Preserve seat memory profiles with integrity protection and permit automatic positioning only when stationary and safe. | REQ-BODY-SEAT-004, REQ-BODY-SEAT-005, REQ-BODY-SEAT-012, REQ-BODY-SEAT-013, REQ-BODY-SEAT-014, REQ-BODY-SEAT-017, REQ-BODY-SEAT-023 | HIL / Bench power-cut |
| SYS.2 | SYS2-SEAT-201 | Allocate memory/recall to `SWC-SEAT-MEM` plus NvM/EEPROM; A/B copies with CRC-32, sequence, variant and abort path to POS. | REQ-SEAT-MEM-001 to REQ-SEAT-MEM-014; REQ-BODY-SYS-006 | HIL NVM corruption |
| HWE | HWE-SEAT-201 | NVM/EEPROM device with read/write job status, KL30 supply monitor and hardware write inhibit below the operating window (illustrative). | IF-SEAT-MEM-006, IF-SEAT-MEM-008; REQ-BODY-SYS-006 | Bench NVM power-loss test |
| SWE.1 | SWE1-SEAT-201 | Boot/read CRC and sequence validation, set-slot handshake, recall preconditions, anti-clash/safe-position check, cancel matrix and Dem DTCs. | REQ-SEAT-MEM-002, REQ-SEAT-MEM-003, REQ-SEAT-MEM-004, REQ-SEAT-MEM-005, REQ-SEAT-MEM-007, REQ-SEAT-MEM-010, REQ-SEAT-MEM-014 | SIL / HIL |
| SWE.2 | SWE2-SEAT-201 | RTE ports `IF-SEAT-MEM-001` to `-008`; `TargetMoveReq` to POS, `AxisStateFeedback` from POS, asynchronous NVM slice <= 2 ms (illustrative). | SWC-SEAT-MEM, SWC-SEAT-POS; IF-SEAT-MEM-005, IF-SEAT-POS-007 | Integration test |
| SWE.3 | SWE3-SEAT-201 | `SeatMem_Record` runnable, static A/B buffers (~600 B each illustrative), active-copy pointer, CRC-32 bitwise routine, `E_MEM_CRC_FAIL`, `E_MEM_UV`, `E_MEM_BUSY`. | REQ-SEAT-MEM-002, REQ-SEAT-MEM-003, REQ-SEAT-MEM-004 | Unit test / Design inspection |
| SWE.4 | SWE4-SEAT-201 | Gate `TargetMoveReq` on CRC/sequence/range and supply above undervoltage threshold; report `B1B11-49` / `B1B10-49` (illustrative) and body-level illustrative `B1E50-49` when an undervoltage event also invalidates advisory occupant detection. | REQ-SEAT-MEM-002, REQ-SEAT-MEM-004, REQ-SEAT-POS-013, REQ-BODY-SEAT-009 | Static analysis / SIL brown-out and bit-flip test |

#### SWC-SEAT-HVAC (Heating, Thermal Cut-Off, Ventilation, Massage) - CH-ECU-SEAT-103

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-SEAT-301 | Provide closed-loop seat heating and comfort actuators while preventing heater over-temperature and burn. | REQ-BODY-SEAT-006, REQ-BODY-SEAT-007, REQ-BODY-SEAT-008, REQ-BODY-SEAT-018, REQ-BODY-SEAT-019, REQ-BODY-SEAT-020, REQ-BODY-SEAT-021 | Bench thermal chamber / HIL |
| SYS.2 | SYS2-SEAT-302 | Allocate heating/comfort to `SWC-SEAT-HVAC`, heater high-side drivers, NTC front end and independent thermostat; TSR cut-off <= 1 s (illustrative). | REQ-SEAT-HVAC-002 to REQ-SEAT-HVAC-008; REQ-BODY-SEAT-019 | HIL thermal fault injection |
| HWE | HWE-SEAT-301 | Heater high-side PWM with current feedback, NTC divider with open/short bias, fan/pump/lumbar drivers and independent bimetal thermostat/fuse. | IF-SEAT-HVAC-003, IF-SEAT-HVAC-004, IF-SEAT-HVAC-005, IF-SEAT-HVAC-007 | Bench stuck-on/open/short test |
| SWE.1 | SWE1-SEAT-301 | Closed-loop duty control, soft-start, NTC window check, absolute and rate-of-rise cut-off, thermal model plausibility and comfort interlock. | REQ-SEAT-HVAC-001 to REQ-SEAT-HVAC-014; REQ-SEAT-OCC-010 | SIL / Bench thermal |
| SWE.2 | SWE2-SEAT-301 | RTE ports `IF-SEAT-HVAC-001` to `-010` and `IF-SEAT-OCC-008`; 10 ms ADC sample, 20 ms thermal task <= 1 ms (illustrative). | SWC-SEAT-HVAC, SWC-SEAT-OCC; architecture.md Section 4 | Timing analysis / Integration test |
| SWE.3 | SWE3-SEAT-301 | `SeatHvac_Thermal` runnable, static per-zone thermal struct, `HeaterOff`/`Heating`/`Derate`/`ThermalLatched` state machine, `E_HVAC_NTC_FAULT`, `E_HVAC_CUT_OFF`. | REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-006, REQ-SEAT-HVAC-007 | Unit test / Design inspection |
| SWE.4 | SWE4-SEAT-301 | Fixed-point bounded thermal model, NTC window/rate/model guard, latch off plus hardware cutoff request and Dem `B1B24-29`/`B1B27-11` (illustrative). | REQ-SEAT-HVAC-005, REQ-SEAT-HVAC-006, REQ-SEAT-HVAC-008 | SIL thermal ramp / MISRA check |

#### SWC-SEAT-OCC (Advisory Occupant Classification and Buckle Interface) - CH-ECU-SEAT-104

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-SEAT-401 | Report advisory front-passenger occupancy, buckle and validity status for belt reminder and restraint-gateway fallback, with no restraint command authority. | REQ-BODY-SEAT-009, REQ-BODY-SEAT-024, REQ-SEAT-OCC-013 | HIL status latency / Boundary inspection |
| SYS.2 | SYS2-SEAT-401 | Allocate occupant path to `SWC-SEAT-OCC`, pressure/buckle HWE and LIN status via BCM to restraint gateway (assumption for non-certified OCS scope). | REQ-SEAT-OCC-001 to REQ-SEAT-OCC-014; REQ-BODY-SYS-020 | Architecture inspection / HIL |
| HWE | HWE-SEAT-401 | Pressure sensor excitation with supply monitor, differential/ratiometric ADC, sensor temperature sense and buckle switch diagnostic bias. | IF-SEAT-OCC-001, IF-SEAT-OCC-002; REQ-BODY-SYS-005 | Bench sensor/buckle sweep |
| SWE.1 | SWE1-SEAT-401 | Temperature-compensated classification with hysteresis, sensor/stuck/buckle cross-plausibility, UNKNOWN/INVALID fail-safe, calibration CRC and anti-replay. | REQ-SEAT-OCC-001 to REQ-SEAT-OCC-014 | SIL plausibility matrix / HIL |
| SWE.2 | SWE2-SEAT-401 | RTE ports `IF-SEAT-OCC-001` to `-008`; 20 ms sample / 100 ms report (illustrative), `OccupancyComfortStatus` to HVAC. | SWC-SEAT-OCC, SWC-SEAT-HVAC; IF-SEAT-OCC-008 | Integration test |
| SWE.3 | SWE3-SEAT-401 | `SeatOcc_Classify` runnable, static calibration and hysteresis struct, bounded debounce counters, `E_OCC_UNCERTAIN`, `E_OCC_CALIB_FAIL`, `E_OCC_COM_FAIL`. | REQ-SEAT-OCC-006, REQ-SEAT-OCC-007, REQ-SEAT-OCC-009 | Unit test / Design inspection |
| SWE.4 | SWE4-SEAT-401 | Rolling counter/checksum, ADC window, stuck-signal and buckle/empty mismatch guards forcing UNKNOWN/INVALID, Dem `B1B32-29` / illustrative `B1E50-49`, never issuing restraint commands. | REQ-SEAT-OCC-006, REQ-SEAT-OCC-007, REQ-SEAT-OCC-014, REQ-BODY-SEAT-009 | Static analysis / SIL replay and plausibility test |

## Vehicle-to-Stack Context Diagram

CH-ECU-SEAT-001, DOM-SEAT-001, DOM-SEAT-002 and SYS1-SEAT-001 anchor the context from driver/vehicle intent down to SWE.4 guards: the driver and BCM gateway interact with ECU-BODY-SEAT over LIN and the CAN FD body backbone; the ECU hosts HWE, AUTOSAR RTE and the four SWCs, whose runnables call module-level and code-level safety constructs.

```mermaid
flowchart TD
    DRV["Driver / Vehicle"] --> BCM["BCM / Body Domain Gateway"]
    BCM --> CANFD["CAN FD Body Backbone"]
    CANFD --> BCM
    BCM --> LIN["LIN Sub-bus ISO 17987"]
    LIN --> ECU["ECU-BODY-SEAT / SBC and MCU HWE"]
    ECU --> RTE["AUTOSAR Classic RTE / VFB"]
    RTE --> SWCS["SWC-SEAT-POS / MEM / HVAC / OCC"]
    SWCS --> MOD["SWE.3 Module Runnables"]
    MOD --> CODE["SWE.4 MISRA C:2025 Guards"]
    CODE --> DEM["Dem / Dcm Diagnostics"]
    CODE --> SAFE["Safe-state Hardware Disable Path"]
```

## System Architecture Diagram

CH-ECU-SEAT-002, SYS2-SEAT-001, SYS2-SEAT-003 and HWE-SEAT-001 to HWE-SEAT-006 define the ECU boundaries: local switches, Hall pulse trains, NTC and pressure ADC inputs, buckle DIO and KL30 feed the SBC/MCU; H-bridge motor drivers, heater high-sides, fan/pump/lumbar drivers and the LIN transceiver terminate the outputs; the independent thermostat/fuse and hardware enable gate form the safe-state path; CAN FD reaches the restraint gateway only through the BCM.

```mermaid
flowchart LR
    subgraph VEH["Vehicle and Networks"]
        SW["Local Seat and Memory Switches"]
        BCM["BCM / Body Gateway"]
        CANFD["CAN FD Backbone ISO 11898-1"]
        RSTR["Restraint Gateway"]
        LINBUS["LIN Bus ISO 17987"]
    end
    subgraph SEN["Sensors"]
        HALL["Per-axis Hall Pulse Sensors"]
        NTC["Cushion and Backrest NTC"]
        OCCS["Occupant Pressure Sensor"]
        BUCK["Buckle Switch"]
    end
    subgraph ECU["ECU-BODY-SEAT HWE"]
        SBC["SBC / PMIC and KL30 Sense"]
        MCU["MCU / ADC / Timer"]
        HBR["H-bridge Motor Drivers"]
        HTR["Heater High-side Drivers"]
        FAN["Fan Pump and Lumbar Drivers"]
        LINTR["LIN Transceiver"]
        SAFEG["Hardware Enable Gate and Watchdog"]
        THERM["Independent Thermostat and Fuse"]
    end
    subgraph ACT["Actuators"]
        MOT["Position Lumbar Motors"]
        MAT["Cushion and Backrest Heater Mats"]
        FANS["Ventilation Fans and Massage Pump"]
    end
    SW --> MCU
    HALL --> MCU
    NTC --> MCU
    OCCS --> MCU
    BUCK --> MCU
    SBC --> MCU
    SBC --> SAFEG
    MCU --> HBR
    MCU --> HTR
    MCU --> FAN
    MCU --> LINTR
    LINTR --> LINBUS
    LINBUS --> BCM
    BCM <--> CANFD
    CANFD --> RSTR
    SAFEG --> HBR
    SAFEG --> HTR
    THERM --> MAT
    HBR --> MOT
    HTR --> MAT
    FAN --> FANS
    MCU -->|"undervoltage or fault request"| SAFEG
```

## Functional and Algorithmic Flow Diagram

ALG-SEAT-001 to ALG-SEAT-008 and SF-SEAT-001 to SF-SEAT-005 drive the decision gates: E2E and rolling-counter validation, supply undervoltage inhibit, NVM CRC/sequence/range selection, recall preconditions and anti-clash, Hall/anti-pinch stop-reverse, heater absolute/rate/model/NTC cut-off, and occupant plausibility with UNKNOWN/INVALID fallback plus Dem reporting.

```mermaid
flowchart TD
    START["Input: switches LIN frames ADC"] --> E2E{"E2E counter and checksum valid"}
    E2E -->|"no"| REJECT["Reject command and Dem fault"]
    E2E -->|"yes"| UV{"KL30 above undervoltage stop"}
    UV -->|"no"| SAFE["All outputs off, no NVM write, no recall"]
    UV -->|"yes"| BRANCH{"Command class"}
    BRANCH -->|"memory recall"| CRC{"NVM CRC sequence variant and range valid"}
    CRC -->|"no"| RECFAIL["Use valid copy or Recovery, B1B11-49"]
    CRC -->|"yes"| PRE{"Stationary Park and no anti-clash"}
    PRE -->|"no"| INHIBIT["Inhibit recall and report status"]
    PRE -->|"yes"| MOVE["Hand off TargetMoveReq to POS"]
    MOVE --> PINCH{"Current rise and Hall slowdown"}
    PINCH -->|"yes"| REV["Stop within 100 ms, reverse, Dem fault"]
    PINCH -->|"no"| DONE["Target reached and persist position"]
    BRANCH -->|"heater active"| NTC{"NTC window absolute limit rate and model"}
    NTC -->|"fault"| CUT["Thermal cut-off latch, hardware off, Dem fault"]
    NTC -->|"valid"| PWM["Closed-loop PWM with supply compensation"]
    BRANCH -->|"occupancy"| PLAUS{"ADC window stuck and buckle plausibility"}
    PLAUS -->|"uncertain"| UNK["UNKNOWN INVALID status, B1B32-29 or B1E50-49"]
    PLAUS -->|"valid"| CLASS["Hysteresis class and advisory status"]
    SAFE --> DEM["Dem event and snapshot"]
    REJECT --> DEM
    RECFAIL --> DEM
    REV --> DEM
    CUT --> DEM
    UNK --> DEM
```

## Interaction Sequence Diagram

The sequence below covers CH-ECU-SEAT-104, IF-SEAT-001, IF-SEAT-003 and ALG-SEAT-003/ALG-SEAT-004: a seat memory recall triggered while stationary in Park, including NVM CRC/sequence validation, target handoff, anti-pinch fault injection and recovery, undervoltage handling and body-level illustrative `B1E50-49` reporting when the advisory occupant-detection path is invalidated.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant BCM as BCM Gateway
    participant LIN as LIN Bus
    participant ECU as ECU-BODY-SEAT
    participant MEM as SWC-SEAT-MEM
    participant POS as SWC-SEAT-POS
    participant OCC as SWC-SEAT-OCC
    participant DEM as Dem
    participant TST as Tester
    DRV->>BCM: Press memory recall slot 1
    BCM->>LIN: VehState speed 0 Park and MemCmd recall slot 1
    LIN->>ECU: Validate counter and checksum
    ECU->>MEM: Rte_Read VehState and MemCmd
    MEM->>MEM: Check NVM copy A and B CRC-32 sequence variant and ranges
    alt CRC or sequence invalid
        MEM->>DEM: Report B1B11-49 illustrative with snapshot
        MEM->>BCM: MemStatus recall rejected
    else Valid record and stationary
        MEM->>POS: TargetMoveReq target vector and request ID
        POS->>POS: Debounce and check learned limits and KL30 above 9 V illustrative
        POS->>ECU: Enable H-bridge PWM and count Hall pulses
        POS-->>MEM: AxisStateFeedback moving and target reached
        opt Fault injection obstacle or Hall loss
            POS->>POS: Stop within 100 ms and reverse up to 20 mm illustrative
            POS->>DEM: Report B1B02-31 or B1B04-87 illustrative
            POS-->>MEM: AxisStateFeedback blocked
            MEM->>BCM: MemStatus recall cancelled
        end
        MEM->>BCM: MemStatus recall complete
    end
    OCC->>BCM: OccupancyStatus class validity counter checksum
    BCM->>LIN: OccCtrl power mode
    alt Occupant plausibility uncertain or undervoltage affects OCS path
        OCC->>OCC: Force UNKNOWN INVALID
        OCC->>DEM: Report B1B32-29 and body illustrative B1E50-49
        OCC->>BCM: OccupancyStatus UNKNOWN validity false
    end
    TST->>ECU: UDS 0x19 read DTC and snapshot
    ECU-->>TST: DTC snapshot positions current NTC pressure supply
    TST->>ECU: UDS 0x27 then 0x2E protected calibration write
    ECU-->>TST: Positive response after security and stationary check
```

## SWC and Software Architecture Diagram

SWE2-SEAT-001 and SWE2-SEAT-002 allocate all four application SWCs over the AUTOSAR Classic RTE/VFB with BSW services (Com/LinIf/LinSM, Dem/Dcm, NvM, WdgM, IoHwAb) and MCAL drivers. Adaptive AUTOSAR and SOME/IP are not used on this statically configured real-time ECU (assumption).

```mermaid
flowchart TD
    subgraph APP["AUTOSAR Classic Application SWCs"]
        POS["SWC-SEAT-POS: SeatPos_Ctrl"]
        MEM["SWC-SEAT-MEM: SeatMem_Record"]
        HVAC["SWC-SEAT-HVAC: SeatHvac_Thermal"]
        OCC["SWC-SEAT-OCC: SeatOcc_Classify"]
    end
    subgraph RTE_LAYER["RTE / VFB"]
        RTE["RTE Ports and Sender-Receiver Interfaces"]
        POS -->|"AxisStateFeedback"| MEM
        MEM -->|"TargetMoveReq"| POS
        OCC -->|"OccupancyComfortStatus"| HVAC
        POS --> RTE
        MEM --> RTE
        HVAC --> RTE
        OCC --> RTE
    end
    subgraph BSW["BSW Services"]
        COM["LinIf / LinSM / Com / PduR"]
        DIAG["Dcm / Dem"]
        NVM["NvM / Eep"]
        WDG["WdgM / WdgIf"]
        IO["IoHwAb"]
        OS["OS / EcuM"]
    end
    subgraph MCAL["MCAL and Complex Drivers"]
        MCALIO["Dio / Adc / Pwm / Gpt / Lin"]
        CDD["Hall Capture and Driver CDD"]
    end
    RTE --> COM
    RTE --> DIAG
    RTE --> NVM
    RTE --> WDG
    RTE --> IO
    RTE --> OS
    COM --> MCALIO
    IO --> MCALIO
    DIAG --> MCALIO
    NVM --> MCALIO
    WDG --> MCALIO
    OS --> MCALIO
    MCALIO --> CDD
```

## State Flow and State Machine

SWE3-SEAT-001, SWE3-SEAT-002, ALG-SEAT-003, ALG-SEAT-006 and ALG-SEAT-007 define the ECU-level operational, degraded and safe states with plain-word guard labels.

```mermaid
stateDiagram-v2
    [*] --> BootValidate
    BootValidate --> Standby: NVM CRC and self test pass
    BootValidate --> Recovery: both NVM copies invalid
    BootValidate --> SafeState: watchdog or hardware fault
    Standby --> ManualMove: debounced local or LIN jog
    Standby --> RecallSequence: Park zero speed and valid CRC
    Standby --> HeatingActive: valid heat request and NTC valid
    Standby --> Sleep: ignition off and no activity
    ManualMove --> Standby: switch released
    ManualMove --> SafeState: overcurrent Hall loss or undervoltage
    RecallSequence --> Standby: target reached and position persisted
    RecallSequence --> ObstructedReversing: current rise and Hall slowdown
    RecallSequence --> SafeState: LIN loss undervoltage or manual cancel
    ObstructedReversing --> Standby: reverse done and blocked direction
    HeatingActive --> Derating: temperature near level limit
    Derating --> HeatingActive: temperature recovered
    HeatingActive --> ThermalLatched: overtemp NTC fault or runaway
    Derating --> ThermalLatched: rate of rise or model mismatch
    ThermalLatched --> Standby: cooled down and new request
    Standby --> OccupancyInvalid: pressure buckle or plausibility fault
    OccupancyInvalid --> Standby: three good cycles and valid calibration
    Recovery --> Standby: secured restore and normalisation pass
    Recovery --> SafeState: NVM device failure
    SafeState --> BootValidate: reset and self test pass
    Sleep --> BootValidate: LIN or local wake
    SafeState --> Sleep: sleep entry with outputs off
```

## Module Design and Code-Level Design

**SWE.3 module contract (CH-ECU-SEAT-004, illustrative values):**

| Module / Runnable | Task and period | RTE ports | Static internal data | Error handling and return codes | WCET / RAM (illustrative) |
|---|---|---|---|---|---|
| `SeatPos_Ctrl` / `SeatPos_Main` | Motor control, 10 ms (Hall ISR event) | `Rte_Read_SeatSw`, `Rte_Read_SeatPosCmd`, `Rte_Read_Kl30Voltage`, `Rte_Read_AxisStateFeedback`, `Rte_Write_AxisStateFeedback`, `Rte_Write_SeatPosStatus`, `Rte_Call_Dem_SetEventStatus` | `SeatPos_AxisType[SEAT_AXIS_COUNT]`: signed Hall count, learned min/max, direction, target, filtered current, anti-pinch timers, dual-inverted enable byte and complement | `E_OK`, `E_POS_FAULT`, `E_POS_TIMEOUT`, `E_POS_UV`; stop axis, park enable pins, report `B1B01`-`B1B05` | <= 1.5 ms / ~400 B |
| `SeatMem_Record` / `SeatMem_Main` | Recall supervision 10 ms; NVM slice 100 ms | `Rte_Read_VehState`, `Rte_Read_MemCmd`, `Rte_Read_AxisStateFeedback`, `Rte_Write_TargetMoveReq`, `Rte_Write_MemStatus`, `Rte_Call_NvM_ReadBlock`, `Rte_Call_NvM_WriteBlock`, `Rte_Call_Dem_SetEventStatus` | `SeatMem_RecordType` A/B buffers (~600 B each), active-copy index, sequence, CRC-32, variant, set-slot window, abort flag | `E_OK`, `E_MEM_CRC_FAIL`, `E_MEM_UV`, `E_MEM_BUSY`, `E_MEM_INHIBIT`; fall back to valid copy or `Recovery`, report `B1B10`-`B1B12` | <= 0.5 ms supervision, <= 2 ms CRC slice / ~1.4 kB |
| `SeatHvac_Thermal` / `SeatHvac_Main` | Thermal control 20 ms (ADC 10 ms) | `Rte_Read_ComfortCmd`, `Rte_Read_NtcAdc`, `Rte_Read_HeaterSense`, `Rte_Read_OccupancyComfortStatus`, `Rte_Write_ComfortStatus`, `Rte_Write_HeaterPwm`, `Rte_Call_Dem_SetEventStatus` | `SeatHvac_ZoneType[SEAT_ZONE_COUNT]`: filtered NTC, modeled temperature, duty, rise-rate counters, latch flag, supply compensation | `E_OK`, `E_HVAC_NTC_FAULT`, `E_HVAC_CUT_OFF`, `E_HVAC_STUCK_ON`; latch zone off and request hardware cutoff, report `B1B20`-`B1B27` | <= 1 ms / ~300 B |
| `SeatOcc_Classify` / `SeatOcc_Main` | Sample 20 ms, report 100 ms | `Rte_Read_PressureAdc`, `Rte_Read_BuckleSw`, `Rte_Read_OccCtrl`, `Rte_Read_OccupantCalib`, `Rte_Write_OccupancyStatus`, `Rte_Write_OccupancyComfortStatus`, `Rte_Call_Dem_SetEventStatus` | Static calibration thresholds/CRC, hysteresis class, rolling counter, stuck-signal and mismatch debounce counters | `E_OK`, `E_OCC_UNCERTAIN`, `E_OCC_CALIB_FAIL`, `E_OCC_COM_FAIL`; force UNKNOWN/INVALID, report `B1B30`-`B1B35` and body illustrative `B1E50-49` | <= 1 ms / ~250 B |

**SWE.4 code-level patterns (MISRA C:2025 / CERT C - illustrative):** static allocation only, bounded loops, explicit initialization, essential-type discipline (unsigned arithmetic with `U` suffixes), explicit parentheses for operator precedence, boolean controlling expressions, dual-inverted storage for ASIL B motion enables, and Dem reporting before/after safe-state transitions. DTC alignment: `B1B11-49` (memory record CRC/sequence), `B1B10-49` (NVM device), `B1B41-16` (undervoltage platform), and `B1E50-49` (canonical illustrative body-level occupant detection circuit/implausible classification per `dtc-catalogue.md`), all **(illustrative)** and not OEM-allocated.

```c
/* SWE.4 illustrative MISRA C:2025 / CERT C patterns for ECU-BODY-SEAT.
 * No dynamic allocation, no recursion, fixed-bound loops, explicit init.
 * API names, thresholds and DTC IDs are illustrative. */
#include "Std_Types.h"
#include "Dem.h"
#include "Rte_SeatMem_Record.h"

#define SEAT_MEM_RECORD_LEN_U16      (600U)
#define SEAT_MEM_AXIS_COUNT_U8       (6U)
#define SEAT_MEM_MAGIC_U32           (0x53454154UL)
#define SEAT_CRC_POLY_U32            (0xEDB88320UL)
#define SEAT_UV_STOP_MV_U16          (9000U)   /* illustrative */
#define SEAT_NTC_ADC_MIN_U16         (122U)    /* < 0.6 V at 5 V / 10 bit, illustrative */
#define SEAT_NTC_ADC_MAX_U16         (1023U)   /* > 5 V open, illustrative */
#define SEAT_PRESS_ADC_MIN_U16       (41U)     /* pressure sensor short window, illustrative */
#define SEAT_PRESS_ADC_MAX_U16       (980U)    /* pressure sensor open window, illustrative */
#define SEAT_HEATER_CUTOFF_DEGC_U8   (65U)     /* illustrative OEM calibration */
#define SEAT_RISE_DELTA_DEGC_U8      (2U)      /* service example, illustrative */
#define SEAT_RISE_CHECK_COUNT_U8     (4U)      /* service example, illustrative */
#define SEAT_MISMATCH_DEBOUNCE_U8    (10U)     /* illustrative */

typedef enum
{
    SEAT_CHECK_OK = 0,
    SEAT_CHECK_CRC_FAIL = 1,
    SEAT_CHECK_RANGE_FAIL = 2,
    SEAT_CHECK_UV_FAIL = 3,
    SEAT_CHECK_PLAUS_FAIL = 4,
    SEAT_CHECK_COM_FAIL = 5
} SeatCheckResultType;

typedef struct
{
    uint32 u32Magic;
    uint16 u16Seq;
    uint16 u16Variant;
    int16  ai16AxisCount[SEAT_MEM_AXIS_COUNT_U8];
    uint32 u32Crc;
} SeatMemRecordType;

static uint32 SeatMem_Crc32Update(const uint8 * const pu8Data,
                                  uint16 u16Len,
                                  uint32 u32CrcInit)
{
    uint16 u16Idx;
    uint8  u8BitIdx;
    uint32 u32Crc = u32CrcInit;

    for (u16Idx = 0U; u16Idx < u16Len; ++u16Idx)
    {
        u32Crc ^= (uint32)pu8Data[u16Idx];
        for (u8BitIdx = 0U; u8BitIdx < 8U; ++u8BitIdx)
        {
            if ((u32Crc & 1UL) != 0UL)
            {
                u32Crc = (u32Crc >> 1) ^ SEAT_CRC_POLY_U32;
            }
            else
            {
                u32Crc = u32Crc >> 1;
            }
        }
    }
    return u32Crc;
}

static SeatCheckResultType SeatMem_ValidateRecord(const SeatMemRecordType * const pRec,
                                                  uint32 u32StoredCrc,
                                                  const int16 * const pi16LearnedMin,
                                                  const int16 * const pi16LearnedMax,
                                                  uint16 u16VariantExpected)
{
    SeatCheckResultType eResult = SEAT_CHECK_OK;
    uint32 u32ComputedCrc;
    uint8 u8AxisIdx;
    boolean bRangeOk = true;

    u32ComputedCrc = SeatMem_Crc32Update((const uint8 *)pRec,
                                         (uint16)(sizeof(SeatMemRecordType) - sizeof(uint32)),
                                         0xFFFFFFFFUL);
    bRangeOk = (pRec->u32Magic == SEAT_MEM_MAGIC_U32) &&
               (pRec->u16Variant == u16VariantExpected) &&
               (u32ComputedCrc == u32StoredCrc);

    for (u8AxisIdx = 0U; u8AxisIdx < SEAT_MEM_AXIS_COUNT_U8; ++u8AxisIdx)
    {
        if ((pRec->ai16AxisCount[u8AxisIdx] < pi16LearnedMin[u8AxisIdx]) ||
            (pRec->ai16AxisCount[u8AxisIdx] > pi16LearnedMax[u8AxisIdx]))
        {
            bRangeOk = false;
        }
    }

    if (bRangeOk == false)
    {
        eResult = SEAT_CHECK_CRC_FAIL;
    }
    return eResult;
}

static boolean SeatPos_EnableIsConsistent(uint8 u8Enable, uint8 u8EnableInv)
{
    /* Dual-inverted storage for ASIL B H-bridge enable, illustrative. */
    return ((u8Enable == 0xA5U) && (u8EnableInv == 0x5AU));
}

static void SeatMem_GuardRecall(const SeatMemRecordType * const pRec,
                                uint32 u32StoredCrc,
                                uint16 u16Kl30Mv,
                                boolean bStationaryPark,
                                boolean bFeedbackFresh,
                                boolean bOccValid,
                                uint8 u8PosEnable,
                                uint8 u8PosEnableInv)
{
    SeatCheckResultType eRecCheck;
    uint8 u8Enable = 0U;
    uint8 u8EnableInv = 0xFFU;
    boolean bCanMove = false;

    (void)Dem_SetEventStatus(DEM_EVT_SEAT_MEM_CRC, DEM_EVENT_STATUS_PASSED);

    if (u16Kl30Mv < SEAT_UV_STOP_MV_U16)
    {
        bCanMove = false;
        (void)Dem_SetEventStatus(DEM_EVT_SEAT_UV, DEM_EVENT_STATUS_FAILED);
        /* UnderVoltage also invalidates advisory occupant detection path. */
        (void)Dem_SetEventStatus(DEM_EVT_OCC_DETECT_CKT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        eRecCheck = SeatMem_ValidateRecord(pRec,
                                          u32StoredCrc,
                                          &ga16LearnedMin[0],
                                          &ga16LearnedMax[0],
                                          gu16VariantExpected);
        if ((eRecCheck == SEAT_CHECK_OK) &&
            (bStationaryPark == true) &&
            (bFeedbackFresh == true) &&
            (SeatPos_EnableIsConsistent(u8PosEnable, u8PosEnableInv) == true))
        {
            bCanMove = true;
        }
        else
        {
            (void)Dem_SetEventStatus(DEM_EVT_SEAT_MEM_CRC, DEM_EVENT_STATUS_FAILED);
        }
    }

    if (bOccValid == false)
    {
        /* Body-level illustrative B1E50-49: occupant circuit / implausible class. */
        (void)Dem_SetEventStatus(DEM_EVT_OCC_DETECT_CKT, DEM_EVENT_STATUS_FAILED);
    }

    if (bCanMove == true)
    {
        u8Enable = 0xA5U;
        u8EnableInv = (uint8)(~u8Enable);
        (void)Rte_Write_TargetMoveReq(pRec->ai16AxisCount[0], u8Enable, u8EnableInv);
    }
    else
    {
        (void)Rte_Write_TargetMoveReq(0, 0U, 0xFFU);
    }
}

static boolean SeatOcc_PlausibilityGuard(uint16 u16AdcRaw,
                                         uint16 u16LastAdcRaw,
                                         boolean bBuckled,
                                         uint8 u8Class,
                                         uint8 u8MsgCounter,
                                         uint8 u8LastCounter,
                                         uint8 u8ChecksumOk,
                                         uint8 * const pu8MismatchCnt)
{
    boolean bClassValid = true;

    if ((u16AdcRaw < SEAT_PRESS_ADC_MIN_U16) ||
        (u16AdcRaw > SEAT_PRESS_ADC_MAX_U16) ||
        (u8ChecksumOk == 0U) ||
        (u8MsgCounter == u8LastCounter))
    {
        bClassValid = false;
    }
    else if ((u16AdcRaw == u16LastAdcRaw) && (u8Class != 0U))
    {
        bClassValid = false;  /* stuck pressure signal with non-empty class */
    }
    else if ((u8Class == 0U) && (bBuckled == true))
    {
        if (*pu8MismatchCnt < SEAT_MISMATCH_DEBOUNCE_U8)
        {
            (*pu8MismatchCnt)++;
        }
        if (*pu8MismatchCnt >= SEAT_MISMATCH_DEBOUNCE_U8)
        {
            bClassValid = false;  /* buckled while classified empty */
        }
    }
    else
    {
        *pu8MismatchCnt = 0U;
    }

    if (bClassValid == false)
    {
        (void)Dem_SetEventStatus(DEM_EVT_OCC_PLAUS, DEM_EVENT_STATUS_FAILED);
        (void)Dem_SetEventStatus(DEM_EVT_OCC_DETECT_CKT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        (void)Dem_SetEventStatus(DEM_EVT_OCC_PLAUS, DEM_EVENT_STATUS_PASSED);
    }
    return bClassValid;
}

static void SeatHvac_ThermalGuard(uint16 u16NtcAdc,
                                  uint8 u8MeasuredDegC,
                                  uint8 u8ModelDegC,
                                  uint8 u8RiseDegC,
                                  uint8 u8ConsecutiveRiseChecks,
                                  uint16 u16HeaterCurrentMa,
                                  boolean bPwmCommandedOff,
                                  boolean * const pbThermalLatch)
{
    boolean bNtcValid = (u16NtcAdc >= SEAT_NTC_ADC_MIN_U16) &&
                        (u16NtcAdc <= SEAT_NTC_ADC_MAX_U16);
    boolean bOverTemp = (u8MeasuredDegC >= SEAT_HEATER_CUTOFF_DEGC_U8);
    boolean bRunaway = (u8RiseDegC >= SEAT_RISE_DELTA_DEGC_U8) &&
                       (u8ConsecutiveRiseChecks >= SEAT_RISE_CHECK_COUNT_U8);
    boolean bModelMismatch = (u8MeasuredDegC > u8ModelDegC) &&
                             ((u8MeasuredDegC - u8ModelDegC) >= SEAT_RISE_DELTA_DEGC_U8);
    boolean bStuckOn = (bPwmCommandedOff == true) && (u16HeaterCurrentMa > 0U);

    if ((bNtcValid == false) || bOverTemp || bRunaway || bModelMismatch || bStuckOn)
    {
        *pbThermalLatch = true;
        (void)Rte_Write_HeaterPwm(0U);
        (void)Rte_Call_HwCutOff_Request();
        (void)Dem_SetEventStatus(DEM_EVT_HEATER_OVERTEMP, DEM_EVENT_STATUS_FAILED);
        if (bStuckOn == true)
        {
            (void)Dem_SetEventStatus(DEM_EVT_HEATER_STUCK_ON, DEM_EVENT_STATUS_FAILED);
        }
    }
    else
    {
        *pbThermalLatch = false;
        (void)Dem_SetEventStatus(DEM_EVT_HEATER_OVERTEMP, DEM_EVENT_STATUS_PASSED);
    }
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 process outcomes SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4 with bidirectional traceability; repository SWE.3/SWE.4 is a documented convention | [Automotive SPICE](https://www.automotivespice.com/) and [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 | Standard |
| ISO 26262:2018 HARA/Safety Goal/TSR/SSR chain, ASIL from HARA and ISO 26262-6 software safety mechanisms | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-26 | Standard; ASIL/FTTI values here are (illustrative) |
| AUTOSAR Classic RTE/VFB and BSW layering for statically configured body ECUs | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-26 | Standard |
| MISRA C:2025 and CERT C static-allocation, bounded-loop and essential-type guidance | [MISRA](https://www.misra.org.uk/), [SEI CERT C Coding Standard](https://www.cert.org/secure-coding/) - accessed 2026-12-26 | Standard; specific guards are (illustrative) |
| LIN 2.2A / ISO 17987 sub-bus has no native authentication; CAN FD standardized as ISO 11898-1 | [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) - accessed 2026-12-26 | Standard |
| UDS application services and UDSonLIN over LIN transport via BCM | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7](https://www.iso.org/standard/81381.html) - accessed 2026-12-26 | Standard |
| Power seat modules use LIN slave to BCM, Hall pulse counting, H-bridge drivers, NVM position retention and ASIL B critical motion | [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf), [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) - accessed 2026-12-26 | Vendor claim |
| Heater NTC example thresholds (< 0.6 V, > 5 V for > 1 s), rate-of-rise example (>= 2 degC over 4 checks between 45-70 degC) and 65 degC cut-off | [Saab 9-5 WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), [Nissan QX70 seat climate service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf), [seat-comfort.md](../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25/26 | Service example / (illustrative) |
| Independent heater thermostat/fuse example 71 W at 13.8 V with 40 degC close / 70 degC open | [Webasto CARBONTECH Installation Manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25 | Vendor claim |
| `B1E50` is a valid illustrative hex body DTC for occupant detection circuit fault / implausible classification, not an OEM allocation; memory CRC uses `B1C01` / `B1B11-49` examples | [DTC catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [Reality check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-25/26 | Verified (handbook) / (illustrative) |
| FMVSS No. 208 belt reminder; UN R155/R156 and ISO 24089 cyber/update context; ISO 21448 SOTIF | [FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html) - accessed 2026-12-26 | Standard |
| 9-16 V operating window, <= 100 uA sleep, 100 ms / 1 s FTTI, 5-200 ms debounce and timeout values, all ASIL labels and ECU DTC IDs `B1Bxx` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md) - accessed 2026-12-25/26 | (illustrative) / (assumption) pending OEM HARA and calibration |

## References

1. [Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26.
2. SPEC Kit V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26.
3. [Verified Sources](../../docs/reality-check/SOURCES.md) and [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-25/26.
4. [ECU-BODY-SEAT README](README.md), [Software Architecture](architecture.md), [Working Concept](working-concept.md), [Requirements Traceability](requirements-trace.md) - accessed 2026-12-25/26.
5. [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md), [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md) - accessed 2026-12-25/26.
6. [Seat Position, Memory and Comfort Control function page](../../book/02-domains/body/03-functions/seat-comfort.md), [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md), [DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) - accessed 2026-12-25.
7. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-26.
8. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-26.
9. [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-26.
10. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Foundation](https://www.autosar.org/standards/foundation/) - accessed 2026-12-26.
11. [MISRA](https://www.misra.org.uk/), [SEI CERT C Coding Standard](https://www.cert.org/secure-coding/) - accessed 2026-12-26.
12. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) - accessed 2026-12-26.
13. [FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208), [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-26.
14. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf), [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Webasto CARBONTECH Installation Manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), [Saab 9-5 WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), [Nissan QX70 seat climate service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf) - accessed 2026-12-25/26.

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
