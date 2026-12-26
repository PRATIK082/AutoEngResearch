# SWC-BCM-LIGHT: BCM Lighting Coordination Software Component

**SWC ID:** `SWC-BCM-LIGHT` | **ECU:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](../README.md) - [BCM architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [ECU catalogue](../../README.md)

<!-- Template: templates/swc-template.md -->

## 1. Purpose and Responsibilities

`SWC-BCM-LIGHT` runs on the Body Control Module (`ECU-BODY-BCM`) and owns the coordination logic for exterior and interior lighting: automatic light control (ALC), manual lighting modes, position/low/high beam, daytime running lamps (DRL), turn indicators and hazard warning, front and rear fog lamps, welcome and goodbye lighting, telltale requests, and reaction to lamp failures reported by the lighting driver. It publishes lighting requests over LIN (`IF-BCM-LIGHT-001`) and CAN FD (`IF-BCM-LIGHT-005`) to the lighting driver and interior lighting, and telltale requests over CAN FD (`IF-BCM-LIGHT-004`) to the cockpit domain controller/cluster.

The SWC explicitly **does not**:

- drive LED strings, lamp power stages or PWM outputs directly (owned by `ECU-BODY-LIGHT`, the lighting driver);
- render telltales or warning graphics in the cluster (owned by `ECU-IVI-CDC`); it only requests them and, where fitted, drives fail-safe hardwired telltale outputs;
- decide the vehicle power mode (owned by `SWC-BCM-PWR`);
- process rain data for wiper control (owned by `SWC-BCM-WIPER`; the RLS LIN frame is shared physically but each SWC consumes its own signal subset);
- perform UDS protocol handling (owned by `SWC-BCM-DIAG`; this SWC exposes routine and actuator-control ports to it).

**Upstream body requirements:** `REQ-BODY-EXT-011` (automatic low beam activation) and its scenario `SCN-BODY-EXT-012`, plus `REQ-BODY-EXT-012` (manual light switch selection and override), `REQ-BODY-EXT-016` and `-017` (turn indicator and hazard), `REQ-BODY-EXT-021` (rear fog interlock), `REQ-BODY-EXT-022` and `-023` (lamp failure detection, lighting driver communication loss), `REQ-BODY-EXT-024` (welcome and goodbye), `REQ-BODY-EXT-025` and `-027` (sleep/wake and network-loss fail-safe), `REQ-BODY-EXT-028` and `-030` (diagnostics, telltale consistency), `REQ-BODY-INT-001`, `-007`, `-010` (interior lighting, supervision, secured diagnostics), and `REQ-BODY-SYS-020`, `-021`, `-027`, `-028`. See the body [exterior lighting](../../../book/02-domains/body/03-functions/exterior-lighting.md) and [interior lighting](../../../book/02-domains/body/03-functions/interior-lighting.md) pages and the [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md). The automatic light control feature spec is [specs/002-auto-light-control](../../../specs/002-auto-light-control/v-model/requirements.md).

**ASIL note:** requirements tagged QM inherit QM body records. Requirements tagged "B (illustrative)" are provisional allocations pending the body HARA (`REQ-BODY-SYS-024`); they must be confirmed or re-allocated before design freeze.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P-LgtSwitch` | `LgtSwitchType` (lamp switch, turn stalk, fog switch, hazard switch) via `IF-BCM-LIGHT-006` | `IoHwAb` (hardwired or steering-column LIN) | Event, debounce 30 ms (illustrative) | Initialise to OFF until first valid debounced sample |
| `P-RlsAmbient` | `RlsLightType` (ambient lux `uint16`, status enum) via `IF-BCM-LIGHT-003` | RLS over LIN (Com/LinIf) | 100 ms (illustrative) | Invalid status or frame age > 1 s (illustrative) triggers fallback; shared LIN frame with `SWC-BCM-WIPER` |
| `P-PowerMode` | `BodyPowerModeType` (OFF, ACC, RUN, CRANK, SLEEP, WAKE, AFTER_RUN, LOW_VOLTAGE) | `SWC-BCM-PWR` over RTE | Event + 100 ms heartbeat | Timeout or invalid -> treat as OFF, all exterior lamp requests OFF except hazard |
| `P-VehicleSpeed` | `uint16` km/h via `IF-BCM-LIGHT-007` | ESP/VCU over CAN FD | 20 ms (illustrative) | Used for speed-dependent lighting plausibility and telltale logic; invalid -> keep last valid for 1 s then default |
| `P-CrashSignal` | `bool` crash detected | Restraint controller via CAN FD | Event | Triggers hazard warning request (and informs `SWC-BCM-DOOR` for unlock) |
| `P-LampFeedback` | `LampFeedbackType` (per-lamp on/off, open load, short, over-temperature) via `IF-BCM-LIGHT-002` | Lighting driver over LIN | 100 ms (illustrative) | Frame age > 1 s (illustrative) -> lamp feedback fault |
| `P-DiagControl` | `DiagRoutineType` / `IoControlType` via `IF-BCM-DIAG-003` | `SWC-BCM-DIAG` over RTE | Event | Executed only with authenticated session, standstill and valid voltage |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P-ExtLampReq` | `ExtLampReqType` (low beam, high beam, DRL, position, turn L/R, brake, reverse, front fog, rear fog, welcome/goodbye) via `IF-BCM-LIGHT-001` | Lighting driver over LIN (Com/LinIf) | Event + 20 ms periodic (illustrative) | Safe default: all lamps OFF on timeout, power-mode OFF, or init; hazard/position kept where required |
| `P-InteriorLampReq` | `InteriorLampReqType` (dome, footwell, ambient, fade time) via `IF-BCM-LIGHT-005` | Zone controller / interior lighting over CAN FD | Event | Safe default: OFF after fade timeout (illustrative 10 s) |
| `P-TelltaleReq` | `TelltaleReqType` (low beam, position, turn, hazard, fog, lamp failure, AUTO unavailable) via `IF-BCM-LIGHT-004` | Cockpit DC/cluster over CAN FD | 50 ms + event (illustrative) | Arbitration by priority per `REQ-BODY-SYS-028`; invalid at receiver -> telltale off or lamp-check state |
| `P-LampFailure` | `DemEventType` monitor results | DEM via RTE (`SWC-BCM-DIAG` consumer) | Event | Debounced before DTC confirmation |
| `P-LightingStatus` | `LightingStatusType` (headlamps on, exterior lamps active, failure flags) | `SWC-BCM-WIPER` (headlamp washer interlock), `SWC-BCM-PWR` (load demand), `SWC-BCM-DIAG` | Event + 100 ms | Headlamp-on flag must be valid before `SWC-BCM-WIPER` enables the headlamp washer |
| `P-FailSafeTelltale` | Hardwired digital/PWM output state (where fitted) | `IoHwAb` -> telltale lamp driver | Event | Used for ASIL-tagged telltales if the cockpit CAN FD path is unavailable |

### Interface identifiers owned by this SWC

| Interface ID | Port | Protocol / medium | Counterpart | Content | Cycle / timeout |
|---|---|---|---|---|---|
| `IF-BCM-LIGHT-001` | `P-ExtLampReq` | LIN frame, BCM as master | Lighting driver (`ECU-BODY-LIGHT`) | Exterior lamp requests: low beam, high beam, DRL, position, turn L/R, brake, reverse, fog, welcome/goodbye | Event + 20 ms (illustrative); driver defaults all lamps OFF on timeout |
| `IF-BCM-LIGHT-002` | `P-LampFeedback` | LIN frame, lighting driver as slave | Lighting driver -> BCM | Per-lamp status, open load, short, over-temperature flags | 100 ms (illustrative), timeout 1 s |
| `IF-BCM-LIGHT-003` | `P-RlsAmbient` | LIN frame, RLS as slave | Rain/light sensor -> BCM | Ambient illuminance and sensor status/validity | 100 ms (illustrative), timeout 1 s |
| `IF-BCM-LIGHT-004` | `P-TelltaleReq` | CAN FD frame | Cockpit DC/cluster | Telltale and indicator requests | 50 ms + event (illustrative) |
| `IF-BCM-LIGHT-005` | `P-InteriorLampReq` | CAN FD frame | Zone controller / interior lighting | Interior lamp requests and fade | Event |
| `IF-BCM-LIGHT-006` | `P-LgtSwitch` | Hardwired digital inputs (or steering-column LIN via IoHwAb) | Light switch, turn/hazard/fog stalks | Lamp switch position, turn stalk, fog request, hazard switch | Event, debounce 30 ms |
| `IF-BCM-LIGHT-007` | `P-VehicleSpeed` | CAN FD frame (consumed, defined in the vehicle bus matrix) | ESP/VCU -> BCM | Vehicle speed | 20 ms (illustrative) |

## 3. Internal Behaviour and State Machine

### 3.1 Exterior lighting mode state machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Off: init complete
    Off --> AutoWait: switch AUTO and power mode RUN or READY
    Off --> Position: switch POS
    Off --> LowBeam: switch LOW
    Off --> HighBeam: switch HIGH
    Off --> Welcome: authenticated unlock or door open and welcome enabled
    Welcome --> Off: welcome timer expired
    Welcome --> LowBeam: switch LOW or AUTO dark debounced
    AutoWait --> LowBeam: ambient dark debounced
    AutoWait --> Off: switch OFF or power mode released
    AutoWait --> Degraded: RLS invalid over 1 s
    Position --> AutoWait: switch AUTO
    Position --> LowBeam: switch LOW
    Position --> Off: switch OFF
    LowBeam --> HighBeam: high beam request
    HighBeam --> LowBeam: high beam released
    LowBeam --> Position: switch AUTO and bright debounced 5 s
    LowBeam --> Off: switch OFF
    LowBeam --> Degraded: RLS invalid over 1 s in AUTO
    Degraded --> AutoWait: RLS valid again and switch AUTO
    Degraded --> LowBeam: switch LOW
    Degraded --> Off: switch OFF or power mode released
    LowBeam --> Goodbye: power mode released and goodbye enabled
    Position --> Goodbye: power mode released and goodbye enabled
    Goodbye --> Off: fade timer expired
    LowBeam --> Off: power mode released
    Position --> Off: power mode released
```

- **Init:** outputs safe OFF, all state variables reset; the first valid switch sample is accepted only after the 30 ms debounce (illustrative).
- **AutoWait / LowBeam:** in AUTO, darkness must be present for three consecutive valid RLS samples / 300 ms (illustrative) before `REQ-BCM-LIGHT-001` requests low beam. The transition back to position lamp requires illuminance above the bright threshold (7000 lux, UN R48 Annex 13) for a persistence time between 5 s and 300 s (`REQ-BCM-LIGHT-002`).
- **Welcome / Goodbye:** welcome is requested for a calibrated duration (illustrative 30 s) after an authenticated unlock or door-open event while the power mode is OFF/ACC; goodbye runs for a calibrated fade (illustrative 10 s) when the power mode is released. Both are disabled in transport mode and shed on low voltage.
- **Degraded:** entered when the RLS frame is invalid or missing for more than 1 s (illustrative) while AUTO is selected; the SWC follows the manual light switch state (AUTO behaves as OFF), sets `P-LampFailure`, and keeps hazard warning fully functional.

### 3.2 Turn indicator, hazard, fog and telltale logic

- **Flash frequency:** turn indicators and hazard warning flash at 90 +/- 30 flashes per minute; this is the direction-indicator / hazard frequency band of UN R48 ([UNECE R48 Rev. 13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf), accessed 2026-12-25).
- **Priority:** hazard warning overrides turn indicators; a crash signal requests hazard warning and keeps it active until the hazard switch is cycled or the power mode returns to SLEEP; lamp failure of one side does not stop the other side or the hazard function.
- **Fog lamps:** front fog lamps are only requested when position lamps or low beam are active; rear fog lamps only when position lamps, low beam or front fog lamps are active (UN R48 logic); the relevant fog telltale is requested whenever the fog lamps are on.
- **DRL:** requested automatically in RUN/READY when no other forward lighting is required (illustrative calibration); dimmed or switched off when position/low beam or a turn indicator on the same side is active, per OEM calibration.
- **Telltales:** `P-TelltaleReq` carries lamp-on and failure telltales; the lamp-check at power-on (where required) is requested on power-mode transition to RUN, following `REQ-BODY-SYS-028` and UN R121 ([UNECE R121 Rev. 2 Amend. 5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf), accessed 2026-12-25).

### 3.3 Lamp failure reaction

When `IF-BCM-LIGHT-002` reports open load, short or missing feedback for more than 1 s (illustrative), the SWC requests the lamp failure telltale, keeps requesting every remaining functional lamp (limp-home), and reports a DEM event. If a turn indicator lamp fails and the vehicle configuration requires it, the SWC changes the flash rate (fast flash) or activates the lamp failure telltale. When the lighting driver itself stops communicating, the SWC keeps the last lamp request for a grace period, sets the failure telltale and enters a safe lighting state where hazard and position requests remain highest priority.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant SW as Light switch - IoHwAb
    participant RLS as Rain/light sensor - LIN
    participant LIGHT as SWC-BCM-LIGHT
    participant PWR as SWC-BCM-PWR
    participant DRV as Lighting driver - LIN
    participant CDC as Cockpit DC - CAN FD
    participant DEM as Dem
    PWR->>LIGHT: Power mode RUN or READY
    SW->>LIGHT: Lamp switch AUTO debounced
    RLS->>LIGHT: IF-BCM-LIGHT-003 lux below dark threshold
    LIGHT->>LIGHT: Debounce, threshold and hysteresis check
    LIGHT->>DRV: IF-BCM-LIGHT-001 low beam request
    DRV-->>LIGHT: IF-BCM-LIGHT-002 lamp on
    LIGHT->>CDC: IF-BCM-LIGHT-004 low beam telltale on
    alt Sensor invalid or LIN timeout over 1 s
        LIGHT->>LIGHT: Degraded, follow manual switch state
        LIGHT->>DEM: Ambient light sensor invalid event
        LIGHT->>CDC: AUTO unavailable telltale
    else Lighting driver reports open load
        LIGHT->>DRV: Keep requests for functional lamps
        LIGHT->>DEM: Exterior lamp failure event
        LIGHT->>CDC: Lamp failure telltale
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-BCM-LIGHT-001` Automatic light control | Lamp switch AUTO, power mode RUN/READY, RLS reports darkness | Debounce darkness -> request low beam -> confirm lamp feedback -> request telltale | Low beam on, telltale on, `SCN-BCM-LIGHT-001` evidence recorded |
| `UC-BCM-LIGHT-002` Manual lighting and fog selection | Driver moves lamp or fog switch | Read debounced switch -> override automatic mode -> apply fog interlock -> request lamps and telltales | Requested lamps on within 100 ms (illustrative), fog telltale on |
| `UC-BCM-LIGHT-003` Turn indicator and hazard | Driver moves turn stalk or presses hazard, or crash signal | Start flash timer (90 +/- 30 flashes/min) -> request indicator/hazard lamps -> handle lamp failure | Indicators or hazard flashing, telltale active |
| `UC-BCM-LIGHT-004` Welcome and goodbye lighting | Authenticated unlock or door open while OFF/ACC; power-mode release | Request welcome lamps for timer; or request goodbye fade on release | Lamps fade out at timer expiry or on power mode RUN |
| `UC-BCM-LIGHT-005` Secured lamp test routine | Tester request routed by `SWC-BCM-DIAG` in authenticated extended session at standstill | Check authentication, standstill and voltage -> run all-lamps-on/off sequence -> report result -> restore normal lighting | Routine result reported, normal lighting restored |

### Use case detail: `UC-BCM-LIGHT-001` Automatic light control

- **Actor(s):** driver (indirect, by selecting AUTO), rain/light sensor, lighting driver; supporting: `SWC-BCM-PWR`, cockpit DC/cluster.
- **Goal:** low beam is switched on automatically when ambient light falls below the darkness threshold, and switched off when ambient light returns.
- **Preconditions:** power mode RUN or READY; lamp switch in AUTO and debounced; RLS frames valid; lighting driver LIN communication available; no active lamp-test routine.
- **Trigger:** ambient illuminance below the dark threshold.
- **Main Success Scenario:**
  1. `SWC-BCM-LIGHT` receives valid `IF-BCM-LIGHT-003` samples below the dark threshold.
  2. It debounces the darkness condition (three samples / 300 ms, illustrative).
  3. It sends the low-beam request in `IF-BCM-LIGHT-001` within 300 ms of debounced darkness (illustrative target, inside the 2 s UN R48 Annex 13 limit).
  4. The lighting driver switches the low beam on and confirms via `IF-BCM-LIGHT-002`.
  5. The SWC requests the low-beam telltale via `IF-BCM-LIGHT-004`.
- **Alternative Scenarios:**
  - **A1 - Manual override:** driver selects LOW, HIGH, POS or OFF; the manual request is applied within 100 ms (illustrative).
  - **A2 - Brightness returns:** illuminance above 7000 lux persists for 5 s to 300 s; the SWC withdraws the low-beam request and reverts to position lamp or OFF.
- **Fault Scenarios:**
  - **F1 - Sensor invalid or LIN timeout:** after 1 s (illustrative) the SWC enters Degraded, follows the manual switch state, sets a DEM event and requests the AUTO-unavailable telltale.
  - **F2 - Lighting driver open load:** the SWC keeps requesting the remaining functional lamps, requests the lamp-failure telltale and sets a DEM event.
  - **F3 - Lost lighting-driver feedback:** after 1 s without `IF-BCM-LIGHT-002`, the SWC flags lamp feedback fault and keeps hazard/position priorities.
- **Postconditions:** success - low beam on, telltale on; degraded - manual lighting works, AUTO unavailable indicated, DTC stored.
- **Linked Requirements and Scenarios:** `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`; `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002`; body `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`.
- **Notes:** the 300 ms target is illustrative; ASIL is QM per `REQ-BODY-EXT-011`, to be confirmed in HARA.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| `REQ-BCM-LIGHT-001` | Automatic low-beam activation | When the lamp switch is in AUTO and the power mode is RUN/READY, the SWC shall request low beam after the ambient illuminance has stayed below the dark threshold for the debounce period, and shall issue the LIN request within 300 ms (illustrative; within the 2 s UN R48 Annex 13 limit) of debounced darkness. | Automatic lighting improves visibility at dusk, in tunnels and in bad weather and matches UN R48 automatic dipped-beam behaviour. | QM | `REQ-BODY-EXT-011`; `SCN-BODY-EXT-012`; UN R48 Annex 13 | HIL test, bench light-sensor test, vehicle test, timing measurement | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` | Draft |
| `REQ-BCM-LIGHT-002` | Automatic light-off with hysteresis | While in AUTO, the SWC shall withdraw the low-beam request and revert to position lamp or OFF according to the switch state when ambient illuminance exceeds 7000 lux continuously for 5 s to 300 s, and shall not re-request low beam until illuminance falls below the dark threshold again for the debounce period. | Prevents flicker at the threshold and satisfies UN R48 Annex 13 switch-off timing. | QM | `REQ-BODY-EXT-011`; UN R48 Annex 13 | HIL test, bench light-sensor test, vehicle test | `SCN-BCM-LIGHT-001` | Draft |
| `REQ-BCM-LIGHT-003` | Manual lighting priority and switch-off | The SWC shall apply manual lamp switch requests (POS, LOW, HIGH, OFF) within 100 ms (illustrative), overriding automatic mode, and shall switch off exterior lighting requests on switch OFF or power-mode release except where position or parking lamp or hazard behaviour is configured. | The driver must always be able to override automation and switch lights off. | QM | `REQ-BODY-EXT-012`; `REQ-BODY-SYS-001` | HIL test, bench test, vehicle test | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-004` | Draft |
| `REQ-BCM-LIGHT-004` | Light sensor failure fallback | If the ambient light signal is invalid or not received for more than 1 s (illustrative) while AUTO is selected, the SWC shall leave automatic low-beam control, follow the manual light switch state (AUTO treated as OFF), request the AUTO-unavailable/lamp failure telltale, and report the fault to DEM. | A failed sensor must not cause unintended low beam or loss of manual lighting. | QM | `REQ-BODY-EXT-011`; `REQ-BODY-SYS-020` | HIL fault injection, SIL test, bench test | `SCN-BCM-LIGHT-002` | Draft |
| `REQ-BCM-LIGHT-005` | Turn indicator and hazard warning logic | The SWC shall flash the left/right turn indicators and the hazard warning at 90 +/- 30 flashes per minute, give hazard warning priority over turn indicators, activate hazard on a crash signal, and keep hazard warning available in ACC/RUN and on hazard switch request. | Direction indicators and hazard warning warn other road users; correct flash rate and priority are type-approval relevant. | B (illustrative; confirm HARA) | `REQ-BODY-EXT-016`; `REQ-BODY-EXT-017`; `REQ-BODY-SYS-028`; UN R48 | HIL test, bench test, flash-rate timing measurement | `SCN-BCM-LIGHT-003` | Draft |
| `REQ-BCM-LIGHT-006` | Lamp failure detection, telltale and limp-home | When the lighting driver reports an open load, short or no feedback for more than 1 s (illustrative), the SWC shall request the lamp-failure telltale, continue requesting all remaining functional lamps, report a DTC event to DEM, and where configured indicate a turn-indicator failure by a changed flash rate or telltale. | The driver must be informed of lighting failures, and a single lamp failure must not disable the remaining lighting function. | B (illustrative; confirm HARA) | `REQ-BODY-EXT-022`; `REQ-BODY-EXT-023`; `REQ-BODY-EXT-030`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-028`; `REQ-BODY-SYS-027` | HIL fault injection, bench open-load test, integration test | `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-004` | Draft |
| `REQ-BCM-LIGHT-007` | Welcome/goodbye and interior lighting coordination | On an authenticated unlock or door-open event in OFF/ACC with welcome enabled, the SWC shall request welcome lighting for a calibrated duration (illustrative 30 s) and cancel it on power mode RUN, lock or timer expiry; on power-mode release it shall request goodbye lighting (illustrative 10 s fade) and coordinate interior lamp fade-out; it shall disable both in transport mode or low-voltage load shedding. | Welcome and goodbye lighting improve perceived quality and driver guidance at night without draining the battery. | QM | `REQ-BODY-EXT-024`; `REQ-BODY-INT-001`; `REQ-BODY-SYS-028`; `REQ-BODY-SYS-029`; `StR-BODY-EXT-002` | HIL test, SIL test, vehicle test | `SCN-BCM-LIGHT-004` | Draft |
| `REQ-BCM-LIGHT-008` | Fog lamp interlock and priority | The SWC shall request front fog lamps only while position lamps or low beam are active, request rear fog lamps only while position lamps, low beam or front fog lamps are active, request the corresponding fog telltale whenever fog lamps are on, and cancel fog requests when the power mode leaves RUN/ACC. | Fog lamps must not be operated without the required position/low-beam lamps and must not stay on unattended. | QM | `REQ-BODY-EXT-014`; `REQ-BODY-EXT-021`; UN R48 | HIL test, bench test | `SCN-BCM-LIGHT-005` | Draft |
| `REQ-BCM-LIGHT-009` | Secured diagnostic lamp test and actuator override | On a routine or IO-control request from `SWC-BCM-DIAG` that carries an authenticated session state, vehicle standstill and valid supply voltage, the SWC shall execute the lamp test sequence or requested lamp override, report the result, and restore normal lighting on stop, expiry of the override timer (illustrative 60 s) or session end. | Service technicians need lamp tests, but actuator override must not be possible while driving or without authentication. | QM | `REQ-BODY-INT-010`; `REQ-BODY-EXT-028`; `REQ-BODY-EXT-029`; `REQ-BODY-SYS-014`; `REQ-BODY-SYS-015` | HIL test, integration test, security negative test | `SCN-BCM-LIGHT-005` | Draft |

### Scenarios

#### SCN-BCM-LIGHT-001 - Automatic low-beam activation and hysteresis

- **Preconditions:** Vehicle in READY (RUN), lamp switch debounced in AUTO, RLS LIN frames valid, ambient illuminance above the bright threshold, lighting driver LIN communication active.
- **Trigger:** RLS reports ambient illuminance below the dark threshold for three consecutive samples (illustrative debounce).
- **Expected Behavior:** `SWC-BCM-LIGHT` requests low beam over `IF-BCM-LIGHT-001` within 300 ms (illustrative) of debounced darkness; the lighting driver confirms lamp on via `IF-BCM-LIGHT-002`; the low-beam telltale is requested via `IF-BCM-LIGHT-004`; when illuminance rises above 7000 lux and persists for the configured 5 s to 300 s, the low-beam request is withdrawn and the position lamp or OFF state is restored. Given/When/Then: given AUTO and valid RLS, when darkness is debounced, then low beam is requested within 300 ms.
- **Fault Injection:** None in the main flow; boundary values at the dark threshold and at 7000 lux are exercised in the hysteresis branch.
- **Recovery:** Not applicable; boundary values must not cause toggling between low beam and position lamp.
- **Linked Requirements:** `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-003`; body `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`.

#### SCN-BCM-LIGHT-002 - Light sensor invalid value or LIN timeout

- **Preconditions:** Vehicle in RUN, lamp switch in AUTO, low beam active, RLS LIN frames previously valid.
- **Trigger:** RLS sends an invalid status value, or `IF-BCM-LIGHT-003` is not received for more than 1 s (illustrative).
- **Expected Behavior:** `SWC-BCM-LIGHT` enters Degraded within one task cycle after the timeout, treats AUTO as OFF and follows the manual light switch state, requests the AUTO-unavailable/lamp failure telltale, and reports the ambient-light-sensor fault to DEM; when valid RLS frames return for the debounce period and the switch is still AUTO, automatic control resumes. Given/When/Then: given AUTO and low beam active, when the sensor value is invalid, then automatic control is abandoned and a DTC is stored.
- **Fault Injection:** Invalid ambient lux value in the LIN frame; LIN frame stop for more than 1 s; sensor status "fault".
- **Recovery:** Valid RLS frames with status OK for the debounce period restore AutoWait; the DTC is healed per DEM configuration; no unintended lamp state change occurs on recovery.
- **Linked Requirements:** `REQ-BCM-LIGHT-004`; body `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` (fault injection and recovery), `REQ-BODY-SYS-020`.

#### SCN-BCM-LIGHT-003 - Turn indicator lamp failure during hazard warning

- **Preconditions:** Vehicle in RUN, hazard switch activated (or turn indicator selected), lighting driver LIN communication active.
- **Trigger:** Lighting driver reports an open load for the front-left turn indicator lamp in `IF-BCM-LIGHT-002`.
- **Expected Behavior:** Hazard warning continues flashing on all remaining functional lamps at 90 +/- 30 flashes per minute; `SWC-BCM-LIGHT` requests the lamp-failure telltale, reports a DEM event for the exterior lamp failure, and, where configured, signals the turn-indicator failure by a changed flash rate on the affected side; hazard priority over turn indicators is preserved. Given/When/Then: given hazard flashing, when the left front indicator fails, then the remaining lamps keep flashing and the failure telltale is on.
- **Fault Injection:** Open-load flag for one indicator lamp; loss of `IF-BCM-LIGHT-002` for more than 1 s on a second run.
- **Recovery:** When the feedback shows no open load for the configured healing period, the failure telltale is switched off and the flash rate returns to normal; the DTC status is updated by DEM.
- **Linked Requirements:** `REQ-BCM-LIGHT-005`, `REQ-BCM-LIGHT-006`; body `REQ-BODY-SYS-028`, `REQ-BODY-SYS-027`.

#### SCN-BCM-LIGHT-004 - Sleep/wake with welcome lighting and LIN driver no-response

- **Preconditions:** Vehicle in SLEEP, welcome lighting enabled, vehicle coding valid, lighting driver LIN slave asleep.
- **Trigger:** Authenticated unlock or door-open event wakes the BCM; power mode WAKE then ACC.
- **Expected Behavior:** `SWC-BCM-PWR` wakes the LIN bus; `SWC-BCM-LIGHT` requests welcome lighting via `IF-BCM-LIGHT-001` and interior welcome via `IF-BCM-LIGHT-005`; if the lighting driver does not respond within 1 s (illustrative), the SWC requests the lamp-failure telltale, reports a LIN/driver fault to DEM, and restores normal lamp requests when the slave responds; on power mode RUN, lock or 30 s timer expiry (illustrative) welcome lighting is requested off. Given/When/Then: given SLEEP, when the vehicle is unlocked, then welcome lighting is requested and the BCM is ready within the wake budget.
- **Fault Injection:** LIN lighting driver left unresponsive after wake; LIN bus held asleep; voltage drop during wake.
- **Recovery:** When the LIN slave responds and the fault clears, lamp requests are delivered on the next schedule; after power mode release the SWC cancels welcome requests and lets `SWC-BCM-PWR` sleep the LIN bus.
- **Linked Requirements:** `REQ-BCM-LIGHT-006`, `REQ-BCM-LIGHT-007`; body `REQ-BODY-EXT-024`, `REQ-BODY-EXT-025`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-020`.

#### SCN-BCM-LIGHT-005 - Secured lamp test routine and fog lamp interlock

- **Preconditions:** Vehicle standstill (speed = 0), power mode RUN, supply voltage in the valid range, diagnostic extended session with successful SecurityAccess (0x27) or Authentication (0x29) via `SWC-BCM-DIAG`.
- **Trigger:** Tester starts the lamp test routine (0x31) through `IF-BCM-DIAG-003`; separately, driver selects rear fog while only DRL is active.
- **Expected Behavior:** On the authenticated routine request, `SWC-BCM-LIGHT` executes the all-lamps-on/off sequence, reports the routine result, and restores normal lighting on completion, 60 s override timeout (illustrative) or session end; an unauthenticated or moving-vehicle request is rejected. The rear fog request is rejected while neither position lamp, low beam nor front fog is active, and the fog telltale reflects the actual lamp state. Given/When/Then: given standstill and authenticated session, when the lamp test is requested, then all lamps are driven and the result is positive; given moving vehicle, when the routine is requested, then it is rejected.
- **Fault Injection:** Routine request without security access; routine request with vehicle speed above 0; supply voltage below 9 V; lamp test requested while an override is already active.
- **Recovery:** On rejection or abort the SWC restores the pre-routine lighting state; after session timeout the normal lighting state applies and no lamp remains stuck in test mode.
- **Linked Requirements:** `REQ-BCM-LIGHT-008`, `REQ-BCM-LIGHT-009`; body `REQ-BODY-EXT-021`, `REQ-BODY-EXT-028`, `REQ-BODY-INT-010`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-029`.

## 7. Internal Data and Error Handling

### 7.1 Key internal data

| Variable / counter | Type | Purpose |
|---|---|---|
| `lightingMode` | enum `Init, Off, AutoWait, Position, LowBeam, HighBeam, Welcome, Goodbye, Degraded` | Current exterior lighting state (section 3.1) |
| `ambientLux` / `ambientValid` | `uint16` / `bool` | Last valid ambient light value and validity flag from `IF-BCM-LIGHT-003` |
| `darkDebounceCnt` / `brightTimer` | `uint8` / `uint16` | Debounce counters for darkness and hysteresis persistence |
| `rlsTimeoutTimer` | `uint16` ms | Age of the last valid RLS frame; expiry at 1 s (illustrative) |
| `lampFeedbackAge` / `lampFaultMask` | `uint16` ms / bitfield | Age of `IF-BCM-LIGHT-002` and per-lamp fault flags |
| `flashTimer` / `flashPhase` | `uint16` ms / `bool` | Turn indicator and hazard flash generation (90 +/- 30 flashes/min) |
| `welcomeTimer` / `goodbyeTimer` | `uint16` s / `uint16` ms | Welcome and goodbye lighting durations (illustrative 30 s / 10 s) |
| `lampTestActive` / `lampTestTimer` | `bool` / `uint16` s | Secured diagnostic lamp test and override supervision (illustrative 60 s) |

### 7.2 Error detection and reaction

| Error / condition | Detection | Reaction | Recovery |
|---|---|---|---|
| RLS invalid value or LIN timeout | Invalid status in `IF-BCM-LIGHT-003`, or frame age > 1 s | Enter Degraded, follow manual switch (AUTO = OFF), request AUTO-unavailable telltale, DEM event | Valid frames for debounce period -> AutoWait if AUTO selected |
| Lighting driver feedback timeout | `IF-BCM-LIGHT-002` age > 1 s | Request lamp-failure telltale, DEM event, keep requests for remaining lamps and hazard/position priority | Feedback valid and no fault flag -> clear after healing debounce |
| Open load / short / over-temperature flag | Fault flag in `IF-BCM-LIGHT-002` | Lamp-failure telltale, DEM event, change turn flash rate where configured, limp-home on remaining lamps | Flag cleared for healing period -> telltale off |
| Switch input out of range or bouncing | `IoHwAb` range check and 30 ms debounce | Ignore invalid sample, keep last valid state; initialise to OFF | Valid debounced input |
| Telltale CAN FD path unavailable | Com timeout, bus-off indication | Drive fail-safe hardwired telltale outputs where fitted; keep local lamp requests; DEM event | Bus recovery; normal telltale requests resume |
| Power mode invalid or missing | RTE timeout on `P-PowerMode` | Treat as OFF; all exterior lamp requests OFF except hazard on switch request | Valid power mode from `SWC-BCM-PWR` |
| Vehicle speed invalid | CAN FD timeout (1 s) | Keep last valid speed for 1 s then default; lamp test routine still requires standstill confirmation from `SWC-BCM-DIAG` | Valid speed frame |
| Invalid coding | NVM checksum mismatch at init | Use safe default lighting configuration (AUTO disabled, manual lighting functional), DEM event | Authenticated recoding (`REQ-BODY-SYS-029`) |
| Low voltage | Power mode LOW_VOLTAGE | Shed welcome, goodbye and interior lighting requests; keep hazard warning and required exterior lighting | Power mode RUN after voltage recovery |

## 8. Scheduling and Resource Notes

- **Tasks:** state machine and arbitration run in `BcmBody20ms` (20 ms); fast input/output update, flash timer and feedback age supervision run in `BcmFast10ms` (10 ms); slow timers run in `BcmSlow100ms`.
- **WCET budget (illustrative):** 0.8 ms in the 20 ms body task and 0.3 ms in the 10 ms fast task, about 4 to 5 % CPU in total; must be confirmed by measurement.
- **Stack / heap:** no dynamic memory allocation; stacks estimated at 2 KB (illustrative); all buffers statically allocated.
- **Reentrancy:** runnables are non-reentrant and mapped to single tasks; data shared between the 10 ms and 20 ms tasks (for example flash phase, feedback age) uses atomic copies or OS critical sections; RTE handles cross-SWC data consistency.
- **Execution constraints:** lamp requests are only updated in a single atomic step per cycle so the LIN driver never sees a half-updated lamp set.

## 9. Verification

| Level | Method | Focus | Example test IDs |
|---|---|---|---|
| Unit | White-box unit test on host/target | State transitions, debounce and hysteresis counters, flash-rate generation, priority rules, fault reactions | `UTP-BCM-LIGHT-001` to `UTP-BCM-LIGHT-006` |
| Integration | SIL / component integration on RTE | RTE port behaviour with `SWC-BCM-PWR`, `SWC-BCM-DIAG`, DEM event reporting, Com/LIN frame mapping | `ITP-BCM-LIGHT-001` |
| HIL | Hardware-in-the-loop with CAN FD/LIN restbus and light sensor simulation | Automatic light control timing, open-load faults, LIN timeouts, telltale frames, secured lamp routine | `HIL-BCM-LIGHT-001` to `HIL-BCM-LIGHT-005` |
| Bench | Light-sensor bench test | Threshold and hysteresis behaviour against a calibrated light source; UN R48 Annex 13 timing | `BENCH-BCM-LIGHT-001` |
| Vehicle | Vehicle test | Real ambient conditions (tunnel, dusk, bright sunlight), UN R48 timing, telltale visibility | `VEH-BCM-LIGHT-001` |
| Security | Negative test | Routine and IO control rejected without authentication, at standstill violation and at undervoltage | `SEC-BCM-LIGHT-001` |

**Coverage targets (illustrative):** 100 % statement coverage and at least 95 % branch coverage for ASIL B-tagged requirements, with MC/DC only if the confirmed ASIL requires it; 100 % requirement-to-test traceability.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-EXT-011` (auto low beam) | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-004` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002`; body `SCN-BODY-EXT-012` | `UTP-BCM-LIGHT-001`, `HIL-BCM-LIGHT-001`, `BENCH-BCM-LIGHT-001`, `VEH-BCM-LIGHT-001` |
| `REQ-BODY-EXT-012` (manual light switch and override) | `REQ-BCM-LIGHT-003` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-004`; body `SCN-BODY-EXT-011..020` block | `UTP-BCM-LIGHT-002`, `HIL-BCM-LIGHT-001` |
| `REQ-BODY-EXT-016`, `-017` (turn indicator, hazard) | `REQ-BCM-LIGHT-005` | `SCN-BCM-LIGHT-003`; body `SCN-BODY-EXT-011..020` block | `UTP-BCM-LIGHT-004`, `HIL-BCM-LIGHT-003` |
| `REQ-BODY-EXT-021` (rear fog interlock) | `REQ-BCM-LIGHT-008` | `SCN-BCM-LIGHT-005`; body `SCN-BODY-EXT-011..020` block | `UTP-BCM-LIGHT-005`, `HIL-BCM-LIGHT-005` |
| `REQ-BODY-EXT-022`, `-023`, `-030` (lamp failure, driver comm loss, telltale consistency) | `REQ-BCM-LIGHT-006` | `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-004`; body `SCN-BODY-EXT-011..020` block | `UTP-BCM-LIGHT-004`, `HIL-BCM-LIGHT-003`, `HIL-BCM-LIGHT-004` |
| `REQ-BODY-EXT-024` (welcome and goodbye) | `REQ-BCM-LIGHT-007` | `SCN-BCM-LIGHT-004`; body `SCN-BODY-EXT-011..020` block | `UTP-BCM-LIGHT-005`, `HIL-BCM-LIGHT-004`, `VEH-BCM-LIGHT-001` |
| `REQ-BODY-EXT-025`, `-027` (sleep/wake, network-loss fail-safe) | `REQ-BCM-LIGHT-003`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-007` | `SCN-BCM-LIGHT-002`, `SCN-BCM-LIGHT-004`; body `SCN-BODY-EXT-011..020` block | `HIL-BCM-LIGHT-002`, `HIL-BCM-LIGHT-004` |
| `REQ-BODY-EXT-028`, `-029`; `REQ-BODY-INT-010` (diagnostics, command security, secured actuator tests) | `REQ-BCM-LIGHT-009` | `SCN-BCM-LIGHT-005`; body `SCN-BODY-INT-001..005` block | `ITP-BCM-LIGHT-001`, `SEC-BCM-LIGHT-001` |
| `REQ-BODY-INT-001`, `-007` (courtesy lighting, LIN supervision) | `REQ-BCM-LIGHT-007`, `REQ-BCM-LIGHT-006` | `SCN-BCM-LIGHT-004`; body `SCN-BODY-INT-001..005` block | `HIL-BCM-LIGHT-004` |
| `REQ-BODY-SYS-028` (telltales) | `REQ-BCM-LIGHT-005`, `REQ-BCM-LIGHT-006`, `REQ-BCM-LIGHT-008` | `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-005` | `HIL-BCM-LIGHT-003`, `HIL-BCM-LIGHT-005` |
| `REQ-BODY-SYS-020` (timeouts/invalid values) | `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006` | `SCN-BCM-LIGHT-002`, `SCN-BCM-LIGHT-004` | `HIL-BCM-LIGHT-002`, `HIL-BCM-LIGHT-004` |
| `REQ-BODY-SYS-027` (safe state on fault) | `REQ-BCM-LIGHT-006` | `SCN-BCM-LIGHT-003` | `HIL-BCM-LIGHT-003` |
| `REQ-BODY-SYS-003` / `REQ-BODY-SYS-005` (wake/sleep, quiescent current) | `REQ-BCM-LIGHT-007` (welcome disabled before sleep, load shed) | `SCN-BCM-LIGHT-004` | `HIL-BCM-LIGHT-004`, `HIL-BCM-PWR-002` |
| `REQ-BODY-SYS-014` / `REQ-BODY-SYS-015` (secure diagnostics, timing) | `REQ-BCM-LIGHT-009` | `SCN-BCM-LIGHT-005` | `ITP-BCM-LIGHT-001`, `SEC-BCM-LIGHT-001` |
| `REQ-BODY-SYS-029` (coding integrity) | `REQ-BCM-LIGHT-007`, `REQ-BCM-LIGHT-009` (safe default on invalid coding) | `SCN-BCM-LIGHT-005` | `UTP-BCM-LIGHT-006` |

Feature-level V-Model artifacts: automatic light control is specified in [specs/002-auto-light-control/](../../../specs/002-auto-light-control/v-model/requirements.md); this SWC page supplies the `REQ-BCM-LIGHT-*`, `SCN-BCM-LIGHT-*` and `IF-BCM-LIGHT-*` allocation that the feature spec refines.

## 11. References

- [UNECE Regulation No. 48 Rev. 13 (installation of lighting and light-signalling devices)](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-25).
- [UNECE Regulation No. 121 Rev. 2 Amend. 5 (location and identification of hand controls, tell-tales and indicators)](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) (accessed 2026-12-25).
- [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [LIN Consortium standards (LIN 2.x and ISO 17987 series)](https://lin-cia.org/standards) (accessed 2026-12-25).
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
- [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
- Repository: [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [BCM architecture](../architecture.md), [BCM working concept](../working-concept.md), [ECU catalogue](../../README.md).
- Reality cross-check for thresholds, timing and standards context: see [BCM README section 10](../README.md#10-references-and-reality-cross-check) and [architecture.md section 10](../architecture.md#10-references-and-reality-cross-check).
