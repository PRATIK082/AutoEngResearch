# SWC-IF-UWB-REP

**Parent ECU:** `ECU-IF-UWB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-uwb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md).

### 5.4 `SWC-IF-UWB-REP` — SecOC Verdict, Diagnostics and Calibration Gate

**Block architecture (Diagram D18).** Traces `REQ-IF-UWB-S01`, `REQ-IF-UWB-D01`–`D03`, `REQ-IF-UWB-I02`.

```mermaid
flowchart LR
  ZONE["Zone verdict from GEO"] --> VG["R_SecocVerdict MAC and counter"]
  HEALTH["Anchor health from GEO and STS"] --> AH["R_AnchorHealth"]
  STATE["E2E power_mode and drive_state"] --> CG["R_CalibrationGate"]
  AUTH["0x29 or 0x27 authorization"] --> CG
  VG -- "grant or fail deny" --> DKEY["ECU-IF-DKEY and ECU-BD-PEPS"]
  VG -- "fail deny" --> DEM["B2421 B2422 B2423"]
  CG -- "0x31 routine" --> CAL["Anchor CIR and ToF calibration"]
  CG -- "drive active" --> NRC["Negative response and abort"]
  AH --> SOC["ECU-SY-SOC and ECU-SY-DEM"]
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-UWB-S01`, `REQ-IF-UWB-D03`.

```mermaid
flowchart TD
  VERDICT["Zone verdict received"] --> OK{"All inputs pass and SecOC fresh"}
  OK -- "No" --> DENY["Emit fail-deny verdict and latch DFC"]
  OK -- "Yes" --> GRANT["Emit SecOC range_verdict grant"]
  REQ31["0x31 calibration request"] --> AUTH{"0x29 or 0x27 passed and PARK state"}
  AUTH -- "No" --> NRC["Negative response and no calibration"]
  AUTH -- "Yes" --> CAL["Run bounded anchor calibration"]
  DENY --> SOC["gPTP event and Dem snapshot"]
```

**Sequence diagram (Diagram D20).** Authorised passive entry and diagnostic calibration (traces `UC-IF-UWB-01`, `UC-IF-UWB-07`).

```mermaid
sequenceDiagram
  participant DKEY as ECU-IF-DKEY
  participant SESS as SWC-IF-UWB-SESS
  participant GEO as SWC-IF-UWB-GEO
  participant REP as SWC-IF-UWB-REP
  participant PEPS as ECU-BD-PEPS
  DKEY->>SESS: Valid URSK and session trigger
  SESS->>GEO: Scheduled HRP STS slots
  GEO->>REP: Zone pass and uwb_range below bound
  REP->>PEPS: SecOC range_verdict with freshness counter
  PEPS-->>REP: Unlock granted subject to DKEY token
  Note over REP,PEPS: Diagnostic 0x31 is rejected while drive state is active
```

**State machine (Diagram D21).** Traces `REQ-IF-UWB-S01`, `REQ-IF-UWB-D03`.

```mermaid
stateDiagram-v2
  state "Verdict Denied" as DENIED
  state "Verifying Inputs" as VERIFYING
  state "Verdict Granted" as GRANTED
  state "Calibration Active" as CAL_ACTIVE
  [*] --> DENIED
  DENIED --> VERIFYING: Fresh zone verdict and E2E state valid
  VERIFYING --> DENIED: Any check or SecOC freshness fails
  VERIFYING --> GRANTED: All checks pass
  GRANTED --> DENIED: Session closed or fault latched
  VERIFYING --> CAL_ACTIVE: Authenticated 0x31 in PARK
  CAL_ACTIVE --> DENIED: Calibration aborted or complete with fail-deny default
```

**Inputs / outputs.** `CH_ZoneVerdict`, `CH_AnchorHealth`, `CH_VehState` (E2E from `ECU-IF-CDC`), `CH_KeyToken` handoff coordination with `ECU-IF-DKEY` (SecOC out to `ECU-BD-PEPS`), `CH_SecEvent` (out to `ECU-SY-SOC`). `0x85` denied for ranging-integrity and security events; DTCs `B2421`, `B2422`, `B2423`, `B2424`, `B2410`, `U0100`, `U3000` *(illustrative)*.

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — BLE authentication to SecOC range verdict and fail-deny path (traces `REQ-IF-UWB-P01`, `REQ-IF-UWB-S01`, `REQ-IF-UWB-SEC01`):

```mermaid
sequenceDiagram
  participant PHONE as Handset secure element
  participant DKEY as ECU-IF-DKEY
  participant SESS as SWC-IF-UWB-SESS
  participant STS as SWC-IF-UWB-STS
  participant GEO as SWC-IF-UWB-GEO
  participant REP as SWC-IF-UWB-REP
  participant PEPS as ECU-BD-PEPS
  DKEY->>SESS: BLE authentication and URSK below 12 h illustrative max
  SESS->>STS: HRP STS ranging slots with rolling counter
  STS->>GEO: CIR first path and ToF metrics below 60 ms illustrative
  GEO->>REP: Zone pass and quorum valid illustrative
  REP->>PEPS: SecOC range_verdict below 40 ms illustrative
  Note over REP,PEPS: Any ghost peak replay or sync loss holds fail-deny
```

End-to-end ranging budget *(illustrative pending OEM HARA and TARA)*: HRP STS burst and CIR screening <= 35 ms → anchor sync and geometry fusion <= 25 ms → SecOC `range_verdict` issuance <= 40 ms, total < 100 ms; periodic ranging burst period 20–100 ms *(illustrative)* with parked quiescent < 100 µA per 12 V ECU *(sourced OEM target)* [R6]. The 12-hour ranging-key lifetime is a published CCC design value [R2]; the ±2 mm unobstructed ToF accuracy and 98.34% outdoor LoS distance-reduction detection rate are literature/disclosure results [R7][R8] and **not** serial-production guarantees. All timing, detection-rate and geometry figures remain open items in the D5/D4 calibration ledgers.

---

## 7. Safety, Security, Diagnostics and Calibration

| Topic | Concrete allocation and caveat | Status |
|---|---|---|
| HARA / ASIL / FTTI | Anchor radio and geometry are QM with an ASIL-B *(illustrative pending OEM HARA)* interface to the drive-permission inhibit gate in `ECU-IF-DKEY` / `ECU-BD-PEPS`; FTTI for false proximity grant is an open OEM calibration item *(assumption)* | `**Status**: Approved` baseline, HARA open |
| DFA / SEooC-FFI | ISO 26262-9:2018 Clause 5.4.9, 5.4.10, Clause 6–7 FFI evidence required between QM anchor/comms guests and the ASIL-B *(illustrative)* inhibit consumer; no ASIL claim from HSM or hypervisor alone [R12] | `**Status**: Approved` method, DFA open |
| SOTIF (ISO 21448:2022) | Unintended inhibit from anchor occlusion, body shielding and RF coexistence without internal fault, with NFC/physical-key recovery *(assumption)* [R16] | `**Status**: Approved` scope, triggers open |
| TARA / UN R155 | Ghost-peak distance reduction, STS forgery, replay/relay, rogue anchor, URSK extraction and backbone spoofing; UN R155 Annex 5 M11 key storage and M16 secure update [R9][R10] | `**Status**: Approved` scope, penetration campaign open |
| UN R116 / UN R162 boundary | UN R116 para 1.9 excludes radio transmission frequencies; immobiliser type approval (UN R116 Part IV / UN R162) belongs to `ECU-BD-PEPS`, while UWB/CIR/STS integrity is an ISO/SAE 21434 TARA control [R4][R5] | `**Status**: Approved` boundary |
| UN R156 01 series | Signed A/B update, rollback to fail-deny, RXSWIN binding and authenticated `0x2E` anchor calibration; 01 series in force 2026-06-04 [R11] | `**Status**: Approved` policy |
| Diagnostic UDS `0x27` vs `0x29` | ISO 14229-1:2026 §9.4 `0x27` SecurityAccess (seed/key, legacy tools) is **distinct** from §9.6 `0x29` Authentication (APCE / ACR, certificate-based); `0x29` is preferred for `0x2E` anchor calibration coding and `0x31` ranging calibration, `0x27` retained for backward-compatible service tools [R13] | `**Status**: Approved` distinction |

DTC / UDS allocation *(illustrative OEM assignments, pending diagnostic specification sign-off)*:

| DTC *(illustrative)* | Trigger | Safe-state response | UDS handling |
|---|---|---|---|
| `B2421` | Distance / geometry bound violation or trilateration residual out of range | Fail-deny `range_verdict` | `0x19` snapshot; `0x85` cannot clear inhibit |
| `B2422` | CIR early-peak / ghost-peak or STS correlation failure | Reject burst and fail-deny | gPTP-stamped event to `ECU-SY-SOC` |
| `B2423` | Anchor sync loss or gPTP timestamp drift | Exclude anchors or fail-deny | `0x22` sync telemetry; `0x31` recalibration after auth |
| `B2424` | Anchor antenna/coax line cut or open/short | Exclude anchor if quorum holds *(assumption)* | `0x19` occurrence/ageing counter |
| `B2410` | URSK expired (> 12 h [R2]), revoked, or HSM tamper | Destroy session key and fail-deny | `0x29`/`0x27` required before recovery |
| `U0100` | Lost communication with ranging master / `ECU-IF-DKEY` | Fail-deny on timeout | `0x10` / `0x19` gateway routing |
| `U2103` | Low-voltage crank dip or shed_level active | Suspend ranging; retain wake | `0x22` power_mode snapshot |
| `U3000` | Internal anchor/DSP hardware fault | Fail-deny and anchor isolation | `0x19` + `0x31` self-test after auth |

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-UWB` | Open gap / action |
|---|---|---|---|
| CCC Digital Key Release 3.0 authenticates over BLE, uses UWB secure ranging and retains NFC low-battery backup | CCC R3.0 announcement [R1]; CCC whitepaper [R2] | `SESS` / `STS` / `GEO` own the UWB ranging half while `ECU-IF-DKEY` owns BLE auth, certificates and NFC backup; no duplicated token gate | Confirm anchor-to-`ECU-IF-DKEY` handoff timing and zone semantics |
| Ranging keys are derived from the CCC handshake, stored in a secure element and limited to 12 hours | CCC whitepaper [R2]; CCC Common Criteria PP [R21] | `REQ-IF-UWB-P03` and `SESS` enforce <= 12 h URSK lifetime, revocation and HSM destruction | Complete key-lifecycle and revocation-latency verification with `ECU-SY-PKI` |
| IEEE 802.15.4z HRP UWB with STS is the anti-relay ranging basis | CCC UWB spectrum position [R3]; Keysight PEPS test [R6] | `R_StsCorrelate` validates STS and `R_CirPlausibility` extracts first path against relay amplification | Complete calibrated relay/replay penetration campaign |
| UWB TOF reported accurate to about ±2 mm unobstructed; narrowband relay demonstrated at ~100 m | EP2800068 A2 [R7]; D4 web evidence §1 | Used as a literature benchmark in `REQ-IF-UWB-P02`, **not** as a serial-production accuracy claim | Measure real-vehicle multipath accuracy and zone false-accept rate |
| HRP UWB physical-layer distance-reduction ("ghost peak") remains possible; a 2024 study reported 98.34% average detection rate outdoor LoS | IEEE 2024 HRP UWB ranging security [R8]; D4 G-06 | `R_GhostPeakDetect` screens early CIR peaks and `GEO` cross-checks geometry; a 98.34% research rate is **not** claimed as a production guarantee | Define OEM detection/false-alarm targets and validate across indoor/outdoor body shielding |
| UN R116 para 1.9 excludes radio transmission frequencies; UN R162 governs immobiliser equivalence | UN R116 Rev.1 [R4]; Transport Canada background [R5]; D4 G-06 | Immobiliser approval stays with `ECU-BD-PEPS`; UWB/CIR/STS is a TARA countermeasure, separating type approval from radio security | Confirm immobiliser approval path and mechanical key fallback with type-approval authority |
| Distributed UWB anchors are physically deployed around the vehicle rather than colocated in one radio module | D5 web evidence §1.6 (LG and ACTIA TCU teardown evidence) [R20]; D4 G-06 | `G2` and §1.1 place 4–8 anchors across four ZCUs with a `ZCU-FL` ranging master | Complete CAL-D5-11 anchor geometry, antenna placement and relay test plan |
| Parked current is µA-class per 12 V ECU and UWB burst duty cycle must be budgeted separately | D4 G-01; Keysight PEPS test [R6]; LV 124 reference | `REQ-IF-UWB-E02` separates < 100 µA quiescent *(sourced target)* from 20–100 ms ranging bursts *(illustrative)* | Measure LV 124 E-19 after 2 h soak with periodic ranging enabled |
| UN R10 07-series EMC and paragraph 3.1.8 RF statement directly govern UWB antenna design | UN R10 07 series [R15]; D5 web evidence §1.8 | `REQ-IF-UWB-E01` and `REQ-IF-UWB-I03` require 20 MHz–6 GHz immunity, no false grant under BCI and per-market RF statement | Confirm antenna placement, TX power and RF statement per market |
| `0x27` and `0x29` are distinct UDS services in ISO 14229-1:2026 | ISO 14229-1:2026 §9.4 and §9.6 [R13] | `0x29` APCE/ACR preferred for calibration/coding authorization; `0x27` retained for legacy tools | Record UDS edition per ECU and tester in diagnostic specification |
| UN R155/R156 security and update obligations apply to anchor firmware | UN R155 [2025/5] [R10], UN R156 01 series [R11] | HSM key storage, gPTP-stamped security events, authenticated coding, signed A/B staging and RXSWIN DID map to CSMS/SUMS | Confirm rollback timing, key lifecycle and privacy handling with CSMS |

---

## References

1. `[R1]` Car Connectivity Consortium — CCC Publishes Digital Key Release 3.0 (BLE authentication, UWB hands-free passive access and engine start, NFC low-battery backup, mobile device secure element) — https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/ — accessed 2026-12-26.
2. `[R2]` CCC Digital Key Whitepaper Approved v2.1 (secure element applet, UWB time-of-flight secure ranging, ranging keys derived from authentication handshake with 12-hour lifetime) — https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf — accessed 2026-12-26.
3. `[R3]` CCC UWB Spectrum Regulatory Position (IEEE 802.15.4z HRP UWB secure ranging with STS, relay-attack resistance) — https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf — accessed 2026-12-26.
4. `[R4]` UN Regulation No. 116 Rev.1 — Uniform provisions concerning the protection of motor vehicles against unauthorised use (Part IV immobiliser; paragraph 1.9 radio-frequency exclusion) — https://unece.org/sites/default/files/2023-09/R116r1e.pdf — accessed 2026-12-26.
5. `[R5]` Transport Canada — Background document on vehicle immobilizers (UN R162 immobiliser equivalence and R155 context) — https://tc.canada.ca/en/corporate-services/consultations/updating-canada-s-theft-protection-options-new-vehicles/background-vehicle-immobilizers — accessed 2026-12-26.
6. `[R6]` Keysight — UWB PEPS Functional Test Solution 5992-1964 (>500 MHz bandwidth, <2 ns pulses, ToF proximity zones, 20–100 ms ranging burst, <100 µA per 12 V ECU OEM parked-current target) — https://www.keysight.com/us/en/assets/7018-05519/brochures/5992-1964.pdf — accessed 2026-12-26.
7. `[R7]` EP2800068 A2 — Relay attack prevention for passive entry and start system using UWB (ToF accuracy about ±2 mm unobstructed) — https://data.epo.org/publication-server/rest/v1.2/publication-dates/20141105/patents/EP2800068NWA2/document.pdf — accessed 2026-12-26.
8. `[R8]` IEEE Xplore — Enhancing Security of HRP UWB Ranging System (2024; physical-layer distance-reduction attack, 98.34% average detection rate outdoor line-of-sight with dedicated countermeasure) — https://ieeexplore.ieee.org/document/10663712 — accessed 2026-12-26.
9. `[R9]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 TARA, CSIA, incident response) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table B2 M11 key storage, M16 secure update) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 156 (01 series, in force 2026-06-04) — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state, para 7.2.1.2.2) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
12. `[R12]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9, 5.4.10, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
13. `[R13]` ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), Part 1: Application layer (§9.4 SecurityAccess 0x27, §9.6 Authentication 0x29 with APCE and ACR) — https://www.iso.org/standard/87962.html · https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B14229-1-2026.pdf — accessed 2026-12-26.
14. `[R14]` AUTOSAR CP SWS Secure Onboard Communication (SecOC) R24-11 — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf — accessed 2026-12-26.
15. `[R15]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility (20 MHz–6 GHz immunity, para 3.1.8 RF statement) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.
16. `[R16]` ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html — accessed 2026-12-26.
17. `[R17]` LIN Consortium — LIN Specification Package Revision 2.2A (normative wake pulse 250 µs–5 ms) — https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf — accessed 2026-12-26.
18. `[R18]` ISO 16750-2:2023 — Road vehicles, Environmental conditions and tests for electrical and electronic equipment, Part 2: Electrical loads — https://www.iso.org/standard/76119.html — accessed 2026-12-26.
19. `[R19]` AUTOSAR Foundation Release Overview R26-11 (published 2026-12-01, current standards baseline) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.
20. `[R20]` D5 web-evidenced reality cross-check (distributed UWB anchors, TCU integration, CCC R3, CAL-D5-11, GAP-D5-03/11) — [../web-evidence/05-infotainment-connectivity-hmi.md](../web-evidence/05-infotainment-connectivity-hmi.md) — accessed 2026-12-26.
21. `[R21]` Common Criteria Protection Profile — Car Connectivity Consortium Digital Key (UWB Ranging Secret Key lifecycle and revocation/destruction bound) — https://commoncriteriaportal.org/nfs/ccpfiles/files/ppfiles/pp0119V2b_pdf.pdf — accessed 2026-12-26.
22. `[R22]` D4 web-evidenced boundary cross-check (G-06 UWB distance-bounding vs UN R116/R162 immobiliser scope, G-01 parked-current allocation, distance-reduction caveat) — [../web-evidence/04-body-comfort-lighting.md](../web-evidence/04-body-comfort-lighting.md) — accessed 2026-12-26.
23. `[R23]` Discovery provenance — [missing-ecu-discovery.md §2–§3](../audits/missing-ecu-discovery.md) (rank 11, `ECU-IF-UWB`, P1) — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Sibling ECU-IF-DKEY](./ecu-if-dkey.md) · [Sibling ECU-IF-WIFI](./ecu-if-wifi.md).
