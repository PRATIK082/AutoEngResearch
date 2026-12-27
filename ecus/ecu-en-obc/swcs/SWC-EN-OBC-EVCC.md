# SWC-EN-OBC-EVCC

**Parent ECU:** `ECU-EN-OBC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

### 5.2 SWC-1: `SWC-EN-OBC-EVCC` — ISO 15118-20 EVCC / Plug & Charge Communication

**Responsibility:** Terminal of the ISO 15118-20 EVCC-side application contract received from `ECU-EN-ISO15118` (G3), including `supportedAppProtocol` selection, ServiceID negotiation (`1` = `AC`, `5` = `AC_BPT`), PnC contract-certificate authorisation status, EXI decoder error supervision and mapping of signed energy limits into bounded local numeric ceilings for `SWC-EN-OBC-PFC`. Implements `REQ-OBC-FUN-002`, `REQ-OBC-SEC-001..002`, `REQ-OBC-DIA-003`, `REQ-OBC-IF-003`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph G3["G3 HPC Boundary"]
        ISO["ECU-EN-ISO15118 TLS 1.3 And V2GTP"]
        HSM["ECU-SY-HSM Certificate Store"]
    end
    subgraph SWC["SWC-EN-OBC-EVCC"]
        SAP["AppProtocol Negotiator"]
        SVC["ServiceID Mapper AC And AC_BPT"]
        EXI["EXI Schema Validator"]
        PNC["PnC Authorisation State"]
        LIM["Signed Limit Sanitizer"]
        LOG["Session Event Logger"]
    end
    ISO -->|"EXI stream and TLS status"| EXI
    EXI --> SAP
    SAP --> SVC
    SVC --> PNC
    HSM -.->|"key handles only no private keys"| PNC
    PNC --> LIM
    LIM -->|"evse_current_limit session_id"| OUT["RTE Port To SWC-EN-OBC-PFC"]
    EXI --> LOG
    LOG --> DEM["Dem Event Port"]
```

**Diagram 8 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["Receive EXI session message from ECU-EN-ISO15118"] --> B{"TLS 1.3 mutual auth complete?"}
    B -->|"no"| C["Reject application data and log V2G security event"]
    B -->|"yes"| D{"supportedAppProtocol matches ISO 15118-20?"}
    D -->|"no"| E["Hold legacy path at G3 and inhibit session gate"]
    D -->|"yes"| F{"Requested ServiceID in AC 1 or AC_BPT 5?"}
    F -->|"no"| G["Send unsupported service and keep current limit zero"]
    F -->|"yes"| H{"PnC contract certificate and revocation valid?"}
    H -->|"no"| I["Fall back to EIM at G3 and inhibit local authorisation"]
    H -->|"yes"| J{"Signed energy limit within CP and BMS envelopes?"}
    J -->|"no"| K["Clamp to minimum envelope and flag mismatch"]
    J -->|"yes"| L["Publish bounded current limit and session gate"]
    C --> DEM["Dem event and freeze frame"]
    E --> DEM
    G --> DEM
    I --> DEM
    K --> DEM
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SECC as "SECC Via ECU-EN-ISO15118"
    participant EXI as "EXI Schema Validator"
    participant PNC as "PnC Authorisation State"
    participant LIM as "Signed Limit Sanitizer"
    participant PFC as "SWC-EN-OBC-PFC"
    participant DEM as "Dem"
    SECC->>EXI: "SupportedAppProtocolReq with ISO 15118-20"
    EXI->>EXI: "Decode W3C EXI 1.0 schema check"
    EXI->>PNC: "ServiceDiscoveryRes ServiceID 5 AC_BPT"
    PNC->>PNC: "Verify TLS 1.3 mutual auth and contract status"
    PNC->>LIM: "Authorised schedule and signed limits"
    LIM->>LIM: "Clamp against CP duty and BMS envelope"
    LIM->>PFC: "session_authorisation and evse_current_limit"
    alt "EXI decode error or TLS alert"
        EXI->>DEM: "Log session diagnostic event without secrets"
        LIM->>PFC: "session_authorisation false"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Session" as IDLE
    state "NEGOTIATING AppProtocol" as NEG
    state "AUTHENTICATING PnC" as AUTH
    state "ACTIVE Signed Limits" as ACT
    state "LIMIT_CLAMPED Envelope Conflict" as CLM
    state "SESSION_ERROR" as ERR
    [*] --> IDLE
    IDLE --> NEG : "CP 5 percent duty and TLS 1.3 up"
    NEG --> AUTH : "ISO 15118-20 selected and ServiceID valid"
    AUTH --> ACT : "Contract certificate and revocation OK"
    ACT --> CLM : "Signed limit exceeds CP or BMS envelope"
    CLM --> ACT : "Resynchronised within envelope"
    ACT --> IDLE : "SessionStop and current zero"
    NEG --> ERR : "EXI decode error or TLS 1.2 downgrade attempt"
    AUTH --> ERR : "Revocation failure or auth timeout"
    ACT --> ERR : "Session timeout or TLS alert"
    ERR --> IDLE : "Session closed and diagnostic event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `exi_payload`, `tls_state`, `service_id`, `pnc_status` | EXI schema / enum | TLS 1.3 channel integrity; no private keys | `ECU-EN-ISO15118` via RTE/VFB signal-to-service boundary |
| Input | `cp_limit_a`, `bms_charge_limit_a`, `config_variant` | A / enum | E2E CRC + counter (`REQ-OBC-SAF-002`) | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-DIA` |
| Output | `session_authorisation`, `evse_current_limit_a`, `service_active` | bool / A / enum | Local RTE + range/plausibility guard | `SWC-EN-OBC-PFC` |
| Output | `evcc_session_event`, `exi_error_code`, `tls_alert_code` | uint16 / enum | Dem event, no secret payload | `SWC-EN-OBC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `ExiDecodeRunnable` | Event-driven on V2GTP frame, priority P2 | <= 2 ms *(illustrative)* | G3 interface task on safety MCU, bounded EXI buffer *(assumption)* |
| `SessionStateRunnable` | 20 ms *(illustrative)*, priority P2 | <= 300 us *(illustrative)* | No blocking HSM calls; HSM responses asynchronous |
| `LimitPublishRunnable` | 10 ms *(illustrative)*, priority P1 | <= 200 us *(illustrative)* | Writes double-buffered limits to `PFC` |

| Calibration item | Value | Status |
|---|---|---|
| `C_EVCC_SESSION_TIMEOUT_MS` | 5000 *(illustrative)* | Align with `REQ-OBC-PER-003` |
| `C_EVCC_RENEG_TIMEOUT_MS` | 2000 *(illustrative)* | Align with `REQ-OBC-PER-003` |
| `C_EVCC_SERVICE_MASK` | `AC=1`, `AC_BPT=5` ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26) | Variant-gated by `REQ-OBC-CFG-001..002` |
| `C_EVCC_TLS_MIN_VERSION` | TLS 1.3 ([V2G20-1264](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26) | Sourced; no ISO 15118-20 over TLS 1.2 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| EXI decode error / malformed schema | Schema validator return code | Inhibit authorisation, terminate session | `U1011` EXI decode error *(illustrative)*; `0x19`, `0x22` DID `0xF1A1` session state *(illustrative)* |
| TLS 1.2 downgrade attempt on ISO 15118-20 | TLS version check `[V2G20-1264]` | Reject session, log security event | `U1012` TLS downgrade blocked *(illustrative)*; `0x19` security event |
| Signed limit exceeds CP/BMS envelope | Sanitizer min-envelope check | Clamp limit to minimum, flag mismatch | `U1013` Energy limit conflict *(illustrative)*; `0x31` routine self-test *(illustrative)* |
| Session timeout / SECC silent | watchdog on `SessionStateRunnable` | `session_authorisation = false` | `U1014` EVCC session timeout *(illustrative)* |
