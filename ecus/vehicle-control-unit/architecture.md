# ECU-PTW-VCU Software and Hardware Architecture

**ECU:** ECU-PTW-VCU (Vehicle Control Unit)  
**Companion pages:** [README.md](README.md) - role, variants, safety/security overview; [working-concept.md](working-concept.md) - power budget, pin allocation, modes, diagnostics, degradation; [requirements-trace.md](requirements-trace.md) - traceability matrix.  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Architecture Overview

ECU-PTW-VCU is a Classic AUTOSAR ECU built on a multicore lockstep-capable automotive microcontroller with a hardware security module (HSM) and an external system basis chip (SBC) providing watchdog and voltage supervision. The baseline platform is an Infineon AURIX TC3x class device (for example TC39x) with ASIL-D-capable lockstep cores ([Infineon AURIX TC3x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx); [Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx), accessed 2026-12-25); the TC4x family is the forward-looking option for integrated HSM/accelerator needs ([Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x), accessed 2026-12-25). Part selection, memory sizes and core allocation are illustrative engineering assumptions.

The application is split into four software components (SWCs) linked to the [ECU README](README.md):

- [SWC-VCU-TORQUE](swcs/SWC-VCU-TORQUE.md) - torque arbitration, envelope limiting, E2E torque command, dual-path torque monitoring and safe-state torque cut (ASIL D baseline, illustrative).
- [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md) - BMS state handling, discharge/charge/regen limits, HV precharge and contactor sequencing, AC/DC charging coordination, range estimation and 12 V DC-DC coordination.
- [SWC-VCU-GEAR](swcs/SWC-VCU-GEAR.md) - gear selection (P/R/N/D), shift-by-wire plausibility, brake/accelerator and speed interlocks, park lock actuator control and gear safe state.
- [SWC-VCU-THERMAL](swcs/SWC-VCU-THERMAL.md) - battery, e-drive and cabin thermal coordination, pump/valve/fan/compressor/PTC control, thermal derating requests and thermal-event handling.

A small safety partition runs the independent monitors, watchdog supervision and the safety output stage. A Complex Device Driver (CDD) owns the direct hardware paths that standard AUTOSAR drivers do not cover: the independent torque-path enable line to the MCU/inverter, the park lock H-bridge, and the pump/valve/fan safety PWM outputs. The Classic AUTOSAR platform is appropriate here because torque, HV and gear functions require deterministic cyclic execution, E2E-protected signal communication and ISO 26262-qualified software development ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25).

```mermaid
flowchart TD
    subgraph SAFE["Safety partition - lockstep core 0"]
        MON["Torque and gear plausibility monitors"]
        HVSEQF["HV and park lock safety sequencer"]
        WDG["WdgM and Level 3 Q and A"]
    end
    subgraph APP["Application partition - cores 1 to 4"]
        TQ["SWC-VCU-TORQUE"]
        EN["SWC-VCU-ENERGY"]
        GE["SWC-VCU-GEAR"]
        TH["SWC-VCU-THERMAL"]
    end
    subgraph BSW["AUTOSAR Classic BSW"]
        RTE["RTE and Ioc"]
        COM["Com, CanIf, CanTp, CanSM, EthIf, DoIP"]
        E2E["E2E protection library"]
        DIAG["Dcm, Dem, FiM, NvM"]
        OS["AUTOSAR OS with memory and timing protection"]
    end
    subgraph HW["MCU hardware and drivers"]
        CDD["CDD actuator drivers and safety output stage"]
        HSM["HSM secure boot and crypto"]
        SBC["SBC watchdog and voltage monitor"]
    end
    TQ --> RTE
    EN --> RTE
    GE --> RTE
    TH --> RTE
    RTE --> COM
    COM --> E2E
    RTE --> DIAG
    TQ --> MON
    GE --> MON
    MON --> CDD
    HVSEQF --> CDD
    WDG --> SBC
    HSM --> COM
    OS --> RTE
```

## 2. VCU Block Diagram with Sensor and Actuator Interfaces

```mermaid
flowchart LR
    subgraph IN["Inputs - sensors and switches"]
        PED["Accelerator pedal dual channel"]
        BRK["Brake switch and brake pressure"]
        SEL["Shift-by-wire selector"]
        HVIL["HVIL loop and crash input"]
        TSENS["Coolant, refrigerant, ambient sensors"]
        CABIN["HVAC panel and cabin sensors"]
    end
    subgraph VCU["ECU-PTW-VCU"]
        TQ["SWC-VCU-TORQUE"]
        EN["SWC-VCU-ENERGY"]
        GE["SWC-VCU-GEAR"]
        TH["SWC-VCU-THERMAL"]
        SAFE["Independent torque monitor and safety enable"]
    end
    subgraph NET["Network counterparts"]
        MCU["MCU / traction inverter"]
        BMS["BMS"]
        OBC["OBC / SECC and EVSE"]
        ESC["ESC / chassis"]
        ADAS["ADAS HPC"]
        BCM["BCM / body and HVAC"]
    end
    subgraph OUT["Actuators and HMI"]
        PL["Park lock actuator"]
        THACT["Pump, valve, fan, compressor, PTC"]
        CLU["Cluster / telltales"]
    end
    PED --> TQ
    BRK --> TQ
    BRK --> GE
    SEL --> GE
    HVIL --> EN
    TSENS --> TH
    CABIN --> TH
    ADAS -->|"E2E torque request"| TQ
    ESC -->|"E2E torque intervention"| TQ
    BMS -->|"SOC, limits, cell temperatures, HV status"| EN
    EN -->|"precharge, contactor and charge requests"| BMS
    OBC -->|"charge session, EVSE limits, status"| EN
    EN -->|"charge command and current limits"| OBC
    MCU -->|"actual torque, speed, temperatures, status"| TQ
    TQ -->|"E2E torque command"| MCU
    MCU -->|"motor and inverter temperature"| TH
    BCM <-->|"HVAC request and climate status"| TH
    TQ --> SAFE
    SAFE -->|"safe torque-off enable"| MCU
    GE -->|"park lock command"| PL
    PL -->|"position feedback"| GE
    TH -->|"actuator commands"| THACT
    THACT -->|"temperature and feedback signals"| TH
    GE -->|"gear and READY state"| CLU
    TQ -->|"warning request"| CLU
```

The CAN FD links use ISO 11898-2 physical layer and ISO 11898-1 data link layer ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-25). Safety-relevant signals (torque command, torque feedback, ADAS/ESC requests, BMS limits, gear state, HV sequence) are E2E protected per the AUTOSAR E2E specification ([AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-25); the body domain requirement `REQ-BODY-SYS-021` and scenario `SCN-BODY-SYS-021` establish the same E2E pattern for safety-related cross-domain signals. Body-side signal timeout behaviour follows the same pattern as `REQ-BODY-SYS-020`.

## 3. SWC Catalogue and Internal Interactions

| SWC | File | ASIL (illustrative) | Primary outputs | Primary inputs | Safety role |
|---|---|---|---|---|---|
| SWC-VCU-TORQUE | [SWC-VCU-TORQUE.md](swcs/SWC-VCU-TORQUE.md) | D | E2E torque command, independent safety enable, torque status/warning | Pedal, brake, drive mode, ADAS/ESC, power limits, thermal limits, gear state, MCU feedback | Functional torque chain plus independent torque monitor and safe torque cut |
| SWC-VCU-ENERGY | [SWC-VCU-ENERGY.md](swcs/SWC-VCU-ENERGY.md) | C (limits, HV), B (charging) | Power and regen limits, HV precharge/contactor requests, charge commands, energy state, range | BMS state/HV status, HVIL, EVSE/OBC, thermal limits, gear state, torque context, schedule | HV sequence, charging stop, power-limit envelope, thermal-event isolation request |
| SWC-VCU-GEAR | [SWC-VCU-GEAR.md](swcs/SWC-VCU-GEAR.md) | D | Gear and READY state, torque enable/direction, park lock command, display and fault status | Selector, brake, accelerator, speed, park lock feedback, power mode, remote request | Shift plausibility, interlock, park-lock safe state |
| SWC-VCU-THERMAL | [SWC-VCU-THERMAL.md](swcs/SWC-VCU-THERMAL.md) | C (derating, events), B (actuators) | Thermal derating limits, pump/valve/fan/compressor/PTC commands, thermal status/fault | Coolant/refrigerant/HVAC sensors, BMS/MCU temperatures, HVAC request, charging state | Thermal protection, fail-safe actuator defaults, thermal-runaway coordination |

**Internal coupling contract**

- ENERGY -> TORQUE: `PowerLimit_t` (`IF-VCU-ENERGY-013` -> `IF-VCU-TORQUE-009`), 10 ms cyclic, with validity and age; conservative limits when invalid.
- THERMAL -> TORQUE: `ThermalLimit_t` (`IF-VCU-THERMAL-012` -> `IF-VCU-TORQUE-010`), 20 ms cyclic; THERMAL -> ENERGY: `ThermalEnergyLimit_t` (`IF-VCU-THERMAL-012` -> `IF-VCU-ENERGY-009`).
- GEAR -> TORQUE: `GearState_t` (`IF-VCU-GEAR-005` -> `IF-VCU-TORQUE-011`), 10 ms cyclic; GEAR -> ENERGY: `GearEnergyState_t` (`IF-VCU-GEAR-005` -> `IF-VCU-ENERGY-010`), 10 ms cyclic.
- TORQUE -> ENERGY: `TorqueContext_t` consumed on port `IF-VCU-ENERGY-008` (from SWC-VCU-TORQUE), 10 ms cyclic.
- ENERGY -> THERMAL: `PreconditionRequest_t` (`IF-VCU-ENERGY-021` -> `IF-VCU-THERMAL-016`) and `EnergyState_t` (`IF-VCU-ENERGY-017`), event/100 ms and 50 ms cyclic respectively; THERMAL -> ENERGY: `ThermalEnergyLimit_t` on port `IF-VCU-ENERGY-009` (from `IF-VCU-THERMAL-012`), 20 ms cyclic.
- All internal safety-relevant ports carry data age, validity flags and a CRC/alive counter where they cross a memory partition boundary; internal signals crossing cores pass through Ioc with exclusive areas.

## 4. Interface Catalogue

The tables below are the authoritative IF-VCU-* catalogue. Each SWC page repeats its ports with the same identifiers.

### 4.1 SWC-VCU-TORQUE interfaces

| ID | Interface / signal | Provider -> Consumer | Transport / type | Period / timeout | Safety / protection |
|---|---|---|---|---|---|
| IF-VCU-TORQUE-001 | Accelerator pedal positions A and B (`AccelPedal_t`) | Pedal sensor/IO -> SWC-VCU-TORQUE | SENT or analog via IoHwAb | 10 ms; plausibility every cycle | ASIL D; range, open/short and cross-channel plausibility |
| IF-VCU-TORQUE-002 | Brake status and override (`BrakeStatus_t`) | Brake switch + ESC -> SWC-VCU-TORQUE | Discrete + CAN FD | 10 ms; 50 ms timeout | ASIL D; switch/pressure plausibility |
| IF-VCU-TORQUE-003 | Drive mode request (`DriveMode_t`) | Drive-mode switch/HMI -> SWC-VCU-TORQUE | CAN FD | Event + 100 ms cyclic | QM; default Normal on invalid |
| IF-VCU-TORQUE-004 | ADAS longitudinal request (`LongitudinalRequest_t`) | ADAS domain controller -> SWC-VCU-TORQUE | CAN FD or Ethernet | 20 ms; 100 ms timeout | ASIL D; AUTOSAR E2E |
| IF-VCU-TORQUE-005 | ESC/TCS torque intervention (`TorqueIntervention_t`) | ESC/chassis ECU -> SWC-VCU-TORQUE | CAN FD | 10 ms; 50 ms timeout | ASIL D; AUTOSAR E2E; reduction only |
| IF-VCU-TORQUE-006 | Vehicle and wheel speeds (`VehicleSpeed_t`) | ESC/chassis or VCU speed estimator -> SWC-VCU-TORQUE | CAN FD | 10 ms; 50 ms timeout | ASIL B/D; plausibility against wheel speeds |
| IF-VCU-TORQUE-007 | Torque command (`TorqueCommand_t`) | SWC-VCU-TORQUE -> MCU/inverter | CAN FD | 10 ms; MCU timeout supervision | ASIL D; AUTOSAR E2E CRC/counter/data ID |
| IF-VCU-TORQUE-008 | MCU status and actual torque (`McuStatus_t`) | MCU/inverter -> SWC-VCU-TORQUE | CAN FD | 10 ms; 50 ms timeout | ASIL D; AUTOSAR E2E |
| IF-VCU-TORQUE-009 | Power and regen limits (`PowerLimit_t`) | SWC-VCU-ENERGY -> SWC-VCU-TORQUE | Internal RTE/Ioc | 10 ms | ASIL C; validity and age |
| IF-VCU-TORQUE-010 | Thermal derating limit (`ThermalLimit_t`) | SWC-VCU-THERMAL -> SWC-VCU-TORQUE | Internal RTE/Ioc | 20 ms | ASIL C; validity and age |
| IF-VCU-TORQUE-011 | Gear, READY and torque enable (`GearState_t`) | SWC-VCU-GEAR -> SWC-VCU-TORQUE | Internal RTE/Ioc | 10 ms | ASIL D; internal CRC/age |
| IF-VCU-TORQUE-012 | Safety enable / safe torque-off (`SafetyEnable_t`) | SWC-VCU-TORQUE monitor -> MCU/inverter | Discrete independent safety output | Immediate (event) | ASIL D; independent of CAN torque path |
| IF-VCU-TORQUE-013 | Speed limiter setting (`SpeedLimit_t`) | HMI/config -> SWC-VCU-TORQUE | CAN FD or NvM configuration | Event + 100 ms cyclic | QM; range check |
| IF-VCU-TORQUE-014 | Brake blend / regen request (`BrakeBlendRequest_t`) | ESC/chassis ECU -> SWC-VCU-TORQUE | CAN FD | 10 ms; 50 ms timeout | ASIL C; AUTOSAR E2E |
| IF-VCU-TORQUE-015 | Torque status and warning request (`TorqueStatus_t`) | SWC-VCU-TORQUE -> Dem, cluster, BCM | Internal + CAN FD | 10 ms / event | QM status; ASIL D fault reasons |

### 4.2 SWC-VCU-ENERGY interfaces

| ID | Interface / signal | Provider -> Consumer | Transport / type | Period / timeout | Safety / protection |
|---|---|---|---|---|---|
| IF-VCU-ENERGY-001 | BMS state (`BmsState_t`) | BMS -> SWC-VCU-ENERGY | CAN FD | 20 ms; 100 ms timeout | ASIL C; AUTOSAR E2E, range and plausibility |
| IF-VCU-ENERGY-002 | BMS HV status (`BmsHvStatus_t`) | BMS -> SWC-VCU-ENERGY | CAN FD | 10 ms; 50 ms timeout | ASIL D; AUTOSAR E2E, weld feedback |
| IF-VCU-ENERGY-003 | HVIL and isolation status (`HvilStatus_t`) | BMS + discrete HVIL -> SWC-VCU-ENERGY | CAN FD + discrete loop | 10 ms | ASIL D; discrete/BMS cross-check |
| IF-VCU-ENERGY-004 | Charge session status (`ChargeSession_t`) | SECC/OBC -> SWC-VCU-ENERGY | CAN FD | 50 ms; 200 ms timeout | ASIL B; session plausibility |
| IF-VCU-ENERGY-005 | OBC status (`ObcStatus_t`) | OBC -> SWC-VCU-ENERGY | CAN FD | 50 ms | ASIL B; E2E or plausibility |
| IF-VCU-ENERGY-006 | EVSE charge parameters (`ChargeParameters_t`) | SECC -> SWC-VCU-ENERGY | CAN FD (from charging communication stack) | Event + 100 ms cyclic | ASIL B; authenticated session |
| IF-VCU-ENERGY-007 | DC-DC status (`DcDcStatus_t`) | OBC/DC-DC -> SWC-VCU-ENERGY | CAN FD | 50 ms | ASIL B; validity check |
| IF-VCU-ENERGY-008 | Torque context (`TorqueContext_t`) | SWC-VCU-TORQUE -> SWC-VCU-ENERGY | Internal RTE/Ioc | 10 ms | QM/B; age check |
| IF-VCU-ENERGY-009 | Thermal energy limits (`ThermalEnergyLimit_t`) | SWC-VCU-THERMAL -> SWC-VCU-ENERGY | Internal RTE/Ioc | 20 ms | ASIL C; validity and age |
| IF-VCU-ENERGY-010 | Gear and standstill state (`GearEnergyState_t`) | SWC-VCU-GEAR -> SWC-VCU-ENERGY | Internal RTE/Ioc | 10 ms | ASIL D/B; internal CRC/age |
| IF-VCU-ENERGY-011 | Charge schedule (`ChargeSchedule_t`) | BCM / connectivity / HMI -> SWC-VCU-ENERGY | CAN FD | Event + 1 s cyclic | QM; range check |
| IF-VCU-ENERGY-012 | Charge port status (`ChargePortStatus_t`) | BCM -> SWC-VCU-ENERGY | CAN FD | 50 ms | QM/B; validity check |
| IF-VCU-ENERGY-013 | Power and regen limits (`PowerLimit_t`) | SWC-VCU-ENERGY -> SWC-VCU-TORQUE | Internal RTE/Ioc | 10 ms | ASIL C; validity and age |
| IF-VCU-ENERGY-014 | OBC charge command (`ObcChargeCommand_t`) | SWC-VCU-ENERGY -> OBC/SECC | CAN FD | 50 ms + event | ASIL B; safe default stop |
| IF-VCU-ENERGY-015 | DC charge request (`DcChargeRequest_t`) | SWC-VCU-ENERGY -> SECC/charger | SECC/BMS interface | 50 ms | ASIL B; ramped and limited |
| IF-VCU-ENERGY-016 | HV sequence request (`HvSequence_t`) | SWC-VCU-ENERGY -> BMS | CAN FD | 10 ms + event | ASIL D; AUTOSAR E2E |
| IF-VCU-ENERGY-017 | Energy state (`EnergyState_t`) | SWC-VCU-ENERGY -> SWCs, cluster, BCM | Internal + CAN FD | 100 ms + event | ASIL B/QM; validity flags |
| IF-VCU-ENERGY-018 | Range estimate (`RangeEstimate_t`) | SWC-VCU-ENERGY -> cluster | CAN FD | 1 s | QM; validity flag |
| IF-VCU-ENERGY-019 | DC-DC command (`DcDcCommand_t`) | SWC-VCU-ENERGY -> OBC/DC-DC | CAN FD | 50 ms | ASIL B; range check |
| IF-VCU-ENERGY-020 | Charge fault (`ChargeFault_t`) | SWC-VCU-ENERGY -> Dem, cluster, BCM | Internal + CAN FD | Event + 100 ms | QM/B; warning request |
| IF-VCU-ENERGY-021 | Precondition request (`PreconditionRequest_t`) | SWC-VCU-ENERGY -> SWC-VCU-THERMAL | Internal RTE/Ioc | Event + 1 s cyclic | QM; age check |

### 4.3 SWC-VCU-GEAR interfaces

| ID | Interface / signal | Provider -> Consumer | Transport / type | Period / timeout | Safety / protection |
|---|---|---|---|---|---|
| IF-VCU-GEAR-001 | Shift selector request (`ShiftSelector_t`) | Selector -> SWC-VCU-GEAR | LIN or CAN FD | 10 ms; 100 ms timeout | ASIL D; range and code plausibility |
| IF-VCU-GEAR-002 | Brake status (`BrakeStatus_t`) | Brake switch + ESC -> SWC-VCU-GEAR | Discrete + CAN FD | 10 ms; 50 ms timeout | ASIL D; switch/pressure plausibility |
| IF-VCU-GEAR-003 | Accelerator status (`AccelStatus_t`) | Pedal/IO or SWC-VCU-TORQUE -> SWC-VCU-GEAR | Internal/IoHwAb | 10 ms | ASIL D; range check |
| IF-VCU-GEAR-004 | Vehicle speed (`VehicleSpeed_t`) | ESC/VCU speed estimator -> SWC-VCU-GEAR | CAN FD | 10 ms; 50 ms timeout | ASIL D; wheel cross-check |
| IF-VCU-GEAR-005 | Gear, READY and park state (`GearState_t`) | SWC-VCU-GEAR -> SWCs, cluster, BCM | Internal + CAN FD | 10 ms | ASIL D; AUTOSAR E2E on bus |
| IF-VCU-GEAR-006 | Park lock command (`ParkLockCommand_t`) | SWC-VCU-GEAR -> park lock actuator | PWM/H-bridge or LIN | 10 ms + event | ASIL D; hardware current limit |
| IF-VCU-GEAR-007 | Park lock feedback (`ParkLockFeedback_t`) | Park lock actuator/sensor -> SWC-VCU-GEAR | Analog/Hall or LIN | 10 ms | ASIL D; redundant position channels |
| IF-VCU-GEAR-008 | Range request to transmission (`RangeRequest_t`) | SWC-VCU-GEAR -> TCU | CAN FD | 10 ms | ASIL D/B; AUTOSAR E2E |
| IF-VCU-GEAR-009 | Gear display and telltale (`GearDisplay_t`) | SWC-VCU-GEAR -> cluster/HMI | CAN FD | 10 ms | QM; source is safety-validated |
| IF-VCU-GEAR-010 | Gear fault and limp-home status (`GearFault_t`) | SWC-VCU-GEAR -> DIAG, TORQUE, cluster | Internal + CAN FD | Event + 10 ms | ASIL D/B; warning request |
| IF-VCU-GEAR-011 | Power mode and ignition (`PowerMode_t`) | BCM/EcuM -> SWC-VCU-GEAR | CAN FD + discrete | 20 ms | QM/B; default to power-off safe state |
| IF-VCU-GEAR-012 | Remote gear/park request (`RemoteGearRequest_t`) | Connectivity/HPC -> SWC-VCU-GEAR | Ethernet/CAN FD via gateway | Event + 100 ms | Security; authenticated and authorized |

### 4.4 SWC-VCU-THERMAL interfaces

| ID | Interface / signal | Provider -> Consumer | Transport / type | Period / timeout | Safety / protection |
|---|---|---|---|---|---|
| IF-VCU-THERMAL-001 | Coolant sensors (`CoolantSensors_t`) | Coolant temperature/level sensors -> SWC-VCU-THERMAL | Analog/NTC, LIN or CAN | 20 ms | ASIL B; range, open/short and cross-check |
| IF-VCU-THERMAL-002 | BMS thermal state (`BmsThermal_t`) | BMS -> SWC-VCU-THERMAL | CAN FD | 20 ms; 100 ms timeout | ASIL C; AUTOSAR E2E, alarm |
| IF-VCU-THERMAL-003 | MCU thermal state (`McuThermal_t`) | MCU/inverter -> SWC-VCU-THERMAL | CAN FD | 20 ms; 100 ms timeout | ASIL B; AUTOSAR E2E |
| IF-VCU-THERMAL-004 | Cabin HVAC request (`HvacRequest_t`) | BCM/HVAC panel -> SWC-VCU-THERMAL | CAN FD or LIN | 50 ms + event | ASIL B; plausibility |
| IF-VCU-THERMAL-005 | HVAC sensors (`HvacSensors_t`) | Ambient/cabin/evaporator/refrigerant sensors -> SWC-VCU-THERMAL | LIN/analog/CAN | 100 ms | ASIL B; plausibility and substitute values |
| IF-VCU-THERMAL-006 | Coolant pump command (`PumpCommand_t`) | SWC-VCU-THERMAL -> coolant pump | PWM/LIN | 20 ms | ASIL B; fail-safe default |
| IF-VCU-THERMAL-007 | Multi-way valve command (`ValveCommand_t`) | SWC-VCU-THERMAL -> coolant valve | PWM/LIN/stepper | 20 ms + event | ASIL B; position feedback |
| IF-VCU-THERMAL-008 | Fan command (`FanCommand_t`) | SWC-VCU-THERMAL -> radiator/condenser fan | PWM/LIN | 20 ms | ASIL B; fail-safe full duty |
| IF-VCU-THERMAL-009 | Compressor command (`CompressorCommand_t`) | SWC-VCU-THERMAL -> electric A/C compressor | CAN/LIN | 20 ms | ASIL B; pressure and power limit |
| IF-VCU-THERMAL-010 | Heater command (`HeaterCommand_t`) | SWC-VCU-THERMAL -> PTC heater | PWM/LIN | 20 ms | ASIL B; over-temperature cut-out |
| IF-VCU-THERMAL-011 | Thermal mode (`ThermalMode_t`) | SWC-VCU-THERMAL -> valve/refrigerant control, HMI | Internal + CAN FD | 50 ms + event | ASIL B/QM; sequenced mode change |
| IF-VCU-THERMAL-012 | Thermal derating limit (`ThermalLimit_t`) | SWC-VCU-THERMAL -> SWC-VCU-TORQUE and SWC-VCU-ENERGY | Internal RTE/Ioc | 20 ms | ASIL C; validity and age |
| IF-VCU-THERMAL-013 | Thermal status (`ThermalStatus_t`) | SWC-VCU-THERMAL -> Dem/HMI | Internal + CAN FD | 100 ms + event | QM; status and diagnostics |
| IF-VCU-THERMAL-014 | Thermal fault and warning (`ThermalFault_t`) | SWC-VCU-THERMAL -> Dem, cluster, BCM | Internal + CAN FD | Event + 100 ms | ASIL B/QM; telltale request |
| IF-VCU-THERMAL-015 | Refrigerant status (`RefrigerantStatus_t`) | Pressure switch/sensor/compressor -> SWC-VCU-THERMAL | Analog/CAN/LIN | 20 ms | ASIL B; over-pressure protection |
| IF-VCU-THERMAL-016 | Charging/energy thermal request (`ThermalRequest_t`) | SWC-VCU-ENERGY -> SWC-VCU-THERMAL | Internal RTE/Ioc | 50 ms + event | ASIL B/QM; age check |
| IF-VCU-THERMAL-017 | Environment status (`EnvironmentStatus_t`) | BCM/vehicle bus -> SWC-VCU-THERMAL | CAN FD | 100 ms | QM/B; conservative fallback |

## 5. ASIL Decomposition and Safety Path

**Safety goals (illustrative, pending HARA per ISO 26262-3)**

| Safety goal | ASIL (illustrative) | Hazard context | Safe state | Primary mechanisms | FTTI (illustrative) |
|---|---|---|---|---|---|
| SG-VCU-01 Avoid unintended acceleration or unintended drive torque | D | Torque differs from driver/arbitration demand while driving | Torque command 0 Nm, torque enable off, independent safety enable de-asserted | Dual-path torque monitor, pedal plausibility, brake override, E2E torque frames, lockstep + WdgM, independent safety enable | 50 ms |
| SG-VCU-02 Avoid unintended vehicle movement from gear or park state | C/D | Wrong direction enable, park lock release or unconfirmed park state | Torque disabled, park lock commanded to safe state, gear function locked | Selector plausibility, brake/accelerator/speed interlocks, redundant position feedback, actuator current/time limits | 50 ms torque disable; 500 ms park-lock confirmation |
| SG-VCU-03 Avoid HV exposure, overcharge and over-temperature | C/D | HVIL open, isolation fault, contactor weld, overcharge or thermal event | Charging stopped, contactors requested open, HV not enabled, maximum safe cooling | HVIL/isolation monitoring, precharge/weld supervision, BMS limits, thermal derating and event coordination | 50-100 ms |
| SG-VCU-04 Avoid uncontrolled loss of drive torque at speed | B/C | Abrupt torque loss from inverter or thermal fault | Controlled limp-home/derate, driver warning, safe stop if capability lost | Envelope limiting, staged thermal derating, MCU liveness supervision, limp-home mode | 100 ms derate notification |

The decomposition below illustrates the ASIL D torque path. ISO 26262-9 permits ASIL decomposition when the resulting elements are sufficiently independent and supported by dependent failure analysis (DFA) ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25). The illustrative split is ASIL D = ASIL B(D) functional torque chain + ASIL B(D) independent monitoring chain; each element is developed to ASIL B with ASIL D independence, and the decomposition rationale must be confirmed in the project safety case.

```mermaid
flowchart TD
    SG["SG-VCU-01: Avoid unintended acceleration or torque - ASIL D illustrative"]
    SG --> F["Functional torque chain ASIL B(D)"]
    SG --> M["Independent monitoring chain ASIL B(D)"]
    subgraph FUNC["Functional chain - application core 1"]
        F --> ARB["Driver demand and torque arbitration"]
        ARB --> ENV["Envelope limiting and rate limiting"]
        ENV --> CMD["E2E-protected torque command"]
    end
    subgraph MONC["Monitoring chain - lockstep core 0"]
        M --> MON["Independent torque recalculation and actual torque comparison"]
        M --> L3["Level 3 controller monitoring: WdgM, Q and A, lockstep, SBC watchdog"]
        MON --> SAFE["Safe torque-off request"]
    end
    CMD --> MCU["MCU / traction inverter"]
    MCU -->|"actual torque feedback"| MON
    SAFE -->|"independent safety enable"| MCU
    L3 -->|"reset or shutdown"| SAFE
    DFA["Independence measures: separate cores and MPU partitions, clock and power supervision, diverse algorithms, dependent failure analysis"] -.-> FUNC
    DFA -.-> MONC
```

**Mapping to the three-level monitoring pattern** ([iso26262.academy E-Gas](https://iso26262.academy/features/concepts/e-gas), accessed 2026-12-25):

- **Level 1 - function:** the functional torque chain in SWC-VCU-TORQUE (pedal interpretation, arbitration, envelope limiting, E2E command).
- **Level 2 - function monitoring:** the independent torque monitor recalculates the permissible torque from pedal, gear, speed and envelope inputs, compares it with the functional command, and compares commanded vs actual MCU torque; disagreements trip the safe-state reaction.
- **Level 3 - controller monitoring:** AUTOSAR WdgM (alive/deadline/logical supervision), question-and-answer or challenge-response monitoring between cores, lockstep comparison, and the SBC window watchdog provide an independent reset or shutdown path ([AUTOSAR WdgM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), accessed 2026-12-25).

**Independence and freedom-from-interference measures**

- Functional and monitoring chains run on different cores with MPU-enforced memory partitions and separate stacks; AUTOSAR OS memory and timing protection isolate the ASIL D tasks ([AUTOSAR OS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf), accessed 2026-12-25).
- The safety output stage (independent torque-path enable, park lock drive enable, pump/fan fail-safe outputs) is controlled by the safety partition through a CDD, not through the application CAN path.
- Torque monitor and functional chain use different data paths and diverse implementations; cross-checks are performed on data exchanged through Ioc with protection.
- Watchdog, clock monitor, voltage monitor and lockstep cover common-cause hardware faults; the DFA examines shared power supply, clock tree, pins, connectors and bus topology.
- E2E protection on torque command and feedback covers corruption, repetition, loss, delay and masquerade in the communication path ([E-Mobility Academy E2E](https://emobility.academy/ev-projects/autosar-e2e-protection), accessed 2026-12-25).

**Other safety paths**

- **Gear/park:** shift plausibility monitor runs in the safety partition and compares selector request, gear state, speed and park lock feedback; safe state disables torque enable and commands the park lock safe state; park lock actuator current and travel are separately limited by hardware and software.
- **HV/charging:** HVIL/isolation and contactor feedback are cross-checked between the discrete HVIL input and BMS messages; precharge timeout, weld detection and charging faults lead to stop-charging and contactor-open requests; conservative HV state is "open/unknown is not ready".
- **Thermal:** sensor and actuator feedback failures drive fail-safe defaults (pump on, fan full duty, valve safe position, compressor off) and a conservative derating limit; BMS thermal-runaway alarm bypasses comfort arbitration and requests maximum safe cooling and HV isolation through SWC-VCU-ENERGY.

## 6. Scheduling, Memory and Resource Allocation

All task periods, budgets, priorities and memory values are **illustrative engineering assumptions**; final values require timing analysis and the technical safety concept.

| Task | Period | Priority | Core / partition | ASIL | WCET budget (illustrative) | Notes |
|---|---|---|---|---|---|---|
| `Safety_Monitor` | 10 ms | 1 (highest) | Lockstep core 0 / safety partition | D | 2 ms | Torque monitor, gear plausibility, HV safety sequencer |
| `Safety_Shutdown` | Event | 0 (preemptive) | Safety partition / hardware | D | 1 ms | Safe torque-off, park lock safe command, HV open request |
| `Tq_Main` | 10 ms | 4 | Core 1 / ASIL D | D | 5 ms | Arbitration, envelope, E2E command |
| `En_Limits` | 10 ms | 5 | Core 2 / ASIL C | C | 3 ms | Power/regen limit computation |
| `En_Charging` | 50 ms | 9 | Core 2 / ASIL B | B | 4 ms | AC/DC charging coordination |
| `Ge_Main` | 10 ms | 4 | Core 3 / ASIL D | D | 3 ms | Gear state machine and interlock |
| `Ge_Actuator` | 10 ms | 3 | Core 3 / ASIL D | D | 2 ms | Park lock actuator control and feedback |
| `Th_Control` | 20 ms | 6 | Core 4 / ASIL B/C | B/C | 4 ms | Thermal control loops and derating |
| `Th_Slow` | 100 ms | 14 | Core 4 | QM | 3 ms | Status, range/energy display support |
| `Diag_Dem` | 20 ms / event | 10 | Core 5 | QM | 2 ms | Dem/Dcm handling, UDS, NvM jobs |
| `Com_RxTx` | 5-10 ms | 2-8 | Core 5 + DMA | D/QM per signal | per signal budget | CAN FD/Ethernet interrupt-driven communication |

| Resource | Illustrative allocation |
|---|---|
| Flash | 8-16 MB total: application and safety code, calibration maps, range/thermal models, bootloader and HSM firmware |
| RAM | 1-2 MB total: application partitions, E2E buffers, signal buffers, stacks, NvM mirror |
| NvM/EEPROM or data flash | DTC memory, freeze frames, SOC/trip data, variant coding, park lock reference data, OTA metadata |
| Cores | Core 0 lockstep safety monitor; cores 1-4 application SWCs; core 5 communication and diagnostics; HSM separate |
| OS | AUTOSAR OS SC3/SC4 with memory protection, timing protection, interrupt handling per core |
| Watchdog | WdgM on safety tasks; external SBC window watchdog with independent clock and reset |
| Stacks/buffers | Sized from static analysis; no dynamic memory after startup; stack usage measured for ASIL D tasks |

**Timing and data-flow rules**

- End-to-end torque latency from pedal sample to MCU receiving the command: <= 20 ms (illustrative; includes sampling, three task hops, E2E encoding and CAN FD transmission).
- Safe-state reaction: functional command and independent safety enable off within the FTTI budget (illustrative 50 ms); MCU/inverter also has its own command-timeout and E2E reaction.
- Limit propagation: ENERGY/THERMAL limit changes reach TORQUE within one 10-20 ms cycle with rate limiting applied in SWC-VCU-TORQUE.
- Data consistency: cross-core data through Ioc with exclusive areas; seqlock or double-buffer for multi-byte torque and limit values.
- No unbounded loops, recursion or dynamic allocation in ASIL D tasks; MISRA C:2025 / MISRA C++:2023 coding rules applied per project policy ([MISRA](https://misra.org.uk/product/misra-c2025/), accessed 2026-12-25; reference context in the repository standards map).

## 7. Startup and Shutdown

**Startup sequence (illustrative)**

```mermaid
sequenceDiagram
    participant W as Wake source and SBC
    participant E as EcuM and OS
    participant S as Self-test and WdgM
    participant G as SWC-VCU-GEAR
    participant N as SWC-VCU-ENERGY
    participant B as BMS
    participant T as SWC-VCU-TORQUE
    participant M as MCU inverter

    W->>E: Wake event and KL15 on
    E->>S: Start OS and run BIST
    S-->>E: Self-tests passed, WdgM started
    E->>G: Confirm P state and park lock engaged
    G-->>E: Park lock confirmed
    E->>N: Start HV precharge sequence
    N->>B: Request precharge
    B-->>N: Bus voltage in range
    N->>B: Request close main contactors
    B-->>N: Contactors closed, no weld
    N->>T: HV ready and power limits valid
    T->>M: Torque command 0 Nm, enable off
    M-->>T: MCU status valid
    T->>T: Arm torque monitor and allow READY
    Note over T,M: Torque enable waits for a valid driver shift request
```

**Startup rules**

1. EcuM starts the OS, runs the startup BIST (RAM/ROM/clock/MPU/lockstep, WdgM self-test, E2E stack self-test) before any torque or HV enable.
2. Network management joins the CAN FD networks; communication is started only after the OS and basic software are ready; E2E states are initialised to invalid and become valid only on good frames.
3. SWC-VCU-GEAR reads park lock feedback and classifies the initial gear/park state before energy or torque is enabled.
4. SWC-VCU-ENERGY runs HVIL/isolation checks, precharge and contactor closure through the BMS; contactor weld and voltage plausibility checks gate HV-ready.
5. SWC-VCU-TORQUE arms the monitor and keeps torque disabled until gear, HV-ready and energy/thermal limits are valid.
6. Wake sources: KL15/start input, CAN FD wake/partial networking, charging CP/PP/EVSE wake, charge timer/RTC, thermal alarm or after-run timer, and service tester wake (with bus wake configuration). Power-mode coordination follows the body/vehicle power-mode contract (`REQ-BODY-SYS-001`, `REQ-BODY-SYS-003`).

**Shutdown sequence**

1. Torque is ramped to zero and the torque enable/safety enable are removed; the MCU receives the safe command before HV shutdown.
2. If the vehicle is in motion or in a gear other than P, park lock engagement follows the shift rules (standstill threshold); if standstill is not reached, HV is kept until safe stop conditions or a fault shutdown occurs.
3. SWC-VCU-ENERGY requests charging stop (if active), contactor opening and discharge; it verifies contactor-open and low bus voltage.
4. SWC-VCU-THERMAL either finishes after-run cooling or hands it to the sleep keep-alive path; sleep entry is blocked while thermal shutdown conditions are pending.
5. Dem stores DTC snapshots and NvM commits SOC, trip energy, park reference and OTA metadata; ECU enters sleep via EcuM with wake sources armed.
6. On crash input, torque cut and independent safety enable de-assertion happen immediately; HV shutdown and charging stop follow through SWC-VCU-ENERGY within the allocated FTTI; the event is latched and stored.

## 8. Fault Handling and Degradation Architecture

| Fault class | Detection point | Local reaction | System degradation | Recovery |
|---|---|---|---|---|
| Torque monitor trip / actual torque deviation | SWC-VCU-TORQUE monitor | Zero torque, torque enable off, independent safety enable off, warning, DTC | Safe state (no drive torque); vehicle coasts/stops | Standstill or P plus 500 ms valid signals; service for persistent fault |
| Pedal plausibility / brake override | SWC-VCU-TORQUE | Demand to zero or override applied, warning, DTC | Limited or zero torque until valid input | Pedal released and valid for 500 ms |
| E2E / timeout / network loss (torque, gear, BMS, thermal) | E2E wrapper and age monitors in each SWC | Conservative limits or safe fallback per interface, DTC | Derated or safe state depending on signal criticality | Valid protected frames for 500 ms; bus recovery |
| Inverter derate or fault | MCU status frame / inverter fault line | Available torque limit applied, warning, DTC | Limp-home (reduced torque) or safe cut if zero capability | Fault cleared and valid status, or service |
| HVIL open / isolation fault / contactor weld / precharge timeout | SWC-VCU-ENERGY HV monitor and BMS feedback | Stop charging, request contactors open, zero power limits, warning, DTC | HV disabled, no drive torque; 12 V maintained | Fault healed and fresh start sequence; service for weld |
| Charging communication/fault | SWC-VCU-ENERGY charging supervisor | Stop charging, open contactors, DTC, HMI fault | Charging unavailable; vehicle remains drivable if HV healthy | Re-plug or new authenticated session |
| Selector plausibility / timeout | SWC-VCU-GEAR monitor | Hold/fallback gear, limit torque, DTC, warning | Limp-home or Park/Neutral safe state | Valid selector and standstill check |
| Park lock actuator or feedback fault | SWC-VCU-GEAR actuator monitor | Torque disabled, safe park command, DTC, warning | Vehicle held or fault-locked; service required if persistent | Park state confirmed; service calibration if needed |
| Thermal sensor/actuator fault | SWC-VCU-THERMAL feedback and plausibility | Fail-safe actuator defaults, conservative derate, warning, DTC | Derated torque/charge; comfort HVAC limited | Valid sensors/actuators and temperature hysteresis |
| Thermal runaway alarm | BMS alarm via SWC-VCU-THERMAL | Maximum safe cooling, charging stop, HV isolation request, occupant warning, event latch | HV isolated, no drive torque, warning latched | Service only |
| 12 V undervoltage / ECU reset | SBC, EcuM | Safe outputs during reset, restart with self-test | Torque/HV disabled until READY sequence re-run | Fresh driver READY request |
| Watchdog/lockstep/Q&A failure | WdgM, lockstep, SBC window watchdog | Reset or independent shutdown of outputs | Safe state; no torque or actuator drive | Power cycle and self-test pass |

Degraded modes use a common severity vocabulary defined in [working-concept.md](working-concept.md): L0 normal, L1 reduced torque/power (derate), L2 limited limp-home, L3 no drive torque (coast/stop), L4 HV disabled / safe shutdown. Each fault row above maps to one of these modes through the fault reaction table in the individual SWC pages.

## 9. Cybersecurity Architecture

ECU-PTW-VCU is a safety-critical, externally connected controller: it communicates with the ADAS HPC and gateway over Ethernet, with the charging system and EVSE through the SECC, with the diagnostic tester through CAN FD/DoIP, and receives remote/digital requests through the connectivity path. Cybersecurity risk treatment follows ISO/SAE 21434 and the CSMS/SUMS context of UNECE R155 and R156 ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system), accessed 2026-12-25). The vehicle-level body requirements `REQ-BODY-SYS-016` (cybersecurity risk management) and `REQ-BODY-SYS-018` (secure boot, debug protection and key storage) and scenarios `SCN-BODY-SYS-016` and `SCN-BODY-SYS-018` establish the corresponding repository pattern.

```mermaid
flowchart LR
    EVSE["Charging inlet, EVSE, SECC"] -->|"charging session"| BOUND["VCU trust boundary"]
    TEL["Connectivity, telematics, OTA"] -->|"remote requests, update packages"| BOUND
    TESTER["Diagnostic tester, DoIP/CAN"] -->|"UDS sessions"| BOUND
    HPC["ADAS HPC, gateway"] -->|"E2E torque requests"| BOUND
    subgraph BOUND["ECU-PTW-VCU trust boundary"]
        GW["Gateway firewall and rate limit"]
        HSM["HSM, secure boot, key storage"]
        SEC["SecOC, E2E, authenticated diagnostics"]
        APP["Torque, energy, gear and thermal SWCs"]
        IDS["Security event logging"]
    end
    BOUND -->|"authenticated commands"| ACT["Torque, HV, gear and thermal actuators"]
```

| Asset / threat | Risk example | Security control | Requirement source |
|---|---|---|---|
| Torque command and feedback frames | Spoofed, replayed or corrupted torque command causing unintended torque | AUTOSAR E2E protection on safety frames; gateway firewall; optional SecOC on critical CAN FD frames; CAN bus access control at zones | SWC-VCU-TORQUE REQ-VCU-TORQUE-007, REQ-VCU-TORQUE-008; ISO/SAE 21434 |
| Diagnostic access (UDS) | Unauthorized actuator test, calibration write, DTC clear or memory read | SecurityAccess (0x27) and/or authentication (0x29) per ISO 14229-1:2026; session/time limits; actuator test interlocks; DoIP TLS/firewall where supported; logging | REQ-VCU-TORQUE-016, REQ-VCU-ENERGY-016, REQ-VCU-GEAR-015, REQ-VCU-THERMAL-018; ISO 14229-1:2026 |
| Firmware and calibration | Modified software/calibration disabling torque monitoring or interlocks | Secure boot with HSM key storage, signed software/calibration images, A/B swap with rollback protection, RXSWIN reporting | UNECE R156, ISO 24089:2023; ECU OTA section in README |
| Remote/digital gear or park requests | Unauthorized vehicle movement or park release | Authentication and authorization at the connectivity/HPC boundary; vehicle-state constraints; replay protection; rate limiting; security event log | REQ-VCU-GEAR-015 |
| Charging session and parameters | Energy theft, unauthorized session, manipulated charge limits | Charging authentication through SECC (Plug and Charge certificate handling), TLS/session integrity at the charging stack boundary, refuse charging when authentication is required and fails | REQ-VCU-ENERGY-017; ISO/SAE 21434 |
| HV and thermal commands | Malicious command to close contactors or stop cooling | E2E-protected HV sequence with BMS; independent safety partition; fail-safe actuator defaults; torque safe-state path | REQ-VCU-ENERGY-006, REQ-VCU-ENERGY-007, REQ-VCU-THERMAL-013 |
| Debug and production interfaces | Unauthorized debug access or key extraction | Debug port disabled/locked in production (eFuse), secure key storage in HSM, authenticated production/end-of-line access | REQ-BODY-SYS-018 pattern; ISO/SAE 21434 |
| Security event visibility | Undetected intrusion or attack attempts | Security event logging with timestamps to Dem/NvM and SOC forwarding; rate-limited repeated failures | ISO/SAE 21434; UNECE R155 monitoring context |

Cryptographic services are performed in the HSM; keys and certificates are stored in HSM-protected memory and never exported in plaintext. Secure boot verifies the bootloader, application and calibration partitions before execution and before enabling torque/HV outputs. The project must produce a threat analysis and risk assessment (TARA) per ISO/SAE 21434 and select the final SecOC/E2E and TLS profiles based on the vehicle network architecture; the controls above are the baseline engineering assumption.

## 10. Open Questions

1. **HARA and ASIL confirmation:** confirm the illustrative safety goals and ASIL values (SG-VCU-01 to SG-VCU-04); confirm whether the torque monitor split is ASIL B(D)+B(D) or C(D)+A(D) in the project safety case, and confirm the FTTI budget with the vehicle safety concept.
2. **MCU selection and lockstep configuration:** AURIX TC3x/TC4x class part, core count, lockstep coverage and HSM configuration are open; confirm memory/flash sizing and whether an external SBC or integrated PMIC/watchdog is used.
3. **Torque safety path implementation:** decide whether the independent safety enable is a dedicated hardware pin to the inverter, a second CAN FD message with a dedicated E2E profile, or a hardwired inverter shutdown path; define the MCU/inverter-side reaction.
4. **E2E profile selection:** select AUTOSAR E2E profiles per signal (for example Profile 4/5/6/7 or Profile 11/22 where suitable) for CAN FD and Ethernet, and define data IDs and counter/CRC layouts jointly with MCU, BMS, ADAS and ESC suppliers.
5. **HV sequencing ownership:** confirm the split between SWC-VCU-ENERGY, BMS and OBC/SECC for precharge, contactor closure, weld detection and isolation monitoring; confirm the exact HVIL discrete path and BMS status interface.
6. **Gear/park lock actuator architecture:** confirm whether the park lock actuator is VCU-controlled or a smart actuator with its own controller; confirm mechanical retention during power loss and the fail-safe position for each fault.
7. **Thermal topology and ownership:** confirm whether the thermal function runs in the VCU or a dedicated thermal ECU, the coolant/refrigerant circuit topology (heat pump, chiller, multi-way valve count), refrigerant type, and the compressor/PTC/capacity-arbitration split between the body HVAC control unit ([climate control](../../book/02-domains/body/03-functions/climate-control.md)) and SWC-VCU-THERMAL.
8. **Charging communication stack:** confirm the SECC/SECC-interface ownership, ISO 15118-20 support, Plug and Charge certificate handling and authentication policy, and whether charging wake/sleep is managed by the VCU or the OBC.
9. **Zonal/central-compute evolution:** evaluate whether SWC-VCU-TORQUE and the safety monitor remain on a dedicated VCU or move to a safety island of a central HPC in the zonal architecture, and what changes to the interface catalogue would be needed.
10. **OTA update strategy:** define classic ECU flash bootloader versus UCM-based update, A/B partition availability, update preconditions (Park, standstill, not charging or low SOC rules) and rollback policy.

## 11. References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform overview. https://www.autosar.org/standards/classic-platform/
2. AUTOSAR CP - Explanation of Application Interfaces of the Powertrain Engine Domain, R23-11. https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf
3. AUTOSAR FO - E2E Protocol Specification, R22-11. https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
4. AUTOSAR CP - Specification of SW-C End-to-End Communication Protection Library, R26-11. https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
5. AUTOSAR CP - Specification of Watchdog Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf
6. AUTOSAR CP - Specification of Operating System, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf
7. AUTOSAR CP - Specification of ECU State Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf
8. AUTOSAR CP - Specification of CAN Transport Layer, R25-11. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANTransportLayer.pdf
9. AUTOSAR CP - Specification of CAN Network Management, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf
10. AUTOSAR CP - Specification of Diagnostic Event Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf
11. AUTOSAR CP - Specification of Diagnostic Communication Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf
12. AUTOSAR CP - Specification of Function Inhibition Manager, R24-11. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf
13. AUTOSAR CP - Explanation of Layered Software Architecture, R25-11. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf
14. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
15. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
16. ISO - ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses. https://www.iso.org/standard/68391.html
17. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
18. ISO - ISO 21448:2022 Road vehicles - Safety of the intended functionality. https://www.iso.org/standard/77490.html
19. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
20. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2. https://www.iso.org/standard/84211.html
21. ISO - ISO 11898-1:2024 CAN - Part 1: Data link layer and physical coding sublayer. https://www.iso.org/standard/86384.html
22. ISO - ISO 11898-2:2026 CAN - Part 2: High-speed physical medium attachment sublayer. https://www.iso.org/standard/90697.html
23. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
24. ISO - ISO 24089:2023 Road vehicles - Software update engineering. https://www.iso.org/standard/77796.html
25. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
26. UNECE R156 - Software update and software update management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system
27. Infineon - AURIX TC3x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx
28. Infineon - AURIX TC39x family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx
29. Infineon - AURIX TC4x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x
30. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
31. E-Mobility Academy - AUTOSAR End-to-End (E2E) Protection for Safety-Relevant Signals. https://emobility.academy/ev-projects/autosar-e2e-protection
32. iso26262.academy - E-Gas Monitoring Concept. https://iso26262.academy/features/concepts/e-gas
33. MDPI Modelling 2(4):38 (2021) - Software Architecture Modeling of AUTOSAR-Based Multi-Core Mixed-Critical Electric Powertrain Controller. https://www.mdpi.com/2673-3951/2/4/38
34. MISRA - MISRA C:2025 product page. https://misra.org.uk/product/misra-c2025/
