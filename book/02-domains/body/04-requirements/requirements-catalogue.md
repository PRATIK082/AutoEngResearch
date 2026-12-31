# Body Requirements Catalogue

**Domain:** Body  
**Scope:** Cross-cutting system-level body requirements (`REQ-BODY-SYS-001` to `REQ-BODY-SYS-030`), the index of function-specific requirement blocks, and the canonical example records required by `Task.md` and the playbook.  
**Status:** Draft (working baseline for review, 2026-12-25).  
**Related:** [README.md](README.md) - conventions; [stakeholder-needs.md](stakeholder-needs.md) - needs; [traceability.md](traceability.md) - body-level trace; central matrix [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md).

## How to read this catalogue

Every requirement uses the nine-field record from
[`templates/requirement-template.md`](../../../../templates/requirement-template.md):

| Field | Content |
|---|---|
| ID | Unique, immutable identifier. `REQ-BODY-SYS-NNN` for cross-cutting requirements; `REQ-BODY-<FUNC>-NNN` for function-specific requirements. |
| Title | Short noun phrase. |
| Requirement | One testable behaviour using **shall** (mandatory) or **should** (recommended). |
| Rationale | Why the requirement exists and which need, safety goal or standard drives it. |
| ASIL | `QM`, `A`, `B`, `C` or `D`, assigned through the ISO 26262-3 HARA or inherited from the protected function. |
| Source | Stakeholder need ID, hazard, standard clause or `Assumption`. |
| Verification | ISO/IEC/IEEE 15288 verification method (Test, Inspection, Analysis, Demonstration) and concrete means. |
| Linked Scenarios | Scenario IDs from the body scenario catalogue (`SCN-BODY-SYS-NNN`, `SCN-BODY-<FUNC>-NNN`). |
| Status | `Draft`, `In review`, `Approved` or `Deprecated`. All records below are `Draft`. |

The template label `Scenarios` and the `Task.md` label `Linked Scenarios` mean the same field; this catalogue uses
**Linked Scenarios**. Values marked *(illustrative)* are engineering assumptions, not sourced limits. `ISO 16750-2`
([ISO](https://www.iso.org/standard/76119.html)) and `ISO 16750-4` ([ISO](https://www.iso.org/standard/77580.html)) values
are cited with their clause/table. All URLs are listed under [References](#references) with access date 2026-12-25.

## Cross-cutting system-level requirements (REQ-BODY-SYS-001..030)

### Index

| ID | Title | Type | ASIL | Primary source | Linked scenario(s) |
|---|---|---|---|---|---|
| REQ-BODY-SYS-001 | Body power mode coordination | Functional / interface | QM | StR-BODY-PWR-003 | SCN-BODY-SYS-001, SCN-BODY-SYS-002 |
| REQ-BODY-SYS-002 | Deterministic sleep entry | Performance / power | QM | StR-BODY-PWR-001 | SCN-BODY-SYS-002, SCN-BODY-SYS-005 |
| REQ-BODY-SYS-003 | Wake response and function restoration | Performance / functional | QM | StR-BODY-PWR-001 | SCN-BODY-SYS-003 |
| REQ-BODY-SYS-004 | Selective wake and partial networking | Functional / power | QM | StR-BODY-PWR-001 | SCN-BODY-SYS-004 |
| REQ-BODY-SYS-005 | Quiescent current budget | Performance / electrical | QM | StR-BODY-PWR-001 | SCN-BODY-SYS-005 |
| REQ-BODY-SYS-006 | Operating supply voltage range | Environmental / electrical | QM | StR-BODY-PWR-002; ISO 16750-2 4.2 | SCN-BODY-SYS-006 |
| REQ-BODY-SYS-007 | Reset behaviour at voltage drop | Safety / environmental | QM | StR-BODY-PWR-002; ISO 16750-2 4.6.2 | SCN-BODY-SYS-007 |
| REQ-BODY-SYS-008 | Starting profile and cold-crank behaviour | Environmental / electrical | QM | StR-BODY-PWR-002; ISO 16750-2 4.6.3 | SCN-BODY-SYS-008 |
| REQ-BODY-SYS-009 | Overvoltage, load-dump and reverse-polarity immunity | Environmental / electrical | QM | StR-BODY-PWR-002; ISO 16750-2 4.3, 4.6.4, 4.7 | SCN-BODY-SYS-009 |
| REQ-BODY-SYS-010 | EMC immunity and emissions | Environmental / EMC | QM | StR-BODY-PWR-002; UN R10 | SCN-BODY-SYS-010 |
| REQ-BODY-SYS-011 | Operating temperature range | Environmental / climatic | QM | StR-BODY-PWR-002; ISO 16750-4 4 | SCN-BODY-SYS-011 |
| REQ-BODY-SYS-012 | UDS service support | Diagnostics | QM | StR-BODY-PWR-004; ISO 14229-1 | SCN-BODY-SYS-012 |
| REQ-BODY-SYS-013 | DTC storage, snapshot and healing | Diagnostics | QM | StR-BODY-PWR-004; ISO 14229-1 | SCN-BODY-SYS-013 |
| REQ-BODY-SYS-014 | Diagnostic access control and actuator override | Security / diagnostics | QM | StR-BODY-ACCESS-005; ISO/SAE 21434 | SCN-BODY-SYS-014 |
| REQ-BODY-SYS-015 | Diagnostic timing and session behaviour | Performance / diagnostics | QM | StR-BODY-PWR-004; ISO 14229-2 | SCN-BODY-SYS-015 |
| REQ-BODY-SYS-016 | Cybersecurity risk management for body ECUs | Security / process | QM | StR-BODY-ACCESS-005; ISO/SAE 21434; UN R155 | SCN-BODY-SYS-016 |
| REQ-BODY-SYS-017 | Authentication of external body commands | Security | QM | StR-BODY-ACCESS-002, -005; UN R116 | SCN-BODY-SYS-017 |
| REQ-BODY-SYS-018 | Secure boot, debug protection and key storage | Security | QM | StR-BODY-ACCESS-005; ISO/SAE 21434 | SCN-BODY-SYS-018 |
| REQ-BODY-SYS-019 | Key lifecycle and revocation | Security / functional | QM | StR-BODY-ACCESS-005; UN R116 | SCN-BODY-SYS-019 |
| REQ-BODY-SYS-020 | Signal timeout and invalid-value handling | Interface / safety | QM | StR-BODY-PWR-003 | SCN-BODY-SYS-020 |
| REQ-BODY-SYS-021 | End-to-end protection of safety-related body signals | Safety / interface | B (baseline; inherits protected signal ASIL, up to D) | StR-BODY-WIN-001; ISO 26262-6; AUTOSAR E2E | SCN-BODY-SYS-021 |
| REQ-BODY-SYS-022 | Bus-off and network degradation recovery | Interface / diagnostics | QM | StR-BODY-PWR-003; AUTOSAR CanSM | SCN-BODY-SYS-022 |
| REQ-BODY-SYS-023 | Network management and coordinated sleep | Interface / power | QM | StR-BODY-PWR-001; AUTOSAR Classic Platform | SCN-BODY-SYS-023 |
| REQ-BODY-SYS-024 | HARA and ASIL allocation for body functions | Safety / process | QM | StR-BODY-ACCESS-002; ISO 26262-3 | SCN-BODY-SYS-024 |
| REQ-BODY-SYS-025 | ASIL decomposition rules | Safety / process | QM (process requirement) | StR-BODY-WIN-001; ISO 26262-9 clause 5 | SCN-BODY-SYS-025 |
| REQ-BODY-SYS-026 | Freedom from interference in mixed-criticality body ECUs | Safety | B (baseline; inherits highest coexisting ASIL, up to D) | StR-BODY-WIN-001; ISO 26262-6; ISO 26262-9 | SCN-BODY-SYS-026 |
| REQ-BODY-SYS-027 | Safe state on detected body actuator fault | Safety | B (baseline; function-specific ASIL applies) | StR-BODY-WIN-001; ISO 26262-3 | SCN-BODY-SYS-027 |
| REQ-BODY-SYS-028 | Telltale and driver notification management | HMI / regulatory | QM | StR-BODY-EXT-003; UN R121; UN R48 | SCN-BODY-SYS-028 |
| REQ-BODY-SYS-029 | Variant coding and configuration integrity | Configuration / diagnostics | QM | StR-BODY-PWR-004; ISO 14229-1 | SCN-BODY-SYS-029 |
| REQ-BODY-SYS-030 | OTA software update coordination | Configuration / update | QM | StR-BODY-PWR-005; UN R156; ISO 24089 | SCN-BODY-SYS-030 |

### Records

```text
ID: REQ-BODY-SYS-001
Title: Body power mode coordination
Requirement: The body domain shall derive and distribute a single body power mode (OFF, ACC, RUN, CRANK, SLEEP, WAKE) from the vehicle power mode manager and shall apply every commanded mode transition to all body ECUs within 200 ms (illustrative).
Rationale: A single coordinated power mode prevents conflicting actuator and network states across body ECUs and supports StR-BODY-PWR-003.
ASIL: QM
Source: StR-BODY-PWR-003
Verification: Test - HIL power-mode transition test; bench state-machine test; vehicle sleep/wake test
Linked Scenarios: SCN-BODY-SYS-001, SCN-BODY-SYS-002
Status: Draft
```

```text
ID: REQ-BODY-SYS-002
Title: Deterministic sleep entry
Requirement: Each body ECU shall enter its lowest-power sleep state when no local wake source is active and the network management state is NO_COMMUNICATION for at least 5 s (illustrative), and shall complete sleep entry within 1 s (illustrative) after that condition.
Rationale: Prevents battery drain during parking and supports StR-BODY-PWR-001.
ASIL: QM
Source: StR-BODY-PWR-001
Verification: Test - bench power measurement; HIL network-management test; vehicle quiescent-current test
Linked Scenarios: SCN-BODY-SYS-002, SCN-BODY-SYS-005
Status: Draft
```

```text
ID: REQ-BODY-SYS-003
Title: Wake response and function restoration
Requirement: On a valid wake event (door handle, key fob, wake frame, ignition, charging), each body ECU shall be ready to accept and execute network commands within 100 ms (illustrative) and shall restore its last valid non-volatile configuration before the first actuation.
Rationale: The driver expects immediate response after unlocking or opening a door; supports StR-BODY-PWR-001 and StR-BODY-PWR-003.
ASIL: QM
Source: StR-BODY-PWR-001, StR-BODY-PWR-003
Verification: Test - HIL wake-source matrix and response-time measurement; vehicle test
Linked Scenarios: SCN-BODY-SYS-003
Status: Draft
```

```text
ID: REQ-BODY-SYS-004
Title: Selective wake and partial networking
Requirement: Body ECUs supporting CAN partial networking shall remain in sleep until a wake-up frame matching the ECU's configured wake-up filter is received, and shall ignore non-matching bus traffic without waking the application.
Rationale: Avoids unnecessary wake-ups and quiescent current draw (StR-BODY-PWR-001); partial networking is a standard AUTOSAR Classic Platform mechanism.
ASIL: QM
Source: StR-BODY-PWR-001
Verification: Test - HIL partial-networking wake and false-wake test with bus-disturbance injection
Linked Scenarios: SCN-BODY-SYS-004
Status: Draft
```

```text
ID: REQ-BODY-SYS-005
Title: Quiescent current budget
Requirement: With the vehicle parked and all body ECUs in sleep, each body ECU shall draw no more than its allocated quiescent-current budget (illustrative: 100 uA per ECU at 12 V and 23 degC) and the body-domain total shall not exceed 50 mA (illustrative), measured after a 30 min (illustrative) settling period.
Rationale: Prevents battery drain over long parking periods (StR-BODY-PWR-001); values are an engineering assumption until the vehicle power budget is fixed.
ASIL: QM
Source: StR-BODY-PWR-001
Verification: Test - bench current measurement; vehicle quiescent-current soak test; Analysis - power budget review
Linked Scenarios: SCN-BODY-SYS-005
Status: Draft
```

```text
ID: REQ-BODY-SYS-006
Title: Operating supply voltage range
Requirement: Body ECUs with a 12 V nominal supply shall operate without malfunction across 9 V to 16 V (ISO 16750-2:2023 Table 3, code C) at all specified operating temperatures and shall provide functional status class A during active operating modes within that range.
Rationale: Ensures body functions remain available across realistic battery and alternator voltages (StR-BODY-PWR-002); ISO 16750-2:2023 clause 4.2 defines the DC supply voltage test and Table 3 lists supply-voltage codes.
ASIL: QM
Source: StR-BODY-PWR-002; ISO 16750-2:2023, 4.2, Table 3
Verification: Test - ISO 16750-2 DC supply-voltage test in a climatic chamber; bench functional test
Linked Scenarios: SCN-BODY-SYS-006
Status: Draft
```

```text
ID: REQ-BODY-SYS-007
Title: Reset behaviour at voltage drop
Requirement: Each body ECU shall implement a defined reset behaviour during supply-voltage drops and interruptions per ISO 16750-2:2023 clause 4.6.2, shall not cause unintended lock, unlock, window, seat, wiper or lighting actuation on reset, and shall re-establish normal operation after supply recovery.
Rationale: Unintended actuation during brown-out is a safety and quality concern (StR-BODY-PWR-002).
ASIL: QM
Source: StR-BODY-PWR-002; ISO 16750-2:2023, 4.6.2
Verification: Test - ISO 16750-2 voltage-drop and reset test with actuator monitoring; HIL fault injection
Linked Scenarios: SCN-BODY-SYS-007
Status: Draft
```

```text
ID: REQ-BODY-SYS-008
Title: Starting profile and cold-crank behaviour
Requirement: During the ISO 16750-2:2023 starting profile (clause 4.6.3), each body ECU shall keep outputs in a defined safe state, shall not lose stored configuration or DTCs, and shall resume normal operation within 500 ms (illustrative) after supply returns to the normal range.
Rationale: Cold-crank voltage dips must not corrupt body ECUs or leave actuators in an undefined state (StR-BODY-PWR-002).
ASIL: QM
Source: StR-BODY-PWR-002; ISO 16750-2:2023, 4.6.3
Verification: Test - ISO 16750-2 starting-profile test; HIL crank-recovery test
Linked Scenarios: SCN-BODY-SYS-008
Status: Draft
```

```text
ID: REQ-BODY-SYS-009
Title: Overvoltage, load-dump and reverse-polarity immunity
Requirement: Body ECUs shall withstand load dump (ISO 16750-2:2023 clause 4.6.4), long-term and transient overvoltage (clause 4.3) and reverse polarity (clause 4.7) without permanent damage and shall meet the functional-status class agreed in the ECU technical specification.
Rationale: Supply transients and miswiring occur in service; ISO 16750-2 defines the test pulses and requirements for 12 V systems (StR-BODY-PWR-002).
ASIL: QM
Source: StR-BODY-PWR-002; ISO 16750-2:2023, 4.3, 4.6.4, 4.7
Verification: Test - ISO 16750-2 load-dump, overvoltage and reverse-polarity tests; Analysis - protection-circuit review
Linked Scenarios: SCN-BODY-SYS-009
Status: Draft
```

```text
ID: REQ-BODY-SYS-010
Title: EMC immunity and emissions
Requirement: Body ECUs shall meet the vehicle-level EMC type-approval requirements of UN Regulation No. 10 and shall neither emit disturbances above the applicable limits nor change safety-related output states spuriously when exposed to radiated or conducted disturbances during bench and vehicle EMC testing.
Rationale: UN R10 covers immunity of functions related to vehicle control, driver/passenger protection and data-bus functionality; body ECUs must not cause or suffer EMC-induced malfunction (StR-BODY-PWR-002, StR-BODY-EXT-002).
ASIL: QM
Source: StR-BODY-PWR-002; UN Regulation No. 10 (07 series)
Verification: Test - EMC chamber immunity and emission test against UN R10; vehicle UN R10 test
Linked Scenarios: SCN-BODY-SYS-010
Status: Draft
```

```text
ID: REQ-BODY-SYS-011
Title: Operating temperature range
Requirement: Each body ECU shall operate across the ISO 16750-4:2023 temperature code agreed in its technical specification; as a minimum, passenger-compartment ECUs shall meet code C (-40 degC to +65 degC) and exterior-mounted ECUs shall meet code E (-40 degC to +75 degC) (illustrative), including any applicable hot-soak temperature increase.
Rationale: Body ECUs are mounted in different thermal environments; ISO 16750-4:2023 Table 1 defines operating temperature codes and Table 2 defines hot-soak increments (StR-BODY-PWR-002).
ASIL: QM
Source: StR-BODY-PWR-002; ISO 16750-4:2023, clause 4, Tables 1-2
Verification: Test - climatic-chamber low/high-temperature and temperature-step tests per ISO 16750-4
Linked Scenarios: SCN-BODY-SYS-011
Status: Draft
```

```text
ID: REQ-BODY-SYS-012
Title: UDS service support
Requirement: Each body ECU shall support the ISO 14229-1 Unified Diagnostic Services applicable to its variant - at minimum DiagnosticSessionControl (0x10), ECUReset (0x11), ClearDiagnosticInformation (0x14), ReadDTCInformation (0x19), ReadDataByIdentifier (0x22), CommunicationControl (0x28) where applicable, WriteDataByIdentifier (0x2E) where configuration is writable, RoutineControl (0x31) and TesterPresent (0x3E) - and shall return a negative response code for unsupported services or identifiers.
Rationale: Service diagnostics, variant coding and end-of-line test depend on UDS (StR-BODY-PWR-004; ISO 14229-1:2026).
ASIL: QM
Source: StR-BODY-PWR-004; ISO 14229-1:2026
Verification: Test - UDS diagnostic conformance test with a diagnostic tester; Inspection - diagnostic specification review
Linked Scenarios: SCN-BODY-SYS-012
Status: Draft
```

```text
ID: REQ-BODY-SYS-013
Title: DTC storage, snapshot and healing
Requirement: Each body ECU shall store diagnostic trouble codes with ISO 14229-1 DTC status information, freeze-frame/snapshot data and extended data for each monitored fault, shall support ClearDiagnosticInformation (0x14), and shall age or heal DTCs only after the configured number of fault-free operation cycles (illustrative: 40 warm-up cycles).
Rationale: Reproducible fault diagnosis and service depend on complete DTC records (StR-BODY-PWR-004).
ASIL: QM
Source: StR-BODY-PWR-004; ISO 14229-1:2026
Verification: Test - fault-injection diagnostic test for set, snapshot, clear, aging and healing
Linked Scenarios: SCN-BODY-SYS-013
Status: Draft
```

```text
ID: REQ-BODY-SYS-014
Title: Diagnostic access control and actuator override
Requirement: Each body ECU shall require SecurityAccess (0x27) or Authentication (0x29) before accepting diagnostic writes or routines that change configuration, coding or protected data or that actuate outputs, and shall reject actuator-control requests while vehicle speed exceeds 5 km/h (illustrative) except in manufacturer-approved test modes.
Rationale: Diagnostic services are an externally reachable attack surface and must not permit unsafe actuation in motion (StR-BODY-ACCESS-005, StR-BODY-PWR-004; ISO/SAE 21434:2021).
ASIL: QM
Source: StR-BODY-ACCESS-005; ISO 14229-1:2026; ISO/SAE 21434:2021
Verification: Test - diagnostic security and negative-response test; penetration test
Linked Scenarios: SCN-BODY-SYS-014
Status: Draft
```

```text
ID: REQ-BODY-SYS-015
Title: Diagnostic timing and session behaviour
Requirement: Each body ECU shall respond to diagnostic requests within P2Server = 50 ms where the response is immediately available, otherwise within P2*Server = 5000 ms with response pending (0x78), and shall keep a non-default diagnostic session alive only while TesterPresent is received within S3Server = 5 s (default values of ISO 14229-2:2021).
Rationale: Interoperable diagnostic timing across body ECUs and testers (StR-BODY-PWR-004).
ASIL: QM
Source: StR-BODY-PWR-004; ISO 14229-2:2021
Verification: Test - diagnostic timing measurement; HIL tester-timeout test
Linked Scenarios: SCN-BODY-SYS-015
Status: Draft
```

```text
ID: REQ-BODY-SYS-016
Title: Cybersecurity risk management for body ECUs
Requirement: Each body ECU with external communication interfaces (RF/keyless receiver, BLE, digital key, telematics, diagnostics, OTA) shall have a threat analysis and risk assessment per ISO/SAE 21434:2021 and shall implement the resulting security controls in line with UN Regulation No. 155.
Rationale: ISO/SAE 21434 defines cybersecurity engineering requirements across the lifecycle; UN R155 requires a cybersecurity management system and applies to vehicles with at least one ECU (StR-BODY-ACCESS-005).
ASIL: QM
Source: StR-BODY-ACCESS-005; ISO/SAE 21434:2021; UN Regulation No. 155
Verification: Analysis - TARA and security-requirements review; Test - penetration test; Inspection - CSMS process audit evidence
Linked Scenarios: SCN-BODY-SYS-016
Status: Draft
```

```text
ID: REQ-BODY-SYS-017
Title: Authentication of external body commands
Requirement: The access controller shall authenticate and verify the freshness of every lock, unlock, opening, start-authorization or lighting command received from key fobs, digital keys or remote services before execution, shall reject replayed or invalid messages, and shall rate-limit repeated failed authentication attempts.
Rationale: Prevents unauthorized vehicle access and relay/replay attacks (StR-BODY-ACCESS-002, StR-BODY-ACCESS-005); UN R116 requires rolling codes or a minimum scan time for remote-control devices and addresses digital keys.
ASIL: QM
Source: StR-BODY-ACCESS-002; StR-BODY-ACCESS-005; UN Regulation No. 116; ISO/SAE 21434:2021
Verification: Test - replay, jamming, relay and fuzzing tests on bench and vehicle; Analysis - protocol security review
Linked Scenarios: SCN-BODY-SYS-017
Status: Draft
```

```text
ID: REQ-BODY-SYS-018
Title: Secure boot, debug protection and key storage
Requirement: Each body ECU shall verify the integrity and authenticity of its software during boot and before software-update activation, shall disable or protect debug and programming interfaces in series production, and shall store cryptographic keys in hardware-protected storage that cannot be read out through diagnostic or debug interfaces.
Rationale: Protects against tampering and key extraction (StR-BODY-ACCESS-005); mitigation expected by ISO/SAE 21434:2021 and UN R155.
ASIL: QM
Source: StR-BODY-ACCESS-005; ISO/SAE 21434:2021; UN Regulation No. 155
Verification: Test - secure-boot tamper test, debug-port access test and key-extraction attempt; Inspection - production provisioning audit
Linked Scenarios: SCN-BODY-SYS-018
Status: Draft
```

```text
ID: REQ-BODY-SYS-019
Title: Key lifecycle and revocation
Requirement: The access system shall support pairing, revocation and replacement of key fobs and digital keys (including shared digital keys) through authenticated provisioning, shall remove revoked keys from the authorized key list within 5 s (illustrative) of completing the revocation routine, and shall record revocation events in a tamper-evident log.
Rationale: Lost or stolen keys must be revocable; UN R116 addresses digital keys and ISO/SAE 21434 requires key lifecycle management (StR-BODY-ACCESS-005).
ASIL: QM
Source: StR-BODY-ACCESS-005; UN Regulation No. 116 (Annex 11); ISO/SAE 21434:2021
Verification: Test - key pairing and revocation functional test; penetration test; Analysis - key-management procedure review
Linked Scenarios: SCN-BODY-SYS-019
Status: Draft
```

```text
ID: REQ-BODY-SYS-020
Title: Signal timeout and invalid-value handling
Requirement: Each body ECU shall monitor the reception timing and validity of every received signal identified as safety- or function-relevant in its interface specification, shall substitute the defined safe default when a signal is missing or invalid for longer than its configured timeout (default 200 ms, illustrative), and shall set a DTC if the condition persists.
Rationale: Network loss must lead to deterministic degradation rather than stale or undefined behaviour (StR-BODY-PWR-003).
ASIL: QM
Source: StR-BODY-PWR-003; interface specifications
Verification: Test - HIL signal-timeout and invalid-value fault injection
Linked Scenarios: SCN-BODY-SYS-020
Status: Draft
```

```text
ID: REQ-BODY-SYS-021
Title: End-to-end protection of safety-related body signals
Requirement: Every body signal allocated to a safety requirement (ASIL A to D) shall be protected end-to-end using an AUTOSAR E2E profile with CRC, sequence counter and data-ID, and the receiver shall evaluate the E2E check status on every reception and execute the defined fault reaction on failure.
Rationale: AUTOSAR E2E mechanisms detect communication faults on non-safety-related buses for safety-related data up to ASIL D; ISO 26262-6:2018 requires adequate communication protection.
ASIL: B (baseline; inherits the ASIL of the protected signal, up to D)
Source: StR-BODY-WIN-001; StR-BODY-SEAT-003; ISO 26262-6:2018; AUTOSAR E2E Protocol Specification R25-11
Verification: Test - HIL E2E fault injection (CRC, counter, data-ID, repetition, delay); Analysis - E2E configuration review
Linked Scenarios: SCN-BODY-SYS-021
Status: Draft
```

```text
ID: REQ-BODY-SYS-022
Title: Bus-off and network degradation recovery
Requirement: Each body ECU shall detect CAN bus-off, place affected functions in a safe output state, attempt bus-off recovery per the AUTOSAR CAN State Manager strategy (fast recovery then slow recovery) and set a DTC after the configured recovery retries are exhausted, without causing unintended actuator motion during recovery.
Rationale: Bus-off is a foreseeable network fault; AUTOSAR CanSM defines the CAN network state machine and bus-off recovery (StR-BODY-PWR-003).
ASIL: QM
Source: StR-BODY-PWR-003; AUTOSAR CP Specification of CAN State Manager
Verification: Test - HIL bus-off and open/short bus fault injection; vehicle network fault test
Linked Scenarios: SCN-BODY-SYS-022
Status: Draft
```

```text
ID: REQ-BODY-SYS-023
Title: Network management and coordinated sleep
Requirement: Body ECUs on CAN shall use AUTOSAR CAN NM-compatible network management so that no node keeps the bus awake without an active network request, and shall release the network within 500 ms (illustrative) after the last local network request is withdrawn.
Rationale: Coordinated sleep prevents battery drain caused by an orphan node (StR-BODY-PWR-001; AUTOSAR Classic Platform).
ASIL: QM
Source: StR-BODY-PWR-001; AUTOSAR Classic Platform
Verification: Test - HIL network-management state-machine and quiescent-current test; vehicle sleep test
Linked Scenarios: SCN-BODY-SYS-023
Status: Draft
```

```text
ID: REQ-BODY-SYS-024
Title: HARA and ASIL allocation for body functions
Requirement: Every body function shall have an item definition and a hazard analysis and risk assessment per ISO 26262-3:2018; each safety goal shall receive an ASIL (A, B, C or D), and every body requirement shall carry the ASIL of its allocated safety goal or QM with a documented rationale.
Rationale: Process requirement; ISO 26262-3:2018 defines the concept phase including HARA and ASIL determination (StR-BODY-DOOR-001, StR-BODY-WIN-001).
ASIL: QM
Source: StR-BODY-ACCESS-002; StR-BODY-WIN-001; ISO 26262-3:2018; ISO 26262-9:2018
Verification: Inspection - HARA and ASIL allocation matrix review; Analysis - safety-case review
Linked Scenarios: SCN-BODY-SYS-024
Status: Draft
```

```text
ID: REQ-BODY-SYS-025
Title: ASIL decomposition rules
Requirement: An ASIL-tagged body safety requirement may be decomposed only into the redundant requirements permitted by ISO 26262-9:2018 clause 5 (for example, ASIL D -> ASIL B(D) + ASIL B(D), or ASIL D -> ASIL C(D) + ASIL A(D)), the decomposed elements shall be sufficiently independent, and the original ASIL shall remain visible in parentheses.
Rationale: ISO 26262-9:2018 permits ASIL tailoring only with sufficient independence and the defined schemas; decomposition does not lower hardware architectural metric targets.
ASIL: QM (process requirement; decomposed elements inherit their assigned ASIL)
Source: StR-BODY-WIN-001; ISO 26262-9:2018, clause 5
Verification: Inspection - safety architecture and independence analysis review; Analysis - dependent failure analysis
Linked Scenarios: SCN-BODY-SYS-025
Status: Draft
```

```text
ID: REQ-BODY-SYS-026
Title: Freedom from interference in mixed-criticality body ECUs
Requirement: Body ECUs that host both safety-related and QM software shall implement partitioning (memory, timing and communication protection) so that QM software cannot corrupt or starve safety-related software, and shall demonstrate freedom from interference per ISO 26262-6:2018 and ISO 26262-9:2018.
Rationale: ISO 26262-6:2018 Annex D and ISO 26262-9:2018 address freedom from interference between software elements of different ASIL.
ASIL: B (baseline; inherits the highest coexisting ASIL, up to D)
Source: StR-BODY-WIN-001; StR-BODY-SEAT-003; ISO 26262-6:2018; ISO 26262-9:2018
Verification: Analysis - freedom-from-interference and dependent failure analysis; Test - resource-starvation and memory-corruption fault injection
Linked Scenarios: SCN-BODY-SYS-026
Status: Draft
```

```text
ID: REQ-BODY-SYS-027
Title: Safe state on detected body actuator fault
Requirement: When a body ECU detects a fault that could cause unintended motion of a window, sunroof, seat, mirror, door or wiper or unintended unlocking, it shall transition the affected actuator output to its defined safe state within 100 ms (illustrative), inhibit further motion in the unsafe direction, and set a DTC.
Rationale: Fault reaction and safe state are required by the ISO 26262-3 functional safety concept; anti-pinch and unintended-motion hazards drive StR-BODY-WIN-001 and StR-BODY-SEAT-003.
ASIL: B (baseline; function-specific ASIL applies)
Source: StR-BODY-WIN-001; StR-BODY-SEAT-003; ISO 26262-3:2018
Verification: Test - HIL actuator-fault and sensor-fault injection; vehicle fault test
Linked Scenarios: SCN-BODY-SYS-027
Status: Draft
```

```text
ID: REQ-BODY-SYS-028
Title: Telltale and driver notification management
Requirement: Body ECUs shall drive telltales and indicators only in the states defined by UN Regulation No. 121 and UN Regulation No. 48, shall perform a telltale lamp-check at power-on where required, and shall arbitrate competing body warnings by priority (safety-related, then regulatory, then comfort) without masking a required telltale.
Rationale: Telltales must communicate status and failures unambiguously; UN R121 identifies controls, tell-tales and indicators, and UN R48 defines lighting tell-tale conditions (StR-BODY-EXT-003, StR-BODY-DOOR-002).
ASIL: QM
Source: StR-BODY-EXT-003; UN Regulation No. 121; UN Regulation No. 48
Verification: Test - HIL telltale matrix test; vehicle visual inspection; Analysis - telltale priority table review
Linked Scenarios: SCN-BODY-SYS-028
Status: Draft
```

```text
ID: REQ-BODY-SYS-029
Title: Variant coding and configuration integrity
Requirement: Each body ECU shall store its variant coding and calibration in non-volatile memory protected by a checksum, shall accept coding writes only through an authenticated diagnostic session, shall fall back to a safe default coding when the stored coding is invalid or missing, and shall expose the coding and software version via ReadDataByIdentifier (0x22).
Rationale: Variant coding selects legal and functional behaviour; ISO 14229-1 defines ReadDataByIdentifier and WriteDataByIdentifier, and ISO 26262-6:2018 covers configurable software (StR-BODY-PWR-004).
ASIL: QM
Source: StR-BODY-PWR-004; ISO 14229-1:2026; ISO 26262-6:2018
Verification: Test - coding read/write, corrupted-coding and default-fallback test; Inspection - coding specification review
Linked Scenarios: SCN-BODY-SYS-029
Status: Draft
```

```text
ID: REQ-BODY-SYS-030
Title: OTA software update coordination
Requirement: Each body ECU shall participate in software updates only when the vehicle is in a safe standstill state and the supply voltage is sufficient, shall verify update-package authenticity and integrity before activation, shall keep safety-related outputs in their safe state during programming, shall support rollback or fail-safe recovery if activation fails, and shall report its installed software version after the update.
Rationale: UN R156 requires a software update management system that protects vehicle safety and security; ISO 24089:2023 specifies software update engineering requirements (StR-BODY-PWR-005).
ASIL: QM
Source: StR-BODY-PWR-005; UN Regulation No. 156; ISO 24089:2023
Verification: Test - HIL OTA update test including power loss, corrupted package and rollback; vehicle OTA test
Linked Scenarios: SCN-BODY-SYS-030
Status: Draft
```

## Function-specific requirement blocks

Function-specific requirement IDs are **not** redefined here. Each block is owned by the linked function page (or deep
dive) and must be read there; this catalogue only indexes the blocks declared in the playbook. Scenario blocks are
listed for cross-reference. Deep-dive requirement IDs live under [`../deep-dives/`](../deep-dives/).

| Block | Owner page (authoritative text) | Requirement IDs | Scenario IDs | Status in this catalogue |
|---|---|---|---|---|
| Exterior lighting | [../03-functions/exterior-lighting.md](../03-functions/exterior-lighting.md) | `REQ-BODY-EXT-011` to `REQ-BODY-EXT-030` | `SCN-BODY-EXT-011` to `SCN-BODY-EXT-020` | Defined in function page (canonical `REQ-BODY-EXT-011` listed below) |
| Interior lighting | [../03-functions/interior-lighting.md](../03-functions/interior-lighting.md) | `REQ-BODY-INT-001` to `REQ-BODY-INT-010` | `SCN-BODY-INT-001` to `SCN-BODY-INT-005` | Defined in function page |
| Door control | [../03-functions/door-control.md](../03-functions/door-control.md) | `REQ-BODY-DOOR-001` to `REQ-BODY-DOOR-010` | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010` | Defined in function page |
| Window control | [../03-functions/window-control.md](../03-functions/window-control.md) | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` | Defined in function page |
| Mirror control | [../03-functions/mirror-control.md](../03-functions/mirror-control.md) | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` | Defined in function page |
| Seat and comfort | [../03-functions/seat-comfort.md](../03-functions/seat-comfort.md) | `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-010` | `SCN-BODY-SEAT-001` to `SCN-BODY-SEAT-005` | Defined in function page |
| Climate control | [../03-functions/climate-control.md](../03-functions/climate-control.md) | `REQ-BODY-CLI-001` to `REQ-BODY-CLI-010` | `SCN-BODY-CLI-001` to `SCN-BODY-CLI-005` | Defined in function page |
| Wipers and washers | [../03-functions/wiper-and-washer.md](../03-functions/wiper-and-washer.md) | `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` | `SCN-BODY-WIP-001` to `SCN-BODY-WIP-005` | Defined in function page |
| Access and security | [../03-functions/access-and-security.md](../03-functions/access-and-security.md) | `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`, `REQ-BODY-ACC-001` to `REQ-BODY-ACC-010` | `SCN-BODY-DOOR-021` to `SCN-BODY-DOOR-030`, `SCN-BODY-ACC-001` to `SCN-BODY-ACC-005` | Defined in function page (canonical `REQ-BODY-DOOR-014` listed below) |
| Exterior lighting deep dive | [../deep-dives/](../deep-dives/) | `REQ-BODY-EXT-031` to `REQ-BODY-EXT-045` | `SCN-BODY-EXT-021` to `SCN-BODY-EXT-030` | Defined in deep dive |
| Seat and comfort deep dive | [../deep-dives/](../deep-dives/) | `REQ-BODY-SEAT-011` to `REQ-BODY-SEAT-025` | `SCN-BODY-SEAT-011` to `SCN-BODY-SEAT-020` | Defined in deep dive |
| Door and access deep dive | [../deep-dives/](../deep-dives/) | `REQ-BODY-DOOR-031` to `REQ-BODY-DOOR-045` | `SCN-BODY-DOOR-031` to `SCN-BODY-DOOR-040` | Defined in deep dive |
| Body requirements catalogue (this file) | [requirements-catalogue.md](requirements-catalogue.md) | `REQ-BODY-SYS-001` to `REQ-BODY-SYS-030` and `StR-BODY-*` | Body scenario catalogue: `SCN-BODY-SYS-001` to `SCN-BODY-SYS-030` | Defined here (system-level records above; needs in [stakeholder-needs.md](stakeholder-needs.md)) |

## Canonical example records

These two records are the mandatory `Task.md` examples. They belong to function-page blocks (`REQ-BODY-DOOR-011` to
`REQ-BODY-DOOR-030` and `REQ-BODY-EXT-011` to `REQ-BODY-EXT-030`), so the authoritative definition and any later
refinement live on the owning function page. They are reproduced here unchanged in ID, source, ASIL and scenario links
so that the catalogue, the traceability overview and the function pages agree.

### REQ-BODY-DOOR-014 - Walk-away locking

```text
ID: REQ-BODY-DOOR-014
Title: Walk-away locking
Requirement: The BCM shall lock all doors within 2 seconds (illustrative) after all key fobs leave the interior detection zone and all doors are closed.
Rationale: Prevent accidental lock-in and theft.
ASIL: QM
Source: StR-BODY-ACCESS-003
Verification: HIL test, vehicle test, key-fob range test
Linked Scenarios: SCN-BODY-DOOR-021, SCN-BODY-DOOR-022
Status: Draft
```

- **Owner page:** [access-and-security.md](../03-functions/access-and-security.md) (ID block `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`). The record is owned there and is also required by `Task.md`.
- **Why QM:** walk-away locking is a theft-protection and convenience function; failure does not violate a vehicle safety goal in the HARA. It is a security-relevant function, so the key-fob authentication controls in `REQ-BODY-SYS-017` and `REQ-BODY-SYS-019` apply.
- **Timing note:** the 2 s value is the canonical `Task.md` assumption (illustrative), not a regulatory limit. It must be confirmed by the function page's own timing analysis.
- **Scenario links:** `SCN-BODY-DOOR-021` (normal walk-away locking) and `SCN-BODY-DOOR-022` (boundary/fault, e.g. key fob remaining in cabin or door ajar) are defined in the access-and-security page and indexed in the body scenario catalogue ([`../05-scenarios/README.md`](../05-scenarios/README.md)).
- **Verification:** HIL test, vehicle test, key-fob range test. See [traceability.md](traceability.md#1-walk-away-locking-chain) for the full chain.

### REQ-BODY-EXT-011 - Automatic low-beam activation

```text
ID: REQ-BODY-EXT-011
Title: Automatic low-beam activation
Requirement: When the light switch is in AUTO and the rain/light sensor reports ambient illuminance below the darkness threshold, the BCM shall switch on the low beam within 300 ms (illustrative; within the 2 s UN R48 Annex 13 maximum) and shall switch it off when ambient illuminance exceeds 7000 lux according to UN R48 Annex 13.
Rationale: Automatic lighting improves visibility and matches UN R48 automatic dipped-beam requirements.
ASIL: QM
Source: StR-BODY-EXT-001; UN Regulation No. 48, Annex 13
Verification: HIL test, vehicle test, light-sensor bench test
Linked Scenarios: SCN-BODY-EXT-012
Status: Draft
```

- **Owner page:** [exterior-lighting.md](../03-functions/exterior-lighting.md) (ID block `REQ-BODY-EXT-011` to `REQ-BODY-EXT-030`). The authoritative text lives there; this entry is the canonical index example.
- **Regulatory context:** UN R48 Annex 13 requires dipped-beam headlamps to switch ON within no more than 2 s when ambient illuminance is below 1000 lux, and OFF after more than 5 s but no more than 300 s when ambient illuminance exceeds 7000 lux; between 1000 lux and 7000 lux behaviour is at the manufacturer's discretion. The 300 ms value is an illustrative engineering target inside the 2 s limit.
- **Why QM:** the manual light switch remains available as a fallback and the function is not allocated a safety goal in the baseline HARA (assumption to confirm in HARA); regulatory compliance is still mandatory.
- **Scenario link:** `SCN-BODY-EXT-012` (low-beam activation with automatic light control, including fault injection and recovery) is defined in the exterior-lighting page and indexed in the body scenario catalogue. The central matrix also links `REQ-BODY-EXT-012` (defined in the function page) to this scenario.
- **Verification:** HIL test, vehicle test, light-sensor bench test. See [traceability.md](traceability.md#2-automatic-low-beam-chain) for the full chain.

## Reality cross-check

| Claim in this catalogue | Reality / source | Notes |
|---|---|---|
| 12 V body ECUs must work across 9 V to 16 V and survive load dump, overvoltage, voltage drop and reverse polarity | ISO 16750-2:2023 defines the DC supply test with code C = 9 V to 16 V, cold-crank, load-dump, overvoltage and reverse-polarity tests ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ANSI preview of ISO 16750-2:2023](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+16750-2-2023.pdf)) | The specific code and functional-status class are agreed per ECU; the catalogue uses code C and marks derived timing as illustrative. |
| Body ECUs must work over defined ambient temperature ranges including hot soak | ISO 16750-4:2023 Table 1 lists codes A to X (code C = -40 to +65 degC, code E = -40 to +75 degC) and Table 2 lists hot-soak increments ([ISO 16750-4:2023](https://www.iso.org/standard/77580.html); [SIST preview of ISO 16750-4:2023](https://cdn.standards.iteh.ai/sist-preview/77580/566a2608296348ef944168a85dc51bab/ISO-16750-4-2023.pdf)) | Code selection depends on mounting location; the catalogue values are a baseline. |
| Automatic dipped-beam headlamps must switch on within 2 s below 1000 lux and off between 5 s and 300 s above 7000 lux | UN Regulation No. 48 Annex 13, consolidated 09 series text ([EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE R48 Rev.13 PDF](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf)) | The 300 ms target in `REQ-BODY-EXT-011` is illustrative and stricter than the legal maximum. |
| Power windows and sunroofs need automatic reversal before 100 N closing force | FMVSS No. 118 clause S5 (100 N limit, stop and reverse) ([eCFR 49 CFR 571.118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118)); UN Regulation No. 21 paragraph 5.8 (100 N limit) ([UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf)) | Scope and test rods differ between US and UN requirements; the function page owns the detailed requirement. |
| UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x28, 0x2E, 0x31, 0x3E and default timing are standardised | ISO 14229-1:2026 application layer ([ISO](https://www.iso.org/standard/87962.html)) and ISO 14229-2:2021 session layer ([ISO](https://www.iso.org/standard/77322.html)) | Service identifiers and default P2/P2*/S3 values are summarised in public UDS references, for example the py-uds service documentation ([py-uds](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)). |
| Safety-related communication on non-safety buses needs E2E protection up to ASIL D | AUTOSAR E2E Protocol Specification R25-11 and Requirements on E2E R25-11 ([AUTOSAR PRS E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); [AUTOSAR RS E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_E2E.pdf)) | E2E detects communication faults; the receiver still has to implement the fault reaction. |
| Vehicles need cybersecurity and software-update management systems | UN Regulation No. 155 and UN Regulation No. 156, both in force since 22 January 2021 ([UNECE press](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles); [UN R155 text page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UN R156 text page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)) | ISO/SAE 21434:2021 and ISO 24089:2023 are the corresponding engineering standards ([ISO/SAE 21434](https://www.iso.org/standard/70918.html), [ISO 24089](https://www.iso.org/standard/77796.html)). |
| ASIL decomposition follows fixed schemas and does not lower hardware targets | ISO 26262-9:2018 clause 5 and the permitted ASIL decomposition schemes ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [ISO 26262 package](https://www.iso.org/publication/PUB200262.html)) | Independence and dependent failure analysis are preconditions. |

## Adding or changing requirements in this catalogue

- New cross-cutting requirements must use the next unused `REQ-BODY-SYS-NNN` (currently `001` to `030` are allocated by the playbook, so a new block requires a playbook change).
- Do not assign function-specific IDs (`REQ-BODY-EXT-*`, `REQ-BODY-DOOR-*`, `REQ-BODY-WIN-*`, `REQ-BODY-MIR-*`, `REQ-BODY-SEAT-*`, `REQ-BODY-CLI-*`, `REQ-BODY-WIP-*`, `REQ-BODY-INT-*`, `REQ-BODY-ACC-*`) here; add them to the owning function page or deep dive within its allocated block.
- Every record must keep all nine fields and at least one linked scenario. Update [traceability.md](traceability.md) and the central matrix [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md) in the same change.
- If a requirement is superseded, set `Status: Deprecated` and keep the ID; never reuse or renumber it.

## References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| R1 | ISO 16750-2:2023, Road vehicles - Electrical loads | <https://www.iso.org/standard/76119.html> |
| R2 | ISO 16750-4:2023, Road vehicles - Climatic loads | <https://www.iso.org/standard/77580.html> |
| R3 | ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer | <https://www.iso.org/standard/87962.html> |
| R4 | ISO 14229-2:2021, Unified diagnostic services (UDS) - Part 2: Session layer services | <https://www.iso.org/standard/77322.html> |
| R5 | ISO 26262-1:2018, Functional safety - Vocabulary | <https://www.iso.org/standard/68383.html> |
| R6 | ISO 26262-3:2018, Functional safety - Part 3: Concept phase | <https://www.iso.org/standard/68385.html> |
| R7 | ISO 26262-6:2018, Functional safety - Part 6: Product development at the software level | <https://www.iso.org/standard/68388.html> |
| R8 | ISO 26262-9:2018, Functional safety - Part 9: ASIL-oriented and safety-oriented analyses | <https://www.iso.org/standard/68391.html> |
| R9 | ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering | <https://www.iso.org/standard/70918.html> |
| R10 | ISO 24089:2023, Road vehicles - Software update engineering | <https://www.iso.org/standard/77796.html> |
| R11 | ISO/IEC/IEEE 15288:2023, System life cycle processes | <https://www.iso.org/standard/81702.html> |
| R12 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| R13 | UN Regulation No. 121, identification of controls, tell-tales and indicators | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140> |
| R14 | UN Regulation No. 116, protection against unauthorized use | <https://unece.org/sites/default/files/2023-09/R116r1e.pdf> |
| R15 | UN Regulation No. 10, electromagnetic compatibility | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> |
| R16 | UN Regulation No. 155, cyber security and cyber security management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> |
| R17 | UN Regulation No. 156, software update and software update management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> |
| R18 | AUTOSAR E2E Protocol Specification R25-11 | <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf> |
| R19 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> |
| R20 | AUTOSAR CP Specification of CAN State Manager R26-11 | <https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf> |
