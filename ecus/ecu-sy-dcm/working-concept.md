# ECU-SY-DCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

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
