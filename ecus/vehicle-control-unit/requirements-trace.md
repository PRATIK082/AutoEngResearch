# ECU-PTW-VCU Requirements Traceability

**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**Scope:** Trace from SWC requirements (`REQ-VCU-<SWC>-NNN`) to upstream domain/body/powertrain sources, scenarios (`SCN-VCU-<SWC>-NNN`), use cases (`UC-VCU-<SWC>-NNN`) and verification work products (`TEST-VCU-<SWC>-NNN`).  
**Companion pages:** [README.md](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), SWCs [TORQUE](swcs/SWC-VCU-TORQUE.md), [ENERGY](swcs/SWC-VCU-ENERGY.md), [GEAR](swcs/SWC-VCU-GEAR.md), [THERMAL](swcs/SWC-VCU-THERMAL.md).  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Trace Method

- **Requirement IDs** follow `REQ-VCU-TORQUE-NNN`, `REQ-VCU-ENERGY-NNN`, `REQ-VCU-GEAR-NNN`, `REQ-VCU-THERMAL-NNN`. IDs are immutable; the records live in the SWC pages (sections 6) and are referenced here.
- **Upstream sources** are of three kinds:
  1. Body-domain cross-cutting requirements and scenarios defined in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body traceability](../../book/02-domains/body/04-requirements/traceability.md) (`REQ-BODY-SYS-*`, `SCN-BODY-SYS-*`), and the body climate requirements/scenarios `REQ-BODY-CLI-001..010` / `SCN-BODY-CLI-001..005` defined in the [body climate-control function page](../../book/02-domains/body/03-functions/climate-control.md).
  2. Powertrain-domain requirement categories `REQ-PWT-*` and scenario outlines `SCN-PWT-*` from the [powertrain domain README](../../book/02-domains/powertrain/README.md) sections 6-7. These identifiers are **proposed, illustrative identifiers**, not yet approved requirement records; this trace treats them as the upstream allocation source that will be refined by the powertrain requirement catalogue.
  3. Engineering assumptions and safety analyses: HARA hazards `HAZ-VCU-TQ-*`, `HAZ-VCU-EN-*`, `HAZ-VCU-GR-*`, `HAZ-VCU-TH-*` (illustrative, pending ISO 26262-3 HARA) and standards.
- **Scenarios** are fully specified in the SWC pages (section 6). **Use cases** are in the SWC pages (section 5). **Test IDs** (`TEST-VCU-<SWC>-NNN`) are planning work-product identifiers for this ECU; they are not handbook requirement IDs and will map to V-model `UTP/ITP/STP` artifacts and HIL test specifications when those are produced.
- **Status** of all rows is `Draft` (working baseline). Coverage statistics are given in section 6.

## 2. SWC-VCU-TORQUE Trace

| SWC requirement | Upstream source | Scenario(s) | Use case(s) | Verification method and test |
|---|---|---|---|---|
| REQ-VCU-TORQUE-001 | REQ-PWT-TRQ-001 (illustrative); HAZ-VCU-TQ-01 (illustrative); ISO 26262-3 | SCN-VCU-TORQUE-001, SCN-VCU-TORQUE-004, SCN-VCU-TORQUE-005 | UC-VCU-TORQUE-001 | Unit, SIL fault injection, HIL; TEST-VCU-TORQUE-001 |
| REQ-VCU-TORQUE-002 | REQ-PWT-TRQ-002 (illustrative); AUTOSAR AI Powertrain | SCN-VCU-TORQUE-002, SCN-VCU-TORQUE-003 | UC-VCU-TORQUE-002, UC-VCU-TORQUE-003 | SIL/HIL arbitration test; TEST-VCU-TORQUE-002 |
| REQ-VCU-TORQUE-003 | Engineering assumption; powertrain drive-mode context | SCN-VCU-TORQUE-001 | UC-VCU-TORQUE-001 | Unit, HIL; TEST-VCU-TORQUE-003 |
| REQ-VCU-TORQUE-004 | REQ-PWT-TRQ-001 (illustrative); MDPI Energies regen review | SCN-VCU-TORQUE-003, SCN-VCU-TORQUE-012 | UC-VCU-TORQUE-004 | SIL, HIL, vehicle test; TEST-VCU-TORQUE-004 |
| REQ-VCU-TORQUE-005 | Engineering assumption; OEM speed-limiter specification | SCN-VCU-TORQUE-002 | UC-VCU-TORQUE-002 | HIL, vehicle test; TEST-VCU-TORQUE-005 |
| REQ-VCU-TORQUE-006 | REQ-PWT-SAF-002, REQ-PWT-INV-010, REQ-PWT-TRQ-010 (illustrative) | SCN-VCU-TORQUE-009, SCN-VCU-TORQUE-011 | UC-VCU-TORQUE-004, UC-VCU-TORQUE-006 | HIL limit matrices; TEST-VCU-TORQUE-006 |
| REQ-VCU-TORQUE-007 | REQ-BODY-SYS-021, SCN-BODY-SYS-021; REQ-PWT-IF-001 (illustrative); AUTOSAR E2E | SCN-VCU-TORQUE-006 | UC-VCU-TORQUE-001 | E2E conformance, HIL; TEST-VCU-TORQUE-007 |
| REQ-VCU-TORQUE-008 | REQ-BODY-SYS-020, SCN-BODY-SYS-020; ISO 26262-6; AUTOSAR E2E | SCN-VCU-TORQUE-002, SCN-VCU-TORQUE-006 | UC-VCU-TORQUE-002 | HIL fault injection, SIL; TEST-VCU-TORQUE-008 |
| REQ-VCU-TORQUE-009 | ISO 26262-9; E-Gas concept; HAZ-VCU-TQ-01 (illustrative) | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-010 | UC-VCU-TORQUE-005 | Analysis (FMEA/DFA), SIL, HIL; TEST-VCU-TORQUE-009 |
| REQ-VCU-TORQUE-010 | REQ-PWT-SAF-002, REQ-PWT-SAF-003 (illustrative); SCN-PWT-SAF-001; ISO 26262-3 | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-008, SCN-VCU-TORQUE-011 | UC-VCU-TORQUE-005 | HIL timing/fault injection; TEST-VCU-TORQUE-010 |
| REQ-VCU-TORQUE-011 | E-Gas Level 2 concept; ISO 26262-6 | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-009 | UC-VCU-TORQUE-005 | HIL torque-deviation injection; TEST-VCU-TORQUE-011 |
| REQ-VCU-TORQUE-012 | Engineering assumption; E-Mobility Academy VCU | SCN-VCU-TORQUE-001 | UC-VCU-TORQUE-001 | HIL, test-track; TEST-VCU-TORQUE-012 |
| REQ-VCU-TORQUE-013 | REQ-PWT-TRQ-002 (illustrative); SCN-PWT-PED-001; ISO 21448 | SCN-VCU-TORQUE-005 | UC-VCU-TORQUE-003 | HIL, test-track; TEST-VCU-TORQUE-013 |
| REQ-VCU-TORQUE-014 | REQ-PWT-IF-001 (illustrative); ISO 26262-6 | SCN-VCU-TORQUE-006, SCN-VCU-TORQUE-011 | UC-VCU-TORQUE-005 | HIL network/MCU fault injection; TEST-VCU-TORQUE-014 |
| REQ-VCU-TORQUE-015 | REQ-BODY-SYS-013, REQ-BODY-SYS-028, SCN-BODY-SYS-013, SCN-BODY-SYS-028; ISO 14229-1:2026 | SCN-VCU-TORQUE-013 | UC-VCU-TORQUE-005 | Diagnostic tester on HIL; TEST-VCU-TORQUE-015 |
| REQ-VCU-TORQUE-016 | REQ-BODY-SYS-016, SCN-BODY-SYS-016; ISO/SAE 21434; UNECE R155 | SCN-VCU-TORQUE-013 | UC-VCU-TORQUE-005 | Configuration integrity, security test; TEST-VCU-TORQUE-016 |
| REQ-VCU-TORQUE-017 | Powertrain limp-home category; SCN-PWT-INV-001 (illustrative) | SCN-VCU-TORQUE-011 | UC-VCU-TORQUE-006 | HIL, test-track; TEST-VCU-TORQUE-017 |
| REQ-VCU-TORQUE-018 | REQ-PWT-TRQ-010, REQ-PWT-SAF-010 (illustrative) | SCN-VCU-TORQUE-001, SCN-VCU-TORQUE-007 | UC-VCU-TORQUE-001 | HIL/vehicle timing measurement; TEST-VCU-TORQUE-018 |

## 3. SWC-VCU-ENERGY Trace

| SWC requirement | Upstream source | Scenario(s) | Use case(s) | Verification method and test |
|---|---|---|---|---|
| REQ-VCU-ENERGY-001 | REQ-PWT-BMS-001 (illustrative); SCN-PWT-BMS-001; ISO 26262-6 | SCN-VCU-ENERGY-004, SCN-VCU-ENERGY-008 | UC-VCU-ENERGY-003 | Unit, SIL, HIL fault injection; TEST-VCU-ENERGY-001 |
| REQ-VCU-ENERGY-002 | REQ-PWT-TRQ-002, REQ-PWT-SAF-002 (illustrative); HAZ-VCU-EN-01 (illustrative) | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-008 | UC-VCU-ENERGY-003 | SIL, HIL limit matrix; TEST-VCU-ENERGY-002 |
| REQ-VCU-ENERGY-003 | REQ-PWT-BMS-001, REQ-PWT-TRQ-001 (illustrative); MDPI Energies regen review | SCN-VCU-ENERGY-004, SCN-VCU-ENERGY-007 | UC-VCU-ENERGY-003 | SIL, HIL, vehicle cold/high-SOC test; TEST-VCU-ENERGY-003 |
| REQ-VCU-ENERGY-004 | REQ-PWT-CHG-001 (illustrative); SCN-PWT-CHG-001; ISO 6469-3 | SCN-VCU-ENERGY-001, SCN-VCU-ENERGY-003 | UC-VCU-ENERGY-001 | HIL with OBC/EVSE model, vehicle; TEST-VCU-ENERGY-004 |
| REQ-VCU-ENERGY-005 | REQ-PWT-CHG-001, REQ-PWT-CHG-010 (illustrative); ISO 15118 / IEC 61851 session context | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-003, SCN-VCU-ENERGY-013 | UC-VCU-ENERGY-002 | HIL with SECC/charger model, vehicle DC test; TEST-VCU-ENERGY-005 |
| REQ-VCU-ENERGY-006 | ISO 6469-3:2021; REQ-PWT-SAF-003 (illustrative); SCN-PWT-HV-001 | SCN-VCU-ENERGY-006, SCN-VCU-ENERGY-009 | UC-VCU-ENERGY-001 | HIL, FMEA, timing; TEST-VCU-ENERGY-006 |
| REQ-VCU-ENERGY-007 | ISO 6469-3:2021; REQ-PWT-SAF-003 (illustrative) | SCN-VCU-ENERGY-005 | UC-VCU-ENERGY-004 | HIL HVIL fault injection, vehicle test; TEST-VCU-ENERGY-007 |
| REQ-VCU-ENERGY-008 | ISO 6469-3:2021; REQ-PWT-SAF-003 (illustrative) | SCN-VCU-ENERGY-006 | UC-VCU-ENERGY-004 | HIL contactor model fault injection; TEST-VCU-ENERGY-008 |
| REQ-VCU-ENERGY-009 | REQ-PWT-TRQ-001 (illustrative); MDPI Energies regen review | SCN-VCU-ENERGY-007 | UC-VCU-ENERGY-003 | SIL, HIL, vehicle test; TEST-VCU-ENERGY-009 |
| REQ-VCU-ENERGY-010 | REQ-PWT-CHG-001 (illustrative); SCN-PWT-CHG-001 | SCN-VCU-ENERGY-003, SCN-VCU-ENERGY-005 | UC-VCU-ENERGY-001 | HIL fault injection, DTC test; TEST-VCU-ENERGY-010 |
| REQ-VCU-ENERGY-011 | Engineering assumption; Journal of Energy Storage SOC review | SCN-VCU-ENERGY-011 | UC-VCU-ENERGY-005 | Unit test with drive cycles, HIL; TEST-VCU-ENERGY-011 |
| REQ-VCU-ENERGY-012 | REQ-BODY-SYS-001, REQ-BODY-SYS-023, SCN-BODY-SYS-001, SCN-BODY-SYS-023 | SCN-VCU-ENERGY-010, SCN-VCU-ENERGY-012 | UC-VCU-ENERGY-001 | HIL RTC/wake model; TEST-VCU-ENERGY-012 |
| REQ-VCU-ENERGY-013 | REQ-BODY-SYS-006, REQ-BODY-SYS-007, SCN-BODY-SYS-006, SCN-BODY-SYS-007 | SCN-VCU-ENERGY-009 | UC-VCU-ENERGY-001 | HIL supply fault injection; TEST-VCU-ENERGY-013 |
| REQ-VCU-ENERGY-014 | REQ-PWT-IF-003 (illustrative); REQ-BODY-SYS-001 | SCN-VCU-ENERGY-001, SCN-VCU-ENERGY-010 | UC-VCU-ENERGY-001 | Unit, HIL interface test; TEST-VCU-ENERGY-014 |
| REQ-VCU-ENERGY-015 | REQ-PWT-THM-001, REQ-PWT-BMS-001 (illustrative); Applied Thermal Engineering 2023 | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-004 | UC-VCU-ENERGY-002 | SIL, HIL fault injection; TEST-VCU-ENERGY-015 |
| REQ-VCU-ENERGY-016 | REQ-BODY-SYS-012, REQ-BODY-SYS-013, SCN-BODY-SYS-012, SCN-BODY-SYS-013; ISO 14229-1:2026 | SCN-VCU-ENERGY-012 | UC-VCU-ENERGY-001 | Diagnostic tester on HIL; TEST-VCU-ENERGY-016 |
| REQ-VCU-ENERGY-017 | REQ-BODY-SYS-016, SCN-BODY-SYS-016; ISO/SAE 21434; UNECE R155 | SCN-VCU-ENERGY-013 | UC-VCU-ENERGY-006 | Security analysis, negative test; TEST-VCU-ENERGY-017 |
| REQ-VCU-ENERGY-018 | REQ-BODY-SYS-016; ISO/SAE 21434 | SCN-VCU-ENERGY-012 | UC-VCU-ENERGY-001 | Configuration integrity, negative test; TEST-VCU-ENERGY-018 |

## 4. SWC-VCU-GEAR Trace

| SWC requirement | Upstream source | Scenario(s) | Use case(s) | Verification method and test |
|---|---|---|---|---|
| REQ-VCU-GEAR-001 | REQ-PWT-SHF-001 (illustrative); SAE 2007-01-1309; HAZ-VCU-GR-01 (illustrative) | SCN-VCU-GEAR-001, SCN-VCU-GEAR-005 | UC-VCU-GEAR-001 | Unit, SIL, HIL selector fault injection; TEST-VCU-GEAR-001 |
| REQ-VCU-GEAR-002 | HAZ-VCU-GR-02 (illustrative); powertrain driver-interface contract | SCN-VCU-GEAR-001, SCN-VCU-GEAR-004 | UC-VCU-GEAR-001, UC-VCU-GEAR-004 | HIL, test-track; TEST-VCU-GEAR-002 |
| REQ-VCU-GEAR-003 | HAZ-VCU-GR-03 (illustrative); ISO 26262-3 | SCN-VCU-GEAR-002, SCN-VCU-GEAR-003 | UC-VCU-GEAR-002 | HIL speed sweep, test-track; TEST-VCU-GEAR-003 |
| REQ-VCU-GEAR-004 | HAZ-VCU-GR-04 (illustrative); SAE 2007-01-1309; actuator supplier spec | SCN-VCU-GEAR-001, SCN-VCU-GEAR-006 | UC-VCU-GEAR-001, UC-VCU-GEAR-003 | Unit, HIL actuator model, rig; TEST-VCU-GEAR-004 |
| REQ-VCU-GEAR-005 | HAZ-VCU-GR-04 (illustrative); ISO 26262-6 | SCN-VCU-GEAR-006, SCN-VCU-GEAR-007 | UC-VCU-GEAR-003, UC-VCU-GEAR-005 | HIL fault injection, rig; TEST-VCU-GEAR-005 |
| REQ-VCU-GEAR-006 | HAZ-VCU-GR-01 (illustrative); ISO 26262-9 | SCN-VCU-GEAR-005, SCN-VCU-GEAR-007 | UC-VCU-GEAR-005 | SIL, HIL, FMEA/DFA; TEST-VCU-GEAR-006 |
| REQ-VCU-GEAR-007 | ISO 26262-3; HAZ-VCU-GR-04 (illustrative) | SCN-VCU-GEAR-006, SCN-VCU-GEAR-007, SCN-VCU-GEAR-008 | UC-VCU-GEAR-005 | HIL fault injection, FTA; TEST-VCU-GEAR-007 |
| REQ-VCU-GEAR-008 | REQ-BODY-SYS-021, SCN-BODY-SYS-021; REQ-PWT-IF-001 (illustrative) | SCN-VCU-GEAR-001, SCN-VCU-GEAR-008 | UC-VCU-GEAR-001 | E2E conformance, HIL interface test; TEST-VCU-GEAR-008 |
| REQ-VCU-GEAR-009 | REQ-BODY-SYS-020, SCN-BODY-SYS-020; AUTOSAR E2E | SCN-VCU-GEAR-005, SCN-VCU-GEAR-008 | UC-VCU-GEAR-006 | HIL network fault injection; TEST-VCU-GEAR-009 |
| REQ-VCU-GEAR-010 | HAZ-VCU-GR-02 (illustrative); ISO 26262-6 | SCN-VCU-GEAR-001, SCN-VCU-GEAR-002 | UC-VCU-GEAR-001, UC-VCU-GEAR-002 | Unit, HIL, test-track; TEST-VCU-GEAR-010 |
| REQ-VCU-GEAR-011 | Engineering assumption; powertrain shift-performance category | SCN-VCU-GEAR-001, SCN-VCU-GEAR-002 | UC-VCU-GEAR-001, UC-VCU-GEAR-002 | HIL timing, test-track; TEST-VCU-GEAR-011 |
| REQ-VCU-GEAR-012 | REQ-BODY-SYS-001, SCN-BODY-SYS-001; engineering assumption | SCN-VCU-GEAR-010 | UC-VCU-GEAR-003 | HIL, test-track; TEST-VCU-GEAR-012 |
| REQ-VCU-GEAR-013 | Powertrain limp-home category; engineering assumption | SCN-VCU-GEAR-011 | UC-VCU-GEAR-006 | HIL, test-track; TEST-VCU-GEAR-013 |
| REQ-VCU-GEAR-014 | REQ-BODY-SYS-012, REQ-BODY-SYS-013, SCN-BODY-SYS-012, SCN-BODY-SYS-013; ISO 14229-1:2026 | SCN-VCU-GEAR-012 | UC-VCU-GEAR-003 | Diagnostic tester on HIL; TEST-VCU-GEAR-014 |
| REQ-VCU-GEAR-015 | REQ-BODY-SYS-016, SCN-BODY-SYS-016; ISO/SAE 21434; UNECE R155 | SCN-VCU-GEAR-013 | UC-VCU-GEAR-006 | Security test, negative test; TEST-VCU-GEAR-015 |
| REQ-VCU-GEAR-016 | Actuator supplier specification (assumption); ISO 26262-6 | SCN-VCU-GEAR-006, SCN-VCU-GEAR-009 | UC-VCU-GEAR-005 | HIL electrical fault injection, rig; TEST-VCU-GEAR-016 |

## 5. SWC-VCU-THERMAL Trace

| SWC requirement | Upstream source | Scenario(s) | Use case(s) | Verification method and test |
|---|---|---|---|---|
| REQ-VCU-THERMAL-001 | HAZ-VCU-TH-01 (illustrative); Applied Thermal Engineering 2023 | SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-013 | UC-VCU-THERMAL-004 | Unit, SIL, HIL sensor fault injection; TEST-VCU-THERMAL-001 |
| REQ-VCU-THERMAL-002 | HAZ-VCU-TH-02 (illustrative); thermal review literature | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-010 | UC-VCU-THERMAL-001, UC-VCU-THERMAL-004 | HIL pump fault injection, rig; TEST-VCU-THERMAL-002 |
| REQ-VCU-THERMAL-003 | HAZ-VCU-TH-02 (illustrative); engineering assumption on topology | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-007 | UC-VCU-THERMAL-001 | HIL valve model, rig; TEST-VCU-THERMAL-003 |
| REQ-VCU-THERMAL-004 | Thermal review literature; engineering assumption | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-008 | UC-VCU-THERMAL-001, UC-VCU-THERMAL-003 | HIL fault injection; TEST-VCU-THERMAL-004 |
| REQ-VCU-THERMAL-005 | REQ-PWT-BMS-001, REQ-PWT-THM-001 (illustrative); SCN-PWT-BMS-001; Energy 2021 | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-011 | UC-VCU-THERMAL-001, UC-VCU-THERMAL-002, UC-VCU-THERMAL-006 | SIL, HIL thermal model, climate chamber; TEST-VCU-THERMAL-005 |
| REQ-VCU-THERMAL-006 | REQ-PWT-INV-010 (illustrative); HAZ-VCU-TH-03 (illustrative); SCN-PWT-INV-001 | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-003 | UC-VCU-THERMAL-001 | SIL, HIL e-drive model, test-track; TEST-VCU-THERMAL-006 |
| REQ-VCU-THERMAL-007 | REQ-PWT-SAF-002, REQ-PWT-THM-001 (illustrative); HAZ-VCU-TH-03 (illustrative) | SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-003, SCN-VCU-THERMAL-004 | UC-VCU-THERMAL-001, UC-VCU-THERMAL-002, UC-VCU-THERMAL-004 | SIL, HIL threshold sweep, timing; TEST-VCU-THERMAL-007 |
| REQ-VCU-THERMAL-008 | [REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-003, REQ-BODY-CLI-004](../../book/02-domains/body/03-functions/climate-control.md); SCN-BODY-CLI-001; IEEE OJVT heat-pump review | SCN-VCU-THERMAL-006, SCN-VCU-THERMAL-007 | UC-VCU-THERMAL-003 | SIL, HIL HVAC model, climate chamber; TEST-VCU-THERMAL-008 |
| REQ-VCU-THERMAL-009 | [REQ-BODY-CLI-004](../../book/02-domains/body/03-functions/climate-control.md); SCN-BODY-CLI-002, SCN-BODY-CLI-003; body domain visibility context | SCN-VCU-THERMAL-006 | UC-VCU-THERMAL-003 | HIL, climate chamber, vehicle; TEST-VCU-THERMAL-009 |
| REQ-VCU-THERMAL-010 | HAZ-VCU-TH-04 (illustrative); [REQ-BODY-CLI-006](../../book/02-domains/body/03-functions/climate-control.md); SCN-BODY-CLI-005; compressor supplier specification (assumption) | SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-007, SCN-VCU-THERMAL-008 | UC-VCU-THERMAL-002, UC-VCU-THERMAL-003 | HIL compressor/refrigerant model, rig; TEST-VCU-THERMAL-010 |
| REQ-VCU-THERMAL-011 | Thermal review literature; [REQ-BODY-CLI-007](../../book/02-domains/body/03-functions/climate-control.md); SCN-BODY-CLI-002 | SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-007 | UC-VCU-THERMAL-003 | HIL heater model fault injection; TEST-VCU-THERMAL-011 |
| REQ-VCU-THERMAL-012 | Engineering assumption; [REQ-BODY-CLI-001](../../book/02-domains/body/03-functions/climate-control.md); heat-pump literature | SCN-VCU-THERMAL-007 | UC-VCU-THERMAL-003 | SIL, HIL mode transition test; TEST-VCU-THERMAL-012 |
| REQ-VCU-THERMAL-013 | HAZ-VCU-TH-02, HAZ-VCU-TH-03 (illustrative); ISO 26262-3 | SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-009 | UC-VCU-THERMAL-004 | HIL fault matrix, FMEA; TEST-VCU-THERMAL-013 |
| REQ-VCU-THERMAL-014 | GB 38031-2025; powertrain README; SCN-PWT-BMS-002 (illustrative); ISO 6469-3; HAZ-VCU-TH-05 (illustrative) | SCN-VCU-THERMAL-011 | UC-VCU-THERMAL-006 | HIL fault injection, alarm timing, vehicle; TEST-VCU-THERMAL-014 |
| REQ-VCU-THERMAL-015 | Engineering assumption; [REQ-BODY-CLI-008](../../book/02-domains/body/03-functions/climate-control.md); SCN-BODY-CLI-005; thermal management literature | SCN-VCU-THERMAL-010, SCN-VCU-THERMAL-012 | UC-VCU-THERMAL-005 | SIL, HIL RTC/wake model, climate chamber; TEST-VCU-THERMAL-015 |
| REQ-VCU-THERMAL-016 | REQ-BODY-SYS-001, REQ-BODY-SYS-023, SCN-BODY-SYS-001, SCN-BODY-SYS-023 | SCN-VCU-THERMAL-010, SCN-VCU-THERMAL-012 | UC-VCU-THERMAL-005 | HIL sleep/wake test, vehicle soak; TEST-VCU-THERMAL-016 |
| REQ-VCU-THERMAL-017 | REQ-BODY-SYS-012, REQ-BODY-SYS-013, SCN-BODY-SYS-012, SCN-BODY-SYS-013; [REQ-BODY-CLI-010](../../book/02-domains/body/03-functions/climate-control.md); ISO 14229-1:2026 | SCN-VCU-THERMAL-013 | UC-VCU-THERMAL-004 | Diagnostic tester on HIL; TEST-VCU-THERMAL-017 |
| REQ-VCU-THERMAL-018 | REQ-BODY-SYS-016, SCN-BODY-SYS-016; ISO/SAE 21434 | SCN-VCU-THERMAL-013 | UC-VCU-THERMAL-004 | Configuration integrity, negative security test; TEST-VCU-THERMAL-018 |

## 6. Coverage Summary

**Counts (defined by this ECU)**

| Item | SWC-VCU-TORQUE | SWC-VCU-ENERGY | SWC-VCU-GEAR | SWC-VCU-THERMAL | Total |
|---|---|---|---|---|---|
| Requirements (`REQ-VCU-*`) | 18 | 18 | 16 | 18 | 70 |
| Scenarios (`SCN-VCU-*`) | 13 | 13 | 13 | 13 | 52 |
| Use cases (`UC-VCU-*`) | 6 | 6 | 6 | 6 | 24 |
| Interfaces (`IF-VCU-*`) | 15 | 21 | 12 | 17 | 65 |
| Test work products (`TEST-VCU-*`) | 18 | 18 | 16 | 18 | 70 |

**Requirement type coverage (all rows Draft)**

| Type | TORQUE examples | ENERGY examples | GEAR examples | THERMAL examples |
|---|---|---|---|---|
| Functional | 001-006, 012, 013, 017 | 002-012, 014, 015 | 001-007, 010, 012, 013 | 002-012, 014-016 |
| Performance / timing | 007, 010, 018 | 006, 010 | 011 | 007, 013 |
| Safety (ASIL) | 001, 002, 006, 009-011, 013, 014 | 006-008, 010 | 001-010 | 007, 013, 014 |
| Security | 016 | 017, 018 | 015 | 018 |
| Diagnostics (DTC / UDS) | 015 | 016 | 014 | 017 |
| Configuration | 016 | 018 | 015 | 018 |
| Interface | 007, 008, 009, 010, 011, 014 | 001-006, 013, 014, 015, 019, 021 | 001-009, 011, 012 | 001-012, 015-017 |
| Environmental / EMC | via ECU-level requirements (README, working concept; ISO 16750-2 / ISO 16750-4) | via ECU-level | via ECU-level | via ECU-level |

**Scenario category coverage**

| Category | TORQUE | ENERGY | GEAR | THERMAL |
|---|---|---|---|---|
| Normal operation | 001, 002, 003 | 001, 002 | 001, 002 | 001, 006, 007 |
| Boundary / limit | 001, 009, 012 | 002, 007 | 002, 003 | 002, 003 |
| Sensor failure | 004 | 004, 005 | 005 | 005 |
| Actuator / power-stage failure | 007, 011 | 006 | 006, 007 | 004, 008 |
| Network loss / E2E | 006 | 008 | 008 | 009 |
| Low voltage / reset | 008 | 009 | 009 | 010 |
| Sleep / wake | 010 | 010 | 010 | 012 |
| Diagnostics (UDS / DTC) | 013 | 012 | 012 | 013 |
| Security / misuse | 013 (diagnostic security) | 013 (charging authentication) | 013 (remote request) | 013 (configuration/diagnostic security) |
| Thermal / HV event | 009, 011 | 002, 004, 005, 006 | - | 002, 011 |

**Body-domain cross-cutting links used**

| Body requirement | Body scenario | Linked VCU requirements |
|---|---|---|
| REQ-BODY-SYS-001 (power mode coordination) | SCN-BODY-SYS-001 | REQ-VCU-ENERGY-012, REQ-VCU-ENERGY-014, REQ-VCU-GEAR-012, REQ-VCU-THERMAL-015, REQ-VCU-THERMAL-016 |
| REQ-BODY-SYS-003 (wake response) | SCN-BODY-SYS-003 | ECU startup and wake coverage in [working-concept.md](working-concept.md) section 4 |
| REQ-BODY-SYS-006, REQ-BODY-SYS-007 (supply voltage and reset pattern) | SCN-BODY-SYS-006, SCN-BODY-SYS-007 | REQ-VCU-ENERGY-013; ECU undervoltage/reset handling in [working-concept.md](working-concept.md) section 9 |
| REQ-BODY-SYS-012, REQ-BODY-SYS-013 (UDS and DTC) | SCN-BODY-SYS-012, SCN-BODY-SYS-013 | REQ-VCU-TORQUE-015, REQ-VCU-ENERGY-016, REQ-VCU-GEAR-014, REQ-VCU-THERMAL-017 |
| REQ-BODY-SYS-016 (cybersecurity risk management) | SCN-BODY-SYS-016 | REQ-VCU-TORQUE-016, REQ-VCU-ENERGY-017, REQ-VCU-ENERGY-018, REQ-VCU-GEAR-015, REQ-VCU-THERMAL-018 |
| REQ-BODY-SYS-020 (signal timeout and invalid values) | SCN-BODY-SYS-020 | REQ-VCU-TORQUE-008, REQ-VCU-GEAR-009, REQ-VCU-THERMAL-001, REQ-VCU-THERMAL-013 |
| REQ-BODY-SYS-021 (E2E protection) | SCN-BODY-SYS-021 | REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-008, REQ-VCU-GEAR-008 |
| REQ-BODY-SYS-023 (network management and coordinated sleep) | SCN-BODY-SYS-023 | REQ-VCU-ENERGY-012, REQ-VCU-GEAR-012, REQ-VCU-THERMAL-016 |
| REQ-BODY-SYS-026 (freedom from interference) | SCN-BODY-SYS-026 | [architecture.md](architecture.md) section 5 (partitions, DFA) |
| REQ-BODY-SYS-027 (safe state on actuator fault) | SCN-BODY-SYS-027 | REQ-VCU-TORQUE-010, REQ-VCU-GEAR-007, REQ-VCU-THERMAL-013 |
| REQ-BODY-SYS-028 (telltale and driver notification) | SCN-BODY-SYS-028 | REQ-VCU-TORQUE-015, ECU warning/telltale handling in [working-concept.md](working-concept.md) section 8 |
| REQ-BODY-SYS-030 (OTA software update coordination) | SCN-BODY-SYS-030 | ECU OTA path in [README.md](README.md) section 7 |
| [REQ-BODY-CLI-001, -004, -006, -007, -008, -010](../../book/02-domains/body/03-functions/climate-control.md) (body climate control, defined) | SCN-BODY-CLI-001..005 (defined in the climate-control page) | REQ-VCU-THERMAL-008, REQ-VCU-THERMAL-009, REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-011, REQ-VCU-THERMAL-012, REQ-VCU-THERMAL-015, REQ-VCU-THERMAL-017 |

## 7. Gap Analysis and Open Trace Items

| Gap / open item | Impact | Owner / next step |
|---|---|---|
| Powertrain `REQ-PWT-*` and `SCN-PWT-*` identifiers are proposed, illustrative identifiers, not approved requirement records | Upstream trace points to categories rather than approved, testable requirements | Powertrain domain owner to publish the powertrain requirement catalogue; this trace then maps each `REQ-VCU-*` to exact `REQ-PWT-*` records |
| Body climate-control page is published; the interface and ownership split between the body HVAC control unit (`ECU-BODY-HVAC`) and SWC-VCU-THERMAL for compressor/PTC requests and cabin capacity arbitration is still an engineering assumption | Cabin-compressor/PTC responsibility could differ between vehicle architectures (integrated VCU thermal vs body HVAC control) | Thermal/system architect to confirm the split against the body climate-control page; update IF-VCU-THERMAL-004/006-011 and the body interface trace |
| HARA not yet performed; safety goals, hazards and ASIL values are illustrative baselines | ASIL columns, FTTI budgets and decomposition rationale must be confirmed | Safety manager to run ISO 26262-3 HARA and ISO 26262-9 DFA; update SWC requirements and architecture section 5 |
| Interface agreements with MCU, BMS, OBC/SECC, ESC, ADAS and body/BCM not yet frozen (E2E profiles, data IDs, timeouts, signals, charging stack) | IF-VCU-* transport/protection attributes are engineering assumptions | System/network architect to freeze communication matrix; update architecture section 4 and SWC port tables |
| Verification work products `TEST-VCU-*` are trace planning IDs only; no `specs/NNN-*` V-model feature exists for the VCU yet | No paired `REQ/ATP/SCN` V-model coverage has been validated by the V-model scripts | Create one or more spec features when the VCU functions are specified; map `TEST-VCU-*` to `UTP/ITP/STP` and add to the V-model traceability matrices |
| Numeric thresholds (thermal, torque, timing, current, voltage, thresholds for derating and debounce) are illustrative calibration placeholders | They are not sourced limits and must not be used as production calibration | Calibration and safety teams to replace with validated values in the calibration data set |
| Diagnostic DTC codes and freeze-frame definitions are illustrative | OEM diagnostic specification may require different codes, formats and snapshots | Diagnostic owner to align with the OEM diagnostic specification and ISO 14229-1:2026 |
| No dedicated misuse/security scenarios beyond diagnostic and charging authentication checks | Security misuse cases (CAN spoofing, DoIP intrusion, remote request abuse) are only partly represented by `SCN-VCU-*` scenario 013 variants | Add security misuse scenarios from the ISO/SAE 21434 TARA and link to `SCN-VCU-*` or body/domain security scenarios |
| ECU environmental/EMC requirements are referenced at ECU level, not allocated to a specific SWC requirement | Environmental verification (ISO 16750-2/-4, EMC) is not in the SWC tables | Add ECU-level environmental/EMC requirements in the ECU requirements page or the vehicle E/E requirement set and trace to the test plan |
| Zonal/central-compute migration may move safety monitor functions | Interface catalogue and safety decomposition would change | Architecture owner to evaluate in the zonal architecture decision record |

## 8. How to Extend This Trace

1. Add or change a requirement only in the owning SWC page (section 6) using the nine-field record and the correct `REQ-VCU-<SWC>-NNN` prefix; never renumber existing IDs.
2. Add or change the scenario in the same SWC page (section 6, scenarios) with the fields Scenario ID, Title, Preconditions, Trigger, Expected Behavior, Fault Injection, Recovery, Linked Requirements.
3. Update the corresponding row in this file: upstream source, scenario, use case, verification method and `TEST-VCU-<SWC>-NNN` work product.
4. If the upstream source is a body or powertrain requirement, link to the owning catalogue/page and keep the domain ID exact; when the upstream page is still in progress, mark the row as a planning reference in the gap analysis table.
5. When a V-model feature spec is created for a VCU function, pair requirements with `ATP/SCN` and `SYS/STP/STS` artifacts per the Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and add the feature link in the trace row.

## 9. References

Internal trace anchors (repository):

- [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body traceability](../../book/02-domains/body/04-requirements/traceability.md).
- [Powertrain domain README](../../book/02-domains/powertrain/README.md) sections 6-7 (proposed `REQ-PWT-*` and `SCN-PWT-*`).
- [Repository traceability matrix](../../book/04-requirements/traceability-matrix.md) and [scenario library conventions](../../book/05-scenarios/scenario-conventions.md).
- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

Public sources supporting the trace (all URLs accessed 2026-12-25):

1. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
2. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
3. ISO - ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses. https://www.iso.org/standard/68391.html
4. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
5. ISO - ISO 21448:2022 Road vehicles - Safety of the intended functionality. https://www.iso.org/standard/77490.html
6. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
7. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
8. ISO - ISO 16750-2:2023 Electrical loads. https://www.iso.org/standard/76119.html
9. ISO - ISO 16750-4:2023 Climatic loads. https://www.iso.org/standard/77580.html
10. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
11. UNECE R156 - Software update and software update management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system
12. AUTOSAR - E2E Protocol Specification, R22-11. https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
13. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
14. iso26262.academy - E-Gas Monitoring Concept. https://iso26262.academy/features/concepts/e-gas
15. SAE International 2007-01-1309 - Mechatronics for "Shift by Wire" - A Technical Challenge. https://doi.org/10.4271/2007-01-1309
16. MDPI Energies 18(10):2422 (2025) - Regenerative Braking Systems in Electric Vehicles: A Comprehensive Review. https://doi.org/10.3390/en18102422
17. Journal of Energy Storage (2023) - A comprehensive review of state of charge estimation in lithium-ion batteries used in electric vehicles. https://doi.org/10.1016/j.est.2023.108777
18. Applied Thermal Engineering (2023) - A review on thermal management of battery packs for electric vehicles. https://doi.org/10.1016/j.applthermaleng.2023.122035
19. Energy (2021) - A review on thermal management of lithium-ion batteries for electric vehicles. https://doi.org/10.1016/j.energy.2021.121652
20. GB 38031-2025 preview - Electric vehicles traction battery safety requirements. https://www.chinesestandard.net/PDF.aspx/GB38031-2025
