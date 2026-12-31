# SWC-LIGHT-WELCOME: Welcome, Goodbye and Courtesy Lighting Sequences

**SWC ID:** SWC-LIGHT-WELCOME  
**Runs on:** ECU-BODY-LIGHT ([README](../README.md), [architecture](../architecture.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-LIGHT-WELCOME runs the comfort lighting sequences of the smart LED lighting driver ECU: welcome lighting on unlock/approach, goodbye lighting on lock/ignition-off, coming-home and leaving-home lighting, fade sequences and LED matrix/segment animations (for example a sequential DRL or tail sweep). It coordinates exterior welcome lamps with the interior courtesy lighting by sending a courtesy request to the BCM/interior lighting function, and it enforces battery protection and safety-lamp precedence so that a comfort animation can never delay, dim or block low beam, position, turn, hazard or brake lighting.

**The SWC does not:** decide when unlocking, locking or approach is detected (BCM/access system sends the trigger); detect lamp faults (SWC-LIGHT-DIAG); drive safety lamps (SWC-LIGHT-BEAM); flash turn indicators or hazard (SWC-LIGHT-TURN); control interior lamps directly (the BCM owns the interior lamp request `IF-BCM-LIGHT-005` and the interior lighting function/zone controller executes it); or store animation data outside NvM.

**Upstream requirements.** Welcome, goodbye, coming-home and leaving-home requirements are `REQ-BODY-EXT-024` (welcome and goodbye exterior courtesy lighting), `REQ-BODY-EXT-039` (welcome lighting) and `REQ-BODY-EXT-040` (goodbye and follow-me-home lighting) in the [exterior lighting deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md), with the function-page block `REQ-BODY-EXT-011..030` on the [exterior lighting function page](../../../book/02-domains/body/03-functions/exterior-lighting.md). Interior lighting coordination refers to the [interior lighting function page](../../../book/02-domains/body/03-functions/interior-lighting.md) (`REQ-BODY-INT-001..010`). The body requirements catalogue and body traceability overview list these blocks: [requirements-catalogue.md](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [traceability.md](../../../book/02-domains/body/04-requirements/traceability.md). Lighting installation rules are in UN R48 ([UN R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-BcmWelcomeTrigger | IF-LIGHT-WELCOME-001 `BcmWelcomeTrigger` (WELCOME, GOODBYE, COMING_HOME, LEAVING_HOME, CANCEL; trigger source) | BCM via Com/RTE (LIN baseline via IF-BCM-LIGHT-001; CAN FD variant) | Event | Duplicate triggers ignored while the same sequence is active; source recorded for NvM counters; durations follow the BCM request (illustrative welcome 30 s, goodbye 10 s per SWC-BCM-LIGHT) |
| P-BcmPowerBatteryStatus | IF-LIGHT-WELCOME-002 `BcmPowerBatteryStatus` (power mode, energy-saving flag, speed-zero flag, supply voltage) | BCM via Com/RTE | 100 ms (illustrative) | Missing status inhibits welcome/goodbye sequences; LIN baseline: derived from BCM power mode and IF-BCM-LIGHT-001 requests |
| P-WelcomeSeqStatus | IF-LIGHT-WELCOME-004 `WelcomeSeqStatus` (step applied, animation done, channel fault) | CDD/BEAM via RTE | 20 ms (illustrative) | Advances the sequence state machine |
| P-SafetyLampActive | IF-LIGHT-WELCOME-007 `SafetyLampActive` (bitmask: low beam, position, turn, hazard, brake active) | SWC-LIGHT-BEAM, SWC-LIGHT-TURN, SWC-LIGHT-DIAG | 10 ms (illustrative) | Any active bit forces yield within 50 ms (illustrative) |
| P-FaultStatus | IF-LIGHT-DIAG-005 `FaultStatusBroadcast` (channel faults, supply state, degraded mode) | SWC-LIGHT-DIAG | 20 ms (illustrative) | Faulted welcome channels are skipped or the sequence is cancelled |
| P-DeratingCmd | IF-LIGHT-DIAG-006 `DeratingCmd` (max current/duty factor) | SWC-LIGHT-DIAG | 20 ms (illustrative) | Non-critical channels are derated first |
| P-AnimTableNvM | IF-LIGHT-WELCOME-006 `AnimTableNvM` (sequence table, durations, brightness limits, CRC) | NvM via RTE | Startup and on coding change | CRC check; invalid -> default fade only + DTC |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-WelcomeSeqCtrl | IF-LIGHT-WELCOME-003 `WelcomeSeqCtrl` (sequence ID, step, channel brightness request, fade target, cancel flag) | SWC-LIGHT-BEAM / Lighting Control CDD | 20 ms (illustrative) | Request only; BEAM/CDD enforce safety priority, derating and current budget; safe default = cancel/no request |
| P-InteriorCourtesyReq | IF-LIGHT-WELCOME-005 `InteriorCourtesyReq` (on/off, fade time, duration, zone mask) | Com/BCM -> interior lighting function | Event + 100 ms cyclic (illustrative) | Non-critical; exterior sequence continues if no acknowledgment; in the body baseline the BCM owns the interior request (IF-BCM-LIGHT-005) based on this coordination request |
| P-WelcomeActive | Welcome/goodbye sequence active flag and current sequence ID | SWC-LIGHT-DIAG, Com/BCM | 20 ms (illustrative) | Used for monitor gating and status |
| P-WelcomeTelltaleInfo | Optional comfort status/notification request (OEM menu display, not a telltale) | Com/BCM | Event | Not a safety telltale; cluster rendering optional |

## 3. Internal Behaviour and State Machine

WELCOME sequences run in the 20 ms body task (illustrative) and request channel fades/animations from BEAM/CDD in steps. Sequence durations, brightness and animation tables are read from CRC-protected NvM. A sequence never owns a channel exclusively: the CDD priority arbiter switches a channel to a safety request immediately, and WELCOME receives `SafetyLampActive` and `WelcomeSeqStatus` to yield.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Welcome: valid welcome trigger while parked
    Welcome --> Animation: fade-in complete and animation configured
    Welcome --> Hold: fade-in complete and no animation
    Animation --> Hold: animation complete
    Hold --> Goodbye: goodbye trigger
    Hold --> Idle: sequence timer expired
    Welcome --> Yield: safety lamp request active
    Animation --> Yield: safety lamp request active
    Hold --> Yield: safety lamp request active
    Goodbye --> Idle: fade-out complete
    Goodbye --> Yield: safety lamp request active
    Yield --> Idle: safety lamp request ended
    Idle --> Inhibited: low battery or vehicle moving or status missing
    Inhibited --> Idle: inhibit condition cleared
    note right of Hold: Coming-home and leaving-home duration timers active
    note right of Yield: Welcome output cancelled within 50 ms and not resumed automatically
```

**Behaviour rules**

- **Welcome:** A valid welcome trigger (unlock/approach, source according to OEM configuration) while the vehicle is parked, ignition OFF/ACC and the battery guard permits starts the configured sequence within 200 ms (illustrative) of the trigger. The default sequence fades in the configured exterior welcome lamps (for example DRL/position/tail/puddle) over 800 ms (illustrative) and optionally runs a matrix/segment animation within the first 3 s (illustrative); the lamps then hold for the BCM-requested welcome duration (illustrative default 30 s, aligned with [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md)) before fading out.
- **Coming-home / leaving-home:** Coming-home keeps low beam (where configured), position/tail and courtesy lamps on for the configured duration (illustrative default 30 s, configurable) after the trigger following ignition OFF, then fades out. Leaving-home activates the same exterior lighting set when the vehicle is unlocked/approached in darkness (trigger from the BCM) and ends at ignition ON, cancel or duration timeout. Both use the `Hold` state with the configured duration timer.
- **Goodbye:** On a valid goodbye trigger (lock or driver door close with ignition OFF, per OEM configuration) the configured goodbye animation/fade-out runs for the requested goodbye duration (illustrative up to 30 s per REQ-BODY-EXT-040; the BCM baseline [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md) requests 10 s; final fade default 800 ms) and all welcome-controlled lamps are extinguished; the SWC returns to Idle and reports completion. A safety lamp request, power mode RUN, lock or timer expiry ends goodbye immediately.
- **Animations and current budget:** Sequence tables define per-step channel brightness, step duration and optional matrix segment pattern. WELCOME scales the requested brightness down when the step would exceed the per-channel limit or the configured total welcome current budget (illustrative 3 A at 12 V); it never raises current above the BEAM/CDD limits. Animation frames are sent as step requests at 20 ms or slower (illustrative), synchronised by the step timer; no dynamic memory is allocated.
- **Safety precedence:** `SafetyLampActive` from BEAM/TURN/DIAG is checked every 10 ms (illustrative). On any active safety lamp request (low beam, position, turn, hazard, brake), WELCOME cancels its request to BEAM/CDD within 50 ms (illustrative), enters `Yield`, and does not resume the interrupted sequence until a new trigger. It never writes channel setpoints directly, so it cannot override the safety request in the CDD arbiter.
- **Battery and power-mode protection:** Welcome/goodbye/coming-home sequences are inhibited or aborted when the supply voltage is below the battery-guard threshold (illustrative 11.5 V), when the BCM reports an energy-saving/low-battery mode, when vehicle speed exceeds 5 km/h (illustrative, REQ-BODY-EXT-039/040), or when power mode is RUN/READY (except leaving-home conditions defined by the OEM), and when `BcmPowerBatteryStatus` is missing. Continuous sequence on-time is limited to 300 s per sequence (illustrative) to protect the battery.
- **Interior courtesy coordination:** WELCOME sends `InteriorCourtesyReq` (on/off, fade time, duration, zone mask) with the welcome/coming-home/goodbye sequence and sends OFF at sequence end or cancellation. The exterior sequence does not depend on the interior lighting acknowledgment; a missing interior response is logged as an information event, not a sequence abort.
- **Power loss / reset:** If the ECU enters sleep or is reset mid-sequence, the request is cancelled and outputs are faded out/off within 200 ms (illustrative) using available energy; after wake the sequence does not replay without a fresh trigger.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant BCM as BCM
    participant COM as LIN / CAN FD / Com
    participant WEL as SWC-LIGHT-WELCOME
    participant BEAM as SWC-LIGHT-BEAM and CDD
    participant LAMPS as Welcome Lamps and Matrix Segments
    participant INT as Interior Lighting via BCM
    participant DIAG as SWC-LIGHT-DIAG
    BCM->>COM: BcmWelcomeTrigger WELCOME on unlock
    COM->>WEL: Validated trigger and parked status
    WEL->>WEL: Check battery guard and NvM sequence table
    WEL->>BEAM: WelcomeSeqCtrl step 1 fade-in brightness
    BEAM->>LAMPS: Soft-start and fade welcome channels
    LAMPS-->>BEAM: Current feedback within budget
    BEAM-->>WEL: WelcomeSeqStatus step applied
    WEL->>INT: InteriorCourtesyReq on with fade and duration
    WEL->>BEAM: WelcomeSeqCtrl step 2 animation frames
    BEAM->>LAMPS: Matrix and segment PWM step updates
    WEL->>WEL: Sequence timer and safety request check
    WEL->>INT: InteriorCourtesyReq off at sequence end
    WEL->>DIAG: WelcomeActive cleared and sequence result
    Note over WEL,BEAM: A safety lamp request cancels welcome within 50 ms and is never blocked
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-LIGHT-WELCOME-001 | Unlock/approach welcome trigger while parked | Check inhibit and battery -> fade in welcome lamps -> run animation -> hold -> fade out -> report | Welcome sequence complete; interior courtesy on/off requested; no safety interference |
| UC-LIGHT-WELCOME-002 | Coming-home or leaving-home trigger | Confirm darkness/power conditions -> turn on configured exterior and courtesy lamps -> hold for duration -> fade out or end at ignition ON | Timed lighting active then off; safety lamp overrides immediately |
| UC-LIGHT-WELCOME-003 | Goodbye trigger, safety request during sequence, or low battery/sleep | Run goodbye fade; or yield within 50 ms to safety request; or abort on low battery/sleep and require fresh trigger | Lamps off or safety lighting unaffected; no replay; fault/status reported |

### UC-LIGHT-WELCOME-001: Execute welcome sequence on unlock

- **Actor(s):** Driver approaching/unlocking (primary), BCM, interior lighting, SWC-LIGHT-BEAM/CDD, SWC-LIGHT-DIAG.
- **Goal:** Greet the driver with a configured exterior welcome fade/animation and coordinated interior courtesy lighting.
- **Preconditions:** Vehicle parked, ignition OFF/ACC, supply above battery guard (illustrative 11.5 V), no safety lamp request active, NvM sequence configuration valid.
- **Trigger:** BCM sends `BcmWelcomeTrigger` WELCOME (unlock or approach source).
- **Main Success Scenario:**
  1. WELCOME validates the trigger, power mode, battery guard and NvM CRC.
  2. WELCOME requests step 1 from BEAM/CDD: fade in the configured welcome channels within 200 ms (illustrative) of the trigger.
  3. BEAM/CDD soft-start and fade the channels; WELCOME sends `InteriorCourtesyReq` ON with fade and duration.
  4. If configured, WELCOME sends animation step tables (matrix sweep/segment chase) within the per-channel and total current budget.
  5. After the welcome duration requested by the BCM (illustrative default 30 s; fade-in and animation complete in the first 3 s, illustrative) WELCOME sends fade-out, `InteriorCourtesyReq` OFF and reports idle.
- **Alternative Scenarios:**
  - **A1 - No animation configured:** step 1 fade-in completes and the sequence goes directly to Hold, then fades out at the timer.
  - **A2 - Derating active:** WELCOME scales the step brightness to the DIAG ceiling; critical lamp headroom is preserved.
  - **A3 - Interior courtesy does not acknowledge:** the exterior sequence completes normally; an information entry is stored (illustrative).
- **Fault Scenarios:**
  - **F1 - NvM sequence table CRC invalid:** WELCOME uses the documented default (simple courtesy fade or disabled, per configuration) and reports the configuration fault for DTC storage.
  - **F2 - Welcome channel open/short reported by DIAG:** the failed channel is skipped in the sequence; if too many channels have failed the sequence ends early and the fault is reported.
  - **F3 - Safety lamp request arrives during welcome:** WELCOME cancels its request within 50 ms (illustrative), enters Yield, and does not resume; safety lighting is unaffected.
- **Postconditions:**
  - Success: welcome lighting and optional animation complete, courtesy request turned off, idle reported.
  - Failure / degraded: default fade or early end; fault reported; no safety interference.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-007, REQ-LIGHT-WELCOME-008 | SCN-LIGHT-WELCOME-001 | HIL-LIGHT-WELCOME-001, BENCH-LIGHT-WELCOME-001, UT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-009 | SCN-LIGHT-WELCOME-004, SCN-LIGHT-WELCOME-005 | HIL-LIGHT-WELCOME-004, HIL-LIGHT-WELCOME-005 |

### UC-LIGHT-WELCOME-002: Execute coming-home or leaving-home lighting

- **Actor(s):** Driver (primary), BCM, interior lighting, BEAM/CDD, DIAG.
- **Goal:** Provide timed exterior and interior courtesy lighting after leaving the vehicle (coming-home) or before entering it in darkness (leaving-home).
- **Preconditions:** Coming-home armed by the BCM after ignition OFF; or vehicle parked/locked with leaving-home enabled; darkness condition satisfied (for leaving-home per OEM logic); battery above guard.
- **Trigger:** `BcmWelcomeTrigger` COMING_HOME after ignition OFF, or LEAVING_HOME on unlock/approach in darkness.
- **Main Success Scenario:**
  1. WELCOME confirms power mode, trigger source, darkness (where relevant) and battery guard.
  2. WELCOME requests the configured exterior lamp set from BEAM/CDD and `InteriorCourtesyReq` ON with the configured duration (illustrative default 30 s).
  3. WELCOME holds the timed state, re-checking safety requests, supply and power mode each cycle.
  4. At duration expiry, ignition ON, CANCEL or inhibit condition, WELCOME fades the lamps out and sends courtesy OFF.
- **Alternative Scenarios:**
  - **A1 - Ignition switched ON during coming-home:** sequence ends, lamps fade out, control returns to normal driving lighting (BEAM).
  - **A2 - Driver locks the vehicle during coming-home:** BCM sends CANCEL or GOODBYE; WELCOME follows the latest trigger and does not stack sequences.
- **Fault Scenarios:**
  - **F1 - Supply falls below battery guard during hold:** WELCOME fades out and ends the sequence; a low-voltage event is reported; no restart until voltage recovers and a new trigger occurs.
  - **F2 - Interior courtesy request times out / no response:** exterior sequence completes; no abort.
  - **F3 - Safety lamp request during hold:** WELCOME yields within 50 ms (illustrative); holds cancelled.
- **Postconditions:**
  - Success: timed exterior and courtesy lighting then off; state reported.
  - Failure / degraded: early fade-out on low battery/safety request; fault reported; fresh trigger required.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-WELCOME-002, REQ-LIGHT-WELCOME-007, REQ-LIGHT-WELCOME-005 | SCN-LIGHT-WELCOME-002, SCN-LIGHT-WELCOME-006 | HIL-LIGHT-WELCOME-002, IT-LIGHT-WELCOME-001 |
| REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-009 | SCN-LIGHT-WELCOME-005 | HIL-LIGHT-WELCOME-005 |

### UC-LIGHT-WELCOME-003: Goodbye sequence and yield to safety requests

- **Actor(s):** Driver locking/leaving vehicle, BCM, BEAM/TURN (safety lighting), DIAG.
- **Goal:** Play the goodbye fade/animation on lock and guarantee that safety lighting always wins.
- **Preconditions:** Vehicle parked, ignition OFF, welcome/goodbye enabled, no inhibit condition.
- **Trigger:** `BcmWelcomeTrigger` GOODBYE; separately, a safety lamp request (turn, hazard, low beam, position or brake) during any welcome/goodbye sequence.
- **Main Success Scenario:**
  1. On GOODBYE, WELCOME starts the configured goodbye fade/animation.
  2. The sequence completes and WELCOME extinguishes all welcome-controlled lamps, sends courtesy OFF and reports idle.
  3. If a safety lamp request becomes active during any sequence, WELCOME cancels its request within 50 ms (illustrative), enters Yield and sends courtesy OFF where configured.
  4. When the safety request ends, WELCOME stays Idle; only a fresh trigger restarts a sequence.
- **Alternative Scenarios:**
  - **A1 - GOODBYE received during an active welcome/coming-home:** WELCOME switches to Goodbye directly without stacking; the fade-out is smooth from the current brightness.
  - **A2 - CANCEL received:** sequence is cancelled, lamps fade out quickly (illustrative 150 ms), courtesy OFF.
- **Fault Scenarios:**
  - **F1 - Safety request and goodbye trigger arrive together:** safety request wins; goodbye is discarded and not replayed.
  - **F2 - Sleep entry during goodbye:** outputs fade out/off within 200 ms (illustrative) and the sequence is not replayed after wake.
- **Postconditions:**
  - Success: goodbye complete or safety lighting uninterrupted; welcome lamps off; no replay.
  - Failure / degraded: sequence aborted, fault/status reported; welcome never blocks safety lamps.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-WELCOME-003, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-009 | SCN-LIGHT-WELCOME-003, SCN-LIGHT-WELCOME-004 | HIL-LIGHT-WELCOME-003, HIL-LIGHT-WELCOME-004 |
| REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-008 | SCN-LIGHT-WELCOME-005, SCN-LIGHT-WELCOME-006 | HIL-LIGHT-WELCOME-005, UT-LIGHT-WELCOME-001 |

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-LIGHT-WELCOME-001 | Welcome sequence on unlock or approach | On a valid welcome trigger from the BCM while the vehicle is parked and the battery guard permits, SWC-LIGHT-WELCOME shall start the configured welcome fade/animation within 200 ms (illustrative), complete fade-in and animation within the first 3 s (illustrative), hold the welcome lamps for the requested duration (illustrative up to 30 s per REQ-BODY-EXT-039; BCM baseline requests 30 s), then fade the lamps out and report idle. | Comfort and brand experience; driver-friendly illumination before entering the vehicle. | QM | REQ-BODY-EXT-024, REQ-BODY-EXT-039; StR-BODY-EXT-002; UN R48 6.24.9 | Test: HIL test, bench test, vehicle test | SCN-LIGHT-WELCOME-001 | Draft |
| REQ-LIGHT-WELCOME-002 | Coming-home and leaving-home lighting | When the BCM requests coming-home lighting after ignition OFF or leaving-home lighting on unlock/approach in darkness, SWC-LIGHT-WELCOME shall activate the configured exterior lamp set (including low beam and position/tail where configured) and hold it for the configured duration (illustrative up to 30 s, default 30 s), fading out at expiry, on ignition ON, on cancel or on an inhibit condition, and shall coordinate interior courtesy lighting. | Timed path lighting after leaving or before entering the vehicle; visibility and comfort. | QM | REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040; UN R48 6.24.9.2 | Test: HIL test, timer test, vehicle test | SCN-LIGHT-WELCOME-002, SCN-LIGHT-WELCOME-006 | Draft |
| REQ-LIGHT-WELCOME-003 | Goodbye sequence on lock or ignition off | On a valid goodbye trigger (lock or driver door close with ignition OFF), SWC-LIGHT-WELCOME shall run the configured goodbye fade/animation for the requested duration (illustrative up to 30 s per REQ-BODY-EXT-040; the BCM baseline requests 10 s; final fade default 800 ms), extinguish all welcome-controlled lamps at completion or on power mode RUN, lock, timer expiry, vehicle speed above 5 km/h or a safety request, and report idle; a goodbye received during another sequence shall replace it without stacking. | Consistent farewell lighting and clean hand-off to sleep. | QM | REQ-BODY-EXT-024, REQ-BODY-EXT-040; StR-BODY-EXT-002 | Test: HIL test, bench test | SCN-LIGHT-WELCOME-003 | Draft |
| REQ-LIGHT-WELCOME-004 | Animation execution within current budget | SWC-LIGHT-WELCOME shall execute LED matrix/segment animations from a CRC-protected sequence table, shall respect per-channel current limits and the configured total welcome current budget (illustrative 3 A at 12 V) by scaling brightness down, and shall never request brightness above the limits applied by SWC-LIGHT-BEAM/CDD. | Attractive animations must not overload the LED drivers, harness or battery or overdrive lamps. | QM | REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040; StR-BODY-EXT-002; engineering assumption; LED/driver thermal budget | Test: bench current-budget measurement, HIL test | SCN-LIGHT-WELCOME-001 | Draft |
| REQ-LIGHT-WELCOME-005 | Safety lamp precedence | SWC-LIGHT-WELCOME shall cancel its lighting request within 50 ms (illustrative) when any safety lamp request becomes active (low beam, position, turn, hazard, brake), shall enter a Yield state without resuming the interrupted sequence automatically, and shall not block, dim or delay safety lighting under any condition. | Freedom from interference: comfort functions must not compromise safety-relevant lighting. | B (freedom-from-interference mechanism; illustrative) | REQ-BODY-EXT-032, REQ-BODY-EXT-039, REQ-BODY-EXT-040; REQ-BODY-SYS-020, REQ-BODY-SYS-027; StR-BODY-EXT-002, StR-BODY-EXT-004; ISO 26262-6 | Test: HIL fault injection, timing measurement, unit test | SCN-LIGHT-WELCOME-004, SCN-LIGHT-WELCOME-001 | Draft |
| REQ-LIGHT-WELCOME-006 | Battery and power-mode protection | SWC-LIGHT-WELCOME shall inhibit or abort welcome/goodbye/coming-home sequences when supply voltage is below the battery guard (illustrative 11.5 V), when the BCM reports energy-saving/low-battery mode, when vehicle speed exceeds 5 km/h (illustrative), when power mode is RUN/READY (except defined leaving-home conditions) or when power/battery status is missing, and shall limit continuous sequence on-time to 300 s (illustrative). | Protects the 12 V battery from drain and prevents comfort lighting while driving. | QM | REQ-BODY-EXT-024, REQ-BODY-EXT-026, REQ-BODY-EXT-039, REQ-BODY-EXT-040; REQ-BODY-SYS-002, REQ-BODY-SYS-005, REQ-BODY-SYS-006; engineering assumption | Test: HIL power-mode test, supply sweep, vehicle test | SCN-LIGHT-WELCOME-005 | Draft |
| REQ-LIGHT-WELCOME-007 | Interior courtesy coordination | SWC-LIGHT-WELCOME shall request interior courtesy lighting (on/off, fade time, duration, zone mask) from the BCM/interior lighting function in coordination with welcome, coming-home and goodbye sequences, and shall complete the exterior sequence even if the interior lighting request is not acknowledged. | Occupants expect coordinated exterior and interior welcome lighting; interior lighting availability must not block exterior comfort lighting. | QM | REQ-BODY-EXT-024, REQ-BODY-EXT-039; REQ-BODY-INT-001..010 (interior lighting) | Test: HIL integration test with BCM/interior lighting | SCN-LIGHT-WELCOME-002, SCN-LIGHT-WELCOME-006 | Draft |
| REQ-LIGHT-WELCOME-008 | Configuration integrity and NvM persistence | SWC-LIGHT-WELCOME shall read sequence enable flags, durations, brightness limits and animation tables from CRC-protected NvM, shall apply a documented safe default (simple fade or disabled, per configuration) when the CRC check fails, and shall report the configuration fault for DTC storage. | Invalid comfort configuration must not create unsafe lamp drive or block the ECU. | QM | REQ-BODY-SYS-029; REQ-BODY-EXT-045 | Test: integration test with corrupted NvM, HIL test, unit test | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-006 | Draft |
| REQ-LIGHT-WELCOME-009 | Abort on power loss, reset or sleep | If power mode changes to OFF/sleep or the ECU resets during a sequence, SWC-LIGHT-WELCOME shall cancel the sequence, fade outputs out or off within 200 ms (illustrative) using available energy, send interior courtesy OFF where still possible, and shall not replay the sequence after wake without a fresh trigger. | Avoids stuck-on comfort lamps, battery drain and surprise lighting after wake/reset. | QM | REQ-BODY-EXT-025, REQ-BODY-EXT-044; REQ-BODY-SYS-002, REQ-BODY-SYS-007 | Test: HIL sleep/wake and reset test, bench test | SCN-LIGHT-WELCOME-003, SCN-LIGHT-WELCOME-005 | Draft |
### Scenarios

#### SCN-LIGHT-WELCOME-001: Welcome on unlock with animation

- **Scenario ID and Title:** SCN-LIGHT-WELCOME-001 - Welcome on unlock with animation.
- **Preconditions (Given):** Vehicle parked, ignition OFF, supply 12.5 V, welcome enabled, valid animation table in NvM, no safety lamp request active, interior lighting available.
- **Trigger (When):** The BCM sends `BcmWelcomeTrigger` WELCOME on unlock.
- **Expected Behavior (Then):** Welcome lamps fade in within 200 ms (illustrative) of the trigger, the configured matrix/segment animation runs to completion within the first 3 s (illustrative), interior courtesy is requested on with the matching fade/duration, total welcome current stays within the configured budget, the lamps hold for the BCM-requested welcome duration (illustrative default 30 s), and at the end lamps fade out and courtesy is turned off.
- **Fault Injection:** NvM animation table CRC corruption; one welcome channel open circuit reported by DIAG.
- **Recovery:** With invalid CRC the SWC runs the documented default fade (or stays disabled per configuration) and reports the configuration fault; with one failed channel the sequence skips that channel and continues; after configuration repair and a fresh trigger the full sequence runs again.
- **Linked Requirements:** REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-004, REQ-LIGHT-WELCOME-007, REQ-LIGHT-WELCOME-008; upstream REQ-BODY-EXT-031..045.

#### SCN-LIGHT-WELCOME-002: Coming-home and leaving-home with interior courtesy

- **Scenario ID and Title:** SCN-LIGHT-WELCOME-002 - Coming-home and leaving-home with interior courtesy.
- **Preconditions (Given):** Coming-home armed by the BCM; vehicle parked in darkness; supply 12.5 V; leaving-home enabled for the second run.
- **Trigger (When):** `BcmWelcomeTrigger` COMING_HOME after ignition OFF, and later LEAVING_HOME on unlock/approach in darkness.
- **Expected Behavior (Then):** Configured exterior lamps (including low beam and position/tail where configured) and interior courtesy turn on, remain on for the configured duration (illustrative default 30 s), then fade out; ignition ON, CANCEL or a safety lamp request ends the sequence immediately with the lamps controlled by the safety function.
- **Fault Injection:** Supply falls below the battery guard during the hold; interior courtesy request not acknowledged.
- **Recovery:** Low supply ends the sequence with a fade-out and a reported low-voltage event; after voltage recovers a new trigger is required; missing interior acknowledgment does not abort the exterior sequence (information entry only).
- **Linked Requirements:** REQ-LIGHT-WELCOME-002, REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-007.

#### SCN-LIGHT-WELCOME-003: Goodbye fade on lock

- **Scenario ID and Title:** SCN-LIGHT-WELCOME-003 - Goodbye fade on lock.
- **Preconditions (Given):** Vehicle parked, ignition OFF, welcome/goodbye enabled, supply 12.5 V, no active safety request.
- **Trigger (When):** The BCM sends `BcmWelcomeTrigger` GOODBYE on lock; in a second run GOODBYE arrives during an active welcome sequence.
- **Expected Behavior (Then):** The configured goodbye fade/animation runs for the requested duration (illustrative up to 30 s per REQ-BODY-EXT-040; the BCM baseline requests 10 s; final fade 800 ms), all welcome-controlled lamps extinguish, interior courtesy OFF is sent and idle is reported; when GOODBYE replaces an active welcome the fade starts from the current brightness without stacking or a visible jump.
- **Fault Injection:** Sleep request and ECU reset during the goodbye sequence.
- **Recovery:** Sequence is cancelled, outputs fade out/off within 200 ms (illustrative); after wake the goodbye sequence is not replayed without a fresh trigger; the aborted sequence flag is reported.
- **Linked Requirements:** REQ-LIGHT-WELCOME-003, REQ-LIGHT-WELCOME-009.

#### SCN-LIGHT-WELCOME-004: Safety lamp request overrides welcome animation

- **Scenario ID and Title:** SCN-LIGHT-WELCOME-004 - Safety lamp request overrides welcome animation.
- **Preconditions (Given):** Welcome animation active (or coming-home hold active), supply 12.5 V, BEAM/TURN ready.
- **Trigger (When):** A turn indicator request, hazard request or low beam request becomes active from the BCM during the welcome sequence.
- **Expected Behavior (Then):** WELCOME cancels its request within 50 ms (illustrative), enters Yield and sends interior courtesy OFF where configured; the safety lamp function takes control of the required channels with no loss of safety lighting and no interruption from welcome; the welcome sequence does not resume after the safety request ends.
- **Fault Injection:** Simultaneous goodbye trigger and safety request; safety request while the CDD reports a welcome channel fault.
- **Recovery:** The safety request is served normally and ends per its own SWC; WELCOME stays Idle; a fresh welcome/goodbye trigger is required for the next sequence; the simultaneous goodbye is discarded and not replayed.
- **Linked Requirements:** REQ-LIGHT-WELCOME-005, REQ-LIGHT-WELCOME-003, REQ-LIGHT-WELCOME-001; upstream REQ-BODY-SYS-027.

#### SCN-LIGHT-WELCOME-005: Low battery or power-mode change aborts sequence

- **Scenario ID and Title:** SCN-LIGHT-WELCOME-005 - Low battery or power-mode change aborts sequence.
- **Preconditions (Given):** Coming-home or welcome sequence active, supply 12.5 V, vehicle parked.
- **Trigger (When):** Supply falls to 11.0 V (below the illustrative 11.5 V battery guard), or the BCM reports energy-saving mode, or vehicle speed exceeds 5 km/h (illustrative), or the ECU receives a sleep request while the sequence is active.
- **Expected Behavior (Then):** Sequence is inhibited/aborted, lamps fade out within the configured fade time (or 200 ms on sleep, illustrative), interior courtesy OFF is requested where possible, and the reason is reported; no sequence runs above 5 km/h (illustrative) or below the guard.
- **Fault Injection:** Supply dips below the guard then recovers to 12.5 V without a new trigger; vehicle speed rises above 5 km/h (illustrative) during a sequence; power mode changes to RUN/READY during leaving-home.
- **Recovery:** No automatic restart on voltage recovery or speed returning to zero; a fresh valid trigger is required; normal driving lighting is unaffected.
- **Linked Requirements:** REQ-LIGHT-WELCOME-006, REQ-LIGHT-WELCOME-009, REQ-LIGHT-WELCOME-002.

#### SCN-LIGHT-WELCOME-006: Invalid configuration and interior lighting unavailable

- **Scenario ID and Title:** SCN-LIGHT-WELCOME-006 - Invalid configuration and interior lighting unavailable.
- **Preconditions (Given):** Welcome/goodbye configured, vehicle parked, supply 12.5 V.
- **Trigger (When):** The NvM sequence table is corrupted (CRC mismatch) at startup, and in a second run the BCM/interior lighting does not acknowledge the courtesy request.
- **Expected Behavior (Then):** With an invalid table WELCOME applies the documented safe default (simple fade or disabled, per configuration) and reports a configuration fault for DTC storage; with interior lighting unavailable the exterior welcome/coming-home sequence completes and an information entry is recorded.
- **Fault Injection:** NvM CRC corruption; interior lighting communication timeout; BCM power/battery status message temporarily missing (inhibits sequence).
- **Recovery:** Re-coding restores the configured table on the next startup; interior lighting availability does not affect later sequences; when power/battery status returns, a fresh trigger starts the sequence normally.
- **Linked Requirements:** REQ-LIGHT-WELCOME-007, REQ-LIGHT-WELCOME-008, REQ-LIGHT-WELCOME-006; upstream REQ-BODY-SYS-029.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `seqState` | enum IDLE/WELCOME/ANIMATION/HOLD/GOODBYE/YIELD/INHIBITED | Sequence state |
| `seqId` | enum WELCOME/COMING_HOME/LEAVING_HOME/GOODBYE | Active sequence type |
| `seqTimer`, `stepTimer` | uint16 (ms) | Sequence duration, hold timer and animation step timer |
| `stepIndex`, `animTable[]` | uint8 / struct array | Current animation step and CRC-checked table |
| `brightnessReq[ch]` | uint8 (%) | Channel brightness request to BEAM/CDD |
| `totalCurrentBudget` | uint16 (mA) | Configured welcome current budget (illustrative 3 A) |
| `safetyLampMask` | bitfield | Active safety lamp requests from BEAM/TURN/DIAG |
| `inhibitReason` | bitfield | Low battery, energy saving, moving, power mode, status missing |
| `cfgValid`, `cfgCrc` | bool / uint32 | NvM configuration integrity |
| `courtesyAck`, `courtesyReqState` | bool / enum | Interior courtesy request state and acknowledgment |
| `seqAbortFlag` | bool | Sequence aborted by safety/sleep/reset; blocks automatic replay |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Trigger while not parked or inhibited | Power/speed/battery status check | Ignore trigger; stay Idle/Inhibited; record inhibit reason | BCM status (optional), DIAG |
| Duplicate trigger for active sequence | Sequence state/ID check | Ignore duplicate (idempotent), no restart of timers | Internal |
| Safety lamp request active | `SafetyLampActive` (10 ms) | Cancel welcome request within 50 ms; Yield; no auto-resume | BEAM/CDD, DIAG |
| Battery below guard / energy saving | `BcmPowerBatteryStatus`, DIAG supply state | Inhibit/abort sequence with fade-out; no automatic restart | DIAG, BCM |
| Vehicle moving / power mode RUN | Power/speed status | Inhibit/abort; comfort lighting off | DIAG |
| Config/animation table CRC error | Startup and on-change CRC check | Documented safe default (simple fade or disabled); do not write NvM | DIAG (configuration DTC) |
| Channel fault reported by DIAG | `FaultStatusBroadcast` | Skip failed channel; end sequence early if unusable | DIAG |
| Interior courtesy timeout | No acknowledgment/status within timeout (illustrative 500 ms) | Continue exterior sequence; record information event | DIAG (info event) |
| Sleep/reset mid-sequence | Power-mode change / startup state | Cancel, fade out/off within 200 ms (illustrative), set `seqAbortFlag`; no replay after wake | DIAG after restart |
| CDD rejects step (over budget or priority) | `WelcomeSeqStatus` / feedback | Scale down or skip step; never fight the CDD arbiter | DIAG (info) |

## 8. Scheduling and Resource Notes

- **Task mapping (illustrative):** sequence state machine, step timer and safety mask check in the 20 ms body task (`OsTask_Body`); safety cancel reaction is also enforced by the 10 ms fast task/CDD priority arbiter; NvM reads in the slow task/startup.
- **WCET budget:** WELCOME body runnable <= 2 ms per 20 ms cycle (illustrative); animation step table lookup and scaling <= 0.5 ms per step.
- **Stack/heap:** animation tables are static/const data in flash or NvM-loaded static arrays; no dynamic memory; table size bounded by the configured maximum step count (illustrative 64 steps per sequence).
- **Reentrancy:** RTE runnables not reentrant; CDD step requests are serialised through the RTE/CDD arbiter; `SafetyLampActive` is sampled in both the fast and body tasks with double-buffered data.
- **Timing coordination:** animation steps are aligned to the 20 ms task to avoid tearing; fade durations are multiples of the task period (illustrative 20 ms granularity).

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-LIGHT-WELCOME-001` sequence state machine, step timer, safety yield, battery/power inhibit, CRC fallback and budget scaling; MC/DC for safety-relevant yield/precedence code | All states/transitions covered; yield within one cycle; no restart without trigger; table CRC failure uses default |
| Integration | `IT-LIGHT-WELCOME-001` RTE/CDD step interface, BCM trigger and power status, interior courtesy request via Com, DIAG fault/derating inputs | Triggers, steps, courtesy messages and fault skips propagate correctly; missing acknowledgment does not block |
| Bench | `BENCH-LIGHT-WELCOME-001` current budget measurement during animation, fade timing and brightness scaling | Total current <= configured budget; per-channel limits respected; fade timing within tolerance |
| HIL | `HIL-LIGHT-WELCOME-001` welcome + animation; `HIL-LIGHT-WELCOME-002` coming-home/leaving-home and interior courtesy; `HIL-LIGHT-WELCOME-003` goodbye and replacement of active sequence; `HIL-LIGHT-WELCOME-004` safety override timing; `HIL-LIGHT-WELCOME-005` low battery/power-mode/sleep abort | Welcome start <= 200 ms; fade-in/animation <= 3 s and hold per BCM duration (illustrative 30 s welcome, 10 s goodbye); yield <= 50 ms with safety lamp unaffected; goodbye fade; no replay after abort/wake; DTC/status correct |
| Vehicle | Unlock/approach welcome, coming-home after ignition off, leaving-home in darkness, goodbye on lock, interior courtesy observation, battery guard behaviour | Observable behaviour matches OEM specification and UN R48 installation constraints; no interference with safety lighting |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-024 (welcome and goodbye courtesy lighting), REQ-BODY-EXT-039 (welcome lighting) | REQ-LIGHT-WELCOME-001, REQ-LIGHT-WELCOME-003 | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-003; SCN-BODY-EXT-020, SCN-BODY-EXT-029 | HIL-LIGHT-WELCOME-001, HIL-LIGHT-WELCOME-003 |
| REQ-BODY-EXT-039, REQ-BODY-EXT-040 (goodbye and follow-me-home) | REQ-LIGHT-WELCOME-002 | SCN-LIGHT-WELCOME-002; SCN-BODY-EXT-029 | HIL-LIGHT-WELCOME-002 |
| REQ-BODY-EXT-024, REQ-BODY-EXT-039, REQ-BODY-EXT-040; StR-BODY-EXT-002 | REQ-LIGHT-WELCOME-004 | SCN-LIGHT-WELCOME-001 | BENCH-LIGHT-WELCOME-001 |
| REQ-BODY-EXT-032 (fail-safe state), REQ-BODY-EXT-039/040 (cancel conditions), REQ-BODY-SYS-027 | REQ-LIGHT-WELCOME-005 | SCN-LIGHT-WELCOME-004; SCN-BODY-EXT-029 | HIL-LIGHT-WELCOME-004, UT-LIGHT-WELCOME-001 |
| REQ-BODY-EXT-024, REQ-BODY-EXT-026 (low-voltage operation), REQ-BODY-EXT-039/040 | REQ-LIGHT-WELCOME-006 | SCN-LIGHT-WELCOME-005; SCN-BODY-EXT-017, SCN-BODY-EXT-029 | HIL-LIGHT-WELCOME-005 |
| REQ-BODY-EXT-024, REQ-BODY-EXT-039; REQ-BODY-INT-001..010 (interior lighting) | REQ-LIGHT-WELCOME-007 | SCN-LIGHT-WELCOME-002, SCN-LIGHT-WELCOME-006; SCN-BODY-EXT-029 | HIL-LIGHT-WELCOME-002, IT-LIGHT-WELCOME-001 |
| REQ-BODY-SYS-029 (variant coding integrity), REQ-BODY-EXT-045 (diagnostic/re-addressing protection) | REQ-LIGHT-WELCOME-008 | SCN-LIGHT-WELCOME-001, SCN-LIGHT-WELCOME-006 | IT-LIGHT-WELCOME-001, HIL-LIGHT-WELCOME-003 |
| REQ-BODY-EXT-025 (sleep/wake), REQ-BODY-EXT-044 (quiescent current and wake), REQ-BODY-SYS-002/007 | REQ-LIGHT-WELCOME-009 | SCN-LIGHT-WELCOME-003, SCN-LIGHT-WELCOME-005; SCN-BODY-EXT-020, SCN-BODY-EXT-026 | HIL-LIGHT-WELCOME-005, HIL-LIGHT-WELCOME-003 |
## 11. References

All URLs accessed 2026-12-25.

- UN Regulation No. 48, installation of lighting and light-signalling devices: <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng>
- UNECE addenda Regulations 141-160 (UN R148, R149): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160>
- UNECE addenda Regulations 121-140 (UN R121 telltales): <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140>
- ISO 26262-6:2018, Product development at the software level: <https://www.iso.org/standard/68388.html>
- TI TPS92664-Q1 16-channel LED matrix manager (vendor): <https://www.ti.com/product/TPS92664-Q1>
- Body requirements catalogue: [requirements-catalogue.md](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)
- Body traceability overview: [traceability.md](../../../book/02-domains/body/04-requirements/traceability.md)
- Exterior lighting function page: [exterior-lighting.md](../../../book/02-domains/body/03-functions/exterior-lighting.md)
- Exterior lighting deep dive: [exterior-lighting.md](../../../book/02-domains/body/deep-dives/exterior-lighting.md)
- Interior lighting function page: [interior-lighting.md](../../../book/02-domains/body/03-functions/interior-lighting.md)
