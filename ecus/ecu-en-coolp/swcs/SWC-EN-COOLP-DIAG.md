# SWC-EN-COOLP-DIAG

**Parent ECU:** `ECU-EN-COOLP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

### 6.4 `SWC-EN-COOLP-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** owns Dem/FiM reporting, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x2E` handling, authentication rate limiting, and CRC-checked flow-map/teaching storage. AUTOSAR CP QM + SEC partition *(illustrative)*. **Interface contract:** Dcm callbacks, Dem events, NvM CRC blocks, HSM challenge-response; forwards interlock-checked service requests only via RTE to peer SWCs.

```mermaid
flowchart TD
    REQ["UDS request"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC or DID snapshot"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event"]
    AUTH -->|"yes"| INTERLOCK{"No thermal demand and flow safe"}
    INTERLOCK -->|"no"| NRC
    INTERLOCK -->|"yes"| FWD["Forward bounded routine via RTE"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> RESP["Dcm response"]
    NRC --> RESP
    FWD --> RESP
    LEG --> RESP
```

```mermaid
flowchart TD
    BOOT["NvM flow map and teaching load"] --> CRC{"CRC and monotonic version valid"}
    CRC -->|"no"| FAIL["Set config DTC disable adaptive map safe valve default"]
    CRC -->|"yes"| RX{"UN R156 RXSWIN verified and not downgraded"}
    RX -->|"no"| FAIL
    RX -->|"yes"| OK["Publish calibrated flow map and end-stops"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm and UDS"
    participant DIAG as "SWC-EN-COOLP-DIAG"
    participant HSM as "HSM challenge response"
    participant VALVE as "SWC-EN-COOLP-VALVE"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIAG: "Authenticate"
    DIAG->>HSM: "Verify challenge response"
    HSM-->>DIAG: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 Valve end-stop check"
        DCM->>DIAG: "Routine start"
        DIAG->>VALVE: "Interlock-checked bounded sweep"
        VALVE-->>DIAG: "End-stop result"
        DIAG-->>DCM: "Routine result"
    else "failed"
        DIAG-->>DCM: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, flow thresholds and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-COOLP-01` | Pump stall / motor overcurrent / driver fault | `SWC-EN-COOLP-PWM` | Pump duty 0, valve safe default, Dem freeze frame | `0x19`, `0x22` DID `F3A1` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-02` | Valve end-stop mismatch / actuator stall | `SWC-EN-COOLP-VALVE` | Move to safe default, latch fault | `0x19`, `0x31` valve test | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-03` | Flow loss / air-lock / blocked loop (high duty, near-zero flow) | `SWC-EN-COOLP-FLOW` | `coolant_flow_valid = FALSE`, pump 0, notify `ECU-EN-BTHERM` | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-04` | Flow sensor or inlet/outlet NTC open / short / drift | `SWC-EN-COOLP-FLOW` | Derate then invalidate `coolant_flow`, safe default | `0x19`, `0x22` DID `F3A2` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-05` | LIN pump/valve timeout or response error | `SWC-EN-COOLP-PWM` / `VALVE` | Pump 0, valve safe default | `0x19`, `0x31` actuator test | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-06` | `flow_req` / `valve_req` E2E CRC or counter error | `SWC-EN-COOLP-FLOW` | Local last-valid-demand fallback with conservative ceiling | `0x19`, `0x22` DID `F3A3` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-07` | `ECU-EN-EFUSE` pump feed trip | `SWC-EN-COOLP-PWM` | Pump disabled, branch fault reported | `0x19` | QM / ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-08` | Flow map / end-stop CRC invalid or RXSWIN downgrade | `SWC-EN-COOLP-DIAG` | Adaptive map disabled, safe valve default | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-COOLP-09` | Diagnostic authentication failure / teaching bypass attempt | `SWC-EN-COOLP-DIAG` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-COOLP-10` | Pump thermal derate or dry-run detected | `SWC-EN-COOLP-PWM` / `FLOW` | Duty ceiling reduced then pump off | `0x19`, `0x22` DID `F3A4` | ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-B *(illustrative)* and FTTI < 100 ms *(illustrative)*; (2) pump and valve supplier interface (PWM vs LIN), flow sensor type (Hall vs differential pressure) and pump flow map *(assumption)*; (3) local fallback demand ceiling and sensor plausibility deadbands *(assumption)*; (4) `ECU-EN-TSUP` priority order and 65 °C coolant derate point, flagged *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); (5) E2E profile, DataIDs and SecOC freshness values *(illustrative)*; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Local loop closure matches production actuator architecture.** Representative 12 V electric coolant pumps provide precise PWM or LIN speed control, integrated diagnostics and 1000–1200 L/h flow at 0.94–1.7 bar with 50/50 water-glycol medium and IPX7/IPX9K protection ([public electric cooling pump datasheet](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf), accessed 2026-12-26; [public PCE2-XL datasheet](https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pce-039202453g/pce-039202453g.pdf), accessed 2026-12-26). Public HIL thermal-management work demonstrates PWM pump drive, Hall-effect flow sensor and NTC coolant temperature measurement closed around a microcontroller ([HIL closed-loop TMS study](https://www.mdpi.com/2076-3417/16/21/10892), accessed 2026-12-26). This confirms the local closure in §1.1 and §1.2, while the pump ratings are representative, not vehicle requirements.
2. **Valve contention is a system-level reality, not a local optimization.** *G-D6-07* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) documents integrated thermal management with multi-way valves coupling battery, motor/inverter and cabin loops, and reports 1.5 / 2.5 / 3.5 L/min battery-loop flow comparisons with 2.5 L/min as a balanced operating point in the studied case. Hence `ECU-EN-COOLP` consumes `ECU-EN-TSUP` arbitration and retains a local fallback rather than deciding cross-loop priority itself, and no universal target flow is hard-coded.
3. **Safety ownership boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes electric shock, fire, smoke, heat and energy-release hazards unless directly caused by malfunctioning E/E behaviour. A coolant-pump E/E stall that causes battery overheating is in the ISO 26262 safety argument, whereas coolant chemistry and passive leak consequences remain with battery/thermal electrical-safety standards. Independent G1/G4 thermal trip stays with `ECU-EN-BTHERM` and `ECU-PT-BMS`; `ECU-EN-COOLP` is not credited with it.
4. **Flow sensing and estimator limits.** A differential-pressure or Hall flow sensor can fail silently in a stuck-high or offset mode. §3.3 therefore forbids treating a single sensor as authoritative and requires cross-check against pump duty/current and inlet/outlet `ΔT`; the estimator coefficients and deadbands remain *(assumption)* pending rig characterization.
5. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET; `SWC-EN-COOLP-FLOW` implements timeout supervision and Dem reporting explicitly.
6. **EMC with PWM active.** UN R10 07 series (EUR-Lex 2026/2583) charging-mode grid coupling and 2–6 GHz radiated immunity ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26) must be qualified with the pump switching at representative duty, because pump PWM is a conducted-emission source on the 12 V harness shared with sensitive zone sensors.

---

## References

- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (coexistence criteria): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- Public electric coolant pump datasheet — 12 V PWM/LIN speed control, 1200 L/h at 1.7 bar, 50/50 water-glycol, integrated diagnostics: https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pde-039202500h/pde-039202500h.pdf (accessed 2026-12-26)
- Public PCE2-XL electric coolant pump datasheet — 12 V PWM, 1000 L/h at 0.94 bar, integrated fault diagnosis: https://www.bosch-ibusiness.com/en-2/products/product-categories/auxiliary-pumps-and-valves/pce-039202453g/pce-039202453g.pdf (accessed 2026-12-26)
- Public HIL implementation and validation of a closed-loop EV thermal management system (PWM pump, Hall flow sensor, NTC): https://www.mdpi.com/2076-3417/16/21/10892 (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)
