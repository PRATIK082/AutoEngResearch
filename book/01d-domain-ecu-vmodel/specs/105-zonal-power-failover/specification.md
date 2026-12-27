# Feature Specification: 105 — Zonal Power-Mode, LV/eFuse and Failover Engineering

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `105-zonal-power-failover`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only tooling not linked)  
**Baseline**: 153-ID canonical census in [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), vehicle-level failure-point register `VLP-001..028` and SPOF table in [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md), power-mode and energy orchestration in [02-power-modes-and-energy-orchestration.md](../../../01c-sdv-zonal-architecture/modules/02-power-modes-and-energy-orchestration.md), D6 derivation in [06-energy-charging-thermal.md](../../domains/06-energy-charging-thermal.md), D7 derivation in [07-zonal-gateways-and-hpc.md](../../domains/07-zonal-gateways-and-hpc.md), D8 derivation in [08-safety-cyber-ota-diagnostics.md](../../domains/08-safety-cyber-ota-diagnostics.md), D6 web evidence in [06-energy-charging-thermal.md](../../web-evidence/06-energy-charging-thermal.md), D7 web evidence in [07-zonal-gateways-and-hpc.md](../../web-evidence/07-zonal-gateways-and-hpc.md), and [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).  
**Companion artefacts**: [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)

---

## 1. Feature Goal and Design Invariant

**Goal.** Deliver deterministic vehicle power-mode arbitration, low-voltage (LV) 12 V and eFuse distribution, zone-loss failover, dual-domain gPTP hot standby, and authenticated freshness resynchronisation across the four-zone SDV electrical/electronic architecture. The feature closes the P0 common-cause findings of the vehicle-level failure-point audit (`VLP-003`, `VLP-004`, `VLP-005`, `VLP-006`, `VLP-008`, `VLP-009`, `VLP-012`, `VLP-025`, `VLP-026`, `VLP-027`; remediation P0-1, P0-2, P0-3 and P1-2) with explicit dependent-failure evidence rather than redundant-looking but correlated channels.

**Primary canonical scope (12 entries).** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-BD-BCM`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-NW-FW`.

**Supporting canonical entries referenced by the chain (all in the 153-ID census).** `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-PWR`, `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-SW`, `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-CH-ESC`, `ECU-PT-VCU`, `ECU-PT-HV-JB`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS`, `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-SY-OTA`, `ECU-SY-VHM`.

**Central invariant — defeat of common-cause failure (ISO 26262-9:2018 Cl. 5.4.9 / Table 1, Cl. 6 coexistence and Cl. 7 dependent failure analysis).** No `ASIL-B(D)` or `ASIL-A(D)` decomposed safety requirement may be credited unless its independent 12 V feed, chassis ground return, clock/reset source, eFuse channel and supervision path are proved free of a single dependent failure initiator. Specifically: (1) `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB` retain dual independent 12 V feeds and dual ground straps separate from the zonal eFuse banks; (2) `ECU-SY-SAFE` is cross-monitored by local zone/actuator windowed watchdogs so supervisor silence cannot blind zone-loss detection (P0-1 / `VLP-008`, `VLP-025`, `VLP-026`, `VLP-027`); (3) the primary and standby gPTP time-transmitters are allocated to distinct power/clock domains with interworking and skew rejection (P0-2 / `VLP-009`); (4) E2E/SecOC freshness resynchronisation after LV recovery is an authenticated handshake with bounded offline tolerance, never an unauthenticated counter acceptance (P0-3 / `VLP-012`). `ASIL-B(D)` notations denote decomposed **safety requirements** under ISO 26262-9:2018 Table 1 with the parent safety goal retaining its original ASIL pending OEM HARA and DFA *(assumption)*.

**Safety supply hold-up.** A **10 s safety supply hold-up** is specified as an *(assumption)* sized for the minimum-risk manoeuvre / safe-stop energy envelope pending OEM HARA, battery ageing and supercapacitor qualification. It is not a value mandated by LV 124, ISO 16750-2 or ISO 26262; it must be replaced by measured hold-up and load-profile evidence before series calibration freeze.

---

## 2. Scope, Variants and Non-Goals

| Dimension | In scope | Out of scope / boundary |
|---|---|---|
| Power modes | `OFF`, `ACCESSORY`, `BOOT_VEHICLE`, `ACTIVE`, `DEGRADED_ZONE`, `DEGRADED_TIME`, `MRM`, `SAFE_STOP`, `PARK`, `QUIESCENT`; wake-source attribution and four-ZCU heartbeat quorum | Full infotainment sleep-state policy of `HPC-COCKPIT` beyond its LV rail vote |
| LV / eFuse | 12 V rail supervision, `ECU-EN-IBS` state-of-charge and voltage vote, four-zone eFuse I2t/inrush/selective coordination, staged `SHED-1..4` load shedding, `PWR-LV-CRITICAL` retention | HV traction contactor control and pyro-fuse firing logic (owned by `ECU-PT-HV-JB` / `ECU-CH-SRS`, referenced only as independent-supply loads) |
| Zone failover | Zone heartbeat debounce with alive-age and wrong-image checks, interlocked peer rail transfer, ASIL-D loop never reassigned to a peer ZCU | Re-hosting of ASIL-D braking/steering control onto a peer ZCU (prohibited) |
| Timebase | Dual-domain gPTP hot standby (`ECU-NW-TSYNC` primary + `HPC-ADAS` secondary), interworking, skew rejection, StbM sync-status flag | GNSS receiver antenna design and cryptographic spoof detection algorithm design |
| Freshness | AUTOSAR E2E Profile 4/5 and SecOC MAC/freshness-value resynchronisation after LV recovery, counter wrap and zone-staged key rotation | HSM key custody and PKI backend (owned by `ECU-SY-HSM` / `ECU-SY-PKI`) |
| Variants | `VAR-CEV-001` (BEV, reduced heater feeds), `VAR-PSUV-001` (full comfort and ADS-grade dual-domain gPTP), `VAR-CVAN-001` (24 V-compatible channel option *(assumption)*) | Market-specific homologation beyond the cited 2026-12-26 standards baseline |

---

## 3. Use-Case Catalogue (`UC-ZPF-001..012`)

| Use Case | Title | Primary Actor | Canonical ECU IDs | Postcondition / Fail-Safe |
|---|---|---|---|---|
| `UC-ZPF-001` | Authenticated wake and wake-source attribution | Driver / timer / crash / PEPS | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-EN-PWR`, `HPC-CENTRAL`, `ECU-BD-BCM` | Unattributed CAN FD selective wake is ignored and EDR-latched; no partial rail energisation |
| `UC-ZPF-002` | Four-ZCU heartbeat quorum and power-mode exit from `BOOT_VEHICLE` | `ECU-EN-PWR` / `HPC-CENTRAL` | `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-SAFE`, `ECU-NW-TSYNC` | `ACTIVE` only when all four ZCU heartbeats are E2E-valid, alive-age fresh and gPTP sync valid |
| `UC-ZPF-003` | LV sag, crank dip and deterministic brown-out recovery | `ECU-EN-IBS` / `ECU-EN-DCDC` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS` | Deterministic brown-out reset, all-zone state re-sync and ajar veto before drive-enable; safety rail shed last |
| `UC-ZPF-004` | Staged load shedding under 12 V stress | `ECU-EN-PWR` | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-COCKPIT` | `SHED-1..4` execute in deterministic order; `PWR-LV-CRITICAL`, cluster tell-tales, eCall and PEPS wake retained |
| `UC-ZPF-005` | Local eFuse I2t discrimination and stuck-on switch supervision | `ECU-EN-EFUSE` | `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-SY-SAFE`, `ECU-SY-DEM` | Downstream branch clears before upstream `ECU-EN-DCDC` trip; welded FET triggers hard-wired safe enable and latch-off |
| `UC-ZPF-006` | Zone loss detection with alive-age and independent supervisory check | `ECU-SY-SAFE` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-CH-ESC`, `ECU-PT-VCU` | Frozen but E2E-valid heartbeat is rejected on alive-age; transition to `DEGRADED_ZONE` or `SAFE_STOP` |
| `UC-ZPF-007` | Interlocked peer comfort reassignment | Peer ZCU | `ZCU-RL`, `ZCU-RR`, `ZCU-FL`, `ZCU-FR`, `ECU-EN-EFUSE`, `ECU-BD-BCM`, `ECU-BD-DCM-RL` | Peer control asserted only after eFuse rail transfer confirmation; failed interlock leaves corner comfort off |
| `UC-ZPF-008` | Supervisor silence cross-monitor and actuator-side fail-safe | Local zone safety island | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-VCU` | Actuator-side windowed watchdog asserts fail-safe output on supervisor loss; independent ground and 12 V return proved by DFA |
| `UC-ZPF-009` | Dual-domain gPTP hot standby and grandmaster failover | `ECU-NW-TSYNC` / `HPC-ADAS` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW`, `ECU-NW-BGW`, `ZCU-FL/FR/RL/RR`, `ECU-AD-SF` | Time-transmitter selection with interworking and skew rejection; fusion rejects invalid-time frames and enters `DEGRADED_TIME` / `MRM` |
| `UC-ZPF-010` | E2E/SecOC freshness resynchronisation after LV recovery | `ECU-SY-HSM` / `ECU-SY-SEC` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ZCU-FL`, `ZCU-FR`, `ECU-CH-BBW`, `ECU-CH-EPS` | Monotonic authenticated resync handshake; reject-on-expiry to last safe state; no false counter acceptance on wrap |
| `UC-ZPF-011` | Diagnostic readout of rail, ground, supervisor and sync health | Workshop tester / SOVD client | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-EN-EFUSE` | DTC, freeze frame, eFuse trip energy, ground-drop trend, hold-up status and sync status readable under `0x29`/`0x27` gate |
| `UC-ZPF-012` | Variant-bound power calibration and DFA evidence gate | `HPC-CENTRAL` / SUMS | `HPC-CENTRAL`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE`, `ECU-SY-OTA` | Signed parameter manifest verified at boot; mismatched calibration falls back to conservative safe table and sets Dem event |

---

## 4. Hazard and Dependent-Failure Basis (`HAZ-ZPF-001..008`)

| Hazard ID | Hazard / Dependent-Failure Scenario | Source Basis | Target / Safety Classification | Mitigating Requirements |
|---|---|---|---|---|
| `HAZ-ZPF-001` | Common 12 V rail, shared ground bolt or correlated eFuse trip defeats redundant brake/steer/HV channels; ASIL decomposition overclaimed | ISO 26262-9:2018 Cl. 5.4.9 / Table 1, Cl. 7; `VLP-008`, `VLP-025`, P0-1 | ASIL-D parent *(illustrative)*; FTTI <= 20 ms *(illustrative)* | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-002` |
| `HAZ-ZPF-002` | 12 V collapse or `ECU-EN-DCDC` loss removes zone rails before the safety island is stable, or drains the safe-stop reserve | ISO 26262-9:2018 Cl. 7; ISO 16750-2; `VLP-026`, SPOF P0 | ASIL-D supporting *(assumption)*; 10 s hold-up *(assumption)* | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004` |
| `HAZ-ZPF-003` | False or unattributed wake energises partial eFuse rails while `HPC-CENTRAL` remains asleep; partial `ACTIVE` state and unexpected drive-away | `VLP-004`, `VLP-003`; `SYS1-SDV-001` | ASIL-D *(illustrative)*; FTTI <= 500 ms *(illustrative)* | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004` |
| `HAZ-ZPF-004` | Zone heartbeat frozen by bus-guardian stall passes E2E counter checks; zone loss masked, or peer reassignment collides with an energised original rail | `VLP-005`, `VLP-006`; ISO 26262-9 Cl. 7 | ASIL-D / ASIL-B(D) *(assumption)*; <= 60 ms debounce *(illustrative)* | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-IF-002`, `REQ-ZPF-SAFE-005` |
| `HAZ-ZPF-005` | `ECU-SY-SAFE` fault blinds heartbeat debounce and safe-state gate for all four zones | `VLP-027`; SPOF P0 | ASIL-D *(illustrative)*; <= 20 ms local reaction *(illustrative)* | `REQ-ZPF-SAFE-006`, `REQ-ZPF-PERF-004`, `REQ-ZPF-ENV-004` |
| `HAZ-ZPF-006` | Primary gPTP grandmaster loss, GNSS 1PPS spoof or BMCA mis-election drifts the StbM timebase; sensor fusion aligns frames to invalid time | IEEE 802.1AS-2025; IEEE 802.1ASdm-2024; ISO 21448:2022; `VLP-009`, P0-2 | ASIL-D fusion timebase *(illustrative)*; holdover <= 30 s *(illustrative)* | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003`, `REQ-ZPF-SEC-002` |
| `HAZ-ZPF-007` | E2E counter desync, counter wrap mishandling or SecOC freshness expiry after LV recovery causes stale command acceptance or prolonged rejection of valid commands | AUTOSAR CP/AP R26-11 SecOC / E2E; `VLP-012`, P0-3 | ASIL-D / CAL4 *(assumption)*; resync <= 500 ms *(illustrative)* | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004` |
| `HAZ-ZPF-008` | `ECU-NW-FW` freshness/routing-activation flood raises heartbeat jitter on `ECU-SY-SAFE` or suppresses power-mode supervision | `VLP-022`; UN R155 [2025/5] Annex 5; ISO/SAE 21434 | CAL3 / ASIL-D FFI *(assumption)*; <= 10 ms detection *(assumption)* | `REQ-ZPF-SEC-004`, `REQ-ZPF-PERF-003`, `REQ-ZPF-DIAG-004` |

---

## 5. Mandatory Requirement Catalogue (All 8 Types, `REQ-ZPF-*`)

### 5.1 Functional Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-FUN-001` | `ZCU-FL` and `ZCU-RR` shall attribute every wake event to an authenticated CAN FD selective wake, TC10 Ethernet wake, real-time clock, PEPS or crash line; unattributed or implausible wake shall be ignored, leave eFuse rails de-energised and latch a Dem/EDR event. | P1 | Functional / ASIL-B(D) *(assumption)* | `ATP-ZPF-FUN-001` |
| `REQ-ZPF-FUN-002` | `ECU-EN-PWR` on `HPC-CENTRAL` shall permit `BOOT_VEHICLE` -> `ACTIVE` only after a four-ZCU heartbeat quorum, `ECU-EN-EFUSE` rail-stable confirmation, `ECU-NW-TSYNC` valid timebase indication and `ECU-SY-SAFE` supervision enabled; any missing contributor shall hold `BOOT_VEHICLE`. | P1 | Functional / ASIL-D *(illustrative)* | `ATP-ZPF-FUN-002` |
| `REQ-ZPF-FUN-003` | On 12 V sag, crank dip or `ECU-EN-DCDC` derate, `ECU-EN-IBS` and `ECU-EN-EFUSE` shall execute deterministic brown-out reset and staged `SHED-1..4` order with `PWR-LV-CRITICAL` last, re-synchronising all-zone latch and comfort state before drive-enable is granted. | P1 | Functional / ASIL-B(D) *(assumption)* | `ATP-ZPF-FUN-003` |
| `REQ-ZPF-FUN-004` | `ECU-EN-EFUSE` on each zone shall execute configurable I2t wire-protection curves, capacitive inrush charging, open-load/short-to-ground/short-to-battery detection and stuck-on FET detection, with local hardware discrimination before upstream `ECU-EN-DCDC` protection operates. | P1 | Functional / ASIL-B *(illustrative)* | `ATP-ZPF-FUN-004` |
| `REQ-ZPF-FUN-005` | Zone-loss supervision shall combine E2E CRC/counter/DataID with alive-counter age and an independent local power/clock supervisor check; an E2E-valid but frozen frame shall be rejected as zone loss within the calibrated debounce *(illustrative: <= 60 ms)*. | P1 | Functional / ASIL-D *(illustrative)* | `ATP-ZPF-FUN-005` |
| `REQ-ZPF-FUN-006` | Peer comfort reassignment on `ZCU-RL`/`ZCU-RR`/`ZCU-FL`/`ZCU-FR` shall be interlocked with `ECU-EN-EFUSE` rail transfer confirmation; if the interlock fails, corner comfort loads shall remain off and no ASIL-D brake, steer, EPB or HV contactor loop shall be reassigned to a peer ZCU. | P1 | Functional / ASIL-D supporting *(assumption)* | `ATP-ZPF-FUN-006` |
| `REQ-ZPF-FUN-007` | `ECU-NW-TSYNC` and `HPC-ADAS` shall maintain dual-domain gPTP hot standby with time-transmitter selection, interworking, phase/frequency discontinuity indication and skew rejection; `HPC-ADAS` fusion shall reject frames carrying an invalid StbM sync status and request `DEGRADED_TIME` or `MRM`. | P1 | Functional / ASIL-D *(illustrative)* | `ATP-ZPF-FUN-007` |
| `REQ-ZPF-FUN-008` | After LV recovery, ZCU restart or bus-off recovery, `ECU-SY-HSM`, `ECU-SY-SEC` and affected actuators shall perform an authenticated E2E/SecOC freshness resynchronisation handshake with monotonic freshness values and bounded offline tolerance *(assumption: <= 3 freshness steps)*; expiry or wrap anomaly shall reject to last safe state. | P1 | Functional / ASIL-D + CAL4 *(assumption)* | `ATP-ZPF-FUN-008` |

### 5.2 Performance and Timing Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-PERF-001` | Power-mode arbitration task period shall be <= 20 ms and wake-source attribution plus `shed_level` distribution shall complete within *(illustrative: 50 ms)*; eFuse local hardware discrimination shall clear a downstream short within *(illustrative: < 20 ms)*, before upstream protection. | P1 | Performance / ASIL-B(D) *(assumption)* | `ATP-ZPF-PERF-001` |
| `REQ-ZPF-PERF-002` | gPTP hot-standby switchover shall complete within *(illustrative: <= 250 ms)* with holdover <= 30 s *(illustrative)* and StbM skew rejection before fusion time-invalid declaration; primary/secondary domains shall not share a single clock or 12 V eFuse channel. | P1 | Performance / ASIL-D *(illustrative)* | `ATP-ZPF-PERF-002` |
| `REQ-ZPF-PERF-003` | `ECU-NW-FW` shall detect and rate-limit freshness-flood and DoIP routing-activation storms within <= 10 ms *(assumption)* while preserving the deterministic safety-plane power and heartbeat queues; firewall DPI shall add <= 5 ms *(illustrative)* per routed frame. | P2 | Performance / SEC + ASIL-D FFI *(assumption)* | `ATP-ZPF-PERF-003` |
| `REQ-ZPF-PERF-004` | Actuator-side supervision on `ECU-SY-SAFE` silence shall assert fail-safe outputs within *(illustrative: 20 ms)* and the 10 s safety supply hold-up *(assumption)* shall sustain the defined safe-stop load profile without eFuse or DC/DC support. | P1 | Performance / ASIL-D *(illustrative / assumption)* | `ATP-ZPF-PERF-004` |

### 5.3 Safety Requirements (ISO 26262)

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-SAFE-001` | **Safety Goal:** no single dependent failure of the 12 V rail, chassis ground return, eFuse bank, clock/reset or supervisor shall defeat ASIL decomposition of braking, steering, EPB or HV isolation; FTTI <= 20 ms *(illustrative pending OEM HARA)*. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-ZPF-SAFE-001` |
| `REQ-ZPF-SAFE-002` | **Technical Safety Requirement:** `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB` shall have dual independent 12 V feeds and dual chassis ground straps, with return-path voltage-drop and current monitoring and a DFA proving independence from zonal eFuse banks. | P1 | Safety / ASIL-D / ASIL-B(D) decomposed *(assumption)* | `ATP-ZPF-SAFE-002` |
| `REQ-ZPF-SAFE-003` | **TSR:** prioritised load shedding shall retain the safety-island rail and hard-wired crash/HV path last; a confirmed brown-out reset shall be required before `ACTIVE` resumes after LV recovery. | P1 | Safety / ASIL-D supporting *(assumption)* | `ATP-ZPF-SAFE-003` |
| `REQ-ZPF-SAFE-004` | **SSR:** `BOOT_VEHICLE` shall not be exited on partial rail energisation; wake-source plausibility and all-four-ZCU heartbeat quorum shall be enforced with EDR latch on unattributed wake. | P1 | Safety / ASIL-B(D) *(assumption)* | `ATP-ZPF-SAFE-004` |
| `REQ-ZPF-SAFE-005` | **SSR:** zone-loss debounce shall detect both missing and frozen heartbeats and interlock any peer comfort reassignment with eFuse rail state; ASIL-D loops shall never be routed through a peer ZCU or `HPC-CENTRAL`. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-ZPF-SAFE-005` |
| `REQ-ZPF-SAFE-006` | **Freedom from Interference:** `ECU-SY-SAFE` shall be cross-monitored by independent windowed watchdogs in each zone safety island and in `ECU-CH-ESC`/`ECU-PT-VCU`; on supervisor silence, local fail-safe outputs shall be asserted without waiting for a supervisor verdict. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-ZPF-SAFE-006` |

### 5.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement Statement | Priority | Type / CAL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-SEC-001` | All wake, shed, rail-transfer and freshness-resync commands shall be protected by AUTOSAR E2E CRC/counter/DataID and SecOC MAC/freshness values *(Profile 1 `24Bit-CMAC-8Bit-FV` assumption; R26-11 AEAD/nonce interface where selected)*; unauthenticated resync shall be impossible. | P1 | Security / CAL4 *(assumption)* | `ATP-ZPF-SEC-001` |
| `REQ-ZPF-SEC-002` | Primary and standby gPTP Announce/Sync paths and GNSS 1PPS input shall be integrity-checked with time-integrity skew rejection; a spoofed or discontinuous timebase shall set a QSEv and invalidate fusion time rather than silently stepping StbM. | P1 | Security / CAL3 *(assumption)* | `ATP-ZPF-SEC-002` |
| `REQ-ZPF-SEC-003` | Freshness-value resynchronisation after LV recovery shall be gated by `ECU-SY-HSM` monotonic counters and a zone-staged key-rotation record, with bounded offline tolerance and replay rejection across counter wrap. | P1 | Security / CAL4 *(assumption)* | `ATP-ZPF-SEC-003` |
| `REQ-ZPF-SEC-004` | `ECU-NW-FW` shall enforce deny-by-default VLAN/service allowlists, token-bucket rate limits *(illustrative)* and MACsec/SecOC verification for power-mode traffic; IDS/SEv flood shall never starve safety-plane power or heartbeat queues. | P2 | Security / CAL3 *(assumption)* | `ATP-ZPF-SEC-004` |

### 5.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400-2:2025 / SOVD)

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-DIAG-001` | `ECU-SY-DCM` shall expose power mode, per-zone eFuse channel state/trip energy/current snapshot, 12 V voltage and ground-return drop, safety-supply hold-up health, supervisor status and gPTP sync status via UDS `0x22` DID and SOVD data/faults operations. | P1 | Diagnostics / ASIL-B *(illustrative)* | `ATP-ZPF-DIAG-001` |
| `REQ-ZPF-DIAG-002` | Dependent-failure indicators (eFuse trip, ground drift, supervisor silence, hold-over expiry, freshness resync) shall set distinct DTC and freeze-frame entries in `ECU-SY-DEM` and tamper-evident EDR evidence in `ECU-SY-EDR`, with UDS `0x19` readout and root-cause suppression of cascade U-DTCs. | P1 | Diagnostics / ASIL-D supporting *(assumption)* | `ATP-ZPF-DIAG-002` |
| `REQ-ZPF-DIAG-003` | Privileged power-mode overrides, eFuse channel actuation and calibration writes via DoIP/UDS shall require `0x29` Authentication (APCE) with a calibrated `0x27` HMAC-SHA256 fallback *(assumption)*, standstill gate and bounded session restoration (`0x85 01` / `0x28 01`); `0x85` shall never mask safety heartbeats. | P1 | Diagnostics / SEC + ASIL-B *(assumption)* | `ATP-ZPF-DIAG-003` |
| `REQ-ZPF-DIAG-004` | DoIP routing activation (`0x0005` / `0xE0` secured), UDS `0x31` RoutineControl for eFuse self-test and SOVD proximity/auth gates shall be variant-documented; TLS and DoIP firewall are optional in ISO 13400-2:2025 and shall not be assumed active by default. | P2 | Diagnostics / QM + SEC | `ATP-ZPF-DIAG-004` |

### 5.6 Configuration and Variant Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-CFG-001` | A signed variant-bound parameter manifest shall bind `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` to eFuse channel maps, I2t curves, `SHED-1..4` order, crank-dip thresholds, heartbeat debounce, gPTP domain allocation and freshness tolerance; mismatch shall select the conservative safe table. | P1 | Configuration / ASIL-B(D) *(assumption)* | `ATP-ZPF-CFG-001` |
| `REQ-ZPF-CFG-002` | `VAR-PSUV-001` shall carry the full ADS-grade dual-domain hot-standby gPTP configuration; `VAR-CEV-001` uses reduced heater feeds; `VAR-CVAN-001` may use 24 V-compatible eFuse channel variants *(assumption)* while retaining independent safety-island 12 V feed and ground separation. | P2 | Configuration / QM + ASIL-D supporting | `ATP-ZPF-CFG-002` |
| `REQ-ZPF-CFG-003` | All numeric power-mode, voltage, timing, hold-up and debounce values not quoted from a primary standard shall be frozen only after OEM HARA, LV 124 / ISO 16750-2 bench measurement and DFA sign-off, with *(illustrative)* or *(assumption)* tags retained until closure. | P1 | Configuration / QM | `ATP-ZPF-CFG-003` |
| `REQ-ZPF-CFG-004` | `ECU-EN-EFUSE` and `ECU-NW-TSYNC` calibration sets shall be verified against the vehicle configuration record at boot and before any `ECU-SY-OTA` campaign activation (`VLP-028` calibration drift). | P2 | Configuration / ASIL-B(D) *(assumption)* | `ATP-ZPF-CFG-004` |

### 5.7 Interface Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-IF-001` | `ECU-EN-PWR` shall publish `PowerMode`, `shed_level` and wake-attribution signals over CAN FD and SOME/IP+S2S translation via `ECU-NW-CGW`; `ECU-EN-EFUSE` shall report per-channel current, voltage, temperature and trip flags on the same deterministic cycle *(illustrative: 20 ms)*. | P1 | Interface / ASIL-B(D) *(assumption)* | `ATP-ZPF-IF-001` |
| `REQ-ZPF-IF-002` | Zone heartbeats and power-mode votes shall carry AUTOSAR E2E CRC, alive counter, DataID and an alive-counter age check *(illustrative: <= 60 ms debounce, 100 ms timeout)*; a failed E2E or age check shall set a Dem event and drive the defined safe state. | P1 | Interface / ASIL-D *(illustrative)* | `ATP-ZPF-IF-002` |
| `REQ-ZPF-IF-003` | `ECU-NW-TSYNC` and the secondary time transmitter on `HPC-ADAS` shall publish gPTP Sync/Follow_Up/Announce, drift/discontinuity TLV and StbM sync-status flags to `HPC-ADAS`, `ECU-NW-SW`, `ZCU-FL/FR/RL/RR` and `ECU-NW-BGW` over dual domains with interworking. | P1 | Interface / ASIL-D *(illustrative)* | `ATP-ZPF-IF-003` |
| `REQ-ZPF-IF-004` | Freshness resynchronisation and safety command frames over CAN FD shall use explicit byte order and SecOC/E2E profile mapping, with dual independent counters (application E2E and SecOC freshness value) and no unauthenticated counter reset path. | P1 | Interface / ASIL-D + SEC | `ATP-ZPF-IF-004` |

### 5.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-ZPF-ENV-001` | Power distribution hardware shall survive ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, cold-crank dips and load-dump pulses, plus LV 124 Part I E-01..E-23 electrical tests *(notably E-05, E-11, E-17, E-19, E-22)* with explicit OEM profile selection *(assumption)*. | P1 | Environmental / Power / ASIL-D supporting | `ATP-ZPF-ENV-001` |
| `REQ-ZPF-ENV-002` | Dual independent 12 V feeds and dual chassis ground straps for `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB` shall withstand ground-open, high-resistance-strap and LV-sag injection without losing safety-island operation or defeating DFA independence. | P1 | Environmental / EMC / ASIL-D *(illustrative)* | `ATP-ZPF-ENV-002` |
| `REQ-ZPF-ENV-003` | UN R10 EMC conducted/radiated immunity and CISPR 25 / ISO 11452 qualification plus ISO 16750-4 thermal cycling shall not cause unintended wake, shed, eFuse trip, supervisor reset or gPTP step on any zone or HPC. | P2 | Environmental / EMC / ASIL-B(D) *(assumption)* | `ATP-ZPF-ENV-003` |
| `REQ-ZPF-ENV-004` | `ECU-SY-SAFE` supervised safety rail shall provide a **10 s safety supply hold-up** *(assumption)* via capacitor-backed or independent reserve feed so that safe-stop, drive-inhibit, crash-to-HV isolation and EDR latching survive 12 V collapse and eFuse trip; parked quiescent current shall follow the calibrated µA-class LV 124 E-19 target *(assumption)*. | P1 | Environmental / Power / ASIL-D supporting *(assumption)* | `ATP-ZPF-ENV-004` |

---

## 6. Acceptance Criteria (`ATP-ZPF-*`, paired 1:1 with `REQ-ZPF-*`)

| Acceptance ID | Measurable Pass Condition | Traces To | Method |
|---|---|---|---|
| `ATP-ZPF-FUN-001` | Unattributed CAN FD/TC10 wake produces zero eFuse activation and an EDR event; authenticated PEPS/crash/timer wake attributed to the correct source | `REQ-ZPF-FUN-001` | Power-mode bench + HIL wake matrix |
| `ATP-ZPF-FUN-002` | Removal of any single ZCU heartbeat, rail-stable flag, gPTP validity or `ECU-SY-SAFE` enable holds `BOOT_VEHICLE`; all four present transitions to `ACTIVE` | `REQ-ZPF-FUN-002` | Multi-ECU HIL quorum injection |
| `ATP-ZPF-FUN-003` | Crank dip and 12 V sag produce deterministic brown-out reset, `SHED-1..4` in order, `PWR-LV-CRITICAL` last, and latch/comfort state resync before drive-enable | `REQ-ZPF-FUN-003` | Voltage-profile bench + HIL |
| `ATP-ZPF-FUN-004` | Single-branch short clears on its eFuse channel within *(illustrative: < 20 ms)* without upstream trip; capacitive inrush and welded FET are detected and latched | `REQ-ZPF-FUN-004` | eFuse bench + harness fault injection |
| `ATP-ZPF-FUN-005` | Frozen but E2E-valid heartbeat is rejected within *(illustrative: <= 60 ms)* by alive-age and local supervisor checks; `DEGRADED_ZONE` entered | `REQ-ZPF-FUN-005` | Bus-guardian stall HIL |
| `ATP-ZPF-FUN-006` | Peer reassignment is blocked until eFuse rail-transfer confirmation; failed interlock leaves corner comfort off and zero ASIL-D loops on peer ZCU | `REQ-ZPF-FUN-006` | Interlock fault-injection HIL |
| `ATP-ZPF-FUN-007` | Primary GM loss switches to standby domain within *(illustrative: <= 250 ms)* with skew rejection; invalid StbM frames are rejected by `HPC-ADAS` fusion | `REQ-ZPF-FUN-007` | Grandmaster-loss + GNSS-spoof HIL |
| `ATP-ZPF-FUN-008` | Authenticated freshness resync completes after LV recovery and counter wrap; stale, unauthenticated or wrapped-bad PDUs are rejected to last safe state | `REQ-ZPF-FUN-008` | SecOC/E2E desync fault injection |
| `ATP-ZPF-PERF-001` | Power-mode arbitration period <= 20 ms, attribution/shed distribution <= *(illustrative: 50 ms)*, local discrimination < *(illustrative: 20 ms)* under worst-case bus load | `REQ-ZPF-PERF-001` | WCET + bus-load bench |
| `ATP-ZPF-PERF-002` | Hot-standby switchover <= *(illustrative: 250 ms)*, holdover <= *(illustrative: 30 s)*, primary/secondary supply and clock domains provably distinct | `REQ-ZPF-PERF-002` | Timebase bench + DFA audit |
| `ATP-ZPF-PERF-003` | Freshness/routing-activation flood detected and limited within *(assumption: <= 10 ms)*; safety-plane power and heartbeat queues show zero added jitter | `REQ-ZPF-PERF-003` | Flood pentest + FFI timing bench |
| `ATP-ZPF-PERF-004` | On `ECU-SY-SAFE` silence, actuator fail-safe asserted within *(illustrative: 20 ms)*; 10 s hold-up *(assumption)* sustains defined safe-stop load without DC/DC or eFuse support | `REQ-ZPF-PERF-004` | Watchdog-loss injection + discharge bench |
| `ATP-ZPF-SAFE-001` | ISO 26262-9 Cl. 7 DFA and FMEDA prove no shared 12 V, ground, eFuse, clock or reset initiator defeats decomposition; HIL ground-open and LV-sag injection pass | `REQ-ZPF-SAFE-001` | DFA report + HIL fault injection |
| `ATP-ZPF-SAFE-002` | Dual feeds and dual ground straps measured on `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB`, with return-drop monitoring and physical separation evidence | `REQ-ZPF-SAFE-002` | Harness inspection + ground-open bench |
| `ATP-ZPF-SAFE-003` | Safety-island rail and crash/HV path are last shed; confirmed brown-out reset mandatory before `ACTIVE` after LV recovery | `REQ-ZPF-SAFE-003` | Load-shed sequence HIL |
| `ATP-ZPF-SAFE-004` | Partial rail energisation or unattributed wake never exits `BOOT_VEHICLE`; EDR latches source and rail state | `REQ-ZPF-SAFE-004` | Wake-attribution negative tests |
| `ATP-ZPF-SAFE-005` | Frozen heartbeat and peer rail collision both drive safe state; zero ASIL-D command path through peer ZCU or `HPC-CENTRAL` | `REQ-ZPF-SAFE-005` | HIL + architecture path audit |
| `ATP-ZPF-SAFE-006` | Supervisor silence triggers local windowed watchdog and fail-safe outputs in each zone and actuator ECU without supervisor verdict | `REQ-ZPF-SAFE-006` | Supervisor-loss injection HIL |
| `ATP-ZPF-SEC-001` | Tampered wake, shed, rail-transfer or resync PDU rejected by E2E/SecOC; no unauthenticated freshness reset accepted | `REQ-ZPF-SEC-001` | Negative security tests |
| `ATP-ZPF-SEC-002` | Spoofed GNSS 1PPS or discontinuous gPTP Announce/skew is rejected, QSEv raised and fusion time invalidated | `REQ-ZPF-SEC-002` | Spoof injection + QSEv audit |
| `ATP-ZPF-SEC-003` | Monotonic HSM counter blocks freshness replay across LV recovery and wrap; zone-staged key rotation converges without unsafe reject | `REQ-ZPF-SEC-003` | Replay + key-rotation test |
| `ATP-ZPF-SEC-004` | Deny-by-default rules, token bucket and MACsec/SecOC verified; IDS flood does not delay power-mode or heartbeat queues | `REQ-ZPF-SEC-004` | Firewall/IDS conformance + soak |
| `ATP-ZPF-DIAG-001` | UDS `0x22` DID and SOVD readout return power mode, eFuse state/trip energy, 12 V, ground drop, hold-up health, supervisor and sync status | `REQ-ZPF-DIAG-001` | Tester readout + SOVD conformance |
| `ATP-ZPF-DIAG-002` | Distinct DTC/freeze-frame/EDR records for eFuse trip, ground drift, supervisor silence, holdover and resync; cascade U-DTCs suppressed | `REQ-ZPF-DIAG-002` | Fault injection + Dem/EDR audit |
| `ATP-ZPF-DIAG-003` | `0x29` APCE and calibrated `0x27` fallback gate privileged overrides; `0x85`/`0x28` restored on timeout; safety heartbeats never suppressed | `REQ-ZPF-DIAG-003` | Diagnostic security + session-abort test |
| `ATP-ZPF-DIAG-004` | DoIP routing activation, `0x31` eFuse self-test and SOVD auth behave per variant; configured TLS/firewall gate documented | `REQ-ZPF-DIAG-004` | DoIP/SOVD conformance test |
| `ATP-ZPF-CFG-001` | Signed variant manifest validated at boot; mismatch selects conservative safe table and sets Dem event | `REQ-ZPF-CFG-001` | Manifest tamper test |
| `ATP-ZPF-CFG-002` | Variant matrix enforces ADS-grade dual-domain gPTP on `VAR-PSUV-001`, reduced feeds on `VAR-CEV-001` and 24 V option on `VAR-CVAN-001` with safety-rail separation preserved | `REQ-ZPF-CFG-002` | Variant matrix review + HIL |
| `ATP-ZPF-CFG-003` | Every unsourced number carries *(illustrative)* or *(assumption)* and has a named calibration owner and measurement method | `REQ-ZPF-CFG-003` | Calibration ledger audit |
| `ATP-ZPF-CFG-004` | Boot and pre-OTA checks reject mismatched `ECU-EN-EFUSE` / `ECU-NW-TSYNC` calibration sets (`VLP-028`) | `REQ-ZPF-CFG-004` | Calibration-drift negative test |
| `ATP-ZPF-IF-001` | `PowerMode`, `shed_level`, wake attribution and per-channel eFuse telemetry exchanged on the defined 20 ms cycle with explicit units and byte order | `REQ-ZPF-IF-001` | Bus trace + S2S integration test |
| `ATP-ZPF-IF-002` | E2E CRC, counter, DataID or alive-age violation sets Dem event and drives defined safe state within *(illustrative: <= 60 ms)* | `REQ-ZPF-IF-002` | E2E fault injection |
| `ATP-ZPF-IF-003` | Dual-domain gPTP/Sync/Follow_Up/Announce, drift TLV and StbM sync flag interoperate across `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW` and four ZCUs | `REQ-ZPF-IF-003` | Timebase conformance + bus trace |
| `ATP-ZPF-IF-004` | Dual independent E2E and SecOC counters with explicit byte order survive LV recovery, bus-off and counter wrap without false accept | `REQ-ZPF-IF-004` | Protocol fault injection |
| `ATP-ZPF-ENV-001` | ISO 16750-2 code A 6–16 V, 18 V/60 min, load dump and cold crank plus LV 124 E-01..E-23 pass with no unintended wake, shed or trip | `REQ-ZPF-ENV-001` | Environmental bench + LV 124 lab report |
| `ATP-ZPF-ENV-002` | Ground-open, high-resistance-strap and LV-sag injection on dual-fed ECUs preserve safety-island supply and DFA independence evidence | `REQ-ZPF-ENV-002` | Ground-fault bench + DFA audit |
| `ATP-ZPF-ENV-003` | UN R10 EMC, CISPR 25 / ISO 11452 and ISO 16750-4 thermal cycling produce no unintended power-mode, eFuse or timebase behaviour | `REQ-ZPF-ENV-003` | EMC chamber + thermal chamber |
| `ATP-ZPF-ENV-004` | *(Assumption: 10 s)* safety supply hold-up measured at end-of-life battery and worst-case safe-stop load; LV 124 E-19 parked current meets calibrated budget | `REQ-ZPF-ENV-004` | Discharge bench + E-19 soak |

---

## 7. Status Gates and `Implements` Directives (spec-kit-v-model v0.7.2)

**Status**: Approved

| V-Model Artifact | Work Product IDs | Gate Status | Directive |
|---|---|---|---|
| Requirements (`SWE.1`) | `REQ-ZPF-*` (38), `HAZ-ZPF-001..008` | **Status**: Approved | `**Implements**: SYS-ZPF-001..010, REQ-ZPF-*` |
| Acceptance (`ATP`) | `ATP-ZPF-*` (38) | **Status**: Approved | `**Implements**: REQ-ZPF-*` |
| System design (`SYS.1`/`SYS.2`) | `SYS-ZPF-001..010` | **Status**: Approved | `**Implements**: REQ-ZPF-FUN-*, REQ-ZPF-SAFE-*, REQ-ZPF-ENV-*` |
| Hazard / DFA analysis | `HAZ-ZPF-001..008` | **Status**: Approved | `**Implements**: REQ-ZPF-SAFE-001..006, REQ-ZPF-ENV-001..004` |
| Architecture design (`HWE`/`SWE.2`) | `ARCH-ZPF-001..010` | **Status**: Approved | `**Implements**: SYS-ZPF-*, REQ-ZPF-IF-*, REQ-ZPF-CFG-*` |
| System test (`STP`) | `STP-ZPF-001..008` | **Status**: Approved | `**Implements**: ATP-ZPF-*, SYS-ZPF-*` |
| Module design (`SWE.3`/`SWE.4`) | `MOD-ZPF-001..010` | **Status**: Approved | `**Implements**: ARCH-ZPF-*, REQ-ZPF-*` |
| Integration test (`ITP`) | `ITP-ZPF-001..008` | **Status**: Approved | `**Implements**: ATP-ZPF-*, ARCH-ZPF-*` |
| Unit test (`UTP`) | `UTP-ZPF-001..008` | **Status**: Approved | `**Implements**: ATP-ZPF-*, MOD-ZPF-*` |
| Traceability | [traceability-matrix.md](traceability-matrix.md) | **Status**: Approved | `**Implements**: REQ-ZPF-*, ATP-ZPF-*, STP-ZPF-*, ITP-ZPF-*, UTP-ZPF-* -> SYS/HWE/SWC -> canonical ECU ID -> standard` |

Implementation tasks in [tasks.md](tasks.md) carry explicit `**Implements**:` directives citing parent `MOD-ZPF-*`, `ARCH-ZPF-*`, `SYS-ZPF-*` and `REQ-ZPF-*` IDs; no task may assert a directive without a corresponding upstream requirement in [traceability-matrix.md](traceability-matrix.md).

---

## 8. Operating-Mode State Machine and Working Concept Summary

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> ACCESSORY: "Authenticated PEPS wake and LV stable"
  ACCESSORY --> BOOT_VEHICLE: "IG_ON and wake source attributed"
  BOOT_VEHICLE --> ACTIVE: "Four ZCU heartbeats rails stable and timebase valid"
  BOOT_VEHICLE --> OFF: "Unattributed wake or LV collapse"
  ACTIVE --> DEGRADED_ZONE: "Zone loss or eFuse trip"
  ACTIVE --> DEGRADED_TIME: "Grandmaster loss or skew reject"
  ACTIVE --> MRM: "HPC-ADAS fault or SOTIF trigger"
  DEGRADED_ZONE --> SAFE_STOP: "Brake steer or HV path unavailable"
  DEGRADED_TIME --> MRM: "Fusion timebase invalid"
  DEGRADED_ZONE --> ACTIVE: "Fault-free resync and interlock release"
  DEGRADED_TIME --> ACTIVE: "Standby timebase valid and skew cleared"
  MRM --> SAFE_STOP: "Minimal risk manoeuvre complete"
  SAFE_STOP --> PARK: "Hazard cleared and supervisor cross-check pass"
  PARK --> QUIESCENT: "Quiescent timer and shed complete"
  QUIESCENT --> OFF: "LV low or sleep current budget enforced"
  PARK --> ACTIVE: "Driver restart with all-zone resync"
```

1. **Wake attribution & rail enable** — `ZCU-FL`/`ZCU-RR` and `ECU-EN-EFUSE` attribute wake and energise eFuse banks only for plausible sources (`UC-ZPF-001`).
2. **Quorum boot** — `ECU-EN-PWR` requires four healthy ZCU heartbeats, rail stability, gPTP validity and `ECU-SY-SAFE` supervision before `ACTIVE` (`UC-ZPF-002`).
3. **LV & crank supervision** — `ECU-EN-IBS`, `ECU-EN-DCDC` and `ECU-EN-EFUSE` shed `SHED-1..4`, retain `PWR-LV-CRITICAL`, and force brown-out reset plus state resync (`UC-ZPF-003`, `UC-ZPF-004`).
4. **Local eFuse protection** — I2t discrimination, inrush control and stuck-on detection stay local to the zone with hard-wired safe enable (`UC-ZPF-005`).
5. **Zone-loss & supervisor cross-monitor** — alive-age plus local power/clock check defeats frozen heartbeats; actuator-side watchdogs act on `ECU-SY-SAFE` silence (`UC-ZPF-006`, `UC-ZPF-008`).
6. **Interlocked failover** — peer comfort reassignment requires eFuse transfer confirmation; ASIL-D loops are never reassigned (`UC-ZPF-007`).
7. **Dual-domain timebase & freshness resync** — primary/standby gPTP with skew rejection and authenticated E2E/SecOC resync after LV recovery (`UC-ZPF-009`, `UC-ZPF-010`).
8. **Diagnostics & calibration** — dependent-failure indicators are readable under `0x29`/`0x27` gates and bound to a signed variant manifest (`UC-ZPF-011`, `UC-ZPF-012`).

---

## Reality Cross-Check

| Claim / design choice | Primary-source reality | Verdict / calibration action |
|---|---|---|
| ISO 26262-9:2018 Cl. 5.4.9 Table 1 ASIL decomposition and Cl. 7 DFA | Table 1 permits decomposition of safety **requirements**; Cl. 7 requires dependent failure initiators and coupling checks; Cl. 6 governs coexistence. Supply rail, ground return, eFuse, clock, reset and supervisor are all DFA initiators. | Supported; `REQ-ZPF-SAFE-001..006` and `ARCH-ZPF-001..004` mandate dual feeds/returns and cross-monitoring. Parent ASIL and FTTI *(illustrative)* pending OEM HARA/DFA sign-off. |
| LV 124 versus ISO 16750-2 scope | LV 124 Part I E-01..E-23 covers 12 V electrical tests (E-05 load dump, E-11 start pulses, E-17 short circuit, E-19 closed-circuit/quiescent current, E-22 overcurrents); Part II covers mechanical/climatic/chemical. **LV 124 is not an EMC standard**; ISO 16750-2:2023 code A is 6–16 V DC with 18 V / 60 min overvoltage. EMC is UN R10 / CISPR 25 / ISO 11452. | Supported; `REQ-ZPF-ENV-001..003` separate electrical, EMC and environmental qualification. OEM-specific LV 124 severity profile and µA-class parked-current allocation remain open calibration *(assumption)*. |
| 10 s safety supply hold-up | Not specified in ISO 26262, LV 124 or ISO 16750-2; derived from the vehicle safe-stop / minimum-risk manoeuvre energy envelope. | Explicitly marked *(assumption)* in `REQ-ZPF-ENV-004` and `REQ-ZPF-PERF-004`; must be replaced by measured discharge and battery-ageing evidence. |
| Dual-domain gPTP hot standby | IEEE 802.1ASdm-2024 introduced hot standby with interworking and drift TLV; consolidated into IEEE 802.1AS-2025 (published 2025-12-17), which specifies time-transmitter selection and phase/frequency discontinuity indication. IEEE 802.1DG-2025 is the published automotive TSN profile; `P802.1DGei` remains in development. | Supported; `REQ-ZPF-FUN-007`, `REQ-ZPF-IF-003` anchor to 802.1AS-2025 and 802.1ASdm-2024, not to an unapproved profile. `VAR-PSUV-001` ADS-grade scope is an OEM allocation *(assumption)*; switchover/holdover numbers *(illustrative)*. |
| CAN FD / CAN XL framing | ISO 11898-1:2024 defines CAN CC, CAN FD and CAN XL (up to 2048 byte data field, 20 Mbit/s). Public CAN XL tool/IP maturity is still evaluation-stage. | Volume rim buses remain CAN FD; CAN XL is not credited for ASIL-D failover supervision. |
| AUTOSAR R26-11 E2E / SecOC | R26-11 (published 2026-12-01) provides E2E Profile 4/5 protection and optional SecOC AEAD with nonce-management interfaces; freshness resync policy is vehicle-level, not a standard-mandated handshake. | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001..003` specify the authenticated resync policy; profile selection, offline tolerance and key-rotation cadence are *(assumptions)*. |
| Diagnostics `0x29` vs `0x27` and DoIP TLS | ISO 14229-1:2026 retains `0x29` Authentication alongside `0x27` SecurityAccess; ISO 13400-2:2025 classifies TLS (TCP 3496) and the DoIP entity firewall as **optional**. | `REQ-ZPF-DIAG-003..004` require documented variant gates rather than assuming TLS active. |
| SOTIF interaction | ISO 21448:2022 covers triggering conditions and functional insufficiencies; invalid StbM time feeding `HPC-ADAS` fusion is a SOTIF-relevant degradation path. | `HAZ-ZPF-006` and `REQ-ZPF-FUN-007` couple sync-status flags to `DEGRADED_TIME`/`MRM`; OEM scenario catalogue remains open. |
| Provenance and calibration | Relative links use the actual resolved depth from `specs/105-zonal-power-failover/`: `../../../../docs/` for repository docs, `../../../01c-sdv-zonal-architecture/` for the 01c baseline, and `../../ecus/`, `../../audits/`, `../../domains/`, `../../web-evidence/` within 01d. | All links resolve under `node scripts/check_repo.mjs`; all unsourced numbers remain *(illustrative)* or *(assumption)*. |

---

## References

1. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Cl. 5.4.9 / Table 1, Cl. 6, Cl. 7 DFA)](https://www.iso.org/standard/68391.html), accessed 2026-12-26.
2. [ISO 21448:2022 — Safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
3. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html) and [UN Regulation No. 155 [2025/5] Annex 5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
4. [LV 124:2013 Part I public copy (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [testxchange LV 124 electrical test overview](https://www.testxchange.com/magazine/lab-tests-lv-124), [Dewesoft LV 124 E-series catalogue](https://dewesoft.com/blog/electrical-testing-of-automotive-components), accessed 2026-12-26.
5. [ISO 16750-2:2023 — Road vehicles, environmental conditions and electrical loads, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) and [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), accessed 2026-12-26.
6. [IEEE Std 802.1AS-2025 — Timing and Synchronization for Time-Sensitive Applications](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1AS-2025 amendments](https://ieeexplore.ieee.org/document/11302966/amendments), [IEEE 802.1ASdm-2024 Hot Standby](https://ieeexplore.ieee.org/document/10707145), [802.1ASdm project page](https://1.ieee802.org/tsn/802-1asdm), accessed 2026-12-26.
7. [IEEE Std 802.1DG-2025 — TSN Profile for Automotive In-Vehicle Ethernet Communications](https://standards.ieee.org/ieee/802.1DG/7480/), accessed 2026-12-26.
8. [ISO 11898-1:2024 — CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html), accessed 2026-12-26.
9. [AUTOSAR R26-11 release overview (published 2026-12-01)](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR FO PRS SecOC Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf), [AUTOSAR FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-26.
10. [ISO 14229-1:2026 (UDS `0x27` + `0x29`)](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025 (DoIP, optional TLS/firewall)](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
11. [UN R10 07 series EU approval (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26.
12. [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md), [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md), [zcu-fl.md](../../ecus/zcu-fl.md), [zcu-fr.md](../../ecus/zcu-fr.md), [zcu-rl.md](../../ecus/zcu-rl.md), [zcu-rr.md](../../ecus/zcu-rr.md), accessed 2026-12-26 (repository engineering baseline).
