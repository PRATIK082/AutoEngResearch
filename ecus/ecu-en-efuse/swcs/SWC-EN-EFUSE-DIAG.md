# SWC-EN-EFUSE-DIAG

**Parent ECU:** `ECU-EN-EFUSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

### 6.4 `SWC-EN-EFUSE-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** manages Dem/FiM event reporting, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x2E` handling, authentication rate limiting and NvM configuration CRC. AUTOSAR CP QM + SEC partition *(illustrative)*. **Interface contract:** Dcm callbacks, Dem event IDs, NvM block CRC, HSM challenge-response for `0x29`; never writes switch commands directly.

```mermaid
flowchart TD
    REQ["UDS request from Dcm"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC or DID snapshot"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event log"]
    AUTH -->|"yes"| INTERLOCK{"Channel safe interlocks OK"}
    INTERLOCK -->|"no"| NRC
    INTERLOCK -->|"yes"| ROUTE["Forward via RTE to CH or LIM"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> OUT["Dcm response"]
    NRC --> OUT
    ROUTE --> OUT
    LEG --> OUT
```

```mermaid
flowchart TD
    BOOT["NvM curve and zone_id load"] --> CRC{"CRC and monotonic version valid"}
    CRC -->|"no"| FAIL["Set config DTC and disable non-critical channels"]
    CRC -->|"yes"| RXSWIN{"UN R156 RXSWIN verified and not downgraded"}
    RXSWIN -->|"no"| FAIL
    RXSWIN -->|"yes"| OK["Publish calibrated curve set"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm and UDS"
    participant DIAG as "SWC-EN-EFUSE-DIAG"
    participant HSM as "HSM challenge response"
    participant CH as "SWC-EN-EFUSE-CH"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIAG: "Authenticate service"
    DIAG->>HSM: "Verify challenge response"
    HSM-->>DIAG: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 RoutineControl channel self-test"
        DCM->>DIAG: "Routine start"
        DIAG->>CH: "Interlock-checked bounded test request"
        CH-->>DIAG: "Test result and trip status"
        DIAG-->>DCM: "Routine result"
    else "failed"
        DIAG-->>DCM: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, currents and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-EFUSE-01` | Channel overcurrent / I2t energy threshold exceeded | `SWC-EN-EFUSE-CH` | Latch channel OFF, Dem freeze frame (`ch_id`, `i_out`, `I2t_energy`) | `0x19`, `0x22` DID `F2A1` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-02` | Short-to-ground / short-to-battery on branch | `SWC-EN-EFUSE-CH` | Fast hardware trip, upstream discrimination preserved | `0x19`, `0x22` DID `F2A1` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-03` | Stuck-on switch: commanded OFF with current present | `SWC-EN-EFUSE-CH` | Independent safe enable deasserted, latch-off, key-cycle recovery | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-04` | Open load / branch wire break | `SWC-EN-EFUSE-CH` | Channel reported open; comfort loads inhibited | `0x19`, `0x22` DID `F2A2` | QM |
| `DTC-EN-EFUSE-05` | Switch overtemperature / SOA derate active | `SWC-EN-EFUSE-LIM` | Current limit derate then thermal shutdown | `0x19`, `0x22` DID `F2A3` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-06` | SPI communication loss or CRC error to eFuse array | `SWC-EN-EFUSE-CH` | ASIL-B channels OFF, safe enable deasserted | `0x19`, `0x31` SPI loopback test | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-07` | `shed_req` E2E CRC, counter or timeout error | `SWC-EN-EFUSE-COORD` | Apply local conservative shed table | `0x19`, `0x22` DID `F2A4` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-08` | I2t curve / zone_id CRC invalid or RXSWIN downgrade | `SWC-EN-EFUSE-DIAG` | Non-critical channels OFF, safe default curve | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-09` | Diagnostic authentication failure / routine bypass attempt | `SWC-EN-EFUSE-DIAG` | NRC `0x33`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-EFUSE-10` | Capacitive charging timeout | `SWC-EN-EFUSE-LIM` | Abort charge, latch channel OFF | `0x19`, `0x31` inrush test | QM / ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-B *(illustrative)* and FTTI < 20 ms *(illustrative)*; (2) four-zone channel inventory, wire gauges and selective coordination curves *(assumption)*; (3) low-power idle channel list and wake thresholds *(assumption)*; (4) E2E profile, DataIDs and SecOC freshness values *(illustrative)*; (5) `ECU-EN-PWR` shed-level definition and critical-feed whitelist; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **I2t wire protection and capacitive inrush are production-real, not invented.** Public zonal eFuse application notes document configurable time-current profiles with nominal current and shutoff energy trigger over SPI, digital I2t wire protection, dedicated capacitive-load charging modes, resettable latch-off/auto-retry, ASIL-B development and low-power idle currents below 10 µA per channel ([I2t protection in zonal eFuses](https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf), accessed 2026-12-26; [zonal eFuse architecture article](https://www.ti.com/lit/ta/ssztd31/ssztd31.pdf), accessed 2026-12-26; [high-side switches for zonal automotive](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444), accessed 2026-12-26). This validates the `ECU-EN-EFUSE` functional boundary and the two-parameter I2t abstraction used in §6.1.
2. **Quiescent figures must be re-baselined at vehicle level.** *G-D6-08* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) notes that the 01c per-ECU quiescent budgets (< 0.02–0.5 W *(assumption)*) lack a vehicle-level target, while public rest-state monitoring uses an ≈80 mA standby threshold with staged terminal shut-off. A per-channel < 10 µA idle figure cannot be multiplied into a vehicle budget without the full channel count and always-on feed list; §3.8 therefore cites the channel figure only and leaves the vehicle target open.
3. **I2t is harness-specific.** Example curves in public power-distribution guidance (e.g. `I2t = 500 A²·s` and millisecond-to-second discrimination windows) are reference examples, not vehicle requirements ([smart power distribution whitepaper](https://www.ti.com/lit/wp/slyy246/slyy246.pdf), accessed 2026-12-26). Every numeric channel limit in §1.2 is marked *(illustrative)* and must be derived from the actual wire cross-section, routing temperature and upstream source impedance before `HWE` sign-off.
4. **Software cannot own the fast FTTI.** ISO 26262-3:2018 scope and ISO 26262-5:2018 hardware safety-measure practice ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26) require the short-circuit trip to reside in the switch hardware and independent safe-enable path; a 5 ms *(illustrative)* software task plus CAN FD arbitration cannot guarantee a < 20 ms *(illustrative)* reaction. The dossier therefore credits hardware for FTTI and uses software for supervision, discrimination calibration and diagnostics.
5. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET; `SWC-EN-EFUSE-COORD` implements timeout supervision and Dem reporting explicitly.
6. **Environmental and EMC scope.** ISO 16750-2:2023 code A (6–16 V, 18 V / 60 min) and UN R10 07 series (EUR-Lex 2026/2583) charging-mode grid coupling ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26) must be qualified with switched-load and inductive inrush active, not only in standby.

---

- **Vehicle-level failure-point handoff (`VLP-003`, `VLP-005`, `VLP-016` (P0-5 / P1-2)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), interlocked zone-rail recovery and peer-reassignment exclusion must hold through LV sag and post-impact supply collapse; independent hard-wired crash-to-HV-isolation supply remains to be proven *(residual vehicle-level proof item)*.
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
- Public zonal eFuse application note — I2t protection in zonal eFuses: https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf (accessed 2026-12-26)
- Public zonal eFuse architecture article — software-configurable time-current profiles and capacitive charging: https://www.ti.com/lit/ta/ssztd31/ssztd31.pdf (accessed 2026-12-26)
- Public high-side switch catalogue — integrated I2t, ASIL-B development, < 10 µA/channel low-power mode: https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444 (accessed 2026-12-26)
- Public smart power distribution whitepaper — selective coordination and time-current curves: https://www.ti.com/lit/wp/slyy246/slyy246.pdf (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)
