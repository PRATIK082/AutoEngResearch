# ECU-AD-MAP Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-map.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-map.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-MAP` is the **HD map and localisation virtual ECU** on `HPC-ADAS`, fusing GNSS, IMU and wheel-odometry into a metric ego pose, matching that pose against signed HD map tiles, and publishing `Pose`, `MapAttributes` and ISO 34503:2023 ODD / map-freshness status to `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ACC`, `ECU-AD-TSR` and `ECU-AD-CTRL`. It has **no direct brake or steering authority**: localisation or map insufficiency raises an ODD-exit trigger that `ECU-AD-CTRL` converts into a transition demand or MRM under UN R157 Rev.1 (G8).

Working principle in one cycle: (1) ingest GNSS pseudorange/1PPS, IMU samples and wheel pulse counts stamped against the `IEEE 802.1AS` gPTP domain clock; (2) run spoofing/jamming plausibility checks against IMU and odometry, then tightly couple GNSS/IMU in a bounded estimator; (3) fetch and verify signed HD map tiles over SOME/IP with TLS 1.3 and HSM signature check, tracking tile age, attribute confidence and version; (4) map-match the ego pose to lanes and road attributes, evaluating ISO 34503:2023 ODD categories (scenery elements, environmental conditions, dynamic elements) and ISO 21448:2022 SOTIF triggering conditions such as stale construction diversions or temporary speed limits; (5) publish `Pose`, `MapAttributes`, `ODDStatus` and `MapFreshness` over DDS with explicit liveliness/deadline supervision, and on GNSS spoofing, IMU drift, stale tile or gPTP discontinuity degrade localisation or trigger ODD exit rather than silently trusting the map.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-MAP` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — ODD exit is consumed by `ECU-AD-CTRL` on `SAFETY-ISLAND` | Map/localisation is an ASIL-B *(illustrative)* input, not an independent supervisor |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **GNSS antenna/RF front-end stays near `ZCU-FL` or roof module**; `ECU-AD-MAP` consumes digital GNSS/IMU streams | Minimises RF cable loss; IMU/wheel interfaces remain zone-terminated |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-B virtual ECU partition** | Needs shared 802.1AS timebase, map tile cache and low-latency pose/match publication to `ECU-AD-SF` / `ECU-AD-PLN` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Upstream ODD-exit producer for G4** — `ECU-AD-CTRL` independently evaluates map staleness and MRM | A stale tile cannot by itself command a manoeuvre; independent supervisor owns the safe reaction |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Boundary at `ara::adi::sensoritf` health/time-sync and secured tile service** | Sensor SEooC assumptions stay with sensor partitions; map tiles are authenticated independently |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` virtual ECU partition; GNSS RF front-end and IMU termination at zone/roof module | Baseline catalogue |
| **SoC class** | ADAS SoC with GNSS/IMU interface, hardware timestamp latch and HSM *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS for `Pose`/`MapAttributes`/`ODDStatus`, SOME/IP over TLS 1.3 for signed map tiles, `ara::log`, `ara::diag` over DoIP); IEEE 802.1AS gPTP discipline from `ECU-NW-TSYNC` with GNSS 1PPS input; AUTOSAR E2E detection-only plus explicit liveliness owner | Baseline + standard mapping |
| **Power / thermal** | Localisation/map partition share of `HPC-ADAS`: 6–15 W cruise *(illustrative)*; full HPC 120–250 W peak *(illustrative)*; GNSS/IMU front-end 2–5 W *(illustrative)* | *(illustrative)* |
| **Memory / compute** | Bounded tile cache *(assumption: 2 active + 1 pre-validated spare tile)*; static estimator state; no heap in safety-relevant pose publication | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for pose integrity and ODD-exit timeliness pending OEM HARA; ISO 21448:2022 SOTIF for map staleness and localisation insufficiency (G8); **map presence alone confers no ASIL** | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: standard-definition map with ADAS speed/lane attributes for ACC/TSR *(assumption)* · `VAR-PSUV-001`: HD lane-geometry map with dynamic construction/speed attributes for L3 ODD *(assumption)* · `VAR-CVAN-001`: heavy-vehicle height/weight map attributes and bridge/gradient restrictions *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-MAP-IF-001`, `REQ-MAP-SAF-001`):

```mermaid
flowchart LR
  GNSS["GNSS antenna and RF front end"] --> GSW["MAP-GNSS spoofing and freshness check"]
  IMU["IMU and wheel odometry"] --> FUSE["MAP-IMUFuse tight coupling"]
  GSW --> FUSE
  TSYNC["ECU-NW-TSYNC gPTP and GNSS 1PPS"] --> FUSE
  BACK["Signed map tile backend"] --> CACHE["MAP-TileCache HSM verification"]
  CACHE --> MATCH["Map matching and attribute lookup"]
  FUSE --> MATCH
  MATCH --> PUB["MAP-PosePub DDS"]
  MATCH --> ODD["MAP-StalenessODD ISO 34503 categories"]
  PUB --> SF["ECU-AD-SF and ECU-AD-PLN"]
  ODD --> CTRL["ECU-AD-CTRL ODD exit and MRM"]
  DIAG["Tester via DoIP and ECU-SY-DEM"] --> ODD
```

Diagram D2 — Placement-gate, map-staleness and ODD-exit decision (traces `G3`, `G8`, `REQ-MAP-SAF-004`):

```mermaid
flowchart TD
  A["GNSS IMU odometry and map tiles"] --> B{"G3 central compute and shared timebase?"}
  B -->|"yes"| C["Host ECU-AD-MAP on HPC-ADAS"]
  B -->|"no"| D["Return to zone localisation"]
  C --> E{"Signed tiles and GNSS spoofing checks OK?"}
  E -->|"no"| X["Fail-safe: pose degraded or ODD exit to ECU-AD-CTRL"]
  E -->|"yes"| F{"G8 map age and attribute confidence within TTL assumption?"}
  F -->|"no"| X
  F -->|"yes"| G{"ISO 34503 ODD categories satisfied?"}
  G -->|"no"| X
  G -->|"yes"| H["Publish Pose MapAttributes and ODDStatus"]
```

---
