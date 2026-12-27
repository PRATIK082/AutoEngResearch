# SWC-EDR-TSYNC

**Parent ECU:** `ECU-SY-EDR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-edr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md).

### 6.3 `SWC-EDR-RETR` and `SWC-EDR-TSYNC` — Read-Only Retrieval and Health Supervision

```mermaid
sequenceDiagram
  participant TST as "Forensic tester over DoIP"
  participant DCM as "ECU-SY-DCM"
  participant RET as "SWC-EDR-RETR"
  participant TSY as "SWC-EDR-TSYNC"
  participant NVM as "Write-once NVM"
  TST->>DCM: 0x10 0x03 then 0x29 APCE Authentication
  DCM->>RET: Authenticated read request for EDR DID
  RET->>TSY: Query timebase sync status and storage health
  TSY-->>RET: Sync status and NVM CRC or MAC verdict
  alt Authenticated and record integrity valid
    RET->>NVM: Read locked event and chain-of-custody counter
    NVM-->>RET: Canonical event record plus MAC
    RET-->>DCM: 0x22 positive response with locked record
    DCM-->>TST: Positive response
  else Unauthenticated or integrity fail
    RET-->>DCM: NRC 0x33 or 0x34 or evidence-degradation response
    DCM-->>TST: Negative response
  end
  TST->>DCM: 0x2E or 0x2F write attempt on EDR DID
  DCM->>RET: Forward privileged write request
  RET-->>DCM: Deny with NRC 0x33 or 0x34 and emit security event
```

Diagram 8 cites `REQ-EDR-DIAG-001`, `REQ-EDR-DIAG-002`, `REQ-EDR-SEC-002` and `REQ-EDR-IF-002`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-EDR` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator output; capture/latch independent of `HPC-CENTRAL` and update plane; shared `SAFETY-ISLAND` domain with `ECU-SY-SAFE` documented in DFA per ISO 26262-9 Clause 7 | `REQ-EDR-SAFE-002`, `STP-EDR-003`; OEM DFA pending |
| Functional safety | ASIL-D *(assumption pending OEM HARA)*; ISO 26262-9:2018 decomposition never applied to safety goal; FTTI *(illustrative: <= 10 ms trigger detection)*; ISO 21448:2022 SOTIF not applicable to a pure recorder | `HAZ-EDR-001`, `ATP-EDR-002` |
| Cybersecurity / tamper evidence | HSM MAC, monotonic event counter, debug closure, read-only retrieval; UN R155 Annex 5 threats 21.1/20.5/28.2; ITU-T X.1380 cloud EDR guidance for any downstream forensic storage | `REQ-EDR-SEC-001`..`002`; OEM TARA pending |
| Diagnostics | `0x10`, `0x29` (preferred) / `0x27` (legacy fallback), `0x22` read-only DID, `0x19` DTC, NRC `0x33`/`0x34`; illustrative DTC `SY_EDR_STORAGE_FAULT`, `SY_EDR_LATCH_LOST`, receiver `U0140-87` (FTB `0x87`) | `REQ-EDR-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | 49 CFR 563.7/563.8 and GRSG 2021-32e values are sourced; trigger-to-freeze, hold-up, ambient, capacity and variant scope are *(illustrative)* or *(assumption)* with CRC fallback and last-known-good | `REQ-EDR-CFG-001`..`002`; OEM calibration freeze pending |

---

## Reality Cross-Check

- **Regulatory timing and format verified from primary text:** 49 CFR 563.5 defines *Event*, *EDR* and *Capture*; 563.7 Table I sets `0-250 ms` (or End of Event Time plus `30 ms`, whichever is shorter) at `100 Hz` for longitudinal delta-V, `0-300 ms` for maximum delta-V, and `-20 to 0 s` at `10 Hz` for pre-crash speed/throttle/service brake with a pre-2031 phase-in footnote retaining `-5.0 to 0 s` at `2 Hz`; 563.8 Table III sets `±3 ms` accuracy and `2.5 ms` resolution for time of maximum delta-V; 563.9(a) mandates locking deployment-event memory against overwrite. A 2026-05-18 Federal Register final rule documents the extension from `-5 s` at `2 Hz` to `-20 s` at `10 Hz` for seven pre-crash elements. These are binding US requirements, not merely illustrative targets.
- **UN GRSG / UN R160 alignment:** GRSG 2021-32e specifies `> 8 km/h` longitudinal/lateral velocity change within `<= 150 ms`, non-reversible restraint activation and VRU secondary safety system activation as trigger thresholds, and a non-volatile buffer for at least three events where the manufacturer chooses. UN R160 01 series (2023), Amend. 2 to R160r1 (lateral acceleration `500 Hz`, `-50 to +50 g`, `±10%`, `1 g`), the 2026 R160 Step 2 proposal and the 03-series proposal before GRSG's 132nd session (2026) show the international EDR framework is actively evolving; exact applicability to `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` remains an *(assumption)*.
- **Production reality and forensic limits:** Safety-island silicon (AURIX TC4x CSRM, S32G3) provides lockstep cores, private NVM and hardware security use cases including secure boot, secure key storage, device attestation and flight recorder, so write-once MAC-protected EDR capture is implementable on the derived host. UN R155 Annex 5 threat 21.1 and VehicleSec 2025 research on EDR tampering and forensic limitations confirm that tamper-evidence and chain-of-custody are essential and that no in-vehicle recorder alone guarantees admissibility; ITU-T X.1380 governs downstream cloud EDR storage.
- **Open gaps:** OEM HARA/TARA, CSMS evidence, market-by-market 49 CFR 563 / UN R160 / UN R169 applicability, exact FTTI/WCET and hold-up budgets, DTC allocation, EDR trigger threshold calibration, non-volatile capacity, SIEM/forensic schema and legal retrieval authorisation remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

## References

1. eCFR, *49 CFR § 563.5 — Definitions* — <https://www.ecfr.gov/current/title-49/section-563.5> — accessed 2026-12-26.
2. eCFR, *49 CFR § 563.7 — Data elements* — <https://www.ecfr.gov/current/title-49/section-563.7> — accessed 2026-12-26.
3. eCFR, *49 CFR § 563.8 — Data format* — <https://www.ecfr.gov/current/title-49/section-563.8> — accessed 2026-12-26.
4. eCFR, *49 CFR § 563.9 — Data capture* — <https://www.ecfr.gov/current/title-49/section-563.9> — accessed 2026-12-26.
5. US Federal Register, *Event Data Recorders (final rule amending pre-crash duration and sample frequency)*, 2026-05-18 — <https://www.federalregister.gov/documents/2026/05/18/2026-09849/event-data-recorders> — accessed 2026-12-26.
6. UNECE WP.29/GRSG, *ECE/TRANS/WP.29/GRSG/2021-32e — EDR data elements and trigger thresholds* — <https://unece.org/sites/default/files/2021-11/ECE-TRANS-WP.29-GRSG-2021-32e.pdf> — accessed 2026-12-26.
7. UNECE, *UN Regulation No. 160 Revision 1 — Event Data Recorder (EDR), 01 series* — <https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01> — accessed 2026-12-26.
8. UNECE, *E/ECE/TRANS/505/Rev.3/Add.159/Rev.1/Amend.2 — UN R160r1 Annex 4 Table 1 amendment* — <https://unece.org/sites/default/files/2025-01/R160r1am2e.pdf> — accessed 2026-12-26.
9. UNECE GRSG, *R160 EDR Step 2 (GRSG-131-06e)*, 2026-04 — <https://unece.org/sites/default/files/2026-04/GRSG-131-06e.pdf> — accessed 2026-12-26.
10. UNECE GRSG 132nd session, *ECE/TRANS/WP.29/GRSG/2026/38 — Proposal for 03 series of amendments to UN R160* — <https://unece.org/sites/default/files/2026-08/ECE-TRANS-WP.29-GRSG-2026-38e.pdf> — accessed 2026-12-26.
11. ISO, *ISO 26262-9:2018 — ASIL decomposition and dependent failure analysis* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
12. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
13. EUR-Lex, *UN Regulation No. 155 [2025/5] (consolidated, in force 2025-01-10)* — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
14. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
15. ITU-T, *X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments* — <https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
16. USENIX VehicleSec 2025, *research on EDR tampering and forensic limitations* — <https://usenix.org/system/files/vehiclesec25-setiadji.pdf> — accessed 2026-12-26.
17. Infineon, *AURIX TC4x Cyber Security Real-time Module training V1.0* — <https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62> — accessed 2026-12-26.
