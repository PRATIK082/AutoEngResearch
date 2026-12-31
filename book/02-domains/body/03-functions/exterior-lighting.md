# Exterior Lighting

Function page for the body domain. Function owner: Body Control Module (`ECU-BODY-BCM`), lighting software component `SWC-BCM-LIGHT`; in zonal architectures the same logical role may be hosted in a body zone controller with remote LIN lighting slaves. Notation follows [Notation and Conventions](../../../00-front-matter/notation-and-conventions.md).

## Purpose

Exterior lighting gives the driver and other road users the light needed to see and be seen. UNECE Regulation No. 48 (09 series, incorporating Supplement 3, entry into force 2 October 2026) separates **lighting functions** (light emitted to illuminate the road, e.g. low beam, high beam, front fog) from **light-signalling functions** (light emitted to give other road users information on presence, position and change of movement, e.g. position lamps, stop lamps, direction indicators, hazard warning, reversing lamps, rear fog lamps, daytime running lamps) ([UNECE R48 2.1.4.1 and 2.1.4.2, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)).

The function covered here includes:

- **Road illumination:** low beam (dipped beam / passing beam), high beam (main beam / driving beam), high-beam flash-to-pass, automatic high beam control interface, and front fog lamp request handling.
- **Conspicuity and signalling:** daytime running lamps (DRL), front and rear position lamps, rear registration plate lamp, side markers where fitted, left and right turn indicators (including side repeaters and trailer output), hazard warning signal, stop lamps (including centre high-mounted stop lamp), reversing lamp(s), rear fog lamp(s).
- **Comfort lighting:** welcome and goodbye lighting implemented as UNECE R48 **exterior courtesy lamps** ([R48 6.24, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)).
- **Automatic light control:** automatic low-beam switching from the rain/light sensor (R48 6.2.7.5 and Annex 13) and the tell-tales and failure detection that go with it.
- **Supervision and degradation:** bulb and LED failure detection, limp-home and fail-safe lamp states, load shedding, tell-tale requests, DTCs, and UDS diagnostic access.

**Regulatory frame.** UNECE R48 governs installation and electrical connections of lighting and light-signalling devices. Component performance is type-approved under UNECE R148 for light-signalling devices (direction indicators, position, stop, reversing, rear fog, parking, DRL, side marker, registration-plate lamps and others; [UNECE R148 scope, R3](https://unece.org/sites/default/files/2021-05/R148e.pdf)) and UNECE R149 for road illumination devices (headlamps, AFS, front fog lamps, cornering lamps; [UNECE R149 scope, R2](https://unece.org/sites/default/files/2021-05/R149e.pdf)). R149 permits only light sources approved to UN R37 (filament), UN R99 (gas-discharge) or UN R128 (LED) and/or LED modules tested to R149 Annex 9 ([R149 4.5.1.1 and 4.5.3.2.2, R2](https://unece.org/sites/default/files/2021-05/R149e.pdf)). UNECE R128 is the approval regulation for LED light sources ([UNECE R128, R4](https://eur-lex.europa.eu/eli/reg/2014/128/oj/eng)).

**Design scope and limits.** The page is the domain/handbook baseline for requirements `REQ-BODY-EXT-011..030` and scenarios `SCN-BODY-EXT-011..020`. Adaptive driving beam (ADB) / matrix high beam, headlamp levelling, cornering light and detailed optical performance belong to the exterior lighting deep dive (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`). Values marked *(illustrative)* or labelled *Assumption* are engineering estimates for this handbook, not measured vehicle data.

## Actors and Components

| Actor / Component | Role | Location (ECU / sensor / actuator) |
|---|---|---|
| Driver | Selects light switch position, turn indicators, high beam / flash-to-pass, rear fog, hazard; unlocks and approaches the vehicle (welcome lighting) | Steering column switch / stalk, hazard switch, light switch, key fob / phone-as-a-key |
| BCM (`ECU-BODY-BCM`, `SWC-BCM-LIGHT`) | Decision owner: arbitrates lamp requests, runs automatic light control, failure detection, load shedding, tell-tale requests and diagnostics | Body control module (or body zone controller) |
| Light switch / indicator stalk module | Provides OFF / POS / LOW / AUTO, turn left/right, high beam and flash-to-pass, rear fog requests | Steering column switch; LIN slave or hardwired to BCM |
| Hazard warning switch | Requests all direction indicators to flash in phase | Instrument panel / centre console, wired to BCM |
| Rain / light sensor | Measures ambient illuminance (lux), rain and sensor validity for automatic light control and automatic high beam suppression | Windshield top centre; LIN slave to BCM |
| Power mode manager / gateway | Distributes ignition and power mode (SLEEP, ACC, READY) and vehicle speed | Gateway, power management ECU; CAN FD to BCM |
| Brake system (ESC/ESP or brake switch) | Supplies the brake request used for stop lamps; hardwired backup path possible | Brake system ECU / brake pedal switch; CAN FD + private input |
| Transmission / gear selector (TCU, VCU or gear switch) | Supplies reverse gear engaged and propulsion-ready status | CAN FD or private input |
| Battery / supply monitor | Supplies BCM terminal voltage for low-voltage detection | BCM ADC / power supply circuit |
| Lighting drivers (LED drivers, smart FETs, relays) | Switch and dim lamp loads; provide open-load, short-circuit, single-LED-short and overtemperature diagnostics; hardware limp-home/fail-safe | BCM board (integrated or external driver ICs on lamp PCBs); SPI, UART or private PWM/load pins |
| Exterior lamps | Low beam, high beam, front fog, DRL, front/rear position, registration plate, side markers, turn indicators (front/rear/side), stop lamps + CHMSL, reversing, rear fog, exterior courtesy lamps | Vehicle body corners, mirrors and rear |
| Trailer module (optional) | Repeats indicator and hazard flashing on the trailer; may take over trailer rear fog lamp | Trailer socket module; CAN or LIN slave |
| Instrument cluster / HMI | Displays tell-tales (position, low beam, high beam, automatic high beam active, turn, hazard, rear fog, failures) | Cluster ECU; CAN FD from BCM |
| Diagnostic tester | Reads DTCs and data, runs actuator tests, writes variant coding | Tester via gateway; UDS over DoCAN/DoIP |
| Access controller / door modules (optional) | Supply unlock, approach and door-open events for welcome and goodbye lighting | CAN FD to BCM |

## Preconditions

- **Power mode:** READY for driving lighting and signalling functions; ACC for position lamps and welcome lighting; SLEEP with wake sources armed. The hazard warning signal must be able to function even when the propulsion system cannot be started ([UNECE R48 6.6.9, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)).
- **Light switch:** present and valid (OFF, POS, LOW or AUTO); switch frames arrive over LIN or hardwired inputs within the configured timeout (200 ms LIN, illustrative).
- **Rain / light sensor:** available and valid for AUTO mode; invalid sensor data forces the manual switch state fallback (see Fault Flow).
- **Supply voltage:** normal operating range (12 V nominal system; 9 V to 16 V illustrative window for diagnostics enabling). UNECE R48 5.27 sets supply-voltage provisions for devices without electronic light source control gear (12 V systems referenced to 13.5 V with a +3 % ceiling in abnormal conditions) ([R48 5.27.2 and 5.27.3, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)).
- **Lighting drivers:** initialised, diagnostics enabled, no active driver inhibit or overtemperature shutdown; LED drivers reach operational state after power-up (start-up time supplier-specific).
- **Coding and configuration:** valid variant coding for market, body style, lamp hardware (halogen / LED / matrix), trailer support, DRL / position lamp sharing, welcome/goodbye enable and tell-tale set.
- **Vehicle state:** vehicle speed valid for speed-dependent functions (DRL auto re-enable above 15 km/h, cornering-light cut-off, welcome lighting cut-off); automatic high beam additionally requires a valid forward sensor (camera / light sensor) and no active fault.
- **Diagnostic actuator tests:** vehicle stationary (speed = 0 km/h, illustrative), secured diagnostic session, no active drive cycle, to prevent unintended lamp activation.

## Inputs and Outputs

| Direction | Signal / Interface | Source / Destination | Type | Notes |
|---|---|---|---|---|
| In | Light switch position | Steering column switch module (LIN or private) | enum: OFF, POS, LOW, AUTO | Debounce 50 ms (illustrative); invalid or missing = manual fallback |
| In | Turn indicator request | Indicator stalk (LIN or private) | enum: NONE, LEFT, RIGHT | Self-cancelling handled by stalk module; request treated as level or pulse per coding |
| In | High beam / flash-to-pass request | Indicator stalk (LIN or private) | bool per direction | Flash-to-pass may operate with low beam off as intermittent luminous warning |
| In | Rear fog lamp request | Light switch / stalk (LIN or private) | bool | Rising-edge or toggle interpretation per coding |
| In | Hazard warning request | Hazard switch (private or LIN) | bool | Must remain valid in ACC and with propulsion disabled |
| In | Rain / light sensor: ambient illuminance, rain, status | Rain/light sensor (LIN) | uint16 lux, bool rain, enum quality | Validity flag, timeout 500 ms (illustrative); thresholds 1,000 lx and 7,000 lx per R48 Annex 13 |
| In | Power mode (SLEEP, ACC, READY) | Power mode manager / gateway (CAN FD) | enum | 10 ms to 50 ms cycle (illustrative); timeout 200 ms (illustrative) |
| In | Vehicle speed | Gateway / ESP (CAN FD) | uint16 km/h (0.1 km/h resolution illustrative) | Used for DRL > 15 km/h, welcome cut-off, actuator-test inhibit |
| In | Brake request | Brake system / brake switch (CAN FD + private backup) | bool / brake light request | Stop lamps ON only on valid braking-system signal (R48 6.7.7.1) |
| In | Reverse gear engaged, propulsion possible | TCU / VCU / gear switch (CAN FD or private) | bool | Reversing lamp interlock (R48 6.4.7.1) |
| In | Unlock / approach / door / lock events | Access controller or door modules (CAN FD) | bool events | Welcome and goodbye lighting triggers |
| In | Battery terminal voltage | BCM ADC / supply monitor | uint16 mV | Low-voltage detection and load shedding |
| In | Lighting driver fault and status flags (open load, short, single-LED short, overtemperature, limp-home status) | LED drivers / smart FETs (SPI, UART or private fault pins) | bitfield / status registers | Polled or interrupt-driven; SPI/UART timeout 50 ms (illustrative) |
| In | Diagnostic requests (UDS) | Diagnostic tester via gateway (DoCAN / DoIP) | UDS frames | Services 0x19, 0x22, 0x2E, 0x2F, 0x31, 0x14, 0x27, 0x85 |
| Out | Low beam, high beam, front fog lamp commands | LED drivers / relays -> lamps | bool / PWM current setpoint | Front fog optional; failure tell-tale where required |
| Out | DRL, front and rear position, registration plate, side marker commands | LED drivers / smart FETs -> lamps | bool / PWM dimming | Position group switched simultaneously (R48 5.11) |
| Out | Turn indicator left/right, hazard commands | LED drivers / smart FETs -> lamps and trailer module | bool / PWM (90 +/- 30 flashes/min) | Phase-locked left/right per side; trailer repeated |
| Out | Stop lamp and CHMSL commands | LED drivers / smart FETs -> lamps | bool / PWM | All stop lamps ON simultaneously |
| Out | Reversing lamp command | Smart FET / LED driver -> lamp | bool | Only in reverse gear with propulsion possible |
| Out | Rear fog lamp command | Smart FET / LED driver -> lamp | bool | Tell-tale driven while ON |
| Out | Welcome / goodbye exterior courtesy lamp command | LED drivers -> exterior courtesy lamps, position lamps | bool / PWM fade | No flashing, smooth intensity transition (R48 6.24.9.1.2 and 6.24.9.1.3) |
| Out | Tell-tale request frame (position, low beam, high beam, auto high beam active, turn, hazard, rear fog, failure) | Instrument cluster (CAN FD) | bitfield / status frame | Cycle 20 ms to 50 ms (illustrative); consistency with lamp commands |
| Out | DTC status, snapshot and extended data | Internal Dem -> UDS 0x19 / 0x22 | DTC + status byte + records | Status byte per ISO 14229-1 |

## State Machine

```mermaid
stateDiagram-v2
    [*] --> SLEEP

    SLEEP: SLEEP - exterior lamps off, wake armed
    ACC: ACC - position and welcome lamps allowed
    SLEEP --> ACC: Wake on unlock door or ignition
    ACC --> SLEEP: Wake timeout elapsed
    ACC --> READY: Ignition on and propulsion ready
    READY --> ACC: Ignition off, accessory retained
    READY --> SLEEP: Power off after shutdown delay

    state READY {
        [*] --> AUTO_DAY

        SW_OFF: Switch OFF - DRL on while READY
        SW_POS: Switch POS - position lamps on
        SW_LOW: Switch LOW - low beam manual on
        AUTO_DAY: Switch AUTO daylight - DRL on
        AUTO_NIGHT: Switch AUTO darkness - low beam on

        SW_OFF --> SW_POS: Driver selects POS
        SW_OFF --> SW_LOW: Driver selects LOW
        SW_OFF --> AUTO_DAY: Driver selects AUTO
        SW_POS --> SW_OFF: Driver selects OFF
        SW_POS --> SW_LOW: Driver selects LOW
        SW_POS --> AUTO_DAY: Driver selects AUTO
        SW_LOW --> SW_OFF: Driver selects OFF
        SW_LOW --> SW_POS: Driver selects POS
        SW_LOW --> AUTO_DAY: Driver selects AUTO
        AUTO_DAY --> SW_OFF: Driver selects OFF
        AUTO_DAY --> SW_POS: Driver selects POS
        AUTO_DAY --> SW_LOW: Driver selects LOW
        AUTO_DAY --> AUTO_NIGHT: Darkness below 1000 lx debounced
        AUTO_NIGHT --> AUTO_DAY: Bright above 7000 lx for 5 to 300 s
        AUTO_NIGHT --> SW_OFF: Driver selects OFF
        AUTO_NIGHT --> SW_POS: Driver selects POS
        AUTO_NIGHT --> SW_LOW: Driver selects LOW
    }

    READY --> SENSOR_FAULT: Sensor invalid in AUTO
    SENSOR_FAULT: SENSOR_FAULT - manual switch state, DTC set
    SENSOR_FAULT --> READY: Valid sensor and switch action
    READY --> LAMP_FAULT: Open or short circuit debounced
    LAMP_FAULT: LAMP_FAULT - telltale on, limp-home active
    LAMP_FAULT --> READY: Lamp circuit healed and ignition cycle
    READY --> NETWORK_FAULT: LIN or CAN timeout
    NETWORK_FAULT: NETWORK_FAULT - fail-safe low beam, DTC set
    NETWORK_FAULT --> READY: Valid frames restored
    READY --> LOW_VOLTAGE: Supply below 9 V
    LOW_VOLTAGE: LOW_VOLTAGE - shed non-essential loads
    LOW_VOLTAGE --> READY: Supply above 9 V debounced
    LOW_VOLTAGE --> SLEEP: Supply below 6.5 V
```

**States, events and guards.**

| Element | Meaning |
|---|---|
| `SLEEP` | Power mode SLEEP: all exterior lamp outputs and driver supplies OFF; wake sources (unlock, door, ignition, brake, light switch, hazard) armed. Hazard remains a parallel path per R48 6.6.9. |
| `ACC` | Accessory power: position lamps and welcome / goodbye exterior courtesy lamps allowed; driving lamps and DRL inhibited unless READY. |
| `READY` (composite) | Propulsion possible: driving lamps, DRL, adaptive automatic light control and driver tell-tales enabled. |
| `SW_OFF` | Light switch OFF: DRL switches ON automatically while READY in daylight; position lamps via welcome function only. |
| `SW_POS` | Light switch POS: front and rear position lamps, side markers and registration plate lamp ON simultaneously (R48 5.11); DRL off. |
| `SW_LOW` | Light switch LOW: low beam ON by manual selection; manual low beam always possible (R48 6.2.7.6). |
| `AUTO_DAY`, `AUTO_NIGHT` | Light switch AUTO: daylight state runs DRL; darkness state runs low beam and position lamps. |
| `SENSOR_FAULT` | Rain/light sensor invalid, out of range or timed out while AUTO is selected: fall back to manual switch state, set DTC, suppress automatic requests. |
| `LAMP_FAULT` | Debounced open-load, short-circuit or single-LED-short fault: failure tell-tale where required, limp-home or remaining lamps active, DTC stored. |
| `NETWORK_FAULT` | LIN light-switch frame or CAN lighting request timed out: discard stale value, enter fail-safe lamp state, store DTC. |
| `LOW_VOLTAGE` | Supply below 9 V (illustrative): shed non-essential loads; below 6.5 V (illustrative) switch outputs OFF and enter a low-voltage sleep path. |

**Transition guards and timing.** On entry to `READY` the controller restores the last valid switch position; `AUTO_DAY` is drawn as the initial substate for readability. The darkness transition `AUTO_DAY -> AUTO_NIGHT` requires a valid debounced request (1 s illustrative; response <= 2 s below 1,000 lx per R48 Annex 13). The reverse transition `AUTO_NIGHT -> AUTO_DAY` requires illuminance above 7,000 lx for more than 5 s and no more than 300 s (R48 Annex 13). Manual switch selection overrides AUTO in the same processing cycle (50 ms illustrative). Fault-state entry uses the debounce rules in [Diagnostics](#diagnostics); recovery transitions require valid sensor and manual switch action, a healed lamp circuit plus an ignition cycle, three valid frames (illustrative), or supply above 9 V for 500 ms (illustrative).

**Parallel priority paths not shown.** Hazard warning has priority over turn indicators and works in ACC/SLEEP (R48 6.6.9). Rear fog is permitted only with main beam, dipped beam or front fog ON (R48 6.11.7.1). Stop and reversing lamp interlocks are enforced in every power state where their enabling conditions hold.

## Normal Flow

1. **Wake and power-up.** A valid wake event (unlock, door, ignition, brake or light switch) moves the BCM from SLEEP to ACC or READY. Lighting drivers are initialised; the BCM runs a lamp and tell-tale self-test within 2 s (illustrative) and reads variant coding.
2. **Power mode READY, daylight.** With the switch in AUTO or OFF and ambient illuminance above 7,000 lx, the BCM switches the DRL ON automatically because the propulsion system can operate and neither front fog lamps, manually switched headlamps nor Annex 13 automatic low-beam conditions are present (R48 6.19.7.1). Rear position lamps are ON with the DRL unless ambient light is above 7,000 lx (R48 6.19.7.5).
3. **Automatic low beam in darkness.** In AUTO, a debounced sensor request below 1,000 lx moves `AUTO_DAY` to `AUTO_NIGHT`: the low beam switches ON within 300 ms (illustrative target, never exceeding the 2 s R48 Annex 13 ceiling), the low-beam tell-tale is requested, and the DRL transitions to position mode: the DRL function switches OFF and the position lamps carry the lamp function (R48 6.19.7.1(c) and 6.19.7.5).
4. **Manual selection.** Selecting POS switches front and rear position lamps, side markers and the registration plate lamp ON and OFF simultaneously (R48 5.11). Selecting LOW switches the low beam ON regardless of the automatic state (R48 6.2.7.6); selecting AUTO re-engages automatic operation at any time (R48 6.2.7.7).
5. **High beam.** High beam is enabled only while the low beam is active manually or automatic low-beam conditions exist (R48 6.1.7.1). Dip switches all high beams OFF simultaneously (R48 6.2.7.1). Flash-to-pass produces intermittent luminous warnings. Automatic high beam runs only with a valid forward sensor and displays the automatic-active indication for as long as automatic operation is active (R48 6.1.8.1).
6. **Turn indicators.** On a left or right request the BCM flashes all indicators on that side in phase at 90 +/- 30 flashes per minute; light is emitted within 1 s and first extinction occurs within 1.5 s (R48 6.5.9). If a front indicator is within 40 mm of the DRL (not reciprocally incorporated) or reciprocally incorporated with it, the DRL on that side is switched OFF or dimmed to <= 140 cd for the complete indicator ON/OFF cycle (R48 6.19.7.6 and 6.19.7.7).
7. **Hazard.** Pressing the hazard switch flashes all direction indicators in phase and drives the flashing hazard tell-tale, overriding any turn request (R48 6.6.7.1 and 6.6.8).
8. **Stop, reversing and rear fog lamps.** A valid braking-system request switches all stop lamps ON simultaneously (R48 6.7.7.1). Reversing lamps are ON only when reverse gear is engaged and propulsion is possible (R48 6.4.7.1). Rear fog lamps are enabled only while main beam, dipped beam or front fog lamps are ON, are switched OFF independently, and are shown by a tell-tale (R48 6.11.7 and 6.11.8).
9. **Welcome and goodbye lighting.** On an authorised unlock/approach event with the vehicle stationary, or on exit and lock, the BCM fades the exterior courtesy lamps ON or OFF smoothly without flashing (R48 6.24.9.1.2 and 6.24.9.1.3), using only lamps permitted by R48 6.24.9.2 (approved white lamps other than main beam, DRL and reversing lamps, plus rear position, parking, side-marker and end-outline lamps).
10. **Supervision.** Lighting drivers report open-load, short-circuit, single-LED-short and overtemperature status; the BCM debounces faults, stores DTCs with freeze-frame data and requests tell-tales.
11. **Power-down.** READY -> ACC -> SLEEP; exterior outputs switch OFF, drivers enter low-power state, DTC and coding data are retained, wake sources are armed.

## Alternative Flow

- **Automatic light control in the hysteresis band (1,000 lx to 7,000 lx).** State is retained (manufacturer discretion per R48 Annex 13); no toggling for transient shadows, bridges or oncoming headlights. Above 7,000 lx the low beam switches OFF only after more than 5 s and within 300 s. Ambient light >= 1,000 lx may additionally switch low beam ON and OFF based on time of day, location, rain or fog (R48 6.2.7.8).
- **Manual DRL OFF.** The DRL may be switched OFF manually provided it switches ON automatically when vehicle speed exceeds 15 km/h or the vehicle has travelled more than 100 m, and remains ON until deliberately switched OFF again (R48 6.19.7.2). Any automatic low-beam condition also ends the DRL-on state (R48 6.19.7.1).
- **Automatic high beam.** With automatic high beam selected and no oncoming or preceding vehicle inside the detection field (oncoming at least 400 m, preceding at least 100 m, oncoming bicycle at least 75 m per R48 6.1.9.3.1.2) and ambient light below 7,000 lx, high beam switches ON; traffic or illuminance above 7,000 lx switches it OFF (R48 6.1.9.3.5). The driver can always switch high beam ON and OFF manually and deactivate automatic control with a simple immediate action, without sub-menus (R48 6.1.7.3).
- **Trailer connected.** Indicator and hazard flashing are repeated on the trailer (R48 6.5.9 and 6.6.9). Where a trailer is connected with its rear fog lamps ON, the towing vehicle's rear fog lamps may be switched OFF automatically (R48 6.11.7.5).
- **Hazard active with propulsion disabled.** Hazard warning operates in ACC or SLEEP because it must function even when the device that starts the propulsion system makes starting impossible (R48 6.6.9).
- **Substitute or replacement lamp function.** A temporary fail-safe replacement of a rear position lamp is permitted if it is similar in colour, main intensity and position, does not compromise its original safety function, and a dashboard tell-tale indicates the temporary replacement and need for repair (R48 5.24). Dipped-beam or main-beam or front fog lamps may substitute front position lamps on failure if the conditions of R48 5.12.1 are met.
- **Service actuator test.** With the vehicle stationary, the tester can override lamp outputs through UDS 0x2F or run a lamp self-test routine through UDS 0x31. Overrides time out (5 s illustrative) and return control to the BCM on session change or timeout.
- **Variant coding / repair.** After lamp or driver replacement, the BCM re-initialises the driver, verifies lamp current, and clears or heals DTCs once the repair is confirmed. LED drivers support SPI/UART configuration for current, dimming and limp-home pattern.

## Fault Flow

- **Sensor invalid (stuck, out-of-range, timeout, failed status).** While the switch is in AUTO the BCM discards the sensor request, defaults to the manual switch state with a safe low-beam fallback while READY, requests the dipped-beam failure tell-tale where R48 6.2.8.2 applies, stores DTC B1145 (example) and resumes automatic control after a valid signal is debounced.
- **Actuator or lamp failure (open load, short to ground, short to supply, single-LED short).** The lighting driver flags the fault; the BCM debounces it, stores a DTC with freeze-frame data, drives the relevant failure tell-tale and keeps the remaining lamps or the configured substitute function operational (R48 5.12, 5.24, 6.2.8.2). On a short circuit the affected channel is disabled to protect the driver and harness.
- **LED driver communication loss or overtemperature.** LED drivers enter a hardware limp-home/fail-safe mode with a preconfigured lamp pattern when SPI/UART communication with the MCU fails ([NXP ASL3417SHN and ASL2507SHN, R13 and R18](https://www.nxp.com/docs/en/data-sheet/ASL3417SHN.pdf); [ST L9800, R14](https://www.st.com/resource/en/datasheet/l9800.pdf); [ROHM BD18330EFV-M/BD18332EUV-M, R15](https://fscdn.rohm.com/en/products/databook/applinote/ic/power/led_driver/bd18330efv-m_bd18332euv-m_for_design_an-e.pdf)). The BCM stores DTC B1150 (example), requests the failure tell-tale, and resynchronises after communication recovery.
- **Network loss (LIN light switch, LIN sensor, CAN gateway messages).** After the timeout (200 ms LIN, 100 ms CAN, illustrative) stale values are discarded and the fail-safe lamp state is applied: position lamps and low beam ON while READY when the low beam was active or AUTO was selected. Locally wired hazard and switch inputs stay effective. DTC B1140 (example) is stored. If the BCM itself stops transmitting, other ECUs may store U0140 "Lost Communication With Body Control Module" (example). Normal control returns after valid frames for three consecutive cycles (illustrative).
- **Low voltage.** Below 9 V (illustrative) the BCM sheds welcome/goodbye lighting, dimming and non-essential loads while keeping brake, turn indicator, position and required low beam functions alive above 6.5 V (illustrative). Below 6.5 V outputs switch OFF and an undervoltage DTC is stored. Recovery requires supply above 9 V for 500 ms (illustrative). UNECE R48 5.27 defines supply-voltage provisions and exempts devices with electronic light source control gear or only R128 LED light sources from the 5.27.1/5.27.2 limits ([R48 5.27.2 and 5.27.3, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)).
- **Indicator lamp failure.** On failure of one direction-indicator lamp other than a short circuit, the remaining indicators continue flashing, possibly at a different frequency (R48 6.5.9), and the operating tell-tale is extinguished, stops flashing or shows a marked frequency change (R48 6.5.8). A short circuit disables the affected output and sets a DTC.
- **Over-temperature / derating.** Drivers with thermal warning reduce current or shut down the channel; the BCM stores an overtemperature DTC and requests the tell-tale if the lamp function is lost.
- **BCM internal fault.** Watchdog reset or supply brown-out re-initialises the BCM; lamp outputs return to the OFF/default state, drivers fall back to hardware fail-safe patterns, and DTCs are retained in non-volatile memory.

## Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-BODY-EXT-011 | Automatic low beam activation | When the vehicle is in READY and the light switch is in AUTO, the BCM shall switch the low beam ON within 300 ms (illustrative target) after a debounced darkness request from the rain/light sensor, and shall meet UNECE R48 Annex 13: ON within no more than 2 s below 1,000 lx, OFF after ambient light above 7,000 lx persists for more than 5 s and no more than 300 s. | Automatic low beam provides visibility in darkness and tunnels with regulatory response limits. Manual low-beam selection remains available and a failed sensor falls back to manual control, so the automatic convenience function is QM in this draft; the lamp output path carries ASIL B in REQ-BODY-EXT-013. | QM | StR-BODY-EXT-001; UNECE R48 Annex 13, 6.2.7.5 | HIL test, vehicle test (light chamber and tunnel run), light-sensor bench test | SCN-BODY-EXT-011, SCN-BODY-EXT-012 | Draft |
| REQ-BODY-EXT-012 | Manual light switch selection and override | The BCM shall support light switch positions OFF, POS, LOW and AUTO, shall switch the low beam ON whenever LOW is selected regardless of automatic light control, shall allow AUTO to be re-engaged at any time, and shall give manual selection priority over AUTO within one processing cycle (50 ms, illustrative). | UNECE R48 6.2.7.6 requires manual low-beam switch-on to always be possible and 6.2.7.7 requires automatic operation to be engageable at all times; manual override is the primary mitigation for sensor misperformance. | QM | StR-BODY-EXT-001; UNECE R48 6.2.7.6, 6.2.7.7 | HIL test, vehicle test | SCN-BODY-EXT-012, SCN-BODY-EXT-013 | Draft |
| REQ-BODY-EXT-013 | Low beam output control and degradation | The BCM shall drive both low-beam outputs through the lighting drivers whenever the low-beam function is active, and on failure of one lamp, driver channel or supply path shall keep the remaining low beam operational or activate the configured substitute function, request the failure tell-tale where UNECE R48 5.12 or 6.2.8.2 requires it, and store a DTC. | Loss of low beam at night is a high-severity hazard; public vendor practice allocates ASIL B to the low-beam output function and cites two-headlamp redundancy. Draft interim ASIL B pending the item HARA (ISO 26262-3). | B | StR-BODY-EXT-001; UNECE R48 5.12, 6.2.8.2; NXP functional-safety lighting example | HIL fault injection, bench test, vehicle test | SCN-BODY-EXT-012, SCN-BODY-EXT-018 | Draft |
| REQ-BODY-EXT-014 | DRL, position and registration plate lamp control | In READY with the switch in AUTO or OFF, the BCM shall switch the DRL ON automatically unless front fog lamps are ON, headlamps are manually ON, or Annex 13 automatic low-beam conditions exist (UNECE R48 6.19.7.1); it shall switch the DRL OFF when the propulsion system cannot operate (6.19.7.4), switch position lamps, rear position lamps and registration plate lamp ON and OFF simultaneously (5.11), and keep rear position lamps ON with the DRL unless ambient light is above 7,000 lx (6.19.7.5). | Daytime conspicuity and position/marking visibility are regulatory requirements; simultaneous control avoids illegal lamp combinations. | QM | StR-BODY-EXT-002; UNECE R48 5.11, 6.19.7.1, 6.19.7.4, 6.19.7.5 | HIL test, vehicle test, lighting inspection | SCN-BODY-EXT-011, SCN-BODY-EXT-013, SCN-BODY-EXT-014 | Draft |
| REQ-BODY-EXT-015 | DRL interaction with direction indicators and manual DRL off | The BCM shall switch the DRL ON automatically above 15 km/h or after 100 m of travel when the DRL has been switched OFF manually and keep it ON until deliberately switched OFF again (UNECE R48 6.19.7.2); where a front direction indicator is within 40 mm of the DRL and not reciprocally incorporated, the DRL on that side shall be switched OFF or dimmed to no more than 140 cd for the entire indicator ON and OFF cycle (6.19.7.6); where reciprocally incorporated, the DRL function on that side shall be switched OFF during indicator operation (6.19.7.7). | Indicator visibility must not be masked by DRLs, and DRLs must not be left off while driving. | QM | StR-BODY-EXT-002; UNECE R48 6.19.7.2, 6.19.7.6, 6.19.7.7 | HIL test, vehicle test, photometric witness test | SCN-BODY-EXT-014 | Draft |
| REQ-BODY-EXT-016 | Turn indicator flashing and failure detection | On a turn request the BCM shall flash all direction-indicator lamps on the selected side in phase at 90 +/- 30 flashes per minute, emit light within no more than 1 s and first extinguish within no more than 1.5 s of control operation, and on failure of one indicator lamp other than a short circuit shall keep the remaining lamps flashing and cause the operating tell-tale to be extinguished, stop flashing or show a marked frequency change (UNECE R48 6.5.8, 6.5.9); a short-circuit failure shall disable the affected output and set a DTC. | Failure to signal a manoeuvre or a masked indicator failure contributes to collisions; vendor practice allocates ASIL B to the turn indicator function. Draft interim ASIL B pending HARA. | B | StR-BODY-EXT-002; StR-BODY-EXT-003; UNECE R48 6.5.8, 6.5.9 | HIL timing test, bench fault injection, vehicle test | SCN-BODY-EXT-014, SCN-BODY-EXT-018 | Draft |
| REQ-BODY-EXT-017 | Hazard warning signal | When the hazard switch is active the BCM shall flash all direction-indicator lamps in phase at 90 +/- 30 flashes per minute and drive the flashing hazard tell-tale, overriding any turn request (UNECE R48 6.6.7.1, 6.6.8), and shall keep the hazard function operable when the device that starts the propulsion system is in a position that makes propulsion impossible (6.6.9). | Hazard warning is a regulatory safety signal and must remain available independently of propulsion and turn-indicator state. | QM | StR-BODY-EXT-002; StR-BODY-EXT-003; UNECE R48 6.6.7.1, 6.6.8, 6.6.9 | HIL test, vehicle test, key-off functional test | SCN-BODY-EXT-014 | Draft |
| REQ-BODY-EXT-018 | High beam and automatic high beam control | The BCM shall switch the high beam ON only while the low beam is active manually or in automatic mode, switch all high beams OFF simultaneously on dip, provide simple direct manual ON/OFF and auto-off control without sub-menus (UNECE R48 6.1.7.1, 6.1.7.3, 6.2.7.1), and in automatic mode switch the high beam OFF when an oncoming or preceding vehicle is detected in the specified fields or ambient illuminance exceeds 7,000 lx, while displaying the automatic-high-beam indication throughout active automatic operation (6.1.8.1, 6.1.9.3.5, 6.22.7.1.3). | High beam improves visibility but causes glare; automatic control is permitted only with sensor, manual override and indication safeguards. Non-adaptive high beam is managed as QM in public vendor practice; adaptive driving beam belongs to the deep dive. | QM | StR-BODY-EXT-004; UNECE R48 6.1.7.1, 6.1.7.3, 6.1.8.1, 6.1.9.3.5, 6.2.7.1, 6.22.7.1.3 | HIL test, test-track vehicle test with target vehicles, light chamber | SCN-BODY-EXT-015 | Draft |
| REQ-BODY-EXT-019 | Stop lamp control and failure detection | The BCM shall switch all stop lamps ON simultaneously within 100 ms (illustrative) after receiving a valid brake request from the braking system (UNECE R48 6.7.7.1), may leave them OFF when the propulsion system cannot operate (6.7.7.2), and shall detect open-circuit or short-circuit failure of each stop-lamp path and store a DTC. | Stop lamps communicate deceleration; timely simultaneous operation and fault detection support rear-end collision avoidance. Draft interim ASIL A pending HARA. | A | StR-BODY-EXT-002; UNECE R48 6.7.7.1, 6.7.7.2 | HIL test, bench fault injection, vehicle test | SCN-BODY-EXT-016, SCN-BODY-EXT-018 | Draft |
| REQ-BODY-EXT-020 | Reversing lamp interlock | The BCM shall switch the reversing lamp(s) ON only when reverse gear is engaged and the device that starts and stops the propulsion system is in a position that makes propulsion possible, and shall switch them OFF when either condition is no longer satisfied (UNECE R48 6.4.7.1). | Reversing lamps warn pedestrians and other road users; the propulsion interlock prevents unintended white light to the rear. | QM | StR-BODY-EXT-002; UNECE R48 6.4.7.1 | HIL test, vehicle test | SCN-BODY-EXT-016 | Draft |
| REQ-BODY-EXT-021 | Rear fog lamp interlocks and latching | The BCM shall enable the rear fog lamp(s) only while the main beam, dipped beam or front fog lamps are ON, allow the rear fog lamp to be switched OFF independently of any other lamp, keep it OFF after the position lamps are switched OFF until it is deliberately switched ON again, and drive a tell-tale while the rear fog lamp is ON (UNECE R48 6.11.7.1 to 6.11.7.3, 6.11.8); where trailer rear fog lamps are active, the towing vehicle's rear fog lamps may be switched OFF automatically (6.11.7.5). | Rear fog lamps are high-intensity red lamps that cause glare when misused; interlocks and latching are regulatory. | QM | StR-BODY-EXT-002; StR-BODY-EXT-004; UNECE R48 6.11.7.1, 6.11.7.2, 6.11.7.3, 6.11.7.5, 6.11.8 | HIL test, vehicle test, trailer test | SCN-BODY-EXT-016 | Draft |
| REQ-BODY-EXT-022 | Bulb and LED failure detection with tell-tale | The BCM shall detect open-circuit, short-to-ground, short-to-supply and, where supported by the driver, single-LED short faults for each exterior lamp circuit from lighting-driver diagnostics, qualify them with counter-based or time-based debounce, store a DTC with freeze-frame data, and drive the applicable failure tell-tale (for example the dipped-beam failure tell-tale where UNECE R48 6.2.8.2 or AFS 6.22.8.2 requires it). | Lamp failures must be detected and brought to the driver's attention; diagnostics enable repair and prevent repeated false warnings. | QM | StR-BODY-EXT-003; StR-BODY-EXT-005; UNECE R48 6.2.8.2, 6.22.8.2; ST L9800, NXP ASL3417SHN and ROHM BD18330EFV-M documentation | HIL fault injection on each lamp circuit, bench test with faulty LED loads | SCN-BODY-EXT-014, SCN-BODY-EXT-018 | Draft |
| REQ-BODY-EXT-023 | Lighting driver communication loss and limp-home | If SPI or UART communication between the BCM and a lighting driver fails, or the driver reports overtemperature or overload, the driver shall enter its limp-home or fail-safe mode with a preconfigured lamp pattern within 100 ms (illustrative), and the BCM shall store a DTC and request the relevant failure tell-tale; after communication is restored the BCM shall resynchronise lamp outputs to the current lamp request within 200 ms (illustrative). | Production LED drivers provide limp-home or fail-safe operation on MCU communication loss and on overload, preserving essential lighting. Draft interim ASIL A pending HARA. | A | StR-BODY-EXT-005; NXP ASL3417SHN and ASL2507SHN, ST L9800, ROHM BD18330EFV-M | HIL fault injection on SPI/UART, bench overtemperature test | SCN-BODY-EXT-018 | Draft |
| REQ-BODY-EXT-024 | Welcome and goodbye exterior courtesy lighting | On an authorised unlock or approach event with the vehicle stationary, or on driver exit and lock, the BCM may switch the exterior courtesy lamps (welcome and goodbye lighting) ON for a configured duration of up to 30 s (illustrative), with a smooth fade and no flashing (UNECE R48 6.24.9.1.2, 6.24.9.1.3), using only permitted lamps (6.24.9.2), and shall switch the function OFF when vehicle speed exceeds 5 km/h (illustrative) or when the courtesy timer expires. | Courtesy lighting improves safe entry and exit in darkness; permitted lamp functions and the no-flash/smooth-fade rules are regulatory, while timing and speed cut-off are OEM design choices. | QM | StR-BODY-EXT-002; UNECE R48 6.24.9.1, 6.24.9.2; Assumption | HIL test, vehicle test, dark-room inspection | SCN-BODY-EXT-020 | Draft |
| REQ-BODY-EXT-025 | Sleep and wake exterior lighting behaviour | When the vehicle enters SLEEP, the BCM shall switch OFF all exterior lighting outputs and place the lighting drivers in their lowest-power state within 2 s (illustrative) after the last wake request is released, and shall restore lighting control within 200 ms (illustrative) of a valid wake event (ignition, door, unlock, brake or light switch) without losing DTC, coding or learning data. | Exterior lighting dominates quiescent current when left active; fast deterministic wake is needed for welcome and for brake and turn functions. | QM | StR-BODY-EXT-005; Assumption (quiescent-current and wake budget) | HIL low-power measurement, bench wake-latency test, sleep-current test | SCN-BODY-EXT-020 | Draft |
| REQ-BODY-EXT-026 | Low-voltage operation, load shedding and EMC immunity | When supply voltage falls below 9 V (illustrative) the BCM shall shed non-essential exterior lighting loads in priority order (welcome and goodbye lighting first, then DRL and dimming), keep brake, turn indicator, position and required low beam functions operational while supply remains above 6.5 V (illustrative), switch outputs OFF and store an undervoltage DTC below 6.5 V (illustrative), restore normal operation only after supply exceeds 9 V for 500 ms (illustrative), and produce no unintended lamp activation during EMC immunity testing to the OEM test plan. | Cranking and weak-battery transients must not remove safety-critical light signals; EMC immunity prevents phantom light output. | QM | StR-BODY-PWR-002; StR-BODY-EXT-005; UNECE R48 5.27 | HIL voltage ramp and brown-out test, EMC chamber test, bench test | SCN-BODY-EXT-017 | Draft |
| REQ-BODY-EXT-027 | Network-loss fail-safe lighting state | If a LIN light-switch frame or a CAN lighting request (power mode, brake, reverse gear, vehicle speed or lamp request) is not received within its configured timeout (200 ms for LIN and 100 ms for CAN, illustrative), the BCM shall discard the stale value, adopt the configured fail-safe lamp state (position lamps and low beam ON while READY when the low beam was active or AUTO was selected; hazard and locally wired switches unaffected), store a DTC, and resume normal control only after valid messages are received for three consecutive cycles (illustrative). | Stale or missing requests must not leave the vehicle without required lighting or cause random lamp states; timeouts and fail-safe states bound the exposure. | QM | StR-BODY-EXT-005; Assumption (fail-safe lamp state) | HIL network fault injection (LIN and CAN), vehicle test | SCN-BODY-EXT-019 | Draft |
| REQ-BODY-EXT-028 | Diagnostic services and DTC healing | The BCM shall expose exterior lighting DTCs and status bytes through UDS service 0x19, freeze-frame and identification data through 0x22, output override through 0x2F and lamp self-test routines through 0x31, shall accept configuration writes through 0x2E only in a secured session, and shall heal confirmed DTCs after the configured number of fault-free operation cycles (40 cycles, illustrative) following AUTOSAR Dem healing rules. | Serviceability, actuator testing and repair verification depend on standard UDS access and deterministic debounce/healing behaviour. | QM | StR-BODY-EXT-005; ISO 14229-1; AUTOSAR SWS Diagnostic Event Manager | Diagnostic conformance test, HIL diagnostic test, fault-injection healing test | SCN-BODY-EXT-018, SCN-BODY-EXT-020 | Draft |
| REQ-BODY-EXT-029 | Security of lighting commands and configuration | The BCM shall accept exterior lighting commands only from authorised senders and message identifiers, reject out-of-range, unauthorised or replayed lighting requests and diagnostic writes without the required security access, enforce a timeout on remote welcome and goodbye requests, and record security events for rejected requests in line with ISO/SAE 21434. | Spoofed lighting commands could extinguish low beam at night, dazzle other road users with high beam, or enable lamps remotely. Draft QM for functional safety; cybersecurity process applies. | QM | StR-BODY-EXT-005; ISO/SAE 21434; ISO 14229-1 | Penetration test, HIL fuzzing of CAN and LIN frames, diagnostic security-access test | SCN-BODY-EXT-019 | Draft |
| REQ-BODY-EXT-030 | Tell-tale consistency and lamp self-test | The BCM shall request instrument-cluster tell-tales that match the actual lamp commands: non-flashing position tell-tale when position lamps are ON and DRL is not active (UNECE R48 6.9.8), main-beam tell-tale while high beam is ON (6.1.8), automatic-high-beam-active indication while automatic main-beam control is active (6.1.8.1), flashing operating tell-tale for direction indicators (6.5.8), flashing hazard tell-tale (6.6.8), rear fog tell-tale (6.11.8) and any mandated failure tell-tale (6.2.8.2, 6.22.8.2); it shall run a tell-tale and lamp self-test at power-up within 2 s (illustrative). | Drivers rely on tell-tales to know which functions are active or failed; inconsistency undermines regulatory compliance and fault diagnosis. | QM | StR-BODY-EXT-003; UNECE R48 6.1.8, 6.1.8.1, 6.2.8.2, 6.5.8, 6.6.8, 6.9.8, 6.11.8, 6.22.8.2 | HIL test, bench test, vehicle visual inspection | SCN-BODY-EXT-012, SCN-BODY-EXT-013, SCN-BODY-EXT-020 | Draft |

**Requirement notes.** ASIL values are draft interim allocations for an item-level HARA per ISO 26262-3; public vendor practice allocates ASIL B to low-beam and turn-indicator output functions, QM to high beam without adaptive function, and ASIL A/B to adaptive high beam ([NXP functional-safety presentation, R11](https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/connects/355/1/AMF-AUT-T3826%20Functional%20Safety%20in%20Automotive%20Lighting%20Systems%20and%20Implications%20on%20IC%20Development.pdf)). Requirement types covered: functional (011-021, 024, 030), performance/timing (011, 016, 019, 025), safety (013, 016, 019, 023), diagnostics (022, 023, 028), security (029), interface/network (027), configuration (028), low-voltage and EMC (026).

## Scenarios

#### SCN-BODY-EXT-011 - Darkness threshold crossing and hysteresis at tunnel exit and dawn

- **Scenario ID**: SCN-BODY-EXT-011
- **Title**: Darkness threshold crossing and hysteresis at tunnel exit and dawn
- **Preconditions**: Vehicle in READY, light switch AUTO, low beam ON after tunnel entry, ambient light rising through the 1,000 lx to 7,000 lx band.
- **Trigger**: Ambient light crosses below 1,000 lx at tunnel entry, then rises above 7,000 lx at tunnel exit; later it fluctuates around 5,000 lx.
- **Given**: Vehicle in READY with the light switch in AUTO and the DRL active in daylight.
- **When**: Ambient light falls below 1,000 lx and later stays above 7,000 lx.
- **Then**: At tunnel entry the low beam switches ON within 300 ms (illustrative; no more than 2 s per UNECE R48 Annex 13); at exit the low beam remains ON for more than 5 s and switches OFF after no more than 300 s (UNECE R48 Annex 13), the DRL returns, and excursions within the 1,000 lx to 7,000 lx band do not cause repeated toggling.
- **Expected Behaviour**: Hysteresis and debounce prevent nuisance switching at the 1,000 lx and 7,000 lx thresholds; state in the 1,000 lx to 7,000 lx discretionary band is retained per manufacturer strategy.
- **Fault Injection**: Rapid illuminance fluctuation around the 1,000 lx and 7,000 lx thresholds.
- **Recovery**: Debounced threshold evaluation keeps the current state; no DTC.
- **Linked Requirements**: REQ-BODY-EXT-011, REQ-BODY-EXT-014

#### SCN-BODY-EXT-012 - Low beam activation with automatic light control

- **Scenario ID**: SCN-BODY-EXT-012
- **Title**: Low beam activation with automatic light control
- **Preconditions**: Vehicle in READY, light switch in AUTO, ambient light below the darkness threshold (below 1,000 lx per UNECE R48 Annex 13), DRL active before the event.
- **Trigger**: Rain and light sensor reports darkness.
- **Given**: Vehicle in READY with the light switch in AUTO and ambient light below the darkness threshold.
- **When**: The rain and light sensor reports a valid darkness request for the configured debounce period (1 s, illustrative).
- **Then**: Low beam is ON within 300 ms (illustrative target; regulatory ceiling 2 s per UNECE R48 Annex 13), the low-beam tell-tale is ON, and the DRL transitions to position mode (DRL function OFF, position lamps ON).
- **Expected Behaviour**: Low beam on within 300 ms (illustrative), tell-tale on, DRL transitions to position mode.
- **Fault Injection**: Light sensor invalid value (out-of-range lux or failed sensor status).
- **Recovery**: Default to manual switch state (AUTO falls back to switch-based behaviour with safe low beam ON while READY), set DTC B1145 (example), and resume automatic control after a valid signal is debounced.
- **Linked Requirements**: REQ-BODY-EXT-011, REQ-BODY-EXT-012, REQ-BODY-EXT-013, REQ-BODY-EXT-030

#### SCN-BODY-EXT-013 - Manual light switch sequence and tell-tales

- **Scenario ID**: SCN-BODY-EXT-013
- **Title**: Manual light switch sequence and tell-tales
- **Preconditions**: Vehicle in READY in daylight above 7,000 lx; light switch in OFF; DRL ON automatically; no faults stored.
- **Trigger**: Driver moves the light switch from OFF to POS, then to LOW, then back to OFF.
- **Given**: Vehicle in READY in daylight with the light switch in OFF and the DRL active.
- **When**: The driver selects POS, then LOW, then OFF.
- **Then**: In POS the front and rear position lamps, side markers and registration plate lamp are ON together, the DRL and low beam are OFF, and the non-flashing position tell-tale is ON; in LOW the low beam is ON; in OFF the low beam and position lamps are OFF and the DRL is ON again.
- **Expected Behaviour**: Lamp outputs and tell-tales follow the switch position within one processing cycle (50 ms, illustrative).
- **Fault Injection**: None.
- **Recovery**: Not applicable.
- **Linked Requirements**: REQ-BODY-EXT-012, REQ-BODY-EXT-014, REQ-BODY-EXT-030

#### SCN-BODY-EXT-014 - DRL, turn indicator and hazard interaction with indicator failure

- **Scenario ID**: SCN-BODY-EXT-014
- **Title**: DRL, turn indicator and hazard interaction with indicator failure
- **Preconditions**: Vehicle in READY in daylight, light switch AUTO or OFF with DRL active, no turn or hazard request.
- **Trigger**: Driver selects the left turn indicator, then the hazard switch; the left front indicator lamp fails open circuit during the second turn cycle.
- **Given**: Vehicle in READY in daylight with DRL ON and the left front indicator lamp within 40 mm of the left DRL or reciprocally incorporated with it.
- **When**: The driver selects the left turn indicator.
- **Then**: All left indicators flash in phase at 90 +/- 30 flashes per minute with light within 1 s and first extinction within 1.5 s; the left DRL is OFF or dimmed to <= 140 cd for the complete indicator ON/OFF cycle; the turn tell-tale flashes; when the hazard switch is pressed, all indicators flash in phase and the flashing hazard tell-tale is ON.
- **Expected Behaviour**: Indicator and hazard timing and DRL masking meet UNECE R48 6.5.8, 6.5.9, 6.6.7.1, 6.6.8, 6.19.7.6 and 6.19.7.7.
- **Fault Injection**: Left front indicator lamp open circuit.
- **Recovery**: Remaining indicators continue flashing, the tell-tale shows a marked change of frequency or extinguishes, DTC B1120 (example) is stored; repair restores normal flashing and the DTC heals after fault-free cycles.
- **Linked Requirements**: REQ-BODY-EXT-014, REQ-BODY-EXT-015, REQ-BODY-EXT-016, REQ-BODY-EXT-017, REQ-BODY-EXT-022

#### SCN-BODY-EXT-015 - High beam and automatic high beam glare avoidance

- **Scenario ID**: SCN-BODY-EXT-015
- **Title**: High beam and automatic high beam glare avoidance
- **Preconditions**: Vehicle in READY at night, low beam active (manual LOW or AUTO darkness), automatic high beam selected, clear road with no traffic.
- **Trigger**: High beam activates automatically; an oncoming vehicle then enters the detection field; later the driver pulls the dip lever.
- **Given**: Vehicle in READY with low beam active and automatic high beam control engaged.
- **When**: No oncoming or preceding vehicle is detected and ambient light is below 7,000 lx.
- **Then**: High beam is ON and the automatic-high-beam-active indication is displayed; when an oncoming vehicle is detected within the sensor field (oncoming up to at least 400 m per R48 6.1.9.3.1.2) high beam switches OFF; manual dip switches all high beams OFF immediately and manual operation cannot be blocked by sub-menus; high beam cannot be ON when low beam is OFF.
- **Expected Behaviour**: High beam and automatic high beam follow UNECE R48 6.1.7.1, 6.1.7.3, 6.1.8.1, 6.1.9.3.5 and 6.2.7.1.
- **Fault Injection**: Ambient light rises above 7,000 lx while automatic high beam is active.
- **Recovery**: Automatic high beam switches OFF; manual high beam remains available.
- **Linked Requirements**: REQ-BODY-EXT-018

#### SCN-BODY-EXT-016 - Brake, reverse and rear fog lamp interlocks

- **Scenario ID**: SCN-BODY-EXT-016
- **Title**: Brake, reverse and rear fog lamp interlocks
- **Preconditions**: Vehicle in READY with low beam ON, reverse gear not engaged, rear fog lamp OFF, trailer not connected.
- **Trigger**: Driver presses the brake pedal, selects reverse, switches the rear fog lamp ON and back OFF; position lamps are later switched OFF and rear fog is requested again.
- **Given**: Vehicle in READY with low beam ON and rear fog lamp OFF.
- **When**: The brake pedal is pressed, reverse gear is engaged, and the rear fog lamp switch is operated.
- **Then**: All stop lamps switch ON simultaneously within 100 ms (illustrative) of the brake request; the reversing lamp is ON only while reverse gear is engaged and propulsion is possible; the rear fog lamp switches ON only because low beam is ON and its tell-tale is ON; after position lamps are switched OFF the rear fog lamp is OFF and does not relight until deliberately requested again.
- **Expected Behaviour**: Stop, reversing and rear fog lamp behaviour follows UNECE R48 6.7.7.1, 6.4.7.1 and 6.11.7.1 to 6.11.8.
- **Fault Injection**: Right stop lamp output open circuit.
- **Recovery**: Remaining stop lamps stay operative, DTC B1125 (example) is stored and failure indication follows the OEM strategy; repair and healing restore normal operation.
- **Linked Requirements**: REQ-BODY-EXT-019, REQ-BODY-EXT-020, REQ-BODY-EXT-021

#### SCN-BODY-EXT-017 - Low-voltage brown-out and load shedding

- **Scenario ID**: SCN-BODY-EXT-017
- **Title**: Low-voltage brown-out and load shedding
- **Preconditions**: Vehicle in READY at night, low beam ON, position lamps ON, welcome lighting inactive, battery voltage 13.5 V nominal (illustrative).
- **Trigger**: Supply voltage ramps down to 8 V for 2 s, then to 6 V for 1 s, and recovers to 12 V.
- **Given**: Vehicle in READY with low beam and position lamps ON and normal battery voltage.
- **When**: Supply voltage falls below 9 V (illustrative) and later below 6.5 V (illustrative).
- **Then**: Below 9 V non-essential loads (welcome and goodbye lighting, dimming) are shed while brake, turn indicator, position and required low beam functions remain operational; below 6.5 V outputs switch OFF and an undervoltage DTC is stored; after recovery above 9 V for 500 ms (illustrative) normal lighting resumes without unintended flashes.
- **Expected Behaviour**: Load-shedding priority protects safety-relevant light signals; thresholds are engineering assumptions aligned with UNECE R48 5.27 supply-voltage provisions.
- **Fault Injection**: Supply voltage ramp 13.5 V -> 8 V -> 6 V -> 12 V.
- **Recovery**: Debounced voltage recovery restores normal operation; the DTC remains until healing or clearing.
- **Linked Requirements**: REQ-BODY-EXT-026

#### SCN-BODY-EXT-018 - LED driver fault detection and limp-home

- **Scenario ID**: SCN-BODY-EXT-018
- **Title**: LED driver fault detection and limp-home
- **Preconditions**: Vehicle in READY at night, low beam ON, SPI or UART communication between BCM and front lighting driver active, LED driver diagnostics enabled.
- **Trigger**: The low-beam LED string develops an open circuit and, in a second run, the driver stops responding on SPI/UART and reports overtemperature.
- **Given**: Vehicle in READY at night with low beam ON and healthy lighting-driver communication.
- **When**: The low-beam LED driver reports an open-load or single-LED-short fault that persists beyond the debounce threshold.
- **Then**: The BCM stores a confirmed DTC with freeze-frame data (B1105, example), drives the dipped-beam failure tell-tale where UNECE R48 6.2.8.2 applies, and keeps the remaining low beam or substitute function ON; when the driver loses communication or overheats it enters limp-home mode with the preconfigured lamp pattern within 100 ms (illustrative) while the BCM sets DTC B1150 (example) and re-commands the lamp state within 200 ms (illustrative) of communication recovery.
- **Expected Behaviour**: Lamp failures and driver faults are detected, indicated and degraded without losing all low beam.
- **Fault Injection**: LED open circuit; SPI/UART communication loss; driver overtemperature.
- **Recovery**: After repair and an ignition cycle the BCM re-initialises the driver, verifies lamp current, and heals the DTC after 40 fault-free operation cycles (illustrative) following AUTOSAR Dem healing rules.
- **Linked Requirements**: REQ-BODY-EXT-013, REQ-BODY-EXT-016, REQ-BODY-EXT-019, REQ-BODY-EXT-022, REQ-BODY-EXT-023, REQ-BODY-EXT-028

#### SCN-BODY-EXT-019 - LIN and CAN network loss with fail-safe lighting

- **Scenario ID**: SCN-BODY-EXT-019
- **Title**: LIN and CAN network loss with fail-safe lighting
- **Preconditions**: Vehicle in READY at night, light switch AUTO, low beam ON, LIN light-switch and CAN gateway messages valid.
- **Trigger**: LIN frames from the light-switch module stop for 1 s; a spoofed CAN frame requests low beam OFF; then communication is restored.
- **Given**: Vehicle in READY at night with low beam ON under AUTO control.
- **When**: The BCM stops receiving valid LIN light-switch frames beyond the timeout (200 ms, illustrative) while a CAN request from an unauthorised identifier tries to switch the low beam OFF.
- **Then**: Stale switch data is discarded, position lamps and low beam stay ON in the fail-safe state, the unauthorised CAN request is rejected and logged, DTC B1140 (example) is stored, and the instrument cluster may log U0140 "Lost Communication With Body Control Module" only if the BCM itself stops transmitting; when valid LIN frames resume for three cycles (illustrative) normal switch control returns.
- **Expected Behaviour**: Loss of switch or gateway communication does not extinguish required lighting, and unauthorised commands cannot change lamp state.
- **Fault Injection**: LIN timeout; spoofed CAN frame; BCM transmission stopped in a second variant.
- **Recovery**: Automatic return to normal control after valid frames are debounced; the DTC heals after fault-free cycles.
- **Linked Requirements**: REQ-BODY-EXT-027, REQ-BODY-EXT-029

#### SCN-BODY-EXT-020 - Sleep, wake, welcome and goodbye lighting with DTC healing

- **Scenario ID**: SCN-BODY-EXT-020
- **Title**: Sleep, wake, welcome and goodbye lighting with DTC healing
- **Preconditions**: Vehicle in READY in daylight, welcome and goodbye lighting enabled in coding, battery voltage normal, one stored confirmed DTC (B1110, example, DRL circuit) awaiting healing.
- **Trigger**: Driver locks and leaves the vehicle; the vehicle enters SLEEP; the driver later unlocks the vehicle with the key fob and approaches.
- **Given**: Vehicle parked with ignition OFF and the driver approaching after a lock cycle.
- **When**: The vehicle is unlocked and the driver approaches, and later locks and walks away.
- **Then**: On unlock and approach the exterior courtesy lamps (welcome) fade ON without flashing and remain ON for up to 30 s (illustrative); on lock and exit the goodbye lighting fades ON then OFF; in SLEEP all exterior outputs and driver supplies are OFF within 2 s (illustrative); on the next valid wake event lighting control is available within 200 ms (illustrative); after 40 fault-free operation cycles (illustrative) the stored DRL DTC is healed and no longer reported as confirmed; UDS 0x19 and 0x22 report the current status and freeze-frame.
- **Expected Behaviour**: Sleep/wake, welcome/goodbye lighting and diagnostic healing work together without quiescent-current or availability problems.
- **Fault Injection**: Welcome lighting requested while supply voltage is below 9 V; wake event occurs while a lighting driver reports a fault.
- **Recovery**: Welcome lighting is suppressed under low voltage, the driver fault DTC is stored instead of healed, and normal welcome lighting resumes after voltage and circuit recovery.
- **Linked Requirements**: REQ-BODY-EXT-024, REQ-BODY-EXT-025, REQ-BODY-EXT-028, REQ-BODY-EXT-030

## Diagnostics

### Example DTCs (SAE J2012 format, illustrative)

SAE J2012 defines the 5-character diagnostic trouble code: the first character identifies the system (P powertrain, C chassis, B body, U network), the second character distinguishes ISO/SAE-defined codes (0) from manufacturer-defined codes (1), and the remaining characters identify the subsystem and fault ([SAE J2012, R8](https://www.sae.org/standards/content/j2012_202208/)). **Every DTC number in the table is an illustrative example**, not an OEM diagnostic specification: `B1xxx` lies in the manufacturer-controlled body range, and `U0140` is an ISO/SAE-defined network code shown only as a lost-communication example.

| DTC (example) | Code space | Example description | Detection / monitor | Debounce (illustrative) | Tell-tale / reaction | Healing (illustrative) |
|---|---|---|---|---|---|---|
| B1105 | B1xxx, manufacturer body | Low beam lamp control circuit open or short | LED driver open-load / short flag, current feedback | 3 samples or 500 ms | Dipped-beam failure tell-tale where R48 6.2.8.2 applies; limp-home | 40 fault-free cycles |
| B1106 | B1xxx, manufacturer body | High beam lamp control circuit | Driver open-load / short flag | 3 samples or 500 ms | Failure tell-tale per OEM strategy | 40 fault-free cycles |
| B1110 | B1xxx, manufacturer body | DRL circuit open or short | Driver open-load / short flag | 3 samples or 500 ms | DRL failure tell-tale if required by component regulation | 40 fault-free cycles |
| B1115 | B1xxx, manufacturer body | Position lamp circuit open or short | Driver open-load / short flag | 3 samples or 500 ms | Position tell-tale off or failure tell-tale; substitute lamp per R48 5.12 and 5.24 | 40 fault-free cycles |
| B1120 | B1xxx, manufacturer body | Turn indicator lamp circuit open or short | Driver flag plus flashing-current plausibility | 2 flash cycles | Turn tell-tale extinguished, non-flashing or changed frequency (R48 6.5.8) | 40 fault-free cycles |
| B1125 | B1xxx, manufacturer body | Stop lamp circuit open or short | Driver open-load / short flag | 3 samples or 200 ms | Stop lamp failure indication per OEM strategy | 40 fault-free cycles |
| B1130 | B1xxx, manufacturer body | Reversing lamp circuit open or short | Driver open-load / short flag | 3 samples or 500 ms | None mandatory; service indication | 40 fault-free cycles |
| B1135 | B1xxx, manufacturer body | Rear fog lamp circuit open or short | Driver open-load / short flag | 3 samples or 500 ms | Rear fog failure tell-tale per OEM strategy | 40 fault-free cycles |
| B1140 | B1xxx, manufacturer body | LIN light-switch module no communication | LIN frame timeout (200 ms, illustrative) | 3 missed frames | Fail-safe low beam and position lamps while READY | 40 fault-free cycles |
| B1145 | B1xxx, manufacturer body | Rain/light sensor signal invalid or not plausible | Range check, status flag, LIN timeout | 3 samples or 1 s | Default to manual switch state; no automatic light control | 40 fault-free cycles |
| B1150 | B1xxx, manufacturer body | Lighting driver overtemperature or communication fault | SPI/UART timeout or CRC, driver overtemperature flag | 3 samples or 100 ms | Driver limp-home pattern, failure tell-tale, DTC | 40 fault-free cycles |
| U0140 | U0xxx, ISO/SAE network | Lost Communication With Body Control Module | Recorded by other ECUs when BCM frames time out | Receiver timeout (100 ms, illustrative) | Observed only when the BCM itself stops transmitting; BCM records its internal fault | 40 fault-free cycles |

### UDS services (ISO 14229-1)

| Service | Name | Use in exterior lighting |
|---|---|---|
| 0x19 | ReadDTCInformation | Read DTC count and list by status mask (subfunctions 0x01, 0x02), snapshot record (0x04), extended data (0x06) and supported DTCs (0x0A). |
| 0x22 | ReadDataByIdentifier | Read freeze-frame data (battery voltage, ambient lux, lamp command, driver temperature, odometer), lamp status and variant coding. |
| 0x2E | WriteDataByIdentifier | Write variant coding (market, lamp hardware, DRL/position sharing, welcome/goodbye enable, trailer support); requires security access. |
| 0x2F | InputOutputControlByIdentifier | Override lamp outputs for service test (returnControlToECU 0x00, resetToDefault 0x01, freezeCurrentState 0x02, shortTermAdjustment 0x03); vehicle stationary, time-limited (5 s illustrative). |
| 0x31 | RoutineControl | Start / stop / request results (0x01, 0x02, 0x03) for lamp actuator self-test, LED driver re-initialisation and photometric check routines. |
| 0x14, 0x27, 0x85 | ClearDiagnosticInformation, SecurityAccess, ControlDTCSetting | Clear after repair, unlock protected writes and output overrides, disable DTC setting during certain test steps. |

UDS is defined by ISO 14229 and is commonly carried over CAN using ISO 15765 DoCAN ([Unified Diagnostic Services overview, R7b](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services)); the application-layer service behaviour and DTC status byte bits follow ISO 14229-1 ([ISO 14229-1:2020, R7](https://www.iso.org/standard/72440.html)).

### Debounce, confirmation, healing and enabling conditions

- **Debounce.** Fault qualification uses counter-based or time-based debounce as provided by the AUTOSAR Diagnostic Event Manager (Dem), which supports an internal debounce counter per event or a time-based algorithm ([AUTOSAR SWS Diagnostic Event Manager R22-11, 7.7.3.1 and 7.7.3.2, R10](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf)). Failing samples increment or decrement the counter; the event becomes failed only when the configured threshold is reached.
- **DTC status.** Status bits (testFailed, testFailedThisOperationCycle, pendingDTC, confirmedDTC, testNotCompletedSinceLastClear, testFailedSinceLastClear, testNotCompletedThisOperationCycle, warningIndicatorRequested) follow ISO 14229-1 and are managed by Dem ([R7](https://www.iso.org/standard/72440.html), [R10](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf)).
- **Healing.** Dem processes healing only on passed events using the current operation cycle; warning indicators are deactivated after the configured healing cycles ([AUTOSAR SWS Dem 7.7.9, R10](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf)). Healing cycle count (40, illustrative), aging counter and confirmation threshold are variant-coding parameters.
- **Freeze-frame / extended data.** Stored at fault confirmation: battery voltage, ambient illuminance, lamp command, driver status/temperature, light switch position, odometer, operation cycle counter (illustrative data set; final definition in the OEM diagnostic specification).
- **Enabling conditions.** Diagnostic monitoring is enabled within the supply window (9 V to 16 V, illustrative), after driver initialisation and outside actuator override. Open-load detection is possible in the OFF state and short-circuit detection in the ON state on smart low-side drivers ([ST L9800, R14](https://www.st.com/resource/en/datasheet/l9800.pdf)).
- **LED-specific diagnostics.** LED drivers report open-load, short-to-ground, short-to-supply and single-LED-short faults and expose status over SPI or UART ([NXP ASL3417SHN, R13](https://www.nxp.com/docs/en/data-sheet/ASL3417SHN.pdf); [NXP multi-channel LED drivers, R12](https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/connects/239/1/AMF-AUT-T2808.pdf); [ROHM BD18330EFV-M, R15](https://fscdn.rohm.com/en/products/databook/applinote/ic/power/led_driver/bd18330efv-m_bd18332euv-m_for_design_an-e.pdf); [Infineon LITIX Basic+, R16](https://www.infineon.com/cms/en/product/power/lighting-ics/litix-automotive-led-driver-ic/); [Nexperia NEX13120, R17](http://efficiencywins.nexperia.com/efficient-products/empowering-intelligent-automotive-lighting-with-led-drivers)). Single-LED short detection allows a failed segment bypass while the rest of the lamp stays lit.

## Safety and Security

### Safety

- **Functional safety process.** Exterior lighting is developed under ISO 26262 "Road vehicles - Functional safety" ([ISO 26262 series, R5](https://www.iso.org/standard/68383.html)); ASIL is assigned to functions, not to ICs, through the item-level hazard analysis and risk assessment (HARA) of ISO 26262-3, with ASIL D the highest and ASIL A the lowest integrity level ([ISO 26262 overview, R5b](https://en.wikipedia.org/wiki/ISO_26262)).
- **Vendor reality check for ASIL.** A public NXP functional-safety presentation shows industry ASIL allocations on lighting functions: low beam (with or without matrix) ASIL B, turn indicator ASIL B, high beam without ADB QM, high beam with ADB ASIL A/B. Its HARA example rates "light not available during night driving" as S3 (possibly fatal), exposure E2 (night-time only) and controllability C2 (more than 90 % of drivers able to control the situation, redundancy of two headlamps), and lists assumed safety goals for an LED driving module: avoid wrong light intensity when the function is ON, avoid light output when the function is OFF, allow fast availability, and detect a failed turn indicator ([NXP, R11](https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/connects/355/1/AMF-AUT-T3826%20Functional%20Safety%20in%20Automotive%20Lighting%20Systems%20and%20Implications%20on%20IC%20Development.pdf)). This handbook uses those values as draft interim allocations only; formal HARA confirms them.
- **Hazardous events considered.** Loss of low beam in darkness (visibility hazard); unintended extinguish of turn, brake or position lamps (collision risk); uncontrolled high beam or rear fog lamp (glare); unintended lamp activation when the function is OFF; failed hazard warning; loss of all lighting after a single ECU or driver fault. Severity ranges from light (glare discomfort) to fatal (night-time loss of low beam); exposure is limited by night-time, tunnel and manoeuvre frequency; controllability benefits from two headlamps, tell-tales, DTCs and manual override.
- **Safe states and degradation.** Safe state for low beam is "low beam ON while required or a remaining/substitute lamp ON" rather than "all lamps OFF"; for turn indicators it is "remaining lamps flashing and driver informed via tell-tale"; for any function it is "no unintended light output" when the function is OFF (glare avoidance). LED driver limp-home/fail-safe modes and BCM fail-safe lamp states provide the degraded path.
- **Regulatory safety mechanisms.** Tell-tales are mandatory for main beam, direction indicators, hazard and rear fog lamps, and a failure tell-tale is mandatory for dipped beam in the cases of R48 6.2.8.2 and for AFS in R48 6.22.8.2; automatic high beam must show an active indication (R48 6.1.8.1). Manual low-beam switch-on must always be possible (R48 6.2.7.6) and manual high-beam OFF / auto-off must be simple and immediate without sub-menus (R48 6.1.7.3).
- **SOTIF (ISO 21448) considerations.** Sensor-based automatic light control and automatic high beam can misdetect fog, spray, low sun, dirty windshields or tunnels. R48 allows automatic low beam at >= 1,000 lx to follow other factors such as rain, fog, time or location (6.2.7.8); manual override (6.2.7.6, 6.2.7.7, 6.1.7.3) and the automatic-active tell-tale are the primary mitigations. Rain, tunnel and low-sun scenarios belong in the validation plan.
- **EMC and electrical stress.** Immunity tests to the OEM plan (conducted and radiated disturbances, supply transients) must show no unintended lamp activation; UNECE R48 5.27 limits terminal voltage for devices without electronic light source control gear or LED-only sources ([R48 5.27.2 and 5.27.3, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)).

### Security

- **Cybersecurity engineering.** The lighting function is developed under ISO/SAE 21434 "Road vehicles - Cybersecurity engineering" ([ISO/SAE 21434:2021, R6](https://www.iso.org/standard/70918.html)); threats are analysed with the item's TARA and assigned security goals and controls.
- **Threats.** Spoofed CAN/LIN frames switching low beam or position lamps OFF (visibility hazard), forcing high beam or rear fog lamp ON (glare), replaying remote welcome/goodbye requests (battery drain, unwanted attention), unauthorised 0x2E coding writes (wrong-market lamp behaviour or lamp inhibit), unauthorised 0x2F/0x31 actuator tests (lamps forced ON/OFF in traffic), and diagnostic DoS via bus flooding.
- **Controls.** Accept lighting commands only from expected message identifiers and authorised senders (gateway filtering; AUTOSAR SecOC or equivalent authenticity where deployed); range, plausibility and state checks (speed = 0 for welcome and actuator tests; propulsion status for reversing lamps); timeouts and replay windows for remote welcome requests; diagnostic security access (0x27) before 0x2E, 0x2F and 0x31 in extended session; logging of rejected requests and security events; signed software updates and coding per UNECE R156/OEM update process.
- **Residual risk.** Legacy CAN/LIN lighting frames are typically unauthenticated; bus-access attackers can spoof them unless SecOC or gateway-level intrusion detection is deployed. This is recorded as an open question.

## Failure Modes and Degradation

| Failure mode | Effect | Detection | Safe reaction / degradation |
|---|---|---|---|
| Rain/light sensor invalid, stuck or timed out | Auto lighting wrong: low beam late or missing in darkness, or staying ON | Range check, status flag, LIN timeout, plausibility against time/other sensors | Default to manual switch state; safe low beam ON while READY if AUTO selected; DTC B1145; tell-tale where required; resume auto after valid debounce |
| Single low-beam LED string or lamp open circuit | One headlamp dark | LED driver open-load / current feedback | Remaining low beam stays ON or substitute function activates (R48 5.12); dipped-beam failure tell-tale where R48 6.2.8.2 applies; DTC B1105 |
| Low-beam channel short to ground or supply | Lamp stuck ON, fuse stress or driver overheating | Driver short-circuit flag, overcurrent | Disable affected channel; DTC B1105; failure tell-tale; keep the other headlamp; retry only after ignition cycle |
| LED driver SPI/UART loss or overtemperature | Lamp channel may be uncontrolled, derated or off | SPI/UART timeout or CRC, thermal warning, driver fault flag | Driver enters hardware limp-home pattern (NXP ASL3417SHN, ST L9800, ROHM BD18330EFV-M); BCM stores DTC B1150, requests tell-tale, resynchronises on recovery |
| DRL or position lamp failure | Reduced conspicuity; possible tell-tale gap | Driver open-load / short flag | Position lamps may substitute for DRL where R48 5.12.1 conditions are met; failure tell-tale per component regulation; DTC B1110 / B1115 |
| Turn indicator lamp open circuit | Partial or no indication on one side | Driver flag plus flash-current plausibility | Remaining indicators continue flashing possibly at different frequency (R48 6.5.9); tell-tale extinguished, non-flashing or changed frequency (R48 6.5.8); DTC B1120 |
| Indicator short circuit | Affected output disabled; possible driver protection | Driver short flag | Disable affected output; DTC B1120; tell-tale malfunction indication; hazard path still flashes remaining lamps |
| Stop lamp path open circuit | Reduced deceleration signal | Driver open-load / short flag | Remaining stop lamps operative; DTC B1125; failure indication per OEM strategy |
| Rear fog lamp stuck ON | Glare to following traffic | Driver short flag, output feedback | Disable channel when command is OFF; DTC B1135; tell-tale follows actual command; repair |
| LIN light-switch timeout | Loss of switch and stalk requests | LIN frame timeout (200 ms illustrative) | Discard stale values; fail-safe low beam and position lamps while READY; DTC B1140; hazards and locally wired inputs remain |
| CAN brake/reverse/power-mode message loss | Missing interlock or brake signal | CAN timeout, E2E check | Brake lamps follow hardwired backup if fitted; reversing lamps OFF if propulsion/reverse state unknown (R48 6.4.7.1); fail-safe lighting; DTC; cluster may log U0140 if BCM is silent |
| Hazard switch or circuit failure | Hazard warning unavailable | Switch circuit plausibility, stuck tests | Alternative hazard trigger via emergency call/ADAS if coded; warning to driver; DTC |
| Low battery voltage (below 9 V, below 6.5 V illustrative) | Dim lamps, driver UVLO, flicker | BCM voltage measurement | Shed welcome/goodbye, dimming and DRL loads; keep safety signals; switch outputs OFF below 6.5 V; undervoltage DTC; debounced recovery |
| LED / housing over-temperature | Intensity derating or shutdown, colour shift | Driver temperature sensor / thermal warning | Reduce current or disable channel; DTC B1150; tell-tale if lamp function lost |
| Water ingress, condensation or LED degradation | Reduced luminous intensity, glare, intermittent fault | Current change, driver fault flag, inspection | Debounced intermittent DTC; failure tell-tale; service action; no unsafe substitute state |
| BCM internal fault / watchdog reset | All BCM-controlled lamps may default | Watchdog, self-test, driver fault flags | Drivers fall back to hardware fail-safe/limp-home pattern; DTC retained; other ECUs may log U0140 |
| Unauthenticated or spoofed lamp request | Unintended lamp ON/OFF | Sender/ID allow list, plausibility, state checks | Reject request, keep current valid state, log security event, optionally raise intrusion detection |
| Welcome/goodbye stuck ON | Quiescent current drain, vehicle lit while parked | Courtesy timer, sleep-current monitoring, battery voltage | Timer cut-off, SLEEP transition forces outputs OFF within 2 s (illustrative); DTC/energy management warning |

## Interfaces

| Interface / Signal | Peer | Network / Bus | Direction | Notes |
|---|---|---|---|---|
| Light switch position, turn left/right, high beam, flash-to-pass, rear fog requests | Steering column switch module | LIN or private hardwired | In | LIN frame cycle 10 ms to 20 ms (illustrative); timeout 200 ms (illustrative); debounce 50 ms (illustrative) |
| Hazard switch state | Hazard switch | Private hardwired or LIN | In | Must remain valid with propulsion disabled and in ACC/SLEEP (R48 6.6.9) |
| Ambient illuminance, rain, sensor status | Rain/light sensor | LIN | In | Cycle 100 ms (illustrative); timeout 500 ms (illustrative); lux range and validity checked before use |
| Power mode (SLEEP, ACC, READY), vehicle speed | Power mode manager / gateway / ESP | CAN FD | In | Cycle 10 ms to 50 ms (illustrative); E2E protection where deployed (AUTOSAR Classic Platform, R9) |
| Brake request | Brake system (ESC/ESP) and brake switch | CAN FD plus private hardwired backup | In | Stop lamps follow valid braking-system signal (R48 6.7.7.1); timeout 100 ms (illustrative) |
| Reverse gear, propulsion possible | TCU / VCU / gear selector | CAN FD or private | In | Reversing lamps only in reverse with propulsion possible (R48 6.4.7.1) |
| Unlock, approach, door, lock events | Access controller / door modules | CAN FD | In | Welcome and goodbye triggers; authorised events only, replay window |
| Unlock / approach via RF, BLE, UWB | Key fob / phone-as-a-key | RF / BLE / UWB via access controller | In (via CAN) | Remote welcome request subject to timeout and stationary check |
| Light driver control and diagnostics | LED drivers, smart FETs, relays | SPI, UART or private fault/control pins | In / Out | SPI/UART cycle 10 ms (illustrative), timeout 50 ms (illustrative); UART up to 1 Mbit/s and up to 16 devices on ROHM BD18330EFV-M ([R15](https://fscdn.rohm.com/en/products/databook/applinote/ic/power/led_driver/bd18330efv-m_bd18332euv-m_for_design_an-e.pdf)) |
| Lamp load outputs | Low beam, high beam, DRL, position, turn, stop, reversing, rear fog, courtesy lamps | Private load pins / PWM | Out | High-side or low-side drive; PWM dimming for DRL, position and courtesy fade |
| Tell-tale and lamp status frame | Instrument cluster | CAN FD | Out | Cycle 20 ms to 50 ms (illustrative); mismatch between command and tell-tale flagged by cluster plausibility or BCM self-check |
| Trailer indicator and rear fog repetition | Trailer module | CAN or LIN | In / Out | Trailer indicator failure must also be signalled (R48 6.5.8, 6.5.9); rear fog transfer per R48 6.11.7.5 |
| Diagnostic communication (UDS) | Diagnostic tester via gateway | DoCAN (ISO 15765) or DoIP (ISO 13400) | In / Out | Services 0x19, 0x22, 0x2E, 0x2F, 0x31, 0x14, 0x27, 0x85; security access for writes and overrides |
| OTA / coding update | OTA manager / diagnostic tester | Ethernet / DoIP via gateway | In | Variant coding and software updates authenticated per UNECE R156 and OEM process |
| LIN bus characteristics | All LIN slaves | LIN (single-wire) | - | Up to 19.2 kbit/s, maximum bus length 40 m ([LIN overview, R20](https://en.wikipedia.org/wiki/Local_Interconnect_Network)) |

## Open Questions

- Which markets and type-approval regimes apply (UNECE R48 / R148 / R149 / R128 in contracting parties versus other regional rules), and how is market-specific lamp and tell-tale behaviour variant-coded? Affects permitted functions, tell-tales and coding.
- What are the final ASIL allocations after the item HARA: does automatic low-beam activation stay QM because manual override always exists, and do low beam, turn indicator and brake lamps carry ASIL A or B as in the vendor example? Affects verification depth and safety architecture.
- Is the light switch / indicator stalk hardwired to the BCM or a LIN slave, and is the rain/light sensor on LIN or a private sensor interface? Determines timeout values and the network-loss fallback design.
- Which lamps share housings (DRL and position lamp, DRL and indicator, rear position and indicator, stop and rear fog) and what are the optical distances? Determines dimming and switch-off rules under R48 6.19.7.6, 6.19.7.7, 6.10.7 and 6.11.9.
- What is the definitive list of mandatory failure tell-tales for this lamp hardware (dipped beam R48 6.2.8.2 triggers, DRL failure, AFS failure R48 6.22.8.2)? Affects requirement coverage and cluster interface.
- What are the OEM-specific welcome/goodbye triggers, fade durations, courtesy lamp set (door handles, mirrors, step lights) and quiescent-current budget? The 30 s and 5 km/h values in REQ-BODY-EXT-024 are illustrative only.
- Should automatic light control use rain on the LIN sensor to switch low beam ON at illuminance >= 1,000 lx under R48 6.2.7.8, and what are the tunnel and bridge debounce parameters? Affects SOTIF validation and customer satisfaction.
- Will SecOC or another authentication mechanism be deployed for lighting commands, and which diagnostic security level protects 0x2E, 0x2F and 0x31? Affects REQ-BODY-EXT-029 verification and residual risk.
- What are the production debounce and healing parameters, DTC numbering and freeze-frame DIDs in the OEM diagnostic specification? All DTC and timing values in this page are examples.
- Is a trailer module fitted, and does it take over trailer rear fog lamps and report trailer indicator failures? Affects hazard/indicator failure detection.
- How are ADB / matrix high-beam functions and headlamp levelling split between this page and the exterior lighting deep dive, and which safety goals apply? Affects ASIL allocation for high beam with ADB.
- Should lamp driver fail-safe patterns be fixed in hardware (e.g. IN0 mapping on ST L9800) or programmable via NVM (e.g. NXP MTP limp-home)? Affects limp-home verification and coding strategy.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Automatic low beam: ambient light below 1,000 lx -> low beam ON with response no more than 2 s; between 1,000 lx and 7,000 lx manufacturer discretion; above 7,000 lx -> OFF after more than 5 s but no more than 300 s. | [UNECE R48 09 series, 6.2.7.5 and Annex 13, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. The 300 ms low-beam target in `SCN-BODY-EXT-012` is a stricter illustrative OEM target; the regulatory ceiling is 2 s. The 2026 consolidated text includes Supplement 3 to the 09 series. |
| DRL must switch ON automatically when the propulsion system can operate unless front fog lamps or manual headlamps are ON or Annex 13 automatic low-beam conditions exist; manual DRL OFF is allowed if DRL re-enables above 15 km/h or after 100 m; DRL within 40 mm of a front indicator or reciprocally incorporated must be switched OFF or dimmed to <= 140 cd on that side during indicator operation. | [UNECE R48 6.19.7.1 to 6.19.7.7 and 6.19.7.4, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. Vendor DRL/position lamp sharing is therefore constrained by indicator proximity and dimming limits. |
| Direction indicators flash at 90 +/- 30 times per minute; control operation produces light within no more than 1 s and first extinction within 1.5 s; failure other than short circuit of one indicator leaves the others flashing, possibly at a different frequency; the operating tell-tale is mandatory and must extinguish, stop flashing or change frequency on malfunction. | [UNECE R48 6.5.8 and 6.5.9, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. Matches test criteria in REQ-BODY-EXT-016 and SCN-BODY-EXT-014. |
| UNECE R149 is the regulation for road illumination devices (headlamps, AFS, front fog lamps, cornering lamps), not for light sources themselves; it requires light sources approved to UN R37, R99 or R128 and LED modules tested to Annex 9. LED light sources are approved under UN R128. | [UNECE R149 1 and 4.5.1.1, R2](https://unece.org/sites/default/files/2021-05/R149e.pdf); [UNECE R128, R4](https://eur-lex.europa.eu/eli/reg/2014/128/oj/eng) | accessed 2026-12-25. Corrects the common shorthand "R149 (light sources)"; the page cites R149 for road illumination devices and R128 for LED light sources. |
| Light-signalling devices (direction indicators, position, stop, reversing, rear fog, parking, DRL, registration-plate lamps and others) are approved under UN R148. | [UNECE R148 scope, R3](https://unece.org/sites/default/files/2021-05/R148e.pdf) | accessed 2026-12-25. R148 consolidates former regulations 4, 6, 7, 23, 38, 50, 77, 87 and 91. |
| Main beam may be ON only when dipped beam is manually activated or automatic dipped-beam conditions exist; manual main-beam ON/OFF and manual switch-off of automatic control must be simple and immediate without sub-menus; automatic main beam switches OFF above 7,000 lx and when oncoming or preceding vehicles are detected. | [UNECE R48 6.1.7.1, 6.1.7.3, 6.1.8.1, 6.1.9.3.5, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. ADB/matrix functions add further requirements handled in the deep dive. |
| Stop lamps all ON simultaneously on braking-system signal; reversing lamps only with reverse gear engaged and propulsion possible; rear fog lamps only with main beam, dipped beam or front fog ON and a mandatory tell-tale; hazard warning must work even when propulsion cannot be started. | [UNECE R48 6.7.7.1, 6.4.7.1, 6.11.7 and 6.11.8, 6.6.9, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. Drives REQ-BODY-EXT-017, 019, 020 and 021. |
| Exterior courtesy lamps (welcome/goodbye) may be switched ON/OFF automatically or manually, may vary intensity without sharp transitions, shall not flash, and may only use approved white lamps other than main beam, DRL and reversing lamps plus rear position, parking, side-marker and end-outline lamps. | [UNECE R48 6.24.9.1 and 6.24.9.2, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. Duration (30 s) and speed cut-off (5 km/h) in REQ-BODY-EXT-024 are illustrative OEM choices, not regulatory values. |
| Industry practice allocates ASIL B to low beam and turn indicator, QM to high beam without ADB and ASIL A/B to high beam with ADB; an example HARA rates loss of light at night S3 with night-time exposure E2 and controllability C2; assumed safety goals include avoiding wrong intensity, avoiding light when off, fast availability and detecting turn-indicator failure. | [NXP, Functional Safety in Automotive Lighting Systems, R11](https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/connects/355/1/AMF-AUT-T3826%20Functional%20Safety%20in%20Automotive%20Lighting%20Systems%20and%20Implications%20on%20IC%20Development.pdf) | accessed 2026-12-25. Vendor presentation, not a standard; ASIL is confirmed per item by the OEM HARA. |
| Production LED drivers provide open-load, short-circuit and single-LED-short diagnostics, and limp-home/fail-safe operation on SPI/UART communication loss or overload: NXP ASL3417SHN and ASL2507SHN (SPI, programmable limp-home), ST L9800 (open load, overcurrent, overtemperature, short to GND, fail-safe limp-home with fixed IN0/IN1 channel mapping), ROHM BD18330EFV-M (LED open/short detection, FAILB fault output, built-in limp home, UART up to 1 Mbit/s), Nexperia NEX13120 (ASIL B, UART diagnostics for open circuit, short-to-ground and single LED short), Infineon LITIX Basic+ (single LED short detection, thermal protection and fault diagnostics). | [NXP ASL3417SHN, R13](https://www.nxp.com/docs/en/data-sheet/ASL3417SHN.pdf); [NXP ASL2507SHN, R18](https://www.nxp.com/products/ASL250ySHN?linkline=Data+Sheet); [ST L9800, R14](https://www.st.com/resource/en/datasheet/l9800.pdf); [ROHM BD18330EFV-M, R15](https://fscdn.rohm.com/en/products/databook/applinote/ic/power/led_driver/bd18330efv-m_bd18332euv-m_for_design_an-e.pdf); [Nexperia NEX13120, R17](http://efficiencywins.nexperia.com/efficient-products/empowering-intelligent-automotive-lighting-with-led-drivers); [Infineon LITIX, R16](https://www.infineon.com/cms/en/product/power/lighting-ics/litix-automotive-led-driver-ic/) | accessed 2026-12-25. Vendor datasheets and application notes; exact fault coverage is device-specific. Supports REQ-BODY-EXT-022, 023 and SCN-BODY-EXT-018. |
| AUTOSAR Classic Platform separates application, runtime environment (RTE) and basic software; the Diagnostic Event Manager supports counter-based and time-based debounce per event and performs healing only on passed events using the current operation cycle. | [AUTOSAR Classic Platform, R9](https://www.autosar.org/standards/classic-platform/); [AUTOSAR SWS Diagnostic Event Manager R22-11, 7.7.3 and 7.7.9, R10](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf) | accessed 2026-12-25. The R22-11 specification is a published Classic Platform document; the 40-cycle healing count is an illustrative configuration value. |
| Dipped-beam failure tell-tale is mandatory for bend-lighting cut-off displacement and for multi-source / non-replaceable / multiple approved light source principal dipped beam (unless a single failure extinguishes all sources); AFS failure tell-tale is mandatory and non-flashing. | [UNECE R48 6.2.8.2 and 6.22.8.2, R1](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | accessed 2026-12-25. Failure tell-tale applicability depends on lamp hardware and must be confirmed for the selected headlamp. |
| ISO 26262 is the functional-safety standard for road vehicles (2018 edition) with ASIL A to D; ISO/SAE 21434 is the road-vehicle cybersecurity engineering standard; ISO 14229-1 defines UDS (0x19, 0x22, 0x2E, 0x2F, 0x31 and others). | [ISO 26262, R5](https://www.iso.org/standard/68383.html) and [overview, R5b](https://en.wikipedia.org/wiki/ISO_26262); [ISO/SAE 21434, R6](https://www.iso.org/standard/70918.html); [ISO 14229-1, R7](https://www.iso.org/standard/72440.html) | accessed 2026-12-25. ISO pages are the canonical references; service names and status-bit behaviour follow ISO 14229-1 as summarized in the UDS overview ([R7b](https://en.wikipedia.org/wiki/Unified_Diagnostic_Services)) and AUTOSAR Dem ([R10]). |

## References

1. [R1] UNECE Regulation No. 48, Uniform provisions concerning the approval of vehicles with regard to the installation of lighting and light-signalling devices, 09 series incorporating Supplement 3 (EUR-Lex 2026/2595, in force 3 December 2026): https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng (accessed 2026-12-25).
2. [R2] UNECE Regulation No. 149, Uniform provisions concerning the approval of road illumination devices (lamps) and systems for power-driven vehicles (Addendum 148, in force 15 November 2019): https://unece.org/sites/default/files/2021-05/R149e.pdf (accessed 2026-12-25).
3. [R3] UNECE Regulation No. 148, Uniform provisions concerning the approval of light-signalling devices (lamps) for power-driven vehicles and their trailers (Addendum 147, in force 15 November 2019): https://unece.org/sites/default/files/2021-05/R148e.pdf (accessed 2026-12-25).
4. [R4] UNECE Regulation No. 128, Uniform provisions concerning the approval of light emitting diode (LED) light sources for use in approved lamp units on power-driven vehicles and their trailers: https://eur-lex.europa.eu/eli/reg/2014/128/oj/eng and Amendment 12: https://unece.org/sites/default/files/2025-02/R128am12E.pdf (accessed 2026-12-25).
5. [R5] ISO 26262-1:2018, Road vehicles - Functional safety (series entry point): https://www.iso.org/standard/68383.html ; [R5b] ISO 26262 overview: https://en.wikipedia.org/wiki/ISO_26262 (accessed 2026-12-25).
6. [R6] ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-25).
7. [R7] ISO 14229-1:2020, Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer: https://www.iso.org/standard/72440.html ; [R7b] Unified Diagnostic Services overview: https://en.wikipedia.org/wiki/Unified_Diagnostic_Services (accessed 2026-12-25).
8. [R8] SAE J2012, Diagnostic Trouble Code Definitions (J2012_202208): https://www.sae.org/standards/content/j2012_202208/ (accessed 2026-12-25).
9. [R9] AUTOSAR Classic Platform: https://www.autosar.org/standards/classic-platform/ (accessed 2026-12-25).
10. [R10] AUTOSAR Specification of Diagnostic Event Manager, Classic Platform R22-11 (Document ID 19): https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf (accessed 2026-12-25).
11. [R11] NXP, Functional Safety in Automotive Lighting Systems and Implications on IC Development: https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/connects/355/1/AMF-AUT-T3826%20Functional%20Safety%20in%20Automotive%20Lighting%20Systems%20and%20Implications%20on%20IC%20Development.pdf (accessed 2026-12-25).
12. [R12] NXP, Multi Channel Automotive LED drivers (AMF-AUT-T2808): https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/connects/239/1/AMF-AUT-T2808.pdf (accessed 2026-12-25).
13. [R13] NXP ASL3417SHN, Enhanced three channel LED buck driver with limp-home, data sheet: https://www.nxp.com/docs/en/data-sheet/ASL3417SHN.pdf (accessed 2026-12-25).
14. [R14] STMicroelectronics L9800, Automotive 8-channel LS driver, data sheet: https://www.st.com/resource/en/datasheet/l9800.pdf (accessed 2026-12-25).
15. [R15] ROHM BD18330EFV-M / BD18332EUV-M application note (24-channel linear LED driver with limp home): https://fscdn.rohm.com/en/products/databook/applinote/ic/power/led_driver/bd18330efv-m_bd18332euv-m_for_design_an-e.pdf (accessed 2026-12-25).
16. [R16] Infineon LITIX Automotive LED Driver IC family: https://www.infineon.com/cms/en/product/power/lighting-ics/litix-automotive-led-driver-ic/ (accessed 2026-12-25).
17. [R17] Nexperia, Empowering Intelligent Automotive Lighting with LED Drivers (NEX13120): http://efficiencywins.nexperia.com/efficient-products/empowering-intelligent-automotive-lighting-with-led-drivers (accessed 2026-12-25).
18. [R18] NXP ASL250ySHN, Two-Phase Automotive LED Boost Driver with a Limp Home Mode (ASL2507SHN limp-home on SPI loss): https://www.nxp.com/products/ASL250ySHN?linkline=Data+Sheet (accessed 2026-12-25).
19. [R19] STMicroelectronics, Body Control Module (BCM) application overview: https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html (accessed 2026-12-25).
20. [R20] Local Interconnect Network overview (19.2 kbit/s, 40 m bus): https://en.wikipedia.org/wiki/Local_Interconnect_Network (accessed 2026-12-25).
