# ECU-SY-BOOT ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-boot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md).

# ECU-SY-BOOT — Firmware / Bootloader Orchestrator vECU Deep Per-ECU Dossier

**Canonical ID:** `ECU-SY-BOOT` (Firmware / Bootloader Orchestrator vECU)  
**Domain:** D8 — Safety, Cybersecurity, OTA, Diagnostics & Health  
**Layer:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Active derivation, **Status**: Approved (aligned to [D8 domain specification](../domains/08-safety-cyber-ota-diagnostics.md))  
**Baseline:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (entry `ECU-SY-BOOT`, `DERIVED`, `HPC-* + ZCU-*`, `ASIL-B / SEC`, `SHARED`), [web-evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md), [coverage manifest](./COVERAGE_MANIFEST.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md).  
**Toolchain reference (local-only; plain-code reference, no link):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`).

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-BOOT` is the **per-host secure bootloader and A/B slot authority** instantiated on every `HPC-*` and `ZCU-*` update target. It establishes a hardware root-of-trust chain from BootROM through HSE/HSM firmware and IVT to the signed active slot, refuses execution of tampered, downgraded or counter-regressed images, manages atomic A/B commit records and boot-confirmation counters, and restores the signed known-good slot automatically within one power cycle when confirmation fails. It supplies boot state, measured-boot digests and rollback evidence to `ECU-SY-UCM`, `ECU-SY-OTA`, `ECU-SY-BOOT`'s host `ECU-SY-HSM`, `ECU-SY-DEM` and `ECU-SY-EDR`.

Production boot reality (retrieved 2026-12-26): on the S32G3 network processor, **BootROM executes on `HSE_M7` immediately after hardware reset**; `BOOT_SEQ` in the IVT boot configuration word selects secure boot, where control passes to HSE firmware, with 16 XRDC isolation domains and an HSE root of trust supporting secure boot and PKI (<https://www.nxp.com/docs/en/application-note/AN13456.pdf>, <https://www.nxp.com/docs/en/fact-sheet/S32G3VNPFS.pdf>, <https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf>). On AURIX-class MCUs, the isolated HSM subsystem (own CPU, TRNG, AES and public-key accelerator, protected DFlash, bus access firewall) performs AES-CMAC tamper detection before releasing the main core, with SHA-224/SHA-256 and NIST P-256 / Brainpool P-256 / Curve25519 / Ed25519 supported in hardware (<https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf>, <https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf>). AURIX TC4x CSRM lists secure boot, secure key storage, secure update, debugger protection, device attestation and flight recorder as hardware security use cases (<https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62>).

Standards alignment: UN R156 requires update authenticity/integrity, protection against downgrade and the ability to restore the previous version or place the vehicle in a safe state after a failed/interrupted OTA, with sufficient power including recovery; the **01 series** (in force 2026-06-04) adds `7.1.1.3` dedicated RXSWIN per Regulation No. X approval and `7.1.4` no update of registered 01-series vehicles unless every assessed approval has an RXSWIN (<https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf>, <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf>). ISO 24089:2023 (+ Amd 1:2024) governs software update engineering at organisational/project level (<https://www.iso.org/standard/77796.html>). AUTOSAR AP R24-11 UCM `[SWS_UCM_00110]` requires `PrepareRollback` per Function Group and optional `ResetMachine` on rollback, while State Management `[SWS_SM_00643]`..`[SWS_SM_00645]` defines shutdown and success/failure of rollback preparation (<https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf>, <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf>).

**Design invariant (freedom from interference, ISO 26262-9 Clause 7):** `ECU-SY-BOOT` has **no direct actuator output path**; during boot and rollback it must not inhibit `ECU-SY-SAFE` hard-wired safe-state gating, and rollback execution is confined to the update plane of its host. A boot-chain or confirmation failure selects the known-good signed slot and latches evidence, never a silent downgrade to an unsigned image.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-BOOT` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **No (primary)** | ASIL-B(D) / SEC boot authority; ASIL-D safe-state gate remains in `ECU-SY-SAFE` |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Secondary** | Instantiated on `ZCU-*` hosts under `G2` regional placement, but bootloader function itself is common across hosts |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign? | **Yes — secondary** | Receives activation/commit intent from `ECU-SY-OTA`/`ECU-SY-UCM` and identity from `ECU-SY-PKI` |
| `G4` | Safety redundancy or OEM variant portability required? | **Yes — primary (SHARED)** | Dual A/B slots plus independent safety-island supervision; catalogue placement `SHARED` |
| `G5` | Legacy certified supplier black box retained? | **No** | Derived orchestrator; legacy target bootloaders may be retained as secured interfaces |

**Committed gate path:** `G3 + G4` (with `G2` host instantiation), matching the D8 domain derivation row for `ECU-SY-BOOT`.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-BOOT`, `DERIVED` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-*` + `ZCU-*` secure bootloader partition per host; `G4` paired with `SAFETY-ISLAND` supervisor |
| SoC class | HSE/HSM-equipped HPC or zone MCU *(illustrative selection: S32G3 HSE / AURIX TC4x CSRM / TC3xx HSM per host)* |
| OS / middleware | Hardware BootROM + HSE/HSM firmware + AUTOSAR CP/AP bootloader; AP `ara::com` UCM/SM interface for `PrepareRollback`/`ResetMachine`/`VerifyUpdate`; StbM time for boot evidence |
| Boot chain | `BootROM(HSE_M7)` → `BOOT_SEQ` in IVT → HSE/HSM firmware → slot header and signature/counter verification → main core release → measured-boot digest and boot-confirmation window |
| Diagnostics | UDS ISO 14229-1:2026 `0x10 0x02` programming session, `0x29` Authentication (APCE/ACR) preferred with `0x27` SecurityAccess fallback, `0x22` active-slot DID, `0x31` boot-confirmation/verification routine, `0x34/0x36/0x37` download services; denial returns NRC `0x33`/`0x34` |
| Safety / security | ASIL-B(D) / SEC *(assumption pending OEM HARA)*; ISO 26262-9 Clause 7 DFA, ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series `7.1.1.3`/`7.1.4`, ISO 24089:2023 |
| Timing / storage | Boot trust-chain release *(sourced structure; illustrative budget: <= 500 ms)*; rollback to known-good A slot within one power cycle *(illustrative: <= 120 s including boot)*; boot-confirmation window *(illustrative: 3 power cycles or 300 s)*; dual independently verifiable A/B slots with unlocked margin *(assumption: >= 2x active image size per host)* |
| Power / environmental | Independent safety-island supply for `ECU-SY-SAFE`; host hold-up sufficient to complete rollback *(assumption: >= 30 s from detected low-SoC trigger)*; UN R10 EMC, ISO 16750 / LV 124; ambient *(illustrative: -40 to +85 degC)* |

### 1.4 Variant Applicability

| Variant | `ECU-SY-BOOT` scope | A/B and rollback policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Per HPC/ZCU host, full secure boot and A/B rollback | Dual signed slots, monotonic counter, RXSWIN boot precondition | D8 Section 8; UN R156 01 |
| `VAR-PSUV-001` | Per HPC/ZCU host, full secure boot plus measured-boot attestation | Same A/B policy with extended attestation evidence *(assumption)* | D8 Section 8 |
| `VAR-CVAN-001` | Per HPC/ZCU host, reduced campaign cadence *(assumption)* | A/B slots and rollback mandatory in every variant | D8 Section 8 |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  ROM["BootROM on HSE_M7 after hardware reset"] --> IVT["BOOT_SEQ in IVT selects secure boot"]
  IVT --> HSE["HSE HSM firmware root of trust"]
  PKI["ECU-SY-PKI signing identity and revocation"] --> VER["SWC-BOOT-VER slot signature and counter check"]
  HSE --> VER
  SLOT["A/B slot headers and CRC protected commit record"] --> VER
  VER --> REL["Release main application core"]
  REL --> CONF["SWC-BOOT-SLOT boot confirmation counter"]
  UCM["ECU-SY-UCM Activate Finish and Rollback"] --> CONF
  CONF --> ATTEST["SWC-BOOT-ATTEST measured boot digest"]
  ATTEST --> OTA["ECU-SY-OTA and ECU-SY-VHM evidence"]
  CONF --> ROLL["SWC-BOOT-ROLL restore known-good slot"]
  ROLL --> DEM["ECU-SY-DEM DTC and freeze frame"]
  ROLL --> EDR["ECU-SY-EDR write-once evidence"]
  DCM["ECU-SY-DCM UDS programming and 0x31 routine"] --> ROLL
  SAFE["ECU-SY-SAFE independent safety plane"] --> ACT["Actuator safe state"]
  ROLL -. "FFI barrier ISO 26262-9 Clause 7 no actuator path" .-> SAFE
```

Diagram 1 traces `REQ-BOOT-SAFE-001`, `REQ-BOOT-SEC-001` and the hardware root-of-trust chain.

---

## 2. Use Cases

| Use-case ID | Name | Actor / Trigger | Observable outcome | Trace to baseline |
|---|---|---|---|---|
| `UC-BOOT-001` | Hardware-rooted secure boot | Power-on reset | BootROM → HSE/HSM → IVT → signed slot chain verifies signature, hash and monotonic counter before main core release; tampered or downgraded slot blocked | NXP AN13456; AURIX HSM training |
| `UC-BOOT-002` | A/B activation and boot confirmation | `ECU-SY-UCM` Activate and controlled reset | New slot boots once with provisional commit; safety heartbeats, measured boot and RXSWIN identity confirmed within window before Finish | AUTOSAR `[SWS_UCM_00110]`; UN R156 |
| `UC-BOOT-003` | Automatic rollback to known-good slot | Confirmation timeout, signature fail, safety fault or counter regression | Known-good slot restored within one power cycle *(illustrative: <= 120 s)* without workshop; Dem/EDR evidence latched; no unsafe driving | UN R156 OTA rollback; `REQ-SY-PERF-002` |
| `UC-BOOT-004` | Measured boot attestation and diagnostic evidence | `ECU-SY-OTA` or authorised tester `0x31`/`0x22` | Slot digest, active A/B index, counter and rollback status reported; `0x29`/`0x27` gating prevents unauthorised slot manipulation | ISO 14229-1:2026 |
| `UC-BOOT-005` | Workshop-assisted programming recovery | `0x10 0x02` + `0x29` Authentication and `0x34/0x36/0x37` | Bootloader accepts only authenticated target slots with valid signature/counter; denial returns NRC `0x33`/`0x34`; safety plane unaffected | `REQ-SY-DIAG-001` |

### 2.1 Secure Boot and Rollback Decision Flowchart

```mermaid
flowchart TD
  RESET["Hardware reset BootROM on HSE_M7"] --> SEQ{"BOOT_SEQ selects secure boot"}
  SEQ -- "No" --> LOCK["Fail closed with debugger and unsigned boot blocked"]
  SEQ -- "Yes" --> HSM["HSE HSM firmware verifies IVT and slot header"]
  HSM --> SIG{"Signature hash and monotonic counter valid and not revoked"}
  SIG -- "No" --> ROLL["SWC-BOOT-ROLL select known-good signed slot"]
  SIG -- "Yes" --> REL["Release main core and start boot confirmation window"]
  REL --> CONF{"Safety heartbeats measured boot and RXSWIN identity confirm"}
  CONF -- "No" --> ROLL
  CONF -- "Yes" --> FIN["Publish confirmed commit and notify UCM Finish"]
  ROLL --> PREP["PrepareRollback and optional ResetMachine per SWS_UCM_00110"]
  PREP --> CHK{"Known-good slot verified and EDR Dem latch written"}
  CHK -- "No" --> SAFE["Hold host in safe boot state and report SY_BOOT_ROLLBACK"]
  CHK -- "Yes" --> GOOD["Boot known-good slot and report rollback evidence"]
```

Diagram 2 realises `UC-BOOT-001` through `UC-BOOT-005` and cites `REQ-BOOT-FUN-001`..`003`, `REQ-BOOT-PERF-002` and UN R156 rollback obligations.

---

## 3. Mandatory Requirements (8 Types, 17 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-FUN-001` | `ECU-SY-BOOT` shall verify the BootROM → HSE/HSM → IVT → slot-header → image signature chain with hardware-accelerated SHA-256 and public-key verification and a monotonic anti-rollback counter before releasing the main application core. | `HWE` / `SYS.2` / NXP AN13456; AURIX HSM | ASIL-B / SEC · P1 | `ATP-BOOT-001`, signed/unsigned/tampered/downgraded image matrix | `UC-BOOT-001` |
| `REQ-BOOT-FUN-002` | The bootloader shall manage dual independently verifiable A/B slots with CRC-protected atomic commit records and a boot-confirmation counter, marking a newly activated slot provisional until `ECU-SY-UCM` Finish is authorised. | `SWE.1` / AUTOSAR `[SWS_UCM_00110]` | ASIL-B / SEC · P1 | `ATP-BOOT-002`, A/B activation and confirmation state bench | `UC-BOOT-002` |
| `REQ-BOOT-FUN-003` | On confirmation failure, signature failure or counter regression, the bootloader shall restore the signed known-good slot automatically within one power cycle *(illustrative: <= 120 s including boot)* and latch timestamped evidence in `ECU-SY-DEM` and `ECU-SY-EDR`. | `SYS.1` / UN R156 OTA rollback | ASIL-B(D) / SEC · P1 | `ATP-BOOT-003`, power-cycle rollback HIL | `UC-BOOT-003` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-PERF-001` | Boot trust chain from reset to application core release shall complete within *(illustrative: <= 500 ms)*; signature verification shall be performed by HSM hardware rather than software-only emulation *(sourced silicon capability)*. | `HWE` / `REQ-SY-PERF-001` | ASIL-B / SEC · P1 | `ITP-BOOT-001`, reset-to-release timing trace on target silicon | `UC-BOOT-001` |
| `REQ-BOOT-PERF-002` | Rollback to the known-good slot shall complete within one power cycle *(illustrative: <= 120 s)* and host supply hold-up *(assumption: >= 30 s from low-SoC detection)* shall be sufficient to finish recovery per UN R156 sufficient-power requirement. | `SYS.2` / `REQ-SY-PERF-002` | ASIL-B(D) · P1 | `ATP-BOOT-003`, low-SoC and power-cycle rollback bench | `UC-BOOT-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-SAFE-001` | `ECU-SY-BOOT` shall have no direct actuator output path and shall never inhibit `ECU-SY-SAFE` hard-wired safe-state gating during boot, programming or rollback; safety heartbeats and safe gate remain authoritative before boot confirmation. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | ASIL-B(D) · P1 | `STP-BOOT-003`, DFA and FFI bench with safety-fault injection | `UC-BOOT-002`, `UC-BOOT-003` |
| `REQ-BOOT-SAFE-002` | A boot, confirmation or commit-record failure shall select the signed known-good slot with CRC-valid last-known-good state and latch evidence in `ECU-SY-EDR` and `ECU-SY-DEM`; no power cut during NVM commit shall leave an unverified executable slot. | `SYS.2` / `REQ-SY-SAFE-003`, `REQ-SY-ENV-004` | ASIL-B(D) · P1 | `ATP-BOOT-003`, `ITP-BOOT-005`, power-cut-at-write rig | `UC-BOOT-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-SEC-001` | Verification keys, IVT and monotonic counters shall be HSM-protected and non-exportable; debugger, JTAG and unsigned-boot paths shall be disabled in production (UN R155 Annex 5 threat 28.2), and revoked signing identities from `ECU-SY-PKI` shall block activation. | `SYS.2` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-BOOT-001`, debugger and revoked-key negative suite | `UC-BOOT-001`, `UC-BOOT-005` |
| `REQ-BOOT-SEC-002` | Downgrade to an older counter or an RXSWIN-incompatible image shall be blocked; UN R156 01 `7.1.1.3`/`7.1.4` per-approval RXSWIN assignment shall be a precondition of confirming type-approval-relevant software on registered 01-series vehicles. | `SYS.2` / UN R156 01 `7.1.1.3`/`7.1.4` | SEC · P1 | `ATP-BOOT-004`, downgrade and RXSWIN precondition audit | `UC-BOOT-002`, `UC-BOOT-003` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-DIAG-001` | Programming and boot-confirmation services shall require `0x10 0x02` plus `0x29` Authentication (APCE/ACR; hardened `0x27` fallback), with `0x22` active-slot DID, `0x31` verification/confirmation routine and `0x34/0x36/0x37` download over DoIP ISO 13400-2:2025 or UDSonCAN. | `SWE.1` / `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` | ASIL-B / SEC · P1 | `ATP-BOOT-005`, UDS/DoIP conformance suite | `UC-BOOT-004`, `UC-BOOT-005` |
| `REQ-BOOT-DIAG-002` | Unauthenticated slot-write, routine or reset requests shall return NRC `0x33`/`0x34`; illustrative DTC `SY_BOOT_ROLLBACK`, `SY_BOOT_SIG_FAIL`, `SY_BOOT_COUNTER_REG` and receiver `U0140-87` (FTB `0x87`) shall be readable via `0x19` with freeze-frame context. | `SWE.1` / `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-BOOT-005`, negative-response and DTC read | `UC-BOOT-003`, `UC-BOOT-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-CFG-001` | Per-host IVT layout, A/B partition bounds, confirmation window, rollback timeout and hold-up threshold shall be CRC-protected variant calibration with last-known-good fallback; A/B slots and rollback are mandatory in every variant. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-003` | ASIL-B / SEC · P1 | `ATP-BOOT-006`, variant matrix and NVM CRC corruption test | `UC-BOOT-002`, `UC-BOOT-003` |
| `REQ-BOOT-CFG-002` | Timing, window and capacity values in this dossier are *(illustrative)* or *(assumption)* except sourced silicon chain structure; OEM HARA, SUMS certification and partition sizes remain open. | `DOM` / `REQ-SY-CFG-004` | QM / SEC · P2 | `ATP-BOOT-006`, provenance audit | `UC-BOOT-001` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-IF-001` | Bootloader shall consume AP UCM `Activate`, `Finish` and `Rollback` intents and invoke State Management `PrepareRollback` with `PrepareUpdate`/`VerifyUpdate`/`ResetMachine` semantics per `[SWS_UCM_00110]` and `[SWS_SM_00643]`..`[SWS_SM_00645]`. | `SWE.2` / `REQ-SY-IF-002` | ASIL-B / SEC · P1 | `ITP-BOOT-003`, UCM/SM integration bench | `UC-BOOT-002`, `UC-BOOT-003` |
| `REQ-BOOT-IF-002` | HSM verdicts, `ECU-SY-PKI` identity/revocation, safety heartbeats from `ECU-SY-SAFE` (CAN FD E2E CRC/counter/DataID, SecOC MAC/freshness where configured) and StbM time shall be consumed before boot confirmation; health evidence shall be published to `ECU-SY-DEM`, `ECU-SY-EDR` and `ECU-SY-OTA`. | `SYS.2` / `REQ-SY-IF-001` | ASIL-B(D) / SEC · P1 | `ITP-BOOT-002`, `ITP-BOOT-004`, bus and identity fault injection | `UC-BOOT-002`, `UC-BOOT-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-BOOT-ENV-001` | Host bootloader and HSM shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump, transient and temperature requirements; boot and rollback shall remain deterministic within *(illustrative: -40 to +85 degC)*. | `HWE` / `REQ-SY-ENV-001` | ASIL-B · P1 | `ATP-BOOT-007`, EMC and thermal-chamber reset/rollback run | `UC-BOOT-001`, `UC-BOOT-003` |
| `REQ-BOOT-ENV-002` | Commit records, monotonic counters and RXSWIN confirmation flags shall survive power loss through atomic dual-inverted CRC NVM updates; `ECU-SY-SAFE` stays on an independent supply domain; host hold-up supports rollback per `REQ-BOOT-PERF-002`. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | ASIL-D / SEC · P1 | `ITP-BOOT-005`, power-cut-at-write integration rig | `UC-BOOT-003` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

### 4.1 Level Chain and Status Gates

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-BOOT-DOM-001` | `ATP-BOOT-006` | Regulatory scope: UN R156 + 01 series `7.1.1.3`/`7.1.4` (RXSWIN, downgrade protection, rollback/safe state, sufficient power), UN R155 [2025/5], ISO 24089:2023, ISO/SAE 21434:2021, ISO 26262 across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | ASIL-B(D) / SEC | `REQ-SY-DOM-001`, `REQ-BOOT-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS-BOOT-001` | `STP-BOOT-001` | Vehicle-level goal: only authentic, compatible and RXSWIN-compliant software executes; failed or interrupted updates recover the known-good slot and preserve safe stop. | ASIL-B(D) / SEC | `SYS-SY-001`, `UC-BOOT-001`..`005` | **Status**: Approved |
| `HAZ` | `HAZ-BOOT-001` | `STP-BOOT-002` | Joint HARA/TARA: execution of tampered/downgraded image, loss of boot confirmation, power loss during commit, unsafe driving during rollback, debug/key extraction; ASIL allocation and TARA treatment. | ASIL-D / SEC | `HAZ-SY-001`, `REQ-BOOT-SAFE-001` | **Status**: Approved |
| `SYS.2` | `SYS-BOOT-002` | `STP-BOOT-003` | Allocation to per-host HSE/HSM BootROM, A/B flash banks, independent safety-island supervisor, `ECU-SY-PKI` identity, `ECU-SY-UCM`/SM orchestration and `ECU-SY-DEM`/`EDR` evidence; FTTI and FFI criteria. | ASIL-B(D) / SEC | `SYS-SY-002`, `REQ-BOOT-SAFE-002` | **Status**: Approved |
| `HWE` | `ARCH-BOOT-HWE-001` | `ITP-BOOT-001` | HSE_M7 BootROM, IVT `BOOT_SEQ`, HSM AES-CMAC/SHA-256/P-256 accelerator, protected DFlash, XRDC isolation, dual A/B banks with unlocked margin, power-fail atomic commit support. | ASIL-B(D) / SEC | `ARCH-SY-HWE-001`, `REQ-BOOT-PERF-001` | **Status**: Approved |
| `SWE.1` | `REQ-BOOT-SWE-001` | `ITP-BOOT-002` | Software and SSR: hardware-rooted verification chain, monotonic counter, A/B commit record, boot-confirmation window, RXSWIN precondition, rollback and evidence reporting. | ASIL-B(D) / SEC | `REQ-SY-SWE-001`, `REQ-BOOT-FUN-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-BOOT-SWC-001` | `ITP-BOOT-003` | Four SWCs split across HSM firmware interface, CP/AP bootloader partition and diagnostic adaptor, with `ara::com` UCM/SM ports and separation from safety-plane SWCs. **Implements**: `SYS-BOOT-002`, `REQ-BOOT-SWE-001` | ASIL-B(D) / SEC | `ARCH-SY-SWC-001`, `REQ-BOOT-IF-001`..`002` | **Status**: Approved |
| `SWE.3` | `MOD-BOOT-001` | `UTP-BOOT-001` | Module contracts: IVT parser, signature/counter gate, dual-inverted commit record, confirmation FSM, `PrepareRollback`/`ResetMachine` adapter, measured-boot digest and DTC mapper. | ASIL-B(D) / SEC | `MOD-SY-001`, `MOD-SY-002` | **Status**: Approved |
| `SWE.4` | `MOD-BOOT-002` | `UTP-BOOT-002` | Code-level constructs: static buffers, bounded image-header parsing, constant-time MAC/signature compare, explicit initialisation, MISRA C:2025 / CERT C guards, single-exit fail-safe defaults, MC/DC evidence *(assumption: 100 percent MC/DC on ASIL-B(D) boot and rollback gates)*. | ASIL-B(D) / SEC | `MOD-SY-002`, `REQ-BOOT-ENV-002` | **Status**: Approved |

### 4.2 Paired Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-BOOT-001` | Acceptance | `REQ-BOOT-FUN-001`, `REQ-BOOT-SEC-001` | Hardware-rooted signature and anti-downgrade | Valid signed slot released; tampered, unsigned, counter-regressed and revoked-key slots blocked; JTAG/debug closed | Target silicon + signed/downgraded image set | **Status**: Approved |
| `ATP-BOOT-002` | Acceptance | `REQ-BOOT-FUN-002`, `REQ-BOOT-IF-001` | A/B activation and confirmation | Provisional commit becomes permanent only after UCM Finish and confirmation gates; dependency and RXSWIN checks enforced | AP UCM/SM co-sim bench | **Status**: Approved |
| `ATP-BOOT-003` | Acceptance | `REQ-BOOT-FUN-003`, `REQ-BOOT-PERF-002`, `REQ-BOOT-SAFE-002` | Automatic rollback and safe stop | Known-good slot active within one power cycle *(illustrative: <= 120 s)*; Dem/EDR evidence latched; `ECU-SY-SAFE` gate preserved | Power-cycle rollback HIL + safety injector | **Status**: Approved |
| `ATP-BOOT-004` | Acceptance | `REQ-BOOT-SEC-002` | RXSWIN 01-series boot precondition | Downgrade and missing-per-approval-RXSWIN activations blocked; auditable register consistent | RXSWIN register audit rig | **Status**: Approved |
| `ATP-BOOT-005` | Acceptance | `REQ-BOOT-DIAG-001`..`002` | UDS/DoIP programming and DTCs | `0x29`/`0x27` gating, `0x31` routine, `0x34/0x36/0x37` download; unauthorised access NRC `0x33`/`0x34`; `SY_BOOT_ROLLBACK`, `SY_BOOT_SIG_FAIL`, `SY_BOOT_COUNTER_REG`, `U0140-87` readable | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-BOOT-006` | Acceptance | `REQ-BOOT-DOM-001`, `REQ-BOOT-CFG-001`..`002` | Variant calibration and fallback | Correct IVT/A-B layout per host/variant; CRC-corrupt calibration falls back to last-known-good | Variant matrix + NVM corruption test | **Status**: Approved |
| `ATP-BOOT-007` | Acceptance | `REQ-BOOT-ENV-001` | EMC and thermal boot immunity | Deterministic boot and rollback within qualified envelope | UN R10 + thermal chamber | **Status**: Approved |
| `STP-BOOT-001` | System | `SYS-BOOT-001` | Vehicle-level boot and recovery goal | Only authentic compatible software active; known-good recovery without workshop | Full vehicle HIL | **Status**: Approved |
| `STP-BOOT-002` | System | `HAZ-BOOT-001` | HARA/TARA coverage consistency | Every ASIL-D or TARA-high hazard has TSR and control allocation | Traceability and DFA review | **Status**: Approved |
| `STP-BOOT-003` | System | `SYS-BOOT-002`, `REQ-BOOT-SAFE-001` | Allocation and FFI closure | Boot/rollback faults cannot inhibit `ECU-SY-SAFE`; shared supply/clock/bus/key DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-BOOT-001` | Integration | `ARCH-BOOT-HWE-001` | BootROM/HSE/HSM hardware boundary | `BOOT_SEQ`, XRDC isolation, HSM crypto acceleration, atomic A/B commit under power cut | Board-level fault injection | **Status**: Approved |
| `ITP-BOOT-002` | Integration | `REQ-BOOT-IF-002`, `REQ-BOOT-SWE-001` | PKI, HSM, E2E and SecOC interaction | Revoked identity and MAC/freshness failure block confirmation without corrupting evidence | Identity + bus fault injector | **Status**: Approved |
| `ITP-BOOT-003` | Integration | `ARCH-BOOT-SWC-001`, `REQ-BOOT-IF-001` | UCM/SM rollback interaction | `PrepareRollback`, `PrepareUpdate`, `VerifyUpdate` and `ResetMachine` semantics match R24-11 | AP integration bench | **Status**: Approved |
| `ITP-BOOT-004` | Integration | `REQ-BOOT-SAFE-001` | Safety heartbeat during boot and rollback | Missed heartbeat or E2E loss aborts confirmation and preserves safe gate | Network + supervisor co-sim | **Status**: Approved |
| `ITP-BOOT-005` | Integration | `REQ-BOOT-ENV-002`, `REQ-BOOT-SAFE-002` | Atomic commit NVM | Commit record, counter and RXSWIN flag remain CRC-valid after write interruption | Power-cut integration rig | **Status**: Approved |
| `UTP-BOOT-001` | Unit | `MOD-BOOT-001` | Module contracts and defensive guards | IVT/counter gate, dual-inverted commit, confirmation FSM and DTC mapper match module spec | C unit harness | **Status**: Approved |
| `UTP-BOOT-002` | Unit | `MOD-BOOT-002` | MISRA/CERT and boundary tests | Static buffers, bounded parsing, constant-time compare, static analysis clean, branch/MC/DC target met | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate; no draft artifact may be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is Approved, the derived ID appears in the bidirectional traceability matrix below, and its paired test artifact has a pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Every `REQ-BOOT-*` maps to at least one `ATP-BOOT-*`; every `SYS-BOOT-*` to `STP-BOOT-*`; every `ARCH-BOOT-*` to `ITP-BOOT-*`; every `MOD-BOOT-*` to `UTP-BOOT-*`.
4. Joint functional-safety and CSMS/TARA sign-off is required for `HAZ-BOOT-001`, `STP-BOOT-003` and `ATP-BOOT-003` because rollback shares host power, NVM and clock with the safety-island boundary.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-BOOT-001` | `REQ-BOOT-FUN-001`, `REQ-BOOT-PERF-001`, `REQ-BOOT-SEC-001`, `REQ-BOOT-ENV-001` | `ATP-BOOT-001`, `ATP-BOOT-007` | `SYS-BOOT-001`, `SYS-BOOT-002`, `HAZ-BOOT-001` | `STP-BOOT-001`, `STP-BOOT-002`, `STP-BOOT-003` | `ARCH-BOOT-HWE-001`, `ARCH-BOOT-SWC-001` | `ITP-BOOT-001`, `ITP-BOOT-002` | `MOD-BOOT-001`, `MOD-BOOT-002` | `UTP-BOOT-001`, `UTP-BOOT-002` |
| `UC-BOOT-002` | `REQ-BOOT-FUN-002`, `REQ-BOOT-SEC-002`, `REQ-BOOT-IF-001`..`002`, `REQ-BOOT-CFG-001` | `ATP-BOOT-002`, `ATP-BOOT-004`, `ATP-BOOT-006` | `SYS-BOOT-001`, `SYS-BOOT-002`, `HAZ-BOOT-001` | `STP-BOOT-001`, `STP-BOOT-002`, `STP-BOOT-003` | `ARCH-BOOT-HWE-001`, `ARCH-BOOT-SWC-001` | `ITP-BOOT-003`, `ITP-BOOT-004` | `MOD-BOOT-001` | `UTP-BOOT-001` |
| `UC-BOOT-003` | `REQ-BOOT-FUN-003`, `REQ-BOOT-PERF-002`, `REQ-BOOT-SAFE-001`..`002`, `REQ-BOOT-ENV-002` | `ATP-BOOT-003` | `SYS-BOOT-001`, `SYS-BOOT-002`, `HAZ-BOOT-001` | `STP-BOOT-001`, `STP-BOOT-002`, `STP-BOOT-003` | `ARCH-BOOT-HWE-001`, `ARCH-BOOT-SWC-001` | `ITP-BOOT-005` | `MOD-BOOT-001`, `MOD-BOOT-002` | `UTP-BOOT-001`, `UTP-BOOT-002` |
| `UC-BOOT-004`, `UC-BOOT-005` | `REQ-BOOT-DIAG-001`..`002`, `REQ-BOOT-CFG-002` | `ATP-BOOT-005`, `ATP-BOOT-006` | `SYS-BOOT-002`, `HAZ-BOOT-001` | `STP-BOOT-003` | `ARCH-BOOT-SWC-001` | `ITP-BOOT-002`, `ITP-BOOT-003` | `MOD-BOOT-001` | `UTP-BOOT-001` |

### 4.5 V-Model Development and Verification Arms

```mermaid
flowchart LR
  DOM["DOM REQ-BOOT-DOM-001"] --> SYS1["SYS.1 SYS-BOOT-001"]
  SYS1 --> HAZ["HAZ HAZ-BOOT-001"]
  HAZ --> SYS2["SYS.2 SYS-BOOT-002"]
  SYS2 --> HWE["HWE ARCH-BOOT-HWE-001"]
  SYS2 --> SWE1["SWE.1 REQ-BOOT-SWE-001"]
  SWE1 --> SWE2["SWE.2 ARCH-BOOT-SWC-001"]
  SWE2 --> SWE3["SWE.3 MOD-BOOT-001"]
  SWE3 --> SWE4["SWE.4 MOD-BOOT-002"]
  DOM -. "paired" .-> A1["ATP-BOOT-006"]
  SYS1 -. "paired" .-> S1["STP-BOOT-001"]
  HAZ -. "paired" .-> S2["STP-BOOT-002"]
  SYS2 -. "paired" .-> S3["STP-BOOT-003"]
  HWE -. "paired" .-> I1["ITP-BOOT-001"]
  SWE1 -. "paired" .-> I2["ITP-BOOT-002"]
  SWE2 -. "paired" .-> I3["ITP-BOOT-003"]
  SWE3 -. "paired" .-> U1["UTP-BOOT-001"]
  SWE4 -. "paired" .-> U2["UTP-BOOT-002"]
```

Diagram 3 shows bidirectional pairing for `REQ-BOOT-DOM-001` through `MOD-BOOT-002`.

---

## 5. SWC Partitioning and Operating-State Machine (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Partition / runnable / trigger | Interface contract | ASIL / SEC |
|---|---|---|---|---|
| `SWC-BOOT-VER` | Refines `SWC-SY-BOOTVER` verification | HSM firmware interface + CP/AP bootloader partition; `BootChainVerify_Run` on reset and slot switch | Consumes BootROM/HSE verdict, IVT, slot header, HSM signature/counter; outputs `SlotReleaseVerdict` | ASIL-B / SEC |
| `SWC-BOOT-SLOT` | A/B commit and confirmation counter | CP/AP bootloader partition; `Confirmation_Run` on first boot, `Commit_Run` on UCM Finish | Consumes `SlotReleaseVerdict`, UCM/SM intents, safety heartbeat status; outputs atomic commit record and `BootConfirmStatus` | ASIL-B(D) / SEC |
| `SWC-BOOT-ROLL` | Rollback orchestrator and evidence latch | CP/AP bootloader partition; `PrepareRollback_Run` on confirmation failure, `ResetMachine_Run` where required | Consumes `BootConfirmStatus`, `ECU-SY-SAFE` heartbeat; outputs known-good slot selection, Dem/EDR evidence and `UCM_ROLLBACK_FAILED` where applicable | ASIL-B(D) / SEC |
| `SWC-BOOT-ATTEST` | Measured boot, diagnostic and attestation adaptor | CP/AP SEC partition; `DigestExtend_Run` on verification, `DiagBootInfo_Run` on UDS `0x22`/`0x31` | Consumes HSM digest and RXSWIN identity; outputs attestation record, read-only DID data and DTC mapping | SEC / ASIL-B |

**Operating modes of `ECU-SY-BOOT`:**

```mermaid
stateDiagram-v2
  [*] --> ROM_VERIFY
  ROM_VERIFY --> SLOT_VERIFY: BOOT_SEQ secure boot selected
  ROM_VERIFY --> SAFE_BOOT_HALT: BootROM fail closed on debug or unsigned path
  SLOT_VERIFY --> PROVISIONAL_BOOT: Signature counter and RXSWIN checks pass
  SLOT_VERIFY --> ROLLBACK: Signature counter or RXSWIN fail
  PROVISIONAL_BOOT --> CONFIRMED_BOOT: Heartbeats attestation and UCM Finish pass
  PROVISIONAL_BOOT --> ROLLBACK: Confirmation window timeout or safety fault
  CONFIRMED_BOOT --> ROM_VERIFY: Next controlled reset
  ROLLBACK --> ROM_VERIFY: Known-good slot verified and evidence latched
  ROLLBACK --> SAFE_BOOT_HALT: Known-good slot unavailable or rollback failed
```

Diagram 4 realises `UC-BOOT-001`..`005` with explicit fail-closed and rollback branches.

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-BOOT-VER` — BootROM, HSM and IVT Verification Chain

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  ROM["BootROM executes on HSE_M7"] --> IVT["BOOT_SEQ in IVT selects secure boot"]
  IVT --> HSE["HSE HSM firmware root of trust"]
  HSE --> HDR["Slot header and image digest verification"]
  PKI["ECU-SY-PKI signing key status"] --> HDR
  CNT["Monotonic anti-rollback counter"] --> SIG{"Signature hash counter and key valid"}
  HDR --> SIG
  SIG --> REL["Release main application core"]
  SIG -- "Fail" --> RB["Request SWC-BOOT-ROLL known-good slot"]
  REL --> EXT["Extend measured-boot digest via SWC-BOOT-ATTEST"]
```

Diagram 5 cites `REQ-BOOT-FUN-001`, `REQ-BOOT-SEC-001` and sourced NXP/AURIX boot structures.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  BOOT["IVT and active B slot presented"] --> SEQ{"BOOT_SEQ secure boot enabled"}
  SEQ -- "No" --> SAFE["Fail closed halt main core and latch SY_BOOT_SIG_FAIL"]
  SEQ -- "Yes" --> SIG{"HSM signature hash and PKI revocation pass"}
  SIG -- "No" --> SAFE
  SIG -- "Yes" --> CNT{"Monotonic counter >= stored floor"}
  CNT -- "No" --> SAFE
  CNT -- "Yes" --> RX{"RXSWIN per-approval assignment present where required"}
  RX -- "No" --> SAFE
  RX -- "Yes" --> REL["Release main core in provisional confirmation state"]
```

Diagram 6 realises `UC-BOOT-001` with a fail-closed halt on every negative branch.

**MISRA C:2025 / CERT C-oriented monotonic counter and commit guard (`MOD-BOOT-001` / `MOD-BOOT-002`):**

```c
#include <stdint.h>
#include <stdbool.h>

#define BOOT_SLOT_COUNT     2U
#define BOOT_MAGIC_VALID    0x5A5AA5A5UL

typedef struct {
    uint32_t magic;
    uint32_t anti_rollback_cnt;
    uint32_t image_crc32;
    uint8_t  rxswin_digest[32];
} BootSlotHeader;

static BootSlotHeader boot_hdr[BOOT_SLOT_COUNT];
static uint32_t boot_cnt_floor = 0U;

bool Boot_VerifySlot(uint32_t slot, uint32_t hsm_sig_ok, uint32_t rxswin_ok)
{
    bool verdict = false;
    if ((slot < BOOT_SLOT_COUNT) && (hsm_sig_ok == 1U) && (rxswin_ok == 1U)) {
        const BootSlotHeader *h = &boot_hdr[slot]; /* static, read-only access */
        if ((h->magic == BOOT_MAGIC_VALID) &&
            (h->anti_rollback_cnt >= boot_cnt_floor)) {
            boot_cnt_floor = h->anti_rollback_cnt; /* monotonic, never decreased */
            verdict = true;
        }
    }
    /* fail-safe default false: any invalid input halts in known-good or safe boot */
    return verdict;
}
```

`UTP-BOOT-002` checks bounded inputs, absence of dynamic allocation, explicit initialisation, integer-width safety, constant-time signature comparison in the HSM adapter and single-exit fail-closed behaviour.

### 6.2 `SWC-BOOT-SLOT` and `SWC-BOOT-ROLL` — Confirmation and Rollback Sequence

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM"
  participant SLOT as "SWC-BOOT-SLOT"
  participant SAFE as "ECU-SY-SAFE"
  participant ROLL as "SWC-BOOT-ROLL"
  participant DEM as "ECU-SY-DEM"
  participant EDR as "ECU-SY-EDR"
  UCM->>SLOT: Activate new B slot and controlled Machine reset
  SLOT->>SLOT: Write CRC-checked provisional commit record
  SLOT->>SAFE: Await safety heartbeat and E2E status
  alt Confirmation within window and PKI RXSWIN valid
    SAFE-->>SLOT: Heartbeat healthy
    SLOT->>UCM: BootConfirmStatus confirmed
    UCM->>SLOT: Finish and promote B to active A
  else Confirmation timeout or heartbeat loss
    SAFE-->>ROLL: Heartbeat loss or safe-state fault
    ROLL->>UCM: PrepareRollback per SWS_UCM_00110
    ROLL->>ROLL: Verify known-good slot signature and counter
    ROLL->>DEM: Latch SY_BOOT_ROLLBACK with freeze frame
    ROLL->>EDR: Append write-once rollback evidence
    ROLL->>UCM: Optional ResetMachine into known-good slot
  end
```

Diagram 7 cites `REQ-BOOT-FUN-002`..`003`, `REQ-BOOT-SAFE-002`, `REQ-BOOT-IF-001` and `[SWS_SM_00643]`.

### 6.3 `SWC-BOOT-ATTEST` — Measured Boot and Diagnostic Evidence

```mermaid
sequenceDiagram
  participant TST as "Authorised tester over DoIP"
  participant DCM as "ECU-SY-DCM"
  participant ATT as "SWC-BOOT-ATTEST"
  participant HSM as "ECU-SY-HSM"
  participant VHM as "ECU-SY-VHM"
  TST->>DCM: 0x10 0x03 then 0x29 APCE Authentication
  DCM->>ATT: 0x22 active-slot DID and 0x31 verification routine
  ATT->>HSM: Request signed measured-boot digest and counter
  HSM-->>ATT: Digest and monotonic counter verdict
  alt Authentication and HSM verdict pass
    ATT-->>DCM: Positive response with slot index digest and rollback status
    DCM-->>TST: Positive response
  else Unauthenticated or digest mismatch
    ATT-->>DCM: NRC 0x33 or 0x34 and Dem evidence request
  end
  ATT->>VHM: Publish boot chain status and rollback count
```

Diagram 8 cites `REQ-BOOT-DIAG-001`..`002`, `REQ-BOOT-IF-002` and ISO 14229-1:2026 `0x29`/`0x27` separation.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-BOOT` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator output; safety-island hard-wired safe gate authoritative during boot and rollback; shared power/clock/bus/key DFA per ISO 26262-9 Clause 7 | `REQ-BOOT-SAFE-001`, `STP-BOOT-003`; OEM DFA pending |
| Functional safety | ASIL-B(D) / SEC *(assumption pending OEM HARA)*; FTTI *(illustrative: <= 10 ms heartbeat-loss detection by `ECU-SY-SAFE`)*; ISO 21448:2022 SOTIF not applicable to bootloader | `HAZ-BOOT-001`; OEM HARA pending |
| Cybersecurity / trust chain | HSE_M7 BootROM, IVT `BOOT_SEQ`, HSM AES-CMAC/SHA-256/P-256, monotonic counter, debug closure, PKI revocation, RXSWIN 01 `7.1.1.3`/`7.1.4`; UN R155 Annex 5 28.2 | `REQ-BOOT-SEC-001`..`002`; OEM HSM silicon selection pending |
| Diagnostics | `0x10 0x02`, `0x29` (preferred) / `0x27` (fallback), `0x22` slot DID, `0x31` routine, `0x34/0x36/0x37` download, NRC `0x33`/`0x34`; illustrative DTC `SY_BOOT_ROLLBACK`, `SY_BOOT_SIG_FAIL`, `SY_BOOT_COUNTER_REG`, receiver `U0140-87` (FTB `0x87`) | `REQ-BOOT-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | Sourced boot-chain structure and AUTOSAR R24-11 `[SWS_UCM_00110]`/`[SWS_SM_00643]` semantics; timing, confirmation window, hold-up and A/B sizes are *(illustrative)* or *(assumption)* with CRC fallback | `REQ-BOOT-CFG-001`..`002`; OEM freeze pending |

---

## Reality Cross-Check

- **Silicon boot chain verified:** Public NXP AN13456 and S32G3 documentation confirms BootROM execution on `HSE_M7` immediately after hardware reset and `BOOT_SEQ` in the IVT boot configuration word selecting HSE firmware secure boot, with 16 XRDC isolation domains and HSE root of trust; public Infineon AURIX HSM training confirms an isolated HSM CPU, TRNG, AES/public-key accelerators, protected DFlash and bus access firewall with AES-CMAC tamper detection before main core release, SHA-224/SHA-256 and curves up to 256 bits. TC4x CSRM explicitly lists secure boot, secure key storage, secure update, debugger protection, device attestation and flight recorder. The `ECU-SY-BOOT` chain is therefore grounded in production silicon rather than a software-only assumption.
- **AUTOSAR middleware reality:** AUTOSAR AP R24-11 UCM `[SWS_UCM_00110]` places `PrepareRollback` per Function Group and optional `ResetMachine` on the rollback path, and State Management `[SWS_SM_00643]`..`[SWS_SM_00645]` defines shutdown of affected Agent StateMachines and success/failure returns; production errors `UCM_ROLLBACK_FAILED`, `UCM_UPDATE_VERIFICATION_REJECTED`, `HISTORY_RECORD_FAILED` and `UCM_PREPAREROLLBACK_REJECTED` are defined. `ECU-SY-BOOT` interfaces to these mechanisms rather than duplicating campaign logic owned by `ECU-SY-UCM`/`ECU-SY-OTA`.
- **Regulatory reality:** UN R156 requires authenticity/integrity protection, downgrade protection, rollback or safe state after failed/interrupted OTA and sufficient power including recovery; the 01 series in force 2026-06-04 adds `7.1.1.3`/`7.1.4` dedicated RXSWIN per Regulation No. X approval. ISO 24089:2023 addresses organisational and project-level update engineering without prescribing technology, so boot confirmation windows and partition layouts are OEM-calibrated *(illustrative)*.
- **Open gaps:** OEM HARA/TARA, SUMS certification evidence, final HSM silicon per host, exact reset-to-release and rollback WCET budgets, A/B partition sizes, host hold-up, DTC allocation, RXSWIN register contents and attestation verifier schema remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

## References

1. NXP, *AN13456 — S32G3 Boot Process Application Note* — <https://www.nxp.com/docs/en/application-note/AN13456.pdf> — accessed 2026-12-26.
2. NXP, *S32G3 Processors Fact Sheet (HSE, stateful firewall, ASIL D)* — <https://www.nxp.com/docs/en/fact-sheet/S32G3VNPFS.pdf> — accessed 2026-12-26.
3. NXP, *S32G3 Product Brief (XRDC, eFuse, FCCU, watchdogs)* — <https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf> — accessed 2026-12-26.
4. Infineon, *AURIX Hardware Security Module training (AES CMAC, TRNG, bridge firewall)* — <https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf> — accessed 2026-12-26.
5. Infineon, *AURIX TC3xx Hardware Security Module quick training (SHA-224/SHA-256, public-key curves)* — <https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf> — accessed 2026-12-26.
6. Infineon, *AURIX TC4x Cyber Security Real-time Module training V1.0* — <https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62> — accessed 2026-12-26.
7. AUTOSAR, *Specification of Update and Configuration Management*, R24-11 AP (`[SWS_UCM_00110]`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
8. AUTOSAR, *Specification of State Management*, R24-11 AP (`[SWS_SM_00643]`..`[SWS_SM_00645]`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf> — accessed 2026-12-26.
9. AUTOSAR, *Explanation of Adaptive Platform Design*, R24-11 AP (UCM processing and activating phases) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
10. UNECE, *UN Regulation No. 156 — Software update and software update management system (original series)* — <https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf> — accessed 2026-12-26.
11. UNECE, *Proposal for a new 01 series of amendments to UN Regulation No. 156*, ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
12. ISO, *ISO 24089:2023 — Road vehicles, software update engineering* — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
13. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
14. ISO, *ISO 26262-9:2018 — Dependent failure analysis and freedom from interference* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.

