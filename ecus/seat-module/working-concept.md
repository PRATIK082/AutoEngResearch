# ECU-BODY-SEAT Working Concept

**ECU ID:** ECU-BODY-SEAT  
**Domain:** Body  
**Scope:** Power budget, pin/interface allocation, NVM/EEPROM strategy, startup/shutdown timing, diagnostics and degradation concept for the seat control module.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](README.md), [Software Architecture](architecture.md), [Requirements Traceability](requirements-trace.md), [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md), [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md), [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md), [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).

All numeric budgets, thresholds and timing values in this page are **engineering assumptions (illustrative)** unless a source is cited inline; they must be replaced by OEM requirements, component datasheets and measured validation data. Upstream body requirements referenced here include `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-025` and cross-cutting `REQ-BODY-SYS-*`; upstream scenarios include `SCN-BODY-SEAT-001` to `SCN-BODY-SEAT-005`, `SCN-BODY-SEAT-011` to `SCN-BODY-SEAT-020` and `SCN-BODY-SYS-*`.

## 1. Purpose and Concept Boundary

The working concept translates the SWC requirements into a concrete but illustrative hardware/software concept for one seat module family:

- 12 V automotive supply (KL30 permanent feed; 9-16 V operating window, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).
- LIN 2.x slave interface to the BCM (no direct CAN FD interface); UDS diagnostics over LIN ([LIN-CIA specifications](https://www.lin-cia.org/specifications/); [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25).
- Five to seven 12 V motor axes, two heater zones with NTC feedback, two ventilation fans, one massage pump/valve block, one lumbar actuator (variant dependent).
- Seat-integrated occupancy pressure sensor and seat-belt buckle switch for illustrative body-level classification only. The concept is not a certified restraint Occupant Classification System (OCS).
- EEPROM or on-chip data flash for memory slots, current positions, learned limits, comfort/occupancy calibration and usage counters.

The concept is deliberately vendor-neutral. Reference-design and product examples such as the [TI TIDA-020008 power seat design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf), [FORVIA Hella memory seat module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) and [Bitron seat control modules](https://www.bitron.com/en/industries/automotive/chassis) (accessed 2026-12-25) show that this feature set is realistic for a LIN-slave body ECU; they are not requirements for this particular design.

## 2. Power Budget and Supply Concept

### 2.1 Supply architecture

- **KL30 permanent feed** through a fuse and reverse-polarity/load-dump protection to the SBC/PMIC and actuator supply rail; **KL15/ACC and vehicle mode** arrive over LIN from the BCM (no dedicated ignition wire required, illustrative).
- **Separate fused feeds** for logic/transceiver and actuator power (motors and heaters), with the actuator supply switchable by a high-side main switch or by individual driver enables (engineering assumption, consistent with service-manual practice that separates motor/heater supplies).
- **Supply monitoring:** divided/filtered KL30 measurement to an ADC and SBC under-/over-voltage comparator; operating window 9-16 V ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25). Below about 9 V the software stops motors and comfort loads before driver under-voltage lockout; recovery requires more than about 9.5 V and a new request (illustrative thresholds; exact values must be calibrated to the drivers and battery profile).
- **EMC and protection:** input filtering, transient suppression and ESD protection at connectors; LIN bus protection per LIN 2.x physical-layer guidance; EMC test per UN R10 / OEM EMC plan (illustrative; [UN Regulation No. 10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25).

### 2.2 Load and current budget (illustrative)

| Load / state | Budget (illustrative) | Basis / notes |
|---|---|---|
| Sleep: SBC + LIN transceiver + MCU stop + leakage | <= 100 uA total at 12 V, 23 degC | Engineering target aligned with `REQ-BODY-SYS-005` (body quiescent-current budget 100 uA per ECU illustrative); occupancy sensor excitation, drivers and NVM jobs off; part-level quiescent currents must be summed and verified |
| Run: logic, LIN transceiver, Hall sensors, sensor front end | 60-150 mA at 12 V | Engineering estimate; Hall sensors and occupancy excitation dominate when active |
| Occupancy pressure sensor excitation | 5-20 mA when enabled | Engineering estimate; sensor enable switched off in sleep; stabilisation before valid report |
| One seat adjustment motor | 1-5 A moving, 3-15 A stall/start (per axis) | Engineering estimate; H-bridge current limit and stall timeout bound the duration; simultaneous axes default limit 2 (configurable 1-3; Bitron vendor claim: up to 3 simultaneous movements among up to 10 motors, [Bitron](https://www.bitron.com/en/industries/automotive/chassis), accessed 2026-12-25) |
| Lumbar actuator | 1-8 A during movement, 15 s timeout (illustrative) | Engineering estimate; motor or pump/valve variant |
| One heater mat/zone | Vendor pad example: 71 W at 13.8 V = 5.17 A, 2.67 Ohm, bimetal thermostat 40 degC close / 70 degC open ([Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), accessed 2026-12-25); service example element resistance 2.0-2.5 Ohm cushion and 4.25-4.75 Ohm backrest ([Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153), accessed 2026-12-25) | Budget up to 6 A per zone at 13.8 V (illustrative from the service-resistance example); two zones per seat; fuse and MOSFET sizing must use measured cold resistance and inrush |
| One ventilation fan | 0.3-1.5 A (per fan) | Engineering estimate; soft-start ramp limits inrush; stall detection by current/tach |
| Massage pump/valve block | 1-3 A pump, valves 0.2-1 A each | Engineering estimate; maximum continuous run 20 min (illustrative) |
| Peak combined actuator current | Not all loads simultaneously; worst-case budget to be defined by OEM power-mode/energy management | Motors, heaters, fans and pump are mutually limited in software where the shared supply or connector rating requires it (engineering assumption); verify voltage drop and fuse coordination on bench |

- **Quiescent-current target:** 100 uA per module at 12 V, 23 degC, measured after a settling period (illustrative target aligned with `REQ-BODY-SYS-005`; the body requirement's 100 uA and 30 min settling values are themselves illustrative). Board leakage, LIN transceiver sleep current, SBC quiescent current and EEPROM standby current must be summed; final allocation is an open question.
- **Power-mode behaviour:** in SLEEP, all H-bridges, heater MOSFETs, fan/pump drivers and sensor excitation are off; the LIN transceiver and SBC wake logic remain powered. On wake, motor start is inhibited until NVM validation completes.

## 3. Hardware Pin and Interface Allocation

Illustrative MCU/peripheral allocation; exact pinmux and device selection are OEM/vendor decisions. Typical MCU class: 32-bit automotive microcontroller with CAN-less LIN configuration, 128-512 KB Flash, 24-64 KB RAM, 8-32 KB EEPROM/data flash (illustrative).

| Interface group | Signals | Resource (illustrative) | Count (illustrative) | Notes |
|---|---|---|---|---|
| Supply and ground | KL30 logic, KL30 actuator, GND, chassis ground | Fused inputs, protection, SBC/PMIC | 2 supply pins + ground | Separate fused feeds; star ground to body |
| LIN | LIN bus, LIN wake | LIN transceiver -> UART/SCI + wake/INH | 1 bus | LIN 2.x slave; BCM master provides pull-up/termination |
| Local switches | Seat axis directions, lumbar, memory M/1/2/3, heat/vent/massage | DIO inputs with wake capability, wetting current | 16-24 inputs | Debounce in software; resistor ladder option for memory switches |
| Hall sensors | One pulse input per motor axis | Timer capture / GPIO interrupt with digital filter | 5-7 inputs | 5 V or 12 V open-collector/Hall IC; protected against shorts |
| Motor drives | H-bridge PWM/direction/enable per axis, plus lumbar | PWM channels, GPIO enables, shared H-bridge drivers | 5-7 H-bridges | Current-sense feedback per bridge; hardware over-current/thermal flag to fault pin |
| Motor current sense | Per H-bridge current-sense amplifier output | ADC channels | 5-7 ADC | Sample 10 ms loop; Kelvin ground reference |
| Heater drives | Cushion/backrest PWM, enable, fault | High-side PWM driver / timer PWM, GPIO | 2-4 zones | Hardware current limit/thermal shutdown; optional smart high-side switch with diagnostics |
| Heater current sense | Per-zone heater current | ADC channels or driver current-sense output | 2-4 ADC | Open-load/over-current/stuck-on detection |
| NTC inputs | Cushion/backrest NTC dividers | ADC channels with ratiometric reference | 2-4 ADC | 10 ms sampling; open/short detection by divider bounds |
| Ventilation fans | Fan PWM/LIN command, tach/current feedback | PWM + GPIO/ADC | 2 fans | Soft-start; stall/open-load detection |
| Massage/lumbar outputs | Pump PWM/enable, valve outputs, lumbar H-bridge | PWM/GPIO/high-side drivers, current ADC | 4-8 outputs | Flyback clamping for valves/pump; stall detection |
| Occupancy sensor front end | Sensor excitation enable, pressure signal, sensor temperature, supply monitor | Switchable supply, differential/ratiometric ADC (2 channels) | 2-4 ADC + enable | Sensor supply off in sleep; open/short detection; EMC filtering at connector |
| Seat belt buckle | Buckle switch state, diagnostic bias | DIO with pull-up/pull-down and wetting current | 1-2 inputs | Open/short diagnostic; debounce 20-50 ms |
| Supply/board temperature | Filtered KL30, board NTC | ADC channels | 2 ADC | Used by all SWCs through RTE |
| NVM | SPI/I2C EEPROM or on-chip data flash | SPI/I2C peripheral or internal flash controller | 1 interface | CRC-32 in software/hardware; A/B record update |
| Debug/production | SWD/JTAG, boot/test mode | Debug port with lock, UDS bootloader via LIN | 1 port | Debug locked in series; production programming and EOL calibration via test interface/diagnostics |

**Design notes:** all actuator outputs have external pull-down/off-biasing so that MCU reset leaves motors and heaters off; Hall and sensor inputs have series resistors and clamping; heater current-sense and NTC ADC readings are filtered and checked against open/short windows; LIN and sensor lines are protected against shorts to battery/ground per OEM EMC/electrical requirements (engineering assumptions).

## 4. NVM and EEPROM Strategy

The seat module must retain seat memory slots, current axis positions, learned soft/hard limits, configuration and calibration across loss of KL30. The deep dive notes that production memory-seat modules store memory values and current motor positions in NVM so positions survive supply disruption without recalibration ([Jaguar XF seat modules](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/); [BMW E46 Central Body Electronics](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf), accessed 2026-12-25). AUTOSAR Classic NvM manages block-based non-volatile data ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25); the record layout and update protocol below are an engineering assumption.

### 4.1 NVM block map (illustrative)

| NVM block | Content | Approximate size | Copies | Write trigger | Integrity |
|---|---|---|---|---|---|
| `SeatMemRecord` | Magic + record version (16 bit each), variant/module code (16 bit), sequence number (16 bit), memory slots (3 x N axes x 16 bit pulse counts + validity), current positions (N x 16 bit), learned min/max limits (2 x N x 16 bit), normalisation flags, reserved, CRC-32 | ~300-600 B for N = 8 axes | A and B redundant copies | Memory set, end-stop learning, completed move, shutdown if position changed | CRC-32 + sequence number + range/variant check |
| `SeatConfig` | Variant coding, enabled axes, simultaneous-axis limit, easy-entry enable/travel, current limits, LIN timeouts | ~64-128 B | 2 copies | Diagnostic variant coding / EOL | CRC-32 + variant check |
| `ComfortConfig` | Heat levels and target temperatures, PWM limits, ventilation/massage level maps, auto-off timers, NTC calibration | ~128-256 B | 2 copies | EOL / diagnostic calibration | CRC-32 |
| `OccupantCalib` | Empty/child/pet/adult pressure thresholds, zero offset, temperature compensation, hysteresis, calibration date/version | ~64-128 B | 2 copies | Secured calibration routine `REQ-SEAT-OCC-009` | CRC-32 + calibration-valid flag |
| `UsageCounters` | Motor cycles per axis, easy-entry cycles, massage minutes, heater hours, NVM write counters | ~64-128 B | 1-2 copies | Periodic/wear-leveled; at shutdown or after threshold increments | CRC or protected record |
| `DiagEventMirror` | Optional DTC snapshot or extended data mirrored for service (separate from seat memory) | ~256-512 B | 1 | On DTC set/clear | Separate block so memory CRC faults cannot erase DTC evidence |

### 4.2 Update algorithm and power-loss safety

1. **Read active copy:** at boot, read both copies, verify magic/variant/CRC/sequence and axis-range plausibility. Choose the valid copy with the highest sequence number. If one copy is invalid, use the other, set `B1B11-49`, and repair the invalid copy in the background. If both are invalid, set `B1B11-49`/`B1B10-49` as applicable, disable automatic recall and easy entry, keep manual adjustment available with stall protection, and require a secured normalisation/restore routine (`REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-013`).
2. **Write new record:** increment the sequence number, build the full record in RAM, write to the **inactive** copy (A or B), read it back and verify CRC; only after successful verification mark it active. A power loss during erase/write leaves the previously active copy intact, so the old valid record is retained (matches `REQ-BODY-SEAT-017`; A/B scheme is the engineering assumption in the deep dive).
3. **Write triggers and wear management:** do not write on every Hall pulse. Save positions after a completed automatic/manual move, after end-stop learning, and at power-down/shutdown if the position changed; periodically update usage counters in coarse increments. EEPROM endurance is device-specific and must be budgeted against expected set/move counts over vehicle life (open question; [deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) NVM open questions).
4. **Reject bad writes:** below about 9 V (illustrative), reject new NVM writes and finish or abort any pending write cleanly; if a write fails verification, retry limited times, then set `B1B10-49` and keep the previous valid copy active.
5. **Calibration/configuration protection:** writes to `OccupantCalib`, `SeatConfig` and `ComfortConfig` require extended diagnostic session + SecurityAccess 0x27 or Authentication 0x29 and a stationary vehicle; rejected attempts are counted and reported (`REQ-SEAT-MEM-012`, `REQ-SEAT-OCC-009`, `REQ-BODY-SEAT-025`).
6. **NvM integration:** NvM block IDs, CRCs and job priorities are configured so that seat-memory writes never block the 10 ms motor-control task; emergency safe-stop and DTC recording have priority over background NVM jobs.

## 5. Startup, Shutdown, and Reset Timing

### 5.1 Wake and startup (illustrative timing)

| Time after wake/reset release | Action | Outputs / network state |
|---|---|---|
| 0 ms | KL30 valid or wake event (LIN wake, local switch, reset release) | All actuator outputs hardware off; LIN transceiver wakes |
| 0-5 ms | MCU clock/PLL startup, watchdog and SBC configuration | Outputs off |
| 5-25 ms | RAM/ROM/stack/peripheral self-test; driver fault-pin check; load configuration | Outputs off; DTC pending if self-test fails |
| 20-50 ms | Read and CRC-check NVM seat-memory and calibration copies; select active copy | Outputs off; recall/easy-entry remains inhibited until validation passes |
| 30-70 ms | LIN slave stack initialisation (`LinSM`/`LinIf`/`LinTp`), prepare cyclic frames | LIN responds; first status frame by 100 ms target (aligned with `REQ-BODY-SYS-003` illustrative wake budget) |
| 50-100 ms | Enable driver diagnostics, accept valid commands, allow manual motion if limits/position valid | Motors may start only after valid command and NVM/normalisation checks |
| ~500 ms | Occupancy sensor excitation settles; classifier outputs valid status (before that: UNKNOWN) | `OccupancyStatus` reports UNKNOWN/invalid with validity flag until settled |

If self-test or both NVM copies fail, the module enters SafeStop: outputs off, LIN status reports fault, DTC stored, and automatic motion stays disabled until a successful retest/restore routine.

### 5.2 Sleep, shutdown, and wake

- **Entry to sleep (illustrative target <= 1 s after the sleep condition, aligned with `REQ-BODY-SYS-002`):** BCM LIN master sends the LIN Go-To-Sleep command (frame ID 0x3C) and/or the LIN bus remains idle for the LIN timeout ([LIN-CIA specifications](https://www.lin-cia.org/specifications/), accessed 2026-12-25). On receipt: stop all motors/heaters/fans/pumps immediately (outputs off within one control cycle), mark automatic motion inhibited, finish or abort any pending NVM job without corrupting the active record, send final status if scheduled, disable occupancy sensor excitation, park drivers off, put LIN transceiver in sleep, stop/standby MCU, and enter SBC low-power mode.
- **Wake sources:** LIN wake-up pulse/frame from BCM, local switch change (if wake is enabled by variant), and KL30 reconnection/reset. Wake-up causes a full self-test and NVM validation before any motion; heating/ventilation/massage never resume automatically to the previous level without a new request (assumption; confirm with OEM comfort-resume requirements).
- **Reset behaviour:** any MCU reset, watchdog reset or brown-out returns outputs to hardware-off, reruns self-test and NVM validation, records reset cause (`B1B40-49` where applicable), and does not actuate motors or heaters until a new valid request. This aligns with `REQ-BODY-SYS-007` in the [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).

### 5.3 Low-voltage and supply-disturbance behaviour

- **Below 9 V (illustrative):** stop motors/heaters/fans/pumps while driver/ADC still valid, inhibit new motion and reject NVM writes, report supply state on LIN; if voltage continues falling, SBC/driver under-voltage lockout or MCU brown-out reset holds outputs off.
- **Recovery above 9.5 V (illustrative, hysteresis):** revalidate supply and NVM, clear temporary supply inhibit only after stable voltage for 1 s (illustrative), require new user request; set/clear DTC `B1B41-16` per healing rule.
- **Over-voltage/load-dump:** protection clamps protect electronics; software disables actuators above 16 V (illustrative) and sets `B1B42-17`; recovery with hysteresis. Full electrical validation follows ISO 16750-2 ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) and the OEM test plan.

## 6. Thermal and Comfort Concept

- **Heating zones:** cushion and backrest are independently controlled zones; optional bolster/leg-rest zones follow the same pattern. Each zone has a high-side (or low-side) PWM driver, current sense and an NTC embedded in the heater mat ([deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md)).
- **Thermal model (engineering assumption):** a first-order discrete model estimates zone temperature from heater duty and NTC feedback, e.g. `T_est(k+1) = T_est(k) + dt * (K_heat * P_heat * u(k) - (T_est(k) - T_cabin) / tau_cool)`, with a heating/cooling time constant calibrated per seat variant. The model is not the primary safety limit; it provides rate-of-rise/plausibility monitoring, sensor-lag compensation and post-cut-off cool-down estimation. All parameters are calibration data and illustrative.
- **Control loop:** target temperature per level (illustrative set points around 40 degC cushion and 42 degC backrest from a published patent example, [WO2021126576A1](https://patents.google.com/patent/WO2021126576A1/en), accessed 2026-12-25) -> bounded error -> PI/PID or duty-table controller -> PWM with soft-start and duty cap -> mat -> NTC -> filtered temperature. The loop is detailed with a diagram in [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md).
- **Protection layers:** software derating near the limit, absolute cut-off (function page illustrative 65 degC; vendor pad thermostat example 70 degC), rate-of-rise/thermal-model plausibility, NTC open/short and heater current diagnostics, plus the independent pad bimetal thermostat/thermal fuse that remains effective if the MCU or MOSFET fails short ([Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), accessed 2026-12-25). Thresholds must be calibrated and confirmed against the applicable OEM/thermal-surface specification (open question).
- **Ventilation and massage:** fan speed per level via PWM with soft start and stall/open-load detection; massage pump/valve or motor sequence with 20 min continuous-run limit (illustrative) and wear counter in NVM; lumbar handled by `SWC-SEAT-POS` with 15 s timeout (illustrative).

## 7. Diagnostics and DTC Concept

### 7.1 UDS services and diagnostic flow

UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x28, 0x2E, 0x2F, 0x31, 0x3E and 0x85 are supported over UDSonLIN; optional 0x34-0x37 support bootloader download ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7](https://www.iso.org/standard/81381.html); [LIN-CIA specifications](https://www.lin-cia.org/specifications/), accessed 2026-12-25). Writes, routines and actuator overrides require extended session + SecurityAccess 0x27 (or 0x29 Authentication) and, for motion/actuators, vehicle stationary. Request/response timing follows the body diagnostic requirements `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015`; DTCs are stored through Dem with snapshot and extended data.

### 7.2 Illustrative DTC table

DTC codes below are illustrative handbook examples in J2012-style base code plus failure-type byte; they are not OEM-specific codes. Numeric thresholds are illustrative unless linked to a cited service example.

| DTC | Owner | Description | Detection / enable condition | Reaction | Healing |
|---|---|---|---|---|---|
| `B1B01-11` | SWC-SEAT-POS | Seat motor circuit short to ground (axis index in snapshot) | Current above adaptive limit or driver fault flag for 100 ms while axis enabled; supply 9-16 V | H-bridge off within 50 ms, affected axis disabled, automatic recall inhibited | 3 consecutive fault-free diagnostic cycles (illustrative) |
| `B1B01-13` | SWC-SEAT-POS | Seat motor circuit open | No current while PWM commanded above threshold for 300 ms | Axis off, DTC, recall inhibited for that axis | 3 good cycles |
| `B1B02-31` | SWC-SEAT-POS | Hall position sensor no signal | No Hall pulse while motor enabled for 300 ms (pulse-loss window aligned with `REQ-BODY-SEAT-015`) | Motor off within 100 ms, DTC, automatic recall disabled until normalised | 3 good cycles + axis normalisation |
| `B1B02-29` | SWC-SEAT-POS | Hall position signal implausible | Pulse rate above plausible maximum or pulse count beyond learned range + margin; debounce 100-200 ms | Stop axis, DTC, normalisation required | 3 good cycles + axis normalisation |
| `B1B03-49` | SWC-SEAT-POS | H-bridge driver internal fault | Driver fault/desaturation flag or self-test failure | Outputs off, DTC; affected axis disabled | Ignition cycle + self-test pass |
| `B1B04-87` | SWC-SEAT-POS | LIN communication lost (BCM master) | No valid `SeatPosCmd` for 200 ms or vehicle state for 500 ms (illustrative) | All motors off within 100 ms, automatic motion/remote comfort inhibited, local held-switch motion allowed per assumption | Valid LIN frames for 500 ms + new request |
| `B1B05-54` | SWC-SEAT-POS | Seat position calibration/normalisation missing | Learned limits absent/invalid at boot or after NVM fault | Automatic recall/easy-entry disabled; manual adjustment allowed with stall protection | Secured normalisation routine and end-stop learning |
| `B1B10-49` | SWC-SEAT-MEM | NVM device or interface failure | NvM read/write job error/timeout or CRC read failure on both copies | Recall/easy-entry disabled; manual motion unaffected; DTC | Verified read/write success + ignition cycle |
| `B1B11-49` | SWC-SEAT-MEM | Seat memory record CRC/sequence failure | Boot or recall CRC/sequence mismatch on one copy; both copies invalid escalates | Use valid copy; if both invalid disable recall/easy-entry, request normalisation | Verified write of valid record |
| `B1B12-54` | SWC-SEAT-MEM | Seat memory not configured / variant mismatch | Magic, variant or configuration flag mismatch | Memory/easy-entry disabled, defaults loaded, DTC | Secured configuration routine |
| `B1B20-11` | SWC-SEAT-HVAC | Cushion heater circuit short to ground/over-current | Heater current above limit for 100 ms or driver current-limit flag | Heater off within 100 ms, latch until fault cleared and new request | 3 good cycles + new request |
| `B1B20-13` | SWC-SEAT-HVAC | Cushion heater circuit open load | Current below open threshold while PWM on for 500 ms | Heater off, DTC | 3 good cycles + new request |
| `B1B21-11` | SWC-SEAT-HVAC | Backrest heater circuit short to ground/over-current | Same as `B1B20-11` for backrest zone | Heater off, latch, DTC | 3 good cycles + new request |
| `B1B21-13` | SWC-SEAT-HVAC | Backrest heater circuit open load | Same as `B1B20-13` for backrest zone | Heater off, DTC | 3 good cycles + new request |
| `B1B22-11` | SWC-SEAT-HVAC | Cushion NTC short to ground | ADC below threshold (service example: < 0.6 V for > 1 s, [Saab WIS](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), accessed 2026-12-25) | Cushion heater off, DTC | Valid signal for 3 s + ignition cycle (service example) |
| `B1B22-13` | SWC-SEAT-HVAC | Cushion NTC open/short to supply | ADC above threshold (service example: > 5 V for > 1 s) | Cushion heater off, DTC | Valid signal for 3 s + ignition cycle |
| `B1B23-11` | SWC-SEAT-HVAC | Backrest NTC short to ground | Same thresholds as cushion NTC | Backrest heater off, DTC | Valid signal for 3 s + ignition cycle |
| `B1B23-13` | SWC-SEAT-HVAC | Backrest NTC open/short to supply | Same thresholds as cushion NTC | Backrest heater off, DTC | Valid signal for 3 s + ignition cycle |
| `B1B24-29` | SWC-SEAT-HVAC | Heater temperature implausible / over-temperature cut-off | NTC above calibrated cut-off, NTC stuck/rate-of-rise (example: >= 2 degC rise over 4 consecutive checks between 45-70 degC, [Nissan QX70 service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf), accessed 2026-12-25) or model error > 10 degC for 5 s (illustrative) | Derate then cut off affected heater; latch off | Cooled below hysteresis + valid signal for 3 cycles + new request |
| `B1B25-97` | SWC-SEAT-HVAC | Ventilation fan stalled/blocked | Fan current high or no tach at commanded speed for 500 ms | Fan off, DTC | 3 good cycles + new request |
| `B1B25-13` | SWC-SEAT-HVAC | Ventilation fan open load | Fan current below threshold while commanded for 500 ms | Fan off, DTC | 3 good cycles + new request |
| `B1B26-97` | SWC-SEAT-HVAC | Massage pump/valve stalled/blocked | Pump/valve current above limit or no expected pressure/feedback for 500 ms | Pump/valves off, program cancelled, DTC | 3 good cycles + new request |
| `B1B26-13` | SWC-SEAT-HVAC | Massage pump/valve open load | Current below threshold while commanded for 500 ms | Pump/valves off, program cancelled, DTC | 3 good cycles + new request |
| `B1B27-11` | SWC-SEAT-HVAC | Heater output stuck on | Current above threshold while PWM commanded 0 for 500 ms | Latch heater off, request hardware supply cutoff, DTC | Service inspection required after repair |
| `B1B30-11` | SWC-SEAT-OCC | Occupant pressure sensor short to ground | ADC below minimum threshold for > 1 s | Report UNKNOWN/INVALID, DTC; seat motion unaffected | 3 good cycles (valid signal) |
| `B1B30-13` | SWC-SEAT-OCC | Occupant pressure sensor open/short to supply | ADC above maximum threshold for > 1 s | Report UNKNOWN/INVALID, DTC | 3 good cycles |
| `B1B31-29` | SWC-SEAT-OCC | Occupant pressure signal implausible/stuck | No variation over configured window, implausible step or out-of-calibrated range (illustrative: 10 s) | Report UNKNOWN/INVALID, DTC | Valid stable signal for 3 cycles |
| `B1B32-29` | SWC-SEAT-OCC | Occupant classification plausibility uncertain | Occupancy/buckle mismatch (e.g. buckled while classified empty > 10 s) or unstable class | Report UNKNOWN/flag, DTC after debounce | 3 good cycles |
| `B1B33-54` | SWC-SEAT-OCC | Occupant classification calibration missing | Missing magic/flag or CRC failure on `OccupantCalib` | Report UNKNOWN/INVALID, DTC; calibration routine required | Secured calibration routine succeeds |
| `B1B34-11` | SWC-SEAT-OCC | Seat belt buckle switch circuit fault | Open/short bias state for > 1 s | Buckle state marked invalid/unbuckled-safe, DTC | 3 good cycles |
| `B1B35-87` | SWC-SEAT-OCC | Occupancy status/command integrity failure | Rolling counter/checksum mismatch or stale/replayed `OccCtrl`/`OccupancyStatus` | Reject command, hold safe default, DTC | Valid frames for 500 ms |
| `B1B40-49` | Platform/CDD | ECU internal self-test/watchdog failure | RAM/ROM/stack/clock monitor or self-test failure; watchdog reset flag | SafeStop outputs off, DTC, reset | Self-test pass after restart |
| `B1B41-16` | Platform/SBC | Supply voltage below operating threshold | KL30 below about 9 V for 500 ms (illustrative) | Stop motors/heaters/fans/pumps, reject NVM writes, DTC | Voltage above 9.5 V for 1 s + new request |
| `B1B42-17` | Platform/SBC | Supply voltage above operating threshold | KL30 above about 16 V for 500 ms (illustrative) | Disable actuators, DTC | Voltage below 15.5 V for 1 s |

**Debounce and snapshot notes:** sensor/circuit faults are confirmed after 200-500 ms (illustrative) unless a sourced service threshold is noted; healing requires 3 consecutive good diagnostic cycles (illustrative) unless stated otherwise. Freeze-frame/snapshot data include supply voltage, board temperature, seat positions, motor currents/Hall counts, NTC ADC/temperature, heater duty/current, fan/pump current, occupant raw pressure, buckle state, vehicle speed/gear and active communication counters. NTC fault thresholds and 1 s confirmation are modelled on a service example ([Saab WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), accessed 2026-12-25); they must be adapted to the chosen NTC divider.

## 8. Degradation and Fail-Safe Concept

| Failure / condition | Effect | Safe reaction and degraded operation | Key requirements |
|---|---|---|---|
| Hall sensor open/stuck or position implausible | Position feedback lost on affected axis | Stop affected axis within 300 ms (illustrative); disable automatic recall/easy-entry until normalised; manual motion on unaffected axes may continue if their feedback is valid; DTC `B1B02-31`/`-29` | `REQ-SEAT-POS-004`, `-006`, `-015`; `REQ-BODY-SEAT-015` |
| Motor stall/obstacle during automatic motion | Entrapment or motor overheat | Anti-pinch stop within 100 ms, reverse up to 20 mm or 2 s (illustrative), cancel sequence, block same direction until new explicit request; DTC as applicable | `REQ-SEAT-POS-009`, `-010`; `REQ-BODY-SEAT-016` |
| Motor over-current/short | High current, possible driver damage | Hardware current limit plus software shutoff within 50 ms, DTC `B1B01-11`, axis disabled | `REQ-SEAT-POS-007`, `-008` |
| LIN loss from BCM | No remote commands, vehicle-state or status | Stop all motors within 100 ms and comfort loads off (timeout 200-500 ms illustrative); inhibit automatic motion; local held-switch manual adjustment may continue with stall/current limits (assumption); DTC `B1B04-87` | `REQ-SEAT-POS-014`, `REQ-SEAT-MEM-010`; `REQ-BODY-SEAT-010`, `-011` |
| Both NVM copies invalid / NVM device failure | Memory positions untrusted | Disable recall and easy entry; keep manual adjustment available with stall/current protection if position/limits known or learned; DTC `B1B10-49`/`B1B11-49`; service normalisation | `REQ-SEAT-MEM-004`, `-013`; `REQ-BODY-SEAT-017` |
| Heater NTC open/short or out-of-range | Temperature feedback lost | Cut affected heater within 1 s (illustrative), latch off until cooled and new request; DTC | `REQ-SEAT-HVAC-004`, `-005`; `REQ-BODY-SEAT-019` |
| Heater over-temperature/runaway | Burn or fire risk | Derate, then cut off within 1 s, latch; independent thermostat/fuse remains as last resort; DTC | `REQ-SEAT-HVAC-005`, `-006`, `-007` |
| Heater open/short or stuck-on FET | No heat or overheating | Driver current limit and software shutoff; if output commanded off but current persists, latch off and request hardware supply cutoff; DTC | `REQ-SEAT-HVAC-008`; `REQ-BODY-SEAT-019` |
| Fan or massage pump stall/open | No ventilation/massage; actuator overheat | Switch off affected output, cancel massage program, DTC; other comfort functions continue if supply budget allows | `REQ-SEAT-HVAC-009`, `-010`; `REQ-BODY-SEAT-020`, `-021` |
| Occupancy sensor open/short/stuck or calibration missing | No trustworthy occupancy classification | Report UNKNOWN/INVALID with health flag within 100 ms/on change; DTC; BCM/restraint apply their own fallback; seat motion unaffected; HVAC uses conservative default (no OCC-dependent inhibit) | `REQ-SEAT-OCC-005`, `-007`; `REQ-BODY-SEAT-009`, `-024` |
| Low supply voltage (< 9 V illustrative) | Driver under-voltage lockout risk | Stop motion/comfort before lockout, reject NVM writes, hold outputs off; recover above 9.5 V with new request | `REQ-SEAT-POS-013`, `REQ-SEAT-HVAC-012`; `REQ-BODY-SYS-006`, `-007` |
| Watchdog reset / internal self-test failure | Software or hardware integrity lost | Hardware outputs off, MCU reset, rerun self-test/NVM validation; no automatic motion/comfort resume; DTC `B1B40-49` | `REQ-SEAT-POS-016`; `REQ-BODY-SYS-027` |
| Sleep entry / wake | Parasitic drain or surprise motion | All outputs and sensor excitation off in sleep; target <= 100 uA (illustrative); wake requires self-test/NVM validation and new request | `REQ-SEAT-POS-016`, `REQ-SEAT-OCC-011`; `REQ-BODY-SYS-002`, `-003`, `-005` |

## 9. Traceability and Open Engineering Items

| Concept element | SWC requirements | Upstream body requirement | Linked body scenario |
|---|---|---|---|
| Power budget and supply/wake concept | `REQ-SEAT-POS-013`, `REQ-SEAT-POS-016`, `REQ-SEAT-HVAC-012`, `REQ-SEAT-OCC-011` | `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-007`, `-011`; `REQ-BODY-SEAT-010` | `SCN-BODY-SYS-002`, `-003`, `-005`, `-006`, `-007`; `SCN-BODY-SEAT-018` |
| NVM / EEPROM strategy | `REQ-SEAT-MEM-002`, `-003`, `-004`, `-009`, `-013`, `-014`; `REQ-SEAT-OCC-009` | `REQ-BODY-SEAT-004`, `-012`, `-017` | `SCN-BODY-SEAT-002`, `-012`, `-018` |
| Heating thermal concept | `REQ-SEAT-HVAC-002` to `-008`, `-014` | `REQ-BODY-SEAT-006`, `-007`, `-018`, `-019` | `SCN-BODY-SEAT-004`, `-013`, `-017` |
| Occupancy sensor concept and scope boundary | `REQ-SEAT-OCC-001` to `-012`, `-014` | `REQ-BODY-SEAT-009`, `-024` | `SCN-BODY-SEAT-005`, `-020` |
| Diagnostics and DTC concept | `REQ-SEAT-POS-017`, `-018`; `REQ-SEAT-MEM-012`; `REQ-SEAT-HVAC-014`; `REQ-SEAT-OCC-006`, `-012` | `REQ-BODY-SEAT-025`; `REQ-BODY-SYS-012` to `-015`, `-029` | `SCN-BODY-SEAT-020`; `SCN-BODY-SYS-012`, `-013`, `-014`, `-015`, `-029` |
| Degradation/fail-safe concept | `REQ-SEAT-POS-006` to `-016`; `REQ-SEAT-MEM-004`, `-013`; `REQ-SEAT-HVAC-005`, `-008`, `-012`; `REQ-SEAT-OCC-007` | `REQ-BODY-SEAT-003`, `-010`, `-015`, `-016`, `-017`, `-019`; `REQ-BODY-SYS-027` | `SCN-BODY-SEAT-003`, `-005`, `-016`, `-017`, `-018`; `SCN-BODY-SYS-027` |

**Open engineering items:** final sleep-current budget; NVM endurance/retention and position-save policy; EEPROM vs data-flash selection; LIN schedule/period and wake sources; low-voltage thresholds; thermal cut-off/surface-temperature specification; occupancy sensor type/thresholds and restraint-path boundary; independent heater cut-off device selection; ASIL allocation from the seat HARA. These mirror the open questions in the [README](README.md) and [deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 10. Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Seat heaters are PWM-driven mats with NTC feedback and an independent thermostat; a vendor pad example is 71 W / 5.17 A at 13.8 V with a 40 degC/70 degC bimetal thermostat | [Webasto CARBONTECH manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf); [Honda Insight DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) | accessed 2026-12-25; vendor example and service data; thresholds here are illustrative and calibratable |
| Heater NTC DTC example thresholds are about < 0.6 V (short to ground) and > 5 V (open) for more than 1 s, with disable and ignition-cycle recovery | [Saab 9-5 WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory); [JLR seat heater mat guidance](https://www.discosportforums.co.uk/attachments/diagnosis-heater-mats-pdf.12360/) | accessed 2026-12-25; service examples used for diagnostic structure, not as production limits |
| Memory seat modules store positions and limits in NVM across battery disconnection, and use Hall sensors or current-ripple counting for position | [Jaguar XF seat modules](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/); [BMW E46 ST034](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf); [Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html) | accessed 2026-12-25; supports NVM persistence concept; A/B record layout is an engineering assumption |
| Power seat modules are commonly LIN slaves with local switch/Hall inputs and a BCM LIN master; vendors offer integrated high-side/H-bridge driver modules up to ASIL B | [TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf); [FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html); [Bitron](https://www.bitron.com/en/industries/automotive/chassis) | accessed 2026-12-25; TI reference design and vendor product claims |
| LIN has no built-in security and body-CAN/LIN ECUs need diagnostic access control and gateway filtering | [Murvay et al., BCM security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | accessed 2026-12-25; security controls here are illustrative TARA inputs |
| Occupant classification and belt reminder are safety/regulatory interfaces; FMVSS 208 specifies belt warning behaviour for an occupied unbuckled front seat | [FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208); [US7477975 B2](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975); [NHTSA ESV 2003](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf) | accessed 2026-12-25; classification in this ECU is illustrative body-level only |

## 11. References

1. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
2. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
3. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
4. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
5. [UN Regulation No. 10, electromagnetic compatibility](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng) - accessed 2026-12-25.
6. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
7. [LIN-CIA specifications](https://www.lin-cia.org/specifications/) - accessed 2026-12-25.
8. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25.
9. [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) - accessed 2026-12-25.
10. [Bitron Chassis Seat Control Modules](https://www.bitron.com/en/industries/automotive/chassis) - accessed 2026-12-25.
11. [Webasto CARBONTECH seat heater installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25.
12. [Chevrolet Tahoe DTC B2425/B2430 seat heater circuit](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153) - accessed 2026-12-25.
13. [Honda Insight DTC B1C57 passenger heater thermistor circuit open](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) - accessed 2026-12-25.
14. [Saab 9-5 WIS DTC B1925/B2170 heater temperature sensor](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory) - accessed 2026-12-25.
15. [Nissan QX70 service manual (seat climate control)](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf) - accessed 2026-12-25.
16. [WO2021126576A1 automatic seat thermal comfort control](https://patents.google.com/patent/WO2021126576A1/en) - accessed 2026-12-25.
17. [Jaguar XF seat modules description and operation](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/) - accessed 2026-12-25.
18. [BMW E46 Central Body Electronics (ST034)](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) - accessed 2026-12-25.
19. [Lincoln Aviator front seats description and operation](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html) - accessed 2026-12-25.
20. [FMVSS No. 208, 49 CFR 571.208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) - accessed 2026-12-25.
21. [US7477975 B2 occupant classification threshold calibration patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975) - accessed 2026-12-25.
22. [NHTSA ESV 2003 occupant classification system paper](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf) - accessed 2026-12-25.
23. [Murvay et al., Designing security for in-vehicle networks: a Body Control Module centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25.
24. [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
25. [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
