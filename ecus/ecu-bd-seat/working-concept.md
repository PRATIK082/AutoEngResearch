# ECU-BD-SEAT Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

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
