# SWC-BD-DIAG

**Parent ECU:** `ECU-BD-CLIM-Z`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-FL diagnostic gateway
  participant NODE as LIN flap responder
  TST->>DCM: 0x29 Authentication APCE
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl flap end-stop learn
  DCM->>DCM: Check standstill and CRC
  DCM->>ZCU: UDSonLIN 0x3C routed to flap NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D learn result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-relevant defrost actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage; E2E/SecOC status and recirculation-inhibit state are checked before any defrost/blower write *(illustrative pattern)*.

```c
/* SWE4-CLIMZ-001: defensive defrost actuator guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint8_t  defrost_req;
    uint8_t  recirc_req;
    uint8_t  blower_level;
    uint8_t  counter;
} DefrostCmdType;

static uint32_t g_defrost_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_defrost_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean CLIMZ_IsSafeDefrostEnable(void) {
    return ((g_defrost_enable_primary == 0xA55A5AA5U) &&
            (g_defrost_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType CLIMZ_ApplyDefrost(const DefrostCmdType *cmd,
                                         E2E_CheckStatusType e2e_status,
                                         boolean secoc_ok) {
    Std_ReturnType ret = E_NOT_OK;
    DefrostCmdType safe_cmd = CLIMZ_DEFROST_DEFAULT; /* recirc OFF, max blower */
    if ((cmd == NULL_PTR) || (FALSE == CLIMZ_IsSafeDefrostEnable())) {
        Dem_ReportErrorStatus(CLIMZ_DEM_SAFE_ENABLE_FAIL, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok) &&
        (cmd->blower_level <= CLIMZ_BLOWER_MAX)) {
        safe_cmd = *cmd;
        if (safe_cmd.defrost_req != 0U) {
            safe_cmd.recirc_req = 0U; /* recirculation physically inhibited */
        }
    } else {
        Dem_ReportErrorStatus(CLIMZ_DEM_E2E_SECOC_FAIL, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled air-flap channels */
    for (uint8_t i = 0U; i < CLIMZ_FLAP_CHANNEL_COUNT; ++i) {
        (void)CLIMZ_WriteFlap(i, &safe_cmd);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 16].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2216-00` | Multi-zone climate aggregate failure | Aggregated ASIL/QM fault | Fresh-air defrost default | `0x19 0x02`, `0x22 0xF190` |
| `B2216-01` | Defrost E2E / SecOC / timeout | CRC, counter, Data-ID, MAC, 300 ms | Local defrost default, inhibit recirculation | `0x22 0xF1A0` last valid `DefrostReq` |
| `B2216-02` | Flap stall or Hall implausible | Position delta vs time and end-stop | Motor cut, fresh-air default if achievable | `0x31 0x0501`, `0x22 0xF1A1` |
| `B2216-03` | Cabin / rear temperature or humidity sensor fault | Range, stuck and cross-plausibility | Degraded comfort control, defrost retained | `0x22 0xF1A2` |
| `B2216-04` | Blower overcurrent / eFuse I2t trip | eFuse analog current sense | Latch-off channel, report defrost degraded | `0x22 0xF191` supply snapshot |
| `B2216-05` | Rear-zone LIN timeout or NAD fault | 150 ms frame timeout | Isolate rear zone, front defrost retained | `0x19 0x0A` |
| `B2216-06` | Recirculation flap stuck closed | Flap Hall vs command | Force fresh-air default and driver warning | `0x22 0xF1A1` |
| `B2216-07` | Blower MOSFET over-temperature | NTC + current model | Derate blower stage then cut | `0x22 0xF1A3` |
| `B2216-08` | Supply undervoltage / crank shed / watchdog | Voltage monitor + WdgM | Shed rear blower first, preserve defrost | `0x22 0xF191` |
| `B2216-09` | Coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-defrost coding | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / HMI master | Heartbeat timeout 300 ms *(illustrative)* | Hold local defrost capability | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 7]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 16]*.

---

## Reality Cross-Check

- **Split of logic and air-handling power electronics (G-08).** Production three-zone systems use a dedicated climate control unit with front and rear LIN blower modules and 5–8 LIN flap actuators, with full flap travel 2–5 s and research-controller tracking targets of 0.1 K / 0.3 K *[Ref 13]*. The catalogue `ECU-BD-CLIM-Z` (`ZCU-FL`, `S32K3`, `LIN, CAN FD, SOME/IP`) therefore maps to control logic in `ZCU-FL` plus persistent LIN air-handling nodes and rear blower feed via `ZCU-RL`/`ZCU-RR`; the LIN flap-master owner is explicitly `ZCU-FL` in this topology. `ECU-BD-HVAC` remains the air-handling companion function.
- **ASIL scope is defrost only (G-03).** Catalogue `ASIL-B` is *(illustrative pending OEM HARA)* and must not be read as blanket ASIL B over comfort temperature control; safety goal, FTTI and DFA over shared blower eFuse, KL30 and crank-shed arbitration require OEM sign-off, with ISO 26262-9:2018 Clause 5.4.9 / Table 1 governing any decomposition *[Ref 14]*.
- **µA parked current supersedes mA targets (G-01).** Sourced <100 µA per 12 V ECU target supersedes earlier mA-class budgets; blower controller standby <10 µA, verified with LV 124 E-19 after 2 h soak *[Ref 10]*.
- **LIN/UDSonLIN diagnostics (G-10).** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames, while `0x3C`/`0x3D` diagnostic frames use classic checksum; UDSonLIN N_As is 1000 ms and the LIN master acts as diagnostic gateway *[Ref 2, Ref 3, Ref 16]*. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and rollback gating *[Ref 7, Ref 15]*.
- **ISO 21448:2022 SOTIF for defrost and fog inference.** Failure to command defrost caused by humidity/frost-risk misclassification, recirculation latch or sensor fouling is an intended-functionality visibility hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26) and retain OEM HARA-derived FTTI for forward-visibility loss.
- **Contradictions and open calibration ledger.** (1) `ECU-BD-CLIM-Z` and `ECU-BD-HVAC` overlap in domain §6; this dossier fixes the boundary as multi-zone arbitration/bridge in `ZCU-FL` vs front air-handling actuation. (2) Defrost override can originate from G3 (`HPC-CENTRAL`) or G2 (`ECU-BD-BCM`/`ECU-BD-RLS`), so the local G2 defrost default must hold if G3 commands are lost. (3) Calibration ledger: OEM HARA ASIL and FTTI/EOTTI for defrost; 0.1 K / 0.3 K comfort targets vs production controller; flap stall thresholds and reversal travel; blower eFuse I2t vs wire gauge/inrush; crank shed order; LIN schedule, NAD and UDSonLIN route map across ZCU ↔ rear zone; cabin/rear sensor plausibility; µA sleep allocation; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices (visibility boundary context)](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
3. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
9. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
10. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
11. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
12. Public climate control architecture references: [HVAC ECU architecture guide](https://www.embien.com/automotive-insights/climate-control-module-ecu-hvac-architecture) and [RWTH Aachen MPC climate control publication](https://www.irt.rwth-aachen.de/cms/irt/forschung/publikationen/~iupf/details?file=986972&lidx=1) (accessed 2026-12-26).
13. Public three-zone climate system documentation: [SSP 727 climate control system](http://superetka.com/ssp/pdf/727_en.pdf) and [HVAC architecture guide](https://www.embien.com/automotive-insights/climate-control-module-ecu-hvac-architecture) (accessed 2026-12-26).
14. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
15. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
16. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
17. Automotive smart high-side switch public product documentation: [automotive eFuse with adjustable current trip and I2t wire protection](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-HVAC](./ecu-bd-hvac.md).
