# SWC-PT-AEX-VARCFG

**Parent ECU:** `ECU-PT-AEX`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

### 6.4 `SWC-PT-AEX-VARCFG` — Signed Variant Binding and ZCU Heartbeat Gate

**Responsibility:** verify signed calibration/variant dataset at boot, inhibit acoustic scheduling on mismatch, supervise `ZCU-RR` heartbeat and secure diagnostic authorization boundary. **Partition:** AUTOSAR CP R24-11 QM SWC with HSM interface. **Contract:** inputs `Cfg_SignedBlob`, `Hsm_VerifyStatus`, `Zcu_Heartbeat_b`; outputs `Aex_CfgValid_b`, `Aex_AcousticEnable_b`, `Aex_ZcuAlive_b`.

```mermaid
flowchart LR
  BLOB["Signed variant blob"] --> HSM["HSM signature and anti rollback"]
  HSM --> MATCH["ECM PCM calibration hash match"]
  MATCH --> CFG["Aex_CfgValid_b"]
  HB["ZCU RR heartbeat"] --> ALIVE["Supervision gate"]
  CFG --> AC["Aex_AcousticEnable_b"]
  ALIVE --> GATE["Enable AEX position control"]
```

```mermaid
flowchart TD
  BOOT["VarGate_Run at boot and 100 ms"] --> SIG["HSM signature and anti rollback ok"]
  SIG -->|no| SAFE["Aex_CfgValid_b false and passive open"]
  SIG -->|yes| HASH["ECM calibration hash match"]
  HASH -->|no| ACOFF["Disable acoustic mode keep thermal path"]
  HASH -->|yes| ACON["Enable acoustic mode per variant"]
  BOOT --> HB["ZCU heartbeat alive"]
  HB -->|no| SAFE
```

```mermaid
sequenceDiagram
  participant HSM as "ZCU RR HSM"
  participant SWC as "SWC PT AEX VARCFG"
  participant ECM as "ECU PT ECM or PCM"
  participant CTL as "SWC PT AEX FLAPCTL"
  HSM->>SWC: "Signature and anti rollback result"
  ECM->>SWC: "Calibration hash and heartbeat"
  alt signature or heartbeat fail
    SWC->>CTL: "Aex_CfgValid_b false passive open"
  else valid
    SWC->>CTL: "Aex_CfgValid_b true and acoustic enable per variant"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC / OBD owner | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0475` | Exhaust pressure control valve control circuit *(SAE J2012)* | `SWC-PT-AEX-LINDIAG` / `ECU-PT-ECM` | Passive-open, motor off | `0x19`, `0x22` DID `0xF4A1` |
| `P0478` | Exhaust pressure control valve high / stuck closed *(SAE J2012)* | `SWC-PT-AEX-FLAPCTL` / `ECU-PT-ECM` | Passive-open, thermal inhibit latch | `0x19`, freeze frame |
| `P0471` | Exhaust pressure sensor range/performance *(SAE J2012)* | `SWC-PT-AEX-THERMINH` / `ECU-PT-ECM` | Inhibit asserted, passive-open | `0x19`, `0x22` |
| `P1A41` | Flap end-stop learn failure *(illustrative manufacturer-specific)* | `SWC-PT-AEX-FLAPCTL` | Passive-open, re-learn blocked | `0x31` RID `0x0401` in `SERVICE` |
| `U0100` | Lost communication with `ECU-PT-ECM`/`PCM` | `SWC-PT-AEX-VARCFG` | Fail-silent passive-open | `0x19`, `0x27` |
| `U0140` | Lost communication with `ZCU-RR` LIN master / body gateway *(illustrative allocation)* | `SWC-PT-AEX-LINDIAG` | Passive-open, fail-silent LIN | `0x19`, `0x29` |
| `P1A42` | Exhaust radiant overtemperature near zone controller *(illustrative)* | `SWC-PT-AEX-THERMINH` | Derate then passive-open | `0x19`, `0x22` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
- **UN R180 Annex 5 ownership (`VLP-023` handoff):** UN R180 Annex 5 EEEDWS vehicle-user warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) are owned by `ECU-PT-ECM`/`PCM`; `ECU-PT-AEX` supplies only exhaust-protection actuator status and thermal-inhibit evidence.

1. **OBD/MIL legal ownership (`G-03`).** UN R154 [2026/1130] §5.10 ([S-23]) and UN R83 §4.10 ([S-24]) require the homologated emissions system to detect deterioration over vehicle life and expose in-use performance data without encryption; UN R180 §7.8 ([S-25]) adds OBM status and time-resolved signals at the standard OBD port. Therefore `ZCU-RR`-hosted `ECU-PT-AEX` may drive the LIN actuator and aggregate faults, but **cannot** own MIL logic, IUPR counters or authoritative OBD DTC storage. SAE J2012:202509 ([S-26]) and ISO 15031-6 ([S-27]) provide standardised `P0475`/`P0478`/`P0471` wording, whereas `P1A4x` codes are manufacturer-specific *(illustrative)*.
2. **No ASIL-D propulsion loop on a zone controller (`G-02`, `REQ-PT-SAF-007`).** The D1 domain explicitly forbids delegating torque or contactor authority to `ZCU-FR/RL/RR`. `ECU-PT-AEX` is limited to a mechanically passive-safe exhaust actuator with `QM`/`ASIL-A` *(illustrative pending OEM HARA)*; ISO 26262-3 [S-01] assigns ASIL to safety goals, not to catalogued products.
3. **Placement and standby reality (`G-14`).** SBC standby of 60–140 µA and ~100 µA ECU buck targets ([S-32][S-33][S-48]) replace the catalogue's higher illustrative quiescent figures; `REQ-PT-AEX-ENV-003` uses the sourced class. Zonal CPU/thermal interference tests (web-evidence checklist item 8) must prove the 300 ms *(illustrative)* safe state under `ZCU-RR` load.
4. **Standards and E2E/SecOC caveat.** AUTOSAR R24-11 [S-17][S-46] states that E2E Library use alone is insufficient without network-specific error-detection demonstration, and E2E CRC must differ from the CAN FD link CRC (17-bit/21-bit per [S-44]). SecOC [S-18] is optional and PDU-scoped; `REQ-PT-AEX-SEC-003` binds it to inhibit frames in `VAR-PSUV-001`. ISO 14229-1:2026 distinguishes SecurityAccess `0x27` from Authentication `0x29`; both are used at the diagnostic boundary. UN R10 / ISO 7637-2 immunity ([S-50]) is cited separately from ISO 16750-1/-2, which excludes EMC.
5. **Open calibration ledger.** `Aex_LinTimeout_ms` *(illustrative 50 ms)*, `Aex_ThermalInhibit_degC`, `Aex_BackPress_kPa`, `Aex_StallCurrent_A`, `Aex_PosTolerance_pct`, `Aex_SlewRate_pct_per_s`, `Aex_Hysteresis_degC` and `Aex_AcousticMapId` require OEM exhaust and emissions calibration sign-off; `VAR-CEV-001` suppression and `VAR-PSUV-001` dual-flap geometry require variant dataset confirmation. No production claim is made for `ECU-PT-AEX` on an EV derivative.

---

## 9. References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. ISO 21448:2022, Road vehicles — Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
5. UNECE UN Regulation No. 154 [2026/1130], criteria emissions, WLTP and OBD, §5.10 — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
6. UNECE UN Regulation No. 83, §4.10 and Annex 11 (OBD, IUPR) — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
7. UNECE proposal for UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
8. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
9. ISO 15031-6:2015, Road vehicles — Communication between vehicle and external equipment for emissions-related diagnostics — Part 6: Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
10. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO 13400, Road vehicles — Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
12. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
13. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain on Classic Platform) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
16. CAN in Automation (CiA), CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea (accessed 2026-12-26)
17. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
18. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
19. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE UN Regulation No. 156 (01 series, software updates and SUMS) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
21. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
22. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-23]`..`[S-27]`, `[S-32]`..`[S-33]`, `[S-44]`..`[S-48]` (accessed 2026-12-26)
