# SWC-CDC-VSTATE: Vehicle State Manager

<!-- Template: templates/swc-template.md -->

> **Status:** Draft for review (2026-12-25).
> **Runs on:** `ECU-IVI-CDC`, partition `VM-SAFE` (QNX OS for Safety or Linux with safety hardening, Adaptive AUTOSAR runtime, ASIL B for safety-relevant outputs).
> **Companion pages:** [ECU README](../README.md) - [Architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [HMI](SWC-CDC-HMI.md), [AUDIO](SWC-CDC-AUDIO.md), [NAV](SWC-CDC-NAV.md) - domain context: [Body Domain](../../../book/02-domains/body/README.md), [Powertrain Domain](../../../book/02-domains/powertrain/README.md), [ADAS Domain](../../../book/02-domains/adas/README.md), [Chassis Domain](../../../book/02-domains/chassis/README.md), [Connectivity Domain](../../../book/02-domains/connectivity/README.md).
> **Conventions:** **normative** = standard or regulation; **vendor** = supplier/OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25.

## 1. Purpose and Responsibilities

`SWC-CDC-VSTATE` is the trusted vehicle-state source of the cockpit domain controller. It acquires vehicle signals from the CAN FD and Automotive Ethernet networks through the gateway, checks their timeliness and plausibility, maintains the cockpit vehicle-state machine (`Init`, `Parked`, `Driving`, `Charging`, `OTA`, `Sleep`, `Degraded`, `Fault`), and publishes a single `VehicleState` service that the HMI, audio, navigation and platform services consume. It also gates driving restrictions, charging display, OTA sessions and the shutdown handshake.

`SWC-CDC-VSTATE` runs in the safety/vehicle partition and never in the QM infotainment guest. It explicitly does **not**: command body actuators, control charging contactors or torque (powertrain domain), make ADAS decisions, draw telltales or generate chime audio (HMI/audio and the safety island do that), or replace the safety island's independent supervision. It does not trust any state, speed or gear value written by a QM guest.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-VSTATE-001` `CanVehicleSignals` | `CanSignalFrame` (speed, wheel speeds, gear, park brake, door/lock, power mode, charger flags, warnings) | Gateway / AUTOSAR Classic CAN stack | 10-50 ms or event *(illustrative)* | E2E protection evaluated on every reception; signal timeout 200 ms *(illustrative)*; invalid flag per signal |
| `IF-CDC-VSTATE-002` `EthernetVehicleSignals` | `SomeIpSignalSet` (wheel speeds, acceleration, yaw rate, charging status, warning requests) | Gateway, powertrain/BMS, ADAS via SOME/IP | 20-100 ms *(illustrative)* | Service discovery and subscription monitored; E2E or MAC check where safety-relevant |
| `IF-CDC-VSTATE-005` `PowerModeRequest` | `PowerModeRequestType` (requestedMode, wakeSource, wakeReason, deadline) | Body power management via gateway | Event | Wake and sleep handshake; debounce 50 ms *(illustrative)* |
| `IF-CDC-VSTATE-006` `ChargingStatus` | `ChargingStatusType` (chargerConnected, chargingActive, chargePowerKw, socPercent, chargeLimit) | Powertrain/BMS service via gateway | 100 ms *(illustrative)* | Stale after 1 s *(illustrative)*; out-of-range values rejected |
| `IF-CDC-VSTATE-007` `SafetyIslandStatus` | `SafetyIslandStatusType` (heartbeat, independent speed/gear cross-check, reset cause, alarm flags) | Safety island (`ECU-IVI-CDC` safety MCU/cores) | 20 ms heartbeat *(illustrative)* | Independent second channel; disagreement blocks OTA and locks restrictions |
| `IF-CDC-VSTATE-008` `GuestHeartbeat` | `GuestHeartbeatType` (guestId, counter, guestState, saveStateAck, timestamp) | HMI, AUDIO, NAV guests via hypervisor channel | 100 ms heartbeat, event for ack | Missing 3 heartbeats marks guest unavailable *(illustrative)* |
| `IF-CDC-VSTATE-009` `TimeSync` | `TimeSyncStatus` (gPTP synchronized, grandmasterId, offset, timeBaseValid) | gPTP daemon (IEEE 802.1AS) | Event / 1 s | Time base flag; timestamps marked invalid when unsynchronised |
| `IF-CDC-VSTATE-010` `DiagRequest` | UDS request/response (0x22, 0x2E, 0x31, 0x19, 0x14) | Diagnostic tester via DoIP or CAN gateway | Event | SecurityAccess (0x27) or Authentication (0x29) required for writes and routines |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-VSTATE-003` `VehicleState` | `VehicleStateType` | `SWC-CDC-HMI` (`IF-CDC-HMI-001`), `SWC-CDC-AUDIO`, `SWC-CDC-NAV`, platform services | 20 ms and on change | Heartbeat counter and timestamp; consumers declare stale after 200 ms *(illustrative)*; safe defaults are consumer-specific |
| `IF-CDC-VSTATE-004` `OtaReadiness` | `OtaReadinessType` (requestId, granted, reason, deadline) | OTA manager / connectivity TCU / UCM | Event and 1 s while in `OTA` | Grant only in `Parked` with standstill, park brake, power sufficiency; withdraw on any state change |
| `IF-CDC-VSTATE-011` `ShutdownCommand` | `ShutdownRequestType` (targetState, deadline, reason) | HMI, AUDIO, NAV guests and safety island | Event | Save-state request with bounded acknowledgement window *(illustrative: 2 s)* |
| `IF-CDC-VSTATE-012` `EnergyState` | `EnergyStateType` (socPercent, rangeKm, consumption, chargingActive, validity) | `SWC-CDC-NAV` (`IF-CDC-NAV-004`), `SWC-CDC-HMI` | 100 ms and on change | QM data with validity and stale flags; conservative fallback when invalid |
| `IF-CDC-VSTATE-013` `VstateDiagnostics` | DTC events, DID values, snapshot data | Diagnostic manager / DEM | Event | Exposes state, last transitions, signal status and time-base status |

### Data Types

| Data type | Key fields | Validity / safety notes |
|---|---|---|
| `VehicleStateType` | `state`, `vehicleSpeedKph`, `speedValid`, `gear`, `standstill`, `parkBrake`, `powerMode`, `doorAjar`, `drivingRestrictions`, `degradedFlags`, `heartbeat`, `timestamp`, `timeBaseValid` | Safety-tagged fields carry an E2E counter/data ID; invalid fields are never silently replaced by zero |
| `DrivingRestrictionsType` | `videoLockout`, `settingsLockout`, `keyboardLockout`, `reason`, `validity` | Fails active: invalid speed keeps lockout asserted |
| `ChargingStatusType` | `chargerConnected`, `chargingActive`, `chargePowerKw`, `socPercent`, `chargeLimit`, `stale` | Plausibility ranges: SOC 0-100 percent, power greater than or equal to zero |
| `OtaReadinessType` | `requestId`, `granted`, `reason`, `standstill`, `parkBrake`, `socPercent`, `deadline` | Granted is a point-in-time permission that can be withdrawn immediately |
| `EnergyStateType` | `socPercent`, `rangeKm`, `consumption`, `chargingActive`, `validity`, `sourceTimestamp` | `validity` = valid, stale or invalid; navigation applies conservative defaults |
| `SafetyIslandStatusType` | `heartbeat`, `crossCheckSpeedValid`, `crossCheckGear`, `alarmFlags`, `resetCause` | Independent cross-check; mismatch forces `Degraded` |
| `GuestHeartbeatType` | `guestId`, `counter`, `guestState`, `saveStateAck`, `timestamp` | Counter wrap and monotonicity checked; used for guest supervision and shutdown |

## 3. Internal Behaviour and State Machine

The state machine uses debounced input events and explicit transition guards. Entry into `Driving` requires gear `D` or `R`, brake released, and speed above 5 km/h *(illustrative)* debounced for 100 ms. Return to `Parked` requires valid standstill, gear `P`, parking brake applied, and a power-off request, debounced for 500 ms *(illustrative)*. `OTA` can be entered only from `Parked`. `Charging` can be entered only from `Parked`; a charger-connected signal received while `Driving` is rejected as implausible and stored as a DTC. Any critical signal timeout, plausibility failure or safety-island cross-check disagreement moves the state to `Degraded` (conservative restrictions) or `Fault`. `Fault` is left only by a cleared cause and a power cycle or an explicitly secured reset routine.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Parked: self-test passed and wake valid
    Init --> Fault: self-test failed or safety island alarm
    Parked --> Driving: gear D or R and brake released and speed above 5
    Driving --> Parked: standstill debounced and gear P and power off request
    Parked --> Charging: charger connected and charging active
    Charging --> Parked: charging ended or cable removed
    Parked --> OTA: update granted and standstill confirmed
    OTA --> Parked: update closed or aborted
    Parked --> Sleep: guests saved and sleep granted
    Sleep --> Init: wake event
    Driving --> Degraded: critical signal invalid or timeout
    Parked --> Degraded: critical signal invalid or timeout
    Charging --> Degraded: critical signal invalid or timeout
    OTA --> Degraded: critical signal invalid or timeout
    Degraded --> Parked: power cycle and signals valid
    Driving --> Fault: safety island alarm or plausibility fault
    Degraded --> Fault: safety island alarm or fault persists
    Fault --> Parked: fault cleared and power cycle
```

**Timeouts and debounce summary *(illustrative)*:** CAN/Ethernet signal timeout 200 ms; power-mode request debounce 50 ms; standstill debounce 500 ms; driving-threshold debounce 100 ms; OTA/standstill confirmation 1 s; guest heartbeat loss after 3 missed 100 ms cycles; shutdown acknowledgement window 2 s; charging-status stale timer 1 s. `Init` always resolves to `Parked` or `Fault`, never directly to `Driving`.

## 4. Sequence Diagram

The sequence below shows OTA readiness gating, including the independent safety-island cross-check and the abort path. It is an illustrative sequence consistent with the requirements in section 6 and with the UN R156 expectations for safe-state and power-sufficiency gating of software updates ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25).

```mermaid
sequenceDiagram
    participant OTA as OTA manager
    participant VS as SWC-CDC-VSTATE
    participant GW as Gateway and powertrain
    participant SI as Safety island
    participant HMI as SWC-CDC-HMI
    OTA->>VS: RequestUpdateSession
    VS->>GW: Read gear, speed, park brake, SOC
    GW-->>VS: Signals with validity and timestamp
    VS->>SI: Cross-check standstill and gear
    SI-->>VS: Independent result
    VS->>VS: Debounce standstill and check power sufficiency
    alt All conditions valid
        VS->>OTA: OtaReadiness granted
        VS->>HMI: VehicleState OTA and restrictions
        OTA->>VS: Session active
    else Condition invalid
        VS->>OTA: OtaReadiness denied with reason
    end
    GW-->>VS: Gear leaves P or door opens
    VS->>OTA: Withdraw readiness and abort session
    VS->>HMI: VehicleState Parked
    OTA-->>VS: Session closed and rollback status
```

## 5. Use Cases

| Use Case | Actor(s) | Trigger | Main Flow | Alternative / Fault Path | Postcondition |
|---|---|---|---|---|---|
| `UC-CDC-VSTATE-001` Determine vehicle state at power-on | Vehicle wake source, safety island, VSTATE | Wake event or power-on | Safety island boots SoC -> VSTATE starts in `Init` -> acquires signals -> validates gear/speed -> enters `Parked` -> publishes `VehicleState` | If signals invalid or NVM corrupt, stay out of `Driving`, enter `Degraded` or `Parked` with DTC | `VehicleState` published with validity, heartbeat and wake reason; `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-013` |
| `UC-CDC-VSTATE-002` Gate an OTA update session | OTA manager, HMI, safety island, VSTATE | OTA update request while parked | Confirm standstill from gateway and safety island -> check park brake and power -> grant -> state `OTA` -> withdraw and abort on any change | Charger becomes active, door opens, gear leaves P, SOC low, or cross-check disagrees -> deny/abort | OTA session granted only in safe state or cleanly aborted; `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-011` |
| `UC-CDC-VSTATE-003` Manage charging state | Powertrain/BMS, HMI, navigation | Charger connected and charging active while parked | Validate `ChargingStatus` -> enter `Charging` -> publish `EnergyState` and SOC -> return to `Parked` on end or unplug | BMS data stale or implausible -> mark stale/invalid, keep conservative state, DTC | Charging visible to HMI/navigation with validity flags; `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-010` |
| `UC-CDC-VSTATE-004` Enforce driving restrictions | HMI, audio, navigation | Drive-off or threshold crossing | Detect driving with valid speed -> set `videoLockout` and related restriction flags -> publish on change -> clear only after valid standstill | Speed invalid or conflicting gear -> restrictions stay active; safety island cross-check | HMI blocks video and restricted settings while driving; `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-005` |
| `UC-CDC-VSTATE-005` Coordinate shutdown and sleep | Body power management, guests, safety island | Key-off / power-off request or sleep timeout | Publish `Parked`/sleep request -> send `ShutdownCommand` -> collect save-state acks -> grant sleep to safety island -> state `Sleep` | Guest misses deadline -> DTC and forced stop; wake during shutdown aborts and returns to `Parked` | Guests stop cleanly and safety island removes SoC power; `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` |
| `UC-CDC-VSTATE-006` Reject unauthorized state simulation or spoofing | Diagnostic tester, QM guest, VSTATE | Secured routine request, malformed service call or QM write to state | Verify authentication, vehicle standstill and caller identity -> reject if not authorised -> log security event and DTC | Brute-force, replay, moving-vehicle routine, cross-partition memory write -> all rejected | No unauthorized state change; event recorded; `SCN-CDC-VSTATE-012`, `SCN-CDC-VSTATE-002` |

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| `REQ-CDC-VSTATE-001` | **Signal acquisition and validity** - The SWC shall acquire every allocated vehicle signal from CAN FD or Ethernet, check its E2E or MAC status where safety-relevant, substitute an invalid value when the signal is missing or invalid beyond its configured timeout *(illustrative 200 ms)*, and set a DTC when the condition persists. | Stale or corrupted vehicle state would mislead HMI, audio and navigation; E2E-protected signals are required for safety-related data. | B (safety-relevant signals; QM for comfort signals) | `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; [ISO 11898-2:2016](https://www.iso.org/standard/67244.html) | HIL fault injection, interface test, unit test | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010` | Draft |
| `REQ-CDC-VSTATE-002` | **Vehicle-state machine** - The SWC shall maintain the states `Init`, `Parked`, `Driving`, `Charging`, `OTA`, `Sleep`, `Degraded` and `Fault`, apply the debounce and guard conditions in section 3, publish every transition with a reason code, and never transition from `Init` or `Sleep` directly to `Driving`. | A single, deterministic state model gates restrictions, charging, updates and shutdown. | B | Engineering assumption; `REQ-BODY-SYS-030`; [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | Unit test, state-model review, HIL test | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-011` | Draft |
| `REQ-CDC-VSTATE-003` | **Speed and standstill plausibility** - The SWC shall cross-check vehicle speed, wheel speeds, gear and longitudinal acceleration, declare speed invalid on timeout, E2E failure or implausible disagreement, and then apply conservative defaults (treated as moving for restrictions, update inhibited). | A wrong "standstill" or "parked" conclusion could unlock video, start an update or mislead the driver. | B | Engineering assumption; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | Unit test with signal vectors, HIL fault injection, vehicle test | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-008` | Draft |
| `REQ-CDC-VSTATE-004` | **VehicleState publication and heartbeat** - The SWC shall publish `VehicleState` every 20 ms *(illustrative)* and on every change with a monotonic heartbeat counter, timestamp, time-base flag and per-field validity, and shall make stale state detectable by every consumer. | Consumers need a consistent, freshness-checked view and must fail safe when the service stops. | B (safety-tagged fields) | Engineering assumption; `REQ-BODY-SYS-020` | Interface test, timing measurement, HIL test | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009`, `SCN-CDC-VSTATE-013` | Draft |
| `REQ-CDC-VSTATE-005` | **Power-mode and shutdown coordination** - The SWC shall accept wake and sleep requests from body power management, publish `ShutdownCommand` to HMI, AUDIO and NAV, wait for save-state acknowledgements up to 2 s *(illustrative)*, and grant sleep to the safety island only after acknowledgements or timeout handling. | Coordinated shutdown protects data and prevents the SoC from keeping vehicle networks awake. | QM | `REQ-BODY-SYS-001`; `REQ-BODY-SYS-023` | HIL test, fault injection (missing ack), timing test | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` | Draft |
| `REQ-CDC-VSTATE-006` | **Driving restriction flags** - The SWC shall set driver-distraction restriction flags (`videoLockout`, `settingsLockout`, `keyboardLockout`) when the vehicle is moving above 5 km/h *(illustrative, with hysteresis)* or when speed validity is lost, and shall clear them only after a valid debounced standstill in gear `P`. | Driver-facing video and complex interactions must be restricted while driving; failure of speed data must not remove the restriction. | QM (enforcement is safety-related in HMI) | Engineering assumption; `REQ-BODY-SYS-028` | Unit test, HIL test, boundary test around threshold | `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-005` | Draft |
| `REQ-CDC-VSTATE-007` | **Charging state and energy data** - The SWC shall validate charging status and SOC against plausibility ranges, detect stale data after 1 s *(illustrative)*, publish `EnergyState` with validity and stale flags, and continue to indicate charging only while charger-connected and charging-active signals remain valid. | Navigation and HMI depend on trustworthy charging and range information. | QM | Engineering assumption; powertrain interface described in the [powertrain README](../../../book/02-domains/powertrain/README.md) | Interface test, HIL fault injection, boundary test | `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-010` | Draft |
| `REQ-CDC-VSTATE-008` | **OTA readiness gating** - The SWC shall grant OTA readiness only when the state is `Parked`, standstill is confirmed by both gateway signals and the safety-island cross-check, the parking brake is applied, gear is `P`, supply/SOC is sufficient per the OEM threshold, no drive-off or charging conflict exists, and shall withdraw the grant immediately on any change and request OTA abort. | Software updates must only run in a safe, sufficiently powered state and must be interruptible. | QM (regulatory) | `REQ-BODY-SYS-030`; [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | HIL test, fault injection, state-machine test, security review | `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-011` | Draft |
| `REQ-CDC-VSTATE-009` | **Isolation from QM guests** - The SWC shall execute only in the safety/vehicle partition, treat all state, speed, gear and validity data from QM guests as read-only or untrusted input, reject QM-originated state changes and publishes, and rely on an independent safety-island cross-check for standstill and gear. | A compromised or faulty infotainment guest must not be able to influence safety-relevant vehicle state. | B | `REQ-BODY-SYS-026`; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); `REQ-BODY-SYS-016` | Fault injection, penetration test, architecture review | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009` | Draft |
| `REQ-CDC-VSTATE-010` | **Security of state services and diagnostics** - The SWC shall authenticate or MAC-protect safety-relevant state inputs, authorise every service consumer, require SecurityAccess (0x27) or Authentication (0x29) for diagnostic writes and routines, and reject all state-changing requests while the vehicle is moving. | Vehicle-state manipulation can defeat restrictions or update gating; diagnostic services are an attack surface. | B (for safety-relevant state); QM for other services | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-021`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) | Security test, penetration test, UDS conformance test | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-012` | Draft |
| `REQ-CDC-VSTATE-011` | **Diagnostics and logging** - The SWC shall store DTCs with snapshot data (state, speed, gear, supply voltage, last transition) for signal timeout, E2E failure, plausibility failure, guest heartbeat loss, NVM corruption and time-sync loss, expose state and version information by DID, and support a secured state-simulation routine only in standstill. | Faults must be diagnosable in service without permitting unsafe actuation. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-013`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Diagnostic conformance test, HIL test, fault injection | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010`, `SCN-CDC-VSTATE-012`, `SCN-CDC-VSTATE-013` | Draft |
| `REQ-CDC-VSTATE-012` | **Fault reaction and degraded operation** - On critical signal loss, plausibility failure or safety-island disagreement, the SWC shall enter `Degraded` or `Fault`, publish conservative restrictions and degraded flags, notify HMI and audio, and allow recovery only after valid signals and a power cycle or secured reset. | Degraded operation must be explicit so consumers and driver warnings stay consistent. | B | Engineering assumption; `REQ-BODY-SYS-020` | HIL fault injection, state-machine test | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-009` | Draft |
| `REQ-CDC-VSTATE-013` | **Startup recovery and time base** - The SWC shall validate non-volatile last state by checksum, start in `Init` then `Parked` or `Fault` (never `Driving`), record the wake source, and mark timestamps with the gPTP time-base validity; loss of synchronisation shall not change the vehicle state but shall flag affected events. | Deterministic startup and trustworthy timestamps are needed for safety, diagnostics and incident analysis. | B (startup state); QM (timestamps) | Engineering assumption; `REQ-BODY-SYS-001` | Power-cycle test, NVM corruption test, gPTP loss test | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007`, `SCN-CDC-VSTATE-013` | Draft |

### Scenario Records

#### SCN-CDC-VSTATE-001 - Power-on into Parked with valid signals

- **Scenario ID:** SCN-CDC-VSTATE-001
- **Title:** Power-on into Parked with valid signals
- **Preconditions:** ECU wakes from `Sleep`; CAN FD and Ethernet communication are alive; gear `P`, standstill and parking brake are valid; safety island self-test passes.
- **Trigger:** Wake event causes `Init` to complete.
- **Expected Behavior:** Given valid standstill signals, when `Init` completes, then the SWC enters `Parked` (never `Driving`), publishes `VehicleState` with valid flags and heartbeat within 500 ms *(illustrative)*, and HMI, AUDIO and NAV receive the state.
- **Fault Injection:** Corrupted non-volatile last state containing `Driving`; partially available signals during the first 300 ms.
- **Recovery:** Discard invalid NVM state with a DTC, wait for signal validity, then enter `Parked`; no transition to `Driving` without fresh valid signals.
- **Linked Requirements:** `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-013`

#### SCN-CDC-VSTATE-002 - QM guest attempts state spoofing

- **Scenario ID:** SCN-CDC-VSTATE-002
- **Title:** QM guest attempts state spoofing
- **Preconditions:** State `Driving`; `VM-IVI` is compromised or buggy; service interface is read-only for QM consumers.
- **Trigger:** A QM guest calls a state-publish API, writes to shared memory, or replays an old `VehicleState` claiming `Parked` and zero speed while the vehicle is moving.
- **Expected Behavior:** Given `VM-IVI` has no authority to publish vehicle state, when the spoof attempt occurs, then VSTATE rejects it, keeps the real `Driving` state and restriction flags, logs a security event and DTC, and the safety-island cross-check remains consistent.
- **Fault Injection:** Direct shared-memory write, malformed SOME/IP request, replay of an old signed message, resource exhaustion against the service.
- **Recovery:** Request rejected; if guest integrity is suspect the hypervisor or safety island restarts `VM-IVI`; no state change occurs.
- **Linked Requirements:** `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-010`, `REQ-CDC-VSTATE-012`

#### SCN-CDC-VSTATE-003 - OTA request granted while parked

- **Scenario ID:** SCN-CDC-VSTATE-003
- **Title:** OTA request granted while parked
- **Preconditions:** State `Parked`; standstill debounced for 1 s *(illustrative)*; parking brake applied; gear `P` in the safety-island cross-check; SOC above the OEM threshold *(illustrative 30 percent)*; no charging conflict.
- **Trigger:** OTA manager sends `RequestUpdateSession`.
- **Expected Behavior:** Given all gating conditions hold, when the request arrives, then VSTATE grants `OtaReadiness`, publishes state `OTA`, HMI shows the update screen, and drive-off transitions are inhibited while the state is `OTA`.
- **Fault Injection:** Safety island reports speed invalid; charger becomes active during evaluation; SOC is missing.
- **Recovery:** Request is denied or withdrawn with a reason code; state stays `Parked`; OTA manager is informed and no software is installed.
- **Linked Requirements:** `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-008`

#### SCN-CDC-VSTATE-004 - Charging state and stale BMS data

- **Scenario ID:** SCN-CDC-VSTATE-004
- **Title:** Charging state and stale BMS data
- **Preconditions:** State `Parked`; charger connected; charging active; `ChargingStatus` valid.
- **Trigger:** Charging starts; later the BMS service stops updating SOC and power.
- **Expected Behavior:** Given valid charging signals, when charging becomes active, then VSTATE enters `Charging` and publishes SOC and energy data; when data becomes stale after 1 s *(illustrative)*, it sets the stale flag, marks affected fields invalid, keeps the charging indication only while charger-connected is valid, and stores a DTC.
- **Fault Injection:** Frozen `ChargingStatus`; SOC jumps from 40 to 95 percent in one cycle; charging power negative.
- **Recovery:** Plausible data for 500 ms *(illustrative)* clears the stale flag and heals the DTC; implausible values are rejected until then.
- **Linked Requirements:** `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-007`, `REQ-CDC-VSTATE-011`

#### SCN-CDC-VSTATE-005 - Speed signal lost or frozen while driving

- **Scenario ID:** SCN-CDC-VSTATE-005
- **Title:** Speed signal lost or frozen while driving
- **Preconditions:** State `Driving` at 80 km/h; VSTATE receives CAN speed, wheel speeds and longitudinal acceleration.
- **Trigger:** The CAN speed signal times out or freezes while wheel speeds and acceleration show deceleration, or the E2E check fails.
- **Expected Behavior:** Given the plausibility check fails, when the fault is confirmed, then `speedValid` becomes false, VSTATE enters `Degraded`, conservative restrictions stay active, a DTC with snapshot is stored, and the safety island drives the required telltale and chime through its independent path.
- **Fault Injection:** CAN timeout, frozen speed value, E2E CRC or counter error, plausible-but-wrong speed that contradicts IMU and wheel speeds.
- **Recovery:** Valid, consistent signals for 1 s *(illustrative)* combined with the configured recovery condition (power cycle or secured reset after `Fault`) restore normal state and heal the DTC.
- **Linked Requirements:** `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-011`, `REQ-CDC-VSTATE-012`

#### SCN-CDC-VSTATE-006 - Key-off shutdown handshake

- **Scenario ID:** SCN-CDC-VSTATE-006
- **Title:** Key-off shutdown handshake
- **Preconditions:** State `Parked`; `Active` mode; no OTA or charging session; no pending update.
- **Trigger:** Body power management requests `Sleep` or power-off.
- **Expected Behavior:** Given the vehicle is parked, when the request arrives, then VSTATE publishes the sleep request, sends `ShutdownCommand` to HMI, AUDIO and NAV, waits up to 2 s *(illustrative)* for save-state acknowledgements, then grants sleep to the safety island, which stops the guests and removes SoC power.
- **Fault Injection:** One guest never acknowledges; a guest keeps writing storage; a new wake event arrives during shutdown.
- **Recovery:** On timeout a DTC is stored and the safety island forces the guest stop; a wake during shutdown aborts the shutdown and returns the state machine to `Parked`.
- **Linked Requirements:** `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-013`

#### SCN-CDC-VSTATE-007 - Wake from sleep with wake-source reporting

- **Scenario ID:** SCN-CDC-VSTATE-007
- **Title:** Wake from sleep with wake-source reporting
- **Preconditions:** State `Sleep`; safety island in standby; wake sources armed (door, CAN partial networking, Ethernet, timer).
- **Trigger:** Door opens, or a CAN/Ethernet wake frame arrives, or a scheduled OTA wake occurs.
- **Expected Behavior:** Given a valid wake source, when the safety island powers the SoC, then VSTATE starts in `Init`, validates signals, enters `Parked`, publishes the wake source and reason, and never enters `Driving` without valid speed and gear.
- **Fault Injection:** Wake signal chatters repeatedly; wake arrives while a previous OTA session is still marked active; invalid wake source identifier.
- **Recovery:** Wake chatter is debounced for 50 ms *(illustrative)* and rejected with a DTC after the threshold; an OTA wake is honoured only if the session is still valid, otherwise the state resolves to `Parked`.
- **Linked Requirements:** `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-013`

#### SCN-CDC-VSTATE-008 - Driving restrictions at the threshold

- **Scenario ID:** SCN-CDC-VSTATE-008
- **Title:** Driving restrictions at the threshold
- **Preconditions:** State `Driving`; center display previously allowed video while parked; valid speed and gear.
- **Trigger:** Speed crosses 5 km/h *(illustrative)* with gear `D`, debounced for 100 ms.
- **Expected Behavior:** Given the vehicle is moving, when the threshold is crossed, then VSTATE sets `videoLockout`, `settingsLockout` and `keyboardLockout`, publishes the change immediately, and HMI applies it; the flags clear only after a valid debounced standstill in gear `P`.
- **Fault Injection:** Speed becomes invalid above the threshold; gear `D` and `R` reported simultaneously; speed oscillates around the threshold.
- **Recovery:** Restriction stays asserted while speed is invalid; oscillation is filtered by debounce and hysteresis; conflicting gear is treated as implausible and stored as a DTC.
- **Linked Requirements:** `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-006`

#### SCN-CDC-VSTATE-009 - QM guest or hypervisor failure

- **Scenario ID:** SCN-CDC-VSTATE-009
- **Title:** QM guest or hypervisor failure
- **Preconditions:** State `Driving`; `VM-IVI` running normally; safety island monitoring guest heartbeats.
- **Trigger:** `VM-IVI` misses three consecutive 100 ms heartbeats *(illustrative)* due to a hang or crash.
- **Expected Behavior:** Given the QM guest is unavailable, when the heartbeat loss is detected, then VSTATE keeps publishing state from `VM-SAFE`, the safety island resets or restarts only the QM guest, a DTC is stored, `InfotainmentDegraded` is flagged, and safety telltales continue unaffected.
- **Fault Injection:** CPU starvation induced by a QM workload; simulated hypervisor scheduling fault; memory pressure.
- **Recovery:** Guest restarts and returns heartbeats; VSTATE clears the degraded flag after a successful self-test; if `VM-SAFE` itself fails, the safety island takes over the telltale and chime paths.
- **Linked Requirements:** `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-012`

#### SCN-CDC-VSTATE-010 - Implausible charging data

- **Scenario ID:** SCN-CDC-VSTATE-010
- **Title:** Implausible charging data
- **Preconditions:** State `Charging`; SOC and charging power updating every 100 ms *(illustrative)*.
- **Trigger:** SOC jumps from 40 to 95 percent in one cycle, charging power is negative, or the BMS service becomes unreachable.
- **Expected Behavior:** Given the plausibility check rejects the value, when the fault occurs, then VSTATE flags the energy data invalid or stale, publishes the last valid SOC with a stale marker, keeps the charging state only while charger-connected is valid, stores a DTC, and navigation receives the stale flag for conservative range handling.
- **Fault Injection:** Out-of-range SOC, duplicated message with old counter, service timeout, conflicting charger-connected flags from CAN and Ethernet.
- **Recovery:** Three consecutive valid values *(illustrative)* restore validity and heal the DTC; conflicting source flags are resolved by the configured priority and a DTC.
- **Linked Requirements:** `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-007`, `REQ-CDC-VSTATE-011`

#### SCN-CDC-VSTATE-011 - OTA abort on state change

- **Scenario ID:** SCN-CDC-VSTATE-011
- **Title:** OTA abort on state change
- **Preconditions:** State `OTA`; update session active; standstill previously confirmed by the safety island.
- **Trigger:** Door opens, gear leaves `P`, brake is released, charger is plugged in, SOC falls below the threshold, or the safety-island cross-check disagrees.
- **Expected Behavior:** Given the safe-state precondition no longer holds, when the event is detected, then VSTATE leaves `OTA`, sends an abort with reason to the OTA manager, updates `VehicleState` for HMI, and the update manager aborts installation or rolls back; safety functions are unaffected.
- **Fault Injection:** Bouncing gear signal, CAN timeout during `OTA`, cross-check timeout from the safety island.
- **Recovery:** Session is closed; VSTATE returns to `Parked`; any new OTA request must pass fresh gating including standstill confirmation.
- **Linked Requirements:** `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-008`

#### SCN-CDC-VSTATE-012 - Unauthorized diagnostic state simulation

- **Scenario ID:** SCN-CDC-VSTATE-012
- **Title:** Unauthorized diagnostic state simulation
- **Preconditions:** Diagnostic tester connected over DoIP or CAN; vehicle `Parked` or `Driving`.
- **Trigger:** Tester sends RoutineControl (0x31) to simulate a state; a QM guest invokes the service directly; an attacker replays a previous SecurityAccess exchange.
- **Expected Behavior:** Given the request is not authenticated or the vehicle is moving, when the routine is requested, then VSTATE rejects it (security access denied or conditions not correct), never publishes a simulated state, logs a security event and, where configured, stores a DTC.
- **Fault Injection:** Brute-force seed/key attempts, replayed SecurityAccess response, routine request from QM guest, invalid session or sequence.
- **Recovery:** Request rejected without state change; after a valid authenticated request at standstill the routine is allowed and its result is logged.
- **Linked Requirements:** `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-010`, `REQ-CDC-VSTATE-011`

#### SCN-CDC-VSTATE-013 - Time synchronisation loss

- **Scenario ID:** SCN-CDC-VSTATE-013
- **Title:** Time synchronisation loss
- **Preconditions:** State `Parked` or `Driving`; gPTP time base synchronized; `TimeSync.timeBaseValid` true.
- **Trigger:** gPTP grandmaster is lost, or the time offset exceeds the configured threshold.
- **Expected Behavior:** Given the time base becomes invalid, when the next state publication occurs, then VSTATE continues the state machine on a local monotonic clock, marks `timeBaseValid` false and flags new event timestamps, stores a DTC, and does not change vehicle state because of the time jump alone.
- **Fault Injection:** gPTP master loss, time jump larger than 1 s *(illustrative)*, duplicate or stale time messages.
- **Recovery:** Resynchronisation restores `timeBaseValid`, heals the DTC and resumes globally timestamped events; a time jump alone never causes a state transition.
- **Linked Requirements:** `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-011`, `REQ-CDC-VSTATE-013`

## 7. Internal Data and Error Handling

- **Key state variables:** `currentState`, `previousState`, `stateEntryTime`, `lastTransitionReason`, `signalValid[]`, `speedValid`, `standstillDebounced`, `plausibilityFailCount`, `guestHeartbeat[]`, `nvmStateCrcValid`, `timeBaseValid`, `otaGrantId`.
- **Validity flags:** every signal carries `valid`, `stale` and `timeBaseValid`; consumers must treat invalid speed as moving and invalid charging data as unknown.
- **Counters:** E2E receive counters per source, heartbeat counters per guest, debounce counters, plausibility fail counters, DTC occurrence counters.

| Fault | Detection | Reaction | Safe default | DTC class |
|---|---|---|---|---|
| CAN/Ethernet signal timeout or E2E failure | Receive timeout timer, E2E status | Mark invalid, re-evaluate state, enter `Degraded` when safety-relevant | Speed invalid means moving; restrictions stay on | Communication |
| Speed/gear plausibility failure | Cross-check speed, wheel speeds, acceleration, gear, safety island | Enter `Degraded` or `Fault` per section 3 | Conservative restrictions, OTA blocked | Functional / safety |
| Charging status stale or out of range | Stale timer, range check, sequence check | Flag stale/invalid, keep last valid value marked stale, DTC | Range unknown; navigation uses conservative consumption | Communication / functional |
| Guest heartbeat lost | Heartbeat counter and timestamp | Mark guest degraded, request guest reset to hypervisor/safety island | State publication continues from `VM-SAFE` | Platform |
| Safety-island cross-check disagreement | `SafetyIslandStatus` comparison | Block OTA, keep restrictions, enter `Degraded` | Treated as moving / not parked | Safety / functional |
| NVM state corrupted | CRC check at startup | Discard stored state, default to `Parked` path | `Init` then `Parked` only | Storage |
| Time sync lost | `TimeSync` status and offset check | Flag time base invalid, keep local monotonic time | No state change from time alone | Communication |
| Unauthorised service or routine | Caller identity, session, SecurityAccess state | Reject request, log security event | No state change | Security / diagnostics |

## 8. Scheduling and Resource Notes

All budgets are **engineering assumptions (illustrative)** and must be replaced by measured WCET and timing analysis on the selected SoC and OS.

| Task / thread | Period or trigger | WCET budget | Placement | Notes |
|---|---|---|---|---|
| Signal acquisition and validation | 10 ms | 2 ms | `VM-SAFE`, real-time priority | Copies and validates CAN/Ethernet signals; no dynamic allocation |
| State machine evaluation | 20 ms | 1 ms | `VM-SAFE` | Deterministic state evaluation after acquisition |
| Plausibility monitor | 20 ms | 2 ms | `VM-SAFE` | Speed/gear/standstill cross-check with IMU and safety island |
| `VehicleState` publication | 20 ms and on change | 1 ms | `VM-SAFE` | SOME/IP or shared-memory publication with heartbeat |
| Guest heartbeat supervision | 50 ms | 1 ms | `VM-SAFE` | Timeout after 3 missed 100 ms heartbeats |
| OTA/shutdown coordination | Event-driven | 5 ms per step | `VM-SAFE` | Deadlines 2 s shutdown, 1 s OTA confirmation |
| Diagnostics and DTC processing | Event / 100 ms | 5 ms | `VM-SAFE` | Snapshot capture outside the critical state-evaluation path |

Memory budget *(illustrative)*: under 8 MB code, under 32 MB data excluding shared buffers, and a static pool for signal snapshots. Reentrancy: state evaluation is single-threaded; publication reads an immutable snapshot. No QM guest can map the state memory; IPC uses a hypervisor-controlled channel with fixed-size messages.

## 9. Verification

- **Unit tests:** state transition table and guards, debounce counters, plausibility algorithms, validity propagation, DTC triggers. Safety-relevant units target full branch coverage and MC/DC where required by the SWC ASIL.
- **Interface tests:** CAN FD and SOME/IP signal injection with E2E profiles, timeout, invalid values; service discovery and subscription; consumer-side staleness detection.
- **Integration and HIL tests:** restbus simulation of gateway, powertrain, body and safety island; state-machine walk-through; shutdown and wake sequences; gPTP loss; guest crash and reset.
- **Fault injection:** signal freeze, CRC/counter corruption, safety-island cross-check disagreement, NVM corruption, stuck heartbeat, power drop during `OTA`, diagnostic replay and unauthorised routine calls.
- **Timing and resource tests:** execution time of every task, end-to-end state publication latency, shutdown acknowledgement deadline, CPU and memory load under worst-case QM background load.
- **Vehicle tests:** drive-off threshold and hysteresis, charging start/end, OTA gating (with a test update manager), sleep/wake current measurement.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (proposed ID) |
|---|---|---|---|
| `REQ-BODY-SYS-020` | `REQ-CDC-VSTATE-001` | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010` | `UT-CDC-VSTATE-001`, `IT-CDC-VSTATE-001`, `HIL-CDC-VSTATE-001` |
| `REQ-BODY-SYS-030`, `REQ-BODY-SYS-001` | `REQ-CDC-VSTATE-002` | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-011` | `UT-CDC-VSTATE-002`, `HIL-CDC-VSTATE-002` |
| `REQ-BODY-SYS-020` (plausibility) | `REQ-CDC-VSTATE-003` | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-008` | `UT-CDC-VSTATE-003`, `HIL-CDC-VSTATE-003` |
| `REQ-BODY-SYS-020` | `REQ-CDC-VSTATE-004` | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009`, `SCN-CDC-VSTATE-013` | `IT-CDC-VSTATE-002`, `HIL-CDC-VSTATE-004` |
| `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023` | `REQ-CDC-VSTATE-005` | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` | `HIL-CDC-VSTATE-005` |
| `REQ-BODY-SYS-028` | `REQ-CDC-VSTATE-006` | `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-005` | `UT-CDC-VSTATE-004`, `HIL-CDC-VSTATE-006` |
| `REQ-BODY-SYS-030` | `REQ-CDC-VSTATE-007` | `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-010` | `IT-CDC-VSTATE-003`, `HIL-CDC-VSTATE-007` |
| `REQ-BODY-SYS-030` | `REQ-CDC-VSTATE-008` | `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-011` | `HIL-CDC-VSTATE-008` |
| `REQ-BODY-SYS-026`, `REQ-BODY-SYS-016` | `REQ-CDC-VSTATE-009` | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009` | `PEN-CDC-VSTATE-001`, `HIL-CDC-VSTATE-009` |
| `REQ-BODY-SYS-014`, `REQ-BODY-SYS-021` | `REQ-CDC-VSTATE-010` | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-012` | `SEC-CDC-VSTATE-001`, `PEN-CDC-VSTATE-002` |
| `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | `REQ-CDC-VSTATE-011` | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010`, `SCN-CDC-VSTATE-012`, `SCN-CDC-VSTATE-013` | `DIAG-CDC-VSTATE-001`, `HIL-CDC-VSTATE-010` |
| `REQ-BODY-SYS-020` | `REQ-CDC-VSTATE-012` | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-009` | `HIL-CDC-VSTATE-011` |
| `REQ-BODY-SYS-001` | `REQ-CDC-VSTATE-013` | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007`, `SCN-CDC-VSTATE-013` | `HIL-CDC-VSTATE-012` |

## 11. References

**Reality cross-check**

| Claim | Reality / source | Notes |
|---|---|---|
| Safety-relevant output paths and QM paths can be separated by a hypervisor plus a safety island | [Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) | Vendor claims; accessed 2026-12-25. Project-specific FFI evidence is still required. |
| Vehicle signals on CAN/Ethernet are protected with E2E mechanisms and timeouts | [AUTOSAR Safety Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf); `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | Normative platform and repository basis; accessed 2026-12-25. |
| Software updates are only allowed with sufficient power and in a safe state | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Normative; accessed 2026-12-25. |

**Numbered references**

1. [UNECE - UN Regulation No. 156 (Software Update and Software Update Management System)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
2. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
3. [ISO 14229-1:2026 - Unified diagnostic services - Application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
4. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2) (accessed 2026-12-25)
5. [ISO 11898-2:2016 - CAN data link layer and physical signalling](https://www.iso.org/standard/67244.html) (accessed 2026-12-25)
6. [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-25)
7. [ISO 26262-9:2018 - ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
8. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
9. [UNECE - UN Regulation No. 155 (Cyber security and cyber security management system)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25)
10. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
11. [AUTOSAR - Explanation of Safety Overview R24-11 (PDF)](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-25)
12. [UNECE - UN Regulation No. 121 (Identification of controls, tell-tales and indicators)](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) (accessed 2026-12-25)
13. [Qualcomm onQ - Snapdragon Ride Flex SoC](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
14. [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25)
