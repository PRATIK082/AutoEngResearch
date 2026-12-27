# ECU-AD-GNSS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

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
