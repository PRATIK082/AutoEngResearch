# SWC-DCMFL-DIAG

**Parent ECU:** `ECU-BD-DCM-FL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

### 5.4 `SWC-DCMFL-DIAG` — Hierarchical UDSonLIN Gateway and Diagnostics

**Responsibility.** Supervise local DCU actuators and LIN leaf nodes, gateway `ZCU-FL`-routed UDS to front-drives-rear LIN nodes via `0x3C`/`0x3D`, enforce `0x27`/`0x29` authentication for motion, and store Dem evidence [Ref 7] (gap G-10).

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  ZFL["ZCU-FL DoIP and CAN FD diagnostic router"] --> DCM["Dcm UDS L5 to L7 and Dem"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["Hierarchical UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["DCU LIN commander schedule and NAD table"]
  LIN --> LEAF["Rear DCU and smart window leaf nodes"]
  LIN --> SUP["Schedule starvation and NAD collision watchdog"]
  SUP --> DEM["Dem DTC and freeze-frame"]
  DCM --> DEM
  DEM --> LOG["Security event forwarding to ECU-SY-SEC"]
```

Traces: `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-DCMFL-DI-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms supervision entry"] --> SESS["Diagnostic session and 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log event, no actuator motion"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| NAD["Target leaf NAD unique in LDF"]
  NAD -->|"Collision or unknown"| FAULT["Reject, latch NAD DTC, hold safe state"]
  NAD -->|"Unique"| SEG["Segment 0x3C and await 0x3D within P2"]
  SEG --> TIMEOUT["Response received before P2"]
  TIMEOUT -->|"No"| FAULT
  TIMEOUT -->|"Yes"| PUBLISH["Return response and update Dem healing"]
  SESS -->|"No"| WATCH["LIN schedule starvation watchdog"]
  WATCH -->|"Starved"| FAULT
  WATCH -->|"Healthy"| PUBLISH
```

Traces: `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-DCMFL-DI-002`.

#### 5.4.3 Interaction sequence (ZCU to front-left DCU to smart window leaf)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "ZCU-FL" as ZFL
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Smart Window Leaf Node" as LEAF
  participant "Dem and Dcm" as DEM
  TST->>ZFL: "UDS 0x27 SecurityAccess and 0x22 DID for leaf NAD"
  ZFL->>DIAG: "Authenticated routed request over CAN FD"
  DIAG->>LEAF: "0x3C master request segment with leaf NAD"
  LEAF-->>DIAG: "0x3D slave response with classic checksum"
  DIAG-->>ZFL: "Aggregated positive response"
  ZFL-->>TST: "UDS 0x22 DID data"
  DIAG->>DEM: "Dem event on segmentation timeout or NAD collision"
```

Traces: `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-045`, `REQ-DCMFL-DI-002`; `0x3C` go-to-sleep uses first data byte `0x00` [Ref 7].

#### 5.4.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Routed UDS requests from `ZCU-FL`, `0x3D` LIN responses, NAD/LDF table, local actuator fault flags, SecOC/E2E status. |
| **Outputs** | `0x3C` LIN diagnostic frames and go-to-sleep, UDS responses to `ZCU-FL`, Dem events/snapshots, security event records. |
| **Scheduling** | 10 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms/300 ms timeouts *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 7]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), starvation timeout, healing cycles *(illustrative 40)*, diagnostic motion cap *(illustrative 30 s and 5 km/h)* [Ref 5, Ref 7]. |
| **Failure modes / DTC / UDS** | LIN timeout `U0140` *(illustrative)*; NAD collision `B2210-09` *(illustrative)*; gateway starvation `B2210-10` *(illustrative)*; unauthenticated override `U0100` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 7]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define DCMFL_ENABLE_OK        UINT16_C(0xA55Cu)
#define DCMFL_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  hall_valid;
    uint8_t  current_valid;
} DcmFl_SafetyEnableType;

static DcmFl_SafetyEnableType g_dcmfl_enable = {
    DCMFL_ENABLE_OK, DCMFL_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t DcmFl_IsSafeEnableValid(const DcmFl_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == DCMFL_ENABLE_OK) &&
        (p->inverse == DCMFL_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->hall_valid == 1u) && (p->current_valid == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or Hall/current plausibility fault:
   never assert the dual-inverted H-bridge enable, cut motor, inhibit
   one-touch-up and global close, and call Dem_SetEventStatus. */
```

Traces: `REQ-DCMFL-SF-002`, `REQ-DCMFL-SF-003`, `REQ-DCMFL-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Latch plausibility contradiction / bounce | Half/full/ratchet debounce and plausibility | Hold `AJAR_UNKNOWN`, suppress auto-lock | `B2210-01`, `U0140` | `0x19` snapshot | `REQ-BODY-DOOR-037` |
| Soft-close cinch stall / timeout | Actuator current and full-latch switch | Cut cinch motor, inhibit soft close | `B2210-02`, `B2210-03` | `0x19`, `0x14` | `REQ-BODY-DOOR-004` |
| Window pinch / obstacle | Current slope, Hall and pinch strip | Reverse within ≤100 ms *(assumption)*, ≥50/125 mm reopening | `B2210-04` | `0x19`, `0x31` normalisation | `REQ-DCMFL-FN-002` |
| Hall stuck / motor open or short | Independent Hall-current plausibility and HSD sense | Motor off, inhibit auto-up and global close | `B2210-05`, `B2210-06` | `0x19`, `0x14` | `REQ-DCMFL-SF-003` |
| Thermal overload / fold obstruction | I2t model and fold current | Cut affected output, cooldown before retry | `B2210-07`, `B2220-01` | `0x22` temperature DID | `REQ-DCMFL-EN-003` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-DCMFL-SE-001` |
| Front-drives-rear UDSonLIN NAD collision | Commander schedule and NAD watchdog | Reject request, hold latches and motor off | `B2210-09`, `B2210-10` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMFL-DI-002` |

---

## Reality Cross-Check

- **Persistent metal DCU and smart edge nodes (G-02).** Dedicated front-door DCUs remain widespread for window lift with anti-pinch, central locking, child lock, mirrors and door-zone lighting; door-zone ICs combine CAN FD + LIN transceivers and H-bridges, and production front-door implementations can split window lift into a *separate smart motor edge node* with a local MCU on LIN or CAN [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. `ECU-BD-DCM-FL` is therefore a physical edge control unit coordinated by `ZCU-FL`, not a pure ZCU software partition; where fitted it may itself be LIN master toward `ECU-BD-DCM-RL` or smart window nodes.
- **Published ASIL A power-window HARA (G-03).** Public ISO 26262 literature classifies "avoid unintended closing" at **ASIL A**, with CRC + counter on CAN requests giving 99 % diagnostic coverage [Ref 9]; catalogue ASIL-B is *(illustrative)* pending OEM HARA, and UN R21 / FMVSS 118 / GB 11552 are performance regulations, not ASIL assignments.
- **Regulatory reversal travel and scope.** UN R21 para 5.8.3.1 and GB 11552 para 4.8.3.1 require reversal before 100 N in 4–200 mm and ≥200 mm rod clearance, initial position or ≥50 mm more open [Ref 2, Ref 3]; FMVSS 118 S5.1/S5.2 stops and reverses before 100 N on the specified test rods and opens to initial position, ≥125 mm more open or 200 mm rod clearance [Ref 4]; FMVSS 118 explicitly does **not** apply to power liftgates [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-04.
- **SOTIF and bump-vs-pinch.** QC/T 1210-2024 requires road-bump versus pinch discrimination across 9–16 V and −30 °C to +80 °C [Ref 4]; ISO 21448:2022 addresses intended-functionality misclassification even where ISO 26262 mechanisms are sound [Ref 8].
- **Hierarchical UDSonLIN gateway (G-10).** ISO 14229-7 defines `0x3C`/`0x3D` with classic checksum, NAD `0x00` go-to-sleep, `0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, and requires the LIN master to handle signal-based slave faults and act as diagnostic application gateway; where this DCU commands leaf nodes, `ZCU-FL` routes DoIP/UDS to this DCU rather than to every leaf NAD [Ref 7].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 6]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 7].
- **Electrical scope.** ISO 16750-2:2023 excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits must not be inferred from 12 V qualification.
- **Open calibration ledger.** OEM HARA to confirm ASIL A vs B and FTTI from measured 100 N / 4–200 mm traces; pinch current/Hall/strip thresholds and bump discrimination over temperature and voltage; reversal travel market matrix; µA sleep budget and E-19 exemption; private LIN schedules and hierarchical NAD map; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs; ZCU↔DCU↔leaf diagnostic timing; UN R156 01 series RXSWIN scope and mechanical release verification.

---

## References

1. EUR-Lex / UNECE. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 200 mm rod, 50 mm reopen)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2/Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
2. ISO / UNECE. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [UN R21 para 5.8 (EUR-Lex mirror)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) (accessed 2026-12-26).
3. GB 11552-2009. [Interior fittings and electric window/roof anti-pinch, para 4.8](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
4. eCFR / Chinese Standard. [49 CFR 571.118 — FMVSS No. 118, S5 automatic reversal and S8.1 test rods](https://www.ecfr.gov/current/title-49/section-571.118), [NHTSA power liftgate interpretation](https://www.nhtsa.gov/interpretations/powerliftgate) and [QC/T 1210-2024 paras 4.1–4.2](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [LIN standards overview](https://lin-cia.org/standards) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
7. ISO / AUTOSAR. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 26262-4:2018 — system-level product development](https://www.iso.org/standard/68386.html?browse=ics) and [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
9. IJSART. [Power-window ISO 26262 HARA and safety-mechanism case study (ASIL A, CRC + counter 99 % diagnostic coverage)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) (accessed 2026-12-26).
10. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Door Control aggregate dossier](./ecu-bd-door.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).
