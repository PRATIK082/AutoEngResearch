# SWC-CH-ESC-DIA

**Parent ECU:** `ECU-CH-ESC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

### 6.4 `SWC-CH-ESC-DIA` — E2E, Diagnostics and Calibration Gateway

**Purpose:** terminate RTE/VFB E2E Transformer and SecOC PDU checks, translate UDS ISO 14229-1 requests (over CAN FD and DoIP via gateway), manage Dem/FiM event reporting, store signed calibration and variant coding in NvM, report RXSWIN, and enforce diagnostic authentication and workshop safing interlocks.

```mermaid
flowchart LR
  CAN["CAN FD PDUs WSS IMU SAS PED CA VDC"] --> E2E["E2E P04 P05 Check and Protect"]
  E2E --> SEC["SecOC MAC and freshness verification"]
  SEC --> PORT["RTE VFB port status"]
  UDS["Dcm UDS 0x10 0x19 0x22 0x27 0x28 0x29 0x2E 0x31"] --> AUTH["0x27 0x29 authentication and safing"]
  AUTH --> ROUTE["DID RID and routine dispatch"]
  ROUTE --> NVM["NvM signed calibration and variant coding"]
  ROUTE --> DEM["Dem and FiM events and freeze frames"]
  ROUTE --> RID["0x31 valve self test and sensor offset learn"]
  PORT --> MON["E2E and SecOC status to MON"]
  DEM --> LAMP["Warning lamp and EDR snapshot"]
  NVM --> VARIANT["VAR CEV 001 PSUV 001 CVAN 001"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as Gateway DoIP ISO 13400
  participant DIA as SWC CH ESC DIA
  participant MON as SWC CH ESC MON
  participant NVM as NvM and HSM
  participant DEM as Dem and Dcm
  TST->>GW: UDS 0x22 read RXSWIN and part number DID
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response with RXSWIN
  TST->>DIA: UDS 0x2E write calibration dataset
  DIA->>MON: Query ABS_ACTIVE ESC_ACTIVE HSA_HOLD
  MON-->>DIA: Standstill and no active intervention
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit A slot calibration
    DIA-->>TST: 0x2E positive response
  else Signature invalid or intervention active
    DIA-->>TST: 0x31 conditionsNotCorrect or 0x33 securityAccessDenied
    DIA->>DEM: Log security event
  end
  TST->>DIA: UDS 0x31 RoutineControl valve self test
  DIA->>MON: Request guarded isolated valve test
  MON-->>DIA: Test result and current feedback
  DEM-->>TST: 0x19 DTC and freeze frame readout
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD / SecOC PDUs from `WSS`, `IMU`, `SAS`, `PED`, `CA`, `VDC` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS requests `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + conditions check | Event |
| Out | `CH_E2E_Status`, `CH_SecOC_Status`, `CH_ESC_SensorState` | bitfields | To `WSS` / `MON` | 5 ms *(illustrative)* |
| Out | `CH_Dem_EventReq`, `CH_WarningLamp`, `CH_RXSWIN` | event, bool, string | To `MON`, `ECU-SY-EDR`, gateway | Event / on request |

**Scheduling & calibration:** `Task_Dia` 10 ms *(illustrative)* plus event-triggered UDS handler; E2E MaxDeltaCounter per PDU *(illustrative, bound to bus cycle)*; SecOC freshness resynchronisation policy *(assumption)*; calibration signature public-key hash stored in HSM; OTA activation blocked while `ABS_ACTIVE` / `ESC_ACTIVE` / `HSA_HOLD` (`REQ-ESC-SEC-004`).

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC / counter / timeout | AUTOSAR E2E Check status | PDU discarded; `MON` degrades affected function | `U0100`, `U0121`, `U0140` |
| SecOC MAC or freshness failure | SecOC verify status | Cancel ADAS request; security event log | `U1A00` *(illustrative)*, `0x29` event |
| Unsigned or mismatched calibration / variant coding | HSM signature and variant hash at boot | Refuse modulation enable, retain passive braking | `U0300`, NRC `0x33` / `0x22` |
| Lost communication with IMU or SAS | Timeout supervision | ESC disabled, ABS and base braking retained | `U0121`, `U0100` |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant WSS as SWC CH ESC WSS
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  participant DIA as SWC CH ESC DIA
  participant HYD as Hydraulic modulator
  DRV->>PED: Apply brake pedal demand
  PED->>DIA: Dual demand E2E P05
  DIA->>WSS: Validated pedal channels and IMU status
  WSS->>MOD: Wheel slip and yaw error
  MOD->>MON: Differential pressure and pump request
  MON->>HYD: Guarded valve enable and PWM
  Note over WSS,HYD: Inject rear-right wheel speed sensor open plus IMU E2E CRC fault
  WSS->>DIA: Dem C0050 after 60 ms debounce threshold illustrative
  DIA->>MON: E2E FAIL on IMU P04
  MON->>HYD: Clear enable words and de energise valves within FTTI
  MON->>DIA: Request yellow ABS ESC warning and freeze frame
  DIA-->>DRV: Yellow warning lamp via cluster gateway
  HYD-->>DRV: Conventional hydraulic braking retained at >= 5.15 m/s2
  Note over MON,DIA: Ignition cycle and authenticated workshop repair
  DIA->>WSS: E2E healthy and sensor replaced confirmation
  WSS->>MOD: Four wheel plausibility restored
  MOD->>MON: Nominal modulation request
  MON->>HYD: Re enable guarded valves after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`ESC_Mon_Gate`):** ports `RawValveReq[8]`, `SensorStateBitfield`, `E2EStatus`, `ValveCurrent[8]`, `PedalDemand_a/b`; runnable `RE_MonGate_5ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `uint16 dem_bitmask`; return codes `ESC_OK (0)`, `ESC_NOT_OK (1)`, `ESC_DEGRADED (2)`; error handling = clear both enable words, request Dem event, set safe-state flag; no dynamic allocation and all loops bounded by compile-time constant `ESC_NUM_VALVES`.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted safety storage, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Esc_Types.h"

#define ESC_NUM_VALVES          (8U)
#define ESC_ENABLE_MAGIC        (0xA55AU)
#define ESC_ENABLE_INVERSE      (0x5AA5U)
#define ESC_OK                  (0U)
#define ESC_NOT_OK              (1U)

static uint16 Esc_EnableWord;
static uint16 Esc_EnableInvWord;

static void Esc_ClearEnable(void)
{
    Esc_EnableWord = 0U;
    Esc_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Esc_MonGate_5ms(const Esc_RawReqType *req,
                      const Esc_PlhType *plh,
                      uint16 e2e_status,
                      const uint16 valve_current[ESC_NUM_VALVES])
{
    uint8 idx;
    uint8 ret = ESC_OK;

    if ((req == NULL_PTR) || (plh == NULL_PTR) || (valve_current == NULL_PTR)) {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_B1342, DEM_EVENT_STATUS_FAILED);
        return ESC_NOT_OK;
    }
    if (e2e_status != E2E_OK) {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_E2E, DEM_EVENT_STATUS_FAILED);
        return ESC_NOT_OK;
    }
    if (plh->SensorState != ESC_SENSORS_OK) {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_SENSOR, DEM_EVENT_STATUS_FAILED);
        return ESC_DEGRADED;
    }
    for (idx = 0U; idx < ESC_NUM_VALVES; ++idx) {
        if (req->ValveDuty[idx] > ESC_DUTY_MAX) {
            ret = ESC_NOT_OK;
            break;
        }
        if (valve_current[idx] > ESC_CURRENT_MAX) {
            ret = ESC_NOT_OK;
            break;
        }
    }
    if (ret == ESC_OK) {
        Esc_EnableWord = ESC_ENABLE_MAGIC;
        Esc_EnableInvWord = ESC_ENABLE_INVERSE;
    } else {
        Esc_ClearEnable();
        Dem_ReportErrorStatus(DEM_EVENT_ESC_VALVE, DEM_EVENT_STATUS_FAILED);
    }
    return ret;
}
```

---

## Reality Cross-Check

- **Regulatory annex numbering matters.** The D2 domain derivation cites "UN R13-H Annex 4 (ESC)", but the consolidated UN R13-H text places ESC functional and Sine with Dwell performance requirements in **Annex 9 Part A** (Annex 4 covers energy sources and energy storage devices, Annex 6 covers ABS) ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). This dossier uses Annex 9 Part A for ESC and Annex 6 for ABS; the D2 domain page `domains/02-chassis-braking-dynamics.md` has been corrected to Annex 9 Part A (ESC) and Annex 6 (ABS).
- **ESC is defined by observable behaviour, not by a supplier algorithm.** UN R13-H §2.25 requires direct yaw-rate measurement, estimated side-slip or its derivative, steering-input monitoring, individual left/right wheel torque control and propulsion-torque modification; Annex 9 Part A 2.2 deliberately excludes operation below 20 km/h, reverse, driver disable and the first <= 2 minutes of start-up plausibility checks ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), accessed 2026-12-26). Sine with Dwell yaw-rate ratios <= 35 % at T0+1 and <= 20 % at T0+1.75 plus lateral displacement >= 1.83 m (GVM <= 3500 kg) are type-approval gates that a pure simulation-only SWC argument cannot bypass without the approved simulator route.
- **ABS degraded performance is a hard numeric floor, not a design preference.** A single electrical failure affecting ABS only must still deliver >= 80 % of Type-0 performance (5.15 m/s², stopping distance 0.1 v + 0.0075 v²) with a specific yellow optical warning; sensor anomalies must be detected by 10 km/h, or 15 km/h when non-rotation delays verification ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26). This constrains the `MON` fallback: it may disable modulation but must never de-energise the conventional hydraulic braking path.
- **ASIL-D numbers are item-level targets, not automatic decomposition credit.** ISO 26262-5:2018 defines PMHF, SPFM and LFM evaluation at hardware level (ASIL-D targets < 10 FIT / 10^-8 h, >= 99 % SPFM, >= 90 % LFM as published in public summaries of the standard); ISO 26262-9:2018 governs ASIL-oriented and safety-oriented analyses including decomposition and dependent failures ([ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-5:2018 ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). Claiming `B(D)+B(D)` between primary ESC and backup braking requires proven independence of supply, clock, bus and actuator path; it is not granted by architecture diagrams alone.
- **AUTOSAR E2E profile selection is a real design choice with different header costs.** Profile 5 uses 16-bit CRC (polynomial 0x1021), 8-bit counter and implicitly transmitted 16-bit Data ID; Profile 4 uses 32-bit CRC (CRC32P4, 0x1F4ACFB13), 16-bit counter, 16-bit length and explicitly transmitted 32-bit Data ID — all with little-endian encoding and MaxDeltaCounter supervision ([AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26). The domain baseline's "E2E P04" for `ECU-CH-ESC` is consistent for IMU/ADAS PDUs, while wheel-speed/pedal PDUs may use P05; exact profile per PDU remains an open integration contract.
- **Packaging consolidation does not remove the functional ID.** `VAR-CEV-001` and `VAR-CVAN-001` may merge `ABS`+`ESC`+`TCS`+`HSA` into `ECU-CH-EBCM`, but safety goals, DTC ownership and `ATP`/`STP` coverage must remain bound to `ECU-CH-ESC` so no `Implements` trace is lost ([D2 domain derivation §6](../domains/02-chassis-braking-dynamics.md), accessed 2026-12-26).

## References

1. ISO 26262-5:2018 — Road vehicles, functional safety, Part 5: Product development at the hardware level (PMHF, SPFM, LFM, random hardware failure evaluation) — [iso.org](https://www.iso.org/standard/68387.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf) — accessed 2026-12-26.
2. ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (decomposition, dependent failures) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
3. UN Regulation No. 13-H — Uniform provisions concerning the approval of passenger cars with regard to braking, consolidated 2026/502 (Type-0 6.43 m/s², <= 0.6 s response, Annex 6 ABS full cycling, epsilon >= 0.75, single-failure 5.15 m/s², 10/15 km/h anomaly detection, UN R10 EMC) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
4. UN Regulation No. 13-H — 2015 consolidated text (§2.25 ESC definition; Annex 9 Part A functional and Sine with Dwell performance criteria) — [EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29) — accessed 2026-12-26.
5. AUTOSAR — E2E Protocol Specification R22-11 (Profile 4 and Profile 5 control fields, CRC polynomials, counters, Data ID, byte order) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) — accessed 2026-12-26.
6. AUTOSAR — Specification of SW-C End-to-End Communication Protection Library, CP R26-11 (E2E_P04ConfigType, E2E_P05ConfigType, MaxDeltaCounter) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26; UNECE UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations), [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html?browse=tc) — accessed 2026-12-26.
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA and item-level safety goals `SG-CH-01/02` are not public: ASIL-D classification, FTTI 10–20 ms and `B(D)+B(D)` independence claims are *(illustrative)* / *(assumption)* pending sign-off.
- All DTC hex codes, E2E Data IDs, SecOC freshness values, calibration thresholds (slip lambda, yaw deadband, pedal divergence debounce, pump thermal derate at 105 C, HSA hysteresis) and power/current/memory figures are *(illustrative)* / *(assumption)*.
- Exact E2E profile assignment per ESC PDU (P04 vs P05), DoIP gateway routing details and `ECU-CH-EBCM` merge trace-boundary conditions require system-level integration agreement with the D2 domain owner.
