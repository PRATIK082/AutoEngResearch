# Feature Specification: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`

**Created**: 2026-12-25

**Status**: Approved

**Input**: User description: "Automatic low-beam (auto light) control for the body domain, derived from upstream REQ-BODY-EXT-011 and SCN-BODY-EXT-012: when the vehicle is READY, the light switch is in AUTO and the ambient light sensor indicates darkness, low beam turns on within <=300 ms, the telltale turns on and DRL transitions to position; fault injection (ambient light sensor invalid/short/open/implausible, LIN/CAN loss, lighting driver fault) defaults to manual lighting plus DTC; ASIL A (illustrative) and QM aspects; luminaire control across BCM SWC-BCM-LIGHT and lighting driver SWC-LIGHT-BEAM."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Automatic low-beam activation in darkness (Priority: P1)

As a driver, when the light switch is in AUTO and the vehicle is READY, I want the low beam to switch on automatically within 300 ms (illustrative) when ambient light indicates darkness, with the low-beam telltale on and DRL moved to position-lamp mode, so that visibility is maintained without manual switching.

**Why this priority**: This is the core customer-visible function derived from upstream `REQ-BODY-EXT-011` and upstream scenario `SCN-BODY-EXT-012`; without it the feature has no minimum viable value.

**Independent Test**: On HIL or a vehicle with a rain/light sensor, select READY and AUTO, drive ambient illuminance from 5000 lux to 500 lux, and measure the low-beam command latency, telltale request and DRL/position lamp state.

**Acceptance Scenarios**:

1. **Given** the vehicle is READY, the light switch is in AUTO and a valid rain/light sensor reads darkness after debounce, **When** the 100 ms debounce completes, **Then** the BCM commands low beam ON through `SWC-BCM-LIGHT` to `SWC-LIGHT-BEAM` within 300 ms (illustrative; inside the 2 s UN R48 Annex 13 limit), requests the low-beam telltale ON and transitions DRL to position lamps.
2. **Given** the lamps are in DRL mode in READY and AUTO, **When** ambient illuminance stays above 7000 lux after the OFF delay, **Then** low beam is switched OFF and DRL is restored; illuminance between 1000 lux and 7000 lux holds the previous state.
3. **Given** the vehicle is not READY or the light switch is not in AUTO, **When** the sensor reports 100 lux, **Then** no automatic low-beam request is issued.

---

### User Story 2 - Fault resilience and manual lighting fallback (Priority: P1)

As a vehicle owner and service technician, I want sensor faults, communication loss and lighting-driver faults to default to safe manual lighting and store a DTC, so that the vehicle remains controllable and the fault is diagnosable.

**Why this priority**: The fault-injection/fallback behavior is explicitly required by upstream scenario `SCN-BODY-EXT-012` and is a safety-relevant P1 behavior for the ASIL A (illustrative) path.

**Independent Test**: Inject ambient-light invalid/short/open/implausible values, LIN sensor loss, lighting-driver path loss and driver open-load/overtemperature faults on HIL; verify manual fallback, telltale fault indication and DTC storage via UDS.

**Acceptance Scenarios**:

1. **Given** low beam is active in READY and AUTO, **When** the ambient light sensor reports invalid, out-of-range, shorted, open, stuck or implausible data, **Then** within 500 ms (illustrative) the lighting state enters FAULT, low beam is switched OFF, position lamps remain ON in AUTO, fault indication is requested and DTC B1A00 (illustrative) is stored.
2. **Given** low beam is active in READY and AUTO, **When** the rain/light sensor LIN frames stop for more than 60 ms, the lighting-driver path times out at 100 ms, or body CAN switch frames stop for 50 ms (illustrative), **Then** the BCM defaults to manual lighting and stores the corresponding DTC (B1A01, B1A02 or U0100, illustrative).
3. **Given** the lighting driver reports open load, overcurrent, overtemperature or internal fault, **When** the fault repeats beyond the 3-retry limit (illustrative), **Then** the affected channel is de-energized, the DTC is stored, the telltale fault is indicated and unaffected channels remain available.
4. **Given** a fault is active, **When** the cause disappears and valid frames/driver health are stable for 5 s (illustrative), **Then** normal automatic operation resumes with timers reset, while the DTC remains latched until cleared.

---

### User Story 3 - Stable lighting behavior, diagnostics and secure configuration (Priority: P2)

As a validation engineer and system owner, I want debounce/hysteresis/tunnel handling, robust diagnostics and integrity-protected configuration/OTA, so that the function behaves predictably at dusk/tunnels, is serviceable through UDS, and resists tampering.

**Why this priority**: These P2 behaviors complete series-production quality and compliance (ISO 26262, ISO/SAE 21434, UN R155/R156, ISO 14229) after the MVP activation and fallback paths work.

**Independent Test**: Run transition sweeps across 1000/7000 lux and tunnel spikes, read/clear DTCs and DIDs with a diagnostic tester, and attempt a tampered calibration/OTA update on HIL.

**Acceptance Scenarios**:

1. **Given** auto low beam is healthy, **When** a 1.5 s bright spike (tunnel exit) occurs, **Then** low beam is held; **When** brightness persists above 7000 lux, **Then** low beam turns OFF only within the 5 s to 300 s UN R48 Annex 13 OFF window and not while illuminance is between 1000 lux and 7000 lux.
2. **Given** a stored lighting DTC with snapshot data, **When** a tester uses UDS 0x19/0x22 and, after authorization, UDS 0x14, **Then** the DTC and snapshot persist across power cycles and clear only after the authorized request.
3. **Given** a valid signed calibration and then a tampered or out-of-range calibration block, **When** update validation runs, **Then** the valid block is versioned and activated, the tampered block is rejected with the default calibration retained, and a security audit event is logged.
4. **Given** replayed or spoofed LIN sensor frames and unauthorized diagnostic requests, **When** injected on the bench, **Then** freshness/plausibility checks reject the frames, unauthorized writes/clears return negative responses, and no unintended low beam persists.

---

### Edge Cases

- Ambient illuminance exactly at 999/1000/1001 lux and 6999/7000/7001 lux, debounce at 99/100/101 ms, tunnel spikes shorter or longer than 2 s, and OFF delay at 4999/5000/300000/300001 ms.
- Sensor raw value 0xFFFF invalid sentinel, values above 200000 lux, stuck value for longer than the stuck timeout, and a step greater than 100000 lux between consecutive frames.
- Sensor LIN timeout at 60 ms, switch frame timeout at 50 ms, lighting-driver feedback timeout at 100 ms, telltale acknowledgement timeout at 200 ms, and E2E CRC/counter failures on any frame.
- Driver open load, short-to-ground, short-to-battery, overcurrent, overtemperature and internal fault, including retry limit 3 and 1 s cooldown boundaries.
- Supply voltage at 8.5 V, 9 V, 16 V and 16.1 V; transition out of READY to sleep and wake while the switch remains in AUTO and darkness is present; no unintended lamp flash during brownout or wake.
- Manual switch moved to OFF/POSITION/LOW_BEAM during auto activation or while a fault is active; high-beam/flash requests must remain unaffected.
- Simultaneous sensor fault and driver fault, fault recurrence during the 5 s heal period, DTC memory full, NvM CRC mismatch at startup, and NvM write failure.
- Tampered calibration signature/CRC/version, out-of-range thresholds, diagnostic clear without security access, spoofed/replayed LIN frames, and security log ring-buffer overflow.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST command low beam ON within 300 ms (illustrative target; legal maximum 2 s per UN R48 Annex 13) when the vehicle is READY, the light switch is in AUTO and the ambient light signal is valid and dark after debounce.
- **FR-001A**: The system MUST request the low-beam telltale ON while low beam is active and OFF when inactive, and MUST indicate a fault when low beam is requested but not applied.
- **FR-002**: The system MUST transition DRL to POSITION plus LOW_BEAM when low beam activates in READY, and restore DRL when low beam deactivates.
- **FR-003**: The system MUST implement 100 ms ON debounce, 1000 lux / 7000 lux hysteresis, 5 s to 300 s OFF delay and a 2 s tunnel bridge (illustrative values inside UN R48 Annex 13 limits).
- **FR-004**: The system MUST detect ambient-light invalid, short, open, out-of-range, stuck and implausible inputs and default to manual lighting (AUTO -> position only, low beam OFF) with DTC B1A00 (illustrative) within 500 ms.
- **FR-005**: The system MUST detect LIN sensor loss, lighting-driver path loss and body CAN switch/telltale loss, default to manual lighting, keep manual LOW_BEAM available on remaining paths and store the corresponding DTC.
- **FR-006**: The system MUST handle lighting-driver open-load, short, overcurrent, overtemperature and internal faults with at most 3 retries and 1 s cooldown (illustrative), then de-energize the affected channel, indicate fault and keep unaffected channels in limp-home.
- **FR-007**: The system MUST enter and leave FAULT only under defined recovery conditions (5 s heal time illustrative), latch DTCs across power cycles, and require UDS clear.
- **FR-008**: Manual switch OFF/POSITION/LOW_BEAM MUST take precedence over AUTO; AUTO MUST be active only in READY; high-beam/flash MUST NOT be blocked by auto-light control.
- **FR-009**: Automatic lighting MUST be disabled outside READY and below 9 V (ISO 16750-2 code C lower bound), reset timers without unintended flashes, and become ready within 300 ms (illustrative) after READY returns.
- **FR-010**: The lighting driver MUST detect low-beam, DRL and position lamp open/short and bulb/LED failures within 500 ms (illustrative), and the BCM MUST store a DTC and request telltale fault indication while keeping remaining channels functional.
- **FR-011**: The system MUST store DTCs with status byte, freeze-frame snapshot and aging/healing counters in NvM, and support UDS 0x19, 0x14 and 0x22 per ISO 14229-1.
- **FR-012**: The system MUST validate calibration/variant configuration integrity (CRC plus signature, legal ranges, monotonic version), fall back to factory defaults on rejection, log audit events, and support authenticated update per UN R156 / ISO 24089.

### Non-Functional Requirements

- **NFR-001**: 99th percentile ambient-light-to-low-beam latency MUST be <= 300 ms under <= 70% CPU load; OFF command <= 100 ms after OFF delay expiry (illustrative budgets).
- **NFR-002**: Lighting task MUST run in a 10 ms cycle with WCET <= 5 ms, no dynamic allocation after init, stack <= 4 KiB and CPU contribution <= 30% (illustrative), developed to MISRA C:2012 / AUTOSAR guidelines.
- **NFR-003**: The ASIL A (illustrative) path MUST use E2E protection, watchdog/program-flow monitoring, RAM/ROM integrity checks and memory partitioning from QM functions per ISO 26262-6/-9.
- **NFR-004**: The feature MUST implement ISO/SAE 21434 / UN R155 controls: E2E freshness on LIN/CAN, authenticated diagnostics, signed configuration/OTA and tamper/security event logging.

### Interface Requirements

- **IF-001**: `SWC-BCM-LIGHT` MUST receive `LightSwitchSts` (position enum, counter, CRC, validity) with 20 ms period and 50 ms timeout (illustrative).
- **IF-002**: `SWC-BCM-LIGHT` MUST receive `RlsAmbientLight` over LIN 2.2A (0..200000 lux, status, counter, CRC, 20 ms period, 60 ms timeout, illustrative).
- **IF-003**: `SWC-BCM-LIGHT` MUST send `BcmLampModeReq` / `BcmAutoLightReq` to `SWC-LIGHT-BEAM` with E2E protection, 20 ms cycle and 100 ms timeout (illustrative) and receive `LampStateReport` / `LampChFeedback`.
- **IF-004**: `SWC-BCM-LIGHT` MUST publish `LowBeamTelltaleSts` on body CAN FD (500 kbit/s, 20 ms cycle) and expose lighting diagnostics via UDS on CAN (ISO 14229-1 / ISO 15765, illustrative configuration).

### Constraints

- **CN-001**: The function MUST conform to UN R48 Annex 13 automatic dipped-beam timing, UN R121 telltale and UN R10 EMC requirements.
- **CN-002**: The software MUST be implemented as AUTOSAR Classic SWCs `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM`, operate over 9 V to 16 V and -40 degC to +85 degC (illustrative class), and use LIN 2.2A / CAN FD per the project baseline.
- **CN-003**: The feature MUST follow ISO 26262 ASIL A (illustrative) / QM allocation and SOTIF (ISO 21448) analysis for sensor limitations.
- **CN-004**: The feature MUST follow ISO/SAE 21434, UN R155, UN R156 and ISO 24089 for cybersecurity and software update, including TARA and post-development monitoring.

### Requirement and Upstream Traceability

| Spec ID | V-Model ID | Upstream reference / rationale |
|---------|------------|--------------------------------|
| FR-001 | REQ-001 | Upstream `REQ-BODY-EXT-011`; upstream scenario `SCN-BODY-EXT-012`; UN R48 Annex 13 |
| FR-001A | REQ-002 | Telltale requirement derived from `SCN-BODY-EXT-012` and UN R121 |
| FR-002 | REQ-003 | `SCN-BODY-EXT-012` expected behavior: DRL transitions to position mode |
| FR-003 | REQ-004 | UN R48 Annex 13 thresholds/off window; engineering assumption for debounce/tunnel |
| FR-004 | REQ-005 | `SCN-BODY-EXT-012` fault injection and recovery fields; illustrative definitions |
| FR-005 | REQ-006 | Communication loss analysis for body-domain LIN/CAN architecture |
| FR-006 | REQ-007 | Lighting driver fault injection and limp-home requirement |
| FR-007 | REQ-008 | Safe fault recovery and DTC latching |
| FR-008 | REQ-009 | Manual fallback required by `SCN-BODY-EXT-012` recovery |
| FR-009 | REQ-010 | Power-mode and ISO 16750-2 low-voltage behavior |
| FR-010 | REQ-011 | Lamp-failure detection and telltale requirement from exterior-lighting deep-dive scope |
| FR-011 | REQ-012 | UDS/DTC storage per ISO 14229-1 |
| FR-012 | REQ-013 | Secure configuration/OTA per UN R156 and ISO 24089 |
| NFR-001 | REQ-NF-001 | 300 ms end-to-end budget decomposition |
| NFR-002 | REQ-NF-002 | ISO 26262-6 software timing/resource constraint |
| NFR-003 | REQ-NF-003 | ISO 26262-9 freedom from interference |
| NFR-004 | REQ-NF-004 | ISO/SAE 21434 and UN R155 |
| IF-001 | REQ-IF-001 | Switch input contract for `SWC-BCM-LIGHT` |
| IF-002 | REQ-IF-002 | Rain/light sensor LIN contract |
| IF-003 | REQ-IF-003 | BCM-to-lighting-driver contract aligned with `IF-LIGHT-BEAM-001/002/005/006` in `ecus/lighting-driver/architecture.md` |
| IF-004 | REQ-IF-004 | Body CAN FD telltale/status and UDS diagnostic contract |
| CN-001 | REQ-CN-001 | UN R48, UN R121, UN R10 |
| CN-002 | REQ-CN-002 | AUTOSAR Classic, LIN 2.2A, CAN FD, ISO 16750-2/-4, UN R10 |
| CN-003 | REQ-CN-003 | ISO 26262-3 and ISO 21448 |
| CN-004 | REQ-CN-004 | ISO/SAE 21434, UN R155/R156, ISO 24089 |

### Key Entities *(include if feature involves data)*

- **LightSwitchState**: Normalized light-switch position (OFF, AUTO, POSITION, LOW_BEAM; HIGH_BEAM/FLASH passthrough), validity, timestamp, fault reason.
- **AmbientLightCondition**: Filtered illuminance (lux), darkness boolean, confidence and filter state, derived from `RlsAmbientLight` frames.
- **LightingState**: OFF, POSITION, DRL, LOW_BEAM or FAULT, with request counter and active fault override.
- **LampModeRequest / LampCommandFrame**: Mode, channel mask and E2E-protected request sent to `SWC-LIGHT-BEAM`.
- **LampHealthStatus**: Per-channel health, fault flags, retry count and driver temperature.
- **FaultRecord / FaultOverride**: Active fault source mask, fallback mode, severity, timestamp and snapshot request.
- **DtcEntry and FreezeFrame**: DTC code, status byte, ambient lux, switch state, power mode, active channel, fault reason, aging/healing counters stored in NvM.
- **CalibrationBlock**: Thresholds, debounce, tunnel time, off-delay, channel map, CRC, signature and version.
- **SecurityEventLog**: Tamper-evident ring buffer with sequence number and CRC for security/audit events.
- **PowerTimingStatus**: READY/sleep state, filtered supply voltage, 10 ms tick count, voltage class and reset cause.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In HIL/vehicle testing with READY + AUTO, the 99th percentile ambient-light-to-low-beam-command latency is <= 300 ms and 100% of activations occur within the UN R48 2 s limit.
- **SC-002**: 100% of injected fault classes from `SCN-BODY-EXT-012` (sensor invalid/short/open/implausible, LIN/CAN loss, lighting driver fault) produce manual fallback, telltale fault indication and the expected DTC within the specified timeout.
- **SC-003**: 100% of the 25 requirements are traced to ATP/SCN, SYS/STP/STS, ARCH/ITP/ITS, MOD/UTP/UTS and HAZ mitigations; all V-Model coverage validators exit 0.
- **SC-004**: 0 unintended low-beam activations observed across 10000 power-mode/sleep-wake cycles and 200 low-voltage/brownout cycles on HIL.
- **SC-005**: 100% UDS conformance for 0x19/0x14/0x22 DTC/snapshot access, with 0 DTC losses across 100 power cycles.
- **SC-006**: 100% of tampered or out-of-range calibration/OTA candidates are rejected with default-calibration fallback and an audit record; 0 unauthorized diagnostic writes/clears succeed.
- **SC-007**: Regulatory conformance test shows UN R48 Annex 13 timing and UN R121 telltale behavior pass, with zero open ASIL A (illustrative) safety anomalies.

## Assumptions

- The BCM runs AUTOSAR Classic Platform and hosts `SWC-BCM-LIGHT`; the lighting driver ECU hosts `SWC-LIGHT-BEAM` and `SWC-LIGHT-DIAG` as described in [BCM README](../../ecus/bcm/README.md), [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), and [lighting driver README](../../ecus/lighting-driver/README.md) (all present at finalization).
- The rain/light sensor is a LIN 2.2A slave providing ambient illuminance, status, rolling counter and CRC; the LIN frame layout is defined by the sensor interface specification.
- Numeric values marked (illustrative) (300 ms target, 100 ms debounce, 2 s tunnel bridge, 500 ms detection, 5 s heal, 3 retries, 1 s cooldown, DTC/DID numbers, thresholds/timers beyond UN R48 limits) are engineering assumptions to be confirmed by the safety and validation teams.
- The upstream handbook requirement `REQ-BODY-EXT-011` and scenario `SCN-BODY-EXT-012` are owned by the [exterior-lighting function page](../../book/02-domains/body/03-functions/exterior-lighting.md); the [exterior-lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) provides the detailed safety, diagnostics and interface context. Both files were absent at initial authoring (Test-Path false) and were created by the Wave C exterior-lighting agent before finalization (Test-Path true), so they are linked here. This feature package uses its own V-Model IDs and illustrative timings; interface and timing reconciliation with the existing ECU pages (`IF-BCM-LIGHT-001..004/006`, `IF-LIGHT-BEAM-001..008`) is tracked in tasks T077 and T078.
- ECU documentation `ecus/lighting-driver/` and `ecus/bcm/` (including `swcs/SWC-BCM-LIGHT.md`) exists in the repository at finalization; this package does not modify those files.
- The BCM supports hardware limp-home and the body bus supports AUTOSAR E2E profiles; diagnostic addresses, DIDs and DTC numbers are illustrative placeholders for the OEM diagnostic specification.
- HIL test benches can simulate the rain/light sensor, light switch, lighting driver, lamp loads, CAN FD/LIN networks and supply voltage.

## Dependencies

- Upstream handbook requirement `REQ-BODY-EXT-011` and scenario `SCN-BODY-EXT-012` in [requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body traceability](../../book/02-domains/body/04-requirements/traceability.md); owning [exterior-lighting function page](../../book/02-domains/body/03-functions/exterior-lighting.md) and [deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) (present at finalization).
- ECU pages [ecus/lighting-driver/README.md](../../ecus/lighting-driver/README.md), [ecus/lighting-driver/architecture.md](../../ecus/lighting-driver/architecture.md), [ecus/bcm/README.md](../../ecus/bcm/README.md) and [ecus/bcm/swcs/SWC-BCM-LIGHT.md](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md) (present at finalization; read-only references).
- LIN 2.2A sensor interface and AUTOSAR Classic BSW services (Com, PduR, E2E, Dcm, Dem, NvM, WdgM, Os, Rte).
- Body CAN FD matrix, UDS diagnostic specification, ISO 26262 HARA/safety plan and ISO/SAE 21434 TARA.

## V-Model Artifact Map

| Artifact | Role in this feature |
|----------|----------------------|
| [requirements.md](v-model/requirements.md) | 25 requirements: REQ-001..013, REQ-NF-001..004, REQ-IF-001..004, REQ-CN-001..004 |
| [acceptance-plan.md](v-model/acceptance-plan.md) | 36 ATP test cases and 39 SCN scenarios paired to requirements |
| [system-design.md](v-model/system-design.md) | 8 SYS components, interfaces, data, operational states and state machine |
| [system-test.md](v-model/system-test.md) | 16 STP test cases and 18 STS scenarios paired to system components |
| [hazard-analysis.md](v-model/hazard-analysis.md) | 17 HAZ entries with risk matrix, mitigations and residual risk |
| [architecture-design.md](v-model/architecture-design.md) | 10 ARCH modules, logical/process/interface/data-flow/safety/cyber views |
| [integration-test.md](v-model/integration-test.md) | 20 ITP test cases and 21 ITS scenarios paired to architecture modules |
| [module-design.md](v-model/module-design.md) | 11 MOD module designs with pseudocode, state machines, data and errors |
| [unit-test.md](v-model/unit-test.md) | 22 UTP test cases and 64 UTS scenarios paired to module designs |
| [traceability-matrix.md](v-model/traceability-matrix.md) | Deterministically generated Matrix A/B/C/D/H and gap analysis |
| [plan.md](plan.md) | Spec Kit implementation plan and constitution gate |
| [tasks.md](tasks.md) | TDD-ordered, hazard-aware implementation tasks with Implement directives |

Validation follows SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and the project constitution (`../../.specify/memory/constitution.md`, local-only).

## Reality Cross-Check

All URLs accessed 2026-12-25.

| Claim in this feature | Reality / source | Notes |
|-----------------------|------------------|-------|
| Automatic dipped-beam headlamps must switch ON within 2 s below 1000 lux and OFF between 5 s and 300 s above 7000 lux; between thresholds behavior is at manufacturer discretion | UN Regulation No. 48 Annex 13, consolidated 09 series text ([EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE R48 Rev.13 PDF](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf)) | The 300 ms activation target is illustrative and stricter than the legal maximum. |
| Telltale requirements for controls, tell-tales and indicators | UN Regulation No. 121 ([UNECE regulations 121-140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140)) | Low-beam and fault telltale indication aligned to UN R121 context. |
| Automotive EMC requires component/vehicle limits | UN Regulation No. 10 ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng)) | EMC test evidence is a constraint requirement. |
| Supply and climatic test envelopes for 12 V body ECUs | ISO 16750-2:2023 code C 9 V to 16 V ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html)) and ISO 16750-4:2023 climatic classes ([ISO 16750-4:2023](https://www.iso.org/standard/77580.html)) | -40 to +85 degC is an illustrative class to be confirmed per mounting location. |
| Functional-safety process, ASIL classification and freedom from interference | ISO 26262-1/-3/-6/-9 ([ISO 26262-1](https://www.iso.org/standard/68383.html), [ISO 26262-3](https://www.iso.org/standard/68385.html), [ISO 26262-6](https://www.iso.org/standard/68388.html), [ISO 26262-9](https://www.iso.org/standard/68391.html)) | ASIL A is illustrative; the HARA baseline must be confirmed by the safety team. |
| Cybersecurity and software-update engineering with type-approval management systems | ISO/SAE 21434:2021 ([ISO/SAE 21434](https://www.iso.org/standard/70918.html)), UN R155 ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)), UN R156 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)), ISO 24089:2023 ([ISO 24089](https://www.iso.org/standard/77796.html)) | TARA, audit logging, signed OTA and monitoring are required evidence. |
| UDS diagnostic services and session timing | ISO 14229-1:2026 ([ISO 14229-1](https://www.iso.org/standard/87962.html)) and ISO 14229-2:2021 ([ISO 14229-2](https://www.iso.org/standard/77322.html)) | Services 0x19, 0x14 and 0x22 with configured P2/P2* timing. |
| E2E protection of safety-related communication | AUTOSAR E2E Protocol Specification and Requirements R25-11 ([AUTOSAR PRS E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf)) | E2E detects corruption/replay; the receiver implements the fault reaction. |
| AUTOSAR Classic Platform for body ECUs | AUTOSAR Classic Platform ([AUTOSAR](https://www.autosar.org/standards/classic-platform/)) | SWCs `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM` use RTE/Com/Dcm/Dem/NvM/WdgM. |
| LIN 2.2A sensor and lamp driver network | LIN Consortium ([LIN-CIA](https://www.lin-cia.org/)) and project standards baseline in playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | LIN frame layout and timeouts are illustrative until the network database is frozen. |
| Existing lighting-driver interface names and diagnostics | [lighting driver architecture](../../ecus/lighting-driver/architecture.md) and [README](../../ecus/lighting-driver/README.md) | `IF-LIGHT-BEAM-001/002/005/006` and DTC classes are aligned; thresholds and timeouts remain illustrative. |
| Existing BCM/exterior-lighting interface baseline | [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), [BCM README](../../ecus/bcm/README.md), [exterior-lighting function page](../../book/02-domains/body/03-functions/exterior-lighting.md), [deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) | The feature's `REQ-IF-001..004` map conceptually to `IF-BCM-LIGHT-001/002/003/004/006` and `IF-LIGHT-BEAM-001/002/005/006`; timeout/debounce values in this feature are illustrative and to be reconciled with the ECU pages (for example 60 ms RLS timeout here versus 1 s on the BCM page; 100 ms debounce here versus 300 ms sample qualification there). |
