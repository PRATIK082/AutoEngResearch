# ECU-AD-MAP ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-map.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-map.md).

# ECU-AD-MAP — HD Map / Localisation vECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-MAP` (HD Map / Localisation vECU, `DERIVED`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-MAP-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-002`, `UC-AD-007`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-MAP-001` | Metric ego pose and lane-geometry attributes for `ECU-AD-PLN` and `ECU-AD-SF` | `UC-AD-002` | GNSS/IMU healthy, signed tile loaded, gPTP locked | Pose with covariance and lane match within 20 ms *(illustrative)* | IMU drift or tile mismatch -> confidence downgrade, planning restricts manoeuvre envelope |
| `UC-MAP-002` | HD map speed-limit and lane attribute reconciliation for `ECU-AD-TSR` / `ECU-AD-ACC` | `UC-AD-007` | Signed dynamic attributes current | Conservative speed limit reconciled with sign detection | Temporary speed limit stale -> conservative limit, ODD-exit flag for L3 |
| `UC-MAP-003` | Map-staleness trigger (G8) on roadworks or temporary diversion causing ODD exit | `UC-AD-010` | L3 ADS active inside ISO 34503 ODD | `ODDStatus` exit category and `MapFreshness` sent to `ECU-AD-CTRL` before MRM decision | Map age beyond TTL *(assumption)* or unverified attribute -> transition demand then MRM |
| `UC-MAP-004` | GNSS spoofing / jamming detection and dead-reckoning degradation | `UC-AD-010` | IMU and wheel odometry healthy | Reject inconsistent GNSS, flag localisation degraded, restrict ODD | Cross-check fails -> `U1A71`, ODD exit, `ECU-AD-CTRL` MRM if L3 active |
| `UC-MAP-005` | gPTP / GNSS 1PPS timebase holdover and BMCA failover supervision | `UC-AD-002` | `ECU-NW-TSYNC` grandmaster and 802.1AS domain configured | Monotonic domain time with calibrated GNSS-to-gPTP offset | Holdover >100 ms *(assumption)* or phase step -> veto pose publication, `U1A73` |
| `UC-MAP-006` | Cold start, signed tile verification, diagnostics and A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot and signed tile store present | Tile signature OK, DoIP reachable, calibration DID accepted | Boot or tile hash mismatch -> retain golden slot, reject tile, fail-silent, `U1A74` |

Diagram D3 — Use-case to SWC allocation (traces all `UC-MAP-*` and `REQ-MAP-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-MAP-001 pose and lane geometry"] --> S4["MAP-PosePub"]
  U2["UC-MAP-002 speed and lane attributes"] --> S3["MAP-TileCache"]
  U3["UC-MAP-003 G8 map staleness ODD exit"] --> S5["MAP-StalenessODD"]
  U4["UC-MAP-004 GNSS spoofing"] --> S1["MAP-GNSS"]
  U5["UC-MAP-005 gPTP holdover"] --> S2["MAP-IMUFuse"]
  U6["UC-MAP-006 signed tiles and OTA"] --> S3
  S1 --> S2
  S2 --> S4
  S3 --> S4
  S3 --> S5
  S4 --> OUT["SF PLN ACC TSR and CTRL"]
  S5 --> OUT
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-MAP-<TYPE>-NNN` and trace back to canonical `ECU-AD-MAP` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-FUN-001` | `ECU-AD-MAP` shall fuse GNSS, IMU and wheel odometry into a metric ego pose with covariance and monotonic gPTP timestamp, with spoofing/jamming plausibility checks. | ASIL-B *(illustrative)* / P1 | `UTP-MAP-001`, `ITP-MAP-003` | `ECU-AD-MAP`, `REQ-AD-IF-001`; `UC-MAP-001` |
| `REQ-MAP-FUN-002` | `ECU-AD-MAP` shall fetch, HSM-verify and cache signed HD map tiles with version, signature, checksum and attribute confidence over SOME/IP/TLS 1.3. | QM / P1 | `ITP-MAP-004`, `UTP-MAP-002` | `REQ-AD-SEC-001`; `UC-MAP-006` |
| `REQ-MAP-FUN-003` | `ECU-AD-MAP` shall map-match the ego pose to lanes and road attributes and publish `Pose` and `MapAttributes` DDS topics to `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ACC` and `ECU-AD-TSR`. | ASIL-B *(illustrative)* / P1 | `ITP-MAP-005` | `REQ-AD-FUN-008`; `UC-MAP-002` |
| `REQ-MAP-FUN-004` | `ECU-AD-MAP` shall evaluate ISO 34503:2023 ODD categories and ISO 21448:2022 map-staleness triggering conditions (G8) and publish `ODDStatus` / `MapFreshness` to `ECU-AD-CTRL` and `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `ATP-MAP-003`, `STP-MAP-003` | `REQ-AD-SAF-009`; `UC-MAP-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-PRF-001` | `Pose` and `MapAttributes` shall be published at 20 ms cycle *(illustrative)* with a 50 ms liveliness deadline *(illustrative)*; deadline expiry cancels map-dependent automation in `ECU-AD-PLN`. | ASIL-B *(illustrative)* / P1 | `STP-MAP-002`, `ITP-MAP-006` | `REQ-AD-IF-006`; `UC-MAP-001` |
| `REQ-MAP-PRF-002` | Static geometry tile age TTL <=24 h and dynamic construction / temporary-speed-limit attribute age TTL <=60 s *(assumption)* shall be enforced; expired attributes are marked stale and never published as valid ODD attributes. | ASIL-B *(illustrative)* / P1 | `ATP-MAP-004`, `ITP-MAP-007` | `REQ-AD-SAF-009`; `UC-MAP-003` |
| `REQ-MAP-PRF-003` | GNSS-to-gPTP offset, IMU sample time and wheel-pulse time shall be calibrated to <1 ms *(assumption)* alignment; a phase step >1 ms *(assumption)* or holdover >100 ms *(assumption)* shall veto pose publication. | ASIL-B *(illustrative)* / P2 | `STP-MAP-008`, `ITP-MAP-008` | `REQ-AD-IF-001`; `UC-MAP-005` |
| `REQ-MAP-PRF-004` | Tile signature and checksum verification shall complete within 100 ms *(illustrative)* before a tile becomes active, with the previous valid tile retained during verification. | QM / P2 | `ITP-MAP-009` | `UC-MAP-006` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-SAF-001` | Safety Goal contribution: `ECU-AD-MAP` shall not publish a pose or map attribute that causes an unsafe trajectory or an ODD misclassification; ASIL-B *(illustrative)* pending OEM HARA, with **no ASIL conferred by map presence alone** (G8). | ASIL-B *(illustrative)* / P1 | `HAZ-MAP-001`, `ATP-MAP-001` | `REQ-AD-SAF-009`; `UC-MAP-001` |
| `REQ-MAP-SAF-002` | Pose covariance, localisation integrity flag, tile version and per-attribute confidence shall accompany every published map attribute so consumers can apply conservative limits. | ASIL-B *(illustrative)* / P1 | `ITP-MAP-010` | `REQ-AD-SAF-002`; `UC-MAP-002` |
| `REQ-MAP-SAF-003` | ISO 21448:2022 SOTIF trigger conditions for map staleness, temporary roadworks, GNSS spoofing/jamming, IMU drift and occlusion shall be evaluated against ISO 34503:2023 ODD categories and verified with ISO 34505:2025 scenario evaluation. | ASIL-B *(illustrative)* / P1 | `ATP-MAP-002`, `STP-MAP-009` | `REQ-AD-SAF-009`; `UC-MAP-003` |
| `REQ-MAP-SAF-004` | Safe state on localisation or map-staleness violation is `ODDStatus` exit plus degraded/frozen pose veto; `ECU-AD-CTRL` executes transition demand or MRM while retaining driver control on L2 paths. | ASIL-B *(illustrative)* / P1 | `STP-MAP-003`, `ITP-MAP-011` | `REQ-AD-SAF-005`; `UC-MAP-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-SEC-001` | Map tile ingestion shall verify HSM signature, checksum and monotonic version over TLS 1.3; backend authentication and CSMS alignment follow ISO/SAE 21434:2021 and UN R155 [2025/5]. | QM / P1 | `ITP-MAP-012`, `STP-MAP-010` | `REQ-AD-SEC-001`; `UC-MAP-006` |
| `REQ-MAP-SEC-002` | OTA/RXSWIN updates shall follow UN R156 01 series (in force 2026-06-04) with signed A/B images and golden-slot rollback; signed map tile store survives rollback with version consistency. | QM / P1 | `ATP-MAP-006` | `REQ-AD-SEC-002`; `UC-MAP-006` |
| `REQ-MAP-SEC-003` | Diagnostic elevation and calibration writes shall require UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; `0x27` and `0x29` are distinct. | QM / P1 | `ITP-MAP-013` | `REQ-AD-SEC-004`; `UC-MAP-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-DIA-001` | `ECU-AD-MAP` shall report GNSS spoofing/jamming, IMU drift, tile signature fail, stale attribute and gPTP step via UDS `0x19` DTC `U1A25` and derived codes `U1A71`–`U1A75` *(assumption)* with snapshot. | ASIL-B *(illustrative)* / P1 | `ITP-MAP-014`, `STP-MAP-011` | `REQ-AD-DIA-001`; `UC-MAP-006` |
| `REQ-MAP-DIA-002` | UDS `0x22` DID shall expose active tile version, tile age, attribute confidence, GNSS-to-gPTP offset, ODD exit category and pose covariance *(assumption)*; writes via `0x2E` require `0x27` or `0x29`. | QM / P2 | `ITP-MAP-015` | `REQ-AD-DIA-002`; `UC-MAP-003` |
| `REQ-MAP-DIA-003` | UDS `0x31` routine control for GNSS/IMU extrinsic alignment and map-coordinate offset calibration shall verify signed payload, checksum and monotonic version before NvM commit. | ASIL-B *(illustrative)* / P2 | `ITP-MAP-016` | `REQ-AD-DIA-003`; `UC-MAP-006` |
| `REQ-MAP-DIA-004` | `ECU-AD-MAP` shall expose ODD-exit and map-staleness DIDs to `ECU-SY-EDR` and log the pre-event tile version and pose covariance snapshot to `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P1 | `STP-MAP-012` | `REQ-AD-DIA-004`; `UC-MAP-003` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-CFG-001` | `VAR-CEV-001` shall enable standard-definition speed/lane attributes with dynamic construction attributes disabled *(assumption)*. | QM / P1 | `ATP-MAP-005` | `REQ-AD-CFG-001`; `UC-MAP-002` |
| `REQ-MAP-CFG-002` | `VAR-PSUV-001` shall enable HD lane geometry, dynamic attributes and ISO 34503:2023 L3 ODD attribute set *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-MAP-003` | `REQ-AD-CFG-002`; `UC-MAP-003` |
| `REQ-MAP-CFG-003` | `VAR-CVAN-001` shall load bridge height, weight and gradient map attributes for heavy-vehicle ODD restrictions *(assumption)*. | QM / P2 | `ATP-MAP-006` | `REQ-AD-CFG-003`; `UC-MAP-002` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-IF-001` | `Pose`, `MapAttributes`, `ODDStatus` and `MapFreshness` shall be published as DDS topics with SI units (m, rad, m/s), little-endian encoding, gPTP timestamp and QoS deadline/liveliness; map tiles use SOME/IP over TLS 1.3. | ASIL-B *(illustrative)* / P1 | `ITP-MAP-001` | `REQ-AD-IF-001`; `UC-MAP-001` |
| `REQ-MAP-IF-002` | `ECU-AD-MAP` shall consume ISO 23150-20:2026 / `ara::adi::sensoritf` `SensorTimeSync`, `SensorHealthInformationInterface` and `SensorExternalDisturbed` signals from `ECU-AD-SF` as corroborating localisation and ODD inputs, using package timestamps rather than arrival time. | ASIL-B *(illustrative)* / P2 | `ITP-MAP-002` | `REQ-AD-IF-001`; `UC-MAP-003` |
| `REQ-MAP-IF-003` | Event-triggered SOME/IP or DDS status topics shall have an explicit timeout/liveliness reaction owner; AUTOSAR E2E protects periodic/mixed-periodic data only and provides detection only. | ASIL-B *(illustrative)* / P1 | `ITP-MAP-006` | `REQ-AD-IF-006`; `UC-MAP-001` |
| `REQ-MAP-IF-004` | GNSS 1PPS and `ECU-NW-TSYNC` gPTP grandmaster shall expose UTC/GNSS-to-domain offset and BMCA role to `ECU-AD-MAP` for time-coherence supervision. | ASIL-B *(illustrative)* / P2 | `ITP-MAP-008` | `UC-MAP-005` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-MAP-ENV-001` | GNSS/IMU front-end hardware shall meet UN R10 EMC and ISO 16750 temperature, humidity and vibration loading *(illustrative roof/cabin mounting class)*. | ASIL-B *(illustrative)* / P1 | `STP-MAP-013` | `REQ-AD-ENV-001`; `UC-MAP-004` |
| `REQ-MAP-ENV-002` | Under crank dip or eFuse load-shed, GNSS/IMU front-end and `SAFETY-ISLAND` supply shall remain available while non-safety HPC partitions are shed *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-MAP-014` | `REQ-AD-ENV-002`; `UC-MAP-005` |
| `REQ-MAP-ENV-003` | Thermal derate shall shed QM tile prefetch and non-safety inference first; pose publication and ODD-exit evaluation are never throttled below the qualified safety budget *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-MAP-015` | `REQ-AD-ENV-003`; `UC-MAP-003` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries **Status**: Approved before its paired test plan may verify it, and every **Implements**: directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-MAP-001` Domain intent | HD map and localisation deliver ego pose, map attributes and ISO 34503 ODD / staleness status to D3 functions | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-MAP-001` | Vehicle acceptance of localisation, speed-limit and ODD-exit intent | `ECU-AD-MAP` |
| `SYS.1` | `SYS1-MAP-001` Vehicle/system requirements | ASIL-B *(illustrative)* pose integrity, G8 map-staleness trigger conditions, UN R157 Rev.1 ODD-exit linkage | SYS.1 Extract | HARA, Safety Goals | `ATP-MAP-002` | Proving-ground and ISO 34505:2025 scenario acceptance including stale roadworks | `ECU-AD-MAP`, `REQ-MAP-SAF-001` |
| `HAZ` | `HAZ-MAP-001` Hazard analysis and risk assessment | Wrong lane geometry, stale temporary speed limit, spoofed GNSS pose, ODD misclassification; ASIL-B *(illustrative)* pending OEM HARA | SYS.1 / SYS.2 | HARA, FMEA/FTA, SOTIF trigger analysis | `ATP-MAP-004` | Hazard coverage and trigger-condition sign-off | `REQ-MAP-SAF-001`, `REQ-MAP-SAF-003` |
| `SYS.2` | `SYS2-MAP-001` System allocation and TSR | Place localisation on `HPC-ADAS`, GNSS/IMU front-end at zone, signed tile service over SOME/IP/TLS, ODD-exit to `SAFETY-ISLAND`; `TSR-MAP-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-MAP-001` | System/HIL test of partitioning, GNSS fault injection, FFI and ODD exit | `ECU-AD-MAP`, `REQ-MAP-SAF-002` |
| `HWE` | `HWE-MAP-001` Hardware requirements | GNSS/IMU front-end, hardware timestamp latch, HSM, gPTP domain interface, UN R10 / ISO 16750 | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-MAP-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-MAP`, `ECU-NW-TSYNC` |
| `SWE.1` | `SWE1-MAP-001` Software requirements / SSR | **Implements**: `SYS2-MAP-001`, `HWE-MAP-001`; GNSS plausibility, fused pose, signed tile cache, ISO 34503 ODD and staleness TTL, ADI time-sync ingress | SWE.1 | SSR, software requirements | `ITP-MAP-001` | Interface, safety-mechanism and diagnostic integration | `REQ-MAP-FUN-004`, `REQ-MAP-IF-001` |
| `SWE.2` | `SWE2-MAP-001` Software architecture | **Implements**: `SWE1-MAP-001`; five SWCs on AP `ara::com` DDS/SOME/IP with bounded tile cache and secured tile ingestion | SWE.2 | Software architectural design | `ITP-MAP-002` | SWC integration, scheduling and FFI test | `ECU-AD-MAP` |
| `SWE.3` | `SWE3-MAP-001` Module / detailed design | **Implements**: `SWE2-MAP-001`; tightly-coupled estimator, spoofing cross-check, tile TTL/staleness evaluator, bounded map matcher | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-MAP-001` | Module boundary, spoofing, stale-tile and phase-step unit tests | `ECU-AD-MAP` |
| `SWE.4` | `SWE4-MAP-001` Code-level design | **Implements**: `SWE3-MAP-001`; static tile cache slots, bounded loops, explicit init, staleness and timestamp guard before publish, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-MAP-002` | Static analysis, branch coverage on safety guards, WCET | `ECU-AD-MAP` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-MAP-001`..`ATP-MAP-006` | `DOM-MAP-001`, `SYS1-MAP-001`, `HAZ-MAP-001` | `REQ-MAP-FUN-*`, `REQ-MAP-SAF-003`, `REQ-MAP-CFG-001..003` | `**Status**: Approved` on `SYS.1` and `HAZ` | All `UC-MAP-001..006` pass; ISO 34505:2025 stale-roadworks and ODD-boundary scenarios signed off |
| System | `STP-MAP-001`..`STP-MAP-015` | `SYS2-MAP-001`, `HWE-MAP-001` | `SYS2-MAP-001`, `HWE-MAP-001` | `**Status**: Approved` on `HWE` | HIL GNSS spoofing/1PPS step injection, gPTP holdover, EMC/thermal verified |
| Integration | `ITP-MAP-001`..`ITP-MAP-016` | `SWE1-MAP-001`, `SWE2-MAP-001` | `SWE1-MAP-001`, `SWE2-MAP-001` | `**Status**: Approved` on `SWE.2` | DDS QoS/liveliness, SOME/IP/TLS tile signature, ISO 23150-20 ADI ingress, UDS `0x27`/`0x29`, DoIP verified |
| Unit | `UTP-MAP-001`..`UTP-MAP-004` | `SWE3-MAP-001`, `SWE4-MAP-001` | `SWE3-MAP-001`, `SWE4-MAP-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-MAP-001` through `UTP-MAP-002`):

```mermaid
flowchart LR
  D["DOM-MAP-001"] --> S1["SYS1-MAP-001"]
  S1 --> HZ["HAZ-MAP-001"]
  HZ --> S2["SYS2-MAP-001"]
  S2 --> H["HWE-MAP-001"]
  H --> W1["SWE1-MAP-001"]
  W1 --> W2["SWE2-MAP-001"]
  W2 --> W3["SWE3-MAP-001"]
  W3 --> W4["SWE4-MAP-001"]
  A["ATP-MAP-001"] -.->|"Verifies"| S1
  A -.->|"Verifies"| HZ
  ST["STP-MAP-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-MAP-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-MAP-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `MAP-GNSS` | GNSS measurement validation, 1PPS offset, spoofing/jamming detection against IMU/odometry | ASIL-B | `HPC-ADAS` AP partition | 20–100 ms *(illustrative)* | `GNSSRaw`, `PPS`, `EgoPrediction` | `GnssSolution`, `GnssIntegrity`, `UtcOffset` |
| `MAP-IMUFuse` | Tightly coupled GNSS/IMU/wheel estimator, gPTP sample-time alignment and covariance | ASIL-B | `HPC-ADAS` AP partition | 10–20 ms *(illustrative)* | `GnssSolution`, `ImuSample`, `WheelPulse`, `TimeStamp_gPTP` | `EgoPose`, `PoseCovariance`, `LocalisationHealth` |
| `MAP-TileCache` | Signed HD tile ingestion, HSM verification, version and TTL management | QM | `HPC-ADAS` AP partition | event + 100 ms *(illustrative)* | `SignedTile`, `HSMVerdict` | `ActiveTile`, `TileVersion`, `TileAge` |
| `MAP-PosePub` | Bounded map matching, `Pose` and `MapAttributes` DDS publication with liveliness | ASIL-B | `HPC-ADAS` AP partition | 20 ms *(illustrative)* | `EgoPose`, `ActiveTile`, `MapMatch` | `Pose`, `MapAttributes` DDS |
| `MAP-StalenessODD` | G8 map staleness, ISO 34503 ODD category evaluation, `ODDStatus` / `MapFreshness` output | ASIL-B | `HPC-ADAS` AP + safety-island bridge | 20 ms + event *(illustrative)* | `TileAge`, `AttributeConfidence`, `LocalisationHealth`, `ADIHealth` | `ODDStatus`, `MapFreshness`, `EDRTrigger` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-MAP-FUN-001..004`, `REQ-MAP-SAF-004`):

```mermaid
flowchart TD
  A["GNSS IMU wheel and signed tiles"] --> B["MAP-GNSS spoofing and PPS check"]
  B --> C{"GNSS consistent with IMU and odometry?"}
  C -->|"no"| X["Fail-safe: reject GNSS and degrade localisation"]
  C -->|"yes"| D["MAP-IMUFuse tight coupling and covariance"]
  D --> E{"gPTP phase step over 1 ms assumption?"}
  E -->|"yes"| X
  E -->|"no"| F["MAP-TileCache HSM signature and version OK?"]
  F -->|"no"| Y["Fail-safe: retain previous valid tile and set MapFreshness stale"]
  F -->|"yes"| G["MAP-PosePub map matching and attribute lookup"]
  G --> H{"G8 tile age and attribute confidence within TTL?"}
  H -->|"no"| Y
  H -->|"yes"| I{"ISO 34503 ODD categories satisfied?"}
  I -->|"no"| Z["ODD exit to ECU-AD-CTRL"]
  I -->|"yes"| J["Publish Pose MapAttributes and ODDStatus"]
```

Diagram D6 — Map-staleness G8 ODD-exit sequence (traces `REQ-MAP-PRF-002`, `REQ-MAP-SAF-004`, `STP-MAP-003`):

```mermaid
sequenceDiagram
  participant BACK as "Signed map tile backend"
  participant CACHE as "MAP-TileCache"
  participant ODD as "MAP-StalenessODD"
  participant CTRL as "ECU-AD-CTRL"
  participant DEM as "ECU-SY-DEM and EDR"
  BACK->>CACHE: "Signed tile with version and timestamp"
  CACHE->>CACHE: "HSM signature CRC and TTL verification"
  CACHE->>ODD: "TileAge and AttributeConfidence"
  Note over BACK,DEM: "Fault injection: roadworks diversion older than 60 s TTL assumption"
  CACHE->>ODD: "Dynamic attribute stale"
  ODD->>CTRL: "ODDStatus exit category per ISO 34503 and MapFreshness stale"
  ODD->>DEM: "Report U1A72 and EDR trigger"
  CTRL->>CTRL: "Transition demand then MRM"
```

Diagram D7 — `ECU-AD-MAP` operating modes (traces `UC-MAP-001..006`, `REQ-MAP-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT secure boot and tile verification" as INIT
  state "NOMINAL fused pose and fresh attributes" as NOM
  state "DEGRADED dead reckoning or stale attributes" as DEG
  state "ODD_EXIT published to ECU-AD-CTRL" as EXIT
  state "ROLLBACK golden slot or previous tile" as RB
  [*] --> INIT
  INIT --> NOM : "GNSS IMU timebase and tile valid"
  NOM --> DEG : "GNSS spoofing or holdover or tile aging"
  DEG --> NOM : "plausibility and freshness restored"
  DEG --> EXIT : "ISO 34503 ODD category violated"
  NOM --> EXIT : "unverified tile or phase step"
  EXIT --> RB : "signed image or tile hash invalid"
  RB --> INIT : "golden slot restored"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `MAP-GNSS` — Spoofing / Jamming Detection and 1PPS Alignment

**Role:** validate GNSS measurements against predicted ego motion, compute GNSS-to-gPTP offset from 1PPS and reject spoofing or jamming indications. Traces `REQ-MAP-FUN-001`, `REQ-MAP-SAF-003`, `UTP-MAP-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `GNSSRaw` | in | GNSS RF front-end via zone | 20–100 ms *(illustrative)* | Pseudorange, Doppler, SNR |
| `PPS` | in | GNSS 1PPS / `ECU-NW-TSYNC` | 1 Hz | Hardware edge |
| `EgoPrediction` | in | `MAP-IMUFuse` | 20 ms *(illustrative)* | Predicted position/velocity |
| `GnssSolution` | out | `MAP-IMUFuse` | 20–100 ms *(illustrative)* | Position, velocity, covariance |
| `GnssIntegrity` | out | `MAP-StalenessODD`, `ECU-SY-DEM` | event | Spoof/jam flags, `U1A71` |

Diagram D8 — `MAP-GNSS` block architecture:

```mermaid
flowchart LR
  IN["GNSSRaw and 1PPS"] --> SNR["SNR and continuity monitor"]
  IN --> SOL["Position velocity solution"]
  PRED["EgoPrediction from IMU"] --> CMP["Cross modality plausibility"]
  SOL --> CMP
  CMP --> GATE["GnssIntegrity gate"]
  GATE --> OUT["GnssSolution publisher"]
  GATE --> DEM["U1A71 report"]
```

Diagram D9 — `MAP-GNSS` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Receive GNSSRaw and 1PPS"] --> B{"SNR and satellite count within bounds assumption?"}
  B -->|"no"| X["Fail-safe: reject GNSS and report U1A71"]
  B -->|"yes"| C{"Solution consistent with IMU prediction?"}
  C -->|"no"| X
  C -->|"yes"| D{"1PPS to gPTP offset within 1 ms assumption?"}
  D -->|"no"| Y["Flag time discontinuity U1A73 and veto stamp"]
  D -->|"yes"| E["Publish GnssSolution and UtcOffset"]
```

Diagram D10 — `MAP-GNSS` sequence:

```mermaid
sequenceDiagram
  participant RF as "GNSS front end"
  participant GNSS as "MAP-GNSS"
  participant FUSE as "MAP-IMUFuse"
  participant DEM as "ECU-SY-DEM"
  RF->>GNSS: "GNSSRaw and 1PPS edge"
  FUSE->>GNSS: "EgoPrediction from IMU"
  GNSS->>GNSS: "SNR continuity and plausibility"
  alt "consistent"
    GNSS->>FUSE: "GnssSolution and UtcOffset"
  else "spoofing or jamming indicated"
    GNSS->>DEM: "Report U1A71 and set GnssIntegrity rejected"
    GNSS-->>FUSE: "No GNSS update"
  end
```

### 6.2 SWC `MAP-IMUFuse` — Tightly Coupled Localisation

**Role:** fuse valid GNSS, IMU and wheel odometry with gPTP-aligned sample times, producing bounded `EgoPose` and `PoseCovariance` with drift monitoring. Traces `REQ-MAP-FUN-001`, `REQ-MAP-PRF-003`, `UTP-MAP-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `GnssSolution` | in | `MAP-GNSS` | 20–100 ms *(illustrative)* | m, m/s, integrity flag |
| `ImuSample` / `WheelPulse` | in | zone IMU/wheel interface | 10 ms *(illustrative)* | rad/s, m/s^2, pulses |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` | 10 ms *(illustrative)* | 802.1AS domain time |
| `EgoPose` | out | `MAP-PosePub`, `MAP-GNSS` | 10–20 ms *(illustrative)* | SI units + covariance |
| `LocalisationHealth` | out | `MAP-StalenessODD` | 20 ms *(illustrative)* | Integrity/drift flags |

Diagram D11 — `MAP-IMUFuse` block architecture:

```mermaid
flowchart LR
  G["GnssSolution and integrity"] --> UPD["Tightly coupled update"]
  I["ImuSample and WheelPulse"] --> PRED["Dead reckoning prediction"]
  T["gPTP sample time alignment"] --> PRED
  PRED --> UPD
  UPD --> COV["Covariance and drift monitor"]
  COV --> OUT["EgoPose publisher"]
  COV --> H["LocalisationHealth"]
```

Diagram D12 — `MAP-IMUFuse` decision flowchart:

```mermaid
flowchart TD
  A["IMU and wheel prediction"] --> B{"Sample times aligned within 1 ms assumption?"}
  B -->|"no"| X["Fail-safe: veto EgoPose publication and report U1A73"]
  B -->|"yes"| C{"GNSS update integrity OK?"}
  C -->|"yes"| D["Tightly coupled GNSS IMU update"]
  C -->|"no"| E["Dead reckoning only with growing covariance"]
  D --> F{"Covariance within localisation threshold assumption?"}
  E --> F
  F -->|"no"| Y["Degrade LocalisationHealth and set ODD exit candidate"]
  F -->|"yes"| Z["Publish EgoPose and PoseCovariance"]
```

Diagram D13 — `MAP-IMUFuse` sequence:

```mermaid
sequenceDiagram
  participant GNSS as "MAP-GNSS"
  participant IMU as "IMU and wheel bus"
  participant CLK as "ECU-NW-TSYNC"
  participant FUSE as "MAP-IMUFuse"
  participant PUB as "MAP-PosePub"
  participant DEM as "ECU-SY-DEM"
  GNSS->>FUSE: "GnssSolution and integrity"
  IMU->>FUSE: "ImuSample and WheelPulse"
  CLK->>FUSE: "gPTP sample time"
  FUSE->>PUB: "EgoPose and PoseCovariance"
  Note over CLK,DEM: "Fault injection: 802.1AS BMCA phase step"
  CLK-->>FUSE: "Phase discontinuity over 1 ms assumption"
  FUSE->>DEM: "Report U1A73 and veto EgoPose"
```

### 6.3 SWC `MAP-TileCache` — Signed Tile Verification and TTL

**Role:** ingest signed HD map tiles over SOME/IP/TLS 1.3, verify HSM signature, checksum and monotonic version, and maintain bounded active/spare cache slots with age tracking. Traces `REQ-MAP-FUN-002`, `REQ-MAP-PRF-002`, `REQ-MAP-SEC-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `SignedTile` | in | Backend / `ECU-SY-OTA` via SOME/IP | event | TLS 1.3, HSM signature, version |
| `HSMVerdict` | in | HSM | event | Signature + checksum result |
| `ActiveTile` | out | `MAP-PosePub`, `MAP-StalenessODD` | on commit | Lane geometry + attributes, age |
| `TileVersion` | out | `ECU-SY-DEM` DID | event | Monotonic version |

Diagram D14 — `MAP-TileCache` decision flowchart:

```mermaid
flowchart TD
  A["Receive SignedTile"] --> B{"TLS 1.3 and HSM signature valid?"}
  B -->|"no"| X["Fail-safe: reject tile and report U1A74"]
  B -->|"yes"| C{"Version monotonic and checksum OK?"}
  C -->|"no"| X
  C -->|"yes"| D["Load into spare bounded cache slot"]
  D --> E{"Verification within 100 ms assumption?"}
  E -->|"no"| X
  E -->|"yes"| F["Swap active tile and publish TileVersion"]
```

Diagram D15 — `MAP-TileCache` sequence:

```mermaid
sequenceDiagram
  participant BACK as "Signed tile backend"
  participant CACHE as "MAP-TileCache"
  participant HSM as "HSM"
  participant NVM as "Bounded tile cache"
  participant DEM as "ECU-SY-DEM"
  BACK->>CACHE: "SignedTile over SOME/IP and TLS 1.3"
  CACHE->>HSM: "Verify signature checksum and version"
  alt "verification passes"
    HSM-->>CACHE: "Verified"
    CACHE->>NVM: "Load spare slot and swap active tile"
  else "verification fails"
    HSM-->>CACHE: "Invalid"
    CACHE->>NVM: "Retain previous valid tile"
    CACHE->>DEM: "Report U1A74 and security event"
  end
```

### 6.4 SWC `MAP-PosePub` — Map Matching and DDS Publication

**Role:** map-match `EgoPose` against the active tile and publish `Pose` and `MapAttributes` with covariance, attribute confidence, gPTP timestamp and QoS deadline/liveliness. Traces `REQ-MAP-FUN-003`, `REQ-MAP-IF-001`, `UTP-MAP-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `EgoPose` | in | `MAP-IMUFuse` | 10–20 ms *(illustrative)* | m, rad, covariance |
| `ActiveTile` | in | `MAP-TileCache` | on commit | Lane and attribute geometry |
| `Pose` / `MapAttributes` | out | `ECU-AD-SF`, `PLN`, `ACC`, `TSR` | 20 ms *(illustrative)* | DDS QoS deadline/liveliness, CRC-32 |

Diagram D16 — `MAP-PosePub` decision flowchart:

```mermaid
flowchart TD
  A["EgoPose and ActiveTile"] --> B{"Map match residual within bound assumption?"}
  B -->|"no"| X["Fail-safe: publish pose without lane attributes and flag degraded"]
  B -->|"yes"| C{"DDS publisher liveliness deadline armed?"}
  C -->|"no"| X
  C -->|"yes"| D["Publish Pose and MapAttributes with confidence and timestamp"]
```

Diagram D17 — `MAP-PosePub` sequence:

```mermaid
sequenceDiagram
  participant FUSE as "MAP-IMUFuse"
  participant CACHE as "MAP-TileCache"
  participant PUB as "MAP-PosePub"
  participant PLN as "ECU-AD-PLN and ECU-AD-TSR"
  FUSE->>PUB: "EgoPose and PoseCovariance"
  CACHE->>PUB: "ActiveTile with version and age"
  PUB->>PLN: "Pose and MapAttributes DDS with deadline"
  Note over FUSE,PLN: "Fault injection: map match residual exceeds bound"
  PUB->>PLN: "Pose only and degraded attribute flag"
```

### 6.5 SWC `MAP-StalenessODD` — G8 Staleness and ISO 34503 ODD Exit

**Role:** evaluate G8 map staleness, localisation health and ISO 34503:2023 ODD categories against ISO 21448:2022 triggering conditions, and emit `ODDStatus` / `MapFreshness` to `ECU-AD-CTRL` and the EDR. Traces `REQ-MAP-FUN-004`, `REQ-MAP-SAF-003`, `UTP-MAP-004`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `TileAge` / `AttributeConfidence` | in | `MAP-TileCache`, `MAP-PosePub` | 20 ms *(illustrative)* | s, confidence |
| `LocalisationHealth` | in | `MAP-IMUFuse` | 20 ms *(illustrative)* | Integrity/drift flags |
| `ADIHealth` | in | `ECU-AD-SF` via `ara::adi::sensoritf` | 20 ms *(illustrative)* | `SensorHealthInformationInterface`, `SensorExternalDisturbed` |
| `ODDStatus` / `MapFreshness` | out | `ECU-AD-CTRL`, `ECU-AD-DC` | 20 ms + event | ISO 34503 category attributes, exit reason |

Diagram D18 — `MAP-StalenessODD` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate tile age attribute confidence and localisation health"] --> B{"Static geometry age <=24 h and dynamic attribute age <=60 s assumptions?"}
  B -->|"no"| X["Fail-safe: MapFreshness stale and ODD exit"]
  B -->|"yes"| C{"Localisation integrity and ADI time sync OK?"}
  C -->|"no"| X
  C -->|"yes"| D{"ISO 34503 scenery environmental and dynamic categories inside ODD?"}
  D -->|"no"| X
  D -->|"yes"| E["Publish ODDStatus inside ODD and MapFreshness valid"]
```

**SWE.4 code-level guard (MISRA C:2025 / CERT C oriented, numeric thresholds are *(assumption)* pending OEM calibration):**

```c
#include <stdint.h>
#include <stdbool.h>

#define MAP_DYN_TTL_S       60U   /* assumption: dynamic attribute age limit */
#define MAP_STATIC_TTL_S    86400U /* assumption: static geometry age limit */

typedef struct {
    uint32_t static_age_s;
    uint32_t dynamic_age_s;
    uint16_t attribute_confidence; /* 0..1000 */
    bool     gnss_integrity_ok;
    bool     time_sync_ok;
    bool     odd_scenery_ok;
} Map_OddInputsType;

bool Map_EvaluateOdd(const Map_OddInputsType *in)
{
    bool inside_odd = false;
    if (in == NULL) {
        return false; /* CERT C ERR-10: no null dereference */
    }
    if ((in->static_age_s <= MAP_STATIC_TTL_S) &&
        (in->dynamic_age_s <= MAP_DYN_TTL_S) &&
        (in->attribute_confidence >= 500U) &&
        in->gnss_integrity_ok && in->time_sync_ok && in->odd_scenery_ok) {
        inside_odd = true;
    }
    /* else: fail-safe path; caller publishes ODDStatus exit to ECU-AD-CTRL */
    return inside_odd;
}
```

Diagram D19 — `MAP-StalenessODD` sequence (G8 triggering condition):

```mermaid
sequenceDiagram
  participant CACHE as "MAP-TileCache"
  participant FUSE as "MAP-IMUFuse"
  participant SF as "ECU-AD-SF ADI health"
  participant ODD as "MAP-StalenessODD"
  participant CTRL as "ECU-AD-CTRL"
  CACHE->>ODD: "TileAge and AttributeConfidence"
  FUSE->>ODD: "LocalisationHealth"
  SF->>ODD: "SensorTimeSync and SensorExternalDisturbed"
  alt "ODD satisfied"
    ODD->>CTRL: "ODDStatus inside ODD and MapFreshness valid"
  else "stale dynamic attribute or localisation insufficient"
    ODD->>CTRL: "ODDStatus exit and MapFreshness stale"
  end
```

**Failure modes and DTC / UDS (all SWCs):**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| GNSS spoofing / jamming | SNR, continuity and IMU prediction cross-check | 3 cycles *(illustrative)* | `U1A71` | `0x19` read, reject GNSS, degrade pose |
| G8 stale map tile / attribute | Static <=24 h, dynamic <=60 s TTL *(assumption)* | immediate | `U1A72` | `0x19`, `0x22` DID tile age, ODD exit to `ECU-AD-CTRL` |
| gPTP phase step / holdover expiry | 802.1AS offset and holdover monitor | 1 cycle *(illustrative)* | `U1A73` | `0x19`, veto pose publication |
| Signed tile signature fail | HSM signature / checksum compare | immediate | `U1A74` | `0x31`/`0x34`–`0x37` reject tile, retain previous valid |
| IMU drift / map-match divergence | Covariance and residual bound *(assumption)* | 3 cycles *(illustrative)* | `U1A75` | `0x19`, ODD exit candidate, EDR trigger |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A25` and derived `U1A71`–`U1A75` *(assumption)* with tile version and pose snapshot | `REQ-MAP-DIA-001` |
| Read / write DID | UDS `0x22` / `0x2E` | Active tile version, tile age, attribute confidence, GNSS-to-gPTP offset, ODD exit category, pose covariance *(assumption)*; writes require `0x27` or `0x29` | `REQ-MAP-DIA-002`, `REQ-MAP-SEC-003` |
| Routine control | UDS `0x31` | GNSS/IMU extrinsic alignment and map-coordinate offset calibration; signed payload, checksum, monotonic version | `REQ-MAP-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image via DoIP ISO 13400; golden slot retained; tile store version consistency checked across rollback | `REQ-MAP-SEC-002`, `UC-MAP-006` |
| Security access vs authentication | UDS `0x27` / `0x29` | `0x27` SecurityAccess uses seed/key; `0x29` Authentication uses PKI certificate / challenge-response per ISO 14229-1:2026 | `REQ-MAP-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-MAP-DIA-001` |

Diagram D20 — Calibration and signed A/B rollback sequence (traces `UC-MAP-006`, `REQ-MAP-SEC-002`, `REQ-MAP-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant ODD as "MAP-StalenessODD"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration tile and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>ODD: "0x27 SecurityAccess seed key or 0x29 Authentication"
  TST->>ODD: "0x31 signed GNSS IMU alignment calibration"
  ODD->>HSM: "Verify signature checksum and version"
  alt "signature valid"
    HSM-->>ODD: "Verified"
    ODD->>NVM: "Commit calibration with monotonic version"
    ODD-->>TST: "0x31 positive response"
  else "signature invalid"
    ODD->>NVM: "Retain previous valid calibration and tile"
    ODD->>DEM: "Report U1A74 and security event"
    ODD-->>TST: "0x31 negative response"
  end
  OTA->>ODD: "0x34 to 0x37 signed A/B image"
  ODD->>HSM: "Verify active slot image hash and tile version"
  alt "hash valid"
    HSM-->>ODD: "Activate new slot"
  else "hash invalid"
    HSM-->>ODD: "Roll back to golden slot and fail-silent"
    ODD->>DEM: "Report U1A74"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET and GNSS-to-gPTP calibration; the sum is bounded by the 20 ms *(illustrative)* pose publication cycle.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| GNSS plausibility and 1PPS offset | `MAP-GNSS` | 1–3 ms *(assumption)* | Reject GNSS, `U1A71`, dead reckoning |
| IMU/wheel tight coupling and covariance | `MAP-IMUFuse` | 3–5 ms *(assumption)* | Veto pose on phase step, `U1A73` |
| Tile lookup and map matching | `MAP-PosePub` | 3–6 ms *(assumption)* | Pose only without lane attributes |
| Staleness / ISO 34503 ODD evaluation + DDS publish | `MAP-StalenessODD`, `MAP-PosePub` | 2–4 ms *(assumption)* | ODD exit to `ECU-AD-CTRL`, `U1A72` |
| **Total pose to ODD status publication** | `ECU-AD-MAP` | **<=18 ms *(illustrative)* of the 20 ms cycle budget** | Preserves margin for `ECU-AD-CTRL` MRM decision |

---

## Reality Cross-Check

- **ISO 34503:2023 / ISO 34505:2025 ODD and map staleness (G8):** ISO 34503:2023 specifies a hierarchical taxonomy and definition format for ODDs of L3/L4 ADS using scenery elements, environmental conditions and dynamic elements (with OD / COD / TOD distinctions), mainly applicable to Level 3 and 4 (`https://www.iso.org/standard/78952.html`, accessed 2026-12-26). ISO 34505:2025 defines scenario evaluation and test-case generation with explicit traceability to requirements, ODD and SOTIF triggering conditions, including ODD-boundary scenarios where the ADS performs a minimum-risk manoeuvre (`https://www.iso.org/standard/78954.html`, accessed 2026-12-26). Map staleness is therefore an ISO 21448:2022 triggering condition and ODD-exit input, **not** an assigned ASIL; map presence does not establish localisation sufficiency.
- **ISO 23150:2026 / AUTOSAR AP R24-11 `ara::adi::sensoritf`:** `ECU-AD-MAP` consumes `SensorTimeSync`, `SensorHealthInformationInterface`, `SensorExternalDisturbed` and `SensorInputSignalStatus` from `ECU-AD-SF` through `ara::adi::sensoritf` non-platform services with design-time capability vectors, and processes by package timestamp (`SWS_ADI_00005`) rather than arrival time. ISO 23150-20:2026 supplies the health/calibration/status semantics; ADI does not support sensor-control interfaces, so calibration remains with UDS `0x31`.
- **gPTP timestamp skew:** the AUTOSAR +/-500 ns over 7 hops at 100 Mb/s figure is an **AVB network target**, not a GNSS-to-camera-to-IMU acquisition guarantee; IEEE 802.1AS-2020/2025 intended 1 us / 7-hop sync can degrade by 10x–100x in automotive end stations, and BMCA failover can introduce phase steps (`https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf`, accessed 2026-12-26). The <1 ms alignment and 100 ms holdover figures here are *(assumption)* pending GNSS 1PPS, IMU and wheel-pulse latency calibration.
- **Safety and E2E boundary:** ASIL-B is an *(illustrative)* allocation pending OEM HARA and SEooC assumptions of use; ISO 26262-9:2018 governs decomposition and dependent-failure analysis, while ISO 21448:2022 covers functional insufficiencies without an E/E fault. AUTOSAR E2E protects periodic/mixed-periodic data and provides **detection only**, so DDS/SOME/IP status topics have explicit liveliness/deadline owners.
- **Production reality gap:** `ECU-AD-MAP` is a **virtual ECU partition on `HPC-ADAS`**, not a separate metal box; GNSS/IMU front-end placement, tile TTLs and dynamic-attribute freshness are OEM integration choices requiring backend SLA evidence. Every ASIL, TTL, cycle, latency, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-MAP` is an ASIL-B localisation ODD-exit producer whose stale or implausible tile triggers ODD restriction, never a manoeuvre or MRM actuator. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property pending OEM homologation and G2 evidence.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

---

## References

1. ISO 34503:2023 — Road vehicles — Test scenarios for automated driving systems — Specification for operational design domain (hierarchical ODD taxonomy, scenery/environmental/dynamic elements): https://www.iso.org/standard/78952.html — accessed 2026-12-26.
2. ISO 34505:2025 — Scenario evaluation and test case generation (scenario traceability to ODD, requirements and safety objectives; ODD boundary and SOTIF triggering conditions): https://www.iso.org/standard/78954.html — accessed 2026-12-26.
3. ISO 21448:2022 (SOTIF), ISO 26262-3:2018 (HARA) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/standard/77490.html · https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
4. ISO 23150-1:2026 (general principles), ISO 23150-2:2026 (object level), ISO 23150-20:2026 (sensor performance, health, calibration and common sensor input): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, `SensorTimeSync`, `SensorExternalDisturbed`, capability vector, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (detection only, periodic/mixed-periodic restriction), TSN features (802.1AS AVB +/-500 ns target) and AP Communication Management (MACsec, TLS, transport-fault handling): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (802.1AS 1 us / 7-hop goal, automotive end-station degradation and phase-step fault injection): https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 157 Rev.1 (ALKS ODD, transition demand, MRM <=4.0 m/s^2 aim and restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04): https://www.iso.org/standard/70918.html · https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

