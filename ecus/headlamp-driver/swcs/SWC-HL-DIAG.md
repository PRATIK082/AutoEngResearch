# SWC-HL-DIAG: Headlamp Diagnostics and Protection Software Component

**ECU:** ECU-BODY-HLD  
**Interfaces:** `IF-HLD-DIAG-001..008`  
**Requirements:** `REQ-HLD-DIAG-001..010`; **Scenarios:** `SCN-HLD-DIAG-001..006`; **Use cases:** `UC-HLD-DIAG-001..004`  
**Status:** Draft (working baseline, 2026-12-26). Numeric values are *(illustrative)* unless cited from a standard.  
**Related:** [README.md](../README.md), [architecture.md](../architecture.md), [working-concept.md](../working-concept.md), [requirements-trace.md](../requirements-trace.md), [SWC-HL-BEAM](SWC-HL-BEAM.md).  
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Purpose and Responsibilities

SWC-HL-DIAG supervises the electrical and thermal health of the ECU-BODY-HLD headlamp channels. It detects LED open-load, short-to-ground, short-to-battery and overcurrent faults with PWM blanking and debounce, computes thermal derating and shutdown from board NTC and driver die temperature, gates diagnosis to a valid supply window, stores and heals DTCs through AUTOSAR Dem, supports UDS services and EOL lamp tests with security interlocks, and verifies LIN node identity / CAN FD E2E health. It publishes `DeratingCmd`, `ChannelShutdownCmd` and `FaultStatusBroadcast` to [SWC-HL-BEAM](SWC-HL-BEAM.md) and the Headlamp Control CDD. It does not own lamp-mode arbitration (BEAM/BCM), diagnostic transport implementation (AUTOSAR Dcm/Dem), or cluster telltale rendering. Safety assumption: ASIL A local diagnostic monitoring path (SEooC assumption, confirm by HARA), QM for workshop and EOL diagnostics.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-HLD-DIAG-001` | `ChCurrentFeedback` per-channel filtered current (mA) | IoHwAb / ADC via CDD | 10 ms / 20 ms | Sampled outside PWM blanking window |
| `IF-HLD-DIAG-002` | `DriverFaultFlag`, `DieTemp`, `BoardNtc` | CDD fault ISR / IoHwAb | Event + 20 ms | Hardware latch plus task confirmation |
| `IF-HLD-DIAG-003` | `SupplyVoltageDiag` (mV) | IoHwAb / SBC | 20 ms | Freeze diagnosis outside 9-16 V (ISO 16750-2:2023 code C) |
| `IF-HLD-DIAG-007` | `UdsDiagCtrl` service requests, DID/RID data, security state | Dcm / Dem | Event | SecurityAccess 0x27 / Authentication 0x29 required for writes |
| `IF-HLD-DIAG-008` | `NodeIdentityRequest` / BCM address assignment | Com / RTE | Startup + event | Address-dependent outputs held off until verified |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-HLD-DIAG-004` | `DiagEventDem` event ID, status, freeze-frame snapshot | AUTOSAR Dem / FiM | Event | Snapshot: supply, current, duty, temperatures, channel state |
| `IF-HLD-DIAG-005` | `FaultStatusBroadcast` per-channel fault mask and thermal status | [SWC-HL-BEAM](SWC-HL-BEAM.md), Com (`IF-BCM-LIGHT-002`) | 20 ms / event | Enables single-channel fault containment |
| `IF-HLD-DIAG-006` | `DeratingCmd` (percent ceiling), `ChannelShutdownCmd` (mask) | CDD and [SWC-HL-BEAM](SWC-HL-BEAM.md) (`IF-HLD-BEAM-008`) | 20 ms / event | Highest arbitration priority in CDD |
| `IF-HLD-DIAG-007` | `UdsDiagCtrl` response data, DID/RID readouts, DTC status | Dcm / tester via gateway | Event | EOL test and channel override interlocked |
| `IF-HLD-DIAG-008` | `NodeIdentityStatus` logical address, position identity, lock state | BEAM, Com, Dcm | Startup + event | Production lock enforced after EOL |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> IdentityCheck: ADC and driver self-test OK
    IdentityCheck --> Monitor: identity verified and supply in window
    IdentityCheck --> IdentityFault: address conflict or unverified
    IdentityFault --> IdentityCheck: valid assignment
    Monitor --> Derating: temperature above start
    Derating --> Monitor: cool down hysteresis and retry OK
    Derating --> ThermalShutdown: trip threshold or retry limit
    ThermalShutdown --> Monitor: cool down and restart permitted
    Monitor --> FaultLatch: open or short confirmed
    FaultLatch --> Monitor: fault healed and aging complete
    Monitor --> DiagFrozen: supply outside 9 to 16 V
    DiagFrozen --> Monitor: supply back in window
    Monitor --> WorkshopOverride: authorized UDS session and standstill
    WorkshopOverride --> Monitor: override released or timeout
```

**Detection algorithms (illustrative parameters)**

- **Open load:** after 2 blanking PWM cycles, compare filtered channel current against the configured open threshold (40 mA) while the channel is commanded ON; confirm on 10 consecutive 20 ms samples (200 ms). Cold-diagnosis pulses are emitted only on channels configured for cold diagnosis to avoid ghost glow.
- **Short to ground / battery / overcurrent:** latch hardware comparator or driver fault flag and confirm in 2 consecutive 20 ms task cycles (40 ms); immediately force `ChannelShutdownCmd` for the affected channel only.
- **LED plausibility:** compare measured current with the commanded setpoint and valid-load envelope (deviation > +/-20 %, illustrative) to suppress false open-load DTCs from LED load behaviour (problem pattern [PP-BODY-002](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)).
- **Thermal derating:** piecewise-linear interpolation on a static const curve using board NTC and driver die temperature, start at 85 degC board / 125 degC die, floor 30 % critical low beam and 0 % DRL/matrix at 115 degC board, full thermal shutdown at 115 degC board or 150 degC die; restart hysteresis 5-10 K and bounded retry count 3 (all illustrative).
- **Supply gating:** freeze diagnosis and suppress nuisance DTCs outside 9-16 V (ISO 16750-2:2023 code C); report supply DTC only after a persisted undervoltage/overvoltage condition (illustrative 500 ms).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant LAMP as LED Channel and Driver
    participant ISR as Hardware Fault ISR
    participant DIAG as SWC-HL-DIAG
    participant BEAM as SWC-HL-BEAM
    participant CDD as Headlamp CDD
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    LAMP->>ISR: Overcurrent fault flag latched
    ISR->>DIAG: IF-HLD-DIAG-002 fault flag
    DIAG->>DIAG: Confirm 2 cycles and apply blanking debounce
    DIAG->>CDD: IF-HLD-DIAG-006 ChannelShutdownCmd mask
    DIAG->>BEAM: IF-HLD-DIAG-005 FaultStatusBroadcast
    DIAG->>DEM: IF-HLD-DIAG-004 Dem event failed with freeze frame
    BEAM->>CDD: Remaining channels continue under BCM request
    TST->>DEM: UDS 0x19 ReadDTCInformation via gateway
    DEM-->>TST: DTC status and freeze frame
    TST->>DIAG: UDS 0x27 SecurityAccess then 0x14 clear
    DIAG->>DEM: Clear DTC after repair and healing conditions
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-HLD-DIAG-001 | Open-load or short-circuit condition on a headlamp channel | Blank, debounce, confirm, isolate only the affected channel, store Dem event with freeze frame, broadcast fault mask | Fault contained; remaining lamps under BCM request; telltale request propagated |
| UC-HLD-DIAG-002 | Board NTC or driver die temperature rises above derating start | Apply static const derating curve, shed DRL/matrix first, enforce critical low-beam floor, shut down with hysteresis and bounded retry | Thermal protection without unnecessary total lamp loss |
| UC-HLD-DIAG-003 | Workshop tester reads DTCs, clears DTCs or runs EOL lamp test | Check session and SecurityAccess/Authentication, standstill and supply interlocks, execute UDS service with time-limited override, restore normal outputs | Traceable diagnostic evidence; no unsafe road lamp state |
| UC-HLD-DIAG-004 | LIN node discovery / address assignment or CAN FD E2E health check | Verify logical address and position identity or E2E CRC/counter/data ID, enforce production lock and reject unauthorized re-addressing | Only authorized, identity-verified channels enabled |

## 6. Requirements

| ID | Requirement | ASIL | Verification | Scenarios |
|---|---|---|---|---|
| REQ-HLD-DIAG-001 | The SWC shall detect an open-load or LED string open on each commanded channel using blanking, current threshold (40 mA, illustrative) and 200 ms debounce (illustrative), and shall report the fault via Dem while isolating only the affected channel | ASIL A (assumption) | SIL debounce test, bench load-matrix and fault injection | SCN-HLD-DIAG-001 |
| REQ-HLD-DIAG-002 | The SWC shall detect short-to-ground, short-to-battery and overcurrent via hardware fault flag plus 40 ms task confirmation (illustrative), and shall force immediate channel shutdown through `ChannelShutdownCmd` | ASIL A (assumption) | Bench short injection and HIL fault test | SCN-HLD-DIAG-002 |
| REQ-HLD-DIAG-003 | The SWC shall apply PWM blanking and a valid-load current envelope so that LED dynamic behaviour or LED retrofit does not create false open-load DTCs (PP-BODY-002), and shall gate cold-diagnosis pulses by configuration | QM / ASIL A monitoring (assumption) | Bench valid-load matrix and cold-diagnosis test | SCN-HLD-DIAG-002 |
| REQ-HLD-DIAG-004 | The SWC shall compute thermal derating from board NTC and driver die temperature using a static const curve (85 degC start to 30 % critical low-beam floor at 115 degC, shutdown at 150 degC die, hysteresis 5-10 K, retry limit 3; all illustrative) and publish `DeratingCmd` / `ChannelShutdownCmd` | ASIL A (assumption) | Thermal chamber test and unit test of curve/hysteresis | SCN-HLD-DIAG-003 |
| REQ-HLD-DIAG-005 | The SWC shall classify KL30 supply and freeze diagnosis outside the 9-16 V operating window (ISO 16750-2:2023 code C), shedding non-safety loads and suppressing nuisance DTCs during cold crank and load dump | QM / ASIL A monitoring (assumption) | Bench supply sweep and HIL transient injection | SCN-HLD-DIAG-004 |
| REQ-HLD-DIAG-006 | The SWC shall store debounced lamp, thermal, supply and communication events in AUTOSAR Dem with freeze-frame snapshot and status byte, and shall heal DTCs after configured fault-free cycles (40 cycles, illustrative) or authenticated 0x14 clear | QM / ASIL A reporting (assumption) | Dem/Dcm integration test and UDS 0x19/0x14 test | SCN-HLD-DIAG-005 |
| REQ-HLD-DIAG-007 | The SWC shall support UDS 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E and 0x85 with SecurityAccess/Authentication, session timeout and attempt lockout for writes, overrides, EOL routines and DTC clear | QM | UDS conformance and negative-response test | SCN-HLD-DIAG-005 |
| REQ-HLD-DIAG-008 | The SWC shall interlock UDS 0x2F actuator override and 0x31 EOL lamp test to standstill, valid supply, security unlock and a bounded timeout (illustrative 30 s), restoring normal lamp control on release | QM | HIL override interlock and timeout test | SCN-HLD-DIAG-005 |
| REQ-HLD-DIAG-009 | The SWC shall verify LIN node discovery/auto-addressing identity and CAN FD E2E CRC/counter/data ID, keep address-dependent channels disabled until verified, and reject unauthenticated re-addressing or diagnostic writes (`REQ-BODY-EXT-031`, `REQ-BODY-EXT-045`) | QM / security | HIL node-swap, duplicate-address and fuzzing test | SCN-HLD-DIAG-006 |
| REQ-HLD-DIAG-010 | The SWC shall monitor channel plausibility (commanded vs measured current deviation > +/-20 %, illustrative) and request/feedback communication loss, reporting Dem events without disabling unaffected channels | ASIL A (assumption) | SIL plausibility test and HIL fault injection | SCN-HLD-DIAG-001, SCN-HLD-DIAG-006 |

### Scenarios

#### SCN-HLD-DIAG-001: Low-beam open load with containment and telltale request
Given RUN with low beam commanded ON at 13.5 V, when the CH1 LED string is disconnected (`SCN-BODY-EXT-023`), then after 2 blanking cycles and 200 ms debounce (illustrative) CH1 is isolated, an open-load DTC with freeze frame is stored, `FaultStatusBroadcast` notifies BEAM, and the remaining low beam / telltale path follows `REQ-BODY-EXT-035`.

#### SCN-HLD-DIAG-002: Short circuit, overcurrent and false-DTC avoidance
Given RUN with valid LED loads, when CH3 is shorted to ground or battery, then the hardware comparator latch plus 2 task confirmations isolate CH3 within 40 ms (illustrative) and store a short DTC; with a valid LED retrofit load inside the configured current envelope, no false open-load DTC is raised (`SCN-BODY-EXT-027`).

#### SCN-HLD-DIAG-003: Thermal derating and thermal shutdown
Given RUN with low beam and DRL active, when board temperature rises from 85 degC to 115 degC (illustrative), then DRL/matrix are shed first, low beam is gradually reduced to the 30 % critical floor, and at trip threshold or retry-limit exhaustion the affected channel shuts down with Dem event `B1A03-98`-class thermal DTC; restart follows 5-10 K hysteresis.

#### SCN-HLD-DIAG-004: Cold crank and load-dump diagnostic freeze
Given RUN at 13.5 V, when KL30 drops to 8 V for 300 ms (illustrative cold crank, `SCN-BODY-EXT-025`) or rises above 16 V, then diagnosis is frozen, non-safety loads are shed, no nuisance open-load DTC is stored, and monitoring resumes after the supply returns inside 9-16 V with hysteresis.

#### SCN-HLD-DIAG-005: UDS DTC read, security rejection and EOL lamp test
Given a stored low-beam open DTC, when a tester sends 0x19 and 0x22 requests, then DTC status and freeze frame are returned; an unauthenticated 0x2E/0x2F/0x31/0x14 request is rejected with a negative response; after SecurityAccess/Authentication, standstill and supply checks, an EOL lamp test or DTC clear executes and normal lamp control is restored on release (`SCN-BODY-EXT-027`).

#### SCN-HLD-DIAG-006: Node identity conflict and CAN FD E2E fault injection
Given LIN baseline node discovery, when a duplicate logical address or unverified headlamp position identity is detected, then address-dependent channels remain OFF and an identity DTC is stored (`SCN-BODY-EXT-028`); on the CAN FD variant, injected E2E CRC/counter errors are rejected, counted and reported without changing safety lamp state (`SCN-BODY-EXT-024`).

## 7. Internal Data and Error Handling

- **State variables:** `HldDiag_State`, `HldDiag_BlankCnt[CH_MAX]`, `HldDiag_OpenDeb[CH_MAX]`, `HldDiag_ShortDeb[CH_MAX]`, `HldDiag_SupplyGating`, `HldDiag_BoardTempC`, `HldDiag_DieTempC`, `HldDiag_ThermalRetryCnt`, `HldDiag_FaultMask`, `HldDiag_DeratingPct`, `HldDiag_NodeId`, `HldDiag_SecurityState`.
- **Error detection and reaction:**

| Error | Detection | Reaction | Return code |
|---|---|---|---|
| Open load | Current < threshold after blanking and debounce | Mask channel, Dem open event, broadcast fault | `HLD_ERR_OPEN` |
| Short / overcurrent | Comparator latch + 2 confirmations | Immediate shutdown mask, Dem short event | `HLD_ERR_SHORT` |
| Overtemperature | NTC/die above static const curve | Derating ceiling then shutdown with hysteresis/retry | `HLD_ERR_THERM` |
| Supply outside window | ADC/SBC supply classification | Freeze diagnosis, Dem supply event if persistent | `HLD_ERR_SUPPLY` |
| Communication integrity / identity | E2E/checksum or LIN address check | Reject command or keep channels locked, Dem comm/security event | `HLD_ERR_COM`, `HLD_ERR_AUTH` |
| NvM / calibration CRC | CRC check on startup | Safe default diagnostic thresholds, Dem config event | `HLD_ERR_CFG` |

## 8. Scheduling and Resource Notes

`HldDiag_MainFunction` runs in `OsTask_Diag` at 20 ms (illustrative); fault ISR `Hld_FaultIsr` latches hardware flags with WCET <= 20 us (illustrative). WCET <= 4 ms per 20 ms cycle, RAM <= 3 KB (illustrative). Static allocation only, bounded loops, static const thermal and valid-load tables, no dynamic memory. ASIL-assumed diagnostic monitor runnables are MPU-separated from QM workshop/UDS runnables (illustrative).

## 9. Verification

SIL/unit tests for blanking/debounce, thermal curve, hysteresis/retry and fault-mask containment; MC/DC coverage for ASIL-assumed units per [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25); bench fault injection across all channels, valid-load matrix, thermal chamber and supply sweep; HIL UDS conformance, security negative-response and LIN/CAN FD fuzzing against `SCN-BODY-EXT-022`, `-023`, `-024`, `-025`, `-027`, `-028`, `-033`, `-034` and `-045`.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-022, REQ-BODY-EXT-033 | REQ-HLD-DIAG-001, REQ-HLD-DIAG-002, REQ-HLD-DIAG-010 | SCN-BODY-EXT-023, SCN-HLD-DIAG-001, SCN-HLD-DIAG-002 | Bench fault injection `HLD-UT-DIAG-001` |
| REQ-BODY-EXT-033 | REQ-HLD-DIAG-003 | SCN-HLD-DIAG-002 | Valid-load matrix `HLD-UT-DIAG-002` |
| REQ-BODY-EXT-034 | REQ-HLD-DIAG-004 | SCN-BODY-EXT-023, SCN-HLD-DIAG-003 | Thermal chamber `HLD-UT-DIAG-003` |
| REQ-BODY-EXT-026, REQ-BODY-EXT-032 | REQ-HLD-DIAG-005 | SCN-BODY-EXT-017, SCN-BODY-EXT-025, SCN-HLD-DIAG-004 | Supply sweep `HLD-UT-DIAG-004` |
| REQ-BODY-EXT-028 | REQ-HLD-DIAG-006, REQ-HLD-DIAG-007, REQ-HLD-DIAG-008 | SCN-BODY-EXT-027, SCN-HLD-DIAG-005 | UDS conformance `HLD-UT-DIAG-005` |
| REQ-BODY-EXT-029, REQ-BODY-EXT-031, REQ-BODY-EXT-045 | REQ-HLD-DIAG-009 | SCN-BODY-EXT-024, SCN-BODY-EXT-028, SCN-HLD-DIAG-006 | HIL security and node-swap `HLD-UT-DIAG-006` |
| REQ-BODY-EXT-023, REQ-BODY-EXT-035 | REQ-HLD-DIAG-001, REQ-HLD-DIAG-005 | SCN-BODY-EXT-018, SCN-BODY-EXT-023 | HIL limp-home and telltale `HLD-UT-DIAG-007` |

Full matrix: [requirements-trace.md](../requirements-trace.md).

## Reality Cross-Check

| Claim / value | Reality / source | Notes |
|---|---|---|
| LED open-load diagnosis requires blanking and LED-specific thresholds | TI SLVAG33 ([TI](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25); TI TIDA034 ([TI](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25) | Vendor claim; thresholds and debounce counts are (illustrative) |
| Dem event reporting with freeze frame and UDS services | AUTOSAR SWS Diagnostic Event Manager R20-11 ([AUTOSAR](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25); ISO 14229-1:2026 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25); ISO 14229-7:2022 ([ISO](https://www.iso.org/standard/81381.html), accessed 2026-12-25) | Standard; DTC numbers and aging are OEM-defined |
| 9-16 V supply window and transient gating | ISO 16750-2:2023 code C ([ISO](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Standard; 500 ms persistence threshold is (illustrative) |
| Security access and diagnostic protection | ISO/SAE 21434:2021 ([ISO](https://www.iso.org/standard/70918.html), accessed 2026-12-25); UN R155 ([UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25) | Standard; session timeouts are (illustrative) |
| LED driver thermal and fault flags | TI TPS92664-Q1 ([TI](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25); onsemi NCV7755 ([onsemi](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) | Vendor claim; thermal curve is (illustrative) |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | TI SLVAG33 open-load detection guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> | 2026-12-25 |
| 2 | TI TIDA034 open-load detection and limp home (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> | 2026-12-25 |
| 3 | TI TPS92664-Q1 LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> | 2026-12-25 |
| 4 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> | 2026-12-25 |
| 5 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 6 | ISO 14229-1:2026, UDS application layer | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 7 | ISO 14229-7:2022, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 8 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 9 | ISO 26262-6:2018, Software level | <https://www.iso.org/standard/68388.html> | 2026-12-25 |
| 10 | ISO/SAE 21434:2021, Cybersecurity engineering | <https://www.iso.org/standard/70918.html> | 2026-12-25 |
| 11 | UN Regulation No. 155, cyber security and CSMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> | 2026-12-25 |
| 12 | Problem pattern PP-BODY-002 (repository) | [PP-BODY-002](../../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) | 2026-12-26 |
| 13 | Body DTC catalogue (repository) | [dtc-catalogue.md](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) | 2026-12-26 |
