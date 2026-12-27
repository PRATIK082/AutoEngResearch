# ECU-IF-DKEY Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-dkey.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md).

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
