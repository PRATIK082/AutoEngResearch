# SWC-LIGHT-DIAG: Lighting Diagnostics, Thermal and Supply Supervision

**SWC ID:** SWC-LIGHT-DIAG  
**Runs on:** ECU-BODY-LIGHT ([README](../README.md), [architecture](../architecture.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-LIGHT-DIAG monitors and protects the smart LED lighting driver ECU. It detects LED open circuits (hot diagnosis and, where configured, off-state cold diagnosis), short circuits to ground and to battery, thermal overload (derating and shutdown), supply under/over-voltage, LED driver link faults and plausibility mismatches on critical lamp channels. It reports diagnostic events to the AUTOSAR Diagnostic Event Manager (Dem), publishes fault/derating/supply status to the other lighting SWCs, and supports UDS diagnostics (DTC read/clear, live data, actuator control, routines), end-of-line (EOL) lamp testing, LIN lamp-node auto-addressing/identity verification (`REQ-BODY-EXT-031`) and redundancy checks for safety-relevant lamps (low beam, position, turn, brake).

**The SWC does not:** drive lamp channels directly (it sends shutdown/derating commands to the Lighting Control CDD; BEAM/TURN/WELCOME set the requested lamp levels); implement the UDS transport/session layer (AUTOSAR Dcm/Com); manage DTC status bits, aging and healing itself (AUTOSAR Dem does, with the configured event parameters); or decide automatic light control or welcome sequences.

**Upstream context.** Lamp-failure detection, thermal, supply, sleep and addressing requirements sit on the [exterior lighting function page](../../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-022`, `-023`, `-026`, `-028`, `-029`, `-030`) and the [exterior lighting deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031` LIN node discovery/auto-addressing, `-032` lamp ECU fail-safe, `-033` LED open-load/short detection, `-034` thermal protection, `-035` dipped-beam failure tell-tale/limp-home, `-044` sleep/wake/quiescent current, `-045` diagnostic and re-addressing protection), plus the cross-cutting body requirements `REQ-BODY-SYS-012`, `-013`, `-014`, `-020`, `-021`, `-027`, `-028`, `-029` in the [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md). UDS services are specified in ISO 14229-1:2026 ([ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25) and, for LIN, ISO 14229-7 ([ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25). LED open-load detection for LED loads and typical failure modes are described in problem pattern [PP-BODY-002](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) and the vendor application notes TI SLVAG33 ([TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25) and TI TIDA034 ([TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-LampChSense | IF-LIGHT-DIAG-001 `LampChSense` (channel ID, measured current, channel voltage, driver fault flags) | CDD/ADC via RTE | 10 ms (illustrative) | Raw values plus validity; filtered/processed in DIAG |
| P-BoardTempMeas | IF-LIGHT-DIAG-002 `BoardTempMeas` (NTC board temperature, driver die temperature, validity) | ADC / LED driver via CDD | 20 ms (illustrative) | Range/plausibility check; both invalid -> conservative derating + DTC |
| P-SupplyVoltageMeas | IF-LIGHT-DIAG-003 `SupplyVoltageMeas` (KL30 voltage, internal rail status, PMIC flags) | ADC/PMIC via RTE | 10 ms (illustrative) | Filtered; used for diagnostic gating and voltage classification |
| P-LampStateInfo | Lamp mode, applied current/duty and active requests | SWC-LIGHT-BEAM, SWC-LIGHT-TURN, SWC-LIGHT-WELCOME | 20 ms (illustrative) | Defines when each monitor is enabled |
| P-UdsDiagReqResp | IF-LIGHT-DIAG-007 `UdsDiagReqResp` (DID read/write, RID start/stop/result, IO control, DTC clear trigger) | Dcm via RTE | Event | Dcm checks session/security; DIAG checks preconditions |
| P-ConfigData | Variant coding and monitoring thresholds (current thresholds, derating curve, debounce, DTC mapping) | NvM via RTE | Startup and on coding change | CRC-protected |
| P-DriverDiagRaw | LED driver fault pin, die temperature, open-load status, link status | CDD | 10 ms / event | Hardware flags latched in CDD/ISR |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-DiagEventDem | IF-LIGHT-DIAG-004 `DiagEventDem` (event ID, pass/fail status, snapshot data) | AUTOSAR Dem via RTE | Event | Debounce/aging/healing configured in Dem |
| P-FaultStatusBroadcast | IF-LIGHT-DIAG-005 `FaultStatusBroadcast` (channel faults, supply state, degraded mode, redundancy mismatch) | SWC-LIGHT-BEAM, SWC-LIGHT-TURN, SWC-LIGHT-WELCOME, Com/BCM | 20 ms (illustrative) | E2E protected for safety-relevant flags; LIN baseline: fault flags packed into IF-BCM-LIGHT-002 (100 ms, timeout 1 s) |
| P-DeratingCmd | IF-LIGHT-DIAG-006 `DeratingCmd` (channel group, max current factor, max duty, reason, thermal state) | BEAM, TURN, WELCOME, CDD | 20 ms (illustrative) | CDD applies as ceiling; safe default on invalid data is conservative derating |
| P-ChannelShutdownCmd | IF-LIGHT-DIAG-008 `ChannelShutdownCmd` (channel mask, shutdown mode OFF or LIMP_HOME, reason) | Lighting Control CDD | Event, <= 10 ms reaction (illustrative) | Highest priority; combined with hardware protection where ASIL B requires |
| P-EolTestResult | IF-LIGHT-DIAG-009 `EolTestResult` (test step, channel results pass/fail, measured values, routine status) | Dcm / NvM / Dem | Event | Returned via UDS 0x31 and stored as configured |
| P-SafetyLampActive | IF-LIGHT-WELCOME-007 safety lamp bitmask contribution (critical faults) | SWC-LIGHT-WELCOME | 10 ms (illustrative) | Pre-empts welcome/animation |
| P-LampFailureInd | IF-LIGHT-TURN-007 `LampFailureInd` (channel ID, fault class, confirmed flag) | SWC-LIGHT-TURN | Event + 20 ms cyclic (illustrative) | Drives remaining-lamp flashing and fast-flash telltale request |
| P-LampStateToBeam | Confirmed fault, derating and shutdown status per channel | SWC-LIGHT-BEAM | 20 ms (illustrative) | Drives BEAM fault/degraded state |

## 3. Internal Behaviour and State Machine

The monitor task runs every 20 ms (illustrative); current/supply fast checks run in the 10 ms fast task. Monitors are gated by lamp state, supply window (9-16 V, ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) and temperature validity. The thermal/supply supervisory state machine below selects the derating or shutdown level applied to the lamp channels; fault debounce counters are per monitor.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Normal: self-test passed and supply in range
    Normal --> Derating: temperature in derating band
    Derating --> Normal: temperature below recovery threshold
    Normal --> ThermalShutdown: shutdown threshold reached
    Derating --> ThermalShutdown: shutdown threshold reached
    ThermalShutdown --> RecoverWait: cool-down timer and retry count check
    RecoverWait --> Normal: cooled and retries remaining
    RecoverWait --> LatchedFault: retry limit reached
    Normal --> SupplyFault: supply outside valid window
    Derating --> SupplyFault: supply outside valid window
    SupplyFault --> Normal: supply recovered with hysteresis
    SupplyFault --> LatchedFault: survival limit exceeded or repeated fault
    Normal --> SensorFault: temperature sensor invalid
    SensorFault --> Normal: sensor valid again
    LatchedFault --> Init: power cycle or service clear
    note right of Derating: Linear current ceiling applied without DTC
    note right of ThermalShutdown: Channel shutdown command and thermal DTC
```

**Monitor behaviour**

- **Open circuit (hot diagnosis):** While a channel is commanded ON and after inrush blanking, DIAG compares the averaged measured current (averaged over whole PWM periods, [TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25) and the driver open-load flag against the per-channel open threshold. A failure requires 2 consecutive diagnostic samples (illustrative) inside the valid supply and temperature window; detection time <= 200 ms (illustrative, REQ-BODY-EXT-033). Open-load flags in smart drivers can be LED-specific (for example an LED open-load mode in high-side switches, as described in problem pattern [PP-BODY-002](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)); DIAG uses the configured detection mode for the lamp variant.
- **Short circuit:** A hardware overcurrent/fault flag or a current above the short threshold confirms a short. The channel is switched off via `ChannelShutdownCmd` within 10 ms (illustrative) of the hardware flag; retries are limited (illustrative 3 per 10 min) and latched until fault clearance and a fresh request. Short-to-ground and short-to-battery are distinguished using channel voltage/feedback where the driver supports it.
- **Cold diagnosis:** Only on channels configured for it, DIAG performs an off-state open/leakage check before activation using test pulses below visible emission and within LED supplier limits. For LED-coded channels where a test pulse could cause ghost glow or a false open indication, cold diagnosis is disabled and only hot diagnosis is used (see [PP-BODY-002](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)).
- **Thermal derating and shutdown:** Board NTC and driver die temperature are sampled every 20 ms. In the derating band the allowed current factor falls linearly from 100 % towards the critical-lamp floor (30 %, illustrative); critical lamps are the last to be derated so that headroom is kept for safety lighting. At the shutdown threshold `ChannelShutdownCmd` switches the affected channels off (or to limp-home where configured for a critical lamp), a thermal shutdown DTC is stored, and restart needs cool-down below the hysteresis threshold and remaining retries (illustrative 3 per 10 min). Normal derating does not set a DTC; it is visible in live data and status. Values are the illustrative curve in [working-concept.md](../working-concept.md).
- **Supply monitoring:** KL30 and internal rails are filtered (50 ms, illustrative) and classified into under-voltage (< 9 V), normal (9-16 V), over-voltage (> 16 V) and extreme/load-dump events. Lamp diagnostics are frozen and DTC setting is suppressed outside the valid window to avoid false faults (thresholds and hysteresis are engineering assumptions; ISO 16750-2 defines the test profiles, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25). Safety-relevant fallback functions stay available above the 6.5 V keep-alive threshold (illustrative, REQ-BODY-EXT-026/032); outputs go to the defined safe state below 6.5 V or above the over-voltage cutoff (illustrative 18 V) and recover only after supply exceeds 9 V for 500 ms (illustrative).
- **Redundancy check for critical lamps:** For low beam, position, turn and brake channels, DIAG compares the commanded current/duty against measured current and, where available, a second feedback (driver diagnostic output or independent sense path). A deviation above +/-20 % (illustrative), a stuck-on channel (commanded off but current above a leakage threshold) or a stuck-off channel (commanded on but no expected current) after 3 consecutive samples (illustrative) triggers the configured fail-safe reaction (limp-home, fallback lamp or telltale request) and a DTC.
- **DTC handling:** Each monitor maps to a Dem event with configured debounce, operation cycle, severity, snapshot/freeze-frame data (supply voltage, board/die temperature, channel current/duty, lamp state) and aging/healing. Snapshot data are captured at the event and published to Dem; reading/clearing uses UDS 0x19/0x14, live values 0x22, routines 0x31 and time-limited actuator control 0x2F ([AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25; [UDS services](../../../book/03-platform/diagnostics/uds-services.md); [DTC and AUTOSAR DEM/DCM](../../../book/03-platform/diagnostics/dtc-and-dem.md)).
- **EOL test:** The 0x31 EOL routine requires standstill, supply in range, security unlock and no active safety lamp request. It drives each channel/segment at a defined current in sequence, checks measured current/voltage against limits and returns per-channel pass/fail; the result can be stored in NvM/Dem as configured.
- **Access control:** Actuator control, EOL routines, coding writes and DTC clear are allowed only in the configured session and security level (Dcm enforces 0x27/0x29 access control); failed security attempts are counted and locked out per ISO 14229-1. Time-limited 0x2F actuator control returns channel ownership to BEAM/TURN after the configured timeout or session change; no diagnostic action may leave safety lighting off while a safety request is active.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant LAMPS as Lamp and LED Driver
    participant CDD as Lighting Control CDD
    participant DIAG as SWC-LIGHT-DIAG
    participant BEAM as SWC-LIGHT-BEAM and TURN
    participant DEM as AUTOSAR Dem
    participant DCM as AUTOSAR Dcm
    participant TESTER as Diagnostic Tester
    LAMPS-->>CDD: Current and voltage feedback, fault flag
    CDD->>DIAG: LampChSense and driver diagnostic status
    DIAG->>DIAG: Filter, gate by state and supply, debounce
    DIAG->>CDD: ChannelShutdownCmd for shorted channel
    DIAG->>BEAM: FaultStatusBroadcast and LampFailureInd
    DIAG->>DEM: DiagEventDem fail with snapshot data
    DEM->>DEM: Update DTC status, freeze frame, aging and healing
    TESTER->>DCM: ReadDTCInformation 0x19 and ReadDataByIdentifier 0x22
    DCM->>DIAG: UdsDiagReqResp for live data and routine results
    DIAG-->>DCM: Channel currents, temperatures, supply, fault status
    DCM-->>TESTER: Positive response with DTC and live values
    TESTER->>DCM: ClearDiagnosticInformation 0x14 after repair
    DCM->>DIAG: Clear trigger and precondition check
    TESTER->>DCM: RoutineControl 0x31 EOL lamp test
    DCM->>DIAG: EOL routine request after security unlock
    DIAG->>CDD: Sequenced channel test commands
    DIAG-->>DCM: EolTestResult pass or fail per channel
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-LIGHT-DIAG-001 | Channel current/fault flag shows open, short or plausibility mismatch | Debounce and classify -> shutdown or degrade channel -> notify BEAM/TURN/CDD -> store DTC with snapshot -> recover/heal on repair | Faulty channel isolated; safe fallback active; DTC readable/clearable |
| UC-LIGHT-DIAG-002 | Temperature enters derating band or shutdown threshold | Derate linearly -> inform BEAM/TURN -> at threshold shut down affected channels -> thermal DTC -> hysteretic restart with retry limit | Lamps protected; critical lighting prioritised; recovery controlled |
| UC-LIGHT-DIAG-003 | Workshop/development diagnostic request over CAN FD/LIN | Session and security checks -> DTC read/clear, live data, actuator control | Data returned; DTCs managed per Dem; channel control returned safely |
| UC-LIGHT-DIAG-004 | End-of-line or service lamp test (UDS 0x31) | Check preconditions and security -> sequence each channel at defined current -> compare feedback -> return/store pass or fail | Production test result available; lamps returned to safe off state |
| UC-LIGHT-DIAG-005 | LIN node discovery/auto-addressing after reset or lamp-node replacement, or re-addressing attempt | Accept assigned logical address -> verify node identity/position/count with BCM within 500 ms -> report mismatch/DTC -> reject unauthenticated changes after production lock | Correct position-to-function mapping; rejected attempts logged; no wrong lamp driven |

### UC-LIGHT-DIAG-001: Detect lamp open or short and trigger degradation

- **Actor(s):** SWC-LIGHT-DIAG (primary), Lighting Control CDD, SWC-LIGHT-BEAM/TURN, AUTOSAR Dem, driver (via telltale).
- **Goal:** Detect and isolate a failed lamp channel, apply the defined fail-safe/degraded behavior, store a DTC and allow recovery after repair.
- **Preconditions:** Lamp channel active or off-state test enabled; supply in valid window (9-16 V, illustrative); temperature valid; configuration valid.
- **Trigger:** Measured current or driver flag indicates an open circuit, short to ground/battery or redundancy mismatch on a configured channel.
- **Main Success Scenario:**
  1. DIAG samples `LampChSense` and driver flags, gates the monitor by lamp state/supply/temperature and applies debounce (2-3 consecutive samples, illustrative).
  2. On confirmation, DIAG classifies the fault (open, short-to-ground, short-to-battery, plausibility mismatch) and issues `ChannelShutdownCmd` for a short (within 10 ms of the hardware flag, illustrative) or marks an open channel degraded/faulted.
  3. DIAG publishes `FaultStatusBroadcast`, `LampFailureInd` (turn) and `DeratingCmd` as applicable; BEAM/TURN apply remaining-lamp operation, limp-home or telltale requests.
  4. DIAG reports the event to Dem with snapshot data (supply voltage, temperature, channel current/duty, lamp state); Dem updates DTC status.
  5. After repair and a valid load, the monitor passes; healing per Dem configuration clears the pending status (or 0x14 clears after repair) and the channel returns to normal on a fresh request.
- **Alternative Scenarios:**
  - **A1 - Open circuit during off-state (cold) diagnosis:** DIAG reports open before lamp activation; BEAM skips the failed channel and raises the telltale request where configured.
  - **A2 - Transient single-sample glitch:** debounce rejects the sample; no DTC, no channel shutdown; fault detection counter resets on pass.
  - **A3 - Short clears after retry limit:** channel stays latched in FAULT until a fresh request and cool-down (illustrative), preventing repeated stress.
- **Fault Scenarios:**
  - **F1 - Feedback signal invalid (ADC/stale):** monitor is suspended, a sensor/plausibility event is reported, and the channel applies conservative derating rather than running unmonitored.
  - **F2 - Driver fault flag stuck active:** channel remains off/degraded; DIAG reports driver fault; fresh command and driver reset required after recovery.
  - **F3 - Redundancy mismatch (stuck-on critical lamp):** DIAG commands shutdown via CDD and hardware path where required, reports a plausibility DTC, and requests telltale/fallback.
- **Postconditions:**
  - Success: faulty channel isolated or degraded, safe lighting behavior active, DTC stored with snapshot, recovery path verified.
  - Failure / degraded: monitor invalid -> conservative derating and sensor DTC; safety reaction does not rely on the faulty feedback alone.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-003, REQ-LIGHT-DIAG-008, REQ-LIGHT-DIAG-011 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002, SCN-LIGHT-DIAG-007 | HIL-LIGHT-DIAG-001, BENCH-LIGHT-DIAG-001, HIL-LIGHT-DIAG-004, UT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012 | SCN-LIGHT-DIAG-003 | HIL-LIGHT-DIAG-002, IT-LIGHT-DIAG-001 |

### UC-LIGHT-DIAG-002: Protect lighting under thermal overload

- **Actor(s):** SWC-LIGHT-DIAG, CDD, SWC-LIGHT-BEAM/TURN/WELCOME, driver.
- **Goal:** Keep LED and driver temperatures within limits while preserving safety lighting as long as possible, then shut down safely and recover in a controlled way.
- **Preconditions:** Lamps active; temperature sensors valid; derating curve configured.
- **Trigger:** Board NTC or driver die temperature rises into the derating band or reaches the shutdown threshold.
- **Main Success Scenario:**
  1. DIAG samples temperature every 20 ms (illustrative) and enters Derating when the derating start threshold is crossed.
  2. DIAG sends `DeratingCmd` with a linear current factor; welcome/non-critical loads are reduced first, and critical lamps follow down to the 30 % floor (illustrative); no DTC is set for normal derating.
  3. If temperature continues to the shutdown threshold, DIAG sends `ChannelShutdownCmd` for affected channels (with limp-home where configured), reports a thermal shutdown DTC and notifies BEAM/TURN/BCM.
  4. After cool-down below the hysteresis threshold and while the retry counter permits, DIAG returns to Normal; after the retry limit (illustrative 3 per 10 min) it latches FAULT until power cycle or service clear.
- **Alternative Scenarios:**
  - **A1 - Temperature falls before shutdown:** derating factor rises back to 100 % and the state returns to Normal without a DTC.
  - **A2 - One temperature sensor invalid:** DIAG uses the remaining valid sensor; if both are invalid it applies a conservative fixed derating (illustrative 50 %) and sets a sensor/plausibility DTC.
- **Fault Scenarios:**
  - **F1 - Derating communication lost to BEAM/CDD:** CDD applies its internal conservative ceiling from a fixed fallback (or shuts down non-critical channels) and DIAG reports the fault.
  - **F2 - Temperature rises during sensor-fault derating:** the driver's hardware thermal shutdown protects the device and the event is reported after recovery.
- **Postconditions:**
  - Success: temperatures limited, safety lighting preserved as long as possible, controlled shutdown/restart, DTC on shutdown only.
  - Failure / degraded: latched FAULT after retry limit; service intervention required; no unmonitored full-power operation.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006, REQ-LIGHT-DIAG-011 | SCN-LIGHT-DIAG-004 | BENCH-LIGHT-DIAG-002, HIL-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-007 | SCN-LIGHT-DIAG-005 | BENCH-LIGHT-DIAG-003 |

### UC-LIGHT-DIAG-003: Workshop diagnostics and DTC management

- **Actor(s):** Service technician/diagnostic tester (primary), AUTOSAR Dcm, Dem, SWC-LIGHT-DIAG, gateway.
- **Goal:** Read and clear DTCs, inspect live data and run time-limited actuator tests to diagnose lighting faults.
- **Preconditions:** ECU awake; tester can reach the ECU over CAN FD (ISO-TP) or LIN (UDSonLIN); correct sessions available.
- **Trigger:** Tester sends UDS requests (0x10 session control, 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x14 ClearDiagnosticInformation, 0x2F, 0x27/0x29 unlock).
- **Main Success Scenario:**
  1. Tester enters extended diagnostic session (0x10 0x03) and unlocks security (0x27 or 0x29) where required.
  2. Tester reads DTCs (0x19) and snapshot/live values (0x22: supply, board/die temperature, per-channel current/duty/state, part numbers, coding).
  3. Tester may run time-limited actuator control (0x2F) for a specific lamp channel under standstill and supply preconditions; DIAG commands the CDD and returns channel ownership after timeout/session change.
  4. After repair the tester clears DTCs (0x14) within the allowed session; Dem clears the configured DTC group; DIAG re-checks monitor status.
- **Alternative Scenarios:**
  - **A1 - Request without required security:** Dcm returns NRC 0x33 (securityAccessDenied); no actuator action is performed.
  - **A2 - Conditions not met (vehicle moving, supply out of range):** DIAG/Dcm returns NRC 0x22 (conditionsNotCorrect) or 0x92/0x93 (voltage too high/low) for voltage preconditions (ISO 14229-1).
  - **A3 - Tester disconnects:** S3Server timeout returns the session to default; actuator control and security access end; BEAM/TURN regain channel control.
- **Fault Scenarios:**
  - **F1 - Repeated failed security attempts:** Dcm locks further attempts for the required delay (NRC 0x36/0x37); attempts are logged where configured.
  - **F2 - Communication loss during actuator test:** DIAG's time-limited 0x2F control expires, the CDD returns to the safety request state, and no lamp stays stuck on.
  - **F3 - Clear DTC while fault is still present:** Dem re-sets the DTC on the next confirmed monitor cycle; the tester sees the active status again.
- **Postconditions:**
  - Success: DTCs and live data read correctly; clear operates per Dem; lamp ownership returned safely.
  - Failure / degraded: unauthorized or precondition-failed requests rejected with correct NRCs; no safety lighting impact.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012 | SCN-LIGHT-DIAG-003 | HIL-LIGHT-DIAG-002, IT-LIGHT-DIAG-001 |
| REQ-LIGHT-DIAG-011 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002 | HIL-LIGHT-DIAG-001 |

### UC-LIGHT-DIAG-004: Execute end-of-line lamp test

- **Actor(s):** Production/end-of-line tester (primary), Dcm, DIAG, CDD, lamp hardware.
- **Goal:** Verify each configured lamp channel/segment at a defined current and record pass/fail results at end of line.
- **Preconditions:** Vehicle stationary (standstill), supply in valid range, security unlocked, no active safety lamp request, EOL mode enabled by configuration.
- **Trigger:** Tester starts RoutineControl (0x31) EOL lamp test routine with the required parameters.
- **Main Success Scenario:**
  1. Dcm forwards the routine request; DIAG checks preconditions (standstill, supply, security, no safety request) and rejects with the appropriate NRC if not met.
  2. DIAG enters the EOL sequence, commands each channel/segment at its defined test current/duty through the CDD and waits for settling (illustrative 200 ms per channel).
  3. DIAG compares measured current/voltage against the pass/fail limits per channel, builds `EolTestResult`, and returns the routine result.
  4. DIAG stores the production result in NvM/Dem as configured, switches all lamp channels off and exits the routine; control returns to BEAM/TURN.
- **Alternative Scenarios:**
  - **A1 - Channel fails the current/voltage check:** the result marks the failing channel and the routine continues through the remaining channels so all faults are reported in one run.
  - **A2 - Routine stopped/cancelled by tester:** outputs are switched off immediately and the partial result is returned.
- **Fault Scenarios:**
  - **F1 - Vehicle moves or supply leaves range during the routine:** DIAG aborts, switches lamps off, returns an error/NRC and does not continue the test.
  - **F2 - CDD does not acknowledge a test command:** DIAG aborts the routine, switches outputs off, reports a CDD driver fault and marks the result failed.
  - **F3 - Routine timeout:** DIAG aborts, outputs off, returns a routine-failed result; channel ownership returns to the safety SWCs.
- **Postconditions:**
  - Success: per-channel pass/fail result returned/stored; lamps off; normal control restored.
  - Failure / degraded: routine aborted, lamps off, failure reported; no interference with safety requests.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-DIAG-010, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012 | SCN-LIGHT-DIAG-006 | HIL-LIGHT-DIAG-003, UT-LIGHT-DIAG-001 |

### UC-LIGHT-DIAG-005: LIN node addressing and identity verification

- **Actor(s):** BCM LIN master (primary), SWC-LIGHT-DIAG (participant), production/service tester (for configuration), lamp-node replacement technician.
- **Goal:** Ensure each daisy-chained lamp ECU receives the correct logical address and position, and block unauthorized address/calibration changes after production lock.
- **Preconditions:** LIN baseline topology with BCM as master; ECU awake after power-on reset or lamp-node replacement; production-lock state available from NvM.
- **Trigger:** LIN cluster wake-up/discovery request from the BCM; separately, an unauthenticated LIN or UDS addressing/configuration attempt.
- **Main Success Scenario:**
  1. After reset or replacement, DIAG accepts the logical address assigned by the BCM during node discovery and stores it in volatile memory; address-dependent lamp functions remain disabled until verification completes.
  2. DIAG compares its node identity/position and the expected node count with the BCM within 500 ms (illustrative) of LIN cluster wake-up and reports the result.
  3. On a match, address-dependent lamp functions are enabled and DIAG reports ready via the BCM feedback frame.
  4. After production lock, DIAG rejects unauthenticated LIN re-addressing or UDS WriteDataByIdentifier/RoutineControl/InputOutputControl requests that change addressing, calibration or actuator state, logs the rejected attempt, and inhibits diagnostic lamp override while the vehicle is moving.
- **Alternative Scenarios:**
  - **A1 - Node replaced with a new module:** the new node receives its assigned address on the next discovery after reset and reports ready once verified; the BCM stores/updates the node DTC status as configured.
  - **A2 - Address-dependent function requested before verification completes:** DIAG keeps the affected functions disabled and reports "not ready"; lamp requests for verified functions remain unaffected.
- **Fault Scenarios:**
  - **F1 - Node missing, duplicated or in the wrong position:** DIAG reports the mismatch to the BCM and stores a DTC; lamps on the affected address are not driven with the wrong function; unaffected nodes continue.
  - **F2 - Unauthenticated re-addressing or diagnostic write after production lock:** request rejected (NRC/security event), rejection logged, addressing/calibration unchanged; repeated attempts are rate-limited by Dcm security handling.
  - **F3 - Production-lock state corrupted/unknown:** DIAG fails secure (treats the ECU as locked) and reports a configuration DTC.
- **Postconditions:**
  - Success: correct address/position mapping verified within 500 ms of wake; locked state enforced; audit trail of rejected attempts.
  - Failure / degraded: mismatch or unauthorized attempt reported and logged; no lamp driven on a wrong address; recovery via correct node installation or authorized, authenticated service process.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-LIGHT-DIAG-013, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012 | SCN-LIGHT-DIAG-008, SCN-BODY-EXT-024, SCN-BODY-EXT-028 | HIL-LIGHT-DIAG-005, HIL-LIGHT-DIAG-002 |
| REQ-LIGHT-DIAG-004 | SCN-LIGHT-DIAG-008 | HIL-LIGHT-DIAG-005, IT-LIGHT-DIAG-001 |
## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-LIGHT-DIAG-001 | LED open-circuit detection | SWC-LIGHT-DIAG shall detect an open-circuit lamp/LED string on each configured channel within 200 ms (illustrative, REQ-BODY-EXT-033) of the output being commanded ON when expected current is lost, using averaged current feedback and/or the driver open-load flag with 2 consecutive-sample debounce (illustrative), gated to the valid supply and temperature window, and shall report the event for DTC storage. | Failed lamps must be detected for driver warning, degradation and service; LED loads require LED-specific thresholds and sampling. | B for critical lamp channels, QM for comfort lamps (illustrative) | REQ-BODY-EXT-033, REQ-BODY-EXT-022; StR-BODY-EXT-005; PP-BODY-002; TI SLVAG33; TI TPS92664-Q1 | Test: HIL fault injection, bench valid-load matrix, unit test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002 | Draft |
| REQ-LIGHT-DIAG-002 | Short-circuit detection and protection | SWC-LIGHT-DIAG shall detect short-to-ground and short-to-battery on each lamp channel via driver fault flags and current/voltage feedback, shall command the affected channel off via `ChannelShutdownCmd` within 10 ms (illustrative) of a hardware overcurrent/fault indication, and shall report open, short-to-ground and short-to-battery as distinct diagnostic events with a limited retry policy (illustrative 3 per 10 min). | Shorts damage drivers, blow fuses and can cause unintended light or fire risk; distinct faults guide repair. | B for critical lamp channels, QM for comfort lamps (illustrative) | REQ-BODY-EXT-033, REQ-BODY-EXT-032; TI TPS92664-Q1; onsemi NCV7755; engineering assumption | Test: HIL fault injection, bench test | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002 | Draft |
| REQ-LIGHT-DIAG-003 | Cold diagnosis and off-state check | For channels configured for cold diagnosis, SWC-LIGHT-DIAG shall perform an off-state open/leakage check before lamp activation using test pulses below visible emission and within LED supplier limits; for channels where cold diagnosis is disabled (for example to avoid LED ghost glow), it shall not inject off-state test pulses. | Detects failed lamps before use without causing visible glow or false open indication on LED lamps. | QM | REQ-BODY-EXT-033; PP-BODY-002; TI TIDA034; engineering assumption | Test: dark-room glow/bench test, HIL fault injection | SCN-LIGHT-DIAG-002 | Draft |
| REQ-LIGHT-DIAG-004 | DTC storage via AUTOSAR Dem | SWC-LIGHT-DIAG shall report each diagnostic event to the AUTOSAR Dem with the configured debounce, operation cycle, DTC severity, snapshot/freeze-frame data (supply voltage, board/die temperature, channel current/duty, lamp state) and aging/healing behavior; DTCs shall be readable with UDS 0x19 and cleared with 0x14. | Standardized fault memory is required for workshop diagnosis and type approval/after-sales. | QM | REQ-BODY-EXT-022, REQ-BODY-EXT-028; REQ-BODY-SYS-013; ISO 14229-1:2026; AUTOSAR SWS Dem R20-11 | Test: HIL UDS/Dem test, integration test | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-005 | Draft |
| REQ-LIGHT-DIAG-005 | Thermal derating | SWC-LIGHT-DIAG shall monitor board NTC and LED driver die temperature, report a thermal warning, and reduce the allowed lamp current/duty linearly above the derating start threshold (illustrative 85 degC board, 110 degC die) down to a minimum floor of 30 % for critical lamps at 115 degC board/140 degC die (illustrative), prioritising non-critical loads for derating first; normal derating shall not set a DTC. | Keeps LEDs and drivers within thermal limits while preserving safety lighting as long as possible. | B (illustrative; REQ-BODY-EXT-035; REQ-BODY-EXT-034 is QM pending HARA) | REQ-BODY-EXT-034, REQ-BODY-EXT-035; REQ-BODY-SYS-027; LED/driver thermal budget (engineering assumption); TI TPS92664-Q1 die-temperature ADC | Test: climatic chamber/thermal bench test, HIL test | SCN-LIGHT-DIAG-004 | Draft |
| REQ-LIGHT-DIAG-006 | Thermal shutdown and recovery | When temperature exceeds the shutdown threshold (illustrative 115 degC board or 140 degC die) or the driver signals thermal shutdown, SWC-LIGHT-DIAG shall command the affected channel group off (or to limp-home where configured for a critical lamp) within 100 ms (illustrative), store a thermal DTC, and allow restart only after temperature falls below the hysteresis threshold (illustrative 10 K) and within the retry limit (illustrative 3 restarts per 10 min); otherwise the fault shall latch until power cycle or service clear. | Prevents thermal damage and repeated thermal cycling; controlled recovery avoids unsafe surprise lighting. | B (illustrative for critical lamps; REQ-BODY-EXT-034 is QM pending HARA) | REQ-BODY-EXT-034; REQ-BODY-SYS-027; TI TPS92664-Q1; onsemi NCV7755; engineering assumption | Test: climatic chamber thermal shutdown test, HIL test | SCN-LIGHT-DIAG-004 | Draft |
| REQ-LIGHT-DIAG-007 | Supply-voltage monitoring and diagnostic gating | SWC-LIGHT-DIAG shall monitor KL30 and internal rails, classify under-voltage (< 9 V), normal (9-16 V, ISO 16750-2:2023 code C), over-voltage (> 16 V) and extreme/load-dump conditions, freeze lamp diagnostics and DTC setting outside the valid window to avoid false faults, keep safety-relevant fallback functions available above the 6.5 V keep-alive threshold (illustrative, REQ-BODY-EXT-026/032), command outputs to the safe state below 6.5 V or above the over-voltage cutoff (illustrative 18 V), and restore operation only after supply exceeds 9 V for 500 ms (illustrative) with a fresh valid request. | Avoids false lamp DTCs at voltage extremes and protects lamps/drivers; complements the body supply and fail-safe requirements. | A/B (illustrative; aligned with REQ-BODY-EXT-032) | REQ-BODY-EXT-026, REQ-BODY-EXT-032; ISO 16750-2:2023; REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-BODY-SYS-008, REQ-BODY-SYS-009; engineering assumption | Test: supply sweep bench test, HIL test, ISO 16750-2 test | SCN-LIGHT-DIAG-005 | Draft |
| REQ-LIGHT-DIAG-008 | Redundancy check for critical lamps | SWC-LIGHT-DIAG shall cyclically verify critical lamp channels (low beam, position, turn, brake) by comparing commanded current/duty with measured current and, where available, a second feedback path; it shall detect stuck-on, stuck-off and current deviation above +/-20 % (illustrative) with 3-sample debounce (illustrative) and trigger the defined fail-safe reaction (limp-home, fallback lamp or tell-tale request) and DTC. | Critical lighting needs independent plausibility monitoring to detect driver/feedback failures that simple open/short checks miss. | B (illustrative; REQ-BODY-EXT-035) | REQ-BODY-EXT-032, REQ-BODY-EXT-035; REQ-BODY-SYS-027; ISO 26262-6; engineering assumption | Test: HIL stuck-on/stuck-off fault injection, bench test, unit test | SCN-LIGHT-DIAG-007, SCN-LIGHT-DIAG-001 | Draft |
| REQ-LIGHT-DIAG-009 | UDS diagnostics over CAN FD and LIN | SWC-LIGHT-DIAG shall support UDS diagnostic data and routines via the AUTOSAR Dcm over CAN FD (ISO-TP, ISO 15765-2) and, where configured, LIN (UDSonLIN, ISO 14229-7): DTC read/clear (0x19/0x14), live data (0x22: supply voltage, board/die temperature, per-channel current/duty/status, part numbers, coding), time-limited actuator control (0x2F) and routine control (0x31) in the configured sessions and security levels. | Standardized diagnostics across CAN FD and LIN enable service, development and EOL testing. | QM | REQ-BODY-EXT-028, REQ-BODY-EXT-045; REQ-BODY-SYS-012, REQ-BODY-SYS-014; ISO 14229-1:2026; ISO 14229-7:2022; ISO 15765-2 | Test: HIL UDS conformance test, integration test | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-006 | Draft |
| REQ-LIGHT-DIAG-010 | End-of-line lamp test routine | SWC-LIGHT-DIAG shall provide a UDS 0x31 RoutineControl EOL lamp test that is permitted only with vehicle standstill, supply in range, security unlocked and no active safety lamp request; it shall drive each lamp channel/segment at a defined current/duty, verify measured current/voltage against limits, return per-channel pass/fail results and store the production result as configured. | End-of-line verification of every lamp channel and segment is required in manufacturing and service; supports the tell-tale/lamp self-test requirement. | QM | REQ-BODY-EXT-028, REQ-BODY-EXT-030, REQ-BODY-EXT-045; REQ-BODY-SYS-014, REQ-BODY-SYS-029; ISO 14229-1:2026; engineering assumption | Test: HIL EOL routine test, bench test | SCN-LIGHT-DIAG-006 | Draft |
| REQ-LIGHT-DIAG-011 | Fault status and degradation coordination | SWC-LIGHT-DIAG shall publish confirmed channel fault states, derating level, supply state, redundancy mismatch and degraded mode to SWC-LIGHT-BEAM, SWC-LIGHT-TURN, SWC-LIGHT-WELCOME, the CDD and the BCM (directly or through the BCM feedback frame) at 20 ms period internally (illustrative; BCM feedback frame 100 ms in the LIN baseline), E2E-protected/integrity-protected for safety-relevant flags, and shall ensure that a fault on one channel does not disable unrelated lighting channels. | Other SWCs need consistent fault/derating information for degradation; fault containment preserves remaining lighting functions. | B for safety-relevant flags (illustrative) | REQ-BODY-EXT-022, REQ-BODY-EXT-033; REQ-BODY-SYS-021, REQ-BODY-SYS-027; engineering assumption | Test: HIL interface test, integration test | SCN-LIGHT-DIAG-002, SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-001 | Draft |
| REQ-LIGHT-DIAG-012 | Diagnostic access control and safety interlock | SWC-LIGHT-DIAG shall restrict actuator control, EOL routines, coding writes and DTC clearing to authenticated diagnostic sessions via Dcm security access, shall reject actions when preconditions (standstill, supply range, no active safety request) are not met with the appropriate UDS negative response, shall return channel ownership to BEAM/TURN on 0x2F timeout or session change, and shall never leave safety lighting disabled by a diagnostic action. | Diagnostic interfaces can control physical lamps and alter coding; access control and interlocks prevent misuse and unsafe lighting states. | QM | REQ-BODY-EXT-028, REQ-BODY-EXT-029, REQ-BODY-EXT-045; REQ-BODY-SYS-014; ISO 14229-1:2026; ISO/SAE 21434:2021; UN R155 | Test: UDS security/access test, HIL fault injection | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-006 | Draft |
| REQ-LIGHT-DIAG-013 | LIN lamp-node auto-addressing and identity | SWC-LIGHT-DIAG shall participate in BCM-led LIN lamp-node discovery and auto-addressing in the LIN baseline: after every power-on reset or lamp-node replacement it shall accept the logical address assigned by the BCM, verify the expected node identity, position and node count with the BCM within 500 ms (illustrative) of LIN cluster wake-up before address-dependent lamp functions are enabled, report missing, duplicated or wrong-position node state to the BCM and store a DTC; after production lock it shall reject unauthenticated LIN or UDS addressing, calibration or configuration changes and log the rejected attempt. | Interchangeable lamp modules need deterministic position-to-function mapping; swapped addresses can light the wrong lamp, and addressing/calibration are security-relevant assets. | QM | REQ-BODY-EXT-031, REQ-BODY-EXT-045; ISO 17987-1:2025; ISO/SAE 21434:2021; engineering assumption | Test: HIL bench with daisy-chain lamp nodes and node-swap/duplicate fault injection, security/penetration test | SCN-LIGHT-DIAG-008; SCN-BODY-EXT-024, SCN-BODY-EXT-028 | Draft |
### Scenarios

#### SCN-LIGHT-DIAG-001: Open-load and short detection on a critical lamp channel

- **Scenario ID and Title:** SCN-LIGHT-DIAG-001 - Open-load and short detection on a critical lamp channel.
- **Preconditions (Given):** Low beam (or left turn) channel ON at 13.5 V, supply and temperature in valid windows, configuration valid, Dem and Dcm available.
- **Trigger (When):** The LED string fails open; in a second run the lamp output is shorted to ground.
- **Expected Behavior (Then):** DIAG confirms the open circuit within 200 ms (illustrative, REQ-BODY-EXT-033) of the channel being commanded ON and reports the event; BEAM/TURN marks the channel degraded/faulted and requests telltale as configured. On the short, DIAG commands the channel off within 10 ms (illustrative) of the hardware flag, reports the distinct short DTC, and the configured fail-safe/limp-home reaction is applied. Other channels are unaffected.
- **Fault Injection:** Open LED string; short-to-ground; short-to-battery; feedback signal forced invalid (stale ADC value).
- **Recovery:** After repair and a valid load, the monitor passes and Dem heals per configuration (or 0x14 clears after repair); the channel returns on a fresh valid request. With invalid feedback the monitor is suspended, a sensor/plausibility DTC is stored and conservative derating applies.
- **Linked Requirements:** REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-008, REQ-LIGHT-DIAG-011; upstream REQ-BODY-EXT-033, REQ-BODY-EXT-022, REQ-BODY-EXT-032, StR-BODY-EXT-005; SCN-BODY-EXT-023, SCN-BODY-EXT-027.

#### SCN-LIGHT-DIAG-002: False-DTC avoidance across valid LED loads and fault containment

- **Scenario ID and Title:** SCN-LIGHT-DIAG-002 - False-DTC avoidance across valid LED loads and fault containment.
- **Preconditions (Given):** Valid factory LED lamps (and approved retrofit LED where supported) installed; supply corners 9 V, 12 V, 13.5 V and 16 V; ambient/board temperatures -20, +25 and +70 degC (illustrative); PWM duty sweep from minimum to 100 % (illustrative).
- **Trigger (When):** Lamps are switched on and off and dimmed across the corners; cold diagnosis runs on configured channels.
- **Expected Behavior (Then):** No open-load or short DTC is stored for any valid load in any corner; cold-diagnosis test pulses produce no visible glow or flicker on LED lamps; DIAG publishes normal status. In the fault-containment run, one channel open circuit is injected and only that channel is degraded while all unrelated channels continue.
- **Fault Injection:** Open circuit on one non-critical channel; open circuit and short on different channels; cold-diagnosis ghost-glow check in a dark room.
- **Recovery:** Failing channel recovers/heals after repair and clear; unrelated channels never change state; cold-diagnosis configuration can be disabled for LED-coded channels without breaking hot diagnosis.
- **Linked Requirements:** REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-003, REQ-LIGHT-DIAG-011; PP-BODY-002.

#### SCN-LIGHT-DIAG-003: DTC reading, clearing and UDS access control

- **Scenario ID and Title:** SCN-LIGHT-DIAG-003 - DTC reading, clearing and UDS access control.
- **Preconditions (Given):** At least one stored DTC (e.g. low-beam open circuit with snapshot); ECU reachable by diagnostic tester over CAN FD (ISO-TP) or LIN (UDSonLIN); vehicle standstill.
- **Trigger (When):** Tester enters extended session (0x10), reads DTCs with 0x19, reads live data with 0x22, attempts a protected action without security unlock, unlocks with 0x27/0x29, clears DTCs with 0x14, and disconnects.
- **Expected Behavior (Then):** 0x19 returns the DTC, status and snapshot data; 0x22 returns valid supply, temperature and channel data; the protected action without unlock returns NRC 0x33 and performs no action; after unlock 0x14 clears the configured DTC group; after disconnect S3Server timeout returns to default session and any actuator control ends; safety lighting is unaffected throughout.
- **Fault Injection:** Repeated wrong security keys (lockout NRC 0x36/0x37); clear while fault still present (DTC re-sets on next confirmed monitor cycle); 0x2F actuator test followed by tester disconnect.
- **Recovery:** Security lockout timer expires; a valid key unlocks within the allowed attempts; DTC remains or re-sets as appropriate; channel ownership returns to BEAM/TURN after session timeout; no lamp remains in diagnostic override.
- **Linked Requirements:** REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012; upstream REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014.

#### SCN-LIGHT-DIAG-004: Thermal derating and thermal shutdown

- **Scenario ID and Title:** SCN-LIGHT-DIAG-004 - Thermal derating and thermal shutdown.
- **Preconditions (Given):** Low beam and position lamps ON, welcome animation optionally active, temperature initially 25 degC; controlled chamber/board heating and driver load available.
- **Trigger (When):** Board/driver temperature rises slowly through the derating band to the shutdown threshold and then cools down; in a second run the retry limit is exhausted.
- **Expected Behavior (Then):** Between derating start and shutdown threshold the allowed current falls linearly, non-critical loads are reduced first, critical lamps are held at or above the 30 % floor (illustrative) and no DTC is set; at the shutdown threshold affected channels switch off (or enter configured limp-home) within 100 ms (illustrative), the thermal shutdown DTC is stored; after sufficient cool-down below hysteresis the channels restart while retries remain; after the retry limit the state latches until power cycle/service clear.
- **Fault Injection:** NTC open/invalid; die-temperature readback invalid; temperature rise while the first sensor is invalid.
- **Recovery:** With one invalid sensor DIAG uses the remaining sensor (or a conservative 50 % fixed derating if both invalid) and stores a sensor/plausibility DTC; on cool-down and valid sensors normal derating/normal operation resumes according to the state machine; latched fault clears only on power cycle or service clear.
- **Linked Requirements:** REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006, REQ-LIGHT-DIAG-011; upstream REQ-BODY-SYS-027.

#### SCN-LIGHT-DIAG-005: Supply-voltage excursion and diagnostic freeze

- **Scenario ID and Title:** SCN-LIGHT-DIAG-005 - Supply-voltage excursion and diagnostic freeze.
- **Preconditions (Given):** Lamps ON (low beam, position, turn active in separate runs), initial supply 13.5 V, DIAG supply monitor and lamp monitors active.
- **Trigger (When):** Supply is swept to 9 V (lower limit of ISO 16750-2:2023 code C), through a cold-crank dip, to above 16 V, below the 6.5 V keep-alive threshold and above the 18 V cut-off (illustrative, REQ-BODY-EXT-026/032), then back to nominal.
- **Expected Behavior (Then):** Within 9-16 V the supply classification is NORMAL or the configured warning class and lamp diagnostics remain active without false DTCs; outside 9-16 V lamp diagnostics and DTC setting are frozen and the supply status is published; below 6.5 V or above the 18 V cut-off outputs go to the safe state and the supply DTC is recorded after recovery; operation resumes only after supply exceeds 9 V for 500 ms (illustrative) with a fresh valid request; no unintended lamp flash occurs at reset/recovery.
- **Fault Injection:** Supply dip below 6.5 V during a flash on-phase; over-voltage above 18 V; KL30 interruption with reset and recovery.
- **Recovery:** Outputs resume cleanly after supply exceeds 9 V for 500 ms (illustrative, REQ-BODY-EXT-026) and a fresh valid request arrives; diagnostic monitors resume and report pass; supply DTC heals per Dem configuration; no false lamp open/short DTC was stored during the excursion.
- **Linked Requirements:** REQ-LIGHT-DIAG-007, REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-011; upstream REQ-BODY-EXT-026, REQ-BODY-EXT-032, REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-BODY-SYS-008, REQ-BODY-SYS-009; SCN-BODY-EXT-017, SCN-BODY-EXT-025.

#### SCN-LIGHT-DIAG-006: End-of-line lamp test routine

- **Scenario ID and Title:** SCN-LIGHT-DIAG-006 - End-of-line lamp test routine.
- **Preconditions (Given):** Vehicle stationary at the EOL station, supply 12.5 V, ECU in extended session, security unlocked, no active safety lamp request, EOL routine enabled.
- **Trigger (When):** The EOL tester starts RoutineControl 0x31 for the lamp test; in a second run the routine is requested without security unlock or while the vehicle speed signal is non-zero.
- **Expected Behavior (Then):** The routine sequences every configured channel/segment at its defined test current/duty, checks measured current/voltage against limits, returns per-channel pass/fail results and stores the production result as configured, then switches all lamps off and restores normal control; the unauthorized or precondition-failed request returns the appropriate NRC (0x33, 0x22) and does not drive any lamp.
- **Fault Injection:** One channel open during the routine (fail result reported, other channels still tested); routine cancelled/timeout; CDD not acknowledging a test command; vehicle speed change during the routine.
- **Recovery:** On cancel, timeout, CDD failure or precondition loss the routine aborts, all outputs switch off, a failure result/NRC is returned and channel ownership returns to BEAM/TURN; a new routine run requires preconditions and security again.
- **Linked Requirements:** REQ-LIGHT-DIAG-010, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012; upstream REQ-BODY-SYS-014, REQ-BODY-SYS-029.

#### SCN-LIGHT-DIAG-007: Redundancy check for critical lamp channels

- **Scenario ID and Title:** SCN-LIGHT-DIAG-007 - Redundancy check for critical lamp channels.
- **Preconditions (Given):** Critical lamp channels (low beam, position, turn, brake) configured; commanded current/duty and measured current available; second feedback path available where fitted.
- **Trigger (When):** With low beam commanded ON the measured current deviates by more than +/-20 % (illustrative) from the expected value for 3 consecutive samples (illustrative); in separate runs the channel is commanded OFF but current keeps flowing (stuck-on), or commanded ON with no current (stuck-off).
- **Expected Behavior (Then):** DIAG confirms the plausibility mismatch, reports the redundancy DTC with snapshot data, and triggers the configured fail-safe reaction (limp-home, fallback lamp or telltale request); the channel is commanded to its safe state through the CDD and, where ASIL B requires, the hardware path; timing and reaction match the configured safety requirement.
- **Fault Injection:** Stuck-on driver output while commanded off; stuck-off output while commanded on; current-sense path offset/gain drift beyond tolerance; second feedback path disagreement.
- **Recovery:** After the fault is removed and the monitor passes again, Dem healing or 0x14 clear removes the DTC; the channel requires a fresh valid request; if the mismatch persists the fault latches and a service action is required.
- **Linked Requirements:** REQ-LIGHT-DIAG-008, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-004, REQ-LIGHT-DIAG-011; upstream REQ-BODY-SYS-027.

#### SCN-LIGHT-DIAG-008: LIN node auto-addressing and rejection of unauthorized re-addressing

- **Scenario ID and Title:** SCN-LIGHT-DIAG-008 - LIN node auto-addressing and rejection of unauthorized re-addressing.
- **Preconditions (Given):** Smart lighting driver on the BCM LIN sub-bus (LIN baseline), vehicle production-locked, supply 12.5 V; a daisy-chain bench with two lamp nodes is available for the node-swap run.
- **Trigger (When):** The LIN cluster wakes after a power-on reset or lamp-node replacement and the BCM assigns logical addresses; in separate runs a node is swapped/duplicated, then after production lock an unauthenticated UDS WriteDataByIdentifier/RoutineControl/InputOutputControl or LIN re-addressing/configuration frame is sent.
- **Expected Behavior (Then):** DIAG accepts the BCM-assigned logical address, verifies the expected node identity, position and node count with the BCM within 500 ms (illustrative) of LIN cluster wake-up and enables address-dependent lamp functions only afterwards; a missing, duplicated or wrong-position node is reported to the BCM with a DTC; unauthenticated addressing, calibration or actuator-state changes after production lock are rejected, the rejection is logged in diagnostic event memory, and diagnostic lamp override is inhibited while the vehicle is moving.
- **Fault Injection:** Node swapped between positions; duplicated address/node; lamp node replaced; unauthenticated LIN re-addressing frame; UDS write/routine/IO-control without security access; write attempt while vehicle speed is non-zero.
- **Recovery:** Re-installing the node in the correct position and repeating discovery restores the correct address mapping; an authenticated session (0x27/0x29) performed under the authorized process unlocks the permitted configuration change; rejected attempts remain logged; no lamp is driven on a wrong address.
- **Linked Requirements:** REQ-LIGHT-DIAG-013, REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012; upstream REQ-BODY-EXT-031, REQ-BODY-EXT-045; SCN-BODY-EXT-024, SCN-BODY-EXT-028.
## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `supervisoryState` | enum INIT/NORMAL/DERATING/THERMAL_SHUTDOWN/RECOVER_WAIT/SUPPLY_FAULT/SENSOR_FAULT/LATCHED_FAULT | Thermal and supply supervisory state |
| `deratingFactor[grp]` | uint8 (0-100 %) | Current ceiling published to BEAM/TURN/WELCOME/CDD |
| `channelFault[ch]` | struct | Fault class, confirmed flag, debounce counter, retry counter |
| `openCounter[ch]`, `shortCounter[ch]`, `plausCounter[ch]` | uint8 | Debounce counters per monitor |
| `supplyFiltered`, `supplyClass` | uint16 (mV) / enum | Filtered KL30 and supply classification |
| `boardTemp`, `dieTemp`, `tempValid` | int16 / bool | Filtered temperatures and validity |
| `retryWindowTimer`, `retryCount` | uint16 / uint8 | Thermal restart retry limit window |
| `shutdownLatched` | bool | Latched fault requiring power cycle/service clear |
| `activeDtcSnapshot[event]` | struct | Snapshot data captured at event confirmation |
| `eolActive`, `eolStep`, `eolResults[]` | bool / uint8 / struct | EOL routine progress and per-channel results |
| `diagSession`, `securityUnlocked` | enum / bool | Mirrors Dcm state for preconditions (Dcm remains the authority) |
| `actuatorOverrideTimer` | uint16 (ms) | Time limit for 0x2F channel override |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Lamp open circuit | Averaged current below threshold or driver open-load flag, debounced | Channel degraded/faulted; telltale request for applicable lamps; DTC with snapshot | BEAM/TURN, Dem, BCM |
| Short to ground / battery | Driver flag or current above threshold, voltage feedback | Channel off within 10 ms (illustrative); retry limit; DTC | CDD, BEAM/TURN, Dem |
| Cold-diagnosis ghost glow risk | Configuration flag / LED variant coding | Disable off-state test pulses for LED-coded channels; hot diagnosis only | Configuration data |
| Thermal derating | Temperature in derating band | Linear current ceiling; non-critical loads first; no DTC | BEAM/TURN/WELCOME/CDD, DID |
| Thermal shutdown | Temperature at/above threshold or driver thermal flag | Channel shutdown/limited limp-home; thermal DTC; hysteresis restart with retry limit | BEAM/TURN/BCM, Dem |
| Supply outside valid window | Filtered voltage and PMIC flags | Freeze lamp diagnostics; safe state beyond cut-offs; DTC after recovery with hysteresis | BEAM/TURN/WELCOME, Dem |
| Temperature sensor invalid | Range/plausibility check | Use remaining sensor or conservative fixed derating; sensor DTC | BEAM/TURN/CDD, Dem |
| Critical lamp plausibility mismatch | Commanded vs measured current, second feedback, debounce | Fail-safe reaction (limp-home/fallback/telltale), DTC | BEAM/TURN/CDD, Dem |
| LED driver link lost | SPI/UART status, fault pin, heartbeat | Safe state, hardware limp-home/failsafe defaults; DTC | BEAM/TURN/CDD, Dem |
| CDD shutdown not acknowledged | Acknowledge/timeout check | Retry once, then hardware safe-state / watchdog reaction; DTC | DEM, safety supervisor |
| RAM/ROM/clock test failure | Startup/post-run self-test | Reset/safe state; outputs off; hardware path only; record reset cause | Dem after restart |
| Diagnostic precondition failure | Standstill/supply/safety-request checks | Reject request with NRC 0x22/0x92/0x93; no lamp action | Dcm/tester |
| Security access failure | Dcm 0x27/0x29 result | Reject protected action with NRC 0x33/0x35/0x36/0x37; count attempts | Dcm/tester |

## 8. Scheduling and Resource Notes

- **Task mapping (illustrative):** current/supply fast checks in the 10 ms fast task (`OsTask_LampFast`); open/short/thermal/plausibility monitors, derating and broadcast in the 20 ms diagnostic task (`OsTask_Diag`, medium-high priority); DTC snapshot packing, lifetime counters and NvM/result storage in the 100 ms slow task; hardware fault ISR in the CDD latches the flag and disables channels with <= 20 us latency before the task-level confirmation.
- **WCET budget:** diagnostic task <= 4 ms per 20 ms cycle (illustrative) for up to 32 channels; thermal/supply filter <= 0.5 ms.
- **Stack/heap:** static buffers only; snapshot data fixed-size; no dynamic memory; EOL result table bounded by the maximum channel count.
- **Reentrancy:** RTE runnables not reentrant; monitor data shared with BEAM/TURN through double-buffered status; `ChannelShutdownCmd` has priority over SWC requests in the CDD and is protected by an exclusive area; hardware flag path is independent of the task scheduling.
- **Safety partitioning:** ASIL B monitor code for critical channels is separated from QM diagnostic service routines (DID handling, non-safety channels) in memory/MPU partitions; the CDD safe-state path is not writable by WELCOME/animation data.
- **Timing base:** GPT-based 10 ms/20 ms ticks; watchdog window aligned with the 10 ms task; DIC/DTC snapshot includes a timestamp derived from the diagnostic task tick counter.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-LIGHT-DIAG-001` monitor gating, debounce counters, derating/shutdown state machine, redundancy comparison, snapshot packing, preconditions; static analysis and MC/DC coverage for ASIL B parts (ISO 26262-6) | All transitions and guards covered; no false fail on invalid gating; thresholds and hysteresis exact; retry limit enforced; isolation of QM paths |
| Integration | `IT-LIGHT-DIAG-001` Dem event reporting with snapshots, Dcm UDS service hookup, CDD shutdown/derating/ack path, NvM configuration CRC and lifetime counters | Events reach Dem with correct parameters; Dcm requests return correct data/NRCs; shutdown reaches CDD within reaction time; configuration CRC failure handled |
| Bench | `BENCH-LIGHT-DIAG-001` valid-load matrix (halogen, factory LED, approved retrofit LED, emulator; 9/12/13.5/16 V; -20/+25/+70 degC; PWM sweep; dark-room cold-diagnosis check); `BENCH-LIGHT-DIAG-002` thermal derating/shutdown chamber test; `BENCH-LIGHT-DIAG-003` supply sweep and transient test | Zero false DTCs across valid corners; no visible ghost glow; derating curve and shutdown/hysteresis/retry match the requirement; safe-state and hysteresis at supply cut-offs |
| HIL | `HIL-LIGHT-DIAG-001` open/short/stuck-on/stuck-off fault injection with Dem and SWC reactions; `HIL-LIGHT-DIAG-002` UDS sessions/security/DTC read-clear/actuator control; `HIL-LIGHT-DIAG-003` EOL routine with pass/fail and abort cases; `HIL-LIGHT-DIAG-004` redundancy check timing and fail-safe reaction; `HIL-LIGHT-DIAG-005` LIN node discovery/auto-addressing with node-swap/duplicate injection and unauthenticated re-addressing rejection | Detection times within budget (<= 200 ms open, <= 10 ms short shutdown, illustrative); correct distinct DTCs and snapshots; NRCs correct (0x22, 0x33, 0x36, 0x37, 0x92, 0x93); EOL results correct and safe abort; node identity/position verified within 500 ms of wake, unauthorized changes rejected and logged |
| Vehicle / EOL station | Diagnostic tester over CAN FD and LIN, EOL routine on the line, workshop read/clear and actuator test | DTCs readable/clearable; EOL test works at station cycle time; no safety lighting disabled by diagnostics |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-033 (LED open-load and short detection), REQ-BODY-EXT-022 (failure detection/tell-tale); StR-BODY-EXT-005; PP-BODY-002 | REQ-LIGHT-DIAG-001, REQ-LIGHT-DIAG-002, REQ-LIGHT-DIAG-003 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002; SCN-BODY-EXT-023, SCN-BODY-EXT-027 | HIL-LIGHT-DIAG-001, BENCH-LIGHT-DIAG-001 |
| REQ-BODY-EXT-028 (diagnostic services and healing), REQ-BODY-SYS-013 (DTC storage, snapshot, healing); ISO 14229-1 | REQ-LIGHT-DIAG-004 | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-005; SCN-BODY-EXT-027 | HIL-LIGHT-DIAG-002, IT-LIGHT-DIAG-001 |
| REQ-BODY-EXT-034 (thermal protection), REQ-BODY-EXT-035 (dipped-beam failure tell-tale and limp-home), REQ-BODY-SYS-027 | REQ-LIGHT-DIAG-005, REQ-LIGHT-DIAG-006, REQ-LIGHT-DIAG-008 | SCN-LIGHT-DIAG-004, SCN-LIGHT-DIAG-007; SCN-BODY-EXT-023 | BENCH-LIGHT-DIAG-002, HIL-LIGHT-DIAG-004, UT-LIGHT-DIAG-001 |
| REQ-BODY-EXT-026 (low-voltage operation), REQ-BODY-EXT-032 (lamp ECU fail-safe); ISO 16750-2; REQ-BODY-SYS-006..-009 | REQ-LIGHT-DIAG-007 | SCN-LIGHT-DIAG-005; SCN-BODY-EXT-017, SCN-BODY-EXT-025 | BENCH-LIGHT-DIAG-003 |
| REQ-BODY-EXT-028, REQ-BODY-EXT-045; REQ-BODY-SYS-012, REQ-BODY-SYS-014; ISO 14229-1/7, ISO 15765-2 | REQ-LIGHT-DIAG-009, REQ-LIGHT-DIAG-012 | SCN-LIGHT-DIAG-003, SCN-LIGHT-DIAG-006; SCN-BODY-EXT-027, SCN-BODY-EXT-028 | HIL-LIGHT-DIAG-002, HIL-LIGHT-DIAG-003 |
| REQ-BODY-EXT-028, REQ-BODY-EXT-030, REQ-BODY-EXT-045; REQ-BODY-SYS-014, REQ-BODY-SYS-029 | REQ-LIGHT-DIAG-010 | SCN-LIGHT-DIAG-006; SCN-BODY-EXT-027 | HIL-LIGHT-DIAG-003 |
| REQ-BODY-EXT-022, REQ-BODY-EXT-033; REQ-BODY-SYS-021, REQ-BODY-SYS-027 | REQ-LIGHT-DIAG-011 | SCN-LIGHT-DIAG-001, SCN-LIGHT-DIAG-002, SCN-LIGHT-DIAG-004 | HIL-LIGHT-DIAG-001, IT-LIGHT-DIAG-001 |
| REQ-BODY-EXT-031 (LIN node discovery and auto-addressing), REQ-BODY-EXT-045 (diagnostic and re-addressing protection) | REQ-LIGHT-DIAG-013 | SCN-LIGHT-DIAG-008; SCN-BODY-EXT-024, SCN-BODY-EXT-028 | HIL-LIGHT-DIAG-005, HIL-LIGHT-DIAG-002 |
## 11. References

All URLs accessed 2026-12-25.

- ISO 14229-1:2026, UDS application layer: <https://www.iso.org/standard/87962.html>
- ISO 14229-7:2022, UDSonLIN: <https://www.iso.org/standard/81381.html>
- ISO 15765-2, Diagnostic communication over CAN: <https://www.iso.org/standard/66574.html>
- ISO 16750-2:2023, Electrical loads: <https://www.iso.org/standard/76119.html>
- ISO 26262-6:2018, Product development at the software level: <https://www.iso.org/standard/68388.html>
- ISO/SAE 21434:2021, Cybersecurity engineering: <https://www.iso.org/standard/70918.html>
- UN Regulation No. 155, cyber security and CSMS: <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security>
- AUTOSAR SWS Diagnostic Event Manager R20-11: <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf>
- AUTOSAR Classic Platform: <https://www.autosar.org/standards/classic-platform/>
- TI TPS92664-Q1 16-channel LED matrix manager (vendor): <https://www.ti.com/product/TPS92664-Q1>
- onsemi NCV7755 octal high-side driver (vendor): <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf>
- TI SLVAG33 open-load detection application guide (vendor): <https://www.ti.com/lit/pdf/SLVAG33>
- TI TIDA034 open-load detection and limp home in BCM (vendor): <https://www.ti.com/lit/an/tida034/tida034.pdf>
- Body requirements catalogue: [requirements-catalogue.md](../../../book/02-domains/body/04-requirements/requirements-catalogue.md)
- Body traceability overview: [traceability.md](../../../book/02-domains/body/04-requirements/traceability.md)
- Exterior lighting function page: [exterior-lighting.md](../../../book/02-domains/body/03-functions/exterior-lighting.md)
- Exterior lighting deep dive: [exterior-lighting.md](../../../book/02-domains/body/deep-dives/exterior-lighting.md)
- Body interfaces page: [06-interfaces/README.md](../../../book/02-domains/body/06-interfaces/README.md)
- Body diagnostics page: [07-diagnostics/README.md](../../../book/02-domains/body/07-diagnostics/README.md)
- Platform diagnostics: [uds-services.md](../../../book/03-platform/diagnostics/uds-services.md), [dtc-and-dem.md](../../../book/03-platform/diagnostics/dtc-and-dem.md)
- Problem pattern PP-BODY-002: [PP-BODY-002-exterior-led-open-load-false-dtc.md](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)
