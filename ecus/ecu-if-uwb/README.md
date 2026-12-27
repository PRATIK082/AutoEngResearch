# ECU-IF-UWB ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-uwb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md).

# ECU-IF-UWB — UWB Anchor Cluster / Secure-Ranging Controller Deep Dossier

**Canonical ID:** `ECU-IF-UWB` · **Canonical name:** UWB Anchor Cluster / Secure-Ranging Controller · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `ZCU-FL` ranging master + physically distributed UWB anchor edge nodes (`ZCU-FL` / `ZCU-FR` / `ZCU-RL` / `ZCU-RR` rim) · **Placement:** `ZCU` + rim anchor cluster · **Safety / security target:** QM radio/geometry with ASIL-B *(illustrative)* HARA drive-permission inhibit interface decomposed to `ECU-IF-DKEY` / `ECU-BD-PEPS`, plus ISO/SAE 21434 TARA anti-relay / anti-distance-reduction security objectives *(separate from safety)*  
**Provenance:** `DERIVED` from [missing-ecu-discovery.md §2–§3](../audits/missing-ecu-discovery.md) rank 11 (P1; D5 GAP-D5-03/11 and D4 G-06) + `WEB-A##` / `WEB-B##` primary-source evidence · **Active gates:** `G2` + `G4`  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** CCC Digital Key Release 3.0 [R1], CCC Digital Key whitepaper v2.1 [R2], CCC UWB spectrum regulatory position [R3], UN R116 Rev.1 / UN R162 [R4][R5], Keysight UWB PEPS functional test [R6], EP2800068 A2 [R7], IEEE 2024 HRP UWB ranging security [R8], ISO/SAE 21434:2021 [R9], UN R155 [2025/5] [R10], UN R156 01 series [R11], ISO 26262-9:2018 [R12], ISO 14229-1:2026 [R13], AUTOSAR SecOC [R14], UN R10 07 series [R15], ISO 21448:2022 [R16], LIN 2.2A [R17], ISO 16750-2:2023 [R18], AUTOSAR R26-11 [R19]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard. Sibling boundary dossiers: [ECU-IF-DKEY](./ecu-if-dkey.md) (handset authentication and SecOC access-token gate) and [ECU-IF-WIFI](./ecu-if-wifi.md) (combo radio front-end).

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-UWB` is the distributed **UWB anchor cluster and secure-ranging controller** that closes the gap identified as D5 GAP-D5-03/11 and D4 G-06: `ECU-IF-DKEY` models the handset digital-key handshake and SecOC access-token handoff, while `ECU-BD-PEPS` models immobiliser and door-start actuation, but neither owns the physical anchor geometry, the IEEE 802.15.4z HRP **scrambled timestamp sequence (STS)** verification, the **channel impulse response (CIR)** integrity and plausibility checks, or the physical-layer **distance-reduction ("ghost peak")** countermeasures [R1][R3][R8]. UWB (>500 MHz bandwidth, pulses typically <2 ns) enables precise time-of-flight proximity zones, with unobstructed ranging accuracy reported around ±2 mm in the cited PEPS disclosure [R6][R7].

Four to eight anchor transceivers *(assumption; variant-dependent)* are physically distributed at the front bumper, rear bumper, both B-pillars, and cabin roof/console rather than colocated in one radio module [R2][R20]. A ranging master on `ZCU-FL` schedules simultaneous or round-robin HRP ranging slots across anchors, distributes the CCC-derived ranging key (URSK / IRS, **12-hour maximum lifetime** [R2]) from the secure element, and fuses anchor ToF and angle-of-arrival (AoA) measurements into a zone verdict. Each anchor returns first-path CIR peaks, STS correlation quality, received signal strength and per-antenna phase; `SWC-IF-UWB-STS` screens for injected early peaks, abnormal leading-edge energy and STS mismatch before any distance estimate is accepted [R3][R8]. The IEEE 2024 study of HRP UWB distance-reduction attacks reports a 98.34% average detection rate in outdoor line-of-sight using a dedicated countermeasure; this is a **research result, not a guaranteed serial-production detection floor**, and motivates CIR/STS plausibility plus geometry cross-checking rather than a claim of complete relay immunity [R8].

The security gate is explicit: `SWC-IF-UWB-REP` emits a SecOC-protected `range_verdict` and `uwb_range` to `ECU-IF-DKEY` (for certificate/certificate-status combination) and to `ECU-BD-PEPS` (for passive unlock and start permission). Replayed frames, impossible anchor geometry, STS mismatch, early CIR ghost peaks and anchor desynchronisation force **fail-deny** with gPTP-stamped security events forwarded to `ECU-SY-SOC` [R9][R10][R14]. `ECU-IF-DKEY` retains the drive-permission inhibit gate; `ECU-BD-PEPS` retains the immobiliser/actuator authority under UN R116 Part IV / UN R162, while UN R116 paragraph 1.9 explicitly excludes radio transmission frequencies, so UWB secure ranging is an ISO/SAE 21434 TARA countermeasure and **not** an immobiliser radio type approval [R4][R5].

**Safety and security objectives are kept separate.** Anchor radio and geometry are QM with an ASIL-B *(illustrative pending OEM HARA)* drive-permission inhibit interface decomposed to `ECU-IF-DKEY` / `ECU-BD-PEPS`; a latent anchor fault that causes a false proximity grant is a security/TARA concern, whereas an unintended inhibit caused by RF coexistence without internal fault is an ISO 21448:2022 SOTIF trigger condition with NFC or physical-key recovery [R12][R16]. Mechanical key fallback and NFC low-battery backup remain outside `ECU-IF-UWB` ownership and are retained by `ECU-IF-DKEY` / `ECU-BD-PEPS` [R1][R4].

Four concrete SWCs are derived for the anchor cluster:

| SWC | Role | Partition | Objective *(illustrative)* |
|---|---|---|---|
| `SWC-IF-UWB-STS` | HRP STS correlation, CIR first-path extraction, ghost-peak / distance-reduction screening and ToF/AoA estimation | Anchor-edge real-time DSP partition | TARA anti-relay / anti-distance-reduction |
| `SWC-IF-UWB-GEO` | Multi-anchor timebase alignment, trilateration/AoA fusion, zone-bound and geometry-plausibility checks | `ZCU-FL` ranging master | Ranging integrity / SOTIF trigger supervision |
| `SWC-IF-UWB-SESS` | CCC R3 ranging-session scheduling, URSK/IRS key lifecycle (<= 12 h [R2]), HSM-backed rolling counter and anti-replay | HSM / secure-element partition | TARA key protection / freshness |
| `SWC-IF-UWB-REP` | SecOC `range_verdict` reporting to `ECU-IF-DKEY` and `ECU-BD-PEPS`, anchor health/DTC, `0x31` calibration and gPTP security events | QM comms + ASIL-B *(illustrative)* interface gate | Interface integrity / diagnostics / logging |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-UWB` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** Anchor cluster is QM radio with ASIL-B *(illustrative)* inhibit interface owned by `ECU-IF-DKEY` / `ECU-BD-PEPS`; no actuator loop | Would activate only if a hard real-time ASIL-D physical access interlock moved onto the anchor cluster *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **PASS — decisive.** Four to eight distributed anchors, coax/rim harness feeds, low-power anchor eFuses and LIN wake terminate at the four zonal rims | Catalogue placement; D5 web evidence §1.6; D4 web evidence §1 |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — proxy only.** `HPC-CENTRAL` mediates PKI/OTA server channels; anchor geometry fusion and CIR/STS screening stay on `ZCU-FL` master | CCC R3 server-to-server trust [R1]; D5 domain §5.10 |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **PASS — supervisor.** Secure-element ranging-key storage, independent anchor sync clock, tamper/brown-out supervision and SecOC freshness counter | ISO 26262-9:2018 Clause 6–7 [R12]; UN R155 M11 key storage [R10] |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** No certified legacy UWB black box is carried forward | Would activate if a supplier-sealed certified ranging ASIC/ECU were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-FL` ranging master + distributed UWB anchor edge nodes on `ZCU-FL` / `ZCU-FR` / `ZCU-RL` / `ZCU-RR`; `ECU-SY-HSM` holds ranging secrets; `ECU-SY-PKI` mediated via `HPC-CENTRAL` | D5 GAP-D5-11; D4 G-06 |
| SoC class | IEEE 802.15.4z HRP UWB transceiver/anchor SoC (>500 MHz bandwidth, pulses typically <2 ns [R6]), secure element / HSM, sync-distribution front-end *(illustrative selection, not a mandated part number)* | [R3][R6]; *(illustrative)* |
| Software stack | AUTOSAR CP anchor-edge runnables and `ara::com` SOME/IP over 100/1000BASE-T1 (10BASE-T1S rim option *(assumption)*), SecOC MAC/freshness, gPTP time base, UDS ISO 14229-1:2026 over CAN FD / DoIP gateway, TLS 1.3 mediated PKI channel | [R13][R14][R19]; D5 domain §3.5 |
| External / internal interfaces | IEEE 802.15.4z HRP UWB over-the-air with CCC R3 STS [R1][R3]; `range_verdict` / `uwb_range` / `anchor_health` to `ECU-IF-DKEY` and `ECU-BD-PEPS`; `ranging_key` from `ECU-SY-HSM`; `power_mode` / `shed_level` from `ECU-IF-CDC`; LIN wake pulse from `ZCU-FL` [R17]; security events to `ECU-SY-SOC` | D5 domain §5.10; D4 web evidence §4 |
| Supply voltage | 9–16 V nominal LV rail with stay-alive supply retained through cranking dip to 2.8 V for 15 ms *(assumption, ISO 16750-2 example)*; per-anchor eFuse and brown-out monitored | [R18]; *(assumption)* |
| Electrical power | Parked quiescent target < 100 µA per 12 V ECU *(sourced OEM target)*; periodic UWB ranging burst period 20–100 ms *(illustrative)* budgeted separately from static sleep; active anchor TX burst 3–12 W peak *(illustrative / assumption)* | [R6] *(sourced target)*; D4 G-01; *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 degC *(assumption)*; UWB PA and secure element derate before tamper/brown-out fault *(assumption)* | Domain §3.8 *(assumption)* |
| EMC / environment | UN R10 07-series vehicle/ESA EMC immunity (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m); manufacturer publishes paragraph 3.1.8 RF-band, power-level and antenna-position statement; no false proximity grant under BCI injection | [R15]; D5 web evidence §1.8 and §2 |
| Timing envelope | Anchor sync error < 0.5 ns *(assumption)*; CIR/STS screening plus geometry fusion < 60 ms *(illustrative)*; SecOC `range_verdict` issuance < 40 ms *(illustrative)*; fail-deny asserted immediately on invalid CIR/STS | *(illustrative / assumption)* pending OEM calibration |
| FFI / safety allocation | QM radio/geometry with ASIL-B(B) *(illustrative)* interface to drive-permission inhibit; MMU/IOMPU and MACsec/VLAN contain QM anchor guests; ISO 26262-9 Clause 6–7 FFI and dependent-failure evidence mandatory | [R12]; *(illustrative pending OEM HARA/TARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-UWB` content | Supporting allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Four-anchor geometry (front, rear, two cabin) with approach/cabin zone bounds *(assumption)* | NFC backup and physical key retained by `ECU-IF-DKEY` / `ECU-BD-PEPS` | Reduced anchor BOM; single-zone cabin bound calibration |
| `VAR-PSUV-001` (premium SUV) | Six-to-eight-anchor geometry with trunk and location-aware cabin zones *(assumption)* | Full D5 digital-key feature set | Multi-zone trilateration and AoA calibration per bumper/pillar |
| `VAR-CVAN-001` (commercial van) | Six-anchor geometry with extended cargo-side bounds and fleet key revocation support *(assumption)* | Fleet PKI revocation via `ECU-SY-PKI`; convenience features reduced | Larger cab/cargo geometry; regional RF variant coding |

Variant coding and anchor calibration constants are written only under authenticated `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy tools) `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R11][R13]; A/B activation is rejected while any ranging-integrity or security fault is latched *(assumption policy)*.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-UWB-01` | Authenticated handset approaches vehicle with valid CCC R3 ranging key | `SESS`, `STS`, `GEO`, `REP`, `ECU-IF-DKEY`, `ECU-BD-PEPS` | HRP STS ranging across >= 3 anchors; CIR plausibility and geometry pass; SecOC `range_verdict` enables approach-zone unlock | `FR-IF-005`, `SEC-IF-003`, `UC-IF-006` |
| `UC-IF-UWB-02` | Attacker injects early CIR peak to shorten measured distance (ghost-peak distance reduction) | `STS`, `GEO`, `REP`, `ECU-SY-SOC` | Leading-edge/STS consistency check rejects early peak; no `range_verdict` grant; `B2422` and gPTP-stamped security event | `SEC-IF-003`, `DIAG-IF-004`, D4 G-06 |
| `UC-IF-UWB-03` | Attacker replays a recorded valid STS/CIR burst or relays a handset signal | `SESS`, `STS`, `REP`, `ECU-IF-DKEY` | Rolling counter and session freshness fail; fail-deny `range_verdict`; event logged | `FR-IF-005`, `SEC-IF-003` |
| `UC-IF-UWB-04` | Driver inside cabin requests engine start | `GEO`, `STS`, `REP`, `ECU-IF-DKEY`, `ECU-BD-PEPS`, `ECU-PT-VCU` | Cabin zone bound verified from >= 3 interior/nearby anchors; `ECU-IF-DKEY` inhibit gate opens only with valid certificate and token | `SAF-IF-005`, `UC-IF-006` |
| `UC-IF-UWB-05` | Anchor coax cut, antenna obstruction, or anchor sync loss | `GEO`, `REP`, `ECU-SY-DEM`, `ECU-IF-DKEY` | Faulty anchor excluded from geometry if redundancy remains *(assumption)*; `B2423`/`B2424` latched; NFC/physical-key fallback preserved | `DIAG-IF-002`, `SOTIF` |
| `UC-IF-UWB-06` | Ranging key reaches 12 h lifetime or handset key is revoked | `SESS`, `ECU-IF-DKEY`, `ECU-SY-HSM`, `ECU-SY-PKI` | Ranging session refused; URSK destruction and fresh BLE authentication required | CCC R3 [R2]; `SEC-IF-003` |
| `UC-IF-UWB-07` | Workshop anchor calibration or forensic retrieval | `STS`, `GEO`, `REP`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` | `0x29`/`0x27` precedes `0x31` ranging calibration; routine aborts in active drive state *(assumption)*; `0x85` never masks ranging-integrity or security events | `DIAG-IF-001`, `DIAG-IF-004` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-UWB-F01` | Functional | Execute IEEE 802.15.4z HRP secure ranging with CCC R3 STS across distributed anchors, validate CIR first-path integrity and fusion geometry, and emit `range_verdict` only when distance bound and zone are satisfied | `FR-IF-005`; CCC R3.0 [R1][R3]; D4 G-06 | ATP golden-vector ranging and zone-boundary bench test | `ECU-IF-UWB`, `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-UWB-F02` | Functional | Detect physical-layer distance-reduction (early CIR / ghost peak) and STS mismatch, reject the affected measurement before distance fusion, and report `B2422` with anchor ID and CIR metrics *(assumption telemetry set)* | D4 G-06; IEEE 2024 HRP UWB security [R8] | ATP distance-reduction injection campaign with calibrated attack bench | `ECU-IF-UWB`, `ECU-SY-SOC` |
| `REQ-IF-UWB-F03` | Functional | Exclude a failed or desynchronised anchor from the ranging geometry while redundancy remains and fail-deny if the minimum anchor quorum *(assumption: 3)* is not met; preserve NFC and physical-key fallback | D4 G-06; CCC R3 NFC backup [R1]; *(assumption quorum)* | ATP anchor-line-cut and quorum-loss fault test | `ECU-IF-UWB`, `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-UWB-P01` | Performance / timing | Anchor sync error < 0.5 ns *(assumption)*; CIR/STS screening and multi-anchor geometry fusion < 60 ms *(illustrative)*; SecOC `range_verdict` issuance < 40 ms *(illustrative)* | *(assumption / illustrative)* pending OEM geometry calibration | STP worst-case anchor-load HIL latency and sync campaign | `ECU-IF-UWB`, `ECU-IF-DKEY` |
| `REQ-IF-UWB-P02` | Performance / timing | Unobstructed ToF ranging accuracy near ±2 mm *(sourced disclosure value, not a serial-production requirement)*; zone classification stable under calibrated multipath with documented false-accept and false-reject rates *(assumption targets)* | EP2800068 A2 [R7]; *(assumption)* | STP anechoic-chamber and vehicle multipath ranging campaign | `ECU-IF-UWB`, `ECU-BD-PEPS` |
| `REQ-IF-UWB-P03` | Performance / timing | Enforce the <= 12 h UWB ranging-key lifetime derived from the CCC handshake; periodic ranging burst period 20–100 ms *(illustrative)*; gPTP-stamped security event captured within 50 ms *(illustrative)* | CCC whitepaper [R2]; Keysight PEPS test [R6]; *(illustrative)* | STP expired-key, revoked-key and event-timestamp test | `ECU-IF-UWB`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-UWB-S01` | Safety (ISO 26262) | HARA-driven drive-permission inhibit *(illustrative ASIL-B pending OEM HARA, allocated to `ECU-IF-DKEY` / `ECU-BD-PEPS`)* shall not be defeated by a single-point fault in anchor supervision; `range_verdict` carries SecOC MAC, rolling counter and deadline supervision, with fail-deny on any non-OK verdict | ISO 26262-9:2018 Clause 5.4.9, Clause 6–7 [R12]; D5 GAP-D5-03 | HAZ HARA/FTA/FMEDA/DFA plus STP fault-injection campaign | `ECU-IF-UWB`, `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-UWB-S02` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF analysis shall cover unintended inhibit from UWB anchor occlusion, body shielding or RF coexistence without internal fault, with documented NFC or physical-key recovery path *(assumption)* | ISO 21448:2022 [R16]; D4 G-06 | STP SOTIF hazard analysis and RF-coexistence campaign | `ECU-IF-UWB`, `ECU-IF-DKEY` |
| `REQ-IF-UWB-S03` | Safety (ISO 26262) | Ranging-master and rim-anchor power/clock supplies shall be supervised with independent brown-out and sync-loss detection; loss of supervision forces fail-deny and `B2423` / `U2103` without partial zone grant | ISO 26262-9:2018 [R12]; *(illustrative pending OEM HARA)* | STP supply-dip, clock-drift and sync-loss injection | `ECU-IF-UWB`, `ECU-EN-PWR` |
| `REQ-IF-UWB-SEC01` | Security (ISO/SAE 21434 / UN R155) | URSK/IRS ranging secrets reside in secure element / HSM and never leave in plaintext; STS integrity, CIR plausibility, rolling counters and session freshness mitigate relay, replay, rogue anchor and distance-reduction attacks; TARA explicitly separates UWB radio from UN R116/R162 immobiliser type approval | `SEC-IF-003`; CCC R3 [R1][R2]; UN R155 M11 [R10]; ISO/SAE 21434 Clause 15 [R9]; UN R116 para 1.9 [R4] | STP relay/release/replay/rogue-anchor penetration test with HSM tamper | `ECU-IF-UWB`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-UWB-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone traffic between rim anchors and ranging master protected by MACsec (IEEE 802.1AE) with MKA and VLAN separation; SecOC MAC and freshness counter on `range_verdict`; anomalous SOME/IP offers quarantined and logged | UN R155 [R10]; AUTOSAR SecOC [R14]; AUTOSAR R26-11 [R19] | STP rogue service-offer and MAC-forgery rejection test | `ECU-IF-UWB`, `ECU-NW-FW`, `ECU-IF-DKEY` |
| `REQ-IF-UWB-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` Authentication (APCE or ACR) or `0x27` SecurityAccess precedes `0x2E` anchor calibration coding or `0x31` ranging calibration; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | `SEC-IF-005`; ISO 14229-1:2026 §9.4 and §9.6 [R13]; UN R155 M11 [R10] | STP unauthorized-write rejection and audit-log readback | `ECU-IF-UWB`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-UWB-D01` | Diagnostics (UDS / DoIP / SOVD) | UDS ISO 14229-1:2026 services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` supported over CAN FD / DoIP gateway; SOVD translation where AP gateway is present | `DIAG-IF-001`; [R13][R19] | ITP UDS session/security transition and SOVD authorization test | `ECU-IF-UWB`, `ECU-NW-DIAG` |
| `REQ-IF-UWB-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `B2421`, `B2422`, `B2423`, `B2424`, `B2410`, `U0100`, `U2103`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and RXSWIN DID readable via standard OBD/DoIP/UDS; occurrence/ageing counters and gPTP-stamped snapshot of `anchor_id`, `cir_peak_ratio`, `sync_error` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; UN R156 7.2.1.2.2 [R11] | ITP fault-latch, snapshot and RXSWIN readback | `ECU-IF-UWB`, `ECU-SY-DEM` |
| `REQ-IF-UWB-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for per-anchor CIR/ToF calibration and STS self-test aborts when safety-relevant drive state is active *(assumption)*; `0x85` never suppresses ranging-integrity or security events | `DIAG-IF-004` *(assumption)*; [R13] | ITP routine-abort and negative-response test | `ECU-IF-UWB`, `ECU-SY-DCM` |
| `REQ-IF-UWB-V01` | Configuration / variant | Anchor count, vehicle geometry constants, zone bounds and AoA calibration follow §1.4 for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`; disabled anchors are power-gated and excluded from geometry, not merely hidden *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant BOM, anchor map and zone-boundary audit | `ECU-IF-UWB` |
| `REQ-IF-UWB-V02` | Configuration / variant | Variant coding, anchor calibration and VIN binding written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R11]; [R13] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-UWB`, `ECU-SY-UCM` |
| `REQ-IF-UWB-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched ranging-integrity or security fault; signed verification and rollback preserve HSM binding and fail-deny safe state | `SEC-IF-004`; UN R156 [R11]; AUTOSAR UCM [R19] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-UWB`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-UWB-I01` | Interface | Over-the-air ranging uses IEEE 802.15.4z HRP with CCC R3 STS [R1][R3]; BLE authentication remains with `ECU-IF-DKEY` and NFC/physical-key fallback with `ECU-IF-DKEY` / `ECU-BD-PEPS`; `range_verdict` and `uwb_range` follow the D5 signal dictionary | `IF-IF-002`; [R1][R2] | ITP ranging golden vectors, STS validation and zone-handoff test | `ECU-IF-UWB`, `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-UWB-I02` | Interface | `range_verdict` to `ECU-IF-DKEY` and `ECU-BD-PEPS` uses SecOC MAC with rolling freshness counter; `power_mode` and `shed_level` arrive E2E-protected from `ECU-IF-CDC`; unit `m` for `uwb_range` and `ns` for `sync_error` *(assumption)* | `IF-IF-002`, `IF-IF-005` *(assumption)*; [R14] | ITP SecOC golden vectors and unit/sign-convention audit | `ECU-IF-UWB`, `ECU-IF-CDC`, `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-UWB-I03` | Interface | Big-endian multi-byte SOME/IP payloads *(assumption)*; gPTP time base for CIR/sync snapshots and security events; LIN wake pulse 250 µs–5 ms *(normative)* and wake qualification 10 ms *(illustrative)* on rim anchor bus | `IF-IF-005` *(assumption)*; LIN 2.2A [R17]; UN R10 paragraph 3.1.8 [R15] | ITP byte-order, time-sync, LIN-wake and RF-statement audit | `ECU-IF-UWB`, `ECU-NW-TSYNC`, `ZCU-FL` |
| `REQ-IF-UWB-E01` | Environmental / EMC / thermal / power | UN R10 07-series vehicle/ESA EMC immunity and emissions, including 30 V/m over > 90 % of 20–2000 MHz (min 25 V/m) and 10 V/m over > 90 % of 2000–6000 MHz (min 8 V/m), plus ISO 16750 / LV 124 load-dump and cold-crank ride-through; no false proximity grant under BCI injection | `ENV-IF-001`; [R15][R18]; D5 web evidence §2 | STP BCI 20 MHz–6 GHz, load-dump and false-grant bench test | `ECU-IF-UWB` |
| `REQ-IF-UWB-E02` | Environmental / EMC / thermal / power | Parked quiescent < 100 µA per 12 V ECU *(sourced OEM target)*; periodic UWB ranging burst 20–100 ms *(illustrative)* budgeted separately from static sleep; active anchor TX burst 3–12 W peak *(illustrative / assumption)*; secure-element tamper and brown-out monitored | `ENV-IF-003`, `ENV-IF-004`; [R6] *(sourced target)*; D4 G-01 | STP quiescent-current, burst-duty-cycle, TX-power and tamper test | `ECU-IF-UWB`, `ECU-EN-PWR` |
| `REQ-IF-UWB-E03` | Environmental / EMC / thermal / power | Under crank dip or shedding, anchor cluster wake is retained with cluster safety surfaces and eCall while RSE → amplifier → Wi-Fi are shed first *(assumption order)*; periodic ranging suspended during dip and resumed with fresh session keys | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and retained-wake audit | `ECU-IF-UWB`, `ECU-EN-PWR`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-UWB-001` | Domain charter: distributed UWB anchor cluster with CIR/STS integrity, geometry fusion and separated TARA anti-relay vs HARA inhibit boundary; no immobiliser type-approval claim | `ATP-IF-UWB-DOM-001` | Architecture, regulatory scope and variant anchor-matrix review against `UC-IF-UWB-01`–`07` | `ECU-IF-UWB` |
| `SYS.1` | `SYS1-IF-UWB-002` | Vehicle-level `FR-IF-005` / `SEC-IF-003` distance-bound access goal, ASIL-B *(illustrative)* inhibit interface allocation, UN R155 CSMS/TARA [R9][R10], UN R116 para 1.9 boundary [R4], UN R10 07 series [R15] | `ATP-IF-UWB-SYS1-002` | Authorisation matrix, negative grant test and RF-statement review | `ECU-IF-UWB`, `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `HAZ` | `HAZ-IF-UWB-003` | HARA/SOTIF/TARA hazards: ghost-peak distance reduction, STS forgery, replay/relay, rogue anchor, anchor desync/line cut, unintended inhibit from occlusion or RF coexistence, URSK extraction | `STP-IF-UWB-HAZ-003` | HARA/FTA/FMEDA/DFA, ISO 21448:2022 SOTIF and ISO/SAE 21434 TARA review [R9][R12][R16] | `ECU-IF-UWB` |
| `SYS.2` | `SYS2-IF-UWB-004` | TSR/FTTI allocation, G2+G4 host placement, anchor quorum *(assumption: 3)*, timebase/sync architecture, HSM key boundary, SecOC `range_verdict` handoff and shed-retention order *(illustrative)* | `STP-IF-UWB-SYS2-004` | Relay/ghost-peak injection, anchor-cut quorum, HSM tamper, crank dip and shed audit | `ECU-IF-UWB`, `ZCU-FL` |
| `HWE` | `HWE-IF-UWB-005` | IEEE 802.15.4z HRP UWB anchor transceivers, antenna/coax front-end, sync-distribution network, secure element / HSM, per-anchor eFuse and tamper/brown-out sensors | `STP-IF-UWB-HWE-005` | Anchor line cut, antenna mismatch, sync drift, tamper and BCI immunity bench | `ECU-IF-UWB` |
| `SWE.1` | `SWE1-IF-UWB-006` | SSR: CIR/STS validation, distance-reduction screening, zone-bound fusion, <= 12 h URSK lifecycle, SecOC freshness, fail-deny, UCM/RXSWIN and gPTP security logging | `ATP-IF-UWB-SWE1-006` | SSR conformance including ghost peaks, rogue anchors, expired keys and snapshot readback | `ECU-IF-UWB` |
| `SWE.2` | `SWE2-IF-UWB-007` | SWC partitioning (`STS`, `GEO`, `SESS`, `REP`), `ara::com` / SecOC ports, diagnostic server instance, scheduling and per-anchor CIR budgets *(illustrative)* | `ITP-IF-UWB-SWE2-007` | Multi-anchor integration, SecOC golden vectors, E2E gateway and UDS addressing [R13] | `ECU-IF-UWB` |
| `SWE.3` | `SWE3-IF-UWB-008` | Module design: CIR peak-consistency state machine, rolling-counter window, anchor-health exclusion policy, geometry plausibility check and ranging-session scheduler | `UTP-IF-UWB-SWE3-008` | Counter wrap, early-peak boundary, quorum tie and rollback-gate cases | `ECU-IF-UWB` |
| `SWE.4` | `SWE4-IF-UWB-009` | Code-level constructs: static allocation, bounded CIR peak loops, explicit initialization, fail-deny default on any invalid verdict, MISRA C:2025 and CERT C compliance | `UTP-IF-UWB-SWE4-009` | Bit-flip injection, malformed CIR/STS frames and static-analysis clean report | `ECU-IF-UWB` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-UWB-DOM-001` | `DOM` | Domain charter and variant anchor content | CEV/PSUV/CVAN anchor matrix; R116/R162 boundary | `**Status**: Approved` |
| `ATP-IF-UWB-SYS1-002` | `SYS.1` | Distance-bound authorisation matrix, UN R10 RF statement | Negative grant test; RF-statement review | `**Status**: Approved` |
| `ATP-IF-UWB-SWE1-006` | `SWE.1` | SSR conformance and diagnostic behaviour | Ghost-peak verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-UWB-HAZ-003` | `HAZ` | HARA, SOTIF and TARA goal coverage | FTA/FMEDA/DFA; attack-path and SOTIF review | `**Status**: Approved` |
| `STP-IF-UWB-SYS2-004` | `SYS.2` | Anchor topology, HSM, EMC and shedding | Distance reduction; anchor cut; tamper; BCI | `**Status**: Approved` |
| `STP-IF-UWB-HWE-005` | `HWE` | Board-level sync, antenna and stay-alive supervision | Anchor line cut; sync drift; brown-out | `**Status**: Approved` |
| `ITP-IF-UWB-SWE2-007` | `SWE.2` | SWC integration over HRP UWB, SecOC and UDS | Multi-anchor golden vectors; `range_verdict` handoff | `**Status**: Approved` |
| `UTP-IF-UWB-SWE3-008` | `SWE.3` | Module state machines, counter window and CIR check | Early-peak boundary; counter wrap; quorum loss | `**Status**: Approved` |
| `UTP-IF-UWB-SWE4-009` | `SWE.4` | Defensive C units and fail-deny defaults | Bit-flip injection; malformed frames; MISRA/CERT clean | `**Status**: Approved` |

**Implements** directives (status-gate binding for implementation tasks):

- **Implements**: `REQ-IF-UWB-F01`, `REQ-IF-UWB-F02`, `REQ-IF-UWB-SEC01` → `SWC-IF-UWB-STS` (`R_StsCorrelate`, `R_CirPlausibility`, `R_GhostPeakDetect`), `**Status**: Approved`.
- **Implements**: `REQ-IF-UWB-F03`, `REQ-IF-UWB-P01`, `REQ-IF-UWB-S02` → `SWC-IF-UWB-GEO` (`R_SyncAlign`, `R_AnchorQuorum`, `R_ZoneBound`), `**Status**: Approved`.
- **Implements**: `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-SEC03` → `SWC-IF-UWB-SESS` (`R_SessionSchedule`, `R_KeyLifecycle`, `R_FreshnessCheck`), `**Status**: Approved`.
- **Implements**: `REQ-IF-UWB-S01`, `REQ-IF-UWB-S03`, `REQ-IF-UWB-D01`–`D03`, `REQ-IF-UWB-I02` → `SWC-IF-UWB-REP` (`R_SecocVerdict`, `R_AnchorHealth`, `R_CalibrationGate`), `**Status**: Approved`.

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-UWB-001 with ATP-IF-UWB-DOM-001"]
  SYS1["SYS.1 SYS1-IF-UWB-002 with ATP-IF-UWB-SYS1-002"]
  HAZ["HAZ HAZ-IF-UWB-003 with STP-IF-UWB-HAZ-003"]
  SYS2["SYS.2 SYS2-IF-UWB-004 with STP-IF-UWB-SYS2-004"]
  HWE["HWE HWE-IF-UWB-005 with STP-IF-UWB-HWE-005"]
  SWE1["SWE.1 SWE1-IF-UWB-006 with ATP-IF-UWB-SWE1-006"]
  SWE2["SWE.2 SWE2-IF-UWB-007 with ITP-IF-UWB-SWE2-007"]
  SWE3["SWE.3 SWE3-IF-UWB-008 with UTP-IF-UWB-SWE3-008"]
  SWE4["SWE.4 SWE4-IF-UWB-009 with UTP-IF-UWB-SWE4-009"]
  TRACE["Bidirectional traceability matrix and safety assessment"]
  DOM --> SYS1
  SYS1 --> HAZ
  SYS1 --> SYS2
  HAZ --> SWE1
  SYS2 --> HWE
  SYS2 --> SWE1
  HWE --> TRACE
  SWE1 --> SWE2
  SWE2 --> SWE3
  SWE3 --> SWE4
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview

Diagram D1 — `ECU-IF-UWB` system block architecture (traces `SYS2-IF-UWB-004`, `HWE-IF-UWB-005`, `REQ-IF-UWB-F01`, `REQ-IF-UWB-SEC01`):

```mermaid
flowchart LR
  subgraph HANDSET["Authenticated handset and backend trust"]
    PHONE["Mobile device secure element"]
    DKEY["ECU-IF-DKEY BLE auth and token gate"]
    PKI["ECU-SY-PKI and HPC-CENTRAL proxy"]
  end
  subgraph ANCHORS["Distributed UWB anchor edge nodes"]
    A1["Front bumper anchors"]
    A2["Rear bumper anchors"]
    A3["Cabin and pillar anchors"]
    SYNC["Sync distribution and gPTP timebase"]
  end
  subgraph MASTER["ZCU-FL ranging master"]
    SESS["SWC-IF-UWB-SESS"]
    STS["SWC-IF-UWB-STS"]
    GEO["SWC-IF-UWB-GEO"]
    REP["SWC-IF-UWB-REP"]
    HSM["ECU-SY-HSM ranging key store"]
  end
  subgraph VEH["Vehicle consumers"]
    PEPS["ECU-BD-PEPS immobiliser and unlock"]
    CDC["ECU-IF-CDC power_mode and shed_level"]
    SOC["ECU-SY-SOC and ECU-SY-DEM"]
  end
  PHONE -- "BLE authentication" --> DKEY
  PKI --> HSM
  DKEY -- "CCC ranging key derivation" --> HSM
  HSM -- "URSK below 12 h lifetime" --> SESS
  A1 -- "HRP STS and CIR" --> STS
  A2 -- "HRP STS and CIR" --> STS
  A3 -- "HRP STS and CIR" --> STS
  SYNC -- "sync pulse and timestamp" --> GEO
  SESS -- "session and key schedule" --> STS
  STS -- "first-path ToF and AoA verdict" --> GEO
  GEO -- "zone and geometry verdict" --> REP
  REP -- "SecOC range_verdict" --> DKEY
  REP -- "SecOC range_verdict" --> PEPS
  CDC -- "E2E power_mode and shed_level" --> REP
  REP -- "gPTP security and Dem events" --> SOC
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-UWB placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No QM radio with ASIL-B interface illustrative" --> G2{"G2 distributed rim I/O and local power"}
  G2 -- "Yes 4 to 8 anchors across four ZCUs" --> G3{"G3 cross-zone PKI and HPC proxy"}
  G3 -- "PKI mediated by HPC-CENTRAL" --> G4{"G4 independent sync clock and HSM supervision"}
  G4 -- "Yes HSM and anchor clock supervision" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> ZCU["Place on ZCU-FL master plus rim anchors G2 plus G4"]
  G1 -- "Yes future ASIL-D access interlock" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes sealed supplier ranging ECU" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

Diagram D4 — anchor signal path, sync distribution and redundancy topology (traces `REQ-IF-UWB-F03`, `REQ-IF-UWB-S03`):

```mermaid
flowchart LR
  subgraph RIM["Rim anchor power and signal path"]
    EFUSE["Per-anchor eFuse and brown-out monitor"]
    ANC1["Primary anchor set"]
    ANC2["Redundant anchor set"]
    COAX["Coax or 100BASE-T1 link"]
  end
  subgraph MASTER["ZCU-FL master"]
    SYNCGEN["Sync generator and gPTP grandmaster client"]
    FUSE["Geometry fusion and quorum"]
    VERDICT["Fail-deny verdict gate"]
  end
  EFUSE --> ANC1
  EFUSE --> ANC2
  ANC1 -- "CIR and ToF" --> COAX
  ANC2 -- "CIR and ToF" --> COAX
  COAX --> FUSE
  SYNCGEN -- "sync distribution" --> COAX
  SYNCGEN -- "sync_error supervision" --> FUSE
  FUSE --> VERDICT
  VERDICT -- "quorum met and checks pass" --> OK["SecOC range_verdict grant"]
  VERDICT -- "anchor loss or sync drift" --> DENY["Fail-deny and B2423"]
```

| SWC | Primary responsibility | Objective *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-UWB-STS` | STS correlation, CIR first-path extraction, ghost-peak detection, ToF/AoA estimation | TARA anti-relay / anti-distance-reduction | Anchor burst / 20 ms | `R_StsCorrelate`, `R_CirPlausibility`, `R_GhostPeakDetect` |
| `SWC-IF-UWB-GEO` | Anchor timebase alignment, multi-anchor fusion, quorum and zone-bound plausibility | Ranging integrity / SOTIF trigger supervision | Session / 20 ms | `R_SyncAlign`, `R_AnchorQuorum`, `R_ZoneBound` |
| `SWC-IF-UWB-SESS` | CCC R3 ranging-session scheduling, <= 12 h URSK lifecycle [R2], rolling counter and anti-replay | TARA key protection / freshness | Event / 100 ms | `R_SessionSchedule`, `R_KeyLifecycle`, `R_FreshnessCheck` |
| `SWC-IF-UWB-REP` | SecOC `range_verdict` reporting, anchor health/DTC, `0x31` calibration gate, gPTP security events | Interface integrity / diagnostics / logging | Event / 10 ms | `R_SecocVerdict`, `R_AnchorHealth`, `R_CalibrationGate` |

Diagram D5 — operating modes of the anchor cluster (traces `REQ-IF-UWB-E03`, `REQ-IF-UWB-P03`):

```mermaid
stateDiagram-v2
  state "Sleep Keep Alive" as SLEEP_KEEP
  state "Session Setup" as SESSION_SETUP
  state "Ranging Active" as RANGING_ACTIVE
  state "Zone Verified" as ZONE_VERIFIED
  state "Fail Deny" as FAIL_DENY
  state "Shed Retain" as SHED_RETAIN
  state "Calibration Locked" as CAL_LOCKED
  [*] --> SLEEP_KEEP
  SLEEP_KEEP --> SESSION_SETUP: Wake pulse and valid ranging key
  SESSION_SETUP --> RANGING_ACTIVE: Anchors synchronized and session scheduled
  RANGING_ACTIVE --> ZONE_VERIFIED: STS CIR quorum and zone bound pass
  RANGING_ACTIVE --> FAIL_DENY: Ghost peak replay sync drift or quorum loss
  ZONE_VERIFIED --> FAIL_DENY: Freshness or certificate fault
  ZONE_VERIFIED --> SLEEP_KEEP: Session closed
  FAIL_DENY --> SESSION_SETUP: Security event logged and fresh session
  SLEEP_KEEP --> SHED_RETAIN: Crank dip or shed_level
  RANGING_ACTIVE --> SHED_RETAIN: Crank dip suspends ranging
  SHED_RETAIN --> SLEEP_KEEP: Supply restored
  SLEEP_KEEP --> CAL_LOCKED: Authorized diagnostic session in PARK
  CAL_LOCKED --> SLEEP_KEEP: Calibration committed and drive state inactive
```

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-UWB-STS` — HRP STS / CIR Integrity and Ghost-Peak Detection

**Block architecture (Diagram D6).** Traces `REQ-IF-UWB-F01`, `REQ-IF-UWB-F02`, `REQ-IF-UWB-SEC01`.

```mermaid
flowchart LR
  ANC["Anchor HRP I and Q samples"] --> STSC["R_StsCorrelate STS match"]
  KEY["URSK from SESS"] --> STSC
  STSC --> CIR["R_CirPlausibility first path"]
  CIR --> GHOST["R_GhostPeakDetect early peak screen"]
  GHOST -- "plausible" --> TOF["ToF and AoA estimate to GEO"]
  GHOST -- "early peak or STS mismatch" --> DENY["Reject frame and latch B2422"]
  DENY --> SOC["ECU-SY-SOC gPTP event"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-UWB-F02`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-S02`.

```mermaid
flowchart TD
  FRM["Anchor CIR burst received"] --> STS{"STS correlation above threshold illustrative"}
  STS -- "No" --> DENY["Reject and latch B2422"]
  STS -- "Yes" --> EARLY{"Early leading peak ratio abnormal assumption"}
  EARLY -- "Yes" --> DENY
  EARLY -- "No" --> PWR{"CIR energy and AoA consistent with anchor profile"}
  PWR -- "No" --> DENY
  PWR -- "Yes" --> PASS["Forward ToF and CIR metrics to GEO"]
  DENY --> SOC["gPTP stamped security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** Distance-reduction ghost-peak rejection (traces `UC-IF-UWB-02`).

```mermaid
sequenceDiagram
  participant PHONE as Handset secure element
  participant ANC as Distributed UWB anchors
  participant SESS as SWC-IF-UWB-SESS
  participant STS as SWC-IF-UWB-STS
  participant REP as SWC-IF-UWB-REP
  SESS->>PHONE: HRP STS ranging slot with active URSK
  PHONE-->>ANC: STS response plus injected early peak
  ANC->>STS: CIR samples and STS correlation
  STS->>STS: Early-peak and STS mismatch screen fails
  STS--xREP: Deny distance metric and assert fail-deny
  REP->>REP: Latch B2422 and send gPTP event
```

**State machine (Diagram D9).** Traces `REQ-IF-UWB-F01`, `REQ-IF-UWB-F02`.

```mermaid
stateDiagram-v2
  state "CIR Idle" as CIR_IDLE
  state "Correlating STS" as CORRELATING
  state "CIR Plausible" as CIR_PASS
  state "Ghost Peak Reject" as GHOST_REJECT
  [*] --> CIR_IDLE
  CIR_IDLE --> CORRELATING: Ranging slot and URSK active
  CORRELATING --> CIR_PASS: STS and first-path checks pass
  CORRELATING --> GHOST_REJECT: Early peak or STS mismatch
  CIR_PASS --> CIR_IDLE: Metrics forwarded to GEO
  GHOST_REJECT --> CIR_IDLE: B2422 logged and fresh burst
```

**Inputs / outputs.** `CH_AnchorCir` (HRP I/Q and CIR), `CH_Ursk` (from `SESS`, <= 12 h lifetime [R2]), `CH_ToFMetrics` (out to `GEO`), `CH_SecEvent` (out to `REP`). DTCs `B2422`, `B2421`, `U3000` *(illustrative)*; `0x31` CIR self-test requires `0x29`/`0x27` and aborts in drive state *(assumption)*.

MISRA C:2025 / CERT C-oriented guard fragment for `R_GhostPeakDetect` (defensive C snippet, traces `SWE4-IF-UWB-009`):

```c
/* Bounded CIR first-path screen; no dynamic allocation, single exit. */
#include <stdint.h>
#include <stdbool.h>

#define UWB_CIR_MAX_BINS 64U

bool Uwb_CirFirstPathOk(const uint16_t *cir_energy,
                        uint16_t count,
                        uint16_t sts_peak_bin,
                        uint16_t max_early_delta)
{
    bool ok = false;
    uint16_t idx;
    uint32_t early_sum = 0U;
    uint32_t main_sum = 0U;

    if ((cir_energy != NULL) && (count > 0U) && (count <= UWB_CIR_MAX_BINS) &&
        (sts_peak_bin < count))
    {
        for (idx = 0U; idx < count; ++idx)
        {
            if (idx < sts_peak_bin)
            {
                /* Early energy before the STS-correlated peak is bounded. */
                if ((sts_peak_bin - idx) > max_early_delta)
                {
                    early_sum += (uint32_t)cir_energy[idx];
                }
            }
            else
            {
                main_sum += (uint32_t)cir_energy[idx];
            }
        }
        /* Fail-deny by default; ratio threshold is an assumption pending calibration. */
        ok = (main_sum > 0U) && (early_sum <= (main_sum / 8U));
    }
    return ok;
}
```

### 5.2 `SWC-IF-UWB-GEO` — Anchor Sync, Geometry Fusion and Zone Bound

**Block architecture (Diagram D10).** Traces `REQ-IF-UWB-F01`, `REQ-IF-UWB-F03`, `REQ-IF-UWB-P01`.

```mermaid
flowchart LR
  SYNC["Sync distribution and gPTP"] --> SA["R_SyncAlign"]
  TOF["ToF and AoA metrics from STS"] --> QU["R_AnchorQuorum"]
  CAL["Stored anchor geometry calibration"] --> QU
  SA --> QU
  QU -- "quorum met" --> ZB["R_ZoneBound trilateration"]
  QU -- "sync loss or anchor cut" --> EX["Exclude anchor or fail-deny B2423"]
  ZB -- "zone pass" --> REP["SWC-IF-UWB-REP"]
  ZB -- "geometry implausible" --> DENY["Fail-deny B2421"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-UWB-F03`, `REQ-IF-UWB-S02`, `REQ-IF-UWB-S03`.

```mermaid
flowchart TD
  SYNC{"Sync error below limit assumption"} -->|"No"| DENY["Fail deny and latch B2423"]
  SYNC -- "Yes" --> QUORUM{"Usable anchors at least quorum assumption"}
  QUORUM -- "No" --> DENY
  QUORUM -- "Yes" --> GEO{"Trilateration residual within calibrated bound assumption"}
  GEO -- "No" --> DENY2["Fail deny and latch B2421"]
  GEO -- "Yes" --> ZONE{"Distance within active zone bound"}
  ZONE -- "No" --> NOGRANT["No zone grant and stay silent"]
  ZONE -- "Yes" --> PASS["Forward zone verdict and uwb_range to REP"]
  DENY --> SOC["gPTP event to ECU-SY-SOC"]
  DENY2 --> SOC
```

**Sequence diagram (Diagram D12).** Anchor line cut with quorum recovery (traces `UC-IF-UWB-05`).

```mermaid
sequenceDiagram
  participant ANC as Rim anchor set
  participant GEO as SWC-IF-UWB-GEO
  participant REP as SWC-IF-UWB-REP
  participant DEM as ECU-SY-DEM
  ANC->>GEO: ToF and sync timestamp from active anchors
  ANC--xGEO: Rear-left anchor line cut
  GEO->>GEO: Exclude faulty anchor and recompute residual
  GEO->>REP: Reduced-anchor verdict if quorum holds
  GEO->>DEM: B2424 anchor line fault with gPTP snapshot
  Note over GEO,REP: Below quorum forces fail-deny and preserves NFC fallback
```

**State machine (Diagram D13).** Traces `REQ-IF-UWB-F03`, `REQ-IF-UWB-S02`.

```mermaid
stateDiagram-v2
  state "Geometry Idle" as GEO_IDLE
  state "Sync Aligning" as SYNC_ALIGN
  state "Quorum Valid" as QUORUM_OK
  state "Degraded Geometry" as DEGRADED
  state "No Quorum" as NO_QUORUM
  [*] --> GEO_IDLE
  GEO_IDLE --> SYNC_ALIGN: Session start
  SYNC_ALIGN --> QUORUM_OK: Sync and full anchor set valid
  QUORUM_OK --> DEGRADED: One anchor excluded assumption
  QUORUM_OK --> NO_QUORUM: Sync loss or quorum breach
  DEGRADED --> QUORUM_OK: Anchor restored
  DEGRADED --> NO_QUORUM: Additional anchor loss
  NO_QUORUM --> GEO_IDLE: Fail-deny logged and fresh session
```

**Inputs / outputs.** `CH_SyncTimestamp` (gPTP/sync distribution), `CH_ToFMetrics` (from `STS`), `CH_AnchorCal` (dual-bank calibration), `CH_ZoneVerdict` (out to `REP`), `CH_AnchorHealth` (out to `REP`). DTCs `B2423`, `B2424`, `B2421`, `U2103` *(illustrative)*; calibration constants written only under authenticated `0x2E` [R13].

### 5.3 `SWC-IF-UWB-SESS` — Ranging Session, URSK Lifecycle and Anti-Replay

**Block architecture (Diagram D14).** Traces `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-SEC03`.

```mermaid
flowchart LR
  HSM["ECU-SY-HSM URSK and IRS store"] --> KL["R_KeyLifecycle 12 h max"]
  DKEY["ECU-IF-DKEY BLE handshake"] --> KL
  PKI["ECU-SY-PKI revocation status"] --> KL
  KL --> SC["R_SessionSchedule anchor slots"]
  SC --> FC["R_FreshnessCheck rolling counter"]
  FC -- "fresh" --> STS["SWC-IF-UWB-STS"]
  FC -- "replay or expired key" --> DENY["Abort session and latch B2410"]
  DENY --> SOC["ECU-SY-SOC gPTP event"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-SEC03`.

```mermaid
flowchart TD
  REQ["Ranging session request"] --> HSM{"HSM tamper and brown-out ok"}
  HSM -- "No" --> DENY["Destroy URSK and latch B2410"]
  HSM -- "Yes" --> AGE{"URSK age below 12 h and not revoked"}
  AGE -- "No" --> REDERIVE["Reject and require fresh BLE handshake"]
  AGE -- "Yes" --> CNT{"Rolling counter inside window assumption"}
  CNT -- "No" --> DENY
  CNT -- "Yes" --> SCHED["Schedule anchor slots and issue session nonce"]
  DENY --> SOC["gPTP security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D16).** Ranging-key expiry and revocation (traces `UC-IF-UWB-06`).

```mermaid
sequenceDiagram
  participant PKI as ECU-SY-PKI
  participant HSM as ECU-SY-HSM
  participant SESS as SWC-IF-UWB-SESS
  participant STS as SWC-IF-UWB-STS
  participant REP as SWC-IF-UWB-REP
  PKI->>HSM: Revocation status and key destruction command
  HSM->>SESS: Invalidate active URSK
  SESS--xSTS: Stop anchor ranging slots
  SESS->>REP: Force fail-deny range_verdict
  Note over HSM,SESS: 12 h maximum ranging-key lifetime enforced
```

**State machine (Diagram D17).** Traces `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`.

```mermaid
stateDiagram-v2
  state "Session Idle" as SESS_IDLE
  state "Key Active" as KEY_ACTIVE
  state "Ranging Scheduled" as SCHEDULED
  state "Key Expired" as KEY_EXPIRED
  state "Key Revoked" as KEY_REVOKED
  [*] --> SESS_IDLE
  SESS_IDLE --> KEY_ACTIVE: CCC handshake key derived in HSM
  KEY_ACTIVE --> SCHEDULED: Anchor slots and nonce issued
  SCHEDULED --> KEY_ACTIVE: Session closed with valid counter
  KEY_ACTIVE --> KEY_EXPIRED: 12 h lifetime reached
  KEY_ACTIVE --> KEY_REVOKED: Revocation or HSM tamper
  KEY_REVOKED --> SESS_IDLE: Key destruction and re-provisioning
  KEY_EXPIRED --> SESS_IDLE: Key destruction and fresh handshake
```

**Inputs / outputs.** `CH_HandshakeKey` (from `ECU-IF-DKEY`), `CH_PkiStatus`, `CH_HsmStatus`, `CH_SessionNonce` (out to `STS`), `CH_RangingKey` (out to `STS` via HSM), `CH_SecEvent` (out to `REP`). DTCs `B2410`, `B1342`, `U0100` *(illustrative)*; `0x29` APCE/ACR precedes diagnostic writes [R13].

### 5.4 `SWC-IF-UWB-REP` — SecOC Verdict, Diagnostics and Calibration Gate

**Block architecture (Diagram D18).** Traces `REQ-IF-UWB-S01`, `REQ-IF-UWB-D01`–`D03`, `REQ-IF-UWB-I02`.

```mermaid
flowchart LR
  ZONE["Zone verdict from GEO"] --> VG["R_SecocVerdict MAC and counter"]
  HEALTH["Anchor health from GEO and STS"] --> AH["R_AnchorHealth"]
  STATE["E2E power_mode and drive_state"] --> CG["R_CalibrationGate"]
  AUTH["0x29 or 0x27 authorization"] --> CG
  VG -- "grant or fail deny" --> DKEY["ECU-IF-DKEY and ECU-BD-PEPS"]
  VG -- "fail deny" --> DEM["B2421 B2422 B2423"]
  CG -- "0x31 routine" --> CAL["Anchor CIR and ToF calibration"]
  CG -- "drive active" --> NRC["Negative response and abort"]
  AH --> SOC["ECU-SY-SOC and ECU-SY-DEM"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-UWB-S01`, `REQ-IF-UWB-D03`.

```mermaid
flowchart TD
  VERDICT["Zone verdict received"] --> OK{"All inputs pass and SecOC fresh"}
  OK -- "No" --> DENY["Emit fail-deny verdict and latch DFC"]
  OK -- "Yes" --> GRANT["Emit SecOC range_verdict grant"]
  REQ31["0x31 calibration request"] --> AUTH{"0x29 or 0x27 passed and PARK state"}
  AUTH -- "No" --> NRC["Negative response and no calibration"]
  AUTH -- "Yes" --> CAL["Run bounded anchor calibration"]
  DENY --> SOC["gPTP event and Dem snapshot"]
```

**Sequence diagram (Diagram D20).** Authorised passive entry and diagnostic calibration (traces `UC-IF-UWB-01`, `UC-IF-UWB-07`).

```mermaid
sequenceDiagram
  participant DKEY as ECU-IF-DKEY
  participant SESS as SWC-IF-UWB-SESS
  participant GEO as SWC-IF-UWB-GEO
  participant REP as SWC-IF-UWB-REP
  participant PEPS as ECU-BD-PEPS
  DKEY->>SESS: Valid URSK and session trigger
  SESS->>GEO: Scheduled HRP STS slots
  GEO->>REP: Zone pass and uwb_range below bound
  REP->>PEPS: SecOC range_verdict with freshness counter
  PEPS-->>REP: Unlock granted subject to DKEY token
  Note over REP,PEPS: Diagnostic 0x31 is rejected while drive state is active
```

**State machine (Diagram D21).** Traces `REQ-IF-UWB-S01`, `REQ-IF-UWB-D03`.

```mermaid
stateDiagram-v2
  state "Verdict Denied" as DENIED
  state "Verifying Inputs" as VERIFYING
  state "Verdict Granted" as GRANTED
  state "Calibration Active" as CAL_ACTIVE
  [*] --> DENIED
  DENIED --> VERIFYING: Fresh zone verdict and E2E state valid
  VERIFYING --> DENIED: Any check or SecOC freshness fails
  VERIFYING --> GRANTED: All checks pass
  GRANTED --> DENIED: Session closed or fault latched
  VERIFYING --> CAL_ACTIVE: Authenticated 0x31 in PARK
  CAL_ACTIVE --> DENIED: Calibration aborted or complete with fail-deny default
```

**Inputs / outputs.** `CH_ZoneVerdict`, `CH_AnchorHealth`, `CH_VehState` (E2E from `ECU-IF-CDC`), `CH_KeyToken` handoff coordination with `ECU-IF-DKEY` (SecOC out to `ECU-BD-PEPS`), `CH_SecEvent` (out to `ECU-SY-SOC`). `0x85` denied for ranging-integrity and security events; DTCs `B2421`, `B2422`, `B2423`, `B2424`, `B2410`, `U0100`, `U3000` *(illustrative)*.

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — BLE authentication to SecOC range verdict and fail-deny path (traces `REQ-IF-UWB-P01`, `REQ-IF-UWB-S01`, `REQ-IF-UWB-SEC01`):

```mermaid
sequenceDiagram
  participant PHONE as Handset secure element
  participant DKEY as ECU-IF-DKEY
  participant SESS as SWC-IF-UWB-SESS
  participant STS as SWC-IF-UWB-STS
  participant GEO as SWC-IF-UWB-GEO
  participant REP as SWC-IF-UWB-REP
  participant PEPS as ECU-BD-PEPS
  DKEY->>SESS: BLE authentication and URSK below 12 h illustrative max
  SESS->>STS: HRP STS ranging slots with rolling counter
  STS->>GEO: CIR first path and ToF metrics below 60 ms illustrative
  GEO->>REP: Zone pass and quorum valid illustrative
  REP->>PEPS: SecOC range_verdict below 40 ms illustrative
  Note over REP,PEPS: Any ghost peak replay or sync loss holds fail-deny
```

End-to-end ranging budget *(illustrative pending OEM HARA and TARA)*: HRP STS burst and CIR screening <= 35 ms → anchor sync and geometry fusion <= 25 ms → SecOC `range_verdict` issuance <= 40 ms, total < 100 ms; periodic ranging burst period 20–100 ms *(illustrative)* with parked quiescent < 100 µA per 12 V ECU *(sourced OEM target)* [R6]. The 12-hour ranging-key lifetime is a published CCC design value [R2]; the ±2 mm unobstructed ToF accuracy and 98.34% outdoor LoS distance-reduction detection rate are literature/disclosure results [R7][R8] and **not** serial-production guarantees. All timing, detection-rate and geometry figures remain open items in the D5/D4 calibration ledgers.

---

## 7. Safety, Security, Diagnostics and Calibration

| Topic | Concrete allocation and caveat | Status |
|---|---|---|
| HARA / ASIL / FTTI | Anchor radio and geometry are QM with an ASIL-B *(illustrative pending OEM HARA)* interface to the drive-permission inhibit gate in `ECU-IF-DKEY` / `ECU-BD-PEPS`; FTTI for false proximity grant is an open OEM calibration item *(assumption)* | `**Status**: Approved` baseline, HARA open |
| DFA / SEooC-FFI | ISO 26262-9:2018 Clause 5.4.9, 5.4.10, Clause 6–7 FFI evidence required between QM anchor/comms guests and the ASIL-B *(illustrative)* inhibit consumer; no ASIL claim from HSM or hypervisor alone [R12] | `**Status**: Approved` method, DFA open |
| SOTIF (ISO 21448:2022) | Unintended inhibit from anchor occlusion, body shielding and RF coexistence without internal fault, with NFC/physical-key recovery *(assumption)* [R16] | `**Status**: Approved` scope, triggers open |
| TARA / UN R155 | Ghost-peak distance reduction, STS forgery, replay/relay, rogue anchor, URSK extraction and backbone spoofing; UN R155 Annex 5 M11 key storage and M16 secure update [R9][R10] | `**Status**: Approved` scope, penetration campaign open |
| UN R116 / UN R162 boundary | UN R116 para 1.9 excludes radio transmission frequencies; immobiliser type approval (UN R116 Part IV / UN R162) belongs to `ECU-BD-PEPS`, while UWB/CIR/STS integrity is an ISO/SAE 21434 TARA control [R4][R5] | `**Status**: Approved` boundary |
| UN R156 01 series | Signed A/B update, rollback to fail-deny, RXSWIN binding and authenticated `0x2E` anchor calibration; 01 series in force 2026-06-04 [R11] | `**Status**: Approved` policy |
| Diagnostic UDS `0x27` vs `0x29` | ISO 14229-1:2026 §9.4 `0x27` SecurityAccess (seed/key, legacy tools) is **distinct** from §9.6 `0x29` Authentication (APCE / ACR, certificate-based); `0x29` is preferred for `0x2E` anchor calibration coding and `0x31` ranging calibration, `0x27` retained for backward-compatible service tools [R13] | `**Status**: Approved` distinction |

DTC / UDS allocation *(illustrative OEM assignments, pending diagnostic specification sign-off)*:

| DTC *(illustrative)* | Trigger | Safe-state response | UDS handling |
|---|---|---|---|
| `B2421` | Distance / geometry bound violation or trilateration residual out of range | Fail-deny `range_verdict` | `0x19` snapshot; `0x85` cannot clear inhibit |
| `B2422` | CIR early-peak / ghost-peak or STS correlation failure | Reject burst and fail-deny | gPTP-stamped event to `ECU-SY-SOC` |
| `B2423` | Anchor sync loss or gPTP timestamp drift | Exclude anchors or fail-deny | `0x22` sync telemetry; `0x31` recalibration after auth |
| `B2424` | Anchor antenna/coax line cut or open/short | Exclude anchor if quorum holds *(assumption)* | `0x19` occurrence/ageing counter |
| `B2410` | URSK expired (> 12 h [R2]), revoked, or HSM tamper | Destroy session key and fail-deny | `0x29`/`0x27` required before recovery |
| `U0100` | Lost communication with ranging master / `ECU-IF-DKEY` | Fail-deny on timeout | `0x10` / `0x19` gateway routing |
| `U2103` | Low-voltage crank dip or shed_level active | Suspend ranging; retain wake | `0x22` power_mode snapshot |
| `U3000` | Internal anchor/DSP hardware fault | Fail-deny and anchor isolation | `0x19` + `0x31` self-test after auth |

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-UWB` | Open gap / action |
|---|---|---|---|
| CCC Digital Key Release 3.0 authenticates over BLE, uses UWB secure ranging and retains NFC low-battery backup | CCC R3.0 announcement [R1]; CCC whitepaper [R2] | `SESS` / `STS` / `GEO` own the UWB ranging half while `ECU-IF-DKEY` owns BLE auth, certificates and NFC backup; no duplicated token gate | Confirm anchor-to-`ECU-IF-DKEY` handoff timing and zone semantics |
| Ranging keys are derived from the CCC handshake, stored in a secure element and limited to 12 hours | CCC whitepaper [R2]; CCC Common Criteria PP [R21] | `REQ-IF-UWB-P03` and `SESS` enforce <= 12 h URSK lifetime, revocation and HSM destruction | Complete key-lifecycle and revocation-latency verification with `ECU-SY-PKI` |
| IEEE 802.15.4z HRP UWB with STS is the anti-relay ranging basis | CCC UWB spectrum position [R3]; Keysight PEPS test [R6] | `R_StsCorrelate` validates STS and `R_CirPlausibility` extracts first path against relay amplification | Complete calibrated relay/replay penetration campaign |
| UWB TOF reported accurate to about ±2 mm unobstructed; narrowband relay demonstrated at ~100 m | EP2800068 A2 [R7]; D4 web evidence §1 | Used as a literature benchmark in `REQ-IF-UWB-P02`, **not** as a serial-production accuracy claim | Measure real-vehicle multipath accuracy and zone false-accept rate |
| HRP UWB physical-layer distance-reduction ("ghost peak") remains possible; a 2024 study reported 98.34% average detection rate outdoor LoS | IEEE 2024 HRP UWB ranging security [R8]; D4 G-06 | `R_GhostPeakDetect` screens early CIR peaks and `GEO` cross-checks geometry; a 98.34% research rate is **not** claimed as a production guarantee | Define OEM detection/false-alarm targets and validate across indoor/outdoor body shielding |
| UN R116 para 1.9 excludes radio transmission frequencies; UN R162 governs immobiliser equivalence | UN R116 Rev.1 [R4]; Transport Canada background [R5]; D4 G-06 | Immobiliser approval stays with `ECU-BD-PEPS`; UWB/CIR/STS is a TARA countermeasure, separating type approval from radio security | Confirm immobiliser approval path and mechanical key fallback with type-approval authority |
| Distributed UWB anchors are physically deployed around the vehicle rather than colocated in one radio module | D5 web evidence §1.6 (LG and ACTIA TCU teardown evidence) [R20]; D4 G-06 | `G2` and §1.1 place 4–8 anchors across four ZCUs with a `ZCU-FL` ranging master | Complete CAL-D5-11 anchor geometry, antenna placement and relay test plan |
| Parked current is µA-class per 12 V ECU and UWB burst duty cycle must be budgeted separately | D4 G-01; Keysight PEPS test [R6]; LV 124 reference | `REQ-IF-UWB-E02` separates < 100 µA quiescent *(sourced target)* from 20–100 ms ranging bursts *(illustrative)* | Measure LV 124 E-19 after 2 h soak with periodic ranging enabled |
| UN R10 07-series EMC and paragraph 3.1.8 RF statement directly govern UWB antenna design | UN R10 07 series [R15]; D5 web evidence §1.8 | `REQ-IF-UWB-E01` and `REQ-IF-UWB-I03` require 20 MHz–6 GHz immunity, no false grant under BCI and per-market RF statement | Confirm antenna placement, TX power and RF statement per market |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R13] | `0x29` APCE/ACR preferred for calibration/coding authorization; `0x27` retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R155/R156 security and update obligations apply to anchor firmware | UN R155 [2025/5] [R10], UN R156 01 series [R11] | HSM key storage, gPTP-stamped security events, authenticated coding, signed A/B staging and RXSWIN DID map to CSMS/SUMS | Confirm rollback timing, key lifecycle and privacy handling with CSMS |

---

## References

1. `[R1]` Car Connectivity Consortium — CCC Publishes Digital Key Release 3.0 (BLE authentication, UWB hands-free passive access and engine start, NFC low-battery backup, mobile device secure element) — https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/ — accessed 2026-12-26.
2. `[R2]` CCC Digital Key Whitepaper Approved v2.1 (secure element applet, UWB time-of-flight secure ranging, ranging keys derived from authentication handshake with 12-hour lifetime) — https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf — accessed 2026-12-26.
3. `[R3]` CCC UWB Spectrum Regulatory Position (IEEE 802.15.4z HRP UWB secure ranging with STS, relay-attack resistance) — https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf — accessed 2026-12-26.
4. `[R4]` UN Regulation No. 116 Rev.1 — Uniform provisions concerning the protection of motor vehicles against unauthorised use (Part IV immobiliser; paragraph 1.9 radio-frequency exclusion) — https://unece.org/sites/default/files/2023-09/R116r1e.pdf — accessed 2026-12-26.
5. `[R5]` Transport Canada — Background document on vehicle immobilizers (UN R162 immobiliser equivalence and R155 context) — https://tc.canada.ca/en/corporate-services/consultations/updating-canada-s-theft-protection-options-new-vehicles/background-vehicle-immobilizers — accessed 2026-12-26.
6. `[R6]` Keysight — UWB PEPS Functional Test Solution 5992-1964 (>500 MHz bandwidth, <2 ns pulses, ToF proximity zones, 20–100 ms ranging burst, <100 µA per 12 V ECU OEM parked-current target) — https://www.keysight.com/us/en/assets/7018-05519/brochures/5992-1964.pdf — accessed 2026-12-26.
7. `[R7]` EP2800068 A2 — Relay attack prevention for passive entry and start system using UWB (ToF accuracy about ±2 mm unobstructed) — https://data.epo.org/publication-server/rest/v1.2/publication-dates/20141105/patents/EP2800068NWA2/document.pdf — accessed 2026-12-26.
8. `[R8]` IEEE Xplore — Enhancing Security of HRP UWB Ranging System (2024; physical-layer distance-reduction attack, 98.34% average detection rate outdoor line-of-sight with dedicated countermeasure) — https://ieeexplore.ieee.org/document/10663712 — accessed 2026-12-26.
9. `[R9]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 TARA, CSIA, incident response) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11 key storage, M16 secure update) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
12. `[R12]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
13. `[R13]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
14. `[R14]` AUTOSAR CP SWS Secure Onboard Communication (SecOC) R24-11 — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf — accessed 2026-12-26.
15. `[R15]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility (20 MHz–6 GHz immunity, para 3.1.8 RF statement) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
16. `[R16]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
17. `[R17]` LIN Consortium — LIN Specification Package Revision 2.2A (normative wake pulse 250 µs–5 ms) — https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf — accessed 2026-12-26.
18. `[R18]` ISO 16750-2:2023 — Road vehicles, Environmental conditions and tests for electrical and electronic equipment, Part 2: Electrical loads — https://www.iso.org/standard/76119.html — accessed 2026-12-26.
19. `[R19]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.
20. `[R20]` D5 web-evidenced reality cross-check (distributed UWB anchors, TCU integration, CCC R3, CAL-D5-11, GAP-D5-03/11) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.
21. `[R21]` Common Criteria Protection Profile — Car Connectivity Consortium Digital Key (UWB Ranging Secret Key lifecycle and revocation/destruction bound) — https://commoncriteriaportal.org/nfs/ccpfiles/files/ppfiles/pp0119V2b_pdf.pdf — accessed 2026-12-26.
22. `[R22]` D4 web-evidenced boundary cross-check (G-06 UWB distance-bounding vs UN R116/R162 immobiliser scope, G-01 parked-current allocation, distance-reduction caveat) — [../web-evidence/04-body-comfort-lighting.md](../web-evidence/04-body-comfort-lighting.md) — accessed 2026-12-26.
23. `[R23]` Discovery provenance — [missing-ecu-discovery.md §2–§3](../audits/missing-ecu-discovery.md) (rank 11, `ECU-IF-UWB`, P1) — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Sibling ECU-IF-DKEY](./ecu-if-dkey.md) · [Sibling ECU-IF-WIFI](./ecu-if-wifi.md).

