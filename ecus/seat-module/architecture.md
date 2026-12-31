# ECU-BODY-SEAT Software Architecture

**ECU ID:** ECU-BODY-SEAT  
**Domain:** Body  
**Scope:** Software architecture, SWC allocation, interfaces, scheduling, resource allocation, startup/shutdown and diagnostic architecture for the seat control module.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](README.md), [Working Concept](working-concept.md), [Requirements Traceability](requirements-trace.md), [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md), [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md), [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 1. Architectural Overview

ECU-BODY-SEAT is an AUTOSAR Classic LIN-slave ECU. The application is split into four software components: motion/position control (`SWC-SEAT-POS`), memory and recall orchestration (`SWC-SEAT-MEM`), thermal comfort (`SWC-SEAT-HVAC`) and occupant/buckle interface (`SWC-SEAT-OCC`). All four communicate through the RTE; only `SWC-SEAT-POS` drives seat motors, and `SWC-SEAT-MEM` is the only component that requests automatic target motion. The BCM is the LIN master and the only network gateway to CAN FD ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [LIN-CIA specifications](https://www.lin-cia.org/specifications/), accessed 2026-12-25).

```mermaid
flowchart TB
    subgraph EXT["External peers and loads"]
        BCM["BCM LIN master and CAN FD gateway"]
        SW["Local switches: seat, memory, comfort"]
        MOTH["Seat motors, lumbar actuator and Hall sensors"]
        HEAT["Heater mats, NTC sensors, fans and massage pump"]
        OCCS["Occupancy pressure sensor and buckle switch"]
        TESTER["Diagnostic tester via BCM"]
    end

    subgraph ECU["ECU-BODY-SEAT: AUTOSAR Classic, LIN slave"]
        subgraph BSW["Basic software and CDD"]
            LINIF["LinIf, LinTp, LinSM"]
            DIAG["Dcm, Dem, FiM"]
            NVMB["NvM and EEPROM driver"]
            IOHW["IoHwAb, Adc, Pwm, Dio, Gpt"]
            PLAT["OS, WdgM, EcuM, SBC driver"]
            CDD["Hall capture and motor protection CDD"]
        end
        RTE["RTE"]
        subgraph APP["Application SWCs"]
            POS["SWC-SEAT-POS"]
            MEM["SWC-SEAT-MEM"]
            HVAC["SWC-SEAT-HVAC"]
            OCC["SWC-SEAT-OCC"]
        end
    end

    BCM <-->|"LIN 2.x frames: IF-SEAT-POS-002/003, IF-SEAT-MEM-002/003/004, IF-SEAT-HVAC-001/006, IF-SEAT-OCC-003/004"| LINIF
    TESTER -.->|"UDSonLIN via BCM"| BCM
    SW --> IOHW
    MOTH <-->|"H-bridge PWM and current sense, Hall pulses"| CDD
    HEAT <-->|"PWM, ADC NTC and current feedback"| IOHW
    OCCS <-->|"pressure sensor analog, buckle switch, sensor supply"| IOHW
    CDD <--> IOHW
    LINIF <--> RTE
    DIAG <--> RTE
    NVMB <--> RTE
    IOHW <--> RTE
    PLAT --> RTE
    RTE <--> POS
    RTE <--> MEM
    RTE <--> HVAC
    RTE <--> OCC
    MEM -->|"IF-SEAT-MEM-005 TargetMoveReq"| POS
    POS -->|"IF-SEAT-POS-007 AxisStateFeedback"| MEM
    OCC -->|"IF-SEAT-OCC-008 OccupancyComfortStatus"| HVAC
```

**Key architectural rules**

1. **Single motion authority.** Only `SWC-SEAT-POS` writes H-bridge PWM/direction outputs and Hall position state. `SWC-SEAT-MEM` requests automatic moves through `IF-SEAT-MEM-005`; manual switches and LIN jog requests are arbitrated inside `SWC-SEAT-POS`.
2. **Memory owns persistent records.** `SWC-SEAT-MEM` is the only writer of seat memory, current position, learned limits and calibration records through `IF-SEAT-MEM-006`; `SWC-SEAT-POS` reports position and faults to it.
3. **Comfort and motion separated.** `SWC-SEAT-HVAC` owns heater/fan/massage PWM and NTC acquisition; it cannot write motion variables or seat-memory records. `SWC-SEAT-OCC` only reports occupant/buckle status and the comfort interlock.
4. **Safe defaults at the boundary.** All actuator outputs have hardware pull-downs/off defaults; the watchdog and SBC can disable the output driver supply independently of the MCU (illustrative hardware assumption).
5. **Body-level occupancy only.** `SWC-SEAT-OCC` classification is illustrative and not a certified restraint OCS; it does not send airbag deployment/suppression commands (see [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md)).

## 2. SWC Inventory and Responsibilities

| SWC | Main responsibilities | Owned outputs | Key SWC requirements | Body requirements | Body scenarios |
|---|---|---|---|---|---|
| [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md) | Local switch scan/debounce; command arbitration; H-bridge PWM with soft start/stop; Hall counting; end-stop learning; stall, over-current and adaptive current limit; anti-pinch reversal; lumbar drive; safe stop | Motor PWM/direction/enable, motor current limits, axis position state, fault status | `REQ-SEAT-POS-001` to `REQ-SEAT-POS-018` | `REQ-BODY-SEAT-001`, `-002`, `-003`, `-010`, `-011`, `-015`, `-016`, `-022`, `-025` | `SCN-BODY-SEAT-001`, `-003`, `-011`, `-014`, `-016`, `-018`, `-019` |
| [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md) | Memory set handshake; profile record with CRC; A/B NVM persistence; boot/read validation; recall sequencing; inhibit; anti-clash/safe-position check; easy entry/exit; diagnostic write protection | Target-motion requests, NVM records, memory/vehicle-state supervision, memory status | `REQ-SEAT-MEM-001` to `REQ-SEAT-MEM-014` | `REQ-BODY-SEAT-004`, `-005`, `-010`, `-012`, `-013`, `-014`, `-017`, `-023`, `-025` | `SCN-BODY-SEAT-002`, `-012`, `-015`, `-016`, `-018`, `-020` |
| [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md) | Heating level arbitration; closed-loop PWM using NTC; soft start and voltage compensation; NTC diagnostics; over-temperature cut-off/latch; rate-of-rise and thermal model; heater current/stuck-on diagnostics; fan and massage control | Heater PWM, fan PWM, massage pump/valve outputs, comfort fault flags | `REQ-SEAT-HVAC-001` to `REQ-SEAT-HVAC-014` | `REQ-BODY-SEAT-006`, `-007`, `-008`, `-010`, `-018`, `-019`, `-020`, `-021`, `-024`, `-025` | `SCN-BODY-SEAT-004`, `-013`, `-017`, `-018`, `-020` |
| [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md) | Pressure sensor excitation/readout; buckle switch debounce; body-level classification; plausibility and fault detection; status reporting to BCM/restraint gateway; calibration protection; comfort interlock | Occupancy/buckle status frames, validity/health flags, HVAC occupancy interlock | `REQ-SEAT-OCC-001` to `REQ-SEAT-OCC-014` | `REQ-BODY-SEAT-008`, `-009`, `-010`, `-024`, `-025` | `SCN-BODY-SEAT-005`, `-020`, `-014` |
| Platform BSW/CDD (not an application SWC) | LIN slave stack, UDS diagnostics, Dem event memory, NvM/EEPROM, OS, watchdog, SBC supply monitoring, Hall capture and hardware shutdown supervision | Actuator driver enable, reset, LIN state, NVM service, DTC storage | `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-HVAC-012` | `REQ-BODY-SYS-001` to `REQ-BODY-SYS-015`, `-020` to `-023`, `-027`, `-029` | `SCN-BODY-SYS-002`, `-003`, `-005`, `-007`, `-012`, `-013`, `-020`, `-022`, `-027`, `-029` |

## 3. Interfaces and Signal Map

### 3.1 Interface catalogue

| Interface ID | Interface / signal | Provider -> Consumer | Data / type | Period / event | Timeout or validity | Notes |
|---|---|---|---|---|---|---|
| IF-SEAT-POS-001 | Local adjustment switch inputs | Seat switch panel -> SWC-SEAT-POS | 8-bit per-axis direction vector (fore/aft, height, recline, tilt, lumbar up/down, spare) | 5 ms scan, 20-50 ms debounce (illustrative) | Switch active > 30 s treated as stuck (illustrative) | Hardwired DIO; active-low inputs with pull-up |
| IF-SEAT-POS-002 | LIN Rx `SeatPosCmd` | BCM -> SWC-SEAT-POS | Frame with message counter, checksum, request source, axis/direction or target mode, enable/inhibit bits | Event or 50 ms cyclic (illustrative) | 200 ms command-loss timeout (illustrative) | Validated before motion; invalid/out-of-range rejected; see `REQ-SEAT-POS-014` |
| IF-SEAT-POS-003 | LIN Tx `SeatPosStatus` | SWC-SEAT-POS -> BCM | Per-axis position counts, moving/idle/blocked flags, normalisation status, active fault code index, supply state | 50 ms or on change (illustrative) | BCM timeout 500 ms (illustrative) | Published to BCM for HMI/cluster and body status |
| IF-SEAT-POS-004 | Hall sensor inputs | Motor-mounted Hall sensors -> SWC-SEAT-POS (CDD/timer) | Per-axis square-wave pulse train, timer capture/GPIO interrupt | Edge event | Pulse-loss window 200 ms, missing-pulse detection within 300 ms (illustrative, aligned with `REQ-BODY-SEAT-015`) | Direction inferred from commanded H-bridge polarity |
| IF-SEAT-POS-005 | Motor drive outputs and current sense | SWC-SEAT-POS <-> H-bridge drivers | Per-axis PWM duty 0-100 %, direction, enable; ADC motor current per axis | 10 ms control loop; PWM 20-25 kHz (illustrative) | Current out of range for 100 ms -> fault | Hardware over-current/thermal shutdown plus software monitoring |
| IF-SEAT-POS-006 | Supply and board temperature sense | SBC/ADC -> SWC-SEAT-POS | Filtered KL30 voltage, board temperature | 10 ms | Out of 9-16 V window flagged; stop thresholds below 9 V / recover above 9.5 V (illustrative) | Shared by all SWCs through RTE/IoHwAb |
| IF-SEAT-POS-007 | `AxisStateFeedback` | SWC-SEAT-POS -> SWC-SEAT-MEM | Per-axis signed position counts, moving flag, target-reached flag, limit-learned flag, fault code | 10 ms or event | Stale if not refreshed for 100 ms (illustrative) | Internal RTE interface; supports recall sequencing and abort |
| IF-SEAT-POS-008 | Motion DTC events | SWC-SEAT-POS -> Dem | DTC ID `B1B01`-`B1B05` plus snapshot values (position, current, Hall count, supply, temperature) | Event | Event queued until Dem confirms | Uses Dem event API via RTE/BSW; DTCs illustrative |
| IF-SEAT-POS-009 | Diagnostic actuator control request | Dcm -> SWC-SEAT-POS | 0x2F input/output control or 0x31 routine request with session, security-access and stationary flags | Event | Time-limited 5 s per request (illustrative); abort on session drop | Only accepted in extended session + SecurityAccess (0x27/0x29) with vehicle stationary; motion limits remain active |
| IF-SEAT-MEM-001 | Local memory switch inputs | Memory switch pack -> SWC-SEAT-MEM | Momentary set/M, slot 1, slot 2, slot 3 switch states (resistor ladder or discrete) | 5 ms scan, 20-50 ms debounce (illustrative) | Set-to-slot window 5 s (illustrative) | Local switches are optional if BCM sends `MemCmd` over LIN |
| IF-SEAT-MEM-002 | LIN Rx `VehState` | BCM -> SWC-SEAT-MEM | Vehicle speed, gear/Park, ignition/ACC state, driver door open/ajar, easy-entry enable, remote recall request source, message counter/checksum | 50-100 ms cyclic (illustrative) | 500 ms timeout; missing/invalid speed or gear treated as not stationary | Safety-relevant state; `REQ-SEAT-MEM-005`, `REQ-SEAT-MEM-010`; body requirement `REQ-BODY-SEAT-014` |
| IF-SEAT-MEM-003 | LIN Rx `MemCmd` | BCM -> SWC-SEAT-MEM | Recall slot, store slot, personality/key recall request, abort, message counter/checksum | Event or 100 ms cyclic (illustrative) | 500 ms timeout (illustrative) | Rejected when not stationary in Park or when request is malformed |
| IF-SEAT-MEM-004 | LIN Tx `MemStatus` | SWC-SEAT-MEM -> BCM | Active/last slot, store/recall/easy-entry state, recall result, NVM health, message counter | 100 ms or on change (illustrative) | BCM timeout 500 ms | Status for HMI/chime; `REQ-SEAT-MEM-011` |
| IF-SEAT-MEM-005 | `TargetMoveReq` | SWC-SEAT-MEM -> SWC-SEAT-POS | Target position vector (signed counts per axis), move profile (max axes/speed), enable/abort, request ID | Event | Acknowledged via `IF-SEAT-POS-007`; abort if not acknowledged within 50 ms (illustrative) | Automatic recall/easy-entry path only; `REQ-SEAT-MEM-006` |
| IF-SEAT-MEM-006 | NVM record service | SWC-SEAT-MEM <-> NvM/EEPROM driver | Block read/write/CRC requests for seat memory, positions, limits, calibration and counters | Event / background | Read at boot target <= 50 ms; write timeout 200 ms (illustrative) | A/B record update sequence described in [working-concept.md](working-concept.md); `REQ-SEAT-MEM-003` |
| IF-SEAT-MEM-007 | Diagnostic memory service | Dcm -> SWC-SEAT-MEM | 0x22 read data by identifier, 0x2E write data, 0x31 routine (restore defaults, re-normalise, verify NVM) with security/session context | Event | Session drop or security timeout aborts routine | Write protection per `REQ-SEAT-MEM-012` and `REQ-BODY-SEAT-025` |
| IF-SEAT-MEM-008 | Memory DTC events | SWC-SEAT-MEM -> Dem | DTC IDs `B1B10`-`B1B12` with NVM block, CRC, sequence, voltage snapshot | Event | Event queued until Dem confirms | DTCs illustrative |
| IF-SEAT-HVAC-001 | LIN Rx `ComfortCmd` | BCM/HMI -> SWC-SEAT-HVAC | Heat level per zone (off/1/2/3), ventilation level (off/1/2/3), massage program/off, child-seat interlock mode, message counter/checksum | Event or 100 ms cyclic (illustrative) | 500 ms timeout -> all comfort outputs off (illustrative) | Local switches can also originate requests; seat module arbitrates |
| IF-SEAT-HVAC-002 | Local comfort switch inputs | Seat comfort switches -> SWC-SEAT-HVAC | Heat, ventilation, massage momentary inputs with LED feedback request | 10 ms scan, 30 ms debounce (illustrative) | Stuck input > 10 s ignored until release (illustrative) | Optional; see [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md) |
| IF-SEAT-HVAC-003 | NTC temperature inputs | Cushion/backrest NTC sensors -> SWC-SEAT-HVAC | ADC counts for each heater zone, converted to temperature | 10 ms sample, 100 ms control update (illustrative) | Out-of-range/open/short for > 1 s -> DTC and heater off | NTC example curve about 10 kOhm at 20 degC, 3 kOhm at 50 degC ([Honda DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf), accessed 2026-12-25) |
| IF-SEAT-HVAC-004 | Heater PWM drive and current sense | SWC-SEAT-HVAC <-> heater high-side driver | Per-zone PWM duty 0-100 %, enable, heater current feedback | 100 ms control; PWM 10 Hz-1 kHz (illustrative) | Current below open threshold or above over-current threshold for 100 ms -> fault | Hardware current limit/thermal shutdown; soft-start ramp 2 s (illustrative) |
| IF-SEAT-HVAC-005 | Ventilation fan drive and feedback | SWC-SEAT-HVAC <-> fan driver | Per-fan PWM duty / LIN fan command, fan current or tach feedback | 100 ms update; PWM 20-25 kHz (illustrative) | Stall/open load > 500 ms -> fault | Soft start; stall detection from current/tach |
| IF-SEAT-HVAC-006 | LIN Tx `ComfortStatus` | SWC-SEAT-HVAC -> BCM | Active heat/vent/massage level, zone temperature, derating/cut-off flags, fault summary, message counter | 100 ms or on change (illustrative) | BCM timeout 500 ms | HMI feedback; `REQ-SEAT-HVAC-013` |
| IF-SEAT-HVAC-007 | Massage pump/valve drive and feedback | SWC-SEAT-HVAC <-> pump/valve driver | Pump enable/PWM, valve solenoids, current feedback | 100 ms sequence tick, event | Stall/over-current > 500 ms -> pump off | Maximum continuous massage run 20 min (illustrative) |
| IF-SEAT-HVAC-008 | Supply and power-mode input | SBC/ADC and BCM -> SWC-SEAT-HVAC | KL30 voltage, ignition/ACC state via `ComfortCmd`/vehicle state, low-voltage flag | 10-100 ms | Low voltage below 9 V stops heaters/fans/pumps; recover above 9.5 V (illustrative) | No automatic comfort resume without new request |
| IF-SEAT-HVAC-009 | Comfort DTC events | SWC-SEAT-HVAC -> Dem | DTC IDs `B1B20`-`B1B26` with NTC ADC, current, duty, zone temperature snapshot | Event | Event queued until Dem confirms | DTCs illustrative |
| IF-SEAT-HVAC-010 | Diagnostic comfort actuator request | Dcm -> SWC-SEAT-HVAC | 0x2F/0x31 heater, fan or pump override with session/security/stationary context | Event | Time-limited 5 s (illustrative); thermal cut-off remains active | Secured, stationary interlock; `REQ-SEAT-HVAC-014` |
| IF-SEAT-OCC-001 | Pressure sensor analog interface | Occupancy pressure sensor -> SWC-SEAT-OCC | Sensor supply/excitation enable, sensor supply monitor, differential/ratiometric ADC raw value, sensor temperature | 20 ms sample (illustrative) | Out-of-range open/short thresholds debounced; sensor startup stabilisation 500 ms (illustrative) | Body-level occupancy sensor; `REQ-SEAT-OCC-001` |
| IF-SEAT-OCC-002 | Seat belt buckle switch input | Buckle switch -> SWC-SEAT-OCC | Discrete buckled/unbuckled state, open/short diagnostic | 10 ms scan, 20-50 ms debounce (illustrative) | Implausible state > 1 s -> DTC | Active-low switch with diagnostic bias |
| IF-SEAT-OCC-003 | LIN Tx `OccupancyStatus` | SWC-SEAT-OCC -> BCM / restraint gateway via BCM | Occupant class (empty/child restraint/pet/adult/unknown), validity/health, seat occupied, buckle state, message counter/checksum | 100 ms cyclic or on change (illustrative) | Consumer timeout 500 ms; stale value becomes UNKNOWN | Explicitly body-level, not certified OCS; `REQ-SEAT-OCC-004` |
| IF-SEAT-OCC-004 | LIN Rx `OccCtrl` / vehicle mode | BCM -> SWC-SEAT-OCC | Ignition/ACC, power mode, reporting enable, calibration request trigger, message counter/checksum | 100 ms cyclic or event (illustrative) | 500 ms timeout -> hold/clear reporting per config; DTC | Reject stale/replayed frames |
| IF-SEAT-OCC-005 | Occupant calibration NVM interface | SWC-SEAT-OCC <-> NvM/EEPROM driver | Empty/child/pet/adult thresholds, zero offset, temperature compensation coefficients, variant ID, CRC | Read at boot and calibration commit | Write verified by read-back; CRC mismatch -> calibration fault | Calibration record is separate from seat memory records |
| IF-SEAT-OCC-006 | Diagnostic calibration service | Dcm -> SWC-SEAT-OCC | 0x31 routines (zero/calibrate/verify) and 0x2E calibration writes with session/security/stationary context | Event | Routine timeout 10 s (illustrative); abort on session drop | Requires extended session + SecurityAccess 0x27/0x29; `REQ-SEAT-OCC-009` |
| IF-SEAT-OCC-007 | Occupancy DTC events | SWC-SEAT-OCC -> Dem | DTC IDs `B1B30`-`B1B35` with raw pressure, ADC, buckle state, supply voltage, temperature snapshot | Event | Event queued until Dem confirms | DTCs illustrative |
| IF-SEAT-OCC-008 | `OccupancyComfortStatus` | SWC-SEAT-OCC -> SWC-SEAT-HVAC | Occupant class, vacant/child-restraint/pet/adult/unknown, valid/health flag | 100 ms or on change (illustrative) | Invalid/missing for 500 ms -> HVAC uses conservative default (no OCC-dependent inhibit) | Internal RTE interface for comfort interlocks; `REQ-SEAT-OCC-010` |

### 3.2 LIN frame budget and signal ownership

The LIN schedule is illustrative; the BCM LIN master owns the schedule table (LDF). Each SWC exposes only the signals listed in its ports tables.

| LIN frame (illustrative) | Direction | Main signals | Publishing SWC | Cycle / trigger |
|---|---|---|---|---|
| `SeatPosCmd` | BCM -> seat | Adjust jog/target, enable/inhibit, request source, counter, checksum | BCM (consumer: SWC-SEAT-POS) | Event / 50 ms |
| `VehState` | BCM -> seat | Speed, gear/Park, IGN/ACC, driver door, easy-entry enable, counter, checksum | BCM (consumer: SWC-SEAT-MEM) | 50-100 ms |
| `MemCmd` | BCM -> seat | Recall/store slot, personality recall, abort, counter, checksum | BCM (consumer: SWC-SEAT-MEM) | Event / 100 ms |
| `ComfortCmd` | BCM/HMI -> seat | Heat/vent level, massage program, child-seat mode, counter, checksum | BCM/HMI (consumer: SWC-SEAT-HVAC) | Event / 100 ms |
| `OccCtrl` | BCM -> seat | Power mode, reporting enable, counter, checksum | BCM (consumer: SWC-SEAT-OCC) | 100 ms |
| `SeatPosStatus` | Seat -> BCM | Per-axis position, motion state, normalisation, fault index | SWC-SEAT-POS | 50 ms / event |
| `MemStatus` | Seat -> BCM | Slot state, recall/store/easy-entry result, NVM health | SWC-SEAT-MEM | 100 ms / event |
| `ComfortStatus` | Seat -> BCM | Active levels, zone temperatures, fault flags | SWC-SEAT-HVAC | 100 ms / event |
| `OccupancyStatus` | Seat -> BCM / restraint gateway | Class, presence, buckle, validity/health, counter, checksum | SWC-SEAT-OCC | 100 ms / event |

All LIN frames use the LIN 2.x enhanced checksum and a rolling message counter (illustrative application-level protection; LIN itself provides no sender authentication, [Murvay et al.](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf), accessed 2026-12-25). Diagnostic frames use UDSonLIN ([ISO 14229-7](https://www.iso.org/standard/81381.html); [LIN-CIA](https://www.lin-cia.org/specifications/), accessed 2026-12-25).

## 4. Scheduling and Task Model

The OS task layout is an illustrative AUTOSAR Classic mapping; actual periods and WCET budgets must be confirmed by timing analysis and the OEM software timing requirements.

| Task / ISR | Period / trigger | Priority (illustrative) | Active SWCs / BSW | Budget (illustrative) | Notes |
|---|---|---|---|---|---|
| Hall capture ISR | Hall edge event | High (ISR) | CDD -> SWC-SEAT-POS | < 20 us per edge | Counts pulses per axis; overflow and implausible-rate flags; no motor control in ISR |
| Motor current and PWM control | 10 ms | High | SWC-SEAT-POS, CDD | <= 1.5 ms WCET | Current filtering, adaptive limit, H-bridge duty update, stall/anti-pinch evaluation |
| Switch and sensor scan | 5 ms | High | SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-HVAC, SWC-SEAT-OCC | <= 0.5 ms WCET | Debounce counters for seat, memory, comfort switches and buckle |
| LIN receive/transmit handling | Frame event / 5-10 ms | Medium-high | LinIf, LinTp, Com; RTE update | <= 1 ms per frame | Frame validation, counter/checksum, timeout supervision |
| Thermal comfort control | 20 ms (ADC 10 ms) | Medium | SWC-SEAT-HVAC | <= 1 ms WCET | NTC filtering, heater/fan/massage sequencing, current monitoring |
| Occupancy classification | 20 ms sample, 100 ms report | Medium | SWC-SEAT-OCC | <= 1 ms WCET | Pressure filtering, plausibility, classification hysteresis |
| Status and reporting | 50 ms | Medium | SWC-SEAT-POS, SWC-SEAT-MEM, SWC-SEAT-HVAC, SWC-SEAT-OCC | <= 1.5 ms WCET | Prepare LIN Tx frames, position/status feedback |
| NVM background and diagnostic | 100 ms / event | Low-medium | SWC-SEAT-MEM, SWC-SEAT-OCC, NvM, Dcm, Dem | <= 2 ms per slice | A/B NVM writes, CRC read-back, DTC snapshot; never blocks motor stop path |
| Idle / sleep entry | Background | Low | EcuM, LinSM, OS | - | Enters sleep only when outputs off and NVM jobs finished/aborted |

**Timing and partitioning notes**

- **CPU load target:** peak application CPU load below 70 % (illustrative) with worst-case Hall interrupt rate plus all communications and motor/thermal control active; timing margin must be verified on target hardware.
- **ASIL partitioning:** safety-relevant motion/memory functions and QM comfort/occupancy functions run in separate OS applications with memory protection (MPU) where supported; shared RTE data are copied through explicit sender/receiver ports, and comfort tasks cannot write motion outputs or NVM seat-memory blocks (`REQ-BODY-SYS-026` in the [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)).
- **Watchdog supervision:** `WdgM` supervises motor-control, LIN supervision and safety-stop checkpoints (alive, deadline and logical supervision; illustrative) and triggers reset or hardware output disable on violation ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- **Data consistency:** position and fault status are published with sequence counters; multi-byte signals use RTE atomic copy or critical sections; NVM writes never run inside interrupt context.

## 5. Memory and Resource Allocation

| Resource | Allocation (illustrative) | Notes |
|---|---|---|
| Flash | Bootloader 24-48 KB; application 200-400 KB; calibration/parameter set 8-16 KB | Sizes depend on MCU family and diagnostic/OTA footprint; program/erase routines in bootloader |
| RAM | Application data 16-32 KB; stacks 4-8 KB; NVM/CRC buffers 2-4 KB | Stack high-water marking and runtime stack check in self-test |
| EEPROM / data flash | 8-32 KB with 2 x A/B seat memory records, occupant calibration record, comfort config, counters and DTC snapshot | Physical mapping and wear-levelling depend on device; NvM block layout in [working-concept.md](working-concept.md) |
| Motor resources | 1 H-bridge driver, 1 current-sense ADC channel, 1 Hall timer/GPIO and 2 PWM channels per axis (direction/PWM) | Up to 7 axes (illustrative: fore/aft, height front/rear or pair, recline, cushion tilt, lumbar, spare) |
| Heater resources | 2 high-side PWM channels (cushion/backrest) + 2 current-sense ADC + 2 NTC ADC per seat | Optional bolster/leg-rest zones on premium variants |
| Fan / massage / lumbar | 2 fan PWM + feedback, pump/valve outputs, lumbar H-bridge or high-side output | Shared 12 V actuator rail with fused distribution |
| Communications | 1 LIN transceiver with sleep/wake; no CAN FD controller | BCM routes CAN FD signals to LIN frames |
| Debug / production | Secured SWD/JTAG, test mode via UDS 0x10/0x31 and 0x2F | Debug locked in series life; EOL calibration of NTC, motor current and occupancy sensor |

## 6. Startup, Shutdown, and Mode Management

```mermaid
stateDiagram-v2
    [*] --> PowerOnReset
    PowerOnReset --> SelfTest: supply valid
    SelfTest --> Standby: self-test pass and NVM CRC valid
    SelfTest --> SafeStop: self-test fail or NVM both copies invalid
    Standby --> Sleep: no LIN wake and no local wake and timeout elapsed or SLEEP command
    Standby --> Run: valid LIN command and vehicle mode
    Sleep --> Standby: LIN wake or local switch wake
    Run --> SafeStop: fault or low voltage or watchdog
    SafeStop --> Standby: fault cleared and retest pass
    Run --> Sleep: LIN go-to-sleep and outputs off
```

- **Boot order:** supply/rail monitoring -> MCU reset release -> watchdog start -> RAM/ROM/stack self-test -> load and CRC-check NVM seat-memory and calibration records (A/B copy selection) -> initialise driver diagnostics and Hall inputs -> LIN slave initialisation (`LinSM`/`LinIf`) -> enter Standby -> on first valid LIN command or permitted local request enter Run. Target: LIN slave ready and first status frame within 100 ms after wake; NVM validation completes before any motion command is accepted (illustrative, aligned with `REQ-BODY-SYS-003`).
- **LIN slave state behaviour:** `LinSM` handles UNINIT, INIT, OPERATIONAL and SLEEP states; the BCM master sends the Go-To-Sleep command (frame ID 0x3C) and/or the bus remains idle for the LIN timeout before the slave enters sleep ([LIN-CIA specifications](https://www.lin-cia.org/specifications/), accessed 2026-12-25; engineering assumption for schedule parameters).
- **Shutdown order:** on Go-To-Sleep or vehicle sleep: stop all motors and comfort loads immediately -> mark automatic motion inhibited -> finish or safely abort pending NVM write (old copy remains valid) -> send final status if scheduled -> disable sensor excitation -> park actuator drivers off -> LIN transceiver sleep -> MCU stop/standby -> SBC low-power mode. Details and timing budgets are in [working-concept.md](working-concept.md).
- **Reset/watchdog recovery:** any reset returns outputs to their hardware-off state, reruns self-test and NVM validation, and never resumes motion or heating automatically; a new explicit user request is required. Reset cause is stored for diagnostics (`B1B40-49` illustrative).

## 7. Diagnostics and Error Handling Architecture

- **Diagnostic path:** tester -> BCM/gateway -> LIN/UDSonLIN transport -> `LinTp`/`Dcm` -> SWC diagnostic ports (`IF-SEAT-POS-009`, `IF-SEAT-MEM-007`, `IF-SEAT-HVAC-010`, `IF-SEAT-OCC-006`) -> service response. UDS services supported: 0x10, 0x11, 0x14, 0x19, 0x22, 0x27 (0x29 optional), 0x28, 0x2E, 0x2F, 0x31, 0x3E, 0x85; optional 0x34-0x37 for bootloader download ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25).
- **Event handling:** each SWC reports faults as Dem events with enable conditions, debounce and snapshot data; reactions are implemented in the detecting SWC and cross-checked by `FiM` if a function is inhibited. DTC healing requires a configured number of fault-free diagnostic cycles (illustrative: 3 cycles) and, for NVM/position faults, a successful normalisation or verified restore.
- **Access control:** 0x2E, 0x2F, 0x31, 0x11 and routine writes require extended session plus SecurityAccess 0x27 (or 0x29 Authentication when supported); actuator overrides additionally require vehicle-stationary and parking-brake/gear signals; rejected requests return a negative response and are counted/logged (`REQ-BODY-SEAT-025`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25).
- **Bus and timeout handling:** LIN frame timeout or checksum/counter failure is reported to the owning SWC; motion stops within 100-200 ms (illustrative), comfort loads switch off on `ComfortCmd` timeout, and occupancy status becomes UNKNOWN on `OccCtrl` loss or sensor fault. All timeout responses are defined in the SWC scenarios and in [working-concept.md](working-concept.md).
- **Error classes:** input invalid/out-of-range -> reject command/set DTC; sensor open/short -> latch affected function off; actuator over-current/open -> hardware+software shutdown; NVM failure -> fallback to A/B copy or safe degraded mode; internal self-test failure -> SafeStop with DTC `B1B40-49`.
- **Snapshot data:** supply voltage, board temperature, seat positions, motor currents, Hall pulse count/frequency, NTC ADC/temperature, heater duty/current, fan/pump current, occupant raw pressure, buckle state, vehicle speed/gear and active LIN error counters. Snapshot storage is separate from seat-memory records so a memory record fault cannot erase diagnostic evidence (engineering assumption).

## 8. Safety and Security Architecture

- **Safe state and hardware path:** all H-bridges disabled, heater/fan/pump drivers off, and output driver supply removable by SBC/watchdog (illustrative). Hardware over-current/thermal shutdown and the pad-integrated bimetal thermostat/thermal fuse are independent of software ([Webasto CARBONTECH manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), accessed 2026-12-25).
- **Safety mechanisms:** two-channel plausibility for motion commands (valid LIN frame + physical switch state + vehicle-state inhibit), Hall pulse-loss and current-based stall detection, adaptive current limit, watchdog with external reset, memory CRC/A-B redundancy, NTC open/short + rate-of-rise + thermal-model plausibility and hardware thermal cut-off. Each mechanism maps to requirements in the SWC pages and the [Requirements Traceability](requirements-trace.md) page.
- **Freedom from interference:** QM comfort and occupancy tasks are memory-protected from ASIL motion/memory data; RTE interfaces define copy semantics; no QM task can write motor PWM, Hall counters or seat-memory NVM blocks (`REQ-BODY-SYS-026`). Stack, MPU and timing monitoring are configured in the OS.
- **Security controls:** secure boot and debug lock on the MCU; signed firmware update with rollback protection; diagnostic authentication and access control; LIN rolling counter/checksum and range/state plausibility (no sender authentication on LIN baseline, so gateway filtering and physical access assumptions apply); memory/calibration data integrity via CRC and variant checks; rejected write attempts logged. These are illustrative controls for a TARA per ISO/SAE 21434 and UN R155.
- **Scope boundary:** occupant classification remains advisory body-level data; restraint-path interfaces and certified OCS allocation are outside this ECU architecture (see [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md)).

## 9. Traceability

| Architecture element | SWC | Key SWC requirements | Upstream body requirement | Body scenario | Verification |
|---|---|---|---|---|---|
| Motion execution and anti-pinch path | SWC-SEAT-POS | `REQ-SEAT-POS-001` to `REQ-SEAT-POS-018` | `REQ-BODY-SEAT-001`, `-002`, `-003`, `-011`, `-015`, `-016`, `-022` | `SCN-BODY-SEAT-001`, `-003`, `-011`, `-014`, `-016` | SIL unit tests, HIL fault injection, bench obstacle test |
| Memory and recall path | SWC-SEAT-MEM | `REQ-SEAT-MEM-001` to `REQ-SEAT-MEM-014` | `REQ-BODY-SEAT-004`, `-005`, `-012`, `-013`, `-014`, `-017`, `-023` | `SCN-BODY-SEAT-002`, `-012`, `-015` | HIL with CAN/LIN restbus, bench power-cut NVM test |
| Thermal comfort path | SWC-SEAT-HVAC | `REQ-SEAT-HVAC-001` to `REQ-SEAT-HVAC-014` | `REQ-BODY-SEAT-006`, `-007`, `-008`, `-018`, `-019`, `-020`, `-021` | `SCN-BODY-SEAT-004`, `-013`, `-017` | Bench thermal chamber, HIL fault injection |
| Occupant/buckle path | SWC-SEAT-OCC | `REQ-SEAT-OCC-001` to `REQ-SEAT-OCC-014` | `REQ-BODY-SEAT-009`, `-024` | `SCN-BODY-SEAT-005`, `-020` | Bench sensor sweep, HIL timeout/fault injection, inspection of scope boundary |
| Platform, power modes and diagnostics | BSW/CDD | `REQ-SEAT-POS-016`, `REQ-SEAT-MEM-004`, `REQ-SEAT-HVAC-012` | `REQ-BODY-SYS-002`, `-003`, `-007`, `-012`, `-013`, `-014`, `-020`, `-027`, `-029` | `SCN-BODY-SYS-002`, `-003`, `-007`, `-012`, `-013`, `-020`, `-027`, `-029` | HIL network/power tests, bench quiescent-current test, diagnostics conformance test |

Full requirement-level trace is in [requirements-trace.md](requirements-trace.md).

## 10. References

1. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
2. [LIN-CIA specifications](https://www.lin-cia.org/specifications/) - accessed 2026-12-25.
3. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
4. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
5. [ISO 26262-3:2018, Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
6. [ISO 26262-6:2018, Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
7. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
8. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
9. [UN Regulation No. 155, cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
10. [UN Regulation No. 156, software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
11. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25.
12. [TI Smart Power Switch Reference Design for Automotive Seat Heater](https://www.ti.com/lit/ug/tidud91/tidud91.pdf) - accessed 2026-12-25.
13. [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) - accessed 2026-12-25.
14. [Honda Insight DTC B1C57 passenger heater thermistor circuit open](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) - accessed 2026-12-25.
15. [Webasto CARBONTECH seat heater installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25.
16. [Murvay et al., Designing security for in-vehicle networks: a Body Control Module centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25.
17. [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
18. [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
