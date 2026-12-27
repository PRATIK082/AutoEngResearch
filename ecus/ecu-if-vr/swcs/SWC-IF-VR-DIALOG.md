# SWC-IF-VR-DIALOG

**Parent ECU:** `ECU-IF-VR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

### 5.4 `SWC-IF-VR-DIALOG` — ISO 15005 Dialogue, Audio Focus and Diagnostics

**Block architecture (Diagram D10).** Traces `REQ-IF-VR-P03`, `REQ-IF-VR-D01`–`D03`, `REQ-IF-VR-SEC03`. `R_DialogState` manages prompt timing, error recovery and controllability under ISO 15005 [R7]; `R_DuckReq` requests TTS ducking from `ECU-IF-AUD` without pre-empting safety chimes; `R_DiagDispatch` provides UDS ISO 14229-1 over DoIP/SOVD with `0x29` Authentication, `0x31` calibration interlock and RXSWIN reporting [R2][R12].

```mermaid
flowchart LR
  DISP["SWC-IF-VR-DISPATCH permitted intent"] --> DS["R_DialogState ISO 15005"]
  DS --> DR["R_DuckReq to ECU-IF-AUD"]
  DS --> ICU["ECU-IF-ICU visual confirmation ISO 15008"]
  TST["Workshop tester over DoIP"] --> DD["R_DiagDispatch UDS SOVD"]
  DD --> SG["R_SweepGuard drive and mute interlock"]
  SG --> DEM["ECU-SY-DEM DTC and RXSWIN"]
  WAKE["SWC-IF-VR-WAKE privacy state"] --> PE["gPTP privacy event"]
  PE --> SOC["ECU-SY-SOC"]
```

**Decision flowchart with fail-safe branch (Diagram D11).** Traces `REQ-IF-VR-D02`, `REQ-IF-VR-P03`.

```mermaid
flowchart TD
  REQ["Prompt or diagnostic request"] --> WARN{"ASIL-B tell-tale or safety chime active"}
  WARN -- "Yes" --> SUP["Fail-safe suppress TTS and visual confirmation"]
  WARN -- "No" --> SVC{"Diagnostic 0x2E or 0x31 requested"}
  SVC -- "No" --> OK["Serve ISO 15005 prompt or 0x22 DID read"]
  SVC -- "Yes" --> AUTH{"0x29 Authentication passed"}
  AUTH -- "No" --> DENY["Deny by default and report IdsM event"]
  AUTH -- "Yes" --> LOCK{"PARK unmuted and no warning latched"}
  LOCK -- "No" --> ABORT["Abort routine and retain safety events"]
  LOCK -- "Yes" --> EXEC["Execute authenticated calibration or coding"]
  SUP --> DEM["Store interlock event"]
  DENY --> SOC["gPTP security event"]
  ABORT --> SOC
```

**Sequence diagram (Diagram D12).** Warning pre-emption, authenticated calibration abort and RXSWIN read (traces `UC-IF-VR-06`, `REQ-IF-VR-D02`).

```mermaid
sequenceDiagram
  participant DISP as "SWC-IF-VR-DISPATCH"
  participant DIA as "SWC-IF-VR-DIALOG"
  participant AUD as "ECU-IF-AUD"
  participant TST as "Workshop tester"
  participant DEM as "ECU-SY-DEM"
  DISP->>DIA: Permitted navigation voice reply
  DIA->>AUD: Request media ducking for TTS
  Note over DIA,AUD: "Safety chime always pre-empts TTS"
  TST->>DIA: 0x29 Authentication then 0x31 mic ASR calibration
  DIA->>DIA: R_SweepGuard checks PARK and mute state
  DIA-->>TST: Routine aborted with conditionsNotCorrect
  TST->>DIA: 0x22 read F190 F195 model version and RXSWIN DID
  DIA->>DEM: Read signed version and integrity validation data
  DIA-->>TST: Return RXSWIN record
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_VoicePermit` | In | Permitted `voice_intent` | Struct | Event | Signed internal permit |
| `CH_UdsReq` | In | UDS ISO 14229-1 over DoIP / SOVD | Service PDU | Event | `0x29` Authentication (`0x27` legacy separate) |
| `CH_DuckCmd` | Out | TTS duck request and priority | Enum | Event | QM request to `ECU-IF-AUD` |
| `CH_VisConfirm` | Out | ISO 15008 legible confirmation state | Struct | Event | VSS/VISS authorised path |
| `CH_PrivacyEvt` | Out | gPTP-stamped privacy/security event | Struct | Event | MACsec + IdsM |

**Scheduling and calibration.** 50 ms cyclic *(illustrative)* plus event driven; diagnostic session activation < 2 s *(illustrative)*. Calibration: ISO 15005 prompt timeout 2 s *(assumption)*, error-retry count 2 *(assumption)*, `0x85` never suppresses inhibition or privacy events *(assumption policy)*, RXSWIN DID readable over OBD [R12].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| TTS or visual confirmation conflict with warning | ISO 15005 priority arbitration | Suppress prompt; request ducking | `U2101` | `0x19` snapshot; `0x85` denied for safety events |
| Unauthorised `0x2E` / `0x31` | `0x29` Authentication check | Reject request; security event | `U2101` + security event | `0x19` security-event read |
| Interrupted model/variant flash | UCM power/resource check | Roll back to verified model | `U3000`, `U2101` | `0x22` RXSWIN read; `0x10` extended session |

---

## 6. End-to-End Timing and Safe-State Summary

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant VR as "ECU-IF-VR partitions"
  participant DMS as "ECU-AD-DMS"
  participant HUB as "HPC-CENTRAL"
  participant HMI as "ECU-IF-ICU and ECU-IF-AUD"
  MIC->>VR: A2B 48 kHz PCM and hardware mute state
  VR->>VR: Wake word within 200 ms and local ASR within 800 ms illustrative
  DMS->>VR: cabin_occ and gaze_plausible E2E
  VR->>HUB: Authorised VSS VISS voice_intent with confidence
  HUB->>HMI: Forward with glance-bounded confirmation and TTS ducking
  Note over VR,HMI: "On mute gaze away low confidence or E2E loss voice channel fails silent"
  Note over VR,HMI: "ASIL-B tell-tales and safety chimes always pre-empt TTS and confirmation"
```

End-to-end voice budget *(illustrative pending OEM SOTIF sign-off)*: wake spotting ≤ 200 ms → local NPU ASR ≤ 500 ms → confidence/debounce ≤ 50 ms → occupancy/ISO 15005 gate ≤ 20 ms → VSS/VISS + confirmation ≤ 30 ms, total ≤ 800 ms for local intents; cloud fallback ≤ 2 s *(illustrative)*; A2B microphone transport < 50 µs at 48 kHz [R16]. No value in this chain is a normative HMI FTTI; all remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-VR` | Open gap / action |
|---|---|---|---|
| No public production specification for the exact VR SWC split or wake thresholds | D5 web evidence §1.7 and §5 `CAL-D5-12`, `CAL-D5-14` | Four SWCs, 90 % wake floor, 85 % ASR confidence floor and 800 ms / 2 s budgets are *(illustrative / assumption)* | Calibrate against selected NPU model, cab noise and OEM human-factors study |
| Cloud ASR privacy and back-end spoofing are explicit TARA assets | ISO/SAE 21434:2021 [R13], UN R155 [2025/5] [R11], ISO 21448:2022 [R15] | Hardware mute interlock, visible recording indication, mTLS 1.3 pinning and gPTP privacy events model both security and SOTIF containment | Complete TARA for cloud ASR and validate hardware mute cannot be bypassed by QM software |
| ISO 15005 dialogue suitability constrains voice; ISO 15008 constrains visual confirmation | ISO 15005:2017 [R7], ISO 15008:2017 [R8], NHTSA glance guidance [R17], ISO 16505 scope note [R9] | Dialogue state, error recovery, glance budget and ISO 16505 display-path exclusion included | Verify in-vehicle dialogue compliance and glance limits; confirm ISO 16505 ownership in review |
| UN R10 07-series extends immunity to 6 GHz and requires an RF statement for fitted transmitters | UN R10 07 series [R10]; consolidated EUR-Lex 2026/2583 | Microphone return and wake path qualified over 20 MHz–6 GHz with unintended-wake monitoring | Run ALSE/BCI immunity with active wake-word and complete paragraph 3.1.8 RF statement where applicable |
| ISO 15118-20 governs V2G charging communication, not voice command authority | ISO 15118-20:2022 + Amd 1:2026 (TLS 1.3 for every session, Plug and Charge, bidirectional transfer) [R18] | Spoken charging queries are read-only intents via `HPC-CENTRAL`; credentials and control stay in `ECU-EN-ISO15118` | Confirm no charging-command service is reachable via VSS/VISS from QM voice apps |
| AUTOSAR AP R24-11 VSS/VISS gateway protects non-AUTOSAR cabin clients | AUTOSAR AP R24-11 Automotive API Gateway [R5], Firewall/IdsM [R6] | Voice intents published behind deny-by-default authorisation and security-event reporting | Confirm VISS path catalogue, role claims and `0x85` exclusion of inhibition/privacy events |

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
16. `[R16]` A2B single-main multi-subordinate automotive audio bus — AD2426/27/28 datasheet (50 Mbps, < 50 µs at 48 kHz, 16-bit control CRC) — https://www.analog.com/media/en/technical-documentation/data-sheets/ad2426-ad2427-ad2428.pdf — accessed 2026-12-26.
17. `[R17]` ISO 16750-2 cold-crank example (2.8 V for 15 ms before recovery to 6 V) and NHTSA visual-manual driver distraction guidelines (<= 2 s single glance, <= 12 s cumulative eyes-off-road) — https://www.analog.com/en/resources/technical-articles/dont-get-cold-feet-with-your-asilb-coldcrank-specifications.html · https://federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices — accessed 2026-12-26.
18. `[R18]` ISO 15118-20:2022 + ISO 15118-20:2022/Amd 1:2026 — Vehicle to grid communication interface (TLS 1.3 for every session, Plug and Charge, bidirectional power transfer) — https://www.iso.org/standard/77845.html · https://www.iso.org/standard/87920.html — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
