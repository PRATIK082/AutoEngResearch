# ECU-BD-SCM-P ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-p.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-p.md).

# ECU-BD-SCM-P — Seat Control Module — Passenger: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-SCM-P` · **Canonical name:** Seat Control Module — Passenger · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-B`, hosted in `ZCU-FR`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [sibling SCM-D dossier](./ecu-bd-scm-d.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B is the catalogue allocation, not a certified rating; canonical body requirements allocate ASIL A to passenger memory/recall integrity and ASIL B to travel limits, obstruction reversal, heater over-temperature and occupant classification reporting [Ref 8], so OEM HARA must confirm final ASIL. DTC hex codes, NADs, debounce values, task periods and sensor thresholds are *(illustrative)* unless quoted from a standard.

---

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

## 2. Use-Case Catalogue (6 `UC-SCMP-*`)

All ASIL tags, debounce values and budgets are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SCMP-01` | Manual multi-axis adjustment with soft stops | Passenger switch or valid HMI request, KL15 RUN | `SWC-SCM-P-POS` | QM / ASIL-B travel limits | Drive selected axis, stop within 100 ms on release, de-energise at calibrated soft stop | `UC-BD-06`, `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002` |
| `UC-SCMP-02` | Obstruction detection and reversal | Axis moving under manual or automatic control, current above reference with Hall rate drop | `SWC-SCM-P-POS` | ASIL-B *(illustrative)* | Stop, reverse up to 20 mm or 2 s, de-energise and report Dem event | `REQ-BODY-SEAT-003` |
| `UC-SCMP-03` | Occupant classification and SRS validity reporting | Pressure/weight or capacitive sensing, KL30 wake, E2E interface to `ECU-CH-SRS` | `SWC-SCM-P-OCCUP` | ASIL-B *(illustrative; provisional pending OEM HARA)* | Vacant / child restraint / adult + validity at 100 ms *(illustrative)*; sensor fault sets invalid so SRS adopts default strategy and airbag indicator | `REQ-BODY-SEAT-009`, FMVSS No. 208 [Ref 9] |
| `UC-SCMP-04` | Memory recall and easy entry/exit | Authenticated profile request, vehicle speed zero, no manual override | `SWC-SCM-P-POS` | ASIL-A profile integrity and interlock *(illustrative)* | CRC-checked profile replay, abort within 100 ms on switch/obstruction/speed loss | `UC-BD-06`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005` |
| `UC-SCMP-05` | Closed-loop seat heating and massage duty supervision | Heat or massage level request, NTC and current plausible | `SWC-SCM-P-HEAT-DIAG` | ASIL-B heater / QM massage *(illustrative)* | PWM regulation, hardware cut-off within 1 s on NTC fault/over-temp, bounded massage duty/run time | `REQ-BODY-SEAT-006`..`008` |
| `UC-SCMP-06` | Diagnostics, calibration and parked µA sleep | Authorised tester via DoIP/UDSonLIN or Terminal 15 OFF | `SWC-SCM-P-HEAT-DIAG` | QM / security-critical | `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` behind `0x27`/`0x29`, < 100 uA parked *(sourced target)*, deterministic wake | `UC-BD-12`, `REQ-BODY-SEAT-010`, `REQ-BODY-DOOR-026` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SCMP-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-FN-001` | SWE.1 | `**Implements**:` `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005` — the passenger-seat module shall bound axis travel to calibrated soft stops, reverse on obstruction (up to 20 mm or 2 s *(illustrative)*), store memory profiles with CRC + counter, and run automatic positioning only at speed zero with abort within 100 ms *(illustrative)* on manual input, obstruction or invalid feedback. | Prevent entrapment and unintended recall motion [Ref 8]. | ASIL-B / ASIL-A profile *(illustrative)* / P0 | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005` | HIL obstruction/abort matrix, bench end-stop and NVM corruption tests | `UC-SCMP-01`, `UC-SCMP-02`, `UC-SCMP-04` |
| `REQ-SCMP-FN-002` | SWE.1 | `**Implements**:` `REQ-BODY-SEAT-009` — the module shall classify the front passenger seat as vacant, child restraint or adult using its pressure/weight or capacitive element and transmit classification plus validity status to `ECU-CH-SRS` at 100 ms *(illustrative)*; on sensor, wiring or plausibility fault it shall set validity invalid so the restraint controller adopts its default airbag strategy and illuminates the passenger airbag indicator [Ref 9]. | Occupant classification governs passenger airbag enable/suppress and belt reminder; airbag decisions stay in `ECU-CH-SRS`. | ASIL-B *(illustrative; provisional pending OEM HARA)* / P0 | `REQ-BODY-SEAT-009`, FMVSS No. 208 [Ref 9] | Bench occupant-classification matrix, HIL interface fault injection, vehicle airbag-indicator test | `UC-SCMP-03` |
| `REQ-SCMP-FN-003` | SWE.1 | `**Implements**:` `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-008` — the module shall regulate cushion/backrest heaters by PWM using NTC feedback, remove power within 1 s *(illustrative)* on NTC fault or over-temperature with independent hardware cut-off, latch off until cool-down, and bound massage/lumbar/ventilation duty, run time and pressure. | Prevent occupant burn and comfort-actuator overheating [Ref 8]. | ASIL-B heater / QM comfort *(illustrative)* / P0 | `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-008` | Thermal-chamber runaway test, NTC fault injection, duty and stall bench test | `UC-SCMP-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-PT-001` | SYS.2 | Axis obstruction cut-off and reversal command shall execute within 100 ms *(assumption)*, heater power removal on NTC fault shall complete within 1 s *(illustrative)*, and occupant classification validity shall be reported to `ECU-CH-SRS` within 100 ms *(illustrative)* of a sensing fault, all local to the seat I/O island and independent of `HPC-CENTRAL` or Ethernet availability. | Bound local safety and restraint-interface reactions. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009`, `REQ-BD-PT-001` | HIL worst-case latency with Ethernet severed and sensor-fault injection | `UC-SCMP-02`, `UC-SCMP-03`, `UC-SCMP-05` |
| `REQ-SCMP-PT-002` | SWE.2 | `SWC-SCM-P-POS` shall run in a 5 ms cyclic safety task, `SWC-SCM-P-OCCUP` in a 10 ms task and `SWC-SCM-P-HEAT-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN 2.2A 19.2 kbit/s typical within 1–20 kbit/s, 20–100 ms slots and 150 ms frame timeout *(illustrative)* [Ref 5, Ref 6]. | Deterministic isolation of safety-relevant motion, classification and thermal tasks. | ASIL-B *(illustrative)* / P1 | `REQ-BD-PT-002`, `REQ-BD-PT-003` | WCET measurement, LDF static audit and schedule trace | `UC-SCMP-01`, `UC-SCMP-03`, `UC-SCMP-06` |
| `REQ-SCMP-PT-003` | NFR | Passenger-seat-module-attributable parked current shall meet < 100 uA at 12 V *(sourced target)* [Ref 11] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 14]. | Prevent battery discharge during parking while retaining classification wake. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BD-PT-004` | E-19 closed-circuit bench measurement after 2 h and 12 h soak | `UC-SCMP-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-SF-001` | SYS.1 | Safety Goal: prevent seat-motion entrapment, heater burn and invalid occupant classification going undetected under single-point faults; ASIL determined by OEM HARA, catalogue allocation ASIL-B *(illustrative)*, canonical memory/recall requirements ASIL A [Ref 8]. | ISO 26262 concept-phase safety goal from severity, exposure and controllability; FMVSS 208 occupant classification context [Ref 9]. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-SEAT-009` | HARA review, FTA and FMEDA sign-off | `UC-SCMP-02`, `UC-SCMP-03`, `UC-SCMP-05` |
| `REQ-SCMP-SF-002` | SYS.2 | TSR: dual-channel plausibility of axis current + Hall feedback, NTC plausibility + independent hardware thermal comparator, and occupant sensor range/plausibility checks shall enforce safe state = motor off / heater off / position held / `OccupancyValidity = INVALID` to `ECU-CH-SRS`; dual-inverted enables and SBC watchdog supervise outputs [D4 derivation](../domains/04-body-comfort-lighting.md) §5.2. | Independent hardware/software paths prevent single faults from defeating protection or masking an invalid classification. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009` | Fault injection on current shunt, Hall, NTC, occupant element and watchdog | `UC-SCMP-02`, `UC-SCMP-03`, `UC-SCMP-05` |
| `REQ-SCMP-SF-003` | SWE.1 | SSR: on E2E/SecOC rejection, NVM CRC failure, invalid position feedback, loss of vehicle-stationary status, supply out of range or LIN/CAN timeout (200 ms default *(illustrative)*), the module shall de-energise motion and comfort outputs, hold position, abort recall within 100 ms *(illustrative)* and report Dem immediately; classification validity shall never be forced to a favourable class on fault. | Fail-safe rather than fail-dangerous; ISO 26262-9 FFI between ASIL-B/A and QM massage runnables. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-010`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-SCMP-02`, `UC-SCMP-03`, `UC-SCMP-04`, `UC-SCMP-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-SE-001` | SYS.2 | CAN FD `SeatPosCmd`, `MemoryProfile`, `SeatHeatCmd`, `ShedCommand` and the `OccupancyState` interface shall carry E2EXf CRC/counter/Data-ID, with SecOC MAC + freshness on actuation and classification commands; replay, MAC mismatch or freshness rollback shall be rejected and logged without moving the seat or spoofing classification [Ref 2, Ref 3]. | Spoofed occupancy or unauthorised seat motion is a safety and security hazard. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-SEAT-009` | SecOC/E2E negative test with replayed and stale PDUs | `UC-SCMP-01`, `UC-SCMP-03` |
| `REQ-SCMP-SE-002` | SWE.1 | Protected UDS writes to memory profiles, travel limits, pinch thresholds, heater NTC calibration and occupant classification offsets shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM storage with anti-rollback counter [Ref 4, Ref 15]. | Block unauthorised calibration that could defeat protection or bias classification. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BODY-SEAT-010` | UDS authentication bypass test and signed-rollback test | `UC-SCMP-06` |
| `REQ-SCMP-SE-003` | SWE.2 | The module shall reject unauthenticated SOME/IP service offers, duplicate LIN NAD responses and unauthenticated UDSonLIN writes; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on UDSonLIN, CAN FD and service discovery | `UC-SCMP-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-DI-001` | SYS.2 | The passenger-seat function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` layers 5–7 and `Dem` event storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-SEAT-010`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-SCMP-06` |
| `REQ-SCMP-DI-002` | SWE.2 | Where LIN switch or actuator satellites are attached to the seat module, UDSonLIN segmented transport shall use `0x3C`/`0x3D` with classic checksum and unique NAD per responder [Ref 5, Ref 6]; `ZCU-FR` shall route backbone DoIP/UDS to the seat module as gateway and detect schedule starvation. | Reach seat-local LIN satellites behind a hierarchical gateway. | QM / P1 | `REQ-BD-DI-002`, [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10 | Multi-frame ZCU-to-seat-to-leaf gateway and starvation test | `UC-SCMP-06` |
| `REQ-SCMP-DI-003` | SWE.3 | DTCs shall store snapshot of battery voltage, ambient and heater-zone temperature, axis motor current, Hall/potentiometer position, NTC state, occupant element raw values and `OccupancyValidity`, and LIN/CAN node state for obstruction reversal, stall, heater fault, occupant sensor open/short or plausibility, memory NVM CRC failure and `U0140` lost communication *(DTC hex codes illustrative)*; `0x31` shall cover axis end-stop learning, occupant classification calibration and memory validation with checksummed NVM result [Ref 4, Ref 6]. | Traceable service root-cause and EOL occupant-sensor calibration [Ref 9]. | QM / ASIL-B *(illustrative)* / P2 | `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-010`, `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback and `0x31` EOL run | `UC-SCMP-03`, `UC-SCMP-05`, `UC-SCMP-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent axes, massage profiles and heater zones at a configuration gate rather than by unconditional software branching; invalid CRC defaults to safe coding with outputs off and conservative occupancy validity handling. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-SCMP-01`, `UC-SCMP-03`, `UC-SCMP-05` |
| `REQ-SCMP-CF-002` | SWE.2 | Axis travel envelopes, current budget, simultaneous-axis mask, memory profile count, occupant sensor type/threshold map, LDF and NAD tables shall be generated from canonical D4 variant data with CRC-protected calibration sets [Ref 5, Ref 6]. | Avoid over-travel, harness overload and mis-calibrated classification. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-SEAT-002`, `REQ-BODY-SEAT-009`, `REQ-BD-CF-002` | Calibration set audit and bus trace | `UC-SCMP-03`, `UC-SCMP-06` |
| `REQ-SCMP-CF-003` | SWE.3 | Market coding shall select FMVSS No. 208 / UN R16 / UN R94 occupant-classification reporting policy by data without forking safety mechanisms; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 7, Ref 9]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BODY-SEAT-009`, `REQ-BD-CF-003` | Market-coding regression and 24 V bench test | `UC-SCMP-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 little-endian payloads unless a service contract states otherwise, with `E2EXf` via RTE and SecOC MAC + freshness on position, memory, heater and shed commands [Ref 2, Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SCMP-01`, `UC-SCMP-04` |
| `REQ-SCMP-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with protected identifier, enhanced checksum for 2.x responders and payload counter on motion frames *(illustrative)*; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 5, Ref 6]. | Detect corrupted or stale switch/actuator data. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-SEAT-010`, `REQ-BD-IF-003` | LIN conformance and checksum/counter fault injection | `UC-SCMP-06` |
| `REQ-SCMP-IF-003` | SWE.1 | `OccupancyState` + `OccupancyValidity` shall be sent to `ECU-CH-SRS` over a dedicated E2E-monitored interface at 100 ms *(illustrative)* with E2E Profile 1/2; `SeatPosStatus`, `MemoryProfileStatus`, `SeatHeatStatus` publish on CAN FD event/20–100 ms; `VehicleSpeed` and `ShedCommand` timeout 300 ms *(illustrative)* aborts recall and holds safe state [Ref 3, Ref 8]. | Preserve restraint decision integrity and safe state on service loss. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-009` | Network fault injection and E2E status check to SRS HIL | `UC-SCMP-03`, `UC-SCMP-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMP-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 7]. | Electrical stress survival without unsafe seat motion or heater activation. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-010`, `REQ-BD-EN-001` | ISO 16750-2 lab qualification and functional status check | `UC-SCMP-02`, `UC-SCMP-03`, `UC-SCMP-06` |
| `REQ-SCMP-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 Part I E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 14]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 7]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC chamber reports | `UC-SCMP-03`, `UC-SCMP-05` |
| `REQ-SCMP-EN-003` | HWE | Heater high-side outputs shall remove power within 1 s *(illustrative)* on NTC above calibrated limit (65 °C *(illustrative, OEM-calibrated)*), NTC open/short, or current anomaly, with an independent hardware thermal cut-off; H-bridges shall derate on junction rise and survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 8, Ref 14]. | Independent thermal protection prevents occupant burn and harness damage. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-007`, `REQ-BD-EN-003` | Thermal-chamber runaway test, NTC fault injection and eFuse trip measurement | `UC-SCMP-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCMP-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for passenger-seat adjustment, memory comfort, occupant classification reporting, thermal safety, µA parked sleep and diagnostics | `ATP-SCMP-001` (Acceptance Test Plan) | Vehicle-level comfort, FMVSS 208 classification, thermal-burn and customer acceptance | `REQ-SCMP-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-SCMP-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: prevent seat entrapment and heater burn and ensure invalid classification is never masked | `ATP-SCMP-002` (Vehicle Acceptance) | HARA validation, bench obstruction/heater/classification witness, vehicle airbag-indicator test | `REQ-SCMP-FN-002`, `REQ-SCMP-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-SCMP-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended seat movement, NVM corruption, heater overrun and occupant sensor fault [Ref 8, Ref 9] | `ATP-SCMP-002`, `STP-SCMP-001` | ISO 26262 hazard review, FMEDA, ASIL A/B allocation confirmation | `REQ-SCMP-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-SCMP-001` | `**Implements**:` `HAZ-SCMP-001`, `SYS2-BD-001` — allocation to `ZCU-FR` + seat edge ECU, CAN FD + LIN + dedicated SRS interface, cut-off <= 100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 | `STP-SCMP-001` (System Test Plan) | HIL network and SRS fault injection, motion/thermal/classification timing, crank dips | `REQ-SCMP-PT-001`, `REQ-SCMP-SF-002`, `REQ-SCMP-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SCMP-001` | `**Implements**:` `SYS2-SCMP-001` — multi-axis H-bridges, heater high-side drivers, occupant sensing front-end, current/Hall/NTC conditioning, independent hardware comparators, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-SCMP-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal cut-off, occupant sensor fault and EMC pre-scan | `REQ-SCMP-EN-001`..`003`, `REQ-SCMP-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SCMP-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, profile CRC, recall interlocks, classification validity dominance, FFI | `ITP-SCMP-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism, NVM and SRS-interface verification | `REQ-SCMP-SF-003`, `REQ-SCMP-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SCMP-001` | `**Implements**:` `SWE1-SCMP-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-SCMP-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SCMP-PT-002`, `REQ-SCMP-DI-002`, `REQ-SCMP-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCMP-001` | `**Implements**:` `SWE2-SCMP-001` — module design: per-SWC state machines, 20 ms switch debounce, obstruction estimator, NTC and occupant plausibility, bounded recall | `UTP-SCMP-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SCMP-DI-003`, `REQ-SCMP-CF-003`, `REQ-SCMP-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SCMP-001` | `**Implements**:` `SWE3-SCMP-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, classification validity fail-safe and Dem call | `UTP-SCMP-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SCMP-SF-002`, `REQ-SCMP-SE-002`, `REQ-SCMP-FN-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SCMP-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SCMP-001`/`002`, `HAZ-SCMP-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SCMP-001`, `STP-SCMP-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SCMP-001` | HARA / FTA / FMEA for motion, heater and occupancy | Feeds `SYS1-SCMP-001` Safety Goal and `SYS2-SCMP-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SCMP-001`, `ITP-SCMP-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SCMP-001`, `UTP-SCMP-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SCMP-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — occupant classification, recall abort and SRS invalidity interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-SCM-P-OCCUP" as OCCUP
  participant "ECU-CH-SRS" as SRS
  participant "SWC-SCM-P-POS" as POS
  participant "SWC-SCM-P-HEAT-DIAG" as COMFORT
  participant "Sensors and comparators" as HW
  participant "Dem" as DEM
  OCCUP->>HW: "Sample pressure and capacitive element"
  HW-->>OCCUP: "Adult signature valid"
  OCCUP->>SRS: "OccupancyState ADULT and validity VALID with E2E"
  HW-->>OCCUP: "Element open circuit fault"
  OCCUP->>SRS: "OccupancyValidity INVALID within 100 ms with E2E"
  SRS->>SRS: "Adopt default airbag strategy and indicator"
  OCCUP->>DEM: "Dem_SetEventStatus occupant sensor fault"
  BCM->>POS: "MemoryRecallReq profile 1 with SecOC"
  POS->>HW: "Axis H-bridge drive"
  HW-->>POS: "Obstruction current and Hall rate drop"
  POS->>HW: "Stop and reverse up to 20 mm or 2 s"
  BCM->>COMFORT: "SeatHeatCmd level 2"
  HW-->>COMFORT: "NTC above calibrated limit"
  HW->>HW: "Independent hardware heater cut-off"
  COMFORT->>DEM: "Dem_SetEventStatus heater over-temperature"
```

Traces: `REQ-SCMP-FN-001`, `REQ-SCMP-FN-002`, `REQ-SCMP-FN-003`, `REQ-SCMP-EN-003`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-SCM-P-POS` | `SWC-BD-SEAT-POS` | ASIL-B / ASIL-A memory interlock | Passenger multi-axis H-bridge drive, soft stops, memory recall, obstruction reversal |
| `SWC-SCM-P-OCCUP` | `SWC-BD-OCCUP` | ASIL-B *(provisional pending OEM HARA)* | Occupant classification sensing, plausibility, E2E validity reporting to `ECU-CH-SRS` |
| `SWC-SCM-P-HEAT-DIAG` | `SWC-BD-SEAT-HEAT` + `SWC-BD-DIAG` | ASIL-B heater / QM diagnostics | Heater NTC closed loop and hardware cut-off, massage/lumbar/ventilation duty, UDS/Dem/NVM gateway |

### 5.1 `SWC-SCM-P-POS` — Passenger Axis Drive, Memory and Obstruction Reversal

**Responsibility.** Execute manual and recall axis targets in a 5 ms safety task with dual-channel current/Hall plausibility, hardware comparator cut-off, soft stops, CRC-protected memory profiles and calibrated obstruction reversal [Ref 7, Ref 8].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["Passenger switches and CAN FD SeatPosCmd"] --> SEC["SecOC and E2EXf check"]
  SEC --> ARB["Manual and memory arbiter"]
  NVM["CRC-protected double-buffered profiles"] --> CHK["CRC and sequence check"]
  CHK --> ARB
  SPEED["VehicleSpeed and stationary interlock"] --> ARB
  ARB --> BUDGET["Simultaneous axis and current budget"]
  BUDGET --> EST["Obstruction estimator and position model"]
  HALL["Hall pulses and potentiometer"] --> PL["Current and position plausibility"]
  CUR["Axis current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware axis cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Fore-aft height recline tilt motors"]
  EST --> DEM["Dem stall Hall obstruction and NVM events"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms passenger motion task"] --> SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Hold position, Dem security event"]
  SECOK -->|"Yes"| NVMOK["Memory profile CRC valid if recall"]
  NVMOK -->|"No"| FALLBACK["Reject profile, retain last valid, Dem NVM DTC"]
  NVMOK -->|"Yes"| ZERO["Speed zero for automatic recall"]
  ZERO -->|"No"| ABORT["Abort recall within 100 ms, hold position"]
  ZERO -->|"Yes"| FBOK["Hall and potentiometer plausible"]
  FBOK -->|"No"| SAFE
  FBOK -->|"Yes"| STOP["Soft stop or end limit reached"]
  STOP -->|"Yes"| DEENER["De-energise axis within 100 ms"]
  STOP -->|"No"| OBSTR["Current above reference and Hall rate drop"]
  OBSTR -->|"Yes"| CUT["Hardware cut-off and reverse up to 20 mm or 2 s"]
  OBSTR -->|"No"| DRIVE["Drive H-bridge within current budget"]
```

#### 5.1.3 Interaction sequence (recall abort and obstruction reversal)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-SCM-P-POS" as POS
  participant "Axis current Hall and comparator" as HW
  participant "Local switches" as SW
  participant "Dem" as DEM
  BCM->>POS: "MemoryRecallReq profile 1 with SecOC freshness"
  POS->>POS: "Verify NVM CRC and vehicle speed zero"
  POS->>HW: "Dual-inverted enable and H-bridge drive"
  SW->>POS: "Manual passenger recline switch pressed"
  POS->>HW: "Abort recall within 100 ms"
  HW-->>POS: "Current above reference and Hall rate drop"
  HW->>HW: "Independent comparator cut-off"
  POS->>HW: "Reverse axis up to 20 mm or 2 s then de-energise"
  POS->>DEM: "Dem_SetEventStatus recall abort and obstruction"
  POS-->>BCM: "MemoryProfileStatus ABORTED"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "AXIS_IDLE" as AXIS_IDLE
  state "MANUAL_DRIVE" as MANUAL_DRIVE
  state "RECALL_DRIVE" as RECALL_DRIVE
  state "OBSTRUCTION_REVERSE" as OBSTRUCTION_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "POSITION_FAULT" as POSITION_FAULT
  [*] --> AXIS_IDLE
  AXIS_IDLE --> MANUAL_DRIVE: "Valid passenger switch request"
  AXIS_IDLE --> RECALL_DRIVE: "Validated profile and speed zero"
  MANUAL_DRIVE --> AXIS_IDLE: "Switch released or soft stop reached"
  RECALL_DRIVE --> AXIS_IDLE: "Target reached"
  MANUAL_DRIVE --> OBSTRUCTION_REVERSE: "Current high and Hall rate drop"
  RECALL_DRIVE --> OBSTRUCTION_REVERSE: "Current high or manual override"
  OBSTRUCTION_REVERSE --> AXIS_IDLE: "Reversal complete and output off"
  RECALL_DRIVE --> THERMAL_INHIBIT: "I2t or H-bridge limit"
  THERMAL_INHIBIT --> AXIS_IDLE: "Cool-down complete"
  MANUAL_DRIVE --> POSITION_FAULT: "Hall or potentiometer implausible"
  POSITION_FAULT --> AXIS_IDLE: "Fault cleared and 0x14 or calibration"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: passenger switches, `SeatPosCmd`, `MemoryRecallReq`, `VehicleSpeed`, Hall/potentiometer, current shunt, NVM, supply. Outputs: axis H-bridge enables, `SeatPosStatus`, `MemoryProfileStatus`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: soft stops, simultaneous-axis current budget, obstruction threshold and reversal up to 20 mm / 2 s *(illustrative)*. Failure modes: Hall stuck/implausible, motor open/short, stall, overcurrent, NVM CRC failure, supply out of range -> park affected axis off, abort recall within 100 ms *(illustrative)*, DTC `B2217-01`/`B2217-04` *(illustrative)*.

### 5.2 `SWC-SCM-P-OCCUP` — Occupant Classification and SRS Validity Interface

**Responsibility.** Acquire pressure/weight or capacitive sensing data, classify vacant / child restraint / adult, monitor sensor plausibility against seat position and load dynamics, and publish classification + validity over an E2E-protected dedicated interface to `ECU-CH-SRS` [Ref 8, Ref 9]. Airbag enable/suppress decisions stay in `ECU-CH-SRS`.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  ELEM["Pressure weight or capacitive sensing element"] --> AFE["Analog front end and filtering"]
  AFE --> ADC["ADC range and open short detection"]
  ADC --> CLS["Classification vacant child restraint adult"]
  SEATPOS["Seat rail position and belt load"] --> PL["Plausibility monitor"]
  ADC --> PL
  PL --> VAL["Validity arbiter"]
  CLS --> VAL
  E2E["RTE E2EXf and SecOC"] --> OUT["OccupancyState and validity to ECU-CH-SRS"]
  VAL --> OUT
  VAL --> DEM["Dem sensor plausibility events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms occupant classification task"] --> RANGE["Sensor raw value within calibrated range"]
  RANGE -->|"No"| INVALID["Set OccupancyValidity INVALID, notify SRS within 100 ms"]
  RANGE -->|"Yes"| OPENSHORT["Open short or stuck signal detected"]
  OPENSHORT -->|"Yes"| INVALID
  OPENSHORT -->|"No"| PLAUS["Classification plausible vs seat position and history"]
  PLAUS -->|"No"| INVALID
  PLAUS -->|"Yes"| E2EOK["E2E and SecOC transmit status OK"]
  E2EOK -->|"No"| INVALID
  E2EOK -->|"Yes"| PUB["Publish class and validity VALID to ECU-CH-SRS"]
  INVALID --> DEM["Dem_SetEventStatus occupant sensor fault"]
```

#### 5.2.3 Interaction sequence (classification fault to SRS default strategy)

```mermaid
sequenceDiagram
  participant "Occupant sensing element" as ELEM
  participant "SWC-SCM-P-OCCUP" as OCCUP
  participant "ECU-CH-SRS" as SRS
  participant "Dem" as DEM
  ELEM-->>OCCUP: "Filtered occupant load and capacitive signature"
  OCCUP->>SRS: "OccupancyState ADULT and validity VALID with E2E"
  ELEM-->>OCCUP: "Open circuit signature out of range"
  OCCUP->>OCCUP: "Set validity INVALID and flag plausibility fail"
  OCCUP->>SRS: "OccupancyValidity INVALID within 100 ms with E2E"
  SRS->>SRS: "Adopt default airbag strategy and airbag indicator"
  OCCUP->>DEM: "Dem_SetEventStatus occupant sensor open with snapshot"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "OCC_INIT" as OCC_INIT
  state "VACANT" as VACANT
  state "CHILD_RESTRAINT" as CHILD_RESTRAINT
  state "ADULT" as ADULT
  state "INVALID" as INVALID
  [*] --> OCC_INIT
  OCC_INIT --> VACANT: "Sensor range and self-test OK with no load"
  VACANT --> CHILD_RESTRAINT: "Plausible child-restraint signature"
  VACANT --> ADULT: "Plausible adult signature"
  CHILD_RESTRAINT --> ADULT: "Plausible adult signature"
  ADULT --> VACANT: "Load removed and stable"
  CHILD_RESTRAINT --> VACANT: "Load removed and stable"
  VACANT --> INVALID: "Range open short or plausibility fault"
  ADULT --> INVALID: "Range open short or plausibility fault"
  CHILD_RESTRAINT --> INVALID: "Range open short or plausibility fault"
  INVALID --> OCC_INIT: "Fault cleared and 0x31 calibration verified"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: pressure/weight or capacitive element, seat rail position, belt load, supply, E2E status. Outputs: `OccupancyState`, `OccupancyValidity`, Dem events. Scheduling: 10 ms cyclic with 100 ms *(illustrative)* SRS reporting interval. Calibration: class thresholds, hysteresis, temperature/ageing compensation, EOL `0x31` classification calibration with checksummed NVM [Ref 9]. Failure modes: element open/short, stuck value, sensor plausibility contradiction, E2E transmit failure -> validity `INVALID` within 100 ms *(illustrative)*, DTC `B2217-09` *(illustrative)*; never force a favourable class on fault.

### 5.3 `SWC-SCM-P-HEAT-DIAG` — Heater/Comfort Control and Diagnostics Gateway

**Responsibility.** Regulate cushion/backrest heater PWM with NTC feedback and independent hardware thermal cut-off, supervise massage/lumbar/ventilation duty and run time, and provide UDS/UDSonLIN diagnostics, Dem reporting and NVM calibration services [Ref 4, Ref 5, Ref 6, Ref 8].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  HEATCMD["CAN FD SeatHeatCmd and comfort requests"] --> SEC["SecOC and E2EXf gate"]
  SEC --> AUTH["0x27 and 0x29 UDS gate"]
  AUTH --> PWM["Heater PWM and comfort duty controller"]
  NTC["Cushion and backrest NTC"] --> PL["NTC plausibility"]
  CUR["Heater current sense"] --> PL
  PL --> PWM
  HCO["Independent hardware thermal comparator"] --> CUTOFF["Hardware heater cut-off"]
  PWM --> HS["Heater high-side and comfort drivers"]
  CUTOFF --> HS
  DIAG["Dcm and Dem"] --> NVM["NVM calibration occupant offsets and variant coding"]
  DIAG --> LINIF["LinIf and LinTp 0x3C 0x3D"]
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms comfort and diagnostic task"] --> AUTH["Protected write authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| NVMCRC["NVM coding occupant offsets and calibration CRC valid"]
  NVMCRC -->|"No"| SAFE["Safe coding, heater off, occupant validity invalid, Dem DTC"]
  NVMCRC -->|"Yes"| NTC["NTC open short implausible or above limit"]
  NTC -->|"Yes"| CUT["Hardware heater cut-off within 1 s, latch off"]
  NTC -->|"No"| HCUR["Heater current out of range"]
  HCUR -->|"Yes"| CUT
  HCUR -->|"No"| DUTY["Massage lumbar ventilation within duty and run time"]
  DUTY -->|"No"| STOP["De-energise comfort output, Dem DTC"]
  DUTY -->|"Yes"| DRIVE["Regulate PWM and publish SeatHeatStatus"]
```

#### 5.3.3 Interaction sequence (UDS calibration and thermal cut-off)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-FR" as ZCU
  participant "SWC-SCM-P-HEAT-DIAG" as COMFORT
  participant "NTC and heater hardware" as HW
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  TST->>COMFORT: "UDS 0x27 SecurityAccess or 0x29 Authentication"
  COMFORT-->>TST: "Seed or authentication challenge"
  TST->>COMFORT: "Key or certificate proof for 0x2E calibration"
  COMFORT->>HW: "PWM heater high-side drive and NTC readback"
  HW-->>COMFORT: "NTC above calibrated limit"
  HW->>HW: "Independent hardware thermal cut-off"
  COMFORT->>DEM: "Dem_SetEventStatus heater over-temperature with snapshot"
  COMFORT-->>TST: "UDS 0x19 DTC read or 0x31 EOL calibration result"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "COMFORT_IDLE" as COMFORT_IDLE
  state "HEATER_REGULATE" as HEATER_REGULATE
  state "MASSAGE_ACTIVE" as MASSAGE_ACTIVE
  state "THERMAL_LATCH" as THERMAL_LATCH
  state "DIAG_SESSION" as DIAG_SESSION
  [*] --> COMFORT_IDLE
  COMFORT_IDLE --> HEATER_REGULATE: "Valid SeatHeatCmd and NTC plausible"
  COMFORT_IDLE --> MASSAGE_ACTIVE: "Valid comfort request within duty"
  MASSAGE_ACTIVE --> COMFORT_IDLE: "Run time or duty limit reached"
  HEATER_REGULATE --> THERMAL_LATCH: "NTC over-temp fault or hardware cut-off"
  THERMAL_LATCH --> COMFORT_IDLE: "Cool-down below hysteresis and new request"
  HEATER_REGULATE --> COMFORT_IDLE: "Heat level OFF"
  COMFORT_IDLE --> DIAG_SESSION: "UDS 0x10 extended session"
  DIAG_SESSION --> COMFORT_IDLE: "S3Server timeout"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `SeatHeatCmd`, comfort requests, NTC, heater current, UDS frames, NVM coding/occupant offsets. Outputs: heater/ventilation/massage/lumbar drives, `SeatHeatStatus`, Dem/security events, UDSonLIN frames. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NTC limit 65 °C *(illustrative, OEM-calibrated)*, hysteresis, massage duty/run time/pressure limits, occupant offset map, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: NTC open/short/implausible, heater overcurrent, massage stall, authentication bypass, NVM CRC failure -> hardware heater cut-off, latch off until cool-down, deny writes, DTC `B2217-07`/`B2217-09`/`U0140` *(illustrative)*.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Seat-axis obstruction | Current above position-dependent reference + Hall rate drop | Cut H-bridge, reverse up to 20 mm or 2 s, de-energise | `B2217-03` | `0x19`, `0x31` | `REQ-SCMP-FN-001`, `REQ-SCMP-SF-002` |
| Hall or potentiometer implausible | Position plausibility vs current and end-stop model | De-energise affected axis, inhibit recall | `B2217-01` | `0x19`, `0x22`, `0x31` | `REQ-SCMP-SF-003` |
| Memory NVM CRC or sequence fail | Double-buffer CRC on start-up and recall | Reject profile, retain last valid, inhibit auto recall | `B2217-04` | `0x19`, `0x31` profile validate | `REQ-SCMP-FN-001` |
| Occupant element open/short or implausible | ADC range, stuck-signal and seat-position plausibility | `OccupancyValidity INVALID` to `ECU-CH-SRS` within 100 ms; SRS default strategy | `B2217-09` | `0x19`, `0x22`, `0x31` calibration | `REQ-SCMP-FN-002`, `REQ-SCMP-IF-003` |
| Heater NTC open/short or over-temp | ADC plausibility + independent hardware thermal comparator | Hardware cut-off within 1 s, latch off until cool-down | `B2217-07` | `0x19`, `0x22` | `REQ-SCMP-EN-003` |
| Heater or comfort overcurrent / stall | Current sense and duty/run-time monitor | De-energise affected channel, Dem snapshot | `B2217-08` | `0x19`, `0x14` | `REQ-SCMP-FN-003` |
| Recall stationary interlock violated | Vehicle speed and gear E2E check | Abort recall within 100 ms, hold position | `B2217-05` | `0x19`, `0x22` | `REQ-BODY-SEAT-005` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold position, log event | `U0100` | `0x19`, `0x27` gate | `REQ-SCMP-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | Hold last confirmed seat state, deny writes | `B2217-10`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-SCMP-DI-002` |

---

## Reality Cross-Check

- **Per-seat ECU persists as metal, with classification authority in SRS.** Production seat control modules integrate multi-axis motor drivers, memory potentiometers, seat heating/ventilation, massage bladders/valves, occupancy interface and CAN/LIN transceivers with load dump and overcurrent protection [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 12, Ref 13]. The passenger seat module reports occupant class + validity to `ECU-CH-SRS`; airbag enable/suppress and belt-reminder decisions stay in the restraint controller under FMVSS No. 208 (`REQ-BODY-SEAT-009`) [Ref 9]. `ZCU-FR` reset cannot hot-swap seat power or occupant sensing hardware without duplicated stage electronics (G-11).
- **ASIL attribution is split by function and provisional.** Canonical body requirements allocate ASIL A to memory integrity and recall interlocks and ASIL B to travel limits, anti-pinch, heater over-temperature and occupant classification reporting; the catalogue ASIL-B is an aggregate placeholder pending OEM HARA [Ref 8] (G-03). UN/FMVSS occupant-classification performance regulations are not ASIL assignments.
- **µA quiescent budget vs 01c mA allocation.** Target < 100 uA per 12 V ECU [Ref 11] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 14] conflict with the 01c mA-class per-module assumption unless an OEM closed-circuit exemption is documented; measure after 2 h soak with classification wake and LIN switch polling active (G-01).
- **AUTOSAR mechanism precision and diagnostics hierarchy.** E2EXf is invoked by the RTE and requires the receiving SWC to evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5]. Where the seat module commands LIN switch/actuator satellites, `ZCU-FR` routes DoIP/UDS to the seat module as diagnostic gateway (G-10).
- **Open calibration ledger.** Confirm OEM HARA ASIL A/B split and SRS classification interface contract (dedicated channel, E2E profile, validity-on-fault latency); occupant class thresholds, hysteresis and temperature/ageing compensation with FMVSS No. 208 / UN R16 / UN R94 witness; axis travel envelopes, simultaneous-axis current budget and obstruction thresholds; NTC limit (65 °C *(illustrative)*) and hardware cut-off proof; massage duty/pressure limits; eFuse trip curves and LV 124 E-22 class; E-19 exemption vs µA budget; LIN NAD/schedule map and seat gateway routing; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-7:2022 — UDSonLIN sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A Specification Package mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) and [LIN standards and specifications](https://lin-cia.org/standards); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html); [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html); [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
8. CANONICAL BODY REQUIREMENTS. [Seat comfort requirements REQ-BODY-SEAT-001..010](../../02-domains/body/03-functions/seat-comfort.md) (accessed 2026-12-26).
9. eCFR / UNECE. [49 CFR 571.208 — FMVSS No. 208 occupant classification](https://www.law.cornell.edu/cfr/text/49/571.208) and [UN Regulation No. 16 safety-belts and restraint systems](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42016X0426%2801%29) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
12. Molex. [Seat control module connector and architecture](https://www.content.molex.com/dxresources/24c2/24c21ec6-e98b-4a37-a584-f39a69aff215.pdf) (accessed 2026-12-26).
13. ICNavigator. [Seat control and comfort overview](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
15. UNECE / ISO. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).

