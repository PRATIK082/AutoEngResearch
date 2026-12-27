# SWC-SRF-POS-DIAG

**Parent ECU:** `ECU-BD-SRF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

### 5.3 `SWC-SRF-POS-DIAG` — Position Learning, Market Policy and Diagnostics

**Responsibility.** Learn and validate closed/vented Hall end-stops, select market reversal-travel predicates (UN R21 / GB 11552 / FMVSS 118), gateway UDS/UDSonLIN diagnostics and protect calibration behind `0x27`/`0x29` [Ref 5, Ref 6, Ref 8, Ref 11].

**Implements**: `SWE1-SRF-001`, `REQ-SRF-DI-003`, `REQ-SRF-CF-003`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  HALL["Hall pulses and end-stop switches"] --> POS["Position estimator and plausibility"]
  NVM["NVM learned end-stops and market code"] --> POL["Reversal predicate selector"]
  CMD["Authenticated RoofCmd"] --> POL
  POS --> POL
  POL --> DRV["SWC-SRF-DRIVE target position"]
  DCM["Dcm UDS L5 to L7"] --> GW["Diagnostic gateway"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> GW
  GW --> LIN["UDSonLIN 0x3C and 0x3D responders"]
  GW --> DEM["Dem and NVM calibration result"]
```

Traces: `REQ-SRF-DI-001`, `REQ-SRF-DI-003`, `REQ-SRF-CF-003`, `REQ-SRF-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms position and diag runnable"] --> CRC["NVM end-stop and market CRC valid"]
  CRC -->|"No"| SAFE["Conservative limits, express close off, Dem"]
  CRC -->|"Yes"| DIAG["UDS request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected routine"]
  AUTH -->|"No"| NEG["UDS negative response and security event"]
  AUTH -->|"Yes"| RUN["Execute 0x31 pinch or end-stop learn"]
  DIAG -->|"No"| HALL["Hall position plausible vs end-stops"]
  HALL -->|"No"| FAULT["Position invalid flag and Dem"]
  HALL -->|"Yes"| PRED["Apply market reversal predicate"]
  PRED --> END["Publish SunroofPosition and PinchStatus"]
  RUN --> END
  NEG --> END
  FAULT --> END
  SAFE --> END
```

Traces: `REQ-SRF-DI-001`, `REQ-SRF-CF-001`, `REQ-SRF-CF-003`.

#### 5.3.3 Interaction sequence (end-stop learn under UDS authentication)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-FL" as DCM
  participant "SWC-SRF-POS-DIAG" as POS
  participant "SWC-SRF-DRIVE" as DRV
  participant "Hall and motor" as HW
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 Hall end-stop and pinch learn"
  DCM->>POS: "Gated routine request"
  POS->>DRV: "Slow teach motion with pinch active"
  HW-->>POS: "Hall end-stop and current trace"
  POS->>POS: "Compute thresholds and CRC"
  POS-->>DCM: "Routine result and checksummed NVM write"
  TST->>DCM: "UDS 0x19 read reversal verification DTC"
```

Traces: `REQ-SRF-DI-002`, `REQ-SRF-DI-003`, `REQ-SRF-SE-002`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "POS_INIT" as INIT
  state "POS_TRACK" as TRACK
  state "POS_LEARN" as LEARN
  state "POS_INVALID" as INVALID
  state "DIAG_SESSION" as DIAG
  [*] --> INIT
  INIT --> TRACK: "Learned end-stops CRC valid"
  INIT --> INVALID: "NVM corrupt or absent"
  TRACK --> LEARN: "Authenticated UDS 0x31"
  LEARN --> TRACK: "Result checksummed in NVM"
  TRACK --> INVALID: "Hall plausibility failure"
  INVALID --> LEARN: "Service relearn authorised"
  TRACK --> DIAG: "Diagnostic session active"
  DIAG --> TRACK: "S3Server timeout"
```

Traces: `REQ-SRF-CF-001`, `REQ-SRF-DI-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Hall pulses, end-stop switches, NVM end-stop/market tables, `Dcm` requests, authentication status, `SunroofPosition` feedback. |
| **Outputs** | Validated `SunroofPosition` in mm, `PositionInvalid` flag, market reversal predicate, UDSonLIN `0x3C` frames, `Dem` events, checksummed NVM. |
| **Scheduling** | 20 ms cyclic runnable in QM/ASIL-B partitioned task; UDS gateway in 10 ms diagnostic task; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 5]. |
| **Calibration** | End-stop offsets, reversal travel predicates, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)*, NAD map [Ref 6, Ref 8, Ref 11]. |
| **Failure modes / DTC / UDS** | Hall end-stop drift `B2211-07` *(illustrative)*; NVM CRC `B2211-08` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, learn via `0x31` [Ref 5, Ref 6]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define SRF_CLOSE_OK        UINT16_C(0xA55Cu)
#define SRF_CLOSE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  pinch_detected;
} Srf_CloseEnableType;

static Srf_CloseEnableType g_srf_close = {
    SRF_CLOSE_OK, SRF_CLOSE_INVERSE, 0u, 0u, 0u
};

uint8_t Srf_IsCloseEnableValid(const Srf_CloseEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SRF_CLOSE_OK) &&
        (p->inverse == SRF_CLOSE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->pinch_detected == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any pinch, E2E or SecOC fault: invalidate the dual-inverted close word,
   command reversal or motor off, and call Dem_SetEventStatus. */
```

Traces: `REQ-SRF-SF-002`, `REQ-SRF-SF-003`, `REQ-SRF-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch obstruction in 4–200 mm | Dual current/Hall/strip plausibility | H-bridge cut-off and reversal to compliant opening | `B2211-01` | `0x19`, `0x31` pinch learn | `REQ-SRF-FN-001` |
| Current or Hall sensor fault | Channel disagreement and range check | Motor off, express close inhibited | `B2211-02`, `B2211-03` | `0x19` snapshot, `0x22` sensor DID | `REQ-SRF-SF-002` |
| Motor stall / reversal timeout | Hall no-progress and stall timer | Hardware cut-off and latch-off | `B2211-04`, `B2211-05` | `0x19`, `0x14` | `REQ-SRF-SF-003` |
| Thermal overload or overcurrent | Junction model + eFuse comparator | PWM derate then hardware cut-off | `B2211-06` | `0x22` temperature DID | `REQ-SRF-EN-003` |
| Hall end-stop / NVM CRC invalid | Double-buffer CRC + end-stop plausibility | Conservative limits, one-touch close off | `B2211-07`, `B2211-08` | `0x31` restore calibration | `REQ-SRF-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, motor off, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-SRF-SE-001` |
| Crash signal lost heartbeat | Independent E2E monitor | **No** spurious crash inhibit; valid crash message dominates | `U0100` | `0x19` | `REQ-BD-IF-004` |

---

## Reality Cross-Check

- **Normative vs illustrative numbers.** The 100 N pinch ceiling within 4–200 mm at the sliding roof leading edge or tilting roof trailing edge, rod stiffness 10 ± 0.5 N/mm (UN R21 / GB 11552) and FMVSS No. 118 rod stiffness >=65 N/mm for <=25 mm rods / >=20 N/mm for >25 mm rods are normative *[Ref 8, Ref 9, Ref 10, Ref 11]*. Reopening options differ between UN R21 / GB 11552 (>=200 mm rod clearance, initial position, >=50 mm more open, or maximum tilt angle) and FMVSS 118 S5.2 (initial position, >=125 mm more open, or 200 mm rod clearance) and are selected by market coding. QC/T 1210-2024 paras 4.1–4.2.2 adds 9–16 V, −30 °C to 80 °C and bump-vs-pinch discrimination [Ref 12]. FHTI <=100 ms, <=20 ms hardware cut-off, 2 ms/5 ms/20 ms tasks, stall timeout and DTC hex values remain *(assumption)* / *(illustrative)*.
- **ASIL provisionality (G-03).** ASIL-B is the catalogue allocation; published ISO 26262 HARA case literature classifies "avoid unintended closing" of a power window at **ASIL A** with CRC + counter on CAN requests giving 99 % diagnostic coverage [Ref 15]. UN R21 / GB 11552 / FMVSS 118 are performance regulations, **not** ASIL classifications. OEM HARA must settle ASIL A vs B and the FTTI from measured 100 N traces. ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs ASIL decomposition and coexistence criteria; no FFI claim is made without a partition proof [Ref 16].
- **Logical function vs smart edge node (G-02, G-11).** A sunroof anti-pinch loop may live in a persistent smart roof edge ECU with local H-bridge and pinch sensor rather than entirely in `ZCU-FL`; logic failover to a peer ZCU cannot replace the local power stage without duplicated hardware [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11.
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the receiving SWC must evaluate the return code [Ref 2]; SecOC is at PduR with CSM and a Freshness Manager [Ref 3]; Dcm handles OSI layers 5–7 [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Parked current (G-01) and eFuse (G-09).** Superseded mA-class 01c targets are replaced by <100 µA per 12 V ECU *(sourced OEM target)* measured with LV 124 E-19 after 2 h soak [Ref 14, G-01]. Each eFuse channel must be bound to wire gauge, inrush, I2t curve and thermal derate [G-09].
- **Electrical, EMC, SOTIF and OTA scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 13]; LV 124 Part I is not an EMC standard [Ref 14]. ISO 21448:2022 SOTIF applies where sensor-based bump vs pinch inference is used *(assumption)* [Ref 18]. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback of pinch calibration [Ref 17].
- **Open calibration ledger.** OEM HARA/ASIL sign-off; 100 N / 4–200 mm test-rod traces over temperature and supply; reversal travel predicate per market; bump filter and nuisance-reversal counter thresholds; µA sleep allocation and wake duty; eFuse I2t vs wire gauge; LDF/NAD map; production DID/RID/DTC numbers; 24 V supply-code qualification.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [classic platform overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_TR_Methodology R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) and [AUTOSAR_FO_EXP_SafetyOverview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
7. ISO. [ISO 17987-1 road vehicles — LIN](https://www.iso.org/standard/66365.html) (accessed 2026-12-26).
8. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 4–200 mm, >=50 mm reopen, 200 mm rod)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
9. UNECE. [UN Regulation No. 21, Rev.2 Amendment 4 (interior fittings)](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) and [UN R21 5.8.3 consolidated PDF](https://www.mlit.go.jp/jidosha/un/UN_R021.pdf) (accessed 2026-12-26).
10. GB 11552-2009. [Passenger car interior fittings, para 4.8.3 electric window/roof anti-pinch](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
11. eCFR. [49 CFR 571.118 — FMVSS No. 118, S5 automatic reversal (100 N, 4–200 mm rod, >=125 mm reopen)](https://www.ecfr.gov/current/title-49/section-571.118) and [Federal Register E9-21042 rod-stiffness comparison](https://www.federalregister.gov/documents/2009/09/01/E9-21042/federal-motor-vehicle-safety-standards-power-operated-window-partition-and-roof-panel-systems) (accessed 2026-12-26).
12. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2.2 (9–16 V, −30 °C to 80 °C, bump discrimination, sunroof <=100 N)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
13. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
15. [ISO 26262 power-window anti-pinch case study (ASIL A for unintended closing, 99 % diagnostic coverage with CRC + counter)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) (accessed 2026-12-26).
16. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
17. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) (accessed 2026-12-26).
18. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).
