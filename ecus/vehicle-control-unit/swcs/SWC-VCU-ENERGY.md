# SWC-VCU-ENERGY: Energy, Charging, Regeneration and HV Coordination

**SWC ID:** SWC-VCU-ENERGY  
**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**ASIL baseline (illustrative):** ASIL C for power-limit computation and HV precharge/contactor coordination; ASIL B for charging coordination; QM for range display and comfort scheduling  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Companion pages:** [ECU README](../README.md); [architecture](../architecture.md); [working-concept](../working-concept.md); [requirements-trace](../requirements-trace.md). Upstream domain context: [powertrain domain](../../../book/02-domains/powertrain/README.md), [body domain](../../../book/02-domains/body/README.md), [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md).

## 1. Purpose and Responsibilities

SWC-VCU-ENERGY runs on ECU-PTW-VCU and is the energy and high-voltage (HV) supervisor of the electrified powertrain. It consumes battery state and capability from the BMS, thermal limits from SWC-VCU-THERMAL, gear/READY state from SWC-VCU-GEAR and torque demand context from SWC-VCU-TORQUE. From these it computes the discharge and charge/regen power limits that bound traction and regeneration, sequences the HV bus through the BMS, coordinates AC and DC charging sessions through the OBC/SECC, enables or inhibits driving while charging, estimates range and energy consumption for the cluster, and reports HV and charging faults.

**In scope**

- Validity checking of BMS state (state of charge, state of health, pack voltage/current, cell temperatures, available charge/discharge power, insulation and HVIL status, contactor feedback) with timeout, range and plausibility checks.
- Discharge and charge/regen power-limit computation and distribution to SWC-VCU-TORQUE and SWC-VCU-THERMAL, including SOC-based, temperature-based and thermal-derating-based limiting with ramp and hysteresis.
- HV bus precharge and main-contactor sequencing through the BMS (request, voltage plausibility, timeout, open on fault), contactor weld detection via BMS feedback, and HVIL/isolation fault reaction.
- Charging coordination: detection of EVSE connection and CP/PP state, AC charging start/stop with the OBC, DC fast-charging handshake and current/voltage request with the SECC/charger/BMS, target-SOC termination, charging timers and preconditioning requests.
- Regenerative braking strategy: computes the permissible regenerative torque window from SOC, temperature, charge limit, speed and stability inputs and publishes it to SWC-VCU-TORQUE.
- Range and energy-consumption estimation for the cluster/HMI (distance-to-empty, consumption, uncertainty/validity flags).
- 12 V DC-DC enable/status coordination and low-voltage battery monitoring interface.
- Charging/energy status distribution, charging fault handling, DTC reporting, diagnostic routines and secure charging authentication interface.

**Out of scope**

- Cell voltage/temperature measurement, SOC/SOH estimation algorithms, balancing, insulation resistance measurement and contactor coil drive (BMS; the VCU requests and supervises through the BMS interface).
- Motor torque control and torque arbitration ([SWC-VCU-TORQUE](SWC-VCU-TORQUE.md)).
- Coolant pump, valve, fan and compressor actuation ([SWC-VCU-THERMAL](SWC-VCU-THERMAL.md)); SWC-VCU-ENERGY consumes its thermal limits.
- Charge-port lock/flap actuation and charge-port lighting (body/BCM; the VCU consumes status and may request locking per charging state).
- Off-board charger and EVSE implementation, billing and backend services (external; connectivity domain for telematics services).
- Gear selection and park lock ([SWC-VCU-GEAR](SWC-VCU-GEAR.md)).

**Safety relevance (illustrative).** Uncontrolled HV energy can cause electric shock, fire or unintended charging; loss of power-limit calculation can cause unintended torque or battery damage. The baseline assigns ASIL C (illustrative, to be confirmed by HARA per ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) to power-limit computation and contactor/precharge coordination, and ASIL B to charging coordination. The safety concept for HV electrical safety follows ISO 6469-3:2021 ([ISO 6469-3](https://www.iso.org/standard/81746.html), accessed 2026-12-25). The VCU duties summarised from Bosch (torque coordination, operating strategies, high-voltage coordination, charging control, thermal management, on-board diagnosis) and its ASIL D support are reported by [E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit) (accessed 2026-12-25); detailed ASIL values here remain engineering assumptions.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-BMSSTATE | IF-VCU-ENERGY-001 `BmsState_t` (SOC, SOH, pack voltage, current, cell min/max temperature, available charge/discharge power, limits, fault flags, E2E status) | BMS via CAN FD, E2E protected | 20 ms cyclic *(illustrative)* | Timeout 100 ms *(illustrative)*; invalid values trigger conservative limits |
| P-BMSHV | IF-VCU-ENERGY-002 `BmsHvStatus_t` (contactor state, precharge status, weld feedback, bus voltage, precharge readiness) | BMS via CAN FD, E2E protected | 10 ms cyclic *(illustrative)* | Used for precharge and contactor sequencing and weld detection |
| P-HVIL | IF-VCU-ENERGY-003 `HvilStatus_t` (HVIL loop continuity, isolation resistance status, isolation fault flag) | BMS plus discrete HVIL loop input | 10 ms cyclic *(illustrative)* | Discrepancy between discrete loop and BMS status is a fault |
| P-CHARGER | IF-VCU-ENERGY-004 `ChargeSession_t` (CP/PP state, plugged, EVSE type, PLC/SECC status, EVSE limits, charger readiness, fault) | SECC / OBC via CAN FD or charging communication interface | 50 ms cyclic plus event *(illustrative)* | Session state and cable type validated before charging |
| P-OBC | IF-VCU-ENERGY-005 `ObcStatus_t` (OBC state, actual AC/DC power, derate, fault, DC-DC state) | OBC via CAN FD | 50 ms cyclic *(illustrative)* | OBC power and fault feedback for closed-loop supervision |
| P-EVSE | IF-VCU-ENERGY-006 `ChargeParameters_t` (EVSE max current/voltage, DC target current/voltage, schedule, authentication status) | SECC / charger via charging link (ISO 15118 / IEC 61851 session) | Event and 100 ms cyclic *(illustrative)* | Only the interface to the SECC is in scope, not the PLC stack |
| P-DCDC | IF-VCU-ENERGY-007 `DcDcStatus_t` (DC-DC state, 12 V voltage/current, fault) | OBC/DC-DC via CAN FD | 50 ms cyclic *(illustrative)* | Low-voltage support monitoring |
| P-TORQUE | IF-VCU-ENERGY-008 `TorqueContext_t` (requested/delivered torque, drive direction, speed, torque enable) | [SWC-VCU-TORQUE](SWC-VCU-TORQUE.md) internal port | 10 ms cyclic | Used for consumption and regen-window calculation |
| P-THERMAL | IF-VCU-ENERGY-009 `ThermalEnergyLimit_t` (battery charge/discharge thermal derate limits, thermal alarm, validity) | [SWC-VCU-THERMAL](SWC-VCU-THERMAL.md) internal port | 20 ms cyclic *(illustrative)* | Conservative limit on invalid |
| P-GEAR | IF-VCU-ENERGY-010 `GearEnergyState_t` (gear, park state, vehicle standstill) | [SWC-VCU-GEAR](SWC-VCU-GEAR.md) internal port | 10 ms cyclic | Charging permitted only in Park and standstill |
| P-SCHED | IF-VCU-ENERGY-011 `ChargeSchedule_t` (timer, departure time, precondition request, off-peak tariff enable) | BCM / connectivity / HMI via CAN FD | Event plus 1 s cyclic *(illustrative)* | Comfort scheduling, QM |
| P-PORTLOCK | IF-VCU-ENERGY-012 `ChargePortStatus_t` (flap open, latch locked, actuator fault) | Body/BCM via CAN FD | 50 ms cyclic *(illustrative)* | Supports safe charge start/stop |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-LIMITS | IF-VCU-ENERGY-013 `PowerLimit_t` (discharge limit kW/Nm, charge/regen limit kW/Nm, regen window, validity, derate source) | [SWC-VCU-TORQUE](SWC-VCU-TORQUE.md) internal port and BMS/OBC via CAN FD | 10 ms cyclic | Safe default: limited/zero power on invalid input |
| P-CHGCMD | IF-VCU-ENERGY-014 `ObcChargeCommand_t` (start/stop, target voltage/current, charge mode, target SOC, timer enable) | OBC / SECC via CAN FD | 50 ms cyclic plus event *(illustrative)* | Safe default: stop charging |
| P-DCREQ | IF-VCU-ENERGY-015 `DcChargeRequest_t` (current/voltage request, stop request, charge parameters) | SECC / charger via SECC/BMS interface | 50 ms cyclic *(illustrative)* | Ramped current request, stop on fault |
| P-HVREQ | IF-VCU-ENERGY-016 `HvSequence_t` (precharge request, main contactor close/open request, discharge request) | BMS via CAN FD, E2E protected | 10 ms cyclic plus event *(illustrative)* | Safe default: open request |
| P-ENERGYSTATE | IF-VCU-ENERGY-017 `EnergyState_t` (SOC, charging active, HV ready, range, 12 V state, validity) | SWC-VCU-TORQUE, SWC-VCU-GEAR, SWC-VCU-THERMAL (internal), cluster/HMI, BCM | 100 ms cyclic plus event *(illustrative)* | Used for inhibit-drive-while-charging and HMI |
| P-RANGE | IF-VCU-ENERGY-018 `RangeEstimate_t` (range km, consumption kWh/100 km, uncertainty, validity) | Cluster/HMI via CAN FD | 1 s cyclic *(illustrative)* | QM; validity flag required |
| P-DCDCCMD | IF-VCU-ENERGY-019 `DcDcCommand_t` (enable, voltage setpoint, current limit) | OBC/DC-DC via CAN FD | 50 ms cyclic *(illustrative)* | Safe default: keep/enable LV supply |
| P-CHGFAULT | IF-VCU-ENERGY-020 `ChargeFault_t` (fault reason, stop cause, telltale request, DTC trigger) | DIAG/Dem, cluster, BCM | Event plus 100 ms cyclic *(illustrative)* | Driver warning for charging faults |
| P-PRECOND | IF-VCU-ENERGY-021 `PreconditionRequest_t` (battery/cabin preconditioning request, departure time) | [SWC-VCU-THERMAL](SWC-VCU-THERMAL.md) internal port | Event plus 1 s cyclic *(illustrative)* | Coordinates charging/thermal |

## 3. Internal Behaviour and State Machine

**Energy management loop**

```mermaid
flowchart TD
    BMS["BMS state and limits"] --> VAL["Validity and plausibility"]
    THERM["Thermal derate limits"] --> EN["Power limit computation"]
    GEAR["Gear and standstill"] --> EN
    VAL --> EN
    EN --> DIS["Discharge limit"]
    EN --> CHG["Charge and regen limit"]
    DIS --> TQ["To SWC-VCU-TORQUE"]
    CHG --> TQ
    BMS --> RANGE["Range and consumption"]
    TQ --> RANGE
    RANGE --> HMI["Cluster range and SOC"]
    EN --> CHGCTL["Charging coordinator"]
    CHARGER["EVSE and OBC state"] --> CHGCTL
    CHGCTL --> CMD["OBC and SECC commands"]
    CHGCTL --> HV["HV precharge and contactor sequence"]
    HV --> BMSREQ["BMS contactor requests"]
    HVIL["HVIL and isolation"] --> HV
```

**State machine**

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Standby: wake event
    Standby --> HvPrecharge: start request or charge request
    HvPrecharge --> HvReady: bus voltage in range and contactors closed
    HvPrecharge --> HvFault: precharge timeout or weld or HVIL fault
    HvReady --> DriveEnergy: gear D or R and torque enabled
    HvReady --> AcCharge: EVSE connected and park confirmed
    HvReady --> DcCharge: DC charger connected and park confirmed
    DriveEnergy --> HvReady: torque disabled or gear P
    AcCharge --> ChargeComplete: target SOC reached
    DcCharge --> ChargeComplete: target SOC or charger stop
    AcCharge --> HvFault: charging fault or HVIL or overtemp
    DcCharge --> HvFault: charging fault or communication loss
    ChargeComplete --> HvReady: session ended and contactors opened
    HvReady --> HvShutdown: power off or crash
    DriveEnergy --> HvFault: HV fault or isolation fault or crash
    HvFault --> HvShutdown: contactors confirmed open
    HvShutdown --> Standby: shutdown complete
    Standby --> Off: sleep entry
    note right of HvFault: Open contactors via BMS, stop charging, request warning
    note right of Standby: Charging wake source armed when plugged or timer set
```

Debounce and timing baseline (illustrative): BMS state timeout 100 ms; HV precharge timeout 300 ms with bus-voltage plausibility window (for example >= 90% of pack voltage, illustrative); contactor weld confirmed after 3 inconsistent feedback cycles; charge session start requires Park plus standstill plus no active torque enable; power-limit changes are ramped (for example 10 ms time constant and rate limit) and released with hysteresis; charging stop on fault is requested within one 50 ms cycle and confirmed by OBC/SECC status.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    actor D as Driver
    participant G as SWC-VCU-GEAR
    participant E as SWC-VCU-ENERGY
    participant B as BMS
    participant S as SECC and OBC
    participant H as Charger EVSE
    participant C as Cluster HMI

    D->>G: Select P and plug in charger
    G->>E: Park confirmed and standstill
    H->>S: CP and PP connected, EVSE limits
    S->>E: Charge session status and parameters
    E->>E: Validate charge state, HVIL and insulation
    E->>B: Request precharge sequence
    B->>E: Precharge progress and bus voltage
    E->>B: Request close main contactors
    B->>E: Contactors closed, weld feedback OK
    E->>S: Charge command with current and voltage limits
    S->>H: Start power transfer
    loop Charging supervision
        B->>E: SOC, cell temperature, power limits
        E->>S: Current and voltage request update
        S->>E: Actual power and session status
        E->>C: SOC, range and charging status
    end
    alt Target SOC reached or stop request
        E->>S: Stop charging
        E->>B: Request open main contactors
        B->>E: Contactors open
        E->>C: Charging complete
    else Charging fault
        E->>S: Stop charging immediately
        E->>B: Request open main contactors
        E->>C: Charging fault warning
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-VCU-ENERGY-001 Start and complete AC charging session | EVSE plugged in, vehicle in Park | Validate CP/PP, HVIL and park; precharge and close contactors via BMS; configure OBC current/voltage; start power transfer; monitor to target SOC or departure time; stop and open contactors | Battery charged to target; session closed; SOC and range updated; no DTC |
| UC-VCU-ENERGY-002 Start and complete DC fast charging session | DC charger plugged in, vehicle in Park | Handshake through SECC; validate insulation and HVIL; precharge/close contactors; request current per charger/BMS/thermal limits; thermal coordination with THERMAL; stop on target SOC or charger request | DC session completed safely; thermal limits respected; HMI status updated |
| UC-VCU-ENERGY-003 Compute and publish drive power limits | Vehicle READY, BMS and thermal limits valid | Compute discharge and regen windows; publish to TORQUE/Thermal; update at 10 ms; ramp and hysteresis | Traction and regen stay inside battery/thermal capability |
| UC-VCU-ENERGY-004 Handle HVIL or isolation fault | HVIL open or isolation resistance below threshold while driving or charging | Stop charging/disable HV use; request BMS open contactors; cut torque via TORQUE; warn driver; store DTC | HV bus de-energised; no drive torque; warning active |
| UC-VCU-ENERGY-005 Range estimation and low-SOC warning | Drive cycle, SOC decreasing | Integrate energy consumption with BMS SOC/temperature and torque context; publish range with validity; warn at low-SOC thresholds | Cluster shows credible range and low-SOC warning |
| UC-VCU-ENERGY-006 Secure charging authentication | Plug and Charge or authenticated AC session requested | SECC requests authentication (certificates/contract); VCU-ENERGY coordinates with SECC/backend status; no charging without successful authentication when required | Charging starts only with authenticated session; failures recorded |

### UC-VCU-ENERGY-001 - Start and complete AC charging session

- **Actor(s):** Driver (primary); SECC/OBC, BMS, EVSE, SWC-VCU-GEAR, SWC-VCU-THERMAL (supporting).
- **Goal:** Charge the battery from an AC EVSE to the configured target SOC without HV or thermal hazard.
- **Preconditions:** Vehicle in Park and standstill, no active drive torque, HVIL intact, insulation OK, BMS and OBC healthy, charge cable connected, no blocking DTC.
- **Trigger:** EVSE connection detected through CP/PP and driver or schedule requests charging.
- **Main Success Scenario:**
  1. SWC-VCU-ENERGY validates gear/Park, EVSE connection, CP/PP state, HVIL, insulation and BMS limits.
  2. It requests precharge through the BMS and checks bus voltage within the precharge window.
  3. It requests main contactor closure and verifies closed feedback and no weld flag.
  4. It sends the charge command (current/voltage limit, target SOC) to the OBC/SECC.
  5. During charging it supervises SOC, cell temperature, BMS and thermal limits and updates current/voltage requests.
  6. At target SOC, departure time or stop request it stops charging, requests contactor opening, updates SOC/range and closes the session.
- **Alternative Scenarios:**
  - **A1 - Charging timer:** session waits for the configured off-peak window while parked; wake sources remain armed.
  - **A2 - Cabin/battery preconditioning:** SWC-VCU-ENERGY forwards precondition requests to SWC-VCU-THERMAL during charging.
  - **A3 - Charging paused for thermal limit:** current is reduced or paused while cell temperature is high, then resumed.
- **Fault Scenarios:**
  - **F1 - CP/PP disconnect or PLC loss:** stop charging, open contactors via BMS, DTC, warning; see SCN-VCU-ENERGY-003.
  - **F2 - Contactor weld or precharge timeout:** abort start, keep contactors open request, DTC; see SCN-VCU-ENERGY-006.
- **Postconditions:**
  - Success: battery at target SOC; contactors open; session logs and range updated.
  - Failure / degraded: charging stopped, HV bus de-energised, warning and DTC stored.
- **Linked Requirements and Scenarios:** REQ-VCU-ENERGY-001, REQ-VCU-ENERGY-003, REQ-VCU-ENERGY-004, REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-010, REQ-VCU-ENERGY-011, REQ-VCU-ENERGY-014; SCN-VCU-ENERGY-001.

### UC-VCU-ENERGY-004 - Handle HVIL or isolation fault

- **Actor(s):** Driver (warning recipient); BMS, SWC-VCU-TORQUE, SWC-VCU-GEAR, cluster (supporting).
- **Goal:** Remove HV energy and drive torque safely after an HVIL or isolation fault.
- **Preconditions:** Vehicle driving in READY or charging; HV bus energised; HVIL loop closed and insulation report valid.
- **Trigger:** HVIL loop opens or BMS reports isolation resistance below threshold (or discrepancy between discrete loop and BMS status).
- **Main Success Scenario:**
  1. SWC-VCU-ENERGY validates the fault (debounce, cross-check discrete loop against BMS status).
  2. It publishes zero discharge/charge limits and an HV-fault state to SWC-VCU-TORQUE and SWC-VCU-THERMAL.
  3. It stops any charging session and requests the BMS to open the main contactors.
  4. It requests a driver warning and stores the DTC with freeze-frame data.
  5. It verifies contactor-open feedback and keeps the HV bus disabled until the fault is healed and the start sequence is re-run.
- **Alternative Scenarios:**
  - **A1 - Fault during charging:** charging stops, OBC/SECC receive stop, contactors open, wake source remains for service diagnostics.
  - **A2 - Transient HVIL opening:** debounced; if the loop recloses within the debounce window and no isolation fault is reported, no shutdown occurs (calibrated).
- **Fault Scenarios:**
  - **F1 - Contactor does not open or weld feedback active:** request remains open, driver warned of HV hazard, service procedure flagged; HV ready is never re-enabled.
  - **F2 - BMS status unavailable:** discrete HVIL and isolation flags are used; a conservative HV-fault reaction is applied.
- **Postconditions:**
  - Success: contactors open, no torque, charging stopped, warning active, DTC stored.
  - Failure / degraded: persistent HV-fault lockout; no HV re-enable without service.
- **Linked Requirements and Scenarios:** REQ-VCU-ENERGY-007, REQ-VCU-ENERGY-008, REQ-VCU-ENERGY-010, REQ-VCU-ENERGY-016; SCN-VCU-ENERGY-005.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-VCU-ENERGY-001 | **Battery state acquisition and validity.** The SWC shall acquire BMS state (SOC, SOH, pack voltage, current, cell temperature, available charge/discharge power, limits and fault flags), verify E2E, timeout, range and plausibility, and flag invalid data within one 20 ms cycle (illustrative). | All energy functions depend on trustworthy battery state; state estimation is a BMS responsibility ([MDPI/Energy Reports SOC review](https://doi.org/10.1016/j.egyr.2021.08.113), accessed 2026-12-25). | C | REQ-PWT-BMS-001 (illustrative); ISO 26262-6 | Unit test, SIL, HIL fault injection | SCN-VCU-ENERGY-004, SCN-VCU-ENERGY-008 | Draft |
| REQ-VCU-ENERGY-002 | **Discharge power limit computation.** The SWC shall compute the permissible discharge power as the minimum of BMS discharge limit, thermal derating limit, SOC-based limit and fault limits, publish it to SWC-VCU-TORQUE every 10 ms (illustrative), and ramp limit changes so torque stays within the envelope. | Discharge limits protect the battery and keep traction torque within safe capability. | C | REQ-PWT-TRQ-002, REQ-PWT-SAF-002 (illustrative); HAZ-VCU-EN-01 (illustrative) | SIL, HIL limit matrix, boundary test | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-008 | Draft |
| REQ-VCU-ENERGY-003 | **Charge and regeneration limit computation.** The SWC shall compute the permissible charge/regen power as the minimum of BMS charge limit, cell-temperature limit, SOC limit (no regen at high SOC), thermal derating limit and charger capability, and publish the regen window to SWC-VCU-TORQUE. | Regeneration must stop before overcharging or damaging a cold/hot battery ([MDPI Energies regen review](https://doi.org/10.3390/en18102422), accessed 2026-12-25). | C | REQ-PWT-BMS-001, REQ-PWT-TRQ-001 (illustrative) | SIL, HIL, vehicle test on high SOC and cold soak | SCN-VCU-ENERGY-004, SCN-VCU-ENERGY-007 | Draft |
| REQ-VCU-ENERGY-004 | **AC charging coordination.** When an AC EVSE is connected and the vehicle is in Park, the SWC shall validate the session, sequence the HV bus through the BMS, command the OBC with current/voltage/target SOC, supervise charging within BMS and thermal limits, and stop at target SOC, schedule end or fault. | AC charging is a core VCU duty summarised from supplier descriptions ([E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25). | B | REQ-PWT-CHG-001 (illustrative); ISO 6469-3 | HIL with OBC/EVSE model, vehicle charging test | SCN-VCU-ENERGY-001, SCN-VCU-ENERGY-003 | Draft |
| REQ-VCU-ENERGY-005 | **DC fast charging coordination.** When a DC charger is connected and Park is confirmed, the SWC shall coordinate the charge session through the SECC/charger interface, request current/voltage within BMS, charger and thermal limits, monitor session status, and stop on target SOC, charger request or fault. | DC fast charging is high-power and requires coordinated limits across charger, BMS and thermal systems ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html); [MDPI Batteries OBC review](https://www.mdpi.com/2313-0105/11/9/341), accessed 2026-12-25). | B | REQ-PWT-CHG-001, REQ-PWT-CHG-010 (illustrative); ISO 15118-20 and IEC 61851 session context | HIL with charger/SECC model, vehicle DC charging test | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-003 | Draft |
| REQ-VCU-ENERGY-006 | **HV precharge and contactor sequencing.** The SWC shall request precharge, verify that the HV bus voltage reaches the calibrated window within the precharge timeout (illustrative 300 ms), request main contactor closure only after voltage plausibility, request opening on shutdown or fault, and never request closure while the vehicle is in gear, charging conflict or with an active isolation fault. | Precharge limits inrush current and protects contactors; sequencing is a safety-critical HV function (ISO 6469-3). | D | ISO 6469-3; REQ-PWT-SAF-003 (illustrative); SCN-PWT-HV-001 | HIL, FMEA, timing test | SCN-VCU-ENERGY-006, SCN-VCU-ENERGY-009 | Draft |
| REQ-VCU-ENERGY-007 | **HVIL and isolation monitoring reaction.** The SWC shall monitor the discrete HVIL loop and the BMS isolation/HVIL status, detect open loop, isolation fault or disagreement within the debounce time (illustrative 20 ms), stop charging and disable HV, request contactor opening, and warn the driver. | HVIL and isolation monitoring protect people from HV exposure (ISO 6469-3). | D | ISO 6469-3; REQ-PWT-SAF-003 (illustrative) | HIL fault injection, vehicle HVIL test | SCN-VCU-ENERGY-005 | Draft |
| REQ-VCU-ENERGY-008 | **Contactor weld and feedback monitoring.** The SWC shall compare commanded and reported contactor states, detect welded or stuck contactors or inconsistent feedback, prevent further precharge/closure attempts, flag an HV fault and keep drive torque disabled. | A welded contactor can leave the HV bus energised against the intended state; weld checks are part of HV safety practice. | D | ISO 6469-3; Infineon BMS application note (thermal/HV disconnect context); ISO 26262-6 | HIL contactor model fault injection | SCN-VCU-ENERGY-006 | Draft |
| REQ-VCU-ENERGY-009 | **Regenerative strategy.** The SWC shall calculate and publish the regenerative torque window from SOC, cell temperature, charge limit, vehicle speed and stability inputs, shall reduce the window smoothly to zero at limits, and shall not request regen when the gear is P or N or a fault prohibits it. | Regen strategy must balance energy recovery, braking stability and battery protection. | C | REQ-PWT-TRQ-001 (illustrative); MDPI Energies regen review | SIL, HIL, vehicle test | SCN-VCU-ENERGY-007 | Draft |
| REQ-VCU-ENERGY-010 | **Charging fault handling.** On CP/PP loss, PLC/SECC timeout, OBC/charger fault, over-temperature, over-voltage, HVIL/isolation fault or charge-port fault, the SWC shall stop the session, send a stop request, request contactor opening, store a DTC with freeze frame and request a driver warning within the defined timing (illustrative <= 100 ms for stop request). | Prompt, deterministic stop prevents energy transfer under fault conditions. | C | REQ-PWT-CHG-001, SCN-PWT-CHG-001 (illustrative); ISO 6469-3 | HIL fault injection, DTC test | SCN-VCU-ENERGY-003, SCN-VCU-ENERGY-005 | Draft |
| REQ-VCU-ENERGY-011 | **Range and energy-consumption estimation.** The SWC shall estimate remaining range and energy consumption using SOC, usable energy, temperature and recent traction/auxiliary consumption, publish values with a validity flag and uncertainty state to the cluster, and update at least once per second (illustrative). | Range indication is a primary EV user function; estimation methods are widely reviewed ([Journal of Energy Storage SOC review](https://doi.org/10.1016/j.est.2023.108777), accessed 2026-12-25). | QM | Engineering assumption; powertrain domain energy-management context | Unit test with recorded drive cycles, HIL, vehicle test | SCN-VCU-ENERGY-011 | Draft |
| REQ-VCU-ENERGY-012 | **Charging schedule and preconditioning request.** The SWC shall accept timer/departure-time schedules, wake at the scheduled time when plugged in, and forward cabin/battery preconditioning requests to SWC-VCU-THERMAL; invalid or past schedules shall be ignored without wake-up loops. | Scheduled charging and preconditioning are expected EV functions and interact with body wake management. | QM | Engineering assumption; body power-mode requirements REQ-BODY-SYS-001, REQ-BODY-SYS-023 | HIL with RTC and wake-source model | SCN-VCU-ENERGY-010 | Draft |
| REQ-VCU-ENERGY-013 | **12 V DC-DC coordination and LV monitoring.** The SWC shall enable and set the DC-DC converter during HV operation, monitor the 12 V rail voltage/current and DC-DC status, and request a controlled HV shutdown or load reduction if the 12 V supply is lost. | Loss of low-voltage supply disables safety and actuation functions; DC-DC coordination is part of the VCU's HV energy duty. | B | REQ-BODY-SYS-006, REQ-BODY-SYS-007 (body electrical environment pattern); engineering assumption | HIL supply fault injection | SCN-VCU-ENERGY-009 | Draft |
| REQ-VCU-ENERGY-014 | **Energy and charging status distribution.** The SWC shall publish SOC, charging state, HV-ready state, range, charge fault and session information to SWC-VCU-TORQUE, SWC-VCU-GEAR, SWC-VCU-THERMAL, the cluster and BCM with validity and age information; drive torque shall be inhibited while charging is active. | Other SWCs and the driver need a consistent energy state; charging must never coincide with drive torque. | B | REQ-PWT-IF-003 (illustrative); REQ-BODY-SYS-001 | Unit test, HIL interface test | SCN-VCU-ENERGY-001, SCN-VCU-ENERGY-010 | Draft |
| REQ-VCU-ENERGY-015 | **Thermal derating acceptance.** The SWC shall incorporate battery thermal derating limits and thermal alarms from SWC-VCU-THERMAL into charge, discharge and regen limits, and shall use a conservative default limit when the thermal interface is invalid or stale. | Battery thermal limits are a direct input to safe power and charging limits. | C | REQ-PWT-BMS-001, REQ-PWT-THM-001 (illustrative); thermal management review ([Applied Thermal Engineering 2023](https://doi.org/10.1016/j.applthermaleng.2023.122035), accessed 2026-12-25) | SIL, HIL fault injection | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-004 | Draft |
| REQ-VCU-ENERGY-016 | **Diagnostics and diagnostic routines.** The SWC shall report energy, HV and charging faults to Dem with freeze-frame data, expose SOC/HV state and counters via UDS 0x22, support 0x19 DTC read/clear, 0x31 routines (HV precharge test, isolation check interface, charging session self-test) and protect routines/writes with SecurityAccess. | Service and end-of-line testing require diagnostic access to HV and charging state ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25). | QM | REQ-BODY-SYS-012, REQ-BODY-SYS-013; ISO 14229-1:2026 | Diagnostic tester test on HIL | SCN-VCU-ENERGY-012 | Draft |
| REQ-VCU-ENERGY-017 | **Secure charging authentication interface.** The SWC shall expose charging-session authentication status from the SECC/charging communication stack, shall refuse to start or continue energy transfer when authentication is required but fails, and shall protect session-relevant parameters against unauthorized modification. | Charging is an externally reachable energy interface and is in scope of cybersecurity risk treatment ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); UNECE R155, accessed 2026-12-25). | QM | ISO/SAE 21434:2021; UNECE R155; REQ-BODY-SYS-016 | Security analysis, negative test with SECC model | SCN-VCU-ENERGY-013 | Draft |
| REQ-VCU-ENERGY-018 | **Configuration and calibration integrity.** The SWC shall protect battery capacity, chemistry, charge-limit and range-model configuration with checksums or signatures verified at startup and reject unauthenticated changes through diagnostics. | Wrong capacity or limit data defeats energy safety limits and range accuracy. | B | ISO/SAE 21434:2021; REQ-BODY-SYS-016 | Configuration integrity test, security test | SCN-VCU-ENERGY-012 | Draft |

### Scenarios

#### SCN-VCU-ENERGY-001 - Normal AC charging session to target SOC

- **Scenario ID:** SCN-VCU-ENERGY-001
- **Title:** Normal AC charging session to target SOC
- **Preconditions:** Vehicle in Park and standstill, HVIL closed, insulation OK, BMS and OBC healthy, AC EVSE connected via CP/PP, no blocking DTC.
- **Trigger:** Driver plugs in the connector and charging is requested (immediately or by timer).
- **Expected Behavior:** HVIL/isolation/state validated, precharge completes within the window, main contactors close with clean feedback, OBC receives current/voltage/target SOC, power transfer starts, SOC and range update on the cluster, charging stops at target SOC, contactors open, session closes without DTC.
- **Fault Injection:** EVSE CP signal toggles open for 30 ms during the session start (debounced).
- **Recovery:** Session start retries once after the CP signal is stable; if it persists, charging aborts with DTC and warning.
- **Linked Requirements:** REQ-VCU-ENERGY-004, REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-014

#### SCN-VCU-ENERGY-002 - DC fast charging with dynamic current limit

- **Scenario ID:** SCN-VCU-ENERGY-002
- **Title:** DC fast charging with dynamic current limit
- **Preconditions:** Vehicle in Park, DC charger connected and session negotiated through SECC, battery temperature low-to-moderate, SOC 20%.
- **Trigger:** Charger requests maximum current; as SOC rises and cell temperature increases, BMS and thermal limits reduce the allowed current.
- **Expected Behavior:** VCU-ENERGY requests current within the minimum of charger, BMS and thermal limits; request follows the falling limit smoothly; HMI shows charging power/SOC/remaining time; charging continues until target SOC or charger stop; no over-temperature and no DTC.
- **Fault Injection:** BMS charge-limit message delayed beyond timeout; thermal limit message stuck at an outdated high value.
- **Recovery:** SWC-VCU-ENERGY ramps current down to a conservative default limit, requests charging pause if needed and stores DTC; normal limits resume with valid messages and hysteresis.
- **Linked Requirements:** REQ-VCU-ENERGY-002, REQ-VCU-ENERGY-005, REQ-VCU-ENERGY-015

#### SCN-VCU-ENERGY-003 - Charging fault: CP/PP loss or PLC timeout

- **Scenario ID:** SCN-VCU-ENERGY-003
- **Title:** Charging fault: CP/PP loss or PLC timeout
- **Preconditions:** AC or DC charging session active, power transfer ongoing.
- **Trigger:** CP/PP connection is lost, PLC/SECC communication times out, or the charger reports an internal fault.
- **Expected Behavior:** Stop request sent to OBC/SECC, charging current ramps to zero, BMS is requested to open main contactors, HMI shows charging fault, DTC stored with session snapshot, high-voltage state reported as not ready; no resumption without re-plug or explicit driver restart.
- **Fault Injection:** Charger sends a stop request while the VCU still commands current; CP line opens; SECC session response is lost for 1 s.
- **Recovery:** Session requires re-plug or a new authenticated session; DTC heals after a successful complete session or service clear.
- **Linked Requirements:** REQ-VCU-ENERGY-004, REQ-VCU-ENERGY-005, REQ-VCU-ENERGY-010

#### SCN-VCU-ENERGY-004 - BMS cell over-temperature or over-voltage during regen

- **Scenario ID:** SCN-VCU-ENERGY-004
- **Title:** BMS cell over-temperature or over-voltage during regen
- **Preconditions:** Vehicle decelerating from 80 km/h in gear D, regen active, battery temperature near the upper limit or SOC high.
- **Trigger:** BMS reports cell temperature above the derate threshold or a cell voltage approaching the upper limit during regen; SWC-VCU-THERMAL also sends a battery thermal derate.
- **Expected Behavior:** SWC-VCU-ENERGY reduces the charge/regen limit in stages, publishes the reduced regen window to SWC-VCU-TORQUE, requests charging pause if the vehicle is plugged in, warns the driver, records a DTC; friction brakes cover the deceleration.
- **Fault Injection:** BMS cell-temperature sensor reports an implausible jump (stuck high) for 2 s.
- **Recovery:** Limit recovers with hysteresis once temperature/voltage returns to the allowed band; implausible sensor triggers a fault fallback limit and DTC.
- **Linked Requirements:** REQ-VCU-ENERGY-001, REQ-VCU-ENERGY-003, REQ-VCU-ENERGY-015

#### SCN-VCU-ENERGY-005 - HVIL open or isolation fault

- **Scenario ID:** SCN-VCU-ENERGY-005
- **Title:** HVIL open or isolation fault
- **Preconditions:** Vehicle driving in READY or charging, HV bus energised, HVIL loop closed and isolation resistance above threshold.
- **Trigger:** HVIL loop opens (connector disturbed) or BMS reports isolation resistance below threshold; discrete HVIL and BMS status disagree.
- **Expected Behavior:** Fault validated within debounce, discharge/charge limits set to zero, charging stopped, BMS requested to open main contactors, SWC-VCU-TORQUE disables drive torque, driver warning issued, DTC and freeze frame stored, HV not re-enabled until fault clear and fresh start sequence.
- **Fault Injection:** BMS HVIL status stuck closed while the discrete HVIL loop is open; isolation fault reported during charging.
- **Recovery:** Contactor-open feedback confirmed; recovery requires fault healing, restart in Park, and fresh precharge; persistent fault locks HV off.
- **Linked Requirements:** REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-007, REQ-VCU-ENERGY-010

#### SCN-VCU-ENERGY-006 - Contactor weld or precharge timeout

- **Scenario ID:** SCN-VCU-ENERGY-006
- **Title:** Contactor weld or precharge timeout
- **Preconditions:** Vehicle stationary in Park, start request or charge request initiates precharge.
- **Trigger:** Bus voltage does not reach the precharge window within 300 ms (illustrative), or contactor feedback reports closed while the command is open (weld), or feedback is inconsistent.
- **Expected Behavior:** Precharge/closure sequence aborts; main contactor close request is not issued or is withdrawn; HV-ready and charging are not enabled; driver warning issued; DTC with bus-voltage and feedback snapshot stored; no further automatic retry without a defined retry limit and Park reset.
- **Fault Injection:** One main contactor feedback stuck closed; precharge relay stuck open; bus voltage sensor reads 0 V.
- **Recovery:** After fault clear and a defined cool-down/retry limit, a new precharge may be attempted; a confirmed weld requires service and permanently blocks HV enable until repaired.
- **Linked Requirements:** REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-008, REQ-VCU-ENERGY-010

#### SCN-VCU-ENERGY-007 - Regen at high SOC or low temperature

- **Scenario ID:** SCN-VCU-ENERGY-007
- **Title:** Regen at high SOC or low temperature
- **Preconditions:** Vehicle moving at 50 km/h in gear D, SOC 98% or battery temperature below the charge-acceptance threshold.
- **Trigger:** Driver releases accelerator and applies brake; SWC-VCU-ENERGY computes a regen window near or equal to zero.
- **Expected Behavior:** Published regen limit limits negative torque to the allowable value, warning/indicator shown if regen is limited, friction brake provides deceleration, no torque step, no DTC, energy unaffected.
- **Fault Injection:** SOC signal jumps from 60% to 98% in one cycle (boundary input step).
- **Recovery:** Limit is stepped down smoothly with rate limiting; once SOC/temperature enters the allowed band, regen window increases with hysteresis.
- **Linked Requirements:** REQ-VCU-ENERGY-003, REQ-VCU-ENERGY-009, REQ-VCU-ENERGY-002

#### SCN-VCU-ENERGY-008 - BMS message timeout or E2E failure on network

- **Scenario ID:** SCN-VCU-ENERGY-008
- **Title:** BMS message timeout or E2E failure on network
- **Preconditions:** Vehicle driving in READY, BMS messages arriving at 20 ms cycle with valid E2E.
- **Trigger:** BMS state frame is lost for 150 ms, then repeats with a stale alive counter and a bad CRC.
- **Expected Behavior:** SWC-VCU-ENERGY detects timeout/E2E failure, publishes conservative default discharge and charge limits (limited torque, no regen), requests driver warning, stores DTC with E2E status snapshot; torque remains controlled within the default limits.
- **Fault Injection:** Masquerade frame with wrong data ID; delayed frame outside the E2E window; BMS recovery with a valid frame burst.
- **Recovery:** Valid BMS messages for 500 ms restore normal limits with hysteresis; persistent timeout keeps default limits and requests a safe stop when appropriate.
- **Linked Requirements:** REQ-VCU-ENERGY-001, REQ-VCU-ENERGY-002, REQ-VCU-ENERGY-003

#### SCN-VCU-ENERGY-009 - Low-voltage 12 V dip during charging or drive

- **Scenario ID:** SCN-VCU-ENERGY-009
- **Title:** Low-voltage 12 V dip during charging or drive
- **Preconditions:** HV active (charging or driving), DC-DC enabled, 12 V rail nominal.
- **Trigger:** 12 V rail drops below the operating threshold or DC-DC reports a fault.
- **Expected Behavior:** No unintended torque or charging current spike; DC-DC command checked; charging stopped if 12 V cannot sustain control; contactors requested open on critical undervoltage; DTC for undervoltage/DC-DC stored; after recovery, HV precharge and session restart require the normal sequence.
- **Fault Injection:** 12 V supply drop to 6 V for 100 ms (illustrative); DC-DC enable line open; ECU reset during charging.
- **Recovery:** ECU restarts, performs self-test, re-validates HVIL/isolation, requires fresh charging session or READY sequence; no automatic torque enable.
- **Linked Requirements:** REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-013, REQ-VCU-ENERGY-010

#### SCN-VCU-ENERGY-010 - Power-up and sleep/wake while charging

- **Scenario ID:** SCN-VCU-ENERGY-010
- **Title:** Power-up and sleep/wake while charging
- **Preconditions:** Vehicle asleep with charge timer set or EVSE plugged in; or charging active while vehicle enters sleep.
- **Trigger:** Scheduled departure time arrives, EVSE connection is detected, or a charging wake frame is received while the vehicle is in sleep.
- **Expected Behavior:** SWC-VCU-ENERGY wakes, waits for BMS/SECC readiness, starts the scheduled session, keeps necessary wake sources active, publishes charging state; when charging completes or is paused, it allows sleep entry only after contactors are open and session closed; no unintended vehicle wake loop.
- **Fault Injection:** RTC wake event occurs with EVSE disconnected; wake event while 12 V battery is low; sleep request during active charging.
- **Recovery:** No charging start when disconnected, DTC/log entry, return to sleep; sleep request during charging is deferred until safe stop; low 12 V prioritizes charging/LV support or returns a warning.
- **Linked Requirements:** REQ-VCU-ENERGY-004, REQ-VCU-ENERGY-012, REQ-VCU-ENERGY-014

#### SCN-VCU-ENERGY-011 - Range estimation and low-SOC warning

- **Scenario ID:** SCN-VCU-ENERGY-011
- **Title:** Range estimation and low-SOC warning
- **Preconditions:** Vehicle driving, SOC decreasing from 30%, BMS state valid, no range-affecting fault.
- **Trigger:** SOC crosses the low-SOC warning threshold; consumption increases due to HVAC load and uphill driving.
- **Expected Behavior:** Range estimate updates at least once per second (illustrative), decreases credibly with consumption, sets an uncertainty/validity state during low temperature, triggers low-SOC warning and eventually a power-limit reduction request through the normal limit path; no abrupt range jump.
- **Fault Injection:** BMS SOC unavailable for 5 s; ambient temperature drops causing a capacity derate.
- **Recovery:** Display shows invalid/placeholder range rather than an invented value; restores after valid BMS data; low-SOC warning text remains consistent with SOC.
- **Linked Requirements:** REQ-VCU-ENERGY-011, REQ-VCU-ENERGY-014

#### SCN-VCU-ENERGY-012 - Diagnostics: DTC read and HV/charge routine

- **Scenario ID:** SCN-VCU-ENERGY-012
- **Title:** Diagnostics: DTC read and HV/charge routine
- **Preconditions:** Vehicle stationary in Park, HV off, stored charging/HV DTC, tester connected via CAN FD/ISO-TP or DoIP.
- **Trigger:** Tester sends UDS 0x19 to read DTCs, 0x22 to read HV/energy data, 0x27 SecurityAccess, 0x31 to start an HV precharge self-test or charging interface check, then 0x14 to clear DTCs.
- **Expected Behavior:** DTC, status and snapshot are returned; HV/energy identifiers are readable; routine runs only with security access and safe vehicle conditions; 0x14 clears only after security access and with no active fault; timing follows ISO 14229-1.
- **Fault Injection:** Tester requests routine start while driving or without security access; write to protected configuration DID.
- **Recovery:** Negative response codes returned; no HV state change, no session start, no configuration change; event logged.
- **Linked Requirements:** REQ-VCU-ENERGY-016, REQ-VCU-ENERGY-018

#### SCN-VCU-ENERGY-013 - Charging authentication failure

- **Scenario ID:** SCN-VCU-ENERGY-013
- **Title:** Charging authentication failure
- **Preconditions:** Vehicle in Park, DC charger or authenticated AC EVSE connected, Plug and Charge or contract-based authentication required.
- **Trigger:** SECC reports authentication failure, certificate is invalid or expired, or backend authorization is missing.
- **Expected Behavior:** Energy transfer is not started (or existing transfer is stopped), OBC/charger receives stop request, contactors are opened, cluster/charging status shows authentication failure without exposing credentials, event/DTC is stored; manual alternative authentication may be offered per configuration.
- **Fault Injection:** Tampered charging parameter frame, replayed authentication response, invalid certificate chain.
- **Recovery:** A new authenticated session is required after plug re-insertion or manual authentication; failed attempts are rate-limited and logged.
- **Linked Requirements:** REQ-VCU-ENERGY-017, REQ-VCU-ENERGY-004, REQ-VCU-ENERGY-005

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Range / type (illustrative) | Producer |
|---|---|---|---|
| `stSoc` / `stSoh` | Battery state of charge / health | %, validity flag | BMS interface |
| `stDischargeLimitKw` / `stChargeLimitKw` | Computed pack power limits | kW, >= 0 | Limit computation |
| `stTorqueDischargeLimitNm` / `stTorqueChargeLimitNm` | Torque limits published to TORQUE | Nm, signed | Limit computation |
| `stRegenWindowNm` | Permitted negative torque window | Nm, <= 0 | Regen strategy |
| `stHvState` | Off, Precharge, Ready, Fault, Shutdown | Enum | HV sequencer |
| `stChargeState` | Idle, CableConnected, Precharge, Charging, Paused, Complete, Fault | Enum | Charging coordinator |
| `stContactorFeedback` | Main/precharge contactor feedback and weld flags | Bitfield | BMS interface |
| `stHvilStatus` | Discrete HVIL and BMS HVIL/isolation status | Enum + flags | HVIL monitor |
| `stRangeKm` | Estimated remaining range | km, validity | Range estimator |
| `stChargeAuthState` | Authentication state of charging session | Enum | SECC interface |

**Error detection and reaction table**

| Fault | Detection | Local reaction | Safe state / output | Recovery | DTC (illustrative class) |
|---|---|---|---|---|---|
| BMS state timeout / E2E failure | E2E receiver and age monitor | Conservative default power limits, no regen | Limited torque, warning | Valid messages for 500 ms | BMS communication fault |
| BMS SOC/temperature implausible | Range, rate-of-change and cross-signal checks | Limit charge/discharge, flag data invalid | Conservative limits | Valid plausible data for 1 s | BMS signal plausibility |
| Thermal derate stale/invalid | Age and validity check on thermal port | Conservative default derate | Limited power/charge | Valid thermal message with hysteresis | Thermal interface fault |
| HVIL open / isolation fault | Discrete loop plus BMS status comparison, debounce | Stop charging, request contactors open, publish zero limits | HV de-energised, no torque, warning | Fault healed and new start sequence | HVIL / isolation fault |
| Contactor weld | Command vs feedback comparison, debounce | Abort sequence, block HV enable | HV not enabled, warning | Service required; no auto retry | Contactor weld |
| Precharge timeout | Bus voltage vs window and timer | Abort precharge, open request | HV not enabled | Park reset after cool-down within retry limit | Precharge fault |
| EVSE / PLC / OBC timeout | Session timeout supervision | Stop charging, open contactors | Charge stopped, warning | Re-plug / new session | Charging communication fault |
| Charging over-temperature | BMS/thermal limit and charger status | Derate, pause or stop charging | No energy transfer at severe threshold | Hysteresis after cooling | Charging over-temperature |
| Charging authentication failure | SECC authentication state | Refuse start or stop session | No energy transfer, warning | New authenticated session | Charging authentication fault |
| 12 V undervoltage / DC-DC fault | Voltage monitor and DC-DC status | Shed loads, stop charge, controlled HV shutdown | Outputs to safe default | Restart sequence after supply recovery | Undervoltage / DC-DC fault |
| Configuration integrity failure | Startup checksum/signature | Block charging and HV enable, warning | HV off, charging disabled | Authenticated re-flash/repair | Configuration fault |
| Crash signal | Crash input / network event | Stop charging, open contactors, zero limits | HV de-energised, no torque | Service reset | Crash event |

## 8. Scheduling and Resource Notes

All periods and budgets are **illustrative engineering assumptions**.

| Task | Period | Priority | WCET budget (illustrative) | Core / partition | ASIL |
|---|---|---|---|---|---|
| `En_HvSafety` | 10 ms | Highest | 2 ms | Lockstep core 0 / safety partition | D |
| `En_Limits` | 10 ms | High | 3 ms | Core 2 / ASIL C partition | C |
| `En_Charging` | 50 ms | Medium-high | 4 ms | Core 2 | B |
| `En_State` | 100 ms | Medium | 2 ms | Core 2 | QM/B |
| `En_Range` | 1 s | Low | 3 ms | Core 3 | QM |
| `En_Diag` | 20 ms / event | Medium | 2 ms | Core 3 | QM |

- **Memory:** BMS/SECC signal buffers, range model history (rolling window) and charge session log in NvM; no dynamic allocation; state data in a consistency-protected partition.
- **Timing:** HV safety reaction within the HV FTTI budget (illustrative 50 ms) coordinated with the torque safe state; charging supervisor cycle 50 ms; range update 1 s.
- **Cross-core communication:** power limits and HV state to SWC-VCU-TORQUE and SWC-VCU-GEAR through Ioc with data age checks; safety-critical HV outputs driven by the safety partition.
- **Persistence:** SOC at shutdown, trip energy, charge session summary and DTC snapshots stored in NvM with write-cycle protection.

## 9. Verification

| Level | Method | Coverage / acceptance (illustrative) |
|---|---|---|
| Unit | Requirement-based tests for limit computation, range model, precharge sequencing and HVIL logic; boundary and back-to-back tests | 100% statement and branch coverage; MC/DC for HV sequencing and limit minimum selection; MISRA analysis |
| SIL | Plant model with battery, charger and thermal models; fault injection (timeouts, stale limits, sensor jumps) | All linked scenarios pass; limit responses within targets; no limit above source limits |
| Interface / integration | BMS, OBC, SECC, charger and Thermal interface tests with E2E and timeout injection | Timeout/E2E detection within the specified windows; contactor commands and feedback handled correctly |
| HIL | Powertrain HIL with BMS, OBC/EVSE, charger and contactor models; supply fault injection; diagnostic tester (CANoe) | Charging sessions, HVIL, weld, precharge timeout, low-voltage and DTC scenarios pass; HV reaction time measured |
| Analysis | FMEA, FTA for HV hazards, DFA for HV safety partition, thermal limit review, cybersecurity threat analysis | HV hazards have mitigations; authentication and parameter integrity verified |
| Vehicle | AC and DC charging tests, HVIL/service-disconnect tests, high-SOC/cold regen tests, range validation drive | Energy, charging and range behaviour within targets; no safety violation |

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (verification work product) |
|---|---|---|---|
| REQ-PWT-CHG-001, REQ-PWT-CHG-010 (illustrative) | REQ-VCU-ENERGY-004, REQ-VCU-ENERGY-005, REQ-VCU-ENERGY-010 | SCN-VCU-ENERGY-001, SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-003 | TEST-VCU-ENERGY-001 |
| REQ-PWT-BMS-001, REQ-PWT-SAF-003 (illustrative) | REQ-VCU-ENERGY-001, REQ-VCU-ENERGY-002, REQ-VCU-ENERGY-003, REQ-VCU-ENERGY-007, REQ-VCU-ENERGY-008 | SCN-VCU-ENERGY-004, SCN-VCU-ENERGY-005, SCN-VCU-ENERGY-006 | TEST-VCU-ENERGY-004 |
| REQ-PWT-TRQ-001, REQ-PWT-TRQ-002 (illustrative) | REQ-VCU-ENERGY-002, REQ-VCU-ENERGY-003, REQ-VCU-ENERGY-009 | SCN-VCU-ENERGY-007, SCN-VCU-ENERGY-008 | TEST-VCU-ENERGY-007 |
| REQ-PWT-THM-001 (illustrative) | REQ-VCU-ENERGY-003, REQ-VCU-ENERGY-015 | SCN-VCU-ENERGY-002, SCN-VCU-ENERGY-004 | TEST-VCU-ENERGY-002 |
| REQ-PWT-IF-003 (illustrative) | REQ-VCU-ENERGY-014, REQ-VCU-ENERGY-011 | SCN-VCU-ENERGY-010, SCN-VCU-ENERGY-011 | TEST-VCU-ENERGY-010 |
| REQ-BODY-SYS-001, REQ-BODY-SYS-023 (power modes and coordinated sleep) | REQ-VCU-ENERGY-012, REQ-VCU-ENERGY-014 | SCN-BODY-SYS-001, SCN-BODY-SYS-023, SCN-VCU-ENERGY-010 | TEST-VCU-ENERGY-010 |
| REQ-BODY-SYS-020 (signal timeout and invalid values) | REQ-VCU-ENERGY-001, REQ-VCU-ENERGY-015 | SCN-BODY-SYS-020, SCN-VCU-ENERGY-008 | TEST-VCU-ENERGY-008 |
| REQ-BODY-SYS-006, REQ-BODY-SYS-007 (supply voltage and reset behaviour pattern) | REQ-VCU-ENERGY-013 | SCN-BODY-SYS-006, SCN-VCU-ENERGY-009 | TEST-VCU-ENERGY-009 |
| REQ-BODY-SYS-012, REQ-BODY-SYS-013 (UDS and DTC) | REQ-VCU-ENERGY-016 | SCN-VCU-ENERGY-012 | TEST-VCU-ENERGY-012 |
| REQ-BODY-SYS-016 (cybersecurity), ISO/SAE 21434, UNECE R155 | REQ-VCU-ENERGY-017, REQ-VCU-ENERGY-018 | SCN-VCU-ENERGY-013, SCN-VCU-ENERGY-012 | TEST-VCU-ENERGY-013 |
| ISO 6469-3:2021 (HV electrical safety) | REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-007, REQ-VCU-ENERGY-008 | SCN-VCU-ENERGY-005, SCN-VCU-ENERGY-006 | TEST-VCU-ENERGY-005 |

Upstream `REQ-PWT-*` identifiers are proposed, illustrative identifiers from the [powertrain domain README](../../../book/02-domains/powertrain/README.md) sections 6 and 7. The full cross-SWC trace and coverage summary is in [requirements-trace.md](../requirements-trace.md).

## 11. References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform overview. https://www.autosar.org/standards/classic-platform/
2. AUTOSAR CP - Explanation of Application Interfaces of the Powertrain Engine Domain, R23-11. https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf
3. AUTOSAR FO - E2E Protocol Specification, R22-11. https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
4. AUTOSAR CP - Specification of CAN Network Management, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf
5. AUTOSAR CP - Specification of Diagnostic Event Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf
6. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
7. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
8. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
9. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
10. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
11. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2. https://www.iso.org/standard/84211.html
12. ISO - ISO 11898-2:2026 CAN - Part 2: High-speed physical medium attachment sublayer. https://www.iso.org/standard/90697.html
13. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
14. UNECE R156 - Software update and software update management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system
15. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
16. E-Mobility Academy - AUTOSAR End-to-End (E2E) Protection for Safety-Relevant Signals. https://emobility.academy/ev-projects/autosar-e2e-protection
17. MDPI Batteries 11(9):341 (2025) - System-Level Compact Review of On-Board Charging Technologies for Electrified Vehicles. https://www.mdpi.com/2313-0105/11/9/341
18. MDPI Energies 18(10):2422 (2025) - Regenerative Braking Systems in Electric Vehicles: A Comprehensive Review. https://doi.org/10.3390/en18102422
19. Energy Reports 7 (2021) - A review on online state of charge and state of health estimation for lithium-ion batteries in electric vehicles. https://doi.org/10.1016/j.egyr.2021.08.113
20. Journal of Energy Storage (2023) - A comprehensive review of state of charge estimation in lithium-ion batteries used in electric vehicles. https://doi.org/10.1016/j.est.2023.108777
21. Applied Thermal Engineering (2023) - A review on thermal management of battery packs for electric vehicles. https://doi.org/10.1016/j.applthermaleng.2023.122035
22. Infineon - FuSa in a Nutshell: BMS application with AURIX TC4xx (application note). https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf
23. Infineon - AURIX TC4x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x
24. Vector - CANoe test tool. https://www.vector.com/int/en/products/products-a-z/software/canoe/
25. ISO - ISO 15118-20:2022 Road vehicles - Vehicle to grid communication interface - Part 20: 2nd generation network layer and application layer requirements. https://www.iso.org/standard/77845.html
26. Powertrain domain README (repository). ../../../book/02-domains/powertrain/README.md
