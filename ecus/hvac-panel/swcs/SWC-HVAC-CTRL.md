# SWC-HVAC-CTRL: Climate Control Algorithm

**SWC ID:** SWC-HVAC-CTRL
**ECU:** `ECU-BODY-HVAC` ([README](../README.md), [architecture](../architecture.md))
**Status:** Draft (2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Purpose and Responsibilities

`SWC-HVAC-CTRL` converts validated panel requests and vehicle/HV state into bounded blower, flap, compressor and HV PTC control requests for the body-domain climate function (`REQ-BODY-CLI-001` to `REQ-BODY-CLI-009`). It implements setpoint and dual-zone arbitration, AUTO closed-loop regulation, manual override, defrost/demist, air-quality recirculation, compressor and PTC envelopes, remote preconditioning interlocks, and the fail-safe airflow reaction. It does **not** execute HV power electronics control, LIN master scheduling, or DTC storage; those belong to the actuator/BSW layer and [SWC-HVAC-DIAG](SWC-HVAC-DIAG.md). All numeric targets are **(illustrative)** pending calibration.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P_HmiRequest` | `HmiRequestType` (`IF-HVAC-HMI-003`) | [SWC-HVAC-HMI](SWC-HVAC-HMI.md) via RTE | 5 ms scan / 100 ms TX | Raw panel intent; E2E check required before arbitration |
| `P_SensorData` | `SensorDataType` (`IF-HVAC-CTRL-002`) | BSW / LIN sensors | 100-500 ms | Cabin/ambient temp, humidity, PM2.5, refrigerant pressure |
| `P_SensorValid` | `ValidityFlagsType` | [SWC-HVAC-DIAG](SWC-HVAC-DIAG.md) via RTE | 10-20 ms | Mandatory gate; invalid blocks normal actuation |
| `P_FaultFlags` | `FaultFlagsType` | [SWC-HVAC-DIAG](SWC-HVAC-DIAG.md) via RTE | 10-20 ms | Blower/flap stall and pressure/temperature faults |
| `P_VehState` | `VehStateType` (`IF-HVAC-CTRL-001`) | BCM / gateway via CAN FD or LIN | 20-100 ms, 200 ms timeout | Speed, gear/Park, IGN, door lock state, E2E protected |
| `P_HVState` | `HVStateType` (`IF-HVAC-CTRL-001`) | VCU / gateway via CAN FD or LIN | 100 ms, 200 ms timeout | HV SoC, available power, isolation/interlock, authenticated preconditioning flag |
| `P_NvmSettings` | `ClimateSettingsType` | NvM via RTE | Event / startup | Dual A/B CRC-validated setpoints and AUTO/Manual selection |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P_BlowerReq` | `BlowerReqType` (`IF-HVAC-CTRL-003`) | Blower driver / DIAG | 10 ms | Safe default: fail-safe maximum blower command |
| `P_FlapReq` | `FlapReqType` (`IF-HVAC-CTRL-004`) | Flap drivers / DIAG | 10 ms | Blend, mode and recirculation targets; safe default windshield + fresh air |
| `P_CompressorReq` | `CompressorReqType` (`IF-HVAC-CTRL-005`) | Compressor node via LIN/CAN FD | 100 ms | Safe default: removed (0 request) |
| `P_PtcReq` | `PtcReqType` (`IF-HVAC-CTRL-005`) | HV PTC node via LIN/CAN FD | 100 ms | Safe default: removed (0 request) |
| `P_HvacStatus` | `HvacStatusType` | [SWC-HVAC-HMI](SWC-HVAC-HMI.md), BCM | 100 ms | Mode, setpoint, recirculation state, active request summary |
| `P_WarnReq` | `WarnReqType` | [SWC-HVAC-HMI](SWC-HVAC-HMI.md), cluster via BCM | 100 ms / event | Climate/visibility warning telltale request |

## 3. Internal Behaviour and State Machine

`Control_Calc` runs in the 10 ms task. It validates `HmiRequest` counter/checksum, requests `SensorValid` from `SWC-HVAC-DIAG`, then selects one of `AUTO`, `Manual`, `Defrost` or `Preconditioning`. AUTO applies a bounded deadband and hysteresis around the setpoint (illustrative 22 +/- 1.5 degC) and computes blend, blower, mode and recirculation targets. Defrost overrides recirculation to fresh air and forces windshield distribution and maximum blower within low-voltage shedding limits. Any invalid validity flag, stall, pressure fault or timeout latches `FailSafe` until an ignition cycle with all faults healed.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Manual: NVM CRC and vehicle state valid
    Init --> FailSafe: startup self test failed
    Manual --> Auto: AUTO selected
    Auto --> Manual: manual override
    Manual --> Defrost: defrost button or auto defog
    Auto --> Defrost: fogging detected
    Defrost --> Auto: defrost cancelled and AUTO latched
    Defrost --> Manual: defrost cancelled and Manual latched
    Manual --> Preconditioning: authenticated remote request and safety gates
    Defrost --> Degraded: single sensor invalid
    Auto --> Degraded: single sensor invalid
    Degraded --> Manual: valid input restored
    Manual --> FailSafe: stall or pressure fault
    Auto --> FailSafe: stall or pressure fault
    Defrost --> FailSafe: stall or pressure fault
    Preconditioning --> FailSafe: pressure or HV fault
    FailSafe --> Manual: ignition cycle and faults healed
```

## 4. Sequence Diagram

`SCN-HVAC-CTRL-005` and `SCN-BODY-CLI-003` illustrate defrost with blower stall detection, fail-safe airflow reaction and recovery.

```mermaid
sequenceDiagram
    participant HMI as SWC-HVAC-HMI
    participant CTRL as SWC-HVAC-CTRL
    participant DIAG as SWC-HVAC-DIAG
    participant RTE as RTE and Drivers
    HMI->>CTRL: HmiRequest front Defrost
    CTRL->>DIAG: Request SensorValid
    DIAG-->>CTRL: SensorValid true
    CTRL->>RTE: Windshield, fresh air, max blower, PTC request
    RTE-->>DIAG: Blower current high and tach missing
    DIAG-->>CTRL: FaultFlags blower stall
    CTRL->>RTE: Fail-safe airflow and WarnReq
    CTRL->>RTE: Compressor and PTC off
    DIAG->>RTE: Dem event stored
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-HVAC-CTRL-001` | Driver selects AUTO after wake-up | Read NVM setpoint, validate sensors and vehicle state, compute AUTO blend/blower/mode/recirc/HV requests | Cabin regulated toward setpoint band with 10 min recirculation cap (illustrative) |
| `UC-HVAC-CTRL-002` | Driver adjusts setpoint, blower or mode manually | Debounced `HmiRequest` applied within 200 ms (illustrative), AUTO disabled | Manual mode held until AUTO explicitly selected |
| `UC-HVAC-CTRL-003` | Authenticated remote preconditioning | Check Park, IGN OFF, locked doors, SoC >= 20 %, HV interlock; request blower/PTC; abort on unlock, drive gear, HV fault or 30 min timeout (illustrative) | Cabin preconditioned or safely aborted with status report |
| `UC-HVAC-CTRL-004` | Vehicle wake with corrupted A/B NVM copy | Validate CRC and sequence of both copies, select valid copy, restore setpoints | Deterministic restore without invalid actuator target |

## 6. Requirements

| ID | Requirement | ASIL (illustrative) | Verification | Scenarios |
|---|---|---|---|---|
| `REQ-HVAC-CTRL-001` | The SWC shall arbitrate front and rear setpoints (default 22 degC, illustrative) and enforce front-panel rear-control lock. | QM | SIL / HIL dual-zone | `SCN-HVAC-CTRL-001`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-CTRL-002` | The SWC shall validate `HmiRequest` counter/checksum and plausibility and apply valid panel requests within 200 ms (illustrative). | QM | HIL response / LIN fault injection | `SCN-HVAC-CTRL-002`; `SCN-BODY-CLI-004` |
| `REQ-HVAC-CTRL-003` | In AUTO the SWC shall regulate to the setpoint band by controlling blower, blend, mode, recirculation, compressor and PTC requests, updating commands at least every 100 ms (illustrative). | QM | SIL closed-loop / Chamber | `SCN-HVAC-CTRL-001`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-CTRL-004` | The SWC shall remain in Manual until AUTO is explicitly selected and shall hold manual overrides within calibrated limits. | QM | SIL mode matrix | `SCN-HVAC-CTRL-002`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-CTRL-005` | On front-defrost or auto-defog the SWC shall enter Defrost within 1 s (illustrative), select fresh air, close recirculation, select windshield distribution, command maximum blower and request heating or dehumidification, holding until cancelled. | ASIL A | FMVSS 103 chamber / HIL | `SCN-HVAC-CTRL-003`; `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` |
| `REQ-HVAC-CTRL-006` | The SWC shall select fresh/recirculated air using PM2.5 and humidity inputs, limit continuous recirculation to 10 min (illustrative), and force fresh air in Defrost. | QM | HIL sensor injection | `SCN-HVAC-CTRL-001`; `SCN-BODY-CLI-001` |
| `REQ-HVAC-CTRL-007` | The SWC shall remove the compressor request within 100 ms (illustrative) when pressure exceeds 32 bar (illustrative), pressure is invalid, or feedback is lost. | ASIL A | HIL pressure fault injection | `SCN-HVAC-CTRL-005`; `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| `REQ-HVAC-CTRL-008` | The SWC shall keep HV PTC outlet temperature <= 85 degC and request <= 10 kW per PTC heater (illustrative), derating on low HV available power or SoC. | ASIL A | HIL power-limit test | `SCN-HVAC-CTRL-003`; `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` |
| `REQ-HVAC-CTRL-009` | The SWC shall accept remote preconditioning only with Park, IGN OFF, locked doors, SoC >= 20 % (illustrative), no HV isolation/interlock fault and authenticated request, and abort on unlock, drive gear, HV fault or 30 min timeout (illustrative). | QM | HIL interlock / Penetration | `SCN-HVAC-CTRL-004`; `SCN-BODY-CLI-005` |
| `REQ-HVAC-CTRL-010` | The SWC shall generate blower and flap requests only when `SensorValid` and E2E are valid and feedback targets remain within calibrated limits. | ASIL A | SIL / HIL fault injection | `SCN-HVAC-CTRL-005`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-CTRL-011` | On `FaultFlags` blower or flap stall or invalid pressure, the SWC shall command the fail-safe airflow path (windshield, fresh air, max blower) and request a driver warning. | ASIL A | HIL fail-safe verification | `SCN-HVAC-CTRL-005`; `SCN-BODY-CLI-003` |
| `REQ-HVAC-CTRL-012` | On LIN panel heartbeat loss (1 s, illustrative) or CAN powertrain timeout (200 ms, illustrative), the SWC shall hold the last valid setpoint/mode or remove the compressor request and request a warning. | QM | HIL network loss test | `SCN-HVAC-CTRL-002`; `SCN-BODY-CLI-004` |
| `REQ-HVAC-CTRL-013` | When 12 V is below 9.5 V for 500 ms (illustrative), the SWC shall shed blower and backlight loads with hysteresis recovery above 10.5 V for 2 s (illustrative). | QM | Bench supply sweep | `SCN-HVAC-CTRL-003`; `SCN-BODY-CLI-002` |
| `REQ-HVAC-CTRL-014` | The SWC shall load dual A/B CRC-validated NVM records at boot with sequence selection and store setpoints without blocking the 10 ms control path. | QM | SIL bit-flip / Bench power-cut | `UC-HVAC-CTRL-004`; `SCN-BODY-CLI-001` |

**Local scenarios:**

| Scenario ID | Title | Preconditions / Trigger | Expected Behavior | Fault Injection / Recovery |
|---|---|---|---|---|
| `SCN-HVAC-CTRL-001` | AUTO wake-up and dual-zone regulation | Hot soak 35 degC (illustrative), stored 22 degC AUTO, rear zone 24 degC | Wake <= 2 s, AUTO commands within 100 ms, blend/blower reach band, rear zone independent | Boundary front max cool / rear max heat; release rear lock restores rear input |
| `SCN-HVAC-CTRL-002` | Manual override and panel loss | READY, panel frames valid | Manual applied <= 200 ms, AUTO remains off | Open LIN panel for 1 s: hold last valid setpoint/mode, `U0164-87`; recover after 2 valid cycles |
| `SCN-HVAC-CTRL-003` | Defrost with cold soak and brown-out | -10 degC cold soak (illustrative), auto-defog threshold | Defrost <= 1 s, fresh air, windshield, max blower, PTC request | 9.0 V for 1 s: shed loads below 9.5 V/500 ms, restore above 10.5 V/2 s |
| `SCN-HVAC-CTRL-004` | Preconditioning acceptance and rejection | Park, IGN OFF, locked, SoC 60 %, authenticated request | Wake and enable blower/PTC, report status | Drive gear, SoC 10 % or replayed request rejected and logged without HV activation |
| `SCN-HVAC-CTRL-005` | Compressor pressure fault and blower stall | AUTO cooling / Defrost with valid feedback | Normal requests until fault | Pressure invalid: remove compressor <= 100 ms; blower stall: fail-safe airflow and warning, recover after ignition cycle |

## 7. Internal Data and Error Handling

- **Key state:** `HvacCtrlStateType` (mode, front/rear setpoint, recirculation timer, blend/blower target, preconditioning session timer), dual-inverted safety enable, A/B NVM record cache, fixed-size 8-sample feedback window.
- **Error detection and reaction:**

| Condition | Detection | Reaction | Return code / Dem |
|---|---|---|---|
| Invalid `HmiRequest` E2E or stuck input | Counter delta and checksum; `SWC-HVAC-HMI` flag | Ignore frame, hold last request | `HVAC_E_E2E` |
| Invalid `SensorValid` or timeout | DIAG validity flags / supervision timer | Block normal control, degraded fallback | `HVAC_E_SENSOR`, `HVAC_E_TIMEOUT` |
| Pressure > 32 bar or invalid (illustrative) | ADC window and threshold | Compressor request removed <= 100 ms | `HVAC_E_PRESSURE`, `B1D45-*` (illustrative) |
| Blower/flap stall | DIAG `FaultFlags` | Latch fail-safe airflow and `WarnReq` | `HVAC_E_STALL`, `B1D40-*` / `B1D41-*` (illustrative) |
| Preconditioning gate failure | Park/IGN/lock/SoC/auth matrix | Reject request, no HV activation, log event | Security event (illustrative) |
| NVM CRC mismatch | Dual-copy CRC and sequence | Select valid copy; both invalid use default 22 degC | `B1D49-96` (illustrative) |

## 8. Scheduling and Resource Notes

`Control_Calc` and `Actuator_Cmd` run in the 10 ms task with WCET <= 1.5 ms (illustrative); status TX and NVM slice run at 100 ms with WCET <= 2.0 ms (illustrative). All buffers are static; no dynamic allocation or recursion. The 10 ms path never blocks on NVM I/O. See [architecture.md](../architecture.md) Section 4 for the full task table.

## 9. Verification

SIL unit tests cover mode arbitration, deadband/hysteresis, recirculation timer, NVM A/B selection and every error return code; HIL verifies <= 100 ms command update, <= 1 s defrost entry, <= 100 ms compressor removal, low-voltage shedding and fail-safe airflow under blower/flap stall fault injection; climatic-chamber and FMVSS 103 tests verify defrost/defog performance ([49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103), accessed 2026-12-25). Static analysis verifies MISRA C:2025 compliance of the SWE.4 gate in [level-chain.md](../level-chain.md).

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenario | Verification |
|---|---|---|---|
| `REQ-BODY-CLI-001` | `REQ-HVAC-CTRL-001`, `REQ-HVAC-CTRL-003`, `REQ-HVAC-CTRL-014` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | SIL AUTO loop, HIL, chamber |
| `REQ-BODY-CLI-002` | `REQ-HVAC-CTRL-002`, `REQ-HVAC-CTRL-004` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` | HIL response / LIN conformance |
| `REQ-BODY-CLI-003` | `REQ-HVAC-CTRL-001`, `REQ-HVAC-CTRL-004` | `SCN-BODY-CLI-001` | HIL dual-zone |
| `REQ-BODY-CLI-004` | `REQ-HVAC-CTRL-005`, `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-CTRL-013` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | FMVSS 103 / HIL fault injection |
| `REQ-BODY-CLI-005` | `REQ-HVAC-CTRL-006` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002` | HIL sensor injection |
| `REQ-BODY-CLI-006` | `REQ-HVAC-CTRL-007` | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | HIL overpressure |
| `REQ-BODY-CLI-007` | `REQ-HVAC-CTRL-008`, `REQ-HVAC-CTRL-013` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` | HIL power limit |
| `REQ-BODY-CLI-008` | `REQ-HVAC-CTRL-009` | `SCN-BODY-CLI-005` | HIL interlock / Penetration |
| `REQ-BODY-CLI-009` | `REQ-HVAC-CTRL-010`, `REQ-HVAC-CTRL-011` | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` | HIL stall injection |
| `REQ-BODY-CLI-010` | `REQ-HVAC-CTRL-002`, `REQ-HVAC-CTRL-012` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` | HIL network / UDS |

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| FMVSS 103 / 49 CFR 571.103 defines windshield defrosting and defogging requirements | [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) | Regulation; accessed 2026-12-25. 1 s defrost entry is **(illustrative)** |
| R1234yf systems require high-pressure cutoff and safety measures; electric compressors and HV PTC heaters are production HVAC components | [Directive 2006/40/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040); [Sanden Electrical Compressor](https://www.sanden-europe.com/product/electrical-compressor/); [Webasto High Voltage Heaters](https://www.webasto.com/en-int/newsroom/press-releases/efficient-high-voltage-heaters.html) | Regulation / vendor claim; accessed 2026-12-25. 32 bar, 85 degC and 10 kW are **(illustrative)** |
| Predictive and humidity-aware cabin conditioning improves BEV efficiency and reduces fogging | [MDPI World Electric Vehicle Journal 15(6):224, 2024](https://www.mdpi.com/2032-6653/15/6/224); [NREL preconditioning study](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf) | Peer-reviewed / national lab; accessed 2026-12-25. Algorithm and thresholds are **(illustrative)** |

## References

1. [49 CFR 571.103 - FMVSS 103](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25.
2. [Directive 2006/40/EC (MAC Directive)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040) - accessed 2026-12-25.
3. [Sanden Europe - Electrical Compressor](https://www.sanden-europe.com/product/electrical-compressor/) - accessed 2026-12-25.
4. [Webasto - High Voltage Heaters for electric vehicles](https://www.webasto.com/en-int/newsroom/press-releases/efficient-high-voltage-heaters.html) - accessed 2026-12-25.
5. [MDPI World Electric Vehicle Journal 15(6):224, 2024](https://www.mdpi.com/2032-6653/15/6/224) - accessed 2026-12-25.
6. [NREL - Analysis of Off-Board Powered Thermal Preconditioning in Electric Drive Vehicles](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf) - accessed 2026-12-25.
7. [Climate Control function page](../../../book/02-domains/body/03-functions/climate-control.md).
8. [Requirements Trace](../requirements-trace.md) | [Level Chain](../level-chain.md).
