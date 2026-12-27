# SWC-ODD-ARBITR-MRM

**Parent ECU:** `ECU-AD-ODD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-odd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md).

### 6.3 `SWC-ODD-ARBITR-MRM` — AEBS/ADS Arbitration, Driver-Availability Escalation & MRM Supervisor

**Responsibility:** Combine `ODDStatus`, `SOTIFTriggerMask`, `FallbackReadiness` inputs (`ECU-AD-DMS` as one input) and `ECU-AD-ADS` health; assert/release `AdsActiveInterlock` for UN R152 Supp. 6 mutual exclusion; run the transition-demand timer; issue `MRMRequest` to `ECU-AD-CTRL` on `SAFETY-ISLAND`; supervise standstill, hazard lamps, restart lock and EDR/DSSAD companion reason codes. ASIL-D *(illustrative)*; no direct actuator outputs.

#### 6.3.1 Block Architecture

Traces `REQ-ODD-FUN-003`, `REQ-ODD-FUN-004`, `REQ-ODD-SAF-003`, `REQ-ODD-IF-002`.

```mermaid
flowchart LR
  ODD["SWC-ODD-TAXONOMY-EVAL ODDStatus"] --> READY["SystemFallbackReadiness Arbiter"]
  TRIG["SWC-ODD-SOTIF-TRIGMON sustained trigger"] --> READY
  DMS["ECU-AD-DMS availability one input"] --> READY
  ADS["ECU-AD-ADS health and diversity verdict"] --> READY
  HMI["HPC-COCKPIT acknowledgement"] --> READY
  READY --> INT["AdsActiveInterlock Latch"]
  INT -->|"Interlock state"| CA["ECU-AD-CA and ECU-AD-DC"]
  READY --> TIMER["TransitionDemandTimer"]
  TIMER --> SEL["TargetStopArea and MRMReason"]
  MAP["ECU-AD-MAP stop area candidates"] --> SEL
  SEL -->|"MRMRequest aim <=4.0 m/s2"| ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ISL -->|"Standstill and hazard lamps"| LOCK["RestartLock and Event Recorder"]
  LOCK --> EDR["ECU-SY-EDR and UN R157 DSSAD companion"]
```

#### 6.3.2 Decision Flowchart (with explicit fail-safe branch)

Traces `REQ-ODD-FUN-004`, `REQ-ODD-PRF-002`, `REQ-ODD-SAF-003`, `UC-ODD-003`.

```mermaid
flowchart TD
  IN["Arbitration cycle 10 ms assumption"] --> INT{"Interlock state consistent with ADS active"}
  INT -- "No" --> FAIL["Fail safe: inhibit ADS restore AEBS via ECU-AD-CA"]
  INT -- "Yes" --> ODD{"ODD valid and no sustained SOTIF trigger"}
  ODD -- "No" --> TD["Issue TransitionDemand and release interlock on exit"]
  ODD -- "Yes" --> FB{"System fallback readiness proven"}
  FB -- "No" --> TD
  FB -- "Yes" --> OK["Assert AdsActiveInterlock and permit ADS"]
  TD --> SEV{"Severe supervisor or interlock failure"}
  SEV -- "Yes" --> NOW["Start MRM immediately without timer"]
  SEV -- "No" --> TMR{"Transition timer elapsed earliest 10 s sourced"}
  TMR -- "No" --> DRV{"Driver resumed and ODD valid"}
  DRV -- "Yes" --> OK
  DRV -- "No" --> TD
  TMR -- "Yes" --> NOW
  NOW --> CMD["Send MRMRequest to island aim <=4.0 m/s2 hazard lights"]
  FAIL --> DEM["Report U1A46 DTC and EDR reason"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-ODD-SAF-003`, `REQ-ODD-DIA-002`, `ATP-ODD-005`.

```mermaid
sequenceDiagram
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant MON as "SWC-ODD-SOTIF-TRIGMON"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  participant CA as "ECU-AD-CA AEBS interlock"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant LCM as "ECU-BD-LCM"
  participant EDR as "ECU-SY-EDR and DSSAD companion"
  EVAL->>ARB: "ODDStatus invalid boundary exit"
  MON->>ARB: "SOTIFTriggerMask sustained"
  ARB->>CA: "AdsActiveInterlock release AEBS reactivated on ADS deactivation"
  ARB->>ARB: "Start transition demand timer earliest 10 s sourced"
  Note over ARB,ISL: "Severe interlock mismatch escalates immediately"
  ARB->>ISL: "MRMRequest aim <=4.0 m/s2 E2E Profile 5"
  ISL->>LCM: "Activate hazard warning lights at MRM start"
  ISL->>ISL: "Mirrored envelope check and independent safe stop"
  ISL-->>ARB: "Standstill in target stop area"
  ARB->>ARB: "Deactivate ADS inhibit move away set restart lock"
  ARB->>EDR: "MRM reason code snapshot and U1A1E U1A46 DTCs"
```

#### 6.3.4 Arbitration and MRM State Machine

Traces `REQ-ODD-FUN-004`, `REQ-ODD-SAF-003`, `UC-ODD-004`.

```mermaid
stateDiagram-v2
  state "IDLE no ADS active AEBS armed" as IDLE
  state "ADS_INTERLOCK AEBS deactivated ADS permitted" as ADS_INTERLOCK
  state "TRANSITION_WAIT demand timer running" as TRANSITION_WAIT
  state "MRM_ACTIVE deceleration hazard lights" as MRM_ACTIVE
  state "SAFE_STOP standstill EDR and restart lock" as SAFE_STOP
  state "ISLAND_FALLBACK mirrored safe stop" as ISLAND_FALLBACK
  state "INHIBITED ADS locked out AEBS restored" as INHIBITED
  [*] --> IDLE
  IDLE --> ADS_INTERLOCK : "ODD valid fallback readiness interlock asserted"
  ADS_INTERLOCK --> TRANSITION_WAIT : "ODD exit SOTIF trigger or driver unavailable"
  ADS_INTERLOCK --> MRM_ACTIVE : "severe supervisor or interlock failure"
  TRANSITION_WAIT --> ADS_INTERLOCK : "driver resumed and ODD valid"
  TRANSITION_WAIT --> MRM_ACTIVE : "timer elapsed earliest 10 s sourced"
  ADS_INTERLOCK --> ISLAND_FALLBACK : "HPC supervisor partition fault"
  ISLAND_FALLBACK --> SAFE_STOP : "island standstill reached"
  MRM_ACTIVE --> SAFE_STOP : "standstill hazard lights EDR reason"
  SAFE_STOP --> INHIBITED : "move away inhibited new run cycle required"
  INHIBITED --> IDLE : "new engine start run cycle and self test pass"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ODDStatus`, `ViolatedElementVector`, `SOTIFTriggerMask`, `ECU-AD-DMS` availability, `ECU-AD-ADS` health, `ECU-AD-MAP` stop-area candidates, HMI acknowledgement, `ECU-AD-CTRL` standstill/hazard status, run-cycle status |
| Outputs | `FallbackReadiness`, `AdsActiveInterlock`, `TransitionDemand`, `MRMRequest`, `MRMReasonCode`, restart-lock state, EDR/DSSAD companion trigger, Dem events |
| Units / byte order | Deceleration m/s^2, distance m, timers ms; E2E Profile 5 CAN FD to island with explicit byte order and units |
| Scheduling | *(assumption)* 10 ms arbitration/MRM supervision cycle, WCET *(assumption: <=4 ms)*; mirrored on island lockstep MCU |
| Calibration | Transition-demand timer per market UN R157 clause, <=4.0 m/s^2 aim *(sourced)*, stop-area policy, restart-lock polarity, interlock debounce *(assumption)* |
| Failure modes | Stuck interlock latch, timer overrun, unavailable stop area, island mismatch, hazard-lamp fault, EDR trigger failure, restart-lock bypass, DMS misclassification dominating readiness |
| DTC / UDS *(illustrative)* | `U1A1E` MRM triggered, `U1A46` AEBS/ADS interlock mismatch, `U1A47` transition timer fault, `U1A48` MRMRequest rejected by island, `U1A49` restart-lock integrity; `0x19` `0x02` read, DID `0xF1E2` MRM status via `0x22`, clear `0x14` only after authenticated `0x29`/`0x27` |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented ODD-Exit & MRM Guard

```c
/* SWE4-ODD-001: ASIL-D guard for ODD-exit transition demand and UN R157 MRM.
   MISRA C:2025 / CERT C: explicit init, bounded checks, no dynamic allocation. */
#include <stdint.h>
#include <stdbool.h>

#define ODD_MRM_DECEL_AIM_MAX_100 400U /* 4.00 m/s^2 x 100, sourced UN R157 Rev.1 */
#define ODD_TRANSITION_MIN_MS    10000U /* earliest 10 s, UN R157 00-series text */

typedef struct {
    uint32_t demand_elapsed_ms;
    uint16_t decel_cmd_100;
    uint8_t  odd_valid;
    uint8_t  sotif_trigger_active;
    uint8_t  severe_failure;
    uint8_t  interlock_ok;
    uint8_t  island_verdict_ok;
    uint8_t  crc_ok;
    uint8_t  counter_ok;
} OddMrmGuard;

bool Odd_AllowMrmRequest(const OddMrmGuard *g)
{
    bool allow = false;
    bool timer_ok = false;

    if (g == NULL) {
        return false;
    }
    /* Severe failure or sustained ODD violation bypasses full transition timer. */
    timer_ok = (g->severe_failure == 1U) ||
               (g->demand_elapsed_ms >= ODD_TRANSITION_MIN_MS);

    if (timer_ok &&
        (g->odd_valid == 0U || g->sotif_trigger_active == 1U ||
         g->severe_failure == 1U) &&
        (g->decel_cmd_100 <= ODD_MRM_DECEL_AIM_MAX_100) &&
        (g->interlock_ok == 1U) &&
        (g->island_verdict_ok == 1U) &&
        (g->crc_ok == 1U) && (g->counter_ok == 1U)) {
        allow = true;
    }
    return allow;
}
```

---

## 7. Diagnostics, DTC/UDS and Security Contract

| Aspect | Contract |
|---|---|
| Diagnostic transports | UDS ISO 14229-1:2026 over DoIP ISO 13400-2 (with optional TLS port 3496) and CAN FD ISO 14229-3; routed through [`ECU-SY-DCM`](./ecu-sy-dcm.md) / [`ECU-NW-DIAG`](./ecu-nw-diag.md); `ECU-D8-SOVD` is the separate SOVD endpoint role |
| `0x27` SecurityAccess vs `0x29` Authentication | `0x27` is OEM-defined seed/key SecurityAccess and dominates fielded ECUs; `0x29` Authentication (APCE certificate exchange / ACR challenge-response, introduced in ISO 14229-1:2020 and retained in ISO 14229-1:2026) supports mutual authentication and session keys for `0x84` SecuredDataTransmission. `ECU-AD-ODD` mandates `0x29` on DoIP/OTA ODD-catalogue write and `0x31` signed-catalogue verify, with per-variant `0x27` HMAC-SHA256 per-device fallback *(illustrative)* for legacy workshop tooling; unauthenticated `0x2E`/`0x31` returns NRC `0x34` |
| DIDs / RIDs | DID `0xF1E0` ODD status and violated element vector, `0xF1E1` SOTIF trigger history, `0xF1E2` MRM status and reason code via `0x22`; routine `0x31` signed ODD catalogue verify and trigger-catalogue integrity; `0x19` `0x02` DTC read, `0x14` clear only in authenticated extended session |
| DTC set *(illustrative)* | `U1A40` catalogue integrity, `U1A41` ODD boundary exit, `U1A42` map/localisation staleness, `U1A43` sustained SOTIF trigger, `U1A44` sensor health/freshness invalid, `U1A45` sufficiency margin low, `U1A46` AEBS/ADS interlock mismatch, `U1A47` transition timer fault, `U1A48` MRMRequest rejected, `U1A49` restart-lock integrity, `U1A1E` MRM triggered; all mapped to [`ECU-SY-DEM`](./ecu-sy-dem.md) with EDR reason codes |
| Event evidence | MRM reason, `ODDStatus`, `SOTIFTriggerMask`, transition-demand start and standstill confirmation feed [`ECU-SY-EDR`](./ecu-sy-edr.md) and the UN R157 Rev.1 clause 8 [`ECU-AD-DSSAD`](./ecu-ad-dssad.md) companion data elements under access control |
| Security and update | HSM-verified signed ODD catalogue and SOTIF parameters at boot; UN R155 [2025/5] CSMS prerequisite and UN R156 01 series (in force 2026-06-04) A/B signed update with RXSWIN and rollback; MACsec on TSN backbone; E2E Profile 5 to island with explicit timeout/liveliness owner (E2E detects only) |

---

## Reality Cross-Check

- **Discovery provenance and non-claims:** `ECU-AD-ODD` is `DERIVED`, [missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7 / §3 / §6 item 7, **not a separate production metal ECU** and not a duplicate of [`ECU-AD-ADS`](./ecu-ad-ads.md). It is the system-level supervisor vECU partitioning ODD boundary, SOTIF trigger-condition monitoring, AEBS/ADS arbitration, driver-availability escalation and MRM initiation across `HPC-ADAS` and `SAFETY-ISLAND`. No public production evidence in the cited corpus demonstrates an ISO 21448:2022 + ISO 34503:2023 + UN R157 Rev.1 full evidence chain as a single shipped product.
- **Production L2+ vs ALKS L3:** production L2+ domain controllers are ASIL-D **fail-silent without redundancy**; UN R157 Rev.1 is an ALKS-specific ODD (original 2021 scope motorway below 60 km/h; 01-series extension details and market-specific speed/road limits remain an open calibration item). All SIL-3 / ASIL-D and fail-operational partitioning claims here are architectural intent pending OEM HARA, SOTIF validation and type approval.
- **Sourced numeric anchors:** MRM deceleration aim **<=4.0 m/s^2**, hazard warning lights at MRM start, standstill in a target stop area, deactivation at standstill and reactivation only after a new engine start/run cycle are from UN R157 Rev.1; MRM earliest **10 s** after transition-demand start is from the 00-series text and must be reconciled with the applicable 01-series clause per market; UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.3 require AEBS deactivated while ADS is active and automatic reactivation on ADS deactivation *(adopted June 2026, entry into force pending)*.
- **SOTIF vs functional safety:** ISO 21448:2022 addresses absence of unreasonable risk from functional insufficiencies with no E/E fault and explicitly excludes faults covered by ISO 26262, cybersecurity threats and hazards directly caused by sensor technology; ISO 34503:2023 supplies the ODD taxonomy and ISO 34505:2025 the scenario evaluation basis. ASIL or SIL assignment does not substitute for scenario-based SOTIF validation.
- **Open calibration ledger (audit §6 item 7 and §6 item 12):** ODD boundary attributes, ISO 21448:2022 trigger-condition catalogue and debounce, ISO 34503:2023 taxonomy instance, AEBS/ADS arbitration interlock timing, driver-availability evidence (DMS is one input only, G12), MRM FTTI, SOTIF localisation-insufficiency thresholds and gPTP time-integrity skew budget require OEM evidence before any type-approval claim. All cycle times, debounce counts, FTTI, ASIL/SIL/CAL ratings, power/thermal budgets and DTC hex codes above not quoted from a primary source are *(illustrative)* or *(assumption)*.
- **Architectural dependencies:** AUTOSAR AP is an SEooC; ASIL-D/SIL-3 partition claims depend on OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Table 1 decomposition tuples and dependent-failure analysis for shared GPU/NPU/DDR, timebase and KL30 feeds. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so every event-triggered ODD/SOTIF topic has an explicit timeout/liveliness owner (G9).
- **Web retrieval note:** `>=2` `websearch` queries were issued on 2026-12-26 for ISO 21448 / ISO 34503 / UN R157 Rev.1 and returned HTTP 429 rate limiting; the mandated fallback was applied via `ctx_index` URL retrieval (AUTOSAR R26-11 release event and AUTOSAR AP SWS Diagnostics R25-11 successfully indexed) plus primary URL evidence already retrieved and recorded on 2026-12-26 in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §1.3, §2, §3, §4 and [missing ECU discovery](../audits/missing-ecu-discovery.md) §2–§3, §6.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- ISO 21448:2022 (SOTIF, Edition 1): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO/WD 21448 (Edition 2 development): https://www.iso.org/standard/93071.html — accessed 2026-12-26.
- ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (01 series, transition demand, MRM aim <=4.0 m/s^2, hazard lights, standstill, restart lock, clause 8 DSSAD): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R157 original 00-series text (earliest 10 s MRM start): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26; UNECE ALKS 2021 press release (motorway below 60 km/h original scope): https://unece.org/media/press/362551 — accessed 2026-12-26.
- UNECE UN R152 Supplement 6 to 02 series draft AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3 (ECE/TRANS/WP.29/2026/84): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R155 [2025/5] CSMS: https://unece.org/sites/default/files/2021-03/R155e.pdf — accessed 2026-12-26; UN R156 01 series SUMS: https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
- ISO 26262-3:2018 (HARA / Safety Goals): https://www.iso.org/publication/PUB200262.html — accessed 2026-12-26; ISO 26262-9:2018 clause 5.4.9 / Table 1 (ASIL decomposition, coexistence and dependent failures): https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO/SAE 21434:2021 (TARA): https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- ISO 14229-1:2026 UDS Edition 4 (`0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/87962.html — accessed 2026-12-26; ISO 13400-2:2025 DoIP: https://www.iso.org/standard/87961.html — accessed 2026-12-26; ISO 23150-1/-2/-20:2026 logical sensor and health interfaces: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Sensor Interfaces and FO R24-11 E2E / TSN Features: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26; AUTOSAR AP SWS Diagnostics R25-11 (SOVD server, UDS `0x29` context): https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26; AUTOSAR R26-11 release event (published 2026-12-01): https://www.autosar.org/news-events/release-event — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [Missing ECU discovery](../audits/missing-ecu-discovery.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md), [ECU-AD-ADS](./ecu-ad-ads.md), [ECU-AD-DMS](./ecu-ad-dms.md), [ECU-AD-MAP](./ecu-ad-map.md), [ECU-AD-CA](./ecu-ad-ca.md), [ECU-AD-CTRL](./ecu-ad-ctrl.md).
