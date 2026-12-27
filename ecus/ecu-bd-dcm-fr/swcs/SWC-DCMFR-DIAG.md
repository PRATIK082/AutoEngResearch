# SWC-DCMFR-DIAG

**Parent ECU:** `ECU-BD-DCM-FR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md).

### 5.3 `SWC-DCMFR-DIAG` — CAN FD ↔ LIN Gateway and UDSonLIN Diagnostics

**Responsibility.** Route CAN FD signals and UDS requests to/from `ZCU-FR` and right-side LIN leaf NADs, supervise LIN schedule starvation, keep signed NVM coding/calibration, and gate protected writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 5, Ref 6].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDU and DoIP UDS"] --> PDUR["PduR and Dcm"]
  PDUR --> GATE["0x27 and 0x29 security gate"]
  GATE --> ROUTE["NAD and schedule router"]
  ROUTE --> LINIF["LinIf and LinTp 0x3C 0x3D"]
  LINIF --> LEAF["Right-side leaf LIN responders"]
  LEAF --> LINIF
  LINIF --> WDG["Schedule starvation supervisor"]
  WDG --> DEM["Dem and ECU-SY-SEC events"]
  NVM["NVM coding calibration and NAD table"] --> CRC["CRC and anti-rollback check"]
  CRC --> ROUTE
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms gateway runnable entry"] --> AUTH["Protected service authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| CRC["NVM coding and NAD table CRC valid"]
  CRC -->|"No"| SAFE["Safe coding, deny writes, Dem NVM DTC"]
  CRC -->|"Yes"| SEG["UDSonLIN segmentation fits 0x3C 0x3D"]
  SEG -->|"No"| SPLIT["Split into consecutive frames with classic checksum"]
  SEG -->|"Yes"| STARVE["LIN schedule starvation detected"]
  STARVE -->|"Yes"| LIMP["LIMP_GW, hold last confirmed latch and window state"]
  STARVE -->|"No"| ROUTE["Route frame and update Dem node status"]
```

#### 5.3.3 Interaction sequence (hierarchical UDSonLIN diagnostic write)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-FR" as ZCU
  participant "SWC-DCMFR-DIAG" as DIAG
  participant "Right-side leaf NAD" as LEAF
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  TST->>DIAG: "UDS 0x27 SecurityAccess or 0x29 Authentication"
  DIAG-->>TST: "Seed or authentication challenge"
  TST->>DIAG: "Key or certificate proof"
  DIAG->>LEAF: "UDSonLIN 0x3C segmented request via NAD"
  LEAF-->>DIAG: "UDS 0x3D response with classic checksum"
  DIAG->>DEM: "Dem_SetEventStatus UDSonLIN result"
  DIAG-->>TST: "Positive response or negative 0x33 on auth failure"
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

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: CAN FD I-PDUs, DoIP/UDS frames, LIN frames, NVM coding, authentication proofs. Outputs: LIN signal/diagnostic frames, `DoorStatus`, Dem/security events. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NAD table, LDF schedule slots, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: schedule starvation, NAD collision, checksum error, authentication bypass attempt, NVM CRC failure -> `LIMP_GW`, deny writes, hold last confirmed latch/window state, `B2210-07` / `U0140` *(illustrative)*.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch threshold breach during close | Dual-channel current + Hall plausibility and independent hardware comparator | H-bridge cut-off and reversal within FHTI | `B2210-11` | `0x19`, `0x31` anti-pinch learn | `REQ-DCMFR-FN-001`, `REQ-DCMFR-SF-002` |
| Hall stuck, no edges or implausible speed | Edge-rate monitor vs current and power | Park motor off, inhibit auto-up and global close | `B2210-12` | `0x19`, `0x22`, `0x31` normalisation | `REQ-BODY-WIN-007`, `REQ-DCMFR-SF-003` |
| Latch primary/secondary contradiction | 20 ms debounce and state plausibility | Report `AJAR_UNKNOWN`, veto lock | `B2210-01` | `0x19`, `0x22` | `REQ-DCMFR-FN-002` |
| Lock actuator stall or overcurrent | Bounded 350 ms timer and current cut-off | De-energise actuator, keep manual latch access | `B2210-02` | `0x19`, `0x14` | `REQ-BODY-DOOR-009` |
| Supply below valid sensing window | ADC supply monitor and LV 124 profile | Inhibit auto-up, park motor, set supply DTC | `B2210-05` | `0x19`, `0x22` | `REQ-BODY-WIN-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate | `REQ-DCMFR-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | `LIMP_GW`, hold last confirmed door state | `B2210-07`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMFR-DI-002` |
| NVM coding or calibration CRC invalid | Double-buffer CRC and anti-rollback counter | Safe coding, inhibit auto-up and writes | `B2210-05` | `0x31` restore calibration | `REQ-DCMFR-CF-001` |

---

## Reality Cross-Check

- **Door DCUs persist as metal or I/O-island edge nodes.** Public Tier-1 and silicon literature shows 2-DCU / 4-DCU and front-drives-rear topologies with 32-bit MCUs, LIN/CAN and integrated door-zone ICs; smart window-lift edge nodes can carry their own local MCU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 15, Ref 16]. Therefore `ECU-BD-DCM-FR` is a logical function allocated to `ZCU-FR` plus a front-right edge I/O island, not a pure ZCU software partition, and `ZCU-FR` is not necessarily the sole LIN master to every leaf NAD (G-10).
- **Anti-pinch regulation is performance-based, not an ASIL assignment.** UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 require reversal before 100 N in the 4–200 mm zone with >= 50 mm more open; FMVSS 118 S5.1/S5.2 requires reversal before 100 N or rod contact and opening to initial position, >= 125 mm more open, or 200 mm rod clearance; QC/T 1210-2024 adds 9–16 V, −30 °C to +80 °C and road-bump discrimination [Ref 9, Ref 10, Ref 11, Ref 13]. Published power-window HARA literature rates "avoid unintended closing" at ASIL A [Ref 12], so the catalogue ASIL-B on `ECU-BD-DCM-FR` is *(illustrative)* and must be confirmed by OEM HARA (G-03).
- **µA quiescent budget vs 01c mA allocation.** TI low-Iq guidance and several OEMs target < 100 uA per 12 V ECU [Ref 14], while LV 124 E-19 states <= 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable Terminal 30 supply [Ref 18]. The 01c < 1–2 mA per-module assumption cannot be treated as compliant without an OEM closed-circuit exemption; verify with E-19 after 2 h soak and with periodic wake polling enabled (G-01).
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE and treats the communication stack as a QM black channel, so the receiving SWC must evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5].
- **ISO 21448:2022 SOTIF for bump-vs-pinch inference.** Unintended closing or missed reversal caused by road-bump misclassification, temperature/ageing drift or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Confirm OEM HARA ASIL A vs B and FHTI from 100 N / 4–200 mm bench traces; current/Hall/pinch thresholds with temperature and ageing compensation; bump-vs-pinch discrimination over −30 °C to +80 °C; reversal travel by market; eFuse trip curves and LV 124 E-22 output class; E-19 exemption vs µA budget; LDF slots, NAD assignments and front-drives-rear commander ownership; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification; rail voltage validity threshold for anti-pinch.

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
9. UNECE. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [GB 11552-2009 interior fittings and anti-pinch](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
10. UNECE / eCFR. [49 CFR 571.118 — FMVSS No. 118 power-operated window, partition and roof panel systems](https://www.law.cornell.edu/cfr/text/49/571.118) (accessed 2026-12-26).
11. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
12. IJSART. [Power window ISO 26262 safety case study (ASIL A unintended closing)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf); Microchip. [AVR480 anti-pinch system for electrical window application note](https://ww1.microchip.com/downloads/en/Appnotes/doc7559.pdf) (accessed 2026-12-26).
13. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
14. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
15. Aumovio. [Door control units product architecture (2-DCU / 4-DCU)](http://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/door-control-units.html); TI. [Automotive Door Electronics Architectures SBA A761A](https://www.ti.com/lit/ab/sbaa761a/sbaa761a.pdf) (accessed 2026-12-26).
16. STMicroelectronics. [Automotive solutions for body and convenience (door-zone ICs)](https://www.st.com/resource/en/brochure/st12623_brautobc0818_ep_web.pdf) (accessed 2026-12-26).
17. UNECE / ISO/SAE. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
18. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
