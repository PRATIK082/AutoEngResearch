# D1 — Powertrain & Propulsion Domain Engineering Detail

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [SDV architecture overview](../sdv-architecture-overview.md) · [Canonical ECU master catalogue](../ecu-master-catalogue.md) · [User ECU derivation trace](../user-ecu-derivation-trace.md) · [SoC and compute platforms](../soc-and-compute-platforms.md) · [Protocol and stack matrix](../protocol-and-stack-matrix.md) · [Zonal allocation matrix](../zonal-allocation-matrix.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md)

**Scope:** ALL 20 canonical `ECU-PT-*` IDs from the [master catalogue](../ecu-master-catalogue.md) §2. Every numeric threshold, ASIL, FTTI, latency, power, current, bus-load and memory value in this page is *(illustrative)* or *(assumption)* unless traced to a cited standard or public datasheet; per-row markers denote the status of each engineering target pending OEM HARA, thermal testing and calibration.

---

## 1. Domain thesis and variant envelope

Powertrain is the deterministic torque and energy core of the vehicle. In the four-zone + triple-HPC topology of the [overview](../sdv-architecture-overview.md), the SDV consolidation pressure is high (engine, transmission, exhaust and fuel I/O sit physically near the front of the vehicle) but the **safety real-time core stays local**: torque production, inverter commutation, HV contactor control and battery protection remain on `EDGE-LOCAL` ASIL-D electronics with independent power, clock and hardware monitoring. Only low-FTTI, high-channel-count auxiliaries move into zone controllers (`ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX`, `ECU-PT-FUEL`), and cross-vehicle energy/thermal optimisation moves to a virtual partition on `HPC-CENTRAL` (`ECU-PT-TMS`). `ECU-PT-VCU` is explicitly `SHARED`: primary torque arbitration executes on an ASIL-D local MCU while `HPC-CENTRAL` supplies drive-mode/energy policy and `ECU-CH-ESC` retains final stability truncation authority (see [domains/02-chassis-braking-dynamics.md](./02-chassis-braking-dynamics.md)).

Four powertrain variants are covered by one canonical ID set, instantiated per vehicle derivative:

| Variant | Active canonical roles | Dormant / merged roles | Notes |
|---|---|---|---|
| ICE | `ECM`, `TCM` or `PCM`, `FIC`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `SSS`, `VCU` | `BMS`/`CMU`/`HV-JB`/`MCU`/`ISG`/`EAXLE` absent; `TMS` coolant-only | OBD-II / ISO 15031 emissions diagnostics in addition to UDS |
| HEV / PHEV | `ECM`, `TCM`/`PCM`, `HCU`, `ISG`, `BMS`, `CMU`, `HV-JB`, `MCU`, `VCU`, exhaust set | `EAXLE` optional; `SSS` absorbed by `HCU` | Dual-energy torque arbitration; engine start/stop handled by `ISG` |
| BEV | `MCU`, `EAXLE`, `BMS`, `CMU`, `HV-JB`, `VCU`, `TMS`, `AWD` | `ECM`, `FIC`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `SSS`, `HCU`, `ISG` absent | Regen torque split with `ECU-CH-ESC`; ISO 15118 gateway in `BMS` |
| SDV zonal derivative | Same safety core as above, with auxiliaries hosted on `ZCU-FR/RL/RR` and `TMS` on `HPC-CENTRAL` | Supplier-specific black-box algorithms retained behind secured gateways (placement gate G5) | OTA A/B slots, signed calibration, service-oriented SOME/IP energy API |

**Placement gate rationale.** Applying G1–G5 from the [overview](../sdv-architecture-overview.md): anything with an actuator closed loop below 20 ms FTTI *(illustrative)* or an HV isolation/safety consequence stays on an edge ASIL-D MCU (G1); regional solenoid, valve and pump I/O with 50–300 ms response *(illustrative)* migrates to the nearest ZCU (G2); supervisory thermal and energy policy belongs on `HPC-CENTRAL` (G3); torque and regen arbitration are split between `ECU-PT-VCU` and chassis/central supervisors (G4); certified injector and inverter algorithms remain in dedicated supplier ECUs to avoid recertification (G5).

---

## 2. Per-ECU derivation and allocation table (all 20 D1 canonical IDs)

Host, SoC class and ASIL values are aligned with the [master catalogue](../ecu-master-catalogue.md) §2; ASIL entries are *(illustrative)* pending OEM HARA. "Components" names the physical BOM and software units that make each ID derivable and testable.

| ID | Role | Physical host | SoC class | Components | Bus / stack | Safety | Placement rationale |
|---|---|---|---|---|---|---|---|
| `ECU-PT-ECM` | Engine control: air-path, ignition, torque indication | `EDGE-LOCAL` | AURIX TC3x/TC4x | Crank/cam Hall & inductive inputs, MAF/MAP, knock, wideband lambda, ECT/IAT, electronic throttle, coil/injector drivers, HSM, PMIC, CAN FD transceiver | CAN FD, AUTOSAR CP, UDS, SecOC | ASIL-D *(illustrative)* | G1/G5: crank-synchronous ignition and torque calculation require hard real-time and certified engine algorithm reuse |
| `ECU-PT-TCM` | Transmission control: shift, clutch, hydraulic pressure | `EDGE-LOCAL` | AURIX TC3x | Input/output speed sensors, clutch position, oil temp/pressure, TFT solenoid drivers, mechatronic H-bridges, watchdog | CAN FD, AUTOSAR CP, UDS | ASIL-D *(illustrative)* | G1/G5: shift torque intervention and clutch safety are tightly coupled to engine/inverter timing |
| `ECU-PT-PCM` | Merged engine + transmission controller variant (`WEB-A3`) | `EDGE-LOCAL` | AURIX TC4x | Combined ECM/TCM I/O, shared crank and turbine speed inputs, unified torque model, single HSM and PMIC, redundancy supervisor | CAN FD, AUTOSAR CP, UDS | ASIL-D *(illustrative)* | G1: cost/space consolidation variant where ECM and TCM ASIL-D SWCs share one certified MCU with FFI |
| `ECU-PT-BMS` | HV battery master: SOC/SOH, contactors, charge limits | `EDGE-LOCAL` | AURIX / S32K3 | Master MCU, HVIL loop, current shunt/Hall sensor, insulation monitor (IMD), main/precharge contactor drivers, pyrofuse interface, CMU daisy-chain transceiver, ISO 15118 gate | CAN FD, ISO 15118-2/-20 gate, UDS, SecOC | ASIL-D *(illustrative)* | G1: contactor opening, isolation fault and overcharge protection cannot depend on Ethernet or ZCU availability |
| `ECU-PT-HCU` | Hybrid supervisory control: engine/motor split, e-start | `EDGE-LOCAL` | AURIX TC3x | Torque-split arbiter, ISG/ECM/MCU interfaces, 48 V / HV DC-DC control line, engine restart state machine, fuel-cut supervisor | CAN FD, AUTOSAR CP | ASIL-D *(illustrative)* | G1/G4: hybrid torque blending must remain deterministic if `HPC-CENTRAL` is unavailable |
| `ECU-PT-MCU` | Traction inverter and motor control | `EDGE-LOCAL` | AURIX TC4x + gate driver | SiC/IGBT power module, 6-channel gate driver with DESAT/UVLO/desaturation shutdown, phase current/voltage sensors, resolver/encoder I/F, DC-link capacitor, active discharge, lockstep safety monitor, HVIL | CAN FD, ISO 26262 safety path, E2E | ASIL-D *(illustrative)* | G1: commutation and fault shutdown live in the microsecond-to-low-millisecond domain *(assumption)*, isolated from zone buses |
| `ECU-PT-TC` | Turbocharger / boost actuation | `ZCU-FR` | S32K3 | Wastegate or VNT actuator driver, boost pressure/temperature sensor, compressor speed input, LIN/CAN FD transceiver | LIN 2.2A / CAN FD | ASIL-B *(illustrative)* | G2: front bay I/O aggregation on `ZCU-FR`; boost control tolerance in the 50–300 ms range *(illustrative)* |
| `ECU-PT-FIC` | Fuel injection control (standalone variant) | `EDGE-LOCAL` | AURIX TC3x | Peak-and-hold injector drivers, rail pressure sensor, high-pressure pump PWM, fuel temperature, current-profile feedback, injector cutoff relay | CAN FD, injector drivers, UDS | ASIL-D *(illustrative)* | G1/G5: injection timing and fuel-cut safe state are engine-synchronous and supplier-certified |
| `ECU-PT-EGR` | Exhaust gas recirculation control | `ZCU-FR` | S32K3 | EGR valve stepper/DC motor, EGR differential pressure and temperature sensors, cooler bypass actuator | LIN / CAN FD | ASIL-B *(illustrative)* | G2: near-engine I/O on `ZCU-FR`; emissions closure supervises from `ECM` over CAN FD |
| `ECU-PT-TMS` | Supervisory thermal management (`USER-09` split) | `HPC-CENTRAL` | S32G / HPC partition | Coolant-loop state machine, battery/cabin/PT heat demand arbiter, pump/fan/valve setpoint generator, thermal model; local loops are `ECU-EN-*` in D6 | SOME/IP, CAN FD gateway, AUTOSAR AP | ASIL-B *(illustrative)* | G3: cross-domain optimisation across cabin, battery and powertrain requires central state, not zone-local logic |
| `ECU-PT-SSS` | Start-stop system control (ICE/HEV) | `EDGE-LOCAL` | AURIX TC3x | Starter relay / ISG crank request, battery SOC/voltage and temperature guards, clutch/neutral/gear interlocks, restart timer | CAN FD | ASIL-D *(illustrative)* | G1: restart readiness and crank termination are safety-relevant and must not wait on HPC scheduling |
| `ECU-PT-VCU` | Vehicle control unit: torque & energy arbitration | `EDGE-LOCAL` | AURIX TC4x | Dual-channel pedal sensor acquisition, plausibility monitor, drive-mode state machine, torque splitter, regen allocator, HPC energy-policy interface, ESC stability-truncation input | CAN FD, SOME/IP, E2E | ASIL-D *(illustrative)* | G1/G4: primary ASIL-D arbiter on local MCU; `HPC-CENTRAL` policy and `ECU-CH-ESC` truncation are supervisor channels |
| `ECU-PT-SCR` | Exhaust aftertreatment / DEF dosing | `ZCU-RR` | S32K3 | Upstream/downstream NOx sensors, DEF dosing pump and injector, exhaust temperature probes, DPF differential pressure, catalyst thermal model | CAN FD / LIN | ASIL-B *(illustrative)* | G2: rear exhaust I/O terminates in `ZCU-RR`; dosing commands are gated by `ECM` torque and exhaust temperature |
| `ECU-PT-AEX` | Active exhaust valve / flap control | `ZCU-RR` | S32K3 | Flap actuator H-bridge, flap position sensor, exhaust back-pressure and temperature guard, LIN slave interface | LIN | QM / ASIL-A *(illustrative)* | G2: low-criticality comfort/acoustic actuator with hardware temperature inhibit; no propulsion authority |
| `ECU-PT-AWD` | AWD coupling and torque vectoring differential | `EDGE-LOCAL` | AURIX TC3x | Front/rear coupling clutch, left/right vectoring clutches, clutch temperature model, yaw-rate/IMU input from `ECU-CH-VDC`, current drivers | CAN FD | ASIL-D *(illustrative)* | G1: yaw-stabilising torque vectoring requires deterministic closed loop with chassis dynamics |
| `ECU-PT-ISG` | Integrated starter generator (`DERIVED`) | `EDGE-LOCAL` | AURIX TC3x + SiC inverter | Belt-driven or integrated BSG machine, 48 V / HV SiC inverter, resolver, crank/boost/regen torque controller, active discharge | CAN FD | ASIL-D *(illustrative)* | G1: cranking and e-boost transients require local real-time current control and safe stop |
| `ECU-PT-CMU` | Battery cell monitoring slave, n-pack (`DERIVED`) | `EDGE-LOCAL` (pack-mounted) | Battery monitor AFE | Multi-cell voltage ADC, NTC temperature channels, passive/active balancing switches, cell-open/short detection, galvanic isolation, IsoSPI/daisy-chain | IsoSPI / daisy-chain CAN | ASIL-D *(illustrative)* | G1: cell overvoltage/overtemperature detection is the primary HV safety sensor and cannot be centralised |
| `ECU-PT-HV-JB` | HV junction box / PDU controller (`DERIVED`) | `EDGE-LOCAL` | S32K3 + HV contactor driver | Main +/- contactors, precharge contactor and resistor, pyrofuse, HVIL loop, HV fuses, DC-link voltage/current sense, 12 V LV supply monitor | CAN FD, HVIL | ASIL-D *(illustrative)* | G1: contactor state and HVIL must be hardware-verified independent of ZCU or Ethernet |
| `ECU-PT-FUEL` | Fuel pump / supply module (`DERIVED`) | `ZCU-RL` | S32K3 | Brushless in-tank pump, PWM motor drive, fuel-level sender, pressure regulator, dry-run/over-temp protection | LIN / PWM | ASIL-B *(illustrative)* | G2: rear-left tank I/O aggregation; fuel pressure demand comes from `ECM`/`FIC` over the powertrain CAN FD channel |
| `ECU-PT-EAXLE` | Dual-motor / eAxle coordinator (`DERIVED`) | `EDGE-LOCAL` | AURIX TC4x | Two `ECU-PT-MCU` command interfaces, axle torque split optimiser, differential lock control, thermal derate, independent safety watchdog | CAN FD, E2E | ASIL-D *(illustrative)* | G1/G4: cross-motor torque coherence and plausibility must be supervised locally with independent clock/power monitoring |

**Host naming note.** `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` and `SAFETY-ISLAND` follow the [architecture overview](../sdv-architecture-overview.md) and [zonal allocation matrix](../zonal-allocation-matrix.md). The `SAFETY-ISLAND` label is reserved for chassis/restraint ECUs in D2; D1 safety electronics are physically local edge ECUs with equivalent independent supply and monitoring.

---

## 3. Domain architecture

The diagram separates the ASIL-D deterministic control core from zonal I/O and central supervisory compute. All inter-ECU safety-relevant signals are duplicated with E2E protection, and HV contactor/IMD signals have hard-wired paths to `ECU-PT-BMS` and `ECU-PT-HV-JB`.

```mermaid
flowchart TD
  subgraph DRV["Driver and vehicle inputs"]
    PED["Dual pedal sensors and drive mode switch"]
    DRVCOND["Drive conditions: gear, speed, grade, ambient temp"]
  end
  subgraph CORE["Deterministic ASIL-D edge core"]
    VCU["ECU-PT-VCU torque and energy arbitration"]
    BMS["ECU-PT-BMS SOC SOH and charge limits"]
    CMU["ECU-PT-CMU cell monitors n-pack"]
    HJB["ECU-PT-HV-JB contactors precharge HVIL"]
    MCU["ECU-PT-MCU traction inverter"]
    EAX["ECU-PT-EAXLE dual-motor coordinator"]
    ECM["ECU-PT-ECM / PCM engine control"]
    TCM["ECU-PT-TCM transmission control"]
    HCU["ECU-PT-HCU hybrid split"]
    ISG["ECU-PT-ISG starter generator"]
    FIC["ECU-PT-FIC injection control"]
    SSS["ECU-PT-SSS start-stop"]
    AWD["ECU-PT-AWD torque vectoring"]
  end
  subgraph ZONES["Zonal I/O aggregation"]
    ZFR["ZCU-FR: TC, EGR"]
    ZRL["ZCU-RL: FUEL"]
    ZRR["ZCU-RR: SCR, AEX"]
  end
  subgraph CENTRAL["Central supervision"]
    HPC["HPC-CENTRAL: ECU-PT-TMS thermal strategy"]
    ESC["ECU-CH-ESC / VDC stability truncation"]
  end
  subgraph ACT["Physical plant"]
    HVBAT["HV battery pack and HV bus"]
    WHEELS["Drive wheels and axles"]
    ENGINE["ICE combustion air and exhaust path"]
    THERMAL["Pumps fans valves and coolant loops"]
  end
  PED --> VCU
  DRVCOND --> VCU
  VCU -- "CAN FD torque command E2E" --> ECM
  VCU -- "CAN FD torque command E2E" --> HCU
  VCU -- "CAN FD torque command E2E" --> MCU
  VCU -- "CAN FD torque command E2E" --> EAX
  HCU -- "CAN FD split request" --> ISG
  HCU -- "CAN FD split request" --> ECM
  ECM -- "CAN FD indicated torque" --> TCM
  ECM -- "CAN FD inject and air-path command" --> FIC
  ECM -- "CAN FD start request" --> SSS
  VCU -- "CAN FD coupling request" --> AWD
  ESC -- "CAN FD stability torque limit" --> VCU
  ESC -- "CAN FD stability torque limit" --> AWD
  HPC -- "SOME/IP energy and thermal policy" --> VCU
  HPC -- "SOME/IP setpoints" --> ZFR
  HPC -- "SOME/IP setpoints" --> ZRL
  HPC -- "SOME/IP setpoints" --> ZRR
  BMS <-- "IsoSPI daisy-chain cell data" --> CMU
  BMS -- "HVIL and contactor drives" --> HJB
  HJB -- "HV DC link" --> MCU
  HJB -- "HV DC link" --> ISG
  HVBAT -- "HV and isolation sense" --> BMS
  BMS -- "CAN FD power limits" --> VCU
  MCU --> EAX
  EAX --> WHEELS
  ECM --> ENGINE
  ISG --> ENGINE
  ZFR -- "LIN / CAN FD" --> ENGINE
  ZRR -- "LIN / CAN FD" --> ENGINE
  ZRL -- "LIN / PWM" --> ENGINE
  HPC -- "CAN FD gateway valve and pump requests" --> THERMAL
```

---

## 4. Component and BOM inventory

The inventory is organised by subsystem so that hardware requirements (`HWE.1–HWE.3`) and spare-part/obsolescence analysis can be traced per canonical ID. Quantities and ratings are *(illustrative)* for a single vehicle derivative.

| Subsystem | Component classes | Representative quantity *(illustrative)* | Key ratings / constraints *(illustrative)* | Owning IDs |
|---|---|---|---|---|
| Safety MCUs | TriCore-class ASIL-D MCU with lockstep, HSM, rich timer/CAN FD | 8–11 units | 12 V ... 5 V/3.3 V supplies, -40...125 C junction *(illustrative)* | `ECM`, `TCM`, `PCM`, `BMS`, `HCU`, `MCU`, `FIC`, `SSS`, `VCU`, `AWD`, `ISG`, `EAXLE` |
| Zone MCUs | Arm Cortex-M class ASIL-B MCU with LIN/CAN FD | 5 units | Low quiescent current, wake on CAN/LIN *(illustrative)* | `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `HV-JB` |
| Battery AFE | Cell-monitor AFE with balancing and galvanic IsoSPI | 4–12 slaves per pack *(assumption)* | 6–18 cells per AFE, cell voltage measurement accuracy in the millivolt class *(illustrative)* | `CMU`, supervised by `BMS` |
| Power electronics | SiC/IGBT inverter modules, gate drivers, DC-link film capacitors | 1–3 inverters | HV bus class 400 V or 800 V *(illustrative)*; DESAT/UVLO/over-current hardware trip | `MCU`, `ISG`, `EAXLE`, `HV-JB` |
| HV distribution | Main/precharge contactors, pyrofuse, HVIL connectors, shaft/shunt current sensor, IMD | 1 HV junction box | Contactor weld detection by contact voltage plausibility; isolation threshold per ISO 6469 / regional rule | `BMS`, `HV-JB` |
| Engine / aftertreatment sensors | Crank/cam, MAF/MAP, knock, wideband lambda, ECT/IAT, NOx, exhaust temp, DPF differential pressure | 15–25 sensors *(illustrative)* | SENT or analog ratiometric interfaces; EMC-hardened harness | `ECM`, `FIC`, `TC`, `EGR`, `SCR` |
| Actuator drivers | Injector peak-and-hold, throttle, wastegate/VNT, EGR stepper, DEF dosing, fuel pump PWM, coolant pumps | 12–20 drivers *(illustrative)* | Current-regulated outputs with short-to-battery/ground diagnostics | `ECM`, `FIC`, `TC`, `EGR`, `SCR`, `AEX`, `FUEL`, `TMS` |
| Communications | CAN FD transceivers with partial networking, LIN transceivers, 100/1000BASE-T1 PHY, ISO 15118 PLC/ETH front-end | Per-ECU + gateway | Bus load target below 60 percent nominal *(illustrative)* | All D1 IDs |
| Power supply | 12 V / 48 V PMIC, eFuse, cold-crank hold-up capacitor, independent safety rail | Per-ECU | Cold-crank down to 6 V *(illustrative)*; reset supervision with window watchdog | All D1 IDs |

---

## 5. Signal, protocol and stack matrix

| Interface | Physical / standard | Representative signals and services *(illustrative)* | Cycle / latency *(illustrative)* | Protection |
|---|---|---|---|---|
| Powertrain CAN FD (PT-CAN) | ISO 11898-1, 500 kbit/s arbitration / 2 Mbit/s data *(illustrative)* | `PT_VCU_TorqueCmd`, `PT_MCU_ActualTorque`, `PT_BMS_PowerLimits`, `PT_ECM_IndicatedTorque`, `PT_TCM_GearActual`, `PT_HVJB_ContactorState`, `PT_AWD_CouplingReq` | 2–10 ms cycle; torque command timeout 20 ms *(illustrative)* | E2E Profile 4/11 CRC + live counter, message timeout, SecOC on gateway boundary |
| Chassis interface CAN FD | ISO 11898-1, 2 Mbit/s data *(illustrative)* | `CH_ESC_StabilityTorqueLimit`, `CH_VDC_YawRate`, `CH_PED_PedalTravel` from D2 | 2–5 ms *(illustrative)* | E2E Profile 4, dual-channel plausibility in `VCU` |
| Zonal LIN / CAN FD | LIN 2.2A (ISO 17987) 19.2 kbit/s; CAN FD 500 kbit/s *(illustrative)* | `TC_WastegatePos`, `EGR_ValvePos`, `SCR_DefDosing`, `AEX_FlapPos`, `FUEL_PumpDuty` | 20–100 ms *(illustrative)* | LIN checksum + frame counter; supervision timeout in ZCU |
| IsoSPI / cell daisy-chain | Galvanically isolated serial link *(illustrative)* | `CMU_CellV[1..N]`, `CMU_CellTemp[1..M]`, balancing state, AFE fault flags | 10–50 ms per pack scan *(illustrative)* | CRC, packet counter, chain-break detection |
| ZCU ↔ HPC service bus | 100/1000BASE-T1, TSN 802.1Qbv/Qci/AS, SOME/IP + SOME/IP-SD | `PT.TmsSetpoints`, `PT.EnergyPolicy`, `PT.DriveModeState`, `VCU.TorqueArbitrationStatus` | 10–50 ms supervisory *(illustrative)* | VLAN separation, MACsec on backbone, E2E for safety-related payloads |
| HVIL discrete loop | Hard-wired 12 V loop with PWM coding *(assumption)* | `HVIL_Closed`, `HVIL_ContactorFeedback` | Hardware interrupt, < 10 ms detection *(illustrative)* | Dual path to `BMS` and `HV-JB`, independent of CAN FD |
| Charging interface | ISO 15118-2 / -20 via `ECU-EN-ISO15118` and `BMS` | Charge limits, SOC target, V2G/V2L authorization | Application-level seconds *(illustrative)* | TLS, PKI certificate chain, ISO/SAE 21434 TARA controls |
| Diagnostics | UDS ISO 14229-1 over DoIP ISO 13400 / CAN FD; OBD ISO 15031 (ICE) | `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x31`, `0x2E` | Workshop timing *(illustrative)* | SecurityAccess `0x27`, Authentication `0x29`, audit log |

---

## 6. Torque arbitration and control logic

`ECU-PT-VCU` computes the driver-requested wheel torque from dual redundant pedal channels, applies drive-mode and energy limits from `HPC-CENTRAL` and `ECU-PT-BMS`, then splits the request between combustion and electric paths. `ECU-CH-ESC`/`ECU-CH-VDC` may truncate torque at any time for stability; this truncation is hard-wired in priority above propulsion requests. The flowchart below shows the ordered gates that must pass before torque is released to `ECU-PT-MCU`, `ECU-PT-EAXLE`, `ECU-PT-ECM` or `ECU-PT-ISG`.

```mermaid
flowchart TD
  START["Read dual pedal channels and drive mode"] --> PLAUS["Pedal channels plausible within delta limit"]
  PLAUS -- "No" --> SAFE["Set torque zero and report pedal plausibility DTC"]
  PLAUS -- "Yes" --> READY["ReadyToDrive and HVIL closed"]
  READY -- "No" --> SAFE
  READY -- "Yes" --> BMSLIM["BMS discharge power and cell temperature limits valid"]
  BMSLIM -- "No" --> DERATE["Apply BMS power derate or inhibit"]
  BMSLIM -- "Yes" --> ESCLIM["ESC stability torque limit received and fresh"]
  ESCLIM -- "No" --> DERATE
  ESCLIM -- "Yes" --> EHPLIM["Thermal and HPC energy policy limits valid"]
  EHPLIM -- "No" --> DERATE
  EHPLIM -- "Yes" --> ARB["Arbitrate driver torque and regen split by variant"]
  ARB --> CHECK["All actuator feedback coherent and E2E counters valid"]
  CHECK -- "No" --> LIMP["Enter limp-home torque cap and isolate faulty path"]
  CHECK -- "Yes" --> CMD["Issue E2E protected torque commands to MCU EAXLE ECM ISG"]
  CMD --> MON["Monitor actual torque speed and phase current"]
  MON -- "Deviation beyond tolerance" --> LIMP
  MON -- "Within tolerance" --> START
  DERATE --> LIMP
```

Key logic conditions *(illustrative)*: pedal channel divergence > 5 percent of full scale for > 20 ms triggers torque zero; torque command message age > 20 ms triggers safe torque off; inverter phase-current deviation > 10 percent of request for > 5 ms triggers `ECU-PT-MCU` hardware trip; contactor weld is detected when commanded-open contactor voltage remains near DC-link voltage for > 100 ms. Regen torque is capped by `ECU-PT-BMS` charge power limit, cell temperature and `ECU-CH-ESC` yaw-stability margin, with friction-blend executed by the D2 brake ECUs.

---

## 7. Interaction sequence: torque request, regen blend and HV fault

```mermaid
sequenceDiagram
  participant DRV as Driver and pedal sensors
  participant VCU as ECU-PT-VCU
  participant HPC as HPC-CENTRAL
  participant ESC as ECU-CH-ESC
  participant BMS as ECU-PT-BMS
  participant JB as ECU-PT-HV-JB
  participant MCU as ECU-PT-MCU
  participant EAX as ECU-PT-EAXLE
  DRV->>VCU: Dual pedal channels and drive mode
  VCU->>HPC: Request energy policy and drive-mode confirmation
  HPC-->>VCU: SOME/IP policy and thermal budget
  VCU->>BMS: Request allowable discharge and regen power
  BMS-->>VCU: CAN FD limits with E2E CRC and counter
  VCU->>ESC: Request stability torque envelope
  ESC-->>VCU: CAN FD torque limit with E2E CRC and counter
  VCU->>MCU: E2E torque command front axle
  VCU->>EAX: E2E torque command rear axle
  MCU-->>VCU: Actual torque DC-link voltage and inverter temperature
  EAX-->>VCU: Actual axle torque and split status
  Note over BMS,JB: Inject HVIL open fault
  BMS->>JB: Hardware HVIL open and contactor open request
  JB-->>BMS: Contactor feedback and DC-link voltage decaying
  BMS->>VCU: CAN FD HV fault and discharge power zero
  VCU->>MCU: Safe torque off and active discharge command
  MCU-->>VCU: Torque zero confirmed and discharge active
  VCU->>ESC: Propulsion unavailable flag for friction braking handover
```

This sequence validates the G4 shared-logic property: no single HPC or zone scheduler can command drive torque without `VCU` plausibility and `ESC` truncation, and an HVIL event leads to torque zero and active discharge without waiting for an Ethernet round trip.

---

## 8. Operating modes and conditions

| Mode | Entry conditions | Active D1 functions | Exit / fallback |
|---|---|---|---|
| `OFF` | IG_OFF, quiescent timer elapsed, HV contactors open | `BMS`/`CMU` cell monitoring at low duty *(assumption)* | Wake on CAN FD / PEPS |
| `LV_BOOT` | 12 V wake, IG_ON or charge plug detected | All D1 MCUs boot, secure boot, E2E initialization, `HV-JB` self-test | Boot timeout → `SERVICE` or no-ready |
| `HV_PRECHARGE` | HVIL closed, insulation OK, `BMS` precharge enable | `HV-JB` precharge contactor, `MCU` DC-link rise monitoring | Precharge timeout or DC-link mismatch → `HV_FAULT_SAFE` |
| `READY` | Main contactors closed, torque path healthy, `VCU` ready-to-drive | Full D1 active set, `VCU` torque arbitration armed | Ready-to-drive revoked → `LV_BOOT` or `HV_FAULT_SAFE` |
| `DRIVE` | Gear D/R, pedal > 0, drive mode selected | `ECM`/`TCM`/`MCU`/`EAXLE`/`ISG`/`AWD`/`TMS` active per variant | Driver release → `READY`; fault → `LIMP_HOME` |
| `REGEN` | Deceleration demand, BMS charge power limit > 0, ESC stability OK | Regen torque split with friction blend via D2 | Battery full/cold → friction-only braking |
| `CHARGE` | Plug-in detected, ISO 15118 handshake, HVIL closed | `BMS` limits, `CMU` balancing, `TMS` battery thermal conditioning | Charge fault → contactor open |
| `LIMP_HOME` | Non-critical sensor/actuator fault, propulsion still safe | Reduced torque cap *(illustrative)*, fixed gear or single-motor operation | Hazard cleared and diagnostic reset → `READY` |
| `HV_FAULT_SAFE` | HVIL open, isolation fault, contactor weld, inverter DESAT, cell overtemperature | Contactors open, active discharge, torque zero, DTC freeze frame | Hardware reset and workshop diagnosis → `SERVICE` |
| `SERVICE` | Diagnostic session 0x10 0x03, workshop enable, HV de-energised | UDS routines, injector/inverter calibration, AFE balancing test | Exit diagnostic session → `OFF` / `LV_BOOT` |

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> LV_BOOT: Wake CAN FD or IG_ON
  LV_BOOT --> HV_PRECHARGE: HVIL closed and Isolation OK
  HV_PRECHARGE --> READY: DC-link voltage within window
  HV_PRECHARGE --> HV_FAULT_SAFE: Precharge timeout or mismatch
  READY --> DRIVE: Gear D or R and pedal demand
  READY --> CHARGE: Plug detected and ISO 15118 authorized
  DRIVE --> REGEN: Deceleration and BMS charge limit positive
  REGEN --> DRIVE: Accelerator demand positive
  DRIVE --> LIMP_HOME: Non-critical propulsion fault
  LIMP_HOME --> READY: Fault cleared and reset
  READY --> HV_FAULT_SAFE: HVIL open or cell fault or DESAT
  DRIVE --> HV_FAULT_SAFE: Critical inverter or contactor fault
  CHARGE --> HV_FAULT_SAFE: Isolation or charge handshake fault
  HV_FAULT_SAFE --> SERVICE: Workshop diagnosis and HV lockout
  SERVICE --> LV_BOOT: Service complete and HV re-enable
  READY --> OFF: IG_OFF and quiescent timer
```

---

## 9. Power and thermal budgets

All figures are *(illustrative)* engineering placeholders for a 12 V LV network with HV traction bus; they must be replaced by measured worst-case thermal and quiescent-current data per supplier part.

| ECU group | Typical steady 12 V power *(illustrative)* | Peak 12 V power *(illustrative)* | Quiescent 12 V current *(illustrative)* | Cooling path | Thermal constraint *(illustrative)* |
|---|---|---|---|---|---|
| `ECM` / `PCM` / `FIC` / `TCM` | 6–18 W | 30–45 W | 2–5 mA | Passive / engine-bay airflow | 105 C ambient class under-hood |
| `BMS` / `HV-JB` / `CMU` | 4–12 W | 25–40 W (contactor inrush) | 1–4 mA | Pack enclosure conduction | Cell temperature uniformity and IMD isolation |
| `MCU` / `ISG` inverter control electronics | 10–25 W | 45–70 W | 3–8 mA | Liquid-cold-plate baseplate | Gate-driver junction below 125 C *(illustrative)* |
| `EAXLE` / `AWD` / `VCU` / `HCU` | 5–15 W | 25–40 W | 2–5 mA | Chassis conduction / liquid loop | Derate above coolant setpoint |
| Zonal-hosted D1 (`TC`, `EGR`, `SCR`, `AEX`, `FUEL`) | 1–5 W per function | 10–20 W per function | Shared ZCU budget | ZCU heatsink | ZCU thermal budget shared with D4 body loads |
| `ECU-PT-TMS` on `HPC-CENTRAL` | Shared HPC partition | Shared HPC partition | HPC sleep state | HPC liquid / forced air | Partition CPU budget bounded by hypervisor |

Aggregate D1 quiescent contribution target is below 25 mA at 12 V across edge ECUs *(illustrative)*, coordinated by `ECU-EN-EFUSE` and `ECU-EN-PWR` in D6; HV-side quiescent drain is dominated by `CMU` and `BMS` sensing and is bounded by vehicle stand-time requirements *(assumption)*.

---

## 10. Functional safety and cybersecurity mechanisms

**ISO 26262 mechanisms.** ASIL-D D1 ECUs use dual-core lockstep or diverse redundant monitoring *(illustrative)*, independent window watchdogs, PMIC voltage/current supervision, clock monitoring, hardware E2E CRC/counter checks before torque actuation, and dual-inverted storage for safety enables (as required by the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) SWE.4 practice). Freedom from interference (FFI) between ASIL-D torque control and QM diagnostic/service tasks is provided by time/space partitioning in AUTOSAR CP and hardware memory protection where the merged `ECU-PT-PCM` hosts both engine and transmission SWCs. HV safety follows ISO 6469 series principles: contactor state plausibility, active discharge verification, insulation monitoring, and HVIL hard-wired interlock; cell monitoring AFE provides independent overvoltage/overtemperature trip paths in `ECU-PT-CMU` and `ECU-PT-BMS`. Braking/propulsion interaction is governed by the D2 safety island so that propulsion loss results in a defined friction-braking handover rather than an uncontrolled torque state.

**ISO/SAE 21434 and UNECE R155/R156 mechanisms.** Each D1 ECU with an external or gateway-reachable interface performs authenticated secure boot and stores keys in an HSM; CAN FD E2E and SecOC protect safety-relevant frames at zone gateways; diagnostic access uses UDS `0x27` SecurityAccess and `0x29` Authentication with security-event logging; `BMS` ISO 15118 identities and charging certificates are isolated from the torque-control partition; calibration and OTA packages are signed and installed into A/B slots with rollback under UNECE R156, and no propulsion calibration is flashable while `READY` or `HV_PRECHARGE` is active *(assumption)*.

---

## 11. Diagnostics: UDS services and DTC inventory

All D1 ECUs expose UDS (ISO 14229-1) over DoIP (ISO 13400) via the central gateway or CAN FD for legacy benches; ICE derivatives additionally expose ISO 15031 OBD-II services. Typical service availability *(illustrative)*: `0x10` DiagnosticSessionControl, `0x11` ECUReset, `0x14` ClearDiagnosticInformation, `0x19` ReadDTCInformation, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x29` Authentication, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl (injector trim, contactor test, AFE balancing), `0x3E` TesterPresent, `0x83`/`0x86` communication control for gateway isolation during flashing.

| DTC family *(illustrative)* | Owning ID(s) | Trigger condition | Safe reaction |
|---|---|---|---|
| `P0A80` pack degradation / cell imbalance | `ECU-PT-BMS`, `ECU-PT-CMU` | Cell delta exceeds calibrated threshold *(illustrative)* | Derate charge/discharge power, log freeze frame |
| `P0AA6` HV isolation fault | `ECU-PT-BMS` | IMD resistance below threshold *(illustrative)* | Open contactors, `HV_FAULT_SAFE` |
| `P0A93` inverter cooling fault | `ECU-PT-MCU`, `ECU-PT-EAXLE` | Coolant flow/temp out of range | Torque derate then safe stop |
| `P0300` misfire / combustion instability | `ECU-PT-ECM`, `ECU-PT-FIC` | Crank speed variation and lambda plausibility | Fuel-cut cylinder, limp-home |
| `P0299` boost under-target | `ECU-PT-TC`, `ECU-PT-ECM` | Boost actual below target over debounce window | Torque derate, wastegate safe position |
| `P0401` EGR flow insufficient | `ECU-PT-EGR` | Differential pressure vs commanded valve mismatch | EGR inhibit, emissions derate |
| `P20EE` SCR NOx conversion low | `ECU-PT-SCR` | Downstream NOx vs model exceeds limit | Dosing correction and torque derate |
| `U0100` lost communication with ECM / VCU | `ECU-PT-VCU`, `ECU-PT-TCM`, ZCUs | E2E timeout on PT-CAN | Safe torque off or limp-home |
| `U0293` lost communication with MCU / HV-JB | `ECU-PT-VCU`, `ECU-PT-BMS` | Absence of inverter or contactor status | Propulsion inhibit, active discharge |
| `P1Axx` pedal plausibility / E2E counter error | `ECU-PT-VCU` | Dual pedal divergence or CRC/counter failure | Torque zero, freeze frame |

---

## 12. Failure modes and safe state

| Failure mode | Detection mechanism | Safe state | Affected IDs |
|---|---|---|---|
| Pedal sensor divergence or stuck throttle | Dual-channel ratiometric comparison, inverse slope check | Torque zero, `LIMP_HOME` or `HV_FAULT_SAFE`, DTC | `VCU`, `ECM`, `MCU` |
| Inverter DESAT / short circuit / loss of phase current coherence | Gate-driver hardware trip, phase-current sum-check, DC-link derivative | Hardware gate inhibit + active discharge, contactor open by `BMS` | `MCU`, `ISG`, `EAXLE` |
| Cell overvoltage, overtemperature or open sense wire | `CMU` AFE comparator + `BMS` plausibility of cell sum vs pack voltage | Charge/discharge inhibit, contactor open | `CMU`, `BMS` |
| HVIL open or contactor weld | Hard-wired HVIL loop; contact voltage vs commanded state | Contactors open (if possible), pyrofuse on hard fault, torque zero | `BMS`, `HV-JB`, `MCU` |
| Insulation resistance below limit | IMD monitoring on HV bus relative to chassis | Traction inhibit, charging inhibit, service lockout | `BMS` |
| Torque command E2E CRC/counter failure or CAN FD bus-off | E2E check and bus-off recovery with bus quiescence | Safe torque off, fail-silent transmitter | `VCU`, `TCM`, `MCU`, `AWD` |
| Thermal runaway precursor (cell temp slope) | `CMU` temperature-slope and cell-delta model | Immediate charge/discharge stop, cooling request to `TMS`, driver warning | `CMU`, `BMS`, `TMS` |
| ZCU loss hosting `TC`/`EGR`/`SCR`/`AEX`/`FUEL` | ZCU heartbeat and actuator feedback timeout | Auxiliaries de-energised to passive-safe position; engine torque derate by `ECM` | `ZCU-FR/RL/RR`, `ECM` |
| `HPC-CENTRAL` loss | SOME/IP service timeout | `VCU` falls back to last valid local energy policy; thermal loop holds safe cooling demand | `VCU`, `TMS` |
| Cold-crank / low-voltage supply dip | PMIC undervoltage and hold-up capacitor monitor on `CRIT-3` rail *(assumption)* | Non-critical auxiliary load shed by `ECU-EN-EFUSE`; `VCU`/`BMS`/`MCU` hold safe state; no unintended torque or contactor chatter | All `EDGE-LOCAL` D1 ECUs, `ECU-EN-PWR`, `ECU-EN-EFUSE` |
| Signed calibration or OTA image rollback | A/B slot CRC, anti-rollback counter and secure-boot verification in HSM | Revert to last known-good calibration slot; propulsion inhibited until torque model and injector/inverter maps verify | `ECM`, `TCM`, `PCM`, `MCU`, `VCU`, `BMS`, `ECU-SY-OTA` |
| SecOC / MACsec freshness or key compromise on PT-CAN or service bus | Authentication failure counter and IDS alert from `ECU-SY-SEC` | Reject unauthenticated torque/power frames, fail-silent at gateway, rotate HSM session keys, latch security DTC | `VCU`, `BMS`, `HV-JB`, `MCU`, `ECU-NW-FW`, `ECU-SY-SEC` |

---

## 13. Use-case coverage across ICE, HEV, BEV and SDV

| Use case | ICE | HEV / PHEV | BEV | SDV zonal |
|---|---|---|---|---|
| Driver torque demand and plausibility | `VCU` → `ECM` → `FIC` | `VCU` → `HCU` → `ECM` + `ISG` | `VCU` → `MCU` + `EAXLE` | Same local core; policy from `HPC-CENTRAL` |
| Start-stop / engine restart | `SSS` + `ECM` | `HCU` + `ISG` | N/A | OTA-updatable calibration with rollback |
| Regenerative braking coordination | N/A | `HCU` + `ISG` limited | `VCU` + `BMS` + `MCU` + `ESC` | Shared arbitration with D2 brake blending |
| HV energisation and protection | N/A | `BMS` + `HV-JB` + `CMU` | `BMS` + `HV-JB` + `CMU` | Hardware HVIL independent of zone failover |
| Plug-in charging and V2L | N/A | `BMS` + ISO 15118 gate | `BMS` + ISO 15118 gate | Certificate/key management via D8 |
| Exhaust aftertreatment | `TC`, `EGR`, `SCR`, `AEX`, `FUEL` | Subset active in hybrid mode | N/A | Auxiliaries hosted on `ZCU-FR/RR/RL` |
| Thermal conditioning | `TMS` coolant loops | `TMS` + battery loop | `TMS` + battery chiller/heater | `ECU-PT-TMS` partition on `HPC-CENTRAL`, local loops in D6 |
| Torque vectoring / AWD | `AWD` mechanical coupling | `AWD` + rear e-motor | `EAXLE` + `AWD` | ASIL-D local, ESC stability supervision |
| Cold crank and start-off after low-voltage dip | `SSS` + `ECM` + `FIC` | `HCU` + `ISG` + `BMS` | `BMS` precharge + `MCU`/`EAXLE` ready check | `ECU-EN-EFUSE` sheds auxiliaries; `VCU` torque inhibit until rail recovery |
| Low-voltage recovery after 12 V jump-start | `LV_BOOT` secure boot and `ECM`/`TCM` relearn | `LV_BOOT` + `HV-JB` self-test | `HV_PRECHARGE` + `BMS` isolation re-check | Hold `HV_FAULT_SAFE` until IMD, HVIL and DC-link plausibility pass |
| Zone failover (`ZCU-FR/RL/RR` loss) | `TC`/`EGR`/`SCR`/`AEX`/`FUEL` passive-safe | Same | `SCR`/`AEX` passive-safe | `ECM`/`VCU` torque derate; no propulsion authority delegated to ZCU |
| OTA A/B rollback of torque or BMS calibration | Signed calibration revert to golden map | Same | Revert inverter/BMS limits slot | `ECU-SY-OTA`/`ECU-SY-UCM` block activation in `READY`/`HV_PRECHARGE` |
| Cyber incident on PT-CAN or charging certificate | SecOC reject, diagnostic lockout | Same + ISO 15118 certificate revocation | Same | `ECU-NW-FW`/`ECU-SY-SEC` quarantine; `BMS` inhibits HV enable |
| Diagnostics routing and workshop Isolation | UDS over CAN FD / DoIP via `ECU-NW-DIAG` | Same + hybrid DTC freeze frame | Same + HV interlock | `ECU-SY-DCM` routes to `BMS`/`MCU`; pyro/contactor tests require `SERVICE` and HV de-energised |
| Thermal derate and energy arbitration | `TMS` coolant/fan derate of `ECM`/`FIC` | `TMS` + `HCU` torque split | `BMS`/`TMS` charge/discharge limits to `VCU` | `ECU-EN-TSUP` arbitrates battery-first power limit; `VCU` caps torque and regen |

---

## 14. Open calibration items

1. **FTTI budget split** between `VCU` torque arbitration, `ESC` stability truncation and `MCU` hardware trip; confirm by HARA/FTA and worst-case timing analysis *(illustrative 10–20 ms)*.
2. **Pedal plausibility thresholds** (dual-channel delta, debounce, stuck-pedal detection) and driver warning/limp transition timing.
3. **Precharge resistor and contactor sizing**, including weld detection threshold and cold-temperature contact resistance envelope.
4. **BMS SOC/SOH estimator gains**, cell-delta derate curves, and AFE balancing strategy per cell chemistry and pack topology.
5. **Regen/friction blend boundary** with `ECU-CH-ESC` / `ECU-CH-BBW` including low-speed, low-temperature and ABS intervention handover.
6. **Torque split policy** for `PCM`, `HCU`, `EAXLE` and `AWD` under component derate and asymmetric axle adhesion.
7. **Cold-crank hold-up and quiescent current** targets per ECU and across the four-zone eFuse budget.
8. **Zonal I/O timing** for `TC`, `EGR`, `SCR`, `AEX` and `FUEL` when hosted on `ZCU-FR/RL/RR`, including ZCU load and thermal interference.
9. **Diagnostic thresholds and DTC debounce** per emissions regulation and OEM service strategy; calibration write protection in `READY`.
10. **SecOC / MACsec key rotation and A/B OTA window** for powertrain calibration without violating UNECE R156 availability rules.

---

## 15. Cross-domain interface handoffs and lifecycle contracts

All thresholds, rail budgets and timing budgets in this section are *(illustrative)* or *(assumption)* pending OEM HARA, thermal testing and network simulation. Signal, power, thermal, protocol and lifecycle handoffs are explicitly assigned so no D1 responsibility is left orphaned between zones and HPCs.

| Handoff class | Source → target | Interface and payload | Protection / safe default | Calibration backlog link |
|---|---|---|---|---|
| Deterministic torque / safety signal | `ECU-PT-VCU` → `ECU-CH-ESC`/`ECU-CH-VDC` and `ECU-PT-MCU`/`EAXLE` | PT-CAN FD `PT_VCU_TorqueCmd`, `PT_BMS_PowerLimits`, stability truncation `CH_ESC_StabilityTorqueLimit` at 2–10 ms *(illustrative)* | E2E Profile 4/11 CRC + counter; timeout < 20 ms → torque zero | Item 1, 2, 5 (FTTI split, pedal plausibility, regen blend) |
| Zonal auxiliary I/O | `ZCU-FR/RL/RR` → `ECU-PT-TC`/`EGR`/`SCR`/`AEX`/`FUEL` | LIN/CAN FD local solenoid, dosing, pump commands; ZCU aggregates to PT-CAN FD gateway | ZCU heartbeat + actuator feedback; loss → passive-safe positions and `ECM` torque derate | Item 9 (zonal I/O timing and interference) |
| Central policy / supervision | `HPC-CENTRAL` → `ECU-PT-VCU`, `ECU-PT-TMS` | SOME/IP `PT.EnergyPolicy`, `PT.DriveModeState`, `PT.TmsSetpoints` at 10–50 ms *(illustrative)* | MACsec + application counter; timeout → last valid local policy, cooling held | Item 6, 10 (torque split, OTA window) |
| Safety-island supervision | `ECU-CH-ESC`/`ECU-CH-BBW` → `ECU-PT-VCU`/`EAXLE` | Direct ASIL-D stability truncation and friction-blend availability over CH-CAN FD | E2E Profile 4; no Ethernet in the safety loop | Item 1, 5 |
| LV power and eFuse | `ECU-EN-EFUSE`/`ECU-EN-PWR`/`ECU-EN-IBS` → all D1 ECUs | `PWR-LV-CRITICAL` / `CRIT-3` unswitched rail, switched `PWR-ZCU-*`, `shed_level` signed commands | Independent critical rail; crank dip → shed auxiliaries, hold contactor and torque inhibit | Item 7 (cold-crank hold-up and quiescent current) |
| HV power and contactor | `ECU-PT-HV-JB`/`ECU-PT-BMS` → `ECU-PT-MCU`/`ISG`/`EAXLE` | HV DC link, HVIL hard-wired loop, precharge enable, active discharge request | Hardware HVIL independent of ZCU/Ethernet; fault → contactors open + torque zero | Item 3, 4 (precharge, contactor weld, BMS gains) |
| Thermal derate | `ECU-EN-TSUP`/`ECU-PT-TMS` → `ECU-PT-BMS`/`MCU`/`EAXLE`/`ECM` | Coolant setpoints, battery charge/discharge derate, inverter junction derate setpoints | Battery-first priority; over-temperature → torque/power cap then safe stop | Item 4, 5, 7 |
| OTA, diagnostics and security | `ECU-SY-OTA`/`ECU-SY-UCM`/`ECU-SY-DCM`/`ECU-SY-SEC` → D1 ECUs | Signed A/B calibration packages, UDS `0x22`/`0x2E`/`0x31`/`0x19` over DoIP/CAN FD, SecOC/MACsec key rotation, IDS events | Flash inhibited in `READY`/`HV_PRECHARGE`; failed signature or boot → slot rollback; audit log to `ECU-SY-DEM` | Item 9, 10 (DTC debounce, security rotation) |

**Lifecycle use-case contract.** Cold start and crank dip are handled on the unswitched critical rail with auxiliary shedding; low-voltage recovery re-runs `LV_BOOT` secure boot, `HV-JB` self-test and `BMS` isolation/HVIL verification before `HV_PRECHARGE`. Fail-silent and limp-home keep torque arbitration on `ECU-PT-VCU` with no ZCU or HPC authority; zone failover de-energises zonal auxiliaries without removing drive torque. OTA rollback and cyber incidents never leave a partially written torque or BMS calibration active, and diagnostics routing is bounded by `ECU-NW-DIAG` / `ECU-SY-DCM` allow-lists and HV de-energisation interlocks.

---

## Reality Cross-Check

- The 20 `ECU-PT-*` IDs are an architecture-level superset spanning ICE, HEV/PHEV, BEV and SDV derivatives; no single production vehicle implements all 20 simultaneously. Merging decisions (`ECM`+`TCM` → `PCM`; `SSS` absorbed by `HCU`; `FIC` absorbed by `ECM`) are documented in [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) and must be selected per platform.
- Keeping torque, inverter, HV contactor and cell-monitoring loops local while moving auxiliaries to zones is consistent with published zonal E/E guidance that powertrain has high zonal consolidation potential for I/O but retains deterministic real-time and ASIL-D constraints ([McKinsey zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute), accessed 2026-12-26; [Bandur et al., IEEE TVT 2021](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures), accessed 2026-12-26).
- All ASIL classifications, FTTI values, bus cycles, quiescent currents, power figures and temperatures in this page are engineering placeholders *(illustrative)* / *(assumption)* until confirmed by OEM HARA, supplier datasheets, bench thermal tests and vehicle calibration; see [SoC and compute platforms](../soc-and-compute-platforms.md) and [domain-vs-zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md) §5.4 on ASIL propagation when attaching safety sensors to a ZCU.
- CAN FD, LIN, UDS, DoIP, ISO 15118, AUTOSAR CP/AP, ISO 26262, ISO/SAE 21434, UNECE R155/R156 and IEEE 802.1 TSN are referenced as public standards; no proprietary organisation token or unpublished interface is used.

## References

1. ISO 26262:2018 (Road vehicles — Functional safety, Parts 1–12), especially Part 3 HARA/ASIL, Part 4 system design, Part 6 software safety mechanisms — [iso.org](https://www.iso.org/standard/68383.html) — accessed 2026-12-26.
2. ISO/SAE 21434:2021 (Road vehicles — Cybersecurity engineering) — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
3. ISO 14229-1 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD / CAN XL), ISO 17987 (LIN), ISO 15031 (OBD-II), ISO 15118-2/-20 (vehicle-to-grid communication), ISO 6469 (electrically propelled road vehicles safety specifications) — accessed 2026-12-26.
4. UNECE R155 (cybersecurity and CSMS) and R156 (software updates and SUMS) — [unece.org R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
5. AUTOSAR Classic Platform and Adaptive Platform specifications (RTE, SWC, Dem, SecOC, UCM, E2E protection) — [autosar.org](https://www.autosar.org/standards/) — accessed 2026-12-26.
6. Infineon AURIX TC3x / TC4x and NXP S32K3 / S32G / S32E / S32Z public product documentation (lockstep, HSM, safety island, CAN FD) — [infineon.com](https://www.infineon.com/cms/en/product/microcontroller/32-bit-tricore-microcontroller/) and [nxp.com](https://www.nxp.com/products/processors-and-microcontrollers/arm-microcontrollers/s32-automotive-platform) — accessed 2026-12-26.
7. McKinsey — Getting ready for next-generation E/E architecture with zonal compute — [mckinsey.com](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) — accessed 2026-12-26.
8. Bandur et al. — Making the Case for Centralized Automotive E/E Architectures, IEEE Transactions on Vehicular Technology, 2021 — [researchgate.net](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) — accessed 2026-12-26.
9. IEEE VTC 2021 Spring — Isolation of redundant and mixed-critical automotive applications — [doi.org](https://doi.org/10.1109/vtc2021-spring51267.2021.9448672) — accessed 2026-12-26.
10. [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [SDV architecture overview](../sdv-architecture-overview.md), [master catalogue](../ecu-master-catalogue.md) — accessed 2026-12-26.
