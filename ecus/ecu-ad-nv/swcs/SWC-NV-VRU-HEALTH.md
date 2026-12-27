# SWC-NV-VRU-HEALTH

**Parent ECU:** `ECU-AD-NV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-nv.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md).

### 6.3 `SWC-NV-VRU-HEALTH` — Thermal VRU Inference & Health Supervision

**Responsibility:** Run dual-threshold pedestrian/animal VRU inference on radiometric frames, map detections onto generic ISO 23150 object-level semantics with confidence and uncertainty, manage SOTIF trigger conditions and source quarantine/recovery, and publish `ThermalVruObjectList`, `NVHealth` and Dem events. ASIL-B *(illustrative)* supervision around QM/NPU inference, separated by FFI.

#### 6.3.1 Block Architecture

Traces `REQ-NV-FUN-002`, `REQ-NV-SAF-001`, `REQ-NV-SAF-004`.

```mermaid
flowchart LR
  RAD["RadiometricFrame and DisturbanceFlags"] --> INF["ThermalVruInfer QM NPU"]
  SIG["Signed VRU model weights"] --> INF
  INF --> DUAL["DualThresholdConfidenceFilter"]
  DIST["DisturbanceFlags"] --> DUAL
  DUAL --> MAP["Generic ISO 23150 Object Level Mapper"]
  GP["SensorHealthInformationInterface semantics"] --> HLTH["HealthAndQuarantineManager"]
  MAP --> OBJ["ThermalVruObjectList DDS"]
  HLTH --> OBJ
  HLTH --> SVC["NVHealth SOME-IP service"]
  HLTH --> DEM["ECU-SY-DEM"]
  HLTH -->|"Advisory gate"| HMI["HMI advisory allow"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-NV-SAF-002`, `REQ-NV-SAF-004`, `SWE3-NV-001`.

```mermaid
flowchart TD
  IN["Filtered VRU candidate list"] --> H{"Sensor health valid and no sustained disturbance"}
  H -- "No" --> SUP["Suppress advisories and set DEGRADED_PERCEPTION"]
  H -- "Yes" --> C{"Dual threshold confidence pass"}
  C -- "No" --> DROP["Discard candidate and log low confidence rate"]
  C -- "Yes" --> MOD{"Independent modality confirmation available"}
  MOD -- "No" --> ADV["Publish thermal advisory only never actuate"]
  MOD -- "Yes" --> FUSE["Publish object to ECU-AD-SF for plausibility"]
  SUP --> Q{"500 ms assumption healthy stream"}
  Q -- "Yes" --> IN
  Q -- "No" --> DIS["NV_FUNCTION_DISABLED and fail silent"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-NV-IF-002`, `REQ-NV-DIA-002`, `UTP-NV-003`.

```mermaid
sequenceDiagram
  participant ISP as "SWC-NV-THERMAL-ISP"
  participant VRU as "SWC-NV-VRU-HEALTH"
  participant SF as "ECU-AD-SF"
  participant DC as "ECU-AD-DC"
  participant DEM as "ECU-SY-DEM"
  ISP->>VRU: "RadiometricFrame and DisturbanceFlags"
  VRU->>VRU: "Dual threshold inference and confidence gating"
  VRU->>SF: "ThermalVruObjectList generic ISO 23150 objects"
  VRU->>DC: "NVHealth and DEGRADED_PERCEPTION bit"
  Note over ISP,DEM: "Diagnostic sequence: signed calibration and model hash verification"
  DEM->>VRU: "UDS 0x29 Authentication and 0x31 routine"
  VRU->>VRU: "Verify model and calibration hash"
  VRU-->>DEM: "Routine result and U1A1D status availability"
```

#### 6.3.4 Health and Advisory State Machine

Traces `REQ-NV-FUN-003`, `REQ-NV-SAF-001`, `UC-AD-NV-001`.

```mermaid
stateDiagram-v2
  state "MODEL_VERIFY signed weights and calibration" as MODEL_VERIFY
  state "INFER_ACTIVE bounded VRU inference" as INFER_ACTIVE
  state "SOTIF_DOWNGRADE trigger condition active" as SOTIF_DOWNGRADE
  state "QUARANTINED source excluded" as QUARANTINED
  state "ADVISORY_SUPPRESSED fail silent" as ADVISORY_SUPPRESSED
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> MODEL_VERIFY
  MODEL_VERIFY --> ADVISORY_SUPPRESSED : "hash mismatch or tampered model"
  MODEL_VERIFY --> INFER_ACTIVE : "model and health nominal"
  INFER_ACTIVE --> SOTIF_DOWNGRADE : "thermal crossover glare fog or icing"
  SOTIF_DOWNGRADE --> INFER_ACTIVE : "trigger cleared and debounce pass"
  SOTIF_DOWNGRADE --> QUARANTINED : "sustained disturbance or low confidence rate"
  INFER_ACTIVE --> QUARANTINED : "health DID invalid"
  QUARANTINED --> INFER_ACTIVE : "500 ms assumption healthy stream"
  QUARANTINED --> ADVISORY_SUPPRESSED : "recovery timeout or thermal cutoff"
  ADVISORY_SUPPRESSED --> SERVICE : "authenticated diagnostic session"
  SERVICE --> MODEL_VERIFY : "signed A B slot committed"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `RadiometricFrame`, `DisturbanceFlags`, signed model weights, ISO 23150-20 health flags, `ECU-AD-SF` modality confirmation status |
| Outputs | `ThermalVruObjectList` DDS topic, `NVHealth` SOME/IP service, `DEGRADED_PERCEPTION` bit, Dem events, HMI advisory allow |
| Units / byte order | Object position in m, velocity in m/s, confidence 0..100 %, SI units, little-endian DDS payload, explicit gPTP timestamp epoch |
| Scheduling | 100 ms *(assumption)* inference cycle, WCET *(assumption: <=35 ms)* on NPU with ASIL-B supervisor watchdog; deadline miss >200 ms *(assumption)* → quarantine |
| Calibration | Model and calibration hash in signed A/B slots; SOTIF trigger thresholds calibrated with ISO 34505:2025 scenario set and restored via UDS `0x2E`/`0x31` |
| Failure modes | Model hash mismatch, thermal-crossover false negative, sustained glare/fog disturbance, low-confidence latch, deadline miss, NPU thermal derate |
| DTC / UDS *(illustrative)* | `U1A1D` NV function disabled, `U1A26` thermal crossover sustained, `U1A27` low confidence rate, `U1A28` inference deadline miss; read `0x19` `0x02`, DID `0xF1C2` health via `0x22`, routine `0x31` model verify; clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented Publication Guard

```c
/* SWE4-NV-001: ASIL-B guard before publishing a thermal VRU object.
   MISRA C:2025 / CERT C: bounded loops, no dynamic allocation, explicit init. */
#include <stdint.h>
#include <stdbool.h>

#define NV_MAX_OBJECTS 32U
#define NV_CONF_MIN_PCT 60U   /* (illustrative) dual-threshold low bound */

typedef struct {
    uint32_t capture_us;
    uint16_t confidence_pct;
    uint8_t  disturbance_mask;
    uint8_t  crc_ok;
    uint8_t  counter_ok;
    uint8_t  health_valid;
} NvObjectGuard;

bool Nv_PublishGuard(const NvObjectGuard *obj, uint32_t now_us, uint32_t max_age_us)
{
    bool publish = false;
    uint32_t age_us = 0U;

    if (obj == NULL) {
        return false;
    }
    /* Explicit freshness check using capture time, never arrival time. */
    if (now_us >= obj->capture_us) {
        age_us = now_us - obj->capture_us;
    } else {
        return false; /* capture timestamp in future: reject */
    }
    if ((age_us <= max_age_us) &&
        (obj->crc_ok == 1U) && (obj->counter_ok == 1U) &&
        (obj->health_valid == 1U) &&
        (obj->disturbance_mask == 0U) &&
        (obj->confidence_pct >= NV_CONF_MIN_PCT)) {
        publish = true;
    }
    /* Never sets brake, steer or torque request; advisory only. */
    return publish;
}
```

---

## Reality Cross-Check

- The catalogue `ECU-AD-NV` entry is `WEB-B` provenance with `HPC-ADAS` host, thermal inference SoC, 1000BASE-T1 + DDS, ASIL-B, placement `HPC`. It is a **functional/virtual partition**, not evidence of a standalone metal ECU in every vehicle; low-cost variants omit LWIR entirely (`VAR-CEV-001` option).
- ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 has **no LWIR-specific part**; mapping thermal VRU outputs onto generic object-level interfaces plus ISO 23150-20 supportive health signals is an explicit *(assumption)* interface-control decision, not a standard-mandated binding. Raw 14-bit LWIR frames stay outside ISO 23150.
- ISO 21448:2022 (SOTIF) is essential here because the dominant night-vision hazards (thermal crossover, unusual VRU posture, lens condensation) are functional insufficiencies with **no E/E fault**; ISO 26262 ASIL-B alone does not close them. SOTIF validation must use scenario-based evaluation consistent with ISO 34505:2025 and an ODD/trigger-condition taxonomy aligned with ISO 34503:2023 when ADS consumes thermal input.
- Production L2+ night-vision practice is **fail-silent advisory** (ASIL-D braking remains with `ECU-AD-CA` / `ECU-CH-CA` and `ECU-CH-ESC` on the safety island). Any L3/L4 fail-operational claim depends on dual-compute diversity and OEM homologation under UN R157 Rev.1, not on adding an LWIR sensor.
- AUTOSAR AP is at best an SEooC; ASIL-B partition claims require documented assumptions of use, FFI evidence for shared NPU/DDR and ISO 26262-9:2018 coexistence/dependent-failure analysis. AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**, so event-based diagnostic topics need an explicit timeout/liveliness owner.
- Every ASIL, FTTI, cycle, latency, radiometric threshold, power, temperature and DTC figure above is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO/WD 21448 (ed. 2 under development): https://www.iso.org/standard/93071.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-3:2018 and ISO 26262-9:2018: https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
- ISO 23150-1/-2/-20:2026 (logical sensor-to-fusion interface and supportive health/calibration signals): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 catalogue status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, `SWS_ADI_00005`, capability vectors): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26; AP Platform Design (SEooC statement): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26; FO E2E Protocol: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (ALKS / MRM framework): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
- ISO 14229-1:2026 (`0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 DoIP, ISO 16750-1:2023, UN R10, UN R155, UN R156 01 series: https://www.iso.org/committee/5383636/x/catalogue/p/1/u/1/w/0/d/0 — accessed 2026-12-26; SOTIF vs functional-safety boundary: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of ISO 21448:2022 SOTIF trigger conditions / scenario quadrants and ISO 34503:2023 ODD taxonomy: https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.drivingresearch.com/standards/iso-34503-2023 · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26; UN R157 Rev.1 L3 ALKS/MRM scope: https://www.edgepedia.org/unece-regulation-no-157 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).
