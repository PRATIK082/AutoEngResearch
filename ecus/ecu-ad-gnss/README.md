# ECU-AD-GNSS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

# ECU-AD-GNSS — Multi-Band GNSS / RTK Positioning Controller: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-AD-GNSS` · **Canonical name:** `Multi-Band GNSS / RTK Positioning Controller` · **Domain:** D3 ADAS & Autonomous Driving · **Priority:** `P1`  
**Maturity:** `Production-emerging` (Wave B discovery, [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 rank 12, §2.1 P1, §3 boundary rationale)  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical 153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [Discovery audit](../audits/missing-ecu-discovery.md)  
**Sibling dossiers:** [HD Map / Localisation](./ecu-ad-map.md) · [Sensor Fusion](./ecu-ad-sf.md) · [Time Sync Grandmaster](./ecu-nw-tsync.md) · [ADS Supervisor](./ecu-ad-ads.md) · [ODD / SOTIF Monitor](./ecu-ad-odd.md) · [Domain Coordinator](./ecu-ad-dc.md) · [V2X](./ecu-ad-v2x.md) · [HPC-ADAS](./hpc-adas.md)

**Input provenance:** `USER-##` (D3 domain charter, placement gates G1-G5, canonical ID/name and variant set); `WEB-A##` ([ISO 23150-1:2026](https://www.iso.org/standard/87975.html), [ISO 23150-20:2026](https://www.iso.org/standard/87976.html), [RTCM publications](https://www.rtcm.org/publications), [IEC 61108-1:2003](https://webstore.iec.ch/en/publication/4515)); `WEB-B##` ([AUTOSAR AP R24-11 Sensor Interfaces](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf), [AUTOSAR TSN explanation](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf)); `DERIVED` (V-Model decomposition, SWC partitioning, integrity gates, DTC/UDS allocation and paired test artefacts in this dossier).

**Calibration rule:** every ASIL, FTTI, cycle, accuracy, holdover, current, memory, temperature and DTC number not quoted from a cited public source is marked *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SOTIF analysis, RF chamber and road calibration. Spec Kit and `spec-kit-v-model` v0.7.2 are toolchain references in plain code only; no local-only paths are linked. All Mermaid blocks use `flowchart`, `sequenceDiagram` or `stateDiagram-v2` with quoted ASCII labels only.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and authority split

`ECU-AD-GNSS` is the **vehicle-side multi-band GNSS / RTK positioning controller** that produces an integrity-supervised absolute position, velocity and time reference (PVT) plus a coherence verdict for ADS localisation and the in-vehicle gPTP timebase. It is a **new canonical ID** proposed by [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2-§3: in the 153-entry catalogue, `ECU-AD-MAP` bundles HD map with localisation and `ECU-NW-TSYNC` assumes GNSS as the gPTP grandmaster discipline source, but neither owns multi-band receiver integrity, correction-message authentication or spoofing/jamming supervision.

Working principle in one cycle: (1) acquire multi-constellation, multi-band RF (L1/L2/L5 class and E1/E5 class *(assumption)*) through a roof antenna pair with independent RF chains and antenna-current supervision; (2) decode authenticated differential/RTK correction messages (RTCM 10403.4 *(retrieved from RTCM publications)* over cellular/NTRIP or V2X bearer) and resolve carrier-phase integer ambiguities; (3) run a tightly coupled GNSS/INS fusion with wheel-speed and steering odometry to bridge short GNSS outages; (4) compute a continuous integrity verdict from RF-domain indicators (C/N0, AGC, per-band residuals), dual-antenna baseline/heading consistency, RAIM/innovation tests, map-lane and perception cross-checks, and correction-authentication status; (5) publish a time-tagged `PvtState` with accuracy bound, integrity bitmask and `GnssHealth` through an ISO 23150-20 supportive-sensor logical interface, and supply a validated 1PPS/ToA time discipline signal to `ECU-NW-TSYNC`. On spoofing, jamming, correction-auth failure or time discontinuity, the controller **never commands actuation**: it degrades to INS dead-reckoning with a bounded validity timer, sets `LOCALISATION_DEGRADED`, and escalates ODD-exit / MRM through `ECU-AD-ODD` and `ECU-AD-ADS`.

| Function | Owner | Rationale |
|---|---|---|
| Multi-band RF front-end, antenna pair, RTCM correction decode and RTK filter | `ECU-AD-GNSS` (`SWC-AD-GNSS-RF`, `SWC-AD-GNSS-POS`) | Receiver-level integrity and RTK ambiguity state are not owned by map or time-sync vECUs |
| Spoofing / jamming / meaconing detection and integrity verdict | `ECU-AD-GNSS` (`SWC-AD-GNSS-INT`) | RF-domain and innovation-domain evidence is available only at the receiver boundary |
| HD map tiles, lane geometry and map staleness | `ECU-AD-MAP` | `ECU-AD-GNSS` consumes map lane constraints as a plausibility input, never stores HD map tiles |
| World-model occupancy, object tracks and sensor fusion | `ECU-AD-SF` | Consumes `PvtState` and `GnssHealth`; returns map-matching / perception plausibility |
| ODD boundary, SOTIF trigger conditions, transition demand and MRM | `ECU-AD-ODD` and `ECU-AD-ADS` with `SAFETY-ISLAND` supervision | Localisation insufficiency is a *trigger condition*, not a direct brake or steer command |
| gPTP grandmaster election, dual-domain hot standby and distribution | `ECU-NW-TSYNC` | `ECU-AD-GNSS` supplies validated 1PPS/ToA discipline; `ECU-NW-TSYNC` owns IEEE 802.1AS BMCA/hot-standby and holdover |
| V2X ITS certificate validation, PC5/C-V2X radio | `ECU-AD-V2X` | Correction bearer framing is consumed via secured gateway; no second PKI in the GNSS controller |
| Hard real-time emergency brake/steer fallback | `ECU-AD-CA`, `ECU-AD-CTRL` on `SAFETY-ISLAND` | G1 keeps all actuation supervision off the HPC localisation partition |

Five named SWCs implement this split: `SWC-AD-GNSS-RF` (RF front-end, antenna supervision and correction decode), `SWC-AD-GNSS-INT` (spoofing/jamming and integrity supervision), `SWC-AD-GNSS-POS` (tightly coupled PVT and INS dead-reckoning), `SWC-AD-GNSS-TIME` (1PPS/ToA discipline and holdover guard) and `SWC-AD-GNSS-DIA` (UDS/DTC, calibration, variant and signed update).

Diagram D1 — Block architecture (traces `SYS2-AD-GNSS-001`, `HWE-AD-GNSS-001`, `REQ-AD-GNSS-FUN-001`, `REQ-AD-GNSS-IF-001`):

```mermaid
flowchart LR
    ANT["Roof dual-antenna GNSS module and LNA"] -->|"RF L1 L2 L5 and E1 E5 bands plus antenna current"| RF["SWC-AD-GNSS-RF"]
    CORR["RTCM 10403.4 correction bearer over cellular or V2X"] -->|"signed correction frames and age"| RF
    RF -->|"raw observables and correction age"| INT["SWC-AD-GNSS-INT"]
    RF -->|"pseudorange carrier phase Doppler"| POS["SWC-AD-GNSS-POS"]
    INT -->|"integrity verdict and quarantine mask"| POS
    IMU["ECU-AD-SF IMU and wheel speed odometry"] -->|"inertial and odometry aiding"| POS
    MAP["ECU-AD-MAP HD map lane geometry"] -->|"lane snapping constraint"| POS
    POS -->|"PvtState accuracy bound and integrity mask"| SF["ECU-AD-SF world model"]
    POS -->|"localisation sufficiency verdict"| ODD["ECU-AD-ODD and ECU-AD-ADS"]
    POS -->|"PvtState digest and degradation bit"| ISL["SAFETY-ISLAND ECU-AD-CA and ECU-AD-CTRL"]
    POS -->|"validated time and drift status"| TIME["SWC-AD-GNSS-TIME"]
    TIME -->|"1PPS and ToA discipline"| TSYNC["ECU-NW-TSYNC gPTP grandmaster"]
    DIA["SWC-AD-GNSS-DIA"] -->|"UDS over DoIP and Dem events"| DCM["ECU-SY-DCM and tester"]
    DIA -->|"signed calibration and variant manifest"| RF
```

Diagram D2 — Antenna, power and redundancy topology (traces `REQ-AD-GNSS-SAF-003`, `REQ-AD-GNSS-ENV-001`, `REQ-AD-GNSS-PRF-003`):

```mermaid
flowchart TD
    A1["Primary roof antenna A with independent LNA and coax"] --> RF1["RF chain A multi-band ADC"]
    A2["Secondary roof antenna B with independent LNA and coax"] --> RF2["RF chain B multi-band ADC"]
    P1["ZCU-FL eFuse branch A and unswitched safety supply"] --> RF1
    P2["ZCU-RR eFuse branch B and holdover capacitor"] --> RF2
    RF1 --> CORE["HPC-ADAS ASIL-B GNSS partition with lockstep monitor"]
    RF2 --> CORE
    CORE --> IMU["Diverse IMU and wheel speed aiding via 1000BASE-T1"]
    CORE --> GM["ECU-NW-TSYNC primary gPTP domain"]
    CORE --> GM2["HPC-ADAS secondary gPTP domain hot standby"]
    GM --> SW["TSN backbone and ZCU switches"]
    GM2 --> SW
    SW --> ISL["SAFETY-ISLAND time integrity checker"]
    CORE -->|"antenna short or open on one chain"| DEG["Single-antenna degraded mode with heading inhibit"]
```

### 1.2 Placement gate assessment G1-G5

| Gate | Criterion from D3 / D7 baseline | Decision for `ECU-AD-GNSS` | Consequence |
|---|---|---|---|
| `G1` | Emergency deceleration and steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — actuation supervision remains in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | GNSS is a perception/localisation input; spoofing cannot directly create a brake or steer request |
| `G2` | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Roof antenna module and LNA stay at the roof rim; short coax terminates in the nearest zone** | Minimises coax loss and RF interference; antenna-current fault detection is local before digitisation *(assumption)* |
| `G3` | Centralise compute-bound fusion, localisation and timebase on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-B(D decomposition) virtual ECU partition** | RTK filter, tight INS coupling and ISO 23150-20 health publication share the 802.1AS timebase with `ECU-AD-SF` |
| `G4` | Split L3 fail-operational functions across HPC and independent safety-island supervisor | **Shared**: PVT on `HPC-ADAS`; `LOCALISATION_DEGRADED` verdict and time-skew rejection cross-checked in `SAFETY-ISLAND` | A frozen or spoofed PVT cannot silently feed ODD-valid L3 control |
| `G5` | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at ISO 23150-20 and `ara::adi::sensoritf`** | Receiver baseband SEooC assumptions stay inside `SWC-AD-GNSS-RF`; fusion consumes only signed, integrity-tagged logical outputs |

Diagram D3 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-AD-GNSS-SAF-002`):

```mermaid
flowchart TD
    A["Multi-band GNSS observables at roof rim"] --> B{"G2 RF and coax front-end?"}
    B -->|"yes"| B1["Terminate antenna and LNA at roof rim and ZCU"]
    B -->|"no"| C{"G3 compute-bound RTK and tight INS coupling?"}
    C -->|"yes"| C1["Host ECU-AD-GNSS on HPC-ADAS"]
    C -->|"no"| D["Return to rim sensor allocation"]
    C1 --> E{"G4 independent verdict for L3 ODD?"}
    E -->|"yes"| E1["Cross-check integrity in SAFETY-ISLAND"]
    E -->|"no"| F{"G5 supplier-certified baseband SEooC?"}
    E1 --> F
    F -->|"yes"| F1["Expose only ISO 23150-20 logical outputs"]
    F -->|"no"| G["Publish PvtState and GnssHealth"]
    F1 --> G
    G --> H{"Correction auth RF integrity and INS innovation all OK?"}
    H -->|"yes"| I["Publish PvtState with accuracy bound"]
    H -->|"no"| J["Quarantine GNSS hold INS dead-reckoning set DEGRADED"]
```

### 1.3 Host, SoC class, stack, safety and envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` virtual ECU partition; roof antenna and LNA at rim, RF digitisation in nearest zone | Baseline + discovery audit |
| **SoC class** | ADAS SoC with dedicated multi-band GNSS baseband accelerator or external safety GNSS receiver IC, HSM, lockstep safety MCU and IEEE 802.1AS-capable Ethernet MAC *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS/SOME/IP, `ara::adi::sensoritf` for ISO 23150-20 supportive sensor data, `ara::log`, `ara::diag` UDS over DoIP); Classic safety-MCU supervision via RTE/VFB for 1PPS and fail-safe gating; IEEE 802.1AS-2025 gPTP, 802.1Qbv, 802.1CB, MACsec | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-GNSS` partition share of `HPC-ADAS`: 3–8 W *(illustrative)*; roof antenna/LNA 0.5–2 W per chain *(illustrative)*; unswitched safety supply branch with >=10 s hold-up for time discipline *(assumption, aligned to D3 G4)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static buffers for 2 antenna chains, correction ring buffer and tightly coupled Kalman state; <=10 % steady-state `HPC-ADAS` CPU reservation *(assumption)*; no dynamic allocation in safety PVT path | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for PVT integrity and ASIL-D *(illustrative)* decomposition input to `SG-AD-001` via independent `SAFETY-ISLAND` localisation-sufficiency check; ISO 26262-9:2018 Clause 5 decomposition tuple pending OEM HARA | *(illustrative)* |
| **SOTIF target** | ISO 21448:2022 trigger conditions for urban canyon multipath, foliage attenuation, tunnel outage and adversarial RF environment; ODD taxonomy per ISO 34503:2023 and scenario evaluation per ISO 34505:2025 | Standard mapping |
| **Variant applicability** | `VAR-CEV-001`: single-band or dual-band GNSS with dead-reckoning and map-assisted L2 *(assumption)* · `VAR-PSUV-001`: dual-antenna multi-band RTK + tightly coupled INS for L3 motorway ODD and dual-domain gPTP *(assumption)* · `VAR-CVAN-001`: multi-constellation GNSS with V2X correction bearer and HDV height/roll compensation *(assumption)* | *(assumption)* |

---

## 2. Use Cases (`UC-AD-GNSS-*`)

Six concrete use cases derived from D3 `UC-AD-002`, `UC-AD-007`, `UC-AD-010`, `UC-AD-011`, `UC-AD-012` and discovery audit rationales; extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-AD-GNSS-001` | Lane-level absolute localisation and heading for L3 motorway ADS inside ODD | `UC-AD-010` | `VAR-PSUV-001` hardware, dual antennas healthy, RTK fix and valid HD map tile | Centimetre-to-decimetre class *(illustrative)* `PvtState` with heading, accuracy bound and integrity mask before ADS deadline | Spoof or correction-auth failure -> `LOCALISATION_DEGRADED`; INS dead-reckoning bounded by holdover timer -> ODD exit and MRM via `ECU-AD-ODD` / `ECU-AD-ADS` |
| `UC-AD-GNSS-002` | Longitudinal reference for ACC and speed-limit reconciliation | `UC-AD-002`, `UC-AD-007` | Valid gPTP lock, GNSS velocity and map speed attribute available | Consistent ego speed and position handed to `ECU-AD-ACC` and `ECU-AD-TSR` | GNSS jump or map conflict -> wheel-speed dominated fallback, conservative speed limit, no acceleration request from GNSS |
| `UC-AD-GNSS-003` | Time discipline of the in-vehicle gPTP grandmaster and V2X message freshness | `UC-AD-011`, `UC-AD-012` | Valid 1PPS/ToA from `SWC-AD-GNSS-TIME`, IEEE 802.1AS-2025 domain active | `ECU-NW-TSYNC` disciplined to UTC-traceable time; V2X certificate freshness verified | Time discontinuity or GNSS time spoof -> reject time update, freeze to local oscillator holdover, `ECU-NW-TSYNC` hot-standby domain takeover |
| `UC-AD-GNSS-004` | Urban-canyon and tunnel dead-reckoning with INS, wheel speed and map constraints | `UC-AD-010` | Initialised INS alignment, wheel-speed pulses and steering angle from D2 | Continuous bounded position during GNSS outage up to calibrated dead-reckoning timer *(assumption)* | Outage longer than timer or INS innovation divergence -> `LOCALISATION_UNAVAILABLE`, ODD exit, transition demand |
| `UC-AD-GNSS-005` | Spoofing, meaconing and jamming detection with sensor cross-plausibility | `UC-AD-010`, `UC-AD-011` | Multi-band observables, dual-antenna baseline, map and camera lane features available | Isolation of RF anomaly with `SPOOF_SUSPECTED` / `JAM_DETECTED` bit and DTC before position drifts beyond bound | Confirmed spoof -> discard RF measurements, hold INS-only, log security event to `ECU-SY-DEM`, inhibit curve speed and ADS activation |
| `UC-AD-GNSS-006` | Cold start, signed calibration, authenticated correction setup and A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot and signed antenna/lever-arm calibration present | Correction authentication active, calibration hash accepted, UDS/DoIP reachable | Boot or calibration hash mismatch -> retain previous valid calibration, golden slot rollback, `LOCALISATION_UNAVAILABLE` |

Diagram D4 — Use-case to SWC allocation (traces `UC-AD-GNSS-001..006` and `REQ-AD-GNSS-FUN-001..005`):

```mermaid
flowchart LR
    U1["UC-AD-GNSS-001 L3 localisation"] --> P["SWC-AD-GNSS-POS"]
    U2["UC-AD-GNSS-002 ACC and speed limit"] --> P
    U3["UC-AD-GNSS-003 time discipline"] --> T["SWC-AD-GNSS-TIME"]
    U4["UC-AD-GNSS-004 tunnel dead reckoning"] --> P
    U5["UC-AD-GNSS-005 spoof and jam supervision"] --> I["SWC-AD-GNSS-INT"]
    U6["UC-AD-GNSS-006 bring-up and OTA"] --> D["SWC-AD-GNSS-DIA"]
    R["SWC-AD-GNSS-RF"] --> I
    R --> P
    I --> P
    P --> T
    T --> O["ECU-NW-TSYNC and ECU-AD-SF"]
    P --> O
    D --> R
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-AD-GNSS-<TYPE>-NNN` and trace to canonical `ECU-AD-GNSS` and D3 domain requirements. Every numeric threshold is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited source.

### 3.1 Functional Requirements (5 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-FUN-001` | `ECU-AD-GNSS` shall acquire multi-constellation, multi-band GNSS observables from two independent RF chains, monitor antenna current and line status, and decode RTCM differential/RTK correction messages with age and authentication metadata. | ASIL-B *(illustrative)* / P1 | `UTP-AD-GNSS-001`, `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-IF-001`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-FUN-002` | `ECU-AD-GNSS` shall compute a carrier-phase RTK position, velocity and dual-antenna heading solution with an explicit accuracy bound, ambiguity-fix state and integrity bitmask. | ASIL-B *(illustrative)* / P1 | `STP-AD-GNSS-001`, `UTP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-FUN-001`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-FUN-003` | `ECU-AD-GNSS` shall tightly couple GNSS observables with IMU, wheel-speed and steering odometry and map lane constraints to maintain bounded dead-reckoning during GNSS outage. | ASIL-B *(illustrative)* / P1 | `STP-AD-GNSS-001`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-IF-001`; `UC-AD-GNSS-004` |
| `REQ-AD-GNSS-FUN-004` | `ECU-AD-GNSS` shall supervise RF-domain and navigation-domain spoofing, meaconing and jamming indicators, correction authenticity and cross-modality plausibility, and publish a machine-readable integrity verdict with `GnssHealth` flags. | ASIL-B/D *(illustrative)* / P1 | `STP-AD-GNSS-002`, `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-SAF-006`, `REQ-AD-IF-001`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-FUN-005` | `ECU-AD-GNSS` shall provide a validated 1PPS/ToA time discipline output and drift/freeze status to `ECU-NW-TSYNC`, gated by the integrity verdict so spoofed time cannot discipline the gPTP grandmaster. | ASIL-D *(illustrative)* / P1 | `STP-AD-GNSS-003`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-PRF-003`, `REQ-AD-IF-005`; `UC-AD-GNSS-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-PRF-001` | The tightly coupled PVT publication cycle shall be 20 ms *(illustrative)* with a deadline miss escalating after 50 ms *(illustrative)* and source quarantine after 3 consecutive misses *(assumption)*. | ASIL-B *(illustrative)* / P1 | `UTP-AD-GNSS-002`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-PRF-002`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-PRF-002` | Correction age shall be <=10 s for RTK float and <=3 s for RTK fixed *(assumption)*; stale or unauthenticated corrections shall trigger downgrade to standalone or INS-aided mode within one publication cycle *(assumption)*. | ASIL-B *(illustrative)* / P2 | `ITP-AD-GNSS-001` | `ECU-AD-GNSS`; `UC-AD-GNSS-001`, `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-PRF-003` | 1PPS/ToA discipline shall align to the IEEE 802.1AS-2025 domain with a +/-1 us vehicle timebase target *(illustrative, consistent with D7 web evidence)*; a time step exceeding 1 ms *(assumption)* shall be rejected as a discontinuity and reported to `ECU-NW-TSYNC`. | ASIL-D *(illustrative)* / P1 | `STP-AD-GNSS-003` | `ECU-AD-GNSS`, `ECU-NW-TSYNC`, `REQ-AD-PRF-003`; `UC-AD-GNSS-003` |
| `REQ-AD-GNSS-PRF-004` | Dead-reckoning validity shall be bounded to 30 s in L3 ODD and 120 s in L2 *(assumption)*; the INS integrity verdict shall be delivered to `ECU-AD-ODD` within 20 ms *(illustrative)* of an outage detection. | ASIL-B/D *(illustrative)* / P1 | `STP-AD-GNSS-002`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `ECU-AD-ODD`; `UC-AD-GNSS-004` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (5 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-SAF-001` | Safety Goal `HAZ-AD-GNSS-001`: the localisation output shall not cause an unintended lateral or longitudinal motion request through a silent position, heading or time error; ASIL-D *(illustrative)* decomposition across `HPC-ADAS` PVT and `SAFETY-ISLAND` localisation-sufficiency evaluator per ISO 26262-9:2018 Clause 5. | ASIL-D *(illustrative)* / P1 | `ATP-AD-GNSS-002`, `STP-AD-GNSS-002` | `ECU-AD-GNSS`, `SG-AD-001`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-SAF-002` | Technical Safety Requirement `TSR-AD-GNSS-001`: on spoof suspicion, jamming, time discontinuity or INS innovation divergence, `ECU-AD-GNSS` shall set `LOCALISATION_DEGRADED` or `LOCALISATION_UNAVAILABLE`, discard the affected RF measurements, and publish an accuracy bound enlarged to a conservative envelope *(assumption)* before `ECU-AD-ODD` evaluates ODD exit. | ASIL-D *(illustrative)* / P1 | `STP-AD-GNSS-002`, `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-SAF-002`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-SAF-003` | Antenna open/short, LNA overcurrent and single-RF-chain loss shall be detected by independent current windows and dual-channel cross-check, with degraded single-antenna mode inhibiting heading output and downgrading L3 eligibility. | ASIL-B *(illustrative)* / P1 | `STP-AD-GNSS-001`, `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-DIA-002`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-SAF-004` | Freedom from interference (FFI) shall be demonstrated between the ASIL-B/D GNSS integrity path and QM correction parsing, cellular modem and NPU/DDR partitions through spatial/temporal isolation, memory protection and static resource budgets per ISO 26262-9:2018 and ISO 26262-6:2018 practice. | ASIL-D *(illustrative)* / P1 | `STP-AD-GNSS-003`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-SAF-004`; `UC-AD-GNSS-006` |
| `REQ-AD-GNSS-SAF-005` | SOTIF trigger conditions per ISO 21448:2022 shall cover multipath in urban canyons, foliage and snow attenuation, tunnel outage, reflected spoofing and correction-spoof scenarios; verification shall use scenario-based evaluation per ISO 34505:2025, with ODD restrictions per ISO 34503:2023. | ASIL-B/D *(illustrative)* / P1 | `ATP-AD-GNSS-001`, `STP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-AD-GNSS-004`, `UC-AD-GNSS-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-SEC-001` | RTCM correction messages shall be accepted only with valid cryptographic authentication or signature and replay protection from the correction service trust anchor; unauthenticated, expired or replayed frames shall be discarded before the RTK filter and logged as a security event. | CAL 3 *(assumption)* / P1 | `ITP-AD-GNSS-001`, `UTP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-SEC-003`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-SEC-002` | Secure boot with signed images, HSM-backed key storage and signed antenna/lever-arm calibration shall gate activation of the PVT and time-discipline partitions; an invalid signature shall select the golden A/B slot and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `STP-AD-GNSS-003`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-SEC-002`; `UC-AD-GNSS-006` |
| `REQ-AD-GNSS-SEC-003` | Incoming correction, map-constraint and V2X time/position hints shall pass an input-authenticity and freshness guard in the HSM; unaudited or out-of-window inputs shall never reach the tightly coupled filter or the 1PPS discipline gate. | CAL 3 *(assumption)* / P1 | `UTP-AD-GNSS-002`, `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-SEC-003`; `UC-AD-GNSS-003` |
| `REQ-AD-GNSS-SEC-004` | Diagnostic calibration writes, antenna-baseline changes and diagnostic elevation shall be gated by UDS `0x29` Authentication (HSM-backed certificate/challenge-response) per ISO 14229-1:2026 with role-based authorisation; `0x27` SecurityAccess shall remain only a rate-limited legacy seed/key gate for non-safety reads. All attempts shall be audit-logged per UN R155 [2025/5] and UN R156 01 series. | CAL 2 *(assumption)* / P1 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-SEC-004`; `UC-AD-GNSS-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-DIA-001` | `ECU-AD-GNSS` shall be reachable via DoIP ISO 13400 and UDS ISO 14229-1 services `0x19` (ReadDTCInformation), `0x22` (ReadDataByIdentifier), `0x2E` (WriteDataByIdentifier), `0x31` (RoutineControl), `0x34`–`0x37` (Download/Transfer/Exit) with `P2Server` 50 ms and `P2*` 5000 ms *(standard values from D3 baseline)*. | QM–ASIL-D / P1 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-DIA-001`; `UC-AD-GNSS-006` |
| `REQ-AD-GNSS-DIA-002` | RF, correction, RTK-fixed, spoof/jam and antenna-current faults shall set source-specific DTCs *(illustrative: `DTC-AD-GNSS-01`..`12`)* and the corresponding `GnssHealth` and `DEGRADED_PERCEPTION` bits in `ECU-AD-DC` health DID *(assumption)*. | ASIL-B/D *(illustrative)* / P1 | `STP-AD-GNSS-002`, `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-DIA-002`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-DIA-003` | Antenna lever-arm, RF calibration and correction trust-anchor routines (`0x31`) shall verify a signed payload, checksum and monotonic version before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-DIA-003`; `UC-AD-GNSS-006` |
| `REQ-AD-GNSS-DIA-004` | The controller shall expose last-PVT snapshot, integrity bitmask, correction age, time-discontinuity counter and spoof/jam event counter as read-only DIDs to `ECU-SY-EDR` and `ECU-AD-DSSAD` for post-incident analysis *(assumption)*. | ASIL-B *(illustrative)* / P2 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-DIA-004`; `UC-AD-GNSS-005` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-CFG-001` | `VAR-CEV-001` shall instantiate dual-band single-antenna GNSS, dead-reckoning and map assistance with no L3 RTK entitlement; `VAR-PSUV-001` shall enable dual-antenna multi-band RTK, tightly coupled INS and dual-domain time discipline; `VAR-CVAN-001` shall enable HDV lever-arm, height and roll compensation *(assumption)*. | QM / P1 | `ATP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-CFG-001..003`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-CFG-002` | All variants shall select one signed variant manifest at boot specifying constellation mask, band mask, correction bearer, dead-reckoning timer and accuracy bounds; an unknown or tampered manifest shall fail-silent `LOCALISATION_UNAVAILABLE`. | ASIL-D *(illustrative)* / P1 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-CFG-004`; `UC-AD-GNSS-006` |
| `REQ-AD-GNSS-CFG-003` | RXSWIN and correction trust-anchor configuration shall be version-bound to the signed A/B software slot under UN R156 01 series (in force 2026-06-04); downgrade or unsigned configuration change shall be blocked. | CAL 2 *(assumption)* / P1 | `STP-AD-GNSS-003` | `ECU-AD-GNSS`, `REQ-AD-SEC-002`; `UC-AD-GNSS-006` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-IF-001` | `ECU-AD-GNSS` shall publish `PvtState`, `GnssHealth`, `GnssPerformance` and `SensorCalibration` over an ISO 23150-20:2026 compatible logical supportive-sensor interface bound in AUTOSAR AP via `ara::adi::sensoritf` non-platform service with capability vector fixed at design time; ISO 23150 defines logical semantics only, leaving RF/coax and correction-bearer bindings as implementation choices. | ASIL-B/D *(illustrative)* / P1 | `ITP-AD-GNSS-001` | `ECU-AD-GNSS`, `REQ-AD-IF-001`, `REQ-AD-IF-005`; `UC-AD-GNSS-001` |
| `REQ-AD-GNSS-IF-002` | PVT attributes shall use SI units (m, m/s, s, rad, m/s^2) with explicit reference frame and timestamp from the IEEE 802.1AS domain; SOME/IP payloads shall use network byte order and DDS topics shall carry QoS deadline and liveliness. | ASIL-B *(illustrative)* / P1 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-IF-002`; `UC-AD-GNSS-002` |
| `REQ-AD-GNSS-IF-003` | Periodic Ethernet PVT streams shall carry AUTOSAR E2E Profile 5 CRC-16/counter protection plus DDS QoS deadline; the consumer shall implement reaction because E2E provides detection only and Profile 5 does not prevent message delay without a timeout. CAN FD fallback health signals to `ECU-AD-DC` / `SAFETY-ISLAND` shall use E2E Profile 5 at 10 ms cycle and 30 ms timeout *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `REQ-AD-IF-003`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-IF-004` | 1PPS/ToA and time-valid strobes shall be delivered over a dedicated hardwired line to `ECU-NW-TSYNC` with a separate SPI/CAN status channel carrying leap-second, UTC-traceability and time-integrity flags; MACsec shall protect backbone time-distribution frames. | ASIL-D *(illustrative)* / P1 | `STP-AD-GNSS-003`, `ITP-AD-GNSS-002` | `ECU-AD-GNSS`, `ECU-NW-TSYNC`, `REQ-AD-IF-005`; `UC-AD-GNSS-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-GNSS-ENV-001` | Roof antenna, coax and receiver front-end shall tolerate ISO 16750-2:2023 load transients, temperature cycling and moisture ingress and comply with UN R10 07-series EMC limits so high-power RF transmitters and switching supplies do not desensitise the L1/L2/L5 bands *(illustrative qualification envelope pending programme)*. | QM / ASIL-B *(illustrative)* / P1 | `STP-AD-GNSS-003` | `ECU-AD-GNSS`, `REQ-AD-ENV-001..003`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-ENV-002` | Multi-band front-end shall survive out-of-band and in-band jamming during EMC chamber testing with AGC/C/N0 alarm assertion and no silent PVT corruption; required jammer-to-noise margin is *(assumption)* pending RF chamber measurement. | ASIL-B *(illustrative)* / P1 | `STP-AD-GNSS-002` (RF chamber) | `ECU-AD-GNSS`; `UC-AD-GNSS-005` |
| `REQ-AD-GNSS-ENV-003` | Antenna supply current windows for open, short and LNA fault shall be calibrated over temperature, with independent eFuse branches and >=10 s hold-up on the safety supply branch *(assumption)*; thermal derate shall never disable the 1PPS integrity gate. | ASIL-B/D *(illustrative)* / P1 | `STP-AD-GNSS-001`, `STP-AD-GNSS-003` | `ECU-AD-GNSS`, `REQ-AD-GNSS-SAF-003`; `UC-AD-GNSS-003` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | ASPICE / ISO 26262 work product | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AD-GNSS-001` | Vehicle-level absolute localisation and UTC-traceable time intent across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`; authority split vs `ECU-AD-MAP` and `ECU-NW-TSYNC` | `ATP-AD-GNSS-001` | Vehicle acceptance: motorway L3 localisation, urban canyon/tunnel ODD exit, variant matrix | SYS.1 context / Stakeholder requirements, ODD definition | G0→G1 |
| `SYS.1` | `SYS1-AD-GNSS-001`, `HAZ-AD-GNSS-001` | Customer-visible `UC-AD-GNSS-001..006`; Safety Goal against silent position/heading/time error causing unintended motion; ISO 21448 trigger-condition scope | `ATP-AD-GNSS-002` | Proving-ground and scenario-catalogue acceptance including spoof/jam injection under controlled permit | SYS.1 Extract / HARA, Safety Goals | G1 |
| `SYS.2` | `SYS2-AD-GNSS-001`, `HAZ-AD-GNSS-002` | G2 roof rim, G3 `HPC-ADAS` partition, G4 `SAFETY-ISLAND` verdict, G5 ISO 23150-20 boundary; `TSR-AD-GNSS-001`, FTTI <=20 ms *(illustrative)*, dual-chain antenna topology | `STP-AD-GNSS-001` | HIL/RF-chamber: antenna open/short, dual-chain disagreement, outage and dead-reckoning bound, FFI | SYS.2 / SYS.3 / TSR, system architectural design | G2 |
| `HWE` | `HWE-AD-GNSS-001` | Multi-band RF front-end and dual-antenna LNA, HSM, lockstep monitor, 1PPS strobe, 1000BASE-T1, ISO 16750-2:2023 and UN R10 07-series qualification | `STP-AD-GNSS-003` | Bench: RF chamber jam margin, power transient, temperature, EMC, 1PPS phase-step measurement | HWE.1–HWE.3 / Hardware reqs and safety mechanisms | G2 |
| `SWE.1` | `SWE1-AD-GNSS-001` | SSR for RTK filter, correction authentication, spoof/jam integrity verdict, tight INS coupling, time-discontinuity veto, `GnssHealth` and Dem/UDS | `STP-AD-GNSS-002` | SIL + HIL fault injection: meaconing, gradual spoof drift, correction replay, innovation divergence | SWE.1 / SSR, software safety requirements | G3 |
| `SWE.2` | `SWE2-AD-GNSS-001` | 5-SWC AUTOSAR AP/CP split, `ara::adi::sensoritf` ISO 23150-20 binding, E2E Profile 5 + SecOC/MACsec, hardwired 1PPS gate, DoIP/Dcm/Dem, HSM interface | `ITP-AD-GNSS-001` | SIL/bus integration: capability vector, E2E/SecOC, correction-auth chain, ISO 23150-20 schema, `0x29` | SWE.2 / Software architectural design | G3 |
| `SWE.3` | `SWE3-AD-GNSS-001` | Runnable and state-machine contracts, bounded Kalman innovation gate, C/N0 and AGC debounce, RAIM/ARAIM style residual check, dual-inverted time-valid gate, timeout protection | `UTP-AD-GNSS-001` | Unit test: boundary C/N0, LTE/5G desense, spoof ramp, stale correction, time step, stubbed HSM and Dem | SWE.3 (detail design) / Software detailed design | G4 |
| `SWE.4` | `SWE4-AD-GNSS-001` | Static-allocation MISRA C:2025 / CERT C constructs for integrity guard and PVT gating, bounded loops, explicit initialisation, no dynamic allocation, no secret retention | `UTP-AD-GNSS-002` | Static analysis, MC/DC structural coverage *(illustrative target: 100 % DC/100 % MC/DC for ASIL-D integrity guards)*, stack/WCET | SWE.3 construction + SWE.4 verify / SW unit verification | G5 |

**Traceability witness:** `DOM-AD-GNSS-001` → `SYS1-AD-GNSS-001` → `SYS2-AD-GNSS-001` → `HWE-AD-GNSS-001` → `SWE1-AD-GNSS-001` → `SWE2-AD-GNSS-001` → `SWE3-AD-GNSS-001` → `SWE4-AD-GNSS-001`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above. **Status**: Approved *(pending OEM HARA/TARA/SOTIF closure, RF chamber calibration and correction-service authentication interoperability)*.

**Implements directives:** `SYS1-AD-GNSS-001` **Implements**: `DOM-AD-GNSS-001`, `HAZ-AD-GNSS-001`; `SYS2-AD-GNSS-001` **Implements**: `SYS1-AD-GNSS-001`, `HAZ-AD-GNSS-002`; `HWE-AD-GNSS-001` **Implements**: `SYS2-AD-GNSS-001`, `HAZ-AD-GNSS-002`; `SWE1-AD-GNSS-001` **Implements**: `SYS2-AD-GNSS-001`; `SWE2-AD-GNSS-001` **Implements**: `SWE1-AD-GNSS-001`; `SWE3-AD-GNSS-001` **Implements**: `SWE2-AD-GNSS-001`; `SWE4-AD-GNSS-001` **Implements**: `SWE3-AD-GNSS-001`. Paired test directives: `ATP-AD-GNSS-001` / `ATP-AD-GNSS-002` **Implements**: `DOM-AD-GNSS-001` / `SYS1-AD-GNSS-001`; `STP-AD-GNSS-001` / `STP-AD-GNSS-002` / `STP-AD-GNSS-003` **Implements**: `SYS2-AD-GNSS-001` / `HWE-AD-GNSS-001` / `SWE1-AD-GNSS-001`; `ITP-AD-GNSS-001` / `ITP-AD-GNSS-002` **Implements**: `SWE2-AD-GNSS-001`; `UTP-AD-GNSS-001` / `UTP-AD-GNSS-002` **Implements**: `SWE3-AD-GNSS-001` / `SWE4-AD-GNSS-001`. **Status**: Approved.

Diagram D5 — V-Model bidirectional trace (traces `DOM-AD-GNSS-001` through `UTP-AD-GNSS-002`):

```mermaid
flowchart LR
    D["DOM-AD-GNSS-001"] --> S1["SYS1-AD-GNSS-001"]
    S1 --> S2["SYS2-AD-GNSS-001"]
    S2 --> H["HWE-AD-GNSS-001"]
    H --> W1["SWE1-AD-GNSS-001"]
    W1 --> W2["SWE2-AD-GNSS-001"]
    W2 --> W3["SWE3-AD-GNSS-001"]
    W3 --> W4["SWE4-AD-GNSS-001"]
    HAZ["HAZ-AD-GNSS-001 and HAZ-AD-GNSS-002"] -.-> S1
    HAZ -.-> S2
    A1["ATP-AD-GNSS-001"] -.->|"Verifies"| D
    A2["ATP-AD-GNSS-002"] -.->|"Verifies"| S1
    ST1["STP-AD-GNSS-001"] -.->|"Verifies"| S2
    ST1 -.->|"Verifies"| H
    ST2["STP-AD-GNSS-002"] -.->|"Verifies"| W1
    ST3["STP-AD-GNSS-003"] -.->|"Verifies"| H
    I1["ITP-AD-GNSS-001"] -.->|"Verifies"| W2
    I2["ITP-AD-GNSS-002"] -.->|"Verifies"| W2
    U1["UTP-AD-GNSS-001"] -.->|"Verifies"| W3
    U2["UTP-AD-GNSS-002"] -.->|"Verifies"| W4
```

---

## 5. Software Architecture, Power/Signal Path and Mode Logic (SWE.2 / SWE.3)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `SWC-AD-GNSS-RF` | Dual RF chains, antenna current supervision, RTCM correction decode and authentication metadata | ASIL-B | `HPC-ADAS` ASIL-B partition + Classic safety MCU antenna monitor | 10 ms periodic + event-driven correction *(illustrative)* | Multi-band RF samples, antenna current, correction bearer | `GnssObservables`, `AntennaStatus`, `CorrectionState` |
| `SWC-AD-GNSS-INT` | Spoofing, meaconing, jamming and integrity verdict supervision | ASIL-D wrapper | `HPC-ADAS` ASIL-B partition with lockstep safety monitor | 20 ms periodic *(illustrative)* | `GnssObservables`, C/N0, AGC, baseline, innovation residuals, auth status | `IntegrityVerdict`, `SpoofJamFlags`, Dem events |
| `SWC-AD-GNSS-POS` | RTK resolver, tightly coupled GNSS/INS filter and bounded dead-reckoning | ASIL-B | `HPC-ADAS` ASIL-B partition | 20 ms periodic *(illustrative)* | `GnssObservables`, `IntegrityVerdict`, IMU, wheel speed, map lane | `PvtState`, accuracy bound, ambiguity-fix state, `GnssHealth` |
| `SWC-AD-GNSS-TIME` | 1PPS/ToA time discipline, step detection and dual-inverted time-valid gate | ASIL-D | `HPC-ADAS` ASIL-B partition + Classic safety MCU | 1 Hz strobe + 10 ms status *(illustrative)* | Validated UTC time, `IntegrityVerdict`, local oscillator | `TimeValid` strobe to `ECU-NW-TSYNC`, drift/freeze status |
| `SWC-AD-GNSS-DIA` | UDS/Dcm/Dem, signed calibration, variant manifest and A/B rollback | QM / ASIL-B safety wrapper | `HPC-ADAS` diagnostic partition + HSM interface | Event-driven + 100 ms monitor *(illustrative)* | Tester requests, HSM, NvM, OTA slot status | DTC/DID/RID responses, calibration commit, config lock |

Diagram D6 — Cross-SWC integrity decision flow (traces `REQ-AD-GNSS-FUN-001..005`, `REQ-AD-GNSS-SAF-002`, `REQ-AD-GNSS-SAF-003`):

```mermaid
flowchart TD
    A["Dual-band RF observables and RTCM corrections"] --> B{"Correction authentication and age OK?"}
    B -->|"no"| Z["Discard corrections and set CORRECTION_UNAUTH"]
    B -->|"yes"| C{"Antenna currents and dual-chain C/N0 plausible?"}
    Z --> C
    C -->|"no"| Y["Quarantine faulty chain set ANTENNA_FAULT"]
    C -->|"yes"| D["SWC-AD-GNSS-RF publishes observables"]
    D --> E["SWC-AD-GNSS-INT checks AGC baseline residuals and INS innovation"]
    E --> F{"Spoof jam or time step suspected?"}
    F -->|"yes"| G["RF quarantine set SPOOF_SUSPECTED or JAM_DETECTED"]
    F -->|"no"| H["SWC-AD-GNSS-POS RTK solve and tight INS coupling"]
    G --> H
    H --> I{"Accuracy bound and dead-reckoning timer within ODD limit?"}
    I -->|"yes"| J["Publish PvtState with integrity mask"]
    I -->|"no"| K["Set LOCALISATION_UNAVAILABLE and escalate to ECU-AD-ODD"]
    J --> L{"Time valid and UTC traceable?"}
    L -->|"yes"| M["SWC-AD-GNSS-TIME asserts 1PPS TimeValid"]
    L -->|"no"| N["Deassert TimeValid and hold local oscillator"]
    Y --> H
```

Diagram D7 — Spoofing / jamming detection and ODD escalation sequence (traces `REQ-AD-GNSS-FUN-004`, `REQ-AD-GNSS-SAF-002`, `STP-AD-GNSS-002`):

```mermaid
sequenceDiagram
    participant ANT as "Roof dual-antenna module"
    participant RF as "SWC-AD-GNSS-RF"
    participant INT as "SWC-AD-GNSS-INT"
    participant POS as "SWC-AD-GNSS-POS"
    participant ODD as "ECU-AD-ODD"
    participant SF as "ECU-AD-SF"
    participant DEM as "ECU-SY-DEM"
    ANT->>RF: "Multi-band observables and antenna currents"
    RF->>INT: "C/N0 AGC per-band residuals and auth status"
    INT->>POS: "IntegrityVerdict nominal"
    POS->>ODD: "PvtState with accuracy bound"
    Note over ANT,INT: "Fault injection: gradual meaconing with 0.3 m per cycle drift"
    ANT->>RF: "Overpowered replayed observables and AGC step"
    RF->>INT: "C/N0 step and dual-antenna baseline residual"
    INT->>SF: "Request lane-feature and map plausibility"
    SF-->>INT: "Lane geometry disagrees with PVT drift"
    INT->>POS: "IntegrityVerdict SPOOF_SUSPECTED and RF quarantine"
    POS->>ODD: "INS-only PvtState enlarged bound DEGRADED within 20 ms assumption"
    INT->>DEM: "Report spoof event DTC and security log"
    ODD->>ODD: "Evaluate ODD exit and transition demand"
```

Diagram D8 — `ECU-AD-GNSS` operating state machine (traces `REQ-AD-GNSS-SAF-002`, `REQ-AD-GNSS-DIA-001`, `UC-AD-GNSS-006`):

```mermaid
stateDiagram-v2
    state "BOOT_SECURE signed boot and HSM init" as BOOT
    state "ACQUIRE cold sky search and RTCM auth" as ACQ
    state "RTK_FIX dual-antenna carrier phase fix" as FIX
    state "RTK_FLOAT multi-band float or code differential" as FLOAT
    state "DEAD_RECKON INS wheel speed and map aiding" as DR
    state "RF_QUARANTINE spoof jam or antenna fault" as QUAR
    state "UNAVAILABLE no trusted PVT or time" as UNAV
    state "SERVICE UDS diagnostics and signed calibration" as SERV
    [*] --> BOOT
    BOOT --> UNAV : "signature or manifest invalid"
    BOOT --> ACQ : "secure boot pass"
    ACQ --> UNAV : "correction trust anchor invalid"
    ACQ --> FIX : "signed corrections and dual chain healthy"
    ACQ --> FLOAT : "single antenna or corrections stale"
    FIX --> FLOAT : "ambiguity fix lost"
    FIX --> DR : "RF anomaly or short outage"
    FLOAT --> DR : "correction loss or jam detected"
    FIX --> QUAR : "spoof or time step confirmed"
    FLOAT --> QUAR : "jamming or RF desense confirmed"
    QUAR --> DR : "RF quarantined INS within timer"
    QUAR --> UNAV : "INS innovation divergence or timer expiry"
    DR --> FLOAT : "RF healthy for 500 ms assumption"
    DR --> UNAV : "dead-reckoning timer expired"
    FLOAT --> UNAV : "antenna fault and INS unavailable"
    UNAV --> SERV : "authenticated diagnostic session"
    SERV --> BOOT : "signed A/B slot or calibration committed"
```

Diagram D9 — gPTP time-source validation and dual-domain failover sequence (traces `REQ-AD-GNSS-FUN-005`, `REQ-AD-GNSS-PRF-003`, `REQ-AD-GNSS-IF-004`, D7 G3):

```mermaid
sequenceDiagram
    participant RF as "SWC-AD-GNSS-RF"
    participant INT as "SWC-AD-GNSS-INT"
    participant TIME as "SWC-AD-GNSS-TIME"
    participant GM as "ECU-NW-TSYNC primary domain"
    participant HB as "HPC-ADAS secondary domain hot standby"
    participant ISL as "SAFETY-ISLAND time checker"
    RF->>INT: "UTC time flags and leap second validity"
    INT->>TIME: "IntegrityVerdict time trusted"
    TIME->>GM: "1PPS and ToA with TimeValid strobe"
    GM->>ISL: "802.1AS-2025 domain time and skew TLV"
    Note over RF,GM: "Fault injection: 2 ms UTC step from spoofed time message"
    RF->>INT: "Clock offset discontinuity and C/N0 anomaly"
    INT->>TIME: "Reject time update and deassert TimeValid"
    TIME--xGM: "No discipline pulse"
    GM->>HB: "Time-integrity skew rejection and hot standby takeover"
    HB->>ISL: "Secondary domain time with drift tracking"
    ISL->>ISL: "Reject high-skew update and check local oscillator holdover"
```

---

## 6. Per-SWC Design (5 SWCs)

### 6.1 `SWC-AD-GNSS-RF` — Multi-Band RF Front-End, Antenna Supervision and Correction Decode

**Role:** supervise dual independent RF chains and roof antenna currents, deliver raw multi-band GNSS observables with capture timestamps, and decode RTCM correction frames with authentication and age metadata. Traces `REQ-AD-GNSS-FUN-001`, `REQ-AD-GNSS-SAF-003`, `REQ-AD-GNSS-SEC-001`, `REQ-AD-GNSS-IF-001`, `UTP-AD-GNSS-001`.

**AUTOSAR partitioning:** Adaptive Application on `HPC-ADAS` ASIL-B partition for observable formatting; antenna-current window comparator runs on Classic safety MCU via RTE/VFB and hardwired eFuse feedback *(assumption)*. Correction bearer parsing is QM isolation with memory protection from the ASIL-B path.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RfSamplesA`, `RfSamplesB` | in | Roof dual-antenna module via ZCU | continuous *(assumption)* | multi-band IF samples; independent LNA current and coax fault flags |
| `CorrectionStream` | in | RTCM 10403.4 bearer via `ECU-NW-FW` / `ECU-AD-V2X` | 1 Hz–5 Hz *(assumption)* | signed correction frames, message age, source ID; HSM signature check |
| `GnssObservables` | out | `SWC-AD-GNSS-INT`, `SWC-AD-GNSS-POS` | 20 ms *(illustrative)* | pseudorange, carrier phase, Doppler, C/N0, lock time, capture stamp; E2E Profile 5 |
| `AntennaStatus` | out | `SWC-AD-GNSS-INT`, `ECU-AD-DC` | 10 ms *(illustrative)* | per-chain current window, open/short, LNA overcurrent; E2E Profile 5 |
| `CorrectionState` | out | `SWC-AD-GNSS-POS`, `SWC-AD-GNSS-DIA` | 20 ms *(illustrative)* | auth verdict, age, ambiguity-fix hints, DID `F7A3` *(illustrative)* |

Diagram D10 — `SWC-AD-GNSS-RF` architecture:

```mermaid
flowchart LR
    A["Antenna A LNA and coax"] --> RFA["RF chain A multi-band ADC"]
    B["Antenna B LNA and coax"] --> RFB["RF chain B multi-band ADC"]
    C["RTCM correction bearer"] --> DEC["QM correction parser"]
    HSM["HSM signature and replay check"] --> DEC
    RFA --> OBS["Observable formatter and timestamp stamping"]
    RFB --> OBS
    DEC --> OBS
    MON["Classic MCU antenna current windows"] --> OBS
    OBS --> INT["To SWC-AD-GNSS-INT"]
    OBS --> POS["To SWC-AD-GNSS-POS"]
```

Diagram D11 — `SWC-AD-GNSS-RF` correction and antenna decision with fail-safe branch:

```mermaid
flowchart TD
    A["Correction frame and antenna currents"] --> B{"HSM signature and sequence valid?"}
    B -->|"no"| F["Drop frame set CORRECTION_UNAUTH report DTC"]
    B -->|"yes"| C{"Correction age within assumption?"}
    C -->|"no"| F2["Mark corrections stale downgrade RTK to float"]
    C -->|"yes"| D{"Both antenna current windows OK?"}
    D -->|"no"| G["Disable faulty chain set ANTENNA_FAULT"]
    D -->|"yes"| E["Publish dual-chain GnssObservables"]
    F --> G
    F2 --> E
    G --> E
```

Diagram D12 — `SWC-AD-GNSS-RF` correction authentication sequence:

```mermaid
sequenceDiagram
    participant BR as "Correction bearer"
    participant DEC as "QM correction parser"
    participant HSM as "HSM"
    participant RF as "RF output gate"
    participant DEM as "ECU-SY-DEM"
    BR->>DEC: "RTCM correction frame and sequence number"
    DEC->>HSM: "Verify signature freshness and trust anchor"
    alt "signature valid and not replayed"
        HSM-->>DEC: "Auth OK"
        DEC->>RF: "CorrectionState AUTH_OK with age"
        RF->>RF: "Forward to RTK filter"
    else "signature invalid or replay"
        HSM-->>DEC: "Auth FAIL"
        DEC->>RF: "CorrectionState CORRECTION_UNAUTH"
        RF->>DEM: "Report correction security event"
        RF->>RF: "Discard frame and hold last valid age counter"
    end
```

### 6.2 `SWC-AD-GNSS-INT` — Spoofing, Jamming and Integrity Supervisor

**Role:** evaluate RF-domain and navigation-domain evidence to produce one authoritative `IntegrityVerdict` and `SpoofJamFlags` mask. This is the ASIL-D *(illustrative)* safety wrapper of `ECU-AD-GNSS` and the gate for both PVT publication and time discipline. Traces `REQ-AD-GNSS-FUN-004`, `REQ-AD-GNSS-SAF-001`, `REQ-AD-GNSS-SAF-002`, `REQ-AD-GNSS-SAF-005`, `REQ-AD-GNSS-SEC-003`, `UTP-AD-GNSS-001`, `UTP-AD-GNSS-002`.

**AUTOSAR partitioning:** Adaptive Application with lockstep-monitored runnables on `HPC-ADAS`; verdict mirrors over E2E-protected CAN FD to `SAFETY-ISLAND` independent localisation-sufficiency checker.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `GnssObservables`, `AntennaStatus`, `CorrectionState` | in | `SWC-AD-GNSS-RF` | 20 ms *(illustrative)* | C/N0 in dB-Hz *(illustrative)*, AGC, per-band residuals, baseline vector |
| `InsInnovation` | in | `SWC-AD-GNSS-POS` | 20 ms *(illustrative)* | position/velocity innovation and covariance norm |
| `LanePlausibility` | in | `ECU-AD-SF`, `ECU-AD-MAP` | 50 ms *(illustrative)* | lateral lane offset and heading delta consistency |
| `IntegrityVerdict` | out | `SWC-AD-GNSS-POS`, `SWC-AD-GNSS-TIME`, `ECU-AD-ODD` | 20 ms *(illustrative)* | enumerated `NOMINAL` / `DEGRADED` / `SPOOF_SUSPECTED` / `JAM_DETECTED` / `UNAVAILABLE`; dual-inverted safety enable |
| `SpoofJamFlags` | out | `ECU-AD-DC`, `ECU-SY-DEM` | event + 100 ms *(illustrative)* | bitmask with C/N0 step, AGC jump, clock step, baseline violation, auth fail; DID `F7A4` *(illustrative)* |

Diagram D13 — `SWC-AD-GNSS-INT` architecture:

```mermaid
flowchart LR
    O["GnssObservables C/N0 AGC residuals"] --> RG["RF-domain anomaly detector"]
    C["CorrectionState auth and age"] --> RG
    I["InsInnovation and covariance"] --> NG["Navigation-domain innovation check"]
    L["Lane and map plausibility"] --> NG
    RG --> V["Bounded verdict arbiter"]
    NG --> V
    V --> OUT["IntegrityVerdict dual-inverted gate"]
    V --> DEM["Dem and security event reporter"]
    ISL["SAFETY-ISLAND localisation checker"] <-- "E2E Profile 5 CAN FD mirror" --> OUT
```

Diagram D14 — `SWC-AD-GNSS-INT` verdict decision with explicit fail-safe branch:

```mermaid
flowchart TD
    A["RF and navigation anomaly scores"] --> B{"RF C/N0 AGC or baseline anomaly over debounce?"}
    B -->|"yes"| S["Set SPOOF_SUSPECTED or JAM_DETECTED"]
    B -->|"no"| C{"INS innovation and lane plausibility within bound?"}
    C -->|"no"| S
    C -->|"yes"| D{"Correction auth and time continuity OK?"}
    D -->|"no"| E["Set DEGRADED and inhibit time discipline"]
    D -->|"yes"| F["IntegrityVerdict NOMINAL"]
    S --> G["Fail-safe: quarantine RF measurements and deassert TimeValid"]
    E --> G
    G --> H["Publish enlarged accuracy bound and LOCALISATION_DEGRADED"]
    F --> I["Publish nominal PVT and time-valid gate"]
```

**MISRA C:2025 / CERT C oriented integrity guard (`SWE.4`, `UTP-AD-GNSS-002`):** bounded loops, explicit initialisation, no dynamic allocation, no division by zero, conservative fail-safe default and dual-inverted time-valid gate *(illustrative implementation skeleton)*:

```c
#include <stdint.h>
#include <stdbool.h>

#define GNSS_INT_DEBOUNCE_MAX 3U

typedef enum {
    GNSS_VERDICT_UNAVAILABLE = 0U,
    GNSS_VERDICT_DEGRADED = 1U,
    GNSS_VERDICT_SPOOF = 2U,
    GNSS_VERDICT_JAM = 3U,
    GNSS_VERDICT_NOMINAL = 4U
} GnssVerdictType;

typedef struct {
    uint16_t cn0_step_db;
    uint16_t agc_delta;
    uint32_t baseline_residual_mm;
    uint32_t ins_innovation_mm;
    uint8_t auth_fail_count;
    uint8_t time_step_flag;
} GnssEvidenceType;

/* SWE4-AD-GNSS-001: conservative default, bounded debounce, no float division. */
GnssVerdictType Gnss_EvaluateIntegrity(const GnssEvidenceType *ev,
                                       uint8_t debounce_counter)
{
    GnssVerdictType verdict = GNSS_VERDICT_UNAVAILABLE;

    if (ev == NULL) {
        verdict = GNSS_VERDICT_UNAVAILABLE;
    } else if (debounce_counter >= GNSS_INT_DEBOUNCE_MAX) {
        verdict = GNSS_VERDICT_JAM;
    } else if ((ev->auth_fail_count != 0U) || (ev->time_step_flag != 0U)) {
        verdict = GNSS_VERDICT_SPOOF;
    } else if ((ev->cn0_step_db > 6U) || (ev->agc_delta > 10U) ||
               (ev->baseline_residual_mm > 150U) ||
               (ev->ins_innovation_mm > 500U)) { /* thresholds illustrative */
        verdict = GNSS_VERDICT_DEGRADED;
    } else {
        verdict = GNSS_VERDICT_NOMINAL;
    }
    return verdict;
}
```

Diagram D15 — `SWC-AD-GNSS-INT` integrity verdict sequence:

```mermaid
sequenceDiagram
    participant RF as "SWC-AD-GNSS-RF"
    participant POS as "SWC-AD-GNSS-POS"
    participant INT as "SWC-AD-GNSS-INT"
    participant TIM as "SWC-AD-GNSS-TIME"
    participant ODD as "ECU-AD-ODD"
    RF->>INT: "C/N0 AGC baseline and correction state"
    POS->>INT: "INS innovation and covariance"
    INT->>INT: "Debounce three consecutive anomalies"
    alt "two independent indicators agree"
        INT->>POS: "IntegrityVerdict SPOOF_SUSPECTED"
        INT->>TIM: "Deassert TimeValid"
        POS->>ODD: "LOCALISATION_DEGRADED within 20 ms assumption"
    else "no corroborated anomaly"
        INT->>POS: "IntegrityVerdict NOMINAL"
        INT->>TIM: "TimeValid allowed"
    end
```

### 6.3 `SWC-AD-GNSS-POS` — RTK Resolver and Tightly Coupled GNSS/INS Positioning

**Role:** resolve RTK carrier-phase ambiguities, run the tightly coupled GNSS/INS/wheel-speed/map filter, bound dead-reckoning validity and publish ISO 23150-20 `PvtState` and `GnssHealth`. Traces `REQ-AD-GNSS-FUN-002`, `REQ-AD-GNSS-FUN-003`, `REQ-AD-GNSS-PRF-001`, `REQ-AD-GNSS-PRF-004`, `REQ-AD-GNSS-IF-001`, `UTP-AD-GNSS-001`.

**AUTOSAR partitioning:** Adaptive Application ASIL-B on `HPC-ADAS`, static memory pools and fixed-size state vector; safety verdict gating from `SWC-AD-GNSS-INT` is ASIL-D wrapper.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `GnssObservables`, `CorrectionState` | in | `SWC-AD-GNSS-RF` | 20 ms *(illustrative)* | pseudorange, phase, Doppler, correction age |
| `IntegrityVerdict` | in | `SWC-AD-GNSS-INT` | 20 ms *(illustrative)* | RF measurement accept / quarantine mask |
| `InsAiding`, `WheelSpeed`, `SteerAngle` | in | `ECU-AD-SF`, `ECU-CH-ESC`, `ECU-CH-EPS` | 10–20 ms *(illustrative)* | accelerations, angular rates, wheel pulses; E2E Profile 5 |
| `MapLaneConstraint` | in | `ECU-AD-MAP` | 100 ms *(illustrative)* | lane centre offset bound, map tile age |
| `PvtState` | out | `ECU-AD-SF`, `ECU-AD-MAP`, `ECU-AD-ODD`, `SAFETY-ISLAND` | 20 ms *(illustrative)* | ECEF/vehicle frame position, velocity, heading, accuracy bound, fix state, integrity mask; DDS QoS deadline + E2E Profile 5 |
| `GnssHealth` | out | `ECU-AD-DC` | 100 ms *(illustrative)* | ISO 23150-20 `SensorHealthInformationInterface` compatible health/calibration/disturbance flags |

Diagram D16 — `SWC-AD-GNSS-POS` architecture:

```mermaid
flowchart LR
    O["GnssObservables and corrections"] --> RTK["RTK ambiguity resolver"]
    V["IntegrityVerdict gate"] --> RTK
    I["IMU wheel speed steering"] --> KF["Tightly coupled filter"]
    RTK --> KF
    M["Map lane constraint"] --> KF
    KF --> B["Dead-reckoning timer and bound"]
    B --> P["PvtState publisher"]
    B --> H["GnssHealth publisher"]
```

Diagram D17 — `SWC-AD-GNSS-POS` decision with fail-safe branch:

```mermaid
flowchart TD
    A["RTK filter cycle"] --> B{"IntegrityVerdict NOMINAL?"}
    B -->|"yes"| C{"Carrier-phase fix and age within assumption?"}
    C -->|"yes"| D["Publish RTK-fixed PvtState with tight bound"]
    C -->|"no"| E["Publish RTK-float or code differential PvtState"]
    B -->|"no"| F["Freeze GNSS measurement update and run INS prediction"]
    F --> G{"Dead-reckoning timer not expired?"}
    G -->|"yes"| H["Publish INS-only PvtState enlarged bound DEGRADED"]
    G -->|"no"| I["Fail-safe: PVT_UNAVAILABLE and ODD exit request"]
    E --> J["Emit GnssHealth and accuracy bound"]
    D --> J
    H --> J
```

Diagram D18 — `SWC-AD-GNSS-POS` RTK-to-dead-reckoning sequence:

```mermaid
sequenceDiagram
    participant RF as "SWC-AD-GNSS-RF"
    participant INT as "SWC-AD-GNSS-INT"
    participant POS as "SWC-AD-GNSS-POS"
    participant IMU as "ECU-AD-SF IMU and odometry"
    participant ODD as "ECU-AD-ODD"
    RF->>POS: "Observables and signed corrections"
    INT->>POS: "IntegrityVerdict NOMINAL"
    POS->>IMU: "Request synchronised inertial and wheel data"
    POS->>ODD: "PvtState RTK fixed with bound"
    Note over RF,POS: "Fault injection: enter tunnel and lose RF lock"
    INT->>POS: "IntegrityVerdict RF_QUARANTINE"
    POS->>IMU: "Tightly coupled INS prediction"
    POS->>ODD: "PvtState DEAD_RECKON and enlarged bound"
    POS->>ODD: "PVT_UNAVAILABLE when timer expires assumption"
```

### 6.4 `SWC-AD-GNSS-TIME` — 1PPS / ToA Discipline and Holdover Guard

**Role:** convert validated UTC time into a disciplined 1PPS/ToA stroke (strobe) for `ECU-NW-TSYNC`, detect discontinuities and enforce a dual-inverted `TimeValid` gate so a spoofed clock cannot poison the gPTP grandmaster. Traces `REQ-AD-GNSS-FUN-005`, `REQ-AD-GNSS-PRF-003`, `REQ-AD-GNSS-IF-004`, `REQ-AD-GNSS-SAF-004`, D7 G3.

**AUTOSAR partitioning:** Classic safety MCU strobe driver with hardwired enable (ASIL-D *(illustrative)*) plus Adaptive status publisher on `HPC-ADAS`; local oscillator holdover supervised by `ECU-NW-TSYNC` dual-domain hot standby per IEEE 802.1AS-2025 / 802.1ASdm-2024.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ValidatedUtc` | in | `SWC-AD-GNSS-POS`, `SWC-AD-GNSS-INT` | 20 ms *(illustrative)* | UTC seconds/ns, leap-second valid, integrity mask |
| `TimeValid` | out | `ECU-NW-TSYNC` | 1 Hz strobe + 10 ms status | dual-inverted hardware gate; deasserted on any spoof/time-step verdict |
| `TimeDriftStatus` | out | `ECU-NW-TSYNC`, `ECU-AD-DC`, `SWC-AD-GNSS-DIA` | 100 ms *(illustrative)* | oscillator offset, holdover duration, discontinuity counter; E2E Profile 5 |

Diagram D19 — `SWC-AD-GNSS-TIME` architecture and hardwired gate:

```mermaid
flowchart LR
    U["ValidatedUtc from POS"] --> STEP["Clock step and rate detector"]
    V["IntegrityVerdict from INT"] --> AND["Dual-inverted TimeValid gate"]
    STEP --> AND
    OSC["Local OCXO TCXO oscillator assumption"] --> STEP
    AND --> PPS["1PPS and ToA strobe to ECU-NW-TSYNC"]
    AND --> ST["TimeDriftStatus over SOME/IP and CAN FD"]
    GM["ECU-NW-TSYNC hot standby domain"] --> ST
```

Diagram D20 — `SWC-AD-GNSS-TIME` decision with explicit fail-safe branch:

```mermaid
flowchart TD
    A["UTC update and integrity verdict"] --> B{"IntegrityVerdict allows time?"}
    B -->|"no"| F["Fail-safe: deassert TimeValid and freeze discipline"]
    B -->|"yes"| C{"Step within 1 ms assumption and rate within bound?"}
    C -->|"no"| F
    C -->|"yes"| D{"UTC traceability and leap second valid?"}
    D -->|"no"| F
    D -->|"yes"| E["Assert TimeValid and emit 1PPS ToA"]
    F --> G["Increment discontinuity counter and report DID F7A5"]
```

### 6.5 `SWC-AD-GNSS-DIA` — Diagnostics, UDS Privilege Boundary and Calibration

**Role:** implement UDS/Dcm/Dem services, signed antenna lever-arm and RF calibration, variant manifest binding, security-event logging and signed A/B rollback with UN R156 RXSWIN anti-downgrade. Traces `REQ-AD-GNSS-DIA-001..004`, `REQ-AD-GNSS-SEC-004`, `REQ-AD-GNSS-CFG-002`, `REQ-AD-GNSS-CFG-003`, `UC-AD-GNSS-006`.

**AUTOSAR partitioning:** Adaptive `ara::diag` Diagnostic Manager with Classic Dem mirror; HSM-backed authentication and NvM calibration storage.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| UDS request/response | in/out | `ECU-SY-DCM` / tester over DoIP ISO 13400 | event | `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37`, `0x27`, `0x29`; `P2Server` 50 ms, `P2*` 5000 ms *(standard)* |
| `DemEvent` | in | All GNSS SWCs | event | DTC, status mask, snapshot, security-event classification |
| `SignedCalibration` | in/out | HSM and NvM | event | lever-arm vector, RF bias table, trust anchor; signature, checksum, monotonic version |
| `VariantManifest` | out | All GNSS SWCs | boot + event | signed constellation/band/dead-reckoning parameter set; config lock |

Diagram D21 — `SWC-AD-GNSS-DIA` architecture:

```mermaid
flowchart LR
    T["Tester via DoIP"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication and 0x27 SecurityAccess gate"]
    AUTH --> HSM["HSM certificate and key store"]
    DCM --> CAL["Signed calibration and variant manager"]
    HSM --> CAL
    CAL --> NVM["NvM A/B slots and RXSWIN"]
    DCM --> DEM["Dem DTC and event memory"]
    DEM --> EDR["ECU-SY-EDR and ECU-AD-DSSAD"]
```

Diagram D22 — `SWC-AD-GNSS-DIA` calibration and rollback sequence (traces `UC-AD-GNSS-006`, `REQ-AD-GNSS-SEC-004`, `REQ-AD-GNSS-DIA-003`):

```mermaid
sequenceDiagram
    participant TST as "Tester via DoIP"
    participant DIA as "SWC-AD-GNSS-DIA"
    participant HSM as "HSM and secure boot"
    participant NVM as "Calibration and A/B slots"
    participant DEM as "ECU-SY-DEM"
    TST->>DIA: "0x29 Authentication certificate and challenge response"
    DIA->>HSM: "Verify certificate chain and role"
    alt "authentication valid"
        HSM-->>DIA: "Elevated role granted"
        TST->>DIA: "0x31 signed lever-arm calibration"
        DIA->>HSM: "Verify signature checksum monotonic version"
        HSM-->>DIA: "Verification pass"
        DIA->>NVM: "Commit calibration and log security event"
        DIA-->>TST: "0x31 positive response"
    else "authentication invalid or 0x27 used for safety write"
        HSM-->>DIA: "Deny"
        DIA->>DEM: "Log UDS authentication failure"
        DIA-->>TST: "NRC 0x33 security access denied"
    end
    TST->>DIA: "0x34 to 0x37 signed A/B image"
    DIA->>HSM: "Verify active slot and RXSWIN"
    alt "hash valid and no downgrade"
        HSM-->>DIA: "Activate new slot"
    else "hash invalid or downgrade"
        HSM-->>DIA: "Roll back to golden slot and UNAVAILABLE"
        DIA->>DEM: "Report image integrity DTC"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values and thresholds below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`, except where quoted from a cited standard.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-AD-GNSS-01` | Antenna A or B open, short or LNA overcurrent window violation | `SWC-AD-GNSS-RF` | Disable faulty chain, inhibit heading, set `ANTENNA_FAULT` | `0x19`, `0x22` DID `F7A1` | ASIL-B *(illustrative)* / P1 |
| `DTC-AD-GNSS-02` | In-band or out-of-band jamming with C/N0 collapse and AGC saturation | `SWC-AD-GNSS-INT` | RF quarantine, INS dead-reckoning, set `JAM_DETECTED` | `0x19`, `0x22` DID `F7A4` | ASIL-B/D *(illustrative)* / P1 |
| `DTC-AD-GNSS-03` | Spoofing or meaconing confirmed by RF plus INS/map cross-plausibility | `SWC-AD-GNSS-INT` | Discard RF, deassert `TimeValid`, `LOCALISATION_DEGRADED`, security log | `0x19`, `0x22` DID `F7A4` | ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-04` | RTCM correction signature invalid, replayed or trust anchor expired | `SWC-AD-GNSS-RF` / `SWC-AD-GNSS-INT` | Discard corrections, downgrade RTK, security event | `0x19`, `0x22` DID `F7A3` | SEC / P1 |
| `DTC-AD-GNSS-05` | Correction age stale beyond assumption or RTK ambiguity fix lost | `SWC-AD-GNSS-RF` / `SWC-AD-GNSS-POS` | RTK-fixed to float or code differential downgrade | `0x19`, `0x22` DID `F7A3` | ASIL-B *(illustrative)* / P2 |
| `DTC-AD-GNSS-06` | GNSS/INS innovation divergence or dead-reckoning timer expiry | `SWC-AD-GNSS-POS` | `PVT_UNAVAILABLE`, ODD exit and transition demand via `ECU-AD-ODD` | `0x19`, `0x22` DID `F7A2` | ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-07` | UTC clock step or rate jump exceeding assumption | `SWC-AD-GNSS-TIME` | Deassert `TimeValid`, reject grandmaster discipline, drift counter | `0x19`, `0x22` DID `F7A5` | ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-08` | E2E Profile 5 CRC/counter loss or DDS QoS deadline miss on `PvtState` | `SWC-AD-GNSS-POS` | Consumer quarantine, 3-cycle debounce then `LOCALISATION_DEGRADED` | `0x19`, `0x22` DID `F7A2` | ASIL-D *(illustrative)* / P1 |
| `DTC-AD-GNSS-09` | Calibration hash, lever-arm table or signed variant manifest invalid | `SWC-AD-GNSS-DIA` | Retain previous valid calibration, `PVT_UNAVAILABLE`, config DTC | `0x19`, `0x2E`, `0x22` | SEC / ASIL-D *(illustrative)* / P0 |
| `DTC-AD-GNSS-10` | Diagnostic authentication failure or `0x27` attempt to write safety calibration | `SWC-AD-GNSS-DIA` | NRC `0x33`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC / P0 |
| `DTC-AD-GNSS-11` | A/B slot image hash mismatch or UN R156 RXSWIN downgrade attempt | `SWC-AD-GNSS-DIA` | Golden slot rollback, secure boot fail-silent | `0x34`–`0x37`, `0x19` | SEC / P0 |
| `DTC-AD-GNSS-12` | HPC-ADAS thermal or supply derate affecting RF chain integrity | `SWC-AD-GNSS-RF` / `SWC-AD-GNSS-INT` | Shed QM correction parsing, protect safety PVT and `TimeValid` path | `0x19`, `0x22` DID `F7A1` | ASIL-B *(illustrative)* / P2 |

**Diagnostic privilege rule (ISO 14229-1:2026):** `0x27` SecurityAccess is a legacy, rate-limited seed/key gate for non-safety diagnostic reads and must never be the sole authority for `0x2E` calibration writes, lever-arm or trust-anchor changes, or variant manifest updates. Those operations require `0x29` Authentication (HSM-backed certificate/challenge-response) in an extended diagnostic session with role-based authorisation and security-event logging per UN R155 [2025/5] and UN R156 01 series.

**Open calibration items:** (1) OEM HARA/TARA and SOTIF scenario closure to confirm ASIL-B/D *(illustrative)* allocations, FTTI and decomposition tuple per ISO 26262-9:2018; (2) RF chamber jamming margin, AGC/C/N0 thresholds, antenna-current windows and out-of-band rejection *(assumption pending RF hardware)*; (3) correction service authentication scheme, trust-anchor provisioning and RTCM 10403.4 message-set selection *(assumption)*; (4) dual-antenna baseline length, lever-arm calibration and dead-reckoning timers per variant *(assumption)*; (5) E2E DataIDs, SecOC freshness values, DDS QoS profile and SOME/IP service IDs *(illustrative)*; (6) numeric DTC/DID/RID allocation and 1PPS strobe electrical interface *(assumption)*; (7) `ECU-NW-TSYNC` dual-domain hot-standby integration timing and measured gPTP recovery on target silicon (D7 G3).

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET and RF chamber measurement; the PVT path is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with localisation-integrity verdict <=20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| RF capture, antenna supervision and correction decode | `SWC-AD-GNSS-RF` | 0–5 ms *(assumption)* | Drop stale correction frame, set `CORRECTION_UNAUTH` or stale bit |
| Spoof/jam and integrity arbitration | `SWC-AD-GNSS-INT` | 2–4 ms *(assumption)* | Conservative `DEGRADED` verdict, RF quarantine |
| RTK resolve and tight INS coupling | `SWC-AD-GNSS-POS` | 5–8 ms *(assumption)* | Fall back to INS prediction, enlarge accuracy bound |
| ISO 23150-20 / `ara::adi::sensoritf` protect and publish | `SWC-AD-GNSS-POS` | 1–2 ms *(assumption)* | E2E/DDS deadline miss debounce, fail-silent after 3 cycles *(assumption)* |
| 1PPS/ToA gate and `ECU-NW-TSYNC` distribution | `SWC-AD-GNSS-TIME` | <1 ms *(assumption)* | Deassert `TimeValid`, local oscillator holdover and hot-standby domain |
| Independent `SAFETY-ISLAND` localisation check | `ECU-AD-CA` / `ECU-AD-CTRL` | <20 ms *(illustrative)* | ODD exit / transition demand / MRM via `ECU-AD-ODD` and `ECU-AD-ADS` |
| **Total GNSS integrity to ODD verdict** | `ECU-AD-GNSS` + `SAFETY-ISLAND` | **<=40 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for D2/D1 actuation |

---

## Reality Cross-Check

1. **ISO 23150-1:2026 / -20:2026 scope.** [ISO 23150-1:2026](https://www.iso.org/standard/87975.html) defines general principles and [ISO 23150-20:2026](https://www.iso.org/standard/87976.html) covers supportive and sensor input interfaces (sensor performance, health, calibration and common sensor input), replacing the withdrawn 2021/2023 editions *(catalogued 2026-12-26 in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md))*. ISO 23150 is a **logical/semantic** interface: RF, coax, antenna supply and RTCM bearer physics are out of scope, so the dual-chain and correction-bearer bindings here are `DERIVED` engineering choices *(assumption)*. AUTOSAR AP R24-11 maps these signals into `ara::adi::sensoritf` non-platform services whose capability vector and optional signals are fixed at **design time** ([AUTOSAR AP SWS Sensor Interfaces](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf), retrieved `accessed 2026-12-26`); `SWS_ADI_00005` requires consumers to process sensor data by the **package timestamp, not arrival time**, and ADI does not support sensor control or calibration, so antenna/correction calibration must route through UDS `0x31` / OEM service.
2. **RTCM correction standard version.** [RTCM publications](https://www.rtcm.org/publications) and [RTCM standards](https://www.rtcm.org/rtcm-standards) (retrieved `accessed 2026-12-26`) list **RTCM Standard 10403.4 (2023-12-01)** with downloadable tables for proprietary message types and SSR provider IDs; the discovery audit cites 10403.3. This dossier treats 10403.4 as the current public DGNSS corrections baseline while leaving message-set selection, corrections authentication and service-provider interoperability as an **Open** calibration item.
3. **IEC 61108-1:2003 scope caveat.** [IEC 61108-1:2003](https://webstore.iec.ch/en/publication/4515) (retrieved `accessed 2026-12-26`) specifies minimum performance, test methods and required test results for **shipborne GPS receiver equipment** based on IMO resolutions, not an automotive GNSS ECU standard. It is therefore cited as a foundational receiver-performance reference only; automotive qualification remains ISO 16750-2:2023, UN R10 07-series EMC, OEM RF chamber and ISO 21448:2022 scenario validation.
4. **gPTP grandmaster reality (D7 G3).** [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) G3 rejects the 01c single-GNSS GM + BMCA-only failover model: IEEE 802.1ASdm-2024 / 802.1AS-2025 add dual-domain hot standby, interworking function, drift-tracking TLV and time-integrity skew rejection, with a field report of **180 ms measured gPTP recovery against a 50 ms assumed budget**. Consequently `ECU-AD-GNSS` does **not** own grandmaster election or holdover; it owns only the validated 1PPS/ToA discipline gate, while `ECU-NW-TSYNC` owns dual-domain hot standby and measured recovery budgets.
5. **Safety and SOTIF boundary.** [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) Clause 5.4.9 / Table 1 constrains ASIL decomposition and dependent-failure analysis; an ASIL-D label on `HPC-ADAS` is not granted by the partition alone, so the `SAFETY-ISLAND` localisation-sufficiency evaluator is mandatory for L3. [ISO 21448:2022](https://www.iso.org/standard/77490.html) governs functional insufficiencies without an E/E fault (multipath, attenuation, sensor limits) and explicitly excludes cybersecurity threats and hazards directly caused by sensor technology; spoofing is handled under ISO/SAE 21434 and UN R155 [2025/5], while ODD definition and scenario evaluation use ISO 34503:2023 and ISO 34505:2025.
6. **Production reality and authority split.** `ECU-AD-GNSS` is an architecture-level **virtual ECU partition on `HPC-ADAS`**, not a separate metal box, and its roof antenna/front-end stays at the rim per G2. Multi-band RTK and tight INS coupling are production-proven in ADAS/ADS stacks but the specific RF chain count, correction authentication scheme and dead-reckoning timer remain `Production-emerging` *(assumption)*. [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf) ADS/MRM obligations and [UN R152 Supp. 6](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf) AEBS/ADS mutual exclusion require that localisation loss escalate to ODD exit and MRM, never to an unverified actuator command.
7. **Diagnostic and update governance.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) separates `0x27` SecurityAccess from `0x29` Authentication; safety calibration and correction trust anchors require `0x29` with HSM-backed challenge-response. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) bind firmware, calibration and RXSWIN to CSMS/SUMS anti-downgrade controls.
8. **Retrieval transparency.** During this session `websearch` returned HTTP 429 (4 attempts); `ctx_index` fallback successfully retrieved the RTCM publications/standards pages, IEC 61108-1 product page and two AUTOSAR R24-11 primary PDFs (`accessed 2026-12-26`). ISO, IEEE and UNECE URLs are carried from the repository's 2026-12-26 evidence corpus where direct re-fetch returned HTTP 403; their standard titles and scope statements are not independently re-quoted beyond that corpus.
9. **Neutrality.** No exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 23150-1:2026 — Road vehicles — Data communication between sensors and data fusion unit for automated driving functions — Part 1: General information and principles: https://www.iso.org/standard/87975.html — accessed 2026-12-26.
2. ISO 23150-20:2026 — Supportive and sensor input interfaces (sensor performance, sensor health, calibration and common sensor input): https://www.iso.org/standard/87976.html — accessed 2026-12-26.
3. RTCM — Published Standards and Publications (DGNSS standards, RTCM Standard 10403.4 dated 2023-12-01, proprietary message types and SSR provider ID tables): https://www.rtcm.org/publications · https://www.rtcm.org/rtcm-standards — accessed 2026-12-26.
4. IEC 61108-1:2003 — Maritime navigation and radiocommunication equipment and systems — GNSS — Part 1: GPS receiver equipment — Performance standards, methods of testing and required test results (shipborne scope): https://webstore.iec.ch/en/publication/4515 — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, `SensorTimeSync`, `SensorExternalDisturbed`, capability vector, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — Explanation of Time Sensitive Network features (IEEE 802.1AS gPTP profiling, Qbv/Qci/CB, AVB +/-500 ns link target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
7. AUTOSAR FO R24-11 — E2E Protocol Specification and Requirements on E2E (Profile 5 counter/CRC-16, detection-only semantics): https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26.
8. AUTOSAR R26-11 release (published 2026-12-01) and AP EXP Platform Design (mixed-criticality partitioning and SEooC caveats): https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26.
9. IEEE Std 802.1AS-2025 (gPTP) and IEEE 802.1ASdm-2024 (Hot Standby and Clock Drift Error Reduction, dual-domain IWF and drift TLV): https://standards.ieee.org/standard/802_1AS-2025.html · https://ieeexplore.ieee.org/document/10707145 — accessed 2026-12-26.
10. ISO 26262-3:2018 (HARA and Safety Goals), ISO 26262-6:2018 (software product development) and ISO 26262-9:2018 Clause 5.4.9 / Table 1 (ASIL decomposition, coexistence and dependent failures): https://www.iso.org/standard/68385.html · https://www.iso.org/standard/68398.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
11. ISO 21448:2022 — Safety of the intended functionality (SOTIF); ISO 34503:2023 (ODD taxonomy); ISO 34505:2025 (scenario-based evaluation): https://www.iso.org/standard/77490.html · https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
13. UNECE UN Regulation No. 157 Rev.1 (ALKS, transition demand and MRM) and UN R152 Supplement 6 draft (AEBS/ADS mutual exclusion): https://unece.org/sites/default/files/2025-06/R157r1e.pdf · https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
14. UN R155 [2025/5] (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04); ISO 24089:2023 (software update engineering): https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-2025-05e.pdf · https://www.iso.org/standard/80623.html — accessed 2026-12-26.
15. UN R10 07-series EMC and ISO 16750-2:2023 — Road vehicles — Environmental conditions and electrical testing — Part 2: Electrical loads: https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://www.iso.org/standard/76119.html — accessed 2026-12-26.
16. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess vs `0x29` Authentication); ISO 13400 DoIP: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/80885.html — accessed 2026-12-26.
17. ETSI TS 102 941 / TS 103 097 / TS 103 601 — ITS trust management, security header and certificate formats, and certificate revocation: https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf · https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf · https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf — accessed 2026-12-26.
18. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md), [discovery audit](../audits/missing-ecu-discovery.md).

