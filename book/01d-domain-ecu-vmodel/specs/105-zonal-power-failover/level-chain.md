# Level Chain: 105 — Zonal Power-Mode, LV/eFuse and Failover Engineering

**Status**: Approved  
**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `105-zonal-power-failover`  
**Created**: 2026-12-26  
**Level chain**: DOM -> SYS.1 -> SYS.2 -> HWE.1/HWE.2/HWE.3 -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors**: `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-BD-BCM`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-NW-FW`  
**Supporting canonical anchors**: `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-PWR`, `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-SW`, `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-CH-ESC`, `ECU-PT-VCU`, `ECU-PT-HV-JB`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS`, `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-SY-OTA`, `ECU-SY-VHM`  
**Companion artefacts**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md)  
**Normative basis**: Automotive SPICE 4.1, ISO 26262-9:2018 (Cl. 5.4.9 / Table 1, Cl. 6, Cl. 7 DFA), ISO 21448:2022, ISO/SAE 21434:2021, UN R155 [2025/5], LV 124, ISO 16750-2, IEEE 802.1AS-2025 / 802.1ASdm-2024, IEEE 802.1DG-2025, ISO 11898-1:2024, AUTOSAR CP/AP R26-11, MISRA C / CERT C.  
**Implements**: `DOM-ZPF-001..004`, `SYS1-ZPF-001..005`, `SYS2-ZPF-001..004`, `HWE-ZPF-001..005`, `SWE1-ZPF-001..002`, `SWE2-ZPF-001`, `SWE3-ZPF-001..003`, `SWE4-ZPF-001`, `REQ-ZPF-*` -> `ATP-ZPF-*` -> `STP/ITP/UTP-ZPF-*`

---

## Scope and assumptions

This level chain decomposes zonal power-mode, LV/eFuse and failover engineering from domain intent to guarded C code: wake-source attribution and four-ZCU quorum, staged 12 V load shedding and deterministic brown-out recovery, local eFuse I2t discrimination and interlocked peer comfort transfer, alive-age and independent supervisor cross-monitoring, dual-domain gPTP hot standby with skew rejection, and authenticated E2E/SecOC freshness resynchronisation after LV recovery. It addresses the P0 common-cause findings of `VLP-001..028` (notably `VLP-003`, `VLP-004`, `VLP-005`, `VLP-006`, `VLP-008`, `VLP-009`, `VLP-012`, `VLP-025`, `VLP-026`, `VLP-027`). All ASIL, CAL, FTTI, timing, voltage, debounce and **10 s safety supply hold-up** figures not quoted from a primary standard are *(illustrative)* or *(assumption)* pending OEM HARA, DFA, TARA and LV 124 / ISO 16750-2 calibration.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `DOM-ZPF-001` | DOM | Vehicle electrical architecture shall survive 12 V supply transients, crank dips, load dump and short circuits without defeating redundant safety channels or losing the safe-state supply. | LV 124 Part I E-01..E-23 and ISO 16750-2:2023 code A 6–16 V, 18 V / 60 min; LV 124 is not an EMC standard. | ASIL-D supporting / High | `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-004`, `HAZ-ZPF-001`, `HAZ-ZPF-002`; [LV 124 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) | LV 124 / ISO 16750-2 bench and HIL supply transient injection | `UC-ZPF-003`, `UC-ZPF-004` |
| `DOM-ZPF-002` | DOM | ASIL decomposition shall be credited only when dependent failures of supply rail, chassis ground return, eFuse channel, clock/reset and supervisor are excluded by analysis and test. | ISO 26262-9:2018 Cl. 5.4.9 / Table 1 decomposes safety requirements only; Cl. 7 requires DFA. | ASIL-D parent *(illustrative)* / High | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-002`, `HAZ-ZPF-001`; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | ISO 26262-9 Cl. 7 DFA, FMEDA, ground-open and LV-sag HIL | `UC-ZPF-008` |
| `DOM-ZPF-003` | DOM | Time synchronisation and in-vehicle security shall preserve trustworthy timebase and authenticated freshness across low-voltage recovery, bus-off and key rotation. | IEEE 802.1AS-2025 / 802.1ASdm-2024, AUTOSAR R26-11 SecOC/E2E, UN R155 [2025/5] Annex 5; ISO 21448:2022 SOTIF. | ASIL-D timebase + CAL4 *(assumption)* / High | `REQ-ZPF-FUN-007`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-002`, `REQ-ZPF-SEC-003`, `HAZ-ZPF-006`, `HAZ-ZPF-007`; [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html) | Grandmaster-loss, spoof, desync and replay HIL | `UC-ZPF-009`, `UC-ZPF-010` |
| `DOM-ZPF-004` | DOM | Dependent-failure indicators shall remain diagnosable over UDS/SOVD and variant-bound calibration shall be enforced to prevent cross-variant evidence drift. | ISO 14229-1:2026, ISO 13400-2:2025, ASPICE 4.1, `VLP-028`. | QM + ASIL-B *(illustrative)* / Medium | `REQ-ZPF-DIAG-001`, `REQ-ZPF-DIAG-002`, `REQ-ZPF-CFG-001`, `REQ-ZPF-CFG-004`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Tester readout, SUMS/calibration register audit | `UC-ZPF-011`, `UC-ZPF-012` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `ALG-ZPF-001` | SYS.2 / SWE.1 | `SWC-ZPF-MODE` shall attribute wake sources and gate `BOOT_VEHICLE` -> `ACTIVE` on a four-ZCU heartbeat quorum, `ECU-EN-EFUSE` rail-stable flags, valid timebase and `ECU-SY-SAFE` enable. | `VLP-004` partial rail energisation; `SYS1-SDV-001`. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004`, `MOD-ZPF-001`, `MOD-ZPF-004` | Power-mode bench + multi-ECU HIL | `UC-ZPF-001`, `UC-ZPF-002` |
| `ALG-ZPF-002` | SWE.1 / SWE.3 | `SWC-ZPF-MODE` and `SWC-ZPF-EFUSE` shall execute deterministic `SHED-1..4`, retain `PWR-LV-CRITICAL` last, and require a confirmed brown-out reset plus all-zone state resync before drive-enable. | `VLP-003`, `VLP-026`; LV 124 E-11 crank pulses. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003`, `MOD-ZPF-001`, `MOD-ZPF-004` | Voltage-profile bench + HIL fault injection | `UC-ZPF-003`, `UC-ZPF-004` |
| `ALG-ZPF-003` | SWE.3 | `SWC-ZPF-EFUSE` shall run local I2t wire-protection curves, capacitive inrush charging, desat/short discrimination and stuck-on FET detection with hard-wired safe Enable. | G2 local protection must not depend on CAN FD or HPC availability; [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md). | ASIL-B *(illustrative)* / High | `REQ-ZPF-FUN-004`, `REQ-ZPF-PERF-001`, `MOD-ZPF-005` | eFuse bench + harness fault injection | `UC-ZPF-005` |
| `ALG-ZPF-004` | SWE.3 | `SWC-ZPF-FAILOVER` shall combine E2E CRC/counter/DataID, alive-counter age and local power/clock supervision to reject frozen heartbeats and interlock peer comfort reassignment with eFuse rail transfer. | `VLP-005`, `VLP-006`; `ALG-SDV-002`. | ASIL-D / ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-SAFE-005`, `MOD-ZPF-006` | Bus-guardian stall + interlock HIL | `UC-ZPF-006`, `UC-ZPF-007` |
| `ALG-ZPF-005` | SYS.2 / SWE.3 | `SWC-ZPF-TSYNC` shall select primary/standby gPTP time transmitters with interworking, drift/discontinuity TLV and skew rejection, invalidating fusion StbM status on time integrity loss. | IEEE 802.1AS-2025, 802.1ASdm-2024, ISO 21448:2022; `VLP-009`, P0-2. | ASIL-D fusion timebase *(illustrative)* / High | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `MOD-ZPF-007` | Grandmaster-loss and GNSS-spoof HIL | `UC-ZPF-009` |
| `ALG-ZPF-006` | SWE.3 | `SWC-ZPF-FRESH` shall resynchronise E2E and SecOC freshness after LV recovery or bus-off via an HSM-backed monotonic handshake with bounded offline tolerance *(assumption: <= 3 steps)* and reject-on-expiry. | AUTOSAR CP/AP R26-11 SecOC/E2E; `VLP-012`, P0-3. | ASIL-D + CAL4 *(assumption)* / High | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `MOD-ZPF-008` | Desync, counter-wrap and replay fault injection | `UC-ZPF-010` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `NFR-ZPF-001` | SYS.2 / SWE.3 | Power-mode arbitration period <= 20 ms, wake/shed distribution <= *(illustrative: 50 ms)*, eFuse local discrimination < *(illustrative: 20 ms)*, and firewall/IDS flood detection <= *(assumption: 10 ms)* with zero safety-queue jitter. | Deterministic resource ownership; `VLP-022`. | ASIL-B(D) + SEC *(assumption)* / High | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003`, `MOD-ZPF-010` | WCET, bus-load and flood soak bench | `UC-ZPF-004`, `UC-ZPF-010` |
| `NFR-ZPF-002` | SYS.2 / HWE.2 | Dual-domain gPTP switchover <= *(illustrative: 250 ms)* and holdover <= *(illustrative: 30 s)* with distinct 12 V eFuse channels and oscillators for primary and standby. | IEEE 802.1AS-2025 / 802.1ASdm-2024; P0-2. | ASIL-D *(illustrative)* / High | `REQ-ZPF-PERF-002`, `ARCH-ZPF-004`, `MOD-ZPF-007` | Timebase bench + DFA audit | `UC-ZPF-009` |
| `NFR-ZPF-003` | SYS.2 / HWE.2 | Actuator-side fail-safe on supervisor silence within *(illustrative: 20 ms)*; **10 s safety supply hold-up** *(assumption)* sustains defined safe-stop load without DC/DC or eFuse support. | `VLP-027`; P0-1 / P0-5 safe-stop energy envelope. | ASIL-D *(illustrative / assumption)* / High | `REQ-ZPF-PERF-004`, `REQ-ZPF-ENV-004`, `ARCH-ZPF-002`, `MOD-ZPF-006` | Watchdog-loss injection + discharge bench | `UC-ZPF-008` |
| `NFR-ZPF-004` | SWE.4 | Static allocation, bounded loops, no dynamic allocation after init, deterministic Dem/QSEv reporting and safety-plane queue priority across all seven SWCs. | MISRA C / CERT C; ISO 26262-9 Cl. 7 FFI. | ASIL-D supporting *(assumption)* / Medium | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003`, `MOD-ZPF-009`, `MOD-ZPF-010` | Static analysis + WCET measurement | `UC-ZPF-008`, `UC-ZPF-011` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `IF-ZPF-001` | SYS.2 / SWE.2 | `ECU-EN-PWR` shall publish `PowerMode`, `shed_level` and wake attribution over CAN FD and SOME/IP+S2S via `ECU-NW-CGW`; `ECU-EN-EFUSE` shall return per-channel telemetry on a 20 ms *(illustrative)* cycle. | AUTOSAR R26-11 SOME/IP + S2S; ISO 11898-1:2024 CAN FD. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-IF-001`, `ARCH-ZPF-005`, `ARCH-ZPF-006` | Multi-ECU bus trace + S2S integration | `UC-ZPF-002`, `UC-ZPF-004` |
| `IF-ZPF-002` | SWE.1 / SWE.2 | Zone heartbeats and power votes shall carry AUTOSAR E2E CRC, counter, DataID and alive-counter age *(illustrative: <= 60 ms debounce, 100 ms timeout)* with Dem reporting on failure. | `VLP-006`; frozen but E2E-valid frame must be rejected. | ASIL-D *(illustrative)* / High | `REQ-ZPF-IF-002`, `REQ-ZPF-FUN-005`, `MOD-ZPF-006` | E2E and stall fault injection | `UC-ZPF-006` |
| `IF-ZPF-003` | SYS.2 / SWE.2 | `ECU-NW-TSYNC` and `HPC-ADAS` shall publish dual-domain gPTP Sync/Follow_Up/Announce, drift TLV, interworking state and StbM sync-status flags to `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-BGW` and four ZCUs. | IEEE 802.1AS-2025 / 802.1ASdm-2024; AUTOSAR StbM. | ASIL-D *(illustrative)* / High | `REQ-ZPF-IF-003`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `MOD-ZPF-007` | Timebase conformance + bus trace | `UC-ZPF-009` |
| `IF-ZPF-004` | SWE.1 / SWE.2 | Freshness resync and safety command frames shall use dual independent E2E and SecOC counters with explicit byte order and no unauthenticated counter-reset path. | AUTOSAR CP/AP R26-11 SecOC/E2E; `VLP-012`. | ASIL-D + SEC / High | `REQ-ZPF-IF-004`, `ARCH-ZPF-009`, `MOD-ZPF-008` | Protocol fault injection | `UC-ZPF-010` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SF-ZPF-001` | SYS.1 | **Safety Goal:** no single dependent failure of 12 V rail, ground return, eFuse bank, clock/reset or supervisor shall defeat ASIL decomposition of braking, steering, EPB or HV isolation; FTTI <= 20 ms *(illustrative)*. | ISO 26262-9:2018 Cl. 5.4.9 / Table 1, Cl. 7; `VLP-008`, `VLP-025`. | ASIL-D *(illustrative)* / High | `REQ-ZPF-SAFE-001`, `HAZ-ZPF-001`, `SYS-ZPF-003` | DFA report + ground-open and LV-sag HIL | `UC-ZPF-008` |
| `SF-ZPF-002` | SYS.2 | **TSR:** `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB` shall have dual independent 12 V feeds and dual ground straps with return-drop monitoring, separate from zonal eFuse banks. | P0-1; `HWE-SDV-002`. | ASIL-D / ASIL-B(D) decomposed *(assumption)* / High | `REQ-ZPF-SAFE-002`, `ARCH-ZPF-001`, `SYS-ZPF-003` | Harness inspection + ground-open bench | `UC-ZPF-008` |
| `SF-ZPF-003` | SWE.1 | **TSR/SSR:** prioritised shedding retains safety-island rail and crash/HV path last; drive-enable after LV recovery requires confirmed brown-out reset and all-zone resync. | `VLP-003`, `VLP-026`; `NFR-SDV-003`. | ASIL-D supporting *(assumption)* / High | `REQ-ZPF-SAFE-003`, `REQ-ZPF-FUN-003`, `MOD-ZPF-001` | Load-shed sequence HIL | `UC-ZPF-003` |
| `SF-ZPF-004` | SWE.1 | **SSR:** `BOOT_VEHICLE` shall not be exited on partial rail energisation; wake-source plausibility and four-ZCU quorum with EDR latch on unattributed wake. | `VLP-004`; `SYS1-SDV-001`. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-SAFE-004`, `MOD-ZPF-004` | Wake-attribution negative tests | `UC-ZPF-001`, `UC-ZPF-002` |
| `SF-ZPF-005` | SWE.3 | **SSR:** zone-loss debounce detects missing and frozen heartbeats; peer comfort reassignment is interlocked with eFuse rail state; ASIL-D loops never traverse a peer ZCU or `HPC-CENTRAL`. | `VLP-005`, `VLP-006`; P0-6. | ASIL-D *(illustrative)* / High | `REQ-ZPF-SAFE-005`, `MOD-ZPF-005`, `MOD-ZPF-006`, `MOD-ZPF-009` | HIL fault injection + architecture path audit | `UC-ZPF-006`, `UC-ZPF-007` |
| `SF-ZPF-006` | SWE.4 | **FFI:** `ECU-SY-SAFE` is cross-monitored by independent windowed watchdogs in zone safety islands and actuator ECUs; supervisor silence asserts local fail-safe outputs. | `VLP-027`; P0-1. | ASIL-D *(illustrative)* / High | `REQ-ZPF-SAFE-006`, `MOD-ZPF-006`, `MOD-ZPF-009` | Supervisor-loss injection + static analysis | `UC-ZPF-008` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `HWE-ZPF-001` | HWE.1 | Dual 12 V feeds and dual chassis ground straps with return current/voltage-drop sense for `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB`, physically separated from zonal eFuse banks. | ISO 26262-9 Cl. 7 DFI: shared ground and supply (`VLP-008`, `VLP-025`). | ASIL-D supporting *(illustrative)* / High | `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-002`, `ARCH-ZPF-001` | DFA + FMEDA + ground-open bench | `UC-ZPF-008` |
| `HWE-ZPF-002` | HWE.2 | Independent capacitor-backed or reserve-fed safety rail with **10 s hold-up** *(assumption)*, independent clock/reset and actuator-side cross-monitor interface for `ECU-SY-SAFE` and zone safety islands. | `VLP-026`, `VLP-027`; safe-stop energy envelope. | ASIL-D supporting *(assumption)* / High | `REQ-ZPF-ENV-004`, `REQ-ZPF-PERF-004`, `REQ-ZPF-SAFE-006`, `ARCH-ZPF-002` | Discharge bench + supervisor-loss HIL | `UC-ZPF-008` |
| `HWE-ZPF-003` | HWE.2 | Multichannel smart high-side eFuse array with SPI current/voltage/temperature telemetry, digital I2t, capacitive inrush and hard-wired safe Enable on each of the four ZCUs. | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) §1.2; G2 local protection. | ASIL-B *(illustrative)* / High | `REQ-ZPF-FUN-004`, `REQ-ZPF-ENV-001`, `ARCH-ZPF-003` | eFuse bench + LV 124 E-17/E-22 | `UC-ZPF-005` |
| `HWE-ZPF-004` | HWE.3 | Separate primary/secondary gPTP domains: GNSS 1PPS + holdover oscillator in `ECU-NW-TSYNC` and independent oscillator/12 V rail in `HPC-ADAS`, with dual 1000BASE-T1 TSN PHYs. | IEEE 802.1AS-2025 / 802.1ASdm-2024; P0-2. | ASIL-D fusion timebase *(illustrative)* / High | `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003`, `ARCH-ZPF-004` | Timebase bench + supply-domain DFA | `UC-ZPF-009` |
| `HWE-ZPF-005` | HWE.3 | Power-mode, eFuse, gPTP and CAN FD PHYs shall satisfy LV 124 Part I, ISO 16750-2/-4 and UN R10 EMC with thermal derate; parked current follows LV 124 E-19 calibrated target *(assumption)*. | LV 124 is not an EMC standard; separate UN R10 / CISPR 25 qualification. | QM + ASIL-D supporting *(assumption)* / Medium | `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004`, `ARCH-ZPF-003`, `ARCH-ZPF-004` | LV 124 bench + EMC and thermal chamber | `UC-ZPF-003`, `UC-ZPF-009` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SYS1-ZPF-001` | SYS.1 | Vehicle shall attribute wake sources, gate `ACTIVE` on four-ZCU quorum and rail/time/supervisor validity, and latch unattributed wake. | `VLP-004`; `SYS1-SDV-001`. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004` | Power-mode bench + HIL | `UC-ZPF-001`, `UC-ZPF-002` |
| `SYS1-ZPF-002` | SYS.1 | Vehicle shall survive LV sag and crank dips via deterministic staged shedding, confirmed brown-out reset and all-zone state resync before drive-enable. | `VLP-003`, `VLP-026`; LV 124 E-11. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-ENV-001` | Voltage-profile bench + HIL | `UC-ZPF-003`, `UC-ZPF-004` |
| `SYS1-ZPF-003` | SYS.1 | Vehicle shall prove DFA independence of 12 V, ground, eFuse, clock/reset and supervisor for decomposed safety functions and sustain 10 s hold-up *(assumption)*. | ISO 26262-9 Cl. 5.4.9 / Table 1 + Cl. 7; P0-1. | ASIL-D *(illustrative)* / High | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-ENV-004` | DFA + ground-open + discharge bench | `UC-ZPF-008` |
| `SYS1-ZPF-004` | SYS.1 | Vehicle shall maintain trustworthy fusion timebase and authenticated freshness through dual-domain hot standby and LV-recovery resync. | IEEE 802.1AS-2025, AUTOSAR R26-11 SecOC/E2E; P0-2/P0-3. | ASIL-D + CAL4 *(assumption)* / High | `REQ-ZPF-FUN-007`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-002`, `REQ-ZPF-SEC-003` | GM-loss, spoof and desync HIL | `UC-ZPF-009`, `UC-ZPF-010` |
| `SYS1-ZPF-005` | SYS.1 | Vehicle shall expose dependent-failure evidence via UDS `0x19`/`0x22` and SOVD with `0x29`/`0x27` access control and variant-bound calibration. | ISO 14229-1:2026, ISO 13400-2:2025, `VLP-028`. | QM + ASIL-B *(illustrative)* / High | `REQ-ZPF-DIAG-001`..`004`, `REQ-ZPF-CFG-001`..`004` | Tester conformance + calibration audit | `UC-ZPF-011`, `UC-ZPF-012` |
| `SYS2-ZPF-001` | SYS.2 | Allocate power-mode and `shed_level` to `ECU-EN-PWR`/`HPC-CENTRAL`, four-zone eFuse supervision to `ECU-EN-EFUSE`, and legacy body I/O bridging to `ECU-BD-BCM`. | G2 regional power authority; [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md). | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-002`..`004`, `REQ-ZPF-IF-001`, `SYS-ZPF-006` | Architecture inspection + bus trace | `UC-ZPF-002`, `UC-ZPF-004` |
| `SYS2-ZPF-002` | SYS.2 | Allocate alive-age debounce, independent supervisor cross-monitor and interlocked peer comfort transfer to `ECU-SY-SAFE` and zone safety islands, never ASIL-D peer reassignment. | `VLP-005`, `VLP-006`, `VLP-027`. | ASIL-D *(illustrative)* / High | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006`, `SYS-ZPF-007` | HIL fault injection + path audit | `UC-ZPF-006`, `UC-ZPF-007`, `UC-ZPF-008` |
| `SYS2-ZPF-003` | SYS.2 | Allocate dual-domain gPTP hot standby to `ECU-NW-TSYNC` primary and `HPC-ADAS` standby, with `HPC-COCKPIT` as time client and Qbv/Qci adversary. | IEEE 802.1AS-2025 / 802.1ASdm-2024; P0-2. | ASIL-D *(illustrative)* / High | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003`, `SYS-ZPF-008` | Timebase conformance + burst HIL | `UC-ZPF-009` |
| `SYS2-ZPF-004` | SYS.2 | Allocate freshness resync and firewall/IDS isolation to `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW` and `ECU-NW-TSYNC`, preserving deterministic safety-plane queues. | AUTOSAR R26-11 SecOC/E2E; `VLP-012`, `VLP-022`. | ASIL-D + CAL4 *(assumption)* / High | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`..`004`, `SYS-ZPF-009` | Desync + flood HIL | `UC-ZPF-010` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SWE1-ZPF-001` | SWE.1 | Software shall implement wake attribution, four-ZCU quorum, staged shed, brown-out confirmation and E2E/SecOC protected resync without unauthenticated counter reset. | `VLP-003`, `VLP-004`, `VLP-012`; AUTOSAR R26-11. | ASIL-B(D) + CAL4 *(assumption)* / High | `REQ-ZPF-FUN-001`..`003`, `REQ-ZPF-FUN-008`, `MOD-ZPF-001`, `MOD-ZPF-003` | SIL fault injection + negative tests | `UC-ZPF-001`..`003`, `UC-ZPF-010` |
| `SWE1-ZPF-002` | SWE.1 | Software shall detect stuck-on FET, frozen heartbeat, supervisor silence, gPTP skew and dependent-failure indicators, setting distinct DTC/freeze-frame/EDR evidence. | `VLP-005`, `VLP-006`, `VLP-009`, `VLP-027`. | ASIL-D *(illustrative)* / High | `REQ-ZPF-FUN-004`..`007`, `REQ-ZPF-DIAG-002`, `MOD-ZPF-002`, `MOD-ZPF-003` | SIL fault injection + Dem/EDR audit | `UC-ZPF-005`..`009`, `UC-ZPF-011` |
| `SWE2-ZPF-001` | SWE.2 | Software architecture shall partition `SWC-ZPF-MODE`, `SWC-ZPF-EFUSE`, `SWC-ZPF-SUP`, `SWC-ZPF-FAILOVER`, `SWC-ZPF-TSYNC`, `SWC-ZPF-FRESH`, `SWC-ZPF-DIAG` with explicit CAN FD, SOME/IP+S2S, SPI, gPTP, UDS/SOVD and RTE/ara::com ports. | ASPICE 4.1 SWE.2; ISO 26262-9 Cl. 7 FFI. | ASIL-B(D) + ASIL-D supporting *(assumption)* / High | `REQ-ZPF-IF-001`..`004`, `ARCH-ZPF-005`..`ARCH-ZPF-010` | Port review + integration test | `UC-ZPF-002`, `UC-ZPF-009` |
| `SWE3-ZPF-001` | SWE.3 | `PowerModeController` and `EfuseChannelGuard` shall implement bounded mode transitions, I2t discrimination and interlocked peer rail transfer with explicit fail-safe branch. | Detailed design of `ALG-ZPF-001`..`003`. | ASIL-B(D) *(assumption)* / High | `REQ-ZPF-FUN-001`..`004`, `REQ-ZPF-FUN-006`, `MOD-ZPF-004`, `MOD-ZPF-005` | Unit state-transition and current-profile tests | `UC-ZPF-001`, `UC-ZPF-004`, `UC-ZPF-007` |
| `SWE3-ZPF-002` | SWE.3 | `ZoneSupervisor` shall combine E2E validity, alive age and independent local power/clock check and assert fail-safe outputs when `ECU-SY-SAFE` is silent. | `VLP-006`, `VLP-027`; P0-1. | ASIL-D *(illustrative)* / High | `REQ-ZPF-FUN-005`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006`, `MOD-ZPF-006` | Unit timing and watchdog-loss tests | `UC-ZPF-006`, `UC-ZPF-008` |
| `SWE3-ZPF-003` | SWE.3 | `TimebaseArbiter` and `FreshnessResync` shall implement 802.1AS-2025 / 802.1ASdm-2024 hot standby, skew rejection and HSM-backed monotonic freshness resync. | P0-2 / P0-3; AUTOSAR R26-11 SecOC/E2E. | ASIL-D + CAL4 *(assumption)* / High | `REQ-ZPF-FUN-007`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-002`, `REQ-ZPF-SEC-003`, `MOD-ZPF-007`, `MOD-ZPF-008` | Unit timebase simulation + wrap test | `UC-ZPF-009`, `UC-ZPF-010` |
| `SWE4-ZPF-001` | SWE.4 | Code shall use static allocation, bounded loops, explicit initialisation, dual-independence and alive-age guards before any `ACTIVE` grant, and MISRA C / CERT C compliance with deviations recorded. | Deterministic execution and ISO 26262-9 Cl. 7 FFI realisation. | ASIL-D *(illustrative)* / High | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SEC-003`, `MOD-ZPF-009`, `MOD-ZPF-010` | Static analysis + unit fault injection | `UC-ZPF-002`, `UC-ZPF-008`, `UC-ZPF-010` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SEC-ZPF-001` | SYS.2 / SWE.1 | Wake, shed, rail-transfer and freshness-resync PDUs shall carry AUTOSAR E2E CRC/counter/DataID and SecOC MAC/freshness values; unauthenticated resync shall be impossible. | UN R155 [2025/5] Annex 5; `VLP-012`. | CAL4 *(assumption)* / High | `REQ-ZPF-SEC-001`, `REQ-ZPF-IF-004`, `MOD-ZPF-008` | Negative security + replay test | `UC-ZPF-001`, `UC-ZPF-010` |
| `SEC-ZPF-002` | SYS.2 / SWE.1 | Primary/standby gPTP Announce/Sync and GNSS 1PPS shall be integrity-checked with time-integrity skew rejection; spoof or discontinuity raises QSEv and invalidates fusion time. | IEEE 802.1AS-2025; ISO/SAE 21434:2021; ISO 21448:2022. | CAL3 *(assumption)* / High | `REQ-ZPF-SEC-002`, `REQ-ZPF-FUN-007`, `MOD-ZPF-007` | Spoof injection + QSEv audit | `UC-ZPF-009` |
| `SEC-ZPF-003` | SWE.1 / SWE.2 | Freshness resync after LV recovery shall be gated by `ECU-SY-HSM` monotonic counters and zone-staged key rotation with bounded offline tolerance and replay rejection across wrap. | AUTOSAR R26-11 SecOC AEAD/nonce; `VLP-012`, `VLP-013`. | CAL4 *(assumption)* / High | `REQ-ZPF-SEC-003`, `MOD-ZPF-008`, `MOD-ZPF-009` | Replay + key-rotation convergence test | `UC-ZPF-010` |
| `SEC-ZPF-004` | SYS.2 / SWE.2 | `ECU-NW-FW` shall enforce deny-by-default VLAN/service allowlists, token-bucket limits and MACsec/SecOC verification; IDS floods shall never starve safety-plane power or heartbeat queues. | UN R155 [2025/5] Annex 5; `VLP-021`, `VLP-022`. | CAL3 *(assumption)* / High | `REQ-ZPF-SEC-004`, `REQ-ZPF-PERF-003`, `MOD-ZPF-010` | Firewall/IDS conformance + soak | `UC-ZPF-010`, `UC-ZPF-011` |

---

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-ZPF-001` | Functional and algorithmic chain from wake attribution and LV recovery through eFuse protection, interlocked failover, dual-domain timebase and authenticated resync, DOM -> SWE.4 | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-003`, `REQ-ZPF-FUN-006`, `REQ-ZPF-FUN-007`, `REQ-ZPF-FUN-008` | Chain trace review (`ATP-ZPF-FUN-001`..`008`) |
| SYS.1 | `SYS1-ZPF-001` | Wake attribution, four-ZCU quorum and `ACTIVE` gate | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004` | `STP-ZPF-001`, `ATP-ZPF-FUN-001`, `ATP-ZPF-FUN-002` |
| SYS.1 | `SYS1-ZPF-002` | Deterministic staged shedding, brown-out reset and all-zone resync | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003` | `STP-ZPF-002`, `ATP-ZPF-FUN-003`, `ATP-ZPF-SAFE-003` |
| SYS.2 | `SYS2-ZPF-001` | Allocate power-mode and four-zone eFuse instances | `REQ-ZPF-FUN-002`..`004`, `SYS-ZPF-006` | `ITP-ZPF-001`, `ITP-ZPF-002` |
| SYS.2 | `SYS2-ZPF-003` | Allocate dual-domain gPTP primary and standby | `REQ-ZPF-FUN-007`, `SYS-ZPF-008` | `ITP-ZPF-004` |
| SWE.1 | `SWE1-ZPF-001` | Wake, quorum, shed and authenticated resync software requirements | `REQ-ZPF-FUN-001`..`003`, `REQ-ZPF-FUN-008`, `MOD-ZPF-001`, `MOD-ZPF-003` | `UTP-ZPF-001`, `UTP-ZPF-002`, `UTP-ZPF-007` |
| SWE.2 | `SWE2-ZPF-001` | Seven SWCs with explicit CAN FD, SOME/IP+S2S, SPI, gPTP, UDS/SOVD ports | `REQ-ZPF-IF-001`..`004`, `ARCH-ZPF-005`..`010` | Port review + `ITP-ZPF-001`..`008` |
| SWE.3 | `SWE3-ZPF-001` | `PowerModeController` and `EfuseChannelGuard` bounded state machines | `REQ-ZPF-FUN-001`..`004`, `REQ-ZPF-FUN-006`, `MOD-ZPF-004`, `MOD-ZPF-005` | `UTP-ZPF-001`, `UTP-ZPF-003`, `UTP-ZPF-005` |
| SWE.4 | `SWE4-ZPF-001` | Static allocation, bounded loops and dual-independence plus alive-age guards | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-005`, `MOD-ZPF-009`, `MOD-ZPF-010` | Static analysis + `UTP-ZPF-008` |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | `CH-ZPF-002` | Safety chain from parent ASIL-D goal to code-level independence, alive-age and supervisor cross-monitor guards | ASIL-D *(illustrative)* / <= 20 ms *(illustrative)* | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006` | HARA/TSR/SSR bidirectional trace + DFA audit |
| SYS.1 | `SF-ZPF-001` | Safety Goal: no single dependent failure defeats decomposition | ASIL-D *(illustrative)* / <= 20 ms *(illustrative)* | `REQ-ZPF-SAFE-001`, `HAZ-ZPF-001` | `STP-ZPF-003`, `ATP-ZPF-SAFE-001` |
| SYS.1 | `SYS1-ZPF-003` | Dual feeds/returns, supervisor cross-monitor and 10 s hold-up *(assumption)* | ASIL-D *(illustrative)* / 10 s hold-up *(assumption)* | `REQ-ZPF-SAFE-002`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-ENV-004`, `HAZ-ZPF-002`, `HAZ-ZPF-005` | `STP-ZPF-003`, `ATP-ZPF-SAFE-002`, `ATP-ZPF-ENV-004` |
| SYS.2 | `SF-ZPF-002` | TSR: independent 12 V feed and dual ground strap for backup channels | ASIL-D / ASIL-B(D) *(assumption)* / <= 20 ms *(illustrative)* | `REQ-ZPF-SAFE-002`, `ARCH-ZPF-001`, `SYS-ZPF-003` | Ground-open bench + DFA + `ATP-ZPF-SAFE-002` |
| SWE.1 | `SF-ZPF-004` | SSR: quorum and wake plausibility before `ACTIVE`; brown-out confirmation after LV recovery | ASIL-B(D) *(assumption)* / <= 100 ms E2E *(illustrative)* | `REQ-ZPF-SAFE-003`, `REQ-ZPF-SAFE-004`, `MOD-ZPF-001`, `MOD-ZPF-004` | `UTP-ZPF-001`, `UTP-ZPF-002` |
| SWE.3 | `SF-ZPF-005` | Alive-age, frozen-frame rejection and interlocked peer comfort transfer; no ASIL-D peer path | ASIL-D *(illustrative)* / <= 60 ms debounce *(illustrative)* | `REQ-ZPF-SAFE-005`, `MOD-ZPF-005`, `MOD-ZPF-006` | `UTP-ZPF-004`, `UTP-ZPF-005`, `ATP-ZPF-SAFE-005` |
| SWE.4 | `SF-ZPF-006` | Actuator-side fail-safe on supervisor silence; dual-independence and alive-age code guards | ASIL-D *(illustrative)* / <= 20 ms *(illustrative)* | `REQ-ZPF-SAFE-006`, `MOD-ZPF-006`, `MOD-ZPF-009` | `UTP-ZPF-008`, `ATP-ZPF-SAFE-006` |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-ZPF-003` | Non-functional and interface chain for 20 ms power arbitration, E2E heartbeats, dual-domain gPTP, resync and flood isolation | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-001`, `REQ-ZPF-IF-003` | Interface and timing trace review |
| SYS.1 | `NFR-ZPF-001` | Power-mode period <= 20 ms and flood detection <= *(assumption: 10 ms)* with zero safety-queue jitter | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003` | `STP-ZPF-008`, `ATP-ZPF-PERF-001`, `ATP-ZPF-PERF-003` |
| SYS.1 | `SYS1-ZPF-005` | Dependent-failure DID/SOVD readout with `0x29`/`0x27` gates | `REQ-ZPF-DIAG-001`, `REQ-ZPF-DIAG-003` | `STP-ZPF-007`, `ATP-ZPF-DIAG-001` |
| SYS.2 | `IF-ZPF-001` | CAN FD and SOME/IP+S2S `PowerMode`/`shed_level` distribution with eFuse telemetry | `REQ-ZPF-IF-001`, `ARCH-ZPF-005`, `ARCH-ZPF-006` | `ITP-ZPF-001`, `ATP-ZPF-IF-001` |
| SWE.1 | `IF-ZPF-002` | E2E CRC/counter/DataID plus alive-counter age *(illustrative: <= 60 ms debounce)* | `REQ-ZPF-IF-002`, `MOD-ZPF-006` | `UTP-ZPF-004`, `ATP-ZPF-IF-002` |
| SWE.3 | `NFR-ZPF-002` | Hot-standby switchover <= *(illustrative: 250 ms)*, holdover <= *(illustrative: 30 s)*, distinct supply/clock domains | `REQ-ZPF-PERF-002`, `MOD-ZPF-007`, `ARCH-ZPF-004` | `UTP-ZPF-006`, `ITP-ZPF-004`, `ATP-ZPF-PERF-002` |
| SWE.4 | `NFR-ZPF-004` | Static allocation, bounded loops and safety-plane queue priority across seven SWCs | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003`, `MOD-ZPF-010` | `UTP-ZPF-008` |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | `CH-ZPF-004` | Hardware and domain chain for LV 124/ISO 16750-2 electrical survivability, dual feeds/returns, 10 s hold-up and dual-domain gPTP hardware separation | `DOM-ZPF-001`, `DOM-ZPF-002`, `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-004`, `REQ-ZPF-SAFE-002` | Domain-to-hardware trace review |
| DOM | `DOM-ZPF-001` | LV 124 Part I E-01..E-23 and ISO 16750-2 code A supply survivability | `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004` | LV 124 bench + UN R10 EMC chamber |
| DOM | `DOM-ZPF-002` | DFA exclusion of shared supply, ground, eFuse, clock and supervisor initiators | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `HAZ-ZPF-001` | ISO 26262-9 Cl. 7 DFA + FMEDA |
| SYS.1 | `SYS1-ZPF-003` | Dual independent feed/return and 10 s safety supply hold-up *(assumption)* | `REQ-ZPF-ENV-002`, `REQ-ZPF-ENV-004`, `SYS-ZPF-003`, `SYS-ZPF-010` | Ground-open + discharge bench |
| SYS.2 | `SYS2-ZPF-002` | Independent supervisor cross-monitor allocation | `REQ-ZPF-SAFE-006`, `ARCH-ZPF-002`, `ARCH-ZPF-007` | `ITP-ZPF-003` + supervisor-loss HIL |
| HWE.1 | `HWE-ZPF-001` | Dual 12 V feeds and dual ground straps on `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-002`, `ARCH-ZPF-001` | Harness inspection + ground-open bench |
| HWE.2 | `HWE-ZPF-002` | Capacitor-backed or reserve-fed safety rail with 10 s hold-up *(assumption)* and independent clock/reset | `REQ-ZPF-ENV-004`, `REQ-ZPF-PERF-004`, `ARCH-ZPF-002` | Discharge bench + DFA |
| HWE.2 | `HWE-ZPF-003` | Four-zone smart eFuse array with I2t, inrush and hard-wired safe Enable | `REQ-ZPF-FUN-004`, `REQ-ZPF-ENV-001`, `ARCH-ZPF-003` | eFuse bench + LV 124 E-17/E-22 |
| HWE.3 | `HWE-ZPF-004` | Separate primary/secondary gPTP domains and dual TSN PHYs | `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003`, `ARCH-ZPF-004` | Timebase bench + supply-domain DFA |
| HWE.3 | `HWE-ZPF-005` | LV 124, ISO 16750-2/-4 and UN R10 qualification with calibrated parked current | `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004` | Environmental + EMC qualification |

---

## Vehicle-to-Stack Context Diagram

Traces `DOM-ZPF-001`, `SYS1-ZPF-001`, `SYS1-ZPF-003`, `SYS2-ZPF-001`, `HWE-ZPF-001`, `SWE2-ZPF-001` and `SWE4-ZPF-001` from domain intent to guarded code.

```mermaid
flowchart TB
  subgraph DOMAIN["Domain Intent DOM"]
    LVREQ["DOM-ZPF-001 LV survivability"]
    DFAREQ["DOM-ZPF-002 DFA independence"]
    SYNCREQ["DOM-ZPF-003 timebase and freshness"]
  end
  subgraph VEHICLE["Vehicle Tier SYS.1"]
    WAKE["SYS1-ZPF-001 wake quorum"]
    SAG["SYS1-ZPF-002 LV sag recovery"]
    SAFEG["SYS1-ZPF-003 dual feed and hold-up"]
    TRUST["SYS1-ZPF-004 timebase and resync"]
  end
  subgraph SYSTEM["System Tier SYS.2 and HWE"]
    PWRARCH["SYS2-ZPF-001 power and eFuse allocation"]
    SUPARCH["SYS2-ZPF-002 supervisor cross-monitor"]
    SYNCARCH["SYS2-ZPF-003 dual-domain gPTP"]
    FRESHARCH["SYS2-ZPF-004 freshness and firewall"]
    HWLINK["HWE-ZPF-001 dual feed and ground"]
    HWHOLD["HWE-ZPF-002 10s hold-up reserve"]
  end
  subgraph SOFTWARE["Software Tier SWE.2 to SWE.4"]
    SWMODE["SWC-ZPF-MODE"]
    SWEF["SWC-ZPF-EFUSE"]
    SWFO["SWC-ZPF-FAILOVER and SWC-ZPF-SUP"]
    SWTS["SWC-ZPF-TSYNC and SWC-ZPF-FRESH"]
    SWGUARD["MOD-ZPF-009 guarded C"]
  end
  LVREQ --> SAG
  DFAREQ --> SAFEG
  SYNCREQ --> TRUST
  WAKE --> PWRARCH
  SAG --> PWRARCH
  SAFEG --> SUPARCH
  SAFEG --> HWLINK
  SAFEG --> HWHOLD
  TRUST --> SYNCARCH
  TRUST --> FRESHARCH
  PWRARCH --> SWMODE
  PWRARCH --> SWEF
  SUPARCH --> SWFO
  SYNCARCH --> SWTS
  FRESHARCH --> SWTS
  SWMODE --> SWGUARD
  SWEF --> SWGUARD
  SWFO --> SWGUARD
  SWTS --> SWGUARD
```

## System Architecture Diagram

Shows the 12 primary canonical entries, independent safety supply and dual-domain timebase separation.

```mermaid
flowchart LR
  subgraph D6["LV Supply and Independent Reserve"]
    IBS["ECU-EN-IBS"]
    DCDC["ECU-EN-DCDC"]
    HOLD["Independent safety rail with 10s hold-up"]
  end
  subgraph D7["Power Mode and Four Zones"]
    HPC["HPC-CENTRAL and ECU-EN-PWR"]
    ZFL["ZCU-FL and ECU-EN-EFUSE"]
    ZFR["ZCU-FR and ECU-EN-EFUSE"]
    ZRL["ZCU-RL and ECU-EN-EFUSE"]
    ZRR["ZCU-RR and ECU-EN-EFUSE"]
    BCM["ECU-BD-BCM"]
  end
  subgraph SAFEPLANE["Safety Plane"]
    SAFE["ECU-SY-SAFE"]
    RED["ECU-CH-BBW-RED ECU-CH-EPS ECU-PT-HV-JB"]
  end
  subgraph TIMESEC["Timebase and Security"]
    TSYNC["ECU-NW-TSYNC primary GM"]
    ADAS["HPC-ADAS standby GM"]
    COCK["HPC-COCKPIT client"]
    SW["ECU-NW-SW and ECU-NW-BGW"]
    HSM["ECU-SY-HSM and ECU-SY-SEC"]
    FW["ECU-NW-FW"]
  end
  DCDC --> ZFL
  DCDC --> ZFR
  DCDC --> ZRL
  DCDC --> ZRR
  HOLD --> SAFE
  HOLD --> RED
  IBS --> HPC
  HPC --> ZFL
  HPC --> ZFR
  HPC --> ZRL
  HPC --> ZRR
  BCM --> ZFL
  BCM --> ZRL
  SAFE --> ZFL
  SAFE --> ZFR
  SAFE --> ZRL
  SAFE --> ZRR
  RED --> SAFE
  TSYNC --> SW
  ADAS --> SW
  COCK --> SW
  SW --> ADAS
  HSM --> FW
  FW --> SAFE
  FW --> ZFL
  FW --> ZFR
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-ZPF-001`..`006` from wake event to authenticated resync.

```mermaid
flowchart TD
  W["Wake event"] --> WA["Wake-source attribution"]
  WA -->|"Unattributed"| DENY["Deny rails and latch EDR"]
  WA -->|"Authenticated"| RAIL["eFuse rail enable and I2t check"]
  RAIL --> Q["Four-ZCU heartbeat quorum and alive-age"]
  Q -->|"Fail"| HOLD["Hold BOOT_VEHICLE"]
  Q -->|"Pass"| ACT["ACTIVE with staged shed table"]
  ACT --> SAG["12V sag or crank dip"]
  SAG --> SHED["SHED-1..4 and PWR-LV-CRITICAL last"]
  SHED --> RESET["Confirmed brown-out reset and state resync"]
  ACT --> ZLOSS["Zone loss or frozen heartbeat"]
  ZLOSS --> ILOCK["Interlock eFuse rail transfer"]
  ILOCK -->|"Fail"| CORNER["Corner comfort off"]
  ILOCK -->|"Pass"| PEER["Peer comfort control only"]
  ACT --> TIME["Dual-domain gPTP timebase check"]
  TIME -->|"Skew or GM loss"| STBY["Standby time transmitter and skew reject"]
  TIME -->|"Invalid"| DEG["DEGRADED_TIME and MRM"]
  RESET --> RESYNC["Authenticated E2E SecOC freshness resync"]
  RESYNC -->|"Replay or expired"| SAFE["Reject to last safe state"]
  RESYNC -->|"Monotonic"| ACT
```

## Interaction Sequence Diagram

Traces `UC-ZPF-005`, `UC-ZPF-006`, `UC-ZPF-008`, `ITP-ZPF-003` and `MOD-ZPF-006`.

```mermaid
sequenceDiagram
  autonumber
  participant ZRL as "ZCU-RL safety island"
  participant SAFE as "ECU-SY-SAFE"
  participant EF as "ECU-EN-EFUSE on ZCU-RR"
  participant PEER as "ZCU-RR failover"
  participant ACT as "ECU-CH-ESC and ECU-PT-VCU"
  participant DEM as "ECU-SY-DEM and ECU-SY-EDR"
  ZRL->>SAFE: "E2E heartbeat with alive age and local power status"
  SAFE->>SAFE: "Alive-age check plus independent power clock supervisor"
  alt "Frozen but E2E valid heartbeat"
    SAFE->>PEER: "DEGRADED_ZONE and comfort reassignment request"
    PEER->>EF: "Query target zone eFuse rail state"
    EF-->>PEER: "Rail transfer confirmation"
    alt "Interlock confirmed"
      PEER->>PEER: "Assert corner comfort only and never ASIL-D loop"
    else "Interlock failed"
      PEER->>EF: "Keep corner comfort off"
      PEER->>DEM: "Latch rail interlock DTC and EDR"
    end
  else "Supervisor silence"
    ACT->>ACT: "Independent windowed watchdog asserts fail-safe"
    ACT->>DEM: "Latch supervisor-loss DTC and EDR"
  end
```

## SWC and Software Architecture Diagram

Traces `SWE2-ZPF-001`, `ARCH-ZPF-005`..`ARCH-ZPF-010` and `MOD-ZPF-001`..`010`.

```mermaid
flowchart TB
  subgraph CP["AUTOSAR CP Zonal and Safety Instances"]
    MODE["SWC-ZPF-MODE via RTE BswM EcuM"]
    EFUSE["SWC-ZPF-EFUSE via local SPI and CanIf"]
    SUP["SWC-ZPF-SUP via WdgM and independent watchdog"]
    FO["SWC-ZPF-FAILOVER via E2E and PduR"]
  end
  subgraph AP["AUTOSAR AP HPC Instances"]
    TSYNC["SWC-ZPF-TSYNC via StbM and gPTP"]
    DIAG["SWC-ZPF-DIAG via ara diag SOVD"]
  end
  subgraph CRYPTO["HSM and Firewall"]
    FRESH["SWC-ZPF-FRESH via SecOC and E2E"]
    FWIF["ECU-NW-FW deny-by-default and queue isolation"]
  end
  MODE -->|"PowerMode shed_level"| EFUSE
  EFUSE -->|"Rail state and trip energy"| FO
  FO -->|"Alive-age and zone-loss verdict"| SUP
  SUP -->|"Safe-state request"| FO
  TSYNC -->|"StbM sync status"| FO
  FRESH -->|"Monotonic freshness resync"| FO
  FWIF -->|"Rate-limited authenticated PDU"| FRESH
  DIAG -->|"DID DTC EDR and manifest"| MODE
  DIAG -->|"DID DTC EDR and manifest"| EFUSE
  DIAG -->|"DID DTC EDR and manifest"| TSYNC
```

## State Flow and State Machine

Traces `MOD-ZPF-004` `PowerModeController`, `REQ-ZPF-FUN-001`..`003`, `REQ-ZPF-SAFE-004` and `ATP-ZPF-SAFE-004`.

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> ACCESSORY: "Attributed PEPS wake and LV stable"
  ACCESSORY --> BOOT_VEHICLE: "IG_ON and wake source attributed"
  BOOT_VEHICLE --> ACTIVE: "Quorum rails timebase and supervisor pass"
  BOOT_VEHICLE --> OFF: "Unattributed wake or LV collapse"
  ACTIVE --> DEGRADED_ZONE: "Zone loss or eFuse trip"
  ACTIVE --> DEGRADED_TIME: "GM loss or StbM skew"
  ACTIVE --> MRM: "HPC-ADAS fault or SOTIF trigger"
  DEGRADED_ZONE --> SAFE_STOP: "Brake steer or HV path unavailable"
  DEGRADED_TIME --> MRM: "Fusion timebase invalid"
  DEGRADED_ZONE --> ACTIVE: "Resync complete and interlock released"
  DEGRADED_TIME --> ACTIVE: "Valid standby timebase and no skew"
  MRM --> SAFE_STOP: "Minimal risk manoeuvre complete"
  SAFE_STOP --> PARK: "Hazard cleared and supervisor cross-check pass"
  PARK --> QUIESCENT: "Shed complete and quiescent timer"
  QUIESCENT --> OFF: "LV low or sleep budget enforced"
  PARK --> ACTIVE: "Driver restart with full-zone resync"
  ACTIVE --> [*]
```

## Module Design and Code-Level Design

`MOD-ZPF-009` in [design.md](design.md) §11 realises the `SWE4-ZPF-001` guards: dual-rail/ground independence evidence, alive-age with E2E validity, and HSM-backed monotonic freshness resync. The condensed invariant below shows the fail-safe default and bounded loop.

```c
#include <stdint.h>
#include <stdbool.h>

#define ZPF_QUORUM_ZCUS       4U
#define ZPF_ALIVE_AGE_MAX_MS  60U
#define ZPF_MAX_OFFLINE_STEPS 3U

typedef struct {
    bool     e2e_ok;
    uint16_t alive_age_ms;
    bool     local_supervisor_ok;
    bool     independent_feed_ok;
    bool     independent_ground_ok;
} ZpfZoneHealth;

static uint8_t Zpf_QuorumCount(const ZpfZoneHealth zones[ZPF_QUORUM_ZCUS])
{
    uint8_t count = 0U;
    uint8_t idx;
    for (idx = 0U; idx < ZPF_QUORUM_ZCUS; ++idx) {
        if (zones[idx].e2e_ok && zones[idx].local_supervisor_ok &&
            (zones[idx].alive_age_ms <= ZPF_ALIVE_AGE_MAX_MS) &&
            zones[idx].independent_feed_ok && zones[idx].independent_ground_ok) {
            ++count;
        }
    }
    return count;
}

bool Zpf_GrantActive(const ZpfZoneHealth zones[ZPF_QUORUM_ZCUS],
                     bool rail_stable, bool time_valid, bool supervisor_enable,
                     bool resync_ok)
{
    bool grant = false;
    if (rail_stable && time_valid && supervisor_enable && resync_ok &&
        (Zpf_QuorumCount(zones) == ZPF_QUORUM_ZCUS)) {
        grant = true;
    }
    return grant;
}
```

---

## Reality Cross-Check

- This level chain is a **zonal power-mode, LV/eFuse and failover engineering specification** aligned to the 153-entry canonical superset and `VLP-001..028`; it is not an OEM-certified HARA, DFA, TARA, FMEDA, LV 124 test report or timing budget.
- All severity, ASIL, CAL, FTTI, debounce, switchover, holdover, current and voltage thresholds not quoted from a primary standard are *(illustrative)* or *(assumption)*. In particular, the **10 s safety supply hold-up** is an *(assumption)* pending OEM safe-stop load measurement and end-of-life battery qualification.
- ISO 26262-9:2018 Cl. 5.4.9 / Table 1 permits decomposition of safety **requirements** only; Cl. 7 DFA must exclude shared 12 V, ground return, eFuse, clock, reset and supervisor initiators before `ASIL-B(D)` credit is taken. LV 124 is an electrical/environmental test specification, not an EMC standard; EMC is qualified under UN R10 / CISPR 25 / ISO 11452.
- IEEE 802.1ASdm-2024 hot standby is consolidated into IEEE 802.1AS-2025; IEEE 802.1DG-2025 is the published automotive TSN profile while `P802.1DGei` remains in development. ISO 11898-1:2024 defines CAN FD/CAN XL framing; CAN XL is not credited for ASIL-D failover supervision.
- AUTOSAR CP/AP R26-11 (published 2026-12-01) supplies E2E Profile 4/5 and SecOC AEAD/nonce mechanisms, but vehicle-level freshness-resynchronisation policy after LV recovery is specified here and requires OEM calibration.
- Relative links use the resolved depth from `specs/105-zonal-power-failover/`: `../../../../docs/`, `../../../01c-sdv-zonal-architecture/`, `../../ecus/`, `../../audits/`, `../../domains/`, `../../web-evidence/`. All links resolve under `node scripts/check_repo.mjs`.

## References

1. [specification.md](specification.md), [plan.md](plan.md), [tasks.md](tasks.md), [design.md](design.md), [traceability-matrix.md](traceability-matrix.md), accessed 2026-12-26 (this feature set).
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md), [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md), [zcu-fl.md](../../ecus/zcu-fl.md), [zcu-fr.md](../../ecus/zcu-fr.md), [zcu-rl.md](../../ecus/zcu-rl.md), [zcu-rr.md](../../ecus/zcu-rr.md), [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), accessed 2026-12-26.
3. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
4. [LV 124:2013 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [testxchange LV 124 overview](https://www.testxchange.com/magazine/lab-tests-lv-124), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26.
5. [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26.
6. [AUTOSAR R26-11 release overview](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR FO PRS SecOC Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
