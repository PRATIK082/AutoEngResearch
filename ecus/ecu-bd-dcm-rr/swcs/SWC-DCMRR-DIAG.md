# SWC-DCMRR-DIAG

**Parent ECU:** `ECU-BD-DCM-RR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rr.md).

### 5.3 `SWC-DCMRR-DIAG` — Rear LIN Gateway and UDSonLIN Diagnostics

**Responsibility.** Route CAN FD signals and UDS requests to/from `ZCU-RR` / front DCU commander and rear-right LIN NADs, supervise LIN schedule starvation, keep signed NVM coding/calibration, and gate protected writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 5, Ref 6].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDU and DoIP UDS"] --> PDUR["PduR and Dcm"]
  PDUR --> GATE["0x27 and 0x29 security gate"]
  GATE --> ROUTE["NAD and front drives rear router"]
  ROUTE --> LINIF["LinIf and LinTp 0x3C 0x3D"]
  LINIF --> LEAF["Rear-right LIN responders and front commander"]
  LEAF --> LINIF
  LINIF --> WDG["Schedule starvation supervisor"]
  WDG --> DEM["Dem and ECU-SY-SEC events"]
  NVM["NVM coding child-lock config eFuse curves and NAD table"] --> CRC["CRC and anti-rollback check"]
  CRC --> ROUTE
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms gateway runnable entry"] --> AUTH["Protected service authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| CRC["NVM coding child-lock config and NAD CRC valid"]
  CRC -->|"No"| SAFE["Safe coding, deny writes, preserve child-lock state, Dem DTC"]
  CRC -->|"Yes"| SEG["UDSonLIN segmentation fits 0x3C 0x3D"]
  SEG -->|"No"| SPLIT["Split into consecutive frames with classic checksum"]
  SEG -->|"Yes"| STARVE["LIN schedule starvation detected"]
  STARVE -->|"Yes"| LIMP["LIMP_GW, hold last confirmed latch and window state"]
  STARVE -->|"No"| ROUTE["Route frame and update Dem node status"]
```

#### 5.3.3 Interaction sequence (hierarchical eFuse and DTC diagnosis)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-RR" as ZCU
  participant "Front DCU commander" as FDCU
  participant "SWC-DCMRR-DIAG" as DIAG
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  ZCU->>FDCU: "Diagnostic gateway request to rear-right NAD"
  FDCU->>DIAG: "UDSonLIN 0x3C segmented request"
  DIAG->>DEM: "Read eFuse trip child-lock and pinch reversal snapshot"
  DIAG-->>FDCU: "UDS 0x3D response with classic checksum"
  FDCU-->>ZCU: "Segmented diagnostic response forwarded"
  ZCU-->>TST: "Positive response or negative 0x33 on auth failure"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "GW_IDLE" as GW_IDLE
  state "SIGNAL_ROUTE" as SIGNAL_ROUTE
  state "DIAG_SESSION" as DIAG_SESSION
  state "AUTH_PENDING" as AUTH_PENDING
  state "LIMP_GW" as LIMP_GW
  [*] --> GW_IDLE
  GW_IDLE --> SIGNAL_ROUTE: "KL30 wake and LIN schedule active"
  GW_IDLE --> DIAG_SESSION: "UDS 0x10 extended session"
  DIAG_SESSION --> AUTH_PENDING: "0x2E 0x2F or 0x31 protected request"
  AUTH_PENDING --> DIAG_SESSION: "0x27 or 0x29 verified"
  AUTH_PENDING --> LIMP_GW: "Authentication failed and security event logged"
  SIGNAL_ROUTE --> LIMP_GW: "LIN starvation or NAD collision"
  LIMP_GW --> SIGNAL_ROUTE: "Schedule healthy for calibrated cycles"
  DIAG_SESSION --> GW_IDLE: "S3Server timeout"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: CAN FD I-PDUs, DoIP/UDS frames, LIN frames, NVM coding, authentication proofs. Outputs: LIN signal/diagnostic frames, `DoorStatus`, `ChildLockState`, `DoorEFuseStatus`, Dem/security events. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NAD table, LDF slots, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: schedule starvation, NAD collision, checksum error, authentication bypass attempt, NVM CRC failure -> `LIMP_GW`, deny writes, hold last confirmed latch/child-lock/window state, `B2210-07` / `U0140` *(illustrative)*.

### 5.4 SWE.4 code-level design guard (illustrative C pattern, MISRA C:2025 / CERT C)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define DCMRR_ENABLE_OK      UINT16_C(0xA55Cu)
#define DCMRR_ENABLE_INVERSE UINT16_C(0x5AA3u)
#define DCMRR_PINCH_MAX_EVENTS  UINT8_C(20u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  child_lock_active;
    uint8_t  pinch_events;
} Dcmrr_PinchGateType;

static Dcmrr_PinchGateType g_dcmrr_gate = {
    DCMRR_ENABLE_OK, DCMRR_ENABLE_INVERSE, 0u, 0u, 0u
};

uint8_t Dcmrr_IsClosePermitted(const Dcmrr_PinchGateType *p,
                               uint8_t e2e_ok, uint8_t e2e_state,
                               uint8_t hall_ok, uint8_t efuse_ok)
{
    uint8_t permitted = 0u;
    if ((p != NULL) && (e2e_ok == 1u) && (e2e_state == 0u) &&
        (hall_ok == 1u) && (efuse_ok == 1u) &&
        (p->ok == DCMRR_ENABLE_OK) &&
        (p->inverse == DCMRR_ENABLE_INVERSE)) {
        /* Child-lock feedback is reported but never disables anti-pinch reversal. */
        permitted = 1u;
    }
    return permitted;
}

void Dcmrr_RecordPinchEvent(Dcmrr_PinchGateType *p)
{
    if ((p != NULL) && (p->pinch_events < DCMRR_PINCH_MAX_EVENTS)) {
        p->pinch_events++;
    }
}
/* On E2E/Hall/eFuse failure: hold last safe state, cut the H-bridge,
   call Dem_SetEventStatus, and never assert the dual-inverted enable word. */
```

Traces: `REQ-DCMRR-SF-002`, `REQ-DCMRR-FN-001`, `REQ-DCMRR-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch threshold breach during close | Dual-channel current + Hall plausibility and independent hardware comparator | H-bridge cut-off and reversal within FHTI | `B2210-11` | `0x19`, `0x31` anti-pinch learn | `REQ-DCMRR-FN-001`, `REQ-DCMRR-SF-002` |
| Door eFuse overcurrent / trip | eFuse hardware comparator and current sense | Cut door window/lock group only, tailgate group unaffected | `B2210-04` | `0x19`, `0x22`, `0x31` eFuse check | `REQ-DCMRR-EN-003`, `REQ-DCMRR-SF-003` |
| Hall stuck, no edges or implausible speed | Edge-rate monitor vs current and power | Park motor off, inhibit auto-up and global close | `B2210-12` | `0x19`, `0x22`, `0x31` normalisation | `REQ-BODY-WIN-007`, `REQ-DCMRR-SF-003` |
| Child-lock switch contradiction | Independent child-lock feedback plausibility for 500 ms | Report `ChildLockState UNKNOWN`, preserve interior inhibit | `B2210-03` | `0x19`, `0x22` | `REQ-DCMRR-FN-002`, `REQ-DCMRR-FN-003` |
| Latch primary/secondary contradiction | 20 ms debounce and state plausibility | Report `AJAR_UNKNOWN`, veto lock | `B2210-01` | `0x19`, `0x22` | `REQ-DCMRR-FN-001` |
| Lock actuator stall or overcurrent | Bounded 350 ms timer and current cut-off | De-energise actuator, keep manual latch access | `B2210-02` | `0x19`, `0x14` | `REQ-BODY-DOOR-009` |
| Supply below valid sensing window | ADC supply monitor and LV 124 profile | Inhibit auto-up, park motor, set supply DTC | `B2210-05` | `0x19`, `0x22` | `REQ-BODY-WIN-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate | `REQ-DCMRR-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | `LIMP_GW`, hold last confirmed door/child-lock state | `B2210-07`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMRR-DI-002` |
| NVM coding or calibration CRC invalid | Double-buffer CRC and anti-rollback counter | Safe coding, inhibit auto-up and writes | `B2210-05` | `0x31` restore calibration | `REQ-DCMRR-CF-001` |

---

## Reality Cross-Check

- **Front-drives-rear and hierarchical LIN gateways.** Production 2-DCU / 4-DCU door architectures and rear door-zone ICs support front-drives-rear LIN topologies [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 14, Ref 15]. ISO 14229-7 requires the LIN master to handle signal-based slave faults and act as diagnostic application gateway, so `ZCU-RR` routes DoIP/UDS to the front DCU or rear commander rather than assume direct leaf access (G-10).
- **Regulatory split and tailgate exclusion.** UN R21 5.8.3.1 / GB 11552 4.8.3.1 require reversal before 100 N in 4–200 mm with >= 50 mm more open; FMVSS 118 S5.1/S5.2 requires reversal before 100 N or rod contact with >= 125 mm more open or 200 mm rod clearance; UN R21 5.8.4.2 prohibits rear window lockout from overriding auto-reverse; UN R11 6.3.2 / 49 CFR 571.206 S4.3.1 govern child locks [Ref 9, Ref 10, Ref 12]. FMVSS No. 118 explicitly does **not** apply to power-operated liftgates per NHTSA interpretation [Ref 18], so `ECU-BD-PTG` pinch limits (QC/T 1210-2024 <= 50 N strip / <= 150 N bottom) must never be mixed with rear door-window limits. Published HARA rates unintended closing ASIL A [Ref 11], so catalogue ASIL-B is *(illustrative)* pending OEM HARA (G-03).
- **µA quiescent budget vs 01c mA allocation.** Target < 100 uA per 12 V ECU [Ref 13] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 16] conflict with the 01c < 1–2 mA per-module assumption; `ZCU-RR` must allocate the µA budget across rear-right door, tailgate and kick sensor without an undocumented mA-class exemption (G-01).
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE and requires the receiving SWC to evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5].
- **ISO 21448:2022 SOTIF for bump-vs-pinch inference.** Unintended closing or missed reversal caused by road-bump misclassification, temperature/ageing drift or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Confirm OEM HARA ASIL A vs B and FHTI from 100 N / 4–200 mm bench traces; eFuse group separation from `ECU-BD-PTG`; child-lock feedback plausibility window; current/Hall thresholds and bump-vs-pinch discrimination over −30 °C to +80 °C; market reversal travel; E-19 exemption vs µA budget; front-drives-rear NAD/schedule ownership and gateway routing; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-7:2022 — UDSonLIN sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
6. ISO. [ISO 14229-7:2022 — Road vehicles, unified diagnostic services, Part 7: UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
7. LIN-CiA. [LIN 2.2A Specification Package mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) and [LIN standards and specifications](https://lin-cia.org/standards); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
8. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
9. UNECE. [UN Regulation No. 21, paragraphs 5.8.3 and 5.8.4 rear window switches](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [GB 11552-2009 interior fittings and anti-pinch](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
10. eCFR. [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.law.cornell.edu/cfr/text/49/571.118) and [49 CFR 571.206 — FMVSS No. 206 door locks and door retention](https://www.law.cornell.edu/cfr/text/49/571.206) (accessed 2026-12-26).
11. IJSART. [Power window ISO 26262 safety case study (ASIL A unintended closing)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf); Microchip. [AVR480 anti-pinch system for electrical window application note](https://ww1.microchip.com/downloads/en/Appnotes/doc7559.pdf) (accessed 2026-12-26).
12. UNECE / QC/T. [UN Regulation No. 11, paragraph 6.3.2 rear door locking devices](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42011X1216%2802%29) and [QC/T 1210-2024 anti-pinch system for automobile](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
13. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
14. Aumovio. [Door control units product architecture (2-DCU / 4-DCU, front drives rear)](http://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/door-control-units.html); TI. [Automotive Door Electronics Architectures SBA A761A](https://www.ti.com/lit/ab/sbaa761a/sbaa761a.pdf) (accessed 2026-12-26).
15. STMicroelectronics. [Automotive solutions for body and convenience (door-zone ICs, front drives rear)](https://www.st.com/resource/en/brochure/st12623_brautobc0818_ep_web.pdf) (accessed 2026-12-26).
16. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
17. UNECE / ISO. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
18. NHTSA. [Power liftgate interpretation of FMVSS No. 118](https://www.nhtsa.gov/interpretations/powerliftgate) (accessed 2026-12-26).
