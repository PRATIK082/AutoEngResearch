# SWC-HVAC-DIAG: Actuator Stall, Sensor Fault and UDS Diagnostics

**SWC ID:** SWC-HVAC-DIAG
**ECU:** `ECU-BODY-HVAC` ([README](../README.md), [architecture](../architecture.md))
**Status:** Draft (2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Purpose and Responsibilities

`SWC-HVAC-DIAG` supervises air-path actuators, climate sensors and communication interfaces of `ECU-BODY-HVAC`, and provides UDS diagnostic behaviour and DTC reporting. It detects blower open/short/stall within 2 s (illustrative) and blend/mode/recirculation flap stall or feedback deviation within 5 s (illustrative), verifies sensor range/stuck/rate/cross-plausibility, checks LIN/CAN E2E counters and checksums, gates UDS 0x2F and 0x31 routines behind extended session, SecurityAccess 0x27 or authenticated 0x29, standstill and a 30 s cap (illustrative), and publishes `SensorValid` and `FaultFlags` to [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md). It does **not** compute the AUTO control law or render the panel display; those belong to [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) and [SWC-HVAC-HMI](SWC-HVAC-HMI.md). All DTC hex codes and thresholds are **(illustrative)** placeholders following the [Climate Control](../../../book/02-domains/body/03-functions/climate-control.md) page.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P_BlowerFb` | `BlowerFbType` (`IF-HVAC-CTRL-003`) | MCAL / blower driver | 10 ms | PWM duty, tach pulses, motor current, supply voltage |
| `P_FlapFb` | `FlapFbType` (`IF-HVAC-CTRL-004`) | MCAL / flap drivers | 10 ms | Blend, mode and recirculation target/actual position, current, end-stop |
| `P_SensorRaw` | `SensorRawType` (`IF-HVAC-CTRL-002`) | MCAL / LIN sensors | 20-200 ms | Cabin/ambient NTC, humidity, PM2.5, refrigerant pressure ADC |
| `P_BusFrames` | `BusFrameType` (`IF-HVAC-HMI-003`, `IF-HVAC-CTRL-001`) | Com / LinIf / CanIf | Event | Rolling counter, checksum, cycle supervision |
| `P_CtrlTargets` | `ActuatorTargetType` | [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) via RTE | 10 ms | Blower and flap commands used for deviation detection |
| `P_VehState` | `VehStateType` (`IF-HVAC-CTRL-001`) | BCM / gateway | 20-100 ms | Standstill and gear/Park interlock for actuator tests |
| `P_UdsRequest` | `UdsRequestType` (`IF-HVAC-DIAG-001`) | Dcm via RTE | Event | Read/clear DTC, live data, writes, actuator routines |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P_SensorValid` | `ValidityFlagsType` | [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) | 10-20 ms | Per-signal validity; false forces degraded or safe state |
| `P_FaultFlags` | `FaultFlagsType` | [SWC-HVAC-CTRL](SWC-HVAC-CTRL.md) | 10-20 ms | Blower/flap stall, pressure fault, network fault bits |
| `P_DiagAuth` | `DiagAuthType` (`IF-HVAC-DIAG-001`) | [SWC-HVAC-HMI](SWC-HVAC-HMI.md) | Event | Indicates active authorised actuator-test session |
| `P_WarnReq` | `WarnReqType` | [SWC-HVAC-HMI](SWC-HVAC-HMI.md), BCM cluster path | Event | Climate/visibility warning on confirmed fault |
| `P_DemEvent` | `DemEventType` (`IF-HVAC-DIAG-002`) | Dem / Dcm | Event | Failure status, snapshot and healing |

## 3. Internal Behaviour and State Machine

`Stall_Sensor_Plaus` runs at 10-20 ms with fixed-size feedback windows and bounded debounce counters. Blower stall is confirmed on current above threshold combined with missing tach or speed deviation for 2 s (illustrative); flap stall is confirmed when position feedback fails to follow target for 5 s (illustrative) or end-stop/current indicates a jam. Sensor plausibility combines ADC window, stuck-signal variation, rate-of-change and cross-checks (cabin vs ambient, humidity vs fogging, pressure vs compressor state). Confirmed faults set `FaultFlags`, report to Dem with snapshot, and latch the safe-state request until healing conditions are met.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Monitoring: self test passed
    Monitoring --> Debounce: deviation detected
    Debounce --> Monitoring: signal recovered before threshold
    Debounce --> Confirmed: debounce elapsed
    Confirmed --> Latched: fail-safe requested and Dem set
    Latched --> Monitoring: ignition cycle and fault healed
    Monitoring --> SecuredSession: extended session and auth valid
    SecuredSession --> Monitoring: session ended or 30 s cap
    SecuredSession --> Latched: standstill or auth violated
```

## 4. Sequence Diagram

`SCN-HVAC-DIAG-001` and `SCN-BODY-CLI-003` illustrate blower stall detection, DTC storage and UDS read-after-repair.

```mermaid
sequenceDiagram
    participant RTE as RTE and Drivers
    participant DIAG as SWC-HVAC-DIAG
    participant DEM as Dem and Dcm
    participant CTRL as SWC-HVAC-CTRL
    participant TEST as Diagnostic Tester
    RTE->>DIAG: Blower current high and tach missing
    DIAG->>DIAG: Debounce 2 s stall window
    DIAG->>DEM: Dem_SetEventStatus B1D40-96 failed with snapshot
    DIAG->>CTRL: FaultFlags blower stall
    DIAG->>RTE: WarnReq true
    TEST->>DEM: UDS 0x19 ReadDTCInformation
    DEM-->>TEST: DTC and snapshot
    TEST->>DEM: UDS 0x27 SecurityAccess and 0x31 re-home after repair
    DEM-->>DIAG: Healing and clear on 0x14
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-HVAC-DIAG-001` | Blower or flap deviation during Defrost | Accumulate stall timer and feedback window, confirm fault, set `FaultFlags` and Dem event, request warning | Fail-safe airflow path active; history DTC stored |
| `UC-HVAC-DIAG-002` | Fault condition removed after repair | Count consecutive fault-free cycles (illustrative 3-5; 40 for communication) and heal Dem event | `FaultFlags` cleared, normal control restored after ignition cycle or healed condition |
| `UC-HVAC-DIAG-003` | Unauthenticated or unsafe diagnostic/remote request | Reject 0x2E/0x2F/0x31 without extended session, 0x27/0x29 auth or standstill; log event | No actuator motion or calibration write; security event recorded |
| `UC-HVAC-DIAG-004` | Tester reads live data or DTCs | Serve UDS 0x22 and 0x19 with setpoint, blower, flap and pressure values and snapshots | Diagnostic conformance without affecting control beyond session rules |

## 6. Requirements

| ID | Requirement | ASIL (illustrative) | Verification | Scenarios |
|---|---|---|---|---|
| `REQ-HVAC-DIAG-001` | The SWC shall detect blower open circuit, short circuit, stall or tach/current deviation within 2 s (illustrative) and store `B1D40-11`, `B1D40-13` or `B1D40-96` (illustrative). | ASIL A | Bench stall / HIL fault injection | `SCN-HVAC-DIAG-001`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-DIAG-002` | The SWC shall detect blend, mode or recirculation flap stall or feedback deviation within 5 s (illustrative), store `B1D41-11`, `B1D41-13` or `B1D41-62` (illustrative), and support UDS 0x31 re-homing. | ASIL A | Bench jam / UDS 0x31 test | `SCN-HVAC-DIAG-002`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-DIAG-003` | The SWC shall check cabin/humidity/PM2.5/pressure sensors for range, stuck-signal, rate-of-change and cross-plausibility, publishing `SensorValid` and `B1D42-62`, `B1D44-62`, `B1D45-11`, `B1D45-13` or `U1D41-87` (illustrative). | ASIL A / QM | HIL sensor fault injection | `SCN-HVAC-DIAG-003`; `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` |
| `REQ-HVAC-DIAG-004` | The SWC shall verify rolling counter and checksum on LIN/CAN frames and supervise the 1 s panel heartbeat (illustrative) and 200 ms powertrain timeout (illustrative), storing `U0164-87` and `U0100-87`. | ASIL A / QM | HIL bus fault injection | `SCN-HVAC-DIAG-004`; `SCN-BODY-CLI-004` |
| `REQ-HVAC-DIAG-005` | The SWC shall store confirmed DTCs with snapshot data (setpoint, blower duty/current/tach, flap target/actual, pressure, supply, counters) per illustrative SAE J2012-style `B1D4x`/`U1D4x` mapping. | QM | UDS 0x19 snapshot read | `SCN-HVAC-DIAG-001`; `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` |
| `REQ-HVAC-DIAG-006` | The SWC shall support UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x2E, 0x2F, 0x31, 0x3E and 0x85 over LIN or DoCAN. | QM | UDS conformance test | `SCN-HVAC-DIAG-004`; `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| `REQ-HVAC-DIAG-007` | The SWC shall gate 0x2F and 0x31 actuator routines on extended session, SecurityAccess 0x27 or authenticated 0x29, standstill and a 30 s override limit (illustrative). | QM | HIL security/standstill matrix | `SCN-HVAC-DIAG-004`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-DIAG-008` | The SWC shall heal communication faults after 40 fault-free cycles (illustrative) and other faults after 3-5 fault-free cycles (illustrative), or clear on UDS 0x14. | QM | HIL recovery test | `SCN-HVAC-DIAG-004`; `SCN-BODY-CLI-004` |
| `REQ-HVAC-DIAG-009` | The SWC shall support independent WdgM/board-watchdog supervision and latch the safe-state flag on loss of supervision or reset. | ASIL A | HIL watchdog reset test | `SCN-HVAC-DIAG-004`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-DIAG-010` | The SWC shall log rejected remote preconditioning and rejected secured diagnostic attempts for security event reporting. | QM | HIL security log inspection | `UC-HVAC-DIAG-003`; `SCN-BODY-CLI-005` |

**Local scenarios:**

| Scenario ID | Title | Preconditions / Trigger | Expected Behavior | Fault Injection / Recovery |
|---|---|---|---|---|
| `SCN-HVAC-DIAG-001` | Blower stall during Defrost | Vehicle at 30 km/h in Defrost, blower 80 % (illustrative) | Stall within 2 s, `B1D40-96`, `FaultFlags`, warning and fail-safe airflow | Inject over-current then zero current with missing tach; recover after ignition cycle with valid feedback |
| `SCN-HVAC-DIAG-002` | Blend door jam during Defrost | Blend target full hot, actuator jammed cold | Stall within 5 s, `B1D41-62`, fail-safe airflow | Re-home with UDS 0x31 after repair; 0x2F refused without auth/standstill |
| `SCN-HVAC-DIAG-003` | Refrigerant pressure and humidity sensor faults | Compressor requested, AUTO/Defrost active | Invalid pressure removes compressor request <= 100 ms; invalid humidity falls back to recirculation timer | Inject ADC open/short and implausible value; heal after valid cycles |
| `SCN-HVAC-DIAG-004` | Bus loss, UDS security and watchdog | READY, LIN/CAN nominal | `U0164-87` after 1 s panel loss, `U0100-87` on powertrain timeout; 0x2F/0x31 gated by 0x27/0x29, standstill, 30 s cap | Corrupt checksum, suppress frames, attempt unauthenticated write, trigger watchdog; verify DTC snapshot and recovery |

## 7. Internal Data and Error Handling

- **Key state:** static 8-sample feedback window per actuator, bounded stall timers (2 s blower, 5 s flap, illustrative), sensor filter/plausibility state, E2E counter history per frame, Dem event debounce counters, secured-session timer (30 s cap, illustrative).
- **Error detection and reaction:**

| Fault | Detection | Reaction | DTC (illustrative) |
|---|---|---|---|
| Blower open / short / stall | Current window, tach deviation, 2 s debounce | `FaultFlags` stall, safe-state latch, Dem + warning | `B1D40-11`, `B1D40-13`, `B1D40-96` |
| Flap stall / deviating feedback | Target-actual deviation, end-stop, over-current, 5 s debounce | `FaultFlags` stall, safe-state latch, Dem + warning | `B1D41-11`, `B1D41-13`, `B1D41-62` |
| Cabin / humidity sensor fault | ADC window, stuck signal, cross-plausibility | `SensorValid` false, fallback in CTRL | `B1D42-62`, `B1D44-62`, `U1D41-87` |
| Pressure sensor fault | ADC window and rate-of-change | `FaultFlags` pressure, compressor removed <= 100 ms | `B1D45-11`, `B1D45-13`, `B1D45-62` |
| LIN / CAN message loss | 1 s heartbeat, 200 ms timeout, counter/checksum | `FaultFlags` network, fallback in CTRL | `U0164-87`, `U0100-87` |
| Unauthorised UDS routine | Session / 0x27 or 0x29 / standstill / 30 s matrix | Reject request, log security event | Security event (illustrative) |

## 8. Scheduling and Resource Notes

`Stall_Sensor_Plaus` runs at 10-20 ms with WCET <= 1.0 ms (illustrative); `Dem_Debounce` and `Diag_Tx` run at 100 ms or on event with WCET <= 1.0 ms (illustrative). Static buffers and bounded loops only; no dynamic allocation or recursion. Watchdog checkpoint is supervised independently of application tasks. See [architecture.md](../architecture.md) Section 4.

## 9. Verification

SIL unit tests cover E2E counter/checksum handling, debounce timers, sensor plausibility matrices, healing counters and UDS session/security gating; bench tests inject blower stall, flap jam, sensor open/short and supply brown-out; HIL verifies DTC storage/read/clear with 0x19/0x22/0x14, secured 0x2F/0x31 routines and watchdog safe-state reaction against `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` and `SCN-BODY-CLI-005`. UDS conformance follows [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-25).

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenario | Verification |
|---|---|---|---|
| `REQ-BODY-CLI-004` | `REQ-HVAC-DIAG-001`, `REQ-HVAC-DIAG-002`, `REQ-HVAC-DIAG-009` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` | HIL stall / fail-safe |
| `REQ-BODY-CLI-005` | `REQ-HVAC-DIAG-003` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002` | HIL sensor injection |
| `REQ-BODY-CLI-006` | `REQ-HVAC-DIAG-003` | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | HIL pressure fault |
| `REQ-BODY-CLI-008` | `REQ-HVAC-DIAG-010` | `SCN-BODY-CLI-005` | HIL security log |
| `REQ-BODY-CLI-009` | `REQ-HVAC-DIAG-001`, `REQ-HVAC-DIAG-002`, `REQ-HVAC-DIAG-005`, `REQ-HVAC-DIAG-009` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` | Bench stall / HIL |
| `REQ-BODY-CLI-010` | `REQ-HVAC-DIAG-004`, `REQ-HVAC-DIAG-005`, `REQ-HVAC-DIAG-006`, `REQ-HVAC-DIAG-007`, `REQ-HVAC-DIAG-008` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | UDS conformance / HIL network |

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| UDS defines DTC read, live data, write, I/O control and routine services, with security access defined in ISO 14229-1 and LIN transport in ISO 14229-7 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html); [Wikipedia - Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services) | Standards / secondary source; accessed 2026-12-25. DTC hex codes, 30 s cap and healing cycles are **(illustrative)** |
| HVAC control modules provide blower diagnostics and multi half-bridge flap drivers with feedback | [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control) | Vendor claim; accessed 2026-12-25. 2 s blower and 5 s flap detection thresholds are **(illustrative)** |
| ISO 26262:2018 addresses safety mechanisms and independent monitoring; ISO/SAE 21434 addresses security event handling | [ISO 26262:2018](https://www.iso.org/standard/68383.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Standards; accessed 2026-12-25. Provisional ASIL A is **(illustrative)** |

## References

1. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
2. [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
3. [Wikipedia - Unified Diagnostic Services](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services) - accessed 2026-12-25.
4. [Infineon - HVAC control module](https://www.infineon.com/application/automotive-hvac-control) - accessed 2026-12-25.
5. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
6. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
7. [Climate Control function page](../../../book/02-domains/body/03-functions/climate-control.md).
8. [Body DTC Catalogue](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md).
9. [Requirements Trace](../requirements-trace.md) | [Level Chain](../level-chain.md).
