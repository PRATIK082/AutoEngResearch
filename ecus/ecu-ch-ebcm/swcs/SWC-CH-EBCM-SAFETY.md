# SWC-CH-EBCM-SAFETY

**Parent ECU:** `ECU-CH-EBCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

### 6.4 `SWC-CH-EBCM-SAFETY` — Independent Gate, Diagnostics and Warning Ladder

**Purpose:** act as the independent ASIL-D safety monitor and communication/diagnostics gateway: check E2E/SecOC, pedal divergence, valve current feedback and ETBS warning ladder; gate every solenoid/pump enable with dual-inverted words; manage UDS/Dem/Dcm/NvM and signed variant coding.

```mermaid
flowchart LR
  REQ["Raw valve pump request"] --> MON{"Independent monitor core check"}
  E2E["E2E P04 P05 and SecOC status"] --> MON
  PED["Dual pedal demand"] --> MON
  CUR["Valve and pump current"] --> MON
  EMS["ETBS warning ladder"] --> MON
  MON -->|"PASS"| EN["Dual inverted enable words and PWM"]
  MON -->|"FAIL"| SAFE["Clear enables passive hydraulic fallback and warnings"]
  DCM["UDS 0x27 0x29 0x19 0x31"] --> AUTH{"Authenticated and stationary"}
  AUTH -->|"YES"| NVM["Signed calibration and RXSWIN"]
  AUTH -->|"NO"| NEG["Negative response and security log"]
```

```mermaid
flowchart TD
  IN["2 to 5 ms safety gate"] --> E{"E2E and SecOC valid"}
  E -->|"NO"| LIMP["Clear enables fail silent modulation retain passive hydraulic brake"]
  E -->|"YES"| P{"Dual pedal divergence within limit"}
  P -->|"NO"| LIMP
  P -->|"YES"| S{"Sensor and valve current plausible"}
  S -->|"NO"| DEG["Degrade modulation yellow ABS ESC lamp"]
  S -->|"YES"| R{"Reserve warning state"}
  R -->|"RED"| LADDER["Red lamp acoustic and low energy emergency function"]
  R -->|"OK"| PASS["Dual inverted enable words pass"]
  LIMP --> DTC["Dem event and freeze frame"]
  DEG --> DTC
  LADDER --> DTC
```

```mermaid
sequenceDiagram
  autonumber
  participant HYD as SWC CH EBCM HYD
  participant SAF as SWC CH EBCM SAFETY
  participant SOL as Solenoid and pump driver
  participant DCM as Dcm UDS
  HYD->>SAF: Raw valve and pump request
  SAF->>SAF: E2E pedal sensor current and monitor check
  SAF->>SOL: Dual inverted guarded enable and PWM
  Note over HYD,DCM: Inject valve current above expected band
  SOL-->>SAF: Current feedback out of range
  SAF->>SOL: Clear enable words and disable modulation
  SAF->>DCM: Dem C1095 plus freeze frame and yellow lamp
  DCM-->>SAF: 0x19 fault read in workshop session
```

| Aspect | Specification |
|---|---|
| Inputs | Raw valve/pump request, E2E/SecOC status, dual pedal demand, valve/pump current, IMU/sensor state, ETBS warning ladder, UDS requests |
| Outputs | Guarded PWM enables, yellow/red/acoustic warning drives, Dem events, DID/RID responses, RXSWIN |
| Scheduling | `Task_Safe` 2–5 ms on lockstep monitor core + event UDS *(illustrative)*; WCET 0.9 ms *(illustrative)* |
| Calibration | Dual-inverted magic words, pedal divergence > 10 percent / 30 ms *(illustrative)*, valve current limits, warning ladder timers |
| Failure modes | Lockstep/wdt fault, dual-inverted enable corruption, E2E/SecOC replay, bus-off, diagnostic flood |
| DTC / UDS | `B1342`, `C1095`, `C1A00`, `U0100`, `U0121`, `U0293` *(illustrative)*; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-SAF-003`, `REQ-EBCM-DIA-001`, `REQ-EBCM-VAR-004`. **Status**: Approved *(pending HARA/HIL sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC *(illustrative)* | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `C0035`–`C0050` | Per-wheel WSS open/short or pulse anomaly | `ABS` | Exclude wheel, degrade ABS, keep base braking, yellow lamp | `0x19` freeze frame |
| `C0055` | Wheel-speed plausibility / diameter mismatch | `ABS`, `ESC` | Disable ESC yaw model, retain ABS and base braking | `0x19`, `0x22` wheel DID |
| `C1145` | IMU yaw-rate offset / SPI E2E failure | `ESC`, `SAFETY` | Disable ESC stability, retain ABS | `0x19`, `0x31` offset learn in SERVICE |
| `C1095` | Hydraulic pump motor / valve electrical fault | `HYD`, `SAFETY` | Inhibit modulation, passive hydraulic fallback, yellow lamp | `0x19`, `0x31` valve/pump RID in SERVICE |
| `C1A00` | ETBS electrical energy reserve / EMS fault or warning-ladder activation | `HYD`, `SAFETY` | Red warning + acoustic <= 60 s + low-energy emergency to <= 20 km/h within 60 s | `0x19`, `0x22` reserve-health DID |
| `U0100` / `U0121` / `U0293` | Lost communication with pedal/VCU, VDC or ADAS node | `SAFETY` | Cancel affected authority, preserve driver service braking | `0x19`, `0x14` |
| `B1342` | ECU internal lockstep / watchdog / dual-inverted enable fault | `SAFETY` | Fail-silent modulation, passive hydraulic braking, yellow lamp | `0x19`, `0x14` |

**UDS service separation:** `0x27` SecurityAccess (seed-and-key) and `0x29` Authentication (APCE certificate / ACR challenge-response) are distinct services in [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26); neither is a substitute for the other, and safety-critical actuator routines additionally require stationary workshop safing.

### 7.1 SWE.3 / SWE.4 code-level pattern (MISRA C:2025 / CERT C oriented)

```c
#include "E2E.h"
#include "Dem.h"
#include "Ebcm_Types.h"

#define EBCM_NUM_VALVES       (8U)
#define EBCM_ENABLE_MAGIC     (0xA55AU)
#define EBCM_ENABLE_INVERSE   (0x5AA5U)
#define EBCM_OK               (0U)
#define EBCM_NOT_OK           (1U)

static uint16 Ebcm_EnableWord;
static uint16 Ebcm_EnableInvWord;

static void Ebcm_ClearEnable(void)
{
    Ebcm_EnableWord = 0U;
    Ebcm_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ebcm_SafeGate_2ms(const Ebcm_RawReqType *req,
                        const Ebcm_PlhType *plh,
                        uint16 e2e_status,
                        uint8 etbs_warning_state,
                        const uint16 valve_current[EBCM_NUM_VALVES])
{
    uint8 idx;
    uint8 ret = EBCM_OK;

    if ((req == NULL_PTR) || (plh == NULL_PTR) || (valve_current == NULL_PTR)) {
        Ebcm_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_EBCM_B1342, DEM_EVENT_STATUS_FAILED);
        return EBCM_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (plh->SensorState != EBCM_SENSORS_OK)) {
        Ebcm_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_EBCM_SENSOR, DEM_EVENT_STATUS_FAILED);
        return EBCM_NOT_OK;
    }
    for (idx = 0U; idx < EBCM_NUM_VALVES; ++idx) {
        if ((req->ValveDuty[idx] > EBCM_DUTY_MAX) ||
            (valve_current[idx] > EBCM_CURRENT_MAX)) {
            ret = EBCM_NOT_OK;
            break;
        }
    }
    if (ret == EBCM_OK) {
        Ebcm_EnableWord = EBCM_ENABLE_MAGIC;
        Ebcm_EnableInvWord = EBCM_ENABLE_INVERSE;
    } else {
        Ebcm_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_EBCM_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    /* etbs_warning_state escalates warning ladder in Ebcm_EmsWarning_20ms */
    return ret;
}
```

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **G1 — production ESC/BBW packaging vs 22 discrete `ECU-CH-*` boxes.** Production passenger-car braking consolidates hydraulic ABS, TCS, ESC and hill-hold into one electronic brake control module; discrete `ABS`, `ESC`, `TCS`, `HSA` metal ECUs in the 153-ID catalogue are a functional decomposition, not a modern BOM ([D2 web-evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md); [Bosch ESP hev module](https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module), accessed 2026-12-26). A public NHTSA technical service bulletin explicitly describes the EBCM as supplying voltage to solenoid valves and the pump motor while executing Dynamic Rear Proportioning, Hill Hold Start Assist and Intelligent Brake Assist from brake-pedal-position, wheel-speed and multi-axis acceleration inputs ([NHTSA TSB MC-10159602-9999](https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf), accessed 2026-12-26), confirming the merged functional boundary. `ECU-CH-EBCM` is therefore the production packaging anchor, with §4.1 trace ledger preserving every functional ID's safety goals, DTC ownership and `ATP`/`STP` coverage.
- **G2 — BBW redundancy topologies must map to real independent hardware.** Production spans (a) electromechanical brake booster plus regenerative-capable ESC with mutual fallback, where full autonomous pressure builds in about 120 ms, supporting force up to 6.2 kN, 9.8–16 V and <= 450 W motor power; (b) integrated power brake plus redundant brake unit (up to 0.3 g recuperation, up to 150 ms time-to-lock); (c) first-generation electro-hydraulic BBW with hydraulic fallback preserving driver braking on complete electrical loss; and (d) dry EMB Main Center Control Unit + redundant Backup Center Control Unit + four Wheel Control Units over CAN FD ([Bosch iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf), [Bosch IPB](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake), [Continental brake dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), [SAE 2026-01-0801](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801), accessed 2026-12-26). `REQ-EBCM-SAF-002` refuses decomposition credit without verified independence of supply, clock, bus and actuator path plus dependent-failure analysis per [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
- **UN R13-H 02 ETBS is a hard requirement for electrical-only service braking.** Eight full applications plus a ninth secondary, red warning, acoustic <= 60 s after red, and a low-energy emergency function reducing speed to <= 20 km/h within 60 s after acoustic, plus Annex 8 FMEA/FTA/fallback/verification plans ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). `REQ-EBCM-SAF-004`, `ETBS_EMERGENCY` state and `C1A00` implement this ladder rather than assuming hydraulic fallback always exists.
- **G9 — E2E Profile 4 payload budget.** Profile 4 header is 12 bytes (16-bit length, 16-bit counter, CRC-32 poly 0xF4ACFB13, 32-bit Data ID) supporting up to 4096 bytes user data; Profile 5 header is 3 bytes (8-bit counter, CRC-16 poly 0x1021, implicit 16-bit Data ID) ([AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26). Independent E2E engineering guidance likewise notes that the 12-byte P04 header consumes 19–60 percent of 20–64-byte CAN FD payloads whereas P05's 3-byte header is under 5 percent of a 64-byte frame ([AUTOSAR E2E Profile 5 overview](https://piembsystech.com/autosar-e2e-profile-5), accessed 2026-12-26). On 64-byte 2–5 ms chassis CAN FD frames with SecOC, P04 leaves 40 bytes for signals vs 49–61 for P05; P04 cannot fit 8-byte Classic CAN frames. E2E is detection only; MaxDeltaCounter, timeout and reaction are consumer obligations.
- **G11 / ISO 26262-4 6.4.2 NOTE 3.** The blanket 10–20 ms FTTI is *(illustrative)*; a BBW safety mechanism depending on power supply invokes an emergency operation tolerance time interval when the safe state cannot be reached within FTTI ([ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26). Per-safety-goal FDTI/FRTI allocation and HIL verification remain open.
- **ESC regulatory exclusions.** UN R13-H Annex 9 Part A 2.2 excludes ESC below 20 km/h, reverse, driver disable and the first <= 2 minutes of start-up plausibility; FMVSS 126 S5.1.3 requires ESC activatable when ABS or TCS is active ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26). Both are encoded in `SWC-CH-EBCM-ESC` decision logic.

## References

All sources accessed **2026-12-26**:

1. [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) and [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) — G1, G2, G3, G9, G11, G13; §1.1, §1.2, §3.
2. [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`WEB-A4`, `SAFETY-ISLAND`, `AURIX TC4x`, `CAN FD`, `ASIL-D`).
3. UN R13-H 02 series (EU 2026/502, ETBS, ABS Annex 6) — https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng ; 2015 consolidated text (§2.25, Annex 9 Part A) — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29 ; UNECE R140 — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf
4. US eCFR 49 CFR 571.126 FMVSS 126 — https://www.ecfr.gov/current/title-49/section-571.126 ; UNECE GRVA-16-07e EBS two-circuit principles — https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf ; UN R13 Rev.9 — https://unece.org/sites/default/files/2024-03/R013r9e.pdf
5. ISO 26262-4:2018 (6.4.2 NOTE 3) — https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf ; ISO 26262-5:2018 — https://www.iso.org/standard/68387.html ; ISO 26262-9:2018 (Clause 5.4.9, Table 1, Clause 7) — https://www.iso.org/standard/68391.html ; FIT/FMEDA summary — https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf
6. ISO 21448:2022 SOTIF — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html ; ISO 14229-1:2026 — https://www.iso.org/standard/87962.html ; UN R156 01 series — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
7. AUTOSAR FO R24-11 E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; AUTOSAR CP R26-11 E2E Library — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
8. Production BBW/ESC packaging references: https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf ; https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module ; https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake ; https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future ; https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801 ; https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems ; NHTSA EBCM technical service bulletin (solenoid/pump supply, hill start assist, intelligent brake assist) — https://static.nhtsa.gov/odi/tsbs/2017/MC-10159602-9999.pdf ; Brake-by-wire review (IPB primary + RBU redundant topology) — https://psecommunity.org/wp-content/plugins/wpor/includes/file/2304/LAPSE-2023.35072-1v1.pdf
9. Secondary E2E overhead corroboration — https://piembsystech.com/autosar-e2e-profile-5
10. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Diagram standard ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Gaps and Calibration Ledger

- OEM HARA, `SG-CH-EBCM-001/002`, per-goal FTTI/FDTI/FRTI, emergency operation tolerance interval and active redundancy topology election are not public: ASIL-D numeric targets, 10–20 ms FTTI and any `B(D)+B(D)` decomposition are *(illustrative)* / *(assumption)* pending DFA.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, CAN FD frame sizes, task periods/WCET, pump duty derate at 105 C, regen blend transitions, valve timing, pedal divergence debounce and power/memory figures are *(illustrative)* / *(assumption)*.
- Open integration items: ETBS reserve sizing for 8+1 applications with cold/ageing derate, red/acoustic/emergency timer calibration, exact PDU-to-E2E-profile map and MaxDeltaCounter table, DoIP gateway routing, and formal `Implements` boundary between `ECU-CH-EBCM` and `ECU-CH-VDC` / `ECU-CH-BBW` / `ECU-CH-BBW-RED`.
