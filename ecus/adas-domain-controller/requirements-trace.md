# ECU-ADAS-DC Requirements Traceability

**ECU ID:** ECU-ADAS-DC  
**Scope:** SWC requirement -> upstream domain/standard source -> scenario -> use case -> verification test, with coverage summary and V-model bridge note.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

This matrix consolidates the requirement, scenario and interface blocks defined in the four SWC pages of `ECU-ADAS-DC`: [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md) and [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md). ID ownership: `REQ-ADAS-PERCEPT-001..012`, `REQ-ADAS-PLAN-001..012`, `REQ-ADAS-VIF-001..014`, `REQ-ADAS-DMS-001..012`; scenarios `SCN-ADAS-<SWC>-NNN`; use cases `UC-ADAS-<SWC>-NNN`; interfaces `IF-ADAS-<SWC>-NNN`. IDs are immutable and unique across the repository; do not renumber or reuse them. Requirements are currently **Draft** and all ASIL allocations are **illustrative engineering assumptions pending the vehicle HARA** (ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25).

## 1. Coverage Summary

| SWC | Requirements | Scenarios | Use cases | Interfaces | ASIL distribution (illustrative) | Primary verification |
|---|---|---|---|---|---|---|
| SWC-ADAS-PERCEPT | 12 (`REQ-ADAS-PERCEPT-001..012`) | 8 (`SCN-ADAS-PERCEPT-001..008`) | 4 (`UC-ADAS-PERCEPT-001..004`) | 9 (`IF-ADAS-PERCEPT-001..009`) | B = 11, QM = 1 | SIL/HIL sensor injection, timing, spoof/plausibility, privacy none, UDS diagnostics |
| SWC-ADAS-PLAN | 12 (`REQ-ADAS-PLAN-001..012`) | 8 (`SCN-ADAS-PLAN-001..008`) | 4 (`UC-ADAS-PLAN-001..004`) | 11 (`IF-ADAS-PLAN-001..011`) | D = 10, B = 1, QM = 1 | SIL vehicle model, HIL ACC/AEB/override/ODD/monitor fault injection, proving ground |
| SWC-ADAS-VIF | 14 (`REQ-ADAS-VIF-001..014`) | 9 (`SCN-ADAS-VIF-001..009`) | 4 (`UC-ADAS-VIF-001..004`) | 9 (`IF-ADAS-VIF-001..009`) | D = 11, B = 2, QM = 1 | HIL CAN FD/SOME/IP/E2E, arbitration/firewall, security fuzzing, vehicle integration |
| SWC-ADAS-DMS | 12 (`REQ-ADAS-DMS-001..012`) | 8 (`SCN-ADAS-DMS-001..008`) | 4 (`UC-ADAS-DMS-001..004`) | 7 (`IF-ADAS-DMS-001..007`) | B = 10, QM = 2 | SIL/HIL video replay, IR/occlusion/warning tests, privacy audit, security tests, vehicle trials |
| **Total** | **50** | **33** | **16** | **36** | **D = 21, B = 24, QM = 5** | Every requirement has at least one linked scenario and planned test |

**Requirement-type coverage (illustrative).** The 50 requirements cover functional behaviour (for example REQ-ADAS-PERCEPT-003 fusion, REQ-ADAS-PLAN-002/003/004 ACC/LKA/AEB, REQ-ADAS-VIF-004 arbitration, REQ-ADAS-DMS-002 classification), performance/timing (REQ-ADAS-PERCEPT-002/012, REQ-ADAS-PLAN-010, REQ-ADAS-VIF-013, REQ-ADAS-DMS-011), safety (REQ-ADAS-PLAN-005/006/007/008, REQ-ADAS-VIF-005/006/007/010/014), SOTIF (REQ-ADAS-PERCEPT-007, REQ-ADAS-DMS-007), security (REQ-ADAS-PERCEPT-009, REQ-ADAS-PLAN-012, REQ-ADAS-VIF-010/011, REQ-ADAS-DMS-009), diagnostics (REQ-ADAS-PERCEPT-011, REQ-ADAS-PLAN-011, REQ-ADAS-VIF-012, REQ-ADAS-DMS-010), configuration (REQ-ADAS-PERCEPT-010, REQ-ADAS-PLAN-012, REQ-ADAS-VIF-011, REQ-ADAS-DMS-012), interface (all SWC interface/port requirements and E2E/feedback requirements), privacy/regulatory (REQ-ADAS-DMS-005/008), and electrical/startup behavior (REQ-ADAS-VIF-014; power/thermal details in [working-concept.md](working-concept.md)).

## 2. Detailed Trace Matrix

### 2.1 SWC-ADAS-PERCEPT

Upstream files: [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [ADAS domain README](../../book/02-domains/adas/README.md), [architecture.md](architecture.md).

| Requirement | Title | ASIL (illustrative) | Upstream source | Linked scenario(s) | Use case(s) | Verification / planned tests | Status |
|---|---|---|---|---|---|---|---|
| REQ-ADAS-PERCEPT-001 | Multi-modal ingestion and timestamping | B | ADAS README section 3 (perception); engineering assumption | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-006 | UC-ADAS-PERCEPT-001, UC-ADAS-PERCEPT-002 | HIL-PERCEPT-001, UT-PERCEPT-001 | Draft |
| REQ-ADAS-PERCEPT-002 | Time alignment and sync supervision | B | IEEE 802.1AS; AUTOSAR Time Sync over Ethernet; ISO 21448:2022; engineering assumption | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-002 | UC-ADAS-PERCEPT-001, UC-ADAS-PERCEPT-002 | HIL-PERCEPT-001, UT-PERCEPT-001 | Draft |
| REQ-ADAS-PERCEPT-003 | Detection, tracking and fusion | B | ADAS README section 3 (sensor fusion); Kalman filter reference (illustrative algorithm); engineering assumption | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-003 | UC-ADAS-PERCEPT-001, UC-ADAS-PERCEPT-003 | UT-PERCEPT-002, SIL-PERCEPT-001, HIL-PERCEPT-001 | Draft |
| REQ-ADAS-PERCEPT-004 | Cross-modality plausibility and phantom rejection | B | ISO 21448:2022; ADAS README sections 5.1/5.2; Phantom of the ADAS (ACM CCS 2020) | SCN-ADAS-PERCEPT-003, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-005 | UC-ADAS-PERCEPT-002, UC-ADAS-PERCEPT-003 | UT-PERCEPT-003, HIL-PERCEPT-004, SEC-PERCEPT-001 | Draft |
| REQ-ADAS-PERCEPT-005 | Sensor health supervision | B | ADAS README sections 3/5.1; engineering assumption (debounce 200-500 ms illustrative) | SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-007 | UC-ADAS-PERCEPT-002, UC-ADAS-PERCEPT-004 | UT-PERCEPT-004, HIL-PERCEPT-002, HIL-PERCEPT-003 | Draft |
| REQ-ADAS-PERCEPT-006 | Degradation management | B | ADAS README section 5.1 degradation table; ISO 21448:2022 | SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-008 | UC-ADAS-PERCEPT-002, UC-ADAS-PERCEPT-004 | HIL-PERCEPT-002, HIL-PERCEPT-006, SIL-PERCEPT-001 | Draft |
| REQ-ADAS-PERCEPT-007 | SOTIF triggering-condition reporting | B | ISO 21448:2022; ADAS README section 5.1; TUV SUD SOTIF whitepaper | SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006 | UC-ADAS-PERCEPT-002 | HIL-PERCEPT-003, SIL-PERCEPT-001 | Draft |
| REQ-ADAS-PERCEPT-008 | Environment-model publication and freshness | B | AUTOSAR E2E Protocol; ADAS README section 5.1; engineering assumption | SCN-ADAS-PERCEPT-001, SCN-ADAS-PERCEPT-002, SCN-ADAS-PERCEPT-003, SCN-ADAS-PERCEPT-004, SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-008 | UC-ADAS-PERCEPT-001, UC-ADAS-PERCEPT-002, UC-ADAS-PERCEPT-003 | IT-PERCEPT-002, HIL-PERCEPT-001, HIL-PERCEPT-006 | Draft |
| REQ-ADAS-PERCEPT-009 | Secure sensor input validation | B | ISO/SAE 21434:2021; ADAS README section 5.2; AUTOSAR E2E Protocol | SCN-ADAS-PERCEPT-005 | UC-ADAS-PERCEPT-003 | SEC-PERCEPT-001, HIL-PERCEPT-004 | Draft |
| REQ-ADAS-PERCEPT-010 | Calibration and model version validation | B | ADAS README sections 5.3/5.4; UNECE R156 (EUR-Lex 2021/388); engineering assumption | SCN-ADAS-PERCEPT-007 | UC-ADAS-PERCEPT-004 | UT-PERCEPT-005, HIL-PERCEPT-005, IT-PERCEPT-003 | Draft |
| REQ-ADAS-PERCEPT-011 | Diagnostics and calibration routines | QM | ISO 14229-1:2026; ISO 13400-2:2025; ADAS README section 5.3 | SCN-ADAS-PERCEPT-006, SCN-ADAS-PERCEPT-007 | UC-ADAS-PERCEPT-002, UC-ADAS-PERCEPT-004 | IT-PERCEPT-003, HIL-PERCEPT-005 | Draft |
| REQ-ADAS-PERCEPT-012 | Timing budget and deadline supervision | B | ADAS README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | SCN-ADAS-PERCEPT-008 | UC-ADAS-PERCEPT-002 | HIL-PERCEPT-006, UT-PERCEPT-004 | Draft |

### 2.2 SWC-ADAS-PLAN

Upstream files: [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [ADAS domain README](../../book/02-domains/adas/README.md), [chassis domain](../../book/02-domains/chassis/README.md), [powertrain domain](../../book/02-domains/powertrain/README.md), [architecture.md](architecture.md).

| Requirement | Title | ASIL (illustrative) | Upstream source | Linked scenario(s) | Use case(s) | Verification / planned tests | Status |
|---|---|---|---|---|---|---|---|
| REQ-ADAS-PLAN-001 | Dynamically feasible trajectory generation | D | ADAS README sections 3/5.1; chassis README; engineering assumption | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-002 | UT-PLAN-001, SIL-PLAN-001, HIL-PLAN-001 | Draft |
| REQ-ADAS-PLAN-002 | ACC longitudinal planning interface | D | ADAS README sections 3/5.1; SAE J3016 (L1/L2 scope); engineering assumption | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-003 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-003 | HIL-PLAN-001, SIL-PLAN-001, vehicle test | Draft |
| REQ-ADAS-PLAN-003 | LKA lateral planning interface | D | ADAS README sections 3/5.1; chassis EPS interface; engineering assumption | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004 | UC-ADAS-PLAN-003, UC-ADAS-PLAN-001 | UT-PLAN-002, HIL-PLAN-002, SIL-PLAN-001, vehicle test | Draft |
| REQ-ADAS-PLAN-004 | AEB deceleration planning interface | D | ADAS README sections 3/5.1 (AEB HARA example); chassis README; engineering assumption | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-005 | UC-ADAS-PLAN-002, UC-ADAS-PLAN-004 | UT-PLAN-002, HIL-PLAN-003, SIL-PLAN-001, proving-ground test | Draft |
| REQ-ADAS-PLAN-005 | Planning safety guard and monitor handshake | D | ISO 26262-9:2018; ADAS README section 5.1; NXP safety processor example | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-002, UC-ADAS-PLAN-004 | UT-PLAN-004, IT-PLAN-002, HIL-PLAN-002, HIL-PLAN-005 | Draft |
| REQ-ADAS-PLAN-006 | Fail-safe request timing and zero-request default | D | ADAS README section 5.1; AUTOSAR E2E Protocol; ISO 26262-3:2018; engineering assumption | SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-006, SCN-ADAS-PLAN-008 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-002, UC-ADAS-PLAN-003, UC-ADAS-PLAN-004 | UT-PLAN-004, HIL-PLAN-002, HIL-PLAN-006 | Draft |
| REQ-ADAS-PLAN-007 | ODD and driver-state supervision | D | ISO 21448:2022; SAE J3016_202609; UN R157 01 series; ADAS README section 5.1; engineering assumption | SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-003 | HIL-PLAN-004, SIL-PLAN-001 | Draft |
| REQ-ADAS-PLAN-008 | Driver override priority | D | UN R157 01 series (driver override); chassis README (driver/chassis authority); ADAS README section 5.1; engineering assumption | SCN-ADAS-PLAN-003, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-007 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-003 | UT-PLAN-003, HIL-PLAN-002, vehicle test | Draft |
| REQ-ADAS-PLAN-009 | E2E-protected motion request and freshness | D | AUTOSAR E2E Protocol; ADAS README section 5.1; engineering assumption | SCN-ADAS-PLAN-001, SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-006 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-002, UC-ADAS-PLAN-003, UC-ADAS-PLAN-004 | UT-PLAN-004, IT-PLAN-002, HIL-PLAN-002 | Draft |
| REQ-ADAS-PLAN-010 | Planning timing budget and deadline supervision | D | ADAS README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-008 | UC-ADAS-PLAN-002, UC-ADAS-PLAN-003, UC-ADAS-PLAN-004 | UT-PLAN-003, HIL-PLAN-006 | Draft |
| REQ-ADAS-PLAN-011 | Diagnostics and event recording | QM | ADAS README sections 5.1/5.3/5.4; ISO 14229-1:2026; engineering assumption | SCN-ADAS-PLAN-002, SCN-ADAS-PLAN-004, SCN-ADAS-PLAN-006, SCN-ADAS-PLAN-007 | UC-ADAS-PLAN-001, UC-ADAS-PLAN-002, UC-ADAS-PLAN-003 | IT-PLAN-003, HIL-PLAN-004 | Draft |
| REQ-ADAS-PLAN-012 | Signed configuration and authenticated changes | B | ISO/SAE 21434:2021; UNECE R156 (EUR-Lex 2021/388); ADAS README sections 5.2/5.4; engineering assumption | SCN-ADAS-PLAN-005, SCN-ADAS-PLAN-006 | UC-ADAS-PLAN-002, UC-ADAS-PLAN-004 | UT-PLAN-005, SEC-PLAN-001, HIL-PLAN-005 | Draft |

### 2.3 SWC-ADAS-VIF

Upstream files: [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md), [ADAS domain README](../../book/02-domains/adas/README.md), [chassis domain](../../book/02-domains/chassis/README.md), [powertrain domain](../../book/02-domains/powertrain/README.md), [body domain](../../book/02-domains/body/README.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).

| Requirement | Title | ASIL (illustrative) | Upstream source | Linked scenario(s) | Use case(s) | Verification / planned tests | Status |
|---|---|---|---|---|---|---|---|
| REQ-ADAS-VIF-001 | Vehicle state acquisition and validation | D | ADAS README section 1.3; chassis/powertrain READMEs; body `REQ-BODY-SYS-020` (timeout baseline); engineering assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-003, SCN-ADAS-VIF-006, SCN-ADAS-VIF-009 | UC-ADAS-VIF-001, UC-ADAS-VIF-004 | UT-VIF-001, HIL-VIF-001, IT-VIF-001 | Draft |
| REQ-ADAS-VIF-002 | CAN FD E2E interface | D | AUTOSAR E2E Protocol; ISO 11898-2; ISO 15765-2; body `REQ-BODY-SYS-021` (analogous E2E baseline); ADCU ASIL assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002, SCN-ADAS-VIF-003 | UC-ADAS-VIF-001, UC-ADAS-VIF-002, UC-ADAS-VIF-004 | UT-VIF-004, HIL-VIF-003, IT-VIF-001 | Draft |
| REQ-ADAS-VIF-003 | SOME/IP vehicle service interface | D | AUTOSAR SOME/IP Protocol PRS; AP Communication Management; ADAS README section 1.3; engineering assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-004 | UC-ADAS-VIF-001, UC-ADAS-VIF-004 | HIL-VIF-004, IT-VIF-002 | Draft |
| REQ-ADAS-VIF-004 | Motion-request arbitration priority | D | ADAS README section 1.3; chassis/powertrain READMEs; engineering assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002, SCN-ADAS-VIF-006, SCN-ADAS-VIF-009 | UC-ADAS-VIF-001, UC-ADAS-VIF-002, UC-ADAS-VIF-004 | UT-VIF-002, HIL-VIF-002 | Draft |
| REQ-ADAS-VIF-005 | Actuator firewall and safety release | D | ISO 26262-9:2018; ADAS README section 5.1; body `REQ-BODY-SYS-026` (FFI baseline); engineering assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-005 | UC-ADAS-VIF-001, UC-ADAS-VIF-003 | UT-VIF-003, HIL-VIF-005, SEC-VIF-001 | Draft |
| REQ-ADAS-VIF-006 | Driver override and chassis authority | D | UN R157 01 series; chassis README; ADAS README section 5.1; engineering assumption | SCN-ADAS-VIF-002 | UC-ADAS-VIF-002 | UT-VIF-002, HIL-VIF-002, VEH-VIF-001 | Draft |
| REQ-ADAS-VIF-007 | Stale input and actuator feedback handling | D | ADAS README section 5.1 degradation table; chassis README; engineering assumption | SCN-ADAS-VIF-003, SCN-ADAS-VIF-004, SCN-ADAS-VIF-007, SCN-ADAS-VIF-009 | UC-ADAS-VIF-001, UC-ADAS-VIF-004 | UT-VIF-004, HIL-VIF-003, HIL-VIF-004, HIL-VIF-006 | Draft |
| REQ-ADAS-VIF-008 | Body/BCM request forwarding and state integration | B | Body README; body catalogue `REQ-BODY-SYS-028`, `REQ-BODY-SYS-020`; ADAS README section 1.3; engineering assumption | SCN-ADAS-VIF-006, SCN-ADAS-VIF-007 | UC-ADAS-VIF-004 | IT-VIF-003, HIL-VIF-004, HIL-VIF-006 | Draft |
| REQ-ADAS-VIF-009 | Vehicle feedback publication | D | ADAS README sections 1.3/5.1; engineering assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002, SCN-ADAS-VIF-006, SCN-ADAS-VIF-009 | UC-ADAS-VIF-001, UC-ADAS-VIF-002, UC-ADAS-VIF-004 | IT-VIF-004, HIL-VIF-001 | Draft |
| REQ-ADAS-VIF-010 | Gateway and FFI boundary | D | ADAS README section 5.2; ISO/SAE 21434:2021; body `REQ-BODY-SYS-026` (FFI baseline); UNECE R155; engineering assumption | SCN-ADAS-VIF-005 | UC-ADAS-VIF-003 | UT-VIF-003, HIL-VIF-005, SEC-VIF-001 | Draft |
| REQ-ADAS-VIF-011 | Diagnostic authentication and signed policy | B | ISO 14229-1:2026; ISO/SAE 21434:2021; UNECE R155; ADAS README section 5.2; engineering assumption | SCN-ADAS-VIF-005, SCN-ADAS-VIF-008 | UC-ADAS-VIF-003 | SEC-VIF-001, HIL-VIF-005 | Draft |
| REQ-ADAS-VIF-012 | Diagnostic trouble codes and freeze frames | QM | ISO 14229-1:2026; ISO 13400-2:2025; ADAS README section 5.3; engineering assumption | SCN-ADAS-VIF-003, SCN-ADAS-VIF-004, SCN-ADAS-VIF-005, SCN-ADAS-VIF-008, SCN-ADAS-VIF-009 | UC-ADAS-VIF-001, UC-ADAS-VIF-003, UC-ADAS-VIF-004 | IT-VIF-004, HIL-VIF-003, HIL-VIF-004, HIL-VIF-005 | Draft |
| REQ-ADAS-VIF-013 | Forwarding timing and jitter | D | ADAS README section 3 timing discussion; engineering assumption | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002 | UC-ADAS-VIF-001, UC-ADAS-VIF-002 | HIL-VIF-001, UT-VIF-002 | Draft |
| REQ-ADAS-VIF-014 | Low-voltage and startup inhibit | D | ISO 16750-2:2023; ADAS README section 5.1; engineering assumption | SCN-ADAS-VIF-007 | UC-ADAS-VIF-004 | UT-VIF-005, HIL-VIF-006 | Draft |

### 2.4 SWC-ADAS-DMS

Upstream files: [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md), [ADAS domain README](../../book/02-domains/adas/README.md), EU GSR 2019/2144 and delegated regulation 2021/1341, GDPR, [architecture.md](architecture.md).

| Requirement | Title | ASIL (illustrative) | Upstream source | Linked scenario(s) | Use case(s) | Verification / planned tests | Status |
|---|---|---|---|---|---|---|---|
| REQ-ADAS-DMS-001 | IR camera capture and illumination control | B | ADAS README sections 2/3; engineering assumption | SCN-ADAS-DMS-001, SCN-ADAS-DMS-004 | UC-ADAS-DMS-001, UC-ADAS-DMS-003 | UT-DMS-001, HIL-DMS-001, bench optical/IR test | Draft |
| REQ-ADAS-DMS-002 | Gaze, head pose and fatigue/distraction classification | B | EU GSR 2019/2144 (DDAW/ADDW scope); EU 2021/1341; ISO 21448:2022; ISO/PAS 8800:2024; ADAS README section 3 | SCN-ADAS-DMS-001, SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-008 | UC-ADAS-DMS-001, UC-ADAS-DMS-002, UC-ADAS-DMS-003 | UT-DMS-002, SIL-DMS-001, HIL-DMS-002, HIL-DMS-004, diverse-driver matrix | Draft |
| REQ-ADAS-DMS-003 | Time filtering, debounce and hysteresis | B | ISO 21448:2022; EU 2021/1341 framework; engineering assumption (timers illustrative) | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003 | UC-ADAS-DMS-002 | UT-DMS-003, HIL-DMS-002 | Draft |
| REQ-ADAS-DMS-004 | Driver-state service publication | B | AUTOSAR E2E Protocol; ADAS README sections 3/5.1; engineering assumption | SCN-ADAS-DMS-001, SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-004, SCN-ADAS-DMS-005 | UC-ADAS-DMS-001, UC-ADAS-DMS-002, UC-ADAS-DMS-003 | IT-DMS-001, HIL-DMS-001, HIL-DMS-005 | Draft |
| REQ-ADAS-DMS-005 | Drowsiness, distraction and unavailable warnings | B | EU GSR 2019/2144 Article 6 and recital 10; EU 2021/1341; ADAS README section 3 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-004, SCN-ADAS-DMS-008 | UC-ADAS-DMS-002, UC-ADAS-DMS-003 | IT-DMS-002, HIL-DMS-002, HIL-DMS-003, HIL-DMS-004 | Draft |
| REQ-ADAS-DMS-006 | Sensor failure and fallback | B | ISO 21448:2022; ADAS README sections 3/5.1; engineering assumption | SCN-ADAS-DMS-004, SCN-ADAS-DMS-005, SCN-ADAS-DMS-008 | UC-ADAS-DMS-003 | UT-DMS-004, HIL-DMS-003, SIL-DMS-001 | Draft |
| REQ-ADAS-DMS-007 | SOTIF triggering-condition monitoring | B | ISO 21448:2022; TUV SUD SOTIF whitepaper; ADAS README section 5.1 | SCN-ADAS-DMS-004, SCN-ADAS-DMS-008 | UC-ADAS-DMS-003 | HIL-DMS-004, SIL-DMS-001, vehicle trials | Draft |
| REQ-ADAS-DMS-008 | Privacy by design and data minimisation | QM | EU GSR 2019/2144 Article 6(3) and recital 10; GDPR; engineering assumption | SCN-ADAS-DMS-001, SCN-ADAS-DMS-006 | UC-ADAS-DMS-001, UC-ADAS-DMS-004 | PRIV-DMS-001, IT-DMS-003, code review | Draft |
| REQ-ADAS-DMS-009 | Model/config integrity and camera tamper detection | B | ISO/SAE 21434:2021; UNECE R155; ADAS README section 5.2; engineering assumption | SCN-ADAS-DMS-007 | UC-ADAS-DMS-004 | SEC-DMS-001, UT-DMS-005 | Draft |
| REQ-ADAS-DMS-010 | Diagnostics and privacy audit events | QM | ISO 14229-1:2026; ISO 13400-2:2025; EU GSR 2019/2144 Article 6(3); ADAS README section 5.3 | SCN-ADAS-DMS-002, SCN-ADAS-DMS-003, SCN-ADAS-DMS-005, SCN-ADAS-DMS-006, SCN-ADAS-DMS-007 | UC-ADAS-DMS-001, UC-ADAS-DMS-002, UC-ADAS-DMS-003, UC-ADAS-DMS-004 | IT-DMS-003, HIL-DMS-006, PRIV-DMS-001 | Draft |
| REQ-ADAS-DMS-011 | Timing budget and deadline supervision | B | ADAS README section 3 timing discussion; AUTOSAR Platform Health Management; engineering assumption | SCN-ADAS-DMS-001, SCN-ADAS-DMS-004, SCN-ADAS-DMS-005 | UC-ADAS-DMS-001, UC-ADAS-DMS-003 | UT-DMS-004, HIL-DMS-005 | Draft |
| REQ-ADAS-DMS-012 | Configuration and calibration validation | B | ISO/SAE 21434:2021; UNECE R156 (EUR-Lex 2021/388); ADAS README sections 5.3/5.4; engineering assumption | SCN-ADAS-DMS-007 | UC-ADAS-DMS-004 | UT-DMS-005, HIL-DMS-006, SEC-DMS-001 | Draft |

### 2.5 Interface Trace (IF-ADAS-*)

Each interface is defined once in the owning SWC port table; this inventory closes the `IF-ADAS-*` trace. Direction is relative to the owning SWC.

| IF ID | SWC | Port and direction | Content | Provider -> Consumer | Related requirement(s) |
|---|---|---|---|---|---|
| IF-ADAS-PERCEPT-001 | PERCEPT | P-CamFrames (in) | `CameraFrameSet` | Camera drivers/IO -> PERCEPT | REQ-ADAS-PERCEPT-001 |
| IF-ADAS-PERCEPT-002 | PERCEPT | P-RadarObjects (in) | `RadarDetectionSet` | Radar ECUs -> PERCEPT | REQ-ADAS-PERCEPT-001 |
| IF-ADAS-PERCEPT-003 | PERCEPT | P-LidarPoints (in) | `LidarPointCloud` | LiDAR sensors -> PERCEPT | REQ-ADAS-PERCEPT-001 |
| IF-ADAS-PERCEPT-004 | PERCEPT | P-UltrasonicRanges (in) | `UltrasonicRangeSet` | Parking ECU -> PERCEPT | REQ-ADAS-PERCEPT-001 |
| IF-ADAS-PERCEPT-005 | PERCEPT | P-TimeBase (in) | `TimeBaseStatus` | Platform Time Sync/Ethernet -> PERCEPT | REQ-ADAS-PERCEPT-002, REQ-ADAS-PERCEPT-006 |
| IF-ADAS-PERCEPT-006 | PERCEPT | P-EgoMotion (in) | `VehicleMotionState` | SWC-ADAS-VIF -> PERCEPT | REQ-ADAS-PERCEPT-003 |
| IF-ADAS-PERCEPT-007 | PERCEPT | P-FusedEnvironmentModel (out) | `FusedEnvironmentModel` | PERCEPT -> PLAN/safety monitor | REQ-ADAS-PERCEPT-003, REQ-ADAS-PERCEPT-008 |
| IF-ADAS-PERCEPT-008 | PERCEPT | P-SensorHealth (out) | `SensorHealthStatus` | PERCEPT -> PLAN/VIF/diagnostics | REQ-ADAS-PERCEPT-005, REQ-ADAS-PERCEPT-006, REQ-ADAS-PERCEPT-007, REQ-ADAS-PERCEPT-011 |
| IF-ADAS-PERCEPT-009 | PERCEPT | P-Calibration (in) | `PerceptionConfiguration` | Persistency/UCM -> PERCEPT | REQ-ADAS-PERCEPT-010 |
| IF-ADAS-PLAN-001 | PLAN | P-FusedEnvironmentModel (in) | `FusedEnvironmentModel` | PERCEPT -> PLAN | REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-002, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-006 |
| IF-ADAS-PLAN-002 | PLAN | P-SensorHealth (in) | `SensorHealthStatus` | PERCEPT -> PLAN | REQ-ADAS-PLAN-007 |
| IF-ADAS-PLAN-003 | PLAN | P-DriverState (in) | `DriverState` | DMS -> PLAN | REQ-ADAS-PLAN-007 |
| IF-ADAS-PLAN-004 | PLAN | P-VehicleMotionState (in) | `VehicleMotionState` | VIF -> PLAN | REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-007 |
| IF-ADAS-PLAN-005 | PLAN | P-DriverInput (in) | `DriverInput` | VIF -> PLAN | REQ-ADAS-PLAN-008 |
| IF-ADAS-PLAN-006 | PLAN | P-MotionRequest (out) | `MotionRequest` | PLAN -> safety-island monitor/VIF | REQ-ADAS-PLAN-001, REQ-ADAS-PLAN-004, REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-009 |
| IF-ADAS-PLAN-007 | PLAN | P-SafetyApproval (in) | `SafetyApproval` | Independent safety-island monitor -> PLAN | REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-006 |
| IF-ADAS-PLAN-008 | PLAN | P-FeatureStatus (out) | `FeatureStatus` / `HmiRequest` | PLAN -> VIF/HMI | REQ-ADAS-PLAN-007, REQ-ADAS-PLAN-011 |
| IF-ADAS-PLAN-009 | PLAN | P-PlanningDiag (out) | `PlanningDiagnosticEvent` | PLAN -> diagnostics/event recorder | REQ-ADAS-PLAN-011 |
| IF-ADAS-PLAN-010 | PLAN | P-SafetyHandshake (out) | `SupervisionHeartbeat` | PLAN -> independent safety-island monitor | REQ-ADAS-PLAN-005, REQ-ADAS-PLAN-006 |
| IF-ADAS-PLAN-011 | PLAN | P-PlanningConfig (in) | `PlanningConfiguration` | UCM/persistency -> PLAN | REQ-ADAS-PLAN-012 |
| IF-ADAS-VIF-001 | VIF | P-ProposedMotionRequest (in) | `MotionRequest` | PLAN via controlled IPC boundary -> VIF | REQ-ADAS-VIF-004, REQ-ADAS-VIF-005 |
| IF-ADAS-VIF-002 | VIF | P-SafetyRelease (in) | `SafetyRelease` / `FallbackCommand` | Safety-island monitor -> VIF | REQ-ADAS-VIF-004, REQ-ADAS-VIF-005 |
| IF-ADAS-VIF-003 | VIF | P-ChassisCanFd (in) | `ChassisVehicleState` | Chassis/powertrain ECUs -> VIF | REQ-ADAS-VIF-001, REQ-ADAS-VIF-002 |
| IF-ADAS-VIF-004 | VIF | P-VehicleServices (in) | `VehicleServiceState` | Gateway/body/connectivity -> VIF | REQ-ADAS-VIF-003 |
| IF-ADAS-VIF-005 | VIF | P-MotionRequestFrames (out) | `MotionRequestFrame` | VIF -> chassis/powertrain | REQ-ADAS-VIF-002, REQ-ADAS-VIF-004, REQ-ADAS-VIF-005, REQ-ADAS-VIF-006, REQ-ADAS-VIF-013 |
| IF-ADAS-VIF-006 | VIF | P-BodyRequest (out) | `BodyRequest` | VIF -> BCM/body | REQ-ADAS-VIF-008 |
| IF-ADAS-VIF-007 | VIF | P-VehicleFeedback (out) | `VehicleStatusFeedback` | VIF -> PLAN/PERCEPT/monitor/HMI/diagnostics | REQ-ADAS-VIF-009 |
| IF-ADAS-VIF-008 | VIF | P-DiagEndpoint (bidirectional) | `DiagnosticServicePort` | Tester/gateway <-> VIF | REQ-ADAS-VIF-011, REQ-ADAS-VIF-012 |
| IF-ADAS-VIF-009 | VIF | P-FfiPolicy (in) | `FfiPolicyConfig` | UCM/persistency -> VIF | REQ-ADAS-VIF-010, REQ-ADAS-VIF-011 |
| IF-ADAS-DMS-001 | DMS | P-DmsCamera (in) | `DmsCameraFrame` | DMS camera driver/IO -> DMS | REQ-ADAS-DMS-001, REQ-ADAS-DMS-002 |
| IF-ADAS-DMS-002 | DMS | P-IrIllumination (out) | `IrIlluminationControl` | DMS -> IR LED driver | REQ-ADAS-DMS-001 |
| IF-ADAS-DMS-003 | DMS | P-VehicleContext (in) | `DmsVehicleContext` | VIF -> DMS | REQ-ADAS-DMS-006 |
| IF-ADAS-DMS-004 | DMS | P-DriverState (out) | `DriverState` | DMS -> PLAN/safety monitor | REQ-ADAS-DMS-004, REQ-ADAS-DMS-005 |
| IF-ADAS-DMS-005 | DMS | P-DmsWarning (out) | `DmsWarning` / `DmsStatus` | DMS -> VIF/HMI | REQ-ADAS-DMS-005 |
| IF-ADAS-DMS-006 | DMS | P-DmsDiagEvent (out) | `DmsDiagnosticEvent` | DMS -> diagnostics/security log | REQ-ADAS-DMS-010 |
| IF-ADAS-DMS-007 | DMS | P-DmsConfig (in) | `DmsConfiguration` | UCM/persistency -> DMS | REQ-ADAS-DMS-009, REQ-ADAS-DMS-012 |

## 3. Cross-Domain Links and Coverage Gaps

**Cross-domain links used as upstream constraints (not redefined here):**

| Domain / source | Requirement or page | Use in this ECU folder |
|---|---|---|
| Body | `REQ-BODY-SYS-020` (signal timeout/invalid handling), `REQ-BODY-SYS-021` (E2E of safety-related body signals), `REQ-BODY-SYS-026` (FFI in mixed-criticality ECUs), `REQ-BODY-SYS-028` (telltale/driver notification) in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md); [body README](../../book/02-domains/body/README.md) | VIF body/BCM interface, E2E/FFI baseline for body-facing signals, warning/telltale path gating; SCN-ADAS-VIF-006/-007 |
| Body (power/supply) | `REQ-BODY-SYS-005` (quiescent current), `REQ-BODY-SYS-006..011` (supply, reset, EMC, temperature baseline) in the body catalogue | Working-concept power/thermal assumptions, low-voltage/startup inhibit context |
| Chassis | [chassis domain README](../../book/02-domains/chassis/README.md) | Actuator authority, driver override/ESC priority, steering/brake feedback and channel; REQ-ADAS-PLAN-002/003/004/008, REQ-ADAS-VIF-001/004/006/009 |
| Powertrain | [powertrain domain README](../../book/02-domains/powertrain/README.md) | VCU torque/gear/park request and feedback, torque arbitration; REQ-ADAS-VIF-001/004/005/009 |
| ADAS | [ADAS domain README](../../book/02-domains/adas/README.md) (sections 1-5) | Domain scope, sensor/platform context, safety/SOTIF/security/diagnostic/update context; all REQ-ADAS-* |
| Connectivity | [connectivity domain README](../../book/02-domains/connectivity/README.md) | GNSS/V2X/HD-map/OTA transport boundary (advisory inputs via gateway; no direct ownership here) |
| Infotainment / cockpit | [infotainment domain README](../../book/02-domains/infotainment/README.md) | HMI rendering of warnings/takeover/feature status; DMS warnings; REQ-ADAS-PLAN-008, REQ-ADAS-DMS-005 |
| Platform | [HPC](../../book/03-platform/hpc/README.md), [OS and hypervisor](../../book/03-platform/os-and-hypervisor/README.md), [hypervisor and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md), [middleware](../../book/03-platform/middleware/README.md), [diagnostics](../../book/03-platform/diagnostics/README.md), [traceability matrix](../../book/04-requirements/traceability-matrix.md), [ISO 26262 roadmap](../../book/08-standards/iso-26262-roadmap.md) | Platform architecture, FFI/ASIL decomposition, E2E, time sync, diagnostics/update, central trace context |

**Gaps and open trace items (as of 2026-12-25):**

- **No ADAS feature specification in `specs/NNN-*`.** The repository currently has body-domain features `001-walk-away-locking`, `002-auto-light-control` and `003-anti-pinch-window` only; the Spec Kit/V-Model chain for ADAS (REQ/ATP/SYS/STP/ARCH/ITP/MOD/UTP/HAZ) is pending. This matrix is the handbook/ECU-level trace, not a validated V-model baseline.
- **No HARA, DFA, FMEDA or safety case.** All ASIL values, safety goals (SG-ADAS-01..04), decomposition options and fault reaction times are illustrative planning assumptions. No standard assigns an ASIL per ADAS feature; HARA per ISO 26262-3 and decomposition/DFA per ISO 26262-9 are required.
- **No test results or approved status.** All 50 requirements are Draft; planned test IDs (UT/IT/SIL/HIL/SEC/PRIV/VEH) are defined in the SWC verification sections but no test procedures, coverage results or pass/fail evidence exist yet. `Approved`/`Deprecated` statuses are unused.
- **ADAS domain README has not allocated `REQ-ADAS-*` IDs.** Its section 6 explicitly notes that `REQ-ADAS-*`/`SCN-ADAS-*` blocks are not yet allocated; the SWC-specific blocks in this ECU folder fill the ECU layer while domain-level requirement IDs remain an open item in the ADAS README.
- **Illustrative numeric values.** Timing budgets (150 ms sense-to-actuate, 50 ms perception/planning, 20 ms request/forwarding, 30 ms CAN FD timeout, 150 ms DMS latency, 125 ms gPTP interval, etc.), debounce/hysteresis values and power/thermal numbers are engineering assumptions. They must be replaced by HARA/FTTI-derived budgets, measured WCET/jitter and OEM specifications.
- **Cross-domain ownership dependencies.** Chassis/powertrain actuator redundancy, body lamp/telltale execution and cleaning actuators, connectivity/cockpit HMI and OEM backend/CSMS/PKI are outside this ECU's ownership; the associated requirements and verification evidence must come from those domains. Body function pages were still being published when this file was written; links here use the existing body README and requirements catalogue pages only, so no dependency is taken on in-progress function pages.
- **Requirement-to-test granularity.** Some tests cover multiple requirements (for example HIL-PERCEPT-002/-003, HIL-VIF-003/-005, HIL-DMS-002/-004) and some scenarios map to multiple use cases (for example UC-ADAS-PLAN-001 and UC-ADAS-PLAN-003 for override/ODD cases). When feature-level ATP/STP/ITP/UTP tests are authored, split test procedures so each requirement base key pairs with its own acceptance/unit tests as required by the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
- **Security/privacy verification tooling.** `SEC-*-001` and `PRIV-DMS-001` tests need a dedicated security lab/fuzzing harness and memory/bus/network privacy audit tooling that are not yet specified.

## 4. V-Model Trace to Specs (Bridge Plan)

**Current state.** No ADAS feature spec exists under `specs/`; this section defines how this ECU folder will connect to `specs/NNN-feature/v-model/` artifacts when one is authored. The required artifact shapes, status rules and validator commands are in the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) section 8 and the [V-model page](../../book/06-design/v-model-and-spec-kit.md); the repository-level matrix is [book/04-requirements/traceability-matrix.md](../../book/04-requirements/traceability-matrix.md) (whose ADAS row currently says "planned - no IDs allocated").

| Feature artifact (future spec) | Source from this ECU folder | Mapping rule / validator expectation |
|---|---|---|
| `spec.md` | [ADAS domain README](../../book/02-domains/adas/README.md), [README.md](README.md) section 1 | Describe one ADAS/AD deliverable (for example AEB, highway assist, DMS warning); state originating `REQ-ADAS-*` and `SCN-ADAS-*` IDs in context/rationale |
| `v-model/requirements.md` (`REQ-NNN`, `REQ-NF-*`, `REQ-IF-*`, `REQ-CN-*`) | Relevant subset of `REQ-ADAS-PERCEPT-*`, `REQ-ADAS-PLAN-*`, `REQ-ADAS-VIF-*`, `REQ-ADAS-DMS-*` and `IF-ADAS-*` | Feature `REQ` IDs are independent; record originating handbook ID in Rationale/Source; every REQ must be decomposed in `system-design.md` |
| `v-model/acceptance-plan.md` (`ATP-*-X`, `SCN-*-X#`) | Linked `SCN-ADAS-*` and planned HIL/vehicle tests | Base key pairing: `REQ-001` <-> `ATP-001-A` <-> `SCN-001-A1`; each ATP has at least one scenario |
| `v-model/system-design.md` (`SYS-*`) + `system-test.md` (`STP/STS`) | SWC allocation, interfaces, safety goals/decomposition in [architecture.md](architecture.md) | Every feature `REQ` appears as a parent in a decomposition row; every `SYS` covered by an architecture parent and hazard row |
| `v-model/architecture-design.md` (`ARCH-*`) + `integration-test.md` (`ITP/ITS`) | Safety VM / Rich VM / safety island architecture, SWC interfaces (`IF-ADAS-*`), FFI boundaries | Every `SYS` mapped to `ARCH`; every `ARCH` mapped to modules via `**Parent Architecture Modules**`; integration tests pair `ITP/ITS` |
| `v-model/module-design.md` (`MOD-*`) + `unit-test.md` (`UTP/UTS`) | SWC submodules, state machines, error handling and unit tests (`UT-*`) in each SWC page | Every `ARCH` appears as a module parent; `MOD`/`UTP`/`UTS` pairing enforced; safety-island and safety-VM modules included |
| `v-model/hazard-analysis.md` (`HAZ-*`) | Illustrative safety goals SG-ADAS-01..04; failure/degradation matrix in [working-concept.md](working-concept.md) section 7 | FMEA rows need 10 content columns, a valid operational state from `system-design.md`, and mitigation refs (`REQ-...`/`SYS-...`); replace illustrative HARA with real analysis |
| `v-model/traceability-matrix.md`, `plan.md`, `tasks.md` | This file, [requirements-trace.md](requirements-trace.md) | Generate matrix via `build-matrix.ps1`; run all five coverage validators and the status validator per playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) |

**Suggested first feature candidates (illustrative, not yet created):** an AEB feature spec would draw primarily on REQ-ADAS-PLAN-001/004/005/006/008/009/010, REQ-ADAS-PERCEPT-003/004/005/006/007/008/009, REQ-ADAS-VIF-001..007/009/010/013/014 and HMI paths from REQ-ADAS-PLAN-008; a highway-assist/ACC+LKA feature would add REQ-ADAS-PLAN-002/003/007/011/012, REQ-ADAS-DMS-004..007 and body/cluster HMI paths; a DMS feature would draw on REQ-ADAS-DMS-001..012, REQ-ADAS-VIF-008/009 and REQ-ADAS-PLAN-007. The actual split is an OEM/product decision.

**Validators to run once specs exist (Windows PowerShell 5.1; from repo root):**

```powershell
node scripts/check_repo.mjs
node scripts/validate-mermaid.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/NNN-feature/v-model
```

## 5. Traceability Maintenance

- **Adding or changing a requirement:** edit only the owning SWC page, assign the next unused number in that SWC block (never reuse or renumber), update its scenario links and planned tests, then update this matrix and the relevant SWC traceability section. If a requirement is retired, mark it `Deprecated` (or `[DEPRECATED]` in feature artifacts) and keep the history rather than deleting the ID.
- **Adding a scenario:** assign `SCN-ADAS-<SWC>-NNN` in the owning SWC page, link it to requirements, add it to the relevant use case(s), and update the matrix. Every scenario must keep at least one linked requirement; every requirement must keep at least one linked scenario.
- **Adding an interface:** assign `IF-ADAS-<SWC>-NNN` in the owning SWC port table and update [architecture.md](architecture.md) interface table if it crosses partitions/domains.
- **Cross-domain changes:** check the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [chassis](../../book/02-domains/chassis/README.md), [powertrain](../../book/02-domains/powertrain/README.md), [ADAS](../../book/02-domains/adas/README.md) READMEs and [book traceability matrix](../../book/04-requirements/traceability-matrix.md) for consistency; do not redefine other domains' IDs here.
- **Validation:** after edits run `node scripts/check_repo.mjs` (links, duplicate IDs) and `node scripts/validate-mermaid.mjs` (all Mermaid blocks); when a feature spec exists, run the V-model validators above and record results.

## 6. References

1. [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md), [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md) (accessed 2026-12-25).
2. [ECU-ADAS-DC README](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md) (accessed 2026-12-25).
3. [ADAS/AD domain README](../../book/02-domains/adas/README.md); [chassis](../../book/02-domains/chassis/README.md), [powertrain](../../book/02-domains/powertrain/README.md), [body](../../book/02-domains/body/README.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [connectivity](../../book/02-domains/connectivity/README.md), [infotainment](../../book/02-domains/infotainment/README.md) READMEs (accessed 2026-12-25).
4. Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [V-model and Spec Kit](../../book/06-design/v-model-and-spec-kit.md), [book traceability matrix](../../book/04-requirements/traceability-matrix.md), [ISO 26262 roadmap](../../book/08-standards/iso-26262-roadmap.md), [notation and conventions](../../book/00-front-matter/notation-and-conventions.md) (accessed 2026-12-25).
5. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
6. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 15765-2:2016](https://www.iso.org/standard/66574.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/) (accessed 2026-12-25).
7. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [UN R156 EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) (accessed 2026-12-25).
8. [Regulation (EU) 2019/2144](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng), [Commission Delegated Regulation (EU) 2021/1341](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng), [Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25).
9. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [Classic Platform](https://www.autosar.org/standards/classic-platform/), [E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [Platform Health Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [Time Sync over Ethernet R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) (accessed 2026-12-25).
