# SWC-DEM-FIM

**Parent ECU:** `ECU-SY-DEM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

### 6.4 `SWC-DEM-FIM` — Fault-Inhibition & Recovery Coordination

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Inhibition inputs"]
    DTC["Confirmed or healed DTC status"]
    SUSP["0x85 02 programming suspension"]
    CFG["Inhibition mask"]
  end
  subgraph MOD["SWC-DEM-FIM internals"]
    MASK["DTC to function mask evaluator"]
    SAFEDEF["Safe degraded default selector"]
    RESTORE["Restore verifier"]
  end
  subgraph OUT["Outputs"]
    FIMREQ["FiM inhibition requests"]
    REST["0x85 01 restore confirmation"]
    DEM["Dem self fault"]
  end
  DTC --> MASK
  SUSP --> MASK
  CFG --> MASK
  MASK --> SAFEDEF
  SAFEDEF --> FIMREQ
  MASK --> RESTORE
  RESTORE --> REST
  RESTORE --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["DTC status or 0x85 event"] --> SUS["Programming suspension active"]
  SUS -->|"Yes"| HOLD["Suspend non safety inhibition changes safety default retained"]
  SUS -->|"No"| CONF["DTC confirmed and mask maps to function"]
  CONF -->|"No"| REL["Release inhibition when healed"]
  CONF -->|"Yes"| SAFE["Apply safe degraded function default via FiM"]
  REL --> VER["Verify 0x85 01 restore if previously suspended"]
  SAFE --> VER
  VER -->|"Fail"| FALL["Keep safe degraded state and report SY_DEM_FIM_RESTORE"]
  VER -->|"Pass"| ACK["Acknowledge inhibition state to Dem and VHM"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant MAT as "SWC-DEM-MATURITY"
  participant FIM as "SWC-DEM-FIM"
  participant FIMMOD as "AUTOSAR FiM"
  participant APP as "Affected application SWC"
  participant DCM as "ECU-SY-DCM"
  MAT->>FIM: "Confirmed DTC status"
  FIM->>FIMMOD: "FiM_DemTriggerOnEventStatus and inhibit request"
  FIMMOD-->>APP: "Function inhibited safe degraded default"
  DCM->>FIM: "0x85 02 suspend during programming"
  FIM->>FIM: "Hold non safety inhibition changes"
  DCM->>FIM: "0x85 01 restore"
  FIM->>FIMMOD: "Restore verified inhibition state"
  FIMMOD-->>DCM: "Restore confirmation"
  MAT->>FIM: "Healed DTC status"
  FIM->>FIMMOD: "Release inhibition"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Normal" as NRM
  state "Inhibited degraded" as INH
  state "Suspended" as SUS
  state "Restore fault" as RSTF
  [*] --> NRM
  NRM --> INH: "Confirmed DTC with inhibition mask"
  INH --> NRM: "DTC healed and verification passes"
  NRM --> SUS: "0x85 02 programming suspension"
  INH --> SUS: "0x85 02 programming suspension"
  SUS --> INH: "0x85 01 restored with confirmed DTC still present"
  SUS --> NRM: "0x85 01 restored with no confirmed DTC"
  SUS --> RSTF: "Restore verification fails"
  RSTF --> INH: "Safe degraded state retained"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DtcStatus_IF`, `DtcSuspend_IF`, `InhibitMask_IF`. Outputs: `FiMRequest_IF`, `RestoreConfirm_IF`, `DemSelfFault_IF`. |
| Scheduling | Event-driven, WCET <= 100 us *(illustrative)*; no blocking of BSW event reception. |
| Calibration | DTC-to-function inhibition masks and safe degraded defaults *(pending OEM HARA and function safety concept)*. |
| Failure modes | Stale inhibition after heal, unintended release during programming, FiM notification loss, mask configuration CRC fault. |
| DTC / UDS | Symbolic `SY_DEM_FIM_RESTORE`, `SY_DEM_MASK_CRC` *(illustrative)*; UDS `0x85 01`/`0x85 02`, `0x19`. |
| SWE.3 / SWE.4 guards | Dual-inverted inhibit-enable flags, CRC-checked mask table, explicit safe default on unknown DTC. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| NvM torn write or CRC fault | Dual-copy CRC and sequence counter | Last known good DTC block restored; safety mirror unaffected | ASIL-B / one power cycle | `SY_DEM_NVM_FAULT` *(illustrative)*, `0x19` | `REQ-DEM-ENV-003` |
| Event storm or invalid event ID | Rate budget and table bounds | Drop low-priority events, preserve confirmed safety DTCs, emit SEv | ASIL-B · <= 20 ms | `SY_DEM_EVENT_STORM` *(illustrative)*, `0x19` | `REQ-DEM-PERF-003` |
| Unauthorised `0x14` clear or log tampering | `0x29`/`0x27` gate and integrity tag | NRC `0x33`/`0x34`; SEv to `ECU-SY-SOC`; record retained | SEC · P2 | `SY_DEM_TAMPER` *(illustrative)*, `0x19` | `REQ-DEM-SEC-002` |
| FiM inhibition release fault | Restore verification and mask CRC | Retain safe degraded default; report self fault | ASIL-B(D) · <= 20 ms | `SY_DEM_FIM_RESTORE` *(illustrative)*, `0x19` | `REQ-DEM-SAFE-002` |
| `0x85 02` suspension of safety event | Event classification bit | Safety-relevant reporting remains active; non-safety storage deferred and restored with `0x85 01` | ASIL-B · P2 | `SY_DEM_SUSP_CONFLICT` *(illustrative)*, `0x19` | `REQ-DEM-DIAG-003` |
| Capacity exhaustion | Priority eviction guard | Never evict confirmed safety DTC; report capacity fault | ASIL-B · P2 | `SY_DEM_CAPACITY` *(illustrative)*, `0x19` | `REQ-DEM-PERF-003` |

**Cross-ECU contract:** `ECU-SY-DEM` serves `ECU-SY-DCM` UDS `0x19`/`0x14`, notifies AUTOSAR FiM, feeds matured snapshots to `ECU-SY-VHM`, obtains integrity tags from `ECU-SY-HSM`, mirrors safety-relevant events read-only to `ECU-SY-SAFE`/`ECU-SY-EDR`, and emits SEvs to `ECU-SY-SEC`. `0x29` Authentication is preferred over `0x27` SecurityAccess under ISO 14229-1:2026; base DoIP is not authentication.

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| DTC capacity and NvM allocation *(illustrative)* | 200 slots / 8 kB | 500 slots / 32 kB | 350 slots / 16 kB | Pending OEM diagnostics authority |
| Freeze-frame and extended-data DID list | Pending DID map | Pending DID map | Pending DID map + fleet health | Open |
| Debounce and aging cycles | Pending per-event calibration | Pending per-event calibration | Pending per-event calibration | Open |
| HSM integrity-tag scope for security events | Security-relevant subset | All security and OTA events | All security and fleet-export events | Pending CSMS policy |
| FiM inhibition mask and safe defaults | Pending HARA | Pending HARA | Pending HARA | Open |
| DFC/DTC numeric allocation | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **AUTOSAR Dem/FiM reality:** AUTOSAR CP Dem R25-11 provides debouncing, event-to-DTC mapping, DTC priority, aging, post-build configuration, 64-bit `DiagnosticDataElements`, freeze-frame / extended data records and NvM persistence; DCM dispatches UDS services and queries Dem, while FiM inhibits functions on confirmed faults (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf`, accessed 2026-12-26). Direct `FiM_DemTriggerOnEventStatus` interaction is specified in the Dem SWS.
- **Standards boundary:** ISO 14229-1:2026 Edition 4 (published 2026-06-05) governs UDS `0x19` DTC status byte semantics, `0x14` clear and `0x85` ControlDTCSetting; `0x29` Authentication is retained alongside `0x27` SecurityAccess (`https://www.iso.org/standard/87962.html`, `https://simmasoftware.com/uds-security-access-authentication`, accessed 2026-12-26).
- **Regulatory threat mapping:** UN R155 [2025/5] Annex 5 threats 20.5 (unauthorised changes to system diagnostic data) and 21.1 (unauthorised deletion/manipulation of system event logs) make tamper-evident event storage and authenticated clear regulatory controls; ITU-T X.1380 (03/2023) gives cloud-EDR security guidelines (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, `https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en`, accessed 2026-12-26).
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-DEM` as `DERIVED` with `SHARED` placement — Dem is a distributed AUTOSAR BSW module, not a discrete physical ECU. AP uses DFC-equivalent diagnostic event concepts rather than CP DTC structures; the two are bridged through UDS at the tester boundary. No automotive standard mandates "tamper-proof write-once flash" specifically for Dem; CRC/HSM integrity tags are an implementation choice.
- **Unresolved gaps:** numeric DTC/DID/RID allocation, precise freeze-frame content, `0x85` suspension policy during programming, NvM endurance/capacity, HARA/DFA evidence for `ASIL-B(D)` decomposition, and `0x19` readout policy remain open. All numeric figures not directly attributed above are *(illustrative)* or *(assumption)*.

## References

1. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager (debounce, DTC priority, aging, 64-bit DiagnosticDataElements, freeze frame, NvM, FiM interaction) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R25-11 — Specification of Function Inhibition Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf> — accessed 2026-12-26.
3. AUTOSAR CP R25-11 — Specification of Diagnostic Communication Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
4. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer, Edition 4 (`0x14`, `0x19`, `0x27`, `0x29`, `0x85`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
5. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`) — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
6. UN Regulation No. 155 [2025/5] — consolidated CSMS and vehicle cybersecurity regulation, Annex 5 threats 20.5 and 21.1 — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
8. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis Clause 7 — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
9. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF) — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
10. ITU-T X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments — <https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
11. AUTOSAR CP R24-11 — Specification of Diagnostic over IP — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
12. UDS timing fundamentals (P2, P2*, S3 defaults) — <https://udssimulator.com/docs/learn/fundamentals> — accessed 2026-12-26.
