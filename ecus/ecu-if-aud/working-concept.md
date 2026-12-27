# ECU-IF-AUD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-IF-AUD` is the audio source mixer and ducking **vECU** mapped from `USER-34`. It arbitrates `audio_focus_token` requests from `ECU-IF-MFM`, safety chime requests from `ECU-IF-IC` / `ECU-IF-HUD` / `ECU-IF-ICU`, acoustic warnings for driver monitoring and charging confirmation chimes (`ISO 15118-20:2022 + Amd 1:2026` session status read-only via `HPC-CENTRAL` [R17]). It outputs a deterministic TDMA bitstream over a **single-main, multi-subordinate A2B daisy-chain** to `ECU-IF-AMP`, `ECU-IF-RSE` and `ECU-IF-MIC` [R15]. The chain is explicitly **not a closed ring**: break detection isolates downstream subordinate nodes and reroutes priority chimes to the surviving upstream speaker group *(assumption topology policy)*.

Safety-relevant acoustic warnings are separated from QM media by a dedicated chime injection path: public cluster documentation cites ASIL-A certification for audio-warning drivers while media mixers remain QM *(public production example, not an allocation for this vehicle)*. `ECU-IF-AUD` therefore implements a QM mixer plus a protected chime arbitration path whose deadline supervision and gain envelope are verified under ISO 26262-9:2018 FFI and dependent-failure analysis [R14]. Under cold-crank or thermal shedding, media zones are muted before the warning chime path is shed *(assumption order)*; eCall audio on `ECU-IF-ECL` remains autonomous from the cockpit audio mixer.

ISO 15005:2017 dialogue management governs warning priority, timing and controllability of acoustic signals [R7]; visual focus/volume indicators rendered on the centre display follow ISO 15008:2017 [R8] and, where a regulated mirror view is presented, ISO 16505:2019/Amd 1:2021 [R9]. Non-AUTOSAR media applications read `audio_focus_state` and zone occupation via the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation [R5][R6].

Four SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-AUD-MIX`, `SWC-IF-AUD-DUCK`, `SWC-IF-AUD-A2BTX`) with `SWC-IF-AUD-DIAG` for UDS/SOVD, 0x31 speaker-sweep interlock and security-event reporting:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-AUD-MIX` | Multi-source PCM mixer, zone routing, sample-rate and gain management | QM DSP partition | QM(B) |
| `SWC-IF-AUD-DUCK` | Audio focus arbitration, safety chime injection, ducking envelope | QM DSP + protected chime gate | QM(B) / ASIL-A(A) chime gate *(illustrative)* |
| `SWC-IF-AUD-A2BTX` | A2B single-main TDMA transport, 16-bit control CRC, daisy-chain break detection, MOST legacy bridge | QM DSP + A2B controller | QM(B) with ASIL-A containment |
| `SWC-IF-AUD-DIAG` | UDS ISO 14229-1 / DoIP / SOVD, DTC snapshot, speaker-sweep routine, VSS/VISS focus publishing | QM AP diagnostic server | QM with safety-event retention |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-AUD` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative)* / fail-safe actuator loop | **Not active.** Audio warning driver is ASIL-A *(illustrative)*; no closed-loop actuation in `ECU-IF-AUD` | `G1` would activate only if a safety-critical active-noise or acoustic-actuator loop were moved to an edge ECU *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **Not active for the mixer.** Class-D power stages and speaker wiring terminate on `ZCU-RR` (`ECU-IF-AMP`); `ECU-IF-MIC` front-end sits on `ZCU-FL` | Catalogue §6; domain §6 |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA → `HPC` | **PASS — decisive.** Multi-zone source mixing, safety chime arbitration and A2B main-node control consolidate on `HPC-COCKPIT` | Domain §1; [R15] A2B single-main topology |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **Not active for the audio partition itself.** Chime deadline supervision inherits `HPC-COCKPIT` G4 safety island where ASIL-A warning allocation is confirmed | ISO 26262-9:2018 Clause 6 FFI [R14]; *(assumption pending HARA)* |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU | **Not active.** MOST legacy media bridge is a QM protocol adapter only, not a certified ASIL algorithm | Would activate if a certified legacy acoustic warning ECU were retained *(assumption)* |

```mermaid
flowchart TD
  START["ECU-IF-AUD placement assessment"] --> G1{"G1 ASIL-D actuator loop"}
  G1 -- "No QM mixer and ASIL-A chime gate" --> G2{"G2 regional amplifier and mic I/O"}
  G2 -- "No amp on ZCU-RR and mic on ZCU-FL" --> G3{"G3 cross-zone mix and A2B main node"}
  G3 -- "Yes HPC-COCKPIT partition" --> G4{"G4 independent safety supervisor"}
  G4 -- "Inherited warning supervisor" --> G5{"G5 certified legacy ASIL black box"}
  G5 -- "No carry-over today" --> HPC["Place G3 vECU on HPC-COCKPIT"]
  G1 -- "Yes future acoustic actuator loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes legacy certified audio module" --> LEG["Activate G5 dedicated ECU via gateway"]
```

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` audio DSP / cockpit SoC partition; A2B main node drives daisy-chain to `ECU-IF-AMP` and `ECU-IF-RSE`; `ECU-IF-MIC` on `ZCU-FL` upstreams PCM | Catalogue §6, gates G3 |
| SoC class | Audio DSP with hardware sample-rate conversion, TDMA A2B controller, hardware gain/DCRC and HSM *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD, DDS, MACsec), `ara::diag` (UDS ISO 14229-1 over DoIP ISO 13400-2, SOVD), `ara::ucm`, Automotive API Gateway VSS/VISS [R1]–[R6]; gPTP (IEEE 802.1AS) | [R1]–[R6] |
| External interfaces | A2B single-main multi-subordinate daisy-chain: 50 Mbps, deterministic transport slightly over two samples (< 50 µs at 48 kHz), 16-bit CRC on control/status, up to 32 downstream and 32 upstream 12/16/24-bit channels, up to 50 W bus power on one differential pair, 15 m between AD242x nodes (up to 16 nodes and 30 m for AD2437) [R15]; MOST legacy bridge *(assumption)*; 100/1000BASE-T1 backbone with MACsec | [R15] *(sourced bus envelope)*; [R4] |
| Supply voltage | 9–16 V nominal LV rail; cold-crank dip to 2.8 V for 15 ms then recovery to 6 V *(public ISO 16750-2 cold-crank example, applied as assumption)* | [R16] |
| Electrical power | Share of `HPC-COCKPIT` 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; audio DSP partition 3–8 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; DSP throttles media channels before amplifier derate above 85 degC *(illustrative)* | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07 series vehicle/ESA immunity 20 MHz–6 GHz (10 V/m over > 90 % of 2–6 GHz, minimum 8 V/m above 2 GHz; eCall audibility tested before/during/after irradiation) and paragraph 3.1.8 RF statement; ISO 16750-2 transients | [R10] *(public test scope)* |
| Timing envelope | A2B transport < 50 µs at 48 kHz [R15]; DSP/ducking buffer and focus switch < 10 ms *(illustrative)* — distinct from bus transport latency; diagnostic session activation < 2 s *(illustrative)* | `PERF-IF-002`; [R15]; GAP-D5-06 |
| Safety / FFI allocation | QM(B) media function + ASIL-A(A) acoustic warning chime gate *(illustrative pending OEM HARA)*; FFI evidence via DSP memory partitioning, budgeted CPU and E2E-protected chime request | ISO 26262-9:2018 Clause 5.4.9, Clause 6–7 [R14]; *(illustrative)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-AUD` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Front cabin zone, safety chime bus and basic media mix *(assumption)* | Premium amplifier, ANC and RSE disabled *(assumption)*; eCall audio retained | Single A2B sub-chain with reduced channel count *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Multi-zone mix, rear-seat focus isolation, ANC reference routing *(assumption)* | All 18 D5 functions enabled *(assumption)*; full A2B daisy-chain | Full 16-node / 30 m chain budget and 32-channel downstream limit [R15] |
| `VAR-CVAN-001` (commercial van) | Cab-only zone plus cargo warning chime, reduced media sources *(assumption)* | Gesture, HUD and RSE disabled *(assumption)*; eCall retained | Higher acoustic warning sound-pressure target in cab noise *(assumption)* |

Variant coding is written only under `0x29` Authentication + `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R2][R12]. Audio-zone parameter activation is rejected while any ASIL-A warning chime is latched *(assumption policy)*.

---
