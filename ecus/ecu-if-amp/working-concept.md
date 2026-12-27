# ECU-IF-AMP Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-amp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md).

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
