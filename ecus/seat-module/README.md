# ECU-BODY-SEAT: Seat Control Module

**ECU ID:** ECU-BODY-SEAT  
**Domain:** Body  
**Folder:** `ecus/seat-module/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related handbook pages:** [Seat Position, Memory and Comfort Control](../../book/02-domains/body/03-functions/seat-comfort.md) (function page, `REQ-BODY-SEAT-001..010`, `SCN-BODY-SEAT-001..005`), [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) (deep dive, `REQ-BODY-SEAT-011..025`, `SCN-BODY-SEAT-011..020`), [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [Body Stakeholder Needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md), [Body Traceability](../../book/02-domains/body/04-requirements/traceability.md), and the Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

## 1. Role and Scope

ECU-BODY-SEAT is a seat control module for one or two front seats. It executes manual seat adjustment, stores and recalls driver seat positions, drives seat heating, ventilation and massage loads, reads occupant presence and belt-buckle inputs, and reports status and faults to the Body Control Module (BCM). In this baseline it is an AUTOSAR Classic LIN slave of the BCM; the BCM is the LIN master and the bridge to the body CAN FD network, the door modules, the HMI/climate panel and the restraint gateway (illustrative architecture; a BCM/LIN-master power-seat topology is described by [TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf), accessed 2026-12-25). The deep dive's reference figure shows the alternative CAN FD + LIN-master/switchpack topology; this baseline selects the LIN-slave-of-BCM variant that the deep dive also describes.

**In scope**

- Multi-axis seat position control: fore/aft, height, recline, cushion tilt and lumbar, with debounced local switch inputs, LIN jog/target requests, 12 V H-bridge motor drivers, Hall position feedback, adaptive current limits, stall/over-current detection, end-stop detection and anti-pinch during automatic movement (`REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-015`, `REQ-BODY-SEAT-016`, `REQ-BODY-SEAT-022`).
- Seat memory: up to three driver profiles (illustrative), memory set/recall by door switch pack or BCM/ignition state, recall sequencing and inhibit, easy entry/exit, position storage in EEPROM/NVM with CRC and redundant copies (`REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-012` to `REQ-BODY-SEAT-014`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-023`).
- Seat comfort: closed-loop PWM seat heating with NTC temperature feedback and over-temperature protection, ventilation fan control, massage pump/valve or motor sequencing, and a thermal model (`REQ-BODY-SEAT-006` to `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-018` to `REQ-BODY-SEAT-021`).
- Occupant detection interface: excitation and readout of a seat pressure/occupancy sensor, seat-belt buckle switch, illustrative body-level classification (empty, child restraint, pet, adult, unknown), plausibility checks and status reporting to the BCM and restraint gateway (`REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-024`).
- Diagnostics over LIN (UDS on LIN), DTC storage, secured diagnostic routines and write protection (`REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-025`).

**Out of scope**

- The certified restraint-system Occupant Classification System (OCS) and airbag deployment/suppression decision. This ECU implements an **illustrative body-level occupancy classification** for belt-reminder support and comfort interlocks; it is not a certified OCS and must not be used as the sole input for restraint deployment. Where a separate restraint OCS ECU exists, the seat module does not alter its classification and forwards/reports validity only (see [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md), "What the seat module does with occupant data").
- Body-level lighting, door/locking, mirror, window and climate (HVAC) functions owned by the BCM, door modules, mirror modules and HVAC panel.
- LIN master scheduling, body CAN FD communication and vehicle power-mode derivation (BCM responsibility).

**Safety relevance (illustrative baseline).** Seat motion, memory recall and easy entry can entrap occupants or displace a driver; seat heaters can burn occupants if over-temperature protection fails; occupant classification is a safety-related interface to restraint functions. Preliminary ASIL targets follow the deep dive and function page: ASIL B for anti-pinch, position feedback/stall, heater thermal protection and occupant-classification validity; ASIL A for recall/inhibit, NVM integrity and easy entry/exit; QM for manual adjustment, comfort delivery and diagnostic protection, pending the seat HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25). Related body requirements: `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-025`; related body scenarios: `SCN-BODY-SEAT-001` to `SCN-BODY-SEAT-005` and `SCN-BODY-SEAT-011` to `SCN-BODY-SEAT-020`.

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC (illustrative) | Memory (illustrative) | Safety (illustrative) | Typical Use |
|---|---|---|---|---|
| SEAT-DRV | 32-bit automotive MCU, Arm Cortex-M4F class with lockstep option or external watchdog/SBC | 256-512 KB Flash, 32-64 KB RAM, 8-32 KB EEPROM/data flash | ASIL B capable for motion path | Driver seat: 5-7 adjustment axes, lumbar, memory, heating, ventilation, massage, occupancy sensor front end |
| SEAT-PASS | 32-bit automotive MCU, Arm Cortex-M0+/M4 class | 128-256 KB Flash, 16-32 KB RAM, 4-16 KB EEPROM/data flash | ASIL B capable for heater/occupancy path | Passenger seat: 4-6 axes, heating, ventilation, occupant sensor plus buckle; no memory or simple 1-slot memory |
| SEAT-COMFORT | Cost-optimised 32-bit MCU with LIN transceiver and integrated relay/MOSFET drivers | 64-128 KB Flash, 8-16 KB RAM, 2-8 KB EEPROM | QM, ASIL A for thermal cut-off | Rear or entry-level front seats: heating/ventilation only |

The MCU, memory and safety values above are **engineering assumptions (illustrative)**; they depend on motor count, LIN/customer requirements and OEM safety allocation. A LIN-slave seat module reference design uses LIN for commands/status, local Hall inputs for position feedback and NVM for position retention ([TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf), accessed 2026-12-25); production memory-seat modules offer LIN/CAN, Hall or sensorless positioning, integrated high-side drivers and up to ASIL B critical-motor functions as **vendor claims** ([FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html); [Bitron Chassis Seat Control Modules](https://www.bitron.com/en/industries/automotive/chassis), accessed 2026-12-25).

**Hardware baseline**

- **Power supply:** 12 V nominal KL30 permanent battery feed and chassis ground; logic and actuator supplies filtered and fused separately (engineering assumption). Operation follows the 9-16 V DC supply window and supply-disturbance classes of [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25); low-voltage motor/heater stop thresholds are calibrated (illustrative: stop below about 9 V, recover above about 9.5 V).
- **Transceiver:** LIN 2.x / ISO 17987 physical layer transceiver with sleep mode and bus wake-up ([LIN-CIA specifications](https://www.lin-cia.org/specifications/); [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25). The module is a LIN slave; the BCM LIN master provides the bus termination/pull-up (illustrative, matching the typical power-seat LIN-slave topology in [TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf)).
- **Wake sources:** LIN wake-up (master break/wake-up pulse or valid frame after sleep), local seat/memory switch activity (illustrative), and supply reconnection. The seat module has no direct CAN FD interface in this baseline.
- **Actuator drives:** one 12 V H-bridge per adjustment axis with current-sense feedback; a high-side PWM driver (or low-side switch) per heater zone with current sensing; PWM fan drivers; pump/valve drivers for massage and lumbar (engineering assumption; smart high-side switch and H-bridge examples are given in the deep dive and [TI smart power switch reference design](https://www.ti.com/lit/ug/tidud91/tidud91.pdf), accessed 2026-12-25).
- **Non-volatile memory:** external SPI/I2C EEPROM or on-chip data flash for seat memory slots, current positions, learned limits, occupant calibration and usage counters; two redundant record copies with CRC (illustrative; AUTOSAR Classic NvM is the block management layer, [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- **Low-power target:** sleep current budget 100 uA at 12 V and 23 degC (illustrative, aligned with `REQ-BODY-SYS-005` in the [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)); the occupancy sensor supply and heater/motor drivers are off in sleep. Detailed power budget is in [working-concept.md](working-concept.md).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| LIN command/status bus | LIN 2.x sub-bus | Adjustment jog/target requests, memory set/recall, comfort requests, vehicle state (speed, gear/Park, IGN/ACC, door), position/comfort/occupancy status; `IF-SEAT-POS-002/003`, `IF-SEAT-MEM-002/003/004`, `IF-SEAT-HVAC-001/006`, `IF-SEAT-OCC-003/004` | BCM (LIN master) | 10.4 kbit/s or 20 kbit/s illustrative schedule; event and 50-100 ms cyclic frames; command timeout 200 ms (POS) and 500 ms (vehicle state) illustrative; message counter and checksum supervision |
| Local seat switches | Discrete / DIO | Fore/aft, height, recline, cushion tilt, lumbar directional inputs; memory set/slot inputs; heat/vent/massage buttons | Seat switch panel | Active-low/active-high switch matrix; debounce 20-50 ms (illustrative); stuck-switch detection per `REQ-SEAT-POS-001` |
| Motor drives and current sense | Private 12 V PWM + ADC | H-bridge PWM/direction per axis, motor current feedback; lumbar pump/motor output | Seat adjustment motors, lumbar actuator | PWM 20-25 kHz (illustrative) to limit audible whine; hardware over-current and thermal shutdown; one current-sense channel per H-bridge |
| Hall position sensors | Private pulse inputs | One pulse train per adjustment axis (open-collector/Hall IC), captured by timer/GPIO interrupt | Motor-mounted Hall sensors | Signed pulse count relative to learned reference stop; pulse-loss and plausibility windows per `REQ-BODY-SEAT-015`; Hall feedback documented for memory seat modules in [BMW E46 training material](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) and [TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) (accessed 2026-12-25) |
| Heater mats, PWM and NTC | Private PWM + ADC | Cushion and backrest heater PWM, heater current feedback, NTC temperature per zone | Heater mats with integrated NTC | NTC sample every 10 ms (illustrative); PWM 10 Hz-1 kHz vendor guidance (illustrative, [deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md)); over-temperature and open/short diagnostics per `REQ-BODY-SEAT-007` and `REQ-BODY-SEAT-019` |
| Ventilation fans and massage/lumbar actuators | Private PWM / high-side / LIN | Fan PWM and current/tach feedback; massage pump and valve outputs; lumbar output | Seat fans, massage pump/valve block, lumbar actuator | Soft start; stall/open-load detection; massage auto-off 20 min illustrative; lumbar timeout 15 s illustrative (`REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-021`, `REQ-BODY-SEAT-022`) |
| Occupancy sensor and buckle switch | Private analog + discrete | Sensor excitation/supply, bridge or pressure-sensor differential/ratiometric signal, sensor temperature compensation; buckle switch state; `IF-SEAT-OCC-001/002` | Seat-integrated occupancy pressure sensor and seat-belt buckle switch | Body-level classification only, not certified OCS; see Section 6 and [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md); belt reminder regulatory context in [FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) (accessed 2026-12-25) |
| Diagnostic interface | LIN (UDSonLIN) | UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x28, 0x2E, 0x2F, 0x31, 0x3E, 0x85 | Diagnostic tester via BCM/gateway | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html), accessed 2026-12-25; security access required for writes and actuator overrides |
| Supply voltage sense | Private ADC | Filtered KL30 voltage and board temperature | Power supply / SBC | Used for supply supervision, adaptive motor limits, heater voltage compensation and DTC masking |

The full port-level interface map with direction, period, timeout and provider/consumer is in [architecture.md](architecture.md). Detailed harness/pin allocation is in [working-concept.md](working-concept.md).

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform (R20-11 or later baseline, illustrative) on a Classic AUTOSAR OS, with a Complex Device Driver (CDD) only for hardware-timer Hall capture and independent watchdog/hardware shutdown supervision ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- **Application SWCs:**
  - [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md) - manual/automatic seat motion execution, switch debounce, H-bridge PWM, Hall position/end-stop detection, stall/over-current/anti-pinch protection, lumbar drive.
  - [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md) - memory set/recall by door/ignition, presets, NVM persistence with CRC, recall sequencing, anti-clash/safe-position check, easy entry/exit orchestration.
  - [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md) - seat heating closed-loop PWM control, NTC diagnostics, thermal model, ventilation fan and massage control.
  - [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md) - pressure/occupancy sensor and buckle interface, illustrative body-level classification, plausibility checks, status reporting to BCM/restraint gateway and comfort interlock.
- **Basic software services used:** LinIf/LinSM/LinTp (LIN slave stack), Com, Dcm, Dem, FiM, NvM, WdgM, IoHwAb, Adc, Pwm, Dio, Gpt, Spi/I2C (NVM), OS, RTE. LIN master scheduling and CAN FD routing are owned by the BCM.
- **Scheduling:** 5 ms switch/Hall sampling and 10 ms motor-current/heater control tasks; 20 ms comfort and plausibility task; 50 ms status/reporting task; 100 ms vehicle-state/occupancy reporting and NVM background task; event-driven ISRs for Hall edges, LIN frames and hardware fault pins (illustrative; detailed task table is in [architecture.md](architecture.md)).

```mermaid
flowchart LR
    BCM["BCM LIN master / body CAN FD"] <-->|"LIN 2.x commands, vehicle state, status"| LIN["LIN transceiver"]
    LIN <--> COM["AUTOSAR BSW: LinIf, LinTp, Dcm, Dem, NvM"]
    SW["Local seat, memory and comfort switches"] --> IO["I/O, ADC and timer drivers"]
    HALL["Hall sensors per axis"] --> IO
    NTC["Heater NTC sensors"] --> IO
    OCCS["Occupancy pressure sensor and buckle switch"] --> IO
    IO <--> RTE["RTE"]
    COM <--> RTE
    RTE <--> POS["SWC-SEAT-POS"]
    RTE <--> MEM["SWC-SEAT-MEM"]
    RTE <--> HVAC["SWC-SEAT-HVAC"]
    RTE <--> OCC["SWC-SEAT-OCC"]
    POS <-->|"IF-SEAT-MEM-005 / IF-SEAT-POS-007"| MEM
    OCC -->|"IF-SEAT-OCC-008"| HVAC
    POS --> HBR["H-bridge drivers"] --> MOT["Seat and lumbar motors"]
    HVAC --> DRV["PWM drivers"] --> LOADS["Heater mats, fans, massage pump"]
    MEM <-->|"IF-SEAT-MEM-006"| NVM["EEPROM / NVM"]
    OCC <-->|"IF-SEAT-OCC-001/002"| OCCS
```

The detailed software architecture, SWC-to-BSW mapping and interface tables are in [architecture.md](architecture.md). The required memory-recall sequence diagram is in [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md) Section 4 and in the [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md); the heating thermal control loop diagram is in [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md).

## 5. Power Modes, Startup, and Shutdown

| Mode | Entry condition | Behaviour | Exit / wake |
|---|---|---|---|
| OFF | KL30 removed | No function; all actuator outputs pulled off by hardware bias resistors | KL30 applied |
| SLEEP | LIN Go-To-Sleep command from BCM, bus idle timeout, or body power-mode sleep and no local switch activity | MCU in stop/standby, LIN transceiver in sleep, sensor excitation and NVM writes completed or aborted safely, motor/heater/fan/pump drivers disabled; target current 100 uA at 12 V, 23 degC (illustrative) | LIN wake-up pulse or frame, local switch activity (if wake enabled), KL30 reconnection |
| STANDBY | Wake detected, application not yet in RUN | Supply and driver self-test, NVM load and CRC check, LIN slave startup, sensor stabilisation | Valid LIN command or vehicle run state |
| RUN | LIN communication established and vehicle power mode ACC/RUN, or local comfort request permitted by config | Full adjustment, memory, heating/ventilation/massage and occupancy reporting; all safety-monitored outputs active | Power-mode sleep, LIN timeout, ignition off / fault |
| LIMP / SAFE | Motion, heater, NVM or communication fault | All motors and comfort loads de-energised; local manual motion may remain available only if position feedback is valid and fault is not in that axis (assumption); recall/easy-entry inhibited; DTC stored | Fault healed and re-normalised, or power cycle |

- **Wake/boot timing target (illustrative):** MCU reset release to LIN slave ready and first status frame within 100 ms after wake, aligned with the wake-response budget in `REQ-BODY-SYS-003` (Body Requirements Catalogue); motors do not start until NVM position/limits are validated (target 50 ms after wake, illustrative). See [working-concept.md](working-concept.md) for the timing breakdown.
- **Shutdown sequence:** on sleep command, stop all motion and comfort outputs first, finish or safely abort any pending NVM write (old record stays valid), park H-bridges and heater/fan/pump drivers off, send a final status frame if the schedule permits, then enter MCU stop/standby and set the LIN transceiver to sleep. Any local-switch event during shutdown is ignored until wake is complete (engineering assumption).
- **Quiescent current:** seat-module target 100 uA at 12 V and 23 degC (illustrative, to be reconciled with `REQ-BODY-SYS-005`); sleeps with occupancy sensor excitation off and all actuator drivers high-impedance/off. Exact budget is an open question in [working-concept.md](working-concept.md).

## 6. Safety and Security

**Functional safety (ISO 26262, illustrative baseline)**

- **Safety goals (preliminary):** avoid unintended or runaway seat motion (entrapment, driver displacement); avoid seat overheating (burn/fire); preserve trustworthy seat memory positions across power loss; report occupant classification validity honestly so restraint/BCM functions can apply their own fallback. ASIL targets are provisional pending the seat HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) and follow the [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md): ASIL B for anti-pinch, position/stall, heater thermal protection and occupant classification validity; ASIL A for recall/inhibit, NVM integrity and easy-entry; QM for manual adjustment, comfort delivery and diagnostic write protection.
- **Safe state:** all motor H-bridges de-energised; heater, fan and massage pump outputs off; memory recall and easy entry inhibited if position feedback, NVM or vehicle-state data is invalid; seat position and learned limits retained in NVM; occupancy status forced to UNKNOWN/INVALID (never a false ADULT/CHILD decision) when sensor data is invalid. Hardware over-current, under-voltage and thermal shutdown paths act independently of application software (engineering assumption based on smart-driver features; [TI smart power switch](https://www.ti.com/lit/ug/tidud91/tidud91.pdf), accessed 2026-12-25).
- **Degradation paths:** Hall failure stops the affected axis and disables automatic recall until normalisation; LIN loss stops all motion within 100 ms and comfort loads off after 200-500 ms timeout; NVM failure with both copies invalid disables recall/easy-entry and sets a DTC while keeping local manual adjustment where safe; heater NTC/current fault latches the affected heater off until cooled and a new request is received; a pad-integrated thermostat/bimetal or thermal fuse is an independent last-resort cut-off ([Webasto CARBONTECH manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), accessed 2026-12-25).
- **Freedom from interference:** QM comfort functions (heating, ventilation, massage) must not write motion setpoints, Hall position variables or memory records; ASIL-relevant motion/memory and comfort data are separated into distinct tasks/partitions with OS memory protection and independent watchdog supervision (AUTOSAR Classic OS/MPU, engineering assumption; `REQ-BODY-SYS-026` in the catalogue).
- **SOTIF (ISO 21448):** current-based anti-pinch can miss soft obstacles, Hall pulse loss at very low speed, ripple/sensorless drift with aged motors and occupant-position effects on the pressure sensor are performance limitations rather than faults; verification must cover low/high temperature, supply extremes, aged mechanisms, soft and rigid obstacles and occupant anthropometry ([ISO 21448:2022](https://www.iso.org/standard/77490.html); [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md), accessed 2026-12-25).

**Occupant detection scope boundary.** SWC-SEAT-OCC provides body-level occupancy classification and belt-buckle status for belt-reminder support and comfort interlocks. It is illustrative and not certified as a restraint OCS; the airbag/restraint decision remains with the restraint ECU and, where fitted, a dedicated certified OCS. Status frames carry a validity/health flag and are consumed with E2E/plausibility protection; invalid sensor data never yields a valid ADULT/CHILD classification (requirement `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-024`; belt-reminder regulatory context in [FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208), accessed 2026-12-25).

**Cybersecurity (ISO/SAE 21434, UN R155/R156)**

- Assets: seat memory profiles and calibration data, motion/comfort commands, diagnostic services (0x2E, 0x2F, 0x31, 0x11), firmware and occupancy classification data. TARA inputs and mitigations are in the [deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) and mapped to `REQ-SEAT-MEM-012`, `REQ-SEAT-POS-017` and `REQ-SEAT-OCC-009`.
- LIN 2.x provides checksum and framing but no sender authentication; published security analysis recommends gateway filtering, cryptographic protection where feasible and physical/plausibility redundancy for LIN-connected body peripherals ([Murvay et al., BCM security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf), accessed 2026-12-25). The seat module therefore validates LIN message counters/checksums, rejects out-of-sequence commands and enforces motion interlocks in the seat module rather than trusting the bus alone.
- Diagnostic writes and actuator overrides require an extended session plus SecurityAccess 0x27 or Authentication 0x29 (where supported), vehicle-stationary interlock, time-limited control and rejection logging ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25). Secure boot, debug lock and signed software updates follow the vehicle CSMS/SUMS under [UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) and [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25.
- Privacy: key-linked or driver-linked seat profiles can reveal driver identity/behaviour; minimise retention, protect NVM reads and document data handling in the vehicle privacy concept (open question; see [deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md)).

## 7. Diagnostics and Update

- **UDS services over UDSonLIN:** 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x14 ClearDiagnosticInformation, 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x27 SecurityAccess (and optionally 0x29 Authentication), 0x28 CommunicationControl, 0x2E WriteDataByIdentifier, 0x2F InputOutputControlByIdentifier, 0x31 RoutineControl, 0x3E TesterPresent, 0x85 ControlDTCSetting; optional 0x34-0x37 download for flash update via the BCM/gateway ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html); [LIN-CIA specifications](https://www.lin-cia.org/specifications/), accessed 2026-12-25). Session/timing and access control follow the body diagnostic requirements `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015`.
- **DTC storage:** diagnostic events are reported to the AUTOSAR Diagnostic Event Manager (Dem) with snapshot data (supply voltage, seat positions, motor current, Hall count/frequency, NTC ADC value, heater duty, vehicle speed/gear, ambient/module temperature). DTC codes below are **illustrative handbook examples** (J2012-style base code plus failure-type byte), not OEM-specific codes. Full detection, debounce, reaction and healing details are in [working-concept.md](working-concept.md).

| SWC / block | Illustrative DTCs | Fault summary | Primary reaction |
|---|---|---|---|
| SWC-SEAT-POS | `B1B01-11`, `B1B01-13`; `B1B02-31`, `B1B02-29`; `B1B03-49`; `B1B04-87`; `B1B05-54` | Motor circuit short/open per axis; Hall no signal/implausible; H-bridge internal fault; LIN loss; position calibration/normalisation missing | Stop affected/ all motors, inhibit automatic recall; emit DTC snapshot; recover after fault healing and normalisation |
| SWC-SEAT-MEM | `B1B10-49`; `B1B11-49`; `B1B12-54` | NVM device/interface failure; memory record CRC/sequence failure; memory/variant not configured | Fall back to valid copy or disable recall/easy-entry, retain manual adjustment where safe, DTC |
| SWC-SEAT-HVAC | `B1B20-11/-13`, `B1B21-11/-13`; `B1B22-11/-13`, `B1B23-11/-13`; `B1B24-29`; `B1B25-97/-13`; `B1B26-97/-13`; `B1B27-11` | Heater short/open (cushion/backrest); NTC short/open; over-temperature/thermal-model plausibility; fan stalled/open; massage pump/valve stalled/open; heater stuck-on | Heater/fan/pump off and latch until cooled/healed; DTC; no auto-resume without new request |
| SWC-SEAT-OCC | `B1B30-11/-13`; `B1B31-29`; `B1B32-29`; `B1B33-54`; `B1B34-11`; `B1B35-87` | Pressure sensor short/open; signal implausible/stuck; classification plausibility uncertain; calibration missing; buckle switch circuit fault; status/command integrity failure | Report UNKNOWN/INVALID with validity flag; DTC; BCM/restraint apply own fallback; seat motion not blocked |
| ECU platform | `B1B40-49`; `B1B41-16`; `B1B42-17` | Internal self-test/RAM/ROM/stack/watchdog failure; supply under-/over-voltage | Safe outputs off; DTC; restart only after self-test passes |

- **Routine control:** 0x31 routines for end-stop normalisation/learning, NVM check/restore defaults, heater/NTC self-test, fan/pump test and occupant-sensor zero/calibration check. All routines require extended session + security access and stationary-vehicle interlock where motion or actuators are involved (`REQ-BODY-SEAT-025`).
- **Software update:** bootloader supports UDS Download (0x34-0x37) and RoutineControl erase/program/verify through the BCM/gateway; image is signed and version-checked, with rollback protection and readable software version (DID) for the life of the vehicle (UN R156, ISO 24089, `REQ-BODY-SYS-030`; illustrative implementation). OTA update of the seat module is performed via the BCM/gateway; direct OTA over LIN is not assumed.

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key SWC requirements | Linked body requirements | Key scenarios |
|---|---|---|---|---|
| [SWC-SEAT-POS](swcs/SWC-SEAT-POS.md) | Seat position control, switch debounce, H-bridge/PWM drive, Hall position counting, end-stop learning, stall/over-current, adaptive current limits, anti-pinch, lumbar drive | `REQ-SEAT-POS-001` to `REQ-SEAT-POS-018` | `REQ-BODY-SEAT-001`, `-002`, `-003`, `-010`, `-011`, `-015`, `-016`, `-022`, `-025` | `SCN-SEAT-POS-001` to `-010`; `SCN-BODY-SEAT-001`, `-003`, `-011`, `-014`, `-016`, `-018`, `-019` |
| [SWC-SEAT-MEM](swcs/SWC-SEAT-MEM.md) | Presets and memory set/recall, recall sequencing and inhibit, NVM with CRC and redundant copies, anti-clash/safe-position check, easy entry/exit | `REQ-SEAT-MEM-001` to `REQ-SEAT-MEM-014` | `REQ-BODY-SEAT-004`, `-005`, `-010`, `-012`, `-013`, `-014`, `-017`, `-023`, `-025` | `SCN-SEAT-MEM-001` to `-009`; `SCN-BODY-SEAT-002`, `-012`, `-015`, `-016`, `-018` |
| [SWC-SEAT-HVAC](swcs/SWC-SEAT-HVAC.md) | Closed-loop heating PWM with NTC, over-temperature and current protection, thermal model, ventilation fan and massage control | `REQ-SEAT-HVAC-001` to `REQ-SEAT-HVAC-014` | `REQ-BODY-SEAT-006`, `-007`, `-008`, `-010`, `-018`, `-019`, `-020`, `-021`, `-024`, `-025` | `SCN-SEAT-HVAC-001` to `-009`; `SCN-BODY-SEAT-004`, `-013`, `-017`, `-018`, `-020` |
| [SWC-SEAT-OCC](swcs/SWC-SEAT-OCC.md) | Occupancy pressure sensor and buckle interface, body-level classification, plausibility, status reporting to BCM/restraint gateway, comfort interlock | `REQ-SEAT-OCC-001` to `REQ-SEAT-OCC-014` | `REQ-BODY-SEAT-008`, `-009`, `-010`, `-024`, `-025` | `SCN-SEAT-OCC-001` to `-009`; `SCN-BODY-SEAT-005`, `-014`, `-020` |

- Full ECU requirement-to-body trace: [requirements-trace.md](requirements-trace.md).
- Architecture, interface and scheduling detail: [architecture.md](architecture.md).
- Power budget, pin allocation, NVM/EEPROM strategy, timing, diagnostics and degradation: [working-concept.md](working-concept.md).
- Upstream function page: [seat-comfort.md](../../book/02-domains/body/03-functions/seat-comfort.md); deep dive: [seat-and-comfort.md](../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 9. Open Questions

1. **Seat variant scope:** which axes, memory slots (2 vs 3), mirror/pedal coupling and easy-entry travel settings are required for each seat variant and market? Confirm the illustrative 5-7 axes and 3 slots.
2. **LIN role and switch topology:** confirm the seat module is a LIN slave of the BCM with local hardwired switches, versus LIN master to a switchpack or CAN FD node; this changes `IF-SEAT-MEM-002`, `IF-SEAT-MEM-003` and diagnostic transport.
3. **Position sensing:** Hall sensors on every axis versus motor-current ripple counting or sensorless positioning; accuracy, drift and re-normalisation strategy (deep dive open questions).
4. **Anti-pinch calibration and market scope:** obstacle stiffness, pinch-force limit, reversal distance, whether manual held-switch motion needs anti-pinch, and whether any market has a seat anti-pinch regulation; ASIL allocation from HARA.
5. **Occupant classification boundary:** is the seat pressure sensor used only for body-level occupancy/belt reminder, or must a separate certified OCS ECU provide the restraint classification? What threshold/calibration ownership and E2E protection apply? Confirm that this illustrative classifier is not used for airbag suppression decisions.
6. **Heater safety limits:** which surface-temperature standard/OEM limit applies (ISO 13732-1 or OEM specification), and what independent thermal cut-off is fitted in the mat (bimetal thermostat, thermal fuse or both)? Confirm calibratable 65 degC / 70 degC targets.
7. **NVM endurance and retention:** expected memory-set and position-save write counts, EEPROM vs data-flash endurance, retention and EOL write strategy; whether position is stored on every move or only at power-down (deep dive open questions).
8. **Cybersecurity mechanisms:** whether LIN diagnostics require 0x27 SecurityAccess only or 0x29 Authentication, whether gateway filtering/SecOC is available for LIN, and whether seat-module firmware is updated OTA or only at workshop.
9. **Quiescent current and power supply:** final sleep-current budget, wake-source list (local switch wake allowed?), separate fused KL30 feeds for logic and actuator power, and low-voltage stop/recovery thresholds.
10. **Occupancy/child-seat interlock for easy entry:** availability and latency of rear-seat occupancy or child-seat signals on the BCM bus, and whether easy-entry travel must be limited or inhibited when the rear seat is occupied.

## 10. References and Reality Cross-Check

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Power seat modules are commonly LIN slaves of the BCM with local Hall position feedback, H-bridge motor drivers and NVM position retention | [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf); [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) | accessed 2026-12-25; TI reference design supports the LIN-slave/Hall baseline; Hella is a vendor product claim for LIN/CAN memory modules |
| Production memory-seat modules store positions in NVM, use Hall pulse counting or motor-current ripple counting, and support anti-pinch and ASIL B critical motor movements | [BMW E46 Central Body Electronics (ST034)](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf); [Lincoln Aviator Front Seats](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html); [Bitron Chassis Seat Control Modules](https://www.bitron.com/en/industries/automotive/chassis) | accessed 2026-12-25; BMW/Lincoln service descriptions and Bitron vendor claim; supports `REQ-BODY-SEAT-015`, `-017`, `-016` |
| Seat heaters are PWM-driven high-side/low-side resistive mats with NTC feedback; a vendor pad example is 71 W at 13.8 V (5.17 A) with an independent bimetal thermostat (40 degC close, 70 degC open) | [Webasto CARBONTECH Installation Manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf); [Honda Insight DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf); [deep dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) | accessed 2026-12-25; vendor example and service data; heat levels and thresholds in this ECU are illustrative and calibratable |
| LIN is a low-cost single-wire body sub-bus with no built-in sender authentication; LIN-connected body peripherals need gateway filtering and plausibility/physical protection | [LIN-CIA specifications](https://www.lin-cia.org/specifications/); [Murvay et al., BCM security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) | accessed 2026-12-25; supports LIN-slave architecture and security assumptions in Section 6 |
| Body ECUs must operate over 9-16 V DC and withstand supply disturbance classes; UDS services and diagnostic access control follow ISO 14229 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7 UDSonLIN](https://www.iso.org/standard/81381.html) | accessed 2026-12-25; standards references; thresholds labelled illustrative where not sourced |
| Occupant classification for restraint decisions is a safety-related restraint-system function; belt-reminder requirements include visual and audible warnings when a front seat is occupied and unbelted | [FMVSS No. 208, 49 CFR 571.208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208); [US7477975 B2](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975); [NHTSA ESV 2003 occupant classification paper](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf) | accessed 2026-12-25; US regulation/patent/paper; OCS classification in this ECU is explicitly body-level and not certified |
| AUTOSAR Classic Platform provides the OS, RTE, communication, diagnostics, NvM and watchdog stack used on body LIN/CAN ECUs | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) | accessed 2026-12-25; vendor-neutral platform description; BSW module usage in this ECU is an engineering baseline |
| ISO 26262 defines the functional-safety lifecycle and ASIL-oriented development; SOTIF (ISO 21448), cybersecurity (ISO/SAE 21434) and software-update management (UN R156 / ISO 24089) apply to body ECUs | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [ISO 21448:2022](https://www.iso.org/standard/77490.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-25; standards and regulations; ASIL values here are preliminary targets, not a certified safety case |

### References

1. [ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
3. [ISO 21448:2022, Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
4. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
5. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
6. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
7. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
8. [ISO 17987-1:2025, Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
9. [ISO 24089:2023, Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
10. [UN Regulation No. 155, cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
11. [UN Regulation No. 156, software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
12. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
13. [LIN-CIA specifications](https://www.lin-cia.org/specifications/) - accessed 2026-12-25.
14. [FMVSS No. 208, 49 CFR 571.208, Occupant Crash Protection (eCFR)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) - accessed 2026-12-25.
15. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25.
16. [TI Smart Power Switch Reference Design for Automotive Seat Heater (tidud91)](https://www.ti.com/lit/ug/tidud91/tidud91.pdf) - accessed 2026-12-25.
17. [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) - accessed 2026-12-25.
18. [Bitron Chassis Seat Control Modules](https://www.bitron.com/en/industries/automotive/chassis) - accessed 2026-12-25.
19. [BMW E46 Central Body Electronics (ST034) training material](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) - accessed 2026-12-25.
20. [Lincoln Aviator Front Seats description and operation](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html) - accessed 2026-12-25.
21. [Webasto CARBONTECH seat heater installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25.
22. [Honda Insight DTC B1C57 passenger heater thermistor circuit open](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) - accessed 2026-12-25.
23. [US7477975 B2 occupant classification threshold calibration patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975) - accessed 2026-12-25.
24. [NHTSA ESV 2003 occupant classification system paper (18ESV-000206)](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf) - accessed 2026-12-25.
25. [Murvay et al., Designing security for in-vehicle networks: a Body Control Module centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25.
26. [Seat and Comfort Deep Dive](../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
27. [Seat Position, Memory and Comfort Control function page](../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25.
28. [Body Requirements Catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
