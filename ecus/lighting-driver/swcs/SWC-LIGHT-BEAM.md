# SWC-LIGHT-BEAM: Exterior Beam and Lamp Drive Control

**SWC ID:** SWC-LIGHT-BEAM  
**Runs on:** ECU-BODY-LIGHT ([README](../README.md), [architecture](../architecture.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-LIGHT-BEAM executes exterior lamp mode commands received from the Body Control Module (BCM) on the smart LED lighting driver ECU. It covers low beam, high beam, daytime running lamp (DRL), position/tail, parking light, front fog and rear fog, and it executes automatic light control ON/OFF requests that the BCM has already decided. For each lamp channel it commands PWM duty/current setpoints through the Lighting Control CDD, applies soft-start and fade profiles, compensates for supply-voltage variation, enforces lamp-mode precedence and the high-beam inhibit, and manages limp-home/degraded fallback when commands, supply or driver feedback fail.

**The SWC does not:** decide when automatic light control should switch lighting on or off (BCM reads the light switch and rain/light sensor and sends the request); detect LED open/short or thermal faults (SWC-LIGHT-DIAG detects and classifies faults, BEAM reacts to the fault status and derating limits); run turn/hazard flashing (SWC-LIGHT-TURN); run welcome/goodbye animations (SWC-LIGHT-WELCOME); render telltales (instrument cluster); or perform beam leveling/matrix glare masking (ADAS/BCM).

**Upstream lighting requirements:** the exterior lighting function page [exterior-lighting.md](../../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`, `SCN-BODY-EXT-011..020`) and the [exterior lighting deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`), with the stakeholder needs, catalogue and trace overview in the [body stakeholder needs](../../../book/02-domains/body/04-requirements/stakeholder-needs.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body traceability overview](../../../book/02-domains/body/04-requirements/traceability.md). Safety-relevant lighting follows the UN R48 installation regulation ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-BcmLampModeReq | IF-LIGHT-BEAM-001 `BcmLampModeReq` (mode enum per lamp function including brake/stop lamp, validity mask, request counter, CRC) | BCM via Com/RTE | Event + 20 ms cyclic (illustrative) | E2E protected; timeout 100 ms (illustrative); LIN baseline: carried in IF-BCM-LIGHT-001 (BCM master), default all lamps off on timeout |
| P-BcmAutoLightReq | IF-LIGHT-BEAM-002 `BcmAutoLightReq` (auto light OFF/ON, darkness flag, source) | BCM via Com/RTE | Event + 20 ms cyclic (illustrative) | E2E protected; timeout 100 ms; BCM owns the auto-light decision; LIN baseline: resolved low beam/position request in IF-BCM-LIGHT-001 |
| P-BcmHighBeamInhibit | IF-LIGHT-BEAM-003 `BcmHighBeamInhibit` (inhibit bool, reason) | BCM/ADAS via Com/RTE | 20 ms (illustrative) | Timeout -> high beam off; LIN baseline: high-beam request/inhibit resolved by BCM inside IF-BCM-LIGHT-001 |
| P-LampChFeedback | IF-LIGHT-BEAM-005 `LampChFeedback` (channel ID, current, voltage, driver status, fault flags) | CDD/ADC via RTE | 10 ms (illustrative) | Stale/invalid feedback -> degrade and report |
| P-FaultStatus | IF-LIGHT-DIAG-005 `FaultStatusBroadcast` (channel faults, supply state, redundancy mismatch) | SWC-LIGHT-DIAG | 20 ms (illustrative) | E2E protected for safety flags |
| P-DeratingCmd | IF-LIGHT-DIAG-006 `DeratingCmd` (channel group, max current factor, max duty, reason) | SWC-LIGHT-DIAG | 20 ms (illustrative) | Applied as ceiling to every lamp request |
| P-LampCfgNvM | IF-LIGHT-BEAM-008 `LampCfgNvM` (channel map, current setpoints, fade times, PWM frequency, CRC) | NvM via RTE | Startup and on coding change | CRC check; invalid -> default map + DTC |
| P-PowerBatteryStatus | IF-LIGHT-WELCOME-002 `BcmPowerBatteryStatus` (power mode, energy-saving flag, speed zero, supply voltage) | BCM via Com/RTE | 100 ms (illustrative) | Used for fallback selection and status; in LIN baseline derived from BCM power mode and IF-BCM-LIGHT-001 requests |
| P-LimpHomStatus | Hardware limp-home status readback (discrete) | CDD / SBC | Event / 20 ms | Confirms the hardware path state |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-LampChCtrl | IF-LIGHT-BEAM-004 `LampChCtrl` (channel ID, enable, PWM duty/current setpoint, fade profile ID) | Lighting Control CDD | 10 ms (illustrative) | CDD applies priority, derating and shutdown; safe default = no request / outputs off |
| P-LampStateReport | IF-LIGHT-BEAM-006 `LampStateReport` (applied mode per lamp, fade status, limp-home flag, channel fault summary) | Com/BCM, SWC-LIGHT-DIAG | 20 ms (illustrative) | E2E protected for safety lamp states; LIN baseline: packed into IF-BCM-LIGHT-002 (100 ms, timeout 1 s) |
| P-LampStateToDiag | Lamp state, applied current/duty and active mode | SWC-LIGHT-DIAG | 20 ms (illustrative) | Used for monitor gating and redundancy checks |
| P-SafetyLampActive | IF-LIGHT-WELCOME-007 safety lamp bitmask (low beam/position/brake active) | SWC-LIGHT-WELCOME | 10 ms (illustrative) | Pre-empts welcome/animation |
| P-TelltaleReq | Telltale request bits (low beam on, high beam on, fog on, lamp-out request) | Com/BCM/cluster | 20 ms (illustrative) | Cluster renders the telltale; in LIN baseline the BCM consumes IF-BCM-LIGHT-002 flags and drives the telltale request via IF-BCM-LIGHT-004; UN R121 context ([UNECE addenda R121-R140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140), accessed 2026-12-25) |
| P-LimpHomHw | IF-LIGHT-BEAM-007 `LimpHomHw` (hardware limp-home enable/bypass control) | CDD / SBC / LED driver stage | Asynchronous / event | Only used on detected loss of primary control path; safety mechanism |

## 3. Internal Behaviour and State Machine

SWC-LIGHT-BEAM controls each lamp channel group through the following drive state machine (details of thresholds, ramp shapes and timings are in [working-concept.md](../working-concept.md)). Inputs are evaluated every 10 ms fast cycle and every 20 ms body cycle (illustrative); command renewal is supervised with a 100 ms timeout (illustrative) and a new request must be stable for one cycle before a transition (debounce, illustrative 10 ms).

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> SOFT_START: valid ON command and channel healthy
    SOFT_START --> ON: target current reached
    SOFT_START --> OFF: request withdrawn or fade-out complete
    SOFT_START --> FAULT: ramp timeout or overcurrent or driver fault
    ON --> SOFT_START: OFF command starts fade-out
    ON --> DEGRADED: derating or partial lamp failure or supply limit
    ON --> FAULT: short circuit or driver fault or thermal shutdown
    DEGRADED --> ON: derating cleared and channel healthy
    DEGRADED --> OFF: request withdrawn
    DEGRADED --> FAULT: fault persists or thermal shutdown
    OFF --> FAULT: off-state short detected
    FAULT --> OFF: fault cleared and fresh request required
    FAULT --> DEGRADED: hardware limp-home active for critical lamp
    note right of SOFT_START: Ramp current from zero with configured fade time
    note right of DEGRADED: Derated or limp-home intensity flagged to DIAG and BCM
```

**Lamp-mode precedence (highest first, illustrative; final matrix follows the exterior-lighting page and UN R48):**

| Precedence | Lamp function | Behaviour when higher-priority function is active |
|---|---|---|
| 1 | Brake lamps | Always take priority over tail/position brightness on shared rear lamp channels |
| 2 | Low beam | When ON, DRL is extinguished or reduced to position mode where the lamp hardware shares the DRL/position function |
| 3 | Position/tail lamps | Mandatory with low beam/high beam where required by the installation; stay on as parking light when commanded |
| 4 | High beam | Only ON when commanded with valid conditions and no inhibit; OFF on inhibit/timeout/fault |
| 5 | Front fog | Only ON when commanded and permitted by the BCM; extinguished when not permitted |
| 6 | Rear fog | Only ON when commanded and permitted; must not stay on as parking light |
| 7 | DRL | Active when commanded and no higher-priority function suppresses it; transitions to position mode with low beam/position |
| 8 | Parking light | Reduced-current battery-fed state with voltage guard and timeout while ignition is OFF |

**High-beam handling.** High beam is energised only when the BCM command is valid, E2E-protected, not inhibited and the lamp channel is healthy. Withdrawal of the command, assertion of the inhibit or a command timeout extinguishes high beam within 50 ms (illustrative). After a low-voltage reset or communication recovery, high beam requires a fresh valid ON command and is never re-energised automatically.

**Soft-start, fade and voltage compensation.** On a valid ON request, the channel ramps current from zero to target over the configured fade time (default 100 ms, illustrative). ON -> OFF requests ramp down over the configured fade time (default 150 ms, illustrative; shorter for high beam and brake). For PWM/constant-current channels the setpoint is adjusted by the voltage compensation factor `duty_cmd = clamp(duty_nominal * V_ref / V_supply_filtered, duty_min, 1.0)` so that light output remains near nominal across the 9-16 V operating range of ISO 16750-2:2023 code C ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25). When compensation reaches 100 % duty the channel is marked voltage-limited and the degradation flag is reported.

**Command supervision and fallback.** Every BCM lighting request is checked for integrity (CAN FD variant: E2E CRC, sequence counter, data ID; LIN baseline: frame identifier/checksum plus plausibility), timeout and value range. On a timeout or invalid request:

1. The last valid lamp state is held for the configured hold time (illustrative 100 ms) for critical lamps (low beam, position).
2. Then all lamp outputs default OFF, in line with the BCM interface default for `IF-BCM-LIGHT-001` in [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md) ("driver defaults all lamps OFF on timeout, power mode OFF, or init; hazard/position kept where required"): high beam, fog and DRL are OFF, hazard follows the SWC-LIGHT-TURN fail-safe rule, and parking/position is kept only where a local or hardwired request requires it.
3. If the BCM/SBC asserts the hardware limp-home line (`IF-LIGHT-BEAM-007`), the CDD/hardware path keeps low beam and position lamps at the defined limp-home intensity; `LampStateReport` carries the DEGRADED/limp-home flag.
4. SWC-LIGHT-DIAG is informed to store the communication/command-invalid DTC; a fresh valid request is required to restore normal lamp states after recovery.

**Limp-home fallback.** When the primary control path is lost (request silence, MCU watchdog reset, LED driver serial link loss), the ECU reaches its defined fail-safe state within 100 ms (illustrative, `REQ-BODY-EXT-032`): the hardware limp-home line from the BCM/SBC and the CDD safe-state supervisor keep low beam and position lamps at a defined intensity where configured, hardwired/local fallback paths keep stop lamps, direction indicators and position lamps available where fitted while supply remains above the 6.5 V keep-alive threshold (illustrative), and outputs otherwise default OFF. The LED matrix manager can fall back to failsafe defaults stored in its EEPROM (vendor feature of the TI TPS92664-Q1 device class, [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25), and the high-side driver class provides a logic-pin limp-home mode ([onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25). After reset, BEAM reports the limp-home state to the BCM and requires a fresh command before returning to normal mode.

## 4. Sequence Diagram

The sequence below shows the BCM-to-lighting-driver automatic light request path (the canonical scenario `SCN-BODY-EXT-012`: low beam activation with automatic light control). The BCM arbitrates the rain/light sensor and light switch; the lighting driver executes the request with soft-start and reports the applied state.

```mermaid
sequenceDiagram
    participant RLS as Rain/Light Sensor
    participant BCM as BCM
    participant COM as CAN FD / Com
    participant BEAM as SWC-LIGHT-BEAM
    participant CDD as Lighting Control CDD
    participant LED as LED Driver and Lamps
    participant DIAG as SWC-LIGHT-DIAG
    RLS->>BCM: Ambient illuminance below darkness threshold
    BCM->>BCM: Auto light decision with switch in AUTO
    BCM->>COM: BcmAutoLightReq ON with E2E protection
    COM->>BEAM: Validated auto light request
    BEAM->>BEAM: Check E2E, timeout and lamp-mode precedence
    BEAM->>CDD: LampChCtrl low beam and position ON with fade profile
    CDD->>LED: Enable channels and ramp current with soft-start
    LED-->>CDD: Current feedback reaches target window
    CDD-->>BEAM: LampChFeedback target reached
    BEAM->>COM: LampStateReport low beam ON and telltale request
    COM-->>BCM: Applied lamp state and telltale request
    BEAM->>DIAG: Lamp state, applied current and duty
    DIAG->>DIAG: Enable open, short and thermal monitors
    Note over BEAM,DIAG: On invalid sensor value the BCM falls back to manual switch state and sets a DTC, the lighting driver holds its last valid lamp state until the next valid request
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-LIGHT-BEAM-001 | BCM lamp mode command (low beam, high beam, DRL, position, fog, parking) | Validate E2E and range -> check precedence and derating -> ramp channel through CDD -> report applied state | Requested lamps on/off at configured current; state reported; faults to DIAG |
| UC-LIGHT-BEAM-002 | BCM automatic light ON/OFF request from the auto light control | Validate request -> map to low beam + position/tail and DRL transition -> soft-start -> report state and telltale | Low beam/position on within the auto-light budget; DRL in position mode |
| UC-LIGHT-BEAM-003 | Communication timeout, invalid command or driver control-path fault | Hold last valid state for critical lamps -> select fallback or hardware limp-home -> notify DIAG/BCM | Defined lighting fallback active; fault recorded; recovery on valid command |

### UC-LIGHT-BEAM-001: Apply requested exterior lamp mode

- **Actor(s):** BCM (primary), SWC-LIGHT-DIAG and Lighting Control CDD (supporting), driver (beneficiary).
- **Goal:** Switch the requested exterior lamps (low beam, high beam, DRL, position, fog, parking) on or off at the configured brightness.
- **Preconditions:** ECU awake and initialised; NvM lamp configuration valid (or documented default); BCM communication established; no channel in latched FAULT.
- **Trigger:** Valid `BcmLampModeReq` frame from the BCM.
- **Main Success Scenario:**
  1. BEAM receives the request through Com/RTE and verifies E2E, sequence counter and value range.
  2. BEAM applies lamp-mode precedence (brake > low beam > position > high beam > fog > DRL > parking) and checks that requested channels are healthy and permitted.
  3. BEAM computes target current/duty, applies voltage compensation and the current derating ceiling from DIAG, and sends `LampChCtrl` to the CDD.
  4. CDD ramps the channel from OFF through soft-start to the target current.
  5. LED/driver feedback reaches the target window; BEAM reports `LampStateReport` and the telltale request to the BCM/cluster within 20 ms (illustrative) of the applied state.
- **Alternative Scenarios:**
  - **A1 - Channel already ON with a new target (e.g. DRL to position, low beam to high beam):** BEAM ramps directly to the new target or extinguishes the suppressed function first; no unintended flash and no current overshoot above the channel limit.
  - **A2 - High-beam inhibit active:** high beam request is ignored or extinguished within 50 ms (illustrative); state report shows high beam OFF with inhibit reason.
  - **A3 - Derating active:** BEAM applies the reduced ceiling from `DeratingCmd`; state report carries the DEGRADED flag; critical lamps stay at or above the configured floor.
  - **A4 - Duplicate or reordered frame:** E2E check rejects the frame; the last valid state is kept; occurrence counter is updated to DIAG.
- **Fault Scenarios:**
  - **F1 - E2E/integrity failure, timeout or invalid value:** hold critical lamps for 100 ms (illustrative), then default all lamp outputs OFF per the `IF-BCM-LIGHT-001` contract (hardware limp-home keeps low beam/position only if asserted); DIAG stores a communication/command DTC.
  - **F2 - Channel open or short reported by DIAG:** shorted channel is disabled by CDD; open channel is marked DEGRADED/FAULT; other channels continue; telltale request is raised where configured.
  - **F3 - LED driver link lost:** CDD safe state and hardware limp-home/failsafe defaults keep configured critical lamps on; DTC stored; fresh command required after recovery.
  - **F4 - NvM configuration invalid:** default lamp map and fade times used; configuration DTC stored; lamps still operate.
- **Postconditions:**
  - Success: requested lamps at target current/PWM, voltage-compensated, state and telltale reported.
  - Failure / degraded: defined fallback/limp-home lighting active, fault flagged to DIAG/BCM, recovery requires valid command.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-008, REQ-LIGHT-BEAM-010 | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-005, SCN-LIGHT-BEAM-006 | HIL-LIGHT-BEAM-001, BENCH-LIGHT-BEAM-001, HIL-LIGHT-BEAM-004, HIL-LIGHT-BEAM-005 |
| REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006, REQ-LIGHT-BEAM-009 | SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-002, HIL-LIGHT-BEAM-003, HIL-LIGHT-BEAM-005 |

### UC-LIGHT-BEAM-002: Execute automatic light control request

- **Actor(s):** BCM (primary), rain/light sensor (indirect), SWC-LIGHT-DIAG, CDD, instrument cluster (telltale).
- **Goal:** Apply the BCM's auto-light ON/OFF decision to low beam, position/tail and DRL within the agreed response budget.
- **Preconditions:** Vehicle in RUN/READY (or configured state); light switch in AUTO; BCM automatic light control active; communication healthy.
- **Trigger:** `BcmAutoLightReq` ON or OFF after the BCM evaluates ambient illuminance.
- **Main Success Scenario:**
  1. BCM decides to switch lighting ON (ambient darkness below threshold) and sends `BcmAutoLightReq` ON with E2E protection.
  2. BEAM validates the request, maps it to low beam and position/tail ON and to DRL transition to position mode.
  3. CDD soft-starts the low beam and position channels; current reaches target within the ramp time (default 100 ms, illustrative).
  4. BEAM reports the applied state and the low-beam-on telltale request. Total response from the BCM request to low beam being visible stays within 300 ms (illustrative), well inside the 2 s maximum of UN R48 Annex 13 ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).
  5. On `BcmAutoLightReq` OFF, BEAM fades low beam out and returns DRL/position to their commanded state.
- **Alternative Scenarios:**
  - **A1 - Driver moves the light switch out of AUTO:** BCM sends the manual switch state instead; BEAM follows the latest valid request.
  - **A2 - Light sensor invalid (BCM side):** the BCM defaults to the manual switch state and sets a DTC (as in `SCN-BODY-EXT-012`); BEAM keeps executing the last valid request until a new one arrives and does not invent a light level.
  - **A3 - Derating or low supply at the moment of the request:** BEAM still switches the lamps on at the available derated/compensated current; DEGRADED flag reported.
- **Fault Scenarios:**
  - **F1 - Auto light request lost (request timeout):** hold low beam/position for 100 ms (illustrative), then default all lamps OFF per the `IF-BCM-LIGHT-001` interface contract, unless the BCM/SBC asserts the hardware limp-home line (`IF-LIGHT-BEAM-007`), which keeps low beam and position at limp-home intensity; DTC stored; a valid request restores normal control.
  - **F2 - E2E/integrity error:** frame rejected, previous state kept, DIAG informed.
  - **F3 - Low-beam channel fault during auto request:** affected channel disabled/degraded; position lamps remain; telltale request raised by the BCM; DIAG stores the lamp DTC.
- **Postconditions:**
  - Success: low beam and position ON, DRL in position mode, state and telltale reported.
  - Failure / degraded: lamps default OFF, or hardware limp-home keeps low beam/position where asserted; DTC stored, driver informed through telltale where applicable.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-BEAM-002, REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-010 | SCN-LIGHT-BEAM-002, SCN-BODY-EXT-012 | HIL-LIGHT-BEAM-001, BENCH-LIGHT-BEAM-001, BENCH-LIGHT-BEAM-002 |
| REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006 | SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-002, HIL-LIGHT-BEAM-003 |

### UC-LIGHT-BEAM-003: Degrade to limp-home on communication loss or low voltage

- **Actor(s):** BCM (receiver of status), SWC-LIGHT-DIAG, CDD/safe-state supervisor, driver.
- **Goal:** Keep safety-relevant lighting available at a defined degraded level when commands or supply are lost, and record the fault.
- **Preconditions:** Low beam and/or position lamps active; ECU powered; hardware limp-home line (`IF-LIGHT-BEAM-007`) available from the BCM/SBC.
- **Trigger:** BCM request timeout/invalid command, supply voltage outside the valid window, or loss of the primary control path.
- **Main Success Scenario:**
  1. BEAM detects the invalid/missing request or receives supply/degradation status from DIAG.
  2. It holds the last valid state for critical lamps for the hold time (100 ms, illustrative) and requests DIAG to record the fault.
  3. It then defaults all lamp outputs OFF per the `IF-BCM-LIGHT-001` contract; if the BCM/SBC asserts the hardware limp-home line, the CDD/hardware path keeps low beam and position ON at limp-home intensity.
  4. Non-critical functions (fog, welcome, high beam) are switched OFF; state report carries DEGRADED/limp-home.
  5. After the valid supply and request return and the fault is cleared, BEAM returns to normal only on a fresh valid request.
- **Alternative Scenarios:**
  - **A1 - Supply recovers before the hold time expires:** normal control resumes without entering limp-home; the low-voltage flag is still reported while present.
  - **A2 - Power mode is OFF/ACC during timeout:** lamps go OFF unless parking light or the hardware limp-home line is active, avoiding battery drain.
  - **A3 - Hazard request active during timeout:** SWC-LIGHT-TURN keeps hazard fail-safe as defined in its own rules; BEAM keeps non-hazard outputs OFF.
- **Fault Scenarios:**
  - **F1 - Hardware limp-home line stuck active:** DIAG redundancy check reports the plausibility fault; channel stays in DEGRADED/FAULT and a DTC is stored.
  - **F2 - Microcontroller reset:** outputs go to hardware off/failsafe during reset; the BCM/external limp-home path keeps low beam/position as configured; BEAM requires a fresh valid command after restart.
- **Postconditions:**
  - Success: critical lamps on at defined limp-home intensity, DEGRADED reported, DTC stored.
  - Failure / degraded: if the hardware path is also unavailable, lamps go OFF and the fault is flagged; driver warning requested where configured.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006, REQ-LIGHT-BEAM-010 | SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-002, HIL-LIGHT-BEAM-003, BENCH-LIGHT-BEAM-002 |
| REQ-LIGHT-BEAM-007 | SCN-LIGHT-BEAM-005 | HIL-LIGHT-BEAM-004 |

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-LIGHT-BEAM-001 | Lamp mode execution | On a valid, integrity-protected lighting mode request from the BCM, SWC-LIGHT-BEAM shall apply the requested lamp state (low beam, high beam, DRL, position, front fog, rear fog, parking light) to the mapped lamp channel within 50 ms (illustrative) of accepting the request and shall report the applied state. | Driver visibility and conspicuity; type-approved lighting functions must respond reliably. | A/B by function (illustrative: B low beam; QM others; confirm in HARA) | REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-018, REQ-BODY-EXT-020, REQ-BODY-EXT-021; StR-BODY-EXT-002 | Test: HIL test, bench test, vehicle test | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-002 | Draft |
| REQ-LIGHT-BEAM-002 | Automatic light control execution | When the BCM sends an automatic light control ON request, SWC-LIGHT-BEAM shall switch low beam and position/tail lamps on and move DRL to position mode such that low beam reaches target current within 300 ms (illustrative; inside the UN R48 Annex 13 2 s automatic dipped-beam limit), and shall follow the OFF request with fade-out. | Automatic visibility in darkness with an agreed response time. | QM (aligned with REQ-BODY-EXT-011) | REQ-BODY-EXT-011, REQ-BODY-EXT-036; SCN-BODY-EXT-012; UN R48 Annex 13 | Test: HIL test, vehicle test, light-sensor bench test | SCN-LIGHT-BEAM-002, SCN-BODY-EXT-012 | Draft |
| REQ-LIGHT-BEAM-003 | PWM soft-start and fade | SWC-LIGHT-BEAM shall ramp each lamp channel from zero to target current using the configured fade profile (default soft-start 100 ms and fade-out 150 ms, illustrative) and shall limit current inrush to the channel current limit plus 5 % (illustrative) during the ramp. | Protects LED drivers and harness from inrush, avoids visible steps and supports welcome/goodbye fades. | A/B by function (illustrative) | REQ-BODY-EXT-013, REQ-BODY-EXT-014, REQ-BODY-EXT-039, REQ-BODY-EXT-040; StR-BODY-EXT-002, StR-BODY-EXT-005; engineering assumption | Test: bench current-waveform test, HIL test | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-003 | Draft |
| REQ-LIGHT-BEAM-004 | Voltage compensation | SWC-LIGHT-BEAM shall compensate lamp current or PWM duty for supply-voltage variation across the 9-16 V operating range (ISO 16750-2:2023 code C) to maintain light output within +/-10 % (illustrative) of nominal, shall flag voltage-limited operation when compensation reaches 100 % duty, and shall clamp at 100 % duty. | Stable lighting output and no overdrive when battery voltage varies. | B (illustrative) | REQ-BODY-EXT-026; REQ-BODY-SYS-006; ISO 16750-2:2023 Table 3 | Test: bench voltage sweep, analysis | SCN-LIGHT-BEAM-004 | Draft |
| REQ-LIGHT-BEAM-005 | Command supervision and fallback | SWC-LIGHT-BEAM shall validate each BCM lighting request for integrity (CAN FD E2E; LIN frame identifier/checksum and plausibility in the LIN baseline), timeout (100 ms, illustrative) and value range; the last valid critical lamp state shall be retained only during the 100 ms supervision window and, if no valid request arrives, the fail-safe state shall be applied at timeout so that it is reached within 100 ms of the last valid request: lamps OFF per the IF-BCM-LIGHT-001 default, except hazard/position per SWC-LIGHT-TURN fail-safe rules, local/hardwired fallback for stop/turn/position, or the hardware limp-home line. SWC-LIGHT-DIAG shall be notified. | A lost or corrupted command must not leave safety lighting undefined or create unintended glare. | A (illustrative; aligned with REQ-BODY-EXT-032) | REQ-BODY-EXT-027, REQ-BODY-EXT-032; REQ-BODY-SYS-020, REQ-BODY-SYS-021; engineering assumption | Test: HIL fault injection, SIL unit test | SCN-LIGHT-BEAM-002, SCN-LIGHT-BEAM-004 | Draft |
| REQ-LIGHT-BEAM-006 | Limp-home fallback for critical lamps | On loss of the primary control path (MCU reset/watchdog, request silence or LED driver link loss) SWC-LIGHT-BEAM shall enter the limp-home state: the CDD/hardware path shall bring low beam and position lamps to a defined limp-home intensity when the hardware limp-home line (IF-LIGHT-BEAM-007) is asserted by the BCM/SBC or failsafe defaults apply, hardwired/local fallback paths shall keep stop lamps, direction indicators and position lamps available where fitted while supply remains above the 6.5 V keep-alive threshold (illustrative), and outputs shall otherwise stay off; high beam, fog and welcome functions shall be off, and a fresh valid request shall be required after recovery. | Safety-relevant lighting must remain available after control-path faults; safe state on actuator fault. | A (illustrative; aligned with REQ-BODY-EXT-032 and REQ-BODY-EXT-023) | REQ-BODY-EXT-023, REQ-BODY-EXT-032, REQ-BODY-EXT-035; REQ-BODY-SYS-027; StR-BODY-EXT-005; vendor failsafe features (TI TPS92664-Q1, onsemi NCV7755) | Test: HIL fault injection, bench hardware-path test, vehicle test | SCN-LIGHT-BEAM-004, SCN-LIGHT-BEAM-003 | Draft |
| REQ-LIGHT-BEAM-007 | High-beam enable and inhibit | SWC-LIGHT-BEAM shall energise high beam only when a valid ON request is present, the high-beam inhibit is inactive and the channel is healthy; it shall extinguish high beam within 50 ms (illustrative) on request withdrawal, inhibit assertion, timeout or fault and shall not re-energise high beam after a reset without a fresh valid ON request. | Prevent glare to other road users and unintended high beam after faults. | B (illustrative; REQ-BODY-EXT-035) | REQ-BODY-EXT-018, REQ-BODY-EXT-035; StR-BODY-EXT-004; UN R48 | Test: HIL test, bench test, vehicle test | SCN-LIGHT-BEAM-005 | Draft |
| REQ-LIGHT-BEAM-008 | Lamp precedence and fog, DRL and parking coordination | SWC-LIGHT-BEAM shall enforce the configured lamp-mode precedence (brake > low beam > position > high beam > fog > DRL > parking), suppress or reduce DRL when low beam/position is active, permit rear/front fog only when commanded and permitted by the BCM, and operate parking light with a battery-voltage guard and timeout (30 min and 11.5 V, illustrative) when ignition is OFF. | Type-approval-compliant lamp combinations, glare avoidance and battery protection. | QM (stop/position portions inherit A/B) | REQ-BODY-EXT-014, REQ-BODY-EXT-015, REQ-BODY-EXT-021, REQ-BODY-EXT-024; StR-BODY-EXT-002; UN R48 | Test: HIL test, bench test, vehicle test | SCN-LIGHT-BEAM-005, SCN-LIGHT-BEAM-006 | Draft |
| REQ-LIGHT-BEAM-009 | Variant coding integrity | SWC-LIGHT-BEAM shall read lamp channel mapping, current setpoints, fade times and PWM frequencies from CRC-protected NvM configuration, shall reject an invalid configuration, shall apply the documented default mapping and shall report the configuration fault for DTC storage. | Variant coding errors must not cause wrong lamps or wrong currents. | QM | REQ-BODY-SYS-029; REQ-BODY-EXT-045 | Test: unit test, integration test, HIL test | SCN-LIGHT-BEAM-006 | Draft |
| REQ-LIGHT-BEAM-010 | Lamp status reporting | SWC-LIGHT-BEAM shall publish applied lamp state, current/PWM duty, fade status, limp-home flag and fault summary to the BCM/Com and SWC-LIGHT-DIAG at 20 ms period (illustrative), with E2E protection on safety-relevant states and feedback flags made available for the BCM feedback frame. | Enables telltale, supervision and diagnostics and closes the control loop with the BCM. | B (illustrative for safety lamp states) | REQ-BODY-EXT-022, REQ-BODY-EXT-030, REQ-BODY-EXT-033; REQ-BODY-SYS-021, REQ-BODY-SYS-028; StR-BODY-EXT-003 | Test: HIL interface test, unit test | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-002, SCN-LIGHT-BEAM-004 | Draft |
| REQ-LIGHT-BEAM-011 | Stop lamp execution and hardwired fallback | SWC-LIGHT-BEAM shall switch all stop lamp outputs ON simultaneously within 100 ms (illustrative) of a valid brake request, extinguish them when the request ends, disable a shorted stop-lamp channel without extinguishing unaffected stop-lamp outputs, and keep stop lamps available through the hardwired brake input/fallback path where fitted on communication or supply loss while supply remains above the 6.5 V keep-alive threshold (illustrative). | Stop lamps communicate deceleration; simultaneous operation and a fail-safe path support rear-end collision avoidance. | A (illustrative; REQ-BODY-EXT-019, REQ-BODY-EXT-032) | REQ-BODY-EXT-019, REQ-BODY-EXT-032, REQ-BODY-EXT-041; StR-BODY-EXT-002, StR-BODY-EXT-005 | Test: HIL test, bench fault injection, vehicle test | SCN-LIGHT-BEAM-006, SCN-LIGHT-BEAM-007 | Draft |
### Scenarios

#### SCN-LIGHT-BEAM-001: Low beam activation from BCM command

- **Scenario ID and Title:** SCN-LIGHT-BEAM-001 - Low beam activation from BCM command.
- **Preconditions (Given):** Vehicle in RUN/READY, supply 13.5 V, light switch in manual ON, NvM configuration valid, no active fault, ECU initialised and communication established.
- **Trigger (When):** The BCM sends a valid E2E-protected low beam ON command.
- **Expected Behavior (Then):** SWC-LIGHT-BEAM validates the command, starts the soft-start ramp, reaches target current within 100 ms (illustrative) without exceeding the channel current limit, reports the applied state within 20 ms (illustrative), requests the low-beam telltale and enables DIAG monitors; no DTC is stored.
- **Fault Injection:** None in the nominal case; the linked test also injects a duplicate/reordered CAN FD frame.
- **Recovery:** A duplicate/reordered frame is rejected by E2E and the last valid state is kept; the next valid frame restores normal processing.
- **Linked Requirements:** REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-010; upstream REQ-BODY-EXT-011..045.

#### SCN-LIGHT-BEAM-002: Automatic low beam activation execution

- **Scenario ID and Title:** SCN-LIGHT-BEAM-002 - Automatic low beam activation execution.
- **Preconditions (Given):** Vehicle in READY, light switch in AUTO, BCM automatic light control active, supply 13.5 V, communication healthy.
- **Trigger (When):** The BCM sends `BcmAutoLightReq` ON after the rain/light sensor reports ambient darkness below the threshold.
- **Expected Behavior (Then):** Low beam and position/tail lamps switch on, DRL transitions to position mode, low beam reaches target current within 300 ms (illustrative) of the request, applied state and low-beam telltale request are reported, and DIAG monitors are gated on; on the OFF request low beam fades out and DRL/position return to the commanded state.
- **Fault Injection:** Light sensor invalid value (handled by BCM as in `SCN-BODY-EXT-012`), E2E/integrity error on the auto light request, and request timeout (LIN/CAN).
- **Recovery:** BCM defaults to the manual switch state and sets a DTC on sensor invalid; BEAM rejects corrupted requests and keeps the last valid state during the 100 ms supervision window; at timeout the fail-safe state applies (lamps OFF per the IF-BCM-LIGHT-001 default, unless the hardware limp-home line or a local/hardwired fallback is asserted) and DIAG stores the communication DTC; a valid request restores normal control.
- **Linked Requirements:** REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-002, REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-010; upstream REQ-BODY-EXT-011, REQ-BODY-EXT-012, SCN-BODY-EXT-012.

#### SCN-LIGHT-BEAM-003: Soft-start and fade under cold inrush

- **Scenario ID and Title:** SCN-LIGHT-BEAM-003 - Soft-start and fade under cold inrush.
- **Preconditions (Given):** Lamp module cold-soaked at -20 degC (illustrative), low beam channel OFF, target current configured, channel current limit configured.
- **Trigger (When):** A valid low beam ON command is received and later a valid OFF command.
- **Expected Behavior (Then):** Current ramps from zero to target using the configured soft-start profile, stays within the channel current limit plus 5 % (illustrative), settles at target within the ramp time without visible overshoot, and ramps down over the fade-out time on OFF.
- **Fault Injection:** Overcurrent comparator trip and ramp timeout during soft-start.
- **Recovery:** The ramp is aborted to FAULT, the channel is disabled, DIAG stores the fault, and a retry is allowed only after cool-down and a fresh valid ON request (retry limit 3 per 10 min, illustrative).
- **Linked Requirements:** REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-006, REQ-LIGHT-BEAM-010.

#### SCN-LIGHT-BEAM-004: Communication timeout, low supply voltage and limp-home

- **Scenario ID and Title:** SCN-LIGHT-BEAM-004 - Communication timeout, low supply voltage and limp-home.
- **Preconditions (Given):** Low beam and position lamps ON, vehicle in RUN/READY, supply initially 13.5 V, DIAG supply monitor active.
- **Trigger (When):** Supply falls to 9 V (lower bound of ISO 16750-2:2023 code C) and the BCM command frames stop arriving.
- **Expected Behavior (Then):** Voltage compensation raises duty within the 100 % clamp and the voltage-limited/DEGRADED flag is reported; at the 100 ms supervision timeout (illustrative) the fail-safe state is reached: lamps default OFF per the IF-BCM-LIGHT-001 contract unless the hardware limp-home line is asserted (low beam and position at limp-home intensity) or local/hardwired fallback paths keep stop, turn and position lamps available; high beam/fog/welcome are OFF, and DIAG stores the communication and low-voltage DTCs as configured.
- **Fault Injection:** Supply swept from 9 V to 6.5 V (illustrative keep-alive threshold) and to the low-voltage cutoff, BCM request silence (LIN/CAN), LED driver link loss with and without the hardware limp-home line asserted, and a stuck-active hardware limp-home line.
- **Recovery:** When supply returns above 9 V for 500 ms (illustrative, aligned with REQ-BODY-EXT-026) and a valid request arrives, normal control resumes and the DTC heals per Dem configuration; the stuck limp-home line is reported as a plausibility fault and requires service.
- **Linked Requirements:** REQ-LIGHT-BEAM-004, REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006, REQ-LIGHT-BEAM-010; upstream REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-BODY-SYS-020, REQ-BODY-SYS-027.

#### SCN-LIGHT-BEAM-005: High beam flash, inhibit and safe-off

- **Scenario ID and Title:** SCN-LIGHT-BEAM-005 - High beam flash, inhibit and safe-off.
- **Preconditions (Given):** Low beam ON, high beam OFF, communication healthy.
- **Trigger (When):** The BCM sends a valid high beam ON command (or flash) and then asserts the high-beam inhibit or withdraws the command.
- **Expected Behavior (Then):** High beam energises within 50 ms (illustrative) while permitted, extinguishes within 50 ms (illustrative) on inhibit or command withdrawal, and reports the applied state; high beam does not re-energise automatically after a reset without a fresh ON command.
- **Fault Injection:** High-beam command frame with CRC error while high beam is ON; CAN FD timeout with a stuck last command; low-beam channel fault while high beam is requested.
- **Recovery:** E2E-failed frame is rejected and high beam follows the valid state or timeout; on timeout high beam switches OFF and DIAG stores a DTC; high beam remains inhibited while low beam is faulted or the inhibit is active; a fresh valid command restores normal operation.
- **Linked Requirements:** REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-007, REQ-LIGHT-BEAM-008, REQ-LIGHT-BEAM-010.

#### SCN-LIGHT-BEAM-006: Parking light, fog coordination and configuration fallback

- **Scenario ID and Title:** SCN-LIGHT-BEAM-006 - Parking light, fog coordination and configuration fallback.
- **Preconditions (Given):** Vehicle OFF (ignition OFF, KL30 present), parking light requested, rear fog off, NvM configuration initially valid.
- **Trigger (When):** The BCM sends parking light ON and later a rear fog ON request; a separate run injects an invalid NvM configuration at startup.
- **Expected Behavior (Then):** Parking lamps switch on at reduced current with battery-voltage guard and the configured timeout (30 min and 11.5 V, illustrative); rear fog is energised only when commanded and permitted, and DRL is suppressed when low beam/position is active; with invalid NvM configuration the documented default lamp mapping and fade times are used.
- **Fault Injection:** NvM CRC corruption at startup; battery voltage falls below 11.5 V (illustrative) during parking light; rear fog requested without a low beam/position precondition (BCM-permitted matrix assumed otherwise).
- **Recovery:** Parking light switches off on low battery or timeout and reports the reason; default mapping continues in operation and DIAG stores the configuration DTC; a valid coding restores the configured mapping on the next wake.
- **Linked Requirements:** REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-008, REQ-LIGHT-BEAM-009, REQ-LIGHT-BEAM-010; upstream REQ-BODY-SYS-029.

#### SCN-LIGHT-BEAM-007: Stop lamp simultaneous activation and hardwired fallback

- **Scenario ID and Title:** SCN-LIGHT-BEAM-007 - Stop lamp simultaneous activation and hardwired fallback.
- **Preconditions (Given):** Vehicle in RUN/READY, supply 13.5 V, all stop-lamp channels healthy, BCM communication active, hardwired brake input available where fitted.
- **Trigger (When):** The BCM sends a valid brake request; separately, a single stop-lamp channel short and a loss of BCM requests are injected while the brake input is active.
- **Expected Behavior (Then):** All stop lamp outputs switch ON simultaneously within 100 ms (illustrative) of the brake request and extinguish when it ends; the shorted channel is disabled without extinguishing unaffected stop-lamp outputs; with BCM request loss while supply stays above 6.5 V (illustrative), the hardwired brake input/fallback path keeps the stop lamps ON; DIAG stores the short/open DTC as configured and reports status to the BCM.
- **Fault Injection:** Single stop-lamp channel short-to-ground; brake request loss (LIN/CAN) with the hardwired brake input active; supply falls below the 6.5 V keep-alive threshold (stop lamps switch OFF, undervoltage DTC).
- **Recovery:** After repair/fault clearance the channel returns on a fresh brake request; when communication returns the BCM resynchronises lamp requests within 200 ms (illustrative, `REQ-BODY-EXT-023`); normal stop-lamp control resumes after supply exceeds 9 V for 500 ms (illustrative).
- **Linked Requirements:** REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006, REQ-LIGHT-BEAM-010, REQ-LIGHT-BEAM-011; upstream REQ-BODY-EXT-019, REQ-BODY-EXT-023, REQ-BODY-EXT-032; SCN-BODY-EXT-016, SCN-BODY-EXT-018.
## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `lampMode[ch]` | enum OFF/SOFT_START/ON/DEGRADED/FAULT | Applied state per lamp channel |
| `targetCurrent[ch]`, `targetDuty[ch]` | uint16 | Calibrated setpoint before derating and voltage compensation |
| `appliedCurrent[ch]`, `appliedDuty[ch]` | uint16 | Last setpoint sent to the CDD and feedback values |
| `fadeTimer[ch]`, `fadePhase[ch]` | uint16 / enum | Soft-start/fade-out progress |
| `voltageFiltered` | uint16 (mV) | Low-pass filtered KL30 voltage for compensation and fallback |
| `lastValidCmdAge` | uint16 (ms) | Command supervision timer for the 100 ms timeout |
| `holdTimer` | uint16 (ms) | Critical-lamp hold timer before fallback |
| `limpHomeActive` | bool | Hardware/limb-home state reported to BCM and DIAG |
| `cfgValid`, `cfgCrc` | bool / uint32 | NvM configuration integrity |
| `deratingFactor[grp]` | uint8 (0-100 %) | Ceiling received from DIAG |
| `faultFlags[ch]` | bitfield | Open, short, driver fault, plausibility, thermal |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Invalid input range or unknown lamp mode | Value range check | Ignore command for that lamp; keep last valid state; increment invalid counter | DIAG (command-invalid event) |
| E2E failure / sequence error | E2E check on Com/RTE signal | Reject frame; hold last valid state; count error | DIAG, BCM status |
| Command timeout | `lastValidCmdAge` > 100 ms (illustrative) | Hold critical lamps 100 ms, then default all lamps off per IF-BCM-LIGHT-001; hardware limp-home keeps low beam/position only if asserted; high beam/fog off | DIAG, BCM, telltale as configured |
| Supply out of range | `voltageFiltered` / DIAG supply status | Voltage compensation up to 100 % duty; flag voltage-limited; below cutoff outputs off; above limit outputs off | DIAG, BCM |
| Channel feedback invalid/stale | CDD feedback validity flag | Channel moves to DEGRADED; if sustained, FAULT; use hardware fallback for critical lamp | DIAG |
| Overcurrent / over-temperature | Driver flag or DIAG shutdown command | Abort ramp, channel off/derate, latched fault with retry limit | DIAG, BCM |
| NvM configuration CRC error | Startup and on-change CRC check | Use documented default mapping; do not write NvM automatically | DIAG (configuration DTC) |
| CDD/SPI communication error | CDD status, driver fault pin | Safe state, hardware limp-home/failsafe defaults; retry command path | DIAG |
| RAM/ROM/clock test failure | BSW startup/post-run self-test (ISO 26262-6) | Reset or safe state; outputs off; hardware limp-home remains available | DEM after restart |

## 8. Scheduling and Resource Notes

- **Task mapping (illustrative):** the lamp drive and fade/soft-start runnables run in the 10 ms fast task (`OsTask_LampFast`, high priority); command handling, lamp-mode precedence and status reporting run in the 20 ms body task (`OsTask_Body`); NvM read/write runs in the 100 ms slow task or on demand.
- **WCET budget:** soft-start/voltage-compensation update for all channels <= 1.5 ms per 10 ms cycle (illustrative); body runnable <= 2 ms per 20 ms cycle.
- **Stack/heap:** static allocation only; no dynamic memory; state arrays sized by the configured channel count (maximum 32 channels, illustrative).
- **Reentrancy:** RTE runnables are not reentrant; CDD SPI access is protected by an exclusive area / critical section; the fault ISR only latches flags and disables channels, and defers processing to the fast task.
- **Data consistency:** double-buffered channel setpoint and feedback snapshots so that the fast task never reads a partially updated request; E2E status is checked before any setpoint update.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-LIGHT-BEAM-001` state machine, precedence table, fade ramp, voltage compensation and timeout logic; static analysis and MC/DC coverage for ASIL B code (ISO 26262-6) | All transitions and guards covered; no unintended transition on invalid E2E/range; compensation clamped at 100 %; fallback selected by power mode |
| Integration | `IT-LIGHT-BEAM-001` RTE/CDD interface, NvM configuration CRC path, DIAG fault/derating status path | Setpoints, feedback and derating ceilings exchanged correctly; invalid config uses default mapping; fault flags propagate to DIAG |
| Bench | `BENCH-LIGHT-BEAM-001` soft-start/fade current waveform and inrush; `BENCH-LIGHT-BEAM-002` supply sweep 9-16 V and beyond with voltage compensation measurement | Current ramp within limits and timing; light output within +/-10 % (illustrative); defined behaviour below cutoff and above over-voltage limit |
| HIL | `HIL-LIGHT-BEAM-001` mode execution and auto light request timing; `HIL-LIGHT-BEAM-002` E2E/timeout/invalid command fallback; `HIL-LIGHT-BEAM-003` limp-home and hardware path; `HIL-LIGHT-BEAM-004` high-beam inhibit/timeout; `HIL-LIGHT-BEAM-005` parking/fog/config fallback | Low beam response within 300 ms (illustrative) of BCM request; high beam off within 50 ms (illustrative); fallback and limp-home states match the degradation matrix; DTCs recorded in Dem |
| Vehicle | End-to-end automatic light control with real rain/light sensor and BCM, telltale observation, welcome precedence observation | Low beam, DRL and position behavior matches UN R48 installation expectations and OEM specification; no false warnings |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-011 (automatic low-beam activation), REQ-BODY-EXT-036 (automatic dipped-beam response time) | REQ-LIGHT-BEAM-002 | SCN-LIGHT-BEAM-002, SCN-BODY-EXT-012, SCN-BODY-EXT-013 | HIL-LIGHT-BEAM-001, BENCH-LIGHT-BEAM-002 |
| REQ-BODY-EXT-013 (low beam output control and degradation), REQ-BODY-EXT-014 (DRL/position/plate) | REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-008 | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-006; SCN-BODY-EXT-014, SCN-BODY-EXT-016 | HIL-LIGHT-BEAM-001, HIL-LIGHT-BEAM-005 |
| REQ-BODY-EXT-018 (high beam), REQ-BODY-EXT-035 (dipped-beam failure tell-tale and limp-home) | REQ-LIGHT-BEAM-007 | SCN-LIGHT-BEAM-005; SCN-BODY-EXT-015 | HIL-LIGHT-BEAM-004 |
| REQ-BODY-EXT-019 (stop lamps), REQ-BODY-EXT-032 (lamp ECU fail-safe) | REQ-LIGHT-BEAM-011 | SCN-LIGHT-BEAM-007; SCN-BODY-EXT-016, SCN-BODY-EXT-018 | HIL-LIGHT-BEAM-003, BENCH-LIGHT-BEAM-001 |
| REQ-BODY-EXT-021 (rear fog), REQ-BODY-EXT-020 (reversing lamp) | REQ-LIGHT-BEAM-001, REQ-LIGHT-BEAM-008 | SCN-LIGHT-BEAM-006; SCN-BODY-EXT-016 | HIL-LIGHT-BEAM-005 |
| REQ-BODY-EXT-023 (lighting driver communication loss and limp-home), REQ-BODY-EXT-032 | REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-006 | SCN-LIGHT-BEAM-004; SCN-BODY-EXT-018, SCN-BODY-EXT-019, SCN-BODY-EXT-024 | HIL-LIGHT-BEAM-002, HIL-LIGHT-BEAM-003 |
| REQ-BODY-EXT-026 (low-voltage operation, load shedding), ISO 16750-2 | REQ-LIGHT-BEAM-004 | SCN-LIGHT-BEAM-004; SCN-BODY-EXT-017, SCN-BODY-EXT-025 | BENCH-LIGHT-BEAM-002, HIL-LIGHT-BEAM-002 |
| REQ-BODY-EXT-027 (network-loss fail-safe lighting state) | REQ-LIGHT-BEAM-005 | SCN-LIGHT-BEAM-004; SCN-BODY-EXT-019 | HIL-LIGHT-BEAM-002, UT-LIGHT-BEAM-001 |
| REQ-BODY-SYS-020, REQ-BODY-SYS-021 (timeout/invalid handling, E2E) | REQ-LIGHT-BEAM-005, REQ-LIGHT-BEAM-010 | SCN-LIGHT-BEAM-002, SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-002, UT-LIGHT-BEAM-001 |
| REQ-BODY-SYS-027 (safe state on actuator fault), REQ-BODY-EXT-039/040 (smooth fades) | REQ-LIGHT-BEAM-003, REQ-LIGHT-BEAM-006 | SCN-LIGHT-BEAM-003, SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-003, BENCH-LIGHT-BEAM-001 |
| REQ-BODY-SYS-029 (variant coding integrity), REQ-BODY-EXT-045 (diagnostic/re-addressing protection) | REQ-LIGHT-BEAM-009 | SCN-LIGHT-BEAM-006 | IT-LIGHT-BEAM-001, HIL-LIGHT-BEAM-005 |
| REQ-BODY-EXT-022, REQ-BODY-EXT-030, REQ-BODY-EXT-033 (fault detection, tell-tale consistency) | REQ-LIGHT-BEAM-010 | SCN-LIGHT-BEAM-001, SCN-LIGHT-BEAM-002, SCN-LIGHT-BEAM-004 | HIL-LIGHT-BEAM-001, UT-LIGHT-BEAM-001 |
## 11. References

All URLs accessed 2026-12-25.

- UN Regulation No. 48, installation of lighting and light-signalling devices: <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng>
- UNECE addenda Regulations 121-140 (UN R121 telltales): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140>
- UNECE addenda Regulations 141-160 (UN R148, R149 lighting devices): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160>
- ISO 16750-2:2023, Electrical loads: <https://www.iso.org/standard/76119.html>
- ISO 26262-6:2018, Product development at the software level: <https://www.iso.org/standard/68388.html>
- AUTOSAR Classic Platform: <https://www.autosar.org/standards/classic-platform/>
- TI TPS92664-Q1 16-channel LED matrix manager (vendor): <https://www.ti.com/product/TPS92664-Q1>
- onsemi NCV7755 octal high-side driver (vendor): <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf>
- TI TIDA034 open-load detection and limp home in BCM (vendor): <https://www.ti.com/lit/an/tida034/tida034.pdf>
- Body requirements catalogue: [requirements-catalogue.md](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)
- Body traceability overview: [traceability.md](../../../book/02-domains/body/04-requirements/traceability.md)
- Exterior lighting function page: [exterior-lighting.md](../../../book/02-domains/body/03-functions/exterior-lighting.md)
- Exterior lighting deep dive: [exterior-lighting.md](../../../book/02-domains/body/deep-dives/exterior-lighting.md)
- Problem pattern PP-BODY-002: [PP-BODY-002-exterior-led-open-load-false-dtc.md](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)
