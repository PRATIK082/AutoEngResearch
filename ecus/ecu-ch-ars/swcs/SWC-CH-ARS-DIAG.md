# SWC-CH-ARS-DIAG

**Parent ECU:** `ECU-CH-ARS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

### 6.4 `SWC-CH-ARS-DIAG` — E2E, Diagnostics and Calibration Gateway

**Purpose:** supervise E2E/SecOC on VDC and ADS channels, implement UDS/DoIP services with authenticated workshop safing, latch Dem events/freeze frames, publish RXSWIN DIDs and manage signed torque-envelope calibration. **Implements**: `REQ-ARS-DIA-001..004`, `REQ-ARS-SEC-003/004`, `REQ-ARS-VAR-004`.

```mermaid
flowchart LR
  CAN["CAN FD and DoIP"] --> DCM["Dcm UDS server"]
  DCM --> AUTH{"0x27 or 0x29 plus standstill safing"}
  AUTH -->|"PASS"| RW["0x2E envelope maps and 0x31 actuator sweep"]
  AUTH -->|"FAIL"| NRC["NRC 0x33 or 0x34 and security log"]
  CAN --> E2E["E2E P04 P05 and SecOC checks"]
  E2E -->|"PASS"| VFB["Validated VFB ports"]
  E2E -->|"FAIL"| DEM["Dem U0121 or U0293 and zero torque request"]
  NVM["NvM signed maps and variant coding"] --> RW
  DEM --> LAMP["Yellow chassis warning lamp"]
```

```mermaid
flowchart TD
  START["UDS request or periodic E2E check"] --> E2E{"CRC counter timeout and MAC valid"}
  E2E -->|"NO"| SAFE["Fail safe: E2E FAIL to TORQ and ACT, zero torque, Dem U0121"]
  E2E -->|"YES"| SVC{"Service is 0x2E or 0x31"}
  SVC -->|"NO"| OK["0x10 0x19 0x22 and RXSWIN DID"]
  SVC -->|"YES"| AUTH{"0x27 or 0x29 authenticated and standstill safing"}
  AUTH -->|"NO"| NRC["NRC 0x33 or 0x34, log security event"]
  AUTH -->|"YES"| EXEC["Neutral learn or torque sweep with motion abort"]
  SAFE --> END["Freeze frame and warning"]
  NRC --> END
  OK --> END
  EXEC --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester over DoIP
  participant DIA as SWC CH ARS DIAG
  participant ACT as SWC CH ARS ACT
  participant NVM as NvM and HSM
  TST->>DIA: 0x31 RoutineControl actuator torque sweep
  DIA->>DIA: Check standstill safing
  DIA-->>TST: NRC 0x34 without 0x27 or 0x29 authentication
  TST->>DIA: 0x29 Authentication then 0x31 routine
  DIA->>ACT: Request inverter inhibit during sweep
  ACT-->>DIA: Inhibit granted at standstill
  DIA->>NVM: Verify calibration signature and store learn point
  DIA-->>TST: Positive response and RXSWIN DID
  Note over TST,NVM: Inject vehicle motion during routine
  DIA->>ACT: Abort routine and restore passive safe zero torque
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / DoIP PDUs, Dem events, `CH_ARS_Health` | PDU, event, bitfield | E2E P04/P05 + SecOC + `0x27`/`0x29` | Event / 10 ms |
| Out | Validated VFB ports, chassis warning request, RXSWIN DIDs | bool, string | Internal ASIL-B VFB + UDS | Event |

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss | CRC/counter/MAC/freshness fail | Zero torque, cancel ADS roll request | `U0121`, `U0293` |
| Unauthenticated calibration or routine | `0x2E`/`0x31` without `0x27`/`0x29` | NRC `0x33`/`0x34`, log security event | Security DID |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant VDC as ECU CH VDC central chassis
  participant ROLL as SWC CH ARS ROLL
  participant TORQ as SWC CH ARS TORQ
  participant ACT as SWC CH ARS ACT
  participant DIA as SWC CH ARS DIAG
  participant MTR as 48 V roll actuator
  DRV->>VDC: Cornering on uneven road
  VDC->>DIA: 5 ms roll torque envelope E2E P04
  DIA->>ROLL: Validated roll rate lateral accel and height
  ROLL->>TORQ: Roll angle and roll rate
  TORQ->>ACT: Clipped torque and split bar angle target
  ACT->>MTR: Guarded 48 V inverter drive
  Note over VDC,MTR: Inject 48 V undervoltage plus VDC E2E CRC fault
  DIA-->>TORQ: E2E FAIL on VDC envelope
  ACT->>MTR: Clear dual inverted enable words and zero duty within hazard derived FTTI
  ACT->>DIA: Dem C1C00 plus freeze frame
  DIA-->>DRV: Yellow chassis warning via cluster
  MTR-->>DRV: Passive anti roll bar retained
  Note over ACT,DIA: Ignition cycle and authenticated workshop repair
  DIA->>TORQ: E2E healthy and 48 V supply nominal
  TORQ->>ACT: Recompute clipped torque request
  ACT->>MTR: Re enable guarded inverter after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ARS_TorqueClip`):** ports `VdcTorqueReqNm`, `VdcTorqueLimNm`, `RollRateDegS`, `Pwr48OK`, `E2EStatus`, `AngleActDeg`; runnable `RE_ArsTorqueClip_5ms`; internal data `uint16 drive_enable`, `uint16 drive_enable_inv`, `sint16 prev_cmd_nm`; return codes `ARS_OK (0)`, `ARS_NOT_OK (1)`, `ARS_PASSIVE_SAFE (2)`; error handling = zero torque command, clear both enable words, report Dem; static allocation and const slew/envelope tables only.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, dual-inverted inverter enable, VDC envelope clip and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Ars_Types.h"

#define ARS_ENABLE_MAGIC        (0xA55AU)
#define ARS_ENABLE_INVERSE      (0x5AA5U)
#define ARS_OK                  (0U)
#define ARS_NOT_OK              (1U)
#define ARS_PASSIVE_SAFE        (2U)
#define ARS_SLEW_NM_PER_TICK    (100U)   /* illustrative 5 ms tick */

static uint16 Ars_DriveEnable;
static uint16 Ars_DriveEnableInv;
static sint16 Ars_PrevCmdNm;

static void Ars_ClearEnable(void)
{
    Ars_DriveEnable = 0U;
    Ars_DriveEnableInv = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ars_TorqueClip_5ms(const Ars_InputType *in,
                         uint16 e2e_status,
                         uint8 pwr48_ok,
                         sint16 * const cmd_out)
{
    sint16 limited;
    sint16 delta;
    uint8 ret = ARS_OK;

    if ((in == NULL_PTR) || (cmd_out == NULL_PTR)) {
        Ars_ClearEnable();
        (void)Dem_ReportErrorStatus(DEM_EVENT_ARS_B1342, DEM_EVENT_STATUS_FAILED);
        return ARS_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (pwr48_ok == 0U) ||
        (Ars_DriveEnable != ARS_ENABLE_MAGIC) ||
        (Ars_DriveEnableInv != ARS_ENABLE_INVERSE)) {
        Ars_ClearEnable();
        Ars_PrevCmdNm = 0;
        *cmd_out = 0;
        (void)Dem_ReportErrorStatus(DEM_EVENT_ARS_U0121, DEM_EVENT_STATUS_FAILED);
        return ARS_PASSIVE_SAFE;
    }
    if (in->VdcTorqueLimNm < 0) {
        Ars_ClearEnable();
        *cmd_out = 0;
        return ARS_NOT_OK;
    }
    limited = in->VdcTorqueReqNm;
    if (limited > in->VdcTorqueLimNm) {
        limited = in->VdcTorqueLimNm;
        ret = ARS_NOT_OK;
    } else if (limited < -in->VdcTorqueLimNm) {
        limited = -in->VdcTorqueLimNm;
        ret = ARS_NOT_OK;
    }
    delta = limited - Ars_PrevCmdNm;
    if (delta > ARS_SLEW_NM_PER_TICK) {
        limited = Ars_PrevCmdNm + ARS_SLEW_NM_PER_TICK;
        ret = ARS_NOT_OK;
    } else if (delta < -ARS_SLEW_NM_PER_TICK) {
        limited = Ars_PrevCmdNm - ARS_SLEW_NM_PER_TICK;
        ret = ARS_NOT_OK;
    }
    Ars_PrevCmdNm = limited;
    *cmd_out = limited;
    if (ret != ARS_OK) {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ARS_C1C00, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **Active chassis is a central coordinator plus axle-local 48 V controllers (G1/G6).** The D2 web-evidence warns that 01c's picture of four independent ZCU-hosted ASIL-B `ASUS`/`SCM`/`CDC`/`ARS`/`CAMB` boxes does not match production: a central electronic chassis platform sends axle control signals every **5 ms**, with one axle suspension stabilisation control module per axle, **48 V Terminal 40** motor power (brief **2.0 kW** peak) and **12 V Terminal 30** logic ([NHTSA TSB MC-10172997-0001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26; [web-evidence §1.4 and G1](../web-evidence/02-chassis-braking-dynamics.md)). `ECU-CH-ARS` is therefore a functional allocation within `ZCU-RR` under central envelope authority.
- **ASIL-B is not settled and UN R79 ASE applies (G6).** Production electromechanical active roll actuators deliver up to **1,200 Nm** (split halves, three-stage planetary gearbox, few ms sensor-to-motor latency) and **1,400 Nm** for another family with +/-30°, 4,500 Nm/s and > 1.5 kW peak per axle on 48 V; these are subject to UN R79 Annex 4 ASE failure conditions at **100 m radius / 80 km/h** because unintended roll torque can create yaw/loss-of-control ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [web-evidence G6](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Re-run OEM HARA rather than carrying ASIL-B as a conclusion.
- **Hazard-derived FTTI replaces blanket 50 ms (G-11).** FTTI for ARS must come from roll-to-yaw coupling and torque slew, with a 5 ms control cycle and few ms sensor-to-motor latency as *enablers*, not as a substitute for FDTI/FRTI allocation and HIL proof ([web-evidence G11 and checklist 8](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26).
- **12 V / 48 V supply common cause (G13).** Because 48 V active chassis controllers also draw 12 V logic, a shared 12 V eFuse fault can affect both logic and backup paths; the passive anti-roll bar is the mechanical safe state and must be explicitly preserved in the supply FMEA across `PWR-LV-CRITICAL`, `ZCU-RR` rails and the 48 V DC/DC ([web-evidence G13](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).
- **E2E is detection only.** AUTOSAR E2E Profile 4 (12-byte header) and Profile 5 (3-byte header) need consumer-side MaxDeltaCounter, envelope timeout and zero-torque reaction; periodic E2E-protected frames are required for 5 ms chassis control ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

## References

1. UN Regulation No. 79 (consolidated 2025/3, including Annex 4 Auxiliary Steering Equipment) — ASE failure behaviour and 100 m radius / 80 km/h verification — [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
2. NHTSA Technical Service Bulletin MC-10172997-0001 — 5 ms chassis control signalling, 48 V Terminal 40 / 12 V Terminal 30 split and ~2.0 kW brief 48 V motor peak — [static.nhtsa.gov PDF](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) — accessed 2026-12-26.
3. ISO 26262-4:2018 6.4.2 — FTTI, FHTI and emergency operation tolerance time interval — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) — accessed 2026-12-26.
4. ISO 26262-6:2018 7.4.8–7.4.9 — Software coexistence and MPU-backed partitioning — [kekaoxing PDF](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
5. ISO 26262-9:2018 Clauses 5–7 — ASIL decomposition, coexistence and dependent failure analysis — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. AUTOSAR FO E2E Protocol Specification R24-11 — Profiles 4 and 5 control fields and MaxDeltaCounter — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
7. AUTOSAR FO Security Overview R24-11 — SecOC MAC + freshness — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R156 — [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
9. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
10. UNECE UN R10 vehicle regulations portal — EMC immunity and emissions — [unece.org](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
11. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web-evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA and `HAZ-ARS-001/002` are not public: ASIL-B classification may require elevation to ASIL-C/D given 1,200–1,400 Nm 48 V actuators; hazard-derived FTTI, FDTI/FRTI and MPU FFI evidence are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, envelope/slew tables, roll-model coefficients, 20 ms heartbeat, thermal derate at 105 C and power/memory figures are *(illustrative)* / *(assumption)*.
- Exact division of authority between central chassis platform, `ECU-CH-VDC` and `ZCU-RR`, mechanical passive-bar behaviour, 12 V/48 V supply FMEA boundary and `ECU-CH-ARS` trace retention under chassis-controller integration require D2 domain owner agreement.
