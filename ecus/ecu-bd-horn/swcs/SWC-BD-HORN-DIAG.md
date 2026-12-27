# SWC-BD-HORN-DIAG

**Parent ECU:** `ECU-BD-HORN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

### 5.3 `SWC-BD-HORN-DIAG` — Communication Gateway and Diagnostics

**Responsibility.** Validate SecOC/E2EXf status, gateway UDS/UDSonLIN diagnostics, manage Dem/NvM and forward security events without exporting key material. Implements `SWE3-HRN-001`, **Implements**: `ARCH-HRN-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP requests"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> ARB["ALERT-ARB and DRIVE ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-HRN-DI-001`, `REQ-HRN-DI-002`, `REQ-HRN-SE-001`..`003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33 and log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, network outputs silent"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, mandatory switch horn retained"]
  NAD -->|"Yes"| OK["Route acoustic requests and diagnostics normally"]
```

Traces: `REQ-HRN-SE-001`, `REQ-HRN-DI-002`, `REQ-HRN-SF-003`.

#### 5.3.3 Interaction sequence (UDSonLIN and secured output test)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-HORN-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "LIN Alert Node" as NODE
  TEST->>DIAG: "UDS 0x10 extendedDiagnosticSession"
  DIAG->>DEM: "Security event and session log"
  TEST->>DIAG: "UDS 0x29 Authentication"
  DIAG-->>TEST: "Authentication OK"
  TEST->>DIAG: "UDS 0x2F OutputControl horn test"
  DIAG->>NODE: "UDSonLIN 0x3C NAD or local output"
  NODE-->>DIAG: "UDSonLIN 0x3D classic checksum"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot voltage current alarm state"
```

Traces: `REQ-HRN-DI-001`, `REQ-HRN-DI-002`, `REQ-HRN-SE-002`.

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP requests, UDS frames, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `ECU-SY-SEC` events. |
| **Scheduling** | 10 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 12]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic session timeouts [Ref 15, Ref 16]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2221-07` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2F`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Relay weld / stuck closed | Command OFF with residual current and contact feedback | Independent hardware cut-off, remaining alarm aspects active | `B2221-01` | `0x19`, `0x14`, `0x31` self-test | `REQ-HRN-EN-003`, `REQ-HRN-SF-002` |
| Horn coil open / short to ground or battery | Current-sense window and output diagnostics | De-energise affected output, independent alarm path retained | `B1A50-13`, `B2221-02`, `B2221-03` | `0x19`, `0x2F` output test | `REQ-HRN-FN-001`, `REQ-HRN-DI-003` |
| Overcurrent / thermal overload | Hardware comparator + junction model | Cut back chirp duty, mandatory horn within thermal envelope | `B2221-04` | `0x22` temperature DID | `REQ-HRN-EN-003` |
| CAN FD / SOME/IP timeout | Sequence counter + SD TTL | Network-commanded outputs silent, hardwired horn switch retained | `U0140` | `0x19`, `0x22` | `REQ-HRN-SF-003`, `REQ-HRN-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-HRN-SE-001`, `REQ-HRN-SE-002` |
| LIN schedule starvation / NAD collision | Commander schedule watchdog | `LIMP_GW`, mandatory switch horn unaffected | `B2221-07` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-HRN-DI-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-HORN` as one canonical entry, but D4 reality analysis resolves horn/alarm actuation across the front ZCU high-side outputs, LIN alert nodes and the body-control aggregate [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. The mandatory horn path must not be modelled as a pure CAN FD command through `HPC-CENTRAL`; a local hardwired switch path is needed for regulatory availability *(assumption)*.
- **UN R28 type-approval boundary.** UN R28 governs audible warning devices (dual-tone horn sound pressure and frequency requirements for type approval) and is the normative anchor for `ECU-BD-HORN` [Ref 1, Ref 21]. Numeric acoustic limits are intentionally **not asserted** here: exact dB(A) and frequency-band limits vary by vehicle category and amendment series and must be read from the current consolidated UN R28 text plus the homologation certificate before type-approval use. `ECU-BD-HORN` specifies the control/arbitration/supervision V-cycle, not an acoustic certification claim.
- **UN R116 alarm circuit independence.** UN R116 paragraphs 6.3.1.1, 6.3.2.2, 6.3.3.2 and 6.2.8 define audible warning 25–30 s, optical warning 25 s to 5 min and the requirement that shorting one warning circuit must not disable the other alarm aspects [Ref 2, Ref 3, Ref 4]. The horn function therefore shares arbitration with, but keeps independent output drive from, the indicator/interior-lamp alarm paths.
- **UN R21 anti-pinch not applicable.** UN R21 para 5.8.3.1 / FMVSS 118 govern power-operated window and roof anti-pinch reversal (100 N, 4–200 mm) [Ref 5]. These clauses do **not** apply to horn actuation; the horn dossier applies UN R28 and UN R116 instead, and records this as an explicit scope boundary against the brief's D4-wide regulatory checklist.
- **Pedestrian-alert regime separation.** A quiet-road-vehicle acoustic pedestrian alert is governed by UN R138 / FMVSS 141 with speed-gated waveforms and separate type approval, not UN R28 [Ref 6, Ref 7]. Sharing an actuator or an `ECU-BD-HORN` arbitration SWC is a packaging choice that requires separate acoustic validation and priority interlocks so AVAS never blocks the mandatory horn.
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and closed-circuit current, not EMC [Ref 17, Ref 18]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 7, Ref 19]. Spurious horn actuation under RF injection is a specific failure criterion.
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 12, Ref 13, Ref 15, Ref 16].
- **Quiescent-current tension.** LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 18] conflicts with the D4 domain page's < 5 mA per front ZCU *(assumption)* unless an OEM closed-circuit-current exemption exists; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm HARA/ASIL for horn availability and relay weld; horn activation latency and alarm duration tolerances; UN R28 acoustic type-approval certificate and market amendment series; UN R116 siren/horn/indicator circuit independence test; UN R138 / FMVSS 141 AVAS boundary and speed gate; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification.

---

## References

1. UNECE. [UNECE WP.29 vehicle regulations portal (UN Regulation No. 28 — audible warning devices and motor vehicle audible signals)](https://unece.org/transport/vehicle-regulations) (accessed 2026-12-26).
2. UNECE. [UN Regulation No. 116 Rev.1, protection of motor vehicles against unauthorized use](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) and [UN R116 Amendment 1, paragraph 8.3.1.1](https://unece.org/sites/default/files/2024-05/R116r1am1e.pdf) (accessed 2026-12-26).
3. UNECE. [UN R116 Amendment 6 (paragraph 1.9 radio-frequency exclusion)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2019/E-ECE-324-Rev.2-Add.115-Amend.6.pdf) and [Transport Canada immobilizer and UN R97/R116/R162 background](https://tc.canada.ca/en/corporate-services/consultations/updating-canada-s-theft-protection-options-new-vehicles/background-vehicle-immobilizers) (accessed 2026-12-26).
4. Vehicle regulation reference. [UN R116 paragraphs 6.2.1, 6.2.8, 6.3, 7.3 alarm signal durations and circuit independence](https://vehicleregulation.com/regulations/un-r116/) (accessed 2026-12-26).
5. UNECE / eCFR. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).
6. UNECE. [UN Regulation No. 138 — Quiet road transport vehicles (pedestrian alerting)](https://unece.org/transport/vehicle-regulations) (accessed 2026-12-26).
7. eCFR / UNECE / EUR-Lex. [49 CFR 571.141 — FMVSS No. 141 pedestrian safety exterior sound](https://www.ecfr.gov/current/title-49/section-571.141), [UN Regulation No. 10, 07 series (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-26).
9. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
11. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
12. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
13. ISO. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) and [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
14. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
15. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
16. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf), [ISO 17987-4:2025 — LIN EPL](https://www.iso.org/standard/85128.html) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
17. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
18. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
19. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
20. Body diagnostics catalogue. [DTC catalogue (`B1A50-13` alarm siren/horn circuit open)](../../02-domains/body/07-diagnostics/dtc-catalogue.md) (accessed 2026-12-26).
21. UNECE. [UN Regulation No. 155 (Cyber security and cyber security management system)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).
