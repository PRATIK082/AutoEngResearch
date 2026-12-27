# SWC-BD-MIR-DIAG

**Parent ECU:** `ECU-BD-MIRROR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

### 5.4 `SWC-BD-MIR-DIAG` — Gateway, CMS Health and Diagnostics

**Responsibility.** Aggregate SecOC/E2EXf status, gateway UDS/UDSonLIN diagnostics to LIN mirror responders, manage CMS readiness handshake to `HPC-COCKPIT` and store/clear Dem/NvM calibration. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP health"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> SWC["FOLD DIM HEAT runnable ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> CMS["CmsHealthState publisher"]
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-DI-002`, `REQ-MIR-SE-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33, log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, hold mirror safe state"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, hold last confirmed mirror state"]
  NAD -->|"Yes"| CMS["CmsHealthState fresh and field of view OK"]
  CMS -->|"No"| WARN["Request driver warning and degraded CMS state"]
  CMS -->|"Yes"| OK["Route signals and diagnostics normally"]
```

Traces: `REQ-MIR-SE-001`, `REQ-MIR-DI-002`, `REQ-MIR-SF-003`, `REQ-BODY-MIR-010`.

#### 5.4.3 Interaction sequence (UDSonLIN gateway and CMS degraded warning)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "LIN Mirror Responder" as NODE
  participant "HPC-COCKPIT" as HPC
  TEST->>DIAG: "UDS 0x22 DID mirror serial"
  DIAG->>NODE: "UDSonLIN 0x3C MasterRequest NAD"
  NODE-->>DIAG: "UDSonLIN 0x3D SlaveResponse classic checksum"
  DIAG-->>TEST: "Diagnostic response"
  HPC-->>DIAG: "CmsHealthState field of view lost"
  DIAG->>HPC: "Degraded mirror state and warning request"
  DIAG->>DEM: "Dem_SetEventStatus CMS readiness fault"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot voltage glare state"
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-DI-002`, `REQ-MIR-SE-003`, `REQ-BODY-MIR-010`.

#### 5.4.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP `CmsHealthState`, UDS requests, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `CmsHealthState`/warning publisher, `ECU-SY-SEC` events. |
| **Scheduling** | 10 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 16]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic session timeouts [Ref 14, Ref 17]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2220-07` *(illustrative)*; CMS field-of-view loss `B2220-08` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define MIR_ENABLE_OK        UINT16_C(0xA55Cu)
#define MIR_ENABLE_INVERSE   UINT16_C(0x5AA3u)
#define MIR_RETRY_MAX        UINT8_C(2u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  retry_count;
} Mir_FoldEnableType;

static Mir_FoldEnableType g_mir_fold_enable = {
    MIR_ENABLE_OK, MIR_ENABLE_INVERSE, 0u, 0u, 0u
};

uint8_t Mir_IsFoldEnableValid(const Mir_FoldEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == MIR_ENABLE_OK) &&
        (p->inverse == MIR_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->retry_count <= MIR_RETRY_MAX)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or jam trip: never assert the dual-inverted
   enable word, call Dem_SetEventStatus, and start the calibrated cooldown. */
```

Traces: `REQ-MIR-SF-002`, `REQ-MIR-SE-001`, `REQ-MIR-FN-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Fold obstruction / jam / stall | Current-sense comparator + Hall no-progress | Hardware cut-off, bounded retries, cooldown | `B2220-01`, `B2220-02` | `0x19`, `0x14`, `0x31` fold learn | `REQ-MIR-FN-001`, `REQ-MIR-PT-001` |
| Electrochromic ramp fault | Ramp feedback and overvoltage monitor | Force high-reflectance clear, disable auto-dim | `B2220-03` | `0x19`, `0x2E` curve write | `REQ-MIR-FN-002` |
| Heater open / short / overcurrent | Off-state diagnostic window + current sense | Cut heater group, keep repeater active | `B2220-04`, `B2220-05` | `0x19`, `0x2F` output test | `REQ-MIR-FN-003` |
| Glare or ambient LIN timeout | Checksum/counter and schedule watchdog | Clear state, auto-dim disabled | `U0140` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-MIR-SF-003` |
| CMS field-of-view or heartbeat loss | SOME/IP sequence counter + SD TTL | Driver warning and degraded indirect-vision state per UN R46 safety concept | `B2220-08` | `0x19`, `0x22` health DID | `REQ-MIR-SF-003`, `REQ-BODY-MIR-010` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-MIR-SE-001`, `REQ-MIR-SE-002` |
| NVM coding CRC invalid | CRC on double-buffered dataset | Manual-fold safe coding, clear dimming | `B2220-06` | `0x31` restore coding | `REQ-MIR-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-MIRROR` as one canonical entry, but D4 reality analysis resolves mirror actuators across the front door modules and zonal I/O [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. A single stand-alone mirror ECU owning CMS display certification is an oversimplification: `ECU-BD-MIRROR` owns mirror actuators and readiness state, while CMS video rendering and driver warning display live in the cockpit/display domain.
- **UN R46 scope and retrieval caveat.** UN R46 Revision 7 with 2025 amendments defines mirror classes I–VI and permits camera-monitor systems providing the same field of view, with `T1` = 120 s post engine switch-off, reactivation `T2` = 420 − `T1` s and a 2.5% per-overlay cap; ISO 16505:2015 is the Class I–IV CMS reference [Ref 1, Ref 2, Ref 3]. FMVSS No. 111 governs rear visibility in the US [Ref 4]. As in the D4 body handbook, clause wording should be re-verified against the current consolidated UNECE text before type-approval use because direct PDF retrieval can be blocked by bot protection.
- **UN R21 anti-pinch scope boundary.** UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 normatively require reversal before pinch force exceeds 100 N in the 4–200 mm zone for power-operated windows and roof panels, and FMVSS No. 118 S5 sets analogous test-rod rules [Ref 5, Ref 6]. These do **not** normatively certify exterior mirror fold; the 100 N / 4–200 mm figures are adopted here as a conservative *(assumption)* design target until OEM HARA and vehicle-specific fold-geometry measurement set the mirror limit. Published power-window HARA literature indicates ASIL A for unintended closing [Ref 22], so the catalogue's blanket ASIL-B for fold pinch remains provisional.
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and closed-circuit current, not EMC [Ref 19, Ref 20]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 8, Ref 9]. This is especially material for electrochromic ramp stability and CMS camera links under RF disturbance.
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 14, Ref 15, Ref 16, Ref 17].
- **Quiescent-current tension.** LV 124 E-19 states ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 20], whereas the D4 domain page allocates < 5 mA per front ZCU *(assumption)*. The 5 mA figure is not a compliant target without an OEM closed-circuit-current exemption; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm HARA/ASIL for fold pinch and CMS readiness; fold force/timing and retry/cooldown calibration against vehicle geometry; glare/dim curves and reverse-clear timing; UN R46 mirror-class and CMS type-approval series per market; FMVSS 111 applicability; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification; SOTIF performance limits for CMS overlay and glare sensing [Ref 21].

---

## References

1. UNECE. [UN Regulation No. 46, Revision 7 (consolidated text, February 2024)](https://unece.org/sites/default/files/2024-02/R046r7e%281%29.pdf) and [Revision 7 document page](https://unece.org/transport/documents/2023/07/standards/regulation-no-46-revision-7) (accessed 2026-12-26).
2. UNECE. [UN R46 Revision 7 Amendment 1, January 2025](https://unece.org/sites/default/files/2025-01/R046r7am1e.pdf) and [UN R46 Revision 8 Amendment 1, August 2025](https://unece.org/sites/default/files/2025-08/R046r8am.1e.pdf) (accessed 2026-12-26).
3. EUR-Lex. [Regulation No 46 of the UNECE on devices for indirect vision (2014/46/EU)](https://eur-lex.europa.eu/eli/reg/2014/46/oj/eng/pdf) (accessed 2026-12-26); ISO 16505:2015 is cited as the Class I–IV camera-monitor-system reference within Ref 1.
4. Cornell LII / eCFR. [49 CFR 571.111 — FMVSS No. 111, Rear Visibility](https://www.law.cornell.edu/cfr/text/49/571.111) and [eCFR 49 CFR 571.111](https://www.ecfr.gov/current/title-49/section-571.111) (accessed 2026-12-26).
5. UNECE / EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
6. eCFR / NHTSA. [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) and [GB 11552-2009 interior fittings](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
7. UNECE / EUR-Lex. [UN R48 (2026/2595, Supplement 3 to 09 series) installation of lighting and light-signalling devices](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [49 CFR 571.108](https://www.law.cornell.edu/cfr/text/49/571.108) (accessed 2026-12-26).
8. UNECE / EUR-Lex. [UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
9. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
10. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-26).
11. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
12. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
13. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
14. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
15. ISO. [ISO 17987-4:2025 — LIN electrical physical layer](https://www.iso.org/standard/85128.html) (accessed 2026-12-26).
16. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
17. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
18. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
19. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
20. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
21. ISO. [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) and [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
22. ISO / published HARA case study. [Power-window ISO 26262 HARA and safety-mechanism case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) and [UNECE R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).
