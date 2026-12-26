# SWC-DDM-DIAG: UDS Diagnostics, Fault Memory and Production Routines

**ECU:** [ECU-BODY-DDM](../README.md) | **Identifier prefix:** `SWC-DDM-DIAG` | **Status:** Draft (2026-12-25, Wave C baseline)

## 1. Purpose and Responsibilities

`SWC-DDM-DIAG` runs on `ECU-BODY-DDM` and is the diagnostic server of the door module. It implements UDS (ISO 14229-1) over the LIN diagnostic transport (UDSonLIN, ISO 14229-7, with the LIN transport layer of ISO 17987-2) as a LIN class III-style diagnostic slave routed through the BCM/gateway, stores DTCs locally in NVM with snapshots and aging/healing, collects motor open/short and Hall/position sensor faults from [SWC-DDM-LOCK](SWC-DDM-LOCK.md), [SWC-DDM-WIN](SWC-DDM-WIN.md) and [SWC-DDM-MIR](SWC-DDM-MIR.md), detects loss of communication with the BCM (U0140-type DTC), and provides production end-of-line (EOL) routines such as self-test, actuator tests, calibration and position learning. It does not authenticate the driver's key fob, control any actuator in normal operation, or store the DTCs of other LIN slaves (the BCM/LIN master owns those). All diagnostic writes, actuator tests and routines are gated by session, security access and local safety preconditions.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface ID | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|---|
| P-DiagRx | `IF-DDM-DIAG-001` | `DiagPdu` request - LIN diagnostic master request frame `0x3C`: NAD, PCI (SF/FF/CF), SID, parameters (up to 8 data bytes per frame, multi-frame reassembly) | BCM LIN master / gateway | Event (diagnostic schedule slot) | Addressed only when NAD matches the DDM node address (`0x21` illustrative); wrong NAD ignored; transport timeout 1 s (illustrative) |
| P-FaultEvent | `IF-DDM-DIAG-002` | `FaultEvent` - DTC candidate: fault code, fault type, occurrence, debounce state, freeze-frame data (supply voltage, drive state, current, temperature, operation cycle) | [SWC-DDM-LOCK](SWC-DDM-LOCK.md), [SWC-DDM-WIN](SWC-DDM-WIN.md), [SWC-DDM-MIR](SWC-DDM-MIR.md) | Event | Queued; each event carries a sequence and debounce/aging state |
| P-RoutineStatus | `IF-DDM-DIAG-005` | `RoutineStatus` - routine state, result data (position counts, calibrated values, pass/fail) | SWC-DDM-LOCK, SWC-DDM-WIN, SWC-DDM-MIR | Event | Returned to tester via 0x31 response |
| P-CommMonitor | `IF-DDM-DIAG-007` | `CommAliveStatus` - LIN schedule alive counter, per-frame reception status (`DDM_LockCmd`, `DDM_WinCmd`, `DDM_MirCmd`), bus error counters | LinIf / Com / BSW | 10 ms | Used for command timeout and U0140-type lost-communication detection |
| P-Nvm | `IF-DDM-DIAG-006` | `NvM` block read/write for DTC memory, snapshot data, configuration/coding block, reset reason | NvM / BSW | Event | CRC-protected blocks; asynchronous write with completion status |
| P-DidSource | `IF-DDM-DIAG-009` | Static and NVM data: VIN, part number, software/hardware version, serial number, variant coding, calibration values, active DTC summary | Build config / NvM / SWCs | On request | DIDs are illustrative OEM-assigned identifiers |
| P-SecurityState | `IF-DDM-DIAG-010` | Seed/key state, stored security attempt counter and lockout timer (NVM-backed) | Security module / NvM | Event | Persists lockout across reset |
| P-SupplyTemp | - | `SupplyVoltage`, `BoardTemperature`, `PowerMode` | SBC / IO / BSW | 10 ms / 100 ms | Preconditions for routines and freeze-frame data |

### Provided Ports (outputs)

| Port | Interface ID | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|---|
| P-DiagTx | `IF-DDM-DIAG-001` | `DiagPdu` response - LIN diagnostic slave response frame `0x3D`: NAD, PCI, SID + 0x40, data or NRC | BCM LIN master / gateway | Event (diagnostic schedule slot) | Positive or negative response; recorded on `IF-DDM-DIAG-001` (same interface, opposite direction) |
| P-DiagState | `IF-DDM-DIAG-003` | `DiagSession` (`DEFAULT`, `EXTENDED`, `PROGRAMMING`), `SecurityLevel`, `ActuatorOverrideAllowed`, `TesterPresentActive` | SWC-DDM-LOCK, SWC-DDM-WIN, SWC-DDM-MIR | Event / 20 ms | Locks all override and protected operations on session change, S3 timeout or reset |
| P-RoutineReq | `IF-DDM-DIAG-004` | `RoutineRequest` - `RoutineId`, `Action` (`START`/`STOP`/`REQUEST_RESULTS`), parameters (for example target position, actuator ID, direction, duration) | SWC-DDM-LOCK, SWC-DDM-WIN, SWC-DDM-MIR | Event | Only emitted after preconditions and security check pass; automatic STOP at routine timeout or abort condition |
| P-ResetReq | `IF-DDM-DIAG-008` | `ResetRequest` - `ECUReset` request to EcuM/BSW after NVM flush | BSW (EcuM) | Event | Issued only after positive response is sent or response pending is not required |
| P-DtcStatus | `IF-DDM-DIAG-011` | `ActiveDtcSummary`, `WarningIndicatorRequested` (internal status to application) | SWC-DDM-LOCK, SWC-DDM-WIN, SWC-DDM-MIR / Com | 100 ms | Used for `MirFault`/`WinFault` style status flags or failure feedback |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Boot
    Boot --> DefaultSession: init and self-test complete
    Boot --> SelfTestFault: self-test failed
    DefaultSession --> Extended: 0x10 03 extended session
    Extended --> Programming: 0x10 02 programming session
    Extended --> DefaultSession: S3 timeout 5000 ms or 0x10 01
    Programming --> DefaultSession: 0x11 reset or session timeout
    Extended --> Secured: 0x27 seed and key valid
    Secured --> Extended: session change or S3 timeout
    Extended --> RoutineActive: 0x31 start routine
    Secured --> RoutineActive: 0x31 start routine
    RoutineActive --> Extended: routine complete or 0x31 stop
    RoutineActive --> DefaultSession: S3 timeout or abort condition
    SelfTestFault --> DefaultSession: 0x11 reset after fault healed
    DefaultSession --> Boot: 0x11 reset
    Extended --> Boot: 0x11 reset
    Secured --> Boot: 0x11 reset
```

- **Session handling:** the server starts in the default session. Extended diagnostic session (`0x10 0x03`) enables 0x2E, 0x31, 0x14, 0x27 and limited actuator tests; programming session (`0x10 0x02`) is available only on variants with a LIN-capable bootloader (engineering assumption; confirm with OEM flash concept) and otherwise answers NRC `0x12` or `0x22`. The default S3Server timeout is 5000 ms; the tester keeps the session alive with `0x3E TesterPresent` every 2000 ms default (`S3Client`). A session change, S3 timeout or reset returns the server to the default session and re-locks security access.
- **SecurityAccess:** protected services (0x2E, 0x31 actuator/EOL routines, 0x14 DTC clear) require a successful `0x27` seed/key exchange at the appropriate level. Failed attempts increment a NVM-backed attempt counter; after a configurable number of failures (for example 3, illustrative) the server enters a lockout delay (for example 10 s, illustrative) and returns NRC `0x36`/`0x37`. There are no default or fixed keys in production; key material and seed generation follow the OEM cybersecurity concept (ISO/SAE 21434, UN R155).
- **Routine lifecycle:** a routine requested by `0x31` runs under `SWC-DDM-DIAG` supervision. It stops automatically when its timeout expires (for example 10 s for actuator tests, illustrative), when the tester leaves the session, when a safety precondition becomes false (supply out of range, vehicle speed not zero, power mode change) or when the tester sends `0x31 stop`. The normal application control of the affected actuator resumes immediately after the routine ends.
- **Fault collection and DTC lifecycle:** SWCs report `FaultEvent` candidates. `SWC-DDM-DIAG` applies debounce (for example 100 ms for electrical faults, illustrative), sets the DTC status bits, stores snapshots on confirmed failure, and ages/heals DTCs after a configurable number of fault-free operation cycles (illustrative; OEM-set threshold). DTC status byte bits follow ISO 14229-1 (bit 0 `testFailed`, bit 1 `testFailedThisOperationCycle`, bit 2 `pendingDTC`, bit 3 `confirmedDTC`, bit 4 `testNotCompletedSinceLastClear`, bit 5 `testFailedSinceLastClear`, bit 6 `testNotCompletedThisOperationCycle`, bit 7 `warningIndicatorRequested`).
- **Lost communication (U0140-type):** the BCM is the LIN master, so the DDM detects loss of the periodic `DDM_LockCmd`/`DDM_WinCmd`/`DDM_MirCmd` frames or LIN schedule inactivity. After a threshold of three missed schedule cycles or 100 ms (illustrative) for lock/mirror frames, or 300 ms for window one-touch/global-close supervision (aligned with `REQ-BODY-WIN-009`), the server records the generic U-code `U0140-87` "Lost Communication With Body Control Module" candidate with a snapshot (supply voltage, last received alive counter, last valid frame time), requests the fail-safe reaction from the SWCs and heals the DTC after valid communication is restored and the configured fault-free cycles have passed.

## 4. Sequence Diagram

Diagnostic session over LIN, routed through the BCM/gateway to the DDM class III slave:

```mermaid
sequenceDiagram
    participant T as External tester
    participant GW as Gateway and BCM LIN master
    participant DIAG as SWC-DDM-DIAG
    participant APP as DDM application SWCs

    T->>GW: UDS 10 03 extended session over CAN or DoIP
    GW->>DIAG: LIN 0x3C master request NAD 0x21 SF 10 03
    DIAG->>DIAG: enter extended session, reset S3 timer, publish DiagSession
    DIAG->>GW: LIN 0x3D slave response NAD 0x21 50 03 P2 timing
    GW->>T: UDS positive response 50 03
    T->>GW: UDS 27 01 requestSeed over CAN or DoIP
    GW->>DIAG: LIN 0x3C master request NAD 0x21 27 01
    DIAG->>GW: LIN 0x3D slave response 67 01 seed
    GW->>T: 67 01 seed
    T->>GW: UDS 27 02 sendKey
    GW->>DIAG: LIN 0x3C master request 27 02 key
    DIAG->>DIAG: verify key, unlock level, reset attempt counter
    DIAG->>GW: LIN 0x3D slave response 67 02
    T->>GW: UDS 31 01 routineId START actuator test
    GW->>DIAG: LIN 0x3C master request 31 01 routineId
    DIAG->>APP: RoutineRequest START after precondition check
    APP-->>DIAG: RoutineStatus running, then result
    DIAG->>GW: LIN 0x3D slave response 71 01 routineId status
    GW->>T: UDS positive response
    T->>GW: UDS 3E 00 TesterPresent keepalive
    GW->>DIAG: LIN 0x3C master request 3E 00
    DIAG->>GW: LIN 0x3D slave response 7E 00
    Note over DIAG,GW: Without TesterPresent for 5000 ms S3 expires and session returns to default
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-DDM-DIAG-001 | Tester (via gateway) opens a diagnostic session over LIN | 0x10 extended, 0x27 security access if needed, TesterPresent keepalive | Extended session active, security level as requested, S3 timer supervised |
| UC-DDM-DIAG-002 | Tester reads or clears fault memory | 0x19 DTC by status mask, snapshot read, then 0x14 clear after security check | DTC status and snapshots returned/cleared, snapshot data consistent |
| UC-DDM-DIAG-003 | Tester starts an actuator test routine | Check session, security, speed and voltage preconditions, run routine, auto-abort on timeout | Actuator exercised safely, normal control restored |
| UC-DDM-DIAG-004 | Production tester runs EOL sequence | Self-test, calibration/position learn, coding readback, finalize | Module calibrated and coded, NVM valid, test log passed |
| UC-DDM-DIAG-005 | BCM LIN frames missing or E2E-invalid | Detect missing frames, set U0140-type DTC and snapshot, request fail-safe | Fault stored and healed after communication returns |

### UC-DDM-DIAG-001: Diagnostic session over LIN via gateway

**Actor(s):** Primary: external tester (workshop scan tool on CAN/DoIP behind the gateway, or a LIN tester). Supporting: BCM/gateway (LIN master and diagnostic router), DDM application SWCs, NVM.

**Goal:** Establish a UDS diagnostic session with the DDM through the BCM LIN master/gateway, optionally unlock a security level, and keep the session alive while the tester works.

**Preconditions:** Vehicle power mode allows diagnostics (ignition/KL15 or tester-present wake via BCM, engineering assumption); supply voltage 9 V to 16 V (illustrative); LIN schedule active and diagnostic frames routed by the BCM; DDM node address configured in variant coding.

**Trigger:** Tester sends `0x10 0x03` (extended diagnostic session) addressed to the DDM; the gateway routes it in LIN frame `0x3C` with the DDM NAD.

**Main Success Scenario:**
1. `SWC-DDM-DIAG` validates the NAD, PCI/length and SID, enters the extended session, resets S3Server (5000 ms default), publishes `DiagSession` via `IF-DDM-DIAG-003` and returns `50 03` with P2 timing values.
2. The tester requests `0x27 0x01`; the DDM returns a seed; the tester sends `0x27 0x02` with the key; the DDM verifies the key, unlocks the requested security level and resets the failed-attempt counter.
3. The tester sends `0x3E 0x00` (TesterPresent) every 2000 ms (default S3Client), keeping S3 alive.
4. On completion the tester returns to the default session with `0x10 0x01` or lets S3 expire; security access is re-locked and `DiagSession` returns to `DEFAULT`.

**Alternative Scenarios:**
- **A1 - Functional request**: NAD `0x7E` functional single-frame request is answered only when the service is functional-capable and no response collision can occur; functional requests never lock or write.
- **A2 - Tester sends 0x3E with suppressPosRspMsgIndicationBit**: No positive response is sent; the S3 timer is refreshed.

**Fault Scenarios:**
- **F1 - Response cannot be produced within P2Server_max (50 ms default)**: The server sends NRC `0x78` (requestCorrectlyReceived-ResponsePending) and delivers the final response within P2*Server_max (5000 ms default), accounting for the LIN diagnostic schedule latency.
- **F2 - Wrong key**: NRC `0x35` (invalidKey), attempt counter increments; after the configured number of failures the next request receives NRC `0x36` (exceedNumberOfAttempts) and a delay `0x37` (requiredTimeDelayNotExpired) until the lockout expires.
- **F3 - Transport timeout mid multi-frame request**: The reassembly buffer is discarded, no service is executed, and the next valid single frame starts a new request (`SCN-DDM-DIAG-001`).

**Postconditions:**
- Success: Extended (and optionally secured) session active, tester can read DIDs, DTCs and run routines; session ends cleanly on default session or S3 timeout.
- Failure / degraded: No protected operation executed, session returns to default on timeout/reset, security re-locked, failed attempt state persisted in NVM.

**Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| `REQ-DDM-DIAG-001`, `REQ-DDM-DIAG-002`, `REQ-DDM-DIAG-003`, `REQ-DDM-DIAG-018` | `SCN-DDM-DIAG-001` | HIL with gateway, UDS conformance test, unit test |
| `REQ-DDM-DIAG-009`, `REQ-DDM-DIAG-010` | `SCN-DDM-DIAG-005` | HIL security access test, penetration test support |
| `REQ-DDM-DIAG-019` | `SCN-DDM-DIAG-011` | HIL reset test |

**Notes:** UDSonLIN routing is provided by the BCM as LIN commander; LIN itself does not allow concurrent slave responses, so all request/response pairs are scheduled by the master. Timing values P2Server_max, P2*Server_max and S3Server are the ISO 14229-1 defaults (see [UDS services page](../../../book/03-platform/diagnostics/uds-services.md)); the OEM diagnostic specification may override them.

### UC-DDM-DIAG-004: Production end-of-line calibration and coding

**Actor(s):** Primary: production EOL tester (factory). Supporting: BCM/gateway (diagnostic routing), DDM SWCs, NVM, actuators and sensors on the assembly line.

**Goal:** Verify the door module at end of line, write the vehicle-specific configuration, calibrate/teach window and mirror positions, and leave the module in a valid production state with all NVM blocks verified.

**Preconditions:** Module powered on the EOL bench or in the vehicle with stable supply 13.5 V (illustrative); extended diagnostic session active; security access unlocked at the EOL level; vehicle speed zero or bench mode; EOL session timeout active.

**Trigger:** Production tester starts the EOL routine sequence via `0x31 RoutineControl` (routine IDs illustrative, OEM-assigned).

**Main Success Scenario:**
1. Tester runs routine "EOL self-test" (`0x31 0x01 0x0201` illustrative): RAM/ROM checksum, NVM integrity, latch switch plausibility, motor open/short check, Hall idle-level check, DTC memory empty. Result `pass`.
2. Tester writes vehicle configuration with `0x2E` (variant coding DID: door position, mirror fitted, child lock fitted, market/regulatory variant, node address NAD); the server validates ranges and dependencies, writes the CRC-protected NVM block and reads it back for verification.
3. Tester runs "window position learn" (`0x31 0x0205` illustrative): window drives to upper and lower stops, stores learned stops, sets `PosValid = true`, returns result data.
4. Tester runs "mirror position calibration" (`0x31 0x0206` illustrative): mirror X/Y spans are checked and calibrated; fold end stops are verified.
5. Tester runs actuator tests for lock/unlock/deadlock, window up/down, mirror X/Y/fold and heater (routines `0x0202` to `0x0204` illustrative), each bounded by the routine timeout.
6. Tester requests the finalization routine (`0x31 0x0208` illustrative): NVM blocks are flushed, production-mode flag is cleared or confirmed, and the DDM resets to normal operation with DTC memory clear. All results are logged by the factory system.

**Alternative Scenarios:**
- **A1 - Variant without mirror hardware**: Mirror coding DID is set to "not fitted"; mirror routines return `requestOutOfRange` (NRC `0x31`) and are skipped in the EOL sequence.
- **A2 - Bench mode without vehicle speed signal**: EOL routine accepts a coded stationary value or a hardware bench flag; the tester log records the precondition source.

**Fault Scenarios:**
- **F1 - Self-test failure (for example Hall sensor open)**: Routine returns fail with the failing check and a DTC event; the module is routed to repair and the EOL sequence stops before coding.
- **F2 - Coding write power loss**: The NVM block is CRC-protected; on next boot the old block is restored or the block is marked invalid, the DDM reports an NVM fault DTC and refuses vehicle operation with invalid coding until recoded.
- **F3 - Routine timeout or tester disconnect**: The routine stops automatically within its timeout (for example 10 s, illustrative), the actuator is released and normal control resumes; the tester must restart the routine from the beginning.

**Postconditions:**
- Success: Valid coding stored and read back, window/mirror calibrated, actuator tests passed, NVM CRC valid, DTC memory clear, module in normal operation.
- Failure / degraded: EOL state flagged failed, failing routine and DTC recorded, module not released from production mode until the sequence is repeated successfully.

**Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| `REQ-DDM-DIAG-012`, `REQ-DDM-DIAG-013`, `REQ-DDM-DIAG-014` | `SCN-DDM-DIAG-007`, `SCN-DDM-DIAG-008` | HIL EOL routine test, production pilot test |
| `REQ-DDM-DIAG-011` | `SCN-DDM-DIAG-006` | HIL coding/readback test, NVM power-loss test |
| `REQ-DDM-DIAG-019`, `REQ-DDM-DIAG-020` | `SCN-DDM-DIAG-011`, `SCN-DDM-DIAG-012` | HIL reset/self-test test |

**Notes:** Routine IDs, DID numbers and coding formats are illustrative and must be taken from the OEM diagnostic specification/ODX data. EOL routines run only with valid security access and are protected against execution while the vehicle is moving (speed precondition). The EOL flow is referenced from [working-concept.md](../working-concept.md).

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-DDM-DIAG-001 | UDS session management | The SWC shall implement UDS DiagnosticSessionControl (0x10) for default, extended and variant-dependent programming sessions, reset the S3Server timer (5000 ms default) on every valid request, return to the default session on S3 timeout or reset and re-lock security access on any session change. | Standard UDS session behaviour is needed for every tester interaction (ISO 14229-1). | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-015` | UDS conformance test, HIL, unit test | SCN-DDM-DIAG-001 | Draft |
| REQ-DDM-DIAG-002 | UDS transport over LIN via gateway | The SWC shall act as a UDS server over LIN diagnostic frames (`0x3C` request from the LIN master, `0x3D` response from the addressed slave), accept only its configured NAD, reassemble segmented requests (SF/FF/CF) within the LIN transport rules and respect the master-scheduled response timing. | The DDM diagnostic path is UDSonLIN routed through the BCM/gateway; there is no direct CAN/DoIP port on the module. | QM | `REQ-BODY-SYS-012` | HIL with gateway, transport conformance test | SCN-DDM-DIAG-001 | Draft |
| REQ-DDM-DIAG-003 | TesterPresent and S3 timeout | The SWC shall accept TesterPresent (0x3E) with and without positive response suppression, refresh S3Server on any valid request, and return to the default session when no request arrives for 5000 ms (default, OEM-configurable). | Prevents a tester session from staying open indefinitely after the tester disconnects. | QM | `REQ-BODY-SYS-015` | UDS timing test, unit test | SCN-DDM-DIAG-001 | Draft |
| REQ-DDM-DIAG-004 | ReadDataByIdentifier | The SWC shall support ReadDataByIdentifier (0x22) for at least the identification DIDs (VIN if applicable, part number, software version, hardware version, serial number, supplier ID, NAD/coding, active DTC flags) and return NRC 0x31 for unknown DIDs. | Service technicians and production need readable identification and configuration data. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-029` | HIL DID readout test, unit test | SCN-DDM-DIAG-002 | Draft |
| REQ-DDM-DIAG-005 | ReadDTCInformation | The SWC shall support ReadDTCInformation (0x19) subfunctions for reporting DTCs by status mask, supported DTCs, snapshot records and extended data records, returning the DTC status byte, occurrence counter and snapshot data consistent with the locally stored fault memory. | DTC reading is the core serviceability function for the door module and its actuators. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-013` | HIL DTC test, unit test | SCN-DDM-DIAG-003 | Draft |
| REQ-DDM-DIAG-006 | ClearDiagnosticInformation | The SWC shall support ClearDiagnosticInformation (0x14) for all DTC groups or a single DTC only in extended session with security access unlocked, clear status bits and snapshots as specified, and return the standard NRCs for wrong session, security or format. | Clearing fault memory must be protected against unauthorized or accidental use. | QM | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-014` | HIL DTC clear test, negative response test | SCN-DDM-DIAG-003, SCN-DDM-DIAG-005 | Draft |
| REQ-DDM-DIAG-007 | DTC storage and snapshot integrity | The SWC shall store DTC status bytes, occurrence counters and snapshot/extended data in CRC-protected NVM, update them atomically across power loss, and restore a consistent DTC memory image after ECU reset. | Fault memory must survive battery disconnect and reset and must not be corrupted by a power failure. | QM | `REQ-BODY-SYS-013` | NVM power-loss test, unit test, HIL | SCN-DDM-DIAG-003, SCN-DDM-DIAG-011 | Draft |
| REQ-DDM-DIAG-008 | DTC aging and healing | The SWC shall age and heal DTCs after a configurable number of fault-free operation cycles (illustrative OEM threshold, for example 40 cycles), clearing the confirmed and pending bits as specified while keeping the operation-cycle tracking correct across sleep/wake. | DTC healing avoids permanent fault-memory pollution after transient faults. | QM | `REQ-BODY-SYS-013` | Unit test of cycle counter, HIL operation-cycle test | SCN-DDM-DIAG-004 | Draft |
| REQ-DDM-DIAG-009 | SecurityAccess for protected services | The SWC shall implement SecurityAccess (0x27) with separate levels for general routines and EOL/coding if required, enforce the correct service/session/security preconditions, and use OEM key derivation with no fixed or default production keys. | Diagnostic write, routine and actuator-test services are an attack surface (UN R155, ISO/SAE 21434). | QM (Security) | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-018` | Security test, wrong-key test, penetration test support | SCN-DDM-DIAG-005 | Draft |
| REQ-DDM-DIAG-010 | Security attempt counter and lockout | The SWC shall count failed SecurityAccess attempts in NVM, delay further attempts with NRC 0x37 after exceeding the configured maximum (for example 3 attempts and 10 s delay, illustrative), reset the counter on success, and keep the lockout across reset where the OEM security concept requires it. | Limits brute-force key guessing through the diagnostic interface. | QM (Security) | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-016` | Security test, NVM persistence test | SCN-DDM-DIAG-005 | Draft |
| REQ-DDM-DIAG-011 | Variant coding write | The SWC shall support WriteDataByIdentifier (0x2E) for the variant-coding DID in extended session with security access, validate ranges and variant dependencies (for example mirror fitted vs. mirror routines), write the CRC-protected NVM block, read it back for verification and apply the coding only after a successful reset or activation step. | Correct variant coding is required for the right hardware configuration and EOL release (`REQ-BODY-SYS-029`). | QM | `REQ-BODY-SYS-029`; `REQ-BODY-SYS-014` | HIL coding test, boundary/out-of-range test, power-loss test | SCN-DDM-DIAG-006 | Draft |
| REQ-DDM-DIAG-012 | RoutineControl framework | The SWC shall implement RoutineControl (0x31) start, stop and request-results with routine identifier checks, precondition checks (session, security, supply voltage, vehicle speed, power mode), routine busy/length limits and the standard NRCs (0x12, 0x13, 0x22, 0x24, 0x31, 0x33, 0x78). | A uniform routine framework makes actuator tests, calibration and EOL routines safe and predictable. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-014` | Unit test, HIL routine tests, negative response tests | SCN-DDM-DIAG-007 | Draft |
| REQ-DDM-DIAG-013 | Actuator test routines | The SWC shall provide actuator test routines for lock/unlock/deadlock, window up/down/stall, mirror X/Y/fold and mirror heater that require extended session, security access, vehicle speed zero (or coded bench mode) and valid supply voltage, run for a limited time (for example 10 s, illustrative), stop automatically on timeout, session loss, power-mode change or precondition violation, and then restore normal control. | Actuator tests are needed for service diagnosis but must not be able to drive motors unsafely. | QM | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-027` | HIL actuator test, abort-condition test, safety review | SCN-DDM-DIAG-007 | Draft |
| REQ-DDM-DIAG-014 | Production EOL routine sequence | The SWC shall support the production EOL sequence: self-test, configuration write/readback, window position learn, mirror calibration, actuator tests and finalization, with results reported per routine and production state stored in NVM. | End-of-line verification and calibration are required before the module is released to the vehicle. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-029` | HIL EOL sequence test, pilot production test | SCN-DDM-DIAG-008 | Draft |
| REQ-DDM-DIAG-015 | Motor open/short fault monitoring | The SWC shall collect drive diagnostic feedback and current measurements from `SWC-DDM-LOCK`, `SWC-DDM-WIN` and `SWC-DDM-MIR`, classify open load, short to ground and short to battery faults per actuator circuit, debounce each fault for 100 ms (illustrative), and map each confirmed fault to its DTC with snapshot data. | Electrical motor faults are the most common door-module failures and must be diagnosable to the actuator circuit. | QM | `REQ-BODY-SYS-013` | HIL fault injection on each output, DTC mapping test | SCN-DDM-DIAG-009 | Draft |
| REQ-DDM-DIAG-016 | Hall and position sensor fault monitoring | The SWC shall collect Hall sensor and mirror position sensor plausibility faults (no edges while driving, open/short-at-rail, implausible speed or direction) from the application SWCs, debounce them for 100 ms (illustrative) and map them to DTCs with snapshot data. | Sensor faults disable anti-pinch or mirror position accuracy and must be recorded even when the function degrades silently. | QM | `REQ-BODY-SYS-013`; `REQ-BODY-WIN-002`; `REQ-BODY-WIN-007` | HIL sensor fault injection, DTC test | SCN-DDM-DIAG-009 | Draft |
| REQ-DDM-DIAG-017 | Lost communication DTC (U0140-type) | The SWC shall detect loss of the body LIN schedule/command frames for 100 ms (illustrative, three missed 20 ms cycles), record a generic lost-communication DTC `U0140-87` (base `U0140`, Lost Communication With Body Control Module) with snapshot data (supply voltage, last alive counter, last valid frame time), request the fail-safe reaction from the application SWCs, and heal the DTC after valid communication is restored and the configured fault-free cycles have passed. | Loss of the BCM master must be visible in the fault memory and must trigger a safe local reaction. | QM | `REQ-BODY-SYS-020`; `REQ-BODY-SYS-013` | HIL network-loss injection, DTC read/heal test | SCN-DDM-DIAG-010 | Draft |
| REQ-DDM-DIAG-018 | Diagnostic response timing over LIN | The SWC shall respond to a UDS request within P2Server_max or send NRC 0x78 before P2Server_max expires, complete the final response within P2*Server_max, and account for LIN diagnostic schedule slots and multi-frame transport in its timing calculation. | LIN schedule latency is significant relative to the 50 ms P2Server_max default; a late response causes tester timeouts. | QM | `REQ-BODY-SYS-015` | UDS timing test over LIN, HIL measurement | SCN-DDM-DIAG-001 | Draft |
| REQ-DDM-DIAG-019 | ECUReset and NVM flush | The SWC shall support ECUReset (0x11) for hard and key-off-on reset types, flush pending DTC and configuration NVM writes before resetting, store the reset reason in NVM and ensure the response is sent before the reset takes effect. | Resets must not lose diagnostic or configuration data and must be traceable. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-013` | HIL reset test, NVM persistence test | SCN-DDM-DIAG-011 | Draft |
| REQ-DDM-DIAG-020 | Internal self-test and internal fault DTC | The SWC shall run a start-up and periodic self-test of RAM, ROM/CRC, watchdog alive supervision, NVM integrity and ADC reference, record an internal-fault DTC when a check fails, and keep the module in a fail-safe state until a reset after the fault is cleared. | Internal hardware/software faults (watchdog, RAM, ROM, NVM) must not be silent and must degrade the module safely. | QM | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-018`; `REQ-BODY-SYS-027` | Unit test with fault injection, HIL self-test test | SCN-DDM-DIAG-012 | Draft |

### 6.1 Scenario Records

#### SCN-DDM-DIAG-001: UDS session over LIN via gateway

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-001 |
| Title | UDS session over LIN via gateway |
| Preconditions | Gateway/BCM diagnostic routing active; DDM awake; LIN diagnostic schedule slot available; supply 13.5 V. |
| Trigger | Tester sends `10 03` extended session addressed to the DDM NAD, then `3E 00` every 2000 ms (illustrative), then stops sending requests. |
| Expected Behavior | `50 03` positive response is returned through LIN `0x3D` frame and gateway to the tester within the P2 timing; `DiagSession = EXTENDED` is published; `3E 00` receives `7E 00` and refreshes S3; after 5000 ms without requests the session returns to default and `DiagSession = DEFAULT` is published. |
| Fault Injection | LIN diagnostic schedule is delayed so the response cannot be produced within P2Server_max; also a request addressed to a different NAD is sent. |
| Recovery | DDM sends NRC `0x78` before P2 expires and delivers the final response within P2*; requests with another NAD are ignored without any response. |
| Linked Requirements | REQ-DDM-DIAG-001, REQ-DDM-DIAG-002, REQ-DDM-DIAG-003, REQ-DDM-DIAG-018 |

#### SCN-DDM-DIAG-002: Read identification DIDs

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-002 |
| Title | Read identification DIDs |
| Preconditions | Extended session active (not required for standard identification DIDs, which are readable in the default session). |
| Trigger | Tester sends `22 F1 90` (VIN), part-number DID, software-version DID and an unknown DID. |
| Expected Behavior | Each known DID returns a positive response `62` with the stored value; the unknown DID returns NRC `0x31` (requestOutOfRange); data matches variant coding and NVM values. |
| Fault Injection | NVM coding block CRC is invalid at startup. |
| Recovery | Identification DIDs still return the hardware/software identifiers; the coding DID returns a defined "not coded" value or NRC `0x22`, and the DTC for NVM fault is available through 0x19. |
| Linked Requirements | REQ-DDM-DIAG-004 |

#### SCN-DDM-DIAG-003: DTC set, snapshot read and clear

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-003 |
| Title | DTC set, snapshot read and clear |
| Preconditions | Extended session active, security access unlocked for clear; a window-motor open-load fault is injected. |
| Trigger | Tester sends `19 02` (report DTC by status mask), `19 04` (snapshot record), then `14 FF FF FF` (clear all). |
| Expected Behavior | `19 02` reports the window-motor open-load DTC with status bits set (testFailed/confirmed as applicable) and occurrence count; `19 04` returns snapshot data (supply voltage, drive state, current, operation cycle); `14` clears the memory and returns positive response; a subsequent `19 02` reports no DTC. |
| Fault Injection | `14` is sent in the default session, then without security access in extended session; later a second fault occurs and is cleared while the fault condition is still active. |
| Recovery | Default session returns NRC `0x7F 14 7F` (serviceNotSupportedInActiveSession) and missing security returns NRC `0x33`; an active fault that persists after clear is re-recorded as a new occurrence once the debounce expires. |
| Linked Requirements | REQ-DDM-DIAG-005, REQ-DDM-DIAG-006, REQ-DDM-DIAG-007 |

#### SCN-DDM-DIAG-004: DTC aging and healing

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-004 |
| Title | DTC aging and healing |
| Preconditions | A confirmed DTC is stored (testFailed = 0 after the fault healed, confirmedDTC = 1, occurrence counter >= 1). |
| Trigger | Vehicle completes the configured number of fault-free operation cycles (illustrative 40 cycles). |
| Expected Behavior | The pending and confirmed bits are cleared step by step per ISO 14229-1 status-bit rules at the configured thresholds; the DTC entry is removed when aging completes; the operation-cycle counter resumes correctly after sleep/wake gaps. |
| Fault Injection | Fault recurs during the aging period; then an operation cycle is interrupted by a battery disconnect before the cycle completion flag is stored. |
| Recovery | Recurrence resets the aging counter and sets testFailedThisOperationCycle again; an interrupted cycle is not counted as fault-free and aging continues only after complete cycles. |
| Linked Requirements | REQ-DDM-DIAG-008 |

#### SCN-DDM-DIAG-005: SecurityAccess seed/key and lockout

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-005 |
| Title | SecurityAccess seed/key and lockout |
| Preconditions | Extended session active, supply 13.5 V, failed-attempt counter 0. |
| Trigger | Tester requests seed (`27 01`), sends the correct key (`27 02`) to unlock; later sends wrong keys repeatedly. |
| Expected Behavior | Correct key returns `67 02` and unlocks protected services (`SecurityLevel` published); wrong keys return NRC `0x35`; after the configured maximum failed attempts (for example 3, illustrative) further attempts receive NRC `0x36`, followed by NRC `0x37` during the lockout delay; the counter resets after a successful unlock. |
| Fault Injection | ECU is reset during the lockout delay; a `27 01` request is repeated without sending the key. |
| Recovery | Lockout counter and timer are restored from NVM after reset where the OEM concept requires persistent lockout; a repeated seed request issues a new seed and does not unlock anything by itself. |
| Linked Requirements | REQ-DDM-DIAG-006, REQ-DDM-DIAG-009, REQ-DDM-DIAG-010 |

#### SCN-DDM-DIAG-006: Variant coding write and validation

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-006 |
| Title | Variant coding write and validation |
| Preconditions | Extended session active, security access unlocked, vehicle stationary or bench mode. |
| Trigger | Tester writes the variant-coding DID with `2E` for a driver-door variant with mirror fitted; then attempts an out-of-range value and a mirror-fitted value on a variant without mirror hardware. |
| Expected Behavior | Valid coding is written to the CRC-protected NVM block, read back and positive response returned; the new coding takes effect after the required reset/activation; invalid values return NRC `0x31`, incompatible dependencies return NRC `0x22` or `0x31` with no write. |
| Fault Injection | Power is lost during the NVM write of the new coding block. |
| Recovery | On next boot the NVM block CRC is checked: the old block is restored if intact, otherwise the block is marked invalid and `SWC-DDM-DIAG` refuses normal operation with an NVM fault DTC until the module is recoded. |
| Linked Requirements | REQ-DDM-DIAG-011 |

#### SCN-DDM-DIAG-007: Actuator test routine and automatic abort

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-007 |
| Title | Actuator test routine and automatic abort |
| Preconditions | Extended session, security access unlocked, vehicle speed 0 km/h, supply 13.5 V, no active actuator fault. |
| Trigger | Tester starts the window up actuator test (`31 01` with actuator routine ID); then the tester lets the session time out or the vehicle speed becomes non-zero during the test. |
| Expected Behavior | Routine runs the window motor in the requested direction for the configured duration (for example 10 s, illustrative) or until stopped, returns routine status and result; on S3 timeout, power-mode change, speed precondition violation or `31 03` stop request the routine stops the actuator immediately and releases control to `SWC-DDM-WIN`. |
| Fault Injection | Actuator test is requested in the default session; then requested with a routine ID that does not exist; then requested for the mirror on a variant without mirror hardware. |
| Recovery | Default session returns NRC `0x7F 31 7F`; unknown routine ID returns NRC `0x31`; routine not applicable to the variant returns NRC `0x31`; no actuator is driven in any of these cases. |
| Linked Requirements | REQ-DDM-DIAG-012, REQ-DDM-DIAG-013 |

#### SCN-DDM-DIAG-008: Production EOL sequence

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-008 |
| Title | Production EOL sequence |
| Preconditions | EOL bench or production line supply 13.5 V (illustrative); extended session with EOL security level; vehicle speed zero or bench mode. |
| Trigger | Production tester runs the EOL routine sequence: self-test, coding write, window learn, mirror calibration, actuator tests, finalization. |
| Expected Behavior | Each routine returns pass with its result data; coding is read back and matches; `PosValid = true` for window and mirror positions after calibration; finalization flushes NVM and resets the DDM; after reset the module starts in normal mode with empty DTC memory and correct coding. |
| Fault Injection | Hall sensor is disconnected before the self-test; then the tester disconnects in the middle of window position learn. |
| Recovery | Self-test fails with the failing check and a DTC event; the sequence stops before coding and the module is routed to repair. A mid-routine disconnect stops the routine within its timeout and releases the actuator; the sequence must be restarted from the self-test. |
| Linked Requirements | REQ-DDM-DIAG-014 |

#### SCN-DDM-DIAG-009: Motor open/short and Hall fault DTC mapping

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-009 |
| Title | Motor open/short and Hall fault DTC mapping |
| Preconditions | Module awake in normal operation, DTC memory cleared, extended session for reading. |
| Trigger | Harness faults are injected one at a time: lock motor open load, window motor short to ground, window Hall signal open circuit, mirror fold motor short to battery, mirror heater open load. |
| Expected Behavior | Each fault is debounced (100 ms, illustrative) and mapped to its own DTC with status bits, occurrence counter and snapshot data (supply voltage, circuit, current); the corresponding SWC enters its safe degraded state; the other actuators keep working. |
| Fault Injection | Two faults occur on the same actuator circuit within the debounce window; then the fault disappears before the debounce expires. |
| Recovery | Two faults on the same circuit count as one occurrence after debounce; a fault that disappears before debounce expires sets no DTC and increments no occurrence. Healing follows the configured fault-free cycles. |
| Linked Requirements | REQ-DDM-DIAG-015, REQ-DDM-DIAG-016 |

#### SCN-DDM-DIAG-010: Lost communication U0140-type detection and healing

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-010 |
| Title | Lost communication U0140-type detection and healing |
| Preconditions | DDM awake in normal operation, body LIN schedule active (20 ms cycle, illustrative), DTC memory clear, extended session for reading. |
| Trigger | LIN bus is interrupted (shorted or disconnected) so no `DDM_LockCmd`, `DDM_WinCmd` or `DDM_MirCmd` frames arrive for 2 s; then the bus is reconnected and normal frames resume. |
| Expected Behavior | After 100 ms (illustrative) without valid frames the DDM detects the communication loss, records DTC `U0140-87` (Lost Communication With Body Control Module) with snapshot data and requests the fail-safe reaction from the application SWCs (drives stopped, lock state held; window one-touch supervision also trips at 300 ms per `REQ-BODY-WIN-009` if communication stays lost). The DTC is reported via `19 02` and its snapshot via `19 04`. After communication returns and the configured fault-free cycles pass, the DTC is healed. |
| Fault Injection | Frames resume with a repeated alive counter (stale E2E) for 500 ms before fresh frames return. |
| Recovery | Stale frames do not clear the communication-loss condition; only fresh, E2E-valid frames for three consecutive cycles restore normal command handling and start the healing counter. |
| Linked Requirements | REQ-DDM-DIAG-017 |

#### SCN-DDM-DIAG-011: ECU reset and NVM persistence

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-011 |
| Title | ECU reset and NVM persistence |
| Preconditions | Extended session active; one DTC stored with snapshot; a recent coding write and a window position learn completed; pending NVM write in progress. |
| Trigger | Tester sends `11 01` (hard reset); power is removed 10 ms after the positive response. |
| Expected Behavior | The positive response `51 01` is transmitted before the reset; pending NVM writes are flushed; reset reason is stored; after reboot the DTC, snapshot, coding and learned position are intact and consistent. |
| Fault Injection | Power is removed during the NVM write before the reset completes. |
| Recovery | CRC/protection detects the interrupted block; the module boots with the previous valid block or marks the block invalid and reports an NVM fault DTC; no partially written configuration is applied. |
| Linked Requirements | REQ-DDM-DIAG-007, REQ-DDM-DIAG-019 |

#### SCN-DDM-DIAG-012: Internal self-test and internal fault DTC

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-DIAG-012 |
| Title | Internal self-test and internal fault DTC |
| Preconditions | Module powered up, supply 13.5 V, NVM DTC memory clear. |
| Trigger | On a bench ECU, RAM/ROM checksum failure is simulated at startup; on a second run, the watchdog alive supervision fails during operation. |
| Expected Behavior | Start-up self-test detects the RAM/ROM failure, records the internal-fault DTC, keeps the module in a fail-safe state (actuators off, no normal lock/window/mirror operation) and reports the DTC via 0x19 after the tester connects; a watchdog failure triggers the watchdog reset, the reset reason is stored and the internal-fault DTC is recorded after reboot. |
| Fault Injection | RAM/ROM fault clears and the module is reset; then the fault disappears completely. |
| Recovery | After a reset with a passing self-test the module returns to normal operation; the internal-fault DTC heals after the configured fault-free cycles (or is cleared by an authorized tester after repair). |
| Linked Requirements | REQ-DDM-DIAG-020 |

## 7. Internal Data and Error Handling

**Key state variables:** `diagSession` (`DEFAULT`, `EXTENDED`, `PROGRAMMING`), `securityLevel`, `securityAttempts`, `securityLockoutTimer`, `s3Timer`, `rxBuffer` (LIN TP reassembly), `txBuffer`, `routineState` (`IDLE`, `RUNNING`, `STOPPING`), `routineId`, `routineTimer`, `dtcMemory[]` (code, status byte, occurrence counter, snapshot, extended data, aging counter), `commLossActive`, `commLossTimer`, `lastAliveCounter`, `resetReason`, `nvmDtcBlock`, `nvmCodingBlock`.

**DTC catalogue (illustrative - final DTC numbers are OEM-assigned per SAE J2012-DA / OEM diagnostic specification):**

| DTC (illustrative) | Description | Detection source | Debounce | Reaction | Healing |
|---|---|---|---|---|---|
| `U0140-87` | Lost communication with body control module (BCM): body LIN schedule/command frames missing | `IF-DDM-DIAG-007` communication monitor | 100 ms (3 missed 20 ms frames, illustrative) | No new drives, fail-safe request to application SWCs, snapshot stored | Fresh valid frames + configured fault-free cycles |
| `B1A00-11/-12/-13` | Door lock motor circuit short to ground, short to battery or open, and stall | `IF-DDM-DIAG-002` from `SWC-DDM-LOCK` | 100 ms + stall detection 20 ms (illustrative) | Outputs off, state held, failure reported to BCM | Fault-free cycles after fault absent |
| `B0B02` | Window motor circuit short, open load or overcurrent/stall | `IF-DDM-DIAG-002` from `SWC-DDM-WIN` | 100 ms (hardware-level latch 10 ms, illustrative) | Outputs off, auto-up inhibited if sensing chain affected | Fault-free cycles after fault absent |
| `B0A10` | Window Hall sensor circuit fault: no edges while driven, stuck level or speed implausible versus current | `IF-DDM-DIAG-002` from `SWC-DDM-WIN` | 100 ms / no-edge timeout (illustrative) | Stop motor, `PosValid = false`, auto-up inhibited | Self-test pass, learn routine, fault-free cycles |
| `B0F01` | Anti-pinch protection triggered, reversal limit exceeded, or anti-pinch availability/self-test fault | `IF-DDM-DIAG-002` from `SWC-DDM-WIN` | Reversal event recorded at event; availability fault debounced 100 ms | Reversal counter incremented; `antiPinchAvailability = false` and auto-up inhibited on sensing/self-test fault | Self-test pass at next wake + fault-free cycles; event memory per OEM policy |
| `B0C10` | Window normalization required: position invalid after NVM checksum failure, battery disconnect, Hall fault or position plausibility failure | `IF-DDM-DIAG-002` from `SWC-DDM-WIN` | On position loss | `PosValid = false`, one-touch auto-up inhibited, manual and learn routine available | Successful learn routine |
| `B0E01` | Window motor/H-bridge thermal protection active: I^2t model limit, driver thermal shutdown or repeated-reversal limit | `IF-DDM-DIAG-002` from `SWC-DDM-WIN` | At thermal threshold | Motor off, auto-up inhibited until cool-down | Cool-down hysteresis below recovery threshold + clear cycles |
| `B1A01-11/-12/-13` | Mirror X/Y adjust motor circuit short to ground, short to battery or open, and stall | `IF-DDM-DIAG-002` from `SWC-DDM-MIR` | 100 ms (illustrative) | Axis stopped, `MirFault`, mirror held in visible position | Fault-free cycles after fault absent |
| `B1A02` | Mirror fold motor circuit open/short, end-stop timeout or stall | `IF-DDM-DIAG-002` from `SWC-DDM-MIR` | 100 ms / fold end-stop timeout 10 s (illustrative) | Fold stopped, auto-fold inhibited, `FoldState = FAULT` | Fault-free cycles + valid fold/unfold |
| `B1A03-1C/-29` | Mirror position sensor out of range or invalid | `IF-DDM-DIAG-002` from `SWC-DDM-MIR` | 100 ms (illustrative) | `PosValid = false`, auto-fold inhibited | Sensor plausible + fault-free cycles |
| `B1A04-11/-12/-13` | Mirror heater grid short to ground/battery, open load or over-temperature | `IF-DDM-DIAG-002` from `SWC-DDM-MIR` | 100 ms (illustrative) | Heater off | Fault-free cycles after fault absent |
| `B1A11-62` | Door latch switch signal compare failure: implausible or stuck combination (half-latch and full-latch together, ajar disagreeing with latch switches) | `IF-DDM-DIAG-002` from `SWC-DDM-LOCK` | 100 ms bounce timeout / 500 ms contradiction (illustrative) | Fail-safe `DoorAjar = true`, `LatchFault`, walk-away veto, deadlock refused | Plausible switches for 500 ms + fault-free cycles |
| `B1A10-11/-12/-13` | Door latch, ratchet or ajar switch circuit short to ground, short to battery or open | `IF-DDM-DIAG-002` from `SWC-DDM-LOCK` | 500 ms continuous (illustrative) | Fail-safe `DoorAjar = true`, walk-away veto | Fault absent + plausible switch readings + cycles |
| `P0562-00` | Supply voltage out of range / low voltage | Supply monitor + `IF-DDM-DIAG-002` | 100 ms (illustrative) | Drives and heater inhibited below 9 V / above 16 V, state held | Valid supply for 200 ms + fault-free cycles |
| `DDM-NVM-01` (illustrative placeholder, OEM code pending) | NVM / configuration integrity fault (CRC failure, interrupted write) | Self-test and NvM job status | At startup / write | Coding invalid -> limited operation, fault reported | Valid NVM write + reset |
| `DDM-INT-01` (illustrative placeholder, OEM code pending) | Internal ECU fault (RAM/ROM CRC, watchdog, ADC reference) | Self-test and watchdog | At startup / reset | Fail-safe state, actuators off | Reset with passing self-test |

**UDS service profile (illustrative OEM profile; confirm with ECU diagnostic specification / ODX):**

| Service | SID | Sessions | Security | Notes |
|---|---|---|---|---|
| DiagnosticSessionControl | 0x10 | Default, Extended, Programming (variant) | No | Extended enables write/routine/clear; S3 timeout 5000 ms default |
| ECUReset | 0x11 | Default, Extended, Programming | No (hard/key-off-on); OEM-dependent | Flush NVM, store reset reason, respond before reset |
| ClearDiagnosticInformation | 0x14 | Extended | Yes | Clear all or single DTC |
| ReadDTCInformation | 0x19 | Default, Extended | No | Subfunctions for status mask, snapshot, extended data, supported DTCs |
| ReadDataByIdentifier | 0x22 | Default, Extended | No | Identification, coding, active DTC summary DIDs |
| SecurityAccess | 0x27 | Extended (Programming) | No (seed/key itself) | Attempt counter and lockout in NVM |
| WriteDataByIdentifier | 0x2E | Extended | Yes | Variant coding and configuration DIDs |
| RoutineControl | 0x31 | Extended | Yes for actuator/EOL/calibration routines | Framework, actuator tests, EOL routines |
| TesterPresent | 0x3E | All | No | Keeps S3 alive; suppression bit supported |
| CommunicationControl / ControlDTCSetting | 0x28 / 0x85 | Extended | Yes (if implemented, OEM-dependent) | Optional; used during actuator tests or EOL |
| RequestDownload / TransferData / RequestTransferExit | 0x34-0x37 | Programming | Yes | Optional LIN-capable bootloader only; not exposed during normal operation |

**Error detection and reaction table:**

| Fault / condition | Detection | Reaction | Recovery | DTC event |
|---|---|---|---|---|
| Unknown SID / subfunction / DID / RID | Service dispatch | NRC 0x11 / 0x12 / 0x31 | Next valid request | No |
| Request in wrong session or without security | Service precondition check | NRC 0x7F/0x22/0x33 | Correct session/security | No |
| Malformed length or transport error | LIN TP length/PCI check | NRC 0x13, discard reassembly | Next valid request | No |
| Response delayed beyond P2 | Timing supervision | Send NRC 0x78 within P2Server_max, final response within P2* | Final response sent | No |
| Wrong security key | Key verification | NRC 0x35, increment attempt counter | Correct key resets counter; lockout timer expires | No |
| Security lockout active | Attempt counter + timer | NRC 0x36/0x37 | Timer expiry | No |
| Routine precondition violated | Precondition check | NRC 0x22, no actuator motion | Preconditions met and new request | No |
| Actuator fault during routine | `FaultEvent` / current monitor | Routine abort, actuator off, DTC stored | Fault healed and routine restarted | Yes (candidate) |
| NVM write failure / CRC error | NvM job status / CRC check | Report NRC 0x72 (generalProgrammingFailure) or internal fault, keep previous block | Successful retry or service repair | Yes (candidate) |
| Communication loss (LIN/BCM) | `CommAliveStatus` timeout 100 ms (lock/mirror), 300 ms window one-touch supervision | Record U0140-type DTC (`U0140-87`), fail-safe request to SWCs | Valid frames + healing cycles | Yes (`U0140-87`) |
| Internal self-test failure | RAM/ROM/watchdog/NVM/ADC check | Internal-fault DTC, fail-safe state, actuators off | Reset with passing self-test | Yes (candidate) |

## 8. Scheduling and Resource Notes

- **Task allocation (illustrative, Classic AUTOSAR):** diagnostic request handling and DCM callbacks in the 20 ms diagnostic runnable (WCET budget 500 us per request; routine supervision 1 ms tick, budget 50 us); DTC processing and NVM job scheduling in the 100 ms background runnable (WCET budget 300 us); transport reassembly in the LIN interrupt/DCM context; EOL routine supervision in the 10 ms application runnable.
- **Memory:** DTC memory with snapshots is the largest NVM consumer (for example 12 DTC entries * 16 bytes snapshot, illustrative, < 1 KB); RAM buffers for LIN transport requests and responses are small (for example two 16-byte buffers, illustrative). All memory is statically allocated.
- **NVM timing:** NVM writes are asynchronous; a DTC status update may take up to 50 ms (illustrative) and must complete before sleep; power-loss protection relies on CRC and double-buffered blocks. NVM write endurance must be considered in DTC debounce and healing design (do not write NVM on every occurrence without filtering - engineering assumption).
- **Timing over LIN:** diagnostic responses share the LIN schedule with application frames; a response may wait for its diagnostic slot. The DCM timing parameters must be configured so P2Server_max includes the slot wait or NRC 0x78 is sent; multi-frame responses (long DIDs/snapshots) use the LIN transport segmentation and may need several schedule cycles within P2*Server_max.
- **Freedom from interference:** `SWC-DDM-DIAG` is QM, but it can request actuator overrides in ASIL B (illustrative) window control. The `ActuatorOverrideAllowed` signal and routine request interface are validated in the safety partition, and a DIAG failure or hang must not block the 1 ms anti-pinch loop. Memory and timing protection isolate the partitions per `REQ-BODY-SYS-026`.

## 9. Verification

- **Unit tests:** UDS service dispatch and negative response codes, session/S3 timer, security access seed/key and lockout, DTC status byte transitions and aging/healing, snapshot storage, routine state machine and timeout, DID/coding validation, transport reassembly and timeout.
- **SIL tests:** ISO 14229-1 service conformance with a UDS simulator, fault-injection model of all `FaultEvent` sources, DTC-to-scenario coverage, operation-cycle counter across sleep/wake/reset.
- **HIL tests:** UDS over LIN via a BCM/gateway simulator or real BCM, timing measurement of P2/P2*/S3 over the LIN schedule, 0x27 security tests, 0x2E coding and readback, 0x31 actuator test and EOL routines, 0x14/0x19/0x11 tests, U0140-type communication-loss detection and healing, NVM power-loss during writes, open/short/Hall fault injection on every motor circuit, self-test fault injection.
- **Vehicle / production tests:** workshop scan-tool read/clear DTC, actuator tests, walk-away lock lost-communication scenario, EOL sequence on pilot production hardware.
- **Security testing:** penetration test of diagnostic surface (seed/key weakness per ISO/SAE 21434 and UN R155 context; see [UDS services page](../../../book/03-platform/diagnostics/uds-services.md) section on security), gateway routing and firewall checks.
- **Traceability to tests:** see [requirements-trace.md](../requirements-trace.md).

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-SYS-012` (UDS service support) | REQ-DDM-DIAG-001, REQ-DDM-DIAG-002, REQ-DDM-DIAG-004, REQ-DDM-DIAG-012, REQ-DDM-DIAG-014, REQ-DDM-DIAG-019 | SCN-DDM-DIAG-001, SCN-DDM-DIAG-002, SCN-DDM-DIAG-007, SCN-DDM-DIAG-008, SCN-DDM-DIAG-011 | UTP-DDM-DIAG-001, ITP-DDM-DIAG-001, HIL-DDM-DIAG-001 |
| `REQ-BODY-SYS-013` (DTC storage, snapshot and healing) | REQ-DDM-DIAG-005, REQ-DDM-DIAG-007, REQ-DDM-DIAG-008, REQ-DDM-DIAG-015, REQ-DDM-DIAG-016, REQ-DDM-DIAG-017, REQ-DDM-DIAG-020 | SCN-DDM-DIAG-003, SCN-DDM-DIAG-004, SCN-DDM-DIAG-009, SCN-DDM-DIAG-010, SCN-DDM-DIAG-012 | UTP-DDM-DIAG-002, ITP-DDM-DIAG-002, HIL-DDM-DIAG-003 |
| `REQ-BODY-SYS-014` (diagnostic access control and actuator override) | REQ-DDM-DIAG-006, REQ-DDM-DIAG-009, REQ-DDM-DIAG-010, REQ-DDM-DIAG-011, REQ-DDM-DIAG-012, REQ-DDM-DIAG-013 | SCN-DDM-DIAG-005, SCN-DDM-DIAG-006, SCN-DDM-DIAG-007 | ITP-DDM-DIAG-003, penetration test |
| `REQ-BODY-SYS-015` (diagnostic timing and session) | REQ-DDM-DIAG-001, REQ-DDM-DIAG-003, REQ-DDM-DIAG-018 | SCN-DDM-DIAG-001 | HIL timing test, UDS conformance test |
| `REQ-BODY-SYS-020` (signal timeout and invalid-value handling) | REQ-DDM-DIAG-017 | SCN-DDM-DIAG-010, SCN-BODY-SYS-020 | ITP-DDM-DIAG-004, HIL-DDM-DIAG-006 |
| `REQ-BODY-SYS-027` (safe state on actuator fault) | REQ-DDM-DIAG-013, REQ-DDM-DIAG-015, REQ-DDM-DIAG-016, REQ-DDM-DIAG-020 | SCN-DDM-DIAG-007, SCN-DDM-DIAG-009, SCN-DDM-DIAG-012 | ITP-DDM-DIAG-005, HIL-DDM-DIAG-005 |
| `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` (cybersecurity, secure boot) | REQ-DDM-DIAG-009, REQ-DDM-DIAG-010, REQ-DDM-DIAG-020 | SCN-DDM-DIAG-005, SCN-DDM-DIAG-012 | Security analysis, penetration test |
| `REQ-BODY-SYS-029` (variant coding and configuration integrity) | REQ-DDM-DIAG-004, REQ-DDM-DIAG-011, REQ-DDM-DIAG-014 | SCN-DDM-DIAG-006, SCN-DDM-DIAG-008 | HIL coding/power-loss test |
| `REQ-BODY-WIN-002` (anti-pinch force limit and reversal), `REQ-BODY-WIN-007` (Hall and motor circuit fault reaction) | REQ-DDM-DIAG-016, REQ-DDM-DIAG-020 | SCN-DDM-DIAG-009, SCN-DDM-DIAG-012, SCN-BODY-WIN-002, SCN-BODY-WIN-004 | HIL fault injection, DTC test |
| `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013`, `SCN-BODY-SYS-014`, `SCN-BODY-SYS-015` | All requirements above | SCN-DDM-DIAG-001 to SCN-DDM-DIAG-012 | See [requirements-trace.md](../requirements-trace.md) |

## 11. References

- [ISO 14229-1:2026 - Unified diagnostic services (UDS), Part 1: Application layer](https://www.iso.org/standard/87962.html) - UDS services, DTC status byte, sessions, security access, timing parameters (normative); accessed 2026-12-25.
- [ISO 14229-7:2022 - UDS on LIN (UDSonLIN)](https://www.iso.org/standard/81381.html) - diagnostic transport and class I/II/III slaves (normative); accessed 2026-12-25.
- [ISO 14229-7:2022 sample PDF](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf) and [py-uds - Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) - LIN diagnostic frames 0x3C/0x3D, NAD, PCI, diagnostic classes; accessed 2026-12-25.
- [ISO 15765-2 on Wikipedia](https://en.wikipedia.org/wiki/ISO_15765-2) and the repository [UDS services page](../../../book/03-platform/diagnostics/uds-services.md) - ISO-TP segmentation concept, P2/P2*/S3 defaults, UDS service profile; accessed 2026-12-25.
- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - LIN diagnostic frames, sleep and wake behaviour (normative specification); accessed 2026-12-25.
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR SWS Diagnostic Communication Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) / [Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - DCM/DEM platform concepts; accessed 2026-12-25.
- [Generic DTC U0140 - Lost Communication With Body Control Module](https://repairpal.com/OBD-II-Code-U0140-lost-communication-with-body-control-module) - generic network DTC recorded by receiving nodes; accessed 2026-12-25.
- [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN Regulation No. 155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf), [UN Regulation No. 156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) - cybersecurity and software-update management context; accessed 2026-12-25.
- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) - functional safety vocabulary and ASIL context; accessed 2026-12-25.
- [Body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body traceability overview](../../../book/02-domains/body/04-requirements/traceability.md) - `REQ-BODY-SYS-*` definitions used above; accessed 2026-12-25.
- [DTC and AUTOSAR DEM/DCM](../../../book/03-platform/diagnostics/dtc-and-dem.md) - DTC lifecycle and DEM/CBM concepts; accessed 2026-12-25.
- [Body diagnostics page](../../../book/02-domains/body/07-diagnostics/README.md) and [DTC catalogue](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) - illustrative DTC codes (`U0140-87`, `B1A11-62`, `B1A10-11/-12/-13`, `B1A00-11/-13`, `B0A10`, `B0C10`, `B0F01`, `B0B02`, `B0E01`, `B1A01`, `B1A02`, `B1A03`, `B1A04`, `P0562-00`) and healing criteria; codes must be finalized in the OEM diagnostic specification; accessed 2026-12-25.
- Body function pages: [door-control.md](../../../book/02-domains/body/03-functions/door-control.md), [window-control.md](../../../book/02-domains/body/03-functions/window-control.md), [mirror-control.md](../../../book/02-domains/body/03-functions/mirror-control.md), [access-and-security.md](../../../book/02-domains/body/03-functions/access-and-security.md); accessed 2026-12-25.
- [Body interfaces matrix](../../../book/02-domains/body/06-interfaces/interface-matrix.md) - body interface context including the door modules; accessed 2026-12-25.
