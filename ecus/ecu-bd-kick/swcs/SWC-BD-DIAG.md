# SWC-BD-DIAG

**Parent ECU:** `ECU-BD-KICK`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

### 5.4 `SWC-BD-DIAG` — Diagnostics, Calibration and Variant Gateway

**Responsibility.** Expose UDS services on the `ZCU-RR` diagnostic path, gateway UDSonLIN to the electrode sensor node, manage DTC snapshots and authenticated calibration/variant coding. Interface: `Dcm`/`Dem`/`NvM`/`FiM` BSW services and `E2EXf`/`SecOC` status aggregation [Ref 11, Ref 12].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TST["Authorised tester DoIP and CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> GW["LIN UDSonLIN gateway 0x3C and 0x3D"]
  GW --> SLV["Bumper electrode LIN responder"]
  DCM --> CAL["Calibration and variant manager"]
  NVM["NvM CRC double buffer"] --> CAL
  CAL --> DSP["Gesture calibration to SWC-BD-KICK-DSP"]
  CAL --> AUTHG["Coding to SWC-BD-KICK-AUTH-GATE"]
  DEM["Dem events and snapshots"] --> DCM
  DSP --> DEM
  AUTHG --> DEM
  WAKE["SWC-BD-WAKE"] --> DEM
```

Traces: `REQ-KICK-DI-001`, `REQ-KICK-DI-002`, `REQ-KICK-CF-001`, `REQ-KICK-SE-003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Diagnostic request received"] --> SESS["Diagnostic session active and S3Server OK"]
  SESS -->|"No"| IGNORE["Ignore and hold safe coding, no output"]
  SESS -->|"Yes"| PROT["Protected service 0x2E or 0x31 or 0x10 extended"]
  PROT -->|"No"| READ["Serve 0x22 0x19 0x14 within configured gates"]
  PROT -->|"Yes"| GATE["0x27 SecurityAccess or 0x29 Authentication passed"]
  GATE -->|"No"| NRC["NRC 0x33 or 0x34 and security event"]
  GATE -->|"Yes"| CRC["Candidate calibration CRC and range check"]
  CRC -->|"No"| REJECT["Reject write, keep last valid NVM dataset"]
  CRC -->|"Yes"| COMMIT["Double-buffer commit, Dem clear if requested"]
  READ --> END["Response to tester"]
  REJECT --> END
  NRC --> END
  COMMIT --> END
```

Traces: `REQ-KICK-SE-003`, `REQ-KICK-DI-001`, `REQ-KICK-CF-001`; NRC codes *(illustrative)* [Ref 11].

#### 5.4.3 Interaction sequence (gated calibration write and snapshot read)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "SWC-BD-DIAG" as DIAG
  participant "Dcm and Dem" as DCM
  participant "NvM" as NVM
  participant "SWC-BD-KICK-DSP" as DSP
  TST->>DCM: "UDS 0x29 Authentication or 0x27 SecurityAccess"
  DCM-->>TST: "Authentication granted"
  TST->>DIAG: "0x2E write gesture threshold dataset"
  DIAG->>DIAG: "CRC range and variant check"
  DIAG->>NVM: "Double-buffer write with CRC"
  DIAG->>DSP: "Activate validated calibration"
  TST->>DCM: "0x19 ReadDTCInformation"
  DCM-->>TST: "DTC and snapshot voltage temperature range"
```

Traces: `REQ-KICK-DI-001`, `REQ-KICK-DI-003`, `REQ-KICK-SE-003`.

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
  CAL_WRITE --> DIAG_DEFAULT: "CRC OK and double-buffer committed"
  CAL_WRITE --> SAFE_CODING: "CRC invalid, keep last valid dataset"
  SAFE_CODING --> DIAG_DEFAULT: "0x14 clear or 0x31 restore calibration"
  EXTENDED_SESSION --> LIN_GATEWAY: "UDSonLIN target NAD"
  LIN_GATEWAY --> DIAG_DEFAULT: "0x3C and 0x3D exchange complete"
```

Traces: `REQ-KICK-DI-002`, `REQ-KICK-CF-001`, `REQ-KICK-SE-003`.

#### 5.4.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Dcm indications, `Dem` event status, `NvM` read/write results, `FiM` inhibition state, `SecOC`/`E2EXf` counters. |
| **Outputs** | UDS responses, UDSonLIN `0x3C`/`0x3D` frames, calibration datasets, variant coding, `Dem` snapshots. |
| **Scheduling** | Event-triggered on diagnostic receive + 10 ms gateway poll; Dcm handles OSI layers 5–7 with PduR transport [Ref 11, Ref 12]. |
| **Calibration** | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)*, NAD table and LDF from D4 topology, CRC-protected calibration sets *(assumption)* [Ref 13, Ref 15]. |
| **Failure modes / DTC / UDS** | NVM CRC invalid `B2224-05` *(illustrative)*; LIN schedule starvation `B2224-07` *(illustrative)*; unauthorised write attempt `B2224-43` *(illustrative)*; services `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`, `0x27`, `0x29` [Ref 11, Ref 12, Ref 23]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init, no dynamic allocation */
#define KICK_AUTH_OK        UINT16_C(0xA55Cu)
#define KICK_AUTH_INVERSE   UINT16_C(0x5AA3u)
#define KICK_MAX_RANGE_CM   UINT16_C(120u) /* (illustrative) rear proximity zone */

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint16_t range_cm;
    uint8_t  sts_ok;
    uint8_t  cir_ok;
    uint8_t  secoc_ok;
    uint8_t  e2e_ok;
    uint8_t  vehicle_idle;
    uint32_t freshness;
} Kick_AuthWordType;

static Kick_AuthWordType g_kick_auth = {
    KICK_AUTH_OK, KICK_AUTH_INVERSE, KICK_MAX_RANGE_CM,
    0u, 0u, 0u, 0u, 0u, 0u
};

uint8_t Kick_IsGrantValid(const Kick_AuthWordType *p, uint32_t rx_freshness)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == KICK_AUTH_OK) &&
        (p->inverse == KICK_AUTH_INVERSE) &&
        (p->range_cm <= KICK_MAX_RANGE_CM) &&
        (p->sts_ok == 1u) && (p->cir_ok == 1u) &&
        (p->secoc_ok == 1u) && (p->e2e_ok == 1u) &&
        (p->vehicle_idle == 1u) &&
        (rx_freshness > p->freshness)) {
        ret = 1u;
    }
    /* On any failed range, STS/CIR, SecOC or E2E check: hold DENIED,
       call Dem_SetEventStatus and never assert TailgateOpenReq. */
    return ret;
}
```

Traces: `REQ-KICK-SF-002`, `REQ-KICK-SE-001`, `REQ-KICK-SE-002`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Electrode open / short to ground or battery | Off-state capacitance and ADC range comparator | `KickGesture = INVALID`, manual switch retained | `B2224-01`, `B2224-02`, `B2224-03` | `0x19`, `0x14`, `0x31` self-test | `REQ-KICK-FN-003` |
| Calibration or variant CRC invalid | Double-buffered NVM CRC at init and on write | `CODING_OFF`, no kick output | `B2224-05` | `0x31` restore, `0x2E` gated write | `REQ-KICK-CF-001` |
| LF/UWB relay or HRP distance-reduction attempt | UWB range bound, STS integrity, CIR plausibility | `DENIED`, security event to `ECU-SY-SEC` | `B2224-41` | `0x19`, `0x27`/`0x29` gate | `REQ-KICK-SE-001` |
| SecOC replay / MAC mismatch / E2E failure | Freshness counter + MAC at PduR, E2EXf status at RTE | Reject PDU, `DENIED` | `B2224-42`, `U0100` | `0x19` snapshot | `REQ-KICK-SE-002` |
| PEPS `KeyAuthSta` timeout or SBC watchdog expiry | Sequence counter, SD TTL, independent watchdog | `DENIED`, no spurious command | `U0140`, `B2224-12` | `0x19`, `0x22` | `REQ-KICK-SF-003` |
| LIN schedule starvation / NAD collision | Commander schedule watchdog | `SLEEP_ARMED`, hold last confirmed state | `B2224-07` | UDSonLIN `0x3C`/`0x3D` | `REQ-KICK-DI-002` |
| Wet-film / wash / motion false trigger | Signature envelope + speed/PARK veto | `Gesture INVALID`, no wake storm | `B2224-11` | `0x19`, `0x22` wake counters | `REQ-KICK-PT-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-KICK` as one canonical entry with `LIN`, `QM`, `ZCU-RR`, but production power liftgate modules commonly integrate the kick/radar sensor interface into the rear module or a dedicated LIN sensor slave; `ZCU-RR` owns LIN master, wake coordination and authorisation gate, while `ECU-BD-PTG` owns the spindle drive and pinch strips [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 and G-02, G-10.
- **UN R116 UWB relay attack resistance — scope precision.** UN R116 Part IV / UN R162 govern immobiliser type approval, while UN R116 paragraph 1.9 explicitly excludes radio transmission frequencies [Ref 6, Ref 7]. Amendment 10 adds close-proximity / digital-key provisions, but UWB distance bounding (IEEE 802.15.4z STS + DS-TWR, CIR plausibility) is fundamentally an ISO/SAE 21434 TARA countermeasure against LF relay and HRP UWB distance-reduction ("ghost peak") attacks [Ref 5, Ref 6, Ref 20]. This dossier therefore applies UWB relay resistance to kick-to-open without claiming UN R116 radio approval for the kick sensor itself.
- **Normative vs illustrative limits.** Rear UWB zone 120 cm, 5 ms/10 ms task periods, 2 s gesture-to-command, 20–100 ms LIN slots, 150 ms LIN timeout, 2–5 s sleep delay and all `B2224-*` DTC hex codes are *(illustrative)* / *(assumption)*; the LIN 250 µs–5 ms wake pulse and 1–20 kbit/s / 8-byte frame limits are normative [Ref 13]. Parked-current <100 µA per 12 V ECU is a *sourced OEM target* from [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, not a regulation.
- **FMVSS 118 scope for the downstream actuator.** NHTSA explicitly interprets that FMVSS No. 118 does **not** apply to power-operated liftgates [Ref 25]; tailgate anti-pinch limits (≤50 N pinch-strip zone, ≤150 N bottom zone) instead come from QC/T 1210-2024 para 4.2.4 [Ref 19]. `ECU-BD-KICK` must never relax the upstream `ECU-BD-PTG` pinch loop, and this dossier does **not** claim FMVSS 118 conformance for kick-to-open.
- **FFI and QM-to-ASIL boundary.** `ECU-BD-KICK` is QM while `ECU-BD-PTG` carries ASIL-B *(illustrative)* anti-pinch. ISO 26262-9:2018 Clause 5.4.9 / Table 1 coexistence criteria must be shown between the QM gesture runnables and the ASIL motor/pinch task; E2E + SecOC + dual-inverted `KickAuth` are the specified mechanisms, not a substitute for an OEM HARA/FFI sign-off [Ref 22].
- **UDS service-number correction and AUTOSAR mechanism precision.** `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 11]; `0x3C`/`0x3D` diagnostic LIN frames always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 13, Ref 15]; RTE-invoked E2EXf requires the receiving SWC to evaluate the check return code, and SecOC integrates at PduR with CSM and a Freshness Manager [Ref 9, Ref 10].
- **Open calibration ledger.** Complete OEM TARA for UWB relay/ghost-peak attack feasibility and anchor count; set rear proximity zone and CIR plausibility margins; fix electrode baseline, wet/wash discrimination and −30 °C to +80 °C drift compensation; measure LV 124 E-19 parked current against the µA-class target; resolve mA-class 01c ZCU allocation conflict (G-01); fix LIN NAD/LDF/wake-source ownership (G-10); confirm manual switch and mechanical key fallback under ZCU reset (G-11); set production DID/RID/DTC numbers and `0x29` authentication levels.

---

## References

1. AUTOSAR. [AUTOSAR CP R26-11 release](https://www.autosar.org/standards/classic-platform/r26-11/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. IEEE SA. [IEEE 802.15.4z-2020 — Enhanced UWB PHY and Associated Ranging Techniques](https://standards.ieee.org/ieee/802.15.4z/10230/) and [IEEE 802.15 TG4z scope](https://www.ieee802.org/15/pub/TG4z.html) (accessed 2026-12-26).
4. Keysight. [UWB PEPS functional test solution 5992-1964](https://www.keysight.com/us/en/assets/7018-05519/brochures/5992-1964.pdf) — LF/RKE relay attack up to 100 m, UWB >500 MHz bandwidth and <2 ns pulses, ≈±2 mm TOF accuracy (accessed 2026-12-26).
5. European Patent Office. [EP2800068 A2, relay attack prevention for PEPS using UWB](https://data.epo.org/publication-server/rest/v1.2/publication-dates/20141105/patents/EP2800068NWA2/document.pdf) (accessed 2026-12-26).
6. IEEE. [Enhancing Security of HRP UWB Ranging System (2024)](https://ieeexplore.ieee.org/document/10663712) — physical-layer distance-reduction ("ghost peak") attacks and 98.34 % average outdoor LOS detection rate with a dedicated countermeasure (accessed 2026-12-26).
7. UNECE. [UN Regulation No. 116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), [R116 Amendment 10 (digital-key / close-proximity provisions)](https://unece.org/sites/default/files/2023-02/R116am10e.pdf) and [R116 Amendment 6 (para 1.9 radio-frequency exclusion)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2019/E-ECE-324-Rev.2-Add.115-Amend.6.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) — DataToAuthenticator, SecuredPDU, Freshness Manager (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) (`0x27` SecurityAccess vs `0x29` Authentication) and [ISO 13400 — DoIP](https://www.iso.org/standard/78177.html) (accessed 2026-12-26).
12. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN diagnostic transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
13. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN 2.2A mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) (accessed 2026-12-26).
14. ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
15. TI. [LIN protocol overview SLLA383](https://www.ti.com/lit/pdf/slla383) (accessed 2026-12-26).
16. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of ISO 16750-2:2023 clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
17. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I (12 V), E-01..E-23](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
18. TI. [Low quiescent-current automotive design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [low-IQ LDO portfolio SPRT821A](https://www.ti.com/lit/po/sprt821a/sprt821a.pdf) and [PAAT smart eFuse switch SLVAFN1](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571) (accessed 2026-12-26).
19. QC/T 1210-2024. [Automotive power-operated door, window, sunroof and tailgate technical requirements](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) — paras 4.1 (9–16 V, −30 °C to 80 °C) and 4.2.4 (tailgate ≤50 N strip, ≤150 N bottom) (accessed 2026-12-26).
20. ISO/SAE. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html); UNECE [UN R155](https://unece.org/sites/default/files/2023-04/R155r1e.pdf) and [Transport Canada immobiliser and UN R97/R116/R162 equivalence background](https://tc.canada.ca/en/corporate-services/consultations/updating-canada-s-theft-protection-options-new-vehicles/background-vehicle-immobilizers) (accessed 2026-12-26).
21. IJSART. [ISO 26262 power-window HARA case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) — ASIL A for "avoid unintended closing" (accessed 2026-12-26).
22. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1)](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
23. UNECE. [UN R156 01 series — Software updates and software update management systems (in force 2026-06-04)](https://unece.org/sites/default/files/2024-06/R156r1e.pdf) (accessed 2026-12-26).
24. EUR-Lex / UNECE. [UN Regulation No. 21, para 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [GB 11552-2009, interior fittings and electric window/roof operation](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
25. NHTSA / eCFR. [NHTSA interpretation on power liftgates and FMVSS No. 118](https://www.nhtsa.gov/interpretations/powerliftgate) and [49 CFR 571.118 S5.1, S5.2, S8.1](https://www.law.cornell.edu/cfr/text/49/571.118) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md) · [PEPS sibling dossier](./ecu-bd-peps.md).
