# ECU-IF-CDC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md).

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-IF-CDC` is the cockpit and cluster domain controller and **authoritative vehicle-state proxy** of D5, derived from the legacy cockpit domain controller package (historical alias `ECU-IVI-CDC`). In the zonal target it is a **virtualised function on `HPC-COCKPIT`** spanning an ASIL-B safety island and QM guest partitions under a Type-1 hypervisor [R5]. The safety island consumes E2E-protected vehicle state (`tell-tale_req`, `ar_overlay`, `mrm_state`, `veh_speed`, `gear_state`, `power_mode`, `shed_level`) from `HPC-ADAS`, `ECU-CH-ESC`, `ECU-CH-SRS` and `ECU-EN-PWR`, verifies CRC / rolling counter / deadline, and publishes it across a **unidirectional vehicle-state bridge** to `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP` and QM consumer guests (`ECU-IF-ICU`, `ECU-IF-RSE`, `ECU-IF-ANC`). No QM guest can write back into safety-island arbitration, cluster tell-tale state or ignition/propulsion paths [R1][R5].

Freedom from interference (FFI) is the governing design constraint. MMU/IOMPU partitioning, budgeted CPU/GPU/memory/Ethernet scheduling, signed partition manifests and read-only safety-state publication prevent a QM guest hang, shared-cache contention or malicious content from violating an ASIL-B warning [R5, Clause 6 and Clause 7]. Boot orchestration brings the safety island, cluster tell-tales and direct fail-safe panel pattern up before any QM welcome surface is composited *(assumption order)*; public cluster platform benchmarks cite < 1 s cold-start gauge target and 1 560 ms measured first-frame demos [R12]. If the QM compositor freezes or renders black, the safety island bypasses the guest and asserts a direct fail-safe panel pattern plus acoustic chime request to `ECU-IF-AUD` (`DISPLAY_SAFE` state).

Four concrete SWCs are derived for this dossier, extending the three domain-baseline names (`SWC-IF-CDC-VSTATE`, `SWC-IF-CDC-PWRMODE`, `SWC-IF-CDC-BOOTORCH`) with an explicit FFI/bridge supervisor:

| SWC | Role | Partition | ASIL *(illustrative)* |
|---|---|---|---|
| `SWC-IF-CDC-VSTATE` | E2E vehicle-state proxy and unidirectional safety-state publication | Safety island | ASIL-B(B) (arbitration not decomposed) |
| `SWC-IF-CDC-PWRMODE` | Power-mode, crank-dip and load-shed publisher | Safety island + eFuse interface | ASIL-B(B) proxy / QM(B) shed commands |
| `SWC-IF-CDC-BOOTORCH` | Verified boot, measured boot, A/B gate and safety-first sequencing | Safety island supervisor | ASIL-B(B) supervisor |
| `SWC-IF-CDC-FFI` | Partition manifest, resource budgets, IOMPU guard and bridge direction enforcement | Safety island + QM agent | ASIL-B(B) supervisor / QM(B) agent |

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-IF-CDC` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms *(illustrative threshold)* / fail-safe actuator loop | **Not active.** Safety proxy is ASIL-B(B) *(illustrative)* with no propulsion, braking or steering actuator loop | `G1` would activate only if a hard real-time ASIL-D fail-safe actuator loop moved to a dedicated edge ECU *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching → `ZCU` | **Not active.** Antennas, microphones and class-D amplification terminate on `ZCU-FL` / `ZCU-RR` rims | Catalogue §6 places `ECU-IF-AMP` on `ZCU-RR` and `ECU-IF-DKEY` on `ZCU-FL` |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign → `HPC` | **PASS — decisive.** Cross-zone vehicle-state fusion, display orchestration and UCM notification consolidate on `HPC-COCKPIT` | Domain §1; [R1] SoftwareCluster updates |
| `G4` | Safety redundancy or OEM variant portability with independent power/clock supervision → `SHARED` | **PASS — supervisor.** Safety island with independent power/clock supervision and unidirectional bridge coexisting with QM guests behind FFI barriers | ISO 26262-9:2018 Clause 6–7 [R5]; domain §3.3 `SAF-IF-004` |
| `G5` | Legacy supplier black-box algorithm with certified ASIL → dedicated ECU via secured gateway | **Not active.** Legacy `ecus/cockpit-domain-controller` logic is refactored into decomposed SWCs rather than carried as a certified black box | Would activate if a certified legacy cluster module were retained *(assumption)* |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `HPC-COCKPIT` upper tier; ASIL-B safety island plus QM guest partitions; `HPC-CENTRAL` mediates external channels | Catalogue §6, gates G3+G4 |
| SoC class | Cockpit SoC + Type-1 hypervisor: multi-core CPU, GPU, hardware video codec, MMU/IOMPU, on-die safety island with independent clock/power, HSM *(illustrative selection, not a mandated part number)* | Catalogue §6 *(illustrative)*; D5 web evidence §1 [R12] |
| Software stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP + SOME/IP-SD; IEEE 1722 signal-service translation; transport-fault handling; MACsec), `ara::diag` (UDS ISO 14229-1:2026 over DoIP ISO 13400-2, SOVD), `ara::ucm`, `ara::crypto`, `ara::log`; PHM and Platform Health Management; QM rich-OS guest; gPTP (IEEE 802.1AS) | [R1]–[R4]; D5 web evidence §1 |
| External / internal interfaces | 100/1000BASE-T1 backbone with MACsec and VLAN separation; E2E-protected CAN FD safety gateway; GMSL2 display links (3 or 6 Gbps forward, 187 Mbps reverse *(illustrative)*); A2B control via `ECU-IF-AUD`; Automotive API Gateway VSS/VISS for QM guest data access [R4] | [R1][R4]; D5 web evidence §3 *(illustrative)* |
| Supply voltage | 9–16 V nominal LV critical rail with cold-crank ride-through to 2.8 V for 15 ms *(assumption, ISO 16750-2 example)*; independent eFuse for safety island | D5 web evidence §3; [R11] |
| Electrical power | `HPC-COCKPIT` active 25–60 W, sleep < 0.5 W *(illustrative / assumption)*; safety display partition 5–15 W *(illustrative)* | D5 web evidence §3 *(illustrative)* |
| Thermal envelope | On-die junction limit 105 degC *(illustrative)*; ambient -40 to +85 degC *(assumption)*; on-die sensors enforce CPU/GPU throttling before eFuse shedding | Domain §3.8 `ENV-IF-003` *(illustrative)* |
| EMC / environment | UN R10 07-series vehicle/ESA EMC immunity (30 V/m over > 90 % of 20–2000 MHz, min 25 V/m; 10 V/m over > 90 % of 2000–6000 MHz, min 8 V/m) and ISO 16750 / LV 124 load-dump and transient immunity | [R11]; D5 web evidence §2 |
| Timing envelope | Safety tell-tale onset < 20 ms *(illustrative)* and within OEM FTTI *(assumption)*; cluster speed update < 16 ms *(industry benchmark, secondary)*; cold-start first visible cluster frame < 1 s target / 1 560 ms measured demo *(public platform example)*; safety surface ready before any QM welcome surface *(assumption)* | `PERF-IF-001`, `PERF-IF-004`; D5 web evidence §3 |
| FFI / safety allocation | ASIL-B(B) `VSTATE`, `PWRMODE`, `BOOTORCH`, `FFI` safety mechanisms on the safety island + QM(B) intended consumer functions; decomposition permitted only with dependent-failure analysis and FFI independence evidence; channel arbitration retains ASIL-B(B) | ISO 26262-9:2018 Clause 5.4.9(c), 5.4.10, Clause 6–7 [R5]; *(illustrative pending OEM HARA)* |

### 1.4 Variant applicability

| Variant | `ECU-IF-CDC` content | Supporting D5 allocation | Gate / calibration impact |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | Single-panel safety cluster and centre display proxy, vehicle-state bridge and power-mode shedding retained *(assumption)* | HUD, RSE, premium amplifier and ANC disabled; cluster and eCall retained | Reduced GPU budget and single GMSL2 config |
| `VAR-PSUV-001` (premium SUV) | Full multi-panel cluster, HUD, centre and rear display proxy with all 18 D5 functions *(assumption)* | All 18 D5 canonical functions enabled; full A2B daisy-chain | Peak GPU/CPU budget and thermal ceiling calibrated for full load |
| `VAR-CVAN-001` (commercial van) | Safety cluster, centre IVI proxy and digital-key wake retained with reduced graphics content *(assumption)* | Gesture, HUD and RSE disabled; eCall retained | Larger ISO 15008 legibility font set for cab viewing distance [R7] |

Variant coding is written only under authenticated `0x2E` into dual-bank storage bound to the vehicle RXSWIN record [R8][R10]; A/B image activation is rejected while any ASIL-B tell-tale is latched *(assumption policy)*.

---
