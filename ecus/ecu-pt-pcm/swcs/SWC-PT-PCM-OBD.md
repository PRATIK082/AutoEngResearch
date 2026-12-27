# SWC-PT-PCM-OBD

**Parent ECU:** `ECU-PT-PCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

### 6.5 `SWC-PT-PCM-OBD` — `ObdMon_SW` — OBD, IUPR, OBM and Diagnostics

**ASIL:** QM with ASIL-D interlock on routine execution *(illustrative)* · **Responsibility:** execute UN R154 / UN R83 monitoring, readiness and IUPR counters, expose unencrypted OBM/NOx data where applicable, handle UDS `0x10`/`0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x3E` and relay MIL state. · **Partition:** QM MPU partition, 5 ms *(illustrative)* DCM polling.

#### Block architecture

```mermaid
flowchart LR
    subgraph MON["Regulatory monitoring"]
        MISFIRE["Misfire and catalyst monitors"]
        IUPR["IUPR and readiness"]
        OBM["Time resolved OBM data"]
    end
    subgraph DIAG["UDS and safety interlock"]
        DCM["DCM UDS handler"]
        FIU["Routine safety interlock"]
        DEM["Dem and MIL state"]
    end
    MISFIRE --> DEM
    IUPR --> DEM
    OBM --> DCM
    DCM --> FIU --> DEM
    FIU -->|"routine denied"| DCM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    REQ["UDS or OBD request"] --> SESS["Session and 0x27 SecurityAccess or 0x29 Authentication valid"]
    SESS -->|no| DENY["NRC 0x33 or 0x34 and log security event"]
    SESS -->|yes| ROUTINE["Routine 0x31 requested"]
    ROUTINE -->|no| READ["Read DID DTC IUPR OBM data"]
    ROUTINE -->|yes| INTER["Engine stopped rail safe wheels immobilised"]
    INTER -->|no| DENY2["NRC 0x22 conditionsNotCorrect"]
    INTER -->|yes| EXEC["Run injector trim or solenoid sweep"]
    READ --> DEM["Return standardised data"]
    EXEC --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TEST as "Workshop tester or authority"
    participant DCM as "ObdMon_SW and DCM"
    participant AUTH as "0x27 SecurityAccess and 0x29 Authentication"
    participant DEM as "Dem and MIL"
    TEST->>DCM: "UDS 0x22 DID or OBD mode request"
    DCM-->>TEST: "Unencrypted DTC readiness IUPR OBM data"
    TEST->>AUTH: "UDS 0x29 Authentication or 0x27 SecurityAccess"
    AUTH-->>DCM: "Access level granted"
    TEST->>DCM: "UDS 0x31 RoutineControl 0x0303"
    alt engine running or rail pressurised
        DCM-->>TEST: "NRC 0x22 conditions not correct"
    else conditions satisfied
        DCM->>DEM: "Execute injector trim and store adaptation"
        DCM-->>TEST: "Positive response"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED : uds_0x10_0x03
    EXTENDED --> AUTHENTICATED : auth_0x27_or_0x29_ok
    AUTHENTICATED --> PROGRAMMING : uds_0x10_0x02_and_hv_safe
    AUTHENTICATED --> DEFAULT_SESSION : session_timeout
    PROGRAMMING --> DEFAULT_SESSION : reboot_and_rollback_check
    DEFAULT_SESSION --> DEFAULT_SESSION : read_only_obd_access
```

| Aspect | Specification |
|---|---|
| Inputs | Misfire/boost/EGR/SCR monitor results, readiness and IUPR counters, UDS requests from DoIP/CAN FD, authentication result |
| Outputs | Standardised DTC and freeze frame, MIL state, unencrypted OBD/OBM readout, DID/RID responses, calibration write gate |
| Scheduling | 5 ms *(illustrative)* DCM polling; OBD monitor debounce per UN R154 Annex C5; WCET 2 ms *(assumption)* |
| Calibration | Monitor debounce, IUPR denominators, readiness maturity criteria, RID interlocks — all OEM homologation data |
| Failure modes | IUPR counter loss, non-volatile memory full, MIL logic conflict with zonal DTC, diagnostic flood, auth bypass |
| DTC / UDS | `P0300`, `P0234`, `P0700`, `P0730`, `P0606`, `U0100`; services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E`; RIDs `0x0303`, `0x0304` in `SERVICE` only |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-DIA-004`, `REQ-PT-PCM-SEC-003`. **Status**: Approved *(pending emissions homologation sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0300` | Random/multiple cylinder misfire | `AirPath_SW`, `ObdMon_SW` | Fuel/ignition cut on severe misfire, MIL per OBD thresholds | `0x19`, `0x22`, freeze frame |
| `P0234` | Turbocharger overboost | `AirPath_SW`, `ObdMon_SW` | Boost/throttle derate, torque cap | `0x19`, `0x22` |
| `P0606` | PCM processor / CTM / MPU fault | `UnifiedTorque_SW`, `FfiPartition_SW` | Fuel/ignition cut, clutches open | `0x19`, `0x14` |
| `P0700` | Transmission Control System MIL Request pointer | `ObdMon_SW`, `ShiftCtl_SW` | Root-cause DTC in PCM; MIL via PCM | `0x19`, OBD mode |
| `P0730` | Incorrect gear ratio / tie-up | `ShiftCtl_SW`, `UnifiedTorque_SW` | Both clutches open, torque zero | `0x19`, RID `0x0304` blocked in `READY` |
| `P2138` | Accelerator pedal position correlation *(illustrative)* | `UnifiedTorque_SW` | Torque zero, limp/inhibit start | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-VCU` | `AirPath_SW`, `UnifiedTorque_SW` | Hold last valid local limit then torque zero on timeout | `0x19`, `0x14` |
| `U0121` | Lost communication with `ECU-CH-ESC` | `UnifiedTorque_SW` | Inhibit shift, conservative torque cap | `0x19` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **AUTOSAR standardises the interface, not the merged arbitration.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow engine torque paths and arbitration objects (`EngTqCrksftMaxFast`, `EngTqCrksftMinFast`, `TrsmTqCluMaxFastReqforShiftIntv`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`) but explicitly does not standardise the internal arbitration behaviour of the powertrain coordinator. `UnifiedTorque_SW` is therefore an OEM-calibrated arbitration function, not an AUTOSAR-provided black box.
2. **FFI and mixed-criticality coexistence are normative safety work, not a compile flag.** [ISO 26262-4:2018](https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf) §6.4.6.4 requires mixed-ASIL elements to be treated at the highest ASIL unless ISO 26262-9:2018 Clause 6 coexistence criteria are met; §6.4.2.2 requires fault handling time intervals and state transitions per safety mechanism. `FfiPartition_SW` and `HWE-PCM-001` carry the MPU, DFA and watchdog evidence obligations for the single HSM/PMIC merge.
3. **Published hybrid/PCM safety concepts use multi-level Continuous Torque Monitoring.** Public engineering literature on hybrid [PCM functional safety](https://saeindia.org/jbframework/uploads/2021/08/A-functional-safety-concept-and-design-method-for-Hybrid-Electric-Vehicle-powertrain-Jaganathan.pdf) and [P2 hybrid e-motor drive safety](https://doi.org/10.4271/2015-01-0261) describes 3-level monitoring (1oo1D) with ASIL decomposition between function and monitoring and torque-distribution plausibility. `UnifiedTorque_SW` mirrors that pattern, but actual level thresholds and FTTI remain OEM HARA data.
4. **Production power electronics contradict mA-class quiescent assumptions.** [Engine-management SBC documentation](https://www.st.com/resource/en/datasheet/l9758.pdf) and [L9788 multifunction IC documentation](https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf) quote 60–140 microamp standby and <= 120 microamp OFF state, while a production 8-cylinder diesel ECU quotes ~5 W without loads and ~140 W with injector/ignition loads at 14 V ([Bosch Motorsport ECU catalogue](https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf), accessed 2026-12-26). Web-evidence gap G-14 is carried into `REQ-PT-PCM-ENV-004` and `STP-PCM-005`.
5. **OBD ownership follows regulation, not packaging convenience.** [UN R154 [2026/1130] §3.10.3 and Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) define the emission control system around the electronic engine management controller and require unencrypted fault codes, readiness and standardised access; [UN R180 OBM proposal §7.8](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf) adds time-resolved NOx and auxiliary signals. A merged PCM can own these obligations without a separate emissions ECU, but a zonal actuator node cannot (web-evidence G-03). Under UN R180 Annex 5 as amended by [Supplement 1 (ECE/TRANS/WP.29/2026/157)](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf), `ECU-PT-PCM` additionally owns the Excess Exhaust Emissions Driver Warning System (EEEDWS) OBM warning/inducement state, including warning delivery to the ADS when an ADS feature is active (`VLP-015` / `VLP-023` handoff); no zonal D1 actuator may assert Annex 5 inducement directly.
6. **UDS `0x27` and `0x29` are distinct in ISO 14229-1:2026.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) §9.4 defines SecurityAccess (seed-and-key) and §9.6 defines Authentication (APCE certificate exchange / ACR challenge-response). `REQ-PT-PCM-SEC-003` and `ObdMon_SW` keep them separate and log security events.
7. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-PCM` as `WEB-A3` / `EDGE-LOCAL` / `AURIX TC4x` / `ASIL-D` / `EDGE`, consistent with `G1`/`G5`, but does not allocate: (a) DFA evidence for the single shared PMIC/clock/HSM; (b) OBD re-homologation scope when merging ECM+TCM; (c) XCP/CCP bench-calibration lockout enforcement; (d) the variant-exclusivity authority contract with standalone `ECM`+`TCM` and `ECU-PT-HCU`. Open calibration items requiring signed OEM/supplier data: fast/slow torque split boundary, CTM pedal divergence and crank-inertia tolerance band, 60 ms FTTI vs published 60 ms / 200 ms / 750 ms examples, shift and clutch fill maps, MPU/QM CPU budgets, watchdog windows, standby/quiescent targets and OBD readiness/IUPR maturity — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018, Road vehicles — Functional safety — Part 4: Product development at the system level — https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
5. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
8. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
9. UNECE, UN Regulation No. 154 [2026/1130], §3.10.3 and Annex C5 — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
10. UNECE, Proposal for UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
11. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
12. SAE India, A functional safety concept and design method for Hybrid Electric Vehicle powertrain (CTM) — https://saeindia.org/jbframework/uploads/2021/08/A-functional-safety-concept-and-design-method-for-Hybrid-Electric-Vehicle-powertrain-Jaganathan.pdf (accessed 2026-12-26)
13. SAE 2015-01-0261, Functional Safety Development of E-motor Drive System for PHEV — https://doi.org/10.4271/2015-01-0261 (accessed 2026-12-26)
14. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
15. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
16. STMicroelectronics, L9758 Automotive multiple supply for engine control — https://www.st.com/resource/en/datasheet/l9758.pdf (accessed 2026-12-26)
17. STMicroelectronics, L9788 Multifunction IC for automotive engine management system — https://www.mouser.com/datasheet/2/389/l9788-2956170.pdf (accessed 2026-12-26)
18. Bosch Motorsport, Printkatalog 2020 (MS 15.1/15.2 diesel ECU envelopes) — https://www.bosch-motorsport.com/media/downloads/catalogs/printkatalog_2020.pdf (accessed 2026-12-26)
