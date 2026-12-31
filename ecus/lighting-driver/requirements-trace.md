# ECU-BODY-LIGHT Requirements Traceability

**ECU:** ECU-BODY-LIGHT (smart LED lighting driver)  
**Scope:** All SWC requirements (`REQ-LIGHT-*`), scenarios (`SCN-LIGHT-*`), use cases (`UC-LIGHT-*`) and interfaces (`IF-LIGHT-*`) defined in `ecus/lighting-driver/`, traced to upstream body requirements, body scenarios and verification tests.  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Reading Guide

This file is the ECU-level traceability roll-up for the smart LED lighting driver. It complements the [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md) and the central [traceability matrix](../../book/04-requirements/traceability-matrix.md). The trace chain is:

```
StR-BODY-EXT-* / StR-BODY-PWR-*  (stakeholder needs)
  -> REQ-BODY-EXT-011..045, REQ-BODY-SYS-NNN, REQ-BODY-INT-001..010  (body requirements)
  -> REQ-LIGHT-BEAM / TURN / WELCOME / DIAG-NNN  (SWC requirements, this ECU)
  -> SCN-LIGHT-<SWC>-NNN  (SWC scenarios)  and SCN-BODY-EXT-NNN etc. (body scenarios)
  -> UT / IT / BENCH / HIL / vehicle tests  (verification)
```

**Upstream pages.** Body requirements and stakeholder needs live in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body stakeholder needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md). The exterior lighting requirements are on the [exterior lighting function page](../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`, `SCN-BODY-EXT-011..020`) and the [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`); interior lighting coordination refers to the [interior lighting function page](../../book/02-domains/body/03-functions/interior-lighting.md). Platform/body views: [body interfaces page](../../book/02-domains/body/06-interfaces/README.md), [body diagnostics page](../../book/02-domains/body/07-diagnostics/README.md), [UDS services](../../book/03-platform/diagnostics/uds-services.md) and [DTC and AUTOSAR DEM/DCM](../../book/03-platform/diagnostics/dtc-and-dem.md).

**Sibling BCM interface.** The [BCM lighting SWC](../bcm/swcs/SWC-BCM-LIGHT.md) owns automatic light control, manual lighting mode arbitration, turn/hazard request decisions, the cluster telltale request and the BCM side of the LIN baseline interface `IF-BCM-LIGHT-001` (exterior lamp requests) and `IF-BCM-LIGHT-002` (lamp feedback). This ECU executes the requested lamp functions, monitors the lamp channels and returns per-lamp status. No `REQ-BODY-*` IDs are defined in this ECU folder.

## 2. Coverage Summary

| SWC | Requirements | Scenarios | Use cases | Interfaces | Primary upstream blocks |
|---|---|---|---|---|---|
| [SWC-LIGHT-BEAM](swcs/SWC-LIGHT-BEAM.md) | 11 (`REQ-LIGHT-BEAM-001..011`) | 7 (`SCN-LIGHT-BEAM-001..007`) | 3 (`UC-LIGHT-BEAM-001..003`) | 8 (`IF-LIGHT-BEAM-001..008`) | `REQ-BODY-EXT-011`, `-013`, `-014`, `-015`, `-018`, `-019`, `-020`, `-021`, `-023`, `-024`, `-026`, `-027`, `-032`, `-035`, `-036`, `-039`, `-040`; `REQ-BODY-SYS-006`, `-020`, `-021`, `-027`, `-028`, `-029` |
| [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md) | 10 (`REQ-LIGHT-TURN-001..010`) | 5 (`SCN-LIGHT-TURN-001..005`) | 4 (`UC-LIGHT-TURN-001..004`) | 7 (`IF-LIGHT-TURN-001..007`) | `REQ-BODY-EXT-016`, `-017`, `-022`, `-023`, `-025`, `-026`, `-027`, `-030`, `-032`, `-033`, `-041`, `-042`, `-044`; `REQ-BODY-SYS-001`, `-002`, `-006`, `-007`, `-008`, `-020`, `-021`, `-027`, `-028` |
| [SWC-LIGHT-WELCOME](swcs/SWC-LIGHT-WELCOME.md) | 9 (`REQ-LIGHT-WELCOME-001..009`) | 6 (`SCN-LIGHT-WELCOME-001..006`) | 3 (`UC-LIGHT-WELCOME-001..003`) | 7 (`IF-LIGHT-WELCOME-001..007`) | `REQ-BODY-EXT-024`, `-025`, `-026`, `-032`, `-039`, `-040`, `-044`, `-045`; `REQ-BODY-INT-001..010`; `REQ-BODY-SYS-002`, `-005`, `-006`, `-007`, `-020`, `-027`, `-029` |
| [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md) | 13 (`REQ-LIGHT-DIAG-001..013`) | 8 (`SCN-LIGHT-DIAG-001..008`) | 5 (`UC-LIGHT-DIAG-001..005`) | 9 (`IF-LIGHT-DIAG-001..009`) | `REQ-BODY-EXT-022`, `-023`, `-026`, `-028`, `-029`, `-030`, `-031`, `-032`, `-033`, `-034`, `-035`, `-044`, `-045`; `REQ-BODY-SYS-006`..`-009`, `-012`, `-013`, `-014`, `-020`, `-021`, `-027`, `-028`, `-029` |
| **Total** | **43** | **26** | **15** | **31** | |

Every SWC requirement names at least one scenario; every scenario names at least one requirement; every requirement is mapped to at least one verification method and test ID below. Every ECU page references at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario (`REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, plus the cross-cutting `REQ-BODY-SYS-*` and exterior-lighting blocks).

## 3. Verification Test IDs

Test IDs are local to this ECU folder (handbook layer) and are not V-model `UTP/ITP/STP` IDs; if a feature under `specs/` implements these requirements, the corresponding `UTP/ITP/STP` procedures trace to these scenarios.

| Test ID | Level | Scope |
|---|---|---|
| UT-LIGHT-BEAM-001 | Unit | BEAM state machine, precedence, fade ramp, voltage compensation, timeout/fallback, CRC handling |
| IT-LIGHT-BEAM-001 | Integration | BEAM RTE/CDD interface, NvM configuration CRC path, DIAG derating/fault status path |
| BENCH-LIGHT-BEAM-001 | Bench | Soft-start/fade current waveform, inrush, fade timing, stop lamp simultaneous switching |
| BENCH-LIGHT-BEAM-002 | Bench | Supply sweep 9-16 V and beyond, voltage compensation accuracy, keep-alive and cut-off behavior |
| HIL-LIGHT-BEAM-001 | HIL | Lamp mode execution and auto-light request timing with simulated BCM |
| HIL-LIGHT-BEAM-002 | HIL | E2E/integrity failure, timeout, invalid command fail-safe, supply-linked degradation |
| HIL-LIGHT-BEAM-003 | HIL | Limp-home, hardwired/local fallback and hardware path (driver link loss, MCU reset, stuck limp-home line) |
| HIL-LIGHT-BEAM-004 | HIL | High-beam enable, inhibit, timeout, safe-off after reset |
| HIL-LIGHT-BEAM-005 | HIL | Parking light, fog/DRL precedence, NvM configuration fallback |
| UT-LIGHT-TURN-001 | Unit | TURN state machine, phase accumulator, priority, failure handling, timeout, telltale logic |
| IT-LIGHT-TURN-001 | Integration | TURN RTE/CDD gate/feedback, DIAG failure/status handling, Com E2E/LIN checks |
| BENCH-LIGHT-TURN-001 | Bench | Frequency/duty/phase across 9-16 V and temperature extremes, cold crank, under-voltage cut-off and 9 V/500 ms recovery |
| HIL-LIGHT-TURN-001 | HIL | Normal turn indication timing with simulated BCM |
| HIL-LIGHT-TURN-002 | HIL | Hazard priority, synchronicity, ignition-off operation, revert to turn |
| HIL-LIGHT-TURN-003 | HIL | Turn lamp open/short failure, remaining lamps, fast-flash telltale request |
| HIL-LIGHT-TURN-004 | HIL | Request timeout/invalid frame and LED driver link loss |
| UT-LIGHT-WELCOME-001 | Unit | WELCOME sequence state machine, step timer, safety yield, battery/power inhibit, CRC fallback, budget scaling |
| IT-LIGHT-WELCOME-001 | Integration | WELCOME RTE/CDD step interface, BCM trigger/power status, interior courtesy request, DIAG fault/derating |
| BENCH-LIGHT-WELCOME-001 | Bench | Current budget measurement during animation, fade timing, brightness scaling |
| HIL-LIGHT-WELCOME-001 | HIL | Welcome on unlock with animation and courtesy request |
| HIL-LIGHT-WELCOME-002 | HIL | Coming-home/leaving-home timing and interior courtesy coordination |
| HIL-LIGHT-WELCOME-003 | HIL | Goodbye fade, sequence replacement, invalid NvM fallback |
| HIL-LIGHT-WELCOME-004 | HIL | Safety lamp override timing and non-interference |
| HIL-LIGHT-WELCOME-005 | HIL | Low battery, speed above 5 km/h, power-mode change, sleep/reset abort and no replay |
| UT-LIGHT-DIAG-001 | Unit | DIAG monitors, debounce, derating/shutdown state machine, redundancy check, snapshot packing, preconditions, node-addressing state |
| IT-LIGHT-DIAG-001 | Integration | DIAG Dem snapshots, Dcm hookup, CDD shutdown/derating ack path, NvM config CRC, BCM feedback frame packing |
| BENCH-LIGHT-DIAG-001 | Bench | Valid-load matrix, false-DTC avoidance, cold-diagnosis glow, fault containment, 200 ms open detection |
| BENCH-LIGHT-DIAG-002 | Bench | Thermal derating curve, thermal shutdown, hysteresis restart, retry limit |
| BENCH-LIGHT-DIAG-003 | Bench | Supply sweep, cold-crank/transient, diagnostic freeze, keep-alive 6.5 V, cut-off, 9 V/500 ms restore |
| HIL-LIGHT-DIAG-001 | HIL | Open/short/stuck-on/stuck-off fault injection, Dem and SWC reactions |
| HIL-LIGHT-DIAG-002 | HIL | UDS sessions, security access, DTC read/clear, live data, actuator control |
| HIL-LIGHT-DIAG-003 | HIL | EOL routine pass/fail/abort/precondition cases |
| HIL-LIGHT-DIAG-004 | HIL | Redundancy check timing and fail-safe reaction on critical channels |
| HIL-LIGHT-DIAG-005 | HIL | LIN node discovery/auto-addressing, node-swap/duplicate injection, unauthenticated re-addressing and write rejection |

## 4. SWC Requirement Trace

### 4.1 SWC-LIGHT-BEAM

| SWC requirement | Body requirement / source | Scenario | Test |
|---|---|---|---|
| REQ-LIGHT-BEAM-001 | REQ-BODY-EXT-013, -014, -018, -020, -021; StR-BODY-EXT-002 | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-002 | HIL-LIGHT-BEAM-001, UT-LIGHT-BEAM-001 |
| REQ-LIGHT-BEAM-002 | REQ-BODY-EXT-011 (automatic low-beam activation), REQ-BODY-EXT-036 (automatic dipped-beam response time); SCN-BODY-EXT-012; UN R48 Annex 13 | SCN-LIGHT-BEAM-002, SCN-BODY-EXT-012, SCN-BODY-EXT-013 | HIL-LIGHT-BEAM-001, BENCH-LIGHT-BEAM-002 |
| REQ-LIGHT-BEAM-003 | REQ-BODY-EXT-013, -014, -039, -040; StR-BODY-EXT-002, StR-BODY-EXT-005; engineering assumption | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-003 | BENCH-LIGHT-BEAM-001, UT-LIGHT-BEAM-001 |
| REQ-LIGHT-BEAM-004 | REQ-BODY-EXT-026; REQ-BODY-SYS-006; ISO 16750-2:2023 Table 3 | SCN-LIGHT-BEAM-004 | BENCH-LIGHT-BEAM-002, HIL-LIGHT-BEAM-002 |
| REQ-LIGHT-BEAM-005 | REQ-BODY-EXT-027, REQ-BODY-EXT-032; REQ-BODY-SYS-020, REQ-BODY-SYS-021 | SCN-LIGHT-BEAM-002, SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-002, UT-LIGHT-BEAM-001 |
| REQ-LIGHT-BEAM-006 | REQ-BODY-EXT-023, -032, -035; REQ-BODY-SYS-027; StR-BODY-EXT-005; TI TPS92664-Q1; onsemi NCV7755 | SCN-LIGHT-BEAM-003, SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-003 |
| REQ-LIGHT-BEAM-007 | REQ-BODY-EXT-018, -035; StR-BODY-EXT-004; UN R48 | SCN-LIGHT-BEAM-005 | HIL-LIGHT-BEAM-004 |
| REQ-LIGHT-BEAM-008 | REQ-BODY-EXT-014, -015, -021, -024; StR-BODY-EXT-002; UN R48 | SCN-LIGHT-BEAM-005, SCN-LIGHT-BEAM-006 | HIL-LIGHT-BEAM-005 |
| REQ-LIGHT-BEAM-009 | REQ-BODY-SYS-029; REQ-BODY-EXT-045 | SCN-LIGHT-BEAM-006 | IT-LIGHT-BEAM-001, HIL-LIGHT-BEAM-005 |
| REQ-LIGHT-BEAM-010 | REQ-BODY-EXT-022, -030, -033; REQ-BODY-SYS-021, REQ-BODY-SYS-028; StR-BODY-EXT-003 | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-002, SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-001, UT-LIGHT-BEAM-001 |
| REQ-LIGHT-BEAM-011 | REQ-BODY-EXT-019 (stop lamps, ASIL A), REQ-BODY-EXT-032, REQ-BODY-EXT-041; StR-BODY-EXT-002, StR-BODY-EXT-005 | SCN-LIGHT-BEAM-006, SCN-LIGHT-BEAM-007; SCN-BODY-EXT-016, SCN-BODY-EXT-018 | HIL-LIGHT-BEAM-003, BENCH-LIGHT-BEAM-001 |

### 4.2 SWC-LIGHT-TURN

| SWC requirement | Body requirement / source | Scenario | Test |
|---|---|---|---|
| REQ-LIGHT-TURN-001 | REQ-BODY-EXT-016 (turn indicators, ASIL B), REQ-BODY-EXT-017, REQ-BODY-EXT-041; StR-BODY-EXT-002; UN R48 | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-002 | HIL-LIGHT-TURN-001, HIL-LIGHT-TURN-002 |
| REQ-LIGHT-TURN-002 | REQ-BODY-EXT-016, -017, -041; UN R48; UN R148 (UNECE addenda R141-R160); StR-BODY-EXT-002 | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-005 | BENCH-LIGHT-TURN-001, HIL-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-003 | REQ-BODY-EXT-016, REQ-BODY-EXT-033; StR-BODY-EXT-003, StR-BODY-EXT-005; UN R48; UN R148 | SCN-LIGHT-TURN-003, SCN-LIGHT-TURN-002 | HIL-LIGHT-TURN-003, IT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-004 | REQ-BODY-EXT-016, -022, -030, -042; REQ-BODY-SYS-028; StR-BODY-EXT-003; UN R121 | SCN-LIGHT-TURN-003, SCN-LIGHT-TURN-001 | HIL-LIGHT-TURN-003, IT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-005 | REQ-BODY-EXT-017, REQ-BODY-EXT-041, REQ-BODY-EXT-032; StR-BODY-EXT-002; UN R48 | SCN-LIGHT-TURN-002 | HIL-LIGHT-TURN-002, UT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-006 | REQ-BODY-EXT-016, REQ-BODY-EXT-017; StR-BODY-EXT-002; UN R48; engineering assumption | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-002 | HIL-LIGHT-TURN-001, BENCH-LIGHT-TURN-001, UT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-007 | REQ-BODY-EXT-027, REQ-BODY-EXT-032; REQ-BODY-SYS-020, REQ-BODY-SYS-021 | SCN-LIGHT-TURN-004 | HIL-LIGHT-TURN-004, UT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-008 | REQ-BODY-EXT-023, REQ-BODY-EXT-032; REQ-BODY-SYS-027; TI TPS92664-Q1; onsemi NCV7755 | SCN-LIGHT-TURN-004 | HIL-LIGHT-TURN-004 |
| REQ-LIGHT-TURN-009 | REQ-BODY-EXT-026; ISO 16750-2:2023; ISO 16750-4:2023; REQ-BODY-SYS-006, REQ-BODY-SYS-008 | SCN-LIGHT-TURN-005 | BENCH-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-010 | REQ-BODY-EXT-025, REQ-BODY-EXT-044; REQ-BODY-SYS-001, REQ-BODY-SYS-002, REQ-BODY-SYS-007 | SCN-LIGHT-TURN-002, SCN-LIGHT-TURN-005 | HIL-LIGHT-TURN-002, BENCH-LIGHT-TURN-001 |

### 4.3 SWC-LIGHT-WELCOME

| SWC requirement | Body requirement / source | Scenario | Test |
|---|---|---|---|
| REQ-LIGHT-WELCOME-001 | REQ-BODY-EXT-024, REQ-BODY-EXT-039 (welcome lighting); StR-BODY-EXT-002; UN R48 6.24.9 | SCN-LIGHT-WELCOME-001 | HIL-LIGHT-WELCOME-001, UT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-002 | REQ-BODY-EXT-024, -039, -040; UN R48 6.24.9.2 | SCN-LIGHT-WELCOME-002, SCN-LIGHT-WELCOME-006 | HIL-LIGHT-WELCOME-002, IT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-003 | REQ-BODY-EXT-024, REQ-BODY-EXT-040; StR-BODY-EXT-002 | SCN-LIGHT-WELCOME-003 | HIL-LIGHT-WELCOME-003, UT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-004 | REQ-BODY-EXT-024, -039, -040; StR-BODY-EXT-002; engineering assumption; LED/driver thermal budget | SCN-LIGHT-WELCOME-001 | BENCH-LIGHT-WELCOME-001, HIL-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-005 | REQ-BODY-EXT-032, -039, -040; REQ-BODY-SYS-020, REQ-BODY-SYS-027; StR-BODY-EXT-002, StR-BODY-EXT-004; ISO 26262-6 | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-004 | HIL-LIGHT-WELCOME-004, UT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-006 | REQ-BODY-EXT-024, -026, -039, -040; REQ-BODY-SYS-002, REQ-BODY-SYS-005, REQ-BODY-SYS-006 | SCN-LIGHT-WELCOME-005 | HIL-LIGHT-WELCOME-005 |
| REQ-LIGHT-WELCOME-007 | REQ-BODY-EXT-024, REQ-BODY-EXT-039; REQ-BODY-INT-001..010 | SCN-LIGHT-WELCOME-002, SCN-LIGHT-WELCOME-006 | HIL-LIGHT-WELCOME-002, IT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-008 | REQ-BODY-SYS-029; REQ-BODY-EXT-045 | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-006 | IT-LIGHT-WELCOME-001, HIL-LIGHT-WELCOME-003, UT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-009 | REQ-BODY-EXT-025, REQ-BODY-EXT-044; REQ-BODY-SYS-002, REQ-BODY-SYS-007 | SCN-LIGHT-WELCOME-003, SCN-LIGHT-WELCOME-005 | HIL-LIGHT-WELCOME-005, HIL-LIGHT-WELCOME-003 |

### 4.4 SWC-LIGHT-DIAG

| SWC requirement | Body requirement / source | Scenario | Test |
|---|---|---|---|
| REQ-LIGHT-DIAG-001 | REQ-BODY-EXT-033, REQ-BODY-EXT-022; StR-BODY-EXT-005; PP-BODY-002; TI SLVAG33; TI TPS92664-Q1 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002 | HIL-LIGHT-DIAG-001, BENCH-LIGHT-DIAG-001, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-002 | REQ-BODY-EXT-033, REQ-BODY-EXT-032; TI TPS92664-Q1; onsemi NCV7755 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002 | HIL-LIGHT-DIAG-001, BENCH-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-003 | REQ-BODY-EXT-033; PP-BODY-002; TI TIDA034; engineering assumption | SCN-LIGHT-DIAG-002 | BENCH-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-004 | REQ-BODY-EXT-022, REQ-BODY-EXT-028; REQ-BODY-SYS-013; ISO 14229-1:2026; AUTOSAR SWS Dem R20-11 | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-005 | HIL-LIGHT-DIAG-002, IT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-005 | REQ-BODY-EXT-034, REQ-BODY-EXT-035; REQ-BODY-SYS-027; engineering assumption; TI TPS92664-Q1 | SCN-LIGHT-DIAG-004 | BENCH-LIGHT-DIAG-002, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-006 | REQ-BODY-EXT-034; REQ-BODY-SYS-027; TI TPS92664-Q1; onsemi NCV7755; engineering assumption | SCN-LIGHT-DIAG-004 | BENCH-LIGHT-DIAG-002, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-007 | REQ-BODY-EXT-026, REQ-BODY-EXT-032; REQ-BODY-SYS-006, -007, -008, -009; ISO 16750-2:2023 | SCN-LIGHT-DIAG-005 | BENCH-LIGHT-DIAG-003, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-008 | REQ-BODY-EXT-032, REQ-BODY-EXT-035; REQ-BODY-SYS-027; ISO 26262-6; engineering assumption | SCN-LIGHT-DIAG-007, SCN-LIGHT-DIAG-001 | HIL-LIGHT-DIAG-004, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-009 | REQ-BODY-EXT-028, -045; REQ-BODY-SYS-012, REQ-BODY-SYS-014; ISO 14229-1:2026; ISO 14229-7:2022; ISO 15765-2 | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-006 | HIL-LIGHT-DIAG-002, IT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-010 | REQ-BODY-EXT-028, -030, -045; REQ-BODY-SYS-014, REQ-BODY-SYS-029; ISO 14229-1:2026 | SCN-LIGHT-DIAG-006 | HIL-LIGHT-DIAG-003, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-011 | REQ-BODY-EXT-022, REQ-BODY-EXT-033; REQ-BODY-SYS-021, REQ-BODY-SYS-027 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002, SCN-LIGHT-DIAG-004 | HIL-LIGHT-DIAG-001, IT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-012 | REQ-BODY-EXT-028, -029, -045; REQ-BODY-SYS-014; ISO 14229-1:2026; ISO/SAE 21434:2021; UN R155 | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-006, SCN-LIGHT-DIAG-008 | HIL-LIGHT-DIAG-002, HIL-LIGHT-DIAG-003, HIL-LIGHT-DIAG-005 |
| REQ-LIGHT-DIAG-013 | REQ-BODY-EXT-031, REQ-BODY-EXT-045; ISO 17987-1:2025; ISO/SAE 21434:2021; engineering assumption | SCN-LIGHT-DIAG-008; SCN-BODY-EXT-024, SCN-BODY-EXT-028 | HIL-LIGHT-DIAG-005, HIL-LIGHT-DIAG-002 |

## 5. Scenario Coverage Matrix

| Scenario | Title | Linked requirements | Primary tests |
|---|---|---|---|
| SCN-LIGHT-BEAM-001 | Low beam activation from BCM command | REQ-LIGHT-BEAM-001, -003, -010 | HIL-LIGHT-BEAM-001, BENCH-LIGHT-BEAM-001 |
| SCN-LIGHT-BEAM-002 | Automatic low beam activation execution | REQ-LIGHT-BEAM-001, -002, -004, -005, -010 | HIL-LIGHT-BEAM-001, HIL-LIGHT-BEAM-002 |
| SCN-LIGHT-BEAM-003 | Soft-start and fade under cold inrush | REQ-LIGHT-BEAM-003, -006, -010 | BENCH-LIGHT-BEAM-001, HIL-LIGHT-BEAM-003 |
| SCN-LIGHT-BEAM-004 | Communication timeout, low supply voltage and limp-home | REQ-LIGHT-BEAM-004, -005, -006, -010 | HIL-LIGHT-BEAM-002, HIL-LIGHT-BEAM-003, BENCH-LIGHT-BEAM-002 |
| SCN-LIGHT-BEAM-005 | High beam flash, inhibit and safe-off | REQ-LIGHT-BEAM-005, -007, -008, -010 | HIL-LIGHT-BEAM-004 |
| SCN-LIGHT-BEAM-006 | Parking light, fog coordination and configuration fallback | REQ-LIGHT-BEAM-001, -008, -009, -010, -011 | HIL-LIGHT-BEAM-005, IT-LIGHT-BEAM-001 |
| SCN-LIGHT-BEAM-007 | Stop lamp simultaneous activation and hardwired fallback | REQ-LIGHT-BEAM-005, -006, -010, -011 | HIL-LIGHT-BEAM-003, BENCH-LIGHT-BEAM-001 |
| SCN-LIGHT-TURN-001 | Normal turn indication | REQ-LIGHT-TURN-001, -002, -004, -006 | HIL-LIGHT-TURN-001, BENCH-LIGHT-TURN-001 |
| SCN-LIGHT-TURN-002 | Hazard priority, synchronicity and ignition-off operation | REQ-LIGHT-TURN-003, -004, -005, -006, -007, -010 | HIL-LIGHT-TURN-002 |
| SCN-LIGHT-TURN-003 | Turn lamp failure and fast-flash telltale request | REQ-LIGHT-TURN-003, -004, -006 | HIL-LIGHT-TURN-003, IT-LIGHT-TURN-001 |
| SCN-LIGHT-TURN-004 | Request timeout and LED driver link failure | REQ-LIGHT-TURN-001, -007, -008, -010 | HIL-LIGHT-TURN-004 |
| SCN-LIGHT-TURN-005 | Low supply, cold crank and sleep transition | REQ-LIGHT-TURN-002, -009, -010 | BENCH-LIGHT-TURN-001, HIL-LIGHT-TURN-002 |
| SCN-LIGHT-WELCOME-001 | Welcome on unlock with animation | REQ-LIGHT-WELCOME-001, -004, -007, -008 | HIL-LIGHT-WELCOME-001, BENCH-LIGHT-WELCOME-001 |
| SCN-LIGHT-WELCOME-002 | Coming-home and leaving-home with interior courtesy | REQ-LIGHT-WELCOME-002, -005, -006, -007 | HIL-LIGHT-WELCOME-002, IT-LIGHT-WELCOME-001 |
| SCN-LIGHT-WELCOME-003 | Goodbye fade on lock | REQ-LIGHT-WELCOME-003, -009 | HIL-LIGHT-WELCOME-003 |
| SCN-LIGHT-WELCOME-004 | Safety lamp request overrides welcome animation | REQ-LIGHT-WELCOME-001, -003, -005 | HIL-LIGHT-WELCOME-004 |
| SCN-LIGHT-WELCOME-005 | Low battery or power-mode change aborts sequence | REQ-LIGHT-WELCOME-002, -006, -009 | HIL-LIGHT-WELCOME-005 |
| SCN-LIGHT-WELCOME-006 | Invalid configuration and interior lighting unavailable | REQ-LIGHT-WELCOME-006, -007, -008 | IT-LIGHT-WELCOME-001, HIL-LIGHT-WELCOME-003 |
| SCN-LIGHT-DIAG-001 | Open-load and short detection on a critical lamp channel | REQ-LIGHT-DIAG-001, -002, -004, -008, -011 | HIL-LIGHT-DIAG-001, BENCH-LIGHT-DIAG-001 |
| SCN-LIGHT-DIAG-002 | False-DTC avoidance across valid LED loads and fault containment | REQ-LIGHT-DIAG-001, -002, -003, -011 | BENCH-LIGHT-DIAG-001 |
| SCN-LIGHT-DIAG-003 | DTC reading, clearing and UDS access control | REQ-LIGHT-DIAG-004, -009, -012 | HIL-LIGHT-DIAG-002, IT-LIGHT-DIAG-001 |
| SCN-LIGHT-DIAG-004 | Thermal derating and thermal shutdown | REQ-LIGHT-DIAG-005, -006, -011 | BENCH-LIGHT-DIAG-002, HIL-LIGHT-DIAG-001 |
| SCN-LIGHT-DIAG-005 | Supply-voltage excursion and diagnostic freeze | REQ-LIGHT-DIAG-004, -007, -011 | BENCH-LIGHT-DIAG-003 |
| SCN-LIGHT-DIAG-006 | End-of-line lamp test routine | REQ-LIGHT-DIAG-009, -010, -012 | HIL-LIGHT-DIAG-003 |
| SCN-LIGHT-DIAG-007 | Redundancy check for critical lamp channels | REQ-LIGHT-DIAG-002, -004, -008, -011 | HIL-LIGHT-DIAG-004 |
| SCN-LIGHT-DIAG-008 | LIN node auto-addressing and rejection of unauthorized re-addressing | REQ-LIGHT-DIAG-004, -009, -012, -013 | HIL-LIGHT-DIAG-005, HIL-LIGHT-DIAG-002 |

## 6. Use Case Index

| Use case | SWC | Name | Scenarios |
|---|---|---|---|
| UC-LIGHT-BEAM-001 | BEAM | Apply requested exterior lamp mode | SCN-LIGHT-BEAM-001, -005, -006 |
| UC-LIGHT-BEAM-002 | BEAM | Execute automatic light control request | SCN-LIGHT-BEAM-002, SCN-BODY-EXT-012 |
| UC-LIGHT-BEAM-003 | BEAM | Degrade to limp-home on communication loss or low voltage | SCN-LIGHT-BEAM-004, -007 |
| UC-LIGHT-TURN-001 | TURN | Execute turn indicator | SCN-LIGHT-TURN-001, -003, -004, -005 |
| UC-LIGHT-TURN-002 | TURN | Hazard priority and synchronicity | SCN-LIGHT-TURN-002, -004 |
| UC-LIGHT-TURN-003 | TURN | Report turn lamp failure and request fast-flash telltale | SCN-LIGHT-TURN-003, -005 |
| UC-LIGHT-WELCOME-001 | WELCOME | Execute welcome sequence on unlock | SCN-LIGHT-WELCOME-001, -004, -005 |
| UC-LIGHT-WELCOME-002 | WELCOME | Execute coming-home or leaving-home lighting | SCN-LIGHT-WELCOME-002, -005, -006 |
| UC-LIGHT-WELCOME-003 | WELCOME | Goodbye sequence and yield to safety requests | SCN-LIGHT-WELCOME-003, -004, -005, -006 |
| UC-LIGHT-DIAG-001 | DIAG | Detect lamp open or short and trigger degradation | SCN-LIGHT-DIAG-001, -002, -003, -007 |
| UC-LIGHT-DIAG-002 | DIAG | Protect lighting under thermal overload | SCN-LIGHT-DIAG-004, -005 |
| UC-LIGHT-DIAG-003 | DIAG | Workshop diagnostics and DTC management | SCN-LIGHT-DIAG-003, -001, -002, -008 |
| UC-LIGHT-DIAG-004 | DIAG | Execute end-of-line lamp test | SCN-LIGHT-DIAG-006 |
| UC-LIGHT-DIAG-005 | DIAG | LIN node addressing and identity verification | SCN-LIGHT-DIAG-008, SCN-BODY-EXT-024, SCN-BODY-EXT-028 |

## 7. Interface Index

| Interface | Direction | Signal / data | Provider -> Consumer | Defined in |
|---|---|---|---|---|
| IF-LIGHT-BEAM-001 | In | `BcmLampModeReq` (includes brake/stop lamp) | BCM -> BEAM | [SWC-LIGHT-BEAM](swcs/SWC-LIGHT-BEAM.md) |
| IF-LIGHT-BEAM-002 | In | `BcmAutoLightReq` | BCM -> BEAM | SWC-LIGHT-BEAM |
| IF-LIGHT-BEAM-003 | In | `BcmHighBeamInhibit` | BCM/ADAS -> BEAM | SWC-LIGHT-BEAM |
| IF-LIGHT-BEAM-004 | Out | `LampChCtrl` | BEAM -> CDD | SWC-LIGHT-BEAM |
| IF-LIGHT-BEAM-005 | In | `LampChFeedback` | CDD/ADC -> BEAM | SWC-LIGHT-BEAM |
| IF-LIGHT-BEAM-006 | Out | `LampStateReport` | BEAM -> Com/BCM, DIAG | SWC-LIGHT-BEAM |
| IF-LIGHT-BEAM-007 | In/Out (HW) | `LimpHomHw` | BCM/SBC -> LED driver stage | SWC-LIGHT-BEAM |
| IF-LIGHT-BEAM-008 | In | `LampCfgNvM` | NvM -> BEAM | SWC-LIGHT-BEAM |
| IF-LIGHT-TURN-001 | In | `BcmTurnHazardReq` | BCM -> TURN | [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md) |
| IF-LIGHT-TURN-002 | In | `HazardSwitchLocal` | LIN switch/hardwire -> TURN | SWC-LIGHT-TURN |
| IF-LIGHT-TURN-003 | Out | `TurnLampChCtrl` | TURN -> CDD | SWC-LIGHT-TURN |
| IF-LIGHT-TURN-004 | In | `TurnLampChFeedback` | CDD/ADC -> TURN | SWC-LIGHT-TURN |
| IF-LIGHT-TURN-005 | Out | `TurnTelltaleReq` | TURN -> Com/BCM/cluster | SWC-LIGHT-TURN |
| IF-LIGHT-TURN-006 | Out | `TurnStateReport` | TURN -> DIAG, BEAM, Com | SWC-LIGHT-TURN |
| IF-LIGHT-TURN-007 | In | `LampFailureInd` | DIAG -> TURN | SWC-LIGHT-TURN |
| IF-LIGHT-WELCOME-001 | In | `BcmWelcomeTrigger` | BCM -> WELCOME | [SWC-LIGHT-WELCOME](swcs/SWC-LIGHT-WELCOME.md) |
| IF-LIGHT-WELCOME-002 | In | `BcmPowerBatteryStatus` | BCM -> WELCOME | SWC-LIGHT-WELCOME |
| IF-LIGHT-WELCOME-003 | Out | `WelcomeSeqCtrl` | WELCOME -> BEAM/CDD | SWC-LIGHT-WELCOME |
| IF-LIGHT-WELCOME-004 | In | `WelcomeSeqStatus` | CDD/BEAM -> WELCOME | SWC-LIGHT-WELCOME |
| IF-LIGHT-WELCOME-005 | Out | `InteriorCourtesyReq` | WELCOME -> Com/BCM/interior lighting | SWC-LIGHT-WELCOME |
| IF-LIGHT-WELCOME-006 | In | `AnimTableNvM` | NvM -> WELCOME | SWC-LIGHT-WELCOME |
| IF-LIGHT-WELCOME-007 | In | `SafetyLampActive` | BEAM/TURN/DIAG -> WELCOME | SWC-LIGHT-WELCOME |
| IF-LIGHT-DIAG-001 | In | `LampChSense` | CDD/ADC -> DIAG | [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md) |
| IF-LIGHT-DIAG-002 | In | `BoardTempMeas` | ADC/driver -> DIAG | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-003 | In | `SupplyVoltageMeas` | ADC/PMIC -> DIAG | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-004 | Out | `DiagEventDem` | DIAG -> Dem | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-005 | Out | `FaultStatusBroadcast` | DIAG -> BEAM, TURN, WELCOME, Com/BCM | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-006 | Out | `DeratingCmd` | DIAG -> BEAM, TURN, WELCOME, CDD | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-007 | In/Out | `UdsDiagReqResp` | Dcm -> DIAG | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-008 | Out | `ChannelShutdownCmd` | DIAG -> CDD | SWC-LIGHT-DIAG |
| IF-LIGHT-DIAG-009 | Out | `EolTestResult` | DIAG -> Dcm/NvM | SWC-LIGHT-DIAG |

**BCM baseline mapping (LIN).** In the body baseline the BCM is LIN master and the lighting driver is a LIN slave. The BCM-facing requests (`IF-LIGHT-BEAM-001/002/003`, `IF-LIGHT-TURN-001`, `IF-LIGHT-WELCOME-001/002`) are carried in `IF-BCM-LIGHT-001` (event + 20 ms periodic, illustrative; driver defaults all lamps OFF on timeout, power mode OFF or init, except hazard/position kept where required). The feedback flags of `IF-LIGHT-BEAM-006`, `IF-LIGHT-TURN-006` and `IF-LIGHT-DIAG-005` are packed into `IF-BCM-LIGHT-002` (per-lamp on/off, open load, short, over-temperature; 100 ms, timeout 1 s, illustrative). The logical telltale request `IF-LIGHT-TURN-005` is consumed by the BCM, which drives the cluster telltale request via `IF-BCM-LIGHT-004`; the logical interior courtesy request `IF-LIGHT-WELCOME-005` is consumed by the BCM, which owns `IF-BCM-LIGHT-005` (interior lamp request). In the CAN FD variant the same logical signals are E2E-protected CAN FD signals.

## 8. Upstream Body Requirement Coverage and Open Gaps

| Body requirement / block | Covered by SWC requirements | Notes |
|---|---|---|
| `REQ-BODY-EXT-011` (automatic low-beam activation) and `REQ-BODY-EXT-036` (automatic dipped-beam response time) | REQ-LIGHT-BEAM-002, REQ-LIGHT-BEAM-010 | Execution side; the BCM owns the auto-light decision and sensor handling |
| `SCN-BODY-EXT-012` (low beam activation with automatic light control), `SCN-BODY-EXT-013` (ALC boundary) | SCN-LIGHT-BEAM-002, UC-LIGHT-BEAM-002 | Fault injection (light sensor invalid) handled by BCM fallback (`REQ-BODY-EXT-037`); lighting driver holds its last valid state during supervision then fails safe |
| `REQ-BODY-EXT-013` (low beam output control and degradation), `REQ-BODY-EXT-035` (dipped-beam failure tell-tale and limp-home) | REQ-LIGHT-BEAM-001, -006, -007, -011 | Low beam soft-start, fade, voltage compensation, limp-home, high-beam glare inhibit |
| `REQ-BODY-EXT-014`, `-015` (DRL, position, registration plate), `-018` (high beam), `-020` (reversing), `-021` (rear fog) | REQ-LIGHT-BEAM-001, -008 | Lamp precedence, DRL transitions, fog interlocks |
| `REQ-BODY-EXT-019` (stop lamps, ASIL A), `REQ-BODY-EXT-032` (lamp ECU fail-safe, ASIL A), `REQ-BODY-EXT-041` (hazard/ESS) | REQ-LIGHT-BEAM-011, REQ-LIGHT-TURN-005 | Simultaneous stop-lamp switching and hardwired/local fallback paths within 100 ms |
| `REQ-BODY-EXT-016` (turn indicators, ASIL B), `-017` (hazard), `-041` | REQ-LIGHT-TURN-001..006 | Flasher timing, failure handling, synchronicity, hazard priority and ignition-off operation |
| `REQ-BODY-EXT-022`, `-030`, `-042` (failure detection, tell-tale consistency and colours) | REQ-LIGHT-TURN-004, REQ-LIGHT-BEAM-010, REQ-LIGHT-DIAG-004, -011 | Telltale requests and fault status; cluster renders telltales, BCM owns telltale request in the LIN baseline |
| `REQ-BODY-EXT-024` (welcome/goodbye courtesy lighting), `REQ-BODY-EXT-039` (welcome), `REQ-BODY-EXT-040` (goodbye/follow-me-home) | REQ-LIGHT-WELCOME-001..007 | Welcome, goodbye, coming-home/leaving-home, animations, interior courtesy coordination |
| `REQ-BODY-EXT-023` (lighting driver communication loss and limp-home), `REQ-BODY-EXT-032` | REQ-LIGHT-BEAM-005, -006, REQ-LIGHT-TURN-007, -008, REQ-LIGHT-DIAG-007, -008 | Fail-safe state within 100 ms, keep-alive above 6.5 V, 9 V/500 ms restore |
| `REQ-BODY-EXT-025` (sleep/wake), `REQ-BODY-EXT-044` (quiescent current and wake) | REQ-LIGHT-TURN-010, REQ-LIGHT-WELCOME-009, REQ-LIGHT-DIAG-007 | Sleep current <= 100 uA (illustrative), control restored within 200 ms, no replay after wake |
| `REQ-BODY-EXT-026` (low-voltage operation, load shedding, EMC) | REQ-LIGHT-BEAM-004, REQ-LIGHT-TURN-009, REQ-LIGHT-WELCOME-006, REQ-LIGHT-DIAG-007 | Keep brake/turn/position/required low beam above 6.5 V; shed welcome/goodbye first; restore after 9 V for 500 ms |
| `REQ-BODY-EXT-027` (network-loss fail-safe) | REQ-LIGHT-BEAM-005, REQ-LIGHT-TURN-007 | BCM-side fail-safe is in the function page; the lighting driver applies its own fail-safe at request timeout |
| `REQ-BODY-EXT-028` (diagnostic services and healing) | REQ-LIGHT-DIAG-004, -009, -010, -012 | UDS services, DTC healing, EOL routine, access control |
| `REQ-BODY-EXT-029` (security of lighting commands/configuration), `REQ-BODY-EXT-045` (diagnostic and re-addressing protection) | REQ-LIGHT-BEAM-009, REQ-LIGHT-WELCOME-008, REQ-LIGHT-DIAG-012, -013 | Integrity checks, production lock, authentication, rejection logging |
| `REQ-BODY-EXT-031` (LIN lamp node discovery and auto-addressing) | REQ-LIGHT-DIAG-013 | Acceptance of assigned logical address, identity/position/number verification within 500 ms of wake, DTC on mismatch |
| `REQ-BODY-EXT-033` (LED open-load and short detection, 200 ms) | REQ-LIGHT-DIAG-001, -002, -003, -008, -011 | Detection within 200 ms (illustrative), channel isolation, distinct DTCs with snapshots |
| `REQ-BODY-EXT-034` (thermal protection) | REQ-LIGHT-DIAG-005, -006 | Thermal warning/derating, shutdown, automatic recovery with hysteresis |
| `REQ-BODY-SYS-012`, `-013`, `-014` | REQ-LIGHT-DIAG-004, -009, -010, -012 | UDS services, DTC storage/snapshot/healing, diagnostic access control |
| `REQ-BODY-SYS-020`, `-021` | REQ-LIGHT-BEAM-005, -010, REQ-LIGHT-TURN-007, REQ-LIGHT-WELCOME-005, REQ-LIGHT-DIAG-011 | Signal timeout/invalid handling and E2E/integrity protection |
| `REQ-BODY-SYS-027` | REQ-LIGHT-BEAM-006, REQ-LIGHT-TURN-008, REQ-LIGHT-WELCOME-005, REQ-LIGHT-DIAG-005, -006, -008 | Safe state on actuator fault; thermal and limp-home reactions |
| `REQ-BODY-SYS-028` | REQ-LIGHT-BEAM-010, REQ-LIGHT-TURN-004, REQ-LIGHT-DIAG-011 | Telltale and driver notification requests (cluster renders) |
| `REQ-BODY-SYS-029` | REQ-LIGHT-BEAM-009, REQ-LIGHT-WELCOME-008, REQ-LIGHT-DIAG-010 | Variant coding and configuration integrity |
| `REQ-BODY-INT-001..010` (interior lighting function page) | REQ-LIGHT-WELCOME-007 | Only the courtesy coordination request; interior lighting behaviour is owned by the interior lighting function page |

**Open gaps / follow-ups**

- Reconcile the illustrative values in [README.md](README.md) and [working-concept.md](working-concept.md) with the body baseline: quiescent current <= 100 uA and 200 ms wake restore (`REQ-BODY-EXT-044`), 6.5 V keep-alive / 9 V for 500 ms restore (`REQ-BODY-EXT-026`, `-032`), 200 ms open-load detection (`REQ-BODY-EXT-033`) and 100 ms fail-safe state (`REQ-BODY-EXT-032`) are already aligned; confirm the remaining illustrative thermal thresholds, current budget and fade times against the selected LED/driver BOM and OEM specification.
- Confirm the ASIL allocations (interim baseline: B for low beam and turn chains, A for stop lamps and lamp-ECU fail-safe, QM for comfort/diagnostics) against the body HARA (`REQ-BODY-SYS-024`, `-025`, `-026`) before design freeze.
- Add V-model traceability links (`UTP`/`ITP`/`STP`) for any feature under `specs/` that implements these lighting requirements (for example an auto-light-control or matrix-headlamp feature); this file uses handbook-level test IDs only.
- Confirm the LIN topology and auto-addressing scheme (daisy-chain node discovery) against the target vehicle wiring and the BCM implementation; the current baseline supports both the LIN slave topology of [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) and a CAN FD zonal variant.
- Confirm the diagnostic lamp override and EOL access policy with the OEM cybersecurity/diagnostics specification (ISO/SAE 21434, UN R155, ISO 14229-1).

## 9. References

All URLs accessed 2026-12-25.

- Body domain entry page: [book/02-domains/body/README.md](../../book/02-domains/body/README.md)
- Exterior lighting function page: [exterior-lighting.md](../../book/02-domains/body/03-functions/exterior-lighting.md)
- Exterior lighting deep dive: [exterior-lighting.md](../../book/02-domains/body/deep-dives/exterior-lighting.md)
- Interior lighting function page: [interior-lighting.md](../../book/02-domains/body/03-functions/interior-lighting.md)
- Body interfaces page: [06-interfaces/README.md](../../book/02-domains/body/06-interfaces/README.md)
- Body diagnostics page: [07-diagnostics/README.md](../../book/02-domains/body/07-diagnostics/README.md)
- Body requirements catalogue: [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md)
- Body stakeholder needs: [stakeholder-needs.md](../../book/02-domains/body/04-requirements/stakeholder-needs.md)
- Body traceability overview: [traceability.md](../../book/02-domains/body/04-requirements/traceability.md)
- Central traceability matrix: [traceability-matrix.md](../../book/04-requirements/traceability-matrix.md)
- BCM lighting SWC: [SWC-BCM-LIGHT.md](../bcm/swcs/SWC-BCM-LIGHT.md)
- Platform diagnostics: [uds-services.md](../../book/03-platform/diagnostics/uds-services.md), [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md)
- Problem pattern PP-BODY-002: [PP-BODY-002-exterior-led-open-load-false-dtc.md](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)
- UN Regulation No. 48: <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng>
- UNECE addenda Regulations 141-160 (UN R148, R149): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160>
- UNECE addenda Regulations 121-140 (UN R121): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140>
- ISO 14229-1:2026 (UDS): <https://www.iso.org/standard/87962.html>
- ISO 14229-7:2022 (UDSonLIN): <https://www.iso.org/standard/81381.html>
- ISO 15765-2 (DoCAN): <https://www.iso.org/standard/66574.html>
- ISO 17987-1:2025 (LIN): <https://www.iso.org/standard/85125.html>
- ISO 16750-2:2023 (electrical loads): <https://www.iso.org/standard/76119.html>
- ISO 16750-4:2023 (climatic loads): <https://www.iso.org/standard/77580.html>
- ISO 26262-3:2018 / -6:2018: <https://www.iso.org/standard/68385.html>, <https://www.iso.org/standard/68388.html>
- ISO/SAE 21434:2021: <https://www.iso.org/standard/70918.html>
- UN Regulation No. 155: <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security>
- AUTOSAR SWS Diagnostic Event Manager R20-11: <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf>
- TI TPS92664-Q1 (vendor): <https://www.ti.com/product/TPS92664-Q1>
- onsemi NCV7755 (vendor): <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf>
- TI SLVAG33 (vendor): <https://www.ti.com/lit/pdf/SLVAG33>
- TI TIDA034 (vendor): <https://www.ti.com/lit/an/tida034/tida034.pdf>
