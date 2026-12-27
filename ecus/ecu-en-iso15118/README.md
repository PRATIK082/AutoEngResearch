# ECU-EN-ISO15118 ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

# ECU-EN-ISO15118 — EVCC / ISO 15118 Comms vECU (in-vehicle): Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-ISO15118` · **Canonical name:** `EVCC / ISO 15118 Comms vECU (in-vehicle)` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Domain handbook](../README.md)

**Calibration rule:** every ASIL, FTTI, timer, cipher, curve and threshold value not quoted verbatim from a cited public source is marked *(illustrative)* or *(assumption)*. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and EVCC / SECC role split

`ECU-EN-ISO15118` is the **in-vehicle EVCC (Electric Vehicle Communication Controller)** hosted in an isolated `HPC-CENTRAL` partition. ISO 15118 defines two endpoints: the **EVCC in the vehicle acts as the TLS client**, and the **SECC (Supply Equipment Communication Controller) is off-board in the charging station**. This dossier corrects the older catalogue shorthand "Charging Station / ISO 15118 Comms" (*G-D6-01* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md)): no off-board SECC functionality is allocated to this canonical ID.

The EVCC terminates V2GTP/IPv6/TCP and TLS, performs EXI encoding/decoding and `SupportedAppProtocol` negotiation, executes Plug & Charge (PnC) certificate handling and authorization, and translates charging schedules, setpoints and bidirectional power-transfer (BPT) limits into in-vehicle SOME/IP / CAN FD services consumed by `ECU-EN-CCM` (CP/PP and lock), `ECU-EN-OBC`, `ECU-EN-V2L`, `ECU-PT-BMS` and `ECU-EN-TSUP`. **Energy and HV electrical safety are never enforced by the EVCC**: isolation measurement, HVIL, contactor control, precharge and de-energization remain on `EDGE-LOCAL` controllers and the independent G4 supervisor.

Four software components are derived from the D6 derivation table: `SWC-EN-ISO-TLS` (protocol-to-TLS mapping and mTLS), `SWC-EN-ISO-EXI` (V2GTP/EXI schema and session messages), `SWC-EN-ISO-PNC` (certificate chains, OCSP/CRL, contract provisioning), `SWC-EN-ISO-SESSION` (application session, supported-app negotiation, schedule/BPT translation and diagnostics interface).

```mermaid
flowchart TD
    SECC["Off-board SECC in EVSE: TLS server"] -->|"V2GTP over IPv6 TCP TLS"| EVCC["ECU-EN-ISO15118 EVCC on HPC-CENTRAL: TLS client"]
    PKI["ECU-SY-PKI vehicle contract and provisioning certificates"] -->|"cert chain OCSP CRL"| EVCC
    HSM["ECU-SY-HSM key storage and signing"] -->|"TLS client auth"| EVCC
    EVCC -->|"SOME/IP and CAN FD S2S: session_id auth_state bpt_schedule"| CCM["ECU-EN-CCM CP PP lock HVIL"]
    EVCC -->|"charge limits schedules"| OBC["ECU-EN-OBC AC and DC charge path"]
    EVCC -->|"export schedule bpt_setpoint"| V2L["ECU-EN-V2L bidirectional inverter"]
    EVCC -->|"soc charge limits thermal limits"| BMS["ECU-PT-BMS"]
    EVCC -->|"charging thermal demand"| TSUP["ECU-EN-TSUP"]
    EVCC -->|"evcc_state tls_profile diagnostic_event"| DEM["Dem and UDS over DoIP"]
    DEM -->|"0x19 0x22 0x27 0x29 0x31"| TST["Diagnostic tester"]
    CCM -->|"cp_state pp_state hvil_ok"| EVCC
```

### 1.2 Protocol-to-TLS mapping (EVCC / SECC split)

ISO 15118-20:2022 mandates TLS for every `-20` session and mutual X.509 authentication: `[V2G20-1235]` V2G-CI-TLS shall always be applied for namespace `urn:iso:std:iso:15118:-20`; `[V2G20-2362]` the EVCC shall always act as the TLS client; `[V2G20-1237]` / `[V2G20-2356]` an ISO 15118-20 session shall not be offered or selected over TLS 1.2 or plaintext; `[V2G20-1264]` mutual authentication with TLS 1.3 per RFC 8446 shall be supported by each V2G entity ([ISO 15118-20:2022 full text, public USDOT/ANSI mirror](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26). ISO 15118-2 Plug & Charge uses TLS 1.2. The CharIN TLS implementation guide recommends ISO 15118-2 → TLS 1.2 only (e.g. secp256r1), ISO 15118-20 → TLS 1.3 only (e.g. secp521r1), and advises against ISO 15118-2 over TLS 1.3 because it does not support ESDP; dual-stack EVCCs should offer TLS 1.3 first in `supported_versions` ([CharIN TLS implementation guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf), accessed 2026-12-26).

| Dimension | ISO 15118-2 (`-2`) | ISO 15118-20 (`-20`) / Amd 1:2026 |
|---|---|---|
| EVCC / SECC role | EVCC = TLS client in vehicle; SECC = TLS server off-board | Same split; EVCC always TLS client `[V2G20-2362]` |
| TLS version | **TLS 1.2** for Plug & Charge; plaintext allowed for non-PnC legacy sessions *(standard-defined)* | **TLS 1.3 mandatory for every session** `[V2G20-1235]`; never TLS 1.2 or plaintext `[V2G20-1237]`, `[V2G20-2356]` |
| Authentication | Server certificate for PnC; optional client auth per `-2` profile | **Mutual X.509 (mTLS)** `[V2G20-1264]`: EVCC verifies SECC + CPO sub-CA + OCSP/CRL; SECC verifies vehicle + sub-CA |
| Curves / suites *(sourced recommendation)* | ECDSA secp256r1, `-2` cipher suites | ECDSA secp521r1 or Ed448, `TLS_AES_256_GCM_SHA384` / `TLS_CHACHA20_POLY1305_SHA256` |
| Transport / representation | V2GTP / IPv6 / TCP / EXI; PLC or Ethernet physical layer variant | V2GTP / IPv6 / TCP / TLS / EXI; AC, DC, WPT, BPT; Amd 1:2026 adds AC DER and MCS services |
| Interop guard | Reject `-2` over TLS 1.3 (ESDP unsupported) | Reject `-20` downgrade to TLS 1.2 or plaintext; log security event |

### 1.3 Placement gate assessment G1–G5

| Gate | Criterion (from D6 domain charter) | Assessment for `ECU-EN-ISO15118` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Not G1.** EVCC is a communication/session authority; HV contactor, isolation, HVIL and precharge safety live on `EDGE-LOCAL` (`ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-HV-JB`) and G4 supervisor. | EVCC shall not be credited with a < 20 ms HV safety FTTI. |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Interface only.** CP/PP analog sensing and charge-port lock are owned by `ECU-EN-CCM` on `ZCU-RR`. | EVCC consumes validated pilot/lock state; never reads raw CP/PP lines. |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Primary gate.** Off-board V2G protocol, TLS/PKI, EXI, PnC and BPT session orchestration are compute- and certificate-intensive HPC functions. | Isolated HPC partition with HSM-backed secrets and DoIP diagnostics. |
| `G4` | Independent safety supervision | **Interface.** `ECU-SY-SAFE`, `ECU-PT-HV-JB` and `ECU-PT-BMS` enforce safe energy transfer independently of session state. | Session abort is a request to safety authorities, not the safety mechanism itself. |
| `G5` | Retained dedicated ECU to avoid recertification | **Not triggered.** EVCC is a virtual ECU on the HPC; certificate provision and TLS stack recertification follow UN R155/R156 SUMS. | OTA of TLS/PKI stack requires RXSWIN and regression against interoperability test suites. |

### 1.4 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | `HPC-CENTRAL`, isolated ASIL-B / QM / SEC partition *(illustrative partition split; catalogue ASIL-B)* | Catalogue baseline |
| SoC class | HPC application partition with hardware crypto acceleration and HSM access *(illustrative selection)* | Catalogue baseline |
| Stack | AUTOSAR AP (SOME/IP, Some/IP-SD) for in-vehicle service exposure; ISO 15118-2/-20 EVCC stack (V2GTP, IPv6, TCP, TLS 1.2/1.3, EXI), CAN FD S2S gateway to zone controllers, ISO 13400 DoIP and ISO 14229-1:2026 UDS, HSM/PKI, Chrony/gPTP timebase for certificate validity *(assumption)* | D6 stack baseline |
| Safety target | ASIL-B *(illustrative)* for communicating validated energy limits and session-abort status; ISO 26262 scope excludes shock/fire unless caused by E/E malfunction; ISO 21448:2022 SOTIF not applicable to the comms stack itself but applies to downstream automated charging functions where present | Pending OEM HARA / TARA |
| Security baseline | ISO/SAE 21434:2021 TARA, UN R155 [2025/5] CSMS, UN R156 01 series SUMS/RXSWIN, TLS 1.2 (-2) / TLS 1.3 (-20) strict mapping, OCSP/CRL revocation, HSM-protected private keys *(assumption)* | Public standards |
| Power / thermal envelope | HPC partition power budget *(assumption)*; no direct HV load; thermal governed by HPC cooling | *(assumption)* |
| EMC | UN R10 07 series (EUR-Lex 2026/2583) charging-mode conducted/radiated coupling, including PLC/Ethernet physical layer variant qualification | Public standard + *(assumption)* |
| `VAR-CEV-001` | Compact EV: ISO 15118-2 PnC and ISO 15118-20 AC/DC PnC; no BPT export *(assumption)* | Variant applicability |
| `VAR-PSUV-001` | Premium SUV: `-20` AC/DC, DC_BPT and smart charging schedules; V2G programme gate *(assumption)* | Variant applicability |
| `VAR-CVAN-001` | Commercial van: `-20` AC/DC plus Amd 1 MCS service readiness *(assumption)*; DC fast-charge depot use case | D6 `REQ-EN-CFG-003` |

---

## 2. Use Cases (>=6)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-ISO-01` | ISO 15118-20 Plug & Charge with mutual TLS | Plug-in, CP duty indicates digital comms, `ECU-EN-CCM` validates PP and lock | `SWC-EN-ISO-TLS`, `SWC-EN-ISO-EXI`, `SWC-EN-ISO-PNC`, `ECU-SY-PKI`, `ECU-SY-HSM` | EVCC as TLS client establishes TLS 1.3 mTLS, verifies SECC chain and OCSP, presents vehicle contract certificate, authorizes session | `UC-EN-012`, `REQ-EN-ISO-SAF-01` |
| `UC-EN-ISO-02` | Legacy ISO 15118-2 PnC downgrade | SECC supports `-2` only | `SWC-EN-ISO-TLS`, `SWC-EN-ISO-SESSION` | EVCC offers TLS 1.3 then TLS 1.2, selects TLS 1.2 + `-2` cipher suite and secp256r1, negotiates `-2` in `SupportedAppProtocol`; no `-2` over TLS 1.3 | CharIN TLS guide accessed 2026-12-26; `REQ-EN-ISO-SEC-01` |
| `UC-EN-ISO-03` | Downgrade / plaintext attack rejection | Malicious or faulty SECC offers `-20` over TLS 1.2 or plaintext, or invalid certificate chain | `SWC-EN-ISO-TLS`, `SWC-EN-ISO-PNC`, `SWC-EN-ISO-SESSION` | Handshake aborted, no EXI application data sent, security DTC with TLS alert recorded, session falls back to non-PnC only if explicitly permitted | `[V2G20-1237]`; `REQ-EN-ISO-SEC-01` |
| `UC-EN-ISO-04` | Smart charging schedule and DC setpoint delivery | Authorized `-20` session, BMS limit available | `SWC-EN-ISO-SESSION`, `SWC-EN-ISO-EXI`, `ECU-PT-BMS`, `ECU-EN-OBC` | `ScheduleExchange` / `Dynamic` control setpoints translated to validated in-vehicle charge limits; BMS envelope overrides EVCC schedule | `REQ-EN-ISO-FUN-02`, `REQ-EN-ISO-IF-01` |
| `UC-EN-ISO-05` | Bidirectional power transfer (BPT) authorization | `VAR-PSUV-001` with V2G programme enabled, SECC supports `DC_BPT` | `SWC-EN-ISO-SESSION`, `ECU-EN-V2L`, `ECU-PT-BMS`, `ECU-EN-TSUP` | `-20` `DC_BPT` service selected; `bpt_schedule` forwarded as a request; `ECU-EN-V2L` inverter and grid-code authority remain G1/G4 | `G-D6-04`, `REQ-EN-ISO-FUN-03` |
| `UC-EN-ISO-06` | Certificate installation / update and revocation | Contract certificate expired or OCSP status revoked | `SWC-EN-ISO-PNC`, `ECU-SY-PKI`, `ECU-SY-HSM` | CertificateInstallation writes new chain to HSM/NvM with monotonic version and CRC; revoked chain rejected and session denied | `REQ-EN-ISO-SEC-02`, `REQ-EN-ISO-DIA-01` |
| `UC-EN-ISO-07` | Workshop protocol conformance and certificate diagnostics | Extended session with `0x29` Authentication passed | `SWC-EN-ISO-SESSION`, `SWC-EN-ISO-PNC`, `ECU-SY-PKI`, `ECU-SY-SEC` | `0x22` DID exposes `evcc_state`, `tls_profile`, `session_id`, `cert_status`; `0x31` runs bounded EXI/TLS self-test without transmitting on the charge port | `REQ-EN-ISO-DIA-02`, `REQ-EN-ISO-SEC-03` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 26 Rows)

Canonical trace IDs cite the D6 domain derivation (`../domains/06-energy-charging-thermal.md`) and [D6 web evidence](../web-evidence/06-energy-charging-thermal.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-FUN-01` | SYS.1 / SWE.1 | The EVCC shall negotiate the application protocol via `SupportedAppProtocol`, select the matching EXI schema set and TLS profile, and execute the charging session state machine as TLS client toward the off-board SECC. | Deterministic `-2` / `-20` interoperability | QM / ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-004`, [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26 | SIL protocol conformance matrix (`STP-EN-ISO-SWE1`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-02` |
| `REQ-EN-ISO-FUN-02` | SYS.2 / SWE.1 | The ECU shall translate authorized `ScheduleExchange` / dynamic setpoints and `DC_ChargeLoop` limits into in-vehicle SOME/IP / CAN FD services and shall propagate BMS charge/discharge limits without overriding them. | Energy request authority without HV safety bypass | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-003`, `ECU-PT-BMS`, `ECU-EN-OBC` | HIL schedule/setpoint injection (`STP-EN-ISO-SYS2`) | `SCN-EN-ISO-04` |
| `REQ-EN-ISO-FUN-03` | SWE.1 / SWE.3 | Where variant-enabled, the ECU shall support ISO 15118-20 `AC_BPT` / `DC_BPT` service negotiation and forward `bpt_schedule` as a request to `ECU-EN-V2L` and `ECU-EN-TSUP`, subject to G1/G4 grid-code and anti-islanding interlocks. | Standards-ready V2G pathway with correct authority split | QM / ASIL-B *(illustrative)* / P1 | `G-D6-04` in D6 web evidence; [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26 | BPT interoperability bench (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-05` |
| `REQ-EN-ISO-FUN-04` | SWE.1 / SWE.3 | The ECU shall terminate a session with a standard-defined message or controlled TLS close on plug removal, CP/PP invalidation, emergency stop or in-vehicle safety abort, and publish the final `evcc_state` to Dem. | No orphaned energy transfer authorization | ASIL-B *(illustrative)* / P0 | `ECU-EN-CCM`, `ECU-SY-SAFE` | HIL unplug / abort test (`UTP-EN-ISO-SWE3`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-PER-01` | SYS.2 / SWE.2 | EXI encode/decode and session supervision task shall run with WCET <= 5 ms *(illustrative)* on the HPC partition; TLS handshake shall complete within a calibrated timeout *(illustrative: 10 s)* before session-abort reporting. | Deterministic HPC partition timing | ASIL-B *(illustrative)* / P1 | D6 derivation row `ECU-EN-ISO15118` | Task-trace and handshake timing (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-03` |
| `REQ-EN-ISO-PER-02` | SYS.2 / SWE.2 | Charge-loop response timers shall follow the selected edition (`-2` `CurrentDemandReq` 0.25 s, `-20` `DC_ChargeLoopReq` 0.5 s, PreCharge 7 s `-2` / 10 s `-20`, sourced from published stack tables *(check against standard text)*); timeout shall trigger controlled session termination. | Standards-conformant liveness supervision | QM / ASIL-B *(illustrative)* / P1 | [Published `-2` vs `-20` timer comparison](https://mecofe.com/blog/pnc-iso-15118-2-vs-20) accessed 2026-12-26; ISO 15118-20:2022 | Timer fault-injection (`STP-EN-ISO-SYS2`) | `SCN-EN-ISO-04` |
| `REQ-EN-ISO-PER-03` | SWE.1 / SWE.2 | In-vehicle SOME/IP / CAN FD distribution of `session_id`, `auth_state` and `bpt_schedule` shall be E2E-checked; missing or corrupted status shall cause energy-limit fallbacks in consuming ECUs within 3 cycles *(illustrative)*. | Detect stale charging authorization | ASIL-B *(illustrative)* / P1 | [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E fault injection (`UTP-EN-ISO-SWE3`) | `SCN-EN-ISO-04`, `SCN-EN-ISO-05` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-SAF-01` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent E/E malfunction of the EVCC from issuing or sustaining an energy-transfer authorization inconsistent with BMS limits, pilot validity or safety abort; safe state = session terminated, `auth_state = DENIED`, energy setpoints zeroed for consuming ECUs. | E/E malfunction leading to unintended energy transfer | ASIL-B *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; `REQ-EN-SAF-001` | FTA/FMEA + HIL abort injection (`ATP-EN-ISO-SYS1`, `STP-EN-ISO-SYS2`) | `SCN-EN-ISO-04`, `SCN-EN-ISO-05` |
| `REQ-EN-ISO-SAF-02` | SYS.2 / HWE / SWE.1 | The EVCC shall be separated from G1/G4 safety enforcement: HV isolation, HVIL, contactor/precharge and anti-islanding shall remain on `EDGE-LOCAL` and `ECU-SY-SAFE`, with SEooC-FFI assumptions documented for the HPC partition. | Avoid crediting HPC comms for HV safety | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; [D6 Reality Cross-Check](../domains/06-energy-charging-thermal.md) | Architecture FFI audit + HIL fault injection (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-05` |
| `REQ-EN-ISO-SAF-03` | SWE.1 / SWE.3 | `SWC-EN-ISO-SESSION` shall validate all EXI-decoded setpoints against physical ranges and BMS-provided envelopes before publishing to in-vehicle services; out-of-range or stale values shall be rejected and reported. | Malformed or corrupted SECC setpoint protection | ASIL-B *(illustrative)* / P0 | `REQ-EN-SAF-002`; `ECU-PT-BMS` | SIL boundary/fuzz test (`UTP-EN-ISO-SWE3`) | `SCN-EN-ISO-04` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-SEC-01` | SYS.2 / SWE.1 | The EVCC shall enforce the exact protocol-to-TLS mapping: ISO 15118-2 only with TLS 1.2, ISO 15118-20 only with TLS 1.3 mutual authentication; `-20` over TLS 1.2 or plaintext and `-2` over TLS 1.3 shall be rejected with a logged security event. | Prevent TLS downgrade and ESDP interoperability failure | SEC / P0 | `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-2356]`, `[V2G20-1264]` in [ISO 15118-20 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) accessed 2026-12-26 | Interoperability and negative downgrade test (`STP-EN-ISO-SYS2`, `ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-02`, `SCN-EN-ISO-03` |
| `REQ-EN-ISO-SEC-02` | SWE.1 / SWE.2 | `SWC-EN-ISO-PNC` shall validate X.509 chains (up to 4 certificates with cross-certification where applicable), cipher/curve policy, and OCSP/CRL revocation; HSM shall protect EVCC private keys and no private key material shall appear in logs or DIDs. | Mutual PKI authenticity and key confidentiality | SEC / P0 | [ISO 15118-20 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Revocation and key-exposure negative test (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-06` |
| `REQ-EN-ISO-SEC-03` | SWE.2 / SWE.4 | EVCC firmware, EXI schemas and trust stores shall be signed with monotonic versions, bound to UN R156 01 series RXSWIN and verified on boot; A/B OTA rollback shall revert to the last authenticated trust store and never downgrade TLS policy. | UN R155 CSMS / UN R156 SUMS compliance | SEC / P1 | `REQ-EN-SEC-004`; UN R155 [2025/5]; UN R156 01 series | Rollback and downgrade test (`UTP-EN-ISO-SWE4`) | `SCN-EN-ISO-06`, `SCN-EN-ISO-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-DIA-01` | SWE.1 / SWE.3 | Fault events shall be reported to AUTOSAR Dem with freeze frame (`evcc_state`, `tls_profile`, `tls_alert`, `session_id`, `cert_status`, `app_protocol`) readable via UDS `0x19` over DoIP; secrets shall be excluded from freeze frames. | Field diagnosability without secret leakage | QM / SEC / P1 | `REQ-EN-DIA-001`, [AUTOSAR Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26 | UDS `0x19` bench test (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-03`, `SCN-EN-ISO-06` |
| `REQ-EN-ISO-DIA-02` | SWE.1 / SWE.2 | `0x22` DID readout shall expose `evcc_state`, `tls_profile`, `session_id`, `cert_status`, `app_protocol` and `bpt_state`; `0x31` shall support bounded EXI/TLS self-test with no off-board transmission. | Workshop and interoperability validation | QM / P2 | `REQ-EN-DIA-002`; D6 derivation row `ECU-EN-ISO15118` | DID/RID conformance (`STP-EN-ISO-SYS2`) | `SCN-EN-ISO-07` |
| `REQ-EN-ISO-DIA-03` | SWE.1 / SWE.2 | Certificate installation/update and diagnostic trust-store maintenance shall require UDS `0x29` Authentication with HSM-backed challenge-response in extended session; `0x27` SecurityAccess shall not be the sole gate for trust-store writes *(ISO 14229-1:2026)*. | Diagnostic privilege boundary for PKI material | SEC / P0 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26 | Negative auth test (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-06`, `SCN-EN-ISO-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-CFG-01` | DOM / SYS.2 | `VAR-CEV-001` shall enable `-2` and `-20` AC/DC PnC without BPT; `VAR-PSUV-001` shall enable `-20` smart charging and programme-gated `DC_BPT`; `VAR-CVAN-001` shall enable Amd 1 MCS service readiness *(assumption)*. | Variant and certification gating | QM / P1 | `REQ-EN-CFG-001`, `REQ-EN-CFG-003`; [Vehicle variants](../../01b-vehicle-variants/README.md); [Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26 | Variant matrix build (`ATP-EN-ISO-DOM`) | `SCN-EN-ISO-02`, `SCN-EN-ISO-05` |
| `REQ-EN-ISO-CFG-02` | SYS.2 / SWE.2 | Physical layer (PLC vs Ethernet to the charge port) and supported service IDs shall be variant-coded with CRC and mutually exclusive with unsupported TLS profiles. | Avoid mixed TLS/profile misconfiguration | SEC / P1 | `G-D6-01` in D6 web evidence; `REQ-EN-CFG-004` | Coding matrix build (`STP-EN-ISO-SYS2`) | `SCN-EN-ISO-02`, `SCN-EN-ISO-03` |
| `REQ-EN-ISO-CFG-03` | SWE.1 / SWE.2 | Invalid, missing or downgraded protocol-profile or trust-store CRC shall disable PnC and all BPT services and set a configuration DTC. | Prevent unsafe or non-compliant profile activation after service or OTA | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-ISO-SEC-03` | Config corruption injection (`UTP-EN-ISO-SWE4`) | `SCN-EN-ISO-06`, `SCN-EN-ISO-07` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-IF-01` | SYS.2 / SWE.2 | In-vehicle SOME/IP / CAN FD services (`session_id`, `auth_state`, `evcc_state`, `charge_limit`, `bpt_schedule`) shall use explicit units, byte order, E2E CRC + alive counter + timeout supervision *(illustrative profile selection)*; S2S gateway shall preserve payload semantics. | Detect stale or corrupted authorization and setpoints | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003`; [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E and S2S conformance (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-04`, `SCN-EN-ISO-05` |
| `REQ-EN-ISO-IF-02` | SYS.2 / HWE | EVCC shall exchange V2GTP over IPv6/TCP via the variant PLC or Ethernet physical interface to the off-board SECC, with link-status supervision and cable-unplug reporting from `ECU-EN-CCM`. | Physical layer and link-loss detection | QM / ASIL-B *(illustrative)* / P1 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; IEC 61851-1 / IEC 62196-1 | Link-loss bench (`STP-EN-ISO-HWE`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-04` |
| `REQ-EN-ISO-IF-03` | SYS.2 / SWE.2 | `ECU-EN-CCM` owns analog CP/PP sensing and charge-port lock; EVCC shall consume only validated `cp_state`, `pp_state`, `lock_state` and `hvil_ok` signals with E2E supervision. | Resolves 01c dual ownership of CP/PP between OBC and CCM | ASIL-B *(illustrative)* / P0 | [D6 Reality Cross-Check](../domains/06-energy-charging-thermal.md); `ECU-EN-CCM` | Interface ownership audit + HIL (`ITP-EN-ISO-SWE2`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-ISO-ENV-01` | HWE / SYS.2 | HPC host and communication physical interface shall withstand ISO 16750-2:2023 electrical loads for its 12 V supply domain *(assumption)* and ISO 16750-4:2023 climatic code for HPC mounting *(assumption)* without loss of controlled session termination. | Electrical and climatic robustness | QM / ASIL-B *(illustrative)* / P1 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) accessed 2026-12-26 | Transient and climatic bench (`STP-EN-ISO-HWE`) | `SCN-EN-ISO-03`, `SCN-EN-ISO-04` |
| `REQ-EN-ISO-ENV-02` | HWE | EVCC communication path (PLC or Ethernet) and HPC host shall satisfy UN R10 07 series conducted/radiated emission and immunity, including charging-mode grid coupling and 2–6 GHz radiated immunity. | Type-approval EMC with grid-connected charging active | QM / P0 | [UN R10 07 series, EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 | EMC chamber during active charging session (`STP-EN-ISO-HWE`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-03` |
| `REQ-EN-ISO-ENV-03` | SYS.2 / SWE.2 | Certificate validity checks shall use a timebase resilient to HPC sleep/wake and clock adjustment *(assumption)*; a timebase fault shall deny PnC and BPT without denying basic non-certificate charging where variant-permitted. | Prevent invalid-certificate acceptance or false expiry | SEC / P1 | [ISO 15118-20 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26 | Clock fault injection (`UTP-EN-ISO-SWE3`) | `SCN-EN-ISO-01`, `SCN-EN-ISO-06` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-ISO-DOM-001`, `HAZ-EN-ISO-001` | EVCC role, ISO 15118-2/-20 and Amd 1 service policy, TLS 1.2 (-2) / TLS 1.3 (-20) split, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-EN-ISO-DOM-001` | Vehicle acceptance: PnC with public chargers, smart charging, BPT programme gate, EMC compliance | `ECU-EN-ISO15118`, `UC-EN-012` | G0→G1 |
| `SYS.1` | `REQ-EN-ISO-SYS1-001` | Customer-visible `UC-EN-ISO-01..07`, Safety Goal inconsistent energy authorization, ISO 26262 / ISO 21448 boundary statement | `ATP-EN-ISO-SYS1-001` | Vehicle HARA acceptance, plug/unplug, session abort, driver authorization feedback | `REQ-EN-ISO-FUN-01..04`, `REQ-EN-ISO-SAF-01` | G1 |
| `SYS.2` | `SYS-EN-ISO-001`, `HAZ-EN-ISO-002` | Allocation to G3 `HPC-CENTRAL`, TSR, G1/G4 safety boundary, EVCC/SECC split, TLS profile matrix, PKI and timebase architecture | `STP-EN-ISO-SYS2-001` | HIL/interoperability: `-2`/`-20` negotiation, downgrade rejection, BPT, revocation, timer fault injection | All `REQ-EN-ISO-*` | G2 |
| `HWE` | `ARCH-EN-ISO-HW-001` | HPC host, HSM key storage, PLC/Ethernet physical interface, ISO 16750-2/-4 and UN R10 margins | `STP-EN-ISO-HWE-001` | Bench: transients, climatic, EMC during active charging, HSM side-channel/physical access review | `REQ-EN-ISO-IF-02`, `REQ-EN-ISO-ENV-01..03` | G2 |
| `SWE.1` | `REQ-EN-ISO-SWE1-001` | SSR for TLS mapping, EXI validation, PnC chain/OCSP, session state machine, Dem reporting, `0x29`, trust-store CRC | `STP-EN-ISO-SWE1-001` | SIL requirement verification with negative TLS/EXI/certificate vectors and UDS stimulus | `REQ-EN-ISO-FUN-*`, `REQ-EN-ISO-SAF-*`, `REQ-EN-ISO-SEC-*` | G3 |
| `SWE.2` | `ARCH-EN-ISO-SW-001` | AUTOSAR AP/CP boundary, 4-SWC partitioning, SOME/IP and CAN FD S2S, E2E/SecOC, DoIP/Dcm/Dem, HSM interface | `ITP-EN-ISO-SWE2-001` | SIL/bus integration: RTE/ara::com wiring, E2E, TLS downgrade negative tests, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, FFI check | `ARCH-EN-ISO-SW-001`, `REQ-EN-ISO-IF-01..03` | G3 |
| `SWE.3` | `MOD-EN-ISO-001` | Runnable and state-machine contracts, bounded EXI decoder limits, TLS alert handling, certificate chain walk, return codes | `UTP-EN-ISO-SWE3-001` | Unit test: malformed EXI, boundary setpoints, expired/revoked certs, clock faults, stubbed HSM/Dem | `MOD-EN-ISO-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-ISO-002` | Static-allocation MISRA C:2025 / CERT C constructs for security-critical parsing, bounded loops, explicit initialisation, no secret retention | `UTP-EN-ISO-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET and secret-scrub check | `MOD-EN-ISO-002`, `REQ-EN-ISO-SEC-02` | G5 |

**Traceability witness:** `REQ-EN-ISO-DOM-001` → `REQ-EN-ISO-SYS1-001` → `SYS-EN-ISO-001` → `REQ-EN-ISO-SWE1-001` → `ARCH-EN-ISO-SW-001` → `MOD-EN-ISO-001` → `MOD-EN-ISO-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; recorded in `book/04-requirements/traceability-matrix.md` (D6 slices). **Status**: Approved *(pending OEM HARA/TARA and charger interoperability matrix)*.

**Implements directives:** `REQ-EN-ISO-SYS1-001` **Implements**: `REQ-EN-ISO-DOM-001`; `SYS-EN-ISO-001` **Implements**: `REQ-EN-ISO-SYS1-001`, `HAZ-EN-ISO-001`; `ARCH-EN-ISO-HW-001` **Implements**: `SYS-EN-ISO-001`, `HAZ-EN-ISO-002`; `REQ-EN-ISO-SWE1-001` **Implements**: `SYS-EN-ISO-001`; `ARCH-EN-ISO-SW-001` **Implements**: `REQ-EN-ISO-SWE1-001`; `MOD-EN-ISO-001` **Implements**: `ARCH-EN-ISO-SW-001`; `MOD-EN-ISO-002` **Implements**: `MOD-EN-ISO-001`. Paired test directives: `ATP-EN-ISO-DOM-001` / `ATP-EN-ISO-SYS1-001`, `STP-EN-ISO-SYS2-001` / `STP-EN-ISO-HWE-001` / `STP-EN-ISO-SWE1-001`, `ITP-EN-ISO-SWE2-001`, `UTP-EN-ISO-SWE3-001` / `UTP-EN-ISO-SWE4-001` each **Implements** the sibling development artefact at the same level. **Status**: Approved.

---

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["HPC-CENTRAL Isolated EVCC Partition"]
        TLS["SWC-EN-ISO-TLS: -2 TLS 1.2 and -20 TLS 1.3 mTLS"]
        EXI["SWC-EN-ISO-EXI: V2GTP EXI and schema validation"]
        PNC["SWC-EN-ISO-PNC: certificates OCSP CRL"]
        SESS["SWC-EN-ISO-SESSION: negotiation schedules BPT"]
    end
    subgraph MW["AUTOSAR AP and CP Gateway"]
        ARA["ara::com SOME/IP and Some/IP-SD"]
        S2S["SOME/IP to CAN FD S2S and E2E"]
        SECOC["SecOC"]
    end
    subgraph BSW["Platform Services"]
        CRYPTO["TLS stack and HSM crypto service"]
        DEM["Dem and FiM"]
        DCM["Dcm and DoIP UDS"]
        NVM["NvM trust store and profile CRC"]
        TIME["Timebase and certificate validity service"]
    end
    TLS --> CRYPTO
    TLS --> EXI
    EXI --> SESS
    PNC --> TLS
    PNC --> CRYPTO
    PNC --> NVM
    PNC --> TIME
    SESS --> ARA
    ARA --> S2S
    S2S --> SECOC
    SESS --> DEM
    PNC --> DEM
    TLS --> DEM
    DCM --> SESS
    DCM --> DEM
```

```mermaid
flowchart TD
    LINK["Physical link and IP connectivity from off-board SECC"] --> SAP{"SupportedAppProtocol selects edition"}
    SAP -->|"ISO 15118-2"| P2{"TLS version is 1.2"}
    P2 -->|"no"| ABORT["Abort handshake and log security DTC"]
    P2 -->|"yes"| S2["EXI -2 profile and TLS 1.2 PnC or legacy"]
    SAP -->|"ISO 15118-20"| P20{"TLS 1.3 mTLS and mutual cert chain valid"}
    P20 -->|"no"| ABORT
    P20 -->|"yes"| S20["EXI -20 profile and authorization before services"]
    S2 --> AUTH{"EVCC authorization and OCSP CRL OK"}
    S20 --> AUTH
    AUTH -->|"no"| ABORT
    AUTH -->|"yes"| SET{"EXI setpoints within BMS envelope"}
    SET -->|"no"| ABORT
    SET -->|"yes"| RUN["Publish validated charge or BPT service"]
    RUN --> TERM{"Unplug abort or timer expiry"}
    TERM -->|"yes"| CLOSE["Controlled session close and auth_state DENIED"]
```

```mermaid
sequenceDiagram
    participant SECC as "Off-board SECC TLS server"
    participant TLS as "SWC-EN-ISO-TLS"
    participant PNC as "SWC-EN-ISO-PNC"
    participant EXI as "SWC-EN-ISO-EXI"
    participant SESS as "SWC-EN-ISO-SESSION"
    participant BMS as "ECU-PT-BMS"
    participant CCM as "ECU-EN-CCM"
    CCM->>SESS: "cp_state pp_state lock_state hvil_ok"
    SECC->>TLS: "SupportedAppProtocolRes edition"
    TLS->>TLS: "Enforce -2 TLS 1.2 or -20 TLS 1.3"
    alt "edition and TLS mismatch"
        TLS->>SECC: "TLS alert and close"
        TLS->>SESS: "security event"
    else "matching profile"
        TLS->>PNC: "Validate SECC chain and OCSP"
        PNC->>TLS: "Vehicle cert via HSM for -20 mTLS"
        TLS-->>EXI: "Authenticated V2GTP byte stream"
        EXI->>SESS: "AuthorizationRes and Scheduled or Dynamic setpoints"
        SESS->>BMS: "Validate charge or BPT limits"
        BMS-->>SESS: "Allowed envelope"
        alt "setpoint outside envelope"
            SESS->>SECC: "Reject and terminate session"
        else "valid setpoint"
            SESS->>SECC: "EXI charge loop messages"
        end
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: no cable or IG_OFF" as OFF
    state "INIT: link and profile CRC check" as INIT
    state "TLS_HANDSHAKE: -2 TLS 1.2 or -20 TLS 1.3 mTLS" as TLS_HANDSHAKE
    state "AUTH: PnC certificate and OCSP" as AUTH
    state "SESSION: authorized charging or BPT" as SESSION
    state "CERT_INSTALL: authenticated contract provisioning" as CERT_INSTALL
    state "DENIED: security or setpoint rejection" as DENIED
    state "SAFE_CLOSE: terminated and auth_state DENIED" as SAFE_CLOSE
    OFF --> INIT: "cp_duty digital comms AND pp_state valid"
    INIT --> DENIED: "profile_crc_invalid"
    INIT --> TLS_HANDSHAKE: "SupportedAppProtocol negotiated"
    TLS_HANDSHAKE --> DENIED: "TLS downgrade or bad certificate"
    TLS_HANDSHAKE --> AUTH: "TLS established"
    AUTH --> DENIED: "revoked or expired chain"
    AUTH --> SESSION: "authorization OK"
    AUTH --> CERT_INSTALL: "contract installation requested"
    CERT_INSTALL --> AUTH: "certificate stored with CRC"
    SESSION --> DENIED: "setpoint outside BMS envelope OR timer expiry"
    SESSION --> SAFE_CLOSE: "unplug OR safety_abort"
    DENIED --> SAFE_CLOSE: "close connection and report Dem"
    SAFE_CLOSE --> OFF: "cable removed"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-ISO-TLS` — Protocol-to-TLS Mapping and Mutual TLS

**Responsibility:** enforces the strict `-2` → TLS 1.2 and `-20` → TLS 1.3 mTLS mapping, configures cipher suites and curves, manages TLS handshake, alerts and session keys via HSM, and rejects downgrade or plaintext attempts. AUTOSAR AP / SEC partition *(illustrative)*. **Interface contract:** `AppProtocol` from `SWC-EN-ISO-SESSION`, `Cert_Chain` from `SWC-EN-ISO-PNC`, `Tls_Status` (`tls_profile`, `tls_alert`, `peer_verified`), TLS stack / HSM service interface, Dem security events.

```mermaid
flowchart TD
    NEG["Negotiated edition"] --> MAP{"-20 selected"}
    MAP -->|"yes"| M20["Require TLS 1.3 and mutual X.509"]
    MAP -->|"no"| M2["Require TLS 1.2 per -2 profile"]
    M20 --> VER{"Version curve and cipher valid"}
    M2 --> VER
    VER -->|"no"| ABORT["TLS alert close and security DTC"]
    VER -->|"yes"| HS["Handshake via HSM key operations"]
    HS --> OK["Tls_Status VERIFIED and key handle"]
```

```mermaid
flowchart TD
    START["TLS ClientHello or ServerHello"] --> V{"Version is 1.3 for -20 or 1.2 for -2"}
    V -->|"no"| REJECT["Reject downgrade plaintext or mixed TLS"]
    V -->|"yes"| M{"Mutual auth required for -20"}
    M -->|"yes"| CERT{"SECC chain and signature valid"}
    CERT -->|"no"| REJECT
    CERT -->|"yes"| ACCEPT["Handshake accepted"]
    M -->|"no"| LEGACY{"Legacy -2 policy permits no client cert"}
    LEGACY -->|"yes"| ACCEPT
    LEGACY -->|"no"| REJECT
    REJECT --> DTC["Dem security event and session close"]
```

```mermaid
sequenceDiagram
    participant SESS as "SWC-EN-ISO-SESSION"
    participant TLS as "SWC-EN-ISO-TLS"
    participant PNC as "SWC-EN-ISO-PNC"
    participant HSM as "ECU-SY-HSM"
    participant SECC as "Off-board SECC"
    SESS->>TLS: "AppProtocol = -20 or -2"
    TLS->>TLS: "Select TLS 1.3 or TLS 1.2 profile"
    SECC->>TLS: "ServerHello and certificate chain"
    TLS->>PNC: "Validate chain and revocation"
    PNC-->>TLS: "Chain valid or rejected"
    alt "valid and -20"
        TLS->>HSM: "Sign TLS client certificateVerify"
        HSM-->>TLS: "Signature"
        TLS-->>SECC: "Finished with client auth"
        TLS-->>SESS: "Tls_Status VERIFIED PROFILE -20"
    else "downgrade or invalid chain"
        TLS-->>SECC: "TLS alert and close"
        TLS-->>SESS: "Tls_Status REJECTED and Dem event"
    end
```

### 6.2 `SWC-EN-ISO-EXI` — V2GTP, EXI Encoding and Schema Validation

**Responsibility:** frames and parses V2GTP packets, performs byte-compressed EXI encoding/decoding for the negotiated `-2` or `-20` schema set, enforces bounded message sizes and numeric ranges, and rejects malformed or unsupported messages. AUTOSAR AP / ASIL-B *(illustrative)*. **Interface contract:** `Exi_Message` to/from `SWC-EN-ISO-SESSION`, V2GTP IPv6/TCP socket interface, Dem decode-error reporting.

```mermaid
flowchart TD
    RX["V2GTP frame from TLS"] --> HDR{"Header version and length valid"}
    HDR -->|"no"| DROP["Drop frame and Dem decode event"]
    HDR -->|"yes"| BOUND{"Payload within bounded EXI size"}
    BOUND -->|"no"| DROP
    BOUND -->|"yes"| DEC["Schema-bound EXI decode"]
    DEC --> RANGE{"Fields within physical range"}
    RANGE -->|"no"| DROP
    RANGE -->|"yes"| OUT["Typed message to SESSION"]
```

```mermaid
flowchart TD
    IN{"Schema set matches negotiated edition"} -->|"no"| REJ["Reject unsupported schema"]
    IN -->|"yes"| LEN{"Encoded length below buffer limit"}
    LEN -->|"no"| REJ
    LEN -->|"yes"| BYTE{"EXI decoder status OK"}
    BYTE -->|"no"| REJ
    BYTE -->|"yes"| VAL{"Setpoints and timers in range"}
    VAL -->|"no"| REJ
    VAL -->|"yes"| PASS["Forward typed message"]
    REJ --> SAFE["Session error and Dem event"]
```

```mermaid
sequenceDiagram
    participant TLS as "SWC-EN-ISO-TLS"
    participant EXI as "SWC-EN-ISO-EXI"
    participant SESS as "SWC-EN-ISO-SESSION"
    participant DEM as "Dem"
    TLS->>EXI: "Authenticated V2GTP bytes"
    EXI->>EXI: "Check header length and schema set"
    alt "malformed or oversized"
        EXI->>DEM: "EXI decode failure event"
        EXI-->>SESS: "Session error"
    else "valid"
        EXI->>EXI: "Bounded EXI decode and range check"
        EXI-->>SESS: "Typed EXI message"
        SESS->>EXI: "Outbound typed message"
        EXI-->>TLS: "EXI encoded V2GTP bytes"
    end
```

### 6.3 `SWC-EN-ISO-PNC` — Certificate Chains, Revocation and Contract Provisioning

**Responsibility:** validates SECC and CPO certificate chains, enforces curve/cipher policy and OCSP/CRL revocation, manages vehicle contract certificate installation with CRC and monotonic version, and denies PnC on expiry or revocation. AUTOSAR AP / SEC partition *(illustrative)*. **Interface contract:** `Cert_Chain` to `SWC-EN-ISO-TLS`, `ECU-SY-PKI` trust store, `ECU-SY-HSM` key operations, `cert_status` DID and Dem events.

```mermaid
flowchart TD
    CHAIN["SECC or contract chain"] --> DEPTH{"Chain depth and sub-CA policy OK"}
    DEPTH -->|"no"| DENY["Deny PnC and log cert DTC"]
    DEPTH -->|"yes"| SIG{"Signatures and curve policy valid"}
    SIG -->|"no"| DENY
    SIG -->|"yes"| REV{"OCSP or CRL status good"}
    REV -->|"no"| DENY
    REV -->|"yes"| VALID["cert_status VALID and timebase checked"]
```

```mermaid
flowchart TD
    REQ{"CertificateInstallation or Update"} -->|"no"| CHECK["Validate existing chain on session start"]
    REQ -->|"yes"| AUTH{"0x29 auth or TLS authenticated session"}
    AUTH -->|"no"| DENY["NRC 0x33 and deny installation"]
    AUTH -->|"yes"| VER{"New chain signatures revocation and version"}
    VER -->|"no"| DENY
    VER -->|"yes"| STORE["HSM and NvM CRC store with monotonic version"]
    CHECK --> DENY
```

```mermaid
sequenceDiagram
    participant PKI as "ECU-SY-PKI"
    participant PNC as "SWC-EN-ISO-PNC"
    participant HSM as "ECU-SY-HSM"
    participant TLS as "SWC-EN-ISO-TLS"
    participant SECC as "Off-board SECC"
    SECC->>PNC: "SECC certificate chain and OCSP response"
    PNC->>PKI: "Load trust anchors and CRL"
    PNC->>PNC: "Validate chain depth signatures and revocation"
    alt "revoked or expired"
        PNC->>TLS: "Deny PnC"
    else "valid"
        PNC->>HSM: "Access vehicle contract key handle"
        PNC-->>TLS: "Chain valid for mTLS"
    end
```

### 6.4 `SWC-EN-ISO-SESSION` — Negotiation, Schedules, BPT and Diagnostics

**Responsibility:** executes `SupportedAppProtocol` negotiation, authorization and service selection, translates EXI messages to in-vehicle SOME/IP / CAN FD services with E2E, validates setpoints against BMS envelopes, and exposes UDS diagnostics without bypassing security gates. AUTOSAR AP / ASIL-B *(illustrative)*. **Interface contract:** SOME/IP services to `ECU-EN-CCM`/`OBC`/`V2L`/`BMS`/`TSUP`, `Dcm` callbacks, Dem events, `E2E` transformer.

```mermaid
flowchart TD
    START["Session trigger and CCM pilot valid"] --> NEG{"SupportedAppProtocol selects -2 or -20"}
    NEG -->|"none"| CLOSE["Close session and set evcc_state IDLE"]
    NEG -->|"-2"| S2["TLS 1.2 profile and -2 EXI"]
    NEG -->|"-20"| S20["TLS 1.3 profile and -20 EXI"]
    S2 --> AUTH{"Authorization and energy limits valid"}
    S20 --> AUTH
    AUTH -->|"no"| DENY["auth_state DENIED and Dem event"]
    AUTH -->|"yes"| LOOP{"Setpoints within BMS envelope"}
    LOOP -->|"no"| DENY
    LOOP -->|"yes"| ACTIVE["Publish session_id charge_limit bpt_schedule E2E"]
    ACTIVE --> END{"Unplug abort or timer expiry"}
    END -->|"yes"| CLOSE
```

```mermaid
flowchart TD
    REQ["UDS request"] --> SVC{"Service"}
    SVC -->|"0x19 0x22"| READ["Read DTC and DID snapshot without secrets"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event"]
    AUTH -->|"yes"| ISO["Bounded offline EXI TLS self-test or trust-store write"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> OUT["Dcm response"]
    NRC --> OUT
    ISO --> OUT
    LEG --> OUT
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm over DoIP"
    participant SESS as "SWC-EN-ISO-SESSION"
    participant PNC as "SWC-EN-ISO-PNC"
    participant BMS as "ECU-PT-BMS"
    TST->>DCM: "0x29 Authentication request"
    DCM->>SESS: "Authenticate"
    SESS->>PNC: "Verify challenge response via HSM"
    PNC-->>SESS: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 bounded EXI TLS self-test"
        DCM->>SESS: "Routine start with port isolated"
        SESS-->>DCM: "Self-test result"
        TST->>DCM: "0x22 DID evcc_state tls_profile cert_status"
        DCM-->>TST: "DID data without secrets"
    else "failed"
        DCM-->>TST: "NRC 0x33 and rate-limit timer"
    end
    BMS-->>SESS: "Allowed charge and BPT envelope"
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values and timers below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`, except where cited from the standard.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-ISO-01` | `-20` session offered over TLS 1.2 or plaintext | `SWC-EN-ISO-TLS` | Reject handshake, close TLS, security DTC | `0x19`, `0x22` DID `F4A1` | SEC / P0 |
| `DTC-EN-ISO-02` | `-2` offered over TLS 1.3 or unsupported cipher/curve | `SWC-EN-ISO-TLS` | Reject per CharIn mapping, security DTC | `0x19`, `0x22` DID `F4A1` | SEC |
| `DTC-EN-ISO-03` | SECC or contract certificate chain invalid, expired or revoked | `SWC-EN-ISO-PNC` | Deny PnC and BPT, `cert_status INVALID` | `0x19`, `0x22` DID `F4A2` | SEC / P0 |
| `DTC-EN-ISO-04` | EXI decode error, oversized V2GTP frame or out-of-range setpoint | `SWC-EN-ISO-EXI` / `SESSION` | Reject message, terminate session if persistent | `0x19`, `0x31` offline self-test | ASIL-B *(illustrative)* |
| `DTC-EN-ISO-05` | SECC charge-loop timeout or unexpected session termination | `SWC-EN-ISO-SESSION` | `auth_state DENIED`, zero forwarded setpoints | `0x19`, `0x22` DID `F4A3` | ASIL-B *(illustrative)* |
| `DTC-EN-ISO-06` | `cp_state` / `pp_state` / `lock_state` invalid or E2E loss from `ECU-EN-CCM` | `SWC-EN-ISO-SESSION` | Controlled session close, no energy authorization | `0x19`, `0x22` DID `F4A4` | ASIL-B *(illustrative)* |
| `DTC-EN-ISO-07` | Timebase fault or certificate validity check unavailable | `SWC-EN-ISO-PNC` | Deny PnC and BPT | `0x19`, `0x22` DID `F4A2` | SEC |
| `DTC-EN-ISO-08` | Protocol-profile or trust-store CRC invalid / RXSWIN downgrade | `SWC-EN-ISO-PNC` / `SESSION` | Disable PnC and BPT, config DTC | `0x19`, `0x2E`, `0x22` | SEC / ASIL-B *(illustrative)* |
| `DTC-EN-ISO-09` | Diagnostic authentication failure / trust-store bypass attempt | `SWC-EN-ISO-SESSION` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-ISO-10` | HSM crypto service failure or key handle invalid | `SWC-EN-ISO-TLS` / `PNC` | Abort handshake, deny PnC, safe session close | `0x19`, `0x31` crypto self-test | SEC / ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM TARA and HARA to confirm ASIL-B *(illustrative)* security and safety allocations; (2) physical layer choice (PLC vs Ethernet) and charge-port wiring *(assumption)*; (3) exact `-2` / `-20` cipher and curve allowlists and OCSP/CRL availability policy; (4) V2G programme gate for BPT and Amd 1 AC DER / MCS service scope *(assumption)*; (5) E2E profile, DataIDs, SOME/IP service IDs and SecOC freshness values *(illustrative)*; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Role correction (*G-D6-01*) is decisive.** The 01c catalogue label "Charging Station / ISO 15118 Comms" and protocol matrix "ISO 15118-2 / -20 EXI over PLC or Ethernet, TLS 1.3" conflate the in-vehicle EVCC with the off-board SECC and wrongly extend TLS 1.3 to `-2`. [ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) (accessed 2026-12-26) fixes `[V2G20-2362]` (EVCC = TLS client), `[V2G20-1235]` (TLS always for `-20`) and `[V2G20-1264]` (mutual TLS 1.3), while [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) (accessed 2026-12-26) pins `-2` → TLS 1.2 (secp256r1) and `-20` → TLS 1.3 (secp521r1), warning that `-2` over TLS 1.3 breaks ESDP. The canonical name `EVCC / ISO 15118 Comms vECU (in-vehicle)` and the TLS split in §1.2 resolve this gap.
2. **Two separate PKIs, not one certificate store.** Public `-2` vs `-20` interoperability material and 2026 controller testival briefings show `-2` PnC uses ECDSA secp256r1 with server-side certificate, while `-20` uses mutual TLS with secp521r1 or Ed448 vehicle and CPO certificates; roots cannot be reused between editions ([CharIN 2026 Testival technical briefing](https://www.charin.global/media/pages/events/iso-15118-20-testival-north-america-2026-sacramento/info/0d792ca7a5-1793800205/testival_na2026_technical_briefing.pdf), accessed 2026-12-26). §6.3 therefore treats chain and curve validation as edition-specific and denies mixed combinations.
3. **Amendment 1:2026 scope gap.** [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) (accessed 2026-12-26) adds AC DER service, MCS service and an improved security concept; the 01c baseline does not allocate canonical IDs for AC DER or MCS. `VAR-CVAN-001` marks MCS service readiness as *(assumption)* and the dossier does not claim certified MCS or AC DER deployment.
4. **V2G deployment ecosystem constraint.** *G-D6-04* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) notes that production V2L (≈3.6–3.7 kW) is mature while ISO 15118-20 V2G has low real-world interoperability and requires certified bidirectional hardware, metering and grid-code anti-islanding. Accordingly `SWC-EN-ISO-SESSION` only forwards `bpt_schedule` as a request; `ECU-EN-V2L` and G4 grid-code authority remain the enforcement points.
5. **ISO 26262 and SOTIF scope.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes electric shock, fire and energy-release hazards unless directly caused by malfunctioning E/E behaviour; EVCC comms safety is therefore about inconsistent authorization and setpoint communication, not HV shock protection. [ISO 21448:2022](https://www.iso.org/standard/89949.html) (SOTIF) is not claimed for the EVCC protocol stack itself; it applies only if downstream automated energy-management functions with sensing/perception are introduced.
6. **Diagnostic and update governance.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) distinguishes `0x27` SecurityAccess from `0x29` Authentication; trust-store writes use `0x29` with HSM challenge-response. UN R155 [2025/5] and UN R156 01 series bind TLS/PKI updates to CSMS/SUMS and RXSWIN anti-downgrade, avoiding field downgrade to TLS 1.2 for `-20` sessions.

---

## References

- ISO 15118-20:2022 — Road vehicles — Vehicle-to-grid communication interface — Part 20: Network and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022 full text (public USDOT/ANSI mirror, clauses `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2356]`, `[V2G20-2362]`): https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- CharIN, Implementation Guide for TLS with ISO 15118 (2026-04-18): https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- CharIN, ISO 15118-20 Controller Testival NA 2026 technical briefing (TLS 1.3, secp521r1, OCSP): https://www.charin.global/media/pages/events/iso-15118-20-testival-north-america-2026-sacramento/info/0d792ca7a5-1793800205/testival_na2026_technical_briefing.pdf (accessed 2026-12-26)
- Published `-2` vs `-20` PnC comparison (charge-loop and precharge timers, cipher/curve tables): https://mecofe.com/blog/pnc-iso-15118-2-vs-20 (accessed 2026-12-26)
- RFC 8446 — The Transport Layer Security (TLS) Protocol Version 1.3: https://www.rfc-editor.org/rfc/rfc8446 (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/89949.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` vs `0x29`): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 13400 — Diagnostic communication over Internet Protocol (DoIP): https://www.iso.org/standard/86186.html (accessed 2026-12-26)
- IEC 61851-1:2017 and IEC 62196-1:2025 preview — conductive charging and connector requirements: https://webstore.iec.ch/en/publication/33644 ; https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf (accessed 2026-12-26)
- UN Regulation No. 155 [2025/5], Cybersecurity Management System: https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)

