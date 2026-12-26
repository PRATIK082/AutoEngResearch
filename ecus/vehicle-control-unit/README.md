# ECU-PTW-VCU: Vehicle Control Unit

**ECU ID:** ECU-PTW-VCU  
**Domain:** Powertrain (with cross-domain torque, gear, HV, charging and thermal interfaces to chassis, body and ADAS)  
**Folder:** `ecus/vehicle-control-unit/`  
**Software components:** [SWC-VCU-TORQUE](swcs/SWC-VCU-TORQUE.md), [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md), [SWC-VCU-GEAR](swcs/SWC-VCU-GEAR.md), [SWC-VCU-THERMAL](swcs/SWC-VCU-THERMAL.md)  
**Architecture and trace:** [architecture.md](architecture.md) - block diagram, interface catalogue, ASIL decomposition; [working-concept.md](working-concept.md) - power budget, pin allocation, modes, diagnostics, degradation; [requirements-trace.md](requirements-trace.md) - traceability matrix  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Role and Scope

ECU-PTW-VCU is the vehicle control unit (VCU) of a battery-electric or hybrid-electric vehicle. It is the supervisory controller of the electrified powertrain: it interprets driver intent from the accelerator pedal, brake and drive selector, coordinates torque with ADAS and chassis interventions, bounds torque by battery, thermal, gear and inverter capability, sequences the high-voltage (HV) bus through the BMS, coordinates AC and DC charging, manages the park lock and gear state, and coordinates battery, e-drive and cabin thermal management. Industry descriptions of the VCU match this scope: Bosch's duties are summarised as torque coordination, operating strategies, high-voltage coordination, charging control, thermal management and on-board diagnosis, and VCUs are described as supporting safety levels up to ASIL D ([E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit), accessed 2026-12-25). The AUTOSAR powertrain application-interface model places a Powertrain Coordinator with torque coordination, prioritisation and distribution at the top of the domain ([AUTOSAR AI Powertrain](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), accessed 2026-12-25).

**Baseline platform (illustrative):** Classic AUTOSAR on a multicore lockstep-capable microcontroller with HSM and external SBC; CAN FD and automotive Ethernet to MCU/inverter, BMS, OBC/SECC, charger, chassis, ADAS HPC and gateway; LIN and discrete I/O for the shift selector, park lock actuator and thermal actuators. ASIL C/D baseline for torque, gear, HV and thermal safety functions (illustrative; to be confirmed by HARA per ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25).

**In scope**

- SWC-VCU-TORQUE: torque request arbitration (accelerator pedal, ADAS request, drive mode, speed limiter, regenerative blend), envelope limiting, E2E-protected inverter torque command, dual-path torque monitoring, ASIL D safety mechanisms and safe-state torque cut.
- SWC-VCU-ENERGY: BMS state and limit handling, discharge/charge/regen power limits, HV precharge and contactor/weld supervision, HVIL and isolation monitoring reaction, AC/DC charging coordination, charging fault handling, range estimation and 12 V DC-DC coordination.
- SWC-VCU-GEAR: P/R/N/D shift-by-wire gear selection, brake/accelerator and speed interlocks, park lock actuator control and feedback, shift plausibility monitoring, gear safe state.
- SWC-VCU-THERMAL: battery, e-drive and cabin thermal coordination, coolant pump/valve/fan control, electric compressor and PTC requests, staged thermal derating requests to torque/energy, defrost/demist priority, thermal-runaway alarm coordination.
- Vehicle power-mode and READY coordination with the body/vehicle power-mode owner, HV safety coordination, diagnostic services, OTA support and cybersecurity controls.

**Out of scope**

- Field-oriented motor control, PWM, gate-drive protection and inverter diagnostics (MCU/traction inverter).
- Battery cell monitoring, SOC/SOH estimation, balancing, insulation measurement and contactor coil drive (BMS; requested and supervised through the BMS interface).
- Transmission shift execution, clutch control and gear-ratio selection (TCU for multi-speed/hybrid transmissions); friction brake pressure modulation and wheel-slip control (ESC/chassis).
- HVAC air-distribution flaps, blower power stage, HVAC panel and cabin climate feature ownership (body domain); the VCU coordinates capacity and compressor/heater requests.
- ADAS perception, planning and trajectory generation; exterior/interior lighting, locking, wipers, seats and other body comfort features.
- Off-board charger/EVSE internals, charging-stack PLC implementation and backend billing (external/SECC/connectivity).

**Related handbook pages.** [Powertrain domain](../../book/02-domains/powertrain/README.md) - domain scope, requirements and scenario categories; [chassis domain](../../book/02-domains/chassis/README.md) - ESC/braking and stability interfaces; [body domain](../../book/02-domains/body/README.md) - power modes, climate, telltales and crash signal; [body climate control](../../book/02-domains/body/03-functions/climate-control.md) - cabin HVAC feature owner and defrost/preconditioning requirements; [ECU catalogue](../README.md); [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - system-level requirements referenced for power mode, timeout, E2E, diagnostics, cyber and safe-state patterns.

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC | Memory (illustrative) | Safety (illustrative) | Typical Use |
|---|---|---|---|---|
| VCU-BEV-1 | Infineon AURIX TC39x class, multicore with lockstep cores and HSM, external SBC | 8 MB Flash, 1.5 MB RAM | ASIL D torque path; ASIL C/D HV and gear; ASIL B/C thermal | Single-motor BEV: torque, energy/charging, shift-by-wire, thermal management |
| VCU-BEV-2 | Same class, larger memory option | 12 MB Flash, 2 MB RAM | Same as VCU-BEV-1 | Dual-motor / torque-vectoring BEV, additional thermal loops and HV distribution |
| VCU-HYB | Same class | 12-16 MB Flash, 2 MB RAM | Same as VCU-BEV-1 plus hybrid mode coordination | Hybrid vehicle: engine/clutch/TCU coordination (HCU duties), hybrid mode transitions, charging and thermal |

All memory, core and safety values in this table are **engineering assumptions (illustrative)**. They depend on the final OEM software allocation, the number of CAN FD/Ethernet channels, the selected flash/OTA partition scheme and the verification of the safety concept. The MCU family examples are taken from the vendor product pages: [Infineon AURIX TC3x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) and [Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x) (accessed 2026-12-25); AURIX TC3x devices are positioned for safety-critical automotive powertrain and chassis applications, and the mixed-critical AUTOSAR multi-core powertrain controller architecture in the literature illustrates the same partitioning pattern ([MDPI Modelling 2021](https://www.mdpi.com/2673-3951/2/4/38), accessed 2026-12-25).

**Power supply and wake sources**

- **KL30 (permanent battery):** feeds the SBC, standby rail, non-volatile memory retention and wake logic. Sleep current budget is an illustrative target (<= 1 mA at 12 V, 23 degC, ECU only, with selected wake sources armed); quiescent current trades off against charging wake, thermal after-run and CAN partial-networking support.
- **KL15 / start input:** run-mode wake source; the vehicle power-mode contract is coordinated with the body/vehicle power-mode owner ([power modes](../../book/01-vehicle-ee-architecture/power-modes.md)). The body requirement `REQ-BODY-SYS-001` (power mode coordination) and `REQ-BODY-SYS-003` (wake response) define the cross-domain pattern.
- **Supply behaviour:** 12 V nominal; operating voltage range, voltage drop, cold-crank and load-dump behaviour follow ISO 16750-2:2023 ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25); ambient temperature range follows ISO 16750-4:2023 ([ISO 16750-4:2023](https://www.iso.org/standard/77580.html), accessed 2026-12-25). The VCU must survive cold crank without unintended torque or HV closure.
- **Transceivers:** CAN FD transceivers with partial networking and selective wake on the powertrain/chassis buses ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), accessed 2026-12-25); automotive Ethernet PHY (100BASE-T1 or 1000BASE-T1, engineering assumption) to the gateway/HPC; LIN transceivers for the shift selector and smart thermal/park-lock actuators where used ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25); discrete inputs for wake, brake switch, HVIL loop, crash signal and park-lock feedback.
- **Low-power modes:** Run, Standby (network wake enabled, torque/HV off), Sleep (lowest current, wake-on-CAN/Ethernet/LIN/KL15/charger/timer), Charging keep-alive and thermal after-run keep-alive (see [working-concept.md](working-concept.md) section 2).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| Powertrain CAN FD bus | CAN FD ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html)) | E2E-protected torque command and MCU status/actual torque; BMS state, HV status, limits and contactor feedback; OBC/SECC charge session and limits; 12 V DC-DC status | MCU/traction inverter, BMS, OBC/SECC, DC-DC | Torque command cycle 10 ms, BMS state 20 ms (illustrative); timeouts and E2E per signal; see [architecture.md](architecture.md) section 4 |
| Chassis / ADAS CAN FD bus | CAN FD or Ethernet | ESC/TCS torque-reduction intervention, brake status, wheel speeds, ADAS longitudinal request, brake-blend request | ESC/chassis ECU, ADAS HPC via gateway | Safety-relevant requests E2E protected; reduction-only ESC priority |
| Automotive Ethernet | 100BASE-T1 / 1000BASE-T1 (illustrative) | Gateway/HPC communication: ADAS requests, remote gear/park requests, diagnostics over DoIP, OTA transport, logging | Gateway / central HPC / ADAS domain controller | Trust boundary at gateway; firewall, rate limiting and authentication for remote requests |
| LIN sub-buses | LIN ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html)) | Shift-by-wire selector request; smart park lock actuator feedback; smart pump/valve/fan/compressor/PTC control where LIN-based | Shift selector, park lock actuator, thermal actuators | Configuration-dependent; direct PWM/H-bridge variants exist |
| Hardwired inputs | Discrete / analog / SENT | KL15/start, wake inputs, brake switch, HVIL loop, crash signal, park lock position feedback, coolant/refrigerant sensors (analog/NTC) | Body/BCM, chassis, sensors, HV harness | Debounce and plausibility in the SWCs; HVIL discrete path cross-checked with BMS status |
| Hardwired outputs | Discrete / PWM / H-bridge | Independent safety enable / safe torque-off to MCU/inverter; park lock motor drive; pump/valve/fan PWM; main relay enable | MCU/inverter, park lock actuator, thermal actuators, power distribution | Safety outputs driven by the safety partition/CDD; de-energised safe state where applicable |
| Diagnostic transport | UDS over CAN FD (ISO-TP) and DoIP | UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x23, 0x27, 0x28, 0x29, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E, 0x85, 0x87 | Diagnostic tester via gateway | UDS per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); ISO-TP per [ISO 15765-2:2024](https://www.iso.org/standard/84211.html); DoIP per ISO 13400-2 ([ISO 13400-2:2019](https://www.iso.org/standard/74785.html)) |
| Calibration / debug | Secured XCP/CCP or debug port | Calibration measurement and write, trace | Development/service tool | Disabled or authenticated in production; calibration writes integrity-protected |

The complete IF-VCU-* interface catalogue with IDs, periods, timeouts and E2E/safety attributes is in [architecture.md](architecture.md) section 4.

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25), multicore with memory and timing protection; HSM for secure boot and crypto; SBC window watchdog and voltage monitor.
- **Application SWCs:**
  - [SWC-VCU-TORQUE](swcs/SWC-VCU-TORQUE.md) - torque arbitration, envelope limiting, E2E torque command, torque monitor and safe-state cut.
  - [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md) - BMS state, power/regen limits, HV precharge/contactor sequencing, charging coordination, range and DC-DC.
  - [SWC-VCU-GEAR](swcs/SWC-VCU-GEAR.md) - shift-by-wire gear selection, interlocks, park lock control, shift plausibility.
  - [SWC-VCU-THERMAL](swcs/SWC-VCU-THERMAL.md) - thermal loops, actuator control, derating requests, thermal-event handling.
- **Basic software:** RTE/Ioc; Com/PduR/CanIf/CanTp/CanSM/CanNm; Ethernet stack/DoIP; IoHwAb; E2E protection library ([AUTOSAR SWS E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-25); Dcm, Dem, FiM, NvM; WdgM ([AUTOSAR WdgM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), accessed 2026-12-25); OS ([AUTOSAR OS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf), accessed 2026-12-25); EcuM ([AUTOSAR EcuM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), accessed 2026-12-25).
- **Complex Device Driver (CDD):** independent torque-path safety enable output, park lock H-bridge, thermal pump/valve/fan fail-safe PWM and safety-partition-controlled output stage.
- **Scheduling:** 10 ms safety monitor, torque and gear tasks; 20 ms thermal; 50 ms charging; 100 ms energy state; 1 s range; event-driven shutdown. Task table, core assignment and WCET budgets are in [architecture.md](architecture.md) section 6.

```mermaid
flowchart LR
    subgraph IN["Sensors and inputs"]
        PED["Accelerator pedal dual channel"]
        BRK["Brake switch and brake pressure"]
        SEL["Shift-by-wire selector"]
        HVIL["HVIL loop and crash input"]
        TSENS["Coolant, refrigerant, ambient sensors"]
        CABIN["HVAC panel and cabin sensors"]
    end
    subgraph VCU["ECU-PTW-VCU (Classic AUTOSAR, lockstep MCU)"]
        TQ["SWC-VCU-TORQUE"]
        EN["SWC-VCU-ENERGY"]
        GE["SWC-VCU-GEAR"]
        TH["SWC-VCU-THERMAL"]
        SAFE["Independent torque monitor and safety path"]
        TQ --> SAFE
        EN --> TQ
        TH --> TQ
        GE --> TQ
    end
    subgraph PEER["Network counterparts"]
        MCU["MCU / traction inverter"]
        BMS["BMS"]
        OBC["OBC / SECC / EVSE"]
        ESC["ESC / chassis"]
        ADAS["ADAS HPC"]
        BCM["BCM / body and HVAC"]
    end
    subgraph OUT["Actuators and displays"]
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
    BMS <-->|"SOC, limits, HV status and requests"| EN
    OBC <-->|"charge session, limits and commands"| EN
    MCU <-->|"E2E torque command and actual torque"| TQ
    MCU -->|"motor and inverter temperature"| TH
    BCM <-->|"HVAC request and climate status"| TH
    TQ -->|"E2E torque command"| MCU
    SAFE -->|"safe torque-off enable"| MCU
    GE -->|"park lock command"| PL
    PL -->|"position feedback"| GE
    TH -->|"actuator commands"| THACT
    EN -->|"contactor and charge requests"| BMS
    EN -->|"charge commands"| OBC
    GE -->|"gear and READY state"| CLU
    TQ -->|"warning request"| CLU
```

The full sensor/actuator block diagram with all interface identifiers is in [architecture.md](architecture.md) section 2; internal SWC interactions and ASIL decomposition are in sections 3 and 5 of the same page.

## 5. Power Modes, Startup, and Shutdown

| Mode | HV state | Torque | Thermal | Wake / exit | Sleep current (illustrative) |
|---|---|---|---|---|---|
| Off / Sleep | Open / unknown | Disabled | Off (unless keep-alive armed) | KL15/start, CAN/Ethernet/LIN wake, charger CP/PP, charge timer/RTC, BMS thermal alarm | <= 1 mA at 12 V, 23 degC (ECU target) |
| Standby | Off or precharge pending | Disabled | Off / preconditioning if requested | Wake event processed; start/charge request | 5-20 mA (illustrative, network wake armed) |
| Run / Drive | Closed and ready | Enabled | Drive thermal mode / after-run | READY sequence and valid shift request; power-off returns to Standby | 150-350 mA at 12 V (illustrative, plus actuator loads) |
| Charging | Closed via BMS | Disabled | Charge thermal mode / preconditioning | EVSE connection and Park; stop/completion returns to Standby | 100-250 mA (illustrative, OBC/charger dependent) |
| Limp-home | Closed (unless HV fault) | Limited | Derated / fail-safe defaults | Fault reaction; recovery with hysteresis | As Run |
| Service / Flash | Open or per service rule | Disabled | Off | Diagnostic tester + secure access; update preconditions | As Standby |

All current values are **illustrative engineering assumptions** and must be replaced by the power budget and measurement plan in [working-concept.md](working-concept.md) section 2. High-voltage safety and charging stop behaviour follow ISO 6469-3:2021 ([ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-25).

**Startup summary**

1. Wake event (KL15/start, CAN/LIN/Ethernet wake frame, charger connection, timer or BMS alarm) starts the SBC and MCU.
2. Boot, HSM secure boot and startup BIST (RAM/ROM/clock/MPU/lockstep, WdgM self-test, E2E self-test) complete before any torque or HV enable.
3. Network management joins the CAN FD networks; E2E reception is invalid until good protected frames arrive.
4. SWC-VCU-GEAR reads park lock feedback and classifies the gear/park state.
5. SWC-VCU-ENERGY validates HVIL and isolation, runs precharge and closes the main contactors through the BMS, checking voltage plausibility and weld feedback.
6. SWC-VCU-TORQUE arms the monitor, publishes torque 0 Nm with enable off, and permits READY once gear, HV-ready, energy and thermal states are valid.
7. READY becomes available after the driver requests start; torque enable still requires a valid shift request and all interlocks.
   Illustrative timing budget: torque-path wake-to-ready <= 200 ms; full READY including precharge <= 1.2 s from start request. Detailed timing is in [working-concept.md](working-concept.md) section 4.

**Shutdown summary**

1. Torque is ramped to zero; torque enable and the independent safety enable are removed; the MCU receives the safe command.
2. Park lock is engaged if the vehicle is stationary according to the gear rules; HV remains until a safe stop or fault-shutdown condition is met.
3. SWC-VCU-ENERGY stops charging if active, requests contactor opening and verifies contactor-open/low bus voltage.
4. SWC-VCU-THERMAL performs after-run or hands over to the sleep keep-alive path; sleep is blocked while thermal conditions are pending.
5. Dem/NvM store DTC snapshots, SOC, trip energy, park-lock reference and update metadata; EcuM enters sleep with armed wake sources.
6. On crash input, torque cut and independent safety enable removal happen immediately, followed by HV shutdown and charging stop through SWC-VCU-ENERGY within the allocated FTTI; the event is latched and stored.

Detailed startup/shutdown sequences, mode transitions, timing budgets and state machines are in [working-concept.md](working-concept.md) sections 4-7.

## 6. Safety and Security

**Safety goals (illustrative, pending HARA per ISO 26262-3)**

| Safety goal | ASIL (illustrative) | Hazard context | Safe state | Primary mechanisms |
|---|---|---|---|---|
| SG-VCU-01 Avoid unintended acceleration or unintended drive torque | D | Torque differs from arbitration demand while driving | Torque command 0 Nm, enable off, independent safety enable de-asserted | Dual-path torque monitor, pedal plausibility, brake override, E2E torque command/feedback, lockstep + WdgM, independent safety enable |
| SG-VCU-02 Avoid unintended vehicle movement from gear or park state | C/D | Wrong direction enable, park lock release or unconfirmed park state | Torque disabled, park lock commanded to safe state, gear function locked | Selector plausibility, brake/accelerator/speed interlocks, redundant park lock feedback, current/time-limited actuator |
| SG-VCU-03 Avoid HV exposure, overcharge and over-temperature | C/D | HVIL open, isolation fault, contactor weld, overcharge or thermal event | Charging stopped, contactors requested open, HV not enabled, maximum safe cooling | HVIL/isolation monitoring, precharge/weld supervision, BMS limits, thermal derating and event coordination |
| SG-VCU-04 Avoid uncontrolled loss of drive torque at speed | B/C | Abrupt torque loss from inverter or thermal fault | Controlled limp-home/derate, driver warning, safe stop if capability is lost | Envelope limiting, staged thermal derating, MCU liveness supervision, limp-home mode |

The torque safety goal is decomposed (illustrative ASIL D = ASIL B(D) functional chain + ASIL B(D) independent monitoring chain) with separate cores/partitions, separate safety output stage, diverse algorithms and dependent failure analysis; the decomposition and the ASIL D safety path are shown in [architecture.md](architecture.md) section 5. The monitoring pattern follows the three-level E-Gas concept: functional level, independently specified function monitor that recalculates permissible torque, and controller-level monitoring (watchdog, lockstep, question-and-answer) ([iso26262.academy E-Gas](https://iso26262.academy/features/concepts/e-gas), accessed 2026-12-25). Illustrative FTTI budgets: torque safe-state 50 ms; HV shutdown 50-100 ms; park-lock confirmation 500 ms (see [architecture.md](architecture.md) section 5). Fault-tolerant time intervals, thresholds and reaction times are engineering assumptions to be confirmed by the safety concept and timing analysis.

**Safety mechanisms by layer**

- **Hardware:** lockstep cores, clock monitor, voltage monitor, memory ECC/parity, MPU, SBC window watchdog with independent clock, independent output stage for the safety enable and actuator enables.
- **Software:** AUTOSAR WdgM (alive, deadline, logical supervision); memory and timing protection; startup and periodic BIST; safe computation patterns; E2E-protected inter-SWC and bus communication; plausibility and range checks; safe defaults on every output.
- **System:** independent torque monitor with actual-torque comparison; BMS and MCU cross-checks; selector/park-lock feedback redundancy; HVIL discrete/BMS cross-check; fail-safe thermal defaults; limp-home and safe-stop paths; driver warnings and telltales (`REQ-BODY-SYS-028` cross-domain pattern).
- **Process:** ISO 26262 development for safety elements ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25); SOTIF considerations for ADAS request arbitration and pedal misapplication per ISO 21448 ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25).

**Cybersecurity**

- **Engineering baseline:** ISO/SAE 21434 risk management ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25), UNECE R155 CSMS and UNECE R156 SUMS context ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system), accessed 2026-12-25), and ISO 24089 for software updates ([ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).
- **Secure boot and HSM:** bootloader, application and calibration integrity verified at boot and before enabling torque/HV outputs; keys and certificates stored in HSM-protected memory; production debug locked.
- **Message security:** AUTOSAR E2E on torque, gear and HV safety frames; SecOC/MAC on critical CAN FD frames where the vehicle architecture requires it; TLS and firewall for DoIP/diagnostic access; authenticated charging session interface (SECC) and authenticated remote gear/park requests.
- **Diagnostic security:** SecurityAccess (0x27) and/or Authentication (0x29) for protected services and routines; session and speed/vehicle-state preconditions; rate limiting; security event logging.
- **OTA:** signed update packages, A/B or rollback-capable update, preconditions in Park/standstill, RXSWIN reporting; see section 7.
- **Threat analysis:** the full trust-boundary diagram and threat control table are in [architecture.md](architecture.md) section 9. The baseline controls are engineering assumptions pending the project TARA.

## 7. Diagnostics and Update

**UDS services (ISO 14229-1:2026, over CAN FD ISO-TP and DoIP)**

| Service | Purpose in ECU-PTW-VCU | Access / notes |
|---|---|---|
| 0x10 DiagnosticSessionControl | Default, extended and programming sessions | Session transitions gated by safety conditions (no active torque/HV enable during programming) |
| 0x11 ECUReset | Hard/soft reset | Only in safe state; torque and HV outputs go to safe default |
| 0x14 ClearDiagnosticInformation | Clear DTCs | Security access and no active fault |
| 0x19 ReadDTCInformation | Read DTC, status, snapshot/freeze frame and extended data | Read-only; used for torque, HV, charge, gear and thermal faults |
| 0x22 ReadDataByIdentifier | Read SOC, voltages, temperatures, torque monitor status, gear/park state, actuator feedback, software version, RXSWIN, DTC counters | Read-only; protected identifiers require security access |
| 0x23 ReadMemoryByAddress | Read calibration/measurement memory | Security access required; production restrictions |
| 0x27 SecurityAccess | Seed-key challenge for protected services | Rate-limited; failed attempts logged |
| 0x28 CommunicationControl | Enable/disable normal and network management communication | Only in safe state (for example flashing or storage) |
| 0x29 Authentication | Certificate-based authentication where supported | Alternative/complement to 0x27 per ISO 14229-1:2026 |
| 0x2E WriteDataByIdentifier | Write variant coding, configuration and small data | Security access, integrity check and safe vehicle state required |
| 0x2F InputOutputControlByIdentifier | Actuator test (pump, valve, fan, park lock, compressor/PTC) | Security access, Park/standstill, time limit, fail-safe restore |
| 0x31 RoutineControl | Torque monitor self-test, HV precharge test, park lock calibration, charging self-test, actuator tests | Security access and preconditions; result recorded |
| 0x34 RequestDownload, 0x36 TransferData, 0x37 RequestTransferExit | Bootloader/OTA software download | Programming session, SecurityAccess, unlocking sequence; signature checked before activation |
| 0x3E TesterPresent | Keep diagnostic session alive | Standard S3 timing |
| 0x85 ControlDTCSetting | Disable/enable DTC storage for service/development | Security access, safe state |
| 0x87 LinkControl | Baud rate / link transition for programming | Only during programming session |

**DTC classes** (specific codes and freeze-frame definitions are listed in [working-concept.md](working-concept.md) section 8; codes are illustrative):

| DTC class | Typical faults | Detection owner | Default reaction / warning |
|---|---|---|---|
| Torque path | Pedal plausibility, brake override conflict, torque monitor trip, actual torque deviation, E2E torque frame failure, MCU liveness loss | SWC-VCU-TORQUE | Zero torque, safety enable off, telltale/warning, DTC freeze frame |
| HV and battery | BMS timeout/E2E, HVIL open, isolation fault, precharge timeout, contactor weld, SOC/SOH plausibility | SWC-VCU-ENERGY | Stop charging, contactors open request, power limits zero, warning |
| Charging | CP/PP loss, PLC/SECC timeout, OBC/charger fault, over-temperature, authentication failure | SWC-VCU-ENERGY | Stop charging, warning, session logging |
| Gear and park lock | Selector plausibility/timeout, interlock conflict, shift inhibit event, park lock actuator fault, position mismatch, unintended release | SWC-VCU-GEAR | Torque disabled, safe park command, gear lockout, warning |
| Thermal | Coolant/refrigerant sensor failure, pump/valve/fan/compressor/PTC fault, over-temperature, network loss of thermal data, thermal runaway alarm | SWC-VCU-THERMAL | Fail-safe actuator defaults, conservative derating, warning, event latch |
| Communication and E2E | Bus-off, message timeout, E2E CRC/counter/data-ID errors, NM sleep/wake anomalies | BSW + SWC E2E wrappers | Conservative limits or safe fallback per interface |
| ECU internal | Watchdog/lockstep/clock/voltage faults, NvM/configuration corruption, self-test failure | BSW/WdgM/EcuM | Reset or safe state; torque/HV disabled |
| Security | Failed authentication/security access, unauthorized remote request, security event | DCM + gateway/HPC + SWCs | Reject request, rate limit, log event |

Diagnostic conventions follow the repository diagnostics pages: [UDS services](../../book/03-platform/diagnostics/uds-services.md) and [DTC and Dem](../../book/03-platform/diagnostics/dtc-and-dem.md). Dem events use debounce, aging and healing; freeze-frame data includes vehicle speed, gear, torque demand/actual, HV state, temperatures, supply voltage and fault-specific counters.

**Diagnostic communication**

- **CAN FD:** UDS over ISO-TP ([ISO 15765-2:2024](https://www.iso.org/standard/84211.html)), with CAN FD transport and flow control; normal and extended sessions; S3 timing.
- **Ethernet:** DoIP (ISO 13400-2:2019, [ISO 13400-2:2019](https://www.iso.org/standard/74785.html)) through the gateway, with TLS/firewall as configured; used for high-bandwidth diagnostics, logging and OTA.
- **End-of-line (EOL):** actuator tests, park lock calibration, HV precharge test, torque monitor self-test, variant coding with security access; test results stored in NvM.

**Update (OTA) path**

- **Update channel:** OTA packages arrive through the connectivity/gateway path and are applied through the ECU bootloader/programming session (or a UCM-based update if the vehicle architecture selects one). Flash is divided into bootloader, application and calibration areas with an A/B or spare-bank scheme where the memory budget allows; rollback to the previous valid image is supported on failed verification or failed post-update self-test.
- **Security and integrity:** packages are signed and verified in the HSM before activation; calibration and software versions are reported as RXSWIN/software identifiers for UNECE R156 and ISO 24089 traceability; debug and programming access requires authentication.
- **Preconditions:** vehicle in Park and standstill, HV off/open contactors, charging inactive, 12 V supply stable or supported by the DC-DC, no active safety fault, and vehicle-level OTA permission granted; the driver is informed and the vehicle is inhibited from driving during activation.
- **Post-update:** boot, run self-tests (RAM/ROM/clock, monitor, HV and gear checks), verify calibration integrity; a failed self-test triggers rollback and a DTC; successful update stores the new version and clears the programming session.
- **Timing (illustrative):** programming-mode entry within 5 s of tester request; verification of a 16 MB image within 2 s; activation and self-test within 1 s after reset. These values are engineering assumptions for the working concept and must be validated with the selected flash bootloader and HSM.

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements and Scenarios |
|---|---|---|---|
| [SWC-VCU-TORQUE](swcs/SWC-VCU-TORQUE.md) | Torque arbitration, envelope limiting, E2E torque command, dual-path monitoring, safe torque cut, regen blend | REQ-VCU-TORQUE-001..018; SCN-VCU-TORQUE-001..013; UC-VCU-TORQUE-001..006; IF-VCU-TORQUE-001..015 | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-SYS-027; SCN-BODY-SYS-020, SCN-BODY-SYS-021, SCN-BODY-SYS-027 |
| [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md) | BMS state, power/regen limits, HV precharge/contactors, HVIL/isolation reaction, charging coordination, range, DC-DC | REQ-VCU-ENERGY-001..018; SCN-VCU-ENERGY-001..013; UC-VCU-ENERGY-001..006; IF-VCU-ENERGY-001..021 | REQ-BODY-SYS-001, REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-BODY-SYS-023; SCN-BODY-SYS-001, SCN-BODY-SYS-006, SCN-BODY-SYS-023 |
| [SWC-VCU-GEAR](swcs/SWC-VCU-GEAR.md) | Shift-by-wire gear selection, interlocks, park lock control and feedback, shift plausibility, gear safe state | REQ-VCU-GEAR-001..016; SCN-VCU-GEAR-001..013; UC-VCU-GEAR-001..006; IF-VCU-GEAR-001..012 | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-SYS-028; SCN-BODY-SYS-020, SCN-BODY-SYS-021, SCN-BODY-SYS-028 |
| [SWC-VCU-THERMAL](swcs/SWC-VCU-THERMAL.md) | Battery/e-drive/cabin thermal loops, pump/valve/fan/compressor/PTC control, derating requests, defrost priority, thermal-event coordination | REQ-VCU-THERMAL-001..018; SCN-VCU-THERMAL-001..013; UC-VCU-THERMAL-001..006; IF-VCU-THERMAL-001..017 | [REQ-BODY-CLI-001, -004, -006, -007, -008, -010](../../book/02-domains/body/03-functions/climate-control.md), REQ-BODY-SYS-001, REQ-BODY-SYS-020; SCN-BODY-CLI-001..005, SCN-BODY-SYS-001, SCN-BODY-SYS-020 |

Cross-domain traces: torque arbitration and ESC/ADAS interventions are aligned with the powertrain domain torque categories (`REQ-PWT-TRQ-001`, `REQ-PWT-TRQ-002`, `REQ-PWT-SAF-001`, `SCN-PWT-TRQ-001`, `SCN-PWT-TRQ-002`, `SCN-PWT-PED-001`, illustrative per [powertrain README](../../book/02-domains/powertrain/README.md)); HV/battery/charging and thermal traces use the corresponding powertrain categories (`REQ-PWT-BMS-001`, `REQ-PWT-CHG-001`, `REQ-PWT-THM-001`, `REQ-PWT-SAF-003`, `SCN-PWT-BMS-001`, `SCN-PWT-CHG-001`, `SCN-PWT-HV-001`, `SCN-PWT-INV-001`, `SCN-PWT-PWR-001`, illustrative). The complete matrix (SWC requirement -> upstream source -> scenario -> test) is in [requirements-trace.md](requirements-trace.md).

## 9. Open Questions

1. Which HARA results confirm the illustrative ASIL allocations (ASIL D torque, ASIL C/D gear and HV, ASIL B/C thermal)? What are the confirmed FTTIs and safety goals?
2. Which MCU class and safety architecture are selected (AURIX TC3x versus TC4x; core count, lockstep coverage, HSM, SBC/PMIC)? What memory and flash partition budget is available for OTA A/B?
3. Is the independent torque-path safety enable a dedicated hardware pin to the inverter, a second independent CAN FD message, or both? What is the MCU/inverter-side timeout and safe reaction?
4. Which AUTOSAR E2E profiles, data IDs and SecOC requirements apply to each CAN FD/Ethernet safety frame with MCU, BMS, ADAS and ESC?
5. What is the ownership split for HV precharge, contactor closure and isolation monitoring between the VCU, BMS and OBC/SECC (including the exact HVIL discrete path)?
6. Is the park lock actuator VCU-controlled (H-bridge) or a smart LIN actuator with its own controller? What is the mechanical retention behaviour on power loss?
7. Does the thermal function run in the VCU or in a dedicated thermal ECU? What is the coolant/refrigerant topology (heat pump, chiller, valve count, refrigerant type), and how is compressor/PTC ownership split between the body HVAC control unit ([climate control](../../book/02-domains/body/03-functions/climate-control.md)) and the VCU thermal coordinator?
8. Which charging communication stack and authentication policy apply ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), Plug and Charge, certificate handling), and who owns charging wake/sleep (VCU or OBC)?
9. What is the cybersecurity baseline for remote gear/park control, SecOC on CAN FD, DoIP TLS/firewall and security event reporting, based on the project TARA?
10. In a future zonal/central-compute architecture, should the torque and safety monitor move to a central safety island? What interface changes would that require?

## 10. References and Reality Cross-Check

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| The VCU is the supervisory controller of an electrified powertrain, coordinating torque, HV, charging, thermal management and diagnosis | [E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit) (summarises Bosch VCU duties; accessed 2026-12-25); [AUTOSAR AI Powertrain](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) (accessed 2026-12-25) | Matches the powertrain domain README scope; the exact split between VCU, BMS, MCU, OBC and TCU is OEM-specific (engineering assumption) |
| A torque error can cause unintended acceleration, so VCUs are developed to ISO 26262 and suppliers cite ASIL D support | [E-Mobility Academy - VCU](https://emobility.academy/article/vehicle-control-unit); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25) | ASIL D support is a vendor capability claim; the ASIL for a specific item comes from its HARA. Our ASIL values are illustrative baselines |
| The three-level E-Gas monitoring concept (functional level, independent function monitor, controller-level monitoring with question-and-answer) is reused for torque safety | [iso26262.academy - E-Gas](https://iso26262.academy/features/concepts/e-gas) (accessed 2026-12-25); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | The E-Gas concept was published for electronic throttle control; adapting it to an electric powertrain torque path is an engineering assumption and needs project-specific FMEA/DFA |
| AUTOSAR E2E protection uses CRC, alive counter and data ID and detects corruption, repetition, loss, delay and masquerade | [AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf); [AUTOSAR SWS E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [E-Mobility Academy E2E](https://emobility.academy/ev-projects/autosar-e2e-protection) (accessed 2026-12-25) | Profile numbers, data IDs and CRC widths must be selected per signal and bus; not fixed in this page |
| AURIX TC3x/TC4x family devices target safety-critical automotive applications and are ASIL-D-capable | [Infineon AURIX TC3x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx); [Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x) (accessed 2026-12-25) | Vendor claims; part selection, lockstep coverage and safety manuals are open questions. Memory/current values on this page are illustrative |
| AUTOSAR Classic is used for deterministic, E2E-protected powertrain safety ECUs; mixed-critical multicore powertrain controllers are published | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [MDPI Modelling 2021](https://www.mdpi.com/2673-3951/2/4/38) (accessed 2026-12-25) | The specific core/task partitioning in this page is an illustrative baseline |
| Battery thermal management is safety- and performance-relevant; battery charging performance is temperature-dependent | [Applied Thermal Engineering 2023](https://doi.org/10.1016/j.applthermaleng.2023.122035); [Energy 2021](https://doi.org/10.1016/j.energy.2021.121652) (accessed 2026-12-25) | Thresholds and derating stages on this page are illustrative calibration data |
| Regenerative braking must be coordinated with friction braking and battery limits; SOC estimation is a BMS responsibility | [MDPI Energies 2025 regen review](https://doi.org/10.3390/en18102422); [Energy Reports 2021 SOC review](https://doi.org/10.1016/j.egyr.2021.08.113) (accessed 2026-12-25) | Detailed regen blend and SOC algorithms are not repeated here; the VCU consumes BMS state and limits |
| Shift-by-wire requires electrical fault tolerance because the selector has no mechanical linkage | [SAE 2007-01-1309](https://doi.org/10.4271/2007-01-1309) (accessed 2026-12-25) | Park lock actuator design and mechanical retention are configuration-specific (assumption) |
| Remote/digital charging and vehicle control interfaces fall under ISO/SAE 21434 and UNECE R155/R156 cybersecurity and software-update requirements | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system) (accessed 2026-12-25) | The controls listed are a baseline; the project TARA, CSMS and SUMS define the final evidence |
| In China, GB 38031-2025 requires a thermal-event alarm no later than 5 minutes after the cell thermal-runaway trigger | [GB 38031-2025 preview](https://www.chinesestandard.net/PDF.aspx/GB38031-2025); [powertrain domain README](../../book/02-domains/powertrain/README.md) (accessed 2026-12-25) | Secondary summary of the standard; the alarm is generated by the BMS, and the VCU executes cooling, isolation and warning requests |

### References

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
12. ISO - ISO 26262-3:2018 Concept phase. https://www.iso.org/standard/68385.html
13. ISO - ISO 26262-6:2018 Product development at the software level. https://www.iso.org/standard/68388.html
14. ISO - ISO 26262-9:2018 ASIL-oriented and safety-oriented analyses. https://www.iso.org/standard/68391.html
15. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html
16. ISO - ISO 21448:2022 Road vehicles - Safety of the intended functionality. https://www.iso.org/standard/77490.html
17. ISO - ISO 14229-1:2026 Unified diagnostic services - Part 1: Application layer. https://www.iso.org/standard/87962.html
18. ISO - ISO 15765-2:2024 Diagnostic communication over CAN - Part 2. https://www.iso.org/standard/84211.html
19. ISO - ISO 13400-2:2019 Diagnostic communication over Internet Protocol - Part 2. https://www.iso.org/standard/74785.html
20. ISO - ISO 11898-2:2026 CAN - Part 2: High-speed physical medium attachment sublayer. https://www.iso.org/standard/90697.html
21. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
22. ISO - ISO 16750-2:2023 Environmental conditions and testing for electrical and electronic equipment - Part 2: Electrical loads. https://www.iso.org/standard/76119.html
23. ISO - ISO 16750-4:2023 Part 4: Climatic loads. https://www.iso.org/standard/77580.html
24. ISO - ISO 24089:2023 Road vehicles - Software update engineering. https://www.iso.org/standard/77796.html
25. ISO - ISO 17987-1:2025 Road vehicles - Local Interconnect Network (LIN) - Part 1. https://www.iso.org/standard/85125.html
26. UNECE R155 - Cyber security and cyber security management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system
27. UNECE R156 - Software update and software update management system. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update-management-system
28. Infineon - AURIX TC3x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx
29. Infineon - AURIX TC4x 32-bit TriCore microcontroller family. https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x
30. E-Mobility Academy - Vehicle Control Unit (VCU) in EVs Explained. https://emobility.academy/article/vehicle-control-unit
31. E-Mobility Academy - AUTOSAR End-to-End (E2E) Protection for Safety-Relevant Signals. https://emobility.academy/ev-projects/autosar-e2e-protection
32. iso26262.academy - E-Gas Monitoring Concept. https://iso26262.academy/features/concepts/e-gas
33. MDPI Modelling 2(4):38 (2021) - Software Architecture Modeling of AUTOSAR-Based Multi-Core Mixed-Critical Electric Powertrain Controller. https://www.mdpi.com/2673-3951/2/4/38
34. Applied Thermal Engineering (2023) - A review on thermal management of battery packs for electric vehicles. https://doi.org/10.1016/j.applthermaleng.2023.122035
35. Energy (2021) - A review on thermal management of lithium-ion batteries for electric vehicles. https://doi.org/10.1016/j.energy.2021.121652
36. MDPI Energies 18(10):2422 (2025) - Regenerative Braking Systems in Electric Vehicles: A Comprehensive Review. https://doi.org/10.3390/en18102422
37. Energy Reports 7 (2021) - A review on online state of charge and state of health estimation for lithium-ion batteries in electric vehicles. https://doi.org/10.1016/j.egyr.2021.08.113
38. SAE International 2007-01-1309 - Mechatronics for "Shift by Wire" - A Technical Challenge. https://doi.org/10.4271/2007-01-1309
39. GB 38031-2025 preview - Electric vehicles traction battery safety requirements. https://www.chinesestandard.net/PDF.aspx/GB38031-2025
40. ISO - ISO 15118-20:2022 Road vehicles - Vehicle to grid communication interface - Part 20. https://www.iso.org/standard/77845.html
