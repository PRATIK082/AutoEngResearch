# SWC-EN-DCDC-DIAG

**Parent ECU:** `ECU-EN-DCDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

### 6.4 `SWC-EN-DCDC-DIAG` — Diagnostics, UDS/Dem, SecOC & Calibration

**Responsibility:** Dem event debouncing and freeze frames, Dcm service dispatch, E2EXf/SecOC status aggregation, authenticated calibration/config checksum verification and security-event logging. QM / ASIL-B *(illustrative)* for diagnostic path; safety inhibit output is ASIL-D *(illustrative)*.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    DCM["Dcm UDS 0x10 0x14 0x19 0x22 0x27 0x29 0x2E 0x31"] --> AUTH["Authentication and session gate"]
    AUTH --> DID["DID and RID handler"]
    AUTH --> CFGWR["Authenticated config writer"]
    DEM["Dem event memory and freeze frame"] --> DCM
    E2E["E2EXf inverse transformer status"] -->|"CRC counter timeout"| AGG["Diagnostic aggregator"]
    SEC["SecOC freshness and MAC status"] -->|"Auth fail"| AGG
    SWC["REG LIM PROT fault flags"] --> AGG
    AGG --> DEM
    CFGWR --> CRC["CRC and monotonic version check"]
    CRC --> CFG["Authenticated config item store"]
    CRC -->|"Invalid or downgraded"| INH["Gate-enable inhibit to PROT and LIM"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or bus event"] --> B{"Security session unlocked?"}
    B -->|"no"| NRC["Dcm NRC 0x33 or 0x34"]
    B -->|"yes"| C{"CRC and monotonic version valid?"}
    C -->|"no"| INH["Inhibit gate enable and set DTC-EN-DCDC-09"]
    C -->|"yes"| D{"E2E or SecOC failure debounce exceeded?"}
    D -->|"yes"| EV["Dem_SetEventStatus FAILED with freeze frame"]
    D -->|"no"| E{"SWC fault flag latched?"}
    E -->|"yes"| EV
    E -->|"no"| OK["Dem_SetEventStatus PASSED and clear pending"]
    INH --> EV
    EV --> LOG["Security event log without key material"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester over DoIP"
    participant DCM as "Dcm and Authentication"
    participant DIAG as "SWC-EN-DCDC-DIAG"
    participant DEM as "Dem"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant SEC as "SecOC and E2EXf"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Seed and challenge"
    TST-->>DCM: "Signed response"
    DCM->>DIAG: "Security level granted"
    TST->>DIAG: "UDS 0x22 ReadDataByIdentifier lv_bus_v and iso_res_ohm_per_v"
    DIAG-->>TST: "DID response from protected snapshot"
    Note over TST,PROT: "Fault injection: invalid calibration write or SecOC MAC mismatch"
    alt "Calibration CRC invalid"
        TST->>DIAG: "UDS 0x2E WriteDataByIdentifier calibration"
        DIAG->>DIAG: "CRC and version check fails"
        DIAG->>PROT: "Inhibit gate enable"
        DIAG->>DEM: "DTC-EN-DCDC-09 and security event"
    else "SecOC MAC mismatch"
        SEC->>DIAG: "Verification failed"
        DIAG->>DEM: "DTC-EN-DCDC-08 PREFAILED"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** Dcm session/security state, Dem event statuses, E2EXf/SecOC status, SWC fault flags, authenticated config items, freeze-frame data (`lv_bus_v`, `dcdc_i`, `hv_dc_v`, `dcdc_mode`, temperature).
- **Outputs:** DID/RID responses, Dem_SetEventStatus calls, config CRC valid flag, gate-enable inhibit, security-event log.
- **Scheduling:** 20 ms *(illustrative)* aggregator cycle; UDS service handling event-driven through Dcm with non-blocking inhibit propagation.
- **Calibration:** DTC debounce counters (3 consecutive cycles *(illustrative)*), freeze-frame DID list, event-to-DTC mapping, config CRC polynomial/version schema *(illustrative)*.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-08` (E2E/SecOC/CAN timeout), `DTC-EN-DCDC-09` (config/calibration CRC), diagnostic tamper/security event log. UDS `0x14` ClearDiagnosticInformation, `0x19` ReadDTCInformation, `0x28` CommunicationControl during flashing.

### 6.5 SWE.4 code-level safety pattern (ASIL-D gate enable)

Static allocation, dual-inverted safety storage, E2E/SecOC-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-DCDC-002`, illustrative). The `EN_DCDC_ISO_MIN_OHM_PER_V` constant maps to the [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) 100 Ohm/V DC floor (accessed 2026-12-26); `EN_DCDC_TEMP_CEILING_RAW` is *(assumption)*:

```c
/* SWE.4: ECU-EN-DCDC dual-inverted safety enable guard (illustrative skeleton) */
#include "En_DcdcTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

static uint16 dcdc_enable_a;            /* 0x5A5AU = enabled */
static uint16 dcdc_enable_b;            /* 0xA5A5U = enabled (dual-inverted) */
static uint32 dcdc_fault_latch;

Std_ReturnType En_Dcdc_EnableGate(const uint8 *p_payload, uint16 payload_len,
                                  uint16 hv_v_raw, uint16 iso_ohm_per_v,
                                  uint16 coolant_temp_raw)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    dcdc_enable_a = 0U;
    dcdc_enable_b = 0xFFFFU;            /* default safe: gate disabled */
    if ((p_payload == NULL_PTR) || (payload_len != EN_DCDC_PAYLOAD_LEN)) {
        dcdc_fault_latch |= EN_DCDC_F_E2E;
        (void)Dem_SetEventStatus(EN_DCDC_DTC_E2E, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Dcdc_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) ||
        (hv_v_raw == 0U) ||
        (iso_ohm_per_v < EN_DCDC_ISO_MIN_OHM_PER_V) || /* UN R100 100 Ohm/V DC */
        (coolant_temp_raw > EN_DCDC_TEMP_CEILING_RAW)) { /* (assumption) */
        dcdc_fault_latch |= EN_DCDC_F_ENVELOPE;
        (void)Dem_SetEventStatus(EN_DCDC_DTC_ENVELOPE, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    dcdc_fault_latch = 0U;
    dcdc_enable_a = 0x5A5AU;            /* dual-inverted safety storage */
    dcdc_enable_b = (uint16)(~dcdc_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-DCDC-01` | LV bus undervoltage / collapse | `REG`, `LIM` | Dual LV ADC + undervoltage comparator *(illustrative)* | Gate off; 12 V battery retains `PWR-LV-CRITICAL` | `0x19`, `0x22` `lv_bus_v` |
| `DTC-EN-DCDC-02` | LV output overvoltage / load dump | `REG`, `LIM` | OV comparator + ISO 16750-2 transient clamp *(illustrative)* | Gate off and clamp | `0x19`, `0x22` `lv_bus_v` |
| `DTC-EN-DCDC-03` | HV-LV isolation below limit | `LIM` | Leakage monitor >= 100 Ohm/V DC [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) accessed 2026-12-26 | Gate off within FTTI + hard-wired HV trip | `0x19`, `0x22` `iso_res_ohm_per_v`, `0x31` isolation test |
| `DTC-EN-DCDC-04` | HV input out of range / HVIL open | `LIM` | HV window and HVIL loop | Gate off and HV shutdown request | `0x19`, `0x22` `hv_dc_v` |
| `DTC-EN-DCDC-05` | Secondary overcurrent / short circuit | `REG`, `PROT` | Current sense + hardware desat | Latch-off until service reset | `0x19`, `0x14` |
| `DTC-EN-DCDC-06` | Power-stage overtemperature / coolant loss | `LIM`, `PROT` | Junction/coolant sense + flow plausibility | Derate then gate off | `0x19`, `0x22` `dcdc_mode` |
| `DTC-EN-DCDC-07` | Soft-start timeout / inrush trip | `REG` | Ramp timer + inrush ceiling | Gate off and restart inhibit | `0x19`, `0x31` soft-start self-test |
| `DTC-EN-DCDC-08` | E2E / SecOC / CAN FD timeout | `DIAG`, `PROT` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Hold last safe ceiling; gate off on sustained loss | `0x19`, `0x28` |
| `DTC-EN-DCDC-09` | Config / calibration CRC invalid or downgraded | `DIAG`, `LIM` | CRC + monotonic version check | Gate-enable inhibit | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-DCDC-10` | Gate-driver stuck / desaturation fault | `PROT`, `REG` | Independent monitor cross-check + desat | Independent hardware gate-off | `0x19`, `0x31` gate-driver test |
| `DTC-EN-DCDC-11` | Limp-home active / staged shedding event | `PROT` | Startability margin + thermal ceiling | Reduced ceilings + `EFUSE` shed | `0x19`, `0x22` `dcdc_mode`, `lv_critical_ok` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-DCDC` confirming ASIL-D allocation and FTTI < 20 ms *(illustrative)*; electric-shock and fire hazards are outside ISO 26262-3 scope unless caused by malfunctioning E/E behaviour ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26) and are covered by UN R100 / ISO 6469-3.
2. Peak/continuous LV power rating, voltage class (400 V / 800 V *(assumption)*), LV nominal bus for `VAR-CVAN-001` and coolant derate/trip thresholds *(assumption)*.
3. LV bus startability/cranking dip profile and selective coordination with `ECU-EN-EFUSE` channel trip classes and `ECU-EN-IBS` startability prediction (D6 §7 open item 4).
4. Mapping from `DTC-EN-DCDC-01..11` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
5. SecOC freshness-value synchronization and key provisioning boundary with `ECU-SY-HSM`; diagnostic authentication level for `0x2E` calibration writes.
6. Switching-frequency and EMI filter margin for UN R10 compliance in drive, charge and V2L modes *(assumption)*.

---

## Reality Cross-Check

- **ISO 26262 scope boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) explicitly excludes hazards of electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion, release of energy and similar hazards unless directly caused by malfunctioning behaviour of safety-related E/E systems. The `ECU-EN-DCDC` ASIL-D derivation therefore addresses malfunctioning E/E behaviour that drops `PWR-LV-CRITICAL` or produces an unsafe gate state, while HV shock and barrier integrity are anchored in UN R100 and ISO 6469-3. ISO 26262-4:2018 ([accessible here](https://www.iso.org/standard/68386.html), accessed 2026-12-26) supplies the TSR/technical safety concept chain, and ISO 26262-9:2018 ([accessible here](https://www.iso.org/standard/68391.html), accessed 2026-12-26) supplies ASIL-oriented decomposition and coexistence criteria.
- **UN R100 isolation floor is normative, not illustrative.** [UN Regulation No. 100, 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) (accessed 2026-12-26), paragraph 5.1.3.1, sets >= 100 Ohm/V of working voltage for DC buses and >= 500 Ohm/V for AC buses when galvanically isolated, measured per Annex 5A; paragraph 5.1.3.2 sets >= 500 Ohm/V for combined AC/DC buses with a 100 Ohm/V allowance under defined mechanical or double-insulation protection. `REQ-EN-DCDC-SAF-003` and `REQ-EN-DCDC-ENV-003` use the 100 Ohm/V DC floor directly; LV-to-HV reinforced barrier creepage/clearance remains an *(assumption)* pending package selection.
- **ISO 16750-2 electrical loads govern the LV side.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) and its [public preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26) specify Code A 6–16 V DC supply, 18 V / 400 ms transient overvoltage (Table 6), starting profile (4.6.3) and load dump (4.6.4). Because the converter is itself the regulated 12 V source, it must survive these transients without an uncontrolled HV gate-driver reset; LV 124 style component test profiles must be reconciled with the ISO 16750-2 pulse set per OEM specification *(assumption)*.
- **AUTOSAR CP mechanisms are standard, but sufficiency is a system proof.** [AUTOSAR CP SWS E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) states that E2E protects safety-related data up to ASIL D but that the caller must demonstrate profile adequacy for the considered network; [E2ETransformer SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26) maps CRC/counter/timeout errors to Dem PREFAILED; [SecOC SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26) integrates MAC/freshness at PduR and notifies Dem. Safety and security are therefore complementary: SecOC is not a substitute for E2E nor for the independent hardware gate-off.
- **Production placement view.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.2 (accessed 2026-12-26) confirms from public zonal power-distribution documentation that the HV-to-LV converter is the primary 12 V source whose failure forces staged load shedding while the 12 V battery preserves the critical rail. This supports `G1` `EDGE-LOCAL` retention and `G2` zoning of downstream eFuse channels, while the 3 kW peak figure remains *(illustrative)* and must be calibrated to peak defrost, eFuse and contactor inrush loads.
- **Contradictions and calibration gaps.** (1) The master catalogue lists `ECU-EN-DCDC` as `ASIL-D` with "CAN FD" only; real isolation, HVIL and fast gate-off require analog/hard-wired interfaces not captured by the bus tag. (2) The D6 thermal arbitration priority (battery > HV electronics > cabin > solar) and 65 C coolant derate *(assumption)* are topology-dependent and cannot be treated as universal. (3) LV 124 and ISO 16750-2 pulse sets are not interchangeable; OEM-specific mapping is unresolved. (4) Every ASIL, FTTI, power, thermal and quiescent number in this dossier other than the cited UN R100 / ISO 16750-2 / ISO 26262 normative statements remains *(illustrative)* or *(assumption)*.

---

## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (item definition, HARA, Safety Goals, scope note): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level (TSR, technical safety concept, safety validation): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (decomposition, coexistence, dependent failures): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-2:2023 public preview — Code A 6–16 V (Table 3), 18 V / 400 ms transient overvoltage (Table 6), starting profile 4.6.3, load dump 4.6.4: https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 100 (05 series, incorporated up to 26 September 2025) — electric power train safety, isolation resistance 100 Ohm/V DC / 500 Ohm/V AC, Annex 5A measurement: https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 10 — Electromagnetic compatibility: https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11 — E2E profiles for ASIL D and caller adequacy obligation: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ETransformer R25-11 — RTE-invoked E2E protection and Dem PREFAILED reporting: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11 — MAC/freshness at PduR, CSM/CSM key handling and Dem reporting: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — UDS ISO 14229-1 services including `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11 — Dem event memory, fault information to Dcm: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
