# ECU-IF-NAV ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

# ECU-IF-NAV — Navigation ECU / vECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-IF-NAV` — Navigation ECU / vECU (`USER-33`) · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host / SoC class / Stack / Safety / Placement:** `HPC-COCKPIT` partition · Cockpit SoC partition *(illustrative)* · SOME/IP, DDS, GNSS, AUTOSAR AP R24-11 VSS/VISS client · QM route guidance / ASIL-B guidance-cue consumer *(illustrative pending OEM HARA)* · HPC (`G3`)  
**Input provenance:** `USER-33` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · `DERIVED` from [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md)  
**Baseline:** [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; all unsourced numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard. Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-NAV-01` | IG_ON / KL30 wake; cold start | `MAP`, `ROUTE`, `ECU-IF-TEL`, `ECU-IF-CDC` | Signed map version and GNSS fix validated before any turn cue is published *(assumption order)* | `REQ-IF-NAV-F01`, `REQ-IF-NAV-P01` |
| `UC-IF-NAV-02` | Driver enters destination while stationary | `ROUTE`, `VISS`, `ECU-IF-ICU`, `HPC-CENTRAL` | Route computed and presented with ISO 15005/15008 compliant cues; any cabin intent arbitrated by `HPC-CENTRAL` | `REQ-IF-NAV-F02`, `REQ-IF-NAV-I02` |
| `UC-IF-NAV-03` | GNSS denied in tunnel or urban canyon | `DEADRECK`, `ROUTE`, `ECU-IF-CDC` | Dead-reckoning using wheel speed and yaw maintains position estimate within drift bound *(assumption)*; confidence flagged to HMI | `REQ-IF-NAV-F03`, `REQ-IF-NAV-S02` |
| `UC-IF-NAV-04` | Map database older than staleness limit or tile CRC invalid | `MAP`, `ROUTE`, `ECU-IF-ICU` | Guidance downgrades to "verify signage" mode with visible staleness age and `B1342` snapshot; ADAS map consumers inhibited | `REQ-IF-NAV-S01`, `REQ-IF-NAV-D01` |
| `UC-IF-NAV-05` | EV low state of charge and charging-station search | `VISS`, `ROUTE`, `HPC-CENTRAL`, `ECU-EN-ISO15118` | ISO 15118-20 Plug and Charge / session status [R16] consumed read-only; route to compatible charger never issues charging commands | `REQ-IF-NAV-F04`, `REQ-IF-NAV-S03` |
| `UC-IF-NAV-06` | Workshop map update, variant coding or forensic read | `VISS`, `MAP`, `ECU-NW-DIAG`, `ECU-SY-DEM` | Authenticated UDS `0x29` + `0x2E` / `0x31` map-integrity routine, gPTP-stamped snapshot, RXSWIN DID readback | `REQ-IF-NAV-D02`, `REQ-IF-NAV-V02` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-NAV-F01` | Functional | Fuse multi-constellation GNSS, wheel speed and yaw rate to output map-matched position, `route_eta` and `turn_cue` with confidence and staleness metadata | `FR-IF-004`, `IF-IF-001`; D5 §6 `ECU-IF-NAV` | ATP GNSS-simulator route and map-match campaign | `ECU-IF-NAV`, `ECU-IF-TEL`, `ECU-IF-ICU` |
| `REQ-IF-NAV-F02` | Functional | Compute route alternatives with EV range and vehicle-dimension constraints and publish cues under ISO 15005 dialogue priority | `FR-IF-004`; ISO 15005:2017 [R7] | ATP route-set and dialogue-priority review | `ECU-IF-NAV`, `ECU-IF-ICU` |
| `REQ-IF-NAV-F03` | Functional | On GNSS or cellular denial, continue active route guidance from cached tiles and dead-reckoned position without route cancellation | `PERF-IF-003`, `FR-IF-004` *(illustrative / assumption)* | ATP GNSS-denied tunnel and cloud-denied drive test | `ECU-IF-NAV`, `ECU-IF-CDC`, `ECU-IF-ICU` |
| `REQ-IF-NAV-F04` | Functional | Consume ISO 15118-20 charging-station and session status read-only through `HPC-CENTRAL`; never originate charging, propulsion, braking or steering requests | ISO 15118-20:2022 + Amd 1:2026 [R16]; safety-bus isolation *(assumption)* | ATP interface-contract and negative-actuation test | `ECU-IF-NAV`, `ECU-EN-ISO15118`, `HPC-CENTRAL` |
| `REQ-IF-NAV-P01` | Performance / timing | Publish a turn cue within 100 ms *(illustrative)* of a valid map-match transition under concurrent media and rendering load | `PERF-IF-005`, `PERF-IF-003` *(illustrative)* | STP load-swept cue-latency bench | `ECU-IF-NAV`, `ECU-IF-ICU` |
| `REQ-IF-NAV-P02` | Performance / timing | SOME/IP-SD subscription and service takeover complete within 100–500 ms *(illustrative)*; cached route survives cellular failover | Domain §3.2 `PERF-IF-003` *(illustrative)* | STP link-drop and service-restart test | `ECU-IF-NAV`, `ECU-IF-TEL`, `ECU-IF-WIFI` |
| `REQ-IF-NAV-P03` | Performance / timing | Glass-to-command response of navigation-initiated display interaction stays below 50 ms *(illustrative)*; single glance <= 2 s and cumulative eyes-off-road <= 12 s *(NHTSA visual-manual guideline)* | `PERF-IF-005`; [R18] *(secondary benchmark)* | STP touch-to-photon and glance study | `ECU-IF-NAV`, `ECU-IF-ICU`, `ECU-IF-DISP` |
| `REQ-IF-NAV-S01` | Safety | Treat map data older than the calibrated staleness limit *(assumption 180 days)* or failing tile integrity as incorrect; inhibit ADAS map consumption and present a visible "verify signage" degradation | Outdated map data shall not be used *(published finding)* [R17]; ISO 21448:2022 [R15] | ATP+STP stale-tile and CRC-corruption injection | `ECU-IF-NAV`, `HPC-ADAS`, `ECU-IF-ICU` |
| `REQ-IF-NAV-S02` | Safety | Bound dead-reckoning position drift and flag low-confidence estimates before any guidance cue is emitted; invalid wheel/yaw inputs hold last valid pose or safe fallback | ISO 26262:2018 E2E practice; ISO 21448:2022 [R15] *(assumption)* | STP sensor-fault injection and drift campaign | `ECU-IF-NAV`, `ECU-IF-CDC` |
| `REQ-IF-NAV-S03` | Safety | ASIL-B guidance-context consumers on `ECU-IF-IC` / `ECU-IF-HUD` shall receive E2E-protected cue status with CRC, rolling counter and deadline; QM route data shall never pre-empt an ASIL-B tell-tale | `SAF-IF-001`, `SAF-IF-002`; ISO 26262-9:2018 [R14] *(illustrative)* | STP priority-inversion and E2E corruption test | `ECU-IF-NAV`, `ECU-IF-IC`, `ECU-IF-HUD` |
| `REQ-IF-NAV-SEC01` | Security | Non-AUTOSAR cockpit map applications shall access vehicle signals only via AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation and security-event reporting | `SEC-IF-006`; AUTOSAR AP R24-11 [R5][R6]; UN R155 [R11] | STP unauthorised VISS path/role test and audit-log check | `ECU-IF-NAV`, `ECU-IF-ICU`, `ECU-SY-SOC` |
| `REQ-IF-NAV-SEC02` | Security | Cloud map-delta and charging-POI sessions shall use mutual TLS 1.3 with certificate pinning; ISO 15118-20 Plug and Charge credentials remain in `ECU-EN-ISO15118` HSM and are never exposed to the QM navigation partition | `SEC-IF-001`; ISO 15118-20:2022/Amd 1:2026 [R16]; ISO/SAE 21434 [R13] | STP rogue-endpoint and credential-isolation penetration test | `ECU-IF-NAV`, `HPC-CENTRAL`, `ECU-EN-ISO15118` |
| `REQ-IF-NAV-SEC03` | Security | Backbone SOME/IP traffic shall be MACsec protected and VLAN separated; rogue service offers are blocked by `HPC-CENTRAL` firewall and reported to IdsM | `SEC-IF-002`; AUTOSAR AP R24-11 [R4][R6] | STP rogue SOME/IP-SD injection and MACsec key-rollover test | `ECU-IF-NAV`, `ECU-NW-FW`, `ECU-SY-SOC` |
| `REQ-IF-NAV-D01` | Diagnostics | Expose UDS ISO 14229-1 services via per-SoftwareCluster diagnostic server over DoIP ISO 13400-2 and SOVD; latch `U0100`, `B1342`, `B2573` *(illustrative OEM assignments)* with gPTP-stamped `power_mode`, `veh_speed` and `map_age_days` snapshots | `DIAG-IF-001`–`DIAG-IF-003` [R2] | ITP+STP DTC injection, snapshot and ageing test | `ECU-IF-NAV`, `ECU-SY-DEM`, `ECU-NW-DIAG` |
| `REQ-IF-NAV-D02` | Diagnostics | Distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026; require `0x29` before `0x2E` map-region coding and `0x31` map-integrity routine; `0x85` shall never suppress ASIL-B cue-status events | `DIAG-IF-004`; [R2] | STP unauthorised write, routine-abort and `0x85` retention test | `ECU-IF-NAV`, `ECU-SY-DCM` |
| `REQ-IF-NAV-D03` | Diagnostics | Read VIN `F190`, software version `F195`, map-database version/compile-date DID and RXSWIN plus integrity-validation-data via OBD/DoIP/UDS | `DIAG-IF-003`; UN R156 para 7.2.1.2.2 [R12] | STP DID readback and RXSWIN integrity check | `ECU-IF-NAV`, `ECU-SY-OTA` |
| `REQ-IF-NAV-V01` | Configuration / variant | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select region-specific map tile sets, font/legibility profile and charging-POI content *(assumption)* | `VAR-IF-001`–`VAR-IF-003` | ATP variant-matrix BOM and service-offer audit | `ECU-IF-NAV`, `ECU-IF-ICU` |
| `REQ-IF-NAV-V02` | Configuration / variant | Variant coding and map-bundle activation shall be written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; [R2][R12] | STP unauthorised-write rejection and power-cut-during-write test | `ECU-IF-NAV`, `ECU-SY-DEM` |
| `REQ-IF-NAV-V03` | Configuration / variant | A/B map bundle update shall roll back to the last verified tile set on interrupted flash or integrity failure and preserve the active route | UN R156 para 7.2.2.1 rollback/safe state [R12]; [R3] | STP interrupted-update and rollback test | `ECU-IF-NAV`, `ECU-SY-UCM` |
| `REQ-IF-NAV-I01` | Interface | Service-oriented navigation communication shall use SOME/IP + SOME/IP-SD over `ara::com` with big-endian network byte order and IEEE 1722 signal-service translation where signal bridging is configured | `IF-IF-001`; AUTOSAR AP R24-11 [R1][R4] | ITP SOME/IP-SD, wire-byte-order and transport-fault test | `ECU-IF-NAV`, `ECU-IF-ICU`, `ECU-IF-CDC` |
| `REQ-IF-NAV-I02` | Interface | Expose the VSS/VISS vehicle-data interface for read-only `veh_speed`, `gear_state`, `power_mode` and navigation state to QM guest apps with explicit authorisation claims [R5] | `SEC-IF-006`; AUTOSAR AP R24-11 [R5] | ITP VISS path/claim conformance test | `ECU-IF-NAV`, `ECU-IF-ICU`, `ECU-IF-CDC` |
| `REQ-IF-NAV-I03` | Interface | Physical units shall be `km/h` for `veh_speed`, `deg` for latitude/longitude, `days` for `map_age_days` and `m` for `route_eta` distance *(assumption dictionary)* | `IF-IF-005` *(assumption)* | ITP signal-unit and golden-vector test | All D5 navigation peers |
| `REQ-IF-NAV-E01` | Environmental / EMC / power | GNSS L1/L5 and backbone receivers shall meet UN R10 07-series immunity 20 MHz–6 GHz without loss of valid position integrity; the per-market RF statement (bands, power, antenna positions) shall be published per paragraph 3.1.8 | [R10] *(public test scope)*; `ENV-IF-001` | STP ALSE/BCI immunity and RF-statement audit | `ECU-IF-NAV`, `ECU-IF-TEL` |
| `REQ-IF-NAV-E02` | Environmental / EMC / power | Junction temperature limit 105 degC *(illustrative)* and ambient -40 to +85 degC *(assumption)* shall trigger GPU/NPU throttle before eFuse shedding; cold-crank dip to 2.8 V / 15 ms *(public example)* shall not corrupt map storage | `ENV-IF-003`; [R19] *(cold-crank example)* | STP thermal-chamber and crank-dip storage-integrity test | `ECU-IF-NAV`, `ECU-EN-TSUP` |
| `REQ-IF-NAV-E03` | Environmental / EMC / power | Sleep quiescent share < 0.5 W for `HPC-COCKPIT` *(illustrative)*; load-shed order RSE → amplifier → Wi-Fi → centre-display dimming retains cluster, eCall and key wake while preserving cached route on wake | `ENV-IF-004` *(illustrative / assumption)* | STP quiescent-current and shed/recovery test | `ECU-IF-NAV`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Every artifact carries `**Status**: Approved` as the target design-baseline gate; `**Implements**:` directives bind each implementation task to its requirement IDs (plain-code tooling: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact | Paired test artifact | Implements | Status | Evidence / acceptance |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-NAV-001` domain navigation allocation | `ATP-IF-NAV-DOM-001` | `**Implements**: FR-IF-004, PERF-IF-003, VAR-IF-003` | `**Status**: Approved` | Domain §3 and §6 trace review |
| `SYS.1` | `SYS1-IF-NAV-002` vehicle-level guidance context | `ATP-IF-NAV-SYS1-002` | `**Implements**: REQ-IF-NAV-F01, REQ-IF-NAV-F04` | `**Status**: Approved` | GNSS-denied and ISO 15118 isolation ATP |
| `HAZ` | `HAZ-IF-NAV-009` stale-map / drift hazard *(SOTIF; illustrative)* | `STP-IF-NAV-HAZ-009` | `**Implements**: REQ-IF-NAV-S01, REQ-IF-NAV-S02` | `**Status**: Approved` | ISO 21448:2022 hazard analysis and fault injection [R15][R17] |
| `SYS.2` | `SYS2-IF-NAV-003` partition, interface and FFI allocation | `STP-IF-NAV-SYS2-003` | `**Implements**: REQ-IF-NAV-I01, REQ-IF-NAV-I02, REQ-IF-NAV-S03` | `**Status**: Approved` | Interface contract and FFI review [R14] |
| `HWE` | `HWE-IF-NAV-004` SoC partition, GNSS/coax, memory and eFuse hooks | `STP-IF-NAV-HWE-004` | `**Implements**: REQ-IF-NAV-E01, REQ-IF-NAV-E02, REQ-IF-NAV-E03` | `**Status**: Approved` | UN R10 07 immunity and thermal/crank bench [R10][R19] |
| `SWE.1` | `SWE1-IF-NAV-005` software requirements per SWC | `ATP-IF-NAV-SWE1-005` | `**Implements**: REQ-IF-NAV-F01..F04, REQ-IF-NAV-D01..D03` | `**Status**: Approved` | Requirements review and bidirectional trace |
| `SWE.2` | `SWE2-IF-NAV-006` SWC architecture and dynamic behaviour | `ITP-IF-NAV-SWE2-006` | `**Implements**: REQ-IF-NAV-P01..P03, REQ-IF-NAV-SEC01..SEC03` | `**Status**: Approved` | Integration test on vECU and gateway bench |
| `SWE.3` | `SWE3-IF-NAV-007` detailed design, runnables, E2E/dead-reckoning C code | `UTP-IF-NAV-SWE3-007` | `**Implements**: REQ-IF-NAV-S01, REQ-IF-NAV-S02, REQ-IF-NAV-V03` | `**Status**: Approved` | Unit test, MISRA/CERT review and MC/DC where applicable |
| `SWE.4` | `SWE4-IF-NAV-008` unit verification and code metrics | `UTP-IF-NAV-SWE4-008` | `**Implements**: REQ-IF-NAV-I03, REQ-IF-NAV-D02` | `**Status**: Approved` | Unit coverage and static-analysis report |

```mermaid
flowchart LR
  DOM["DOM-IF-NAV-001 with ATP-IF-NAV-DOM-001"] --> SYS1["SYS.1 SYS1-IF-NAV-002 with ATP-IF-NAV-SYS1-002"]
  SYS1 --> SYS2["SYS.2 SYS2-IF-NAV-003 with STP-IF-NAV-SYS2-003"]
  SYS1 --> HAZ["HAZ HAZ-IF-NAV-009 with STP-IF-NAV-HAZ-009"]
  SYS2 --> HWE["HWE HWE-IF-NAV-004 with STP-IF-NAV-HWE-004"]
  SYS2 --> SWE1["SWE.1 SWE1-IF-NAV-005 with ATP-IF-NAV-SWE1-005"]
  HAZ --> SWE1
  SWE1 --> SWE2["SWE.2 SWE2-IF-NAV-006 with ITP-IF-NAV-SWE2-006"]
  SWE2 --> SWE3["SWE.3 SWE3-IF-NAV-007 with UTP-IF-NAV-SWE3-007"]
  SWE3 --> SWE4["SWE.4 SWE4-IF-NAV-008 with UTP-IF-NAV-SWE4-008"]
  HWE --> TRACE["Bidirectional traceability matrix and safety assessment"]
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  TEL["ECU-IF-TEL GNSS and cellular"] --> DR["SWC-IF-NAV-DEADRECK"]
  CDC["ECU-IF-CDC E2E vehicle state"] --> DR
  MAP["SWC-IF-NAV-MAP signed tiles and staleness"] --> ROUTE["SWC-IF-NAV-ROUTE planner and cues"]
  DR --> ROUTE
  ROUTE --> VISS["SWC-IF-NAV-VISS gateway client"]
  VISS --> HUB["HPC-CENTRAL allowlisted broker"]
  HUB --> ICU["ECU-IF-ICU HMI shell"]
  HUB --> ISL["ECU-IF-IC safety island cue consumer"]
  HUB --> ISO["ECU-EN-ISO15118 read-only charging status"]
  VISS --> DEM["ECU-SY-DEM diagnostics"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-NAV-MAP` | Tile integrity (CRC/hash), signed compile-date version, staleness age ledger, charging POI filtering | QM(B) | 100 ms / event | `R_TileVerify`, `R_StalenessAge`, `R_PoiFilter` |
| `SWC-IF-NAV-ROUTE` | Route planning, map matching, ISO 15005/15008 cue timing and confidence gating | QM(B) | 100 ms / event | `R_MapMatch`, `R_RoutePlan`, `R_TurnCue` |
| `SWC-IF-NAV-DEADRECK` | Wheel/yaw integration, drift bound, GNSS plausibility and safe fallback pose | QM(B) / ASIL-B(B) supervisor *(illustrative)* | 20 ms | `R_WheelYawFusion`, `R_DriftBound`, `R_PoseGuard` |
| `SWC-IF-NAV-VISS` | VSS/VISS authorisation client, ISO 15118 status consumer, UDS/DoIP/SOVD agent | QM with ASIL-B containment | 50 ms / event | `R_VissPublish`, `R_Iso15118Read`, `R_DiagDispatch` |

```mermaid
stateDiagram-v2
  [*] --> NAV_OFF
  NAV_OFF --> NAV_BOOT: KL30 wake and signed map manifest verified
  NAV_BOOT --> NAV_ACTIVE: GNSS fix and vehicle-state E2E valid
  NAV_ACTIVE --> NAV_DEADRECK: GNSS denied or fix implausible
  NAV_DEADRECK --> NAV_ACTIVE: GNSS valid and drift within bound
  NAV_ACTIVE --> NAV_STALE_DEGRADED: map_age_days above limit or tile CRC fail
  NAV_STALE_DEGRADED --> NAV_ACTIVE: Signed map bundle verified by UCM
  NAV_DEADRECK --> NAV_SAFE_HOLD: Drift bound exceeded or sensor E2E fail
  NAV_STALE_DEGRADED --> NAV_SAFE_HOLD: Confidence below minimum
  NAV_SAFE_HOLD --> NAV_BOOT: Fault cleared and route revalidated
  NAV_ACTIVE --> NAV_OFF: KL30 sleep with route cached
```

---

## 5. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 5.1 `SWC-IF-NAV-MAP` — Map Tile, Integrity and Staleness Manager

**Block architecture (Diagram D1).** Traces `REQ-IF-NAV-S01`, `REQ-IF-NAV-V01`, `REQ-IF-NAV-V03`. The tile store is read-only at runtime; updates stage into an inactive A/B bank and are activated only after hash verification and UCM authenticity check [R3]. `R_StalenessAge` compares the signed compile date of each regional tile set with the gPTP-synchronised vehicle clock and publishes `map_age_days` plus an `is_stale` flag.

```mermaid
flowchart LR
  BANK["Dual-bank signed NDS tile store"] --> TV["R_TileVerify CRC and hash check"]
  UCM["ECU-SY-UCM staged map bundle"] --> TV
  CLK["gPTP synchronised vehicle clock"] --> SA["R_StalenessAge signed compile date"]
  TV --> SA
  SA --> PF["R_PoiFilter charging POI attributes"]
  SA --> ROUTE["SWC-IF-NAV-ROUTE stale flag"]
  SA --> DEM["ECU-SY-DEM B1342 snapshot"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-NAV-04`, `REQ-IF-NAV-S01`. Map compilation latency of three to six months [R17] makes staleness a normal operating condition rather than an exceptional fault; the conservative branch is therefore mandatory.

```mermaid
flowchart TD
  EV["Tile access or map bundle event"] --> CRC{"Tile CRC and signature valid"}
  CRC -- "No" --> HOLD["R_TileVerify inhibit tile bank and latch B1342"]
  CRC -- "Yes" --> AGE{"map_age_days above 180 assumption"}
  AGE -- "Yes" --> STALE["Set is_stale and publish verify-signage mode"]
  AGE -- "No" --> OK["Publish tiles with confidence metadata"]
  HOLD --> FB["Fail-safe route pause and HMI warning request"]
  STALE --> FB
  FB --> DEM["Store gPTP snapshot and notify ADAS map consumer"]
  OK --> ROUTE["Route planner active"]
```

**Sequence diagram (Diagram D3).** Stale-map detection and ADAS map-consumer inhibition (traces `REQ-IF-NAV-S01`, `REQ-IF-NAV-D01`).

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM"
  participant MAP as "SWC-IF-NAV-MAP"
  participant ROUTE as "SWC-IF-NAV-ROUTE"
  participant ICU as "ECU-IF-ICU"
  participant ADAS as "HPC-ADAS map consumer"
  participant DEM as "ECU-SY-DEM"
  UCM->>MAP: Activate signed tile bundle with compile date
  MAP->>MAP: R_TileVerify CRC and hash check
  MAP->>MAP: R_StalenessAge compares gPTP clock to compile date
  MAP-->>ROUTE: is_stale true and map_age_days 240 illustrative
  ROUTE->>ICU: Request verify-signage degradation banner
  ROUTE->>ADAS: Inhibit ADAS map-confidence flag
  MAP->>DEM: Latch B1342 with map_age_days snapshot
  Note over MAP,ADAS: "Outdated map data is treated as incorrect data and not used for safety functions"
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TileBank` | In | Signed NDS tile bundle and compile date | Blob + date | Event | Hash + UCM signature |
| `CH_VehClock` | In | gPTP synchronised time | IEEE 1588 timestamp | 1 s *(illustrative)* | Time-sync supervision |
| `CH_MapMeta` | Out | `map_version`, `map_age_days`, `is_stale` | String, days, bool | 100 ms | CRC + monotonic counter |
| `CH_PoiList` | Out | ISO 15118 compatible charging POIs | Struct array | Event | MACsec + allowlist |
| `CH_MapFault` | Out | `tile_integrity_fault` to `ROUTE` and `DEM` | Enum | Event | Internal ASIL-B(B) containment |

**Scheduling and calibration.** 100 ms cyclic *(illustrative)*, ≤ 4 ms WCET *(illustrative)*; hash verification runs on update only outside drive-active state *(assumption)*. Calibration: staleness limit 180 days *(assumption; OEM/NCAP quarterly update target for ISA map use is a separate published benchmark [R17])*, tile CRC-32 plus SHA-256 manifest *(assumption)*, A/B bank switch only in `PARK` *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Stale map database | `map_age_days` above limit | "Verify signage" mode; inhibit ADAS map use | `B1342`, `U2101` | `0x22` map-version DID; `0x19` snapshot |
| Tile CRC or signature failure | `R_TileVerify` | Roll back to verified bank; pause route guidance | `B1342`, `U3000` | `0x31` map-integrity routine; `0x29` auth first |
| Corrupted POI / charging metadata | Schema and range check | Drop POI list; keep base route | `B2573` | `0x22` DID `F195`; security event log |

### 5.2 `SWC-IF-NAV-ROUTE` — Route Planner and ISO 15005 Cue Manager

**Block architecture (Diagram D4).** Traces `REQ-IF-NAV-F01`, `REQ-IF-NAV-F02`, `REQ-IF-NAV-P01`, `REQ-IF-NAV-S03`. `R_MapMatch` consumes the fused pose, `R_RoutePlan` computes the cost-optimal path under range and dimension constraints, and `R_TurnCue` enforces ISO 15005 timing/priority and ISO 15008 legibility metadata for the rendering clients [R7][R8].

```mermaid
flowchart LR
  POSE["SWC-IF-NAV-DEADRECK fused pose"] --> MM["R_MapMatch confidence gate"]
  META["SWC-IF-NAV-MAP tiles and stale flag"] --> RP["R_RoutePlan EV and dimension costs"]
  MM --> RP
  RP --> TC["R_TurnCue ISO 15005 and ISO 15008 policy"]
  TC --> VISS["SWC-IF-NAV-VISS publication"]
  TC --> DEM["ECU-SY-DEM diagnostics"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-NAV-02`, `UC-IF-NAV-04`, ISO 15005 [R7] and NHTSA glance limits [R18].

```mermaid
flowchart TD
  CUE["Turn cue ready"] --> CONF{"Pose confidence above minimum assumption"}
  CONF -- "No" --> HOLD["Suppress cue and request dead-reckoning recovery"]
  CONF -- "Yes" --> STALE{"is_stale flag set"}
  STALE -- "Yes" --> DEG["Emit verify-signage cue with staleness age"]
  STALE -- "No" --> MOT{"Vehicle in motion indicative"}
  MOT -- "Yes" --> GLANCE{"Single glance and cumulative budget OK"}
  GLANCE -- "No" --> SIMPLE["Simplify dialogue and defer non-safety detail"]
  GLANCE -- "Yes" --> LEG["ISO 15008 contrast font and stability check"]
  LEG -- "No" --> SAFETHEME["Request safe theme fallback and log B2573"]
  LEG -- "Yes" --> PUB["Publish E2E-protected cue status"]
  HOLD --> FB["Fail-safe hold last valid cue or safe default"]
  DEG --> PUB
  SIMPLE --> PUB
  SAFETHEME --> PUB
```

**Sequence diagram (Diagram D6).** Cue pre-emption by an ASIL-B take-over surface (traces `REQ-IF-NAV-P01`, `REQ-IF-NAV-S03`).

```mermaid
sequenceDiagram
  participant TEL as "ECU-IF-TEL GNSS"
  participant DR as "SWC-IF-NAV-DEADRECK"
  participant RT as "SWC-IF-NAV-ROUTE"
  participant VISS as "SWC-IF-NAV-VISS"
  participant ICU as "ECU-IF-ICU"
  participant IC as "ECU-IF-IC safety island"
  TEL->>DR: gnss_pos and quality indicator
  DR->>RT: Fused pose with confidence
  RT->>RT: R_MapMatch and R_RoutePlan within 100 ms illustrative
  RT->>VISS: turn_cue and route_eta with E2E metadata
  VISS->>ICU: Publish via authorised VSS VISS path
  IC->>ICU: ASIL-B take-over cue pre-empts QM navigation surface
  Note over RT,IC: "QM turn cue never pre-empts an ASIL-B tell-tale"
  RT->>RT: Defer non-safety cue and await warning clear
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_FusedPose` | In | `pos_lat`, `pos_lon`, `heading`, `confidence` | deg, deg, deg, percent | 20 ms | CRC + counter |
| `CH_MapMeta` | In | `is_stale`, `map_age_days`, tiles | Bool, days, blob | 100 ms | Hash + counter |
| `CH_VehState` | In | `veh_speed`, `gear_state`, `power_mode` via VSS/VISS | km/h, enum, enum | 20 ms | E2E + authorisation |
| `CH_TurnCue` | Out | `turn_cue`, `route_eta`, `cue_confidence` | Enum, s, percent | Event | E2E CRC/counter/deadline |
| `CH_CueStatus` | Out | `cue_status` to `ECU-IF-IC` consumer | Enum | 50 ms | E2E-protected CAN FD gateway |

**Scheduling and calibration.** 100 ms cyclic *(illustrative)*, ≤ 8 ms WCET *(illustrative)*; cue event priority above route recomputation. Calibration: turn-cue lead distance 150 m *(assumption)*, confidence floor 70 % *(assumption)*, glance envelope <= 2 s / <= 12 s *(NHTSA guideline [R18])*, cue-latency budget 100 ms *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Map mismatch or wrong-turn cue | Confidence threshold and plausibility | Suppress cue; fall back to signage advisory | `B1342` | `0x19` snapshot; `0x31` route-consistency routine |
| Route planner timeout / CPU starvation | Watchdog and supervisor budget | Hold last valid route; request throttle | `U3000`, `B1342` | `0x22` DID `F195`; `0x85` denied for cue-status faults |
| Legibility policy regression | `R_TurnCue` theme self-check | Request ISO 15008 safe theme fallback | `B2573` | `0x2E` theme coding under `0x29` auth |

### 5.3 `SWC-IF-NAV-DEADRECK` — GNSS-Denied Pose and Plausibility Guard

**Block architecture (Diagram D7).** Traces `REQ-IF-NAV-F03`, `REQ-IF-NAV-S02`, `REQ-IF-NAV-E01`. Wheel-speed pulses and yaw rate from `ECU-IF-CDC` are integrated with a bounded-drift estimator; GNSS jumps and spoofed fixes are rejected by plausibility checks before fusion. The supervision branch enforces a hard drift bound and emits a fail-safe hold pose when exceeded.

```mermaid
flowchart LR
  GNSS["ECU-IF-TEL gnss_pos and DOP"] --> GP["R_GNSSPlausibility jump and HDOP guard"]
  WSS["ECU-IF-CDC wheel_speed"] --> DRV["R_WheelYawFusion dead reckoning"]
  YAW["ECU-IF-CDC yaw_rate"] --> DRV
  GP --> DRV
  DRV --> DB["R_DriftBound covariance and timeout monitor"]
  DB --> PG["R_PoseGuard safe pose or hold"]
  PG --> ROUTE["SWC-IF-NAV-ROUTE"]
  PG --> DEM["ECU-SY-DEM U0100 and B1342"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-NAV-03`, `REQ-IF-NAV-S02`.

```mermaid
flowchart TD
  TICK["20 ms pose tick"] --> E2E{"Wheel and yaw E2E valid"}
  E2E -- "No" --> FAIL["R_PoseGuard hold last valid pose and latch U0100"]
  E2E -- "Yes" --> GNSS{"GNSS fix plausible"}
  GNSS -- "Yes" --> FUSE["Fuse GNSS with wheel yaw and reset drift"]
  GNSS -- "No" --> DR["Integrate wheel yaw since last valid fix"]
  DR --> BOUND{"Drift bound below 25 m assumption"}
  BOUND -- "Yes" --> LOWCONF["Publish pose with degraded confidence"]
  BOUND -- "No" --> FAIL
  FAIL --> FB["Fail-safe route pause and HMI guidance hold"]
  FUSE --> PUB["Publish high-confidence pose"]
  LOWCONF --> PUB
```

**Sequence diagram (Diagram D9).** GNSS loss, dead reckoning and drift-bound safe hold (traces `REQ-IF-NAV-F03`, `REQ-IF-NAV-S02`).

```mermaid
sequenceDiagram
  participant TEL as "ECU-IF-TEL"
  participant CDC as "ECU-IF-CDC"
  participant DR as "SWC-IF-NAV-DEADRECK"
  participant RT as "SWC-IF-NAV-ROUTE"
  participant DEM as "ECU-SY-DEM"
  TEL->>DR: gnss_valid false and HDOP high
  CDC->>DR: E2E wheel_speed and yaw_rate
  DR->>DR: R_WheelYawFusion integrate pose and covariance
  DR->>RT: Degraded confidence pose
  Note over DR,RT: "Guidance continues from cached tiles while drift within bound"
  CDC--xDR: Wheel-speed E2E counter break
  DR->>DR: R_PoseGuard hold last valid pose
  DR->>RT: Guidance hold request
  DR->>DEM: Latch U0100 with power_mode snapshot
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_PoseGuard`).** Bounded-array, explicit fail-safe branch, no signed overflow:

```c
#include <stdint.h>
#include <stdbool.h>

#define NAV_E2E_OK 0U
#define NAV_POSE_HOLD 1U

uint8_t Nav_PoseGuard(bool wheel_e2e_ok, bool yaw_e2e_ok,
                      uint32_t gnss_dop_x100, uint32_t drift_m,
                      uint32_t *pos_conf_pct)
{
    uint8_t rc = NAV_POSE_HOLD;
    if ((wheel_e2e_ok == false) || (yaw_e2e_ok == false) ||
        (pos_conf_pct == NULL) || (drift_m > 25U)) {
        rc = NAV_POSE_HOLD;             /* fail-safe: hold last valid pose */
    } else if (gnss_dop_x100 <= 250U) {
        *pos_conf_pct = 95U;
        rc = NAV_E2E_OK;
    } else if (drift_m <= 25U) {
        *pos_conf_pct = 50U;            /* degraded dead-reckoning confidence */
        rc = NAV_E2E_OK;
    } else {
        rc = NAV_POSE_HOLD;             /* defensive default */
    }
    if (rc == NAV_POSE_HOLD) {
        *pos_conf_pct = 0U;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_GnssFix` | In | `gnss_pos`, `gnss_dop`, `sat_count` | deg, x100, count | 100 ms | Plausibility + source authentication |
| `CH_WheelYaw` | In | `wheel_speed`, `yaw_rate` | km/h, deg/s | 20 ms | E2E CRC-8 / 4-bit counter *(illustrative)* |
| `CH_Pose` | Out | `fused_pose`, `confidence`, `pose_mode` | Struct | 20 ms | CRC + counter + deadline |

**Scheduling and calibration.** 20 ms cyclic *(illustrative)*, ≤ 2 ms WCET *(illustrative)* on isolated core or safety-supervised budget. Calibration: drift bound 25 m *(assumption)*, GNSS HDOP acceptance <= 2.5 *(assumption)*, jump rejection > 15 m in one cycle *(assumption)*, E2E timeout 100 ms *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| GNSS spoofing or multipath jump | Jump and DOP plausibility | Reject fix; switch to dead reckoning | `B1342`, `U2103` | `0x19` snapshot; security event if spoof suspected |
| Wheel/yaw E2E or signal loss | CRC/counter/deadline | Hold last valid pose; pause guidance cues | `U0100`, `U3000` | `0x22` DID `F190`; no `0x85` suppression of cue status |
| Drift bound exceeded | Covariance and distance bound | Fail-safe route pause with HMI advisory | `B1342` | `0x31` sensor-plausibility routine |

### 5.4 `SWC-IF-NAV-VISS` — VSS/VISS Gateway Client and Diagnostics Agent

**Block architecture (Diagram D10).** Traces `REQ-IF-NAV-I02`, `REQ-IF-NAV-SEC01`, `REQ-IF-NAV-D01`, `REQ-IF-NAV-F04`. All non-AUTOSAR cockpit clients and read-only ISO 15118 charging-status consumers are brokered through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) [R5][R6]; `ara::diag` provides per-SoftwareCluster UDS/DoIP/SOVD endpoints and RXSWIN reporting [R2][R12].

```mermaid
flowchart LR
  APPS["QM cockpit map applications"] --> GW["AUTOSAR AP VSS VISS gateway"]
  GW --> AUTH["R_VissAuth deny-by-default allowlist"]
  AUTH --> PUB["R_VissPublish navigation and vehicle signals"]
  ISO["ECU-EN-ISO15118 via HPC-CENTRAL"] --> RD["R_Iso15118Read TLS 1.3 status only"]
  RD --> PUB
  PUB --> HUB["HPC-CENTRAL firewall and IdsM"]
  DIAG["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS SOVD RXSWIN"]
  DD --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-NAV-SEC01`, `REQ-IF-NAV-SEC02`, `REQ-IF-NAV-D02`.

```mermaid
flowchart TD
  REQ["VISS or diagnostic request"] --> AUTH{"Authorisation claim and role valid"}
  AUTH -- "No" --> DENY["Deny request and report security event to IdsM"]
  AUTH -- "Yes" --> PATH{"Path in allowlist"}
  PATH -- "No" --> DENY
  PATH -- "Yes" --> SVC{"Service write or routine"}
  SVC -- "Yes read only" --> OK["Serve authorised signal"]
  SVC -- "No" --> UDS{"0x29 Authentication passed"}
  UDS -- "No" --> DENY
  UDS -- "Yes" --> DRIVE{"Safety relevant drive state active"}
  DRIVE -- "Yes" --> ABORT["Abort 0x2E or 0x31 and retain safety events"]
  DRIVE -- "No" --> EXEC["Execute authenticated write with dual-bank commit"]
  DENY --> FB["Fail-safe deny by default"]
  ABORT --> FB
```

**Sequence diagram (Diagram D12).** Unauthorised VISS access, authenticated map coding and RXSWIN read (traces `UC-IF-NAV-06`, `REQ-IF-NAV-D02`).

```mermaid
sequenceDiagram
  participant APP as "QM cockpit app"
  participant VISS as "SWC-IF-NAV-VISS gateway"
  participant TST as "Workshop tester"
  participant DEM as "ECU-SY-DEM"
  participant SOC as "ECU-SY-SOC"
  APP->>VISS: VISS get vehicle speed without claim
  VISS->>VISS: R_VissAuth deny by default
  VISS->>SOC: Report authorisation security event
  TST->>VISS: UDS 0x29 Authentication then 0x2E map region coding
  VISS->>VISS: Check PARK and no latched ASIL-B tell-tale
  VISS->>DEM: Dual-bank commit with RXSWIN binding
  TST->>VISS: 0x22 read VIN F195 and RXSWIN DID
  VISS-->>TST: Return signed version and integrity validation data
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_VissReq` | In | VSS/VISS get/set/subscribe with token | JSON over TLS | Event | mTLS + role claim |
| `CH_IsoStatus` | In | ISO 15118-20 session and charger status | Struct | Event | TLS 1.3 via `HPC-CENTRAL` |
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication + `0x27` separation |
| `CH_SecEvent` | Out | gPTP-stamped authorisation/security event | Struct | Event | MACsec + IdsM |

**Scheduling and calibration.** 50 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: VISS role allowlist per variant [R5], `0x27` used only for legacy SecurityAccess seed/key while `0x29` Authentication is required for `0x2E`/`0x31` per ISO 14229-1:2026 [R2], RXSWIN DID readable over OBD [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unauthorised VISS path or role | Gateway authorisation failure | Deny by default; security-event report | `U2101` + security event | `0x19` security event read via `ECU-SY-SOC` |
| Rogue ISO 15118 session status | TLS certificate/pinning failure | Drop status; never authorise actuation | `U2103` | IdsM alert; no diagnostic write path |
| Interrupted map/variant flash | UCM power/resource check | Roll back to verified A/B bank | `U3000` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant TEL as "ECU-IF-TEL"
  participant CDC as "ECU-IF-CDC"
  participant NAV as "ECU-IF-NAV partitions"
  participant HUB as "HPC-CENTRAL"
  participant HMI as "ECU-IF-ICU and ECU-IF-IC"
  TEL->>NAV: GNSS fix and map delta with quality metadata
  CDC->>NAV: E2E wheel_speed yaw_rate power_mode
  NAV->>NAV: Map staleness check and fused pose within 100 ms illustrative
  NAV->>HUB: Authorised VSS VISS turn_cue and cue_status
  HUB->>HMI: Forward with firewall allowlist and E2E status
  Note over NAV,HMI: "On stale map or drift bound breach cue degrades to verify signage or safe hold"
  Note over NAV,HMI: "ASIL-B tell-tales on ECU-IF-IC always pre-empt QM navigation surfaces"
```

End-to-end guidance budget *(illustrative pending OEM HARA)*: E2E vehicle-state reception ≤ 5 ms → map match and pose fusion ≤ 20 ms → route/cue generation ≤ 50 ms → VSS/VISS + HMI presentation ≤ 25 ms, total ≤ 100 ms; service-discovery failover 100–500 ms *(illustrative)*. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-NAV` | Open gap / action |
|---|---|---|---|
| Outdated map data is an intended-function hazard, not only an electronic fault | Map compilation 3–6 months and outdated map data shall be treated as incorrect [R17]; ISO 21448:2022 [R15] | `SWC-IF-NAV-MAP` staleness ledger and `SWC-IF-NAV-ROUTE` "verify signage" degradation address this directly; 180-day threshold is *(assumption)* | Calibrate staleness limit against OEM/NCAP map-update cadence and ADAS map-consumer contract |
| ISO 15118-20 governs V2G charging communication, not cockpit navigation | ISO 15118-20:2022 + Amd 1:2026 (TLS 1.3 for every session, bidirectional AC/DC, Plug and Charge) [R16] | Navigation only consumes read-only charger/session status via `HPC-CENTRAL`; ISO 15118 credentials stay in `ECU-EN-ISO15118` HSM | Verify no charging-control service is exposed via VSS/VISS to QM map apps |
| VSS/VISS gateway is a real AUTOSAR AP R24-11 interface | AUTOSAR AP R24-11 Automotive API Gateway SWS with VISSv2 references [R5], Firewall/IdsM [R6] | Non-AUTOSAR cockpit map applications are behind deny-by-default authorisation and security-event reporting | Confirm concrete VISS path catalogue and role claims per variant |
| UN R10 07-series extends immunity to 6 GHz and requires an RF statement | UN R10 07 series [R10] including consolidated EUR-Lex 2026/2583 | GNSS L1/L5 and backbone coax immunity plus published RF band/power/antenna statement applied to `ECU-IF-NAV` front-end path | Run ALSE/BCI 20 MHz–6 GHz immunity with active route guidance monitored |
| HMI ergonomics are standardised but timing numbers are engineering targets | ISO 15005:2017 [R7], ISO 15008:2017 [R8], NHTSA glance guidance [R18] | Dialogue priority, legibility metadata and <= 2 s / <= 12 s glance envelope applied; 100 ms cue and 50 ms touch budgets are *(illustrative)* | Validate legibility and glance in vehicle; do not cite 100 ms as a normative HMI limit |
| No public production specification exists for the exact SWC split and budgets | D5 web evidence §1.1, §3 and §5 | Four SWCs, E2E profile, 25 m drift bound and 180-day staleness limit are *(illustrative / assumption)* engineering allocations | Close via OEM HARA/SOTIF/TARA sign-off and selected-SoC measurement |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (applicability when cluster or centre display carries a regulated mirror view) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clauses 6–7 FFI and dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
16. `[R16]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface, 2nd generation network and application layer requirements (TLS 1.3 for every session, AC DER, bidirectional power transfer) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.
17. `[R17]` Navigation Data Standard (NDS.Classic / NDS.Live) and published map-staleness analysis — https://www.nds-association.org/en/association · https://www.nds-association.org/nds-live-ncap · https://link.springer.com/chapter/10.1007/978-3-658-45276-6_37 — accessed 2026-12-26.
18. `[R18]` NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
19. `[R19]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

