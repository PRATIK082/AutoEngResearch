# ECU-IF-AUD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

# ECU-IF-AUD — Audio System ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-IF-AUD` — Audio System ECU (`USER-34`) · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host / SoC class / Stack / Safety / Placement:** `HPC-COCKPIT` partition · Audio DSP / cockpit SoC *(illustrative)* · SOME/IP, A2B, MOST legacy bridge, AUTOSAR AP R24-11 VSS/VISS client · QM media and ASIL-A acoustic warning driver *(illustrative pending OEM HARA; domain baseline QM)* · HPC (`G3`)  
**Input provenance:** `USER-34` [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · `WEB-A##` / `WEB-B##` [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · `DERIVED` from [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md)  
**Baseline:** [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; all unsourced numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard. Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-AUD-01` | IG_ON / KL30 wake; cold start | `DUCK`, `A2BTX`, `ECU-IF-AMP`, `ECU-IF-MIC` | A2B single-main synchronisation at 48 kHz established and chime path verified before media unmute *(assumption order)* | `REQ-IF-AUD-F01`, `REQ-IF-AUD-P01` |
| `UC-IF-AUD-02` | ADAS take-over / door-ajar / seat-belt warning | `DUCK`, `MIX`, `ECU-IF-IC`, `ECU-IF-AMP` | Media ducked within < 10 ms *(illustrative)* and warning chime routed on protected priority channel per ISO 15005 [R7] | `REQ-IF-AUD-F02`, `REQ-IF-AUD-S01` |
| `UC-IF-AUD-03` | A2B daisy-chain cable break mid-chain | `A2BTX`, `DUCK`, `ECU-IF-AMP`, `ECU-SY-DEM` | Downstream subordinates isolated; upstream speaker group carries warning chime; `B2573` latched | `REQ-IF-AUD-F03`, `REQ-IF-AUD-S02` |
| `UC-IF-AUD-04` | Navigation turn chime plus media plus voice assistant focus contention | `MIX`, `DUCK`, `ECU-IF-MFM`, `ECU-IF-VR`, `ECU-IF-ICU` | Single-token focus arbitration; safety chime always pre-empts; visual focus indication legible per ISO 15008 [R8] | `REQ-IF-AUD-F04`, `REQ-IF-AUD-I02` |
| `UC-IF-AUD-05` | ISO 15118-20 charging confirmation or charge-complete event | `MIX`, `DUCK`, `HPC-CENTRAL`, `ECU-EN-ISO15118` | Read-only session-status chime played without exposing TLS 1.3 contract-certificate credentials to QM audio partition [R17] | `REQ-IF-AUD-F05`, `REQ-IF-AUD-SEC02` |
| `UC-IF-AUD-06` | Workshop speaker sweep, audio tamper or forensic read | `DIAG`, `ECU-NW-DIAG`, `ECU-SY-DEM`, `ECU-SY-SOC` | `0x29` + `0x31` speaker sweep aborts if drive state active; `0x19` snapshot and RXSWIN DID readback | `REQ-IF-AUD-D01`, `REQ-IF-AUD-D02` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-AUD-F01` | Functional | Mix cabin media, navigation, voice and warning sources into up to 32 downstream A2B channels with zone routing and sample-rate conversion [R15] | `FR-IF-002`, `IF-IF-002`; [R15] | ATP zone-routing and channel-capacity test | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-RSE` |
| `REQ-IF-AUD-F02` | Functional | Duck active media and inject priority warning chimes from `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-ICU` and `ECU-IF-VR` under ISO 15005 dialogue priorities [R7] | `FR-IF-002`; ISO 15005:2017 [R7] | ATP focus-contention and pre-emption matrix | `ECU-IF-AUD`, `ECU-IF-IC`, `ECU-IF-HUD` |
| `REQ-IF-AUD-F03` | Functional | Supervise A2B single-main daisy-chain health (16-bit control/status CRC, node presence, cable break) and reroute priority chimes to surviving upstream speaker group | GAP-D5-05 *(A2B is a daisy-chain, not a ring)*; [R15] | ATP break-injection and failover chime audibility test | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-MIC` |
| `REQ-IF-AUD-F04` | Functional | Enforce single `audio_focus_token` across media, voice and navigation; publish focus state to HMI for ISO 15008 legible indication [R8] | `FR-IF-002`; ISO 15008:2017 [R8] | ATP multi-request arbitration test | `ECU-IF-AUD`, `ECU-IF-MFM`, `ECU-IF-ICU` |
| `REQ-IF-AUD-F05` | Functional | Play read-only charging confirmation chimes from ISO 15118-20 session status [R17] via `HPC-CENTRAL`; never expose charging-control or contract-certificate operations to the QM audio partition | ISO 15118-20:2022/Amd 1:2026 [R17]; safety-bus isolation *(assumption)* | ATP negative charging-control interface test | `ECU-IF-AUD`, `ECU-EN-ISO15118`, `HPC-CENTRAL` |
| `REQ-IF-AUD-P01` | Performance / timing | A2B deterministic transport latency shall remain < 50 µs at 48 kHz main sync [R15]; DSP/ducking buffer and focus switch shall complete below 10 ms *(illustrative)* | `PERF-IF-002`; [R15] *(bus)*; GAP-D5-06 *(split bus vs DSP)* | STP bus-transport measurement plus DSP loop-latency bench | `ECU-IF-AUD`, `ECU-IF-AMP` |
| `REQ-IF-AUD-P02` | Performance / timing | Priority warning chime onset from valid `chime_req` to A2B frame emission shall stay below 10 ms *(illustrative)* and within OEM warning-onset budget *(assumption)* | `PERF-IF-002` *(illustrative)* | STP worst-case CPU-load HIL latency measurement | `ECU-IF-AUD`, `ECU-IF-IC` |
| `REQ-IF-AUD-P03` | Performance / timing | A2B node re-discovery after daisy-chain recovery shall complete within 500 ms *(illustrative)* while retaining upstream warning chime capability | GAP-D5-08 / [R15] *(assumption recovery target)* | STP cable-unplug/replug recovery test | `ECU-IF-AUD`, `ECU-IF-AMP` |
| `REQ-IF-AUD-S01` | Safety | Safety chime injection path shall be independent of QM media decoding and shall hold a defined fail-safe chime cadence on `chime_req` E2E timeout *(illustrative ASIL-A audio driver)* | ISO 26262-9:2018 FFI [R14]; public ASIL-A audio-driver example *(illustrative)* | STP QM CPU starvation and E2E corruption test | `ECU-IF-AUD`, `ECU-IF-IC`, `ECU-IF-AMP` |
| `REQ-IF-AUD-S02` | Safety | On A2B 16-bit CRC error, daisy-chain break or subordinate loss, isolate the faulty branch, preserve upstream warning chimes and report a Dem event [R15] | `SAF-IF-003` context; [R15] 16-bit control CRC | STP CRC-corruption and chain-break fault injection | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-ICU` |
| `REQ-IF-AUD-S03` | Safety | Under low-voltage shedding or DSP overtemperature, mute media zones and RSE before reducing warning chime gain; never suppress an active safety chime | `SAF-IF-005`; load-shed order *(assumption)* | STP crank-dip and thermal-shed acoustic verification | `ECU-IF-AUD`, `ECU-EN-TSUP`, `ECU-IF-AMP` |
| `REQ-IF-AUD-SEC01` | Security | Non-AUTOSAR media applications shall read `audio_focus_state` and zone occupancy only through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) with deny-by-default authorisation and event reporting | `SEC-IF-006`; [R5][R6]; UN R155 [R11] | STP unauthorised VISS path/role test and audit-log check | `ECU-IF-AUD`, `ECU-IF-ICU`, `ECU-SY-SOC` |
| `REQ-IF-AUD-SEC02` | Security | Backbone SOME/IP audio-control traffic shall use MACsec and VLAN separation; media content paths shall have no route to the safety chime gate or vehicle control bus | `SEC-IF-002`; [R4][R6] | STP rogue SOME/IP-SD injection and pivot test | `ECU-IF-AUD`, `ECU-NW-FW`, `ECU-IF-MFM` |
| `REQ-IF-AUD-SEC03` | Security | Diagnostic writes and speaker-sweep routines shall require `0x29` Authentication; gPTP-stamped tamper and unauthorized-focus events shall be forwarded to `ECU-SY-SOC` | `SEC-IF-005`; [R2]; UN R155 [R11] | STP auth-bypass and audit-integrity test | `ECU-IF-AUD`, `ECU-SY-DEM`, `ECU-SY-SOC` |
| `REQ-IF-AUD-D01` | Diagnostics | Expose UDS ISO 14229-1 services via per-SoftwareCluster diagnostic server over DoIP ISO 13400-2 and SOVD; latch `B2573`, `U0100`, `B1342` *(illustrative OEM assignments)* with gPTP-stamped `power_mode` and `a2b_chain_state` snapshots | `DIAG-IF-001`–`DIAG-IF-003`; [R2] | ITP+STP DTC latch, snapshot and ageing test | `ECU-IF-AUD`, `ECU-SY-DEM`, `ECU-NW-DIAG` |
| `REQ-IF-AUD-D02` | Diagnostics | Distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026; require `0x29` before `0x2E` zone coding and `0x31` speaker sweep; abort `0x31` when safety-relevant drive state is active and never suppress ASIL-A chime events with `0x85` | `DIAG-IF-004`; [R2] | STP routine-abort interlock and `0x85` retention test | `ECU-IF-AUD`, `ECU-SY-DCM` |
| `REQ-IF-AUD-D03` | Diagnostics | Read VIN `F190`, software version `F195`, A2B topology map DID and RXSWIN plus integrity-validation-data via OBD/DoIP/UDS | `DIAG-IF-003`; UN R156 para 7.2.1.2.2 [R12] | STP DID readback and RXSWIN integrity check | `ECU-IF-AUD`, `ECU-SY-OTA` |
| `REQ-IF-AUD-V01` | Configuration / variant | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select node count, channel map, zone gains and MOST legacy bridge enablement *(assumption)* | `VAR-IF-001`–`VAR-IF-003` | ATP variant-matrix BOM and A2B topology audit | `ECU-IF-AUD`, `ECU-IF-AMP` |
| `REQ-IF-AUD-V02` | Configuration / variant | Variant and zone coding shall be written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; [R2][R12] | STP unauthorised-write rejection and power-cut-during-write test | `ECU-IF-AUD`, `ECU-SY-DEM` |
| `REQ-IF-AUD-V03` | Configuration / variant | A/B audio firmware and zone-map updates shall roll back to the last verified configuration on interrupted flash or integrity failure | UN R156 para 7.2.2.1 [R12]; [R3] | STP interrupted-update and rollback test | `ECU-IF-AUD`, `ECU-SY-UCM` |
| `REQ-IF-AUD-I01` | Interface | A2B shall operate as a single-main, multi-subordinate daisy-chain at 48 kHz main sync with 16-bit control/status CRC and explicit break detection; it shall never be modelled as a closed ring | GAP-D5-05; [R15] | ITP A2B topology, CRC and break test | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-MIC` |
| `REQ-IF-AUD-I02` | Interface | Service-oriented audio control shall use SOME/IP + SOME/IP-SD over `ara::com` with big-endian network byte order and MACsec; ISO 15005 priority token and ISO 15008 visual-focus state shall be exposed via VSS/VISS | `IF-IF-001`; [R4][R5][R7][R8] | ITP SOME/IP, MACsec and VISS conformance test | `ECU-IF-AUD`, `ECU-IF-MFM`, `ECU-IF-ICU` |
| `REQ-IF-AUD-I03` | Interface | Physical units and formats shall be `Hz` for sample rate, `ms` for buffer latency, `dB` for ducking gain and `enum` for `audio_focus_token` *(assumption dictionary)* | `IF-IF-005` *(assumption)* | ITP signal-unit and golden-vector test | All D5 audio peers |
| `REQ-IF-AUD-E01` | Environmental / EMC / power | A2B main node, chime amplifier interface and microphone return shall meet UN R10 07-series immunity 20 MHz–6 GHz with no loss of warning-chime audibility; paragraph 3.1.8 RF statement applies to fitted radio transmitters | [R10] *(public test scope; eCall immunity test)* | STP ALSE/BCI 20 MHz–6 GHz with active chime monitoring | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-MIC` |
| `REQ-IF-AUD-E02` | Environmental / EMC / power | Junction limit 105 degC *(illustrative)* and ambient -40 to +85 degC *(assumption)* shall enforce media-channel derate before output-stage shutdown; cold-crank dip to 2.8 V / 15 ms *(public example)* shall not corrupt zone coding | `ENV-IF-003`; [R16] | STP thermal-chamber and crank-dip test | `ECU-IF-AUD`, `ECU-EN-TSUP` |
| `REQ-IF-AUD-E03` | Environmental / EMC / power | Sleep quiescent share < 0.5 W for `HPC-COCKPIT` *(illustrative)*; shed order RSE → amplifier → Wi-Fi → centre-display dimming retains cluster, eCall and key wake *(assumption)* | `ENV-IF-004` *(illustrative / assumption)* | STP quiescent-current and shed/recovery test | `ECU-IF-AUD`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Every artifact carries `**Status**: Approved` as the target design-baseline gate; `**Implements**:` directives bind implementation tasks to requirement IDs (plain-code tooling: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

| Level | Development artifact | Paired test artifact | Implements | Status | Evidence / acceptance |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-AUD-001` domain audio allocation | `ATP-IF-AUD-DOM-001` | `**Implements**: FR-IF-002, PERF-IF-002, VAR-IF-002` | `**Status**: Approved` | Domain §3 and §6 trace review |
| `SYS.1` | `SYS1-IF-AUD-002` vehicle acoustic warning and focus allocation | `ATP-IF-AUD-SYS1-002` | `**Implements**: REQ-IF-AUD-F01, REQ-IF-AUD-F02, REQ-IF-AUD-S01` | `**Status**: Approved` | ISO 15005 warning-priority matrix [R7] |
| `HAZ` | `HAZ-IF-AUD-009` chime loss / focus starvation hazard *(illustrative ASIL-A)* | `STP-IF-AUD-HAZ-009` | `**Implements**: REQ-IF-AUD-S01, REQ-IF-AUD-S02, REQ-IF-AUD-S03` | `**Status**: Approved` | FFI and chain-break fault-injection campaign [R14][R15] |
| `SYS.2` | `SYS2-IF-AUD-003` partition, A2B topology and VSS/VISS allocation | `STP-IF-AUD-SYS2-003` | `**Implements**: REQ-IF-AUD-I01, REQ-IF-AUD-I02, REQ-IF-AUD-SEC01` | `**Status**: Approved` | Topology and interface contract review [R5][R15] |
| `HWE` | `HWE-IF-AUD-004` audio DSP, A2B controller, MOST bridge, eFuse hooks | `STP-IF-AUD-HWE-004` | `**Implements**: REQ-IF-AUD-E01, REQ-IF-AUD-E02, REQ-IF-AUD-E03` | `**Status**: Approved` | UN R10 07 immunity and thermal/crank bench [R10][R16] |
| `SWE.1` | `SWE1-IF-AUD-005` software requirements per SWC | `ATP-IF-AUD-SWE1-005` | `**Implements**: REQ-IF-AUD-F01..F05, REQ-IF-AUD-D01..D03` | `**Status**: Approved` | Requirements review and bidirectional trace |
| `SWE.2` | `SWE2-IF-AUD-006` SWC architecture and dynamic behaviour | `ITP-IF-AUD-SWE2-006` | `**Implements**: REQ-IF-AUD-P01..P03, REQ-IF-AUD-SEC02..SEC03` | `**Status**: Approved` | vECU integration and daisy-chain bench |
| `SWE.3` | `SWE3-IF-AUD-007` detailed design, runnables, ducking envelope | `UTP-IF-AUD-SWE3-007` | `**Implements**: REQ-IF-AUD-S01, REQ-IF-AUD-S02, REQ-IF-AUD-V03` | `**Status**: Approved` | Unit test, MISRA/CERT review and gain-bound proof |
| `SWE.4` | `SWE4-IF-AUD-008` unit verification and code metrics | `UTP-IF-AUD-SWE4-008` | `**Implements**: REQ-IF-AUD-I03, REQ-IF-AUD-D02` | `**Status**: Approved` | Unit coverage and static-analysis report |

```mermaid
flowchart LR
  DOM["DOM-IF-AUD-001 with ATP-IF-AUD-DOM-001"] --> SYS1["SYS.1 SYS1-IF-AUD-002 with ATP-IF-AUD-SYS1-002"]
  SYS1 --> SYS2["SYS.2 SYS2-IF-AUD-003 with STP-IF-AUD-SYS2-003"]
  SYS1 --> HAZ["HAZ HAZ-IF-AUD-009 with STP-IF-AUD-HAZ-009"]
  SYS2 --> HWE["HWE HWE-IF-AUD-004 with STP-IF-AUD-HWE-004"]
  SYS2 --> SWE1["SWE.1 SWE1-IF-AUD-005 with ATP-IF-AUD-SWE1-005"]
  HAZ --> SWE1
  SWE1 --> SWE2["SWE.2 SWE2-IF-AUD-006 with ITP-IF-AUD-SWE2-006"]
  SWE2 --> SWE3["SWE.3 SWE3-IF-AUD-007 with UTP-IF-AUD-SWE3-007"]
  SWE3 --> SWE4["SWE.4 SWE4-IF-AUD-008 with UTP-IF-AUD-SWE4-008"]
  HWE --> TRACE["Bidirectional traceability matrix and safety assessment"]
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  MFM["ECU-IF-MFM focus tokens"] --> MIX["SWC-IF-AUD-MIX"]
  VR["ECU-IF-VR voice output"] --> MIX
  ISO["ECU-EN-ISO15118 via HPC-CENTRAL"] --> MIX
  IC["ECU-IF-IC and ECU-IF-HUD chime requests"] --> DUCK["SWC-IF-AUD-DUCK"]
  MIX --> DUCK
  DUCK --> A2B["SWC-IF-AUD-A2BTX A2B single-main"]
  A2B --> AMP["ECU-IF-AMP ZCU-RR class D"]
  A2B --> MIC["ECU-IF-MIC ZCU-FL return PCM"]
  A2B --> RSE["ECU-IF-RSE rear zone"]
  DUCK --> DIAG["SWC-IF-AUD-DIAG"]
  DIAG --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-AUD-MIX` | Source decoding, sample-rate conversion, zone mixing, gain staging | QM(B) | 2 ms / 48 kHz frame *(illustrative)* | `R_SrcDecode`, `R_ZoneMix`, `R_GainStage` |
| `SWC-IF-AUD-DUCK` | Focus-token arbitration, ISO 15005 chime priority, ducking envelope and fail-safe chime cadence | QM(B) / ASIL-A(A) chime gate *(illustrative)* | 1 ms / event *(illustrative)* | `R_FocusArb`, `R_ChimeInject`, `R_DuckEnv` |
| `SWC-IF-AUD-A2BTX` | A2B 48 kHz TDMA scheduling, 16-bit control CRC, break/loss supervision, MOST legacy bridge | QM(B) with ASIL-A containment | 48 kHz frame | `R_TdmaSched`, `R_CrcCheck`, `R_BreakDetect` |
| `SWC-IF-AUD-DIAG` | UDS/DoIP/SOVD, DTC snapshot, `0x31` speaker sweep interlock, VSS/VISS focus publication | QM with safety-event retention | 20 ms / event | `R_DiagDispatch`, `R_SweepGuard`, `R_VissPublish` |

```mermaid
stateDiagram-v2
  [*] --> AUD_OFF
  AUD_OFF --> AUD_SYNC: KL30 wake and A2B 48 kHz sync established
  AUD_SYNC --> AUD_MEDIA: Focus token granted and no warning active
  AUD_MEDIA --> AUD_DUCKED: Priority chime or voice prompt arrives
  AUD_DUCKED --> AUD_MEDIA: Chime complete and debounce elapsed
  AUD_SYNC --> AUD_CHIME_ONLY: Boot or cold crank with media muted
  AUD_MEDIA --> AUD_CHAIN_DEGRADED: A2B CRC or daisy-chain break
  AUD_DUCKED --> AUD_CHAIN_DEGRADED: Downstream subordinate lost
  AUD_CHAIN_DEGRADED --> AUD_CHIME_ONLY: Isolate branch and keep upstream chime group
  AUD_CHIME_ONLY --> AUD_SYNC: Chain recovered and nodes rediscovered
  AUD_MEDIA --> AUD_OFF: KL30 sleep
```

---

## 5. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 5.1 `SWC-IF-AUD-MIX` — Multi-Source PCM Mixer and Zone Router

**Block architecture (Diagram D1).** Traces `REQ-IF-AUD-F01`, `REQ-IF-AUD-F04`, `REQ-IF-AUD-P01`. Media sources (navigation prompts, voice assistant, Media sessions, ISO 15118 charging confirmation chimes [R17]) are decoded into a common 48 kHz PCM domain; `R_ZoneMix` applies per-zone gain before handing the stream to `SWC-IF-AUD-DUCK`. No media stream can bypass the ducking gate.

```mermaid
flowchart LR
  MED["Media sessions via ECU-IF-MFM"] --> DEC["R_SrcDecode to 48 kHz PCM"]
  NAV["Navigation prompt via ECU-IF-NAV"] --> DEC
  ISO["ISO 15118 status chime via HPC-CENTRAL"] --> DEC
  DEC --> ZM["R_ZoneMix front rear and cab"]
  ZM --> GS["R_GainStage with thermal limit"]
  GS --> DUCK["SWC-IF-AUD-DUCK"]
  GS --> DIAG["SWC-IF-AUD-DIAG B2573"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-AUD-04`, `REQ-IF-AUD-F04`, ISO 15008 [R8].

```mermaid
flowchart TD
  SRC["Source stream request"] --> TOK{"audio_focus_token matches source"}
  TOK -- "No" --> MUTE["Fail-safe mute non-owner source"]
  TOK -- "Yes" --> RATE{"Sample rate convertible to 48 kHz"}
  RATE -- "No" --> DROP["Drop stream and latch B2573"]
  RATE -- "Yes" --> THERM{"Thermal or supply derate active"}
  THERM -- "Yes" --> DERATE["Reduce media gain and keep warning headroom"]
  THERM -- "No" --> MIX["Mix into zone buffer"]
  MUTE --> DUCK["Forward ducking gate"]
  DROP --> DUCK
  DERATE --> DUCK
  MIX --> DUCK
```

**Sequence diagram (Diagram D3).** Focus handover between voice prompt and media (traces `REQ-IF-AUD-F04`, `UC-IF-AUD-04`).

```mermaid
sequenceDiagram
  participant MFM as "ECU-IF-MFM"
  participant MIX as "SWC-IF-AUD-MIX"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant VISS as "SWC-IF-AUD-DIAG"
  participant ICU as "ECU-IF-ICU"
  MFM->>MIX: Grant audio_focus_token to voice assistant
  MIX->>MIX: R_SrcDecode and R_ZoneMix with media muted
  MIX->>DUCK: Forward voice PCM with focus claim
  DUCK->>VISS: Publish audio_focus_state via VSS VISS
  VISS->>ICU: authorised focus indication
  Note over MIX,ICU: "Visual indicator meets ISO 15008 legibility and glance budget"
  MFM->>MIX: Revoke token and restore media session
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_MediaSrc` | In | SOME/IP media stream and `media_session` | PCM / struct | Event | MACsec + allowlist |
| `CH_FocusTok` | In | `audio_focus_token` from `ECU-IF-MFM` | Enum + token | Event | Monotonic counter + auth |
| `CH_IsoChime` | In | Read-only ISO 15118-20 session-status chime trigger [R17] | Enum | Event | TLS 1.3 via `HPC-CENTRAL` |
| `CH_MixPcm` | Out | 48 kHz zone PCM to `DUCK` | PCM frame | 1 ms *(illustrative)* | Internal CRC + deadline |

**Scheduling and calibration.** 2 ms *(illustrative)* or 48 kHz frame driven, ≤ 1 ms WCET *(illustrative)*. Calibration: DSP/ducking buffer < 10 ms *(illustrative; distinct from A2B transport < 50 µs [R15])*, zone gain ceiling *(assumption)*, thermal media derate start 85 degC *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unsupported sample rate or decoder fault | `R_SrcDecode` format check | Drop source; retain warning headroom | `B2573` | `0x22` DID `F195`; `0x31` audio-loop routine |
| Focus token collision | Token arbiter in `DUCK` | Mute non-owner source | `U2101` | `0x19` snapshot with focus state |
| Thermal gain overrun | On-die sensor | Media derate before amplifier shutdown | `B1342` | `0x2E` gain coding under `0x29` auth |

### 5.2 `SWC-IF-AUD-DUCK` — Focus Arbitration and Protected Chime Injection

**Block architecture (Diagram D4).** Traces `REQ-IF-AUD-F02`, `REQ-IF-AUD-S01`, `REQ-IF-AUD-P02`. `R_FocusArb` assigns strict priority: safety chime > eCall/status audio > voice prompt > navigation prompt > media [R7]. `R_DuckEnv` applies a bounded attenuation ramp so that a media transient cannot mask a warning; on `chime_req` E2E timeout the protected gate emits a defined fail-safe chime cadence *(assumption)*.

```mermaid
flowchart LR
  CHIME["ECU-IF-IC and ECU-IF-HUD chime_req"] --> EE["E2E CRC counter deadline check"]
  MIX["SWC-IF-AUD-MIX PCM"] --> FA["R_FocusArb priority table"]
  EE --> FA
  FA --> EN["R_DuckEnv bounded attack release ramp"]
  EN --> INJ["R_ChimeInject protected gate"]
  INJ --> A2B["SWC-IF-AUD-A2BTX"]
  FA --> DIAG["SWC-IF-AUD-DIAG"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-AUD-02`, `REQ-IF-AUD-S01`, ISO 15005 [R7].

```mermaid
flowchart TD
  REQ["Priority event or E2E timeout"] --> CHK{"Safety chime E2E valid"}
  CHK -- "No timeout" --> FS["Fail-safe chime cadence and latch B2573"]
  CHK -- "Yes" --> PRIO{"Safety chime active"}
  PRIO -- "Yes" --> DUCK["Ramp media down within 10 ms illustrative"]
  PRIO -- "No" --> VOICE{"Voice or navigation prompt active"}
  VOICE -- "Yes" --> DUCK2["Duck media to prompt headroom"]
  VOICE -- "No" --> REST["Restore media gain after debounce"]
  DUCK --> INJ["Inject priority chime on protected gate"]
  FS --> INJ
  DUCK2 --> INJ
  INJ --> A2B["A2B upstream frame emission"]
```

**Sequence diagram (Diagram D6).** Take-over chime pre-emption and E2E timeout fallback (traces `REQ-IF-AUD-P02`, `REQ-IF-AUD-S01`).

```mermaid
sequenceDiagram
  participant IC as "ECU-IF-IC safety island"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant MIX as "SWC-IF-AUD-MIX"
  participant A2B as "SWC-IF-AUD-A2BTX"
  participant AMP as "ECU-IF-AMP"
  participant DEM as "ECU-SY-DEM"
  IC->>DUCK: chime_req with CRC counter and deadline
  DUCK->>DUCK: E2E verify and ISO 15005 priority arbitration
  DUCK->>MIX: Duck media within 10 ms illustrative
  DUCK->>A2B: Inject priority chime within 10 ms illustrative
  A2B->>AMP: TDMA frame with 16-bit control CRC
  IC--xDUCK: E2E counter break on next chime_req
  DUCK->>A2B: Fail-safe chime cadence
  DUCK->>DEM: Latch B2573 with power_mode snapshot
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_ChimeReq` | In | `chime_req`, `chime_id`, `prio` | Enum + u8 | Event | CRC-8 / 4-bit counter / deadline *(illustrative)* |
| `CH_MixPcm` | In | 48 kHz zone PCM | PCM frame | 1 ms | Internal CRC |
| `CH_DuckCmd` | Out | Gain ramp target and hold time | dB, ms | Event | Dual-inverted gate |
| `CH_ChimePcm` | Out | Priority chime PCM to `A2BTX` | PCM frame | 1 ms | Protected channel + deadline |

**Scheduling and calibration.** 1 ms cyclic / event *(illustrative)*, ≤ 0.5 ms WCET *(illustrative)* on isolated DSP core. Calibration: duck attack < 10 ms *(illustrative)*, release debounce 300 ms *(assumption)*, fail-safe chime cadence and gain ceiling *(assumption)*, E2E timeout 50 ms *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| `chime_req` E2E loss | CRC/counter/deadline | Fail-safe chime cadence; mute media | `B2573`, `U0100` | `0x19` snapshot; `0x85` denied for chime faults |
| Focus starvation / token storm | `R_FocusArb` token-age monitor | Deny new tokens; hold safety chime priority | `U2101`, `U3000` | `0x22` DID `F195`; IdsM event |
| Ducking envelope violation | Output gain range monitor | Clamp gain and force media mute | `B1342` | `0x2E` parameter coding under `0x29` auth |

### 5.3 `SWC-IF-AUD-A2BTX` — A2B Single-Main Transport and Chain Supervision

**Block architecture (Diagram D7).** Traces `REQ-IF-AUD-F03`, `REQ-IF-AUD-I01`, `REQ-IF-AUD-P01`. A single A2B main node schedules deterministic 48 kHz TDMA frames across a daisy-chain of subordinate nodes; 16-bit control/status CRC protects configuration and fault reporting [R15]. A QM MOST legacy bridge is encapsulated behind the same stream interface if the variant requires it *(assumption)*.

```mermaid
flowchart LR
  PCM["SWC-IF-AUD-DUCK PCM"] --> TDMA["R_TdmaSched 48 kHz main node"]
  CFG["Variant A2B node map"] --> TDMA
  TDMA --> WIRE["A2B single-main daisy-chain"]
  WIRE --> SUB1["ECU-IF-AMP subordinate"]
  SUB1 --> SUB2["ECU-IF-RSE subordinate"]
  WIRE --> CRC["R_CrcCheck 16-bit control CRC"]
  CRC --> BRK["R_BreakDetect presence and break"]
  BRK --> DUCK["SWC-IF-AUD-DUCK upstream failover"]
  BRK --> DIAG["SWC-IF-AUD-DIAG B2573"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-AUD-03`, `REQ-IF-AUD-S02`.

```mermaid
flowchart TD
  FRAME["48 kHz TDMA frame"] --> CRC{"16-bit control CRC valid"}
  CRC -- "No" --> ISO["Ignore subordinate control word and latch B2573"]
  CRC -- "Yes" --> PRES{"All configured nodes present"}
  PRES -- "Yes" --> NOM["Nominal daisy-chain playback"]
  PRES -- "No" --> BREAK{"Break upstream or downstream of warning group"}
  BREAK -- "Downstream" --> FAILOVER["Isolate downstream and keep upstream warning chime"]
  BREAK -- "Upstream" --> SAFE["Fail-safe local main-node chime and eCall audio autonomy"]
  ISO --> FAILOVER
  FAILOVER --> DEM["Store gPTP snapshot and request recovery"]
  SAFE --> DEM
```

**Sequence diagram (Diagram D9).** Daisy-chain break detection and upstream chime preservation (traces `UC-IF-AUD-03`, `REQ-IF-AUD-F03`).

```mermaid
sequenceDiagram
  participant AMP1 as "Upstream speaker node"
  participant A2B as "SWC-IF-AUD-A2BTX main node"
  participant AMP2 as "Downstream speaker node"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant DEM as "ECU-SY-DEM"
  A2B->>AMP1: TDMA frame with 16-bit control CRC
  A2B->>AMP2: Forwarded daisy-chain frame
  AMP2--xA2B: Presence lost and CRC error
  A2B->>A2B: R_BreakDetect isolates downstream branch
  A2B->>DUCK: Request priority chime reroute to upstream group
  DUCK->>AMP1: Chime remains audible within 10 ms illustrative
  A2B->>DEM: Latch B2573 with a2b_chain_state snapshot
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_BreakDetect` gain clamp).** Bounded loop, explicit fail-safe branch, no overflow:

```c
#include <stdint.h>
#include <stdbool.h>

#define AUD_MAX_NODES 16U
#define AUD_GAIN_MAX_DB 60U

uint8_t Aud_ChainGuard(const uint16_t crc_mask[AUD_MAX_NODES],
                       const bool present[AUD_MAX_NODES],
                       uint32_t node_count, uint8_t *gain_db)
{
    uint32_t i;
    bool upstream_ok = false;
    if ((crc_mask == NULL) || (present == NULL) || (gain_db == NULL) ||
        (node_count > AUD_MAX_NODES)) {
        return 1U;                  /* fail-safe: deny chain playback */
    }
    for (i = 0U; i < node_count; ++i) {
        if ((crc_mask[i] == 0U) && (present[i] == true)) {
            upstream_ok = true;
            break;                  /* first healthy upstream node */
        }
    }
    if (upstream_ok == false) {
        return 1U;                  /* fail-safe: local main-node chime only */
    }
    if (*gain_db > AUD_GAIN_MAX_DB) {
        *gain_db = AUD_GAIN_MAX_DB; /* safety headroom clamp */
    }
    return 0U;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_ChimePcm` | In | Protected priority chime PCM | PCM frame | 1 ms | Internal deadline |
| `CH_NodeMap` | In | Variant A2B node list and channel map | Array | Event | Hash + UCM signature |
| `CH_A2BBus` | In / Out | `a2b_stream`, `a2b_chain_state`, `mic_pcm` [R15] | 50 Mbps TDMA | 48 kHz | 16-bit control CRC + link supervision |
| `CH_ChainFault` | Out | `a2b_break`, `crc_error` to `DUCK` and `DIAG` | Enum | Event | Internal protected wire |

**Scheduling and calibration.** 48 kHz hardware TDMA *(sourced from [R15] bus operation)*; < 50 µs transport at 48 kHz [R15]; node presence debounce 3 frames *(assumption)*; re-discovery < 500 ms *(illustrative)*; maximum 16 nodes and 30 m for AD2437 or 15 m between AD242x nodes [R15].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| A2B daisy-chain cable break | Node presence loss | Isolate downstream; reroute chime upstream | `B2573`, `U0100` | `0x19` snapshot; `0x31` A2B loopback diagnostic |
| Control/status CRC error | 16-bit CRC [R15] | Ignore faulty control word; retain previous valid config | `B2573` | `0x22` A2B topology DID |
| Subordinate power loss / bus short | Bus current and voltage monitor | Shed branch eFuse; keep main node chime | `B1342`, `U2103` | `0x19` occurrence counter; `0x85` denied for chime faults |

### 5.4 `SWC-IF-AUD-DIAG` — Diagnostics, Routine Interlock and VSS/VISS Agent

**Block architecture (Diagram D10).** Traces `REQ-IF-AUD-D01`–`D03`, `REQ-IF-AUD-SEC01`, `REQ-IF-AUD-SEC03`. `ara::diag` hosts a per-SoftwareCluster UDS server over DoIP ISO 13400-2 and SOVD over HTTPS/TLS [R2]; `R_SweepGuard` aborts `0x31` speaker-sweep when safety-relevant drive state is active; `R_VissPublish` exposes read-only `audio_focus_state` through the AUTOSAR AP R24-11 VSS/VISS gateway [R5][R6].

```mermaid
flowchart LR
  TST["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS ISO 14229-1"]
  DD --> AUTH{"0x29 Authentication passed"}
  AUTH -- "No" --> DENY["Deny 0x2E and 0x31 and report IdsM event"]
  AUTH -- "Yes" --> SG["R_SweepGuard drive-state interlock"]
  SG --> DEM["ECU-SY-DEM DTC and RXSWIN"]
  APP["QM media app"] --> GW["VSS VISS gateway"]
  GW --> PUB["R_VissPublish audio_focus_state"]
  PUB --> SOC["ECU-SY-SOC security event log"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-AUD-D02`, `REQ-IF-AUD-SEC03`.

```mermaid
flowchart TD
  REQ["Diagnostic service request"] --> AUTH{"0x29 Authentication valid"}
  AUTH -- "No" --> DENY["Fail-safe deny by default and IdsM event"]
  AUTH -- "Yes" --> SVC{"0x2E or 0x31 requested"}
  SVC -- "No read only" --> READ["Serve 0x22 DID and 0x19 DTC snapshot"]
  SVC -- "Yes" --> PARK{"PARK and no latched warning chime"}
  PARK -- "No" --> ABORT["Abort routine and retain ASIL-A chime events"]
  PARK -- "Yes" --> EXEC["Execute dual-bank write or speaker sweep"]
  DENY --> SOC["gPTP security event to ECU-SY-SOC"]
  ABORT --> SOC
```

**Sequence diagram (Diagram D12).** Authenticated speaker sweep, abort interlock and RXSWIN read (traces `UC-IF-AUD-06`, `REQ-IF-AUD-D02`).

```mermaid
sequenceDiagram
  participant TST as "Workshop tester"
  participant DIAG as "SWC-IF-AUD-DIAG"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant DEM as "ECU-SY-DEM"
  participant SOC as "ECU-SY-SOC"
  TST->>DIAG: 0x29 Authentication
  DIAG-->>TST: Authentication ok
  TST->>DIAG: 0x31 Speaker sweep routine
  DIAG->>DUCK: Check PARK and warning-chime latch
  DUCK-->>DIAG: Drive state active and chime latched
  DIAG-->>TST: Routine aborted with conditionsNotCorrect
  DIAG->>SOC: gPTP-stamped interlock event
  TST->>DIAG: 0x22 read F190 F195 and RXSWIN DID
  DIAG->>DEM: Read version and integrity validation data
  DIAG-->>TST: Return signed RXSWIN record
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication (`0x27` legacy SecurityAccess separate) |
| `CH_DriveState` | In | `power_mode`, `veh_speed`, `chime_latch` | Enum, km/h, bool | 20 ms | E2E from `ECU-IF-CDC` |
| `CH_DemStore` | Out | DTC `B2573` / `U0100` / `B1342` + snapshot | Struct | Event | gPTP timestamp |
| `CH_VissFocus` | Out | `audio_focus_state` via VSS/VISS | JSON over TLS | Event | Authorisation claims [R5] |

**Scheduling and calibration.** 20 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: `0x85` never suppresses ASIL-A chime events *(assumption policy)*; RXSWIN DID readable over OBD per UN R156 para 7.2.1.2.2 [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unauthorised `0x2E` / `0x31` | `0x29` Authentication check | Reject request; security event | `U2101` + security event | `0x19` security-event read |
| Routine executed while driving | `R_SweepGuard` drive-state interlock | Abort before actuator excitation | `U3000` | `0x31` negative response `conditionsNotCorrect` |
| Interrupted zone coding | Dual-bank commit and UCM check | Roll back to last verified zone map | `U3000` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant ISL as "ECU-IF-IC safety island"
  participant AUD as "ECU-IF-AUD"
  participant A2B as "A2B single-main daisy-chain"
  participant AMP as "ECU-IF-AMP ZCU-RR"
  participant DEM as "ECU-SY-DEM"
  ISL->>AUD: chime_req with CRC and counter
  AUD->>AUD: E2E verify and ISO 15005 priority within 2 ms illustrative
  AUD->>AUD: Duck media within 10 ms illustrative total
  AUD->>A2B: Inject chime PCM with 16-bit control CRC
  A2B->>AMP: Deterministic transport under 50 us at 48 kHz sourced
  Note over AUD,AMP: "On daisy-chain break downstream nodes isolate and upstream chime group is retained"
  A2B->>DEM: Latch B2573 with a2b_chain_state snapshot
```

End-to-end acoustic budget *(illustrative pending OEM HARA)*: E2E `chime_req` verification ≤ 2 ms → focus arbitration ≤ 2 ms → DSP ducking/mix ≤ 5 ms → A2B transport < 50 µs at 48 kHz [R15] → class-D amplifier output *(assumption)*; total DSP-to-A2B-emission < 10 ms *(illustrative)*. Bus transport and DSP buffering are tracked separately per GAP-D5-06. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-AUD` | Open gap / action |
|---|---|---|---|
| A2B is a single-main daisy-chain, not a ring; transport is < 50 µs at 48 kHz with 16-bit control CRC | AD2426/27/28 datasheet and A2B generations overview [R15]; GAP-D5-05, GAP-D5-06 | `SWC-IF-AUD-A2BTX` models break isolation and upstream chime failover; DSP buffer target < 10 ms is separate from sourced bus transport | Verify AD242x vs AD2437 node/length limit per variant and measure daisy-chain break recovery |
| Acoustic warning driver safety allocation is not set by public sources | Public cluster audio-driver ASIL-A example *(production illustration only)*; ISO 26262-9:2018 [R14] | ASIL-A(A) chime gate with QM(B) mixer is *(illustrative pending OEM HARA)*; FFI and dependent-failure evidence required | Complete OEM HARA and DSP memory/budget FFI campaign before claiming decomposition |
| ISO 15005 governs acoustic warning priority; ISO 15008 governs visual focus indication | ISO 15005:2017 [R7], ISO 15008:2017 [R8], ISO 16505:2019/Amd 1:2021 [R9] | Strict chime priority table and legible focus state included; 10 ms ducking and 50 ms touch budgets are *(illustrative)* | Validate warning audibility and visual indication in vehicle per ISO compliance procedures |
| UN R10 07-series extends immunity to 6 GHz and tests eCall before/during/after irradiation | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | A2B main node and chime path covered by 20 MHz–6 GHz immunity requirement; eCall audio stays autonomous from QM mixer | Run ALSE/BCI immunity with active warning chime and complete paragraph 3.1.8 RF statement |
| ISO 15118-20 charging status is read-only, not a cockpit audio control channel | ISO 15118-20:2022/Amd 1:2026 [R17] | Charging confirmation chime is consumed via `HPC-CENTRAL`; TLS 1.3 credentials and charging control stay with `ECU-EN-ISO15118` | Confirm no charging-command path exists over VSS/VISS or SOME/IP |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR media clients | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | `audio_focus_state` published with deny-by-default authorisation and security-event reporting | Confirm concrete VISS focus-node schema and variant role claims |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (applicable to HMI surfaces presenting regulated mirror views) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz, eCall immunity and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clauses 6–7 FFI and dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` A2B single-main multi-subordinate automotive audio bus — AD2426/27/28 datasheet and A2B generations overview (50 Mbps, < 50 µs at 48 kHz, 16-bit control CRC, daisy-chain) — https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf · https://audioxpress.com/article/a2b-automotive-audio-bus-ten-years-and-three-generations — accessed 2026-12-26.
16. `[R16]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.
17. `[R17]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface, 2nd generation network and application layer requirements (TLS 1.3 for every session, bidirectional power transfer) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

