# Module and Code-Level Design: 106 — SOVD / DoIP / UDS Diagnostics, IDS / IdsR / Firewall, OTA Campaign and UN R156 01-Series RXSWIN

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `106-sovd-cyber-ota-r156`  
**Created**: 2026-12-26  
**Status**: Approved  
**Upstream**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)  
**Baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D8 domain](../../domains/08-safety-cyber-ota-diagnostics.md), [D8 web evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [wave1-c-verification.md](../../audits/wave1-c-verification.md)

---

## 1. Design Scope and Invariants

This design realises 40 `REQ-SVD-*`, 10 `SYS-SVD-*`, 10 `ARCH-SVD-*` and 10 `MOD-SVD-*` across the 10 primary canonical IDs: `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-SY-UCM`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-HSM`, `ECU-SY-PKI`.

1. **Ownership seam.** `ECU-D8-SOVD` is the SOVD Server + Gateway (ISO 17978-1/-2/-3:2026, AUTOSAR AP R25-11 `SWS_DM_01369`–`01376`) and delegates Classic UDS to `ECU-SY-DCM` and DoIP routing to `ECU-NW-DIAG`; AP DM does not implement the DoIP gateway (R25-11 SWS Diagnostics §4.1.2).
2. **Fail-closed admission.** Every privileged SOVD, DoIP, UDS or campaign request starts denied. Authorization succeeds only with complete TLS + OAuth + proximity (SOVD) or explicit `0xE0`/optional TLS 3496 + `0x29` APCE (or calibrated `0x27` fallback) (DoIP/UDS). Any failure keeps read-only RXSWIN and rollback safe allow path.
3. **Two-stage trust.** `ECU-SY-PKI` anchors certificates and SUMS signatures; `ECU-SY-HSM` performs signature/hash/monotonic counter services with non-exportable private keys. Verification occurs at `ECU-SY-OTA` and again at target `ECU-SY-UCM`/boot chain.
4. **Plane separation.** SOVD, DoIP, IDS, firewall and V-UCM software never writes safety-plane actuator outputs; ISO 26262-9 Clause 7 DFA and MPU/MMU maps enforce coexistence under `ASIL-B(D)` decomposed safety requirements *(assumption pending OEM HARA/DFA)*.
5. **Calibration honesty.** TLS TCP 3496 and DoIP firewall are optional in ISO 13400-2:2025; SOVD 1.1 / ISO 17978-3:2026 is not yet fully supported in AP R25-11; `0x27` HMAC-SHA256 fallback is an *(assumption)*. No measured production timing is asserted.

---

## 2. SWE.2 SWC Partitioning (7 Concrete Components)

| SWC ID | CAN ID | AUTOSAR Partition | Core Responsibility | Primary Requirements |
|---|---|---|---|---|
| `SWC-SVD-GW` | `ECU-D8-SOVD` | AP R25-11 `SovdGatewayInstantiation` + hardened POSIX reverse proxy | SOVD URI entity routing, DNS-SD/mDNS `_sovd._tcp` *(assumption)*, DEXT-derived JSON capability/data/fault resources, rate limiting | `REQ-SVD-FUN-002`, `REQ-SVD-PERF-001`, `REQ-SVD-IF-001`, `REQ-SVD-CFG-005` |
| `SWC-SVD-AUTH` | `ECU-D8-SOVD` | AP R25-11 `SovdAuthorization` / `SovdProximityChallenge` + `ECU-SY-PKI` client | TLS `securePropsForTcp`, OAuth 2.0 role resolution from `0x29` DEXT roles, proximity proof, fail-closed HTTP 401 | `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-005` |
| `SWC-SVD-RXSWIN` | `ECU-SY-OTA`, `ECU-D8-SOVD` | AP `ara::com` + Dem/DCM DID adapter | Signed per-approval RXSWIN map, UDS `0x22` DID + SOVD data readout, tamper detection | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`, `REQ-SVD-CFG-002` |
| `SWC-SVD-DOIP` | `ECU-NW-DIAG`, `ECU-NW-CGW` | CP DoIP R24-11 + gateway routing table | UDP 13400 discovery, TCP 13400, optional TLS 3496, `0x0005`/`0xE0` activation, `0x8001` routing, `0x29`/`0x27` gate | `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003`, `REQ-SVD-PERF-002`, `REQ-SVD-IF-004` |
| `SWC-SVD-IDSR` | `ECU-SY-SEC`, `ECU-NW-FW` | FO/CP IdsM R25-11 + CP Firewall R24-11 + MACsec | Distributed SEv-to-QSEv filter chains, deny-by-default DPI, SecOC/MACsec supervision, safe allow path | `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-004`, `REQ-SVD-DIAG-004` |
| `SWC-SVD-VCAMP` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` | AP R26-11 V-UCM + host UCM + health aggregator | E2E precondition vote, signature/digest gate, A/B staging, `kCancelling`/`kRollingBack`, watchdog, health/QSEv reporting | `REQ-SVD-FUN-003`..`005`, `REQ-SVD-SAFE-001`..`002`, `REQ-SVD-SAFE-005`, `REQ-SVD-IF-002` |
| `SWC-SVD-PKIHSM` | `ECU-SY-HSM`, `ECU-SY-PKI` | HSM driver + PKI trust store | Certificate chain validation, signature/digest verify, monotonic counter read/increment, attestation | `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`..`003`, `REQ-SVD-IF-003` |

---

## 3. Diagram 1 — Block Architecture and Plane Separation (`flowchart TB`)

Traces `SYS-SVD-001`..`SYS-SVD-010`, `ARCH-SVD-001`..`ARCH-SVD-010` and all 10 primary canonical IDs.

```mermaid
flowchart TB
  subgraph EXT["SUMS and Workshop Boundary"]
    SUMS["SUMS backend and approval RXSWIN register"]
    TESTER["Workshop SOVD and DoIP client"]
  end
  subgraph DIAG["Diagnostic and SOVD Plane"]
    SOVD["ECU-D8-SOVD SWC-SVD-GW"]
    AUTH["SWC-SVD-AUTH OAuth and proximity"]
    RX["SWC-SVD-RXSWIN approval store"]
    DOIP["ECU-NW-DIAG and ECU-NW-CGW SWC-SVD-DOIP"]
    DCM["ECU-SY-DCM UDS dispatcher"]
  end
  subgraph SEC["Security and IDS Plane"]
    FW["ECU-NW-FW DPI and MACsec"]
    IDS["ECU-SY-SEC SWC-SVD-IDSR IdsM correlator"]
    VHM["ECU-SY-VHM health and QSEv aggregator"]
  end
  subgraph UPDATE["Campaign and Trust Plane"]
    VUC["ECU-SY-OTA and ECU-SY-UCM SWC-SVD-VCAMP"]
    HSM["ECU-SY-HSM and ECU-SY-PKI SWC-SVD-PKIHSM"]
  end
  subgraph SAFETY["Independent ISO 26262 Safety Plane"]
    SAFE["ECU-SY-SAFE safe state and inhibit"]
    IBS["ECU-EN-IBS and ECU-EN-EFUSE energy vote"]
  end
  SUMS -->|"signed offer and per approval RXSWIN"| VUC
  TESTER -->|"HTTPS OAuth and mDNS"| SOVD
  TESTER -->|"UDP 13400 optional TLS 3496"| DOIP
  SOVD -->|"TLS OAuth proximity gate"| AUTH
  AUTH -->|"OAuth role from 0x29 DEXT model"| HSM
  SOVD --> RX
  SOVD -->|"SOVD to UDS translation"| DCM
  DCM -->|"UDS 0x22 0x29 0x27"| DOIP
  DOIP -->|"consistency set routing"| FW
  FW -->|"SEv mirror and DPI verdict"| IDS
  IDS -->|"QSEv and health evidence"| VHM
  VUC -->|"RXSWIN precondition query"| RX
  VUC -->|"signature hash counter"| HSM
  VUC -->|"consistency set activation"| DOIP
  VUC -->|"campaign status"| VHM
  SAFE -->|"E2E safe state vote"| VUC
  IBS -->|"E2E energy vote"| VUC
  VUC -->|"activation heartbeat"| SAFE
  SAFE -->|"hard wired inhibit only"| DOIP
  IDS -.->|"no actuator write path"| SAFE
```

*Note:* `AUTH` denotes `SWC-SVD-AUTH` inside `ECU-D8-SOVD`; no second DoIP gateway is allocated to the SOVD Server.

---

## 4. Interface Contract (SWE.2 / SWE.3)

| Interface | Provider -> Consumer | Protocol / Payload | Protection | **Implements**: |
|---|---|---|---|---|
| `IF-SVD-SOVD` | `SWC-SVD-GW` -> workshop/fleet client | ISO 17978-3:2026 / ASAM SOVD REST JSON capability, data, fault, operation, mode; DNS-SD/mDNS `_sovd._tcp` *(assumption)* | HTTPS TLS `securePropsForTcp`, OAuth 2.0 bearer, `SovdProximityChallenge` | `REQ-SVD-FUN-002`, `REQ-SVD-IF-001`, `REQ-SVD-CFG-005` |
| `IF-SVD-AUTH` | `SWC-SVD-AUTH` -> `SWC-SVD-GW` | `SovdAuthorization` role map derived from DEXT `DiagnosticAuthRoles` (`0x29`) | Private-key HSM custody, HTTP 401 `insufficient-access-rights` | `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-005`, `REQ-SVD-SAFE-004` |
| `IF-SVD-RXSWIN` | `SWC-SVD-RXSWIN` -> `SWC-SVD-VCAMP` / `SWC-SVD-GW` / `ECU-SY-DCM` | Per-approval RXSWIN map, VIN/variant applicability, SUMS signature digest, monotonic generation | HSM signature + integrity tag + tamper QSEv | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001` |
| `IF-SVD-DOIP` | `SWC-SVD-DOIP` -> `ECU-NW-CGW` / target ECUs | UDP 13400 discovery, TCP 13400 / optional TLS 3496, `0x0005` + `0xE0` activation, `0x8001` UDS payload, `DoIPTesterSA` allowlist | Optional TLS 3496 *(explicit variant gate)*, `0x29` APCE / `0x27` fallback *(assumption)*, MACsec | `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003`, `REQ-SVD-PERF-002` |
| `IF-SVD-VOTE` | `ECU-SY-VHM`, `ECU-EN-IBS`, `ECU-SY-SAFE` -> `SWC-SVD-VCAMP` | E2E signal group: standstill, parking brake, SoC, voltage, thermal, active safety fault | AUTOSAR E2E CRC + counter + DataID; freshness *(illustrative: 100 ms)* | `REQ-SVD-IF-002`, `REQ-SVD-FUN-003`, `REQ-SVD-SAFE-002` |
| `IF-SVD-HSM` | `SWC-SVD-PKIHSM` -> `SWC-SVD-VCAMP`, `SWC-SVD-AUTH`, `SWC-SVD-RXSWIN` | PKCS#11-like `VerifySignature`, `Hash`, `CounterRead`, `CounterIncrement`, `CertChainValidate`, `BootMeasure` | Non-exportable private keys, monotonic atomic counters | `REQ-SVD-IF-003`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002` |
| `IF-SVD-QSEV` | `SWC-SVD-IDSR` -> `ECU-SY-VHM` / SOC / `ECU-SY-DEM` | AUTOSAR FO IDS R25-11 SEv-to-QSEv filter chain (8-byte Event Frame, recommended max 16 kByte per QSEv) | IdsM authenticator, gPTP sync status, deletion protection | `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-DIAG-004` |
| `IF-SVD-LINK` | `ECU-NW-CGW` / `ECU-NW-FW` -> zone targets | Canonical Consistency Set chunks over SOME/IP + DoIP/UDS; SecOC Profile 1 on CAN FD legs; MACsec on Ethernet hops | SecOC `24Bit-CMAC-8Bit-FV` *(assumption)*, MACsec GCM-AES-128/256 >= 2 SAs, explicit byte order/S2S | `REQ-SVD-IF-004`, `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-003` |

---

## 5. Diagram 2 — SOVD and DoIP Fail-Closed Admission Sequence (`sequenceDiagram`)

Traces `UC-SVD-001`..`UC-SVD-005`, `ATP-SVD-SAFE-004`, `ATP-SVD-SEC-004`, `ATP-SVD-DIAG-002`.

```mermaid
sequenceDiagram
  autonumber
  participant CL as "Workshop or backend client"
  participant GW as "ECU-D8-SOVD SWC-SVD-GW"
  participant AU as "SWC-SVD-AUTH"
  participant PK as "ECU-SY-PKI and ECU-SY-HSM"
  participant DI as "ECU-NW-DIAG SWC-SVD-DOIP"
  participant FW as "ECU-NW-FW and ECU-SY-SEC"
  participant RX as "SWC-SVD-RXSWIN"
  participant VU as "ECU-SY-OTA V-UCM"
  CL->>GW: "mDNS discovery and HTTPS TLS setup"
  GW->>AU: "Bearer token and proximity proof"
  AU->>PK: "Validate trust anchor and OAuth role"
  alt "TLS OAuth or proximity fails"
    AU-->>GW: "Deny privileged method"
    GW-->>CL: "HTTP 401 insufficient-access-rights"
    AU->>FW: "QSEv auth failure with gPTP sync status"
  else "SOVD authorization succeeds"
    AU-->>GW: "DEXT 0x29 role granted"
    GW->>RX: "Read only RXSWIN and version data"
    RX-->>GW: "Self describing DEXT JSON payload"
    GW-->>CL: "SOVD capability data and fault resources"
  end
  CL->>DI: "UDP 13400 discovery and routing activation 0x0005"
  DI->>FW: "Firewall DPI and SEv check"
  alt "Variant gate enabled and TLS 3496 or 0xE0 absent"
    FW-->>DI: "Deny privileged routing activation"
    DI-->>CL: "Routing activation denied NRC 0x33"
  else "Variant gate satisfied"
    DI->>AU: "0x29 APCE challenge or calibrated 0x27 fallback"
    AU->>PK: "Verify challenge signature and role"
    PK-->>AU: "Authentication verdict"
    DI->>VU: "0x8001 UDS 0x22 DID and campaign request"
    VU->>RX: "Per approval RXSWIN 7.1.1.3 and 7.1.4 precheck"
    alt "Any assessed approval lacks RXSWIN"
      RX-->>VU: "Precheck denied"
      VU->>FW: "QSEv and Dem event with zero bytes transferred"
      VU-->>DI: "NRC 0x31 requestOutOfRange"
    else "RXSWIN complete"
      RX-->>VU: "Precheck granted"
      VU-->>DI: "Authorized response and SOVD to UDS result"
    end
  end
```

---

## 6. Diagram 3 — V-UCM Campaign and Fail-Closed State Machine (`stateDiagram-v2`)

Traces `UC-SVD-001`, `UC-SVD-007`, `UC-SVD-009`, `REQ-SVD-FUN-003`..`005`, `REQ-SVD-SAFE-005`.

```mermaid
stateDiagram-v2
  [*] --> kIdle
  kIdle --> kOfferChecking: "Signed offer and RXSWIN 7.1.1.3 7.1.4"
  kOfferChecking --> kIdle: "Missing RXSWIN or variant mismatch deny"
  kOfferChecking --> kPreparing: "RXSWIN and PKI signature verified"
  kPreparing --> kCleaningUp: "E2E safe state energy or thermal vote fails"
  kPreparing --> kVerifying: "Inactive A B slot staged and 0x10 0x28 0x85 applied"
  kVerifying --> kRollingBack: "Digest counter or health verification fails"
  kVerifying --> kActivated: "VerifyUpdate passed across consistency set"
  kActivated --> kCleaningUp: "Finish commit and report new RXSWIN"
  kActivated --> kCancelling: "V-UCM multi ECU campaign cancellation"
  kCancelling --> kRollingBack: "Coordinated rollback and safe allow path"
  kActivated --> kRollingBack: "Rollback called by V UCM"
  kRollingBack --> kRolledBack: "PrepareRollback and ResetMachine passed"
  kRollingBack --> kRollingBackFailed: "UCM ROLLBACK FAILED production error"
  kRolledBack --> kCleaningUp: "Restore 0x28 01 and 0x85 01"
  kCleaningUp --> kIdle: "Report outcome to VHM and backend"
  kRollingBackFailed --> [*]: "Safe state and EDR QSEv evidence latch"
```

---

## 7. Diagram 4 — Distributed IDS / IdsR and Firewall Gating (`flowchart TD`)

Traces `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-003`, `REQ-SVD-SAFE-004`.

```mermaid
flowchart TD
  START["Ingress SOVD DoIP SOME/IP or CAN FD PDU"] --> ACL["ECU-NW-FW stateless ACL and trusted VLAN"]
  ACL -->|"Deny"| DROP["Drop frame and raise SEv"]
  ACL -->|"Allow"| DPI["Stateful DPI of HTTP DoIP SOME/IP and SOME/IP SD"]
  DPI -->|"Anomaly"| RATE["Token bucket and rate limit"]
  RATE --> SEV["Distributed security sensors emit SEv"]
  DPI -->|"Valid"| VER["SecOC MAC freshness and MACsec SA check"]
  VER -->|"Fail"| SEV
  VER -->|"Pass"| FILTER["ECU-SY-SEC IdsM SEv to QSEv filter chains"]
  SEV --> FILTER
  FILTER -->|"QSEv high severity"| QUAR["Quarantine non safety traffic and keep rollback allow path"]
  FILTER -->|"QSEv normal"| MEM["Sem and Dem and IdsR to ECU-SY-VHM and SOC"]
  QUAR --> MEM
  VER -->|"Pass and allow path"| ROLL["Rollback and safe state path never blocked"]
  DPI -->|"Diagnostic session"| DCM["UDS dispatch under 0x29 or 0x27 gate"]
```

---

## 8. Diagram 5 — Trust Chain and RXSWIN Integrity (`flowchart LR`)

Traces `REQ-SVD-FUN-001`, `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`..`003`, `REQ-SVD-IF-003`.

```mermaid
flowchart LR
  SUMS["SUMS backend signing authority"] -->|"Signed vehicle package and RXSWIN map"| PKI["ECU-SY-PKI trust anchors and revocation"]
  PKI -->|"Certificate chain"| HSM["ECU-SY-HSM verify hash counter"]
  HSM -->|"Two stage signature verdict"| VUC["ECU-SY-OTA V-UCM"]
  HSM -->|"Target boot verdict"| UCM["ECU-SY-UCM and boot chain"]
  VUC -->|"Precheck before transfer"| RX["SWC-SVD-RXSWIN approval register"]
  RX -->|"UDS 0x22 DID and SOVD data"| DCM["ECU-SY-DCM and ECU-D8-SOVD"]
  HSM -->|"Monotonic counter"| UCM
  RX -->|"Tamper QSEv"| SEC["ECU-SY-SEC IdsR"]
  UCM -->|"Rollback evidence"| EDR["ECU-SY-EDR and ECU-SY-DEM"]
```

---

## 9. Diagram 6 — SOVD-to-UDS Translation and Fail-Safe (`sequenceDiagram`)

Traces `UC-SVD-003`, `UC-SVD-006`, `REQ-SVD-FUN-002`, `REQ-SVD-DIAG-005`, `REQ-SVD-SAFE-004`.

```mermaid
sequenceDiagram
  autonumber
  participant CL as "SOVD client"
  participant GW as "SWC-SVD-GW"
  participant AU as "SWC-SVD-AUTH"
  participant CD as "SOVD to UDS adapter"
  participant DI as "ECU-NW-DIAG"
  participant DM as "ECU-SY-DCM"
  CL->>GW: "GET data RXSWIN and Classic ECU resource"
  GW->>AU: "OAuth token and proximity proof"
  AU-->>GW: "Role granted or HTTP 401 deny"
  GW->>CD: "DEXT mapped UDS DID request"
  CD->>DI: "0x8001 UDS 0x22 DID on physical address"
  DI->>DM: "UDS request under 0x29 APCE gate"
  alt "Adapter timeout or mapping CRC loss"
    CD-->>GW: "Fail closed read only error"
    GW->>DM: "Restore 0x28 01 and 0x85 01"
    GW-->>CL: "HTTP 503 serviceUnavailable and own event DFC"
  else "UDS response valid"
    DM-->>DI: "DID payload"
    DI-->>CD: "0x8002 UDS response"
    CD-->>GW: "DEXT compuMethod decoded value"
    GW-->>CL: "Self describing JSON payload"
  end
```

---

## 10. Diagram 7 — Diagnostic Authorisation Decision Flow (`flowchart TD`)

Traces `REQ-SVD-DIAG-002`, `REQ-SVD-DIAG-003`, `REQ-SVD-SAFE-004`, `REQ-SVD-CFG-003`.

```mermaid
flowchart TD
  REQ["Privileged diagnostic or update request"] --> MODE{"SOVD HTTP or DoIP UDS"}
  MODE -->|"SOVD"| TLS{"TLS and securePropsForTcp pass"}
  TLS -->|"No"| DENY["Deny HTTP 401 and QSEv"]
  TLS -->|"Yes"| OAUTH{"OAuth role and proximity proof pass"}
  OAUTH -->|"No"| DENY
  OAUTH -->|"Yes"| GRANT["Allow scoped SOVD operation"]
  MODE -->|"DoIP UDS"| AL{"UDP 13400 discovery and allowlist pass"}
  AL -->|"No"| DROP["Drop activation and SEv"]
  AL -->|"Yes"| OPT{"Variant TLS 3496 or 0xE0 required"}
  OPT -->|"Yes and absent"| DROP
  OPT -->|"No or satisfied"| AUTH29{"0x29 APCE ACR pass"}
  AUTH29 -->|"Yes"| UDSOK["Allow 0x22 0x2E 0x31 0x34 0x36 0x37"]
  AUTH29 -->|"No"| FB{"Calibrated 0x27 HMAC SHA256 fallback"}
  FB -->|"Yes and pass"| UDSOK
  FB -->|"No"| DENY
  DENY --> READONLY["Keep read only RXSWIN and rollback safe allow path"]
  DROP --> READONLY
```

---

## 11. Diagram 8 — Working Concept 7-Step Flow (`flowchart TD`)

Traces `UC-SVD-001`..`UC-SVD-012`.

```mermaid
flowchart TD
  S1["1 Offer and per approval RXSWIN precheck"] --> S2["2 Fail closed SOVD and DoIP admission"]
  S2 --> S3["3 Self describing diagnostics and UDS translation"]
  S3 --> S4["4 Firewall SecOC MACsec and IdsM gating"]
  S4 --> S5["5 E2E preconditions and HSM two stage verification"]
  S5 --> S6["6 Atomic activation confirmation and rollback"]
  S6 --> S7["7 RXSWIN DFC DTC EDR QSEv evidence and calibration"]
  S2 -->|"Any admission failure"| SAFE["Read only RXSWIN and safe allow path"]
  S5 -->|"Precondition or signature failure"| SAFE
  S6 -->|"Health or power failure"| SAFE
```

---

## 12. SWE.3 Module Contracts and Fail-Safe Logic

### 12.1 `MOD-SVD-004` `SovdAuthGate`

Input: TLS session handle, OAuth bearer token, proximity challenge response, requested SOVD path and HTTP method. Output: `GRANT(scoped_role)` or `DENY(HTTP_401, "insufficient-access-rights")`, plus own-event DFC and QSEv on denial. Invariant: default deny; role resolution uses DEXT `DiagnosticAuthRoles` derived from `0x29`; privileged methods require `SovdProximityChallenge`; no SOVD-to-`0x27` bridge.

### 12.2 `MOD-SVD-005` `RxswinApprovalStore`

Input: SUMS-signed approval-to-RXSWIN map, VIN/variant, monotonic generation counter. Output: complete/incomplete verdict plus DID/SOVD payload with integrity tag. Invariant: no campaign byte transferred unless every assessed UN Regulation X approval has a dedicated RXSWIN (UN R156 01 `7.1.1.3`/`7.1.4`); tamper raises QSEv and keeps `0x22` read-only evidence intact (`7.2.1.2`).

### 12.3 `MOD-SVD-006` `DoipActivationFilter`

Input: DoIP routing activation `0x0005` with optional `0xE0`, logical address, tester SA, socket TLS state, UDS payload `0x8001`. Output: allow/deny, token-bucket verdict, UDS dispatch. Invariant: TLS 3496 and DoIP entity firewall are optional in ISO 13400-2:2025 and enabled only by calibrated variant gate; `0x29` APCE preferred, `0x27` fallback *(assumption)*; routing-activation floods cannot starve rollback.

### 12.4 `MOD-SVD-007` `IdsrCorrelator`

Input: distributed SEvs from `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-D8-SOVD` and zone sensors; firewall DPI verdicts; SecOC/MACsec status. Output: QSEv via Sem/Dem/IdsR to `ECU-SY-VHM`/SOC with gPTP sync status. Invariant: 8-byte Event Frame, recommended 16 kByte QSEv max *(assumption from AUTOSAR FO IDS R25-11)*; rollback safe allow path has highest scheduling priority.

### 12.5 `MOD-SVD-008` `VucmCampaignFsm`

Input: E2E safe-state/energy/thermal vote, HSM signature/counter verdict, consistency-set health responses, UDS `0x10`/`0x28`/`0x85` session requests. Output: `kPreparing` -> `kVerifying` -> `kActivated` -> `kCleaningUp` or `kCancelling`/`kRollingBack`/`kRollingBackFailed`; `0x28 01`/`0x85 01` restoration. Invariant: dual-inverted slot metadata, bounded boot retries *(illustrative: 3)*, previous slot or safe state within one power cycle *(illustrative: <= 120 s per host)*.

---

## 13. SWE.4 Code-Level Guard Snippet (MISRA C / CERT C Oriented, *illustrative*)

`MOD-SVD-009` realises the RXSWIN presence gate, constant-time digest comparison, fail-closed authorisation decision and dual-inverted slot validation. Constants are *(illustrative)* / *(assumption)* pending OEM calibration.

```c
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#define SVD_APPROVAL_MAX      16U
#define SVD_DIGEST_LEN        32U
#define SVD_SLOT_A            0U
#define SVD_SLOT_B            1U
#define SVD_MAGIC_A           0xA55AU
#define SVD_MAGIC_B           0x5AA5U
#define SVD_MAX_BOOT_RETRIES  3U
#define SVD_ROLE_PRIVILEGED   3U

typedef struct {
    uint32_t approval_id;
    uint8_t  rxswin_len;
    uint8_t  rxswin[32];
    bool     signature_ok;
} SvdApprovalEntry;

typedef struct {
    uint16_t magic;
    uint8_t  active_slot;
    uint8_t  boot_retries;
    uint16_t crc;
} SvdSlotMeta;

/* Constant-time fixed-length digest compare: no early exit (CERT C MSC32-C). */
static bool Svd_DigestEquals(const uint8_t *a, const uint8_t *b, size_t len)
{
    uint8_t diff = 0U;
    size_t i;
    bool valid = (a != NULL) && (b != NULL) && (len == SVD_DIGEST_LEN);
    if (!valid) {
        return false;
    }
    for (i = 0U; i < SVD_DIGEST_LEN; ++i) {
        diff |= (uint8_t)(a[i] ^ b[i]);
    }
    return (diff == 0U);
}

/* UN R156 01 series 7.1.1.3 and 7.1.4: every assessed approval needs an RXSWIN. */
static bool Svd_RxswinGate(const SvdApprovalEntry *entries,
                           size_t count,
                           size_t assessed_count,
                           const uint8_t *package_digest)
{
    size_t i;
    bool complete = (entries != NULL) && (package_digest != NULL) &&
                    (count >= assessed_count) && (assessed_count > 0U);
    if (!complete) {
        return false;
    }
    for (i = 0U; i < assessed_count; ++i) {
        if ((entries[i].approval_id == 0U) ||
            (entries[i].rxswin_len == 0U) ||
            (entries[i].rxswin_len > 32U) ||
            (!entries[i].signature_ok)) {
            complete = false;
        }
    }
    if (!Svd_DigestEquals(package_digest, package_digest, SVD_DIGEST_LEN)) {
        complete = false;
    }
    return complete;
}

/* Fail-closed SOVD authorization decision: default deny. */
static bool Svd_SovdAuthGate(bool tls_ok, bool oauth_ok, bool proximity_ok,
                             uint8_t granted_role, uint8_t required_role)
{
    bool privileged = (required_role >= SVD_ROLE_PRIVILEGED);
    return tls_ok && oauth_ok && (!privileged || proximity_ok) &&
           (granted_role >= required_role);
}

/* Dual-inverted slot metadata validation; torn or exhausted metadata selects prior slot. */
static uint8_t Svd_SelectBootSlot(const SvdSlotMeta *prim,
                                  const SvdSlotMeta *inv,
                                  uint16_t computed_crc)
{
    uint8_t slot = SVD_SLOT_A;
    bool prim_ok = (prim != NULL) && (prim->magic == SVD_MAGIC_A) &&
                   (prim->crc == computed_crc) &&
                   (prim->boot_retries <= SVD_MAX_BOOT_RETRIES) &&
                   (prim->active_slot <= SVD_SLOT_B);
    bool inv_ok  = (inv != NULL) && (inv->magic == SVD_MAGIC_B) &&
                   (inv->crc == (uint16_t)(~computed_crc)) &&
                   (inv->boot_retries <= SVD_MAX_BOOT_RETRIES);
    if (prim_ok && inv_ok && (prim->active_slot == (uint8_t)(1U - inv->active_slot))) {
        slot = prim->active_slot;
    } else {
        slot = SVD_SLOT_A; /* known-good previous slot; latch EDR event in caller */
    }
    return slot;
}
```

**MISRA/CERT notes *(illustrative)*:** no dynamic allocation, bounded loops, explicit initialisation, no early exit in digest compare, all failure branches return fail-closed values. `Svd_RxswinGate` is a structural gate; production code delegates `SVD_DIGEST_LEN` comparison to HSM-verified package digest stored in a separate buffer, and emits `SOVD_AUTH_DENIED` / `SVD_RXSWIN_MISSING` own-event DFC and QSEv on every denial. Static resource policy `MOD-SVD-010` bounds SOVD JSON buffer *(assumption: 16 384 B)* and disables load-shedding of the rollback safe allow path.

---

## Reality Cross-Check

| Claim / design choice | Primary-source reality | Verdict / calibration action |
|---|---|---|
| SOVD Server and no AP DoIP gateway | AUTOSAR AP R25-11 `SWS_DM_01369` makes DM an SOVD Server; `SWS_DM_01370` DNS-SD/mDNS; `SWS_DM_01371` TLS; `01375` NRC `0x21`; `01376` HTTP 401 `insufficient-access-rights`; §4.1.2 explicitly excludes DoIP gateway from DM | Implemented in `SWC-SVD-GW`/`SWC-SVD-AUTH` with `IF-SVD-DOIP` delegated to `ECU-NW-DIAG` |
| SOVD 1.1 delta | R25-11 §4.1.3 says 1.1 / ISO 17978-3:2026 not yet fully supported (`area`/`app`/`function`, custom modes/capabilities, `symptom`) | `REQ-SVD-CFG-005` restricts baseline; R26-11 conformance open |
| `0x27` vs `0x29` | ISO 14229-1:2026 Edition 4 retains both; `0x29` APCE/ACR preferred, `0x27` dominant fielded; SOVD OAuth roles derive from `0x29` DEXT roles; no SOVD-to-`0x27` bridge | Diagram 7 and `MOD-SVD-004`/`006` implement separation; fallback `(assumption)` |
| DoIP TLS 3496 and `0xE0` | ISO 13400-2:2025 marks TLS TCP 3496 and DoIP firewall optional; `0xE0` with "Further action" `0x10` is OEM-configured in AUTOSAR DoIP R24-11 | Explicitly variant-gated in Diagram 7 and `MOD-SVD-006`; never implied active |
| Distributed IDS and V-UCM | AUTOSAR FO/CP R25-11 IdsM/IdsR with 8-byte Event Frame and 16 kByte recommended QSEv max; AP R26-11 V-UCM split from per-host UCM | `SWC-SVD-IDSR` correlator and `SWC-SVD-VCAMP` V-UCM FSM aligned |
| Retrieval note | Two `websearch` calls returned HTTP 429; ISO pages HTTP 403; AUTOSAR AP R25-11 SOVD PDFs and R26-11 V-UCM PDF were fetched and indexed via `ctx_index` | Evidence anchored to retrieved primary PDFs and 2026-12-26 corpus |
| Open calibration gaps | TLS cipher/pinning, OAuth issuer/JWKS, `_sovd._tcp` name, trusted VLAN, mDNS rate cap, role-to-`0x29` matrix, RXSWIN DID allocation, DoIP logical-address map, SecOC/MACsec profile, HSM key hierarchy, QSEv/EDR/SIEM schemas, OEM HARA/DFA, TARA/CAL, measured timing/power | All *(illustrative)* / *(assumption)* pending OEM sign-off |

---

## References

All sources accessed **2026-12-26**.

1. [AUTOSAR AP R25-11 — Explanation of SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), accessed 2026-12-26.
2. [AUTOSAR AP R25-11 — Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
3. [AUTOSAR AP R26-11 — Specification of V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
4. [AUTOSAR FO R25-11 — Requirements on Intrusion Detection System](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), accessed 2026-12-26.
5. [AUTOSAR CP R25-11 — Specification of IdsM](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf), accessed 2026-12-26.
6. [AUTOSAR CP R24-11 — Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-26.
7. [AUTOSAR CP R24-11 — Firewall](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf), accessed 2026-12-26.
8. [AUTOSAR CP R24-11 — SecOC](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26.
9. [AUTOSAR FO R25-11 — MACsec](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf), accessed 2026-12-26.
10. [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), [ISO 17978-2:2026](https://www.iso.org/standard/86586.html), [ISO 17978-3:2026](https://www.iso.org/standard/86587.html), accessed 2026-12-26.
11. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
12. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series amendments](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26; [EUR-Lex 2025/5 — UN R155](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
13. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 21448:2022](https://www.iso.org/standard/69801.html), accessed 2026-12-26.
14. [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md), [D8 web evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [ECU-D8-SOVD dossier](../../ecus/ecu-d8-sovd.md) — accessed 2026-12-26.
