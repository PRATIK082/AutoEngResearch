# SWC-PT-CMU-CHAIN

**Parent ECU:** `ECU-PT-CMU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

### 6.4 `SWC-PT-CMU-CHAIN` — Daisy-Chain Framing, Loopback and SEooC Fault-Pin Gate

**Responsibility:** manage isolated differential daisy-chain addressing, 8-bit CRC and counter, loopback diagnostics, open/short wire detection and AFE fault-pin reporting to `ECU-PT-BMS`; enforce SEooC Safety Manual configuration assumptions. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Chain_RxFrame`, `Chain_Counter`, `AFE_FaultPin`, `Cfg_SlaveMap`; outputs `Chain_TxFrame`, `Cmu_ChainHealth`, `Cmu_FaultPinStatus`, `Cmu_Address`.

```mermaid
flowchart LR
  RX["Isolated chain RX"] --> CRC["8 bit CRC and counter"]
  ADDR["Device address and topology"] --> CRC
  CRC --> LOOP["Loopback and open wire check"]
  PIN["AFE hardware fault pin"] --> AGG["Fault aggregator"]
  LOOP --> AGG
  AGG --> TX["Chain frame to next node and BMS"]
  AGG --> SAFE["Balancing off and master alarm"]
```

```mermaid
flowchart TD
  RUN["ChainDiag_Run 10 ms"] --> CRC["Chain CRC and counter valid"]
  CRC -->|no| SAFE["Fail silent balancing off and fault frame"]
  CRC -->|yes| LOOP["Loopback and slave count match"]
  LOOP -->|no| SAFE
  LOOP -->|yes| PIN["AFE hardware fault pin inactive"]
  PIN -->|no| SAFE
  PIN -->|yes| OK["Publish healthy chain and fault status"]
  SAFE --> DEM["Report P1A83 or U0293 via BMS proxy"]
```

```mermaid
sequenceDiagram
  participant BMS as "ECU PT BMS master"
  participant SWC as "SWC PT CMU CHAIN"
  participant ISO as "Isolated daisy chain"
  BMS->>ISO: "Addressed poll with CRC and counter"
  ISO->>SWC: "Frame and loopback echo"
  alt CRC counter or loopback fail or fault pin active
    SWC->>BMS: "Fault frame and balancing off"
    SWC->>ISO: "Fail silent no downstream command"
  else healthy
    SWC->>ISO: "Regenerated downstream frame with CRC"
    SWC->>BMS: "Chain health and AFE fault status"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

DTC storage and UDS session handling are owned by `ECU-PT-BMS`; CMU reports cell/chain/fault-pin events over the isolated daisy chain.

| DTC (BMS-owned) | Condition | Detection SWC | Safe state | UDS service / DID / RID via BMS proxy |
|---|---|---|---|---|
| `P0A80` | Cell voltage delta above calibrated threshold *(illustrative)* | `SWC-PT-CMU-CELLSCAN`, `SWC-PT-CMU-BAL` | Derate then contactor open | `0x19`, `0x22` DID `0xF40B` |
| `P0AA6` | HV isolation resistance below UN R100 100 ohm/V DC floor | `ECU-PT-BMS` + `SWC-PT-CMU-CHAIN` fault report | Contactors open + active discharge + tell-tale | `0x19`, `0x14` |
| `P0A93` | Thermal management performance insufficient / cell overtemperature | `SWC-PT-CMU-THERM` | Charge/discharge derate, HW trip >70 deg C *(sourced [S-43])* | `0x19`, `0x22` |
| `U0293` | Lost communication with `ECU-PT-CMU` chain | `SWC-PT-CMU-CHAIN`, `ECU-PT-BMS` | Freeze power limits to zero; open contactors | `0x19`, RID `0x0302` blocked |
| `P1A81` | Cell overvoltage beyond signed chemistry limit *(illustrative manufacturer-specific)* | `SWC-PT-CMU-CELLSCAN` | Balancing off, AFE fault pin, BMS current interrupt | `0x19`, freeze frame |
| `P1A82` | Open or shorted cell sense wire *(illustrative)* | `SWC-PT-CMU-CELLSCAN`, `SWC-PT-CMU-CHAIN` | Balancing off, contactor open | `0x19`, `0x22` |
| `P1A83` | Daisy-chain CRC/counter or loopback mismatch *(illustrative)* | `SWC-PT-CMU-CHAIN` | Fail-silent chain, contactor open | `0x19`, `0x31` RID `0x0302` in `SERVICE` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-07 link and topology correction.** The 01c catalogue labels `ECU-PT-CMU` link as "IsoSPI / daisy-chain CAN". Production battery-monitor AFEs use vendor-specific galvanically isolated 2.0 Mbps differential daisy-chain serial links with 8-bit CRC, 15 or 63 nodes per chain and loopback, or 4 Mbps SPI; **CAN is not the cell-monitor link** ([public cell-controller factsheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf) and [S-07]). Slave count must be computed from pack series cell count divided by 7–14 channels per AFE, with ±3.9 mV max total measurement error after aging (1.5–4.3 V, -40..85 deg C) and 0.8 mV at 3.3 V / 25 deg C. `REQ-PT-CMU-IF-001` and `REQ-PT-CMU-CFG-001` implement the correction; CAN FD E2E remains at the BMS master gateway [S-17][S-46].
2. **SEooC-FFI caveat.** The cited AFE datasheet states the device is developed as a Safety Element out of Context, ASIL-C qualified, and supports ASIL-D system functions only when the system integrator implements all Safety Manual safety mechanisms under stated conditions and fulfils assumed general and specific requirements. Therefore `ECU-PT-CMU` inherits a **conditional** ASIL-D claim, not a component ASIL-D certificate; `HAZ-CMU-001`, `REQ-PT-CMU-SAF-004` and `STP-CMU-006` make this explicit pending OEM/BMS-master FFI evidence.
3. **Goal-specific ASIL and FTTI (`G-01`).** Web-evidence [S-06] assigns BMS SG1 prevent thermal runaway (OV/UV/OC/OT) = ASIL-D, FTTI <= 800 ms and SG2 avoid electric shock from crash/HV insulation loss = ASIL-B, FTTI <= 30 ms; EU research [S-43] gives >60 deg C warn, >65 deg C current interrupt and >70 deg C *hardware independent of software* contactor opening. Sample NMC chemistry thresholds (4.20 V nominal max, 4.15 V taper, 4.25 V fault <100 ms; 50 deg C derate, 60 deg C fault <1 s; 0 deg C charge stop [S-42]) are *(illustrative cell chemistry)* and must be replaced by signed cell-supplier data. ISO 26262-3 [S-01] assigns ASIL to safety goals, not catalogue products; UN R100 [S-09] and FMVSS 305 [S-10] supply regulatory isolation floors (100 ohm/V DC, 500 ohm/V AC) and UN R180 [S-25] adds durability evidence.
4. **Diagnostic proxy and standards.** A daisy-chain slave does not expose an independent DoIP stack; UDS `0x19`, `0x22` DID `0xF40B` and `0x31` RID `0x0302` are proxied by `ECU-PT-BMS` ([ecu-pt-bms.md](./ecu-pt-bms.md) §7) over CAN FD/DoIP per ISO 14229-1:2026, with `0x27` SecurityAccess and `0x29` Authentication distinguished. SAE J2012:202509 [S-26] anchors `P0A80`, `P0AA6`, `P0A93`, `U0293`; `P1A8x` are manufacturer-specific *(illustrative)*. UN R10 / ISO 7637-2 immunity [S-50] is cited separately from ISO 16750-1/-2, which excludes EMC.
5. **Open calibration ledger.** `CellV_Min_mV`, `CellV_Max_mV`, `CellV_Fault_mV`, `CellV_Jump_mV`, `CellTemp_Warn_degC`, `CellTemp_Interrupt_degC`, `CellTemp_HWTrip_degC`, `Bal_StartDelta_mV`, `Bal_MaxCurrent_mA`, `Bal_WindowTemp_degC`, `Chain_Timeout_ms`, `ADC_AveragingSamples` and `SlaveCount` require cell-chemistry supplier data, AFE Safety Manual confirmation and BMS-master sign-off; all are *(illustrative)* or *(assumption)* in this dossier.

---

## 9. References

All sources accessed **2026-12-26**:

1. Public automotive battery cell-controller factsheet (7–14 channels, ±3.9 mV aged total error, isolated 2 Mbps differential daisy chain, 8-bit CRC, up to 63 nodes, sleep-mode OV/UV/OT monitoring, ASIL-D system support) — https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf (accessed 2026-12-26)
2. Public automotive battery cell-controller datasheet Rev. 4.1 (6 March 2026, TPL isolated daisy chain, SEooC Safety Manual conditions) — https://www.nxp.com/docs/en/data-sheet/MC33772C-DS.pdf (accessed 2026-12-26)
3. ISO 26262-3:2018, Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
4. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
5. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
6. ISO/TR 9968:2023, Application of ISO 26262 to generic rechargeable energy storage systems — https://www.iso.org/standard/83638.html (accessed 2026-12-26)
7. ISO 21448:2022, Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
8. UNECE UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
9. 49 CFR §571.305, FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
10. ISO 6469-1:2019, Electrically propelled road vehicles — Safety specifications — Part 1: RESS — https://cdn.standards.iteh.ai/samples/68665/d01b89910b5845adb8e47ee05058c2d6/ISO-6469-1-2019.pdf (accessed 2026-12-26)
11. ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html (accessed 2026-12-26)
12. UNECE proposal for UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
13. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
15. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
16. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
17. ISO 13400, Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
18. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
19. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
20. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
21. UNECE UN Regulation No. 156 (01 series) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
22. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
23. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
24. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
25. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-01]`, `[S-06]`..`[S-11]`, `[S-17]`..`[S-18]`, `[S-25]`..`[S-27]`, `[S-42]`..`[S-43]`, `[S-46]`, `[S-50]` (accessed 2026-12-26)
