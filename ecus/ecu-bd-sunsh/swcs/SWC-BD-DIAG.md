# SWC-BD-DIAG

**Parent ECU:** `ECU-BD-SUNSH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

### 5.4 `SWC-BD-DIAG` — Diagnostics, Anti-Pinch Calibration and Variant Gateway

**Responsibility.** Expose UDS services on the `ZCU-FL` diagnostic path, gateway UDSonLIN to the roof motor node, manage DTC snapshots and authenticated anti-pinch calibration/variant coding [Ref 10, Ref 11, Ref 18].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TST["Authorised tester DoIP and CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> GW["LIN UDSonLIN gateway 0x3C and 0x3D"]
  GW --> NODE["Roof motor LIN responder"]
  DCM --> CAL["Anti-pinch calibration and variant manager"]
  NVM["NvM CRC double buffer"] --> CAL
  CAL --> PINCH["SWC-BD-SUNSH-PINCH thresholds"]
  CAL --> DRIVE["SWC-BD-SUNSH-DRIVE Hall map"]
  DEM["Dem events and snapshots"] --> DCM
  PINCH --> DEM
  DRIVE --> DEM
  COORD["SWC-BD-SUNSH-COORD"] --> DEM
```

Traces: `REQ-SUNSH-DI-001`, `REQ-SUNSH-DI-002`, `REQ-SUNSH-CF-001`, `REQ-SUNSH-SE-002`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Diagnostic request received"] --> SESS["Diagnostic session active and S3Server OK"]
  SESS -->|"No"| IGNORE["Ignore and hold safe coding"]
  SESS -->|"Yes"| PROT["Protected service 0x2E or 0x31 or 0x10 extended"]
  PROT -->|"No"| READ["Serve 0x22 0x19 0x14 within configured gates"]
  PROT -->|"Yes"| GATE["0x27 SecurityAccess or 0x29 Authentication passed"]
  GATE -->|"No"| NRC["NRC 0x33 or 0x34 and security event"]
  GATE -->|"Yes"| LIMIT["Threshold inside 100 N and reversal envelope"]
  LIMIT -->|"No"| REJECT["Reject write, keep last valid NVM dataset"]
  LIMIT -->|"Yes"| CRC["Calibration CRC and range check"]
  CRC -->|"No"| REJECT
  CRC -->|"Yes"| COMMIT["Double-buffer commit and Dem clear if requested"]
  READ --> END["Response to tester"]
  REJECT --> END
  NRC --> END
  COMMIT --> END
```

Traces: `REQ-SUNSH-SE-002`, `REQ-SUNSH-DI-001`, `REQ-SUNSH-CF-001`; limit check enforces [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5].

#### 5.4.3 Interaction sequence (gated anti-pinch calibration and EOL witness)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "SWC-BD-DIAG" as DIAG
  participant "Dcm and Dem" as DCM
  participant "NvM" as NVM
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  TST->>DCM: "UDS 0x29 Authentication or 0x27 SecurityAccess"
  DCM-->>TST: "Authentication granted"
  TST->>DIAG: "0x2E write anti-pinch threshold and reversal travel"
  DIAG->>DIAG: "Enforce 100 N 4 to 200 mm envelope and CRC"
  DIAG->>NVM: "Double-buffer write with CRC"
  DIAG->>PINCH: "Activate validated calibration"
  TST->>DIAG: "0x31 RoutineControl pinch self-test and rod witness"
  DIAG-->>TST: "Routine result with measured reversal travel"
  TST->>DCM: "0x19 ReadDTCInformation"
  DCM-->>TST: "DTC and snapshot voltage temperature Hall position"
```

Traces: `REQ-SUNSH-DI-001`, `REQ-SUNSH-DI-003`, `REQ-SUNSH-SE-002`.

#### 5.4.4 State machine

```mermaid
stateDiagram-v2
  state "DIAG_DEFAULT" as DIAG_DEFAULT
  state "EXTENDED_SESSION" as EXTENDED_SESSION
  state "AUTH_PENDING" as AUTH_PENDING
  state "CAL_WRITE" as CAL_WRITE
  state "LIN_GATEWAY" as LIN_GATEWAY
  state "SAFE_CODING" as SAFE_CODING
  [*] --> DIAG_DEFAULT
  DIAG_DEFAULT --> EXTENDED_SESSION: "0x10 extendedDiagnosticSession"
  EXTENDED_SESSION --> AUTH_PENDING: "Protected service requested"
  AUTH_PENDING --> CAL_WRITE: "0x27 or 0x29 passed"
  AUTH_PENDING --> DIAG_DEFAULT: "Auth failed and NRC sent"
  CAL_WRITE --> DIAG_DEFAULT: "Envelope CRC OK and double-buffer committed"
  CAL_WRITE --> SAFE_CODING: "Envelope or CRC invalid, keep last valid dataset"
  SAFE_CODING --> DIAG_DEFAULT: "0x14 clear or 0x31 restore calibration"
  EXTENDED_SESSION --> LIN_GATEWAY: "UDSonLIN target NAD"
  LIN_GATEWAY --> DIAG_DEFAULT: "0x3C and 0x3D exchange complete"
```

Traces: `REQ-SUNSH-DI-002`, `REQ-SUNSH-CF-001`, `REQ-SUNSH-SE-002`.

#### 5.4.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Dcm indications, `Dem` event status, `NvM` read/write results, `FiM` inhibition state, `E2EXf`/`SecOC` counters. |
| **Outputs** | UDS responses, UDSonLIN `0x3C`/`0x3D` frames, anti-pinch calibration datasets, variant coding, `Dem` snapshots. |
| **Scheduling** | Event-triggered on diagnostic receive + 10 ms gateway poll; Dcm handles OSI layers 5–7 with PduR handling network transport [Ref 10, Ref 11]. |
| **Calibration** | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)*, NAD/LDF from D4 topology, CRC-protected calibration sets *(assumption)* [Ref 12, Ref 13]. |
| **Failure modes / DTC / UDS** | NVM CRC invalid `B2226-14` *(illustrative)*; LIN schedule starvation `B2226-22` *(illustrative)*; unauthorised write attempt `B2226-23` *(illustrative)*; services `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`, `0x27`, `0x29` [Ref 10, Ref 11, Ref 18]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init, no dynamic allocation */
#define SUNSH_ENABLE_OK        UINT16_C(0xA55Cu)
#define SUNSH_ENABLE_INVERSE   UINT16_C(0x5AA3u)
#define SUNSH_ZONE_MIN_MM      UINT16_C(4u)     /* normative 4 to 200 mm [Ref 1..5] */
#define SUNSH_ZONE_MAX_MM      UINT16_C(200u)
#define SUNSH_PINCH_FORCE_MAX_N UINT16_C(100u)  /* normative squeeze limit [Ref 1..5] */

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint16_t position_mm;
    uint8_t  strip_ok;
    uint8_t  current_ok;
    uint8_t  hall_ok;
    uint8_t  e2e_ok;
    uint8_t  bump_rejected;
    uint32_t estimated_force_n;
} Sunsh_AntiPinchWordType;

static Sunsh_AntiPinchWordType g_sunsh_pinch = {
    SUNSH_ENABLE_OK, SUNSH_ENABLE_INVERSE, 0u,
    0u, 0u, 0u, 0u, 0u, 0u
};

uint8_t Sunsh_IsCloseAllowed(const Sunsh_AntiPinchWordType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SUNSH_ENABLE_OK) &&
        (p->inverse == SUNSH_ENABLE_INVERSE) &&
        (p->strip_ok == 1u) && (p->current_ok == 1u) &&
        (p->hall_ok == 1u) && (p->e2e_ok == 1u) &&
        (p->estimated_force_n < SUNSH_PINCH_FORCE_MAX_N)) {
        if ((p->position_mm < SUNSH_ZONE_MIN_MM) ||
            (p->position_mm > SUNSH_ZONE_MAX_MM) ||
            (p->bump_rejected == 0u)) {
            ret = 1u;
        }
        /* Inside the 4 to 200 mm zone with a non-bump force rise:
           issue hardware comparator cut-off and ReverseCmd. */
    }
    /* On any sensor E2E or plausibility failure: H-bridge safe-off,
       call Dem_SetEventStatus and inhibit one-touch auto-close. */
    return ret;
}
```

Traces: `REQ-SUNSH-SF-002`, `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Obstacle pinch in 4–200 mm zone | Pinch strip, current rise, Hall deceleration | Hardware comparator cut-off and reverse ≥50 mm / ≥125 mm / initial position / 200 mm rod clearance | `B2226-13` | `0x19`, `0x14`, `0x31` witness | `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002` |
| Pinch strip open / short | Strip continuity and off-state monitor | One-touch auto-close inhibited, H-bridge safe-off on fault | `B2226-11`, `B2226-12` | `0x19`, `0x31` self-test | `REQ-SUNSH-FN-003` |
| Motor open / short / stall / thermal | Current sense, comparator, die temperature | PWM derate then hardware cut-off | `B2226-01`..`04` | `0x19`, `0x22` temperature DID | `REQ-SUNSH-EN-003` |
| Hall no-progress / end-stop invalid | Hall pulse vs PWM duty plausibility | Stop motion, end-stop relearn required | `B2226-05` | `0x31` end-stop learn | `REQ-SUNSH-FN-003` |
| SecOC replay / MAC mismatch / E2E failure | Freshness counter + MAC at PduR, E2EXf status at RTE | Reject PDU, hold stopped | `U0100`, `B2226-23` | `0x19`, `0x27`/`0x29` gate | `REQ-SUNSH-SE-001` |
| SOME/IP or LIN timeout / watchdog reset | Sequence counter, SD TTL, SBC watchdog | Hold stopped/open, comfort shed | `U0140`, `B2226-22` | `0x19`, `0x22` | `REQ-SUNSH-IF-003` |
| Anti-pinch or variant NVM CRC invalid | Double-buffered NVM CRC at init and on write | Safe coding, H-bridge off, no auto-close | `B2226-14` | `0x31` restore, `0x2E` gated write | `REQ-SUNSH-CF-001`, `REQ-SUNSH-SE-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** `ECU-BD-SUNSH` is one canonical ID in the 153-entry catalogue, but production roof mechatronics keeps the H-bridge, Hall, current sense and pinch strip inside a local roof motor node or adjacent `ZCU-FL` power stage; `ZCU-FL` owns command arbitration and LIN/UDS gateway [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 and G-02, G-11. High-current roof power cannot be host-swapped to a peer ZCU at runtime without duplicated power stages.
- **FMVSS 118 / UN R21 / GB 11552 applicability nuance.** FMVSS No. 118 (49 CFR 571.118 S5.1) legally addresses power-operated *windows, partitions, and roof panels*; UN R21 para 5.8.3.1.1 names the sliding roof leading edge and tilting roof trailing edge; a fabric-only sunshade may be outside the strict statutory text, so this dossier applies the 100 N / 4–200 mm anti-pinch envelope as an OEM design target and market-configured requirement, anchored normatively in QC/T 1210-2024 para 4.2.2 for sunroof anti-pinch and in UN R21 / GB 11552 / FMVSS 118 where the shade is part of a power-operated roof panel [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. NHTSA's interpretation that FMVSS 118 does **not** apply to power-operated liftgates is relevant to sibling `ECU-BD-PTG`, not to the shade/roof loop [Ref 24].
- **Normative vs illustrative numbers.** 100 N squeeze limit, 4–200 mm opening zone, reversal options (≥50 mm / initial position / ≥125 mm / 200 mm rod clearance), FMVSS 118 S8.1 rod stiffness (≥65 N/mm for ≤25 mm, ≥20 N/mm for >25 mm), UN R21 / GB 11552 test rod 10 ± 0.5 N/mm, QC/T 1210-2024 9–16 V and −30 °C to +80 °C, and LIN 250 µs–5 ms wake pulse / ≤20 kbit/s / 8 data bytes are normative [Ref 1..5, Ref 12, Ref 13]. Cut-off ≤20 ms, reversal command ≤100 ms, 5 ms/10 ms task periods, 110 °C/125 °C thermal thresholds, 20–100 ms LIN slots, 150 ms LIN timeout and all `B2226-*` DTC hex codes are *(illustrative)* / *(assumption)* pending bench traces. Parked-current <100 µA per 12 V ECU is a *sourced OEM target*, not a regulation [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3.
- **ASIL honesty (G-03).** Catalogue lists `QM` *(ASIL-B if trap hazard)*; published power-window HARA literature yields **ASIL A** for "avoid unintended closing" [Ref 14], and UN R21 / FMVSS 118 are performance regulations rather than ASIL assignments. OEM HARA must fix the ASIL and FTTI from measured 100 N / 4–200 mm traces, and ISO 26262-9:2018 Clause 5.4.9 / Table 1 freedom-from-interference must be demonstrated between ASIL reversal runnables and QM comfort runnables [Ref 22].
- **UDS service-number and AUTOSAR mechanism precision.** `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 11]; `0x3C`/`0x3D` diagnostic LIN frames always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 12, Ref 13]; RTE-invoked E2EXf requires the receiving SWC to evaluate the check return code [Ref 9], and SecOC integrates at PduR with CSM and a Freshness Manager [Ref 10]. ISO 16750-2 excludes EMC [Ref 15], so CISPR 25 / ISO 11452 / UN R10 are separate qualifications.
- **ISO 21448:2022 SOTIF for sunshade sensor inference.** Unintended closing or missed reversal from road-bump misclassification, glass-film fouling or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Complete OEM HARA/ASIL and FTTI; calibrate current/Hall/pinch-strip thresholds and temperature/ageing compensation over 9–16 V and −30 °C to +80 °C; run 10 ± 0.5 N/mm and FMVSS 118 S8.1 rod tests for force and reversal travel; confirm manual-close vs full-inhibit limp policy under strip fault; allocate µA-class parked current and resolve the mA-class 01c ZCU conflict (G-01); fix LIN NAD/LDF and UDSonLIN routing hierarchy (G-10); prove safe state under ZCU reset, eFuse trip and Ethernet loss (G-11); set production DID/RID/DTC numbers and `0x29` authentication levels.

---

## References

1. UNECE / EUR-Lex. [UN Regulation No. 21, para 5.8.3 auto-reversing devices](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) — reversal before 100 N in the 200 mm to 4 mm opening, ≥50 mm more open / initial position / 200 mm rod clearance, test rod 10 ± 0.5 N/mm (accessed 2026-12-26).
2. GB 11552-2009. [Interior fittings — electric window, sliding roof and tilting roof anti-pinch requirements](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) — para 4.8.3.1 (accessed 2026-12-26).
3. NHTSA / Cornell LII. [49 CFR 571.118 — FMVSS No. 118, power-operated window, partition, and roof panel systems](https://www.law.cornell.edu/cfr/text/49/571.118) — S5.1 (stop and reverse before 100 N on semi-rigid rod or before contacting test rod), S5.2 (initial position, ≥125 mm more open or 200 mm rod clearance), S8.1 (rods 4–200 mm; ≥65 N/mm for ≤25 mm, ≥20 N/mm for >25 mm) (accessed 2026-12-26).
4. UNECE / EUR-Lex. [UN R21 consolidated text mirror](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
5. QC/T 1210-2024. [Automotive power-operated door, window, sunroof and tailgate technical requirements](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) — paras 4.1 (9–16 V, −30 °C to 80 °C), 4.2.2 (sunroof ≤100 N in 4–200 mm, bump-vs-pinch discrimination) (accessed 2026-12-26).
6. Microchip. [AVR480 anti-pinch application note](https://ww1.microchip.com/downloads/en/Appnotes/doc7559.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR CP R26-11 release](https://www.autosar.org/standards/classic-platform/r26-11/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — RTE-invoked E2E Transformer treats the communication stack as a QM black channel (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) (`0x27` SecurityAccess vs `0x29` Authentication), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [ISO 13400 — DoIP](https://www.iso.org/standard/78177.html) (accessed 2026-12-26).
12. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN 2.2A mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) (accessed 2026-12-26).
13. ISO / TI. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html), [TI LIN protocol SLLA383](https://www.ti.com/lit/pdf/slla383) and [UDSonLIN diagnostic transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
14. IJSART. [ISO 26262 power-window HARA case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) — ASIL A for "avoid unintended closing", CRC + counter on CAN requests giving 99 % diagnostic coverage (accessed 2026-12-26).
15. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of ISO 16750-2:2023 clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
16. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I (12 V), E-01..E-23](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
17. TI. [Low quiescent-current automotive design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [low-IQ LDO portfolio SPRT821A](https://www.ti.com/lit/po/sprt821a/sprt821a.pdf) and [PAAT smart eFuse switch SLVAFN1](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571) (accessed 2026-12-26).
18. ISO/SAE / UNECE. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/sites/default/files/2023-04/R155r1e.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
19. NHTSA. [NHTSA interpretation on power liftgates and FMVSS No. 118](https://www.nhtsa.gov/interpretations/powerliftgate) (accessed 2026-12-26).
20. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1)](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — Product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
21. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
22. UNECE. [UN R156 01 series — Software updates and software update management systems (in force 2026-06-04)](https://unece.org/sites/default/files/2024-06/R156r1e.pdf) (accessed 2026-12-26).
23. TI / Infineon. [TI host reverse wakeup nano-IQ note SSZT218](https://www.ti.com/lit/ta/sszt218/sszt218.pdf) and [Infineon PROFET Wire Guard 12 V automotive eFuse](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body window-control function baseline](../../02-domains/body/03-functions/window-control.md) · [BCM sibling dossier](./ecu-bd-bcm.md) · [Kick sibling dossier](./ecu-bd-kick.md).
