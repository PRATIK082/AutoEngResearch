# SWC-BOOT-ATTEST

**Parent ECU:** `ECU-SY-BOOT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-boot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md).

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
