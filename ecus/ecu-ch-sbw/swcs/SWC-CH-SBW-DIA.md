# SWC-CH-SBW-DIA

**Parent ECU:** `ECU-CH-SBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

### 6.4 `SWC-CH-SBW-DIA` — E2E, Diagnostics, Authentication and Calibration Gateway

**Purpose:** terminate RTE/VFB E2E Transformer and SecOC PDU checks, translate UDS ISO 14229-1:2026 requests over CAN FD and DoIP, keep `0x27` SecurityAccess (seed/key) strictly distinct from `0x29` Authentication (certificate/PKI-based role authentication), manage Dem/FiM events and freeze frames, store signed calibration and variant coding in NvM, report RXSWIN and energy-storage state, and enforce workshop safing interlocks.

```mermaid
flowchart LR
  CAN["Dual CAN FD PDUs DEM CTRL MON EPS"] --> E2E["E2E P04 P05 Check and Protect"]
  E2E --> SEC["SecOC MAC and freshness verification"]
  SEC --> PORT["RTE VFB port status"]
  UDS["Dcm UDS 0x10 0x19 0x22 0x27 0x28 0x29 0x2E 0x31 0x3E"] --> AUTH["0x27 seed key and 0x29 certificate separate roles"]
  AUTH --> ROUTE["DID RID and routine dispatch"]
  ROUTE --> NVM["NvM signed calibration and variant coding"]
  ROUTE --> DEM["Dem and FiM events and freeze frames"]
  ROUTE --> RID["0x31 zero learn end stop learn clutch test"]
  PORT --> MON["E2E SecOC supply and energy status to MON"]
  DEM --> LAMP["Red yellow warning and EDR snapshot"]
  NVM --> VARIANT["VAR CEV 001 PSUV 001 CVAN 001"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as Gateway DoIP ISO 13400
  participant DIA as SWC CH SBW DIA
  participant MON as SWC CH SBW MON
  participant NVM as NvM and HSM
  participant DEM as Dem and Dcm
  TST->>GW: UDS 0x22 read RXSWIN part number and energy state DID
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response with RXSWIN and energy state
  TST->>DIA: UDS 0x27 SecurityAccess requestSeed
  DIA-->>TST: Seed from HSM
  TST->>DIA: UDS 0x27 sendKey legacy workshop role
  DIA->>DIA: Verify key and role permissions
  TST->>DIA: UDS 0x29 Authentication certificate for OEM diagnostic role
  DIA->>NVM: Verify certificate chain and HSM signature
  alt Certificate and safing satisfied
    TST->>DIA: UDS 0x2E write angle zero calibration
    DIA->>MON: Query DUAL_ACTIVE DEGRADED EPS_FALLBACK and standstill
    MON-->>DIA: Standstill and no active steering
    DIA->>NVM: Commit signed calibration
    DIA-->>TST: 0x2E positive response
  else Signature invalid or active steering
    DIA-->>TST: NRC 0x22 conditionsNotCorrect or 0x33 securityAccessDenied
    DIA->>DEM: Log security event
  end
  TST->>DIA: UDS 0x31 RoutineControl zero learn and end stop learn
  DIA->>MON: Request guarded isolated actuator test
  MON-->>DIA: Test result and resolver feedback
  DEM-->>TST: 0x19 DTC and freeze frame readout
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Dual CAN FD PDUs from `DEM`, `VDC`, `CA`, `ECU-CH-EPS` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS requests `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` | ISO 14229-1:2026 | `0x27` seed/key or `0x29` certificate auth + safing | Event |
| Out | `CH_E2E_Status`, `CH_SecOC_Status`, `SBW_ReserveState`, `SBW_DemandState` | bitfields, enum | To `DEM` / `CTRL` / `MON` | 5 ms *(illustrative)* |
| Out | `SBW_Dem_EventReq`, `SBW_WarningLamp`, `SBW_RXSWIN` | event, enum, string | To `MON`, `ECU-SY-EDR`, gateway | Event / on request |

**Scheduling & calibration:** `Task_Dia` 10 ms *(illustrative)* plus event-triggered UDS handler; E2E MaxDeltaCounter per PDU *(illustrative, bound to bus cycle)*; SecOC freshness resynchronisation policy *(assumption)*; calibration signature public-key hash stored in HSM; OTA activation blocked while `DUAL_ACTIVE` / `DEGRADED` / `EPS_FALLBACK` (`REQ-SBW-SEC-004`).

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC / counter / timeout | AUTOSAR E2E Check status | PDU discarded; `MON` degrades affected function | `U0100`, `U0121`, `U0140` |
| SecOC MAC or freshness failure | SecOC verify status | Cancel ADAS request; log security event | `U1A00` *(illustrative)*, `0x29` auth event |
| Unsigned or mismatched calibration / variant coding | HSM signature and variant hash at boot | Refuse actuator enable, retain fallback or reserve mode | `U0300`, NRC `0x33` / `0x22` |
| Lost communication with feedback pod or `ECU-CH-EPS` | Timeout supervision | Degrade demand or inhibit fallback handshake, minimum-risk stop | `U0100`, `U0121`, `C0491` *(illustrative)* |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant POD as Feedback pod and ECU CH EPS
  participant DEM as SWC CH SBW DEM
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  participant DIA as SWC CH SBW DIA
  participant INV as Dual road wheel inverter
  DRV->>POD: Steer wheel and apply hand torque
  POD->>DIA: Dual angle and torque E2E P05
  DIA->>DEM: Validated demand and vehicle speed
  DEM->>CTRL: Road angle target and rate limit
  CTRL->>MON: Raw duty A and B with angle agreement OK
  MON->>INV: Dual inverted enables and guarded PWM
  INV-->>CTRL: Resolver angle A and B and phase currents
  Note over DEM,INV: Inject channel B winding open plus common supply B undervoltage
  CTRL->>MON: Channel B resolver and current fault
  MON->>INV: Clear enable B retain enable A and derate angle ceiling
  MON->>DIA: Request Dem C0481 and red warning
  Note over MON,POD: Inject second fault channel A supply undervoltage
  DIA->>MON: Supply A and B both failed
  MON->>INV: Clear enable A and enable B within FTTI
  MON->>POD: Query EPS_Fallback_Ready on SAFETY ISLAND
  POD-->>MON: Backup column ready and clutch closed
  MON->>POD: Grant lateral authority to ECU CH EPS fallback
  DIA-->>DRV: Red steering warning per UN R79 5.4.2.1.1
  POD-->>DRV: Mechanical column and EPS assist steer vehicle to minimum risk stop
  DIA->>DIA: Freeze frame and EDR safety snapshot
  Note over MON,DIA: Ignition cycle and authenticated workshop repair
  DIA->>DEM: E2E healthy calibration signature verified
  DEM->>CTRL: Dual plausibility restored
  MON->>INV: Re enable guarded dual bridges after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`SBW_Mon_Gate`):** ports `RawDutyA`, `RawDutyB`, `DemandStateBitfield`, `E2EStatus`, `SecOCStatus`, `ResolverA/B`, `PhaseCurrentA/B`, `SupplyState`; runnable `RE_MonGate_5ms`; internal data `uint16 enable_a`, `uint16 enable_inv_a`, `uint16 enable_b`, `uint16 enable_inv_b`, `uint16 dem_bitmask`; return codes `SBW_OK (0)`, `SBW_NOT_OK (1)`, `SBW_DEGRADED (2)`, `SBW_FALLBACK (3)`; error handling = clear affected or both enable words, request Dem event, raise fallback or UN R79 energy-reserve flag; no dynamic allocation and all loops bounded by compile-time constant `SBW_NUM_CHANNELS`.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted per-channel safety storage, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Sbw_Types.h"

#define SBW_NUM_CHANNELS        (2U)
#define SBW_ENABLE_A_MAGIC      (0xA55AU)
#define SBW_ENABLE_A_INVERSE    (0x5AA5U)
#define SBW_ENABLE_B_MAGIC      (0x5A5AU)
#define SBW_ENABLE_B_INVERSE    (0xA5A5U)
#define SBW_OK                  (0U)
#define SBW_NOT_OK              (1U)
#define SBW_DEGRADED            (2U)
#define SBW_FALLBACK            (3U)

static uint16 Sbw_EnableA;
static uint16 Sbw_EnableInvA;
static uint16 Sbw_EnableB;
static uint16 Sbw_EnableInvB;

static void Sbw_ClearAllEnable(void)
{
    Sbw_EnableA = 0U;
    Sbw_EnableInvA = 0xFFFFU; /* dual-inverted invalid pattern */
    Sbw_EnableB = 0U;
    Sbw_EnableInvB = 0xFFFFU;
}

uint8 Sbw_MonGate_5ms(const Sbw_RawReqType *req,
                      const Sbw_PlhType *plh,
                      uint16 e2e_status,
                      const uint16 resolver_delta,
                      const uint16 channel_current[SBW_NUM_CHANNELS])
{
    uint8 idx;
    uint8 ret = SBW_OK;

    if ((req == NULL_PTR) || (plh == NULL_PTR) || (channel_current == NULL_PTR)) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_B1342, DEM_EVENT_STATUS_FAILED);
        return SBW_NOT_OK;
    }
    if (e2e_status != E2E_OK) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_E2E, DEM_EVENT_STATUS_FAILED);
        return SBW_FALLBACK;
    }
    if (resolver_delta > SBW_RESOLVER_DELTA_MAX) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_RES_DIV, DEM_EVENT_STATUS_FAILED);
        return SBW_FALLBACK;
    }
    for (idx = 0U; idx < SBW_NUM_CHANNELS; ++idx) {
        if ((req->Duty[idx] > SBW_DUTY_MAX) ||
            (channel_current[idx] > SBW_CURRENT_MAX)) {
            Sbw_ClearAllEnable();
            Dem_ReportErrorStatus(DEM_EVENT_SBW_INV, DEM_EVENT_STATUS_FAILED);
            return SBW_DEGRADED;
        }
    }
    if (plh->DemandState != SBW_DEMAND_OK) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_DEMAND, DEM_EVENT_STATUS_FAILED);
        return SBW_FALLBACK;
    }
    Sbw_EnableA = SBW_ENABLE_A_MAGIC;
    Sbw_EnableInvA = SBW_ENABLE_A_INVERSE;
    Sbw_EnableB = SBW_ENABLE_B_MAGIC;
    Sbw_EnableInvB = SBW_ENABLE_B_INVERSE;
    return ret;
}
```

---

## Reality Cross-Check

- **UN R79 04 series is the binding type-approval anchor, and its failure criteria are numeric and observable.** [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) (04 series, Supplement 6 in force 2025-10) and [UN R79 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf) require no immediate steering-angle change on engine stop or transmission failure (5.3.2.1), M1 steering effort 15 daN intact / 30 daN failed (6.2.6), 24 / 25 figure-of-eight manoeuvres at 10 km/h with 40 m loops for full-power-steering energy reserve (5.3.3.3–5.3.3.6), red/yellow warnings and start-up lamp verification (5.4.2.1.1–5.4.2.1.4), and Annex 4 ASE verification at 100 m radius / 80 km/h ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [WP.29 2025/62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26). A "fail-silent = zero torque" design is therefore **not** automatically acceptable for mechanically decoupled SBW: the dossier keeps a managed handover to `ECU-CH-EPS` where a backup column exists and otherwise a regulated energy-reserve path.
- **ASIL-D for SBW is supported by a public safety assessment, not just the catalogue.** [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) (generic steer-by-wire functional safety assessment) assigns ASIL-D to unintended self-steering, insufficient lateral motion, loss of lateral motion control and intermittent response to driver input, and derives 81 functional safety requirements and 145 candidate DTCs (accessed 2026-12-26). This dossier's four-SWC partition and DTC table are a derived superset, not a production certification claim; OEM HARA and item-level safety goals remain open *(assumption)*.
- **FTTI must be goal- and speed-dependent, not a copied EPS budget.** A public rear-steer angle-limit patent documents a 13 ms actuator FTT at 20 deg/s maximum rotation speed plus a 100 ms ESP FTT, giving a 113 ms combined reaction budget and speed-dependent yaw-rate change limits below 5 deg/s under 50 km/h and below 3 deg/s above 50 km/h ([EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26; [D2 web evidence §2](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Those numbers are advisory context for D2 `G11` per-goal FTTI, not normative front-SBW limits; the 10–20 ms / 20–50 ms budgets in this dossier are *(illustrative)*.
- **`0x27` and `0x29` are different UDS security mechanisms.** ISO 14229-1:2026 retains `0x27` SecurityAccess based on seed/key challenge-response while defining `0x29` Authentication with certificate-based, role-scoped authentication and `0x29` subfunctions for certificate transfer and verification (see [ISO 14229-1:2026](https://www.iso.org/standard/86449.html), accessed 2026-12-26). A dossier must state which mechanism gates which diagnostic role; conflating them hides TARA gaps on a steering actuator where unauthenticated `0x2E` / `0x31` calibration and angle-learn writes are a direct safety threat.
- **ASIL decomposition depends on physical independence, not diagram separation.** ISO 26262-9:2018 Clause 5.4.9 / Table 1 permits `B(D)+B(D)` decomposition for ASIL D, while Clause 7 dependent-failure analysis and ISO 26262-5 hardware targets (public summaries: PMHF < 10 FIT / 10^-8/h, SPFM >= 99 %, LFM >= 90 %) require demonstrated independence ([ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). Shared 12 V feed, shared crystal, shared connector, shared coolant loop or identical firmware on both channels invalidates the decomposition; D2 `G11` packaging-independence analysis is therefore a prerequisite for any `B(D)+B(D)` claim.
- **SOTIF and security are adjacent but non-substitutable.** ISO 21448:2022 covers functional insufficiencies without E/E faults (perception limits, triggering conditions, foreseeable misuse, mode confusion) and excludes random E/E faults handled by ISO 26262 and malicious attacks handled by ISO/SAE 21434 ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26). `ECU-CH-SBW` is the ISO 26262 actuator item, but any `ECU-CH-CA` / `ECU-AD-CTRL` lateral request entering it requires ODD/confidence ramp-out (`REQ-SBW-SAF-004`) plus E2E/SecOC (`REQ-SBW-SEC-002`).
- **Fallback to `ECU-CH-EPS` is a variant-dependent architecture option, not a universal mechanical linkage.** The audit adds `ECU-CH-SBW` precisely because `ECU-CH-EPS` owns the mechanically coupled assist path. The fallback in this dossier assumes a clutched backup column and `ECU-CH-EPS` on `SAFETY-ISLAND` in `VAR-PSUV-001` *(assumption)*; pure steer-by-wire variants without a backup column must satisfy UN R79 5.3.3 energy-reserve and minimum-risk manoeuvre obligations instead, and this distinction must be settled at item definition before HARA sign-off.
- **Web-search rate limit disclosure.** Primary-source retrieval for this dossier used `ctx_index` fallback on the indexed AUTOSAR E2E specification, EP2999614A1 and MDPI 4WS study after `websearch` returned HTTP 429 / keyless-access errors; regulatory numeric claims are consistent with the project's [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) and [EPS dossier](./ecu-ch-eps.md) records accessed 2026-12-26.

## References

1. UN Regulation No. 79 — Uniform provisions concerning the approval of vehicles with regard to steering equipment, 04 series consolidated [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) and [EUR-Lex PDF](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng/pdf) (5.3.1–5.3.3, 5.4.1–5.4.2, 6.2.6, Annex 4 ASE; Supplement 6 in force 2025-10) — accessed 2026-12-26.
2. UN Regulation No. 79 — 03 series baseline [UNECE R079r3e](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf), 04 series [UNECE R079r5e](https://unece.org/sites/default/files/2024-04/R079r5e.pdf) and [R079r5am6e](https://unece.org/sites/default/files/2025-03/R079r5am6e.pdf) — accessed 2026-12-26.
3. UNECE WP.29 ECE-TRANS/WP.29/2025/62 — Proposal for Supplement 8 to the 04 series of UN R79 (electrical storage energy management and warning signals) — [unece.org PDF](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf) — accessed 2026-12-26.
4. NHTSA / Volpe DOT HS 812 576 (2018) — Functional Safety Assessment of a Generic Steer-by-Wire Steering System With Active Steering and Four-Wheel Steering Features (ASIL D goals, 81 FSRs, 145 candidate DTCs) — [nhtsa.gov PDF](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) — accessed 2026-12-26.
5. ISO 26262-3:2018 / ISO 26262-5:2018 / ISO 26262-9:2018 — HARA and safety goals, hardware safety mechanisms and PMHF/SPFM/LFM, ASIL decomposition (Clause 5.4.9 / Table 1) and dependent failures (Clause 7) — [iso.org Part 3](https://www.iso.org/standard/68385.html), [Part 5](https://www.iso.org/standard/68387.html), [Part 5 ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), [Part 9](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+21448-2022.pdf) — accessed 2026-12-26.
7. ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), `0x27` SecurityAccess versus `0x29` Authentication — [iso.org](https://www.iso.org/standard/86449.html) — accessed 2026-12-26.
8. AUTOSAR — E2E Protocol Specification R22-11, CP E2E Library, E2E Transformer and SecOC — [AUTOSAR E2E PRS](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [CP SWS E2ETransformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) — accessed 2026-12-26.
9. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R155 [2025/5], UN R156 01 series (in force 2026-06-04) — [UNECE vehicle regulations](https://unece.org/transport/vehicle-regulations), [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
10. EP2999614A1 — Method of controlling a maximum steering angle of a rear wheel of a vehicle (13 ms actuator FTT at 20 deg/s, 100 ms ESP FTT, 113 ms combined, speed-dependent yaw-rate limits) — [patents.google.com](https://patents.google.com/patent/EP2999614A1/en) — accessed 2026-12-26.
11. MDPI Energies 2021, 14(19), 6306 — coordinated 4WS / AFS / RWS / ESC yaw-moment control study (advisory angle envelope context) — [mdpi.com](https://www.mdpi.com/1996-1073/14/19/6306) — accessed 2026-12-26.
12. Repository baselines — [Discovery audit §2–§3](../audits/missing-ecu-discovery.md), [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md), [D2 EPS dossier](./ecu-ch-eps.md), [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, item definition, safety goals `SG-CH-SBW-01/02`, ASIL-D classification, per-goal FTTI (10–20 ms / 20–50 ms) and `B(D)+B(D)` independence claims are *(illustrative)* / *(assumption)* pending OEM sign-off and DFA.
- Backup-column availability and `ECU-CH-EPS` on `SAFETY-ISLAND` fallback clutch/heartbeat architecture are *(assumption)*; pure SBW variants must instead prove UN R79 5.3.3 energy-reserve and minimum-risk behaviour.
- All DTC hex codes beyond the baseline families `C0460`/`U0100`/`U0121`, E2E Data IDs, SecOC freshness values, calibration thresholds (hand-demand divergence 2 deg / 0.8 Nm / 20 ms, resolver divergence, inverter current window, thermal derate at 105 C, SOTIF ramp-out rate, fallback handshake 20 ms), peak phase current 60–90 A, supply windows 9–16 V / 6 V dip and CPU/memory budgets are *(illustrative)* / *(assumption)*.
- Exact E2E profile assignment per PDU (P04 vs P05), `0x27` vs `0x29` role matrix per diagnostic service, DoIP gateway routing, RXSWIN DID numbers, 24 V van qualification and UN R79 Supplement 8 adoption status require system-level integration agreement with the D2 domain owner and regional type-approval authority.
- The SWE.4 C snippet is an illustrative MISRA/CERT-oriented pattern, not production-certified code; `ISO 14229-1:2026` and `NHTSA DOT HS 812 576` URLs were carried from the project's 2026-12-26 evidence baseline because live web fetch returned 403 / 429 during this session.
