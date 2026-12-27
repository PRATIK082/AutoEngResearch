# SWC-CH-RWS-DIA

**Parent ECU:** `ECU-CH-RWS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

### 6.4 `SWC-CH-RWS-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise E2E + SecOC on VDC/ESP channels, implement UDS/DoIP services with authenticated workshop safing, latch DTC/freeze frames, publish RXSWIN DIDs and protect signed angle-limit calibration. **Implements**: `REQ-RWS-DIA-001..004`, `REQ-RWS-SEC-003/004`, `REQ-RWS-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 plus standstill safing"}
  AUTH -->|"PASS"| RW["0x2E limit curves and 0x31 learn"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security log"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem U0121 or U0293 and neutral request"]
  NVM["NvM signed limit curves and variant coding"] --> RW
  DEM --> LAMP["UN R79 RWS warning lamp"]
```

```mermaid
flowchart TD
  START["UDS request or periodic E2E check"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to LIM and PLAUS, neutral rear angle, Dem U0121"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["0x10 0x19 0x22 and RXSWIN DID"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["NRC 0x33 or 0x34, log security event"]
  AUTH -->|"YES"| EXEC["Neutral or angle offset learn with motion abort"]
  SAFE --> END["Freeze frame and warning"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH RWS DIA
  participant PLAUS as SWC CH RWS PLAUS
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl rear rack neutral learn
  DIA->>DIA: Check standstill safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 routine
  DIA->>PLAUS: Request inverter inhibit during learn
  PLAUS-->>DIA: Inhibit granted at standstill
  DIA->>NVM: Verify calibration signature and store neutral offset
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject wheel motion during routine
  DIA->>PLAUS: Abort routine and restore guarded neutral gate
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, Dem events, `CH_RWS_State` | PDU, event, enum | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, UN R79 warning request, RXSWIN DIDs | bool, string | Internal ASIL-D VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | Neutral rear angle, cancel ADS lateral request | `U0121`, `U0293` |
| Unauthenticated calibration write | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant VDC as ECU CH VDC and ESP
  participant LIM as SWC CH RWS LIM
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  participant DIA as SWC CH RWS DIA
  participant INV as Rear steering inverter
  DRV->>VDC: Steer on low speed manoeuvre
  VDC->>DIA: Rear angle request E2E P04 and SecOC
  DIA->>LIM: Validated request under 113 ms FTT envelope
  LIM->>CTRL: Clipped rear angle target
  CTRL->>PLAUS: Raw inverter duty
  PLAUS->>INV: Guarded drive enable
  Note over VDC,INV: Inject dual angle channel divergence plus IMU E2E CRC fault
  PLAUS->>DIA: Dem C1B00 plus freeze frame within 113 ms combined budget
  PLAUS->>INV: Clear dual inverted enable words and command neutral rear angle
  DIA-->>DRV: Yellow RWS warning per UN R79 Annex 4
  VDC-->>DRV: Front steering and ESC stability retained
  Note over PLAUS,DIA: Ignition cycle and authenticated workshop repair
  DIA->>PLAUS: E2E healthy and angle channels replaced
  PLAUS->>CTRL: Re enable guarded neutral and angle control after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`RWS_AngleLimit`):** ports `AngleReqDeg`, `VehSpeedKph`, `E2EStatus`, `EvasiveRateDegS`, `AngleAct_1/2`; runnable `RE_RwsAngleLimit_5ms`; internal data `uint16 drive_enable`, `uint16 drive_enable_inv`, `uint16 dem_bitmask`, `sint16 limit_deg`; return codes `RWS_OK (0)`, `RWS_NOT_OK (1)`, `RWS_NEUTRAL (2)`; error handling = zero target angle, clear both enable words, report Dem and request UN R79 warning; static allocation and const speed-limit tables only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted inverter enable, FTT-derived speed limit and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Rws_Types.h"

#define RWS_ENABLE_MAGIC        (0xA55AU)
#define RWS_ENABLE_INVERSE      (0x5AA5U)
#define RWS_OK                  (0U)
#define RWS_NOT_OK              (1U)
#define RWS_NEUTRAL             (2U)
#define RWS_FTT_TOTAL_MS        (113U)  /* sourced EP2999614A1: 13 ms + 100 ms */
#define RWS_LIMIT_TABLE_SIZE    (8U)

static uint16 Rws_DriveEnable;
static uint16 Rws_DriveEnableInv;
static const sint16 Rws_SpeedLimitDeg[RWS_LIMIT_TABLE_SIZE] = {
    100, 90, 60, 45, 30, 29, 29, 29  /* illustrative scaled deg times 10 */
};

static void Rws_ClearEnable(void)
{
    Rws_DriveEnable = 0U;
    Rws_DriveEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Rws_AngleLimit_5ms(const Rws_InputType *in,
                         uint16 e2e_status,
                         uint8 dual_plaus_ok,
                         sint16 * const cmd_out)
{
    uint8 idx;
    uint8 ret = RWS_OK;
    sint16 limit;

    if ((in == NULL_PTR) || (cmd_out == NULL_PTR)) {
        Rws_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_B1342, DEM_EVENT_STATUS_FAILED);
        return RWS_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (dual_plaus_ok == 0U) ||
        (Rws_DriveEnable != RWS_ENABLE_MAGIC) ||
        (Rws_DriveEnableInv != RWS_ENABLE_INVERSE)) {
        Rws_ClearEnable();
        *cmd_out = 0;
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_C1B00, DEM_EVENT_STATUS_FAILED);
        return RWS_NEUTRAL;
    }
    idx = (uint8)(in->VehSpeedKph / 20U);
    if (idx >= RWS_LIMIT_TABLE_SIZE) {
        idx = RWS_LIMIT_TABLE_SIZE - 1U;
    }
    limit = Rws_SpeedLimitDeg[idx];
    if (in->AngleReqScaled > limit) {
        *cmd_out = limit;
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_OUT_OF_RANGE, DEM_EVENT_STATUS_FAILED);
        ret = RWS_NOT_OK;
    } else if (in->AngleReqScaled < -limit) {
        *cmd_out = -limit;
        (void)Dem_ReportErrorStatus(DEM_EVENT_RWS_OUT_OF_RANGE, DEM_EVENT_STATUS_FAILED);
        ret = RWS_NOT_OK;
    } else {
        *cmd_out = in->AngleReqScaled;
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G-11 hazard-derived FTTI is decisive for RWS.** The blanket 10–20 ms chassis FTTI in the 01c catalogue is not defensible for RWS; the published ASIL-D angle-limit method in [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) explicitly derives **13 ms actuator FTT + 100 ms minimum ESP FTT = 113 ms** combined reaction threshold and bounds rear-angle limits using a **0.13 g** lateral-acceleration safety metric and **130 km/h** characteristic velocity ([web-evidence §3 and G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Note a source-reading nuance: the patent text says "13 ms for a 20% maximum RWS actuator rotation speed", while the D2 web-evidence table records "20 deg/s"; OEM HARA and actuator data sheet must resolve the exact rated speed before FTT sign-off.
- **UN R79 Annex 4 ASE defines the type-approval failure behaviour.** Auxiliary Steering Equipment must not cause a sudden significant change in vehicle behaviour on failure, verified with a **100 m radius circular test at 80 km/h** for M1/N1 plus a transient test, with warnings for control cut-off, energy supply failure and external wiring break ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). Steering effort limits are **15 daN intact / 30 daN failed**, and energy-reserve manoeuvres are **24 or 25 figure-of-eight loops** at 40 m diameter and 10 km/h. A pure software "return to neutral" claim is insufficient without mechanical/actuator neutral behaviour under power loss.
- **AUTOSAR E2E is detection only and header cost matters.** Profile 4 carries a 12-byte header (CRC-32P4, 16-bit counter, 32-bit Data ID, length) versus Profile 5's 3-byte overhead (CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). For 2–5 ms rear-angle frames inside a 13 ms actuator FTT, MaxDeltaCounter and consumer timeout must be budgeted together with CAN FD payload; periodic E2E-protected frames are required rather than event-triggered DDS alone ([web-evidence G8/G9](../web-evidence/02-chassis-braking-dynamics.md)).
- **Production rear-steer envelope is bounded.** Academic and OEM-adjacent studies bound rear steer angle to **+/-2.9° to +/-5°** at high speed (up to **+/-10°** for low-speed manoeuvring) with rate **>= 25 deg/s**, and AWD/i-AWD optimiser constraints of **0–300 Nm** and **+/-150 kNm/s** slew are *(assumption — academic optimiser constraints, not type-approval limits)* ([web-evidence §1.3 and §3](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Treat all angle-limit table values in §8 as *(illustrative)* pending OEM calibration.
- **ESP/VDC remains the stability authority.** RWS does not independently decide yaw stability; it executes clipped angles under `ECU-CH-VDC` / ESP supervision, so the 100 ms ESP FTT and the 13 ms actuator FTT form one end-to-end chain that must be verified jointly in HIL and vehicle tests.

## References

1. EP2999614A1 — Rear wheel steering control (13 ms actuator FTT, 100 ms ESP FTT, 113 ms ASIL-D threshold, 0.13 g safety metric, 130 km/h characteristic velocity, evasive steering rate) — [patents.google.com](https://patents.google.com/patent/EP2999614A1/en) — accessed 2026-12-26.
2. UN Regulation No. 79 (consolidated 2025/3, including Annex 4 Auxiliary Steering Equipment) — 100 m radius / 80 km/h ASE failure test, 15/30 daN effort, 24/25 figure-of-eight manoeuvres and warnings — [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
3. ISO 26262-4:2018 6.4.2 — FTTI, FHTI and emergency operation tolerance time interval — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
4. ISO 26262-5:2018 — Hardware-level safety metrics PMHF, SPFM, LFM — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, decomposition and coexistence — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 control fields, CRC polynomials and MaxDeltaCounter — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
10. MDPI Vehicles 2021 4WS/ESC/TVD and Mechatronics 2019 over-actuation study — rear angle +/-2.9° to +/-5° and rate envelopes *(illustrative)* — [mdpi.com](https://www.mdpi.com/1996-1073/14/19/6306), [doi.org](https://doi.org/10.1016/j.mechatronics.2019.02.006) — accessed 2026-12-26.
11. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, `HAZ-RWS-001/002`, rated actuator rotation speed ("20% maximum" patent wording vs "20 deg/s" web-evidence reading) and exact FDTI/FRTI allocation inside the 113 ms combined threshold are *(illustrative)* / *(assumption)* pending joint ESP + RWS HIL measurement.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, angle-limit table values, yaw-rate bounds (< 5 / < 3 deg/s), dual-channel divergence threshold, evasive decay constant and power/memory figures are *(illustrative)* / *(assumption)*.
- Mechanical return-to-neutral behaviour under loss of electrical power, UN R79 Annex 4 warning lamp policy and `VAR-CVAN-001` neutral-only coding require D2 domain owner and rear-axle supplier integration agreement.
