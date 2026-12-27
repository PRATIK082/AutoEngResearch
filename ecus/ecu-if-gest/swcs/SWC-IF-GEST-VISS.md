# SWC-IF-GEST-VISS

**Parent ECU:** `ECU-IF-GEST`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

### 5.4 `SWC-IF-GEST-VISS` — VSS/VISS Intent Broker, Diagnostics and Privacy Events

**Block architecture (Diagram D10).** Traces `REQ-IF-GEST-SEC01`, `REQ-IF-GEST-D01`–`D03`, `REQ-IF-GEST-V01`. Authorised gesture intents are published through the AUTOSAR AP R24-11 Automotive API Gateway (VSS/VISS) [R5][R6]; `ara::diag` hosts UDS ISO 14229-1 over DoIP ISO 13400-2 and SOVD [R2], and privacy/security events are gPTP-stamped to `ECU-SY-SOC`.

```mermaid
flowchart LR
  GATE["SWC-IF-GEST-GATE permit"] --> AUTH["R_VissAuth deny-by-default claims"]
  AUTH --> PUB["R_VissPublish gesture_id and confidence"]
  PUB --> HUB["HPC-CENTRAL firewall and IdsM"]
  TST["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS SOVD"]
  DD --> SG["R_SweepGuard drive and privacy interlock"]
  SG --> DEM["ECU-SY-DEM B22A1 and RXSWIN"]
  CAP["SWC-IF-GEST-CAP privacy state"] --> PE["R_PrivacyEvent gPTP stamp"]
  PE --> SOC["ECU-SY-SOC"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-GEST-D02`, `REQ-IF-GEST-SEC01`.

```mermaid
flowchart TD
  REQ["VISS or diagnostic request"] --> AUTH{"Authorisation claim and role valid"}
  AUTH -- "No" --> DENY["Deny by default and report IdsM event"]
  AUTH -- "Yes" --> PATH{"Path in variant allowlist"}
  PATH -- "No" --> DENY
  PATH -- "Yes" --> SVC{"0x2E or 0x31 requested"}
  SVC -- "No read only" --> READ["Serve 0x22 DID and 0x19 DTC snapshot"]
  SVC -- "Yes" --> LOCK{"PARK shutter open and no ASIL-B tell-tale"}
  LOCK -- "No" --> ABORT["Abort routine and retain safety events"]
  LOCK -- "Yes" --> EXEC["Authenticated write or calibration with dual-bank commit"]
  DENY --> SOC["gPTP security event"]
  ABORT --> SOC
```

**Sequence diagram (Diagram D12).** Unauthorised VISS access, privacy-shutter interlock and RXSWIN read (traces `UC-IF-GEST-05`, `REQ-IF-GEST-D02`).

```mermaid
sequenceDiagram
  participant APP as "QM cabin app"
  participant VISS as "SWC-IF-GEST-VISS"
  participant CAP as "SWC-IF-GEST-CAP"
  participant TST as "Workshop tester"
  participant DEM as "ECU-SY-DEM"
  APP->>VISS: VISS subscribe gesture_id without claim
  VISS->>VISS: R_VissAuth deny by default
  TST->>VISS: 0x29 Authentication then 0x31 depth calibration
  VISS->>CAP: Check PARK and shutter state
  CAP-->>VISS: Privacy shutter closed
  VISS-->>TST: Routine aborted with conditionsNotCorrect
  TST->>VISS: 0x22 read F190 F195 model version and RXSWIN DID
  VISS->>DEM: Read signed version and integrity validation data
  VISS-->>TST: Return RXSWIN record
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_GesturePermit` | In | Permitted `gesture_id` and restriction | Struct | Event | Signed internal permit |
| `CH_VissReq` | In | VSS/VISS get/subscribe with token | JSON over TLS | Event | mTLS + role claim [R5] |
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication (`0x27` legacy separate) |
| `CH_PrivacyEvt` | Out | gPTP-stamped shutter/privacy/security event | Struct | Event | MACsec + IdsM |

**Scheduling and calibration.** 50 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: variant allowlist per `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`, `0x85` never suppresses inhibition or privacy events *(assumption policy)*, RXSWIN DID readable over OBD [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unauthorised VISS subscription or spoofed intent | Gateway authorisation and firewall | Deny by default; security event | `U2101` + security event | `0x19` security-event read |
| Calibration requested while driving or shutter closed | `R_SweepGuard` interlock | Abort routine | `U3000` | `0x31` negative response `conditionsNotCorrect` |
| Interrupted model/variant flash | UCM power/resource check | Roll back to verified model and disable gesture channel | `U3000`, `U2101` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant SENS as "IR ToF sensor and shutter"
  participant GEST as "ECU-IF-GEST partitions"
  participant DMS as "ECU-AD-DMS"
  participant HUB as "HPC-CENTRAL"
  participant ICU as "ECU-IF-ICU and ECU-IF-IC"
  SENS->>GEST: Depth frame at 30 Hz illustrative with quality metadata
  DMS->>GEST: cabin_occ and gaze_plausible E2E
  GEST->>GEST: Classify confidence floor and ISO 15005 gate within 150 ms illustrative
  GEST->>HUB: Authorised VSS VISS gesture_id intent
  HUB->>ICU: Forward to HMI shell with glance-bounded confirmation
  Note over GEST,ICU: "On occlusion low confidence gaze away or E2E loss gesture channel fails silent"
  Note over GEST,ICU: "ASIL-B tell-tales on ECU-IF-IC always pre-empt gesture confirmation"
```

End-to-end intent budget *(illustrative pending OEM SOTIF sign-off)*: frame acquisition ≤ 30 ms → NPU inference ≤ 60 ms → confidence/debounce ≤ 30 ms → occupancy/ISO 15005 gate ≤ 10 ms → VSS/VISS + confirmation ≤ 20 ms, total ≤ 150 ms; service-discovery failover 100–500 ms *(illustrative)*. No value in this chain is a normative HMI FTTI; all remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-GEST` | Open gap / action |
|---|---|---|---|
| No public production specification exists for 3D hand-gesture classification; occupancy gating is an assumption | D5 web evidence §1.7 and §5 `CAL-D5-12` | Four SWCs, 85 % confidence floor, 30 Hz frame rate and `ECU-AD-DMS` occupancy gating are explicitly *(illustrative / assumption)* | Validate gesture vocabulary and confidence calibration with OEM human-factors and SOTIF testing |
| False gesture activation is an intended-function hazard without an electronic fault | ISO 21448:2022 [R15] | `SWC-IF-GEST-CLS` closed-set `unknown` class and `SWC-IF-GEST-GATE` inhibit branch implement SOTIF containment; no actuation authority | Complete SOTIF scenario catalogue covering occlusion, sunlight/IR interference and passenger gestures |
| Driver dialogue suitability and glance budgets constrain gesture feedback | ISO 15005:2017 [R7], ISO 15008:2017 [R8], NHTSA glance guidance [R16], ISO 16505 scope note [R9] | ISO 15005 dialogue gate, ISO 15008 legible confirmation and <= 2 s / <= 12 s glance envelope included; ISO 16505 mirror views explicitly owned by display path | Run in-vehicle glance and legibility study; confirm ISO 16505 exclusion in integration review |
| UN R10 07-series extends immunity to 6 GHz and requires an RF statement for fitted transmitters | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | IR/ToF front-end and harness covered by 20 MHz–6 GHz immunity; unintended gesture emission monitored during irradiation | Complete ALSE/BCI immunity test and paragraph 3.1.8 RF statement where applicable |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR cabin apps | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | Gesture intents published behind deny-by-default authorisation with security-event reporting | Confirm concrete VISS path catalogue, role claims and guest-pivot firewall rules |
| Privacy shutter and raw depth-frame confinement are engineering assumptions | D5 web evidence §1.7; ISO/SAE 21434 [R13]; UN R155 [R11] | Hardware shutter, visible recording indication and partition-local depth processing specified; `0x29` gates calibration | Verify hardware interlock cannot be bypassed by QM software and record TARA privacy assets |

---

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Specification of Communication Management (SOME/IP, DDS, MACsec, E2E protection) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
5. `[R5]` AUTOSAR Adaptive Platform R24-11 — Specification of Automotive API Gateway (VSS/VISS data-centric API for non-AUTOSAR clients, authorisation) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf — accessed 2026-12-26.
6. `[R6]` AUTOSAR Adaptive Platform R24-11 — Specification of Firewall and Specification of IdsM — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Firewall.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IdsM.pdf — accessed 2026-12-26.
7. `[R7]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
8. `[R8]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
9. `[R9]` ISO 16505:2019/Amd 1:2021 — Camera-monitor systems safety, ergonomics and performance (display-path scope boundary for mirror replacement views) — https://www.iso.org/standard/72000.html · https://www.iso.org/standard/79475.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 10, 07 series of amendments (in force 2025-06-12; consolidated EUR-Lex 2026/2583) — vehicle/ESA EMC immunity 20 MHz–6 GHz and paragraph 3.1.8 RF statement — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf · https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN via OBD, rollback/safe state) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
13. `[R13]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
14. `[R14]` ISO 26262-9:2018 — Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clauses 6–7 FFI and dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
15. `[R15]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
16. `[R16]` NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
17. `[R17]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
