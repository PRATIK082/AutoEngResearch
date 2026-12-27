# ECU-BD-SCM-D ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-d.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md).

# ECU-BD-SCM-D — Seat Control Module — Driver (memory/massage): Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-SCM-D` · **Canonical name:** Seat Control Module — Driver (memory/massage) · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-B`, hosted in `ZCU-FL`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [sibling SCM-P dossier](./ecu-bd-scm-p.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B is the catalogue allocation, not a certified rating; canonical body requirements allocate ASIL A to seat memory integrity and recall interlocks and ASIL B to travel limits, anti-pinch and heater over-temperature [Ref 7], so OEM HARA must confirm final ASIL. DTC hex codes, NADs, debounce values, task periods and current/temperature thresholds are *(illustrative)* unless quoted from a standard.

---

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

## 2. Use-Case Catalogue (6 `UC-SCMD-*`)

All ASIL tags, debounce values and budgets are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SCMD-01` | Manual multi-axis adjustment with soft stops | Local switch or valid HMI request, KL15 RUN | `SWC-SCM-D-MOTION` | QM / ASIL-B travel limits | Drive selected axis, stop within 100 ms on release, de-energise at calibrated soft stop | `UC-BD-06`, `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002` |
| `UC-SCMD-02` | Obstruction detection and reversal | Axis moving under manual or automatic control, current above reference with Hall rate drop | `SWC-SCM-D-MOTION` | ASIL-B *(illustrative)* | Stop, reverse up to 20 mm or 2 s, de-energise and report Dem event | `REQ-BODY-SEAT-003` |
| `UC-SCMD-03` | Key-linked memory recall and easy entry/exit | Authenticated profile request, vehicle speed zero, no manual override | `SWC-SCM-D-MEM`, `SWC-SCM-D-MOTION` | ASIL-A profile integrity and interlock *(illustrative)* | CRC-checked profile replay, abort within 100 ms on switch/obstruction/speed loss, mirror profile sync | `UC-BD-06`, `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005` |
| `UC-SCMD-04` | Closed-loop seat heating with over-temperature cut-off | Heat level request, NTC and current plausible | `SWC-SCM-D-COMFORT-DIAG` | ASIL-B *(illustrative)* | PWM regulation to level, hardware cut-off within 1 s on NTC fault/over-temp, latch off until cool-down | `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-007` |
| `UC-SCMD-05` | Massage, lumbar and ventilation duty supervision | Comfort request from local switch or HMI | `SWC-SCM-D-COMFORT-DIAG` | QM | Bounded duty cycle, run time and pressure; de-energise on stall/overcurrent with DTC | `REQ-BODY-SEAT-008` |
| `UC-SCMD-06` | Diagnostics, calibration and parked µA sleep | Authorised tester via DoIP/UDSonLIN or Terminal 15 OFF | `SWC-SCM-D-COMFORT-DIAG` | QM / security-critical | `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` behind `0x27`/`0x29`, < 100 uA parked *(sourced target)*, deterministic wake | `UC-BD-12`, `REQ-BODY-SEAT-010`, `REQ-BODY-DOOR-026` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SCMD-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-FN-001` | SWE.1 | `**Implements**:` `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002` — the driver-seat module shall drive the selected axis while a valid switch or HMI request is active, stop within 100 ms *(illustrative)* on release, keep each axis within calibrated soft stops and bound simultaneous axes to the current budget. | Core ergonomics and mechanical envelope protection. | QM / ASIL-B limits *(illustrative)* | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-002`, `UC-BD-06` | HIL switch/HMI timing, bench end-stop and current-budget test | `UC-SCMD-01` |
| `REQ-SCMD-FN-002` | SWE.1 | `**Implements**:` `REQ-BODY-SEAT-003` — when a moving axis current exceeds the position-dependent reference while Hall pulse rate drops, the module shall stop the axis, reverse for a calibrated distance (up to 20 mm or 2 s *(illustrative)*), de-energise the output and report the event. | Prevent entrapment injury and cargo damage during powered seat movement [Ref 7]. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-003`, `REQ-BD-SF-002` | HIL obstruction/current injection, bench pinch rig and vehicle probe test | `UC-SCMD-02` |
| `REQ-SCMD-FN-003` | SWE.1 | `**Implements**:` `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005` — memory profiles shall be stored with CRC and sequence counter, invalid profiles rejected at start-up or recall with DTC, and automatic positioning shall run only at vehicle speed zero with abort within 100 ms *(illustrative)* on manual input, obstruction, invalid feedback or loss of stationary status. | Corrupt NVM or moving-vehicle recall could command unintended motion. | ASIL-A *(illustrative)* / P0 | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `UC-BD-06` | NVM power-loss-during-write injection, HIL recall abort and stationary-interlock matrix | `UC-SCMD-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-PT-001` | SYS.2 | Axis obstruction cut-off and reversal command shall execute within 100 ms *(assumption)* inside the seat I/O island, and heater power removal on NTC fault or over-temperature shall complete within 1 s *(illustrative)*, independent of `HPC-CENTRAL` or Ethernet availability. | Bound local safety reactions to the seat harness. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-007`, `REQ-BD-PT-001` | HIL worst-case latency with Ethernet severed and thermal-fault injection | `UC-SCMD-02`, `UC-SCMD-04` |
| `REQ-SCMD-PT-002` | SWE.2 | `SWC-SCM-D-MOTION` shall run in a 5 ms cyclic safety task, `SWC-SCM-D-MEM` in a 10 ms task and `SWC-SCM-D-COMFORT-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN 2.2A 19.2 kbit/s typical within 1–20 kbit/s, 20–100 ms slots and 150 ms frame timeout *(illustrative)* [Ref 5, Ref 6]. | Deterministic isolation of safety-relevant motion and thermal tasks. | ASIL-B *(illustrative)* / P1 | `REQ-BD-PT-002`, `REQ-BD-PT-003` | WCET measurement, LDF static audit and schedule trace | `UC-SCMD-01`, `UC-SCMD-06` |
| `REQ-SCMD-PT-003` | NFR | Driver-seat-module-attributable parked current shall meet < 100 uA at 12 V *(sourced target)* [Ref 11] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 14]. | Prevent battery discharge during parking. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BD-PT-004` | E-19 closed-circuit bench measurement after 2 h and 12 h soak | `UC-SCMD-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-SF-001` | SYS.1 | Safety Goal: prevent seat-motion entrapment and heater burn injury under single-point faults while preserving manual seat adjustability; ASIL determined by OEM HARA, catalogue allocation ASIL-B *(illustrative)*, canonical memory/recall requirements ASIL A [Ref 7]. | ISO 26262 concept-phase safety goal from severity, exposure and controllability. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-SEAT-003` | HARA review, FTA and FMEDA sign-off | `UC-SCMD-02`, `UC-SCMD-03`, `UC-SCMD-04` |
| `REQ-SCMD-SF-002` | SYS.2 | TSR: dual-channel plausibility of axis motor current and Hall/potentiometer feedback plus independent hardware current comparator and heater thermal comparator shall enforce safe state = motor off / heater off / seat position held; dual-inverted enables and SBC watchdog supervise outputs [D4 derivation](../domains/04-body-comfort-lighting.md) §5.2. | Independent hardware path prevents single sensor or software fault from defeating protection. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BODY-SEAT-007`, `REQ-BODY-DOOR-009` | Fault injection on current shunt, Hall, NTC, eFuse and watchdog | `UC-SCMD-02`, `UC-SCMD-04` |
| `REQ-SCMD-SF-003` | SWE.1 | SSR: on E2E/SecOC rejection, NVM CRC failure, invalid position feedback, loss of vehicle-stationary status, supply out of range or LIN/CAN timeout (200 ms default *(illustrative)*), the module shall de-energise motion and comfort outputs, hold current seat position, abort recall within 100 ms *(illustrative)* and report Dem immediately. | Fail-safe rather than fail-dangerous on communication, sensor and calibration loss; ISO 26262-9 FFI with QM massage runnables. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-010`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-SCMD-02`, `UC-SCMD-03`, `UC-SCMD-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-SE-001` | SYS.2 | CAN FD `SeatPosCmd`, `MemoryProfile`, `SeatHeatCmd` and `ShedCommand` I-PDUs shall carry SecOC MAC + freshness value at PduR and E2EXf CRC/counter/Data-ID at RTE; replay, MAC mismatch or freshness rollback shall be rejected and logged without moving the seat [Ref 2, Ref 3]. | Unauthorised seat motion or heater activation is a comfort and burn hazard. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-SYS-028` | SecOC negative test with replayed and stale PDUs | `UC-SCMD-01`, `UC-SCMD-03` |
| `REQ-SCMD-SE-002` | SWE.1 | Protected UDS writes to memory profiles, travel limits, pinch thresholds and heater NTC calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM storage with anti-rollback counter [Ref 4, Ref 15]. | Block unauthorised calibration that could disable pinch or thermal protection. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BODY-SEAT-010` | UDS authentication bypass test and signed-rollback test | `UC-SCMD-06` |
| `REQ-SCMD-SE-003` | SWE.2 | The module shall reject unauthenticated SOME/IP service offers, duplicate LIN NAD responses and unauthenticated UDSonLIN writes; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on UDSonLIN, CAN FD and service discovery | `UC-SCMD-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-DI-001` | SYS.2 | The driver-seat function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` layers 5–7 and `Dem` event storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-SEAT-010`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-SCMD-06` |
| `REQ-SCMD-DI-002` | SWE.2 | Where LIN switch or actuator satellites are attached to the seat module, UDSonLIN segmented transport shall use `0x3C`/`0x3D` with classic checksum and unique NAD per responder [Ref 5, Ref 6]; `ZCU-FL` shall route backbone DoIP/UDS to the seat module as gateway and detect schedule starvation. | Reach seat-local LIN satellites behind a hierarchical gateway. | QM / P1 | `REQ-BD-DI-002`, [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10 | Multi-frame ZCU-to-seat-to-leaf gateway and starvation test | `UC-SCMD-06` |
| `REQ-SCMD-DI-003` | SWE.3 | DTCs shall store snapshot of battery voltage, ambient and heater-zone temperature, axis motor current, Hall/potentiometer position, NTC state and LIN/CAN node state for obstruction reversal, motor stall, heater open/short, NTC plausibility, memory NVM CRC failure and `U0140` lost communication *(DTC hex codes illustrative)*; `0x31` shall cover axis end-stop learning and memory-profile validation with checksummed NVM result [Ref 4, Ref 6]. | Traceable service root-cause and EOL calibration. | QM / ASIL-B *(illustrative)* / P2 | `REQ-BODY-SEAT-010`, `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback and `0x31` EOL run | `UC-SCMD-02`, `UC-SCMD-03`, `UC-SCMD-04`, `UC-SCMD-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent axes, massage profiles and heater zones at a configuration gate rather than by unconditional software branching; invalid CRC defaults to safe coding with outputs off. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-SCMD-01`, `UC-SCMD-05` |
| `REQ-SCMD-CF-002` | SWE.2 | Axis travel envelopes, current budget, simultaneous-axis mask, memory profile count, LDF and NAD tables shall be generated from canonical D4 variant data with CRC-protected calibration sets [Ref 5, Ref 6]. | Avoid over-travel, harness overload and calibration drift. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-SEAT-002`, `REQ-BD-CF-002` | Calibration set audit and bus trace | `UC-SCMD-01`, `UC-SCMD-06` |
| `REQ-SCMD-CF-003` | SWE.3 | Market coding shall select regional heater and comfort policy by data without forking safety mechanisms; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 7]. | Regulatory and variant compliance by configuration. | QM / P1 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-SCMD-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 little-endian payloads unless a service contract states otherwise, with `E2EXf` via RTE and SecOC MAC + freshness on position, memory, heater and shed commands [Ref 2, Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SCMD-01`, `UC-SCMD-03` |
| `REQ-SCMD-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with protected identifier, enhanced checksum for 2.x responders and payload counter on motion frames *(illustrative)*; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 5, Ref 6]. | Detect corrupted or stale switch/actuator data. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-SEAT-010`, `REQ-BD-IF-003` | LIN conformance and checksum/counter fault injection | `UC-SCMD-06` |
| `REQ-SCMD-IF-003` | SWE.1 | `SeatPosStatus`, `MemoryProfileStatus`, `SeatHeatStatus`, `OccupancyOrBeltState` and `DoorMirrorLinkProfile` shall publish on CAN FD with E2E Profile 1/2 and event/20–100 ms cycles; `VehicleSpeed` and `ShedCommand` timeout 300 ms *(illustrative)* aborts recall and holds safe state [Ref 3]. | Preserve safe state on service loss and prevent moving-vehicle recall. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-010` | Network fault injection and E2E status check | `UC-SCMD-03`, `UC-SCMD-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMD-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 7]. | Electrical stress survival without unsafe seat motion or heater activation. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-010`, `REQ-BD-EN-001` | ISO 16750-2 lab qualification and functional status check | `UC-SCMD-02`, `UC-SCMD-06` |
| `REQ-SCMD-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 Part I E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 14]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 7]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC chamber reports | `UC-SCMD-04`, `UC-SCMD-06` |
| `REQ-SCMD-EN-003` | HWE | Heater high-side outputs shall remove power within 1 s *(illustrative)* on NTC above calibrated limit (65 °C *(illustrative, OEM-calibrated)*), NTC open/short, or current anomaly, with an independent hardware thermal cut-off; H-bridges shall derate on junction rise and survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 7, Ref 14]. | Independent thermal protection prevents occupant burn and harness damage. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-SEAT-007`, `REQ-BD-EN-003` | Thermal-chamber runaway test, NTC fault injection and eFuse trip measurement | `UC-SCMD-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCMD-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for driver-seat adjustment, memory comfort, obstruction/thermal safety, µA parked sleep and diagnostics | `ATP-SCMD-001` (Acceptance Test Plan) | Vehicle-level comfort, memory, thermal-burn and customer acceptance | `REQ-SCMD-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-SCMD-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: prevent seat-motion entrapment and heater burn under single-point faults | `ATP-SCMD-002` (Vehicle Acceptance) | HARA validation, bench obstruction/heater runaway witness, vehicle recall test | `REQ-SCMD-FN-002`, `REQ-SCMD-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-SCMD-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended seat movement, NVM corruption, obstruction and heater over-temperature [Ref 7] | `ATP-SCMD-002`, `STP-SCMD-001` | ISO 26262 hazard review, FMEDA, ASIL A/B allocation confirmation | `REQ-SCMD-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-SCMD-001` | `**Implements**:` `HAZ-SCMD-001`, `SYS2-BD-001` — allocation to `ZCU-FL` + seat edge ECU, CAN FD + LIN, cut-off <= 100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 | `STP-SCMD-001` (System Test Plan) | HIL network fault injection, motion/thermal timing, mirror-link coordination, crank dips | `REQ-SCMD-PT-001`, `REQ-SCMD-SF-002`, `REQ-SCMD-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SCMD-001` | `**Implements**:` `SYS2-SCMD-001` — multi-axis H-bridges, heater high-side drivers, current/Hall/NTC conditioning, independent hardware comparators, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-SCMD-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal cut-off, derate and EMC pre-scan | `REQ-SCMD-EN-001`..`003`, `REQ-SCMD-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SCMD-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, profile CRC, recall interlocks, FFI | `ITP-SCMD-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism, NVM and diagnostic verification | `REQ-SCMD-SF-003`, `REQ-SCMD-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SCMD-001` | `**Implements**:` `SWE1-SCMD-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-SCMD-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SCMD-PT-002`, `REQ-SCMD-DI-002`, `REQ-SCMD-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCMD-001` | `**Implements**:` `SWE2-SCMD-001` — module design: per-SWC state machines, 20 ms switch debounce, obstruction estimator, NTC plausibility, bounded recall and error return codes | `UTP-SCMD-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SCMD-DI-003`, `REQ-SCMD-CF-003`, `REQ-SCMD-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SCMD-001` | `**Implements**:` `SWE3-SCMD-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, profile CRC and Dem call | `UTP-SCMD-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SCMD-SF-002`, `REQ-SCMD-SE-002`, `REQ-SCMD-FN-003` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SCMD-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SCMD-001`/`002`, `HAZ-SCMD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SCMD-001`, `STP-SCMD-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SCMD-001` | HARA / FTA / FMEA for motion, memory and heater | Feeds `SYS1-SCMD-001` Safety Goal and `SYS2-SCMD-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SCMD-001`, `ITP-SCMD-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SCMD-001`, `UTP-SCMD-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SCMD-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — memory recall, obstruction and heater fault interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM and HPC" as BCM
  participant "SWC-SCM-D-MEM" as MEM
  participant "SWC-SCM-D-MOTION" as MOTION
  participant "SWC-SCM-D-COMFORT-DIAG" as COMFORT
  participant "Axis NTC and comparator hardware" as HW
  participant "Dem" as DEM
  BCM->>MEM: "MemoryRecallReq profile 2 with SecOC freshness"
  MEM->>MEM: "Verify NVM CRC sequence counter and speed zero"
  MEM->>MOTION: "Validated axis targets and mirror profile link"
  MOTION->>HW: "Dual-inverted enable and H-bridge drive"
  HW-->>MOTION: "Motor current and Hall edge rate"
  HW-->>MOTION: "Obstruction current above reference and Hall drop"
  MOTION->>HW: "Stop and reverse up to 20 mm or 2 s"
  MOTION->>DEM: "Dem_SetEventStatus obstruction reversal with snapshot"
  BCM->>COMFORT: "SeatHeatCmd level 2"
  COMFORT->>HW: "PWM heater high-side and NTC readback"
  HW-->>COMFORT: "NTC open fault"
  HW->>HW: "Independent hardware heater cut-off"
  COMFORT->>DEM: "Dem_SetEventStatus heater NTC fault"
```

Traces: `REQ-SCMD-FN-002`, `REQ-SCMD-FN-003`, `REQ-SCMD-DI-003`, `REQ-SCMD-EN-003`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-SCM-D-MEM` | `SWC-BD-SEAT-MEM` | ASIL-A *(illustrative; canonical profile integrity)* | CRC-protected memory profiles, key-linked recall/easy-entry arbitration, mirror profile link |
| `SWC-SCM-D-MOTION` | `SWC-BD-SEAT-POS` | ASIL-B *(illustrative)* | Multi-axis H-bridge drive, soft stops, current budget, obstruction reversal |
| `SWC-SCM-D-COMFORT-DIAG` | `SWC-BD-SEAT-MASSAGE` + `SWC-BD-DIAG` | ASIL-B heater / QM diagnostics | Heater NTC closed loop and hardware cut-off, massage/lumbar/ventilation duty, UDS/Dem/NVM gateway |

### 5.1 `SWC-SCM-D-MEM` — Memory Profiles, Recall and Easy Entry/Exit

**Responsibility.** Store/validate profile axis vectors with CRC and sequence counter in double-buffered NVM, arbitrate key-linked recall and easy-entry requests against vehicle-stationary status and manual override, and coordinate exterior mirror profile commands over CAN FD / LIN [Ref 7].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  RECALL["CAN FD MemoryRecallReq and EasyEntryReq"] --> SEC["SecOC and E2EXf check"]
  KEY["Key profile identity from PEPS"] --> AUTH["Profile authorization"]
  SEC --> ARB["Recall arbiter"]
  AUTH --> ARB
  SPEED["VehicleSpeed and gear status"] --> INTER["Stationary interlock"]
  INTER --> ARB
  NVM["Double-buffered NVM profiles"] --> CRC["CRC and sequence counter check"]
  CRC --> ARB
  SW["Manual seat switches"] --> OVERRIDE["Manual override and abort"]
  OVERRIDE --> ARB
  ARB --> TARGET["Validated axis targets to MOTION"]
  ARB --> MIR["MirrorProfileCmd to ZCU-FL"]
  ARB --> DEM["Dem NVM or interlock fault"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms memory runnable entry"] --> SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Reject request, hold position, Dem security event"]
  SECOK -->|"Yes"| NVMCRC["Profile CRC and sequence counter valid"]
  NVMCRC -->|"No"| FALLBACK["Reject profile, retain last valid profile, Dem NVM DTC"]
  NVMCRC -->|"Yes"| ZERO["Vehicle speed zero and no manual switch"]
  ZERO -->|"No"| ABORT["Abort recall within 100 ms, hold position"]
  ZERO -->|"Yes"| SEND["Issue axis targets and mirror profile link"]
  SEND --> MON["Monitor position feedback and obstruction"]
  MON -->|"Invalid feedback or obstruction"| ABORT
  MON -->|"Targets reached"| DONE["Publish MemoryProfileStatus"]
```

#### 5.1.3 Interaction sequence (memory recall abort on manual override)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-SCM-D-MEM" as MEM
  participant "SWC-SCM-D-MOTION" as MOTION
  participant "Local seat switches" as SW
  participant "Dem" as DEM
  BCM->>MEM: "MemoryRecallReq profile 1 with SecOC freshness"
  MEM->>MEM: "Verify NVM CRC sequence counter and speed zero"
  MEM->>MOTION: "Validated axis targets"
  SW->>MOTION: "Manual recline switch pressed"
  MOTION->>MEM: "Manual override abort request"
  MEM->>MOTION: "Abort recall within 100 ms and hold position"
  MEM->>DEM: "Dem_SetEventStatus recall aborted by manual input"
  MEM-->>BCM: "MemoryProfileStatus ABORTED"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "MEM_IDLE" as MEM_IDLE
  state "RECALL_ACTIVE" as RECALL_ACTIVE
  state "EASY_ENTRY" as EASY_ENTRY
  state "ABORTING" as ABORTING
  state "PROFILE_INVALID" as PROFILE_INVALID
  [*] --> MEM_IDLE
  MEM_IDLE --> RECALL_ACTIVE: "Valid profile speed zero and no manual input"
  MEM_IDLE --> EASY_ENTRY: "Authenticated easy-entry request"
  RECALL_ACTIVE --> ABORTING: "Manual switch obstruction or speed nonzero"
  EASY_ENTRY --> ABORTING: "Manual switch or obstruction"
  ABORTING --> MEM_IDLE: "Motors de-energised within 100 ms"
  MEM_IDLE --> PROFILE_INVALID: "NVM CRC or sequence counter fail"
  PROFILE_INVALID --> MEM_IDLE: "Profile relearned and CRC verified"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `MemoryRecallReq`, `EasyEntryReq`, `VehicleSpeed`, key profile identity, manual switches, NVM dataset, axis feedback. Outputs: validated axis targets, `MirrorProfileCmd`, `MemoryProfileStatus`, Dem events. Scheduling: 10 ms cyclic, event-driven NVM write with power-loss-safe double buffer *(assumption)*. Calibration: profile count, recall abort timer 100 ms *(illustrative)*, mirror-link axis map. Failure modes: NVM CRC failure `B2217-04` *(illustrative)*, speed interlock violation `U0100`, E2E/SecOC reject -> reject profile, retain last valid profile, abort recall, no unintended motion.

### 5.2 `SWC-SCM-D-MOTION` — Axis Drive, Soft Stops and Obstruction Reversal

**Responsibility.** Execute manual and recall axis targets in a 5 ms safety task with dual-channel current/Hall plausibility, hardware comparator cut-off, soft stops and calibrated obstruction reversal [Ref 7].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  TARGET["Manual switch or MEM axis targets"] --> E2E["E2EXf and command validity"]
  E2E --> BUDGET["Simultaneous axis and current budget"]
  BUDGET --> EST["Obstruction estimator and position model"]
  HALL["Hall pulses and potentiometer"] --> PL["Current and position plausibility"]
  CUR["Axis current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware axis cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Fore-aft height recline tilt motors"]
  EST --> REV["Reversal distance timer"]
  REV --> HB
  EST --> DEM["Dem stall Hall and obstruction events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms motion safety task"] --> FBOK["Hall and potentiometer plausible"]
  FBOK -->|"No"| SAFE["De-energise affected axis, inhibit recall, Dem position DTC"]
  FBOK -->|"Yes"| SUPPLY["Supply within valid range"]
  SUPPLY -->|"No"| PARK["Park all axes off, Dem supply DTC"]
  SUPPLY -->|"Yes"| STOP["Calibrated soft stop or end limit reached"]
  STOP -->|"Yes"| DEENER["De-energise axis within 100 ms"]
  STOP -->|"No"| BUDGET["Axis current budget OK"]
  BUDGET -->|"No"| SHED["Defer lower-priority axis"]
  BUDGET -->|"Yes"| OBSTR["Current above reference and Hall rate drop"]
  OBSTR -->|"Yes"| CUT["Hardware cut-off and reverse up to 20 mm or 2 s"]
  OBSTR -->|"No"| THERM["H-bridge I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit axis until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with bounded travel"]
```

#### 5.2.3 Interaction sequence (obstruction reversal during recall)

```mermaid
sequenceDiagram
  participant "SWC-SCM-D-MEM" as MEM
  participant "SWC-SCM-D-MOTION" as MOTION
  participant "Axis current Hall and comparator" as HW
  participant "Dem" as DEM
  MEM->>MOTION: "Validated fore-aft target with recall priority"
  MOTION->>HW: "Dual-inverted enable and H-bridge drive"
  HW-->>MOTION: "Hall pulses and motor current every 5 ms"
  HW-->>MOTION: "Current above reference and Hall pulse-rate drop"
  HW->>HW: "Independent comparator cut-off"
  MOTION->>HW: "Reverse axis up to 20 mm or 2 s then de-energise"
  MOTION->>MEM: "Obstruction abort recall"
  MOTION->>DEM: "Dem_SetEventStatus obstruction reversal"
  MEM-->>MOTION: "Recall cancelled, manual adjustment retained"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "AXIS_IDLE" as AXIS_IDLE
  state "MANUAL_DRIVE" as MANUAL_DRIVE
  state "RECALL_DRIVE" as RECALL_DRIVE
  state "OBSTRUCTION_REVERSE" as OBSTRUCTION_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "POSITION_FAULT" as POSITION_FAULT
  [*] --> AXIS_IDLE
  AXIS_IDLE --> MANUAL_DRIVE: "Valid switch request"
  AXIS_IDLE --> RECALL_DRIVE: "Validated MEM target"
  MANUAL_DRIVE --> AXIS_IDLE: "Switch released or soft stop reached"
  RECALL_DRIVE --> AXIS_IDLE: "Target reached"
  MANUAL_DRIVE --> OBSTRUCTION_REVERSE: "Current high and Hall rate drop"
  RECALL_DRIVE --> OBSTRUCTION_REVERSE: "Current high and Hall rate drop"
  OBSTRUCTION_REVERSE --> AXIS_IDLE: "Reversal complete and output off"
  RECALL_DRIVE --> THERMAL_INHIBIT: "I2t or H-bridge limit"
  THERMAL_INHIBIT --> AXIS_IDLE: "Cool-down complete"
  MANUAL_DRIVE --> POSITION_FAULT: "Hall or potentiometer implausible"
  POSITION_FAULT --> AXIS_IDLE: "Fault cleared and 0x14 or calibration"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: manual switches, MEM targets, Hall/potentiometer, current shunt, supply, thermal model. Outputs: axis H-bridge enables, `SeatPosStatus`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: soft stops, current budget, simultaneous-axis mask, obstruction threshold and reversal distance up to 20 mm / 2 s *(illustrative)*. Failure modes: Hall stuck/implausible, motor open/short, stall, overcurrent, supply out of range -> de-energise affected axis, hold seat position, inhibit recall, DTC `B2217-01`/`B2217-02` *(illustrative)*.

### 5.3 `SWC-SCM-D-COMFORT-DIAG` — Heater/Comfort Control and Diagnostics Gateway

**Responsibility.** Regulate cushion/backrest heater PWM with NTC feedback and independent hardware thermal cut-off, supervise massage/lumbar/ventilation duty and run time, and provide UDS/UDSonLIN diagnostics, Dem reporting and NVM calibration services [Ref 4, Ref 5, Ref 6, Ref 7].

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
  DIAG["Dcm and Dem"] --> NVM["NVM calibration and variant coding"]
  DIAG --> LINIF["LinIf and LinTp 0x3C 0x3D"]
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms comfort and diagnostic task"] --> AUTH["Protected write authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| NVMCRC["NVM coding and calibration CRC valid"]
  NVMCRC -->|"No"| SAFE["Safe coding, heater off, Dem NVM DTC"]
  NVMCRC -->|"Yes"| NTC["NTC open short implausible or above limit"]
  NTC -->|"Yes"| CUT["Hardware heater cut-off within 1 s, latch off"]
  NTC -->|"No"| HCUR["Heater current out of range"]
  HCUR -->|"Yes"| CUT
  HCUR -->|"No"| DUTY["Massage lumbar ventilation within duty and run time"]
  DUTY -->|"No"| STOP["De-energise comfort output, Dem DTC"]
  DUTY -->|"Yes"| DRIVE["Regulate PWM and publish SeatHeatStatus"]
```

#### 5.3.3 Interaction sequence (UDS authentication and NTC thermal cut-off)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-FL" as ZCU
  participant "SWC-SCM-D-COMFORT-DIAG" as COMFORT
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
  COMFORT-->>TST: "UDS 0x19 DTC read or 0x31 calibration result"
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

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `SeatHeatCmd`, comfort requests, NTC, heater current, UDS frames, NVM coding. Outputs: heater/ventilation/massage/lumbar drives, `SeatHeatStatus`, Dem/security events, UDSonLIN frames. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NTC limit 65 °C *(illustrative, OEM-calibrated)*, hysteresis, massage duty/run time/pressure limits, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: NTC open/short/implausible, heater overcurrent, massage stall, authentication bypass, NVM CRC failure -> hardware heater cut-off, latch affected channel off until cool-down, deny writes, DTC `B2217-07` / `U0140` *(illustrative)*.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Seat-axis obstruction | Current above position-dependent reference + Hall rate drop | Cut H-bridge, reverse up to 20 mm or 2 s, de-energise | `B2217-03` | `0x19`, `0x31` | `REQ-SCMD-FN-002`, `REQ-SCMD-SF-002` |
| Hall or potentiometer implausible | Position plausibility vs current and end-stop model | De-energise affected axis, inhibit recall | `B2217-01` | `0x19`, `0x22`, `0x31` | `REQ-SCMD-SF-003` |
| Memory NVM CRC or sequence fail | Double-buffer CRC on start-up and recall | Reject profile, retain last valid, inhibit auto recall | `B2217-04` | `0x19`, `0x31` profile validate | `REQ-SCMD-FN-003` |
| Recall stationary interlock violated | Vehicle speed and gear E2E check | Abort recall within 100 ms, hold position | `B2217-05` | `0x19`, `0x22` | `REQ-BODY-SEAT-005` |
| Heater NTC open/short or over-temp | ADC plausibility + independent hardware thermal comparator | Hardware cut-off within 1 s, latch off until cool-down | `B2217-07` | `0x19`, `0x22` | `REQ-SCMD-EN-003` |
| Heater or comfort overcurrent / stall | Current sense and duty/run-time monitor | De-energise affected channel, Dem snapshot | `B2217-08` | `0x19`, `0x14` | `REQ-BODY-SEAT-008` |
| Axis or supply out of range | ADC supply monitor + LV 124 profile | Park all axes off, inhibit recall | `B2217-02` | `0x19`, `0x22` | `REQ-BODY-SEAT-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold position, log event | `U0100` | `0x19`, `0x27` gate | `REQ-SCMD-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | Hold last confirmed seat state, deny writes | `B2217-10`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-SCMD-DI-002` |

---

## Reality Cross-Check

- **Per-seat ECU persists as metal.** Production seat control modules integrate multi-axis motor drivers, memory potentiometers, seat heating/ventilation, massage bladders/valves, occupancy interface and CAN/LIN transceivers with load dump and overcurrent protection; high-current heater and motor harnesses terminate inside the seat [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 12, Ref 13]. `ECU-BD-SCM-D` is therefore a logical function allocated to a persistent driver-seat edge ECU on LIN/CAN to `ZCU-FL`, not a pure ZCU software partition. A `ZCU-FL` reset cannot hot-swap seat power stages without duplicated high-current drivers (G-11).
- **ASIL attribution is split by function.** Canonical body requirements allocate ASIL A to memory profile integrity (`REQ-BODY-SEAT-004`) and recall/easy-entry interlocks (`REQ-BODY-SEAT-005`), and ASIL B to travel limits, anti-pinch and heater over-temperature (`REQ-BODY-SEAT-002`, `003`, `007`); the catalogue ASIL-B is an aggregate placeholder pending OEM HARA [Ref 7] (G-03).
- **µA quiescent budget vs 01c mA allocation.** Multiple OEMs target < 100 uA per 12 V ECU [Ref 11], while LV 124 E-19 states <= 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable Terminal 30 supply [Ref 14]. The 01c mA-class per-module assumption cannot be treated as compliant without an OEM closed-circuit exemption; measure after 2 h soak with seat switch/LIN wake polling active (G-01).
- **AUTOSAR mechanism precision and diagnostics hierarchy.** E2EXf is invoked by the RTE and requires the receiving SWC to evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5]. Where the seat module commands LIN switch/actuator satellites, `ZCU-FL` routes DoIP/UDS to the seat module as diagnostic gateway (G-10).
- **Open calibration ledger.** Confirm OEM HARA ASIL A/B split and obstruction/thermal reaction budgets; axis travel envelopes, simultaneous-axis current budget and obstruction thresholds; NTC limit (65 °C *(illustrative)*) and hysteresis with independent hardware cut-off proof; massage/lumbar/ventilation duty and pressure limits; eFuse trip curves and LV 124 E-22 class; E-19 exemption vs µA budget; LIN NAD/schedule map and seat gateway routing; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification; mirror-memory profile ownership with `ECU-BD-MIRROR`.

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
9. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
10. QC/T 1210-2024. [Anti-pinch system for automobile (seat-adjacent motion reference)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
11. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
12. Molex. [Seat control module connector and architecture](https://www.content.molex.com/dxresources/24c2/24c21ec6-e98b-4a37-a584-f39a69aff215.pdf) (accessed 2026-12-26).
13. ICNavigator. [Seat control and comfort overview](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
15. UNECE / ISO. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).

