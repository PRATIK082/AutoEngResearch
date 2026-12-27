# SWC-LCM-DIAG

**Parent ECU:** `ECU-BD-LCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

### 5.4 `SWC-LCM-DIAG` — Lamp Supervision, Telltales and UDSonLIN Gateway

**Responsibility.** Detect lamp open/short/overcurrent and thermal derate, verify LIN lamp node discovery/auto-addressing, request UN R121 telltales, and gateway DoIP/CAN FD UDS to LIN lamp nodes via `0x3C`/`0x3D` [Ref 4, Ref 5, Ref 6].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["LIN commander schedule and NAD map"]
  LIN --> LAMP["LIN lamp and RGB satellite nodes"]
  LIN --> DISC["Node count and position order discovery"]
  CUR["Channel current temperature and HLD bitmap"] --> CLASS["Open short thermal and E2E classifier"]
  CLASS --> DEM["Dem DTC and freeze-frame"]
  CLASS --> TL["UN R121 telltale arbiter"]
  DEM --> DCM
  TL --> IC["ECU-IF-ICU"]
```

Traces: `REQ-BODY-EXT-022`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-042`, `REQ-BODY-EXT-045`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms supervision entry"] --> SESS["Tester session active with 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient and standstill"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log event, no lamp override"]
  AUTH -->|"Yes"| NAD["Unique NAD and addressed node count OK"]
  NAD -->|"No"| FAULT["Reject discovery or override, latch NAD DTC, fail-safe lamp state"]
  NAD -->|"Yes"| SEG["Segment 0x3C and await 0x3D"]
  SEG --> RESP["Update Dem and return diagnostic response"]
  SESS -->|"No"| HW["Channel current thermal and E2E within limits"]
  HW -->|"No"| ISOLATE["Isolate failed channel, keep other lamps, request tell-tale"]
  HW -->|"Yes"| CHECK["Discovery count and schedule healthy within 500 ms"]
  CHECK -->|"No"| FAULT
  CHECK -->|"Yes"| RESP
```

Traces: `REQ-BODY-EXT-031`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-045`.

#### 5.4.3 Interaction sequence (lamp fault, telltale and UDSonLIN readback)

```mermaid
sequenceDiagram
  participant "High-side Driver and HLD" as HW
  participant "SWC-LCM-DIAG" as DIAG
  participant "ECU-IF-ICU" as ICU
  participant "Dem and Dcm" as DEM
  participant "LIN Lamp Node" as LAMP
  participant "Authorised Tester" as TST
  HW-->>DIAG: "Open load on low beam left and LampFaultBitmap"
  DIAG->>HW: "Isolate failed channel, keep right low beam ON"
  DIAG->>ICU: "Dipped-beam failure tell-tale within 200 ms assumption"
  DIAG->>DEM: "Dem_SetEventStatus with voltage current and temperature"
  TST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TST: "DTC and snapshot"
  TST->>DIAG: "UDS 0x27 then 0x2E or 0x31 under standstill"
  DIAG->>LAMP: "0x3C master request segment with NAD"
  LAMP-->>DIAG: "0x3D slave response"
```

Traces: `REQ-BODY-EXT-022`, `REQ-BODY-EXT-035`, `REQ-BODY-EXT-045`, `REQ-LCM-DI-001`.

#### 5.4.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Channel current/temperature, HLD `LampFaultBitmap`, LIN node status frames, `0x3D` responses, UDS requests, E2E/SecOC status. |
| **Outputs** | `LampFaultBitmap`, `TellTaleReq`, `0x3C` LIN frames and go-to-sleep, UDS responses, Dem events/snapshots. |
| **Scheduling** | 10 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms/200 ms LIN timeouts *(illustrative)*; 500 ms node-discovery budget *(illustrative)* [Ref 4]; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 6]. |
| **Calibration** | NAD/auto-address map, debounce counters, healing cycles *(illustrative 40)* [Ref 4], diagnostic override cap *(illustrative 30 s and 5 km/h)*, telltale matrix per UN R121 [Ref 1]. |
| **Failure modes / DTC / UDS** | Open load `B2212-01` *(illustrative)*; short to ground/battery `B2212-10` *(illustrative)*; thermal cut-back `B2212-11` *(illustrative)*; node missing/swapped `B2212-12` *(illustrative)*; NAD collision `B2212-13` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 6]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define LCM_ENABLE_OK        UINT16_C(0xA55Cu)
#define LCM_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  lux_valid;
    uint8_t  timing_ok;
} Lcm_SafetyEnableType;

static Lcm_SafetyEnableType g_lcm_enable = {
    LCM_ENABLE_OK, LCM_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t Lcm_IsSafeEnableValid(const Lcm_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == LCM_ENABLE_OK) &&
        (p->inverse == LCM_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->lux_valid == 1u) && (p->timing_ok == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check, invalid lux or timing violation:
   never assert the dual-inverted ADB/high-beam enable; fail to basic
   passing beam or compliant low beam and call Dem_SetEventStatus. */
```

Traces: `REQ-LCM-SF-002`, `REQ-LCM-SF-003`, `REQ-LCM-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Lamp open load / short | Off-state diagnostic window and high-side current sense | Isolate affected channel, keep remaining lamps | `B2212-01`, `B2212-10` | `0x19` snapshot, `0x31` self-test | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-033` |
| Driver thermal overload | Junction sensor and I2t model | Derate then isolate, request failure tell-tale | `B2212-11` | `0x22` temperature DID | `REQ-BODY-EXT-034` |
| RLS LIN timeout / implausible lux | Commander watchdog and range check | Fail-to-ON low beam in AUTO, manual override retained | `B2212-03` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-BODY-EXT-037` |
| ADB E2E timeout / lux >7,000 | E2EXf check and 7,000 lx gate | ADB OFF, basic passing beam, AFS failure tell-tale | `B2212-07`, `B2212-09` | `0x19`, `0x22` | `REQ-BD-FN-005` |
| Flash timing violation / ESS gate fault | ≤1 s / ≤1.5 s and 4 ± 1 Hz monitor | Steady or reduced pattern, signal fault | `B2212-04`, `B2212-06` | `0x19`, `0x31` blink check | `REQ-BODY-EXT-041` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe lamp state | `U0100`, `U0140` | `0x19`, `0x27` gate for writes | `REQ-LCM-SE-001` |
| LIN node missing/swapped or NAD collision | Discovery count/order and schedule watchdog | Fail-safe lamp state for affected zone, Dem stored | `B2212-12`, `B2212-13` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-BODY-EXT-031` |

---

## Reality Cross-Check

- **Headlamp ECU stays local, LCM consolidates policy (G-05).** High-current LED matrix drivers, thermal derating and levelling steppers remain inside each headlamp assembly; lamp on/off, flash timing and telltales consolidate into ZCU/BCM. `ECU-BD-LCM` split across `ZCU-FL` / `ZCU-RR` is consistent with regional power switching, but regulatory timing clauses must be explicitly bound [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2.
- **UN R48 normative timing and ADB envelope (G-05).** Consolidated UN R48 (Regulation (EU) 2026/2595, Supplement 3 to 09 series) fixes direction indicator 90 ± 30/min, ≤1 s to light emission, ≤1.5 s to first extinction, simultaneous stop lamps, ESS 4.0 ± 1.0 Hz in phase above 50 km/h, ADB OFF above 7,000 lx and >2,000 lm dipped-beam washer interlock (UN R45); SAE J3069 sets ≤2.5 s ADB sudden-appearance adaptation (~1.1 s in the 2016 SAE test cited by NHTSA) [Ref 1, Ref 2, Ref 3]. Separate the 20 ms / 100 ms E2E control-plane cycle *(illustrative)* from seconds-scale regulatory adaptation.
- **Safety ratings provisional (G-03).** Catalogue ASIL-B and canonical `REQ-BODY-EXT-013` (B) / `REQ-BODY-EXT-019` (A) / `REQ-BODY-EXT-016` (B) / `REQ-BODY-EXT-023` (A) draft assignments remain pending OEM HARA; UN R48 compliance is a performance obligation separate from ISO 26262 ASIL [Ref 8, Ref 9].
- **SOTIF for ADB glare and auto-light.** ISO 21448:2022 covers intended-functionality hazards such as ADB shading delay, asymmetric masks and automatic-light misclassification in tunnels, even when ISO 26262 mechanisms are intact [Ref 9].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 7]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 6]. LIN `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5, Ref 6].
- **Electrical scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits must not be inferred from 12 V qualification.
- **RLS timing-profile handoff (cross-ECU consistency).** [ECU-BD-RLS](./ecu-bd-rls.md) records an unresolved repository conflict between the BCM baseline (100 ms report / 1 s frame-age timeout) and spec 002 (20 ms report / 60 ms LIN timeout). This dossier therefore makes the RLS fault-to-fail-to-ON timeout profile-dependent (60 ms or 1 s) instead of hardcoding 1 s; the selected profile must be shared with `ECU-BD-WIPER` and verified in both-profile HIL against UN R48 Annex 13 dwell timers, which remain normative and independent of the LIN supervision timeout.
- **Open calibration ledger.** OEM HARA to settle ASIL A/B per lamp function; lamp-fault and telltale timing budgets; Annex 13 debounce and exit delay; ADB E2E cycle/timeout and SOTIF glare margin; µA sleep budget and E-19 exemption; LDF schedules, auto-address order and NAD map; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs and healing counters; UN R48/UN R121 market-coding matrix; UN R156 01 series RXSWIN scope; 24 V variant qualification; RLS LIN timing-profile selection.

---

## References

1. EUR-Lex / UNECE. [Regulation (EU) 2026/2595 — UN Regulation No. 48, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R48 Rev.13, paras 6.2.9.2, 6.22.9.3.1.3 and Annex 13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-26).
2. SAE / Federal Register. [SAE J3069 — Adaptive Driving Beam (≤2.5 s reaction time)](https://www.sae.org/standards/j3069_201606-adaptive-driving-beam) and [Federal Register 2022-02451 — FMVSS 108 ADB final rule](https://www.federalregister.gov/documents/2022/02/22/2022-02451/federal-motor-vehicle-safety-standards-lamps-reflective-devices-and-associated-equipment-adaptive) (accessed 2026-12-26).
3. UNECE / NHTSA. [UN R149, road illumination devices and ADB provisions](https://unece.org/sites/default/files/2024-02/R149am6e.pdf), [UN R45 Rev.2 — headlamp cleaners](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf) and [NHTSA ADB glare assessment](https://www.nhtsa.gov/sites/nhtsa.gov/files/812174_lightingadb.pdf) (accessed 2026-12-26).
4. UNECE / EUR-Lex. [UN R48 Rev.13, paras 5.12.1, 5.24, 6.5.9, 6.6.9, 6.23.7 and 6.22.8.2](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [Regulation (EU) 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [LIN standards overview](https://lin-cia.org/standards) and [ISO 17987-1:2025 — LIN general information and use case definition](https://www.iso.org/standard/85125.html) (accessed 2026-12-26).
6. ISO / AUTOSAR. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — system-level product development](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
9. ISO. [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
10. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [Matrix Headlight ECU left dossier](./ecu-bd-hld-l.md) · [OTA dossier](./ecu-sy-ota.md).
