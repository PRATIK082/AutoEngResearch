# SWC-VCU-TORQUE: Torque Arbitration, Monitoring and Inverter Torque Command

**SWC ID:** SWC-VCU-TORQUE  
**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**ASIL baseline (illustrative):** ASIL D for torque arbitration, monitoring and safe-state torque cut; QM to ASIL B for comfort-related sub-functions  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Companion pages:** [ECU README](../README.md) - role, variants, safety/security overview; [architecture](../architecture.md) - block diagram, interface catalogue, ASIL decomposition; [working-concept](../working-concept.md) - modes, timing, limp-home, diagnostics; [requirements-trace](../requirements-trace.md) - cross-SWC trace. Upstream domain context: [powertrain domain](../../../book/02-domains/powertrain/README.md), [chassis domain](../../../book/02-domains/chassis/README.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md).

## 1. Purpose and Responsibilities

SWC-VCU-TORQUE runs on ECU-PTW-VCU and owns the torque path of an electrified (BEV or hybrid) powertrain. It turns driver demand, drive-mode selection, ADAS longitudinal requests, chassis stability interventions and regenerative-braking requests into one arbitrated wheel/motor torque request, limits that request by the available energy, thermal, gear and inverter envelope, and sends an E2E-protected torque command to the MCU/traction inverter. It also contains the independent torque monitoring path that compares demanded, commanded and actual torque and forces a safe-state torque cut when a violation is detected.

The component is the supervisory torque function; it is not a motor current controller.

**In scope**

- Acquisition and plausibility checking of the dual-channel accelerator pedal, drive-mode request and brake status (the physical sensor acquisition is done by the IO/BSW layer; plausibility logic is in this SWC).
- Deterministic torque arbitration between driver demand, ADAS longitudinal requests, ESC/TCS torque interventions, brake override, speed limiter and regeneration blend, with a documented priority order.
- Torque envelope limiting against discharge/charge power limits from [SWC-VCU-ENERGY](SWC-VCU-ENERGY.md), thermal derating from [SWC-VCU-THERMAL](SWC-VCU-THERMAL.md), gear/READY enable from [SWC-VCU-GEAR](SWC-VCU-GEAR.md), and the MCU/inverter's reported capability.
- Torque command transmission with AUTOSAR End-to-End (E2E) protection, alive counter and data ID across the CAN FD powertrain bus ([AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf); [AUTOSAR SWS E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-25).
- Independent torque monitoring (a second, separately specified channel that re-checks the functional channel and actual torque) and safe-state torque cut, following the three-level monitoring pattern popularised by the E-Gas concept (Level 1 function, Level 2 function monitoring, Level 3 controller monitoring; [iso26262.academy E-Gas](https://iso26262.academy/features/concepts/e-gas), accessed 2026-12-25).
- Regenerative braking torque blend with friction/virtual brake blending, including zero-crossing handling and cut-off at high state of charge (SOC) or low temperature using the regen limits from SWC-VCU-ENERGY.
- Limp-home torque limiting with driver warning, torque monitor status distribution, DTC/Dem event reporting and diagnostic support data.

**Out of scope**

- Field-oriented motor current control, PWM generation and inverter gate-drive protection (MCU/traction inverter).
- Battery cell monitoring, SOC estimation, contactor drive and isolation measurement (BMS; this SWC consumes their result through SWC-VCU-ENERGY).
- Gear selection, shift-by-wire plausibility and park lock actuation ([SWC-VCU-GEAR](SWC-VCU-GEAR.md)).
- Coolant pump, valve, fan and compressor control ([SWC-VCU-THERMAL](SWC-VCU-THERMAL.md)).
- Friction brake pressure modulation and wheel slip control (ESC/chassis); SWC-VCU-TORQUE reacts to their reduction requests and supplies regenerative torque.
- ADAS perception, planning and longitudinal trajectory generation (ADAS domain controller); SWC-VCU-TORQUE only accepts a bounded, E2E-protected request when arbitration rules allow it.

**Safety relevance (illustrative).** An unintended positive or negative torque can cause unintended acceleration or deceleration. The powertrain safety concept therefore treats "avoid unintended vehicle acceleration/torque" as an ASIL D-level safety goal candidate (illustrative, to be confirmed by a HARA per ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). The VCU is described in industry sources as supporting safety levels up to ASIL D, with multicore microcontrollers, redundant pedal sensors, plausibility checks and failure analysis ([E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25). ASIL values in this page are engineering baselines and must be confirmed by the project HARA.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-PEDAL | IF-VCU-TORQUE-001 `AccelPedal_t` (channel A and B position, sensor status) | IO / SENT or analog acquisition via IoHwAb | 10 ms cyclic *(illustrative)* | Range check, plausibility of channel A vs B; default demand 0 on invalid |
| P-BRAKE | IF-VCU-TORQUE-002 `BrakeStatus_t` (driver brake applied, brake override active) | Hardwired brake switch plus ESC over CAN FD | 10 ms cyclic *(illustrative)* | Timeout supervision 50 ms *(illustrative)*; brake has priority over accelerator |
| P-DRIVEMODE | IF-VCU-TORQUE-003 `DriveMode_t` (Eco, Normal, Sport, custom) | Drive-mode switch / HMI via CAN FD | Event plus 100 ms cyclic *(illustrative)* | Default Normal on invalid or timeout |
| P-ADAS | IF-VCU-TORQUE-004 `LongitudinalRequest_t` (acceleration or torque request, enable, request type) | ADAS domain controller via CAN FD / Ethernet, E2E protected | 20 ms cyclic *(illustrative)* | E2E check; timeout 100 ms *(illustrative)*; accepted only while ADAS arbitration is enabled |
| P-ESC | IF-VCU-TORQUE-005 `TorqueIntervention_t` (torque reduction limit, TCS request, E2E status) | ESC/chassis ECU via CAN FD, E2E protected | 10 ms cyclic *(illustrative)* | Reduction-only intervention with highest actuator priority |
| P-SPEED | IF-VCU-TORQUE-006 `VehicleSpeed_t` / wheel speeds | ESC/chassis ECU or VCU speed estimator | 10 ms cyclic *(illustrative)* | Used for speed limiter, creep and shift/launch coordination |
| P-MCUSTAT | IF-VCU-TORQUE-008 `McuStatus_t` (actual torque, motor speed, available positive/negative torque, derate status, fault flags, E2E status) | MCU/traction inverter via CAN FD, E2E protected | 10 ms cyclic *(illustrative)* | Timeout or invalid triggers torque limitation then safe state |
| P-ENERGY | IF-VCU-TORQUE-009 `PowerLimit_t` (discharge limit, charge/regen limit, SOC, validity) | [SWC-VCU-ENERGY](SWC-VCU-ENERGY.md) internal port | 10 ms cyclic | Conservative default limits on invalid |
| P-THERMAL | IF-VCU-TORQUE-010 `ThermalLimit_t` (derate factor, max torque, validity) | [SWC-VCU-THERMAL](SWC-VCU-THERMAL.md) internal port | 20 ms cyclic *(illustrative)* | Conservative derate on invalid; no silent full-torque fallback |
| P-GEAR | IF-VCU-TORQUE-011 `GearState_t` (gear, READY, park lock state, torque enable, validity) | [SWC-VCU-GEAR](SWC-VCU-GEAR.md) internal port | 10 ms cyclic | Torque enable only for a plausible forward/reverse gear and confirmed READY |
| P-LIMITER | IF-VCU-TORQUE-013 `SpeedLimit_t` (driver-set or intelligent speed limit, active flag) | HMI / gateway via CAN FD or configuration | Event plus 100 ms cyclic *(illustrative)* | Limiter caps positive torque; driver kick-down override is a calibration parameter |
| P-BLEND | IF-VCU-TORQUE-014 `BrakeBlendRequest_t` (regenerative torque share, deceleration target, stability flags) | ESC/chassis ECU via CAN FD, E2E protected | 10 ms cyclic *(illustrative)* | Optional interface; capped by SWC-VCU-ENERGY regen limits |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-TQCMD | IF-VCU-TORQUE-007 `TorqueCommand_t` (target torque, positive/negative limits, enable, control mode, E2E CRC/counter/data ID) | MCU/traction inverter via CAN FD | 10 ms cyclic *(illustrative)* | Safe default: torque 0 Nm, enable false; E2E protected per AUTOSAR E2E profile selected for the bus |
| P-SAFEDIS | IF-VCU-TORQUE-012 `SafetyEnable_t` (independent torque-path enable / safe torque-off request) | MCU/inverter discrete enable input (independent shutdown path) | Event, within FTTI budget | De-energised is the safe state; not routed through the application CAN path |
| P-TQSTAT | IF-VCU-TORQUE-015 `TorqueStatus_t` (monitor status, active limits, derate source, fault reaction, telltale request) | Dem/UDS (via BSW), cluster via Com, other SWCs | 10 ms cyclic and event | QM diagnostic data plus safety status; telltale request to body/cluster |

## 3. Internal Behaviour and State Machine

**Arbitration order (highest to lowest actuator priority).** The exact rules are configuration data, but the baseline contract is:

1. Safe-state torque cut from the independent torque monitor or a crash/fatal-fault input (torque enable removed, torque target 0 Nm).
2. ESC/TCS torque-reduction intervention (reduction or limit only; never increases torque).
3. Brake override: when the brake pedal is applied and accelerator and brake are pressed together, driver positive torque is suppressed and positive demand is limited to 0 Nm; a diagnostic event is recorded.
4. Driver demand (pedal map for the selected drive mode, including creep/launch and speed limiter cap). ADAS longitudinal request replaces or adds to driver demand only while ADAS arbitration is active and the driver is not overriding; this rule is OEM-calibrated and belongs to the functional requirement baseline (illustrative).
5. Regeneration blend request from chassis/brake blending, capped by the charge/regen limit from SWC-VCU-ENERGY and reduced to zero when SOC, temperature or stability limits prohibit regen.

After arbitration the request passes through an envelope limiter (minimum of energy, thermal, gear, speed and MCU capability limits), a rate limiter, and the E2E command encoder. The torque monitor runs in parallel and does not depend on the functional chain's intermediate results.

**Torque arbitration data flow**

```mermaid
flowchart LR
    ESC["ESC or TCS reduction"] --> ARB["Priority arbiter"]
    BRK["Brake override"] --> ARB
    DRV["Driver pedal demand"] --> ARB
    ADAS["ADAS longitudinal request"] --> ARB
    REG["Regen blend request"] --> ARB
    ARB --> ENV["Envelope limiter"]
    ENL["Energy power and regen limits"] --> ENV
    THL["Thermal derating limit"] --> ENV
    GEAR["Gear and READY enable"] --> ENV
    ENV --> RATE["Rate limiter and zero-crossing"]
    RATE --> CMD["E2E torque command"]
    CMD --> MON["Independent torque monitor"]
    MON -.->|"safe torque-off"| SAFE["Safety enable and zero torque"]
    LIM["Speed limiter"] --> ARB
```

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Standby: self-test passed
    Init --> Fault: self-test failed
    Standby --> TorqueEnabled: READY and gear enabled and monitor OK
    TorqueEnabled --> Derated: power or thermal limit active
    Derated --> TorqueEnabled: limits cleared with hysteresis
    TorqueEnabled --> SafeState: monitor trip or fatal input fault or crash
    Derated --> SafeState: monitor trip or fatal input fault or crash
    Standby --> SafeState: monitor trip or fatal input fault
    TorqueEnabled --> Standby: gear P or torque disable
    Derated --> Standby: gear P or torque disable
    SafeState --> Standby: fault cleared and standstill recovery condition met
    SafeState --> Fault: fault persists
    Fault --> Standby: service reset or power cycle
    Fault --> [*]
    note right of SafeState: Torque command 0 Nm, enable off, telltale request
    note right of Derated: Torque limited smoothly, driver informed
```

Debounce and timing baseline (illustrative, calibration parameters): a torque-monitor violation trips after 2 consecutive 10 ms monitor cycles; received signal timeouts are evaluated per signal with the windows in section 2; recovery from `SafeState` needs valid frames for 500 ms, gear P or vehicle standstill, and no active fault; recovery from `Derated` uses hysteresis on the limiting quantity (for example 5 degC or 5% torque margin, illustrative). Emergency shutdown must complete within the FTTI budget allocated by the safety concept (see [architecture.md](../architecture.md), section 5; illustrative FTTI budget 50 ms).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    actor D as Driver
    participant P as Pedal sensors
    participant T as SWC-VCU-TORQUE
    participant E as SWC-VCU-ENERGY
    participant H as SWC-VCU-THERMAL
    participant X as ADAS and ESC
    participant M as Torque monitor
    participant I as MCU inverter

    D->>P: Press accelerator
    P->>T: Channel A and B positions
    T->>T: Plausibility check and torque map
    E->>T: Discharge and regen limits
    H->>T: Thermal derating limit
    X->>T: E2E longitudinal or intervention request
    T->>T: Arbitrate, limit and rate-limit torque
    T->>M: Copy of demanded torque and envelope
    T->>I: E2E-protected torque command
    I-->>T: Actual torque, speed and derate status
    I-->>M: Actual torque feedback
    M->>M: Compare demand, command and actual torque
    alt Monitor detects a violation
        M->>I: De-assert safety enable
        M->>T: Fault reaction request
        T->>I: Zero torque command, enable off
        T-->>D: Warning and telltale request
    else Torque within tolerance
        I-->>T: Torque tracking confirmed
        T-->>D: Normal drive torque
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-VCU-TORQUE-001 Driver torque request and launch | READY, gear D, driver presses accelerator | Pedal plausibility check, torque map lookup, envelope limiting, E2E torque command to MCU, closed-loop tracking check | Wheel torque follows demand within tolerance; monitor remains armed |
| UC-VCU-TORQUE-002 ADAS longitudinal request arbitration | ADAS requests acceleration or deceleration while arbitration is enabled | Request validated with E2E, compared with driver demand and safety interventions, limited by envelope, sent to MCU | ADAS request is executed only inside arbitration rules; driver override stays possible |
| UC-VCU-TORQUE-003 ESC/TCS intervention and brake override | ESC requests torque reduction or brake pedal pressed while accelerator held | Reduction limit or zero-torque override applied before envelope; DTC stored if a plausibility conflict exists | Torque respects stability request; brake override wins over pedal demand |
| UC-VCU-TORQUE-004 Regenerative braking blend | Driver lifts off or brake blend request arrives with regen allowed | Regen request capped by SOC/temperature/charge limits, blended through zero crossing, friction brake shares the remainder | Smooth deceleration; regen stops at limits without torque step |
| UC-VCU-TORQUE-005 Safe-state torque cut on monitor fault | Monitor detects implausible torque or a fatal input fault | Command set to 0 Nm, enable removed, independent safety enable de-asserted, telltale requested, Dem event stored | No positive or negative drive torque; function locked until recovery conditions met |
| UC-VCU-TORQUE-006 Limp-home torque limiting | Inverter or thermal fault reduces available torque | Available torque limit applied, driver warned, speed/acceleration limited, recovery checked with hysteresis | Reduced but controlled mobility; fault recorded and visible |

### UC-VCU-TORQUE-001 - Driver torque request and launch

- **Actor(s):** Driver (primary); pedal sensors, MCU/inverter, SWC-VCU-ENERGY, SWC-VCU-THERMAL, SWC-VCU-GEAR (supporting).
- **Goal:** Deliver driver-requested wheel torque smoothly and safely when the vehicle is READY.
- **Preconditions:** ECU self-test passed, torque monitor armed, gear D selected and confirmed, HV bus READY, no active brake override or stability intervention, pedal channels plausible.
- **Trigger:** Accelerator pedal moved from rest.
- **Main Success Scenario:**
  1. SWC-VCU-TORQUE reads both pedal channels and confirms plausibility.
  2. It selects the torque map for the active drive mode and computes driver demand.
  3. It applies the minimum of energy, thermal, gear and MCU capability limits and a rate limiter.
  4. It encodes and transmits the E2E-protected torque command every 10 ms (illustrative).
  5. It compares MCU actual torque with the command and keeps the monitor satisfied.
  6. It publishes torque status for diagnostics and displays.
- **Alternative Scenarios:**
  - **A1 - Creep/launch at standstill:** brake released, gear D, no pedal; a calibrated creep torque is applied with the same limiting and monitoring path.
  - **A2 - Speed limiter active:** positive demand is capped at the limiter; kick-down override follows the calibrated rule.
  - **A3 - Drive mode change:** map changes on the next cycle with rate limiting so no torque step occurs.
- **Fault Scenarios:**
  - **F1 - Pedal channel disagreement:** see SCN-VCU-TORQUE-004; torque demand falls back to 0 Nm and a DTC is stored.
- **Postconditions:**
  - Success: torque tracks demand within tolerance; monitor healthy; status published.
  - Failure / degraded: torque reduced or cut; driver informed; fault recorded.
- **Linked Requirements and Scenarios:** REQ-VCU-TORQUE-001, REQ-VCU-TORQUE-003, REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-012, REQ-VCU-TORQUE-018; SCN-VCU-TORQUE-001.

### UC-VCU-TORQUE-005 - Safe-state torque cut on monitor fault

- **Actor(s):** Service technician or driver (indirect); torque monitor, MCU/inverter, cluster (supporting).
- **Goal:** Remove drive torque within the fault-tolerant time interval after a detected torque-path violation and keep the vehicle in a defined safe state.
- **Preconditions:** Vehicle in READY and moving or stationary; torque path active; monitor armed.
- **Trigger:** Torque monitor detects actual torque outside the permitted envelope, a stuck/invalid pedal, an E2E failure pattern or a monitor self-check failure.
- **Main Success Scenario:**
  1. Monitor classifies the fault and asserts the safe-state request within one monitor cycle.
  2. SWC-VCU-TORQUE sets torque command to 0 Nm and enable false.
  3. The independent safety enable to the MCU/inverter is de-asserted.
  4. The driver receives a telltale and warning request; Dem records the DTC with freeze-frame data.
  5. Torque remains at 0 Nm until recovery conditions are met.
- **Alternative Scenarios:**
  - **A1 - Fault during charging or standstill:** no drive torque is enabled; safe state is maintained without nuisance warning if configured.
- **Fault Scenarios:**
  - **F1 - Monitor path itself fails:** Level 3-style controller monitoring (watchdog, question-and-answer, lockstep) resets or holds the ECU in safe state.
  - **F2 - CAN path unavailable:** independent hardwired safety enable remains de-asserted; MCU/inverter itself times out torque commands.
- **Postconditions:**
  - Success: zero drive torque and de-asserted safety enable within the FTTI budget; DTC stored.
  - Failure / degraded: if the safe-state path cannot be confirmed, the ECU enters fault lockout and requests HV shutdown through SWC-VCU-ENERGY.
- **Linked Requirements and Scenarios:** REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-009, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-015; SCN-VCU-TORQUE-007.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-VCU-TORQUE-001 | **Accelerator pedal plausibility and demand interpretation.** The SWC shall read both accelerator pedal channels, reject implausible or out-of-range pairs within one 10 ms control cycle, and interpret valid positions into a torque demand using the active drive-mode map. | Pedal plausibility prevents unintended torque from a faulty sensor and is a standard VCU safety mechanism ([E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25). | D | HARA hazard HAZ-VCU-TQ-01 (illustrative); ISO 26262-3 | Unit test, SIL fault injection, HIL pedal fault injection | SCN-VCU-TORQUE-001, SCN-VCU-TORQUE-004, SCN-VCU-TORQUE-005 | Draft |
| REQ-VCU-TORQUE-002 | **Deterministic torque arbitration.** The SWC shall arbitrate torque requests in the priority order safe-state cut, ESC/TCS reduction, brake override, driver demand with ADAS request, regeneration blend and speed limiter, and shall never allow a lower-priority request to increase torque above the winning reduction limit. | A defined arbitration order prevents conflicting requests from producing unintended torque ([AUTOSAR AI Powertrain](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), accessed 2026-12-25). | D | REQ-PWT-TRQ-002 (illustrative, powertrain domain); HAZ-VCU-TQ-02 (illustrative) | SIL and HIL arbitration test, boundary test | SCN-VCU-TORQUE-002, SCN-VCU-TORQUE-003 | Draft |
| REQ-VCU-TORQUE-003 | **Drive-mode torque map selection.** The SWC shall apply the torque map of the selected drive mode (Eco, Normal, Sport or coded custom mode) and shall default to Normal if the mode signal is invalid or timed out. | Drive modes change pedal response and must fail to a defined default. | QM | Engineering assumption; drive-mode function in powertrain domain README | Unit test, HIL | SCN-VCU-TORQUE-001 | Draft |
| REQ-VCU-TORQUE-004 | **Regenerative braking blend.** The SWC shall blend regenerative torque into driver lift-off and brake-blend requests, handle torque zero crossings without a step, and shall cut regen torque when the charge/regen limit from SWC-VCU-ENERGY is zero or lower than the request. | Regeneration affects deceleration stability and battery limits ([MDPI Energies 2025 regen review](https://doi.org/10.3390/en18102422), accessed 2026-12-25). | C | HAZ-VCU-TQ-03 (illustrative); REQ-PWT-TRQ-001 (illustrative) | SIL, HIL, vehicle test on high SOC and cold battery | SCN-VCU-TORQUE-003, SCN-VCU-TORQUE-012 | Draft |
| REQ-VCU-TORQUE-005 | **Speed limiter.** The SWC shall cap positive torque so that vehicle speed does not exceed the active speed limit by more than a calibrated tolerance, and shall record the limiter state for diagnosis. | Speed limiting is a driver-assistance and regulatory function on many markets; implementation is OEM-specific. | QM | Engineering assumption; OEM speed-limiter specification | HIL, vehicle test | SCN-VCU-TORQUE-002 | Draft |
| REQ-VCU-TORQUE-006 | **Torque envelope limiting.** The SWC shall limit the arbitrated request to the minimum of the discharge/charge power limits, thermal derating limits, gear enable, speed limiter and MCU reported capability, and shall apply positive and negative limits independently. | Torque must stay within battery, thermal, gear and inverter capability to avoid damage and unsafe behaviour. | D | REQ-PWT-SAF-002, REQ-PWT-TRQ-010, REQ-PWT-INV-010 (illustrative) | HIL limit matrices, boundary test | SCN-VCU-TORQUE-009, SCN-VCU-TORQUE-011 | Draft |
| REQ-VCU-TORQUE-007 | **E2E-protected torque command.** The SWC shall transmit the torque command to the MCU/inverter every 10 ms (illustrative) with an AUTOSAR E2E profile (CRC, alive counter, data ID) and shall set the command to safe default values when encoding or transmission fails. | E2E protection detects corruption, repetition, loss, delay and masquerade on safety-relevant torque frames ([AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf); [E-Mobility Academy E2E](https://emobility.academy/ev-projects/autosar-e2e-protection), accessed 2026-12-25). | D | REQ-BODY-SYS-021 (E2E pattern); REQ-PWT-IF-001 (illustrative); ISO 26262-6 | E2E conformance test, HIL network fault injection | SCN-VCU-TORQUE-006 | Draft |
| REQ-VCU-TORQUE-008 | **E2E check and timeout handling of received torque requests.** The SWC shall verify E2E status, alive counter and timeout for ADAS, ESC and brake-blend requests and shall fall back to the defined safe reaction (ignore non-safety requests, apply reduction limit or cut torque) when checks fail. | Safety-relevant inputs must be validated before they influence torque. | D | REQ-BODY-SYS-020; ISO 26262-6; AUTOSAR E2E | HIL fault injection, SIL test | SCN-VCU-TORQUE-002, SCN-VCU-TORQUE-006 | Draft |
| REQ-VCU-TORQUE-009 | **Dual-path torque monitoring.** The SWC shall run a separately specified torque monitor on an independent execution path that recalculates permissible torque from pedal, gear, speed and envelope inputs and compares it with the functional command and MCU actual torque, with debounce and fault classification. | An independent monitor is the core mechanism of the E-Gas three-level concept and ASIL decomposition ([iso26262.academy E-Gas](https://iso26262.academy/features/concepts/e-gas), accessed 2026-12-25; ISO 26262-9). | D | HAZ-VCU-TQ-01 (illustrative); ISO 26262-9; E-Gas concept | Analysis (FMEA/DFA), SIL fault injection, HIL | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-010 | Draft |
| REQ-VCU-TORQUE-010 | **Safe-state torque cut.** On a torque-monitor trip, fatal input fault or crash signal, the SWC shall command 0 Nm, remove the torque enable and de-assert the independent safety enable to the MCU/inverter within the allocated FTTI (illustrative budget 50 ms), and shall keep torque disabled until recovery conditions are met. | The safe state for the torque safety goal is zero drive torque plus a disabled independent enable path. | D | ISO 26262-3; REQ-PWT-SAF-002, REQ-PWT-SAF-003 (illustrative); SCN-PWT-SAF-001 | HIL timing measurement, fault injection, fault-tree analysis | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-008, SCN-VCU-TORQUE-011 | Draft |
| REQ-VCU-TORQUE-011 | **Actual torque tracking.** The SWC shall compare the MCU-reported actual torque with the commanded torque, detect deviations above a calibrated threshold with debounce, and classify the fault as monitor-relevant. | Actual torque feedback closes the loop between the torque request and the physical powertrain response. | D | E-Gas Level 2 concept; ISO 26262-6 | HIL torque-deviation injection, SIL | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-009 | Draft |
| REQ-VCU-TORQUE-012 | **Creep, standstill and launch torque.** The SWC shall provide a calibrated creep torque and standstill transition when READY and gear D or R are active, without exceeding the torque envelope and without rolling away opposite to the selected direction. | Low-speed behaviour must be predictable and monitored like any other torque request. | B | Engineering assumption; E-Mobility Academy - VCU | HIL, test-track | SCN-VCU-TORQUE-001 | Draft |
| REQ-VCU-TORQUE-013 | **Brake override.** When the brake pedal is applied, the SWC shall give braking priority over positive driver torque and shall limit positive drive torque to 0 Nm if both accelerator and brake are pressed together (within the calibrated pedal thresholds and debounce). | Brake override mitigates unintended acceleration from pedal misapplication and stuck pedals ([E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25). | D | REQ-PWT-TRQ-002, SCN-PWT-PED-001 (illustrative); ISO 21448 | HIL, test-track | SCN-VCU-TORQUE-005 | Draft |
| REQ-VCU-TORQUE-014 | **MCU liveness and heartbeat.** The SWC shall supervise MCU status frames for timeout, E2E failure and heartbeat loss and shall limit or cut torque according to the fault reaction table within the FTTI. | Loss of the actuator feedback path must not leave torque uncontrolled. | D | ISO 26262-6; REQ-PWT-IF-001 (illustrative) | HIL network and MCU fault injection | SCN-VCU-TORQUE-006, SCN-VCU-TORQUE-011 | Draft |
| REQ-VCU-TORQUE-015 | **Diagnostic reporting and warning.** The SWC shall report torque-path faults to the AUTOSAR Diagnostic Event Manager with freeze-frame data, request the configured telltale/warning via the cluster, and expose monitor status and self-test data to UDS services 0x19, 0x22 and 0x31. | Faults must be visible to the driver and service tester ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25). | QM | REQ-BODY-SYS-013, REQ-BODY-SYS-028; ISO 14229-1:2026 | Diagnostic tester test on HIL | SCN-VCU-TORQUE-013 | Draft |
| REQ-VCU-TORQUE-016 | **Configuration and calibration integrity.** The SWC shall verify the integrity (checksum or signature) of torque maps, thresholds and variant coding at startup and before activation, and shall reject or block access to unauthenticated diagnostic writes and calibration sessions. | Incorrect calibration or tampered parameters can defeat torque safety ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25). | B | REQ-BODY-SYS-016; ISO/SAE 21434:2021; UNECE R155 | Configuration integrity test, security test, negative test | SCN-VCU-TORQUE-013 | Draft |
| REQ-VCU-TORQUE-017 | **Limp-home torque limiting.** On an inverter derate, partial motor fault or thermal fault where full torque is unavailable, the SWC shall apply the reported available torque limit, warn the driver, and maintain a limited-torque mode while the torque monitor remains healthy. | Limp-home preserves controlled mobility instead of an abrupt loss of torque ([E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25). | C | HAZ-VCU-TQ-04 (illustrative); powertrain domain limp-home category | HIL, test-track | SCN-VCU-TORQUE-011 | Draft |
| REQ-VCU-TORQUE-018 | **Torque response time.** The SWC shall update the torque command every 10 ms and reach 90% of a step torque change within 50 ms under normal conditions (illustrative targets, to be allocated from the powertrain response requirement). | Torque timing affects driveability and the FTTI budget. | D | REQ-PWT-TRQ-010, REQ-PWT-SAF-010 (illustrative) | Timing measurement on HIL and vehicle | SCN-VCU-TORQUE-001, SCN-VCU-TORQUE-007 | Draft |

### Scenarios

#### SCN-VCU-TORQUE-001 - Normal launch and driver torque request

- **Scenario ID:** SCN-VCU-TORQUE-001
- **Title:** Normal launch and driver torque request
- **Preconditions:** Vehicle READY, gear D confirmed, brake released, no active fault, pedal channels plausible, monitor armed.
- **Trigger:** Driver presses the accelerator pedal to 30% over 500 ms (illustrative).
- **Expected Behavior:** Torque command updates within one 10 ms cycle, respects all limits, reaches demand within response target, monitor reports healthy, no DTC, no warning.
- **Fault Injection:** None in the nominal run (boundary variant: quick 100% pedal step).
- **Recovery:** Not applicable; torque returns to creep or zero on release.
- **Linked Requirements:** REQ-VCU-TORQUE-001, REQ-VCU-TORQUE-003, REQ-VCU-TORQUE-012, REQ-VCU-TORQUE-018

#### SCN-VCU-TORQUE-002 - ADAS and ESC torque arbitration

- **Scenario ID:** SCN-VCU-TORQUE-002
- **Title:** ADAS and ESC torque arbitration
- **Preconditions:** Vehicle cruising in READY, ADAS longitudinal control enabled, ESC online, driver hands off pedal.
- **Trigger:** ADAS requests +40 Nm while ESC simultaneously requests a torque limit of +100 Nm, then ADAS requests acceleration while ESC requests a reduction to -20 Nm.
- **Expected Behavior:** Arbitrated request never exceeds the reduction limit; ESC reduction wins over ADAS positive request; driver pedal input overrides ADAS per rule; limiter active if speed limit reached; no torque step outside rate limits.
- **Fault Injection:** ESC message delayed by 200 ms (timeout) during the second phase.
- **Recovery:** On ESC timeout the SWC applies the defined fallback (no increase above last valid limitation, DTC for lost ESC signal) and recovers after valid E2E frames return; driver retains torque authority.
- **Linked Requirements:** REQ-VCU-TORQUE-002, REQ-VCU-TORQUE-005, REQ-VCU-TORQUE-008

#### SCN-VCU-TORQUE-003 - Regenerative braking blend

- **Scenario ID:** SCN-VCU-TORQUE-003
- **Title:** Regenerative braking blend
- **Preconditions:** Vehicle moving at 60 km/h, SOC 60%, battery temperature in allowed range, gear D, regen enabled.
- **Trigger:** Driver releases accelerator and applies light brake; brake-blend request arrives from chassis.
- **Expected Behavior:** Positive torque ramps to zero and regen torque blends in smoothly through zero without step; regen torque does not exceed the charge limit from SWC-VCU-ENERGY; friction brake covers the remainder; negative torque is E2E transmitted and tracked.
- **Fault Injection:** Chassis brake-blend request frozen at a non-zero value for 500 ms.
- **Recovery:** SWC-VCU-TORQUE ignores the frozen request after timeout, ramps regen to zero over the calibrated time, keeps driver lift-off regen active and stores a DTC.
- **Linked Requirements:** REQ-VCU-TORQUE-004, REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-008

#### SCN-VCU-TORQUE-004 - Pedal plausibility fault

- **Scenario ID:** SCN-VCU-TORQUE-004
- **Title:** Pedal plausibility fault
- **Preconditions:** Vehicle READY, gear D, accelerator at 25%, both pedal channels valid.
- **Trigger:** Channel A jumps to 85% while channel B stays at 25% (sensor fault), for 100 ms.
- **Expected Behavior:** Plausibility check detects disagreement within one control cycle; torque demand is limited to 0 Nm or a safe creep fallback (per calibration); telltale/warning requested; DTC with freeze frame stored; monitor does not trip if fallback keeps torque inside permitted envelope.
- **Fault Injection:** Channel A open circuit and channel B short to 5 V in separate runs.
- **Recovery:** Pedal demand restored only after both channels are valid for 500 ms with pedal released; DTC remains stored until healing conditions are met.
- **Linked Requirements:** REQ-VCU-TORQUE-001, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-015

#### SCN-VCU-TORQUE-005 - Brake override with accelerator pressed

- **Scenario ID:** SCN-VCU-TORQUE-005
- **Title:** Brake override with accelerator pressed
- **Preconditions:** Vehicle READY, gear D, accelerator pressed to 40%, vehicle moving slowly.
- **Trigger:** Driver presses brake pedal while accelerator remains pressed.
- **Expected Behavior:** Positive drive torque is reduced to 0 Nm within the FTTI budget (illustrative 50 ms) and held at 0 while both pedals are pressed; braking remains available; brake-override status and a DTC are recorded; no unintended acceleration.
- **Fault Injection:** Brake switch stuck open while brake pressure is applied (ESC brake pressure still reports braking).
- **Recovery:** Normal torque resumes after brake is released and pedal is valid; if brake signal plausibility fails, torque is limited to 0 Nm and the vehicle enters a safe state.
- **Linked Requirements:** REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-013

#### SCN-VCU-TORQUE-006 - Torque frame E2E corruption and network loss

- **Scenario ID:** SCN-VCU-TORQUE-006
- **Title:** Torque frame E2E corruption and network loss
- **Preconditions:** Vehicle driving in READY, torque commands flowing at 10 ms cycle, E2E checks active on both ends.
- **Trigger:** Fault injection corrupts CRC on 5 consecutive torque commands to the MCU, then stops transmission for 200 ms.
- **Expected Behavior:** MCU E2E receiver rejects corrupted frames and applies its defined safe reaction (torque to 0 Nm, enable off); VCU detects missing MCU feedback/E2E status, cuts torque, de-asserts safety enable, stores DTC with counter/CRC snapshot and requests warning.
- **Fault Injection:** Frame repetition with old alive counter, masquerade with wrong data ID, and delayed frame outside the configured E2E window.
- **Recovery:** Communication and torque are restored only after valid E2E frames for 500 ms, gear P or standstill and no active fault; the test also confirms repeated faults lead to fault lockout.
- **Linked Requirements:** REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-008, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-014

#### SCN-VCU-TORQUE-007 - Torque monitor trip and safe torque cut

- **Scenario ID:** SCN-VCU-TORQUE-007
- **Title:** Torque monitor trip and safe torque cut
- **Preconditions:** Vehicle accelerating at 50 km/h, demand 80 Nm, actual torque 80 Nm, monitor armed.
- **Trigger:** Fault injection makes the MCU deliver 160 Nm while the command remains 80 Nm (or makes the functional chain command 160 Nm while the monitor's independently calculated limit is 90 Nm).
- **Expected Behavior:** Monitor detects the deviation within its debounce window, asserts safe-state request, torque command becomes 0 Nm with enable off, independent safety enable is de-asserted within the FTTI budget, driver warning is issued, DTC with freeze frame is stored, no positive torque remains.
- **Fault Injection:** Actual torque feedback frozen at 80 Nm while true torque is 160 Nm (feedback fault); functional chain memory corruption injecting a torque offset.
- **Recovery:** Requires valid signals for 500 ms, standstill or gear P, and no active fault; otherwise the ECU stays in safe state/fault lockout until power cycle or service.
- **Linked Requirements:** REQ-VCU-TORQUE-009, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-011, REQ-VCU-TORQUE-018

#### SCN-VCU-TORQUE-008 - Low-voltage brownout during drive

- **Scenario ID:** SCN-VCU-TORQUE-008
- **Title:** Low-voltage brownout during drive
- **Preconditions:** Vehicle driving in READY, torque active, 12 V supply nominal.
- **Trigger:** 12 V rail drops below the operating threshold (for example to 6 V for 100 ms, illustrative) or ECU reset occurs.
- **Expected Behavior:** No unintended torque spike during the dip or reset; SBC/ECU reset forces torque command to 0 Nm and safety enable off (safe default); after supply recovery the ECU restarts, runs self-test, and does not re-enable torque without READY sequence; DTC for undervoltage stored.
- **Fault Injection:** Supply ramp 9 V to 5 V to 12 V; cold-crank profile.
- **Recovery:** Automatic restart with torque disabled; driver must reselect READY; DTC stored after recovery.
- **Linked Requirements:** REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-015

#### SCN-VCU-TORQUE-009 - Thermal or power derating

- **Scenario ID:** SCN-VCU-TORQUE-009
- **Title:** Thermal or power derating
- **Preconditions:** Vehicle driving at steady speed, thermal and power limits valid and non-binding.
- **Trigger:** SWC-VCU-THERMAL reports a staged derating limit because coolant temperature rises above the first threshold; later SWC-VCU-ENERGY reduces the discharge limit as SOC falls.
- **Expected Behavior:** Torque limit follows the minimum limit with smooth rate limiting; driver is warned at the configured derate level; monitor confirms actual torque stays within the reduced envelope; no abrupt loss of torque.
- **Fault Injection:** Thermal derating message becomes stale or invalid.
- **Recovery:** On invalid thermal message the SWC applies a conservative default derate and stores a DTC; limits recover with hysteresis once temperature/power returns below the release threshold.
- **Linked Requirements:** REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-011

#### SCN-VCU-TORQUE-010 - Power-up self-test and wake

- **Scenario ID:** SCN-VCU-TORQUE-010
- **Title:** Power-up self-test and wake
- **Preconditions:** Vehicle asleep, KL15 off, ECU in low-power sleep.
- **Trigger:** Wake event (ignition/start request or CAN wake frame) starts the ECU.
- **Expected Behavior:** ECU boots, runs RAM/ROM/clock and monitor self-tests before enabling the torque path; torque command stays 0 Nm and safety enable de-asserted until self-tests pass, BMS/MCU handshakes complete and gear/READY conditions are met; no torque at wake.
- **Fault Injection:** Self-test failure injected (torque monitor checksum mismatch) on one wake cycle.
- **Recovery:** Failed self-test blocks torque enable and stores DTC; next successful boot after fault cleared restores Standby and normal READY sequence.
- **Linked Requirements:** REQ-VCU-TORQUE-009, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-015

#### SCN-VCU-TORQUE-011 - Inverter fault and limp-home

- **Scenario ID:** SCN-VCU-TORQUE-011
- **Title:** Inverter fault and limp-home
- **Preconditions:** Vehicle driving at 40 km/h, inverter healthy, no derate.
- **Trigger:** MCU reports an over-temperature or gate-driver fault and advertises 30% available torque (illustrative).
- **Expected Behavior:** SWC-VCU-TORQUE applies the available torque limit, enters Derated/limp-home, requests driver warning, keeps torque monitor active; if the MCU subsequently reports zero safe torque capability, torque is cut and the vehicle coasts to a stop without unintended torque.
- **Fault Injection:** MCU stops sending status frames while still applying torque; separate run with MCU stuck at a fixed torque command.
- **Recovery:** After MCU status frames are valid for 500 ms and the fault clears, torque is restored with hysteresis; a persistent fault requires service and stores DTC.
- **Linked Requirements:** REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-014, REQ-VCU-TORQUE-017

#### SCN-VCU-TORQUE-012 - Regen at high SOC or low temperature

- **Scenario ID:** SCN-VCU-TORQUE-012
- **Title:** Regen at high SOC or low temperature
- **Preconditions:** Vehicle decelerating from 50 km/h, battery SOC 98% or cell temperature below the charge-acceptance threshold (boundary case).
- **Trigger:** Driver lifts off and applies brake; SWC-VCU-ENERGY publishes a near-zero or zero regen limit.
- **Expected Behavior:** SWC-VCU-TORQUE limits regen torque to the published limit (including zero), blends torque smoothly to friction braking without a step or unintended acceleration, monitor remains satisfied, no DTC.
- **Fault Injection:** Regen limit suddenly changes from 40 Nm to 0 Nm in one cycle (limit-step fault/edge case).
- **Recovery:** Once battery temperature/SOC allows regen, the regen limit returns with hysteresis and blend resumes smoothly.
- **Linked Requirements:** REQ-VCU-TORQUE-004, REQ-VCU-TORQUE-006

#### SCN-VCU-TORQUE-013 - Diagnostics read-out of torque monitor DTC

- **Scenario ID:** SCN-VCU-TORQUE-013
- **Title:** Diagnostics read-out of torque monitor DTC
- **Preconditions:** Vehicle stationary, one torque-monitor DTC stored with freeze frame; diagnostic tester connected via CAN FD/ISO-TP or DoIP.
- **Trigger:** Tester sends UDS 0x19 (ReadDTCInformation), 0x22 (ReadDataByIdentifier for monitor status/live counters), a 0x27 SecurityAccess request and 0x14 (ClearDiagnosticInformation).
- **Expected Behavior:** 0x19 returns DTC, status byte and snapshot; 0x22 returns monitor status; protected routines/writes require successful 0x27; 0x14 clears only after security access and stable vehicle conditions; all responses follow ISO 14229-1 timing.
- **Fault Injection:** Tester sends 0x2E write to a safety-critical calibration DID without security access, and a 0x31 routine start with invalid conditions.
- **Recovery:** Negative response codes are returned; no calibration or state change occurs; the failed attempts are logged.
- **Linked Requirements:** REQ-VCU-TORQUE-015, REQ-VCU-TORQUE-016

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Range / type (illustrative) | Producer |
|---|---|---|---|
| `stPedalDemand` | Plausible driver torque demand | Nm, signed | Pedal plausibility |
| `stArbitratedTorque` | Result of priority arbitration | Nm, signed | Arbiter |
| `stTorqueLimitPos` / `stTorqueLimitNeg` | Envelope limits from energy, thermal, gear, speed and MCU | Nm | Envelope limiter |
| `stTorqueCmd` | E2E-encoded command value | Nm, signed | Command encoder |
| `stMonitorStatus` | Monitor result: OK, warning, trip | Enum | Torque monitor |
| `stMonitorTripCnt` | Consecutive monitor violations | 0..15 | Torque monitor |
| `stE2eStatus` | E2E receiver status for inputs | Enum per signal | E2E wrapper |
| `stSafeStateActive` | Safe-state latch | Boolean | Monitor/fault reaction |
| `stDerateSource` | Active derating source bitmask | Bitmask | Limiter |
| `stLimpHomeLevel` | Active limp-home level | Enum | Fault reaction |
| `stPedalPlausCnt` | Pedal plausibility debounce counter | 0..255 | Pedal plausibility |

**Error detection and reaction table**

| Fault | Detection | Local reaction | Safe state / output | Recovery | DTC (illustrative class) |
|---|---|---|---|---|---|
| Pedal channel disagreement or out-of-range | Cross-channel comparison and range check in 10 ms task | Demand to 0 Nm, warning request | Torque command 0 Nm, enable off if persistent | Pedal released and valid for 500 ms | Torque pedal plausibility |
| Brake override conflict | Brake status plus pedal comparison, debounce | Positive torque to 0 Nm | Torque command 0 Nm while conflict persists | Brake released | Brake override event |
| ADAS E2E/timeout | E2E status and timeout supervision | Ignore request, fall back to driver demand; log | Torque remains limited to driver demand | Valid E2E frames for 500 ms | ADAS signal invalid |
| ESC E2E/timeout | E2E status and timeout supervision | Hold/reduce torque per safe reaction table | No increase above last valid limit; warning | Valid frames for 500 ms | ESC signal invalid |
| MCU status timeout / E2E failure | Heartbeat and E2E check | Cut torque, de-assert safety enable | Zero torque, enable off | Valid frames and standstill/P | MCU communication fault |
| Actual torque deviation | Monitor comparison against command/envelope | Monitor trip | Zero torque, safety enable off | Standstill/P and 500 ms valid, else lockout | Torque monitor fault |
| Functional command outside permitted torque | Independent monitor recalculation | Monitor trip | Zero torque, safety enable off | Standstill/P and 500 ms valid, else lockout | Torque monitor fault |
| Thermal derate message invalid | Validity flag/age check | Conservative default derate | Limited torque, warning | Valid message and hysteresis | Thermal signal invalid |
| Energy limit message invalid | Validity flag/age check | Conservative default limits | Limited torque | Valid message and hysteresis | Energy signal invalid |
| ECU undervoltage/reset | SBC voltage monitor; EcuM reset cause | Reset, outputs to safe default | Torque 0 Nm, enable off during reset and restart | READY sequence required | Undervoltage |
| Watchdog / lockstep / Q&A failure | AUTOSAR WdgM, hardware lockstep, Level 3 monitoring | Reset or safe-state hardware path | Independent safety enable de-asserted | Power cycle / service | ECU internal fault |
| Configuration/calibration integrity failure | Startup checksum/signature check | Block torque enable, warning | Torque disabled | Re-flash or authenticated repair | Configuration fault |
| Crash signal | Hardwired/network crash input | Torque cut, request HV shutdown via ENERGY | Zero torque, enable off | Service reset | Crash event |

## 8. Scheduling and Resource Notes

All periods, budgets and memory sizes are **illustrative engineering assumptions** until allocated in the technical safety concept and timing analysis.

| Task | Period | Priority | WCET budget (illustrative) | Core / partition | ASIL |
|---|---|---|---|---|---|
| `Tq_Monitor_Main` | 10 ms | Highest application priority | 2 ms | Lockstep core 0 / safety partition | D |
| `Tq_Shutdown` | Event (monitor trip, crash, WdgM) | Above all cyclic tasks | 1 ms | Safety partition / hardware path | D |
| `Tq_Main` | 10 ms | High | 5 ms | Core 1 / ASIL D partition | D |
| `Tq_E2E_Rx` | 10 ms | High | 1 ms | Core 1 | D |
| `Tq_Diag` | 20 ms | Medium | 2 ms | Core 1 | QM |

- **OS:** AUTOSAR OS with memory protection and timing protection; safety tasks and the monitor path run in separate memory partitions with MPU protection (freedom from interference, ISO 26262-6 / ISO 26262-9; [AUTOSAR CP OS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf), accessed 2026-12-25).
- **Watchdog:** AUTOSAR Watchdog Manager (WdgM) supervises alive, deadline and logical supervision of the torque tasks; window watchdog in the SBC provides an independent hardware reset path ([AUTOSAR WdgM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), accessed 2026-12-25).
- **Memory:** no dynamic allocation after startup; torque map and calibration data in NvM/Flash with integrity check; stack sizes to be measured and verified.
- **Timing:** command end-to-end latency from pedal sample to MCU command output must fit the control-loop budget (illustrative: <= 20 ms); safe-state reaction within FTTI (illustrative 50 ms).
- **Data consistency:** torque values exchanged between cores through Ioc with exclusive areas; command encoding and monitor comparison use consistent snapshots.

## 9. Verification

| Level | Method | Coverage / acceptance (illustrative) |
|---|---|---|
| Unit | Requirement-based unit tests, boundary and back-to-back tests | 100% statement and branch coverage; MC/DC for the monitor and arbitration decisions; no dynamic allocation; MISRA C:2025 / MISRA C++:2023 analysis |
| SIL | Model- and code-level simulation with fault injection (pedal, E2E, torque deviation, timing) | All linked scenarios executed; torque responses within response-time and envelope targets |
| Interface / integration | E2E conformance test against the AUTOSAR E2E specification; CAN FD bus timing and timeout tests; cross-SWC port tests | E2E error patterns (corruption, repetition, loss, delay, masquerade) detected; port timing verified |
| HIL | Full powertrain HIL with MCU, BMS and pedal models; fault injection on power supply, CAN, sensors and actuators; diagnostic tester with CANoe ([Vector CANoe](https://www.vector.com/int/en/products/products-a-z/software/canoe/), accessed 2026-12-25) | All torque scenarios pass; safe-state reaction measured within FTTI; DTCs and freeze frames verified; UDS services verified |
| Analysis | FMEA, dependent failure analysis (DFA), fault-tree analysis, timing analysis, freedom-from-interference analysis | Common-cause failures of function and monitor paths are controlled; independence argument documented |
| Vehicle | Test-track and road tests for creep, launch, regen, brake override, limiter and limp-home | Driver-perceived torque behaviour within targets; no unintended torque across the test matrix |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (verification work product) |
|---|---|---|---|
| REQ-PWT-TRQ-001 (illustrative powertrain domain) | REQ-VCU-TORQUE-001, REQ-VCU-TORQUE-004, REQ-VCU-TORQUE-018 | SCN-VCU-TORQUE-001, SCN-VCU-TORQUE-003 | TEST-VCU-TORQUE-001 |
| REQ-PWT-TRQ-002 (illustrative) | REQ-VCU-TORQUE-002, REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-013 | SCN-VCU-TORQUE-002, SCN-VCU-TORQUE-005 | TEST-VCU-TORQUE-002 |
| REQ-PWT-SAF-001, REQ-PWT-SAF-002, REQ-PWT-SAF-003 (illustrative) | REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-009, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-011 | SCN-VCU-TORQUE-007, SCN-VCU-TORQUE-011 | TEST-VCU-TORQUE-007 |
| REQ-PWT-TRQ-010, REQ-PWT-SAF-010 (illustrative) | REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-018 | SCN-VCU-TORQUE-006, SCN-VCU-TORQUE-007 | TEST-VCU-TORQUE-006 |
| REQ-PWT-INV-010 (illustrative) | REQ-VCU-TORQUE-006, REQ-VCU-TORQUE-009, REQ-VCU-TORQUE-011 | SCN-VCU-TORQUE-009, SCN-VCU-TORQUE-011 | TEST-VCU-TORQUE-009 |
| REQ-PWT-IF-001 (illustrative) | REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-008, REQ-VCU-TORQUE-014 | SCN-VCU-TORQUE-006 | TEST-VCU-TORQUE-006 |
| REQ-BODY-SYS-020 (signal timeout and invalid-value handling) | REQ-VCU-TORQUE-008, REQ-VCU-TORQUE-014 | SCN-BODY-SYS-020, SCN-VCU-TORQUE-006 | TEST-VCU-TORQUE-006 |
| REQ-BODY-SYS-021 (E2E protection of safety-related signals) | REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-008 | SCN-BODY-SYS-021, SCN-VCU-TORQUE-006 | TEST-VCU-TORQUE-006 |
| REQ-BODY-SYS-013, REQ-BODY-SYS-028 (DTC and telltale) | REQ-VCU-TORQUE-015 | SCN-VCU-TORQUE-013 | TEST-VCU-TORQUE-013 |
| REQ-BODY-SYS-016 (cybersecurity), ISO/SAE 21434, UNECE R155 | REQ-VCU-TORQUE-016 | SCN-VCU-TORQUE-013 | TEST-VCU-TORQUE-013 |
| ISO 26262-3 HARA (HAZ-VCU-TQ-01, -02, -03, -04, illustrative) | REQ-VCU-TORQUE-001, REQ-VCU-TORQUE-002, REQ-VCU-TORQUE-009, REQ-VCU-TORQUE-010, REQ-VCU-TORQUE-013 | SCN-VCU-TORQUE-004, SCN-VCU-TORQUE-005, SCN-VCU-TORQUE-007 | TEST-VCU-TORQUE-007 |

Upstream `REQ-PWT-*` identifiers are proposed, illustrative identifiers in the [powertrain domain README](../../../book/02-domains/powertrain/README.md) sections 6 and 7; they are not yet approved requirement records. The full cross-SWC trace and coverage summary is in [requirements-trace.md](../requirements-trace.md).

## 11. References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform overview. https://www.autosar.org/standards/classic-platform/
2. AUTOSAR CP - Explanation of Application Interfaces of the Powertrain Engine Domain, R23-11. https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf
3. AUTOSAR FO - E2E Protocol Specification, R22-11. https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
4. AUTOSAR CP - Specification of SW-C End-to-End Communication Protection Library, R26-11. https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
5. AUTOSAR CP - Specification of Watchdog Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf
6. AUTOSAR CP - Specification of Operating System, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf
7. AUTOSAR CP - Explanation of Layered Software Architecture, R25-11. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf
8. ISO - ISO 26262-3:2018 Road vehicles - Functional safety - Part 3: Concept phase. https://www.iso.org/standard/68385.html
9. ISO - ISO 26262-6:2018 Part 6: Product development at the software level. https://www.iso.org/standard/68388.html
10. ISO - ISO 26262-9:2018 Part 9: ASIL-oriented and safety-oriented analyses. https://www.iso.org/standard/68391.html
11. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
12. ISO - ISO 21448:2022 Road vehicles - Safety of the intended functionality. https://www.iso.org/standard/77490.html
13. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
14. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2: Transport protocol and network layer services. https://www.iso.org/standard/84211.html
15. ISO - ISO 11898-2:2026 CAN - Part 2: High-speed physical medium attachment sublayer. https://www.iso.org/standard/90697.html
16. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
17. E-Mobility Academy - AUTOSAR End-to-End (E2E) Protection for Safety-Relevant Signals. https://emobility.academy/ev-projects/autosar-e2e-protection
18. iso26262.academy - E-Gas Monitoring Concept. https://iso26262.academy/features/concepts/e-gas
19. MDPI Modelling 2(4):38 (2021) - Software Architecture Modeling of AUTOSAR-Based Multi-Core Mixed-Critical Electric Powertrain Controller. https://www.mdpi.com/2673-3951/2/4/38
20. IEEE ITEC-India 2019 - Functional Safety Development of Motor Control Unit for Electric Vehicles. https://doi.org/10.1109/itec-india48457.2019.itecindia2019-270
21. MDPI Energies 18(10):2422 (2025) - Regenerative Braking Systems in Electric Vehicles: A Comprehensive Review. https://doi.org/10.3390/en18102422
22. Infineon - AURIX TC3x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx
23. Vector - CANoe test tool. https://www.vector.com/int/en/products/products-a-z/software/canoe/
24. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
25. Powertrain domain README (repository). ../../../book/02-domains/powertrain/README.md
