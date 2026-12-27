# Problem Pattern: Window anti-pinch false reversal

## Problem ID

PP-BODY-003

## Domain

Body / Window Control - express-up (auto close), anti-pinch sensing and position normalization

## Symptoms

- Express-up (one-touch auto close) stops and reverses although no obstacle is present. The window reopens fully or by part of its travel; the driver has to hold the switch to close it.
- Occurs repeatedly in cold weather, after a car wash or rain, after a door seal or window regulator replacement, or after a battery disconnect/replacement. It may disappear once the cabin is warm or after the window is re-learned.
- Global close / comfort close from the key or remote fails for the same reason; the window may move up in small steps.
- Fault memory shows an anti-pinch blocked / normalization required / position invalid fault flag, or no DTC at all. The true anti-pinch function still reverses on a test obstacle, so the safety function appears to work when tested in the workshop.
- Logs show the reversal event at a position close to the upper seal, most often during the last part of the upward travel; it is hard to reproduce at 23 degC on a warm vehicle.

## Context

- Body / Window Control in the door module or BCM. A DC motor with Hall-effect sensor(s) or current-ripple sensing provides position and ripple counts; express-up runs without holding the switch.
- Trigger conditions: ambient cold (e.g., 0 degC to -20 degC - **(illustrative)**), stiff or new door seal, aged or cold grease, regulator replacement, low battery or supply dip during express-up, or a battery disconnect that cleared the normalization/learning state.
- The anti-pinch function is a regulated safety function. FMVSS No. 118 S5.1 requires a closing power window to stop and reverse either before contacting the test rod (S8.2/S8.3) or before exerting a squeezing force of 100 N or more on a semi-rigid cylindrical test rod (S8.1), with the test rod at any location in the manner described in S7 ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118) - normative). S5.2 requires reopening to at least the starting position, at least 125 mm more open than at reversal, or far enough for a 200 mm rod ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118) - normative). Any change to the anti-pinch algorithm must preserve these requirements.

## Root Cause

- The anti-pinch algorithm infers pinch from motor current ripple / Hall-pulse ripple count and speed change against a threshold or a learned "normal" profile (current-based anti-pinch using motor current and its ripple component is a standard approach - [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf); [Xu et al., JAIT](https://ojs.istp-press.com/jait/article/view/33/58) - vendor/academic).
- **Cold seal stiffness:** at low temperature the seal and regulator grease become stiffer **(typical physical behaviour)**, so normal upward travel needs more current and produces a different ripple/Hall-pulse pattern. Because the reversal must be guaranteed below the 100 N force limit, the threshold has to be sensitive; a fixed threshold calibrated at room temperature is crossed by the normal cold-seal load.
- **Stale normalization / learned data:** position and the learned seal/ripple profile are lost or invalidated by a battery disconnect or are simply not refreshed after a seal or regulator replacement. The controller then either uses a conservative default threshold that is too sensitive, or compares live ripple counts with a stale profile. At the top end stop it can also misclassify the normal end stop as an obstruction.
- **No temperature or voltage compensation:** supply dips (low battery, cranking) reduce motor torque and speed, changing Hall-pulse spacing and current ripple in the same direction as a pinch load. Without compensation, a slow cold-seal travel is classified as a pinch.
- **Normalization validity not enforced:** express-up is still enabled when the normalization flag is invalid, so the software runs with unknown position and possibly an invalid default threshold. Afterwards the vehicle may close correctly only after a manual learn cycle.
- Single-sample ripple glitches or Hall-edge noise are treated as a pinch event without spatial/temporal plausibility, causing one-off false reversals.

## Detection

1. **Get the reversal record.** Read anti-pinch event data from the door module/BCM (debug trace or UDS `0x22` DIDs): timestamp, position in Hall counts, motor current samples, Hall pulse intervals, computed ripple count, supply voltage, ambient/temperature, normalization-valid flag and learn age. Read DTCs with UDS `0x19`.
2. **Climate-chamber reproduction.** Soak the vehicle or door at cold temperatures (e.g., -20 degC and -10 degC - **(illustrative)**) with a new seal, then run 100 express-up cycles; repeat at +23 degC and +60 degC for comparison. Log the reversal positions and compare with the warm baseline. Warm up the seal and repeat to confirm temperature dependence.
3. **Current and Hall capture.** Probe motor current, Hall A/B (or sensor output) and supply voltage at the motor/ECU. Align the capture with the reversal event; check whether current/ripple rises progressively toward the top seal or whether the ripple count jumps due to a Hall glitch. Measure the pulse-spacing profile during normal travel and at a simulated pinch.
4. **Voltage sensitivity.** Sweep supply from 9 V to 16 V (ISO 16750-2 Code C range) and apply a cranking-like dip; run express-up at each point. If reversal occurs at low voltage without an obstacle, voltage compensation is missing. Read/clear low-voltage DTCs.
5. **Normalization check.** Disconnect the battery (e.g., for 1 min and for 24 h), reconnect, read the normalization-valid flag and try express-up. Check whether express-up is permitted with an invalid flag and whether the window learns after one full up/down cycle. Repeat after replacing the seal without re-learning.
6. **Safety baseline.** Before changing any threshold, run the regulatory obstacle test (FMVSS 118 S5.1/S5.2) and record the reversal force/position at warm and cold conditions. The fix must not weaken this baseline.

## Solution

1. **Normalization with validity and refresh.**
   - Store window position and the learned seal/ripple profile in NVM with a valid flag and CRC. After battery disconnect, position loss or a failed express-up, mark the flag invalid, disable express-up and let the driver re-normalize by driving to the end stops.
   - Auto-normalize when preconditions are met (full travel without a persistent obstruction, speed in the expected band, stable supply) and re-learn the seal load at the current temperature. Refresh the learned profile after a seal/regulator service or when the measured seal load drifts outside the learned envelope.
   - Tell the driver through a window status/telltale that express-up is unavailable until normalization completes.
2. **Temperature and voltage compensation.** Use ambient/temperature information and measured supply voltage to adapt the current/ripple threshold and the expected Hall-pulse spacing (increase the allowed normal load at low temperature and low voltage). Cap the adaptation so the threshold still reverses below the 100 N limit at the worst-case temperature; confirm by compliance test. Alternatively learn the seal load during the lower part of the travel and extrapolate to the upper seal with an allowed gradient.
3. **Event qualification and plausibility.** Require a pinch signature to persist over a spatial and/or time window (e.g., several consecutive ripple events or 20-50 ms - **(illustrative)**) before reversing. Filter Hall glitches (pulse-width plausibility, minimum edge spacing) and separate the top end-stop/seal region from an obstacle with position logic.
4. **Low-voltage degraded mode.** Inhibit express-up when the supply is below the defined operating threshold (e.g., 9 V - **(illustrative)**) or during cranking; fall back to manual close (held switch) and document the behaviour. Do not silently reverse because of a voltage dip.
5. **Fail-safe direction.** If normalization is invalid or the position sensor is implausible, keep express-up disabled and allow closing only under continuous switch actuation (the safety opt-out conditions of FMVSS 118 S4 - confirm with homologation) rather than closing without anti-pinch protection. Adjust the base reversal threshold only together with a compliance verification.
6. **Obstacle detection preserved.** Re-run the S5.1/S5.2 compliance tests after the change, including cold and stiff-seal conditions, and record the force/position values.

## Verification

| Test | Setup | Pass criterion |
|---|---|---|
| Regulatory compliance (FMVSS 118 S5.1/S5.2) | Test rods per S7 at multiple positions, warm and cold; measure squeezing force and reversal position | Stops and reverses before rod contact or before 100 N; reopens to an allowed S5.2 position; tested before and after the change |
| False-reversal matrix | Temps -20 / -10 / 0 / +23 / +60 degC **(illustrative)** x supply 9 / 12 / 13.5 / 16 V x new and aged seal; 100 express-up cycles per point | 0 false reversals; travel time within specification; no DTC |
| Battery disconnect / normalization | Disconnect 1 min and 24 h, reconnect; replace seal without re-learning | Express-up disabled while invalid; one full learn cycle restores express-up; flag survives 100 power cycles |
| True-pinch sensitivity | Soft and hard obstacles at top, middle and bottom of travel; worst-case cold stiff seal and low voltage | Reversal occurs with force below 100 N and at the correct position; no missed pinch |
| Sensor fault injection | Hall pulse loss, Hall glitch, current-sense offset on HIL | No false reversal from a single glitch; safe stop/degraded mode for lost sensor; DTC set and clears |
| Regression durability | 500 cold express-up cycles with new seal; 10,000 total cycles **(illustrative)** | No false reversal or position drift; no DTC; anti-pinch still passes obstacle test |

## Prevention

- **Safety requirement:** add an anti-pinch requirement covering the full temperature and voltage range, seal aging, normalization state and degraded-mode behaviour, linked to FMVSS 118 S5.1/S5.2 (and the equivalent regulation for other markets, e.g., UNECE R21 - confirm with homologation). Use the next free `REQ-BODY-WIN-NNN` ID.
- **Design rule:** every learned/adaptive anti-pinch threshold and position reference must be stored in NVM with a validity flag and CRC; express-up is never enabled with invalid normalization; thresholds are temperature- and voltage-compensated with a compliance-verified upper bound.
- **Scenario catalogue:** add cold-seal express-up, battery-disconnect normalization and low-voltage express-up scenarios (next free `SCN-BODY-WIN-NNN` IDs).
- **Validation:** keep climate-chamber cold-seal tests, battery-disconnect tests and the FMVSS 118 obstacle test in the DVP and regression plan. Any change to anti-pinch calibration triggers a compliance re-test and sign-off.
- **Supplier data:** obtain seal stiffness versus temperature and motor current/ripple versus temperature and voltage from the seal, motor and regulator suppliers; include seal/regulator service parts in the validation matrix.
Normalisation validity, voltage/temperature compensation and event qualification address `G5-006`, `G5-005`, `W2-027` and `W3-041` on body safety timing, NVM recovery and boundary conditions.

## Affected Versions

Door-module software 1.8.0 to 1.9.3 with fixed room-temperature anti-pinch calibration and no normalization-validity enforcement; fixed in door-module software 1.10.0 (temperature/voltage compensation, NVM normalization validity, cold-seal learning) **(illustrative - replace with incident data)**. Hardware not affected; vehicles with aftermarket seals may show higher sensitivity.

## Sources

- [49 CFR 571.118 - Standard No. 118; Power-operated window, partition, and roof panel systems (FMVSS No. 118)](https://www.law.cornell.edu/cfr/text/49/571.118) - S4 operating requirements, S5.1 100 N / stop-and-reverse requirement, S5.2 reopening position, S7 test procedures (normative); accessed 2026-12-25.
- [Federal Register - Federal Motor Vehicle Safety Standards; Power-Operated Window, Partition, and Roof Panel Systems (2009)](https://www.federalregister.gov/documents/2009/09/01/E9-21042/federal-motor-vehicle-safety-standards-power-operated-window-partition-and-roof-panel-systems) - background to FMVSS 118 automatic reversal systems; accessed 2026-12-25.
- [Microchip application note doc7559 - anti-pinch window control](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - anti-pinch algorithm requirements and detection area/force/reversal constraints (vendor); accessed 2026-12-25.
- [Xu et al., "Electric Window Regulator Based on Intelligent Control", Journal of Applied Information Technology (JAIT)](https://ojs.istp-press.com/jait/article/view/33/58) - current-ripple based pinch detection background (academic); accessed 2026-12-25.
- [Intepro Systems - ISO 16750-2 supply-voltage codes](https://inteprosystems.com/insights/iso-16750-2-supply-voltage-codes/) - 12 V Code C range 9-16 V (ISO 16750-2:2023 Table 3); accessed 2026-12-25.
