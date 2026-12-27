# SWC-EN-PYRO-DIAG

**Parent ECU:** `ECU-EN-PYRO`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

### 6.4 `SWC-EN-PYRO-DIAG` — Dem/UDS, Authentication, Configuration and Status Gateway

**Responsibility:** implements UDS ISO 14229-1:2026 over DoCAN with gateway DoIP, publishes E2E P05 + SecOC status PDUs, supervises E2E/SecOC freshness on received BMS/HV-JB/PWR status, manages signed variant coding, RXSWIN and OTA preconditions, and enforces `0x27` vs `0x29` access control with physical service safing interlock for `0x31` non-firing routines. AUTOSAR CP QM diagnostic partition with ASIL-D status monitoring *(illustrative split, FFI by MPU and hardware gate separation)*. **Interface contract:** `Dcm`/`Dem`/`FiM`, `NvM` signed calibration block, `Csm`/HSM authentication, `E2E_P05` status ports, `SecOC` freshness, `ECU-SY-UCU` RXSWIN handshake.

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DIAG as "SWC-EN-PYRO-DIAG"
    participant HSM as "Csm and HSM"
    participant SAFE as "Safing interlock switch"
    participant SQUIB as "SWC-EN-PYRO-SQUIB"
    TST->>DIAG: "UDS 0x29 Authentication certificate"
    DIAG->>HSM: "Verify certificate chain and challenge signature"
    alt "0x29 passed and standstill and HV contactors open"
        HSM-->>DIAG: "Authenticated session granted"
        TST->>DIAG: "UDS 0x31 RoutineControl capacitor and continuity test"
        DIAG->>SAFE: "Verify physical safing interlock closed"
        alt "Safing verified and no post fire lockout"
            SAFE-->>DIAG: "Interlock confirmed"
            DIAG->>SQUIB: "Non firing diagnostic test request"
            SQUIB-->>DIAG: "Loop resistance and capacitor charge result"
            DIAG-->>TST: "0x31 positive response and 0x22 DID data"
        else "Safing absent or fired lockout active"
            DIAG-->>TST: "NRC 0x22 conditionsNotCorrect"
        end
    else "0x29 failed"
        DIAG-->>TST: "NRC 0x33 securityAccessDenied"
    end
    TST->>DIAG: "UDS 0x27 SecurityAccess seed key legacy session"
    DIAG-->>TST: "Seed with rate limit or NRC 0x33 for pyro writes"
    Note over DIAG,SQUIB: "No UDS service has a write path to the discrete firing latch"
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, firing currents, loop-resistance windows and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers and pyrofuse supplier qualification data during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-PYRO-01` | Squib loop open or resistance above calibrated window | `SWC-EN-PYRO-SQUIB` | Inhibit affected loop, red HV/isolation warning, Dem freeze frame (`loop_ohm`, `cap_v`, `temp`) | `0x19`, `0x22` DID `F3A1` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-02` | Squib loop short or leakage current out of window | `SWC-EN-PYRO-SQUIB` | Firing output disabled, hardware latch closed, freeze frame | `0x19`, `0x22` DID `F3A1` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-03` | Firing capacitor charge timeout or ESR degradation | `SWC-EN-PYRO-SQUIB` | Firing inhibited, warning lamp, reserve-energy diagnostic recorded | `0x19`, `0x31` capacitor test | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-04` | Dual-inverted `Enable_A`/`Enable_B` polarity violation or pin readback mismatch | `SWC-EN-PYRO-ARM` | Both outputs forced to safe polarity, Dem event | `0x19`, `0x22` DID `F3A2` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-05` | Dual-µC cross-check mismatch or safing sensor window violation | `SWC-EN-PYRO-SAFE` | `SafeFireEnable` low, all firing inhibited, red warning | `0x19`, `0x31` safing self-test | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-06` | Hard-wired crash or weld assertion without valid safing or capacitor reserve | `SWC-EN-PYRO-ARM` | Fire inhibited, crash evidence preserved, status broadcast | `0x19` + extended data | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-07` | CAN FD E2E P05 CRC/counter/timeout or SecOC freshness failure | `SWC-EN-PYRO-DIAG` | Report status fault, never assert or inhibit hard-wired firing | `0x19`, `0x22` DID `F3A3` | ASIL-D *(illustrative)* |
| `DTC-EN-PYRO-08` | Signed calibration, variant coding or RXSWIN CRC invalid / downgrade | `SWC-EN-PYRO-DIAG` | Hold `FAULT_SAFE`, firing disabled until authenticated recovery | `0x19`, `0x22`, `0x2E` | ASIL-D / SEC |
| `DTC-EN-PYRO-09` | `0x29` Authentication failure, `0x27` rate-limit trip or pyro routine bypass attempt | `SWC-EN-PYRO-DIAG` | NRC `0x33`/`0x34`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-PYRO-10` | Pyrofuse fired and loop-open confirmation or post-fire isolation failure | `SWC-EN-PYRO-SQUIB`, `SWC-EN-PYRO-DIAG` | Permanent `FIRED_LOCKOUT`, EDR / forensic evidence retained, service replacement required | `0x19`, `0x22` DID `F3A4` | ASIL-D *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-D, unintended-firing FTTI < 10 ms *(illustrative)* and crash-to-HV-severing budget < 20 ms *(illustrative)*; (2) pyrofuse firing current waveform, resistance window, capacitor ESR/voltage limits and supplier qualification evidence; (3) hard-wired `ECU-CH-SRS` / `ECU-PT-HV-JB` pin mapping, dual-inverted voltage thresholds and harness survivability; (4) variant pyrofuse count and cell-contact channel topology per HV pack class; (5) E2E Data IDs, SecOC freshness values and FFI evidence for the QM diagnostic partition; (6) numeric DTC/DID/RID allocation and `0x29` certificate chain trust anchors.

---

## Reality Cross-Check

1. **Discovery provenance is a boundary decision, not a catalogue typo.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 rank 17 and §3 calibration row 17 explicitly assign the pyrotechnic HV disconnect firing loop, cell-contact opening time, squib diagnostics and crash-signal independence to `ECU-EN-PYRO`, while §2.2 states cell-contact opening is jointly owned with the `ECU-PT-HV-JB` contactor path. This dossier therefore keeps `ECU-PT-HV-JB` as the primary contactor/precharge/HVIL authority and limits `ECU-EN-PYRO` to the irreversible pyrotechnic escalation path, avoiding duplication.
2. **Production pyro architecture constrains placement.** Public ACU evidence documents a main MCU plus a redundant safety MCU, AND-gated firing decisions, an independent safing sensor gate, separated detection/decision/drive circuits, dual isolated nominal 18 V deployment rails, external safing FETs and 100–200 ms capacitor autarky; a formal two-MCU model reaches ASIL-D for unintended deployment where a single-MCU variant does not, citing `10^-8 /h` tolerable hazard rate ([D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) `[R26]`; `https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf`, `https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf`, `https://www.st.com/en/automotive-analog-and-power/l9690.html`, `https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf`, all accessed 2026-12-26). Hosting this loop in a body ZCU QM partition would contradict D2 `G4`/`G7` and ISO 26262-9:2018 Clause 6 / ISO 26262-6:2018 7.4.9 FFI requirements.
3. **`VLP-016` is the concrete failure this ECU mitigates.** [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md) identifies post-crash HV isolation defeat when the 12 V feed or `ECU-EN-EFUSE` trips in the same impact, and calls for a hard-wired crash-to-contactor path with independent capacitor-backed supply, pyro-fuse backup and insulation monitoring >= 100 ohm/Volt. §1.2 and `REQ-EN-PYRO-ENV-004` implement that independent reserve; software-only crash messaging over CAN FD is explicitly not credited.
4. **Regulatory thresholds are specifiable now; firing numbers are not.** ISO 6469-3:2021 and UN R100 Rev.3 fix class-B2 isolation resistance at >= 100 ohm/V DC and >= 500 ohm/V AC, with unmated live parts below 30 V AC / 60 V DC or <= 0.2 J; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) `G-D6-09` confirms these plus the 5τ precharge basis are specifiable while isolation trip margin, precharge time, ASIL and FTTI remain OEM calibration. Every pyrofuse current, resistance window and FTTI in this dossier is therefore marked *(illustrative)* or *(assumption)*.
5. **ISO 26262-3:2018 scope boundary matters.** ISO 26262-3:2018 explicitly excludes electric shock, fire and thermal hazards unless directly caused by malfunctioning E/E behaviour; HV shock and post-crash isolation therefore require ISO 6469-3:2021 and UN R100 alongside the ISO 26262 HARA. ISO 21448:2022 SOTIF is applied *(assumption)* to crash-signal and safing-sensor functional insufficiencies without fault, not as a substitute for electrical-safety standards.
6. **E2E is detection only, and `0x27` is not `0x29`.** [AUTOSAR R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET, so `SWC-EN-PYRO-DIAG` implements timeout supervision and Dem reporting explicitly. ISO 14229-1:2026 separates legacy seed/key `0x27` SecurityAccess from certificate-based `0x29` Authentication; pyro routine access is bound to `0x29` plus a physical safing interlock, with `0x27` restricted to legacy non-safety sessions.
7. **Software-update and calibration integrity are mandatory.** UN R156 01 series (in force 2026-06-04) requires SUMS-safe staging, rollback and RXSWIN handling; a downgraded pyrofuse waveform or variant calibration is treated as a loss of arming permission, not a comfort warning. This aligns with `REQ-EN-PYRO-CFG-002` and `REQ-EN-PYRO-SEC-02`.

---

## References

- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 Rev.3 — Electric power train safety, post-crash electrical safety and isolation: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- UN Regulation No. 100 consolidated — EUR-Lex 2024/1955, Annex 5A isolation measurement: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1, Clause 6 FFI): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1 (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- Production ACU dual-microcontroller and capacitor reserve study: https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf (accessed 2026-12-26)
- Independent safing system circuit design for airbag ECUs: https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf (accessed 2026-12-26)
- Public ASIL-D airbag IC documentation (isolated 18 V deployment rails, safing FETs, PSI5 v2.3, energy-reserve diagnostics): https://www.st.com/en/automotive-analog-and-power/l9690.html (accessed 2026-12-26)
- Probabilistic model checking of a two-microcontroller ACU (ASIL-D, `10^-8 /h`): https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf (accessed 2026-12-26)
- PSI5 overview and data link layer: https://www.psi5.org/overview (accessed 2026-12-26)
- [D6 domain V-Model](../domains/06-energy-charging-thermal.md), [D6 web evidence](../web-evidence/06-energy-charging-thermal.md), [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md), [D1 domain V-Model](../domains/01-powertrain-propulsion.md), [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) and [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md) (accessed 2026-12-26)
