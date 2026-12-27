# SWC-PTG-HEIGHT-DIAG

**Parent ECU:** `ECU-BD-PTG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

### 5.3 `SWC-PTG-HEIGHT-DIAG` — Height Memory, Kick Gate and Diagnostics

**Responsibility.** Enforce authenticated hands-free/proximity gates, manage programmable height stops and end-stop learning, gateway UDS/UDSonLIN diagnostics and protect calibration behind `0x27`/`0x29` [Ref 5, Ref 6, Ref 10].

**Implements**: `SWE1-PTG-001`, `REQ-PTG-FN-002`, `REQ-PTG-DI-003`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  KICK["KickAuth from ECU-BD-KICK"] --> GATE["Gesture and proximity gate"]
  PEPS["Key proximity status"] --> GATE
  HEIGHT["Height preference from HMI and HPC"] --> POL["Height stop policy"]
  HALL["Hall end-stop and position"] --> POL
  NVM["NVM height stops and market code"] --> POL
  GATE --> DRV["SWC-PTG-DRIVE open request"]
  POL --> DRV
  DCM["Dcm UDS L5 to L7"] --> GW["Diagnostic gateway"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> GW
  GW --> LIN["UDSonLIN 0x3C and 0x3D responders"]
  GW --> DEM["Dem and NVM calibration result"]
```

Traces: `REQ-PTG-FN-002`, `REQ-PTG-DI-001`, `REQ-PTG-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms height and diag runnable"] --> CRC["NVM end-stop and market CRC valid"]
  CRC -->|"No"| SAFE["Full-open target, hands-free off, Dem"]
  CRC -->|"Yes"| DIAG["UDS request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected routine"]
  AUTH -->|"No"| NEG["UDS negative response and security event"]
  AUTH -->|"Yes"| RUN["Execute 0x31 pinch or height learn"]
  DIAG -->|"No"| KICK["KickAuth and proximity valid"]
  KICK -->|"Yes"| OPEN["Authorised open to height stop"]
  KICK -->|"No"| REJECT["Reject gesture, log false-positive counter"]
  RUN --> END["Publish TailgateStatus"]
  OPEN --> END
  REJECT --> END
  NEG --> END
  SAFE --> END
```

Traces: `REQ-PTG-FN-002`, `REQ-PTG-CF-001`, `REQ-PTG-SE-003`.

#### 5.3.3 Interaction sequence (authenticated height learn)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-RR" as DCM
  participant "SWC-PTG-HEIGHT-DIAG" as HEIGHT
  participant "SWC-PTG-DRIVE" as DRV
  participant "Hall and latch" as HW
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 height stop and pinch learn"
  DCM->>HEIGHT: "Gated routine request"
  HEIGHT->>DRV: "Slow teach motion with pinch active"
  HW-->>HEIGHT: "Hall end-stop and latch feedback"
  HEIGHT->>HEIGHT: "Compute height stop and CRC"
  HEIGHT-->>DCM: "Routine result and checksummed NVM write"
  TST->>DCM: "UDS 0x19 read pinch verification DTC"
```

Traces: `REQ-PTG-DI-002`, `REQ-PTG-DI-003`, `REQ-PTG-SE-002`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "HT_INIT" as INIT
  state "HT_READY" as READY
  state "HT_LEARN" as LEARN
  state "HT_INVALID" as INVALID
  state "DIAG_SESSION" as DIAG
  [*] --> INIT
  INIT --> READY: "Learned stops CRC valid"
  INIT --> INVALID: "NVM corrupt or absent"
  READY --> LEARN: "Authenticated UDS 0x31"
  LEARN --> READY: "Result checksummed in NVM"
  READY --> INVALID: "Hall or latch plausibility failure"
  INVALID --> LEARN: "Service relearn authorised"
  READY --> DIAG: "Diagnostic session active"
  DIAG --> READY: "S3Server timeout"
```

Traces: `REQ-PTG-CF-001`, `REQ-PTG-DI-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `KickAuth`, proximity status, height preference, Hall pulses, latch state, NVM height/market tables, `Dcm` requests, auth status. |
| **Outputs** | Authorised open/close requests, `TailgatePosition` in mm, `LatchState`, UDSonLIN `0x3C` frames, `Dem` events, checksummed NVM. |
| **Scheduling** | 20 ms cyclic runnable in QM/ASIL-B partitioned task; UDS gateway in 10 ms diagnostic task; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 5]. |
| **Calibration** | Height stop offsets, strip <=50 N / bottom <=150 N predicates *[normative]*, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)*, NAD map [Ref 6, Ref 10]. |
| **Failure modes / DTC / UDS** | Hall end-stop drift `B2211-09` *(illustrative)*; NVM CRC `B2211-10` *(illustrative)*; false-positive kick `B2224-01` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, learn via `0x31` [Ref 5, Ref 6]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define PTG_CLOSE_OK        UINT16_C(0xA55Cu)
#define PTG_CLOSE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  pinch_detected;
} Ptg_CloseEnableType;

static Ptg_CloseEnableType g_ptg_close = {
    PTG_CLOSE_OK, PTG_CLOSE_INVERSE, 0u, 0u, 0u
};

uint8_t Ptg_IsCloseEnableValid(const Ptg_CloseEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == PTG_CLOSE_OK) &&
        (p->inverse == PTG_CLOSE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->pinch_detected == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any pinch, E2E or SecOC fault: invalidate the dual-inverted close word,
   pause or reverse, and call Dem_SetEventStatus. */
```

Traces: `REQ-PTG-SF-002`, `REQ-PTG-SF-003`, `REQ-PTG-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch-strip zone force >50 N | Strip force sensor | Pause or reverse immediately | `B2211-01` | `0x19`, `0x31` strip learn | `REQ-PTG-FN-001` |
| Bottom-zone force >150 N | Motor current/Hall force estimator | Pause or reverse immediately | `B2211-02` | `0x19`, `0x31` force learn | `REQ-PTG-FN-001` |
| Strip open/short or sensor fault | Channel plausibility and range check | Motor off, hands-free and express close inhibited | `B2211-03` | `0x19` snapshot, `0x22` sensor DID | `REQ-PTG-SF-002` |
| Motor stall / reversal timeout | Hall no-progress and stall timer | Hardware cut-off and latch-off | `B2211-04`, `B2211-05` | `0x19`, `0x14` | `REQ-PTG-SF-003` |
| Power latch contradiction or short | Latch switch vs command | Hold known latch state, report to `ECU-BD-BCM` | `B2211-08` | `0x19`, `0x22` latch DID | `REQ-PTG-FN-003` |
| Thermal overload or overcurrent | Junction model + eFuse comparator | PWM derate then hardware cut-off | `B2211-06`, `B2211-07` | `0x22` temperature DID | `REQ-PTG-EN-003` |
| NVM height/pinch CRC invalid | Double-buffer CRC compare | Full-open target, hands-free off, pinch active | `B2211-10` | `0x31` restore calibration | `REQ-PTG-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, motor off, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-PTG-SE-001` |

---

## Reality Cross-Check

- **FMVSS No. 118 exclusion (G-04, High).** The 01c D4 baseline cited FMVSS No. 118 alongside UN R21 for tailgate anti-pinch. NHTSA's legal interpretation explicitly states that **FMVSS No. 118 does not apply to power-operated liftgates** because S2 covers window, partition and roof-panel systems only; FMVSS No. 206 door locks and door retention components apply instead [Ref 11]. This dossier removes FMVSS 118 from `ECU-BD-PTG` conformance claims and uses QC/T 1210-2024 para 4.2.4 [Ref 10].
- **Normative vs illustrative numbers.** QC/T 1210-2024 paras 4.1–4.2.4 supply the tailgate anti-pinch limits (<=50 N strip, <=150 N bottom, pause or reverse), 9–16 V and −30 °C to 80 °C operating conditions, and the requirement to distinguish road bumps from pinch [Ref 10, Ref 12]. FHTI <=100 ms, <=20 ms hardware cut-off, 2/5/20 ms tasks, stall timeout, height stop tolerances and DTC hex values remain *(assumption)* / *(illustrative)*. UN R21 5.8.3 / FMVSS 118 100 N / 4–200 mm criteria apply to windows and roof panels, **not** to liftgates [Ref 8, Ref 9, Ref 10].
- **ASIL provisionality (G-03).** ASIL-B is the catalogue allocation pending OEM HARA; published power-window HARA literature yields ASIL A for "avoid unintended closing" with CRC + counter giving 99 % diagnostic coverage [Ref 15]. Performance regulations do not define ASIL classes; ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs decomposition and coexistence criteria [Ref 16].
- **Logical function vs smart edge node (G-02, G-11).** Power liftgates commonly persist as edge ECUs with local motor drivers, pinch sensors and anti-pinch loops; only logic (height preference, latch policy) can fail over to a peer ZCU without duplicated power stages [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11.
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the receiving SWC must evaluate the return code [Ref 2]; SecOC is at PduR with CSM and a Freshness Manager [Ref 3]; Dcm handles OSI layers 5–7 [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Parked current (G-01), eFuse (G-09) and UDSonLIN gateway (G-10).** Superseded mA-class targets are replaced by <100 µA per 12 V ECU *(sourced OEM target)* measured with LV 124 E-19 after 2 h soak [Ref 14, G-01]. Every eFuse channel must be bound to wire gauge, inrush and I2t curve [G-09]. Where a door/tailgate DCU acts as commander to leaf responders, the ZCU routes DoIP/UDS to the DCU as diagnostic gateway [G-10].
- **Electrical, EMC, SOTIF and OTA scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 13]; LV 124 Part I is not an EMC standard [Ref 14]. ISO 21448:2022 SOTIF applies to sensor-based bump vs pinch inference *(assumption)* [Ref 18]. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback of pinch/height calibration [Ref 17].
- **Open calibration ledger.** OEM HARA/ASIL sign-off; strip <=50 N / bottom <=150 N force-bench calibration over 9–16 V and −30 °C to 80 °C; bump filter and nuisance-reversal counter thresholds; µA sleep allocation and kick wake duty; eFuse I2t vs wire gauge; LDF/NAD map and hierarchical UDSonLIN gateway; production DID/RID/DTC numbers; 24 V supply-code qualification; FMVSS 206 latch validation.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [classic platform overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_TR_Methodology R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) and [AUTOSAR_FO_EXP_SafetyOverview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
7. ISO. [ISO 17987-1 road vehicles — LIN](https://www.iso.org/standard/66365.html) (accessed 2026-12-26).
8. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (windows and roof panels only)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
9. eCFR. [49 CFR 571.118 — FMVSS No. 118, S1/S5 (window, partition and roof panel systems)](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).
10. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2.4 (9–16 V, −30 °C to 80 °C, tailgate <=50 N strip / <=150 N bottom, pause or reverse)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
11. NHTSA. [Legal interpretation: FMVSS No. 118 does not apply to power-operated liftgates; FMVSS No. 206 door locks and door retention applies](https://www.nhtsa.gov/interpretations/powerliftgate) (accessed 2026-12-26).
12. [QC/T 1210 draft technical text (anti-pinch scope includes window, sunroof, sliding door and tailgate systems; bump discrimination, 4.1.1)](http://222.190.96.178:8087/document/20211129/default/0cb11ab9bc76ca0eff7b8210acb81b57.pdf) (accessed 2026-12-26).
13. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
15. [ISO 26262 power-window anti-pinch case study (ASIL A for unintended closing, 99 % diagnostic coverage with CRC + counter)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) (accessed 2026-12-26).
16. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
17. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) (accessed 2026-12-26).
18. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).
