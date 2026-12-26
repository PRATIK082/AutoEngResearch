# SWC-BCM-DIAG: BCM Diagnostic Services Software Component

**SWC ID:** `SWC-BCM-DIAG` | **ECU:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](../README.md) - [BCM architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [ECU catalogue](../../README.md) - Platform [UDS services](../../../book/03-platform/diagnostics/uds-services.md) and [DTC and DEM](../../../book/03-platform/diagnostics/dtc-and-dem.md)

<!-- Template: templates/swc-template.md -->

## 1. Purpose and Responsibilities

`SWC-BCM-DIAG` runs on the Body Control Module (`ECU-BODY-BCM`) and owns the BCM diagnostic behaviour above the AUTOSAR DCM and DEM: diagnostic service coordination, DTC lifecycle configuration, snapshot/freeze-frame data, routine control coordination with the application SWCs and LIN slaves, security checks for protected services together with DCM SecurityAccess (0x27) or Authentication (0x29), diagnostic keep-awake, variant-coding write checks, and software update coordination with the zone controller / update and configuration manager (UCM). It is the BCM counterpart of the platform pages [UDS services](../../../book/03-platform/diagnostics/uds-services.md) and [DTC and DEM](../../../book/03-platform/diagnostics/dtc-and-dem.md).

The SWC explicitly **does not**:

- implement the UDS protocol, session layer or ISO-TP segmentation itself (AUTOSAR DCM, CanTp/LinTp and PduR handle it; ISO 14229-1:2026 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25) and ISO 14229-2:2021 ([ISO](https://www.iso.org/standard/77322.html), accessed 2026-12-25));
- implement event debouncing and DTC memory management itself (AUTOSAR DEM, [AUTOSAR DEM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25);
- own DoIP/CAN routing, gateway translation or tester addressing (owned by `ECU-ZONE-ZCU`/central gateway; ISO 13400-2:2025, [ISO](https://www.iso.org/standard/13400-2), accessed 2026-12-25);
- own the flash bootloader or update package server (zone controller / UCM and OEM backend; UNECE R156, [UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25);
- execute actuator actions directly; routines and actuator tests are executed by the responsible SWC (`SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`) or LIN slave.

**Upstream body requirements and scenarios:** `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015`, `REQ-BODY-SYS-018`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`, with scenarios `SCN-BODY-SYS-012` to `SCN-BODY-SYS-015`, `SCN-BODY-SYS-029`, `SCN-BODY-SYS-030` (see the [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)).

**ASIL note:** diagnostics are QM, security-relevant, and interact with ASIL-tagged actuator motion; the actuator-override inhibit requirement is tagged B (illustrative) pending the body HARA (`REQ-BODY-SYS-024`).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P-UdsReq` | `UdsRequestType` (SID, subfunction, data, addressing) via `IF-BCM-DIAG-001` | DCM via PduR (CAN FD ISO-TP; requests arrive through the zone controller/gateway) | Event | DCM performs protocol checks; this SWC receives service indications and supplies response data |
| `P-SessionSecurity` | `DiagSessionStateType` (session, security level 0x27/0x29, lockout timer) | DCM | Event | Read for every protected service; source of authentication status |
| `P-DemEvent` | `DemEventType` (monitor results from all BCM SWCs and BSW monitors) via `IF-BCM-DIAG-002` | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, Com/Lin monitors | Event | Forwarded to DEM with enable conditions and debounce configuration |
| `P-RoutineStatus` | `RoutineResultType` / `IoControlStatusType` via `IF-BCM-DIAG-003` | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER` | Event | Start/stop acknowledgements, results, override timeouts |
| `P-PowerStatus` | `PowerStatusType` (power mode, filtered KL30 voltage class, transport flag) | `SWC-BCM-PWR` over RTE | Event + 100 ms | Used for voltage preconditions, transport mode and keep-awake |
| `P-VehicleSpeed` | `uint16` km/h and standstill flag | ESP/VCU over CAN FD | 20 ms (illustrative) | Standstill required for actuator control, routines and coding writes |
| `P-UpdateStatus` | `UpdateStatusType` (package available, authenticity result, transfer status, activation request, rollback command) via `IF-BCM-DIAG-005` | Zone controller / UCM over CAN FD / gateway | Event | None of the update transport is owned by BCM |
| `P-DiagTiming` | `uint16` S3/P2 timers, TesterPresent indication | DCM | Event | Session keep-alive and keep-awake release |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P-UdsResp` | `UdsResponseType` (positive response data or negative response code) via `IF-BCM-DIAG-001` | DCM via PduR | Event | NRCs per ISO 14229-1 (for example 0x22 conditionsNotCorrect, 0x33 securityAccessDenied, 0x78 responsePending handled by DCM) |
| `P-DemAction` | `DemActionType` (set/clear event, enable condition, snapshot record request) via `IF-BCM-DIAG-002` | DEM via RTE | Event | Event memory operations coordinated with DCM |
| `P-RoutineReq` | `RoutineCmdType` / `IoControlCmdType` via `IF-BCM-DIAG-003` | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR` | Event | Carries authenticated, standstill- and voltage-checked commands |
| `P-LinDiagReq` | `LinDiagFrameType` via `IF-BCM-DIAG-004` | LIN slaves (lighting driver, RLS, wiper motor control ECU) through LinTp | Event | UDSonLIN (ISO 14229-7); slave timeout -> negative response and DTC |
| `P-KeepAwake` | `bool` diagnostic keep-awake request via `IF-BCM-DIAG-006` | `SWC-BCM-PWR` over RTE | Event, refreshed during active session | Released on S3 timeout or session end |
| `P-UpdateReady` | `UpdateHandshakeType` (ready, accept, reject with reason, rollback request) via `IF-BCM-DIAG-005` | Zone controller / UCM | Event | Accepted only in safe standstill with sufficient voltage (`REQ-BODY-SYS-030`) |
| `P-DiagData` | DIDs, routine results, version and status data via DCM | DCM (0x22 read) | Event | Data content from application SWCs via RTE |

### Interface identifiers owned by this SWC

| Interface ID | Port | Protocol / medium | Counterpart | Content | Cycle / timeout |
|---|---|---|---|---|---|
| `IF-BCM-DIAG-001` | `P-UdsReq`, `P-UdsResp` | UDS over CAN FD via ISO-TP (ISO 15765-2:2024 DoCAN; ISO 14229-1:2026; requests routed through zone controller/gateway; DoIP/Ethernet routing not owned) | Tester <-> BCM (DCM) | 0x10, 0x11, 0x14, 0x19, 0x22, 0x23, 0x27/0x29 (via DCM), 0x2E, 0x2F, 0x31, 0x3E, 0x85; 0x34-0x37 through the UCM path | Event; P2Server 50 ms, P2*Server 5000 ms (`REQ-BODY-SYS-015`) |
| `IF-BCM-DIAG-002` | `P-DemEvent`, `P-DemAction` | AUTOSAR DEM event interface (RTE) | BCM SWCs and BSW monitors <-> DEM | Event set/clear, status, snapshot/freeze-frame and extended data records | Event; snapshot captured at fault confirmation |
| `IF-BCM-DIAG-003` | `P-RoutineReq`, `P-RoutineStatus` | RTE client/server ports | `SWC-BCM-DIAG` <-> application SWCs | Routine start/stop/result, IO control, authentication/session flag | Event; override timeout illustrative 60 s |
| `IF-BCM-DIAG-004` | `P-LinDiagReq` | UDSonLIN diagnostic forwarding (ISO 14229-7) over LinTp | BCM -> LIN slaves | UDS requests/responses to lighting driver, RLS, wiper motor control ECU | Event; slave timeout -> negative response and DTC |
| `IF-BCM-DIAG-005` | `P-UpdateStatus`, `P-UpdateReady` | CAN FD via gateway to zone controller / UCM | Zone controller/UCM <-> BCM | Update readiness, programming session request, package status, rollback request | Event; accepted only at safe standstill with sufficient voltage |
| `IF-BCM-DIAG-006` | `P-KeepAwake` | RTE sender/receiver port | `SWC-BCM-DIAG` -> `SWC-BCM-PWR` | Diagnostic keep-awake request and release | Event, refreshed while session active; released at S3 timeout |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Normal: init complete
    Normal --> Extended: 0x10 extended session
    Extended --> Normal: 0x10 default or S3 timeout
    Extended --> Programming: 0x10 programming after security and preconditions
    Programming --> Extended: 0x10 extended or ECU reset
    Extended --> RoutineActive: 0x31 start or 0x2F IO control after security
    RoutineActive --> Extended: stop routine or override timeout
    Normal --> UpdatePending: update request from UCM at standstill
    Extended --> UpdatePending: update request from UCM at standstill
    UpdatePending --> Programming: preconditions met and session accepted
    UpdatePending --> Normal: abort or precondition failure
    Programming --> Rollback: activation failure or negative response
    Rollback --> Normal: rollback complete
```

- **Init:** diagnostic session is Default; keep-awake is not requested; DEM event configuration is loaded; coding checksum is validated. Invalid coding falls back to safe default coding and records a DTC (`REQ-BODY-SYS-029`).
- **Normal / Extended:** a request to enter extended session is accepted by DCM; while the session is non-default and kept alive by TesterPresent (0x3E) within the S3Server timeout (ISO 14229-2:2021 default 5000 ms, OEM-calibratable), the SWC asserts `P-KeepAwake` so `SWC-BCM-PWR` holds the network (`REQ-BODY-SYS-015`, `REQ-BODY-SYS-023`). On S3 timeout or return to default session, keep-awake is released.
- **Timing:** DCM answers immediately available requests within P2Server = 50 ms; when data is not yet available it sends response pending (0x78) and answers within P2*Server = 5000 ms (`REQ-BODY-SYS-015`). The SWC provides response data to DCM within its task budget so the protocol timing is not exceeded.
- **RoutineActive:** routine control (0x31) or IO control (0x2F) is forwarded to the target SWC only when (a) DCM reports a successful SecurityAccess (0x27) or Authentication (0x29) level, (b) vehicle standstill is confirmed, (c) supply voltage is in the valid diagnostic window and (d) no higher-priority fault blocks the function. The SWC supervises the override with a timeout (illustrative 60 s) and requests restoration of the normal state on stop, timeout, session change or abort.
- **UpdatePending / Programming / Rollback:** update coordination with zone controller/UCM accepts an update only at safe standstill with sufficient voltage; the SWC requests a programming session, keeps outputs in safe state and releases normal actuation, verifies package authenticity/integrity status reported by the UCM before allowing activation, and requests rollback on activation failure or interrupted programming (`REQ-BODY-SYS-030`).
- **Rejected requests:** unauthenticated protected requests return negative response 0x33 (securityAccessDenied); requests with unmet preconditions return 0x22 (conditionsNotCorrect). Repeated security failures are rate-limited/locked out by DCM and reported as security events.
- **No routing:** the SWC never routes DoIP/Ethernet frames or forwards UDS requests to other ECUs other than its own LIN slaves via UDSonLIN (`IF-BCM-DIAG-004`); routing belongs to the zone controller/gateway.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant T as Diagnostic tester via gateway
    participant DCM as Dcm
    participant DIAG as SWC-BCM-DIAG
    participant PWR as SWC-BCM-PWR
    participant SWC as Target SWC - LIGHT, DOOR or WIPER
    participant DEM as Dem
    T->>DCM: UDS 0x31 routine start via IF-BCM-DIAG-001
    DCM->>DIAG: Indication with session and security state
    DIAG->>DIAG: Check authentication, standstill and voltage
    alt Preconditions valid
        DIAG->>SWC: IF-BCM-DIAG-003 routine start
        SWC-->>DIAG: Routine result and status
        DIAG-->>DCM: Positive response with result
        DIAG->>PWR: Hold keep-awake via IF-BCM-DIAG-006
    else Not authenticated
        DIAG-->>DCM: Negative response 0x33 security access denied
        DIAG->>DEM: Security event
    else Vehicle moving or voltage invalid
        DIAG-->>DCM: Negative response 0x22 conditions not correct
        DIAG->>DEM: Rejected request event
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-BCM-DIAG-001` Read DTCs and status data | Tester sends 0x19 ReadDTCInformation or 0x22 ReadDataByIdentifier | DCM forwards request -> SWC returns DTC status, snapshot/freeze-frame and DID data from DEM/SWCs -> response | Tester sees DTCs, status bits and snapshot data |
| `UC-BCM-DIAG-002` Clear DTCs and coding write | Tester sends 0x14 ClearDiagnosticInformation or 0x2E WriteDataByIdentifier (coding) | Check session/security -> validate data and checksum -> forward to DEM/NVM -> positive response or NRC | DTCs cleared / coding written with valid checksum, or rejected safely |
| `UC-BCM-DIAG-003` Secured routine or actuator test | Tester sends 0x31 RoutineControl or 0x2F IO control | Check security, standstill, voltage -> forward to target SWC/LIN slave -> supervise timeout -> report result -> restore normal state | Routine executed and reported, or rejected with correct NRC |
| `UC-BCM-DIAG-004` Software update coordination | Update request from zone controller/UCM | Verify standstill and voltage -> request programming session -> keep outputs safe -> allow activation only with verified package -> request rollback on failure | Update activated or rolled back, BCM remains recoverable |
| `UC-BCM-DIAG-005` Session keep-awake and sleep release | Non-default diagnostic session active; S3 timeout | Hold keep-awake while session active -> release on S3 timeout or return to default -> BCM can sleep | BCM stays awake during session and sleeps after timeout |
| `UC-BCM-DIAG-006` LIN slave diagnostic access | Tester requests diagnostic data or routine for a LIN slave | Forward request via UDSonLIN (`IF-BCM-DIAG-004`) -> collect response or timeout -> respond to tester | Slave response returned or negative response with DTC |

### Use case detail: `UC-BCM-DIAG-003` Secured routine or actuator test

- **Actor(s):** diagnostic tester/service technician; supporting: DCM, target application SWC, `SWC-BCM-PWR`, DEM.
- **Goal:** a technician runs a routine or actuator test (for example lamp test, wiper service routine or lock test) on a stationary vehicle without compromising safety or security.
- **Preconditions:** diagnostic extended session active; SecurityAccess (0x27) or Authentication (0x29) successfully unlocked; vehicle standstill (speed = 0); supply voltage in the valid diagnostic window; no higher-priority fault on the target function.
- **Trigger:** tester sends RoutineControl (0x31) start or InputOutputControlByIdentifier (0x2F).
- **Main Success Scenario:**
  1. DCM forwards the indication to `SWC-BCM-DIAG` with session and security state.
  2. The SWC checks authentication, standstill, voltage, power mode and target availability.
  3. It sends the command to the target SWC over `IF-BCM-DIAG-003` (or to a LIN slave via `IF-BCM-DIAG-004`).
  4. The target SWC executes and returns the result; the SWC forms the positive response through DCM.
  5. On stop, 60 s override timeout (illustrative) or session change, the SWC requests the target SWC to restore its normal state.
- **Alternative Scenarios:**
  - **A1 - Routine requires a precondition that is not met:** reject with NRC 0x22, no actuation.
  - **A2 - Routine to a LIN slave:** forwarded via UDSonLIN; a slave that does not respond produces a negative response and a DTC.
- **Fault Scenarios:**
  - **F1 - No security access:** reject with NRC 0x33, increment failure count, DCM lockout applies; security event recorded.
  - **F2 - Vehicle starts moving during the routine:** abort the routine immediately, request normal state, return negative response; no motion-capable output remains overridden.
  - **F3 - Supply voltage leaves the valid window:** abort, restore normal state, record the event; the routine result reports the abort reason.
- **Postconditions:** success - routine/test completed and result reported, normal function restored; failure - no actuation or safe state restored, NRC returned, event recorded.
- **Linked Requirements and Scenarios:** `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-005`; `SCN-BCM-DIAG-003`; body `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-027`.
- **Notes:** the actuator-override inhibit is tagged ASIL B (illustrative); the UDS protocol timing and response-pending handling remain in DCM.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| `REQ-BCM-DIAG-001` | UDS server service support via DCM | The SWC shall support, through AUTOSAR DCM, the BCM-applicable UDS services: DiagnosticSessionControl (0x10), ECUReset (0x11), ClearDiagnosticInformation (0x14), ReadDTCInformation (0x19), ReadDataByIdentifier (0x22), ReadMemoryByAddress (0x23), SecurityAccess (0x27) / Authentication (0x29), WriteDataByIdentifier (0x2E), InputOutputControlByIdentifier (0x2F), RoutineControl (0x31), TesterPresent (0x3E), ControlDTCSetting (0x85) and CommunicationControl (0x28), plus the 0x34-0x37 transfer services through the UCM update path. | Standardised diagnostics let a single tester tool service every body ECU. | QM | `REQ-BODY-SYS-012`; ISO 14229-1:2026 | UDS conformance test, HIL test, diagnostic integration test | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-003` | Draft |
| `REQ-BCM-DIAG-002` | DTC storage, snapshot, extended data and healing | The SWC shall configure DEM events so that each monitored fault is stored with ISO 14229-1 DTC status information, a snapshot/freeze-frame (battery voltage, vehicle speed, power mode, board temperature, wake reason where available) and extended data, supports ClearDiagnosticInformation (0x14), and allows aging or healing only after the configured healing conditions are met. | Fault memory with context data is essential for service diagnosis and field failure analysis. | QM | `REQ-BODY-SYS-013`; ISO 14229-1:2026; [AUTOSAR DEM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | HIL test, bench test, diagnostic integration test | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-002` | Draft |
| `REQ-BCM-DIAG-003` | Diagnostic session and timing behaviour | The SWC shall supply response data to DCM so that immediately available requests are answered within P2Server = 50 ms, otherwise within P2*Server = 5000 ms with response pending (0x78), and shall keep a non-default session active only while TesterPresent (0x3E) is received within the S3Server timeout (ISO 14229-2:2021 default 5000 ms). | Predictable UDS timing prevents tester timeouts and ensures diagnostic sessions do not hang. | QM | `REQ-BODY-SYS-015`; ISO 14229-2:2021 | HIL timing measurement, diagnostic conformance test | `SCN-BCM-DIAG-003`, `SCN-BCM-DIAG-005`, `SCN-BCM-DIAG-006` | Draft |
| `REQ-BCM-DIAG-004` | Diagnostic access control and security event handling | The SWC shall require a successful SecurityAccess (0x27) or Authentication (0x29) state from DCM before accepting diagnostic writes, coding changes, routines or actuator control, shall reject requests without it with negative response 0x33, and shall report repeated authentication failures as security events. | Diagnostic writes and actuator tests can change vehicle behaviour and are an attacker-reachable path. | QM (security-relevant) | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-018`; ISO/SAE 21434:2021; ISO 14229-1:2026 | Security negative test, HIL test, diagnostic integration test | `SCN-BCM-DIAG-002`, `SCN-BCM-DIAG-003` | Draft |
| `REQ-BCM-DIAG-005` | Routine and actuator-override coordination with safe abort | The SWC shall forward routine (0x31) and IO-control (0x2F) requests to the responsible SWC or LIN slave only at vehicle standstill, valid supply voltage and authenticated session, shall supervise each override with a timeout (illustrative 60 s), shall abort the override and request the normal state on vehicle movement, voltage loss, session change or abort request, and shall return the correct negative response code. | Actuator tests must never cause unintended motion while driving or under unsafe supply conditions. | B (illustrative; confirm HARA) | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-027`; ISO 14229-1:2026 | HIL test, fault-injection test, security negative test | `SCN-BCM-DIAG-003` | Draft |
| `REQ-BCM-DIAG-006` | Software update coordination with zone controller and UCM | The SWC shall accept an update request only in a safe standstill state with sufficient supply voltage, shall keep BCM outputs in their safe state during programming, shall allow activation only after the zone controller/UCM reports verified package authenticity and integrity, and shall request rollback when activation fails or is interrupted. | Software updates must be authenticated, power-safe and reversible to meet UNECE R156 and ISO 24089 expectations. | QM | `REQ-BODY-SYS-030`; UNECE R156; ISO 24089:2023 | HIL OTA test, power-loss fault injection, rollback test | `SCN-BCM-DIAG-004` | Draft |
| `REQ-BCM-DIAG-007` | DTC debounce, enable conditions and communication-fault events | The SWC shall configure DEM monitor debounce and enable conditions (for example suppress secondary undervoltage-induced DTCs during LOW_VOLTAGE) and shall store DTCs for communication faults: missing frames/timeouts, E2E check failures and CAN bus-off after the configured recovery retries are exhausted. | Debounce and enable conditions avoid nuisance DTCs while ensuring real communication faults are recorded. | QM | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-022` | HIL fault-injection test, bench test | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-006` | Draft |
| `REQ-BCM-DIAG-008` | Diagnostic keep-awake and network release | While a non-default diagnostic session is active, the SWC shall assert the keep-awake request to `SWC-BCM-PWR` and refresh it on TesterPresent; on S3 timeout, return to default session or session abort it shall release the request so that the BCM can sleep and the network can be released. | A diagnostic session must not be cut off by sleep, but an abandoned session must not drain the battery. | QM | `REQ-BODY-SYS-015`; `REQ-BODY-SYS-023` | HIL timing test, bench test, vehicle sleep test | `SCN-BCM-DIAG-005` | Draft |
| `REQ-BCM-DIAG-009` | Variant coding write protection and fallback | The SWC shall accept WriteDataByIdentifier (0x2E) coding writes only in an authenticated extended session at standstill, shall validate data range and checksum before committing to NVM, and at startup shall verify the stored coding checksum, fall back to safe default coding on failure and report the fault. | Incorrect or corrupted coding can disable body functions or produce unsafe actuation. | QM | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-029` | HIL test, diagnostic integration test, NVM corruption fault injection | `SCN-BCM-DIAG-002` | Draft |

### Scenarios

#### SCN-BCM-DIAG-001 - Read DTCs with snapshot after a lamp and sensor fault

- **Preconditions:** Vehicle has been driven with an RLS LIN timeout and an exterior lamp open-load fault; DTCs are stored in DEM with snapshot data; ignition in RUN or ACC; tester connected through the zone controller/gateway.
- **Trigger:** Tester sends ReadDTCInformation (0x19) subfunctions for DTC count, DTC by status mask and snapshot data; then 0x22 for BCM status DIDs.
- **Expected Behavior:** DCM returns the DTC list with status bits (test failed, confirmed, etc.); snapshot records include battery voltage, vehicle speed, power mode and board temperature where available; 0x22 reads return BCM status data; responses meet P2Server 50 ms for immediately available data. Given/When/Then: given stored faults, when the tester reads 0x19, then the DTCs and snapshot data are returned with correct status.
- **Fault Injection:** Request snapshot for a DTC without stored snapshot (DEM returns no data, handled gracefully); request an unsupported DID (NRC 0x31 requestOutOfRange).
- **Recovery:** Not applicable; no state is changed by read services.
- **Linked Requirements:** `REQ-BCM-DIAG-001`, `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-007`; body `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013`.

#### SCN-BCM-DIAG-002 - Clear DTCs, healing and coding write with checksum fallback

- **Preconditions:** Stored DTCs present, diagnostic extended session active, SecurityAccess (0x27) or Authentication (0x29) unlocked, vehicle standstill, supply voltage valid, NVM operational.
- **Trigger:** Tester sends ClearDiagnosticInformation (0x14) and a coding write (0x2E) for a body variant parameter; later, NVM is corrupted in a fault-injection run.
- **Expected Behavior:** 0x14 clears the cleared DTCs and resets their status bits, with permanent DTC rules respected; 0x2E writes the coding only after range/checksum validation and confirms with a positive response; if the NVM coding checksum is invalid at startup, the SWC falls back to safe default coding, reports a DTC and inhibits functions that depend on the missing coding. Given/When/Then: given an authenticated standstill request, when 0x2E is valid, then the coding is stored and acknowledged; given corrupt NVM, then safe default coding is used.
- **Fault Injection:** Coding write without security access (NRC 0x33); out-of-range coding value (NRC 0x31/0x33 as applicable); power loss during NVM write; corrupted NVM checksum at boot.
- **Recovery:** Failed writes leave the previous valid coding intact; interrupted writes are recovered by checksum verification at boot (previous valid block or safe default); the tester can recode after restoring valid conditions.
- **Linked Requirements:** `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-009`; body `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-029`, `SCN-BODY-SYS-029`.

#### SCN-BCM-DIAG-003 - Secured routine control and actuator override rejected or aborted

- **Preconditions:** Diagnostic extended session active; in run 1 no security access is unlocked; in run 2 security is unlocked and the vehicle starts moving or the supply voltage drops below the valid window during the routine.
- **Trigger:** Tester sends RoutineControl (0x31) lamp test or wiper service routine, or IO control (0x2F) on a washer pump or door lock.
- **Expected Behavior:** Without security access the request is rejected with NRC 0x33 and no actuation occurs; with security access at standstill and valid voltage the target SWC executes the routine and reports the result; if the vehicle starts moving or the voltage becomes invalid, the SWC aborts the routine immediately, requests the target SWC to restore normal state, returns a negative response and stores the event. Given/When/Then: given no security access, when the routine is requested, then NRC 0x33 is returned; given the vehicle moves during the routine, then the routine aborts and outputs return to normal.
- **Fault Injection:** Request without security; vehicle speed > 0; supply voltage below 9 V; LIN slave no response; routine stop request received after timeout.
- **Recovery:** After the abort the target SWC restores the normal function; the tester can restart the routine only when all preconditions hold again; a LIN slave that did not respond is reported with a DTC and the next diagnostic request can retry.
- **Linked Requirements:** `REQ-BCM-DIAG-001`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-005`; body `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-027`, `SCN-BODY-SYS-014`.

#### SCN-BCM-DIAG-004 - Software update coordination, power loss and rollback

- **Preconditions:** Vehicle parked, safe standstill, supply voltage sufficient (for example above 12 V or on a stable charger, OEM-defined), BCM connected to zone controller/UCM over CAN FD, update package available.
- **Trigger:** Zone controller/UCM requests update readiness and a programming session via `IF-BCM-DIAG-005`.
- **Expected Behavior:** `SWC-BCM-DIAG` reports readiness only at standstill with sufficient voltage; BCM outputs stay in safe state and normal actuation is suspended; activation is allowed only after the UCM reports verified package authenticity and integrity; software version identifiers are readable after activation; if activation fails or power is lost during programming, the SWC requests rollback and the BCM stays recoverable. Given/When/Then: given a safe standstill and valid package, when the update is coordinated, then the BCM enters programming, activates and reports the new version; given an interruption, then rollback is requested and the BCM remains operational.
- **Fault Injection:** Update request while vehicle moves (rejected); voltage drop below the valid window (update deferred); corrupted package signature (activation refused); power loss during programming or activation; negative rollback response from UCM.
- **Recovery:** On precondition failure the update is aborted with a reason and normal operation continues; on activation failure or power loss, rollback restores the previous valid software and the BCM reboots into the previous version; a failed rollback raises a DTC and keeps outputs safe.
- **Linked Requirements:** `REQ-BCM-DIAG-006`; body `REQ-BODY-SYS-030`, `SCN-BODY-SYS-030`; UNECE R156.

#### SCN-BCM-DIAG-005 - Session timeout, keep-awake and return to sleep

- **Preconditions:** Vehicle parked in ACC with no other local network request, BCM awake, tester has entered extended diagnostic session and sends TesterPresent periodically.
- **Trigger:** Tester keeps the session alive for a period, then stops sending TesterPresent.
- **Expected Behavior:** While the session is active, `SWC-BCM-DIAG` asserts `P-KeepAwake` and the BCM stays awake and holds the network; after the S3Server timeout (ISO 14229-2:2021 default 5000 ms, OEM-calibratable) expires without TesterPresent, DCM returns to the default session, `SWC-BCM-DIAG` releases the keep-awake request and `SWC-BCM-PWR` can release the network and enter sleep. Given/When/Then: given an active session, when TesterPresent stops, then after the S3 timeout the BCM releases the network and sleeps.
- **Fault Injection:** TesterPresent delayed beyond the S3 timeout (session drops); session changed to default by 0x10; bus-off during the session; another local request (alarm, charging) keeps the network alive.
- **Recovery:** The tester can re-enter the extended session at any time; if another local request is active the BCM stays awake even after the diagnostic session ends; sleep entry resumes when all requests are gone.
- **Linked Requirements:** `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-008`; body `REQ-BODY-SYS-015`, `REQ-BODY-SYS-023`, `SCN-BODY-SYS-015`, `SCN-BODY-SYS-023`.

#### SCN-BCM-DIAG-006 - UDS timing, response pending and bus-off DTC

- **Preconditions:** Diagnostic session active; in run 1 a service needs long processing (for example a routine that reads several data sources); in run 2 the CAN FD bus goes bus-off and recovery retries are exhausted.
- **Trigger:** Tester sends the long-running request; separately the bus-off condition occurs while the tester is not connected.
- **Expected Behavior:** For the long-running request, DCM sends response pending (0x78) within P2Server 50 ms and returns the final positive response within P2*Server 5000 ms; after bus-off with recovery retries exhausted, `SWC-BCM-DIAG` stores a communication DTC with snapshot data via DEM, and the DTC is readable after the bus recovers. Given/When/Then: given a request that cannot be answered within 50 ms, when it is received, then response pending is sent and the final response follows within 5000 ms; given exhausted bus-off retries, then a DTC is stored.
- **Fault Injection:** Processing delay forcing 0x78; CAN bus-off with forced error frames; loss of response frame before the tester receives it.
- **Recovery:** The final response completes the request; the bus-off recovery sequence restores communication and the DTC snapshot captures voltage, power mode and speed; the DTC heals per DEM configuration.
- **Linked Requirements:** `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-007`; body `REQ-BODY-SYS-015`, `REQ-BODY-SYS-022`, `SCN-BODY-SYS-022`.

## 7. Internal Data and Error Handling

### 7.1 Key internal data

| Variable / counter | Type | Purpose |
|---|---|---|
| `diagState` | enum `Init, Normal, Extended, Programming, RoutineActive, UpdatePending, Rollback` | Diagnostic coordination state (section 3) |
| `activeSession` / `securityLevel` | mirror of DCM state | Read per request; never trusted from stale copies |
| `keepAwakeActive` | `bool` | Reflects `P-KeepAwake` to `SWC-BCM-PWR` |
| `routineActiveId` / `routineTimer` | `uint16` / `uint16` s | Active routine and override timeout (illustrative 60 s) |
| `lockedDtcList` / `enableMask` | a list of event IDs / bitfield | DEM configuration, enable conditions for stored events |
| `codingChecksum` / `codingValid` | `uint32` / `bool` | Variant-coding integrity at boot and after writes |
| `pendingUpdateId` / `rollbackRequested` | `uint32` / `bool` | Update coordination state with the UCM |
| `securityEventCount` / `lockoutTimer` | `uint8` / `uint16` s | Security failure reporting and DCM lockout coordination |

### 7.2 Error detection and reaction

| Error / condition | Detection | Reaction | Recovery |
|---|---|---|---|
| Protected service without security | DCM security state below required level | Negative response 0x33, no action, security event on repetition | Successful SecurityAccess/Authentication |
| Actuator/routine request while moving | Vehicle speed not standstill | Negative response 0x22, no forward to SWC | Standstill reached and request repeated |
| Actuator/routine request at invalid voltage | KL30 outside valid window from `SWC-BCM-PWR` | Negative response 0x22, no forward | Valid voltage and request repeated |
| Vehicle moves or voltage drops during routine | Standstill/voltage monitor during RoutineActive | Abort routine, request normal state, negative response, event | Preconditions valid again |
| LIN slave no response (UDSonLIN) | LinTp timeout | Negative response to tester, DTC for slave communication | Slave responds again; next request succeeds |
| DTC clear while fault active | DEM status after 0x14 | DTC cleared per rules, re-confirmed if fault persists | Normal DEM lifecycle |
| Coding write invalid or blocked by low voltage | Range/checksum check; voltage monitor | Negative response, previous coding kept | Valid request at valid voltage |
| NVM coding checksum invalid at boot | Checksum verification at init | Safe default coding, DTC, dependent functions inhibited | Authenticated recoding |
| Update request outside safe standstill or low voltage | `SWC-BCM-PWR` status, speed signal | Reject with reason to UCM, no session change | Request repeated when conditions hold |
| Package authenticity/integrity failure | UCM update status | Refuse activation, report reason to UCM, DTC | New valid package |
| Activation failure or power loss | Programming status, boot verification | Request rollback, keep outputs safe | Previous software restored and verified |
| DEM event flood (debounce ineffective) | Event rate monitor (where configured) | Rely on DEM debounce/enable conditions; record diagnostic configuration fault where supported | Review monitor configuration and heal |
| UDS response data not ready within P2Server | Response preparation timeout in SWC | Return pending status to DCM so DCM sends 0x78; final response within P2*Server | Final data delivered; timeout reported if data never arrives |

## 8. Scheduling and Resource Notes

- **Tasks:** UDS request servicing and routine supervision run in `BcmApp50ms` (50 ms) and event-driven DCM callbacks; keep-awake refresh runs in `BcmSlow100ms`; update coordination and NVM checks run event-driven in `BcmApp50ms`/background.
- **WCET budget (illustrative):** 0.8 ms per UDS request in the 50 ms task and 0.3 ms in the 100 ms task, about 2 to 3 % CPU; DCM protocol processing and ISO-TP segmentation consume their own BSW budget.
- **Stack / heap:** static allocation only; estimated 3 KB stack (illustrative) because DCM callbacks can be nested; no dynamic memory allocation.
- **Reentrancy:** DCM indications and confirmations are serialized by DCM; the SWC uses a single request context buffer and non-reentrant runnables; data shared with `SWC-BCM-PWR` is passed through RTE.
- **NVM wear:** coding and event counters are written only on confirmed changes, never cycled unnecessarily in sleep/wake loops (NvM job scheduling is delegated to NvM).

## 9. Verification

| Level | Method | Focus | Example test IDs |
|---|---|---|---|
| Unit | White-box unit test on host/target | Service dispatch, NRC selection, precondition checks, routine timeout and abort, coding checksum, keep-awake logic, update state machine | `UTP-BCM-DIAG-001` to `UTP-BCM-DIAG-008` |
| Integration | SIL / component integration on RTE | DCM/DEM interaction, RTE routine/IO ports to application SWCs, UDSonLIN forwarding, DEM snapshot content | `ITP-BCM-DIAG-001`, `ITP-BCM-DIAG-002` |
| HIL | Hardware-in-the-loop with diagnostic tester and restbus | UDS conformance (ISO 14229-1:2026), timing P2/P2*/S3, secure access, routines, DTC lifecycle, session keep-awake | `HIL-BCM-DIAG-001` to `HIL-BCM-DIAG-006` |
| Security | Negative and penetration test | Access without security, brute-force/lockout, coding write without authentication, routine during motion, replayed diagnostic frames | `SEC-BCM-DIAG-001` |
| Update | HIL OTA/workshop update test | Programming session, package verification result handling, power loss, rollback, version read-back | `HIL-BCM-DIAG-007` |
| Vehicle | Vehicle diagnostic test | Tester connectivity through gateway, DTC read/clear, sleep after S3 timeout, transport mode | `VEH-BCM-DIAG-001` |

**Coverage targets (illustrative):** 100 % statement and at least 95 % branch coverage for protected-service and override-inhibit requirements; 100 % requirement-to-test traceability.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-SYS-012` (UDS service support) | `REQ-BCM-DIAG-001` | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-003`; body `SCN-BODY-SYS-012` | `ITP-BCM-DIAG-001`, `HIL-BCM-DIAG-001` |
| `REQ-BODY-SYS-013` (DTC storage/snapshot) | `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-007` | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-002`; body `SCN-BODY-SYS-013` | `HIL-BCM-DIAG-002`, `ITP-BCM-DIAG-002` |
| `REQ-BODY-SYS-014` (diagnostic access control) | `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-005`, `REQ-BCM-DIAG-009` | `SCN-BCM-DIAG-002`, `SCN-BCM-DIAG-003`; body `SCN-BODY-SYS-014` | `SEC-BCM-DIAG-001`, `HIL-BCM-DIAG-003` |
| `REQ-BODY-SYS-015` (diagnostic timing) | `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-008` | `SCN-BCM-DIAG-005`, `SCN-BCM-DIAG-006`; body `SCN-BODY-SYS-015` | `HIL-BCM-DIAG-004`, `HIL-BCM-DIAG-005` |
| `REQ-BODY-SYS-018` (secure boot/debug protection) | `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-006` (secure update path) | `SCN-BCM-DIAG-003`, `SCN-BCM-DIAG-004` | `SEC-BCM-DIAG-001`, `HIL-BCM-DIAG-007` |
| `REQ-BODY-SYS-020` / `-021` / `-022` (timeouts, E2E, bus-off) | `REQ-BCM-DIAG-007` | `SCN-BCM-DIAG-006`; body `SCN-BODY-SYS-020` to `-022` | `HIL-BCM-DIAG-006` |
| `REQ-BODY-SYS-023` (network management) | `REQ-BCM-DIAG-008` | `SCN-BCM-DIAG-005`; body `SCN-BODY-SYS-023` | `HIL-BCM-DIAG-005`, `VEH-BCM-DIAG-001` |
| `REQ-BODY-SYS-027` (safe state) | `REQ-BCM-DIAG-005` | `SCN-BCM-DIAG-003`; body `SCN-BODY-SYS-027` | `HIL-BCM-DIAG-003` |
| `REQ-BODY-SYS-029` (coding integrity) | `REQ-BCM-DIAG-009` | `SCN-BCM-DIAG-002`; body `SCN-BODY-SYS-029` | `HIL-BCM-DIAG-002` |
| `REQ-BODY-SYS-030` (OTA coordination) | `REQ-BCM-DIAG-006` | `SCN-BCM-DIAG-004`; body `SCN-BODY-SYS-030` | `HIL-BCM-DIAG-007` |

The complete cross-SWC matrix is in [requirements-trace.md](../requirements-trace.md).

## 11. References

- [ISO 14229-1:2026 UDS application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25).
- [ISO 14229-2:2021 UDS session layer](https://www.iso.org/standard/77322.html) (accessed 2026-12-25).
- [ISO 13400-2:2025 DoIP](https://www.iso.org/standard/13400-2) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Communication Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Event Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS NVRAM Manager, R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) (accessed 2026-12-25).
- [ISO 14229-7:2022 UDS on LIN (UDSonLIN)](https://www.iso.org/standard/81381.html) (accessed 2026-12-25).
- [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
- [UNECE Regulation No. 156 (software update)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25).
- Repository: [UDS services](../../../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../../../book/03-platform/diagnostics/dtc-and-dem.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [BCM working concept](../working-concept.md), [BCM architecture](../architecture.md), [ECU catalogue](../../README.md).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| UDS diagnostics use P2Server, P2*Server and S3Server timing with response pending 0x78 | ISO 14229-2:2021 defines the session-layer timing parameters; ISO 14229-1 defines the services and NRCs ([ISO 14229-2:2021](https://www.iso.org/standard/77322.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25) | The page uses P2Server 50 ms and P2*Server 5000 ms from `REQ-BODY-SYS-015`; the S3Server value cited is the ISO 14229-2 default and is OEM-calibratable |
| Classic AUTOSAR body ECUs use DCM and DEM for UDS and DTC handling | AUTOSAR DCM handles diagnostic communication and sessions, DEM handles event memory, debouncing, snapshots and extended data ([AUTOSAR DCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR DEM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25) | The exact service subset and DID list are OEM-specific; see the platform [UDS services](../../../book/03-platform/diagnostics/uds-services.md) page for the repository-wide view |
| SecurityAccess (0x27) alone is weak and should be complemented by Authentication (0x29) and secure boot | ISO 14229-1 defines both SecurityAccess and Authentication; ISO/SAE 21434 requires risk-based security controls for diagnostic access ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25) | The repository [UDS services](../../../book/03-platform/diagnostics/uds-services.md) page discusses seed/key weaknesses; the BCM requires authentication before protected services (`REQ-BCM-DIAG-004`) |
| OTA updates need authenticity checks, safe vehicle state and rollback | UNECE R156 requires a software update management system, and ISO 24089 covers software update engineering ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25) | Update transport, package server and A/B partition layout are UCM/OEM decisions; the BCM page only owns the coordination interface `IF-BCM-DIAG-005` |
