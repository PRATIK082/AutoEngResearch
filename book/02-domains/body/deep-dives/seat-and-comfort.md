# Seat and Comfort Deep Dive

**Domain:** Body - seat and comfort (`SEAT`)  
**Reference ECU:** Seat module (also called seat control module, driver seat module, or memory seat module) networked with the BCM/gateway, door module, HMI and restraint/occupant-detection ECUs  
**Function page:** [`seat-comfort.md`](../03-functions/seat-comfort.md)  
**Deep-dive ID blocks:** `REQ-BODY-SEAT-011..025`, `SCN-BODY-SEAT-011..020`  
**Status:** Draft research baseline (2026-12-25)

> Values marked *(illustrative)* are engineering starting points for requirement and test definition, not validated calibrations or OEM specifications. Numbers taken from service manuals or vendor documents are marked with their source.

## Purpose

The seat is a mechatronic subsystem: a single powered seat can carry up to 10-14 adjustment motors plus heating, ventilation, massage and lumbar loads, and vendors advertise up to 12-24 adjustment directions ([FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron](https://www.bitron.com/en/industries/automotive/chassis), [AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html), [HIRAIN](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html)). The seat module (SM) is the local controller that drives the motors and comfort loads, reads switchpacks, sensors and occupant-detection interfaces, stores driver profiles in non-volatile memory (NVM), reports status and faults on the vehicle network, and enforces motion, thermal and diagnostic safety rules.

This deep dive gives the engineering baseline behind the customer-visible function: internal architecture, position feedback and memory persistence, heating/ventilation/massage control, occupant-detection and belt-reminder interfaces, anti-pinch and motion limits, a memory-recall sequence, 15 deep-dive requirements, 10 scenarios, diagnostics, safety/security analysis, failure degradation and interfaces. It is also the source of requirements for the seat-module ECU/SWC design layer.

## Scope and Relation to the Function Page

The function page [`seat-comfort.md`](../03-functions/seat-comfort.md) defines the customer-visible seat and comfort behaviour: actors, inputs/outputs, state machine, normal/alternative/fault flows. It owns the function-level requirement block (IDs 001-010) and the function-level scenario block (IDs 001-005) for this function. The function page calls the controller the seat control module (SCM); this deep dive uses seat module (SM) as a synonym for the same logical controller.

This deep dive is the engineering extension of that page and does not restate or renumber its records:

| Aspect | Function page (`../03-functions/seat-comfort.md`) | This deep dive |
|---|---|---|
| Purpose | Customer-visible behaviour, component roles, state model, high-level flows | Internal architecture, control loops, NVM layout, algorithms, diagnostic detail, safety/security, interfaces |
| Requirement IDs | Function-level block 001-010, owned by the function page | Deep-dive extension block `REQ-BODY-SEAT-011..025` |
| Scenario IDs | Function-level block 001-005, owned by the function page | Deep-dive extension block `SCN-BODY-SEAT-011..020` |
| Stakeholder needs | Derived from `StR-BODY-SEAT-001..005` in [stakeholder-needs.md](../04-requirements/stakeholder-needs.md) | Trace each deep-dive requirement to the same need IDs |

**In scope:** position adjustment, memory store/recall, NVM persistence, position feedback (Hall, ripple count, sensorless), seat heating, ventilation, massage, lumbar support, easy entry/exit, occupant-detection and belt-reminder interface, anti-pinch and motion limits, seat-module diagnostics, safety and cybersecurity.

**Out of scope (owned elsewhere):** cabin HVAC regulation, airbag crash sensing and deployment logic, occupant-classification sensor development and its FMVSS 208 calibration, door locking/access control, window anti-pinch, and mirror position control (mirror position may be part of a shared memory profile and is referenced only as an interface). The occupant-detection ECU (OCS) and restraint ECU are treated as external peers. The function page's occupant-classification reporting requirement remains on the function page; where occupant detection is physically integrated in the seat module, both that requirement and this deep dive's interface requirement `REQ-BODY-SEAT-024` apply.

**Stakeholder needs covered:** `StR-BODY-SEAT-001` (comfortable posture adjustment), `StR-BODY-SEAT-002` (memory and easy entry/exit), `StR-BODY-SEAT-003` (safe seat motion under obstruction), `StR-BODY-SEAT-004` (heating, ventilation, massage with over-temperature protection and low parasitic drain), `StR-BODY-SEAT-005` (occupant detection and belt-reminder support).

## Architecture and Components

### Reference architecture

The most common body-domain architecture places a seat module on the vehicle CAN or CAN FD bus to the BCM/gateway, with the seat switchpack and memory switchpack connected by LIN or hardwired resistor ladders. On memory seats, Jaguar/Land Rover service information describes the seat switchpack talking to the seat module over LIN, the seat module hardwired to the adjustment motors, and all memory values and current motor positions stored in non-volatile memory from Hall sensors inside the motors ([Jaguar XF seat modules](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/)); on Land Rover Discovery the memory switchpack is hardwired to the driver door module through a resistor ladder and the door module forwards requests on the medium-speed CAN body bus ([Land Rover Discovery seating operation](https://www.lrdisc.com/seating_operation-572.html)). Other variants make the seat module itself a LIN slave of the BCM: TI's power-seat reference design states that the power seat module is typically a LIN slave and a remote LIN master such as the BCM provides the 1 kOhm pull-up ([TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf)). Vendors also offer seat modules as LIN master with LIN motor/switch slaves, or as CAN FD nodes with OTA and ASIL B support ([FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron](https://www.bitron.com/en/industries/automotive/chassis), [HIRAIN](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html)).

The figure below is the reference architecture used by the requirements and scenarios in this deep dive. It is a logical model: LIN role, sensor-based vs sensorless positioning, and the location of the occupant-detection function vary by OEM.

```mermaid
flowchart LR
    subgraph NET["Cabin network and HMI"]
        MSW["Memory switch pack"]
        SW["Seat switch pack<br/>LIN slave"]
        DDM["Door module"]
        GW["BCM / gateway / zone controller"]
        HMI["Climate panel / HMI"]
        OCS["Occupant detection ECU"]
        RST["Restraint ECU"]
    end
    subgraph SEAT["Seat assembly"]
        SM["Seat module<br/>MCU + safety monitor"]
        NVM["NVM<br/>EEPROM / data flash"]
        MOT["DC motors + H-bridge"]
        HALL["Hall sensors"]
        HT["Heater mats + NTC"]
        FAN["Ventilation fans"]
        MSG["Massage pump / valves / motors"]
        LUM["Lumbar actuator"]
        BKL["Seat belt buckle switch"]
    end
    MSW -->|"hardwired or LIN"| DDM
    DDM <-->|"CAN FD"| GW
    HMI -->|"CAN FD"| GW
    GW <-->|"CAN FD"| SM
    GW <-->|"CAN FD"| OCS
    OCS <-->|"CAN FD"| RST
    SW -->|"LIN"| SM
    SM <-->|"SPI / I2C"| NVM
    SM -->|"PWM / H-bridge"| MOT
    MOT -->|"rotation"| HALL
    HALL -->|"pulses"| SM
    SM -->|"PWM high-side"| HT
    HT -->|"NTC ADC"| SM
    SM -->|"PWM / LIN"| FAN
    SM -->|"LIN / HS"| MSG
    SM -->|"H-bridge"| LUM
    BKL -->|"discrete"| SM
```

### Components and responsibilities

| Component | Typical location | Responsibility | Notes and source |
|---|---|---|---|
| Seat module (SM, DSM, MSM, SCM) | Under the seat cushion frame or under seat | Runs motor control, memory, comfort loads, diagnostics and network gatewaying | On Jaguar XF the module sits under the front of the seat cushion, hardwired to the motors and on CAN to the body bus. Vendors integrate motor drivers, high-side heater drivers, Hall/current sensing and LIN/CAN in one ECU ([Jaguar XF](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/), [IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/)) |
| Adjustment switchpack | Seat side or door | Converts momentary seat switch presses into LIN frames or hardwired requests | On Land Rover Discovery the switchpack converts seat motor switch operation into LIN messages to the seat module. Driver and passenger switchpacks may have permanent battery feeds ([Land Rover Discovery](https://www.lrdisc.com/seating_operation-572.html)) |
| Memory switchpack | Door panel, seat base or door module | Set (M) and slot (1/2/3) requests, LED feedback | On Jaguar/Land Rover the memory switches are hardwired to the driver door module by a resistor-coded network, which sends CAN messages to the seat module ([Land Rover Discovery](https://www.lrdisc.com/seating_operation-572.html), [Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)) |
| NVM (EEPROM or data flash) | Inside seat module | Stores memory slots, current axis positions, learned limits, configuration, counters | Service manuals describe an erasable programmable ROM holding memory values and current motor positions so positions survive supply disruption without recalibration ([Jaguar XF](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/), [BMW E46](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf)) |
| Adjustment motors + H-bridge | Seat frame (fore-aft, height, tilt, recline, headrest, thigh, bolster) | Bidirectional DC motor drive with current sensing | Motors are hardwired to the module in pairs; Hall sensors or current-ripple counting provide feedback. One motor at a time on BMW E46, up to 3 simultaneous movements on Bitron modules ([BMW E46](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf), [Bitron](https://www.bitron.com/en/industries/automotive/chassis)) |
| Hall position sensors | Inside each motor drive unit | Pulse train proportional to rotation; direction inferred from commanded H-bridge polarity | Single square-wave pulse per revolution on BMW E46; pulse count stored with direction of travel ([BMW E46](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf)). TI provides four Hall inputs on its reference design ([TI TIDA-020008](https://www.ti.com/lit/ug/tidued3/tidued3.pdf)) |
| NTC temperature sensors | Laminated in cushion and backrest heater mats | Closed-loop heater temperature feedback and over-temperature detection | NTC embedded in the heater mat near the seat surface, read by the seat ECU ADC ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/)). Some designs use one sensor in the cushion to control both cushion and backrest elements ([JLR heater mat guidance](https://www.discosportforums.co.uk/attachments/diagnosis-heater-mats-pdf.12360/)) |
| Heater mats + power drivers | Cushion, backrest, optional bolsters or leg rest | Resistive heating controlled by high-side or low-side MOSFET PWM | Typical pad 71 W at 13.8 V (5.17 A) in a vendor example; smart high-side switches with integrated diagnostics are common ([Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), [TI smart high-side](https://www.ti.com/lit/ug/tidud91/tidud91.pdf)) |
| Ventilation fans | Cushion and backrest air channels | Multi-level blowing or suction airflow | Small blowers driven by PWM or LIN; suction/blow reversal uses an H-bridge with dead time ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/), [PWM seat climate module article](https://www.chtouautomotiveseat.com/this-paper-introduces-a-seat-heating-and-ventilation-control-module-based-on-pwm-pulse-width-modulation-centered-on-an-mcu-with-high-side-drive-it-realizes-closed-loop-temperature-control-via-ntc-thermistors-and-smooth-fan-speed-regulation-by.html)) |
| Massage actuators | Seat cushion and backrest | Pneumatic pump and valve block with bladders, or vibration/roller motors | Program-driven sequence; pump stall and overload protection required ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/), [CN116061774B](https://patents.google.com/patent/CN116061774B/zh)) |
| Lumbar actuator | Backrest | Inflate/deflate bladders or move a lumbar mechanism | 4-way lumbar may use two inflatable bladders ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)); static contour settings can be part of memory ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html)) |
| Occupant detection ECU (OCS/PODS) | Under front passenger seat or body | Classifies seat occupancy/occupant size for restraint decisions and belt reminder | Bladder pressure sensor and ECU; classification sent over bus to the airbag control module ([US6578871](https://patents.google.com/patent/US6578871), [US7477975](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975)) |
| Seat belt buckle switch | Buckle | Belt buckled/unbuckled status | Hardwired discrete input, debounced and diagnosed for open/short |
| BCM / gateway / zone controller | Body network | Routes HMI, door, speed/gear/ignition and OCS information; hosts belt-reminder logic | In zonal architectures basic seat functions can be hosted in a zone controller while premium functions use a dedicated seat module ([HIRAIN](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html)) |
| Door module / HMI | Door, centre console, climate panel | Memory switch input, seat switch input and user feedback | Memory switch status may be sent by the door module over CAN ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)); HMI climate panel requests heating/ventilation/massage |
| Restraint ECU (airbag control module) | Centre tunnel / body | Crash sensing, airbag deployment decision, consumes OCS classification | OCS sends allow/suppress/indeterminate status to the airbag control module via bidirectional bus ([US6578871](https://patents.google.com/patent/US6578871)) |

## Seat Functions Matrix

| Function | User request path | Actuator / load | Feedback | Control summary | Owning requirements |
|---|---|---|---|---|---|
| Fore-aft, height, tilt | Seat switchpack -> LIN or hardwired -> SM | Bidirectional DC motor per axis | Hall pulses or motor-current ripple count | Move while switch held; stop at soft/hard limits; stall timeout; soft start/stop on premium modules | `REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-015` |
| Backrest recline | Seat switchpack -> SM | Bidirectional DC motor | Hall pulses or ripple count | Same as above; on driver seat recline is moved early during recall for clearance *(illustrative)* | `REQ-BODY-SEAT-011` |
| Headrest, thigh extension, side bolster | Seat switchpack / HMI -> SM | Small DC motor or linkage | Hall pulses / time-based sensorless count | Travel limits learned at end stops; linked headrest motion on some OEMs ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html)) | `REQ-BODY-SEAT-011` |
| Lumbar support | Seat switchpack / HMI -> SM | Pump + valve block or small DC motor | End-stop learning, pump timeout, current | Inflate/deflate or 2/4-way; hold position without power; 15 s timeout *(illustrative)* | `REQ-BODY-SEAT-022` |
| Memory store | Memory switchpack -> DDM -> CAN -> SM | None (NVM write) | Read-back and CRC | Set then slot within 5 s *(illustrative window, OEM examples 5 s / 7 s)*; no movement | `REQ-BODY-SEAT-012`, `REQ-BODY-SEAT-017` |
| Memory recall | Memory switchpack -> DDM or BCM -> CAN -> SM | All memory axes | Hall pulses, NVM target | One-touch or press-and-hold depending on ignition, door and motion state; blocked unless Park/stationary | `REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-014` |
| Easy entry/exit | Ignition/door status via CAN -> SM | Fore-aft motor (high-speed option) | Hall pulses, recorded position | Move rearward on exit and restore on entry; cancel on any user switch; only in Park/stationary | `REQ-BODY-SEAT-023`, `REQ-BODY-SEAT-014` |
| Seat heating | Seat heater switch / HMI -> LIN or CAN -> SM | Cushion and backrest heater mats | NTC temperature, heater current | PWM closed-loop to level target; soft start; over-temp and sensor-fault cut-off; off in sleep | `REQ-BODY-SEAT-018`, `REQ-BODY-SEAT-019` |
| Seat ventilation | Seat switch / HMI -> SM | Cushion and backrest fans | Fan current/status | PWM or LIN speed levels, soft start, stall/open-load detection | `REQ-BODY-SEAT-020` |
| Massage | Seat switch / HMI -> SM | Pump and valves, or vibration motors | Current, program timer, cycle counter | Timed program sequence; duty limit; auto-off; stall and wear diagnostics | `REQ-BODY-SEAT-021` |
| Occupant detection and belt reminder | Occupant weight/pressure + buckle switch | None (information) | OCS status, buckle discrete | Publish occupancy and buckle status on CAN; never modify OCS classification sent to restraint ECU | `REQ-BODY-SEAT-024` |
| Anti-pinch | Automatic motion request (recall, easy entry) | Affected axis | Motor current + Hall pulse rate | Stop and reverse on obstacle; latch direction until new explicit request | `REQ-BODY-SEAT-016` |

## Memory and Position Feedback

### Position sensing

- **Hall pulse counting (sensor-based).** Each motor drive unit carries a Hall sensor that outputs a square-wave pulse train. BMW E46 training material states each position motor contains a Hall sensor providing one pulsed square wave per revolution; the seat module also memorizes the switch direction because the Hall signal alone does not encode direction ([BMW E46 Central Body Electronics](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf)). Position is a signed pulse count relative to a learned reference stop. BMW E6x material notes that when a drive unit blocks, the detected position value is interpreted as the limit stop ([BMW E6x Body Electronics III](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST402%20Body%20Electronics%20III/08%20E6x%20Body%20Electronics.pdf)).
- **Motor-current ripple counting (sensorless alternative).** Lincoln Aviator's driver seat module monitors fluctuations of motor current (ripple count for DC motors) to determine seat position and removes voltage if no movement is detected ([Lincoln Aviator front seats](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)). Merit advertises ripple-count position detection that eliminates feedback sensors and supports up to eight adjustment axes ([Merit seat control modules](https://www.merit-automotive.com/merit-seat-control-modules)).
- **Algorithmic sensorless positioning.** AUMOVIO offers "Sensorless Positioning (SLP)" alongside Hall-based sensing, and FORVIA Hella offers sensor-based and sensor-less positioning options on its memory seat module ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html), [FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html)). Industry commentary notes that sensorless approaches depend on mechanism and motor wear compensation over vehicle life ([Embien](https://www.embien.com/automotive-insights/automotive-seat-control-systems-memory-position-massage-and-multi-motor-ecu-design)).
- **Hard stop vs soft stop.** Lincoln describes a hard stop as the physical end of travel and a soft stop as a preset distance before it; holding the switch at the hard stop for about one second lets the module establish the soft stop ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)). A stall at an end stop is also used as the reference point for calibration.

### Memory set and recall rules

| Rule | Observed OEM practice | Implication for this deep dive |
|---|---|---|
| Set sequence | Press M/set, then slot within 5 s (Dodge Ram) or 7 s (BMW E46) | Configurable window, 5 s used as *(illustrative)* default in `REQ-BODY-SEAT-012` |
| Number of slots | 3 positions on BMW E46 and Lincoln Aviator; 2 on Dodge Ram example; door modules may store mirror and pedal positions in the same profile | 3 slots as base configuration; mirror/pedal sharing is a scope option |
| Store path | Memory switches to driver door module (resistor ladder) -> CAN to seat module; or LIN switchpack -> seat module; or key-linked personality recall via BCM/RKE | `REQ-BODY-SEAT-012`, `REQ-BODY-SEAT-013` are path-independent; interfaces in `## Interfaces` |
| Recall mode | BMW E46: one-touch when ignition OFF with driver door open, or ignition in accessory/run with door open or closed; press-and-hold when ignition OFF with door closed, or ignition ON | One-touch vs press-and-hold is a state-dependent guard in `REQ-BODY-SEAT-013` |
| Inhibit while moving | Dodge Ram prevents memory recall unless gear selector is in Park or vehicle is moving; Nissan entry/exit assist requires Park | Automatic motion inhibited unless stationary in Park (`REQ-BODY-SEAT-014`) |
| Cancellation | Lincoln cancels easy entry and exit on a valid seat, memory or mirror switch input | Any manual input cancels automatic motion (`REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-023`) |
| Key/personality recall | BMW key memory restores positions linked to the remote key when the vehicle is unlocked; Lincoln receives personality recall from the BCM for RKE transmitters programmed to a memory position | BCM-triggered recall is an alternative trigger handled by the same recall chain |
| Confirmation | Door module and seat module may send memory information to the cluster for chimes/messages ([Land Rover Discovery](https://www.lrdisc.com/seating_operation-572.html)) | Status feedback is part of the recall sequence |

The sequence in `## Sequence Diagram` shows the complete recall path requested for this deep dive: driver press -> door module/seat module -> NVM read -> motor control -> Hall sensor feedback -> done.

### NVM persistence

Service manuals show NVM as a hard requirement, not an optional convenience:

- Jaguar XF: all seat memory values and current motor positions are stored in non-volatile memory; after a power supply disruption the relative memory positions are retained without recalibration, and the stored current positions are adopted as the current positions ([Jaguar XF seat modules](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/)).
- BMW E46: non-volatile memory maintains memory settings if the seat module or battery is disconnected; on-board diagnostics monitor motor circuits for opens, shorts and non-plausible operation ([BMW E46](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf)).
- Lincoln: when a new driver seat module is installed, programmable module installation is required ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)); Nissan's entry/exit assist requires initialization after battery disconnection or driver seat control unit replacement ([Nissan Quest ADP](https://jdmfsm.info/Auto/Japan/Nissan/Quest/E52%20Quest%20%282011-2016%29/2016%20Quest%20E52%20Service%20Manual%20USDM%20%28SM16E00E52U0%29/ADP.pdf)). These are different strategies: keep position valid across power loss (position-in-NVM), or re-initialize from a known stop.

A robust NVM record design (recommended, *(illustrative)*):

| Field | Size (illustrative) | Purpose |
|---|---|---|
| Magic + record version | 16 bit | Detect unprogrammed or migrated data |
| Sequence number | 16 bit | Select newest valid copy after A/B update |
| Seat/module variant code | 16 bit | Reject data from a different seat configuration |
| Memory slots (3 x N axes) | 3 x N x 16 bit | Target pulse counts per axis; slot validity flag |
| Current axis positions | N x 16 bit | Restore current position after KL30 loss |
| Learned limits (min/max per axis) | 2 x N x 16 bit | Soft stops and normalization status |
| Usage counters | 8 x 32 bit | Motor cycles, massage minutes, easy-entry cycles, heater hours |
| CRC-32 over record | 32 bit | Integrity check performed at boot and before recall |

Write strategy: keep two copies (A/B) with sequence numbers; write the inactive copy, verify read-back, then update the sequence number; a power loss mid-write leaves the previous copy valid. Reject a record with bad CRC or implausible axis values, then fall back to the other copy, and if neither is valid, disable automatic recall and require normalization. This is an engineering assumption consistent with the power-loss behaviour described in the service manuals.

### Position tolerances and drift

Memory recall accuracy is not published as a single industry number. Vendor claims include 0.04 mm linear and 0.03 deg angular accuracy for a seat control unit ([NEXUS seat control unit](https://www.elec-nexus.com/product/body-electronics-controllers/seat-control-unit-scu/)) and "tens of Hall counts" style tolerances are typical engineering targets. For this deep dive, +/-5 Hall counts for target stop and +/-2 mm physical repeatability after normalization are used as *(illustrative)* acceptance values in `SCN-BODY-SEAT-011` and must be replaced by mechanism-specific calibration. Drift sources are Hall pulse quantization, belt/gear backlash, soft-stop estimation and thermal expansion; regular hard-stop normalization (or normalization after a stall at the limit) resets the reference.

## Heating, Ventilation, and Massage

### Seat heating

**Power path and load.** Seat heaters are resistive mats in the cushion and backrest (premium variants add bolsters and leg rest). They are switched by high-side or low-side MOSFETs with PWM; a smart high-side switch with integrated protection and diagnostics is a common choice ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/), [TI smart high-side](https://www.ti.com/lit/ug/tidud91/tidud91.pdf)). A vendor heater pad example is rated 71 W at 13.8 V (5.17 A, 2.67 Ohm +/-10%) with a bi-metal thermostat that closes at 40 deg C and cuts off at 70 deg C ([Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf)); a GM service example lists cushion element resistance 2.0-2.5 Ohm and backrest 4.25-4.75 Ohm ([Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)). Power electronics and harness pins must therefore be sized for several amperes per zone.

**Closed-loop temperature control.** An NTC thermistor embedded in or next to the heater mat is read through an ADC voltage divider. The Honda Insight service data shows a typical NTC curve of about 47 kOhm at -10 deg C, 10 kOhm at 20 deg C, 4.5 kOhm at 40 deg C and 3 kOhm at 50 deg C ([Honda DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf)). The controller compares the reading with a target band for the selected level and adjusts PWM duty, often with a fast warm-up phase followed by a hold phase ([PWM seat climate module article](https://www.chtouautomotiveseat.com/this-paper-introduces-a-seat-heating-and-ventilation-control-module-based-on-pwm-pulse-width-modulation-centered-on-an-mcu-with-high-side-drive-it-realizes-closed-loop-temperature-control-via-ntc-thermistors-and-smooth-fan-speed-regulation-by.html)). A published thermal-comfort patent gives example heating set points of 40 deg C for the cushion and 42 deg C for the backrest, with cooling at 29 deg C for both zones ([WO2021126576A1](https://patents.google.com/patent/WO2021126576A1/en)); these are patent examples and are used here as *(illustrative)* calibration starting points.

**PWM parameters.** A vendor article suggests heater PWM in the range of 10 Hz to 1 kHz (low frequency reduces switching loss and EMI because of high thermal inertia) and fan PWM around 20-25 kHz to stay above the audible range; the article stresses these are common ranges to be tuned to the motor, harness and EMC results ([PWM seat climate module article](https://www.chtouautomotiveseat.com/this-paper-introduces-a-seat-heating-and-ventilation-control-module-based-on-pwm-pulse-width-modulation-centered-on-an-mcu-with-high-side-drive-it-realizes-closed-loop-temperature-control-via-ntc-thermistors-and-smooth-fan-speed-regulation-by.html)). A Chinese patent example maps levels 1-3 to 50%, 70% and 90% PWM duty and increases duty when battery voltage falls; those values are explicitly examples ([CN105365625A](https://patents.google.com/patent/CN105365625A/zh)). They are quoted as *(illustrative)* in this deep dive.

**Thermal protection layers.**

1. **Software derating:** reduce duty as the NTC reading approaches the level limit; on some designs the controller also monitors rate of rise, for example reducing and then cutting output if temperature stays between 45 deg C and 70 deg C and rises by 2 deg C or more four consecutive checks, or reaches 70 deg C ([Nissan QX70 service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf)). The function page uses 65 deg C as its illustrative calibrated limit; the 70 deg C vendor value shows the same protection layer in production parts.
2. **Sensor and circuit diagnostics:** NTC open/short is detected as out-of-range ADC voltage and disables the affected heater; heater open/short is detected from current monitoring. Examples from service manuals are given in `## Diagnostics` ([Saab 9-5 DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), [Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)).
3. **Independent hardware cut-off:** the bi-metal thermostat in the pad (40 deg C close, 70 deg C open in the Webasto example) or an independent thermal fuse removes power even if the software or heater FET fails short ([Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf)). A shorted heater FET with software unable to switch off is the classic reason this layer must not depend on the MCU.

Service information also shows that heater diagnostics and availability depend on supply voltage (GM runs heater circuit diagnostics between 9 V and 16 V) and that some architectures disable both heated seats when a shared heater supply fault is present ([Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)).

### Seat ventilation

Ventilation uses small fans or blowers moving air through channels in the cushion and backrest to remove heat and moisture at the occupant interface; it is not a substitute for cabin air conditioning ([PWM seat climate module article](https://www.chtouautomotiveseat.com/this-paper-introduces-a-seat-heating-and-ventilation-control-module-based-on-pwm-pulse-width-modulation-centered-on-an-mcu-with-high-side-drive-it-realizes-closed-loop-temperature-control-via-ntc-thermistors-and-smooth-fan-speed-regulation-by.html)). Fan speed is set per level by PWM duty or by LIN fan commands; soft start limits inrush current; suction/blow reversal uses an H-bridge with dead time and spin-down wait. Fan stall, open load and overcurrent are detected from current sensing or fan status feedback, and the fan is switched off with a DTC when a fault is present ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/), [PWM seat climate module article](https://www.chtouautomotiveseat.com/this-paper-introduces-a-seat-heating-and-ventilation-control-module-based-on-pwm-pulse-width-modulation-centered-on-an-mcu-with-high-side-drive-it-realizes-closed-loop-temperature-control-via-ntc-thermistors-and-smooth-fan-speed-regulation-by.html)). One patent example notes that two seats may not heat and ventilate simultaneously in some configurations, while a single seat can use heating and ventilation together, showing that load sharing is an OEM calibration choice ([CN105365625A](https://patents.google.com/patent/CN105365625A/zh)).

### Seat massage

Massage is implemented either pneumatically (an air pump feeding bladders through a valve block) or mechanically (vibration motors or rollers). Programs are timed sequences of actuator states with intensity and duration; for example a program cycles inflation and deflation across cushion and backrest zones while a timer bounds total run time ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/), [CN116061774B](https://patents.google.com/patent/CN116061774B/zh)). Engineering concerns are:

- **Stall and overload:** if a pump or motor jams, current rises; the module must remove power and set a DTC rather than sustain the stall ([IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/)).
- **Duty cycle and thermal limits:** pump and valve coils have limited continuous duty; programs enforce pause phases and a maximum continuous run time (20 min is used as an *(illustrative)* value in `REQ-BODY-SEAT-021`, consistent with typical comfort auto-off timers; confirm with the OEM specification).
- **Wear:** bladder fatigue, valve leakage and pump brush wear accumulate with cycles. A cumulative cycle counter or operating-minute counter in NVM supports field diagnostics and end-of-life prediction (engineering assumption; no public seat-module wear model was identified).
- **Clean stop:** on power-off, ignition-off or request cancel, the sequence stops at a defined state; vent or hold valves so bladders are not left over-pressurized (assumption).

### Lumbar support

Lumbar support is either a small bidirectional motor driving a mechanism or a pneumatic bladder set. Lincoln's 4-way lumbar assembly contains two inflatable air bladders ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)); AUMOVIO lists memory-recallable static contour settings of the backrest ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html)). For pneumatic designs, position is held without power by closed valves, and leak detection can use pump run time or pressure feedback (assumption); for motorized designs, a self-locking gearbox holds position. Lumbar settings may be stored in the same memory slot as the main axes; the requirement in this deep dive treats lumbar position and travel timeout as part of the seat module's load control (`REQ-BODY-SEAT-022`).

## Occupant Detection and Safety

### Occupant detection principle

Front passenger occupant detection for airbag control is a restraint-system function. A common technology is a fluid-filled bladder under the seat cushion foam connected to a pressure sensor; occupant weight increases bladder pressure, and the controller classifies the seat as empty, child/suppressed, adult/allowed or indeterminate ([US6578871](https://patents.google.com/patent/US6578871), [US7477975](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975)). The classification threshold is calibrated between the worst-case child load and a small adult. The Ford patent describes FMVSS 208 requiring suppression for a child under six years old and deployment for a 5th-percentile adult, quoting example weights of 52.5 lb seated for a 6-year-old and 103-113 lb standing (about 77-85 lb seated) for a 5th-percentile adult, and says calibration values are typically stored in EEPROM ([US7477975](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975)). NHTSA's ESV paper on a production OCS describes distinguishing a 5th-percentile adult female dummy from a 6-year-old child dummy and compensating for belt tension load ([NHTSA ESV 2003](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf)); GAO notes that belt tension sensors may be needed to separate belt load from occupant weight and that bladder-based systems are one of the advanced airbag technologies ([GAO-01-596](https://www.govinfo.gov/content/pkg/GAOREPORTS-GAO-01-596/html/GAOREPORTS-GAO-01-596.htm)). A multi-chamber bladder and position compensation improve robustness against occupant position ([US6578871](https://patents.google.com/patent/US6578871)).

### What the seat module does with occupant data

On the function page, the occupant-classification requirement (function-page requirement 009) assigns occupant classification and its reporting to the restraint controller to the occupant detection function. In this deep dive's reference architecture, that classification function is hosted by the external OCS ECU; where occupant detection is physically integrated in the seat module, the function-page requirement applies to the integrated module.

The seat module's role in the reference architecture is not to classify occupants:

- The OCS ECU sends occupant status to the restraint ECU (airbag control module) on the safety bus and makes the occupancy/classification available to body functions ([US6578871](https://patents.google.com/patent/US6578871)).
- The seat module reads the seat belt buckle switch, receives occupant status from the OCS ECU or BCM, and publishes occupancy and buckle status on CAN for the seat belt reminder and comfort functions (`REQ-BODY-SEAT-024`). It must not alter the classification that goes to the restraint ECU.
- **Consistency rule:** missing or invalid OCS data is flagged to the BCM; the restraint ECU and BCM apply their own defined fallback strategies (for example, belt reminder default and airbag suppression default are restraint/body OEM decisions, not seat-module decisions).
- **Belt reminder regulation:** FMVSS 208 S7.5 requires a front seat belt warning: a visual warning active whenever the ignition is on/start, the seat is occupied and the belt is not in use, and an audible first-phase warning that continues for at least 30 seconds unless the belt is buckled, the seat becomes unoccupied, or the second phase starts ([49 CFR 571.208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208)). Market-specific requirements outside the US (for example UN belt-reminder regulations) must be confirmed in `## Open Questions`.

### Illustrative occupant status handling

| Occupant status | Typical source | Belt reminder behavior (illustrative) | Restraint / OCS use | Seat comfort use (assumption) |
|---|---|---|---|---|
| Empty | OCS pressure below empty threshold or separate occupancy sensor | Passenger reminder off; belt buckle open is not a fault | Airbag suppressed for empty seat | Heating/ventilation allowed until auto-off |
| Child seat / small occupant | OCS calibration band between empty and adult threshold | Reminder on if seat detected occupied and belt unbuckled | Passenger airbag suppressed per FMVSS 208 | Heating level may be limited if child-seat mode is detected (OEM decision) |
| Adult | OCS pressure above adult threshold | Reminder on when belt unbuckled | Passenger airbag enabled | Normal comfort operation |
| Indeterminate / OCS fault | Out-of-range pressure, sensor fault, missing message | Reminder follows BCM fallback and a DTC is stored | Restraint ECU applies OCS fault default | No OCS-dependent comfort interlock; seat motion unaffected |

The exact thresholds are calibration data in the OCS ECU, not values owned by the seat module, and are set during FMVSS 208 calibration ([US7477975](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975)).

## Anti-Pinch and Motion Limits

### Why seats need anti-pinch

A powered seat moving without continuous driver control (memory recall, easy entry/exit, welcome motion) can trap limbs, clothing or cargo between the seat and console, door pillar or rear seat. Infineon's seat control module application page states that seat safety functions must be implemented to prevent unintended movement of the seat ([Infineon/EBV functional safety](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262/)). AUMOVIO states that an anti-pinch feature stops automatically and reverses when an obstacle is detected on the main adjustment axes, and Bitron describes a proprietary anti-pinch algorithm with ASIL B on critical motor movements ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html), [Bitron](https://www.bitron.com/en/industries/automotive/chassis)).

**Scope note:** this research did not identify a US federal anti-pinch requirement for power seats comparable to the power-window rule (FMVSS 118); seat anti-pinch is driven by OEM requirements, customer expectations and ISO 26262 HARA. This is an analysis observation, not a legal conclusion; homologation must confirm per market.

### Detection method

Anti-pinch reuses the motion-feedback signals already present for memory and stall protection:

1. **Motor current:** obstacle contact raises motor current; a calibrated current threshold depends on supply voltage and motor temperature. In sensorless designs the current ripple pattern also carries position information.
2. **Hall pulse frequency:** an obstacle slows or stops the motor; pulse intervals lengthen or pulses disappear.
3. **Joint criterion:** the module trips when current rise and pulse slowdown agree, reducing false trips from mechanical stiffness or cold grease. A stop within 100 ms and a reversal of up to 20 mm or 2 s are used as *(illustrative)* values in `REQ-BODY-SEAT-016`, aligned with the function-page anti-pinch baseline; obstacle force limits, stiffness and false-trip rate must be calibrated against the mechanism.

### Reaction strategy

- Stop the affected axis, then reverse it by the calibrated distance or to the last safe position.
- Cancel the automatic sequence (recall or easy entry) and inform the network; do not auto-retry in a loop.
- Block automatic motion in that direction until a new explicit user request is accepted (`REQ-BODY-SEAT-016`).
- The function-page baseline applies stop-and-reverse when a seat axis is moving under manual or automatic control and motor current rise coincides with a Hall pulse-rate drop (the function page's anti-pinch requirement, requirement 003). Some OEM descriptions emphasise anti-pinch on automatic adjustment ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html)); `REQ-BODY-SEAT-016` in this deep dive therefore adds the automatic-motion specific behaviour (event report and direction latch until a new explicit request), while the held-switch calibration stays with the function-page requirement.

### Motion limits, interlocks and thermal protection

| Limit / interlock | Mechanism | Source or basis |
|---|---|---|
| Hard/soft stops | Physical stop plus learned soft stop before the stop; end-stop learning at installation or after service | Lincoln holds the switch at the hard stop for about one second to set the soft stop ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)); BMW interprets blocking as the limit stop ([BMW E6x](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST402%20Body%20Electronics%20III/08%20E6x%20Body%20Electronics.pdf)) |
| Recall/easy-entry inhibit | No automatic motion unless stationary in Park and speed/gear signals valid | Dodge Ram recall blocked unless Park or vehicle moving ([Dodge Ram](https://workshop-manuals.com/dodge/ram_3500_2wd/l6-6.7l_dsl_turbo/relays_and_modules/relays_and_modules_body_and_frame/memory_positioning_module/component_information/description_and_operation/memory_seat_module_description/page_38/)); Nissan exit assist requires P ([Nissan Quest ADP](https://jdmfsm.info/Auto/Japan/Nissan/Quest/E52%20Quest%20%282011-2016%29/2016%20Quest%20E52%20Service%20Manual%20USDM%20%28SM16E00E52U0%29/ADP.pdf)) |
| Stall timeout | Motor de-energized if no movement or movement takes too long | Lincoln removes voltage if no movement is detected ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)); 15-20 s total run timeout is *(illustrative)* |
| Motor thermal model | I^2t or duty-cycle derating; soft start and two-speed control limit inrush and heating | HIRAIN describes dual-speed adjustment, soft start and stop and quiet control ([HIRAIN](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html)) |
| Simultaneous axis limit | Limit the number of axes moving at once (for example up to 3) to cap peak current | Bitron supports up to 3 simultaneous movements among up to 10 motors ([Bitron](https://www.bitron.com/en/industries/automotive/chassis)) |
| Low-voltage cut-off | Stop motors and reject NVM writes below about 9 V, recover with hysteresis above about 9.5 V *(illustrative)* | GM runs heater diagnostics between 9 V and 16 V ([Chevrolet Tahoe](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)); exact cut-off to be calibrated |
| Rear-occupant / child-seat inhibit | Reduce or inhibit easy-entry travel when rear seat is occupied or a child seat is detected | Stakeholder need `StR-BODY-SEAT-003`; implementation depends on available occupancy signals (open question) |

## Sequence Diagram

The required seat-memory recall sequence is shown below. It covers the complete chain: driver presses recall -> memory switch pack and door module/BCM -> seat module -> NVM read -> motor control -> Hall sensor feedback -> completion. The inhibit branch (`REQ-BODY-SEAT-014`) and NVM validation (`REQ-BODY-SEAT-017`) are included because they guard the same chain.

```mermaid
sequenceDiagram
    actor DRV as Driver
    participant MSW as Memory switch pack
    participant DDM as Door module and BCM
    participant SM as Seat module
    participant NVM as NVM EEPROM
    participant MOT as Motor and H-bridge
    participant HALL as Hall sensor

    DRV->>MSW: Press recall button 1
    MSW->>DDM: Recall slot 1 request via resistor ladder or LIN
    DDM->>SM: Seat memory recall slot 1 over CAN FD
    SM->>SM: Check power mode, vehicle speed and gear
    alt Vehicle moving or gear not Park
        SM-->>DDM: Recall rejected, status inhibited
        DDM-->>DRV: No seat movement, optional cluster message
    else Recall permitted
        SM->>NVM: Read slot 1 record and CRC
        NVM-->>SM: Target position for each axis
        SM->>SM: Validate CRC and axis range limits
        loop For each axis until target reached
            SM->>MOT: Enable H-bridge toward target
            MOT-->>HALL: Motor rotation produces pulses
            HALL-->>SM: Pulse edge interrupt
            SM->>SM: Update position and check stall or obstacle
        end
        SM->>MOT: Disable H-bridge at target within tolerance
        SM-->>DDM: Recall complete, status OK
        DDM-->>DRV: Optional chime or HMI confirmation
    end
```

Sequence notes and timing budgets (all *(illustrative)* unless sourced):

- Switch press to CAN request at the seat module: <= 100 ms (includes debounce and door-module forwarding).
- NVM read and CRC validation: <= 50 ms before first motor starts.
- First axis starts moving <= 300 ms after the accepted request; driver-critical axes (fore-aft, recline) are moved first or in parallel with at most 3 simultaneous axes ([Bitron](https://www.bitron.com/en/industries/automotive/chassis)).
- Axis stops when the Hall count reaches the stored target within tolerance (`+/-5 counts` illustrative); whole recall completes in <= 15 s (illustrative; depends on travel distance and motor speed).
- If the LIN switchpack or CAN link fails during recall, the same stop path as `REQ-BODY-SEAT-011` applies.

## Requirements

The 15 requirements below form the deep-dive extension block `REQ-BODY-SEAT-011..025`. ASIL values are preliminary targets pending the seat HARA per ISO 26262-3 and are aligned with the function page's provisional allocation: `REQ-BODY-SEAT-013`, `-014`, `-017` and `-023` target ASIL A; `-015`, `-016`, `-019` and `-024` target ASIL B; manual adjustment, comfort and diagnostic protection functions are QM. Vendors claim seat modules and critical motor movements up to ASIL B ([FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron](https://www.bitron.com/en/industries/automotive/chassis), [HIRAIN](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html)). Numeric thresholds marked *(illustrative)* must be calibrated and re-verified for each seat mechanism.

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-BODY-SEAT-011 | Manual position adjustment and command-loss stop | The seat module shall energize only the adjustment axis or axes named in a valid switch or HMI request, and shall de-energize all seat motors within 100 ms (illustrative) after the request is removed or becomes invalid, and within 100 ms (illustrative) after a LIN switchpack or vehicle-state signal timeout (default 200 ms, illustrative). | Manual adjustment must be predictable and must fail safe on lost or corrupted commands. | QM | StR-BODY-SEAT-001 | Test - HIL fault injection and bench test | SCN-BODY-SEAT-018, SCN-BODY-SEAT-019 | Draft |
| REQ-BODY-SEAT-012 | Memory position store | The seat module shall store the current position of every memory-relevant axis into the selected slot (1, 2, 3) only when a valid set request is active or precedes the slot request within 5 s (illustrative), and shall ignore slot requests that have no concurrent or preceding set request. | Prevents accidental overwrite of stored driver profiles. | QM | StR-BODY-SEAT-002 | Test - HIL and bench test | SCN-BODY-SEAT-012 | Draft |
| REQ-BODY-SEAT-013 | Memory recall execution and cancellation | When the vehicle is stationary in Park and either the driver door is open or ignition is OFF (illustrative one-touch conditions), the seat module shall recall the selected slot on a single recall request; in all other permitted states it shall move the seat only while the recall button is continuously pressed and shall stop within 100 ms (illustrative) when the button is released, any manual seat switch is operated, or a recall-inhibit condition occurs. | Gives convenient one-touch recall while letting the driver interrupt motion when seated in the vehicle. | A | StR-BODY-SEAT-002 | Test - HIL and vehicle test | SCN-BODY-SEAT-011, SCN-BODY-SEAT-015 | Draft |
| REQ-BODY-SEAT-014 | Recall and automatic-motion inhibit | The seat module shall reject memory recall and easy entry/exit requests and shall not initiate automatic seat movement when vehicle speed is greater than 0 km/h, when gear is not Park, or when vehicle speed or gear status is missing or invalid. | Unintended seat movement while driving can displace the driver from pedals and controls. | A | StR-BODY-SEAT-003 | Test - HIL fault injection and vehicle test | SCN-BODY-SEAT-015 | Draft |
| REQ-BODY-SEAT-015 | Position feedback and stall detection | The seat module shall count Hall pulses for each moving axis and shall stop and de-energize the affected motor within 100 ms (illustrative) after detecting that pulses are absent while the motor is energized or that the pulse rate is implausibly low (pulse-loss detection window 200 ms, illustrative), or if the axis stops before reaching a learned limit; it shall set a DTC and disable automatic recall until the fault is healed and the axis is normalized. | Loss of position feedback can cause uncontrolled motion, wrong memory positions or motor overheating. | B | StR-BODY-SEAT-003 | Test - HIL fault injection and bench test | SCN-BODY-SEAT-016 | Draft |
| REQ-BODY-SEAT-016 | Anti-pinch stop and reverse | During automatic seat movement the seat module shall detect an obstacle from motor current rise and Hall pulse plausibility, stop the affected axis within 100 ms (illustrative), reverse it up to 20 mm or 2 s (illustrative, aligned with the function-page anti-pinch baseline), report the event, and block further automatic motion in the same direction until a new explicit user request is received. | Prevents entrapment of occupants and cargo during powered seat motion. | B | StR-BODY-SEAT-003 | Test - HIL, bench test with obstacle fixture and vehicle test | SCN-BODY-SEAT-016, SCN-BODY-SEAT-019 | Draft |
| REQ-BODY-SEAT-017 | NVM persistence and integrity | The seat module shall store memory slots, current axis positions and learned limits in NVM with a CRC and two redundant copies, shall complete or discard an interrupted write without corrupting the previously valid record, and shall retain valid records across loss of KL30. | Stored positions must survive battery disconnection and power failure during writes. | A | StR-BODY-SEAT-002 | Test - bench power-cut and NVM fault injection | SCN-BODY-SEAT-012, SCN-BODY-SEAT-018 | Draft |
| REQ-BODY-SEAT-018 | Closed-loop seat heating | The seat module shall regulate cushion and backrest heater duty cycle by PWM using NTC temperature feedback to the calibrated target temperature for each heating level, shall ramp heater duty on start-up, and shall keep all heater outputs off when ignition is OFF or the comfort function is not active. | Provides stable, comfortable heating without unnecessary parasitic drain. | QM | StR-BODY-SEAT-004 | Test - HIL and bench thermal test | SCN-BODY-SEAT-013 | Draft |
| REQ-BODY-SEAT-019 | Heater thermal protection and diagnostics | The seat module shall reduce heater duty when an NTC reading approaches the level limit, shall switch off the affected heater within 1 s (illustrative) when an NTC is open or shorted, when temperature exceeds the absolute cut-off (calibrated; function page illustrative 65 deg C, vendor thermostat example 70 deg C), or when the heater circuit reports overcurrent or open load, and shall set a DTC. | Over-temperature can burn occupants or damage the seat; cut-off must act independently of normal comfort control. | B | StR-BODY-SEAT-004 | Test - bench thermal test and fault injection | SCN-BODY-SEAT-013, SCN-BODY-SEAT-017 | Draft |
| REQ-BODY-SEAT-020 | Ventilation fan control | The seat module shall drive each ventilation fan to the requested speed level using PWM or a LIN fan command with soft start, and shall detect fan stall or open load, switch off the affected fan and set a DTC. | Multi-level ventilation must run quietly and must not sustain a stalled fan. | QM | StR-BODY-SEAT-004 | Test - HIL and bench test | SCN-BODY-SEAT-014 | Draft |
| REQ-BODY-SEAT-021 | Massage program execution and wear protection | The seat module shall execute the selected massage program as a timed pump, valve or motor sequence, shall enforce a maximum continuous run time (for example 20 min, illustrative), shall detect actuator stall or overcurrent, and shall maintain a cumulative cycle counter in NVM for wear diagnostics. | Programs must feel consistent and actuators must be protected from thermal overload and wear-out. | QM | StR-BODY-SEAT-004 | Test - bench endurance test and HIL fault injection | SCN-BODY-SEAT-014 | Draft |
| REQ-BODY-SEAT-022 | Lumbar support adjustment | The seat module shall drive the lumbar actuator in response to inflate, deflate or directional requests, shall stop at the learned travel limit or after 15 s (illustrative) of continuous pump or motor operation, and shall hold the adjusted lumbar position when the actuator is de-energized. | Lumbar adjustment supports posture and must not run the pump or motor indefinitely. | QM | StR-BODY-SEAT-001 | Test - bench and HIL test | SCN-BODY-SEAT-014 | Draft |
| REQ-BODY-SEAT-023 | Easy entry and exit | When easy entry/exit is enabled and the vehicle is stationary in Park, the seat module shall record the current driver seat position and move the driver seat rearward by the configured amount (OEM examples: 50.8 mm, 55 mm; 40/80/150 mm settings) on ignition OFF or driver door opening, and shall restore the recorded position on ignition ON or ACC; any manual seat switch, memory recall or mirror switch input shall cancel the motion. | Eases entry and exit for the driver while preserving the preferred driving position and respecting driver override. | A | StR-BODY-SEAT-002 | Test - HIL and vehicle test | SCN-BODY-SEAT-015, SCN-BODY-SEAT-019 | Draft |
| REQ-BODY-SEAT-024 | Occupant detection and belt buckle interface | The seat module shall read the seat belt buckle switch, receive the occupant detection status from the occupant detection ECU, publish seat occupancy and buckle status on CAN within 100 ms (illustrative) of a change, flag missing or invalid occupant detection data to the BCM, and shall not alter the occupant classification transmitted to the restraint ECU. | Belt-reminder compliance and restraint decisions depend on correct, timely occupancy and buckle status. | B | StR-BODY-SEAT-005 | Test - HIL and bench test | SCN-BODY-SEAT-020 | Draft |
| REQ-BODY-SEAT-025 | Diagnostic and memory write protection | The seat module shall reject UDS WriteDataByIdentifier, RoutineControl or InputOutputControl requests that change seat memory, position calibration or actuator outputs unless a valid SecurityAccess (0x27) or authenticated diagnostic session is active, shall not actuate motors from diagnostic commands while the vehicle is moving, and shall record rejected write attempts in diagnostic event memory. | Memory profiles and actuator overrides are safety- and security-relevant assets reachable through the diagnostic interface. | QM | ISO/SAE 21434 TARA (Assumption) | Test - penetration test and HIL test | SCN-BODY-SEAT-020 | Draft |

## Scenarios

Each scenario uses the full record fields and a Given/When/Then form. All ten scenario IDs (`SCN-BODY-SEAT-011..020`) are in the deep-dive extension block and each links only to deep-dive requirements or to the external requirement sets named in the text.

#### SCN-BODY-SEAT-011 - Memory recall from door-mounted switch pack (normal)

- **Scenario ID**: SCN-BODY-SEAT-011
- **Title**: Memory recall from door-mounted switch pack (normal)
- **Preconditions**: Vehicle stationary in Park; ignition OFF and driver door open (one-touch condition); slot 1 holds a valid record in NVM; seat is at a different position; battery 12.5 V (illustrative).
- **Trigger**: Driver presses memory button 1 on the door or door-module switch pack.
- **Expected Behaviour**: Door module forwards the request over CAN FD to the seat module; seat module reads slot 1 from NVM, validates CRC and range, moves axes in a safe order (fore-aft and recline first, at most 3 axes in parallel, illustrative), stops each axis within +/-5 Hall counts (illustrative) of target, completes in <= 15 s (illustrative), broadcasts recall-complete status and stores no DTC.
- **Fault Injection**: None.
- **Recovery**: Not applicable; driver may cancel at any time by operating a seat switch (see SCN-BODY-SEAT-015).
- **Linked Requirements**: REQ-BODY-SEAT-013
- **Given**: the vehicle is stationary in Park with the driver door open, ignition OFF, and a valid position stored in slot 1.
- **When**: the driver presses memory button 1 once.
- **Then**: the seat moves to slot 1 and reports recall complete within the timing budget, with no DTC.

#### SCN-BODY-SEAT-012 - Memory store and NVM retention across power loss (normal/boundary)

- **Scenario ID**: SCN-BODY-SEAT-012
- **Title**: Memory store and NVM retention across power loss (normal/boundary)
- **Preconditions**: Ignition ON; seat at a new preferred position; slot 2 holds an older valid record.
- **Trigger**: Driver presses set, then slot 2 within 5 s (illustrative); at a later run KL30 is disconnected for 60 s, with the disconnect placed 100 ms after the slot press during the NVM write in the fault variant.
- **Expected Behaviour**: New positions are written to both NVM copies with CRC and sequence number; no motor moves during store; confirmation is given (assumption); after KL30 reconnect the stored current position is adopted and recall of slot 2 reaches the new position without recalibration.
- **Fault Injection**: KL30 removed 100 ms (illustrative) after the slot button press during an NVM write.
- **Recovery**: CRC check rejects the incomplete copy; the previous valid copy and the old slot 2 record remain usable; seat module reports write-failed status and stores an NVM DTC (for example B1C01 style, illustrative, aligned with function page example B1C01); current position is restored from the last valid record.
- **Linked Requirements**: REQ-BODY-SEAT-012, REQ-BODY-SEAT-017
- **Given**: ignition ON and a valid older record in slot 2.
- **When**: the driver presses set and slot 2 within 5 s and power is later interrupted during the write.
- **Then**: after power returns, slot 2 and the current position are valid and no NVM corruption occurs.

#### SCN-BODY-SEAT-013 - Heated seat closed-loop control and over-temperature cut-off (normal/boundary)

- **Scenario ID**: SCN-BODY-SEAT-013
- **Title**: Heated seat closed-loop control and over-temperature cut-off (normal/boundary)
- **Preconditions**: Ignition ON; ambient 20 deg C; NTC reading valid; seat empty; supply 12.5 V.
- **Trigger**: Occupant selects heating level 3 via HMI or seat heater switch; in the boundary variant the NTC is heated toward the cut-off.
- **Expected Behaviour**: Heater PWM ramps up softly; cushion and backrest reach calibrated targets (for example 40 deg C cushion and 42 deg C backrest from the patent example, illustrative) and hold within +/-2 deg C (illustrative); duty reduces as the target is approached. At 70 deg C (vendor thermostat example; the function page uses 65 deg C as its illustrative calibrated limit) or on the Nissan-style rate-of-rise rule (2 deg C or more on four consecutive checks), duty reduces and the heater switches off; status reports the active level and cut-off.
- **Fault Injection**: NTC driven to open-circuit voltage (>5 V equivalent for more than 1 s).
- **Recovery**: Affected heater is disabled within 1 s and a DTC is stored (for example sourced B1925-05 style or function-page illustrative B1D02); heating stays latched off until the fault is removed, the NTC is valid for 3 s and the ignition is cycled; history DTC is retained.
- **Linked Requirements**: REQ-BODY-SEAT-018, REQ-BODY-SEAT-019
- **Given**: ignition ON with a valid NTC and ambient 20 deg C.
- **When**: level 3 heating is requested and, in the variant, the NTC signal fails open.
- **Then**: closed-loop heating reaches and holds the target; on NTC failure the heater turns off, a DTC is set and heating stays disabled until recovery.

#### SCN-BODY-SEAT-014 - Ventilation, massage and lumbar support (normal)

- **Scenario ID**: SCN-BODY-SEAT-014
- **Title**: Ventilation, massage and lumbar support (normal)
- **Preconditions**: Ignition ON; supply 12.6 V; ventilation and massage available; lumbar at neutral.
- **Trigger**: Occupant requests ventilation level 2, massage program "wave" and lumbar inflate via HMI or seat switch.
- **Expected Behaviour**: Fan soft-starts to level 2 within 2 s (illustrative); pump and valves follow the program sequence timing; lumbar inflates to the requested position and holds with power removed; total seat load stays within the seat power budget; massage stops automatically at 20 min (illustrative) and reports program complete; no DTC.
- **Fault Injection**: Massage pump stall and ventilation fan open load (fault variant).
- **Recovery**: Affected actuator is switched off and a DTC is stored for the pump or fan; the other comfort functions continue; lumbar position remains held.
- **Linked Requirements**: REQ-BODY-SEAT-020, REQ-BODY-SEAT-021, REQ-BODY-SEAT-022
- **Given**: ignition ON and all comfort functions available.
- **When**: ventilation level 2, massage program "wave" and lumbar inflate are requested.
- **Then**: each function runs to its level, timing or position and, in the fault variant, only the faulty actuator is switched off with a DTC.

#### SCN-BODY-SEAT-015 - Easy exit/entry, cancellation and driving inhibit (normal/boundary)

- **Scenario ID**: SCN-BODY-SEAT-015
- **Title**: Easy exit/entry, cancellation and driving inhibit (normal/boundary)
- **Preconditions**: Easy entry/exit enabled; vehicle stationary in Park; ignition ON; driver seat at the preferred position; slot 1 stored.
- **Trigger**: Ignition OFF and driver door opens; later ignition ON; separately, at 20 km/h in Drive, the driver presses recall 1.
- **Expected Behaviour**: Seat records the current position and moves rearward the configured amount (for example 50 mm, illustrative; Nissan offers 40/80/150 mm settings) within 10 s (illustrative); ignition ON restores the recorded position; any manual seat, mirror or memory switch input cancels the motion. At 20 km/h in Drive the recall request is rejected, no motor is energized and "inhibited" status is broadcast.
- **Fault Injection**: Vehicle speed CAN signal is missing or invalid.
- **Recovery**: Missing speed is treated as not stationary, so automatic motion is inhibited and a missing-message DTC is stored (for example B1F02-87, illustrative, aligned with function page example B1F02); manual adjustment with a held switch remains possible (assumption) until the signal recovers.
- **Linked Requirements**: REQ-BODY-SEAT-013, REQ-BODY-SEAT-014, REQ-BODY-SEAT-023
- **Given**: easy entry/exit is enabled and the vehicle is stationary in Park.
- **When**: the ignition is switched OFF and the driver door opens, and later a recall is requested while driving at 20 km/h in Drive.
- **Then**: easy exit moves the seat rearward and easy entry restores it, while the request while driving is rejected with no motion.

#### SCN-BODY-SEAT-016 - Hall sensor loss during memory recall (sensor failure)

- **Scenario ID**: SCN-BODY-SEAT-016
- **Title**: Hall sensor loss during memory recall (sensor failure)
- **Preconditions**: Stationary in Park; recall in progress; seat moving fore-aft.
- **Trigger**: The Hall signal circuit opens (stuck low) while the motor is energized.
- **Expected Behaviour**: Within 300 ms of pulse loss (200 ms detection window plus 100 ms reaction, illustrative) the seat module de-energizes the motor and all axes in the recall, sets DTCs (for example B1B05-86 and B1B10-54, illustrative, aligned with function page examples B1B05 and B1B10) and broadcasts recall failed; automatic recall is disabled until the fault is healed and the axis is normalized.
- **Fault Injection**: Hall sensor line open circuit or stuck-at-low.
- **Recovery**: After repair, a UDS RoutineControl (0x31) normalization drives the axis to its hard stop to relearn position; fault clears after a valid ignition cycle and history DTC is retained.
- **Linked Requirements**: REQ-BODY-SEAT-015, REQ-BODY-SEAT-016
- **Given**: a memory recall is moving the seat and the Hall sensor signal is present.
- **When**: the Hall signal is lost while the motor is energized.
- **Then**: the motor stops within the feedback-loss budget, a DTC is stored and recall is disabled until normalization.

#### SCN-BODY-SEAT-017 - Heater short to ground and NTC open circuit (actuator/sensor failure)

- **Scenario ID**: SCN-BODY-SEAT-017
- **Title**: Heater short to ground and NTC open circuit (actuator/sensor failure)
- **Preconditions**: Heating level 2 active; ignition ON; supply 13.5 V.
- **Trigger**: Cushion heater output shorts to ground; in a second run the backrest NTC opens.
- **Expected Behaviour**: The high-side driver limits current and turns off the output within 100 ms (illustrative); the seat module stores a heater-circuit DTC (for example B2425 style) and disables the affected heater. An open NTC stores a thermistor DTC (for example B1925-05 style) and disables the affected heater; other seat functions are unaffected.
- **Fault Injection**: Short to ground on the cushion heater circuit; open NTC on the backrest.
- **Recovery**: After the fault is removed, the heater is restored only after a valid NTC for 3 s and an ignition cycle; history DTC and occurrence counter are retained.
- **Linked Requirements**: REQ-BODY-SEAT-019
- **Given**: level 2 heating is active with a valid NTC.
- **When**: the cushion heater shorts to ground or the backrest NTC opens.
- **Then**: the affected heater is switched off within the reaction time, a DTC is stored and recovery requires fault removal plus an ignition cycle.

#### SCN-BODY-SEAT-018 - Low voltage during adjustment and memory set (low voltage)

- **Scenario ID**: SCN-BODY-SEAT-018
- **Title**: Low voltage during adjustment and memory set (low voltage)
- **Preconditions**: Ignition ON; driver holds the fore-aft switch and presses set then slot 1; supply 12 V.
- **Trigger**: Supply ramps down to 7.5 V (below the 9 V illustrative threshold) for 500 ms.
- **Expected Behaviour**: Motors are de-energized within 100 ms (illustrative) before H-bridge undervoltage lockout; the memory store is rejected with error feedback; existing NVM records are unchanged; when supply recovers above 9.5 V (hysteresis, illustrative) the seat returns to idle and accepts requests; a supply-voltage DTC may be stored.
- **Fault Injection**: Bench supply drops 12 V -> 7.5 V -> 12 V with repeated power cycling.
- **Recovery**: No unintended motion at power-up; NVM CRC check passes; stored slots remain intact; the user must re-issue the store command.
- **Linked Requirements**: REQ-BODY-SEAT-011, REQ-BODY-SEAT-017
- **Given**: the seat is adjusting and a memory store is in progress at 12 V.
- **When**: the supply falls to 7.5 V and later returns to 12 V.
- **Then**: motion stops safely, the store is rejected, NVM records remain valid and no unintended motion occurs at recovery.

#### SCN-BODY-SEAT-019 - LIN switchpack loss and obstacle during easy entry (network loss/anti-pinch)

- **Scenario ID**: SCN-BODY-SEAT-019
- **Title**: LIN switchpack loss and obstacle during easy entry (network loss/anti-pinch)
- **Preconditions**: Ignition ON; easy entry/exit is moving the driver seat rearward; switchpack is connected on LIN.
- **Trigger**: LIN bus is shorted to ground while the driver holds the switch; separately, a calibrated obstacle fixture blocks rearward motion during automatic easy entry.
- **Expected Behaviour**: On LIN timeout (200 ms, illustrative) all motors stop within 100 ms (illustrative), "switchpack lost" status is broadcast and a DTC is stored (for example B1F01-87, illustrative, aligned with function page example B1F01). On obstacle contact, the axis stops within 100 ms (illustrative), reverses up to 20 mm or 2 s (illustrative, aligned with the function-page anti-pinch baseline), cancels the easy-entry sequence and does not retry until a new explicit request.
- **Fault Injection**: LIN bus short to ground; mechanical obstacle in the seat travel path.
- **Recovery**: After the obstacle is removed, manual adjustment works with the held switch; when LIN communication is restored, normal operation resumes after valid frames for 500 ms (illustrative); history DTC is stored.
- **Linked Requirements**: REQ-BODY-SEAT-011, REQ-BODY-SEAT-016
- **Given**: automatic easy-entry motion is in progress on LIN and a manual switch request is active.
- **When**: the LIN bus is lost or an obstacle blocks the seat.
- **Then**: the motors stop within the reaction budget; an obstacle causes stop and reversal, and the LIN loss stores a DTC.

#### SCN-BODY-SEAT-020 - Occupant status/belt reminder and rejected diagnostic write (diagnostics/security)

- **Scenario ID**: SCN-BODY-SEAT-020
- **Title**: Occupant status/belt reminder and rejected diagnostic write (diagnostics/security)
- **Preconditions**: Ignition ON; front passenger seat empty, then occupied by an adult without the belt buckled; OCS ECU on CAN; diagnostic tester on CAN FD.
- **Trigger**: Occupant sits (OCS reports occupied, buckle open); an unauthenticated tester sends UDS 0x2E WriteDataByIdentifier to memory slot 1 and 0x2F InputOutputControlByIdentifier to drive the fore-aft motor.
- **Expected Behaviour**: Seat module publishes occupied=1 and buckle=0 within 100 ms (illustrative); BCM and cluster activate the visual belt warning and the audible first phase for at least 30 s per FMVSS 208; OCS classification to the restraint ECU is unchanged. The tester receives negative response 0x33 (security access denied) or 0x22 (conditions not correct) for both 0x2E and 0x2F, motors stay off, NVM is unchanged and the security event is recorded. With 0x27 access, 0x22 reads memory positions correctly.
- **Fault Injection**: OCS message is missing for 200 ms (illustrative) in the fault variant.
- **Recovery**: Seat module flags OCS invalid to the BCM and stores a missing-message DTC (for example B1F02-87, illustrative); BCM and restraint ECU apply their defined fallbacks; normal operation resumes when valid OCS frames return; rejected write attempts remain in event memory.
- **Linked Requirements**: REQ-BODY-SEAT-024, REQ-BODY-SEAT-025
- **Given**: an adult occupies the front passenger seat unbuckled and a tester without security access is connected.
- **When**: the seat occupancy changes and the tester attempts to write seat memory and force the fore-aft motor over UDS.
- **Then**: occupancy and buckle status are published and the belt reminder starts, while both write attempts are rejected with a negative response, no movement and no NVM change.

## Diagnostics

### Diagnostic services

UDS services (ISO 14229-1) used by the seat module and referenced by this deep dive:

| Service | Use on the seat module | Access / condition |
|---|---|---|
| 0x22 ReadDataByIdentifier | Read current axis positions, memory slots, NVM status, occupant/buckle status, variant coding and calibration IDs | Default session; some DIDs require extended session |
| 0x2E WriteDataByIdentifier | Write configuration or service memory data | Requires 0x27 SecurityAccess or 0x29 Authentication (assumption) |
| 0x2F InputOutputControlByIdentifier | Force motor, heater, fan or pump outputs for test | Requires security access, extended session and vehicle stationary; time-limited control with return to ECU control |
| 0x31 RoutineControl | Normalize an axis to its stop, reset NVM to defaults, run actuator self-test | Start routine requires security access and stationary vehicle; result readable with request routine results |
| 0x27 SecurityAccess (optionally 0x29 Authentication) | Authenticate diagnostic writes and actuator overrides | Challenge-response with production keys; integrated with gateway diagnostic firewall (assumption) |
| 0x19 ReadDTCInformation / 0x14 ClearDiagnosticInformation | Read DTC status, snapshot and extended data; clear DTCs | Default session; clearing only with ignition and fault conditions met |
| 0x3E TesterPresent, 0x85 ControlDTCSetting, 0x28 CommunicationControl | Keep session alive, mask DTC setting during test, disable communication | Standard UDS handling |
| 0x11 ECUReset | Restart the seat module after reconfiguration or NVM recovery | Used after service configuration |

### Example DTCs

DTCs marked **sourced** appear in the cited OEM service documentation. DTCs marked **illustrative** follow SAE J2012 descriptor and ISO 14229-1 failure-type-byte formatting and are handbook examples, not OEM-specific codes; their base codes align with the illustrative examples on the function page (B1A10, B1A11, B1B05, B1B10, B1C01, B1C02, B1D01, B1D02, B1D10, B1E01, B1E10, B1F01, B1F02, B1E50) so records stay consistent across pages. On a LIN cluster, diagnostics use UDSonLIN (ISO 14229-7) over ISO 17987-2 transport frames through the BCM/gateway.

| DTC (format) | Description | Detection / enable condition | Module reaction | Healing / notes |
|---|---|---|---|---|
| B1925-02 (sourced) | Driver seat cushion heater temperature sensor circuit short to ground | Sensor signal below 0.6 V for more than 1 s | Heated seat disabled | Clears to history 3 s after signal is normal and ignition is cycled ([Saab WIS](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory)) |
| B1925-05 and B2170-05 (sourced) | Driver/Passenger seat cushion heater temperature sensor circuit high voltage/open | Sensor signal above 5 V for more than 1 s | Heated seat disabled | Same healing and masking (DTC B1325 must not be present) ([Saab WIS](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory)) |
| B2170-02 (sourced) | Passenger seat cushion heater temperature sensor circuit short to ground | Sensor signal below 0.6 V for more than 1 s | Heated seat disabled | Same healing ([Saab WIS](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory)) |
| B1C57 (sourced) | Passenger heater thermistor circuit open | Open NTC circuit; resistance measurement outside NTC curve | Heater disabled | Service procedure replaces sensor or repairs harness ([Honda Insight DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf)) |
| B103A-01, B1038-01 (sourced) | Right/Left front seat heater sensor fault | Heater sensor signal fault | Both elements controlled by the faulty sensor stop | Most likely cause is open circuit in the base heater mat sensor ([JLR heater mat guidance](https://www.discosportforums.co.uk/attachments/diagnosis-heater-mats-pdf.12360/)) |
| B2425, B2430 (sourced) | Driver/Passenger seat heater circuit | Short to voltage, short to ground or open detected on heater control circuits while system voltage 9-16 V | Heated seat(s) disabled | Restored when fault is gone; history DTC stored ([Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)) |
| B1A10-13 (illustrative; base code aligns with function page B1A10) | Fore-aft motor circuit open | No current while motor commanded | Motor disabled, recall inhibited | History after ignition cycle |
| B1A11-11 (illustrative; base code aligns with function page B1A11) | Fore-aft motor circuit short to ground or battery | H-bridge current above limit while enabled | Motor disabled, unsafe direction inhibited, recall inhibited | Heals after 3 good cycles *(illustrative)* |
| B1B05-86 (illustrative; base code aligns with function page B1B05) | Seat axis Hall sensor range/performance (no pulse while motor energized) | No Hall edge for the 200 ms detection window while motor current is applied | Stop axis within 100 ms, disable recall for that axis, DTC | Normalization (0x31) and ignition cycle after repair |
| B1B10-54 (illustrative; base code aligns with function page B1B10) | Seat position feedback plausibility / lost calibration | Hall travel inconsistent with commanded distance, or reference invalid | Inhibit memory recall, require re-homing | Clears after successful normalization |
| B1C01-49 (illustrative; base code aligns with function page B1C01) | Seat memory NVM checksum mismatch | CRC mismatch on both NVM copies at start-up or recall | Reject record, keep last valid/default profile, disable recall, DTC | Re-store profile or service; checksum test via 0x31 |
| B1C02-55 (illustrative; base code aligns with function page B1C02) | Seat memory profile not programmed / module not configured | Empty or invalid sequence counter; configuration flag not set after module replacement | Recall and easy entry disabled for that profile | Programmable module installation is required on a new DSM ([Lincoln Aviator](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)) |
| B1D01-49 (illustrative; base code aligns with function page B1D01) | Seat heater over-temperature | Zone NTC at or above the calibrated limit for 1 s, or hardware comparator trip | Heater off and latched until cool-down plus new request | Heals after cool-down and valid sensor (function-page rule) |
| B1D02-13 (illustrative; base code aligns with function page B1D02) | Seat heater NTC open circuit | ADC at high rail or out of range for 500 ms *(illustrative)* | Heater off for affected zone, DTC | Heals after sensor valid for 3 s and ignition cycle (sourced example) |
| B1E01-97 (illustrative; base code aligns with function page B1E01) | Ventilation blower stall or open load | Blower current or feedback mismatch for 1 s *(illustrative)* | Blower off, DTC | Heals after good cycle |
| B1E10-97 (illustrative; base code aligns with function page B1E10) | Lumbar pump stalled or run-time limit expired | Pump current out of range or 15 s timeout *(illustrative)* | Pump off, valve closed, DTC | Heals after good cycle |
| B1E20-97 (illustrative; new example with no function-page base code) | Massage pump blocked or stalled | Pump current high with no expected pressure or flow (assumption) | Pump off, program cancelled, DTC | Heals after good cycle; cycle counter retained |
| B1F01-87 (illustrative; base code aligns with function page B1F01) | Lost communication with seat switchpack (LIN) | No valid LIN frame for 200 ms *(illustrative)* | All motors stop within 100 ms; LIN switch adjustment unavailable | Recovers after valid frames for 500 ms *(illustrative)* |
| B1F02-87 (illustrative; base code aligns with function page B1F02) | Vehicle-state message missing or invalid (speed, power mode) | Timeout or invalid speed/gear for 200 ms *(illustrative)* | Automatic movement inhibited; manual adjustment per design | Recovers when valid signal returns |
| B1E50-49 (illustrative; base code aligns with function page B1E50) | Occupant detection circuit fault or implausible classification | OCS diagnostic or implausible value beyond 500 ms *(illustrative)* | Flagged to restraint controller, DTC | Restraint controller applies default; clears after valid OCS data |
| U0140 (SAE J2012 example) | Lost communication with body control module | CAN timeout on body bus | Recall, easy entry and remote comfort requests inhibited | Local held-switch adjustment may remain (assumption) |

### Diagnostic enable conditions, debounce and freeze frames

- **Voltage masking:** heater circuit diagnostics run only between 9 V and 16 V in the GM example ([Chevrolet Tahoe](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)); the same window is a reasonable *(illustrative)* mask for motor diagnostics.
- **Debounce:** NTC faults confirm after 1 s out of range (sourced thresholds above); safety-relevant LIN/CAN timeouts use the 200 ms default from the function page, status message timeouts up to 500 ms *(illustrative)*; motor circuit faults after 200-500 ms *(illustrative)*. Healing after 3 consecutive good diagnostic cycles *(illustrative)* unless the OEM specifies otherwise.
- **Freeze-frame / snapshot data (0x19 0x04):** supply voltage, seat position per axis on the affected side, motor current at fault, Hall pulse count or frequency, NTC ADC value, heater duty, vehicle speed, gear, ignition state, and ambient or module temperature.
- **Extended data:** occurrence counter, aging counter, fault confirmation status, first/last occurrence odometer (if available on CAN), and security event counters for rejected diagnostic writes.
- **Reset behaviour:** NTC faults require an ignition cycle after recovery in the sourced example; position faults require axis normalization before memory recall is re-enabled.
- **NVM DTC storage:** DTC snapshot data should be stored in a separate NVM area from seat memory records so a memory-record failure cannot erase diagnostic evidence (assumption).

## Safety and Security

### Functional safety (ISO 26262)

ISO 26262:2018 defines the automotive functional safety lifecycle from concept (HARA) through product development, verification and production ([Infineon/EBV functional safety](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262/)). The seat module has to prevent unintended movement of the seat ([Infineon/EBV seat control application](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262/)) and vendors advertise up to ASIL B for seat-module and critical motor functions ([FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html), [Bitron](https://www.bitron.com/en/industries/automotive/chassis), [HIRAIN](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html)). Preliminary targets follow the function page's provisional allocation: automatic positioning and memory integrity are ASIL A; anti-pinch, travel limits, position feedback, thermal protection and the occupant-classification interface are ASIL B; comfort and diagnostics are QM.

Preliminary HARA summary (targets to be confirmed by the seat HARA per ISO 26262-3):

| Hazard | Operational situation | Potential harm | Preliminary ASIL target | Primary mitigation |
|---|---|---|---|---|
| Unintended or runaway seat motion | Adjustment, recall or easy entry with occupant or cargo in travel path | Pinch, crush, entrapment | B | Anti-pinch (`REQ-BODY-SEAT-016`), stall/Hall monitoring (`REQ-BODY-SEAT-015`), safe de-energized state |
| Automatic seat motion while driving | Recall, easy entry or welcome while vehicle moving | Driver displaced from pedals and controls | A | Motion inhibit on speed/gear (`REQ-BODY-SEAT-014`), one-touch guard and cancellation (`REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-023`) |
| Lost control of seat motion during recall | Motor keeps running after feedback loss or axis stall | Entrapment, motor thermal damage | B | Command-loss stop (`REQ-BODY-SEAT-011`), Hall/stall stop (`REQ-BODY-SEAT-015`), timeout |
| Seat overheating | Heater stuck or NTC failed | Burns, fire, seat damage | B | Closed-loop limit (`REQ-BODY-SEAT-018`), software cut-off and DTC (`REQ-BODY-SEAT-019`), independent thermostat in pad ([Webasto](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf)) |
| Corrupted memory profile | Battery disconnect, NVM write interruption, bit flip | Wrong seat position or unexpected motion | A | CRC and redundant copies (`REQ-BODY-SEAT-017`) |
| Occupant misclassification | OCS sensor, harness or data corruption | Wrong airbag deployment decision, wrong belt reminder | B | Occupant classification reporting (function-page requirement 009, B pending HARA) and seat-module interface (`REQ-BODY-SEAT-024`); restraint ECU plausibility and OCS fault handling ([US6578871](https://patents.google.com/patent/US6578871)) |

**Safe state and degradation architecture:**

- Safe state for motion is all motor H-bridges de-energized; for comfort it is heaters, fans and pumps off. H-bridge drivers provide hardware overcurrent, open-load and thermal shutdown, and a watchdog resets the MCU to the safe state if motion software hangs (assumption based on the diagnostics and ASIL claims in vendor sources).
- Memory recall and easy entry are disabled when position is not trustworthy (Hall fault, both NVM copies invalid, normalization incomplete).
- Independent hardware thermal cut-off (bi-metal thermostat or thermal fuse) remains effective if the MCU or heater FET fails short ([Webasto](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf)).
- Freedom from interference between QM comfort functions (heating, ventilation, massage) and ASIL A/B motion, memory and thermal functions is achieved through memory partitioning, separate tasks and watchdog supervision (AUTOSAR OS memory protection, assumption). Comfort functions must not be able to write motion variables or NVM memory records.
- End-to-end (E2E) protection is recommended for safety-relevant CAN signals (vehicle speed, gear, motion requests if sent by an ASIL-rated peer) and for OCS data consumed by the restraint ECU; the seat module treats missing or invalid speed/gear as "not stationary" (`REQ-BODY-SEAT-014`).

**SOTIF (ISO 21448) considerations:** performance limitations rather than faults can still cause harm: Hall pulse loss at very low speed during breakaway, current-based obstacle detection with soft cargo (which may not raise current), ripple-count drift with aged motors, or occupant position changes affecting OCS thresholds ([US6578871](https://patents.google.com/patent/US6578871), [Embien](https://www.embien.com/automotive-insights/automotive-seat-control-systems-memory-position-massage-and-multi-motor-ecu-design)). Validation should cover low/high temperature, supply extremes, aged mechanisms, soft and rigid obstacles, seat cushion compression and occupant anthropometry. StR-BODY-SEAT-003 also asks to inhibit motion when an occupant or child seat is at risk; using rear-seat occupancy to limit easy-entry travel is an open question.

### Cybersecurity (ISO/SAE 21434)

ISO/SAE 21434:2021 specifies engineering requirements for cybersecurity risk management across concept, product development, production, operation, maintenance and decommissioning of road-vehicle E/E systems, and defines a framework with vocabulary and requirements but does not prescribe specific technologies ([ISO/SAE 21434:2021 preview](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf)). UNECE R155 cybersecurity management requirements are a market driver for a cybersecurity management system and risk assessment ([Kaspersky ICS CERT](https://ics-media.kasperskycontenthub.com/uploads/2024/02/kaspersky-ics-cert-cybersecurity-in-the-automotive-industry-ensuring-compliance-with-unece-regulations-en.pdf)).

Threat analysis and risk assessment (TARA) inputs for the seat module:

| Asset | Threat scenario | Impact | Mitigation | Requirement |
|---|---|---|---|---|
| Seat motion requests on CAN FD | Spoofed recall or easy-entry frame while vehicle is occupied or moving | Entrapment, driver displacement | Gateway filtering, E2E/authenticity protection (SecOC) where the platform supports it, state/plausibility checks (speed, gear, door, request source), rate limiting | `REQ-BODY-SEAT-014`, `REQ-BODY-SEAT-025` |
| LIN switchpack / memory switchpack | Replay or injection on LIN, shorting LIN to force movement | Unintended adjustment | LIN master validates frames and checks switch state consistency; requested axis/direction and duration limits; no automatic motion from LIN alone; physical access assumptions | `REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-013` |
| UDS diagnostics (0x2E, 0x2F, 0x31, 0x11) | Unauthenticated write of memory, calibration or forced actuator control | Memory tamper, forced motion, denial of service | SecurityAccess 0x27 or Authentication 0x29, protected diagnostic session, stationary interlock for actuators, diagnostic firewall on gateway, logging of rejected attempts | `REQ-BODY-SEAT-025` |
| Seat memory profiles and NVM | Unauthorized modification, corruption or deletion | Loss of personal settings, wrong position recall | NVM CRC, redundant copies, variant and range checks, secure boot and HSM-protected keys (assumption), write protection of calibration | `REQ-BODY-SEAT-017` |
| OCS data and occupancy status | Spoofing occupant presence/classification on CAN or sensor lines | Wrong belt reminder or restraint decision | E2E protection and plausibility in the restraint ECU; seat module never modifies OCS classification; separate safety bus where applicable | `REQ-BODY-SEAT-024` |
| Comfort actuator outputs | Forced heater/fan/pump via 0x2F while parked | Battery drain, thermal damage, burn risk if occupant present | Security access, time-limited control, thermal limits and independent thermostat remain active | `REQ-BODY-SEAT-019`, `REQ-BODY-SEAT-025` |
| Firmware and configuration | Malicious OTA or reflash | Persistent control compromise | Secure boot, signed software updates, rollback protection, authenticated diagnostics (assumption) | `REQ-BODY-SEAT-025` |
| Key-linked seat profiles | Driver behaviour or identity inference | Privacy loss | Minimize retention, protect NVM data, document data processing in the privacy concept (assumption) | Open question |

**Security observations from the literature:** CAN and LIN frames carry CRC for accidental errors but no sender authentication; LIN in particular is a low-cost single-wire bus used for body peripherals such as switches, and the security literature states that LIN has no built-in security and recommends gateway filtering, cryptographic protection on safety-critical buses, and redundancy/physical protection where cryptographic means are not feasible ([Murvay et al., BCM security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf)). Diagnostic services such as 0x2F Device Control and 0x22/0x2E/0x31 are legitimate service functions that have been abused in published BCM attacks when unauthenticated ([Murvay et al.](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf), [Automotive Cybersecurity: An Introduction to ISO/SAE 21434](https://www.asau.ru/files/pdf/3137728.pdf)). CAL values, attack feasibility ratings and residual risk are assigned during the TARA and are not asserted here.

## Failure Modes and Degradation

| Failure mode | Effect | Detection | Safe reaction / degradation |
|---|---|---|---|
| Hall sensor open or stuck | Position feedback lost; motor may drive into stall | No pulse while motor enabled; implausible pulse count | Stop affected motor within 100 ms after the 200 ms pulse-loss detection window (300 ms total, illustrative), DTC, disable recall until normalization (`REQ-BODY-SEAT-015`) |
| Hall noise or EMI (extra pulses) | Position drift, wrong recall target | End-of-travel mismatch, soft-stop plausibility check | Stop at limit, re-sync by hard-stop normalization, DTC after threshold |
| Motor open circuit | Axis does not move | No current and no pulses while commanded | De-energize, DTC, other axes remain available |
| Motor short to ground or battery | Unintended torque, high current | H-bridge overcurrent or desaturation detection | Hardware shut-off, DTC, recall inhibited |
| Motor jam or obstacle | Entrapment, motor overheat | Current rise plus pulse slowdown; timeout | Anti-pinch stop and reversal for automatic motion, otherwise stop and timeout (`REQ-BODY-SEAT-016`) |
| LIN switchpack loss | Manual LIN adjustment unavailable | LIN frame timeout (200 ms illustrative) | Stop all motors within 100 ms (illustrative), DTC; CAN recall/easy entry remain possible when stationary (assumption) (`REQ-BODY-SEAT-011`) |
| CAN or gateway loss | HMI, BCM and OCS data unavailable | CAN timeout or E2E failure | Inhibit automatic motion and remote comfort requests, DTC; local held-switch adjustment may continue (assumption) |
| NVM CRC error | Stored positions untrusted | Boot CRC check of both copies | Use valid copy; if neither valid, require normalization and disable recall, DTC (`REQ-BODY-SEAT-017`) |
| NVM write interrupted | Store command fails | Sequence number and CRC check after reboot | Previous record remains valid; write-failed status reported; no corruption |
| Low supply voltage (< 9 V illustrative) | H-bridge undervoltage lockout, incomplete NVM write | Supply monitor | Stop motion before lockout, reject NVM store, hold safe state at power-up (`REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-017`) |
| Overvoltage or load dump | Driver and actuator stress | Supply voltage out of range | Disable outputs, DTC, automatic recovery with hysteresis |
| Heater open circuit | No heat from affected zone | Heater current below threshold | Disable affected heater, DTC (`REQ-BODY-SEAT-019`) |
| Heater short circuit | Overcurrent and local overheating | Current above threshold; supply dip | Hardware current limit and shut-off, DTC; both seats may be disabled if the supply is shared ([Chevrolet Tahoe](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)) |
| Heater stuck on (FET short) | Risk of burn or fire, battery drain | Output commanded off but current persists or NTC rises | Independent thermostat or fuse opens the circuit ([Webasto](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf)); DTC and warning |
| NTC open or short | Loss of temperature feedback; possible runaway or no heat | ADC out of range for more than 1 s (sourced thresholds) | Heater off, DTC, heating disabled until valid for 3 s and ignition cycle (`REQ-BODY-SEAT-019`) |
| Fan stall or open load | No ventilation; stalled fan may overheat | Fan current or status feedback | Switch off fan, DTC (`REQ-BODY-SEAT-020`) |
| Massage pump or motor stall | No massage; sustained stall overheats actuator | Current rise, timeout | Pump or motor off, program cancelled, DTC (`REQ-BODY-SEAT-021`) |
| Lumbar bladder leak or valve failure | Lumbar position slowly lost; pump runs repeatedly | Pump timeout reached on repeated requests (assumption) | Stop pump after 15 s timeout, DTC; other functions unaffected (`REQ-BODY-SEAT-022`) |
| Seat belt buckle switch fault | Wrong belt reminder state | Implausible open or closed state versus occupancy; open/short diagnostic | DTC; reminder strategy follows BCM fallback (assumption) (`REQ-BODY-SEAT-024`) |
| OCS message missing or invalid | Occupancy data unavailable | Timeout or E2E failure | Flag invalid to BCM, DTC; restraint ECU applies its own fault default; seat motion unaffected (`REQ-BODY-SEAT-024`) |
| Seat module replaced without configuration | Memory and easy entry unavailable | Missing calibration flag | DTC and request for programmable module installation or normalization (Lincoln example) |
| Unauthorized diagnostic write | Memory tampered or actuator forced | Security access check; stationary interlock | Negative response, no state change, security event recorded (`REQ-BODY-SEAT-025`) |
| Excessive quiescent current in sleep | Battery drain while parked | Sleep-current measurement and wake counters | All comfort and motor outputs off in sleep; meet vehicle quiescent-current budget (calibratable) |

## Interfaces

| Interface / signal | Peer | Network / bus | Direction | Notes (cycle, timeout) |
|---|---|---|---|---|
| Seat adjustment requests (fore-aft, height, tilt, recline, headrest, thigh, bolster) | Seat switchpack | LIN 2.x / ISO 17987 (switchpack slave, seat module master) or hardwired | In | Event-triggered frames; default 200 ms command-loss timeout then stop within 100 ms *(illustrative)*; invalid or out-of-range request rejected (`REQ-BODY-SEAT-011`) |
| Memory set/recall request | Door module or BCM, from memory switchpack (resistor ladder or LIN) | CAN FD | In | Event plus 100 ms cyclic status *(illustrative)*; 200 ms safety timeout *(illustrative)*; rejected when not stationary in Park (`REQ-BODY-SEAT-013`, `REQ-BODY-SEAT-014`) |
| Seat position and motion status | BCM, gateway, HMI, cluster | CAN FD | Out | 100 ms cyclic *(illustrative)*; recall/motion state, active axis, fault status, completion flag |
| Vehicle speed, gear, ignition, door status | BCM or gateway | CAN FD | In | 20-50 ms cycle *(illustrative)*; missing or invalid speed/gear treated as not stationary (`REQ-BODY-SEAT-014`) |
| Motor drive outputs (one H-bridge per axis) | DC motors | Private 12 V PWM with current sense | Out | PWM 20-25 kHz *(illustrative)* to reduce audible whine; direction by H-bridge polarity; soft start and stop; hardware overcurrent limit |
| Hall sensor inputs | Motor-mounted Hall sensors | Private, 5 V or 12 V open-collector pulse | In | Edge-triggered interrupt; pulse-loss detection window 200 ms and stop within 100 ms *(illustrative)* (`REQ-BODY-SEAT-015`) |
| NTC temperature inputs | Cushion and backrest heater mats | Private analog ADC | In | Sample every 10 ms *(illustrative)*; divider scaling; open/short thresholds; NTC about 10 kOhm at 20 deg C example ([Honda DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf)) |
| Heater outputs | Cushion and backrest heater mats | Private PWM high-side or low-side drivers | Out | PWM 10 Hz-1 kHz vendor guidance *(illustrative)*; current sense; hardware current limit and thermal shutdown (`REQ-BODY-SEAT-018`, `REQ-BODY-SEAT-019`) |
| Ventilation fan control and feedback | Cushion and backrest fans | Private PWM or LIN | Out / In | Level-to-duty map; soft start; stall and open-load feedback (`REQ-BODY-SEAT-020`) |
| Massage pump and valve control | Pump and valve block | Private LIN, high-side or PWM | Out | Program sequence; stall detection; 20 min auto-off *(illustrative)* (`REQ-BODY-SEAT-021`) |
| Lumbar actuator | Lumbar pump/valve block or motor | Private H-bridge or high-side switch | Out | 15 s timeout *(illustrative)*; hold position without power (`REQ-BODY-SEAT-022`) |
| Occupant detection status | OCS ECU | CAN FD (or private if co-located) | In | 50-100 ms cycle *(illustrative)*; 200 ms safety-relevant timeout *(illustrative)*; E2E on the restraint path; seat module does not modify classification (`REQ-BODY-SEAT-024`) |
| Seat belt buckle switch | Buckle switch | Private discrete 12 V or 5 V | In | Debounce 20-50 ms *(illustrative)*; open/short diagnostics (`REQ-BODY-SEAT-024`) |
| Occupancy and buckle status for belt reminder | BCM, cluster | CAN FD | Out | 100 ms cyclic or event on change *(illustrative)*; feeds FMVSS 208 reminder logic ([49 CFR 571.208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208)) |
| Crash or pre-crash signal (optional) | Restraint ECU | CAN FD | In | If supported, inhibits seat motion and may request a safe seat position ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html)) |
| Diagnostic communication | Tester via OBD or gateway | UDS (ISO 14229-1) over CAN FD (ISO 15765-2) | Bidirectional | 0x22, 0x2E, 0x2F, 0x31, 0x27/0x29, 0x19, 0x14, 0x3E, 0x85; secured and interlocked writes (`REQ-BODY-SEAT-025`) |
| Power supply | Fuse box and BCM | Private KL30 permanent, KL15/ACC switched | In | Separate fused supplies for motors and logic (Jaguar/Land Rover example); 9-16 V diagnostic operating window example ([Chevrolet Tahoe](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153)); low-voltage cut-off about 9 V *(illustrative)* |
| Wake and sleep | LIN wake, KL15/ACC, door status | Private / CAN FD | In | Wake on ignition, door activity or LIN bus activity; comfort outputs off in sleep; quiescent current meets vehicle budget (calibratable) |

## Open Questions

1. **ASIL allocation:** which of manual adjustment, memory recall, easy entry/exit, anti-pinch and thermal protection are ASIL B or A for the target OEM and markets? Impact: safety architecture, freedom from interference, E2E scope. Preliminary targets are in `REQ-BODY-SEAT-013..017`, `023`, `019`.
2. **Position sensing technology:** Hall sensors vs current-ripple count vs algorithmic sensorless positioning for each seat variant? Impact: BOM, diagnostics, anti-pinch robustness, drift compensation ([AUMOVIO](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html), [FORVIA Hella](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html)).
3. **Axes, current and thermal budget:** how many axes and simultaneous movements, and what peak and continuous current per seat? Impact: H-bridge sizing, connector pins, PWM strategy, power-mode limits (Bitron up to 10 motors and 3 simultaneous movements; AUMOVIO up to 12 directions).
4. **One-touch recall while seated:** should one-touch recall be allowed when the driver is seated with ignition ON, or must recall require press-and-hold in that state (BMW E46 practice)? Impact: `REQ-BODY-SEAT-013` and anti-pinch scope.
5. **Occupancy sensing for the belt reminder:** is a separate occupancy sensor used for the reminder, or does the OCS status drive it, and how is that reconciled with airbag suppression thresholds? Impact: `REQ-BODY-SEAT-024` and FMVSS 208 evidence.
6. **Surface temperature limit standard:** which limit or standard applies to heated-seat surface temperature (OEM specification vs standards such as ISO 13732-1)? Impact: target temperatures and cut-off thresholds in `REQ-BODY-SEAT-018` and `REQ-BODY-SEAT-019`.
7. **Easy-entry travel and endurance:** 40/80/150 mm settings (Nissan), 50.8 mm (Lincoln), 55 mm (Dodge): what travel options and cycle-life endurance are required? Impact: track and gear wear, `REQ-BODY-SEAT-023`, cycle counters.
8. **Anti-pinch calibration:** obstacle stiffness, maximum pinch force, reversal distance, false-trip rate, and how the function-page anti-pinch baseline for held-switch movement is calibrated relative to automatic recall and easy entry. Impact: algorithm calibration, obstacle fixtures and HARA evidence.
9. **NVM endurance and retention:** expected write counts (memory sets, position updates per move, cycle and operating-time counters) and retention requirement? Impact: EEPROM vs data flash, wear levelling, NVM record layout.
10. **Network role and security:** is the seat module a LIN slave of the BCM, a CAN FD node, or hosted in a zone controller, and does the platform support SecOC and ISO 14229-1 0x29 Authentication? Impact: interface selection, cybersecurity concept, diagnostic firewall design.
11. **Diagnostic authentication and OTA:** legacy 0x27 seed-key vs 0x29 Authentication, and whether seat-module firmware is OTA-updatable? Impact: `REQ-BODY-SEAT-025`, after-sales tooling, secure update design.
12. **Rear occupancy and child-seat detection for easy entry:** which signals (rear seat occupancy, child-seat detection, child lock state) are available on CAN to limit easy-entry travel (StR-BODY-SEAT-003)? Impact: `REQ-BODY-SEAT-023` and anti-pinch strategy.
13. **Privacy of key-linked profiles:** may seat, mirror and comfort preferences be linked to a key or user account, and for how long are they retained? Impact: NVM data handling, privacy concept.
14. **Quiescent-current target:** what is the vehicle sleep-current budget for the seat module, and which wake sources (LIN, door, ignition) are allowed? Impact: sleep/wake design and low-voltage verification.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| On memory seats the switchpack talks to the seat module over LIN, the module drives motors hardwired, and NVM stores memory positions and current motor positions from Hall sensors so positions survive power loss without recalibration | [Jaguar XF seat modules (JLR service information mirror)](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/) | accessed 2026-12-25; supports `REQ-BODY-SEAT-011`, `015`, `017` |
| Memory switchpack can be a resistor ladder to the driver door module, which sends the request on CAN; the seat module monitors mirror position for memory | [Land Rover Discovery seating operation](https://www.lrdisc.com/seating_operation-572.html) | accessed 2026-12-25; supports the door-module/seat-module recall path in `SCN-BODY-SEAT-011` |
| BMW E46: Hall sensor gives one pulse per motor revolution, direction is remembered from the switch, 3 positions are stored in NVM, memory set window is 7 s, and one-touch vs press-and-hold recall depends on ignition and driver door state | [BMW E46 Central Body Electronics](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) | accessed 2026-12-25; supports `REQ-BODY-SEAT-012`, `013`, `015` |
| A blocking drive unit is treated as reaching the limit stop | [BMW E6x Body Electronics III](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST402%20Body%20Electronics%20III/08%20E6x%20Body%20Electronics.pdf) | accessed 2026-12-25; supports soft/hard-stop learning |
| Recall is blocked unless the gear selector is in Park and the vehicle is not moving; set-then-slot window is 5 s; easy entry/exit moves the seat about 55 mm rearward | [Dodge Ram memory seat module description](https://workshop-manuals.com/dodge/ram_3500_2wd/l6-6.7l_dsl_turbo/relays_and_modules/relays_and_modules_body_and_frame/memory_positioning_module/component_information/description_and_operation/memory_seat_module_description/page_38/) | accessed 2026-12-25; supports `REQ-BODY-SEAT-014`, `023` |
| Lincoln DSM uses LIN seat switches, ripple-count position sensing, hard/soft stops, and easy entry/exit of about 50.8 mm that cancels on switch input; programmable module installation is required on replacement | [Lincoln Aviator front seats description and operation](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html) | accessed 2026-12-25; shows sensorless alternative to Hall sensors |
| Nissan entry/exit assist moves the seat rearward when the driver door opens in Park with ignition OFF, returns it on ACC, offers 40/80/150 mm settings and requires initialization after battery disconnection | [Nissan Quest ADP service manual](https://jdmfsm.info/Auto/Japan/Nissan/Quest/E52%20Quest%20%282011-2016%29/2016%20Quest%20E52%20Service%20Manual%20USDM%20%28SM16E00E52U0%29/ADP.pdf) | accessed 2026-12-25; supports `REQ-BODY-SEAT-023` and open question on initialization strategy |
| Seat modules support up to 13 motor axes, dual/four-zone heating, cooling and ventilation, sensor-based or sensorless positioning, LIN/CAN/CAN FD and up to ASIL B | [FORVIA Hella Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) | accessed 2026-12-25; vendor claim |
| Seat control modules support up to 10 motors with 3 simultaneous movements, LIN master/slave, CAN HS, UDS and bootloader, ASIL B on critical motor movements and a proprietary anti-pinch algorithm | [Bitron chassis seat control modules](https://www.bitron.com/en/industries/automotive/chassis) | accessed 2026-12-25; vendor claim |
| Anti-pinch stops and reverses on main adjustment axes for automatic adjustment; key-personalised memory; up to 12 adjustment directions; sensorless positioning option | [AUMOVIO seat comfort systems](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html) | accessed 2026-12-25; vendor claim |
| HIRAIN second-generation seat module is ASIL-B, AUTOSAR-based, offers dual-speed adjustment, soft start/stop and anti-pinch algorithms | [HIRAIN seat control solutions article](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html) | accessed 2026-12-25; vendor claim |
| Power seat module is typically a LIN slave with a BCM LIN master and 1 kOhm pull-up; Hall effect inputs are used for position feedback | [TI Automotive Power Seat Reference Design (TIDA-020008)](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) | accessed 2026-12-25; supports alternative LIN role in `## Architecture and Components` |
| Seat heater pad example: 71 W at 13.8 V, 5.17 A, 2.67 Ohm, bi-metal thermostat closes at 40 deg C and opens at 70 deg C | [Webasto CARBONTECH installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) | accessed 2026-12-25; vendor example, supports `REQ-BODY-SEAT-019` |
| Heated seat uses NTC in the heater mat and PWM high-side/low-side drive; NTC faults set DTCs and disable the heater; NTC open is the most likely mat failure | [IC Navigator seat control and comfort](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/), [Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153), [JLR heater mat guidance](https://www.discosportforums.co.uk/attachments/diagnosis-heater-mats-pdf.12360/) | accessed 2026-12-25; supports `REQ-BODY-SEAT-018`, `019` and `SCN-BODY-SEAT-017` |
| Heater temperature sensor DTC thresholds: below 0.6 V for more than 1 s (short to ground), above 5 V for more than 1 s (open/high); function disabled and restored after 3 s normal plus ignition cycle | [Saab 9-5 WIS DTC B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory) | accessed 2026-12-25; diagnostic example for `REQ-BODY-SEAT-019` |
| Heater NTC example resistance 10 kOhm at 20 deg C and 3 kOhm at 50 deg C; DTC B1C57 for open passenger heater thermistor | [Honda Insight DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) | accessed 2026-12-25; supports NTC scaling and DTC example |
| Thermal electric seat climate control monitors 45-70 deg C and switches off at 70 deg C or on repeated 2 deg C rises; PWM levels 50/70/90% are patent examples | [Nissan QX70 service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf), [CN105365625A](https://patents.google.com/patent/CN105365625A/zh) | accessed 2026-12-25; patent values are illustrative |
| Patent heating set points: 40 deg C cushion and 42 deg C backrest for heating | [WO2021126576A1](https://patents.google.com/patent/WO2021126576A1/en) | accessed 2026-12-25; patent example used as illustrative calibration |
| OCS bladder pressure thresholds separate a 6-year-old child (52.5 lb) from a 5th-percentile adult (103-113 lb standing, about 77-85 lb seated) and calibration is stored in EEPROM | [US7477975 B2](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975) | accessed 2026-12-25; patent; support for `REQ-BODY-SEAT-024` context |
| PODS ECU reads multi-chamber bladder pressure and temperature and sends EMPTY/SUPPRESS/ALLOW/INDETERMINATE status to the airbag control module over a bus | [US6578871 B2](https://patents.google.com/patent/US6578871) | accessed 2026-12-25; confirms OCS is a restraint-system function external to the seat module |
| FMVSS 208 front seat belt warning: visual warning whenever ignition is on/start, seat occupied and belt not in use; audible first phase at least 30 s | [49 CFR 571.208 (eCFR)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) | accessed 2026-12-25; regulation, basis for `SCN-BODY-SEAT-020` |
| ISO/SAE 21434 defines cybersecurity engineering requirements across the vehicle lifecycle and a risk-management framework without prescribing specific technologies | [ISO/SAE 21434:2021 preview](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) | accessed 2026-12-25; supports `REQ-BODY-SEAT-025` and `## Safety and Security` |
| LIN has no built-in security; UDS 0x2F and memory services 0x22/0x2E/0x31 have been abused in published BCM attacks; recommendations include gateway filtering, cryptographic protection where possible and redundancy/physical protection for LIN | [Murvay et al., BCM security viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) | accessed 2026-12-25; peer-reviewed workshop paper |
| Seat safety functions must prevent unintended movement of the seat, and seat modules face body-controller-like challenges in supply, communication, sensing, actuation and quiescent current | [Infineon/EBV functional safety and seat control module](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262/) | accessed 2026-12-25; vendor application note |

## References

1. [Jaguar XF seat modules - Description and Operation (JLR service information mirror, LEMON Manuals)](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/) - accessed 2026-12-25.
2. [Land Rover Discovery - Seating - Operation (lrdisc.com service manual mirror)](https://www.lrdisc.com/seating_operation-572.html) - accessed 2026-12-25.
3. [BMW E46 Central Body Electronics - Technical Training (ST034)](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) - accessed 2026-12-25.
4. [BMW E6x Body Electronics III - Technical Training (ST402)](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST402%20Body%20Electronics%20III/08%20E6x%20Body%20Electronics.pdf) - accessed 2026-12-25.
5. [Lincoln Aviator - Front Seats System Operation and Component Description](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html) - accessed 2026-12-25.
6. [Dodge Ram 3500 - Memory Seat Module Description](https://workshop-manuals.com/dodge/ram_3500_2wd/l6-6.7l_dsl_turbo/relays_and_modules/relays_and_modules_body_and_frame/memory_positioning_module/component_information/description_and_operation/memory_seat_module_description/page_38/) - accessed 2026-12-25.
7. [Nissan Quest - Automatic Drive Positioner (ADP) service manual](https://jdmfsm.info/Auto/Japan/Nissan/Quest/E52%20Quest%20%282011-2016%29/2016%20Quest%20E52%20Service%20Manual%20USDM%20%28SM16E00E52U0%29/ADP.pdf) - accessed 2026-12-25.
8. [FORVIA Hella - Memory Seat Module](https://www.hella.com/electronics/en/product-portfolio/memory-seat-module.html) - accessed 2026-12-25.
9. [AUMOVIO - Seat comfort systems](https://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/seat-comfort-systems.html) - accessed 2026-12-25.
10. [Bitron - Chassis, seat control modules](https://www.bitron.com/en/industries/automotive/chassis) - accessed 2026-12-25.
11. [HIRAIN - Seat control solutions in the smart cockpit](https://en.hirain.com/news_detail-c-_detailId=1901913218296373248.html) - accessed 2026-12-25.
12. [Texas Instruments - Automotive Power Seat Reference Design (TIDA-020008, tidued3)](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25.
13. [Texas Instruments - Smart Power Switch Reference Design for Automotive Seat Heater (tidud91)](https://www.ti.com/lit/ug/tidud91/tidud91.pdf) - accessed 2026-12-25.
14. [Merit Automotive - Seat Control Modules](https://www.merit-automotive.com/merit-seat-control-modules) - accessed 2026-12-25.
15. [NEXUS Technology - Seat Control Unit (SCU)](https://www.elec-nexus.com/product/body-electronics-controllers/seat-control-unit-scu/) - accessed 2026-12-25.
16. [IC Navigator - Seat Control and Comfort](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort/) - accessed 2026-12-25.
17. [Infineon / EBV - Functional Safety ISO 26262 and seat control module application](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262/) - accessed 2026-12-25.
18. [Webasto - CARBONTECH Seat Heater installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25.
19. [Seat heating and ventilation control module article (PWM, NTC, fan and heater diagnostics)](https://www.chtouautomotiveseat.com/this-paper-introduces-a-seat-heating-and-ventilation-control-module-based-on-pwm-pulse-width-modulation-centered-on-an-mcu-with-high-side-drive-it-realizes-closed-loop-temperature-control-via-ntc-thermistors-and-smooth-fan-speed-regulation-by.html) - accessed 2026-12-25.
20. [CN105365625A - Seat heating and ventilation device and control method (Google Patents)](https://patents.google.com/patent/CN105365625A/zh) - accessed 2026-12-25.
21. [WO2021126576A1 - Automatic seat thermal comfort control system and method (Google Patents)](https://patents.google.com/patent/WO2021126576A1/en) - accessed 2026-12-25.
22. [CN116061774B - Zonal seat control system and vehicle (Google Patents)](https://patents.google.com/patent/CN116061774B/zh) - accessed 2026-12-25.
23. [Nissan QX70 - Seat climate control service manual (se.pdf)](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf) - accessed 2026-12-25.
24. [Honda Insight - DTC B1C57 Passenger's Heater Thermistor Circuit Open](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) - accessed 2026-12-25.
25. [Saab 9-5 WIS - DTC B1925 or B2170 (with memory)](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory) - accessed 2026-12-25.
26. [Chevrolet Tahoe - DTC B2425 or B2430 seat heater circuit](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153) - accessed 2026-12-25.
27. [JLR seat heater mats diagnostic guidance (forum-hosted PDF)](https://www.discosportforums.co.uk/attachments/diagnosis-heater-mats-pdf.12360/) - accessed 2026-12-25.
28. [49 CFR 571.208 - FMVSS No. 208 Occupant Crash Protection (eCFR)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) - accessed 2026-12-25.
29. [US7477975 B2 - Method for setting, calibrating, and verifying an occupation classification system threshold](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975) - accessed 2026-12-25.
30. [US6578871 B2 - Vehicle occupant weight detection system with occupant position compensation](https://patents.google.com/patent/US6578871) - accessed 2026-12-25.
31. [NHTSA ESV 2003 - Development of occupant classification system (18ESV-000206)](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf) - accessed 2026-12-25.
32. [GAO-01-596 - Vehicle Safety: Technologies, Challenges, and Research and Development Expenditures for Advanced Air Bags](https://www.govinfo.gov/content/pkg/GAOREPORTS-GAO-01-596/html/GAOREPORTS-GAO-01-596.htm) - accessed 2026-12-25.
33. [ISO/SAE 21434:2021 preview (ISO)](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) - accessed 2026-12-25.
34. [Murvay et al. - Designing security for in-vehicle networks: a Body Control Module centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25.
35. [Kaspersky ICS CERT - Cybersecurity in the automotive industry: ensuring compliance with UNECE regulations](https://ics-media.kasperskycontenthub.com/uploads/2024/02/kaspersky-ics-cert-cybersecurity-in-the-automotive-industry-ensuring-compliance-with-unece-regulations-en.pdf) - accessed 2026-12-25.
36. [Automotive Cybersecurity: An Introduction to ISO/SAE 21434 (book excerpt)](https://www.asau.ru/files/pdf/3137728.pdf) - accessed 2026-12-25.
37. [Embien - Automotive Seat Control Systems: Memory Position, Massage, and Multi-Motor ECU Design](https://www.embien.com/automotive-insights/automotive-seat-control-systems-memory-position-massage-and-multi-motor-ecu-design) - accessed 2026-12-25.
38. [AutoEngResearch stakeholder needs for body - `StR-BODY-SEAT-001..005`](../04-requirements/stakeholder-needs.md) - accessed 2026-12-25.
