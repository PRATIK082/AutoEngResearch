# Hazard Analysis (FMEA): Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/system-design.md`
**Standard**: ISO 26262-3 HARA context combined with general-purpose FMEA (ASIL A illustrative for safety-relevant lighting behaviour; QM for convenience/diagnostic aspects)

## Overview

This document presents the Failure Mode and Effects Analysis (FMEA) for Automatic Low-Beam Control. Every system component (`SYS-001` to `SYS-008`) from `system-design.md` is assessed for potential failure modes across the lighting states defined in the system design. Each hazard receives a unique `HAZ-NNN` identifier and is linked to risk control measures (`REQ-NNN` / `SYS-NNN`), enabling the traceability chain: Hazard -> Mitigation -> Requirement -> Test Case.

The analysis covers the upstream fault-injection concerns of `SCN-BODY-EXT-012`: ambient light sensor invalid/short/open/implausible, LIN/CAN communication loss, lighting driver fault, lamp failure and power/voltage disturbances. Severity, likelihood and risk levels are assessed in the context of the declared ASIL A (illustrative) lighting function and its QM support functions; the HARA baseline must be confirmed by the responsible safety team per ISO 26262-3.

## ID Schema

- **Hazard ID**: `HAZ-{NNN}` - 3-digit zero-padded, sequential (HAZ-001, HAZ-002, ...).
- **ID Lineage**: From a HAZ row, read the Mitigation column to find `REQ-NNN` / `SYS-NNN` references. Consult `traceability-matrix.md` (Matrix H) for the full chain to verification test cases.

## Risk Matrix Definition

### Severity Scale

| Level | Definition |
|-------|-----------|
| Catastrophic | Death or permanent injury; complete system destruction |
| Critical | Severe injury or major system damage; immediate intervention required |
| Serious | Moderate injury or significant degradation; medical attention needed |
| Minor | Slight injury or minor degradation; first aid sufficient |
| Negligible | No injury; cosmetic or inconvenience-level impact |

### Likelihood Scale

| Level | Definition |
|-------|-----------|
| Frequent | Likely to occur often; continuously experienced |
| Probable | Will occur several times; expected to occur |
| Occasional | Likely to occur sometime; can reasonably be expected |
| Remote | Unlikely but possible; could occur in the life of the system |
| Improbable | So unlikely it can be assumed it will not occur |

### Risk Matrix (Severity x Likelihood)

| | Frequent | Probable | Occasional | Remote | Improbable |
|---|---|---|---|---|---|
| **Catastrophic** | Unacceptable | Unacceptable | Unacceptable | Undesirable | Undesirable |
| **Critical** | Unacceptable | Unacceptable | Undesirable | Undesirable | Tolerable |
| **Serious** | Unacceptable | Undesirable | Undesirable | Tolerable | Tolerable |
| **Minor** | Undesirable | Tolerable | Tolerable | Acceptable | Acceptable |
| **Negligible** | Tolerable | Acceptable | Acceptable | Acceptable | Acceptable |

## Operational States Reference

| State | Description | Source |
|-------|-------------|--------|
| OFF | Exterior lamps off; not READY, switch OFF or automatic function disabled | system-design.md Operational States |
| POSITION | Position/tail lamps only; manual POSITION or AUTO fallback while degraded | system-design.md Operational States |
| DRL | Daytime running lamps active in READY with bright ambient light | system-design.md Operational States |
| LOW_BEAM | Low beam and position lamps on, DRL off/dimmed, low-beam telltale on | system-design.md Operational States |
| FAULT | Degraded operation with active fault; manual fallback; DTC stored | system-design.md Operational States |

## Hazard Register (FMEA)

| HAZ ID | Component | Failure Mode | Operational State | Effect | Severity | Likelihood | Risk Level | Mitigation | Residual Risk |
|--------|-----------|-------------|-------------------|--------|----------|-----------|------------|------------|---------------|
| HAZ-001 | SYS-001 | Light switch position misread or stale (frame stuck at OFF or POSITION) | LOW_BEAM | Automatic low beam not requested in darkness although the driver selected AUTO | Serious | Occasional | Undesirable | REQ-009, REQ-IF-001, REQ-001 | Tolerable - E2E, timeout and plausibility checks detect the stale switch frame |
| HAZ-002 | SYS-002 | Ambient light signal stuck at bright or fails to report darkness | LOW_BEAM | Low beam not activated at night; reduced visibility | Critical | Occasional | Undesirable | REQ-005, REQ-008, REQ-NF-003 | Tolerable - stuck detection, plausibility and safe manual fallback with DTC |
| HAZ-003 | SYS-002 | False darkness reported due to sensor or frame corruption | DRL | Low beam activated in daylight; glare for others and unnecessary load | Minor | Occasional | Tolerable | REQ-NF-004, REQ-IF-002, REQ-004 | Acceptable - E2E freshness, range checks and 100 ms ON debounce |
| HAZ-004 | SYS-002 | Hysteresis or debounce timer error causing lamp chatter | LOW_BEAM | Repeated low-beam cycling, lamp wear and driver distraction | Minor | Occasional | Tolerable | REQ-004, REQ-013, REQ-CN-001 | Acceptable - validated calibration, hysteresis and tunnel logic |
| HAZ-005 | SYS-003 | State machine stuck or wrong transition delays LOW_BEAM beyond 300 ms | LOW_BEAM | Late low-beam activation in darkness | Serious | Occasional | Undesirable | REQ-001, REQ-NF-001, REQ-NF-002 | Tolerable - WCET budget, timing supervision and watchdog |
| HAZ-006 | SYS-003 | Unintended low-beam activation in OFF or POSITION or non-READY | OFF | Glare and quiescent battery drain while parked | Minor | Occasional | Tolerable | REQ-009, REQ-010, REQ-003 | Acceptable - state guards and READY gating |
| HAZ-007 | SYS-004 | Low-beam command frame lost or corrupted toward lighting driver | LOW_BEAM | Low beam switches off or flickers; loss of visibility | Serious | Occasional | Undesirable | REQ-IF-003, REQ-006, REQ-007 | Tolerable - E2E, timeout supervision and driver fail-safe |
| HAZ-008 | SYS-004 | Telltale frame missing or incorrect while low beam is active | LOW_BEAM | Driver unaware of lighting state; fault not indicated | Minor | Occasional | Tolerable | REQ-002, REQ-IF-004, REQ-011 | Acceptable - periodic retransmission and lamp status feedback |
| HAZ-009 | SYS-005 | Lamp open-load or LED/bulb failure not detected or reported | LOW_BEAM | Unannounced loss of one or both low beams | Serious | Occasional | Undesirable | REQ-007, REQ-011, REQ-IF-003 | Tolerable - driver feedback, 500 ms detection and telltale indication |
| HAZ-010 | SYS-005 | Driver over-temperature or overcurrent not limited | LOW_BEAM | Thermal damage to lamp driver or harness; possible smoke | Critical | Remote | Undesirable | REQ-007, REQ-011 | Tolerable - hardware current limit, thermal shutdown and DTC |
| HAZ-011 | SYS-006 | Fault escalation fails; AUTO remains active with invalid sensor or communication loss | LOW_BEAM | Erratic or missing low beam without the required manual fallback | Serious | Occasional | Undesirable | REQ-005, REQ-006, REQ-008 | Tolerable - central fault aggregation and default manual policy |
| HAZ-012 | SYS-006 | Premature recovery from FAULT while the fault cause persists | FAULT | Lamp chatter and unexpected low-beam toggling | Minor | Occasional | Tolerable | REQ-008, REQ-NF-003 | Acceptable - 5 s heal debounce and active-fault gating |
| HAZ-013 | SYS-007 | DTC not stored in NVM or lost across reset | FAULT | Fault hidden from service; latent failure remains | Minor | Occasional | Tolerable | REQ-012, REQ-IF-004 | Acceptable - NVM write verification, CRC and read-back test |
| HAZ-014 | SYS-007 | Tampered or invalid calibration or OTA configuration becomes active | LOW_BEAM | Thresholds outside the legal window, auto function disabled or misbehaving | Serious | Occasional | Undesirable | REQ-013, REQ-CN-001, REQ-CN-004 | Tolerable - signature check, CRC, default fallback and audit log |
| HAZ-015 | SYS-008 | Task overrun or missed 10 ms deadline delays low-beam response | DRL | Low-beam activation exceeds the 300 ms budget | Serious | Occasional | Undesirable | REQ-NF-001, REQ-NF-002, REQ-CN-003 | Tolerable - WCET budget, watchdog and timing supervision |
| HAZ-016 | SYS-008 | Brownout or sleep/wake sequencing causes lamp flicker or spurious flash | LOW_BEAM | Lamp flicker or unintended flash during cranking or wake | Minor | Occasional | Tolerable | REQ-010, REQ-CN-002 | Acceptable - under-voltage handling, init gating and timer reset |
| HAZ-017 | SYS-002 | Spoofed or replayed LIN sensor frame induces darkness state | LOW_BEAM | Unintended low beam and battery drain under cyber attack | Minor | Remote | Acceptable | REQ-NF-004, REQ-IF-002, REQ-CN-004 | Acceptable - E2E freshness, plausibility filtering and security logging |

## Progressive Deepening (Architecture-Level)

No additional architecture-level hazards were identified beyond the system-level register above. Architecture-level interface and protocol hazards (E2E corruption, timeout, stale frames, configuration tampering and timing overrun) are already captured in HAZ-007, HAZ-012, HAZ-013, HAZ-014, HAZ-015 and HAZ-017, and their mitigations are decomposed in `architecture-design.md` and verified by the integration and unit test plans.

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 8 (8 active, 0 deprecated) |
| Components with >=1 HAZ | 8 / 8 (100%) (active items only) |
| Total Hazards (HAZ) | 17 |
| System-level hazards | 17 |
| Architecture-level hazards | 0 (progressive deepening) |

### Severity Distribution

| Severity | Count | Percentage |
|----------|-------|------------|
| Catastrophic | 0 | 0.0% |
| Critical | 2 | 11.8% |
| Serious | 7 | 41.2% |
| Minor | 8 | 47.1% |
| Negligible | 0 | 0.0% |

### Risk Level Distribution

| Risk Level | Count | Percentage |
|------------|-------|------------|
| Unacceptable | 0 | 0.0% |
| Undesirable | 9 | 52.9% |
| Tolerable | 7 | 41.2% |
| Acceptable | 1 | 5.9% |

### Operational State Distribution

| State | Hazard Count |
|-------|-------------|
| OFF | 1 |
| POSITION | 0 |
| DRL | 2 |
| LOW_BEAM | 12 |
| FAULT | 2 |
| ALL | 0 |

## Uncovered Components

None - full coverage achieved.
