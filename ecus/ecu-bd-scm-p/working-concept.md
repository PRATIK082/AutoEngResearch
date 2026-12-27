# ECU-BD-SCM-P Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-p.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-p.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SCM-P` is the **front-passenger seat control function**: a logical ECU deployed as a persistent per-seat smart edge ECU on LIN/CAN FD to `ZCU-FR` with high-current motor/heater harnesses terminating inside the seat [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 12, Ref 13]. Beyond multi-axis adjustment, memory/massage and heating, it hosts the **front-passenger occupant classification sensing and reporting interface** to `ECU-CH-SRS` (vacant / child restraint / adult plus validity status), while airbag enable/suppress and belt-reminder decisions remain exclusively in the restraint controller (`REQ-BODY-SEAT-009`, FMVSS No. 208).

1. **Boot and profile integrity.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-SCM-P-POS` loads memory profiles and axis positions from CRC + sequence-counter-protected double-buffered NVM; corrupt data rejects the profile, retains last valid profile and inhibits automatic recall *(assumption)*.
2. **Command authority.** CAN FD I-PDUs from `HPC-CENTRAL` / `ECU-BD-BCM` are checked by SecOC (MAC + freshness) at PduR and E2EXf (CRC/counter/Data-ID) at RTE [Ref 2, Ref 3]; local passenger switches are debounced 20 ms *(illustrative)* with manual override always authoritative.
3. **Bounded axis motion and obstruction reversal.** Multi-axis H-bridges run in a 5 ms safety task with soft stops, current budget, dual-channel current/Hall plausibility and independent hardware comparator cut-off; obstruction triggers stop and calibrated reversal (up to 20 mm or 2 s *(illustrative)*) with Dem report.
4. **Occupant classification acquisition and reporting.** `SWC-SCM-P-OCCUP` conditions pressure/weight or capacitive sensing elements, classifies vacant / child restraint / adult, monitors sensor open/short and plausibility against seat position and belt/load signals, and transmits classification + validity over a dedicated E2E-protected interface to `ECU-CH-SRS` at 100 ms *(illustrative)*; any fault flags invalidity so the restraint controller adopts its default airbag strategy and illuminates the passenger airbag indicator (`REQ-BODY-SEAT-009`).
5. **Closed-loop heating and comfort.** `SWC-SCM-P-HEAT-DIAG` regulates cushion/backrest heater PWM via NTC feedback, removes power within 1 s *(illustrative)* on NTC fault/over-temperature using an independent hardware thermal cut-off, and bounds massage/lumbar/ventilation duty, run time and pressure.
6. **Safety separation and FFI.** Occupant classification reporting and motion/thermal protection are ASIL-B *(illustrative)* / ASIL A interlocks, while massage choreography is QM; ISO 26262-9 coexistence and freedom-from-interference schedules and memory partitions isolate QM runnables from safety runnables [Ref 7].
7. **Sleep, wake and shedding.** Wake-capable on LIN dominant pulse (250 us–5 ms, normative [Ref 6]), local switch and CAN FD partial networking; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 11]; `ShedCommand` drops massage/ventilation/heater before position supervision and classification reporting.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SCM-P` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Seat-axis obstruction reversal, heater hardware thermal cut-off and occupant-sensor plausibility close locally inside the passenger-seat edge node; airbag suppression authority remains in `ECU-CH-SRS` [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Multi-axis H-bridges, heater high-side drivers, occupant sensing electronics, NTC/potentiometer acquisition and LIN/CAN transceivers stay inside the seat harness [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; per-seat ECUs persist in production [Ref 12, Ref 13]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Profile association, comfort choreography and OTA campaign control stay on `HPC-CENTRAL`; the seat module executes authenticated numeric targets and reports raw classification with validity. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-FR` reset cannot hot-swap passenger-seat power or occupant sensing to another ZCU without duplicated hardware; `ECU-CH-SRS` must apply its default classification strategy on invalidity [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy seat/occupant binaries may persist during phased migration; no new SCM-P function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FR` logical allocation with a persistent passenger-seat edge ECU on LIN/CAN FD and a dedicated E2E-protected classification interface to `ECU-CH-SRS` [catalogue baseline; Ref 12, Ref 13]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core, SBC watchdog and multi-channel H-bridge / high-side driver stage *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise) with SecOC + E2EXf for position/heat/shed commands and E2E-protected `OccupancyState` + validity to `ECU-CH-SRS`; LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 bytes, enhanced checksum for signal frames and classic checksum for `0x3C`/`0x3D` [Ref 5, Ref 6]; UDSonLIN NAD 0x01–0x7D physical, 0x7E functional single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture [Ref 7]; 24 V `VAR-CVAN-001` uses code E 10–32 V. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 11]; LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 14]; E-22 outputs withstand >= 3× nominal for 30 min at `Tmax` [Ref 14]. Retrofit of 01c mA-class module allocation to µA class is required [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | Heater NTC limit 65 °C *(illustrative, OEM-calibrated)* with independent hardware thermal cut-off [Ref 8]; H-bridge junction derate at 110 °C / cut-off at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 7], so CISPR 25, ISO 11452 and UN R10 apply separately. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for motion, thermal protection and occupant classification reporting; ASIL A for memory/recall integrity in canonical `REQ-BODY-SEAT-004`/`005` [Ref 8]; occupancy classification governs FMVSS No. 208 airbag enable/suppress decisions, with provisional ASIL pending OEM HARA [Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SCM-P` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 4-axis manual + 2 memory profiles, no massage, single-zone heater, pressure-mat classification | `SWC-SCM-P-POS` reduced profile map; `SWC-SCM-P-HEAT-DIAG` gates massage off; `SWC-SCM-P-OCCUP` basic vacant/adult/child-restraint map |
| `VAR-PSUV-001` (premium SUV) | 8-axis power + memory, massage, lumbar, ventilation, dual-zone heater, capacitive + pressure occupant classification | Full position/thermal/classification plausibility matrix with SRS validity reporting |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced seat frame, simplified comfort, passenger airbag suppression per market coding | 24 V eFuse trip curve, ISO 16750-2 code E qualification, market-coded classification reporting to `ECU-CH-SRS` |

### 1.5 Diagram — logical and physical passenger-seat topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL and ECU-BD-BCM"] -->|"CAN FD SecOC and E2EXf"| ZFR["ZCU-FR and SCM-P edge ECU"]
  SW["Passenger seat switches and memory buttons"] -->|"LIN 2.2A or discrete"| ZFR
  ZFR --> MOT["Fore-aft height recline cushion tilt H-bridges"]
  ZFR --> HEAT["Cushion and backrest heater high-side"]
  ZFR --> MASS["Massage lumbar and ventilation actuators"]
  ZFR --> SEN["Hall potentiometer NTC and occupant sensing element"]
  ZFR -->|"Dedicated E2E OccupancyState and validity"| SRS["ECU-CH-SRS restraint controller"]
  ZFR -->|"UDSonLIN 0x3C 0x3D"| DIAG["Diagnostic tester via ZCU-FR"]
```

### 1.6 Diagram — power path, occupant interface and hardware cut-off topology

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["Seat eFuse groups motor heater comfort"]
  EFUSE --> SBC["SBC watchdog and wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms motion 10 ms thermal and occupancy tasks"]
  MCU -->|"Dual-inverted enable"| HB["Axis H-bridges"]
  KL30 --> HB
  SHUNT["Motor current shunt and Hall edges"] -->|"Independent current comparator"| CUT["Hardware axis cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  CUT --> HB
  OCC["Pressure and capacitive sensing element"] --> OCCADC["Plausibility and filtering"]
  OCCADC -->|"E2E protected 100 ms cycle"| SRSIF["Dedicated interface to ECU-CH-SRS"]
  SRSIF --> SRS["Airbag enable suppress default strategy and indicator"]
  NTC["Cushion and backrest NTC"] --> HCO["Independent hardware thermal comparator"]
  HCO --> HEAT["Heater high-side MOSFETs"]
  SRS -->|"Crash state CAN FD E2E"| MCU
```

Traces: `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009`, `REQ-BD-SF-002`.

---
