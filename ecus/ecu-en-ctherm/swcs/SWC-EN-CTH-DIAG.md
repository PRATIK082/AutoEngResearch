# SWC-EN-CTH-DIAG

**Parent ECU:** `ECU-EN-CTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

### 6.4 `SWC-EN-CTH-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** owns AUTOSAR Dem/FiM event coordination, Dcm UDS service handling (`0x19`, `0x22`, `0x29`, `0x31`, `0x2E`), freeze-frame provisioning, variant coding and calibration CRC checks, security-event logging and A/B OTA rollback confirmation. QM / SEC with ASIL-B diagnostic interlock *(illustrative)*.

```mermaid
flowchart TD
    TST["Tester over DoCAN or DoIP gateway"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 securityAccessDenied and security log"]
    AUTH -->|"yes"| SVC{"Service ID"}
    SVC -->|"0x19"| DEM["Dem event status and freeze frame"]
    SVC -->|"0x22"| DID["Read DID: cabin_t ptc_i hp_mode variant_code"]
    SVC -->|"0x2E"| WR["Write variant coding with CRC check"]
    SVC -->|"0x31"| RID["RoutineControl bounded actuator test"]
    RID --> INT{"SWC-EN-CTH-SAFE interlocks OK"}
    INT -->|"no"| REJ["Reject routine and latch diagnostic event"]
    INT -->|"yes"| RUN["Execute bounded test and restore safe state"]
    WR --> CRC["Recompute config CRC and monotonic version"]
    CRC -->|"invalid"| SAFE["Force PTC safe ceiling and config DTC"]
    DEM --> LOG["Diagnostic event memory and NvM"]
```

```mermaid
stateDiagram-v2
    [*] --> DEF_SESS
    state "DEFAULT: no actuator routines" as DEF_SESS
    state "EXTENDED: DID and DTC reads" as EXTENDED
    state "AUTHENTICATED: 0x29 passed" as AUTHENTICATED
    state "ROUTINE_ACTIVE: bounded 0x31 test" as ROUTINE_ACTIVE
    state "SECURITY_LOCK: failed auth limit" as SECURITY_LOCK
    DEF_SESS --> EXTENDED: "0x10 DiagnosticSessionControl"
    EXTENDED --> AUTHENTICATED: "0x29 Authentication OK"
    AUTHENTICATED --> SECURITY_LOCK: "auth_failures >= limit"
    AUTHENTICATED --> ROUTINE_ACTIVE: "0x31 start AND SAFE_interlocks_OK"
    ROUTINE_ACTIVE --> AUTHENTICATED: "routine_complete AND safe_state_restored"
    ROUTINE_ACTIVE --> DEF_SESS: "safety_fault OR session_timeout"
    SECURITY_LOCK --> DEF_SESS: "power_cycle OR lock_timer_expiry"
    EXTENDED --> DEF_SESS: "S3Server timeout"
```

| Aspect | Design |
|---|---|
| Inputs | UDS requests from Dcm, Dem event status, freeze-frame data from SAFE/PTC/CEIL, NvM config items, HSM authentication result |
| Outputs | UDS responses/NRCs, Dem_SetEventStatus calls, safe-ceiling request on invalid config, security-event log |
| Scheduling | Event-driven on diagnostic OS task *(illustrative)*; routine actuation gated by 10 ms safety supervision |
| Calibration | DID/RID numeric mapping, auth rate-limit window, freeze-frame DID set, config CRC polynomial/version *(illustrative)* |
| Failure modes / DTC | Config CRC fault, diagnostic bypass attempt, NvM write failure, authentication failure → `DTC-EN-CTH-08..10` *(illustrative)*; UDS `0x19`, `0x22`, `0x29`, `0x31`, `0x2E` |

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, thresholds and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-CTH-01` | PTC overtemperature / case temp above cut-off *(illustrative)* | `SWC-EN-CTH-SAFE` | PTC stages off, cut-out asserted, compressor limit 0 | `0x19` + freeze frame `F1A1` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-02` | PTC overcurrent or eFuse channel trip | `SWC-EN-CTH-SAFE` / `ECU-EN-EFUSE` | Latch-off stage, cut-out asserted | `0x19`, `0x22` DID `F1A1` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-03` | Stuck relay / commanded-off current still present | `SWC-EN-CTH-SAFE` | Hardwired cut-out, recovery blocked until key cycle | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-04` | Sensor plausibility / open / short / coolant-flow loss | `SWC-EN-CTH-SAFE` | Derate then PTC off; heat-pump request zeroed | `0x19`, `0x22` DID `F1A2` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-05` | LIN blower / flap timeout or stall | `SWC-EN-CTH-CEIL` | Fallback ventilation / defrost flap default | `0x19`, `0x31` actuator test | QM |
| `DTC-EN-CTH-06` | `ptc_duty_ceiling` E2E CRC or counter error | `SWC-EN-CTH-PTC` | Use locally stored safe ceiling *(assumption)* | `0x19`, `0x22` DID `F1A3` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-07` | `hp_mode_ack` timeout or refrigerant pressure conflict | `SWC-EN-CTH-PTC` / `SWC-EN-CTH-SAFE` | Compressor limit 0, PTC-only or safe state | `0x19`, `0x22` DID `F1A4` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-08` | Variant coding / calibration CRC invalid or downgraded | `SWC-EN-CTH-DIAG` | PTC disabled, safe cooling ceiling | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-CTH-09` | Diagnostic authentication failure / routine bypass attempt | `SWC-EN-CTH-DIAG` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x19` | SEC |
| `DTC-EN-CTH-10` | Hardware cut-out feedback mismatch | `SWC-EN-CTH-SAFE` | Safe state and Dem freeze frame | `0x19` | ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)* for heater stuck-on; (2) actual PTC power stages, stage count, HV vs LV heater topology and `ECU-EN-EFUSE` channel allocation *(assumption)*; (3) ISO 16750-4 climatic code for HVAC-plenum mounting *(assumption)*; (4) `ECU-EN-TSUP` priority order and 65 °C coolant derate point, flagged as *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); (5) E2E profile, DataIDs and SecOC freshness values for `ZCU-FL` CAN FD frames *(illustrative)*; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Role boundary versus production integrated thermal management.** The D6 web evidence documents production integrated thermal management coupling a refrigerant loop (electric compressor, expansion valves, chiller, water-cooled condenser) with coolant loops through multi-port valves, with published prototype figures of ≈11 kW cooling / ≈16 kW heating for an R290 heat-pump module and 2.5 L/min as a balanced battery-loop operating point ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md), accessed 2026-12-26). This supports splitting refrigerant compressor ownership into `ECU-EN-HEAT` (`ZCU-FR`) and cabin PTC/airflow ownership into `ECU-EN-CTHERM` (`ZCU-FL`), as done here, but the title "Heat-Pump Control ECU" is broader than the 01c catalogue row "Cabin Thermal / PTC Heater ECU". Auditors must not credit `ECU-EN-CTHERM` with the compressor inverter safety case; it only issues mode/RPM-limit requests.
2. **Scope of ISO 26262.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) explicitly excludes hazards of electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and release of energy **unless directly caused by malfunctioning E/E behaviour**. A PTC heater fire caused by an E/E stuck-driver fault is therefore in scope as an E/E malfunction safety goal, whereas passive material flammability or coolant chemistry hazards belong to other standards. This dossier states the safety goal in E/E malfunction terms and leaves thermal-runaway chemistry to `ECU-EN-BTHERM` / `ECU-PT-BMS`.
3. **ASIL-B allocation and hardware cut-out.** The ASIL-B / FTTI < 100 ms values are *(illustrative)* and not derived from a completed OEM HARA. A calibrated heater can create a hazard faster than a 100 ms software loop; hence the dossier places a < 20 ms *(illustrative)* independent hardware cut-out at the G2 zone boundary and uses dual-inverted software enable storage, consistent with hardware safety-measure practice in [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) (accessed 2026-12-26). This split must be verified with the actual PTC time constant during `HWE`/`SYS.2`.
4. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) states that E2E profiles do **not** guarantee data actuality and that the library cannot call Dem/DET; the caller SWC must perform error handling and reporting. Accordingly `SWC-EN-CTH-PTC` and `SWC-EN-CTH-SAFE` implement timeout supervision and Dem reporting rather than relying on E2E CRC alone.
5. **Priority and derate calibration gap.** *G-D6-07* in the D6 web evidence flags that the priority order battery > HV electronics > cabin > solar and 65 °C coolant derate *(assumption)* / *(illustrative)* are mode-, refrigerant- and cell-chemistry-dependent; in cold soak, battery heating may outrank cabin heating. `ECU-EN-CTHERM` therefore treats the ceiling from `ECU-EN-TSUP` as an authoritative input with a locally stored conservative fallback rather than hard-coding a priority order, and requires local actuator fallback when SOME/IP arbitration is unavailable.
6. **EMC and environmental qualification.** [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) (accessed 2026-12-26) 06 series Supplement 3 specifies charging-harness layout for EMC testing, and [UN R10 07 series Amend 4](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26) incorporates the 07 series into the consolidated text; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) and [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) (accessed 2026-12-26) define electrical loads and climatic codes respectively. PTC PWM switching is a credible conducted-emission source, so UN R10 qualification must include heater-active modes, not only standby.

---
`ECU-EN-CTHERM` thermal arbitration and preconditioning logic respond to `G4-005`, `G4-006`, `G4-022`, `G2-013` and `G4-027` on model fidelity, derating and coupled thermal control.

## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level (TSR and technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level (hardware safety mechanisms): https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-6:2018 — Product development at the software level (SSR, software architectural design, unit verification): https://www.iso.org/standard/68388.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (criteria for coexistence of elements): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of RTE Software: https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10 — 06 series Amendment 3 (electromagnetic compatibility, charging-harness test layout): https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- UN Regulation No. 10 — 07 series Amendment 4 consolidated text: https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS) — Part 1: Application layer: https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
