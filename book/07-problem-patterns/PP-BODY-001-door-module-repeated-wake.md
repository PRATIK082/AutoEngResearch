# Problem Pattern: Door module wakes repeatedly

## Problem ID

PP-BODY-001

## Domain

Body / Door Control - latch switch input, local wake-up and network management

## Symptoms

- Parked vehicle battery drains or goes flat after a few days. A current-draw log shows periodic wake bursts instead of a single constant load.
- Repeated CAN wake-ups with no user action: the CAN transceiver leaves sleep, network-management (NM) PDUs and door/BCM status frames appear in bursts, the bus sleeps again, and the cycle repeats every few seconds to minutes **(illustrative cadence)**.
- Wake-up counter in the door module or BCM increments while the vehicle is parked. Expected value while parked: 0 unplanned wakes.
- DTC `U0140` "Lost Communication With Body Control Module" is stored as passive/history in other ECUs (gateway, cluster, rear control unit) after repeated sleep/wake transitions. `U0140` is a generic network DTC recorded by receiving nodes, not a defect code stored by the BCM itself ([generic U0140 definition](https://obd2-elm327.com/u0140-obd2-code-trouble-failure)).
- Door status in logs or a CAN trace flickers between open and closed while the door is physically closed. A customer-visible door-ajar warning usually does not appear because the debounced application state never stays open.

## Context

- Vehicle parked, ignition off, all doors closed, key far from the vehicle (outside any keyless detection zone), after the vehicle sleep timeout.
- Door module on CAN (or door module on LIN behind a BCM master). The latch switch (mechanical microswitch or Hall latch sensor) is wired to a wake-capable input or to a wake pin of the door module / SBC.
- Observed on door-module software 2.1.0 to 2.3.4 (Task.md example). Triggered by latch closure bounce, door slam, latch settling after closure, aged switches, cold temperature or harness vibration.
- Does not reproduce on a bench with a new latch and no mechanical disturbance, because the switch bounces are shorter than in the vehicle or the wake pin is not exercised.

## Root Cause

- Latch switch contact bounce during closure or mechanical settling produces multiple edges, and the bounce duration exceeds the configured 20 ms debounce **(Task.md example)**. The 20 ms value was inherited from an earlier switch design and has no margin against the longest bounce of the current latch batch.
- The local wake path accepts each edge as a "door open" wake event before the application-level door state is confirmed. Every accepted edge wakes the ECU, requests communication through the communication manager (ComM), enables the CAN transceiver and causes the BCM and other nodes to transmit NM PDUs.
- Missing plausibility check: the latch switch is the only source for the wake decision. A second channel (door ajar/courtesy switch, lock status, or repeated sampling) is not used to reject a bounce that does not correspond to a real door opening.
- Missing wake qualification: the wake event is not validated (e.g., AUTOSAR EcuM wake-up validation) and not rate-limited, so an event that disappears within milliseconds still starts a full network wake. After the NM timeout all nodes sleep again, the next bounce wakes the network again, and the cycle repeats.
- Contributing factor: the latched wake flag is only re-armed or cleared on the next edge, so a single noisy transition can generate several wake requests.

## Detection

1. **Current-draw measurement.** Log battery-negative or door-module supply current for at least 24 h (72 h for a final check) with a current logger or current clamp on the mA range. Look for periodic wake pulses, not one constant load. Compare with the sleep-current target for the vehicle variant (OEM-specific; typical body-domain sleep-current targets are in the sub-milliampere range per ECU and tens of milliamperes at vehicle level - **(typical)**, use the project target).
2. **Wake-up counter.** Read the door-module or BCM wake-reason counters through UDS `0x22` (ReadDataByIdentifier) or an engineering trace before and after parking. Expect 0 unplanned wakes and a wake source recorded as local latch pin; a non-zero count after a quiet park confirms the pattern.
3. **CAN / network trace.** Record the CAN bus and transceiver inhibit/enable pins for 1 h while parked. A repeating sequence of NM wake burst -> NM timeout -> sleep indicates repeated local wake events. Read DTCs with UDS `0x19`; clear with `0x14` and check that `U0140` does not return after the fix.
4. **Latch signal capture.** Capture the latch switch, the hardware wake pin and the MCU wake interrupt on an oscilloscope or logic analyser during closure, slam, vibration and cold soak. Measure the bounce duration distribution and compare it with the 20 ms debounce. A bounce burst longer than 20 ms that aligns with a wake interrupt confirms the mechanism.
5. **Isolation.** Pull the latch wake line low or hold the wake pin inactive and repeat the parked-current measurement. If the periodic wakes stop, other wake sources (CAN, LIN, ignition, SBC timer) are excluded.
6. **HIL bounce injection.** Inject pulse trains of 1, 5, 10, 20, 40, 60, 80 and 100 ms into the latch input and record which pulses wake the ECU and start network communication. Firmware 2.1.0 to 2.3.4 is expected to wake on pulses above 20 ms.

## Solution

1. **Debounce configuration:** raise the latch-switch debounce from 20 ms to 80 ms **(Task.md example)** in the shared input layer, so the hardware wake qualification and the application state use the same value. Keep the value configurable per platform and document its rationale (maximum switch bounce plus margin).
2. **Plausibility check:** accept a door transition (and a wake request) only if the latch switch is stable for 80 ms **and** a second, independent signal agrees (door ajar/courtesy switch, lock status, or key presence). Reject single-channel pulses that do not pass both checks.
3. **Contradiction handling:** if the latch and the secondary channel contradict each other for longer than a fault timer (e.g., 2 s - **(illustrative)**), store a door-switch DTC, keep the door state at "closed" and do not request network communication.
4. **Wake qualification and rate limiting:** qualify the local wake event through EcuM wake-up validation (the wake source is only accepted after the validation timeout) and limit wake requests to a small number per time window (e.g., 3 per 10 min - **(illustrative)**). Do not call ComM request-communication or enable the CAN transceiver until the door state is confirmed.
5. **Wake re-arm:** clear the latched wake flag when the transition is consumed, and re-arm only after the input has been stable in the inactive state. Mask the wake pin for a settling window after a qualified transition (e.g., 200 ms - **(illustrative)**).
6. **Rejected alternatives:** globally increasing the debounce without plausibility hides real fast door events; disabling the latch wake entirely loses wake-on-door-open. Keeping 20 ms and filtering only in the application does not stop the hardware wake and network request.

Example decision logic:

```text
latch_stable(80 ms) && secondary_agrees  -> accept transition, request wake
latch_stable(80 ms) && !secondary_agrees -> hold closed; after 2 s set DTC
latch_unstable                            -> reject, stay asleep
```

## Verification

| Test | Setup | Pass criterion |
|---|---|---|
| 72-hour sleep-current test | Vehicle locked, key far away, 25 degC and one cold point (e.g., -20 degC - **(illustrative)**); sample current for 72 h | No unplanned wake; average current at or below the variant target; cumulative Ah budget met; wake counter = 0 |
| 500-cycle latch test | 500 open/close/slam cycles plus partial-latch and vibration cycles; log every wake and CAN frame | At most one accepted transition per real opening; while parked and closed, zero CAN wake-ups |
| Debounce boundary test | HIL pulse trains of 1-100 ms, 1000 randomised bounces | Pulses below 80 ms never wake the ECU; a stable 80 ms or longer open is accepted and latency stays within the door-open detection requirement |
| Contradiction test | Hold latch "open" while secondary channel stays "closed" | No network wake; DTC set after fault timer; state remains closed; DTC clears after repair |
| Regression | 24 h CAN trace and ECU state log; UDS `0x14` then re-read `0x19` | No `U0140` re-occurrence; no wake burst; sleep/wake cycles as designed |

## Prevention

- **Requirement:** add a signal-quality requirement for the latch switch (maximum bounce over temperature, voltage and life; wake debounce and qualification) and a parked wake-rate requirement of zero unplanned wakes. Link it to the next free `REQ-BODY-DOOR-NNN` ID.
- **Scenario:** add a wake-up regression scenario to the body scenario catalogue (next free `SCN-BODY-DOOR-NNN`): vehicle parked, all doors closed, key away, bounce injected on one latch input for 60 s; expected no CAN wake, no DTC, wake counter unchanged.
- **Design rule:** every local wake pin must have hardware or software qualification; an unconfirmed local event must never wake the network; use EcuM wake validation; persist wake-reason counters for field diagnosis.
- **FMEA / review checklist:** review every wake source for stuck-active, floating and bounce failure modes; check that the debounce value is derived from switch supplier data (bounce over temperature and lifetime), not copied from an older platform.
- **Supplier data:** require latch-switch bounce characterisation over the full temperature range and lifetime, including aged and cold switches, as part of the door-module DVP.
The wake-qualification and partial-networking prevention rules correspond to `W2-024`, `G5-005`, `G5-008` and `W3-045` on NM coordination, BCM load control and bus-load/restbus validation.

## Affected Versions

Door-module software 2.1.0 to 2.3.4 **(Task.md example)**. Fix assumed in the next release, 2.4.0 **(illustrative - confirm against the release note)**. Hardware not affected; earlier software is not reported with this pattern.

## Sources

- Task.md (`../../Task.md`, local-only) - problem-solving knowledge-base example (symptoms, root cause, 20 ms -> 80 ms debounce, 72 h sleep-current test, 500-cycle latch test, affected versions); accessed 2026-12-25.
- [OBD2-ELM327 - U0140 Lost Communication With Body Control Module](https://obd2-elm327.com/u0140-obd2-code-trouble-failure) - U0140 is a generic network DTC stored by receiving nodes (e.g., engine ECU, cluster, gateway), not by the BCM; accessed 2026-12-25.
- [AUTOSAR SWS ECU State Manager (fixed state machine), R4.3.1](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - wake-up validation and sleep/shutdown behaviour; accessed 2026-12-25.
- [AUTOSAR SWS Communication Manager, R21-11](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf) - EcuM wake-up indication, communication allowed and channel life cycle; accessed 2026-12-25.
- [AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) - NM PDU keep-awake and bus-sleep behaviour referenced by the network trace; accessed 2026-12-25.
