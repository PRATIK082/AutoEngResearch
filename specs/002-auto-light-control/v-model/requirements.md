# V-Model Requirements Specification: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/spec.md`; upstream handbook requirement `REQ-BODY-EXT-011` and upstream scenario `SCN-BODY-EXT-012` (exterior lighting function page `book/02-domains/body/03-functions/exterior-lighting.md` and deep dive `book/02-domains/body/deep-dives/exterior-lighting.md`, present at finalization; owned by the Wave C exterior-lighting agent)

## Overview

This specification defines the automatic low-beam (auto light) control feature for the body domain. It covers the software allocated to the BCM software component `SWC-BCM-LIGHT` and the lighting-driver software component `SWC-LIGHT-BEAM`, with supporting behavior in the rain/light sensor link, body CAN bus, telltale path, diagnostics (UDS/DTC) and configuration.

The feature implements the upstream body requirement `REQ-BODY-EXT-011` (Automatic low-beam activation) and upstream scenario `SCN-BODY-EXT-012` (Low beam activation with automatic light control), extending them with the fault-injection and recovery behavior required for series production: when the vehicle is READY, the light switch is in AUTO and a valid ambient light signal indicates darkness, low beam turns on within 300 ms (illustrative internal target, inside the UN R48 Annex 13 maximum of 2 s), the low-beam telltale turns on and DRL transitions to position-lamp operation. Sensor invalid/short/open/implausible faults, LIN/CAN communication loss and lighting-driver faults degrade the feature to manual lighting with DTC storage.

Safety classification is mixed and explicitly labelled: safety-relevant activation and degradation behaviour is treated as ASIL A (illustrative) and QM is applied to convenience, calibration and logging aspects. All numeric values marked (illustrative) are engineering targets to be confirmed by the responsible safety and validation teams; regulatory limits are cited from the referenced public sources (accessed 2026-12-25).

## Requirements

### Functional Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-001 | When the vehicle is in READY, the light switch is in AUTO and the ambient light input is valid and reported as darkness after debounce, `SWC-BCM-LIGHT` SHALL command low beam ON through `SWC-LIGHT-BEAM` within 300 ms end-to-end (illustrative target; legal limit 2 s per UN R48 Annex 13, accessed 2026-12-25). | P1 | Core automatic lighting function derived from `REQ-BODY-EXT-011`; ASIL A (illustrative) because loss of low beam at night reduces visibility. | Test |
| REQ-002 | While low beam is commanded ON or confirmed active, `SWC-BCM-LIGHT` SHALL request the low-beam telltale ON over the body CAN bus within 300 ms (illustrative) and SHALL extinguish it when low beam is OFF; the telltale SHALL reflect the actual lamp status and SHALL indicate a fault when low beam was requested but could not be activated. | P1 | Regulatory telltale for the driver (UN R121, accessed 2026-12-25); QM aspect supporting driver awareness. | Test |
| REQ-003 | When LOW_BEAM becomes active while the vehicle is in READY, `SWC-BCM-LIGHT` SHALL transition exterior lighting from DRL to POSITION plus LOW_BEAM (DRL output off or dimmed per variant coding, position and tail lamps ON) within the same control cycle, and SHALL restore DRL when LOW_BEAM turns OFF while READY remains active. | P1 | Required lamp-state coordination from `SCN-BODY-EXT-012`; prevents DRL and low beam contradictions; QM. | Test |
| REQ-004 | The ambient-light function SHALL apply a 100 ms ON debounce (illustrative), hysteresis with a 1000 lux darkness threshold and a 7000 lux brightness threshold, an OFF delay of 5 s to 300 s after illuminance exceeds 7000 lux (UN R48 Annex 13, accessed 2026-12-25), and a tunnel bridge of up to 2 s (illustrative) for short bright spikes; between thresholds it SHALL hold the last state. | P1 | Prevents lamp chatter at dusk, under bridges and in tunnels while meeting UN R48 Annex 13 timing; QM with ASIL A (illustrative) timing relevance. | Test |
| REQ-005 | If the ambient-light signal is invalid, out of range, electrically shorted or open, frozen/stuck, or implausible (step or stuck-value plausibility violation), `SWC-BCM-LIGHT` SHALL reject the value, enter degraded/FAULT operation, default to manual lighting (in AUTO: low beam OFF, position lamps ON), request fault indication on the telltale, and store DTC B1A00 (illustrative) within 500 ms (illustrative). | P1 | Fault-injection recovery field of `SCN-BODY-EXT-012`; avoids unsafe automatic behaviour on invalid sensor data; ASIL A (illustrative). | Test |
| REQ-006 | On loss or timeout of the rain/light sensor LIN frames, loss of the lighting-driver command/feedback path, or loss of required body CAN frames (switch or telltale path), the BCM SHALL detect the loss within the supervisory timeout (60 ms sensor frames, 100 ms driver path and 50 ms switch frames, illustrative), default to manual lighting, store the corresponding DTC (B1A01, B1A02 or U0100, illustrative) and keep manual LOW_BEAM available through the remaining available path when the switch is in LOW_BEAM. | P1 | Communication fault handling for safety-relevant lighting; ASIL A (illustrative) with QM diagnostic aspects. | Test |
| REQ-007 | If `SWC-LIGHT-BEAM` reports open load, short to ground/battery, overcurrent, overtemperature or an internal driver fault, the BCM SHALL retry the affected channel at most 3 times (illustrative) with a 1 s cooldown (illustrative), then de-energize the affected channel, store DTC B1A10 to B1A13 or B1A1E (illustrative), indicate the fault on the telltale and keep unaffected lamp channels (position, DRL, opposite side where available) operational. | P1 | Lighting-driver fault injection and limp-home behavior; ASIL A (illustrative). | Test |
| REQ-008 | The lighting state machine SHALL enter FAULT on any active sensor, communication or driver fault, SHALL command manual fallback while the fault is active, and SHALL only return to normal automatic operation after the fault cause is absent, valid sensor and communication frames have been received for 5 s (illustrative) and the driver reports no active fault; DTCs SHALL remain latched until cleared through UDS and SHALL NOT be cleared by a power cycle alone. | P1 | Safe fault recovery without lamp chatter or hidden faults; ASIL A (illustrative) for recovery gating, QM for DTC retention. | Test |
| REQ-009 | Manual switch requests (OFF, POSITION, LOW_BEAM) SHALL take precedence over AUTO; AUTO SHALL be active only while the switch is in AUTO and the vehicle is READY; when auto function is unavailable in AUTO the output SHALL be position lamps only with low beam OFF; high-beam and flash requests SHALL remain handled by the high-beam function and SHALL NOT be blocked by automatic low-beam control. | P1 | Driver override and fail-safe manual fallback; ASIL A (illustrative) for unintended-behaviour prevention; QM for manual convenience. | Test |
| REQ-010 | Automatic lighting SHALL be active only in READY; on leaving READY or when supply voltage falls below 9 V (lower bound of ISO 16750-2 code C, 9 V to 16 V, accessed 2026-12-25), the function SHALL reset debounce/hysteresis/tunnel timers, drive lamp outputs to the defined off/sleep state without unintended flashes, and be ready to evaluate within 300 ms (illustrative) after READY returns. | P1 | Power-mode and low-voltage robustness; avoids battery drain, flicker and spurious activation; QM with ASIL A (illustrative) no-unintended-activation aspect. | Test |
| REQ-011 | `SWC-LIGHT-BEAM` SHALL detect open/short circuit and bulb/LED failure on low-beam, DRL and position channels and report it to `SWC-BCM-LIGHT` within 500 ms (illustrative); the BCM SHALL store a DTC and activate telltale fault indication while keeping remaining lamp channels functional (limp-home). | P1 | Lamp-failure detection required by the exterior-lighting deep dive and UN R48/R121 context; ASIL A (illustrative) for loss-of-low-beam indication, QM diagnostics. | Test |
| REQ-012 | The BCM SHALL store each lighting DTC with its status byte, freeze-frame snapshot (ambient lux, switch state, power mode, active channel, fault reason) and aging/healing counters in non-volatile memory, and SHALL support UDS ReadDTCInformation (0x19), ClearDiagnosticInformation (0x14) and ReadDataByIdentifier (0x22) per ISO 14229-1 (accessed 2026-12-25), with persistence across ignition cycles. | P2 | Serviceability and fault traceability (UDS/Dem); QM. | Test |
| REQ-013 | The auto-light calibration and variant configuration (thresholds, tunnel time, debounce, lamp channel map) SHALL be integrity-protected (CRC plus digital signature) and versioned; the BCM SHALL reject invalid or tampered configuration, fall back to the factory default calibration, log the event, and support authenticated update over UDS/OTA per UN R156 and ISO 24089 (accessed 2026-12-25). | P2 | Safe, secure configuration and update; QM with cybersecurity relevance. | Test |

### Non-Functional Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-NF-001 | End-to-end ambient-light-to-low-beam activation latency SHALL be <= 300 ms at the 99th percentile under <= 70% CPU load, with an internal allocation of <= 100 ms sensor acquisition/debounce, <= 10 ms state evaluation and <= 190 ms LIN/CAN transport plus lamp driver turn-on (all illustrative budgets); the OFF command SHALL be issued <= 100 ms after the OFF delay expires. | P1 | Guarantees the 300 ms target from `REQ-BODY-EXT-011` is decomposable and testable. | Test |
| REQ-NF-002 | The lighting function SHALL execute in a 10 ms cyclic task (illustrative) with WCET <= 5 ms per activation, no dynamic memory allocation after initialization, stack usage <= 4 KiB (illustrative), CPU contribution <= 30% (illustrative), and code SHALL follow MISRA C:2012 and AUTOSAR C++14 / C coding guidelines as applicable. | P1 | Deterministic real-time behavior and resource bounds for ASIL A (illustrative) software under ISO 26262-6 (accessed 2026-12-25). | Analysis |
| REQ-NF-003 | The ASIL A (illustrative) lighting path SHALL be protected by E2E protection for sensor and lamp commands, program-flow and watchdog supervision, RAM/ROM integrity checks and memory partitioning from QM functions so that QM faults cannot corrupt low-beam output; safety mechanisms SHALL be verified per ISO 26262-6 and ISO 26262-9 (accessed 2026-12-25). | P1 | Freedom from interference and safety-mechanism coverage for mixed ASIL A/QM allocation. | Inspection |
| REQ-NF-004 | The feature SHALL implement ISO/SAE 21434 and UN R155 cyber controls for its attack surface: freshness and integrity protection (E2E) for LIN/CAN sensor and lamp frames, authenticated diagnostic access, signature-verified calibration/OTA packages, and tamper/security-event logging; spoofed or replayed frames SHALL NOT cause unintended low-beam activation beyond the plausibility-filtered hold time. | P1 | Cybersecurity engineering for externally reachable sensor, bus and update interfaces (ISO/SAE 21434, UN R155, accessed 2026-12-25). | Inspection |

### Interface Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-IF-001 | `SWC-BCM-LIGHT` SHALL receive the light-switch position (OFF, AUTO, POSITION, LOW_BEAM; HIGH_BEAM and FLASH remain inputs to the high-beam function) from the steering-column switch over the body LIN/CAN interface (`LightSwitchSts` frame with position enum, rolling counter, CRC and validity) at a 20 ms period (illustrative) with a reception timeout of 50 ms (illustrative); invalid or missing frames SHALL be reported as a switch fault input to REQ-006 handling. | P1 | Provides a validated, time-bounded switch input contract. | Test |
| REQ-IF-002 | `SWC-BCM-LIGHT` SHALL receive ambient illuminance (0 to 200000 lux, 1 lux resolution, 16-bit raw value with 0xFFFF as invalid sentinel, illustrative), sensor status, rolling counter and CRC from the rain/light sensor over LIN 2.2A (ISO 17987) at a 20 ms frame period (illustrative) with a 60 ms timeout (three missed frames, illustrative); range, CRC, counter, status and stuck/plausibility checks SHALL be applied to every frame. | P1 | Sensor interface contract for the auto-light function and its diagnostics. | Test |
| REQ-IF-003 | `SWC-BCM-LIGHT` SHALL send lamp-mode requests to `SWC-LIGHT-BEAM` using the `BcmLampModeReq` / `BcmAutoLightReq` interface (`IF-LIGHT-BEAM-001` / `IF-LIGHT-BEAM-002`, 20 ms cyclic, E2E protected, 100 ms timeout, illustrative) and SHALL receive `LampStateReport` and `LampChFeedback` (`IF-LIGHT-BEAM-006` / `IF-LIGHT-BEAM-005`, 20 ms cyclic, E2E protected) with per-channel applied mode, fault flags and current/voltage diagnostics. | P1 | Defines the BCM-to-lighting-driver boundary across `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM`. | Test |
| REQ-IF-004 | `SWC-BCM-LIGHT` SHALL publish the low-beam telltale and lamp-status frame on the body CAN FD bus (ISO 11898-2, 500 kbit/s, 20 ms cycle, illustrative) and expose lighting DTCs, snapshots and DIDs over UDS on CAN (ISO 14229-1 and ISO 15765, accessed 2026-12-25), with all signal and diagnostic definitions under configuration control; a missing telltale/status acknowledgement SHALL be detected within 200 ms (illustrative) and logged. | P1 | Vehicle bus and diagnostic interface contract. | Test |

### Constraint Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-CN-001 | The automatic low-beam function SHALL conform to UN Regulation No. 48 Annex 13 automatic dipped-beam switching (ON within no more than 2 s below 1000 lux; OFF after more than 5 s and no more than 300 s above 7000 lux; manufacturer discretion in between), UN Regulation No. 121 telltale requirements and UN Regulation No. 10 EMC (all accessed 2026-12-25); the 300 ms activation value is an internal target stricter than the legal maximum. | P1 | Type-approval and regulatory conformity constraint. | Inspection |
| REQ-CN-002 | The software SHALL be implemented as AUTOSAR Classic Platform SWCs `SWC-BCM-LIGHT` (BCM, ECU-BODY-BCM) and `SWC-LIGHT-BEAM` (lighting driver, ECU-BODY-LIGHT) using LIN 2.2A (ISO 17987) for sensor and driver links and CAN FD (ISO 11898-2) for the body bus, SHALL operate over 9 V to 16 V DC (ISO 16750-2 code C) and -40 degC to +85 degC ambient (ISO 16750-4, illustrative class), and SHALL meet UN R10 EMC limits (accessed 2026-12-25). | P1 | Platform, network and environmental envelope constraint. | Inspection |
| REQ-CN-003 | The safety-relevant path (automatic activation, fault fallback, lamp-failure detection) SHALL be developed to ISO 26262 ASIL A (illustrative) and non-safety convenience/diagnostic aspects to QM; a HARA baseline and safety goals SHALL be confirmed per ISO 26262-3 (accessed 2026-12-25) and SOTIF analysis per ISO 21448 SHALL address sensor performance limitations (tunnel, glare, degradation). | P1 | Functional-safety and SOTIF process allocation for mixed-criticality body lighting. | Inspection |
| REQ-CN-004 | The feature SHALL follow ISO/SAE 21434 and UN R155 for cybersecurity engineering and UN R156 / ISO 24089 (accessed 2026-12-25) for software update; a TARA SHALL be maintained, security events logged, post-development monitoring defined, and no cyber compromise of the feature SHALL violate a safety goal. | P1 | Cybersecurity and software-update lifecycle constraint. | Inspection |

## Assumptions

- The BCM runs AUTOSAR Classic Platform with RTE ports for `SWC-BCM-LIGHT`; the lighting driver hosts `SWC-LIGHT-BEAM` and `SWC-LIGHT-DIAG` as described in `ecus/lighting-driver/README.md` and `ecus/bcm/README.md` / `ecus/bcm/swcs/SWC-BCM-LIGHT.md` (present at finalization).
- The rain/light sensor is a LIN 2.2A slave that provides ambient illuminance, status and E2E fields; the exact frame layout is defined in the sensor interface specification.
- `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012` are owned by the exterior lighting function page (`book/02-domains/body/03-functions/exterior-lighting.md`, present at finalization); this V-Model feature package refines their implementation behaviour without changing their IDs.
- Interface names and timing values in this feature are feature-level engineering assumptions and must be reconciled with the existing ECU pages (`IF-BCM-LIGHT-001/002/003/004/006` in `ecus/bcm/swcs/SWC-BCM-LIGHT.md`, `IF-LIGHT-BEAM-001/002/005/006` in `ecus/lighting-driver/architecture.md`) during implementation; the BCM page currently states a 1 s illustrative RLS timeout and 300 ms sample qualification while this feature uses a 60 ms RLS timeout and 100 ms debounce.
- The 300 ms activation target, 100 ms ON debounce, 2 s tunnel bridge, 500 ms fault detection, 5 s heal time, retry count of 3 and all DTC numbers are illustrative engineering assumptions unless a cited regulation fixes the value.
- The BCM hardware supports a hardware limp-home path and the body CAN FD bus supports AUTOSAR E2E profiles.
- Diagnostic addresses, DID numbers and DTC numbers shown here are illustrative placeholders to be mapped to the OEM diagnostic specification.

## Dependencies

- Upstream handbook requirement `REQ-BODY-EXT-011` and scenario `SCN-BODY-EXT-012` (exterior lighting function page `book/02-domains/body/03-functions/exterior-lighting.md` and exterior lighting deep dive `book/02-domains/body/deep-dives/exterior-lighting.md`; both present at finalization).
- ECU pages `ecus/bcm/` (`README.md`, `swcs/SWC-BCM-LIGHT.md`) and `ecus/lighting-driver/` (`README.md`, `architecture.md`, `working-concept.md`), present at finalization.
- Rain/light sensor LIN interface specification and LIN 2.2A / ISO 17987 network schedule.
- AUTOSAR Classic Platform BSW services: Com, PduR, E2E, Dcm, Dem, NvM, WdgM, Os, Rte.
- Body CAN FD matrix and diagnostic specification (UDS on CAN, DTC/DID list).
- ISO 26262 HARA baseline, safety plan and ISO/SAE 21434 TARA for the body domain.

## Glossary

| Term | Definition |
|------|------------|
| AUTO | Light-switch position that delegates lamp activation to the automatic light function. |
| BCM | Body Control Module; hosts `SWC-BCM-LIGHT`. |
| DRL | Daytime Running Lamp(s). |
| DTC | Diagnostic Trouble Code stored for service diagnostics. |
| E2E | End-to-End communication protection (AUTOSAR E2E profile; CRC, counter, data ID). |
| FAULT state | Lighting state entered on an active fault; auto function disabled, manual fallback active. |
| Hysteresis | Two-threshold switching behavior: ON below 1000 lux, OFF above 7000 lux, hold in between. |
| LOW_BEAM | Low-beam (dipped-beam) headlamp function. |
| POSITION | Position/parking/side-marker and tail lamp function. |
| RLS | Rain/light sensor (ambient light sensor). |
| SOTIF | Safety Of The Intended Functionality (ISO 21448). |
| TARA | Threat Analysis and Risk Assessment (ISO/SAE 21434). |
| Tunnel logic | Hold-off timer that bridges short bright spikes (e.g., tunnel exit/entry lighting) before switching low beam off. |
| UDS | Unified Diagnostic Services (ISO 14229). |

---

**Total Requirements**: 25 (25 active, 0 deprecated)
**By Priority**: P1: 23 | P2: 2 | P3: 0
**By Verification Method**: Test: 18 | Inspection: 6 | Analysis: 1 | Demonstration: 0
