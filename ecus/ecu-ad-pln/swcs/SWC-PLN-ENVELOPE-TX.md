# SWC-PLN-ENVELOPE-TX

**Parent ECU:** `ECU-AD-PLN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pln.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md).

### 6.3 `SWC-PLN-ENVELOPE-TX` — Envelope Guard & Request TX

**Responsibility:** Enforce actuator acceleration/jerk/curvature/speed envelopes and driver-override precedence on the selected trajectory, encode bounded motion requests for `ECU-AD-CTRL` on the `SAFETY-ISLAND` with E2E Profile 5 CRC/counter supervision, and suppress requests on envelope or deadline failure. ASIL-D *(illustrative)*.

#### 6.3.1 Block Architecture

Traces `REQ-PLN-FUN-003`, `REQ-PLN-IF-002`, `REQ-PLN-SAF-001`.

```mermaid
flowchart LR
  TRAJ["Trajectory with feasibility flag"] --> ENV["ActuatorEnvelopeChecker"]
  LIM["Signed envelope calibration"] --> ENV
  DRV["Driver override and EPS ESC feedback"] --> OVR["DriverOverrideGate"]
  OVR --> ENV
  ENV --> E2E["E2E Profile 5 CRC and counter encoder"]
  E2E --> TX["Bounded motion request to island"]
  TX --> ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ENV -->|"Violation or deadline miss"| SUP["RequestSuppression"]
  SUP --> DEM["Dem event reporter"]
  SUP --> DC["ECU-AD-DC HMI and mode"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-PLN-SAF-001`, `REQ-PLN-SAF-004`, `SWE3-PLN-001`.

```mermaid
flowchart TD
  IN["Selected trajectory and driver override status"] --> OVR{"Driver override active or implausible"}
  OVR -- "Yes" --> SUP["Suppress request and yield to driver"]
  OVR -- "No" --> ENV{"Accel jerk curvature and speed within envelope"}
  ENV -- "No" --> SUP
  ENV -- "Yes" --> FRESH{"Trajectory and world model fresh"}
  FRESH -- "No" --> SUP
  FRESH -- "Yes" --> E2E{"E2E CRC counter and island link healthy"}
  E2E -- "No" --> SUP
  E2E -- "Yes" --> TX["Encode and send bounded motion request"]
  SUP --> DEM["Report U1A20 assumption suppression DTC"]
  SUP --> DC["Notify mode arbitration"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-PLN-IF-002`, `REQ-PLN-DIA-002`, `UTP-PLN-003`.

```mermaid
sequenceDiagram
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant ENV as "SWC-PLN-ENVELOPE-TX"
  participant DRV as "Driver input and EPS feedback"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DEM as "ECU-SY-DEM"
  TJ->>ENV: "Trajectory with feasibility flag"
  DRV->>ENV: "Driver override and actuator feedback"
  ENV->>ENV: "Envelope check override precedence E2E encode"
  ENV->>ISL: "Bounded motion request E2E Profile 5"
  ISL-->>ENV: "Independent envelope agreement"
  Note over TJ,DEM: "Fault injection: driver override plus envelope overshoot"
  DRV-->>ENV: "Override torque above planner demand"
  ENV->>DEM: "Report U1A20 assumption request suppressed DTC"
  ENV-->>ISL: "Cancel request and yield to driver"
```

#### 6.3.4 Request Transmission State Machine

Traces `REQ-PLN-FUN-003`, `REQ-PLN-SAF-004`.

```mermaid
stateDiagram-v2
  state "IDLE no active request" as IDLE
  state "ENVELOPE_OK request encoded and sent" as ENVELOPE_OK
  state "OVERRIDE_YIELD driver override wins" as OVERRIDE_YIELD
  state "SUPPRESSED envelope or E2E fault" as SUPPRESSED
  state "ISLAND_REJECT independent evaluator rejected" as ISLAND_REJECT
  state "MRM_HANDOVER safe stop path active" as MRM_HANDOVER
  [*] --> IDLE
  IDLE --> ENVELOPE_OK : "trajectory passes envelope and override gate"
  ENVELOPE_OK --> OVERRIDE_YIELD : "driver override detected"
  OVERRIDE_YIELD --> IDLE : "override cleared and ODD valid"
  ENVELOPE_OK --> SUPPRESSED : "envelope E2E or deadline fault"
  ENVELOPE_OK --> ISLAND_REJECT : "island independent check disagrees"
  SUPPRESSED --> MRM_HANDOVER : "L3 ODD requires MRM"
  ISLAND_REJECT --> MRM_HANDOVER : "severe failure or L3 active"
  ISLAND_REJECT --> IDLE : "L2 fail silent cancellation"
  MRM_HANDOVER --> IDLE : "standstill and new run cycle"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `Trajectory`, signed envelope limits, driver override signal, EPS/ESC feedback, island acknowledgement, E2E status |
| Outputs | Bounded motion request via `ECU-AD-CTRL`, suppression/status to `ECU-AD-DC`, Dem events |
| Units / byte order | Decel m/s^2, steer torque Nm or angle deg, explicit unit tags; E2E Profile 5 CAN FD little-endian with CRC-16 + counter |
| Scheduling | 10 ms *(assumption)* TX cycle, 30 ms timeout and 3-cycle debounce *(assumption)*, WCET *(assumption: <=2 ms)* on ASIL-D core |
| Calibration | Max acceleration, jerk, curvature and speed per variant/road condition, driver-override thresholds, E2E counter/timeout parameters signed in A/B slots |
| Failure modes | Envelope overshoot, stuck override, stale trajectory, E2E CRC/counter mismatch, island rejection, bus timeout |
| DTC / UDS *(illustrative)* | `U1A20` planning suppressed, `U1A4F` envelope violation, `U1A50` override fault, `U1A51` E2E mismatch, `U1A52` island request rejected; read `0x19` `0x02`, DID `0xF1E1` envelope status via `0x22`, clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented Envelope Guard

```c
/* SWE4-PLN-001: ASIL-D guard before encoding a bounded motion request.
   MISRA C:2025 / CERT C: explicit init, bounded comparisons, no dynamic memory. */
#include <stdint.h>
#include <stdbool.h>

#define PLN_DECEL_MAX_100  400U /* (illustrative) 4.00 m/s^2 x 100, see UN R157 MRM aim */
#define PLN_ACCEL_MAX_100  250U /* (illustrative) 2.50 m/s^2 x 100 */
#define PLN_JERK_MAX_100   500U /* (illustrative) 5.00 m/s^3 x 100 */

typedef struct {
    uint16_t decel_cmd_100;
    uint16_t accel_cmd_100;
    uint16_t jerk_cmd_100;
    uint8_t  override_active;
    uint8_t  trajectory_fresh;
    uint8_t  e2e_ok;
    uint8_t  island_link_ok;
} PlnEnvelopeGuard;

bool Pln_AllowRequestTx(const PlnEnvelopeGuard *g)
{
    bool allow = false;

    if (g == NULL) {
        return false;
    }
    if ((g->override_active == 0U) &&
        (g->trajectory_fresh == 1U) &&
        (g->e2e_ok == 1U) && (g->island_link_ok == 1U) &&
        (g->decel_cmd_100 <= PLN_DECEL_MAX_100) &&
        (g->accel_cmd_100 <= PLN_ACCEL_MAX_100) &&
        (g->jerk_cmd_100 <= PLN_JERK_MAX_100)) {
        allow = true;
    }
    /* On false: suppress request; island retains independent MRM authority. */
    return allow;
}
```

---

## Reality Cross-Check

- `ECU-AD-PLN` is `DERIVED` in the 153-ID catalogue with `HPC-ADAS` host, ADAS SoC partition, DDS, ASIL-D, placement `HPC`. It is a **virtual ECU partition**, not a separate production metal ECU; production stacks separate ADI sensor interfaces, fusion environmental models, localisation/map services, behaviour/planning and an independent ASIL-D decision/supervision path.
- Production L2+ domain controllers are **ASIL-D fail-silent without redundancy**; `ECU-AD-PLN` in L2+ therefore cancels or suppresses requests on fault rather than continuing. Forward-looking L3/L4 fail-operational MRM follows UN R157 Rev.1 (<=4.0 m/s^2 deceleration aim, hazard lights at MRM start, target stop area, standstill, restart lock after a new engine start/run cycle) and requires OEM homologation, not planning software alone.
- AUTOSAR AP is at best an SEooC; ASIL-D on this partition depends on OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 decomposition with `ECU-AD-CA`/`ECU-AD-CTRL`, FFI evidence for shared CPU/NPU/DDR and dependent-failure analysis. AUTOSAR E2E covers periodic/semi-periodic data and provides detection only, so every event-based topic has a named timeout/liveliness reaction owner.
- ISO 21448:2022 (SOTIF) governs hazards with no E/E fault (occlusion, map staleness, unusual road-user behaviour, sensor limits) and complements ISO 26262:2018; ISO 34503:2023 provides the ODD taxonomy constraining manoeuvre selection and ISO 34505:2025 the scenario evaluation basis.
- ISO 23150-1/-2/-20:2026 defines the logical sensor-to-fusion interface consumed indirectly through `ECU-AD-SF`; planner request interfaces remain an OEM/implementation choice carried as E2E Profile 5 CAN FD via `SAFETY-ISLAND`.
- Every ASIL, FTTI, cycle, timeout, acceleration, jerk, curvature, power, temperature and DTC figure above not traced to a cited clause is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- UNECE UN Regulation No. 157 Rev.1 (ALKS / MRM <=4.0 m/s^2 aim, hazard lights, standstill, restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R157 original text (10 s transition-demand timing): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-3:2018 and ISO 26262-9:2018: https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
- ISO 23150-1/-2/-20:2026: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Platform Design (SEooC), Sensor Interfaces, Communication Management: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; FO E2E Protocol / Requirements and TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- AUTOSAR AP R24-11 division of labour (sensor processing -> fusion environmental model -> automated driving functions): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SensorInterfaces.pdf — accessed 2026-12-26; public E/E topology and fail-silent/fail-operational boundary: https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019 · https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26; SOTIF vs functional safety: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of UN R157 Rev.1 MRM <=4.0 m/s^2, hazard lamps, target stop area, restart lock and DSSAD: https://www.edgepedia.org/unece-regulation-no-157 · https://sdvinsight.com/glossary/un-r157 — accessed 2026-12-26; ISO 21448:2022 SOTIF and ISO 34503:2023 ODD taxonomy: https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).
