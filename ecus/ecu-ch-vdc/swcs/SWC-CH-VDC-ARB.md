# SWC-CH-VDC-ARB

**Parent ECU:** `ECU-CH-VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

### 6.4 `SWC-CH-VDC-ARB` — Authority Arbiter and Independent Safety Monitor

**Purpose:** enforce one authority owner per degree of freedom using a fixed priority ladder, check every published limit on an independent lockstep monitor core with dual-inverted enable words, and fail silent to driver authority inside FTTI.

```mermaid
flowchart LR
  PLAN["Allocation plan from COORD"] --> PRIO["Fixed priority owner table"]
  ABS["ABS ceiling from ESC EBCM"] --> PRIO
  DRV["Driver brake and steer path"] --> PRIO
  PRIO --> MON{"Independent monitor cross check"}
  MON -->|"PASS"| ENABLE["Dual inverted enable words and publish limits"]
  MON -->|"FAIL"| SAFE["Clear enable words return driver authority and yellow lamp"]
  ENABLE --> PUB["CAN FD E2E P04 P05 output"]
  SAFE --> PUB
```

```mermaid
flowchart TD
  IN["5 ms arbitration and monitor runnable"] --> ABS{"ABS wheel slip ceiling active"}
  ABS -->|"YES"| LOCK["Lock brake authority to ABS ceiling"]
  ABS -->|"NO"| YAW{"Yaw stability request active"}
  YAW -->|"YES"| YAWLOCK["Grant differential brake and bounded trim"]
  YAW -->|"NO"| DRVLOCK["Driver-only authority with comfort trim"]
  LOCK --> CHK{"Dual inverted enable and monitor agreement"}
  YAWLOCK --> CHK
  DRVLOCK --> CHK
  CHK -->|"YES"| OUT["Publish bounded limits and ARB state"]
  CHK -->|"NO"| LIMP["Clear enables fail silent return driver authority"]
  LIMP --> DTC["Dem event and yellow stability warning"]
```

```mermaid
sequenceDiagram
  autonumber
  participant COORD as SWC CH VDC COORD
  participant ARB as SWC CH VDC ARB
  participant MON as Lockstep Monitor Core
  participant EBCM as ECU CH EBCM
  participant E2E as SWC CH VDC E2E
  COORD->>ARB: Allocation plan brake steer torque
  ARB->>ARB: Apply fixed priority ladder
  ARB->>MON: Candidate limits and dual inverted enable
  MON-->>ARB: Independent plausibility cross check pass
  ARB->>EBCM: CH_VDC_YawTarget and CH_VDC_TorqueLimit E2E
  Note over COORD,E2E: Inject arbitration deadlock or monitor mismatch
  ARB->>MON: Conflicting enable words
  MON-->>ARB: Mismatch detected
  ARB->>ARB: Clear enable words and return driver authority
  ARB->>E2E: Dem event C0460 and yellow warning
```

| Aspect | Specification |
|---|---|
| Inputs | Allocation plan from `COORD`, ABS ceiling from `ESC`/`EBCM`, driver brake/steer state, monitor-core watchdog feedback |
| Outputs | `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_CAMB_Limit`, `CH_VDC_ARB_State`, Dem events, lamp request |
| Scheduling | `Task_Arb` 5 ms on lockstep core pair *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Priority ladder order (fixed in code, variant-selectable only by signed coding), monitor mismatch debounce, MRM escalation timer |
| Failure modes | Arbitration deadlock, monitor disagreement, stale ABS ceiling, dual-inverted enable corruption, bus-off |
| DTC / UDS | `C0460`, `U0121`, `U0293`, `B1342` ECU internal fault *(illustrative)*; `0x19` freeze frame, `0x31` priority integrity RID |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-SAF-003`, `REQ-VDC-DIA-002`. **Status**: Approved *(pending HARA and HIL sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C0460` | Steering-angle / arbitration plausibility or monitor mismatch | `FUSE`, `ARB` | Clear enable words, return driver authority, yellow lamp | `0x19`, freeze frame; `0x31` priority RID blocked when active |
| `C0055` | Wheel-speed / reference-speed divergence | `FUSE` | Inhibit yaw coordination, retain ABS and driver path | `0x19`, `0x22` speed DID |
| `C1145` | IMU yaw-rate offset or SPI/E2E failure | `FUSE`, `E2E` | Cancel ADAS stability and supplemental yaw request | `0x19`, `0x31` yaw-offset learn in SERVICE only |
| `C1B00` | RWS/camber limit violation or angle feedback out of envelope | `COORD`, `ARB` | Speed-dependent neutral angle limit, driver steering retained | `0x19`, `0x22` limit DID |
| `U0100` | Lost communication with IMU / powertrain node | `E2E` | Fail-silent affected limits, retain driver path | `0x19`, `0x14` |
| `U0121` | Lost communication with `ECU-CH-EBCM` / `ESC` | `E2E`, `ARB` | Cancel coordinated yaw request, keep ABS/ESC local control | `0x19` |
| `U0293` | Lost / unauthenticated / stale `ECU-CH-CA` ADAS message | `E2E`, `COORD` | Cancel ADAS authority only; no effect on driver braking | `0x19`, `0x22` confidence DID |
| `B1342` | ECU internal lockstep / watchdog / dual-inverted enable fault | `ARB` | Fail silent, clear enable words, yellow warning | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) is used for legacy workshop routines; `0x29` Authentication (APCE certificate / ACR challenge-response) is used for PKI-equipped diagnostic access. They are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26) and are not interchangeable.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Vdc_Types.h"

#define VDC_ENABLE_MAGIC      (0xA55AU)
#define VDC_ENABLE_INVERSE    (0x5AA5U)
#define VDC_NUM_LIMITS        (4U)
#define VDC_OK                (0U)
#define VDC_NOT_OK            (1U)

static uint16 Vdc_EnableWord;
static uint16 Vdc_EnableInvWord;

static void Vdc_ClearAuthority(void)
{
    Vdc_EnableWord = 0U;
    Vdc_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Vdc_ArbGate_5ms(const Vdc_PlanType *plan,
                      uint16 e2e_status,
                      uint8 sensor_confidence,
                      uint8 abs_ceiling_active,
                      uint16 monitor_check)
{
    uint8 idx;
    uint8 ret = VDC_OK;

    if ((plan == NULL_PTR) || (monitor_check != VDC_MON_OK)) {
        Vdc_ClearAuthority();
        Dem_ReportErrorStatus(DEM_EVENT_VDC_B1342, DEM_EVENT_STATUS_FAILED);
        return VDC_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (sensor_confidence == 0U)) {
        Vdc_ClearAuthority();
        Dem_ReportErrorStatus(DEM_EVENT_VDC_SENSOR, DEM_EVENT_STATUS_FAILED);
        return VDC_NOT_OK;
    }
    for (idx = 0U; idx < VDC_NUM_LIMITS; ++idx) {
        if (plan->Limit[idx] > VDC_LIMIT_MAX) {
            ret = VDC_NOT_OK;
            break;
        }
    }
    if ((ret == VDC_OK) && (abs_ceiling_active != 0U)) {
        Vdc_ClampToAbsCeiling(plan); /* fixed priority: ABS ceiling first */
    }
    if (ret == VDC_OK) {
        Vdc_EnableWord = VDC_ENABLE_MAGIC;
        Vdc_EnableInvWord = VDC_ENABLE_INVERSE;
    } else {
        Vdc_ClearAuthority();
        Dem_ReportErrorStatus(DEM_EVENT_VDC_C0460, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 — functional ID, not 22 separate metal boxes.** Production passenger-car braking consolidates ABS/TCS/ESC/HSA into one electronic brake control module, and chassis dynamics functions are often coordinated across an integrated brake module, EPS and a central chassis controller ([D2 web-evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md); [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), accessed 2026-12-26). `ECU-CH-VDC` is therefore specified as a `SAFETY-ISLAND` functional allocation whose set-points may be co-packaged with `ECU-CH-EBCM` in `VAR-CEV-001`/`VAR-CVAN-001`, while its `Implements` traces, safety goals and DTC ownership remain bound to `ECU-CH-VDC`.
- **G2 — redundancy must be an actual independent channel.** Production BBW spans mutually fallback electromechanical booster plus ESC, integrated power brake plus redundant brake unit, hydraulic-fallback BBW, or dry EMB dual-centre plus four wheel control units ([D2 web-evidence §1.2](../web-evidence/02-chassis-braking-dynamics.md); [Continental brake systems dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), accessed 2026-12-26). `REQ-VDC-SAF-002` therefore does not claim `B(D)+B(D)` credit without independent supply, clock, bus and actuator path plus dependent-failure analysis per [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
- **G9 — E2E Profile 4 payload budget is a real constraint on 2–5 ms CAN FD frames.** Profile 4 adds a 12-byte header (16-bit length, 16-bit counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit explicit Data ID) with up to 4096 bytes user data; Profile 5 adds only 3 bytes (8-bit counter, 16-bit CRC polynomial 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26); independent engineering guidance likewise reports the 12-byte P04 header consumes 19–60 percent of 20–64-byte CAN FD payloads versus under 5 percent for P05 on 64-byte frames ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). On a 64-byte chassis CAN FD frame with 4-byte freshness and 8-byte MAC, P04 leaves 40 bytes for signals; P04 does not fit an 8-byte Classic CAN frame at all. §4.1 budgets this explicitly and assigns P04 only to IMU/ADAS high-integrity PDUs where the quantitative residual-error case justifies it.
- **G8 / G11 — mixed-ASIL and FTTI discipline.** E2E detects faults only; the consumer must implement timeout and reaction. A QM/ASIL-B AP SEooC may coexist with ASIL-D software only with freedom-from-interference evidence ([ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26). The blanket 10–20 ms FTTI is *(illustrative)*; RWS+ESP combined action is a documented 113 ms class example, and per-safety-goal FDTI/FRTI allocation is mandatory.
- **Regulatory scope check.** UN R13-H Annex 9 Part A excludes ESC operation below 20 km/h, in reverse, when disabled by the driver, and during the first <= 2 minutes of start-up plausibility ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26). `COORD`/`ARB` enforce this inhibition explicitly.

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G2, G8, G9, G11, G13.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`WEB-A20`, `SAFETY-ISLAND`, `AURIX TC4x`, `ASIL-D`).
3. UN R13-H §2.25 and Annex 9 Part A — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29 ; 02 series EU 2026/502 — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng
4. UNECE R140 ESC — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf ; UN R13 Rev.9 — https://unece.org/sites/default/files/2024-03/R013r9e.pdf
5. US eCFR 49 CFR 571.126 (FMVSS 126) — https://www.ecfr.gov/current/title-49/section-571.126
6. UN R79 steering equipment (2025/3, Annex 4 ASE) — https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng
7. ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-9:2018 (Clause 5.4.9, Table 1, Clauses 6–7) — https://www.iso.org/standard/68391.html ; ISO 26262-6:2018 — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
8. ISO 21448:2022 SOTIF — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html
9. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
10. UN R156 01 series SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf ; UNECE vehicle regulations — https://unece.org/transport/vehicle-regulations
11. Production packaging and actuator references: https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module ; https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future ; RWS+ESP FTTI design example EP2999614A1 — https://patents.google.com/patent/EP2999614A1/en
12. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
13. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- OEM HARA, item-level safety goals `SG-CH-VDC-001/002`, per-goal FTTI/FDTI/FRTI and decomposition independence are not public: ASIL-D, 10–20 ms FTTI and any `B(D)+B(D)` claim are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, CAN FD frame sizes, 5 ms/10 ms task periods, WCET budgets, confidence thresholds, SOTIF confidence cut-off, 105 C derate and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: exact E2E profile per PDU (P04 vs P05), MaxDeltaCounter and timeout table, SecOC key/freshness management with `ECU-SY-HSM`, DoIP gateway routing, ODD-confidence DID format, and the `ECU-CH-EBCM` co-packaging trace boundary.
