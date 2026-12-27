# ECU-IF-AMP ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-amp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md).

# ECU-IF-AMP — Premium Audio Amplifier / DSP ECU Deep Dossier

**Canonical ID:** `ECU-IF-AMP` · **Canonical name:** Premium Audio Amplifier / DSP ECU · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `ZCU-RR` (audio DSP + class-D output stage) · **Placement:** `ZCU` · **Safety target:** QM media with ASIL-A safety chime driver containment *(illustrative pending OEM HARA)*  
**Provenance:** `WEB-B` (master catalogue §6) + `DERIVED` SWC, A2B and diagnostic allocation · **Active gates:** `G2` + `G3` proxy  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §6 · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** AD242x A2B technical reference [R1], UN R10 07 series [R2], ISO 14229-1:2026 [R3], ISO 26262-9:2018 [R4], ISO 21448:2022 [R5], AUTOSAR AP R24-11 / CP [R6], UN R155 [2025/5] [R7], UN R156 01 series [R8]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-AMP` is the rear-right rim class-D amplifier and audio DSP mapped from `WEB-B` in the canonical catalogue. It is an **A2B single-main, multi-subordinate daisy-chain subordinate** on the cabin audio bus whose main node sits at `ECU-IF-AUD` on `HPC-COCKPIT` [R1]. A2B carries 48 kHz / 50 Mbps time-division-multiplexed downstream audio, upstream diagnostics and I2C control over one unshielded twisted pair with bus power up to 50 W; the superframe period is 20.83 us at 48 kHz and guaranteed two-sample transport latency is < 50 us independent of node position [R1]. **A2B is a daisy-chain line topology, not a closed ring**; the repository's legacy "ring" wording is treated as historical terminology only, and upstream/downstream A/B port naming follows the single-main convention.

The governing engineering problem is **preserving the driver warning chime path under amplifier faults**. Media channels are quality-managed (QM), while a separate safety chime path is routed through a retained A2B subordinate and an ASIL-A *(illustrative public platform benchmark, pending OEM HARA)* audio driver so that a class-D channel short, overtemperature derate or daisy-chain cable break never silences an acoustic take-over warning [R4]. On A2B control-frame CRC error (16-bit CRC on downstream SCF and upstream SRF [R1]) the amplifier mutes affected channels, reports `B2573` and holds the last valid safe gain configuration; it never asserts an uncontrolled output.

Four concrete SWCs are derived, extending the three domain-baseline names (`SWC-IF-AMP-CH`, `SWC-IF-AMP-THERM`, `SWC-IF-AMP-SPKPROT`) with an explicit A2B subordinate link supervisor:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-AMP-CH` | Class-D channel gain, DSP EQ and chime/media playback mix | QM + ASIL-A chime lane | QM media / ASIL-A chime driver |
| `SWC-IF-AMP-THERM` | Thermal derate, power-stage supervision and eFuse coordination | QM with safe-state containment | QM with ASIL-A containment |
| `SWC-IF-AMP-SPKPROT` | Speaker open/short, DC offset and overcurrent protection | Safety-adjacent I/O supervisor | QM with ASIL-A containment |
| `SWC-IF-AMP-A2B` | A2B subordinate discovery, 16-bit CRC, sync and segment-break supervision | Audio DSP comms partition | QM with ASIL-A chime reroute |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-AMP` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** Chime driver is ASIL-A *(illustrative)* with a separate retained lane; no ASIL-D actuator loop | `G1` would activate only if a hard real-time ASIL-D acoustic actuator loop were split to a dedicated edge node *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **PASS — decisive.** Four to twelve class-D channels, speaker harness, local thermal sensors and eFuse power switching terminate at the rear rim | Catalogue §6 places `ECU-IF-AMP` on `ZCU-RR`; `WEB-B` provenance |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — proxy only.** Source mixing and warning ducking stay in `ECU-IF-AUD` / `ECU-IF-MFM` on `HPC-COCKPIT`; the amplifier executes channel rendering and protection | Domain §5.10 audio handoff; [R1] |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **Not active as host gate.** Independent supply supervision resides on `ZCU-RR`; the amplifier itself is a subordinate with local hardware protection | Would activate if a safety-supervisor die with independent clock/power were integrated into the amplifier *(assumption)* |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** No certified legacy amplifier algorithm is carried forward | Would activate if a certified legacy class-D stage were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-RR` rear-right rim; A2B subordinate node on the single-main daisy-chain rooted at `ECU-IF-AUD` | Catalogue §6, G2+G3 proxy |
| SoC class | Audio DSP + class-D output stage with A2B transceiver, I2S/TDM, current/voltage sense and on-die thermal diodes *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)* |
| Software stack | AUTOSAR CP classic audio stack or lightweight RTOS on the rim DSP; A2B control over I2C via transceiver; CAN FD gateway for `power_mode`, `shed_level`, `veh_speed`; UDS ISO 14229-1:2026 `0x10`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`/`0x85` over CAN FD / DoIP gateway; gPTP time base for fault snapshots | [R1][R3][R6] |
| External / internal interfaces | A2B single-main daisy-chain (50 Mbps, 48 kHz main sync, 20.83 us superframe, < 50 us transport, 16-bit SCF/SRF CRC, up to 32 up + 32 down 12/16/24-bit channels, <= 10 discoverable AD242x subnodes, <= 15 m per span, up to 50 W bus power); CAN FD to `ZCU-RR` gateway; LIN *(optional)* for local coolant/fan control *(assumption)* | [R1]; D5 web evidence §3 |
| Supply voltage | 9–16 V nominal LV rail with load-dump immunity; cranking dip to 2.8 V for 15 ms *(assumption, ISO 16750-2 cold-crank example)*; amplifier is second in shed order after RSE | Domain §3.8 `ENV-IF-004`; D5 web evidence §3 |
| Electrical power | 20–80 W audio dependent *(illustrative)*; sleep < 0.05 W *(assumption)*; A2B bus power budget <= 50 W shared across daisy-chain | D5 web evidence §3 *(illustrative)*; [R1] |
| Thermal envelope | Thermal derate above 85 degC *(illustrative)*; shutdown before junction limit 125 degC *(illustrative)*; heat-sink and eFuse coordinated with `ECU-EN-TSUP` | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07-series vehicle/ESA immunity (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m) and ISO 16750 / LV 124 load-dump and transient immunity; manufacturer RF-band statement para 3.1.8 where applicable | [R2]; D5 web evidence §2 |
| Timing envelope | A2B bus transport < 50 us at 48 kHz [R1]; DSP/ducking buffer and focus switch < 10 ms *(illustrative)*; speaker protection trip < 5 ms *(illustrative)*; thermal derate ramp before output shutdown *(assumption)* | Domain §3.2 `PERF-IF-002`; [R1] |
| FFI / safety allocation | QM media channels contained from ASIL-A chime lane by separate gain/DAC path and hardware mute interlock; dependent-failure analysis mandatory | ISO 26262-9:2018 [R4]; *(illustrative pending OEM HARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-AMP` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Premium amplifier disabled; base 4-channel head-unit amplification retained *(assumption)* | HUD, RSE and ANC disabled; cluster, eCall and telematics retained | Reduced A2B daisy-chain node count; chime lane retained |
| `VAR-PSUV-001` (premium SUV) | Full 10–12 channel class-D stage, rear-zone headphones and ANC secondary injection enabled *(assumption)* | All 18 D5 canonical functions enabled; full A2B daisy-chain | Peak 80 W audio power and thermal derate calibration |
| `VAR-CVAN-001` (commercial van) | Reduced channel count, cab-optimised chime and announcement routing *(assumption)* | IVI, navigation, telematics, eCall and digital key retained; gesture, HUD and RSE disabled | Larger acoustic coverage and load-shed priority for chime lane |

Variant coding is written only under authenticated `0x29` Authentication or `0x27` SecurityAccess into dual-bank storage bound to the vehicle RXSWIN record [R3][R8]; A/B image activation is rejected while any safety chime fault is latched *(assumption policy)*.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-AMP-01` | IG_ON; A2B discovery and channel configuration | `A2B`, `CH`, `ECU-IF-AUD` | Subordinate discovered with 16-bit control CRC; 48 kHz sync locked; channel gain applied from signed configuration | `FR-IF-002`, `IF-IF-002`, `UC-IF-008` |
| `UC-IF-AMP-02` | ADAS take-over chime while media plays at high volume | `CH`, `A2B`, `ECU-IF-AUD`, `ECU-IF-MFM` | Media ducked below 10 ms *(illustrative)*; chime routed on retained lane with no clipping | `FR-IF-001`, `FR-IF-002`, `UC-IF-002` |
| `UC-IF-AMP-03` | A2B daisy-chain cable break upstream of the amplifier | `A2B`, `CH`, `ECU-IF-AUD`, `ECU-SY-DEM` | Affected channels mute; `B2573` latches with gPTP snapshot; `ECU-IF-AUD` reroutes chime around the broken segment to a retained subordinate | `SAF-IF-003`, `IF-IF-002`, `UC-IF-008` |
| `UC-IF-AMP-04` | Speaker short, open load or DC offset | `SPKPROT`, `CH`, `ECU-SY-DEM` | Class-D channel trips within 5 ms *(illustrative)*; adjacent channels and chime lane stay active; `B2573` reported | `FR-IF-002`, `DIAG-IF-003` |
| `UC-IF-AMP-05` | Sustained high acoustic output raises heat-sink temperature above 85 degC *(illustrative)* | `THERM`, `CH`, `ECU-EN-TSUP` | Progressive gain derate before output shutdown; safety chime lane retained at reduced but audible level *(assumption)* | `ENV-IF-003`, `SAF-IF-005` |
| `UC-IF-AMP-06` | Cold-crank dip or low-voltage shedding | `THERM`, `CH`, `ECU-EN-PWR`, `ECU-IF-CDC` | Media channels shed second after RSE; chime lane and cluster, eCall and digital-key wake retained *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` |
| `UC-IF-AMP-07` | Workshop speaker sweep or channel replacement | `SPKPROT`, `CH`, `ECU-NW-DIAG`, `ECU-SY-DCM` | `0x31` speaker sweep aborts when drive state is active; `0x29`/`0x27` precedes `0x2E` gain coding; `0x85` never masks safety-chime faults | `DIAG-IF-004`, `UC-IF-012` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-AMP-F01` | Functional | Render assigned A2B downstream channels through the class-D stage and preserve a separate driver chime lane that media faults cannot mute | `FR-IF-001`, `FR-IF-002`; A2B single-main daisy-chain [R1] | ATP chime/media contention and fault-isolation test | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-F02` | Functional | Report upstream speaker load, current and temperature telemetry in A2B SRF frames with 16-bit CRC and I2C control status | `IF-IF-002`; AD242x SCF/SRF CRC [R1] | ITP upstream telemetry and CRC golden-vector test | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-F03` | Functional | Support chime reroute around a broken daisy-chain segment by isolating the faulted subordinate while retaining upstream and retained-lane playback | `FR-IF-002`; `UC-IF-008` | ATP segment-break reroute bench test | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-P01` | Performance / timing | A2B transport latency < 50 us at 48 kHz main sync [R1]; DSP/ducking buffer and focus switch below 10 ms *(illustrative)* | `PERF-IF-002` [R1] *(illustrative DSP buffer)* | STP bus transport and audio-loop latency measurement | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-P02` | Performance / timing | Speaker short, open load or DC offset protection trip below 5 ms *(illustrative)*; thermal derate ramp begins above 85 degC *(illustrative)* before shutdown | `PERF-IF-002`, `ENV-IF-003` *(illustrative)* | STP load-fault injection and thermal-chamber derate test | `ECU-IF-AMP`, `ECU-EN-TSUP` |
| `REQ-IF-AMP-P03` | Performance / timing | A2B subordinate discovery and 48 kHz clock lock completed within 500 ms of KL30 wake *(illustrative)*; chime lane available before media channels | Domain §3.2 *(illustrative)* | STP boot-order and sync-lock trace | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-S01` | Safety (ISO 26262) | Safety chime driver path ASIL-A *(illustrative public platform benchmark, pending OEM HARA)* isolated from QM media channels by separate gain/DAC lane and hardware mute interlock; dependent-failure evidence mandatory | ISO 26262-9:2018 Clause 6–7 [R4]; D5 web evidence §3 | HAZ HARA/FTA/FMEDA/DFA plus STP isolation test | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-S02` | Safety (ISO 26262) | On A2B 16-bit SCF/SRF CRC failure, loss of frame sync or message counter error, mute affected channels within one superframe window *(illustrative)*, hold last valid safe gain and latch a Dem event | `SAF-IF-002`; AD242x 16-bit CRC [R1] | STP CRC/sync/counter fault injection | `ECU-IF-AMP`, `ECU-IF-AUD` |
| `REQ-IF-AMP-S03` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF analysis shall cover unintended acoustic masking of exterior horn, siren and pedestrian cues by high-volume media or ANC injection *(illustrative)* | ISO 21448:2022 [R5] | STP acoustic-masking analysis and HIL level verification | `ECU-IF-AMP`, `ECU-IF-ANC` |
| `REQ-IF-AMP-SEC01` | Security (ISO/SAE 21434 / UN R155) | A2B control configuration carries a signed/nonce-bound channel map from `ECU-IF-AUD`; unauthorised gain or routing reconfiguration is rejected and logged to `ECU-SY-SOC` | UN R155 para 7.3.3 and Annex 5 M11 [R7]; [R1] control CRC | STP rogue A2B control-frame injection | `ECU-IF-AMP`, `ECU-IF-AUD`, `ECU-SY-SOC` |
| `REQ-IF-AMP-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone and gateway traffic uses MACsec (IEEE 802.1AE) with MKA and VLAN separation; SOME/IP-SD offers restricted to firewall allowlist on the rim gateway | AUTOSAR AP/CP secure communication [R6]; UN R155 [R7] | STP rogue service-offer and key-rollover test | `ECU-IF-AMP`, `ECU-NW-FW` |
| `REQ-IF-AMP-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` Authentication (APCE or ACR) or `0x27` SecurityAccess precedes `0x2E` gain coding or `0x31` speaker sweep; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | ISO 14229-1:2026 §9.4/§9.6 [R3]; UN R155 M11 [R7] | STP unauthorized-write rejection and audit-log readback | `ECU-IF-AMP`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-AMP-D01` | Diagnostics (UDS / DoIP / SOVD) | UDS ISO 14229-1:2026 services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` supported over CAN FD / DoIP gateway; SOVD translation where AP gateway is present | `DIAG-IF-001`; [R3][R6] | ITP UDS session/security and SOVD authorization test | `ECU-IF-AMP`, `ECU-NW-DIAG` |
| `REQ-IF-AMP-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `B2573`, `B1342`, `U0100`, `U2101`, `U2103`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and RXSWIN DID readable via standard OBD/DoIP/UDS; occurrence/ageing counters and gPTP-stamped snapshot of `amp_temp`, `power_mode`, `a2b_link_state` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; UN R156 7.2.1.2.2 [R8] | ITP fault-latch, snapshot and RXSWIN readback | `ECU-IF-AMP`, `ECU-SY-DEM` |
| `REQ-IF-AMP-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for speaker sweep and A2B loopback/BER test aborts when safety-relevant drive state is active *(assumption)*; `0x85` never suppresses speaker-protection or safety-chime events | `DIAG-IF-004` *(assumption)*; [R3] | ITP routine-abort and negative-response test | `ECU-IF-AMP`, `ECU-SY-DCM` |
| `REQ-IF-AMP-V01` | Configuration / variant | Channel map and power class for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` follow §1.4; disabled channels are power-gated and de-allocated from A2B slot allocation, not merely muted *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant BOM and A2B slot-map audit | `ECU-IF-AMP` |
| `REQ-IF-AMP-V02` | Configuration / variant | Gain and channel-map coding written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R8]; [R3] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-AMP`, `ECU-SY-UCM` |
| `REQ-IF-AMP-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched safety-chime fault; signed verification and rollback preserve the chime lane | `SEC-IF-004`; UN R156 [R8] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-AMP`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-AMP-I01` | Interface | A2B single-main daisy-chain uses 48 kHz main sync, 20.83 us superframe, < 50 us bus transport, 16-bit CRC on SCF/SRF, 12/16/24-bit channels and I2C control over the same differential pair; node count and span remain within transceiver limits [R1] | `IF-IF-002`; AD242x technical reference [R1] | ITP A2B Golden-vector, CRC and daisy-chain break test | `ECU-IF-AMP`, `ECU-IF-AUD`, `ECU-IF-MIC` |
| `REQ-IF-AMP-I02` | Interface | CAN FD gateway carries E2E-protected `power_mode`, `shed_level`, `veh_speed` and `duck_req` with CRC, rolling counter and deadline; physical unit `degC` for `amp_temp` and `A` for `spk_current` *(assumption)* | `IF-IF-002`, `IF-IF-005` *(assumption)* | ITP E2E injection and unit audit | `ECU-IF-AMP`, `ECU-IF-CDC` |
| `REQ-IF-AMP-I03` | Interface | Big-endian multi-byte diagnostic and SOME/IP payloads *(assumption)*; gPTP time base for fault snapshots and security events | `IF-IF-005` *(assumption)*; [R6] | ITP byte-order golden-vector and time-sync audit | `ECU-IF-AMP`, `ECU-NW-TSYNC` |
| `REQ-IF-AMP-E01` | Environmental / EMC / thermal / power | UN R10 07-series vehicle/ESA EMC immunity and emissions, including 30 V/m over > 90 % of 20–2000 MHz (min 25 V/m) and 10 V/m over > 90 % of 2000–6000 MHz (min 8 V/m), plus ISO 16750 / LV 124 load-dump and cold-crank ride-through | `ENV-IF-001`; [R2]; D5 web evidence §2 | STP EMC chamber 20 MHz–6 GHz and load-dump bench | `ECU-IF-AMP` |
| `REQ-IF-AMP-E02` | Environmental / EMC / thermal / power | Derate above 85 degC *(illustrative)* and shutdown before 125 degC junction limit *(illustrative)*; 20–80 W active and < 0.05 W sleep *(illustrative / assumption)*; A2B bus power <= 50 W shared [R1] | `ENV-IF-003`, `ENV-IF-004` *(illustrative)*; [R1] | STP thermal-chamber derate and power-measurement test | `ECU-IF-AMP`, `ECU-EN-TSUP` |
| `REQ-IF-AMP-E03` | Environmental / EMC / thermal / power | Under crank dip or shedding, amplifier media channels are shed second after RSE while the safety chime lane, cluster, eCall and digital-key wake remain retained *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and retained-chime audit | `ECU-IF-AMP`, `ECU-EN-PWR`, `ECU-IF-CDC` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

**Implements directives:** `SYS1-IF-AMP-002` **Implements**: `DOM-IF-AMP-001`, `UC-IF-AMP-01`..`07`; `SYS2-IF-AMP-003` **Implements**: `SYS1-IF-AMP-002`, `HAZ-IF-AMP-009`; `SWE1-IF-AMP-005` **Implements**: `REQ-IF-AMP-F01`..`F03`, `REQ-IF-AMP-P01`..`P03`, `REQ-IF-AMP-S01`..`S03`, `REQ-IF-AMP-SEC01`..`SEC03`, `REQ-IF-AMP-D01`..`D03`, `REQ-IF-AMP-I01`..`I03`, `REQ-IF-AMP-V01`..`V03`, `REQ-IF-AMP-E01`..`E03`; `SWE2-IF-AMP-006` **Implements**: `SWE1-IF-AMP-005`; `SWE3-IF-AMP-007` **Implements**: `SWE2-IF-AMP-006`; `SWE4-IF-AMP-008` **Implements**: `SWE3-IF-AMP-007`.

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-AMP-001` | Domain charter: A2B subordinate class-D amplification with ASIL-A chime containment; no source mixing or cloud authority | `ATP-IF-AMP-DOM-001` | Architecture, regulatory scope and variant matrix review against `UC-IF-AMP-01`–`07` | `ECU-IF-AMP` |
| `SYS.1` | `SYS1-IF-AMP-002` | Vehicle-level acoustic warning availability goal; UN R10 07-series EMC [R2]; ISO 21448:2022 masking scope [R5]; UN R155/R156 [R7][R8] | `ATP-IF-AMP-SYS1-002` | Chime-audibility matrix, negative source-write test and EMC scope review | `ECU-IF-AMP`, `ZCU-RR` |
| `SYS.2` | `SYS2-IF-AMP-003` | TSR/FTTI allocation, G2+G3 proxy placement, A2B single-main daisy-chain boundary, chime lane separation and load-shed order *(illustrative)* | `STP-IF-AMP-SYS2-003` | CRC/sync injection, segment-break reroute, crank dip and shed-order test | `ECU-IF-AMP`, `ZCU-RR` |
| `HWE` | `HWE-IF-AMP-004` | Class-D output stage, speaker current/voltage sense, thermal diodes, A2B transceiver, eFuse and independent chime DAC lane | `STP-IF-AMP-HWE-004` | Speaker short/open, thermal limit, A2B cable break and load-dump bench | `ECU-IF-AMP` |
| `SWE.1` | `SWE1-IF-AMP-005` | SSR: A2B CRC/sync supervision, speaker protection, thermal derate, channel-map authentication, UDS/RXSWIN and Dem reporting | `ATP-IF-AMP-SWE1-005` | SSR conformance including rogue control frame and snapshot readback | `ECU-IF-AMP` |
| `SWE.2` | `SWE2-IF-AMP-006` | SWC partitioning (`CH`, `THERM`, `SPKPROT`, `A2B`), CP/AP interfaces, diagnostic server instance, scheduling and channel budgets *(illustrative)* | `ITP-IF-AMP-SWE2-006` | A2B integration, SCF/SRF golden vectors, E2E gateway and UDS addressing [R3] | `ECU-IF-AMP` |
| `SWE.3` | `SWE3-IF-AMP-007` | Module design: gain ramp state machine, protection trip/debounce logic, derate curve, chime-lane arbiter and dual-bank coding gate | `UTP-IF-AMP-SWE3-007` | Boundary current wrap, priority tie, derate hysteresis and rollback-gate unit cases | `ECU-IF-AMP` |
| `SWE.4` | `SWE4-IF-AMP-008` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted gain-enable storage, CRC before output enable, MISRA C:2025 and CERT C compliance | `UTP-IF-AMP-SWE4-008` | Bit-flip injection, null/short-frame inputs and static-analysis clean report | `ECU-IF-AMP` |
| `HAZ` | `HAZ-IF-AMP-009` | HARA/SOTIF hazards: muted safety chime, uncontrolled class-D output, speaker fire/overcurrent, acoustic masking of exterior alerts, QM-to-chime cascading failure | `STP-IF-AMP-HAZ-009` | HARA/FTA/FMEDA/DFA and ISO 21448:2022 SOTIF review [R4][R5] | `ECU-IF-AMP` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-AMP-DOM-001` | `DOM` | Domain charter and variant channel maps | CEV/PSUV/CVAN matrix; regulatory applicability | `**Status**: Approved` |
| `ATP-IF-AMP-SYS1-002` | `SYS.1` | Acoustic warning availability and acoustic masking | Chime matrix; negative configuration-write test | `**Status**: Approved` |
| `ATP-IF-AMP-SWE1-005` | `SWE.1` | SSR conformance and diagnostic behaviour | CRC verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-AMP-SYS2-003` | `SYS.2` | A2B topology, chime separation, EMC and shedding | Segment break; crank dip; EMC BCI | `**Status**: Approved` |
| `STP-IF-AMP-HWE-004` | `HWE` | Board-level protection and power supervision | Speaker short; thermal limit; load-dump | `**Status**: Approved` |
| `STP-IF-AMP-HAZ-009` | `HAZ` | Safety and SOTIF goal coverage | FTA/FMEDA/DFA; acoustic-masking matrix | `**Status**: Approved` |
| `ITP-IF-AMP-SWE2-006` | `SWE.2` | SWC integration over A2B, CAN FD gateway and UDS | SCF/SRF golden vectors; chime reroute | `**Status**: Approved` |
| `UTP-IF-AMP-SWE3-007` | `SWE.3` | Module state machines, protection and derate logic | Current wrap; priority tie; derate hysteresis | `**Status**: Approved` |
| `UTP-IF-AMP-SWE4-008` | `SWE.4` | Defensive C units and dual-inverted enable storage | Bit-flip injection; short-frame input; MISRA/CERT clean | `**Status**: Approved` |

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-AMP-001 with ATP-IF-AMP-DOM-001"]
  SYS1["SYS.1 SYS1-IF-AMP-002 with ATP-IF-AMP-SYS1-002"]
  SYS2["SYS.2 SYS2-IF-AMP-003 with STP-IF-AMP-SYS2-003"]
  HWE["HWE HWE-IF-AMP-004 with STP-IF-AMP-HWE-004"]
  HAZ["HAZ HAZ-IF-AMP-009 with STP-IF-AMP-HAZ-009"]
  SWE1["SWE.1 SWE1-IF-AMP-005 with ATP-IF-AMP-SWE1-005"]
  SWE2["SWE.2 SWE2-IF-AMP-006 with ITP-IF-AMP-SWE2-006"]
  SWE3["SWE.3 SWE3-IF-AMP-007 with UTP-IF-AMP-SWE3-007"]
  SWE4["SWE.4 SWE4-IF-AMP-008 with UTP-IF-AMP-SWE4-008"]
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

Diagram D1 — `ECU-IF-AMP` system block architecture (traces `SYS2-IF-AMP-003`, `HWE-IF-AMP-004`, `REQ-IF-AMP-S01`, `REQ-IF-AMP-I01`):

```mermaid
flowchart LR
  subgraph MAIN["A2B main and upstream chain"]
    AUD["ECU-IF-AUD A2B main and ducking"]
    MIC["ECU-IF-MIC preceding subordinate"]
    ANC["ECU-IF-ANC reference consumer"]
  end
  subgraph AMP["ZCU-RR amplifier subordinate"]
    A2B["SWC-IF-AMP-A2B Link and CRC"]
    CH["SWC-IF-AMP-CH Class-D and Chime Lane"]
    THERM["SWC-IF-AMP-THERM Derate and Power"]
    SPK["SWC-IF-AMP-SPKPROT Load Protection"]
  end
  subgraph OUT["Transducer and rim interfaces"]
    SPKOUT["Cabin speakers"]
    CHIMEOUT["Retained safety chime lane"]
    EFUSE["ECU-EN-TSUP eFuse"]
  end
  subgraph DIAG["Vehicle state and diagnostics"]
    CGW["ZCU-RR CAN FD gateway"]
    DEM["ECU-SY-DEM and ECU-SY-SOC"]
  end
  AUD -- "A2B daisy chain 50 Mbps 48 kHz" --> MIC
  MIC -- "A2B daisy chain with 16-bit SCF CRC" --> A2B
  A2B -- "I2S TDM audio and I2C control" --> CH
  CGW -- "E2E power_mode and shed_level" --> THERM
  THERM -- "gain cap and derate" --> CH
  SPK -- "current and DC trip" --> CH
  CH -- "class-D channels" --> SPKOUT
  CH -- "separate ASIL-A lane illustrative" --> CHIMEOUT
  THERM --> EFUSE
  A2B --> DEM
  THERM --> DEM
  SPK --> DEM
  ANC -- "secondary injection through AUD" --> AUD
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-AMP placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No ASIL-A chime lane only" --> G2{"G2 regional high channel I O and local power"}
  G2 -- "Yes class-D channels and eFuse" --> G3{"G3 cross-zone source mixing"}
  G3 -- "Proxy only source mix on HPC" --> G4{"G4 independent safety supervisor"}
  G4 -- "No local hardware protection only" --> G5{"G5 certified legacy black box"}
  G5 -- "No carry-over today" --> ZCU["Place on ZCU-RR with G2 plus G3 proxy"]
  G1 -- "Yes future ASIL-D edge loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes future certified legacy stage" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-AMP-CH` | Class-D channel gain, EQ, media/chime mix and safe output enable | QM media / ASIL-A chime lane | 1 ms audio block *(illustrative)* | `R_ChannelMix`, `R_GainRamp`, `R_ChimeLane` |
| `SWC-IF-AMP-THERM` | Thermal derate above 85 degC *(illustrative)*, supply monitoring and eFuse coordination | QM with ASIL-A containment | 10 ms *(illustrative)* | `R_ThermalModel`, `R_DerateRamp`, `R_SupplyGuard` |
| `SWC-IF-AMP-SPKPROT` | Speaker open/short, DC offset, overcurrent and load-trip supervision | QM with ASIL-A containment | 1 ms *(illustrative)* | `R_LoadSense`, `R_TripGuard`, `R_FaultLatch` |
| `SWC-IF-AMP-A2B` | A2B subordinate discovery, 48 kHz sync, 16-bit SCF/SRF CRC and segment-break detection | QM with ASIL-A chime reroute | Superframe 20.83 us [R1] | `R_SubnodeDisc`, `R_CrcCheck`, `R_LinkFault` |

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-AMP-A2B` — A2B Subordinate Link & CRC Supervisor

**Block architecture (Diagram D6).** Traces `REQ-IF-AMP-I01`, `REQ-IF-AMP-S02`, `REQ-IF-AMP-F03`.

```mermaid
flowchart LR
  BUS["A2B daisy-chain differential pair"] --> TRX["AD242x subordinate transceiver"]
  TRX --> SYNC["R_SubnodeDisc 48 kHz lock"]
  TRX --> CRC["R_CrcCheck 16-bit SCF and SRF"]
  SYNC --> I2S["I2S TDM to SWC-IF-AMP-CH"]
  CRC -- "clean" --> I2S
  CRC -- "CRC or sync fault" --> MUTE["R_LinkFault mute affected channels"]
  MUTE --> CH["SWC-IF-AMP-CH chime lane retained"]
  MUTE --> DEM["B2573 and gPTP snapshot"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-AMP-S02`, `REQ-IF-AMP-SEC01`.

```mermaid
flowchart TD
  SUP["20.83 us superframe tick illustrative"] --> SYNC{"Frame sync and 16-bit CRC ok"}
  SYNC -- "No" --> DEB{"Fault persists beyond debounce assumption"}
  DEB -- "No" --> RETRY["Retry and hold last safe gain"]
  DEB -- "Yes" --> MUTE["Mute affected channels and latch B2573"]
  SYNC -- "Yes" --> NONCE{"Control map nonce and role ok"}
  NONCE -- "No" --> DENY["Reject reconfiguration and log security event"]
  NONCE -- "Yes" --> NOM["Nominal audio and telemetry"]
  MUTE --> CHIME["Retain upstream or local chime lane"]
  DENY --> DEM["Report to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** A2B daisy-chain break and chime reroute (traces `UC-IF-AMP-03`).

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD A2B main"
  participant MIC as "ECU-IF-MIC"
  participant A2B as "SWC-IF-AMP-A2B"
  participant CH as "SWC-IF-AMP-CH"
  participant DEM as "ECU-SY-DEM"
  AUD->>MIC: Downstream SCF with 16-bit CRC
  MIC--xA2B: Cable break no SCF sync
  A2B->>CH: Mute affected channels within one superframe window illustrative
  A2B->>DEM: Latch B2573 with a2b_link_state snapshot
  AUD->>AUD: Reroute chime to retained subordinate
  Note over AUD,CH: "Safety chime audible despite segment break"
  MIC->>A2B: Link restored and CRC clean for debounce
  A2B->>AUD: Upstream SRF reports restored status
```

**State machine (Diagram D9).** Traces `REQ-IF-AMP-F03`, `REQ-IF-AMP-P03`.

```mermaid
stateDiagram-v2
  [*] --> A2B_INIT
  A2B_INIT --> SYNCED: 48 kHz lock and discovery ok
  SYNCED --> CRC_DEGRADED: SCF or SRF CRC error
  CRC_DEGRADED --> SYNCED: Clean frames for debounce
  CRC_DEGRADED --> SEGMENT_LOST: Sync loss persists
  SEGMENT_LOST --> SYNCED: Cable restored and main rediscovery ok
  SYNCED --> SHED_MUTE: Shed level requests media mute
  SEGMENT_LOST --> SHED_MUTE: Shed level requests media mute
  SHED_MUTE --> SYNCED: Supply restored
```

**Inputs / outputs.** `CH_A2BPair` (in/out, 50 Mbps, 48 kHz, 16-bit SCF/SRF CRC [R1]), `CH_I2STDM` (out to `CH`), `CH_LinkFault` (out to `DEM` and `AUD` via upstream SRF). DTCs `B2573`, `U0100`, `B1342` *(illustrative)*; `0x31` A2B loopback/BER routine gated by `0x29`/`0x27` and aborts in drive state *(assumption)*.

### 5.2 `SWC-IF-AMP-CH` — Class-D Channel & Chime Lane

**Block architecture (Diagram D10).** Traces `REQ-IF-AMP-F01`, `REQ-IF-AMP-P01`, `REQ-IF-AMP-S01`.

```mermaid
flowchart LR
  TDM["I2S TDM media and chime slots"] --> MIX["R_ChannelMix"]
  DUCK["duck_req from ECU-IF-AUD"] --> GR["R_GainRamp"]
  MIX --> GR
  GR --> LANE["R_ChimeLane separate gain and DAC"]
  GR --> MED["Class-D media channels"]
  LANE --> CHIMEOUT["Retained safety chime output"]
  SPK["R_SPKPROT trip flag"] --> GR
  THERM["R_ThermalModel gain cap"] --> GR
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-AMP-S01`, `REQ-IF-AMP-E03`.

```mermaid
flowchart TD
  BLK["1 ms audio block illustrative"] --> TRIP{"Speaker protection trip"}
  TRIP -- "Yes" --> MUTE_CH["Mute tripped channel and report B2573"]
  TRIP -- "No" --> DUCK{"duck_req or WARNING_OVERLAY"}
  DUCK -- "Yes" --> RAMP["Ramp media down and boost chime lane"]
  DUCK -- "No" --> CAP{"Thermal or supply gain cap active"}
  CAP -- "Yes" --> DERATE["Apply capped gain before shutdown"]
  CAP -- "No" --> NOM["Nominal channel output"]
  MUTE_CH --> SAFE["Chime lane never dependent on media channel"]
  RAMP --> SAFE
  DERATE --> SAFE
```

**Sequence diagram (Diagram D12).** Chime ducking under full-volume media (traces `UC-IF-AMP-02`).

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD"
  participant CH as "SWC-IF-AMP-CH"
  participant THERM as "SWC-IF-AMP-THERM"
  participant OUT as "Cabin speakers and chime lane"
  AUD->>CH: A2B media slots plus duck_req
  THERM-->>CH: Gain cap nominal
  CH->>OUT: Ramp media down within 10 ms illustrative
  CH->>OUT: Assert chime on retained lane
  Note over CH,OUT: "Chime lane isolated from media gain ramp"
  AUD->>CH: Release duck_req after chime complete
  CH->>OUT: Ramp media back to previous gain
```

**State machine (Diagram D13).** Traces `REQ-IF-AMP-F01`, `REQ-IF-AMP-P02`.

```mermaid
stateDiagram-v2
  [*] --> CH_INIT
  CH_INIT --> NOMINAL: Signed channel map and sync ok
  NOMINAL --> DUCKED: duck_req or warning overlay
  DUCKED --> NOMINAL: Chime complete and duck released
  NOMINAL --> DERATED: Thermal or supply cap
  DERATED --> NOMINAL: Temperature and supply nominal
  NOMINAL --> CH_TRIP: Speaker fault or A2B CRC loss
  CH_TRIP --> NOMINAL: Fault cleared after 0x31 verification
  DERATED --> SHUTDOWN: Junction above limit illustrative
  SHUTDOWN --> CH_INIT: Supply cycle and chime lane self-test ok
```

**Inputs / outputs and failure handling.** `CH_AudioSlots` (I2S/TDM), `CH_DuckReq` (event/CAN FD E2E), `CH_GainCap` (from `THERM`), `CH_TripFlag` (from `SPKPROT`), `CH_ClassDOut` and `CH_ChimeOut`. Dual-inverted `gain_enable` / `gain_enable_inv` storage guards output activation; DTCs `B2573`, `B1342`, `U2103` *(illustrative)*; `0x85` denied for chime-lane and speaker-protection events.

### 5.3 `SWC-IF-AMP-THERM` — Thermal Derate & Power Guard

**Block architecture (Diagram D14).** Traces `REQ-IF-AMP-E02`, `REQ-IF-AMP-E03`.

```mermaid
flowchart LR
  SENS["On-die thermal diodes and current sense"] --> TM["R_ThermalModel"]
  PWR["E2E power_mode and shed_level"] --> SG["R_SupplyGuard"]
  SG --> TM
  TM --> DR["R_DerateRamp gain cap"]
  DR --> CH["SWC-IF-AMP-CH"]
  DR --> EF["ECU-EN-TSUP eFuse coordination"]
  TM --> DEM["B1342 and U2103 with amp_temp snapshot"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-AMP-P02`, `REQ-IF-AMP-E03`.

```mermaid
flowchart TD
  TICK["10 ms thermal tick illustrative"] --> SUP{"Crank dip or shed_level active"}
  SUP -- "Yes" --> SHED["Shed media channels second after RSE"]
  SUP -- "No" --> TEMP{"amp_temp above 85 degC illustrative"}
  TEMP -- "Yes" --> CAP["Ramp gain cap before shutdown"]
  TEMP -- "No" --> LIM{"Junction above 125 degC illustrative"}
  LIM -- "Yes" --> OFF["Output shutdown and eFuse request"]
  LIM -- "No" --> NOM["Nominal power stage"]
  SHED --> SAFE["Retain chime lane and cluster eCall key wake"]
  CAP --> SAFE
  OFF --> SAFE
```

**Sequence diagram (Diagram D16).** Thermal derate before shutdown (traces `UC-IF-AMP-05`).

```mermaid
sequenceDiagram
  participant SENS as "Thermal sensor"
  participant THERM as "SWC-IF-AMP-THERM"
  participant CH as "SWC-IF-AMP-CH"
  participant EF as "ECU-EN-TSUP"
  SENS->>THERM: amp_temp rising above 85 degC illustrative
  THERM->>CH: Progressive gain cap and derate ramp
  CH->>CH: Retain chime lane at audible level assumption
  SENS->>THERM: amp_temp above 125 degC illustrative
  THERM->>EF: Request eFuse shed of media stage
  THERM->>CH: Shutdown media channels after derate ramp
```

**State machine (Diagram D17).** Traces `REQ-IF-AMP-E02`, `REQ-IF-AMP-E03`.

```mermaid
stateDiagram-v2
  [*] --> PWR_INIT
  PWR_INIT --> NOMINAL: Sensor parity and supply ok
  NOMINAL --> DERATE: amp_temp above 85 degC illustrative
  DERATE --> NOMINAL: Hysteresis band reached
  DERATE --> SHUTDOWN: Junction above 125 degC illustrative
  NOMINAL --> SHED_MEDIA: Crank dip or shed_level
  SHED_MEDIA --> NOMINAL: Supply restored
  SHUTDOWN --> PWR_INIT: Thermal recovery and signed restart
```

**Inputs / outputs and failure handling.** `CH_TempSense` (10 ms, hardware sensor parity), `CH_VehState` (E2E from `ECU-IF-CDC`), `CH_GainCap` (out), `CH_EFuseReq` (out), `CH_DemEvent` (out). DTCs `B1342`, `U2103`, `U2101` *(illustrative)*; occurrence and ageing counters plus `amp_temp` snapshot per `DIAG-IF-002`.

### 5.4 `SWC-IF-AMP-SPKPROT` — Speaker Load & DC Protection

**Block architecture (Diagram D18).** Traces `REQ-IF-AMP-P02`, `REQ-IF-AMP-F03`.

```mermaid
flowchart LR
  LOAD["Speaker current and voltage sense"] --> LS["R_LoadSense open short impedance"]
  LOAD --> DC["R_TripGuard DC offset and overcurrent"]
  LS --> FL["R_FaultLatch per channel"]
  DC --> FL
  FL --> GATE["Dual-inverted channel enable gate"]
  GATE --> CH["SWC-IF-AMP-CH"]
  FL --> DEM["B2573 with channel mask snapshot"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-AMP-S01`, `REQ-IF-AMP-D03`.

```mermaid
flowchart TD
  SAMPLE["1 ms load sample illustrative"] --> OC{"Overcurrent or DC offset"}
  OC -- "Yes" --> TRIP["Trip channel within 5 ms illustrative"]
  OC -- "No" --> OPEN{"Open load or short detected"}
  OPEN -- "Yes" --> DEB{"Persists beyond debounce assumption"}
  DEB -- "No" --> NOM["Nominal load"]
  DEB -- "Yes" --> TRIP
  OPEN -- "No" --> NOM
  TRIP --> DEM["Latch B2573 and keep chime lane active"]
```

**Sequence diagram (Diagram D20).** Speaker short trip and workshop verification (traces `UC-IF-AMP-04`, `UC-IF-AMP-07`).

```mermaid
sequenceDiagram
  participant SPK as "Speaker harness"
  participant PROT as "SWC-IF-AMP-SPKPROT"
  participant CH as "SWC-IF-AMP-CH"
  participant DEM as "ECU-SY-DEM"
  SPK->>PROT: Overcurrent and DC offset sample
  PROT->>CH: Assert channel enable off within 5 ms illustrative
  PROT->>DEM: Latch B2573 with channel mask
  Note over PROT,CH: "Adjacent channels and chime lane unaffected"
  DEM->>PROT: 0x29 Authentication plus 0x31 speaker sweep in PARK
  PROT-->>DEM: Sweep pass and fault cleared
```

**State machine (Diagram D21).** Traces `REQ-IF-AMP-P02`, `REQ-IF-AMP-D03`.

```mermaid
stateDiagram-v2
  [*] --> PROT_INIT
  PROT_INIT --> OK: Load impedance nominal
  OK --> DEBOUNCE: Suspect open or short
  DEBOUNCE --> OK: Fault clears within debounce
  DEBOUNCE --> TRIPPED: Persistent fault or overcurrent
  OK --> TRIPPED: DC offset or overcurrent
  TRIPPED --> OK: 0x31 sweep pass in PARK
```

**Inputs / outputs and failure handling.** `CH_LoadSense` (1 ms), `CH_TripFlag` (out), `CH_ChEnableGate` (dual-inverted out), `CH_DemEvent` (out). On short or DC offset the affected channel is hardware-gated off without affecting the retained chime lane; `0x31` speaker sweep aborts when drive state is active *(assumption)*; `0x85` never masks protection DFCs. DTCs `B2573`, `B1342` *(illustrative)*.

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — acoustic warning path timing and load-shed view (traces `REQ-IF-AMP-P01`, `REQ-IF-AMP-S01`, `REQ-IF-AMP-E03`):

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD"
  participant A2B as "SWC-IF-AMP-A2B"
  participant CH as "SWC-IF-AMP-CH"
  participant CDC as "ECU-IF-CDC"
  AUD->>A2B: Downstream SCF 48 kHz with 16-bit CRC
  A2B->>CH: Verified TDM slots within 50 us bus transport
  AUD->>CH: duck_req and chime_req
  CH->>CH: Ramp media down and assert retained chime lane
  CDC->>CH: shed_level 2 crank dip
  Note over CH: "Shed media amplification only chime lane retained"
```

End-to-end acoustic budget: A2B bus transport < 50 us at 48 kHz [R1] + DSP/ducking buffer < 10 ms *(illustrative)* + speaker-protection trip < 5 ms *(illustrative)*; thermal derate acts before output shutdown *(assumption)*. The < 50 us figure is a published bus transport bound [R1], while the 10 ms buffer and 5 ms trip are engineering targets requiring OEM and transducer calibration; all remain open items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-AMP` | Open gap / action |
|---|---|---|---|
| A2B is a single-main, multi-subordinate daisy-chain, not a ring; two-sample transport < 50 us at 48 kHz and 16-bit SCF/SRF CRC | AD242x Technical Reference and A2B 1.0 Solutions [R1] | `ECU-IF-AMP` is modelled as an A2B subordinate on the single-main daisy-chain; 20.83 us superframe, 50 Mbps bus and 16-bit CRC match [R1] | Confirm discoverable subnode count (<= 10 on AD242x), <= 15 m span, total cable length and segment-break chime reroute strategy per variant |
| Public cluster platform documentation cites ASIL-B tell-tale rendering and ASIL-A audio chime driver | D5 web evidence §3 [R12] | Separate ASIL-A chime lane contained from QM media channels is *(illustrative)*, not a standard-mandated split | Complete OEM HARA, FTA/FMEDA/DFA and hardware isolation evidence for the chime lane |
| DSP/ducking buffer is separate from A2B bus latency | D5 web evidence §3 [R12]; [R1] | < 50 us is the bus transport bound; < 10 ms is applied only to DSP/ducking buffering *(illustrative)* | Measure end-to-end chime onset on target DSP and transducer set |
| UN R10 07 series EMC immunity covers 20 MHz–6 GHz for immunity-related ESA functions | UN R10 07 series [R2]; D5 web evidence §2 | EMC envelope and manufacturer RF statement are in scope for the rim amplifier and any radio module sharing the harness | Confirm chamber test levels, harness length and load-dump/cold-crank ride-through on bench |
| ISO 21448:2022 SOTIF addresses unintended acoustic masking without internal fault | ISO 21448:2022 [R5] | High-volume media and ANC injection masking exterior horn or siren cues is captured in `HAZ-IF-AMP-009` | Complete acoustic-masking analysis and exterior-warning audibility test |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R3] | `0x29` APCE/ACR preferred for coding authorization; `0x27` seed-key retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R155/R156 security and update obligations apply to rim audio firmware | UN R155 [2025/5] [R7], UN R156 01 series [R8] | HSM key storage, authenticated channel-map coding, signed A/B staging, RXSWIN DID and gPTP-stamped security events map to CSMS/SUMS controls | Confirm rollback timing and key lifecycle with CSMS |
| Power, thermal and timing figures are engineering placeholders | D5 web evidence §3 *(illustrative / assumption)* | 20–80 W active, 85 degC derate, 125 degC shutdown, 10 ms ducking and 5 ms protection trip are not OEM published values | Measure on selected class-D stage, heat sink and speaker load before series calibration |

---

## References

1. `[R1]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference and A2B 1.0 Solutions (50 Mbps, 48 kHz superframe 20.83 us, < 50 us deterministic transport, 16-bit SCF/SRF CRC, up to 32 up/down channels, <= 10 discoverable AD242x subnodes, <= 15 m between nodes, up to 50 W bus power) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf · https://analog.com/en/solutions/a2b-audio-bus/a2b-audio-bus-solutions.html — accessed 2026-12-26.
2. `[R2]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility (20 MHz–6 GHz immunity, para 3.1.8 RF statement) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
3. `[R3]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
4. `[R4]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
5. `[R5]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Release Overview and Specification of Diagnostics, plus Classic Platform diagnostic and secure-communication baseline — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
7. `[R7]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
9. `[R9]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.
10. `[R10]` ISO 16750-2 cold-crank and ASIL-B cold-crank engineering reference (2.8 V for 15 ms example) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.
11. `[R11]` A2B applications article (deterministic phase-aligned latency motivation for ANC/RNC and in-car communications) — https://www.analog.com/en/resources/analog-dialogue/articles/the-a-to-z-of-a2b-applications.html — accessed 2026-12-26.
12. `[R12]` D5 web-evidenced reality cross-check (public cluster ASIL-A chime driver and ASIL-B tell-tale benchmark, A2B bus versus DSP buffer distinction) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

