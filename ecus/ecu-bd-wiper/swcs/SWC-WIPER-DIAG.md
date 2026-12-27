# SWC-WIPER-DIAG

**Parent ECU:** `ECU-BD-WIPER`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

### 5.4 `SWC-WIPER-DIAG` — UDSonLIN Gateway and Diagnostics

**Responsibility.** Supervise LIN RLS and wiper motor nodes, gateway DoIP/CAN FD UDS to LIN nodes via `0x3C`/`0x3D`, enforce `0x27` SecurityAccess / `0x29` Authentication on diagnostic motion, and store Dem evidence [Ref 7].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["LIN commander schedule and NAD table"]
  LIN --> RLS["ECU-BD-RLS LIN sensor"]
  LIN --> MOTOR["LIN wiper motor control node"]
  LIN --> SUP["Schedule starvation and NAD watchdog"]
  SUP --> DEM["Dem DTC and snapshot"]
  DCM --> DEM
  DEM --> LOG["Security event forwarding"]
```

Traces: `REQ-WIP-DI-001`..`003`, `REQ-WIP-SE-002`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms supervision entry"] --> SESS["Diagnostic session and 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log event, no motor motion"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| NAD["Target NAD unique in LDF"]
  NAD -->|"No"| FAULT["Reject request, latch NAD DTC, hold safe state"]
  NAD -->|"Yes"| SEG["Segment 0x3C and await 0x3D within P2"]
  SEG --> RESP["Positive response and Dem update"]
  SESS -->|"No"| WATCH["RLS and wiper LIN schedule healthy"]
  WATCH -->|"No"| FAULT
  WATCH -->|"Yes"| RESP
```

Traces: `REQ-WIP-DI-002`, `REQ-WIP-SE-002`, `REQ-BODY-WIP-010`.

#### 5.4.3 Interaction sequence (protected diagnostic park test)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "Dcm and Dem" as DCM
  participant "SWC-WIPER-DIAG" as DIAG
  participant "LIN Wiper Node" as MOT
  TST->>DCM: "UDS 0x27 SecurityAccess seed and key"
  DCM->>DIAG: "Security level unlocked and standstill OK"
  DIAG->>MOT: "0x3C InputOutputControl park test with NAD and 30 s cap"
  MOT-->>DIAG: "0x3D positive response with position"
  DIAG->>DCM: "Aggregated diagnostic result and Dem log"
  DCM-->>TST: "Positive response"
  DIAG->>MOT: "Return control to normal on session timeout"
```

Traces: `REQ-BODY-WIP-010`, `REQ-WIP-DI-001`, `REQ-WIP-DI-002`; `0x27` SecurityAccess distinct from `0x29` Authentication [Ref 7].

#### 5.4.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | UDS requests via DoIP/CAN FD, `0x3D` LIN responses, RLS/wiper status frames, SecOC/E2E status, Dem event inputs from `SWC-WIPER-*`. |
| **Outputs** | `0x3C` LIN diagnostic frames and go-to-sleep, UDS responses, Dem events/snapshots, security events. |
| **Scheduling** | 20 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms/500 ms/1 s LIN timeouts *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 7]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), starvation timeout, healing cycles *(illustrative 40)*, diagnostic motion cap *(illustrative 30 s and 5 km/h)* [Ref 5, Ref 7]. |
| **Failure modes / DTC / UDS** | RLS LIN timeout `B2214-01` *(illustrative)*; wiper node timeout `U0140` *(illustrative)*; NAD collision `B2214-11` *(illustrative)*; unauthenticated override `U0100` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 7]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define WIP_ENABLE_OK        UINT16_C(0xA55Cu)
#define WIP_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  hall_valid;
    uint8_t  park_plausible;
} Wip_SafetyEnableType;

static Wip_SafetyEnableType g_wip_enable = {
    WIP_ENABLE_OK, WIP_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t Wip_IsSafeEnableValid(const Wip_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == WIP_ENABLE_OK) &&
        (p->inverse == WIP_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->hall_valid == 1u) && (p->park_plausible == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or Hall/park plausibility fault:
   never assert the dual-inverted H-bridge enable, command park/safe-off,
   call Dem_SetEventStatus, and inhibit AUTO and wash. */
```

Traces: `REQ-WIP-SF-002`, `REQ-WIP-SF-003`, `REQ-WIP-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| RLS LIN timeout or implausible rain | Commander schedule and plausibility monitor | Fixed-interval intermittent AUTO, manual Low/High retained | `B2214-01` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-BODY-WIP-006` |
| Park switch stuck / Hall contradiction | Dual position feedback plausibility and park timeout | Motor off, AUTO inhibited | `B2214-05`, `B2214-06` | `0x19`, `0x31` park learn | `REQ-BODY-WIP-003` |
| Stall / blocked blades | Current high with Hall speed low and thermal model | Hardware cut-off, reverse retry once, latch fault | `B2214-08`, `B2214-09` | `0x19`, `0x14` | `REQ-BODY-WIP-005` |
| Thermal overload | I2t model and junction sensor | Derate then shutdown, cooldown before retry | `B2214-10` | `0x22` temperature DID | `REQ-WIP-EN-003` |
| Washer pump open/short or low fluid | HSD current feedback and level switch debounce | Inhibit pump, wiper remains available | `B2214-03`, `B2214-04` | `0x19`, `0x22` | `REQ-BODY-WIP-009` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe state | `U0100` | `0x19`, `0x27` gate for writes | `REQ-WIP-SE-001` |
| LIN NAD collision / schedule starvation | Commander watchdog | `LIMP_WIP`, motor off, Dem stored | `B2214-11`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-WIP-DI-002` |

---

## Reality Cross-Check

- **Sensor is LIN slave; safety decision is in the wiper path (G-07).** Production rain/light sensors are compact optoelectronic LIN modules behind the rear-view mirror, while the BCM/ZCU or wiper controller makes the wipe decision; a LIN wiper motor control ECU with park switch, Hall/current and stall protection may persist [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. Rating `ECU-BD-RLS` ASIL-B as if the sensor owned the safety decision is incorrect; safety integrity belongs to the decision/actuation path with sensor-plausibility monitoring.
- **ASIL provisionality (G-03).** Catalogue ASIL-B is *(illustrative)* while canonical `REQ-BODY-WIP-001`/`002`/`003`/`005` carry provisional ASIL A; UN / EU wash-wipe clauses are performance regulations, not ASIL assignments [Ref 2, Ref 8, Ref 9].
- **Normative EU wash/wipe envelope.** Commission Implementing Regulation (EU) 2021/535 Annex IV sets ≥98 % vision area A and ≥80 % area B coverage, Low 10–55 cycles/min, High ≥45 cycles/min with ≥15 cycles/min separation, park position, 15 s stall withstand, 120 s dry wiping at −18 °C, washer fluid clearing ≥60 % of area A, reservoir ≥1.0 L [Ref 2]; UNECE R45 Rev.2 sets headlamp cleaner ≥1 cleaning period and ≥70 % efficiency [Ref 3].
- **SOTIF and stall blindness.** ISO 21448:2022 covers intended-functionality hazards such as optical rain-sensor fouling or a stall detector that cannot distinguish snow load from normal load; these are not random-hardware-fault ASIL topics alone [Ref 9].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 6]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 7]. LIN 2.2A diagnostic frames `0x3C`/`0x3D` always use classic checksum, and `0x3C` with first data byte `0x00` commands go-to-sleep [Ref 5, Ref 7].
- **Electrical scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits must not be inferred from 12 V qualification.
- **RLS timing-profile handoff (cross-ECU consistency).** [ECU-BD-RLS](./ecu-bd-rls.md) carries an unresolved repository conflict between the BCM baseline (100 ms report / 1 s frame-age timeout) and spec 002 (20 ms report / 60 ms LIN timeout). This dossier therefore makes the RLS timeout that triggers fixed-interval intermittent AUTO wiping profile-dependent (60 ms or 1 s) rather than hardcoding 1 s; the coded profile must match `ECU-BD-LCM` and `ECU-BD-RLS` and be swept in HIL before series calibration freeze.
- **Open calibration ledger.** OEM HARA to settle ASIL A vs B and stall cut-off FTTI; sweep-frequency and wipe-field witness; rain-to-dwell map and coded RLS timeout; park/winter/service targets and service stalk sequence; stall current/Hall thresholds, reverse retry and I2t thermal curve; µA sleep budget and E-19 exemption; LDF schedules and NAD table; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs; UN R156 01 series RXSWIN scope; SOTIF optical-fouling and snow-block validation.

---

## References

1. EUR-Lex. [Regulation (EU) 2019/2144, Annex II item B12 (wash/wipe systems)](https://eur-lex.europa.eu/eli/reg/2019/2144/oj) and [Commission Implementing Regulation (EU) 2021/535, Annex IV (windscreen wiper and washer technical specifications)](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng) (accessed 2026-12-26).
2. EUR-Lex / UNECE. [Commission Implementing Regulation (EU) 2021/535, Annex IV points 2.1.2–2.1.11 and 2.2.4–2.2.6](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng) and [UN R43 Annex 21 vision areas](https://eur-lex.europa.eu/EN/legal-content/summary/car-windscreen-wiper-and-washer-systems.html) (accessed 2026-12-26).
3. UNECE. [UN Regulation No. 45 Rev.2 — headlamp cleaners, paragraphs 6.5.2.1, 6.5.4 and 7.1](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf) and [UN R48 (2026/2595) 2,000 lm / UN R45 interlock](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) (accessed 2026-12-26).
4. LIN-CiA / ISO / TI. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) and [Automotive Door Electronics Architectures SBA A761A (body edge-node context)](https://www.ti.com/lit/ab/sbaa761a/sbaa761a.pdf) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
7. ISO / AUTOSAR. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — system-level product development](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
9. ISO. [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
10. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).
