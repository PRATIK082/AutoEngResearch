# V-Model Plan: 105 — Zonal Power-Mode, LV/eFuse and Failover Engineering

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `105-zonal-power-failover`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only tooling not linked)  
**Upstream**: [specification.md](specification.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries) · [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

---

## 1. Plan Goal and V-Model Tailoring

This plan defines the paired development and verification work products for the 38 `REQ-ZPF-*` requirements and 8 `HAZ-ZPF-*` hazards in [specification.md](specification.md). Tailoring follows Automotive SPICE 4.1 (SYS.1, SYS.2, SWE.1–SWE.4), ISO 26262:2018 (HARA, TSR, SSR, FFI/DFA per ISO 26262-9:2018 Cl. 5.4.9 / Table 1, Cl. 6, Cl. 7), ISO 21448:2022 (SOTIF for timebase-driven fusion degradation), ISO/SAE 21434:2021 + UN R155 [2025/5] (power-mode and freshness security), LV 124 and ISO 16750-2:2023 (LV electrical loads), IEEE 802.1AS-2025 / 802.1ASdm-2024 (dual-domain gPTP hot standby), ISO 11898-1:2024 (CAN FD framing) and AUTOSAR CP/AP R26-11 (E2E, SecOC, BswM/EcuM, StbM, Dcm/Dem, S2S).

**Tailoring decisions (`**Implements**:` directives are mandatory on every implementation work item):**
1. `ECU-EN-EFUSE` is instantiated four times as a G2 regional smart-power function inside `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`; local hardware I2t/desat protection is credited for fast FTTI, while software protection and shed arbitration are G2 supervision only ([ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) §1.3).
2. `ECU-EN-PWR` on `HPC-CENTRAL` computes `PowerMode` and `shed_level`, but a loss of `HPC-CENTRAL` or SOME/IP must never block ASIL-D actuation or safe-state assertion (P0-6, `VLP-017`).
3. `ECU-SY-SAFE` remains the vehicle-level safe-state gate, yet is cross-monitored by independent windowed watchdogs in each zone safety island and in `ECU-CH-ESC`/`ECU-PT-VCU` so supervisor silence cannot blind detection (P0-1 / `VLP-027`).
4. Primary gPTP time transmitter resides in `ECU-NW-TSYNC` and the hot standby in `HPC-ADAS` on a distinct power/clock domain; `HPC-COCKPIT` is a time client and explicit Qbv/Qci bursting adversary, never a time authority (P0-2 / `VLP-009`, `VLP-010`).
5. Verification is paired at every level: `ATP` acceptance (vehicle/user view), `STP` system test, `ITP` integration test, `UTP` unit test.
6. All ASIL, CAL, FTTI, voltage, timing, debounce and 10 s hold-up figures not quoted from a primary standard are *(illustrative)* or *(assumption)* and are frozen only after OEM HARA, DFA, TARA and LV 124 / ISO 16750-2 calibration.

---

## 2. Work Products by V-Model Level

### 2.1 SYS.1 — Vehicle-Level System Requirements (`SYS-ZPF-001..005`)

| ID | Work Product | Implements / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|
| `SYS-ZPF-001` | Vehicle shall attribute wake sources, gate `BOOT_VEHICLE` -> `ACTIVE` on a four-ZCU heartbeat quorum, rail-stable confirmation and valid timebase, and latch unattributed wake | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004`, `HAZ-ZPF-003` | `ECU-EN-PWR`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-BD-BCM` | **Status**: Approved |
| `SYS-ZPF-002` | Vehicle shall survive 12 V sag, crank dips and `ECU-EN-DCDC` loss via deterministic staged shedding and confirmed brown-out reset with all-zone state resync before drive-enable | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-ENV-001`, `HAZ-ZPF-002` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS` | **Status**: Approved |
| `SYS-ZPF-003` | Vehicle shall prove ISO 26262-9 Cl. 7 DFA independence of 12 V feed, ground return, eFuse, clock/reset and supervisor for decomposed braking, steering, EPB and HV isolation | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-002`, `HAZ-ZPF-001` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ECU-EN-IBS`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | **Status**: Approved |
| `SYS-ZPF-004` | Vehicle shall maintain a valid fusion timebase through dual-domain gPTP hot standby and authenticated E2E/SecOC freshness resynchronisation after LV recovery without false accept or unsafe reject | `REQ-ZPF-FUN-007`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-002`, `REQ-ZPF-SEC-003`, `HAZ-ZPF-006`, `HAZ-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ZCU-FL/FR` | **Status**: Approved |
| `SYS-ZPF-005` | Vehicle shall keep power-mode, eFuse, ground-return, supervisor and sync-status dependent-failure evidence readable via UDS/SOVD and suppress cascade U-DTCs | `REQ-ZPF-DIAG-001`, `REQ-ZPF-DIAG-002`, `REQ-ZPF-DIAG-003`, `REQ-ZPF-DIAG-004` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-EN-EFUSE` | **Status**: Approved |

### 2.2 SYS.2 — System Architecture and TSR Allocation (`SYS-ZPF-006..010`)

| ID | Work Product | Implements / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|
| `SYS-ZPF-006` | Allocate power-mode arbitration and `shed_level` to `ECU-EN-PWR` on `HPC-CENTRAL`, four-zone eFuse I2t/inrush/trip supervision to `ECU-EN-EFUSE` inside `ZCU-FL/FR/RL/RR`, and `ECU-BD-BCM` legacy body I/O bridging | `REQ-ZPF-FUN-002`, `REQ-ZPF-FUN-003`, `REQ-ZPF-FUN-004`, `REQ-ZPF-IF-001` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-BD-BCM`, `ECU-EN-PWR`, `ECU-EN-EFUSE` | **Status**: Approved |
| `SYS-ZPF-007` | Allocate zone-loss debounce with alive-age and independent power/clock check to `ECU-SY-SAFE` and zone safety islands; interlock peer comfort reassignment with eFuse transfer and prohibit ASIL-D peer reassignment | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-IF-002` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-CH-ESC`, `ECU-PT-VCU` | **Status**: Approved |
| `SYS-ZPF-008` | Allocate dual-domain gPTP hot standby to `ECU-NW-TSYNC` (primary) and `HPC-ADAS` (standby), with `HPC-COCKPIT` as time client/Qbv adversary, `ECU-NW-SW` interworking and `ECU-NW-BGW` service propagation | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003`, `REQ-ZPF-CFG-002` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW`, `ECU-NW-BGW`, `ZCU-FL/FR/RL/RR` | **Status**: Approved |
| `SYS-ZPF-009` | Allocate freshness resync and firewall/IDS isolation to `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW` and `ECU-NW-TSYNC`, preserving deterministic safety-plane queues | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-SEC-004`, `REQ-ZPF-PERF-003` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ZCU-FL/FR` | **Status**: Approved |
| `SYS-ZPF-010` | Define ASIL-B(D) decomposed safety requirements under parent ASIL-D goals with ISO 26262-9 Cl. 7 DFA, actuator-side cross-monitor of `ECU-SY-SAFE`, and 10 s safety supply hold-up *(assumption)* | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-ENV-004`, `REQ-ZPF-PERF-004` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB`, `ZCU-FL/FR/RL/RR` | **Status**: Approved |

### 2.3 HWE.1–HWE.3 and SWE.2 Architecture (`ARCH-ZPF-001..010`)

| ID | V-Model Level | Work Product | Implements / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|---|
| `ARCH-ZPF-001` | HWE.1 | Dual independent 12 V feeds and dual chassis ground straps with return-path sense for `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB`, physically separate from zonal eFuse banks | `SYS-ZPF-003`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-002` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | **Status**: Approved |
| `ARCH-ZPF-002` | HWE.2 | Capacitor-backed or independent reserve safety rail with **10 s hold-up** *(assumption)* and independent clock/reset for `ECU-SY-SAFE` and zone safety islands | `SYS-ZPF-003`, `SYS-ZPF-010`, `REQ-ZPF-ENV-004`, `REQ-ZPF-PERF-004` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-DCDC`, `ZCU-FL/FR/RL/RR` | **Status**: Approved |
| `ARCH-ZPF-003` | HWE.2 | Hardware discrimination eFuse array with SPI current/voltage/temperature sense, I2t curves, capacitive inrush and hard-wired safe Enable independent of zone MCU | `SYS-ZPF-006`, `REQ-ZPF-FUN-004`, `REQ-ZPF-PERF-001` | `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-BD-BCM` | **Status**: Approved |
| `ARCH-ZPF-004` | HWE.3 | Primary/secondary gPTP domain separation: GNSS 1PPS + OCXO holdover in `ECU-NW-TSYNC`, independent oscillator and 12 V rail in `HPC-ADAS`, dual 1000BASE-T1 TSN PHYs | `SYS-ZPF-004`, `SYS-ZPF-008`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-BGW` | **Status**: Approved |
| `ARCH-ZPF-005` | SWE.2 | `SWC-ZPF-MODE` (power-mode FSM, wake attribution and four-ZCU quorum) on `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` | `SYS-ZPF-001`, `SYS-ZPF-006`, `REQ-ZPF-FUN-001`..`003` | `ECU-EN-PWR`, `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` | **Status**: Approved |
| `ARCH-ZPF-006` | SWE.2 | `SWC-ZPF-EFUSE` (I2t channel state, inrush, selective coordination, interlocked rail transfer) on four `ECU-EN-EFUSE` instances | `SYS-ZPF-002`, `SYS-ZPF-006`, `REQ-ZPF-FUN-004`, `REQ-ZPF-FUN-006` | `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-BD-BCM` | **Status**: Approved |
| `ARCH-ZPF-007` | SWE.2 | `SWC-ZPF-SUP` and `SWC-ZPF-FAILOVER` (alive-age debounce, actuator-side supervisor cross-monitor, interlocked failover) on `ECU-SY-SAFE` and zone safety islands | `SYS-ZPF-007`, `SYS-ZPF-010`, `REQ-ZPF-FUN-005`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-ESC`, `ECU-PT-VCU` | **Status**: Approved |
| `ARCH-ZPF-008` | SWE.2 | `SWC-ZPF-TSYNC` (dual-domain gPTP hot standby, interworking, skew rejection, StbM status) on `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT` client | `SYS-ZPF-004`, `SYS-ZPF-008`, `REQ-ZPF-FUN-007`, `REQ-ZPF-IF-003` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW` | **Status**: Approved |
| `ARCH-ZPF-009` | SWE.2 | `SWC-ZPF-FRESH` (authenticated E2E/SecOC freshness resync, monotonic HSM counters, zone-staged key rotation) | `SYS-ZPF-004`, `SYS-ZPF-009`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`..`003` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ZCU-FL/FR` | **Status**: Approved |
| `ARCH-ZPF-010` | SWE.2 | `SWC-ZPF-DIAG` (DTC/UDS/SOVD dependent-failure ledger, firewall/IDS queue isolation, signed variant calibration manifest) | `SYS-ZPF-005`, `REQ-ZPF-DIAG-001`..`004`, `REQ-ZPF-CFG-001`..`004` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-OTA` | **Status**: Approved |

### 2.4 SWE.1–SWE.4 Software Work Products (`MOD-ZPF-001..010`)

| ID | V-Model Level | Work Product | Implements / Source | Status |
|---|---|---|---|---|
| `MOD-ZPF-001` | SWE.1 | Software requirements for wake-source attribution, four-ZCU quorum, staged shed and confirmed brown-out reset | `ARCH-ZPF-005`, `REQ-ZPF-FUN-001`..`003`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-SAFE-004` | **Status**: Approved |
| `MOD-ZPF-002` | SWE.1 | Software requirements for eFuse I2t discrimination, stuck-on detection, interlocked rail transfer and independent supervisor cross-monitor | `ARCH-ZPF-006`, `ARCH-ZPF-007`, `REQ-ZPF-FUN-004`..`006`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006` | **Status**: Approved |
| `MOD-ZPF-003` | SWE.1 | Software requirements for dual-domain gPTP hot standby, skew rejection, authenticated freshness resync and diagnostic/calibration evidence | `ARCH-ZPF-008`, `ARCH-ZPF-009`, `ARCH-ZPF-010`, `REQ-ZPF-FUN-007`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`..`004` | **Status**: Approved |
| `MOD-ZPF-004` | SWE.3 | `PowerModeController` state machine (`OFF`..`QUIESCENT`), wake attribution and quorum gate | `ARCH-ZPF-005`, `MOD-ZPF-001`, `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-IF-001` | **Status**: Approved |
| `MOD-ZPF-005` | SWE.3 | `EfuseChannelGuard` I2t accumulator, inrush limiter, stuck-on detect and interlocked peer rail transfer | `ARCH-ZPF-006`, `MOD-ZPF-002`, `REQ-ZPF-FUN-004`, `REQ-ZPF-FUN-006`, `REQ-ZPF-PERF-001` | **Status**: Approved |
| `MOD-ZPF-006` | SWE.3 | `ZoneSupervisor` alive-age debounce, frozen-heartbeat rejection, actuator-side fail-safe on supervisor silence | `ARCH-ZPF-007`, `MOD-ZPF-002`, `REQ-ZPF-FUN-005`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006` | **Status**: Approved |
| `MOD-ZPF-007` | SWE.3 | `TimebaseArbiter` primary/standby gPTP time-transmitter selection, interworking, drift TLV and skew rejection | `ARCH-ZPF-008`, `MOD-ZPF-003`, `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003` | **Status**: Approved |
| `MOD-ZPF-008` | SWE.3 | `FreshnessResync` authenticated monotonic resync handshake, counter-wrap handling and bounded offline tolerance | `ARCH-ZPF-009`, `MOD-ZPF-003`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003` | **Status**: Approved |
| `MOD-ZPF-009` | SWE.4 | MISRA/CERT-oriented C guard snippet for alive-age plus dual-rail/ground independence check and authenticated resync gate | `MOD-ZPF-005`, `MOD-ZPF-006`, `MOD-ZPF-008`, `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SEC-003` | **Status**: Approved |
| `MOD-ZPF-010` | SWE.4 | Static resource policy: no dynamic allocation after init, bounded loops, static allocation, safety-plane queue priority and Dem/QSEv paths | `MOD-ZPF-004`..`MOD-ZPF-008`, `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003`, `REQ-ZPF-SEC-004` | **Status**: Approved |

---

## 3. Verification Specifications (`STP`, `ITP`, `UTP`)

| ID | Level | Verification Objective | Methods / Bench | Implements | Status |
|---|---|---|---|---|---|
| `STP-ZPF-001` | System test | Wake-source attribution, four-ZCU quorum, `BOOT_VEHICLE` -> `ACTIVE` gating and unattributed-wake EDR latch | Power-mode bench + multi-ECU HIL; `ATP-ZPF-FUN-001`, `ATP-ZPF-FUN-002`, `ATP-ZPF-SAFE-004` | `SYS-ZPF-001`, `SYS-ZPF-006` | **Status**: Approved |
| `STP-ZPF-002` | System test | Crank dip, 12 V sag, `SHED-1..4` order, `PWR-LV-CRITICAL` retention, brown-out reset and all-zone state resync | Voltage-profile bench + HIL; `ATP-ZPF-FUN-003`, `ATP-ZPF-FUN-004`, `ATP-ZPF-SAFE-003`, `ATP-ZPF-ENV-001` | `SYS-ZPF-002`, `SYS-ZPF-006` | **Status**: Approved |
| `STP-ZPF-003` | System test | DFA of 12 V, ground, eFuse, clock and supervisor; ground-open, LV-sag and supervisor-silence injection | ISO 26262-9 Cl. 7 DFA + HIL; `ATP-ZPF-SAFE-001`, `ATP-ZPF-SAFE-002`, `ATP-ZPF-SAFE-006`, `ATP-ZPF-ENV-002`, `ATP-ZPF-PERF-004` | `SYS-ZPF-003`, `SYS-ZPF-010` | **Status**: Approved |
| `STP-ZPF-004` | System test | Frozen-heartbeat rejection, interlocked peer reassignment and zero ASIL-D peer path | Bus-guardian stall + interlock HIL; `ATP-ZPF-FUN-005`, `ATP-ZPF-FUN-006`, `ATP-ZPF-SAFE-005`, `ATP-ZPF-IF-002` | `SYS-ZPF-007` | **Status**: Approved |
| `STP-ZPF-005` | System test | Primary GM loss, GNSS 1PPS spoof, holdover expiry, skew rejection and invalid-time fusion rejection | Grandmaster-loss + spoof HIL; `ATP-ZPF-FUN-007`, `ATP-ZPF-PERF-002`, `ATP-ZPF-SEC-002`, `ATP-ZPF-IF-003` | `SYS-ZPF-004`, `SYS-ZPF-008` | **Status**: Approved |
| `STP-ZPF-006` | System test | E2E/SecOC freshness resync after LV recovery, counter wrap, key rotation and stale-command rejection | Desync + replay fault injection; `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-001`, `ATP-ZPF-SEC-003`, `ATP-ZPF-IF-004` | `SYS-ZPF-004`, `SYS-ZPF-009` | **Status**: Approved |
| `STP-ZPF-007` | System test | Diagnostic DID/SOVD readout, DTC/freeze frame/EDR root-cause suppression, `0x29`/`0x27` gates and session restoration | Tester conformance + session-abort HIL; `ATP-ZPF-DIAG-001`..`004`, `ATP-ZPF-CFG-001`..`004` | `SYS-ZPF-005` | **Status**: Approved |
| `STP-ZPF-008` | System test | EMC, thermal, LV 124 / ISO 16750-2 qualification, WCET, bus load and firewall/IDS flood FFI | EMC + thermal chamber, LV 124 bench, flood soak; `ATP-ZPF-PERF-001`, `ATP-ZPF-PERF-003`, `ATP-ZPF-SEC-004`, `ATP-ZPF-ENV-003`, `ATP-ZPF-IF-001`, `ATP-ZPF-ENV-004` | `SYS-ZPF-001`..`SYS-ZPF-010` | **Status**: Approved |

| ID | Level | Verification Objective | Methods / Bench | Implements | Status |
|---|---|---|---|---|---|
| `ITP-ZPF-001` | Integration test | `ECU-EN-PWR` -> `ECU-NW-CGW` -> four ZCUs `PowerMode`/`shed_level` distribution and eFuse telemetry return | Multi-ECU bus trace; `ATP-ZPF-IF-001`, `ATP-ZPF-PERF-001`, `ATP-ZPF-FUN-002` | `ARCH-ZPF-005`, `ARCH-ZPF-006`, `SYS-ZPF-006` | **Status**: Approved |
| `ITP-ZPF-002` | Integration test | `ECU-EN-IBS`/`ECU-EN-DCDC` -> `ECU-EN-EFUSE` shed coordination and welded-FET safe enable | Power-bench HIL; `ATP-ZPF-FUN-003`, `ATP-ZPF-FUN-004`, `ATP-ZPF-SAFE-003` | `ARCH-ZPF-002`, `ARCH-ZPF-003`, `SYS-ZPF-002` | **Status**: Approved |
| `ITP-ZPF-003` | Integration test | `ECU-SY-SAFE` heartbeat debounce, frozen-frame rejection, peer interlock and actuator-side cross-monitor | HIL fault injection; `ATP-ZPF-FUN-005`, `ATP-ZPF-FUN-006`, `ATP-ZPF-SAFE-005`, `ATP-ZPF-SAFE-006` | `ARCH-ZPF-007`, `SYS-ZPF-007`, `SYS-ZPF-010` | **Status**: Approved |
| `ITP-ZPF-004` | Integration test | Dual-domain gPTP interworking across `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`, `HPC-COCKPIT` and four ZCUs | Timebase conformance bench; `ATP-ZPF-IF-003`, `ATP-ZPF-FUN-007`, `ATP-ZPF-PERF-002` | `ARCH-ZPF-004`, `ARCH-ZPF-008`, `SYS-ZPF-008` | **Status**: Approved |
| `ITP-ZPF-005` | Integration test | `ECU-SY-HSM`/`ECU-SY-SEC`/`ECU-NW-FW` authenticated freshness resync with `ZCU-FL`/`ZCU-FR` and `ECU-CH-EPS`/`ECU-CH-BBW` | SecOC/E2E HIL; `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-001`, `ATP-ZPF-SEC-003`, `ATP-ZPF-IF-004` | `ARCH-ZPF-009`, `SYS-ZPF-009` | **Status**: Approved |
| `ITP-ZPF-006` | Integration test | `ECU-NW-FW` deny-by-default rules and IDS flood isolation of safety-plane power/heartbeat queues | Network security bench; `ATP-ZPF-SEC-004`, `ATP-ZPF-PERF-003`, `ATP-ZPF-SEC-002` | `ARCH-ZPF-009`, `ARCH-ZPF-010`, `SYS-ZPF-009` | **Status**: Approved |
| `ITP-ZPF-007` | Integration test | `ECU-SY-DCM`/`ECU-SY-DEM`/`ECU-SY-EDR` DTC and DID readout through `ECU-NW-DIAG`, with `0x29`/`0x27` gates | Diagnostic integration bench; `ATP-ZPF-DIAG-001`..`004` | `ARCH-ZPF-010`, `SYS-ZPF-005` | **Status**: Approved |
| `ITP-ZPF-008` | Integration test | Variant manifest boot check, `ECU-SY-OTA` pre-activation calibration check and conservative fallback | Calibration-drift HIL; `ATP-ZPF-CFG-001`..`004`, `ATP-ZPF-ENV-003` | `ARCH-ZPF-010`, `SYS-ZPF-005` | **Status**: Approved |

| ID | Level | Verification Objective | Methods / Bench | Implements | Status |
|---|---|---|---|---|---|
| `UTP-ZPF-001` | Unit test | Wake-source plausibility, four-ZCU quorum logic and hysteresis | SIL unit + fault injection; `ATP-ZPF-FUN-001`, `ATP-ZPF-FUN-002`, `ATP-ZPF-SAFE-004` | `MOD-ZPF-001`, `MOD-ZPF-004` | **Status**: Approved |
| `UTP-ZPF-002` | Unit test | `SHED-1..4` determinism, brown-out reset confirmation and dual-inverted state latch | SIL unit + bit-flip; `ATP-ZPF-FUN-003`, `ATP-ZPF-SAFE-003` | `MOD-ZPF-001`, `MOD-ZPF-004`, `MOD-ZPF-009` | **Status**: Approved |
| `UTP-ZPF-003` | Unit test | I2t accumulator, inrush curve, discrimination window and stuck-on FET latch | SIL unit + current-profile injection; `ATP-ZPF-FUN-004`, `ATP-ZPF-PERF-001` | `MOD-ZPF-005`, `MOD-ZPF-009` | **Status**: Approved |
| `UTP-ZPF-004` | Unit test | Alive-age and wrong-image detection, frozen-frame rejection and supervisor-silence fail-safe branch | SIL unit + timing injection; `ATP-ZPF-FUN-005`, `ATP-ZPF-SAFE-005`, `ATP-ZPF-SAFE-006`, `ATP-ZPF-IF-002` | `MOD-ZPF-006`, `MOD-ZPF-009` | **Status**: Approved |
| `UTP-ZPF-005` | Unit test | Interlocked peer rail transfer and prohibition of ASIL-D reassignment | SIL state-transition test; `ATP-ZPF-FUN-006`, `ATP-ZPF-SEC-001` | `MOD-ZPF-005`, `MOD-ZPF-006` | **Status**: Approved |
| `UTP-ZPF-006` | Unit test | Time-transmitter selection, interworking, drift TLV and skew rejection thresholds | SIL timebase simulation; `ATP-ZPF-FUN-007`, `ATP-ZPF-PERF-002`, `ATP-ZPF-IF-003`, `ATP-ZPF-SEC-002` | `MOD-ZPF-007` | **Status**: Approved |
| `UTP-ZPF-007` | Unit test | Monotonic freshness resync, counter-wrap handling, bounded offline tolerance and replay rejection | SIL SecOC/E2E unit + wrap test; `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-001`, `ATP-ZPF-SEC-003`, `ATP-ZPF-IF-004` | `MOD-ZPF-008`, `MOD-ZPF-009` | **Status**: Approved |
| `UTP-ZPF-008` | Unit test | Static allocation, bounded loops, MISRA/CERT compliance, WCET slice, queue-priority policy and dual-rail/ground independence guard checks | Static analysis + WCET + unit guard tests; `ATP-ZPF-PERF-001`, `ATP-ZPF-PERF-003`, `ATP-ZPF-SEC-004`, `ATP-ZPF-DIAG-002`, `ATP-ZPF-SAFE-001`, `ATP-ZPF-SAFE-002`, `ATP-ZPF-ENV-002`, `ATP-ZPF-SEC-003` | `MOD-ZPF-009`, `MOD-ZPF-010` | **Status**: Approved |

---

## 4. Verification Matrix (Every `REQ-ZPF-*` to ATP / STP / ITP / UTP / Work Product / Canonical ECU ID)

| REQ ID | ATP | STP / ITP / UTP | SYS / ARCH / MOD | Canonical ECU ID(s) | Standard Source |
|---|---|---|---|---|---|
| `REQ-ZPF-FUN-001` | `ATP-ZPF-FUN-001` | `STP-ZPF-001`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `MOD-ZPF-001`, `MOD-ZPF-004` | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-BD-BCM`, `HPC-CENTRAL` | ISO 26262-9 Cl. 7; `VLP-004`; AUTOSAR R26-11 *(attribution assumption)* |
| `REQ-ZPF-FUN-002` | `ATP-ZPF-FUN-002` | `STP-ZPF-001`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-001`, `SYS-ZPF-006`, `ARCH-ZPF-005`, `MOD-ZPF-004` | `ECU-EN-PWR`, `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | `SYS1-SDV-001`; `VLP-004`; ISO 26262-9 Cl. 7 |
| `REQ-ZPF-FUN-003` | `ATP-ZPF-FUN-003` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-002` | `SYS-ZPF-002`, `ARCH-ZPF-002`, `ARCH-ZPF-005`, `MOD-ZPF-001`, `MOD-ZPF-004` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS` | LV 124 E-11; ISO 16750-2:2023; `VLP-003`, `VLP-026` |
| `REQ-ZPF-FUN-004` | `ATP-ZPF-FUN-004` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-003` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `MOD-ZPF-002`, `MOD-ZPF-005` | `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-SY-SAFE`, `ECU-SY-DEM` | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md); LV 124 E-17/E-22 *(curves illustrative)* |
| `REQ-ZPF-FUN-005` | `ATP-ZPF-FUN-005` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `MOD-ZPF-002`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-CH-ESC`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-006`; AUTOSAR E2E R26-11 |
| `REQ-ZPF-FUN-006` | `ATP-ZPF-FUN-006` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-005` | `SYS-ZPF-007`, `ARCH-ZPF-006`, `ARCH-ZPF-007`, `MOD-ZPF-005`, `MOD-ZPF-006` | `ZCU-RL`, `ZCU-RR`, `ZCU-FL`, `ZCU-FR`, `ECU-EN-EFUSE`, `ECU-BD-BCM`, `ECU-BD-DCM-RL` | `VLP-005`; `ALG-SDV-002`; ISO 26262-9 Cl. 5.4.9 / Table 1 |
| `REQ-ZPF-FUN-007` | `ATP-ZPF-FUN-007` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006` | `SYS-ZPF-004`, `SYS-ZPF-008`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `MOD-ZPF-003`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-AD-SF`, `ZCU-FL/FR/RL/RR` | IEEE 802.1AS-2025; IEEE 802.1ASdm-2024; ISO 21448:2022; `VLP-009` |
| `REQ-ZPF-FUN-008` | `ATP-ZPF-FUN-008` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007` | `SYS-ZPF-004`, `SYS-ZPF-009`, `ARCH-ZPF-009`, `MOD-ZPF-003`, `MOD-ZPF-008` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ZCU-FL/FR`, `ECU-CH-BBW`, `ECU-CH-EPS` | AUTOSAR CP/AP R26-11 SecOC/E2E; `VLP-012`; P0-3 *(tolerance assumption)* |
| `REQ-ZPF-PERF-001` | `ATP-ZPF-PERF-001` | `STP-ZPF-008`, `ITP-ZPF-001`, `UTP-ZPF-003`, `UTP-ZPF-008` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `MOD-ZPF-005`, `MOD-ZPF-010` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-EN-EFUSE` | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) *(timings illustrative)* |
| `REQ-ZPF-PERF-002` | `ATP-ZPF-PERF-002` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006` | `SYS-ZPF-008`, `ARCH-ZPF-004`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW` | IEEE 802.1AS-2025 / 802.1ASdm-2024 *(switchover and holdover illustrative)* |
| `REQ-ZPF-PERF-003` | `ATP-ZPF-PERF-003` | `STP-ZPF-008`, `ITP-ZPF-006`, `UTP-ZPF-008` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-SAFE`, `ECU-NW-DIAG` | UN R155 [2025/5] Annex 5; `VLP-022` *(10 ms assumption)* |
| `REQ-ZPF-PERF-004` | `ATP-ZPF-PERF-004` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-010`, `ARCH-ZPF-002`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-027`; 10 s hold-up *(assumption)* |
| `REQ-ZPF-SAFE-001` | `ATP-ZPF-SAFE-001` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-008` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `MOD-ZPF-009` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | ISO 26262-9:2018 Cl. 5.4.9 / Table 1 + Cl. 7 DFA; `VLP-008`, `VLP-025` |
| `REQ-ZPF-SAFE-002` | `ATP-ZPF-SAFE-002` | `STP-ZPF-003`, `ITP-ZPF-002`, `UTP-ZPF-008` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `MOD-ZPF-009` | `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ECU-EN-IBS`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | ISO 26262-9 Cl. 7 DFI; `HWE-SDV-002`; P0-1 |
| `REQ-ZPF-SAFE-003` | `ATP-ZPF-SAFE-003` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-002` | `SYS-ZPF-002`, `ARCH-ZPF-002`, `MOD-ZPF-001` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR` | ISO 26262-9 Cl. 7; `VLP-026`; `NFR-SDV-003` |
| `REQ-ZPF-SAFE-004` | `ATP-ZPF-SAFE-004` | `STP-ZPF-001`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `MOD-ZPF-004` | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-SY-EDR`, `HPC-CENTRAL` | `VLP-004`; `SYS1-SDV-001`; ISO 26262-6 E2E |
| `REQ-ZPF-SAFE-005` | `ATP-ZPF-SAFE-005` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-004`, `UTP-ZPF-005` | `SYS-ZPF-007`, `ARCH-ZPF-006`, `ARCH-ZPF-007`, `MOD-ZPF-005`, `MOD-ZPF-006`, `MOD-ZPF-009` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-CH-ESC`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-005`, `VLP-006`; `ALG-SDV-002` |
| `REQ-ZPF-SAFE-006` | `ATP-ZPF-SAFE-006` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-010`, `ARCH-ZPF-002`, `ARCH-ZPF-007`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW`, `ECU-CH-ESC`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-027`; `SF-SDV-003`, `SF-SDV-004` |
| `REQ-ZPF-SEC-001` | `ATP-ZPF-SEC-001` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-005`, `UTP-ZPF-007` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `MOD-ZPF-008` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-EN-EFUSE`, `ZCU-FL/FR`, `ECU-NW-FW` | AUTOSAR CP/AP R26-11 SecOC/E2E; UN R155 [2025/5] Annex 5 |
| `REQ-ZPF-SEC-002` | `ATP-ZPF-SEC-002` | `STP-ZPF-005`, `ITP-ZPF-004`, `ITP-ZPF-006`, `UTP-ZPF-006` | `SYS-ZPF-004`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-AD-SF`, `ECU-SY-SEC` | IEEE 802.1AS-2025; IEEE 802.1ASdm-2024; ISO/SAE 21434:2021 |
| `REQ-ZPF-SEC-003` | `ATP-ZPF-SEC-003` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `MOD-ZPF-008`, `MOD-ZPF-009` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ZCU-FL/FR` | AUTOSAR CP/AP R26-11 SecOC AEAD/nonce; `VLP-012`, `VLP-013` |
| `REQ-ZPF-SEC-004` | `ATP-ZPF-SEC-004` | `STP-ZPF-008`, `ITP-ZPF-006`, `UTP-ZPF-008` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-NW-DIAG`, `ECU-SY-SAFE` | UN R155 [2025/5] Annex 5; `VLP-021`, `VLP-022` |
| `REQ-ZPF-DIAG-001` | `ATP-ZPF-DIAG-001` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | ISO 14229-1:2026 `0x22`; ISO 13400-2:2025; SOVD R26-11 |
| `REQ-ZPF-DIAG-002` | `ATP-ZPF-DIAG-002` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-SY-VHM` | ISO 14229-1:2026 `0x19`; `VLP-028`; P2-3 |
| `REQ-ZPF-DIAG-003` | `ATP-ZPF-DIAG-003` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-EN-EFUSE`, `ECU-SY-SAFE` | ISO 14229-1:2026 `0x27` + `0x29`; `VLP-020` |
| `REQ-ZPF-DIAG-004` | `ATP-ZPF-DIAG-004` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-EN-EFUSE`, `ECU-SY-DCM` | ISO 13400-2:2025 (TLS/firewall optional); `0xE0` secured routing activation |
| `REQ-ZPF-CFG-001` | `ATP-ZPF-CFG-001` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `HPC-CENTRAL`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | `VLP-028`; AUTOSAR R26-11 *(signed manifest assumption)* |
| `REQ-ZPF-CFG-002` | `ATP-ZPF-CFG-002` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-006` | `SYS-ZPF-004`, `SYS-ZPF-008`, `ARCH-ZPF-004`, `ARCH-ZPF-010` | `VAR-CEV-001`/`PSUV-001`/`CVAN-001` hosts; `ECU-EN-EFUSE`, `HPC-ADAS`, `HPC-COCKPIT` | IEEE 802.1AS-2025; LV 124 *(variant allocation assumption)* |
| `REQ-ZPF-CFG-003` | `ATP-ZPF-CFG-003` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `HPC-CENTRAL`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | ISO 26262-9 Cl. 7; ASPICE 4.1 *(calibration assumption)* |
| `REQ-ZPF-CFG-004` | `ATP-ZPF-CFG-004` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-OTA`, `HPC-CENTRAL` | `VLP-028`; UN R156 01 calibration applicability *(assumption)* |
| `REQ-ZPF-IF-001` | `ATP-ZPF-IF-001` | `STP-ZPF-008`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-006`, `ARCH-ZPF-005`, `ARCH-ZPF-006`, `MOD-ZPF-004` | `ECU-EN-PWR`, `ECU-NW-CGW`, `ZCU-FL/FR/RL/RR`, `ECU-EN-EFUSE` | AUTOSAR R26-11 SOME/IP + S2S; ISO 11898-1:2024 |
| `REQ-ZPF-IF-002` | `ATP-ZPF-IF-002` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW` | AUTOSAR CP R26-11 E2E Library; `VLP-006` *(debounce illustrative)* |
| `REQ-ZPF-IF-003` | `ATP-ZPF-IF-003` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006` | `SYS-ZPF-008`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-BGW`, `ZCU-FL/FR/RL/RR` | IEEE 802.1AS-2025; IEEE 802.1ASdm-2024; AUTOSAR StbM |
| `REQ-ZPF-IF-004` | `ATP-ZPF-IF-004` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `MOD-ZPF-008` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ZCU-FL/FR`, `ECU-CH-BBW`, `ECU-CH-EPS` | AUTOSAR R26-11 SecOC/E2E; ISO 11898-1:2024 |
| `REQ-ZPF-ENV-001` | `ATP-ZPF-ENV-001` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-003` | `SYS-ZPF-002`, `ARCH-ZPF-003`, `MOD-ZPF-005` | `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-DCDC`, `ZCU-FL/FR/RL/RR` | [LV 124 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) |
| `REQ-ZPF-ENV-002` | `ATP-ZPF-ENV-002` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-008` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `MOD-ZPF-009` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | ISO 26262-9 Cl. 7 DFI; `VLP-025`; P0-1 |
| `REQ-ZPF-ENV-003` | `ATP-ZPF-ENV-003` | `STP-ZPF-008`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `ARCH-ZPF-004`, `MOD-ZPF-010` | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-TSYNC` | UN R10 07 series; CISPR 25 / ISO 11452; ISO 16750-4 |
| `REQ-ZPF-ENV-004` | `ATP-ZPF-ENV-004` | `STP-ZPF-003`, `STP-ZPF-008`, `ITP-ZPF-002`, `UTP-ZPF-008` | `SYS-ZPF-003`, `SYS-ZPF-010`, `ARCH-ZPF-002`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-PT-HV-JB`, `ZCU-FL/FR/RL/RR` | LV 124 E-19 *(parked current)*; 10 s hold-up *(assumption)*; P0-1/P0-5 |

---

## 5. Entry and Exit Gates

| Phase | Entry Gate | Exit Gate (`**Status**: Approved` evidence) |
|---|---|---|
| SYS.1 | Approved 153-ID census, `VLP-001..028` audit, variant matrix | All `SYS-ZPF-001..005` approved; parent safety goals and ISO 26262-9 Cl. 7 DFA initiators listed; `STP-ZPF-001..003` authored |
| SYS.2 | Approved `SYS-ZPF-001..005`, HARA/TSR, TARA draft | All `SYS-ZPF-006..010` approved; dual-feed/dual-ground, dual-domain timebase and independent supervisor topology signed; `ITP-ZPF-001..008` authored |
| HWE / SWE.2 | Approved `SYS-ZPF-006..010`, eFuse channel map and clock/power tree | All `ARCH-ZPF-001..010` approved; DFA independence and 10 s hold-up *(assumption)* budget baselined |
| SWE.1 | Approved `ARCH-ZPF-*`, `HAZ-ZPF-001..008` | `MOD-ZPF-001..003` approved; every `REQ-ZPF-*` has a paired `ATP-ZPF-*` |
| SWE.3 | Approved `MOD-ZPF-001..003`, architecture interfaces | `MOD-ZPF-004..008` approved; state machines, ports and fail-safe logic reviewed; `UTP-ZPF-001..008` authored |
| SWE.4 | Approved `MOD-ZPF-004..008`, MISRA/CERT policy | `MOD-ZPF-009..010` approved; static analysis clean or deviation-recorded; WCET slice measured |
| Integration | Units built and `UTP` passed | `ITP-ZPF-001..008` passed on HIL/interface bench; no open High findings |
| System / Acceptance | `ITP` passed; DFA/EMC/LV 124 evidence sampled | `STP-ZPF-001..008` and `ATP-ZPF-*` passed; calibration ledger signed; [traceability-matrix.md](traceability-matrix.md) bidirectional check clean |

**Implements-directive guard:** no implementation task, code unit or test record may assert an `**Implements**:` directive targeting an ID not present in Section 2 or Section 3 with a corresponding upstream `REQ-ZPF-*` in [traceability-matrix.md](traceability-matrix.md). All gates carry **Status**: Approved at plan level; completion evidence is recorded in [tasks.md](tasks.md).

---

## Reality Cross-Check

| Plan assumption | Primary-source check | Consequence |
|---|---|---|
| `ASIL-B(D)` decomposition across power, eFuse, ground and supervisor | ISO 26262-9:2018 Cl. 5.4.9 / Table 1 decomposes safety **requirements** only; Cl. 7 requires DFA of shared initiators | `ARCH-ZPF-001`, `ARCH-ZPF-002` and `STP-ZPF-003` demand dual feed/return and HIL ground-open + LV-sag proof before decomposition credit |
| 10 s safety supply hold-up | Not mandated by ISO 26262, LV 124 or ISO 16750-2; vehicle-level safe-stop energy assumption | Explicitly *(assumption)*; `ATP-ZPF-ENV-004` requires end-of-life battery and worst-case load discharge measurement |
| eFuse local hardware discrimination < *(illustrative: 20 ms)* | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) §1.2 cites sub-ms to multi-second discrimination windows depending on wire class; I2t curve values are study-specific | `REQ-ZPF-PERF-001` and `UTP-ZPF-003` require OEM harness/load survey before curve freeze |
| LV 124 and ISO 16750-2 electrical scope | LV 124 Part I E-01..E-23 (E-05, E-11, E-17, E-19, E-22); ISO 16750-2:2023 code A 6–16 V and 18 V / 60 min; LV 124 is not an EMC standard | `STP-ZPF-002`, `STP-ZPF-008` separate electrical load tests from UN R10 / CISPR 25 EMC |
| Dual-domain gPTP hot standby | IEEE 802.1ASdm-2024 consolidated into IEEE 802.1AS-2025; automotive profile is IEEE 802.1DG-2025 while `P802.1DGei` remains in development | `ARCH-ZPF-004` anchors to 802.1AS-2025 / 802.1ASdm-2024; *(illustrative)* 250 ms switchover and 30 s holdover need OEM measurement |
| Freshness resync after LV recovery | AUTOSAR CP/AP R26-11 SecOC AEAD/nonce management and E2E Profile 4/5 provide mechanisms but no vehicle-level resync handshake | `MOD-ZPF-008` and `STP-ZPF-006` define authenticated monotonic resync; offline tolerance is *(assumption)* |
| `0x29` vs `0x27` and DoIP TLS optionality | ISO 14229-1:2026 retains `0x29` and `0x27`; ISO 13400-2:2025 marks TLS and DoIP firewall optional | `STP-ZPF-007` tests the configured variant gate rather than assuming TLS active |
| Relative link depth from `specs/105-zonal-power-failover/` | Correct resolved links are `../../../../docs/`, `../../../01c-sdv-zonal-architecture/`, `../../ecus/`, `../../audits/`, `../../domains/`, `../../web-evidence/` | All links resolve under `node scripts/check_repo.mjs`; no local-only paths linked |

---

## References

1. [specification.md](specification.md), [design.md](design.md), [tasks.md](tasks.md), [traceability-matrix.md](traceability-matrix.md), [level-chain.md](level-chain.md) — accessed 2026-12-26 (this feature set).
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md), [02-power-modes-and-energy-orchestration.md](../../../01c-sdv-zonal-architecture/modules/02-power-modes-and-energy-orchestration.md), [06-energy-charging-thermal.md](../../web-evidence/06-energy-charging-thermal.md), [07-zonal-gateways-and-hpc.md](../../web-evidence/07-zonal-gateways-and-hpc.md) — accessed 2026-12-26.
3. [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md), [zcu-fl.md](../../ecus/zcu-fl.md), [zcu-fr.md](../../ecus/zcu-fr.md), [zcu-rl.md](../../ecus/zcu-rl.md), [zcu-rr.md](../../ecus/zcu-rr.md) — accessed 2026-12-26.
4. [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) — accessed 2026-12-26 (toolchain and deliverable contract).
5. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
6. [LV 124:2013 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [testxchange LV 124 overview](https://www.testxchange.com/magazine/lab-tests-lv-124), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26.
7. [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26.
8. [AUTOSAR R26-11 release overview](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR FO PRS SecOC Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
