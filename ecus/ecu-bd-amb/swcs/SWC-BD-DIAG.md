# SWC-BD-DIAG

**Parent ECU:** `ECU-BD-AMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-FL diagnostic gateway
  participant NODE as LIN RGB responder
  TST->>DCM: 0x29 Authentication APCE
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl RGB channel learn
  DCM->>DCM: Check standstill and CRC
  DCM->>ZCU: UDSonLIN 0x3C routed to RGB NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D learn result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

QM ambient writes are strictly bounded and cannot address ASIL B ports; static allocation, bounded loops and E2E guard before any LIN frame publication are enforced *(illustrative pattern)*.

```c
/* SWE4-AMB-001: defensive RGB channel guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint16_t red;
    uint16_t green;
    uint16_t blue;
    uint8_t  intensity;
    uint8_t  counter;
} AmbientRgbType;

static uint32_t g_amb_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_amb_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean AMB_IsSafeEnable(void) {
    return ((g_amb_enable_primary == 0xA55A5AA5U) &&
            (g_amb_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType AMB_ApplyRgb(const AmbientRgbType *rgb,
                                   E2E_CheckStatusType e2e_status,
                                   boolean shed_active) {
    Std_ReturnType ret = E_NOT_OK;
    AmbientRgbType safe_rgb = AMB_RGB_OFF_DEFAULT;
    if (rgb == NULL_PTR) {
        Dem_ReportErrorStatus(AMB_DEM_NULL_CMD, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((FALSE == shed_active) && (E2E_OK == e2e_status) &&
        (TRUE == AMB_IsSafeEnable()) &&
        (rgb->intensity <= AMB_INTENSITY_MAX)) {
        safe_rgb = *rgb;
    } else {
        Dem_ReportErrorStatus(AMB_DEM_E2E_OR_SHED, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled RGB zones; ASIL B ports never referenced */
    for (uint8_t i = 0U; i < AMB_ZONE_COUNT; ++i) {
        (void)AMB_WriteZone(i, &safe_rgb);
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
| `B2219-00` | Ambient aggregate failure | Aggregated QM fault | Affected channels off | `0x19 0x02`, `0x22 0xF190` |
| `B2219-01` | Theme E2E / LIN response timeout | CRC, counter, Data-ID, 150 ms | Hold last safe theme or off | `0x22 0xF19E` last valid theme |
| `B2219-02` | RGB LED channel open or short | Per-channel current window | Isolate channel via eFuse | `0x31 0x0401`, `0x22 0xF19F` |
| `B2219-03` | RGB driver over-temperature | NTC + thermal model | Derate then off at 110 degC | `0x22 0xF19F` |
| `B2219-04` | eFuse I2t trip or channel overcurrent | eFuse analog current sense | Latch-off channel only | `0x22 0xF191` supply snapshot |
| `B2219-05` | LIN checksum or Response_Error | Enhanced checksum and counter | Discard frame, retry, isolate node | `0x19 0x0A` |
| `B2219-06` | Welcome or drive-mode theme contradiction | Priority arbiter and timeout | Hold neutral theme | `0x22 0xF19E` |
| `B2219-07` | Gamma map or fade calibration CRC invalid | NVM CRC at boot and runtime | Factory default linear table or off | `0x27`/`0x29` gated `0x2E` |
| `B2219-08` | Supply undervoltage / crank shed / watchdog | Voltage monitor + WdgM | Ambient off, exterior lighting unaffected | `0x22 0xF191` |
| `B2219-09` | Coding or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-off coding | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / HMI master | Heartbeat timeout 300 ms *(illustrative)* | Hold last theme then off | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 7]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 15]*.

---

## Reality Cross-Check

- **Logical function and persistent LIN nodes (G-02).** Catalogue `WEB-B` lists `ECU-BD-AMB` as `ZCU-FL`, `S32K3`, `LIN`, `QM`. Production ambient lighting uses LIN colour-mixing responder nodes driving RGB light guides; public reference designs document 16,383 colours and 1,023 intensity levels *[Ref 13]*. The function is therefore a `ZCU-FL` logical controller supervising persistent LIN RGB nodes, not a separate metal ECU.
- **QM with FFI, not a safety goal (G-03).** Catalogue `QM` is retained; no ISO 26262 safety goal is claimed. The controlling safety obligation is the `ZCU-FL` integration boundary: time/space partitioning and independent eFuse groups prevent the ambient function from violating ASIL B exterior-lighting or restraint partitions, with DFA over shared KL30, clock and LIN resources *[Ref 6, Ref 12]*. ISO 21448:2022 SOTIF is not applicable to low-luminance interior accent lighting.
- **µA parked current supersedes mA targets (G-01).** Sourced <100 µA per 12 V ECU target supersedes earlier <5 mA `ZCU-FL` illustrative budgets; RGB driver standby <10 µA, verified with LV 124 E-19 after 2 h soak *[Ref 10]*.
- **LIN/UDSonLIN diagnostics (G-10).** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames, while `0x3C`/`0x3D` diagnostic frames always use classic checksum; UDSonLIN N_As is 1000 ms and the LIN commander acts as diagnostic gateway *[Ref 2, Ref 3, Ref 15]*. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and verified rollback *[Ref 7, Ref 14]*.
- **Contradictions and open calibration ledger.** (1) Theme and drive-mode orchestration reside at G3 on `HPC-CENTRAL`, so lost commands must not cause abrupt flashes. (2) Crash-off override policy is OEM-specific and must be coordinated with `ECU-BD-BCM` and `ECU-IF-ICU`. (3) Calibration ledger: FFI timing/power budget with ASIL B `ZCU-FL` partitions; maximum cabin luminance policy; gamma tables and fade slopes; thermal derate/cut curves; eFuse I2t vs wire gauge; LIN schedule, NAD and diagnostic route map; parked-current allocation; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices (exterior lighting boundary context)](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
3. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 and dependent failure analysis](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
9. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
10. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
11. Automotive smart high-side switch public product documentation: [automotive eFuse with adjustable current trip and I2t wire protection](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).
12. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
13. Public ambient RGB lighting reference documentation: [advanced communication solutions for lighting, CAN and LIN protocols, 16,383 colours and 1,023 intensity levels](https://developerhelp.microchip.com/xwiki/bin/view/applications/power/leds/advanced-communication-solutions-for-lighting-/can-lin-protocols) (accessed 2026-12-26).
14. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
15. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-IL](./ecu-bd-il.md).
