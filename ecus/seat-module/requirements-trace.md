# ECU-BODY-SEAT Requirements Traceability

**ECU ID:** ECU-BODY-SEAT  
**Domain:** Body  
**Scope:** Bidirectional traceability from body-domain requirements and scenarios to ECU-BODY-SEAT SWC requirements, SWC scenarios and verification methods.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](README.md), [Software Architecture](architecture.md), [Working Concept](working-concept.md), [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md), [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md), [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [Body Traceability Overview](../../book/02-domains/body/04-requirements/traceability.md), [Seat Function Page](../../book/02-domains/body/03-functions/seat-comfort.md), [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md), [Central Traceability Matrix](../../book/04-requirements/traceability-matrix.md).

## 1. Traceability Method and Scope

Trace chains follow the handbook and playbook model:

`StR-BODY-SEAT-* / REQ-BODY-SYS-* -> REQ-BODY-SEAT-* -> REQ-SEAT-<SWC>-NNN -> SCN-SEAT-<SWC>-NNN / SCN-BODY-SEAT-* -> verification method (SIL, HIL, bench, vehicle, inspection, analysis)`

The body requirements `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-010` are owned by the [Seat Position, Memory and Comfort Control function page](../../book/02-domains/body/03-functions/seat-comfort.md); `REQ-BODY-SEAT-011` to `REQ-BODY-SEAT-025` are owned by the [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md). Body scenarios `SCN-BODY-SEAT-001` to `SCN-BODY-SEAT-005` and `SCN-BODY-SEAT-011` to `SCN-BODY-SEAT-020` are owned by those pages. Cross-cutting body requirements `REQ-BODY-SYS-*` are owned by the [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md). This file does not redefine those upstream IDs; it allocates them to ECU-BODY-SEAT SWC requirements and records the verification linkage.

**Preliminary ASIL note:** ASIL values in the SWC requirement pages are provisional targets aligned with the body pages and pending the seat HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25). Occupant classification in `SWC-SEAT-OCC` is illustrative body-level classification and **not a certified restraint OCS**; this trace does not claim a certified restraint safety case.

**ID conventions used by this ECU:**

| Entity | Pattern | Owner pages |
|---|---|---|
| SWC requirement | `REQ-SEAT-<SWC>-NNN` | This file, SWC pages, [working-concept.md](working-concept.md) |
| SWC scenario | `SCN-SEAT-<SWC>-NNN` | SWC pages section 5; this file |
| SWC use case | `UC-SEAT-<SWC>-NNN` | SWC pages section 5 |
| SWC interface | `IF-SEAT-<SWC>-NNN` | SWC pages section 2; [architecture.md](architecture.md) |

## 2. Body Requirement Allocation (REQ-BODY-SEAT-001..025)

| Body requirement | Title | Allocated SWC(s) and SWC requirements | Body scenarios | Verification / test |
|---|---|---|---|---|
| REQ-BODY-SEAT-001 | Manual multi-axis position adjustment | SWC-SEAT-POS: `REQ-SEAT-POS-001`, `-002`, `-003`, `-010`; SWC-SEAT-HVAC: `REQ-SEAT-HVAC-001` | SCN-BODY-SEAT-001 | SIL debounce/arbitration; bench switch/bounce; HIL request tests |
| REQ-BODY-SEAT-002 | Seat travel limits and soft stops | SWC-SEAT-POS: `REQ-SEAT-POS-002`, `-004`, `-005`, `-008`, `-011`; SWC-SEAT-MEM: `REQ-SEAT-MEM-002`, `-004` | SCN-BODY-SEAT-001, -002, -003 | SIL limit checks; bench end-stop learning; HIL target/limit test |
| REQ-BODY-SEAT-003 | Anti-pinch detection and reversal | SWC-SEAT-POS: `REQ-SEAT-POS-007`, `-009`, `-010`; SWC-SEAT-MEM: `REQ-SEAT-MEM-007` | SCN-BODY-SEAT-003 | HIL obstacle fixture; bench soft/rigid obstacle; vehicle test |
| REQ-BODY-SEAT-004 | Seat memory storage with integrity protection | SWC-SEAT-MEM: `REQ-SEAT-MEM-001` to `-004`, `-009`, `-013`, `-014` | SCN-BODY-SEAT-002, -012, -016 | SIL CRC/record tests; HIL NVM corruption; bench power cut |
| REQ-BODY-SEAT-005 | Automatic positioning - memory recall and easy entry/exit | SWC-SEAT-MEM: `REQ-SEAT-MEM-006`, `-007`, `-008`, `-010`; SWC-SEAT-POS: `REQ-SEAT-POS-011` | SCN-BODY-SEAT-002, -011, -015, -016 | HIL recall/easy-entry sequences; SIL inhibit/cancel tests |
| REQ-BODY-SEAT-006 | Closed-loop seat heating control | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-001`, `-002`, `-003`, `-012`, `-013` | SCN-BODY-SEAT-004, -013 | Bench thermal closed-loop test; HIL status; SIL controller test |
| REQ-BODY-SEAT-007 | Seat heating over-temperature protection and sensor plausibility | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-004` to `-008` | SCN-BODY-SEAT-004, -013, -017 | Bench thermal cut-off/NTC fault; HIL injected rate/stuck; UDS DTC test |
| REQ-BODY-SEAT-008 | Ventilation, lumbar and massage actuator control | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-009`, `-010`, `-011`; SWC-SEAT-POS: `REQ-SEAT-POS-012`; SWC-SEAT-OCC: `REQ-SEAT-OCC-010` | SCN-BODY-SEAT-001, -014 | Bench fan/pump/lumbar test; HIL stall/timeout; SIL interlock |
| REQ-BODY-SEAT-009 | Occupant classification reporting to restraint controller | SWC-SEAT-OCC: `REQ-SEAT-OCC-001`, `-003` to `-008`, `-009`, `-013`, `-014` (illustrative body-level status over LIN/BCM gateway; certified restraint OCS out of scope) | SCN-BODY-SEAT-005, -020 | Bench calibrated-load sweep; HIL fault/status timing; inspection of scope boundary |
| REQ-BODY-SEAT-010 | Network supervision, safe state and diagnostics | SWC-SEAT-POS: `REQ-SEAT-POS-013`, `-014`, `-016`, `-018`; SWC-SEAT-MEM: `REQ-SEAT-MEM-010`, `-014`; SWC-SEAT-HVAC: `REQ-SEAT-HVAC-012`, `-013`; SWC-SEAT-OCC: `REQ-SEAT-OCC-007`, `-012`, `-014` | SCN-BODY-SEAT-005, -018 | HIL LIN timeout/reset/low-voltage; UDS 0x19/0x14 snapshot/heal |
| REQ-BODY-SEAT-011 | Manual position adjustment and command-loss stop | SWC-SEAT-POS: `REQ-SEAT-POS-001`, `-003`, `-014` | SCN-BODY-SEAT-001, -018, -019 | SIL command timeout; bench switch release; HIL LIN loss |
| REQ-BODY-SEAT-012 | Memory position store | SWC-SEAT-MEM: `REQ-SEAT-MEM-001`, `-002`, `-009`, `-011` | SCN-BODY-SEAT-002, -012 | SIL set-slot window; HIL store/status; bench read-back |
| REQ-BODY-SEAT-013 | Memory recall execution and cancellation | SWC-SEAT-MEM: `REQ-SEAT-MEM-005`, `-006`, `-007`, `-011`; SWC-SEAT-POS: `REQ-SEAT-POS-011`, `-015` | SCN-BODY-SEAT-011, -015 | HIL recall; SIL cancel matrix; bench/vehicle one-touch & press-hold |
| REQ-BODY-SEAT-014 | Recall and automatic-motion inhibit | SWC-SEAT-MEM: `REQ-SEAT-MEM-005`, `-007`, `-010`; SWC-SEAT-POS: `REQ-SEAT-POS-014` | SCN-BODY-SEAT-015 | HIL moving/not-Park/state-invalid matrix |
| REQ-BODY-SEAT-015 | Position feedback and stall detection | SWC-SEAT-POS: `REQ-SEAT-POS-004`, `-006`, `-007`, `-015`, `-018`; SWC-SEAT-MEM: `REQ-SEAT-MEM-006` | SCN-BODY-SEAT-003, -016 | HIL Hall loss/noise; bench stall/short; UDS DTC snapshot |
| REQ-BODY-SEAT-016 | Anti-pinch stop and reverse | SWC-SEAT-POS: `REQ-SEAT-POS-009`, `-011`; SWC-SEAT-MEM: `REQ-SEAT-MEM-007` | SCN-BODY-SEAT-003, -016, -019 | HIL obstacle fixture; bench soft/rigid obstacle; vehicle test |
| REQ-BODY-SEAT-017 | NVM persistence and integrity | SWC-SEAT-MEM: `REQ-SEAT-MEM-002`, `-003`, `-004`, `-009`, `-013` | SCN-BODY-SEAT-012, -018 | Bench power-cut at NVM write phases; HIL corruption; SIL A/B selection |
| REQ-BODY-SEAT-018 | Closed-loop seat heating | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-002`, `-003`, `-012` | SCN-BODY-SEAT-013, -018 | Bench thermal closed-loop; supply sweep; HIL power-mode |
| REQ-BODY-SEAT-019 | Heater thermal protection and diagnostics | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-004` to `-008`, `-014` | SCN-BODY-SEAT-004, -013, -017 | Bench cut-off/NTC/current fault; HIL stuck-on; UDS DTC |
| REQ-BODY-SEAT-020 | Ventilation fan control | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-009` | SCN-BODY-SEAT-014 | Bench fan levels/stall/open load; HIL fault injection |
| REQ-BODY-SEAT-021 | Massage program execution and wear protection | SWC-SEAT-HVAC: `REQ-SEAT-HVAC-010` | SCN-BODY-SEAT-014 | Bench endurance/20 min auto-off; HIL pump stall/open load |
| REQ-BODY-SEAT-022 | Lumbar support adjustment | SWC-SEAT-POS: `REQ-SEAT-POS-012` | SCN-BODY-SEAT-001, -014 | Bench/HIL lumbar timeout and stall test |
| REQ-BODY-SEAT-023 | Easy entry and exit | SWC-SEAT-MEM: `REQ-SEAT-MEM-007`, `-008`; SWC-SEAT-POS: `REQ-SEAT-POS-011` | SCN-BODY-SEAT-015, -019 | HIL easy-entry sequence; bench cancel/restore; vehicle test |
| REQ-BODY-SEAT-024 | Occupant detection and belt buckle interface | SWC-SEAT-OCC: `REQ-SEAT-OCC-001` to `-008`, `-010`, `-011`, `-013`; SWC-SEAT-HVAC: `REQ-SEAT-HVAC-011` | SCN-BODY-SEAT-020 | Bench sensor/buckle sweep; HIL status latency/faults; SIL comfort interlock |
| REQ-BODY-SEAT-025 | Diagnostic and memory write protection | SWC-SEAT-MEM: `REQ-SEAT-MEM-012`, `-013`; SWC-SEAT-POS: `REQ-SEAT-POS-017`; SWC-SEAT-HVAC: `REQ-SEAT-HVAC-014`; SWC-SEAT-OCC: `REQ-SEAT-OCC-009`, `-014` | SCN-BODY-SEAT-020 | HIL security/session/stationary matrix; penetration test; inspection |

Cross-cutting body requirements allocated to ECU platform and SWCs: `REQ-BODY-SYS-001` to `-015`, `-020` to `-023`, `-026`, `-027`, `-029` and `-030` are supported by the platform BSW/CDD and the four SWCs as detailed in [architecture.md](architecture.md) Section 9 and the individual SWC trace tables. Key links: power/sleep/wake (`REQ-BODY-SYS-002`, `-003`, `-005`) -> `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-003`/`-009`, `REQ-SEAT-HVAC-012`, `REQ-SEAT-OCC-011`; supply (`REQ-BODY-SYS-006`, `-007`) -> `REQ-SEAT-POS-013`, `REQ-SEAT-HVAC-003`/`-012`; UDS/DTC/security (`REQ-BODY-SYS-012` to `-015`, `-020`, `-029`) -> `REQ-SEAT-POS-014`/`-017`/`-018`, `REQ-SEAT-MEM-010`/`-012`/`-014`, `REQ-SEAT-HVAC-013`/`-014`, `REQ-SEAT-OCC-007`/`-009`/`-012`/`-014`.

## 3. SWC Requirement Trace Matrix

### 3.1 SWC-SEAT-POS

| SWC requirement | Title | Body requirement(s) | SWC scenarios | Body scenarios | Verification / test |
|---|---|---|---|---|---|
| REQ-SEAT-POS-001 | Local switch scan, debounce and stuck detection | REQ-BODY-SEAT-001, -011 | SCN-SEAT-POS-001, SCN-SEAT-POS-008 | SCN-BODY-SEAT-001 | SIL debounce; bench switch bounce/stuck test |
| REQ-SEAT-POS-002 | Motion arbitration and simultaneous-axis limit | REQ-BODY-SEAT-002, -011 | SCN-SEAT-POS-001, SCN-SEAT-POS-002, SCN-SEAT-POS-008 | SCN-BODY-SEAT-001, -002 | SIL arbitration; HIL conflict/current-limit test |
| REQ-SEAT-POS-003 | H-bridge PWM, soft start/stop and dead time | REQ-BODY-SEAT-011 | SCN-SEAT-POS-001, SCN-SEAT-POS-004 | SCN-BODY-SEAT-001, -018 | Bench H-bridge waveform test; SIL state test |
| REQ-SEAT-POS-004 | Hall pulse capture, counting and plausibility | REQ-BODY-SEAT-015, -002 | SCN-SEAT-POS-002, SCN-SEAT-POS-003 | SCN-BODY-SEAT-003, -016 | SIL pulse injection; HIL Hall loss/noise; bench motor test |
| REQ-SEAT-POS-005 | End-stop detection and learned limit enforcement | REQ-BODY-SEAT-002 | SCN-SEAT-POS-002, SCN-SEAT-POS-005 | SCN-BODY-SEAT-002 | Bench end-stop learning; HIL limit rejection |
| REQ-SEAT-POS-006 | Stall and missing-pulse detection | REQ-BODY-SEAT-015, -003 | SCN-SEAT-POS-003, SCN-SEAT-POS-009 | SCN-BODY-SEAT-003, -016, -018 | HIL stall; bench motor stall/timeout test |
| REQ-SEAT-POS-007 | Over-current and short-circuit detection | REQ-BODY-SEAT-003, -015 | SCN-SEAT-POS-004, SCN-SEAT-POS-009 | SCN-BODY-SEAT-003, -016 | HIL short fault injection; bench current-limit test |
| REQ-SEAT-POS-008 | Adaptive motor current limits | REQ-BODY-SEAT-002 | SCN-SEAT-POS-004 | SCN-BODY-SEAT-003 | Bench voltage/thermal sweep; SIL parameter test |
| REQ-SEAT-POS-009 | Anti-pinch detection and reversal in automatic motion | REQ-BODY-SEAT-003, -016 | SCN-SEAT-POS-005 | SCN-BODY-SEAT-003, -016, -019 | HIL obstacle fixture; bench soft/rigid obstacle; vehicle test |
| REQ-SEAT-POS-010 | Manual-motion obstruction and stall protection | REQ-BODY-SEAT-003 | SCN-SEAT-POS-005, SCN-SEAT-POS-008 | SCN-BODY-SEAT-001, -019 | HIL/bench manual obstacle test |
| REQ-SEAT-POS-011 | Automatic target move execution and tolerance | REQ-BODY-SEAT-005, -013, -016, -023 | SCN-SEAT-POS-005 | SCN-BODY-SEAT-011, -015, -016 | HIL target move; bench repeatability |
| REQ-SEAT-POS-012 | Lumbar actuator drive and timeout | REQ-BODY-SEAT-022, -008 | SCN-SEAT-POS-009 | SCN-BODY-SEAT-014 | Bench/HIL lumbar timeout and stall test |
| REQ-SEAT-POS-013 | Supply monitoring and low-voltage stop | REQ-BODY-SEAT-010; REQ-BODY-SYS-006, -007 | SCN-SEAT-POS-006 | SCN-BODY-SEAT-005, -018 | Bench supply ramp; HIL brown-out test |
| REQ-SEAT-POS-014 | LIN command supervision and safe stop | REQ-BODY-SEAT-010, -011, -014; REQ-BODY-SYS-020 | SCN-SEAT-POS-007 | SCN-BODY-SEAT-005, -018, -019 | HIL LIN disconnect/checksum/counter fault injection |
| REQ-SEAT-POS-015 | Axis state and fault feedback | REQ-BODY-SEAT-013, -015, -016 | SCN-SEAT-POS-002, SCN-SEAT-POS-003, SCN-SEAT-POS-004, SCN-SEAT-POS-005, SCN-SEAT-POS-007 | SCN-BODY-SEAT-002, -003, -016 | SIL/HIL interface consistency and stale-data test |
| REQ-SEAT-POS-016 | Safe state on sleep, reset and watchdog | REQ-BODY-SEAT-010; REQ-BODY-SYS-002, -003, -027 | SCN-SEAT-POS-006, SCN-SEAT-POS-010 | SCN-BODY-SEAT-005, -018 | HIL sleep/wake/reset/watchdog fault injection; bench reset output test |
| REQ-SEAT-POS-017 | Diagnostic actuator override interlock | REQ-BODY-SEAT-025; REQ-BODY-SYS-014 | SCN-SEAT-POS-010 | SCN-BODY-SEAT-020 | HIL security/session/stationary interlock; penetration test |
| REQ-SEAT-POS-018 | Motion DTC storage and snapshot | REQ-BODY-SEAT-010; REQ-BODY-SYS-012, -013 | SCN-SEAT-POS-003, SCN-SEAT-POS-004, SCN-SEAT-POS-005, SCN-SEAT-POS-006, SCN-SEAT-POS-007, SCN-SEAT-POS-009, SCN-SEAT-POS-010 | SCN-BODY-SEAT-005, -018, -020 | HIL fault injection; UDS 0x19/0x14 read/clear/snapshot test |

### 3.2 SWC-SEAT-MEM

| SWC requirement | Title | Body requirement(s) | SWC scenarios | Body scenarios | Verification / test |
|---|---|---|---|---|---|
| REQ-SEAT-MEM-001 | Memory set handshake and slot window | REQ-BODY-SEAT-012, -004 | SCN-SEAT-MEM-001 | SCN-BODY-SEAT-002, -012 | SIL handshake/timer; HIL set-slot timing; bench test |
| REQ-SEAT-MEM-002 | Memory profile record with CRC and range checks | REQ-BODY-SEAT-004, -017 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-008 | SCN-BODY-SEAT-002, -012 | SIL record encode/decode; bit-flip/out-of-range injection |
| REQ-SEAT-MEM-003 | NVM A/B redundancy and interrupted-write safety | REQ-BODY-SEAT-017 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-006 | SCN-BODY-SEAT-012, -018 | Bench power-cut at write phases; NVM fault injection; SIL sequence |
| REQ-SEAT-MEM-004 | Boot/read NVM integrity validation and fallback | REQ-BODY-SEAT-004, -017 | SCN-SEAT-MEM-005 | SCN-BODY-SEAT-002, -012 | HIL/bench boot with corrupted A/B/both; UDS 0x19 verification |
| REQ-SEAT-MEM-005 | Recall and easy-entry precondition inhibit | REQ-BODY-SEAT-013, -014, -023 | SCN-SEAT-MEM-003, SCN-SEAT-MEM-008 | SCN-BODY-SEAT-015 | HIL state-injection matrix; SIL inhibit; vehicle test |
| REQ-SEAT-MEM-006 | Recall sequencing and target handoff | REQ-BODY-SEAT-013, -005 | SCN-SEAT-MEM-002, SCN-SEAT-MEM-004 | SCN-BODY-SEAT-011, -015, -016 | HIL recall sequence; SIL sequencing/timeout; bench repeatability |
| REQ-SEAT-MEM-007 | Recall cancellation and anti-clash/safe-position check | REQ-BODY-SEAT-013, -014, -003, -023 | SCN-SEAT-MEM-004, SCN-SEAT-MEM-007, SCN-SEAT-MEM-008 | SCN-BODY-SEAT-003, -015, -019 | HIL cancel-injection; SIL anti-clash matrix; vehicle test |
| REQ-SEAT-MEM-008 | Easy entry/exit orchestration | REQ-BODY-SEAT-023, -005 | SCN-SEAT-MEM-007 | SCN-BODY-SEAT-015, -019 | HIL easy-entry sequence; vehicle/bench test |
| REQ-SEAT-MEM-009 | Position, limit and counter persistence with wear control | REQ-BODY-SEAT-017, -004 | SCN-SEAT-MEM-001, SCN-SEAT-MEM-006 | SCN-BODY-SEAT-012, -018 | Bench power-cycle retention; EEPROM write-count/wear analysis; HIL sleep |
| REQ-SEAT-MEM-010 | Vehicle-state and LIN supervision for automatic motion | REQ-BODY-SEAT-010, -014; REQ-BODY-SYS-020 | SCN-SEAT-MEM-003, SCN-SEAT-MEM-004, SCN-SEAT-MEM-007, SCN-SEAT-MEM-008 | SCN-BODY-SEAT-005, -015, -018, -019 | HIL LIN timeout/counter/checksum fault injection; SIL supervision |
| REQ-SEAT-MEM-011 | Memory recall and easy-entry status reporting | REQ-BODY-SEAT-013, -012, -023 | SCN-SEAT-MEM-001, SCN-SEAT-MEM-002, SCN-SEAT-MEM-007 | SCN-BODY-SEAT-011, -012, -015 | SIL status encoding; HIL timing/error reporting |
| REQ-SEAT-MEM-012 | Diagnostic memory/configuration write protection | REQ-BODY-SEAT-025; REQ-BODY-SYS-014 | SCN-SEAT-MEM-009 | SCN-BODY-SEAT-020 | HIL security/session/stationary matrix; penetration test; inspection |
| REQ-SEAT-MEM-013 | NVM recovery and re-initialisation service | REQ-BODY-SEAT-017, -004, -025 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-009 | SCN-BODY-SEAT-002, -012, -020 | HIL recovery routine; bench service scenario; UDS 0x31 conformance |
| REQ-SEAT-MEM-014 | Memory DTC storage, snapshot and healing | REQ-BODY-SEAT-010; REQ-BODY-SYS-012, -013 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-006, SCN-SEAT-MEM-009 | SCN-BODY-SEAT-002, -012, -020 | HIL/bench fault injection; UDS 0x19/0x14 snapshot/healing test |

### 3.3 SWC-SEAT-HVAC

| SWC requirement | Title | Body requirement(s) | SWC scenarios | Body scenarios | Verification / test |
|---|---|---|---|---|---|
| REQ-SEAT-HVAC-001 | Comfort request arbitration and level validation | REQ-BODY-SEAT-006, -008, -018, -020, -021 | SCN-SEAT-HVAC-001, SCN-SEAT-HVAC-005, SCN-SEAT-HVAC-006 | SCN-BODY-SEAT-001, -013, -014 | SIL request validation; HIL invalid-frame/local-switch fault injection |
| REQ-SEAT-HVAC-002 | Closed-loop heater PWM control using NTC feedback | REQ-BODY-SEAT-006, -018 | SCN-SEAT-HVAC-001 | SCN-BODY-SEAT-013 | Bench thermal-chamber closed-loop; SIL controller; HIL sensor-in-loop |
| REQ-SEAT-HVAC-003 | Soft-start, duty limiting and supply compensation | REQ-BODY-SEAT-018; REQ-BODY-SYS-006 | SCN-SEAT-HVAC-001 | SCN-BODY-SEAT-013, -018 | Bench voltage sweep/waveform; SIL parameter test |
| REQ-SEAT-HVAC-004 | NTC acquisition, filtering and open/short detection | REQ-BODY-SEAT-007, -019 | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-008 | SCN-BODY-SEAT-004, -013, -017 | Bench NTC open/short fault injection; HIL sensor-fault; UDS DTC |
| REQ-SEAT-HVAC-005 | Over-temperature cut-off, latch and cool-down | REQ-BODY-SEAT-007, -019 | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008 | SCN-BODY-SEAT-004, -013, -017 | Bench thermal cut-off; HIL fault injection; SIL state/latch test |
| REQ-SEAT-HVAC-006 | Rate-of-rise runaway detection and derating | REQ-BODY-SEAT-007, -019 | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-008 | SCN-BODY-SEAT-004, -013 | Bench thermal ramp/runaway; SIL algorithm test |
| REQ-SEAT-HVAC-007 | Thermal model and NTC plausibility supervision | REQ-BODY-SEAT-007, -019 | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-008 | SCN-BODY-SEAT-004, -013, -017 | SIL model/plausibility; HIL stuck-NTC; bench thermal comparison |
| REQ-SEAT-HVAC-008 | Heater current monitoring, open/short and stuck-on detection | REQ-BODY-SEAT-019, -007 | SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-010 | SCN-BODY-SEAT-004, -013, -017, -020 | Bench heater open/short/stuck-on; HIL current loop; UDS DTC |
| REQ-SEAT-HVAC-009 | Ventilation fan PWM control and fault detection | REQ-BODY-SEAT-008, -020 | SCN-SEAT-HVAC-005 | SCN-BODY-SEAT-014 | Bench fan stall/open-load; HIL fault injection; SIL control |
| REQ-SEAT-HVAC-010 | Massage program sequencing, auto-off and stall protection | REQ-BODY-SEAT-008, -021 | SCN-SEAT-HVAC-006 | SCN-BODY-SEAT-014 | Bench endurance/timeout; HIL stall/open-load |
| REQ-SEAT-HVAC-011 | Occupancy/child-restraint comfort interlock | REQ-BODY-SEAT-008, -024 | SCN-SEAT-HVAC-009 | SCN-BODY-SEAT-014, -020 | SIL interlock matrix; HIL OCC status injection |
| REQ-SEAT-HVAC-012 | Power-mode, sleep, low-voltage and LIN-loss stop | REQ-BODY-SEAT-010, -018; REQ-BODY-SYS-002, -003, -006, -007 | SCN-SEAT-HVAC-007 | SCN-BODY-SEAT-005, -018 | HIL sleep/wake/LIN timeout/low-voltage; bench current test |
| REQ-SEAT-HVAC-013 | Comfort status reporting, DTC storage and snapshot | REQ-BODY-SEAT-010; REQ-BODY-SYS-012, -013 | SCN-SEAT-HVAC-001, SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-005, SCN-SEAT-HVAC-006, SCN-SEAT-HVAC-007, SCN-SEAT-HVAC-008, SCN-SEAT-HVAC-009, SCN-SEAT-HVAC-010 | SCN-BODY-SEAT-004, -013, -017, -020 | SIL status encoding; HIL timing; UDS 0x19/0x14 DTC/snapshot |
| REQ-SEAT-HVAC-014 | Secured diagnostic comfort actuator override interlock | REQ-BODY-SEAT-025; REQ-BODY-SYS-014 | SCN-SEAT-HVAC-010 | SCN-BODY-SEAT-020 | HIL security/session/stationary matrix; penetration test |

### 3.4 SWC-SEAT-OCC

| SWC requirement | Title | Body requirement(s) | SWC scenarios | Body scenarios | Verification / test |
|---|---|---|---|---|---|
| REQ-SEAT-OCC-001 | Occupancy pressure sensor acquisition and excitation control | REQ-BODY-SEAT-009, -024 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-004, SCN-SEAT-OCC-006 | SCN-BODY-SEAT-005, -020 | Bench sensor sweep/temperature; HIL ADC/sleep-current test |
| REQ-SEAT-OCC-002 | Seat belt buckle switch acquisition and diagnostics | REQ-BODY-SEAT-024 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-003 | SCN-BODY-SEAT-020 | Bench buckle open/short/debounce; HIL fault injection |
| REQ-SEAT-OCC-003 | Illustrative occupant classification | REQ-BODY-SEAT-009, -024 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-002, SCN-SEAT-OCC-008 | SCN-BODY-SEAT-005, -020 | Bench calibrated-load/dummy sweep; SIL classification; inspection |
| REQ-SEAT-OCC-004 | Occupancy status reporting to BCM and restraint gateway | REQ-BODY-SEAT-009, -024 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-004, SCN-SEAT-OCC-009 | SCN-BODY-SEAT-005, -020 | SIL frame encoding/timing; HIL CRC/counter/timeout; bus load |
| REQ-SEAT-OCC-005 | Occupant sensor fault detection | REQ-BODY-SEAT-009, -024 | SCN-SEAT-OCC-004, SCN-SEAT-OCC-005 | SCN-BODY-SEAT-005 | Bench/HIL open/short/stuck/step fault injection; UDS DTC |
| REQ-SEAT-OCC-006 | Occupancy/buckle/vehicle-state cross-plausibility | REQ-BODY-SEAT-024, -009 | SCN-SEAT-OCC-002, SCN-SEAT-OCC-003, SCN-SEAT-OCC-005 | SCN-BODY-SEAT-005, -020 | SIL plausibility matrix; HIL mismatch injection |
| REQ-SEAT-OCC-007 | Fail-safe status on invalid data, calibration or timeout | REQ-BODY-SEAT-009, -024, -010 | SCN-SEAT-OCC-004, SCN-SEAT-OCC-005, SCN-SEAT-OCC-006, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009 | SCN-BODY-SEAT-005, -020 | HIL fault/timeout injection; SIL latch; UDS healing |
| REQ-SEAT-OCC-008 | Belt-reminder support timing | REQ-BODY-SEAT-024 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-003 | SCN-BODY-SEAT-020 | HIL status latency; bench buckle/occupancy change |
| REQ-SEAT-OCC-009 | Calibration storage and protected update | REQ-BODY-SEAT-009, -025 | SCN-SEAT-OCC-007 | SCN-BODY-SEAT-020 | HIL security/session/stationary; bench NVM power-loss/CRC; penetration |
| REQ-SEAT-OCC-010 | Comfort occupancy interlock output | REQ-BODY-SEAT-008, -024 | SCN-SEAT-OCC-002, SCN-SEAT-OCC-008 | SCN-BODY-SEAT-014 | SIL interlock matrix; HIL OCC-to-HVAC status injection |
| REQ-SEAT-OCC-011 | Power-mode, sleep/wake and stabilisation behaviour | REQ-BODY-SYS-002, -003, -005; REQ-BODY-SEAT-010 | SCN-SEAT-OCC-006 | SCN-BODY-SEAT-005 | HIL sleep/wake/rapid-cycle; bench quiescent-current/settling |
| REQ-SEAT-OCC-012 | Occupancy DTC storage, snapshot and healing | REQ-BODY-SEAT-009; REQ-BODY-SYS-012, -013 | SCN-SEAT-OCC-003, SCN-SEAT-OCC-004, SCN-SEAT-OCC-005, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009 | SCN-BODY-SEAT-005, -020 | HIL/bench fault injection; UDS 0x19/0x14/snapshot/healing |
| REQ-SEAT-OCC-013 | Safety boundary and non-interference with restraint classification | REQ-BODY-SEAT-009; StR-BODY-SEAT-005 | SCN-SEAT-OCC-002, SCN-SEAT-OCC-004 | SCN-BODY-SEAT-020 | Inspection - architecture/interface spec; Analysis - safety boundary review |
| REQ-SEAT-OCC-014 | Diagnostic message integrity and anti-replay | REQ-BODY-SEAT-009; ISO/SAE 21434 TARA assumption | SCN-SEAT-OCC-009 | SCN-BODY-SEAT-020 | SIL checksum/counter; HIL replay/corruption; penetration test |

## 4. Body Scenario Coverage (Seat Scenarios)

| Body scenario | Title | Covering SWC scenario(s) | Covering SWC requirement(s) | Verification |
|---|---|---|---|---|
| SCN-BODY-SEAT-001 | Manual multi-axis adjustment and comfort activation | SCN-SEAT-POS-001, SCN-SEAT-POS-008; SCN-SEAT-HVAC-001 | REQ-SEAT-POS-001, -002, -003, -010; REQ-SEAT-HVAC-001, -002, -003 | SIL/HIL; bench switch, motor and thermal tests |
| SCN-BODY-SEAT-002 | Memory store, recall interruption and NVM corruption | SCN-SEAT-MEM-001, SCN-SEAT-MEM-004, SCN-SEAT-MEM-005, SCN-SEAT-MEM-008; SCN-SEAT-POS-002, SCN-SEAT-POS-005 | REQ-SEAT-MEM-002, -004, -006, -007; REQ-SEAT-POS-005, -015 | SIL record/limit tests; HIL recall/NVM corruption; bench end-stop |
| SCN-BODY-SEAT-003 | Anti-pinch during automatic recall with Hall sensor failure | SCN-SEAT-POS-003, SCN-SEAT-POS-005; SCN-SEAT-MEM-004, SCN-SEAT-MEM-006 | REQ-SEAT-POS-004, -006, -007, -009, -011, -015; REQ-SEAT-MEM-007 | HIL obstacle + Hall loss fault injection; bench stall test |
| SCN-BODY-SEAT-004 | Seat heating over-temperature and NTC sensor failure | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008 | REQ-SEAT-HVAC-004, -005, -006, -007, -008 | Bench thermal cut-off/NTC/current fault; HIL; UDS DTC |
| SCN-BODY-SEAT-005 | LIN timeout, low-voltage shutdown, sleep/wake and occupant-classification fault | SCN-SEAT-POS-006, SCN-SEAT-POS-007; SCN-SEAT-HVAC-007; SCN-SEAT-OCC-004, SCN-SEAT-OCC-005, SCN-SEAT-OCC-006, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009; SCN-SEAT-MEM-003, SCN-SEAT-MEM-010, SCN-SEAT-MEM-014 | REQ-SEAT-POS-013, -014, -016; REQ-SEAT-HVAC-012; REQ-SEAT-OCC-007, -011; REQ-SEAT-MEM-010 | HIL LIN/supply/sleep/reset; bench low-voltage; UDS DTC |
| SCN-BODY-SEAT-011 | Memory recall from door-mounted switch pack (normal) | SCN-SEAT-MEM-002; SCN-SEAT-POS-005 | REQ-SEAT-MEM-005, -006, -010, -011; REQ-SEAT-POS-011 | HIL LIN recall sequence; vehicle test |
| SCN-BODY-SEAT-012 | Memory store and NVM retention across power loss | SCN-SEAT-MEM-001, SCN-SEAT-MEM-003, SCN-SEAT-MEM-006 | REQ-SEAT-MEM-001, -002, -003, -004, -009, -013, -014 | Bench power cut at NVM write phases; HIL store test |
| SCN-BODY-SEAT-013 | Heated seat closed-loop control and over-temperature cut-off | SCN-SEAT-HVAC-001, SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-008 | REQ-SEAT-HVAC-001 to -008, -013 | Bench thermal chamber closed-loop; HIL sensor fault; DTC |
| SCN-BODY-SEAT-014 | Ventilation, massage and lumbar support (normal) | SCN-SEAT-HVAC-005, SCN-SEAT-HVAC-006, SCN-SEAT-HVAC-009; SCN-SEAT-POS-009 | REQ-SEAT-HVAC-009, -010, -011; REQ-SEAT-POS-012; REQ-SEAT-OCC-010 | Bench fan/pump/lumbar/occupancy test; HIL stall/timeout |
| SCN-BODY-SEAT-015 | Easy exit/entry, cancellation and driving inhibit | SCN-SEAT-MEM-003, SCN-SEAT-MEM-004, SCN-SEAT-MEM-007, SCN-SEAT-MEM-008 | REQ-SEAT-MEM-005, -007, -008, -010; REQ-SEAT-POS-011, -014 | HIL cancel/inhibit matrix; vehicle/bench easy-entry test |
| SCN-BODY-SEAT-016 | Hall sensor loss during memory recall (sensor failure) | SCN-SEAT-POS-003, SCN-SEAT-POS-005; SCN-SEAT-MEM-004, SCN-SEAT-MEM-006 | REQ-SEAT-POS-004, -006, -007, -009, -015; REQ-SEAT-MEM-007 | HIL Hall loss + recall; bench stall; UDS DTC snapshot |
| SCN-BODY-SEAT-017 | Heater short to ground and NTC open circuit | SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008 | REQ-SEAT-HVAC-004, -005, -006, -007, -008 | Bench heater short/NTC open; HIL fault injection; DTC |
| SCN-BODY-SEAT-018 | Low voltage during adjustment and memory set | SCN-SEAT-POS-006; SCN-SEAT-MEM-006; SCN-SEAT-HVAC-007 | REQ-SEAT-POS-013, -016; REQ-SEAT-MEM-003, -009, -010; REQ-SEAT-HVAC-012 | Bench supply ramp 12 V -> 7 V -> 12 V; HIL brown-out |
| SCN-BODY-SEAT-019 | LIN switchpack loss and obstacle during easy entry | SCN-SEAT-POS-005, SCN-SEAT-POS-007; SCN-SEAT-MEM-007, SCN-SEAT-MEM-010 | REQ-SEAT-POS-009, -014; REQ-SEAT-MEM-007, -010 | HIL LIN loss + obstacle; bench anti-pinch; vehicle test |
| SCN-BODY-SEAT-020 | Occupant status/belt reminder and rejected diagnostic write | SCN-SEAT-OCC-001, SCN-SEAT-OCC-003, SCN-SEAT-OCC-004, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009; SCN-SEAT-MEM-009; SCN-SEAT-POS-010; SCN-SEAT-HVAC-010 | REQ-SEAT-OCC-002, -004, -008, -009, -014; REQ-SEAT-MEM-012; REQ-SEAT-POS-017; REQ-SEAT-HVAC-014 | HIL status latency; security/session matrix; penetration; UDS logs |

All 15 body seat scenarios listed in the playbook (001-005 and 011-020) have at least one covering SWC scenario and verification method. SWC scenarios add fault-injection and boundary depth beyond the body-level scenarios (e.g., NVM write interruption, fan/pump stall, sensor replay) as recorded in each SWC page.

## 5. Verification Method and ASIL Summary

**Preliminary requirement counts by SWC and ASIL (targets pending HARA):**

| SWC | Total requirements | QM | ASIL A | ASIL B | Main verification methods |
|---|---|---|---|---|---|
| SWC-SEAT-POS | 18 | 4 (`-001`, `-012`, `-017`, `-018`) | 3 (`-011`, `-013`, `-014`) | 11 (`-002` to `-010`, `-015`, `-016`) | SIL unit/state tests, HIL fault injection, bench motor/current/end-stop tests, vehicle anti-pinch test, UDS diagnostics test |
| SWC-SEAT-MEM | 14 | 3 (`-011`, `-012`, `-014`) | 11 (`-001` to `-010`, `-013`) | 0 | SIL record/sequence tests, HIL recall/easy-entry tests, bench NVM power-cut/retention tests, security/penetration test |
| SWC-SEAT-HVAC | 14 | 9 (`-001` to `-003`, `-009` to `-014`) | 0 | 5 (`-004` to `-008`) | Bench thermal-chamber tests, HIL sensor/load fault injection, SIL controller/model tests, UDS diagnostics test |
| SWC-SEAT-OCC | 14 | 5 (`-010` to `-014`) | 1 (`-009`) | 8 (`-001` to `-008`) | Bench calibrated-load/sensor/buckle tests, HIL LIN/integrity/fault tests, scope-boundary inspection, penetration test |
| **Total** | **60** | **21** | **15** | **24** | Mixed SIL/HIL/bench/vehicle/inspection/analysis |

**Verification methods used:**

- **Test - SIL/unit:** requirement-based software unit tests, boundary/fault injection, state-machine and model/algorithm tests, CRC/range/hysteresis tests.
- **Test - HIL:** LIN/BUS fault injection (timeout, checksum, counter, replay), obstacle/switch injection, power-mode/reset/watchdog/low-voltage, DTC read/clear/snapshot/healing, security/session/stationary interlock.
- **Test - bench:** switch/motor current/Hall/end-stop, thermal-chamber heater/NTC/fan/pump, NVM power-cut, quiescent-current, sensor-load sweep.
- **Test - vehicle:** anti-pinch/easy-entry/recall integration, LIN body network, belt-reminder status integration, real thermal/voltage conditions.
- **Inspection / Analysis:** scope boundary and non-certification of occupancy classifier, access-control design, HARA/ASIL allocation, safety-boundary interface review, WCET/stack/timing analysis.

## 6. Coverage Gaps, Assumptions and Open Items

1. **LIN-slave + local-sensor variant vs body page wording.** The body requirement `REQ-BODY-SEAT-009`/`-024` describes classification reporting to the restraint controller (and `-024` mentions an occupant detection ECU/status on CAN). This ECU baseline integrates an illustrative body-level pressure classifier and reports over LIN via the BCM gateway; it does not implement a certified restraint OCS or a dedicated restraint interface. This is an explicit **implementation assumption/scope gap** to resolve with the OEM: if a dedicated OCS/restraint interface is required, `SWC-SEAT-OCC` must be replaced/complemented by the certified OCS and the seat module only forwards validity/status. Recorded in [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md) and [README](README.md) open questions.
2. **Anti-clash/safe-position check** (`REQ-SEAT-MEM-007`) uses optional rear-occupancy/child-seat signals from `VehState`; availability and latency are unconfirmed and the conservative fallback limit is an engineering assumption (`REQ-BODY-SEAT-023` open question).
3. **ASIL values** are preliminary and must be confirmed by the seat HARA; `REQ-SEAT-OCC-013` is a process/scope requirement assigned QM although its effect protects a safety-related interface. If the OEM allocates the classification interface to a safety goal, re-allocate per HARA.
4. **Numbers labelled illustrative** (debounce, timeouts, NTC thresholds, temperatures, current limits, travel settings, quiescent current, periods) require calibration/validation against the target mechanism, electronics and OEM specification; the trace links verification methods but does not substitute for those measurements.
5. **Test IDs**: this handbook layer records verification methods and test intent, not formal test-case IDs; formal test procedures belong to the test-management/V-model feature layer (`specs/NNN-feature/`) and must maintain the same trace links.
6. **OTA/flash update path** over UDSonLIN via BCM bootloader is assumed; flash size/rollback and update duration are open items.
7. **Cross-cutting SYS requirements** are allocated at architecture level; detailed SWC coverage for `REQ-BODY-SYS-001` to `-030` should be reviewed when the body platform/BSW pages are finalized.

## 7. References

1. [ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
3. [ISO 21448:2022, Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
4. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
5. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
6. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
7. [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
8. [Body Traceability Overview](../../book/02-domains/body/04-requirements/traceability.md) - accessed 2026-12-25.
9. [Seat Position, Memory and Comfort Control function page](../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25.
10. [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
11. [Central Traceability Matrix](../../book/04-requirements/traceability-matrix.md) - accessed 2026-12-25.
