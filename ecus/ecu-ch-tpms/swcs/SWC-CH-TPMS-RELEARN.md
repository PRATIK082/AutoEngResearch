# SWC-CH-TPMS-RELEARN

**Parent ECU:** `ECU-CH-TPMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

### 6.4 `SWC-CH-TPMS-RELEARN` — Wheel-ID Registry and Radius Publication

**Purpose:** correlate wheel IDs to corners, execute authenticated `0x31` wheel-ID relearn and auto-location, and publish the tire-radius correction factor with a bounded staleness timeout and default 1.0 fallback to `ECU-CH-ESC` / `ECU-CH-VDC`. **Implements**: `REQ-TPMS-FUN-004`, `REQ-TPMS-IF-004`, `REQ-TPMS-SAF-003/004`.

```mermaid
flowchart LR
  ID["Validated wheel ID and RSSI"] --> AUTO["Auto location by RF strength and wheel speed"]
  UDS["Authenticated 0x31 relearn"] --> REG["Signed wheel ID registry"]
  AUTO --> REG
  REG --> FRESH{"Registry fresh within staleness timeout"}
  FRESH -->|"NO"| SAFE["Publish radius factor 1.0 and valid false"]
  FRESH -->|"YES"| RADIUS["Compute tire radius factor from pressure and wheel ID"]
  RADIUS --> ENVELOPE["Dual inverted publication enable and E2E P05"]
  ENVELOPE --> ESC["CH_TPMS_RadiusFactor and WheelIdValid to ESC VDC"]
  SAFE --> ESC
```

```mermaid
flowchart TD
  START["1 s registry and radius publication runnable"] --> INV{"Dual inverted publication enable valid"}
  INV -->|"NO"| SAFE["Fail safe: radius factor 1.0, valid false, Dem U0121"]
  INV -->|"YES"| FRESH{"All four wheel IDs fresh within timeout"}
  FRESH -->|"NO"| SAFE
  FRESH -->|"YES"| AUTH{"Wheel ID registry signature valid"}
  AUTH -->|"NO"| SAFE
  AUTH -->|"YES"| RADIUS["Compute bounded radius correction factor"]
  RADIUS --> SND["Publish CH_TPMS_RadiusFactor and WheelIdValid"]
  SAFE --> ESC["Publish default radius 1.0 and valid false"]
  SND --> END["Report registry state to DIA"]
  ESC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as Diagnostic adapter
  participant REL as SWC CH TPMS RELEARN
  participant NVM as NvM and HSM
  participant ESC as ECU CH ESC and VDC
  REL->>ESC: CH_TPMS_RadiusFactor and WheelIdValid true
  Note over TST,NVM: Tyre rotation triggers authenticated relearn
  TST->>DIA: 0x31 RoutineControl wheel ID relearn
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 relearn
  DIA->>REL: Relearn granted at standstill
  REL->>NVM: Verify signature and store new corner to ID map
  REL->>ESC: Updated radius factor and WheelIdValid true
  Note over REL,ESC: Inject 5 s RF blackout exceeding staleness timeout
  REL->>ESC: Radius factor 1.0 and WheelIdValid false
  REL->>DIA: Dem U0121 with freeze frame
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_TPMS_ID_1..4`, `CH_TPMS_RSSI`, `CH_VehSpeed`, UDS `0x31` relearn command | uint32, dBm, km/h, service | `0x27`/`0x29` auth + standstill safing | Event / 1 s |
| Out | `CH_TPMS_RadiusFactor`, `CH_TPMS_WheelIdValid`, wheel-ID DID | ratio, bool, DID | CAN FD E2E P05 + SecOC at gateway -> `ESC`/`VDC` | <= 1 s *(illustrative)* |

**Scheduling & calibration:** `Task_TpmsRel` 1 s + event UDS *(illustrative)*, WCET 0.4 ms *(illustrative)*; calibration: radius factor bounds *(illustrative)*, staleness timeout <= 5 s *(illustrative)*, auto-location RSSI/ wheel-speed correlation thresholds, signed NvM registry.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Registry stale / RF blackout | No fresh ID within timeout | Radius factor 1.0, valid=false | `U0121`, `C0750`–`C0765` |
| Wheel-ID mismatch / rotation not learned | Corner-to-ID mismatch | Inhibit radius correction, request relearn | `C0750`–`C0765`, `0x31` |
| Unauthenticated relearn | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant TX as Wheel transmitter FL
  participant RF as SWC CH TPMS RF
  participant PRES as SWC CH TPMS PRES
  participant BATT as SWC CH TPMS BATT
  participant REL as SWC CH TPMS RELEARN
  participant ESC as ECU CH ESC and VDC
  DRV->>TX: Puncture causes 25 percent pressure loss
  TX->>RF: UHF frame with ID counter CRC pressure temp
  RF->>PRES: Validated FL pressure
  RF->>REL: Correlated wheel ID
  REL->>ESC: Radius factor and WheelIdValid true
  Note over TX,ESC: Inject RF interference causing frame CRC loss for 10 min
  RF-->>PRES: CRC fail and counter stall
  RF->>BATT: Frame health degraded
  BATT->>PRES: Malfunction indicator
  PRES-->>DRV: Low pressure or malfunction tell tale after regulatory window
  REL->>ESC: Radius factor 1.0 and WheelIdValid false within 5 s illustrative
  REL->>PRES: Dem U0121 with freeze frame
  Note over RF,ESC: Ignition cycle and authenticated wheel sensor replacement
  RF->>PRES: Validated pressure restored
  REL->>ESC: Re enable guarded radius publication after relearn
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`TPMS_RadiusPub`):** ports `Press_1..4`, `IdValid_1..4`, `StalenessMs`, `E2EStatus`, `AuthStatus`; runnable `RE_TpmsRadiusPub_1s`; internal data `uint16 pub_enable`, `uint16 pub_enable_inv`, `uint16 staleness_ms`, `uint16 radius_factor_scaled`; return codes `TPMS_OK (0)`, `TPMS_NOT_OK (1)`, `TPMS_DEFAULT (2)`; error handling = publish radius factor 1000 (1.0 scaled) and valid=false, report Dem; static four-wheel arrays and bounded loops only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted publication enable, staleness fallback and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Tpms_Types.h"

#define TPMS_ENABLE_MAGIC        (0xA55AU)
#define TPMS_ENABLE_INVERSE      (0x5AA5U)
#define TPMS_OK                  (0U)
#define TPMS_NOT_OK              (1U)
#define TPMS_DEFAULT             (2U)
#define TPMS_NUM_WHEELS          (4U)
#define TPMS_RADIUS_ONE_SCALED   (1000U)  /* 1.0 times 1000 */
#define TPMS_STALE_LIMIT_MS      (5000U)  /* illustrative */

static uint16 Tpms_PubEnable;
static uint16 Tpms_PubEnableInv;

static void Tpms_ClearEnable(void)
{
    Tpms_PubEnable = 0U;
    Tpms_PubEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Tpms_RadiusPub_1s(const Tpms_WheelType wheels[TPMS_NUM_WHEELS],
                        uint16 e2e_status,
                        uint16 staleness_ms,
                        uint16 * const radius_factor_out,
                        uint8 * const valid_out)
{
    uint8 idx;
    uint8 ret = TPMS_OK;

    if ((wheels == NULL_PTR) || (radius_factor_out == NULL_PTR) ||
        (valid_out == NULL_PTR)) {
        Tpms_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_TPMS_B1342, DEM_EVENT_STATUS_FAILED);
        return TPMS_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (staleness_ms > TPMS_STALE_LIMIT_MS) ||
        (Tpms_PubEnable != TPMS_ENABLE_MAGIC) ||
        (Tpms_PubEnableInv != TPMS_ENABLE_INVERSE)) {
        Tpms_ClearEnable();
        *radius_factor_out = TPMS_RADIUS_ONE_SCALED;
        *valid_out = 0U;
        (void)Dem_ReportErrorStatus(DEM_EVENT_TPMS_U0121, DEM_EVENT_STATUS_FAILED);
        return TPMS_DEFAULT;
    }
    for (idx = 0U; idx < TPMS_NUM_WHEELS; ++idx) {
        if (wheels[idx].IdValid == 0U) {
            *radius_factor_out = TPMS_RADIUS_ONE_SCALED;
            *valid_out = 0U;
            return TPMS_DEFAULT;
        }
    }
    *radius_factor_out = wheels[0U].RadiusFactorScaled;
    *valid_out = 1U;
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **TPMS is primarily regulated by warning-time performance, not by millisecond ASIL-D FTTI (G6/G11).** FMVSS 138 requires a low-pressure tell-tale within **20 minutes** at 25 % under cold placard or MAP 140/160/200/240 kPa ([eCFR 571.138](https://www.ecfr.gov/current/title-49/section-571.138), accessed 2026-12-26); UN R64 (02) requires **10 minutes** for puncture (20 % or 150 kPa, whichever higher), **60 minutes cumulative** for 20 % diffusion and **10 minutes** for malfunction, active from <= 40 km/h ([EUR-Lex UN R64 02](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng), accessed 2026-12-26); UN R141 tightens to **10 minutes** with 150 kPa C1 / 220 kPa C2 floors ([EUR-Lex UN R141](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng), accessed 2026-12-26). Treating ASIL-B as settled or applying a blanket 10–20 ms FTTI to the pressure warning path is wrong; only the wheel-ID/radius-correction publication to `ECU-CH-ESC` needs a bounded staleness timeout *(illustrative 5 s)*.
- **433 MHz and LF wake coils are variant parameters, not regulatory constants (G10).** FMVSS 138 and UN R64/R141 specify performance rather than a single RF frequency; 315/433 MHz regional allocations exist and must be type-approved per market ([web-evidence §1.6 and G10](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Stowed spare and winter-wheel policy are also market/OEM options.
- **Safety relevance comes from the ESC/VDC handoff (G6).** Typical production TPMS is QM with a regulated warning lamp; if `ECU-CH-TPMS` publishes tire-radius correction into slip/yaw models, the publication path needs freedom-from-interference evidence or must be restricted to QM warning only, with `ECU-CH-ESC` retaining its own radius reference ([ISO 26262-6 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9 Clause 6](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **RF link and CAN FD protection are complementary.** Wheel transmitter frames need rolling counter/CRC/ID validation against replay and spoofing; CAN FD pressure and wheel-ID PDUs use AUTOSAR E2E Profile 5 (3-byte overhead, CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) plus SecOC MAC + freshness at the gateway ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26). E2E detects link faults only; consumer timeout and radius fallback are mandatory.
- **OFF-mode availability is a real power constraint.** `REQ-CH-ENV-005` requires TPMS to remain alive in `OFF` mode for warning supervision, so quiescent current and transmitter battery supervision must be qualified over the LV 124 / ISO 16750 temperature and humidity profile ([web-evidence §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).

## References

1. US eCFR 49 CFR 571.138 — Tire pressure monitoring systems (25 % under cold placard or MAP 140/160/200/240 kPa within 20 min, stowed spare exclusion) — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-571.138) — accessed 2026-12-26.
2. UN Regulation No. 64 (02 series) — TPMS puncture 20 % or 150 kPa within 10 min, diffusion 20 % within 60 min cumulative, malfunction within 10 min, operation from <= 40 km/h, UN R10 EMC — [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng) — accessed 2026-12-26.
3. UN Regulation No. 141 (2021/1463) — TPMS 20 % loss within 10 min with minimum 150 kPa C1 / 220 kPa C2 — [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng) — accessed 2026-12-26.
4. ISO 26262-6:2018 7.4.8–7.4.9 — Software coexistence and MPU-backed partitioning — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 Clauses 5–7 — ASIL decomposition, coexistence and dependent failure analysis — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profile 5 control fields, CRC-16 0x1021, implicit Data ID and MaxDeltaCounter — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. UNECE UN R10 vehicle regulations portal — EMC immunity and emissions — [unece.org](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
10. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, QM vs ASIL-B split for the ESC/VDC radius-correction path, `HAZ-TPMS-001/002` and regional RF spectrum approvals are not public: allocations are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, RF frame counter/CRC layout, E2E Data IDs, SecOC freshness values, 315/433 MHz band selection, RF debounce 2–10 s, radius-correction staleness 5 s, battery thresholds and power/memory figures are *(illustrative)* / *(assumption)*.
- Wheel-ID auto-location algorithm, winter/spare-wheel policy, dual-market variant switching and `ECU-CH-TPMS` trace retention when receiver functions integrate with `ZCU-RR` require D2 domain owner and regional type-approval agreement.
