# Problem Pattern: Quiescent current drain from LIN node not sleeping

## Problem ID

PP-BODY-006

## Domain

Body / Cross-cutting power management - LIN cluster sleep/wake, partial-network request and ECU quiescent current

## Symptoms

- Parked vehicle battery drains over days or weeks. After the sleep timeout the measured battery current is far above the vehicle target (e.g., 80-300 mA measured vs a target of 20-50 mA - **(illustrative)**, use the project target).
- The LIN bus does not become idle: the master keeps sending the schedule, or the bus is held dominant, or wake traffic appears periodically although nobody uses the vehicle.
- One or more LIN slaves (door mirror, rain/light sensor, seat switch module, wiper, HVAC flap, door module) or the BCM stays awake; pulling the LIN connector or the fuse of a node drops the current to normal.
- The current stays high only when a specific partial function was active last (e.g., seat/mirror adjustment, approach lighting, a CAN partial-network request from another ECU) or when a local switch/wake line is stuck.
- No DTC is stored, or only generic U-codes; gateway logs show the partial network or communication channel still requested after the vehicle should be asleep.
- The failure can be intermittent: it disappears after a battery disconnect or after a particular wake cycle and returns after the next occurrence.

## Context

- Body / vehicle electrical power management. The BCM is LIN master and connects several LIN slaves; the BCM and gateway are also on CAN. Network management runs with AUTOSAR ComM, EcuM, CanNm and BswM; partial networking (PNC) is a CAN mechanism (CanNm partial networking / selective-wake CAN transceivers). LIN itself does not define partial networking; the drain appears when a ComM partial network cluster or channel request keeps the LIN master awake and the LIN schedule running.
- Sleep state: vehicle locked, ignition off, all wake sources quiet, after the sleep timeout (e.g., 30-60 min - **(illustrative)**), 12 V battery, vehicle parked.
- LIN sleep rules: the master stops the schedule and sends the Go-to-Sleep command (diagnostic master request frame ID 60 / 0x3C, first data byte 0x00, remaining bytes 0xFF); slaves must be prepared to sleep after about 4 s of bus inactivity and must transition no later than 10 s after bus inactivity ([Twincomm - LIN Sleep and Wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) citing LIN 2.1; [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - normative). A wake-up request is a dominant pulse of 250 us to 5 ms ([Twincomm](https://twincomm.nl/en/know-how/lin/sleepmode/); [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - normative).
- Physical layer: LIN is a single-wire bus with a master pull-up (typically about 1 kOhm in series with a diode) and slave pull-ups (typically about 30 kOhm in series with a diode) **(typical LIN 2.x physical layer values; see LIN 2.2A and [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf))**. The series diodes are intended to prevent reverse current from the bus into an unpowered node.

## Root Cause

One or a combination of the following keeps the LIN cluster or a single node out of sleep:

1. **Master never releases the LIN channel.** A ComM user still requests communication: an application SWC with an open request, an active diagnostic session/tester-present, a DTC/NvM job or retry loop, or a BswM rule that never reaches the sleep state. The BCM keeps scheduling LIN frames, so the bus never becomes idle and the Go-to-Sleep command is never sent.
2. **Partial-network (PNC) mapping error.** A CAN partial network that does not need any LIN function is mapped to the LIN channel/PNC cluster in ComM, or the PNC filter mask is wrong. CAN NM/PNC traffic from another function then keeps the BCM's LIN channel in full communication, or a selective-wake CAN transceiver wakes the ECU on unrelated NM PDUs. The result is a permanently awake LIN cluster while the CAN bus itself sleeps correctly. AUTOSAR CanNm carries partial-network information in NM PDUs and applies a PNC filter algorithm ([AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf), section 7.11 - normative); ComM handles PNC wake-up indications ([AUTOSAR SWS Communication Manager, R21-11](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf) - normative).
3. **Slave local wake source stuck or not qualified.** A slave's local wake pin (e.g., WAKE_N, ignition or switch input) is floating, held active by a stuck switch or moisture leakage, or re-enabled before sleep. The slave wakes, draws current and may drive the bus dominant, waking other nodes; without wake-up validation it never returns to sleep. AUTOSAR EcuM provides wake-up validation and sleep/shutdown states for this purpose ([AUTOSAR SWS ECU State Manager, R4.3.1](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - normative).
4. **LIN bus fault / missing dominant timeout.** A short to ground, a transceiver with TxD stuck low without a dominant-state timeout, or missing/incorrect termination holds the bus dominant or generates continuous wake pulses. Every LIN transceiver that sees the dominant bus wakes or stays in receive mode.
5. **Transceiver / SBC not in low-power mode or reverse feed.** The transceiver or system basis chip stays in normal/stop mode because enable/inhibit is held, or the ECU quiescent current is high in its low-power mode. An unpowered LIN slave can be back-fed through the bus if the series diode is missing or the node loses ground, drawing leakage or keeping a partial domain alive. For reference, an automotive SBC with active wake sources is specified at typically 60 uA in stop mode and 30 uA in sleep mode ([Infineon - SBC FAQ for automotive ECU design](https://www.infineon.com/product-information/sbc-for-automotive-ecu-design) - vendor); a node sitting in normal mode draws milliamperes.
6. **Ordering race at shutdown.** The ECU enters sleep before NvM shutdown writes or warning/handshake frames finish, or a pending wake event aborts the sleep sequence repeatedly (EcuM wake-up validation/abort path), so the LIN master restarts the schedule each time.

## Detection

1. **Vehicle sleep-current measurement.** Install a calibrated shunt or current logger in series with the battery negative (or use an OEM measurement adapter) and log for at least 24 h, 72 h for sign-off, covering the mA and uA range with sufficient sample rate to see wake pulses (e.g., 1 kHz - **(illustrative)**). Record average current, cumulative Ah, pulse pattern and the moment the vehicle was locked. Compare with the variant sleep-current target.
2. **Isolate the consumer.** Use fuse-box current measurement (voltage drop across fuses) or pull fuses one at a time; disconnect the LIN plug of suspect slaves and observe the current step. A drop when a specific LIN slave or the BCM fuse is pulled localises the node.
3. **LIN bus analysis.** Scope the LIN line against ground and decode frames: is the bus recessive near battery voltage and dominant near 0 V? Does the master send the Go-to-Sleep command (ID 0x3C, data 00 FF ... FF) and then stop? Is there a continuous schedule, periodic wake bursts, or a stuck dominant? Measure the bus idle time and compare with the 4-10 s sleep window.
4. **ECU state and wake source readout.** Read wake-reason/last-wake-source counters, ComM channel state, EcuM state, PNC state and sleep counters through debug trace or UDS DIDs; read DTCs with `0x19`. In the gateway log, check whether CAN NM/PNC requests are still active and whether the PNC mask matches the LIN cluster mapping.
5. **Pin-level checks.** Measure the slave WAKE_N pin, transceiver enable/inhibit and TxD, SBC mode pins, and the LIN line current into each node. With a slave unpowered, check for reverse feed via the LIN pin. Check pull-up values and series diodes against the LIN physical layer.
6. **Bench reproduction.** Connect the suspect ECU to a LIN tester and supply; command Go-to-Sleep and measure time to sleep and sleep current. Inject a valid wake pulse (250 us-5 ms), a too-short glitch, a stuck WAKE_N pin and a blocked Go-to-Sleep frame. On HIL, simulate unrelated and mapped CAN PNC bits and verify whether the LIN cluster wakes and sleeps.
7. **Corner conditions.** Repeat current and wake measurements at supply corners (e.g., 9 V, 13.5 V, 16 V) and temperature corners (e.g., -40 degC, +25 degC, +85 degC - **(illustrative)**); leakage and wake thresholds vary.

## Solution

1. **Master sleep sequence.** When the LIN channel is released, stop the schedule and send the Go-to-Sleep command (ID 0x3C, data 0x00 0xFF ... 0xFF) as defined for LIN 2.x; verify that slaves actually sleep. Fix every ComM request that never releases (SWC requests, Dcm/tester-present timeout, Dem/NvM retry loops) and add a bounded wake-without-function timeout: if no valid function requests communication after wake, release the channel and return to sleep.
2. **Fix PNC and network-management mapping.** Map the LIN cluster/channel only to partial networks that really use LIN functions; verify PNC filter masks and wake-up sources so unrelated CAN NM PDUs do not wake the BCM or the LIN cluster. Use selective-wake CAN transceivers with correct PNC masks where partial networking is required (AUTOSAR CanNm PN and ISO 11898-6 selective wake background - [AUTOSAR SWS CAN Network Management](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf), [Selective Wake and Partial Networking (ISO 11898-6)](https://icnavigator.com/technology/automotive-fieldbuses-can-lin-flexray/selective-wake-partial-networking-iso-11898-6)). Verify that CAN NM timeout/bus-sleep and PNC release lead to LIN channel release and slave sleep.
3. **Slave wake qualification.** In sleep, enable only the wake sources required for the function. Configure the local wake pin with a defined pull-up/pull-down and debounce, clear pending wake flags before sleep, and validate every wake through EcuM wake-up validation; if the wake reason is not valid, go back to sleep without driving the bus dominant or waking the network.
4. **Transceiver and SBC low-power mode.** Ensure the slave and master transceivers enter sleep/standby after Go-to-Sleep/bus idle, and that the SBC enters its lowest mode with only the needed wake sources active; check that inhibit/enable pins are released. Budget the sleep current using vendor values (e.g., the Infineon SBC FAQ figures above - vendor).
5. **Bus and hardware robustness.** Add or verify transceiver dominant-state timeout on TxD. Verify LIN termination (master pull-up and slave pull-ups with series diodes), connector and harness integrity, and the absence of shorts to ground. Ensure unpowered nodes cannot be back-fed through the LIN line (blocking diode in the termination, no leakage path via ESD/clamp diodes); verify the ground connection of each node.
6. **Shutdown ordering.** Complete NvM writes, LIN sleep command and transceiver sleep in the defined order before removing ECU power; ensure pending wake events cannot abort the sleep sequence in a loop (check EcuM wake validation flow and BswM rules). Budget total vehicle quiescent current across all ECUs, not only the BCM.

## Verification

| Test | Setup | Pass criterion |
|---|---|---|
| 72-hour vehicle sleep-current test | Vehicle locked, key far away, 25 degC plus one cold and one hot corner **(illustrative)**; calibrated shunt/logger; 72 h | Average current at or below the vehicle target; no periodic wake bursts; cumulative Ah within budget; no DTC |
| Per-node sleep current | Measure each LIN slave and the BCM individually in sleep at 12 V and at 9 V / 16 V | Every node within its allocated quiescent-current budget; sum within vehicle budget |
| LIN sleep/wake cycle test | 1000 cycles: Go-to-Sleep command -> sleep -> wake by valid dominant pulse (250 us-5 ms) -> sleep; measure time and current | Slaves sleep after the Go-to-Sleep command or bus idle (about 4 s, no later than 10 s per LIN 2.x); valid wake pulse wakes; too-short glitches are filtered; current returns to budget after each cycle |
| PNC regression on HIL | Simulate CAN NM PDUs with unrelated PNC bits and with mapped PNC bits; release PNC; let NM time out | LIN cluster stays asleep for unrelated PNC; wakes and sleeps correctly for mapped PNC; no permanent channel request |
| Fault injection | WAKE_N stuck low/open, LIN short to ground/open, missing termination, blocked Go-to-Sleep frame, transceiver TxD stuck | No permanent wake storm; bounded recovery or defined DTC; current returns to budget after fault removal |
| Reverse-feed test | Unpower each LIN slave in turn; measure current through the LIN line and node leakage | No back-feed path keeps the node alive or exceeds the leakage budget |
| Temperature / voltage corners | -40 / +25 / +85 degC **(illustrative)**; 9 V / 13.5 V / 16 V | Sleep current within budget and sleep/wake behaviour unchanged at all corners |

## Prevention

- **Requirements:** define a quiescent-current budget per ECU and per LIN cluster plus the vehicle target, a sleep/wake behaviour requirement (Go-to-Sleep, bus-idle sleep, wake pulse qualification) and a PNC mapping requirement. Use the next free `REQ-BODY-SYS-NNN` ID.
- **Design rule:** the LIN master must send Go-to-Sleep and stop the schedule before power-down; the slave must enter sleep on command or bus idle; every wake source must be qualified and bounded; transceiver/SBC low-power modes and their currents are part of the power budget; LIN terminations include series diodes; dominant timeout is mandatory; no unbounded retry loop may hold a ComM request.
- **Review checklist / FMEA:** enumerate all ComM requesters and PNC mappings; verify PNC filter masks against the LIN cluster; check every wake pin for stuck/floating failure modes; check shutdown ordering of NvM, LIN sleep and transceiver sleep; check reverse-feed paths.
- **Tests:** keep the 72 h vehicle sleep-current test, per-node current measurement, 1000 LIN sleep/wake cycles, PNC regression and wake-pin fault injection in the DVP and HIL regression suite. Document the measurement method (shunt location, sample rate, duration, temperature, battery SoC).
- **Scenarios and diagnostics:** add a parked-vehicle sleep-current / PNC wake regression scenario to the body scenario catalogue (next free `SCN-BODY-SYS-NNN`); provide service DIDs for last wake source, ComM channel state and sleep counter to speed up field diagnosis.
LIN schedule stop, PNC mapping correction and wake validation trace to `W2-024`, `G4-019`, `G5-005` and `W3-045` on partial networking, quiescent current and network supervision.

## Affected Versions

BCM software 5.0.0 to 5.1.2 (PNC-to-LIN mapping and LIN sleep sequence) and LIN slave software 5.0.0 to 5.1.2 (wake pin qualification, transceiver sleep mode); fixed in software 5.2.0 (Go-to-Sleep sequence, corrected PNC mapping/filter mask, wake-up validation, transceiver/SBC sleep configuration) **(illustrative - replace with incident data)**. Hardware revision with corrected LIN termination/series diodes required for the reverse-feed fix.

## Sources

- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - go-to-sleep command, wake-up signal (250 us-5 ms), bus-idle sleep timing and physical layer (normative specification); accessed 2026-12-25.
- [Twincomm - LIN Sleep and Wake-up functionality](https://twincomm.nl/en/know-how/lin/sleepmode/) - Go-to-Sleep frame ID 60 (0x3C) with first data byte 00 and remaining FF, wake pulse 250 us-5 ms, sleep after about 4 s bus idle and no later than 10 s; accessed 2026-12-25.
- [Texas Instruments SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf) - LIN transceiver wake-up, dominant timeout and physical layer (vendor); accessed 2026-12-25.
- [AUTOSAR SWS Communication Manager, R21-11](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf) - channel life cycle, EcuM wake-up indication and PNC wake-up indication; accessed 2026-12-25.
- [AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) - section 7.11 partial networking, PNC PDU filter algorithm; accessed 2026-12-25.
- [AUTOSAR SWS ECU State Manager (fixed state machine), R4.3.1](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - wake-up validation and sleep/shutdown states; accessed 2026-12-25.
- [AUTOSAR Explanation of Mode Management Guide, R22-11](https://autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_EXP_ModeManagementGuide.pdf) - ComM/BswM/EcuM interaction and partial network cluster shutdown; accessed 2026-12-25.
- [Infineon - System basis chip (SBC) FAQ for automotive ECU design](https://www.infineon.com/product-information/sbc-for-automotive-ecu-design) - example SBC quiescent current in stop and sleep modes (vendor); accessed 2026-12-25.
- [iCNavigator - Selective Wake and Partial Networking (ISO 11898-6)](https://icnavigator.com/technology/automotive-fieldbuses-can-lin-flexray/selective-wake-partial-networking-iso-11898-6) - CAN selective wake/partial networking background; accessed 2026-12-25.
- [Intepro Systems - ISO 16750-2 supply-voltage codes](https://inteprosystems.com/insights/iso-16750-2-supply-voltage-codes/) - 12 V Code C range 9-16 V (ISO 16750-2:2023 Table 3); accessed 2026-12-25.
