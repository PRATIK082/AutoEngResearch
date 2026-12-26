# SWC-BCM-WIPER: BCM Wiper and Washer Control Software Component

**SWC ID:** `SWC-BCM-WIPER` | **ECU:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](../README.md) - [BCM architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [ECU catalogue](../../README.md) - Body [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md)

<!-- Template: templates/swc-template.md -->

## 1. Purpose and Responsibilities

`SWC-BCM-WIPER` runs on the Body Control Module (`ECU-BODY-BCM`) and owns the wiper and washer coordination logic: interpretation of the front and rear wiper stalk, rain-sensor (AUTO) and intermittent wiping, speed-dependent dwell, wash-wipe cycles, park position and winter park requests, headlamp washer interlock, washer fluid level warning, service position, and detection and reaction to wiper stall or position loss. It commands the wiper motor control ECU over LIN (`IF-BCM-WIPER-001`) and drives the washer pumps through hardwired outputs (`IF-BCM-WIPER-006`).

The SWC explicitly **does not**:

- drive the wiper motor H-bridge, PWM or park actuator directly (owned by the wiper motor control ECU; the BCM sends mode/speed/park requests over LIN);
- measure rain intensity or ambient light (owned by the rain/light sensor, RLS, LIN slave);
- own the vehicle power mode (owned by `SWC-BCM-PWR`) or the headlamp state (owned by `SWC-BCM-LIGHT`);
- handle UDS protocol handling (owned by `SWC-BCM-DIAG`);
- provide the global body **fault-flow** narrative; the authoritative function page is the body [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md) page.

**Upstream body requirements and scenarios:** `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` with `SCN-BODY-WIP-001` to `SCN-BODY-WIP-005`, plus `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` (see the [wiper and washer page](../../../book/02-domains/body/03-functions/wiper-and-washer.md) and [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)).

**ASIL note:** wiper requirements tagged "A (illustrative)" and "B (illustrative)" are provisional allocations pending the body HARA (`REQ-BODY-SYS-024`); convenience washer functions are QM.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P-WiperStalk` | `WiperSwitchType` (front stalk OFF/AUTO-INT/LOW/HIGH, MIST, rear wiper, front/rear washer request) via `IF-BCM-WIPER-005` | `IoHwAb` (combination switch) | Event, debounce 20 to 50 ms (illustrative) | Ignored until debounced; washer switch is momentary |
| `P-RainData` | `RlsRainType` (rain intensity `uint8`, sensor status/validity) via `IF-BCM-WIPER-003` | RLS over LIN (Com/LinIf) | 50 to 100 ms (illustrative) | Timeout 1 s (illustrative) -> fallback to fixed manual intermittent; shared LIN frame with `SWC-BCM-LIGHT` |
| `P-VehicleSpeed` | `uint16` km/h via `IF-BCM-WIPER-004` | ESP/VCU over CAN FD | 20 ms (illustrative) | Speed-sensitive intermittent dwell and inhibit conditions; invalid -> default dwell for standstill |
| `P-PowerMode` | `BodyPowerModeType` | `SWC-BCM-PWR` over RTE | Event + 100 ms heartbeat | Wipers active in RUN/READY (ACC only if OEM enables); LOW_VOLTAGE sheds convenience wiping |
| `P-WiperFeedback` | `WiperFeedbackType` (motor current, Hall/angle, park switch, temperature, fault flags) via `IF-BCM-WIPER-002` | Wiper motor control ECU over LIN | 50 to 100 ms (illustrative) | Timeout 200 ms (illustrative) -> Fault; plausibility compare of Hall and park switch |
| `P-FluidLevel` | `bool` low washer fluid via `IF-BCM-WIPER-006` | Washer reservoir level switch (`IoHwAb`) | Event, debounce 3 consecutive readings or 10 s (illustrative) | Low-level warning cleared only after refill debounce |
| `P-HeadlampOn` | `bool` headlamps switched on | `SWC-BCM-LIGHT` over RTE | Event + 100 ms | Interlock for headlamp washer |
| `P-DiagControl` | `DiagRoutineType` / `IoControlType` via `IF-BCM-DIAG-003` | `SWC-BCM-DIAG` over RTE | Event | Executed only with authenticated session, standstill and valid voltage |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P-WiperCmd` | `WiperCmdType` (front mode, speed, wipe count, dwell, park target, rear wiper on/off) via `IF-BCM-WIPER-001` | Wiper motor control ECU over LIN | Event + 20 to 50 ms periodic (illustrative) | Safe default: OFF and park request on timeout, fault or low voltage |
| `P-WasherDrive` | `WasherDriveType` (front pump PWM, rear pump on/off, headlamp washer on/off) via `IF-BCM-WIPER-006` | `IoHwAb` -> washer pump drivers | Event + 10 ms PWM (illustrative) | Pumps off on overcurrent, low voltage or timeout; wash-wipe coordination with `P-WiperCmd` |
| `P-WasherWarning` | `bool` washer fluid low via `IF-BCM-WIPER-007` | Cockpit DC/cluster over CAN FD | Event + 100 ms (illustrative) | Cleared after refill debounce |
| `P-RainIntensity` | `uint8` rain intensity and validity | `SWC-BCM-LIGHT` over RTE | 100 ms | Supports automatic lighting coordination in heavy rain (OEM calibration; `StR-BODY-WIP-004`) |
| `P-WiperStatus` | `WiperStatusType` (state, active, fault flags, load demand) | `SWC-BCM-PWR`, `SWC-BCM-DIAG` over RTE | Event + 100 ms | Load demand for power budgeting; fault status for diagnostics |
| `P-DemEvent` | `DemEventType` (RLS timeout, stall, park position loss, pump fault/overcurrent, washer level low) | DEM via RTE | Event | Debounced before DTC confirmation |

### Interface identifiers owned by this SWC

| Interface ID | Port | Protocol / medium | Counterpart | Content | Cycle / timeout |
|---|---|---|---|---|---|
| `IF-BCM-WIPER-001` | `P-WiperCmd` | LIN frame, BCM as master | Wiper motor control ECU (LIN slave) | Front wiper mode (off, intermittent, low, high, service, winter park), speed, wipe count, dwell, park target; rear wiper command | Event + 20 to 50 ms (illustrative); slave defaults OFF on timeout |
| `IF-BCM-WIPER-002` | `P-WiperFeedback` | LIN frame, wiper ECU as slave | Wiper ECU -> BCM | Motor current, Hall/angle, park switch, temperature, fault flags | 50 to 100 ms (illustrative); timeout 200 ms |
| `IF-BCM-WIPER-003` | `P-RainData` | LIN frame, RLS as slave | RLS -> BCM | Rain intensity, sensor status/validity (shared LIN frame with `IF-BCM-LIGHT-003`) | 50 to 100 ms (illustrative); timeout 1 s |
| `IF-BCM-WIPER-004` | `P-VehicleSpeed` | CAN FD frame (vehicle bus) | ESP/VCU -> BCM | Vehicle speed | 20 ms (illustrative) |
| `IF-BCM-WIPER-005` | `P-WiperStalk` | Hardwired digital inputs (or steering-column LIN via IoHwAb) | Wiper stalk, MIST, rear wiper and washer switches | Stalk position, wipe request, washer request | Event, debounce 20 to 50 ms |
| `IF-BCM-WIPER-006` | `P-WasherDrive`, `P-FluidLevel` | Hardwired PWM/HSD outputs and digital input | BCM -> front/rear/headlamp washer pumps; washer level switch -> BCM | Washer pump drives; fluid level switch state | Event + 10 ms PWM (illustrative); outputs off on overcurrent |
| `IF-BCM-WIPER-007` | `P-WasherWarning` | CAN FD frame | BCM -> cockpit DC/cluster | Washer fluid low warning | Event + 100 ms (illustrative) |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Off: init complete and wiper parked
    Off --> Intermittent: stalk AUTO or INT with valid rain or speed map
    Off --> Low: stalk LOW
    Off --> High: stalk HIGH
    Off --> WasherCycle: washer switch active and voltage valid
    Off --> Service: ignition OFF stalk sequence
    Off --> Winter: winter park mode enabled
    Winter --> Off: winter park disabled
    Winter --> Low: stalk LOW
    Winter --> High: stalk HIGH
    Intermittent --> Low: stalk LOW or rain high debounced
    Intermittent --> High: stalk HIGH
    Intermittent --> Off: stalk OFF or AUTO disabled
    Low --> High: stalk HIGH
    High --> Low: stalk LOW
    Low --> Intermittent: stalk AUTO
    Low --> Off: stalk OFF and park confirmed
    High --> Off: stalk OFF and park confirmed
    WasherCycle --> Low: wash done and stalk LOW
    WasherCycle --> High: wash done and stalk HIGH
    WasherCycle --> Off: wash done and stalk OFF
    Intermittent --> Fault: stall or position loss
    Low --> Fault: stall or position loss
    High --> Fault: stall or position loss
    WasherCycle --> Fault: stall or pump fault
    Service --> Off: ignition ON or timeout
    Fault --> Off: fault cleared and power cycle
```

- **Init / Off:** outputs request wiper OFF and park until the first valid feedback confirms the wiper is parked; no wipe command is sent before the wiper motor control ECU feedback is valid.
- **Intermittent (AUTO/INT):** with the stalk in AUTO or INT, the SWC computes the dwell time from the rain intensity (`IF-BCM-WIPER-003`) and vehicle speed (`IF-BCM-WIPER-004`); with invalid rain data it uses a fixed manual intermittent dwell and records a DTC (`REQ-BODY-WIP-006`). Rain thresholds and dwell maps are OEM calibration (illustrative).
- **Low / High:** speed selection follows the debounced stalk within 200 ms (illustrative); a transition to OFF always requests park and waits for confirmation of the park position (`REQ-BODY-WIP-003`).
- **WasherCycle:** while the front or rear washer switch is active, the SWC runs the corresponding pump and coordinates a wash-wipe cycle (wiper sweeps while/after fluid is delivered, then parks). The headlamp washer is only activated when `P-HeadlampOn` is true and a windscreen washer request is present, and only once per cleaning period (illustrative) (`REQ-BODY-WIP-007`).
- **Service / Winter:** service position is entered only after the calibrated ignition-OFF stalk sequence (illustrative: ignition OFF then MIST within 20 s, held for more than 2 s). Winter park moves the wipers to the raised park target and is left when disabled or when wiping is selected.
- **Fault:** entered on stall/block (motor current above a calibrated threshold and/or Hall/angle speed below threshold within 1 s, illustrative), park-position loss, wiper ECU LIN timeout (200 ms illustrative) or washer pump overcurrent. The SWC requests wiper OFF, de-energises the pumps, inhibits further automatic attempts and reports DTC events. Recovery requires the fault to clear and a manual retry/power cycle.

### Priority and power-mode rules

- **Priority:** washer request starts or continues a wash-wipe cycle from Off, Winter or Service; a stalk OFF request ends wiping after the current park routine; a stall fault overrides every wipe request.
- **Low voltage / crank:** in `LOW_VOLTAGE`, `CRANK` or supply below 9 V (illustrative debounce 100 ms), the SWC inhibits the washer pumps and non-essential wiping, keeps the wiper OFF/park request, and resumes normal operation within 500 ms after supply recovery (`REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`).
- **Sleep:** on power mode SLEEP, the SWC commands park (if not already parked), stops the pumps and releases requests; the LIN slave is put to sleep by `SWC-BCM-PWR`.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant ST as Wiper stalk - IoHwAb
    participant RLS as Rain/light sensor - LIN
    participant WIPER as SWC-BCM-WIPER
    participant WEC as Wiper motor control ECU - LIN
    participant LIGHT as SWC-BCM-LIGHT
    participant DEM as Dem
    ST->>WIPER: IF-BCM-WIPER-005 stalk AUTO debounced
    RLS->>WIPER: IF-BCM-WIPER-003 rain intensity and status
    WIPER->>LIGHT: Rain intensity for lighting coordination
    WIPER->>WEC: IF-BCM-WIPER-001 intermittent command with dwell
    WEC-->>WIPER: IF-BCM-WIPER-002 current, Hall and park feedback
    alt Rain increases above high threshold debounced
        WIPER->>WEC: IF-BCM-WIPER-001 low or high speed command
    else Rain sensor invalid or LIN timeout over 1 s
        WIPER->>WIPER: Fallback to fixed manual intermittent dwell
        WIPER->>DEM: Rain sensor LIN timeout event
    else Stall or position loss detected
        WIPER->>WEC: IF-BCM-WIPER-001 off and park request
        WIPER->>DEM: Wiper stall or position loss event
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-BCM-WIPER-001` Manual wiper with park | Front wiper stalk moved to LOW, HIGH, INT or OFF | Debounce stalk -> send wiper command -> monitor feedback -> on OFF request park and confirm | Wipers run at selected speed or are parked |
| `UC-BCM-WIPER-002` Automatic rain wiping | Stalk in AUTO/INT, valid rain data | Compute dwell/speed from rain and vehicle speed -> command intermittent/low/high -> adjust as rain changes; fallback on sensor loss | Wipers clear the windscreen automatically, degraded to manual intermittent on sensor fault |
| `UC-BCM-WIPER-003` Wash-wipe and headlamp washer | Washer switch active, headlamps on | Run washer pump -> coordinate wash-wipe sweeps -> trigger headlamp washer when interlock holds -> check fluid level | Screen cleaned, low-fluid warning if applicable, pumps off |
| `UC-BCM-WIPER-004` Winter park and service position | Winter park enabled, or ignition OFF stalk sequence | Command raised park target or service position -> hold position -> return on disable/ignition ON | Wipers held in winter or service position |
| `UC-BCM-WIPER-005` Wiper fault handling and diagnostics | Stall, position loss, LIN timeout, pump fault, or tester routine request | Enter Fault/perform secured routine -> report DEM events -> allow recovery | Safe wiper state, DTC stored, service routine completed with result |

### Use case detail: `UC-BCM-WIPER-002` Automatic rain wiping

- **Actor(s):** driver (selects AUTO/INT), rain/light sensor, wiper motor control ECU; supporting: `SWC-BCM-PWR`, `SWC-BCM-LIGHT`, `SWC-BCM-DIAG`.
- **Goal:** the windscreen is kept clear automatically with a wipe frequency that follows the rain intensity and vehicle speed.
- **Preconditions:** power mode RUN/READY; stalk debounced in AUTO or INT; RLS LIN frames valid; wiper feedback valid; no active stall fault; supply voltage in range.
- **Trigger:** rain intensity above the minimum threshold, or stalk moved to AUTO while rain is already detected.
- **Main Success Scenario:**
  1. `SWC-BCM-WIPER` receives valid rain intensity and status over `IF-BCM-WIPER-003`.
  2. It selects intermittent wiping and computes the dwell time from rain intensity and vehicle speed.
  3. It sends the intermittent command with dwell over `IF-BCM-WIPER-001`.
  4. When rain intensity crosses the high threshold (debounced), it commands low or high speed as calibrated.
  5. The wiper motor control ECU executes the request and returns current, Hall and park feedback over `IF-BCM-WIPER-002`.
- **Alternative Scenarios:**
  - **A1 - Stalk moved to LOW/HIGH:** manual speed overrides the automatic mode within 200 ms (illustrative).
  - **A2 - Rain stops:** the SWC returns to intermittent with maximum dwell, then requests park and Off when the stalk is no longer in AUTO or rain stays below the stop threshold.
- **Fault Scenarios:**
  - **F1 - RLS invalid or LIN timeout (> 1 s illustrative):** fallback to fixed manual intermittent dwell, DEM event, automatic rain wiping unavailable indication.
  - **F2 - Wiper stall or position loss:** enter Fault, request wiper OFF, de-energise, store DTC.
  - **F3 - Wiper feedback timeout (> 200 ms illustrative):** enter Fault, request OFF, store DTC.
- **Postconditions:** success - wipers sweeping at the rain-appropriate rate; failure - safe OFF/park state, DTC stored, manual intermittent still available for sensor faults.
- **Linked Requirements and Scenarios:** `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-006`; `SCN-BCM-WIPER-002`, `SCN-BCM-WIPER-003`; body `REQ-BODY-WIP-002`, `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003`.
- **Notes:** wiper visibility functions carry an illustrative ASIL A allocation; confirm in HARA.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| `REQ-BCM-WIPER-001` | Manual front wiper modes and sweep control | On a debounced front wiper stalk selection in a permitted power mode, the SWC shall send the requested wiper mode (intermittent, low or high) over `IF-BCM-WIPER-001` within 200 ms (illustrative) and maintain the command until the stalk position changes or a higher-priority condition occurs. | Manual wiper control is the driver's primary means of restoring visibility in rain or snow. | A (illustrative; confirm HARA) | `REQ-BODY-WIP-001` | HIL test, bench test, vehicle test, timing measurement | `SCN-BCM-WIPER-001` | Draft |
| `REQ-BCM-WIPER-002` | Rain-sensor intermittent and auto wiping | When the stalk is in AUTO/INT and valid rain data is available, the SWC shall command intermittent wiping whose dwell time decreases as rain intensity and vehicle speed increase, and shall switch to low or high speed when rain intensity crosses the calibrated thresholds (debounced). | Automatic wiping keeps the windscreen clear without driver distraction and adapts to rain intensity. | A (illustrative; confirm HARA) | `REQ-BODY-WIP-002` | HIL test, SIL test, bench rain-simulation test, vehicle test | `SCN-BCM-WIPER-002` | Draft |
| `REQ-BCM-WIPER-003` | Park position and winter park mode | On deselection of wiping or completion of a wash-wipe cycle, the SWC shall request the park target and verify park confirmation from `IF-BCM-WIPER-002` before reporting the Off state; on winter park request it shall command the raised park target and hold it until disabled or wiping is selected. | Correct park position is required for visibility, mechanism protection and winter operation. | A (illustrative; confirm HARA) | `REQ-BODY-WIP-003` | HIL test, bench park-position test, vehicle test | `SCN-BCM-WIPER-001`, `SCN-BCM-WIPER-003` | Draft |
| `REQ-BCM-WIPER-004` | Front and rear washer pump control | While the front or rear washer switch is active and the supply voltage is valid, the SWC shall drive the corresponding washer pump and coordinate a wash-wipe cycle that delivers fluid ahead of the wiper sweep, and shall cut the pump on overcurrent, low voltage or a maximum continuous run time (illustrative 10 s). | Effective washer fluid delivery is needed to clean the screen, and pump protection prevents damage and fire risk. | QM | `REQ-BODY-WIP-004` | HIL test, bench test, overcurrent fault-injection test | `SCN-BCM-WIPER-004`, `SCN-BCM-WIPER-006` | Draft |
| `REQ-BCM-WIPER-005` | Stall, block detection and protection | When motor current exceeds a calibrated threshold and/or Hall/angle speed falls below a calibrated value within 1 s (illustrative), the SWC shall request wiper OFF, de-energise the wiper motion, inhibit automatic retries, and report a stall/block DTC event. | A stalled wiper can overheat or damage the motor and linkage; the mechanism must enter a safe state. | B (illustrative; confirm HARA) | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027` | HIL fault injection, stall bench test, vehicle snow-load test | `SCN-BCM-WIPER-003`, `SCN-BCM-WIPER-006` | Draft |
| `REQ-BCM-WIPER-006` | Rain/light sensor LIN supervision and fallback | The SWC shall supervise the rain-signal LIN frames, and when no valid rain data is received for more than 1 s (illustrative) shall fall back to a fixed manual intermittent dwell, report a DTC event and inhibit rain-dependent speed changes until valid data returns. | A failed rain sensor must not leave the driver without intermittent wiping or cause unexpected full-speed wiping. | A (illustrative; confirm HARA) | `REQ-BODY-WIP-006`; `REQ-BODY-SYS-020` | HIL fault injection, SIL test | `SCN-BCM-WIPER-002`, `SCN-BCM-WIPER-006` | Draft |
| `REQ-BCM-WIPER-007` | Headlamp washer interlock and cleaning period | The SWC shall actuate the headlamp washer only while `P-HeadlampOn` is true and a windscreen washer request is present, perform at least one cleaning cycle per activation, and suppress further headlamp cleaning during the configured cleaning period (illustrative). | Headlamp cleaning is only effective with headlamps on and must conserve washer fluid. | QM | `REQ-BODY-WIP-007` | HIL test, bench test | `SCN-BCM-WIPER-004` | Draft |
| `REQ-BCM-WIPER-008` | Wiper service position | The SWC shall enter and hold the wiper service position only after the calibrated ignition-OFF stalk sequence (illustrative: ignition OFF then MIST within 20 s, held for more than 2 s), shall de-energise the wiper drive once the position is reached, and shall leave the service position on ignition ON or after a timeout (illustrative 10 min). | Service position allows blade replacement and must not be entered unintentionally while driving. | QM | `REQ-BODY-WIP-008` | HIL test, bench test, vehicle test | `SCN-BCM-WIPER-005` | Draft |
| `REQ-BCM-WIPER-009` | Washer fluid level monitoring and warning | The SWC shall debounce the washer fluid level switch (illustrative: 3 consecutive low readings or 10 s), request the low-fluid warning via `IF-BCM-WIPER-007` and report the level status to DEM, and clear the warning only after the refill debounce condition is met. | The driver must be warned before washer fluid runs out, without nuisance warnings on fluid slosh. | QM | `REQ-BODY-WIP-009` | HIL test, bench test, vehicle test | `SCN-BCM-WIPER-004` | Draft |
| `REQ-BCM-WIPER-010` | Secured diagnostic actuator control and feedback supervision | The SWC shall accept wiper or washer commands from UDS InputOutputControlByIdentifier (0x2F) or RoutineControl (0x31) only when routed by `SWC-BCM-DIAG` with successful SecurityAccess (0x27) or Authentication (0x29), vehicle standstill and valid supply voltage; it shall supervise `IF-BCM-WIPER-002` for timeout (200 ms illustrative), plausibility and fault flags, and shall treat a timeout as a wiper fault. | Diagnostic wiper and washer actuation must be protected against misuse, and lost motor feedback must never leave the wiper uncontrolled. | QM | `REQ-BODY-WIP-010`; `REQ-BODY-SYS-014`; `REQ-BODY-SYS-020` | HIL test, integration test, security negative test | `SCN-BCM-WIPER-005`, `SCN-BCM-WIPER-006` | Draft |

### Scenarios

#### SCN-BCM-WIPER-001 - Manual wiping, park and sleep/wake

- **Preconditions:** Vehicle in RUN/READY, wiper feedback valid and wiper parked, stalk in OFF, supply voltage in range.
- **Trigger:** Driver moves the front wiper stalk to LOW, then back to OFF; later the vehicle powers down and wakes.
- **Expected Behavior:** `SWC-BCM-WIPER` sends the low-speed command over `IF-BCM-WIPER-001` within 200 ms (illustrative) of the debounced stalk change; when the stalk returns to OFF, it requests park and reports Off only after `IF-BCM-WIPER-002` confirms the park position. On power-mode release the SWC keeps the park request and sends no further wipe commands; after sleep and wake the wiper stays parked until a new stalk request. Given/When/Then: given the stalk is moved to LOW, when the command is debounced, then wipers run at low speed; given the stalk returns to OFF, then the wipers park.
- **Fault Injection:** Stalk contact bounce; park switch not confirming within 2 s (illustrative) -> position-loss fault.
- **Recovery:** Stalk bounce is filtered by the 20 to 50 ms debounce; a park-confirmation failure follows the Fault path (see `SCN-BCM-WIPER-003`), and normal operation resumes after the fault clears and the wiper parks.
- **Linked Requirements:** `REQ-BCM-WIPER-001`, `REQ-BCM-WIPER-003`; body `REQ-BODY-WIP-001`, `REQ-BODY-WIP-003`, `SCN-BODY-WIP-001`.

#### SCN-BCM-WIPER-002 - Rain-sensor auto wiping and LIN timeout fallback

- **Preconditions:** Vehicle in RUN, stalk in AUTO, RLS LIN frames valid, wiper feedback valid.
- **Trigger:** Rain intensity rises from light to heavy; in a second run the RLS LIN frames stop arriving.
- **Expected Behavior:** With valid rain data, the SWC shortens the intermittent dwell as rain intensity and vehicle speed increase, and switches to low or high speed when the calibrated threshold is crossed (debounced). When no valid rain data arrives for more than 1 s (illustrative), the SWC switches to a fixed manual intermittent dwell, reports a DTC event and does not perform rain-dependent speed changes until valid data returns. Given/When/Then: given AUTO and heavy rain, when the threshold is crossed, then the wiper speed increases; given a sensor timeout, then fixed intermittent wiping continues and a DTC is stored.
- **Fault Injection:** RLS frame with invalid status or value; LIN stop for more than 1 s; implausible rain jump.
- **Recovery:** Valid rain frames for the debounce period restore automatic dwell/speed control; the DTC heals per DEM configuration; the wiper does not jump to high speed on recovery.
- **Linked Requirements:** `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-006`; body `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003`.

#### SCN-BCM-WIPER-003 - Snow-block stall protection and safe state

- **Preconditions:** Vehicle in RUN, wipers operating at low or high speed, wiper linkage blocked by snow/ice.
- **Trigger:** Motor current exceeds the calibrated threshold and Hall/angle speed falls below the calibrated value within 1 s (illustrative).
- **Expected Behavior:** `SWC-BCM-WIPER` requests wiper OFF over `IF-BCM-WIPER-001`, de-energises the wiper motion, inhibits further automatic wipe attempts, and reports the stall/block DTC event with snapshot data (supply voltage, power mode, motor current). Given/When/Then: given wipers are running, when the mechanism stalls, then the drive is switched off within the fault detection window and a DTC is stored.
- **Fault Injection:** Mechanically blocked linkage; current-sense threshold crossing; Hall signal stuck; wiper feedback LIN timeout.
- **Recovery:** After the blockage is removed and the fault clears, a manual wiper stalk request (or power cycle, per OEM strategy) allows a new attempt; the SWC parks the wiper if position feedback is valid; otherwise a position-loss DTC remains.
- **Linked Requirements:** `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-010`; body `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `SCN-BODY-WIP-004`, `REQ-BODY-SYS-027`.

#### SCN-BCM-WIPER-004 - Washer cycle with low fluid and headlamp washer

- **Preconditions:** Vehicle in RUN/READY, headlamps on, washer reservoir level above low threshold, wiper parked, supply voltage valid.
- **Trigger:** Driver holds the windscreen washer switch; later the reservoir level switch opens (low fluid).
- **Expected Behavior:** `SWC-BCM-WIPER` drives the front washer pump via `IF-BCM-WIPER-006`, coordinates wash-wipe sweeps over `IF-BCM-WIPER-001`, and actuates the headlamp washer once because headlamps are on and a windscreen washer request is present; further headlamp cleaning is suppressed during the cleaning period. When the level switch reads low for 3 consecutive readings or 10 s (illustrative), the SWC requests the low-fluid warning via `IF-BCM-WIPER-007` and reports the level status. Given/When/Then: given the washer switch is held, when the pumps run, then fluid is delivered ahead of the sweep and the headlamp washer fires once; given low fluid, then the warning is shown.
- **Fault Injection:** Washer pump overcurrent (blocked nozzle); low fluid while washing; headlamps off during washer request (headlamp washer must not fire).
- **Recovery:** The pump is cut on overcurrent or timeout and a pump fault DTC is stored; the warning stays active until refill is debounced; the next washer request after fault clearing works normally.
- **Linked Requirements:** `REQ-BCM-WIPER-004`, `REQ-BCM-WIPER-007`, `REQ-BCM-WIPER-009`; body `REQ-BODY-WIP-004`, `REQ-BODY-WIP-007`, `REQ-BODY-WIP-009`, `SCN-BODY-WIP-005`.

#### SCN-BCM-WIPER-005 - Secured diagnostic wiper routine and service position

- **Preconditions:** Vehicle standstill, ignition OFF (for service position sequence) or extended diagnostic session with SecurityAccess (0x27) or Authentication (0x29), supply voltage in valid range.
- **Trigger:** Driver performs the ignition-OFF stalk sequence (ignition OFF then MIST within 20 s, held more than 2 s, illustrative); separately, tester requests a wiper routine via 0x31 or actuator control via 0x2F.
- **Expected Behavior:** On the calibrated stalk sequence with ignition OFF, the SWC commands the service position, holds it with the drive de-energised, and leaves service on ignition ON or timeout. On a secured diagnostic request, the SWC executes the wiper motion or washer pump test, reports the result, and restores the previous state; requests without authentication, at vehicle speed above 0 or at invalid voltage are rejected. Given/When/Then: given ignition OFF and the stalk sequence, when it completes, then wipers move to service position; given a tester routine without security access, then it is rejected.
- **Fault Injection:** Routine requested without security access; vehicle speed non-zero; supply voltage below 9 V; service position requested while wipers are running at high speed (sequence must be ignored).
- **Recovery:** On rejection/abort the SWC keeps or restores the normal wiper state; after the service timeout or ignition ON the wipers return to park; diagnostic override expires and normal control resumes.
- **Linked Requirements:** `REQ-BCM-WIPER-008`, `REQ-BCM-WIPER-010`; body `REQ-BODY-WIP-008`, `REQ-BODY-WIP-010`, `SCN-BODY-WIP-004`, `SCN-BODY-WIP-005`, `REQ-BODY-SYS-014`.

#### SCN-BCM-WIPER-006 - Low-voltage inhibit and pump overcurrent

- **Preconditions:** Vehicle in READY or CRANK, wiper and washer available, supply voltage sagging during a cold crank or a blocked washer nozzle.
- **Trigger:** KL30 falls below 9 V for more than 100 ms (illustrative) during a washer request; in a second run the washer pump current exceeds its threshold.
- **Expected Behavior:** On low voltage, `SWC-BCM-WIPER` inhibits the washer pumps and non-essential wiping, keeps the wiper OFF/park request, reports the supply condition through `SWC-BCM-PWR`/DEM, and resumes normal operation within 500 ms after the supply returns to the normal range. On pump overcurrent the SWC cuts the pump drive immediately and stores a pump fault DTC; the low-fluid warning is not triggered by the overcurrent alone. Given/When/Then: given a washer request during undervoltage, when the supply falls below 9 V, then the pump stops; given recovery, then the wiper resumes within 500 ms.
- **Fault Injection:** Voltage dip below 9 V during wash; pump current above threshold; supply recovery to 11 V (illustrative hysteresis).
- **Recovery:** After voltage recovery, normal stalk and rain-sensor wiping resumes; the pump can be retried manually after the fault condition clears; DTC healing follows DEM configuration.
- **Linked Requirements:** `REQ-BCM-WIPER-004`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-006`, `REQ-BCM-WIPER-010`; body `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`, `REQ-BODY-WIP-004`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`.

## 7. Internal Data and Error Handling

### 7.1 Key internal data

| Variable / counter | Type | Purpose |
|---|---|---|
| `wiperState` | enum `Init, Off, Intermittent, Low, High, WasherCycle, Service, Winter, Fault` | Wiper state machine (section 3) |
| `wiperRequestedMode` / `wiperFrequency` | enum / enum | Last requested mode and speed to compare against feedback |
| `dwellTime` | `uint16` ms | Computed intermittent dwell from rain intensity and vehicle speed |
| `rainIntensity` / `rainValid` / `rainAge` | `uint8` / `bool` / `uint16` ms | Rain data and supervision; timeout 1 s (illustrative) |
| `feedbackAge` / `feedbackValid` | `uint16` ms / `bool` | Supervision of `IF-BCM-WIPER-002`; timeout 200 ms (illustrative) |
| `stallTimer` | `uint16` ms | Duration over which current/speed thresholds indicate stall; 1 s target (illustrative) |
| `washerRunTimer` / `headlampWashTimer` | `uint16` ms / `uint16` s | Pump maximum run time and headlamp washer cleaning period |
| `fluidLowDebounce` / `fluidRefillDebounce` | `uint8` / `uint8` | Low-fluid debounce (3 readings or 10 s) and refill clear debounce |
| `serviceSequenceTimer` | `uint16` s | Window for the ignition-OFF stalk sequence and service timeout |
| `diagOverrideActive` / `diagOverrideTimer` | `bool` / `uint16` s | Secured actuator override supervision |

### 7.2 Error detection and reaction

| Error / condition | Detection | Reaction | Recovery |
|---|---|---|---|
| Rain sensor invalid or LIN timeout | Invalid status or `IF-BCM-WIPER-003` age > 1 s | Fallback to fixed manual intermittent dwell, DEM event, no rain-dependent speed changes | Valid rain frames for debounce period |
| Wiper feedback timeout | `IF-BCM-WIPER-002` age > 200 ms | Enter Fault, request wiper OFF, DEM event | Fault clear + manual retry or power cycle |
| Stall / block | Current above threshold and/or Hall speed below threshold within 1 s | Enter Fault, request OFF, de-energise, inhibit automatic retries, DEM event | Blockage removed and fault cleared -> manual retry |
| Park position loss | Park switch not confirmed within 2 s after park request | Enter Fault, DEM event; keep wiper OFF | Position feedback valid after service/manual cycle |
| Washer pump overcurrent or dry run | Current above threshold or pump run time above maximum (illustrative 10 s) | Cut pump immediately, DEM event | Fault condition cleared; next manual request retries |
| Washer fluid low | Level switch low for 3 readings or 10 s | Request low-fluid warning via `IF-BCM-WIPER-007`, DEM event | Refill debounce clears warning |
| Vehicle speed invalid | CAN FD timeout (1 s illustrative) | Use default standstill dwell map; no speed-sensitive changes | Valid speed frames |
| Low voltage / crank | Power mode LOW_VOLTAGE or KL30 < 9 V debounced | Inhibit pumps and non-essential wiping, keep OFF/park request | Supply recovered and power mode RUN -> resume within 500 ms |
| Invalid coding | NVM checksum mismatch at init | Safe default: wipers OFF, manual modes functional, automatic rain wiping disabled; DEM event | Authenticated recoding (`REQ-BODY-SYS-029`) |

## 8. Scheduling and Resource Notes

- **Tasks:** stalk processing, rain dwell computation and wash-wipe sequencing run in `BcmBody20ms` (20 ms); stall supervision, pump current monitoring and output updates run in `BcmFast10ms` (10 ms); fluid debounce and timers run in `BcmSlow100ms`.
- **WCET budget (illustrative):** 0.7 ms in the 20 ms body task and 0.4 ms in the 10 ms fast task, about 4 to 5 % CPU; confirm on target.
- **Stack / heap:** static allocation only; estimated 2 KB stack (illustrative); no dynamic memory.
- **Reentrancy:** runnables are non-reentrant; `washerRunTimer`, `stallTimer` and `wiperState` are updated in one task or under critical sections; RTE used for `P-HeadlampOn` and `P-PowerMode`.
- **LIN scheduling:** wiper command and feedback frames are scheduled by `SWC-BCM-PWR`/LinIf; the SWC tolerates LIN frame gaps up to the 200 ms feedback timeout and never blocks the 10 ms task on LIN.

## 9. Verification

| Level | Method | Focus | Example test IDs |
|---|---|---|---|
| Unit | White-box unit test on host/target | State transitions, dwell computation, rain threshold debounce, stall timer, pump timers, fluid debounce, service sequence | `UTP-BCM-WIPER-001` to `UTP-BCM-WIPER-007` |
| Integration | SIL / component integration on RTE | RTE ports with `SWC-BCM-PWR`, `SWC-BCM-LIGHT`, `SWC-BCM-DIAG`; LIN frame mapping; DEM events | `ITP-BCM-WIPER-001` |
| HIL | Hardware-in-the-loop with LIN wiper/RLS simulation and CAN FD restbus | Auto wiping, sensor timeout, stall, overcurrent, low voltage, service position, secured routines | `HIL-BCM-WIPER-001` to `HIL-BCM-WIPER-006` |
| Bench | Motor/linkage bench, rain simulation, pump bench | Stall thresholds, park confirmation, washer delivery, headlamp washer interlock | `BENCH-BCM-WIPER-001`, `BENCH-BCM-WIPER-002` |
| Vehicle | Vehicle test | Real rain/dry wiping, snow-load stall, noise/wipe quality, service position | `VEH-BCM-WIPER-001` |
| Security | Negative test | 0x2F/0x31 requests rejected without authentication, at standstill violation and at undervoltage | `SEC-BCM-WIPER-001` |

**Coverage targets (illustrative):** 100 % statement coverage and at least 95 % branch coverage for ASIL-tagged requirements, 100 % requirement-to-test traceability.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-WIP-001` | `REQ-BCM-WIPER-001` | `SCN-BCM-WIPER-001`; body `SCN-BODY-WIP-001` | `UTP-BCM-WIPER-001`, `HIL-BCM-WIPER-001` |
| `REQ-BODY-WIP-002` | `REQ-BCM-WIPER-002` | `SCN-BCM-WIPER-002`; body `SCN-BODY-WIP-002` | `UTP-BCM-WIPER-002`, `HIL-BCM-WIPER-002`, `BENCH-BCM-WIPER-001` |
| `REQ-BODY-WIP-003` | `REQ-BCM-WIPER-003` | `SCN-BCM-WIPER-001`, `SCN-BCM-WIPER-003`; body `SCN-BODY-WIP-001`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-004` | `UTP-BCM-WIPER-003`, `BENCH-BCM-WIPER-001` |
| `REQ-BODY-WIP-004` | `REQ-BCM-WIPER-004` | `SCN-BCM-WIPER-004`, `SCN-BCM-WIPER-006`; body `SCN-BODY-WIP-005` | `UTP-BCM-WIPER-004`, `HIL-BCM-WIPER-004`, `BENCH-BCM-WIPER-002` |
| `REQ-BODY-WIP-005` | `REQ-BCM-WIPER-005` | `SCN-BCM-WIPER-003`, `SCN-BCM-WIPER-006`; body `SCN-BODY-WIP-004` | `HIL-BCM-WIPER-003`, `BENCH-BCM-WIPER-001`, `VEH-BCM-WIPER-001` |
| `REQ-BODY-WIP-006` | `REQ-BCM-WIPER-006` | `SCN-BCM-WIPER-002`; body `SCN-BODY-WIP-003` | `HIL-BCM-WIPER-002`, `ITP-BCM-WIPER-001` |
| `REQ-BODY-WIP-007` | `REQ-BCM-WIPER-007` | `SCN-BCM-WIPER-004`; body `SCN-BODY-WIP-005` | `HIL-BCM-WIPER-004` |
| `REQ-BODY-WIP-008` | `REQ-BCM-WIPER-008` | `SCN-BCM-WIPER-005`; body `SCN-BODY-WIP-004` | `HIL-BCM-WIPER-005`, `VEH-BCM-WIPER-001` |
| `REQ-BODY-WIP-009` | `REQ-BCM-WIPER-009` | `SCN-BCM-WIPER-004`; body `SCN-BODY-WIP-005` | `UTP-BCM-WIPER-006`, `HIL-BCM-WIPER-004` |
| `REQ-BODY-WIP-010` | `REQ-BCM-WIPER-010` | `SCN-BCM-WIPER-005`, `SCN-BCM-WIPER-006`; body `SCN-BODY-WIP-005` | `ITP-BCM-WIPER-001`, `SEC-BCM-WIPER-001` |
| `REQ-BODY-SYS-006` / `-007` / `-008` (supply) | `REQ-BCM-WIPER-004`, `REQ-BCM-WIPER-005` (low-voltage inhibit, safe state) | `SCN-BCM-WIPER-006`; body `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008` | `HIL-BCM-WIPER-006` |
| `REQ-BODY-SYS-020` (timeouts/validity) | `REQ-BCM-WIPER-006`, `REQ-BCM-WIPER-010` | `SCN-BCM-WIPER-002`, `SCN-BCM-WIPER-003` | `HIL-BCM-WIPER-002`, `HIL-BCM-WIPER-003` |
| `REQ-BODY-SYS-027` (safe state) | `REQ-BCM-WIPER-005` | `SCN-BCM-WIPER-003` | `HIL-BCM-WIPER-003` |
| `REQ-BODY-SYS-014` (diagnostic security) | `REQ-BCM-WIPER-010` | `SCN-BCM-WIPER-005` | `SEC-BCM-WIPER-001` |

**Note on body requirement blocks:** the body [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md) page defines `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` and `SCN-BODY-WIP-001` to `SCN-BODY-WIP-005`. Each body requirement maps one-to-one to the same-numbered `REQ-BCM-WIPER-NNN`, which keeps the allocation easy to audit.

## 11. References

- [UNECE Regulation No. 45 Rev. 2 (headlamp cleaners)](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf) (accessed 2026-12-25).
- [Regulation (EU) 2021/535, Annex IV (wash/wipe requirements, consolidated text)](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng) (accessed 2026-12-25).
- [LIN Consortium standards (LIN 2.x and ISO 17987 series)](https://lin-cia.org/standards) (accessed 2026-12-25).
- [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25).
- [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25).
- [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
- Repository: [wiper and washer function page](../../../book/02-domains/body/03-functions/wiper-and-washer.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [BCM architecture](../architecture.md), [BCM working concept](../working-concept.md), [ECU catalogue](../../README.md).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Wiper speed, sweep coverage, park and washer performance are type-approval relevant | EU wash/wipe requirements in Regulation (EU) 2021/535 Annex IV specify sweep coverage, two sweep frequencies, stall withstand, dry wiping and washer fluid delivery, as summarised on the body [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md) page ([EUR-Lex 2021/535](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng), accessed 2026-12-25) | Thresholds, timings and the 200 ms command target in this page are illustrative engineering values; type-approval values are owned by the body function page |
| Headlamp washers are interlocked with headlamp operation | UN R45 requires the headlamp cleaning device to operate only when the headlamps are switched on (unless automatically activated), as recorded on the body function page ([UNECE R45 Rev. 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf), accessed 2026-12-25) | The cleaning period and the exact washer strategy are OEM-specific |
| LIN is a realistic bus for the wiper motor control ECU and rain/light sensor | LIN 2.x / ISO 17987 sub-buses are widely used for body sensors and actuators behind a LIN master ([LIN standards](https://lin-cia.org/standards), accessed 2026-12-25) | The BCM is the LIN master in this reference architecture; CAN or local drives are equally valid alternatives |
