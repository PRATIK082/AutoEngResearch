# SWC-IF-ICU-APPRT

**Parent ECU:** `ECU-IF-ICU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-icu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md).

### 5.4 `SWC-IF-ICU-APPRT` — Adaptive Runtime, Diagnostic & Update Agent

**Block architecture (Diagram D18).** Traces `REQ-IF-ICU-SEC01`–`SEC03`, `REQ-IF-ICU-D01`–`D03`, `REQ-IF-ICU-V02`, `REQ-IF-ICU-V03`. Integrates `ara::com`, `ara::diag` and `ara::ucm` [R1]–[R3], enforces MACsec/MKA and TLS pinning via `HPC-CENTRAL`, and mediates UDS / SOVD and A/B update staging.

```mermaid
flowchart LR
  CGW["HPC-CENTRAL MACsec VLAN and TLS tunnel"] --> SB["R_ServiceBind ara::com SOME/IP SD allowlist"]
  SB --> DD["R_DiagDispatch ara::diag UDS DoIP SOVD"]
  HSM["ECU-SY-HSM keys and signature"] --> AUTH["0x27 0x29 authentication and 0x2E coding"]
  AUTH --> DD
  DD --> DEM["ECU-SY-DEM and DID F190 F195"]
  UCM["ECU-SY-UCM and ECU-SY-OTA"] --> US["R_UcmStage A B verify and RXSWIN"]
  AUTH --> US
  US --> GATE{"PARK and no latched ASIL-B tell-tale"}
  GATE -- "Yes" --> ACT["Activate new slot and report version"]
  GATE -- "No" --> REJ["Defer staging and keep active slot"]
  DD --> SEC["R_SecEvent gPTP log to ECU-SY-SOC"]
  SB --> SEC
```

**Decision flowchart (Diagram D19).** Traces `REQ-IF-ICU-SEC03`, `REQ-IF-ICU-D03`, `REQ-IF-ICU-V03`.

```mermaid
flowchart TD
  REQ["Incoming diagnostic OTA or service request"] --> SOURCE{"MACsec and TLS pin verified"}
  SOURCE -- "No" --> QUAR["Quarantine and security event log"]
  SOURCE -- "Yes" --> AUTH{"0x29 or 0x27 authorization granted"}
  AUTH -- "No" --> NEG["UDS negative response and event log"]
  AUTH -- "Yes" --> TYPE{"Request type"}
  TYPE -- "Coding 0x2E" --> BANK["Dual-bank write bound to RXSWIN"]
  TYPE -- "Routine 0x31" --> DRIVE{"Safety-relevant drive state active"}
  DRIVE -- "Yes" --> ABORT["Abort routine with negative response"]
  DRIVE -- "No" --> RUN["Run display liveness or speaker sweep"]
  TYPE -- "OTA activation" --> PARK{"PARK and no latched ASIL-B tell-tale"}
  PARK -- "No" --> DEFER["Defer activation and retain active slot"]
  PARK -- "Yes" --> VER["Verify signature and resources then switch A B"]
  QUAR --> DEM["Report U2103 or U2101"]
  NEG --> DEM
```

**Sequence diagram (Diagram D20).** Authenticated diagnostic and A/B update (traces `UC-IF-ICU-06`, `UC-IF-ICU-07`, UN R155 M16 [R8], UN R156 [R9]).

```mermaid
sequenceDiagram
  participant TST as Workshop tester
  participant GW as ECU-NW-DIAG and ECU-SY-DCM
  participant APPRT as SWC-IF-ICU-APPRT
  participant WBRG as SWC-IF-ICU-WBRG
  participant UCM as ECU-SY-UCM and ECU-SY-OTA
  participant SOC as ECU-SY-SOC
  TST->>GW: DoIP 0x29 authentication request
  GW->>APPRT: Forward to SoftwareCluster diagnostic server
  APPRT->>APPRT: Verify HSM signature and certificate
  APPRT-->>TST: Positive 0x29 and 0x22 F190 F195 data
  UCM->>APPRT: Stage signed A B package with RXSWIN
  APPRT->>WBRG: Query latched ASIL-B tell-tale
  WBRG-->>APPRT: No latched tell-tale in PARK assumption
  APPRT->>UCM: Resource check and activation approval
  Note over APPRT,UCM: Interrupted activation rolls back to previous verified slot
  APPRT->>SOC: gPTP stamped security event and version record
```

**State machine (Diagram D21).** Traces `REQ-IF-ICU-V02`, `REQ-IF-ICU-V03`, `REQ-IF-ICU-SEC02`.

```mermaid
stateDiagram-v2
  [*] --> AP_BOOT
  AP_BOOT --> AP_RUN: Verified boot and MACsec link up
  AP_RUN --> AP_DIAG_SESSION: Authenticated 0x29 or 0x27 session
  AP_DIAG_SESSION --> AP_RUN: Session closed or timeout
  AP_RUN --> AP_OTA_STAGE: Signed package and RXSWIN received
  AP_OTA_STAGE --> AP_VERIFY: PARK and no latched ASIL-B tell-tale
  AP_VERIFY --> AP_RUN: Signature valid and A B switch committed
  AP_VERIFY --> AP_ROLLBACK: Verification or power cut failure
  AP_ROLLBACK --> AP_RUN: Previous verified slot active
  AP_OTA_STAGE --> AP_RUN: Safety tell-tale latched so staging deferred
  AP_RUN --> AP_QUARANTINE: Rogue SOME/IP SD or MACsec MKA failure
  AP_QUARANTINE --> AP_BOOT: Security reset and key re-agreement
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_SomeIpSd` | In/Out | SOME/IP-SD offers and `ara::com` events | Network byte order | Event | MACsec + firewall allowlist [R1][R4] |
| `CH_DiagReq` | In | UDS ISO 14229-1 over DoIP and SOVD HTTPS/TLS | ISO 14229 / REST | Event | `0x29` / `0x27` auth [R2] |
| `CH_UcmPackage` | In | Signed A/B SoftwareCluster image and RXSWIN | Binary + version | Event | Signature + HSM + rollback [R3][R9] |
| `CH_SafetyLatch` | In | Latched ASIL-B tell-tale status from `WBRG` | Boolean | Event | Safety-island direct wire |
| `CH_DemEvent` | Out | DTC, DID `F190`/`F195`, gPTP snapshot | AUTOSAR DM | Event | Diagonal DM instance per SoftwareCluster [R2] |
| `CH_SecEvent` | Out | Security event to `ECU-SY-SOC` | gPTP-stamped record | Event | UN R155 para 7.3.7 [R8] |

**Scheduling and calibration.** Diagnostic dispatch 20 ms *(illustrative)*, UCM staging event-driven with resource check before activation; DoIP TCP port 13400 shared by per-SoftwareCluster diagnostic server instances [R2]. Calibration: UDS session activation < 2 s *(illustrative)*, `0x29` / `0x27` retry lockout *(assumption)*, MKA re-key threshold per AUTOSAR guidance [R4], RXSWIN version string binding *(assumption)*, `0x85` safety-event mask permanently denied.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Rogue SOME/IP-SD or MACsec MKA failure | Allowlist and MKA state monitor | Quarantine peer; keep safety bridge intact | `U2103` | `0x19` security event; SOVD error response |
| TLS certificate pin rejection | Mutual TLS 1.3 handshake via `HPC-CENTRAL` | Drop channel; no content injection | `U2103` | `0x22` DID `F195`; log to `ECU-SY-SOC` |
| Invalid or interrupted A/B image | Signature, resource check and verified boot | Rollback to previous verified slot | `U2101`, `B1342` | `0x31` / `0x29` auth; RXSWIN readback |
| Unauthorized coding or routine during drive | `0x29` / `0x27` denial and drive-state gate | Negative response; dual-bank unchanged | `U2101` | `0x2E` / `0x31` negative response `0x33`/`0x22` *(illustrative)* |

---

## 6. End-to-End Timing and Safe-State Summary

Diagram D22 — boot-order and warning timing view (traces `REQ-IF-ICU-P01`, `REQ-IF-ICU-P03`, `REQ-IF-ICU-S03`):

```mermaid
sequenceDiagram
  participant PWR as ECU-EN-PWR
  participant ISL as Safety island VMRM and WBRG
  participant QM as QM guest SHELL
  participant PANEL as Centre display and cluster
  PWR->>ISL: KL30 wake and independent supply stabilised
  ISL->>PANEL: Direct fail-safe tell-tale surface ready first
  ISL->>QM: Release verified guest boot
  QM->>ISL: Compositor handshake and frame_live established
  Note over ISL,QM: QM welcome surface only after safety surface confirmed
  ISL->>QM: Valid E2E warning packet arrives
  QM->>PANEL: Composite warning surface within 20 ms illustrative
  Note over ISL,PANEL: On frame ack miss ISL bypasses QM and drives direct panel pattern
```

End-to-end FTTI budget *(illustrative pending OEM HARA)*: E2E reception and verification ≤ 2 ms → warning arbitration ≤ 2 ms → compositor or direct panel presentation ≤ 10 ms → acoustic chime request ≤ 5 ms, total < 20 ms; touch-to-photon ≤ 50 ms under concurrent media and navigation load *(illustrative)*. All values remain open calibration items in the D5 calibration ledger.

---

## Reality Cross-Check

| Cross-check item | Public-source anchor | Assessment for `ECU-IF-ICU` | Open gap / action |
|---|---|---|---|
| Mixed-criticality HMI needs FFI evidence, not only hypervisor pre-certification | ISO 26262-9:2018 Clause 5.4.3, 5.4.10, Clause 6–7 [R7] | ASIL-B(B) + QM(B) decomposition is permitted only with dependent-failure analysis and independence evidence; arbitration switching retains ASIL-B(B) | Complete DFA and IOMPU violation campaign before claiming decomposition benefit |
| Driver dialogue and visual presentation are standardised but not timing-normative | ISO 15005:2017 [R5], ISO 15008:2017 [R6] | Dialogue priority, simplicity, error tolerance, contrast, character dimensions and image instability are addressed in `SHELL`; 20 ms FTTI and 50 ms touch budgets are engineering targets *(illustrative)* | Validate glance and legibility in vehicle with ISO 15008 test procedures; do not cite 20 ms as a normative HMI limit |
| AP R24-11 features used by the ICU are real standard concepts | AUTOSAR AP R24-11 Release Overview and SWS Diagnostics [R1][R2] | MACsec, IEEE 1722 signal-service translation, transport-fault handling, per-SoftwareCluster diagnostic servers sharing DoIP and SOVD match [R1][R2] | Confirm stack vendor conformance to R24-11 and DoIP amendment 2023 protocol version 4 |
| Secure update and forensic logging are type-approval obligations | UN R155 [2025/5] para 7.3.3, 7.3.7, Annex 5 Table B2 M11/M16 [R8]; UN R156 [R9] | HSM key storage, authenticated A/B staging, RXSWIN binding and gPTP-stamped security events map to M11/M16 and SUMS | Confirm rollback timing and security-event privacy handling with CSMS |
| Boot-order and power numbers are not published by OEMs | D5 web evidence §3 *(illustrative / assumption)* | 25–60 W active, < 0.5 W sleep, 105 degC junction and <= 2 s usable boot are engineering placeholders | Measure on selected SoC, panel set and thermal solution; revise before series calibration |
| Catalogue stack tags include proprietary OS names | Catalogue §6 | This dossier uses neutral generic terms (QM rich OS guest, Type-1 hypervisor) to keep vendor neutrality; mapping to a concrete certified VMM and QM OS remains a platform decision | Reconcile generic stack tags with platform selection in variant coding record |

---
`ECU-IF-ICU` tell-tale integrity and render-deadline controls address `G5-017`, `G5-018`, `G5-021`, `G5-022`, `W7-005` and `W7-007` on shared-SoC QM–ASIL coexistence.

## References

1. `[R1]` AUTOSAR Adaptive Platform R24-11 — Release Overview (IEEE 1722 signal-service translation, transport fault conditions, MACsec support, DDS protocols) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — accessed 2026-12-26.
2. `[R2]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, SoftwareCluster diagnostic servers, authorization, SecurityEvents) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26.
3. `[R3]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
4. `[R4]` AUTOSAR Adaptive Platform R24-11 — Explanation of MACsec and MKA Protocols implementation and configuration guidelines (IEEE 802.1AE, MKA, VLAN bypass, re-key, security-event logging) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf — accessed 2026-12-26.
5. `[R5]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
6. `[R6]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
7. `[R7]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 decomposition schemas, Clause 5.4.10 independence, Clause 6 coexistence/FFI, Clause 7 dependent failures) — https://cdn.standards.iteh.ai/samples/68391/7f1f8b606da34860b3fc4f463cdb1590/ISO-26262-9-2018.pdf — accessed 2026-12-26.
8. `[R8]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system (para 7.3.3, 7.3.7, Annex 5 Table A1 threats 12.1–13.1 and Table B2 mitigations M16/M11/M3) — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005 — accessed 2026-12-26.
9. `[R9]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
10. `[R10]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (TARA and lifecycle requirements) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 144 — Accident Emergency Call Systems (context for retained eCall safety surface during cockpit load shedding) — https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 10, 07 series of amendments — Uniform provisions concerning the approval of vehicles with regard to electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf — accessed 2026-12-26.

Internal baseline (relative links, resolved): [D5 domain V-Model](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
