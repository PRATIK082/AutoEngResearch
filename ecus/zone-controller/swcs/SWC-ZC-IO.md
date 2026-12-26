# SWC-ZC-IO: Zonal Body I/O Abstraction and LIN Master

**SWC ID:** SWC-ZC-IO  
**ECU:** [ECU-ZONE-ZCU](../README.md)  
**Partitions:** P1 Classic AUTOSAR body/QM (hardwired I/O abstraction, debounce, LIN master, body function mapping) and P2 safety partition (safety drive monitor for anti-pinch and wiper paths) - see [architecture](../architecture.md)  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-ZC-IO provides the zone controller's **body I/O abstraction**: it acquires hardwired switches and analog sensors, debounces and validates them, drives local body loads through PWM/digital outputs and the eFuse array, acts as **LIN master** for the body sub-networks (rain/light sensor, seat switch panel, HVAC panel, mirror, ambient lighting, smart actuators) and executes or forwards body function requests for lighting, door, seat, wiper and HVAC. It maps the classic BCM functionality either **co-located/virtualized** in the zone controller or **forwarded** to a central HPC, with identical externally observable behaviour for either allocation.

**It does:** sample and debounce digital inputs with plausibility checks; acquire and filter analog inputs (NTC temperatures, potentiometers, supply voltage sense); generate PWM/digital drive commands with ramping; monitor current/driver feedback for open load, short and stall; run LIN master schedules, sleep/wake transitions and frame timeout supervision; map inputs and routed requests to body functions; request load enables from [SWC-ZC-POWER](SWC-ZC-POWER.md); provide sensor values, actuator states and fault status to SWC-ZC-GATEWAY and local consumers; store I/O DTCs via Dem; reject unsafe diagnostic actuator requests.

**It does not:** switch or protect eFuse channels directly (requests go through SWC-ZC-POWER; the eFuse hardware limits current); route bus traffic or run network management ([SWC-ZC-GATEWAY](SWC-ZC-GATEWAY.md)); implement UDS services (Dcm/Dem in the BSW); decide global body strategy where the OEM allocates it (for example automatic-light rules, seat memory policy or climate control strategy in the central HPC); execute the safety-rated overcurrent shutdown for zone feeders (P2 SWC-ZC-POWER element).

**Sibling body SWCs that provide the function logic or actuators on other ECUs (reference allocations):** lighting - [SWC-LIGHT-BEAM](../../lighting-driver/swcs/SWC-LIGHT-BEAM.md), [SWC-LIGHT-DIAG](../../lighting-driver/swcs/SWC-LIGHT-DIAG.md), [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md); door/window - [SWC-BCM-DOOR](../../bcm/swcs/SWC-BCM-DOOR.md), [SWC-DDM-LOCK](../../door-module/swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](../../door-module/swcs/SWC-DDM-WIN.md); seat - [SWC-SEAT-POS](../../seat-module/swcs/SWC-SEAT-POS.md), [SWC-SEAT-HVAC](../../seat-module/swcs/SWC-SEAT-HVAC.md); wiper - [SWC-BCM-WIPER](../../bcm/swcs/SWC-BCM-WIPER.md). The zone I/O abstraction replaces or complements these allocations when body functions are consolidated into the zone controller.

**Safety relevance (illustrative).** The safety drive monitor for anti-pinch window control and wiper operation is treated as ASIL B (illustrative, pending HARA per ISO 26262-3; the body baseline allows anti-pinch and some lighting functions to carry ASIL A/B). All other I/O requirements are QM. Body function links: [exterior lighting](../../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011`), [door control](../../../book/02-domains/body/03-functions/door-control.md) (canonical `REQ-BODY-DOOR-014`), [window control](../../../book/02-domains/body/03-functions/window-control.md) (anti-pinch `REQ-BODY-WIN-001`), [seat comfort](../../../book/02-domains/body/03-functions/seat-comfort.md) (`REQ-BODY-SEAT-001`), [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md) (`REQ-BODY-WIP-001`, `-004`, `-010`), climate control (function page planned; `REQ-BODY-CLI-001`). Check the [body domain overview](../../../book/02-domains/body/README.md) for current page status.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-IO-01 | `IF-ZC-IO-001` `DioRawIn` (channel id, raw level, timestamp) | Dio / IoHwAb driver | 10 ms sampling | Wetting current controlled by driver; raw value is debounced in the SWC |
| P-IO-02 | `IF-ZC-IO-002` `AdcRawIn` (channel id, raw value, timestamp) | Adc / IoHwAb driver | 10 ms | Filtered and checked for range/plausibility |
| P-IO-03 | `IF-ZC-GATEWAY-004` `RoutedBodyCmd` (function id, command, value, validity) | SWC-ZC-GATEWAY (from BCM/HPC or local logic) | Event plus 20 ms cyclic | Invalid flag or timeout forces the function default (off/manual fallback) |
| P-IO-04 | `IF-ZC-IO-004` `LinRxFrame` (frame id, data, checksum status, cluster) | LinIf / LIN driver | Per schedule, 10-50 ms (illustrative) | Timeout and checksum errors reported by the LIN driver/IF |
| P-IO-05 | `IF-ZC-POWER-004` `ZonePowerMode`, `LoadShedLevel` | [SWC-ZC-POWER](SWC-ZC-POWER.md) | Event plus 100 ms cyclic | Drives channel state machine and output enable |
| P-IO-06 | `IoFeedback` (current sense, driver fault flags, position/Hall if fitted) | eFuse array / motor driver / ADC | 10 ms | Used for open-load, short, stall and plausibility checks |
| P-IO-07 | `DiagIoRequest` (0x2F/0x31 request, authenticated flag, vehicle speed) | Dcm (after 0x27/0x29 security check) | Event | Accepted only with authentication, standstill and timeout rules |
| P-IO-08 | `LocalBodyState` (door ajar, lock state, seat occupancy where wired) | Local body logic / other zone SWCs | 10-20 ms | Used for interlocks and plausibility |
| P-IO-09 | `IF-ZC-IO-008` `BodyFunctionCfg` (variant coding: which functions are local vs forwarded) | NvM / variant coding | Start-up and on coding change | CRC-protected; mismatch -> factory-default mapping and DTC |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-IO-10 | `IF-ZC-IO-003` `PwmDriveCmd` (channel id, duty, frequency, ramp, enable) | Pwm / Dio driver (motor pre-driver, high-side driver) | 10 ms cyclic refresh | Safe default: disable, duty 0 percent |
| P-IO-11 | `IF-ZC-IO-004` `LinMasterSchedule` / `LinTxFrame` (cluster, schedule id, frame id, data) | LinIf / LIN driver | Per schedule | Master request frames and slave response slots |
| P-IO-12 | `IF-ZC-IO-005` `LoadEnableReq` (channel id, enable/PWM, priority class, requester) | [SWC-ZC-POWER](SWC-ZC-POWER.md) | Event plus 100 ms cyclic | Request times out after 300 ms (illustrative) in SWC-ZC-POWER |
| P-IO-13 | `IF-ZC-IO-007` `BodySensorValue` (signal id, value, unit, quality, validity, timestamp) | SWC-ZC-GATEWAY, local body logic, SWC-ZC-POWER | 10-20 ms | Debounced switches and validated analog/LIN values |
| P-IO-14 | `IF-ZC-IO-006` `IoFaultStatus` (channel id, fault code, debounce state, snapshot) | Dem, SWC-ZC-POWER, safety element | Event plus 100 ms cyclic | Snapshot includes current, voltage, temperature, mode |
| P-IO-15 | `IoActuatorStatus` (function id, state, position if known, fault) | SWC-ZC-GATEWAY, local body logic | 20 ms | Used for telltales and plausibility |
| P-IO-16 | `LinClusterStatus` (cluster id, schedule state, frame error counters, slave status) | SWC-ZC-GATEWAY, Dem | 100 ms | Timeout and error status |
| P-IO-17 | `SafetyDriveCmd` / `SafetyDriveStatus` (E2E-protected) | P2 safety element (shared memory) | 10 ms | Drive commands and feedback for the safety drive monitor |

### Data Types

| Data type | Definition | Range / notes |
|---|---|---|
| `DioRawIn` / `SwitchState` | Raw and debounced digital input | Raw level; debounced: released, pressed, invalid; change counter, timestamp |
| `AdcRawIn` / `SensorValue` | Raw ADC and validated analog value | Value, unit, quality (valid, substituted, invalid), validity flag |
| `PwmDriveCmd` | Motor/blower/dimming drive command | Duty 0-100 percent, frequency, ramp time, enable |
| `LinFrame` | LIN frame | Frame id (6-bit protected id internally), 1-8 byte data, checksum status, cluster id |
| `LinSchedule` | LIN schedule table | Schedule id (normal, sleep, diagnostic), slot list, frame cycle |
| `LoadEnableReq` | Load enable request to SWC-ZC-POWER | Channel id, enable/PWM, priority class (SAFETY, COMFORT_1, COMFORT_2, KEEP_ALIVE), requester id |
| `IoChannelDiag` | Channel diagnostic state | Open load, short to ground, short to battery, stuck, over-temperature, driver fault; debounce counter; snapshot |
| `BodySensorValue` | Published body signal | Signal id, value, unit, quality, validity, timestamp |

## 3. Internal Behaviour and State Machine

Each I/O channel and LIN cluster is governed by the channel state machine below. Inputs are debounced (default 20 ms, illustrative) before a state change is accepted; outputs require a valid request, a permitted zone power mode and a valid configuration before they are enabled. On fault the channel moves to `Degraded` (substituted/limited operation) and to `Latched` after repeated faults.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Off: config valid and zone mode not RUN
    Init --> Debounce: request active and zone mode RUN
    Debounce --> Active: debounce time elapsed
    Debounce --> Off: request removed before debounce elapsed
    Active --> Degraded: feedback fault or request timeout
    Degraded --> Active: fault cleared and hysteresis elapsed
    Degraded --> Latched: repeat fault count exceeded
    Active --> Off: request removed or zone mode SLEEP_PREP
    Degraded --> Off: zone mode SLEEP_PREP
    Off --> Sleep: zone mode SLEEP
    Sleep --> Init: wake event
    Latched --> Init: service clear and power cycle
```

**Body function mapping (co-located vs forwarded)**

| Body function | Local inputs / sensors | Local outputs / LIN slaves | Co-located logic in the ZCU | Forwarded to central logic |
|---|---|---|---|---|
| Exterior lighting (`REQ-BODY-EXT-011`) | Light switch (hardwired or LIN), rain/light sensor (LIN) | Lighting feeder enable via SWC-ZC-POWER; LIN lighting driver or PWM | Lamp request mapping, auto-light execution, lamp-out feedback | Automatic-light decision rules if allocated centrally |
| Door / latch (`REQ-BODY-DOOR-014`) | Door ajar and latch switches (hardwired or LIN) | Lock motor via local driver or door module; LIN | Ajar/lock state acquisition, debounce, request forwarding | Locking strategy, walk-away logic, theft alarm if central |
| Seat (`REQ-BODY-SEAT-001`) | Seat switch panel (LIN), occupancy/belt switch (hardwired) | Seat motor PWM/H-bridge, heater PWM, LIN seat module | Switch request mapping, motion stop on release, stall/thermal monitoring | Memory recall and heating strategy if central |
| Wiper / washer (`REQ-BODY-WIP-001`, `-004`) | Rain/light sensor (LIN), wiper stalk (hardwired or LIN) | Wiper motor PWM/high-side, washer pump, heater | Wiper speed request mapping, park position, rain-sensor-driven request | Automatic wiper strategy if central |
| Climate (`REQ-BODY-CLI-001`) | HVAC panel (LIN), NTC temperatures (ADC) | Blower PWM, air-distribution actuators, compressor request via Gateway | Panel request mapping, blower control execution | HVAC control strategy (central climate ECU/HPC) |
| Mirrors (`REQ-BODY-MIR-001`) | Mirror switch (hardwired or LIN) | Mirror motor drives (LIN or local) | Request mapping, fold/unfold execution | Memory/reverse kerb view logic if central |

**LIN master behaviour (illustrative).** Each cluster runs a time-triggered schedule (normal, sleep and diagnostic schedules) with frame slots of 10-100 ms. Master request frames and slave response frames are handled through LinIf/LIN driver; missing or corrupted frames are detected within the configured frame timeout (3 missed frames, illustrative) and reported as invalid. In SLEEP, the LIN master stops the normal schedule and issues the configured go-to-sleep command where required; wake occurs on a wake-up pulse or zone wake event ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25; [LIN Consortium technology](https://www.lin-cia.org/technology/), accessed 2026-12-25).

**Safety drive monitor (P2 element, illustrative).** For the anti-pinch window path and wiper drive, the P2 safety element samples drive current and position feedback every 10 ms (illustrative), checks plausibility against the commanded duty and stops the drive in the safe direction when an obstruction or sensor fault is detected within the configured fault reaction time (illustrative at most 100 ms). If the current-sense signal is stuck or implausible, the monitor treats the drive as faulted and inhibits the closing direction rather than trusting the sensor.

## 4. Sequence Diagram

The sequence shows an ambient-light sensor update over LIN leading to a lighting request through the gateway, followed by an invalid-frame fallback:

```mermaid
sequenceDiagram
    participant RLS as Rain and light sensor LIN slave
    participant IO as SWC-ZC-IO LIN master
    participant GW as SWC-ZC-GATEWAY
    participant BODY as Body lighting logic local or HPC
    participant PWR as SWC-ZC-POWER
    RLS-->>IO: LIN frame ambient lux and rain state
    IO->>IO: check checksum, frame timeout, range and plausibility
    alt value valid
        IO->>GW: BodySensorValue ambient lux
        GW->>BODY: routed signal or SOME/IP event
        BODY->>GW: lamp request low beam
        GW->>IO: RoutedBodyCmd lamp request
        IO->>PWR: LoadEnableReq lighting feeder
        PWR-->>IO: feeder enabled status
        IO->>IO: drive lamp channel request and confirm status
    else frame invalid or timed out
        IO->>GW: BodySensorValue with invalid quality
        IO->>IO: store DTC and mark cluster degraded
        BODY->>GW: fallback to manual light switch state
    end
```

If the lighting logic is co-located in the zone controller, the BODY and GW steps collapse into a local SWC-to-SWC exchange through the RTE; the externally observable result is the same (`REQ-ZC-IO-006`).

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ZC-IO-001 Acquire and debounce body switches and sensors | Switch edge, analog change or LIN frame | Sample/acquire, validate range and plausibility, debounce, publish validated value with quality and timestamp | `BodySensorValue` reflects stable state; bouncing values rejected |
| UC-ZC-IO-002 Execute body load commands | Valid routed or local request (lamp, wiper, seat, blower) | Validate request and zone mode, request load enable from SWC-ZC-POWER, drive PWM/output within limits, monitor feedback | Load runs as requested; faults detected and reported |
| UC-ZC-IO-003 Operate LIN body sub-network as master | Wake into RUN or schedule change | Start cluster, run normal schedule, process frames, supervise timeouts, switch to sleep schedule on power mode change | Frames exchanged in schedule; timeout/corruption flagged |
| UC-ZC-IO-004 Detect I/O faults and enter degraded behaviour | Open/short/stuck detection, LIN timeout, sensor implausible | Debounce fault, substitute safe state, store DTC snapshot, notify consumers, inhibit unsafe drive | Faulted channel isolated; other channels unaffected; degraded function declared |

#### UC-ZC-IO-001 - Acquire and debounce body switches and sensors

- **Actors:** Driver/occupant operating switches, rain/light sensor and other LIN slaves, analog sensors.
- **Goal:** Published body signals are valid, stable and timely.
- **Preconditions:** Zone in RUN or ACC, channel configuration CRC valid, LIN schedules running.
- **Trigger:** Switch edge on a digital input, ADC value change, or LIN frame reception.
- **Main success scenario:** (1) Sample digital input every 10 ms (illustrative). (2) Apply debounce time (20 ms illustrative) and plausibility checks. (3) For LIN frames, check checksum, timeout and signal range. (4) Publish value with quality and timestamp within 50 ms of stable change (illustrative).
- **Alternative A1 - pulse shorter than debounce:** rejected, state unchanged.
- **Alternative A2 - sensor plausibility fails:** publish invalid quality and configured substitute value.
- **Fault F1 - ADC conversion timeout or stuck value:** substitute, DTC.
- **Fault F2 - LIN frame missing or checksum error:** signal invalid, DTC after configured timeout, schedule continues.
- **Postconditions:** Success: validated signal published. Degraded: invalid/safe value published, DTC stored.
- **Linked requirements and scenarios:** REQ-ZC-IO-001, REQ-ZC-IO-002, REQ-ZC-IO-004; SCN-ZC-IO-001, SCN-ZC-IO-002.

#### UC-ZC-IO-002 - Execute body load commands

- **Actors:** Occupant (light switch, wiper stalk, seat switch), central HPC function, local body logic, SWC-ZC-POWER.
- **Goal:** The requested body load runs with correct timing, limits and diagnostics.
- **Preconditions:** Zone in RUN/ACC as required by the function, configuration valid, no latched channel fault.
- **Trigger:** Valid local input or routed request (for example low beam on, wiper low speed, seat forward, blower 60 percent).
- **Main success scenario:** (1) Validate request, priority class and zone power mode. (2) Request the load channel from SWC-ZC-POWER where the load is eFuse-fed. (3) Ramp PWM/output to the target. (4) Monitor current and driver feedback. (5) Report actuator status.
- **Alternative A1 - request withdrawn:** stop within 100 ms (illustrative) with a controlled ramp.
- **Alternative A2 - load shedding level forbids the load:** reject comfort request, report the restriction.
- **Fault F1 - stall or overcurrent detected:** stop drive in the safe direction, DTC, inhibit retry per policy.
- **Fault F2 - feedback contradicts command:** stop and report channel fault; other channels keep running.
- **Postconditions:** Success: load at target state. Failure: load off/safe direction, DTC stored, actuator status reports fault.
- **Linked requirements and scenarios:** REQ-ZC-IO-003, REQ-ZC-IO-005, REQ-ZC-IO-006; SCN-ZC-IO-003, SCN-ZC-IO-004.

#### UC-ZC-IO-003 - Operate LIN body sub-network as master

- **Actors:** LIN slaves (rain/light sensor, seat switch panel, HVAC panel, mirror, ambient lighting), SWC-ZC-GATEWAY, SWC-ZC-POWER.
- **Goal:** Deterministic LIN frame exchange with supervised timeouts and controlled sleep/wake.
- **Preconditions:** Zone awake, cluster configured, schedule tables present and CRC valid.
- **Trigger:** Zone mode enters RUN/ACC or a schedule switch is requested; later power mode changes to SLEEP_PREP/SLEEP.
- **Main success scenario:** (1) Start normal schedule. (2) Exchange master request and slave response frames per slot. (3) Publish received signals. (4) On power mode change, switch to sleep schedule and issue go-to-sleep where configured. (5) On wake, restart schedule and verify slave responses.
- **Alternative A1 - diagnostic schedule needed:** switch to diagnostic schedule only through an authenticated diagnostic request.
- **Fault F1 - slave missing frames:** mark its signals invalid, set DTC, continue other slots.
- **Fault F2 - LIN bus stuck dominant:** stop schedule, DTC, report wake/sleep issue to SWC-ZC-POWER.
- **Postconditions:** Success: cluster operational or asleep as requested; faults tracked per slave/frame.
- **Linked requirements and scenarios:** REQ-ZC-IO-004, REQ-ZC-IO-009; SCN-ZC-IO-002, SCN-ZC-IO-004.

#### UC-ZC-IO-004 - Detect I/O faults and enter degraded behaviour

- **Actors:** SWC-ZC-POWER, P2 safety element, Dem/Dcm, driver via telltale.
- **Goal:** Faults are isolated, reported and never cause unsafe actuation.
- **Preconditions:** Channel active or periodically tested.
- **Trigger:** Open load, short to ground/battery, stuck input, sensor implausibility, repeat stall.
- **Main success scenario:** (1) Detect fault from driver feedback or plausibility. (2) Debounce (100 ms illustrative). (3) Put channel into `Degraded` with substitute safe state. (4) Store DTC snapshot. (5) After repeat-fault count, move to `Latched` and stop retries. (6) Report to consumers and driver where required.
- **Alternative A1 - transient fault clears within hysteresis time:** return to Active automatically.
- **Fault F1 - fault on a safety-relevant drive (anti-pinch/wiper):** P2 monitor stops the drive, inhibits unsafe direction, reports to driver; DTC.
- **Postconditions:** Faulted channel isolated; other channels continue; diagnostics available; recovery only by hysteresis or service clear.
- **Linked requirements and scenarios:** REQ-ZC-IO-005, REQ-ZC-IO-007, REQ-ZC-IO-008; SCN-ZC-IO-003, SCN-ZC-IO-005, SCN-ZC-IO-006.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-ZC-IO-001 | **Digital input acquisition and debounce.** The SWC shall sample hardwired digital inputs every 10 ms (illustrative), debounce each input for a configurable time (default 20 ms, illustrative), reject pulses shorter than the debounce time, and publish a validated state change within 50 ms (illustrative) of a stable input change. | Switch bounce on door, latch and seat switches must not create false states. | QM | `REQ-BODY-SYS-020` | Test - HIL switch bounce injection and timing measurement | SCN-ZC-IO-001, SCN-BODY-SYS-020 | Draft |
| REQ-ZC-IO-002 | **Analog sensor acquisition and plausibility.** The SWC shall acquire analog inputs (NTC temperatures, potentiometers, supply voltage sense) with a configured filter, check range and plausibility, flag out-of-range values as invalid within 50 ms (illustrative), and provide the configured substitute value. | Sensors can fail open, short or drift; consumers need validity and a safe substitute. | QM | `REQ-BODY-SYS-020` | Test - HIL open, short and out-of-range sensor injection | SCN-ZC-IO-002 | Draft |
| REQ-ZC-IO-003 | **PWM drive and safety-relevant motor monitoring.** For safety-relevant drives (window anti-pinch path, wiper), the SWC safety element shall verify drive current, position feedback and stall/obstruction conditions every 10 ms (illustrative), stop the drive in the safe direction and notify the safety partition within the configured fault reaction time (illustrative at most 100 ms) when an obstruction or feedback fault is detected; an implausible or stuck current-sense signal shall be treated as a fault and inhibit the closing direction. | Anti-pinch occupant protection and wiper stall protection require timely, independent safe reaction. | B | `REQ-BODY-WIN-001`, `REQ-BODY-WIP-003`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`; illustrative ASIL B allocation pending HARA | Test - HIL motor load/stall bench and current-sense fault injection; Analysis - FMEA and FFI | SCN-ZC-IO-003, SCN-BODY-WIN-001 | Draft |
| REQ-ZC-IO-004 | **LIN master scheduling and timeout supervision.** The SWC shall operate as LIN master on the body sub-networks according to the configured schedule tables, process master request and slave response frames, detect missing or corrupted frames within the configured frame timeout (illustrative 3 missed frames), mark affected signals invalid and record a DTC. | LIN sensors and panels are a major body signal source; timeouts must not leave stale values in use. | QM | `REQ-BODY-SYS-020`; ISO 17987-1:2025; LIN Consortium | Test - HIL LIN rest-bus simulation, schedule and timeout injection | SCN-ZC-IO-002, SCN-ZC-IO-004 | Draft |
| REQ-ZC-IO-005 | **I/O diagnostics and degraded substitution.** The SWC shall detect open-load, short-to-ground, short-to-battery and stuck-input faults from driver feedback and plausibility checks, debounce them (illustrative 100 ms), store DTCs with channel snapshot via Dem, and substitute the configured safe state for the affected channel without affecting other channels. | Isolates faults and makes body electrical faults diagnosable. | QM | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | Test - HIL per-channel fault-injection matrix; Analysis - diagnostic coverage review | SCN-ZC-IO-005, SCN-BODY-SYS-013 | Draft |
| REQ-ZC-IO-006 | **Body function mapping and co-located or forwarded execution.** The SWC shall map acquired inputs and routed requests to the configured body functions (lighting, door, seat, wiper, HVAC), execute them co-located in the zone controller or forward them to the central HPC according to the variant configuration, and produce the same externally observable outputs for either allocation. | Body function allocation between zone controller and central HPC is OEM-specific; behaviour must be equivalent. | QM | `REQ-BODY-EXT-011`, `REQ-BODY-SEAT-001`, `REQ-BODY-WIP-004`, `REQ-BODY-DOOR-014` (as allocated); `StR-BODY-PWR-003` | Test - HIL allocation equivalence test (local vs forwarded) | SCN-ZC-IO-006, SCN-BODY-EXT-012 | Draft |
| REQ-ZC-IO-007 | **Power-mode and sleep/wake behaviour of I/O.** In sleep the SWC shall disable all non-wake outputs, apply the configured pull-ups/pull-downs, retain required channel state in NvM, and after wake or reset shall not drive any output until the zone power mode and configuration are valid (preventing unintended actuation). | No unintended load actuation on power-mode change, wake or reset. | QM | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-007`; `StR-BODY-WIN-005` | Test - HIL sleep/wake and reset actuator-monitoring test | SCN-ZC-IO-006, SCN-BODY-SYS-003, SCN-BODY-SYS-007 | Draft |
| REQ-ZC-IO-008 | **Secured diagnostic I/O control.** The SWC shall accept UDS InputOutputControlByIdentifier (0x2F) or RoutineControl (0x31) I/O actuation only after successful SecurityAccess (0x27) or Authentication (0x29), while vehicle speed is below 5 km/h (illustrative), for at most 30 s (illustrative) per request, and shall log each actuation with the synchronized timestamp. | Diagnostic actuator tests move physical loads; misuse must be prevented and auditable. | QM | `REQ-BODY-SYS-014`; ISO 14229-1:2026 | Test - negative security tests, HIL standstill interlock test, log inspection | SCN-ZC-IO-005, SCN-BODY-SYS-014 | Draft |
| REQ-ZC-IO-009 | **LIN master power management and slave configuration.** The SWC shall switch LIN clusters between operational, sleep and diagnostic schedules on zone power-mode changes or authenticated diagnostic requests, issue LIN go-to-sleep commands as configured, and allow slave configuration or NAD assignment only in a secured diagnostic session. | LIN clusters must sleep for quiescent current and must not be reconfigured without authorization. | QM | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`; ISO 17987-1:2025 | Test - HIL LIN sleep current and wake timing; diagnostic configuration test | SCN-ZC-IO-004, SCN-ZC-IO-006 | Draft |

### Scenarios

#### SCN-ZC-IO-001 - Door/latch switch bounce and stable state publication

- **Preconditions:** ZCU in RUN or ACC, door ajar switch and latch switch wired to local digital inputs, debounce configured to 20 ms (illustrative).
- **Trigger:** Door switch closes with contact bounce for 15 ms, then stays closed.
- **Expected Behavior:** Bounces are rejected; the debounced "door ajar" state is published within 50 ms (illustrative) of the stable closure; a 5 ms glitch is ignored and does not produce a state change; power-mode and wake logic receive the stable state.
- **Fault Injection:** Stuck-at-closed switch (no edge for a long time while other signals indicate door open); contact resistance causing intermittent reads.
- **Recovery:** Stuck switch is detected by plausibility against the latch/motor state after the configured time, DTC stored; intermittent reads are filtered by debounce.
- **Linked Requirements:** REQ-ZC-IO-001; `SCN-BODY-SYS-020`.

#### SCN-ZC-IO-002 - Rain/light sensor LIN frame invalid or timed out during automatic light control

- **Preconditions:** Zone in RUN, automatic light control active (`REQ-BODY-EXT-011`), rain/light sensor on a LIN cluster, light switch in AUTO.
- **Trigger:** Sensor stops responding (frame timeout) or sends an out-of-range/invalid lux value (fault injection).
- **Expected Behavior:** The SWC marks the ambient-light signal invalid after the configured timeout (3 missed frames, illustrative), stores a DTC, and notifies the body lighting logic/gateway; the lighting function falls back to the manual light switch state or a defined safe lighting state (low beam on) instead of using stale sensor data; other LIN slaves on the cluster keep working.
- **Fault Injection:** Sensor frame disappears; second variant injects a CRC error and an implausible lux value above the physical range.
- **Recovery:** Valid sensor frames for the configured healing time restore the signal and clear the DTC; automatic light control resumes without a visible flicker.
- **Linked Requirements:** REQ-ZC-IO-002, REQ-ZC-IO-004, REQ-ZC-IO-006; `SCN-BODY-EXT-012`.

#### SCN-ZC-IO-003 - Window anti-pinch current-sense fault

- **Preconditions:** Zone in RUN, window closing in anti-pinch active mode on a safety-relevant drive channel monitored by the P2 element.
- **Trigger:** Current-sense signal sticks at a low value while the window motor actually meets an obstruction (fault injection), or the sense line is shorted.
- **Expected Behavior:** Plausibility check (commanded duty vs current and position feedback) detects the stuck/implausible sensor; the monitor treats the drive as faulted, stops the closing motion and inhibits further closing until the fault clears, within the configured fault reaction time (illustrative at most 100 ms); a DTC is stored and the fault is reported to the safety partition and driver notification path.
- **Fault Injection:** Stuck current-sense value; second variant injects a position-sensor mismatch.
- **Recovery:** The window can be opened; closing is inhibited until the channel is reset by power cycle or a service routine after the sensor fault is fixed.
- **Linked Requirements:** REQ-ZC-IO-003; `SCN-BODY-WIN-001`.

#### SCN-ZC-IO-004 - LIN panel timeout while a seat is moving

- **Preconditions:** ZCU in RUN, seat adjustment active from the LIN seat switch panel, seat motor driven through local PWM/H-bridge.
- **Trigger:** LIN seat switch panel stops transmitting switch frames while a switch was pressed (fault injection: LIN wire open or panel failure).
- **Expected Behavior:** After the configured frame timeout (3 missed frames, illustrative) the SWC treats the seat request as released/invalid, stops seat motion within 100 ms (illustrative), stores a DTC, and reports actuator status; other LIN slots and the other seat keep operating.
- **Fault Injection:** LIN bus open; second variant injects a corrupt checksum frame that looks like a valid direction request.
- **Recovery:** After valid frames return, seat operation is possible again; DTC heals after a clean cycle.
- **Linked Requirements:** REQ-ZC-IO-004, REQ-ZC-IO-005; `SCN-BODY-SEAT-001`.

#### SCN-ZC-IO-005 - Output channel open load and diagnostic actuator test

- **Preconditions:** Zone in RUN, an exterior lamp output on a local high-side channel enabled, vehicle stationary.
- **Trigger:** Lamp filament/LED opens (fault injection) so current falls below the open-load threshold while the output is on; later, a diagnostic tester requests a 0x2F actuator test without prior security access, then with valid access.
- **Expected Behavior:** Open load is debounced and stored as DTC with snapshot; channel state is reported as failed; lamp-out telltale request is raised; other channels continue. The unauthenticated 0x2F request is rejected with the applicable ISO 14229-1 negative response (for example 0x33 securityAccessDenied); with valid security access and standstill, the actuator test runs for at most 30 s (illustrative) and is logged. A request while vehicle speed is above 5 km/h (illustrative) is rejected.
- **Fault Injection:** Open load on one channel; unauthorised diagnostic request; actuator test request while moving.
- **Recovery:** Channel recovers and DTC heals after a valid lamp is fitted and the output succeeds; diagnostic actuation ends on timeout and restores normal control.
- **Linked Requirements:** REQ-ZC-IO-005, REQ-ZC-IO-008, REQ-ZC-IO-009; `SCN-BODY-SYS-013`, `SCN-BODY-SYS-014`.

#### SCN-ZC-IO-006 - Sleep entry with a held switch and wake without spurious actuation

- **Preconditions:** ZCU in ACC, a door switch is held closed (for example door open), seat/wiper loads idle; then power mode OFF and switch released.
- **Trigger:** Sleep preparation starts, then a LIN wake-up pulse or door switch edge wakes the zone.
- **Expected Behavior:** In sleep all non-wake outputs are off and pull-ups/pull-downs are applied; after wake, no output is driven until the zone power mode and configuration are valid; no lamp, wiper or seat actuator moves spontaneously; channel state stored in NvM is restored and only requested functions activate.
- **Fault Injection:** Reset during wake; second variant holds the LIN bus wake line active (sleep blocked, DTC after timeout).
- **Recovery:** Normal operation resumes after valid zone mode; blocked sleep recovers when the wake line clears.
- **Linked Requirements:** REQ-ZC-IO-007, REQ-ZC-IO-006, REQ-ZC-IO-009; `SCN-BODY-SYS-003`, `SCN-BODY-SYS-007`.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Initial / safe value |
|---|---|---|
| `channelCfg[ ]`, `channelState[ ]` | Per-channel configuration and state (Off, Debounce, Active, Degraded, Latched, Sleep) | Off; configuration CRC verified at start-up |
| `debounceCounter[ ]`, `faultDebounceCounter[ ]` | Input/output debounce and fault debounce counters | 0 |
| `lastStableInput[ ]` | Last accepted digital input state and timestamp | invalid |
| `sensorValue[ ]`, `sensorQuality[ ]` | Filtered analog/LIN value and quality (valid, substituted, invalid) | invalid |
| `pwmCmd[ ]`, `pwmActual[ ]` | Commanded and feedback drive values (duty, current) | 0 |
| `linScheduleState[ ]`, `linFrameTimeout[ ]` | Cluster schedule state and per-frame timeout counters | off, 0 |
| `repeatFaultCount[ ]` | Consecutive fault counter for latching | 0 |
| `diagActuationActive`, `diagActuationTimer` | Diagnostic actuator test session state | inactive, 0 |
| `bodyFunctionCfg`, `configCrc` | Variant coding (local vs forwarded) and CRC | mismatch -> factory default + DTC |

**Error detection and reaction**

| Fault | Detection | Reaction | Safe state | Recovery |
|---|---|---|---|---|
| Input stuck or implausible | Plausibility against related signals (latch/motor state, redundant path), change monitoring | Mark invalid, substitute configured default, DTC | Function uses safe default/manual mode | State change consistent with plausibility or service clear |
| ADC out of range / stuck | Range check, cross-check against supply | Substitute value, DTC | Consumer sees invalid quality | Valid reading |
| LIN frame missing or CRC error | Frame timeout (3 missed frames illustrative), checksum status | Signal invalid, default, DTC; other slots continue | Function fallback (manual switch, default speed) | Valid frames for healing time |
| LIN bus stuck dominant | Transceiver/LIN driver error state | Stop schedule, DTC, report sleep/wake problem | No LIN traffic; hardwired fallback where available | Bus released, schedule restarted |
| Open load | Current below threshold while output on | Channel state failed, DTC, lamp-out request | Channel reported failed; no retry beyond policy | Valid load and successful test, service clear |
| Short to ground / battery | Driver feedback, current/voltage plausibility | Channel off, DTC, repeat fault counter | Channel off; other channels unaffected | Hysteresis or service clear |
| Motor stall / obstruction | Current above threshold, position feedback mismatch | Stop drive in safe direction, DTC, inhibit unsafe direction on safety path | Drive stopped (safe direction) | Service clear; auto retry only where allowed |
| Current/position feedback implausible (safety path) | Plausibility against command, stuck detection | Treat as faulted; inhibit closing direction; notify P2 and Dem | Closing inhibited | Power cycle or service reset after repair |
| PWM driver / SPI feedback failure | Driver status, communication error | Outputs disabled, DTC | All affected outputs off | Reset |
| Diagnostic actuator request unauthorized or while moving | Dcm authentication flag, vehicle speed | Reject with ISO 14229-1 negative response, log | Normal control unchanged | Valid request under conditions |
| Configuration CRC error | Start-up / coding change | Factory default mapping (all outputs off), DTC | Conservative OFF | Re-code via secured diagnostics |

## 8. Scheduling and Resource Notes

| Task / runnable | Period | Trigger | WCET budget (illustrative) | Notes |
|---|---|---|---|---|
| I/O fast task (P1) | 10 ms | Cyclic | 2 ms | Digital sampling, debounce counters, PWM refresh, feedback checks, ADC read |
| LIN schedule and processing task (P1) | Per slot; 10-20 ms main function | Timer / LIN ISR events | 2 ms | Schedule table handling, frame copy, timeout counters |
| Safety drive monitor (P2) | 10 ms | Cyclic in P2 time window | 1.5 ms | Current/position plausibility, stall detection, safe-direction stop; static data |
| Body function mapping task (P1) | 20 ms | Cyclic + event | 2 ms | Local body request mapping, routed command validation, actuator status |
| Diagnostic and fault task (P1) | 50 ms | Cyclic + event | 2.5 ms | Fault debounce finalisation, DTC events, diagnostic actuator handling, NvM slow jobs |

- P2 safety drive monitor runs in its protected time window and reads feedback through an E2E-protected shared channel; it never depends on P1 scheduling to stop a drive.
- Channel tables, LIN schedules and signal buffers are statically sized; no dynamic memory allocation after start-up.
- LIN driver callbacks only copy frames into a lock-free buffer; all processing runs in the task context to bound interrupt load.
- Diagnostic actuator requests are queued and granted only in the 50 ms task after authentication and speed checks.

## 9. Verification

| Level | Verification | Examples |
|---|---|---|
| Unit | Requirement-based unit tests, structural coverage | Debounce algorithm boundary cases, plausibility checks, LIN timeout state, state machine transitions, diagnostic access checks; MC/DC for the ASIL B drive-monitor logic (illustrative target) |
| Interface | Driver and interface tests | Dio/Adc/Pwm/Lin driver fault injection, RTE port timeouts, E2E shared-memory channel with P2 |
| Integration | HIL with switch bounce generator, motor load bench, LIN rest-bus simulation, fault-injection box | Debounce, stall/obstruction stop, LIN timeout, open/short matrix, diagnostic actuation security and standstill interlock, sleep/wake output-off check |
| System / vehicle | Vehicle body electrical tests | Real lamps, wiper, seat and LIN panels; lamp-out telltale; seat motion stop; climate blower response; sleep current with LIN asleep |
| Analysis / review | Reviews and analysis | Channel FMEA, diagnostic coverage review, timing analysis of P2 reaction, variant coding equivalence review |

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenarios | SWC scenarios | Test |
|---|---|---|---|---|
| `REQ-BODY-SYS-020` | REQ-ZC-IO-001, REQ-ZC-IO-002 | `SCN-BODY-SYS-020` | SCN-ZC-IO-001 | HIL-ZC-IO-001 (switch bounce), HIL-ZC-IO-002 (sensor fault) |
| `REQ-BODY-WIN-001`, `REQ-BODY-WIP-003`, `REQ-BODY-SYS-027` | REQ-ZC-IO-003 | `SCN-BODY-WIN-001`, `SCN-BODY-SYS-027` | SCN-ZC-IO-003 | HIL-ZC-IO-003 (anti-pinch and current-sense fault), ANALYSIS-ZC-IO-001 (FMEA) |
| `REQ-BODY-SYS-020`, LIN standards | REQ-ZC-IO-004 | `SCN-BODY-SYS-020` | SCN-ZC-IO-002, SCN-ZC-IO-004 | HIL-ZC-IO-004 (LIN rest bus and timeout) |
| `REQ-BODY-SYS-013`, `-020`, `-027` | REQ-ZC-IO-005 | `SCN-BODY-SYS-013`, `SCN-BODY-SYS-027` | SCN-ZC-IO-005 | HIL-ZC-IO-005 (fault matrix) |
| `REQ-BODY-EXT-011`, `REQ-BODY-SEAT-001`, `REQ-BODY-WIP-004`, `REQ-BODY-DOOR-014` | REQ-ZC-IO-006 | `SCN-BODY-EXT-012`, `SCN-BODY-SEAT-001`, `SCN-BODY-WIP-001`, `SCN-BODY-DOOR-021` | SCN-ZC-IO-002, SCN-ZC-IO-006 | HIL-ZC-IO-006 (allocation equivalence) |
| `REQ-BODY-SYS-002`, `-003`, `-007` | REQ-ZC-IO-007 | `SCN-BODY-SYS-003`, `SCN-BODY-SYS-007` | SCN-ZC-IO-006 | HIL-ZC-IO-007 (sleep/wake/reset output-off) |
| `REQ-BODY-SYS-014` | REQ-ZC-IO-008 | `SCN-BODY-SYS-014` | SCN-ZC-IO-005 | HIL-ZC-IO-008 (diagnostic security and standstill) |
| `REQ-BODY-SYS-002`, `-004`, `-005`, `-023` | REQ-ZC-IO-009 | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023` | SCN-ZC-IO-004, SCN-ZC-IO-006 | HIL-ZC-IO-009 (LIN sleep/wake) |

## 11. References

1. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
2. [AUTOSAR CP R25-11 - Specification of LIN Driver](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_LINDriver.pdf) - accessed 2026-12-25.
3. [AUTOSAR CP R25-11 - Specification of ECU State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) - accessed 2026-12-25.
4. [AUTOSAR CP R25-11 - Specification of Watchdog Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) - accessed 2026-12-25.
5. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
6. [LIN Consortium - technology](https://www.lin-cia.org/technology/) - accessed 2026-12-25.
7. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
8. [ISO 26262 package (all parts)](https://www.iso.org/publication/PUB200262.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
9. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
10. Internal: [body domain overview](../../../book/02-domains/body/README.md); [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md); [seat comfort](../../../book/02-domains/body/03-functions/seat-comfort.md); [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md); [architecture](../architecture.md); [working concept](../working-concept.md).
