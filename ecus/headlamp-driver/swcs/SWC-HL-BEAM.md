# SWC-HL-BEAM: Headlamp Beam Control Software Component

**ECU:** ECU-BODY-HLD  
**Interfaces:** `IF-HLD-BEAM-001..008`  
**Requirements:** `REQ-HLD-BEAM-001..010`; **Scenarios:** `SCN-HLD-BEAM-001..006`; **Use cases:** `UC-HLD-BEAM-001..004`  
**Status:** Draft (working baseline, 2026-12-26). Numeric values are *(illustrative)* unless cited from a standard.  
**Related:** [README.md](../README.md), [architecture.md](../architecture.md), [working-concept.md](../working-concept.md), [requirements-trace.md](../requirements-trace.md), [SWC-HL-DIAG](SWC-HL-DIAG.md).  
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Purpose and Responsibilities

SWC-HL-BEAM executes headlamp mode requests received from the BCM on ECU-BODY-HLD: low beam, high beam, daytime running lamp (DRL), front position lamp and, on matrix variants, AFS segment patterns. It validates request integrity and freshness, enforces mode precedence and high-beam inhibit, computes cold/warm lamp soft-start and voltage-compensated current setpoints, and emits channel commands to the Headlamp Control CDD. It also sequences the hardware limp-home request and applies derating/shutdown caps published by [SWC-HL-DIAG](SWC-HL-DIAG.md). The SWC explicitly does not interpret light switches or rain/light sensors (BCM), detect lamp electrical faults (DIAG), or render telltales (instrument cluster). Safety assumption: ASIL A local drive path (SEooC, subject to vehicle HARA), QM for DRL/position.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-HLD-BEAM-001` | `BcmHeadlampModeReq` bitfield + pattern ID | Com / RTE (`IF-BCM-LIGHT-001`) | Event + 20 ms cyclic (illustrative) | LIN checksum or CAN FD E2E CRC/counter/data ID; 100 ms timeout (illustrative) |
| `IF-HLD-BEAM-002` | `BcmHighBeamInhibit` boolean + validity | Com / RTE | Event + 20 ms cyclic | Inhibit overrides any high-beam ON request; supports SOTIF glare avoidance |
| `IF-HLD-BEAM-003` | `SupplyVoltage` (mV), `PowerMode` enum | IoHwAb / Com | 20 ms cyclic | Range check; used for compensation and load shedding |
| `IF-HLD-BEAM-004` | `BeamCfgNvM` CRC-protected channel map | NvM / RTE | Startup + change | CRC failure falls back to safe default channel map |
| `IF-HLD-BEAM-008` | `DeratingCmd` (percent), `FaultStatusBroadcast` (mask) | [SWC-HL-DIAG](SWC-HL-DIAG.md) | 20 ms / event | Highest-priority ceiling and per-channel isolation mask |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-HLD-BEAM-005` | `LampChCtrl` duty, current setpoint, ramp step | Headlamp Control CDD | 10 ms | Safe default OFF; emitted only after integrity, supply and mask checks |
| `IF-HLD-BEAM-006` | `HeadlampStateReport` channel state, duty, limp-home flag | Com / RTE (`IF-BCM-LIGHT-002`) | 20 ms / 100 ms | E2E-protected on CAN FD variant |
| `IF-HLD-BEAM-007` | `LimpHomeCtrl` dual-inverted safety enable word | CDD / hardware limp-home gate | Event + 20 ms | Dual-inverted storage (`0xA55A` / `0x5AA5`, illustrative) |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Disabled: config CRC OK and outputs off
    Init --> SafeState: config CRC invalid
    Disabled --> ActiveLowBeam: valid low beam request and supply OK
    Disabled --> ActiveDrl: valid DRL or position request and supply OK
    ActiveLowBeam --> ActiveHighBeam: valid high beam and no inhibit
    ActiveHighBeam --> ActiveLowBeam: dip or inhibit asserted
    ActiveLowBeam --> ActiveDrl: low beam off and DRL active
    ActiveDrl --> ActiveLowBeam: low beam request
    ActiveLowBeam --> Derated: derating cap active
    ActiveHighBeam --> Derated: derating cap active
    Derated --> ActiveLowBeam: cap released
    ActiveLowBeam --> FailSafe: timeout E2E fault or supply loss
    ActiveHighBeam --> FailSafe: timeout E2E fault or supply loss
    ActiveDrl --> FailSafe: timeout E2E fault or supply loss
    Derated --> FailSafe: thermal shutdown
    FailSafe --> LimpHome: hardware limp-home asserted
    FailSafe --> Disabled: fault healed and valid request
    LimpHome --> Disabled: limp-home released and no fault
```

**Mode precedence:** safe state > derating/shutdown cap > hardware limp-home > low beam > high beam (only while low beam active and no inhibit) > AFS segment pattern > DRL > front position. High beam is extinguished simultaneously on dip or inhibit (illustrative target 50 ms, `REQ-BODY-EXT-018`). Voltage compensation uses `duty_cmd = clamp(duty_nom * 13500 / supply_mv, duty_min, 100)` (illustrative, integer arithmetic). Cold lamp uses a 100 ms PWM/current ramp to bound inrush; warm lamp uses a 50 ms phase-continuous re-strike (illustrative). Matrix pattern requests failing CRC, range or plausibility checks fall back to a defined uniform low-beam/position pattern (`REQ-BODY-EXT-043`).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant DRV as Driver and BCM
    participant COM as Com LinIf or CanIf
    participant BEAM as SWC-HL-BEAM
    participant DIAG as SWC-HL-DIAG
    participant CDD as Headlamp CDD
    participant LAMP as LED Channels
    DRV->>COM: BcmHeadlampModeReq low beam on
    COM->>BEAM: IF-HLD-BEAM-001 with E2E or LIN checksum
    BEAM->>BEAM: Check CRC counter validity and supply window
    BEAM->>DIAG: Request current fault mask and derating ceiling
    DIAG-->>BEAM: IF-HLD-BEAM-008 fault mask 0 and cap 100 pct
    BEAM->>CDD: IF-HLD-BEAM-005 soft-start ramp setpoints
    CDD->>LAMP: MOSFET PWM and constant-current enable
    LAMP-->>DIAG: Current and temperature feedback
    Note over COM,BEAM: Fault injection: BCM request timeout 100 ms
    COM--xBEAM: No valid frame
    BEAM->>CDD: IF-HLD-BEAM-007 safe state and limp-home request
    CDD->>LAMP: High beam off low beam limp-home where configured
    BEAM->>COM: IF-HLD-BEAM-006 fail-safe state report
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-HLD-BEAM-001 | Valid BCM headlamp mode request | Validate integrity and supply, apply mode precedence and voltage compensation, ramp CDD setpoints | Requested channels at regulated current; state report published |
| UC-HLD-BEAM-002 | Automatic light control requests dipped beam, or high-beam inhibit changes | Execute low-beam activation within 300 ms (illustrative); allow high beam only while low beam active and no inhibit; extinguish high beam simultaneously on dip | No unintended high-beam glare; UN R48 Annex 13 response satisfied |
| UC-HLD-BEAM-003 | Cold ambient start or warm lamp re-strike with supply variation | Select cold 100 ms / warm 50 ms ramp profile; update integer voltage compensation every 10 ms; obey DIAG derating cap | Bounded inrush and stable photometric output over 9-16 V |
| UC-HLD-BEAM-004 | Command timeout, integrity failure, channel fault or limp-home assertion | Enter fail-safe within 100 ms (illustrative); mask faulted channel; assert dual-inverted limp-home control where configured; report state | Defined safe/limp-home lamp state and Dem/state feedback |

## 6. Requirements

| ID | Requirement | ASIL | Verification | Scenarios |
|---|---|---|---|---|
| REQ-HLD-BEAM-001 | The SWC shall execute BCM low-beam requests on CH1 (and CH5..CHn low-beam segments where fitted), reaching regulated target current within 300 ms (illustrative) including soft-start, inside the 2 s UN R48 Annex 13 automatic dipped-beam response limit | ASIL A (assumption) | SIL unit test, HIL timing, bench current waveform | SCN-HLD-BEAM-001, SCN-HLD-BEAM-003 |
| REQ-HLD-BEAM-002 | The SWC shall enforce mode precedence safe state > derating > limp-home > low beam > high beam > AFS pattern > DRL > front position, and shall execute manual and automatic mode requests received from the BCM without local sensor arbitration | ASIL A (assumption) | SIL state-machine test and HIL mode sweep | SCN-HLD-BEAM-001, SCN-HLD-BEAM-005 |
| REQ-HLD-BEAM-003 | The SWC shall enable high beam (CH2) only while low beam is active, no high-beam inhibit is asserted and the command is valid; it shall switch all high-beam channels OFF simultaneously within 50 ms (illustrative) of dip or inhibit | ASIL A (assumption); SOTIF glare concern | SIL test and HIL inhibit injection | SCN-HLD-BEAM-002, SCN-HLD-BEAM-006 |
| REQ-HLD-BEAM-004 | The SWC shall activate DRL (CH3) automatically on valid BCM request while suppressing DRL when low beam, front fog or turn override is active per `REQ-BODY-EXT-014`/`REQ-BODY-EXT-015` boundaries | QM | SIL/unit and HIL interaction test | SCN-HLD-BEAM-005 |
| REQ-HLD-BEAM-005 | The SWC shall control front position lamp output (CH4) at the BCM-requested dim level and shall keep position output available in limp-home while supply is above the 6.5 V keep-alive threshold (illustrative) | QM / ASIL A limp-home (assumption) | Bench load test and HIL limp-home test | SCN-HLD-BEAM-004, SCN-HLD-BEAM-005 |
| REQ-HLD-BEAM-006 | The SWC shall apply cold-lamp soft-start 100 ms, warm-lamp phase-continuous re-strike 50 ms, fade-out 150 ms and integer voltage compensation with `V_ref = 13.5 V` (all illustrative) over the 9-16 V operating window (ISO 16750-2:2023 code C) | ASIL A (assumption) | Bench cold/warm chamber and supply sweep | SCN-HLD-BEAM-003 |
| REQ-HLD-BEAM-007 | The SWC shall reject requests with invalid LIN checksum or CAN FD E2E CRC/counter/data ID, invalid range, or age above 100 ms (illustrative), and shall enter the defined fail-safe state within 100 ms (illustrative) on timeout | ASIL A (assumption) | SIL/E2E fault injection and HIL timeout test | SCN-HLD-BEAM-004 |
| REQ-HLD-BEAM-008 | The SWC shall request hardware limp-home low beam/position via dual-inverted `LimpHomeCtrl` when BCM asserts the limp-home line or the control path fails, and shall disable high beam, DRL and matrix segments in limp-home | ASIL A (assumption) | HIL limp-home injection and bench discrete-gate test | SCN-HLD-BEAM-004 |
| REQ-HLD-BEAM-009 | The SWC shall execute CRC- and plausibility-checked AFS/matrix segment patterns and fall back to a defined uniform low-beam/position pattern on invalid pattern data or serial link loss, mitigating glare as a SOTIF concern | QM / SOTIF | SIL pattern fuzzing and HIL fallback test | SCN-HLD-BEAM-006 |
| REQ-HLD-BEAM-010 | The SWC shall command all outputs OFF and release the CDD enable gate before SLEEP, and shall keep address-dependent channels disabled until node identity verification completes on the LIN baseline | QM | HIL sleep/wake and node-swap test | SCN-HLD-BEAM-006 |

### Scenarios

#### SCN-HLD-BEAM-001: Automatic low beam activation from darkness request
Given ECU-BODY-HLD in RUN with valid LIN/CAN identity and supply 13.5 V, when the BCM sends a valid low-beam ON request (`SCN-BODY-EXT-012`), then low-beam current reaches regulated target within 300 ms (illustrative) with soft-start, and `HeadlampStateReport` confirms ON.

#### SCN-HLD-BEAM-002: High beam dip and glare inhibit
Given low beam and high beam active, when the BCM asserts high-beam inhibit or requests dip, then all high-beam channels switch OFF simultaneously within 50 ms (illustrative) while low beam remains active; no high-beam output occurs when low beam is off.

#### SCN-HLD-BEAM-003: Cold-lamp inrush and warm-lamp re-strike
Given a cold lamp at -20 degC (illustrative) or a warm lamp after 30 minutes of operation (illustrative), when low beam is commanded at 9 V and 16 V supply boundaries, then the 100 ms cold ramp / 50 ms warm re-strike bounds inrush below the driver current limit and voltage compensation holds current within the configured tolerance (illustrative +/-10 %).

#### SCN-HLD-BEAM-004: Command loss and limp-home fallback
Given RUN with low beam ON, when the BCM request is absent for 100 ms (illustrative) or E2E CRC fails, then the SWC enters fail-safe within 100 ms (illustrative), disables high beam/DRL/matrix, asserts `LimpHomeCtrl` when the discrete limp-home line is active, and reports the failure state for Dem/telltale propagation (`SCN-BODY-EXT-019`, `SCN-BODY-EXT-024`).

#### SCN-HLD-BEAM-005: DRL and front position interaction with turn/fog
Given RUN with DRL active, when BCM requests low beam or front fog, then DRL is suppressed and front position lamp is active at the requested dim level; when DRL is requested alone with turn override active, DRL follows the BCM arbitration result (`REQ-BODY-EXT-014`, `REQ-BODY-EXT-015`).

#### SCN-HLD-BEAM-006: Sleep/wake and matrix pattern fallback
Given RUN with a matrix pattern active, when an invalid or non-plausible AFS pattern ID arrives or the matrix serial link fails, then the SWC falls back to the uniform low-beam/position pattern; on SLEEP command it fades outputs, releases the CDD enable gate and enters SLEEP with quiescent current <= 100 uA (illustrative, `REQ-BODY-EXT-044`).

## 7. Internal Data and Error Handling

- **State variables:** `HldBeam_State`, `HldBeam_ActiveMode`, `HldBeam_RampStep`, `HldBeam_FilteredSupplyMv`, `HldBeam_CfgMirror` (CRC-checked), `HldBeam_E2ECounter`, `HldBeam_LimpCtrl` + complement, `HldBeam_PatternId`.
- **Error detection and reaction:**

| Error | Detection | Reaction | Return code |
|---|---|---|---|
| Invalid E2E/checksum or counter jump | CRC/counter/data ID check | Reject command, hold last safe output only within 100 ms then fail-safe; report Dem comm event | `HLD_ERR_E2E` |
| Command timeout | 100 ms age counter (illustrative) | Fail-safe within 100 ms, assert limp-home where configured | `HLD_ERR_TIMEOUT` |
| NvM config CRC invalid | CRC over `BeamCfgNvM` | Fall back to static const safe default channel map; no address-dependent output | `HLD_ERR_CFG` |
| Supply outside operating window | 9-16 V check (ISO 16750-2:2023 code C) | Shed DRL/matrix, compensate low beam, fail-safe below 6.5 V (illustrative) | `HLD_ERR_SUPPLY` |
| Fault mask intersection | `FaultStatusBroadcast` bitmask | Mask faulted channel, keep remaining channels under BCM request | `HLD_ERR_FAULT` |
| Invalid matrix pattern | Pattern ID range and CRC | Fallback uniform low-beam/position pattern | `HLD_ERR_PATTERN` |

## 8. Scheduling and Resource Notes

`HldBeam_MainFunction` executes in `OsTask_Beam` at 20 ms (illustrative) with ramp/voltage-compensation update in `OsTask_HldFast` at 10 ms. WCET <= 3 ms per 20 ms cycle, RAM <= 2 KB (illustrative). Static allocation only, bounded loops, no recursion. ASIL-assumed BEAM/CDD runnables are MPU-isolated from QM comfort/diagnostic runnables (illustrative); only the CDD writes MOSFET/PWM registers.

## 9. Verification

SIL/unit tests for mode precedence, high-beam interlock, cold/warm ramps and E2E rejection; MC/DC coverage for ASIL-assumed units per [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25); HIL tests against `SCN-BODY-EXT-012`, `-018`, `-019`, `-023`, `-024`, `-025`, `-043` and bench thermal/supply sweeps; static analysis for MISRA C:2025 compliance.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-011, REQ-BODY-EXT-036 | REQ-HLD-BEAM-001 | SCN-BODY-EXT-012, SCN-HLD-BEAM-001 | HIL timing test `HLD-UT-BEAM-001` |
| REQ-BODY-EXT-012, REQ-BODY-EXT-013 | REQ-HLD-BEAM-002 | SCN-BODY-EXT-013, SCN-HLD-BEAM-001, SCN-HLD-BEAM-005 | SIL mode sweep `HLD-UT-BEAM-002` |
| REQ-BODY-EXT-018, REQ-BODY-EXT-043 | REQ-HLD-BEAM-003, REQ-HLD-BEAM-009 | SCN-BODY-EXT-015, SCN-HLD-BEAM-002, SCN-HLD-BEAM-006 | HIL inhibit and pattern fuzz `HLD-UT-BEAM-003` |
| REQ-BODY-EXT-014, REQ-BODY-EXT-015 | REQ-HLD-BEAM-004, REQ-HLD-BEAM-005 | SCN-BODY-EXT-014, SCN-HLD-BEAM-005 | HIL interaction test `HLD-UT-BEAM-004` |
| REQ-BODY-EXT-013, REQ-BODY-EXT-026 | REQ-HLD-BEAM-006 | SCN-BODY-EXT-017, SCN-HLD-BEAM-003 | Bench cold/warm supply sweep `HLD-UT-BEAM-005` |
| REQ-BODY-EXT-027, REQ-BODY-EXT-032 | REQ-HLD-BEAM-007 | SCN-BODY-EXT-019, SCN-HLD-BEAM-004 | HIL timeout/E2E injection `HLD-UT-BEAM-006` |
| REQ-BODY-EXT-023, REQ-BODY-EXT-035 | REQ-HLD-BEAM-008 | SCN-BODY-EXT-018, SCN-BODY-EXT-023, SCN-HLD-BEAM-004 | Bench limp-home and HIL test `HLD-UT-BEAM-007` |
| REQ-BODY-EXT-025, REQ-BODY-EXT-031, REQ-BODY-EXT-044 | REQ-HLD-BEAM-010 | SCN-BODY-EXT-020, SCN-BODY-EXT-026, SCN-HLD-BEAM-006 | HIL sleep/wake and node-swap `HLD-UT-BEAM-008` |

Full matrix: [requirements-trace.md](../requirements-trace.md).

## Reality Cross-Check

| Claim / value | Reality / source | Notes |
|---|---|---|
| Automatic dipped-beam ON within 2 s below darkness threshold and 300 ms engineering target | UN R48 Annex 13 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25) | Standard 2 s limit; 300 ms ECU target and 50 ms high-beam dip are (illustrative) |
| 9-16 V operating window, compensation and load shedding | ISO 16750-2:2023 code C ([ISO](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Standard; 13.5 V reference and 6.5 V keep-alive are (illustrative) |
| High-beam glare and AFS pattern safety as SOTIF concern | ISO 21448:2022 ([ISO](https://www.iso.org/standard/77490.html), accessed 2026-12-26) | Standard; fallback pattern content is (assumption) |
| AUTOSAR E2E and LIN checksum supervision | AUTOSAR SWS E2ELibrary ([AUTOSAR](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf), accessed 2026-12-25); ISO 17987-1:2025 ([ISO](https://www.iso.org/standard/85125.html), accessed 2026-12-25) | Standard; 100 ms timeout is (illustrative) |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | UN Regulation No. 48 | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 2 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 3 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-26 |
| 4 | ISO 26262-6:2018, Software level | <https://www.iso.org/standard/68388.html> | 2026-12-25 |
| 5 | AUTOSAR SWS E2ELibrary R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_E2ELibrary.pdf> | 2026-12-25 |
| 6 | ISO 17987-1:2025, LIN general information | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 7 | Exterior lighting function page (repository) | [exterior-lighting.md](../../../book/02-domains/body/03-functions/exterior-lighting.md) | 2026-12-26 |
| 8 | Exterior lighting deep dive (repository) | [exterior-lighting.md](../../../book/02-domains/body/deep-dives/exterior-lighting.md) | 2026-12-26 |
