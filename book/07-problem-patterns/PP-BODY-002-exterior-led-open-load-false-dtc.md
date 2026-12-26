# Problem Pattern: Exterior LED lamp open-load false DTC

## Problem ID

PP-BODY-002

## Domain

Body / Exterior Lighting - BCM lamp output stage and lamp-out (open-load) diagnostics

## Symptoms

- Cluster warning "check exterior lamp" / bulb-out telltale and an open-load (bulb-out) DTC for an exterior lamp even though the lamp visibly illuminates. Typical channels: turn indicator, position/DRL, tail, brake, reverse or rear fog lamp.
- The DTC sets immediately at key-on when the lamp is still off (cold diagnosis), or only after the lamp is switched on / dimmed (hot diagnosis), or only at low PWM duty.
- The DTC can be cleared with UDS `0x14` and returns in the next drive cycle or after the next lamp activation; occurrence counter rises while the lamp keeps working.
- After fitting non-OEM LED retrofit lamps (for example replacing a 21 W bulb with an LED "bulb"), the lamp works but the bulb-out warning persists. With some LED lamps the lamp faintly glows or flickers when it should be off.
- On a factory LED lamp, the false open-load DTC appears only at cold ambient temperature, low battery voltage or duty below a certain value, and disappears on a warm vehicle or at 13.5 V.

## Context

- Vehicle exterior lighting controlled by the BCM through a high-side driver, smart FET or integrated LED driver (PWM for DRL, position and dimmed functions).
- Diagnosis runs in two states: **cold diagnosis** with the lamp commanded off (off-state test current or bias voltage) and **hot diagnosis** with the lamp commanded on (load-current measurement through shunt/ADC or the driver's sense output). Smart high-side switches add an LED-specific open-load mode; the open-load problem is known to be harder for LEDs because load currents are much smaller than incandescent bulb currents ([TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf); [ON Semiconductor NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) - vendor).
- Configurations affected: BCM coded for a halogen lamp, a threshold shared across lamp variants, retrofitted LED lamps, or a new LED lamp variant released without an updated diagnosis parameter set.
- Supply 9 V to 16 V **(normative range for 12 V supply-voltage Code C per ISO 16750-2:2023 Table 3, as summarised by [Intepro Systems](https://inteprosystems.com/standards/iso-16750-2-automotive-electrical-loads/))**. Ambient and voltage corners are part of the trigger conditions.

## Root Cause

- The open-load threshold, sampling instant and blanking time were calibrated for an incandescent bulb, not for the LED load. Open-load detection has to distinguish a high-current bulb from a small LED current (the TI BCM reference design calls out detection down to the 5 mA range in addition to loads above 10 A - [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), vendor).
- **Hot-diagnosis failure:** the LED current in the measurement window is below the open-load threshold. Either the threshold is sized for a 21 W bulb (hundreds of milliamperes to amperes) while the LED draws much less **(illustrative example: LED 0.1-0.4 A vs bulb 1.2-1.8 A at 13.5 V)**, or the current is sampled during inrush/PWM off-time, or the average over a low duty cycle falls below a fixed threshold.
- **Cold-diagnosis failure:** the off-state test current or bias voltage is not matched to the LED driver input. The LED lamp may not conduct at the low test voltage (healthy lamp reported as open), or the test pulse charges the LED input capacitance and produces visible glow/flicker.
- **Retrofit failure:** a non-OEM LED retrofit lamp replaces the coded bulb type without BCM coding. The lamp's LED driver, series resistor and EMC filter change both steady current and inrush; the BCM still applies halogen thresholds and reports an open load.
- **Calibration/tolerance drift:** fixed threshold with insufficient margin over supply voltage, temperature, shunt tolerance, ground offset and contact resistance; no debounce/maturity, so a single out-of-window sample sets the DTC.

## Detection

1. **Read the DTC context.** Use UDS `0x19` (ReadDTCInformation) for DTC, status byte (testFailed, confirmed, pending), occurrence counter and freeze frame. Compare DTC setting with lamp-off key-on (cold diagnosis) or lamp-on (hot diagnosis) by clearing with `0x14` and reproducing.
2. **Measure lamp current and PWM.** Break into the lamp supply with a current probe and probe the driver output and PWM control on an oscilloscope. Measure:
   - steady-state on current and the current at the end of the blanking window;
   - inrush peak and duration;
   - current during the PWM on-window and PWM off-window at every supported duty;
   - off-state cold-diagnosis pulse amplitude, width and repetition rate.
3. **Compare with thresholds.** Read the BCM coding and diagnosis parameters (lamp type variant, open-load threshold, blanking time, debounce, PWM frequency/duty) through UDS `0x22` / engineering session or the parameter set. Compare the measured valid current with the threshold; a valid load at or below the threshold confirms the false-DTC mechanism.
4. **Reproduce corners.** Use a programmable supply (9 V, 12 V, 13.5 V, 16 V - ISO 16750-2 Code C range) and a climate chamber (e.g., -20 degC, +25 degC, +70 degC - **(illustrative)**) with halogen bulb, factory LED and the suspect retrofit LED. Record DTC status at each point and at PWM duties from minimum to 100%.
5. **Ghost-glow check.** In a dark room, photograph or use a photodiode on the lamp while it is commanded off and cold diagnosis is active. Visible glow or flicker confirms an unsuitable cold-diagnosis pulse.
6. **HIL load emulation.** Emulate loads with resistor/diode LED models and a real lamp on the HIL bench; script lamp commands, UDS reads and DTC status capture to find which valid loads trip the monitor.

## Solution

1. **Per-variant diagnosis parameter set.** Introduce separate diagnosis parameters for each lamp type (halogen bulb, factory LED, approved retrofit LED if supported) selected by BCM coding. Never keep one threshold for all variants.
2. **Hot-diagnosis sampling and threshold.**
   - Sample only while the output is fully on after inrush blanking (e.g., 50-200 ms after switch-on - **(illustrative)**), never during PWM off-time or right at switch-on.
   - Compensate for PWM duty by averaging over whole PWM periods or by scaling the threshold with the commanded duty.
   - Set the open-load threshold from the minimum valid load current at worst-case voltage and temperature with tolerance margin (design rule: threshold at or below 50% of the minimum valid LED current - **(illustrative design rule)**) and above the maximum leakage current of an open circuit.
   - Add a debounce/maturity time or sample count (e.g., fail after 2 consecutive diagnostic cycles or 2 drive cycles - **(illustrative)**) so a single disturbed sample does not set the DTC.
   - Use the driver's open-load detection mode where available and mask it during PWM freewheeling intervals: integrated drivers such as TI DRV89xx-Q1 and ON Semiconductor NCV7755 combine PWM generation with open-load diagnostics ([TI DRV89xx-Q1](https://www.ti.com/lit/pdf/SLVAG33); [ON Semiconductor NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) - vendor). Verify device-specific thresholds, masking and on/off-state test behaviour against the selected datasheet before freezing calibration.
3. **Cold diagnosis.** For LED-coded channels, either disable cold diagnosis or use a test level below the LED conduction threshold so the lamp cannot glow and a valid LED is not reported open. Keep cold diagnosis for halogen channels where it is needed. Verify the chosen pulse against the LED lamp input circuit with the ghost-glow test.
4. **Retrofit handling.** Provide a BCM coding/app for approved LED retrofit lamps; document that generic retrofit LEDs without coding may set bulb-out DTCs. Do not globally raise thresholds to silence retrofit complaints, because that would mask real open circuits and reduce diagnostic coverage.
5. **Voltage gating and robustness.** Evaluate lamp diagnosis only inside a defined supply window (e.g., 9-16 V - aligned with ISO 16750-2 Code C - **(illustrative)**) after the supply has settled; freeze the DTC status outside the window instead of setting a false open load. Check shunt tolerance and ground offset in the threshold budget.
6. **Preserve real fault detection.** Verify that a true open circuit (0 mA) and a short circuit still set the correct DTC within the specified detection time after the change.

## Verification

| Test | Setup | Pass criterion |
|---|---|---|
| Valid-load matrix | Halogen, factory LED, approved retrofit LED and LED emulator; 9 V / 12 V / 13.5 V / 16 V; -20 / +25 / +70 degC **(illustrative)**; PWM duty sweep **(illustrative: 5-100%)** | No open-load DTC for any valid load in any corner; DTC stays clear over 50 ignition cycles per corner |
| Open-load fault injection | 0 mA / disconnected lamp on each channel at above corners | Correct open-load DTC sets within the specified detection time (e.g., 2 s - **(illustrative)**) and clears after repair plus `0x14` |
| Short-circuit fault injection | Lamp output shorted to ground and to battery | Correct short DTC; no false open-load DTC priority conflict |
| Cold-diagnosis glow | Dark-room photodiode/camera on LED lamps, lamp off, cold diagnosis active | No visible glow or flicker; off-state pulse energy within LED lamp supplier limit |
| Retrofit evaluation | Non-OEM LED retrofit lamp, coded and uncoded cases | Documented behaviour matches the release note: uncoded retrofit may set a DTC; approved/coded lamp passes the valid-load matrix |
| Regression | HIL with real lamps and electronic loads; 1000 diagnostic cycles | No false DTC; occurrence counter unchanged on valid loads; monitor coverage unchanged for open and short faults |

## Prevention

- **Diagnostic requirement:** write a requirement per exterior lamp channel for open-load detection covering threshold, blanking, debounce, voltage window and lamp-variant coding (use the next free `REQ-BODY-EXT-NNN` ID).
- **Design rule:** derive open-load thresholds from measured load current and driver sense tolerance over voltage and temperature; document the calculation and margin in the design record. Do not inherit a bulb threshold for an LED channel; use the driver's LED open-load mode where available.
- **Lamp-variant matrix:** make BCM coding and diagnosis parameters part of the lamp variant release checklist; a new lamp variant is not releasable without the diagnosis calibration data.
- **Scenario:** add a lamp-out diagnosis scenario to the body scenario catalogue (next free `SCN-BODY-EXT-NNN`): cold and hot diagnosis with valid LED, valid bulb, open load and short.
- **DVP / regression:** keep the cold/hot diagnosis matrix, ghost-glow test and retrofit evaluation in the BCM HIL regression suite. Collect lamp current data over voltage, temperature and PWM from the lamp supplier before release.
Per-variant LED open-load thresholds and diagnosis blanking trace to `G2-023`, `W3-044`, `G5-005` and `W3-041` on DTC discipline, diagnostic conformance and interface boundary values.

## Affected Versions

BCM lighting software 3.0.0 to 3.2.1 with the halogen-coded lamp diagnosis parameter set, including vehicles fitted with non-OEM LED retrofit lamps; fixed in BCM lighting software 3.3.0 (LED parameter set, per-variant coding, cold-diagnosis handling) **(illustrative - replace with incident data)**. Hardware and harness are not affected.

## Sources

- [Texas Instruments TIDA034 - Open Load Detection and Limp Home Function in BCM](https://www.ti.com/lit/an/tida034/tida034.pdf) - open-load detection for bulb currents above 10 A and LED currents in the 5 mA range; accessed 2026-12-25.
- [Texas Instruments DRV89xx-Q1 Open Load Detection application guide (SLVAG33)](https://www.ti.com/lit/pdf/SLVAG33) - integrated PWM driver with open-load diagnostics (vendor); accessed 2026-12-25.
- [ON Semiconductor NCV7755 datasheet - octal high-side driver](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) - bulb and LED load support with on-chip PWM generators (vendor); accessed 2026-12-25.
- [Power Systems Design - Automotive Lighting: LEDs](https://www.powersystemsdesign.com/articles/automotive-lighting-leds/22/5349) - why open-load diagnosis is more challenging for LED lamps; accessed 2026-12-25.
- [Intepro Systems - ISO 16750-2 automotive electrical loads](https://inteprosystems.com/standards/iso-16750-2-automotive-electrical-loads/) - 12 V supply-voltage Code C range 9-16 V (ISO 16750-2:2023 Table 3), summary of the standard; accessed 2026-12-25.
- [AUTOSAR SWS Diagnostic Event Manager, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf) - DTC status and event processing background; accessed 2026-12-25.
