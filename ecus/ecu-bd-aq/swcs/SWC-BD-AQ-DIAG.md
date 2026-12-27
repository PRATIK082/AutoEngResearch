# SWC-BD-AQ-DIAG

**Parent ECU:** `ECU-BD-AQ`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

### 5.4 `SWC-BD-AQ-DIAG` — Gateway and Diagnostics

**Responsibility.** Validate SecOC/E2EXf status, gateway UDS/UDSonLIN to LIN sensor/actuator responders, manage Dem/NvM and forward security events. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP requests"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> PM["PM-VOC FRAGRANCE IONISER ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-AQ-DI-001`, `REQ-AQ-DI-002`, `REQ-AQ-SE-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33 and log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, outputs off"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, fresh-air default, dosing and HV off"]
  NAD -->|"Yes"| OK["Route sensor data and diagnostics normally"]
```

Traces: `REQ-AQ-SE-001`, `REQ-AQ-DI-002`, `REQ-AQ-SF-003`.

#### 5.4.3 Interaction sequence (UDSonLIN sensor check and secured calibration)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "NvM" as NVM
  participant "LIN PM Sensor" as NODE
  TEST->>DIAG: "UDS 0x10 extendedDiagnosticSession"
  TEST->>DIAG: "UDS 0x29 Authentication"
  DIAG-->>TEST: "Authentication OK"
  TEST->>DIAG: "UDS 0x2E dosing limit DID"
  DIAG->>NVM: "CRC-checked NVM write"
  TEST->>DIAG: "UDS 0x31 sensor communication check"
  DIAG->>NODE: "UDSonLIN 0x3C NAD"
  NODE-->>DIAG: "UDSonLIN 0x3D classic checksum"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot PM value voltage HV leakage"
```

Traces: `REQ-AQ-DI-001`, `REQ-AQ-DI-002`, `REQ-AQ-SE-002`.

#### 5.4.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP requests, UDS frames, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `ECU-SY-SEC` events. |
| **Scheduling** | 20 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 8]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic timeouts [Ref 6, Ref 11]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2222-07` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| PM2.5/VOC LIN timeout or implausible data | Checksum/counter and range/plausibility | Fresh-air default, auto-recirc disabled | `U1D43-87`, `B2222-02` | `0x19`, `0x31` sensor check | `REQ-AQ-FN-001`, `REQ-AQ-DI-003` |
| Dosing pump stall / cartridge empty | Pump current window and cartridge level | E-fuse cut-off, dosing disabled | `B2222-03`, `B2222-04` | `0x19`, `0x2F` output test | `REQ-AQ-FN-002` |
| Ioniser HV leakage / ozone critical | Independent hardware leakage comparator and ozone signal | Hardware HV cut-off within 100 ms *(illustrative)* | `B2222-05`, `B2222-06` | `0x19`, `0x31` leakage test | `REQ-AQ-FN-003`, `REQ-AQ-SF-002` |
| CAN FD / SOME/IP timeout | Sequence counter + SD TTL | Auto-recirc advice disabled, dosing/HV off | `U0140` | `0x19`, `0x22` | `REQ-AQ-SF-003`, `REQ-AQ-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-AQ-SE-001`, `REQ-AQ-SE-002` |
| NVM calibration CRC invalid | CRC on double-buffered dataset | Monitor-only safe coding, dosing/HV off | `B2222-08` | `0x31` restore coding | `REQ-AQ-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-AQ` as one canonical entry, but production cabin-air functions are distributed across LIN PM2.5 sensors, HVAC/climate controllers and fragrance/ioniser modules integrated into the zonal I/O [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. `ECU-BD-AQ` owns air-quality aggregation and local dosing/HV supervision, **not** HVAC defrost or blower actuation, which stay in `ECU-BD-HVAC` / `ECU-BD-CLIM-Z` [Ref 1].
- **No single UNECE air-quality type approval for fragrance/ioniser.** UN R10 07 series is the applicable EMC type-approval anchor [Ref 14, Ref 15]; PM/VOC measurement and cabin-air emissions are governed by market-specific cabin-air test methods and limits (for example ISO 12219 series and GB/T 27630 for passenger-car air quality) that must be selected per target market [Ref 16, Ref 17]. Any numeric ozone, VOC or PM threshold in this dossier is therefore *(assumption)* pending the OEM cabin-air compliance specification, not a claimed normative limit.
- **ISO 21448:2022 SOTIF role.** PM sensor cross-sensitivity, contamination, slow response and automatic recirculation reducing fresh-air exchange are predictable performance limitations rather than random hardware failures; mitigations are conservative fallback timers, plausibility checks, manual defrost priority and driver-visible status [Ref 7]. This SOTIF treatment complements, and does not replace, ISO 26262 FFI analysis for the QM-to-ASIL interface [Ref 16].
- **UN R21 anti-pinch not applicable.** UN R21 para 5.8.3.1 / FMVSS 118 govern power-operated window and roof anti-pinch reversal [Ref 18]. Those clauses do not apply to PM sensing, fragrance dosing or ionisers; they are recorded here as an explicit D4-wide scope boundary, while the visibility-critical defrost dominance (`REQ-BODY-CLI-005`) is the actual safety interface for `ECU-BD-AQ`.
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and quiescent current, not EMC [Ref 12, Ref 13]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 14, Ref 15].
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 8, Ref 9, Ref 6, Ref 11].
- **Quiescent-current tension.** LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 13] conflicts with the D4 domain page's < 5 mA per front ZCU *(assumption)* unless an OEM closed-circuit-current exemption exists; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm market cabin-air test methods and limits (ISO 12219 / GB/T 27630 or equivalent); PM/VOC sensor LIN frames and timeout contract; AQI bands and 10-min recirc timer; fragrance dose-per-hour, cartridge detection and occupancy gate; ioniser HV leakage trip, ozone-critical inhibit and cabin-air emission test report; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification; SOTIF sign-off [Ref 7].

---

## References

1. Body climate function handbook. [Climate control (`REQ-BODY-CLI-005` air quality and recirculation, `U1D43-87` PM2.5 LIN timeout)](../../02-domains/body/03-functions/climate-control.md) and [Climate control level chain](../../02-domains/body/09-level-chains/climate-control.md) (accessed 2026-12-26).
2. D4 body handbook. [Cabin climate scope](../../02-domains/body/01-scope.md) and [Body diagnostics DTC catalogue](../../02-domains/body/07-diagnostics/dtc-catalogue.md) (accessed 2026-12-26).
3. ISO. [ISO 12219 series — Interior air of road vehicles](https://www.iso.org/search.html?q=ISO%2012219) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
5. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
6. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. ISO. [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
8. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
9. ISO. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
11. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf), [ISO 17987-4:2025 — LIN EPL](https://www.iso.org/standard/85128.html) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
12. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
13. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
14. UNECE / EUR-Lex. [UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
15. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
16. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).
17. GB / market cabin-air reference. [GB 11552-2009 interior fittings (D4 cabin/interior reference)](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) and [UNECE R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26); GB/T 27630 passenger-car air quality is named as a market-specific test method *(assumption)* without asserting numeric limits.
18. UNECE / eCFR. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).
