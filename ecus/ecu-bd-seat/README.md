# ECU-BD-SEAT ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

# ECU-BD-SEAT — Seat Control ECU (Driver/Passenger/Rear): Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-SEAT` · **Canonical name:** Seat Control ECU (driver/passenger/rear) · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-24`, hosted in `ZCU-FL/FR/RL/RR`, `S32K3` SoC class, `LIN, CAN FD`, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** ASIL-B is the catalogue allocation pending OEM HARA; the passenger-occupancy classification interface to restraint control is safety-relevant and ASIL attribution shall be agreed with the OEM restraint HARA (SEooC-FFI caveat). DTC hex codes, NADs, thermal derate limits, motor currents and FTTI are *(illustrative)* / *(assumption)* unless quoted from a cited standard (all accessed 2026-12-26).

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SEAT` is a **logical ECU function** distributed across `ZCU-FL/FR/RL/RR` with persistent per-seat control modules / LIN responder clusters for position, memory, lumbar, massage, heating and ventilation [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. It owns occupancy state acquisition and plausibility, seat-position/memory routing, heater/ventilation eFuse supervision and diagnostic gateway duties while preserving a safe occupancy report to the restraint controller and a safe heater state under single faults.

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-SEAT-HEAT-DIAG` reconstructs memory profiles, heater duty limits and learned position end-stops from CRC-checked double-buffered NVM. Invalid NVM defaults to **occupancy `UNKNOWN` (reported as such, never `EMPTY`), heater off, seat motion disabled** *(assumption)*.
2. **Authority and message validation.** `SeatPosCmd`, `SeatHeatCmd`, `MemoryProfile` and `ShedCommand` CAN FD I-PDUs are checked by AUTOSAR SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE) before delivery [Ref 3, Ref 4]. Crash signals from `ECU-CH-SRS` retain independent E2E and top priority [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-IF-004`.
3. **Occupancy classification and restraint interface.** `SWC-SEAT-OCCUP` combines seat-mat pressure/capacitive sensing with seatbelt-buckle and seat-position plausibility, publishing `OccupancyState` (`EMPTY`, `OCCUPIED_ADULT`, `OCCUPIED_SMALL`, `OBJECT`, `UNKNOWN`) to `ECU-CH-SRS`, `ECU-BD-BCM` and `HPC-CENTRAL`. The restraint controller applies its own deployment strategy; `ECU-BD-SEAT` never commands airbag suppression or deployment directly (DASS boundary [Ref 15]).
4. **Position and memory routing.** `SWC-SEAT-ROUTE` arbitrates local switch, memory-recall and HPC requests, enforces end-stop and obstruction supervision, staggers simultaneous motor starts by 50–150 ms *(illustrative)* and inhibits motion during a valid crash signal.
5. **Heater and eFuse supervision.** `SWC-SEAT-HEAT-DIAG` drives heated/ventilated seat outputs through eFuse channels with current/temperature feedback, derates on junction-temperature rise and cuts off on short circuit; each channel is bound to wire gauge and I2t curve (G-09) [Ref 14].
6. **Crank shedding and parked current.** Seat heating and ventilation are shed early during cold-crank dip, ahead of compliant exterior lighting, PEPS wake and emergency unlock [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-EN-004`. Always-on blocks target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01.
7. **Diagnostics and calibration.** UDS `0x10`/`0x3E`/`0x28`/`0x85`/`0x22`/`0x2E`/`0x19`/`0x14` over DoIP/CAN FD and UDSonLIN `0x3C`/`0x3D` to seat responders; `0x27` SecurityAccess or `0x29` Authentication gates heater current limits, occupancy thresholds and memory-learn routines [Ref 5, Ref 6].
8. **Update lifecycle and security.** UN R156 01-series signed A/B images preserve occupancy calibration and memory profiles on rollback; security events are forwarded to `ECU-SY-SEC` without exporting key material *(assumption)* [Ref 16].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SEAT` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / not primary.** Seat motion and thermal hazards have sub-second reaction budgets handled in the ZCU/edge I/O island; occupancy classification feeds an ASIL-D restraint HARA owned by `ECU-CH-SRS`, so no separate discrete edge ECU is created by `ECU-BD-SEAT` *(assumption)* [Ref 15]. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-FL/FR/RL/RR` host seat control partitions, CAN FD zone access, LIN responder channels to per-seat modules and high-side/eFuse heater outputs [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; persistent seat edge ECUs remain valid (G-02). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Comfort profile choreography, wellness/thermal optimisation and OTA orchestration remain on `HPC-CENTRAL`; seat executes authenticated commands and holds safe heater-off / occupied-unknown state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Seat comfort policy can be mirrored on a peer ZCU, but position motor and heater power stages cannot be host-swapped at runtime without duplicated high-side drivers (G-11) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy seat control modules with local memory/heating may persist during phased migration; no new safety occupancy mechanism is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL/FR/RL/RR` seat control partitions plus LIN/CAN FD per-seat modules (driver, passenger, rear) and occupancy mat interface; split logic-in-ZCU / power-at-edge per variant (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; occupancy analogue front-end performance is supplier/OEM calibrated. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Networks** | CAN FD zone bus (ISO 11898-1/-2, little-endian unless contract states otherwise), LIN 2.2A / ISO 17987 commander at 19.2 kbit/s typical within 1–20 kbit/s, 1–8 data bytes with PID parity and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum [Ref 6, Ref 7]; 1000BASE-T1 SOME/IP comfort services and DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 13]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 13]; 12 V LV 124 limits do not transfer directly. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 14]. E-22 withstand 3× nominal for 30 min at `Tmax` where applicable; heater nominal current and eFuse I2t curve are *(illustrative)* pending wire/seat-foam thermal validation [G-09]. |
| **Thermal / EMC** | Heater eFuse derate start 105 °C and cut-back 125 °C *(illustrative)*, plus seat-surface temperature limit calibrated to avoid burn hazard *(illustrative)*; ISO 16750-2 excludes EMC [Ref 13], so CISPR 25, ISO 11452 and UN R10 apply separately. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for seat motion obstruction, heater thermal protection and occupancy plausibility; the downstream restraint decision is outside this ECU's safety goal and must be settled in the OEM HARA [Ref 15, Ref 17]; SecOC/E2E and `0x27`/`0x29` gate on calibration *(assumption)* [Ref 3, Ref 5]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SEAT` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2 front seats with heating and basic manual/electrical adjust; no rear seats, massage or ventilation | `SWC-SEAT-ROUTE` disables rear and massage channels by configuration gate; `SWC-SEAT-HEAT-DIAG` uses 2 heater I2t groups |
| `VAR-PSUV-001` (premium SUV) | 4–6 seats, front memory/lumbar/massage/ventilation, rear heating, occupant classification on front seats | Full `0x31` end-stop/occupancy calibration; hierarchical UDSonLIN ZCU ↔ seat DCU gateway active [G-10] |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced front-seat heating and duty cycle, simplified comfort and no rear occupancy | 24 V eFuse trip curves and ISO 16750-2 code E qualification; shed order prioritises front occupant comfort and lighting |

### 1.5 Diagram — logical and physical seat topology

```mermaid
flowchart TD
  HMI["HMI and HPC comfort profile"] -->|"SOME/IP and CAN FD with SecOC"| GW["ZCU-FL FR RL RR gateway"]
  SW["Local seat switches"] -->|"LIN 2.2A"| ROUTE["SWC-SEAT-ROUTE"]
  GW --> ROUTE
  GW --> OCC["SWC-SEAT-OCCUP"]
  GW --> HEAT["SWC-SEAT-HEAT-DIAG"]
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ROUTE
  PWR["ECU-EN-PWR ShedCommand"] --> HEAT
  OCC -->|"OccupancyState with validity"| SRS
  OCC -->|"Seatbelt and buckle plausibility"| BCM["ECU-BD-BCM"]
  ROUTE --> MOT["Seat adjustment motors and memory"]
  HEAT --> EFUSE["Heater and ventilation eFuse groups"]
  EFUSE --> PAD["Seat heater pad and blower"]
  OCC --> DEM["Dem and Dcm"]
  HEAT --> DEM
  ROUTE --> DEM
  WDG["SBC independent watchdog"] --> EFUSE
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-SEAT-FN-001`..`003`, `REQ-BD-IF-004`, `REQ-BD-SF-004`.

### 1.6 Diagram — occupancy and heater power/signal path

```mermaid
flowchart LR
  subgraph OCCPATH["Occupancy classification path"]
    MAT["Pressure and capacitive mat"] --> AFE["Analogue front-end and ADC"]
    BELT["Buckle and seat position"] --> PL["Plausibility and plausibility fault"]
    AFE --> PL
    PL --> STATE["OccupancyState with UNKNOWN fallback"]
  end
  subgraph HEATPATH["Heater power path"]
    CMD["Authenticated SeatHeatCmd"] --> E2E["E2EXf and SecOC check"]
    E2E --> SHED["Shed and thermal arbiter"]
    SHED --> EFUSE["eFuse I2t and comparator"]
    EFUSE --> PAD["Heater pad and ventilation"]
  end
  subgraph HW["Independent safety path"]
    CMP["Overcurrent comparator"] --> CUT["Hardware output cut-off"]
    WDG["SBC watchdog"] --> CUT
  end
  CUT --> EFUSE
  STATE --> SRSIF["ECU-CH-SRS interface"]
  EFUSE --> DEM["Dem snapshot and DTC"]
  SHED --> DEM
```

Traces: `REQ-SEAT-SF-001`..`003`, `REQ-SEAT-EN-003`, [Ref 15, G-09].

---

## 2. Use-Case Catalogue (6 `UC-SEAT-*`)

All ASIL tags, budgets and debounce values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SEAT-01` | Occupancy classification and restraint interface | Seat mat, buckle and position signals valid; KL15 or crash wake | `SWC-SEAT-OCCUP` | ASIL-B *(illustrative; OEM restraint HARA pending)* | `OccupancyState` with validity flag sent to `ECU-CH-SRS`; `UNKNOWN` on sensor or plausibility fault | `REQ-BD-SF-001`, DASS boundary [Ref 15] |
| `UC-SEAT-02` | Seat position and memory recall with obstruction supervision | Authenticated `SeatPosCmd` or memory profile; end-stops learned | `SWC-SEAT-ROUTE` | ASIL-B *(illustrative)* | Staggered motor start 50–150 ms *(illustrative)*, obstruction cut-off, end-stop confirmation | `REQ-BD-SF-002`, `REQ-BD-CF-002` |
| `UC-SEAT-03` | Heater/ventilation eFuse and thermal derate | `SeatHeatCmd`; current and seat-surface/junction temperature sensed | `SWC-SEAT-HEAT-DIAG` | ASIL-B *(illustrative)* | Derate on temperature rise, hardware cut-off on short, Dem snapshot of current and temperature | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `B2217` |
| `UC-SEAT-04` | Cold-crank load shedding and recovery | ISO 16750-2 starting dip / `ShedCommand` [Ref 13] | `SWC-SEAT-HEAT-DIAG`, `SWC-SEAT-OCCUP` | ASIL-B occupancy retention *(illustrative)* | Seat heater and ventilation shed first; occupancy state and restraint interface retained; resync before heater re-enable | `UC-BD-11`, `REQ-BD-EN-004`, `REQ-BD-EN-005` |
| `UC-SEAT-05` | Crash inhibit and safe occupancy report | E2E-valid crash signal from `ECU-CH-SRS` | `SWC-SEAT-ROUTE`, `SWC-SEAT-OCCUP` | ASIL-B *(illustrative)* | Inhibit all seat motor motion, stop seat heating, report last validated occupancy with timestamp | `UC-BD-10`, `REQ-BD-FN-004`, `REQ-BD-IF-004` |
| `UC-SEAT-06` | Diagnostics, calibration and signed update | Authorised tester via DoIP/UDS or UDSonLIN; `0x27`/`0x29` before writes | `SWC-SEAT-HEAT-DIAG`, all SWCs | QM / ASIL-B / security P1 | `0x22` DID read, `0x2E` gated write, `0x31` mat/end-stop/heater calibration, `0x19`/`0x14` DTC, UN R156 rollback | `UC-BD-12`, `REQ-BD-DI-001`..`004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SEAT-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-FN-001` | SYS.1 | The ECU shall classify front-seat occupancy as `EMPTY`, `OCCUPIED_ADULT`, `OCCUPIED_SMALL`, `OBJECT` or `UNKNOWN` using pressure/capacitive sensing plus buckle and position plausibility, publishing validity flags to `ECU-CH-SRS`; the restraint controller retains sole deployment authority *[SEooC boundary]*. | Prevent misclassification while respecting DASS/airbag suppression safety boundary. | ASIL-B *(illustrative; OEM HARA pending)* / P0 | `REQ-BD-SF-001`, `REQ-BODY-SEAT-001`, DASS definition [Ref 15] | Occupancy bench with anthropomorphic and object loads + buckle fault injection | `UC-SEAT-01` |
| `REQ-SEAT-FN-002` | SWE.1 | On authenticated `SeatPosCmd` or memory recall, the ECU shall drive seat adjustment motors with obstruction and end-stop supervision, stagger concurrent motor starts *(illustrative 50–150 ms)* and inhibit all motion on E2E-valid crash signal. | Prevent trap injury, electrical overload and post-crash motion. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BD-FN-004`, `REQ-BD-PT-003` | HIL obstruction, end-stop and crash-inhibit test | `UC-SEAT-02`, `UC-SEAT-05` |
| `REQ-SEAT-FN-003` | SWE.1 | On heater open/short load, over-temperature or supply dip, the ECU shall derate or cut back to heater-off, report a Dem event with snapshot and keep the occupancy interface available. | Prevent seat-foam burn and wire overheating while preserving restraint inputs. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `REQ-BD-DI-003` | Heater fault injection and thermal chamber test | `UC-SEAT-03`, `UC-SEAT-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-PT-001` | SYS.2 | Occupancy validity transition and publication latency shall be <=100 ms *(illustrative)* and heater overcurrent hardware cut-off <=20 ms *(assumption)*; the safety reaction stays in the ZCU/edge I/O island with no dependence on `HPC-CENTRAL` or Ethernet. | Bound thermal and restraint-interface reaction locally. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-001`, `REQ-BD-SF-002` | Timestamped bus trace and hardware cut-off measurement | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-PT-002` | SWE.2 | `SWC-SEAT-OCCUP` shall run in a 10 ms cyclic task, `SWC-SEAT-ROUTE` in a 10 ms task and `SWC-SEAT-HEAT-DIAG` in a 5 ms task with WCET <=30 % of each period *(illustrative)*; LIN 2.2A responders run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6, Ref 7]. | Deterministic isolation of safety-relevant occupancy and thermal supervision. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET measurement on target and LIN schedule audit | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-PT-003` | NFR | Seat-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V with wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 14, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class parked-current targets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-SEAT-04`, `UC-SEAT-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-SF-001` | SYS.1 | Safety Goal: prevent seat-motion trap injury, seat-heater thermal hazard and unsafe occupancy information under single-point faults in `ECU-BD-SEAT`; ASIL-B is the catalogue allocation pending OEM restraint HARA [Ref 15, Ref 17]. | Concept-phase safety goal with SEooC-FFI caveat at the restraint boundary. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, [Ref 15] | HARA, FTA, FMEDA and OEM interface review | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-SF-002` | SYS.2 | TSR: safety-relevant seat enables and occupancy state shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation or publication, eFuse hardware cut-off and an SBC independent watchdog; safe state = motors off, heater off, `OccupancyState = UNKNOWN` on fault. | Detect random and systematic faults; ensure FFI between ASIL-B occupancy/thermal and QM comfort runnables per ISO 26262-9 [Ref 17]. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on mat ADC, CRC, counter, dual-word and watchdog | `UC-SEAT-01`, `UC-SEAT-02`, `UC-SEAT-03` |
| `REQ-SEAT-SF-003` | SWE.1 | SSR: a `ShedCommand` shall never invalidate the `UNKNOWN` occupancy fallback or the crash-inhibit path; E2E/SecOC rejection shall hold last safe state, disable motion and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BD-EN-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-SEAT-04`, `UC-SEAT-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-SE-001` | SYS.2 | CAN FD `SeatPosCmd`, `SeatHeatCmd`, `MemoryProfile` and `OccupancyState` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Authenticity and freshness of comfort commands and occupancy reports. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-SEAT-01`, `UC-SEAT-02` |
| `REQ-SEAT-SE-002` | SWE.1 | Protected diagnostic writes to occupancy thresholds, heater current limits, eFuse trip curves and memory profiles shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 5, Ref 16]. | Block unauthorised weakening of occupancy or thermal protection. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-SEAT-06` |
| `REQ-SEAT-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, LIN NAD spoofing and SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-SEAT-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* and UDSonLIN `0x3C`/`0x3D` for seat responders [Ref 5, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance and UDSonLIN multi-frame test | `UC-SEAT-06` |
| `REQ-SEAT-DI-002` | SWE.1 | On occupancy, heater or motion faults the ECU shall store a DTC snapshot of battery voltage, ambient/junction temperature, mat ADC value, buckle state, heater current and SecOC/E2E failure counters *(illustrative)*. | Field root cause for intermittents and moisture-related mat faults [Ref 18]. | QM / ASIL-B *(illustrative)* | `REQ-BD-DI-003`, `REQ-BODY-SYS-021` | Fault injection plus `0x19` snapshot readback | `UC-SEAT-01`, `UC-SEAT-03` |
| `REQ-SEAT-DI-003` | SWE.3 | `0x31` RoutineControl shall cover occupancy-mat offset learn, seat end-stop learn, heater eFuse self-test and memory-profile checksum verification, storing pass/fail and checksum in NVM [Ref 5]. | Traceable EOL and service calibration. | ASIL-B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 5] | EOL HIL plus calibration-corruption test | `UC-SEAT-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent rear seats, massage, ventilation and memory channels at a configuration gate; invalid CRC defaults to heater off, motion disabled and `OccupancyState = UNKNOWN` where occupancy is fitted. | Single binary family with deterministic safe fallback. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-004` | Variant matrix HIL and NVM CRC corruption test | `UC-SEAT-02`, `UC-SEAT-06` |
| `REQ-SEAT-CF-002` | SWE.2 | LDF, NAD tables, seat-motor end-stop map and heater eFuse trip curves shall be variant-generated with CRC-protected calibration sets bound to wire gauge and I2t curve (G-09) [Ref 6, Ref 7, Ref 14]. | Avoid frame collision, calibration drift and wire damage. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004`, G-09 | LDF static audit and eFuse I2t bench trace | `UC-SEAT-03` |
| `REQ-SEAT-CF-003` | SWE.2 | Market coding shall select regional restraint-interface semantics and occupancy-report labels by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 13, Ref 15]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-SEAT-01`, `UC-SEAT-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE [Ref 2] and SecOC MAC + freshness on `SeatPosCmd`, `SeatHeatCmd` and `OccupancyState` [Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SEAT-01`, `UC-SEAT-02` |
| `REQ-SEAT-IF-002` | SWE.2 | LIN seat switch, motor and heater responder frames shall carry 1–8 data bytes with PID parity and enhanced checksum; diagnostic `0x3C`/`0x3D` uses classic checksum; safety-relevant occupancy/motion frames add a payload counter *(illustrative)* [Ref 6, Ref 7]. | Detect corrupted or stale local responder data. | ASIL-B *(illustrative)* / P1 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter injection | `UC-SEAT-02`, `UC-SEAT-06` |
| `REQ-SEAT-IF-003` | SWE.1 | `OccupancyState`, `SeatPosition`, `HeaterStatus` and `ShedCommand` over CAN FD / SOME-IP shall carry explicit invalid/stale flags and a 100 ms *(illustrative)* heartbeat; loss of heartbeat shall never assert seat motion or heater-on. | Preserve safe state on service loss. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | SiL service-loss test and E2E status check | `UC-SEAT-01`, `UC-SEAT-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SEAT-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 13]. | Electrical stress survival without unsafe heater or motion state. | ASIL-B *(illustrative)* / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-SEAT-04` |
| `REQ-SEAT-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 14]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 13]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SEAT-03` |
| `REQ-SEAT-EN-003` | HWE | Heater eFuse and motor drivers shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 105 °C / cut-off 125 °C illustrative)*; seat-surface temperature limit and outputs surviving LV 124 E-22 3× nominal for 30 min at `Tmax` require OEM thermal and wire validation [Ref 14, G-09]. | Prevent seat-foam burn, wire damage and motor fire risk. | ASIL-B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, G-09 | Thermal chamber load test and eFuse trip measurement | `UC-SEAT-03`, `UC-SEAT-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SEAT-001` | D4 seat intent: occupancy plausibility, safe position/memory motion, thermal-safe heating, crank shedding and diagnostics across `VAR-*` | `ATP-SEAT-001` (Acceptance Test Plan) | Vehicle-level occupancy, comfort and thermal acceptance | `REQ-SEAT-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-SEAT-001` | Vehicle functional and safety goals: occupancy interface to restraint controller, motion trap and heater burn prevention, HARA confirmation *(illustrative ASIL-B)* | `ATP-SEAT-002` (Vehicle Acceptance) | Occupancy load-matrix and restraint-interface HARA sign-off | `REQ-SEAT-FN-001`, `REQ-SEAT-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SEAT-001` | Allocation to `ZCU-FL/FR/RL/RR`, CAN FD + LIN, TSR dual-channel plausibility, eFuse hardware cut-off, FFI, SecOC/E2EXf | `STP-SEAT-001` (System Test Plan) | HIL occupancy fault injection, crank dips, crash inhibit and heater stall | `REQ-SEAT-PT-001`, `REQ-SEAT-SF-002`, `REQ-SEAT-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SEAT-001` | Mat analogue front-end, high-side/eFuse heater groups, current/temperature sensing, LIN/CAN FD transceivers, SBC watchdog and hardware cut-off | `STP-SEAT-002` (Hardware Integration Test) | Bench electrical stress, short circuit, E-19/E-22, thermal derate | `REQ-SEAT-EN-001`..`003`, `REQ-SEAT-SF-002` | **Status**: Approved |
| `SWE.1` | `SWE1-SEAT-001` | Software safety and security requirements: dual-inverted enables, occupancy validity flags, E2E checks, SecOC rejection, `UNKNOWN` fallback, Dem reporting | `ITP-SEAT-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-SEAT-SF-003`, `REQ-SEAT-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SEAT-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-SEAT-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SEAT-PT-002`, `REQ-SEAT-DI-001`, `REQ-SEAT-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SEAT-001` | Module/detailed design: per-SWC state machines, occupancy plausibility, motor stagger, heater derate curves, bounded loops and error codes | `UTP-SEAT-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SEAT-DI-002`, `REQ-SEAT-CF-003`, `REQ-SEAT-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SEAT-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-SEAT-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SEAT-SF-002`, `REQ-SEAT-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SEAT-001`..`002` | `DOM-SEAT-001`, `SYS1-SEAT-001` | `REQ-SEAT-FN-001`..`003`, `REQ-SEAT-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-SEAT-01`..`06` pass; occupancy matrix and restraint interface signed off |
| System | `STP-SEAT-001`..`002` | `SYS2-SEAT-001`, `HWE-SEAT-001` | **Implements**: `SYS2-SEAT-001`, `HWE-SEAT-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FFI, E-19/E-22 and thermal derate pass |
| Integration | `ITP-SEAT-001`..`002` | `SWE1-SEAT-001`, `SWE2-SEAT-001` | **Implements**: `SWE1-SEAT-001`, `SWE2-SEAT-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, variant coding and occupancy fallback pass |
| Unit | `UTP-SEAT-001`..`002` | `SWE3-SEAT-001`, `SWE4-SEAT-001` | **Implements**: `SWE3-SEAT-001`, `SWE4-SEAT-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on safety guards; WCET within budget |

`SWE1-SEAT-001` **Implements**: `SYS2-SEAT-001`; `SWE2-SEAT-001` **Implements**: `SWE1-SEAT-001`; `SWE3-SEAT-001` **Implements**: `SWE2-SEAT-001`; `SWE4-SEAT-001` **Implements**: `SWE3-SEAT-001`. **Status**: Approved *(pending OEM HARA, TARA and calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SEAT-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SEAT-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SEAT-001`, `STP-SEAT-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SEAT-001` | HARA / FTA / FMEA for occupancy, motion trap and heater thermal | Feeds `SYS1-SEAT-001` Safety Goal and `SYS2-SEAT-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SEAT-001`, `ITP-SEAT-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SEAT-001`, `UTP-SEAT-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SEAT-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — occupancy, crank shed and crash interaction

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "ECU-EN-PWR" as PWRMGR
  participant "SWC-SEAT-OCCUP" as OCC
  participant "SWC-SEAT-ROUTE" as ROUTE
  participant "SWC-SEAT-HEAT-DIAG" as HEAT
  participant "Dem and Dcm" as DEM
  OCC->>SRS: "OccupancyState with validity and E2E"
  ROUTE->>OCC: "SeatPosition and buckle plausibility"
  HEAT->>DEM: "Thermal derate event and snapshot"
  PWRMGR->>HEAT: "ShedCommand cold crank"
  HEAT->>HEAT: "Shed heater and ventilation, retain occupancy"
  HEAT-->>OCC: "Occupancy interface retained"
  SRS->>ROUTE: "Crash signal with independent E2E"
  ROUTE->>ROUTE: "Inhibit all seat motion"
  ROUTE->>DEM: "Snapshot voltage and seat position"
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-003`, `REQ-SEAT-EN-001`, `REQ-BD-FN-004`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-SEAT-OCCUP` | `SWC-BD-OCCUP` | ASIL-B | Occupancy classification, buckle/position plausibility, `UNKNOWN` fail-safe and restraint interface |
| `SWC-SEAT-ROUTE` | `SWC-BD-SEAT-ROUTE` | ASIL-B | Seat position/memory/lumbar/massage motor routing, obstruction and end-stop supervision, crash inhibit |
| `SWC-SEAT-HEAT-DIAG` | `SWC-BD-HEATER` + `SWC-BD-DIAG` | ASIL-B / QM | Heater/ventilation eFuse supervision, thermal derate, crank shed, UDS/UDSonLIN diagnostics |

### 5.1 `SWC-SEAT-OCCUP` — Occupancy Classification and Plausibility

**Responsibility.** Classify seat occupancy from mat pressure/capacitive sensing plus buckle and seat-position plausibility and publish `OccupancyState` with validity to `ECU-CH-SRS` and `ECU-BD-BCM`; on any sensor or plausibility fault publish `UNKNOWN` with validity false so the restraint controller applies its own safe strategy [Ref 15].

**Implements**: `SWE1-SEAT-001`, `REQ-SEAT-FN-001`, `REQ-SEAT-SF-002`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  MAT["Pressure and capacitive mat ADC"] --> FILT["Filter and moisture compensation"]
  BUCKLE["Buckle switch and seat position"] --> PL["Plausibility and classifier"]
  FILT --> PL
  NVM["NVM occupancy thresholds"] --> PL
  PL --> VAL["Validity gate and dual-inverted state"]
  VAL --> SRS["OccupancyState to ECU-CH-SRS with E2E"]
  VAL --> DEM["Dem plausibility fault reporting"]
  WDG["SBC watchdog"] --> VAL
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-002`, `REQ-SEAT-DI-002`, [Ref 15, Ref 18].

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["10 ms occupancy runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| UNK["Publish UNKNOWN validity false and Dem"]
  CFG -->|"Yes"| ADC["Mat ADC within range and no moisture fault"]
  ADC -->|"No"| UNK
  ADC -->|"Yes"| PL["Buckle and seat-position plausibility OK"]
  PL -->|"No"| UNK
  PL -->|"Yes"| CLASS["Classify EMPTY ADULT SMALL or OBJECT"]
  CLASS --> STABLE["Hysteresis and debounce stable"]
  STABLE -->|"No"| HOLD["Hold last validated state with timestamp"]
  STABLE -->|"Yes"| PUB["Publish dual-inverted OccupancyState with E2E"]
  UNK --> DEM["Dem event with mat ADC and temperature snapshot"]
```

Traces: `REQ-SEAT-SF-002`, `REQ-SEAT-DI-002`; thresholds and debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (mat fault and restraint interface fallback)

```mermaid
sequenceDiagram
  participant "Seat mat and buckle" as HW
  participant "SWC-SEAT-OCCUP" as OCC
  participant "ECU-CH-SRS" as SRS
  participant "Dem" as DEM
  HW-->>OCC: "Mat ADC and buckle state"
  OCC->>SRS: "OccupancyState OCCUPIED_ADULT validity true with E2E"
  HW-->>OCC: "Moisture induced ADC out of range"
  OCC->>OCC: "Plausibility fail, set UNKNOWN validity false"
  OCC->>SRS: "OccupancyState UNKNOWN validity false with E2E"
  OCC->>DEM: "Dem occupancy sensor fault with snapshot"
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-003`, `REQ-SEAT-DI-002`, [Ref 18].

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "OCC_INIT" as INIT
  state "OCC_VALID" as VALID
  state "OCC_UNSTABLE" as UNSTABLE
  state "OCC_UNKNOWN" as UNKNOWN
  [*] --> INIT
  INIT --> UNKNOWN: "NVM or ADC invalid"
  INIT --> VALID: "Calibration and ADC valid"
  VALID --> UNSTABLE: "Classifier hysteresis pending"
  UNSTABLE --> VALID: "Stable classification confirmed"
  VALID --> UNKNOWN: "Sensor or plausibility fault"
  UNSTABLE --> UNKNOWN: "Fault during transition"
  UNKNOWN --> VALID: "Fault cleared and offset relearned"
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Mat pressure/capacitive ADC, buckle switch, seat position, NVM thresholds, temperature compensation, `E2EXf` status. |
| **Outputs** | `OccupancyState`, `OccupancyValidity`, dual-inverted state word, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; WCET <=30 % of period *(illustrative)* [Ref 17]. |
| **Calibration** | Mat offset/gain, temperature and moisture compensation, class thresholds, hysteresis/debounce *(illustrative)*; CRC-protected NVM selected by `VAR-*`. |
| **Failure modes / DTC / UDS** | Mat ADC out of range `B2217-01` *(illustrative)*; moisture/plausibility fault `B2217-02` *(illustrative)*; buckle disagreement `B2217-03` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, mat learn via `0x31` [Ref 5, Ref 18]. |

---

### 5.2 `SWC-SEAT-ROUTE` — Seat Motion and Memory Arbiter

**Responsibility.** Arbitrate local switch, memory recall and HPC seat-position requests, stagger simultaneous motor starts, supervise obstruction and end-stops and inhibit all motion on E2E-valid crash signal [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-FN-004`.

**Implements**: `SWE1-SEAT-001`, `REQ-SEAT-FN-002`, `REQ-SEAT-SF-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  SW["Local seat switches and HPC profile"] --> E2E["RTE E2EXf and SecOC check"]
  MEM["NVM memory profiles"] --> ARB["Position and memory arbiter"]
  CRASH["ECU-CH-SRS crash inhibit"] --> ARB
  E2E --> ARB
  ARB --> STAGGER["Motor-start stagger and end-stop gate"]
  CURR["Motor current and Hall position"] --> OBS["Obstruction and stall detector"]
  OBS --> STAGGER
  STAGGER --> DRV["Seat adjustment and lumbar motors"]
  OBS --> DEM["Dem obstruction reporting"]
  WDG["SBC independent watchdog"] --> DRV
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-SF-002`, `REQ-SEAT-EN-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["10 ms motion runnable entry"] --> CFG["Variant and end-stop CRC valid"]
  CFG -->|"No"| SAFE["Motion disabled and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Motion off, hold position, Dem"]
  E2E -->|"Yes"| CRASH["Crash inhibit active"]
  CRASH -->|"Yes"| STOP["Inhibit all motion"]
  CRASH -->|"No"| STAGGER["Stagger concurrent motor starts"]
  STAGGER --> OBS["Motor obstruction or stall signature"]
  OBS -->|"Yes"| CUT["Cut motors and latch DTC"]
  OBS -->|"No"| END["End-stop or target reached"]
  CUT --> DEM["Dem snapshot current and position"]
  SAFE --> DEM
  HOLD --> DEM
  STOP --> DEM
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-SF-003`; stagger 50–150 ms *(illustrative)*.

#### 5.2.3 Interaction sequence (memory recall with obstruction cut-off)

```mermaid
sequenceDiagram
  participant "HPC" as HPC
  participant "SWC-SEAT-ROUTE" as ROUTE
  participant "Seat motors and Hall" as HW
  participant "Dem" as DEM
  HPC->>ROUTE: "MemoryProfile recall with SecOC and E2E"
  ROUTE->>HW: "Staggered motor start with dual-inverted enable"
  HW-->>ROUTE: "Hall position and motor current"
  HW-->>ROUTE: "Obstruction current rise"
  ROUTE->>HW: "Immediate motor cut-off"
  ROUTE->>DEM: "Dem obstruction event with position snapshot"
  ROUTE-->>HPC: "SeatPosition halted and recall aborted"
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-DI-002`, `REQ-BD-FN-004`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "SEAT_IDLE" as IDLE
  state "SEAT_MOVING" as MOV
  state "SEAT_STAGGER" as STAG
  state "SEAT_OBSTRUCTED" as OBS
  state "SEAT_CRASH_INHIBIT" as CRASH
  [*] --> IDLE
  IDLE --> STAG: "Valid position or memory command"
  STAG --> MOV: "Motor start slot granted"
  MOV --> IDLE: "Target or end-stop reached"
  MOV --> OBS: "Obstruction or stall detected"
  OBS --> IDLE: "Root cause cleared and retry"
  MOV --> CRASH: "Valid crash inhibit"
  STAG --> CRASH: "Valid crash inhibit"
  CRASH --> IDLE: "Crash cleared and explicit reset"
```

Traces: `REQ-SEAT-FN-002`, `REQ-SEAT-SF-003`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SeatPosCmd`, `MemoryProfile`, local switches, crash inhibit, `PowerModeState`, motor current/Hall, end-stop NVM, `E2EXf` status. |
| **Outputs** | Motor direction/PWM, dual-inverted enable word, `SeatPosition`, `MotionStatus`, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; hardware eFuse cut-off independent of scheduler; WCET <=30 % of period *(illustrative)* [Ref 17]. |
| **Calibration** | End-stop offsets, stagger slots 50–150 ms *(illustrative)*, obstruction threshold, stall timeout *(illustrative)*; CRC-protected NVM by `VAR-*`. |
| **Failure modes / DTC / UDS** | Motor obstruction `B2217-04` *(illustrative)*; Hall no-progress `B2217-05` *(illustrative)*; end-stop drift `B2217-06` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, end-stop learn via `0x31` [Ref 5]. |

---

### 5.3 `SWC-SEAT-HEAT-DIAG` — Heater eFuse, Crank Shed and Diagnostics

**Responsibility.** Supervise heated/ventilated seat outputs through eFuse channels bound to wire gauge and I2t curves (G-09), enforce crank shedding and thermal derate, gateway UDS/UDSonLIN diagnostics and gate protected calibration behind `0x27`/`0x29` [Ref 5, Ref 14].

**Implements**: `SWE1-SEAT-001`, `REQ-SEAT-FN-003`, `REQ-SEAT-DI-003`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["SeatHeatCmd and ShedCommand"] --> E2E["RTE E2EXf and SecOC check"]
  E2E --> ARB["Heater duty and shed arbiter"]
  ADC["Heater current and junction temperature"] --> SUP["eFuse I2t and thermal supervisor"]
  CFG["NVM heater and wire I2t curves"] --> SUP
  SUP --> ARB
  ARB --> PWM["High-side and PWM heater outputs"]
  HW["Hardware comparator cut-off"] --> PWM
  SBC["SBC independent watchdog"] --> HW
  DCM["Dcm UDS L5 to L7"] --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> GW
  GW --> DEM["Dem and NVM calibration result"]
```

Traces: `REQ-SEAT-FN-003`, `REQ-SEAT-EN-003`, `REQ-SEAT-DI-001`, G-09.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms heater and diag runnable"] --> CFG["Variant and eFuse CRC valid"]
  CFG -->|"No"| SAFE["Heater off and Dem NVM fault"]
  CFG -->|"Yes"| DIAG["Diagnostic request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected write"]
  AUTH -->|"No"| NEG["UDS negative response and security event"]
  AUTH -->|"Yes"| ROUTE["Execute 0x31 self-test or calibration"]
  DIAG -->|"No"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Heater off, hold safe state, Dem"]
  E2E -->|"Yes"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| OFF["Shed heater and ventilation"]
  SHED -->|"No"| TRIP["eFuse I2t or hardware comparator trip"]
  TRIP -->|"Yes"| CUT["Hardware cut-off and latch DTC"]
  TRIP -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate"]
  TEMP -->|"No"| DRIVE["Apply heater duty with current supervision"]
  DERATE --> DRIVE
  ROUTE --> END["Publish HeaterStatus"]
  CUT --> DEM["Dem snapshot voltage current temperature"]
  OFF --> END
  DRIVE --> END
  HOLD --> DEM
  SAFE --> DEM
  NEG --> END
  DEM --> END
```

Traces: `REQ-SEAT-FN-003`, `REQ-SEAT-PT-002`, `REQ-SEAT-SE-002`, G-09.

#### 5.3.3 Interaction sequence (heater overcurrent and UDS readback)

```mermaid
sequenceDiagram
  participant "HPC" as HPC
  participant "SWC-SEAT-HEAT-DIAG" as HEAT
  participant "Heater eFuse and ADC" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  HPC->>HEAT: "SeatHeatCmd level 3 with SecOC and E2E"
  HEAT->>HW: "PWM high-side enable"
  HW-->>HEAT: "Current sense and junction temperature"
  HW-->>HEAT: "Short-to-ground and I2t limit exceeded"
  HW->>HW: "Hardware comparator latch-off"
  HEAT->>DEM: "Dem overcurrent with voltage and temperature snapshot"
  DCM->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>DCM: "DTC B2217-07 and snapshot"
  HEAT-->>HPC: "HeaterStatus cut-off"
```

Traces: `REQ-SEAT-DI-001`, `REQ-SEAT-DI-002`, `REQ-SEAT-EN-003`; DTC hex illustrative.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "HEAT_OFF" as OFF
  state "HEAT_RUN" as RUN
  state "CRANK_SHED" as SHED
  state "THERMAL_DERATE" as DERATE
  state "EFUSE_TRIP" as TRIP
  state "DIAG_ACTIVE" as DIAG
  [*] --> OFF
  OFF --> RUN: "E2E OK and duty above zero"
  RUN --> SHED: "ShedCommand cold crank"
  SHED --> RUN: "Supply recovered and resync complete"
  RUN --> DERATE: "Junction above derate threshold"
  DERATE --> RUN: "Temperature recovered"
  RUN --> TRIP: "Hardware comparator or I2t trip"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
  OFF --> DIAG: "Authenticated UDS 0x31 routine"
  DIAG --> OFF: "Routine complete"
```

Traces: `REQ-SEAT-FN-003`, `REQ-SEAT-EN-003`, `REQ-BD-EN-004`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SeatHeatCmd`, `ShedCommand`, `PowerModeState`, ADC current/temperature, NVM heater/I2t curves, `Dcm` requests, authentication status. |
| **Outputs** | High-side/PWM heater duty, dual-inverted hardware cut-off enable, `HeaterStatus`, UDSonLIN `0x3C` frames, `Dem` events, checksummed NVM. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; UDS gateway in 10 ms diagnostic task; hardware comparator immediately cuts output; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 17]. |
| **Calibration** | Per-channel nominal current, I2t wire curve, derate 105 °C / cut-off 125 °C, seat-surface limit *(illustrative)*, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 5, Ref 14]. |
| **Failure modes / DTC / UDS** | Heater open load `B2217-01` *(illustrative)*; short to ground `B2217-07` *(illustrative)*; thermal cut-back `B2217-08` *(illustrative)*; NVM CRC `B2217-09` *(illustrative)*; LIN timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, heater self-test via `0x31` [Ref 5, Ref 6]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define SEAT_ENABLE_OK        UINT16_C(0xA55Cu)
#define SEAT_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  occupancy_unknown;
} Seat_SafetyEnableType;

static Seat_SafetyEnableType g_seat_enable = {
    SEAT_ENABLE_OK, SEAT_ENABLE_INVERSE, 0u, 0u, 1u
};

uint8_t Seat_IsEnableValid(const Seat_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SEAT_ENABLE_OK) &&
        (p->inverse == SEAT_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any E2E/SecOC, occupancy or thermal fault: clear the dual-inverted
   enable word, force heater/motor off or UNKNOWN, and call Dem_SetEventStatus. */
```

Traces: `REQ-SEAT-SF-002`, `REQ-SEAT-SF-003`, `REQ-SEAT-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Mat ADC out of range / moisture | Range and plausibility check | `OccupancyState = UNKNOWN`, validity false | `B2217-01`, `B2217-02` | `0x19` snapshot, `0x31` mat learn | `REQ-SEAT-FN-001`, [Ref 18] |
| Buckle or seat-position contradiction | Cross-signal plausibility | `UNKNOWN`, restraint controller decides | `B2217-03` | `0x19`, `0x22` occupancy DID | `REQ-SEAT-SF-002` |
| Seat motor obstruction / Hall stall | Current signature vs Hall progress | Motor cut-off, recall aborted | `B2217-04`, `B2217-05` | `0x19`, `0x31` end-stop learn | `REQ-SEAT-FN-002` |
| Heater open load / short to ground | Off-state diagnostic window + eFuse comparator | Heater off, latch DTC | `B2217-06`, `B2217-07` | `0x19`, `0x14`, `0x31` eFuse self-test | `REQ-SEAT-FN-003`, G-09 |
| Thermal overload | Junction temperature and seat-surface model | PWM derate then cut-off | `B2217-08` | `0x22` temperature DID | `REQ-SEAT-EN-003` |
| NVM calibration CRC invalid | Double-buffer CRC compare | Heater off, motion disabled, `UNKNOWN` | `B2217-09` | `0x31` restore calibration | `REQ-SEAT-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, safe state, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-SEAT-SE-001` |

---

## Reality Cross-Check

- **Occupancy sensing is not a restraint decision.** A seat mat measures pressure or electrical-field change; it does not establish a person's identity, age or airbag strategy. An occupant classification system combines sensing, interpretation and defined interfaces, and the restraint controller applies its own deployment strategy using multiple inputs; dynamic automatic suppression systems (DASS) sense occupant location and characteristics to control airbag deployment [Ref 15]. `ECU-BD-SEAT` therefore publishes classified state plus validity, never commands deployment, and ASIL-B remains *(illustrative)* pending OEM restraint HARA (SEooC-FFI caveat).
- **Moisture and systematic faults are real field issues.** Service bulletins document capacitive occupancy-mat faults caused by moisture, showing that plausibility monitoring, `UNKNOWN` fallback and DTC snapshots are necessary rather than theoretical [Ref 18]. ISO 21448:2022 SOTIF scenario analysis applies to occupancy misclassification from luggage, child seats or posture *(assumption)* [Ref 19].
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the receiving SWC must evaluate the return code [Ref 2]; SecOC is at PduR with CSM and a Freshness Manager [Ref 3]; AUTOSAR FO R24-11 Safety Overview describes how ASIL attributes are inherited via allocation of safety requirements to safety goals [Ref 4]. Dcm handles OSI layers 5–7 [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Logical function vs persistent seat modules (G-02, G-10, G-11).** Per-seat control modules with local motor drivers and heater power stages persist in production; ZCU failover cannot host-swap those power stages without duplicated high-side drivers [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11. Where a seat DCU is LIN commander to leaf responders, the ZCU routes DoIP/UDS to the DCU as diagnostic gateway [G-10].
- **Normative vs illustrative numbers.** The only normative envelope here is ISO 16750-2:2023 supply code A (6–16 V) / code E (10–32 V for 24 V) [Ref 13] and LV 124 E-19 / E-22 test conditions [Ref 14]; <100 µA per 12 V ECU is a *[sourced OEM target]*, not a homologation limit [D4 web-evidence G-01]. All ASIL labels, 100 ms occupancy latency, 20 ms cut-off, 5/10 ms tasks, 105/125 °C derate/cut-off, 50–150 ms stagger and DTC hex codes are *(illustrative)* / *(assumption)*.
- **Electrical and EMC scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 13]; LV 124 Part I is not an EMC standard [Ref 14]. EMC is qualified separately under CISPR 25, ISO 11452 and UN R10. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback of occupancy/heater calibration [Ref 16].
- **Open calibration ledger.** OEM restraint HARA and ASIL sign-off; mat offset/gain, temperature/moisture compensation and classification thresholds; seat-surface thermal limit and eFuse I2t vs wire gauge [G-09]; µA sleep allocation and wake duty [G-01]; LDF/NAD map and hierarchical UDSonLIN gateway [G-10]; production DID/RID/DTC numbers; 24 V supply-code qualification; motor-start stagger and obstruction thresholds.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [classic platform overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_FO_EXP_SafetyOverview R24-11 (ASIL configuration and allocation)](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) and [AUTOSAR_CP_TR_Methodology R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
7. ISO. [ISO 17987-1 road vehicles — LIN](https://www.iso.org/standard/66365.html) (accessed 2026-12-26).
8. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).
9. ISO. [ISO 26262-3:2018 — concept phase](https://www.iso.org/standard/68383.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
10. ISO. [ISO 26262-6:2018 — product development at the software level](https://www.iso.org/standard/68392.html) (accessed 2026-12-26).
11. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
12. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) and [UN R155 cybersecurity](https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system) (accessed 2026-12-26).
13. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
15. Transport Canada. [TSD 208 — Occupant Crash Protection, Rev.3 (dynamic automatic suppression system / DASS definition, effective 2026-08-31)](https://tc.canada.ca/sites/default/files/2026-08/tsd-208-rev-3.pdf) (accessed 2026-12-26).
16. AUTOSAR. [AUTOSAR_FO_EXP_SafetyOverview R24-11 (ASIL allocation and inheritance)](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-26).
17. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1)](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
18. NHTSA. [Service bulletin MC-10227568-9999 — front passenger seat occupancy detection capacitive mat malfunction and moisture fault](https://static.nhtsa.gov/odi/tsbs/2022/MC-10227568-9999.pdf) (accessed 2026-12-26).
19. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).

