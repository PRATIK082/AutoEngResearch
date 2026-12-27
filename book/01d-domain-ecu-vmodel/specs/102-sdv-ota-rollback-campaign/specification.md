# Feature Specification: 102 — SDV OTA Software Campaign, A/B Rollback and RXSWIN Gate

**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Feature ID**: `102-sdv-ota-rollback-campaign`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only tooling not linked)  
**Baseline**: 153-ID canonical census in [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), D8 domain in [08-safety-cyber-ota-diagnostics.md](../../domains/08-safety-cyber-ota-diagnostics.md), D7 domain in [07-zonal-gateways-and-hpc.md](../../domains/07-zonal-gateways-and-hpc.md), D5 domain in [05-infotainment-connectivity-hmi.md](../../domains/05-infotainment-connectivity-hmi.md), D8 web evidence in [08-safety-cyber-ota-diagnostics.md](../../web-evidence/08-safety-cyber-ota-diagnostics.md), and [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).  
**Companion artefacts**: [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)

---

## 1. Feature Goal and Design Invariant

**Goal.** Deliver a regulated, end-to-end software update campaign across a zonal SDV electrical/electronic architecture: a signed campaign offer with per-approval RXSWIN preconditions (UN R156 01 series `7.1.1.3` and `7.1.4`, in force since 2026-06-04), resumable authenticated download through the telematics tunnel, vehicle-level campaign orchestration (`V-UCM`), gateway distribution over DoIP and SOME/IP with firewall and IDS gating, SecOC/MACsec protection on in-vehicle links, A/B inactive-slot staging and boot confirmation, and safe rollback to the previous software version or a defined safe state after a failed or interrupted update (UN R156 `7.2.2.1.1`–`7.2.2.1.3`).

**Primary canonical scope (9 entries).** `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-IF-TEL`.

**Supporting canonical entries referenced by the chain (all in the 153-ID census).** `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-VHM`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-SY-SOC`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-CH-EPB`.

**Central invariant (freedom from interference, ISO 26262-9 Clause 7 / dependent failure analysis).** The update, security, diagnostic and connectivity plane is strictly separated from the ISO 26262 safety plane (`ECU-SY-SAFE`, zone safety islands, direct safe-state I/O with independent supply and clock). No OTA, gateway, diagnostic or IDS software may assert an actuator output or corrupt safety-plane state; the only legal cross-plane interaction is a read-only safe-state/energy vote into the campaign gate and a hard-wired inhibit or safe-state request out of the safety plane. `ASIL-B(D)` notations in this package denote decomposed **safety requirements** under ISO 26262-9 Table 1 with the parent safety goal retaining its original ASIL pending OEM HARA and dependent failure analysis *(assumption)*.

**Regulatory boundary.** UN R155 [2025/5] CSMS and UN R156 (+ 01 series) SUMS approvals apply to the manufacturer organisation and the vehicle type, **not** to an individual ECU; this specification does not claim ECU-level type approval. ISO 24089:2023 + Amd 1:2024 supplies technology-neutral software update engineering processes. Every unsourced numeric threshold is explicitly marked *(illustrative)* or *(assumption)* and is not a measured production value.

---

## 2. Scope, Variants and Non-Goals

| Dimension | In scope | Out of scope / boundary |
|---|---|---|
| Campaign lifecycle | Offer, RXSWIN precheck, consent, download, verify, stage, activate, confirm, report, cancel, rollback | Backend SUMS portal implementation and signing-key custody outside the vehicle |
| Update targets | `HPC-CENTRAL` AP software clusters and A/B image; `ZCU-FL/FR/RL/RR` A/B slots and Classic bootloaders; `ECU-IF-TEL` modem application | Calibration and variant coding that do not change the software version (AUTOSAR UCM exclusion) |
| Transport | TLS 1.3 backend tunnel via `ECU-IF-TEL`, SOME/IP service distribution, DoIP ISO 13400-2:2025 routing, UDS ISO 14229-1:2026, SOVD read/update APIs | Non-automotive diagnostic protocols |
| Protection | Package signature and hash, monotonic anti-rollback, SecOC PDU authentication, MACsec hop protection, firewall DPI, IDS/IdsM-QSEv gating | Cryptographic algorithm design; certification of a single ECU |
| Variants | `VAR-CEV-001` (BEV), `VAR-PSUV-001` (premium SUV, full campaign + full IDS/SIEM), `VAR-CVAN-001` (commercial van, reduced fleet scope and reduced IDS ruleset *(assumption)*) | Market-specific homologation extensions beyond the 01-series transitional dates 2028-09-01 and 2030-09-01 |

---

## 3. Use-Case Catalogue (`UC-OTA-*`)

| Use Case | Title | Primary Actor | Canonical ECU IDs | Postcondition / Fail-Safe |
|---|---|---|---|---|
| `UC-OTA-001` | Signed campaign offer and per-approval RXSWIN precheck | Backend SUMS / `ECU-IF-TEL` | `ECU-IF-TEL`, `ECU-SY-OTA`, `ECU-SY-PKI`, `HPC-CENTRAL` | Campaign accepted only when an RXSWIN is assigned to every assessed Regulation X approval; otherwise deferred with a diagnostic event |
| `UC-OTA-002` | Vehicle precondition and energy vote | `ECU-SY-OTA` (V-UCM) | `ECU-SY-OTA`, `HPC-CENTRAL`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-CH-EPB`, `ECU-SY-VHM` | Standstill, parking brake, battery state of charge, thermal window and absence of active safety faults unanimously satisfied before activation |
| `UC-OTA-003` | Resumable authenticated download over TLS 1.3 | Backend / `ECU-IF-TEL` | `ECU-IF-TEL`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-OTA` | Encrypted chunks staged with per-chunk hash; network loss resumes without writing the active slot |
| `UC-OTA-004` | Manifest, signature, hash and anti-rollback verification | `ECU-SY-OTA` / `ECU-SY-HSM` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-PKI`, `HPC-CENTRAL` | Two-stage verification at orchestrator and target bootloader; downgrade rejected except authorised recovery |
| `UC-OTA-005` | Gateway distribution over DoIP and SOME/IP | `ECU-NW-CGW` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` | Routed package reaches only targets in the signed consistency set; non-targets receive no programming frames |
| `UC-OTA-006` | A/B inactive-slot staging and dual-inverted slot metadata | `ECU-SY-UCM` / `ECU-SY-BOOT` | `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-UCM`, `ECU-SY-BOOT` | Only inactive slot written; active slot remains bootable throughout |
| `UC-OTA-007` | Atomic activation and boot confirmation across the consistency set | `ECU-SY-OTA` (V-UCM) | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` | All targets confirm health before commit; any failure triggers consistency-set rollback |
| `UC-OTA-008` | Safe rollback after failed or interrupted update | `ECU-SY-SAFE` / `ECU-SY-UCM` | `ECU-SY-SAFE`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-DEM`, `ECU-SY-EDR`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Previous version restored or vehicle placed in safe state within one power cycle *(illustrative: <= 120 s per host)* |
| `UC-OTA-009` | RXSWIN, DID, DTC and campaign history readout | Workshop / SOVD client | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-OTA`, `ECU-SY-DEM`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | RXSWIN readable via UDS DID on OBD/DoIP and SOVD; integrity-protected against unauthorised manipulation |
| `UC-OTA-010` | Firewall and IDS gating of campaign traffic | `ECU-SY-SEC` / `ECU-NW-FW` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-SY-SOC`, `ECU-IF-TEL` | SecOC MAC/freshness and MACsec integrity verified; SEv-to-QSEv filter drops floods without delaying rollback |
| `UC-OTA-011` | User information, consent and outcome reporting | Driver / HMI | `ECU-SY-OTA`, `ECU-SY-VHM`, `HPC-CENTRAL`, `ECU-IF-TEL` | Purpose, changes, duration and unavailable functions shown before execution; success or failure reported afterwards |
| `UC-OTA-012` | Campaign pause, abort and multi-ECU cancel | Backend / `ECU-SY-OTA` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` | V-UCM `kCancelling` reverts already activated clusters; no partially updated consistency set remains |
| `UC-OTA-013` | Delta package applicability and full-package fallback | `ECU-SY-OTA` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-CGW`, `HPC-CENTRAL` | Base-version or source-slot hash mismatch rejects delta before any inactive-slot write |
| `UC-OTA-014` | Workshop diagnostic flashing coexistence and session restoration | Workshop tester | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `0x29` APCE on DoIP/OTA path, hardened `0x27` fallback *(assumption)*; `0x28 01` / `0x85 01` restored after programming |

---

## 4. Hazard and Regulatory Basis (`HAZ-OTA-*`)

| Hazard ID | Hazard / Threat Scenario | Source Basis | Target / Safety Classification | Mitigating Requirements |
|---|---|---|---|---|
| `HAZ-OTA-001` | Activation while vehicle is moving or drive-away permitted during unsafe installation | UN R156 `7.2.2.1.3`, `7.2.2.3`; ISO 26262 HARA *(assumption)* | ASIL-D *(illustrative)*, FTTI <= 500 ms *(illustrative)* | `REQ-OTA-FUN-002`, `REQ-OTA-SAFE-001`, `REQ-OTA-SAFE-002` |
| `HAZ-OTA-002` | Loss of braking, steering or HV safe state during or after activation/rollback | ISO 26262-9 Clause 7 freedom from interference; HARA *(assumption)* | ASIL-D / ASIL-B(D) decomposed safety requirement *(assumption)* | `REQ-OTA-SAFE-003`, `REQ-OTA-SAFE-004`, `REQ-OTA-ENV-003` |
| `HAZ-OTA-003` | Power loss or 12 V brownout during inactive-slot write produces unbootable target | UN R156 `7.2.2.1.1`, `7.2.2.1.2`; ISO 16750-2 | ASIL-D *(illustrative)*; recovery within one power cycle *(illustrative: <= 120 s)* | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002` |
| `HAZ-OTA-004` | Forged, tampered or downgraded package executed via compromised gateway or signing key | UN R155 [2025/5] Annex 5 threats 12.1–12.4, mitigations M16/M11; ISO/SAE 21434 [RQ-09-03] | CAL4 *(assumption)* / SEC | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-SEC-004`, `REQ-OTA-SEC-005` |
| `HAZ-OTA-005` | Update executed on a registered 01-series vehicle without a dedicated RXSWIN for every assessed approval | UN R156 01 series `7.1.1.3`, `7.1.4`; `7.2.1.2` | QM / High regulatory | `REQ-OTA-FUN-001`, `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003`, `REQ-OTA-CFG-002` |
| `HAZ-OTA-006` | DoIP flood, spoofed SecOC MAC or IDS storm blocks rollback or diagnostic recovery | UN R155 [2025/5] Annex 5 threats 13.1, 18.3, 21.1; ITU-T X.1375 | SEC / availability of safe state | `REQ-OTA-SEC-006`, `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-004` |
| `HAZ-OTA-007` | Extended campaign drains 12 V battery or exceeds thermal headroom during activation | UN R156 `7.2.2.1.2`; ISO 16750-4; UN R10 | QM / High | `REQ-OTA-ENV-001`, `REQ-OTA-ENV-003`, `REQ-OTA-PERF-004` |

---

## 5. Mandatory Requirement Catalogue (All 8 Types, `REQ-OTA-*`)

### 5.1 Functional Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-FUN-001` | `ECU-SY-OTA` shall reject any campaign offer for a registered 01-series vehicle unless every Regulation X type approval assessed by the SUMS process (UN R156 01 series `7.1.1.3` and `7.1.4`) has a dedicated, integrity-protected RXSWIN in `SWC-OTA-RXSWIN`; the precheck result shall be logged before package transfer. | P1 | Functional / QM regulatory | `ATP-OTA-FUN-001` |
| `REQ-OTA-FUN-002` | `ECU-SY-OTA` shall gate download activation and commit on a unanimous vehicle precondition vote: standstill, parking brake applied *(assumption)*, battery state of charge >= 30 % *(illustrative)*, 12 V supply above the calibrated floor *(illustrative: 11.5 V)*, ambient/host thermal window, free inactive A/B slot on every consistency-set target, and no active safety-relevant fault. | P1 | Functional / ASIL-B(D) *(assumption)* | `ATP-OTA-FUN-002` |
| `REQ-OTA-FUN-003` | `ECU-IF-TEL` and `ECU-SY-OTA` shall perform chunked, resumable download of the signed vehicle package and software packages over TLS 1.3, verifying each chunk hash on receipt and the complete package digest before staging, with no write to an active slot. | P1 | Functional / QM + SEC | `ATP-OTA-FUN-003` |
| `REQ-OTA-FUN-004` | `ECU-SY-OTA` and target `ECU-SY-UCM`/`ECU-SY-BOOT` instances shall verify the manifest signature, software package signature and image hash via `ECU-SY-HSM`, and shall reject versions older than the monotonic anti-rollback counter except for an explicitly authorised recovery package. | P1 | Functional / ASIL-B / SEC | `ATP-OTA-FUN-004` |
| `REQ-OTA-FUN-005` | `ECU-NW-CGW` shall distribute packages over SOME/IP and route UDS/DoIP diagnostic frames only to the canonical targets named in the signed consistency set (`HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL` where targeted), and shall suppress broadcast programming frames to non-targets. | P1 | Functional / ASIL-D gateway *(illustrative)* | `ATP-OTA-FUN-005` |
| `REQ-OTA-FUN-006` | On verification failure, interrupted transfer, exhausted boot retries *(illustrative: 3)* or lost energy gate, the target bootloader and `SWC-OTA-WATCHDOG` shall restore the previously active A/B slot or command the defined safe state within one power cycle *(illustrative: <= 120 s per host)*, and report the outcome to `ECU-SY-DEM`, `ECU-SY-EDR` and the backend. | P1 | Functional / ASIL-D *(illustrative)* | `ATP-OTA-FUN-006` |

### 5.2 Performance and Timing Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-PERF-001` | Campaign verification and staging shall not degrade driving functions: verification WCET per slice <= 15 ms, campaign task period 20 ms, A/B write throughput shall leave >= 40 % *(illustrative)* spare Ethernet backbone capacity, and deferred campaigns shall respect the vehicle sleep-current budget *(illustrative values; confirmed by WCET and bus-load measurement)*. | P2 | Performance / QM + ASIL-B(D) *(assumption)* | `ATP-OTA-PERF-001` |
| `REQ-OTA-PERF-002` | `ECU-SY-SEC` and `ECU-NW-FW` shall detect and rate-limit SecOC freshness, MACsec and DoIP routing-activation floods within <= 10 ms local detection *(assumption)* while keeping the rollback path available; IDS reporting to `ECU-SY-SOC` shall occur store-and-forward within <= 15 min when connectivity is available *(assumption)*. | P1 | Performance / SEC | `ATP-OTA-PERF-002` |
| `REQ-OTA-PERF-003` | Gateway DoIP routing activation and SOME/IP package forwarding shall meet the calibrated P2/P2* timing bounds *(illustrative: P2 50 ms, P2* 5000 ms)* under concurrent diagnostic and OTA traffic, with firewall DPI not adding > 5 ms *(illustrative)* per routed frame. | P2 | Performance / ASIL-D gateway *(illustrative)* | `ATP-OTA-PERF-003` |
| `REQ-OTA-PERF-004` | The rollback watchdog shall detect a stalled activation or boot confirmation within its supervision window *(illustrative: 500 ms drive-inhibit reaction FTTI; boot confirmation window per variant)* and trigger safe-state or slot fallback without waiting for backend connectivity. | P1 | Performance / ASIL-D *(illustrative)* | `ATP-OTA-PERF-004` |

### 5.3 Safety Requirements (ISO 26262)

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-SAFE-001` | **Safety Goal:** no download, verification, installation, activation or rollback of an OTA campaign shall lead to unsafe driving, unintended drive-away, or hazardous loss of safety-relevant functions; FTTI <= 500 ms *(illustrative pending OEM HARA)*. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-OTA-SAFE-001` |
| `REQ-OTA-SAFE-002` | **Technical Safety Requirement:** activation shall occur only after a verified vehicle safe state and energy reserve from E2E-protected inputs; if any target in the consistency set fails health checks, all activated clusters shall roll back or the vehicle shall enter a safe state. | P1 | Safety / ASIL-D / ASIL-B(D) decomposed requirement *(assumption)* | `ATP-OTA-SAFE-002` |
| `REQ-OTA-SAFE-003` | **Freedom from Interference:** `ECU-SY-SEC`, `ECU-NW-CGW`, `ECU-SY-OTA` and diagnostic software shall have no write access to safety-plane actuator outputs or `ECU-SY-SAFE` state; memory partitioning, scheduling budgets and dependent failure analysis shall evidence coexistence per ISO 26262-9 Clause 7. | P1 | Safety / ASIL-D supporting *(assumption)* | `ATP-OTA-SAFE-003` |
| `REQ-OTA-SAFE-004` | Slot-state metadata shall be stored dual-inverted with active/pending markers and bounded boot-attempt counters *(illustrative: 3 retries)*; a torn, invalid or counter-exhausted slot shall select the known-good previous slot and latch an `ECU-SY-EDR` event. | P1 | Safety / ASIL-D *(illustrative)* | `ATP-OTA-SAFE-004` |

### 5.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement Statement | Priority | Type / CAL | Verification |
|---|---|---|---|---|
| `REQ-OTA-SEC-001` | All campaign packages shall be authenticated end to end by signature and digest verification in both `ECU-SY-OTA` and the target `ECU-SY-HSM`/`ECU-SY-BOOT` chain, implementing UN R155 [2025/5] Annex 5 M16 against threats 12.1–12.4 and ISO/SAE 21434 [RQ-09-03]. | P1 | Security / CAL4 *(assumption)* | `ATP-OTA-SEC-001` |
| `REQ-OTA-SEC-002` | Monotonic HSM-backed anti-rollback counters shall prevent downgrade of any updated software cluster on `HPC-CENTRAL` and `ZCU-FL/FR/RL/RR`; an authorised recovery package shall be gated by an explicit CSMS/SUMS approval record. | P1 | Security / CAL4 *(assumption)* | `ATP-OTA-SEC-002` |
| `REQ-OTA-SEC-003` | The RXSWIN-to-approval register in `SWC-OTA-RXSWIN` shall be integrity protected against unauthorised manipulation (UN R156 01 series Annex 1 evidence), and RXSWIN updates shall be signed by the SUMS backend and checked against `ECU-SY-PKI` trust anchors. | P1 | Security / CAL3 *(assumption)* | `ATP-OTA-SEC-003` |
| `REQ-OTA-SEC-004` | Backend-to-`ECU-IF-TEL` transport shall use certificate-pinned TLS 1.3 mTLS; in-vehicle CAN FD PDU traffic shall use AUTOSAR SecOC Profile 1 (`24Bit-CMAC-8Bit-FV`) or equivalent *(profile selection assumption)* and Ethernet switch-to-host hops shall use MACsec (GCM-AES-128 default, GCM-AES-256 supported, >= 2 SAs per channel for hitless SAK rotation). | P1 | Security / CAL4 *(assumption)* | `ATP-OTA-SEC-004` |
| `REQ-OTA-SEC-005` | `ECU-SY-SEC` shall aggregate distributed security sensors into AUTOSAR IdsM SEv-to-QSEv events with optional authenticator, enforce deny-by-default firewall rules (stateless, stateful, DPI of SOME/IP, SOME/IP-SD, DoIP) in `ECU-NW-FW`, and quarantine or drop campaign traffic on anomaly without blocking the safety-plane rollback path. | P1 | Security / CAL3 *(assumption)* | `ATP-OTA-SEC-005` |
| `REQ-OTA-SEC-006` | Use of UDS `0x29` Authentication over TLS DoIP / `0xE0` secured routing activation shall be a calibrated variant gate; a hardened per-device `0x27` HMAC-SHA256 fallback *(assumption)* shall support legacy workshop tools, and failed authentication, signature or rollback events shall be reported as QSEv to `ECU-SY-SOC`. | P2 | Security / CAL3 *(assumption)* | `ATP-OTA-SEC-006` |

### 5.5 Diagnostics Requirements (UDS ISO 14229-1 / DoIP ISO 13400-2 / SOVD)

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-DIAG-001` | `ECU-SY-DCM` shall expose per-approval RXSWIN, installed software versions, integrity validation data and campaign history via UDS DID readout (`0x22`) on OBD/DoIP and via SOVD data/faults operations, satisfying UN R156 `7.2.1.2` and 01-series Annex 1 readability evidence. | P1 | Diagnostics / QM regulatory | `ATP-OTA-DIAG-001` |
| `REQ-OTA-DIAG-002` | DoIP ISO 13400-2:2025 discovery (UDP 13400), unsecured TCP 13400 and optional TLS 3496 routing activation (`0x0005`, `0x0006`, diagnostic message `0x8001`) shall be configured explicitly per variant; TLS and the DoIP entity firewall are optional in the standard and shall not be assumed active by default. | P1 | Diagnostics / ASIL-B *(illustrative)* | `ATP-OTA-DIAG-002` |
| `REQ-OTA-DIAG-003` | Programming-session controls `0x10`, `0x28` and `0x85` shall be mapped to AUTOSAR UCM `kVerifying`, `kActivated`, `kRollingBack` and `kRollingBackFailed` states; production errors such as `UCM_ROLLBACK_FAILED` and `UCM_UPDATE_VERIFICATION_REJECTED` shall set Dem/EDR evidence and restore `0x28 01` / `0x85 01`. | P1 | Diagnostics / ASIL-B *(illustrative)* | `ATP-OTA-DIAG-003` |
| `REQ-OTA-DIAG-004` | Interrupted or failed updates shall be diagnosable without deleting event logs: `ECU-SY-DEM` and `ECU-SY-EDR` shall retain timestamped, sync-status-tagged DTC, freeze-frame and rollback evidence protected against unauthorised deletion or manipulation (UN R155 Annex 5 threat 21.1). | P1 | Diagnostics / ASIL-B / SEC | `ATP-OTA-DIAG-004` |

### 5.6 Configuration and Variant Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-CFG-001` | Each A/B host (`HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-IF-TEL` where updated) shall reserve two independently verifiable slots plus an unlocked storage margin *(assumption: >= 2x active image size per A/B host)* with a signed configuration record binding partition layout to variant coding. | P1 | Configuration / ASIL-B(D) *(assumption)* | `ATP-OTA-CFG-001` |
| `REQ-OTA-CFG-002` | A signed vehicle package shall carry the variant identifier (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`), VIN/configuration applicability, consistency set and the RXSWIN-to-approval mapping; a mismatched configuration shall be rejected before download. | P1 | Configuration / QM regulatory | `ATP-OTA-CFG-002` |
| `REQ-OTA-CFG-003` | Campaign preconditions (state-of-charge floor, thermal window, campaign timeout, boot-confirmation window), SecOC freshness synchronisation, MACsec SAK rotation and IDS SEv-to-QSEv filter chains shall be calibrated per variant and market *(all numeric values assumption pending OEM CSMS/SUMS freeze)*. | P2 | Configuration / QM + SEC | `ATP-OTA-CFG-003` |
| `REQ-OTA-CFG-004` | `VAR-CVAN-001` may use reduced campaign and IDS scope *(assumption)*, while `VAR-PSUV-001` carries full campaign and SIEM scope; in every variant A/B rollback or safe-state fallback and RXSWIN readability shall remain mandatory. | P2 | Configuration / QM regulatory | `ATP-OTA-CFG-004` |

### 5.7 Interface Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-IF-001` | `ECU-IF-TEL` shall expose a certificate-pinned TLS 1.3 mTLS tunnel to the backend and publish authenticated campaign status to `ECU-SY-OTA` over SOME/IP; `ECU-NW-CGW` shall expose SOME/IP service distribution and DoIP/UDS translation toward `ZCU-FL/FR/RL/RR`. | P1 | Interface / QM + SEC | `ATP-OTA-IF-001` |
| `REQ-OTA-IF-002` | Precondition and safe-state signals (standstill, parking brake, energy reserve, thermal headroom, safety fault) shall carry AUTOSAR E2E CRC, sequence counter and DataID protection with a freshness timeout *(illustrative: 100 ms)*; a failed E2E check shall defer activation and set a Dem event. | P1 | Interface / ASIL-D *(illustrative)* | `ATP-OTA-IF-002` |
| `REQ-OTA-IF-003` | `ECU-SY-HSM` shall provide a PKCS#11-like internal API for signature verification, hash, monotonic counter read/increment and secure-boot measurement to `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-PKI`, `ECU-SY-SEC` and zone bootloaders; private keys shall never leave HSM boundaries. | P1 | Interface / SEC | `ATP-OTA-IF-003` |
| `REQ-OTA-IF-004` | Gateway-routed UDS frames across CAN FD and Ethernet shall preserve E2E/SecOC protection with explicit byte order and signal-to-service translation in `ECU-NW-CGW`; MACsec-protected Ethernet hops shall maintain at least two security associations for key rotation without traffic interruption. | P1 | Interface / ASIL-D *(illustrative)* + SEC | `ATP-OTA-IF-004` |
| `REQ-OTA-IF-005` | Campaign status, RXSWIN and diagnostic evidence shall be exposed over SOVD (`ara::diag` software update and data/faults APIs per AUTOSAR AP R24-11) and SOME/IP to `ECU-SY-VHM` and HMI; SOVD authorization and proximity challenge shall gate privileged operations. | P2 | Interface / QM + SEC | `ATP-OTA-IF-005` |

### 5.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement Statement | Priority | Type / ASIL | Verification |
|---|---|---|---|---|
| `REQ-OTA-ENV-001` | `ECU-EN-IBS`, `ECU-EN-EFUSE` and the DC/DC keep-awake supply shall provide sufficient energy to complete download, verification, flash, activation and recovery including rollback (UN R156 `7.2.2.1.2`); voltage gate thresholds and hysteresis are *(illustrative: 11.5 V activate floor, 10.8 V abort floor)* pending OEM battery validation. | P1 | Environmental / Power / ASIL-D supporting *(assumption)* | `ATP-OTA-ENV-001` |
| `REQ-OTA-ENV-002` | During download and installation, additional host power *(illustrative: 5–15 W across active HPC and ZCU targets)* and thermal headroom shall be reserved so that ISO 16750-4 thermal derating or UN R10 EMC disturbance cannot interrupt an active slot write without triggering the rollback watchdog. | P2 | Environmental / EMC / Thermal / QM + ASIL-B(D) *(assumption)* | `ATP-OTA-ENV-002` |
| `REQ-OTA-ENV-003` | Updated hosts shall survive ISO 16750-2 supply transients, ISO 16750-4 temperature cycling and UN R10 EMC immunity in both active and inactive A/B states, with power-fail supervision resetting a stalled flash or activation step into the known-good slot. | P2 | Environmental / EMC / ASIL-D *(illustrative)* | `ATP-OTA-ENV-003` |

---
`REQ-OTA-ENV-001` gates power-stable programming and interrupted-flash recovery per `W6-008` and `W6-014`.

`REQ-OTA-IF-001` defines the zonal and HPC package interfaces required by `G5-027` and `G5-031` for atomic partial updates.

`REQ-OTA-CFG-001` records RXSWIN, campaign targeting and variant-binding rules addressing `G3-019`, `W6-026` and `W7-024`.

`REQ-OTA-DIAG-001` covers the diagnostic session transition and DoIP routing-activation risks recorded in `W2-026` and `W6-016`.

`REQ-OTA-SEC-001` ties signed boot, monotonic anti-rollback and key lifecycle to `W6-003`, `W6-005`, `W6-019` and `W4-016`.

`REQ-OTA-SAFE-001` implements the safe-state and brick-prevention evidence called for by `G3-018` and `W6-009`.

`REQ-OTA-PERF-001` budgets campaign windows against `W6-022` and `G3-002` on transport throughput and connectivity heterogeneity.

`REQ-OTA-FUN-001` derives from `G3-001`, `W2-010` and `W6-025` on fleet-scale campaign orchestration, safe-state activation and bootloader coordination.

## 6. Acceptance Criteria (`ATP-OTA-*`)

Each acceptance criterion is paired one-to-one with a `REQ-OTA-*` row and is elaborated in [plan.md](plan.md) and [traceability-matrix.md](traceability-matrix.md). **Status**: Approved for all criteria below.

| Acceptance ID | Criterion ( Measurable Pass Condition ) | Traces To | Method |
|---|---|---|---|
| `ATP-OTA-FUN-001` | 01-series vehicle without a complete per-approval RXSWIN map is refused with zero bytes transferred and a logged SUMS event; complete map passes precheck | `REQ-OTA-FUN-001` | HIL + SUMS record audit |
| `ATP-OTA-FUN-002` | Injection of any single failed precondition (motion, parking brake, SoC, voltage, thermal, slot, safety fault) defers activation; unanimous pass allows commit | `REQ-OTA-FUN-002` | HIL fault injection |
| `ATP-OTA-FUN-003` | Simulated network loss mid-download resumes from last verified chunk; active slot hash unchanged; full-package digest failure aborts before staging | `REQ-OTA-FUN-003` | SIL/HIL network-loss test |
| `ATP-OTA-FUN-004` | Tampered manifest, tampered image and downgraded counter are each rejected at orchestrator and target; authorised recovery package accepted only with SUMS approval record | `REQ-OTA-FUN-004` | SIL negative tests |
| `ATP-OTA-FUN-005` | Only consistency-set targets receive programming frames; non-target ECUs log zero UDS `0x34`/`0x36` requests | `REQ-OTA-FUN-005` | Multi-ECU HIL bus trace |
| `ATP-OTA-FUN-006` | Power cut during inactive-slot write and boot-retry exhaustion each restore previous slot or safe state within *(illustrative: <= 120 s per host)* with Dem/EDR and backend report | `REQ-OTA-FUN-006` | Power-cut bench + HIL |
| `ATP-OTA-PERF-001` | Measured verification WCET, task period, spare backbone capacity and deferred sleep current meet the *(illustrative)* budgets while driving functions show zero degradation | `REQ-OTA-PERF-001` | WCET + bus-load measurement |
| `ATP-OTA-PERF-002` | SecOC/MACsec/DoIP flood detected and rate-limited within *(assumption: <= 10 ms)*; rollback path remains functional; QSEv upload within *(assumption: <= 15 min)* | `REQ-OTA-PERF-002` | Pentest + IDS timing bench |
| `ATP-OTA-PERF-003` | P2/P2* bounds met under concurrent DoIP and OTA load; firewall DPI overhead within *(illustrative: <= 5 ms)* per routed frame | `REQ-OTA-PERF-003` | Gateway load test |
| `ATP-OTA-PERF-004` | Stalled activation/boot confirmation triggers watchdog safe-state or slot fallback within *(illustrative: 500 ms FTTI)* with no backend dependency | `REQ-OTA-PERF-004` | HIL stall injection |
| `ATP-OTA-SAFE-001` | Vehicle HARA/FTA links `HAZ-OTA-001`/`002` to safety goal; activation while moving or drive-away permitted during unsafe installation is prevented within FTTI | `REQ-OTA-SAFE-001` | HARA review + vehicle test |
| `ATP-OTA-SAFE-002` | One failing target in the consistency set causes rollback of all activated clusters or safe state; no partial update remains | `REQ-OTA-SAFE-002` | Multi-target HIL fault injection |
| `ATP-OTA-SAFE-003` | MPU/MMU map, scheduling budget and DFA evidence show zero write path from update/security/diagnostic software to safety-plane outputs | `REQ-OTA-SAFE-003` | Static analysis + DFA audit |
| `ATP-OTA-SAFE-004` | Bit-flip in dual-inverted slot metadata or exhausted boot counter selects known-good previous slot and latches EDR event | `REQ-OTA-SAFE-004` | Unit bit-flip + reset injection |
| `ATP-OTA-SEC-001` | Signature and digest verification succeed at both orchestrator and target; tampered package at any hop is rejected and raises a QSEv | `REQ-OTA-SEC-001` | Negative security test |
| `ATP-OTA-SEC-002` | Downgrade attempt blocked by HSM monotonic counter on every A/B host; authorised recovery path requires explicit approval token | `REQ-OTA-SEC-002` | Downgrade + recovery test |
| `ATP-OTA-SEC-003` | Unauthorised RXSWIN DID write or register tampering rejected; SUMS-signed RXSWIN update verified against PKI anchor | `REQ-OTA-SEC-003` | Tamper test + PKI audit |
| `ATP-OTA-SEC-004` | TLS 1.3 mTLS pin enforcement, SecOC Profile 1 MAC/freshness and MACsec GCM-AES-128/256 with >= 2 SAs verified on the defined link matrix | `REQ-OTA-SEC-004` | Protocol conformance + SAK rotation test |
| `ATP-OTA-SEC-005` | Deny-by-default firewall rules and IdsM filter chain drop campaign anomalies and quarantine offending flow while preserving rollback path | `REQ-OTA-SEC-005` | Firewall/IDS conformance test |
| `ATP-OTA-SEC-006` | `0x29` APCE over TLS DoIP and calibrated `0x27` fallback behave per variant; auth/signature/rollback failures generate QSEv to `ECU-SY-SOC` | `REQ-OTA-SEC-006` | Diagnostic security test |
| `ATP-OTA-DIAG-001` | UDS `0x22` DID on OBD/DoIP and SOVD return per-approval RXSWIN, versions, integrity data and campaign history matching the SUMS register | `REQ-OTA-DIAG-001` | Tester readout + register diff |
| `ATP-OTA-DIAG-002` | DoIP UDP 13400 discovery, TCP 13400 and TLS 3496 routing activation and `0x8001` diagnostic routing conform to ISO 13400-2:2025 with variant-documented TLS/firewall config | `REQ-OTA-DIAG-002` | DoIP conformance test |
| `ATP-OTA-DIAG-003` | `0x10`/`0x28`/`0x85` map to UCM states; `UCM_ROLLBACK_FAILED` and verification rejection latch Dem/EDR evidence and restore `0x28 01`/`0x85 01` | `REQ-OTA-DIAG-003` | UCM/DCM integration test |
| `ATP-OTA-DIAG-004` | Failed/interrupted update evidence and DTC/freeze frame survive power cycle and are protected against unauthorised deletion | `REQ-OTA-DIAG-004` | Dem/EDR integrity test |
| `ATP-OTA-CFG-001` | Flash map shows two verifiable slots plus *(assumption)* unlocked margin per A/B host, with signed configuration record | `REQ-OTA-CFG-001` | Flash-map inspection |
| `ATP-OTA-CFG-002` | Mismatched VIN/variant/configuration or inconsistent consistency set rejected before download | `REQ-OTA-CFG-002` | Manifest negative test |
| `ATP-OTA-CFG-003` | Per-variant calibration record covers preconditions, SecOC freshness, MACsec SAK rotation and IDS filter chains with named approval authority | `REQ-OTA-CFG-003` | Calibration audit |
| `ATP-OTA-CFG-004` | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` scope matrix enforced; RXSWIN readability and rollback/safe state present in all three | `REQ-OTA-CFG-004` | Variant matrix review + HIL |
| `ATP-OTA-IF-001` | TLS 1.3 mTLS tunnel, SOME/IP campaign status and CGW DoIP/UDS distribution interoperate with correct service discovery and E2E | `REQ-OTA-IF-001` | Interface integration test |
| `ATP-OTA-IF-002` | CRC/counter/DataID corruption or signal ageing beyond *(illustrative: 100 ms)* defers activation and sets Dem event | `REQ-OTA-IF-002` | E2E fault injection |
| `ATP-OTA-IF-003` | HSM API enforces key non-exportability, monotonic counter atomicity and measured-boot reporting for all callers | `REQ-OTA-IF-003` | HSM API + audit test |
| `ATP-OTA-IF-004` | SecOC/E2E byte order and signal-to-service translation verified across CAN FD and Ethernet; MACsec SAK rotation causes no packet loss | `REQ-OTA-IF-004` | Bus trace + SAK rotation test |
| `ATP-OTA-IF-005` | SOVD software update, data and faults APIs and SOME/IP/VHM status respect authorization and proximity challenge | `REQ-OTA-IF-005` | SOVD conformance test |
| `ATP-OTA-ENV-001` | Energy budget covers full campaign plus recovery; low-battery injection at *(illustrative)* thresholds defers or aborts without unbootable target | `REQ-OTA-ENV-001` | Bench voltage-profile + HIL |
| `ATP-OTA-ENV-002` | Additional host power and thermal headroom *(illustrative: 5–15 W)* maintained; thermal derating or EMC disturbance triggers safe abort/rollback | `REQ-OTA-ENV-002` | Thermal chamber + EMC test |
| `ATP-OTA-ENV-003` | ISO 16750-2/4 and UN R10 immunity pass in both A/B states; power-fail supervisor resets stalled activation into known-good slot | `REQ-OTA-ENV-003` | Environmental + power-fail bench |

---

## 7. Status Gates and `Implements` Directives (spec-kit-v-model v0.7.2)

| V-Model Artifact | Work Product IDs | Gate Status | Directive |
|---|---|---|---|
| Requirements (`SWE.1`) | `REQ-OTA-*` (36), `HAZ-OTA-*` (7) | **Status**: Approved | `Implements: SYS-OTA-001..010, REQ-OTA-*` |
| Acceptance (`ATP`) | `ATP-OTA-*` (36) | **Status**: Approved | `Implements: REQ-OTA-*` |
| System design (`SYS.1`/`SYS.2`) | `SYS-OTA-001..010` | **Status**: Approved | `Implements: REQ-OTA-FUN-*, REQ-OTA-SAFE-*, REQ-OTA-SEC-*` |
| Hazard analysis | `HAZ-OTA-001..007` | **Status**: Approved | `Implements: REQ-OTA-SAFE-*, REQ-OTA-SAFE-004, REQ-OTA-ENV-001` |
| Architecture design (`HWE`/`SWE.2`) | `ARCH-OTA-001..010` | **Status**: Approved | `Implements: SYS-OTA-*, REQ-OTA-IF-*, REQ-OTA-CFG-*` |
| System test (`STP`) | `STP-OTA-001..008` | **Status**: Approved | `Implements: ATP-OTA-*, SYS-OTA-*` |
| Module design (`SWE.3`/`SWE.4`) | `MOD-OTA-001..010` | **Status**: Approved | `Implements: ARCH-OTA-*, REQ-OTA-*` |
| Integration test (`ITP`) | `ITP-OTA-001..008` | **Status**: Approved | `Implements: ATP-OTA-*, ARCH-OTA-*` |
| Unit test (`UTP`) | `UTP-OTA-001..008` | **Status**: Approved | `Implements: ATP-OTA-*, MOD-OTA-*` |
| Traceability | [traceability-matrix.md](traceability-matrix.md) | **Status**: Approved | `Implements: REQ-OTA-*, ATP-OTA-*, STP-OTA-*, ITP-OTA-*, UTP-OTA-* -> SYS/HWE/SWC -> canonical ECU ID -> standard` |

Implementation tasks in [tasks.md](tasks.md) carry explicit `Implements:` directives citing parent `MOD-OTA-*`, `ARCH-OTA-*`, `SYS-OTA-*` and `REQ-OTA-*` IDs; no task may claim an `Implements` directive without a corresponding upstream requirement in [traceability-matrix.md](traceability-matrix.md).

---

## 8. Working Concept Summary (7 Steps)

1. **Offer & RXSWIN precheck** — `ECU-IF-TEL` receives a signed campaign offer over certificate-pinned TLS 1.3; `ECU-SY-OTA` verifies per-approval RXSWIN presence against UN R156 01 series `7.1.1.3`/`7.1.4` before any download (`UC-OTA-001`).
2. **Vehicle precondition vote** — V-UCM collects E2E-protected standstill, parking brake, energy, thermal, storage and safety-fault inputs; defer if any gate fails (`UC-OTA-002`).
3. **Authenticated download & distribution** — resumable chunks traverse the firewall/IDS gate, `ECU-NW-CGW` and SOME/IP/DoIP distribution with SecOC/MACsec protection (`UC-OTA-003`, `UC-OTA-005`).
4. **Two-stage verification & staging** — `ECU-SY-HSM` verifies signature, digest and monotonic counter; only the inactive A/B slot is written with dual-inverted metadata (`UC-OTA-004`, `UC-OTA-006`).
5. **Atomic activation & boot confirmation** — V-UCM requests State Management `PrepareUpdate`/`VerifyUpdate`; the safety plane supervises drive inhibit; `ECU-SY-BOOT` confirms boot health before `Finish` commits the consistency set (`UC-OTA-007`).
6. **Fail-safe rollback & evidence** — on failure, timeout or power loss, `SWC-OTA-WATCHDOG` and UCM `Rollback`/`PrepareRollback` revert the previous slot or place the vehicle in a safe state, latching Dem/EDR and QSEv evidence (`UC-OTA-008`).
7. **Diagnostics & reporting** — RXSWIN, versions, DTC, freeze frame and campaign history are readable via UDS DID/OBD/DoIP and SOVD; user and backend receive success or failure notices (`UC-OTA-009`, `UC-OTA-011`).

Full module-level design and diagrams are in [design.md](design.md).

---

## Reality Cross-Check

| Claim / design choice | Primary-source reality | Verdict / calibration action |
|---|---|---|
| RXSWIN precondition on registered 01-series vehicles | UN R156 01 series `7.1.1.3` (dedicated RXSWIN per Regulation X approval) and `7.1.4` (no update unless every assessed approval has an RXSWIN), in force 2026-06-04 per C.N.237.2026; `7.2.1.2` retitled "Requirements for RXSWIN"; original-series transition 2028-09-01 / 2030-09-01 | Supported; `REQ-OTA-FUN-001`, `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003` implement a DID-readable, integrity-protected per-approval register; OEM SUMS register and approval list remain open calibration |
| Previous-version rollback or safe state, sufficient power including recovery | UN R156 `7.2.2.1.1`–`7.2.2.1.3` mandates restoration or safe state, sufficient power including recovery, and prevention of unsafe driving; it does **not** mandate A/B slots or a specific rollback time | Supported with implementation choice; *(illustrative: <= 120 s per host)* must be replaced by measured boot/rollback data |
| CSMS, SUMS, TARA, update threats and mitigations | UN R155 [2025/5] (Supplement 3, in force 2025-01-10) Annex 5 threats 12.1–12.4, 13.1, 18.3, 21.1 with M16/M11/M3; ISO/SAE 21434:2021 [RQ-09-03], Clause 15, Annex E CAL1–4 | Supported; CAL and IDS latency figures are *(assumption)* pending OEM TARA; type approval attaches to manufacturer CSMS/SUMS and vehicle type, not to an ECU |
| UCM and V-UCM split with `kCancelling` rollback | AUTOSAR AP R24-11 UCM SWS (document 888) and V-UCM SWS (document 1090), split since R23-11: V-UCM coordinates backend, VSM, driver approval and campaign recovery; UCM has no client authentication and excludes calibration/variant coding | Supported; `ECU-SY-OTA` is V-UCM, `ECU-SY-UCM` is per-host UCM; authentication is supplied by SecOC/MACsec/TLS/IDS, not by UCM itself |
| SecOC, MACsec, firewall, IDS and SOVD | AUTOSAR CP SecOC R24-11 (PDU-level MAC and freshness), FO MACsec R25-11 (GCM-AES-128/256, >= 2 SAs), CP/AP Firewall R24-11/R25-11 (stateless, stateful, DPI), FO IDS R25-11 (sensors, IdsM SEv-to-QSEv, Sem/IdsR; 8-byte Event Frame, 16 kByte recommended QSEv max), AP Diagnostics R24-11 (SOVD software update and UDS/SOVD mapping) | Supported with distributed-IDS refinement; `ECU-SY-SEC` is the correlator/IdsM rather than a single sniffing box |
| DoIP TLS and firewall assumed active | ISO 13400-2:2025 explicitly classifies TLS (TCP 3496) and DoIP entity firewall as **optional** features; discovery and routing are mandatory | Calibration gate added in `REQ-OTA-DIAG-002` and `REQ-OTA-SEC-006`; no implicit security assumed |
| `0x29` vs `0x27` diagnostic authorisation | ISO 14229-1:2026 Edition 4 (published 2026-06, replacing 2020 + Amd 1:2022) retains `0x29` Authentication introduced in 2020; `0x27` remains widely fielded | Coexistence policy required: `0x29` APCE over TLS DoIP / `0xE0` secured routing activation for OTA path, hardened `0x27` HMAC-SHA256 fallback *(assumption)* |
| ASIL and FTTI values | ISO 26262-9 Table 1 permits decomposition of safety **requirements** only; ASIL, FTTI, voltage floors, power and timing values are not fixed by the cited regulations | All engineering numbers marked *(illustrative)* or *(assumption)*; HARA, TARA and DFA required to freeze them |

---

## References

1. [UNECE ECE/TRANS/WP.29/2025/142 — Proposal for a new 01 series of amendments to UN Regulation No. 156](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26.
2. [UN Depositary Notification C.N.237.2026.TREATIES-XI.B.16.156 — R156 01 series entry into force 4 June 2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), accessed 2026-12-26.
3. [UNECE GRVA-23-26e — Proposal for amendments to the Interpretation Document for UN R156 (01 series, RXSWIN)](https://unece.org/sites/default/files/2025-09/GRVA-23-26e.pdf), accessed 2026-12-26.
4. [UNECE ECE/TRANS/WP.29/2021/60 base R156 text](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf), accessed 2026-12-26.
5. [EUR-Lex UN Regulation No. 155 [2025/5] consolidated including Supplement 3](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
6. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html), accessed 2026-12-26.
7. [ISO 24089:2023 — Road vehicles, software update engineering](https://www.iso.org/standard/77796.html), accessed 2026-12-26.
8. [AUTOSAR AP R24-11 SWS Update and Configuration Management (document 888)](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
9. [AUTOSAR AP R24-11 SWS Vehicle Update and Configuration Management (document 1090)](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
10. [AUTOSAR CP R24-11 SWS Secure Onboard Communication (document 654)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26.
11. [AUTOSAR AP R24-11 SWS Diagnostics (SOVD and UDS mapping, document 723)](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
12. [AUTOSAR AP R24-11 SWS Intrusion Detection System Manager (document 978)](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf), accessed 2026-12-26.
13. [AUTOSAR FO R25-11 RS Intrusion Detection System](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), accessed 2026-12-26.
14. [AUTOSAR FO R25-11 RS MACsec](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf), accessed 2026-12-26.
15. [AUTOSAR CP R24-11 SWS Firewall](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf), accessed 2026-12-26.
16. [ISO 13400-2:2025 — DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
17. [ISO 14229-1:2026 — Unified diagnostic services, application layer, Edition 4](https://www.iso.org/standard/87962.html), accessed 2026-12-26.
18. [ISO 26262-9:2018 — ASIL decomposition, coexistence and dependent failure analysis](https://www.iso.org/standard/68391.html), accessed 2026-12-26.
19. [ITU-T X.1375 — Guidelines for an intrusion detection system for in-vehicle networks](https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en), accessed 2026-12-26.
[Frozen research evidence index](../../../../research/KNOWLEDGE_INDEX.md)
