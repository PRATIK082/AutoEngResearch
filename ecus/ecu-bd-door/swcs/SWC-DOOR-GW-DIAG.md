# SWC-DOOR-GW-DIAG

**Parent ECU:** `ECU-BD-DOOR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-door.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md).

### 5.3 `SWC-DOOR-GW-DIAG` — Hierarchical UDSonLIN Gateway and Diagnostics

**Responsibility.** Route DoIP/CAN FD diagnostic requests through the ZCU to door DCUs and leaf smart-window NADs, enforce `0x27` SecurityAccess / `0x29` Authentication on actuator control, and aggregate Dem evidence and security events [Ref 7] (gap G-10).

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> ROUTE["Hierarchical NAD routing table"]
  ROUTE --> ZLIN["ZCU LIN commander and DCU CAN FD link"]
  ZLIN --> DCU["Door DCU as LIN master to leaf nodes"]
  DCU --> LEAF["Smart window and latch edge nodes"]
  ZLIN --> SUP["Schedule starvation and NAD collision watchdog"]
  SUP --> DEM["Dem DTC and snapshot"]
  DCM --> DEM
  DEM --> LOG["Security event forwarding to ECU-SY-SEC"]
```

Traces: `REQ-DOOR-DI-001`..`003`, `REQ-DOOR-SE-002`, `REQ-BD-DI-002`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms gateway runnable"] --> SESS["Diagnostic session and 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient for service"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log security event, no motion"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| NAD["Resolve ZCU DCU or leaf NAD uniquely"]
  NAD -->|"Collision or unknown"| FAULT["Reject request, latch NAD DTC, hold safe state"]
  NAD -->|"Unique"| SEG["Segment UDSonLIN 0x3C and await 0x3D"]
  SEG --> TIMEOUT["Response within P2 and schedule slot"]
  TIMEOUT -->|"No"| FAULT
  TIMEOUT -->|"Yes"| PUBLISH["Return response and update Dem healing counters"]
  SESS -->|"No"| WATCH["LIN schedule starvation watchdog"]
  WATCH -->|"Starved"| FAULT
  WATCH -->|"Healthy"| PUBLISH
```

Traces: `REQ-DOOR-DI-002`, `REQ-DOOR-SE-002`, `REQ-BODY-DOOR-045`.

#### 5.3.3 Interaction sequence (ZCU to DCU to smart window leaf NAD)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "Dcm and Dem" as DCM
  participant "SWC-DOOR-GW-DIAG" as GW
  participant "Door DCU FL" as DCU
  participant "Smart Window Node" as LEAF
  TST->>DCM: "UDS 0x27 SecurityAccess and 0x22 DID request for leaf NAD"
  DCM->>GW: "Authenticated routed request and target NAD"
  GW->>DCU: "0x3C master request segment with target leaf NAD"
  DCU->>LEAF: "Forwarded 0x3C segment on private LIN"
  LEAF-->>DCU: "0x3D slave response"
  DCU-->>GW: "0x3D gateway response with classic checksum"
  GW-->>DCM: "Aggregated positive response"
  DCM-->>TST: "UDS 0x22 DID data"
  GW->>DCM: "Dem event on schedule starvation or NAD collision"
```

Traces: `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-DOOR-DI-002`; `0x3C` go-to-sleep uses first data byte `0x00` [Ref 7].

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | UDS requests via DoIP/CAN FD, `0x3D` LIN responses from DCUs and leaf nodes, NAD table, E2E/SecOC status flags, Dem event status. |
| **Outputs** | `0x3C` LIN diagnostic frames, CAN FD routed responses, Dem events/snapshots, security event records, `UDSGatewayStatus`. |
| **Scheduling** | 10 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms LIN frame timeout *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 7]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), hierarchical route map, starvation timeout, healing cycles *(illustrative 40)*, diagnostic motion cap *(illustrative 30 s)* [Ref 7]. |
| **Failure modes / DTC / UDS** | LIN timeout `U0140` *(illustrative)*; NAD collision `B2210-09` *(illustrative)*; gateway starvation `B2210-10` *(illustrative)*; unauthenticated override `U0100` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 7]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define DOOR_ENABLE_OK        UINT16_C(0xA55Cu)
#define DOOR_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  hall_valid;
    uint8_t  current_valid;
} Door_SafetyEnableType;

static Door_SafetyEnableType g_door_enable = {
    DOOR_ENABLE_OK, DOOR_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t Door_IsSafeEnableValid(const Door_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == DOOR_ENABLE_OK) &&
        (p->inverse == DOOR_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->hall_valid == 1u) && (p->current_valid == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or Hall/current plausibility fault:
   never assert the dual-inverted H-bridge enable, call Dem_SetEventStatus,
   inhibit one-touch-up and global close, keep manual release intact. */
```

Traces: `REQ-DOOR-SF-002`, `REQ-DOOR-SF-003`, `REQ-DOOR-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Latch plausibility contradiction / bounce | Half/full/ratchet debounce and plausibility | Hold `AJAR_UNKNOWN`, suppress auto-lock | `B2210-01`, `U0140` | `0x19` snapshot | `REQ-BODY-DOOR-037` |
| Window pinch / obstacle | Current slope, Hall and pinch strip | Reverse within ≤100 ms *(assumption)*, ≥50/125 mm reopening | `B2210-04` | `0x19`, `0x31` normalisation | `REQ-DOOR-FN-003` |
| Hall stuck / motor open or short | Independent Hall-current plausibility and HSD sense | Motor off, inhibit auto-up and global close | `B2210-05`, `B2210-06` | `0x19`, `0x14` | `REQ-DOOR-SF-003` |
| Thermal overload / stall | I2t model and locked-rotor detector | Cut H-bridge, cooldown before retry | `B2210-07`, `B2210-02` | `0x22` temperature DID | `REQ-DOOR-EN-003` |
| Crash signal missing heartbeat | Independent E2E monitor | **No** spurious unlock; unlock only on valid message | `U0100` | `0x19` | `REQ-DOOR-SF-003` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-DOOR-SE-001` |
| Hierarchical UDSonLIN NAD collision | Commander schedule and NAD watchdog | Reject request, hold latches, `LIMP_GW` | `B2210-09`, `B2210-10` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DOOR-DI-002` |

---

## Reality Cross-Check

- **Aggregate ID vs persistent metal DCUs (G-02).** The catalogue lists `ECU-BD-DOOR` as one aggregate entry, but production 2-DCU / 4-DCU and front-drives-rear topologies persist, with smart window-lift edge nodes owning local MCU and anti-pinch; centralised single-BCU door wiring is losing favour in premium segments [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. ZCU-to-DCU is often CAN FD, and a front DCU can itself be LIN master toward rear DCUs or leaf window nodes. Treating all four door functions as pure ZCU software partitions is incorrect.
- **Published ASIL A power-window HARA (G-03).** A public ISO 26262 case study classifies "avoid unintended closing" of a power window at **ASIL A**, with CRC + counter on CAN requests reported at 99 % diagnostic coverage [Ref 9]; UN R21 / GB 11552 / FMVSS 118 are performance regulations, not ASIL allocations. The 01c blanket ASIL-B remains *(illustrative)* pending OEM HARA; this dossier carries the ASIL A published finding explicitly and marks the final class open.
- **Regulatory reversal travel and scope.** UN R21 para 5.8.3.1 and GB 11552 para 4.8.3.1 require reversal before 100 N in a 4–200 mm opening and ≥200 mm rod clearance, initial position or ≥50 mm more open [Ref 2, Ref 3]; FMVSS 118 S5.1/S5.2 stops and reverses before 100 N on the specified test rods and opens to initial position, ≥125 mm more open or 200 mm rod clearance [Ref 4]; FMVSS 118 explicitly does **not** apply to power liftgates [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-04.
- **SOTIF and bump-vs-pinch.** QC/T 1210-2024 requires road-bump versus pinch discrimination across 9–16 V and −30 °C to +80 °C [Ref 4]; ISO 21448:2022 covers intended-functionality misclassification even when ISO 26262 ASIL analysis is satisfied [Ref 8].
- **Hierarchical UDSonLIN gateway (G-10).** ISO 14229-7 defines `0x3C` master request / `0x3D` slave response, classic checksum for diagnostic frames, and NAD `0x00` go-to-sleep, `0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast; where a DCU owns leaf LIN nodes the ZCU must gateway DoIP/UDS to the DCU, not directly to every leaf NAD [Ref 7].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 6]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 7].
- **Failover honesty (G-11).** Adjacent ZCUs cannot host-swap powered DCU H-bridges at runtime without duplicated power stages; logic failover is possible, I/O failover is not. Crash unlock and mechanical interior/exterior release must remain provable under ZCU reset and supply loss [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11.
- **Electrical scope.** ISO 16750-2:2023 excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits cannot be inferred from 12 V qualification.
- **Open calibration ledger.** OEM HARA to confirm ASIL A vs B and FTTI from measured 100 N / 4–200 mm traces; pinch current/Hall/strip thresholds and bump discrimination over temperature and voltage; reversal travel market matrix; µA sleep budget and E-19 exemption; LDF schedules and hierarchical NAD map; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs; ZCU↔DCU↔leaf diagnostic timing; UN R156 01 series RXSWIN scope and mechanical release verification.

---

## References

1. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 200 mm rod, 50 mm reopen)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2/Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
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

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).
