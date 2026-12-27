# SWC-EN-PWR-DIAG

**Parent ECU:** `ECU-EN-PWR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

### 6.4 `SWC-EN-PWR-DIAG` — Diagnostics, UDS/Dem, MACsec & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, MACsec/SecOC/E2E fault aggregation and authenticated shed-table storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP Diagnostics service bridging to DoIP and the zonal CAN FD gateway.  
**Interface contract:** consumes auth status, network error states and CRC checks; provides Dem events, DID/RID handlers and authenticated calibration buffers.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    DOIP["DoIP diagnostic request"] --> DCM["AP Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E shed table write"]
    DCM --> RID["0x31 staged-shed test"]
    NET["MACsec SecOC E2E errors"] --> AGG["Fault aggregator and debounce"]
    CRC["Shed table CRC and version"] --> AGG
    AGG --> DEM["AP Dem event memory and freeze frame"]
    DEM --> DCM
    DID --> CFG["Authenticated config store"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or network event"] --> B{"UDS write or RID request?"}
    B -->|"yes"| C{"0x29 or 0x27 authentication passed?"}
    C -->|"no"| D["NRC 0x33 and security Dem event"]
    C -->|"yes"| E{"CRC and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-PWR-05"]
    E -->|"yes"| G["Apply table or run staged-shed RID"]
    B -->|"no"| H{"MACsec SecOC or E2E failure?"}
    H -->|"yes"| I["Report DTC-EN-PWR-06 and SAFE_STANDBY request"]
    H -->|"no"| J["Refresh DID snapshot"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "AP Dcm and Dem"
    participant DIAG as "SWC-EN-PWR-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and quiescent DID"
    DIAG-->>DCM: "power_mode shed_level lv_soc quiescent_est_ma"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E shed table write"
    DIAG->>CFG: "Verify CRC and monotonic version"
    alt "CRC valid"
        CFG-->>DIAG: "Stored"
        DCM-->>TST: "Positive response"
    else "Invalid or downgrade"
        DIAG->>DCM: "Reject and report DTC-EN-PWR-05"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, MACsec/SecOC/E2E error statuses, calibration CRC/version.
- **Outputs:** Dem events, DID values, RID results, authenticated shed-table buffers.
- **Scheduling:** event-driven diagnostics plus 100 ms *(illustrative)* cyclic DID snapshot.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-05` (config CRC), `DTC-EN-PWR-06` (MACsec/SecOC failure). UDS `0x27` SecurityAccess and `0x29` Authentication are distinct ISO 14229-1:2026 mechanisms; `0x29` is preferred for authenticated calibration writes.

### 6.5 SWE.4 code-level safety pattern (ASIL-B critical-rail exclusion guard)

Static allocation, dual-inverted shed-stage validity, E2E/MACsec-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-PWR-002`, illustrative). The 80 mA standby threshold is sourced from public IBS service data; stage floors are *(illustrative)*:

```c
/* SWE.4: ECU-EN-PWR critical-rail exclusion guard (illustrative skeleton) */
#include "En_PwrTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define PWR_REST_STANDBY_MA 80U     /* public IBS service bulletin threshold */
#define PWR_ENABLE_A_OK     0x5A5AU
#define PWR_ENABLE_B_OK     0xA5A5U

static uint16 pwr_stage_a;          /* dual-inverted shed validity */
static uint16 pwr_stage_b;
static uint32 pwr_fault_latch;

Std_ReturnType En_Pwr_AuthoriseShed(const uint8 *p_payload, uint16 payload_len,
                                    uint16 quiescent_ma, uint16 startability_ok,
                                    uint16 critical_mask_violation, uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    pwr_stage_a = 0U;
    pwr_stage_b = 0xFFFFU;           /* default safe: hold zonal defaults */
    if ((p_payload == NULL_PTR) || (payload_len != PWR_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U) || (critical_mask_violation != 0U)) {
        pwr_fault_latch |= PWR_F_MASK_OR_CFG;
        (void)Dem_SetEventStatus(PWR_DTC_CFG_OR_MASK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Pwr_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) || (startability_ok == 0U)) {
        pwr_fault_latch |= PWR_F_AUTH_OR_START;
        (void)Dem_SetEventStatus(PWR_DTC_AUTH_OR_START, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if (quiescent_ma > PWR_REST_STANDBY_MA) {
        pwr_fault_latch |= PWR_F_QUIESCENT;
        (void)Dem_SetEventStatus(PWR_DTC_QUIESCENT, DEM_EVENT_STATUS_FAILED);
        /* still permit valid shedding to reduce drain */
    }
    pwr_fault_latch = 0U;
    pwr_stage_a = PWR_ENABLE_A_OK;   /* dual-inverted safety storage */
    pwr_stage_b = (uint16)(~pwr_stage_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-PWR-01` | Stay-alive timer expiry | `MODE` | 100 ms timer bank and session lease check *(illustrative)* | Return to `REST` and shed comfort channels | `0x19`, `0x22` `power_mode`, `stay_alive` |
| `DTC-EN-PWR-02` | Spurious wake / excess parked drain | `WAKE`, `SHED` | Wake debounce counter and IBS quiescent estimate | Suppress wake and escalate shed stage | `0x19`, `0x22` `wake_reason`, `quiescent_est_ma` |
| `DTC-EN-PWR-03` | SOME/IP Service Discovery or gPTP loss | `MODE`, `DIAG` | SOME/IP-SD timeout and time-sync monitoring | `SAFE_STANDBY`; zones hold local defaults | `0x19`, `0x22` `power_mode` |
| `DTC-EN-PWR-04` | Shed command loss or zonal ack timeout | `SHED`, `DIAG` | Command/ack counter and 500 ms *(illustrative)* panic timeout | Hold last safe shed stage; critical rail ON | `0x19`, `0x31` staged-shed test |
| `DTC-EN-PWR-05` | Shed table / variant config CRC invalid or downgraded | `DIAG`, `MODE`, `SHED` | CRC + monotonic version check | Inhibit shed publication; local zonal defaults | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-PWR-06` | MACsec / SecOC / E2E authentication failure | `DIAG`, `MODE` | MACsec integrity check, SecOC freshness/MAC, E2EXf state | Ignore untrusted commands and log security event | `0x19`, `0x28` |
| `DTC-EN-PWR-07` | OTA or EVSE precondition unmet / session deferred | `WAKE` | PARK, IG_OFF, HV open, SOC/12 V floors *(illustrative)* | Defer session and retain startability margin | `0x19`, `0x22` `ota_deferred` |
| `DTC-EN-PWR-08` | Critical-rail exclusion mask violation attempt | `SHED` | Hard-coded exclusion mask cross-check | Block stage and hold `PWR-LV-CRITICAL` | `0x19`, `0x31` exclusion-mask self-test |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-PWR` confirming ASIL-B allocation, FTTI < 100 ms *(illustrative)* and demonstration that G1/G4 critical-rail retention does not depend on HPC availability.
2. Vehicle-level parked quiescent budget allocation across all zones and ECUs against the approximately 80 mA standby violation threshold *(sourced from public IBS service data)*; the < 0.1 W local HPC partition target is *(assumption)*.
3. Shed-stage channel lists for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, per-channel I2T coordination with `ECU-EN-EFUSE` and `PWR-LV-CRITICAL` exclusion mask sign-off (`G-D6-08`).
4. OTA precondition floors (SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)*) and deferral policy under UN R156 01 series (in force 2026-06-04).
5. Mapping from `DTC-EN-PWR-01..08` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-09 reset behavior, E-19 quiescent current and E-21 backfeed test profiles versus ISO 16750-2 pulse set for the HPC power supply *(assumption)*.
7. MACsec key provisioning and SecOC freshness-value synchronization boundary with `ECU-SY-HSM`, plus gPTP grandmaster hierarchy.

---

## Reality Cross-Check

- **HPC placement is G3, not a safety supervisor.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.4 and §5 `G-D6-08` (accessed 2026-12-26) show that zonal eFuse low-power mode (< 10 µA per channel) and IBS sleep current (<= 200 µA; <= 120 µA sleep variant) make low quiescent budgets achievable, but vehicle rest-state monitoring uses an approximately 80 mA standby threshold with staged terminal shut-off. Consequently, `ECU-EN-PWR` is an orchestrator whose commands are bounded and locally enforceable; G1/G4 critical-rail retention remains with `ECU-EN-EFUSE`, `ECU-EN-DCDC` and `ECU-SY-SAFE`.
- **LV 124 vs ISO 16750-2 are distinct qualification sets.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) specifies international electrical-load tests including Code A 6–16 V, 18 V / 400 ms transient overvoltage and clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms); the public [LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms and functional status B for safety-related components, plus E-09 reset behavior, E-19 quiescent current and E-21 backfeeds (accessed 2026-12-26). LV 124 adds pinwise disturbances and tighter OEM tolerances; passing ISO 16750-2 does not prove LV 124 compliance, so OEM mapping is an open calibration item.
- **IBS startability learning drives parked policy.** [Public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) (accessed 2026-12-26) defines a quiescent/sleep learning window of −500 mA to +50 mA over 2–4 hours for ICE vehicles and up to 2 days for BEV/external-charger cases. This supports `SWC-EN-PWR-WAKE` session deferral and explains why a static per-ECU quiescent target is insufficient.
- **UN R156 01 series governs OTA staging.** UN R156 01 series has been in force since 2026-06-04; `REQ-EN-PWR-SEC-003` and `UC-EN-PWR-005` bind OTA permission to authenticated A/B staging, signature verification, rollback and vehicle preconditions supervised by `ECU-EN-PWR`.
- **ISO 26262 and SOTIF scope.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) supplies the HARA/Safety Goal chain for malfunctioning E/E behaviour that could drop `PWR-LV-CRITICAL`; [ISO 21448:2022](https://www.iso.org/standard/70917.html) (accessed 2026-12-26) is consulted only where unintended wake/sleep behaviour creates a foreseeable functional-insufficiency hazard outside fault conditions. Neither replaces the electrical-load qualifications above.
- **Contradictions and calibration gaps.** (1) The master catalogue marks `ECU-EN-PWR` ASIL-B on `HPC-CENTRAL`; this allocation must not be used to satisfy G1 FTTI (`G-D6-08`, D6 Reality Cross-Check). (2) The < 0.02–0.5 W per ECU quiescent assumptions in 01c must be re-baselined against a vehicle-level budget. (3) SOME/IP service discovery timing and HPC partition load budgets are *(illustrative)* pending platform integration. (4) Every ASIL, FTTI, timing, current and quiescent number in this dossier other than the cited sourced values remains *(illustrative)* or *(assumption)*.

---

- **Vehicle-level failure-point handoff (`VLP-003`, `VLP-004`, `VLP-026` (P0-1 / P1-2)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), deterministic LV recovery and wake-source attribution must gate drive-enabled on all-zone state resync; independent reserve feed for the safety-island rail and crash/HV path remains unproven at vehicle level *(residual vehicle-level proof item)*.
## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level: https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/70917.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS), `0x27` SecurityAccess and `0x29` Authentication: https://www.iso.org/standard/88226.html (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (EUR-Lex 2024/1960) — Software updates and software update management system (SUMS), in force 2026-06-04: https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng (accessed 2026-12-26)
- UN Regulation No. 155 (EUR-Lex 2024/1627) — Cybersecurity and cybersecurity management system: https://eur-lex.europa.eu/eli/reg/2024/1627/oj/eng (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump, E-09 reset behavior, E-19 quiescent current, E-21 backfeeds: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- Public IBS service bulletin — rest-state quiescent learning window and standby thresholds: https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf (accessed 2026-12-26)
- AUTOSAR Adaptive Platform SWS SOME/IP Transport Layer R26-11: https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_SOMEIPTransportLayer.pdf (accessed 2026-12-26)
- AUTOSAR Adaptive Platform SWS Diagnostic Event Manager R25-11: https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- Zonal smart high-side switch / eFuse public technical documentation (< 10 µA per channel low-power mode): https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444 (accessed 2026-12-26)
