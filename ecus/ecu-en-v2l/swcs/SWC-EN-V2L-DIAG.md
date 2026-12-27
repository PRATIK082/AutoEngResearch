# SWC-EN-V2L-DIAG

**Parent ECU:** `ECU-EN-V2L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md).

### 6.4 `SWC-EN-V2L-DIAG` — Diagnostics, UDS/Dem, SecOC & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, E2E/SecOC fault aggregation, SOME/IP advisory translation and authenticated grid-code calibration storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Diagnostics/Com SWC interfacing Dem, Dcm, E2EXf, SecOC and SOME/IP gateway.  
**Interface contract:** consumes E2E/SecOC error states, advisory timeouts and CRC checks; provides Dem events, DID/RID handlers and authenticated calibration buffers.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PDU["CAN FD and DoIP diagnostic PDU"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E grid-code write"]
    DCM --> RID["0x31 relay and islanding test"]
    E2E["E2EXf and SecOC error status"] --> AGG["Fault aggregator and debounce"]
    SOME["SOME/IP BPT and advisory translation"] --> AGG
    CRC["Grid-code CRC and monotonic version"] --> AGG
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
    C -->|"yes"| E{"CRC region match and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-V2L-08"]
    E -->|"yes"| G["Apply calibration or run RID"]
    B -->|"no"| H{"E2E SecOC or advisory timeout?"}
    H -->|"yes"| I["Report Dem event and export inhibit"]
    H -->|"no"| J["Refresh DID snapshot"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "Dcm and Dem"
    participant DIAG as "SWC-EN-V2L-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and export DID"
    DIAG-->>DCM: "export_kw ac_v ac_i grid_freq anti_island"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E grid-code calibration write"
    DIAG->>CFG: "Verify CRC region and monotonic version"
    alt "CRC and region valid"
        CFG-->>DIAG: "Stored"
        DCM-->>TST: "Positive response"
    else "Invalid or downgraded"
        DIAG->>DCM: "Reject and report DTC-EN-V2L-08"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, E2E/SecOC error statuses, SOME/IP advisory timeouts, calibration CRC/version.
- **Outputs:** Dem events and freeze frames, DID values, RID actuation results, authenticated calibration buffers.
- **Scheduling:** event-driven diagnostic tasks plus 100 ms *(illustrative)* cyclic DID snapshot refresh.
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-08` (grid-code calibration CRC invalid), `DTC-EN-V2L-10` (E2E/SecOC loss). UDS `0x27` SecurityAccess and `0x29` Authentication per ISO 14229-1:2026 are distinct mechanisms; `0x29` is preferred for authenticated diagnostic access.

### 6.5 SWE.4 code-level safety pattern (ASIL-D export-enable guard)

Static allocation, dual-inverted safety storage, E2E/SecOC-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-V2L-002`, illustrative). The `V2L_ISO_MIN_OHM_PER_V` constant maps to the [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) / [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) 100 Ohm/V DC floor (accessed 2026-12-26); the AC export ceiling is the production 3.7 kW class *(sourced)*:

```c
/* SWE.4: ECU-EN-V2L dual-inverted export-enable guard (illustrative skeleton) */
#include "En_V2lTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define V2L_ISO_MIN_OHM_PER_V 100U /* ISO 6469-3 / UN R100 DC floor */
#define V2L_ENABLE_A_OK       0x5A5AU
#define V2L_AC_CEILING_W      3700U /* production 3.7 kW / 16 A class */

static uint16 v2l_enable_a;        /* 0x5A5AU = export permitted */
static uint16 v2l_enable_b;        /* 0xA5A5U = dual-inverted */
static uint32 v2l_fault_latch;

Std_ReturnType En_V2l_EnableExport(const uint8 *p_payload, uint16 payload_len,
                                   uint16 iso_ohm_per_v, uint16 hvil_ok,
                                   uint16 charge_active, uint16 export_w,
                                   uint16 island_ok, uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    v2l_enable_a = 0U;
    v2l_enable_b = 0xFFFFU;         /* default safe: export disabled */
    if ((p_payload == NULL_PTR) || (payload_len != V2L_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U) || (charge_active != 0U) ||
        (export_w > V2L_AC_CEILING_W)) {
        v2l_fault_latch |= V2L_F_INTERLOCK_OR_CFG;
        (void)Dem_SetEventStatus(V2L_DTC_INTERLOCK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_V2l_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) || (hvil_ok == 0U) ||
        (iso_ohm_per_v < V2L_ISO_MIN_OHM_PER_V) || (island_ok == 0U)) {
        v2l_fault_latch |= V2L_F_HV_OR_GRID;
        (void)Dem_SetEventStatus(V2L_DTC_HV_OR_GRID, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    v2l_fault_latch = 0U;
    v2l_enable_a = V2L_ENABLE_A_OK;  /* dual-inverted safety storage */
    v2l_enable_b = (uint16)(~v2l_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA and regional grid-code certification.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-V2L-01` | V2L AC overvoltage / overload at socket or adapter | `INV`, `ISLAND` | AC voltage/current sense + overload debounce *(illustrative)* | Gate off and relay open | `0x19`, `0x22` `ac_v`, `ac_i`, `export_kw` |
| `DTC-EN-V2L-02` | Reverse-power interlock violation (charging active) | `ISLAND` | `charge_active` cross-check with `ECU-EN-CCM`/`ECU-EN-OBC` | Export inhibit, contactors remain in charge state | `0x19`, `0x22` `v2l_mode` |
| `DTC-EN-V2L-03` | V2G grid desynchronization | `SYNC` | PLL phase/frequency/ROCOF window check *(assumption)* | Gate off and BPT session abort | `0x19`, `0x22` `grid_sync`, `grid_freq` |
| `DTC-EN-V2L-04` | Anti-islanding trip (grid loss) | `ISLAND`, `SYNC` | Regional grid-code islanding detector *(assumption)* | Gate off within certified trip time, HV shutdown | `0x19`, `0x31` islanding self-test |
| `DTC-EN-V2L-05` | HV-LV/HV-AC isolation below limit or HVIL open | `ISLAND` | Isolation monitor >= 100 Ohm/V DC / >= 500 Ohm/V AC [ISO 6469-3](https://www.iso.org/standard/81746.html) accessed 2026-12-26 | Gate off within FTTI + hard-wired HV trip | `0x19`, `0x22` `iso_res_ohm_per_v`, `0x31` isolation test |
| `DTC-EN-V2L-06` | Inverter overcurrent / short circuit | `INV` | Current sense + hardware desat | Latch-off until service reset | `0x19`, `0x14` |
| `DTC-EN-V2L-07` | Soft-start timeout / inrush trip | `INV` | Ramp timer + inrush ceiling | Gate off and restart inhibit | `0x19`, `0x31` inverter self-test |
| `DTC-EN-V2L-08` | Grid-code calibration CRC invalid, region mismatch or downgraded | `DIAG`, `SYNC` | CRC + region tag + monotonic version | Export enable inhibit | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-V2L-09` | Gate-driver stuck / desaturation fault | `INV`, `ISLAND` | Independent monitor cross-check + desat | Independent hardware gate-off | `0x19`, `0x31` gate-driver test |
| `DTC-EN-V2L-10` | E2E / SecOC / CAN FD timeout or SOME/IP setpoint loss | `DIAG`, `ISLAND` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Export inhibit and Dem security event | `0x19`, `0x28` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-BTHERM`-adjacent export hazards and `ECU-EN-V2L` confirming ASIL-D allocation and FTTI < 20 ms *(illustrative)*; ISO 26262-3:2018 excludes electric-shock and fire hazards unless caused by malfunctioning E/E behaviour, so ISO 6469-3, ISO 17409 and UN R100 are complementary.
2. Regional grid-code parameter sets and certified anti-islanding trip times *(assumption)*; [SAE J3072](https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems) System Type E references ISO 15118 and Amd 1:2026 for onboard grid-support inverters, but approval remains jurisdiction-specific.
3. V2L vs V2G variant gate per `G-D6-04`: production 3.6–3.7 kW V2L separate from programme-gated V2G requiring certified metering, utility/SECC pairing and ISO 15118-20 / Amd 1:2026 conformance.
4. HV voltage class (400 V / 800 V *(assumption)*), DC-link capacitance, contactor/isolation measurement margin and active discharge time for export connector de-energization (<= 0.2 J or < 30 V AC / 60 V DC).
5. Mapping from `DTC-EN-V2L-01..10` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-series versus ISO 16750-2 pulse-set mapping *(assumption)* and UN R10 07-series export-mode EMC qualification plan.
7. SecOC freshness-value synchronization and key provisioning boundary with `ECU-SY-HSM`; diagnostic authentication level (`0x29`) for grid-code calibration writes.

---

## Reality Cross-Check

- **Production V2L is ~3.6–3.7 kW and stands outside ISO 15118.** [Public OEM V2L manual](http://www.user-manual.renault.com/en/content/renault-5-e-tech-electric/getting-know-your-vehicle/electric-vehicle/vehicle-load-v2l) (accessed 2026-12-26) specifies up to 16 A / 3.7 kW AC with vehicle stationary and parking brake applied; [OEM bidirectional charging documentation](https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html) states 3.6 kW V2L via interior socket or Mode 3 adapter ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9). Public V2L standards guidance confirms that a plain V2L socket is a standalone AC inverter outside IEC 61851 control pilot and ISO 15118 communication; therefore `REQ-EN-V2L-FUN-001` and `SWC-EN-V2L-SYNC` explicitly isolate V2L from V2G.
- **V2G via ISO 15118-20 is standards-ready but ecosystem-gated (`G-D6-04`).** [IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology) (accessed 2026-12-26) states that CCS via ISO 15118-20 is the only fully standardised V2G communication pathway yet interoperability between chargers and EVs is "currently extremely low"; [UNECE GRPE roadmap](https://unece.org/sites/default/files/2026-10/GRPE-95-12e.pdf) (accessed 2026-12-26) warns that adopting ISO 15118-20 is necessary but not sufficient for interoperability. [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) adds AC DER service, MCS and an improved security concept; [SAE J3072](https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems) addresses onboard grid-support inverter interconnection. ISO 15118-20 governs the signalling session, not grid-code anti-islanding or electrical-shock protection.
- **ISO 6469-3 HV isolation is normative, not illustrative.** [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) (accessed 2026-12-26) sets >= 100 Ohm/V DC and >= 500 Ohm/V AC for class-B2 circuits, >= 500 Ohm/V combined AC/DC or >= 100 Ohm/V with additional AC protection, and unmated-connector de-energization below 30 V AC / 60 V DC or <= 0.2 J with <= 2 mA AC / <= 10 mA DC touch current; [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) repeats the 100/500 Ohm/V thresholds with Annex 5A measurement. `REQ-EN-V2L-SAF-001` and `REQ-EN-V2L-ENV-003` use these floors directly; reinforced creepage/clearance remains *(assumption)* pending package selection.
- **ISO 26262 scope boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and energy-release hazards unless directly caused by malfunctioning E/E behaviour. `ECU-EN-V2L` ASIL-D addresses malfunctioning E/E behaviour that creates an unintended energized export or fails to enforce interlocks; shock, fire and grid-code hazards are anchored in ISO 6469-3, ISO 17409, UN R100 and regional grid codes.
- **LV 124 vs ISO 16750-2.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) specifies Code A 6–16 V, 18 V / 400 ms transient overvoltage and clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms); the public [LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms and functional status B for safety-related components (accessed 2026-12-26). The two pulse sets are not interchangeable; OEM mapping for the LV control board is unresolved. UN R10 07-series export-mode EMC is separately required.
- **Contradictions and calibration gaps.** (1) The master catalogue bundles V2L and V2G under one `ASIL-D` `EDGE-LOCAL` ID with `CAN FD, ISO 15118-20`; this obscures the fact that vehicle EVCC/TLS 1.3 lives in `ECU-EN-ISO15118` on `HPC-CENTRAL` and that plain V2L does not use ISO 15118. (2) Anti-islanding trip times and grid-code windows are region-specific *(assumption)*. (3) The OBC bidirectional topology (`G-D6-06`) must be co-designed with V2L/V2G from programme start. (4) Every ASIL, FTTI, power, thermal and quiescent number other than the cited sourced values remains *(illustrative)* or *(assumption)*.

---

## References

- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (class-B2 100 Ohm/V DC / 500 Ohm/V AC, unmated-connector de-energization, thermal incident protection): https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- ISO 6469-3:2021 clause text — isolation resistance, touch-current basis and insulation coordination: https://ecommerce.sist.si/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
- UN Regulation No. 100 (2024/1955), electric power-train safety, isolation measurement Annex 5A: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 17409:2020 — Electrically propelled road vehicles — Conductive connection with an external electric power supply: https://www.iso.org/standard/70886.html (accessed 2026-12-26)
- ISO 15118-20:2022 — Road vehicles — Vehicle-to-grid communication interface — Part 20 (bidirectional power transfer messaging): https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- SAE J3072_202612 — Interconnection Requirements for Onboard, Grid Support Inverter Systems (System Type E uses ISO 15118): https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems (accessed 2026-12-26)
- IEA — Vehicle-to-grid technology (V2G interoperability assessment): https://www.iea.org/reports/vehicle-to-grid-technology (accessed 2026-12-26)
- UNECE GRPE — Roadmap on smart and bidirectional charging (GRPE-95-12e): https://unece.org/sites/default/files/2026-10/GRPE-95-12e.pdf (accessed 2026-12-26)
- Public OEM V2L user manual — up to 16 A / 3.7 kW AC with vehicle stationary and parking brake applied: http://www.user-manual.renault.com/en/content/renault-5-e-tech-electric/getting-know-your-vehicle/electric-vehicle/vehicle-load-v2l (accessed 2026-12-26)
- Public OEM bidirectional charging documentation — 3.6 kW V2L and software/hardware-gated V2H/V2G: https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html (accessed 2026-12-26)
- ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump parameters and functional status classes: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC including charging-mode grid tests: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (EUR-Lex 2024/1960) — Software updates and SUMS: https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
