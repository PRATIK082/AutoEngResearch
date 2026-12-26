# V-Model Plan: 102 — SDV OTA Software Campaign, A/B Rollback and RXSWIN Gate

**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Feature ID**: `102-sdv-ota-rollback-campaign`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only tooling not linked)  
**Upstream**: [specification.md](specification.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

---

## 1. Plan Goal and V-Model Tailoring

This plan defines the paired development and verification work products for the 36 `REQ-OTA-*` requirements and 7 `HAZ-OTA-*` hazards in [specification.md](specification.md). Tailoring follows Automotive SPICE 4.1 (SYS.1, SYS.2, SWE.1–SWE.4), ISO 26262:2018 (HARA, TSR, SSR, FFI/DFA), ISO/SAE 21434:2021 (TARA, CAL, CSMS alignment), ISO 24089:2023 + Amd 1:2024 (software update engineering), UN R155 [2025/5] (CSMS/SUMS) and UN R156 + 01 series (SUMS, RXSWIN `7.1.1.3`/`7.1.4`, rollback/safe state).

**Tailoring decisions (`Implements` directives are mandatory on every implementation work item):**
1. `ECU-SY-OTA` is the vehicle-level V-UCM orchestrator; `ECU-SY-UCM` is the per-host AUTOSAR AP UCM. The split follows AUTOSAR R24-11 SWS UCM (document 888) and SWS V-UCM (document 1090).
2. UCM itself provides no client authentication (AUTOSAR R24-11 §7.10); authentication and access control are allocated to `ECU-IF-TEL` (TLS 1.3 mTLS), `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW` and `ECU-SY-DCM` (`0x29`/`0x27`).
3. `ECU-SY-SEC` is a central correlator/IdsM with distributed sensors in `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-DCM` and the zones, not a single sniffing box.
4. Verification is paired at every level: `ATP` acceptance (vehicle/user view), `STP` system test, `ITP` integration test, `UTP` unit test.
5. All ASIL, CAL, FTTI, timing, voltage, power and storage numbers not quoted from a primary standard are *(illustrative)* or *(assumption)* and are frozen only after OEM HARA, TARA and SUMS calibration.

---

## 2. Work Products by V-Model Level

### 2.1 SYS.1 — Vehicle-Level System Requirements (`SYS-OTA-001..005`)

| ID | Work Product | Implements / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|
| `SYS-OTA-001` | Vehicle shall accept an OTA campaign only when every assessed Regulation X approval has a dedicated RXSWIN (UN R156 01 `7.1.1.3`/`7.1.4`) and the vehicle configuration matches the signed package | `REQ-OTA-FUN-001`, `REQ-OTA-CFG-002`, `HAZ-OTA-005` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-IF-TEL`, `HPC-CENTRAL` | **Status**: Approved |
| `SYS-OTA-002` | Vehicle shall present purpose, changes, expected duration and unavailable functions before execution and report outcome afterwards (UN R156 `7.2.2.2`, `7.2.2.4`) | `REQ-OTA-FUN-002`, `REQ-OTA-ENV-001`, `HAZ-OTA-001`, `HAZ-OTA-007` | `HPC-CENTRAL`, `ECU-SY-OTA`, `ECU-SY-VHM` | **Status**: Approved |
| `SYS-OTA-003` | Vehicle shall prevent driving where unsafe execution could occur and shall maintain a verified safe state throughout activation (UN R156 `7.2.2.1.3`, `7.2.2.3`) | `REQ-OTA-SAFE-001`, `REQ-OTA-SAFE-002`, `HAZ-OTA-001` | `ECU-SY-SAFE`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `SYS-OTA-004` | Vehicle shall restore the previous software version or enter a safe state after a failed or interrupted update with sufficient power including recovery (UN R156 `7.2.2.1.1`, `7.2.2.1.2`) | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `HAZ-OTA-003` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-EN-IBS` | **Status**: Approved |
| `SYS-OTA-005` | Vehicle shall keep RXSWIN, installed versions, integrity data and campaign history readable via OBD/DoIP and SOVD, protected against unauthorised manipulation (UN R156 `7.2.1.2`, Annex 1) | `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003`, `HAZ-OTA-005` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-OTA`, `ECU-SY-PKI` | **Status**: Approved |

### 2.2 SYS.2 — System Architecture and TSR Allocation (`SYS-OTA-006..010`)

| ID | Work Product | Implements / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|
| `SYS-OTA-006` | Allocate V-UCM campaign orchestration to `ECU-SY-OTA` on `HPC-CENTRAL` and per-host UCM/secure-boot activation to `HPC-CENTRAL` and `ZCU-FL/FR/RL/RR`; define one consistency set per campaign | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-004`, `REQ-OTA-FUN-005` | `ECU-SY-OTA`, `ECU-SY-UCM`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `SYS-OTA-007` | Allocate the backend TLS 1.3 mTLS tunnel to `ECU-IF-TEL` and gateway DoIP/SOME/IP distribution to `ECU-NW-CGW` with `ECU-NW-DIAG` routing | `REQ-OTA-FUN-003`, `REQ-OTA-FUN-005`, `REQ-OTA-IF-001`, `REQ-OTA-DIAG-002` | `ECU-IF-TEL`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW` | **Status**: Approved |
| `SYS-OTA-008` | Allocate firewall DPI, SecOC/MACsec and distributed IdsM sensors/correlation to `ECU-NW-FW`, `ECU-SY-SEC` and `ECU-SY-SOC` with rollback-path availability | `REQ-OTA-SEC-004`, `REQ-OTA-SEC-005`, `REQ-OTA-PERF-002`, `HAZ-OTA-004`, `HAZ-OTA-006` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-SOC` | **Status**: Approved |
| `SYS-OTA-009` | Allocate E2E-protected safe-state, energy and thermal votes to `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE` and `ECU-SY-VHM`, with abort/defer reactions | `REQ-OTA-IF-002`, `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002`, `REQ-OTA-SAFE-002` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-SY-VHM`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `SYS-OTA-010` | Define ASIL-B(D) decomposed safety requirements under parent safety goals with ISO 26262-9 Clause 7 DFA and strict safety-plane separation | `REQ-OTA-SAFE-003`, `REQ-OTA-SAFE-004`, `HAZ-OTA-002` | `ECU-SY-SAFE`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |

### 2.3 HWE.1–HWE.3 and SWE.2 Architecture (`ARCH-OTA-001..010`)

| ID | V-Model Level | Work Product | Implements / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|---|
| `ARCH-OTA-001` | HWE.1 | Dual-bank read-while-write A/B flash or external staging flash with immutable bootloader partition on every A/B host; >= 2x active image margin *(assumption)* | `SYS-OTA-004`, `SYS-OTA-006`, `REQ-OTA-CFG-001` | `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL` | **Status**: Approved |
| `ARCH-OTA-002` | HWE.2 | HSM / OTP root-of-trust with monotonic anti-rollback counters, key storage and measured-boot reporting; no private key export | `SYS-OTA-001`, `SYS-OTA-006`, `REQ-OTA-SEC-002`, `REQ-OTA-IF-003` | `ECU-SY-HSM`, `ECU-SY-BOOT`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `ARCH-OTA-003` | HWE.2 | Independent safety-island supply, clock and hard-wired inhibit/safe-state I/O separated from update, diagnostic and connectivity planes | `SYS-OTA-003`, `SYS-OTA-010`, `REQ-OTA-SAFE-003` | `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` | **Status**: Approved |
| `ARCH-OTA-004` | HWE.3 | Watchdog, power-fail supervisor, 12 V battery sensing and eFuse keep-awake budget sized for full campaign plus recovery | `SYS-OTA-002`, `SYS-OTA-004`, `REQ-OTA-ENV-001`, `REQ-OTA-ENV-003` | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `HPC-CENTRAL` | **Status**: Approved |
| `ARCH-OTA-005` | SWE.2 | `SWC-OTA-CAMPAIGN` (V-UCM orchestrator) with `ara::com` and State Management ports on `ECU-SY-OTA` | `SYS-OTA-001`, `SYS-OTA-006`, `REQ-OTA-FUN-001`..`005` | `ECU-SY-OTA`, `HPC-CENTRAL` | **Status**: Approved |
| `ARCH-OTA-006` | SWE.2 | `SWC-OTA-SLOTMGR` (A/B slot manager) and `ECU-SY-BOOT` measured-boot service per A/B host | `SYS-OTA-004`, `SYS-OTA-006`, `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `ARCH-OTA-007` | SWE.2 | `SWC-OTA-RXSWIN` integrity-protected RXSWIN/DID store with UDS `0x22` and SOVD readout | `SYS-OTA-001`, `SYS-OTA-005`, `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-NW-DIAG` | **Status**: Approved |
| `ARCH-OTA-008` | SWE.2 | `SWC-OTA-GWDIST` gateway distributor: SOME/IP service forwarding, DoIP routing activation allowlist, UDS/ISO-TP and signal-to-service translation | `SYS-OTA-007`, `REQ-OTA-FUN-005`, `REQ-OTA-IF-001`, `REQ-OTA-IF-004`, `REQ-OTA-DIAG-002` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW` | **Status**: Approved |
| `ARCH-OTA-009` | SWE.2 | `SWC-OTA-WATCHDOG` rollback watchdog and safety-plane inhibit adapter driven by DM/EDR evidence | `SYS-OTA-003`, `SYS-OTA-004`, `SYS-OTA-009`, `REQ-OTA-PERF-004` | `ECU-SY-SAFE`, `ECU-SY-UCM`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `ARCH-OTA-010` | SWE.2 | `SWC-OTA-SECURITY` and `SWC-OTA-TUNNEL`: SecOC/MACsec, firewall DPI, IdsM/QSEv, TLS 1.3 mTLS backend tunnel | `SYS-OTA-007`, `SYS-OTA-008`, `REQ-OTA-SEC-001`..`006`, `REQ-OTA-SEC-006` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-IF-TEL`, `ECU-SY-SOC` | **Status**: Approved |

### 2.4 SWE.1–SWE.4 Software Work Products (`MOD-OTA-001..010`)

| ID | V-Model Level | Work Product | Implements / Source | Status |
|---|---|---|---|---|
| `MOD-OTA-001` | SWE.1 | Software requirements for manifest/signature/hash/anti-rollback verification and RXSWIN precondition gate | `ARCH-OTA-005`, `ARCH-OTA-007`, `REQ-OTA-FUN-001`, `REQ-OTA-FUN-004`, `REQ-OTA-SEC-001`..`003` | **Status**: Approved |
| `MOD-OTA-002` | SWE.1 | Software requirements for E2E-precondition voting, energy/thermal gating and safety-plane FFI | `ARCH-OTA-003`, `ARCH-OTA-009`, `REQ-OTA-IF-002`, `REQ-OTA-SAFE-002`, `REQ-OTA-SAFE-003` | **Status**: Approved |
| `MOD-OTA-003` | SWE.1 | Software requirements for diagnostics, SOVD/UDS DID readout, Dem/EDR evidence and QSEv reporting | `ARCH-OTA-007`, `ARCH-OTA-010`, `REQ-OTA-DIAG-001`..`004`, `REQ-OTA-SEC-006` | **Status**: Approved |
| `MOD-OTA-004` | SWE.3 | `CampaignOrchestrator` state machine (`kVehiclePackageTransferring` -> `kVehicleChecking` -> `kCancelling`/`kRollingBackFailed`) | `ARCH-OTA-005`, `MOD-OTA-001`, `REQ-OTA-FUN-002`, `REQ-OTA-FUN-003`, `REQ-OTA-FUN-005` | **Status**: Approved |
| `MOD-OTA-005` | SWE.3 | `SlotManager` dual-inverted A/B metadata, bounded boot retries and commit/fallback logic | `ARCH-OTA-006`, `MOD-OTA-001`, `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-CFG-001` | **Status**: Approved |
| `MOD-OTA-006` | SWE.3 | `RxswinDidStore` signed approval-to-RXSWIN mapping, DID encoding and tamper detection | `ARCH-OTA-007`, `MOD-OTA-001`, `REQ-OTA-FUN-001`, `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003` | **Status**: Approved |
| `MOD-OTA-007` | SWE.3 | `GatewayDistributor` DoIP allowlist, routing activation, SOME/IP forwarding and rate limiting | `ARCH-OTA-008`, `MOD-OTA-003`, `REQ-OTA-FUN-005`, `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-002` | **Status**: Approved |
| `MOD-OTA-008` | SWE.3 | `RollbackWatchdog` supervision timing, safe-state vote and rollback escalation | `ARCH-OTA-009`, `MOD-OTA-002`, `REQ-OTA-SAFE-001`, `REQ-OTA-PERF-004` | **Status**: Approved |
| `MOD-OTA-009` | SWE.4 | MISRA/CERT-oriented C guard snippet for full-digest comparison, dual-inverted slot state and RXSWIN presence gate | `MOD-OTA-005`, `MOD-OTA-006`, `REQ-OTA-FUN-001`, `REQ-OTA-SAFE-004`, `REQ-OTA-SEC-001` | **Status**: Approved |
| `MOD-OTA-010` | SWE.4 | Static resource policy: no dynamic allocation after init, bounded loops, full-digest compare without early exit, Dem/QSEv error paths | `MOD-OTA-004`, `MOD-OTA-007`, `MOD-OTA-008`, `REQ-OTA-PERF-001`, `REQ-OTA-SEC-005` | **Status**: Approved |

---

## 3. Verification Specifications (`STP`, `ITP`, `UTP`)

| ID | Level | Verification Objective | Methods / Bench | Implements | Status |
|---|---|---|---|---|---|
| `STP-OTA-001` | System test | RXSWIN 01-series `7.1.1.3`/`7.1.4` acceptance and rejection, DID readout, user notice and outcome reporting | Vehicle HIL + SUMS register audit; `ATP-OTA-FUN-001`, `ATP-OTA-DIAG-001`, `ATP-OTA-CFG-002` | `SYS-OTA-001`, `SYS-OTA-002`, `SYS-OTA-005` | **Status**: Approved |
| `STP-OTA-002` | System test | Safe-state, drive-inhibit, energy and thermal gating under fault injection | Vehicle HIL + environmental chamber; `ATP-OTA-FUN-002`, `ATP-OTA-SAFE-001`, `ATP-OTA-SAFE-002`, `ATP-OTA-ENV-001`, `ATP-OTA-ENV-002` | `SYS-OTA-002`, `SYS-OTA-003`, `SYS-OTA-009` | **Status**: Approved |
| `STP-OTA-003` | System test | Failed/interrupted update rollback or safe state within one power cycle with sufficient recovery energy | Power-cut bench + HIL; `ATP-OTA-FUN-006`, `ATP-OTA-SAFE-004`, `ATP-OTA-PERF-004`, `ATP-OTA-CFG-004` | `SYS-OTA-003`, `SYS-OTA-004`, `SYS-OTA-010` | **Status**: Approved |
| `STP-OTA-004` | System test | Signature/digest/anti-rollback negative tests at orchestrator and target, authorised recovery path | SIL/HIL negative security testing; `ATP-OTA-FUN-004`, `ATP-OTA-SEC-001`, `ATP-OTA-SEC-002`, `ATP-OTA-IF-003` | `SYS-OTA-001`, `SYS-OTA-006` | **Status**: Approved |
| `STP-OTA-005` | System test | End-to-end resumable TLS 1.3 download, configuration matching, delta applicability and full-package fallback | Network-loss HIL; `ATP-OTA-FUN-003`, `ATP-OTA-CFG-001`, `ATP-OTA-CFG-002`, `ATP-OTA-CFG-003`, `ATP-OTA-IF-001` | `SYS-OTA-001`, `SYS-OTA-006`, `SYS-OTA-007` | **Status**: Approved |
| `STP-OTA-006` | System test | Multi-ECU consistency-set abort/cancel and safe-state transition with one failing target | Multi-target HIL; `ATP-OTA-SAFE-002`, `ATP-OTA-SAFE-003`, `ATP-OTA-ENV-003` | `SYS-OTA-003`, `SYS-OTA-004`, `SYS-OTA-010` | **Status**: Approved |
| `STP-OTA-007` | System test | Attack-flood resilience and QSEv/SIEM reporting without blocking rollback | Pentest + IDS timing bench; `ATP-OTA-PERF-002`, `ATP-OTA-SEC-003`, `ATP-OTA-SEC-005`, `ATP-OTA-SEC-006`, `ATP-OTA-DIAG-004` | `SYS-OTA-005`, `SYS-OTA-008` | **Status**: Approved |
| `STP-OTA-008` | System test | Timing, bus-load, WCET and SOVD/DoIP conformance envelope under concurrent traffic | WCET + bus-load + DoIP/SOVD conformance; `ATP-OTA-PERF-001`, `ATP-OTA-PERF-003`, `ATP-OTA-DIAG-002`, `ATP-OTA-DIAG-003`, `ATP-OTA-IF-002`, `ATP-OTA-IF-004`, `ATP-OTA-IF-005` | `SYS-OTA-006`..`SYS-OTA-009` | **Status**: Approved |

| ID | Level | Verification Objective | Methods / Bench | Implements | Status |
|---|---|---|---|---|---|
| `ITP-OTA-001` | Integration test | Backend tunnel (`ECU-IF-TEL`) to V-UCM (`ECU-SY-OTA`) manifest and chunk handover with TLS 1.3 mTLS pinning | Interface integration bench; `ATP-OTA-FUN-003`, `ATP-OTA-IF-001` | `ARCH-OTA-005`, `ARCH-OTA-010`, `SYS-OTA-007` | **Status**: Approved |
| `ITP-OTA-002` | Integration test | `ECU-NW-CGW` DoIP/SOME/IP distribution to `ZCU-FL/FR/RL/RR` and `HPC-CENTRAL` with non-target suppression | Multi-ECU bus trace; `ATP-OTA-FUN-005`, `ATP-OTA-PERF-003`, `ATP-OTA-DIAG-002` | `ARCH-OTA-008`, `SYS-OTA-006`, `SYS-OTA-007` | **Status**: Approved |
| `ITP-OTA-003` | Integration test | HSM signature/counter service integration with `ECU-SY-BOOT` and per-host UCM | HIL secure-boot chain; `ATP-OTA-FUN-004`, `ATP-OTA-SEC-001`, `ATP-OTA-SEC-002`, `ATP-OTA-IF-003` | `ARCH-OTA-002`, `ARCH-OTA-006`, `SYS-OTA-004` | **Status**: Approved |
| `ITP-OTA-004` | Integration test | RXSWIN DID/SOVD readout through `ECU-SY-DCM` and `ECU-NW-DIAG` vs SUMS register | Tester conformance; `ATP-OTA-DIAG-001`, `ATP-OTA-SEC-003`, `ATP-OTA-IF-005` | `ARCH-OTA-007`, `ARCH-OTA-008`, `SYS-OTA-005` | **Status**: Approved |
| `ITP-OTA-005` | Integration test | DCM `0x10`/`0x28`/`0x85` to UCM state mapping and `0x29`/`0x27` auth coexistence | Diagnostic integration bench; `ATP-OTA-DIAG-003`, `ATP-OTA-SEC-006` | `ARCH-OTA-007`, `ARCH-OTA-010`, `MOD-OTA-003` | **Status**: Approved |
| `ITP-OTA-006` | Integration test | Firewall/SecOC/MACsec/IdsM gating of OTA flows and QSEv handoff to `ECU-SY-SOC` | Network security bench; `ATP-OTA-SEC-004`, `ATP-OTA-SEC-005`, `ATP-OTA-IF-004`, `ATP-OTA-PERF-002` | `ARCH-OTA-010`, `SYS-OTA-008` | **Status**: Approved |
| `ITP-OTA-007` | Integration test | E2E precondition vote from `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE` to V-UCM gate | HIL E2E fault injection; `ATP-OTA-IF-002`, `ATP-OTA-ENV-001`, `ATP-OTA-ENV-002` | `ARCH-OTA-003`, `ARCH-OTA-004`, `ARCH-OTA-009`, `SYS-OTA-009` | **Status**: Approved |
| `ITP-OTA-008` | Integration test | Multi-ECU rollback/watchdog escalation and Dem/EDR evidence retention | Power-cut + reset bench; `ATP-OTA-FUN-006`, `ATP-OTA-DIAG-004`, `ATP-OTA-PERF-004` | `ARCH-OTA-006`, `ARCH-OTA-009`, `SYS-OTA-004` | **Status**: Approved |

| ID | Level | Verification Objective | Methods / Bench | Implements | Status |
|---|---|---|---|---|---|
| `UTP-OTA-001` | Unit test | RXSWIN presence gate and full-digest compare without early exit | SIL unit test + static analysis; `ATP-OTA-FUN-001`, `ATP-OTA-SEC-001`, `ATP-OTA-SEC-003` | `MOD-OTA-001`, `MOD-OTA-006`, `MOD-OTA-009` | **Status**: Approved |
| `UTP-OTA-002` | Unit test | Precondition debounce, hysteresis and E2E CRC/counter/DataID validation | SIL unit test + fault injection; `ATP-OTA-FUN-002`, `ATP-OTA-IF-002` | `MOD-OTA-002`, `MOD-OTA-004` | **Status**: Approved |
| `UTP-OTA-003` | Unit test | Chunk hash accumulation, resume state and delta base-version check | SIL unit test; `ATP-OTA-FUN-003`, `ATP-OTA-CFG-002` | `MOD-OTA-004`, `MOD-OTA-010` | **Status**: Approved |
| `UTP-OTA-004` | Unit test | Dual-inverted slot metadata, torn-write detection and bounded boot-retry counter | SIL bit-flip + reset injection; `ATP-OTA-SAFE-004`, `ATP-OTA-CFG-001`, `ATP-OTA-FUN-006` | `MOD-OTA-005`, `MOD-OTA-009` | **Status**: Approved |
| `UTP-OTA-005` | Unit test | Gateway allowlist, routing activation rate limit and DPI rule ordering | SIL protocol unit test; `ATP-OTA-FUN-005`, `ATP-OTA-PERF-003`, `ATP-OTA-DIAG-002` | `MOD-OTA-007`, `MOD-OTA-010` | **Status**: Approved |
| `UTP-OTA-006` | Unit test | Watchdog timeout, safe-state request and rollback escalation state transitions | SIL timing unit test; `ATP-OTA-SAFE-001`, `ATP-OTA-PERF-004` | `MOD-OTA-008`, `MOD-OTA-010` | **Status**: Approved |
| `UTP-OTA-007` | Unit test | DID encoding/decoding, tamper detection and Dem/EDR/QSEv event formatting | SIL unit test; `ATP-OTA-DIAG-001`, `ATP-OTA-DIAG-004`, `ATP-OTA-DIAG-003` | `MOD-OTA-003`, `MOD-OTA-006` | **Status**: Approved |
| `UTP-OTA-008` | Unit test | Static resource policy, bounded loops, MISRA C / CERT C compliance and WCET slice budget | Static analysis + WCET; `ATP-OTA-PERF-001`, `ATP-OTA-SEC-005`, `ATP-OTA-ENV-003` | `MOD-OTA-009`, `MOD-OTA-010` | **Status**: Approved |

---

## 4. Verification Matrix (Every `REQ-OTA-*` to ATP / STP / ITP / UTP / Work Product / Canonical ECU ID)

| REQ ID | ATP | STP / ITP / UTP | SYS / ARCH / MOD | Canonical ECU ID(s) | Standard Source |
|---|---|---|---|---|---|
| `REQ-OTA-FUN-001` | `ATP-OTA-FUN-001` | `STP-OTA-001`, `ITP-OTA-004`, `UTP-OTA-001` | `SYS-OTA-001`, `ARCH-OTA-005`, `MOD-OTA-001`, `MOD-OTA-006` | `ECU-SY-OTA`, `ECU-SY-PKI` | UN R156 01 `7.1.1.3`, `7.1.4` |
| `REQ-OTA-FUN-002` | `ATP-OTA-FUN-002` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-002` | `SYS-OTA-002`, `ARCH-OTA-005`, `MOD-OTA-004` | `ECU-SY-OTA`, `ECU-EN-IBS`, `ECU-CH-EPB` | UN R156 `7.2.2.5`; ISO 26262 |
| `REQ-OTA-FUN-003` | `ATP-OTA-FUN-003` | `STP-OTA-005`, `ITP-OTA-001`, `UTP-OTA-003` | `SYS-OTA-007`, `ARCH-OTA-010`, `MOD-OTA-004` | `ECU-IF-TEL`, `ECU-SY-OTA` | UN R156 `7.2.1.1`; ISO 24089 |
| `REQ-OTA-FUN-004` | `ATP-OTA-FUN-004` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `MOD-OTA-001` | `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-OTA` | UN R155 Annex 5 M16/M11 |
| `REQ-OTA-FUN-005` | `ATP-OTA-FUN-005` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `MOD-OTA-007` | `ECU-NW-CGW`, `ZCU-FL/FR/RL/RR` | AUTOSAR V-UCM R24-11 |
| `REQ-OTA-FUN-006` | `ATP-OTA-FUN-006` | `STP-OTA-003`, `ITP-OTA-008`, `UTP-OTA-004` | `SYS-OTA-004`, `ARCH-OTA-006`, `MOD-OTA-005`, `MOD-OTA-008` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-SAFE` | UN R156 `7.2.2.1.1` |
| `REQ-OTA-PERF-001` | `ATP-OTA-PERF-001` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-008` | `SYS-OTA-009`, `ARCH-OTA-005`, `MOD-OTA-010` | `HPC-CENTRAL`, `ECU-NW-CGW` | UN R156 `7.2.2.3` *(budgets illustrative)* |
| `REQ-OTA-PERF-002` | `ATP-OTA-PERF-002` | `STP-OTA-007`, `ITP-OTA-006`, `UTP-OTA-005` | `SYS-OTA-008`, `ARCH-OTA-010`, `MOD-OTA-007` | `ECU-SY-SEC`, `ECU-NW-FW` | ITU-T X.1375 *(latency assumption)* |
| `REQ-OTA-PERF-003` | `ATP-OTA-PERF-003` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `MOD-OTA-007` | `ECU-NW-CGW`, `ECU-NW-DIAG` | ISO 13400-2:2025; ISO 14229-2:2021 |
| `REQ-OTA-PERF-004` | `ATP-OTA-PERF-004` | `STP-OTA-003`, `ITP-OTA-008`, `UTP-OTA-006` | `SYS-OTA-009`, `ARCH-OTA-009`, `MOD-OTA-008` | `ECU-SY-SAFE`, `ECU-SY-UCM` | ISO 26262 *(FTTI illustrative)* |
| `REQ-OTA-SAFE-001` | `ATP-OTA-SAFE-001` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-006` | `SYS-OTA-003`, `ARCH-OTA-003`, `MOD-OTA-008` | `ECU-SY-SAFE`, `HPC-CENTRAL` | ISO 26262:2018; UN R156 `7.2.2.3` |
| `REQ-OTA-SAFE-002` | `ATP-OTA-SAFE-002` | `STP-OTA-006`, `ITP-OTA-008`, `UTP-OTA-006` | `SYS-OTA-009`, `ARCH-OTA-009`, `MOD-OTA-002` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR` | UN R156 `7.2.2.1.1`–`7.2.2.1.3` |
| `REQ-OTA-SAFE-003` | `ATP-OTA-SAFE-003` | `STP-OTA-006`, `ITP-OTA-007`, `UTP-OTA-008` | `SYS-OTA-010`, `ARCH-OTA-003`, `MOD-OTA-002` | `ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-NW-CGW` | ISO 26262-9 Clause 7, Table 1 |
| `REQ-OTA-SAFE-004` | `ATP-OTA-SAFE-004` | `STP-OTA-003`, `ITP-OTA-008`, `UTP-OTA-004` | `SYS-OTA-004`, `ARCH-OTA-006`, `MOD-OTA-005`, `MOD-OTA-009` | `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-SY-EDR` | ISO 26262-6; AUTOSAR UCM |
| `REQ-OTA-SEC-001` | `ATP-OTA-SEC-001` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `MOD-OTA-001` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-BOOT` | UN R155 [2025/5] Annex 5 M16 |
| `REQ-OTA-SEC-002` | `ATP-OTA-SEC-002` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `MOD-OTA-001` | `ECU-SY-HSM`, `ZCU-FL/FR/RL/RR` | UN R155 Annex 5 12.4/M11 |
| `REQ-OTA-SEC-003` | `ATP-OTA-SEC-003` | `STP-OTA-007`, `ITP-OTA-004`, `UTP-OTA-007` | `SYS-OTA-001`, `ARCH-OTA-007`, `MOD-OTA-006` | `ECU-SY-OTA`, `ECU-SY-PKI` | UN R156 01 Annex 1 |
| `REQ-OTA-SEC-004` | `ATP-OTA-SEC-004` | `STP-OTA-007`, `ITP-OTA-006`, `UTP-OTA-005` | `SYS-OTA-008`, `ARCH-OTA-010`, `MOD-OTA-010` | `ECU-IF-TEL`, `ECU-SY-SEC`, `ECU-NW-FW` | AUTOSAR SecOC/MACsec R24-11/R25-11 |
| `REQ-OTA-SEC-005` | `ATP-OTA-SEC-005` | `STP-OTA-007`, `ITP-OTA-006`, `UTP-OTA-008` | `SYS-OTA-008`, `ARCH-OTA-010`, `MOD-OTA-007` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW` | UN R155 Annex 5; AUTOSAR IDS |
| `REQ-OTA-SEC-006` | `ATP-OTA-SEC-006` | `STP-OTA-007`, `ITP-OTA-005`, `UTP-OTA-007` | `SYS-OTA-008`, `ARCH-OTA-010`, `MOD-OTA-003` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-SOC` | ISO 14229-1:2026; ISO 13400-2:2025 |
| `REQ-OTA-DIAG-001` | `ATP-OTA-DIAG-001` | `STP-OTA-001`, `ITP-OTA-004`, `UTP-OTA-007` | `SYS-OTA-005`, `ARCH-OTA-007`, `MOD-OTA-006` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-OTA` | UN R156 `7.2.1.2`; 01 Annex 1 |
| `REQ-OTA-DIAG-002` | `ATP-OTA-DIAG-002` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `MOD-OTA-007` | `ECU-NW-DIAG`, `ECU-NW-CGW` | ISO 13400-2:2025 |
| `REQ-OTA-DIAG-003` | `ATP-OTA-DIAG-003` | `STP-OTA-008`, `ITP-OTA-005`, `UTP-OTA-007` | `SYS-OTA-006`, `ARCH-OTA-006`, `MOD-OTA-003` | `ECU-SY-DCM`, `ECU-SY-UCM`, `ECU-SY-DEM` | AUTOSAR UCM R24-11; ISO 14229-1:2026 |
| `REQ-OTA-DIAG-004` | `ATP-OTA-DIAG-004` | `STP-OTA-007`, `ITP-OTA-008`, `UTP-OTA-007` | `SYS-OTA-005`, `ARCH-OTA-007`, `MOD-OTA-003` | `ECU-SY-DEM`, `ECU-SY-EDR` | UN R155 Annex 5 threat 21.1 |
| `REQ-OTA-CFG-001` | `ATP-OTA-CFG-001` | `STP-OTA-005`, `ITP-OTA-003`, `UTP-OTA-004` | `SYS-OTA-006`, `ARCH-OTA-001`, `MOD-OTA-005` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-IF-TEL` | AUTOSAR UCM R24-11 *(margin assumption)* |
| `REQ-OTA-CFG-002` | `ATP-OTA-CFG-002` | `STP-OTA-001`, `STP-OTA-005`, `UTP-OTA-003` | `SYS-OTA-001`, `ARCH-OTA-007`, `MOD-OTA-004` | `ECU-SY-OTA`, `ECU-SY-PKI` | UN R156 01 `7.1.1.3`; ISO 24089 |
| `REQ-OTA-CFG-003` | `ATP-OTA-CFG-003` | `STP-OTA-005`, `ITP-OTA-006`, `UTP-OTA-002` | `SYS-OTA-009`, `ARCH-OTA-010`, `MOD-OTA-002` | `ECU-SY-OTA`, `ECU-SY-SEC` | ISO/SAE 21434:2021 *(calibration assumption)* |
| `REQ-OTA-CFG-004` | `ATP-OTA-CFG-004` | `STP-OTA-003`, `STP-OTA-007`, `ITP-OTA-004` | `SYS-OTA-005`, `ARCH-OTA-005`, `MOD-OTA-006` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW` | Variant superset *(assumption)*; UN R156 |
| `REQ-OTA-IF-001` | `ATP-OTA-IF-001` | `STP-OTA-005`, `ITP-OTA-001`, `ITP-OTA-002` | `SYS-OTA-007`, `ARCH-OTA-008`, `ARCH-OTA-010` | `ECU-IF-TEL`, `ECU-NW-CGW`, `ECU-SY-OTA` | AUTOSAR AP R24-11; ISO 13400-2:2025 |
| `REQ-OTA-IF-002` | `ATP-OTA-IF-002` | `STP-OTA-008`, `ITP-OTA-007`, `UTP-OTA-002` | `SYS-OTA-009`, `ARCH-OTA-003`, `MOD-OTA-002` | `ECU-SY-SAFE`, `ECU-SY-OTA`, `ECU-EN-IBS` | ISO 26262-6 E2E *(timeout illustrative)* |
| `REQ-OTA-IF-003` | `ATP-OTA-IF-003` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `MOD-OTA-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-BOOT` | UN R155 Annex 5 M11; HSM API |
| `REQ-OTA-IF-004` | `ATP-OTA-IF-004` | `STP-OTA-008`, `ITP-OTA-006`, `UTP-OTA-005` | `SYS-OTA-008`, `ARCH-OTA-008`, `ARCH-OTA-010` | `ECU-NW-CGW`, `ECU-NW-FW`, `ZCU-FL/FR/RL/RR` | AUTOSAR SecOC/MACsec R24-11/R25-11 |
| `REQ-OTA-IF-005` | `ATP-OTA-IF-005` | `STP-OTA-008`, `ITP-OTA-004`, `UTP-OTA-007` | `SYS-OTA-005`, `ARCH-OTA-007`, `MOD-OTA-003` | `ECU-SY-DCM`, `ECU-SY-VHM`, `ECU-SY-OTA` | AUTOSAR AP Diagnostics R24-11 (SOVD) |
| `REQ-OTA-ENV-001` | `ATP-OTA-ENV-001` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-002` | `SYS-OTA-009`, `ARCH-OTA-004`, `MOD-OTA-002` | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-SY-OTA` | UN R156 `7.2.2.1.2` *(thresholds illustrative)* |
| `REQ-OTA-ENV-002` | `ATP-OTA-ENV-002` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-008` | `SYS-OTA-009`, `ARCH-OTA-004`, `MOD-OTA-010` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` | ISO 16750-4; UN R10 *(power illustrative)* |
| `REQ-OTA-ENV-003` | `ATP-OTA-ENV-003` | `STP-OTA-006`, `ITP-OTA-008`, `UTP-OTA-008` | `SYS-OTA-010`, `ARCH-OTA-004`, `MOD-OTA-008` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-SY-BOOT` | ISO 16750-2/4; UN R10 |

---

## 5. Entry and Exit Gates

| Phase | Entry Gate | Exit Gate (`**Status**: Approved` evidence) |
|---|---|---|
| SYS.1 | Approved stakeholder needs, 153-ID canonical census, variant definitions | All `SYS-OTA-001..005` approved; HARA and UN R156 01 RXSWIN applicability list signed; `STP-OTA-001..003` authored |
| SYS.2 | Approved `SYS-OTA-001..005`, HARA/TSR, TARA draft | All `SYS-OTA-006..010` approved; consistency sets and safety-plane FFI allocation signed; `ITP-OTA-001..008` authored |
| HWE / SWE.2 | Approved `SYS-OTA-006..010`, flash map and HSM capability | All `ARCH-OTA-001..010` approved; flash/HSM/watchdog budget and MPU/MMU map baselined |
| SWE.1 | Approved `ARCH-OTA-*`, `HAZ-OTA-*` | `MOD-OTA-001..003` approved; every `REQ-OTA-*` has a paired `ATP-OTA-*` |
| SWE.3 | Approved `MOD-OTA-001..003`, architecture interfaces | `MOD-OTA-004..008` approved; state machines, ports and fail-safe logic reviewed; `UTP-OTA-001..008` authored |
| SWE.4 | Approved `MOD-OTA-004..008`, MISRA/CERT policy | `MOD-OTA-009..010` approved; static analysis clean or deviation-recorded; WCET slice measured |
| Integration | Units built and `UTP` passed | `ITP-OTA-001..008` passed on HIL/interface bench; no open High findings |
| System / Acceptance | `ITP` passed; SUMS and CSMS evidence sampled | `STP-OTA-001..008` and `ATP-OTA-*` passed; calibration ledger signed; [traceability-matrix.md](traceability-matrix.md) bidirectional check clean |

**Implements-directive guard:** no implementation task, code unit or test record may assert an `Implements` directive targeting an ID not present in Section 2 or Section 3 with a corresponding upstream `REQ-OTA-*` in [traceability-matrix.md](traceability-matrix.md). All gates above carry **Status**: Approved at plan level; completion evidence is recorded in [tasks.md](tasks.md).

---

## Reality Cross-Check

| Plan assumption | Primary-source check | Consequence |
|---|---|---|
| V-UCM vs UCM split and UCM lacking client authentication | AUTOSAR R24-11 SWS UCM §1 and §7.10; SWS V-UCM document 1090 | Authentication explicitly allocated to `ARCH-OTA-010` and `ARCH-OTA-007`, never to UCM alone |
| RXSWIN 01-series preconditions (`7.1.1.3`, `7.1.4`) in force 2026-06-04 | ECE/TRANS/WP.29/2025/142 and C.N.237.2026 | `SYS-OTA-001`, `SYS-OTA-005`, `STP-OTA-001` gate and verify per-approval RXSWIN before transfer |
| A/B slots are an implementation choice, not a UN R156 mandate | UN R156 `7.2.2.1.1` requires previous-version restoration **or** safe state plus sufficient power including recovery | `SYS-OTA-004` and `STP-OTA-003` accept safe-state fallback; *(illustrative: <= 120 s)* pending measurement |
| TLS and DoIP entity firewall are optional in ISO 13400-2:2025 | ISO 13400-2:2025 optional-features clause | `ITP-OTA-002` and `STP-OTA-008` test the configured variant gate explicitly |
| AUTOSAR IDS is distributed (sensors, IdsM, Sem, IdsR) | AUTOSAR FO RS IDS R25-11; AP SWS IdsM R24-11 (document 978) | `SYS-OTA-008` assigns correlation to `ECU-SY-SEC` and sensors to `ECU-NW-FW`, `ECU-NW-CGW`, zones and `ECU-SY-DCM` |
| UDS `0x29` introduced 2020, retained in 2026 Edition 4; `0x27` remains fielded | ISO 14229-1:2026 | `ITP-OTA-005` verifies coexistence policy rather than a `0x29`-only mandate |
| `ASIL-B(D)` and numeric timing/voltage/power budgets | ISO 26262-9 Table 1 requires decomposed parent safety requirement and independence evidence | All ASIL/CAL/FTTI/threshold figures marked *(illustrative)* or *(assumption)*; HARA/TARA/DFA sign-off required at SYS.1/SYS.2 exit |

---

## References

1. [specification.md](specification.md), [design.md](design.md), [tasks.md](tasks.md), [traceability-matrix.md](traceability-matrix.md), [level-chain.md](level-chain.md) — accessed 2026-12-26 (this feature set).
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [08-safety-cyber-ota-diagnostics.md](../../domains/08-safety-cyber-ota-diagnostics.md), [08-safety-cyber-ota-diagnostics.md](../../web-evidence/08-safety-cyber-ota-diagnostics.md) — accessed 2026-12-26 (canonical baseline and web evidence).
3. [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) — accessed 2026-12-26 (toolchain and deliverable contract).
4. [UNECE ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026 entry into force 2026-06-04](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), accessed 2026-12-26.
5. [EUR-Lex UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26.
6. [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26.
7. [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AUTOSAR AP R24-11 SWS V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR CP R24-11 SWS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR AP R24-11 SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
8. [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) and [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26.
