# ECU-BODY-LIGHT Working Concept

**ECU:** ECU-BODY-LIGHT (smart LED lighting driver)  
**Purpose:** Working-concept design for power budgeting, pin and interface allocation, LED channel drive, lighting drive state machine, thermal derating, startup/shutdown timing, diagnostics and degradation.  
**Status:** Draft (working baseline, 2026-12-25). All numeric values are engineering assumptions marked *(illustrative)* unless a public source is cited.  
**Related:** [README.md](README.md), [architecture.md](architecture.md), [requirements-trace.md](requirements-trace.md).

## 1. Scope and Design Inputs

The working concept describes one hardware/software baseline for a smart LED lighting driver ECU that covers the four SWCs:

| Input / constraint | Value used in this concept | Status |
|---|---|---|
| Supply | 12 V nominal, 9-16 V operating range (ISO 16750-2:2023 Table 3, code C, as summarised in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Normative class, OEM technical specification to confirm |
| Temperature | Exterior-mounted ECU: -40 degC to +85 degC ambient (illustrative; ISO 16750-4:2023 defines climatic load codes, [ISO 16750-4:2023](https://www.iso.org/standard/77580.html), accessed 2026-12-25) | Illustrative |
| Lamps | Low beam, high beam, DRL, position, parking, front/rear fog, turn (front/rear), brake, reverse, license plate, puddle/courtesy, welcome/goodbye animation | Illustrative channel list; see [architecture.md](architecture.md) |
| Communication | Baseline: LIN sub-bus to BCM (BCM master, `IF-BCM-LIGHT-001` requests, `IF-BCM-LIGHT-002` feedback 100 ms, timeout 1 s); variant: CAN FD to BCM/gateway; optional LIN to smart LED drivers / local switches | Typical topology; matches SWC-BCM-LIGHT baseline; OEM-specific |
| Safety | Interim body baseline (illustrative): ASIL B for low-beam output/degradation and turn indicators, ASIL A for stop lamps and lamp-ECU fail-safe on communication/supply loss (`REQ-BODY-EXT-013`, -016, -019, -023, -032, -035); QM for comfort lighting | To be confirmed by HARA (ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) |
| Type approval | UN R48 installation, UN R148/R149 devices, UN R121 telltales | Regulatory context ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), [UNECE addenda R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25) |

## 2. Power Budget and Operating Modes

All currents and powers below are **(illustrative)** engineering estimates for a 12 V system; they must be replaced with measured loads from the selected LED modules and driver ICs.

| Mode / load | Typical current at 12 V (illustrative) | Notes |
|---|---|---|
| SLEEP (KL30 standby) | <= 100 uA | MCU standby, LIN wake (baseline) / CAN FD partial-networking wake (variant), LED drivers in sleep; target to fit the body-domain quiescent budget (`REQ-BODY-SYS-005`, [requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)) |
| STANDBY (wake, no lamps) | 15-25 mA | MCU run from wake until commands arrive |
| RUN, no lamps | 100-150 mA | MCU, SBC, transceivers, LED driver bias |
| Low beam (2 strings) | 3.0-3.5 A total | Target 2 x 18-20 W LED module (illustrative) |
| High beam (2 strings) | 3.5-4.5 A total | Target 2 x 22-25 W (illustrative) |
| DRL (2 strings) | 1.2-1.6 A total | Target 2 x 7-10 W (illustrative) |
| Position / tail (4 strings) | 0.4-0.6 A total | Target 4 x 1-2 W (illustrative) |
| Front turn (2 strings) | 0.8-1.0 A total | 2 x 5 W class (illustrative) |
| Rear turn (2 strings) | 0.3-0.5 A total | 2 x 2 W class (illustrative) |
| Brake (2 strings) | 0.8-1.0 A total | 2 x 5 W class (illustrative) |
| Front fog (2 strings) | 1.0-1.2 A total | 2 x 6 W class (illustrative) |
| Rear fog / reverse (2 strings) | 0.4-0.6 A total | Illustrative |
| Welcome / courtesy / puddle | 0.5-2.5 A transient | Limited by sequence budget and battery guard |
| Worst-case simultaneous (low beam + high beam + position + rear + turn + brake + fog, illustrative) | 12-16 A peak | Harness, fuse and PCB copper must be sized from the real lamp BOM |

**Power-mode behaviour**

- In SLEEP the lamp outputs are off, except a hardware-defined parking light state where configured; hazard and parking light can wake the ECU on a valid wake source (LIN wake from the BCM, CAN FD wake frame in the variant, ignition, or local hazard switch where fitted).
- Welcome/goodbye and coming-home/leaving-home sequences are bounded in time (illustrative configuration up to 30 s, aligned with `REQ-BODY-EXT-039`/`REQ-BODY-EXT-040`; the BCM baseline [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) requests welcome 30 s and goodbye 10 s), and are inhibited below the battery-guard threshold or above 5 km/h (see [section 9](#9-degradation-and-limp-home-concept)).
- The LED driver stage uses high-side switches so that a loss of MCU control de-energises non-limp-home loads; the hardware limp-home path is a separate discrete path from the BCM/SBC to the LED driver/HSD stage. Hardwired/local fallback paths keep stop lamps, direction indicators and position lamps available while supply stays above the 6.5 V keep-alive threshold (illustrative, `REQ-BODY-EXT-032`).

## 3. Pin and Interface Allocation (illustrative)

| MCU resource | Count (illustrative) | Connected to | Purpose |
|---|---|---|---|
| LIN controller + transceiver | 1 (baseline) | BCM LIN lighting sub-bus (BCM master) | IF-BCM-LIGHT-001 requests and IF-BCM-LIGHT-002 feedback; UDSonLIN diagnostics optionally |
| CAN FD controller + transceiver | 1 (variant) | BCM/gateway backbone (zonal architecture) | E2E-protected lighting requests/feedback, power/battery status, diagnostics over ISO-TP |
| SPI | 1 (4-wire + CS + fault) | LED matrix manager(s) | Segment PWM, phase, diagnostics, die temperature; daisy-chain or separate CS per device |
| UART | 1 (optional) | Constant-current LED driver or matrix manager | Alternative control channel with CRC-protected frames |
| PWM outputs | 8-12 | High-side drivers, constant-current drivers, matrix managers | Lamp dimming and current regulation; flash gate routed through CDD |
| ADC inputs | 8-12 | Supply divider, board NTC, current-sense amplifiers, driver diagnostic outputs | Supply voltage, temperature, per-channel current, plausibility feedback |
| DIO inputs | 4-8 | Driver fault flags, limp-home status, local hazard switch | Fault capture and hardware state readback |
| DIO outputs | 4-8 | High-side enables, driver enable, limp-home test, SBC watchdog trigger | Safe-state control and diagnostics |
| SBC/PMIC interface | 1 (SPI + INT) | System basis chip / PMIC | Watchdog, supply monitoring, wake control, fail-safe outputs |
| Debug | SWD/JTAG, secured | Production/test | Programming, calibration; locked in series life |

**LIN node identity (baseline):** the LIN lighting sub-bus uses BCM-led node discovery and auto-addressing; the lamp ECU stores the assigned logical address, position/function identity and production-lock state in volatile/NvM data and keeps address-dependent functions disabled until the identity check with the BCM completes within 500 ms (illustrative) of LIN cluster wake-up (`REQ-BODY-EXT-031`, `REQ-BODY-EXT-045`; see [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md)).

**Hardware limp-home path (illustrative):** a discrete wire pair from the BCM (or SBC fail-safe output) drives the low-beam/position enable pins of the constant-current driver and high-side driver, and the LED matrix manager can load failsafe defaults from its internal EEPROM when its serial control link is lost. The LED matrix manager class device TI TPS92664-Q1 provides EEPROM failsafe defaults, LED open/short detection and die-temperature/current monitoring over UART ([TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25); the high-side driver class onsemi NCV7755 provides a limp-home mode that keeps two high-side drivers controllable from logic pins ([onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25). (Vendor features; pin mapping is illustrative and must be confirmed in the schematic.)

## 4. LED Channel Drive Concept

**Current and PWM regulation.** Each lamp channel is configured with a target current (mA), a maximum current, a PWM frequency (illustrative 200 Hz to 1 kHz, above audible range and compatible with the LED driver and camera flicker requirements), a soft-start time, a fade-out time and a current tolerance. Current is regulated by the constant-current driver or by closed-loop PWM duty using the channel current-sense feedback:

- **Constant-current strings (low beam, high beam, DRL):** current setpoint is derived from the lamp calibration; PWM is used for fade and for matrix segment dimming. CDD checks measured current against the setpoint window (illustrative +/-15 %) after the blanking time.
- **PWM high-side channels (turn, brake, reverse, fog, position, courtesy):** CDD computes duty from the target brightness and the voltage compensation factor and drives the HSD PWM input; measured current is averaged over whole PWM periods to avoid sampling bias (the sampling pitfall described in [TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25).
- **Matrix / segment channels:** the matrix manager applies per-segment 10-bit PWM and phase shift; CDD sends segment brightness tables for welcome/goodbye animations and static patterns for low/high beam.
- **Off-state:** channels are disabled; cold diagnosis pulses (where configured) are generated only inside the DIAG-controlled test window.

**Soft-start and fade.** On a valid ON request the channel leaves OFF and ramps the current from zero to the target over the configured soft-start time (default 100 ms, illustrative) using a linear or S-curve shape selected per lamp function. Fade-out uses the configured fade time (default 150 ms, illustrative; welcome sequences may use longer fades). The ramp limits inrush current into cold LED strings and avoids visible steps; high beam, turn and brake channels use shorter ramps (illustrative 20-50 ms) so that signalling timing is not degraded. A ramp is aborted to FAULT on overcurrent, driver fault or timeout.

**Voltage compensation.** LED luminous flux falls as supply voltage falls if duty is left constant. BEAM applies a compensation factor:

```
duty_cmd = clamp(duty_nominal * V_ref / V_supply_filtered, duty_min, 1.0)
```

where `V_ref` is the calibration reference (illustrative 13.5 V) and `V_supply_filtered` is the low-pass filtered KL30 voltage. When the compensated duty reaches 100 %, the channel is declared voltage-limited and BEAM reports a low-voltage degradation flag; below the low-voltage cutoff the output behaviour follows the supply monitor (section 9). The compensation operates across the 9-16 V operating range of ISO 16750-2 code C ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).

**Flasher timing.** TURN uses a hardware timer-based phase accumulator so that the flash period does not jitter with LIN/CAN reception. It gates the left or right turn channel set (front and rear) in phase. Hazard gates both sides in phase. UN R48 installation rules and UN R148 device rules define the flashing frequency range; the commonly applied range is 90 +/- 30 flashes/min (1.5 +/- 0.5 Hz) ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE addenda R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25). The exact tolerance and failure-indication behaviour are verified against the released UN R148 test report and OEM specification.

## 5. Lighting Drive State Machine

Every lamp channel group follows the same five-state drive machine in the CDD, supervised by BEAM/TURN and DIAG. State changes are evaluated in the 10 ms fast task (illustrative); a new request must be valid and stable for one task cycle (debounce, illustrative 10 ms), and command renewal is supervised with a 100 ms timeout (illustrative).

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> SOFT_START: valid ON request and channel healthy
    SOFT_START --> ON: target current reached within ramp time
    SOFT_START --> OFF: request withdrawn or fade-out complete
    SOFT_START --> FAULT: ramp timeout or overcurrent or driver fault
    ON --> SOFT_START: OFF request starts fade-out
    ON --> DEGRADED: derating command or single lamp failure
    ON --> FAULT: short circuit or driver shutdown or thermal trip
    DEGRADED --> ON: derating cleared and channel healthy
    DEGRADED --> FAULT: fault persists or thermal shutdown
    DEGRADED --> OFF: request withdrawn
    OFF --> FAULT: off-state short detected
    FAULT --> OFF: fault cleared and fresh request required
    FAULT --> DEGRADED: limp-home path active for critical lamp
    note right of SOFT_START
        Current ramp from zero with configured fade time
        Abort on timeout or hardware fault
    end note
    note right of DEGRADED
        Derated current or limp-home intensity
        Status flagged to DIAG and BCM
    end note
```

| State | Output behaviour | Entry | Exit | Debounce / timeout (illustrative) |
|---|---|---|---|---|
| OFF | Channel disabled; no current; cold-diagnosis test pulses only if configured | Initial state, ON request removed, fault cleared | Valid ON request and channel healthy | Request debounce 10 ms |
| PWM soft-start (`SOFT_START`) | Current ramps from 0 to target (fade-out ramps to 0) | ON request with fade; OFF request from ON | Target reached -> ON; fade-out done -> OFF; fault -> FAULT | Ramp timeout = configured fade + 50 ms; overcurrent blanking 5 ms |
| ON | Regulated target current/PWM duty; voltage compensation active | Ramp complete; recovery from DEGRADED | OFF request -> SOFT_START; derating/lamp failure -> DEGRADED; fault -> FAULT | Current window checked after 50 ms blanking; samples averaged over whole PWM periods |
| DEGRADED | Reduced current/duty per derating or limp-home factor; critical lamps keep configured minimum visibility | Derating command, single-channel failure, limp-home request | Derating cleared -> ON; request removed -> OFF; fault -> FAULT | Derating update 20 ms; recovery hysteresis 5 K / 0.5 V (illustrative) |
| FAULT | Channel disabled (or hardware limp-home if configured for critical lamp); fault latched | Overcurrent, short, driver fault, thermal shutdown, ramp timeout | Fault cleared, cool-down elapsed and a fresh ON request (no automatic restart except configured thermal retry) | Short retry limit: 3 attempts per 10 min (illustrative); thermal hysteresis 10 K |

**Notes.**

- A communication timeout does not immediately force FAULT: BEAM holds the last valid state for critical lamps for the hold time (illustrative 100 ms) and then defaults all lamps OFF per the IF-BCM-LIGHT-001 contract (or follows the hardware limp-home line if asserted), as defined in [section 9](#9-degradation-and-limp-home-concept); DIAG records the communication fault.
- A lamp-failure indication from DIAG moves only the affected channel to DEGRADED/FAULT; unaffected channels keep their state (fault containment).
- Safety lamp requests from BEAM/TURN cannot be blocked by WELCOME; the CDD priority arbiter switches channel ownership first, then evaluates the state transition.

## 6. Thermal Derating Curve (Illustrative)

Temperature is measured on the board NTC near the LED drivers and by the LED driver die-temperature sensor. The derating function is implemented in SWC-LIGHT-DIAG and applied by the CDD as a current/duty ceiling. The thresholds below are an **engineering assumption (illustrative)** derived from typical LED/driver thermal budgets; they must be replaced with LED supplier and thermal simulation data for the selected lamp modules and PCB.

```
allowed current (% of nominal setpoint)
100 |#####
    |     #####
 75 |          #####
    |               #####
 50 |                    #####
    |                         #####
 30 |..............................#####---------- critical-lamp floor (illustrative)
  0 |______________________________________####__
    60      85      95      105     115    T_board [degC]
    | NORMAL |      DERATING       | FLOOR | SHUTDOWN
```

| Board NTC temperature Tb (degC, illustrative) | Driver die temperature Tj (degC, illustrative) | Allowed current factor | Drive state | DTC / reporting |
|---|---|---|---|---|
| Tb < 85 and Tj < 110 | 100 % | NORMAL (ON) | Temperature in DID; no DTC |
| 85 <= Tb < 105 or 110 <= Tj < 125 | Linear 100 % -> 50 % | DEGRADED (derating) | Derating flag and live temperature in DID; no DTC |
| 105 <= Tb < 115 or 125 <= Tj < 140 | Linear 50 % -> 30 % floor for critical lamps; non-critical may fall to 0-30 % | DEGRADED | No DTC while at or above the critical floor; report to BEAM/BCM |
| Tb >= 115 or Tj >= 140 (shutdown) | 0 % (thermal shutdown); critical lamp fallback per limp-home matrix | FAULT (thermal shutdown) | Thermal shutdown DTC via Dem; telltale request for affected critical lamp |
| After shutdown: Tb <= 105 and Tj <= 125 and retry count below limit | Restart per state machine and retry counter | Recovery | Healing per Dem configuration |

**Thermal derating flow**

```mermaid
flowchart LR
    T["Sample Tb and Tj every 20 ms"] --> RANGE{"Temperature range"}
    RANGE -->|"below derating start"| N["factor 1.0, state ON"]
    RANGE -->|"derating band"| D["Compute linear factor 1.0 to 0.3, state DEGRADED"]
    RANGE -->|"shutdown threshold"| S["factor 0, ChannelShutdownCmd, thermal DTC"]
    D --> L["CDD applies factor as current ceiling"]
    N --> L
    S --> W["Wait for hysteresis and retry limit"]
    W -->|"cooled and retries left"| N
    W -->|"retry limit reached"| LATCH["Latched FAULT until power cycle"]
```

- **Hysteresis and retry:** restart only after temperature falls below the restart threshold (5-10 K below shutdown, illustrative) and while the retry counter (illustrative 3 restarts per 10 min) is not exhausted; a latched fault requires a power cycle or service clear (illustrative).
- **Critical-lamp floor:** low beam, position, turn and brake channels may not be derated below 30 % of nominal while in the derating band, unless the LED/driver supplier limit requires shutdown or the thermal shutdown threshold is reached. Non-critical channels (welcome, courtesy, animation) are reduced first so that thermal headroom is kept for safety lighting.
- **Sensor fault:** if the NTC or die-temperature reading is invalid (out of range or stale), DIAG uses the driver die temperature only; if both are invalid, it applies a conservative fixed derating (illustrative 50 %) and sets a sensor/plausibility DTC rather than running at full power open-loop.

## 7. Lamp-On, Fade and Flasher Timing

| Event | Target timing (illustrative) | Notes |
|---|---|---|
| Valid BCM command to channel ramp start | <= 20 ms | E2E check, arbitration, CDD request in the 10 ms task |
| Soft-start ramp default | 100 ms (low beam, position, DRL, fog); 20-50 ms (high beam, turn, brake) | Configurable per lamp function in NvM |
| Fade-out default | 150 ms (normal), up to 800 ms (welcome/goodbye, coming-home) | Safety lamps fade fast; turn/brake ramp down quickly |
| Turn indicator first flash after valid request | <= 100 ms | Then 90 +/- 30 flashes/min per UN R148/UN R48 range (accessed 2026-12-25) |
| Hazard activation from request/switch | <= 100 ms | Both sides in phase; phase deviation <= 20 ms (illustrative) |
| Lamp failure to fast-flash telltale request | <= 200 ms after DIAG debounce confirmation | Telltale rendering in cluster |
| Communication timeout to fallback | Hold 100 ms, then fallback | Critical lamp hold and fallback defined in section 9 |
| Diagnostic current/temperature sampling | 10 ms / 20 ms | Monitors gated by state and supply window |

## 8. Diagnostics Concept

The diagnostic monitors run in SWC-LIGHT-DIAG (20 ms task) and use CDD/ADC feedback; detected events are debounced and reported to the AUTOSAR Dem ([AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25). The full monitor requirements are in [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md).

| Monitor | Input | Detection principle | Debounce / gating (illustrative) | Reaction |
|---|---|---|---|---|
| Lamp open (hot) | Channel current, PWM duty, driver open-load flag | Measured average current below open threshold while commanded ON, after blanking | 2 consecutive samples over whole PWM periods; only inside supply window 9-16 V and valid temperature | DTC open; channel DEGRADED/FAULT; telltale request for applicable lamps |
| Lamp short | Driver fault flag, overcurrent comparator, channel voltage | Hardware flag or current above short threshold | 1 hardware flag latched + task confirmation; retry limit 3 per 10 min | Channel off within 10 ms; DTC short-to-ground / short-to-battery |
| Cold diagnosis / off-state leakage | Off-state current/voltage sense | Test pulse or bias check before activation, only on configured channels | LED-coded channels may disable cold diagnosis to avoid ghost glow ([PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md)) | DTC open/short before lamp-on |
| Thermal derating | Board NTC, driver die temperature | Compare against derating curve | 20 ms sampling; 1 K filter (illustrative) | DeratingCmd; no DTC in normal derating band |
| Thermal shutdown | Board NTC, driver die temperature, driver thermal flag | Threshold exceeded | 2 consecutive samples or hardware flag | ChannelShutdownCmd; thermal DTC; hysteresis restart |
| Supply voltage | KL30 divider, PMIC flags | Filtered voltage classification: < 9 V, 9-16 V, > 16 V, load dump | 50 ms filter (illustrative) | Freeze diagnostics outside window; output safe state beyond limits; DTC |
| Redundancy check (critical lamps) | Commanded current/PWM vs measured current, driver status, second feedback path | Deviation > +/-20 % (illustrative) or stuck-on/stuck-off detection | 3 consecutive samples (illustrative) | Fail-safe reaction (limp-home/fallback), DTC |
| LED driver link | SPI/UART status, driver fault pin, heartbeat | No response/timeout or CRC error | 2 missed cycles (illustrative) | Safe state; hardware limp-home where configured; DTC |
| Command supervision | LIN frame checksum/identifier or CAN FD E2E status, timeout, range | Integrity failure/timeout/invalid value | Immediate on integrity failure; timeout 100 ms | BEAM/TURN default-off or fail-safe per section 9; DTC communication/command invalid |

**DTC storage.** Each monitor maps to a Dem event with configured debounce (counter-based or time-based), operation cycle, DTC severity, snapshot/freeze-frame content (supply voltage, board/die temperature, channel current/duty, lamp state) and aging/healing. Reading and clearing use UDS 0x19 / 0x14; live values are available via 0x22; EOL and self-test use 0x31; lamp overrides use time-limited 0x2F under security access. Details of the platform services are in [UDS services](../../book/03-platform/diagnostics/uds-services.md) and [DTC and AUTOSAR DEM/DCM](../../book/03-platform/diagnostics/dtc-and-dem.md).

**End-of-line test.** The EOL routine (UDS 0x31) is allowed only with standstill, supply in range, security unlocked and no active safety lamp request. It drives each channel/segment at a defined current, checks measured current/voltage against limits and returns a per-channel pass/fail result; a production result can be stored in NvM/Dem as configured (see REQ-LIGHT-DIAG-010 in [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md)).

## 9. Degradation and Limp-Home Concept

| Fault / condition | Low beam | Position / tail | Turn indicators | Brake | High beam | Welcome / courtesy / animation | Driver information |
|---|---|---|---|---|---|---|---|
| Request timeout / invalid command (fail-safe state within 100 ms, hardware limp-home not asserted) | OFF at timeout (IF-BCM-LIGHT-001 default) | ON via local/hardwired fallback where fitted, else OFF | Hardwired/local fallback where fitted, else OFF; hazard follows TURN fail-safe rule | ON via hardwired brake input where fitted, else OFF | OFF | Cancelled | Communication DTC; telltale if configured |
| Request timeout with hardware limp-home line asserted (any mode) | ON at limp-home intensity (illustrative 100 %) | ON | Per local/hardwired fallback | Per hardwired request | OFF | Cancelled | Limp-home/DEGRADED feedback; communication DTC |
| Single low-beam string open | Other string continues; remaining string at 100 % | Normal | Normal | Normal | Inhibited or per command | Cancelled if needed | Lamp-out telltale + open DTC |
| Both low-beam strings lost (open/short/driver fault) | Hardware limp-home/failsafe or remaining configurable backup; if unavailable, OFF | ON | Normal | Normal | OFF | Cancelled | Lamp-out telltale, DTC; safety reaction |
| Single turn lamp open | Normal | Normal | Remaining turn lamps on that side flash at normal rate | Normal | Per command | Cancelled only if channel conflict | Fast-flash telltale request + DTC |
| Turn indicator drive path fully lost | Normal | Normal | Hardware limp-home / remaining lamp path where configured; otherwise OFF | Normal | Per command | Cancelled | Telltale/DTC, degraded state |
| LED driver serial link loss | Hardware limp-home/low beam enable; matrix failsafe defaults | Hardware path/low beam enable | Hardware flash path if available, else OFF | Hardware path where available | OFF | Cancelled | Driver-communication DTC |
| Thermal derating band | 100 % -> 30 % floor (together with other critical lamps) | Same floor | Same floor | Same floor | Derated first before safety lamps | Reduced first, may be disabled | Derating flag; no DTC until shutdown |
| Thermal shutdown threshold reached | OFF or hardware minimum per configured fallback | Same | Same | Same | OFF | OFF | Thermal shutdown DTC, telltale as configured |
| Supply < 9 V (illustrative low-voltage warning) | Voltage compensation active; hold function while possible | Compensation active | Continue if timing within tolerance; otherwise pause cleanly | Hold/continue where possible | OFF if headlamp budget insufficient | Inhibited | Low-voltage flag; DTC if below cutoff |
| Supply below 6.5 V keep-alive threshold (illustrative, REQ-BODY-EXT-026/032) or above 18 V limit (illustrative) | OFF (safe state, no unintended flash); restore only after supply exceeds 9 V for 500 ms (illustrative) | OFF | OFF | OFF | OFF | OFF | Supply DTC after recovery; reset behaviour per `REQ-BODY-SYS-007` |
| MCU watchdog / lockstep fault | Outputs hardware off; external limp-home path asserted if BCM requires | Hardware path | OFF (or hardware flasher if fitted) | Hardware path if available | OFF | OFF | Reset cause captured; DTC after restart |
| NvM configuration invalid | Default lamp mapping and setpoints | Default | Default timing | Default | Default | Default fade only or disabled | Configuration DTC |

The fallback behaviours above are engineering assumptions (illustrative) and must be aligned with the body-level requirements `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` and the exterior lighting requirements `REQ-BODY-EXT-011..045` in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).

## 10. Startup and Shutdown Timing

| Phase | Target (illustrative) | Evidence / check |
|---|---|---|
| Reset release to outputs-off and driver fault pins read | <= 20 ms | Bench timing measurement, startup test |
| LED driver init and safe-state check (limp-home line test) | <= 50 ms | Bench test, HIL startup |
| NvM configuration load and CRC validation | <= 50 ms | Integration test with valid and corrupted NvM |
| LIN/CAN FD communication ready | <= 100 ms | HIL network startup test |
| First valid lamp command accepted | <= 150 ms | HIL with BCM wake sequence |
| Full low-beam current after request (soft-start ramp included) | <= 300 ms | Bench current waveform, HIL timing; inside the 2 s UN R48 Annex 13 automatic dipped-beam limit ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25) |
| Sleep request to outputs off (excluding completion of an active flash cycle) | <= 1 s | HIL sleep test; body `REQ-BODY-SYS-002` |
| Welcome fade-out on shutdown | <= 800 ms | Bench/HIL |
| NvM write and MCU standby after outputs off | <= 200 ms | Bench current measurement |

## 11. Verification and Validation Approach

| Test area | Method | Key checks |
|---|---|---|
| Unit / software | Unit tests with static analysis and MC/DC coverage for ASIL B code, per ISO 26262-6 ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25) | State machine transitions, debounce, timers, fade ramp, current window, redundancy checks, CRC validation |
| Bench electrical | Programmable supply 9-16 V and beyond, electronic loads and real LED modules, oscilloscope current probes | Soft-start/fade waveform, voltage compensation, current tolerance, inrush, short/open detection, thermal derating |
| Thermal | Climatic chamber plus board/driver heating | Derating curve, thermal shutdown, hysteresis restart, retry limit, no false DTC over temperature |
| EMC | Vehicle/component EMC tests per UN R10 ([UN R10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25) and OEM EMC specification | No unintended lamp state, no false fault, immunity of CAN FD/LIN and LED driver links |
| HIL integration | Real ECU with simulated BCM, LIN baseline and CAN FD variant network, lamp loads, fault injection | BCM command execution, timeouts, integrity faults, IF-BCM-LIGHT-001/002 behaviour, turn/hazard timing, welcome precedence, limp-home, UDS/DEM |
| Vehicle | Test vehicle with BCM and lamps | UN R48/R148/R149/R121 relevant observations, welcome/goodbye, automatic light control end-to-end |
| Diagnostics / EOL | Diagnostic tester, UDS conformance tests, EOL station | Sessions, security access, DTC read/clear, DID data, actuator control, EOL routine, flash/rollback |
| Durability / reliability | Temperature cycling, vibration, supply cycling, lifetime counters | No premature lamp-off, stable current regulation, NvM integrity |

## 12. Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Matrix LED manager class devices exist with per-channel PWM, open/short detection, temperature sensing and failsafe defaults | TI TPS92664-Q1: 16-channel LED matrix manager with 10-bit PWM, slew-rate control, LED open/short detection, ADC for LED voltage/current/die temperature, EEPROM failsafe defaults, UART, ISO 26262 documentation up to ASIL B (vendor: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) | Vendor claim; used as device-class example, not a selected part |
| High-side drivers support PWM, lamp diagnostics and limp-home | onsemi NCV7755: octal high-side driver with on-chip PWM, bulb/LED support, limp-home mode for two channels via logic pins (vendor: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) | Vendor claim |
| LED open-load detection needs LED-specific thresholds and sampling | TI SLVAG33 application guide on open-load detection in integrated drivers (vendor: [TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25); TI TIDA034 on BCM open-load detection and limp home (vendor: [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25) | Supports problem pattern [PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) |
| 12 V ECUs must operate over 9-16 V and defined voltage transients | ISO 16750-2:2023 DC supply code C = 9-16 V and defined voltage-drop, crank, load-dump, overvoltage and reverse-polarity tests ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) | Thresholds in this concept remain illustrative where not taken from the standard |
| Lighting installation, devices and telltales are regulated | UN R48 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25), UN R148/R149 and R121 ([UNECE addenda R141-R160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), [UNECE addenda R121-R140](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140), accessed 2026-12-25) | Type approval is at vehicle/device level; ECU behaviour supports the requirements |
| Diagnostic events and DTC status follow AUTOSAR Dem / UDS | AUTOSAR SWS Diagnostic Event Manager R20-11 ([AUTOSAR](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25); ISO 14229-1:2026 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25) | Exact DTC numbers and debounce parameters are OEM-defined |

## 13. References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| 1 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> |
| 2 | ISO 16750-4:2023, Climatic loads | <https://www.iso.org/standard/77580.html> |
| 3 | ISO 26262-3:2018, Concept phase | <https://www.iso.org/standard/68385.html> |
| 4 | ISO 26262-6:2018, Product development at the software level | <https://www.iso.org/standard/68388.html> |
| 5 | ISO 14229-1:2026, UDS application layer | <https://www.iso.org/standard/87962.html> |
| 6 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| 7 | UN Regulation No. 10, electromagnetic compatibility | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> |
| 8 | UNECE addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> |
| 9 | UNECE addenda Regulations 121-140 (UN R121) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140> |
| 10 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> |
| 11 | TI TPS92664-Q1 16-channel LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> |
| 12 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> |
| 13 | TI SLVAG33 open-load detection application guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> |
| 14 | TI TIDA034 open-load detection and limp home in BCM (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> |
| 15 | Body requirements catalogue (repository) | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) |
| 16 | Exterior lighting function page (repository) | [exterior-lighting.md](../../book/02-domains/body/03-functions/exterior-lighting.md) |
