# ECU-IF-NAV Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-IF-NAV` is the navigation and route-guidance **virtual ECU (vECU)** mapped from `USER-33`. On the zonal target it is a QM partition on `HPC-COCKPIT`, not a separate metal navigation box: it fuses multi-constellation GNSS from `ECU-IF-TEL`, wheel-speed and yaw-rate signals from the vehicle-state proxy `ECU-IF-CDC`, and tiled map databases (`NDS.Classic` / `NDS.Live`*[assumption]* [R17]). It publishes `route_eta`, `turn_cue`, `map_staleness_days` and EV charging-station POIs to the QM HMI shell (`ECU-IF-ICU`) and, through `HPC-CENTRAL`, to the ASIL-B warning arbitration path when an ASIL-B take-over or minimum-risk-manoeuvre cue needs route context *(assumption)*.

Two reality constraints dominate the design. First, **map staleness is a safety-relevant information defect even without an electronic fault**: outdated turn restrictions and one-way designations have been shown to persist for three to six months through map compilation and media production, and automated-driving literature states that outdated map data shall be treated as incorrect map data and not used [R17]. `SWC-IF-NAV-MAP` therefore maintains a signed map-version record, computes age against the production/compile date, and degrades guidance to a conservative "verify signage" mode with a driver-visible staleness indicator when the age exceeds the *(assumption)* 180-day calibration limit. Second, `ECU-IF-NAV` **never originates vehicle actuation or charging-control commands**: all cabin intents pass through `HPC-CENTRAL` after occupancy plausibility, and ISO 15118-20:2022 + Amd 1:2026 charging-session data (Plug and Charge, bidirectional AC/DC power transfer, TLS 1.3 for every session) [R17] is consumed only as read-only POI/session status from `ECU-EN-ISO15118` via `HPC-CENTRAL`.

`ECU-IF-NAV` does not render its own display surface; `ECU-IF-ICU` / `ECU-IF-IC` own rendering under ISO 15005 dialogue principles [R7] and ISO 15008 visual-legibility rules [R8]. Non-AUTOSAR cockpit map applications access navigation data only through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation [R5][R6].

Four SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-NAV-MAP`, `SWC-IF-NAV-ROUTE`, `SWC-IF-NAV-DEADRECK`) with `SWC-IF-NAV-VISS` for the VSS/VISS gateway and ISO 15118 context boundary:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-NAV-MAP` | Map tile storage, integrity, version/staleness ledger, charging POI data | QM partition | QM(B) |
| `SWC-IF-NAV-ROUTE` | Route computation, turn-cue timing, ISO 15005/15008 cue contract | QM partition | QM(B) with ASIL-B cue consumer *(assumption)* |
| `SWC-IF-NAV-DEADRECK` | GNSS-denied dead reckoning, sensor plausibility, safe degradation | QM partition with safety-island supervision | QM(B) / ASIL-B(B) supervision *(illustrative)* |
| `SWC-IF-NAV-VISS` | VSS/VISS API gateway client, ISO 15118 status consumer, diagnostics agent | QM partition / AP diagnostic server | QM with ASIL-B containment |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-NAV` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative)* / fail-safe actuator loop | **Not active.** Route guidance is QM; mandatory tell-tales stay on `ECU-IF-IC` safety island | `G1` would activate only if route guidance were fused into an ASIL-D ADS fallback loop *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count → `ZCU` | **Not active.** GNSS antenna and cellular modem terminate on `ZCU-FL` (`ECU-IF-TEL`); only IP/GNSS data crosses the backbone | Domain §6; catalogue §6 |
| `G3` | Cross-zone fusion, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — decisive.** Map tile fusion, global route optimisation, cloud map delta and charging POI consolidation belong on `HPC-COCKPIT` | Domain §1; [R17] NDS.Live hybrid cloud/vehicle model |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **Not active for the navigation partition itself.** Safety-island supervision of guidance cues is inherited from `ECU-IF-IC` / `HPC-COCKPIT` G4 supervisor | ISO 26262-9:2018 Clause 6 FFI [R14]; *(assumption)* |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU | **Not active.** No certified legacy navigation algorithm is retained | Would activate if a certified legacy map/ADS function were carried over *(assumption)* |

```mermaid
flowchart TD
  START["ECU-IF-NAV placement assessment"] --> G1{"G1 ASIL-D actuator loop"}
  G1 -- "No QM guidance only" --> G2{"G2 regional antenna or bus I/O"}
  G2 -- "No GNSS on ZCU-FL" --> G3{"G3 cross-zone map and cloud fusion"}
  G3 -- "Yes HPC-COCKPIT partition" --> G4{"G4 independent safety supervisor"}
  G4 -- "Inherited from ECU-IF-IC island" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> HPC["Place G3 vECU on HPC-COCKPIT"]
  G1 -- "Yes future ADS fallback fusion" --> EDGE["Activate G1 edge supervisor"]
  G5 -- "Yes future certified map module" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` QM guest partition; `ECU-IF-TEL` supplies GNSS and cellular; `ECU-IF-CDC` supplies E2E-protected vehicle state; `HPC-CENTRAL` terminates external TLS | Catalogue §6, gates G3 |
| SoC class | Cockpit SoC partition with hardware GPU and NPU availability *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD, DDS, IEEE 1722 signal-service translation, MACsec), `ara::diag` (UDS ISO 14229-1 over DoIP ISO 13400-2, SOVD), `ara::ucm`, `ara::crypto`, Automotive API Gateway VSS/VISS [R1]–[R6]; TLS 1.3; gPTP (IEEE 802.1AS) | [R1]–[R6] |
| External interfaces | 100/1000BASE-T1 backbone with MACsec and VLAN separation; GNSS L1/L5 and cellular from `ECU-IF-TEL`; CAN FD E2E gateway via `ECU-IF-CDC`; VSS/VISS WebSocket/JSON over TLS to QM guest apps [R5] | [R4][R5]; D5 web evidence §1.5 |
| Supply voltage | 9–16 V nominal LV rail; ride-through for cold-crank dip to 2.8 V for 15 ms before recovery to 6 V *(public ISO 16750-2 cold-crank example, applied as assumption)* | [R19] |
| Electrical power | Share of `HPC-COCKPIT` 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; navigation partition budget 4–10 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; route compute throttled before eFuse load shedding | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07 series vehicle/ESA immunity 20 MHz–6 GHz (10 V/m over > 90 % of 2–6 GHz, minimum 8 V/m above 2 GHz) and paragraph 3.1.8 published RF band/power/antenna statement; GNSS L1/L5 coax immunity and ISO 16750-2 transients | [R10] *(public test levels)* |
| Timing envelope | Turn-cue issuance ≤ 100 ms from map-match update *(illustrative)*; SOME/IP-SD service takeover 100–500 ms *(illustrative)*; cached-route continuity on cellular loss with no route drop *(assumption)* | Domain §3.2 `PERF-IF-003` *(illustrative)* |
| Safety / SOTIF allocation | QM(B) intended guidance function; ASIL-B(B) cue presentation owned by `ECU-IF-IC` / `ECU-IF-HUD`; ISO 21448:2022 SOTIF analysis required for stale-map and dead-reckoning drift hazards | [R14][R15]; *(illustrative pending OEM HARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-NAV` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Regional offline base map, EV charging POI and range-aware routing *(assumption)* | HUD and RSE disabled *(assumption)*; centre-display turn cues via `ECU-IF-ICU` | Smaller tile cache and reduced GPU budget *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Multi-region `NDS.Live` hybrid tiles, online delta updates, multi-display turn cues *(assumption)* | All 18 D5 functions enabled *(assumption)* | Full tile cache and thermal ceiling for concurrent map rendering |
| `VAR-CVAN-001` (commercial van) | Reduced map content, height/weight-restriction routing and depots *(assumption)*; gesture and RSE disabled | Cluster and telematics retained; larger ISO 15008 font set for cab viewing distance | Staleness warning threshold calibrated for depot-operated fleets *(assumption)* |

Variant coding is written only under authenticated `0x29` + `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R2][R12]. Map-data bundle activation is rejected while an ASIL-B tell-tale is latched *(assumption policy)*.

---
