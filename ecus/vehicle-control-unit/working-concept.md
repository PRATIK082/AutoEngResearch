# ECU-PTW-VCU Working Concept

**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**Companion pages:** [README.md](README.md) - role, variants, safety/security overview; [architecture.md](architecture.md) - block diagram, interface catalogue, ASIL decomposition; [requirements-trace.md](requirements-trace.md) - traceability matrix; SWCs: [TORQUE](swcs/SWC-VCU-TORQUE.md), [ENERGY](swcs/SWC-VCU-ENERGY.md), [GEAR](swcs/SWC-VCU-GEAR.md), [THERMAL](swcs/SWC-VCU-THERMAL.md).  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

All numeric values in this page (currents, timings, thresholds, DTC codes, pin names) are **illustrative engineering assumptions or calibration placeholders** unless a cited source gives a value. They define a coherent working concept for review and must be replaced by measured or allocated values in the project technical safety concept, power budget and harness design.

## 1. Concept Overview and Operating State Machine

The VCU working concept has six operating situations that must transition deterministically:

1. **Power-up (wake and self-test):** wake event, secure boot, BIST, network join, park/HV checks, precharge, READY.
2. **Drive:** torque enabled after a valid shift request, continuous 10 ms torque loop with monitoring, thermal and energy limits applied, range/SOC displayed.
3. **Charging:** AC or DC session preparation, HV precharge/contactor closure, charge current/voltage coordination with limits, stop and shutdown.
4. **Limp-home:** controlled reduced torque/power after a non-critical fault (thermal, inverter derate, partial sensor or communication fault), with driver warning.
5. **Safe stop:** critical fault or crash where torque is removed and the HV bus is shut down.
6. **Sleep:** parked and de-energised, with only configured wake sources and, where required, thermal/charging keep-alive active.

```mermaid
stateDiagram-v2
    [*] --> Sleep
    Sleep --> WakeSelfTest: wake event
    WakeSelfTest --> Standby: self-test passed
    WakeSelfTest --> FaultLock: self-test failed
    Standby --> Precharge: start request and park confirmed
    Standby --> ChargePrep: charger connected and park confirmed
    Precharge --> Ready: bus voltage in range and contactors closed
    Precharge --> FaultLock: precharge timeout or weld or HVIL fault
    Ready --> Drive: valid shift request and torque enable
    Ready --> ChargePrep: charger connected and park confirmed
    Drive --> Ready: standstill and gear P or torque disabled
    Drive --> LimpHome: non critical fault or derate
    LimpHome --> Drive: fault cleared with hysteresis
    Drive --> SafeStop: critical torque or HV fault or crash
    LimpHome --> SafeStop: critical fault or crash
    ChargePrep --> ChargingAC: AC EVSE checks passed
    ChargePrep --> ChargingDC: DC charger checks passed
    ChargePrep --> FaultLock: HVIL or isolation or contactor fault
    ChargingAC --> ChargeComplete: target SOC or stop
    ChargingDC --> ChargeComplete: target SOC or charger stop
    ChargingAC --> SafeStop: charging or HV or thermal fault
    ChargingDC --> SafeStop: charging or HV or thermal fault
    ChargeComplete --> Ready: session closed and HV ready
    Ready --> Precharge: drive cycle restart
    SafeStop --> Standby: safe state confirmed and standstill
    FaultLock --> Standby: service clear and self-test passed
    Standby --> Sleep: sleep conditions met
    Ready --> Sleep: power off and HV open
    SafeStop --> Sleep: HV open and event stored
    ChargeComplete --> Sleep: session closed and sleep allowed
    note right of Precharge: Precharge timeout 300 ms illustrative
    note right of SafeStop: Torque zero, HV open, event stored
    note right of LimpHome: Reduced torque, driver warning active
```

| State | Entry conditions | HV state | Torque | Typical thermal mode | Exit conditions |
|---|---|---|---|---|---|
| Sleep | Power-off completed, no wake request active | Open / unknown | Disabled | Off (or after-run keep-alive until complete) | Wake event (KL15, CAN/LIN/Ethernet wake, charger, timer, BMS alarm) |
| WakeSelfTest | Wake event; SBC/MCU boot | Open | Disabled (outputs safe) | Off / initialise | BIST passed -> Standby; failure -> FaultLock |
| Standby | Self-test passed, network joined | Open | Disabled | Standby / precondition if requested | Start request with Park confirmed -> Precharge; charger -> ChargePrep; sleep -> Sleep |
| Precharge | Start request, P or N, HVIL/isolation OK | Precharge then closed | Disabled | Standby | Bus voltage in window and contactors closed -> Ready; timeout/weld/fault -> FaultLock |
| Ready | HV ready, no critical fault | Closed | Disabled until shift/torque enable | Standby / precondition | Valid shift request -> Drive; charger -> ChargePrep; power off -> Sleep |
| Drive | Valid gear and torque enable, monitor healthy | Closed | Enabled (limited by envelope) | DriveThermal / Derated | Standstill + P/torque off -> Ready; fault -> LimpHome/SafeStop |
| LimpHome | Non-critical fault, derate or inverter partial capability | Closed unless fault involves HV | Limited (staged) | Derated / fail-safe defaults | Fault cleared with hysteresis -> Drive; critical fault -> SafeStop |
| ChargePrep | Charger connected, Park confirmed | Precharge / closed | Disabled | ChargeThermal / precondition | AC checks -> ChargingAC; DC checks -> ChargingDC; fault -> FaultLock |
| ChargingAC / ChargingDC | Precharge complete, OBC/SECC ready, limits valid | Closed | Disabled | ChargeThermal | Target SOC, stop request -> ChargeComplete; fault -> SafeStop |
| ChargeComplete | Charge stop confirmed, contactors opened | Open | Disabled | AfterRun if hot, otherwise off | Session closed -> Ready or Sleep |
| SafeStop | Critical fault, crash, HV or gear safe state | Opening / open | Disabled, safety enable off | Max safe cooling or fail-safe | Safe state confirmed and standstill -> Standby |
| FaultLock | Self-test failure, persistent fault, weld, configuration failure | Open / locked off | Disabled | Off / fail-safe | Service clear and self-test pass -> Standby |

Guards, debounce and timeouts (illustrative): self-test timeout 100 ms; park confirmation before precharge 200 ms; precharge timeout 300 ms; contactor weld confirmation 3 cycles; READY allowed only after 2 consecutive valid torque-monitor cycles; state transitions on faults are immediate (no debounce) for safety reactions, while input plausibility and recovery use the debounces defined in the SWC pages; recovery from SafeStop requires standstill or P plus 500 ms valid signals, otherwise FaultLock requires service.

## 2. Power Budget and Quiescent Current

The following power budget is an **illustrative engineering assumption** for a single-board VCU (MCU + HSM + 2-3 CAN FD transceivers + Ethernet PHY + SBC + sensor supplies). It excludes external actuator loads (park lock motor, pump, fan, compressor, PTC), which are fused and driven through separate power stages.

| Load / rail | Condition | Typical | Peak | Notes |
|---|---|---|---|---|
| SBC + MCU standby/sleep | Sleep, wake logic armed | 0.3-0.8 mA | 1.0 mA | Target <= 1 mA at 12 V, 23 degC for the ECU (illustrative); check at temperature extremes per ISO 16750-4 |
| SBC + MCU run | Run/Drive/Charging | 120-280 mA | 350 mA | Multicore active, peripherals enabled; HSM and Ethernet add load |
| HSM | Active secure boot/crypto | 10-30 mA | 40 mA | Bursts during boot, OTA verification and SecOC |
| CAN FD transceivers (x3) | Active bus | 25-60 mA | 90 mA | Partial-networking sleep mode reduces each transceiver to < 100 uA (illustrative, device-dependent) |
| Ethernet PHY (100BASE-T1) | Link up | 40-80 mA | 100 mA | Link down/standby lower; 1000BASE-T1 higher (assumption) |
| Sensor supplies / pull-ups | Active | 5-20 mA | 30 mA | Pedal, temperature and feedback sensor supply |
| **Total ECU logic (sleep)** | Sleep | **<= 1 mA** | **1 mA** | Target; excludes keep-alive thermal/charging modes |
| **Total ECU logic (standby)** | Network wake armed | 15-40 mA | 60 mA | Illustrative; depends on transceiver count and partial networking |
| **Total ECU logic (run)** | Drive/charging | **180-400 mA (2.2-4.8 W)** | **650 mA (7.8 W)** | Illustrative; add board efficiency and protection margin |
| Park lock actuator (external load) | Engage/release 200-500 ms | 5-15 A | 20 A | Separate fused H-bridge; current and time limited (illustrative) |
| Thermal actuators (external loads) | Pump/valve/fan/compressor/PTC | Load-dependent | Load-dependent | Driven by smart actuators or external power stages; logic-side commands only |
| KL30 fuse sizing (illustrative) | ECU logic + wake | - | 3 A slow-blow | Plus separate fuses for actuator power stages; final sizing by harness design |

**Voltage and thermal operating envelope**

- Nominal 12 V; functional operating range, voltage drop, reset behaviour, cold crank and load dump per ISO 16750-2:2023 ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25). The body requirements catalogue summarises the same test classes for body ECUs; the VCU adopts the same environmental classes (patterns `REQ-BODY-SYS-006` to `REQ-BODY-SYS-009`).
- Ambient temperature range is vehicle-location dependent; the VCU is typically mounted in the engine bay, under-body or near the HV compartment, so -40 to +85 degC or +105 degC board rating is assumed (illustrative; ISO 16750-4:2023 temperature classes, [ISO 16750-4:2023](https://www.iso.org/standard/77580.html), accessed 2026-12-25).
- Board dissipation at 4.8 W typical / 7.8 W peak requires thermal vias and housing heat-sinking; junction temperatures must be checked at maximum ambient and worst-case MCU load.
- Quiescent-current verification: measure at 12 V and 13.5 V, at -40/23/85 degC, with all wake sources armed and after a defined sleep-entry delay (illustrative 5 s); verify partial-networking sleep and wake-up current inrush.

## 3. Pin and Interface Allocation

The table is a logical pin/interface allocation for review; connector pin numbers and exact names are **illustrative** and must follow the harness and connector design.

| Connector / pin group | Signal | Direction | Electrical / interface | Protection / notes |
|---|---|---|---|---|
| A1 | KL30 permanent 12 V | Power in | 12 V battery, fused (illustrative 3 A ECU logic + HVIL supply) | Reverse-polarity, load-dump and transient protection per ISO 16750-2; ESD protection |
| A2 | KL15 / start input | Input | 12 V discrete, wake-capable | Debounced 20 ms (illustrative); voltage divider and transient protection; also wake source |
| A3, A4 | GND (logic and power) | Ground | Star ground to body | Separate power and signal ground return; EMC filtering |
| A5 | Crash input (hardwired or from body/restraint ECU) | Input | Discrete or CAN FD | Plausibility debounce; hardwired path prioritised if provided |
| B1, B2 | CAN FD powertrain (CANH/CANL) | Bidirectional | CAN FD transceiver, 5 Mbit/s data phase (illustrative), termination per position | Common-mode choke, ESD, bus-fault protection; partial networking wake |
| B3, B4 | CAN FD chassis/ADAS (CANH/CANL) | Bidirectional | CAN FD transceiver | Independent transceiver and wake filter |
| B5, B6 | CAN FD spare/private (optional) | Bidirectional | CAN FD transceiver | Optional for OBC/SECC private bus or service |
| C1, C2 | 100BASE-T1 Ethernet (ETH+/ETH-) | Bidirectional | Automotive Ethernet PHY | Transformer/coupling network, ESD; link to gateway/HPC |
| C3 | Ethernet shield | Shield | Chassis ground via RC network | EMC grounding per OEM EMC test plan |
| D1 | LIN1: shift-by-wire selector | Bidirectional | LIN transceiver, master (or CAN if selector is CAN) | Pull-up, ESD, short-to-battery protection; selector supply protected |
| D2 | LIN2: smart thermal actuators (pump/valve/fan) | Bidirectional | LIN transceiver, master | Optional; PWM/direct variants on the output group F |
| D3 | LIN3: smart park lock actuator (optional) | Bidirectional | LIN transceiver, master | Used only if the actuator is a smart LIN device |
| E1 | Brake switch input | Input | 12 V discrete, redundant with CAN brake status | Debounced 10 ms; pull-down; open-circuit detection |
| E2 | HVIL loop supply/return | Input | Low-voltage loop through HV connectors | Cross-checked against BMS HVIL status; open detection within 10 ms (illustrative) |
| E3 | Park lock position feedback A/B | Input | Hall/analog or SENT, redundant channels | Two channels compared; open/short detection |
| E4 | Coolant temperature sensor (motor/battery loops) | Input | NTC analog via voltage divider | Open/short detection; redundant or cross-checked sensors |
| E5 | Refrigerant pressure switch / temperature | Input | Analog/digital or LIN | Over-pressure hardwired path if available |
| E6 | Wake inputs (charger present, timer wake) | Input | 12 V discrete / RTC internal | Debounced; filter and protection |
| F1, F2 | Park lock motor H-bridge outputs | Output | PWM/H-bridge, current-sensed | Hardware current limit, over-current/comparator feedback, thermal monitoring; de-energised on reset |
| F3, F4 | Pump/valve/fan PWM outputs | Output | Low-side/high-side PWM or LIN | Short-to-ground/battery protection; fail-safe default via pull-up/pull-down per design |
| F5 | Independent safety enable to MCU/inverter | Output | Discrete, active-low enable (illustrative), open-drain with pull-down | Driven only by the safety partition; de-asserted on reset, watchdog trip or monitor trip; independent of CAN |
| F6 | Main relay / power-stage enable | Output | Discrete high-side/low-side driver | Controlled in sequence with HV request; diagnostics feedback |
| G1, G2 | Service CAN / diagnostic link | Bidirectional | CAN FD or isolated interface (service) | Access controlled; production debug disabled/locked |
| G3, G4 | Debug / calibration header (internal) | Bidirectional | JTAG/DAP or XCP on CAN/Ethernet | Disabled in production via eFuse/HSM policy; authenticated calibration only |

EMC/ESD design follows the vehicle EMC plan and the environmental test classes referenced for electrical loads (ISO 16750-2); the board uses transient suppression on all external pins, reverse-polarity protection on KL30 and separated power/signal grounding.

## 4. Power-Up and Drive Sequence

**Timing budget (illustrative)**

| Step | Time from event (illustrative) | Action | Responsible | Exit criterion |
|---|---|---|---|---|
| 1 | 0-20 ms | Wake event latched; SBC powers MCU rails; reset released | SBC/EcuM | MCU executing ROM boot |
| 2 | 20-60 ms | HSM secure boot verifies bootloader and application signature | HSM/Bootloader | Signature valid; on failure stay in FaultLock |
| 3 | 60-100 ms | OS start, BIST (RAM/ROM/clock/MPU/lockstep), WdgM/E2E self-test | OS/Safety partition | All self-tests passed |
| 4 | 100-150 ms | CAN FD/Ethernet initialisation; network management joins; SWC init | BSW/SWCs | Communication started; E2E inputs invalid until valid frames |
| 5 | 150-200 ms | Park-lock position read and classification; torque path ready with torque 0 Nm, safety enable de-asserted | GEAR/TORQUE | Torque path armed but disabled |
| 6 | Start request + 0-50 ms | HVIL and isolation checks; gear P/N confirmation | ENERGY/GEAR | HVIL closed, isolation OK, Park confirmed |
| 7 | Start request + 50-350 ms | Precharge request to BMS; wait for bus voltage >= window (300 ms timeout illustrative) | ENERGY/BMS | Bus voltage in range |
| 8 | Start request + 350-400 ms | Main contactor close request; feedback and weld checks | ENERGY/BMS | Contactors closed, no weld |
| 9 | Start request + 400-500 ms | HV-ready and energy/thermal limits valid; READY displayed; torque still disabled | ENERGY/TORQUE/cluster | Driver sees READY; waiting for valid shift request |

**Power-up rules:** no torque enable or HV closure before self-tests pass; secure boot failure leaves outputs safe and records an event; a wake from CAN/Ethernet keeps torque disabled until a valid start request; cold crank or supply dip during startup restarts the sequence from BIST without closing contactors (no unintended READY). Faulty wake sources (for example a stuck CAN wake frame) must not create wake-sleep loops; the network management wake debounce and sleep-entry conditions are coordinated with `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004` and `REQ-BODY-SYS-023`.

**Drive cycle operation**

1. **Shift request:** driver presses brake and selects D or R; SWC-VCU-GEAR validates the selector, interlock and speed, releases the park lock (feedback confirmed), publishes gear/READY/torque enable with E2E.
2. **Torque loop (10 ms illustrative):** accelerator pedal dual-channel acquisition and plausibility -> driver demand map for the drive mode -> arbitration with ADAS/ESC/brake override/speed limiter/regen -> envelope limiter (minimum of energy limits, thermal derating, gear enable, MCU capability) -> rate limiter -> E2E-protected torque command to the MCU.
3. **Torque monitoring (10 ms, independent):** the monitor recalculates permissible torque, compares the command and the MCU actual torque, and trips to safe state on violation within the debounce; the independent safety enable is de-asserted by the safety partition.
4. **Energy loop (10 ms limit update, 20 ms BMS input):** BMS state/limits and thermal derating update the power and regen limits; SOC, range and consumption are published to the cluster.
5. **Thermal loops (20 ms):** battery, e-drive and cabin thermal controllers drive pump/valve/fan/compressor/PTC and publish staged derating limits; after-run cooling starts when the drive ends hot.
6. **Driver display:** gear, READY, speed, SOC, range, power/charge limits, derating and warning/telltale requests; range/consumption update at 1 s (illustrative).
7. **Parking:** standstill + P or power-off (with auto-P conditions) -> torque off, park lock engaged and confirmed, HV contactors opened, after-run or sleep preparation.

**Cold/low-voltage behaviour:** if KL30 dips during precharge or contactor closure, the sequence aborts to FaultLock/Standby without partial closure; if a dip occurs while driving, the torque path stays in the last safe state, the MCU/inverter timeout reaction applies, and the VCU records an undervoltage DTC; after supply recovery the ECU restarts, requires a fresh READY and never enables torque automatically (consistent with `REQ-BODY-SYS-007` reset pattern and ISO 16750-2:2023).

## 5. Charging Working Concept

**AC charging (illustrative sequence)**

1. Vehicle in Park and standstill; EVSE connected; CP/PP state and cable current capability received by SECC/OBC.
2. SWC-VCU-ENERGY validates Park, HVIL, isolation, charge-port status, BMS limits and OBC health; charging is refused while a gear other than P is requested, while torque is enabled, or with an active HV fault.
3. Precharge and main contactor closure through the BMS; feedback and weld checks pass.
4. SWC-VCU-ENERGY sends charge parameters (current/voltage limit, target SOC, schedule) to the OBC/SECC; OBC starts AC/DC conversion; power transfer begins with a soft ramp.
5. During charging, SWC-VCU-ENERGY supervises SOC, cell temperatures, BMS limits, OBC power and thermal limits; SWC-VCU-THERMAL maintains battery temperature and requests derating if cooling/heating capacity is insufficient; HMI shows SOC, power, remaining time and limits.
6. At target SOC, departure time, stop request or fault, charging stops, contactors open, session closes; thermal after-run continues if needed; charging wake/timer is disarmed or re-armed for the next schedule.

**DC fast charging (differences)**

- The SECC/charger performs the DC handshake; SWC-VCU-ENERGY supplies the charge parameters (current/voltage request within BMS and thermal limits), monitors charger and BMS status, and stops on target SOC, charger stop, thermal or HV fault.
- Insulation/isolation checks and contactor closure follow the DC charger-specific sequence agreed with the charger/BMS; if communication is lost or precharge fails, contactors are requested open and charging is aborted.
- High-power charging requires active battery cooling (chiller, high pump/fan flow); thermal derating requests reduce charge current before over-temperature thresholds are reached.
- Charging authentication: when required, the SECC/charging stack authenticates the session; SWC-VCU-ENERGY only permits energy transfer when the authentication state is valid and records failures (see [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md) REQ-VCU-ENERGY-017).

```mermaid
sequenceDiagram
    actor D as Driver
    participant G as SWC-VCU-GEAR
    participant E as SWC-VCU-ENERGY
    participant B as BMS
    participant S as SECC and OBC
    participant H as Charger EVSE
    participant T as SWC-VCU-THERMAL
    participant C as Cluster HMI

    D->>G: Select P and connect charger
    G->>E: Park and standstill confirmed
    H->>S: Connection and CP PP state
    S->>E: Charge session status and EVSE limits
    E->>E: Validate Park, HVIL and isolation
    E->>B: Request precharge sequence
    B-->>E: Bus voltage in range
    E->>B: Request close main contactors
    B-->>E: Contactors closed, no weld
    E->>S: Charge parameters and target SOC
    S->>H: Start power transfer
    loop Every 50 ms during charging
        B->>E: SOC, cell temperature, limits
        T->>E: Battery thermal limit
        E->>S: Current and voltage request update
        S-->>E: Actual power and session status
        E->>C: SOC, power, range and remaining time
    end
    alt Target SOC reached or stop requested
        E->>S: Stop charging
        E->>B: Request open main contactors
        B-->>E: Contactors open
        E->>T: End charge and start after-run if hot
        E->>C: Charging complete
    else Charging fault or HV fault
        E->>S: Stop charging immediately
        E->>B: Request open main contactors
        E->>C: Charging fault warning
        E->>T: Thermal coordination if alarm
    end
```

## 6. Limp-Home and Degradation Levels

All reaction times and thresholds are **illustrative engineering assumptions**; the safety concept defines the final fault reaction and FTTI budget.

| Level | Name | Example triggers | Torque / power | HV state | Gear / park behaviour | Driver indication | Exit / recovery |
|---|---|---|---|---|---|---|---|
| L0 | Normal | No fault | Full envelope | Closed when ready | Normal shift/P control | None | - |
| L1 | Derate | Thermal stage 1/2, SOC low/high, BMS power limit, charge limit | Torque and/or charge current limited smoothly with hysteresis | Closed | Normal shift allowed | Derate warning/telltale at configured stage | Limit cleared with hysteresis -> L0 |
| L2 | Limp-home | Inverter partial capability, one sensor failed with substitute value, non-critical communication loss, selector fallback | Reduced torque limit (for example <= 30% or reduced speed as calibrated, illustrative); regen/charge restricted | Closed (unless HV fault) | Safe gear held; shift limited; park allowed at standstill | Yellow warning + message | Fault cleared and valid signals -> L0/L1; otherwise service |
| L3 | No drive torque (safe state) | Torque monitor trip, MCU liveness loss, critical pedal/E2E fault, crash | Torque command 0 Nm, enable off, independent safety enable off | May remain closed until safe stop, then open | No torque enable; P allowed at standstill | Red warning/telltale | Standstill/P + 500 ms valid signals -> Standby; else FaultLock/service |
| L4 | HV shutdown | HVIL open, isolation fault, contactor weld, precharge timeout, charging fault, thermal runaway alarm | Zero limits, charging stopped, contactors requested open | Open, HV not ready | Torque disabled; park lock per safe state | Red HV/charging warning, audible/visual alarm for thermal event | Service/restart after fault clear and fresh precharge sequence |
| L5 | Fault lockout | Persistent park lock fault, monitor/self-test failure, configuration integrity failure, repeated recovery failure | Disabled | Open / locked off | Park safe command / fault-lock; no gear change | Red warning + service message | Service clear/calibration/reflash then self-test pass |

**Degradation rules**

- Derating is always applied as a limit on the *request* (torque or charge current), never by modifying monitored actual values; the torque monitor continues to compare actual torque against the reduced envelope.
- L2 limp-home never disables the torque monitor; if the fault affects the monitor's own inputs, the monitor uses its independent fallback path or trips to L3.
- L3 safe state removes positive and negative drive torque; the vehicle must be stopped safely by the driver/service brake. Park engagement is refused above the park-engagement speed threshold (illustrative 3 km/h).
- L4 HV shutdown keeps the 12 V supply alive for warnings, diagnostics and event storage as long as the 12 V source is available; contactor-open feedback is verified before L4 is considered complete.
- A thermal-runaway alarm (BMS) forces at least L3/L4 coordination: torque inhibit, charging stop, HV isolation request, maximum safe cooling and occupant warning; it is latched until service.

## 7. Thermal Derating and Thresholds

The table gives the **illustrative calibration placeholders** for the staged thermal strategy. All temperatures and percentages are engineering assumptions, not sourced limits; the calibration engineer replaces them with validated supplier/vehicle data.

| Quantity | Stage 0 normal | Stage 1 derate | Stage 2 strong derate | Stage 3 cut / stop | Release hysteresis (illustrative) | Owner |
|---|---|---|---|---|---|---|
| Inverter temperature | < 85 degC | 85 degC: torque limited to 70% | 100 degC: torque limited to 40% | 115 degC: torque limit 0, safe stop | -5 degC | THERMAL -> TORQUE |
| Motor temperature | < 120 degC | 120 degC: 75% | 140 degC: 45% | 155 degC: 0% | -5 degC | THERMAL -> TORQUE |
| Battery max cell temp (discharge) | < 45 degC | 45 degC: discharge limit 70% | 50 degC: 40% | 55 degC: discharge 0 | -3 degC | THERMAL -> ENERGY/TORQUE |
| Battery max cell temp (charge) | < 40 degC | 40 degC: charge limit 70% | 45 degC: 40% | 50 degC: charging stopped | -3 degC | THERMAL -> ENERGY |
| Battery min cell temp (charge/regen) | > 15 degC | 15 degC: 70% | 5 degC: 30% | <= 0 degC: no charge, no regen | +3 degC | ENERGY + THERMAL |
| Battery SOC regen window | < 90% | 90%: regen 50% | 95%: regen 20% | >= 98%: no regen | -2% | ENERGY |
| Battery SOC low power | > 15% | 15%: power limit 70% | 8%: power limit 40% | <= 3%: limp power only | +2% | ENERGY |
| Coolant temperature (battery loop) | < 45 degC | 45 degC: increase pump/fan | 55 degC: battery derate | 65 degC: stop charge/discharge | -5 degC | THERMAL |
| Refrigerant high-side pressure | < 80% of max | 80%: reduce compressor | 90%: compressor limit | 100%: stop compressor | -10% | THERMAL |
| Coolant pump / fan feedback | OK | - | Missing feedback: fail-safe default | - | Valid feedback + 1 s | THERMAL |

**Derating sequence:** thresholds are evaluated every 20 ms; stage changes are rate-limited (for example one stage per 100 ms, illustrative) to avoid torque/charge oscillation; release requires the quantity to fall below the release threshold (hysteresis) for a hold time (illustrative 2 s). The derived torque limit is the minimum of the thermal, energy, gear and MCU-capability limits; the energy thermal limit is likewise the minimum across battery temperature, SOC, charger and thermal limits. Every derating stage change is reported to the cluster/Dem with the cause (thermal, power, SOC) for service visibility.

## 8. Diagnostics, DTC and Service

**DTC list (illustrative codes and reactions; final codes follow the OEM diagnostic specification and ISO 14229-1:2026)**

| DTC ID (illustrative) | Title | Owner | Detection | Reaction / degraded mode | Healing / enable condition | Warning |
|---|---|---|---|---|---|---|
| DTC-VCU-TQ-001 | Torque monitor trip / actual torque deviation | TORQUE | Independent monitor deviation for 2 cycles | L3 safe state, safety enable off, freeze frame | Standstill/P + 500 ms valid; service if persistent | Red powertrain warning |
| DTC-VCU-TQ-002 | Accelerator pedal plausibility fault | TORQUE | Cross-channel deviation, range, open/short | Demand 0 Nm, L2/L3 as configured | Pedal released and valid 500 ms | Yellow warning |
| DTC-VCU-TQ-003 | Brake override conflict | TORQUE | Brake and accelerator coincidence | Positive torque 0 Nm while conflict | Brake released | Driver message |
| DTC-VCU-TQ-004 | Torque command/feedback E2E or timeout | TORQUE | E2E receiver, age monitor | L3 safe state | Valid E2E frames 500 ms + standstill | Red warning |
| DTC-VCU-TQ-005 | MCU liveness loss | TORQUE | Heartbeat/status timeout | L3 safe state | MCU status valid + standstill | Red warning |
| DTC-VCU-TQ-006 | Inverter derate or fault | TORQUE | MCU status frame | L2 limp-home or L3 if zero capability | Fault cleared with hysteresis | Yellow warning |
| DTC-VCU-EN-001 | BMS state timeout or E2E failure | ENERGY | E2E/age monitor | Conservative power/regen limits (L1/L2) | Valid BMS messages 500 ms | Yellow warning |
| DTC-VCU-EN-002 | HVIL open | ENERGY | Discrete HVIL and BMS status cross-check | L4 HV shutdown, charging stop, torque cut | Service/restart after fault clear | Red HV warning |
| DTC-VCU-EN-003 | Isolation resistance fault | ENERGY | BMS isolation flag | L4 HV shutdown | Service | Red HV warning |
| DTC-VCU-EN-004 | Precharge timeout | ENERGY | Bus voltage vs window and timer | HV not ready, FaultLock | Retry after cool-down/Park reset | Yellow warning |
| DTC-VCU-EN-005 | Contactor weld | ENERGY | Command vs feedback comparison | L4 HV shutdown, HV lockout | Service required | Red HV warning |
| DTC-VCU-EN-006 | Charging communication or charger fault | ENERGY | CP/PP, PLC/SECC, OBC/charger timeout | Stop charging, open contactors | Re-plug/new session | Charging fault message |
| DTC-VCU-EN-007 | Charging over-temperature | ENERGY / THERMAL | Cell/charger/coolant temperature limits | Derate/pause/stop charging | Temperature hysteresis | Charge derate/stop message |
| DTC-VCU-EN-008 | Charging authentication failure | ENERGY | SECC authentication status | No energy transfer | New authenticated session | Charging status message |
| DTC-VCU-EN-009 | 12 V DC-DC or supply fault | ENERGY | DC-DC status, 12 V voltage monitor | Load shed/controlled HV stop | Supply recovery + READY sequence | Yellow warning |
| DTC-VCU-GR-001 | Selector plausibility or timeout | GEAR | Code/range/timeout checks | Hold/fallback gear, L2 limp-home | Valid selector 500 ms | Yellow warning |
| DTC-VCU-GR-002 | Park lock actuator fault | GEAR | Current, position, timer | Torque disabled, safe park command, L5 if persistent | Limited retry then service | Yellow/red warning |
| DTC-VCU-GR-003 | Park lock feedback mismatch or unintended release | GEAR | Command vs feedback comparison | Torque disabled, re-engage attempt | Engagement confirmed or service | Red warning + alert |
| DTC-VCU-GR-004 | Shift interlock / shift inhibit event | GEAR | Interlock logic event | Shift denied, current gear held | New valid request | Cluster message |
| DTC-VCU-TH-001 | Coolant temperature sensor fault | THERMAL | Range, open/short, plausibility | Substitute conservative value, derate (L1/L2) | Valid sensor 1 s | Yellow warning |
| DTC-VCU-TH-002 | Coolant pump fault | THERMAL | Feedback/current/status | Fail-safe pump command, conservative derate | Valid feedback + temperature recovery | Yellow/red warning |
| DTC-VCU-TH-003 | Valve, fan, compressor or heater fault | THERMAL | Feedback, over-pressure, over-temperature | Fail-safe defaults, derate, cabin limitation | Fault cleared with hysteresis | Yellow warning |
| DTC-VCU-TH-004 | Thermal network message timeout/E2E | THERMAL | Age/E2E monitor | Conservative thermal derate | Valid messages 500 ms | Yellow warning |
| DTC-VCU-TH-005 | Thermal runaway alarm | THERMAL | BMS thermal-event alarm | Maximum safe cooling, HV isolation request, torque inhibit, L4 | Latched until service | Red warning + audible/visual alarm |
| DTC-VCU-SYS-001 | ECU internal fault (watchdog, lockstep, clock, memory) | BSW | WdgM, lockstep, BIST, SBC | Reset/safe state, outputs safe, L5 | Power cycle/self-test pass; service if persistent | Red warning |
| DTC-VCU-SYS-002 | Supply undervoltage or reset event | BSW/EcuM | SBC voltage monitor, reset cause | Safe outputs, fresh READY required | Supply recovery and valid start | Yellow warning |
| DTC-VCU-SYS-003 | Configuration or calibration integrity failure | BSW/SWCs | Checksum/signature at startup | Block torque/HV, L5 | Authenticated reflash/repair | Yellow warning |
| DTC-VCU-SYS-004 | Security event (auth failure, unauthorized request) | DCM/gateway | Authentication/authorization checks | Reject, rate-limit, log event | Security policy | None or service message |

**Freeze-frame / snapshot contents (illustrative):** vehicle speed, gear/P state, accelerator and brake status, torque demand/arbitrated/command/actual, monitor status and trip counter, HV state and contactor feedback, SOC, cell min/max temperature, inverter/motor temperature, coolant/ambient temperature, 12 V voltage, active derate stage, E2E error counters, fault-specific actuator current/position, and a timestamp.

**Service and diagnostic routines (UDS 0x31, security-protected)**

| Routine | Purpose | Preconditions | Result |
|---|---|---|---|
| Torque monitor self-test | Verify monitor path and safe torque-off output without HV drive torque | Park/standstill, HV off or safe, no active torque request | Pass/fail stored; failure blocks READY |
| HV precharge test | Verify precharge sequence and voltage measurement | Park, service mode, HVIL closed, no charge session | Pass/fail with voltage trace stored |
| Isolation check interface | Request BMS isolation measurement and read result | Park, service mode, HV open | Pass/fail with resistance value |
| Park lock calibration | Learn end-stops and verify engagement/release | Park, standstill, actuator healthy, supply in range | Calibration data stored; verification result |
| Pump/valve/fan/compressor/PTC actuator test | Command each actuator and verify feedback | Park, safe HV/12 V conditions, time-limited override | Feedback trace and pass/fail |
| Charging interface self-test | Verify CP/PP/SECC/OBC communication states without energy transfer | Park, charger or simulator connected | Pass/fail reported |

**Diagnostic access and security:** all routines and writes require SecurityAccess (0x27) or Authentication (0x29); requests are rejected while the vehicle is moving, while torque is enabled, or while charging; failed attempts are rate-limited and logged; DTC clearing (0x14) is allowed only with security access and no active fault. UDS services and DTC handling follow [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and the repository [UDS services](../../book/03-platform/diagnostics/uds-services.md) and [DTC and Dem](../../book/03-platform/diagnostics/dtc-and-dem.md) pages (accessed 2026-12-25). Dem events use debounce, aging and healing; snapshot and extended data are stored in NvM with write-cycle protection.

**EOL and service access:** end-of-line test uses the actuator/routine set above; production debug is locked; calibration is authenticated; service documentation includes the safety warnings for HV and park lock work.

## 9. Fault Containment and Failure Modes

| Failure mode | Possible effect | Detection | Containment / safe state | Residual risk / notes |
|---|---|---|---|---|
| Torque command corrupted, delayed or spoofed | Unintended torque or loss of torque | E2E CRC/counter/data ID, timeout, monitor plausibility | MCU-side E2E reaction, VCU safe-state torque cut, independent safety enable de-assertion | Requires MCU-side E2E and independent enable path; confirm with MCU supplier |
| MCU actual torque deviates from command | Unintended acceleration/deceleration | Independent torque monitor compares command vs actual | Torque cut within FTTI; warning; DTC | Monitor depends on MCU actual torque feedback; if feedback is stuck, Level 3/watchdog and inverter protection remain; DFA required |
| Pedal sensor fault (open/short/drift) | Unintended torque or no torque | Dual-channel plausibility, range, brake override | Demand 0 Nm, warning, DTC | Pedal misapplication covered by brake override (ISO 21448 consideration) |
| ADAS/ESC request fault or stale frame | Incorrect torque intervention | E2E, timeout, arbitration limits | Ignore invalid request, apply reduction-only fallback; warning/DTC | ADAS function degradation; chassis retains brake authority |
| BMS state lost or invalid | Wrong torque/power limits, range error | E2E, timeout, range/plausibility | Conservative limits, no regen, warning, DTC; charging stop | BMS protection remains independent; no overcharge/over-discharge assumed |
| HVIL open / isolation fault / contactor weld | HV exposure, uncontrolled energy | Discrete HVIL + BMS cross-check, command vs feedback | Stop charging, contactors open request, HV disabled, torque cut, warning | Weld requires service; HV bus may remain energised until repair — warning and service procedure |
| Precharge failure | Contactor damage, start failure | Bus voltage vs time window | Abort sequence, no closure, DTC | Retry policy limited; driver informed |
| Charging communication loss / charger fault | Interrupted or unsafe charging | CP/PP, PLC/SECC, OBC timeout, limits | Stop charging, open contactors, warning, DTC | OBC/charger protection layers remain independent |
| Selector signal fault | Wrong gear or no gear | Range/code plausibility, timeout, speed cross-check | Hold/fallback gear, limit torque, no park at speed, DTC | Fallback gear policy is calibration-dependent |
| Park lock actuator failure / unintended release | Vehicle roll-away | Current/position/timeout, feedback vs command | Torque disabled, safe park command, warning, DTC | Mechanical retention on power loss is actuator-design dependent (open question) |
| Thermal sensor failure | Overheating or unnecessary derate | Range/open/short, cross-sensor plausibility | Substitute conservative value, fail-safe pump/fan, derate, DTC | Conservative substitute may reduce performance; sensor redundancy trade-off open |
| Coolant pump/fan/valve/compressor fault | Loss of cooling, over-pressure | Feedback, pressure/temperature limits | Fail-safe defaults, compressor stop, derate, warning, DTC | Persistent loss of cooling leads to derated/safe-stop limits |
| Battery thermal runaway | Fire/thermal propagation | BMS alarm; thermal correlation | Max safe cooling, charging stop, HV isolation request, torque inhibit, occupant warning, event latch | Alarm is generated by BMS; GB 38031-2025 5-minute alarm requirement summarised in powertrain README |
| Loss of 12 V supply / ECU reset | Loss of control during drive | SBC voltage monitor, watchdog, reset cause | Outputs de-energised safe, MCU/inverter timeout, fresh READY required, DTC | No automatic torque re-enable |
| Watchdog/lockstep/clock failure | Loss of safety monitoring | WdgM, lockstep comparator, SBC window watchdog | Independent reset/shutdown; safety enable de-asserted; outputs safe | Hardware independence and DFA required |
| Configuration/calibration tampering | Safety interlocks or limits disabled | Checksum/signature, diagnostic security | Block torque/HV, DTC, service repair | Key management in HSM; production debug locked |
| Remote/digital request spoofing | Unauthorized gear/park/charging state change | Authentication, authorization, vehicle state checks | Reject, rate-limit, log security event | Depends on gateway/HPC security and PKI |
| OTA update corruption or interruption | Non-functional ECU or unverified software | Signature verification, post-update self-test | Rollback to previous image, safe outputs, DTC | Update preconditions and power supply must hold during programming |

## 10. Open Questions

1. Which measured/allocated values replace the illustrative power budget, timing budgets and thermal thresholds? Who owns the vehicle power budget and thermal calibration?
2. What is the final fault reaction time (FTTI) allocation between pedal sampling, torque computation, CAN FD/Ethernet transport, MCU reaction and independent safety enable? Confirm the 50 ms illustrative budget.
3. Should the VCU support ASIL D torque safety with the independent enable routed directly to the inverter gate driver, or is an MCU-side E2E plus second-channel architecture sufficient for the selected inverter?
4. Which wake sources must remain active in sleep, and how does the VCU quiescent current budget interact with charging wake, thermal after-run keep-alive and CAN partial networking?
5. Who owns charging wake/sleep, charge timer and preconditioning scheduling (VCU, OBC, body BCM or connectivity), and how are schedule conflicts resolved?
6. What is the exact thermal topology and actuator ownership (VCU PWM/LIN outputs versus smart LIN actuators versus dedicated thermal ECU), how is compressor/PTC ownership split with the body HVAC control unit in [climate control](../../book/02-domains/body/03-functions/climate-control.md), and what are the fail-safe positions of the valves and pumps?
7. What is the service and EOL routine set required by the OEM, and which routines must be possible with HV energised versus HV off?
8. Which DTC codes, freeze-frame data and warning/telltale priorities does the OEM diagnostic specification require, and how do they map to the illustrative DTC list?
9. What is the cybersecurity scope for SecOC, DoIP TLS, security event forwarding and production debug locking, and which items come from the vehicle TARA?
10. How will OTA updates be partitioned (A/B bank size, programming time, rollback trigger, RXSWIN reporting) given the selected MCU flash memory?

## 11. References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform overview. https://www.autosar.org/standards/classic-platform/
2. AUTOSAR CP - Explanation of Application Interfaces of the Powertrain Engine Domain, R23-11. https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf
3. AUTOSAR FO - E2E Protocol Specification, R22-11. https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
4. AUTOSAR CP - Specification of SW-C End-to-End Communication Protection Library, R26-11. https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
5. AUTOSAR CP - Specification of Watchdog Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf
6. AUTOSAR CP - Specification of ECU State Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf
7. AUTOSAR CP - Specification of CAN Transport Layer, R25-11. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANTransportLayer.pdf
8. AUTOSAR CP - Specification of Diagnostic Event Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf
9. AUTOSAR CP - Specification of Diagnostic Communication Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf
10. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
11. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
12. ISO - ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses. https://www.iso.org/standard/68391.html
13. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
14. ISO - ISO 21448:2022 Road vehicles - Safety of the intended functionality. https://www.iso.org/standard/77490.html
15. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
16. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2. https://www.iso.org/standard/84211.html
17. ISO - ISO 13400-2:2019 Diagnostic communication over Internet Protocol - Part 2. https://www.iso.org/standard/74785.html
18. ISO - ISO 11898-2:2026 CAN - Part 2: High-speed physical medium attachment sublayer. https://www.iso.org/standard/90697.html
19. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
20. ISO - ISO 16750-2:2023 Environmental conditions and testing for electrical and electronic equipment - Part 2: Electrical loads. https://www.iso.org/standard/76119.html
21. ISO - ISO 16750-4:2023 Part 4: Climatic loads. https://www.iso.org/standard/77580.html
22. ISO - ISO 24089:2023 Road vehicles - Software update engineering. https://www.iso.org/standard/77796.html
23. ISO - ISO 17987-1:2025 Road vehicles - Local Interconnect Network (LIN) - Part 1. https://www.iso.org/standard/85125.html
24. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
25. UNECE R156 - Software update and software update management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system
26. Infineon - AURIX TC3x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx
27. Infineon - AURIX TC4x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x
28. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
29. E-Mobility Academy - AUTOSAR End-to-End (E2E) Protection for Safety-Relevant Signals. https://emobility.academy/ev-projects/autosar-e2e-protection
30. iso26262.academy - E-Gas Monitoring Concept. https://iso26262.academy/features/concepts/e-gas
31. Applied Thermal Engineering (2023) - A review on thermal management of battery packs for electric vehicles. https://doi.org/10.1016/j.applthermaleng.2023.122035
32. Energy (2021) - A review on thermal management of lithium-ion batteries for electric vehicles. https://doi.org/10.1016/j.energy.2021.121652
33. MDPI Batteries 11(9):341 (2025) - System-Level Compact Review of On-Board Charging Technologies for Electrified Vehicles. https://www.mdpi.com/2313-0105/11/9/341
34. MDPI Energies 18(10):2422 (2025) - Regenerative Braking Systems in Electric Vehicles: A Comprehensive Review. https://doi.org/10.3390/en18102422
35. GB 38031-2025 preview - Electric vehicles traction battery safety requirements. https://www.chinesestandard.net/PDF.aspx/GB38031-2025
36. Infineon - FuSa in a Nutshell: BMS application with AURIX TC4xx (application note). https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf
37. Vector - CANoe test tool. https://www.vector.com/int/en/products/products-a-z/software/canoe/
38. Powertrain domain README (repository). ../../../book/02-domains/powertrain/README.md
