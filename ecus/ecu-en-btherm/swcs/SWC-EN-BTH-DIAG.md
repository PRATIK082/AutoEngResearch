# SWC-EN-BTH-DIAG

**Parent ECU:** `ECU-EN-BTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-btherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md).

### 6.4 `SWC-EN-BTH-DIAG` — Diagnostics, UDS/Dem, SecOC & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, SecOC/E2E fault aggregation, SOME/IP advisory translation and authenticated calibration storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Diagnostics/Com SWC interfacing Dem, Dcm, E2EXf, SecOC and SOME/IP gateway.  
**Interface contract:** consumes E2E/SecOC error states, advisory timeouts and CRC checks; provides Dem event reports, DID/RID handlers and authenticated calibration buffers to `SWC-EN-BTH-PRECURSOR` and `-LOOP`.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PDU["CAN FD and DoIP diagnostic PDU"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E calibration write"]
    DCM --> RID["0x31 RoutineControl pump valve test"]
    E2E["E2EXf and SecOC error status"] --> AGG["Fault aggregator and debounce"]
    SOME["SOME/IP advisory translation"] --> AGG
    CRC["Monotonic calibration CRC check"] --> AGG
    AGG --> DEM["Dem event memory and freeze frame"]
    DEM --> DCM
    DID --> CFG["Authenticated config store"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or network event"] --> B{"UDS write or RID request?"}
    B -->|"yes"| C{"0x29 or 0x27 authentication passed?"}
    C -->|"no"| D["UDS NRC 0x33 and security event"]
    C -->|"yes"| E{"CRC and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-BTH-07"]
    E -->|"yes"| G["Apply calibration or run RID"]
    B -->|"no"| H{"E2E SecOC CRC or advisory timeout?"}
    H -->|"yes"| I["Report Dem event and safe cooling flag"]
    H -->|"no"| J["Update DID snapshot and continue"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "Dcm and Dem"
    participant DIAG as "SWC-EN-BTH-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Seed and authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and DID snapshot"
    DIAG-->>DCM: "cell_t_max dT/dt coolant_flow prec_level"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E precursor calibration write"
    DIAG->>CFG: "Check CRC and monotonic version"
    alt "CRC valid"
        CFG-->>DIAG: "Stored and checksum confirmed"
        DCM-->>TST: "Positive response"
    else "CRC invalid or downgrade"
        DIAG->>DCM: "Reject and report DTC-EN-BTH-07"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, E2E/SecOC error statuses, SOME/IP advisory timeouts, calibration CRC/version.
- **Outputs:** Dem events and freeze frames, DID values, RID actuation results, authenticated calibration buffers.
- **Scheduling:** event-driven diagnostic tasks plus 100 ms *(illustrative)* cyclic DID snapshot refresh.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-06` (E2E/SecOC loss), `DTC-EN-BTH-07` (config CRC invalid), `DTC-EN-BTH-08` (HPC advisory loss). UDS `0x27` SecurityAccess and `0x29` Authentication per ISO 14229-1:2026 are distinct mechanisms; `0x29` is preferred for authenticated diagnostic access.

### 6.5 SWE.4 code-level safety pattern (ASIL-D precursor escalation guard)

Static allocation, dual-inverted safety storage, E2E-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-BTH-002`, illustrative). The `BTH_ISO_MIN_OHM_PER_V` constant maps to the [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) / [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) 100 Ohm/V DC floor (accessed 2026-12-26); the rise-rate and temperature thresholds are *(assumption)*:

```c
/* SWE.4: ECU-EN-BTHERM dual-inverted precursor escalation guard (illustrative) */
#include "En_BthTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define BTH_ISO_MIN_OHM_PER_V 100U /* ISO 6469-3 / UN R100 DC floor */
#define BTH_LEVEL2_RATE_RAW   40U  /* (assumption) C per minute scaled */

static uint16 bth_enable_a;        /* 0x5A5AU = cooling control permitted */
static uint16 bth_enable_b;        /* 0xA5A5U = dual-inverted */
static uint32 bth_fault_latch;

Std_ReturnType En_Bth_CheckPrecursor(const uint8 *p_payload, uint16 payload_len,
                                     uint16 cell_rate_raw, uint16 flow_raw,
                                     uint16 iso_ohm_per_v, uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    bth_enable_a = 0U;
    bth_enable_b = 0xFFFFU;         /* default safe: escalation path enabled */
    if ((p_payload == NULL_PTR) || (payload_len != BTH_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U)) {
        bth_fault_latch |= BTH_F_CONFIG_OR_E2E;
        (void)Dem_SetEventStatus(BTH_DTC_CONFIG, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Bth_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) ||
        (flow_raw == 0U) ||
        (iso_ohm_per_v < BTH_ISO_MIN_OHM_PER_V)) {
        bth_fault_latch |= BTH_F_ENVELOPE;
        (void)Dem_SetEventStatus(BTH_DTC_FLOW_OR_ISO, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if (cell_rate_raw >= BTH_LEVEL2_RATE_RAW) {
        bth_fault_latch |= BTH_F_LEVEL2;
        (void)Dem_SetEventStatus(BTH_DTC_LEVEL2, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;            /* leave enables in safe state */
    }
    bth_fault_latch = 0U;
    bth_enable_a = 0x5A5AU;         /* dual-inverted safety storage */
    bth_enable_b = (uint16)(~bth_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-BTH-01` | Thermal-runaway precursor Level 1 | `PRECURSOR`, `DERATE` | Cell temp, rise-rate and voltage-drop thresholds per [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 *(illustrative thresholds)* | Maximum battery cooling and power derate | `0x19`, `0x22` `prec_level`, `cell_t_max` |
| `DTC-EN-BTH-02` | Thermal-runaway precursor Level 2 escalation | `PRECURSOR` | Escalating rate or temperature debounce | Hard-wired thermal event to `ECU-SY-SAFE`, HV contactors open | `0x19` freeze frame, `0x22` `cell_tr_rate` |
| `DTC-EN-BTH-03` | Coolant leak, flow loss or pump stall | `LOOP`, `DERATE` | Flow floor and pump-curve plausibility *(illustrative)* | Max cooling demand, derate, isolation check | `0x19`, `0x22` `coolant_flow`, `0x31` pump test |
| `DTC-EN-BTH-04` | Multi-port valve end-stop or actuator mismatch | `LOOP` | Command/feedback comparison | Hold safe valve position and derate | `0x19`, `0x22` `valve_pos`, `0x31` valve test |
| `DTC-EN-BTH-05` | Coolant temperature or BMS sensor plausibility fault | `PRECURSOR` | Dual ADC and cross-signal plausibility | Fail-silent safe cooling and Dem event | `0x19`, `0x22` `coolant_in_t`, `coolant_out_t` |
| `DTC-EN-BTH-06` | E2E / SecOC / CAN FD timeout | `DIAG`, `PRECURSOR` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Safe cooling demand; escalate on sustained loss | `0x19`, `0x28` |
| `DTC-EN-BTH-07` | Variant coding / precursor calibration CRC invalid or downgraded | `DIAG`, `PRECURSOR` | CRC + monotonic version check | Safe cooling default; normal control inhibited | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-BTH-08` | SOME/IP `ECU-EN-TSUP` advisory lost (local fallback active) | `LOOP`, `DIAG` | Signal-to-service timeout supervision | Local minimum safe battery cooling | `0x19`, `0x22` `loop_priority` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-BTHERM` confirming ASIL-D allocation and FTTI < 20 ms *(illustrative)*; ISO 26262-3:2018 excludes thermal-runaway and electric-shock hazards unless directly caused by malfunctioning E/E behaviour, so UN R100 §6.14/§6.15 and ISO 6469-3 complement the HARA.
2. Cell-chemistry-specific Level 1/2 precursor temperature, dT/dt and voltage-drop thresholds, debounce counters and hysteresis *(assumption)* per [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 parameter classes.
3. Battery-loop pump curve, valve topology and nominal flow calibration within the 1.5–3.5 L/min study window; 2.5 L/min balanced point is study-specific *(illustrative)*, not a universal setpoint ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.6).
4. Cross-loop priority (battery > HV electronics > cabin > solar) and 65 C coolant derate point are *(assumption)* / *(illustrative)* per `G-D6-07`; calibrate against refrigerant choice, valve topology and cold-soak battery heating demands.
5. Mapping from `DTC-EN-BTH-01..08` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-series versus ISO 16750-2 pulse-set mapping for the ECU's mounting location *(assumption)*; UN R10 07-series EMC qualification plan.
7. SecOC freshness-value synchronization and key provisioning boundary with `ECU-SY-HSM`; diagnostic authentication level (`0x29`) for precursor calibration writes.

---

## Reality Cross-Check

- **UN R100 thermal-event parameters are real, the numeric thresholds are not.** [UN Regulation No. 100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 (accessed 2026-12-26) requires documentation of the parameters and threshold levels used to indicate a thermal event — explicitly temperature, temperature rise rate, SOC level, voltage drop and electrical current — and §6.15 addresses thermal propagation. This validates the `SWC-EN-BTH-PRECURSOR` parameter set, but the Level 1/2 numeric thresholds remain *(assumption)* pending cell-chemistry and OEM safety-case calibration.
- **ISO 6469-3:2021 couples coolant integrity to HV isolation.** [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) (accessed 2026-12-26) specifies thermal-incident protection, class-B2 minimum isolation resistance of >= 100 Ohm/V DC and >= 500 Ohm/V AC, and notes in its insulation clause that deteriorated cooling liquids of certain battery types can lower isolation resistance. `REQ-EN-BTH-SAF-003` therefore ties coolant loss to isolation plausibility rather than treating them as independent events. Component-level isolation must be budgeted above the vehicle floor because resistance scales with working voltage.
- **ISO 26262 scope boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes hazards of electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion, release of energy and similar hazards unless directly caused by malfunctioning behaviour of safety-related E/E systems. `ECU-EN-BTHERM` ASIL-D therefore addresses malfunctioning E/E behaviour that fails to detect, mitigate or escalate a precursor; physical thermal propagation and electrical shock are anchored in UN R100 and ISO 6469-3.
- **Integrated thermal management reality.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.6 (accessed 2026-12-26) documents multi-port valve ITMS architectures, a 1.5 / 2.5 / 3.5 L/min battery-loop flow comparison with 2.5 L/min as a balanced point in one study, and refrigerant-dependent heat-pump and expansion-valve optimization. The 65 C derate point and priority order in the 01c baseline are *(assumption)* / *(illustrative)* per `G-D6-07`, and local actuator fallback is required when `ECU-EN-TSUP` SOME/IP arbitration is lost.
- **LV 124 vs ISO 16750-2 are not interchangeable.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) defines international electrical-load tests including clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms), while the public [LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms duration and functional status B for safety-related components (accessed 2026-12-26). OEM-specific mapping of the two pulse sets for `ECU-EN-BTHERM` is an open calibration item; satisfying one does not automatically prove the other.
- **Contradictions and calibration gaps.** (1) The master catalogue lists `ECU-EN-BTHERM` as `CAN FD` only, but coolant temperature ADC, flow sensing and a hard-wired G4 escalation line are required physical interfaces not captured by the bus tag. (2) The 01c battery-loop flow and derate numbers are *(illustrative)* and chemistry-dependent. (3) UN R100 §6.14 parameter classes are normative, whereas the derived precursor trip values and FTTI are *(assumption)*. (4) Every ASIL, FTTI, power, flow and quiescent number in this dossier other than the cited normative statements remains *(illustrative)* or *(assumption)*.

---

- **Vehicle-level failure-point handoff (`VLP-023`, `VLP-024` (P0-5 / P1-3)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), thermal-runaway egress warning and derate arbitration must not depend on an unbroken CMU daisy-chain or a healthy `HPC-CENTRAL`; capacitor-backed or independent warning path proof remains open *(residual vehicle-level proof item)*.
## References

- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (class-B2 isolation, thermal-incident protection, coolant-degradation note): https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- ISO 6469-3:2021 clause text — 100 Ohm/V DC / 500 Ohm/V AC, IEC 60479-1 touch-current basis, §6.4.5 insulation coordination: https://ecommerce.sist.si/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
- UN Regulation No. 100 Rev. 3 — Uniform provisions concerning the approval of vehicles with regard to specific requirements for the electric power train, §6.14.1 thermal-event parameters and §6.15 thermal propagation: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- UN Regulation No. 100 (2024/1955), Annex 5A isolation measurement: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level (TSR, technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump parameters and functional status classes: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ETransformer R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- R290 plate heat exchanger / battery thermal management flow-rate study — 1.5 / 2.5 / 3.5 L/min comparison: https://www.sciencedirect.com/science/article/pii/S0017931024009955 (accessed 2026-12-26)
