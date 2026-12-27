# SWC-IL-DIAG

**Parent ECU:** `ECU-BD-IL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

### 5.3 `SWC-IL-DIAG` — Supervision, UDSonLIN Gateway and Diagnostics

**Responsibility.** Supervise hardwired and LIN lighting zones, gateway DoIP/CAN FD UDS requests to LIN RGB responders via `0x3C`/`0x3D`, gate protected writes behind `0x27` SecurityAccess / `0x29` Authentication, and report Dem events with freeze-frame data [Ref 2, Ref 5].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["LIN commander schedule and NAD table"]
  GW --> SUP["Schedule starvation and NAD watchdog"]
  ADC["Output current temperature and LIN status"] --> CLASS["Fault classifier and debounce"]
  CLASS --> DEM["Dem event memory and snapshot"]
  DEM --> DCM
  CLASS --> INHIB["Zone inhibit and safe-scene request"]
  INHIB --> DIM["To SWC-IL-DIM"]
  SUP --> DEM
```

Traces: `REQ-IL-DI-001`..`003`, `REQ-IL-SE-002`, `REQ-IL-SE-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms supervision entry"] --> SESS["Tester session active with 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log security event, no actuation"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| ROUTE["Segment UDSonLIN 0x3C and await 0x3D"]
  SESS -->|"No"| HW["Output current and LIN status within limits"]
  HW -->|"No"| FAULT["Latch DTC with snapshot, inhibit affected zone only"]
  HW -->|"Yes"| CHECK["LIN schedule starvation watchdog clear"]
  CHECK -->|"No"| FAULT
  CHECK -->|"Yes"| PUBLISH["Publish DiagnosticStatus and clear healed DTCs"]
  ROUTE --> PUBLISH
  FAULT --> PUBLISH
```

Traces: `REQ-IL-DI-002`, `REQ-IL-DI-003`, `REQ-IL-SE-002`, `REQ-BODY-INT-010`.

#### 5.3.3 Interaction sequence (UDSonLIN protected write)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "Dcm and Dem" as DCM
  participant "SWC-IL-DIAG" as DIAG
  participant "LIN RGB Node" as RGB
  TST->>DCM: "UDS 0x27 SecurityAccess seed request"
  DCM-->>TST: "Seed from HSM"
  TST->>DCM: "UDS 0x27 key response"
  DCM->>DIAG: "Security level unlocked and standstill OK"
  DIAG->>RGB: "0x3C WriteDataByIdentifier segmented with NAD"
  RGB-->>DIAG: "0x3D positive response"
  DIAG->>DCM: "Gateway result and NVM CRC update"
  DCM-->>TST: "UDS 0x2E positive response"
  DIAG->>DCM: "Dem event on segmentation timeout or NAD collision"
```

Traces: `REQ-IL-DI-001`, `REQ-IL-DI-002`, `REQ-IL-SE-002`; `0x27` SecurityAccess distinct from `0x29` Authentication [Ref 2].

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | UDS requests via DoIP/CAN FD, `0x3D` LIN responses, ADC current/temperature, LIN node status frames, NVM coding, HSM authentication result. |
| **Outputs** | `0x3C` LIN diagnostic frames, Dem events/snapshots, `0x19`/`0x22`/`0x2E`/`0x2F`/`0x31`/`0x14` responses, zone inhibit to `SWC-IL-DIM`. |
| **Scheduling** | 20 ms cyclic supervision; `LinTp` segmentation timer and 150 ms LIN frame timeout *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 2]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), debounce counters, healing cycles *(illustrative 40)*, diagnostic actuation cap *(illustrative 30 s)* [Ref 5, Ref 2]. |
| **Failure modes / DTC / UDS** | LIN timeout `U0140` *(illustrative)*; NAD collision `B2219-07` *(illustrative)*; diagnostic override active `B2219-08` *(illustrative)*; `0x3C` go-to-sleep `0x00` first byte [Ref 5]; all DTC hex values illustrative pending OEM diagnostic spec. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define IL_ENABLE_OK        UINT16_C(0xA55Cu)
#define IL_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  pwm_idle;
} Il_SafetyEnableType;

static Il_SafetyEnableType g_il_enable = {
    IL_ENABLE_OK, IL_ENABLE_INVERSE, 0u, 0u, 1u
};

uint8_t Il_IsSafeEnableValid(const Il_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == IL_ENABLE_OK) &&
        (p->inverse == IL_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->pwm_idle == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or NVM CRC error: hold last safe state
   or force PWM idle, call Dem_SetEventStatus, never assert lamp drive. */
```

Traces: `REQ-IL-SF-002`, `REQ-IL-SE-001`, `REQ-IL-SF-003`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Interior lamp open load | Off-state current / diagnostic window | Disable affected channel, report status | `B2219-01` | `0x19` snapshot | `REQ-IL-FN-003` |
| Short to ground / overcurrent | High-side current sense and eFuse comparator | Channel cut-off, other zones unaffected | `B2219-02`, `B2219-03` | `0x19`, `0x14`, `0x31` self-test | `REQ-IL-SF-003` |
| Driver thermal overload | Junction model and temperature sensor | PWM derate then cut-back | `B2219-04` | `0x22` temperature DID | `REQ-IL-EN-003` |
| NVM coding or scene CRC invalid | Double-buffered CRC check | All outputs OFF, safe coding | `B2219-05` | `0x31` restore calibration | `REQ-IL-CF-001` |
| LIN RGB node missing / NAD collision | Commander schedule watchdog | Fade affected zone off, others available | `B2219-06`, `B2219-07` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-IL-DI-002` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject frame, hold last safe state | `U0100`, `U0140` | `0x19`, `0x27` gate for writes | `REQ-IL-SE-001` |
| Diagnostic override timeout | Dcm session + standstill timer | Return control to normal lighting | `B2219-08` | `0x2F`, `0x3E`, `0x14` | `REQ-IL-SE-002` |

---

## Reality Cross-Check

- **Interior lighting is a QM LIN satellite / ZCU partition, not an ASIL actuator.** Catalogue `USER-28` allocates `ECU-BD-IL` to `ZCU-FL`/`ZCU-RL`; production BCMs drive high-side LED outputs and welcome/farewell dimming while RGB ambient channels are cost-driven LIN nodes [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. Do not claim an ASIL rating or a separate metal ECU for interior lighting without an OEM HARA and variant topology decision.
- **Parked-current conflict (G-01).** 01c mA-class budgets (<5 mA `ZCU-FL`, <1–2 mA per module) are superseded by sourced <100 µA per 12 V ECU targets, LV 124 E-19 ≤ 0.1 mA over 12 h and LIN node sleep ≤ 60 µA *(illustrative)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3–4. A per-zone allocation cannot be declared compliant without an OEM closed-circuit-current exemption and 2 h soak measurement.
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE; the receiving SWC must evaluate the check return code or corrupted data may be consumed. SecOC integrates at PduR with CSM and a Freshness Manager. Dcm is network-independent at OSI layers 5–7, while PduR handles network-specific transport; LIN diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 4, Ref 2, Ref 5].
- **UDS service-number correction.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; the 01c D4 page's label of `0x29` as SecurityAccess is corrected here [Ref 2].
- **Hierarchical UDSonLIN gateway (G-10).** Where a door DCU is itself LIN commander to smart window/latch nodes, the ZCU routes DoIP/UDS to the DCU as diagnostic gateway rather than directly to every leaf NAD; `0x7E` functional addressing is single-frame only [Ref 2].
- **SOTIF and regulatory scope.** QM under ISO 26262 does not remove ISO 21448:2022 SOTIF review of night glare/distraction from bright or flashing scenes; UN R48 exterior-courtesy no-flash and 30 s welcome limits apply where exterior courtesy lamps are part of the welcome sequence [Ref 1, Ref 6].
- **Electrical scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 7]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 9]. Load-dump class A/B and 24 V code E applicability must be set by the vehicle electrical architecture.
- **Open calibration ledger.** OEM HARA/SOTIF sign-off (QM vs ASIL A for glare/distraction); µA sleep budget per node and E-19 exemption; fade ramps, PWM frequency and voltage-compensation curve; battery-rundown timeout and shed order; LDF schedules and NAD table; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs and healing counters; diagnostic scene actuation speed/time limits; UN R48 market-coding matrix and 24 V variant qualification.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R48 Rev.13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-26).
2. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [LIN standards overview](https://lin-cia.org/standards) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
6. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html), [ISO 26262 series](https://www.iso.org/publication/PUB200262.html) and [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
7. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
8. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [interpretation guidance ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
9. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_PwmDriver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_PwmDriver.pdf) and [AUTOSAR_CP_SWS_LinSM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_LinSM.pdf) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).
