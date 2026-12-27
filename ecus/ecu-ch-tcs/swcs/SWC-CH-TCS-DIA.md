# SWC-CH-TCS-DIA

**Parent ECU:** `ECU-CH-TCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

### 6.4 `SWC-CH-TCS-DIA` — Safety Gate, E2E, Diagnostics and Calibration

**Purpose:** run the independent monitor core, enforce dual-inverted publication enable, terminate E2E P04/P05 and SecOC checks, manage UDS/DoIP and Dem/FiM events, and hold signed calibration and variant coding.

```mermaid
flowchart LR
  SLIP["SLIP sensor state"] --> CHK["Independent plausibility and priority checks"]
  TRQ["TRQ raw cut request"] --> CHK
  BRD["BRD raw diff brake request"] --> CHK
  E2E["E2E P04 P05 and SecOC status"] --> CHK
  WDG["WdgM and lockstep status"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable words"]
  DEC -->|"NO"| SAFE["Zero torque cut release differential brake"]
  DUAL --> PUB["Guarded E2E protected publication"]
  SAFE --> WARN["Yellow telltale and Dem freeze frame"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as DoIP gateway
  participant DIA as SWC CH TCS DIA
  participant MON as Monitor core
  participant NVM as NvM and HSM
  TST->>GW: UDS 0x22 read RXSWIN and slip coding signature
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response
  TST->>DIA: UDS 0x2E write slip target dataset
  DIA->>MON: Query TCS_ACTIVE and standstill
  MON-->>DIA: Inactive and standstill confirmed
  DIA->>NVM: Verify HSM signature and variant binding
  alt Signature valid and safing satisfied
    DIA->>NVM: Commit signed coding slot
    DIA-->>TST: 0x2E positive response
  else Signature invalid or TCS active
    DIA-->>TST: NRC 0x33 or 0x22
    DIA->>MON: Log integrity event
  end
  TST->>DIA: UDS 0x31 torque interface plausibility routine
  DIA->>MON: Execute guarded routine
  MON-->>DIA: Result and Dem freeze frame
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | CAN FD PDUs from `WSS`, `IMU`, `SAS`, `PED`, `VCU`, `VDC`, `ESC` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` | ISO 14229-1 | `0x27`/`0x29` auth + safing interlock | Event |
| Out | `CH_TCS_Enable`, `CH_TCS_EnableInv`, `CH_TCS_SafeState` | 0xA55A / 0x5AA5, enum | Dual-inverted storage + hardware monitor | 10 ms *(illustrative)* |
| Out | `CH_TCS_TorqueCut`, `CH_TCS_BrakeDiff`, `CH_TCS_WarningLamp`, `CH_RXSWIN` | Nm, bar, bool, string | E2E P05 + Dem / gateway | 10 ms / on request |

**Scheduling & calibration:** `Task_Mon` 10 ms on monitor core *(illustrative)*, WCET 0.8 ms *(illustrative)*; E2E MaxDeltaCounter per PDU *(illustrative)*; watchdog window 10–20 ms *(illustrative)*; OTA activation blocked while `TCS_ACTIVE` (`REQ-TCS-SEC-004`).

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Reset, zero torque cut and diff brake, yellow telltale | `B1342` |
| E2E or SecOC integrity violation | E2E / SecOC verdict | Discard PDU, release torque cut, cancel external request | `U0100`, `U0293`, `U1A00` *(illustrative)* |
| Unsigned calibration / coding | HSM signature at boot | Refuse TCS publication, driver demand unchanged | `U0300`, NRC `0x33` / `0x22` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Self test and wheel plus powertrain E2E healthy
  INIT --> DEGRADED: Self test failure
  ARMED --> IDLE: Driver propulsion demand present
  IDLE --> TRUNCATE: Drive wheel slip above target
  TRUNCATE --> DIFF_BRAKE: Residual slip after torque truncation
  DIFF_BRAKE --> TRUNCATE: Residual slip cleared
  TRUNCATE --> IDLE: Slip cleared and torque restored
  ARMED --> YIELD_ESC: ABS or ESC yaw priority active
  YIELD_ESC --> IDLE: Stability condition resolved
  ARMED --> DEGRADED: Single sensor or powertrain plausibility fault
  DEGRADED --> IDLE: Yellow telltale on and TCS inhibited
  DEGRADED --> SAFE_RELEASE: Second fault or monitor mismatch
  TRUNCATE --> SAFE_RELEASE: Monitor gate denied
  SAFE_RELEASE --> SERVICE: Fault latched and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant WSS as SWC CH TCS SLIP
  participant TRQ as SWC CH TCS TRQ
  participant BRD as SWC CH TCS BRD
  participant DIA as SWC CH TCS DIA
  participant VCU as ECU PT VCU
  participant ESC as ECU CH ESC
  DRV->>WSS: Demand full acceleration on low mu
  WSS->>TRQ: Driven wheel slip above target
  TRQ->>BRD: Excess torque and residual slip estimate
  TRQ->>DIA: Raw bounded torque cut request
  DIA->>VCU: Guarded E2E P05 CH_TCS_TorqueCut
  BRD->>DIA: Raw differential brake request
  DIA->>ESC: Guarded E2E P05 CH_TCS_BrakeDiff
  Note over WSS,ESC: Inject powertrain PDU E2E timeout and ESC yaw priority conflict
  DIA-->>TRQ: E2E FAIL and VDC yaw override
  TRQ->>DIA: Zero torque cut request within 20 ms budget
  BRD->>DIA: Release differential brake
  DIA->>VCU: Zero cut release full driver torque
  DIA->>ESC: Differential brake zero
  DIA-->>DRV: Yellow TCS telltale and Dem freeze frame
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`TCS_TrqGate`):** ports `SlipTargetRatio`, `SlipActual[4]`, `TorqueAvail`, `VdcTorqueLimit`, `E2EStatus`, `MonitorEnable`; runnable `RE_TcsTrqGate_10ms`; internal data `uint16 enable_word`, `uint16 enable_inv_word`, `sint16 last_cut_nm`; return codes `TCS_OK (0)`, `TCS_NOT_OK (1)`, `TCS_DEGRADED (2)`; error handling = zero published torque cut, clear both enable words, report Dem event.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, slew limiting and dual-inverted safety storage:

```c
#include "E2E.h"
#include "Dem.h"
#include "Tcs_Types.h"

#define TCS_ENABLE_MAGIC    (0xA55AU)
#define TCS_ENABLE_INVERSE  (0x5AA5U)
#define TCS_NOT_OK          (1U)
#define TCS_DEGRADED        (2U)
#define TCS_OK              (0U)

static uint16 Tcs_EnableWord;
static uint16 Tcs_EnableInvWord;
static sint16 Tcs_LastCutNm;

static void Tcs_ReleaseTorqueCut(void)
{
    Tcs_EnableWord = 0U;
    Tcs_EnableInvWord = 0xFFFFU;
    Tcs_LastCutNm = 0;
}

uint8 Tcs_TrqGate_10ms(sint16 torque_avail_nm,
                       sint16 vdc_limit_nm,
                       sint16 raw_cut_nm,
                       uint16 e2e_status,
                       sint16 *pub_cut_nm)
{
    sint16 bound;
    sint16 slew_cut;

    if ((pub_cut_nm == NULL_PTR) || (e2e_status != E2E_OK)) {
        Tcs_ReleaseTorqueCut();
        Dem_ReportErrorStatus(DEM_EVENT_TCS_E2E, DEM_EVENT_STATUS_FAILED);
        return TCS_NOT_OK;
    }
    if ((torque_avail_nm < 0) || (vdc_limit_nm < 0) || (raw_cut_nm < 0)) {
        Tcs_ReleaseTorqueCut();
        Dem_ReportErrorStatus(DEM_EVENT_TCS_PLAUS, DEM_EVENT_STATUS_FAILED);
        return TCS_DEGRADED;
    }
    bound = (torque_avail_nm < vdc_limit_nm) ? torque_avail_nm : vdc_limit_nm;
    slew_cut = raw_cut_nm;
    if (slew_cut > TCS_MAX_CUT_NM) {
        slew_cut = TCS_MAX_CUT_NM;
    }
    if ((slew_cut - Tcs_LastCutNm) > TCS_SLEW_STEP_NM) {
        slew_cut = (sint16)(Tcs_LastCutNm + TCS_SLEW_STEP_NM);
    }
    if (slew_cut > bound) {
        slew_cut = bound;
    }
    if ((Tcs_EnableWord != TCS_ENABLE_MAGIC) ||
        (Tcs_EnableInvWord != TCS_ENABLE_INVERSE)) {
        slew_cut = 0;
    }
    Tcs_LastCutNm = slew_cut;
    *pub_cut_nm = slew_cut;
    return TCS_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **TCS is a functional allocation, not a mandated standalone box.** Production passenger cars merge ABS/TCS/ESC/HSA into one electronic brake control module (`ECU-CH-EBCM`) and coordinate drive torque with the powertrain controller over CAN FD ([D2 web evidence §4 G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). `ECU-CH-TCS` remains the authoritative V-Model owner of traction-control safety goals, requirements and DTCs.
- **Regulatory hooks are ESC clauses, not a standalone TCS homologation annex.** UN R13-H §2.25.5 includes propulsion-torque modification in the ESC definition, and Annex 9 Part A 2.3 plus FMVSS 126 S5.1.3 require ESC to remain activatable while TCS is active ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26). TCS requests must therefore never override ABS or ESC stability authority.
- **FFI/ASIL decomposition caveat (`G8`).** A QM/ASIL-B powertrain torque consumer plus an ASIL-D traction supervisor on shared compute cannot claim `C(D)+A(D)` or `B(D)+B(D)` unless ISO 26262-9:2018 Table 1 independence and Clause 7 dependent-failure analysis are proven; otherwise the full original ASIL is inherited ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). E2E detection-only profiles also require consumer timeout and MaxDeltaCounter reactions ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).
- **The 20 ms FTTI is a domain assumption, not a HARA result.** FTTI must be derived per safety goal for unintended deceleration and yaw torque, covering detection, arbitration, powertrain torque response and FDTI/FRTI allocation (D2 gap `G11`).
- **SOTIF belongs to the request boundary, not the slip estimator alone.** False-positive ADS torque truncation or low-confidence ODD conditions are addressed under ISO 21448:2022 with scenario and triggering-condition evidence ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26).

## References

1. UN Regulation No. 13-H — consolidated 2015 text (§2.25.5 propulsion-torque modification; Annex 9 Part A 2.1, 2.3 ESC concurrent with ABS/TCS) — [EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29) — accessed 2026-12-26.
2. UN Regulation No. 13-H, 02 series of amendments (EU 2026/502, Annex 6 ABS and Annex 9 Part A ESC) — [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
3. US eCFR 49 CFR 571.126 — Standard No. 126; Electronic stability control systems for light vehicles (S5.1.3 activatable with ABS/TCS active) — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-571.126) — accessed 2026-12-26.
4. ISO 26262-5:2018 — Hardware-level development and random hardware failure targets — [iso.org](https://www.iso.org/standard/68387.html) — accessed 2026-12-26.
5. ISO 26262-9:2018 — ASIL decomposition Table 1, coexistence Clause 6 and dependent failures Clause 7 — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
7. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 4 / Profile 5) — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); AUTOSAR FO Security Overview — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html); UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
9. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, item-level safety goals and per-goal FTTI / FDTI / FRTI are not public: ASIL-D classification, 20 ms FTTI and any `B(D)+B(D)` decomposition across TCS and powertrain channels are *(illustrative)* / *(assumption)* pending sign-off and DFA.
- All DTC hex families, E2E Data IDs, SecOC freshness values, slip targets, torque-cut slew step, regen-first blend map, powertrain timeout and power/thermal budgets are *(illustrative)* / *(assumption)*.
- Exact P04 vs P05 profile assignment per CAN FD PDU, powertrain torque-acknowledgement contract, `ECU-CH-VDC` yaw priority arbitration and `ECU-CH-EBCM` merge trace boundaries require D2/D1 integration agreement.
