# SWC-CH-HSA-DIA

**Parent ECU:** `ECU-CH-HSA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

### 6.4 `SWC-CH-HSA-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise external PDU E2E/SecOC, implement UDS/DoIP services, report Dem events with freeze frames, publish RXSWIN DIDs and enforce authenticated workshop safing. **Implements**: `REQ-HSA-DIA-001..004`, `REQ-HSA-SEC-003/004`, `REQ-HSA-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 and standstill safing"}
  AUTH -->|"PASS"| RW["0x2E calibration and 0x31 routines"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security event"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem event and E2E state FAIL"]
  DEM --> LAMP["Yellow HSA ESC lamp via cluster"]
  NVM["NvM signed variant coding"] --> RW
```

```mermaid
flowchart TD
  START["UDS request or periodic E2E check"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to HOLD, Dem U0100, yellow warning"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["Read 0x22 0x19 or session 0x10"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["Send NRC 0x33 or 0x34, log security event"]
  AUTH -->|"YES"| EXEC["Execute signed calibration or routine with abort on motion"]
  SAFE --> END["Update Dem and freeze frame"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH HSA DIA
  participant HOLD as SWC CH HSA HOLD
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl grade learn
  DIA->>DIA: Check session and standstill safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication plus 0x31 routine
  DIA->>HOLD: Request hold inhibit during routine
  HOLD-->>DIA: Inhibit granted at standstill
  DIA->>NVM: Verify calibration signature and store learned offset
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject vehicle motion during routine
  DIA->>HOLD: Abort routine and restore guarded hold
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, `CH_HSA_State`, Dem events | PDU, enum, event | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, warning request, RXSWIN DIDs | bool, string | Internal ASIL-D VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | E2E FAIL to `HOLD`, cancel ADS hold | `U0100`, `U0293` |
| Unauthenticated calibration write | `0x2E`/`0x31` without `0x27`/`0x29` | Reject with NRC `0x33`/`0x34`, log event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant GRADE as SWC CH HSA GRADE
  participant HOLD as SWC CH HSA HOLD
  participant REL as SWC CH HSA REL
  participant DIA as SWC CH HSA DIA
  participant ESC as ESC EBCM hydraulic valves
  DRV->>PED: Stop on 15 percent grade and release brake pedal
  PED->>DIA: Dual demand E2E P05
  DIA->>GRADE: Validated IMU WSS pressure
  GRADE->>HOLD: Grade 15 percent and standstill valid
  HOLD->>ESC: Guarded hold pressure request
  REL->>HOLD: ReleaseOk false until launch torque crosses hysteresis
  Note over PED,ESC: Inject wheel-speed sensor open plus IMU E2E CRC fault
  GRADE->>DIA: Dem C0035 after debounce threshold illustrative
  DIA->>HOLD: E2E FAIL on IMU P04 and sensor degraded
  HOLD->>ESC: Clear both enable words and release hold within hazard derived FTTI
  HOLD->>DIA: Request yellow HSA ESC warning and freeze frame
  DIA-->>DRV: Yellow warning lamp via cluster gateway
  ESC-->>DRV: Conventional hydraulic service braking retained
  Note over HOLD,DIA: Ignition cycle and authenticated workshop repair
  DIA->>GRADE: E2E healthy and sensor replaced confirmation
  GRADE->>HOLD: Grade and standstill plausibility restored
  HOLD->>ESC: Re enable guarded hold after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`HSA_HoldGate`):** ports `GradePct`, `StandstillValid`, `PedalDemand_a/b`, `E2EStatus`, `ReleaseOk`, `HoldPressureActual`; runnable `RE_HsaHoldGate_10ms`; internal data `uint16 hold_enable`, `uint16 hold_enable_inv`, `uint16 dem_bitmask`, `uint16 hold_timeout_ms`; return codes `HSA_OK (0)`, `HSA_NOT_OK (1)`, `HSA_RELEASED (2)`; error handling = clear both enable words, zero hold command, report Dem, keep conventional hydraulic braking; static allocation and bounded loops only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted safety storage, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Hsa_Types.h"

#define HSA_ENABLE_MAGIC        (0xA55AU)
#define HSA_ENABLE_INVERSE      (0x5AA5U)
#define HSA_OK                  (0U)
#define HSA_NOT_OK              (1U)
#define HSA_RELEASED            (2U)
#define HSA_HOLD_TIMEOUT_MS     (3000U)  /* illustrative */
#define HSA_TASK_PERIOD_MS      (10U)    /* illustrative */

static uint16 Hsa_HoldEnable;
static uint16 Hsa_HoldEnableInv;
static uint16 Hsa_HoldTimeoutMs;

static void Hsa_ClearEnable(void)
{
    Hsa_HoldEnable = 0U;
    Hsa_HoldEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Hsa_HoldGate_10ms(const Hsa_GradeType *grade,
                        uint16 e2e_status,
                        uint8 release_ok,
                        uint16 pedal_valid,
                        uint8 * const hold_cmd)
{
    uint8 ret = HSA_OK;

    if ((grade == NULL_PTR) || (hold_cmd == NULL_PTR)) {
        Hsa_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_B1342, DEM_EVENT_STATUS_FAILED);
        return HSA_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (pedal_valid == 0U)) {
        Hsa_ClearEnable();
        *hold_cmd = 0U;
        (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_E2E, DEM_EVENT_STATUS_FAILED);
        return HSA_NOT_OK;
    }
    if ((grade->StandstillValid == 0U) || (grade->GradeValid == 0U)) {
        Hsa_ClearEnable();
        *hold_cmd = 0U;
        (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_C0040, DEM_EVENT_STATUS_FAILED);
        return HSA_NOT_OK;
    }
    if ((Hsa_HoldEnable != HSA_ENABLE_MAGIC) ||
        (Hsa_HoldEnableInv != HSA_ENABLE_INVERSE)) {
        *hold_cmd = 0U;
        return HSA_NOT_OK;
    }
    if (release_ok != 0U) {
        Hsa_ClearEnable();
        Hsa_HoldTimeoutMs = 0U;
        *hold_cmd = 0U;
        ret = HSA_RELEASED;
    } else {
        Hsa_HoldTimeoutMs += HSA_TASK_PERIOD_MS;
        if (Hsa_HoldTimeoutMs > HSA_HOLD_TIMEOUT_MS) {
            Hsa_ClearEnable();
            *hold_cmd = 0U;
            (void)Dem_ReportErrorStatus(DEM_EVENT_HSA_C1095, DEM_EVENT_STATUS_FAILED);
            ret = HSA_NOT_OK;
        } else {
            *hold_cmd = grade->HoldPressureCmd;
        }
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **`ECU-CH-HSA` is a functional vECU, not a separate production ECU.** Production consolidates ABS, TCS, ESC and hill-hold into one electronic brake control module, so `ECU-CH-HSA` must be implemented as an ASIL-D function inside `ECU-CH-ESC` / `ECU-CH-EBCM` with explicit signed variant coding and preserved `Implements` traces ([web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). A standalone hill-hold box inserted between pedal and hydraulic modulator would add latency and a new common-cause failure point.
- **Hazard-derived FTTI replaces the blanket 20 ms budget (G-11).** The parent web-evidence explicitly rejects a single 10–20 ms FTTI for all chassis functions: published RWS ASIL-D work derives a **113 ms** combined reaction budget (13 ms actuator at rated rotation speed + 100 ms ESP FTT) from [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), while EPS unwanted steering is "in the order of milliseconds" ([web-evidence §3 and G11](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). HSA rollback depends on grade, mass and driveline torque rise, so its FDTI/FRTI must be derived per safety goal and validated by HIL/track, with ISO 26262-4:2018 6.4.2 emergency-operation tolerance documented where the safe state is supply-dependent ([ISO 26262-4 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26).
- **20 % gradient is a regulated parking-hold anchor, not an HSA calibration value.** UN R13-H Annex 3 requires parking brake hold on a 20 % up/down gradient and service Type-0 6.43 m/s² with <= 0.6 s worst-axle response ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26); the 0.05 m roll-back allowance in `REQ-CH-FUN-003` is an *(illustrative)* OEM acceptance target, not a regulatory threshold.
- **Do not build the safety case on a clamp-load sensor.** Production motor-on-caliper EPBs generally infer clamp force from motor current; cold grease at -25 C can cut inferred clamp by about 30 % with no sensor fault ([EPB clamp-force worked example](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate), accessed 2026-12-26). HSA handover to `ECU-CH-EPB` at standstill therefore needs temperature/ageing compensated current-to-force calibration and a grade margin, not a perfect-force assumption.
- **E2E is detection only.** AUTOSAR E2E Profile 4 (12-byte header, CRC-32P4, 16-bit counter, 32-bit Data ID) and Profile 5 (3-byte header, CRC-16 0x1021, 8-bit counter, implicit 16-bit Data ID) require consumer-side MaxDeltaCounter, timeout and fail-safe reaction ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). Selecting P05 for 10 ms chassis cycles reduces bus load but still needs a quantitative residual-error argument for ASIL-D.

## References

1. ISO 26262-4:2018 — Road vehicles, functional safety, Part 4: Product development at the system level (6.4.2 FTTI, FHTI and emergency operation tolerance time interval) — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
2. ISO 26262-5:2018 — Part 5: Product development at the hardware level (PMHF, SPFM, LFM targets) — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
3. ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (Clauses 5–7, decomposition and coexistence) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
4. UN Regulation No. 13-H 02 series (EU 2026/502) — Type-0 6.43 m/s², <= 0.6 s response, 20 % gradient parking hold, ETBS and EMC — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
5. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 header cost, CRC polynomials, counters, Data ID, little-endian encoding — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
6. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness and E2E complementarity — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 (SUMS) — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
9. EP2999614A1 — Rear wheel steering control (hazard-derived 113 ms FTTI method) — [patents.google.com](https://patents.google.com/patent/EP2999614A1/en) — accessed 2026-12-26.
10. EPB clamp force from motor current at low temperature (worked cold-grease example) — [iso26262.academy](https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate) — accessed 2026-12-26.
11. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, `HAZ-HSA-001/002` and item-level ASIL-D/FTTI derivation are not public: ASIL-D, hazard-derived FTTI 40–80 ms, 0.05 m rollback allowance and `B(D)+B(D)`-style independence claims are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, hold hysteresis torque margin, ramp rate, stuck-hold timeout 3 s, grade deadband +/-1.5 % and power/memory figures are *(illustrative)* / *(assumption)*.
- Exact E2E profile assignment per merged ESC/EBCM PDU, ADS standstill hold authorization policy, heavy-vehicle mass/trailer estimator and `ECU-CH-EBCM` merge trace-boundary conditions require system-level integration agreement with the D2 domain owner.
