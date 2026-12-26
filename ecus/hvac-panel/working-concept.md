# ECU-BODY-HVAC Working Concept

**ECU ID:** ECU-BODY-HVAC
**Status:** Draft (illustrative values labelled; 2026-12-26)
**Sources accessed:** 2026-12-25, 2026-12-26

**Related pages:** [README](README.md), [architecture.md](architecture.md), [requirements-trace.md](requirements-trace.md), [level-chain.md](level-chain.md), [SWC-HVAC-CTRL](swcs/SWC-HVAC-CTRL.md), [SWC-HVAC-HMI](swcs/SWC-HVAC-HMI.md), [SWC-HVAC-DIAG](swcs/SWC-HVAC-DIAG.md), [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md).

## 1. Purpose and Concept Boundary

This working concept explains how a panel user input becomes a validated climate request, how AUTO and defrost modes regulate the cabin, and how the ECU degrades when inputs, actuators or networks fail. It covers the panel HMI, `SWC-HVAC-CTRL` request generation, `SWC-HVAC-DIAG` plausibility and safe-state fallback. It does **not** certify the HVAC safety case: ASIL A assignments and all numeric thresholds are **(illustrative)** pending OEM HARA and calibration data.

## 2. User Input to Climate Request Flow

Panel events are scanned every 5 ms, debounced for 20-50 ms (illustrative), and encoded into `HmiRequest` with a sequence counter. `SWC-HVAC-CTRL` arbitrates front and rear zone requests, checks against `VehState` and `HVState`, and validates all sensor inputs through `SWC-HVAC-DIAG` before emitting blower, flap, compressor and PTC requests. Any invalid or stale input routes to the defined fallback instead of actuation.

```mermaid
flowchart TD
    IN["Encoder or button press"] --> DEB["HMI debounce 20-50 ms (illustrative)"]
    DEB --> CNT["HmiRequest with rolling counter"]
    CNT --> ARB["Zone and mode arbitration (AUTO, Manual, Defrost)"]
    ARB --> GATE{"VehState, HVState and E2E valid?"}
    GATE -->|"no"| FALL["Hold last valid setpoint; degrade"]
    GATE -->|"yes"| SEN{"Sensor plausibility valid?"}
    SEN -->|"no"| FALL
    SEN -->|"yes"| MODE{"Defrost or auto-defog active?"}
    MODE -->|"yes"| DEF["Defrost: fresh air, recirc closed, windshield, max blower, heat/dehumidify"]
    MODE -->|"no"| AUTO{"AUTO selected?"}
    AUTO -->|"yes"| LOOP["Closed-loop setpoint control: blower, blend, mode, recirc, compressor, PTC"]
    AUTO -->|"no"| MAN["Manual panel request within calibrated limits"]
    DEF --> OUT["Validated actuator and HV requests"]
    LOOP --> OUT
    MAN --> OUT
    OUT --> MON["Blower, flap and feedback supervision"]
    MON -->|"stall or deviation"| SAFE["Fail-safe airflow + warning + DTC"]
    FALL --> MON
```

The flow implements `REQ-BODY-CLI-001` (AUTO command update at least every 100 ms, illustrative), `REQ-BODY-CLI-002` (panel request applied within 200 ms, illustrative and Manual until AUTO is selected), `REQ-BODY-CLI-003` (rear zone independent with rear-control lock), and `REQ-BODY-CLI-004` (defrost within 1 s, illustrative). See [requirements-trace.md](requirements-trace.md) for the mapping to `REQ-HVAC-CTRL-*` and `REQ-HVAC-HMI-*`.

## 3. AUTO Mode Concept

In AUTO mode, `SWC-HVAC-CTRL` compares the filtered cabin temperature against the stored setpoint (default 22 degC, illustrative) and computes a bounded error with deadband (illustrative 1.5 degC) and hysteresis to avoid actuator hunting. Cabin temperature NTC, ambient temperature, humidity/fogging and PM2.5 inputs are filtered and range-checked by `SWC-HVAC-DIAG` before use.

- **Cooling and heating blend:** proportional-integral-style blend target within calibrated end stops, plus compressor speed request over LIN/CAN FD or HV PTC power request subject to `REQ-BODY-CLI-006` and `REQ-BODY-CLI-007` (pressure < 32 bar illustrative, outlet <= 85 degC illustrative, <= 10 kW per PTC heater illustrative, derate when HV available power or SoC is low).
- **Blower:** ramps from minimum to the level required by thermal error; ramps are bounded to limit inrush and noise (illustrative).
- **Recirculation:** uses PM2.5 and humidity inputs per `REQ-BODY-CLI-005`; continuous recirculation is capped at 10 min (illustrative) before switching to fresh air; recirculation is forced open (fresh air) in Defrost.
- **Dual zone:** front and rear blend/blower targets are computed independently; the front-panel rear-control lock rejects rear panel inputs and displays the lock icon (`REQ-BODY-CLI-003`, `REQ-HVAC-HMI-005`).
- **Persistence:** setpoints, AUTO/Manual selection and rear-lock state are stored in dual A/B NVM blocks with CRC-32 and sequence counter (illustrative) so wake-up resumes the last valid configuration.

## 4. Defrost and Demist Concept

On front-defrost button, rear-defrost request, or automatic fogging detection (humidity/fogging sensor at calibrated threshold, illustrative 85 % RH at 5 degC glass temperature per `SCN-BODY-CLI-002`), `SWC-HVAC-CTRL` enters Defrost within 1 s (illustrative) and holds it until cancelled:

1. Fresh-air intake selected and recirculation flap closed (`REQ-BODY-CLI-005`).
2. Windshield air distribution selected; max blower command requested.
3. Heating/dehumidification requested via HV PTC and, where needed, compressor dehumidification within the power and pressure envelopes (`REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`).
4. From -10 degC cold soak (illustrative) the 12 V rail is observed; below 9.5 V for 500 ms (illustrative) blower and backlight are shed to protect starting and steering loads, with hysteresis recovery above 10.5 V for 2 s (illustrative; `SCN-BODY-CLI-002`).
5. If the humidity sensor is invalid, manual Defrost remains fully functional and automatic defog falls back to the recirculation timer with `B1D44-62` or `U1D41-87` (illustrative).

Regulatory performance context is [49 CFR 571.103 (FMVSS 103)](https://www.law.cornell.edu/cfr/text/49/571.103) and SAE J902; the 1 s entry time is an **(illustrative)** control target, not a regulatory pass criterion. Production anti-fogging sensor availability is described by [Sensirion Automotive](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor) (accessed 2026-12-25); the algorithm above is an engineering concept, not a vendor algorithm.

## 5. Power and Startup Concept

| Phase | Condition | Behaviour (illustrative) |
|---|---|---|
| Wake | Panel activity, LIN/CAN wake or authenticated preconditioning | Boot MCU, dual-copy NVM CRC check, display init, LIN/CAN nominal; outputs inhibited until `VehState` and `HVState` valid; wake within 2 s (`SCN-BODY-CLI-001`) |
| Active | Valid KL15/vehicle state and startup self-test pass | Full AUTO/Manual/Defrost regulation and backlighting |
| Preconditioning | Park, IGN OFF, doors locked, SoC >= 20 %, no HV fault, authenticated request | Blower and PTC request, status report to gateway; abort on unlock, drive gear, HV fault or 30 min timeout (`REQ-BODY-CLI-008`) |
| Sleep | No panel activity and no valid wake frame for 10 s | Actuator requests removed, display/backlight off, transceiver sleep, <= 100 uA target at 12 V and 23 degC |
| Reset / brown-out | Watchdog or supply below operating window | Hardware safe-state airflow default, no unintended blower/flap/compressor/PTC output |

Supply disturbance classes follow [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25). The 9-16 V window, 9.5 V / 10.5 V shedding thresholds and <= 100 uA sleep target are **(illustrative)**.

## 6. Failure Fallback and State Machine

The state machine separates recoverable degradation from the ASIL A fail-safe airflow state. `SWC-HVAC-DIAG` supplies validity and fault flags; `SWC-HVAC-CTRL` requests the safe airflow path and `SWC-HVAC-HMI` displays the climate/visibility telltale. Latching prevents a transient fault from re-enabling HV compressor or PTC requests before a validated recovery.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Sleep: startup ok and no wake
    Init --> Active: NVM CRC and vehicle state valid
    Sleep --> Wake: panel activity or bus wake
    Wake --> Active: self test passed
    Active --> Auto: AUTO selected
    Active --> Manual: panel override
    Active --> Defrost: defrost button or auto defog
    Auto --> Defrost: fogging detected
    Manual --> Defrost: defrost button
    Defrost --> Auto: defrost cancelled and AUTO latched
    Defrost --> Manual: defrost cancelled and Manual latched
    Active --> Preconditioning: authenticated remote request and safety gates
    Preconditioning --> Active: driver entry or timer expiry
    Active --> Degraded: single sensor or bus timeout
    Degraded --> Active: valid input restored
    Active --> FailSafe: blower or flap stall or pressure fault
    Auto --> FailSafe: blower or flap stall or pressure fault
    Manual --> FailSafe: blower or flap stall or pressure fault
    Defrost --> FailSafe: blower or flap stall or pressure fault
    Preconditioning --> FailSafe: pressure or HV fault
    Degraded --> FailSafe: second independent fault
    FailSafe --> Active: ignition cycle and all faults healed
    Active --> Sleep: inactivity timeout
    Degraded --> Sleep: inactivity timeout
```

**Fallback rules (illustrative, keyed to `REQ-BODY-CLI-009` and `REQ-BODY-CLI-010`):**

| Fault | Detection | Fallback | DTC (illustrative) | Recovery |
|---|---|---|---|---|
| Blower open/short/stall | Current and tach deviation <= 2 s | Fail-safe airflow path, max blower open loop, warning telltale | `B1D40-11`, `B1D40-13`, `B1D40-96` | Ignition cycle with valid feedback |
| Blend/mode/recirc flap stall | Position feedback not following target <= 5 s | Fail-safe airflow path, warning telltale | `B1D41-11`, `B1D41-13`, `B1D41-62` | Re-home with UDS 0x31 after repair |
| Refrigerant pressure invalid or > 32 bar | ADC window and threshold <= 100 ms | Remove compressor request <= 100 ms | `B1D45-11`, `B1D45-13`, `B1D45-62` | Valid pressure for calibrated cycles |
| LIN panel heartbeat loss | 1 s without valid frame | Hold last valid setpoint and mode, cluster warning | `U0164-87` | 2 valid cycles restore panel control |
| Powertrain CAN loss | 200 ms configured timeout | Remove compressor request, disable preconditioning | `U0100-87` | Valid frames for healing cycles |
| Cabin/humidity sensor invalid | Range, stuck and rate checks | Default setpoint or recirculation timer fallback, manual Defrost kept | `B1D42-62`, `B1D44-62`, `U1D41-87` | Valid sensor data after debounce |
| Low voltage | 12 V < 9.5 V for 500 ms | Shed blower and backlight while preserving safe airflow intent | Optional undervoltage DTC outside operating profile | Recovery > 10.5 V for 2 s |

Fail-safe airflow path: windshield distribution, fresh-air intake, maximum blower command, compressor and PTC requests inhibited where pressure, thermal or HV state is invalid. This matches `REQ-BODY-CLI-009` and `SCN-BODY-CLI-003` in [Climate Control](../../book/02-domains/body/03-functions/climate-control.md).

## 7. Diagnostics and Telltale Concept

`SWC-HVAC-DIAG` reports Dem events with snapshot data (setpoint, blower duty, blower current/tach, flap target/actual, pressure ADC, supply voltage, counters). `SWC-HVAC-HMI` renders the climate/visibility warning telltale from `WarnReq` and displays diagnostic-test mode only when an extended session with [SecurityAccess 0x27](https://www.iso.org/standard/87962.html) or authenticated `0x29` is active (accessed 2026-12-25). Actuator override via UDS 0x2F and homing routine 0x31 require standstill and a 30 s cap (illustrative, `REQ-BODY-CLI-010`). DTC codes are illustrative placeholders following SAE J2012-style B/U code structure, as in the [Body DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md).

## 8. Traceability and Open Engineering Items

| Concept element | Upstream anchors | Local anchors |
|---|---|---|
| Input-to-request flow | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `SCN-BODY-CLI-001` | `REQ-HVAC-HMI-001..005`, `REQ-HVAC-CTRL-001..004` |
| AUTO loop and recirculation | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-005`, `SCN-BODY-CLI-001` | `REQ-HVAC-CTRL-003`, `REQ-HVAC-CTRL-006`, `REQ-HVAC-CTRL-014` |
| Defrost and load shedding | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-007`, `SCN-BODY-CLI-002` | `REQ-HVAC-CTRL-005`, `REQ-HVAC-CTRL-013` |
| Preconditioning | `REQ-BODY-CLI-008`, `SCN-BODY-CLI-005` | `REQ-HVAC-CTRL-009`, `REQ-HVAC-HMI-006` |
| Fallback and diagnostics | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` | `REQ-HVAC-CTRL-007`, `REQ-HVAC-CTRL-011`, `REQ-HVAC-CTRL-012`, `REQ-HVAC-DIAG-001..008` |

Open items: confirm OEM defrost/defog sensor threshold and algorithm, final LIN/CAN master allocation, calibrated low-voltage shedding thresholds, and item-level HARA/TARA results (all current values are illustrative or assumptions).

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25 / 2026-12-26) | Status |
|---|---|---|
| Windshield defrosting and defogging performance is regulated by FMVSS 103 / 49 CFR 571.103 | [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) | Regulation; accessed 2026-12-25. 1 s defrost entry, 85 % RH threshold and -10 degC cold soak are **(illustrative)** |
| Automotive anti-fogging and PM2.5 sensors are available for adaptive climate control | [Sensirion anti-fogging sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor); [Sensirion particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor) | Vendor claim; accessed 2026-12-25. Control thresholds and 10 min recirculation timer are **(illustrative)** |
| HVAC loads can reduce EV range and off-board preconditioning can improve charge-depleting range | [NREL preconditioning study](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf); [MDPI WEVJ 2024](https://www.mdpi.com/2032-6653/15/6/224) | Peer-reviewed / national lab; accessed 2026-12-25. 20 % SoC floor and 30 min session timeout are **(illustrative)** |
| R1234yf systems require high-pressure cutoff and safety measures per MAC rules and SAE J639 | [Directive 2006/40/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040); [US EPA MVAC](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) | Regulation / authority; accessed 2026-12-25. 32 bar pressure threshold is **(illustrative)** |
| UDS diagnostic services and security access are defined in ISO 14229 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) | Standards; accessed 2026-12-25. DTC codes, debounce times and 30 s override cap are **(illustrative)** |
| ISO 16750-2 classifies supply disturbances; ISO 26262 supplies safety-goal and safe-state methods | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 26262:2018](https://www.iso.org/standard/68383.html) | Standards; accessed 2026-12-25. 9-16 V window, 9.5 V / 10.5 V thresholds and ASIL A are **(illustrative)** |

## References

1. [49 CFR 571.103 - FMVSS 103](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25.
2. [Sensirion Automotive - Anti-fogging / Auto-defrost sensor](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor) - accessed 2026-12-25.
3. [Sensirion Automotive - Particulate matter sensor](https://sensirion-automotive.com/products/particulate-matter-sensor) - accessed 2026-12-25.
4. [NREL - Analysis of Off-Board Powered Thermal Preconditioning in Electric Drive Vehicles](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf) - accessed 2026-12-25.
5. [MDPI World Electric Vehicle Journal 15(6):224, 2024](https://www.mdpi.com/2032-6653/15/6/224) - accessed 2026-12-25.
6. [Directive 2006/40/EC (MAC Directive)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040) - accessed 2026-12-25.
7. [US EPA - Acceptable Refrigerants and their Impacts](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) - accessed 2026-12-25.
8. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
9. [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
10. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
11. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
12. [Climate Control function page](../../book/02-domains/body/03-functions/climate-control.md).
13. [Body DTC Catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md).
