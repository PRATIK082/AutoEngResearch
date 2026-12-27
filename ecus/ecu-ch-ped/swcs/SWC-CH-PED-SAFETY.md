# SWC-CH-PED-SAFETY

**Parent ECU:** `ECU-CH-PED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

### 6.4 `SWC-CH-PED-SAFETY` — Independent Gate, Fallback Switchover and Diagnostics

**Purpose:** monitor demand plausibility on an independent lockstep core with dual-inverted enable words, command the fail-silent isolation/handover to hydraulic or `ECU-CH-BBW-RED` backup, and own E2E/SecOC/UDS/Dem and signed variant coding.

```mermaid
flowchart LR
  DEM["Raw dual demand A B"] --> MON{"Independent monitor cross check"}
  PLAUS["Dual sensor bitfield"] --> MON
  E2E["E2E P05 and SecOC status"] --> MON
  SUP["Supply and isolation status"] --> MON
  MON -->|"PASS"| EN["Dual inverted enable and publish P05"]
  MON -->|"FAIL"| SAFE["Clear demand enable open isolation and request backup"]
  DCM["UDS 0x27 0x29 0x19 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  IN["10 ms safety gate"] --> E{"Dual sensor plausibility OK"}
  E -->|"NO"| FALLBACK["Clear enables fail silent electronic demand open hydraulic isolation"]
  E -->|"YES"| D{"Demand A vs B within conservative bound"}
  D -->|"NO"| FALLBACK
  D -->|"YES"| C{"E2E SecOC and supply OK"}
  C -->|"NO"| FALLBACK
  C -->|"YES"| PASS["Dual inverted enable words publish guarded dual demand"]
  FALLBACK --> WARN["Yellow brake warning Dem freeze frame and backup handover"]
```

```mermaid
sequenceDiagram
  autonumber
  participant DEMAND as SWC CH PED DEMAND
  participant SAF as SWC CH PED SAFETY
  participant ISO as Isolation solenoid
  participant RED as ECU CH BBW RED
  participant DCM as Dcm UDS
  DEMAND->>SAF: Demand_a and Demand_b
  SAF->>SAF: Monitor core dual inverted enable check
  SAF->>ISO: Guarded normal isolation position
  Note over DEMAND,DCM: Inject loss of critical supply
  SAF->>SAF: Supply monitor detects undervoltage
  SAF->>ISO: Clear enable and open hydraulic fallback path
  SAF->>RED: Backup handover request and independent heartbeat
  SAF->>DCM: Dem C0040 plus freeze frame and yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | Raw dual demand, dual sensor plausibility, E2E/SecOC status, supply/isolation feedback, UDS requests |
| Outputs | Guarded `CH_PED_Demand_a/b`, isolation solenoid command, backup handover request, Dem events, RXSWIN |
| Scheduling | `Task_Safe` 10 ms on lockstep monitor core + event UDS *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Dual-inverted magic words, divergence bound/debounce, supply undervoltage threshold, isolation switchover hysteresis |
| Failure modes | Monitor disagreement, dual-inverted enable corruption, supply/eFuse common cause, isolation solenoid stuck, bus-off |
| DTC / UDS | `C0040`–`C0042`, `U0100`, `U0121`, `U0293`, `B1342` *(illustrative)*; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-PED-001`, `REQ-PED-SAF-001`, `REQ-PED-SAF-003`, `REQ-PED-DIA-001`. **Status**: Approved *(pending HARA and HIL sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C0040` | Pedal sensor channel A circuit range/performance fault | `DUAL`, `SAFETY` | Fail-silent electronic demand, hydraulic/backup path, yellow lamp | `0x19` freeze frame; `0x31` zero learn in SERVICE |
| `C0041` | Pedal sensor channel B circuit range/performance fault | `DUAL`, `SAFETY` | Fail-silent electronic demand, hydraulic/backup path, yellow lamp | `0x19`, `0x22` dual-channel DID |
| `C0042` | Dual-channel divergence, stuck sensor or force-feedback motor fault | `DUAL`, `FEEL`, `SAFETY` | Disable demand/feedback, open isolation to backup, yellow lamp | `0x19`, `0x14` |
| `U0100` / `U0121` / `U0293` | Lost communication with booster, EBCM, VCU or ADS node | `SAFETY` | Cancel affected adaptation or ADS authority, retain driver hydraulic path | `0x19` |
| `B1342` | ECU internal lockstep / watchdog / dual-inverted enable fault | `SAFETY` | Fail silent, open isolation to backup path, yellow lamp | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) and `0x29` Authentication (APCE certificate / ACR challenge-response) are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26); calibration and actuator routines require stationary workshop safing in addition to authentication.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Ped_Types.h"

#define PED_ENABLE_MAGIC      (0xA55AU)
#define PED_ENABLE_INVERSE    (0x5AA5U)
#define PED_NUM_CHANNELS      (2U)
#define PED_OK                (0U)
#define PED_NOT_OK            (1U)

static uint16 Ped_EnableWord;
static uint16 Ped_EnableInvWord;

static void Ped_FailSilent(void)
{
    Ped_EnableWord = 0U;
    Ped_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ped_SafeGate_10ms(const Ped_DemandType *dem,
                        const Ped_PlhType *plh,
                        uint16 e2e_status,
                        uint8 supply_ok)
{
    uint8 idx;
    uint8 ret = PED_OK;

    if ((dem == NULL_PTR) || (plh == NULL_PTR)) {
        Ped_FailSilent();
        Dem_ReportErrorStatus(DEM_EVENT_PED_B1342, DEM_EVENT_STATUS_FAILED);
        return PED_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (supply_ok == 0U) ||
        (plh->DualPlausibility != PED_DUAL_OK)) {
        Ped_FailSilent();
        Dem_ReportErrorStatus(DEM_EVENT_PED_C0042, DEM_EVENT_STATUS_FAILED);
        return PED_NOT_OK;
    }
    for (idx = 0U; idx < PED_NUM_CHANNELS; ++idx) {
        if (dem->Demand[idx] > PED_DEMAND_MAX) {
            ret = PED_NOT_OK;
            break;
        }
    }
    if (ret == PED_OK) {
        Ped_EnableWord = PED_ENABLE_MAGIC;
        Ped_EnableInvWord = PED_ENABLE_INVERSE;
    } else {
        Ped_FailSilent();
        Dem_ReportErrorStatus(DEM_EVENT_PED_C0040, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 / G2 — production pedal-simulator packaging and real fallback channels.** Real BBW spans mutually fallback electromechanical booster plus regenerative-capable ESC (full autonomous pressure in about 120 ms, supporting force up to 6.2 kN, 9.8–16 V, < 1 A per 10 bar, <= 450 W motor power), integrated power brake plus redundant brake unit (0.3 g recuperation, up to 150 ms time-to-lock), hydraulic-fallback BBW preserving driver braking on complete electrical loss, and dry EMB dual-centre plus four wheel control units ([Bosch iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf), [Bosch IPB](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake), [Continental brake dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), [SAE 2026-01-0801](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801), [brake-by-wire review: IPB primary + RBU redundant topology](https://psecommunity.org/wp-content/plugins/wpor/includes/file/2304/LAPSE-2023.35072-1v1.pdf), accessed 2026-12-26). A public NHTSA service bulletin likewise shows brake-pedal-position sensor inputs feeding the EBCM for intelligent brake assist and hill-hold start assist ([NHTSA TSB MC-10159602-9999](https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf), accessed 2026-12-26). `ECU-CH-PED` is therefore a `SAFETY-ISLAND` functional allocation commonly co-packaged inside the booster/IPB, not a mandated standalone metal box; `REQ-PED-SAF-004` refuses `B(D)+B(D)` credit without verified independence per [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
- **ETBS reserve and emergency ladder.** If service braking depends exclusively on electrical storage, UN R13-H 02 series (EU 2026/502) requires 8 full applications plus a 9th secondary, EMS monitoring, red warning when two independent circuits no longer ensure secondary performance, acoustic signal <= 60 s after red, and a low-energy emergency function reducing speed to <= 20 km/h within 60 s after acoustic ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). Pedal feel and active-pedal modes must never mask reserve depletion; `REQ-PED-PERF-004` binds the reserve interface.
- **G9 — E2E Profile 4 payload budget.** Profile 4 header is 12 bytes (16-bit length, 16-bit counter, CRC-32 poly 0xF4ACFB13, 32-bit explicit Data ID) supporting up to 4096 bytes user data; Profile 5 header is 3 bytes (8-bit counter, CRC-16 poly 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26); independent engineering guidance reports P04's 12-byte header consumes 19–60 percent of 20–64-byte CAN FD payloads versus under 5 percent for P05 on 64-byte frames ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). For < 10 ms dual pedal CAN FD frames, P05 with two distinct Data IDs is the default; P04 is reserved for high-integrity ADS supervision PDUs and cannot fit 8-byte Classic CAN frames. E2E detects faults only; consumer timeout and reaction are mandatory.
- **G11 / ISO 26262-4 6.4.2 NOTE 3.** The blanket 10–20 ms FTTI is *(illustrative)*; a brake-by-wire supply-dependent safety mechanism invokes a separate emergency operation tolerance time interval when the safe state cannot be reached within FTTI ([ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26). `STP-PED-006` supply FMEA and DFA remain open calibration items.
- **FFI for feel actuator.** `SWC-CH-PED-FEEL` is QM–ASIL-B *(illustrative)* and must not share memory, CPU budget or DMA with ASIL-D demand processing without MPU partitioning and integration evidence per [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html) and [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) (accessed 2026-12-26).

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G2, G9, G11, G13; §1.2, §3.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `SAFETY-ISLAND`, `AURIX TC3x`, `CAN FD, redundant pedal sensors`, `ASIL-D`).
3. UN R13-H 02 series (EU 2026/502, ETBS, warning ladder, ABS Annex 6) — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng ; UN R13-H 2015 consolidated — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29 ; UNECE GRVA-16-07e — https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf
4. ISO 26262-4:2018 (6.4.2 NOTE 3) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf ; ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-6:2018 (7.4.9) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf ; ISO 26262-9:2018 — https://www.iso.org/standard/68391.html ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
5. ISO 21448:2022 SOTIF — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html ; UN R156 01 series — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
6. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
7. Production pedal/booster/BBW references: https://bosch-mobility.com/en/solutions/braking-systems/ibooster ; https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf ; https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_180288_en.pdf ; https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake ; https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future ; https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801 ; https://psecommunity.org/wp-content/plugins/wpor/includes/file/2304/LAPSE-2023.35072-1v1.pdf ; https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf
8. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- OEM HARA, `SG-CH-PED-001/002`, per-goal FTTI/FDTI/FRTI, emergency operation tolerance interval, diverse sensor technology selection and backup handover topology are not public: ASIL-D numeric targets, 10–20 ms FTTI and any decomposition are *(illustrative)* / *(assumption)* pending DFA.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, CAN FD frame sizes, task periods/WCET, divergence > 10 percent / 30 ms, force-travel maps, motor current/thermal thresholds and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: exact E2E profile per PDU and MaxDeltaCounter table, pedal-feel map binding to booster/IPB variants, isolation-solenoid fail-safe state on total power loss, common-cause 12 V eFuse boundary with `ECU-CH-BBW-RED`, DoIP gateway routing and `Implements` boundary for co-packaged `ECU-CH-PED` inside BBW/EBCM.
