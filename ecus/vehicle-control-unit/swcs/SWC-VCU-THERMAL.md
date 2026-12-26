# SWC-VCU-THERMAL: Thermal Management and HVAC Coordination

**SWC ID:** SWC-VCU-THERMAL  
**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**ASIL baseline (illustrative):** ASIL C for thermal derating requests and thermal-event coordination; ASIL B for actuator control, sensor fallback and HVAC priority; QM for comfort scheduling and efficiency optimisation  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Companion pages:** [ECU README](../README.md); [architecture](../architecture.md); [working-concept](../working-concept.md); [requirements-trace](../requirements-trace.md). Upstream domain context: [powertrain domain](../../../book/02-domains/powertrain/README.md), [body domain](../../../book/02-domains/body/README.md), [body climate control](../../../book/02-domains/body/03-functions/climate-control.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md).

## 1. Purpose and Responsibilities

SWC-VCU-THERMAL runs on ECU-PTW-VCU and coordinates the thermal system of an electrified vehicle: battery, e-drive (motor and inverter), power electronics and cabin HVAC. It reads coolant, refrigerant, ambient, cabin and component temperatures plus BMS/MCU thermal status and cabin climate requests, arbitrates the available cooling/heating capacity between battery, e-drive and cabin, drives the coolant pump, multi-way valve, radiator/condenser fan, electric A/C compressor and PTC heater (directly or through smart actuators), generates staged thermal derating requests for SWC-VCU-TORQUE and SWC-VCU-ENERGY, and handles thermal events such as actuator failure, sensor loss and a BMS thermal-runaway alarm.

The thermal domain shares coolant and refrigerant circuits between the battery/e-drive loop and the cabin HVAC; the exact topology (dedicated thermal ECU versus VCU-integrated function, heat-pump architecture, valve count) is vehicle-specific, so this SWC defines the function and interfaces while the topology is calibration/configuration data.

**In scope**

- Thermal sensor acquisition and plausibility: coolant temperatures, loop pressures/flows, refrigerant pressure/temperature, ambient/cabin/evaporator temperatures, coolant level/flow switch; cross-checks and substitute values.
- Battery thermal management: battery loop setpoint and mode (heating, cooling, passive) based on cell temperature, SOC, charge/discharge state and BMS thermal limits; chiller and PTC coolant heater coordination.
- E-drive thermal management: motor/inverter loop setpoint, pump/valve/fan control, flow and heat-rejection supervision, over-temperature protection and derating request.
- Cabin HVAC coordination: request intake from the body HVAC/climate control function (setpoint, blower, mode, A/C, defrost/demist, recirculation; see [body climate control](../../../book/02-domains/body/03-functions/climate-control.md)), heat-pump/AC mode selection, compressor capacity request, PTC/cabin heater request, cabin-versus-battery capacity arbitration with defrost/demist priority. In this ECU split the body climate function remains the owner of cabin climate modes, set-point regulation, air-path/blower actuation and defrost feature requirements, while SWC-VCU-THERMAL owns the shared thermal capacity arbitration and issues the compressor/PTC requests (or capacity grants where the body HVAC control unit drives the compressor/PTC directly); the exact split between `ECU-BODY-HVAC` and the VCU is an open question.
- Thermal derating request generation to SWC-VCU-TORQUE and SWC-VCU-ENERGY with staged thresholds, rate limiting, hysteresis and validity flags.
- Preconditioning: cabin and battery preconditioning on timer, remote request, departure time or during charging.
- Thermal actuator control and protection: pump, multi-way valve, fan, compressor and PTC commands with feedback monitoring, fail-safe defaults, over-current/over-temperature protection.
- After-run cooling and keep-alive in sleep/charging, thermal mode state machine, fault reactions, DTC reporting and actuator test routines.

**Out of scope**

- Battery cell monitoring, cell temperature measurement and thermal-runaway detection algorithms (BMS; SWC-VCU-THERMAL reacts to the BMS alarm and limits).
- Torque arbitration ([SWC-VCU-TORQUE](SWC-VCU-TORQUE.md)) and power/charge limit computation ([SWC-VCU-ENERGY](SWC-VCU-ENERGY.md)); this SWC supplies thermal limits and requests.
- HVAC mode decision, cabin set-point regulation, air-distribution flap/blend/recirculation actuator control, blower motor power stage and HVAC panel hardware (body climate function / `ECU-BODY-HVAC`; SWC-VCU-THERMAL receives the cabin request and supplies capacity arbitration and compressor/heater coordination as described above).
- Refrigerant circuit mechanical design, leak detection hardware and compressor motor control (compressor inverter/ECU).
- Charging session sequencing and HV contactors ([SWC-VCU-ENERGY](SWC-VCU-ENERGY.md)); preconditioning during charging is coordinated through the energy SWC.

**Safety relevance (illustrative).** Loss of battery or e-drive cooling can lead to thermal derating, component damage or, in the extreme, battery thermal propagation; loss of defrost/demist affects driver visibility; compressor over-pressure can damage the refrigerant circuit. The baseline assigns ASIL C (illustrative, to be confirmed by HARA per ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) to thermal derating and thermal-event coordination and ASIL B to actuator control and HVAC priority. Battery thermal management and thermal-runaway topics are heavily reviewed in the literature ([Applied Thermal Engineering 2023](https://doi.org/10.1016/j.applthermaleng.2023.122035); [Energy 2021](https://doi.org/10.1016/j.energy.2021.121652), accessed 2026-12-25). In China, GB 38031-2025 requires a thermal-event alarm no later than 5 minutes after the cell thermal-runaway trigger as summarised in the powertrain domain README ([GB 38031-2025 preview](https://www.chinesestandard.net/PDF.aspx/GB38031-2025), accessed 2026-12-25); the VCU's role is to execute the cooling, warning and isolation requests raised by the BMS.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-COOLANT | IF-VCU-THERMAL-001 `CoolantSensors_t` (motor/inverter/battery loop coolant temperatures, coolant level/flow switch) | Analog/NTC via IoHwAb, LIN or CAN sensor | 20 ms cyclic *(illustrative)* | Range and cross-sensor plausibility; open/short detection |
| P-BMSTHERM | IF-VCU-THERMAL-002 `BmsThermal_t` (cell min/max/mean temperature, temperature gradient, thermal limits, thermal-runaway alarm, validity) | BMS via CAN FD, E2E protected | 20 ms cyclic *(illustrative)* | Timeout 100 ms *(illustrative)*; alarm is event and cyclic |
| P-MCUTHERM | IF-VCU-THERMAL-003 `McuThermal_t` (motor/inverter temperature, coolant flow status, derate status, fault flags) | MCU/inverter via CAN FD, E2E protected | 20 ms cyclic *(illustrative)* | Used for e-drive loop control and derating |
| P-HVACREQ | IF-VCU-THERMAL-004 `HvacRequest_t` (cabin temperature setpoint, blower level, mode, A/C request, defrost/demist request, recirculation, remote start) | BCM / HVAC panel via CAN FD or LIN | 50 ms cyclic plus event *(illustrative)* | Defrost/demist request has priority |
| P-HVACSENS | IF-VCU-THERMAL-005 `HvacSensors_t` (ambient temperature, cabin temperature, evaporator temperature, solar load, humidity, refrigerant high/low pressure and temperature) | Sensors via LIN/analog/CAN | 100 ms cyclic *(illustrative)* | Plausibility and substitute values |
| P-REFRIG | IF-VCU-THERMAL-015 `RefrigerantStatus_t` (pressure switch, compressor status, expansion valve feedback where available) | Compressor/refrigerant sensors | 20 ms cyclic *(illustrative)* | Over-pressure protection input |
| P-ENERGY | IF-VCU-THERMAL-016 `ThermalRequest_t` (charging state, battery charge/discharge power, SOC, preconditioning request from schedule) | [SWC-VCU-ENERGY](SWC-VCU-ENERGY.md) internal port | 50 ms cyclic plus event | Coordinates charging/thermal and keeps cooling active while charging |
| P-ENV | IF-VCU-THERMAL-017 `EnvironmentStatus_t` (ambient temperature, vehicle speed, power mode, sleep/wake state) | BCM / vehicle bus | 100 ms cyclic *(illustrative)* | Speed used for ram-air/fan demand; invalid defaults conservative |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-PUMP | IF-VCU-THERMAL-006 `PumpCommand_t` (pump enable, speed PWM or LIN setpoint, feedback requested) | Coolant pump (PWM/LIN or smart actuator) | 20 ms cyclic *(illustrative)* | Safe default: on/max configured flow on invalid or fault |
| P-VALVE | IF-VCU-THERMAL-007 `ValveCommand_t` (multi-way valve position/mode, chiller/vaporizer valve state) | Coolant multi-way valve / expansion valve actuator | 20 ms cyclic plus event | Safe default: defined warming/cooling position or hold |
| P-FAN | IF-VCU-THERMAL-008 `FanCommand_t` (radiator/condenser fan duty, enable) | Fan controller (PWM/LIN) | 20 ms cyclic *(illustrative)* | Safe default: full duty on over-temperature or invalid feedback |
| P-COMP | IF-VCU-THERMAL-009 `CompressorCommand_t` (compressor speed/torque request, enable, power limit) | Electric A/C compressor / inverter | 20 ms cyclic *(illustrative)* | Safe default: stop; ramp limited |
| P-PTC | IF-VCU-THERMAL-010 `HeaterCommand_t` (PTC coolant heater and cabin PTC enable, power/temperature setpoint) | PTC heater control | 20 ms cyclic *(illustrative)* | Safe default: off; over-temperature cut-out |
| P-MODE | IF-VCU-THERMAL-011 `ThermalMode_t` (circuit/heat-pump mode, valve routing, loop coupling request) | Valve/refrigerant actuator control, HMI display | 50 ms cyclic plus event | Mode change only after state conditions |
| P-DERATE | IF-VCU-THERMAL-012 `ThermalLimit_t` (max torque/current/power, charge/discharge derate factor, stage, validity, cause) | [SWC-VCU-TORQUE](SWC-VCU-TORQUE.md), [SWC-VCU-ENERGY](SWC-VCU-ENERGY.md) internal ports | 20 ms cyclic *(illustrative)* | Safe default: conservative derate on invalid sensors or actuator fault |
| P-THMSTAT | IF-VCU-THERMAL-013 `ThermalStatus_t` (loop temperatures, actuator feedback, mode, derate stage, fault status) | DIAG/Dem, cluster/HMI, thermal service functions | 100 ms cyclic plus event | Used for display, DTC and diagnostics |
| P-THMFAULT | IF-VCU-THERMAL-014 `ThermalFault_t` (fault class, telltale request, warning request, DTC trigger) | DIAG/Dem, cluster, BCM | Event plus 100 ms cyclic | Driver warning for overheating/defrost failure/thermal event |

## 3. Internal Behaviour and State Machine

**Thermal control loop**

```mermaid
flowchart LR
    BMS["BMS cell temperature and limits"] --> ARB["Setpoint and capacity arbitration"]
    MCU["MCU and inverter temperature"] --> ARB
    CAB["Cabin HVAC request and defrost"] --> ARB
    SEN["Coolant, refrigerant, ambient sensors"] --> ARB
    EN["Energy and charging state"] --> ARB
    ARB --> CTRL["Thermal coordinator"]
    CTRL --> PUMP["Coolant pump command"]
    CTRL --> VALVE["Multi-way valve command"]
    CTRL --> FAN["Radiator and condenser fan"]
    CTRL --> COMP["Electric compressor request"]
    CTRL --> PTC["PTC heater request"]
    CTRL --> DERATE["Thermal derating request"]
    PUMP --> PLANT["Battery, e-drive and cabin thermal plant"]
    VALVE --> PLANT
    FAN --> PLANT
    COMP --> PLANT
    PTC --> PLANT
    PLANT --> SEN
    DERATE --> TQ["SWC-VCU-TORQUE and SWC-VCU-ENERGY"]
```

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Standby: wake
    Standby --> Precondition: timer or remote precondition
    Standby --> DriveThermal: READY and drive active
    Standby --> ChargeThermal: charging active
    Precondition --> DriveThermal: drive starts
    Precondition --> ChargeThermal: charging starts
    ChargeThermal --> DriveThermal: drive requested and charging stops
    DriveThermal --> AfterRun: drive ends and components hot
    ChargeThermal --> AfterRun: charging ends and components hot
    AfterRun --> Standby: temperatures below threshold or timeout
    DriveThermal --> Derated: thermal limit active
    ChargeThermal --> Derated: thermal limit active
    Derated --> DriveThermal: limits cleared with hysteresis
    Derated --> ChargeThermal: charging active and limits cleared
    DriveThermal --> Fault: actuator or sensor fault or alarm
    ChargeThermal --> Fault: actuator or sensor fault or alarm
    Derated --> Fault: actuator or sensor fault or alarm
    AfterRun --> Fault: actuator or sensor fault or alarm
    Fault --> Standby: fault cleared and restart condition met
    Standby --> Off: sleep entry
    AfterRun --> Off: cool-down complete and sleep allowed
    Fault --> Off: power off
    Off --> [*]
    note right of Derated: Staged torque and charge limits with driver warning
    note right of AfterRun: Pump and fan keep running after drive
    note right of Fault: Fail-safe actuator defaults and conservative derating
```

**Control-loop baseline (all values illustrative calibration data)**

- **Battery loop:** target cell temperature band (for example 15-35 degC, illustrative). Below the lower threshold, PTC coolant heater and reduced coolant flow warm the battery; above the upper threshold, chiller and high pump/fan flow cool it. Cell temperature gradients above the configured threshold increase flow or reduce charge/discharge request through SWC-VCU-ENERGY.
- **E-drive loop:** coolant setpoint follows motor/inverter temperature and load; pump flow and valve position are scheduled from a lookup of temperature and requested torque/current. Above stage 1/2/3 thresholds, derating requests are sent to SWC-VCU-TORQUE (for example stage 1 = 70%, stage 2 = 40%, stage 3 = 0% torque limit, illustrative), with hysteresis before releasing.
- **Cabin loop:** cabin temperature error drives blower/compressor/PTC requests; defrost/demist request takes priority over comfort and battery capacity (safety/visibility priority). Heat-pump mode selection uses ambient temperature, battery waste-heat availability and required heating/cooling capacity.
- **Capacity arbitration:** when cabin and battery/e-drive request more cooling than the compressor/chiller can deliver, priority order is defrost/demist and battery safety, then e-drive protection, then cabin comfort, then battery preconditioning. Arbitration computes a compressor request and allocates capacity; the driver may see an "A/C limited for battery cooling" indication.
- **Actuator feedback:** pump/valve/fan/compressor feedback is compared with commands; no feedback or mismatch beyond the debounce time triggers the fail-safe defaults (pump on, valve open/defined position, fan full duty, compressor off) and derating.
- **Timing:** control loop 20 ms; sensor sampling 10-100 ms depending on signal; derating stage transitions rate-limited (for example 100 ms between stages, illustrative); after-run continues until coolant temperature is below threshold for a hold time (for example 30 s, illustrative) or a maximum run time (for example 600 s, illustrative); preconditioning wake is scheduled through SWC-VCU-ENERGY.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant S as Thermal sensors
    participant T as SWC-VCU-THERMAL
    participant B as BMS
    participant M as MCU inverter
    participant C as Cabin HVAC
    participant A as Pump valve fan compressor
    participant Q as SWC-VCU-TORQUE
    participant E as SWC-VCU-ENERGY

    S->>T: Coolant, refrigerant and ambient temperatures
    B->>T: Cell temperatures, thermal limits and alarms
    M->>T: Motor and inverter temperatures
    C->>T: Cabin setpoint and defrost request
    E->>T: Charging state and precondition request
    T->>T: Arbitrate loops and compute setpoints
    T->>A: Pump, valve, fan, compressor and PTC commands
    A-->>T: Feedback and actuator status
    T->>Q: Thermal derating limit
    T->>E: Battery charge and discharge thermal limit
    Q->>Q: Limit torque request
    E->>E: Limit charge and regen power
    alt Temperature exceeds derating stage threshold
        T->>Q: Next derating stage
        T->>C: Cabin capacity limited notice
    else BMS thermal runaway alarm
        T->>A: Maximum cooling, compressor off if unsafe
        T->>C: Warning and evacuation request
        T->>E: Request HV isolation and charging stop
    else Actuator or sensor fault
        T->>A: Fail-safe actuator defaults
        T->>Q: Conservative derating limit
        T->>C: Driver warning request
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-VCU-THERMAL-001 Regulate e-drive and battery temperature during drive | Vehicle READY and driving; component temperatures rise | Read temperatures and load, compute loop setpoints, drive pump/valve/fan, report status, request staged derating when thresholds are crossed | Components held within thermal limits; derating only when needed; no fault |
| UC-VCU-THERMAL-002 Cool battery during DC fast charging and request charge derating | DC charging active, cell temperature rises | Coordinate with SWC-VCU-ENERGY, request chiller cooling and high pump/fan flow, compute charge thermal limit, publish to ENERGY, keep cooling active in sleep/charge mode | Cell temperature controlled; charge current limited safely if cooling is insufficient |
| UC-VCU-THERMAL-003 Provide cabin climate and defrost/demist coordination | Driver requests heating/cooling or defrost/demist | Validate HVAC request, allocate compressor/PTC capacity with defrost priority, drive compressor/PTC/valve, publish cabin status | Cabin comfort delivered; windshield cleared with priority; no over-pressure |
| UC-VCU-THERMAL-004 Handle thermal actuator or sensor fault | Pump/valve/fan/compressor missing feedback or sensor invalid | Apply fail-safe actuator defaults, enter Fault/Derated, publish conservative derating, request warning, store DTC | Safe defaults active; controlled limp-home; driver informed |
| UC-VCU-THERMAL-005 Precondition cabin and battery on timer or remote request | Schedule, remote request or charging preconditioning trigger | Wake via energy/schedule, start preconditioning mode when charging or battery state allows, drive heater/cooler, stop at departure or target temperature | Cabin/battery preconditioned; energy used within limits; clean sleep return |
| UC-VCU-THERMAL-006 Handle BMS thermal runaway alarm | BMS raises thermal-event alarm during drive or charging | Verify alarm, command maximum battery cooling where safe, stop charging, request HV isolation through ENERGY, request warning/evacuation, store event | Occupant warning raised; HV energy reduced; event recorded |

### UC-VCU-THERMAL-002 - Cool battery during DC fast charging and request charge derating

- **Actor(s):** Driver/charging session (primary); BMS, SWC-VCU-ENERGY, compressor/chiller, pump/fan, HMI (supporting).
- **Goal:** Keep the battery within its thermal limits during high-power charging and reduce charge power only when cooling capacity is insufficient.
- **Preconditions:** Vehicle in Park, DC fast charging active, BMS cell temperatures and limits valid, coolant and refrigerant circuits healthy.
- **Trigger:** Cell temperature or charging power causes battery loop heat load to exceed the passive cooling capacity.
- **Main Success Scenario:**
  1. SWC-VCU-THERMAL receives BMS cell temperatures, temperature gradient and thermal limits, together with the charging state from SWC-VCU-ENERGY.
  2. It selects the battery cooling mode, commands the multi-way valve to route coolant through the chiller, starts/increases the pump and requests condenser fan and compressor capacity.
  3. It computes the charge thermal limit and publishes it to SWC-VCU-ENERGY every 20 ms (illustrative).
  4. It monitors cell temperature, coolant temperature and refrigerant pressure; it adjusts pump/fan/compressor setpoints to hold the target cell temperature.
  5. When charging ends, it requests opening of the chiller path and continues after-run cooling until temperature is below the hold threshold.
- **Alternative Scenarios:**
  - **A1 - Low ambient temperature:** battery heating (PTC) is selected instead of chiller cooling, with heat-pump/cabin coordination.
  - **A2 - Cabin cooling requested simultaneously:** capacity is shared, battery cooling has priority while cell temperature is above the derate threshold; cabin request is limited and the driver is informed.
  - **A3 - Charging paused by BMS:** cooling is reduced but cell temperature is still monitored; thermal limit remains published.
- **Fault Scenarios:**
  - **F1 - Compressor fault or high refrigerant pressure:** compressor is stopped, battery charge thermal limit is reduced to the passive-cooling capability, warning and DTC; see SCN-VCU-THERMAL-008.
  - **F2 - Coolant pump failure:** pump fail-safe command and charge derating; see SCN-VCU-THERMAL-004.
- **Postconditions:**
  - Success: cell temperature within band; charge power maintained or reduced only as required; cooling continues after-run until safe.
  - Failure / degraded: safe charge derate, warning and DTC; charging may be paused/stopped by SWC-VCU-ENERGY.
- **Linked Requirements and Scenarios:** REQ-VCU-THERMAL-002, REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-017; SCN-VCU-THERMAL-002.

### UC-VCU-THERMAL-006 - Handle BMS thermal runaway alarm

- **Actor(s):** Occupants (primary); BMS, SWC-VCU-ENERGY, compressor/pump/fan, cluster, telematics (supporting).
- **Goal:** React to a BMS thermal-event alarm with maximum safe cooling, isolation request and occupant warning, and record the event.
- **Preconditions:** Vehicle driving, charging or parked; BMS thermal-runaway alarm input available and valid.
- **Trigger:** BMS asserts thermal-runaway alarm (cell temperature rise rate, absolute temperature or voltage criteria evaluated by the BMS).
- **Main Success Scenario:**
  1. SWC-VCU-THERMAL validates the alarm (debounce and, where available, cross-check with cell temperature and thermal limits).
  2. It requests maximum battery cooling (pump/fan maximum, chiller route) while keeping the compressor within safe pressure limits.
  3. It requests SWC-VCU-ENERGY to stop charging and open the main contactors where the HV state permits.
  4. It requests the cluster/BCM to raise the thermal-event warning and occupant alert (alarm timing is defined by the applicable regulation, in China no later than 5 minutes after the thermal-runaway trigger per GB 38031-2025).
  5. It records the event with a snapshot and keeps cooling active as long as energy is available.
- **Alternative Scenarios:**
  - **A1 - Alarm during charging:** charging stops, contactors open, cooling stays active, warning raised.
  - **A2 - Alarm during driving:** SWC-VCU-TORQUE receives the HV-fault/derate state; the driver is warned and advised to stop safely; cooling runs at maximum.
  - **A3 - Sensor corroboration impossible:** the alarm is still treated as valid (fail-safe) and logged with reduced diagnostic detail.
- **Fault Scenarios:**
  - **F1 - Cooling actuator fault during alarm:** fail-safe defaults are commanded, event is recorded, warning remains active; the vehicle requests safe stop.
  - **F2 - 12 V supply loss:** warning and event recording are designed to complete before supply falls below the retention threshold (where the HVAC/body power design supports it); cooling stops when no energy is available.
- **Postconditions:**
  - Success: warning raised, HV energy isolated/stopped, maximum cooling delivered, event recorded.
  - Failure / degraded: event and warning remain latched; cooling failure flagged for service.
- **Linked Requirements and Scenarios:** REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-008, REQ-VCU-THERMAL-013, REQ-VCU-THERMAL-015; SCN-VCU-THERMAL-011.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-VCU-THERMAL-001 | **Thermal sensor acquisition and plausibility.** The SWC shall acquire coolant, ambient, cabin, evaporator, refrigerant and component temperature/pressure signals, check range, rate-of-change and cross-sensor plausibility, and flag invalid signals within the configured debounce time (illustrative 500 ms). | Thermal control depends on trustworthy temperatures; invalid values must not cause loss of cooling or overheating ([Applied Thermal Engineering 2023](https://doi.org/10.1016/j.applthermaleng.2023.122035), accessed 2026-12-25). | B | HAZ-VCU-TH-01 (illustrative); ISO 26262-3 | Unit test, SIL, HIL sensor fault injection | SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-013 | Draft |
| REQ-VCU-THERMAL-002 | **Coolant pump control.** The SWC shall command the coolant pump speed/flow according to loop demand, monitor pump feedback/status, and apply the fail-safe default (configured maximum or safe flow) within the debounce time when feedback is missing or the pump reports a fault. | Coolant flow is the primary heat-transport mechanism for battery and e-drive; loss of flow can quickly overheat components. | B | HAZ-VCU-TH-02 (illustrative); thermal management review literature | Unit test, HIL pump fault injection, rig test | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-010 | Draft |
| REQ-VCU-THERMAL-003 | **Coolant circuit mode and valve control.** The SWC shall control the multi-way valve and circuit mode (battery, e-drive, cabin heat exchanger, chiller, bypass/parallel modes), sequence valve movement so that conflicting modes are not requested simultaneously, verify valve feedback where available, and default to a defined safe circuit position on fault. | The shared coolant circuit topology determines where heat can be rejected or recovered; incorrect valve state can isolate a hot component. | B | HAZ-VCU-TH-02 (illustrative); engineering assumption on topology | Unit test, HIL valve model, rig test | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-007 | Draft |
| REQ-VCU-THERMAL-004 | **Radiator and condenser fan control.** The SWC shall drive the radiator/condenser fan according to loop temperature, refrigerant pressure, vehicle speed and compressor request, monitor fan feedback, and apply fail-safe full duty when cooling is required and feedback is invalid. | Fan airflow rejects heat from the condenser and radiator; missing feedback could leave high-side pressure or coolant temperature rising. | B | Thermal management review literature; engineering assumption | Unit test, HIL fault injection | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-008 | Draft |
| REQ-VCU-THERMAL-005 | **Battery thermal management.** The SWC shall maintain battery cell temperature within the configured operating band by selecting heating, cooling, passive or chiller modes based on BMS cell temperatures, gradient, SOC, charge/discharge state and thermal limits, and shall request battery heating/cooling through the PTC, chiller and coolant circuit. | Battery temperature affects performance, charging power, lifetime and safety ([Energy 2021 thermal review](https://doi.org/10.1016/j.energy.2021.121652), accessed 2026-12-25). | B | REQ-PWT-BMS-001, REQ-PWT-THM-001 (illustrative); thermal review literature | SIL, HIL with battery thermal model, climate chamber test | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-011 | Draft |
| REQ-VCU-THERMAL-006 | **E-drive thermal management.** The SWC shall regulate the motor/inverter coolant loop to keep motor and inverter temperature within their limits using pump, valve and fan commands, and shall request staged torque/power derating from SWC-VCU-TORQUE before hard over-temperature thresholds are reached. | E-drive over-temperature can demagnetise magnets, damage insulation or force an uncontrolled torque loss; staged derating gives predictable behaviour. | B | REQ-PWT-INV-010 (illustrative); HAZ-VCU-TH-03 (illustrative) | SIL, HIL with e-drive thermal model, test-track | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-003 | Draft |
| REQ-VCU-THERMAL-007 | **Thermal derating request generation.** The SWC shall generate staged thermal derating limits for torque/power (to SWC-VCU-TORQUE) and charge/discharge power (to SWC-VCU-ENERGY) with rate limiting, hysteresis and validity flags; on invalid temperature input or actuator fault it shall publish a conservative derating limit. | Derating prevents thermal damage and gives the torque and energy functions a bounded operating envelope. | C | HAZ-VCU-TH-03 (illustrative); REQ-PWT-SAF-002, REQ-PWT-THM-001 (illustrative) | SIL, HIL threshold sweeps, timing test | SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-003, SCN-VCU-THERMAL-004 | Draft |
| REQ-VCU-THERMAL-008 | **Cabin HVAC coordination and capacity arbitration.** The SWC shall accept cabin climate requests (setpoint, blower, mode, A/C, recirculation, defrost/demist), arbitrate compressor and PTC capacity between cabin, battery and e-drive, apply the defined priority order with defrost/demist first, and publish cabin/HVAC status and limitations. | Cabin HVAC shares the compressor and refrigerant circuit with battery cooling; capacity must be arbitrated explicitly ([IEEE OJVT 2026 heat-pump thermal management](https://doi.org/10.1109/ojvt.2026.3710021), accessed 2026-12-25). | B | [REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-003, REQ-BODY-CLI-004](../../../book/02-domains/body/03-functions/climate-control.md); engineering assumption on arbitration | SIL, HIL with HVAC model, climate chamber test | SCN-VCU-THERMAL-006, SCN-VCU-THERMAL-007 | Draft |
| REQ-VCU-THERMAL-009 | **Defrost and demist priority.** When a defrost or demist request is active, the SWC shall allocate the required compressor, PTC and air-path capacity before cabin comfort and battery preconditioning requests, and shall not allow battery thermal management to block windshield clearing. | Defrost/demist is a visibility and regulatory safety function; it must take priority over comfort and efficiency. | B | [REQ-BODY-CLI-004](../../../book/02-domains/body/03-functions/climate-control.md); visibility regulatory context in [body domain README](../../../book/02-domains/body/README.md) | HIL, climate chamber test, vehicle test | SCN-VCU-THERMAL-006 | Draft |
| REQ-VCU-THERMAL-010 | **Electric compressor request and protection.** The SWC shall request compressor speed/torque/power within the compressor and refrigerant pressure limits, ramp requests, stop the compressor on over-pressure, over-temperature, missing feedback or refrigerant fault within the protection time (illustrative 100 ms), and keep the compressor off until pressure is within the restart window. | The electric compressor is a high-power actuator in the refrigerant circuit; over-pressure protection is essential. | B | HAZ-VCU-TH-04 (illustrative); [REQ-BODY-CLI-006](../../../book/02-domains/body/03-functions/climate-control.md); compressor supplier specification (assumption) | HIL compressor/refrigerant model, rig test | SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-008 | Draft |
| REQ-VCU-THERMAL-011 | **PTC heater request and protection.** The SWC shall request the PTC coolant/cabin heater power within its power and temperature limits, ramp requests, switch off on over-temperature, missing feedback or low-voltage limit, and prevent simultaneous heating and active battery cooling requests that fight each other. | Heater protection and mode consistency prevent thermal damage and energy waste. | B | Thermal review literature; [REQ-BODY-CLI-007](../../../book/02-domains/body/03-functions/climate-control.md) | HIL heater model fault injection | SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-007 | Draft |
| REQ-VCU-THERMAL-012 | **Heat-pump mode and waste-heat recovery.** Where the configuration supports a heat pump, the SWC shall select heat-pump, PTC-assist or fresh-air modes from ambient temperature, required heating/cooling capacity, battery waste-heat availability and efficiency maps, and shall sequence mode changes so that valves/compressor are not commanded into an invalid combination. | Efficient cabin heating is a major EV energy consumer; mode selection impacts range and component life ([IEEE OJVT 2026](https://doi.org/10.1109/ojvt.2026.3710021), accessed 2026-12-25). | QM | Engineering assumption; [REQ-BODY-CLI-001](../../../book/02-domains/body/03-functions/climate-control.md); heat-pump literature | SIL, HIL mode transition test | SCN-VCU-THERMAL-007 | Draft |
| REQ-VCU-THERMAL-013 | **Thermal fault reaction and fail-safe defaults.** On pump, valve, fan, compressor or sensor failure, the SWC shall apply the defined fail-safe actuator defaults, publish conservative thermal derating, request a driver warning and store a DTC within the configured timing; if cooling capability is lost, the SWC shall request a controlled power/torque reduction. | Loss of cooling must be detected and turned into a predictable degraded mode rather than an uncontrolled over-temperature. | C | HAZ-VCU-TH-02, HAZ-VCU-TH-03 (illustrative); ISO 26262-3 | HIL fault injection matrix, FMEA | SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-009 | Draft |
| REQ-VCU-THERMAL-014 | **Thermal-event (runaway) coordination.** On a valid BMS thermal-runaway alarm, the SWC shall command maximum safe battery cooling, request charging stop and HV isolation through SWC-VCU-ENERGY and torque inhibit through SWC-VCU-TORQUE, request the occupant warning and record the event with a snapshot; the alarm shall be treated fail-safe when corroborating sensors are unavailable. | BMS detects thermal runaway; the VCU must execute cooling, isolation and warning without depending on normal comfort arbitration; in China GB 38031-2025 requires an alarm no later than 5 minutes after the trigger as summarised in the powertrain domain README. | C | GB 38031-2025 preview; powertrain README; ISO 6469-3; HAZ-VCU-TH-05 (illustrative) | HIL fault injection, alarm timing test, vehicle test | SCN-VCU-THERMAL-011 | Draft |
| REQ-VCU-THERMAL-015 | **Preconditioning and after-run operation.** The SWC shall precondition cabin and/or battery on timer, remote or departure-time request when the vehicle is plugged in or has sufficient energy, and shall keep pump/fan cooling running for after-run within the configured time and energy limits after drive or charging. | Preconditioning improves comfort, range and fast-charge performance; after-run protects hot components when the driver has parked. | QM | Engineering assumption; [REQ-BODY-CLI-008](../../../book/02-domains/body/03-functions/climate-control.md); charging/thermal literature | SIL, HIL with RTC and wake model, climate chamber | SCN-VCU-THERMAL-010, SCN-VCU-THERMAL-012 | Draft |
| REQ-VCU-THERMAL-016 | **Sleep, wake and charging keep-alive.** The SWC shall keep the thermal function and required actuators active during charging, after-run or preconditioning while the vehicle is asleep, and shall allow sleep entry only after thermal shutdown conditions are met; it shall wake on BMS thermal alarm, charging state change or scheduled preconditioning request. | Thermal protection must not stop simply because the vehicle is keyed off or asleep. | B | REQ-BODY-SYS-001, REQ-BODY-SYS-023; engineering assumption | HIL sleep/wake test, vehicle soak test | SCN-VCU-THERMAL-010, SCN-VCU-THERMAL-012 | Draft |
| REQ-VCU-THERMAL-017 | **Diagnostics, actuator tests and service routines.** The SWC shall report thermal faults to Dem with freeze-frame data, expose temperatures/actuator feedback/mode via UDS 0x22, support 0x19/0x14 DTC handling and 0x31 routines for pump, valve, fan, compressor and PTC actuator tests with safety conditions and SecurityAccess. | Service technicians need to test the thermal actuators and read thermal faults ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25). | QM | REQ-BODY-SYS-012, REQ-BODY-SYS-013; [REQ-BODY-CLI-010](../../../book/02-domains/body/03-functions/climate-control.md); ISO 14229-1:2026 | Diagnostic tester test on HIL | SCN-VCU-THERMAL-013 | Draft |
| REQ-VCU-THERMAL-018 | **Configuration and calibration integrity.** The SWC shall protect topology, refrigerant type, actuator characteristic and threshold calibration data with checksums/signatures verified at startup, reject unauthenticated writes, and use only validated calibration sets for the configured thermal variant. | Wrong calibration can disable cooling/heating or run the compressor outside safe limits ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25). | QM | ISO/SAE 21434:2021; REQ-BODY-SYS-016 | Configuration integrity test, negative security test | SCN-VCU-THERMAL-013 | Draft |

### Scenarios

#### SCN-VCU-THERMAL-001 - Normal drive thermal regulation

- **Scenario ID:** SCN-VCU-THERMAL-001
- **Title:** Normal drive thermal regulation
- **Preconditions:** Vehicle READY and driving, ambient 25 degC, coolant/refrigerant sensors valid, all thermal actuators healthy, battery and e-drive temperatures within band.
- **Trigger:** Drive load increases motor/inverter and battery temperatures; vehicle speed varies.
- **Expected Behavior:** Pump flow, valve position and fan duty follow the thermal setpoints; battery and e-drive temperatures stay within band; no derating requested; no warning; status published; actuators respond within the loop period.
- **Fault Injection:** Vehicle speed signal invalid for 1 s (fan demand lookup fallback).
- **Recovery:** SWC uses a conservative fan duty (for example full duty if temperature rising) and stores an event; normal lookup returns when speed is valid.
- **Linked Requirements:** REQ-VCU-THERMAL-002, REQ-VCU-THERMAL-003, REQ-VCU-THERMAL-004, REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-006

#### SCN-VCU-THERMAL-002 - DC fast charge battery cooling and charge derating

- **Scenario ID:** SCN-VCU-THERMAL-002
- **Title:** DC fast charge battery cooling and charge derating
- **Preconditions:** Vehicle in Park, DC fast charging at high power, battery cell temperature rising, coolant and refrigerant circuits valid.
- **Trigger:** BMS cell temperature exceeds the first cooling threshold and later the first derating threshold during charging.
- **Expected Behavior:** SWC selects chiller cooling, increases pump flow and fan/compressor request, routes the multi-way valve to the battery chiller path, publishes a battery thermal limit to SWC-VCU-ENERGY; charge current is reduced in stages if cooling capacity is insufficient; battery temperature stabilizes within band; HMI shows charging status; no over-temperature and no DTC.
- **Fault Injection:** Cell temperature sensor stuck at 25 degC while coolant outlet temperature rises; chiller valve feedback missing.
- **Recovery:** Cross-sensor plausibility detects the stuck sensor, uses coolant-temperature-based conservative derate, applies fail-safe valve command and stores DTC; charging current limited; recovery with hysteresis after sensor validity.
- **Linked Requirements:** REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-001

#### SCN-VCU-THERMAL-003 - E-drive over-temperature staged derating

- **Scenario ID:** SCN-VCU-THERMAL-003
- **Title:** E-drive over-temperature staged derating
- **Preconditions:** Vehicle driving uphill at high load, inverter and motor temperatures rising, pump and fan healthy.
- **Trigger:** Inverter temperature crosses derating stage 1 and approaches stage 2 (illustrative thresholds).
- **Expected Behavior:** SWC commands increased pump/fan flow, publishes stage 1 torque/power limit to SWC-VCU-TORQUE with rate limiting, requests driver warning at the configured stage; actual torque follows the reduced limit; when temperature falls below the release threshold with hysteresis, limits return to normal.
- **Fault Injection:** Coolant pump feedback lost during stage 1; motor temperature message stale.
- **Recovery:** Pump fail-safe default (maximum flow) and a conservative derating stage are applied; a DTC is stored; normal control returns after valid feedback and temperature recovery; if temperature continues rising, stage 3 torque limit or safe stop is requested.
- **Linked Requirements:** REQ-VCU-THERMAL-006, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-013

#### SCN-VCU-THERMAL-004 - Coolant pump failure or stuck valve

- **Scenario ID:** SCN-VCU-THERMAL-004
- **Title:** Coolant pump failure or stuck valve
- **Preconditions:** Vehicle driving or charging, thermal loop active, pump and valve feedback valid.
- **Trigger:** Pump reports open circuit/stall or feedback is missing for 500 ms (illustrative); or the multi-way valve does not reach the commanded position within the valve timeout.
- **Expected Behavior:** SWC applies fail-safe actuator defaults (pump maximum/safe flow command, valve defined safe position where possible), publishes conservative thermal derating to TORQUE and ENERGY, requests driver warning, stores DTC with actuator feedback snapshot; temperatures are monitored and, if they continue to rise, further derating or safe stop is requested.
- **Fault Injection:** Pump motor short circuit; valve stuck mid-travel; pump feedback stuck at commanded speed while coolant temperature rises.
- **Recovery:** Thermal limits recover with hysteresis only after valid feedback, actuator function restored or service; persistent fault keeps derated mode and requires service.
- **Linked Requirements:** REQ-VCU-THERMAL-002, REQ-VCU-THERMAL-003, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-013

#### SCN-VCU-THERMAL-005 - Coolant temperature sensor failure

- **Scenario ID:** SCN-VCU-THERMAL-005
- **Title:** Coolant temperature sensor failure
- **Preconditions:** Vehicle driving or charging, all thermal sensors valid.
- **Trigger:** A coolant temperature sensor becomes open circuit, shorted or stuck, or its value is implausible versus the redundant/adjacent sensor for the debounce time.
- **Expected Behavior:** SWC flags the sensor invalid, substitutes a conservative temperature (maximum of valid related sensors or a fail-safe high temperature value), applies fail-safe pump/fan defaults and a conservative derating limit, requests a warning and stores DTC; no loss of cooling and no spurious full-power operation.
- **Fault Injection:** Sensor open circuit; sensor stuck low while coolant temperature rises; two coolant sensors disagree by 20 degC.
- **Recovery:** Valid sensor readings for 1 s restore normal control with hysteresis; if no valid temperature source remains, the conservative derating persists until service.
- **Linked Requirements:** REQ-VCU-THERMAL-001, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-013

#### SCN-VCU-THERMAL-006 - Cabin defrost/demist request in cold ambient

- **Scenario ID:** SCN-VCU-THERMAL-006
- **Title:** Cabin defrost/demist request in cold ambient
- **Preconditions:** Vehicle driving, ambient 2 degC, cabin humid, battery at moderate temperature, heat pump/AC available, blower functional.
- **Trigger:** Driver presses defrost/demist; cabin comfort cooling was previously active and battery preconditioning was requested.
- **Expected Behavior:** Defrost/demist takes priority; compressor/PTC and air-path capacity allocated to windshield clearing; battery preconditioning and comfort cooling are deferred/limited; HMI shows defrost active; windshield clearing performance reaches the configured target within the target time; no over-pressure and no fault.
- **Fault Injection:** Compressor unavailable; PTC reports fault.
- **Recovery:** With compressor unavailable, SWC uses PTC/heat-pump heat and fresh-air mode to clear the windshield; if neither source can deliver, a warning is shown, DTC stored and the driver is informed of degraded visibility.
- **Linked Requirements:** REQ-VCU-THERMAL-008, REQ-VCU-THERMAL-009, REQ-VCU-THERMAL-011

#### SCN-VCU-THERMAL-007 - Heat-pump mode transition in cold ambient

- **Scenario ID:** SCN-VCU-THERMAL-007
- **Title:** Heat-pump mode transition in cold ambient
- **Preconditions:** Vehicle driving or preconditioning, ambient -5 degC, heat-pump configuration active, valve and compressor healthy, moderate cabin heating request.
- **Trigger:** Ambient drops or heating demand rises so the SWC transitions from heat-pump mode to heat-pump plus PTC assist (or fresh-air/defrost mode).
- **Expected Behavior:** SWC sequences valve/exchanger mode change and compressor speed to avoid invalid refrigerant routing or pressure spikes; blower and cabin heat output remain smooth without a cold gust; no over-pressure; transition completes within the calibrated time; efficiency status reported.
- **Fault Injection:** Valve fails to reach the new mode position; high-side pressure rises during transition.
- **Recovery:** Transition is aborted, previous valid mode restored where safe, compressor limited/stopped on over-pressure, DTC stored, PTC provides fallback heating.
- **Linked Requirements:** REQ-VCU-THERMAL-003, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-011, REQ-VCU-THERMAL-012

#### SCN-VCU-THERMAL-008 - Compressor or refrigerant high-pressure fault

- **Scenario ID:** SCN-VCU-THERMAL-008
- **Title:** Compressor or refrigerant high-pressure fault
- **Preconditions:** Cabin cooling or battery chiller active, compressor running, refrigerant pressure valid.
- **Trigger:** High-side pressure exceeds the protection threshold, compressor reports over-current/over-temperature or stops sending feedback.
- **Expected Behavior:** Compressor request ramps to zero within the protection time (illustrative 100 ms), fan runs at maximum for condenser cooling, battery cooling falls back to available passive/chiller-safe mode with charge/torque derating, cabin A/C is disabled with a warning, DTC and pressure snapshot stored; compressor restart only after pressure is within the restart window.
- **Fault Injection:** Pressure sensor stuck low while compressor loads; compressor feedback lost; condenser fan stuck.
- **Recovery:** With fan stuck, compressor is kept off and battery charge/torque are derated; after repair and pressure recovery, compressor restarts with a soft ramp and normal cooling resumes.
- **Linked Requirements:** REQ-VCU-THERMAL-004, REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-013

#### SCN-VCU-THERMAL-009 - Network loss of BMS or MCU thermal data

- **Scenario ID:** SCN-VCU-THERMAL-009
- **Title:** Network loss of BMS or MCU thermal data
- **Preconditions:** Vehicle driving or charging, BMS and MCU thermal messages arriving with valid E2E.
- **Trigger:** BMS thermal message times out or fails E2E for more than 100 ms (illustrative); or MCU temperature message is lost.
- **Expected Behavior:** SWC substitutes conservative thermal inputs, applies fail-safe pump/fan defaults and a conservative derating limit, warns the driver and stores a DTC; torque/charge are limited until messages are valid again.
- **Fault Injection:** Stale BMS temperature message with frozen alive counter; MCU temperature jump; delayed E2E frames.
- **Recovery:** Valid messages for 500 ms restore normal limits with hysteresis; persistent loss keeps derating and supports a safe stop.
- **Linked Requirements:** REQ-VCU-THERMAL-001, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-013

#### SCN-VCU-THERMAL-010 - Low-voltage load shed and after-run cooling

- **Scenario ID:** SCN-VCU-THERMAL-010
- **Title:** Low-voltage load shed and after-run cooling
- **Preconditions:** Vehicle just parked after a high-load drive, coolant temperature high, after-run cooling active, 12 V supply nominal.
- **Trigger:** 12 V rail drops below the operating threshold or 12 V battery SOC is low while after-run cooling is requested.
- **Expected Behavior:** SWC reduces non-essential thermal loads (cabin comfort, preconditioning) first, keeps pump/fan for component protection as long as the energy budget allows, and requests a controlled stop of after-run when the low-voltage threshold is reached; torque is already disabled; DTC and status recorded; no unintended restart of drive.
- **Fault Injection:** 12 V drop to 9 V (illustrative) for 30 s; wake during sleep with low battery.
- **Recovery:** When supply recovers, after-run resumes if temperature is still above threshold; preconditioning remains disabled until battery SOC is sufficient; DTC heals after a normal cycle.
- **Linked Requirements:** REQ-VCU-THERMAL-002, REQ-VCU-THERMAL-015, REQ-VCU-THERMAL-016

#### SCN-VCU-THERMAL-011 - Thermal runaway alarm from BMS

- **Scenario ID:** SCN-VCU-THERMAL-011
- **Title:** Thermal runaway alarm from BMS
- **Preconditions:** Vehicle driving or DC charging, BMS thermal monitoring active, thermal actuators available (or fault injection applied).
- **Trigger:** BMS asserts a thermal-runaway alarm while cell temperature/voltage criteria are met.
- **Expected Behavior:** SWC commands maximum safe battery cooling, stops charging, requests HV isolation through SWC-VCU-ENERGY and torque inhibit through SWC-VCU-TORQUE, requests the cluster/BCM occupant warning and records the event with a snapshot; alarm handling continues while energy is available; warning timing meets the applicable regulatory requirement (in China no later than 5 minutes after the trigger per GB 38031-2025 as summarised in the powertrain README).
- **Fault Injection:** Coolant pump fault during alarm; BMS alarm with corroborating sensor lost; 12 V dip during alarm.
- **Recovery:** No automatic clearing; the event is latched, warning remains, and the vehicle requires service; if cooling fails, the failure is recorded and the driver is warned.
- **Linked Requirements:** REQ-VCU-THERMAL-013, REQ-VCU-THERMAL-014, REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-007

#### SCN-VCU-THERMAL-012 - Sleep/wake charging preconditioning

- **Scenario ID:** SCN-VCU-THERMAL-012
- **Title:** Sleep/wake charging preconditioning
- **Preconditions:** Vehicle parked and plugged in, asleep, departure timer and preconditioning configured, 12 V battery healthy.
- **Trigger:** Scheduled departure/precondition time arrives or charging wake event wakes the vehicle.
- **Expected Behavior:** Vehicle wakes, SWC-VCU-THERMAL enters Precondition (or ChargeThermal) mode when charging or battery SOC allows, heats/cools cabin and battery toward target, keeps wake sources active only as required, and at the end returns actuators to safe off and allows sleep entry; no unintended drive torque enable.
- **Fault Injection:** Timer wake with EVSE disconnected; precondition request while battery SOC below the minimum threshold; wake during after-run.
- **Recovery:** Preconditioning is cancelled/denied with a status message when energy or connection is insufficient; after-run continues or resumes per temperature; sleep entry only after thermal shutdown conditions are met.
- **Linked Requirements:** REQ-VCU-THERMAL-015, REQ-VCU-THERMAL-016, REQ-VCU-THERMAL-005

#### SCN-VCU-THERMAL-013 - Diagnostics: thermal actuator test routines

- **Scenario ID:** SCN-VCU-THERMAL-013
- **Title:** Diagnostics: thermal actuator test routines
- **Preconditions:** Vehicle stationary in Park, service conditions met, HV state safe for actuator test, tester connected via CAN FD/ISO-TP or DoIP.
- **Trigger:** Tester sends UDS 0x19/0x22 (thermal status), 0x27 SecurityAccess, 0x2F/0x31 actuator test for pump, valve, fan, compressor or PTC, and 0x14 DTC clear.
- **Expected Behavior:** DTCs and temperatures/feedback are readable; actuator test runs only with security access, Park, permitted HV/12 V conditions and time limit; routine commands each actuator and verifies feedback (pump flow/speed, valve position, fan speed, compressor/PTC response) then restores normal control; 0x14 clears only after access and with no active fault; ISO 14229-1 timing respected.
- **Fault Injection:** Routine request while driving; actuator test with a stuck valve; security access not granted.
- **Recovery:** Negative response returned and no actuator movement when preconditions are not met; test abort restores safe actuator defaults; stuck actuator reported as failed routine result and DTC.
- **Linked Requirements:** REQ-VCU-THERMAL-001, REQ-VCU-THERMAL-017, REQ-VCU-THERMAL-018

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Range / type (illustrative) | Producer |
|---|---|---|---|
| `stCoolantTempMotor` / `stCoolantTempBattery` | Loop coolant temperatures | degC, validity per sensor | Sensor acquisition |
| `stCellTempMax` / `stCellTempMin` | Battery cell temperature extremes from BMS | degC, validity | BMS interface |
| `stMotorTemp` / `stInvTemp` | E-drive temperatures | degC, validity | MCU interface |
| `stThermalMode` | Active thermal mode | Off/Standby/Precondition/DriveThermal/ChargeThermal/AfterRun/Derated/Fault | State machine |
| `stDerateStage` | Torque/power derating stage | 0..3 | Derating logic |
| `stChargeThermalLimit` | Charge/discharge thermal limit to ENERGY | kW / factor | Derating logic |
| `stCompressorReq` | Compressor speed/torque request | rpm or percent | HVAC coordinator |
| `stPumpCmd` / `stValveCmd` / `stFanCmd` / `stPtcCmd` | Actuator commands | percent / position / on-off | Actuator control |
| `stActuatorFeedbackState` | Feedback valid/fault per actuator | Bitfield | Feedback monitor |
| `stHvacPriority` | Active arbitration priority (defrost, battery, e-drive, comfort) | Enum | Capacity arbiter |
| `stThermalEventActive` | BMS thermal-runaway alarm latch | Boolean | Thermal event handler |

**Error detection and reaction table**

| Fault | Detection | Local reaction | Safe state / output | Recovery | DTC (illustrative class) |
|---|---|---|---|---|---|
| Coolant temperature sensor invalid | Range, open/short, plausibility vs related sensor, debounce 500 ms | Substitute conservative value; pump/fan high; publish conservative derate | Derated torque/charge, warning | Valid sensor for 1 s | Coolant sensor fault |
| BMS thermal message timeout/E2E | Age and E2E check; 100 ms timeout | Conservative derate; high pump/fan | Derated torque/charge, warning | Valid messages for 500 ms | BMS thermal communication fault |
| MCU thermal message timeout/E2E | Age and E2E check | Conservative derate; high pump/fan | Derated torque, warning | Valid messages for 500 ms | MCU thermal communication fault |
| Pump fault / no feedback | Feedback vs command, current/status monitor | Fail-safe pump command; derating; after-run still possible | Derated torque/charge, warning | Valid feedback and temperature recovery | Coolant pump fault |
| Valve stuck / no feedback | Position feedback vs command, timeout | Safe circuit position request; derating; warning | Derated torque/charge | Function restored or service | Coolant valve fault |
| Fan fault / no feedback | Feedback vs command | Full duty command; compressor/battery cooling limited | Derated torque/charge | Valid feedback or service | Fan fault |
| Compressor over-pressure / fault | Pressure threshold, compressor status, feedback timeout | Stop compressor; fan maximum; cabin A/C off; battery cooling limited | Derated charge/torque, warning | Pressure in restart window and fault healed | Compressor / refrigerant fault |
| PTC over-temperature / fault | Heater status and temperature | Switch PTC off; heating limited to available source | Reduced heating, warning | Fault cleared and temperature in range | Heater fault |
| Refrigerant pressure sensor invalid | Range and plausibility; pressure switch backup | Compressor conservative stop/limit; fan high | A/C and chiller limited, warning | Valid sensor and pressure in range | Refrigerant sensor fault |
| Condensate/evaporator freeze risk | Evaporator temperature below threshold | Limit compressor, adjust blower/valve | Cabin cooling limited | Temperature above threshold | Evaporator freeze protection |
| BMS thermal-runaway alarm | BMS alarm flag, debounce/corroboration | Maximum safe cooling, stop charging, request HV isolation and torque inhibit, warning | HV isolated/stopped, occupants warned, event recorded | Latched until service | Thermal event |
| Actuator bus / LIN failure | LIN/CAN timeout | Fail-safe defaults for affected actuators | Conservative derating, warning | Bus recovery and valid feedback | Actuator communication fault |
| ECU undervoltage / reset | SBC voltage monitor, EcuM reset cause | Actuator commands de-energised during reset; re-initialise state after boot | Conservative thermal mode, warning after recovery | Fresh self-test and valid sensors | Undervoltage / reset |
| Configuration integrity failure | Startup checksum/signature | Block mode-dependent actuation, warning | Conservative pump/fan defaults, derating | Authenticated calibration/reflash | Configuration fault |

## 8. Scheduling and Resource Notes

All periods and budgets are **illustrative engineering assumptions**.

| Task | Period | Priority | WCET budget (illustrative) | Core / partition | ASIL |
|---|---|---|---|---|---|
| `Th_Safety` | 20 ms | Highest | 2 ms | Lockstep core 0 / safety partition | D/C |
| `Th_Control` | 20 ms | High | 4 ms | Core 4 / ASIL B/C partition | B/C |
| `Th_Arbitration` | 20 ms | High | 3 ms | Core 4 | B |
| `Th_Slow` | 100 ms | Medium | 3 ms | Core 4 | QM |
| `Th_Precond` | 1 s | Low | 2 ms | Core 4 | QM |
| `Th_Diag` | 20 ms / event | Medium | 2 ms | Core 5 | QM |

- **Actuator outputs:** pump PWM/LIN, valve PWM/LIN/stepper, fan PWM/LIN, compressor and PTC requests via CAN/LIN are driven through MCAL/PWM/LIN drivers or a CDD; output stages are de-energised on reset.
- **Timing:** thermal derating must reach SWC-VCU-TORQUE and SWC-VCU-ENERGY within one 20 ms cycle plus communication latency; compressor over-pressure stop within 100 ms (illustrative); mode transitions have explicit completion checks and timeouts.
- **Memory:** sensor lookup tables, efficiency maps, actuator characteristics and fault memory in Flash/NvM; no dynamic allocation; snapshot buffers for DTCs sized to freeze-frame data.
- **Wake/sleep:** wake sources include charging state, BMS thermal alarm, scheduled preconditioning and after-run timer; sleep entry is gated by thermal shutdown conditions coordinated with SWC-VCU-ENERGY and the ECU state manager.

## 9. Verification

| Level | Method | Coverage / acceptance (illustrative) |
|---|---|---|
| Unit | Sensor plausibility, arbitration priority, derating staging/hysteresis, actuator command and protection logic tests | 100% statement and branch coverage; MC/DC for derating and fail-safe decisions; MISRA analysis |
| SIL | Thermal plant and refrigerant/heat-pump model; sensor and actuator fault injection | All scenarios pass; temperatures within band; derating stages and hysteresis correct; no invalid mode combinations |
| Interface / integration | CAN FD/LIN actuator and sensor interfaces, E2E/timeout tests, cross-SWC port tests with TORQUE and ENERGY | Derating and thermal limits arrive within timing; timeout reactions verified |
| HIL | HVAC/thermal HIL bench with battery, e-drive, pump, valve, fan, compressor and cabin models; diagnostic tester; alarm injection | Scenarios 001-013 pass; fail-safe defaults, warning, DTCs, actuator test routines and alarm timing verified |
| Analysis | FMEA, FTA for thermal hazards, common-cause analysis for sensor sharing, thermal control stability analysis | Hazards mitigated; fail-safe defaults justified; sensor independence argued |
| Vehicle / chamber | Climate-chamber tests (cold/hot soak, defrost, fast charge, preconditioning, heat-pump transition), test-track thermal load cycles | Cabin comfort, defrost timing, battery/e-drive temperatures and charge derating within targets |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (verification work product) |
|---|---|---|---|
| REQ-PWT-THM-001, REQ-PWT-INV-010 (illustrative) | REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-006, REQ-VCU-THERMAL-007 | SCN-VCU-THERMAL-001, SCN-VCU-THERMAL-003 | TEST-VCU-THERMAL-001 |
| REQ-PWT-BMS-001, REQ-PWT-CHG-001 (illustrative) | REQ-VCU-THERMAL-005, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-017 | SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-008, SCN-VCU-THERMAL-012 | TEST-VCU-THERMAL-002 |
| REQ-PWT-INV-001, REQ-PWT-SAF-002 (illustrative) | REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-013 | SCN-VCU-THERMAL-003, SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-005 | TEST-VCU-THERMAL-003 |
| [REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-CLI-003, REQ-BODY-CLI-004](../../../book/02-domains/body/03-functions/climate-control.md) | REQ-VCU-THERMAL-008, REQ-VCU-THERMAL-009, REQ-VCU-THERMAL-012 | SCN-BODY-CLI-001, SCN-VCU-THERMAL-006, SCN-VCU-THERMAL-007 | TEST-VCU-THERMAL-006 |
| [REQ-BODY-CLI-006, REQ-BODY-CLI-007, REQ-BODY-CLI-008](../../../book/02-domains/body/03-functions/climate-control.md) | REQ-VCU-THERMAL-010, REQ-VCU-THERMAL-011, REQ-VCU-THERMAL-015 | SCN-BODY-CLI-002, SCN-BODY-CLI-005, SCN-VCU-THERMAL-002, SCN-VCU-THERMAL-012 | TEST-VCU-THERMAL-008 |
| REQ-BODY-SYS-001, REQ-BODY-SYS-023 (power mode and coordinated sleep) | REQ-VCU-THERMAL-015, REQ-VCU-THERMAL-016 | SCN-BODY-SYS-001, SCN-BODY-SYS-023, SCN-VCU-THERMAL-010, SCN-VCU-THERMAL-012 | TEST-VCU-THERMAL-010 |
| REQ-BODY-SYS-020 (signal timeout and invalid-value handling) | REQ-VCU-THERMAL-001, REQ-VCU-THERMAL-013 | SCN-BODY-SYS-020, SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-009 | TEST-VCU-THERMAL-005 |
| REQ-BODY-SYS-012, REQ-BODY-SYS-013 (UDS and DTC) | REQ-VCU-THERMAL-017 | SCN-VCU-THERMAL-013 | TEST-VCU-THERMAL-013 |
| REQ-BODY-SYS-016 (cybersecurity), ISO/SAE 21434, UNECE R155 | REQ-VCU-THERMAL-018 | SCN-VCU-THERMAL-013 | TEST-VCU-THERMAL-013 |
| GB 38031-2025 thermal-event alarm (China); ISO 6469-3; powertrain thermal safety | REQ-VCU-THERMAL-014 | SCN-VCU-THERMAL-011 | TEST-VCU-THERMAL-011 |
| ISO 26262-3 HARA (HAZ-VCU-TH-01..05, illustrative) | REQ-VCU-THERMAL-001, REQ-VCU-THERMAL-007, REQ-VCU-THERMAL-013, REQ-VCU-THERMAL-014 | SCN-VCU-THERMAL-004, SCN-VCU-THERMAL-005, SCN-VCU-THERMAL-011 | TEST-VCU-THERMAL-013 |

Upstream `REQ-PWT-*` identifiers are proposed, illustrative identifiers from the [powertrain domain README](../../../book/02-domains/powertrain/README.md) sections 6 and 7. The body climate requirements `REQ-BODY-CLI-001..010` and scenarios `SCN-BODY-CLI-001..005` are defined in the [body climate-control function page](../../../book/02-domains/body/03-functions/climate-control.md); the thermal/cabin links above reference the individual requirements and scenarios. The full cross-SWC trace and coverage summary is in [requirements-trace.md](../requirements-trace.md).

## 11. References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform overview. https://www.autosar.org/standards/classic-platform/
2. AUTOSAR CP - Specification of CAN Network Management, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf
3. AUTOSAR CP - Specification of Diagnostic Event Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf
4. AUTOSAR CP - Specification of Watchdog Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf
5. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
6. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
7. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
8. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
9. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2. https://www.iso.org/standard/84211.html
10. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
11. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
12. GB 38031-2025 preview - Electric vehicles traction battery safety requirements. https://www.chinesestandard.net/PDF.aspx/GB38031-2025
13. Applied Thermal Engineering (2023) - A review on thermal management of battery packs for electric vehicles. https://doi.org/10.1016/j.applthermaleng.2023.122035
14. Energy (2021) - A review on thermal management of lithium-ion batteries for electric vehicles. https://doi.org/10.1016/j.energy.2021.121652
15. IEEE Open Journal of Vehicular Technology (2026) - Energy-Optimal Thermal Management of Heat-Pump Battery Electric Vehicles. https://doi.org/10.1109/ojvt.2026.3710021
16. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
17. Infineon - FuSa in a Nutshell: BMS application with AURIX TC4xx (application note, thermal runaway context). https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf
18. Infineon - AURIX TC3x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx
19. Vector - CANoe test tool. https://www.vector.com/int/en/products/products-a-z/software/canoe/
20. Powertrain domain README (repository). ../../../book/02-domains/powertrain/README.md
