# ECU-IF-CDC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md).

# ECU-IF-CDC — Cockpit / Cluster Domain Controller Deep Dossier

**Canonical ID:** `ECU-IF-CDC` · **Canonical name:** Cockpit / Cluster Domain Controller · **Domain:** D5 Infotainment, Connectivity & HMI  
**Host:** `HPC-COCKPIT` (ASIL-B safety island + QM guest) · **Placement:** `HPC` · **Safety target:** ASIL-B vehicle-state proxy and boot orchestration *(illustrative pending OEM HARA)*  
**Provenance:** `DERIVED` (existing legacy package `ecus/cockpit-domain-controller`) · **Active gates:** `G3` + `G4`  
**Historical alias:** `ECU-IVI-CDC` appears only as a legacy catalogue/diagram alias for this function; all current artefacts use canonical `ECU-IF-CDC` · **Legacy package cross-link:** [cockpit-domain-controller handbook](../../../ecus/cockpit-domain-controller/README.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §6 · [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Placement gates G1–G5](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Standard anchors:** ISO 26262-9:2018 [R5], ISO 15005:2017 [R6], ISO 15008:2017 [R7], AUTOSAR AP R24-11 [R1]–[R4], ISO 14229-1:2026 [R8], UN R155 [2025/5] [R9], UN R156 01 series [R10], UN R10 07 series [R11]  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

Toolchain contract (plain-code references only, local-only paths deliberately not linked): GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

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

## 2. Use Cases and Requirements

### 2.1 Use cases

| Use case ID | Actor / trigger | Primary SWCs / peer ECUs | Observable outcome | Trace |
|---|---|---|---|---|
| `UC-IF-CDC-01` | IG_ON / KL30 wake; cold start | `BOOTORCH`, `VSTATE`, `FFI`, `ECU-IF-IC`, `ECU-EN-PWR` | Verified boot brings safety island, cluster tell-tales and direct panel fallback up before any QM welcome surface is composited *(assumption order)* | `PERF-IF-004`, `SAF-IF-002`, `UC-IF-001` |
| `UC-IF-CDC-02` | ADAS take-over request / MRM state | `VSTATE`, `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP`, `ECU-IF-AUD` | E2E-valid AR cue and cluster tell-tale delivered within FTTI *(illustrative 20 ms)* with audio ducking and chime | `FR-IF-001`, `SAF-IF-001`, `UC-IF-002` |
| `UC-IF-CDC-03` | Compositor black-screen or frozen frame | `VSTATE`, `FFI`, `ECU-IF-DISP`, `ECU-IF-AUD` | Safety island asserts direct fail-safe panel pattern and acoustic warning; media suppressed until frame-liveness recovery | `SAF-IF-003`, `IF-IF-003`, `UC-IF-003` |
| `UC-IF-CDC-04` | Cranking dip or thermal rise | `PWRMODE`, `FFI`, `ECU-EN-PWR`, `ECU-EN-TSUP` | Load shed RSE → amplifier → Wi-Fi → centre display dimming while retaining cluster safety surface, eCall and digital-key wake *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` |
| `UC-IF-CDC-05` | QM guest attempts write to safety bridge or system call to safety island | `FFI`, `VSTATE`, `ECU-IF-ICU`, `ECU-SY-SOC` | IOMPU trap denies write; guest quarantined; safety state unchanged; gPTP-stamped security event reported | `SAF-IF-004`, `SEC-IF-002`, `UC-IF-010` |
| `UC-IF-CDC-06` | OTA campaign notification and A/B switch | `BOOTORCH`, `ECU-SY-UCM`, `ECU-SY-OTA`, `ECU-SY-BOOT` | Package staged only in `PARK` with no latched ASIL-B tell-tale; measured boot or rollback preserves cluster safety surface | `SEC-IF-004`, `UC-IF-011` |
| `UC-IF-CDC-07` | Workshop diagnostic or forensic retrieval | `BOOTORCH`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` | Authenticated UDS over DoIP or SOVD reads DTC, DID, RXSWIN and gPTP-stamped snapshots; `0x85` never masks safety events | `DIAG-IF-001`, `DIAG-IF-003`, `UC-IF-012` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Reference tags `[R#]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

| ID | Type | Requirement statement | Basis / source | Verification | Trace to canonical / domain IDs |
|---|---|---|---|---|---|
| `REQ-IF-CDC-F01` | Functional | Acquire, E2E-verify and publish `tell-tale_req`, `ar_overlay`, `mrm_state`, `veh_speed`, `gear_state` across a unidirectional bridge to cluster, HUD and compositor; QM content never pre-empts a safety surface | `FR-IF-001`, `SAF-IF-001`; ISO 15005 priority [R6] | ATP warning-matrix and priority-contention test | `ECU-IF-CDC`, `ECU-IF-IC`, `ECU-IF-HUD` |
| `REQ-IF-CDC-F02` | Functional | Publish `power_mode` and `shed_level` to D5 consumers and coordinate load shedding with `ECU-EN-PWR` / `ECU-EN-TSUP` while retaining safety cluster, eCall and digital-key wake | `FR-IF-002`, `SAF-IF-005`; `UC-IF-001` | ATP power-mode transition and retained-function audit | `ECU-IF-CDC`, `ECU-EN-PWR`, `ECU-IF-DKEY` |
| `REQ-IF-CDC-F03` | Functional | Orchestrate verified boot order so safety island and direct panel fallback are ready before any QM welcome surface; gate A/B activation on `PARK` and no latched ASIL-B tell-tale | `PERF-IF-004`, `SEC-IF-004` | STP boot-order trace with delayed QM guest | `ECU-IF-CDC`, `ECU-SY-BOOT`, `ECU-SY-UCM` |
| `REQ-IF-CDC-P01` | Performance / timing | Safety tell-tale onset from valid producer packet to panel render below 20 ms *(illustrative)* and within OEM FTTI *(assumption)*; cluster speed update < 16 ms *(industry benchmark, secondary)* | `PERF-IF-001`; D5 web evidence §3 | STP worst-case CPU/GPU-load HIL latency measurement | `ECU-IF-CDC`, `ECU-IF-IC` |
| `REQ-IF-CDC-P02` | Performance / timing | Safety island, cluster tell-tale path and direct panel fallback ready before any QM guest welcome surface is visible *(assumption)*; first visible cluster frame < 1 s target / <= 2 s full usable boot *(public platform examples)* | `PERF-IF-004`; D5 web evidence §3 [R12] | STP cold-boot and measured-boot trace | `ECU-IF-CDC`, `ECU-IF-DISP` |
| `REQ-IF-CDC-P03` | Performance / timing | SOME/IP-SD subscription and service takeover within 100–500 ms *(illustrative)*; E2E supervision deadline 20 ms *(illustrative)* | `PERF-IF-003`, `SAF-IF-002` *(illustrative)* | STP link-drop failover and deadline fault injection | `ECU-IF-CDC`, `ECU-NW-CGW` |
| `REQ-IF-CDC-S01` | Safety (ISO 26262) | Safety Goal `SG-D5-001` *(illustrative ASIL-B)*: present mandatory warnings within FTTI; ASIL-B(B) `VSTATE`, `PWRMODE`, `BOOTORCH`, `FFI` safety mechanisms with QM(B) consumer functions; dependent-failure analysis and FFI evidence mandatory; arbitration/switching retains ASIL-B(B) | ISO 26262-9:2018 Clause 5.4.9(c), 5.4.10, Clause 6–7 [R5]; `SAF-IF-001`, `SAF-IF-004` *(illustrative)* | HAZ HARA/FTA/FMEDA/DFA review plus ATP safety assessment | `ECU-IF-CDC`, `HPC-COCKPIT` |
| `REQ-IF-CDC-S02` | Safety (ISO 26262) | Every `tell-tale_req`, `ar_overlay`, `mrm_state`, `veh_speed` and `gear_state` packet carries CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames hold last valid tell-tale or defined fail-safe default and report a Dem event | `SAF-IF-002` *(illustrative)*; ISO 26262 E2E practice [R5] | STP CRC/counter/deadline fault injection | `ECU-IF-CDC`, `HPC-ADAS`, `ECU-CH-ESC` |
| `REQ-IF-CDC-S03` | Safety (ISO 26262) | Compositor frame-liveness and black-screen supervision on the safety island; on timeout assert direct fail-safe panel pattern and acoustic warning; diagnostic `0x85` never suppresses ASIL-B tell-tale events | `SAF-IF-003`, `DIAG-IF-004`; [R7] legibility context | STP frame-freeze and black-screen injection with `0x85` denial test | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-AUD` |
| `REQ-IF-CDC-SEC01` | Security (ISO/SAE 21434 / UN R155) | Unidirectional bridge is hardware-enforced; no QM guest holds a write path to the safety island or an unmediated internet route; Automotive API Gateway VSS/VISS enforces deny-by-default authorisation | `SEC-IF-002`, `SEC-IF-006`; UN R155 para 7.3.3 and 7.3.7 [R9]; [R4] | STP rogue-write and unauthorised VISS path negative test | `ECU-IF-CDC`, `HPC-CENTRAL`, `ECU-SY-SEC` |
| `REQ-IF-CDC-SEC02` | Security (ISO/SAE 21434 / UN R155) | Backbone traffic protected by MACsec (IEEE 802.1AE) with MKA and VLAN separation; SOME/IP-SD offers restricted to firewall allowlist; anomalous offers quarantined and logged | `SEC-IF-002`; AUTOSAR AP R24-11 MACsec guidelines [R2][R3]; [R9] | STP rogue SOME/IP-SD and MACsec rekey test | `ECU-IF-CDC`, `ECU-NW-FW`, `ECU-SY-SOC` |
| `REQ-IF-CDC-SEC03` | Security (ISO/SAE 21434 / UN R155) | Diagnostic `0x29` Authentication (APCE or ACR) or `0x27` SecurityAccess precedes `0x2E` coding or `0x31` routine execution; keys reside in HSM; gPTP-stamped security events forwarded to `ECU-SY-SOC` | `SEC-IF-005`; ISO 14229-1:2026 §9.4/§9.6 [R8]; UN R155 Annex 5 M11 [R9] | STP unauthorized-write rejection and log readback | `ECU-IF-CDC`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| `REQ-IF-CDC-D01` | Diagnostics (UDS / DoIP / SOVD) | Per-SoftwareCluster UDS server instances share a single DoIP transport; services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` plus SOVD over HTTPS/TLS supported | `DIAG-IF-001`; AUTOSAR AP R24-11 SWS Diagnostics [R2] | ITP multi-cluster addressing and SOVD authorization test | `ECU-IF-CDC`, `ECU-NW-DIAG` |
| `REQ-IF-CDC-D02` | Diagnostics (UDS / DoIP / SOVD) | DTCs `U0100`, `B1291`, `B1342`, `U2101`, `U2103`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and an explicit RXSWIN plus integrity-validation-data DID readable via standard OBD/DoIP/UDS; occurrence/ageing counters and gPTP-stamped snapshot of `power_mode`, `veh_speed`, `frame_live` *(illustrative)* | `DIAG-IF-002`, `DIAG-IF-003` *(illustrative)*; UN R156 7.2.1.2.2 [R10] | ITP fault-latch, snapshot and RXSWIN readback | `ECU-IF-CDC`, `ECU-SY-DEM` |
| `REQ-IF-CDC-D03` | Diagnostics (UDS / DoIP / SOVD) | Routine Control `0x31` for display liveness and bridge self-test aborts when safety-relevant drive state is active *(assumption)*; `0x85` mask request denied for ASIL-B events | `DIAG-IF-004` *(assumption)*; [R2][R8] | ITP routine-abort and negative-response test | `ECU-IF-CDC`, `ECU-SY-DCM` |
| `REQ-IF-CDC-V01` | Configuration / variant | Variant content for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` follows §1.4; disabled functions are de-allocated from GPU and service budgets rather than hidden *(assumption)* | `VAR-IF-001`–`VAR-IF-003` *(assumption)* | ATP variant-matrix BOM and service-allocation check | `ECU-IF-CDC` |
| `REQ-IF-CDC-V02` | Configuration / variant | Variant coding written only under authenticated `0x2E` into dual-bank storage and bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R10]; [R2] | STP unauthorized-write rejection and power-cut during write | `ECU-IF-CDC`, `ECU-SY-UCM` |
| `REQ-IF-CDC-V03` | Configuration / variant | A/B image activation only in `PARK` with no latched ASIL-B tell-tale; signed image verification, resource check and rollback to previous slot preserve the cluster safety surface | `SEC-IF-004`; AUTOSAR AP R24-11 SWS UCM [R3]; UN R156 [R10] | STP signed/unsigned package and interrupted-update rollback | `ECU-IF-CDC`, `ECU-SY-OTA`, `ECU-SY-BOOT` |
| `REQ-IF-CDC-I01` | Interface | Service communication uses SOME/IP + SOME/IP-SD over `ara::com` events, methods and fields with network byte order; IEEE 1722 signal-service translation and transport-fault handling applied where signal bridging is configured | `IF-IF-001`; AUTOSAR AP R24-11 [R1] | ITP service-discovery and byte-order golden-vector test | `ECU-IF-CDC`, `ECU-NW-CGW` |
| `REQ-IF-CDC-I02` | Interface | Safety HMI signals carried over E2E-protected CAN FD gateway or direct safety-island I/O; compositor exposes `surface_prio`, `frame_live` and `gmsl2_link_state` with direct-panel fallback bypassing QM guests; A2B daisy-chain control via `ECU-IF-AUD` | `IF-IF-002`, `IF-IF-003`; [R1][R13] | ITP E2E golden vectors, fallback switching and A2B CRC audit | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC` |
| `REQ-IF-CDC-I03` | Interface | Physical units `km/h` for `veh_speed`, `degC` for `soc_temp`, `dBm` for `tel_rssi`, big-endian multi-byte SOME/IP payloads *(assumption)*; gPTP time base for fault snapshots | `IF-IF-005` *(assumption)*; [R1] | ITP unit/sign-convention and time-sync audit | `ECU-IF-CDC`, `ECU-NW-TSYNC` |
| `REQ-IF-CDC-E01` | Environmental / EMC / thermal / power | EMC type approval and electrical-disturbance immunity per UN R10 07 series; ISO 16750 / LV 124 load-dump and cold-crank ride-through to 2.8 V for 15 ms *(assumption)* without cluster backlight flicker | `ENV-IF-001`; [R11]; D5 web evidence §3 | STP BCI, load-dump and cold-crank bench test | `ECU-IF-CDC` |
| `REQ-IF-CDC-E02` | Environmental / EMC / thermal / power | Junction temperature limit 105 degC *(illustrative)*; 25–60 W active and < 0.5 W sleep *(illustrative / assumption)*; safety display partition 5–15 W *(illustrative)*; on-die sensors enforce CPU/GPU throttle before eFuse shutdown | `ENV-IF-003`, `ENV-IF-004` *(illustrative)* | STP thermal-chamber and power-measurement test | `ECU-IF-CDC`, `ECU-EN-TSUP` |
| `REQ-IF-CDC-E03` | Environmental / EMC / thermal / power | Load-shed order RSE → amplifier → Wi-Fi → centre display dimming while retaining cluster safety surface, eCall and digital-key wake *(assumption order)* | `ENV-IF-004`, `SAF-IF-005` *(assumption)* | STP supply-dip sequencing and retained-function audit | `ECU-IF-CDC`, `ECU-EN-PWR` |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by explicit requirement-ID references in implementation tasks (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`).

**Implements directives:** `SYS1-IF-CDC-002` **Implements**: `DOM-IF-CDC-001`, `UC-IF-CDC-01`..`07`; `SYS2-IF-CDC-003` **Implements**: `SYS1-IF-CDC-002`, `HAZ-IF-CDC-009`; `SWE1-IF-CDC-005` **Implements**: `REQ-IF-CDC-F01`..`F03`, `REQ-IF-CDC-P01`..`P03`, `REQ-IF-CDC-S01`..`S03`, `REQ-IF-CDC-SEC01`..`SEC03`, `REQ-IF-CDC-D01`..`D03`, `REQ-IF-CDC-I01`..`I03`, `REQ-IF-CDC-V01`..`V03`, `REQ-IF-CDC-E01`..`E03`; `SWE2-IF-CDC-006` **Implements**: `SWE1-IF-CDC-005`; `SWE3-IF-CDC-007` **Implements**: `SWE2-IF-CDC-006`; `SWE4-IF-CDC-008` **Implements**: `SWE3-IF-CDC-007`.

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-IF-CDC-001` | Domain charter: authoritative vehicle-state proxy, safety-first boot and FFI containment; no propulsion or braking authority; legacy alias `ECU-IVI-CDC` historical only | `ATP-IF-CDC-DOM-001` | Architecture, regulatory scope and variant matrix review against `UC-IF-CDC-01`–`07` | `ECU-IF-CDC` |
| `SYS.1` | `SYS1-IF-CDC-002` | Vehicle-level Safety Goal `SG-D5-001` *(illustrative ASIL-B)*; ISO 15005/15008 HMI obligations [R6][R7]; UN R155/R156 cyber and update obligations [R9][R10] | `ATP-IF-CDC-SYS1-002` | Driver-visible warning matrix, legibility compliance and negative propulsion-command test | `ECU-IF-CDC`, `ECU-IF-IC` |
| `SYS.2` | `SYS2-IF-CDC-003` | TSR/FTTI allocation, G3+G4 host placement, E2E safety channel, unidirectional bridge, MACsec backbone and load-shed order *(illustrative)* | `STP-IF-CDC-SYS2-003` | CRC/counter/deadline injection, IOMPU violation, crank dip and shed order | `ECU-IF-CDC`, `HPC-COCKPIT` |
| `HWE` | `HWE-IF-CDC-004` | Cockpit SoC safety island with independent clock/power supervision, MMU/IOMPU, GMSL2 deserialiser, HSM, eFuse and on-die thermal sensors | `STP-IF-CDC-HWE-004` | GMSL2 link cut, IOMPU fault, secure-element tamper and junction-temperature limit | `ECU-IF-CDC` |
| `SWE.1` | `SWE1-IF-CDC-005` | SSR: E2E checks, frame-liveness supervision, unidirectional bridge guard, power-mode arbitration, TLS/MACsec supervision, UCM authenticity/rollback, Dem reporting and gPTP snapshots | `ATP-IF-CDC-SWE1-005` | SSR conformance including rogue service offers, pin rejection and snapshot readback | `ECU-IF-CDC` |
| `SWE.2` | `SWE2-IF-CDC-006` | AP/CP SWC partitioning (`VSTATE`, `PWRMODE`, `BOOTORCH`, `FFI`), `ara::com` ports, `ara::diag` SoftwareCluster instances, scheduling and CPU/GPU/memory budgets *(illustrative)* | `ITP-IF-CDC-SWE2-006` | `ara::com` integration, service restart, byte-order vectors and multi-cluster DM addressing [R2] | `ECU-IF-CDC` |
| `SWE.3` | `SWE3-IF-CDC-007` | Module design: E2E verifier, dual-inverted safety storage, boot-order state machine, shed-level arbiter, bridge direction guard and A/B staging gate | `UTP-IF-CDC-SWE3-007` | Boundary counter wrap, priority tie, watchdog escalation and rollback-gate unit cases | `ECU-IF-CDC` |
| `SWE.4` | `SWE4-IF-CDC-008` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted enable storage, CRC/counter guard before publication, MISRA C:2025 and CERT C compliance | `UTP-IF-CDC-SWE4-008` | Bit-flip injection, null/short-frame inputs and static-analysis clean report | `ECU-IF-CDC` |
| `HAZ` | `HAZ-IF-CDC-009` | HARA hazards: suppressed or spoofed tell-tale, stale vehicle state, boot race exposing QM surface early, QM-to-ASIL cascading failure, malicious bridge write | `STP-IF-CDC-HAZ-009` | HARA/FTA/FMEDA/dependent-failure analysis and FFI independence evidence [R5] | `ECU-IF-CDC` |

Paired test artifact catalogue (ATP / STP / ITP / UTP):

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-IF-CDC-DOM-001` | `DOM` | Domain charter and variant content | CEV/PSUV/CVAN matrix; regulatory applicability | `**Status**: Approved` |
| `ATP-IF-CDC-SYS1-002` | `SYS.1` | Vehicle-visible HMI, ISO 15005/15008 and no actuation authority | Warning visibility matrix; negative command test | `**Status**: Approved` |
| `ATP-IF-CDC-SWE1-005` | `SWE.1` | SSR conformance and diagnostic behaviour | E2E verdicts; `0x85` denial; RXSWIN readback | `**Status**: Approved` |
| `STP-IF-CDC-SYS2-003` | `SYS.2` | Host allocation, FFI, E2E, thermal/power and shedding | E2E injection; IOMPU violation; crank dip | `**Status**: Approved` |
| `STP-IF-CDC-HWE-004` | `HWE` | Board-level safety mechanisms and power supervision | GMSL2 link cut; thermal derate; HSM tamper | `**Status**: Approved` |
| `STP-IF-CDC-HAZ-009` | `HAZ` | Safety goal coverage and dependent-failure controls | FTA/FMEDA/DFA; ASIL-B(B) + QM(B) independence | `**Status**: Approved` |
| `ITP-IF-CDC-SWE2-006` | `SWE.2` | SWC integration over `ara::com`, CAN FD gateway, GMSL2 and DoIP/SOVD | Service-discovery failover; golden E2E vectors | `**Status**: Approved` |
| `UTP-IF-CDC-SWE3-007` | `SWE.3` | Module state machines, boot order and bridge guard | Counter wrap; priority tie; rollback gate | `**Status**: Approved` |
| `UTP-IF-CDC-SWE4-008` | `SWE.4` | Defensive C units and dual-inverted storage | Bit-flip injection; short-frame input; MISRA/CERT clean | `**Status**: Approved` |

Diagram D3 — V-Model development chain and upward verification evidence (traces all rows above):

```mermaid
flowchart LR
  DOM["DOM DOM-IF-CDC-001 with ATP-IF-CDC-DOM-001"]
  SYS1["SYS.1 SYS1-IF-CDC-002 with ATP-IF-CDC-SYS1-002"]
  SYS2["SYS.2 SYS2-IF-CDC-003 with STP-IF-CDC-SYS2-003"]
  HWE["HWE HWE-IF-CDC-004 with STP-IF-CDC-HWE-004"]
  HAZ["HAZ HAZ-IF-CDC-009 with STP-IF-CDC-HAZ-009"]
  SWE1["SWE.1 SWE1-IF-CDC-005 with ATP-IF-CDC-SWE1-005"]
  SWE2["SWE.2 SWE2-IF-CDC-006 with ITP-IF-CDC-SWE2-006"]
  SWE3["SWE.3 SWE3-IF-CDC-007 with UTP-IF-CDC-SWE3-007"]
  SWE4["SWE.4 SWE4-IF-CDC-008 with UTP-IF-CDC-SWE4-008"]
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

Diagram D1 — `ECU-IF-CDC` system block architecture (traces `SYS2-IF-CDC-003`, `HWE-IF-CDC-004`, `REQ-IF-CDC-S01`, `REQ-IF-CDC-I02`):

```mermaid
flowchart LR
  subgraph PROD["Vehicle state producers"]
    ADAS["HPC-ADAS MRM and AR overlay"]
    CHAS["ECU-CH-ESC and ECU-CH-SRS"]
    PWR["ECU-EN-PWR power mode"]
    CGW["HPC-CENTRAL service gateway"]
  end
  subgraph HOST["HPC-COCKPIT virtualised host"]
    HYP["Type-1 hypervisor MMU IOMPU and budget scheduler"]
    ISL["ASIL-B safety island independent clock"]
    BOOT["SWC-IF-CDC-BOOTORCH Verified Boot"]
    VSTATE["SWC-IF-CDC-VSTATE Vehicle State Proxy"]
    PWRMODE["SWC-IF-CDC-PWRMODE Power Mode Publisher"]
    FFI["SWC-IF-CDC-FFI Bridge and Partition Guard"]
    QM["QM rich OS guests"]
  end
  subgraph OUT["Driver-facing consumers"]
    CLUS["ECU-IF-IC digital cluster"]
    HUD["ECU-IF-HUD head-up display"]
    DISP["ECU-IF-DISP compositor and direct panel"]
    AUD["ECU-IF-AUD ducking and chime"]
  end
  ADAS -- "E2E protected CAN FD or SOME/IP" --> ISL
  CHAS -- "E2E protected gateway" --> ISL
  PWR -- "power_mode" --> ISL
  ISL --> BOOT
  ISL --> VSTATE
  ISL --> PWRMODE
  BOOT --> FFI
  FFI -- "unidirectional bridge" --> QM
  FFI -- "bridge direction and IOMPU guard" --> HYP
  VSTATE -- "ASIL-B(B) tell-tale and AR cue" --> CLUS
  VSTATE -- "ASIL-B(B) warning priority" --> HUD
  VSTATE -- "surface_prio and direct fail-safe pattern" --> DISP
  VSTATE -- "ducking and chime request" --> AUD
  PWRMODE -- "shed_level" --> QM
  CGW -- "allowlisted authenticated services" --> QM
  FFI --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
  PWRMODE --> DEM
```

Diagram D2 — placement gate decision G1–G5 (traces §1.2):

```mermaid
flowchart TD
  START["ECU-IF-CDC placement assessment"] --> G1{"G1 ASIL-D hard real-time actuator loop"}
  G1 -- "No ASIL-B proxy only" --> G2{"G2 regional high-channel I O"}
  G2 -- "No antennas and amplifiers on ZCU rims" --> G3{"G3 cross-zone fusion and boot orchestration"}
  G3 -- "Yes domain controller and state proxy" --> G4{"G4 safety supervisor and variant portability"}
  G4 -- "Yes safety island with independent supply" --> G5{"G5 certified legacy black box"}
  G5 -- "No refactored legacy package" --> HPC["Place on HPC-COCKPIT with G3 plus G4"]
  G1 -- "Yes future edge fail-safe loop" --> EDGE["Activate G1 edge ECU"]
  G5 -- "Yes certified legacy carry-over" --> LEG["Activate G5 dedicated ECU via secured gateway"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-CDC-VSTATE` | E2E vehicle-state reception/verification, unidirectional publication, warning arbitration and direct fail-safe pattern | ASIL-B(B) (arbitration not decomposed) | 10 ms / event | `R_E2EVerify`, `R_WarnArb`, `R_BridgePub`, `R_FailSafePattern` |
| `SWC-IF-CDC-PWRMODE` | Power-mode and shed-level E2E publication, crank-dip ride-through coordination, retained-function audit | ASIL-B(B) proxy / QM(B) shed commands | 10 ms / event | `R_ModeDecode`, `R_ShedArb`, `R_RetainedAudit` |
| `SWC-IF-CDC-BOOTORCH` | Measured/verified boot, safety-first sequencing, A/B staging gate, PHM supervision and rollback | ASIL-B(B) supervisor | Event / 20 ms | `R_MeasuredBoot`, `R_BootOrder`, `R_UcmGate`, `R_Rollback` |
| `SWC-IF-CDC-FFI` | Signed partition manifest, MMU/IOMPU setup, resource budgets, bridge direction enforcement and guest quarantine | ASIL-B(B) supervisor / QM(B) agent | 10 ms supervisor, 100 ms report | `R_PartGuard`, `R_BudgetArb`, `R_BridgeGuard`, `R_GuestQuarantine` |

---

## 5. Per-SWC Design

### 5.1 `SWC-IF-CDC-VSTATE` — E2E Vehicle-State Proxy

**Block architecture (Diagram D6).** Traces `REQ-IF-CDC-F01`, `REQ-IF-CDC-S01`, `REQ-IF-CDC-S02`.

```mermaid
flowchart LR
  IN["E2E producer frames from ADAS ESC SRS"] --> EV["R_E2EVerify CRC counter deadline"]
  EV -- "valid" --> ARB["R_WarnArb priority arbitration"]
  EV -- "invalid" --> HOLD["Hold last valid tell-tale or fail-safe default"]
  ARB --> PUB["R_BridgePub unidirectional bridge"]
  ARB --> DISP["Direct fail-safe panel pattern"]
  ARB --> AUD["Ducking and chime request"]
  HOLD --> DEM["Dem DFC and gPTP snapshot"]
  PUB --> CLUS["ECU-IF-IC and ECU-IF-HUD"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-CDC-S02`, `REQ-IF-CDC-S03`.

```mermaid
flowchart TD
  TICK["10 ms VSTATE cycle illustrative"] --> CRC{"CRC and rolling counter ok"}
  CRC -- "No" --> DEAD{"Deadline expired"}
  DEAD -- "Yes" --> HOLD["Hold last valid tell-tale and latch U0100"]
  DEAD -- "No" --> ARB["Warn arbitration"]
  CRC -- "Yes" --> PRIO{"Safety surface higher priority"}
  PRIO -- "Yes" --> PROM["Promote tell-tale and AR cue"]
  PRIO -- "No" --> LIVE{"Compositor frame_live ok"}
  LIVE -- "Yes" --> NOM["Nominal QM composition allowed"]
  LIVE -- "No" --> DIRECT["Assert direct panel pattern and chime"]
  HOLD --> DEM["Report Dem and block QM clear"]
  DIRECT --> DEM
```

**Sequence diagram (Diagram D8).** E2E-valid ADAS take-over propagation (traces `UC-IF-CDC-02`).

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant VSTATE as "SWC-IF-CDC-VSTATE"
  participant CLUS as "ECU-IF-IC"
  participant DISP as "ECU-IF-DISP"
  participant AUD as "ECU-IF-AUD"
  ADAS->>VSTATE: ar_overlay and mrm_state with CRC and counter
  VSTATE->>VSTATE: Verify CRC counter and 20 ms deadline illustrative
  VSTATE->>CLUS: Publish E2E-valid tell-tale within FTTI illustrative
  VSTATE->>DISP: Assert surface_prio and warning overlay
  VSTATE->>AUD: Request ducking and chime
  DISP--xVSTATE: frame_live timeout
  VSTATE->>DISP: Bypass QM and assert direct fail-safe panel pattern
```

**State machine (Diagram D9).** Traces `REQ-IF-CDC-S01`, `REQ-IF-CDC-S02`.

```mermaid
stateDiagram-v2
  [*] --> VSTATE_INIT
  VSTATE_INIT --> E2E_CHECK: Safety island boot complete
  E2E_CHECK --> PRESENT: E2E valid and priority granted
  E2E_CHECK --> HOLD_SAFE: E2E invalid or deadline expired
  PRESENT --> E2E_CHECK: New valid producer frame
  PRESENT --> DIRECT_PANEL: frame_live lost
  PRESENT --> HOLD_SAFE: CRC or counter fault
  HOLD_SAFE --> E2E_CHECK: Two consecutive valid frames and Dem confirmed
  HOLD_SAFE --> DIRECT_PANEL: Fail-safe pattern required
  DIRECT_PANEL --> E2E_CHECK: Panel liveness and compositor resync OK
  DIRECT_PANEL --> DEGRADED: Direct panel fault and acoustic fallback active
  DEGRADED --> E2E_CHECK: Recovered panel and cleared DFC
```

**Inputs / outputs.** `CH_ProducerState` (in, E2E CAN FD / SOME/IP), `CH_FrameLive` (in from `DISP`), `CH_TellTaleOut` (out to `IC` / `HUD`), `CH_SurfacePrio` (out to `DISP`), `CH_ChimeReq` (out to `AUD`), `CH_DemEvent` (out to `DEM`). DTCs `U0100`, `B1291`, `B1342` *(illustrative)*; `0x85` denied for ASIL-B events.

### 5.2 `SWC-IF-CDC-PWRMODE` — Power-Mode & Load-Shed Publisher

**Block architecture (Diagram D10).** Traces `REQ-IF-CDC-F02`, `REQ-IF-CDC-E03`, `REQ-IF-CDC-E01`.

```mermaid
flowchart LR
  PWR["ECU-EN-PWR ignition and crank state"] --> MD["R_ModeDecode"]
  EF["ECU-EN-TSUP eFuse and supply sense"] --> MD
  TEMP["On-die thermal sensors"] --> SH["R_ShedArb"]
  MD --> SH
  SH --> PUB["E2E power_mode and shed_level publication"]
  PUB --> RET["R_RetainedAudit cluster eCall key wake"]
  SH --> DEM["U2103 and U2101 with power_mode snapshot"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-CDC-E03`, `REQ-IF-CDC-P01`.

```mermaid
flowchart TD
  TICK["10 ms power tick illustrative"] --> CRANK{"Supply below crank threshold illustrative"}
  CRANK -- "Yes" --> L1["shed_level 1 shed RSE"]
  CRANK -- "No" --> TEMP{"Junction above 95 degC illustrative"}
  TEMP -- "Yes" --> THR["CPU GPU throttle before eFuse"]
  TEMP -- "No" --> NOM["Nominal power mode"]
  L1 --> L2{"Dip persists or thermal rise"}
  L2 -- "Yes" --> L2S["shed_level 2 shed amp then Wi-Fi"]
  L2 -- "No" --> NOM
  L2S --> RET["Retain cluster safety surface eCall and key wake"]
  THR --> RET
```

**Sequence diagram (Diagram D12).** Crank dip and shed sequence (traces `UC-IF-CDC-04`).

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant PM as "SWC-IF-CDC-PWRMODE"
  participant RSE as "ECU-IF-RSE"
  participant AMP as "ECU-IF-AMP"
  participant CLUS as "ECU-IF-IC"
  PWR->>PM: Crank dip to 2.8 V for 15 ms assumption
  PM->>RSE: shed_level 1 first load shed
  PM->>AMP: shed_level 2 media channels
  PM->>CLUS: Retain cluster safety surface and tell-tales
  Note over PM,CLUS: "eCall and digital-key wake retained last"
  PWR->>PM: Supply recovered
  PM->>RSE: Staged re-enable after debounce
```

**State machine (Diagram D13).** Traces `REQ-IF-CDC-F02`, `REQ-IF-CDC-E03`.

```mermaid
stateDiagram-v2
  [*] --> PWR_INIT
  PWR_INIT --> NOMINAL: Verified boot and supply nominal
  NOMINAL --> THROTTLE: Junction above 95 degC illustrative
  THROTTLE --> NOMINAL: Temperature nominal
  NOMINAL --> SHED_1: Crank dip or shed_level 1
  SHED_1 --> SHED_2: Dip persists or supply budget tight
  SHED_2 --> SHED_1: Partial recovery
  SHED_1 --> NOMINAL: Supply restored and staged re-enable
  SHED_2 --> NOMINAL: Supply restored and staged re-enable
```

**Inputs / outputs and failure handling.** `CH_Ignition` (E2E), `CH_SupplySense` (10 ms), `CH_ShedLevel` (out to all D5 guests), `CH_RetainedAudit` (out to `DEM`). DTCs `U2101`, `U2103`, `B1342` *(illustrative)*; `0x19` occurrence/ageing counters plus `power_mode` gPTP snapshot.

### 5.3 `SWC-IF-CDC-BOOTORCH` — Verified Boot & Safety-First Sequencing

**Block architecture (Diagram D14).** Traces `REQ-IF-CDC-F03`, `REQ-IF-CDC-V03`, `REQ-IF-CDC-P02`.

```mermaid
flowchart LR
  ROM["Immutable boot ROM and HSM"] --> MB["R_MeasuredBoot signature check"]
  AB["Signed A/B image slots"] --> MB
  MB -- "verified" --> ORD["R_BootOrder safety island first"]
  MB -- "reject" --> RB["R_Rollback previous slot"]
  ORD --> PANEL["Direct fail-safe tell-tale surface"]
  ORD --> QM["Release verified QM guest boot"]
  UCM["ECU-SY-UCM campaign"] --> UG["R_UcmGate PARK and no ASIL-B latch"]
  UG --> AB
  UG --> DEM["RXSWIN and gPTP boot audit"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-CDC-V03`, `REQ-IF-CDC-P02`.

```mermaid
flowchart TD
  WAKE["KL30 wake"] --> SIG{"A B image signature valid"}
  SIG -- "No" --> RB["Rollback to previous slot and report B1342"]
  SIG -- "Yes" --> PARK{"Activation in PARK and no ASIL-B latch"}
  PARK -- "No" --> HOLD["Hold current slot and reject activation"]
  PARK -- "Yes" --> ISL["Boot safety island and direct panel surface first"]
  ISL --> SELF{"Panel fallback self-test ok"}
  SELF -- "No" --> DEG["Degraded acoustic warning and U3000"]
  SELF -- "Yes" --> QM["Release QM guest welcome surface"]
```

**Sequence diagram (Diagram D16).** Safety-first boot order (traces `UC-IF-CDC-01`).

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant BOOT as "SWC-IF-CDC-BOOTORCH"
  participant ISL as "ASIL-B safety island"
  participant QM as "QM guest"
  participant PANEL as "Cluster and centre panel"
  PWR->>BOOT: KL30 wake and independent supply stabilised
  BOOT->>ISL: Verify signed image and start safety island
  ISL->>PANEL: Direct fail-safe tell-tale surface ready first
  BOOT->>QM: Release verified guest boot after self-test
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: "QM welcome surface only after safety surface confirmed"
```

**State machine (Diagram D17).** Traces `REQ-IF-CDC-V02`, `REQ-IF-CDC-V03`.

```mermaid
stateDiagram-v2
  [*] --> ROM_CHECK
  ROM_CHECK --> SAFETY_BOOT: Signature and measured boot ok
  ROM_CHECK --> ROLLBACK: Signature invalid or boot fail
  SAFETY_BOOT --> SAFETY_READY: Direct panel fallback self-test ok
  SAFETY_BOOT --> DEGRADED: Panel fault acoustic fallback
  SAFETY_READY --> QM_RELEASE: Safety surface acknowledged
  QM_RELEASE --> NOMINAL: Guest heartbeat stable
  NOMINAL --> OTA_STAGE: Authenticated PARK staging
  OTA_STAGE --> ROM_CHECK: Verified A B switch
  OTA_STAGE --> ROLLBACK: Interrupted update or rollback
  ROLLBACK --> SAFETY_BOOT: Previous slot verified
```

**Inputs / outputs and failure handling.** `CH_BootRom` (in), `CH_UcmPackage` (in), `CH_SafetyRelease` (out), `CH_QmRelease` (out), `CH_RxswinDid` (out to `DEM`). RXSWIN DID readable via standard OBD/DoIP/UDS per UN R156 7.2.1.2.2 [R10]; DTCs `B1342`, `U3000`, `U2101` *(illustrative)*.

### 5.4 `SWC-IF-CDC-FFI` — Partition & Unidirectional Bridge Guard

**Block architecture (Diagram D18).** Traces `REQ-IF-CDC-S01`, `REQ-IF-CDC-SEC01`, `REQ-IF-CDC-V01`.

```mermaid
flowchart LR
  MAN["Signed hypervisor partition manifest"] --> PG["R_PartGuard MMU IOMPU setup"]
  SENS["On-die thermal and current sensors"] --> BA["R_BudgetArb CPU GPU memory Ethernet"]
  AGENT["QM guest load agent"] --> BA
  BA --> BG["R_BridgeGuard direction enforcement"]
  BG --> DEC{"Direction or budget breach"}
  DEC -- "No" --> OK["Unidirectional state flow nominal"]
  DEC -- "Yes" --> QR["R_GuestQuarantine IOMPU lock"]
  QR --> SAFE["Safety island direct fail-safe pattern"]
  QR --> DEM["gPTP security event to ECU-SY-SOC"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-CDC-SEC01`, `REQ-IF-CDC-E02`.

```mermaid
flowchart TD
  TICK["10 ms FFI supervisor tick"] --> DIR{"Reverse bridge write attempt"}
  DIR -- "Yes" --> LOCK["IOMPU trap quarantine guest and log"]
  DIR -- "No" --> IOMPU{"IOMPU or MMU violation"}
  IOMPU -- "Yes" --> LOCK
  IOMPU -- "No" --> TEMP{"Junction above 105 degC illustrative"}
  TEMP -- "Yes" --> THROT["CPU GPU throttle and B1342"]
  TEMP -- "No" --> BUDGET{"Budget overrun for 3 cycles assumption"}
  BUDGET -- "Yes" --> SHED["Shed RSE then amp then Wi-Fi then dim"]
  BUDGET -- "No" --> LIVE{"frame_live within 50 ms illustrative"}
  LIVE -- "Yes" --> NOM["Nominal"]
  LIVE -- "No" --> ESC["Escalate to VSTATE DISPLAY_SAFE"]
  LOCK --> DEM["Report Dem and security event"]
  THROT --> DEM
  SHED --> DEM
  ESC --> DEM
```

**Sequence diagram (Diagram D20).** QM guest reverse-write quarantine (traces `UC-IF-CDC-05`).

```mermaid
sequenceDiagram
  participant QM as "QM HMI guest"
  participant FFI as "SWC-IF-CDC-FFI"
  participant VSTATE as "SWC-IF-CDC-VSTATE"
  participant DEM as "ECU-SY-DEM"
  QM->>FFI: Attempt write to safety-state bridge page
  FFI--xQM: IOMPU trap deny DMA and quarantine
  FFI->>VSTATE: Assert compositor_liveness_fault
  VSTATE->>VSTATE: Hold ASIL-B tell-tales and direct panel fallback
  FFI->>DEM: Store B1342 and gPTP security event
  FFI->>QM: Controlled restart after 500 ms assumption
```

**State machine (Diagram D21).** Traces `REQ-IF-CDC-S01`, `REQ-IF-CDC-E03`.

```mermaid
stateDiagram-v2
  [*] --> FFI_INIT
  FFI_INIT --> GUARD: Signed manifest verified
  GUARD --> BUDGET_BREACH: Budget overrun detected
  BUDGET_BREACH --> LOAD_SHED: Shed order active
  LOAD_SHED --> GUARD: Load within budget and temperature nominal
  GUARD --> GUEST_QUARANTINE: Reverse write or IOMPU violation
  GUEST_QUARANTINE --> GUEST_RESTART: Safety surface acknowledged by VSTATE
  GUEST_RESTART --> GUARD: Guest signed boot and heartbeat stable
  GUEST_QUARANTINE --> LOAD_SHED: Thermal or supply shedding active
```

**Inputs / outputs and failure handling.** `CH_PartManifest` (signed), `CH_GuestLoad` (100 ms), `CH_SensorTemp` (10 ms), `CH_BridgeCmd` (unidirectional out), `CH_LivenessFault` (ASIL-B(B) direct wire to `VSTATE`). DTCs `B1291`, `B1342`, `U3000`, `U2103` *(illustrative)*; `0x85` denied for safety events.

### 5.5 Batch SWE.4 defensive C guard (`SWC-IF-CDC-VSTATE`)

MISRA C:2025 / CERT C intent: static allocation, bounded loops, dual-inverted enable storage, E2E CRC/counter/deadline guard before any publication or direct panel activation, explicit return codes and Dem guard.

```c
/* MOD-IF-CDC-VSTATE - defensive vehicle-state acceptance, SWE.4 illustrative */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

typedef enum {
    CDC_VSTATE_OK = 0U,
    CDC_VSTATE_CRC_ERR = 1U,
    CDC_VSTATE_COUNTER_ERR = 2U,
    CDC_VSTATE_TIMEOUT = 3U,
    CDC_VSTATE_SECURE_FAULT = 4U
} Cdc_VstateResult;

static uint8_t g_cdc_enable = 0x5AU;
static uint8_t g_cdc_enable_inv = 0xA5U;
static uint8_t g_last_valid_telltale = 0U;
static uint8_t g_last_counter = 0U;
static uint16_t g_timeout_ticks = 0U;

static uint8_t Cdc_Crc8_Safe(const uint8_t *data, uint8_t len)
{
    uint8_t crc = 0xFFU;
    uint8_t i;
    uint8_t bit;
    for (i = 0U; i < len; ++i) {          /* bounded loop */
        crc ^= data[i];
        for (bit = 0U; bit < 8U; ++bit) {
            crc = ((crc & 0x80U) != 0U) ? (uint8_t)((crc << 1) ^ 0x07U)
                                        : (uint8_t)(crc << 1);
        }
    }
    return crc;
}

Cdc_VstateResult Cdc_Vstate_Accept(const uint8_t *frame, uint8_t len,
                                   uint16_t tick_delta, uint8_t *telltale_out)
{
    uint8_t rx_counter;
    uint8_t rx_crc;
    Cdc_VstateResult res = CDC_VSTATE_OK;

    if ((frame == NULL) || (len < 2U) || (telltale_out == NULL)) {
        return CDC_VSTATE_SECURE_FAULT;
    }
    if ((g_cdc_enable ^ g_cdc_enable_inv) != 0xFFU) {
        return CDC_VSTATE_SECURE_FAULT;   /* dual-inverted storage check */
    }
    rx_counter = (uint8_t)(frame[len - 1U] & 0x0FU);
    rx_crc = frame[len - 2U];
    if (Cdc_Crc8_Safe(frame, (uint8_t)(len - 2U)) != rx_crc) {
        res = CDC_VSTATE_CRC_ERR;
    } else if (tick_delta > 20U) {        /* illustrative 10 ms ticks */
        res = CDC_VSTATE_TIMEOUT;
    } else if (rx_counter == g_last_counter) {
        res = CDC_VSTATE_COUNTER_ERR;
    } else {
        g_last_counter = rx_counter;
        g_last_valid_telltale = frame[0];
        *telltale_out = frame[0];
    }
    if (res != CDC_VSTATE_OK) {
        *telltale_out = g_last_valid_telltale; /* hold last safe state */
        /* Dem_ReportErrorStatus(DEM_CDC_VSTATE_LOST, DEM_EVENT_STATUS_FAILED); */
    } else {
        g_timeout_ticks = 0U;
    }
    return res;
}
```

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — boot-order and warning timing view (traces `REQ-IF-CDC-P01`, `REQ-IF-CDC-P02`, `REQ-IF-CDC-S03`):

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant ISL as "Safety island BOOTORCH and VSTATE"
  participant QM as "QM guest"
  participant PANEL as "Cluster and centre panel"
  PWR->>ISL: KL30 wake and independent supply stabilised
  ISL->>PANEL: Direct fail-safe tell-tale surface ready first
  ISL->>QM: Release verified guest boot
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: "QM welcome surface only after safety surface confirmed"
  ISL->>QM: Valid E2E warning packet arrives
  QM->>PANEL: Composite warning surface within 20 ms illustrative
  Note over ISL,PANEL: "On frame ack miss ISL bypasses QM and drives direct panel pattern"
```

End-to-end FTTI budget *(illustrative pending OEM HARA)*: E2E reception and verification <= 2 ms → warning arbitration <= 2 ms → compositor or direct panel presentation <= 10 ms → acoustic chime request <= 5 ms, total < 20 ms; cluster speed update < 16 ms *(industry benchmark, secondary)*; touch-to-photon <= 50 ms under concurrent media and navigation load *(illustrative)*. ISO 15005 [R6] and ISO 15008 [R7] govern dialogue priority and visual legibility but are not timing-normative for FTTI. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-CDC` | Open gap / action |
|---|---|---|---|
| Mixed-criticality cockpit needs FFI evidence, not only hypervisor pre-certification | ISO 26262-9:2018 Clause 5.4.3, 5.4.10, Clause 6–7 [R5]; D5 web evidence §1 [R12] | ASIL-B(B) + QM(B) decomposition is permitted only with dependent-failure analysis and independence evidence; arbitration switching retains ASIL-B(B) | Complete DFA and IOMPU violation campaign before claiming decomposition benefit |
| Boot-order and first-frame numbers are public platform examples, not OEM contracts | D5 web evidence §3 [R12] | < 1 s cluster gauge target and 1 560 ms measured first-frame demo inform `PERF-IF-004`, but <= 20 ms warning onset is an engineering target *(illustrative)* | Measure on selected SoC, panel set and signed-boot stack; derive FTTI from OEM HARA |
| Driver dialogue and visual presentation are standardised but not timing-normative | ISO 15005:2017 [R6], ISO 15008:2017 [R7] | Dialogue priority, contrast, character dimensions and image instability are addressed in consumer surfaces; 20 ms is not a normative HMI limit | Validate glance and legibility in vehicle with ISO 15008 procedures |
| AP R24-11 features used by the CDC are real standard concepts | AUTOSAR AP R24-11 Release Overview, Diagnostics, UCM [R1]–[R3] | MACsec, IEEE 1722 translation, PHM, per-SoftwareCluster UDS/SOVD and UCM rollback match [R1]–[R3] | Confirm stack vendor conformance to R24-11 and DoIP amendment 2023 protocol version 4 |
| Secure update, RXSWIN readability and logging are type-approval obligations | UN R155 [2025/5] [R9], UN R156 01 series [R10] | HSM key storage, authenticated A/B staging, RXSWIN DID and gPTP-stamped security events map to CSMS/SUMS | Confirm rollback timing and security-event privacy handling with CSMS |
| Canonical ID replaced legacy alias | Master catalogue §6 and legacy `ecus/cockpit-domain-controller` package | `ECU-IF-CDC` is authoritative; `ECU-IVI-CDC` is recorded only as a historical alias to avoid duplicate identities | Reconcile legacy diagram labels and catalogue tags during integration |
| Power and thermal numbers are not published by OEMs | D5 web evidence §3 *(illustrative / assumption)* | 25–60 W active, < 0.5 W sleep, 105 degC junction and 2.8 V / 15 ms cold crank are engineering placeholders | Measure on selected SoC, panel set and thermal solution before series calibration |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (ara::com MACsec, IEEE 1722 signal-service translation, transport-fault handling, PHM, Deterministic TSN) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall, Specification of IdsM, Specification of Automotive API Gateway (VSS/VISS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
5. `[R5]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
6. `[R6]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
7. `[R7]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
8. `[R8]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
12. `[R12]` D5 web-evidenced reality cross-check (mixed-criticality hypervisor FFI, ASIL-B tell-tale / ASIL-A chime public platform examples, < 1 s cluster target and 1 560 ms measured first frame, GMSL2 3/6 Gbps, cold crank 2.8 V / 15 ms) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.
13. `[R13]` AD2426/AD2427/AD2428 A2B Transceiver Technical Reference (single-main daisy-chain, 50 Mbps, 48 kHz superframe 20.83 us, < 50 us transport, 16-bit SCF/SRF CRC) — https://www.analog.com/media/en/technical-documentation/user-guides/ad242x-trm.pdf — accessed 2026-12-26.
14. `[R14]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Legacy cockpit domain controller package](../../../ecus/cockpit-domain-controller/README.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).

