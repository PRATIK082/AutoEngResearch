# ECU-BODY-HVAC Requirements Traceability

**ECU ID:** ECU-BODY-HVAC
**Status:** Draft (2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

**Related pages:** [README](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [level-chain.md](level-chain.md), [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md), [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [Body Traceability](../../book/02-domains/body/04-requirements/traceability.md).

## 1. Purpose and Conventions

This document provides the bidirectional allocation from canonical body-domain climate requirements `REQ-BODY-CLI-001..010` and scenarios `SCN-BODY-CLI-001..005` (single source of truth: [Climate Control](../../book/02-domains/body/03-functions/climate-control.md)) to the three SWCs of `ECU-BODY-HVAC` and their local requirements `REQ-HVAC-HMI-*`, `REQ-HVAC-CTRL-*` and `REQ-HVAC-DIAG-*`. Local requirements are additive and never renumber or redefine canonical IDs. Verification methods reference HIL bench, SIL/unit test, LIN/CAN conformance, climatic chamber, FMVSS 103 demonstration and diagnostic conformance as defined on the function page.

## 2. Body Requirement Allocation (REQ-BODY-CLI-001..010)

| Body requirement | Title (function page) | Local REQ-HVAC-* | Owning SWC | Body scenarios | Verification |
|---|---|---|---|---|---|
| `REQ-BODY-CLI-001` | Automatic climate control | `REQ-HVAC-CTRL-001`, `REQ-HVAC-CTRL-003`, `REQ-HVAC-CTRL-014` | `SWC-HVAC-CTRL` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | HIL step response, climatic-chamber test, SIL AUTO loop |
| `REQ-BODY-CLI-002` | Manual and panel control | `REQ-HVAC-HMI-001`, `REQ-HVAC-HMI-002`, `REQ-HVAC-HMI-007`, `REQ-HVAC-CTRL-002`, `REQ-HVAC-CTRL-004` | `SWC-HVAC-HMI`, `SWC-HVAC-CTRL` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | HIL panel response test, LIN conformance |
| `REQ-BODY-CLI-003` | Rear zone control | `REQ-HVAC-HMI-005`, `REQ-HVAC-CTRL-001`, `REQ-HVAC-CTRL-004` | `SWC-HVAC-HMI`, `SWC-HVAC-CTRL` | `SCN-BODY-CLI-001` | HIL dual-zone bench and vehicle test |
| `REQ-BODY-CLI-004` | Defrost and demist performance | `REQ-HVAC-CTRL-005`, `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-HMI-004` | `SWC-HVAC-CTRL`, `SWC-HVAC-HMI` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | FMVSS 103 chamber test, HIL fault injection, cold-chamber test |
| `REQ-BODY-CLI-005` | Air quality and recirculation | `REQ-HVAC-CTRL-006`, `REQ-HVAC-DIAG-003` | `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002` | HIL sensor injection, vehicle air-quality test |
| `REQ-BODY-CLI-006` | Compressor and refrigerant safety | `REQ-HVAC-CTRL-007`, `REQ-HVAC-DIAG-003` | `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG` | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | HIL fault injection, bench overpressure test |
| `REQ-BODY-CLI-007` | Heating power and thermal limits | `REQ-HVAC-CTRL-008`, `REQ-HVAC-CTRL-013` | `SWC-HVAC-CTRL` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` | HIL power-limit test, climatic-chamber vehicle test |
| `REQ-BODY-CLI-008` | Remote preconditioning safety and security | `REQ-HVAC-CTRL-009`, `REQ-HVAC-HMI-006`, `REQ-HVAC-DIAG-010` | `SWC-HVAC-CTRL`, `SWC-HVAC-HMI`, `SWC-HVAC-DIAG` | `SCN-BODY-CLI-005` | HIL interlock injection, security penetration test |
| `REQ-BODY-CLI-009` | Blower and actuator fault detection | `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-DIAG-001`, `REQ-HVAC-DIAG-002`, `REQ-HVAC-HMI-004` | `SWC-HVAC-DIAG`, `SWC-HVAC-CTRL`, `SWC-HVAC-HMI` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` | HIL fault injection, bench stall test, vehicle test |
| `REQ-BODY-CLI-010` | Network supervision and diagnostics | `REQ-HVAC-CTRL-012`, `REQ-HVAC-HMI-003`, `REQ-HVAC-HMI-008`, `REQ-HVAC-DIAG-004`, `REQ-HVAC-DIAG-005`, `REQ-HVAC-DIAG-006`, `REQ-HVAC-DIAG-007`, `REQ-HVAC-DIAG-008`, `REQ-HVAC-DIAG-009` | `SWC-HVAC-DIAG`, `SWC-HVAC-CTRL`, `SWC-HVAC-HMI` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | HIL network fault injection, UDS conformance and security tests |

## 3. SWC Requirement Trace Matrix

### 3.1 SWC-HVAC-HMI

| Local requirement | Statement summary | Upstream body requirement | Body scenario | Local scenario / use case | Verification |
|---|---|---|---|---|---|
| `REQ-HVAC-HMI-001` | Encoder/button scan, 20-50 ms debounce (illustrative), stuck-input guard | `REQ-BODY-CLI-002` | `SCN-BODY-CLI-001` | `SCN-HVAC-HMI-001`, `UC-HVAC-HMI-001` | SIL / bench switch bounce |
| `REQ-HVAC-HMI-002` | Display of setpoint, ambient, mode, blower, AUTO, DEFROST, recirc and rear lock | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003` | `SCN-BODY-CLI-001` | `SCN-HVAC-HMI-001` | HIL display check |
| `REQ-HVAC-HMI-003` | `HmiCmd` and `PanelStatus` frame generation with counter/checksum and heartbeat | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-004` | `SCN-HVAC-HMI-003` | LIN conformance / HIL fault injection |
| `REQ-HVAC-HMI-004` | Climate and visibility warning telltale rendering from `WarnReq` | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009` | `SCN-BODY-CLI-003` | `SCN-HVAC-HMI-004` | HIL telltale test |
| `REQ-HVAC-HMI-005` | Rear-zone control lock and rejection feedback | `REQ-BODY-CLI-003` | `SCN-BODY-CLI-001` | `SCN-HVAC-HMI-002` | HIL rear-panel test |
| `REQ-HVAC-HMI-006` | Preconditioning status and reservation display | `REQ-BODY-CLI-008` | `SCN-BODY-CLI-005` | `UC-HVAC-HMI-003` | HIL status test |
| `REQ-HVAC-HMI-007` | Ambient-driven backlight dimming, wake illumination and sleep off | `REQ-BODY-CLI-002` | `SCN-BODY-CLI-001` | `UC-HVAC-HMI-002` | Bench lux sweep / sleep-current test |
| `REQ-HVAC-HMI-008` | Display or encoder failure fallback with `B1D49-96` (illustrative) | `REQ-BODY-CLI-010` | `SCN-BODY-CLI-004` | `SCN-HVAC-HMI-004` | HIL display fault injection |
| `REQ-HVAC-HMI-009` | Local panel wake and inactivity sleep entry | `REQ-BODY-CLI-010` | `SCN-BODY-CLI-001` | `UC-HVAC-HMI-002` | Bench wake/sleep timing |
| `REQ-HVAC-HMI-010` | Diagnostic actuator-test mode indication under secured session | `REQ-BODY-CLI-010` | `SCN-BODY-CLI-003` | `SCN-HVAC-HMI-004` | HIL UDS session matrix |

### 3.2 SWC-HVAC-CTRL

| Local requirement | Statement summary | Upstream body requirement | Body scenario | Local scenario / use case | Verification |
|---|---|---|---|---|---|
| `REQ-HVAC-CTRL-001` | Front and rear setpoint arbitration and dual-zone targets (default 22 degC, illustrative) | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-003` | `SCN-BODY-CLI-001` | `SCN-HVAC-CTRL-001`, `UC-HVAC-CTRL-001` | SIL / HIL dual-zone |
| `REQ-HVAC-CTRL-002` | Panel request plausibility, E2E validation and 200 ms response (illustrative) | `REQ-BODY-CLI-002` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | `SCN-HVAC-CTRL-002` | HIL response / LIN fault injection |
| `REQ-HVAC-CTRL-003` | AUTO closed-loop blower, blend, mode, recirculation and HV requests, <= 100 ms update (illustrative) | `REQ-BODY-CLI-001` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | `SCN-HVAC-CTRL-001` | HIL step response / climatic chamber |
| `REQ-HVAC-CTRL-004` | Manual override and mode hold, Manual until AUTO explicitly selected | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003` | `SCN-BODY-CLI-001` | `UC-HVAC-CTRL-002` | HIL mode matrix |
| `REQ-HVAC-CTRL-005` | Defrost/demist entry <= 1 s, fresh air, recirc closed, windshield, max blower, heat/dehumidify (illustrative) | `REQ-BODY-CLI-004` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | `SCN-HVAC-CTRL-003` | FMVSS 103 chamber / HIL |
| `REQ-HVAC-CTRL-006` | Air-quality and humidity recirculation selection with 10 min cap (illustrative) | `REQ-BODY-CLI-005` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002` | `UC-HVAC-CTRL-001` | HIL sensor injection |
| `REQ-HVAC-CTRL-007` | Compressor removal <= 100 ms on high pressure (32 bar illustrative), invalid pressure or feedback loss | `REQ-BODY-CLI-006` | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | `SCN-HVAC-CTRL-005` | HIL pressure fault injection |
| `REQ-HVAC-CTRL-008` | HV PTC envelope <= 85 degC and <= 10 kW per heater (illustrative) with HV power/SoC derate | `REQ-BODY-CLI-007` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` | `UC-HVAC-CTRL-003` | HIL power-limit test |
| `REQ-HVAC-CTRL-009` | Remote preconditioning safety and authentication gates, abort conditions | `REQ-BODY-CLI-008` | `SCN-BODY-CLI-005` | `SCN-HVAC-CTRL-004` | HIL security/interlock test |
| `REQ-HVAC-CTRL-010` | Blower/flap request generation bounded by feedback plausibility | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009` | `SCN-BODY-CLI-003` | `SCN-HVAC-CTRL-005` | HIL actuator fault injection |
| `REQ-HVAC-CTRL-011` | Fail-safe airflow path (windshield, fresh air, max blower) and warning request | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` | `SCN-HVAC-CTRL-005` | HIL fail-safe verification |
| `REQ-HVAC-CTRL-012` | LIN/CAN supervision and fallback holding last valid setpoint/mode | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-004` | `SCN-HVAC-CTRL-002` | HIL network loss test |
| `REQ-HVAC-CTRL-013` | Low-voltage load shedding below 9.5 V for 500 ms and recovery above 10.5 V for 2 s (illustrative) | `REQ-BODY-CLI-007`, `REQ-BODY-CLI-004` | `SCN-BODY-CLI-002` | `SCN-HVAC-CTRL-003` | Bench supply sweep |
| `REQ-HVAC-CTRL-014` | Dual-copy CRC-protected NVM setpoint persistence and boot selection | `REQ-BODY-CLI-001` | `SCN-BODY-CLI-001` | `UC-HVAC-CTRL-004` | SIL bit-flip / bench power-cut |

### 3.3 SWC-HVAC-DIAG

| Local requirement | Statement summary | Upstream body requirement | Body scenario | Local scenario / use case | Verification |
|---|---|---|---|---|---|
| `REQ-HVAC-DIAG-001` | Blower open/short/stall/tach deviation detection <= 2 s (illustrative) | `REQ-BODY-CLI-009` | `SCN-BODY-CLI-003` | `SCN-HVAC-DIAG-001` | Bench blower stall / HIL |
| `REQ-HVAC-DIAG-002` | Flap actuator stall/feedback deviation <= 5 s and re-home support (illustrative) | `REQ-BODY-CLI-009` | `SCN-BODY-CLI-003` | `SCN-HVAC-DIAG-002` | Bench jam / UDS 0x31 |
| `REQ-HVAC-DIAG-003` | Sensor range, stuck-signal, rate and cross-plausibility (temp, humidity, PM2.5, pressure) | `REQ-BODY-CLI-005`, `REQ-BODY-CLI-006` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` | `SCN-HVAC-DIAG-003` | HIL sensor fault injection |
| `REQ-HVAC-DIAG-004` | LIN/CAN E2E counter, checksum and timeout supervision | `REQ-BODY-CLI-010` | `SCN-BODY-CLI-004` | `SCN-HVAC-DIAG-004` | HIL bus fault injection |
| `REQ-HVAC-DIAG-005` | DTC storage with illustrative SAE J2012-style `B1D4x`/`U1D4x` codes and snapshots | `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | `SCN-HVAC-DIAG-001` | UDS 0x19 snapshot read |
| `REQ-HVAC-DIAG-006` | UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x2E, 0x2F, 0x31, 0x3E, 0x85 | `REQ-BODY-CLI-010` | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | `SCN-HVAC-DIAG-004` | UDS conformance test |
| `REQ-HVAC-DIAG-007` | Actuator test gating: extended session, 0x27/0x29 auth, standstill, 30 s cap (illustrative) | `REQ-BODY-CLI-010` | `SCN-BODY-CLI-003` | `SCN-HVAC-DIAG-004` | HIL security and standstill matrix |
| `REQ-HVAC-DIAG-008` | Fault healing after calibrated fault-free cycles | `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-004` | `UC-HVAC-DIAG-002` | HIL recovery test |
| `REQ-HVAC-DIAG-009` | Independent watchdog and safe-state latch on loss of supervision | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | `SCN-HVAC-DIAG-004` | HIL watchdog reset test |
| `REQ-HVAC-DIAG-010` | Rejected remote/diagnostic security event logging | `REQ-BODY-CLI-008`, `REQ-BODY-CLI-010` | `SCN-BODY-CLI-005` | `UC-HVAC-DIAG-003` | HIL security log inspection |

## 4. Body Scenario Coverage (SCN-BODY-CLI-001..005)

| Body scenario | Focus | Local scenarios | Local requirements exercised | Expected fallback / recovery |
|---|---|---|---|---|
| `SCN-BODY-CLI-001` | AUTO wake-up, comfort, rear zone, air quality | `SCN-HVAC-CTRL-001`, `SCN-HVAC-HMI-001`, `SCN-HVAC-HMI-002` | `REQ-HVAC-CTRL-001`, `REQ-HVAC-CTRL-003`, `REQ-HVAC-CTRL-006`, `REQ-HVAC-CTRL-014`, `REQ-HVAC-HMI-001..003`, `REQ-HVAC-HMI-005` | Rear lock release restores rear input within 500 ms (illustrative) |
| `SCN-BODY-CLI-002` | Defrost/demist in cold soak with low-voltage shedding | `SCN-HVAC-CTRL-003`, `SCN-HVAC-HMI-004` | `REQ-HVAC-CTRL-005`, `REQ-HVAC-CTRL-008`, `REQ-HVAC-CTRL-013`, `REQ-HVAC-DIAG-003`, `REQ-HVAC-HMI-004` | Shed below 9.5 V, recover above 10.5 V; invalid humidity leaves manual Defrost functional |
| `SCN-BODY-CLI-003` | Blower stall and blend door actuator failure during defrost | `SCN-HVAC-CTRL-005`, `SCN-HVAC-DIAG-001`, `SCN-HVAC-DIAG-002`, `SCN-HVAC-HMI-004` | `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-DIAG-001`, `REQ-HVAC-DIAG-002`, `REQ-HVAC-DIAG-005..007` | Fail-safe airflow path and warning; re-home blend door with 0x31 after repair |
| `SCN-BODY-CLI-004` | LIN panel, powertrain message and compressor feedback loss | `SCN-HVAC-CTRL-002`, `SCN-HVAC-DIAG-004`, `SCN-HVAC-HMI-003` | `REQ-HVAC-CTRL-007`, `REQ-HVAC-CTRL-012`, `REQ-HVAC-DIAG-004`, `REQ-HVAC-DIAG-005`, `REQ-HVAC-DIAG-008`, `REQ-HVAC-HMI-003` | Hold last valid setpoint on panel loss (`U0164-87`); remove compressor request on powertrain loss (`U0100-87`) |
| `SCN-BODY-CLI-005` | Remote preconditioning acceptance, security rejection, refrigerant pressure fault | `SCN-HVAC-CTRL-004`, `SCN-HVAC-CTRL-005`, `SCN-HVAC-DIAG-003` | `REQ-HVAC-CTRL-007`, `REQ-HVAC-CTRL-008`, `REQ-HVAC-CTRL-009`, `REQ-HVAC-DIAG-003`, `REQ-HVAC-DIAG-010`, `REQ-HVAC-HMI-006` | Reject unauthenticated or unsafe requests; invalid pressure removes compressor request |

## 5. Interface Trace

| Interface ID | Upstream requirements | Local requirements | Architecture reference |
|---|---|---|---|
| `IF-HVAC-HMI-001`, `IF-HVAC-HMI-002` | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003` | `REQ-HVAC-HMI-001`, `REQ-HVAC-HMI-002`, `REQ-HVAC-HMI-007` | [architecture.md](architecture.md) Section 3.1 |
| `IF-HVAC-HMI-003` | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-010`, `REQ-BODY-SYS-020` | `REQ-HVAC-HMI-003`, `REQ-HVAC-DIAG-004` | [architecture.md](architecture.md) Section 3.2 |
| `IF-HVAC-CTRL-001` | `REQ-BODY-CLI-008`, `REQ-BODY-CLI-010` | `REQ-HVAC-CTRL-009`, `REQ-HVAC-CTRL-012`, `REQ-HVAC-DIAG-004` | [architecture.md](architecture.md) Section 3.1 |
| `IF-HVAC-CTRL-002` | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-005` | `REQ-HVAC-CTRL-003`, `REQ-HVAC-CTRL-005`, `REQ-HVAC-CTRL-006`, `REQ-HVAC-DIAG-003` | [architecture.md](architecture.md) Section 3.1 |
| `IF-HVAC-CTRL-003`, `IF-HVAC-CTRL-004` | `REQ-BODY-CLI-009` | `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-DIAG-001`, `REQ-HVAC-DIAG-002` | [architecture.md](architecture.md) Section 3.1 |
| `IF-HVAC-CTRL-005` | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007` | `REQ-HVAC-CTRL-007`, `REQ-HVAC-CTRL-008` | [architecture.md](architecture.md) Section 3.1 |
| `IF-HVAC-DIAG-001`, `IF-HVAC-DIAG-002` | `REQ-BODY-CLI-010` | `REQ-HVAC-DIAG-005..010`, `REQ-HVAC-HMI-004`, `REQ-HVAC-HMI-010` | [architecture.md](architecture.md) Sections 3.1 and 7 |

## 6. Coverage Summary and Gap Analysis

| Metric | Count | Notes |
|---|---|---|
| Canonical body requirements traced | 10 of 10 (`REQ-BODY-CLI-001..010`) | Complete, single-source anchors in function page |
| Canonical body scenarios traced | 5 of 5 (`SCN-BODY-CLI-001..005`) | Complete |
| Local SWC requirements | 10 HMI + 14 CTRL + 10 DIAG = 34 | All trace to at least one canonical ID |
| Local scenarios / use cases | Defined per SWC page | Mapped to canonical scenarios above |

**Known gaps and assumptions (illustrative).** ASIL A targets and FTTI budgets are provisional pending item-level HARA. DTC hex codes `B1D4x`, `U1D4x`, `U1D41-87` and `B1D49-96` are illustrative placeholders. The OEM allocation of `SWC-HVAC-CTRL` and `SWC-HVAC-DIAG` to an integrated panel ECU versus a separate air-handling controller is an assumption; the trace rows remain valid under either split, but the physical LIN/CAN boundary moves.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| `REQ-BODY-CLI-001..010` and `SCN-BODY-CLI-001..005` are the canonical climate requirement and scenario blocks | [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md); Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) Section 3.1 | Repository baseline; accessed 2026-12-25 |
| UDS defines diagnostic services for DTC read, live data, write and actuator control; body DTCs follow SAE J2012-style B and U code structure | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [Wikipedia - Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services) | Standard / secondary source; accessed 2026-12-25. Specific `B1D4x`/`U1D4x` codes are **(illustrative)** |
| Defrost and visibility performance is regulated by FMVSS 103 | [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) | Regulation; accessed 2026-12-25. Detection times are **(illustrative)** |

## References

1. [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md).
2. Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
3. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
4. [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).
5. [Body Traceability](../../book/02-domains/body/04-requirements/traceability.md).
6. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
7. [Wikipedia - Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services) - accessed 2026-12-25.
8. [49 CFR 571.103 - FMVSS 103](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25.
