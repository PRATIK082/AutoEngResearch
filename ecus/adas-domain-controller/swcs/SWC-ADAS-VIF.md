# SWC-ADAS-VIF: Vehicle Interface, Arbitration and Gateway/FFI

**SWC ID:** SWC-ADAS-VIF  
**Runs on:** ECU-ADAS-DC safety island MCU (AUTOSAR Classic Platform; see [README](../README.md), [architecture](../architecture.md), [working concept](../working-concept.md))  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

SWC-ADAS-VIF is the vehicle-network boundary of the ADAS domain controller. It runs on the safety-island MCU (AUTOSAR Classic Platform) and connects the high-performance compute partition to the chassis, powertrain, body and gateway networks. It acquires and validates vehicle and driver signals, arbitrates motion requests (driver/ESC > AEB > ACC/LKA > parking/comfort), enforces the actuator firewall so that only safety-approved E2E-protected requests reach the vehicle bus, forwards body/BCM requests (warnings, hazard lamps, sensor cleaning), and publishes vehicle feedback. It links the [ADAS domain](../../../book/02-domains/adas/README.md) to the [chassis](../../../book/02-domains/chassis/README.md), [powertrain](../../../book/02-domains/powertrain/README.md) and [body](../../../book/02-domains/body/README.md) domains.

## 1. Purpose and Responsibilities

**In scope**

- Acquisition, E2E validation and timeout supervision of vehicle signals over CAN FD and Automotive Ethernet (SOME/IP): speed, wheel speeds, yaw rate, steering angle, brake/throttle and driver input, gear, door/latch/open state, power mode, actuator availability and feedback.
- Motion-request arbitration and actuator firewall: accept only safety-island-approved, E2E-protected, fresh, in-envelope requests; block or drop everything else; forward the final request to chassis (ESC/EPS/brake) and powertrain (VCU/inverter) counterparts.
- Body/BCM interface: warning/telltale requests, hazard-lamp request for minimal-risk manoeuvre, sensor cleaning/heating requests; consume door/open state and power mode.
- Gateway/FFI boundary between the compute SoC and the vehicle buses: whitelist services/frames, rate limits, no raw CAN frame injection from the compute partition, violation logging.
- Vehicle feedback publication to SWC-ADAS-PLAN, the independent safety monitor, HMI and diagnostics.
- UDS diagnostic endpoint (routed over DoIP or CAN FD) with authenticated privileged services, DTC storage/freeze frames and configuration/FFI policy handling.

**Out of scope**

- Perception, planning or driver-state classification ([SWC-ADAS-PERCEPT](SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](SWC-ADAS-PLAN.md), [SWC-ADAS-DMS](SWC-ADAS-DMS.md)).
- Direct brake pressure, steering motor or inverter control loops (chassis and powertrain ECUs own them; see [chassis](../../../book/02-domains/chassis/README.md) and [powertrain](../../../book/02-domains/powertrain/README.md)).
- The independent safety-island monitor's plausibility logic (separate safety-island function; VIF consumes its release/fallback commands).
- Body feature logic: lamp priority, locking, wiper/rain logic and sensor cleaning sequencing stay in the BCM/body domain ([body README](../../../book/02-domains/body/README.md)); VIF only forwards requests and consumes status.
- Network backbone design, Ethernet switching/TSN configuration and IP routing (E/E architecture and gateway/zone controller).

**Upstream and cross-domain context.** The domain cut follows the [ADAS domain README](../../../book/02-domains/adas/README.md) section 1.3 interface table and section 5.1 safety approach. For body-facing signals, the body baseline requirements `REQ-BODY-SYS-020` (signal timeout/invalid handling), `REQ-BODY-SYS-021` (E2E protection of safety-related body signals), `REQ-BODY-SYS-026` (freedom from interference) and `REQ-BODY-SYS-028` (telltale/driver notification) are relevant upstream constraints recorded in the [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md). This page allocates `REQ-ADAS-VIF-001..014`, `SCN-ADAS-VIF-001..009`, `UC-ADAS-VIF-001..004` and `IF-ADAS-VIF-001..009`. ASIL entries are **illustrative engineering allocations pending the vehicle HARA** (ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25); the motion-request/actuator-firewall path is assumed ASIL D on the safety island because it is the last ADAS-controlled gate before vehicle actuation.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-ProposedMotionRequest | IF-ADAS-VIF-001 `MotionRequest` (request ID, timestamp, behaviour mode, longitudinal accel, lateral steer/curvature, gear/park request, validity, E2E) | SWC-ADAS-PLAN through the controlled SoC-to-safety-island IPC boundary | 20 ms (illustrative) | Timeout 60 ms (illustrative); E2E checked on receive; no request forwarded without IF-ADAS-VIF-002 release |
| P-SafetyRelease | IF-ADAS-VIF-002 `SafetyRelease` and `FallbackCommand` (release token, approved request ID/sequence, rejection reason, fallback/MRM mode, heartbeat) | Independent safety-island monitor | 10 ms and event (illustrative) | Timeout 30 ms (illustrative); missing or mismatched release = no actuation approval |
| P-ChassisCanFd | IF-ADAS-VIF-003 `ChassisVehicleState` (wheel speeds, yaw rate, steering angle, brake pressure/status, gear, driver brake/steer input, actuator availability/limits, E2E, timestamp) | Chassis/powertrain ECUs (ESC, EPS, VCU) over CAN FD | 10 ms (illustrative) | Timeout 30 ms (illustrative); E2E per AUTOSAR E2E; invalid -> safe default/feature withdrawal |
| P-VehicleServices | IF-ADAS-VIF-004 `VehicleServiceState` (power mode, door/latch/open state, gear/park state where service-based, cleaning/wiper/ambient status, network/time-sync status, timeouts) | Gateway/body/connectivity services over Automotive Ethernet (SOME/IP) | 100 ms and event (illustrative) | Timeout 300 ms (illustrative); service discovery/subscription supervised; default = invalid/restrict |
| P-FfiPolicy | IF-ADAS-VIF-009 `FfiPolicyConfig` (whitelisted service/PDU IDs, direction, rate limits, timeouts, E2E profiles, signature, version) | Platform UCM/persistency (signed configuration) | Startup, update and configuration change | Signature/version verified before use; default is deny-all until a valid policy is loaded |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-MotionRequestFrames | IF-ADAS-VIF-005 `MotionRequestFrame` (brake/deceleration request, steering/curvature request, torque/acceleration request, gear/park request, request ID, validity, E2E) | Chassis ESC/EPS/brake and powertrain VCU over CAN FD (SOME/IP gateway path where configured) | 20 ms (illustrative) | E2E protected; safe default = no request/zero request; forwarding latency <= 20 ms (illustrative) |
| P-BodyRequest | IF-ADAS-VIF-006 `BodyRequest` (telltale/warning request, hazard-lamp request for MRM, sensor cleaning/heating request, priority, validity) | BCM / body domain over CAN FD or SOME/IP via gateway | 20 ms and event (illustrative) | Body domain owns lamp priority and execution; E2E/authentication per body interface; default = release/no request |
| P-VehicleFeedback | IF-ADAS-VIF-007 `VehicleStatusFeedback` (speed, steering angle, gear, door/open state, power mode, actuator availability/limits, last-applied request, E2E, timestamp) | SWC-ADAS-PLAN, SWC-ADAS-PERCEPT, safety-island monitor, HMI via service, diagnostics | 10 ms (illustrative) | E2E protected; timeout 30 ms (illustrative); invalid/unknown flags instead of stale values |
| P-DiagEndpoint | IF-ADAS-VIF-008 `DiagnosticServicePort` (UDS requests/responses over DoIP ISO 13400-2 or ISO-TP over CAN FD; DTCs, DIDs, routines, security access/authentication) | Diagnostic tester via gateway / DoIP edge | Event driven | ISO 14229-1:2026 services; privileged services require 0x27/0x29 authentication; default = negative response/locked |

## 3. Internal Behaviour and State Machine

**Functional submodules**

| Submodule | Responsibility | Key input | Key output |
|---|---|---|---|
| Vehicle signal acquisition | Receive CAN FD frames and SOME/IP services, check E2E/sequence/timeouts, convert to internal signals, detect bus-off/discovery loss | IF-003, IF-004 | Validated `VehicleMotionState`, body status, driver input |
| Request arbitration | Select the highest-priority valid request path (driver/chassis ESC > AEB > LKA/ACC > parking/comfort), ensure only one active motion request, apply driver/chassis override | IF-001, IF-002, IF-003, IF-004 | Arbitrated request candidate |
| Actuator firewall and release | Verify release token/sequence, E2E, freshness, envelope flag and policy whitelist before transmitting; drop/mask invalid requests within the forwarding budget | IF-001, IF-002, IF-009 | `MotionRequestFrame` or no request |
| Feedback and status publisher | Publish validated vehicle state, actuator availability/limits and applied-request status; expose door/gear/power-mode status | Internal validated signals | IF-007 |
| Body/BCM interface | Forward warning/telltale/hazard/cleaning requests and consume door/open/power mode; enforce gating (for example door open or gear P restrictions per feature spec) | IF-002/006, IF-004 | IF-006, status to PLAN |
| Gateway/FFI supervisor | Enforce whitelist, direction, rate limits and logging between compute SoC and vehicle buses; block raw CAN injection | IF-009, SoC boundary traffic | Violation events, DTC requests |
| Diagnostics and configuration | Serve UDS diagnostic requests, manage DTC/freeze-frame requests, verify signed policy/config, enforce authenticated writes | IF-008, IF-009 | Diagnostic responses, DTC/security events |

**Arbitration priority (highest first; illustrative and configurable)**

| Priority | Source | Behaviour |
|---|---|---|
| 1 | Driver brake/steer input above override threshold; ESC/ABS/stability intervention | Driver/chassis authority wins; ADAS request cancelled/yielded; reflected to PLAN |
| 2 | AEB / emergency deceleration request (safety-approved) | Executed within chassis envelope; held/released per feature rules |
| 3 | ACC / LKA normal assistance request (safety-approved) | Executed within comfort limits if no higher-priority input |
| 4 | Low-speed/parking manoeuvre request (safety-approved) | Executed only in permitted low-speed/gear states with door/obstacle interlocks |
| 5 | Comfort/body requests (warnings, cleaning, telltales) | Forwarded; body domain arbitrates lamps and execution |

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Standby: self-test pass and policy loaded
    Init --> Fault: self-test or policy failure
    Standby --> Normal: signals valid and feature request present
    Normal --> Inhibit: E2E or timeout or undervoltage
    Inhibit --> Normal: inputs valid for recovery time and supply in range
    Normal --> Fault: firewall violation or bus-off or actuator fault
    Inhibit --> Fault: fault persists beyond debounce
    Fault --> Init: service reset or power cycle
```

| State | Meaning | Entry guards | Exit conditions |
|---|---|---|---|
| Init | Load signed FFI policy and configuration, run RAM/ROM/clock and bus self-test, initialise CAN FD and Ethernet interfaces | Power-on/reset | Self-test pass and valid policy -> Standby; failure -> Fault |
| Standby | Vehicle signals acquired and validated; no motion request forwarded; watchdog/heartbeat active | Init complete; no latched fault | Valid feature request and signals -> Normal; fault -> Fault |
| Normal | Approved motion requests forwarded; body requests and feedback published; arbitration active | Signals valid; safety release valid; supply in range; policy loaded | E2E/timeout/undervoltage beyond debounce -> Inhibit; firewall violation/bus-off/actuator fault -> Fault |
| Inhibit | No actuation request forwarded; output safe default; feedback marks invalid; feature withdrawal signalled; recovers automatically when inputs and supply are valid for the recovery time | E2E/CRC failure, timeout, undervoltage, missing release | Valid inputs and valid release for recovery time (illustrative 300 ms) -> Normal; persistent fault -> Fault |
| Fault | No motion request forwarded; DTC/security event stored; recovery via reset/service; chassis/driver retains authority | Firewall violation, bus-off not recovered, self-test failure, unrecoverable actuator fault | Reset/service -> Init; vehicle safe state maintained by chassis/safety island |

**Timeout and debounce rules (illustrative).** CAN FD vehicle frames are supervised with 30 ms timeouts, SOME/IP service state with 300 ms, safety release with 30 ms, and undervoltage with debounce to avoid nuisance inhibits. Recovery requires valid input/release for a stable recovery period before returning to Normal. Exact thresholds are derived from HARA/FTTI, the vehicle signal specification and bus-load analysis.

## 4. Sequence Diagram

The sequence shows an approved ACC/AEB request forwarded to chassis/powertrain, with arbitration, feedback and firewall rejection branches. It corresponds to UC-ADAS-VIF-001, UC-ADAS-VIF-002 and UC-ADAS-VIF-003.

```mermaid
sequenceDiagram
    autonumber
    participant PL as SWC-ADAS-PLAN
    participant V as SWC-ADAS-VIF
    participant M as Safety island monitor
    participant CH as Chassis ESC EPS brake
    participant VCU as Powertrain VCU
    participant BCM as BCM and body
    CH->>V: CAN FD vehicle state and actuator feedback with E2E
    VCU->>V: CAN FD gear torque limits and actuator status
    BCM->>V: SOME/IP power mode and door state
    V->>V: Validate E2E timeouts and plausibility
    PL->>V: Proposed MotionRequest with E2E
    M->>V: SafetyRelease for matching request ID
    V->>V: Arbitrate priority and apply actuator firewall
    alt Approved fresh request within envelope
        V->>CH: E2E brake and steering request
        V->>VCU: E2E torque or gear request
        CH-->>V: Actuator status and applied values
        V->>PL: VehicleStatusFeedback with applied request
    else Missing release or E2E failure or stale request
        V->>V: Drop request and latch Inhibit
        V->>PL: Request rejected with reason
        V->>BCM: Warning or telltale request
    end
    alt Driver brake or ESC intervention
        CH->>V: Driver or ESC priority status
        V->>V: Cancel ADAS request and reflect override
        V->>PL: Override status and feature withdrawal
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ADAS-VIF-001 | Valid safety-approved motion request with healthy vehicle network | Validate signals and request -> arbitrate -> firewall check -> send E2E frames to chassis/VCU -> publish feedback | Request forwarded within 20 ms (illustrative); feedback and status updated; no DTC |
| UC-ADAS-VIF-002 | Driver brake/steer input or ESC intervention during ADAS operation | Detect higher-priority input -> cancel/yield ADAS request within one cycle -> report override to PLAN/HMI | Driver/chassis authority respected; no fight; override reported |
| UC-ADAS-VIF-003 | Unapproved, spoofed, malformed or non-whitelisted request from compute SoC | Firewall rejects/drops -> log FFI/security event -> signal rejection/feature withdrawal -> DTC/security event | No unapproved request reaches vehicle bus; violation recorded |
| UC-ADAS-VIF-004 | CAN FD/SOME/IP loss, E2E failure or actuator feedback unavailable | Detect timeout/E2E fault -> invalidate inputs -> withdraw actuation request -> safe default and recovery supervision | Safe default output; driver informed via PLAN/body; DTC stored; recovery only after valid inputs |

### UC-ADAS-VIF-001: Forward approved motion request and publish vehicle feedback

- **Actor(s):** SWC-ADAS-PLAN and safety-island monitor (providers); chassis/powertrain ECUs (receivers); driver (beneficiary).
- **Goal:** Deliver the approved motion request to the chassis/powertrain over the vehicle network within the timing budget and return trustworthy feedback.
- **Preconditions:** VIF in Normal; CAN FD and Ethernet links healthy; E2E valid; FFI policy loaded; supply in range; safety-monitor release active.
- **Trigger:** Cyclic 20 ms approved ACC/AEB motion request from PLAN with matching safety release.
- **Main Success Scenario:**
  1. VIF validates vehicle-state frames and SOME/IP service state (E2E, timeout, plausibility) and updates internal signals.
  2. It receives `MotionRequest` and checks E2E/sequence/timestamp; it receives `SafetyRelease` with matching request ID.
  3. Arbitration confirms no higher-priority driver/ESC request; the actuator firewall verifies release, freshness, envelope flags and policy.
  4. VIF transmits E2E-protected `MotionRequestFrame` to chassis/powertrain within 20 ms (illustrative), and publishes `VehicleStatusFeedback` (applied request, actuator limits/status) to PLAN within 10 ms (illustrative).
- **Alternative Scenarios:**
  - **A1 - Chassis reports a tighter actuator limit:** VIF publishes the limit and marks the forwarded request as limited; PLAN adapts the next cycle.
  - **A2 - Gear/door interlock active for parking:** low-speed request is blocked or limited according to the feature specification; status explains the interlock.
- **Fault Scenarios:**
  - **F1 - Request E2E/release mismatch:** firewall drops the request; PLAN is informed; no motion frame is transmitted.
  - **F2 - CAN FD frame lost or E2E fails:** input invalid after timeout; VIF enters Inhibit and stops forwarding; DTC recorded.
- **Postconditions:**
  - Success: request and feedback exchanged; vehicle responds within chassis limits; E2E and logs consistent.
  - Failure / degraded: no request forwarded; safe default; DTC/status recorded.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-VIF-001, REQ-ADAS-VIF-002, REQ-ADAS-VIF-003, REQ-ADAS-VIF-004, REQ-ADAS-VIF-005, REQ-ADAS-VIF-009, REQ-ADAS-VIF-013 | SCN-ADAS-VIF-001 | HIL-VIF-001, IT-VIF-001, UT-VIF-001 |
| REQ-ADAS-VIF-007, REQ-ADAS-VIF-012 | SCN-ADAS-VIF-003, SCN-ADAS-VIF-004, SCN-ADAS-VIF-009 | HIL-VIF-003, HIL-VIF-004 |

### UC-ADAS-VIF-002: Arbitrate driver, ESC and ADAS motion requests

- **Actor(s):** Driver, ESC/chassis ECU (higher-priority sources); PLAN, safety monitor, HMI (supporting).
- **Goal:** Guarantee that driver and stability-control authority always wins and that only one consistent ADAS request is forwarded.
- **Preconditions:** VIF Normal; ACC/AEB request being forwarded.
- **Trigger:** Driver brakes or steers above the override threshold, or ESC/ABS reports an intervention.
- **Main Success Scenario:**
  1. VIF receives the higher-priority driver/ESC signal over CAN FD with valid E2E.
  2. Arbitration immediately cancels or yields the ADAS request (within one 20 ms forwarding cycle, illustrative) and does not transmit an opposing request.
  3. VIF reflects the override/intervention in `VehicleStatusFeedback` to PLAN and the safety monitor; PLAN disengages and informs HMI.
  4. Once the higher-priority input ends, ADAS re-engagement requires a fresh approved request from PLAN; the old request is not replayed.
- **Alternative Scenarios:**
  - **A1 - Simultaneous AEB and driver braking:** the stronger safe deceleration is preserved per chassis arbitration; VIF does not release braking prematurely and reports applied status.
  - **A2 - ESC intervention with ACC active:** ADAS torque/acceleration request is yielded; ESC command is not blocked by VIF.
- **Fault Scenarios:**
  - **F1 - Driver input signal invalid or implausible:** conservative default treats the driver as overriding; ADAS request is not forwarded until valid neutral input is confirmed.
  - **F2 - Higher-priority frame delayed by bus load:** CAN FD arbitration/timing analysis and timeout supervision ensure the request is cancelled before the next cycle; late frame is rejected.
- **Postconditions:**
  - Success: driver/chassis authority applied; ADAS request cancelled/yielded; override visible.
  - Failure / degraded: conservative no-request default; DTC if fault persists.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-VIF-004, REQ-ADAS-VIF-006, REQ-ADAS-VIF-009 | SCN-ADAS-VIF-002 | HIL-VIF-002, UT-VIF-002, VEH-VIF-001 |
| REQ-ADAS-VIF-001, REQ-ADAS-VIF-002, REQ-ADAS-VIF-013 | SCN-ADAS-VIF-002 | HIL-VIF-002, IT-VIF-001 |

### UC-ADAS-VIF-003: Enforce gateway/FFI boundary against an unapproved request

- **Actor(s):** Compute SoC guest (untrusted source), safety-island monitor, diagnostics/security logging (supporting).
- **Goal:** Prevent a compromised or faulty compute partition from injecting arbitrary CAN/Ethernet actuation requests.
- **Preconditions:** VIF Normal; FFI policy loaded; compute SoC connected through the controlled IPC/service boundary.
- **Trigger:** A request without valid safety release, a non-whitelisted frame/service, a replayed request, a malformed length/ID, or a request exceeding the rate limit.
- **Main Success Scenario:**
  1. VIF's firewall checks the source, direction, whitelist, rate limit, E2E/authentication and safety release.
  2. Non-conforming traffic is dropped or masked; no frame is transmitted to the vehicle bus.
  3. VIF increments the violation counter, logs a security/FFI event with context, requests a DTC, and signals rejection/feature withdrawal; repeated violations latch Fault/Inhibit as configured.
- **Alternative Scenarios:**
  - **A1 - Valid request after a single rejected frame:** the valid request is processed normally once release/E2E match; the rejected event is still logged.
  - **A2 - QM Linux VM attempts CAN access:** hypervisor has no CAN peripheral mapping; VIF firewall blocks any tunnelled attempt and logs the violation.
- **Fault Scenarios:**
  - **F1 - Flood/DoS from compute SoC:** rate limits drop excess traffic; safety-critical vehicle-state reception and forwarding are preserved; violation counter and event recorded.
  - **F2 - Spoofed safety release:** authentication/sequence check rejects it; fault latched; security incident logged.
- **Postconditions:**
  - Success: no unapproved actuation traffic on the vehicle bus; evidence recorded.
  - Failure / degraded: safe default output and Fault/Inhibit; safety-island fallback and chassis authority remain available.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-VIF-005, REQ-ADAS-VIF-010, REQ-ADAS-VIF-011 | SCN-ADAS-VIF-005 | HIL-VIF-005, SEC-VIF-001, UT-VIF-003 |
| REQ-ADAS-VIF-007, REQ-ADAS-VIF-012 | SCN-ADAS-VIF-005 | HIL-VIF-005 |
| REQ-ADAS-VIF-011, REQ-ADAS-VIF-012 | SCN-ADAS-VIF-008 | HIL-VIF-005, SEC-VIF-001, IT-VIF-004 |

### UC-ADAS-VIF-004: Degrade safely on vehicle network or actuator feedback loss

- **Actor(s):** PLAN, safety-island monitor, HMI/body (warning path), diagnostics (supporting).
- **Goal:** Withdraw ADAS actuation requests deterministically when vehicle signals or actuator feedback are lost, invalid or below voltage.
- **Preconditions:** VIF Normal with an active or pending ADAS motion request.
- **Trigger:** CAN FD timeout/E2E failure, SOME/IP service loss, actuator feedback invalid/unavailable, or supply voltage below the operating threshold.
- **Main Success Scenario:**
  1. VIF detects the timeout, E2E failure, implausible feedback or undervoltage.
  2. It invalidates affected signals, stops forwarding ADAS motion requests (safe default), enters Inhibit, and publishes invalid/unknown feedback with reason.
  3. PLAN withdraws the feature and requests driver warning; body/BCM receives warning/telltale request; a DTC with freeze-frame context is stored after debounce.
  4. When valid inputs/release and supply return and stay stable for the recovery time, VIF returns to Normal; ADAS re-engagement requires a fresh activation.
- **Alternative Scenarios:**
  - **A1 - Single dropped frame:** timeout not exceeded; no state change; error counter updated.
  - **A2 - Bus-off:** CAN controller recovery runs; VIF stays Inhibit/Fault until bus-off recovery and valid frames return; DTC recorded.
- **Fault Scenarios:**
  - **F1 - Actuator feedback stuck at a plausible but stale value:** E2E counter check detects staleness and withdraws the request.
  - **F2 - Low voltage during active request:** request is withdrawn before the ECU resets; VIF restarts in Init/Standby; no request is replayed automatically.
- **Postconditions:**
  - Success: safe default output, degradation visible to PLAN/HMI, DTC stored, controlled recovery.
  - Failure / degraded: Fault state and chassis/driver authority; vehicle safe state handled by safety island and chassis.
- **Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| REQ-ADAS-VIF-001, REQ-ADAS-VIF-002, REQ-ADAS-VIF-003, REQ-ADAS-VIF-007, REQ-ADAS-VIF-012 | SCN-ADAS-VIF-003, SCN-ADAS-VIF-004, SCN-ADAS-VIF-009 | HIL-VIF-003, HIL-VIF-004, HIL-VIF-006 |
| REQ-ADAS-VIF-006, REQ-ADAS-VIF-008, REQ-ADAS-VIF-014 | SCN-ADAS-VIF-006, SCN-ADAS-VIF-007 | HIL-VIF-004, HIL-VIF-006, VEH-VIF-001 |

## 6. Requirements

All ASIL entries are illustrative allocations pending the vehicle HARA. `Source` cites domain context, standards or explicit engineering assumptions.

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-ADAS-VIF-001 | Vehicle state acquisition and validation | SWC-ADAS-VIF shall acquire speed, wheel speeds, yaw rate, steering angle, brake/throttle and driver inputs, gear, door/latch/open state, power mode and actuator status over CAN FD and SOME/IP, validate E2E/sequence, range and plausibility, and substitute invalid/unknown flags after the configured signal timeout (30 ms CAN FD; 300 ms SOME/IP, illustrative). | Planning and safety supervision depend on fresh, valid vehicle state; invalid inputs must not be used silently. | D | [ADAS domain README](../../../book/02-domains/adas/README.md) section 1.3; [chassis](../../../book/02-domains/chassis/README.md) and [powertrain](../../../book/02-domains/powertrain/README.md) READMEs; `REQ-BODY-SYS-020`; engineering assumption | Test: HIL CAN FD/Ethernet interface and timeout tests, UT-VIF-001 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-003, SCN-ADAS-VIF-006, SCN-ADAS-VIF-009 | Draft |
| REQ-ADAS-VIF-002 | CAN FD E2E interface | SWC-ADAS-VIF shall transmit and receive CAN FD frames with the configured AUTOSAR E2E profile (CRC, alive counter, data ID), reject frames failing E2E, and enforce the defined cycle/timeout supervision for all safety-related vehicle signals. CAN FD data-link/physical layers follow ISO 11898-1/2; diagnostics over CAN use ISO 15765-2 where routed. | E2E detects corruption, loss, repetition, delay and masquerade on the vehicle bus; CAN FD is the primary chassis/powertrain interface. | D | AUTOSAR E2E Protocol; ISO 11898-2; ISO 15765-2; `REQ-BODY-SYS-021` (analogous body baseline); ADCU ASIL assumption | Test: HIL E2E fault injection (CRC, counter, Data ID, timeout), UT-VIF-002 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002, SCN-ADAS-VIF-003 | Draft |
| REQ-ADAS-VIF-003 | SOME/IP vehicle service interface | SWC-ADAS-VIF shall consume and provide vehicle-domain services over Automotive Ethernet using SOME/IP service discovery/subscription with version checking, timeouts and integrity/authentication where required for motion-related data, and shall mark services unavailable after discovery/subscription loss. | Ethernet services connect the controller to gateway, body and zonal functions; lost or version-mismatched services must not leave stale state. | D | AUTOSAR SOME/IP Protocol PRS; AUTOSAR AP Communication Management; ADAS domain README section 1.3; engineering assumption | Test: HIL SOME/IP discovery, timeout, version mismatch and spoof tests, IT-VIF-002 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-004 | Draft |
| REQ-ADAS-VIF-004 | Motion-request arbitration priority | SWC-ADAS-VIF shall arbitrate all motion requests by priority (driver/chassis ESC intervention > AEB > ACC/LKA > parking/comfort), allow only one active motion-request path, and ensure conflicting simultaneous requests cannot be forwarded to different actuators. | Conflicting steering/braking/torque requests are hazardous; clear priority and single-path ownership are required. | D | ADAS domain README section 1.3; chassis and powertrain domain READMEs; engineering assumption | Test: HIL priority/conflict matrix, UT-VIF-002 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002, SCN-ADAS-VIF-006, SCN-ADAS-VIF-009 | Draft |
| REQ-ADAS-VIF-005 | Actuator firewall and safety release | SWC-ADAS-VIF shall forward a motion request only when it carries a valid matching `SafetyRelease`, valid E2E/timestamp and an allowed envelope/policy flag; it shall drop or mask any other request within 20 ms (illustrative), signal rejection to the safety monitor/PLAN, and never expose a raw compute-SoC path to the CAN FD or Ethernet actuator interfaces. | The safety island is the last independent gate before actuation; a compromised or faulty compute partition must not actuate the vehicle. | D | ISO 26262-9:2018; ADAS domain README section 5.1; `REQ-BODY-SYS-026` (FFI baseline); engineering assumption | Test: HIL fault injection (missing/wrong release, E2E fault, out-of-policy request), SEC-VIF-001 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-005 | Draft |
| REQ-ADAS-VIF-006 | Driver override and chassis authority | SWC-ADAS-VIF shall treat driver brake/steer input above the calibrated override threshold and ESC/ABS/stability interventions as highest priority, cancel or yield the ADAS motion request within one 20 ms forwarding cycle (illustrative), and report the override/intervention to PLAN and the safety monitor. | Driver and stability-control authority must never be overridden by ADAS requests. | D | UN R157 01 series (driver override); chassis domain README; ADAS domain README section 5.1; engineering assumption | Test: HIL driver-override/ESC intervention, vehicle test | SCN-ADAS-VIF-002 | Draft |
| REQ-ADAS-VIF-007 | Stale input and actuator feedback handling | SWC-ADAS-VIF shall invalidate vehicle signals, actuator feedback, releases or service data that exceed their timeouts, shall stop forwarding stale requests, output the defined no-request default, signal degradation to PLAN/HMI, and store DTCs after debounce; recovery shall require valid inputs for the recovery period. | Stale commands or feedback can cause unintended actuation or hide actuator faults. | D | ADAS domain README section 5.1 degradation table; chassis domain README; engineering assumption | Test: HIL timeout/E2E/bus-off/feedback-loss tests, UT-VIF-004 | SCN-ADAS-VIF-003, SCN-ADAS-VIF-004, SCN-ADAS-VIF-007, SCN-ADAS-VIF-009 | Draft |
| REQ-ADAS-VIF-008 | Body/BCM request forwarding and state integration | SWC-ADAS-VIF shall forward warning/telltale, hazard-lamp-for-MRM and sensor cleaning/heating requests to the BCM/body domain over CAN FD or SOME/IP with defined priority and validity, and shall consume door/open state, power mode and cleaning status to gate ADAS functions per the feature specification. | Cross-domain coordination with body is needed for warnings, MRM conspicuity and sensor cleaning while body retains lamp ownership. | B | [Body domain README](../../../book/02-domains/body/README.md); body requirements catalogue `REQ-BODY-SYS-028`, `REQ-BODY-SYS-020`; ADAS domain README section 1.3; engineering assumption | Test: HIL body interface/telltale/hazard/cleaning test, IT-VIF-003 | SCN-ADAS-VIF-006, SCN-ADAS-VIF-007 | Draft |
| REQ-ADAS-VIF-009 | Vehicle feedback publication | SWC-ADAS-VIF shall publish validated vehicle status and actuator feedback (speed, steering angle, gear, door/open state, power mode, actuator availability/limits, last applied request, validity, E2E, timestamp) to PLAN, PERCEPT, the safety monitor, HMI and diagnostics at 10 ms (illustrative). | Perception, planning and supervision need consistent feedback; the driver/HMI needs accurate state. | D | ADAS domain README sections 1.3 and 5.1; engineering assumption | Test: HIL feedback interface/E2E test, IT-VIF-004 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002, SCN-ADAS-VIF-006, SCN-ADAS-VIF-009 | Draft |
| REQ-ADAS-VIF-010 | Gateway and FFI boundary | SWC-ADAS-VIF shall enforce a default-deny whitelist of allowed services/PDUs, directions, rates and timeouts between the compute SoC and vehicle buses, shall block raw CAN/Ethernet frame injection from the compute partition, and shall log and count policy violations. | The high-performance SoC is a mixed-criticality attack surface; strict FFI and gateway filtering limit propagation of faults or compromise. | D | ADAS domain README section 5.2; ISO/SAE 21434:2021; `REQ-BODY-SYS-026` (FFI baseline); UNECE R155; engineering assumption | Test: HIL/SIL fuzzing, flooding, unauthorised PDU injection, SEC-VIF-001 | SCN-ADAS-VIF-005 | Draft |
| REQ-ADAS-VIF-011 | Diagnostic authentication and signed policy | SWC-ADAS-VIF shall require UDS SecurityAccess (0x27) or Authentication (0x29) for privileged diagnostic services, configuration/FFI-policy writes and routines, shall verify the signature/version of the FFI policy and configuration before use, and shall reject unauthorised or invalid requests with a negative response and security event. | Vehicle-bus gateways and diagnostics are externally reachable attack surfaces; only authorised changes may alter actuation or filtering rules. | B | ISO 14229-1:2026; ISO/SAE 21434:2021; UNECE R155; ADAS domain README section 5.2; engineering assumption | Test: HIL UDS security/auth tests, SEC-VIF-001 | SCN-ADAS-VIF-005, SCN-ADAS-VIF-008 | Draft |
| REQ-ADAS-VIF-012 | Diagnostic trouble codes and freeze frames | SWC-ADAS-VIF shall store DTCs with freeze-frame context for persistent bus-off, signal timeout, E2E failure, rejected/blocked request, firewall violation, invalid policy and internal faults, and shall make them readable/clearable via UDS 0x19/0x14/0x22 with standard status rules. | Workshop diagnosis and security forensics need persistent, structured fault evidence. | QM | ISO 14229-1:2026; ISO 13400-2:2025; ADAS domain README section 5.3; engineering assumption | Test: HIL UDS diagnostic test, IT-VIF-004 | SCN-ADAS-VIF-003, SCN-ADAS-VIF-004, SCN-ADAS-VIF-005, SCN-ADAS-VIF-008, SCN-ADAS-VIF-009 | Draft |
| REQ-ADAS-VIF-013 | Forwarding timing and jitter | SWC-ADAS-VIF shall validate, arbitrate and forward an approved motion request within 20 ms (illustrative) of reception, with forwarding jitter no greater than 5 ms (illustrative), and shall report overruns to the safety monitor/PHM. | The actuation path must fit inside the end-to-end latency and FTTI budget. | D | ADAS domain README section 3 timing discussion; engineering assumption | Test: HIL timing/jitter measurement, timing analysis | SCN-ADAS-VIF-001, SCN-ADAS-VIF-002 | Draft |
| REQ-ADAS-VIF-014 | Low-voltage and startup inhibit | SWC-ADAS-VIF shall inhibit forwarding of any motion request until self-test and policy load complete and supply voltage is inside the operating range, shall withdraw actuation requests on undervoltage with debounce, and shall restart without replaying a previous request. | An under-voltage ECU could emit undefined outputs; startup and brown-out must default to no actuation request. | D | ISO 16750-2:2023; ADAS domain README section 5.1; engineering assumption | Test: HIL supply sweep/brown-out/startup test, UT-VIF-005 | SCN-ADAS-VIF-007 | Draft |

### Scenario Records

#### SCN-ADAS-VIF-001: Nominal approved ACC request and feedback cycle

- **Scenario ID and Title:** SCN-ADAS-VIF-001 - Nominal approved ACC request and feedback cycle.
- **Preconditions (Given):** VIF Normal; CAN FD and SOME/IP services healthy; FFI policy loaded; supply 13.5 V; PLAN Active with safety-monitor release for the request.
- **Trigger (When):** PLAN sends a valid E2E-protected ACC longitudinal request at 20 ms and the safety monitor issues a matching release.
- **Expected Behavior (Then):** VIF validates inputs and release, confirms no higher-priority driver/ESC request, forwards E2E-protected `MotionRequestFrame` to VCU/chassis within 20 ms (illustrative), and publishes `VehicleStatusFeedback` and applied status within 10 ms (illustrative); no DTC is stored.
- **Fault Injection:** One duplicated CAN FD frame and one delayed Ethernet service response during the cycle.
- **Recovery:** Duplicate frames are rejected by E2E/sequence; a delayed service response uses the last valid value until timeout; normal forwarding continues if validity is retained.
- **Linked Requirements:** REQ-ADAS-VIF-001, REQ-ADAS-VIF-002, REQ-ADAS-VIF-003, REQ-ADAS-VIF-004, REQ-ADAS-VIF-005, REQ-ADAS-VIF-009, REQ-ADAS-VIF-013.

#### SCN-ADAS-VIF-002: AEB and driver/ESC arbitration

- **Scenario ID and Title:** SCN-ADAS-VIF-002 - AEB and driver/ESC arbitration.
- **Preconditions (Given):** VIF Normal; an approved AEB or ACC request is being forwarded; driver input and ESC status signals valid.
- **Trigger (When):** Driver applies the brake or steering above the override threshold, or ESC/ABS reports an intervention, while an ADAS request is active.
- **Expected Behavior (Then):** VIF gives driver/ESC highest priority, cancels or yields the ADAS request within one 20 ms cycle (illustrative), does not forward an opposing request, reports the override/intervention to PLAN and the safety monitor, and requires a fresh approved request for re-engagement.
- **Fault Injection:** Simultaneous AEB + driver brake; stuck steering-angle sensor; ESC intervention message delayed by bus load.
- **Recovery:** The stronger safe deceleration is preserved without releasing a latched brake; a stuck sensor is flagged implausible and rejected with fallback; a late ESC frame is rejected and the safe default holds until valid input returns.
- **Linked Requirements:** REQ-ADAS-VIF-002, REQ-ADAS-VIF-004, REQ-ADAS-VIF-006, REQ-ADAS-VIF-009, REQ-ADAS-VIF-013.

#### SCN-ADAS-VIF-003: CAN FD frame loss and E2E failure

- **Scenario ID and Title:** SCN-ADAS-VIF-003 - CAN FD frame loss and E2E failure.
- **Preconditions (Given):** VIF Normal with an active ADAS motion request and healthy CAN FD chassis/powertrain traffic.
- **Trigger (When):** Vehicle-state frames stop beyond 30 ms (illustrative), or frames carry an E2E CRC error, sequence jump or corrupted payload; later the bus recovers.
- **Expected Behavior (Then):** Affected signals are invalidated, VIF enters Inhibit and stops forwarding ADAS requests within one cycle, publishes invalid feedback and a warning request, and stores a DTC with freeze-frame context after debounce; no stale value is used.
- **Fault Injection:** Missing frames, CRC corruption, alive-counter jump, repeated old frame, CAN controller bus-off, recovery with valid frames.
- **Recovery:** After bus-off recovery and valid frames for the recovery time (illustrative 300 ms), VIF returns to Normal; DTC heals per diagnostic rules; PLAN must re-engage with a fresh approved request.
- **Linked Requirements:** REQ-ADAS-VIF-001, REQ-ADAS-VIF-002, REQ-ADAS-VIF-007, REQ-ADAS-VIF-012.

#### SCN-ADAS-VIF-004: SOME/IP service discovery loss or timeout

- **Scenario ID and Title:** SCN-ADAS-VIF-004 - SOME/IP service discovery loss or timeout.
- **Preconditions (Given):** VIF Normal; vehicle services subscribed over Automotive Ethernet (power mode, door state, cleaning status, time sync); active feature.
- **Trigger (When):** A required SOME/IP service stops offering/subscribing beyond 300 ms (illustrative), reports a version mismatch, or returns invalid data.
- **Expected Behavior (Then):** VIF marks the service unavailable, applies safe defaults (for example door/power-mode unknown -> restrict or inhibit as configured), stops forwarding requests that depend on it, publishes degraded status, and stores a DTC.
- **Fault Injection:** Service stop/restart, TTL expiry, version mismatch, malformed SOME/IP payload, duplicate/replayed notification, network delay.
- **Recovery:** When discovery/subscription and valid data return and remain stable for the recovery time, the service is marked valid and Normal resumes; a replayed/malformed message is rejected and logged.
- **Linked Requirements:** REQ-ADAS-VIF-003, REQ-ADAS-VIF-007, REQ-ADAS-VIF-012.

#### SCN-ADAS-VIF-005: Unapproved request, spoofing and FFI violation

- **Scenario ID and Title:** SCN-ADAS-VIF-005 - Unapproved request, spoofing and FFI violation.
- **Preconditions (Given):** VIF Normal; safety-monitor release active for the legitimate request; FFI policy enforced.
- **Trigger (When):** The compute SoC or a compromised service sends a motion request without a valid matching safety release, a non-whitelisted CAN PDU/service, a replayed request, or a flood of requests.
- **Expected Behavior (Then):** VIF firewall drops or masks the traffic, no actuation frame reaches the vehicle bus, the violation and context are logged with a security/DTC event, PLAN/safety monitor is notified, and repeated violations latch Inhibit/Fault as configured.
- **Fault Injection:** Forged release token, replayed request ID, arbitrary CAN ID injection attempt from Linux VM, rate flood/DoS, malformed SOME/IP request, valid request after rejected frame.
- **Recovery:** A subsequent valid request with matching release and E2E is processed normally while the violation remains logged; latched Fault requires reset/service per configuration; security logs are retained.
- **Linked Requirements:** REQ-ADAS-VIF-005, REQ-ADAS-VIF-010, REQ-ADAS-VIF-011, REQ-ADAS-VIF-012.

#### SCN-ADAS-VIF-006: Door, gear and power-mode interlock

- **Scenario ID and Title:** SCN-ADAS-VIF-006 - Door, gear and power-mode interlock.
- **Preconditions (Given):** VIF Normal; low-speed parking manoeuvre or ACC active; body/powertrain states available.
- **Trigger (When):** A door/latch opens during a low-speed manoeuvre, gear changes out of the permitted range, or power mode changes out of READY while a request is pending.
- **Expected Behavior (Then):** VIF applies the configured interlock, blocks or withdraws the affected motion request within one cycle, forwards a warning/telltale request where configured, and reports the interlock reason in vehicle feedback; no actuation continues in an unintended state.
- **Fault Injection:** Door/latch signal lost (timeout), gear state absent or implausible, power mode drops to ACC/OFF, telltale/hazard request path loss.
- **Recovery:** When door/gear/power-mode state is valid and permits operation, a fresh approved request may resume; lost state signals keep the interlock active until valid; DTC stored for persistent signal faults.
- **Linked Requirements:** REQ-ADAS-VIF-001, REQ-ADAS-VIF-004, REQ-ADAS-VIF-008, REQ-ADAS-VIF-009.

#### SCN-ADAS-VIF-007: Low voltage and startup inhibit

- **Scenario ID and Title:** SCN-ADAS-VIF-007 - Low voltage and startup inhibit.
- **Preconditions (Given):** Vehicle wakes or is driving; VIF initialised or Normal; supply nominal 12 V.
- **Trigger (When):** Supply voltage falls below the operating threshold during an active request, or the ECU is starting with an old request pending.
- **Expected Behavior (Then):** VIF inhibits/withdraws all motion requests, outputs safe defaults, requests driver warning via PLAN/body, restarts in Init/Standby without replaying the old request, and does not forward actuation until self-test, policy load and valid inputs/release are confirmed with supply in range.
- **Fault Injection:** Supply sag/cold-crank profile, brown-out reset during active request, restart with stale request/release, policy missing at boot.
- **Recovery:** After supply returns and self-tests/policy load pass with valid inputs, VIF returns to Standby; any feature must be freshly engaged; DTC recorded for undervoltage.
- **Linked Requirements:** REQ-ADAS-VIF-007, REQ-ADAS-VIF-008, REQ-ADAS-VIF-014.

#### SCN-ADAS-VIF-008: Unauthorised diagnostic write and authorised routine

- **Scenario ID and Title:** SCN-ADAS-VIF-008 - Unauthorised diagnostic write and authorised routine.
- **Preconditions (Given):** Diagnostic tester connected via gateway (DoIP or CAN FD); VIF Normal/Standby; security access locked by default.
- **Trigger (When):** A tester attempts to write the FFI policy or run an actuator/selftest routine without authentication, then authenticates with valid credentials and repeats the request.
- **Expected Behavior (Then):** Unauthorised requests are rejected with a negative response and logged as a security event; after successful 0x27/0x29 authentication, an authorised routine executes within session/vehicle-state constraints, and policy/configuration writes are signature/version checked.
- **Fault Injection:** Brute-force/expired authentication, replayed security token, unsigned policy file, write attempt while driving, session timeout.
- **Recovery:** Failed authentication counts toward lockout; invalid policy is rejected and the previous valid policy stays active; session timeout locks access again; actions are auditable.
- **Linked Requirements:** REQ-ADAS-VIF-011, REQ-ADAS-VIF-012.

#### SCN-ADAS-VIF-009: Actuator feedback invalid or unavailable

- **Scenario ID and Title:** SCN-ADAS-VIF-009 - Actuator feedback invalid or unavailable.
- **Preconditions (Given):** VIF Normal; chassis/powertrain actuator feedback available; ADAS feature Active.
- **Trigger (When):** ESC/EPS/VCU reports an actuator fault/availability limit, or feedback frames become stale, implausible or missing.
- **Expected Behavior (Then):** VIF stops forwarding or constrains requests as configured, publishes actuator unavailable/limited status to PLAN/safety monitor within 10 ms (illustrative), marks the request invalid if required, and stores a DTC; the feature is withdrawn or degraded.
- **Fault Injection:** Actuator availability flag drops to fault, feedback stuck at plausible stale values, steering-angle feedback inconsistent with wheel speeds, powertrain torque limit zero.
- **Recovery:** When feedback is valid and consistently plausible for the recovery period, status returns valid; feature re-engagement requires a fresh activation; persistent faults latch until service.
- **Linked Requirements:** REQ-ADAS-VIF-001, REQ-ADAS-VIF-004, REQ-ADAS-VIF-007, REQ-ADAS-VIF-009, REQ-ADAS-VIF-012.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Type | Purpose |
|---|---|---|
| `state` | enum Init/Standby/Normal/Inhibit/Fault | VIF operating state |
| `motionRequest` | struct: request ID, timestamp, accel, steer, gear, E2E | Received proposed request |
| `releaseState` | struct: token, request ID, sequence, fallback mode, heartbeat age | Safety-monitor release supervision |
| `vehicleSignals` | struct: speed, wheel speeds, yaw, steering angle, brake, gear, driver inputs, E2E status | Validated vehicle motion state |
| `bodyState` | struct: power mode, door/latch, cleaning status, validity | Body/service state |
| `actuatorFeedback` | struct: availability, limits, applied request, fault flags | Chassis/powertrain feedback |
| `signalAge[signal]`, `serviceAge[service]` | uint16 (ms) | Timeout supervision |
| `arbitrationWinner` | enum Driver/ESC/AEB/ACC/LKA/Parking/None | Current highest-priority request path |
| `firewallCounters` | per-policy rule counters | Violation/rate-limit evidence |
| `ffiPolicyVersion`, `ffiPolicyValid` | string / bool | FFI policy identity and signature status |
| `supplyVoltage` | uint16 (mV) | Undervoltage/startup inhibit |
| `diagSession`, `securityLevel` | enum | UDS session/authentication state |

**Error detection and reaction**

| Error | Detection | Reaction | Reported to |
|---|---|---|---|
| Invalid signal value / malformed frame | Range, schema and length checks | Reject frame; use invalid flag; apply safe default; increment error counter | PLAN/feedback, diagnostics |
| E2E/CRC failure or counter jump | AUTOSAR E2E check | Reject frame; if persistent after debounce -> Inhibit; DTC | PLAN, safety monitor, diagnostics |
| Signal timeout (CAN FD 30 ms; SOME/IP 300 ms, illustrative) | Age timers | Invalidate signal/service; stop dependent request forwarding; DTC after debounce | PLAN/HMI, diagnostics |
| Missing/mismatched safety release | Release token/ID/sequence check and 30 ms timeout | Drop request; no actuation frame; signal rejection to PLAN/safety monitor | Safety monitor, diagnostics |
| Driver override / ESC intervention | Driver input threshold; ESC status | Highest priority; cancel/yield ADAS request; report override | PLAN/HMI, diagnostics |
| Non-whitelisted/oversized/flood traffic (FFI violation) | Firewall policy check, rate limiter | Drop/mask; log event; request DTC; repeated -> Fault/Inhibit | Safety monitor, security log, diagnostics |
| CAN bus-off / network loss | CAN controller error state; supervision | Stop forwarding; enter Inhibit/Fault; attempt controlled recovery; DTC | PLAN, diagnostics |
| SOME/IP discovery/subscription loss or version mismatch | Service discovery/TTL and version check | Mark service unavailable; safe default; DTC; recover on valid re-subscription | PLAN, diagnostics |
| Supply undervoltage | Voltage monitor and debounce | Inhibit all motion requests; safe default; reset-safe restart; DTC | PLAN/HMI, diagnostics |
| Unauthorised diagnostic/policy write | Session/security level and signature/version check | Negative response; reject change; log security event; lockout counter | Diagnostics/security log |
| RAM/ROM/clock/lockstep self-test failure | BIST, lockstep, ECC, watchdog | Fault state; no request forwarding; reset via safety path; hardware default | Safety island, diagnostics |

## 8. Scheduling and Resource Notes

- **Execution model:** AUTOSAR Classic Platform application on the safety-island lockstep MCU (see [architecture.md](../architecture.md)). CAN FD reception/transmission and E2E processing run in a 10 ms task (illustrative); motion-request arbitration/forwarding runs in a 20 ms or event-triggered task with higher priority than diagnostics; SOME/IP/vehicle service handling and body request handling run at 20-100 ms (illustrative); UDS/diagnostic handling runs in lower-priority tasks.
- **WCET budget (illustrative):** CAN FD RX + E2E + signal update <= 1.5 ms per 10 ms cycle; arbitration + firewall + TX preparation <= 2 ms per request; SOME/IP service handling <= 3 ms per cycle; total request validation-to-forward <= 20 ms and jitter <= 5 ms (illustrative). These are engineering assumptions to be confirmed by measurement and the end-to-end latency budget in [working-concept.md](../working-concept.md).
- **Memory:** static allocation; bounded signal/service/PDU tables; policy whitelist in protected memory with CRC/signature check; no dynamic allocation in the control path; diagnostic buffers separate from safety buffers.
- **Reentrancy and consistency:** single-writer double-buffered vehicle-state snapshot with sequence counter; E2E checked before publishing; CAN ISR only moves frames to queues, processing runs in tasks; firewall checks run before any transmit request; watchdog/WdgM checkpoints supervised by the independent safety monitor.
- **Isolation:** VIF runs on the safety island with its own clock/reset/power supervision; no write access from the compute SoC except the controlled `MotionRequest` boundary; no shared memory that bypasses E2E/release checks.

## 9. Verification

| Test level | Method | Coverage / pass criteria |
|---|---|---|
| Unit | `UT-VIF-001` signal validation/timeout logic; `UT-VIF-002` arbitration priority matrix; `UT-VIF-003` firewall/release/policy checks; `UT-VIF-004` E2E/timeout/bus-off state machine; `UT-VIF-005` startup/undervoltage inhibit | All states/guards/priority combinations covered; ASIL D coverage/method per ISO 26262-6; no unapproved request can be transmitted; driver override always wins |
| Integration | `IT-VIF-001` CAN FD chassis/VCU/powertrain interface and E2E; `IT-VIF-002` SOME/IP gateway/body services; `IT-VIF-003` body/BCM hazard/telltale/cleaning path; `IT-VIF-004` feedback and diagnostics/DTC path | E2E/timeout/discovery behave as specified; body requests are delivered and gated; feedback matches applied request; DTC/freeze-frame readable |
| HIL | `HIL-VIF-001` nominal motion/feedback timing; `HIL-VIF-002` driver/ESC/AEB arbitration; `HIL-VIF-003` CAN FD loss/E2E/bus-off; `HIL-VIF-004` SOME/IP timeout and body interface; `HIL-VIF-005` firewall/FFI/request rejection; `HIL-VIF-006` low voltage/startup/feedback loss | Forwarding latency <= 20 ms (illustrative), jitter <= 5 ms; override cancel <= 1 cycle; safe defaults verified; no unapproved frame on bus; DTCs stored |
| Security | `SEC-VIF-001` fuzzing, replay, spoofed release, unauthorised policy/diagnostic writes, rate flooding | No bypass of firewall/release; unauthorised requests rejected and logged; authenticated service works; no memory corruption/crash |
| Vehicle | Integration with real chassis/powertrain/body ECUs: ACC/AEB/override, gear/door/power-mode interlocks, low-voltage profile, diagnostics | Signals, timing and arbitration match OEM interface specifications; driver/ESC authority verified; no unintended actuation in fault injection |

## 10. Traceability

| Upstream requirement / source | This SWC requirement | Scenario | Test |
|---|---|---|---|
| [ADAS domain README](../../../book/02-domains/adas/README.md) sections 1.3 and 5.1; [chassis domain](../../../book/02-domains/chassis/README.md); [powertrain domain](../../../book/02-domains/powertrain/README.md); `REQ-BODY-SYS-020` | REQ-ADAS-VIF-001, REQ-ADAS-VIF-002, REQ-ADAS-VIF-003 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-003, SCN-ADAS-VIF-004 | HIL-VIF-001, HIL-VIF-003, HIL-VIF-004, IT-VIF-001, IT-VIF-002 |
| ADAS domain README section 1.3; chassis/powertrain READMEs; UN R157 01 series (driver override) | REQ-ADAS-VIF-004, REQ-ADAS-VIF-006 | SCN-ADAS-VIF-002, SCN-ADAS-VIF-006 | HIL-VIF-002, UT-VIF-002, VEH-VIF-001 |
| ISO 26262-9:2018; ADAS domain README section 5.1; `REQ-BODY-SYS-026` (FFI baseline); ISO/SAE 21434:2021 | REQ-ADAS-VIF-005, REQ-ADAS-VIF-010 | SCN-ADAS-VIF-005 | HIL-VIF-005, SEC-VIF-001, UT-VIF-003 |
| [Body domain README](../../../book/02-domains/body/README.md); [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) `REQ-BODY-SYS-020`, `REQ-BODY-SYS-028`; ADAS domain README section 1.3 | REQ-ADAS-VIF-008 | SCN-ADAS-VIF-006, SCN-ADAS-VIF-007 | HIL-VIF-004, IT-VIF-003, HIL-VIF-006 |
| ADAS domain README section 5.1 (degradation/feedback); AUTOSAR E2E Protocol; ISO 16750-2:2023 | REQ-ADAS-VIF-007, REQ-ADAS-VIF-009, REQ-ADAS-VIF-013, REQ-ADAS-VIF-014 | SCN-ADAS-VIF-001, SCN-ADAS-VIF-003, SCN-ADAS-VIF-007, SCN-ADAS-VIF-009 | HIL-VIF-001, HIL-VIF-003, HIL-VIF-006, UT-VIF-005 |
| ADAS domain README sections 5.2 and 5.3; ISO 14229-1:2026; ISO 13400-2:2025; ISO/SAE 21434:2021; UNECE R155 | REQ-ADAS-VIF-011, REQ-ADAS-VIF-012 | SCN-ADAS-VIF-005, SCN-ADAS-VIF-008 | SEC-VIF-001, HIL-VIF-005, IT-VIF-004 |

**V-model note.** No ADAS feature specification exists yet in `specs/NNN-*` (checked 2026-12-25). Cross-domain body requirements `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026` and `REQ-BODY-SYS-028` are referenced from the [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md); they remain owned by the body domain and are not redefined here. When an ADAS feature spec is created, map `REQ-ADAS-VIF-NNN` into the feature-level `REQ`/`SYS`/`ARCH`/`MOD` chain and paired ATP/STP/ITP/UTP tests per the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). Consolidated trace: [requirements-trace.md](../requirements-trace.md).

## 11. References

1. [ADAS/AD domain README](../../../book/02-domains/adas/README.md), [chassis domain README](../../../book/02-domains/chassis/README.md), [powertrain domain README](../../../book/02-domains/powertrain/README.md), [body domain README](../../../book/02-domains/body/README.md) and [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) (accessed 2026-12-25).
2. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
3. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25).
4. [UNECE R155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25).
5. [ISO 11898-2:2026 - CAN high-speed physical medium attachment](https://www.iso.org/standard/90697.html) and [ISO 11898-2:2016 catalogue page](https://www.iso.org/standard/67244.html) (accessed 2026-12-25).
6. [ISO 15765-2:2016 - DoCAN transport protocol](https://www.iso.org/standard/66574.html) (accessed 2026-12-25).
7. [ISO 14229-1:2026 - UDS application layer](https://www.iso.org/standard/87962.html) and [ISO 13400-2:2025 - DoIP](https://www.iso.org/standard/13400-2) (accessed 2026-12-25).
8. [ISO 16750-2:2023 - Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
9. [UN R157 01 series amendment (ALKS) PDF](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) (accessed 2026-12-25).
10. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25).
11. [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
12. [AUTOSAR SOME/IP Protocol Specification R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) and [AUTOSAR AP Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) (accessed 2026-12-25).
13. [AUTOSAR Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) (accessed 2026-12-25).
14. [AUTOSAR Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-25).
