# SWC-CH-SRS-SQUIB

**Parent ECU:** `ECU-CH-SRS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

### 6.4 `SWC-CH-SRS-SQUIB` — Squib Loop and Capacitor Supervision

**Purpose:** supervise squib loop resistance and capacitor voltage/ESR, drive external safing FETs and squib outputs from the dual isolated **18 V** deployment rails only under AND-gated enable, and enforce pyro diagnostic lockout after a deployment event.

```mermaid
flowchart LR
  GATE["AND gated fire enable"] --> FET["Safing FET and squib driver"]
  CAP["Dual isolated capacitors nominal 18 V"] --> FET
  RES["Squib resistance and capacitor ADC"] --> SUP["Loop and capacitor supervision"]
  SUP --> DIAG["DTC freeze frame and airbag warning"]
  SUP --> LOCK["Pyro routine lockout"]
  FET --> PYRO["Airbag stages tensioners hood pyro"]
```

```mermaid
sequenceDiagram
  autonumber
  participant ACC as SWC CH SRS ACC
  participant CRASH as SWC CH SRS CRASH
  participant SAFING as SWC CH SRS SAFING
  participant SQUIB as SWC CH SRS SQUIB
  participant FET as Safing FET and squib driver
  participant PWR as ECU EN PWR
  participant EDR as ECU SY EDR
  ACC->>CRASH: Time stamped longitudinal and satellite acceleration
  CRASH->>CRASH: Time zero 0.8 km/h in 20 ms and delta V integration
  CRASH->>SAFING: Fire decision A
  SAFING->>SAFING: Safing sensor plus fire decision B plus dual inverted words
  SAFING->>SQUIB: AND gated fire enable
  SQUIB->>FET: Guarded stage 1 squib current pulse from capacitor
  FET-->>SQUIB: Squib current and resistance feedback
  CRASH->>PWR: E2E P05 HV disconnect request
  CRASH->>EDR: Locked deployment time 0 to 250 ms +/-2 ms 1 ms
  Note over ACC,EDR: Inject single bit upset into fire enable word
  SAFING->>SQUIB: Clear both enable words before FET gate
  SQUIB-->>EDR: No firing Dem event B1342 and warning lamp
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_SRS_FireEnable`, `CH_SRS_FireEnableInv`, `CH_SRS_FireGateOk` | 0xA55A / 0x5AA5, bool | Dual-inverted storage + hardware safing FET | 2 ms *(illustrative)* |
| In | Squib loop current/resistance, capacitor voltage/ESR | A, mΩ, V | ADC window and open/short supervision | 5 ms *(illustrative)* |
| Out | `CH_SRS_FireCmd`, `CH_SRS_SquibState`, `CH_SRS_CapState`, `CH_Dem_EventReq` | bool, bitfields, event | To `FET`, `CRASH`, Dem / cluster | Event / 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Squib` 5 ms *(illustrative)*, WCET 0.8 ms *(illustrative)*; capacitor charge test and squib resistance windows *(illustrative)*; nominal deployment voltage **18 V** and **100–200 ms** reserve are sourced `[R26]`.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Squib open or short | Resistance/current out of window | Disable affected loop, red airbag warning, freeze frame | `B0001`–`B0050` loop-specific *(illustrative)* |
| Capacitor charge or ESR failure | Voltage/ESR monitor | Disable affected deployment rail, warning lamp | `B0045`, `0x31` capacitor routine |
| Post-crash pyro diagnostic access | `EDR_LOCKED` flag | Reject `0x31`/`0x2E` until authenticated service reset | NRC `0x33` / `0x22`, `REQ-CH-DIA-004` |

---

## 7. Operating Modes and End-to-End Fault Injection

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Dual MCU self test capacitor charge and PSI5 healthy
  INIT --> DEGRADED: Self test failure
  ARMED --> MONITORING: 10 ms OFF or ON crash monitoring
  MONITORING --> TIME_ZERO: 49 CFR 563.5 time zero criteria met
  TIME_ZERO --> NON_DEPLOY: Trigger or safing criteria not met
  TIME_ZERO --> FIRE: Dual MCU AND gate and safing sensor agree
  FIRE --> POST_CRASH: EDR locked HV disconnect requested pyro locked
  MONITORING --> DEGRADED: Squib capacitor or PSI5 fault
  DEGRADED --> MONITORING: Fault cleared and diagnostic reset pass
  DEGRADED --> LOOP_DISABLED: Second independent fault
  LOOP_DISABLED --> SERVICE: Authenticated repair and ignition cycle
  POST_CRASH --> SERVICE: EDR retrieved and authenticated service reset
  SERVICE --> INIT: Ignition cycle
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant ACC as SWC CH SRS ACC
  participant CRASH as SWC CH SRS CRASH
  participant SAFING as SWC CH SRS SAFING
  participant SQUIB as SWC CH SRS SQUIB
  participant PWR as ECU EN PWR
  participant EDR as ECU SY EDR
  DRV->>ACC: Severe frontal barrier impact
  ACC->>CRASH: Time stamped acceleration and PSI5 frames
  CRASH->>CRASH: Time zero and delta V 0 to 250 ms
  CRASH->>SAFING: Fire decision A
  SAFING->>SQUIB: AND gated fire enable
  SQUIB->>SQUIB: Stage 1 squib fire from capacitor
  CRASH->>PWR: HV disconnect and service isolation request
  CRASH->>EDR: Locked deployment time record +/-2 ms 1 ms
  Note over ACC,EDR: Inject squib resistance out of range on stage 2 loop
  SQUIB->>CRASH: Loop fault after stage 1 deployment
  CRASH->>EDR: Append loop fault freeze frame
  Note over SAFING,SQUIB: Inject single bit upset in fire enable word pre crash
  SAFING->>SQUIB: Clear both enable words and block FET gate
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`SRS_SafingGate`):** ports `FireDecA`, `FireDecB`, `SafingSensor`, `E2EStatus`, `SupplyOk`, `CapState`; runnable `RE_SrsSafingGate_2ms`; internal data `uint16 fire_enable_word`, `uint16 fire_enable_inv_word`, `uint16 dem_bitmask`; return codes `SRS_OK (0)`, `SRS_NOT_OK (1)`, `SRS_BLOCKED (2)`; error handling = clear both enable words, block safing FET gate, report Dem event.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted firing storage and explicit initialisation:

```c
#include "Dem.h"
#include "Srs_Types.h"

#define SRS_FIRE_MAGIC      (0xA55AU)
#define SRS_FIRE_INVERSE    (0x5AA5U)
#define SRS_OK              (0U)
#define SRS_NOT_OK          (1U)
#define SRS_BLOCKED         (2U)

static uint16 Srs_FireEnableWord;
static uint16 Srs_FireEnableInvWord;

static void Srs_ClearFireEnable(void)
{
    Srs_FireEnableWord = 0U;
    Srs_FireEnableInvWord = 0xFFFFU; /* dual-inverted invalid pattern */
}

uint8 Srs_SafingGate_2ms(uint8 dec_a,
                         uint8 dec_b,
                         uint8 safing_sensor,
                         uint8 cap_state,
                         uint16 supply_status)
{
    if ((supply_status != SRS_SUPPLY_OK) || (cap_state != SRS_CAP_OK)) {
        Srs_ClearFireEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SRS_SUPPLY, DEM_EVENT_STATUS_FAILED);
        return SRS_BLOCKED;
    }
    if ((dec_a == 0U) && (dec_b == 0U) && (safing_sensor == 0U)) {
        Srs_ClearFireEnable();
        return SRS_OK;
    }
    if ((dec_a == 1U) && (dec_b == 1U) && (safing_sensor == 1U) &&
        (Srs_FireEnableWord != SRS_FIRE_MAGIC) &&
        (Srs_FireEnableInvWord != SRS_FIRE_INVERSE)) {
        Srs_FireEnableWord = SRS_FIRE_MAGIC;
        Srs_FireEnableInvWord = SRS_FIRE_INVERSE;
        Dem_ReportErrorStatus(DEM_EVENT_SRS_FIRE, DEM_EVENT_STATUS_PASSED);
        return SRS_OK;
    }
    Srs_ClearFireEnable();
    Dem_ReportErrorStatus(DEM_EVENT_SRS_SAFING, DEM_EVENT_STATUS_FAILED);
    return SRS_NOT_OK;
}
```

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **EDR timing is a hard public-law requirement, not a calibration preference.** 49 CFR 563.5 defines `time zero` (0.8 km/h in 20 ms longitudinal, 5 ms lateral, or irreversible restraint deployment), `trigger threshold` (8 km/h in 150 ms), `deployment time` and `End of Event Time`; 49 CFR 563.7 requires longitudinal delta-V at 100 samples/s from 0–250 ms or 0 to End-of-Event + 30 ms, whichever is shorter; 49 CFR 563.8 Table III requires 0–250 ms, +/-2 ms accuracy and 1 ms resolution for deployment times; 49 CFR 563.9 forbids overwriting deployment-event memory ([eCFR 49 CFR 563.5](https://www.ecfr.gov/current/title-49/section-563.5), [563.7](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.7), [563.8](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8), [563.9](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.9), accessed 2026-12-26). This closes D2 gap `G14`.
- **Production ACU is a dual-µC safety island, not a ZCU pyro partition.** Internal + PSI5 satellite accelerometers, independent safing sensor, dual isolated 18 V rails, 100–200 ms capacitor reserve and AND-gated dual-µC firing decision are the production pattern ([D2 web evidence §1.5 `[R26]`/`[R27]`](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26; D2 gaps `G4`, `G7`). ISO 26262-9:2018 Clause 6 and ISO 26262-6:2018 7.4.9 require full FFI and MPU-equivalent evidence before any ZCU-hosted pyro claim ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26).
- **UN R100 post-crash HV disconnect is a cross-domain interface, not an ACU-internal function.** `ECU-CH-SRS` emits an E2E + SecOC crash-confirmed request to `ECU-EN-PWR` and D1 HV safety for post-crash de-energisation and service isolation; brake and steering availability after HV loss must be verified (D2 gap `G12`; [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26). The 10 ms-crash-request timing is *(assumption)* pending OEM crash-energy and contactor characterisation.
- **PSI5 is a two-wire current-modulated link, not a differential voltage bus.** 125 kbps nominal (189 kbps optional), 8–24 data bits + parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink and 1 µs MCU timestamp ([PSI5 overview](https://www.psi5.org/overview), accessed 2026-12-26); exact satellite placement and discriminator curves remain OEM confidential.
- **10^-8 /h unintended-deployment target is a published two-µC result.** Single-µC variants failed the same probabilistic model-checking criterion in the cited study; ASIL-D hardware reference targets require FMEDA and DFA evidence at item level.

## References

1. US eCFR 49 CFR 563.5 — Event Data Recorders, Definitions (`time zero`, `deployment time`, `trigger threshold`, `End of Event Time`, delta-V sampling) — [ecfr.gov](https://www.ecfr.gov/current/title-49/section-563.5) — accessed 2026-12-26.
2. US eCFR 49 CFR 563.7 — Data elements (0–250 ms or End-of-Event + 30 ms, 100 samples/s) — [ecfr.gov](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.7) — accessed 2026-12-26.
3. US eCFR 49 CFR 563.8 — Data format (0–250 ms, +/-2 ms accuracy, 1 ms resolution for deployment times) — [ecfr.gov](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.8) — accessed 2026-12-26.
4. US eCFR 49 CFR 563.9 — Data capture (deployment-event memory lock) — [ecfr.gov](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-563/section-563.9) — accessed 2026-12-26.
5. UN Regulation No. 100 Rev.3 — Electric powertrain safety, post-crash electrical safety and HV isolation interaction — [unece.org R0100r3e.pdf](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) — accessed 2026-12-26.
6. PSI5 — Peripheral Sensor Interface 5 overview and data link layer (125/189 kbps, two-wire current modulation, parity / 3-bit CRC) — [psi5.org/overview](https://www.psi5.org/overview) — accessed 2026-12-26.
7. NASA Advanced Air Bag Technology Assessment (10–15 ms sensing, 2–3 ms inflator, ~30 ms bag inflation) — [ntrs.nasa.gov](https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf); PMC Evaluation of Advanced Air Bag Deployment Algorithm Performance using EDRs — [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC3256779) — accessed 2026-12-26.
8. ISO 26262-5:2018 — [iso.org](https://www.iso.org/standard/68387.html); ISO 26262-9:2018 Clause 6 and Table 1 — [iso.org](https://www.iso.org/standard/68391.html); ISO/SAE 21434:2021 — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
9. AUTOSAR FO R24-11 E2E Protocol Specification — [autosar.org PDF](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); UN R155 / UN R156 — [unece.org vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
10. Repository baselines and D2 evidence — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, safety goals `SG-CH-03/04`, crash discriminator curves, safing thresholds, occupancy classification and per-goal FTTI are confidential: ASIL-D allocations, 10 ms `OFF` monitor and 2 ms safety-µC cycle are *(illustrative)* / *(assumption)* pending sled and crash sign-off.
- All DTC hex families (`B0001`–`B0050`, `B0040`, `B0045`, `B0050`, `B1342`), E2E Data IDs, SecOC freshness, squib resistance windows, capacitor ESR limits and HV-disconnect request timing are *(illustrative)* / *(assumption)*.
- `ECU-CH-CRASH` satellite interfaces and `ECU-CH-PED-PROT` hood-pyro channels must be formally reparented to the ACU boundary (D2 `G7`) with EDR deployment-time coverage (D2 `G14`) and post-crash HV isolation proof across `ECU-EN-PWR` / D1 (D2 `G12`).
