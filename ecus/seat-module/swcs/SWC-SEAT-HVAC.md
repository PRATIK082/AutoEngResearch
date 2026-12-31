# SWC-SEAT-HVAC: Seat Heating, Ventilation and Massage

**ECU:** ECU-BODY-SEAT  
**SWC ID:** SWC-SEAT-HVAC  
**Folder:** `ecus/seat-module/swcs/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](../README.md), [Software Architecture](../architecture.md), [Working Concept](../working-concept.md), [Requirements Traceability](../requirements-trace.md), [SWC-SEAT-POS](SWC-SEAT-POS.md), [SWC-SEAT-MEM](SWC-SEAT-MEM.md), [SWC-SEAT-OCC](SWC-SEAT-OCC.md), [Seat Position, Memory and Comfort Control](../../../book/02-domains/body/03-functions/seat-comfort.md), [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 1. Purpose and Responsibilities

`SWC-SEAT-HVAC` controls seat thermal comfort on ECU-BODY-SEAT: multi-level seat heating with closed-loop PWM and NTC temperature feedback, over-temperature and sensor/actuator fault protection, rate-of-rise and thermal-model plausibility monitoring, multi-level ventilation fan control, optional massage pump/valve or motor sequencing, and comfort status/DTC reporting. It implements `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-018` to `REQ-BODY-SEAT-021`, `REQ-BODY-SEAT-024` and `REQ-BODY-SEAT-025`.

**In scope**

- Arbitration/validation of heating, ventilation and massage requests from LIN HMI (`IF-SEAT-HVAC-001`) and local switches (`IF-SEAT-HVAC-002`); invalid/conflicting levels rejected.
- Cushion and backrest heater zones independently controlled via high-side (or low-side) PWM, soft-start ramp, duty/current limit, supply-voltage compensation (9-16 V), closed-loop control to calibrated target temperature per level (1-3 illustrative).
- NTC acquisition/filtering every 10 ms, conversion to temperature, open/short/out-of-range detection, over-temperature cut-off/latch with cool-down and new-request requirement, rate-of-rise runaway detection, first-order thermal model and NTC/model plausibility supervision.
- Heater current monitoring for open load, short/over-current and stuck-on output (current present while PWM commanded 0); independent hardware thermal cut-off remains as last resort.
- Ventilation fan PWM control with soft-start, stall/open-load detection; massage program sequence/timer with 20 min continuous-run auto-off (illustrative), pump/valve stall/over-current detection, NVM wear counters via platform/NvM.
- Occupancy comfort interlock from `SWC-SEAT-OCC` (`IF-SEAT-OCC-008`): vacant-seat auto-off and child-restraint heating limitation/reduction per calibration; invalid occupancy never blocks ventilation or creates an unsafe inhibit.
- Power-mode, sleep, low-voltage (< about 9 V illustrative) and LIN command-loss stop with no automatic resume without a new user request.
- Status reporting (`IF-SEAT-HVAC-006`) and DTC/snapshot reporting (`IF-SEAT-HVAC-009`); secured diagnostic comfort actuator override interlock (`IF-SEAT-HVAC-010`).

**Out of scope**

- Cabin HVAC compressor/heater core, blower and air-distribution control (climate-control / HVAC panel, BCM).
- Seat motion/lumbar actuator control (`SWC-SEAT-POS`), memory/NVM seat-record management (`SWC-SEAT-MEM`), occupant classification (`SWC-SEAT-OCC`).
- The physical independent thermal cut-off device inside the heater mat (hardware responsibility; software monitors and does not rely on it as the only protection).

**Safety relevance (illustrative).** Seat heaters can burn occupants or damage the seat if over-temperature protection fails; a stalled fan or pump can overheat, and heater short/stuck-on can over-discharge or overheat the supply. Preliminary ASIL targets from the function page/deep dive: ASIL B for heater thermal protection, NTC diagnostics and stuck-on/current protection; QM for closed-loop comfort control, ventilation, massage and diagnostic protection, pending the seat HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). Safe state is all heater/fan/pump outputs off, latched until cooled/fault healed and a new request is received. A pad-integrated bimetal thermostat/thermal fuse is an independent last-resort cut-off ([Webasto CARBONTECH manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf), accessed 2026-12-25).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-HVAC-001` | `ComfortCmd`: LIN Rx frame with heat level per zone (off/1/2/3), vent level (off/1/2/3), massage program/off, optional child-seat mode, message counter/checksum | BCM/HMI via LinIf/Com | Event or 100 ms cyclic (illustrative) | 500 ms timeout -> all comfort outputs off (illustrative); invalid/conflicting level rejected |
| `IF-SEAT-HVAC-002` | `ComfortSw`: local heat/vent/massage button states | Seat comfort switch panel via DIO | 10 ms scan, 30 ms debounce (illustrative) | Optional; stuck input > 10 s ignored until release (illustrative) |
| `IF-SEAT-HVAC-003` | `NtcAdc`: per-zone NTC divider ADC raw counts | NTC sensors in heater mats via ADC | 10 ms sample, 100 ms control update (illustrative) | Converted to temperature using calibrated curve; open/short windows; example curve about 10 kOhm at 20 degC, 3 kOhm at 50 degC ([Honda DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf), accessed 2026-12-25) |
| `IF-SEAT-HVAC-004` | `HeaterSense`: heater current feedback and driver fault/current-limit flags | High-side/low-side heater driver via ADC/DIO | 10-100 ms | Used for open-load/over-current/stuck-on detection; hardware limit independent of SWC |
| `IF-SEAT-HVAC-005` | `FanSense`: fan current and tach/status feedback | Fan driver via ADC/DIO | 100 ms | Stall/open-load detection |
| `IF-SEAT-HVAC-007` | `MassageSense`: pump/valve current feedback | Pump/valve driver via ADC | 100 ms | Stall/over-current/open-load detection |
| `IF-SEAT-HVAC-008` | `SupplyMode`: filtered KL30 voltage, ignition/ACC state, low-voltage flag, power mode | SBC/ADC and BCM via RTE/Com | 10-100 ms | Low-voltage stop below about 9 V, recover above 9.5 V (illustrative); no auto-resume |
| `IF-SEAT-OCC-008` | `OccupancyComfortStatus`: occupant class, vacant/child-restraint/pet/adult/unknown, validity/health | SWC-SEAT-OCC over RTE | 100 ms or on change (illustrative) | Invalid/missing data -> conservative default: no OCC-dependent inhibit; controls remain active only when requested |
| `IF-SEAT-HVAC-010` | `DiagComfortReq`: UDS 0x2F/0x31 request with session/security/stationary flags | Dcm over RTE | Event | Secured, time-limited 5 s (illustrative); thermal limits/cut-off stay active |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-HVAC-004` | `HeaterPwm`: per-zone PWM duty 0-100 %, enable | Heater high-side/low-side drivers via Pwm/Dio | 100 ms control update; PWM 10 Hz-1 kHz (illustrative) | Safe default: duty 0, enable off; soft-start ramp 2 s (illustrative) |
| `IF-SEAT-HVAC-005` | `FanPwm`: per-fan PWM duty/enable | Ventilation fan drivers via Pwm/Dio | 100 ms update; PWM 20-25 kHz (illustrative) | Safe default off; soft-start ramp |
| `IF-SEAT-HVAC-007` | `MassageDrive`: pump PWM/enable and valve outputs | Pump/valve driver via Pwm/Dio | 100 ms sequence tick | Safe default off; sequence stops cleanly on cancel/fault |
| `IF-SEAT-HVAC-006` | `ComfortStatus`: LIN Tx frame with active levels, zone temperatures, derating/cut-off/fault flags, message counter | BCM via Com/LinIf | 100 ms or on change (illustrative) | Indeterminate/off reported before first valid NTC reading |
| `IF-SEAT-HVAC-009` | `ComfortDtcEvent`: DTC IDs `B1B20`-`B1B27` plus snapshot data | Dem over RTE | Event | Snapshot: NTC ADC/temp, heater duty/current, fan/pump current, supply voltage, board temp, occupancy state |
| Hardwired safe-off | Driver enable lines de-asserted / PWM 0 | Heater/fan/pump drivers via Dio/Pwm | On fault, sleep, reset, supply fault, session drop | Hardware pull-downs keep outputs off if MCU hangs |

## 3. Internal Behaviour and State Machine

### Heating Thermal Control Loop

```mermaid
flowchart LR
    REQ["Heat level request<br/>IF-SEAT-HVAC-001 or 002"] --> ARB["Request arbitration and level map"]
    OCC["Occupancy comfort status<br/>IF-SEAT-OCC-008"] --> ARB
    ARB --> TGT["Target temperature per zone"]
    NTC["NTC ADC samples<br/>IF-SEAT-HVAC-003"] --> FILT["Filter and convert to temperature"]
    FILT --> ERR["Error equals target minus measured"]
    TGT --> ERR
    ERR --> CTRL["Duty controller and limits<br/>soft-start, voltage compensation, I2t"]
    MODEL["Thermal model and rate-of-rise estimate"] --> LIM["Plausibility and protection supervisor"]
    FILT --> LIM
    CURR["Heater current sense<br/>IF-SEAT-HVAC-004"] --> LIM
    LIM -->|"derate or cut off or latch"| CTRL
    CTRL --> PWM["High-side PWM drive<br/>IF-SEAT-HVAC-004"]
    PWM --> MAT["Heater mat zone"]
    MAT --> NTC
    MAT --> CURR
    LIM --> DTC["DTC and status events<br/>IF-SEAT-HVAC-009"]
    PWM --> STATUS["ComfortStatus frame<br/>IF-SEAT-HVAC-006"]
    FILT --> STATUS
```

**Thermal model (engineering assumption, illustrative).** A first-order discrete estimate is maintained per zone:
`T_model(k+1) = T_model(k) + dt * (K_heat * P_elec * u(k) - (T_model(k) - T_cabin) / tau_cool)`.
`P_elec` is derived from filtered supply voltage and duty, `K_heat` and `tau_cool` are calibrated per seat variant, and `T_cabin` uses board/ambient estimate if available. The model is used for NTC-lag compensation, plausibility comparison with the measured NTC (`B1B24-29`), and post-cut-off cool-down estimation. It is not the primary safety limiter; measured NTC absolute temperature, rate-of-rise checks, current checks and the independent mat thermostat/thermal fuse remain authoritative.

### Comfort Controller State Machine

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Heating: valid heat request and interlocks clear
    Heating --> Derating: NTC near limit or rise rate high
    Derating --> Heating: temperature within band
    Heating --> ThermalLatched: cut-off exceeded or NTC fault
    Derating --> ThermalLatched: cut-off exceeded or fault
    Heating --> Off: request off or power mode or auto-off
    Heating --> FaultLatched: heater open or overcurrent or stuck-on
    Derating --> FaultLatched: heater open or overcurrent or stuck-on
    ThermalLatched --> Off: cooled and valid signal and new request
    Off --> Ventilating: valid vent request
    Ventilating --> Off: request off or auto-off
    Ventilating --> FaultLatched: fan stall or open load
    Off --> Massaging: valid massage request
    Massaging --> Off: program complete or 20 min auto-off
    Massaging --> FaultLatched: pump stall or overcurrent
    FaultLatched --> Off: fault healed and new request
```

The diagram shows the protection-dominant state per seat/zone; ventilation and massage are independent sub-functions with their own timers. In this baseline only one comfort mode is active at a time per seat (configurable; where a variant permits heating and ventilation together, the heater thermal state and ventilation state are evaluated independently and both outputs can be active within the current budget) (engineering assumption).

**Behavioural rules**

1. **Request arbitration:** valid LIN `ComfortCmd` or local button request selects heat, ventilation or massage level/program; debounce/timeout filters chatter and stale frames; invalid/out-of-range/conflicting requests are rejected. On LIN timeout (500 ms illustrative), sleep, ignition OFF, supply out of range or diagnostic fault, all comfort outputs are off and no automatic resume occurs on wake.
2. **Closed-loop heating:** target temperature per level (illustrative set-point examples around 40 degC cushion / 42 degC backrest from a patent example, [WO2021126576A1](https://patents.google.com/patent/WO2021126576A1/en), accessed 2026-12-25) is compared with filtered NTC temperature; the duty controller updates PWM (10 Hz-1 kHz illustrative, per vendor guidance in the deep dive) with soft-start ramp 2 s (illustrative), duty cap, voltage compensation across 9-16 V and thermal `I^2t`-like limiting. Default levels 1-3 map to calibrated targets (not hard-coded production values).
3. **NTC diagnostics:** each zone ADC is sampled every 10 ms (illustrative), filtered and checked for open/short against calibrated thresholds (service examples: < 0.6 V or > 5 V for more than 1 s, [Saab WIS](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory), accessed 2026-12-25). On fault the affected heater is switched off within 1 s (illustrative), latched, and DTC stored; recovery requires valid signal for 3 s and an ignition cycle (service-example style, illustrative).
4. **Over-temperature and rate-of-rise:** when NTC approaches the level limit, duty is reduced (`Derating`). If temperature exceeds the calibrated absolute cut-off (function page illustrative 65 degC; vendor pad thermostat example 70 degC), or the rise-rate criterion triggers (service example: >= 2 degC rise over four consecutive checks between 45 and 70 degC, [Nissan QX70 manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf), accessed 2026-12-25), the heater is cut off within 1 s and latched (`ThermalLatched`) until cooled below hysteresis, valid NTC reading and a new explicit request; DTC stored.
5. **Current and stuck-on checks:** heater current is monitored whenever PWM is enabled; open load (current below threshold for 500 ms illustrative) and over-current/short (above limit or driver fault for 100 ms illustrative) switch the zone off and latch (`FaultLatched`). If PWM is commanded 0 but current remains above threshold for 500 ms, the SWC sets `B1B27-11`, keeps enables off and requests hardware supply cutoff via SBC/platform (illustrative); independent thermostat/fuse remains the final barrier.
6. **Ventilation:** per-level PWM duty with soft start; fan current/tach monitored; stall (no tach/current high) or open load for 500 ms (illustrative) switches that fan off, sets DTC and latches until fault healed and a new request.
7. **Massage:** executes a configured timed sequence of pump/valve or motor states with pause phases; enforces maximum continuous run 20 min (illustrative; `REQ-BODY-SEAT-021`), cancels cleanly on request off/sleep/fault, detects pump/valve stall/over-current/open load, and increments cumulative usage/wear counters via NVM. Valves/pump are left in a defined safe state on stop.
8. **Occupancy comfort interlock:** if OCC reports a valid vacant seat for longer than the configured auto-off time (e.g., 10 min illustrative) heating/ventilation/massage switch off; if child restraint is detected, heating level/duty is limited or inhibited per OEM calibration (illustrative); if OCC data is invalid/missing, no OCC-dependent inhibit is applied (no unsafe lock-out of ventilation) and comfort follows request/timeout rules.
9. **Diagnostic override:** `IF-SEAT-HVAC-010` accepted only in extended session with valid SecurityAccess 0x27/0x29 and stationary vehicle; time-limited 5 s (illustrative); all thermal/current protections remain active; session drop immediately forces outputs off.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    actor DRV as Driver
    participant HMI as BCM or HMI LIN master
    participant HVAC as SWC-SEAT-HVAC
    participant NTC as Heater NTC and ADC
    participant HDRV as Heater PWM driver and mat
    participant OCC as SWC-SEAT-OCC
    participant DEM as Dem

    DRV->>HMI: Select seat heating level 2
    HMI->>HVAC: ComfortCmd heat level 2 over LIN (IF-SEAT-HVAC-001)
    OCC-->>HVAC: OccupancyComfortStatus valid adult
    HVAC->>HVAC: Validate request and map target temperature
    loop Every 100 ms while heating active
        HVAC->>NTC: Sample cushion and backrest NTC
        NTC-->>HVAC: ADC counts converted to temperature
        HVAC->>HVAC: Compute error, duty limit and thermal model
        HVAC->>HDRV: Heater PWM duty and enable
        HDRV-->>HVAC: Heater current feedback
    end
    HVAC->>HMI: ComfortStatus levels and zone temperatures

    alt NTC near limit
        HVAC->>HVAC: Derate duty and continue closed-loop control
    else Over-temperature or NTC or current fault
        HVAC->>HDRV: Heater PWM off within 1 s and latch
        HVAC->>DEM: DTC B1B24 or B1B22 or B1B21 or B1B20
        HVAC->>HMI: ComfortStatus cut-off fault
    else LIN timeout or sleep or low voltage
        HVAC->>HDRV: All comfort outputs off, no auto resume
        HVAC->>HMI: Final status if bus available
    end
```

## 5. Use Cases

| Use Case | Name | Trigger | Postcondition |
|---|---|---|---|
| `UC-SEAT-HVAC-001` | Select seat heating level | Driver selects heat level off/1/2/3 via local switch or HMI | Heater zones regulated to calibrated target or off, with thermal protection active and status reported |
| `UC-SEAT-HVAC-002` | Select seat ventilation level | Driver selects ventilation off/1/2/3 | Fan speed set per level with stall monitoring and status reported |
| `UC-SEAT-HVAC-003` | Start/stop massage program | Driver selects massage program or off via HMI/local switch | Timed pump/valve/motor sequence runs with 20 min auto-off and fault protection |
| `UC-SEAT-HVAC-004` | Secured diagnostic comfort actuator test | Tester requests 0x2F/0x31 heater/fan/pump override in secured extended session, vehicle stationary | Time-limited actuation with all thermal/protection limits active, then control returned to ECU |

### UC-SEAT-HVAC-001: Select seat heating level

- **Actor(s):** Driver (primary); local switch/climate HMI, BCM, heater drivers/NTCs, SWC-SEAT-OCC (supporting).
- **Goal:** Warm the seat to the selected comfort level without overheating or unintended heating.
- **Preconditions:** ECU in RUN or permitted remote preconditioning according to config; supply 9-16 V; NTC readings valid; no active heater fault; ignition/comfort enable active.
- **Trigger:** Valid heat level 1-3 (or off) via local switch `IF-SEAT-HVAC-002` or LIN `ComfortCmd` `IF-SEAT-HVAC-001`.
- **Main Success Scenario:** 1. HVAC validates request and occupancy interlock. 2. Maps level to calibrated zone targets. 3. Ramps PWM soft-start while monitoring current and NTC. 4. Closed-loop control holds target bands, adjusts duty with supply voltage. 5. Reports active level/temperature in `ComfortStatus`. 6. On request off/auto-off/timeout, ramps down and switches outputs off.
- **Alternative Scenarios:** **A1 - Level change:** target updates immediately; PWM adjusts within limits without hard off/on cycles. **A2 - Child restraint/vacant seat:** heating level limited/inhibited or auto-off after configured vacant time per calibration. **A3 - Occupancy data invalid:** comfort request still honoured per timeout rules without OCC-dependent inhibit (assumption).
- **Fault Scenarios:** **F1 - NTC open/short:** affected zone off within 1 s, latch, DTC `B1B22`/`B1B23`. **F2 - Over-temperature/rate-of-rise:** derate then cut off and latch, DTC `B1B24-29`. **F3 - Heater short/open/stuck-on:** cut off, DTC `B1B20`/`B1B21`/`B1B27-11`, request hardware cutoff if stuck-on. **F4 - LIN timeout/sleep/low voltage:** outputs off, no auto-resume.
- **Postconditions:** Success - comfort heating delivered to request or safely off; status updated. Failure - affected heater off/latched, DTC stored, other functions unaffected within supply budget.
- **Linked requirements and scenarios:** `REQ-SEAT-HVAC-001` to `-008`, `-011` to `-014`; `SCN-SEAT-HVAC-001` to `-004`, `-008` to `-010`; body `REQ-BODY-SEAT-006`, `-007`, `-018`, `-019`; `SCN-BODY-SEAT-004`, `-013`, `-017`.
- **Notes:** Numeric temperature thresholds/set-points are calibration data; surface-temperature standard is an open question.

### UC-SEAT-HVAC-002: Select seat ventilation level

- **Actor(s):** Driver (primary); local switch/HMI/BCM, fan drivers (supporting).
- **Goal:** Provide the requested ventilation fan level quietly without sustaining a stalled fan.
- **Preconditions:** ECU in RUN or permitted mode, supply in range, no active fan fault, request valid.
- **Trigger:** Local ventilation switch or LIN `ComfortCmd` vent level 1-3 (or off).
- **Main Success Scenario:** 1. HVAC validates request and maps level to fan PWM. 2. Soft-start ramp enables fan. 3. Fan feedback monitored for stall/open load. 4. Status reports active vent level. 5. On off/auto-off/timeout, fan stops cleanly.
- **Alternative Scenarios:** **A1 - Level change:** fan duty updates smoothly within ramp limits. **A2 - Vacant auto-off:** fan switches off after configured vacant time (illustrative). **A3 - Heating and ventilation combined variant:** both may run if configured and within current budget, with independent protection states.
- **Fault Scenarios:** **F1 - Fan stall/blocked:** fan off within 500 ms (illustrative), DTC `B1B25-97`, latch. **F2 - Fan open load:** fan off, DTC `B1B25-13`. **F3 - LIN timeout/sleep/low voltage:** all fans off, no auto-resume.
- **Postconditions:** Success - ventilation at requested level or off; failure - affected fan off/latched with DTC, other comfort functions unaffected.
- **Linked requirements and scenarios:** `REQ-SEAT-HVAC-001`, `-009`, `-011`, `-012`, `-013`; `SCN-SEAT-HVAC-005`, `-007`, `-009`; body `REQ-BODY-SEAT-008`, `-020`.
- **Notes:** Fan PWM carrier 20-25 kHz (illustrative) to stay above audible range; actual acoustic tuning is an OEM calibration.

### UC-SEAT-HVAC-003: Start/stop massage program

- **Actor(s):** Driver (primary); HMI/local switch, pump/valve or motor drivers, NVM counters (supporting).
- **Goal:** Run the selected massage sequence for a bounded time with overload protection and clean stop.
- **Preconditions:** ECU in RUN, supply in range, pump/valves available and no active massage fault, request valid.
- **Trigger:** Valid massage program selection or off/cancel request via local switch or LIN `ComfortCmd`.
- **Main Success Scenario:** 1. HVAC validates program and interlocks. 2. Executes timed pump/valve/motor sequence with pauses. 3. Monitors pump current, detects stall/open load. 4. Runs until program end, 20 min auto-off (illustrative) or driver cancel. 5. Stops pump and parks valves in safe state; increments usage counter; reports status.
- **Alternative Scenarios:** **A1 - Program change:** current step completes/stops cleanly, new program starts from first step. **A2 - Auto-off:** after 20 min continuous run, program stops and requires a new explicit request.
- **Fault Scenarios:** **F1 - Pump/valve stall or over-current:** pump/valves off, program cancelled, DTC `B1B26-97`. **F2 - Open load:** DTC `B1B26-13`, program cancelled. **F3 - Sleep/LIN timeout/low voltage:** outputs off, no resume.
- **Postconditions:** Success - program complete or cleanly stopped, valves/pump safe, counter updated. Failure - program cancelled, fault latched until healed and new request.
- **Linked requirements and scenarios:** `REQ-SEAT-HVAC-001`, `-010`, `-012`, `-013`; `SCN-SEAT-HVAC-006`, `-007`; body `REQ-BODY-SEAT-008`, `-021`; `SCN-BODY-SEAT-014`.
- **Notes:** Wear counters help field diagnostics; pneumatic leak detection by pump timeout is an assumption/open item.

### UC-SEAT-HVAC-004: Secured diagnostic comfort actuator test

- **Actor(s):** Service technician/tester (primary); Dcm, BCM/gateway (supporting).
- **Goal:** Exercise heater, fan or massage actuator for service with security/stationary controls and all safety protections.
- **Preconditions:** Extended diagnostic session, SecurityAccess 0x27 or Authentication 0x29 passed, vehicle stationary in Park, supply 9-16 V, no unrecoverable fault on the target load.
- **Trigger:** Valid UDS 0x2F InputOutputControlByIdentifier or 0x31 RoutineControl request on `IF-SEAT-HVAC-010`.
- **Main Success Scenario:** 1. HVAC validates session/security/stationary. 2. Accepts time-limited (5 s illustrative) override or routine. 3. Actuator runs with thermal/current/occupancy protections active. 4. On timeout, release or tester off, output returns to off/ECU control.
- **Alternative Scenarios:** **A1 - Routine self-test:** 0x31 runs heater/NTC/fan/pump self-test and returns result. **A2 - Rejected:** default session, no security, vehicle moving or invalid context -> negative response, outputs unchanged, attempt logged.
- **Fault Scenarios:** **F1 - Session/timeout:** outputs off immediately, control returned. **F2 - Over-temperature/current fault during test:** normal derate/cut-off/latch and DTC reaction; test aborted.
- **Postconditions:** Success - test completed, outputs off/ECU control. Failure - no actuation or safe stop, negative response/log/DTC as applicable.
- **Linked requirements and scenarios:** `REQ-SEAT-HVAC-004` to `-008`, `-014`; `SCN-SEAT-HVAC-010`; body `REQ-BODY-SEAT-025`, `-019`; `SCN-BODY-SEAT-020`.
- **Notes:** Time-limited override and independent thermostat remain; diagnostics do not bypass hardware cut-off.

### Scenarios

#### SCN-SEAT-HVAC-001: Normal - heating levels closed-loop warm-up and hold

- **Preconditions:** ECU in RUN, supply 13.5 V, NTC valid at about 20 degC, seat occupied adult, no active fault.
- **Trigger:** Driver selects heat level 2 via HMI/LIN or local switch.
- **Expected Behavior:** HVAC validates request, maps level to target, ramps PWM soft-start with current within limit; NTC temperature rises toward target band and duty settles in closed loop; `ComfortStatus` reports level 2, zone temperatures and no fault within 100 ms/on change; on off request, outputs ramp down and switch off.
- **Fault Injection:** None; sub-case supply varies 9-16 V to verify duty compensation.
- **Recovery:** N/A for normal flow.
- **Linked Requirements:** `REQ-SEAT-HVAC-001`, `REQ-SEAT-HVAC-002`, `REQ-SEAT-HVAC-003`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given the seat is at ambient temperature, when level 2 heating is requested, then the heater ramps up, regulates toward the level-2 target band and reports active temperature.

#### SCN-SEAT-HVAC-002: Boundary - over-temperature cut-off, latch and cool-down

- **Preconditions:** Heating active, NTC functional, heater mat and thermostat in bench thermal fixture.
- **Trigger:** Simulated or real temperature rises above calibrated cut-off (illustrative 65 degC; vendor thermostat example 70 degC) or rise-rate criterion is met.
- **Expected Behavior:** HVAC enters `ThermalLatched`, switches the affected heater off within 1 s (illustrative), stores DTC `B1B24-29` with snapshot, and keeps heater off until NTC falls below hysteresis threshold, signal is valid and a new explicit heat request is received; no auto-restart.
- **Fault Injection:** Thermal chamber raises temperature; or raise-rate test at 45-70 degC with >= 2 degC per check over four checks (service-example style).
- **Recovery:** Cool below hysteresis; valid NTC for 3 cycles; new request restarts heating; DTC heals after good cycles.
- **Linked Requirements:** `REQ-SEAT-HVAC-004`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-006`, `REQ-SEAT-HVAC-007`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given the heater is warming the seat, when the NTC reports a temperature above the calibrated cut-off, then the heater is switched off within 1 s and remains latched off until cooled and requested again.

#### SCN-SEAT-HVAC-003: Fault - NTC open or short circuit

- **Preconditions:** Heating zone enabled, NTC signal valid initially.
- **Trigger:** Cushion or backrest NTC opens, shorts to ground or shorts to supply (ADC outside valid window for > 1 s, illustrative service thresholds < 0.6 V / > 5 V).
- **Expected Behavior:** HVAC turns the affected zone off within 1 s, latches `ThermalLatched`/`FaultLatched`, sets DTC `B1B22-11/-13` or `B1B23-11/-13` with snapshot (raw ADC, zone, duty, supply, board temp), reports fault in `ComfortStatus`; other zone may continue only if independent and valid (engineering assumption).
- **Fault Injection:** NTC open, short-to-ground, short-to-supply during active heating.
- **Recovery:** Zone remains off until valid NTC reading for 3 s and ignition cycle/new request; DTC healing per Dem; no heating with unvalidated NTC.
- **Linked Requirements:** `REQ-SEAT-HVAC-004`, `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given the seat heater is active, when its NTC signal leaves the valid range for more than 1 s, then the heater is disabled and a thermistor DTC is stored.

#### SCN-SEAT-HVAC-004: Fault - heater open load, short or stuck-on output

- **Preconditions:** Heating requested, heater driver current feedback active.
- **Trigger:** Heater circuit opens (no current for 500 ms while PWM on), short to ground (over-current/driver fault for 100 ms), or output current persists > 500 ms while PWM commanded 0 (stuck-on).
- **Expected Behavior:** On open/short HVAC removes PWM and latches the affected zone off, sets DTC `B1B20`/`B1B21-11/-13`; on stuck-on it sets `B1B27-11`, de-asserts all enables and requests hardware supply cutoff, reports fault; independent thermostat/fuse remains as final barrier.
- **Fault Injection:** Disconnect heater, short heater terminals to ground/battery, force driver output on with PWM command 0.
- **Recovery:** Open/short heals after 3 fault-free diagnostic cycles and new request; stuck-on requires service and hardware inspection; no auto-restart.
- **Linked Requirements:** `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-008`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given a heater zone is enabled, when current remains high while PWM is commanded off for 500 ms, then the SWC latches the heater off, requests hardware cutoff and stores `B1B27-11`.

#### SCN-SEAT-HVAC-005: Normal and fault - ventilation levels, fan stall and open load

- **Preconditions:** ECU in RUN, fan feedback available, supply valid.
- **Trigger:** Driver selects vent level 1-3; later sub-case fan stalls (blocked rotor) or opens.
- **Expected Behavior:** Normal: fan ramps to level duty and reports status; on stall (no tach/current high for 500 ms) or open load (current low for 500 ms), HVAC switches the affected fan off, sets DTC `B1B25-97` or `B1B25-13`, reports fault, and latches until healed and new request.
- **Fault Injection:** Block fan rotor; disconnect fan; supply drop.
- **Recovery:** Stall cleared/open repaired, 3 good cycles, new request; no auto-restart; other comfort functions unaffected.
- **Linked Requirements:** `REQ-SEAT-HVAC-001`, `REQ-SEAT-HVAC-009`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given ventilation is active, when the fan is blocked so no tach/current is detected, then the fan output is switched off within 500 ms and a fan DTC is stored.

#### SCN-SEAT-HVAC-006: Normal and fault - massage program, auto-off and pump stall

- **Preconditions:** ECU in RUN, pump/valve or motor available, supply valid, no active fault.
- **Trigger:** Driver starts massage program; separate sub-case pump stalls or runs beyond 20 min.
- **Expected Behavior:** Program executes timed sequence with pauses and pump/valve feedback; stops cleanly and parks valves/pump at program end or after 20 min continuous operation (illustrative) and requires new request; pump stall/over-current for 500 ms or open load switches outputs off, cancels program, sets DTC `B1B26-97`/`B1B26-13`, increments wear counters.
- **Fault Injection:** Block pump, disconnect valve, run program to timeout.
- **Recovery:** Fault latched until healed/3 good cycles and new request; wear counter retained.
- **Linked Requirements:** `REQ-SEAT-HVAC-001`, `REQ-SEAT-HVAC-010`, `REQ-SEAT-HVAC-012`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given a massage program is selected, when the 20 min auto-off expires or the pump stalls, then the program stops, outputs are off and status reports the reason.

#### SCN-SEAT-HVAC-007: Fault - LIN timeout, sleep, ignition off and low voltage

- **Preconditions:** Heating, ventilation or massage active; supply initially in range.
- **Trigger:** LIN `ComfortCmd` stops for > 500 ms (illustrative), body requests sleep/ignition OFF, or KL30 falls below about 9 V (illustrative).
- **Expected Behavior:** HVAC switches all comfort outputs off immediately (within one control cycle; heater/fan/pump off), reports fault/off status if bus available, rejects new actuation in sleep/low-voltage state, and does not automatically resume the previous level after wake/recovery; new explicit request required.
- **Fault Injection:** Stop LIN frames; command sleep; bench supply 12 V -> 8 V -> 12 V.
- **Recovery:** On wake/supply above 9.5 V (illustrative hysteresis), self-test/NVM validation by ECU, comfort remains off until new request; DTC `B1B41-16` heals after 3 good cycles.
- **Linked Requirements:** `REQ-SEAT-HVAC-012`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given seat heating is active, when ignition is switched OFF or LIN commands stop for 500 ms, then all comfort outputs are off and do not restart on their own.

#### SCN-SEAT-HVAC-008: Boundary - NTC stuck/implausible or rate-of-rise runaway

- **Preconditions:** Heating active, NTC reading within range but plausibility monitored against thermal model and rate-of-rise.
- **Trigger:** NTC reading freezes while duty is on, jumps implausibly, or rises faster than the calibrated rate criterion; thermal model and NTC disagree by more than 10 degC for 5 s (illustrative).
- **Expected Behavior:** HVAC derates duty when temperature approaches limit; on sustained rate-of-rise or model/NTC mismatch it cuts off affected heater within 1 s, latches, sets DTC `B1B24-29` with snapshot (NTC ADC, model temp, duty, current, supply, occupancy), and reports fault.
- **Fault Injection:** Stuck NTC value, injected rate-of-rise, model mismatch fault.
- **Recovery:** After cooling and valid signal for 3 cycles, DTC heals; new request required; model parameters remain calibrated/validated.
- **Linked Requirements:** `REQ-SEAT-HVAC-005`, `REQ-SEAT-HVAC-006`, `REQ-SEAT-HVAC-007`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given heating is active and the NTC stops responding while duty continues, when the model/NTC mismatch persists, then the heater is shut off and a plausibility DTC is stored.

#### SCN-SEAT-HVAC-009: Boundary - occupancy/child-restraint comfort interlock

- **Preconditions:** Comfort request active; SWC-SEAT-OCC provides valid occupant status; sub-cases: vacant seat, child restraint detected, occupancy invalid.
- **Trigger:** OCC reports vacant for longer than configured auto-off, reports child restraint, or reports invalid sensor/classification.
- **Expected Behavior:** Vacant: heating/ventilation/massage auto-off after configured time (illustrative 10 min); child restraint: heating limited/reduced or inhibited per calibration while status reports restriction, ventilation remains available if requested and safe; invalid occupancy: no OCC-dependent inhibit or unsafe lock-out, default timeout/request rules apply; invalid OCC data itself is flagged by OCC.
- **Fault Injection:** OCC status changes to child restraint/vacant/invalid during active heating.
- **Recovery:** Status updates on next valid OCC frame; comfort outputs follow new request/limits; no stuck prohibition when OCC invalid.
- **Linked Requirements:** `REQ-SEAT-HVAC-011`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given heating is active and a valid child restraint is detected, when OCC reports the child class, then heating is limited or inhibited per calibration while invalid OCC data never blocks ventilation.

#### SCN-SEAT-HVAC-010: Diagnostics - secured comfort actuator override and rejection

- **Preconditions:** Tester via BCM/gateway; sub-case valid extended session + SecurityAccess 0x27/0x29 + vehicle stationary; sub-case default session or no security or vehicle moving.
- **Trigger:** UDS 0x2F or 0x31 request to override heater/fan/pump or run comfort self-test (`IF-SEAT-HVAC-010`).
- **Expected Behavior:** Valid: time-limited (5 s illustrative) actuation or self-test with thermal/current/occupancy protections active; returns control/off at timeout. Invalid: negative response, no output change, rejected attempt logged; session drop during override forces outputs off immediately.
- **Fault Injection:** Wrong key, default session, moving vehicle, session timeout during actuation.
- **Recovery:** Outputs off on timeout/session drop; no state change on rejection; protections remain active for valid override.
- **Linked Requirements:** `REQ-SEAT-HVAC-008`, `REQ-SEAT-HVAC-014`, `REQ-SEAT-HVAC-013`.
- **Given/When/Then:** Given the tester lacks SecurityAccess, when it requests a heater output override, then the request is rejected and no heater output changes.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-SEAT-HVAC-001 | Comfort request arbitration and level validation | The SWC shall accept heating, ventilation and massage requests from valid LIN `ComfortCmd` or debounced local switches, reject invalid/out-of-range/conflicting levels, support off and levels 1-3 (illustrative), apply debounce/timeouts, and require a new explicit request after any stop/fault/timeout recovery. | Prevents unintended or stale actuation and gives deterministic comfort control. | QM | REQ-BODY-SEAT-006; REQ-BODY-SEAT-008; REQ-BODY-SEAT-018; REQ-BODY-SEAT-020; REQ-BODY-SEAT-021 | Test - SIL request/validation tests, HIL invalid-frame/local-switch fault injection | SCN-SEAT-HVAC-001, SCN-SEAT-HVAC-005, SCN-SEAT-HVAC-006 | Draft |
| REQ-SEAT-HVAC-002 | Closed-loop heater PWM control using NTC feedback | The SWC shall regulate each enabled heater zone by PWM high-side/low-side drive using NTC temperature feedback toward the calibrated target band for the selected level, separately for cushion and backrest zones, and shall de-energise the zone when no valid heating request is active. | Provides stable seat heating without excessive temperature overshoot or parasitic drain; implements `REQ-BODY-SEAT-018`. | QM | REQ-BODY-SEAT-006; REQ-BODY-SEAT-018; StR-BODY-SEAT-004; WO2021126576A1 ([source](https://patents.google.com/patent/WO2021126576A1/en)) | Test - bench thermal-chamber closed-loop test, SIL controller test, HIL sensor-in-loop test | SCN-SEAT-HVAC-001 | Draft |
| REQ-SEAT-HVAC-003 | Soft-start, duty limiting and supply compensation | The SWC shall ramp heater PWM on/off (2 s illustrative), cap duty per zone, compensate duty for supply voltage across 9-16 V (illustrative), and start no heater until NTC, current feedback and supply are valid. | Limits inrush/thermal stress and keeps comfort stable across battery voltage variation. | QM | REQ-BODY-SEAT-018; Assumption (ramp/compensation); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) | Test - bench voltage sweep and waveform test, SIL parameter test | SCN-SEAT-HVAC-001 | Draft |
| REQ-SEAT-HVAC-004 | NTC acquisition, filtering and open/short detection | The SWC shall sample each zone NTC every 10 ms (illustrative), convert/filter to temperature, detect open/short/out-of-range signal (service-example thresholds < 0.6 V or > 5 V for > 1 s illustrative) and switch the affected heater off within 1 s, latch it, and set DTC `B1B22-11/-13` or `B1B23-11/-13` with snapshot. | Loss of temperature feedback can lead to no heat or overheating; diagnostic detection is required for safe thermal control. | B | REQ-BODY-SEAT-007; REQ-BODY-SEAT-019; [Saab WIS B1925/B2170](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory); [Honda DTC B1C57](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) | Test - bench NTC open/short fault injection, HIL sensor-fault test, UDS DTC verification | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-008 | Draft |
| REQ-SEAT-HVAC-005 | Over-temperature cut-off, latch and cool-down | The SWC shall remove heater power within 1 s (illustrative) when any zone NTC exceeds the calibrated absolute cut-off (function page illustrative 65 degC; vendor pad thermostat example 70 degC) or an NTC/current fault is detected, latch the affected zone off until it cools below the hysteresis threshold and a new explicit heat request is received, and set a DTC. | Prevents burns, seat damage and fire; latched cut-off prevents oscillation near limits. | B | REQ-BODY-SEAT-007; REQ-BODY-SEAT-019; StR-BODY-SEAT-004; [Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) | Test - bench thermal cut-off test, HIL fault injection, SIL state/latch test | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008 | Draft |
| REQ-SEAT-HVAC-006 | Rate-of-rise runaway detection and derating | The SWC shall reduce heater duty when temperature approaches the level limit and shall trip the over-temperature cut-off/protection path when the rise-rate criterion indicates thermal runaway (service example: >= 2 degC rise over four consecutive checks between 45 and 70 degC, illustrative/calibratable). | Detects runaway or stuck-on heating before absolute limits or supports reaching them; service-manual practice. | B | REQ-BODY-SEAT-007; REQ-BODY-SEAT-019; [Nissan QX70 service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf) | Test - bench thermal ramp/runaway test, SIL algorithm test with injected rate | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-008 | Draft |
| REQ-SEAT-HVAC-007 | Thermal model and NTC plausibility supervision | The SWC shall maintain a calibrated first-order thermal model per zone using heater duty, supply voltage and NTC feedback, compare measured and modeled temperatures, and flag `B1B24-29` and shut off the affected zone when the mismatch exceeds the configured threshold/time (illustrative: > 10 degC for 5 s) or the NTC is stuck/implausible. | Detects frozen/biased NTC readings and model-breaking faults not caught by simple range checks. | B | REQ-BODY-SEAT-007; REQ-BODY-SEAT-019; Assumption (thermal model/plausibility thresholds) | Test - SIL model/plausibility tests, HIL stuck-NTC fault injection, bench thermal comparison | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-008 | Draft |
| REQ-SEAT-HVAC-008 | Heater current monitoring, open/short and stuck-on detection | The SWC shall monitor heater current and driver fault flags, detect open load (no current for 500 ms while PWM on), over-current/short (above limit or driver fault for 100 ms) and stuck-on output (current above threshold for 500 ms while PWM commanded 0); it shall switch the affected zone off, latch it, set DTC `B1B20`/`B1B21-11/-13` or `B1B27-11`, and request hardware supply cutoff for stuck-on. | Protects wiring, driver, battery and occupant from over-current or uncontrolled heating; implements `REQ-BODY-SEAT-019`. | B | REQ-BODY-SEAT-019; REQ-BODY-SEAT-007; [Chevrolet Tahoe DTC B2425/B2430](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153); [Webasto CARBONTECH](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) | Test - bench heater open/short/stuck-on fault injection, HIL current-loop test, UDS DTC test | SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-010 | Draft |
| REQ-SEAT-HVAC-009 | Ventilation fan PWM control and fault detection | The SWC shall drive each ventilation fan to the requested speed level using PWM with soft start, monitor fan current/tach feedback, detect stall/block for 500 ms and open load, switch the affected fan off, latch it, set DTC `B1B25-97` or `B1B25-13`, and require a new request after healing. | Provides quiet multi-level ventilation and prevents sustained stalled-fan overheating; implements `REQ-BODY-SEAT-020`. | QM | REQ-BODY-SEAT-008; REQ-BODY-SEAT-020; StR-BODY-SEAT-004 | Test - bench fan stall/open-load test, HIL fault injection, SIL control test | SCN-SEAT-HVAC-005 | Draft |
| REQ-SEAT-HVAC-010 | Massage program sequencing, auto-off and stall protection | The SWC shall execute the selected massage program as a timed sequence of pump/valve or motor states with pauses, stop cleanly and park outputs at program end or after 20 min (illustrative) continuous run, detect pump/valve stall/over-current or open load (500 ms illustrative) and set DTC `B1B26-97`/`B1B26-13`, and increment wear counters via NVM. | Keeps massage consistent and protects actuators from thermal overload and wear. | QM | REQ-BODY-SEAT-008; REQ-BODY-SEAT-021; StR-BODY-SEAT-004 | Test - bench endurance/timeout test, HIL stall/open-load fault injection | SCN-SEAT-HVAC-006 | Draft |
| REQ-SEAT-HVAC-011 | Occupancy/child-restraint comfort interlock | When valid `IF-SEAT-OCC-008` reports a vacant seat for longer than the configured auto-off time (10 min illustrative), the SWC shall switch heating/ventilation/massage off; when valid child-restraint is reported it shall limit/inhibit heating per calibration; when occupancy status is invalid/missing it shall not apply an OCC-dependent inhibit and shall continue with request/timeout rules. | Prevents heating an unoccupied/child-seat-only seat and avoids unsafe functional inhibit on bad occupancy data. | QM | REQ-BODY-SEAT-008; REQ-BODY-SEAT-024; Assumption (OCC comfort interlock) | Test - SIL interlock matrix, HIL OCC status injection test | SCN-SEAT-HVAC-009 | Draft |
| REQ-SEAT-HVAC-012 | Power-mode, sleep, low-voltage and LIN-loss stop | The SWC shall switch all heater, fan and pump outputs off immediately (within one control cycle) on sleep, ignition OFF, supply below about 9 V (illustrative), unrecoverable fault, diagnostic session drop, or LIN `ComfortCmd` timeout (500 ms illustrative), and shall not automatically resume the previous comfort state after wake/supply recovery without a new explicit request. | Prevents parasitic drain, low-voltage actuator stress and surprise heating/ventilation after sleep/wake. | QM | REQ-BODY-SEAT-010; REQ-BODY-SEAT-018; REQ-BODY-SYS-002; REQ-BODY-SYS-003; REQ-BODY-SYS-006; REQ-BODY-SYS-007 | Test - HIL sleep/wake/LIN timeout/low-voltage fault injection, bench current test | SCN-SEAT-HVAC-007 | Draft |
| REQ-SEAT-HVAC-013 | Comfort status reporting, DTC storage and snapshot | The SWC shall publish `ComfortStatus` with active levels, measured zone temperatures, derating/cut-off/fault flags and message counter every 100 ms or on change (illustrative), report before first valid NTC reading as indeterminate/off, and report comfort faults to Dem with enable conditions/debounce and snapshot values (zone, NTC ADC, duty, current, supply, board temp, occupancy, vehicle mode). | Gives HMI/service accurate status and diagnostic evidence; supports healing and troubleshooting. | QM | REQ-BODY-SEAT-010; REQ-BODY-SYS-012; REQ-BODY-SYS-013; deep dive diagnostics | Test - SIL status encoding, HIL status timing, UDS 0x19/0x14 DTC/snapshot test | SCN-SEAT-HVAC-001, SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-005, SCN-SEAT-HVAC-006, SCN-SEAT-HVAC-007, SCN-SEAT-HVAC-008, SCN-SEAT-HVAC-010 | Draft |
| REQ-SEAT-HVAC-014 | Secured diagnostic comfort actuator override interlock | The SWC shall accept diagnostic heater/fan/pump override or routine requests only in an extended session with valid SecurityAccess 0x27 or Authentication 0x29 and vehicle stationary, time-limit control (5 s illustrative), keep all thermal/current/occupancy protections active, de-energise outputs immediately when session/timeout ends, and reject/log unauthorized attempts. | Diagnostic actuator control is a security-sensitive service; independent protections must remain effective during override. | QM | REQ-BODY-SEAT-025; REQ-BODY-SYS-014; ISO/SAE 21434 TARA assumption | Test - HIL security/session/stationary matrix, penetration test; Inspection - access-control design | SCN-SEAT-HVAC-010 | Draft |

## 7. Internal Data and Error Handling

**Key state variables (illustrative):**

- Per zone: active heat level, target temperature, measured NTC temperature (raw/filtered), model temperature, NTC validity/fault latch, heater PWM duty, heater current, over-temperature/rate-of-rise counters, cool-down latch timer, fault state (`Heating`, `Derating`, `ThermalLatched`, `FaultLatched`), `I^2t` thermal state.
- Ventilation: active level, PWM duty, fan feedback/tach, stall/open timers, fault latch; massage: active program ID, sequence step, program elapsed timer (20 min limit), pump/valve state, current feedback, stall timer.
- Requests: active request source/level, LIN message counter/checksum state, command timeout timers, occupancy comfort status/validity, supply voltage/power mode, diagnostic override context/time-limit, DTC snapshot buffer.

**Error detection and reaction:**

| Error / condition | Detection | Reaction | DTC / recovery |
|---|---|---|---|
| Invalid/conflicting heat/vent/massage request | Range/arbitration validation | Reject request, hold/off previous safe state | No DTC; counted repeated invalid frames |
| NTC open/short/out-of-range | ADC window for > 1 s (service-example thresholds illustrative) | Heater zone off within 1 s, latch, report fault | `B1B22-11/-13`, `B1B23-11/-13`; valid 3 s + ignition cycle |
| NTC stuck/implausible/model mismatch | Rate/range/model comparison | Derate then cut off affected zone, latch | `B1B24-29`; cooled + valid signal + new request |
| Over-temperature absolute limit | NTC temperature above calibrated cut-off | Heater off within 1 s, `ThermalLatched` | `B1B24-29`; cooled below hysteresis + valid signal + new request |
| Rate-of-rise runaway | Service-example rise criterion or calibrated equivalent | Derate/turn off heater, latch | `B1B24-29`; cool-down + new request |
| Heater open load | Current below threshold for 500 ms while PWM on | Zone off, `FaultLatched` | `B1B20/21-13`; 3 good cycles + new request |
| Heater short/over-current | Current above limit or driver fault for 100 ms | Hardware + software off within 100 ms, latch | `B1B20/21-11`; 3 good cycles + new request |
| Heater stuck-on (output current with PWM 0) | Current above threshold for 500 ms while commanded off | Enables off, request hardware supply cutoff, latch | `B1B27-11`; service/hardware inspection required |
| Fan stall or open load | No tach/current high or current low for 500 ms | Fan off, latch | `B1B25-97` / `B1B25-13`; 3 good cycles + new request |
| Massage pump/valve stall or open load | Current above/below threshold for 500 ms | Pump/valves off, program cancelled, latch | `B1B26-97` / `B1B26-13`; 3 good cycles + new request |
| LIN timeout / supply low / power-mode sleep | 500 ms timeout, supply < ~9 V, mode signal | All comfort outputs off immediately, no auto-resume | `B1B41-16` if supply fault; new request needed |
| Diagnostic override rejected/session drop | Session/security/stationary check, timeout | Reject/no change; if active, outputs off immediately | Attempt logged; no DTC unless repeated/security policy requires |
| Occupancy invalid/missing | OCC status validity flag/timeout | Ignore OCC-dependent inhibit, retain safe timeout/request behaviour | OCC reports its own DTC; no false comfort inhibit |

## 8. Scheduling and Resource Notes

- **NTC sampling:** ADC 10 ms periodic; filtering/conversion in 20 ms comfort task; 100 ms control update for heater PWM (illustrative).
- **Comfort/thermal task:** 20 ms high-medium priority, <= 1 ms WCET (illustrative); 100 ms thermal-model/plausibility update <= 0.5 ms; all cut-off checks non-blocking and bounded.
- **Fan/massage sequencing:** 100 ms tick within comfort task or separate low-medium task; response to fault/cancel within one tick.
- **Status task:** 100 ms or on change; encodes `IF-SEAT-HVAC-006`; DTC snapshot copied atomically.
- **Stack/memory:** static data only; filter buffers, state variables and snapshot buffers in static RAM; no dynamic allocation; reentrancy guarded between command callback and control task.
- **Safety timing:** NTC/current fault detection to heater off within 1 s (illustrative); hardware driver current limit/thermal shutdown acts faster independently. Watchdog checkpoint in comfort task; missed checkpoint resets to outputs-off state.
- **Calibration:** target temperatures, PWM limits, NTC curve, model coefficients and timeouts stored in NVM calibration block and secured diagnostic write.

## 9. Verification

- **Unit/SIL tests:** request arbitration, ramp limits, NTC conversion/filtering, closed-loop controller, state machine, latch/cool-down logic, thermal model/plausibility, fan/massage sequencing/timers, occupancy interlock matrix, status encoding.
- **Bench thermal tests:** controlled heater mat/NTC setup in thermal chamber; warm-up/hold accuracy, over-temperature cut-off, rate-of-rise runaway, NTC open/short/stuck, supply voltage sweep, heater open/short/stuck-on (with safe fixture), fan stall/open, pump stall/open, auto-off timers.
- **HIL tests:** BCM/LIN `ComfortCmd` timeout/checksum/counter injection, sleep/wake/ignition OFF, low-voltage profile, OCC status injection, diagnostic override security/session/stationary matrix, DTC 0x19/0x14/snapshot/healing.
- **Coverage:** structural coverage targets per [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) to be agreed in the safety plan; ASIL B thermal-protection units target decision/MC/DC coverage as required (illustrative). All linked requirements/scenarios traced in Section 10 and [requirements-trace.md](../requirements-trace.md).

## 10. Traceability

| Upstream body requirement | This SWC requirement | SWC scenario | Body scenario | Test / verification |
|---|---|---|---|---|
| REQ-BODY-SEAT-006 | REQ-SEAT-HVAC-001, -002, -003 | SCN-SEAT-HVAC-001 | SCN-BODY-SEAT-001, -013 | SIL control test; bench thermal closed-loop test |
| REQ-BODY-SEAT-007 | REQ-SEAT-HVAC-004 to -008 | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008 | SCN-BODY-SEAT-004, -013, -017 | Bench thermal/fault injection; HIL NTC/current faults |
| REQ-BODY-SEAT-008 | REQ-SEAT-HVAC-009, -010, -011 | SCN-SEAT-HVAC-005, SCN-SEAT-HVAC-006, SCN-SEAT-HVAC-009 | SCN-BODY-SEAT-014 | Bench fan/pump tests; SIL interlock tests |
| REQ-BODY-SEAT-010 | REQ-SEAT-HVAC-012, -013, -014 | SCN-SEAT-HVAC-007, SCN-SEAT-HVAC-010 | SCN-BODY-SEAT-005, -020 | HIL timeout/sleep security tests; UDS DTC test |
| REQ-BODY-SEAT-018 | REQ-SEAT-HVAC-002, -003, -012 | SCN-SEAT-HVAC-001, SCN-SEAT-HVAC-007 | SCN-BODY-SEAT-013, -018 | Bench thermal/voltage test; HIL sleep test |
| REQ-BODY-SEAT-019 | REQ-SEAT-HVAC-004 to -008 | SCN-SEAT-HVAC-002, SCN-SEAT-HVAC-003, SCN-SEAT-HVAC-004, SCN-SEAT-HVAC-008 | SCN-BODY-SEAT-004, -013, -017 | Bench cut-off/current fault test; HIL fault injection |
| REQ-BODY-SEAT-020 | REQ-SEAT-HVAC-009 | SCN-SEAT-HVAC-005 | SCN-BODY-SEAT-014 | Bench fan stall/open test |
| REQ-BODY-SEAT-021 | REQ-SEAT-HVAC-010 | SCN-SEAT-HVAC-006 | SCN-BODY-SEAT-014 | Bench endurance/timeout test |
| REQ-BODY-SEAT-024 | REQ-SEAT-HVAC-011 | SCN-SEAT-HVAC-009 | SCN-BODY-SEAT-020 | SIL/HIL occupancy interlock injection |
| REQ-BODY-SEAT-025 | REQ-SEAT-HVAC-014 | SCN-SEAT-HVAC-010 | SCN-BODY-SEAT-020 | HIL security/session test; penetration test |
| REQ-BODY-SYS-002, -003, -006, -007, -012, -013, -014 | REQ-SEAT-HVAC-012, -013, -014 | SCN-SEAT-HVAC-007, SCN-SEAT-HVAC-010 | SCN-BODY-SYS-002, -003, -006, -007, -012, -013, -014 | HIL power/LIN/diag tests; UDS conformance |

## 11. References

1. [ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
3. [ISO 21448:2022, Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
4. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
5. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
6. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
7. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
8. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
9. [LIN-CIA specifications](https://www.lin-cia.org/specifications/) - accessed 2026-12-25.
10. [Webasto CARBONTECH seat heater installation manual](http://www.techwebasto.com/old/accessories_main/seat_accessories/g_carbontech_install_manual.pdf) - accessed 2026-12-25.
11. [Honda Insight DTC B1C57 passenger heater thermistor circuit open](http://downloads.laboratoryb.org/insight/gen3/Troubleshooting/DTC%20Troubleshooting_%20B1C57%205099.pdf) - accessed 2026-12-25.
12. [Saab 9-5 WIS DTC B1925/B2170 heater temperature sensor](https://saabwisonline.com/9-5-9650/2011/8-body/seats/fault-diagnosis-diagnostic-trouble-codes/dtc-b1925-or-b2170-with-memory) - accessed 2026-12-25.
13. [Chevrolet Tahoe DTC B2425/B2430 seat heater circuit](https://gm.saturn.team/Chevrolet/Tahoe___2WD/2005/50/30/4316/63153) - accessed 2026-12-25.
14. [Nissan QX70 service manual](https://www.jdmfsm.info/Auto/Japan/Nissan/S50%20J50%20Infiniti%20FX35%20FX45%20EX35/2015%20QX70/se.pdf) - accessed 2026-12-25.
15. [WO2021126576A1 automatic seat thermal comfort control](https://patents.google.com/patent/WO2021126576A1/en) - accessed 2026-12-25.
16. [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
17. [Seat Position, Memory and Comfort Control function page](../../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25.
18. [Body Requirements Catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
