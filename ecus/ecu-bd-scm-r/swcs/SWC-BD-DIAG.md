# SWC-BD-DIAG

**Parent ECU:** `ECU-BD-SCM-R`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-RL diagnostic gateway
  participant NODE as LIN smart seat responder
  TST->>DCM: 0x29 Authentication APCE
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl fold end-stop learn
  DCM->>DCM: Check standstill unoccupied and CRC
  DCM->>ZCU: UDSonLIN 0x3C routed to seat NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D learn result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-critical actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage for fold/heater enables; E2E and SecOC status are checked before any H-bridge or eFuse register write, and every rejected command raises a Dem event *(illustrative pattern)*.

```c
/* SWE4-SCMR-001: defensive rear seat actuator guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint8_t  direction;
    uint8_t  counter;
    uint16_t crc;
    uint16_t data_id;
} SeatFoldCmdType;

static uint32_t g_fold_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_fold_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean SCMR_IsSafeFoldEnable(void) {
    return ((g_fold_enable_primary == 0xA55A5AA5U) &&
            (g_fold_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType SCMR_ApplyFoldCmd(const SeatFoldCmdType *cmd,
                                        E2E_CheckStatusType e2e_status,
                                        boolean secoc_ok,
                                        boolean trap_detected) {
    Std_ReturnType ret = E_NOT_OK;
    uint8_t dir = SCMR_FOLD_DIR_STOP;
    if ((cmd == NULL_PTR) || (FALSE == SCMR_IsSafeFoldEnable())) {
        Dem_ReportErrorStatus(SCMR_DEM_SAFE_ENABLE_FAIL, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok) && (FALSE == trap_detected)) {
        dir = (cmd->direction <= SCMR_FOLD_DIR_MAX) ? cmd->direction : SCMR_FOLD_DIR_STOP;
    } else {
        Dem_ReportErrorStatus(SCMR_DEM_E2E_SECOC_OR_TRAP, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled rear fold channels */
    for (uint8_t i = 0U; i < SCMR_FOLD_CHANNEL_COUNT; ++i) {
        (void)SCMR_WriteHBridge(i, dir);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 9]; UDSonLIN routing follows [Ref 16].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2217-00` | Rear seat aggregate failure | Aggregated ASIL fault | Fold stopped, heater off, occupancy INVALID | `0x19 0x02`, `0x22 0xF190` |
| `B2217-01` | Fold E2E / SecOC / LIN timeout | CRC, counter, Data-ID, MAC, 150 ms | Freeze fold, hold latch | `0x22 0xF197` last valid command |
| `B2217-02` | Heater NTC open / short / saturation | ADC range and dual-sense compare | Channel off and eFuse latch-off | `0x22 0xF198` thermal snapshot |
| `B2217-03` | Heater overcurrent / eFuse I2t trip | eFuse analog current sense | Latch-off channel, shed ack | `0x22 0xF191` supply snapshot |
| `B2217-04` | Fold trap or obstruction reversal | Current threshold and trap comparator | H-bridge cut <=20 ms, reverse <=100 ms | `0x31 0x0301`, `0x22 0xF199` Hall/current |
| `B2217-05` | Fold stall or Hall no-progress | Position delta vs time | Motor off, fold inhibited until reset | `0x31 0x0302`, `0x22 0xF199` |
| `B2217-06` | Fold latch contradiction | Dual latch switch disagree | Hold fold disabled | `0x22 0xF19A` latch bitmap |
| `B2217-07` | Occupancy sensor fault or stuck value | Self-test, saturation, stuck counter | `OccupancyState` INVALID to SRS/BCM | `0x31 0x0303`, `0x22 0xF19B` |
| `B2217-08` | Supply undervoltage / crank dip / watchdog | Voltage monitor + WdgM | Comfort shed, restraint path retained | `0x22 0xF191` |
| `B2217-09` | Coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-safe coding and inhibits | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / comfort master | Heartbeat timeout 300 ms *(illustrative)* | Freeze fold, heater off | `0x19 0x0A` |

UDS services: `0x10` DiagnosticSessionControl, `0x3E` TesterPresent, `0x28` CommunicationControl, `0x85` ControlDTCSetting, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x29` Authentication, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl, `0x19` ReadDTCInformation, `0x14` ClearDiagnosticInformation *[Ref 9]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP, UDSonCAN and UDSonLIN `0x3C`/`0x3D` with hierarchical ZCU ↔ DCU ↔ seat-node NADs *[Ref 16]*.

---

## Reality Cross-Check

- **Logical function, not a metal box (G-02).** Catalogue `WEB-B` lists `ECU-BD-SCM-R` as `ZCU-RL / ZCU-RR` with `S32K3` and `LIN, CAN FD`. Production rear-seat functions are split between zonal control logic and persistent smart edge nodes carrying heater power stages, fold H-bridges, Hall sensors and occupancy mats. The dossier therefore models `ECU-BD-SCM-R` as a ZCU-hosted logical function supervising smart LIN edge nodes, with G1 conditional local comparator cut-off for trap protection.
- **ASIL is provisional (G-03).** Catalogue `ASIL-B` is *(illustrative pending OEM HARA)*; a published power-window HARA yields ASIL A for unintended closing rather than blanket ASIL B. Rear fold trap, heater burn and false-occupancy safety goals require OEM HARA, FTA, FMEDA and DFA (shared KL30, eFuse group, LIN bus and occupancy supply) before ASIL sign-off. ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs any decomposition of safety requirements, never the safety goal *[Ref 12]*.
- **µA parked current supersedes mA targets (G-01).** Earlier 01c illustrative budgets of <4 mA per ZCU are superseded by sourced <100 µA per 12 V ECU OEM targets, with low-Iq LDO <3 µA, eFuse PAAT channel <10 µA and battery monitor <7 µA; verify with LV 124 E-19 after 2 h soak and budget periodic wake/sampling separately *[Ref 13]*.
- **LIN/UDSonLIN and diagnostics hierarchy (G-10).** LIN 2.2A / ISO 17987 provides checksum, counter, unique NADs, 250 µs–5 ms wake pulse and up to 8-byte frames; ISO 14229-7 defines `0x3C` master request and `0x3D` slave response with the LIN master acting as diagnostic gateway *[Ref 2, Ref 3, Ref 16]*. Where a door DCU is LIN master to leaf nodes, the ZCU must route DoIP/UDS to the DCU rather than addressing every leaf NAD directly.
- **UDS service mapping and OTA (ISO 14229-1:2026).** `0x27` SecurityAccess is seed/key; `0x29` Authentication is certificate/PKI based and is retained in ISO 14229-1:2026 Edition 4. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) require CSMS/SUMS alignment, a dedicated RXSWIN per UN Regulation type approval and verified rollback *[Ref 14, Ref 15]*.
- **Contradictions and open calibration ledger.** (1) Fold safety integrity depends on whether the smart edge node or the ZCU owns the trap loop. (2) Occupancy classification is QM sensor math wrapped by an ASIL validity gate; the SRS consumer owns final restraint decisions. (3) Calibration ledger to close before series release: OEM HARA ASIL and FTTI/EOTTI for trap and thermal injury; trap-force threshold and reversal travel vs test bench; Hall zero and end-stop learn; heater NTC derate/cut-out curves; eFuse I2t vs wire gauge and inrush; crank shed order; LIN schedule, NAD and diagnostic route map; occupancy mat ageing/contamination thresholds; µA sleep allocation; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
3. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) (accessed 2026-12-26).
9. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
13. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
14. ISO/SAE. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html) and EUR-Lex. [UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) (accessed 2026-12-26).
15. UNECE. [UN Regulation No. 156 official document page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) and [ECE/TRANS/WP.29/2025/142 — 01 series proposal](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
16. ISO. [ISO 14229-7:2022 — Unified diagnostic services, Part 7: UDSonLIN](https://www.iso.org/standard/81381.html) and [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-HLD-L](./ecu-bd-hld-l.md).
