# ECU-IF-DKEY ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-dkey.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md).

# ECU-IF-DKEY — Smartphone / Digital Key vECU Deep Dossier

**Canonical ID:** `ECU-IF-DKEY` · **Canonical name:** Smartphone / Digital Key vECU · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `ZCU-FL` + distributed UWB anchors · **Placement:** `ZCU` · **Safety / security target:** HARA-driven drive-permission inhibit ASIL-B *(illustrative pending OEM HARA)* + ISO/SAE 21434 TARA security objectives *(separate from safety goals)*  
**Provenance:** `DERIVED` (master catalogue §6) + `DERIVED` CCC R3 secure-element and diagnostic allocation · **Active gates:** `G2` + `G4`  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §6 · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** CCC Digital Key Release 3.0 [R1][R2], IEEE 802.15.4z HRP UWB with STS [R2][R3], ISO/SAE 21434:2021 [R4], UN R155 [2025/5] [R5], UN R156 01 series [R6], ISO 26262-9:2018 [R7], ISO 14229-1:2026 [R8], UN R10 07 series [R9], ISO 15005:2017 [R10], ISO 15008:2017 [R11]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-DKEY` is the smartphone digital-key and wake-authority vECU derived in the canonical catalogue, hosted on `ZCU-FL` with **physically distributed UWB anchors** around the vehicle (front, rear, both sides, cabin interior) rather than colocated solely with the radio front-end [R1][R12]. It implements **CCC Digital Key Release 3.0**: the mobile device authenticates to the vehicle over BLE and stores keys in its secure element; UWB time-of-flight **secure ranging** using IEEE 802.15.4z HRP with scrambled timestamp sequence (STS) provides distance bounding against relay amplification attacks; NFC remains the mandatory low-battery backup path [R1][R2]. Ranging keys are derived from the CCC authentication handshake, stored in a secure element on both device and vehicle side, and have a **12-hour maximum lifetime** to shorten the attacker window [R2].

The security gate is explicit: UWB range bound, rolling counter, certificate validity and revocation status are verified before `SWC-IF-DKEY-TOKEN` emits a SecOC-protected `key_token` to `ECU-BD-PEPS` for passive unlock and engine-start authorization. Relay-sized ranges, replayed counters, expired or revoked certificates are denied and generate gPTP-stamped security events to `ECU-SY-SOC` [R4][R5]. `ECU-SY-PKI` owns certificate issuance, sharing, suspension and revocation lifecycle; `ECU-EN-PWR` and `ECU-IF-CDC` retain `ECU-IF-DKEY` wake authority last in the load-shed order *(assumption order)* so a depleted or cranking LV system does not strand an authorised user *(assumption)*.

**Safety and security objectives are kept separate.** The catalogue's ASIL-B tag is treated as an *(illustrative)* HARA-driven **drive-permission inhibit** safety objective: an unintended unlock/start authorisation or loss of inhibit under single-point fault must be analysed under ISO 26262 [R7], whereas relay, replay, key extraction and certificate spoofing are ISO/SAE 21434 TARA objectives under UN R155 [R4][R5]. Security controls do not substitute for safety mechanisms and vice versa. Driver-visible key-status notifications follow ISO 15005 dialogue principles [R10] and ISO 15008 legibility [R11]; no notification may pre-empt cluster tell-tales.

Four concrete SWCs are derived, extending the three domain-baseline names (`SWC-IF-DKEY-UWB`, `SWC-IF-DKEY-CERT`, `SWC-IF-DKEY-TOKEN`) with an explicit low-power wake and NFC fallback supervisor:

| SWC | Role | Partition | Objective *(illustrative)* |
|---|---|---|---|
| `SWC-IF-DKEY-UWB` | Distance-bound multi-anchor ranging, STS validation and replay check | UWB/secure-element partition | TARA anti-relay / anti-replay |
| `SWC-IF-DKEY-CERT` | Secure-element key storage, CCC certificate verification, 12 h ranging-key lifecycle and PKI revocation | HSM / secure element | TARA key protection / authenticity |
| `SWC-IF-DKEY-TOKEN` | SecOC access-token synthesis and `ECU-BD-PEPS` handoff with drive-permission inhibit gate | ASIL-B *(illustrative)* gate + QM comms | HARA drive-permission inhibit + TARA token integrity |
| `SWC-IF-DKEY-WAKE` | Low-power BLE/NFC wake, stay-alive retention and load-shed supervision | `ZCU-FL` stay-alive domain | Availability / safe-state retention |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-DKEY` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** Drive-permission inhibit is ASIL-B *(illustrative pending OEM HARA)* with fail-deny safe state; no ASIL-D actuator loop | `G1` would activate only if a hard real-time ASIL-D start-inhibit loop moved to a dedicated edge ECU *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **PASS — decisive.** BLE/UWB/NFC radios, distributed anchor coax feeds, secure element and stay-alive supply terminate at the front-left rim | Catalogue §6 places `ECU-IF-DKEY` on `ZCU-FL`; D5 web evidence §1.6 |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — proxy only.** `HPC-CENTRAL` mediates OEM/device server certificate lifecycle; the ranging and token gate stay on `ZCU-FL` | CCC R3 server-to-server trust model [R1]; domain §5.10 |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **PASS — supervisor.** Secure element with tamper detection, independent stay-alive clock/power supervision and SecOC freshness counter | ISO 26262-9:2018 Clause 6–7 [R7]; UN R155 M11 key storage [R5] |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** No certified legacy immobiliser black box is carried forward | Would activate if a certified legacy start-authorisation module were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-FL` secure element + UWB/BLE/NFC front-end with distributed UWB anchors; `HPC-CENTRAL` mediates PKI server channel | Catalogue §6, G2+G4 |
| SoC class | Secure element / HSM + UWB transceiver (IEEE 802.15.4z HRP), BLE LE Secure Connections, NFC controller, anchor coax front-end *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)*; [R2] |
| Software stack | SecOC freshness/counter and MAC, SOME/IP over 100/1000BASE-T1 with MACsec, TLS 1.3 to mediated PKI services, UDS ISO 14229-1:2026 over CAN FD / DoIP gateway, gPTP time base; secure-element applet / trusted application | [R1][R4][R5][R8]; D5 web evidence §1.6 |
| External / internal interfaces | Distributed UWB anchors (IEEE 802.15.4z HRP with STS [R2]), BLE authentication channel, NFC low-battery backup [R1], SecOC `key_token` to `ECU-BD-PEPS`, `power_mode` / `shed_level` from `ECU-IF-CDC`, `wake_req` to `ECU-EN-PWR` | D5 domain §5.10; [R1][R2] |
| Supply voltage | 9–16 V nominal LV rail with stay-alive supply retained through cranking dip to 2.8 V for 15 ms *(assumption, ISO 16750-2 example)*; secure element tamper and brown-out monitored | Domain §3.8 `ENV-IF-004` |
| Electrical power | `ZCU-FL` stay-alive < 0.05 W quiescent *(assumption)*; peak UWB/BLE TX 3–12 W *(illustrative / assumption)*; anchor bias included | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 degC *(assumption)*; secure element and radio front-end derate before tamper/brown-out fault *(assumption)* | Domain §3.8 |
| EMC / environment | UN R10 07-series vehicle/ESA EMC immunity (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m); manufacturer must publish paragraph 3.1.8 RF-band, power-level and antenna-position statement | [R9]; D5 web evidence §1.8 and §2 |
| Timing envelope | UWB secure-ranging session and distance-bound decision < 100 ms *(illustrative)*; token issuance after valid range < 50 ms *(illustrative)*; failed-range fail-deny immediate | D5 domain §3.2 *(illustrative)* |
| FFI / safety allocation | ASIL-B(B) *(illustrative)* `TOKEN` drive-permission inhibit gate on independent secure-element/supervisor path, contained from QM radio/comms guests by MMU/IOMPU and MACsec/VLAN; ISO 26262-9 Clause 6–7 FFI evidence mandatory | ISO 26262-9:2018 [R7]; *(illustrative pending OEM HARA/TARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-DKEY` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | CCC R3 UWB/BLE passive entry and start, NFC backup, owner and limited friend keys retained *(assumption)* | HUD, RSE, premium amplifier and ANC disabled; cluster and eCall retained | Reduced anchor count (front two + cabin) *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full five/six-anchor UWB geometry, shared friend keys, location-aware trunk and cabin zones *(assumption)* | All 18 D5 canonical functions enabled | Full anchor set and multi-zone ranging geometry calibration |
| `VAR-CVAN-001` (commercial van) | UWB/BLE passive entry, NFC backup and fleet key revocation retained; location-aware convenience features reduced *(assumption)* | IVI, navigation, telematics, eCall and digital key retained; gesture, HUD and RSE disabled | Larger cab geometry, cargo-zone range bound and fleet PKI revocation policy |

Variant coding is written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R6][R8]; A/B activation is rejected while any drive-permission inhibit or security fault is latched *(assumption policy)*.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-DKEY-01` | Authenticated handset approaches vehicle | `CERT`, `UWB`, `TOKEN`, `ECU-BD-PEPS` | BLE authentication precedes UWB STS secure ranging; distance-bound range and valid certificate precede SecOC `key_token` for unlock | `FR-IF-005`, `SEC-IF-003`, `UC-IF-006` |
| `UC-IF-DKEY-02` | Attacker relays or replays handset signal | `UWB`, `CERT`, `TOKEN`, `ECU-SY-SOC` | Relay-sized range or repeated counter denied; no `key_token` emitted; gPTP-stamped security event reported | `SEC-IF-003`, `DIAG-IF-004` |
| `UC-IF-DKEY-03` | Driver inside cabin requests engine start | `UWB`, `CERT`, `TOKEN`, `ECU-BD-PEPS`, `ECU-PT-VCU` | In-cabin zone bound verified; drive-permission inhibit gate opens only with valid token and no latched safety fault | `FR-IF-005`, `SAF-IF-005` |
| `UC-IF-DKEY-04` | Handset battery depleted; NFC tap at door handle | `WAKE`, `CERT`, `TOKEN`, `ECU-BD-PEPS` | NFC direct-to-applet backup path authenticates and unlocks; UWB unavailable path reported without inhibiting NFC | `SEC-IF-003`, `UC-IF-006` |
| `UC-IF-DKEY-05` | Friend key revoked or ranging key exceeds 12 h lifetime | `CERT`, `TOKEN`, `ECU-SY-PKI`, `ECU-SY-SOC` | Certificate status and 12 h ranging-key expiry deny token; revocation event logged | `SEC-IF-003`, `UC-IF-006` |
| `UC-IF-DKEY-06` | Cold-crank dip or low-voltage load shedding | `WAKE`, `TOKEN`, `ECU-EN-PWR`, `ECU-IF-CDC` | Digital-key wake retained last with cluster safety surfaces and eCall; RSE, amplifier and Wi-Fi shed first *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` |
| `UC-IF-DKEY-07` | Workshop UWB anchor calibration or forensic retrieval | `UWB`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` | `0x29`/`0x27` precedes `0x31` ranging calibration; routine aborts when drive state is active; `0x85` never masks inhibit or security events | `DIAG-IF-001`, `DIAG-IF-004`, `UC-IF-012` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-DKEY-F01` | Functional | Authenticate handset over BLE and derive UWB ranging keys in the secure element with <= 12 h lifetime; verify distance-bound UWB ToF and certificate validity before emitting `key_token` to `ECU-BD-PEPS` | `FR-IF-005`; CCC R3.0 [R1][R2] | ATP relay/replay and certificate-expiry bench test | `ECU-IF-DKEY`, `ECU-BD-PEPS`, `ECU-SY-PKI` |
| `REQ-IF-DKEY-F02` | Functional | Provide NFC direct-to-applet low-battery backup unlock and location-aware zone authorisation (approach, cabin, trunk) under variant coding *(assumption)* | CCC R3.0 NFC backup [R1]; domain §1.4 | ATP low-battery NFC and zone-boundary test | `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-DKEY-F03` | Functional | Inhibit drive permission whenever ranging, certificate, secure-element or token verification fails; emit no partial or unauthenticated unlock/start grant | `FR-IF-005`; HARA inhibit goal *(illustrative)* | ATP negative-authorisation and fault-injection test | `ECU-IF-DKEY`, `ECU-BD-PEPS`, `ECU-PT-VCU` |
| `REQ-IF-DKEY-P01` | Performance / timing | UWB secure-ranging session and distance-bound decision below 100 ms *(illustrative)*; SecOC `key_token` issuance after valid range below 50 ms *(illustrative)* | Domain §3.2 *(illustrative)* | STP worst-case anchor-load HIL latency test | `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-DKEY-P02` | Performance / timing | Stay-alive wake from low-power BLE / NFC below 200 ms *(illustrative)*; stable anchor geometry within calibrated range tolerance *(assumption)* | Domain §3.2 *(illustrative)* | STP wake-time and anchor geometry campaign | `ECU-IF-DKEY`, `ECU-EN-PWR` |
| `REQ-IF-DKEY-P03` | Performance / timing | Certificate revocation status refresh and ranging-key expiry enforcement within the 12 h maximum lifetime [R2]; gPTP-stamped security event captured within 50 ms *(illustrative)* | CCC R3 whitepaper [R2]; UN R155 monitoring [R5] | STP expired-key and revoked-certificate negative test | `ECU-IF-DKEY`, `ECU-SY-PKI`, `ECU-SY-SOC` |
| `REQ-IF-DKEY-S01` | Safety (ISO 26262) | HARA-driven drive-permission inhibit *(illustrative ASIL-B, pending OEM HARA)*: no single-point fault in `TOKEN` or secure-element supervision may produce an unintended unlock/start grant; independent inhibit gate and dual-inverted enable storage required; safety goal is distinct from TARA security objectives | ISO 26262-9:2018 Clause 5.4.9, 5.4.10, Clause 6–7 [R7]; domain §3.3 `SAF-IF-005` | HAZ HARA/FTA/FMEDA/DFA plus STP fault-injection campaign | `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `REQ-IF-DKEY-S02` | Safety (ISO 26262) | `power_mode`, `shed_level`, `drive_state` and `key_token` handoff signals carry SecOC MAC / CRC, rolling counter and deadline supervision *(illustrative)*; invalid frames force fail-deny inhibit and report a Dem event | `SAF-IF-002`; SecOC freshness [R5] | STP CRC/MAC/counter/deadline fault injection | `ECU-IF-DKEY`, `ECU-IF-CDC`, `ECU-BD-PEPS` |
| `REQ-IF-DKEY-S03` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF analysis shall cover unintended inhibit caused by UWB anchor occlusion or RF coexistence without internal fault, with a documented recovery path using NFC backup or physical key *(assumption)* | ISO 21448:2022 [R13] | STP SOTIF hazard analysis and RF-coexistence campaign | `ECU-IF-DKEY`, `ECU-SY-SOC` |
| `REQ-IF-DKEY-SEC01` | Security (ISO/SAE 21434 / UN R155) | Keys and UWB ranging secrets reside in a secure element / HSM; IEEE 802.15.4z HRP STS, distance-bound checks and rolling counters defeat relay and replay; TARA covers relay, replay, key extraction, rogue anchor and certificate spoofing | `SEC-IF-003`; CCC R3.0 [R1][R2]; UN R155 Annex 5 M11 [R5]; ISO/SAE 21434 Clause 15 [R4] | STP relay/replay/rogue-anchor penetration test with secure-element tamper | `ECU-IF-DKEY`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-DKEY-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone traffic protected by MACsec (IEEE 802.1AE) with MKA and VLAN separation; certificate lifecycle and revocation managed with `ECU-SY-PKI`; anomalous SOME/IP offers quarantined and logged | UN R155 [R5]; AUTOSAR AP R24-11 MACsec / UCM [R12] | STP rogue service-offer and revoked-certificate test | `ECU-IF-DKEY`, `ECU-SY-PKI`, `ECU-NW-FW` |
| `REQ-IF-DKEY-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` Authentication (APCE or ACR) or `0x27` SecurityAccess precedes `0x2E` coding or `0x31` UWB ranging calibration; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | `SEC-IF-005`; ISO 14229-1:2026 §9.4/§9.6 [R8]; UN R155 M11 [R5] | STP unauthorized-write rejection and audit-log readback | `ECU-IF-DKEY`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-DKEY-D01` | Diagnostics (UDS / DoIP / SOVD) | UDS ISO 14229-1:2026 services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` supported over CAN FD / DoIP gateway; SOVD translation where AP gateway is present | `DIAG-IF-001`; [R8][R12] | ITP UDS session/security and SOVD authorization test | `ECU-IF-DKEY`, `ECU-NW-DIAG` |
| `REQ-IF-DKEY-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `U0100`, `B1342`, `B2410`, `B2421`, `U2103`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and RXSWIN DID readable via standard OBD/DoIP/UDS; occurrence/ageing counters and gPTP-stamped snapshot of `power_mode`, `uwb_range`, `cert_state` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; UN R156 7.2.1.2.2 [R6] | ITP fault-latch, snapshot and RXSWIN readback | `ECU-IF-DKEY`, `ECU-SY-DEM` |
| `REQ-IF-DKEY-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for UWB anchor ranging calibration and secure-element self-test aborts when safety-relevant drive state is active *(assumption)*; `0x85` never suppresses inhibit or security events | `DIAG-IF-004` *(assumption)*; [R8] | ITP routine-abort and negative-response test | `ECU-IF-DKEY`, `ECU-SY-DCM` |
| `REQ-IF-DKEY-V01` | Configuration / variant | Anchor count, zone bounds and key-sharing policy for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` follow §1.4; disabled UWB anchors are power-gated and excluded from the ranging geometry, not merely hidden *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant BOM, anchor map and zone-boundary audit | `ECU-IF-DKEY` |
| `REQ-IF-DKEY-V02` | Configuration / variant | Variant coding, anchor calibration and VIN binding written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R6]; [R8] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-DKEY`, `ECU-SY-UCM` |
| `REQ-IF-DKEY-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched drive-permission inhibit or security fault; signed verification and rollback preserve secure-element binding and inhibit safe state | `SEC-IF-004`; AUTOSAR AP R24-11 SWS UCM [R12]; UN R156 [R6] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-DKEY`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-DKEY-I01` | Interface | UWB secure ranging uses IEEE 802.15.4z HRP with STS [R2]; BLE LE Secure Connections carries authentication and NFC provides direct-to-applet backup [R1]; `uwb_range`, `key_token`, `wake_req` follow the D5 signal dictionary | `IF-IF-002`; CCC R3.0 [R1][R2] | ITP ranging golden vectors, STS validation and NFC fallback test | `ECU-IF-DKEY`, `ECU-IF-WIFI`, `ECU-BD-PEPS` |
| `REQ-IF-DKEY-I02` | Interface | `key_token` handoff to `ECU-BD-PEPS` uses SecOC MAC with rolling freshness counter; `power_mode` and `shed_level` arrive E2E-protected from `ECU-IF-CDC`; unit `m` for `uwb_range` *(assumption)* | `IF-IF-002`, `IF-IF-005` *(assumption)* | ITP SecOC golden vectors and unit/sign-convention audit | `ECU-IF-DKEY`, `ECU-IF-CDC`, `ECU-BD-PEPS` |
| `REQ-IF-DKEY-I03` | Interface | Big-endian multi-byte SOME/IP payloads *(assumption)*; gPTP time base for fault and security snapshots; UN R10 paragraph 3.1.8 RF-band, power-level and antenna-position statement published per market | `IF-IF-005` *(assumption)*; UN R10 07 series [R9] | ITP byte-order, time-sync and RF-statement audit | `ECU-IF-DKEY`, `ECU-NW-TSYNC` |
| `REQ-IF-DKEY-E01` | Environmental / EMC / thermal / power | UN R10 07-series vehicle/ESA EMC immunity and emissions, including 30 V/m over > 90 % of 20–2000 MHz (min 25 V/m) and 10 V/m over > 90 % of 2000–6000 MHz (min 8 V/m), plus ISO 16750 / LV 124 load-dump and cold-crank ride-through; no false unlock under BCI injection | `ENV-IF-001`; [R9]; D5 web evidence §2 | STP BCI 20 MHz–6 GHz, load-dump and false-grant bench test | `ECU-IF-DKEY` |
| `REQ-IF-DKEY-E02` | Environmental / EMC / thermal / power | `ZCU-FL` stay-alive < 0.05 W quiescent *(assumption)*; peak UWB/BLE TX 3–12 W *(illustrative / assumption)*; secure-element tamper and brown-out monitored | `ENV-IF-003`, `ENV-IF-004` *(illustrative)* | STP quiescent-current, TX-power and tamper test | `ECU-IF-DKEY`, `ECU-EN-TSUP` |
| `REQ-IF-DKEY-E03` | Environmental / EMC / thermal / power | Under crank dip or shedding, digital-key wake is retained last together with cluster safety surfaces and eCall while RSE → amplifier → Wi-Fi are shed first *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and retained-wake audit | `ECU-IF-DKEY`, `ECU-EN-PWR`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

**Implements directives:** `SYS1-IF-DKEY-002` **Implements**: `DOM-IF-DKEY-001`, `UC-IF-DKEY-01`..`07`; `SYS2-IF-DKEY-003` **Implements**: `SYS1-IF-DKEY-002`, `HAZ-IF-DKEY-009`; `SWE1-IF-DKEY-005` **Implements**: `REQ-IF-DKEY-F01`..`F03`, `REQ-IF-DKEY-P01`..`P03`, `REQ-IF-DKEY-S01`..`S03`, `REQ-IF-DKEY-SEC01`..`SEC03`, `REQ-IF-DKEY-D01`..`D03`, `REQ-IF-DKEY-I01`..`I03`, `REQ-IF-DKEY-V01`..`V03`, `REQ-IF-DKEY-E01`..`E03`; `SWE2-IF-DKEY-006` **Implements**: `SWE1-IF-DKEY-005`; `SWE3-IF-DKEY-007` **Implements**: `SWE2-IF-DKEY-006`; `SWE4-IF-DKEY-008` **Implements**: `SWE3-IF-DKEY-007`.

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-DKEY-001` | Domain charter: CCC R3 distance-bound digital key with separated HARA inhibit and TARA security objectives; no uncontrolled propulsion or steering authority | `ATP-IF-DKEY-DOM-001` | Architecture, regulatory scope and variant anchor-matrix review against `UC-IF-DKEY-01`–`07` | `ECU-IF-DKEY` |
| `SYS.1` | `SYS1-IF-DKEY-002` | Vehicle-level drive-permission inhibit goal *(illustrative ASIL-B)*, UN R155 CSMS/TARA [R4][R5], ISO 15005/15008 notification rules [R10][R11], UN R10 07 series [R9] | `ATP-IF-DKEY-SYS1-002` | Authorisation matrix, negative grant test and RF-statement review | `ECU-IF-DKEY`, `ECU-BD-PEPS` |
| `SYS.2` | `SYS2-IF-DKEY-003` | TSR/FTTI allocation, G2+G4 host placement, distributed anchor geometry, secure-element key boundary, SecOC token handoff and wake retention order *(illustrative)* | `STP-IF-DKEY-SYS2-003` | Relay/replay injection, secure-element tamper, crank dip and shed audit | `ECU-IF-DKEY`, `ZCU-FL` |
| `HWE` | `HWE-IF-DKEY-004` | Secure element / HSM, IEEE 802.15.4z HRP UWB transceivers, BLE/NFC front-end, distributed anchors, stay-alive eFuse and tamper sensors | `STP-IF-DKEY-HWE-004` | Anchor line cut, NFC fault, tamper and BCI immunity bench | `ECU-IF-DKEY` |
| `SWE.1` | `SWE1-IF-DKEY-005` | SSR: distance-bound check, STS validation, certificate/12 h key lifecycle, SecOC freshness, inhibit gate, UCM/RXSWIN and gPTP security logging | `ATP-IF-DKEY-SWE1-005` | SSR conformance including expired keys, rogue anchors and snapshot readback | `ECU-IF-DKEY` |
| `SWE.2` | `SWE2-IF-DKEY-006` | SWC partitioning (`UWB`, `CERT`, `TOKEN`, `WAKE`), `ara::com` / SecOC ports, diagnostic server instance, scheduling and anchor budgets *(illustrative)* | `ITP-IF-DKEY-SWE2-006` | Multi-anchor integration, SecOC golden vectors, E2E gateway and UDS addressing [R8] | `ECU-IF-DKEY` |
| `SWE.3` | `SWE3-IF-DKEY-007` | Module design: range-bound state machine, rolling-counter window, certificate status cache, dual-inverted inhibit storage and low-power wake policy | `UTP-IF-DKEY-SWE3-007` | Counter wrap, priority tie, relay boundary and rollback-gate cases | `ECU-IF-DKEY` |
| `SWE.4` | `SWE4-IF-DKEY-008` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted inhibit storage, range/cert guard before token emission, MISRA C:2025 and CERT C compliance | `UTP-IF-DKEY-SWE4-008` | Bit-flip injection, malformed ranging frames and static-analysis clean report | `ECU-IF-DKEY` |
| `HAZ` | `HAZ-IF-DKEY-009` | HARA/SOTIF/TARA hazards: unintended unlock/start grant, unintended inhibit from anchor occlusion, UWB relay/replay, key extraction, certificate spoofing, secure-element tamper | `STP-IF-DKEY-HAZ-009` | HARA/FTA/FMEDA/DFA, ISO 21448:2022 SOTIF and ISO/SAE 21434 TARA review [R4][R7][R13] | `ECU-IF-DKEY` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-DKEY-DOM-001` | `DOM` | Domain charter and variant anchor content | CEV/PSUV/CVAN matrix; regulatory applicability | `**Status**: Approved` |
| `ATP-IF-DKEY-SYS1-002` | `SYS.1` | Inhibit and authorisation matrix, ISO 15005/15008 notifications | Negative grant test; RF-statement review | `**Status**: Approved` |
| `ATP-IF-DKEY-SWE1-005` | `SWE.1` | SSR conformance and diagnostic behaviour | Range/cert verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-DKEY-SYS2-003` | `SYS.2` | Anchor topology, secure element, EMC and shedding | Relay/replay; tamper; crank dip; BCI | `**Status**: Approved` |
| `STP-IF-DKEY-HWE-004` | `HWE` | Board-level tamper and stay-alive supervision | Anchor cut; NFC fault; brown-out | `**Status**: Approved` |
| `STP-IF-DKEY-HAZ-009` | `HAZ` | HARA, SOTIF and TARA goal coverage | FTA/FMEDA/DFA; attack-path and SOTIF review | `**Status**: Approved` |
| `ITP-IF-DKEY-SWE2-006` | `SWE.2` | SWC integration over UWB/BLE/NFC, SecOC and UDS | Multi-anchor golden vectors; token handoff | `**Status**: Approved` |
| `UTP-IF-DKEY-SWE3-007` | `SWE.3` | Module state machines, counter window and inhibit gate | Counter wrap; relay boundary; expiry | `**Status**: Approved` |
| `UTP-IF-DKEY-SWE4-008` | `SWE.4` | Defensive C units and dual-inverted inhibit storage | Bit-flip injection; malformed frames; MISRA/CERT clean | `**Status**: Approved` |

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-DKEY-001 with ATP-IF-DKEY-DOM-001"]
  SYS1["SYS.1 SYS1-IF-DKEY-002 with ATP-IF-DKEY-SYS1-002"]
  SYS2["SYS.2 SYS2-IF-DKEY-003 with STP-IF-DKEY-SYS2-003"]
  HWE["HWE HWE-IF-DKEY-004 with STP-IF-DKEY-HWE-004"]
  HAZ["HAZ HAZ-IF-DKEY-009 with STP-IF-DKEY-HAZ-009"]
  SWE1["SWE.1 SWE1-IF-DKEY-005 with ATP-IF-DKEY-SWE1-005"]
  SWE2["SWE.2 SWE2-IF-DKEY-006 with ITP-IF-DKEY-SWE2-006"]
  SWE3["SWE.3 SWE3-IF-DKEY-007 with UTP-IF-DKEY-SWE3-007"]
  SWE4["SWE.4 SWE4-IF-DKEY-008 with UTP-IF-DKEY-SWE4-008"]
  TRACE["Bidirectional traceability matrix and safety assessment"]
  DOM --> SYS1
  SYS1 --> SYS2
  SYS1 --> HAZ
  SYS2 --> HWE
  SYS2 --> SWE1
  HAZ --> SWE1
  SWE1 --> SWE2
  SWE2 --> SWE3
  SWE3 --> SWE4
  HWE --> TRACE
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview

Diagram D1 — `ECU-IF-DKEY` system block architecture (traces `SYS2-IF-DKEY-003`, `HWE-IF-DKEY-004`, `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-S01`):

```mermaid
flowchart LR
  subgraph DEV["Handset and backend trust"]
    PHONE["Mobile device secure element"]
    PKI["ECU-SY-PKI certificate lifecycle"]
    CGW["HPC-CENTRAL mediated server channel"]
  end
  subgraph RIM["ZCU-FL distributed anchors and secure element"]
    BLE["BLE LE Secure Connections"]
    UWB["Distributed UWB anchors IEEE 802.15.4z HRP"]
    NFC["NFC low-battery backup reader"]
    SE["Secure element and HSM"]
    CERT["SWC-IF-DKEY-CERT"]
    RANGE["SWC-IF-DKEY-UWB"]
    TOKEN["SWC-IF-DKEY-TOKEN Inhibit Gate"]
    WAKE["SWC-IF-DKEY-WAKE"]
  end
  subgraph VEH["Vehicle consumers"]
    PEPS["ECU-BD-PEPS unlock and start"]
    PWR["ECU-EN-PWR wake authority"]
    CDC["ECU-IF-CDC power_mode and shed_level"]
    SOC["ECU-SY-SOC and ECU-SY-DEM"]
  end
  PHONE -- "BLE authentication and UWB STS" --> BLE
  PHONE -- "NFC applet backup" --> NFC
  CGW -- "allowlisted TLS 1.3 PKI" --> PKI
  PKI --> SE
  SE --> CERT
  BLE --> CERT
  NFC --> CERT
  UWB --> RANGE
  CERT -- "ranging key 12 h max" --> RANGE
  RANGE -- "distance bound and rolling counter" --> TOKEN
  CERT -- "certificate validity and revocation" --> TOKEN
  TOKEN -- "SecOC key_token" --> PEPS
  CDC -- "E2E power_mode and shed_level" --> WAKE
  WAKE --> PWR
  WAKE --> TOKEN
  TOKEN --> SOC
  CERT --> SOC
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-DKEY placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No ASIL-B inhibit illustrative" --> G2{"G2 regional radios and stay-alive"}
  G2 -- "Yes ZCU-FL anchors and secure element" --> G3{"G3 cross-zone PKI and HPC proxy"}
  G3 -- "PKI mediated by HPC-CENTRAL" --> G4{"G4 independent security and clock supervision"}
  G4 -- "Yes secure element and stay-alive" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> ZCU["Place on ZCU-FL with G2 plus G4"]
  G1 -- "Yes future ASIL-D start-inhibit loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes certified legacy immobiliser" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

| SWC | Primary responsibility | Objective *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-DKEY-UWB` | Multi-anchor ToF fusion, STS validation, distance-bound and rolling-counter check | TARA anti-relay / anti-replay | Session / 20 ms | `R_AnchorFusion`, `R_StsCheck`, `R_RangeBound` |
| `SWC-IF-DKEY-CERT` | Secure-element key storage, CCC certificate verification, 12 h ranging-key lifecycle and revocation | TARA authenticity / key protection | Event / 100 ms | `R_CertVerify`, `R_KeyDerive`, `R_RevocCheck` |
| `SWC-IF-DKEY-TOKEN` | SecOC `key_token` synthesis and ASIL-B(B) *(illustrative)* drive-permission inhibit gate | HARA inhibit + TARA integrity | Event / 10 ms | `R_InhibitGate`, `R_SecocToken`, `R_FailDeny` |
| `SWC-IF-DKEY-WAKE` | Low-power BLE/NFC wake, stay-alive retention and load-shed supervision | Availability / safe-state retention | Event / 20 ms | `R_WakeArb`, `R_StayAlive`, `R_NfcFallback` |

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-DKEY-UWB` — Distance-Bound Ranging & Anti-Relay

**Block architecture (Diagram D6).** Traces `REQ-IF-DKEY-F01`, `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-P01`.

```mermaid
flowchart LR
  ANC["Distributed UWB anchors"] --> STS["R_StsCheck IEEE 802.15.4z HRP STS"]
  KEY["12 h ranging key from CERT"] --> STS
  STS --> FUSE["R_AnchorFusion ToF geometry"]
  FUSE --> BOUND["R_RangeBound distance and rolling counter"]
  BOUND -- "pass" --> TOKEN["SWC-IF-DKEY-TOKEN"]
  BOUND -- "relay or replay" --> DENY["Fail deny and B2421"]
  DENY --> SOC["ECU-SY-SOC gPTP event"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-S03`.

```mermaid
flowchart TD
  SESS["UWB ranging session"] --> STS{"STS valid and key age below 12 h"}
  STS -- "No" --> DENY["Reject session and log B2421"]
  STS -- "Yes" --> GEO{"Anchor geometry plausible"}
  GEO -- "No" --> DENY
  GEO -- "Yes" --> BOUND{"Range within zone bound and counter fresh assumption"}
  BOUND -- "No" --> DENY
  BOUND -- "Yes" --> PASS["Forward distance verdict to TOKEN"]
  DENY --> SOC["gPTP stamped security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** Relay attack rejection (traces `UC-IF-DKEY-02`).

```mermaid
sequenceDiagram
  participant PHONE as "Handset secure element"
  participant BLE as "ZCU-FL BLE"
  participant UWB as "SWC-IF-DKEY-UWB"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  BLE->>CERT: BLE authentication handshake and certificate
  CERT->>UWB: Derived ranging key with 12 h lifetime
  UWB->>PHONE: UWB secure ranging with STS
  PHONE--xUWB: Relayed response from distant attacker
  UWB->>UWB: Distance-bound and rolling-counter check fails
  UWB--xTOKEN: Deny range verdict and assert inhibit
```

**State machine (Diagram D9).** Traces `REQ-IF-DKEY-F01`, `REQ-IF-DKEY-SEC01`.

```mermaid
stateDiagram-v2
  [*] --> RANGE_IDLE
  RANGE_IDLE --> RANGING: BLE authentication and valid ranging key
  RANGING --> ZONE_PASS: STS range and counter valid
  RANGING --> RELAY_DENY: Relay replay or STS fault
  ZONE_PASS --> RANGE_IDLE: Session closed
  RELAY_DENY --> RANGE_IDLE: Security event logged and fresh session
  RANGE_IDLE --> WAKE_HOLD: Stay-alive shed level active
  WAKE_HOLD --> RANGE_IDLE: Supply restored
```

**Inputs / outputs.** `CH_AnchorToF` (UWB HRP with STS), `CH_RangingKey` (from `CERT`, <= 12 h lifetime [R2]), `CH_RangeVerdict` (out to `TOKEN`), `CH_SecEvent` (out to `SOC`). DTCs `B2421`, `B2410`, `U0100` *(illustrative)*; `0x31` ranging calibration requires `0x29`/`0x27` and aborts in drive state *(assumption)*.

### 5.2 `SWC-IF-DKEY-CERT` — Secure Element & Certificate Lifecycle

**Block architecture (Diagram D10).** Traces `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-P03`.

```mermaid
flowchart LR
  SE["Secure element and HSM"] --> CV["R_CertVerify chain and revocation"]
  PKI["ECU-SY-PKI via HPC-CENTRAL"] --> CV
  BLE["BLE authentication handshake"] --> KD["R_KeyDerive 12 h max lifetime"]
  NFC["NFC direct-to-applet backup"] --> CV
  CV --> KD
  KD --> RANGE["SWC-IF-DKEY-UWB"]
  CV --> TOKEN["SWC-IF-DKEY-TOKEN"]
  CV -- "expired or revoked" --> DENY["Deny and log B2410"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-DKEY-P03`, `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-S01`.

```mermaid
flowchart TD
  AUTH["Key or certificate use request"] --> SE{"Secure element tamper and brown-out ok"}
  SE -- "No" --> DENY["Destroy session and latch B2410"]
  SE -- "Yes" --> CERT{"Certificate chain and revocation ok"}
  CERT -- "No" --> DENY
  CERT -- "Yes" --> AGE{"Ranging key age below 12 h limit"}
  AGE -- "No" --> REDERIVE["Reject key and require fresh handshake"]
  AGE -- "Yes" --> PASS["Permit ranging key or token input"]
  DENY --> SOC["gPTP security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D12).** Revoked friend key and 12 h key expiry (traces `UC-IF-DKEY-05`).

```mermaid
sequenceDiagram
  participant PKI as "ECU-SY-PKI"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant RANGE as "SWC-IF-DKEY-UWB"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  PKI->>CERT: Revocation list and key status update
  CERT->>RANGE: Invalidate derived ranging key
  CERT--xTOKEN: Deny certificate validity
  TOKEN->>TOKEN: Hold drive-permission inhibit
  Note over CERT,TOKEN: "12 h maximum ranging-key lifetime enforced"
```

**State machine (Diagram D13).** Traces `REQ-IF-DKEY-P03`, `REQ-IF-DKEY-SEC01`.

```mermaid
stateDiagram-v2
  [*] --> CERT_INIT
  CERT_INIT --> VALID: Chain verified and secure element intact
  VALID --> EXPIRED: Ranging key reaches 12 h lifetime
  VALID --> REVOKED: Revocation or tamper event
  EXPIRED --> VALID: Fresh BLE authentication and key derivation
  REVOKED --> CERT_INIT: Secure element recovery and PKI re-provisioning
  VALID --> DENIED: Chain or revocation check failure
  DENIED --> VALID: Verified status refresh
```

**Inputs / outputs.** `CH_PkiStatus` (TLS 1.3 via `HPC-CENTRAL`), `CH_BleAuth` (in), `CH_NfcApplet` (in), `CH_RangingKey` (out, <= 12 h [R2]), `CH_CertVerdict` (out), `CH_SecEvent` (out). DTCs `B2410`, `B1342`, `U0100` *(illustrative)*; keys never leave secure element/HSM; `0x29` APCE/ACR precedes diagnostic writes [R8].

### 5.3 `SWC-IF-DKEY-TOKEN` — SecOC Token & Drive-Permission Inhibit Gate

**Block architecture (Diagram D14).** Traces `REQ-IF-DKEY-F03`, `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-S02`.

```mermaid
flowchart LR
  RANGE["Distance-bound verdict from UWB"] --> IG["R_InhibitGate dual inverted enable"]
  CERT["Certificate validity from CERT"] --> IG
  NFC["NFC backup verdict from WAKE"] --> IG
  STATE["E2E power_mode and drive_state"] --> IG
  IG -- "authorised" --> TOK["R_SecocToken MAC and freshness counter"]
  IG -- "fail deny" --> DENY["Inhibit unlock and start"]
  TOK --> PEPS["ECU-BD-PEPS"]
  DENY --> DEM["B1342 and B2421"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-S02`.

```mermaid
flowchart TD
  REQ["Unlock or start request"] --> INV{"Dual-inverted inhibit enable ok"}
  INV -- "No" --> DENY["Fail deny and latch B1342"]
  INV -- "Yes" --> RANGE{"Distance bound and zone ok"}
  RANGE -- "No" --> DENY
  RANGE -- "Yes" --> CERT{"Certificate valid and not revoked"}
  CERT -- "No" --> DENY
  CERT -- "Yes" --> E2E{"power_mode and drive_state E2E ok"}
  E2E -- "No" --> DENY
  E2E -- "Yes" --> TOK["Emit SecOC token with freshness counter"]
  DENY --> SOC["gPTP security event and Dem DFC"]
```

**Sequence diagram (Diagram D16).** Authorised passive entry and start (traces `UC-IF-DKEY-01`, `UC-IF-DKEY-03`).

```mermaid
sequenceDiagram
  participant PHONE as "Handset secure element"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant UWB as "SWC-IF-DKEY-UWB"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  participant PEPS as "ECU-BD-PEPS"
  PHONE->>CERT: BLE authentication and certificate
  CERT-->>UWB: Valid ranging key below 12 h lifetime
  UWB->>UWB: STS distance-bound within approach zone
  UWB->>TOKEN: Range pass with rolling counter
  CERT->>TOKEN: Certificate valid
  TOKEN->>PEPS: SecOC key_token with freshness counter
  PEPS-->>TOKEN: Unlock granted and start inhibit released
```

**State machine (Diagram D17).** Traces `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-F03`.

```mermaid
stateDiagram-v2
  [*] --> INHIBITED
  INHIBITED --> VERIFYING: Authorised request and dual-inverted enable ok
  VERIFYING --> INHIBITED: Range cert or E2E check fails
  VERIFYING --> UNLOCK_GRANTED: All checks pass and SecOC token emitted
  UNLOCK_GRANTED --> CABIN_START: In-cabin zone pass and drive-state nominal
  CABIN_START --> INHIBITED: Session closed or fault latched
  UNLOCK_GRANTED --> INHIBITED: Freshness or certificate fault
```

**Inputs / outputs.** `CH_RangeVerdict`, `CH_CertVerdict`, `CH_NfcVerdict`, `CH_VehState` (E2E from `ECU-IF-CDC`), `CH_KeyToken` (SecOC out to `ECU-BD-PEPS`), `CH_InhibitState` (out). Dual-inverted `inhibit_enable` / `inhibit_enable_inv` storage; fail-deny on any non-OK verdict; `0x85` denied for inhibit and security events. DTCs `B1342`, `B2421`, `U0100`, `U3000` *(illustrative)*.

### 5.4 `SWC-IF-DKEY-WAKE` — Low-Power Wake & Shed Retention

**Block architecture (Diagram D18).** Traces `REQ-IF-DKEY-F02`, `REQ-IF-DKEY-E03`, `REQ-IF-DKEY-S03`.

```mermaid
flowchart LR
  BLEW["BLE wake event"] --> WA["R_WakeArb"]
  NFCW["NFC low-battery reader"] --> NF["R_NfcFallback"]
  PWR["E2E power_mode and shed_level"] --> SA["R_StayAlive"]
  SA --> WA
  NF --> TOKEN["SWC-IF-DKEY-TOKEN backup path"]
  WA --> ENPWR["ECU-EN-PWR wake_req"]
  SA --> DEM["U2103 with power_mode snapshot"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-DKEY-E03`, `REQ-IF-DKEY-S03`.

```mermaid
flowchart TD
  EVT["Low-power wake or shed event"] --> SHED{"shed_level active"}
  SHED -- "Yes" --> RET["Retain key wake with cluster and eCall"]
  SHED -- "No" --> SRC{"BLE or NFC source"}
  SRC -- "NFC" --> NF["Direct-to-applet backup authentication"]
  SRC -- "BLE" --> BLE["Full CCC R3 handshake"]
  BLE --> TOKEN["SWC-IF-DKEY-TOKEN"]
  NF --> TOKEN
  RET --> DEM["U2103 if dip persistent"]
```

**Sequence diagram (Diagram D20).** Crank dip and NFC low-battery backup (traces `UC-IF-DKEY-04`, `UC-IF-DKEY-06`).

```mermaid
sequenceDiagram
  participant CDC as "ECU-IF-CDC"
  participant WAKE as "SWC-IF-DKEY-WAKE"
  participant ENPWR as "ECU-EN-PWR"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  CDC->>WAKE: shed_level active during crank dip assumption
  WAKE->>ENPWR: Retain digital-key wake authority
  Note over WAKE,ENPWR: "RSE then amp then Wi-Fi shed first"
  CDC->>WAKE: Supply restored
  WAKE->>TOKEN: NFC low-battery backup authentication path ready
```

**State machine (Diagram D21).** Traces `REQ-IF-DKEY-E03`, `REQ-IF-DKEY-F02`.

```mermaid
stateDiagram-v2
  [*] --> SLEEP_KEEP
  SLEEP_KEEP --> BLE_WAKE: BLE wake event and supply nominal
  SLEEP_KEEP --> NFC_WAKE: NFC reader field detected
  BLE_WAKE --> ACTIVE: Handshake and ranging session
  NFC_WAKE --> ACTIVE: Direct-to-applet verification
  ACTIVE --> SLEEP_KEEP: Session closed
  ACTIVE --> WAKE_RETAIN: Crank dip or shed_level
  SLEEP_KEEP --> WAKE_RETAIN: Crank dip or shed_level
  WAKE_RETAIN --> SLEEP_KEEP: Supply restored
```

**Inputs / outputs.** `CH_BleWake`, `CH_NfcField`, `CH_VehState` (E2E), `CH_WakeReq` (out to `ECU-EN-PWR`), `CH_NfcVerdict` (out to `TOKEN`), `CH_DemEvent`. DTCs `U2103`, `B2410`, `U3000` *(illustrative)*; stay-alive < 0.05 W quiescent *(assumption)*; physical NFC tap remains available when UWB/BLE or handset battery is unavailable [R1].

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — authentication-to-token and shed-retention view (traces `REQ-IF-DKEY-P01`, `REQ-IF-DKEY-S01`, `REQ-IF-DKEY-E03`):

```mermaid
sequenceDiagram
  participant PHONE as "Handset secure element"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant UWB as "SWC-IF-DKEY-UWB"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  participant PEPS as "ECU-BD-PEPS"
  PHONE->>CERT: BLE authentication and certificate
  CERT->>UWB: Ranging key below 12 h lifetime illustrative max
  UWB->>PHONE: IEEE 802.15.4z HRP STS ranging
  UWB->>TOKEN: Distance-bound pass below 100 ms illustrative
  TOKEN->>PEPS: SecOC key_token below 50 ms illustrative
  Note over TOKEN,PEPS: "Any failed check holds fail-deny inhibit"
```

End-to-end authorisation budget *(illustrative pending OEM HARA and TARA)*: BLE authentication and certificate check <= 40 ms → UWB secure ranging and distance bound <= 60 ms → SecOC `key_token` issuance <= 50 ms, total < 150 ms; stay-alive wake <= 200 ms *(illustrative)*. The 12-hour ranging-key lifetime is a published CCC R3 design value [R2]; all timing values are engineering targets requiring OEM anchor-geometry and RF-coexistence calibration and remain open items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-DKEY` | Open gap / action |
|---|---|---|---|
| CCC Digital Key Release 3.0 combines BLE authentication, UWB secure ranging and mandatory NFC low-battery backup | CCC R3.0 announcement and whitepaper [R1][R2] | `CERT`, `UWB` and `WAKE` implement BLE auth, UWB ToF distance bounding and NFC direct-to-applet backup; distributed anchors match production TCU reality [R12] | Confirm anchor geometry, zone thresholds and NFC reader placement per variant |
| Ranging keys are derived from the authentication handshake, stored in a secure element and limited to 12 hours | CCC Digital Key whitepaper and Common Criteria protection profile [R2][R14] | `REQ-IF-DKEY-P03`, `CERT` and `HAZ-IF-DKEY-009` enforce the 12 h lifetime, revocation and secure-element storage | Complete secure-element lifecycle, revocation latency and key-destruction verification with `ECU-SY-PKI` |
| IEEE 802.15.4z HRP UWB with STS is the anti-relay ranging basis | CCC UWB spectrum position [R3] | `R_StsCheck` and `R_RangeBound` validate STS and distance bound against relay amplification | Complete relay/replay penetration campaign with calibrated attack bench |
| Safety (HARA) and security (TARA) objectives are distinct; catalogue ASIL-B is illustrative | ISO 26262-9:2018 [R7], ISO/SAE 21434:2021 [R4], D5 domain §7 item 2 | Drive-permission inhibit is separated from relay/replay/key-extraction TARA; neither substitutes for the other | Obtain OEM HARA sign-off on ASIL-B inhibit and FTTI, plus TARA risk ratings |
| ISO 21448:2022 SOTIF covers unintended inhibit from anchor occlusion or RF coexistence without internal fault | ISO 21448:2022 [R13] | `HAZ-IF-DKEY-009` documents unintended inhibit and NFC/physical-key recovery *(assumption)* | Complete SOTIF hazard analysis and RF-coexistence campaign |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R8] | `0x29` APCE/ACR preferred for calibration/coding authorization; `0x27` retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R10 07-series EMC and paragraph 3.1.8 RF statement directly govern UWB/BLE/NFC antenna design | UN R10 07 series [R9]; D5 web evidence §1.8 | `REQ-IF-DKEY-E01` and `REQ-IF-DKEY-I03` require 20 MHz–6 GHz immunity, no false grant under BCI and per-market RF statement | Confirm antenna placement, transmit power and RF statement per market |
| UN R155/R156 security and update obligations apply to digital-key firmware | UN R155 [2025/5] [R5], UN R156 01 series [R6] | HSM key storage, gPTP-stamped security events, authenticated coding, signed A/B staging and RXSWIN DID map to CSMS/SUMS | Confirm rollback timing, key lifecycle and privacy handling with CSMS |
| Power and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 3–12 W peak TX, < 0.05 W stay-alive, < 100 ms ranging and < 150 ms total authorisation are not OEM published values | Measure on selected secure element, anchor set and RF front-end before series calibration |

---

## References

1. `[R1]` Car Connectivity Consortium — CCC Publishes Digital Key Release 3.0 (BLE authentication, UWB hands-free passive access and engine start, NFC low-battery backup, mobile device secure element) — https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire — accessed 2026-12-26.
2. `[R2]` CCC Digital Key Whitepaper Approved v2.1 (secure element applet, UWB time-of-flight secure ranging, ranging keys derived from authentication handshake with 12-hour lifetime) — https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf — accessed 2026-12-26.
3. `[R3]` CCC UWB Spectrum Regulatory Position (IEEE 802.15.4z HRP UWB secure ranging with STS, relay-attack resistance) — https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf — accessed 2026-12-26.
4. `[R4]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 TARA, CSIA, incident response) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
5. `[R5]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11 key storage, M16 secure update) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
6. `[R6]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
7. `[R7]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
8. `[R8]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility (20 MHz–6 GHz immunity, para 3.1.8 RF statement) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
10. `[R10]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
11. `[R11]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
12. `[R12]` D5 web-evidenced reality cross-check (CCC R3 UWB + BLE + NFC, distributed UWB anchors, UN R10 07 series RF statement, TARA and SUMS mapping) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.
13. `[R13]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
14. `[R14]` Common Criteria Protection Profile — Car Connectivity Consortium Digital Key (UWB Ranging Secret Key URSK 12 h revocation/destruction bound) — https://commoncriteriaportal.org/nfs/ccpfiles/files/ppfiles/pp0119V2b_pdf.pdf — accessed 2026-12-26.
15. `[R15]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

