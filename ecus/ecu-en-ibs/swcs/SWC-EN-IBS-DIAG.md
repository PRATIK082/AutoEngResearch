# SWC-EN-IBS-DIAG

**Parent ECU:** `ECU-EN-IBS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ibs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md).

### 6.4 `SWC-EN-IBS-DIAG` — Diagnostics, UDS/Dem, LIN/CAN E2E & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, LIN checksum/timeout and CAN FD E2E/SecOC fault aggregation, and authenticated battery-profile storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Diagnostics/Com SWC on sensor MCU plus gateway-side Dem/Dcm proxy on `ZCU-RR`.  
**Interface contract:** consumes LIN/E2E/SecOC/CRC statuses; provides Dem events, DID/RID handlers and authenticated battery-profile buffers.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PDU["LIN and CAN FD and DoIP diagnostic PDU"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E profile write"]
    DCM --> RID["0x31 shunt and learning self-test"]
    LIN["LIN checksum and timeout status"] --> AGG["Fault aggregator and debounce"]
    E2E["E2EXf and SecOC error status"] --> AGG
    CRC["Battery profile CRC and version"] --> AGG
    AGG --> DEM["Dem event memory and freeze frame"]
    DEM --> DCM
    DID --> CFG["Authenticated config store"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or network event"] --> B{"UDS write or RID request?"}
    B -->|"yes"| C{"0x29 or 0x27 authentication passed?"}
    C -->|"no"| D["NRC 0x33 and security event"]
    C -->|"yes"| E{"CRC and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-IBS-06"]
    E -->|"yes"| G["Apply profile or run RID"]
    B -->|"no"| H{"LIN E2E SecOC or CRC failure?"}
    H -->|"yes"| I["Report Dem event and set data_valid false"]
    H -->|"no"| J["Refresh DID snapshot"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "Dcm and Dem"
    participant DIAG as "SWC-EN-IBS-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and battery DID"
    DIAG-->>DCM: "lv_soc lv_i lv_temp startability_ok quiescent_ma"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E battery profile write"
    DIAG->>CFG: "Verify CRC and monotonic version"
    alt "CRC valid"
        CFG-->>DIAG: "Stored"
        DCM-->>TST: "Positive response"
    else "CRC invalid or downgrade"
        DIAG->>DCM: "Reject and report DTC-EN-IBS-06"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, LIN checksum/timeout statuses, E2E/SecOC error statuses, calibration CRC/version.
- **Outputs:** Dem events and freeze frames, DID values, RID results, authenticated battery-profile buffers.
- **Scheduling:** event-driven diagnostics plus 100 ms *(illustrative)* cyclic DID snapshot.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-04` (LIN timeout), `DTC-EN-IBS-06` (profile CRC invalid), `DTC-EN-IBS-08` (E2E/SecOC loss). UDS `0x27` SecurityAccess and `0x29` Authentication per ISO 14229-1:2026 are distinct mechanisms; `0x29` is preferred for authenticated diagnostic access.

### 6.5 SWE.4 code-level safety pattern (ASIL-B qualified-data validity guard)

Static allocation, qualified-data validity flag, bounded integration and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-IBS-002`, illustrative). The `IBS_REST_STANDBY_MA` constant is sourced from public IBS service data; the SOC floor is *(assumption)*:

```c
/* SWE.4: ECU-EN-IBS data-validity and startability guard (illustrative skeleton) */
#include "En_IbsTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define IBS_REST_STANDBY_MA  80U    /* public IBS service bulletin threshold */
#define IBS_SOC_FLOOR_PCT    30U    /* (assumption) pending OEM startability calibration */
#define IBS_DATA_OK          0x5A5AU

static uint16 ibs_valid_a;          /* dual validity storage */
static uint16 ibs_valid_b;
static uint32 ibs_fault_latch;

Std_ReturnType En_Ibs_QualifyState(const uint8 *p_payload, uint16 payload_len,
                                   uint16 soc_pct, uint16 quiescent_ma,
                                   uint16 afe_fault, uint16 lin_ok,
                                   uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    ibs_valid_a = 0U;
    ibs_valid_b = 0xFFFFU;           /* default safe: data invalid */
    if ((p_payload == NULL_PTR) || (payload_len != IBS_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U) || (afe_fault != 0U) || (lin_ok == 0U)) {
        ibs_fault_latch |= IBS_F_AFE_OR_LIN_OR_CFG;
        (void)Dem_SetEventStatus(IBS_DTC_QUALIFICATION, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Ibs_E2EConfig, p_payload, &e2e_st);
    if (e2e_st.State != E2E_P01STATUS_OK) {
        ibs_fault_latch |= IBS_F_E2E;
        (void)Dem_SetEventStatus(IBS_DTC_E2E, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((soc_pct < IBS_SOC_FLOOR_PCT) || (quiescent_ma > IBS_REST_STANDBY_MA)) {
        ibs_fault_latch |= IBS_F_STARTABILITY;
        (void)Dem_SetEventStatus(IBS_DTC_STARTABILITY, DEM_EVENT_STATUS_FAILED);
        /* data remains valid, but startability_ok must be false */
    }
    ibs_fault_latch = 0U;
    ibs_valid_a = IBS_DATA_OK;       /* dual-inverted validity storage */
    ibs_valid_b = (uint16)(~ibs_valid_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-IBS-01` | Shunt open/short, ADC saturation or AFE plausibility fault | `INT` | Shunt voltage range and dual-reference plausibility *(illustrative)* | `data_valid false`; conservative voltage-based shedding | `0x19`, `0x22` `lv_i`, `0x31` shunt self-test |
| `DTC-EN-IBS-02` | Current-integrator drift / SOC out of bounds | `SOC`, `INT` | SOC bound and learning-window delta check | Conservative SOC bounds and Dem learning event | `0x19`, `0x22` `lv_soc`, `0x31` learning reset |
| `DTC-EN-IBS-03` | Low-voltage startability prediction error | `START` | SOC/SOH/temperature vs measured voltage under load *(assumption)* | `startability_ok false` and OTA/EVSE deferral | `0x19`, `0x22` `startability_ok`, `lv_sof` |
| `DTC-EN-IBS-04` | LIN 2.0+ checksum error or response timeout | `DIAG`, `START` | LIN frame checksum and master timeout | `ZCU-RR` marks CAN FD data stale within 100 ms *(illustrative)* | `0x19`, `0x22` `data_valid` |
| `DTC-EN-IBS-05` | Battery temperature sensor plausibility fault | `INT` | Temperature range/slope vs battery model *(assumption)* | Qualified data invalid; conservative SOF | `0x19`, `0x22` `lv_temp` |
| `DTC-EN-IBS-06` | Battery profile / variant config CRC invalid or downgraded | `DIAG`, `SOC` | CRC + monotonic version check | Conservative SOC bounds; inhibit OTA/learning approval | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-IBS-07` | Quiescent-drain alarm (80 / 200 / 1000 mA escalation) | `START` | Averaged parked current vs [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) thresholds | `startability_ok false` and staged shed request | `0x19`, `0x22` `quiescent_ma` |
| `DTC-EN-IBS-08` | E2E / SecOC / CAN FD gateway authentication failure | `DIAG` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Consumer treats BatteryState as untrusted and sheds conservatively | `0x19`, `0x28` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-IBS` confirming ASIL-B allocation, FTTI < 100 ms *(illustrative)* and proof that critical-rail retention does not depend on IBS or LIN availability.
2. Battery chemistry OCV curve, rated capacity, internal-resistance/SOF model and SOC/SOH drift thresholds *(assumption)*; published IBS sensor capability supports up to 500 Ah battery capacity and starter/gel/AGM chemistries.
3. Vehicle-level parked quiescent budget allocation against the ~80 mA standby threshold and 80–200 / 200–1000 mA escalation bands *(sourced)*; < 0.1 W local sensor contribution *(assumption)*.
4. LIN 2.0+ master schedule on `ZCU-RR`, response timeout and E2E/SecOC freshness synchronization boundary with `ECU-SY-HSM`.
5. Mapping from `DTC-EN-IBS-01..08` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-04 jump start, E-11 start pulses, E-15 reverse polarity and E-19 quiescent current versus ISO 16750-2 pulse set for battery-terminal mounting *(assumption)*.
7. Service-learning procedure alignment: 2–4 h quiescent window (−500 mA to +50 mA), BEV/external-charger cases up to 2 days, and diagnostic `0x31` learning reset policy.

---

## Reality Cross-Check

- **IBS hardware envelope is production-verified.** [Public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/) and [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf) (accessed 2026-12-26) report 6–18 V / 6–16.5 V operating range, 68 µΩ nominal shunt, ±175 A permanent / 1500 A peak current, 10 mA operating current, <= 200 µA quiescent (<= 120 µA sleep variant), −40 °C to +105 °C, IP6K9K, LIN 2.0+, defined charge controller 18 V / 60 min, jump start 27 V / 1 min and load dump 35 V / 400 ms, plus ECE R10 approval. This validates `ECU-EN-IBS` sensing and LIN architecture while confirming that shunt must sit in the full battery load path.
- **Vehicle-level rest-state monitoring governs parked policy.** [Public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) (accessed 2026-12-26) gives the −500 mA to +50 mA quiescent learning window over 2–4 hours (up to 2 days for external-charger or BEV cases) and [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §4 cites the ~80 mA standby threshold with 80–200 mA and 200–1000 mA escalation. The 01c per-ECU quiescent assumptions (< 0.02–0.5 W) must therefore be replaced by an allocated vehicle-level budget (`G-D6-08`).
- **LV 124 vs ISO 16750-2 are distinct qualification sets.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) defines Code A 6–16 V supply, 18 V / 400 ms transient overvoltage, clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms) and 4.7 reverse polarity; [public LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms, functional status B for safety-related components, plus E-19 quiescent current and E-15 reverse polarity (accessed 2026-12-26). Because the IBS is directly connected to KL30 and the negative terminal, both sets and the published 18 V / 60 min, 27 V / 1 min and 35 V / 400 ms component profiles must be reconciled in the OEM qualification plan. Passing ISO 16750-2 does not imply LV 124 compliance.
- **ISO 26262 scope and safety placement.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) supplies the HARA/Safety Goal chain for malfunctioning E/E behaviour that produces an erroneous `startability_ok`. `ECU-EN-IBS` is a G2 sensor: it predicts startability for `ECU-EN-PWR` but never directly disconnects `PWR-LV-CRITICAL`, which remains protected by `ECU-EN-DCDC`, `ECU-EN-EFUSE` and `ECU-SY-SAFE`.
- **Contradictions and calibration gaps.** (1) The master catalogue lists `ECU-EN-IBS` on `ZCU-RR` with `LIN, CAN FD`; real IBS devices attach to the battery negative terminal as LIN slaves, so CAN FD publication is a `ZCU-RR` gateway responsibility, not an on-sensor bus. (2) ASIL-B and FTTI < 100 ms are *(illustrative)* pending OEM HARA. (3) The < 0.1 W local quiescent target is *(assumption)*; the sourced <= 200 µA / <= 120 µA sleep current is component-level, not vehicle-level. (4) Every numeric threshold other than the cited sourced values remains *(illustrative)* or *(assumption)*.

---

## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level: https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS), `0x27` SecurityAccess and `0x29` Authentication: https://www.iso.org/standard/88226.html (accessed 2026-12-26)
- ISO 17987 — Road vehicles — Local Interconnect Network (LIN): https://www.iso.org/standard/63696.html (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (EUR-Lex 2024/1960) — Software updates and SUMS, in force 2026-06-04: https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump, E-15 reverse polarity, E-19 quiescent current: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- Public IBS technical overview — shunt topology, 68 µΩ, ±175 A / 1500 A, LIN 2.0+, <= 200 µA quiescent, SOC/SOH/SOF: https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/ (accessed 2026-12-26)
- Public IBS brief — 6–16.5 V, 18 V / 60 min charge controller, 27 V / 1 min jump start, 35 V / 400 ms load dump, <= 120 µA sleep variant: https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf (accessed 2026-12-26)
- Public IBS service bulletin — rest-state quiescent learning window and 80 mA standby escalation thresholds: https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ETransformer R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
