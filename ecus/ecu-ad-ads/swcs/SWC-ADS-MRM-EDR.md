# SWC-ADS-MRM-EDR

**Parent ECU:** `ECU-AD-ADS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ads.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md).

### 6.3 `SWC-ADS-MRM-EDR` — MRM Coordination & EDR Hook

**Responsibility:** Coordinate UN R157 Rev.1-compliant MRM with `ECU-AD-CTRL` on `SAFETY-ISLAND`: transition-demand countdown, severe-failure immediate escalation, target stop-area selection, hazard-lamp request via `ECU-BD-LCM`, standstill and restart-lock supervision, EDR snapshot triggering, and diagnostics. ASIL-D *(illustrative)*.

#### 6.3.1 Block Architecture

Traces `REQ-ADS-PRF-002`, `REQ-ADS-SAF-004`, `REQ-ADS-DIA-002`.

```mermaid
flowchart LR
  TD["TransitionDemand and ODDStatus"] --> TIMER["TransitionDemandTimer"]
  DIV["Divergence and island fault flags"] --> TIMER
  TIMER --> SEL["TargetStopAreaSelector"]
  MAP["ECU-AD-MAP stop area candidates"] --> SEL
  SEL --> CMD["MRMCommandBuilder"]
  CMD -->|"MRM request aim <=4.0 m/s2"| ISL["ECU-AD-CTRL SAFETY-ISLAND"]
  ISL -->|"Standstill and hazard lamps status"| LOCK["RestartLockSupervisor"]
  LCM["ECU-BD-LCM hazard lights"] --> LOCK
  LOCK --> EDR["ECU-SY-EDR snapshot"]
  LOCK --> DEM["ECU-SY-DEM DTC storage"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-ADS-SAF-004`, `UC-AD-ADS-003`, `SWE3-ADS-001`.

```mermaid
flowchart TD
  IN["Transition demand or severe failure received"] --> SEV{"Severe failure or dual channel mismatch"}
  SEV -- "Yes" --> NOW["Start MRM immediately without waiting timer"]
  SEV -- "No" --> TMR{"Transition timer elapsed earliest 10 s UN R157 assumption"}
  TMR -- "No" --> WAIT["Continue transition demand and monitor driver"]
  TMR -- "Yes" --> NOW
  NOW --> AREA{"Safe target stop area available"}
  AREA -- "Yes" --> GUIDE["Build MRM command toward stop area"]
  AREA -- "No" --> STOPIN["Build in lane standstill MRM command"]
  GUIDE --> DEC["Enforce aim <=4.0 m/s2 and hazard lights at MRM start"]
  STOPIN --> DEC
  DEC --> STAND{"Standstill reached"}
  STAND -- "No" --> DEC
  STAND -- "Yes" --> LOCK["Deactivate ADS inhibit move away set restart lock"]
  LOCK --> EDR["Trigger ECU-SY-EDR snapshot and DTC"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-ADS-PRF-002`, `REQ-ADS-DIA-001`, `ATP-ADS-004`.

```mermaid
sequenceDiagram
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant DIV as "SWC-ADS-DIVERSITY-MON"
  participant MRM as "SWC-ADS-MRM-EDR"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant LCM as "ECU-BD-LCM"
  participant EDR as "ECU-SY-EDR"
  ODD->>MRM: "TransitionDemand planned ODD exit"
  MRM->>MRM: "Start earliest 10 s timer UN R157 assumption"
  DIV-->>MRM: "Severe failure divergence flag"
  MRM->>ISL: "Immediate MRM command decel aim <=4.0 m/s2"
  ISL->>LCM: "Activate hazard warning lights at MRM start"
  ISL->>ISL: "Independent envelope and E2E Profile 5 CAN FD"
  ISL-->>MRM: "Standstill in target stop area"
  MRM->>MRM: "Deactivate at standstill and set restart lock"
  MRM->>EDR: "Snapshot trigger and U1A1E DTC"
  Note over ISL,EDR: "Reactivation only after new engine start run cycle"
```

#### 6.3.4 MRM Supervisor State Machine

Traces `REQ-ADS-SAF-004`, `UC-AD-ADS-003`.

```mermaid
stateDiagram-v2
  state "IDLE no transition demand" as IDLE
  state "TRANSITION_WAIT demand timer running" as TRANSITION_WAIT
  state "MRM_ACTIVE deceleration hazard lights" as MRM_ACTIVE
  state "SAFE_STOP standstill EDR snapshot" as SAFE_STOP
  state "RESTART_LOCK new run cycle required" as RESTART_LOCK
  state "ISLAND_FALLBACK independent safe stop" as ISLAND_FALLBACK
  [*] --> IDLE
  IDLE --> TRANSITION_WAIT : "ODD exit or DMS unavailable"
  IDLE --> MRM_ACTIVE : "severe failure or dual channel mismatch"
  TRANSITION_WAIT --> IDLE : "driver resumed manual control"
  TRANSITION_WAIT --> MRM_ACTIVE : "timer elapsed earliest 10 s assumption"
  TRANSITION_WAIT --> MRM_ACTIVE : "severe failure escalated"
  MRM_ACTIVE --> ISLAND_FALLBACK : "HPC or ODD supervisor failure"
  ISLAND_FALLBACK --> SAFE_STOP : "island standstill reached"
  MRM_ACTIVE --> SAFE_STOP : "standstill in target stop area hazard lights active"
  SAFE_STOP --> RESTART_LOCK : "ADS deactivated move away inhibited"
  RESTART_LOCK --> IDLE : "new engine start run cycle and self test pass"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `TransitionDemand`, divergence/severe-failure flags, `ECU-AD-MAP` stop-area candidates, island standstill/hazard-lamp acknowledgements, ignition/run-cycle status |
| Outputs | `MRMCommand` to `ECU-AD-CTRL`, hazard-lamp request, restart-lock state, EDR trigger, Dem events |
| Units / byte order | Deceleration m/s^2, distance m, timers ms; E2E Profile 5 CAN FD to island with explicit byte order and units |
| Scheduling | 10 ms *(assumption)* MRM supervision cycle, WCET *(assumption: <=4 ms)*; independently mirrored on island lockstep MCU |
| Calibration | Transition-demand timer per market UN R157 clause, <=4.0 m/s^2 aim *(sourced)*, stop-area selection policy, restart-lock polarity |
| Failure modes | Timer overrun, target stop-area unavailable, island mismatch, hazard-lamp fault, EDR trigger failure, restart-lock bypass |
| DTC / UDS *(illustrative)* | `U1A1E` ADS MRM triggered, `U1A34` transition timer fault, `U1A35` MRM command rejected, `U1A36` restart lock integrity; read `0x19` `0x02`, DID `0xF1D2` MRM status via `0x22`, clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented MRM Command Guard

```c
/* SWE4-ADS-001: ASIL-D guard for forward-looking UN R157 Rev.1 MRM command.
   MISRA C:2025 / CERT C: explicit init, bounded checks, no dynamic allocation. */
#include <stdint.h>
#include <stdbool.h>

#define ADS_MRM_DECEL_AIM_MAX_100 400U /* 4.00 m/s^2 x 100, sourced UN R157 Rev.1 */
#define ADS_TRANSITION_MIN_MS    10000U /* earliest 10 s, UN R157 00-series text */

typedef struct {
    uint32_t demand_elapsed_ms;
    uint16_t decel_cmd_100;
    uint8_t  severe_failure;
    uint8_t  island_verdict_ok;
    uint8_t  crc_ok;
    uint8_t  counter_ok;
} AdsMrmGuard;

bool Ads_AllowMrmCommand(const AdsMrmGuard *g)
{
    bool allow = false;
    bool timer_ok = false;

    if (g == NULL) {
        return false;
    }
    /* Severe failure bypasses transition timer; otherwise earliest 10 s applies. */
    timer_ok = (g->severe_failure == 1U) ||
               (g->demand_elapsed_ms >= ADS_TRANSITION_MIN_MS);

    if (timer_ok &&
        (g->decel_cmd_100 <= ADS_MRM_DECEL_AIM_MAX_100) &&
        (g->island_verdict_ok == 1U) &&
        (g->crc_ok == 1U) && (g->counter_ok == 1U)) {
        allow = true;
    }
    return allow;
}
```

---

## Reality Cross-Check

- `ECU-AD-ADS` is `DERIVED` in the 153-ID canonical catalogue, hosted on `HPC-ADAS` with dual ADAS SoC + safety island and SIL-3 / ASIL-D *(illustrative)*. It is **not a separate production metal ECU** and no series vehicle has demonstrated the full dual-compute L3/L4 fail-operational claim in the cited public evidence.
- **Production L2+ vs forward-looking L3/L4:** public partitioning literature and web evidence report production L2+ domain controllers as ASIL-D **fail-silent without redundancy**. UN R157 Rev.1 type approval is an ALKS-specific ODD (originally motorway below 60 km/h, extended by the 01 series to 130 km/h with driver-availability recognition and R155/R156 prerequisites), not general L3/L4. All fail-operational claims here are architectural intent pending OEM homologation.
- UN R157 Rev.1 sources the MRM deceleration aim <=4.0 m/s^2, hazard warning lights at MRM start, standstill in a target stop area, deactivation at standstill and reactivation only after a new engine start/run cycle; the earliest 10 s transition-demand-to-MRM timing comes from the 00-series text and must be reconciled with the applicable 01-series clause per market. UN R152 Supplement 6 to the 02 series (adopted June 2026, entry into force pending) adds AEBS deactivation while ADS is active and automatic reactivation on ADS deactivation.
- ISO 21448:2022 (SOTIF) governs functional insufficiencies with no E/E fault and complements — not replaces — ISO 26262:2018. ISO 34503:2023 provides the ODD taxonomy and ISO 34505:2025 the scenario evaluation basis; DMS is one input to system-level fallback readiness, not a sole ASIL-D proof (G12).
- AUTOSAR AP is at best an SEooC; ASIL-D/SIL-3 partition claims therefore depend on OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 decomposition tuples, FFI evidence for shared GPU/NPU/DDR and dependent-failure analysis. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so every event-based topic needs an explicit timeout/liveliness owner (G9).
- Every ASIL, SIL, FTTI, cycle, timeout, power, temperature, divergence threshold and DTC figure above not traced to a cited clause is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- UNECE UN Regulation No. 157 Rev.1 (01 series, MRM <=4.0 m/s^2 aim, hazard lights, standstill, restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R157 original text (10 s transition-demand timing): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26; UN R157 landing page: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock paras 5.4.4.1–5.4.4.3: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO/WD 21448 ed. 2: https://www.iso.org/standard/93071.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-3:2018 and ISO 26262-9:2018: https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
- ISO 23150-1/-2/-20:2026: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Platform Design (SEooC), Sensor Interfaces and Communication Management: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; FO E2E Protocol and TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- Public production partitioning and fail-silent/fail-operational boundary: https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019 · https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26; SOTIF vs functional-safety boundary: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of UN R157 Rev.1 130 km/h ALKS scope, MRM <=4.0 m/s^2, hazard lamps, restart lock, DSSAD and UN R155/R156 chapter 9 linkage: https://www.edgepedia.org/unece-regulation-no-157 · https://sdvinsight.com/glossary/un-r157 — accessed 2026-12-26; ISO 21448:2022 SOTIF vs ISO 26262 boundary and ISO 34503:2023 ODD taxonomy (scenery, environmental, dynamic elements): https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.drivingresearch.com/standards/iso-34503-2023 · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).
