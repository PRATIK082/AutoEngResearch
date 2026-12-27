# ECU-IF-UWB Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-uwb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md).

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
