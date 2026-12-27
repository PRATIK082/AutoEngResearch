# SWC-PT-ISG-DESAT

**Parent ECU:** `ECU-PT-ISG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

### 6.4 `SWC-PT-ISG-DESAT` — Power-Stage Protection, Resolver Diagnostics and DTC

**Responsibility:** acquire gate-driver DESAT/OC/OT fault pins, enforce soft/two-level turn-off configuration, diagnose resolver signal loss and phase-current offset, report DTCs and lockouts. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC with direct hardware safety path. **Contract:** inputs `Gate_DESAT_b`, `Gate_OC_b`, `Inv_Temp_degC`, `Resolver_Health_b`, `PhaseCurr[3]`; outputs `Isg_HwTripReq_b`, `Isg_DTCSet`, `Isg_ProtectStatus`.

```mermaid
flowchart LR
  DESAT["DESAT and OC fault pins"] --> HW["Independent gate inhibit and soft turn off"]
  TEMP["Module temperature"] --> DEB["Debounce and derate"]
  RES["Resolver health"] --> DEB
  CUR["Phase current plausibility"] --> DEB
  DEB --> OUT["HwTripReq and Dem events"]
  HW --> OUT
```

```mermaid
flowchart TD
  RUN["DesatGuard_Run 100 us and 5 ms"] --> PIN["DESAT or OC pin asserted"]
  PIN -->|yes| SAFE["Independent hardware gate inhibit and soft turn off"]
  PIN -->|no| RES["Resolver and current plausible"]
  RES -->|no| SAFE
  RES -->|yes| TEMP["Temperature below derate and trip"]
  TEMP -->|no| DER["Thermal derate then trip if exceeded"]
  TEMP -->|yes| OK["Protection healthy"]
  SAFE --> DTC["Latch P1A51 or P1A53 and lockout"]
```

```mermaid
sequenceDiagram
  participant GD as "Isolated gate driver"
  participant SWC as "SWC PT ISG DESAT"
  participant SAFE as "SWC PT ISG SAFEGATE"
  participant DEM as "Dem and DCM"
  GD->>SWC: "DESAT reporting under 2 us and OC fault pins"
  alt hardware trip
    GD->>GD: "Soft and two level turn off within SiC SCWT"
    SWC->>SAFE: "Isg_HwTripReq_b true"
    SWC->>DEM: "Latch P1A51 and freeze frame"
  else healthy
    SWC->>SAFE: "Protection healthy and thermal derate factor"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0A93` | Inverter coolant temperature / cooling performance insufficient | `SWC-PT-ISG-DESAT`, `SWC-PT-ISG-FOC` | Thermal derate then gate inhibit | `0x19`, `0x22` DID `0xF4B1` |
| `U0100` | Lost communication with `ECU-PT-VCU` / `ECU-PT-HCU` | `SWC-PT-ISG-SAFEGATE`, `SWC-PT-ISG-CRANK` | Torque zero, restart abort | `0x19`, freeze frame |
| `U0293` | Lost communication with `ECU-PT-BMS` / `ECU-PT-HV-JB` (HV variant) | `SWC-PT-ISG-SAFEGATE` | Gate inhibit, active discharge | `0x19`, `0x29` |
| `P1A51` | DESAT or phase short-circuit hardware trip *(illustrative manufacturer-specific)* | `SWC-PT-ISG-DESAT` | Gate inhibit + ASC/freewheel, lockout | `0x19`, `0x31` RID `0x0501` after service reset |
| `P1A52` | Resolver loss or position plausibility fault *(illustrative)* | `SWC-PT-ISG-FOC`, `SWC-PT-ISG-DESAT` | Torque zero, crank abort | `0x19`, `0x22` |
| `P1A53` | Torque command/actual deviation beyond calibrated tolerance *(illustrative)* | `SWC-PT-ISG-SAFEGATE` | FSR safe state + propulsion unavailable | `0x19`, `0x27` |
| `P0562` | System voltage low during crank/BSG 48 V dip *(SAE J2012 wording)* | `SWC-PT-ISG-CRANK` | Crank inhibit, torque zero | `0x19`, `0x22` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-06 hardware-variant correction.** The 01c catalogue lists `AURIX TC3x + SiC inverter` for `ECU-PT-ISG` while D1 web-evidence notes 48 V BSG uses low-voltage MOS power stages and SiC belongs to 400/800 V HV traction inverters [S-30][S-37]. `REQ-PT-ISG-CFG-001` splits the two variants: SiC-specific DESAT/active-discharge/HVIL branches exist only on the HV ISG; the 48 V BSG variant uses MOS stages and low-voltage protection without HV contactors.
2. **G-10 separation of protection timescales.** Gate-driver DESAT reporting is specified at <2 µs [S-38] with 110 ns isolated gate-driver response [S-36], SiC short-circuit withstand 2–3 µs and measured detection 622.7 ns–1.544 µs with soft turn-off 1.098–1.943 µs [S-37]. Vehicle-level torque FTTI examples are <= 60 ms [S-03], 200 ms for command decode/plausibility/torque monitor [S-05] and 750 ms user-specified inverter SG1 [S-04], with inverter SG2 ASIL-C and SG3 loss of drive ASIL-A [S-04]. `REQ-PT-ISG-PERF-001`..`003` and `REQ-PT-ISG-SAF-001`..`003` keep these domains separate, rejecting the catalogue's single "microsecond-to-low-millisecond" placeholder.
3. **Torque tolerance and SOTIF.** SAE 2023-01-0548 [S-28] addresses drive-torque command tolerance criteria to avoid false unintended-acceleration/deceleration classification; `ISG_TQ_TOL_NM` is therefore OEM calibration *(illustrative)* and must be derived from HARA and dynamometer data. ISO 21448:2022 covers intended regen/assist hazards without E/E fault (`HAZ-ISG-003`, `UC-ISG-07`).
4. **HV safety and isolation are regulatory, not illustrative.** UN R100 [2024/1955] §5.1.3 [S-09] and FMVSS 305 S5.3(a) [S-10] require 100 ohm/V DC and 500 ohm/V AC isolation; ISO 6469-1/-3 [S-40][S-41] cover RESS and electrical safety; active discharge completes in less than 1 s after HVIL open [S-11]. ISO 26262-3 [S-01] excludes electric shock unless caused by malfunctioning E/E, so HV shock goals rely on UN R100/FMVSS 305 in addition to ISO 26262.
5. **Network, diagnostics and neutrality.** Powertrain AI are Classic Platform optional features [S-20]; no SOME/IP closes the torque loop. E2E Profile 4/11 [S-17][S-46], SecOC [S-18] and CAN FD 17/21-bit CRC [S-44] are optional or PDU-scoped design choices with E2E CRC distinct from link CRC. SAE J2012:202509 [S-26] anchors `P0A93`, `U0100`, `U0293`, `P0562`; `P1A5x` are manufacturer-specific *(illustrative)*. ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication.
6. **Open calibration ledger.** `ISG_TQ_TOL_NM`, `ISG_MIN_TQ_NM`, `ISG_MAX_TQ_NM`, `ISG_DCLINK_MIN_V`, `ISG_DCLINK_MAX_V`, `ISG_CrankingTimeout_ms`, `ISG_DerateStart_degC`, `ISG_Trip_degC`, `ISG_FsrSafeState` (0-torque vs ASC vs freewheel), `ISG_ActiveDischarge_ms` and `ISG_TaskCycle_ms` require OEM HARA, machine/gate-driver safety manuals and inverter bench evidence before production `**Status**: Approved` release.

---

## 9. References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. ISO 21448:2022, Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
5. UNECE UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
6. 49 CFR §571.305, FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
7. ISO 6469-1:2019, Electrically propelled road vehicles — Safety specifications — Part 1: RESS — https://cdn.standards.iteh.ai/samples/68665/d01b89910b5845adb8e47ee05058c2d6/ISO-6469-1-2019.pdf (accessed 2026-12-26)
8. ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html (accessed 2026-12-26)
9. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
12. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
13. CAN in Automation (CiA), CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea (accessed 2026-12-26)
14. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
15. ISO 13400, Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
16. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
17. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
18. SAE 2023-01-0548, Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 (accessed 2026-12-26)
19. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE UN Regulation No. 156 (01 series) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
21. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
22. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
23. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
24. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-01]`..`[S-11]`, `[S-17]`..`[S-20]`, `[S-26]`..`[S-28]`, `[S-36]`..`[S-38]`, `[S-40]`..`[S-41]`, `[S-44]`..`[S-46]` (accessed 2026-12-26)
