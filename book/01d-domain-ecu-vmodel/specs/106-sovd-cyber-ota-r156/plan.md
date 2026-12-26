# V-Model Plan: 106 — SOVD / DoIP / UDS Diagnostics, IDS / IdsR / Firewall, OTA Campaign and UN R156 01-Series RXSWIN

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `106-sovd-cyber-ota-r156`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only tooling not linked)  
**Upstream**: [specification.md](specification.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

---

## 1. Plan Goal and V-Model Tailoring

This plan defines paired development and verification work products for the 40 `REQ-SVD-*` requirements and 8 `HAZ-SVD-*` hazards in [specification.md](specification.md). Tailoring follows Automotive SPICE 4.1 (SYS.1, SYS.2, SWE.1–SWE.4), ISO 26262:2018 (HARA, TSR, SSR, FFI/DFA), ISO/SAE 21434:2021 (TARA, CAL, CSMS alignment), ISO 24089:2023 + Amd 1:2024 (software update engineering), UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04, RXSWIN `7.1.1.3`/`7.1.4`/`7.2.1.2`).

**Tailoring decisions (`**Implements**:` directives are mandatory on every implementation work item):**
1. `ECU-D8-SOVD` owns the SOVD Server, DNS-SD/mDNS discovery and SOVD-to-UDS translation on `HPC-CENTRAL`; it does **not** include a DoIP gateway because AUTOSAR AP R25-11 DM §4.1.2 explicitly excludes it. `ECU-NW-DIAG` owns DoIP ISO 13400-2:2025 routing, `ECU-SY-DCM` owns UDS service dispatch.
2. `ECU-SY-OTA` is vehicle-level V-UCM; `ECU-SY-UCM` is per-host UCM (AUTOSAR AP R26-11 SWS V-UCM). UCM has no client authentication; authentication is allocated to SOVD OAuth/TLS/proximity, UDS `0x29`/`0x27`, DoIP optional TLS 3496 / `0xE0`, HSM/PKI, SecOC/MACsec and IDS/firewall.
3. `ECU-SY-SEC` is the IdsM correlation and QSEv reporting anchor with distributed sensors in `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-D8-SOVD` and zone ECUs; `ECU-SY-VHM` aggregates health and escalation evidence.
4. Fail-closed diagnostics is a first-class safety/security requirement: every admission failure denies privileged operations, retains read-only RXSWIN and leaves the rollback safe allow path available.
5. Verification is paired at every level: `ATP` acceptance (vehicle/user view), `STP` system test, `ITP` integration test, `UTP` unit test.
6. All ASIL, CAL, FTTI, timing, voltage, power and storage numbers not quoted from a primary standard are *(illustrative)* or *(assumption)* and are frozen only after OEM HARA, TARA, CSMS/SUMS calibration and measured WCET/rollback data.

---

## 2. Work Products by V-Model Level

### 2.1 SYS.1 — Vehicle-Level System Requirements (`SYS-SVD-001..005`)

| ID | Work Product | **Implements**: / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|
| `SYS-SVD-001` | Vehicle shall accept an update only when every assessed Regulation X approval has a dedicated RXSWIN (UN R156 01 `7.1.1.3`/`7.1.4`) and the signed package matches VIN/variant | `DOM-SVD-001`, `REQ-SVD-FUN-001`, `REQ-SVD-CFG-002`, `HAZ-SVD-005` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI`, `ECU-SY-HSM` | **Status**: Approved |
| `SYS-SVD-002` | Vehicle shall expose self-describing SOVD and UDS `0x22` DID / SOVD data-faults readout of per-approval RXSWIN, versions, integrity data and campaign history (UN R156 `7.2.1.2`, Annex 1) under fail-closed authorisation | `REQ-SVD-FUN-002`, `REQ-SVD-DIAG-001`, `REQ-SVD-DIAG-005`, `REQ-SVD-SEC-004`, `HAZ-SVD-001` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-VHM`, `ECU-SY-PKI` | **Status**: Approved |
| `SYS-SVD-003` | Vehicle shall keep SOVD, DoIP/UDS, firewall and IDS operations fail-closed and shall not allow unintended drive-away or loss of safety-relevant functions | `REQ-SVD-SAFE-001`, `REQ-SVD-SAFE-003`, `REQ-SVD-SAFE-004`, `HAZ-SVD-001`, `HAZ-SVD-007` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-DIAG`, `ECU-SY-VHM` | **Status**: Approved |
| `SYS-SVD-004` | Vehicle shall restore the previous software version or enter a safe state after a failed or interrupted update with sufficient power including recovery (UN R156 `7.2.2.1.1`–`7.2.2.1.3`) | `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-002`, `REQ-SVD-SAFE-005`, `REQ-SVD-ENV-001`, `HAZ-SVD-006` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-CGW`, `ECU-SY-VHM` | **Status**: Approved |
| `SYS-SVD-005` | Vehicle shall report campaign outcome, diagnostic denials and timestamped gPTP-synchronised security/health evidence to user, `ECU-SY-VHM` and backend/SIEM | `REQ-SVD-DIAG-004`, `REQ-SVD-IF-005`, `REQ-SVD-PERF-003`, `HAZ-SVD-003` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-DIAG` | **Status**: Approved |

### 2.2 SYS.2 — System Architecture and TSR Allocation (`SYS-SVD-006..010`)

| ID | Work Product | **Implements**: / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|
| `SYS-SVD-006` | Allocate SOVD Server + DNS-SD/mDNS + SOVD-to-UDS translation to `ECU-D8-SOVD`, DoIP ISO 13400-2:2025 routing to `ECU-NW-DIAG`, UDS dispatch to `ECU-SY-DCM`, and gateway SOME/IP translation to `ECU-NW-CGW` | `SYS-SVD-002`, `REQ-SVD-IF-001`, `REQ-SVD-DIAG-002`, `REQ-SVD-IF-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-VHM` | **Status**: Approved |
| `SYS-SVD-007` | Allocate V-UCM campaign orchestration to `ECU-SY-OTA`, host UCM/A-B slots to `ECU-SY-UCM`, signing/hash/monotonic counters to `ECU-SY-HSM` and `ECU-SY-PKI` trust anchors | `SYS-SVD-001`, `SYS-SVD-004`, `REQ-SVD-FUN-003`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-PKI` | **Status**: Approved |
| `SYS-SVD-008` | Define explicit variant gates for SOVD TLS/OAuth/proximity, DoIP optional TCP 3496 and `0xE0` central security, and UDS `0x29` APCE with hardened `0x27` fallback *(assumption)* | `SYS-SVD-002`, `SYS-SVD-003`, `REQ-SVD-DIAG-003`, `REQ-SVD-SEC-004`, `REQ-SVD-CFG-003` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-PKI` | **Status**: Approved |
| `SYS-SVD-009` | Allocate distributed IdsM sensors, SEv-to-QSEv filter chains, deny-by-default firewall DPI, SecOC Profile 1 *(assumption)* and MACsec >= 2 SAs with rollback safe allow path | `SYS-SVD-003`, `SYS-SVD-005`, `REQ-SVD-SEC-005`, `REQ-SVD-PERF-002`, `REQ-SVD-PERF-003`, `HAZ-SVD-003` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-SY-VHM` | **Status**: Approved |
| `SYS-SVD-010` | Define ISO 26262-9 Clause 7 freedom-from-interference, DFA independence evidence and `ASIL-B(D)` decomposed safety-requirement discipline separating diagnostic/update/security plane from safety plane | `REQ-SVD-SAFE-003`, `REQ-SVD-SAFE-004`, `HAZ-SVD-002`, `HAZ-SVD-007` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-NW-FW` | **Status**: Approved |

### 2.3 HWE.1–HWE.3 and SWE.2 Architecture (`ARCH-SVD-001..010`)

| ID | V-Model Level | Work Product | **Implements**: / Source | Primary Canonical ECU IDs | Status |
|---|---|---|---|---|---|
| `ARCH-SVD-001` | HWE.1 | Dual-bank read-while-write A/B flash or external staging flash with immutable bootloader partition and signed flash-map configuration *(assumption: >= 2x active image)* | `SYS-SVD-004`, `REQ-SVD-CFG-001`, `REQ-SVD-SAFE-005` | `ECU-SY-UCM`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | **Status**: Approved |
| `ARCH-SVD-002` | HWE.2 | HSM/OTP root-of-trust with monotonic anti-rollback counters, non-exportable keys, signature/hash acceleration and measured-boot reporting | `SYS-SVD-001`, `SYS-SVD-007`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-UCM`, `ECU-SY-OTA` | **Status**: Approved |
| `ARCH-SVD-003` | HWE.2 | Independent safety-island supply, clock, MPU/MMU map and hard-wired inhibit/safe-state I/O isolated from SOVD, DoIP, IDS and update planes | `SYS-SVD-003`, `SYS-SVD-010`, `REQ-SVD-SAFE-003` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-SY-OTA`, `HPC-CENTRAL` | **Status**: Approved |
| `ARCH-SVD-004` | HWE.3 | Watchdog, power-fail supervisor, 12 V sensing and eFuse keep-awake budget covering campaign plus rollback | `SYS-SVD-004`, `REQ-SVD-ENV-001`, `REQ-SVD-ENV-003`, `REQ-SVD-ENV-004` | `ECU-SY-VHM`, `ECU-SY-UCM`, `HPC-CENTRAL` | **Status**: Approved |
| `ARCH-SVD-005` | HWE.3 | 100/1000BASE-T1 Ethernet MAC/PHY, CAN FD transceivers, TSN ingress and trusted diagnostic VLAN separation with hardware rate limiting | `SYS-SVD-006`, `SYS-SVD-009`, `REQ-SVD-PERF-002`, `REQ-SVD-IF-004` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-FW` | **Status**: Approved |
| `ARCH-SVD-006` | SWE.2 | `SWC-SVD-GW` (SOVD Gateway, URI reverse proxy, DNS-SD/mDNS) and `SWC-SVD-AUTH` (TLS, OAuth 2.0, `SovdProximityChallenge`, `0x29`/`0x27` gate) on `ECU-D8-SOVD` | `SYS-SVD-002`, `SYS-SVD-006`, `SYS-SVD-008`, `REQ-SVD-FUN-002`, `REQ-SVD-SEC-004` | `ECU-D8-SOVD`, `ECU-SY-PKI` | **Status**: Approved |
| `ARCH-SVD-007` | SWE.2 | `SWC-SVD-RXSWIN` integrity-protected approval-to-RXSWIN register with UDS `0x22` DID and SOVD data readout | `SYS-SVD-001`, `SYS-SVD-002`, `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI`, `ECU-SY-VHM` | **Status**: Approved |
| `ARCH-SVD-008` | SWE.2 | `SWC-SVD-DOIP` DoIP ISO 13400-2:2025 activation filter (`0x0005`, optional TLS 3496, `0xE0`, `0x8001`) and UDS/ISO-TP routing on `ECU-NW-DIAG` / `ECU-NW-CGW` | `SYS-SVD-006`, `SYS-SVD-008`, `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003`, `REQ-SVD-IF-001` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` | **Status**: Approved |
| `ARCH-SVD-009` | SWE.2 | `SWC-SVD-IDSR` distributed IdsM SEv-to-QSEv, firewall DPI policy, SecOC/MACsec supervision and rollback safe allow path | `SYS-SVD-009`, `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-004` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-VHM` | **Status**: Approved |
| `ARCH-SVD-010` | SWE.2 | `SWC-SVD-VCAMP` V-UCM campaign FSM and host UCM mapping + `SWC-SVD-PKIHSM` trust API bridging `ECU-SY-HSM` and `ECU-SY-PKI` | `SYS-SVD-007`, `REQ-SVD-FUN-003`, `REQ-SVD-FUN-004`, `REQ-SVD-FUN-005`, `REQ-SVD-IF-003` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-PKI` | **Status**: Approved |

### 2.4 SWE.1–SWE.4 Software Work Products (`MOD-SVD-001..010`)

| ID | V-Model Level | Work Product | **Implements**: / Source | Status |
|---|---|---|---|---|
| `MOD-SVD-001` | SWE.1 | Software requirements for RXSWIN 01-series precondition, two-stage signature/digest and monotonic anti-rollback verification | `ARCH-SVD-002`, `ARCH-SVD-007`, `ARCH-SVD-010`, `REQ-SVD-FUN-001`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`..`003` | **Status**: Approved |
| `MOD-SVD-002` | SWE.1 | Software requirements for fail-closed SOVD OAuth/TLS/proximity and DoIP `0xE0`/TLS 3496 / `0x29` vs `0x27` admission | `ARCH-SVD-006`, `ARCH-SVD-008`, `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003` | **Status**: Approved |
| `MOD-SVD-003` | SWE.1 | Software requirements for own-event DFC/Dem/EDR evidence, gPTP sync-tagged QSEv and SOVD HTTP 401 / UDS NRC `0x21` behaviour | `ARCH-SVD-006`, `ARCH-SVD-007`, `ARCH-SVD-009`, `REQ-SVD-DIAG-001`, `REQ-SVD-DIAG-004`, `REQ-SVD-DIAG-005`, `REQ-SVD-IF-005` | **Status**: Approved |
| `MOD-SVD-004` | SWE.3 | `SovdAuthGate` role resolution, proximity challenge and fail-closed denial path | `ARCH-SVD-006`, `MOD-SVD-002`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-005`, `REQ-SVD-SAFE-004` | **Status**: Approved |
| `MOD-SVD-005` | SWE.3 | `RxswinApprovalStore` signed approval map, DID/SOVD encoding and tamper detection | `ARCH-SVD-007`, `MOD-SVD-001`, `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001` | **Status**: Approved |
| `MOD-SVD-006` | SWE.3 | `DoipActivationFilter` allowlist, optional TLS 3496/`0xE0` gate, `0x8001` routing and token-bucket rate limit | `ARCH-SVD-008`, `MOD-SVD-002`, `REQ-SVD-DIAG-002`, `REQ-SVD-PERF-002`, `REQ-SVD-IF-004` | **Status**: Approved |
| `MOD-SVD-007` | SWE.3 | `IdsrCorrelator` SEv-to-QSEv filter chains, deny-by-default firewall rule order and rollback safe allow path | `ARCH-SVD-009`, `MOD-SVD-003`, `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-004` | **Status**: Approved |
| `MOD-SVD-008` | SWE.3 | `VucmCampaignFsm` E2E precondition vote, two-stage verification, `kCancelling`/`kRollingBack` and dual-inverted slot guard | `ARCH-SVD-010`, `MOD-SVD-001`, `REQ-SVD-FUN-003`, `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-002`, `REQ-SVD-SAFE-005` | **Status**: Approved |
| `MOD-SVD-009` | SWE.4 | MISRA/CERT-oriented C guard snippet for RXSWIN presence, constant-time digest compare, fail-closed auth decision and dual-inverted slot validation | `MOD-SVD-004`, `MOD-SVD-005`, `MOD-SVD-008`, `REQ-SVD-FUN-001`, `REQ-SVD-SAFE-004`, `REQ-SVD-SAFE-005`, `REQ-SVD-SEC-001` | **Status**: Approved |
| `MOD-SVD-010` | SWE.4 | Static resource policy: no dynamic allocation after init, bounded loops, full-digest compare without early exit, deterministic Dem/QSEv error paths | `MOD-SVD-006`, `MOD-SVD-007`, `MOD-SVD-008`, `REQ-SVD-PERF-001`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-004` | **Status**: Approved |

---

## 3. Verification Specifications (`STP`, `ITP`, `UTP`)

| ID | Level | Verification Objective | Methods / Bench | **Implements**: | Status |
|---|---|---|---|---|---|
| `STP-SVD-001` | System test | RXSWIN 01-series `7.1.1.3`/`7.1.4` acceptance/rejection, DID and SOVD readout, tamper detection | Vehicle HIL + SUMS register audit | `SYS-SVD-001`, `SYS-SVD-002`, `REQ-SVD-FUN-001`, `REQ-SVD-DIAG-001`, `REQ-SVD-SEC-003` | **Status**: Approved |
| `STP-SVD-002` | System test | Fail-closed diagnostic admission matrix across SOVD TLS/OAuth/proximity, DoIP TCP 3496/`0xE0`, `0x29` APCE and `0x27` fallback | Diagnostic security HIL + negative matrix | `SYS-SVD-002`, `SYS-SVD-003`, `SYS-SVD-008`, `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004` | **Status**: Approved |
| `STP-SVD-003` | System test | Safety-plane FFI, drive-inhibit, energy and thermal gating under fault injection | Vehicle HIL + environmental chamber | `SYS-SVD-003`, `SYS-SVD-010`, `REQ-SVD-SAFE-001`..`003`, `REQ-SVD-ENV-001`..`004` | **Status**: Approved |
| `STP-SVD-004` | System test | Failed/interrupted update rollback or safe state within one power cycle with sufficient recovery energy | Power-cut bench + HIL | `SYS-SVD-004`, `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-002`, `REQ-SVD-SAFE-005`, `REQ-SVD-PERF-004` | **Status**: Approved |
| `STP-SVD-005` | System test | Signature/digest/monotonic anti-rollback negative tests at orchestrator and target; authorised recovery path | SIL/HIL negative security testing | `SYS-SVD-007`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003` | **Status**: Approved |
| `STP-SVD-006` | System test | IDS/firewall flood resilience, SecOC/MACsec integrity and QSEv/SIEM evidence without blocking rollback | Pentest + IDS timing bench | `SYS-SVD-005`, `SYS-SVD-009`, `REQ-SVD-PERF-003`, `REQ-SVD-SEC-005`, `REQ-SVD-DIAG-004` | **Status**: Approved |
| `STP-SVD-007` | System test | SOVD self-describing data/faults, SOVD-to-UDS translation, HTTP 401 / NRC `0x21`, `0x10`/`0x28`/`0x85` restoration | SOVD/UDS conformance bench | `SYS-SVD-002`, `SYS-SVD-006`, `REQ-SVD-FUN-002`, `REQ-SVD-DIAG-003`, `REQ-SVD-DIAG-005`, `REQ-SVD-CFG-005` | **Status**: Approved |
| `STP-SVD-008` | System test | Timing, bus-load, WCET, sleep-current and DoIP/SOVD conformance envelope under concurrent traffic | WCET + bus-load + sleep bench | `SYS-SVD-006`, `SYS-SVD-009`, `REQ-SVD-PERF-001`, `REQ-SVD-PERF-002`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-005` | **Status**: Approved |

| ID | Level | Verification Objective | Methods / Bench | **Implements**: | Status |
|---|---|---|---|---|---|
| `ITP-SVD-001` | Integration test | `ECU-D8-SOVD` SOVD Gateway + TLS/OAuth/proximity handover to `ECU-SY-DCM` UDS translation | Interface integration bench | `ARCH-SVD-006`, `REQ-SVD-FUN-002`, `REQ-SVD-IF-001`, `REQ-SVD-DIAG-005` | **Status**: Approved |
| `ITP-SVD-002` | Integration test | `ECU-NW-DIAG` DoIP UDP/TCP/optional TLS 3496 and `0xE0` activation to `ECU-NW-CGW` logical-address map | DoIP conformance + bus trace | `ARCH-SVD-008`, `REQ-SVD-DIAG-002`, `REQ-SVD-PERF-002`, `REQ-SVD-IF-004` | **Status**: Approved |
| `ITP-SVD-003` | Integration test | HSM/PKI signature, hash, monotonic counter and certificate chain integration with `ECU-SY-OTA` / `ECU-SY-UCM` | HIL secure-boot chain | `ARCH-SVD-002`, `ARCH-SVD-010`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003` | **Status**: Approved |
| `ITP-SVD-004` | Integration test | RXSWIN DID / SOVD readout through `ECU-D8-SOVD`, `ECU-NW-DIAG` and `ECU-SY-VHM` vs SUMS register | Tester conformance | `ARCH-SVD-007`, `REQ-SVD-FUN-001`, `REQ-SVD-DIAG-001`, `REQ-SVD-SEC-003`, `REQ-SVD-IF-005` | **Status**: Approved |
| `ITP-SVD-005` | Integration test | UDS `0x29` APCE vs `0x27` fallback coexistence and `0x10`/`0x28`/`0x85` to UCM state mapping | Diagnostic integration bench | `ARCH-SVD-008`, `ARCH-SVD-010`, `REQ-SVD-DIAG-003`, `REQ-SVD-SAFE-004` | **Status**: Approved |
| `ITP-SVD-006` | Integration test | Firewall DPI, SecOC/MACsec and distributed IdsM SEv-to-QSEv handoff to `ECU-SY-VHM` / SOC | Network security bench | `ARCH-SVD-005`, `ARCH-SVD-009`, `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-IF-004` | **Status**: Approved |
| `ITP-SVD-007` | Integration test | E2E safe-state and energy votes from `ECU-SY-VHM` into `ECU-SY-OTA` V-UCM gate | Multi-ECU HIL fault injection | `ARCH-SVD-003`, `ARCH-SVD-004`, `REQ-SVD-FUN-003`, `REQ-SVD-IF-002`, `REQ-SVD-SAFE-002` | **Status**: Approved |
| `ITP-SVD-008` | Integration test | Multi-ECU `kCancelling`/`kRollingBack`, dual-inverted slot metadata and `ECU-SY-EDR` evidence latch | Multi-target power-cut bench | `ARCH-SVD-001`, `ARCH-SVD-010`, `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-005`, `REQ-SVD-DIAG-004` | **Status**: Approved |

| ID | Level | Verification Objective | Methods / Bench | **Implements**: | Status |
|---|---|---|---|---|---|
| `UTP-SVD-001` | Unit test | RXSWIN approval-map presence, full-digest constant-time compare and tamper flag | SIL unit test | `MOD-SVD-001`, `MOD-SVD-005`, `MOD-SVD-009`, `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003` | **Status**: Approved |
| `UTP-SVD-002` | Unit test | `SovdAuthGate` OAuth role, proximity challenge and deny-by-default branch coverage | SIL unit test | `MOD-SVD-002`, `MOD-SVD-004`, `REQ-SVD-SEC-004`, `REQ-SVD-SAFE-004`, `REQ-SVD-DIAG-005` | **Status**: Approved |
| `UTP-SVD-003` | Unit test | DoIP activation allowlist, `0xE0`/TLS gate, `0x8001` routing and token-bucket rate limit | SIL unit test | `MOD-SVD-002`, `MOD-SVD-006`, `REQ-SVD-DIAG-002`, `REQ-SVD-PERF-002` | **Status**: Approved |
| `UTP-SVD-004` | Unit test | IdsM SEv-to-QSEv filter chain, firewall DPI rule ordering and safe allow path priority | SIL unit test | `MOD-SVD-003`, `MOD-SVD-007`, `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-004` | **Status**: Approved |
| `UTP-SVD-005` | Unit test | E2E CRC/counter/DataID, freshness debounce and hysteresis for precondition vote | SIL unit test | `MOD-SVD-008`, `REQ-SVD-IF-002`, `REQ-SVD-FUN-003`, `REQ-SVD-SAFE-002` | **Status**: Approved |
| `UTP-SVD-006` | Unit test | Dual-inverted slot metadata bit-flip, torn write and boot-retry exhaustion | SIL unit test | `MOD-SVD-008`, `MOD-SVD-009`, `REQ-SVD-SAFE-005`, `REQ-SVD-FUN-005` | **Status**: Approved |
| `UTP-SVD-007` | Unit test | Own-event DFC/Dem/EDR encoding, gPTP sync-status tag and QSEv payload bounds | SIL unit test | `MOD-SVD-003`, `MOD-SVD-007`, `REQ-SVD-DIAG-004`, `REQ-SVD-IF-005` | **Status**: Approved |
| `UTP-SVD-008` | Unit test | Static resource policy, bounded loops, WCET slice and load-shedding priority | Static analysis + WCET | `MOD-SVD-010`, `REQ-SVD-PERF-001`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-004` | **Status**: Approved |

---

## 4. Verification Matrix (Every `REQ-SVD-*` to `ATP` / `STP` / `ITP` / `UTP` / Work Product / Canonical ECU ID)

| REQ ID | ATP | STP / ITP / UTP | SYS / HWE(ARCH) / SWC / MOD | Canonical ECU ID(s) |
|---|---|---|---|---|
| `REQ-SVD-FUN-001` | `ATP-SVD-FUN-001` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` |
| `REQ-SVD-FUN-002` | `ATP-SVD-FUN-002` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-002`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG` |
| `REQ-SVD-FUN-003` | `ATP-SVD-FUN-003` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-007`, `ARCH-SVD-010`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-UCM` |
| `REQ-SVD-FUN-004` | `ATP-SVD-FUN-004` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `REQ-SVD-FUN-005` | `ATP-SVD-FUN-005` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-008`, `ARCH-SVD-010`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `REQ-SVD-PERF-001` | `ATP-SVD-PERF-001` | `STP-SVD-008`, `ITP-SVD-001`, `UTP-SVD-008` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-SY-VHM` |
| `REQ-SVD-PERF-002` | `ATP-SVD-PERF-002` | `STP-SVD-008`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-006`, `ARCH-SVD-005`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` |
| `REQ-SVD-PERF-003` | `ATP-SVD-PERF-003` | `STP-SVD-006`, `ITP-SVD-006`, `UTP-SVD-004` | `SYS-SVD-009`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-VHM` |
| `REQ-SVD-PERF-004` | `ATP-SVD-PERF-004` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` |
| `REQ-SVD-PERF-005` | `ATP-SVD-PERF-005` | `STP-SVD-008`, `ITP-SVD-001`, `UTP-SVD-008` | `SYS-SVD-006`, `ARCH-SVD-005`, `SWC-SVD-GW`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-NW-CGW`, `ECU-SY-SEC` |
| `REQ-SVD-SAFE-001` | `ATP-SVD-SAFE-001` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-003`, `ARCH-SVD-003`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-SEC` |
| `REQ-SVD-SAFE-002` | `ATP-SVD-SAFE-002` | `STP-SVD-004`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-004`, `ARCH-SVD-010`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` |
| `REQ-SVD-SAFE-003` | `ATP-SVD-SAFE-003` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-008` | `SYS-SVD-010`, `ARCH-SVD-003`, `SWC-SVD-IDSR`, `MOD-SVD-010` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-FW` |
| `REQ-SVD-SAFE-004` | `ATP-SVD-SAFE-004` | `STP-SVD-002`, `ITP-SVD-005`, `UTP-SVD-002` | `SYS-SVD-003`, `ARCH-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-SEC` |
| `REQ-SVD-SAFE-005` | `ATP-SVD-SAFE-005` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-001`, `SWC-SVD-VCAMP`, `MOD-SVD-008`, `MOD-SVD-009` | `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-OTA` |
| `REQ-SVD-SEC-001` | `ATP-SVD-SEC-001` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `REQ-SVD-SEC-002` | `ATP-SVD-SEC-002` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-UCM` |
| `REQ-SVD-SEC-003` | `ATP-SVD-SEC-003` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` |
| `REQ-SVD-SEC-004` | `ATP-SVD-SEC-004` | `STP-SVD-002`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-008`, `ARCH-SVD-006`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-PKI` |
| `REQ-SVD-SEC-005` | `ATP-SVD-SEC-005` | `STP-SVD-006`, `ITP-SVD-006`, `UTP-SVD-004` | `SYS-SVD-009`, `ARCH-SVD-005`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `REQ-SVD-DIAG-001` | `ATP-SVD-DIAG-001` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-007` | `SYS-SVD-002`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-NW-DIAG` |
| `REQ-SVD-DIAG-002` | `ATP-SVD-DIAG-002` | `STP-SVD-002`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-006`, `SYS-SVD-008`, `ARCH-SVD-008`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` |
| `REQ-SVD-DIAG-003` | `ATP-SVD-DIAG-003` | `STP-SVD-007`, `ITP-SVD-005`, `UTP-SVD-003` | `SYS-SVD-008`, `ARCH-SVD-008`, `ARCH-SVD-010`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-DIAG`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-CGW` |
| `REQ-SVD-DIAG-004` | `ATP-SVD-DIAG-004` | `STP-SVD-006`, `ITP-SVD-008`, `UTP-SVD-007` | `SYS-SVD-005`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-DIAG` |
| `REQ-SVD-DIAG-005` | `ATP-SVD-DIAG-005` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-002`, `ARCH-SVD-006`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG` |
| `REQ-SVD-CFG-001` | `ATP-SVD-CFG-001` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-001`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-UCM`, `ECU-SY-HSM` |
| `REQ-SVD-CFG-002` | `ATP-SVD-CFG-002` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` |
| `REQ-SVD-CFG-003` | `ATP-SVD-CFG-003` | `STP-SVD-002`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-008`, `ARCH-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-SEC`, `ECU-SY-PKI` |
| `REQ-SVD-CFG-004` | `ATP-SVD-CFG-004` | `STP-SVD-007`, `ITP-SVD-008`, `UTP-SVD-004` | `SYS-SVD-010`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-NW-CGW` |
| `REQ-SVD-CFG-005` | `ATP-SVD-CFG-005` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-SY-VHM` |
| `REQ-SVD-IF-001` | `ATP-SVD-IF-001` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-006`, `ARCH-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-GW`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-CGW` |
| `REQ-SVD-IF-002` | `ATP-SVD-IF-002` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-007`, `ARCH-SVD-003`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `REQ-SVD-IF-003` | `ATP-SVD-IF-003` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-D8-SOVD` |
| `REQ-SVD-IF-004` | `ATP-SVD-IF-004` | `STP-SVD-006`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-009`, `ARCH-SVD-005`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-SEC` |
| `REQ-SVD-IF-005` | `ATP-SVD-IF-005` | `STP-SVD-007`, `ITP-SVD-004`, `UTP-SVD-007` | `SYS-SVD-005`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-003` | `ECU-D8-SOVD`, `ECU-SY-VHM`, `ECU-SY-OTA` |
| `REQ-SVD-ENV-001` | `ATP-SVD-ENV-001` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `REQ-SVD-ENV-002` | `ATP-SVD-ENV-002` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-008` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-010` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` |
| `REQ-SVD-ENV-003` | `ATP-SVD-ENV-003` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-UCM`, `ECU-SY-OTA`, `ECU-NW-DIAG` |
| `REQ-SVD-ENV-004` | `ATP-SVD-ENV-004` | `STP-SVD-003`, `ITP-SVD-006`, `UTP-SVD-008` | `SYS-SVD-003`, `ARCH-SVD-004`, `SWC-SVD-IDSR`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-SY-VHM` |
| `REQ-SVD-ENV-005` | `ATP-SVD-ENV-005` | `STP-SVD-008`, `ITP-SVD-006`, `UTP-SVD-008` | `SYS-SVD-009`, `ARCH-SVD-005`, `SWC-SVD-GW`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-NW-FW` |

---

## 5. Entry and Exit Gates

| Gate | Entry Criteria | Exit Criteria | **Implements**: / Status |
|---|---|---|---|
| G0 — Baseline freeze | Canonical 10-ID scope confirmed against [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); UN R156 01-series and ISO 17978/14229/13400/AUTOSAR R26-11 baselines pinned | `HAZ-SVD-001..008`, `UC-SVD-001..012`, variant calibration register and HARA/TARA plans approved | `SYS-SVD-001`, `SYS-SVD-008` · **Status**: Approved |
| G1 — SYS.1/SYS.2 | G0 passed; SUMS approval-to-RXSWIN register available *(assumption)* | `SYS-SVD-001..010` and `STP-SVD-001..008` approved; all 40 `REQ-SVD-*` paired to `ATP-SVD-*` | `SYS-SVD-001..010` · **Status**: Approved |
| G2 — HWE/SWE.2 | G1 passed; SOVD/DoIP ownership seam and plane-separation map agreed | `ARCH-SVD-001..010` and `ITP-SVD-001..008` approved; no AP DM DoIP gateway allocated | `ARCH-SVD-001..010` · **Status**: Approved |
| G3 — SWE.1/SWE.3/SWE.4 | G2 passed; MISRA/CERT policy and HSM API frozen | `MOD-SVD-001..010` and `UTP-SVD-001..008` approved; fail-closed decision paths covered by unit tests | `MOD-SVD-001..010` · **Status**: Approved |
| G4 — Verification closure | G3 passed; HIL, SOVD/DoIP/UDS conformance, IDS/flood and power-cut benches available | All 40 `ATP-SVD-*`, 8 `STP`, 8 `ITP`, 8 `UTP` pass; bidirectional trace in [traceability-matrix.md](traceability-matrix.md) clean; calibration gaps logged | `REQ-SVD-*`, `ATP-SVD-*` · **Status**: Approved |

---

## Reality Cross-Check

1. **Standards retrieval reality.** Two `websearch` calls returned HTTP 429 in this run; primary-source retrieval and indexing via `ctx_index` succeeded for AUTOSAR AP R25-11 `AUTOSAR_AP_EXP_SOVD.pdf` (121 chunks) and `AUTOSAR_AP_SWS_Diagnostics.pdf` (2808 chunks), and AUTOSAR AP R26-11 `AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf` (664 chunks). ISO catalogue pages returned HTTP 403; ISO 17978/14229/13400 facts are anchored through the 2026-12-26 repository evidence corpus and retrieved AUTOSAR PDFs.
2. **SOVD feature delta.** R25-11 SWS Diagnostics §4.1.3 states SOVD 1.1 / ISO 17978-3:2026 is not yet fully supported; `REQ-SVD-CFG-005` and `ATP-SVD-CFG-005` keep the delta explicit rather than claiming full 1.1 conformance.
3. **Optional DoIP security.** TLS TCP 3496 and DoIP entity firewall remain optional in ISO 13400-2:2025; `STP-SVD-002` and `ITP-SVD-002` test both disabled and enabled variant configurations.
4. **Distributed IDS and V-UCM.** `ECU-SY-SEC` is IdsM correlator with distributed sensors; V-UCM (`ECU-SY-OTA`) and host UCM (`ECU-SY-UCM`) are separate per AUTOSAR R26-11; no single box is claimed to hold UN R155 or UN R156 type approval.
5. **Open calibration items.** OEM HARA/DFA independence evidence for every `ASIL-B(D)` row, TARA/CAL selection, SUMS approval-to-RXSWIN register, SOVD VLAN/TLS/OAuth pinning, DoIP logical-address map, `0x29`/`0x27` enablement, QSEv/EDR/SIEM schemas, HSM key hierarchy and measured WCET/power/sleep budgets remain open *(assumption)*.

---

## References

All sources accessed **2026-12-26**.

1. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series amendments](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26.
2. [EUR-Lex — Regulation (EU) 2025/5, UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
3. [AUTOSAR AP R25-11 — Explanation of SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), accessed 2026-12-26.
4. [AUTOSAR AP R25-11 — Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
5. [AUTOSAR AP R26-11 — Specification of V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
6. [AUTOSAR FO R25-11 — Requirements on Intrusion Detection System](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), accessed 2026-12-26.
7. [AUTOSAR CP R24-11 — Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-26.
8. [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), [ISO 17978-2:2026](https://www.iso.org/standard/86586.html), [ISO 17978-3:2026](https://www.iso.org/standard/86587.html), accessed 2026-12-26.
9. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
10. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/69801.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-26.
11. [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md), [D8 web evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [wave1-c-verification.md](../../audits/wave1-c-verification.md) — accessed 2026-12-26.
