# SWC-SF-HEALTH-WORLD

**Parent ECU:** `ECU-AD-SF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-sf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md).

### 6.3 `SWC-SF-HEALTH-WORLD` — World Model & Health Publication

**Responsibility:** Assemble `WorldModel` with per-source ISO 23150-20-derived health/calibration/external-disturbance signals, enforce DDS QoS deadline/liveliness and explicit timeout/liveliness reaction ownership, manage quarantine-to-recovery debounce, publish `SensorHealth` SOME/IP service, and report Dem/UDS diagnostics. ASIL-D *(illustrative)*.

#### 6.3.1 Block Architecture

Traces `REQ-SF-IF-002`, `REQ-SF-DIA-001`, `REQ-SF-SAF-004`.

```mermaid
flowchart LR
  TRK["FusedTracks and OccupancyGrid"] --> ASM["WorldModelAssembler"]
  MASK["SourceHealth and DegradationMask"] --> ASM
  CAT["Signed ISO 23150-20 health semantics"] --> MASK
  ASM --> QOS["DDS QoS deadline and liveliness guard"]
  TMO["Named timeout reaction owner table"] --> QOS
  QOS --> WM["WorldModel DDS topic"]
  QOS --> SVC["SensorHealth SOME-IP service"]
  QOS --> DEM["Dem event reporter"]
  HSM["HSM secure boot and model hash"] --> ASM
```

#### 6.3.2 Decision Flowchart

Traces `REQ-SF-SAF-004`, `REQ-SF-DIA-002`, `SWE3-SF-001`.

```mermaid
flowchart TD
  IN["World model publication due 20 ms assumption"] --> H{"Health mask and calibration valid"}
  H -- "No" --> SUP["Suppress safety relevant publication and set DTC"]
  H -- "Yes" --> DL{"DDS deadline and liveliness within budget"}
  DL -- "No" --> FRZ["Freeze world model and degrade ODD"]
  DL -- "Yes" --> ODD{"ODD validity and required modalities held"}
  ODD -- "No" --> DEG["Publish degraded world model and notify DC"]
  ODD -- "Yes" --> PUB["Publish WorldModel and SensorHealth"]
  SUP --> DEM["Report U1A1F assumption and health DTC"]
  FRZ --> DEM
  DEG --> DEM
```

#### 6.3.3 Sequence Diagram

Traces `REQ-SF-IF-002`, `REQ-SF-DIA-001`, `ITP-SF-008`.

```mermaid
sequenceDiagram
  participant TRK as "SWC-SF-TRACK-FUSE"
  participant WLD as "SWC-SF-HEALTH-WORLD"
  participant DC as "ECU-AD-DC"
  participant PLN as "ECU-AD-PLN"
  participant DEM as "ECU-SY-DEM"
  participant TST as "Diagnostic tester"
  TRK->>WLD: "FusedTracks and conflict mask"
  WLD->>DC: "WorldModel DDS and SensorHealth SOME-IP"
  WLD->>PLN: "WorldModel DDS with QoS deadline"
  TST->>WLD: "UDS 0x29 Authentication and 0x22 DID read"
  WLD-->>TST: "Health mask timestamp skew and U1A1F status"
  Note over WLD,DEM: "Event topic timeout with named reaction owner"
  WLD-->>PLN: "Liveliness lost beyond 50 ms assumption"
  WLD->>DEM: "Report U1A43 liveliness DTC and notify DC"
  DC->>DC: "Cancel automation or request MRM via island"
```

#### 6.3.4 Publication State Machine

Traces `REQ-SF-IF-002`, `REQ-SF-SAF-004`.

```mermaid
stateDiagram-v2
  state "INIT service discovery pending" as INIT
  state "PUBLISH nominal WorldModel" as PUBLISH
  state "DEGRADED reduced modalities published" as DEGRADED
  state "FROZEN deadline or liveliness lost" as FROZEN
  state "FAIL_SILENT supervision cancelled" as FAIL_SILENT
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> INIT
  INIT --> PUBLISH : "QoS contracts and health mask valid"
  PUBLISH --> DEGRADED : "source quarantined or ODD degraded"
  DEGRADED --> PUBLISH : "recovery debounce pass"
  DEGRADED --> FROZEN : "deadline miss or holdover expired"
  PUBLISH --> FROZEN : "liveliness lost"
  FROZEN --> FAIL_SILENT : "island mismatch or recovery timeout"
  FAIL_SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> INIT : "signed A B slot or calibration committed"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `FusedTracks`, `OccupancyGrid`, source health mask, ISO 23150-20 health semantics, signed calibration dataset, QoS/timeout owner table |
| Outputs | `WorldModel` DDS topic, `SensorHealth` SOME/IP service, `DEGRADED_PERCEPTION` bit, Dem events |
| Units / byte order | SI units, big-endian SOME/IP, little-endian DDS payload, explicit gPTP epoch and sequence counter |
| Scheduling | 20 ms *(assumption)* publication, WCET *(assumption: <=3 ms)*; DDS deadline/liveliness *(assumption: 50 ms)* with explicit named reaction owner per topic |
| Calibration | Per-source health mapping to `SensorHealthInformationInterface` / `SensorDefectReason` / `SensorExternalDisturbed`, QoS profiles, recovery debounce |
| Failure modes | Stale health mask, QoS deadline miss, event-topic delay without timeout owner, calibration checksum fail, service-discovery failure |
| DTC / UDS *(illustrative)* | `U1A1F` fusion degraded, `U1A43` liveliness lost, `U1A44` health mask stale, `U1A45` calibration checksum; read `0x19` `0x02`, DID `0xF1A0` via `0x22`, routine `0x31` calibration verify; clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented World-Model Publication Guard

```c
/* SWE4-SF-001: ASIL-D E2E and freshness guard before WorldModel publication.
   MISRA C:2025 / CERT C: explicit init, bounded arithmetic, no dynamic memory. */
#include <stdint.h>
#include <stdbool.h>

#define SF_MAX_AGE_US    50000U /* (assumption) 50 ms DDS deadline */

typedef struct {
    uint32_t capture_us;
    uint32_t now_us;
    uint16_t crc_ok;
    uint16_t counter_ok;
    uint16_t health_valid;
    uint16_t qos_alive;
    uint16_t required_modalities_ok;
} SfPubGuard;

bool Sf_AllowWorldModelPublish(const SfPubGuard *g)
{
    bool allow = false;
    uint32_t age_us = 0U;

    if (g == NULL) {
        return false;
    }
    if (g->now_us >= g->capture_us) {
        age_us = g->now_us - g->capture_us;
    } else {
        return false; /* future timestamp invalid */
    }
    if ((age_us <= SF_MAX_AGE_US) &&
        (g->crc_ok == 1U) && (g->counter_ok == 1U) &&
        (g->health_valid == 1U) && (g->qos_alive == 1U) &&
        (g->required_modalities_ok == 1U)) {
        allow = true;
    }
    /* On false: caller freezes publication and notifies ECU-AD-DC. */
    return allow;
}
```

---

## Reality Cross-Check

- `ECU-AD-SF` is `DERIVED` in the 153-ID catalogue with `HPC-ADAS` host, ADAS SoC partition, DDS + gPTP, ASIL-D, placement `HPC`. It is a **virtual ECU partition**, not a separate metal ECU; production topologies consolidate fusion in a central fusion compute while sensor-rim or satellite pre-fusion ECUs own modality perception.
- ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 defines the **logical/semantic** sensor-to-fusion interface, explicitly excluding electrical/mechanical and raw-data interfaces; AUTOSAR AP R24-11 binds it via `ara::adi::sensoritf` with `SensorHealthInformationInterface`, `SensorPerformanceService`, `SensorTimeSync` and `SensorExternalDisturbed`. Private `DEGRADED_PERCEPTION` flags in older 01c prose are replaced at the public boundary by these standard signals.
- **Safety-island distinction:** `ECU-AD-SF` is not the independent safety island. AUTOSAR AP is at best an SEooC, so ASIL-D on this partition requires OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 decomposition, FFI evidence for shared GPU/NPU/DDR and dependent-failure analysis — not middleware alone.
- AUTOSAR E2E protects **periodic or semi-periodic** data and provides **detection only**; Profile 2 cannot detect message delay without an external timeout, so every event-based SOME/IP or DDS topic in `ECU-AD-SF` has a named timeout/liveliness reaction owner (G9).
- The +/-500 ns gPTP figure is an **AVB link target**, not an automotive capture-skew guarantee; camera rolling-shutter, exposure start, radar chirp-to-object latency and LiDAR scan timestamps dominate association error and must be measured before the calibrated skew budget is frozen (G10).
- **Production L2+ vs forward-looking L3/L4:** L2+ production fusion is ASIL-D fail-silent without redundancy; dual-diverse fail-operational L3/L4 with UN R157 Rev.1 MRM is forward-looking and requires OEM homologation. ISO 21448:2022 SOTIF complements ISO 26262:2018 for glare, occlusion and sensor-limit hazards.
- Every ASIL, FTTI, cycle, timeout, track count, power, temperature and DTC figure above not traced to a cited clause is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- ISO 23150-1/-2/-20:2026 (logical sensor-to-fusion interface and supportive health/calibration signals): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; technology-specific parts -11/-12/-13/-14: https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87964.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html — accessed 2026-12-26; withdrawn ISO 23150:2023 status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, capability vectors, `SWS_ADI_00005`/`00010`/`00012`), Platform Design (SEooC), Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; FO E2E Protocol / Requirements and TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- ISO 26262-3:2018, ISO 26262-9:2018 (decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34503:2023 and ISO 34505:2025: https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (ALKS / MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- Public E/E topology partitioning and fail-silent/fail-operational boundary: https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019 · https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26; SOTIF vs functional safety: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of ISO 21448:2022 SOTIF functional-insufficiency/trigger-condition framework and ISO 34503:2023 hierarchical ODD taxonomy: https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.drivingresearch.com/standards/iso-34503-2023 · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26; UN R157 Rev.1 MRM and DSSAD context: https://www.edgepedia.org/unece-regulation-no-157 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).
