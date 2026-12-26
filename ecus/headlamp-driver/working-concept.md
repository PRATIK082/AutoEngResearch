# ECU-BODY-HLD Working Concept

**ECU:** ECU-BODY-HLD (headlamp driver ECU)  
**Purpose:** Operating modes, power-on/wake, cold-lamp and warm-lamp behaviour, failure detection, thermal derating and limp-home concept for low/high beam, DRL and front position channels.  
**Status:** Draft (working baseline, 2026-12-26). All numeric values are engineering assumptions marked *(illustrative)* unless a public standard is cited.  
**Related:** [README.md](README.md), [architecture.md](architecture.md), [requirements-trace.md](requirements-trace.md), [level-chain.md](level-chain.md).  
**Sources accessed:** 2026-12-25, 2026-12-26

## 1. Scope and Design Inputs

| Input / constraint | Value used in this concept | Status |
|---|---|---|
| Supply | 12 V nominal, 9-16 V operating window (ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Normative class; OEM specification to confirm |
| Temperature | Headlamp-local ambient -40 degC to +85 degC, driver die up to 150 degC (illustrative; ISO 16750-4:2023 climatic loads, [ISO 16750-4:2023](https://www.iso.org/standard/77580.html), accessed 2026-12-25) | (illustrative) |
| Channels | CH1 low beam, CH2 high beam, CH3 DRL, CH4 front position, CH5..CHn matrix segments (variant) | (illustrative) channel map, see [architecture.md](architecture.md) |
| Communication | Baseline LIN-Light slave (`IF-BCM-LIGHT-001` requests, `IF-BCM-LIGHT-002` feedback); variant CAN FD with AUTOSAR E2E | Topology (assumption), BCM master per [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) |
| Safety | SEooC assumption: ASIL A local drive path with independent BCM/SBC limp-home element; QM DRL/position; body-level low-beam goal ASIL B (illustrative, confirm by HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) | (assumption) |
| SOTIF | Unintended high-beam glare and implausible AFS pattern handled as SOTIF concern ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26) | Standard; ECU contributes deterministic validation only |
| Regulation | UN R48 installation, UN R148/R149 devices, UN R121 telltales ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160); [UNECE R121-R140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140), accessed 2026-12-25) | Regulatory envelope |

## 2. Operating Modes

| Mode | Entry condition | Lamp and diagnostic behaviour | Exit condition |
|---|---|---|---|
| OFF | KL30 absent | All MOSFETs off, no supply to LED strings | KL30 applied |
| SLEEP | Power-mode SLEEP, no local wake, after fade-out and NvM store | MCU standby, LIN/CAN wake armed, LED drivers in low-quiescent state, outputs off, quiescent <= 100 uA (illustrative, `REQ-BODY-EXT-044`) | LIN wake, CAN FD partial-networking wake, KL15, local limp-home request |
| STANDBY / INIT | Wake detected | SBC rails up, boot, secure check, NvM CRC, driver failsafe default read, CDD enable gate disabled, outputs off | Valid communication and run/power-mode request |
| RUN | Valid power mode and valid BCM request | Full headlamp execution, cold/warm lamp control, electrical and thermal diagnostics, UDS when permitted | Sleep, low-voltage shutdown, or fault |
| DERATED | Board NTC or driver die temperature above derating start, or supply below nominal | Current ceiling reduced on affected channel(s) via static const curve, DRL/matrix shed first, critical low-beam floor preserved (illustrative) | Temperature below hysteresis threshold and bounded retry passed |
| FAIL-SAFE | Command timeout, E2E/checksum invalid, short circuit or internal fault | Faulted channel isolated; matrix/high beam off; safe state within 100 ms (illustrative, `REQ-BODY-EXT-032`) | Valid command plus fault-free diagnostic cycle or repair/clear |
| LIMP-HOME | BCM/SBC asserts hardware limp-home line, or driver control path lost | Hardware-discrete low beam/position path active while supply > 6.5 V keep-alive (illustrative); non-safety channels off; failure info reported where MCU alive | Limp-home line released and ECU fault-free |

## 3. Power-On, Wake and Startup Sequence

1. **KL30 apply / wake:** SBC/PMIC supplies 5 V and 3.3 V rails; MCU reset release after supply monitor confirms voltage inside the operating window. LIN wake (baseline) or CAN FD partial-networking wake (variant) plus KL15 are the wake sources (assumption).
2. **Boot and integrity (illustrative 50-80 ms):** secure boot signature check, NvM coding CRC with fallback to safe default channel map, ADC/PWM/SPI/GPT initialization, LED driver failsafe default readback, Dem/FiM init.
3. **Node identity (LIN baseline):** BCM performs node discovery and auto-addressing; position identity (left/right headlamp) and logical address are stored and verified. Address-dependent lamp channels remain disabled until identity verification completes (illustrative 500 ms, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-045`).
4. **First valid request:** `IF-HLD-BEAM-001` request passes E2E CRC/counter/data ID (CAN FD) or LIN identifier/checksum and freshness check; CDD dual-inverted enable gate is set to enable; lamp ramps start. Target (illustrative): communication ready <= 100 ms, first command executable <= 150 ms, low-beam current at target <= 300 ms (inside the 2 s UN R48 Annex 13 automatic dipped-beam limit).
5. **Shutdown:** on SLEEP command, cancel any diagnostic override, fade outputs out (illustrative 150 ms), drive high beam and matrix segments off before low beam/position, store fault and lifetime counters in NvM, park LED drivers in failsafe state, then enter standby and disable non-wake transceivers (`REQ-BODY-EXT-025`, `REQ-BODY-EXT-044`).

## 4. Cold-Lamp and Warm-Lamp Behaviour

The LED headlamp electrical and thermal state at switch-on differs strongly between a cold lamp (ambient soak, low die temperature, lowest LED forward voltage and highest inrush slope) and a warm lamp (recently illuminated, elevated PCB/LED temperature, reduced thermal headroom). The ECU applies distinct control profiles to both conditions.

| Aspect | Cold lamp (ambient soak, illustrative) | Warm lamp (hot re-strike / thermal soak, illustrative) |
|---|---|---|
| Inrush control | Soft-start current ramp over 100 ms with PWM duty slew limit; inrush peak clamped by constant-current loop and driver current-limit comparator | Shorter ramp 50 ms; inrush lower because LED junction is warm; hysteresis prevents repeated ramp cycling |
| Voltage compensation | `duty_cmd = clamp(duty_nom * V_ref / V_supply_filt, duty_min, 1.0)` with `V_ref = 13.5 V` (illustrative), updated every 10 ms | Same law plus thermal current ceiling from static const derating curve |
| Thermal headroom | Full nominal current up to derating start (board NTC 85 degC / die 125 degC, illustrative) | Derating active above 85 degC board: 100 % -> 75 % at 95 degC -> 50 % at 105 degC -> 30 % critical low-beam floor at 115 degC board, or die shutdown at 150 degC (all illustrative) |
| Diagnosis gating | Blanking of 2 PWM cycles after turn-on and cold-diagnosis pulse only on configured channels to avoid false open-load from LED capacitance | Blanking on re-energise; thermal-warm open-load threshold adjusted to compensate LED forward-voltage drift (illustrative) |
| Hot re-strike | Not applicable | Re-energise after brief dip-to-off avoids visible extinguish flicker by holding bias and resuming phase-continuous PWM within 20 ms (illustrative) |

**Thermal shutdown and recovery (illustrative):** at 115 degC board or 150 degC die the CDD disables the affected channel, stores a thermal DTC, and permits restart only after cool-down hysteresis of 5-10 K with a bounded retry counter of 3 restarts; further overtemperature latches shutdown until power cycle or UDS DTC clear with thermal check. Non-safety loads (DRL, matrix segments) are shed before low beam.

## 5. Failure Detection Concept

| Failure mode | Detection method (illustrative) | Debounce / reaction | Trace |
|---|---|---|---|
| LED open load / string open | Average shunt current below open threshold (40 mA, illustrative) during commanded ON, sampled outside PWM blanking | 10 consecutive 20 ms cycles (200 ms, illustrative); isolate only affected channel, set open DTC, request telltale via `IF-BCM-LIGHT-002` | REQ-BODY-EXT-022, -033; REQ-HLD-DIAG-001 |
| Short to ground / battery / overcurrent | Hardware comparator or driver fault flag plus overcurrent threshold (4.5 A, illustrative) | 1 latched hardware flag plus 2 task confirmations (40 ms, illustrative); immediate PWM shutdown of channel, Dem event | REQ-BODY-EXT-033; REQ-HLD-DIAG-002 |
| False open-load with LED loads | PWM blanking window plus valid-load current envelope and cold-diagnosis gating | 2 blanking cycles (illustrative); no DTC when current within configured LED load band | PP-BODY-002; REQ-HLD-DIAG-003 |
| Supply excursion | KL30 ADC divider + SBC supervisor | Freeze diagnosis and shed non-safety loads below 9 V / above 16 V; outputs off below 6.5 V or above 18 V (illustrative) | REQ-BODY-EXT-026, -032; REQ-HLD-DIAG-005 |
| Thermal overload | Board NTC and driver die temperature vs static const curve | Derate to 30 % low-beam floor, then shutdown with hysteresis and bounded retry | REQ-BODY-EXT-034; REQ-HLD-DIAG-004 |
| Command loss / integrity fault | `IF-HLD-BEAM-001` timeout 100 ms (illustrative), E2E CRC/counter or LIN checksum error | Enter fail-safe within 100 ms (illustrative), assert limp-home where configured, Dem comm event | REQ-BODY-EXT-027, -032; REQ-HLD-BEAM-007 |
| Stuck-on high beam / implausible matrix pattern | Command/inhibit plausibility and segment-current cross-check; SOTIF guard | High beam off simultaneously; fallback to defined low-beam/position pattern | REQ-BODY-EXT-018, -043; REQ-HLD-BEAM-003, -009 |

## 6. State Machine and Control Flow

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> INIT: KL30 applied
    INIT --> SLEEP: no wake request
    INIT --> STANDBY: wake detected
    SLEEP --> STANDBY: LIN CAN or KL15 wake
    STANDBY --> RUN: valid power mode and command
    RUN --> DERATED: temperature above start
    DERATED --> RUN: cool down hysteresis and retry OK
    RUN --> FAIL_SAFE: timeout E2E or short fault
    DERATED --> FAIL_SAFE: thermal shutdown or retry limit
    FAIL_SAFE --> RUN: fault healed and valid command
    RUN --> LIMP_HOME: hardware limp-home asserted
    FAIL_SAFE --> LIMP_HOME: limp-home asserted
    LIMP_HOME --> STANDBY: limp-home released and no fault
    RUN --> SLEEP: sleep command and fade complete
    SLEEP --> OFF: KL30 removed
```

```mermaid
flowchart TD
    A["BCM request or wake"] --> B{"Integrity CRC counter or LIN checksum OK"}
    B -->|"no"| FS["Reject request and report Dem comm event"]
    B -->|"yes"| C{"Supply inside 9 to 16 V window"}
    C -->|"no"| SHED["Shed non-safety loads and freeze diagnosis"]
    C -->|"yes"| D{"Cold or warm lamp profile"}
    D -->|"cold"| E["Soft-start 100 ms inrush ramp"]
    D -->|"warm"| F["Phase-continuous re-strike 50 ms"]
    E --> G{"Thermal derating active"}
    F --> G
    G -->|"yes"| H["Apply static const current ceiling"]
    G -->|"no"| I["Apply nominal current setpoint"]
    H --> J{"Open load or short detected"}
    I --> J
    J -->|"short"| ISO["Isolate channel and set short DTC"]
    J -->|"open"| DEG["Isolate string and request telltale"]
    J -->|"none"| OUT["CDD PWM and MOSFET gate output"]
    SHED --> FS
    FS --> OUT
    ISO --> OUT
    DEG --> OUT
```

The state machine and flow diagram realize `REQ-HLD-BEAM-001..010`, `REQ-HLD-DIAG-001..010`, `SCN-HLD-BEAM-001..006` and `SCN-HLD-DIAG-001..006`.

## 7. Limp-Home Concept

The hardware limp-home path is a discrete enable line from the BCM or SBC fail-safe output to the constant-current low-beam stage and front-position high-side gate, independent of MCU serial control and software arbitration (vendor device-class precedent: logic-pin limp-home in [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25; failsafe defaults in [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25). While supply is above the 6.5 V keep-alive threshold (illustrative), limp-home provides a defined reduced low-beam/position intensity; below that threshold all outputs switch off. High beam, DRL and matrix segments are disabled in limp-home to avoid glare and battery drain. The CDD publishes dual-inverted `LimpHomeCtrl` status and reports the limp-home entry reason through Dem where the MCU remains functional.

| Trigger | Safe / limp-home output | Recovery |
|---|---|---|
| `IF-BCM-LIGHT-001` timeout or E2E failure | Hardware low-beam/position path held if BCM asserts limp-home line; otherwise all outputs off within 100 ms (illustrative) | Valid integrity-checked request for 2 consecutive cycles plus fault-free diagnostics |
| MCU reset or lockstep/clock fault | SBC watchdog drives discrete limp-home gate; outputs limited to low beam/position above keep-alive | Clean boot, watchdog service, fault-free check |
| LED driver serial link loss (SPI/UART) | Driver IC failsafe defaults or discrete enable path; matrix segments off | Serial link CRC/heartbeat healthy for 500 ms (illustrative) |
| Single low-beam channel open/short | Faulted string isolated; remaining low beam continues under BCM request; dipped-beam failure telltale requested (`REQ-BODY-EXT-035`) | Repair or DTC clear plus 40 fault-free cycles (illustrative) |

## 8. Verification and Validation Approach

- **SIL/unit:** cold/warm ramp profiles, voltage compensation bounds, blanking/debounce counters, thermal curve lookup, dual-inverted enable guard, E2E rejection (MC/DC for ASIL-assumed units per ISO 26262-6, [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).
- **Bench:** supply sweep 6-18 V, cold-start inrush waveform, hot re-strike, thermal chamber derating/shutdown, fault injection on each channel (open, short to ground, short to battery), quiescent-current measurement.
- **HIL/vehicle:** LIN/CAN FD timeout and E2E fault injection, BCM automatic light control interaction (`SCN-BODY-EXT-012`), limp-home activation, telltale consistency and UDS DTC read/clear/healing.

## Reality Cross-Check

| Claim / value | Reality / source | Notes |
|---|---|---|
| 9-16 V electrical operating window and load transients | ISO 16750-2:2023 code C ([ISO](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Normative; 6.5 V / 18 V thresholds are (illustrative) |
| Cold and warm start inrush and LED open-load diagnosis complexity | TI SLVAG33 open-load detection guide ([TI](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25); TI TIDA034 BCM open-load and limp-home reference ([TI](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25) | Vendor claim; numeric ramp/debounce values are (illustrative) |
| Logic-pin limp-home and failsafe defaults in driver ICs | onsemi NCV7755 ([onsemi](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25); TI TPS92664-Q1 ([TI](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) | Vendor claim; pin mapping is (assumption) |
| Automatic dipped-beam response within 2 s and dipped-beam failure signal | UN R48 Annex 13 and installation rules ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); UN R149 in [UNECE R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25 | Standard; 300 ms internal target is (illustrative) |
| Functional safety and SOTIF treatment | ISO 26262-3:2018 ([ISO](https://www.iso.org/standard/68385.html), accessed 2026-12-25); ISO 26262-6:2018 ([ISO](https://www.iso.org/standard/68388.html), accessed 2026-12-25); ISO 21448:2022 ([ISO](https://www.iso.org/standard/77490.html), accessed 2026-12-26) | Standard; ASIL A local path is (assumption) |

## References

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 2 | ISO 16750-4:2023, Climatic loads | <https://www.iso.org/standard/77580.html> | 2026-12-25 |
| 3 | ISO 26262-3:2018, Concept phase | <https://www.iso.org/standard/68385.html> | 2026-12-25 |
| 4 | ISO 26262-6:2018, Software level | <https://www.iso.org/standard/68388.html> | 2026-12-25 |
| 5 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-26 |
| 6 | UN Regulation No. 48 | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 7 | UNECE addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> | 2026-12-25 |
| 8 | UNECE addenda Regulations 121-140 (UN R121) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140> | 2026-12-25 |
| 9 | TI SLVAG33 open-load detection guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> | 2026-12-25 |
| 10 | TI TIDA034 open-load detection and limp home (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> | 2026-12-25 |
| 11 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> | 2026-12-25 |
| 12 | TI TPS92664-Q1 LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> | 2026-12-25 |
| 13 | Problem pattern PP-BODY-002 (repository) | [PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) | 2026-12-26 |
| 14 | BCM lighting SWC (repository) | [SWC-BCM-LIGHT.md](../bcm/swcs/SWC-BCM-LIGHT.md) | 2026-12-26 |
