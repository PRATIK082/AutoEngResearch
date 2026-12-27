# SWC-UCM-RXSW

**Parent ECU:** `ECU-SY-UCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ucm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ucm.md).

### 6.3 `SWC-UCM-RXSW` — RXSWIN Per-Approval Gate State Machine

```mermaid
stateDiagram-v2
  [*] --> IDLE_RX
  IDLE_RX --> ASSESSING: Manifest affects type approval relevant software
  ASSESSING --> BOUND: Dedicated RXSWIN assigned to every assessed Regulation No. X approval
  ASSESSING --> BLOCKED: Missing RXSWIN per 7.1.4 or MAC manipulation detected
  BOUND --> COMMITTED: Activation confirmed and auditable register updated
  BOUND --> BLOCKED: Commit or register integrity check fail
  COMMITTED --> IDLE_RX: Next campaign manifest
  BLOCKED --> ASSESSING: Valid RXSWIN set provisioned by OEM SUMS
```

Diagram 8 realises `UC-UCM-005` and traces `REQ-UCM-SEC-002`, `REQ-UCM-DIAG-002` and UN R156 01 `7.1.1.3`/`7.1.4`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-UCM` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator output; no direct diagnostic service exposure; no auth enforcement assumed; safety heartbeat aborts activation; shared HPC supply/clock/bus/key DFA | `REQ-UCM-SAFE-001`, `STP-UCM-003`; OEM DFA pending |
| Functional safety | ASIL-B(D) / SEC *(assumption pending OEM HARA)*; ISO 26262-9:2018 Clause 7; ISO 21448:2022 SOTIF not applicable to update management | `HAZ-UCM-001`; OEM HARA pending |
| Cybersecurity / RXSWIN | Consumes HSM/PKI trust only; no authentication, access control, confidentiality or DoS protection of its own (sourced AUTOSAR boundary); UN R156 01 `7.1.1.3`/`7.1.4`/Annex 1 per-approval RXSWIN manipulation protection and OBD readability | `REQ-UCM-SEC-001`..`002`; OEM SUMS register contents pending |
| Diagnostics | Services routed via `ECU-SY-DCM`: `0x10 0x02`, `0x29` (preferred) / `0x27` (fallback), `0x22` slot/RXSWIN DID, `0x85 02/01`, `0x28`, `0x19`, NRC `0x33`/`0x34`, `0x78`; illustrative DTC `SY_UCM_SLOT_CRC`, `SY_UCM_DEP_FAIL`, receiver `U0140-87` (FTB `0x87`) | `REQ-UCM-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | AUTOSAR R24-11 method/requirement IDs and UN R156 01 paragraphs are sourced; timing, throughput, SoC floor, A/B margin, TLS enablement and RXSWIN DID exposure are *(illustrative)* or *(assumption)* with CRC fallback | `REQ-UCM-CFG-001`..`002`; OEM calibration freeze pending |

---

## Reality Cross-Check

- **AUTOSAR UCM/V-UCM split verified:** Public R24-11 and R26-11 specifications confirm V-UCM handles backend/diagnostic package reception, campaign orchestration and `kCancelling` rollback across UCMs, while host UCM handles `ProcessSwPackage`/`Activate`/`Finish`/`Rollback` in three phases (preparation, activation, cleaning up) with B-partition dependency checks. Exact requirement IDs `[SWS_VUCM_01212]`, `[SWS_VUCM_01214]`, `[SWS_VUCM_01215]`, `[SWS_VUCM_01216]`, `[SWS_UCM_00110]`, `[SWS_UCM_00132]` and `[SWS_UCM_00145]` were retrieved directly. Production error codes `UCM_ROLLBACK_FAILED`, `UCM_UPDATE_VERIFICATION_REJECTED`, `HISTORY_RECORD_FAILED` and `UCM_PREPAREROLLBACK_REJECTED` confirm that rollback and history failures are first-class integration concerns.
- **Security boundary reality:** AUTOSAR AP UCM explicitly does **not** initiate updates, manage backend download, expose diagnostic services, or enforce authentication, access control, confidentiality or DoS protection. `ECU-SY-UCM` therefore relies on `ECU-SY-OTA` (V-UCM), `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-SY-PKI` and `ECU-SY-SEC` for those controls; claiming them as UCM features would be a design error.
- **UN R156 01 series and ISO 24089 reality:** 01 series in force 2026-06-04 adds `7.1.1.3` (dedicated RXSWIN per Regulation No. X approval) and `7.1.4` (no update to registered 01-series vehicles unless every assessed approval has an RXSWIN), with Annex 1 manipulation protection and OBD readability. This makes `SWC-UCM-RXSW` a campaign precondition gate rather than a documentation afterthought. ISO 24089:2023 (+ Amd 1:2024) supplies organisational/project update-engineering process context and prescribes no specific technology.
- **Open gaps:** OEM SUMS certification evidence, HARA/TARA, exact partition sizes, campaign throughput, timing/WCET budgets, SoC floor, DTC allocation, RXSWIN register schema, DoIP TLS enablement and OBD DID exposure remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

- **Vehicle-level failure-point handoff (`VLP-014`, `VLP-015` (P0-4)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), whole-campaign cross-host A/B phase barrier and dedicated per-approval RXSWIN preconditions (`7.1.1.3`, `7.1.4`) must be evidenced before any type-approval-relevant activation *(residual vehicle-level proof item)*.
## References

1. AUTOSAR, *Specification of Update and Configuration Management*, R24-11 AP — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
2. AUTOSAR, *Specification of Vehicle Update and Configuration Management*, R24-11 AP (`[SWS_VUCM_01212]`, `[SWS_VUCM_01214]`, `[SWS_VUCM_01215]`, `[SWS_VUCM_01216]`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
3. AUTOSAR, *Specification of Vehicle Update and Configuration Management*, R26-11 AP — <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
4. AUTOSAR, *Explanation of Adaptive Platform Design*, R24-11 AP (Section 13.4 UCM processing and activating phases) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
5. AUTOSAR, *Specification of State Management*, R24-11 AP (`PrepareRollback`, `PrepareUpdate`, `VerifyUpdate`, `ResetMachine`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf> — accessed 2026-12-26.
6. UNECE, *Proposal for a new 01 series of amendments to UN Regulation No. 156*, ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
7. UNECE, *UN Regulation No. 156 — Software update and software update management system* — <https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf> — accessed 2026-12-26.
8. ISO, *ISO 24089:2023 — Road vehicles, software update engineering* — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
9. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
10. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
11. ISO, *ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP)* — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
12. ISO, *ISO 26262-9:2018 — Dependent failure analysis and freedom from interference* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
