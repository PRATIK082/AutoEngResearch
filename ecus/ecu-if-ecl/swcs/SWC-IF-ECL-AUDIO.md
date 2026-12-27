# SWC-IF-ECL-AUDIO

**Parent ECU:** `ECU-IF-ECL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ecl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md).

### 5.3 `SWC-IF-ECL-AUDIO` — PSAP Voice, Fault Indication & Diagnostics

**Responsibility:** Manage bidirectional PSAP audio, crash-survivable microphone/speaker routing, 5 + 60 + 5 min duty reporting, visual fault indication via `ECU-IF-IC` / `ECU-IF-DISP`, and the UDS / RXSWIN diagnostic server on the status path. AUTOSAR **Adaptive (AP)** status proxy with **CP** audio safety driver *(assumption)*. Traces `FR-ECL-004`, `SAF-ECL-004`, `PERF-ECL-003`, `DIAG-ECL-001`..`004`.

#### 5.3.1 Block architecture (Diagram 10 — `flowchart`)

```mermaid
flowchart TD
  TRIG["ecall_trigger and backup_active"] --> DUTY["5 plus 60 plus 5 min duty scheduler"]
  MOD["In-band modem audio codec"] --> MIX["PSAP bidirectional audio router"]
  MIC["Crash-survivable mic"] --> MIX
  SPK["Crash-survivable speaker"] --> MIX
  DUTY --> MIX
  DUTY --> LAMP["Fault lamp and ISO 15008 text request"]
  LAMP --> IC["ECU-IF-IC and ECU-IF-DISP"]
  DUTY --> DM["UDS 0x29 gate and Dem DFC"]
  DIAG["OBD or DoIP tester"] --> DM
  DM --> RX["Per-approval RXSWIN DID"]
  DM --> UCM["A/B update and rollback status"]
```

#### 5.3.2 Decision flowchart — fault indication and diagnostic gate (Diagram 11 — `flowchart`)

Traces `PERF-ECL-003`, `DIAG-ECL-004`, `SEC-ECL-002`; note UDS `0x27` vs `0x29` separation [R7].

```mermaid
flowchart TD
  START["Fault or diagnostic request"] --> ACT["Emergency call active"]
  ACT -- "Yes" --> SUPP["Fail-safe: suppress non-essential diagnostics and keep voice"]
  ACT -- "No" --> SESS["Need write or DFC clear"]
  SESS -- "Yes" --> AUTH["0x29 Authentication passed"]
  AUTH -- "No" --> DENY["Fail-safe: NRC 0x33 and security event"]
  AUTH -- "Yes" --> EXEC["Execute 0x2E 0x31 or 0x14"]
  SESS -- "No" --> READ["Read-only 0x19 0x22 including RXSWIN"]
  READ --> LAMPCHK["Availability fault confirmed"]
  LAMPCHK -- "Yes" --> LAMP["Assert visual eCall fault tell-tale"]
  LAMPCHK -- "No" --> CLEAR["No fault indication"]
  EXEC --> LAMPCHK
  SUPP --> END["End"]
  DENY --> END
  LAMP --> END
  CLEAR --> END
```

#### 5.3.3 Interaction sequence — authenticated diagnostic and fault-lamp flow (Diagram 12 — `sequenceDiagram`)

Traces `UC-ECL-006`, `DIAG-ECL-001`, `DIAG-ECL-003`, `SEC-ECL-004`.

```mermaid
sequenceDiagram
  participant TST as "OBD or DoIP tester"
  participant DM as "SWC-IF-ECL-AUDIO diagnostic server"
  participant SEC as "ECU-SY-SEC and ECU-SY-SOC"
  participant IC as "ECU-IF-IC and ECU-IF-DISP"
  participant UCM as "ECU-SY-OTA and UCM"
  TST->>DM: "0x10 ExtendedDiagnosticSession"
  TST->>DM: "0x29 Authentication APCE"
  DM->>SEC: "Verify certificate chain and revocation"
  SEC-->>DM: "Authentication granted"
  TST->>DM: "0x31 eCall self-test and 0x19 DFC readout"
  DM-->>TST: "Self-test result and DFC snapshot"
  TST->>DM: "0x22 RXSWIN and integrity-validation DID"
  DM->>UCM: "Read per-approval RXSWIN register"
  UCM-->>DM: "Signed RXSWIN mapping"
  DM-->>TST: "RXSWIN over OBD"
  DM->>IC: "ecall_fault_lamp and ISO 15008 text"
  DM->>SEC: "gPTP-stamped security event if tamper detected"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | CP audio safety driver + AP `ara::diag` status proxy *(assumption)*; QM guest has no diagnostic write authority | D5 §6 + *(assumption)* |
| Inputs | `ecall_trigger`, `backup_active`, `msd_tx_state`, in-band modem audio codec, mic/speaker status, OBD/DoIP UDS requests | [R1][R2][R7] |
| Outputs | Bidirectional PSAP audio, `ecall_fault_lamp`, DFC/DID responses, RXSWIN readout, security events | [R1][R7][R9] |
| Scheduling | Audio streaming hard real-time on CP *(assumption)*; 100 ms duty scheduler *(illustrative)*; AP diagnostics best-effort | *(illustrative / assumption)* |
| Calibration | Fault-lamp latency 2 s *(illustrative)*, 5 + 60 + 5 min duty timers [R1], `0x27` HMAC-SHA256 fallback policy *(assumption)* | [R1][R7] + *(illustrative)* |
| Failure modes / DTC | Mic/speaker fault `B22A1` *(illustrative)*; fault lamp / display path `B1291` *(illustrative)*; internal fault `B1342` *(illustrative)*; policy violation `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`; `0x27` SecurityAccess and `0x29` Authentication are distinct services in [R7]; `0x85` never masks UN R144 events | [R7][R9] |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-ECL-AUDIO` (server) with `TRIG` / `MSD` data providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` HMAC-SHA256 fallback *(assumption)*; `0x31` aborts during active eCall; `0x85` never masks safety events | [R7][R8] |
| `U0100` Lost communication with `ECU-CH-SRS` / `ECU-EN-PWR` | `TRIG` | E2E deadline timeout; snapshot `power_mode` | *(illustrative OEM assignment)* |
| `B1291` eCall backup-supply, antenna or fault-indication fault | `TRIG` / `AUDIO` | UN R144 visual fault indication [R1] | *(illustrative OEM assignment)* |
| `B1342` ECU internal / dual-inverted latch fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `B22A1` GNSS, microphone or speaker fault | `MSD` / `AUDIO` | MSD trust-bit fallback | *(illustrative OEM assignment)* |
| `U3000` Control module internal / policy violation | `AUDIO` / `TRIG` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging EVCC<->SECC communication and is **not** an eCall or workshop-diagnostic protocol; it is owned by `ECU-EN-ISO15118` / `ECU-EN-OBC`. RXSWIN readability is a separate UN R156 01-series obligation fulfilled via UDS `0x22` DID on the OBD/DoIP interface [R9].

---

## 6. Open calibration ledger

1. OEM HARA/TARA sign-off on `ASIL-B` versus `QM` split, measured SRS-to-MSD FTTI and false/missed-trigger SOTIF budgets *(illustrative today)* [R11].
2. Market-by-market UN R144 Rev.1 type-approval scope versus ERA-GLONASS or other regional AECS regimes and choice of ETSI TS 126 267 in-band modem versus NG-eCall IMS [R1][R2][R3][R4].
3. Post-impact component boundary, antenna/mic/speaker placement and backup-power chemistry/sizing for the 5 + 60 + 5 min duty [R1].
4. Ten Annex 12 Table 11 MSD field encodings, <= 140 byte cap, VIN source and propulsion storage type coding per variant [R1].
5. Fault-indicator legibility and dialogue priority verification with `ECU-IF-IC` / `ECU-IF-DISP` under ISO 15008 / ISO 15005 sunlight and night conditions [R10][R12].
6. UN R10 07-series RF band/power/antenna statement and 20 MHz-6 GHz immunity margin shared with `ECU-IF-TEL` / `ECU-IF-WIFI` [R5].
7. Diagnostic DID/RID numeric allocation, DTC encoding and `0x29` / `0x27` coexistence policy with `ECU-SY-DEM` and `ECU-SY-SEC` [R7].
8. Per-approval RXSWIN register, OBD DID read path, manipulation protection and UCM A/B rollback proof [R9].
9. LV shed order and cranking dip thresholds with `ECU-EN-PWR` ensuring eCall is retained last with cluster safety surfaces.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| UN R144 Rev.1 governs AECC/AECD/AECS, ten MSD elements in Annex 12 Table 11 (<= 140 bytes), post-impact operational verification (para 7.7 / 35.10) and 5 min voice + 60 min call-back idle + 5 min voice backup duty (para 7.6.1 / 26.7 / 35.9.1) | [R1] (accessed 2026-12-26) | Clause 1.2 excludes communication-module/antenna functionality unless expressly prescribed and excludes extra data beyond MSD; ERA-GLONASS is a separate regional regime not certified by UN R144 |
| ETSI TS 126 267 V19.0.0 (2025-10, 3GPP TS 26.267 Release 19) specifies the eCall in-band voice modem used for MSD and voice over a normal cellular voice call | [R2] (accessed 2026-12-26) | NG-eCall IMS paths (IETF RFC 8147 / EU 2024/1180 packet-switched mandate) and PSAP acceptance differ by market; the dossier's 50 ms trigger and 10 s first-MSD budgets are *(illustrative / assumption)*, not standard-mandated |
| EU Regulation 2015/758 and Commission Delegated Regulation 2025/1871 establish EU type-approval and technical requirements for 112-based eCall | [R3][R4] (accessed 2026-12-26) | Regional scope and transitional timing must be confirmed per target market and vehicle class |
| UN R10 07-series RF band/power/antenna statement and EMC immunity apply to the eCall radio assembly | [R5] (accessed 2026-12-26) | Exact band/SKU matrix and RF coexistence margin require OEM/Tier-1 measurement |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication (introduced 2020) alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R7][R9] (accessed 2026-12-26) | Exact DID/RID numbers, `0x27` seed/key algorithm and RXSWIN register contents are OEM assignments *(illustrative)* |
| ISO 15008 / ISO 15005 and ISO 21448:2022 supply display legibility, dialogue priority and SOTIF acceptance context | [R10][R11][R12] (accessed 2026-12-26) | Neither standard fixes a numerical fault-lamp latency or ASIL; those remain *(illustrative / assumption)* pending OEM HARA |
| `G2 + G4` autonomous `ZCU-FL` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | Physical crash-survival layout, partition budgets and backup-supply sizing are *(illustrative / assumption)* pending sled and endurance testing |

---

## References

1. `[R1]` UNECE, [UN Regulation No. 144 Rev.1 — Accident Emergency Call Systems (AECS)](https://unece.org/transport/documents/2023/02/standards/un-regulation-no-144-rev1), [base text R144](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf), [WP.29-198-16e authorisation overview](https://unece.org/sites/default/files/2026-03/WP.29-198-16e.pdf) — accessed 2026-12-26.
2. `[R2]` ETSI, [TS 126 267 V19.0.0 (2025-10) (3GPP TS 26.267 Release 19) — eCall data transfer, in-band modem solution](https://www.etsi.org/deliver/etsi_ts/126200_126299/126267/19.00.00_60/ts_126267v190000p.pdf), [3GPP specification record](https://portal.3gpp.org/desktopmodules/Specifications/SpecificationDetails.aspx?specificationId=1445) — accessed 2026-12-26.
3. `[R3]` European Union, [Regulation (EU) 2015/758 — 112-based eCall in-vehicle service](https://eur-lex.europa.eu/eli/reg/2015/758/oj/eng) — accessed 2026-12-26.
4. `[R4]` European Union, [Commission Delegated Regulation (EU) 2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) — accessed 2026-12-26.
5. `[R5]` UNECE, [UN Regulation No. 10, 07 series of amendments — EMC](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [R10 06/Amend.1 RF statement](https://unece.org/sites/default/files/2021-05/R010r6am1e.pdf), [WP.29-2024/90 test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) — accessed 2026-12-26.
6. `[R6]` European Union, [UN Regulation No. 155 [2025/5] — CSMS](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
7. `[R7]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
8. `[R8]` AUTOSAR, [Adaptive Platform R24-11 — Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [Specification of Update and Configuration Management](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) — accessed 2026-12-26.
9. `[R9]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (in force 2026-06-04, RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [R156 base text](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) — accessed 2026-12-26.
10. `[R10]` ISO, [ISO 15008:2017 — Road vehicles, ergonomic aspects of transport information and control systems, specifications and test procedures for in-vehicle visual presentation](https://www.iso.org/standard/62784.html?browse=tc) — accessed 2026-12-26.
11. `[R11]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
12. `[R12]` ISO, [ISO 15005:2017 — Dialogue management principles and compliance procedures](https://www.iso.org/standard/69238.html?browse=tc), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.
