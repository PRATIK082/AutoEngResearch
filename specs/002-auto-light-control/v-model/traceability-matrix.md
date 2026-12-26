# Traceability Matrix

**Status**: Approved

**Generated**: 2026-12-25
**Source**: `specs/002-auto-light-control/v-model/`

## Matrix A — Validation (User View)

| Requirement ID | Requirement Description | Test Case ID (ATP) | Validation Condition | Scenario ID (SCN) | Status |
|----------------|------------------------|--------------------|----------------------|--------------------|--------|
| **REQ-001** | When the vehicle is in READY, the light switch is in AUTO and the ambient light input is valid and reported as darkness after debounce, `SWC-BCM-LIGHT` SHALL command low beam ON through `SWC-LIGHT-BEAM` within 300 ms end-to-end (illustrative target; legal limit 2 s per UN R48 Annex 13, accessed 2026-12-25). | ATP-001-A | Darkness activation in READY and AUTO within 300 ms | SCN-001-A1 | ⬜ Untested |
| | | ATP-001-A | Darkness activation in READY and AUTO within 300 ms | SCN-001-A2 | ⬜ Untested |
| | | ATP-001-B | No automatic activation outside READY or AUTO | SCN-001-B1 | ⬜ Untested |
| **REQ-002** | While low beam is commanded ON or confirmed active, `SWC-BCM-LIGHT` SHALL request the low-beam telltale ON over the body CAN bus within 300 ms (illustrative) and SHALL extinguish it when low beam is OFF; the telltale SHALL reflect the actual lamp status and SHALL indicate a fault when low beam was requested but could not be activated. | ATP-002-A | Telltale follows low-beam state | SCN-002-A1 | ⬜ Untested |
| | | ATP-002-B | Telltale fault indication on lamp activation failure | SCN-002-B1 | ⬜ Untested |
| **REQ-003** | When LOW_BEAM becomes active while the vehicle is in READY, `SWC-BCM-LIGHT` SHALL transition exterior lighting from DRL to POSITION plus LOW_BEAM (DRL output off or dimmed per variant coding, position and tail lamps ON) within the same control cycle, and SHALL restore DRL when LOW_BEAM turns OFF while READY remains active. | ATP-003-A | DRL to POSITION transition and restore | SCN-003-A1 | ⬜ Untested |
| | | ATP-003-A | DRL to POSITION transition and restore | SCN-003-A2 | ⬜ Untested |
| **REQ-004** | The ambient-light function SHALL apply a 100 ms ON debounce (illustrative), hysteresis with a 1000 lux darkness threshold and a 7000 lux brightness threshold, an OFF delay of 5 s to 300 s after illuminance exceeds 7000 lux (UN R48 Annex 13, accessed 2026-12-25), and a tunnel bridge of up to 2 s (illustrative) for short bright spikes; between thresholds it SHALL hold the last state. | ATP-004-A | ON debounce and hysteresis | SCN-004-A1 | ⬜ Untested |
| | | ATP-004-B | OFF delay, tunnel bridging and threshold hold | SCN-004-B1 | ⬜ Untested |
| | | ATP-004-B | OFF delay, tunnel bridging and threshold hold | SCN-004-B2 | ⬜ Untested |
| **REQ-005** | If the ambient-light signal is invalid, out of range, electrically shorted or open, frozen/stuck, or implausible (step or stuck-value plausibility violation), `SWC-BCM-LIGHT` SHALL reject the value, enter degraded/FAULT operation, default to manual lighting (in AUTO: low beam OFF, position lamps ON), request fault indication on the telltale, and store DTC B1A00 (illustrative) within 500 ms (illustrative). | ATP-005-A | Invalid, short or open sensor signal | SCN-005-A1 | ⬜ Untested |
| | | ATP-005-B | Implausible stuck or stepping sensor value | SCN-005-B1 | ⬜ Untested |
| **REQ-006** | On loss or timeout of the rain/light sensor LIN frames, loss of the lighting-driver command/feedback path, or loss of required body CAN frames (switch or telltale path), the BCM SHALL detect the loss within the supervisory timeout (60 ms sensor frames, 100 ms driver path and 50 ms switch frames, illustrative), default to manual lighting, store the corresponding DTC (B1A01, B1A02 or U0100, illustrative) and keep manual LOW_BEAM available through the remaining available path when the switch is in LOW_BEAM. | ATP-006-A | Sensor, driver or body CAN communication loss | SCN-006-A1 | ⬜ Untested |
| | | ATP-006-B | Manual LOW_BEAM remains available on path loss | SCN-006-B1 | ⬜ Untested |
| **REQ-007** | If `SWC-LIGHT-BEAM` reports open load, short to ground/battery, overcurrent, overtemperature or an internal driver fault, the BCM SHALL retry the affected channel at most 3 times (illustrative) with a 1 s cooldown (illustrative), then de-energize the affected channel, store DTC B1A10 to B1A13 or B1A1E (illustrative), indicate the fault on the telltale and keep unaffected lamp channels (position, DRL, opposite side where available) operational. | ATP-007-A | Open-load/overcurrent retry limit and de-energize | SCN-007-A1 | ⬜ Untested |
| | | ATP-007-B | Overtemperature or internal driver fault with limp-home | SCN-007-B1 | ⬜ Untested |
| **REQ-008** | The lighting state machine SHALL enter FAULT on any active sensor, communication or driver fault, SHALL command manual fallback while the fault is active, and SHALL only return to normal automatic operation after the fault cause is absent, valid sensor and communication frames have been received for 5 s (illustrative) and the driver reports no active fault; DTCs SHALL remain latched until cleared through UDS and SHALL NOT be cleared by a power cycle alone. | ATP-008-A | FAULT entry, heal time and recovery | SCN-008-A1 | ⬜ Untested |
| | | ATP-008-B | DTC latched across power cycle | SCN-008-B1 | ⬜ Untested |
| **REQ-009** | Manual switch requests (OFF, POSITION, LOW_BEAM) SHALL take precedence over AUTO; AUTO SHALL be active only while the switch is in AUTO and the vehicle is READY; when auto function is unavailable in AUTO the output SHALL be position lamps only with low beam OFF; high-beam and flash requests SHALL remain handled by the high-beam function and SHALL NOT be blocked by automatic low-beam control. | ATP-009-A | Manual switch priority over AUTO | SCN-009-A1 | ⬜ Untested |
| | | ATP-009-B | AUTO fallback position-only and high-beam independence | SCN-009-B1 | ⬜ Untested |
| **REQ-010** | Automatic lighting SHALL be active only in READY; on leaving READY or when supply voltage falls below 9 V (lower bound of ISO 16750-2 code C, 9 V to 16 V, accessed 2026-12-25), the function SHALL reset debounce/hysteresis/tunnel timers, drive lamp outputs to the defined off/sleep state without unintended flashes, and be ready to evaluate within 300 ms (illustrative) after READY returns. | ATP-010-A | Power mode transitions and sleep/wake | SCN-010-A1 | ⬜ Untested |
| | | ATP-010-B | Supply voltage below 9 V | SCN-010-B1 | ⬜ Untested |
| **REQ-011** | `SWC-LIGHT-BEAM` SHALL detect open/short circuit and bulb/LED failure on low-beam, DRL and position channels and report it to `SWC-BCM-LIGHT` within 500 ms (illustrative); the BCM SHALL store a DTC and activate telltale fault indication while keeping remaining lamp channels functional (limp-home). | ATP-011-A | Low-beam lamp failure detection, DTC and limp-home | SCN-011-A1 | ⬜ Untested |
| | | ATP-011-B | DRL and position channel failure | SCN-011-B1 | ⬜ Untested |
| **REQ-012** | The BCM SHALL store each lighting DTC with its status byte, freeze-frame snapshot (ambient lux, switch state, power mode, active channel, fault reason) and aging/healing counters in non-volatile memory, and SHALL support UDS ReadDTCInformation (0x19), ClearDiagnosticInformation (0x14) and ReadDataByIdentifier (0x22) per ISO 14229-1 (accessed 2026-12-25), with persistence across ignition cycles. | ATP-012-A | DTC snapshot, persistence and UDS access | SCN-012-A1 | ⬜ Untested |
| | | ATP-012-B | DTC aging and healing counters | SCN-012-B1 | ⬜ Untested |
| **REQ-013** | The auto-light calibration and variant configuration (thresholds, tunnel time, debounce, lamp channel map) SHALL be integrity-protected (CRC plus digital signature) and versioned; the BCM SHALL reject invalid or tampered configuration, fall back to the factory default calibration, log the event, and support authenticated update over UDS/OTA per UN R156 and ISO 24089 (accessed 2026-12-25). | ATP-013-A | Signed calibration validation and tamper fallback | SCN-013-A1 | ⬜ Untested |
| **REQ-CN-001** | The automatic low-beam function SHALL conform to UN Regulation No. 48 Annex 13 automatic dipped-beam switching (ON within no more than 2 s below 1000 lux; OFF after more than 5 s and no more than 300 s above 7000 lux; manufacturer discretion in between), UN Regulation No. 121 telltale requirements and UN Regulation No. 10 EMC (all accessed 2026-12-25); the 300 ms activation value is an internal target stricter than the legal maximum. | ATP-CN-001-A | UN R48 Annex 13, UN R121 and UN R10 conformity | SCN-CN-001-A1 | ⬜ Untested |
| **REQ-CN-002** | The software SHALL be implemented as AUTOSAR Classic Platform SWCs `SWC-BCM-LIGHT` (BCM, ECU-BODY-BCM) and `SWC-LIGHT-BEAM` (lighting driver, ECU-BODY-LIGHT) using LIN 2.2A (ISO 17987) for sensor and driver links and CAN FD (ISO 11898-2) for the body bus, SHALL operate over 9 V to 16 V DC (ISO 16750-2 code C) and -40 degC to +85 degC ambient (ISO 16750-4, illustrative class), and SHALL meet UN R10 EMC limits (accessed 2026-12-25). | ATP-CN-002-A | Platform, network, voltage, temperature and EMC envelope | SCN-CN-002-A1 | ⬜ Untested |
| **REQ-CN-003** | The safety-relevant path (automatic activation, fault fallback, lamp-failure detection) SHALL be developed to ISO 26262 ASIL A (illustrative) and non-safety convenience/diagnostic aspects to QM; a HARA baseline and safety goals SHALL be confirmed per ISO 26262-3 (accessed 2026-12-25) and SOTIF analysis per ISO 21448 SHALL address sensor performance limitations (tunnel, glare, degradation). | ATP-CN-003-A | ISO 26262 ASIL A and SOTIF evidence | SCN-CN-003-A1 | ⬜ Untested |
| **REQ-CN-004** | The feature SHALL follow ISO/SAE 21434 and UN R155 for cybersecurity engineering and UN R156 / ISO 24089 (accessed 2026-12-25) for software update; a TARA SHALL be maintained, security events logged, post-development monitoring defined, and no cyber compromise of the feature SHALL violate a safety goal. | ATP-CN-004-A | ISO/SAE 21434, UN R155 and R156 evidence | SCN-CN-004-A1 | ⬜ Untested |
| **REQ-IF-001** | `SWC-BCM-LIGHT` SHALL receive the light-switch position (OFF, AUTO, POSITION, LOW_BEAM; HIGH_BEAM and FLASH remain inputs to the high-beam function) from the steering-column switch over the body LIN/CAN interface (`LightSwitchSts` frame with position enum, rolling counter, CRC and validity) at a 20 ms period (illustrative) with a reception timeout of 50 ms (illustrative); invalid or missing frames SHALL be reported as a switch fault input to REQ-006 handling. | ATP-IF-001-A | Switch frame decoding, validity and timeout | SCN-IF-001-A1 | ⬜ Untested |
| **REQ-IF-002** | `SWC-BCM-LIGHT` SHALL receive ambient illuminance (0 to 200000 lux, 1 lux resolution, 16-bit raw value with 0xFFFF as invalid sentinel, illustrative), sensor status, rolling counter and CRC from the rain/light sensor over LIN 2.2A (ISO 17987) at a 20 ms frame period (illustrative) with a 60 ms timeout (three missed frames, illustrative); range, CRC, counter, status and stuck/plausibility checks SHALL be applied to every frame. | ATP-IF-002-A | Sensor frame fields, range, CRC and timeout | SCN-IF-002-A1 | ⬜ Untested |
| **REQ-IF-003** | `SWC-BCM-LIGHT` SHALL send lamp-mode requests to `SWC-LIGHT-BEAM` using the `BcmLampModeReq` / `BcmAutoLightReq` interface (`IF-LIGHT-BEAM-001` / `IF-LIGHT-BEAM-002`, 20 ms cyclic, E2E protected, 100 ms timeout, illustrative) and SHALL receive `LampStateReport` and `LampChFeedback` (`IF-LIGHT-BEAM-006` / `IF-LIGHT-BEAM-005`, 20 ms cyclic, E2E protected) with per-channel applied mode, fault flags and current/voltage diagnostics. | ATP-IF-003-A | Lamp mode request, feedback and E2E timeout | SCN-IF-003-A1 | ⬜ Untested |
| **REQ-IF-004** | `SWC-BCM-LIGHT` SHALL publish the low-beam telltale and lamp-status frame on the body CAN FD bus (ISO 11898-2, 500 kbit/s, 20 ms cycle, illustrative) and expose lighting DTCs, snapshots and DIDs over UDS on CAN (ISO 14229-1 and ISO 15765, accessed 2026-12-25), with all signal and diagnostic definitions under configuration control; a missing telltale/status acknowledgement SHALL be detected within 200 ms (illustrative) and logged. | ATP-IF-004-A | Telltale frame, UDS DTC/DID and signal definitions | SCN-IF-004-A1 | ⬜ Untested |
| **REQ-NF-001** | End-to-end ambient-light-to-low-beam activation latency SHALL be <= 300 ms at the 99th percentile under <= 70% CPU load, with an internal allocation of <= 100 ms sensor acquisition/debounce, <= 10 ms state evaluation and <= 190 ms LIN/CAN transport plus lamp driver turn-on (all illustrative budgets); the OFF command SHALL be issued <= 100 ms after the OFF delay expires. | ATP-NF-001-A | Latency at p99 under load | SCN-NF-001-A1 | ⬜ Untested |
| **REQ-NF-002** | The lighting function SHALL execute in a 10 ms cyclic task (illustrative) with WCET <= 5 ms per activation, no dynamic memory allocation after initialization, stack usage <= 4 KiB (illustrative), CPU contribution <= 30% (illustrative), and code SHALL follow MISRA C:2012 and AUTOSAR C++14 / C coding guidelines as applicable. | ATP-NF-002-A | WCET, stack and allocation analysis | SCN-NF-002-A1 | ⬜ Untested |
| **REQ-NF-003** | The ASIL A (illustrative) lighting path SHALL be protected by E2E protection for sensor and lamp commands, program-flow and watchdog supervision, RAM/ROM integrity checks and memory partitioning from QM functions so that QM faults cannot corrupt low-beam output; safety mechanisms SHALL be verified per ISO 26262-6 and ISO 26262-9 (accessed 2026-12-25). | ATP-NF-003-A | Safety mechanism fault injection | SCN-NF-003-A1 | ⬜ Untested |
| **REQ-NF-004** | The feature SHALL implement ISO/SAE 21434 and UN R155 cyber controls for its attack surface: freshness and integrity protection (E2E) for LIN/CAN sensor and lamp frames, authenticated diagnostic access, signature-verified calibration/OTA packages, and tamper/security-event logging; spoofed or replayed frames SHALL NOT cause unintended low-beam activation beyond the plausibility-filtered hold time. | ATP-NF-004-A | Spoofed or replayed frames and unauthorized diagnostics | SCN-NF-004-A1 | ⬜ Untested |

### Matrix A Coverage

| Metric | Value |
|--------|-------|
| **Total Requirements** | 25 |
| **Total Test Cases (ATP)** | 36 |
| **Total Scenarios (SCN)** | 39 |
| **REQ -> ATP Coverage** | 25/25 (100%) |
| **ATP -> SCN Coverage** | 36/36 (100%) |

## Matrix B — Verification (Architectural View)

| Requirement ID | System Component (SYS) | Component Name | Test Case ID (STP) | Technique | Scenario ID (STS) | Status |
|----------------|------------------------|----------------|--------------------|-----------|--------------------|--------|
| **REQ-001** | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-002** | SYS-004 | Lamp Command and Telltale Output | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-003** | SYS-003 | Lighting State Arbiter | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-004** | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-005** | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-B | Equivalence Partitioning | STS-006-B1 | ⬜ Untested |
| **REQ-006** | SYS-006 | Fault Manager and Degradation Controller | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-B | Equivalence Partitioning | STS-006-B1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| **REQ-007** | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-A | Fault Injection | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-B | Boundary Value Analysis | STS-005-B1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-B | Equivalence Partitioning | STS-006-B1 | ⬜ Untested |
| **REQ-008** | SYS-003 | Lighting State Arbiter | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-B | Equivalence Partitioning | STS-006-B1 | ⬜ Untested |
| **REQ-009** | SYS-001 | Switch Input and Plausibility Monitor | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Switch Input and Plausibility Monitor | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Switch Input and Plausibility Monitor | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-010** | SYS-003 | Lighting State Arbiter | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lighting State Arbiter | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| **REQ-011** | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-A | Fault Injection | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-B | Boundary Value Analysis | STS-005-B1 | ⬜ Untested |
| **REQ-012** | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-013** | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-CN-001** | SYS-004 | Lamp Command and Telltale Output | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-CN-002** | SYS-001 | Switch Input and Plausibility Monitor | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Switch Input and Plausibility Monitor | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Switch Input and Plausibility Monitor | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-A | Fault Injection | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-B | Boundary Value Analysis | STS-005-B1 | ⬜ Untested |
| **REQ-CN-003** | SYS-006 | Fault Manager and Degradation Controller | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-B | Equivalence Partitioning | STS-006-B1 | ⬜ Untested |
| **REQ-CN-004** | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-IF-001** | SYS-001 | Switch Input and Plausibility Monitor | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Switch Input and Plausibility Monitor | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Switch Input and Plausibility Monitor | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| **REQ-IF-002** | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Ambient Light Conditioner and Sensor Fault Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| **REQ-IF-003** | SYS-004 | Lamp Command and Telltale Output | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-A | Fault Injection | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Lighting Driver Monitor and Lamp Diagnostics | STP-005-B | Boundary Value Analysis | STS-005-B1 | ⬜ Untested |
| **REQ-IF-004** | SYS-004 | Lamp Command and Telltale Output | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lamp Command and Telltale Output | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Diagnostics, DTC and Configuration Manager | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-NF-001** | SYS-008 | Execution, Timing and Power Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| **REQ-NF-002** | SYS-008 | Execution, Timing and Power Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| **REQ-NF-003** | SYS-006 | Fault Manager and Degradation Controller | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Fault Manager and Degradation Controller | STP-006-B | Equivalence Partitioning | STS-006-B1 | ⬜ Untested |
| **REQ-NF-004** | SYS-008 | Execution, Timing and Power Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Execution, Timing and Power Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |

### Matrix B Coverage

| Metric | Value |
|--------|-------|
| **Total System Components (SYS)** | 8 |
| **Total System Test Cases (STP)** | 16 |
| **Total System Scenarios (STS)** | 18 |
| **REQ -> SYS Coverage** | 25/25 (100%) |
| **SYS -> STP Coverage** | 8/8 (100%) |

## Matrix C — Integration Verification (Module Boundary View)

| System Component (SYS) | Parent REQs | Architecture Module (ARCH) | Module Name | Test Case ID (ITP) | Technique | Scenario ID (ITS) | Status |
|------------------------|-------------|---------------------------|-------------|--------------------|-----------|--------------------|--------|
| SYS-001 (REQ-IF-001, REQ-009, REQ-CN-002) | REQ-IF-001, REQ-009, REQ-CN-002 | ARCH-001 | Switch Signal Adapter | ITP-001-A | Interface Contract Testing | ITS-001-A1 | ⬜ Untested |
| SYS-001 (REQ-IF-001, REQ-009, REQ-CN-002) | REQ-IF-001, REQ-009, REQ-CN-002 | ARCH-001 | Switch Signal Adapter | ITP-001-A | Interface Contract Testing | ITS-001-A2 | ⬜ Untested |
| SYS-001 (REQ-IF-001, REQ-009, REQ-CN-002) | REQ-IF-001, REQ-009, REQ-CN-002 | ARCH-001 | Switch Signal Adapter | ITP-001-B | Interface Fault Injection | ITS-001-B1 | ⬜ Untested |
| SYS-002 (REQ-001, REQ-004, REQ-005, REQ-IF-002) | REQ-001, REQ-004, REQ-005, REQ-IF-002 | ARCH-002 | Ambient Light Conditioner | ITP-002-A | Data Flow Testing | ITS-002-A1 | ⬜ Untested |
| SYS-002 (REQ-001, REQ-004, REQ-005, REQ-IF-002) | REQ-001, REQ-004, REQ-005, REQ-IF-002 | ARCH-002 | Ambient Light Conditioner | ITP-002-B | Interface Fault Injection | ITS-002-B1 | ⬜ Untested |
| SYS-003 (REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010) | REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010 | ARCH-003 | Lighting Mode State Machine | ITP-003-A | Interface Contract Testing | ITS-003-A1 | ⬜ Untested |
| SYS-003 (REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010) | REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010 | ARCH-003 | Lighting Mode State Machine | ITP-003-B | Concurrency & Race Condition Testing | ITS-003-B1 | ⬜ Untested |
| SYS-004 (REQ-001, REQ-002, REQ-003, REQ-IF-003, REQ-IF-004, REQ-CN-001) | REQ-001, REQ-002, REQ-003, REQ-IF-003, REQ-IF-004, REQ-CN-001 | ARCH-004 | Lamp and Telltale Command Mapper | ITP-004-A | Interface Contract Testing | ITS-004-A1 | ⬜ Untested |
| SYS-004 (REQ-001, REQ-002, REQ-003, REQ-IF-003, REQ-IF-004, REQ-CN-001) | REQ-001, REQ-002, REQ-003, REQ-IF-003, REQ-IF-004, REQ-CN-001 | ARCH-004 | Lamp and Telltale Command Mapper | ITP-004-B | Interface Fault Injection | ITS-004-B1 | ⬜ Untested |
| SYS-005 (REQ-007, REQ-011, REQ-IF-003, REQ-CN-002) | REQ-007, REQ-011, REQ-IF-003, REQ-CN-002 | ARCH-005 | Driver Feedback and Lamp Health Monitor | ITP-005-A | Data Flow Testing | ITS-005-A1 | ⬜ Untested |
| SYS-005 (REQ-007, REQ-011, REQ-IF-003, REQ-CN-002) | REQ-007, REQ-011, REQ-IF-003, REQ-CN-002 | ARCH-005 | Driver Feedback and Lamp Health Monitor | ITP-005-B | Interface Fault Injection | ITS-005-B1 | ⬜ Untested |
| SYS-006 (REQ-005, REQ-006, REQ-007, REQ-008, REQ-NF-003, REQ-CN-003) | REQ-005, REQ-006, REQ-007, REQ-008, REQ-NF-003, REQ-CN-003 | ARCH-006 | Fault Handler and Limp-Home Coordinator | ITP-006-A | Interface Contract Testing | ITS-006-A1 | ⬜ Untested |
| SYS-006 (REQ-005, REQ-006, REQ-007, REQ-008, REQ-NF-003, REQ-CN-003) | REQ-005, REQ-006, REQ-007, REQ-008, REQ-NF-003, REQ-CN-003 | ARCH-006 | Fault Handler and Limp-Home Coordinator | ITP-006-B | Concurrency & Race Condition Testing | ITS-006-B1 | ⬜ Untested |
| SYS-007 (REQ-012, REQ-013, REQ-IF-004, REQ-CN-004) | REQ-012, REQ-013, REQ-IF-004, REQ-CN-004 | ARCH-007 | DTC and UDS Diagnostic Server | ITP-007-A | Interface Contract Testing | ITS-007-A1 | ⬜ Untested |
| SYS-007 (REQ-012, REQ-013, REQ-IF-004, REQ-CN-004) | REQ-012, REQ-013, REQ-IF-004, REQ-CN-004 | ARCH-007 | DTC and UDS Diagnostic Server | ITP-007-B | Data Flow Testing | ITS-007-B1 | ⬜ Untested |
| SYS-007 (REQ-012, REQ-013, REQ-IF-004, REQ-CN-004) | REQ-012, REQ-013, REQ-IF-004, REQ-CN-004 | ARCH-008 | Configuration and Update Authenticator | ITP-008-A | Interface Contract Testing | ITS-008-A1 | ⬜ Untested |
| SYS-007 (REQ-012, REQ-013, REQ-IF-004, REQ-CN-004) | REQ-012, REQ-013, REQ-IF-004, REQ-CN-004 | ARCH-008 | Configuration and Update Authenticator | ITP-008-B | Interface Fault Injection | ITS-008-B1 | ⬜ Untested |
| SYS-008 (REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, REQ-NF-004) | REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, REQ-NF-004 | ARCH-009 | Execution and Power Mode Supervisor | ITP-009-A | Concurrency & Race Condition Testing | ITS-009-A1 | ⬜ Untested |
| SYS-008 (REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, REQ-NF-004) | REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, REQ-NF-004 | ARCH-009 | Execution and Power Mode Supervisor | ITP-009-B | Interface Fault Injection | ITS-009-B1 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-010 | Security Event and Diagnostic Logger | ITP-010-A | Interface Contract Testing | ITS-010-A1 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-010 | Security Event and Diagnostic Logger | ITP-010-B | Data Flow Testing | ITS-010-B1 | ⬜ Untested |

### Matrix C Coverage

| Metric | Value |
|--------|-------|
| **Total Architecture Modules (ARCH)** | 10 |
| **Total Cross-Cutting Modules** | 1 |
| **Total Integration Test Cases (ITP)** | 20 |
| **Total Integration Scenarios (ITS)** | 21 |
| **SYS → ARCH Coverage** | 8/8 (100%) |
| **ARCH → ITP Coverage** | 10/10 (100%) |

## Gap Analysis

### Uncovered Requirements (REQ without ATP)

None — full coverage.

### Orphaned Test Cases (ATP without valid REQ)

None — all tests trace to requirements.

### Uncovered Requirements — System Level (REQ without SYS)

None — full coverage.

### Orphaned System Test Cases (STP without valid SYS)

None — all system tests trace to components.

### Uncovered System Components — Architecture Level (SYS without ARCH)

None — full coverage.

### Orphaned Integration Test Cases (ITP without valid ARCH)

None — all integration tests trace to modules.

## Matrix D — Implementation Verification (Module View)

| Architecture Module (ARCH) | Parent System | Module Design (MOD) | Module Name | Test Case ID (UTP) | Technique | Scenario ID (UTS) | Status |
|---------------------------|---------------|---------------------|-------------|--------------------|-----------|--------------------|--------|
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | Switch Input Parser | UTP-001-A | State Transition Testing | UTS-001-A1 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | Switch Input Parser | UTP-001-A | State Transition Testing | UTS-001-A2 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | Switch Input Parser | UTP-001-A | State Transition Testing | UTS-001-A3 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | Switch Input Parser | UTP-001-B | Boundary Value Analysis | UTS-001-B1 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | Switch Input Parser | UTP-001-B | Boundary Value Analysis | UTS-001-B2 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | Switch Input Parser | UTP-001-B | Boundary Value Analysis | UTS-001-B3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Ambient Lux Filter and Hysteresis Engine | UTP-002-A | Boundary Value Analysis | UTS-002-A1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Ambient Lux Filter and Hysteresis Engine | UTP-002-A | Boundary Value Analysis | UTS-002-A2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Ambient Lux Filter and Hysteresis Engine | UTP-002-A | Boundary Value Analysis | UTS-002-A3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Ambient Lux Filter and Hysteresis Engine | UTP-002-B | State Transition Testing | UTS-002-B1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Ambient Lux Filter and Hysteresis Engine | UTP-002-B | State Transition Testing | UTS-002-B2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Ambient Lux Filter and Hysteresis Engine | UTP-002-B | State Transition Testing | UTS-002-B3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Sensor Fault Classifier | UTP-003-A | State Transition Testing | UTS-003-A1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Sensor Fault Classifier | UTP-003-A | State Transition Testing | UTS-003-A2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Sensor Fault Classifier | UTP-003-A | State Transition Testing | UTS-003-A3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Sensor Fault Classifier | UTP-003-B | Boundary Value Analysis | UTS-003-B1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Sensor Fault Classifier | UTP-003-B | Boundary Value Analysis | UTS-003-B2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Sensor Fault Classifier | UTP-003-B | Boundary Value Analysis | UTS-003-B3 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-A | State Transition Testing | UTS-004-A1 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-A | State Transition Testing | UTS-004-A2 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-A | State Transition Testing | UTS-004-A3 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-A | State Transition Testing | UTS-004-A4 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-B | Equivalence Partitioning | UTS-004-B1 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-B | Equivalence Partitioning | UTS-004-B2 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-004 | Lighting Mode State Machine | UTP-004-B | Equivalence Partitioning | UTS-004-B3 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-005 | Lamp Request Mapper and Telltale Encoder | UTP-005-A | Statement & Branch Coverage | UTS-005-A1 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-005 | Lamp Request Mapper and Telltale Encoder | UTP-005-A | Statement & Branch Coverage | UTS-005-A2 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-005 | Lamp Request Mapper and Telltale Encoder | UTP-005-A | Statement & Branch Coverage | UTS-005-A3 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-005 | Lamp Request Mapper and Telltale Encoder | UTP-005-B | Equivalence Partitioning | UTS-005-B1 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-005 | Lamp Request Mapper and Telltale Encoder | UTP-005-B | Equivalence Partitioning | UTS-005-B2 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-005 | Lamp Request Mapper and Telltale Encoder | UTP-005-B | Equivalence Partitioning | UTS-005-B3 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-006 | Driver Feedback and Lamp Fault Monitor | UTP-006-A | State Transition Testing | UTS-006-A1 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-006 | Driver Feedback and Lamp Fault Monitor | UTP-006-A | State Transition Testing | UTS-006-A2 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-006 | Driver Feedback and Lamp Fault Monitor | UTP-006-A | State Transition Testing | UTS-006-A3 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-006 | Driver Feedback and Lamp Fault Monitor | UTP-006-B | Boundary Value Analysis | UTS-006-B1 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-006 | Driver Feedback and Lamp Fault Monitor | UTP-006-B | Boundary Value Analysis | UTS-006-B2 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-006 | Driver Feedback and Lamp Fault Monitor | UTP-006-B | Boundary Value Analysis | UTS-006-B3 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-007 | Fault Aggregator and Limp-Home Policy | UTP-007-A | State Transition Testing | UTS-007-A1 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-007 | Fault Aggregator and Limp-Home Policy | UTP-007-A | State Transition Testing | UTS-007-A2 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-007 | Fault Aggregator and Limp-Home Policy | UTP-007-A | State Transition Testing | UTS-007-A3 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-007 | Fault Aggregator and Limp-Home Policy | UTP-007-B | Strict Isolation | UTS-007-B1 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-007 | Fault Aggregator and Limp-Home Policy | UTP-007-B | Strict Isolation | UTS-007-B2 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-008 | DTC Memory and UDS Handler | UTP-008-A | State Transition Testing | UTS-008-A1 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-008 | DTC Memory and UDS Handler | UTP-008-A | State Transition Testing | UTS-008-A2 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-008 | DTC Memory and UDS Handler | UTP-008-A | State Transition Testing | UTS-008-A3 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-008 | DTC Memory and UDS Handler | UTP-008-B | Boundary Value Analysis | UTS-008-B1 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-008 | DTC Memory and UDS Handler | UTP-008-B | Boundary Value Analysis | UTS-008-B2 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-008 | DTC Memory and UDS Handler | UTP-008-B | Boundary Value Analysis | UTS-008-B3 | ⬜ Untested |
| ARCH-008 (SYS-007) | SYS-007 | MOD-009 | Calibration Validator and Config Store | UTP-009-A | State Transition Testing | UTS-009-A1 | ⬜ Untested |
| ARCH-008 (SYS-007) | SYS-007 | MOD-009 | Calibration Validator and Config Store | UTP-009-A | State Transition Testing | UTS-009-A2 | ⬜ Untested |
| ARCH-008 (SYS-007) | SYS-007 | MOD-009 | Calibration Validator and Config Store | UTP-009-A | State Transition Testing | UTS-009-A3 | ⬜ Untested |
| ARCH-008 (SYS-007) | SYS-007 | MOD-009 | Calibration Validator and Config Store | UTP-009-B | Strict Isolation | UTS-009-B1 | ⬜ Untested |
| ARCH-008 (SYS-007) | SYS-007 | MOD-009 | Calibration Validator and Config Store | UTP-009-B | Strict Isolation | UTS-009-B2 | ⬜ Untested |
| ARCH-008 (SYS-007) | SYS-007 | MOD-009 | Calibration Validator and Config Store | UTP-009-B | Strict Isolation | UTS-009-B3 | ⬜ Untested |
| ARCH-009 (SYS-008) | SYS-008 | MOD-010 | Execution, Power and E2E Supervisor | UTP-010-A | State Transition Testing | UTS-010-A1 | ⬜ Untested |
| ARCH-009 (SYS-008) | SYS-008 | MOD-010 | Execution, Power and E2E Supervisor | UTP-010-A | State Transition Testing | UTS-010-A2 | ⬜ Untested |
| ARCH-009 (SYS-008) | SYS-008 | MOD-010 | Execution, Power and E2E Supervisor | UTP-010-A | State Transition Testing | UTS-010-A3 | ⬜ Untested |
| ARCH-009 (SYS-008) | SYS-008 | MOD-010 | Execution, Power and E2E Supervisor | UTP-010-B | Boundary Value Analysis | UTS-010-B1 | ⬜ Untested |
| ARCH-009 (SYS-008) | SYS-008 | MOD-010 | Execution, Power and E2E Supervisor | UTP-010-B | Boundary Value Analysis | UTS-010-B2 | ⬜ Untested |
| ARCH-009 (SYS-008) | SYS-008 | MOD-010 | Execution, Power and E2E Supervisor | UTP-010-B | Boundary Value Analysis | UTS-010-B3 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-011 | Security Event Logger | UTP-011-A | Statement & Branch Coverage | UTS-011-A1 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-011 | Security Event Logger | UTP-011-A | Statement & Branch Coverage | UTS-011-A2 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-011 | Security Event Logger | UTP-011-B | Equivalence Partitioning | UTS-011-B1 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-011 | Security Event Logger | UTP-011-B | Equivalence Partitioning | UTS-011-B2 | ⬜ Untested |

### Matrix D Coverage

| Metric | Value |
|--------|-------|
| **Total Module Designs (MOD)** | 11 |
| **External Modules** | 0 |
| **Testable Modules** | 11 |
| **Total Unit Test Cases (UTP)** | 22 |
| **Total Unit Scenarios (UTS)** | 64 |
| **ARCH → MOD Coverage** | 10/10 (100%) |
| **MOD → UTP Coverage** | 11/11 (100%) |


## Matrix H — Hazard Traceability

| HAZ ID | Mitigation | Verification | Status |
|--------|-----------|-------------|--------|
| HAZ-001 | REQ-009 | ATP-009-A ATP-009-B | ⬜ Pending |
| | REQ-IF-001 | ATP-IF-001-A | ⬜ Pending |
| | REQ-001 | ATP-001-A ATP-001-B | ⬜ Pending |
| HAZ-002 | REQ-005 | ATP-005-A ATP-005-B | ⬜ Pending |
| | REQ-008 | ATP-008-A ATP-008-B | ⬜ Pending |
| | REQ-NF-003 | ATP-NF-003-A | ⬜ Pending |
| HAZ-003 | REQ-NF-004 | ATP-NF-004-A | ⬜ Pending |
| | REQ-IF-002 | ATP-IF-002-A | ⬜ Pending |
| | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| HAZ-004 | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| | REQ-013 | ATP-013-A | ⬜ Pending |
| | REQ-CN-001 | ATP-CN-001-A | ⬜ Pending |
| HAZ-005 | REQ-001 | ATP-001-A ATP-001-B | ⬜ Pending |
| | REQ-NF-001 | ATP-NF-001-A | ⬜ Pending |
| | REQ-NF-002 | ATP-NF-002-A | ⬜ Pending |
| HAZ-006 | REQ-009 | ATP-009-A ATP-009-B | ⬜ Pending |
| | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | REQ-003 | ATP-003-A | ⬜ Pending |
| HAZ-007 | REQ-IF-003 | ATP-IF-003-A | ⬜ Pending |
| | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-007 | ATP-007-A ATP-007-B | ⬜ Pending |
| HAZ-008 | REQ-002 | ATP-002-A ATP-002-B | ⬜ Pending |
| | REQ-IF-004 | ATP-IF-004-A | ⬜ Pending |
| | REQ-011 | ATP-011-A ATP-011-B | ⬜ Pending |
| HAZ-009 | REQ-007 | ATP-007-A ATP-007-B | ⬜ Pending |
| | REQ-011 | ATP-011-A ATP-011-B | ⬜ Pending |
| | REQ-IF-003 | ATP-IF-003-A | ⬜ Pending |
| HAZ-010 | REQ-007 | ATP-007-A ATP-007-B | ⬜ Pending |
| | REQ-011 | ATP-011-A ATP-011-B | ⬜ Pending |
| HAZ-011 | REQ-005 | ATP-005-A ATP-005-B | ⬜ Pending |
| | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-008 | ATP-008-A ATP-008-B | ⬜ Pending |
| HAZ-012 | REQ-008 | ATP-008-A ATP-008-B | ⬜ Pending |
| | REQ-NF-003 | ATP-NF-003-A | ⬜ Pending |
| HAZ-013 | REQ-012 | ATP-012-A ATP-012-B | ⬜ Pending |
| | REQ-IF-004 | ATP-IF-004-A | ⬜ Pending |
| HAZ-014 | REQ-013 | ATP-013-A | ⬜ Pending |
| | REQ-CN-001 | ATP-CN-001-A | ⬜ Pending |
| | REQ-CN-004 | ATP-CN-004-A | ⬜ Pending |
| HAZ-015 | REQ-NF-001 | ATP-NF-001-A | ⬜ Pending |
| | REQ-NF-002 | ATP-NF-002-A | ⬜ Pending |
| | REQ-CN-003 | ATP-CN-003-A | ⬜ Pending |
| HAZ-016 | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | REQ-CN-002 | ATP-CN-002-A | ⬜ Pending |
| HAZ-017 | REQ-NF-004 | ATP-NF-004-A | ⬜ Pending |
| | REQ-IF-002 | ATP-IF-002-A | ⬜ Pending |
| | REQ-CN-004 | ATP-CN-004-A | ⬜ Pending |

### Matrix H Coverage

| Metric | Value |
|--------|-------|
| **Total Hazards (HAZ)** | 17 |
| **HAZ with Verification** | 17/17 (100%) |

## Audit Notes

- **Matrix generated by**: `build-matrix.ps1` (deterministic regex parser)
- **Source documents**: `requirements.md`, `acceptance-plan.md`, `system-design.md`, `system-test.md`, `architecture-design.md`, `integration-test.md`, `module-design.md`, `unit-test.md`, `hazard-analysis.md`
- **Last validated**: 2026-12-25
