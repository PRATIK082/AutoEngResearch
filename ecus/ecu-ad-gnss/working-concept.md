# ECU-AD-GNSS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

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
