# ECU-AD-MAP Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-map.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-map.md).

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
