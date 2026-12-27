# ECU-SY-DCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

# ECU-SY-DCM Deep Dossier — Diagnostics Communication Manager vECU

**Canonical ID:** `ECU-SY-DCM` · **Canonical name:** Diagnostics Communication Manager vECU · **Domain:** `D8` Safety, Cybersecurity, OTA, Diagnostics & Health · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Levels:** `DOM` / `SYS.1` / `HAZ` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Provenance:** `DERIVED` (canonical 153-ID catalogue; realised as AUTOSAR CP/AP DCM modules instantiated on `HPC-CENTRAL` and `ZCU-*` hosts, with DoIP gateway routing via `ECU-NW-DIAG`)  
**Baseline:** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [`01d` README](../README.md) · [Canonical 153-ID catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 domain V-Model specification](../domains/08-safety-cyber-ota-diagnostics.md) · [D8 web-evidence reality cross-check](../web-evidence/08-safety-cyber-ota-diagnostics.md)  
**Toolchain contract:** Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gates and `Implements`-directive guard. Local-only tooling is referenced in plain code, never linked.  
**Diagram standard:** Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels and no `<br/>`.

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-DCM` is the canonical **UDS diagnostic communication manager** for workshop, fleet and OTA programming access across `HPC-CENTRAL` and `ZCU-*`. It terminates DoIP ISO 13400-2:2025 on Ethernet (UDP discovery 13400, TCP 13400 unsecured, optional TLS 3496), UDSonCAN ISO 14229-3 via ISO-TP ISO 15765-2 through the zone gateway, and UDSonLIN ISO 14229-7 where applicable. It dispatches ISO 14229-1:2026 services (`0x10` DiagnosticSessionControl, `0x11` ECUReset, `0x14` ClearDiagnosticInformation, `0x19` ReadDTCInformation, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x28` CommunicationControl, `0x29` Authentication, `0x2E` WriteDataByIdentifier, `0x2F` InputOutputControlByIdentifier, `0x31` RoutineControl, `0x34`/`0x36`/`0x37` download, `0x3E` TesterPresent, `0x84` SecuredDataTransmission, `0x85` ControlDTCSetting, `0x86` ResponseOnEvent), enforces session timing P2/P2*/S3, and gates privileged writes and actuator routines on `0x29` Authentication (APCE/ACR with optional DHE session key for `0x84`) with hardened `0x27` HMAC-SHA256 fallback for legacy workshop tools. It queries `ECU-SY-DEM` for DTC/freeze-frame data and obtains cryptographic proof through `ECU-SY-HSM`/`ECU-SY-PKI`.

**Central design invariant (freedom from interference):** `ECU-SY-DCM` is a **request-dispatching vECU with no direct actuator authority**. Every `0x2F` InputOutputControl or `0x31` RoutineControl that could influence a safety-relevant function is translated into a *request* to `ECU-SY-SAFE` or a certified application SWC, which independently verifies standstill, voltage, authentication and safe-state inhibit. Diagnostic traffic, including a DoIP routing-activation flood or malformed UDS frame, must never increase safety-plane heartbeat jitter or starve `ECU-SY-EDR` evidence capture. This implements `REQ-SY-SAFE-004`, `REQ-SY-DIAG-001`..`003` and ISO 26262-9:2018 Clause 7 dependent failure analysis.

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-DCM` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` / `ECU-SY-EDR` own the safety plane | Read-only safety status DID; privilege requests only, never direct safe-state writes |
| `G2` | Zone-local edge | **Instantiated on each `ZCU-*`** for UDSonCAN/LIN and local I/O diagnosis | Route UDS to zone SWCs and `ECU-SY-DEM`; apply request-only inhibit gates |
| `G3` | Central HPC | **Primary instance on `HPC-CENTRAL`** for DoIP, SOME/IP service diagnosis and OTA programming | `0x10 0x02` programming session, `0x28`/`0x85`, RXSWIN DID exposure |
| `G4` | Shared trust / safety link | **Paired gate** with `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-DEM`, `ECU-SY-SAFE` | Handle-based `0x29`/`0x27` proof, DTC/freeze-frame read, request-only safe-state check |
| `G5` | External / cloud interface | **Indirect only** through `ECU-NW-DIAG` / `ECU-SY-SEC` | Allowlisted tester address and TLS `0xE0` secured routing activation; no direct backend socket |

```mermaid
flowchart LR
  subgraph G5["G5 tester and network edge"]
    TEST["Workshop DoIP and UDS tester"]
    FW["ECU-SY-SEC and ECU-NW-FW"]
  end
  subgraph G3["G3 central HPC DCM"]
    ROUTER["SWC-DCM-ROUTER"]
    SESSION["SWC-DCM-SESSION"]
    AUTH["SWC-DCM-AUTH"]
    SVC["SWC-DCM-SVC"]
  end
  subgraph G2["G2 zone DCM instances"]
    ZDCM["ZCU DCM and gateway"]
  end
  subgraph G4["G4 shared trust and diagnostics"]
    HSM["ECU-SY-HSM"]
    PKI["ECU-SY-PKI"]
    DEM["ECU-SY-DEM"]
    UCM["ECU-SY-UCM"]
  end
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE"]
    EDR["ECU-SY-EDR"]
  end
  TEST --> FW
  FW --> ROUTER
  ROUTER --> SESSION
  SESSION --> AUTH
  AUTH --> SVC
  ROUTER --> ZDCM
  SVC --> DEM
  SVC --> UCM
  AUTH --> HSM
  AUTH --> PKI
  SVC -. "privileged request only" .-> SAFE
  SESSION -. "read only status DID" .-> EDR
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `HPC-CENTRAL` + `ZCU-*` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), `ECU-SY-DCM` row |
| SoC class | AUTOSAR CP/AP partition on HPC and ZCU host SoC *(illustrative; exact host silicon per ZCU/HPC dossier)* | Catalogue stack column |
| Stack | AUTOSAR CP DCM R25-11 (`Dcm`, `Dsl`, `Dsp`, `Dsd`), DoIP R24-11 (`DoIPTesterSA` allowlist, `0xE0` secured routing activation), ISO-TP, SecOC; AP diagnostic service cluster (`ara::diag`-class, platform release dependent *(assumption)*); UDS ISO 14229-1:2026, DoIP ISO 13400-2:2025 | [AUTOSAR DCM SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [DoIP SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-26 |
| Active power | 0.4-1.2 W per DCM instance *(illustrative)* | Allocation pending HPC/ZCU partition measurement |
| Sleep / quiescent | <= 0.05 W equivalent; diagnostic wake retained only when configured *(illustrative)* | `REQ-SY-ENV-002` analogue |
| Ambient / junction | -40 to +85 C ambient, <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| Timing | `P2server_max` <= 50 ms, `P2*server_max` <= 5000 ms after NRC `0x78`, `S3Server` 5000 ms *(standard defaults; verify against licensed ISO 14229-2)* | `REQ-SY-PERF-003`, `ATP-SY-007` |
| Buffer / concurrency | *(illustrative: <= 8 kB UDS request/response buffer per channel, <= 4 concurrent DoIP tester sockets)* | Pending tester concurrency and DoIP stack selection |
| Safety / security classification | ASIL-B / SEC; `ASIL-B(D)` FFI decomposition context *(assumption pending OEM HARA)* | `REQ-SY-SAFE-004`, ISO 26262-9 Table 1 |

### 1.3 Variant Applicability

| Variant | DCM deployment | Authentication profile | DoIP / UDS transport | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | `HPC-CENTRAL` + ZCUs | `0x29` where supported plus hardened `0x27` HMAC-SHA256 fallback | DoIP allowlist + UDSonCAN gateway; TLS optional *(assumption)* | D8 Section 8 ledger |
| `VAR-PSUV-001` | Full instance on all hosts | `0x29` APCE with DHE session key and `0x84` preferred; `0x27` legacy fallback | DoIP TLS TCP 3496 + `0xE0` secured routing activation + UDSonCAN | `REQ-SY-DIAG-001`, `ATP-SY-008` |
| `VAR-CVAN-001` | Fleet-readout emphasis | `0x29` APCE with CRL refresh for fleet tools | DoIP secured routing + RXSWIN DID readout over OBD/DoIP | `REQ-SY-DIAG-002`, UN R156 01-series `7.2.1.2` |

```mermaid
flowchart TD
  RX["UDS request from DoIP or ISO-TP"] --> SA["Session and P2 P2* S3 timers"]
  SA --> AUTH["Authentication state check"]
  AUTH -->|"Required and absent"| NRC["NRC 0x34 authenticationRequired"]
  AUTH -->|"Failed"| NRC33["NRC 0x33 or 0x35 to 0x37"]
  AUTH -->|"Pass"| SID["Service ID dispatch"]
  SID -->|"0x19 or 0x22"| READ["Query ECU-SY-DEM and DID table"]
  SID -->|"0x2E or 0x2F or 0x31"| GATE["Standstill voltage and safety request gate"]
  GATE -->|"Conditions fail"| NRC22["NRC 0x22 conditionsNotCorrect"]
  GATE -->|"Pass"| EXEC["Execute through authorized SWC"]
  SID -->|"0x10 0x02"| PROG["Programming session and ECU-SY-UCM gate"]
  READ --> POS["Positive response"]
  EXEC --> POS
  PROG --> POS
  NRC --> NEG["Negative response"]
  NRC33 --> NEG
  NRC22 --> NEG
```

---

## 2. Use Cases

| Use-case ID | Name | Actor / trigger | Participants | Observable outcome | Trace |
|---|---|---|---|---|---|
| `UC-DCM-001` | Workshop DoIP/UDS routing activation | External tester sends routing activation `0x0005` or `0xE0` | `SWC-DCM-ROUTER`, `ECU-NW-DIAG`, `ECU-SY-SEC` | Allowlisted logical address accepted; unauthorised source dropped with SEv; P2/P2* preserved | `UC-SY-007`, `REQ-SY-DIAG-002` |
| `UC-DCM-002` | DTC and freeze-frame readout | Tester `0x19 0x02` / `0x19 0x04` in extended session | `SWC-DCM-SVC`, `ECU-SY-DEM`, `SWC-DCM-AUTH` | DTC status mask and freeze frame returned in secured session; unauthenticated read denied `0x33`/`0x34` | `UC-SY-007`, `ATP-SY-007` |
| `UC-DCM-003` | Privileged DID write and routine control | Tester `0x2E`, `0x2F`, `0x31` | `SWC-DCM-AUTH`, `SWC-DCM-SVC`, `ECU-SY-HSM`, `ECU-SY-SAFE` | `0x29` APCE plus standstill/voltage gate verified; denial returns NRC `0x22`/`0x33`/`0x34`; no direct actuator assertion | `UC-SY-008`, `ATP-SY-008` |
| `UC-DCM-004` | Programming session and DTC suspension | OTA campaign or workshop flash `0x10 0x02`, `0x28`, `0x85 02` | `SWC-DCM-SESSION`, `ECU-SY-UCM`, `ECU-SY-DEM` | Programming gate opened, `0x85 01`/`0x28 01` restored on commit or rollback; safety fault reporting preserved | `UC-SY-005`, `REQ-SY-DIAG-003` |
| `UC-DCM-005` | RXSWIN read for UN R156 01 series | Tester/OBD reads RXSWIN DID | `SWC-DCM-SVC`, `ECU-SY-PKI`, `ECU-SY-VHM` | Dedicated RXSWIN for each UN Regulation X approval returned with manipulation-protection status | `REQ-SY-IF-002`, UN R156 01 series `7.2.1.2` |
| `UC-DCM-006` | Secured diagnostic channel over TLS | Remote diagnostic via `0x29` APCE with DHE | `SWC-DCM-AUTH`, `ECU-SY-HSM`, `ECU-SY-SOC` | Per-session key derived in HSM; subsequent frames carried by `0x84` SecuredDataTransmission | `REQ-SY-DIAG-001`, `ATP-SY-008` |

---

## 3. Mandatory Requirement Catalogue (8 Types, 27 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-FUN-001` | `ECU-SY-DCM` shall dispatch ISO 14229-1:2026 UDS services over DoIP, UDSonCAN and UDSonLIN with session handling, NRC generation and positive/negative response semantics. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-DCM-001`, `ITP-DCM-002` | `UC-DCM-001` |
| `REQ-DCM-FUN-002` | `SWC-DCM-SVC` shall expose `0x19` DTC/freeze-frame and `0x22` DID readout from `ECU-SY-DEM`, including the RXSWIN DID required by UN R156 01-series `7.2.1.2`, without asserting any actuator output. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-004` | ASIL-B · P1 | `ATP-SY-007`, `ITP-DCM-004` | `UC-DCM-002`, `UC-DCM-005` |
| `REQ-DCM-FUN-003` | `SWC-DCM-SESSION` shall manage `0x10` default/extended/programming sessions, `0x3E` TesterPresent, `0x11` ECUReset, `0x28` CommunicationControl and `0x85` ControlDTCSetting with guaranteed restoration on commit, timeout or rollback. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-003` | ASIL-B · P1 | `ATP-SY-005`, `ITP-DCM-003` | `UC-DCM-004` |
| `REQ-DCM-FUN-004` | `SWC-DCM-AUTH` shall support `0x29` Authentication (APCE/ACR with optional DHE session key for `0x84`) and hardened `0x27` SecurityAccess fallback through HSM-backed handles. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, `ITP-DCM-003` | `UC-DCM-003`, `UC-DCM-006` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-PERF-001` | `ECU-SY-DCM` shall enforce UDS `P2server_max` <= 50 ms, `P2*server_max` <= 5000 ms after NRC `0x78`, and `S3Server` 5000 ms *(standard defaults; verify against licensed ISO 14229-2)* across DoIP and UDSonCAN routes. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-PERF-003` | ASIL-B · P1 | `ATP-SY-007`, DoIP/UDS conformance tester | `UC-DCM-001` |
| `REQ-DCM-PERF-002` | Under a routing-activation or UDS flood *(illustrative: 5000 frames/s burst)*, `SWC-DCM-ROUTER` shall apply token-bucket rate limiting within *(illustrative: 20 ms)* while preserving P2/P2* for allowlisted legitimate testers. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-PERF-004` | SEC · P1 | `ATP-DCM-002`, traffic generator | `UC-DCM-001` |
| `REQ-DCM-PERF-003` | `0x29` APCE challenge-response and HSM key derivation shall complete within UDS response budgets *(illustrative: <= 50 ms typical, NRC `0x78` extension permitted)* without blocking safety heartbeat supervision. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-PERF-003` | SEC · P2 | `ITP-DCM-003`, UDS tester | `UC-DCM-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-SAFE-001` | Freedom from interference: UDS parsing, authentication faults and programming session entry shall never assert an actuator output, write safety-plane state or starve `ECU-SY-SAFE` heartbeat supervision. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-DCM-002`, `ITP-DCM-006` | `UC-DCM-003`, `UC-DCM-004` |
| `REQ-DCM-SAFE-002` | `0x2F` InputOutputControl and `0x31` RoutineControl shall be request-only: execution is gated by an independent safety/application SWC checking standstill, voltage and inhibit state; on gate loss the default safe output is retained. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `ATP-SY-008`, `ITP-DCM-005` | `UC-DCM-003` |
| `REQ-DCM-SAFE-003` | Dependent failure analysis shall cover shared power, clock, Ethernet/CAN fabric and diagnostic session state between `ECU-SY-DCM` and `ECU-SY-SAFE`, with ASIL-B(D) decomposition prerequisites and hardware metric retention recorded *(illustrative pending OEM HARA)*. | `HAZ` / `ECU-SY-DCM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-DCM-002`, DFA review | `UC-DCM-004` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-SEC-001` | Privileged services (`0x10 0x02`, `0x2E`, `0x2F`, `0x31`, `0x34`) shall require `0x29` Authentication preferred over `0x27`; legacy `0x27` shall use TRNG-seeded HMAC-SHA256 with device-bound key in HSM and attempt/delay counters. | `SYS.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-DCM-003` |
| `REQ-DCM-SEC-002` | DoIP routing activation shall enforce logical-address allowlist and, where TLS is enabled *(assumption: ISO 13400-2:2025 optional TLS on TCP 3496 explicitly activated)*, certificate validation plus `0xE0` secured routing activation with Further action `0x10`; base DoIP is not authentication. | `SYS.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-002` | SEC · P1 | `ATP-DCM-002`, DoIP fuzzer | `UC-DCM-001` |
| `REQ-DCM-SEC-003` | Remote diagnostic over cellular/Wi-Fi shall mandate bidirectional `0x29` APCE with DHE session-key derivation and `0x84` SecuredDataTransmission for post-authentication frames, with certificate revocation checked via `ECU-SY-PKI`. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-SEC-003` | SEC · P1 | `ATP-DCM-003`, mTLS emulator | `UC-DCM-006` |
| `REQ-DCM-SEC-004` | Diagnostic attempts, session escalations and negative responses shall be reported as security events to `ECU-SY-SEC`/`ECU-SY-SOC` to cover UN R155 Annex 5 threats 18.3 (OBD dongle) and 20.5 (diagnostic data changes). | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-SEC-004` | SEC · P1 | `ITP-DCM-006`, SIEM emulator | `UC-DCM-003` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-DIAG-001` | `ECU-SY-DCM` shall generate NRC `0x22` conditionsNotCorrect, `0x31` requestOutOfRange, `0x33` securityAccessDenied, `0x34` authenticationRequired, `0x35`..`0x37` key/auth attempt and delay errors, and `0x78` responsePending within P2/P2* budgets. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-DCM-002`, `UC-DCM-003` |
| `REQ-DCM-DIAG-002` | DTC readout shall support `0x19` subfunctions `0x01`, `0x02`, `0x04`, `0x06`, `0x0A` with status mask, snapshot and extended data records sourced from `ECU-SY-DEM`, and `0x14` ClearDiagnosticInformation only in authenticated diagnostic session. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-004` | ASIL-B · P1 | `ATP-SY-007`, Dem integration bench | `UC-DCM-002` |
| `REQ-DCM-DIAG-003` | Programming session `0x10 0x02` shall apply `0x85 02` DTC suspension and `0x28` CommunicationControl on affected ECUs, restore `0x85 01` / `0x28 01` on commit or rollback, and preserve safety-relevant fault reporting. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-003` | ASIL-B · P1 | `ATP-SY-005`, UDS tester | `UC-DCM-004` |
| `REQ-DCM-DIAG-004` | RXSWIN DID readout shall expose the dedicated RXSWIN for every UN Regulation X type approval as required by UN R156 01 series `7.2.1.2` via OBD/DoIP, with manipulation protection status from `ECU-SY-PKI`. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-CFG-002` | SEC · P1 | `ATP-DCM-004`, DoIP tester | `UC-DCM-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-CFG-001` | DCM service table, DID/RID map, session timeout parameters and authentication profile shall be selected per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` and bound to VIN/type-approval identity. | `DOM` / `ECU-SY-DCM` · `REQ-SY-CFG-001` | ASIL-B / SEC · P1 | `ATP-SY-012`, variant matrix | `UC-DCM-001`..`006` |
| `REQ-DCM-CFG-002` | Numeric DTC/DID/RID allocation, freeze-frame content and secured-session readout policy shall be calibrated by the OEM diagnostics authority; symbolic identifiers in this dossier are placeholders *(assumption)*. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-CFG-004` | ASIL-B · P2 | Calibration review | `UC-DCM-002` |
| `REQ-DCM-CFG-003` | Configuration records shall be CRC-protected with last-known-good fallback on corruption; a variant mismatch shall block programming-session entry and report a symbolic DCM configuration DFC. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-CFG-002` | ASIL-B / SEC · P1 | `ITP-SY-006`, NVM corruption test | `UC-DCM-004` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-IF-001` | Diagnostic transport shall support DoIP ISO 13400-2 over Ethernet, UDSonCAN ISO 14229-3 / UDSonLIN ISO 14229-7 via ZCU gateway and ISO-TP segmentation with defined byte order, DID/RID mapping and P2/P2* timeouts per target. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-IF-003` | ASIL-B · P1 | `ITP-SY-005`, gateway bench | `UC-DCM-001` |
| `REQ-DCM-IF-002` | `SWC-DCM-AUTH` shall call `ECU-SY-HSM` handle API for `0x29`/`0x27` proof and session-key derivation without exporting private keys, and `ECU-SY-PKI` for tester certificate revocation status. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-IF-004` | SEC · P1 | `ITP-SY-003`, `ITP-DCM-003` | `UC-DCM-003`, `UC-DCM-006` |
| `REQ-DCM-IF-003` | `SWC-DCM-SVC` shall read DTC/freeze-frame records from `ECU-SY-DEM` over an internal authenticated interface and expose safety-gate requests to `ECU-SY-SAFE` as request-only ports. | `SYS.2` / `ECU-SY-DCM` · `REQ-SY-IF-001` | ASIL-B(D) · P1 | `ITP-DCM-004`, `ITP-DCM-005` | `UC-DCM-002`, `UC-DCM-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-DCM-ENV-001` | DCM hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `ECU-SY-DCM` · `REQ-SY-ENV-001` | ASIL-B(D) · P1 | `ITP-DCM-001`, EMC bench | `UC-DCM-004` |
| `REQ-DCM-ENV-002` | Active and sleep power shall remain within *(illustrative: 0.4-1.2 W active, <= 0.05 W sleep equivalent)*; thermal throttling shall not bypass authentication or session gates. | `HWE` / `ECU-SY-DCM` · `REQ-SY-ENV-003` | SEC · P2 | Thermal bench | `UC-DCM-003` |
| `REQ-DCM-ENV-003` | Session state, variant coding and diagnostic configuration shall survive power-loss during write through CRC-checked atomic updates; on reset the default session with no authentication privilege is mandatory. | `HWE` / `ECU-SY-DCM` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-SY-006`, power-cut rig | `UC-DCM-004` |

---

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-DCM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-DCM-DOM-001"] --> S1["SYS.1 SYS1-DCM-001"]
  S1 --> HAZ["HAZ HAZ-DCM-001"]
  HAZ --> S2["SYS.2 SYS2-DCM-001"]
  S2 --> HWE["HWE ARCH-DCM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-DCM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-DCM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-DCM-001"]
  SW3 --> SW4["SWE.4 MOD-DCM-002"]
  DOM -. "paired" .-> ATP["ATP-DCM-001"]
  S1 -. "paired" .-> STP["STP-DCM-001"]
  HAZ -. "paired" .-> STP2["STP-DCM-002"]
  S2 -. "paired" .-> STP3["STP-DCM-003"]
  HWE -. "paired" .-> ITP["ITP-DCM-001"]
  SW1 -. "paired" .-> ITP2["ITP-DCM-002"]
  SW2 -. "paired" .-> ITP3["ITP-DCM-003"]
  SW3 -. "paired" .-> UTP["UTP-DCM-001"]
  SW4 -. "paired" .-> UTP2["UTP-DCM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-DCM-DOM-001` | `ATP-DCM-001` | Vehicle diagnostic access scope: ISO 14229-1:2026 UDS, ISO 13400-2:2025 DoIP, UN R155 [2025/5] Annex 5 threats 18.3/20.5 and UN R156 01-series RXSWIN readability across variants. | ASIL-B / SEC | `REQ-SY-DOM-001`, `UC-DCM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-DCM-001` | `STP-DCM-001` | Diagnostic security goal: allow authorised workshop/fleet/OTA access with NRC discipline while preventing privilege escalation and safety-plane interference. | ASIL-B / SEC | `SYS-SY-001`, `REQ-SY-DIAG-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: REQ-DCM-DOM-001` |
| `HAZ` | `HAZ-DCM-001` | `STP-DCM-002` | Joint HARA/TARA: spoofed diagnostic session, OBD dongle attack, DoIP flood, unsafe actuator routine, shared-resource dependent failure; ASIL-B(D) decomposition prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-DCM-001` |
| `SYS.2` | `SYS2-DCM-001` | `STP-DCM-003` | Allocation of routing, session, authentication and service dispatch to `ECU-SY-DCM` on `HPC-CENTRAL` and `ZCU-*`, with G3/G4/G5 gates and request-only safety boundary. | ASIL-B / SEC | `SYS-SY-002`, `REQ-SY-IF-003` | **Status**: Approved · `Implements: SYS1-DCM-001`, `HAZ-DCM-001` |
| `HWE` | `ARCH-DCM-HWE-001` | `ITP-DCM-001` | Ethernet MAC and CAN FD/LIN controllers, HSM-backed key storage, independent supply/clock separation from safety island, NVM for session/DID configuration. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-DCM-001` |
| `SWE.1` | `REQ-DCM-SWE-001` | `ITP-DCM-002` | Software requirements and SSR: UDS service table, session timers, `0x29`/`0x27` auth, NRC map, Dem query, DoIP routing allowlist and TX/RX buffer bounds. | ASIL-B / SEC | `REQ-DCM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-DCM-001` |
| `SWE.2` | `ARCH-DCM-SWC-001` | `ITP-DCM-003` | SWC partitioning `SWC-DCM-ROUTER`, `SWC-DCM-SESSION`, `SWC-DCM-AUTH`, `SWC-DCM-SVC` over CP DCM / AP diagnostic service with HSM, Dem and gateway ports. | ASIL-B / SEC | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-DCM-SWE-001` |
| `SWE.3` | `MOD-DCM-001` | `UTP-DCM-001` | Module design: session FSM, token-bucket routing guard, auth state machine, service dispatch table, NRC matrix and freshness of `0x84` session key. | ASIL-B / SEC | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-DCM-SWC-001` |
| `SWE.4` | `MOD-DCM-002` | `UTP-DCM-002` | Code-level design: bounded message parser, static buffers, explicit initialisation, default-deny dispatch, MISRA C:2025 / CERT C guards. | ASIL-B / SEC | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-DCM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-DCM-001` | Acceptance | `REQ-DCM-DOM-001`, `REQ-DCM-FUN-001` | UDS/DoIP conformance | Allowlisted routing, service dispatch and positive/negative responses conform to ISO 14229-1:2026 and ISO 13400-2:2025 | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-DCM-002` | Acceptance | `REQ-DCM-SEC-002`, `REQ-DCM-PERF-002` | Routing activation flood and allowlist | DoIP flood dropped, SEv emitted, P2/P2* preserved for legitimate tester | Traffic generator + firewall bench | **Status**: Approved |
| `ATP-DCM-003` | Acceptance | `REQ-DCM-SEC-003`, `REQ-DCM-FUN-004` | Secured remote diagnostic | `0x29` APCE with DHE + `0x84` required; revoked tester certificate denied | mTLS emulator + PKI test authority | **Status**: Approved |
| `ATP-DCM-004` | Acceptance | `REQ-DCM-DIAG-004` | RXSWIN readout | Dedicated RXSWIN for each approval readable over OBD/DoIP with manipulation status | DoIP tester + RXSWIN register | **Status**: Approved |
| `STP-DCM-001` | System | `SYS1-DCM-001` | Vehicle diagnostic security goal | Every TARA high-risk diagnostic path gated by `0x29` or hardened `0x27`; no safety actuator authority | Traceability + penetration test | **Status**: Approved |
| `STP-DCM-002` | System | `HAZ-DCM-001`, `REQ-DCM-SAFE-003` | FFI and decomposition closure | Safety heartbeat unaffected by UDS flood or session fault; shared power/clock/bus DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `STP-DCM-003` | System | `SYS2-DCM-001` | Cross-host allocation | HPC/DoIP and ZCU/UDSonCAN instances enforce consistent auth and variant policy | Vehicle HIL | **Status**: Approved |
| `ITP-DCM-001` | Integration | `ARCH-DCM-HWE-001`, `REQ-DCM-ENV-001` | Hardware and isolation | EMC/transient survive without safety island reset; debug port closed | Board-level bench | **Status**: Approved |
| `ITP-DCM-002` | Integration | `REQ-DCM-SWE-001`, `REQ-DCM-PERF-001` | Multi-transport timing | P2/P2*/S3 met on DoIP and UDSonCAN gateway path | Gateway integration bench | **Status**: Approved |
| `ITP-DCM-003` | Integration | `ARCH-DCM-SWC-001`, `REQ-DCM-SEC-001` | Auth and HSM integration | `0x29` APCE/ACR and `0x27` HMAC-SHA256 verified via HSM handles; no key export | HSM + UDS tester | **Status**: Approved |
| `ITP-DCM-004` | Integration | `REQ-DCM-DIAG-002`, `REQ-DCM-IF-003` | Dem readout integration | `0x19` status/freeze frame and RXSWIN DID match Dem/PKI data | Dem integration bench | **Status**: Approved |
| `ITP-DCM-005` | Integration | `REQ-DCM-SAFE-002`, `REQ-DCM-FUN-003` | Privileged request-only gate | `0x2F`/`0x31` denied without standstill and safety request approval | Safety gate HIL | **Status**: Approved |
| `ITP-DCM-006` | Integration | `REQ-DCM-SEC-004`, `REQ-DCM-ENV-003` | Security event and NVM fallback | Failed auth emits SEv; corrupted config falls back to default session | SIEM emulator + power-cut rig | **Status**: Approved |
| `UTP-DCM-001` | Unit | `MOD-DCM-001` | FSM and dispatch contracts | Session timers, token bucket, auth state and NRC matrix match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-DCM-002` | Unit | `MOD-DCM-002` | Parser and code guards | Bounded UDS/DoIP parser, static buffers, default-deny dispatch, zero dynamic allocation | Static analysis + unit tests | **Status**: Approved |

---

## 5. SWC Partitioning Overview (SWE.2)

| SWC ID | Name | Primary runnable / trigger | Inputs | Outputs | Scheduling *(illustrative)* | ASIL / SEC |
|---|---|---|---|---|---|---|
| `SWC-DCM-ROUTER` | DoIP / ISO-TP Routing & Rate Limiting | `RouteRx_Run` on Ethernet or CAN FD indication | DoIP payload, logical address, tester socket, gateway table | Routing activation verdict, UDS PDU, SEv on drop | Interrupt/event-driven, WCET <= 200 us p99 | ASIL-B / SEC |
| `SWC-DCM-SESSION` | UDS Session & Timer Control | `SessionTick_Run` on 1 ms timer and `0x10`/`0x3E`/`0x85` | Session request, P2/P2*/S3 timers, programming gate | Active session state, `0x85`/`0x28` restore action, NRC `0x78` pending | 1 ms cyclic, WCET <= 100 us | ASIL-B |
| `SWC-DCM-AUTH` | Authentication & Privilege State | `AuthStep_Run` on `0x29`/`0x27`/`0x84` | Tester certificate/proof, HSM handle, PKI CRL, attempt counters | Authentication level, session-key handle, NRC `0x33`..`0x37`, SEv | Event-driven, WCET <= 50 ms for APCE | SEC |
| `SWC-DCM-SVC` | UDS Service Dispatch & Safety Gate | `ServiceDispatch_Run` on authenticated UDS request | UDS SID/subfunction, Dem/DID data, standstill/voltage state | Positive response / NRC, request-only `0x2F`/`0x31` command, UCM gate | Event-driven, WCET <= 2 ms excluding `0x78` background work | ASIL-B(D) |

```mermaid
flowchart LR
  subgraph PHYS["Transport interfaces"]
    DOIP["DoIP TCP 13400 and TLS 3496"]
    ISOTP["UDSonCAN ISO-TP and UDSonLIN"]
  end
  subgraph BSW["AUTOSAR communication BSW"]
    PDUR["PduR and DoIP / CanTp"]
    SECOC["SecOC and DoIP firewall"]
  end
  subgraph SWCS["ECU-SY-DCM SWCs"]
    ROUTER["SWC-DCM-ROUTER"]
    SESSION["SWC-DCM-SESSION"]
    AUTH["SWC-DCM-AUTH"]
    SVC["SWC-DCM-SVC"]
  end
  subgraph EXT["Partner modules"]
    HSM["ECU-SY-HSM"]
    PKI["ECU-SY-PKI"]
    DEM["ECU-SY-DEM"]
    UCM["ECU-SY-UCM"]
    SAFE["ECU-SY-SAFE request only"]
    SEC["ECU-SY-SEC SEv"]
  end
  DOIP --> PDUR
  ISOTP --> PDUR
  PDUR --> SECOC
  SECOC --> ROUTER
  ROUTER --> SESSION
  SESSION --> AUTH
  AUTH --> HSM
  AUTH --> PKI
  AUTH --> SVC
  SVC --> DEM
  SVC --> UCM
  SVC -. "privileged request only" .-> SAFE
  ROUTER --> SEC
  AUTH --> SEC
```

---

## 6. Per-SWC Design

### 6.1 `SWC-DCM-ROUTER` — DoIP / ISO-TP Routing & Rate Limiting

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Ingress"]
    DOIPRX["DoIP payload 0x0005 0xE0 0x8001"]
    CANRX["ISO-TP segmented UDS PDU"]
  end
  subgraph MOD["SWC-DCM-ROUTER internals"]
    ALLOW["Logical address and tester SA allowlist"]
    BUCKET["Token bucket and socket limit"]
    DECODE["Header and length validation"]
    FWD["Internal UDS PDU forwarder"]
  end
  subgraph OUT["Outputs"]
    PDU["Validated UDS request"]
    SEV["Drop SEv to ECU-SY-SEC"]
  end
  DOIPRX --> ALLOW
  CANRX --> DECODE
  ALLOW --> BUCKET
  BUCKET --> DECODE
  DECODE --> FWD
  FWD --> PDU
  ALLOW --> SEV
  BUCKET --> SEV
  DECODE --> SEV
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Diagnostic frame received"] --> SA["Tester logical address allowlisted"]
  SA -->|"No"| DROP["Silently drop and emit SEv no negative response"]
  SA -->|"Yes"| TLS["TLS required by profile and certificate valid"]
  TLS -->|"No"| DROP
  TLS -->|"Yes"| TOK["Token bucket and socket count within limit"]
  TOK -->|"No"| LIMIT["Drop or rate limit emit SEv preserve allowlisted P2"]
  TOK -->|"Yes"| LEN["Length and payload type valid"]
  LEN -->|"No"| DROP
  LEN -->|"Yes"| FWD["Forward UDS PDU to SWC-DCM-SESSION"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "External DoIP tester"
  participant GW as "ECU-NW-DIAG"
  participant RTR as "SWC-DCM-ROUTER"
  participant SES as "SWC-DCM-SESSION"
  participant SEC as "ECU-SY-SEC"
  TST->>GW: "Routing activation 0x0005 or secured 0xE0"
  GW->>RTR: "Tester SA and certificate status"
  RTR->>RTR: "Allowlist TLS profile and token bucket check"
  RTR-->>GW: "Routing activation response or silent drop"
  RTR->>SEC: "SEv on deny or no-match"
  TST->>GW: "Diagnostic message 0x8001 with UDS payload"
  GW->>RTR: "UDS request PDU"
  RTR->>SES: "Validated UDS indication"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Unregistered" as UNR
  state "Activating" as ACT
  state "Registered" as REG
  state "Rate limited" as LIM
  state "Deactivated" as DEA
  [*] --> UNR
  UNR --> ACT: "Routing activation request within allowlist"
  UNR --> UNR: "Unlisted SA silently dropped"
  ACT --> REG: "Allowlist TLS and 0xE0 checks pass"
  ACT --> UNR: "Check fails or activation timeout"
  REG --> LIM: "Token bucket exhausted"
  LIM --> REG: "Tokens refilled"
  REG --> DEA: "S3 timeout or explicit deactivation"
  DEA --> UNR: "Socket closed"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DoIP_IF`, `CanTp_IF`, `AllowlistTable_IF`, `SecOCVerdict_IF`. Outputs: `UdsIndication_IF`, `RoutingActivationResp_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven on ingress, WCET <= 200 us p99 *(illustrative)*; routing guard executes before any UDS parsing. |
| Calibration | Tester SA allowlist, token-bucket burst/refill, max sockets, TLS profile and `0xE0` Further action policy *(all illustrative; pending TARA)*. |
| Failure modes | DoIP flood, spoofed SA, TLS downgrade, length overflow, fragmented PDU timeout, gateway desync. |
| DTC / UDS | Symbolic `SY_DCM_ROUTE_FLOOD`, `SY_DCM_TLS_DENY` *(illustrative)* via `ECU-SY-DEM`; security SEv to `ECU-SY-SOC`; no UDS response to unallowlisted routing activation. |
| SWE.3 / SWE.4 guards | Default-deny allowlist, static socket slots, bounded header parse, saturating token arithmetic. |

### 6.2 `SWC-DCM-SESSION` — UDS Session & Timer Control

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Session triggers"]
    SID10["0x10 session request"]
    TICK["1 ms timer and 0x3E TesterPresent"]
    PROG["Programming gate from ECU-SY-UCM"]
  end
  subgraph MOD["SWC-DCM-SESSION internals"]
    FSM["Session FSM"]
    P2["P2 and P2* watchdog"]
    S3["S3Server supervision"]
    RESTORE["0x85 and 0x28 restore manager"]
  end
  subgraph OUT["Outputs"]
    STATE["Active session and auth freshness"]
    PEND["NRC 0x78 response pending"]
    REST["Communication and DTC restore commands"]
  end
  SID10 --> FSM
  TICK --> P2
  TICK --> S3
  PROG --> FSM
  FSM --> STATE
  P2 --> PEND
  S3 --> FSM
  FSM --> RESTORE
  RESTORE --> REST
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Session or timer event"] --> AUTH["0x10 0x02 or 0x03 allowed by auth and vehicle state"]
  AUTH -->|"No"| NRC["Return NRC 0x22 or 0x34 and remain in default session"]
  AUTH -->|"Yes"| SWITCH["Switch session and apply 0x85 02 and 0x28"]
  SWITCH --> P2["Response within P2 or send NRC 0x78 before P2"]
  P2 --> ACTIVE["Supervise S3Server and pending operations"]
  ACTIVE --> TIMEOUT["S3 or programming timeout"]
  TIMEOUT -->|"Yes"| FALL["Safe fallback restore 0x85 01 and 0x28 01 and return to default session"]
  TIMEOUT -->|"No"| ACTIVE
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "UDS tester"
  participant SES as "SWC-DCM-SESSION"
  participant AUTH as "SWC-DCM-AUTH"
  participant DEM as "ECU-SY-DEM"
  participant UCM as "ECU-SY-UCM"
  TST->>SES: "0x10 0x02 enterProgrammingSession"
  SES->>AUTH: "Authentication level and vehicle state query"
  AUTH-->>SES: "Authorised or denied"
  SES->>DEM: "0x85 02 ControlDTCSetting off on affected targets"
  SES->>UCM: "Programming session gate open"
  SES-->>TST: "Positive response within P2"
  TST->>SES: "0x3E TesterPresent keep alive"
  SES->>SES: "Refresh S3Server"
  SES->>DEM: "0x85 01 restore on commit or S3 timeout"
  SES->>UCM: "Programming gate closed"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Default session" as DEF
  state "Extended diagnostic" as EXT
  state "Programming pending auth" as PND
  state "Programming active" as PRG
  state "Safe restore" as RST
  [*] --> DEF
  DEF --> EXT: "0x10 0x03 and auth pass"
  DEF --> PND: "0x10 0x02 requested"
  PND --> PRG: "0x29 auth and standstill voltage pass"
  PND --> DEF: "Auth denied or conditions fail"
  PRG --> RST: "Commit rollback S3 timeout or power cycle"
  EXT --> DEF: "S3 timeout"
  RST --> DEF: "0x85 01 and 0x28 01 restored and verified"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `SessionReq_IF`, `TimerTick_IF`, `AuthLevel_IF`, `UcmGate_IF`. Outputs: `SessionState_IF`, `DtcSettingCtrl_IF`, `CommCtrl_IF`, `PendingResp_IF`. |
| Scheduling | 1 ms cyclic timer, WCET <= 100 us *(illustrative)*; P2/P2*/S3 timers sourced from synchronised system time. |
| Calibration | P2 <= 50 ms, P2* <= 5000 ms, S3 5000 ms *(standard defaults)*; programming-session timeout *(illustrative)*. |
| Failure modes | S3 expiry mid-programming, missed `0x78` pending, failed `0x85 01` restore, power loss during session, stale auth level. |
| DTC / UDS | Symbolic `SY_DCM_SESSION_TIMEOUT`, `SY_DCM_RESTORE_FAIL` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`; default session always active after reset. |
| SWE.3 / SWE.4 guards | Monotone session-state enum, explicit restore table with confirmation, timer saturation guard, no implicit privilege retention across sessions. |

**MISRA / CERT-oriented C guard pattern (SWE.4).**

```c
/* SWE.4: session gate with explicit default-deny and fail-safe restore */
#include <stdint.h>
#include <stdbool.h>

#define DCM_SESS_DEFAULT   0U
#define DCM_SESS_EXTENDED  3U
#define DCM_SESS_PROGRAM   2U
#define DCM_AUTH_NONE      0U
#define DCM_AUTH_APCE      2U

typedef struct {
    uint8_t session;
    uint8_t auth_level;
    bool    standstill_ok;
    bool    voltage_ok;
    bool    restore_pending;
} Dcm_SessionStateType;

bool Dcm_AllowPrivilegedSession(const Dcm_SessionStateType *state, uint8_t requested)
{
    if (state == NULL) {
        return false; /* fail closed on invalid state pointer */
    }
    if (state->restore_pending) {
        return false; /* complete 0x85 01 and 0x28 01 restore first */
    }
    if (requested == DCM_SESS_EXTENDED) {
        return (state->auth_level >= DCM_AUTH_APCE);
    }
    if (requested == DCM_SESS_PROGRAM) {
        return ((state->auth_level >= DCM_AUTH_APCE) &&
                state->standstill_ok && state->voltage_ok);
    }
    return (requested == DCM_SESS_DEFAULT); /* default deny for unknown values */
}
```

### 6.3 `SWC-DCM-AUTH` — Authentication & Privilege State

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Auth inputs"]
    AUTH29["0x29 APCE or ACR and optional 0x84 frames"]
    AUTH27["0x27 requestSeed and sendKey fallback"]
    CERT["Tester certificate and CRL"]
  end
  subgraph MOD["SWC-DCM-AUTH internals"]
    CTX["Auth context and nonce"]
    HSMCALL["HSM handle verify and derive"]
    ATT["Attempt and delay counter"]
    SESSKEY["Session key handle store"]
  end
  subgraph OUT["Outputs"]
    LEVEL["Authentication level"]
    KEYH["Session key handle"]
    NRC["NRC 0x33 to 0x37"]
  end
  AUTH29 --> CTX
  AUTH27 --> CTX
  CERT --> CTX
  CTX --> HSMCALL
  HSMCALL --> ATT
  ATT --> LEVEL
  HSMCALL --> SESSKEY
  SESSKEY --> KEYH
  ATT --> NRC
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["0x29 or 0x27 request"] --> MODE["Profile permits 0x29 or requires legacy 0x27"]
  MODE -->|"No supported mode"| NRC["NRC 0x33 securityAccessDenied"]
  MODE -->|"Yes"| TRY["Attempt and delay counters OK"]
  TRY -->|"No"| NRC37["NRC 0x36 exceededNumberOfAttempts or 0x37 requiredTimeDelayNotExpired"]
  TRY -->|"Yes"| VERIFY["HSM verify certificate challenge or HMAC-SHA256 key"]
  VERIFY -->|"Fail"| INC["Increment attempts emit SEv return NRC 0x35 invalidKey"]
  VERIFY -->|"Pass"| DERIVE["Derive 0x84 session key handle if APCE with DHE"]
  DERIVE --> OK["Grant authentication level and session key handle"]
  NRC --> SEV["Report SEv to ECU-SY-SEC"]
  NRC37 --> SEV
  INC --> SEV
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "Authenticated tester"
  participant AUTH as "SWC-DCM-AUTH"
  participant PKI as "ECU-SY-PKI"
  participant HSM as "ECU-SY-HSM"
  participant SVC as "SWC-DCM-SVC"
  TST->>AUTH: "0x29 APCE with tester certificate and DHE public key"
  AUTH->>PKI: "Validate certificate chain and revocation status"
  PKI-->>AUTH: "Trust verdict"
  AUTH->>HSM: "Verify proof and derive session key handle"
  HSM-->>AUTH: "Authentication verdict and non-exportable handle"
  AUTH-->>TST: "Positive response with server challenge or NRC 0x35"
  AUTH->>SVC: "Publish authentication level and key handle"
  TST->>SVC: "0x84 SecuredDataTransmission followed by privileged service"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Locked" as LCK
  state "Challenge issued" as CHG
  state "Authenticated level 1" as L1
  state "Authenticated APCE" as APCE
  state "Auth blocked" as BLK
  [*] --> LCK
  LCK --> CHG: "0x29 or 0x27 request accepted"
  CHG --> APCE: "APCE or ACR proof and DHE pass"
  CHG --> L1: "Legacy 0x27 HMAC-SHA256 key pass"
  CHG --> BLK: "Attempt limit or delay violation"
  CHG --> LCK: "Invalid proof with attempts remaining"
  APCE --> LCK: "Deauthenticate or session change"
  L1 --> LCK: "Deauthenticate or session change"
  BLK --> LCK: "Required time delay expired"
  LCK --> BLK: "Context corruption or HSM fault"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `AuthReq_IF`, `CertStatus_IF`, `HsmHandle_IF`, `AttemptPolicy_IF`. Outputs: `AuthLevel_IF`, `SessionKeyHandle_IF`, `Nrc_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven, WCET <= 50 ms for APCE *(illustrative)*; HSM invocation asynchronous with NRC `0x78` before P2 expiry if needed. |
| Calibration | Max failed attempts, delay curve, session-key lifetime, TLS/`0xE0` mandate per variant *(all illustrative; pending CSMS/TARA)*. |
| Failure modes | Seed prediction, replayed certificate, revoked tester, HSM verification fault, attempt counter overflow, session-key handle reuse. |
| DTC / UDS | Symbolic `SY_DCM_AUTH_FAIL`, `SY_DCM_REPLAY_DETECT` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19` and SEv to `ECU-SY-SOC`; NRC `0x33`..`0x37`. |
| SWE.3 / SWE.4 guards | TRNG-sourced challenge only, constant-time key compare, monotone attempt counter, auth level reset on session change. |

### 6.4 `SWC-DCM-SVC` — UDS Service Dispatch & Safety Gate

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Authenticated service requests"]
    READ["0x19 0x22 0x2E DID and DTC services"]
    CTRL["0x2F 0x31 0x14 control and routine"]
    PROG["0x34 0x36 0x37 data transfer"]
  end
  subgraph MOD["SWC-DCM-SVC internals"]
    TABLE["Service and DID permission table"]
    DEBOUNCE["Vehicle state gate standstill voltage"]
    REQONLY["Request-only safety proxy"]
    RESP["Response and NRC builder"]
  end
  subgraph OUT["Outputs"]
    DEM["ECU-SY-DEM access"]
    UCM["ECU-SY-UCM access"]
    SAFEREQ["Request only to ECU-SY-SAFE"]
    CAN["Positive or negative UDS response"]
  end
  READ --> TABLE
  CTRL --> TABLE
  PROG --> TABLE
  TABLE --> DEBOUNCE
  DEBOUNCE --> REQONLY
  REQONLY --> SAFEREQ
  TABLE --> DEM
  TABLE --> UCM
  REQONLY --> RESP
  DEM --> RESP
  UCM --> RESP
  RESP --> CAN
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["UDS service indication"] --> AUTH["Authentication level covers SID and DID"]
  AUTH -->|"No"| NRC34["NRC 0x34 authenticationRequired or 0x33"]
  AUTH -->|"Yes"| COND["Standstill voltage and variant conditions OK"]
  COND -->|"No"| NRC22["NRC 0x22 conditionsNotCorrect"]
  COND -->|"Yes"| ROUTE{"Service class"}
  ROUTE -->|"0x19 or 0x22"| READ["Query ECU-SY-DEM and RXSWIN DID"]
  ROUTE -->|"0x2F or 0x31"| PROXY["Send request only to safety or application SWC"]
  PROXY --> GATE["Independent gate approves"]
  GATE -->|"No"| NRC22
  GATE -->|"Yes"| POS["Positive response with safe default preserved"]
  ROUTE -->|"0x34 to 0x37"| FLASH["Forward to ECU-SY-UCM programming path"]
  READ --> POS
  FLASH --> POS
  NRC34 --> NEG["Negative response and SEv"]
  NRC22 --> NEG
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "UDS tester"
  participant SVC as "SWC-DCM-SVC"
  participant DEM as "ECU-SY-DEM"
  participant PKI as "ECU-SY-PKI"
  participant SAFE as "ECU-SY-SAFE"
  TST->>SVC: "0x19 0x02 reportDTCByStatusMask"
  SVC->>SVC: "Check auth and DID read permissions"
  SVC->>DEM: "Read DTC status mask and freeze frame"
  DEM-->>SVC: "DTC records and status bytes"
  SVC-->>TST: "Positive response with DTC data"
  TST->>SVC: "0x2F inputOutputControlByIdentifier"
  SVC->>SAFE: "Request only with standstill and voltage evidence"
  SAFE-->>SVC: "Approved or denied by independent gate"
  SVC-->>TST: "Positive response or NRC 0x22 with no direct actuator output"
  TST->>SVC: "0x22 read RXSWIN DID"
  SVC->>PKI: "Read manipulation protected RXSWIN register"
  PKI-->>SVC: "RXSWIN and status"
  SVC-->>TST: "RXSWIN positive response"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDL
  state "Reading" as RD
  state "Gate pending" as GAT
  state "Programming transfer" as PRG
  state "Restoring" as RST
  [*] --> IDL
  IDL --> RD: "Authenticated 0x19 or 0x22"
  RD --> IDL: "Response sent"
  IDL --> GAT: "Authenticated 0x2F or 0x31"
  GAT --> IDL: "Independent gate approved or denied"
  IDL --> PRG: "Authenticated 0x34 to 0x37 in programming session"
  PRG --> RST: "Transfer end timeout or abort"
  RST --> IDL: "0x85 01 and 0x28 01 restored"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `UdsService_IF`, `AuthLevel_IF`, `DemAccess_IF`, `VehicleState_IF`. Outputs: `UdsResponse_IF`, `SafetyRequest_IF`, `UcmTransfer_IF`. |
| Scheduling | Event-driven, WCET <= 2 ms *(illustrative)*; long operations respond NRC `0x78` before P2 expiry. |
| Calibration | Service/DID permission matrix, standstill/voltage thresholds, RXSWIN DID number, freeze-frame selection *(all pending OEM diagnostics authority)*. |
| Failure modes | Unauthorised DID read, actuator routine bypass, stale vehicle-state signal, Dem NVM read fault, oversized response buffer, RXSWIN manipulation. |
| DTC / UDS | Symbolic `SY_DCM_SVC_DENY`, `SY_DCM_CFG_CRC`, `SY_DCM_RESTORE_FAIL` *(illustrative)* via `ECU-SY-DEM`; UDS `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x84`, `0x85`. |
| SWE.3 / SWE.4 guards | Default-deny dispatch table, E2E-checked vehicle state, bounded response assembly, explicit request-only safety port, MISRA/CERT compliance. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| DoIP routing flood or spoofed SA | Allowlist and token bucket | Silent drop, SEv to `ECU-SY-SOC`, allowlisted P2 preserved | SEC · <= 20 ms | `SY_DCM_ROUTE_FLOOD` *(illustrative)*, `0x19` | `REQ-DCM-PERF-002` |
| Invalid `0x29` or `0x27` proof | HSM verdict and attempt counter | NRC `0x33`..`0x37`; no privilege escalation; SEv emitted | SEC · P2 | `SY_DCM_AUTH_FAIL` *(illustrative)*, `0x19` | `REQ-DCM-SEC-001` |
| Unsafe `0x2F` or `0x31` request | Standstill/voltage and independent safety gate | NRC `0x22`; no direct actuator output; safe default retained | ASIL-B(D) · <= 20 ms | `SY_DCM_SVC_DENY` *(illustrative)*, `0x19` | `REQ-DCM-SAFE-002` |
| S3 or programming timeout | Session timers | Restore `0x85 01` and `0x28 01`, close programming gate, default session | ASIL-B · <= 5 s | `SY_DCM_SESSION_TIMEOUT` *(illustrative)*, `0x19` | `REQ-DCM-FUN-003` |
| Corrupted DID/session configuration | CRC check at boot and load | Default-deny table, default session, last-known-good config | ASIL-B / SEC · one power cycle | `SY_DCM_CFG_CRC` *(illustrative)*, `0x19` | `REQ-DCM-CFG-003` |
| RXSWIN mismatch or manipulation | `ECU-SY-PKI` register integrity check | Block programming session and report regulatory evidence gap | SEC · P2 | `SY_DCM_RXSWIN_MISMATCH` *(illustrative)*, `0x19` | `REQ-DCM-DIAG-004` |

**Standards distinction (critical):** ISO 14229-1:2026 retains both `0x27` SecurityAccess (OEM-defined seed/key; hardened implementations bind key to device in HSM with TRNG nonce and HMAC-SHA256) and `0x29` Authentication (introduced in 2020; APCE/ACR, mutual authentication and DHE session-key derivation used by `0x84` SecuredDataTransmission). `0x29` is preferred for OTA and remote diagnostics; `0x27` remains a fielded legacy workshop fallback. DoIP base transport is not authentication: TLS on TCP 3496 and DoIP entity firewall are optional features in ISO 13400-2:2025, and `0xE0` secured routing activation with Further action `0x10` requires OEM/CSMS activation.

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| Authentication profile | `0x29` where supported + hardened `0x27` fallback | `0x29` APCE with DHE + `0x84` preferred | `0x29` APCE + CRL refresh | Pending CSMS freeze |
| DoIP TLS and `0xE0` secured routing | Optional *(assumption)* | Mandatory *(assumption)* | Mandatory for fleet tools | Pending OEM policy |
| P2 / P2* / S3 timers | 50 ms / 5000 ms / 5000 ms defaults | Same | Same | Verify against licensed ISO 14229-2 |
| Token bucket burst and refill | Pending TARA | Pending TARA | Pending TARA | Open |
| DID/RID and DTC numeric map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |
| RXSWIN DID and approval register | Pending UN R156 01-series register | Pending register | Pending register | Open; in force 2026-06-04 |
| Session and configuration NVM layout | CRC-protected | CRC-protected | CRC-protected | Pending power-cut validation |

---

## Reality Cross-Check

- **UDS `0x27` vs `0x29`:** `0x29` Authentication entered ISO 14229-1:2020 (APCE + ACR, mutual authentication, optional DHE session key for `0x84` SecuredDataTransmission) and is retained in **ISO 14229-1:2026 Edition 4**, published 2026-06-05, which cancels and replaces 2020 + Amd 1:2022; `0x27` SecurityAccess remains in the 2026 edition and dominates fielded ECUs, with ISO 15765-4 reported as deprecating `0x27` for new architectures (`https://www.iso.org/standard/87962.html`, `https://simmasoftware.com/uds-security-access-authentication`, accessed 2026-12-26). `0x27` does not produce a standardised session key; hardening uses HMAC-SHA256 bound to an HSM device key with TRNG nonce.
- **DoIP reality:** ISO 13400-2:2025 (Edition 3, 2025-06) defines UDP discovery 13400, TCP 13400 unsecured and TLS 3496; payload `0x0004` vehicle announcement, `0x0005`/`0x0006` routing activation request/response and `0x8001` diagnostic message. TLS and DoIP entity firewall are optional; routed DoIP alone is not authentication (`https://www.iso.org/standard/13400-2`, `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf`, accessed 2026-12-26).
- **AUTOSAR DCM/Dem/FiM:** AUTOSAR CP DCM R25-11 dispatches UDS services and queries Dem; Dem R25-11 provides debounce, event-to-DTC mapping, freeze frame and NvM persistence; FiM inhibits functions on confirmed faults (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf`, accessed 2026-12-26). Native `0x29` support entered AUTOSAR CP 4.4.0 and AP.
- **Regulatory grounding:** UN R155 [2025/5] Annex 5 threats 18.3 (OBD dongle), 20.5 (diagnostic data changes) and 21.1 (log manipulation) drive diagnostic authorisation (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, accessed 2026-12-26). UN R156 01 series (in force 2026-06-04) adds `7.1.1.3` dedicated RXSWIN per UN Regulation X approval and `7.2.1.2` RXSWIN readability via OBD/DoIP (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, referenced from D8 web-evidence, accessed 2026-12-26).
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-DCM` as `DERIVED` with `SHARED` placement; DCM is a distributed AUTOSAR module, not a single physical box. `0x85 02` and `0x28` are UDS session controls, whereas AUTOSAR UCM activation/rollback is driven by State Management `PrepareUpdate`/`VerifyUpdate`/`PrepareRollback`; both coexist but are distinct mechanisms.
- **Unresolved gaps:** numeric DTC/DID/RID allocation, RXSWIN register contents, exact TLS/`0xE0` profile per variant, HARA/DFA evidence for `ASIL-B(D)`, power/current measurements and concurrency limits remain open. All numeric figures not directly attributed above are *(illustrative)* or *(assumption)*.

- **Vehicle-level failure-point handoff (`VLP-019`, `VLP-020` (P0-7 / P1-4)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), `0x29`/`0x27` authorisation gate and timed restoration of suppressed communication must be proven against diagnostic shutdown traps and unauthenticated routing activation *(residual vehicle-level proof item)*.
## References

1. ISO 14229-1:2026 — Road vehicles, unified diagnostic services (UDS), Part 1: Application layer, Edition 4 (published 2026-06-05; `0x10`, `0x19`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x84`, `0x85`, `0x86`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
2. ISO 14229-1:2020 — Edition 3 introducing `0x29` Authentication (APCE/ACR) — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
3. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`), hardened HMAC-SHA256 fallback, APCE/DHE session key for `0x84` — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
4. ISO 14229-1:2026 edition change analysis — <https://diadrom.com/insights/iso-14229-1-2026-what-changed> — accessed 2026-12-26.
5. ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), Part 2: optional TLS on TCP 3496 and DoIP firewall — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
6. DoIP ISO 13400 explained (ports, routing activation, `0xE0` secured routing) — <https://diadrom.com/insights/doip-iso-13400> — accessed 2026-12-26.
7. AUTOSAR CP R25-11 — Specification of Diagnostic Communication Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (`DoIPTesterSA` allowlist, `0xE0` secured routing activation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
9. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
10. AUTOSAR CP R25-11 — Specification of Function Inhibition Manager (FiM) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf> — accessed 2026-12-26.
11. UN Regulation No. 155 [2025/5] — consolidated CSMS and vehicle cybersecurity regulation, Annex 5 threats 18.3 / 20.5 / 21.1 — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
12. UNECE proposal ECE/TRANS/WP.29/2025/142 — 01 series amendments to UN Regulation No. 156 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`) — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
13. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
14. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
15. UDS timing fundamentals (P2, P2*, S3 defaults) — <https://udssimulator.com/docs/learn/fundamentals> — accessed 2026-12-26.

