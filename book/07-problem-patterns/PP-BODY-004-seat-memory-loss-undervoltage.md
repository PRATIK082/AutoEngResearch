# Problem Pattern: Seat memory position loss after undervoltage or battery disconnect

## Problem ID

PP-BODY-004

## Domain

Body / Seat and Comfort - seat memory, non-volatile storage and power-loss behaviour

## Symptoms

- After a battery disconnect (service, battery replacement), deep discharge, low-voltage crank or long parking, the driver-seat memory presets are lost or recall moves the seat to the wrong position. Mirror memory memory is often lost at the same time when it shares the seat module.
- Memory buttons 1/2/3 still work but drive the seat to a default or to the previous stored position; the seat may move unexpectedly at the next ignition-on.
- The memory LED may blink or a "memory not saved / normalization required" status appears; sometimes no DTC is stored at all, in other cases an NVM error, configuration-loss or undervoltage DTC is stored.
- Memory survives a normal, orderly key-off, but is lost when the battery is disconnected within seconds of key-off, or when the seat was moved shortly before the supply was cut.
- May occur only on some vehicles or some ignition-off timings, which points to a race between the save job and power loss rather than to a defective memory button or motor.

## Context

- Body / Seat and Comfort. The seat module (or BCM, depending on the vehicle) stores seat and mirror memory positions in NVM (EEPROM or DataFlash through the AUTOSAR NvM / Fee / Ea stack).
- Trigger events: battery disconnect for service or replacement, deep discharge, low-voltage crank, supply drop during shutdown, or abrupt power removal. The relevant standard supply profile for 12 V ECUs is the slow voltage decrease (0.5 V/min), reset-behaviour staircase (5% steps of U_Smin down to 0 V, at least 5 s per step) and micro interruptions (10 us to 2 s) defined in ISO 16750-2:2023, as summarised by [Intepro Systems](https://inteprosystems.com/standards/iso-16750-2-automotive-electrical-loads/) (ISO 16750-2:2023, sections 4.5.2, 4.6.1.2 and 4.6.2.2 per that summary - normative).
- Software 2.0.0 to 2.2.3 **(illustrative)** saves memory blocks only in the shutdown phase (NvM_WriteAll) and has a short shutdown budget compared with the EEPROM/Fee write time.
- Service documentation for some vehicles states that seat/mirror memory may be lost if the battery leads are disconnected for a long period (e.g., four weeks or longer) ([service document hosted by Flying Spares](https://flyingspares.com/amfile/file/download/file/48/product/31008) - vendor). This pattern addresses loss after a normal service disconnect or short undervoltage, which is an engineering defect, not the long-duration service case.

## Root Cause

- Seat position is kept in RAM and marked dirty, but is written to NVM only during the orderly shutdown procedure. AUTOSAR NvM defines the basic shutdown procedure as the `NvM_WriteAll` request, normally invoked by the BSW Mode Manager ([AUTOSAR SWS NVRAM Manager, R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) - normative). If battery power is removed or the supply collapses before `NvM_WriteAll` completes, the dirty RAM block is never committed.
- A battery disconnect is an abrupt loss of supply: there is no ignition-off warning and no time to run `NvM_WriteAll`. If the driver's last seat movement or memory change happened shortly before key-off, the newest data exists only in RAM and is lost.
- The shutdown time budget is shorter than the worst-case NVM write time. EEPROM/DataFlash write via Fee can take tens to hundreds of milliseconds per block and longer with retries or wear-leveling **(typical)**; without enough hold-up time or a brownout early warning the ECU resets mid-write.
- Incomplete write or reset during write can leave a block with a failed CRC or an invalid state. If the software falls back to defaults without a previous valid copy, the position is lost even if an older block was still intact.
- Contributing factors: no save-on-change (`NvM_WriteBlock` / `storeImmediate`), write-saving deferred to reduce EEPROM wear without a save-on-event design, mirror and seat positions saved under different strategies, and no supply-voltage monitoring to reject or complete writes near the undervoltage limit.

## Detection

1. **Bench reproduction.** Set memory positions, move the seat to make the RAM block dirty, then remove supply at defined offsets relative to key-off (e.g., 0, 50, 100, 200, 500 ms, 1 s, 2 s, 5 s - **(illustrative)**) and by a hard battery disconnect. Reconnect, read the stored positions and compare with the last stable position.
2. **Supply and shutdown timing.** Capture module supply voltage and shutdown current on an oscilloscope from key-off to reset, and measure the time from last seat movement to power loss. Measure the NvM write duration (debug trace or NvM job timestamps) and compare it with the remaining hold-up time.
3. **NVM state readout.** Read seat/mirror memory DIDs with UDS `0x22`, the NvM block status/error status (debug or DID) and DTCs with `0x19` (NvM job failed, CRC error, undervoltage, lost configuration). Check whether the ECU falls back to defaults or to an older valid copy.
4. **Voltage-profile injection.** Use a programmable supply to apply the ISO 16750-2 slow decrease (0.5 V/min), the reset-behaviour staircase and micro interruptions (10 us to 2 s), and a cranking profile. Record the reset voltage and whether the last memory change survives each profile.
5. **Write-cycle review.** Check whether any `NvM_WriteBlock` occurs on position change; if the block is only written in `NvM_WriteAll`, the pattern is confirmed even when the bench test passes with a long, orderly shutdown. Count actual NVM writes per movement cycle to assess endurance headroom.

## Solution

1. **Save on change plus shutdown fallback.** Trigger `NvM_WriteBlock` (or an RTE `storeImmediate` block) when a memory position is confirmed changed, instead of waiting for `NvM_WriteAll`. Keep `NvM_WriteAll` at shutdown as a final sync. Evaluate the configured immediate-job queue depth and block callback so that a job completion is visible to the application.
2. **Debounce and reduce writes.** Save only after movement stops and the position is stable (e.g., 1-2 s after the motor stops, or when the position changes by more than a threshold - **(illustrative)**), not while the motor is running. Write only blocks that are actually dirty. Use the Fee/FEE wear-leveling and block size appropriate for the expected update rate.
3. **Guarantee completion at power loss.** Monitor supply voltage through the SBC/ADC with a brownout early warning; when the supply falls below a threshold (e.g., 9 V - **(illustrative)**) start the final write of dirty blocks, and size hold-up capacitance for the worst-case write time plus margin. Keep the brownout reset threshold below the minimum write voltage and handle a reset during write explicitly.
4. **Startup recovery.** Use a CRC-protected block and either redundant copies or a previous-valid-block fallback (NvM block redundancy / dataset management). If the newest block is invalid, restore the previous valid position and raise a service-visible flag or DTC; never silently overwrite a valid older copy with defaults. AUTOSAR NvM detects incomplete write operations to an NV block, which the recovery logic should use ([AUTOSAR SWS NVRAM Manager, R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf)).
5. **Validity flag and post-service behaviour.** Store a position-valid flag together with the position. If both copies are invalid, mark the position invalid, require normalization and set a DTC; save seat and mirror positions in a coordinated way so one cannot be lost independently of the other.
6. **Power budget and timing.** Include the NVM write current and duration in the ECU power budget and shutdown timing. Document the battery-disconnect behaviour in the service information, but do not rely on a memory saver as the fix.

## Verification

| Test | Setup | Pass criterion |
|---|---|---|
| Power-cut matrix | At least 50 randomised supply cuts **(illustrative)** before, during and after the NVM write and during shutdown; 0-5 s after key-off offsets | After reconnect the position equals the last stable saved position or a previous valid position; no corrupted block, no silent default |
| Battery disconnect | Disconnect battery 1 min and 24 h after saving; reconnect | Saved positions retained and recall accurate |
| ISO 16750-2 supply profiles | Slow decrease 0.5 V/min; reset staircase (5% steps of U_Smin, >= 5 s per step); micro interruptions 10 us-2 s; cranking | Memory retained or a DTC/flag raised as specified; no data corruption; reset behaviour documented |
| Write endurance | 10,000 save events **(illustrative)** or the project lifetime model, at temperature corners | No EEPROM/Fee write failure; wear within budget; read-back check passes |
| Startup and diagnostics | 1000 ECU resets during write on HIL fault injection **(illustrative)**; DTC read/clear | Correct DTC and fallback behaviour; DTC clears after service; no unintended seat movement on startup |

## Prevention

- **Requirement:** specify memory persistence under defined supply-loss and disconnect scenarios (e.g., last stable position retained across battery disconnect and ISO 16750-2 reset/interruption profiles; tenure and write-cycle target). Use the next free `REQ-BODY-SEAT-NNN` ID.
- **NVM design rule:** user-configurable state uses save-on-change with write completion, a shutdown fallback and a brownout early warning; choose explicitly between immediate and shutdown writes for every NvM block in the design record; document hold-up time and write duration.
- **Architecture:** define where shared mirror/seat memory lives and ensure both update consistently; include NVM write in the ECU shutdown sequence and power budget.
- **Scenario:** add a battery-disconnect and undervoltage scenario to the body scenario catalogue (next free `SCN-BODY-SEAT-NNN`): save memory, disconnect supply at the worst-case moment, reconnect, verify recalled position.
- **Validation:** add the power-cut matrix, ISO 16750-2 supply profiles and startup recovery tests to the seat-module DVP and HIL regression suite; include power loss during NVM write in the FMEA.
Save-on-change plus `NvM_WriteAll` fallback and brownout early warning respond to `W2-027`, `G4-019` and `W6-008` on persistency recovery and low-voltage transients.

## Affected Versions

Seat-module software 2.0.0 to 2.2.3 (shutdown-only `NvM_WriteAll` save, no hold-up or brownout early warning); fixed in seat-module software 2.3.0 (save-on-change for memory blocks, brownout early warning and hold-up sized for write time, redundant CRC-protected block) **(illustrative - replace with incident data)**. Hardware revision B or later provides the required hold-up capacitance. Mirror memory is affected where it shares the same seat-module software.

## Sources

- [AUTOSAR Specification of NVRAM Manager, R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) - `NvM_WriteAll` as basic shutdown procedure invoked by the BSW Mode Manager, `NvM_WriteBlock`, incomplete-write detection, block redundancy (normative AUTOSAR SWS); accessed 2026-12-25.
- [AUTOSAR NV Data Handling Guideline](https://autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_NVDataHandling.pdf) - NvBlockNeeds `storeImmediate` triggers `NvM_WriteBlock` through the RTE; accessed 2026-12-25.
- [AUTOSAR NvM overview (autoas)](https://autoas.github.io/as/doc/EN/NvM.html) - NvM_ReadAll at boot and NvM_WriteAll at shutdown with NvM_GetErrorStatus; accessed 2026-12-25.
- [Intepro Systems - ISO 16750-2 automotive electrical loads](https://inteprosystems.com/standards/iso-16750-2-automotive-electrical-loads/) - slow voltage decrease 0.5 V/min, reset staircase, micro interruptions 10 us-2 s (summary of ISO 16750-2:2023); accessed 2026-12-25.
- [Flying Spares service document (seat/mirror memory and battery disconnection)](https://flyingspares.com/amfile/file/download/file/48/product/31008) - example service note that seat/mirror memory may be lost after battery leads are disconnected for 4 weeks or longer (vendor/OEM service information); accessed 2026-12-25.
