# SWC-CH-EPB-DIA

**Parent ECU:** `ECU-CH-EPB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

### 6.4 `SWC-CH-EPB-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise CAN FD/DoIP E2E + SecOC, implement UDS services with authenticated workshop safing, latch Dem events/freeze frames, publish RXSWIN DIDs and manage signed variant coding and clamp-map NvM. **Implements**: `REQ-EPB-DIA-001..004`, `REQ-EPB-SEC-003/004`, `REQ-EPB-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 plus standstill safing"}
  AUTH -->|"PASS"| RW["0x2E clamp map and 0x31 learn routines"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security log"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem event plus warning"]
  NVM["Signed NvM clamp map and variant coding"] --> RW
  DEM --> LAMP["Park warning tell tale"]
```

```mermaid
flowchart TD
  START["UDS request or E2E supervision"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to SAFETY and CTRL, keep clamp state, Dem U0121"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["0x10 0x19 0x22 and RXSWIN DID"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["NRC 0x33 or 0x34, log event"]
  AUTH -->|"YES"| EXEC["Clamp learn or release check with abort on motion"]
  SAFE --> END["Freeze frame and lamp"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH EPB DIA
  participant SAFETY as SWC CH EPB SAFETY
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl clamp current learn
  DIA->>DIA: Check standstill and service brake safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 routine
  DIA->>SAFETY: Request release inhibit and self lock confirmation
  SAFETY-->>DIA: Safing granted at standstill
  DIA->>NVM: Verify calibration signature and store learn point
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject wheel motion during routine
  DIA->>SAFETY: Abort routine and restore guarded clamp hold
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, Dem events, `CH_EPB_HoldState` | PDU, event, enum | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, park warning request, RXSWIN DIDs | bool, string | Internal ASIL-D VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | Keep clamp state, cancel ADS release | `U0121`, `U0293` |
| Unauthenticated calibration or routine | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant CTRL as SWC CH EPB CTRL
  participant CLAMP as SWC CH EPB CLAMP
  participant SAFETY as SWC CH EPB SAFETY
  participant DIA as SWC CH EPB DIA
  participant BBW as ECU CH BBW
  DRV->>PED: Stop on 20 percent grade and pull park switch
  PED->>DIA: Standstill and service pressure E2E P05
  DIA->>CTRL: Validated park request plus standstill
  CTRL->>CLAMP: Target clamp plus -25 C cold margin
  CLAMP->>SAFETY: Raw left and right motor duty
  SAFETY->>CLAMP: Guarded drive enable and clamps apply
  Note over PED,BBW: Inject right H bridge open plus CRIT 2 eFuse trip
  CLAMP->>DIA: Dem C1A10 with freeze frame
  SAFETY->>SAFETY: Clear dual inverted enable words
  SAFETY->>BBW: Hold request on service brake path
  SAFETY->>DIA: Yellow park warning plus EDR event
  DIA-->>DRV: Park warning tell tale via cluster
  BBW-->>DRV: Service braking remains available
  Note over CTRL,DIA: Ignition cycle and authenticated workshop repair
  DIA->>CTRL: Calibration signature and supply healthy
  CTRL->>CLAMP: Re compute grade clamp target
  SAFETY->>CLAMP: Re enable guarded drive after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`EPB_ReleaseInterlock`):** ports `ParkRequest`, `StandstillValid`, `GradePct`, `ClampEst_L/R`, `BBW_Pressure`, `DriveTorqueAct`, `E2EStatus`, `CRIT2_Health`; runnable `RE_EpbInterlock_10ms`; internal data `uint16 drive_enable`, `uint16 drive_enable_inv`, `uint16 dem_bitmask`; return codes `EPB_OK (0)`, `EPB_NOT_OK (1)`, `EPB_HOLD_REQ (2)`; error handling = clear both enable words, return `EPB_HOLD_REQ`, request `ECU-CH-BBW` hold and report Dem; no dynamic allocation.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted motor enable, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Epb_Types.h"

#define EPB_ENABLE_MAGIC        (0xA55AU)
#define EPB_ENABLE_INVERSE      (0x5AA5U)
#define EPB_OK                  (0U)
#define EPB_NOT_OK              (1U)
#define EPB_HOLD_REQ            (2U)
#define EPB_MIN_GRADE_PCT       (20U)    /* sourced UN R13-H Annex 3 */

static uint16 Epb_DriveEnable;
static uint16 Epb_DriveEnableInv;

static void Epb_ClearEnable(void)
{
    Epb_DriveEnable = 0U;
    Epb_DriveEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Epb_ReleaseInterlock_10ms(const Epb_InputType *in,
                                uint16 e2e_status,
                                uint8 crit2_health,
                                const uint16 clamp_est[2U],
                                uint16 * const target_clamp)
{
    uint8 ret = EPB_OK;

    if ((in == NULL_PTR) || (target_clamp == NULL_PTR) || (clamp_est == NULL_PTR)) {
        Epb_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_B1342, DEM_EVENT_STATUS_FAILED);
        return EPB_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (crit2_health == 0U)) {
        Epb_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_U0121, DEM_EVENT_STATUS_FAILED);
        return EPB_HOLD_REQ;
    }
    if ((Epb_DriveEnable != EPB_ENABLE_MAGIC) ||
        (Epb_DriveEnableInv != EPB_ENABLE_INVERSE)) {
        return EPB_NOT_OK;
    }
    if (in->StandstillValid == 0U) {
        Epb_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_C1A10, DEM_EVENT_STATUS_FAILED);
        return EPB_HOLD_REQ;
    }
    if (in->ReleaseRequest != 0U) {
        if ((in->DriverReleaseOk == 0U) ||
            (in->BbwPressureOK == 0U) ||
            (in->DriveTorqueBelowCreep == 0U)) {
            Epb_ClearEnable();
            *target_clamp = in->GradeHoldClampCmd;
            (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_C1A10, DEM_EVENT_STATUS_FAILED);
            ret = EPB_HOLD_REQ;
        } else {
            *target_clamp = 0U;
        }
    } else {
        *target_clamp = in->GradeHoldClampCmd;
        if (clamp_est[0U] < in->MinClampCmd || clamp_est[1U] < in->MinClampCmd) {
            (void)Dem_ReportErrorStatus(DEM_EVENT_EPB_C1A10, DEM_EVENT_STATUS_FAILED);
            ret = EPB_HOLD_REQ;
        }
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **ZCU-hosted ASIL-D EPB is an evidence burden, not a free placement (G4).** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL unless freedom from interference is evidenced, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration verification for ASIL-D software partitioning ([ISO 26262-6 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), [ISO 26262-9](https://www.iso.org/standard/68391.html), accessed 2026-12-26). The WCET bound must include high-rate wheel interrupts and DMA activity from QM zonal tasks ([web-evidence G4 and checklist 10](../web-evidence/02-chassis-braking-dynamics.md)).
- **No clamp-load sensor in most production EPBs (G5).** Motor-on-caliper designs use a self-locking spindle that holds position without current, inferring clamp force from motor current; cold grease at -25 C reduced gear efficiency from 0.75 to 0.525 in a published worked example, turning 11 kN into about 7.7 kN (~30 % loss) with no sensor fault ([EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26). Any safety argument that assumes a measured clamp force or a single cold current cut-off is invalid.
- **Hazard-derived FTTI and mechanical hold endurance (G-11).** EPB is a parking hold with a self-locking mechanical stage, so a 100 ms or 20 ms watchdog timeout does not itself release the clamp; the FDTI/FRTI must instead bound unintended release/apply dynamics on a 20 % grade and be validated by caliper dyno and HIL ([web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26).
- **Supply common cause across 12 V logic and 48 V active chassis (G13).** Active chassis axle controllers draw 12 V Terminal 30 logic and 48 V Terminal 40 power; a shared 12 V eFuse fault can affect both logic and backup ([web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). EPB CRIT-2 hold supply must therefore be included in the supply FMEA together with `PWR-LV-CRITICAL` and `ECU-CH-BBW`.
- **ETBS end-of-energy hold is a regulated role.** UN R13-H 02 (EU 2026/502) requires electrical storage to support 8 full applications with the 9th still achieving secondary braking, a red warning, an acoustic signal <= 60 s later and a low-energy emergency function reducing speed to <= 20 km/h within 60 s ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26); EPB is the standstill hold at the end of that ladder, not a substitute for service-brake energy reserves.

## References

1. UN Regulation No. 13-H 02 series (EU 2026/502) — 20 % gradient parking hold, ETBS 8+1 applications, red/acoustic warning ladder and low-energy emergency function — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
2. ISO 26262-4:2018 6.4.2 — FTTI, FHTI and emergency operation tolerance time interval — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
3. ISO 26262-5:2018 — Hardware-level safety metrics PMHF, SPFM, LFM — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
4. ISO 26262-6:2018 7.4.8–7.4.9 — Software coexistence, MPU-backed ASIL-D partitioning and integration evidence — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 Clauses 5–7 — ASIL decomposition, coexistence and dependent failure analysis — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 control fields and byte order — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
10. Electric Parking Brake Safety: The Force Nobody Measures — self-locking spindle, current-to-clamp inference and -25 C cold-grease worked example — [iso26262.academy](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate) — accessed 2026-12-26.
11. Design and Control of an Electric Park Brake — 17 +/- 2 kN clamp design, 100,000 cycles and 0.15 g dynamic hold — [researchgate.net](https://www.researchgate.net/publication/296664252_Design_and_Control_of_an_Electric_Park_Brake) — accessed 2026-12-26.
12. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, `HAZ-EPB-001/002`, ZCU-RL MPU/WCET/FFI sign-off and item-level ASIL-D/FTTI derivation are not public: ASIL-D, 100–300 ms supervision budget and FFI claims are *(illustrative)* / *(assumption)* pending evidence.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, clamp-current map coefficients, ageing factors, apply time 0.3–0.8 s, CRIT-2 hold window and power/thermal figures are *(illustrative)* / *(assumption)*.
- Production EPB packaging varies between standalone ZCU-RL partition, integrated brake controller and hydraulic-fallback BBW; exact release interlocks, 48 V/12 V supply FMEA boundary and `ECU-CH-EPB` trace retention under merge require D2 domain owner agreement.
