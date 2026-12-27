# SWC-EN-TSUP-DIAG

**Parent ECU:** `ECU-EN-TSUP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

### 6.4 `SWC-EN-TSUP-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** owns Dem/FiM reporting, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x2E` handling, authentication rate limiting and CRC-checked priority/derate calibration storage; never bypasses derate limits. AUTOSAR AP QM + SEC partition *(illustrative)*. **Interface contract:** Dcm callbacks over DoIP, Dem event IDs, NvM blocks with CRC and monotonic version, HSM challenge-response.

```mermaid
flowchart TD
    REQ["UDS request"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC or DID snapshot"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event log"]
    AUTH -->|"yes"| INTERLOCK{"No active thermal conflict"}
    INTERLOCK -->|"no"| NRC
    INTERLOCK -->|"yes"| FWD["Forward bounded test or CRC-checked calibration via RTE"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> RESP["Dcm response"]
    NRC --> RESP
    FWD --> RESP
    LEG --> RESP
```

```mermaid
flowchart TD
    BOOT["NvM priority and derate tables load"] --> CRC{"CRC and variant match"}
    CRC -->|"no"| FAIL["config DTC arbitration_valid false conservative ceilings"]
    CRC -->|"yes"| RX{"UN R156 RXSWIN verified and not downgraded"}
    RX -->|"no"| FAIL
    RX -->|"yes"| OK["Publish calibration to ARB and DER"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm over DoIP"
    participant DIAG as "SWC-EN-TSUP-DIAG"
    participant HSM as "HSM challenge response"
    participant ARB as "SWC-EN-TSUP-ARB"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIAG: "Authenticate"
    DIAG->>HSM: "Verify challenge response"
    HSM-->>DIAG: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 bounded arbitration self-test"
        DCM->>DIAG: "Routine start with actuators isolated"
        DIAG->>ARB: "Interlock-checked test vector"
        ARB-->>DIAG: "Priority and ceiling result"
        DIAG-->>DCM: "Routine result"
    else "failed"
        DIAG-->>DCM: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, priority tables and derate points below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-TSUP-01` | Conflicting thermal demands or valve/refrigerant mode contradiction | `SWC-EN-TSUP-ARB` | Single conservative branch demand, `loop_priority` battery protection | `0x19`, `0x22` DID `F5A1` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-02` | Capacity estimate invalid / sensor plausibility discrepancy | `SWC-EN-TSUP-CAP` | `capacity_valid = FALSE`, conservative derate ceilings | `0x19`, `0x22` DID `F5A2` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-03` | `coolant_flow_valid = FALSE` or compressor acknowledgement timeout | `SWC-EN-TSUP-CAP` | Conservative ceilings and local actuator fallback | `0x19`, `0x22` DID `F5A3` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-04` | SOME/IP / CAN FD E2E CRC, counter or timeout error | `SWC-EN-TSUP-ARB` / `DERATE` | Exclude stale demand, `arbitration_valid = FALSE` if persistent | `0x19`, `0x22` DID `F5A4` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-05` | `ECU-EN-PWR` `shed_level` loss or mapping error | `SWC-EN-TSUP-DERATE` | Apply conservative parked ceiling | `0x19`, `0x22` DID `F5A4` | QM / ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-06` | Priority/derate calibration CRC invalid or RXSWIN downgrade | `SWC-EN-TSUP-DIAG` | Disable permissive ceilings, authorize local fallback | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-07` | Diagnostic authentication failure / calibration bypass attempt | `SWC-EN-TSUP-DIAG` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-TSUP-08` | gPTP timebase fault affecting freshness validation | `SWC-EN-TSUP-CAP` | Exclude timestamped telemetry, conservative ceilings | `0x19`, `0x22` DID `F5A3` | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-09` | HPC partition reset or crash during active arbitration | `SWC-EN-TSUP-DERATE` | Output inactive; zones hold last valid conservative local fallback | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-TSUP-10` | Ceiling oscillation or repeated hysteresis boundary crossings | `SWC-EN-TSUP-DERATE` | Latch widened hysteresis band *(assumption)* until key cycle | `0x19`, `0x31` arbitration self-test | QM / ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA/TARA to confirm ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)*; (2) variant-specific priority tables, capacity coefficient sets and derate hysteresis flagged *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); (3) coolant mixture, refrigerant type and 65 °C derate point *(illustrative)*; (4) SOME/IP service IDs, E2E profiles, DataIDs and SecOC freshness values *(illustrative)*; (5) `ECU-EN-PWR` shed-level mapping and critical battery-protection exemption; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Arbitration topology is supported, universal priority is not.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) documents production/near-production ITMS coupling refrigerant and coolant loops through multi-port valves (including a 14-way valve study), R290 prototype figures of ≈11 kW cooling / ≈16 kW heating, CO2 valve/compressor coordination improving COP by up to 10%, and battery-loop flow comparisons with 2.5 L/min as a balanced point ([14-way valve ITMS](https://www.mdpi.com/1996-1073/17/22/5729), [CO2 HP study](https://www.sciencedirect.com/science/article/pii/S0196890424002401), [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955), accessed 2026-12-26). *G-D6-07* explicitly flags that 01c's battery > HV electronics > cabin > solar priority and 65 °C derate point are *(assumption)* / *(illustrative)* and mode-dependent: in cold soak, battery heating may outrank cabin heating. Section 6.1 therefore uses a calibrated mode-dependent table with G1/G4 hard constraints rather than a fixed global order.
2. **Distributed autonomy is mandatory.** Because multi-port valve contention can isolate a critical cooling branch if HPC arbitration stalls, [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) requires local actuator fallback when SOME/IP arbitration is unavailable. Section 1.2 and `REQ-EN-TSUP-SAF-02` place that fallback in `ECU-EN-COOLP` / `ECU-EN-CTHERM` / `ECU-EN-HEAT` and make `arbitration_valid = FALSE` an explicit output.
3. **ISO 26262 scope and G3 placement.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes fire, heat and energy-release hazards unless directly caused by malfunctioning E/E behaviour. An E/E arbitration fault that denies battery cooling is in scope, whereas passive coolant or refrigerant chemistry hazards belong to other standards. The G3 HPC partition cannot replace G1/G4 independent thermal and HV safety; §3.3 and §3.7 enforce this boundary.
4. **SOTIF consideration for capacity estimation.** [ISO 21448:2022](https://www.iso.org/standard/89949.html) (accessed 2026-12-26) addresses hazards from insufficient specification or performance limitations of intended functionality without fault. `SWC-EN-TSUP-CAP` estimates heat-rejection capacity from imperfect sensors and models; if predictive thermal control is used, SOTIF analysis must cover estimation-insufficiency scenarios (e.g. low-flow misclassification or unexpected ambient/altitude conditions), marked as *(assumption)* until the algorithm is specified.
5. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET; `SWC-EN-TSUP-ARB` and `SWC-EN-TSUP-DERATE` implement freshness checks, conservative fallbacks and Dem reporting explicitly.
6. **EMC and software-update scope.** UN R10 07 series (EUR-Lex 2026/2583) charging-mode grid coupling and radiated immunity must be qualified with heat-pump and charging modes active ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26). Priority/derate calibration changes are software updates under UN R156 01 series and require RXSWIN-bound regression over the full thermal mode matrix.

---

## References

- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (coexistence criteria): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/89949.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 13400 — Diagnostic communication over Internet Protocol (DoIP): https://www.iso.org/standard/86186.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- Public integrated thermal management study with 14-way valve — https://www.mdpi.com/1996-1073/17/22/5729 (accessed 2026-12-26)
- Public SAE integrated thermal management review — https://saemobilus.sae.org/papers/review-integrated-thermal-management-systems-electric-vehicles-2024-28-0227 (accessed 2026-12-26)
- Public R290 heat-pump / battery thermal management flow study — https://www.sciencedirect.com/science/article/pii/S0017931024009955 (accessed 2026-12-26)
- Public CO2 heat-pump coordinated valve/compressor study — https://www.sciencedirect.com/science/article/pii/S0196890424002401 (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)
