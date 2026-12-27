# SWC-CH-CA-REQ

**Parent ECU:** `ECU-CH-CA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

### 6.4 `SWC-CH-CA-REQ` — Independent Evaluator and Guarded Publication

**Purpose:** host the independent ASIL-D safety evaluator, verify dual-inverted request enable, ODD/Confidence status, E2E P04 + SecOC freshness and VDC authority, and publish periodic protected `CA_AEB_DecelReq` / `CA_MRM_SteerReq` frames; default to cancellation on any fault.

```mermaid
flowchart LR
  CAND["Candidate decel and steer requests"] --> EVAL["Independent bound and plausibility check"]
  SOTIF["CA_SOTIF_OK and ODD status"] --> EVAL
  E2E["E2E P04 and SecOC status"] --> EVAL
  WDG["Cross partition watchdog"] --> EVAL
  EVAL --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words"]
  DEC -->|"NO"| CANCEL["Cancel requests zero decel and steer"]
  DUAL --> PUB["Periodic E2E P04 plus SecOC CAN FD frames"]
  CANCEL --> DEM["Dem event and SOTIF scenario log"]
  PUB --> VDC["ECU CH VDC authority gate"]
```

```mermaid
sequenceDiagram
  autonumber
  participant PRED as SWC CH CA PRED
  participant SOTIF as SWC CH CA SOTIF
  participant REQ as SWC CH CA REQ
  participant VDC as ECU CH VDC
  participant BBW as ECU CH BBW and ESC
  PRED->>SOTIF: Candidate decel and confidence vector
  SOTIF->>REQ: CA_SOTIF_OK and ODD valid
  REQ->>REQ: Independent evaluator plus dual inverted enable
  REQ->>VDC: Periodic E2E P04 and SecOC CA_AEB_DecelReq
  VDC->>BBW: Gated decel request within ABS and ESC envelope
  BBW-->>VDC: Achieved deceleration feedback
  VDC-->>REQ: VDC_AuthAck E2E P04 and SecOC
  Note over PRED,BBW: Inject low confidence obstacle in curve and SecOC replay
  SOTIF->>REQ: CA_SOTIF_Trigger and ODD restricted
  REQ->>VDC: Zero decel and cancel MRM within 100 ms budget
  VDC-->>BBW: Cancel ADAS request driver braking preserved
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Candidate decel/steer, `CA_SOTIF_OK`, `CA_ODD_Status`, `VDC_AuthAck`, `WdgM_Mode` | m/s², deg, enum, bool | Cross-partition protocol + E2E P04 + SecOC | 10–50 ms *(illustrative)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + standstill safing | Event |
| Out | `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, `CA_ODD_Status`, `CA_Confidence`, `CH_RXSWIN` | m/s², deg, enum, ratio, string | Periodic E2E P04 + SecOC; Dem / gateway | 10–20 ms *(illustrative)* |

**Scheduling & calibration:** 10–20 ms island task *(illustrative)*, WCET 0.9 ms *(illustrative)*; E2E MaxDeltaCounter bound to 10–20 ms cycle *(illustrative)*; SecOC freshness resynchronisation policy *(assumption)*; OTA blocked while `AEB_ACTIVE` / `MRM` / `CA_SOTIF_RESTRICTED` (`REQ-CA-SEC-004`).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC/counter or SecOC MAC/freshness failure | AUTOSAR E2E / SecOC verdict | Cancel AEB/MRM, security event log | `U0100`, `U0293`, `U1A00` *(illustrative)* |
| HPC safety-island partition FFI violation | MPU trap and WdgM | Cancel requests, island safe state | `B1342` *(illustrative)* |
| VDC rejection or execution deviation | Missing or negative `VDC_AuthAck` | Cancel AEB/MRM, preserve driver braking | `U0293`, `0x19` freeze frame |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ODD_MONITOR: Secure boot FFI and E2E P04 healthy
  INIT --> SAFE_CANCEL: Fatal self test or partition fault
  ODD_MONITOR --> AEB_ACTIVE: High confidence collision predicted and VDC gate pass
  ODD_MONITOR --> MRM_ACTIVE: ADS fallback with lateral clearance and VDC gate pass
  AEB_ACTIVE --> ODD_MONITOR: Threat resolved and VDC ack received
  MRM_ACTIVE --> ODD_MONITOR: Safe stop reached or driver control resumed
  AEB_ACTIVE --> SOTIF_RESTRICTED: Triggering condition or confidence loss
  MRM_ACTIVE --> SOTIF_RESTRICTED: ODD exit or VDC rejection
  ODD_MONITOR --> SOTIF_RESTRICTED: ODD invalid or sensor degradation
  SOTIF_RESTRICTED --> ODD_MONITOR: ODD revalidated and authenticated reset
  SOTIF_RESTRICTED --> SAFE_CANCEL: Second independent fault
  SAFE_CANCEL --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant SENS as ADAS perception and ODD
  participant PRED as SWC CH CA PRED
  participant SOTIF as SWC CH CA SOTIF
  participant REQ as SWC CH CA REQ
  participant VDC as ECU CH VDC
  participant ACT as ECU CH BBW ESC and EPS
  SENS->>PRED: Fused object tracks and ego motion
  PRED->>SOTIF: Candidate decel and confidence
  SOTIF->>REQ: CA_SOTIF_OK and ODD valid
  REQ->>VDC: Periodic E2E P04 and SecOC CA_AEB_DecelReq
  VDC->>ACT: Gated decel request
  Note over SENS,ACT: Inject false positive obstacle in curve plus SecOC replay frame
  SENS->>PRED: Low confidence track and curve trigger
  PRED->>SOTIF: Reduced confidence and trigger flag
  SOTIF->>REQ: CA_SOTIF_Trigger and ODD restricted
  REQ->>VDC: Cancel request zero decel within 100 ms budget
  VDC->>ACT: Cancel ADAS request driver braking preserved
  REQ->>SOTIF: Log SecOC replay rejection and scenario evidence
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`CA_ReqGate`):** ports `CandidateDecel`, `CandidateSteer`, `SotifState`, `OddStatus`, `E2EStatus`, `SecOCStatus`, `VdcAuthAck`; runnable `RE_CaReqGate_20ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `sint16 last_decel`; return codes `CA_OK (0)`, `CA_CANCEL (1)`, `CA_NOT_OK (2)`; error handling = clear both enable words, publish zero decel/steer, report Dem and SOTIF trigger.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted safety storage and guarded publication:

```c
#include "E2E.h"
#include "SecOC.h"
#include "Dem.h"
#include "Ca_Types.h"

#define CA_ENABLE_MAGIC     (0xA55AU)
#define CA_ENABLE_INVERSE   (0x5AA5U)
#define CA_OK               (0U)
#define CA_CANCEL           (1U)
#define CA_NOT_OK           (2U)

static uint16 Ca_EnableWord;
static uint16 Ca_EnableInvWord;

static void Ca_CancelRequests(void)
{
    Ca_EnableWord = 0U;
    Ca_EnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Ca_ReqGate_20ms(sint16 candidate_decel,
                      uint16 sotif_state,
                      uint16 odd_status,
                      uint16 e2e_status,
                      uint16 secoc_status,
                      uint16 vdc_auth_ack,
                      sint16 *pub_decel)
{
    if (pub_decel == NULL_PTR) {
        Ca_CancelRequests();
        return CA_NOT_OK;
    }
    if ((e2e_status != E2E_OK) || (secoc_status != SECOC_OK) ||
        (sotif_state != CA_SOTIF_OK) || (odd_status != CA_ODD_OK) ||
        (vdc_auth_ack != CA_VDC_ACK_OK)) {
        Ca_CancelRequests();
        *pub_decel = 0;
        Dem_ReportErrorStatus(DEM_EVENT_CA_CANCEL, DEM_EVENT_STATUS_FAILED);
        return CA_CANCEL;
    }
    if ((candidate_decel < 0) || (candidate_decel > CA_MAX_DECEL)) {
        Ca_CancelRequests();
        *pub_decel = 0;
        Dem_ReportErrorStatus(DEM_EVENT_CA_BOUND, DEM_EVENT_STATUS_FAILED);
        return CA_NOT_OK;
    }
    if ((Ca_EnableWord != CA_ENABLE_MAGIC) ||
        (Ca_EnableInvWord != CA_ENABLE_INVERSE)) {
        Ca_EnableWord = CA_ENABLE_MAGIC;
        Ca_EnableInvWord = CA_ENABLE_INVERSE;
    }
    *pub_decel = candidate_decel;
    return CA_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **SOTIF is a genuine, separate assurance argument.** ISO 21448:2022 addresses hazardous behaviour without E/E malfunction, including functional insufficiencies and triggering conditions such as false-positive AEB in a curve with a non-road object; `ECU-CH-CA` cannot be assured by ISO 26262 alone and requires a scenario catalogue, ODD limits and residual-risk argument ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26; D2 `REQ-CH-SAF-004`).
- **FFI / ASIL decomposition caveat (`G8`) is binding, not optional.** Adaptive Platform compute is an SEooC; ISO 26262-9:2018 Table 1 allows only `D(D)+QM(D)`, `C(D)+A(D)` or `B(D)+B(D)` with proven independence and Clause 7 dependent-failure analysis, and ISO 26262-6:2018 7.4.8 constrains mixed-ASIL coexistence ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). An independent safety evaluator on `SAFETY-ISLAND` plus `ECU-AD-CA` redundant channel is the concrete architectural answer; diagrams alone grant no decomposition credit.
- **E2E is detection-only and event-triggered DDS is not a safety channel.** AUTOSAR E2E Profile 4/5 assumes periodic or semi-periodic traffic and requires consumer MaxDeltaCounter and timeout reaction; the `CA` → `VDC` safety channel therefore uses periodic E2E P04 frames plus SecOC MAC/freshness and consumer cancellation, with MACsec and `ara::iam` protecting Ethernet planning services ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26).
- **Actuation authority stays in D2.** UN R13-H Annex 9 Part A / FMVSS 126 require ESC individual four-wheel torque and allow ESC to remain active when ABS/TCS are active; `CA` requests are always gated by `ECU-CH-VDC` against ABS slip ceilings and ESC yaw stability so ADAS cannot destabilise the vehicle ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26).
- **50 ms cycle, 100 ms heartbeat and 100–150 ms FTTI are assumptions** pending HARA, SOTIF scenario sign-off and HIL timing measurement (D2 `G11`); UDS `0x27` SecurityAccess is distinct from `0x29` Authentication per ISO 14229-1:2026.

## References

1. ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF, ODD, triggering conditions, residual risk) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
2. ISO 26262-5:2018 — Hardware-level development — [iso.org](https://www.iso.org/standard/68387.html); ISO 26262-9:2018 — ASIL decomposition Table 1, coexistence Clause 6, dependent failures Clause 7 — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
3. ISO 26262-6:2018 — Software partitioning, 7.4.8–7.4.9 — [ISO 26262-6:2018 PDF mirror](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf) — accessed 2026-12-26.
4. UN Regulation No. 13-H — consolidated 2015 text (§2.25 ESC definition, Annex 9 Part A) — [EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29); 02 series (EU 2026/502) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
5. US eCFR 49 CFR 571.126 — Electronic stability control systems for light vehicles — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-571.126) — accessed 2026-12-26.
6. AUTOSAR FO R24-11 — E2E Protocol Specification (Profiles 4 and 5, detection-only, periodic-data assumption) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); AUTOSAR FO Security Overview — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html); UN R155 / UN R156 (SUMS, RXSWIN, safe-state update gate) — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
8. UNECE vehicle regulations family (UN R152 AEB, UN R10 EMC) — [unece.org transport vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
9. Repository baselines and D2 evidence — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, TARA, SOTIF scenario catalogue, ODD definition, confidence thresholds and per-goal FTTI/FDTI/FRTI are not public: ASIL-D partition allocation, `C(D)+A(D)` / `B(D)+B(D)` decomposition claims, 50 ms cycle, 100 ms heartbeat and 100–150 ms end-to-end FTTI are *(illustrative)* / *(assumption)* pending DFA and scenario sign-off (`G8`, `G11`).
- All DTC hex families (`U0293`, `U0100`, `U0300`, `U1A00`, `C1A20`), E2E Data IDs, SecOC freshness values and calibration bounds (TTC horizon, confidence thresholds, decel and steer limits, slew rates) are *(illustrative)* / *(assumption)*.
- Exact split of prediction vs safety evaluation between `HPC-ADAS`, `ECU-AD-CA` and `ECU-CH-VDC`, MACsec key management, DoIP gateway routing and OTA campaign gating require D2/D3 system-level integration agreement.
