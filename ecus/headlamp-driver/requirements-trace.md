# ECU-BODY-HLD Requirements Traceability

**ECU:** ECU-BODY-HLD (headlamp driver ECU)  
**Scope:** Canonical body requirements `REQ-BODY-EXT-011..030` (exterior lighting function page) and `REQ-BODY-EXT-031..045` (exterior lighting deep dive), mapped to `REQ-HLD-BEAM-*`, `REQ-HLD-DIAG-*`, `IF-HLD-*` and `SCN-BODY-EXT-*` / `SCN-HLD-*`.  
**Status:** Draft (working baseline, 2026-12-26). Test IDs below are local verification identifiers *(illustrative)*.  
**Related:** [README.md](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [level-chain.md](level-chain.md), [SWC-HL-BEAM](swcs/SWC-HL-BEAM.md), [SWC-HL-DIAG](swcs/SWC-HL-DIAG.md).  
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Purpose and Reading Guide

This matrix provides bidirectional traceability from canonical body-domain requirements and scenarios to the two ECU-BODY-HLD software components. Where a requirement is owned by the BCM or another ECU, the row states the ECU-BODY-HLD execution or feedback role and names the owning sibling page rather than duplicating the requirement text. No canonical ID is renumbered or redefined; upstream definitions stay in [exterior-lighting.md](../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`, `SCN-BODY-EXT-011..020`) and [exterior-lighting.md](../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`).

## 2. Coverage Summary

| Upstream block | Canonical requirements | Allocated to ECU-BODY-HLD SWCs | BCM / other-ECU owned with ECU execution or feedback role |
|---|---|---|---|
| REQ-BODY-EXT-011..030 | 20 | 12 | 8 |
| REQ-BODY-EXT-031..045 | 15 | 11 | 4 |
| Total | 35 | 23 | 12 |

All 20 canonical scenarios `SCN-BODY-EXT-011..030` are referenced in sections 4 and 5; 12 scenarios are directly executed at the headlamp driver and 8 are BCM/cluster-level scenarios with ECU stimulus or feedback.

## 3. Verification Test ID Index

| Test ID | Level | Method | Covers |
|---|---|---|---|
| `HLD-UT-BEAM-001` | Unit / SIL | Timing and state test | REQ-HLD-BEAM-001, -002 |
| `HLD-UT-BEAM-002` | Unit / SIL | Mode precedence and interlock | REQ-HLD-BEAM-002, -003, -004, -005 |
| `HLD-UT-BEAM-003` | Unit / HIL | Pattern fuzz and inhibit injection | REQ-HLD-BEAM-003, -009 |
| `HLD-UT-BEAM-004` | Bench / HIL | Cold/warm ramp and supply sweep | REQ-HLD-BEAM-006 |
| `HLD-UT-BEAM-005` | HIL | Timeout, E2E and limp-home injection | REQ-HLD-BEAM-007, -008 |
| `HLD-UT-BEAM-006` | HIL | Sleep/wake and node-swap | REQ-HLD-BEAM-010 |
| `HLD-UT-DIAG-001` | Bench / HIL | Open-load, short and plausibility injection | REQ-HLD-DIAG-001, -002, -010 |
| `HLD-UT-DIAG-002` | Bench | Valid-load LED matrix and cold diagnosis | REQ-HLD-DIAG-003 |
| `HLD-UT-DIAG-003` | Thermal chamber | Derating, shutdown, hysteresis and retry | REQ-HLD-DIAG-004 |
| `HLD-UT-DIAG-004` | Bench / HIL | Cold crank, load dump and supply gating | REQ-HLD-DIAG-005 |
| `HLD-UT-DIAG-005` | HIL / UDS | DTC read/clear, security and EOL test | REQ-HLD-DIAG-006, -007, -008 |
| `HLD-UT-DIAG-006` | HIL / fuzz | LIN identity and CAN FD E2E fault injection | REQ-HLD-DIAG-009 |
| `HLD-IT-001` | Integration | BCM + ECU-BODY-HLD closed-loop HIL | REQ-BODY-EXT-011, -013, -018, -022, -023, -027, -032, -035 |
| `HLD-VT-001` | Vehicle | Automatic light, limp-home and telltale consistency | SCN-BODY-EXT-012, -018, -019, -023, -027 |

## 4. SWC Requirement Trace

### 4.1 SWC-HL-BEAM

| ECU requirement | Requirement summary | Upstream body requirement | Canonical scenario | ECU scenario | Verification test |
|---|---|---|---|---|---|
| REQ-HLD-BEAM-001 | Low-beam activation and regulation within 300 ms (illustrative) | REQ-BODY-EXT-011, REQ-BODY-EXT-013, REQ-BODY-EXT-036 | SCN-BODY-EXT-011, SCN-BODY-EXT-012, SCN-BODY-EXT-021, SCN-BODY-EXT-036 | SCN-HLD-BEAM-001, SCN-HLD-BEAM-003 | HLD-UT-BEAM-001, HLD-IT-001 |
| REQ-HLD-BEAM-002 | Mode precedence and manual/automatic execution | REQ-BODY-EXT-012, REQ-BODY-EXT-013 | SCN-BODY-EXT-013, SCN-BODY-EXT-021 | SCN-HLD-BEAM-001, SCN-HLD-BEAM-005 | HLD-UT-BEAM-001, HLD-UT-BEAM-002 |
| REQ-HLD-BEAM-003 | High beam interlock and simultaneous dip | REQ-BODY-EXT-018 | SCN-BODY-EXT-015 | SCN-HLD-BEAM-002 | HLD-UT-BEAM-002, HLD-IT-001 |
| REQ-HLD-BEAM-004 | DRL activation and inhibit interactions | REQ-BODY-EXT-014, REQ-BODY-EXT-015 | SCN-BODY-EXT-014 | SCN-HLD-BEAM-005 | HLD-UT-BEAM-002 |
| REQ-HLD-BEAM-005 | Front position lamp and limp-home position availability | REQ-BODY-EXT-014, REQ-BODY-EXT-035 | SCN-BODY-EXT-013, SCN-BODY-EXT-023 | SCN-HLD-BEAM-004, SCN-HLD-BEAM-005 | HLD-UT-BEAM-002, HLD-UT-BEAM-005 |
| REQ-HLD-BEAM-006 | Cold/warm lamp ramps, fade and voltage compensation | REQ-BODY-EXT-013, REQ-BODY-EXT-026 | SCN-BODY-EXT-017, SCN-BODY-EXT-025 | SCN-HLD-BEAM-003 | HLD-UT-BEAM-004 |
| REQ-HLD-BEAM-007 | Command integrity, timeout and fail-safe | REQ-BODY-EXT-027, REQ-BODY-EXT-032 | SCN-BODY-EXT-019, SCN-BODY-EXT-024 | SCN-HLD-BEAM-004 | HLD-UT-BEAM-005, HLD-IT-001 |
| REQ-HLD-BEAM-008 | Hardware limp-home sequencing | REQ-BODY-EXT-023, REQ-BODY-EXT-035 | SCN-BODY-EXT-018, SCN-BODY-EXT-023 | SCN-HLD-BEAM-004 | HLD-UT-BEAM-005, HLD-VT-001 |
| REQ-HLD-BEAM-009 | AFS/matrix pattern execution and fallback (SOTIF concern) | REQ-BODY-EXT-043 | SCN-BODY-EXT-022 | SCN-HLD-BEAM-006 | HLD-UT-BEAM-003 |
| REQ-HLD-BEAM-010 | Sleep/wake, output release and node-identity gating | REQ-BODY-EXT-025, REQ-BODY-EXT-031, REQ-BODY-EXT-044 | SCN-BODY-EXT-020, SCN-BODY-EXT-026, SCN-BODY-EXT-029 | SCN-HLD-BEAM-006 | HLD-UT-BEAM-006 |

### 4.2 SWC-HL-DIAG

| ECU requirement | Requirement summary | Upstream body requirement | Canonical scenario | ECU scenario | Verification test |
|---|---|---|---|---|---|
| REQ-HLD-DIAG-001 | Open-load detection, debounce and channel isolation | REQ-BODY-EXT-022, REQ-BODY-EXT-033, REQ-BODY-EXT-035 | SCN-BODY-EXT-018, SCN-BODY-EXT-023 | SCN-HLD-DIAG-001 | HLD-UT-DIAG-001, HLD-IT-001 |
| REQ-HLD-DIAG-002 | Short-circuit and overcurrent detection and shutdown | REQ-BODY-EXT-033 | SCN-BODY-EXT-023 | SCN-HLD-DIAG-002 | HLD-UT-DIAG-001 |
| REQ-HLD-DIAG-003 | PWM blanking, LED plausibility and false-DTC avoidance | REQ-BODY-EXT-033 | SCN-BODY-EXT-023, SCN-BODY-EXT-027 | SCN-HLD-DIAG-002 | HLD-UT-DIAG-002 |
| REQ-HLD-DIAG-004 | Thermal derating, shutdown, hysteresis and retry | REQ-BODY-EXT-034 | SCN-BODY-EXT-023 | SCN-HLD-DIAG-003 | HLD-UT-DIAG-003 |
| REQ-HLD-DIAG-005 | Supply-window gating and nuisance-DTC suppression | REQ-BODY-EXT-026, REQ-BODY-EXT-032 | SCN-BODY-EXT-017, SCN-BODY-EXT-025 | SCN-HLD-DIAG-004 | HLD-UT-DIAG-004 |
| REQ-HLD-DIAG-006 | Dem DTC storage, freeze frame and healing | REQ-BODY-EXT-028 | SCN-BODY-EXT-020, SCN-BODY-EXT-027 | SCN-HLD-DIAG-005 | HLD-UT-DIAG-005, HLD-VT-001 |
| REQ-HLD-DIAG-007 | UDS services and security interlocks | REQ-BODY-EXT-028, REQ-BODY-EXT-045 | SCN-BODY-EXT-027, SCN-BODY-EXT-028 | SCN-HLD-DIAG-005 | HLD-UT-DIAG-005 |
| REQ-HLD-DIAG-008 | 0x2F / 0x31 EOL and actuator override interlocks | REQ-BODY-EXT-028, REQ-BODY-EXT-045 | SCN-BODY-EXT-027 | SCN-HLD-DIAG-005 | HLD-UT-DIAG-005 |
| REQ-HLD-DIAG-009 | LIN node identity and CAN FD E2E supervision | REQ-BODY-EXT-029, REQ-BODY-EXT-031, REQ-BODY-EXT-045 | SCN-BODY-EXT-024, SCN-BODY-EXT-028 | SCN-HLD-DIAG-006 | HLD-UT-DIAG-006 |
| REQ-HLD-DIAG-010 | Plausibility and communication-loss monitoring | REQ-BODY-EXT-023, REQ-BODY-EXT-033 | SCN-BODY-EXT-018, SCN-BODY-EXT-024 | SCN-HLD-DIAG-001, SCN-HLD-DIAG-006 | HLD-UT-DIAG-001, HLD-UT-DIAG-006 |

## 5. Upstream Body Requirement Coverage (011..045)

Rows marked **Execute** are implemented inside ECU-BODY-HLD; rows marked **Support** are BCM/other-ECU-owned requirements to which ECU-BODY-HLD supplies execution, feedback or interlocks.

| Canonical requirement | Title | Role | ECU requirement / interface | Canonical scenario |
|---|---|---|---|---|
| REQ-BODY-EXT-011 | Automatic low beam activation | Execute | REQ-HLD-BEAM-001 | SCN-BODY-EXT-011, SCN-BODY-EXT-012 |
| REQ-BODY-EXT-012 | Manual light switch selection and override | Support | REQ-HLD-BEAM-002, IF-HLD-BEAM-001 | SCN-BODY-EXT-013 |
| REQ-BODY-EXT-013 | Low beam output control and degradation | Execute | REQ-HLD-BEAM-001, -002, -006 | SCN-BODY-EXT-012, SCN-BODY-EXT-021 |
| REQ-BODY-EXT-014 | DRL, position and registration plate lamp control | Execute | REQ-HLD-BEAM-004, -005 | SCN-BODY-EXT-014 |
| REQ-BODY-EXT-015 | DRL interaction with direction indicators and manual DRL off | Support | REQ-HLD-BEAM-004 | SCN-BODY-EXT-014 |
| REQ-BODY-EXT-016 | Turn indicator flashing and failure detection | Support | Out of scope (turn channels); fault feedback via IF-BCM-LIGHT-002 | SCN-BODY-EXT-014 |
| REQ-BODY-EXT-017 | Hazard warning signal | Support | Out of scope (turn channels); BCM/other lamp node | SCN-BODY-EXT-014 |
| REQ-BODY-EXT-018 | High beam and automatic high beam control | Execute | REQ-HLD-BEAM-003, IF-HLD-BEAM-002 | SCN-BODY-EXT-015 |
| REQ-BODY-EXT-019 | Stop lamp control and failure detection | Support | Out of scope (rear lamp node) | SCN-BODY-EXT-016 |
| REQ-BODY-EXT-020 | Reversing lamp interlock | Support | Out of scope (rear lamp node) | SCN-BODY-EXT-016 |
| REQ-BODY-EXT-021 | Rear fog lamp interlocks and latching | Support | Out of scope (rear lamp node) | SCN-BODY-EXT-016 |
| REQ-BODY-EXT-022 | Bulb and LED failure detection with tell-tale | Execute | REQ-HLD-DIAG-001, IF-HLD-DIAG-004, -005 | SCN-BODY-EXT-018, SCN-BODY-EXT-023 |
| REQ-BODY-EXT-023 | Lighting driver communication loss and limp-home | Execute | REQ-HLD-BEAM-007, -008, REQ-HLD-DIAG-010 | SCN-BODY-EXT-018, SCN-BODY-EXT-024 |
| REQ-BODY-EXT-024 | Welcome and goodbye exterior courtesy lighting | Support | Out of scope (courtesy/welcome channels); BCM/other lamp node | SCN-BODY-EXT-020, SCN-BODY-EXT-029 |
| REQ-BODY-EXT-025 | Sleep and wake exterior lighting behaviour | Execute | REQ-HLD-BEAM-010, IF-HLD-BEAM-003 | SCN-BODY-EXT-020, SCN-BODY-EXT-026 |
| REQ-BODY-EXT-026 | Low-voltage operation, load shedding and EMC immunity | Execute | REQ-HLD-BEAM-006, REQ-HLD-DIAG-005 | SCN-BODY-EXT-017, SCN-BODY-EXT-025 |
| REQ-BODY-EXT-027 | Network-loss fail-safe lighting state | Execute | REQ-HLD-BEAM-007, IF-HLD-BEAM-001 | SCN-BODY-EXT-019 |
| REQ-BODY-EXT-028 | Diagnostic services and DTC healing | Execute | REQ-HLD-DIAG-006, -007, -008, IF-HLD-DIAG-004, -007 | SCN-BODY-EXT-020, SCN-BODY-EXT-027 |
| REQ-BODY-EXT-029 | Security of lighting commands and configuration | Execute | REQ-HLD-BEAM-007, REQ-HLD-DIAG-007, -009 | SCN-BODY-EXT-028 |
| REQ-BODY-EXT-030 | Tell-tale consistency and lamp self-test | Support | REQ-HLD-BEAM-006, REQ-HLD-DIAG-008, IF-HLD-DIAG-005 | SCN-BODY-EXT-020, SCN-BODY-EXT-027 |
| REQ-BODY-EXT-031 | LIN lamp node discovery and auto-addressing | Execute | REQ-HLD-BEAM-010, REQ-HLD-DIAG-009, IF-HLD-DIAG-008 | SCN-BODY-EXT-024 |
| REQ-BODY-EXT-032 | Lamp ECU fail-safe state on communication or supply loss | Execute | REQ-HLD-BEAM-007, -008, REQ-HLD-DIAG-005 | SCN-BODY-EXT-019, SCN-BODY-EXT-024 |
| REQ-BODY-EXT-033 | LED open-load and short-circuit detection | Execute | REQ-HLD-DIAG-001, -002, -003, -010 | SCN-BODY-EXT-023 |
| REQ-BODY-EXT-034 | Thermal protection of exterior lamp drivers | Execute | REQ-HLD-DIAG-004, IF-HLD-DIAG-006 | SCN-BODY-EXT-023 |
| REQ-BODY-EXT-035 | Dipped-beam failure tell-tale and limp-home | Execute | REQ-HLD-BEAM-005, -008, REQ-HLD-DIAG-001 | SCN-BODY-EXT-023 |
| REQ-BODY-EXT-036 | Automatic dipped-beam response time | Execute | REQ-HLD-BEAM-001, IF-HLD-BEAM-001 | SCN-BODY-EXT-021 |
| REQ-BODY-EXT-037 | Light sensor fault fallback | Support | BCM-owned; ECU executes resulting lamp mode via IF-HLD-BEAM-001 | SCN-BODY-EXT-022 |
| REQ-BODY-EXT-038 | Tunnel, garage and transient-light qualification | Support | BCM-owned; ECU executes resulting lamp mode via IF-HLD-BEAM-001 | SCN-BODY-EXT-021 |
| REQ-BODY-EXT-039 | Welcome lighting | Support | Out of scope (BCM/other lamp node) | SCN-BODY-EXT-029 |
| REQ-BODY-EXT-040 | Goodbye and follow-me-home lighting | Support | Out of scope (BCM/other lamp node) | SCN-BODY-EXT-029 |
| REQ-BODY-EXT-041 | Hazard warning and emergency stop signal | Support | Out of scope (turn/stop lamp nodes) | SCN-BODY-EXT-030 |
| REQ-BODY-EXT-042 | Tell-tale indication and colour compliance | Support | Cluster/BCM-owned; ECU supplies fault status via IF-BCM-LIGHT-002 | SCN-BODY-EXT-027 |
| REQ-BODY-EXT-043 | Matrix AFS and adaptive main-beam fallback | Execute | REQ-HLD-BEAM-003, -009 | SCN-BODY-EXT-022 |
| REQ-BODY-EXT-044 | Sleep, wake and quiescent current | Execute | REQ-HLD-BEAM-010, IF-HLD-BEAM-003 | SCN-BODY-EXT-026 |
| REQ-BODY-EXT-045 | Diagnostic and re-addressing protection | Execute | REQ-HLD-DIAG-007, -008, -009 | SCN-BODY-EXT-028 |

## 6. Scenario Coverage Matrix

| Canonical scenario | ECU-BODY-HLD role | Local ECU scenario |
|---|---|---|
| SCN-BODY-EXT-011 | Execute low-beam target | SCN-HLD-BEAM-001 |
| SCN-BODY-EXT-012 | Execute automatic low beam | SCN-HLD-BEAM-001 |
| SCN-BODY-EXT-013 | Execute manual mode and DRL/position | SCN-HLD-BEAM-001, SCN-HLD-BEAM-005 |
| SCN-BODY-EXT-014 | Execute DRL/turn interaction result | SCN-HLD-BEAM-005 |
| SCN-BODY-EXT-015 | Execute high-beam dip and inhibit | SCN-HLD-BEAM-002 |
| SCN-BODY-EXT-016 | Support (rear lamp node) | None |
| SCN-BODY-EXT-017 | Execute load shedding and compensation | SCN-HLD-BEAM-003, SCN-HLD-DIAG-004 |
| SCN-BODY-EXT-018 | Execute driver fault and limp-home | SCN-HLD-BEAM-004, SCN-HLD-DIAG-001 |
| SCN-BODY-EXT-019 | Execute network-loss fail-safe | SCN-HLD-BEAM-004 |
| SCN-BODY-EXT-020 | Execute sleep, wake and DTC healing | SCN-HLD-BEAM-006, SCN-HLD-DIAG-005 |
| SCN-BODY-EXT-021 | Execute hysteresis result on low beam | SCN-HLD-BEAM-001 |
| SCN-BODY-EXT-022 | Execute sensor-loss / AFS fallback | SCN-HLD-BEAM-006 |
| SCN-BODY-EXT-023 | Execute open-load, limp-home and thermal derating | SCN-HLD-DIAG-001, SCN-HLD-DIAG-003 |
| SCN-BODY-EXT-024 | Execute LIN/CAN loss and node discovery | SCN-HLD-BEAM-004, SCN-HLD-DIAG-006 |
| SCN-BODY-EXT-025 | Execute cold crank and supply freeze | SCN-HLD-BEAM-003, SCN-HLD-DIAG-004 |
| SCN-BODY-EXT-026 | Execute sleep, hazard wake and quiescent | SCN-HLD-BEAM-006 |
| SCN-BODY-EXT-027 | Execute DTC, lamp test and healing | SCN-HLD-DIAG-002, SCN-HLD-DIAG-005 |
| SCN-BODY-EXT-028 | Execute security rejection and identity check | SCN-HLD-DIAG-005, SCN-HLD-DIAG-006 |
| SCN-BODY-EXT-029 | Support (courtesy/welcome channels) | None |
| SCN-BODY-EXT-030 | Support (hazard/emergency stop) | None |
| SCN-BODY-EXT-031..045 | Covered in section 5 execute/support rows | SCN-HLD-BEAM-001..006, SCN-HLD-DIAG-001..006 |

## 7. Use Case and Interface Index

| Use Case | Owning SWC | Linked Interfaces |
|---|---|---|
| UC-HLD-BEAM-001 | SWC-HL-BEAM | IF-HLD-BEAM-001, -003, -004, -005, -006, IF-HLD-BEAM-008 |
| UC-HLD-BEAM-002 | SWC-HL-BEAM | IF-HLD-BEAM-001, -002, -005, -006 |
| UC-HLD-BEAM-003 | SWC-HL-BEAM | IF-HLD-BEAM-003, -005, IF-HLD-DIAG-006 |
| UC-HLD-BEAM-004 | SWC-HL-BEAM | IF-HLD-BEAM-001, -007, IF-HLD-DIAG-005, -006 |
| UC-HLD-DIAG-001 | SWC-HL-DIAG | IF-HLD-DIAG-001, -002, -004, -005, -006 |
| UC-HLD-DIAG-002 | SWC-HL-DIAG | IF-HLD-DIAG-002, -004, -006 |
| UC-HLD-DIAG-003 | SWC-HL-DIAG | IF-HLD-DIAG-004, -007 |
| UC-HLD-DIAG-004 | SWC-HL-DIAG | IF-HLD-DIAG-007, -008 |

External canonical bus interfaces `IF-BCM-LIGHT-001` (lamp requests) and `IF-BCM-LIGHT-002` (lamp status/fault feedback) are documented in [bcm/architecture.md](../bcm/architecture.md); internal ECU interfaces are catalogued in [architecture.md](architecture.md), section 4.

## 8. Open Gaps and Assumptions

- All local test IDs (`HLD-UT-*`, `HLD-IT-*`, `HLD-VT-*`) are illustrative until the OEM test management system assigns IDs.
- ASIL A local path is an SEooC assumption; confirmation depends on the vehicle HARA and the final BCM/limp-home safety allocation.
- Requirements `REQ-BODY-EXT-016`, `-017`, `-019`, `-020`, `-021`, `-024`, `-037`, `-038`, `-039`, `-040`, `-041`, `-042` are owned by BCM, cluster or other lamp nodes; ECU-BODY-HLD only consumes the resulting commands or provides status feedback.
- Numerical thresholds (open-load 40 mA, short 4.5 A, debounce 200 ms / 40 ms, derating 85-115 degC, 300 ms low-beam ramp, 100 ms timeout) are *(illustrative)* and require LED module, driver IC and OEM calibration data.

## Reality Cross-Check

| Claim / value | Reality / source | Notes |
|---|---|---|
| Traceability structure and canonical ID blocks | Spec Kit V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) section 3.1 and 7; [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Repository convention; verified against function and deep-dive pages |
| Automatic dipped-beam response and lamp-failure signalling | UN R48 Annex 13 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); UN R148/R149 in [UNECE R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25 | Standard; 300 ms target is (illustrative) |
| LED open-load false-DTC problem pattern | [PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md); TI SLVAG33 ([TI](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25) | Repository pattern and vendor claim; thresholds are (illustrative) |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | UN Regulation No. 48 | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 2 | UNECE addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> | 2026-12-25 |
| 3 | TI SLVAG33 open-load detection guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> | 2026-12-25 |
| 4 | Exterior lighting function page (repository) | [exterior-lighting.md](../../book/02-domains/body/03-functions/exterior-lighting.md) | 2026-12-26 |
| 5 | Exterior lighting deep dive (repository) | [exterior-lighting.md](../../book/02-domains/body/deep-dives/exterior-lighting.md) | 2026-12-26 |
| 6 | BCM architecture (repository) | [architecture.md](../bcm/architecture.md) | 2026-12-26 |
| 7 | Problem pattern PP-BODY-002 (repository) | [PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) | 2026-12-26 |
| 8 | Spec Kit V-Model Playbook (repository) | SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | 2026-12-26 |
| 9 | Requirement Decomposition Standard (repository) | [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | 2026-12-26 |
