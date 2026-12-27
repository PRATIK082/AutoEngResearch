# ECU-SY-BOOT Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-boot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md).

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
