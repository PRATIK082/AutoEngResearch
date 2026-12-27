# ECU-BD-SCM-D Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-d.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SCM-D` is the **driver-seat control function**: a logical ECU deployed as a persistent per-seat smart edge ECU on LIN/CAN FD to `ZCU-FL` with high-current motor/heater harnesses terminating inside the seat [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 12]. It owns multi-axis position adjustment (fore/aft, height, recline, cushion tilt), CRC-protected memory profiles with key-linked recall and easy entry/exit, seat-axis obstruction reversal, massage/lumbar/ventilation actuators, closed-loop seat heating with independent hardware thermal cut-off, and exterior mirror memory link via `ECU-BD-MIRROR` / `ZCU-FL`.

1. **Boot and profile integrity.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-SCM-D-MEM` loads every tracked axis position and configured memory profile from CRC + sequence-counter-protected double-buffered NVM; corrupt or absent data rejects the profile, retains the last valid profile, inhibits automatic recall and sets a Dem DTC (`REQ-BODY-SEAT-004`).
2. **Command authority.** CAN FD I-PDUs from `HPC-CENTRAL` / `ECU-BD-BCM` and LIN switch frames are checked by SecOC (MAC + freshness) at PduR and E2EXf (CRC/counter/Data-ID) at RTE [Ref 2, Ref 3]; local seat switches are debounced 20 ms *(illustrative)* and always retain manual override authority.
3. **Manual axis drive with bounded travel.** `SWC-SCM-D-MOTION` drives the selected axis while the local switch or validated HMI request is active, stops within 100 ms *(illustrative)* on release, enforces calibrated soft stops and end limits, and limits simultaneous axes to the current budget (`REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`).
4. **Obstruction reversal.** Motor current above a position-dependent reference combined with a Hall pulse-rate drop triggers stop, calibrated reversal (up to 20 mm or 2 s *(illustrative)*), de-energisation and Dem report within the local safety task (`REQ-BODY-SEAT-003`).
5. **Memory recall and easy entry/exit.** Automatic positioning executes only at vehicle speed zero with no active manual switch input; any manual switch, obstruction, invalid position feedback or loss of vehicle-stationary status aborts within 100 ms *(illustrative)*; mirror profile recall is coordinated over CAN FD / LIN (`REQ-BODY-SEAT-005`).
6. **Comfort actuators and thermal safety.** `SWC-SCM-D-COMFORT-DIAG` regulates cushion/backrest heater zones by PWM using NTC feedback, removes power within 1 s *(illustrative)* on NTC open/short/over-temperature or current anomaly with an independent hardware thermal cut-off, and bounds massage/lumbar/ventilation duty cycle, run time and pressure (`REQ-BODY-SEAT-006`..`008`).
7. **Sleep, wake and cold-crank shedding.** Wake-capable on LIN dominant pulse (250 us–5 ms, normative [Ref 6]), local switch and CAN FD partial networking; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 11]; `ShedCommand` drops massage, ventilation and heater before position-retention supervision.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SCM-D` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Seat-axis obstruction reversal and heater hardware thermal cut-off close locally inside the seat module; no separate central safety ECU [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Multi-axis H-bridges, NTC/heater high-side drivers, memory potentiometers/Hall acquisition and LIN/CAN transceivers stay inside the seat harness [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; per-seat ECUs persist in production [Ref 12, Ref 13]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Profile user association, comfort choreography and OTA campaign orchestration remain on `HPC-CENTRAL`; the seat module executes authenticated numeric targets and maintains local safety limits. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-FL` reset cannot hot-swap seat motor/heater power stages to another ZCU without duplicated high-current drivers; last safe position is retained locally [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy seat binaries may persist during phased migration; no new SCM-D function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` logical allocation with a persistent driver-seat edge ECU on LIN/CAN FD; high-current heater and motor harnesses terminate inside the seat [catalogue baseline; Ref 12, Ref 13]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core, SBC watchdog and multi-channel H-bridge / high-side driver stage *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise) with SecOC + E2EXf for `SeatPosCmd`, `MemoryProfile`, `SeatHeatCmd`, `ShedCommand`; LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 bytes, enhanced checksum for signal frames and classic checksum for `0x3C`/`0x3D` [Ref 5, Ref 6]; UDSonLIN NAD 0x01–0x7D physical, 0x7E functional single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture [Ref 7]; 24 V `VAR-CVAN-001` uses code E 10–32 V. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 11]; LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 14]; E-22 outputs withstand >= 3× nominal for 30 min at `Tmax` [Ref 14]. Retrofit of the 01c < 1–2 mA module allocation to µA class is required [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | Heater NTC limit 65 °C *(illustrative, OEM-calibrated)* with hardware thermal cut-off independent of software [Ref 7]; H-bridge junction derate at 110 °C / cut-off at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 7], so CISPR 25, ISO 11452 and UN R10 apply separately. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for motion supervision, obstruction reversal and heater over-temperature; ASIL A for memory integrity and recall interlocks in canonical `REQ-BODY-SEAT-004`/`005` [Ref 7]; ISO/SAE 21434 TARA-driven SecOC freshness and authenticated calibration *(assumption)* [Ref 3, Ref 15]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SCM-D` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 4-axis manual + 2 memory profiles, no massage, single-zone heater | `SWC-SCM-D-MEM` reduced profile map; `SWC-SCM-D-COMFORT-DIAG` gates massage/lumbar channels off |
| `VAR-PSUV-001` (premium SUV) | 8-axis power + memory, massage, lumbar, ventilation, heated cushion/backrest, mirror link | Full memory/axis/thermal matrix with coordinated `ECU-BD-MIRROR` recall |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced seat-frame motors, simplified comfort | 24 V eFuse trip curve, ISO 16750-2 code E qualification, comfort channels gated by coding |

### 1.5 Diagram — logical and physical driver-seat topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL and ECU-BD-BCM"] -->|"CAN FD SecOC and E2EXf"| ZFL["ZCU-FL and SCM-D edge ECU"]
  SW["Local seat switches and memory buttons"] -->|"LIN 2.2A or discrete"| ZFL
  KEY["Key profile or PEPS credential"] -->|"CAN FD authenticated"| ZFL
  ZFL --> MOT["Fore-aft height recline cushion tilt H-bridges"]
  ZFL --> HEAT["Seat cushion and backrest heater high-side"]
  ZFL --> MASS["Massage lumbar and ventilation actuators"]
  ZFL --> SEN["Hall potentiometer and NTC feedback"]
  ZFL -->|"CAN FD SeatPosStatus MirrorProfile"| MIR["ECU-BD-MIRROR and ZCU-FL"]
  ZFL -->|"UDSonLIN 0x3C 0x3D"| DIAG["Diagnostic tester via ZCU-FL"]
```

### 1.6 Diagram — power path, obstruction loop and thermal cut-off topology

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["Seat eFuse groups motor heater comfort"]
  EFUSE --> SBC["SBC watchdog and wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms motion and 10 ms comfort tasks"]
  MCU -->|"Dual-inverted enable"| HB["Axis H-bridges"]
  KL30 --> HB
  SHUNT["Motor current shunt and Hall edges"] -->|"Independent current comparator"| CUT["Hardware axis cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Stop reverse up to 20 mm or 2 s"| HB
  CUT --> HB
  NTC["Cushion and backrest NTC"] --> ADC["ADC plausibility monitor"]
  ADC --> MCU
  NTC -->|"Independent hardware thermal comparator"| HCO["Hardware heater cut-off"]
  HCO --> HEAT["Heater high-side MOSFETs"]
  SRS["ECU-CH-SRS and ECU-BD-BCM state"] -->|"CAN FD E2E speed and crash"| MCU
```

Traces: `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-007`, `REQ-BD-SF-002`.

---
