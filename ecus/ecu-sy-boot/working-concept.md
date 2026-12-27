# ECU-SY-BOOT Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-boot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md).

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
