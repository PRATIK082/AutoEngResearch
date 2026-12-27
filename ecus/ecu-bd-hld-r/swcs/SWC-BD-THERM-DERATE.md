# SWC-BD-THERM-DERATE

**Parent ECU:** `ECU-BD-HLD-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

#### Diagram 17 — `SWC-BD-THERM-DERATE` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant SUP as SWC-BD-THERM-DERATE
  participant DRV as Matrix driver LIN responder
  participant DEM as Dem and FiM
  TST->>SUP: 0x29 Authentication then 0x31 segment open short test
  SUP->>SUP: Check speed under 5 km/h and CRC
  SUP->>DRV: UDSonLIN 0x3C diagnostic request via NAD
  DRV-->>SUP: 0x3D per-segment current results
  alt Thermal overrun during routine
    SUP->>DRV: Derate current and force Class C
    SUP->>DEM: Report B2212-04 with thermal snapshot
  else Routine pass
    SUP->>SUP: Store pass fail and CRC in NvM
    SUP-->>TST: 0x31 positive response
  end
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-critical segment actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage; E2E/SecOC status and thermal derate ceiling are checked before any driver register write, and every rejected command raises a Dem event *(illustrative pattern)*.

```c
/* SWE4-HLDR-001: defensive right-headlamp segment guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint32_t mask;
    uint16_t crc;
    uint8_t  counter;
    uint16_t data_id;
} AdbMaskRightType;

static uint32_t g_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean HLDR_IsSafeEnable(void) {
    return ((g_enable_primary == 0xA55A5AA5U) &&
            (g_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType HLDR_ApplyMask(const AdbMaskRightType *mask,
                                     E2E_CheckStatusType e2e_status,
                                     boolean secoc_ok,
                                     uint8_t derate_level) {
    Std_ReturnType ret = E_NOT_OK;
    uint32_t safe_mask = HLDR_CLASS_C_DEFAULT_MASK; /* CRC-checked NVM copy */
    if ((mask == NULL_PTR) || (FALSE == HLDR_IsSafeEnable())) {
        Dem_ReportErrorStatus(HLDR_DEM_CLASS_C_FALLBACK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok) &&
        (derate_level < HLDR_DERATE_CUT)) {
        safe_mask = (mask->mask & HLDR_SEGMENT_ENABLE_MASK);
    } else {
        Dem_ReportErrorStatus(HLDR_DEM_E2E_SECOC_OR_THERMAL, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled segment count */
    for (uint8_t i = 0U; i < HLDR_SEGMENT_COUNT; ++i) {
        const boolean on = ((safe_mask & (1UL << i)) != 0UL);
        (void)HLDR_WriteChannel(i, on);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 9]; the non-flashing AFS failure tell-tale follows [Ref 1 para. 6.22.8.2].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2212-00` | AFS general failure / tell-tale active | Aggregated ASIL fault | Class C or off + non-flashing tell-tale | `0x19 0x02`, `0x22 0xF190` |
| `B2212-01` | ADB E2E / SecOC / timeout | CRC, counter, Data-ID, MAC, 100 ms | Inhibit ADB, Class C | `0x22 0xF19A` last valid mask |
| `B2212-02` | AFS predicate contradiction or peer asymmetry | V/E/W/T evaluator + `PeerShadingState` | Class C neutral state | `0x22 0xF19D` predicate bitmap |
| `B2212-03` | Matrix segment open / short load | Per-segment current window | Isolate segment; Class C if Class C affected, else lamps off | `0x31 0x0201`, `0x22 0xF19B` |
| `B2212-04` | Driver over-temperature derate | NTC + junction model | Derate then Class C before thermal shutdown | `0x22 0xF19B` |
| `B2212-05` | Driver overcurrent / eFuse trip | Hardware comparator + eFuse | Hardware cut-off without MCU | `0x22 0xF191` supply snapshot |
| `B2212-06` | Leveling stall / Hall implausible | Position vs target, motor current | Hold nominal level, inhibit ADB | `0x31 0x0202`, `0x22 0xF19C` |
| `B2212-07` | Turn / DRL LED open or short | Channel current diagnostics | Compliant turn/hazard or isolated channel | `0x22 0xF19C` |
| `B2212-08` | Supply undervoltage / crank dip / watchdog | Voltage monitor + WdgM | Class C retained; ADB inhibited | `0x22 0xF191` |
| `B2212-09` | Coding or calibration CRC invalid | NVM CRC at boot and runtime | Default-to-safe Class C coding | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / ADAS | Heartbeat timeout 300 ms *(illustrative)* | Class C, no spurious ADB assertion | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 9]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 17]*.

---

## Reality Cross-Check

- **UN R48 / R149 lighting timings (normative, web-verified 2026-12-26).** UN R48 Annex 13 fixes dipped-beam ON <=2 s below 1,000 lx and OFF >5 s but <=300 s above 7,000 lx; 1,000–7,000 lx is at manufacturer discretion; ADB shall switch OFF when ambient illuminance exceeds 7,000 lx (6.22.9.4.1.3, EUR-Lex 42026X2595) *[Ref 1, Ref 2]*. UN R48 6.5.9 fixes direction indicator 90 ± 30 flashes/min, <=1 s to emission and <=1.5 s to first extinction; 6.23.7 fixes ESS 4.0 ± 1.0 Hz above 50 km/h; 6.2.9.2 requires a UN R45 headlamp cleaner when objective luminous flux exceeds 2,000 lm per lamp. SAE J3069 sets <=2.5 s ADB sudden-appearance response (~1.1 s measured / NHTSA typical) *[Ref 15]*. The 20 ms control cycle and 100 ms bus-timeout fallback are local safety reactions, not substitutes for Annex 13 dwell timers.
- **UN R149 / R123 photometric and failure reality (normative).** UN R149 defines road-illumination device approval including AFS and ADB photometric limits (e.g. Table 32 ADB adaptation maximum intensities of 625 cd at 50 m oncoming Line 1 and 1,750 cd at 100 m Line 2, with minimum driving-beam points 5,100 cd at 50R/50V and 2,550 cd at 50L) *[Ref 14]*. UN R123 requires beam-switching devices to withstand 50,000 operations (5.7.1), forbids intermediate/undefined states, and on failure requires either a passing beam or a photometric state with <=1.5 lx in zone IIIb and >=4 lx at a point of Emax (5.7.2–5.7.3) plus a failure signal on light-source failure (5.9); earlier R123 01-series text expressed these limits as 1,300 cd / 3,400 cd, so the homologation baseline must be fixed per market and regulation series *[Ref 3]*. Annex 10 requires the AFS description form to declare V/E/W/T signal physical nature, time constants and failure status — timing calibration is a type-approval deliverable.
- **Logical function and µA parked current (G-01, G-02).** `ECU-BD-HLD-R` is a `ZCU-FR` logical function supervising a persistent intelligent LED matrix driver, not a separate metal ECU. Sourced <100 µA per 12 V ECU parked targets supersede mA-class 01c budgets; verify with LV 124 E-19 after 2 h soak and keep driver standby <10 µA *[Ref 13]*.
- **LIN/UDSonLIN diagnostics (G-10).** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames while `0x3C`/`0x3D` diagnostic frames always use classic checksum; UDSonLIN timing N_As is 1000 ms and the LIN master acts as diagnostic gateway *[Ref 2, Ref 3, Ref 17]*. `0x27` is SecurityAccess, `0x29` is Authentication (retained in ISO 14229-1:2026); UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and rollback gating *[Ref 9, Ref 16]*.
- **Contradictions and open calibration ledger.** (1) ADB/V/E/W/T fusion is at G3 on `HPC-ADAS`, so lost or forged G3 commands are credible faults that must be covered by the G2 local fallback within FTTI. (2) Safety integrity of the lamp-side hardware comparator depends on supplier HSI and DFA with shared eFuse and KL30. (3) Calibration ledger: OEM HARA ASIL and FTTI/EOTTI; UN R48 Annex 13 lux thresholds and ON/OFF dwell timers; UN R123/R149 market photometry and failure limits; optical simulation of Class C and zone IIIb/Emax; segment count, current and thermal derate curves; crank shed order; CAN FD/LIN schedules, NADs and E2E/SecOC windows; production DTC/DID/RID numbers; leveling end-of-range learn and speed interlock; µA sleep allocation.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. UNECE. [Addendum 47 — UN Regulation No. 48, Revision 13, including Annex 13 automatic switching conditions dipped-beam headlamps](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [R48 Rev.13 Annex 13 PDF](https://unece.org/sites/default/files/2024-12/R048r13e.pdf) (accessed 2026-12-26).
3. UNECE. [Addendum 122 — UN Regulation No. 123, Revision 2 — Amendment 9, paragraphs 5.7, 5.9, 5.11.2 and Annex 10](https://unece.org/sites/default/files/2021-12/R123r2am9e.pdf) (accessed 2026-12-26).
4. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) and [ISO 26262-9:2018 — Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) (accessed 2026-12-26).
9. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
13. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
14. United Nations. [UN Regulation No. 149 — Uniform provisions concerning the approval of road illumination devices (lamps) and systems for power-driven vehicles, UN Treaty Series](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-149.en.pdf) and [Addendum 148 — R149 Amendment 6](https://unece.org/sites/default/files/2024-02/R149am6e.pdf) (accessed 2026-12-26).
15. SAE. [SAE J3069 — Adaptive Driving Beam](https://www.sae.org/standards/j3069_201606-adaptive-driving-beam) and [Federal Register 2022-02451 — FMVSS 108 ADB final rule](https://www.federalregister.gov/documents/2022/02/22/2022-02451/federal-motor-vehicle-safety-standards-lamps-reflective-devices-and-associated-equipment-adaptive) (accessed 2026-12-26).
16. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
17. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-HLD-L](./ecu-bd-hld-l.md).
