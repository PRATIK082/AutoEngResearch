# Problem Pattern: Wiper LIN stall or unexpected stop

## Problem ID

PP-BODY-005

## Domain

Body / Wiper and Washer - LIN-controlled wiper motor, stall detection and park-position fail-safe

## Symptoms

- Wipers stop mid-sweep on the windshield, or stop short of the park position, during heavy snow, ice or a frozen blade; after an ignition cycle or a few minutes they may work again or resume in the wrong position.
- The wiper motor (LIN slave) stops responding on the LIN bus; the BCM stores a LIN no-response / wiper motor fault DTC, or no DTC is stored and the motor simply remains silent.
- The wiper fuse is intact and the motor runs on a bench; after freeing the blades the wipers may work but the park position is offset or the motor needs a relearn.
- The failure appears only with a smart LIN wiper motor, not with a relay-controlled motor; it is more likely at low battery voltage, in cold weather with stiff grease, or after a LIN harness/connector repair.
- Sometimes the wipers stop for a few seconds and resume without driver action, which points to thermal/overcurrent protection or a LIN timeout/retry race rather than a blown fuse.

## Context

- Body / Wiper and Washer. The BCM is the LIN master and schedules the wiper motor LIN frames; the wiper motor is a LIN slave with integrated electronics, a DC motor and a Hall-effect park/position sensor. Hall-effect position sensing is common in body motors including wipers ([TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089); [Lincoln Town Car wiper principles](https://charm.li/Lincoln/2010/Town%20Car%20V8-4.6L/Repair%20and%20Diagnosis/Wiper%20and%20Washer%20Systems/Testing%20and%20Inspection/Initial%20Inspection%20and%20Diagnostic%20Overview/Principles%20Of%20Operation) - vendor/service information).
- Environmental triggers: snow load on the linkage, blades frozen to the glass, ice in the linkage, cold grease, low supply voltage (within or below the 9-16 V Code C range), or a damaged LIN wire/connector.
- System state: wiper active in low/high/intermittent mode, washer or service position; BCM may be in a network transition (wake-up, sleep preparation, low-voltage shutdown) when the fault occurs.
- LIN timing background: the master sends the header and the slave publishes its response; the LIN specification defines frame timing and a go-to-sleep/bus-idle mechanism but leaves application fail-safe behaviour to the nodes ([LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [TI SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf)). Motor parking on bus loss must therefore be designed and tested explicitly.

## Root Cause

- **Stall handling too late or missing.** Snow load or a frozen blade raises motor torque beyond the available torque. The integrated driver's overcurrent or thermal protection cuts the output without a defined stall state, or the stall threshold is set so high/late that the linkage stalls mid-sweep. After the load changes, the controller does not restart because the command state or position reference is lost.
- **Unsafe LIN-timeout behaviour.** When the BCM stops scheduling or the LIN path fails (loose connector, damaged wire, EMC, BCM reset, sleep entry), the motor slave holds its last command or cuts the motor immediately. It does not use the local park Hall sensor to finish the sweep and park. The BCM may also enter sleep or deactivate the LIN schedule while the wiper is away from park.
- **Park-position loss.** The park Hall sensor supplies the position reference. A missing Hall edge (connector, magnet gap, moisture) or loss of the position reference after a stall makes the motor stop at an arbitrary position; without a park edge the controller cannot re-synchronise and may abort.
- **Thermal protection without status.** Continuous snow load heats the motor; thermal shutdown silently disables the output. After cool-down the motor may resume unexpectedly or stay stopped, and no DTC or status is reported to the BCM.
- **BCM-side timeout handling.** The BCM detects the missing slave response but only flags a DTC; it does not retry the LIN command or instruct a park/limp-home action. Low-voltage shutdown can also stop LIN scheduling while the wiper is still away from park.

## Detection

1. **Reproduce the mechanical stall and capture signals.** On a bench or HIL with motor and linkage, apply a load torque/current limit or physically block the wiper at park, mid-sweep and the end stop; also test with frozen blades and simulated snow load. Probe motor current, the park Hall signal and the LIN bus, and log BCM commands and motor status frames.
2. **Separate stall from LIN loss.** During the capture, determine which event comes first:
   - stall/overcurrent/thermal cut with LIN still running, or
   - LIN frame loss/error with motor current still available.
   Disconnect the LIN wire (and separately pull the slave response) while wiping and observe whether the motor parks or stops in place. Measure the time from the last valid LIN frame to motor stop.
3. **LIN trace analysis.** Use a LIN analyser (LDF-based) to check schedule execution, missing slave responses, checksum/error frames, frame timing against the schedule, and whether the BCM keeps scheduling while the wiper is active and before sleep. Check the BCM LIN schedule state during wake/sleep and low-voltage transitions.
4. **Hall/park diagnosis.** Probe the park Hall signal through a full sweep and count edges. Disconnect or short the Hall sensor and check whether the motor detects the fault, parks, or stops unexpectedly. Read DTCs with UDS `0x19`: motor overcurrent, thermal protection, LIN timeout, Hall fault, park position not reached; clear with `0x14` and reproduce.
5. **Voltage and temperature corners.** Repeat stall and LIN-loss tests at 9 V, 12 V, 13.5 V and 16 V (ISO 16750-2 Code C range) and at cold/hot temperatures (e.g., -20 degC and +70 degC - **(illustrative)**). Check whether the stall threshold or park run fails at low voltage and cold grease.
6. **Sleep/wake race.** Command a wipe and immediately trigger sleep or a low-voltage shutdown; check whether the BCM waits for park confirmation before stopping the LIN schedule.

## Solution

1. **Slave fail-safe on LIN timeout.** When valid LIN frames are missing for a defined timeout derived from the LDF schedule (e.g., 3-5 missed frames or 250-500 ms - **(illustrative)**, confirm against the schedule), the motor drives a controlled park run using its local Hall sensor and then stops at park. Do not hold the last command and do not cut the motor mid-sweep while park can still be reached.
2. **Stall detection and recovery.** Detect a stall when no Hall edge/speed is seen while the output is driven for longer than a defined time (e.g., 300 ms-1 s - **(illustrative)**) or when current exceeds a time-limited threshold. On stall: cut or limit the drive, record a stall DTC/status, retry a bounded number of times (e.g., 2-3 retries at reduced duty - **(illustrative)**), and keep the park reference valid. Hand the fault status to the BCM through the LIN status frame.
3. **Thermal protection with status and controlled retry.** Keep a thermal model or driver temperature measurement, report thermal derating/protection to the BCM, and retry after cool-down at reduced speed only when the wiper is in a defined state. Do not silently resume at an unknown position.
4. **BCM timeout and sleep handling.** On missing motor status/response, retry the LIN command, command park/limp-home if the motor responds, and set the correct DTC if it does not. Never stop the LIN schedule or enter sleep while the wiper is away from park; delay sleep/shutdown until park is confirmed or a park timeout expires.
5. **Park reference robust to faults.** Re-synchronise position on every park Hall edge, validate Hall edge spacing, and handle Hall loss with a bounded park run then output off and DTC. Consider a second Hall edge or redundant park signal if the mechanism cannot guarantee park without the sensor.
6. **Harness and EMC measures.** Check LIN connector sealing, strain relief, termination and filtering; verify EMC immunity of the LIN harness and motor. These measures reduce LIN-loss triggers but do not replace the fail-safe behaviour above.

## Verification

| Test | Setup | Pass criterion |
|---|---|---|
| Stall from every position | Block wiper at park, mid-sweep and end stop; snow-load/torque profile; 100 cycles per position | Motor protects within the specified time, no overheating/damage; DTC/status set; after load removal wiper parks and resumes |
| LIN fault injection | Cut/disconnect LIN, suppress slave responses for 50 ms, 200 ms, 1 s, 5 s and 30 s; corrupt frames | Motor performs controlled park run and stops at park; BCM sets DTC; resumes when LIN is restored; no mid-screen stop |
| Hall sensor fault injection | Open/shorted Hall, missing edges, glitches | Fault detected; bounded park attempt or defined stop; correct DTC; no endless drive |
| Voltage and temperature matrix | 9 / 12 / 13.5 / 16 V; -20 / +23 / +70 degC **(illustrative)**; frozen blade and snow-load tests | Fail-safe behaviour unchanged; stall detection valid; park run works at cold/low voltage |
| Park-before-sleep | Command wipe then immediately request sleep/low-voltage shutdown | BCM waits for park confirmation or park timeout; wiper ends at park; no unexpected stop |
| Durability / regression | 10,000 wipe cycles; 5000 LIN sleep/wake cycles; park position repeatability | No park drift, no false DTC, correct park position; normal wipe unaffected |

## Prevention

- **Requirement:** add a fail-safe requirement for wiper control covering stalled motor, LIN timeout, Hall sensor loss and low-voltage shutdown, with defined park behaviour and times. Use the next free `REQ-BODY-WIP-NNN` ID.
- **Design rule:** a smart actuator with a local park sensor must be able to park itself when the bus goes silent; timeout values must be derived from the LDF schedule and validated; the BCM must not sleep while the wiper is away from park.
- **Scenario catalogue:** add scenarios for wiper stall in snow, LIN timeout during wiping, park Hall failure and low-voltage shutdown during wipe (next free `SCN-BODY-WIP-NNN` IDs).
- **DVP / HIL:** keep LIN cut, frame suppression, stall, Hall fault and low-voltage tests in the HIL regression suite; include snow-load/frozen-blade vehicle tests and EMC tests on the LIN harness.
- **Diagnostics and supplier alignment:** require freeze-frame data (position, current, supply, temperature, LIN status) for wiper motor faults; agree stall, thermal and park-on-timeout requirements with the motor supplier in the motor specification.
Bounded stall retry, park-before-sleep and Hall plausibility address `G5-005`, `G2-026`, `W2-029` and `W3-041` on body load control, hardware abstraction and boundary conditions.

## Affected Versions

Wiper motor LIN slave software 4.1.0 to 4.2.2 and BCM wiper control 1.7.0 to 1.7.4 (hold-last-command on LIN timeout, late stall cut-off, BCM sleep without park confirmation); fixed in wiper motor software 4.3.0 and BCM software 1.8.0 (park-on-LIN-timeout, stall detection with bounded retry, park-before-sleep) **(illustrative - replace with incident data)**. Hardware not affected.

## Sources

- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - LIN protocol, frame structure, go-to-sleep and wake-up mechanisms (normative specification); accessed 2026-12-25.
- [Texas Instruments SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf) - LIN transceiver special functions, wake-up, dominant timeout (vendor); accessed 2026-12-25.
- [Texas Instruments SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) - Hall-effect position sensing in body motors including wiper applications (vendor); accessed 2026-12-25.
- [Lincoln Town Car 2010 - Wiper and Washer Systems, Principles of Operation](https://charm.li/Lincoln/2010/Town%20Car%20V8-4.6L/Repair%20and%20Diagnosis/Wiper%20and%20Washer%20Systems/Testing%20and%20Inspection/Initial%20Inspection%20and%20Diagnostic%20Overview/Principles%20Of%20Operation) - Hall-effect sensor/magnet park position principle in a production wiper motor (service information); accessed 2026-12-25.
- [Intepro Systems - ISO 16750-2 supply-voltage codes](https://inteprosystems.com/insights/iso-16750-2-supply-voltage-codes/) - 12 V Code C range 9-16 V (ISO 16750-2:2023 Table 3); accessed 2026-12-25.
- [AUTOSAR Specification of LIN Driver, R3.1.5](https://autosar.org/fileadmin/standards/R3.1.5/CP/AUTOSAR_SWS_LIN_Driver.pdf) - LIN channel sleep/wake handling in AUTOSAR background; accessed 2026-12-25.
