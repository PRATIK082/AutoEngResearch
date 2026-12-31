# SWC-ZC-POWER: Zonal Power Distribution and Power Mode Control

**SWC ID:** SWC-ZC-POWER  
**ECU:** [ECU-ZONE-ZCU](../README.md)  
**Partitions:** P1 Classic AUTOSAR body/QM (power-mode manager, load shedding, battery monitoring) and P2 safety partition (eFuse monitoring and shutdown safety element) - see [architecture](../architecture.md)  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-ZC-POWER runs on the zonal controller and owns the zone's **power distribution and power-mode behaviour**: it controls the smart eFuse / load-switch array, monitors current, voltage and temperature per channel, coordinates the zone power modes (OFF, ACC, RUN, CRANK, SLEEP, WAKE), performs load shedding, monitors the battery supply, tracks the zone power budget and implements the software part of the ASIL-decomposed feeder protection.

**It does:** map vehicle power-mode requests to zone power modes; sequence and supervise eFuse/load-switch channels with soft-start, current limit and retry policy; acquire battery status from the battery sensor or local KL30 measurement; detect overcurrent, short circuit, over-temperature and open load; trigger load shedding and power-budget-based derating; request and enforce zone sleep and wake; store faults via Dem and provide fault status for diagnostics; act as the QM part and the P2 safety element of the feeder protection function.

**It does not:** arbitrate the vehicle-level power mode (VCU, BCM or central HPC depending on OEM, `REQ-BODY-SYS-001`); manage the battery (BMS), charging or high-voltage distribution; execute body function logic (lighting, wiper, seat, HVAC strategies belong to SWC-ZC-IO or a central HPC); implement UDS diagnostic services (Dcm/Dem in the BSW); route bus traffic (SWC-ZC-GATEWAY). The driver of each load requests enable/disable through `LoadEnableReq`; SWC-ZC-POWER decides whether the channel may be energised under the current power mode, load-shed level and budget.

**Safety relevance (illustrative).** Loss of power to safety-relevant lighting, wiper or safety ECU feeders, or unintended energisation, is treated as safety-relevant. The baseline assigns ASIL B (illustrative, pending HARA per ISO 26262-3) to the feeder protection requirement and describes an ASIL B(D)+B(D) decomposition of an illustrative ASIL D feeder-protection safety goal: the software monitor/shutdown element in this SWC is one ASIL B(D) element, the independent hardware current-limit/thermal-shutdown path in the eFuse array is the other (ISO 26262-9:2018 clause 5, as cited by `REQ-BODY-SYS-025`; [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25). All other requirements are QM.

**Related pages:** [SWC-ZC-IO](SWC-ZC-IO.md) (load requests and I/O), [SWC-ZC-GATEWAY](SWC-ZC-GATEWAY.md) (network management and wake), [SWC-ZC-UPDATE](SWC-ZC-UPDATE.md) (update power hold), [power modes](../../../book/01-vehicle-ee-architecture/power-modes.md), [domain vs zonal](../../../book/01-vehicle-ee-architecture/domain-vs-zonal.md), [OTA software update platform](../../../book/03-platform/ota/README.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md). The BCM power SWC on the body controller is a sibling allocation of the vehicle power-mode consumer role ([SWC-BCM-PWR](../../bcm/swcs/SWC-BCM-PWR.md)).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-PWR-01 | `IF-ZC-POWER-001` `ZcuPowerModeReq` (uint8 enum: OFF, ACC, RUN, CRANK, SLEEP, WAKE) | SWC-ZC-GATEWAY (routed from BCM / vehicle power-mode manager) | Event on change plus 100 ms cyclic keepalive | Timeout 500 ms (illustrative) -> keep current mode while RUN is still plausible, otherwise SLEEP_PREP; invalid value rejected and DTC set |
| P-PWR-02 | `IF-ZC-POWER-002` `EfuseChannelStatus` (per-channel current, voltage, temperature, fault flags, feedback) | IoHwAb / ADC / SPI driver (eFuse array) | 10 ms | Out-of-range or stale values treated as channel fault; safety element reads the same source independently in P2 |
| P-PWR-03 | `IF-ZC-POWER-003` `BatteryStatus` (voltage, current, SoC, SoH, temperature, valid) | Battery sensor via SWC-ZC-GATEWAY (LIN or CAN) | 100 ms | Timeout 500 ms (illustrative) -> fall back to local KL30 ADC filtered value |
| P-PWR-04 | `IF-ZC-POWER-005` `LoadEnableReq` (channel id, enable/PWM, priority class, requester) | SWC-ZC-IO and other local SWCs | Event plus 100 ms cyclic | Timeout 300 ms (illustrative) -> request invalid, channel goes to its safe default |
| P-PWR-05 | `IF-ZC-POWER-001` `WakeEvent` (wake source id, timestamp) | EcuM / BswM / transceivers | Event | Debounced wake validation (20 ms illustrative) |
| P-PWR-06 | Internal `SafetyFeedback` (heartbeat, safe-state ack, channel inhibit status) | P2 safety element (shared memory) | 10 ms | Heartbeat loss -> QM part assumes protection is hardware-only and stops enabling channels |
| P-PWR-07 | `UpdatePowerHoldReq` (hold active, remaining time) | SWC-ZC-UPDATE | Event plus 1 s renewal | Expired hold releases the veto; maximum hold time enforced |
| P-PWR-08 | `DiagPowerRequest` (0x2F/0x31 channel override, clear latched faults) | Dcm (after 0x27/0x29 and standstill check) | Event | Only accepted in extended session with valid authentication |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-PWR-09 | `IF-ZC-POWER-002` `EfuseChannelCtrl` (enable, PWM duty, current limit, soft-start profile, retry policy) | eFuse driver / IoHwAb | Event plus 20 ms cyclic refresh | Safe default: all channels off; P2 can assert inhibit independently |
| P-PWR-10 | `IF-ZC-POWER-004` `ZonePowerMode` (OFF, ACC, RUN, CRANK, SLEEP, WAKE) | SWC-ZC-IO, SWC-ZC-GATEWAY, SWC-ZC-UPDATE, safety element | Event on change plus 100 ms cyclic | Consumers detect timeout and use their own safe default |
| P-PWR-11 | `IF-ZC-POWER-004` `LoadShedLevel` (NONE, COMFORT_1, COMFORT_2, SAFETY_ONLY) | SWC-ZC-IO, SWC-ZC-GATEWAY, SWC-ZC-UPDATE | Event on change plus 100 ms cyclic | Hysteresis on recovery |
| P-PWR-12 | `BatteryStatusOut` (filtered voltage, SoC, undervoltage flag) | SWC-ZC-GATEWAY (to BCM / energy management), SWC-ZC-UPDATE | 100 ms | Status and validity flag |
| P-PWR-13 | `IF-ZC-POWER-006` `PowerDiagStatus` (fault status, snapshot, channel state, latched flag) | Dem / Dcm | Event plus 100 ms cyclic | Debounced, with snapshot data |
| P-PWR-14 | `UpdatePowerHoldAck` (hold granted, abort request) | SWC-ZC-UPDATE | Event | Abort request issued when battery drops toward the low limit |
| P-PWR-15 | `SafetyChannelCmd` / `SafetyChannelStatus` (E2E-protected) | P2 safety element (shared memory) | 10 ms | Carries channel enable intent and monitor thresholds for the P2 element |

### Data Types

| Data type | Definition | Range / units |
|---|---|---|
| `ZcuPowerModeReq` | Vehicle power-mode request | Enum OFF, ACC, RUN, CRANK, SLEEP, WAKE; validity flag |
| `EfuseChannelStatus` | Per-channel feedback | current 0-30 A, voltage 0-20 V, temperature -40 to 150 degC (illustrative ranges); fault flags: overcurrent, overtemperature, open load, short |
| `EfuseChannelCtrl` | Per-channel command | enable, PWM 0-100 percent, current limit 0-30 A, soft-start 0-500 ms, retry policy |
| `LoadEnableReq` | Load request from a consumer | channel id, enable/PWM, priority class (SAFETY, COMFORT_1, COMFORT_2, KEEP_ALIVE), requester id |
| `ZonePowerMode` | Zone power mode | Enum OFF, ACC, RUN, CRANK, SLEEP, WAKE |
| `LoadShedLevel` | Current shedding level | Enum NONE, COMFORT_1, COMFORT_2, SAFETY_ONLY |
| `BatteryStatus` | Battery condition | voltage 0-18 V, current -1000 to +1000 A, SoC 0-100 percent, SoH 0-100 percent, temperature -40 to 85 degC, valid flag (illustrative ranges) |
| `PowerDiagStatus` | Diagnostic view of a channel | channel id, fault code, latch state, retry count, snapshot fields |

## 3. Internal Behaviour and State Machine

The zone power-mode state machine combines the vehicle power-mode request with local conditions (wake source availability, battery state, load-shed events, update hold). Transition guards are evaluated every 20 ms (illustrative); wake inputs are debounced for 20 ms and sleep preparation uses the network-management no-communication time (5 s) plus a sleep-entry dwell of 1 s (illustrative, `REQ-BODY-SYS-002`).

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Wake: valid wake event
    Wake --> Run: vehicle mode RUN or READY
    Wake --> Acc: vehicle mode ACC
    Wake --> SleepPrep: wake source removed before mode request
    Run --> Crank: crank request and battery OK
    Crank --> Run: crank end or engine running
    Crank --> Degraded: battery below low threshold
    Run --> Acc: vehicle mode ACC
    Acc --> Run: vehicle mode RUN
    Run --> Degraded: feeder fault or overtemperature or low battery
    Degraded --> Run: loads within budget and faults cleared
    Run --> SleepPrep: vehicle mode OFF and no wake
    Acc --> SleepPrep: vehicle mode OFF and no wake
    Degraded --> SleepPrep: vehicle mode OFF and no wake
    SleepPrep --> Wake: wake event during preparation
    SleepPrep --> Sleep: NM no communication and loads off and no update hold
    Sleep --> Wake: wake event
```

**State behaviour (illustrative)**

| State | eFuse groups | Key activity | Exit conditions |
|---|---|---|---|
| Off | All off | Shutdown complete; only SBC wake logic alive | Valid wake event |
| Wake | Safety group off until validated, then soft-started | Validate wake source, restore NvM configuration, start P1, request config CRC check | Vehicle mode request ACC/RUN, or back to SleepPrep |
| Run | Safety and requested comfort groups on | Normal power distribution, protection, budget tracking | Mode ACC/OFF, crank request, fault, low battery |
| Crank | Comfort groups off, safety group on | Shed comfort loads to support cranking; monitor voltage | Crank end, undervoltage -> Degraded |
| Acc | Safety keep-alive and ACC-enabled groups on | Accessory operation; comfort limited per variant | Mode RUN/OFF |
| Degraded | Shed comfort groups per level | Load shedding / derating, fault handling, driver notification | Faults cleared and budget restored -> Run; mode OFF -> SleepPrep |
| SleepPrep | Groups switched off in reverse priority | Park outputs via SWC-ZC-IO, stop NM, store NvM, check update hold | Sleep after timers; wake event returns to Wake |
| Sleep | All off except configured keep-alive channels | Lowest quiescent current; wake monitoring | Wake event -> Wake |

**Load shedding levels (illustrative; thresholds are engineering assumptions)**

| Level | Trigger examples | Shed / derate | Retained |
|---|---|---|---|
| NONE | Normal operation | Nothing | All requested loads |
| COMFORT_1 | Battery voltage below 11.5 V for 2 s, or SoC below 30 percent, or zone budget near limit | Seat heating/ventilation, accessory outlets, ambient/welcome lighting | Safety group, HVAC blower normal, mirror heating |
| COMFORT_2 | Voltage below 10.5 V for 2 s, or SoC below 20 percent, or eFuse temperature near derating threshold | Adds HVAC blower derating, seat features off, mirror heating off unless visibility demand | Safety group (lighting, wiper, defrost/demist, safety ECU supply) |
| SAFETY_ONLY | Cold crank, voltage below 9 V, or thermal shutdown risk | All comfort groups | Safety group; hazard/position keep-alive as configured |

Recovery uses hysteresis: voltage at least 0.5 V above the trigger and SoC at least 5 percentage points above, sustained for 5 s (illustrative). Safety group shedding never happens on a comfort threshold; it only follows the safety concept (for example a confirmed feeder fault or undervoltage below the safety operating limit).

## 4. Sequence Diagram

The sequence shows RUN entry with grouped soft-start, followed by a feeder overcurrent fault:

```mermaid
sequenceDiagram
    participant BCM as Vehicle power manager via gateway
    participant PWR as SWC-ZC-POWER QM
    participant SAFE as P2 safety element
    participant EF as eFuse array
    participant IO as SWC-ZC-IO
    BCM->>PWR: ZcuPowerModeReq RUN
    PWR->>PWR: validate wake state, mode and configuration CRC
    PWR->>SAFE: SafetyChannelCmd enable safety group
    SAFE->>EF: enable safety feeders with soft start
    EF-->>SAFE: current, voltage and temperature feedback
    SAFE-->>PWR: safety group status OK
    PWR->>IO: ZonePowerMode RUN
    PWR->>EF: enable comfort groups in sequence
    EF-->>PWR: inrush and temperature feedback
    PWR->>BCM: status RUN confirmed
    EF-->>SAFE: overcurrent flag on safety lighting feeder
    SAFE->>EF: inhibit faulted channel and latch
    SAFE-->>PWR: fault and snapshot
    PWR->>PWR: update load shed level and store DTC
    PWR->>BCM: degraded status and DTC notification
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ZC-POWER-001 Apply vehicle power mode transition | Valid `ZcuPowerModeReq` (for example ACC to RUN or RUN to ACC) | Validate request, check battery and wake state, apply zone mode, enable/disable eFuse groups in priority order, publish `ZonePowerMode`, report status | Zone SWCs and eFuse groups are in the requested mode within 200 ms (illustrative) |
| UC-ZC-POWER-002 Enter zone sleep and wake on demand | Power mode OFF with no wake source; later a valid wake event | Shed and park loads, check update hold, stop network, store NvM, enter SLEEP; on wake, validate source, boot P1, restore configuration and enable requested groups | Sleep current within budget; wake accepted within 100 ms (illustrative) |
| UC-ZC-POWER-003 Protect a zone feeder on overcurrent or overtemperature | eFuse fault flag, current or temperature above limit | Confirm fault, inhibit channel and latch, update load shed if needed, store DTC snapshot, notify consumers and driver | Faulted channel off, other channels unaffected, DTC stored, degraded status reported |
| UC-ZC-POWER-004 Shed loads on low battery or thermal stress | Voltage/SoC below threshold or eFuse array near thermal limit | Compute shed level, tell SWC-ZC-IO to stop comfort loads, switch off comfort eFuse groups, report degraded status | Safety loads retained, comfort loads shed, recovery when thresholds clear |

#### UC-ZC-POWER-001 - Apply vehicle power mode transition

- **Actors:** Vehicle power-mode manager (VCU/BCM/central HPC) via SWC-ZC-GATEWAY; SWC-ZC-IO, SWC-ZC-GATEWAY, SWC-ZC-UPDATE as consumers.
- **Goal:** The zone reaches the requested power mode with loads enabled in the correct order and no unintended actuation.
- **Preconditions:** ZCU awake, configuration CRC valid, no latched critical feeder fault.
- **Trigger:** Valid `ZcuPowerModeReq` (ACC, RUN, CRANK, OFF).
- **Main success scenario:** (1) Validate request and plausibility. (2) Check battery status and, for CRANK, shed comfort loads. (3) Compute target channel map from the request and variant configuration. (4) Enable or disable eFuse groups in priority order with soft-start. (5) Publish `ZonePowerMode` and `LoadShedLevel`. (6) Report status to the requester.
- **Alternative A1 - request ACC while in RUN:** comfort groups not allowed in ACC are switched off after the mode is accepted.
- **Alternative A2 - request invalid or timed out:** reject the value, keep the current mode if still plausible, set a DTC.
- **Fault F1 - eFuse channel refuses enable:** latch the channel, continue with the remaining groups, report degraded status.
- **Fault F2 - battery below safe limit during transition:** abort comfort enables, enter Degraded/SAFETY_ONLY, report to requester.
- **Postconditions:** Success: zone mode equals request within 200 ms (illustrative). Degraded: requested safety loads on, faulted/comfort loads off, DTC stored.
- **Linked requirements and scenarios:** REQ-ZC-POWER-001, REQ-ZC-POWER-004; SCN-ZC-POWER-001.

#### UC-ZC-POWER-002 - Enter zone sleep and wake on demand

- **Actors:** SWC-ZC-GATEWAY (NM state), SWC-ZC-IO, SWC-ZC-UPDATE, EcuM, wake sources (transceivers, local switch).
- **Goal:** Reach lowest-power sleep deterministically and wake with the previous valid configuration restored.
- **Preconditions:** Vehicle power mode OFF, no update activation in progress.
- **Trigger:** NM no-communication for 5 s (illustrative) and no active wake source; later a valid wake event.
- **Main success scenario:** (1) Request SWC-ZC-IO to park outputs. (2) Switch off eFuse groups in reverse priority order. (3) Check update hold; store channel configuration and wake masks in NvM. (4) Publish SLEEP and let EcuM stop partitions. (5) On wake: validate and debounce source, boot P1, restore configuration, enable required groups, publish WAKE.
- **Alternative A1 - wake during preparation:** return to Wake/Wake-up state without completing sleep.
- **Alternative A2 - update hold active:** stay awake until hold released or expired.
- **Fault F1 - wake line stuck or residual LIN wake:** sleep-prep timer expires, log DTC, keep non-wake loads off, retry sleep when the wake source clears.
- **Fault F2 - NvM write failure:** use safe RAM defaults (all off), set DTC.
- **Postconditions:** Success: all non-keep-alive groups off in SLEEP, restored configuration after wake, no output active before configuration is valid.
- **Linked requirements and scenarios:** REQ-ZC-POWER-002, REQ-ZC-POWER-003; SCN-ZC-POWER-002, SCN-ZC-POWER-005.

#### UC-ZC-POWER-003 - Protect a zone feeder on overcurrent or overtemperature

- **Actors:** eFuse array (hardware trip), P2 safety element, SWC-ZC-IO, Dem/Dcm, driver via instrument cluster.
- **Goal:** Remove power from the faulted feeder before damage, keep other loads running, inform diagnostics and the driver.
- **Preconditions:** ZCU in RUN or DEGRADED, channel enabled and configured.
- **Trigger:** Hardware overcurrent/temperature flag or software monitor threshold exceeded.
- **Main success scenario:** (1) Hardware limits current immediately. (2) P2 confirms the fault and inhibits the channel. (3) Snapshot current, voltage, temperature and mode. (4) Report to QM part, update `PowerDiagStatus`, store DTC. (5) Apply retry policy or latch. (6) Keep redundant path / alternative function available; request telltale.
- **Alternative A1 - transient overload below latch threshold:** software warning only, no trip, monitor continues.
- **Fault F1 - current-sense signal implausible or stuck:** hardware trip path remains active; P2 treats the channel as faulted, sets DTC, inhibits.
- **Fault F2 - SPI communication loss to eFuse:** hardware defaults apply, P2 asserts the independent inhibit pin.
- **Postconditions:** Faulted channel off and latched (or in limited retry), other channels unaffected, DTC stored, driver notified where required.
- **Linked requirements and scenarios:** REQ-ZC-POWER-005, REQ-ZC-POWER-009; SCN-ZC-POWER-003.

#### UC-ZC-POWER-004 - Shed loads on low battery or thermal stress

- **Actors:** Battery sensor / local KL30 measurement, eFuse temperature feedback, SWC-ZC-IO.
- **Goal:** Keep safety-relevant loads supplied by shedding comfort loads before the battery or power stage is exhausted.
- **Preconditions:** ZCU in RUN, ACC or CRANK.
- **Trigger:** Voltage, SoC or temperature crosses a load-shed threshold.
- **Main success scenario:** (1) Validate trigger with debounce and filtering. (2) Determine shed level. (3) Publish `LoadShedLevel`; SWC-ZC-IO stops comfort outputs; SWC-ZC-POWER opens comfort eFuse groups. (4) Report degraded status and DTC. (5) Monitor recovery with hysteresis.
- **Alternative A1 - cold crank:** shed immediately to SAFETY_ONLY for the crank duration.
- **Fault F1 - battery sensor invalid:** use local KL30 ADC; if both invalid, default to COMFORT_2 until valid.
- **Fault F2 - load refuses to stop (driver feedback mismatch):** open the upstream eFuse group; DTC.
- **Postconditions:** Safety group remains supplied; comfort load shed; recovery when thresholds clear.
- **Linked requirements and scenarios:** REQ-ZC-POWER-006, REQ-ZC-POWER-007; SCN-ZC-POWER-004.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-ZC-POWER-001 | **Zone power mode execution.** The SWC shall derive the zone power mode (OFF, ACC, RUN, CRANK, SLEEP, WAKE) from the vehicle power-mode request and apply every transition to all zone SWCs and eFuse groups within 200 ms (illustrative, aligned with `REQ-BODY-SYS-001`). | A single coordinated zone power state prevents conflicting actuator and network states. | QM | `REQ-BODY-SYS-001`; [power modes](../../../book/01-vehicle-ee-architecture/power-modes.md) | Test - HIL power-mode transition matrix; bench timing measurement | SCN-ZC-POWER-001, SCN-BODY-SYS-001, SCN-BODY-SYS-002 | Draft |
| REQ-ZC-POWER-002 | **Deterministic sleep entry and quiescent-current budget.** When no wake source is active and the network management state is NO_COMMUNICATION for at least 5 s (illustrative), the SWC shall open all non-keep-alive eFuse groups, request output parking from SWC-ZC-IO, and complete zone sleep entry within 1 s (illustrative) while keeping the zone controller within its allocated quiescent-current budget (illustrative baseline 100 uA per ECU in `REQ-BODY-SYS-005`; ZCU allocation to be confirmed). | Prevents battery drain during parking. | QM | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005` | Test - HIL network-management test; bench current measurement; vehicle quiescent-current soak | SCN-ZC-POWER-002, SCN-BODY-SYS-002, SCN-BODY-SYS-005 | Draft |
| REQ-ZC-POWER-003 | **Wake response and power restoration.** On a valid wake event, the SWC shall validate the wake source (20 ms debounce, illustrative), restore the last valid non-volatile eFuse and power-mode configuration, and enable the required eFuse groups so that the zone accepts network commands within 100 ms (illustrative, `REQ-BODY-SYS-003`); no load shall be energised before its configuration is valid. | Immediate response after unlock or door opening; prevents unintended actuation after wake or reset. | QM | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-007` | Test - HIL wake-source matrix and response-time measurement; vehicle test | SCN-ZC-POWER-005, SCN-BODY-SYS-003 | Draft |
| REQ-ZC-POWER-004 | **eFuse energisation and soft-start control.** The SWC shall energise each eFuse/load-switch channel with the configured soft-start profile, current limit and inrush delay, refuse energisation when the load request is invalid or timed out, and report the resulting channel state. | Limits inrush current, avoids spurious overcurrent trips and unintended energisation. | QM | `REQ-BODY-SYS-001`; engineering assumption for channel profile | Test - bench inrush current measurement; HIL request timeout test | SCN-ZC-POWER-001, SCN-ZC-POWER-005 | Draft |
| REQ-ZC-POWER-005 | **Overcurrent, short-circuit and thermal protection (decomposed safety element).** For safety-relevant zone feeders, the SWC safety element shall monitor channel current, voltage and temperature every 10 ms (illustrative), command the eFuse channel off when a limit is exceeded, latch the fault, store a DTC and report it to Dem and the QM part. This software element is the ASIL B(D) element of a decomposed ASIL D feeder-protection function, paired with the independent eFuse hardware current-limit/thermal-shutdown path (illustrative; decomposition per ISO 26262-9:2018 clause 5). | Prevents harness damage, fire and loss of power to safety-relevant loads; supports the ASIL decomposition argument. | B | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`; ISO 26262-9:2018 clause 5 (via `REQ-BODY-SYS-025`); engineering assumption for the ASIL D safety goal | Test - HIL short-circuit and overcurrent fault injection; Analysis - DFA and FFI; Test - hardware trip timing measurement | SCN-ZC-POWER-003, SCN-BODY-SYS-027 | Draft |
| REQ-ZC-POWER-006 | **Battery monitoring and low-voltage load shedding.** The SWC shall evaluate battery voltage and battery-sensor status every 100 ms (illustrative), enter the configured load-shed level when voltage or SoC thresholds are crossed (illustrative thresholds in section 3), keep safety-relevant loads supplied in CRANK and undervoltage, and recover using hysteresis. | Protects the battery and keeps safety functions supplied during cranking and low-voltage conditions. | QM | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008` | Test - HIL supply voltage and cold-crank profile tests; Analysis - load-shed matrix review | SCN-ZC-POWER-004, SCN-BODY-SYS-006, SCN-BODY-SYS-007, SCN-BODY-SYS-008 | Draft |
| REQ-ZC-POWER-007 | **Thermal and power-budget management.** The SWC shall track eFuse die/board temperature and the summed zone load current against the configured thermal and power budget, derate or shed comfort groups before a limit is reached, and trigger thermal shutdown above the configured limit. | Prevents eFuse over-temperature and keeps the zone within its power allocation. | QM | `REQ-BODY-SYS-011`; `StR-BODY-PWR-002`; engineering assumption for thresholds | Test - HIL thermal model injection and load-stepping test; Analysis - thermal budget review | SCN-ZC-POWER-004 | Draft |
| REQ-ZC-POWER-008 | **Fault reporting and secured diagnostic actuation.** The SWC shall store DTCs with snapshot data via Dem for eFuse, battery and configuration faults, and shall accept UDS InputOutputControlByIdentifier (0x2F) or RoutineControl (0x31) channel actuation only after successful SecurityAccess (0x27) or Authentication (0x29), at standstill (speed below 5 km/h, illustrative), for at most 30 s (illustrative), logging each actuation. | Diagnosability and serviceability without allowing diagnostic misuse. | QM | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`; ISO 14229-1:2026 | Test - UDS conformance and negative security tests; HIL standstill interlock test | SCN-ZC-POWER-003 | Draft |
| REQ-ZC-POWER-009 | **Safe state on feeder fault and degraded power availability.** On a detected feeder fault, the SWC shall leave the faulted channel off, keep safety-relevant functions supplied where a redundant channel or limp-home path exists, publish the degraded state to consumers, and record the fault; it shall not re-enable a latched safety channel without a service clear or power cycle. | Defines the safe state and degradation path required by `REQ-BODY-SYS-027`. | B | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-026` | Test - HIL fault injection and limp-home measurement; Analysis - FMEA | SCN-ZC-POWER-003, SCN-BODY-SYS-027 | Draft |

### Scenarios

#### SCN-ZC-POWER-001 - Normal zone power-mode sequence

- **Preconditions:** ZCU awake in ACC, vehicle stationary, battery healthy (SoC above 50 percent, illustrative), configuration CRC valid.
- **Trigger:** Vehicle power-mode request changes ACC -> RUN, later RUN -> ACC -> OFF with no wake source.
- **Expected Behavior:** RUN accepted within 200 ms (illustrative); safety eFuse groups soft-start first, comfort groups follow in priority order; `ZonePowerMode` published to all SWCs; on OFF, comfort groups switch off, outputs park, safety groups fade and switch off, `ZonePowerMode` SLEEP is entered only after NM no-communication (5 s) and sleep-entry timer (1 s) - all timings illustrative.
- **Fault Injection:** None (nominal path); test variant injects a delayed load request to confirm `LoadEnableReq` timeout.
- **Recovery:** A late load request after the timeout is rejected with a DTC and can be re-issued by the consumer.
- **Linked Requirements:** REQ-ZC-POWER-001, REQ-ZC-POWER-004; `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002`.

#### SCN-ZC-POWER-002 - Sleep blocked by a residual LIN wake source

- **Preconditions:** Vehicle power mode OFF, all comfort loads off, LIN bus wake line held active by a faulty slave (fault injection).
- **Trigger:** Sleep-preparation timer starts after NM no-communication; residual wake remains asserted.
- **Expected Behavior:** Zone does not enter SLEEP; non-wake loads stay off; eFuse keep-alive group remains available; after 30 s (illustrative) a timeout DTC is stored and the condition is reported; quiescent current does not exceed the awake-standby budget by more than the allowed wake path.
- **Fault Injection:** LIN wake line stuck dominant; second variant holds a local door-switch input active.
- **Recovery:** When the wake source clears, sleep entry completes within 1 s (illustrative); DTC heals after a clean sleep cycle.
- **Linked Requirements:** REQ-ZC-POWER-002; `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005`.

#### SCN-ZC-POWER-003 - Short circuit on a safety-relevant lighting feeder

- **Preconditions:** ZCU in RUN, low-beam lighting feeder enabled, vehicle speed above 30 km/h (illustrative).
- **Trigger:** Short to ground on the left low-beam feeder (fault injection at the channel output).
- **Expected Behavior:** eFuse hardware current limit trips in under 1 ms (illustrative); P2 confirms the fault and inhibits the channel within 20 ms (illustrative); DTC with snapshot is stored; the redundant/right channel or limp-home lighting path remains supplied; retry policy permits at most 3 attempts (illustrative) before latching; driver is notified through the lamp-out telltale request.
- **Fault Injection:** Output short to ground at full load; second variant injects a stuck current-sense signal to verify that the hardware path still trips and the P2 element treats the channel as faulted.
- **Recovery:** After the short is removed, the latched channel requires a service clear or power cycle; the DTC heals after a clean drive cycle.
- **Linked Requirements:** REQ-ZC-POWER-005, REQ-ZC-POWER-008, REQ-ZC-POWER-009; `SCN-BODY-SYS-027`.

#### SCN-ZC-POWER-004 - Low battery and cold-crank load shedding

- **Preconditions:** ZCU in RUN, comfort loads active (seat heating, HVAC blower, mirror heating), battery SoC near the shedding threshold.
- **Trigger:** Battery voltage dips to 9.5 V (illustrative) then follows a cold-crank profile with a further dip (fault injection via programmable supply).
- **Expected Behavior:** COMFORT_1 then COMFORT_2 loads are shed in order; safety lighting, wiper and defrost/demist remain supplied; during CRANK the state machine enters Degraded/SAFETY_ONLY; battery voltage and SoC are reported; DTC for undervoltage is stored.
- **Fault Injection:** Supply dip below 9 V; battery-sensor LIN frame timeout so the SWC must fall back to local KL30 measurement.
- **Recovery:** With voltage recovered above the hysteresis threshold for 5 s (illustrative), comfort loads are re-enabled only on new valid requests; DTC heals.
- **Linked Requirements:** REQ-ZC-POWER-006, REQ-ZC-POWER-007; `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008`.

#### SCN-ZC-POWER-005 - Wake from sleep on door switch and CAN FD wake frame

- **Preconditions:** ZCU in SLEEP, last valid channel configuration stored in NvM, update hold inactive.
- **Trigger:** Door-handle wake switch closes (one variant) or a configured CAN FD partial-networking wake frame arrives (second variant); a non-matching CAN frame is also sent beforehand.
- **Expected Behavior:** Non-matching traffic is ignored; valid wake is debounced (20 ms illustrative), P1 boots, configuration is validated, required eFuse groups soft-start, and the zone accepts network commands within 100 ms (illustrative); no output is driven before the configuration is valid and no comfort load activates without a request.
- **Fault Injection:** NvM configuration CRC corrupted in one variant; wake source bouncing for 100 ms in another.
- **Recovery:** With corrupted configuration the SWC uses the safe default (all channels off), stores a DTC and waits for re-coding; bouncing shorter than the debounce time is ignored.
- **Linked Requirements:** REQ-ZC-POWER-003, REQ-ZC-POWER-004; `SCN-BODY-SYS-003`.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Initial / safe value |
|---|---|---|
| `zoneMode`, `requestedMode` | Current and requested zone power mode | OFF / SLEEP |
| `loadShedLevel` | Current load-shed level | SAFETY_ONLY during start-up until battery is valid |
| `batteryValid`, `batteryVoltageFiltered`, `batterySoc` | Filtered battery status and validity | invalid, 0 V |
| `channelCfg[ ]`, `channelState[ ]` | Per-channel configuration (limit, soft-start, priority, retry) and runtime state (off, enabling, on, latched, retry-wait) | all off; configuration CRC checked at start-up |
| `retryCount[ ]` | Retry attempts per channel | 0 |
| `channelConfigCrc` | CRC of the channel configuration in NvM | mismatch -> safe defaults + DTC |
| `wakeDebounceTimer`, `sleepPrepTimer`, `nmNoComTimer` | Timers for wake, sleep-preparation and NM no-communication (5 s, illustrative) | 0 |
| `updateHoldActive`, `updateHoldDeadline` | Update power hold from SWC-ZC-UPDATE | inactive |
| `safetyHeartbeat` | Heartbeat and safety-element status | invalid -> no channel enable |

**Error detection and reaction**

| Fault | Detection | Reaction | Safe state | Recovery |
|---|---|---|---|---|
| Power-mode request invalid or timed out | Range check, 500 ms timeout (illustrative) | Keep mode if plausible; otherwise stop enabling comfort loads; DTC | Current safety state kept; no new comfort energisation | Next valid request |
| eFuse overcurrent / short circuit | Hardware flag + 10 ms monitor | Inhibit channel, latch per policy, DTC snapshot, notify consumers | Faulted channel off; other channels unaffected | Limited retry or service clear / power cycle |
| eFuse over-temperature | Die/NTC temperature above warning then limit | Derate comfort groups, then shut down above limit; DTC | Comfort off; safety group until thermal limit | Hysteresis after cool-down |
| Open load | Current below threshold while enabled | DTC, lamp-out telltale request | Channel state reported as failed | Heal after valid load / service |
| Current/voltage/temperature reading implausible | Range, redundancy and cross-check in P2 | Treat channel as faulted; hardware trip path remains | Channel off | Service / power cycle |
| SPI communication loss to eFuse array | SPI error counter / heartbeat in P2 | Assert independent inhibit; DTC | All safety channels off via hardware default | Reset and re-test |
| Battery sensor invalid or timed out | 500 ms timeout, plausibility | Fall back to local KL30 ADC; DTC | Reduced load-shed accuracy; conservative thresholds | Valid sensor frames |
| NvM read/write failure | NvM job status | Use safe defaults (all off); DTC | Conservative OFF | Service re-write |
| Configuration CRC error | Start-up check | Refuse safety channel enable; DTC | Safe default configuration | Re-code via secured diagnostics |
| Safety heartbeat loss | 10 ms heartbeat counter | QM part stops enabling channels; relies on hardware protection; DTC | Hardware-protected state | Reset |
| Update hold expiry / battery low during hold | Timer / voltage monitor | Request abort to SWC-ZC-UPDATE; allow sleep when safe | Active bank untouched | Update retried later |

## 8. Scheduling and Resource Notes

| Task / runnable | Period | Trigger | WCET budget (illustrative) | Notes |
|---|---|---|---|---|
| Power protection monitor (P2) | 10 ms | Cyclic | 2 ms | Current/voltage/temperature checks, latch logic, DTC event; static data only, no dynamic allocation |
| eFuse control | 20 ms | Cyclic + event | 1.5 ms | Control refresh, soft-start ramp, retry timers |
| Power-mode manager | 100 ms | Cyclic + event | 3 ms | Mode transitions, battery evaluation, load-shed decisions, NvM slow jobs |
| Wake / sleep handler | Event | Wake ISR / BswM callback / timers | 1 ms | Debounce, sleep-preparation and NM timers |
| Diagnostic handler | Event | Dcm request | 2 ms | 0x2F/0x31 checks, fault clear, snapshot read |

- P2 protection runs before QM tasks in its time window; the QM partition cannot block it.
- Stack usage is statically bounded; no heap allocation after start-up; channel tables are fixed-size arrays in static memory.
- Runnables are re-entrancy-safe: channel state is owned by the 10/20 ms tasks, diagnostic requests are queued and executed in the next 20 ms cycle (illustrative).
- NvM writes are performed in the 100 ms background task with a bounded job queue; no NvM write in the protection path.

## 9. Verification

| Level | Verification | Examples |
|---|---|---|
| Unit | Requirement-based unit tests, structural coverage | Mode transition guards, load-shed thresholds and hysteresis, soft-start/retry logic, CRC handling, 0x2F/0x31 access checks; coverage targets per the safety plan (MC/DC for the ASIL B safety element, illustrative) |
| Interface | Driver and interface tests | eFuse driver SPI/ADC fault injection, battery-sensor timeout, RTE port timeout, shared-memory E2E fault injection |
| Integration | HIL with eFuse load board and battery simulator | Mode transition matrix, cold-crank profile, load shedding, sleep/wake, short-circuit trip, thermal derating, FFI stress on shared core |
| System / vehicle | Vehicle-level tests | Quiescent-current soak, wake-source matrix, load dump/voltage drop (ISO 16750-2), real lamp/wiper/seat load behaviour |
| Analysis / inspection | Safety and security reviews | DFA and FFI analysis, ASIL decomposition review, FMEDA, configuration CRC and coding review |

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenarios | SWC scenarios | Test |
|---|---|---|---|---|
| `REQ-BODY-SYS-001` | REQ-ZC-POWER-001, REQ-ZC-POWER-004 | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` | SCN-ZC-POWER-001 | HIL-ZC-POWER-001 (mode transition), HIL-ZC-POWER-002 (soft-start) |
| `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005` | REQ-ZC-POWER-002 | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005` | SCN-ZC-POWER-002 | HIL-ZC-POWER-003 (sleep/wake), BENCH-ZC-POWER-001 (sleep current) |
| `REQ-BODY-SYS-003`, `REQ-BODY-SYS-007` | REQ-ZC-POWER-003 | `SCN-BODY-SYS-003` | SCN-ZC-POWER-005 | HIL-ZC-POWER-004 (wake response), HIL-ZC-POWER-005 (reset/voltage drop) |
| `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008` | REQ-ZC-POWER-006 | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008` | SCN-ZC-POWER-004 | HIL-ZC-POWER-006 (cold crank and load shed) |
| `REQ-BODY-SYS-011` | REQ-ZC-POWER-007 | `SCN-BODY-SYS-011` | SCN-ZC-POWER-004 | HIL-ZC-POWER-007 (thermal derating) |
| `REQ-BODY-SYS-012`, `-013`, `-014` | REQ-ZC-POWER-008 | `SCN-BODY-SYS-012`, `-013`, `-014` | SCN-ZC-POWER-003 | HIL-ZC-POWER-008 (UDS and security negative tests) |
| `REQ-BODY-SYS-021`, `-025`, `-026`, `-027` | REQ-ZC-POWER-005, REQ-ZC-POWER-009 | `SCN-BODY-SYS-021`, `-027` | SCN-ZC-POWER-003 | HIL-ZC-POWER-009 (short circuit trip), ANALYSIS-ZC-POWER-001 (DFA/FFI) |
| `StR-BODY-PWR-001`, `-002`, `-003` | REQ-ZC-POWER-001, -002, -006, -007 | `SCN-BODY-SYS-001` to `SCN-BODY-SYS-009` | SCN-ZC-POWER-001, -002, -004 | Bench and vehicle power tests |

## 11. References

1. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
2. [AUTOSAR CP R25-11 - Specification of ECU State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) - accessed 2026-12-25.
3. [AUTOSAR CP R25-11 - Specification of Watchdog Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) - accessed 2026-12-25.
4. [AUTOSAR CP R25-11 - Specification of CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf) - accessed 2026-12-25.
5. [ISO 26262 package (all parts)](https://www.iso.org/publication/PUB200262.html) - accessed 2026-12-25.
6. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
7. [ISO 16750-2:2023 - Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
8. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
9. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25 (vendor claim for Smart eFuses in zone controllers).
10. Internal: [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md); [power modes](../../../book/01-vehicle-ee-architecture/power-modes.md); [architecture](../architecture.md); [working concept](../working-concept.md).
