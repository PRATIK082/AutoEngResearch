# SWC-BD-COL-DIAG

**Parent ECU:** `ECU-BD-COL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

### 5.4 `SWC-BD-COL-DIAG` — Gateway and Diagnostics

**Responsibility.** Aggregate SecOC/E2EXf status, gateway UDS/UDSonLIN diagnostics, manage Dem/NvM and forward security events without exporting key material. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP requests"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> SWC["MUX ADJ DRV-OVERRIDE ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-COL-DI-001`, `REQ-COL-DI-002`, `REQ-COL-SE-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33 and log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, column hold"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, hold last column position, suppress overrides"]
  NAD -->|"Yes"| OK["Route signals and diagnostics normally"]
```

Traces: `REQ-COL-SE-001`, `REQ-COL-DI-002`, `REQ-COL-SF-003`.

#### 5.4.3 Interaction sequence (UDSonLIN Hall learn and secured coding)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "NvM" as NVM
  participant "LIN Column Node" as NODE
  TEST->>DIAG: "UDS 0x10 extendedDiagnosticSession"
  TEST->>DIAG: "UDS 0x29 Authentication"
  DIAG-->>TEST: "Authentication OK"
  TEST->>DIAG: "UDS 0x2E travel limit DID"
  DIAG->>NVM: "CRC-checked NVM write"
  TEST->>DIAG: "UDS 0x31 Hall learn"
  DIAG->>NODE: "UDSonLIN 0x3C NAD"
  NODE-->>DIAG: "UDSonLIN 0x3D classic checksum"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot speed current Hall matrix code"
```

Traces: `REQ-COL-DI-001`, `REQ-COL-DI-002`, `REQ-COL-SE-002`.

#### 5.4.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP requests, UDS frames, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `ECU-SY-SEC` events. |
| **Scheduling** | 10 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 12]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic session timeouts [Ref 6, Ref 15]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2223-07` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define COL_ENABLE_OK        UINT16_C(0xA55Cu)
#define COL_ENABLE_INVERSE   UINT16_C(0x5AA3u)
#define COL_SPEED_INHIBIT_KPH UINT16_C(5u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint16_t speed_kph;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
} Col_AdjustEnableType;

static Col_AdjustEnableType g_col_adjust_enable = {
    COL_ENABLE_OK, COL_ENABLE_INVERSE, 0u, 0u, 0u
};

uint8_t Col_IsAdjustEnableValid(const Col_AdjustEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == COL_ENABLE_OK) &&
        (p->inverse == COL_ENABLE_INVERSE) &&
        (p->speed_kph <= COL_SPEED_INHIBIT_KPH) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On invalid E2E/SecOC, speed above interlock, or obstruction trip:
   never assert the dual-inverted enable word, call Dem_SetEventStatus,
   and command bounded reverse or position hold. */
```

Traces: `REQ-COL-SF-002`, `REQ-COL-SF-003`, `REQ-COL-FN-002`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Switch matrix short / stuck | ADC window and mutual-exclusion decoder | Fail-silent, suppress all stalk/override outputs | `B2223-01`, `B2223-02` | `0x19`, `0x31` matrix self-test | `REQ-COL-FN-001`, `REQ-COL-SF-003` |
| Column adjust obstruction / stall | Hardware current comparator + Hall no-progress | Hardware cut-off, bounded reverse, cooldown | `B2223-03` | `0x19`, `0x14`, `0x31` Hall learn | `REQ-COL-FN-002`, `REQ-COL-PT-001` |
| Hall position plausibility | Redundant travel bounds and end-stop check | Hold position, inhibit recall | `B2223-04` | `0x19`, `0x2E` travel coding | `REQ-COL-DI-003` |
| Speed-interlock violation | E2E-valid `VehicleSpeed` above threshold | Immediate motor stop and position hold | `B2223-05` | `0x19`, `0x22` speed DID | `REQ-COL-SF-003` |
| CAN FD / SOME/IP timeout | Sequence counter + SD TTL | Column hold, no ADAS cancel from stale state | `U0140` | `0x19`, `0x22` | `REQ-COL-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-COL-SE-001`, `REQ-COL-SE-002` |
| NVM calibration CRC invalid | CRC on double-buffered dataset | Manual-column safe coding, fail-silent overrides | `B2223-08` | `0x31` restore coding | `REQ-COL-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-COL` as one canonical entry, but D4 reality analysis resolves steering-column switch and adjustment hardware across the column assembly, local switch matrix and zonal I/O [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. `ECU-BD-COL` owns driver-intent acquisition and column-adjust supervision, **not** steering torque or ADAS arbitration, which remain with `ECU-CH-EPS` and `ECU-AD-CTRL`.
- **UN R21 anti-pinch scope boundary.** UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 normatively require reversal before pinch force exceeds 100 N in the 4–200 mm zone for power-operated windows and roof panels, and FMVSS No. 118 S5 sets analogous test-rod rules [Ref 10, Ref 11]. These clauses do **not** certify steering-column telescope/tilt; the 100 N / 4–200 mm figures are adopted as a conservative *(assumption)* design target until OEM HARA and column-geometry test-rod measurements set the real force limit. Published power-window HARA literature rates unintended closing at ASIL A [Ref 20], so the catalogue's blanket ASIL-B for column obstruction remains provisional.
- **UN R79 / UN R121 / FMVSS 101 boundary.** UN R79 governs steering equipment (mechanical/functional steering system requirements) and UN R121 / FMVSS 101 govern control identification, telltales and indicators [Ref 3, Ref 7]. `ECU-BD-COL` interfaces to steering and ADAS via authenticated E2E signals only; column-adjust motor authority is separated from steering torque path by the `ZCU-FL` I/O island and FFI argument [Ref 9].
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and closed-circuit current, not EMC [Ref 16, Ref 17]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 18, Ref 19]. Spurious stalk/override events or uncontrolled column motion under RF injection are specific failure criteria.
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 12, Ref 13, Ref 6, Ref 15].
- **Quiescent-current tension.** LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 17] conflicts with the D4 domain page's < 5 mA per front ZCU *(assumption)* unless an OEM closed-circuit-current exemption exists; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm HARA/ASIL for column obstruction and driver-override integrity; column force/travel/retry/cooldown calibration against vehicle geometry; speed interlock threshold and memory-recall conditions; switch-matrix ADC windows and debounce; UN R79 / UN R121 / FMVSS 101 market applicability; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification; FFI evidence with `ECU-CH-EPS` and `ECU-AD-CTRL` [Ref 9].

---

## References

1. D4 domain derivation. [D4 V-Model specification, §6 per-canonical-ID derivation (`ECU-BD-COL`)](../domains/04-body-comfort-lighting.md) and [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) (accessed 2026-12-26).
2. D4 01c architecture. [D4 zonal architecture derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) and [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (accessed 2026-12-26).
3. UNECE / eCFR. [UN Regulation No. 79 — Steering equipment](https://unece.org/transport/vehicle-regulations), [UN Regulation No. 121 — Controls, tell-tales and indicators](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) and [49 CFR 571.101 — FMVSS No. 101 controls and displays](https://www.ecfr.gov/current/title-49/section-571.101) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
5. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
6. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. UNECE / eCFR. [UN R121 Rev.2 Amendment 5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) and [49 CFR 571.101](https://www.law.cornell.edu/cfr/text/49/571.101) (accessed 2026-12-26).
8. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-26).
9. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
10. UNECE / EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
11. eCFR / GB. [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) and [GB 11552-2009 interior fittings](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
12. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
13. ISO. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) and [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
14. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
15. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf), [ISO 17987-4:2025 — LIN EPL](https://www.iso.org/standard/85128.html) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
16. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
17. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
18. UNECE / EUR-Lex. [UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
19. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
20. ISO / published HARA case study. [Power-window ISO 26262 HARA and safety-mechanism case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) and [UNECE R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).
