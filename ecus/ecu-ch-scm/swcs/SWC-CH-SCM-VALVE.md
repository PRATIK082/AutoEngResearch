# SWC-CH-SCM-VALVE

**Parent ECU:** `ECU-CH-SCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

### 6.4 `SWC-CH-SCM-VALVE` — Valve Block Lockout and Safe Hold

**Purpose:** drive fill and dump solenoids with current feedback, mutual-exclusion lockout, dual-inverted enable words and timed end-position confirmation; fail to safe hold (all valves closed) on any fault.

```mermaid
flowchart LR
  DELTA["Per corner height delta"] --> LOCK["Fill and dump mutual exclusion"]
  TANK["Tank pressure available"] --> LOCK
  EN{"Dual inverted enable and monitor pass"}
  LOCK --> EN
  EN -->|"YES"| DRV["Timed valve drive with current readback"]
  EN -->|"NO"| SAFE["Close all valves hold current height"]
  DRV --> CONF["Confirm height convergence and update DIA"]
  SAFE --> DTC["Dem event and yellow warning"]
```

```mermaid
flowchart TD
  START["50 ms valve runnable"] --> AVAIL{"Tank pressure available and heights plausible"}
  AVAIL -->|"NO"| HOLD["Clear enable words and close all valves"]
  AVAIL -->|"YES"| CONFLICT{"Fill and dump requested for same corner"}
  CONFLICT -->|"YES"| HOLD
  CONFLICT -->|"NO"| CUR{"Valve current within expected band"}
  CUR -->|"NO"| HOLD
  CUR -->|"YES"| DUTY{"On-time and duty within limit"}
  DUTY -->|"NO"| DER["Derate duty and close valve"]
  DUTY -->|"YES"| DRIVE["Energise selected valve within timed window"]
  HOLD --> DTC["Dem C1C00 plus freeze frame"]
  DER --> DTC
```

```mermaid
sequenceDiagram
  autonumber
  participant LVL as SWC CH SCM LEVEL
  participant SUP as SWC CH SCM SUPPLY
  participant VLV as SWC CH SCM VALVE
  participant DRV as Valve and compressor driver
  participant DIA as SWC CH SCM DIA
  LVL->>VLV: Corner FL fill request height delta
  SUP->>VLV: Tank pressure available
  VLV->>VLV: Mutual exclusion and dual inverted enable check
  VLV->>DRV: Energise FL fill valve with current readback
  Note over LVL,DIA: Inject valve current out of range
  DRV-->>VLV: Current above expected band beyond debounce
  VLV->>DRV: Clear enable words and close all valves
  VLV->>DIA: Dem event C1C00 valve circuit and yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | Per-corner height delta from `LEVEL`, `TankAvailable` from `SUPPLY`, valve current readback and duty counters |
| Outputs | Fill/dump valve commands, dual-inverted valve-enable words, `CH_SCM_ValveCmd`, Dem events |
| Scheduling | `Task_Valve` 50 ms *(illustrative)*; WCET 0.8 ms *(illustrative)* |
| Calibration | Max valve on-time, duty cool-down, current expected band, end-position timeout, dual-inverted magic words |
| Failure modes | Stuck valve, coil open/short, current-sense drift, simultaneous fill/dump command, duty overrun |
| DTC / UDS | `C1C00` *(illustrative)*; `0x19`, `0x31` valve block leak test in SERVICE only |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-SAF-003`, `REQ-SCM-DIA-003`. **Status**: Approved *(pending rig sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C1C00` | Tank pressure out of range, compressor stall/over-temperature, valve current fault, height implausibility or leak | `SUPPLY`, `LEVEL`, `VALVE` | Hold tank pressure and current height, inhibit valves, yellow warning | `0x19`, freeze frame; `0x31` leak/prime RID in SERVICE only |
| `U0100` | Lost communication with height sensor cluster or powertrain node | `DIA` | Exclude affected corner, hold axle | `0x19`, `0x14` |
| `U0121` | Lost or unauthenticated `ECU-CH-VDC` / `HPC-CENTRAL` advisory mode | `DIA`, `LEVEL` | Cancel advisory aero mode, retain driver height selection | `0x19`, `0x22` mode DID |
| `B1342` | ECU internal watchdog / dual-inverted enable fault | `VALVE`, `DIA` | Close all valves, hold current height, yellow warning | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) and `0x29` Authentication (APCE certificate / ACR challenge-response) are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26); routines requiring elevated privilege reject requests authenticated only by `0x27` where `0x29` is mandated by OEM policy.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Scm_Types.h"

#define SCM_VALVE_ENABLE_MAGIC   (0xA55AU)
#define SCM_VALVE_INVERSE        (0x5AA5U)
#define SCM_NUM_CORNERS          (4U)
#define SCM_OK                   (0U)
#define SCM_NOT_OK               (1U)

static uint16 Scm_ValveEnableWord;
static uint16 Scm_ValveInverseWord;

static void Scm_CloseAllValves(void)
{
    Scm_ValveEnableWord = 0U;
    Scm_ValveInverseWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Scm_ValveGate_50ms(const Scm_ValveReqType *req,
                         uint16 e2e_status,
                         uint8 tank_available,
                         uint8 height_plausible,
                         const uint16 valve_current[SCM_NUM_CORNERS])
{
    uint8 idx;
    uint8 ret = SCM_OK;

    if ((req == NULL_PTR) || (valve_current == NULL_PTR)) {
        Scm_CloseAllValves();
        Dem_ReportErrorStatus(DEM_EVENT_SCM_B1342, DEM_EVENT_STATUS_FAILED);
        return SCM_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (tank_available == 0U) || (height_plausible == 0U)) {
        Scm_CloseAllValves();
        Dem_ReportErrorStatus(DEM_EVENT_SCM_C1C00, DEM_EVENT_STATUS_FAILED);
        return SCM_NOT_OK;
    }
    for (idx = 0U; idx < SCM_NUM_CORNERS; ++idx) {
        if (((req->Fill[idx] != 0U) && (req->Dump[idx] != 0U)) ||
            (valve_current[idx] > SCM_VALVE_CURRENT_MAX)) {
            ret = SCM_NOT_OK;
            break;
        }
    }
    if (ret == SCM_OK) {
        Scm_ValveEnableWord = SCM_VALVE_ENABLE_MAGIC;
        Scm_ValveInverseWord = SCM_VALVE_INVERSE;
    } else {
        Scm_CloseAllValves();
        Dem_ReportErrorStatus(DEM_EVENT_SCM_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 — SCM is a functional/vECU allocation inside a regional ZCU.** Production active chassis systems are commonly coordinated by a central chassis platform with axle-local controllers, and `ASUS` + `SCM` + `CDC` may share one suspension controller package ([D2 web-evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md); [ZF electric park brake / chassis portfolio](https://www.zf.com/products/en/cars/products_64237.html), accessed 2026-12-26). `ECU-CH-SCM` remains the single source of truth for tank-pressure, ride-height supply, DTC ownership and `ATP`/`STP` coverage.
- **G6 — ASIL-B is not a settled classification.** The catalogue's `ASIL-B` *(illustrative)* for `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB` must be re-run against OEM HARA because 48 V active chassis actuators deliver up to 1,400 Nm roll torque and > 1.5 kW peak per axle and are subject to UN R79 Annex 4 Auxiliary Steering Equipment failure tests at 100 m radius / 80 km/h ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [Audi 48 V active roll portal](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r), accessed 2026-12-26). `HAZ-CH-SCM-001` explicitly records this open HARA item.
- **G9 — E2E Profile 4 payload budget.** Profile 4 adds a 12-byte header (16-bit length, 16-bit counter, CRC-32 poly 0xF4ACFB13, 32-bit explicit Data ID) supporting up to 4096 bytes user data; Profile 5 adds 3 bytes (8-bit counter, CRC-16 poly 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26); independent engineering guidance reports the 12-byte P04 header consumes 19–60 percent of 20–64-byte CAN FD payloads and leaves LIN payload infeasible ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). For 50 ms SCM CAN FD frames, P05 is the right default; P04 is reserved for Ethernet/advisory high-integrity PDUs and cannot fit 8-byte Classic CAN or LIN frames. E2E is detection only; consumer timeout and reaction are mandatory.
- **G13 — mixed 12 V / 48 V supply independence.** Active chassis controllers draw 12 V Terminal 30 logic and 48 V Terminal 40 power; a shared 12 V eFuse fault could remove both logic and backup if not separated from `PWR-LV-CRITICAL` ([D2 web-evidence §4 G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). `REQ-SCM-SAF-004` and `REQ-SCM-ENV-003` therefore mandate supply FMEA and eFuse separation.
- **Software partitioning evidence.** Any ASIL-B coexistence with QM `ASUS`/`CDC` tasks in a shared ZCU requires MPU configuration review, worst-case response-time analysis, DMA/E2E/timeout fault injection and FFI evidence per [ISO 26262-9:2018 Clause 6](https://www.iso.org/standard/68391.html) and [ISO 26262-6:2018 7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) (accessed 2026-12-26).

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G4, G6, G9, G13; quantitative envelope table `[R25]`.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`WEB-A6`, `ZCU-RL`, `S32K3`, `CAN FD / LIN`, `ASIL-B`).
3. UN R79 steering equipment (2025/3, Annex 4 ASE) — https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng ; UN R10 EMC reference via UN R13-H Annex 6 — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng
4. ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-9:2018 (Clause 5.4.9, Table 1, Clause 6) — https://www.iso.org/standard/68391.html ; ISO 26262-6:2018 (7.4.9) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
5. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
6. ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html ; UN R156 01 series — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
7. Active chassis production references: Audi 48 V electromechanical active roll stabilisation — https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r ; ZF chassis products — https://www.zf.com/products/en/cars/products_64237.html ; NHTSA 48 V active suspension bulletin — https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf
8. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- ASIL-B classification, `SG-CH-SCM-001`, 50 ms/100 ms cycles, 100 ms FTTI and safe-hold behaviour are *(illustrative)* / *(assumption)* pending OEM HARA (D2 G6), rig validation and supply FMEA (D2 G13).
- All DTC hex codes, E2E Data IDs, LIN frame IDs, CAN FD frame sizes, pressure hysteresis bounds, compressor derate/trip temperatures, valve on-time and duty limits, current bands and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: exact E2E profile per PDU and MaxDeltaCounter table, MPU/WCET FFI evidence for shared `ASUS`+`SCM`+`CDC` ZCU packaging, 12 V/48 V eFuse boundary with `PWR-LV-CRITICAL`, mechanical relief-valve rating and DoIP gateway routing.
