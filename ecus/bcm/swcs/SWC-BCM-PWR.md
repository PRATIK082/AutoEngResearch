# SWC-BCM-PWR: BCM Power Mode and Wake Management Software Component

**SWC ID:** `SWC-BCM-PWR` | **ECU:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](../README.md) - [BCM architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [ECU catalogue](../../README.md) - Body [power modes](../../../book/01-vehicle-ee-architecture/power-modes.md)

<!-- Template: templates/swc-template.md -->

## 1. Purpose and Responsibilities

`SWC-BCM-PWR` runs on the Body Control Module (`ECU-BODY-BCM`) and owns the BCM side of body power management: derivation and distribution of the body power mode, deterministic sleep entry, wake validation and wake-reason handling, battery voltage monitoring, cold-crank and low-voltage load shedding, transport mode, network-management coordination and quiescent-current control. It publishes the body power mode to all BCM SWCs over RTE and to the body ECUs/zone controller over CAN FD (`IF-BCM-PWR-001`), drives the LIN master sleep/wake commands (`IF-BCM-PWR-005`) and commands the SBC low-power state.

The SWC explicitly **does not**:

- decide torque, READY or charging state (owned by `ECU-PTW-VCU`); it consumes the vehicle power-mode request (`IF-BCM-PWR-002`);
- implement the AUTOSAR CAN NM algorithm itself (CanNm/ComM provide the NM state; this SWC requests network hold/release through `IF-BCM-PWR-004`);
- perform ECU reset control and OS shutdown internals (EcuM/BswM/WdgM);
- perform UDS protocol handling (owned by `SWC-BCM-DIAG`); it accepts transport-mode and keep-awake requests from it;
- provide zonal power distribution switching (owned by `ECU-ZONE-ZCU`).

**Upstream body requirements and scenarios:** `REQ-BODY-SYS-001` to `REQ-BODY-SYS-010`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029`, with body scenarios `SCN-BODY-SYS-001` to `SCN-BODY-SYS-005`, `-007`, `-008`, `-022`, `-023`, `-029` (see the [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)).

**ASIL note:** the power-mode functions are QM in the body baseline; they interact with ASIL-tagged functions through the requirement that outputs stay in safe states across resets, supply drops and crank (`REQ-BODY-SYS-027`). The power-supply requirements follow ISO 16750-2:2023 ([ISO](https://www.iso.org/standard/76119.html), accessed 2026-12-25).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P-VehPowerReq` | `VehPowerReqType` (requested mode OFF/ACC/RUN, READY, charging, crank request) via `IF-BCM-PWR-002` | VCU over CAN FD | Event + 20 ms (illustrative) | Timeout -> hold current mode, no unintended crank, DTC |
| `P-IgnitionSwitch` | `bool` KL15 / start-button state via `IF-BCM-PWR-003` | `IoHwAb` / SBC | Event, debounce 20 ms (illustrative) | Logical ignition state, not necessarily a physical terminal |
| `P-WakeFlags` | `WakeReasonType` (door handle, RKE, CAN wake frame, LIN wake, charger, timer) via `IF-BCM-PWR-003` | SBC | Event (latched before MCU reset) | Wake reason is read once after boot and stored for diagnostics |
| `P-BatteryVoltage` | `uint16` mV KL30, `int8` board temperature via `IF-BCM-PWR-006` | ADC (`IoHwAb`) | 10 ms (illustrative) | Filtered; undervoltage below 9 V debounced 100 ms (illustrative) |
| `P-NmState` | `NmStateType` (Bus-Sleep, Prepare Bus-Sleep, Repeat Message, Normal Operation, Ready Sleep) via `IF-BCM-PWR-004` | ComM/CanNm (BSW) | Event | NO_COMMUNICATION for 5 s enables sleep entry (illustrative) |
| `P-ChargingStatus` | `bool` charging / plug connected (part of `IF-BCM-PWR-002`) | VCU/charger via CAN FD | 100 ms (illustrative) | Charging can wake and keep the network awake |
| `P-LoadRequests` | `LoadRequestType` aggregate (lighting, wiper, seat heating, welcome, interior) | `SWC-BCM-LIGHT`, `SWC-BCM-WIPER`, `SWC-BCM-DOOR`, seat request via CAN FD | Event + 100 ms | Used for load shedding and network-hold decisions |
| `P-DiagControl` | `DiagPowerReqType` (transport mode enter/exit, keep-awake request) via `IF-BCM-DIAG-006` | `SWC-BCM-DIAG` over RTE | Event | Keep-awake refreshed while a non-default diagnostic session is active; transport mode accepted only after authentication/standstill check by DIAG |
| `P-PowerStatusFb` | `PowerStatusType` (current mode, voltage class, transport flag, wake reason) | Internal / SBC / DEM | Event + 100 ms | Used by `SWC-BCM-DIAG` and published to the body bus |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P-PowerMode` | `BodyPowerModeType` (OFF, ACC, RUN, CRANK, SLEEP, WAKE, AFTER_RUN, LOW_VOLTAGE, TRANSPORT) | All BCM SWCs over RTE | Event + 100 ms heartbeat | Safe default on invalid/timeout: treat as OFF/SLEEP; hazard stays available |
| `P-BodyPowerModeTx` | `BodyPowerModeFrameType` (body power mode, wake reason, transport flag) via `IF-BCM-PWR-001` | Body ECUs / zone controller over CAN FD | Event + 100 ms heartbeat (illustrative) | Mode distribution target 200 ms (`REQ-BODY-SYS-001`); receivers supervise timeout |
| `P-NmRequest` | `bool` network requested via `IF-BCM-PWR-004` | ComM/CanNm | Event | Requested only while a local network request exists; released within 500 ms after last request withdrawn |
| `P-LinSleepWake` | `LinCmdType` (wake, go-to-sleep, schedule select) via `IF-BCM-PWR-005` | LinIf/LIN master | Event | LIN slaves woken selectively; go-to-sleep after network release |
| `P-SbcControl` | `SbcModeType` (normal, standby, sleep, reset request) | SBC driver / `IoHwAb` | Event | Commanded only after shutdown tasks and NVM save complete |
| `P-LoadShed` | `LoadShedType` (shed welcome, interior, washer, seat heating, comfort) | `SWC-BCM-LIGHT`, `SWC-BCM-WIPER`, `SWC-BCM-DOOR`, consumers via CAN FD | Event | Never sheds hazard warning, required exterior lighting or door safe state |
| `P-ShutdownReq` | `bool` shutdown / reset request | EcuM/BswM | Event | Issued after NVM save and bus release |
| `P-PowerEvents` | `DemEventType` (undervoltage, overvoltage, wake/sleep anomaly, NM timeout) | DEM via RTE | Event | Debounced before DTC confirmation |

### Interface identifiers owned by this SWC

| Interface ID | Port | Protocol / medium | Counterpart | Content | Cycle / timeout |
|---|---|---|---|---|---|
| `IF-BCM-PWR-001` | `P-BodyPowerModeTx` | CAN FD frame | BCM -> body ECUs/zone controller | Body power mode (OFF, ACC, RUN, CRANK, SLEEP, WAKE), wake reason, transport mode flag | Event + 100 ms heartbeat (illustrative); distribution within 200 ms (`REQ-BODY-SYS-001`) |
| `IF-BCM-PWR-002` | `P-VehPowerReq` | CAN FD frame | VCU -> BCM | Requested vehicle power mode, READY, charging state, crank request | Event + 20 ms (illustrative); timeout -> hold mode |
| `IF-BCM-PWR-003` | `P-IgnitionSwitch`, `P-WakeFlags` | Hardwired inputs via SBC | Ignition/KL15, start button, door handle, RKE, charger plug, RTC timer -> SBC -> BCM | Ignition state and wake reason | Event; debounced in SBC |
| `IF-BCM-PWR-004` | `P-NmState`, `P-NmRequest` | AUTOSAR CAN NM PDUs (CanNm-compatible) | ComM/CanNm <-> BCM | Network request/release, NM state | Per NM configuration (illustrative 500 ms cycle) |
| `IF-BCM-PWR-005` | `P-LinSleepWake` | LIN master commands | BCM -> LIN slaves | Go-to-sleep, wake-up, schedule switch | Event |
| `IF-BCM-PWR-006` | `P-BatteryVoltage` | Hardwired ADC | KL30 voltage divider, board temperature -> BCM | Battery voltage, board temperature | 10 ms (illustrative) |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Sleep: battery connected and self-test passed
    Sleep --> Wake: SBC wake event valid
    Wake --> Sleep: wake source invalid and no request
    Wake --> Acc: unlock or accessory request
    Wake --> Run: ignition on or remote start
    Acc --> Run: ignition on
    Run --> Crank: crank request from VCU
    Crank --> Run: engine started or crank ended
    Run --> AfterRun: power mode released
    Acc --> AfterRun: accessory timeout or lock
    AfterRun --> Sleep: NVM saved and network NO_COMMUNICATION for 5 s
    AfterRun --> LowVoltage: KL30 below 9 V debounced
    Run --> LowVoltage: KL30 below 9 V debounced 100 ms
    Crank --> LowVoltage: KL30 below 9 V debounced 100 ms
    LowVoltage --> Run: KL30 above 11 V debounced 500 ms
    LowVoltage --> AfterRun: power mode released
    Sleep --> Transport: transport mode entry in extended session
    Transport --> Sleep: transport mode exit
```

- **Initial state:** `Off`; after battery connection and self-test the SWC publishes SLEEP when the CAN NM state is NO_COMMUNICATION with no local wake request and the SBC has entered its low-power configuration.
- **State mapping:** `Off` -> OFF; `Sleep` -> SLEEP; `Wake` -> WAKE; `Acc` -> ACC; `Run`/`Crank` -> RUN/CRANK; `AfterRun` -> AFTER_RUN; `LowVoltage` -> LOW_VOLTAGE; `Transport` -> SLEEP with the transport-mode flag set (or ACC where the OEM requires).
- **Transitions and timers:** every externally visible mode change is published over RTE and `IF-BCM-PWR-001` within 200 ms (illustrative, `REQ-BODY-SYS-001`). Entry to `AfterRun` starts the shutdown sequence (NVM save, LIN go-to-sleep, NM release). Sleep entry requires no local wake source and 5 s of NO_COMMUNICATION, then completes within 1 s (`REQ-BODY-SYS-002`). Crank has a maximum duration timer; if the VCU does not report engine start before timeout, the SWC returns to `Run` and records a DTC event (illustrative 5 s).
- **LowVoltage:** entered when filtered KL30 stays below 9 V for 100 ms (illustrative; lower edge of the ISO 16750-2 code C 9 V to 16 V operating range); left when KL30 stays above 11 V for 500 ms (illustrative hysteresis). Entering `LowVoltage` triggers `P-LoadShed`, inhibits diagnostic/update routines that need NVM writes and issues a DEM event.
- **Transport:** entered and left only via authenticated diagnostic request from `SWC-BCM-DIAG` at standstill; the flag is stored in NVM so it survives power cycles. Comfort functions are disabled, safety-related outputs and diagnostics stay active (`REQ-BODY-SYS-014`, `REQ-BODY-SYS-029`).
- **Wake validation:** on wake, the SWC reads the latched wake reason from the SBC. A wake source that is no longer present and has no accompanying request returns to `Sleep` after the debounce window. Non-matching CAN traffic must not cause a wake (`REQ-BODY-SYS-004`); the transceiver performs selective wake filtering in hardware.
- **Network requests:** `P-NmRequest` is asserted when the BCM has a local network demand (active function, diagnostic keep-awake, wake in progress, alarm active, charging) and withdrawn within 500 ms after the last local request disappears (`REQ-BODY-SYS-023`).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant SBC as SBC and wake inputs
    participant PWR as SWC-BCM-PWR
    participant NM as ComM and CanNm
    participant LIN as LIN master
    participant ECU as Zone controller and body ECUs
    participant VCU as VCU - CAN FD
    SBC->>PWR: Wake event and latched wake reason via IF-BCM-PWR-003
    PWR->>PWR: Boot, validate wake source, restore NVM
    PWR->>NM: Request network through IF-BCM-PWR-004
    PWR->>LIN: Wake selected LIN slaves via IF-BCM-PWR-005
    PWR->>ECU: IF-BCM-PWR-001 body power mode WAKE
    VCU->>PWR: IF-BCM-PWR-002 request ACC or RUN
    PWR->>ECU: IF-BCM-PWR-001 body power mode ACC or RUN
    alt Ignition off and no local request remains
        PWR->>NM: Release network after last local request withdrawn
        PWR->>LIN: Go-to-sleep command to LIN slaves
        PWR->>PWR: Save NVM data and command SBC low-power mode
        PWR->>ECU: IF-BCM-PWR-001 body power mode SLEEP
    else Supply below 9 V debounced
        PWR->>ECU: Load-shed request and LOW_VOLTAGE indication
    else Diagnostic session active
        PWR->>PWR: Hold network via keep-awake request from SWC-BCM-DIAG
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-BCM-PWR-001` Power mode transition | VCU power-mode request, ignition or wake event | Validate request -> derive body power mode -> publish over RTE and CAN FD -> apply load enables/shedding | Body power mode distributed within 200 ms, all ECUs consistent |
| `UC-BCM-PWR-002` Deterministic sleep entry | Ignition off, no local requests, CAN NM NO_COMMUNICATION for 5 s | Park outputs -> save NVM -> LIN go-to-sleep -> release CAN NM -> command SBC low-power mode | BCM in SLEEP within 1 s after the 5 s condition, current at sleep budget |
| `UC-BCM-PWR-003` Wake from sleep | Door handle, RKE, CAN wake frame, charging or timer | SBC validates wake -> boot -> restore NVM -> publish WAKE -> join network -> wake needed LIN slaves -> follow VCU request | Ready within 100 ms, last valid configuration restored before first actuation |
| `UC-BCM-PWR-004` Low-voltage load shedding | KL30 below 9 V debounced, or cold-crank profile | Enter LowVoltage/Crank -> shed non-essential loads -> keep safe outputs -> inhibit NVM/diagnostic writes -> recover on voltage return | No unintended actuation, configuration/DTCs preserved, normal operation within 500 ms after recovery |
| `UC-BCM-PWR-005` Transport mode | Authenticated diagnostic request at standstill | Verify request came from DIAG -> store transport flag -> disable comfort functions -> keep safety/diagnostics | Transport mode persists across power cycles and is exited only by authenticated request |
| `UC-BCM-PWR-006` Quiescent-current monitoring | SLEEP entry, wake event | Log sleep entry/exit time, wake reason, wake count in NVM/DEM data | Sleep anomalies visible in diagnostics |

### Use case detail: `UC-BCM-PWR-002` Deterministic sleep entry

- **Actor(s):** vehicle power mode owner (VCU/ignition), CAN network management; supporting: `SWC-BCM-DIAG`, SBC, LIN slaves.
- **Goal:** the BCM enters its lowest-power sleep state deterministically when the vehicle is parked and no wake source or network request is active.
- **Preconditions:** vehicle in AFTER_RUN or ACC with no active driving function; no active non-default diagnostic session; no alarm active; no door ajar; charging inactive; CAN NM state transitions to NO_COMMUNICATION.
- **Trigger:** the last local network request is withdrawn and the CAN NM state remains NO_COMMUNICATION for 5 s (illustrative).
- **Main Success Scenario:**
  1. `SWC-BCM-PWR` withdraws `P-NmRequest` within 500 ms after the last local request is gone.
  2. After the shutdown tasks and NVM save are complete, it sends the LIN go-to-sleep command via `IF-BCM-PWR-005`.
  3. When CAN NM has been in NO_COMMUNICATION for at least 5 s and no local wake source is active, it commands the SBC low-power mode through `P-SbcControl` and publishes body power mode SLEEP.
  4. The MCU enters standby/deep-sleep; the measured board current reaches the sleep budget (`REQ-BODY-SYS-005`).
- **Alternative Scenarios:**
  - **A1 - Wake source reappears before sleep:** a door handle, RKE or CAN wake frame is detected; the sequence restarts at WAKE and the network is re-requested.
  - **A2 - Diagnostic keep-awake active:** `SWC-BCM-DIAG` holds `P-DiagControl`; sleep entry is postponed until the session ends or S3 times out (`REQ-BODY-SYS-015`).
  - **A3 - Door ajar or alarm active:** `SWC-BCM-DOOR` holds `P-AccessWake`; the BCM stays awake and the network is not released.
- **Fault Scenarios:**
  - **F1 - CAN NM never reaches NO_COMMUNICATION:** a node keeps requesting the network; the BCM does not sleep and records a network-management anomaly DTC (where configured).
  - **F2 - LIN slave does not confirm sleep:** after the confirmation timeout (illustrative) the SWC proceeds with SBC sleep if the LIN wake path is configured, and records the LIN slave fault.
  - **F3 - NVM save fails or is interrupted:** sleep entry is aborted, the BCM stays in AFTER_RUN, retries the save and sets an NVM DTC; coding checksum fallback applies at next boot (`REQ-BODY-SYS-029`).
- **Postconditions:** success - BCM in SLEEP, current within budget, wake circuits armed; failure - BCM stays awake or records a DTC, no data corruption.
- **Linked Requirements and Scenarios:** `REQ-BCM-PWR-002`, `REQ-BCM-PWR-005`, `REQ-BCM-PWR-008`; `SCN-BCM-PWR-002`, `SCN-BCM-PWR-005`; body `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`, `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005`.
- **Notes:** the 5 s and 1 s values are the illustrative values of `REQ-BODY-SYS-002`; the current budget is in [working-concept.md](../working-concept.md#2-power-supply-architecture-and-power-budget).

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| `REQ-BCM-PWR-001` | Body power mode derivation and distribution | The SWC shall derive the BCM power state from `IF-BCM-PWR-002`, ignition/wake inputs and the CAN NM state, publish the body power mode (OFF, ACC, RUN, CRANK, SLEEP, WAKE) over RTE and `IF-BCM-PWR-001`, and apply every commanded mode transition to the BCM and downstream body ECUs within 200 ms (illustrative). | A single consistent body power mode across ECUs prevents lost or spurious commands between body functions. | QM | `REQ-BODY-SYS-001` | HIL test, bench state-machine test, timing measurement | `SCN-BCM-PWR-001` | Draft |
| `REQ-BCM-PWR-002` | Deterministic sleep entry | When no local wake source is active and the CAN NM state is NO_COMMUNICATION for at least 5 s (illustrative), the SWC shall save NVM data, send the LIN go-to-sleep command, command the SBC low-power mode and complete sleep entry within 1 s (illustrative). | Deterministic sleep entry is required for low quiescent current and a predictable parked-vehicle state. | QM | `REQ-BODY-SYS-002` | Bench power measurement, HIL network-management test, vehicle quiescent-current test | `SCN-BCM-PWR-002` | Draft |
| `REQ-BCM-PWR-003` | Wake response and function restoration | On a valid wake event, the SWC shall publish WAKE, request the network and have the BCM ready to accept and execute network commands within 100 ms (illustrative), with the last valid non-volatile configuration restored before the first actuation. | Fast wake lets the driver unlock, light and start the vehicle without noticeable delay. | QM | `REQ-BODY-SYS-003` | HIL wake-source matrix and response-time measurement, vehicle test | `SCN-BCM-PWR-003` | Draft |
| `REQ-BCM-PWR-004` | Selective wake and partial networking | The SWC shall not request a network wake or wake LIN slaves for non-matching traffic, shall wake only on a configured local wake source or a wake-up frame accepted by the CAN partial-networking transceiver, and shall keep unaffected LIN segments asleep. | Selective wake avoids unnecessary wake-ups and quiescent-current drain. | QM | `REQ-BODY-SYS-004` | HIL partial-networking test, bench test | `SCN-BCM-PWR-003`, `SCN-BCM-PWR-005` | Draft |
| `REQ-BCM-PWR-005` | Quiescent-current control and budget monitoring | The SWC shall command the SBC, transceiver and load drivers into their lowest-power configuration in SLEEP so the BCM meets its allocated quiescent-current budget (illustrative 100 uA at 12 V and 23 degC), and shall record sleep/wake times, wake reasons and wake counts for diagnostics. | Battery drain while parked is a primary customer complaint and a design budget across the body domain. | QM | `REQ-BODY-SYS-005` | Bench power measurement at 12 V and 23 degC, vehicle quiescent-current test | `SCN-BCM-PWR-002` | Draft |
| `REQ-BCM-PWR-006` | Battery voltage monitoring and reset behaviour | The SWC shall monitor KL30 every 10 ms (illustrative), classify the supply against the 9 V to 16 V operating range, detect undervoltage/overvoltage with debounce (100 ms illustrative), and ensure the reset sequence causes no unintended lock, unlock, window, seat, wiper or lighting actuation and re-establishes normal operation afterwards. | Body ECUs must operate across the defined supply range and stay safe through voltage dips and resets. | QM | `REQ-BODY-SYS-006`; `REQ-BODY-SYS-007` | HIL voltage-profile test, reset fault-injection test | `SCN-BCM-PWR-004` | Draft |
| `REQ-BCM-PWR-007` | Cold-crank load shedding and recovery | During the starting profile, the SWC shall keep outputs in a defined safe state, shed non-essential loads (welcome lighting, interior lighting, washer pump, seat heating requests), preserve stored configuration and DTCs, and resume normal operation within 500 ms (illustrative) after the supply returns to the normal range. | Cranking causes deep voltage sags; shedding protects the battery and critical functions without losing data. | QM | `REQ-BODY-SYS-008` | HIL cold-crank profile test, bench test | `SCN-BCM-PWR-004` | Draft |
| `REQ-BCM-PWR-008` | Network management and coordinated sleep | The SWC shall request the CAN network through `IF-BCM-PWR-004` only while a local network request exists, release it within 500 ms (illustrative) after the last local request is withdrawn, and handle bus-off and NM timeouts without keeping the bus awake indefinitely. | Coordinated network management ensures no single ECU keeps the body bus awake and saves battery energy. | QM | `REQ-BODY-SYS-023`; `REQ-BODY-SYS-022` | HIL network-management test, bench test, bus-off test | `SCN-BCM-PWR-002`, `SCN-BCM-PWR-005` | Draft |
| `REQ-BCM-PWR-009` | Transport mode management | The SWC shall enter or exit transport mode only on an authenticated diagnostic request from `SWC-BCM-DIAG` at standstill, store the transport flag in NVM, disable comfort functions while in transport mode, and keep safety-related outputs and diagnostics functional. | Transport mode protects the battery and vehicle during logistics while preserving safety and serviceability. | QM | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-029` | HIL test, diagnostic integration test, NVM power-cycle test | `SCN-BCM-PWR-006` | Draft |
| `REQ-BCM-PWR-010` | Low-voltage load shedding and degradation | When filtered KL30 stays below 9 V for 100 ms (illustrative), the SWC shall issue load-shed requests for non-essential loads, keep safety-related outputs in their defined states, inhibit diagnostic/update operations that require NVM writes, and recover to normal operation when KL30 stays above 11 V for 500 ms (illustrative). | Defined degradation under low supply prevents brown-out resets, corrupted NVM and unintended actuation. | QM | `REQ-BODY-SYS-007`; `REQ-BODY-SYS-027` | HIL test, bench test, fault-injection test | `SCN-BCM-PWR-004`, `SCN-BCM-PWR-006` | Draft |

### Scenarios

#### SCN-BCM-PWR-001 - Normal power mode progression

- **Preconditions:** Battery connected, BCM initialised, vehicle network available, VCU sending valid `IF-BCM-PWR-002`, driver approaches with a valid key fob.
- **Trigger:** Driver unlocks the vehicle, presses the start button (ACC), then starts the vehicle (RUN/READY).
- **Expected Behavior:** `SWC-BCM-PWR` publishes WAKE, then ACC (after unlock/accessory request), then RUN (after ignition/start request); each transition is sent over RTE and `IF-BCM-PWR-001` within 200 ms (illustrative); `SWC-BCM-LIGHT`, `SWC-BCM-DOOR` and `SWC-BCM-WIPER` receive the new power mode and enable the corresponding functions; the LIN slaves are woken before the first command. Given/When/Then: given the vehicle is asleep, when the driver unlocks and starts it, then the body power mode progresses SLEEP to WAKE to ACC to RUN within the timing targets.
- **Fault Injection:** VCU request jumps directly from SLEEP to RUN; VCU request frame is delayed by 50 ms.
- **Recovery:** The SWC follows the requested valid mode; a delayed request leaves the previous mode active with a network request held and no function enabled prematurely.
- **Linked Requirements:** `REQ-BCM-PWR-001`, `REQ-BCM-PWR-003`; body `REQ-BODY-SYS-001`, `SCN-BODY-SYS-001`.

#### SCN-BCM-PWR-002 - Deterministic sleep entry and quiescent current

- **Preconditions:** Vehicle in AFTER_RUN after ignition off, all doors closed and locked, no diagnostic session, no charging, no alarm, CAN NM state eventually NO_COMMUNICATION.
- **Trigger:** The last local network request is withdrawn; the CAN NM state remains NO_COMMUNICATION for 5 s (illustrative).
- **Expected Behavior:** `SWC-BCM-PWR` releases the network within 500 ms (illustrative) after the last request is withdrawn, saves NVM, sends LIN go-to-sleep, commands the SBC low-power state and completes sleep entry within 1 s (illustrative) after the 5 s condition; the measured BCM current returns to the sleep budget (illustrative 100 uA at 12 V and 23 degC) and sleep/wake times and wake counts are recorded. Given/When/Then: given no wake source and NO_COMMUNICATION for 5 s, when the condition completes, then the BCM sleeps within 1 s and quiescent current is within budget.
- **Fault Injection:** A non-matching CAN frame arrives during sleep; a CAN wake-up frame matches the selective-wake filter; LIN slave fails to confirm sleep.
- **Recovery:** Non-matching traffic must not wake the BCM; a matching wake frame wakes it and restarts the sequence from WAKE; an unconfirmed LIN slave is recorded as a DTC and handled per the configured wake path.
- **Linked Requirements:** `REQ-BCM-PWR-002`, `REQ-BCM-PWR-005`, `REQ-BCM-PWR-008`; body `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`, `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005`.

#### SCN-BCM-PWR-003 - Wake from door handle or RKE with network restoration

- **Preconditions:** Vehicle in SLEEP with SBC wake logic armed, CAN FD transceiver in standby/partial-networking mode, LIN slaves asleep, NVM contains valid coding and last valid state.
- **Trigger:** Door handle pulled or a valid authenticated RKE unlock frame is received by the SBC/RF receiver.
- **Expected Behavior:** The SBC validates the wake, releases the MCU reset and latches the wake reason; `SWC-BCM-PWR` boots, restores the last valid NVM configuration, publishes WAKE, requests the CAN network and wakes only the LIN slaves needed for the wake function; the BCM is ready to accept and execute network commands within 100 ms (illustrative). Given/When/Then: given the vehicle is asleep, when the driver pulls the door handle, then the BCM wakes, publishes WAKE and is ready within 100 ms.
- **Fault Injection:** Spurious wake on a non-matching CAN frame; wake event disappears (switch bounces); NVM checksum invalid at boot.
- **Recovery:** A non-matching frame must not cause a wake (`REQ-BODY-SYS-004`); if the wake source vanishes and no request follows, the SWC returns to Sleep; invalid NVM coding falls back to safe default coding and a DTC is stored.
- **Linked Requirements:** `REQ-BCM-PWR-003`, `REQ-BCM-PWR-004`, `REQ-BCM-PWR-005`; body `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004`, `SCN-BODY-SYS-003`, `SCN-BODY-SYS-004`.

#### SCN-BCM-PWR-004 - Undervoltage, cold crank and load shedding

- **Preconditions:** Vehicle in RUN/READY with comfort loads active (welcome/interior lighting, seat heating request), valid coding and DTC memory, igniter/start request available.
- **Trigger:** Start request initiates the cold-crank supply profile; KL30 falls below 9 V for more than 100 ms (illustrative) before the start completes.
- **Expected Behavior:** `SWC-BCM-PWR` enters LowVoltage/Crank, issues `P-LoadShed` for non-essential loads, keeps hazard and required exterior lighting and safe actuator states, inhibits NVM/diagnostic/update operations, does not reset with unintended lock/unlock or wiper/lighting actuation, and records an undervoltage event where the supply is out of range; after supply returns to the normal range for 500 ms (illustrative hysteresis), normal operation resumes within 500 ms (illustrative). Given/When/Then: given an active start, when KL30 drops below 9 V, then non-essential loads are shed and safe outputs remain; given supply recovery, then normal functions return within 500 ms.
- **Fault Injection:** Cold-crank profile (ISO 16750-2:2023 starting profile); supply drops to 5 V for 50 ms; MCU brown-out reset; voltage oscillates around the 9 V threshold.
- **Recovery:** On valid supply recovery, the SWC restores the previous power mode, re-enables shed loads in a defined order, clears the low-voltage state after the hysteresis debounce, preserves configuration and DTCs, and resumes normal operation within 500 ms.
- **Linked Requirements:** `REQ-BCM-PWR-006`, `REQ-BCM-PWR-007`, `REQ-BCM-PWR-010`; body `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008`.

#### SCN-BCM-PWR-005 - Partial networking, bus-off and coordinated sleep

- **Preconditions:** Vehicle in RUN, BCM and body ECUs on CAN FD with partial networking enabled, network management configured, LIN slaves active.
- **Trigger:** In the first run, traffic not matching the BCM wake-up filter is present on the bus while the BCM is asleep; in the second run, the BCM is awake and the CAN controller goes bus-off.
- **Expected Behavior:** In the first run, the BCM remains asleep on non-matching traffic and wakes only on a valid wake-up frame; in the second run, `SWC-BCM-PWR` follows the AUTOSAR CanSM/CanNm recovery strategy, keeps safe outputs, lets CAN NM drive network state and releases the network within 500 ms after the last local request is withdrawn once the bus recovers; a DTC is stored after the configured recovery retries are exhausted. Given/When/Then: given non-matching traffic during sleep, when it arrives, then the BCM does not wake; given bus-off, when recovery fails, then safe outputs stay and a DTC is stored.
- **Fault Injection:** Non-matching CAN traffic during sleep; bus-off injected by forcing error frames; CAN transceiver stuck dominant; NM PDU loss.
- **Recovery:** Bus-off recovery per CanSM (fast then slow retry), network re-entry when NM permits, sleep entry resumes when NO_COMMUNICATION is reached again; transceiver fault is reported by DEM.
- **Linked Requirements:** `REQ-BCM-PWR-004`, `REQ-BCM-PWR-008`; body `REQ-BODY-SYS-004`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023`, `SCN-BODY-SYS-004`, `SCN-BODY-SYS-022`, `SCN-BODY-SYS-023`.

#### SCN-BCM-PWR-006 - Transport mode via secured diagnostics and low-voltage inhibit

- **Preconditions:** Vehicle standstill, power mode RUN, valid coding, diagnostic extended session with successful SecurityAccess (0x27) or Authentication (0x29) via `SWC-BCM-DIAG`; separately, supply voltage below the valid diagnostic window.
- **Trigger:** Tester requests transport mode entry through the diagnostic routine; later the vehicle is power-cycled; separately, a diagnostic routine requiring NVM write is requested while KL30 is below 9 V.
- **Expected Behavior:** `SWC-BCM-PWR` accepts transport mode entry only with authentication and standstill, stores the flag in NVM, disables comfort functions (welcome lighting, keyless convenience, seat/wiper comfort), keeps hazard, required exterior lighting and diagnostics functional, and publishes the transport flag in `IF-BCM-PWR-001`; the mode persists across sleep/wake until an authenticated exit request. At low voltage it rejects diagnostic/update requests that require NVM writes and records the supply state. Given/When/Then: given an authenticated standstill request, when transport mode is entered, then comfort functions are disabled and the flag survives power cycle; given undervoltage, then NVM-writing diagnostics are rejected.
- **Fault Injection:** Transport mode request without security access; request with vehicle speed above 0; power loss during NVM write; low voltage during routine request.
- **Recovery:** Rejected requests leave the current mode unchanged; an interrupted NVM write leaves the previous valid transport flag or the safe default after checksum failure; normal operation resumes when voltage returns to range and the diagnostic request is retried with valid conditions.
- **Linked Requirements:** `REQ-BCM-PWR-009`, `REQ-BCM-PWR-010`; body `REQ-BODY-SYS-014`, `REQ-BODY-SYS-029`, `SCN-BODY-SYS-029`.

## 7. Internal Data and Error Handling

### 7.1 Key internal data

| Variable / counter | Type | Purpose |
|---|---|---|
| `powerState` | enum `Off, Sleep, Wake, Acc, Run, Crank, AfterRun, LowVoltage, Transport` | Power state machine (section 3) |
| `wakeReason` / `wakeCount` | enum / `uint16` | Latched SBC wake reason and wake counter stored for diagnostics |
| `kl30Filtered` / `voltageClass` | `uint16` mV / enum | Filtered battery voltage and classification (normal, undervoltage, overvoltage) |
| `uvTimer` / `ovTimer` / `recoveryTimer` | `uint16` ms | Debounce timers: 100 ms undervoltage, 100 ms overvoltage, 500 ms recovery (illustrative) |
| `nmNoCommTimer` | `uint16` s | Time in NO_COMMUNICATION; sleep enabled at 5 s (illustrative) |
| `localNetworkRequestMask` | bitfield | Local network demands (function, diagnostics, alarm, charging) |
| `crankTimer` | `uint16` s | Maximum crank duration supervision |
| `transportModeFlag` | `bool` (NVM) | Persisted transport-mode state |
| `sleepEntryTimestamp` / `wakeTimestamp` | `uint32` | Sleep/wake timing for quiescent-current diagnostics |
| `shedMask` | bitfield | Active load-shed requests |

### 7.2 Error detection and reaction

| Error / condition | Detection | Reaction | Recovery |
|---|---|---|---|
| KL30 below 9 V | Filtered ADC value below 9 V for 100 ms | Enter LowVoltage, issue load shed, inhibit NVM/diagnostic writes, DEM event | KL30 above 11 V for 500 ms -> normal operation |
| KL30 above 16 V | Filtered ADC value above 16 V for 100 ms (illustrative) | Shed non-essential loads, keep safe outputs, DEM event | Voltage back in range for recovery debounce |
| VCU power-mode request missing | `IF-BCM-PWR-002` timeout (illustrative 100 ms) | Hold current mode, no unintended crank, DEM event | Valid request frame received |
| CAN NM stuck out of NO_COMMUNICATION | NM state monitor exceeds configured time while no local request exists | Keep awake, record NM anomaly DTC where configured, do not force bus sleep | NM returns to NO_COMMUNICATION |
| CAN bus-off | CanIf/CanSM notification | Safe outputs, network requests retained, follow CanSM recovery; DTC after retries | Bus recovered, NM normal operation |
| Wake source invalid or vanished | SBC wake flag clear and no request after debounce | Return to Sleep | New valid wake event |
| NVM save failure during shutdown | NvM job negative response | Abort sleep entry, stay in AfterRun, retry, DEM event | Successful save -> continue shutdown; at next boot checksum fallback if needed |
| Invalid coding | Checksum mismatch at boot | Safe default coding, disable automatic functions that depend on coding, DEM event | Authenticated recoding |
| Crank timeout | Crank timer expires without engine-start confirmation | Return to Run, DEM event | Normal power-mode request from VCU |
| SBC watchdog / reset | SBC reset cause register, WdgM | Safe-state outputs via SBC, store reset reason, reboot | Normal startup after reset |

## 8. Scheduling and Resource Notes

- **Tasks:** voltage sampling, wake-reason handling and fast power-state transitions run in `BcmFast10ms` (10 ms); power state machine and network-request evaluation run in `BcmBody20ms`; sleep/wake timers and NVM preparation run in `BcmSlow100ms`/background.
- **WCET budget (illustrative):** 1.0 ms in the 10 ms fast task and 0.6 ms in the 20 ms body task, about 7 to 8 % CPU including filtering; confirm on target.
- **Stack / heap:** static allocation only; estimated 2 KB stack (illustrative); no dynamic memory in the sleep/wake path.
- **Reentrancy:** the power-state variable is written only by the 20 ms task; the 10 ms task publishes filtered voltage and wake events through atomic buffers; the shutdown sequence disables interrupts that could restart actuation after outputs are parked.
- **Critical sections:** NVM save, output parking and SBC mode commands run in a controlled sequence with interrupts bounded to keep the shutdown timing predictable.

## 9. Verification

| Level | Method | Focus | Example test IDs |
|---|---|---|---|
| Unit | White-box unit test on host/target | State transitions, debounce timers, load-shed mask, crank timer, transport-mode persistence, voltage classification | `UTP-BCM-PWR-001` to `UTP-BCM-PWR-008` |
| Integration | SIL / component integration on RTE | RTE ports with all BCM SWCs, ComM/CanNm interaction, EcuM shutdown, DEM events | `ITP-BCM-PWR-001`, `ITP-BCM-PWR-002` |
| HIL | Hardware-in-the-loop with programmable supply, CAN FD/LIN restbus, SBC wake simulation | Power-mode progression, sleep entry timing, wake latency, cold crank, undervoltage/overvoltage, partial networking, bus-off | `HIL-BCM-PWR-001` to `HIL-BCM-PWR-006` |
| Bench | Bench power measurement and state-machine test | Quiescent current at 12 V and 23 degC, sleep/wake current profile, wake source matrix | `BENCH-BCM-PWR-001`, `BENCH-BCM-PWR-002` |
| Vehicle | Vehicle sleep/wake and quiescent-current test | Parked-vehicle sleep entry, wake from door handle/RKE/CAN/charging, 12 V battery drain measurement | `VEH-BCM-PWR-001` |
| Security / diagnostics | Negative test and diagnostic integration | Transport mode rejected without authentication or at standstill violation, keep-awake released at S3 timeout | `SEC-BCM-PWR-001` |

**Coverage targets (illustrative):** 100 % statement and at least 95 % branch coverage for the power-state machine; 100 % requirement-to-test traceability.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-SYS-001` | `REQ-BCM-PWR-001` | `SCN-BCM-PWR-001`; body `SCN-BODY-SYS-001` | `UTP-BCM-PWR-001`, `HIL-BCM-PWR-001` |
| `REQ-BODY-SYS-002` | `REQ-BCM-PWR-002` | `SCN-BCM-PWR-002`; body `SCN-BODY-SYS-002` | `UTP-BCM-PWR-002`, `HIL-BCM-PWR-002`, `BENCH-BCM-PWR-001` |
| `REQ-BODY-SYS-003` | `REQ-BCM-PWR-003` | `SCN-BCM-PWR-003`; body `SCN-BODY-SYS-003` | `HIL-BCM-PWR-003`, `VEH-BCM-PWR-001` |
| `REQ-BODY-SYS-004` | `REQ-BCM-PWR-004` | `SCN-BCM-PWR-003`, `SCN-BCM-PWR-005`; body `SCN-BODY-SYS-004` | `HIL-BCM-PWR-005` |
| `REQ-BODY-SYS-005` | `REQ-BCM-PWR-005` | `SCN-BCM-PWR-002`; body `SCN-BODY-SYS-005` | `BENCH-BCM-PWR-001`, `VEH-BCM-PWR-001` |
| `REQ-BODY-SYS-006` / `-007` | `REQ-BCM-PWR-006`, `REQ-BCM-PWR-010` | `SCN-BCM-PWR-004`, `SCN-BCM-PWR-006`; body `SCN-BODY-SYS-007` | `HIL-BCM-PWR-004` |
| `REQ-BODY-SYS-008` | `REQ-BCM-PWR-007` | `SCN-BCM-PWR-004`; body `SCN-BODY-SYS-008` | `HIL-BCM-PWR-004` |
| `REQ-BODY-SYS-014` | `REQ-BCM-PWR-009` | `SCN-BCM-PWR-006` | `ITP-BCM-PWR-002`, `SEC-BCM-PWR-001` |
| `REQ-BODY-SYS-022` / `-023` | `REQ-BCM-PWR-008` | `SCN-BCM-PWR-002`, `SCN-BCM-PWR-005`; body `SCN-BODY-SYS-022`, `SCN-BODY-SYS-023` | `HIL-BCM-PWR-005` |
| `REQ-BODY-SYS-027` | `REQ-BCM-PWR-007`, `REQ-BCM-PWR-010` | `SCN-BCM-PWR-004` | `HIL-BCM-PWR-004` |
| `REQ-BODY-SYS-029` | `REQ-BCM-PWR-009`, `REQ-BCM-PWR-010` | `SCN-BCM-PWR-006`; body `SCN-BODY-SYS-029` | `ITP-BCM-PWR-002`, `HIL-BCM-PWR-006` |

The complete cross-SWC matrix is in [requirements-trace.md](../requirements-trace.md).

## 11. References

- [AUTOSAR SWS ECU State Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS BSW Mode Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS NVRAM Manager, R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Watchdog Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) (accessed 2026-12-25).
- [ISO 16750-2:2023 electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
- [ISO 11898-2:2026 CAN high-speed PMA with selective wake-up](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [LIN Consortium standards](https://lin-cia.org/standards) (accessed 2026-12-25).
- Repository: [power modes](../../../book/01-vehicle-ee-architecture/power-modes.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [BCM working concept](../working-concept.md), [BCM architecture](../architecture.md), [ECU catalogue](../../README.md).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| AUTOSAR Classic ECUs coordinate sleep and wake through EcuM, ComM and CAN NM | EcuM defines the ECU state and wake-up handling ([AUTOSAR EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), accessed 2026-12-25); CAN NM defines network management states and coordinated sleep ([AUTOSAR CanNm R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf), accessed 2026-12-25) | State names and 5 s / 1 s / 500 ms timings are illustrative body requirements (`REQ-BODY-SYS-002`, `REQ-BODY-SYS-023`), not fixed AUTOSAR values |
| 9 V to 16 V is a realistic passenger-car operating range and cold crank causes deep sags | ISO 16750-2:2023 defines supply voltage ranges and starting profiles ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25), reflected in `REQ-BODY-SYS-006` to `REQ-BODY-SYS-008` | The exact test profile and functional-status class must be agreed with the OEM; thresholds here are illustrative engineering assumptions aligned with the body records |
| Partial networking keeps a node asleep until a matching wake-up frame | ISO 11898-2:2026 defines CAN selective wake-up ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), accessed 2026-12-25) | Sleep current impact of selective-wake transceivers is discussed in [working-concept.md](../working-concept.md#2-power-supply-architecture-and-power-budget) |
| Keeping wake logic alive with a 100 uA ECU budget is a known tight constraint | The repository [power modes](../../../book/01-vehicle-ee-architecture/power-modes.md) page cites typical selective-wake transceiver currents in the hundreds of microamps range during listening; [working-concept.md](../working-concept.md#23-quiescent-current-analysis) calculates the budget and stored-charge impact | The budget is from `REQ-BODY-SYS-005` (illustrative) and is an open question for the BCM hardware concept |
