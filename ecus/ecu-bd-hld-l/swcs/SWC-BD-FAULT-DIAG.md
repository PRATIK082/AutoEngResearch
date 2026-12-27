# SWC-BD-FAULT-DIAG

**Parent ECU:** `ECU-BD-HLD-L`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

#### Diagram 20 — `SWC-BD-FAULT-DIAG` state machine (SWE.3)

```mermaid
stateDiagram-v2
  state "SUPERVISING" as SUP
  state "ADB_INHIBITED" as INH
  state "LIMP_HOME_CLASS_C" as LIMP
  state "LAMPS_OFF_FAIL_SILENT" as OFF
  state "DIAG_SESSION" as DIAG
  [*] --> SUP
  SUP --> INH: Non-ASIL fault or command timeout
  INH --> SUP: Fault healed and reset confirmed
  SUP --> LIMP: ASIL bus thermal leveling or watchdog fault
  INH --> LIMP: Fault escalated
  LIMP --> OFF: Class C segment faulty or eFuse tripped
  OFF --> LIMP: Supply recovered and eFuse reset
  LIMP --> SUP: All faults cleared and diagnostic reset
  SUP --> DIAG: Tester present and authentication granted
  DIAG --> SUP: Session closed and CRC verified
  DIAG --> LIMP: Invalid calibration or security violation
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-critical actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage for the Class C / ADB enable; E2E and SecOC status are checked before any segment register write, and every rejected command raises a Dem event *(illustrative pattern)*.

```c
/* SWE4-HLD-001: defensive segment command guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint32_t mask;
    uint16_t crc;
    uint8_t  counter;
    uint16_t data_id;
} AdbMaskType;

static uint32_t g_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean HLD_IsSafeEnable(void) {
    return ((g_enable_primary == 0xA55A5AA5U) &&
            (g_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType HLD_ApplyMask(const AdbMaskType *mask,
                                    E2E_CheckStatusType e2e_status,
                                    boolean secoc_ok) {
    Std_ReturnType ret = E_NOT_OK;
    uint32_t safe_mask = HLD_CLASS_C_DEFAULT_MASK; /* CRC-checked NVM copy */
    if ((mask == NULL_PTR) || (FALSE == HLD_IsSafeEnable())) {
        Dem_ReportErrorStatus(HLD_DEM_CLASS_C_FALLBACK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok)) {
        safe_mask = (mask->mask & HLD_SEGMENT_ENABLE_MASK);
    } else {
        Dem_ReportErrorStatus(HLD_DEM_E2E_SECOC_FAIL, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled segment count */
    for (uint8_t i = 0U; i < HLD_SEGMENT_COUNT; ++i) {
        const boolean on = ((safe_mask & (1UL << i)) != 0UL);
        (void)HLD_WriteChannel(i, on);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 8]; the non-flashing AFS failure tell-tale follows [Ref 1 para. 6.22.8.2].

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

UDS services: `0x10` DiagnosticSessionControl, `0x3E` TesterPresent, `0x28` CommunicationControl, `0x85` ControlDTCSetting, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x29` Authentication, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl, `0x19` ReadDTCInformation, `0x14` ClearDiagnosticInformation *[Ref 8]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with per-node NAD *[Ref 8]*.

---

## Reality Cross-Check

- **UN R48 activation timing calibration (normative).** The automatic dipped-beam activation timing in UN R48 Annex 13 is a hard calibration anchor: below 1,000 lx the dipped beam must switch ON in **no more than 2 s**; between 1,000 lx and 7,000 lx activation is at manufacturer discretion; above 7,000 lx it must switch OFF in **more than 5 s but no more than 300 s** to avoid flicker at tunnels or tree shade *[Ref 1, Ref 2]*. In addition, adaptive main beam / ADB must be switched OFF when ambient illuminance exceeds **7,000 lx** *[Ref 1 para. 6.22.9.4.1.3]*. A 100 ms *(illustrative)* bus-timeout fallback in this dossier is therefore a local safety reaction, not a replacement for the Annex 13 dwell timers; the lux hysteresis and 5–300 s OFF dwell must be calibrated as separate state-machine timers in `SWC-BD-ADB-BEAN` and verified in a stepped lux chamber.
- **UN R48 AFS activation predicates (normative).** Class C default whenever no other passing-beam class applies (6.22.7.4.1); Class V only with built-up area or fixed road illumination and speed <= 60 km/h, road luminance > 1 cd/m2 and/or horizontal illumination > 10 lx continuously, or speed <= 50 km/h (6.22.7.4.2); Class E only above 60 km/h plus motorway or > 110 km/h, or data sets E1 > 100 km/h, E2 > 90 km/h, E3 > 80 km/h (6.22.7.4.3); Class W only with front fog lamps OFF and wetness detected or wiper continuous/automatic for at least 2 min (6.22.7.4.4); bending T-signal only from steering-lock angle or CG trajectory, forward motion only, cut-off shift limited to 100 times mounting height, and extra lighting units energized only for curvature radius <= 500 m (6.22.7.4.5) *[Ref 1]*. Manual ON/OFF and deactivation of automatic main-beam control must be simple and immediate with no sub-menus (6.22.7.1.3), neutral state and return to automatic operation must always be possible (6.22.7.5), the AFS failure tell-tale is non-flashing (6.22.8.2), and an ADB activation tell-tale is required (6.22.8.3) *[Ref 1]*.
- **UN R123 AFS equipment and fallback reality.** Beam-switching devices must withstand 50,000 operations (5.7.1) and must never remain in an intermediate or undefined state; on failure the system must automatically obtain a passing beam or a photometric state with at most 1.5 lx in zone IIIb and at least 4 lx at a point of segment Emax (5.7.2–5.7.3, Rev.2 Amend.9 text), and must emit a failure signal when a light source or LED module fails (5.9) *[Ref 3]*. Annex 10 requires the AFS description form to declare V/E/W/T signal physical nature, information type, time constants/resolution, normal status under 6.22.7.4 and failure status — i.e. timing calibration is a type-approval deliverable, not an internal tuning choice *[Ref 1, Ref 3]*. Type approval includes a mandatory test drive checking activation, performance and deactivation of all modes, with excess angular movement or flicker contested (5.11.2, 6.22.9.3.2) *[Ref 1, Ref 3]*. Earlier UN R123 01-series text expressed the 5.7.3 failure limits as 1,300 cd in zone IIIb and 3,400 cd at Emax; the homologation baseline must be fixed per market and regulation series *[Ref 3]*.
- **ISO 26262 and AUTOSAR alignment.** ISO 26262-4 clause 6.4.2.2 requires state transitions, fault-handling time interval (FTTI) and emergency operation tolerance time interval (EOTTI) for each safety mechanism enabling the safe state; clause 6.4.1.2 requires stimulus-response specification per operating mode *[Ref 4]*. ISO 26262-6 clause 6.4 requires SSR to address timing constraints, external interfaces and all operating modes including initialization, degraded, testing and flashing *[Ref 5]*. AUTOSAR CP R24-11 places RTE/VFB at the centre, invokes the E2E Transformer from the RTE (Profile 2 checks CRC, sequence counter and Data ID), routes SecOC authentication via PduR and CSM, and reports production errors through Dem with FiM inhibition and NvM storage *[Ref 6, Ref 7, Ref 8, Ref 9]*. The 20 ms cycle, 100 ms timeout, 200 ms FTTI, 105/125 degC derate thresholds, 24–32 segment count, 55 W peak power and all DTC/DID/RID numbers are *(illustrative)* / *(assumption)* pending OEM HARA, thermal design, photometric simulation and diagnostic specification.
- **Contradictions and open calibration ledger.** (1) `ECU-BD-HLD-L` is one logical function in `ZCU-FL`, not a standalone metal ECU; the lamp-side driver is an intelligent actuator with a hardware safe state. (2) AFS/ADB object detection and V/E/W/T predicate fusion sit at G3 on `HPC-ADAS`, so the safety concept must treat lost or forged G3 commands as a credible fault and prove the G2 local fallback within FTTI. (3) Calibration ledger to close before series release: OEM HARA ASIL and FTTI/EOTTI; UN R48 Annex 13 lux thresholds and ON/OFF dwell timers; UN R123 Annex 10 time constants and failure statuses per market; optical simulation of Class C minimum and zone IIIb/Emax failure photometry; segment count and current/thermal derate curves; crank dip rail threshold and load-shed order; CAN FD/LIN schedules, NADs and E2E/SecOC freshness windows; production DTC, DID and RID allocations; leveling end-of-range learn and speed interlock.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) and [full HTML text](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:42026X2595) (accessed 2026-12-26).
2. UNECE. [Addendum 47 — UN Regulation No. 48, Revision 13, including Annex 13 automatic switching conditions dipped-beam headlamps](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [Rev.14/Amend.4 (AFS and ADB control signals)](https://unece.org/sites/default/files/2024-09/R048r14am4e.pdf) (accessed 2026-12-26).
3. UNECE. [Addendum 122 — UN Regulation No. 123, Revision 2 — Amendment 9, uniform provisions concerning AFS, paragraphs 5.7, 5.9, 5.11.2 and Annex 10](https://unece.org/sites/default/files/2021-12/R123r2am9e.pdf) (accessed 2026-12-26).
4. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
8. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
10. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).
