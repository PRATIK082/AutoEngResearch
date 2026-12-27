# ECU-EN-ISO15118 Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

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
