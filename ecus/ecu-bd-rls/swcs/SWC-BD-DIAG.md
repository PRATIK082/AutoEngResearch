# SWC-BD-DIAG

**Parent ECU:** `ECU-BD-RLS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-FL diagnostic gateway
  participant NODE as Optical LIN responder
  TST->>DCM: 0x27 SecurityAccess or 0x29 Authentication
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl IR reference calibration
  DCM->>DCM: Check supply and temperature window
  DCM->>ZCU: UDSonLIN 0x3C routed to optical NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D calibration result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Sensor publication is guarded by self-test, plausibility and validity before any LIN response is marked VALID; static allocation, bounded loops and explicit initialization are enforced *(illustrative pattern)*.

```c
/* SWE4-RLS-001: defensive optical measurement validity guard, MISRA C:2025 / CERT C style */
#define RLS_LUX_INVALID_SENTINEL 0xFFFFU

typedef struct {
    uint16_t ambient_lux;
    uint16_t rain_percent;
    uint8_t  validity;
    uint8_t  counter;
    uint8_t  checksum;
} RlsFrameType;

static uint32_t g_rls_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_rls_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean RLS_IsSafeEnable(void) {
    return ((g_rls_enable_primary == 0xA55A5AA5U) &&
            (g_rls_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType RLS_PublishFrame(RlsFrameType *frame,
                                       boolean selftest_ok,
                                       boolean plausibility_ok,
                                       uint8_t checksum_ok) {
    Std_ReturnType ret = E_NOT_OK;
    if (frame == NULL_PTR) {
        Dem_ReportErrorStatus(RLS_DEM_NULL_FRAME, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((FALSE == RLS_IsSafeEnable()) || (FALSE == selftest_ok) ||
        (FALSE == plausibility_ok) || (0U == checksum_ok)) {
        frame->ambient_lux = RLS_LUX_INVALID_SENTINEL;
        frame->rain_percent = 0U;
        frame->validity = 0U; /* INVALID */
        Dem_ReportErrorStatus(RLS_DEM_INVALID_SENSOR, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled frame bytes */
    for (uint8_t i = 0U; i < RLS_FRAME_BYTE_COUNT; ++i) {
        (void)RLS_WriteLinByte(i, frame);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 15].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2214-00` | Rain/light sensor aggregate failure | Aggregated sensor fault | `validity = INVALID`, lux `0xFFFF` | `0x19 0x02`, `0x22 0xF190` |
| `B2214-01` | Optical self-test or IR emitter open/short | Dark/reference and emitter current checks | INVALID sentinel, DEM event | `0x22 0xF1B0` raw ADC snapshot |
| `B2214-02` | Ambient ADC saturation or out-of-range lux | Range gate and 3-sample debounce | Reject sample then INVALID | `0x22 0xF1B1` raw lux channels |
| `B2214-03` | Ambient stuck value or implausible step | Stuck counter and gradient check | INVALID; zone falls back to manual/fail-to-ON beam | `0x22 0xF1B1` |
| `B2214-04` | Wide vs narrow ambient channel disagreement | Cross-channel plausibility | INVALID or degraded confidence | `0x22 0xF1B1` |
| `B2214-05` | Rain channel contamination / water film / ice | IR reference ratio and slow drift | Contamination flag then INVALID if confidence lost | `0x31 0x0601`, `0x22 0xF1B2` |
| `B2214-06` | Rain stuck or implausible jump | Debounce and gradient check | Rain INVALID; fixed intermittent wipe fallback | `0x22 0xF1B2` |
| `B2214-07` | Supply outside 9–16 V or temperature outside -40 to 85 degC | Supply and NTC gating | Freeze diagnostics and set INVALID | `0x22 0xF191` |
| `B2214-08` | LIN checksum, counter, Response_Error or frame-age timeout | LIN integrity and timing-profile supervision | Reject frame; `ZCU-FL` fallback | `0x19 0x0A` |
| `B2214-09` | Coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Factory default calibration plus INVALID until self-test passes | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / sensor node | Heartbeat timeout 60 ms or 1 s *(profile dependent)* | Manual/fail-to-ON dipped beam and fixed intermittent wipe | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 7]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 15]*.

---

## Reality Cross-Check

- **RLS 60/100 ms vs 1 s calibration conflict (explicitly unresolved).** The repository documents two competing illustrative profiles for the same LIN RLS sensor: the BCM baseline uses **100 ms reporting, 1 s frame-age timeout and 300 ms / 3-sample darkness qualification (or 1 s debounce)**, whereas spec 002 uses **20 ms reporting, 60 ms LIN timeout and 100 ms ON debounce**. Neither profile is a regulatory limit; the normative requirement is UN R48 Annex 13 (dipped beam ON <=2 s below 1,000 lx; OFF >5 s and <=300 s above 7,000 lx; ADB OFF above 7,000 lx) *[Ref 1, Ref 2]*. Both profiles are carried as configurable calibration options (`REQ-RLS-PT-001`, `REQ-RLS-CF-002`) until the OEM timing specification is issued.
- **Sensor/decision safety split (G-07).** Production RLS is a LIN sensor to the BCM or wiper controller, which makes the wiper and lighting decision; catalogue `ASIL-B` for `ECU-BD-RLS` is therefore provisional. This dossier allocates QM/ASIL-A sensor integrity with ASIL B decision and E2E monitoring in the `ZCU-FL` wiper/lighting path, with `validity = INVALID` and `0xFFFF` sentinel as the safe hand-off *[Ref 3, Ref 13]*. ISO 26262-9:2018 Clause 5.4.9 / Table 1 and DFA over shared LIN/KL30 govern any decomposition or ASIL reallocation *[Ref 4]*.
- **UN R48/R149 lighting boundary (normative, web-verified 2026-12-26).** UN R48 Annex 13 specifies ON <=2 s below 1,000 lx, OFF >5 s and <=300 s above 7,000 lx, with 1,000–7,000 lx at manufacturer discretion; 6.22.9.4.1.3 switches adaptive main beam OFF above 7,000 lx *[Ref 1, Ref 2]*. UN R149 AFS/ADB photometric limits apply to the lamp side (`ECU-BD-HLD-L/R`), not to the sensor itself. The sensor supplies ambient illuminance measured on a horizontal cosine-corrected sensor at the sensor mounting height, consistent with Annex 13 demonstration requirements *[Ref 1, Ref 2]*.
- **µA parked current supersedes mA targets (G-01).** Sourced <100 µA per 12 V ECU target supersedes earlier mA-class budgets, with low-Iq LDO <3 µA and LIN sleep-wake transceiver; validate with LV 124 E-19 after 2 h soak *[Ref 2, Ref 9]*.
- **LIN/UDSonLIN diagnostics.** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames while `0x3C`/`0x3D` diagnostic frames use classic checksum; UDSonLIN N_As is 1000 ms and the LIN commander acts as diagnostic gateway *[Ref 2, Ref 3, Ref 15]*. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and verified rollback *[Ref 7, Ref 14]*.
- **Contradictions and open calibration ledger.** (1) Timing profile conflict 20 ms/60 ms vs 100 ms/1 s must be closed by OEM specification. (2) Sensor ASIL-B vs QM/ASIL-A G-07 allocation must be closed by OEM HARA. (3) Calibration ledger: selected LIN timing profile and darkness/debounce timers; UN R48 Annex 13 lux hysteresis ownership and dwell timers at `ZCU-FL`; wide/narrow channel geometry and tunnel bridge; contamination and stuck-value thresholds; optical self-test limits; µA sleep allocation; LIN NAD and UDSonLIN route map; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. UNECE. [Addendum 47 — UN Regulation No. 48, Revision 13, including Annex 13 automatic switching conditions dipped-beam headlamps](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [R48 Rev.13 Annex 13 PDF](https://unece.org/sites/default/files/2024-12/R048r13e.pdf) (accessed 2026-12-26).
3. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
4. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-4:2018 — system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
9. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
12. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
13. Public rain/light sensor engineering documentation: [MLX75308 system design application note](https://media.melexis.com/-/media/files/documents/application-notes/application-note-mlx75308-system-design.pdf?rev=637668721460000000), [MLX75310 system design application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf) and [LIN-based RLS system design reference](https://www.ti.com/lit/ug/spruhp3/spruhp3.pdf) (accessed 2026-12-26).
14. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
15. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [legacy rain/light sensor working concept](../../../ecus/rain-light-sensor/working-concept.md).
