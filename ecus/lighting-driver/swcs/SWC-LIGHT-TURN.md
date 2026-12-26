# SWC-LIGHT-TURN: Turn Indicator and Hazard Control

**SWC ID:** SWC-LIGHT-TURN  
**Runs on:** ECU-BODY-LIGHT ([README](../README.md), [architecture](../architecture.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-LIGHT-TURN executes the turn indicator and hazard lighting functions on the smart LED lighting driver ECU. It receives left/right turn and hazard requests from the BCM over LIN (baseline: carried in `IF-BCM-LIGHT-001`, BCM as master) or CAN FD (zonal variant), and optionally a local hazard switch input where fitted, handles the LIN/CAN command interface, and drives the front and rear turn indicator channels through the Lighting Control CDD with hardware-timer-based flasher timing. It keeps left/right and front/rear lamps synchronous, gives hazard priority over turn requests, handles lamp failures reported by SWC-LIGHT-DIAG by continuing to flash the remaining functional lamps at the normal rate, and sends the fast-flash telltale request to the BCM/cluster.

**The SWC does not:** decide when the driver has requested a turn (stalk/BCM interpretation); render telltales (instrument cluster); perform LED open/short detection (SWC-LIGHT-DIAG); drive low beam, DRL, position or fog lamps (SWC-LIGHT-BEAM); or run welcome/goodbye animations (SWC-LIGHT-WELCOME).

**Regulatory context.** Direction indicator installation is governed by UN R48 ([UN R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); light-signalling devices including direction indicators are type-approved under UN R148 and road-illumination devices under UN R149 ([UNECE 1958 Agreement addenda, Regulations 141-160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25). Controls and telltales are covered by UN R121 ([UNECE addenda, Regulations 121-140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140), accessed 2026-12-25). Upstream body requirements are `REQ-BODY-EXT-016` (turn indicator flashing and failure detection, ASIL B), `REQ-BODY-EXT-017` (hazard warning signal), `REQ-BODY-EXT-041` (hazard warning and emergency stop signal) and `REQ-BODY-EXT-022`/`-030`/`-042` (failure detection and telltales) on the [exterior lighting function page](../../../book/02-domains/body/03-functions/exterior-lighting.md) and [exterior lighting deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-032` fail-safe state, `REQ-BODY-EXT-033` open/short detection).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-BcmTurnHazardReq | IF-LIGHT-TURN-001 `BcmTurnHazardReq` (turn request OFF/LEFT/RIGHT, hazard ON/OFF, request counter, CRC) | BCM via Com/RTE | Event + 20 ms cyclic (illustrative) | E2E protected (CAN FD variant); LIN baseline: carried in IF-BCM-LIGHT-001; internal timeout 100 ms (illustrative), BCM lamp-feedback timeout 1 s |
| P-HazardSwitchLocal | IF-LIGHT-TURN-002 `HazardSwitchLocal` (hazard button state) | LIN switch or hardwired input via IoHwAb | Event, debounce 20 ms (illustrative) | Optional; in the body baseline the BCM reads the hazard switch and requests hazard in IF-BCM-LIGHT-001; debounced; wire-open detection where feasible |
| P-TurnLampChFeedback | IF-LIGHT-TURN-004 `TurnLampChFeedback` (channel ID, current, open/short flag, flash count) | CDD/ADC via RTE | 10 ms (illustrative) | Used for state reporting and plausibility |
| P-LampFailureInd | IF-LIGHT-TURN-007 `LampFailureInd` (channel ID, fault class, confirmed flag) | SWC-LIGHT-DIAG | Event + 20 ms cyclic (illustrative) | Debounced confirmation from DIAG |
| P-FaultStatus | IF-LIGHT-DIAG-005 `FaultStatusBroadcast` (supply state, degraded mode, driver link state) | SWC-LIGHT-DIAG | 20 ms (illustrative) | Supply/link faults trigger degraded handling |
| P-DeratingCmd | IF-LIGHT-DIAG-006 `DeratingCmd` (max current/duty factor) | SWC-LIGHT-DIAG | 20 ms (illustrative) | Applied as ceiling to turn channel setpoints |
| P-PowerMode | Power mode and vehicle speed-zero status | BCM via Com/RTE / IoHwAb | 100 ms (illustrative) | Hazard operation with ignition OFF and sleep handling |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-TurnLampChCtrl | IF-LIGHT-TURN-003 `TurnLampChCtrl` (side, channel list, flash gate, duty) | Lighting Control CDD | 10 ms (illustrative) | CDD applies flash gate, priority and derating; safe default = flash gate off |
| P-TurnTelltaleReq | IF-LIGHT-TURN-005 `TurnTelltaleReq` (left/right telltale state, normal/fast flash request, lamp-out flag) | Com/BCM/cluster | 20 ms (illustrative) | E2E protected; cluster renders the telltale; LIN baseline: failure flags in IF-BCM-LIGHT-002 and BCM drives telltale request via IF-BCM-LIGHT-004 |
| P-TurnStateReport | IF-LIGHT-TURN-006 `TurnStateReport` (active side, hazard active, flash counter, failure flags) | SWC-LIGHT-DIAG, SWC-LIGHT-BEAM, Com | 20 ms (illustrative) | Used for diagnostics and state feedback |
| P-SafetyLampActive | IF-LIGHT-WELCOME-007 safety lamp bitmask (turn/hazard active) | SWC-LIGHT-WELCOME | 10 ms (illustrative) | Pre-empts welcome/animation |
| P-TurnStatusToDiag | Applied turn channels, flash phase and failure state | SWC-LIGHT-DIAG | 20 ms (illustrative) | Diagnostic gating |

## 3. Internal Behaviour and State Machine

The flasher phase is generated from a hardware timer (GPT) in the 10 ms fast task (illustrative). The flash frequency is 90 +/- 30 flashes/min (1.5 +/- 0.5 Hz) as applied for direction indicators under UN R48/UN R148 ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE addenda R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25); duty cycle 50 % +/- 10 % (illustrative). Demand is debounced for 20 ms (illustrative) and command renewal is supervised with a 100 ms timeout (illustrative).

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> TurnLeft: valid left turn request
    Idle --> TurnRight: valid right turn request
    Idle --> Hazard: hazard request or local hazard switch
    TurnLeft --> TurnRight: opposite turn request
    TurnRight --> TurnLeft: opposite turn request
    TurnLeft --> Hazard: hazard request has priority
    TurnRight --> Hazard: hazard request has priority
    TurnLeft --> Idle: turn request off or timeout
    TurnRight --> Idle: turn request off or timeout
    Hazard --> TurnLeft: hazard off and left turn request active
    Hazard --> TurnRight: hazard off and right turn request active
    Hazard --> Idle: hazard off or ignition off
    TurnLeft --> Degraded: lamp failure confirmed on active side
    TurnRight --> Degraded: lamp failure confirmed on active side
    Hazard --> Degraded: lamp failure confirmed on any side
    Degraded --> TurnLeft: failure cleared and left turn active
    Degraded --> TurnRight: failure cleared and right turn active
    Degraded --> Hazard: failure cleared and hazard active
    Degraded --> Idle: request off or hazard off
    note right of Hazard: Both sides flash in phase with hazard priority
    note right of Degraded: Remaining lamps keep normal flash rate and fast-flash telltale requested
```

**Behaviour rules**

- **Turn request:** On a valid LEFT or RIGHT request while Idle, the requested side starts flashing within 100 ms (illustrative) of the accepted request; front and rear lamps on that side are gated in phase. An opposite request switches the active side at the next phase boundary without a short or long flash (the phase counter continues, illustrative).
- **Hazard priority:** Hazard activates both sides in phase and has priority over a turn request. It operates with ignition OFF while supply stays above the 6.5 V keep-alive threshold (illustrative, `REQ-BODY-EXT-032`) and wakes the ECU via the LIN sub-bus request (baseline), a CAN FD hazard request (variant) or the local hazard switch where fitted. When hazard is switched off, the SWC reverts to the current valid turn request if one exists, otherwise to Idle. Hazard is not cleared by CAN FD timeout; it ends on an explicit hazard-off command, local switch release/off (where the switch is the source) or power-down (illustrative).
- **Synchronicity:** Left and right sides, and front and rear lamps on a side, share one phase accumulator so that phase deviation is <= 20 ms (illustrative). During hazard both sides are in phase.
- **Lamp failure handling:** When DIAG confirms an open/short fault on a turn indicator channel, the remaining functional lamps on the active side (and on both sides in hazard) continue flashing at the normal frequency; the SWC enters `Degraded` for that demand and asserts the fast-flash telltale request within 200 ms (illustrative) of the confirmed fault. The lamp flash frequency itself remains within the permitted range; the telltale fast-flash is a driver-warning convention rendered by the cluster. If all lamps on the active side have failed, the SWC still reports the active request and the failure; the cluster shows the fast-flash/no-flash telltale as configured.
- **Command supervision:** A BCM turn/hazard request is validated for integrity (CAN FD E2E; LIN frame identifier/checksum and plausibility in the baseline), timeout and range. A timeout or invalid request clears a turn-only demand after the 100 ms internal timeout (illustrative; the BCM lamp-feedback timeout is 1 s in IF-BCM-LIGHT-002) and reports the fault to DIAG. An active hazard request is held (fail-safe) until hazard-off, ignition-off or power-down; the communication fault is recorded.
- **Degraded drive on driver-link loss:** If the serial link to the LED driver fails, the CDD/hardware path keeps the active turn indicator lamps flashing using the hardware flash/limp-home path where configured; the flash rate falls back to the hardware timer tolerance (illustrative) and the state is reported as DEGRADED. If no hardware path exists for a channel, that channel is switched off and the failure is reported.
- **Supply and sleep:** Flash timing stays within the permitted range across 9-16 V (ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) and the specified temperature range. Below the low-voltage cutoff (illustrative 6 V) outputs switch off and resume cleanly with the active request after recovery with hysteresis. On sleep entry the current flash cycle is completed (or the output is terminated at the phase boundary) and the lamps are switched off; wake does not replay an old turn request without a fresh valid command.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant BCM as BCM
    participant COM as LIN / CAN FD / Com
    participant TURN as SWC-LIGHT-TURN
    participant CDD as Lighting Control CDD
    participant LAMPS as Front and Rear Turn Lamps
    participant DIAG as SWC-LIGHT-DIAG
    participant CLU as Cluster via BCM
    BCM->>COM: BcmTurnHazardReq LEFT with E2E protection
    COM->>TURN: Validated turn request
    TURN->>TURN: Debounce, E2E and priority check, start phase accumulator
    TURN->>CDD: TurnLampChCtrl left side, flash gate on at pulse start
    CDD->>LAMPS: PWM current front left and rear left in phase
    LAMPS-->>CDD: Current feedback within window
    CDD-->>TURN: Feedback and flash count
    TURN->>CLU: TurnTelltaleReq left normal flash
    TURN->>DIAG: Turn state and active channels
    DIAG->>DIAG: Monitor lamp current for open and short
    DIAG-->>TURN: LampFailureInd left rear open confirmed
    TURN->>CDD: Continue left front at normal flash rate
    TURN->>CLU: TurnTelltaleReq left fast flash and lamp-out flag
    Note over TURN,CDD: On hazard request both sides are gated in phase and hazard has priority
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-LIGHT-TURN-001 | BCM left/right turn request | Validate request -> start phasing -> gate front/rear lamps on requested side -> report telltale | Requested indicators flash at the permitted frequency; telltale normal flash |
| UC-LIGHT-TURN-002 | Hazard request or local hazard switch | Hazard takes priority -> both sides in phase -> operate with ignition off if supply allows | Both sides flash synchronously; hazard remains until switched off or power-down |
| UC-LIGHT-TURN-003 | DIAG confirms turn lamp open/short | Keep remaining lamps flashing at normal rate -> assert fast-flash telltale request -> notify DIAG/BCM | Degraded indication continues; driver warned; DTC stored by DIAG |
| UC-LIGHT-TURN-004 | Command timeout/invalid or driver link loss | Apply timeout rules -> keep or clear demand -> use hardware flash/limp-home path -> report degraded | Defined turn/hazard state preserved; fault flagged; recovery on valid command |

### UC-LIGHT-TURN-001: Execute turn indicator

- **Actor(s):** Driver via BCM (primary), SWC-LIGHT-DIAG, CDD, instrument cluster (telltale).
- **Goal:** Flash the left or right turn indicators at the permitted frequency with a matching telltale.
- **Preconditions:** ECU awake and initialised; communication established; turn channels healthy; no hazard active.
- **Trigger:** Valid `BcmTurnHazardReq` with turn LEFT or RIGHT.
- **Main Success Scenario:**
  1. TURN receives the E2E-protected request, verifies counter/CRC/range and debounces the request.
  2. If Idle, TURN starts the phase accumulator and requests the left or right channel set from the CDD at the first phase boundary (first flash within 100 ms, illustrative).
  3. The CDD gates the front and rear lamps of the requested side in phase; DIAG monitors lamp current.
  4. TURN publishes the telltale request (normal flash) and turn state.
  5. On a turn OFF request or timeout, the active side stops at the phase boundary and the telltale request is cleared.
- **Alternative Scenarios:**
  - **A1 - Direction change (left to right while flashing):** the active side changes at the next phase boundary; no flash shorter than 200 ms (illustrative).
  - **A2 - Hazard requested while turn active:** hazard takes priority; both sides flash in phase; when hazard ends the SWC reverts to the remaining valid turn request.
  - **A3 - Derating active:** channel setpoint is reduced per the DIAG ceiling while flash timing is unchanged.
- **Fault Scenarios:**
  - **F1 - Request timeout (LIN/CAN) or invalid turn request:** turn demand is cleared after 100 ms (illustrative); DTC stored; lamps off; next valid request resumes.
  - **F2 - Lamp open/short on the active side:** remaining lamps continue at normal rate; Degraded state; fast-flash telltale request; DTC stored.
  - **F3 - LED driver serial link lost:** active lamps continue through the hardware flash/limp-home path if available; otherwise off; DEGRADED reported; DTC stored.
- **Postconditions:**
  - Success: requested side flashes at the permitted frequency and duty; telltale normal flash.
  - Failure / degraded: defined fallback/flash behavior, fault flagged, recovery on valid command and healthy channel.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-006 | SCN-LIGHT-TURN-001 | HIL-LIGHT-TURN-001, BENCH-LIGHT-TURN-001, UT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-008, REQ-LIGHT-TURN-009 | SCN-LIGHT-TURN-003, SCN-LIGHT-TURN-004, SCN-LIGHT-TURN-005 | HIL-LIGHT-TURN-003, HIL-LIGHT-TURN-004, BENCH-LIGHT-TURN-001 |

### UC-LIGHT-TURN-002: Hazard priority and synchronicity

- **Actor(s):** Driver via BCM or local hazard switch (primary), CDD, cluster.
- **Goal:** Flash both sides synchronously with hazard priority, including with ignition OFF.
- **Preconditions:** Hazard request available; battery voltage above the low-voltage cutoff; turn request may or may not be active.
- **Trigger:** Hazard ON from the BCM or the local hazard switch.
- **Main Success Scenario:**
  1. TURN debounces the request (20 ms, illustrative), accepts hazard and selects Hazard state.
  2. TURN requests both sides from the CDD through a single shared phase accumulator; front and rear lamps on both sides are in phase (deviation <= 20 ms, illustrative).
  3. TURN reports hazard active, both telltales active and state to DIAG/BCM; with ignition OFF the ECU stays awake while hazard is active (illustrative, supply permitting).
  4. On hazard OFF, TURN returns to the current valid turn request if present, otherwise Idle; the transition occurs at a phase boundary without an extra long or short flash.
- **Alternative Scenarios:**
  - **A1 - Hazard on while turn active:** transition at the next phase boundary; no visible glitch.
  - **A2 - Hazard active with ignition OFF:** hazard continues; welcome/goodbye functions are pre-empted.
- **Fault Scenarios:**
  - **F1 - Request timeout (LIN/CAN) during hazard:** hazard continues (fail-safe); communication DTC stored; hazard can still be cancelled by the local switch or ignition OFF where configured.
  - **F2 - Lamp failure on one side during hazard:** remaining lamps on both sides continue at normal rate; Degraded state; fast-flash telltale request.
- **Postconditions:**
  - Success: both sides flash in phase; hazard priority preserved; clean revert to turn or Idle.
  - Failure / degraded: hazard remains active where safe; failure indication raised; fault recorded.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-005, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-010 | SCN-LIGHT-TURN-002 | HIL-LIGHT-TURN-002, UT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-008 | SCN-LIGHT-TURN-004 | HIL-LIGHT-TURN-004, IT-LIGHT-TURN-001 |

### UC-LIGHT-TURN-003: Report turn lamp failure and request fast-flash telltale

- **Actor(s):** SWC-LIGHT-DIAG (primary source of fault confirmation), BCM/cluster (telltale), driver (beneficiary).
- **Goal:** Keep a visible turn indication on the remaining lamps and warn the driver of the failed lamp.
- **Preconditions:** Turn or hazard active; DIAG monitoring the turn channels; one turn lamp fails open or short.
- **Trigger:** DIAG sends `LampFailureInd` with a confirmed open/short fault on an active turn channel.
- **Main Success Scenario:**
  1. DIAG confirms the lamp fault after its debounce and reports the channel and fault class.
  2. TURN excludes the failed channel from the active flash set and keeps the remaining functional lamps flashing at the normal permitted frequency.
  3. TURN enters Degraded for the active demand and sends a fast-flash telltale request with the lamp-out flag within 200 ms (illustrative) of confirmation.
  4. DIAG stores the DTC; the cluster renders the fast-flash telltale.
  5. After repair, DIAG reports the failure cleared; TURN returns to normal state on the active demand and the telltale request returns to normal.
- **Alternative Scenarios:**
  - **A1 - Failure during hazard:** remaining lamps on both sides continue; same telltale request.
  - **A2 - Multiple lamp failures on the same side:** remaining functional lamps continue; if none remain, TURN still reports the failure and active demand; cluster indicates failure as configured.
- **Fault Scenarios:**
  - **F1 - False failure indication from DIAG (transient):** Degraded only after DIAG confirmation; when cleared, normal state restored without a visible flash glitch.
  - **F2 - Degraded channel setpoint exceeds derating ceiling:** the CDD applies the ceiling; flash timing unchanged.
- **Postconditions:**
  - Success: remaining lamps flash at normal rate; fast-flash telltale request active; DTC stored; recovery on repair.
  - Failure / degraded: if no functional lamp remains, active request and failure are still reported; no unsafe lamp drive.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-006 | SCN-LIGHT-TURN-003 | HIL-LIGHT-TURN-003, IT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-009 | SCN-LIGHT-TURN-005 | BENCH-LIGHT-TURN-001 |

### UC-LIGHT-TURN-004: Degrade on command timeout or driver link loss

- **Actor(s):** BCM (receiver of status), SWC-LIGHT-DIAG, CDD, driver (beneficiary of remaining indicator function).
- **Goal:** Keep a defined turn/hazard state when BCM requests or the LED driver control path are lost, without sticking indicators on.
- **Preconditions:** Turn or hazard active; supply above the 6.5 V keep-alive threshold (illustrative); DIAG communication monitor active.
- **Trigger:** BCM turn/hazard requests time out or are invalid; separately, the LED driver serial link fails.
- **Main Success Scenario:**
  1. TURN detects the integrity error or 100 ms supervision timeout and notifies DIAG.
  2. For a turn-only demand, the turn demand is cleared at the phase boundary and the lamps stop; for hazard, hazard stays active fail-safe until hazard-off, ignition-off or power-down.
  3. On driver-link loss while a turn/hazard demand is active, the CDD/hardware path keeps the active indicators flashing through the hardware flash/limp-home path where configured; DEGRADED is reported.
  4. DIAG stores the communication/driver-link DTC; a failed channel without a hardware path is switched off and reported.
- **Alternative Scenarios:**
  - **A1 - Valid requests resume after timeout:** turn requires a fresh valid request (no automatic resume of a stale turn); hazard state is confirmed by the next valid request.
  - **A2 - Supply falls below the 6.5 V keep-alive threshold:** outputs switch off and resume the active demand after supply exceeds 9 V for 500 ms (illustrative) and, for turn, a fresh valid request.
- **Fault Scenarios:**
  - **F1 - Invalid frame with corrupted request during hazard:** rejected; hazard remains active fail-safe; DTC stored.
  - **F2 - Driver-link failure on one channel without hardwired path:** that channel is off, other channels continue, DEGRADED reported, DTC stored.
- **Postconditions:**
  - Success: defined turn/hazard state preserved within 100 ms fail-safe timing (illustrative, REQ-BODY-EXT-032); fault flagged; recovery requires valid request/driver link.
  - Failure / degraded: channel off and reported; hazard fail-safe preserved where supply allows.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-008, REQ-LIGHT-TURN-010 | SCN-LIGHT-TURN-004, SCN-LIGHT-TURN-005 | HIL-LIGHT-TURN-004, IT-LIGHT-TURN-001 |
| REQ-LIGHT-TURN-009 | SCN-LIGHT-TURN-005 | BENCH-LIGHT-TURN-001 |
## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-LIGHT-TURN-001 | Turn and hazard command execution | On a valid, integrity-protected left/right turn or hazard request (or a debounced local hazard switch input where fitted), SWC-LIGHT-TURN shall start the requested indicator lamps within 100 ms (illustrative) and report the active state to the BCM and SWC-LIGHT-DIAG. | Timely, reliable direction indication is a core safety and type-approval function. | B (illustrative; REQ-BODY-EXT-016) | REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-041; StR-BODY-EXT-002; UN R48 | Test: HIL test, bench test, vehicle test | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-002 | Draft |
| REQ-LIGHT-TURN-002 | Flashing frequency and duty | SWC-LIGHT-TURN shall flash direction indicators at 90 +/- 30 flashes/min (1.5 +/- 0.5 Hz) and a duty cycle of 50 % +/- 10 % (illustrative duty) across the operating supply and temperature range, with the flash period generated from a hardware timer. | UN R48/R148 require direction indicators to flash at a defined frequency; hardware-timed phasing avoids bus jitter. | B (illustrative; REQ-BODY-EXT-016) | REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-041; UN R48; UN R148 (UNECE addenda R141-R160); StR-BODY-EXT-002 | Test: bench frequency measurement over voltage and temperature, HIL timing capture | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-005 | Draft |
| REQ-LIGHT-TURN-003 | Lamp failure handling | When SWC-LIGHT-DIAG confirms an open or short fault on an active turn indicator lamp, SWC-LIGHT-TURN shall continue flashing the remaining functional lamps on the active side (or both sides in hazard) at the normal permitted flash frequency and shall enter the Degraded state; a short-circuited output shall remain disabled while unaffected lamps continue. | A single failed indicator lamp must not extinguish direction indication; failure must be indicated to the driver (UN R48 6.5.9). | B (illustrative; REQ-BODY-EXT-016) | REQ-BODY-EXT-016, REQ-BODY-EXT-033; StR-BODY-EXT-003, StR-BODY-EXT-005; UN R48; UN R148 | Test: HIL lamp-fault injection, bench test | SCN-LIGHT-TURN-003, SCN-LIGHT-TURN-002 | Draft |
| REQ-LIGHT-TURN-004 | Fast-flash telltale request | SWC-LIGHT-TURN shall send a telltale frequency-change request (fast-flash telltale selection where the vehicle configuration requires it, with an active turn/hazard indication and lamp-out flag) to the BCM/cluster within 200 ms (illustrative) of a confirmed turn indicator lamp failure, and shall return to the normal telltale request when the failure is cleared; the BCM drives the cluster telltale request in the LIN baseline. | The driver must be warned of a failed indicator lamp; UN R48 6.5.8 and UN R121 define the telltale context. | QM | REQ-BODY-EXT-016, REQ-BODY-EXT-022, REQ-BODY-EXT-030, REQ-BODY-EXT-042; REQ-BODY-SYS-028; StR-BODY-EXT-003; UN R121 (UNECE addenda R121-R140) | Test: HIL test, interface test | SCN-LIGHT-TURN-003, SCN-LIGHT-TURN-001 | Draft |
| REQ-LIGHT-TURN-005 | Hazard priority and ignition-off operation | SWC-LIGHT-TURN shall give hazard priority over any turn request, shall flash both sides in phase, shall operate hazard with ignition OFF while supply remains above the 6.5 V keep-alive threshold (illustrative), shall keep hazard available on bus loss, and shall revert to the current valid turn request when hazard ends. | Hazard warning must be available in emergencies, including with ignition off (UN R48 6.6.9). | QM (REQ-BODY-EXT-017, -041); A for fail-safe availability (REQ-BODY-EXT-032) | REQ-BODY-EXT-017, REQ-BODY-EXT-041, REQ-BODY-EXT-032; StR-BODY-EXT-002; UN R48 6.6.7, 6.6.8, 6.6.9 | Test: HIL test, vehicle test | SCN-LIGHT-TURN-002 | Draft |
| REQ-LIGHT-TURN-006 | Flasher synchronicity | SWC-LIGHT-TURN shall keep the left and right sides (during hazard) and the front and rear lamps on an active side in phase with a maximum phase deviation of 20 ms (illustrative), and shall change side or state at a phase boundary so that no flash is shorter than 200 ms (illustrative) during a turn/hazard transition. | Simultaneous, regular flashing is expected by other road users and avoids ambiguous signals. | B (illustrative) | REQ-BODY-EXT-016, REQ-BODY-EXT-017; StR-BODY-EXT-002; UN R48; engineering assumption | Test: HIL timing capture, bench oscilloscope test, unit test | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-002 | Draft |
| REQ-LIGHT-TURN-007 | Turn/hazard command supervision | SWC-LIGHT-TURN shall validate BCM turn/hazard requests for integrity (CAN FD E2E; LIN frame identifier/checksum and plausibility in the LIN baseline), timeout (100 ms, illustrative) and value range; on a turn-only timeout or invalid request it shall clear the turn demand and notify SWC-LIGHT-DIAG, while an active hazard demand shall be held fail-safe until hazard-off, ignition-off or power-down and the fail-safe state shall be reached within 100 ms (illustrative, REQ-BODY-EXT-032). | Prevents stuck indicators from corrupted/missing requests while keeping hazard available on bus loss. | A (illustrative; REQ-BODY-EXT-032) | REQ-BODY-EXT-027, REQ-BODY-EXT-032; REQ-BODY-SYS-020, REQ-BODY-SYS-021; engineering assumption | Test: HIL fault injection, unit test | SCN-LIGHT-TURN-004 | Draft |
| REQ-LIGHT-TURN-008 | Degraded drive on driver-link loss | On loss of the LED driver serial link, SWC-LIGHT-TURN shall report DEGRADED and the CDD/hardware path shall keep the active indicator flashing through the hardware flash/limp-home path where configured while supply remains above the 6.5 V keep-alive threshold; where no hardware path exists for a channel, that channel shall be switched off and the failure reported. | Turn indication must degrade predictably on control-path faults and never stick on. | A (illustrative; REQ-BODY-EXT-032, REQ-BODY-EXT-023) | REQ-BODY-EXT-023, REQ-BODY-EXT-032; REQ-BODY-SYS-027; vendor failsafe features (TI TPS92664-Q1, onsemi NCV7755) | Test: HIL fault injection, bench hardware-path test | SCN-LIGHT-TURN-004 | Draft |
| REQ-LIGHT-TURN-009 | Supply and temperature robustness of flasher timing | SWC-LIGHT-TURN shall maintain the flash frequency and first-flash timing across 9-16 V (ISO 16750-2:2023 code C), the cold-crank profile and the specified ambient temperature range; below the 6.5 V keep-alive threshold (illustrative, REQ-BODY-EXT-026/032) it shall switch outputs off and resume the active request cleanly after supply exceeds 9 V for 500 ms (illustrative). | Flasher visibility and timing must be robust to battery voltage and temperature extremes. | B (illustrative) | REQ-BODY-EXT-026; ISO 16750-2:2023; ISO 16750-4:2023; REQ-BODY-SYS-006, REQ-BODY-SYS-008 | Test: bench voltage/temperature sweep, climatic chamber test | SCN-LIGHT-TURN-005 | Draft |
| REQ-LIGHT-TURN-010 | Power-mode and sleep behaviour | SWC-LIGHT-TURN shall complete or cleanly terminate the active flash cycle on sleep entry before switching outputs off, shall keep the ECU awake while hazard is active with ignition OFF (illustrative), and shall not resume an old turn request without a fresh valid command after wake or reset. | Avoids truncated flashes, battery drain and unintended indicator activation after wake/reset. | B (illustrative; hazard continuity) | REQ-BODY-EXT-025, REQ-BODY-EXT-044; REQ-BODY-SYS-001, REQ-BODY-SYS-002, REQ-BODY-SYS-007 | Test: HIL power-mode test, vehicle sleep/wake test | SCN-LIGHT-TURN-002, SCN-LIGHT-TURN-005 | Draft |
### Scenarios

#### SCN-LIGHT-TURN-001: Normal turn indication

- **Scenario ID and Title:** SCN-LIGHT-TURN-001 - Normal turn indication.
- **Preconditions (Given):** Vehicle in RUN/READY, supply 13.5 V, ECU initialised, turn channels healthy, hazard off, communication established.
- **Trigger (When):** The BCM sends a valid left turn request, and later a turn-off request.
- **Expected Behavior (Then):** Left front and rear lamps start flashing within 100 ms (illustrative), at 90 +/- 30 flashes/min, in phase (deviation <= 20 ms, illustrative), with the left telltale request at normal flash; the state report is updated; on OFF the lamps stop at a phase boundary and the telltale request clears.
- **Fault Injection:** Duplicate/reordered turn request frame (E2E error) during flashing.
- **Recovery:** The invalid frame is rejected; the last valid demand continues without a visible flash glitch; the next valid frame is processed normally.
- **Linked Requirements:** REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-006; upstream REQ-BODY-EXT-011..045 (turn indicator requirements).

#### SCN-LIGHT-TURN-002: Hazard priority, synchronicity and ignition-off operation

- **Scenario ID and Title:** SCN-LIGHT-TURN-002 - Hazard priority, synchronicity and ignition-off operation.
- **Preconditions (Given):** Left turn active, ignition ON, supply 12.5 V.
- **Trigger (When):** Hazard is requested (BCM or local hazard switch); then ignition is switched OFF and later hazard is switched OFF.
- **Expected Behavior (Then):** Hazard takes priority at the next phase boundary; both sides flash in phase (deviation <= 20 ms, illustrative) with no flash shorter than 200 ms (illustrative); hazard continues with ignition OFF; when hazard is switched off the SWC reverts to the active turn request if present, otherwise Idle.
- **Fault Injection:** Request timeout (LIN/CAN) while hazard is active; one turn lamp fails open during hazard.
- **Recovery:** Hazard continues on timeout (fail-safe) while the communication DTC is stored and can still be cancelled by the local switch or ignition OFF where configured; on lamp failure the remaining lamps keep flashing at the normal rate and the fast-flash telltale request is raised; clearing the failure restores the normal telltale.
- **Linked Requirements:** REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-005, REQ-LIGHT-TURN-006, REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-010.

#### SCN-LIGHT-TURN-003: Turn lamp failure and fast-flash telltale request

- **Scenario ID and Title:** SCN-LIGHT-TURN-003 - Turn lamp failure and fast-flash telltale request.
- **Preconditions (Given):** Left turn active, all turn lamps initially healthy, DIAG monitoring active, supply 13.5 V.
- **Trigger (When):** The left rear turn indicator LED string fails open while flashing (fault injected in the lamp circuit).
- **Expected Behavior (Then):** DIAG confirms the open circuit after debounce and reports it; TURN keeps the left front lamp flashing at the normal permitted frequency, enters Degraded, and sends the fast-flash telltale request with lamp-out flag within 200 ms (illustrative) of confirmation; DIAG stores the open-circuit DTC.
- **Fault Injection:** Left rear turn lamp open circuit; later a short-to-ground on the same channel.
- **Recovery:** After repair, DIAG reports the failure cleared (or it heals per Dem configuration), TURN returns to normal telltale request on the active demand; the shorted channel remains off until a fresh request and fault clearance.
- **Linked Requirements:** REQ-LIGHT-TURN-003, REQ-LIGHT-TURN-004, REQ-LIGHT-TURN-006; upstream StR-BODY-EXT-003, StR-BODY-EXT-005.

#### SCN-LIGHT-TURN-004: Request timeout and LED driver link failure

- **Scenario ID and Title:** SCN-LIGHT-TURN-004 - Request timeout and LED driver link failure.
- **Preconditions (Given):** Left turn active (separate run: hazard active), supply 13.5 V, DIAG communication monitor active.
- **Trigger (When):** BCM turn/hazard frames stop arriving; separately, the serial link to the LED driver fails while a turn request is active.
- **Expected Behavior (Then):** For a turn-only demand, the turn demand is cleared after the 100 ms timeout (illustrative) and the lamps stop; for hazard, hazard remains active fail-safe until hazard-off, ignition-off or power-down; the communication DTC is stored. On driver link loss, the active indicator continues flashing through the hardware flash/limp-home path where configured, DEGRADED is reported, and the driver-link DTC is stored.
- **Fault Injection:** LIN/CAN request frames silent; corrupted hazard request frame; SPI/UART link to the LED driver forced open; hardware flash/limp-home path unavailable on one channel.
- **Recovery:** Valid frames after bus recovery restore normal control (turn requires a fresh request; hazard state confirmed); after the driver link recovers and a fresh request is present, normal control resumes; a channel without a hardware path stays off and is reported.
- **Linked Requirements:** REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-008, REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-010; upstream REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-SYS-027.

#### SCN-LIGHT-TURN-005: Low supply, cold crank and sleep transition

- **Scenario ID and Title:** SCN-LIGHT-TURN-005 - Low supply, cold crank and sleep transition.
- **Preconditions (Given):** Hazard active (separate run: turn active), supply 12.5 V, vehicle temperature at the low and high ends of the specified range.
- **Trigger (When):** Supply falls to 9 V, then follows a cold-crank dip below the 6.5 V keep-alive threshold (illustrative), then recovers; separately, the vehicle enters sleep while a turn request is active.
- **Expected Behavior (Then):** Across 9-16 V and the temperature range the flash frequency stays within 90 +/- 30 flashes/min and the first-flash timing stays within 100 ms (illustrative); below the cutoff outputs switch off cleanly; after recovery with hysteresis the active request resumes with timing in tolerance; on sleep entry the active flash cycle is completed or cleanly terminated, outputs switch off, and wake does not replay the old turn request.
- **Fault Injection:** Supply dip below 6.5 V during a flash on-phase; supply recovery without a new command after sleep.
- **Recovery:** Outputs switch off below the 6.5 V threshold and resume cleanly after supply exceeds 9 V for 500 ms (illustrative) with the still-active demand (hazard continues); after wake a fresh valid command is required for turn.
- **Linked Requirements:** REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-009, REQ-LIGHT-TURN-010; upstream REQ-BODY-SYS-006, REQ-BODY-SYS-008, REQ-BODY-SYS-002.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `turnDemand` | enum OFF/LEFT/RIGHT | Debounced turn request from the BCM |
| `hazardDemand` | bool | Hazard request (BCM or local switch) |
| `activeMode` | enum IDLE/LEFT/RIGHT/HAZARD/DEGRADED | Current flasher state |
| `degradedDemand` | enum LEFT/RIGHT/HAZARD | Demand retained while in Degraded |
| `phaseCounter`, `phasePeriod` | uint16 (ms) | Hardware-timer-based flasher phase |
| `phaseAccumulator` | uint16 (ms) | Shared phase for synchronicity |
| `lastValidCmdAge` | uint16 (ms) | Command supervision timer (100 ms, illustrative) |
| `lampFailureMask` | bitfield | Confirmed failed turn channels from DIAG |
| `telltaleReq` | struct | Left/right telltale state and normal/fast frequency request |
| `supplyState` | enum NORMAL/LOW/CUTOFF/OVER | Supply classification from DIAG |
| `flashGate` | bool | Current on/off phase output to CDD |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Invalid input range / unknown request | Value range check | Ignore request; keep last valid state | DIAG |
| E2E failure / sequence error | E2E check | Reject frame; keep last valid; count error | DIAG, BCM status |
| Turn command timeout | `lastValidCmdAge` > 100 ms (illustrative) | Clear turn demand; stop flashing at phase boundary | DIAG (communication DTC) |
| Hazard command timeout | `lastValidCmdAge` > 100 ms while hazard active | Hold hazard fail-safe until hazard-off/ignition-off/power-down | DIAG (communication DTC) |
| Lamp open/short confirmed | `LampFailureInd` from DIAG | Continue remaining lamps at normal rate; Degraded; fast-flash telltale request | BCM/cluster, DIAG |
| LED driver serial link lost | CDD/driver status | Hardware flash/limp-home path if available; otherwise channel off; DEGRADED | DIAG, BCM |
| Supply below cutoff / above limit | `SupplyVoltageMeas`/DIAG status | Outputs off; resume active request with hysteresis after recovery | DIAG, BCM |
| Local hazard switch stuck/plausibility error | Debounce and state comparison with BCM | Treat as active hazard if plausibility supports it; report fault (illustrative) | DIAG |
| RAM/ROM/clock test failure | BSW self-test | Reset/safe state; outputs off/hardware path only | DEM after restart |

## 8. Scheduling and Resource Notes

- **Task mapping (illustrative):** flasher phase update and CDD gate control in the 10 ms fast task (`OsTask_LampFast`); request/state machine, telltale and status reporting in the 20 ms body task (`OsTask_Body`); DIAG failure handling in the 20 ms diagnostic task (`OsTask_Diag`).
- **WCET budget:** flasher update and channel gate computation <= 0.5 ms per 10 ms cycle (illustrative); body runnable for TURN <= 1.5 ms per 20 ms cycle.
- **Stack/heap:** static data only; no dynamic memory.
- **Reentrancy:** RTE runnables not reentrant; local hazard switch debounce runs in the body task; CDD access shared with BEAM/WELCOME through the priority arbiter and protected by exclusive areas.
- **Timer accuracy:** phase accumulator derived from GPT ticks; drift over one flash cycle kept below 5 ms (illustrative) to stay well inside the frequency tolerance.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-LIGHT-TURN-001` state machine, phase accumulator, priority, failure handling, timeout and telltale logic; MC/DC coverage for ASIL B code (ISO 26262-6) | All transitions/guards covered; no short/long flash on transitions; hazard priority; Degraded path retains demand |
| Integration | `IT-LIGHT-TURN-001` RTE/CDD gate and feedback, DIAG `LampFailureInd` and `FaultStatus` handling, Com E2E | Failure indications and gates propagate correctly; telltale requests match state |
| Bench | `BENCH-LIGHT-TURN-001` frequency/duty measurement across 9-16 V and temperature extremes, cold-crank profile, oscilloscope phase check across left/right/front/rear | Frequency 90 +/- 30 flashes/min; duty 50 % +/- 10 % (illustrative); phase deviation <= 20 ms; clean under-voltage cut-off and recovery |
| HIL | `HIL-LIGHT-TURN-001` normal turn timing; `HIL-LIGHT-TURN-002` hazard priority and ignition-off; `HIL-LIGHT-TURN-003` lamp failure and fast-flash telltale; `HIL-LIGHT-TURN-004` request timeout/invalid frame and driver-link loss | First flash <= 100 ms; hazard fail-safe on timeout; remaining lamps normal rate; fast-flash telltale request <= 200 ms after confirmation; DTCs in Dem |
| Vehicle | Turn/hazard observation, ignition-off hazard, telltale observation, sleep/wake | Flashes regular and synchronous; hazard works with ignition off; no phantom turn after wake; telltales match UN R121 expectations |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-016 (turn indicator flashing and failure detection, ASIL B), REQ-BODY-EXT-017 (hazard warning signal), REQ-BODY-EXT-041 (hazard and emergency stop signal) | REQ-LIGHT-TURN-001, REQ-LIGHT-TURN-002, REQ-LIGHT-TURN-005, REQ-LIGHT-TURN-006 | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-002; SCN-BODY-EXT-014, SCN-BODY-EXT-030 | HIL-LIGHT-TURN-001, HIL-LIGHT-TURN-002, BENCH-LIGHT-TURN-001 |
| REQ-BODY-EXT-016, REQ-BODY-EXT-033 (LED open/short detection); StR-BODY-EXT-003, StR-BODY-EXT-005 | REQ-LIGHT-TURN-003 | SCN-LIGHT-TURN-003; SCN-BODY-EXT-014, SCN-BODY-EXT-018 | HIL-LIGHT-TURN-003, IT-LIGHT-TURN-001 |
| REQ-BODY-EXT-016, REQ-BODY-EXT-022, REQ-BODY-EXT-030, REQ-BODY-EXT-042; REQ-BODY-SYS-028 (tell-tales) | REQ-LIGHT-TURN-004 | SCN-LIGHT-TURN-001, SCN-LIGHT-TURN-003; SCN-BODY-EXT-014 | HIL-LIGHT-TURN-003, IT-LIGHT-TURN-001 |
| REQ-BODY-EXT-027 (network-loss fail-safe), REQ-BODY-EXT-032 (lamp ECU fail-safe) | REQ-LIGHT-TURN-007, REQ-LIGHT-TURN-008 | SCN-LIGHT-TURN-004; SCN-BODY-EXT-019, SCN-BODY-EXT-024 | HIL-LIGHT-TURN-004, UT-LIGHT-TURN-001 |
| REQ-BODY-EXT-023 (lighting driver communication loss and limp-home), REQ-BODY-SYS-027 | REQ-LIGHT-TURN-008 | SCN-LIGHT-TURN-004; SCN-BODY-EXT-018 | HIL-LIGHT-TURN-004 |
| REQ-BODY-EXT-026 (low-voltage operation), ISO 16750-2/4 | REQ-LIGHT-TURN-009 | SCN-LIGHT-TURN-005; SCN-BODY-EXT-017, SCN-BODY-EXT-025 | BENCH-LIGHT-TURN-001 |
| REQ-BODY-EXT-025 (sleep/wake), REQ-BODY-EXT-044 (quiescent current and wake) | REQ-LIGHT-TURN-010 | SCN-LIGHT-TURN-002, SCN-LIGHT-TURN-005; SCN-BODY-EXT-020, SCN-BODY-EXT-026 | HIL-LIGHT-TURN-002, BENCH-LIGHT-TURN-001 |
| REQ-BODY-SYS-020, REQ-BODY-SYS-021 (timeout/invalid handling, E2E) | REQ-LIGHT-TURN-007 | SCN-LIGHT-TURN-004 | HIL-LIGHT-TURN-004, UT-LIGHT-TURN-001 |
## 11. References

All URLs accessed 2026-12-25.

- UN Regulation No. 48, installation of lighting and light-signalling devices: <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng>
- UNECE addenda Regulations 141-160 (UN R148, R149): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160>
- UNECE addenda Regulations 121-140 (UN R121 telltales): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140>
- ISO 16750-2:2023, Electrical loads: <https://www.iso.org/standard/76119.html>
- ISO 16750-4:2023, Climatic loads: <https://www.iso.org/standard/77580.html>
- ISO 26262-6:2018, Product development at the software level: <https://www.iso.org/standard/68388.html>
- TI TPS92664-Q1 16-channel LED matrix manager (vendor): <https://www.ti.com/product/TPS92664-Q1>
- onsemi NCV7755 octal high-side driver (vendor): <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf>
- Body requirements catalogue: [requirements-catalogue.md](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)
- Body traceability overview: [traceability.md](../../../book/02-domains/body/04-requirements/traceability.md)
- Exterior lighting function page: [exterior-lighting.md](../../../book/02-domains/body/03-functions/exterior-lighting.md)
- Exterior lighting deep dive: [exterior-lighting.md](../../../book/02-domains/body/deep-dives/exterior-lighting.md)
- Problem pattern PP-BODY-002: [PP-BODY-002-exterior-led-open-load-false-dtc.md](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)
