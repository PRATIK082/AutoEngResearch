# SWC-DIAG-DOIP-GW

**Parent ECU:** `ECU-NW-DIAG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

### 4.1 `SWC-DIAG-DOIP-GW` — DoIP Gateway, Discovery, Activation & Connection Manager

**Role:** Implements ISO 13400-2:2025 mandatory vehicle-gateway functions on the CP real-time partition with AUTOSAR `DiagnosticOverIP` BSW. Manages UDP discovery on 13400, TCP 13400 unsecured data and TCP 3496 TLS-secured data *(optional feature)*, header version `0x04`, activation `0x0005`, alive check `0x0007`/`0x0008`, diagnostic message `0x8001`..`0x8003` and negative ACK handling. **Safety/security:** ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | UDP 13400 discovery, OBD activation line, TCP 13400 or TLS 3496 `0x0005` (7 or 11 bytes) | Vehicle announcement with VIN/EID/GID/logical address; routing activation response `0x10`, `0x00`, `0x02`, `0x06`, `0x07`, `0x08`; `0x8008` alive check | ISO 13400-2:2025; configured `DoIPTesterSA` and activation-type policy |
| Internal | DoIP diagnostic message `0x8001`, AliveCheck `0x0007` | UDS A_Data to `SWC-DIAG-AUTH-GATE` / `SWC-DIAG-UDS-ROUTER`; `0x8002`/`0x8003` response | AUTOSAR DoIP/PduR; socket inactivity 2 s / 300 s *(standard)* |
| Boundary | Flood, malformed header, unsupported payload type | Negative ACK (`0x02` incorrect pattern, `0x03` unsupported type, `0x09` target busy) + socket close + IDS event | Token bucket 5 activations/10 s *(illustrative)* |

**Scheduling:** `Runnable_DoIP_Rx` and `Runnable_DoIP_Tx` event-driven on socket; `Runnable_DoIP_ConnectionMgmt` 10 ms *(illustrative)* managing initial/general inactivity timers and alive check; runs on M7 real-time partition, WCET <= 0.4 ms per DoIP packet *(illustrative)*, CPU <= 8 % *(illustrative)*. **Calibration:** TLS 3496 enable, `DoIPTesterSA` allowlist, accepted activation types (`0x00`, `0x01`, `0xE0`), max concurrent sockets *(illustrative: 2)*, token-bucket rate/burst.

```mermaid
flowchart TD
  subgraph EXT["External diagnostic boundary"]
    LINE["OBD activation line"]
    TST["DoIP tester UDP and TCP"]
  end
  subgraph CORE["SWC-DIAG-DOIP-GW"]
    ANN["Vehicle announcement and discovery"]
    ACT["Routing activation 0x0005 SA and type check"]
    TLSG["Secured socket required 0x07 gate"]
    SOCK["Connection table and inactivity timers"]
    MSG["Diagnostic message 0x8001 to 0x8003 and NACK"]
    TB["Activation token bucket"]
    EV["Security-event emitter"]
  end
  subgraph INNER["CP diagnostic stack"]
    DCM["Dcm and PduR"]
  end
  LINE --> ANN
  TST --> ACT
  ANN --> ACT
  ACT --> TLSG
  TLSG --> SOCK
  TB --> ACT
  SOCK --> MSG
  MSG --> DCM
  ACT -->|"Unknown SA or wrong socket"| EV
  TB -->|"Flood detected"| EV
```

```mermaid
flowchart TD
  START["Incoming DoIP frame"]
  LINE{"Activation line asserted"}
  HDR{"Header version 0x04 and length valid"}
  ACT{"Payload 0x0005 with configured SA and allowed type"}
  SEC{"TLS 3496 required for requested activation"}
  TOK{"Token bucket permits activation"}
  VCRIT{"Vehicle state allows diagnostics"}
  OK["Response 0x10 register socket and arm timers"]
  DENY["Negative response 0x00 0x02 0x06 0x07 or 0x08 and close socket"]
  EV["Log StbM-stamped security event to IDS"]
  START --> LINE
  LINE -->|"No"| DENY
  LINE -->|"Yes"| HDR
  HDR -->|"No"| DENY
  HDR -->|"Yes"| ACT
  ACT -->|"No"| DENY
  ACT -->|"Yes"| SEC
  SEC -->|"No on unsecured socket"| DENY
  SEC -->|"Yes"| TOK
  TOK -->|"No"| EV
  TOK -->|"Yes"| VCRIT
  VCRIT -->|"No"| DENY
  VCRIT -->|"Yes"| OK
  DENY --> EV
```

```mermaid
sequenceDiagram
  participant T as "Workshop DoIP tester"
  participant GW as "SWC-DIAG-DOIP-GW"
  participant FW as "ECU-NW-FW"
  participant IDS as "ECU-SY-SEC"
  T->>GW: "UDP 13400 vehicle discovery request"
  GW->>T: "Vehicle announcement VIN EID GID logical address"
  T->>GW: "TCP 13400 or TLS 3496 connect"
  T->>GW: "Routing activation 0x0005 with activation type 0xE0"
  GW->>FW: "Policy check SA and activation type"
  FW-->>GW: "Allow"
  GW->>T: "Routing activation response 0x10"
  Note over T,IDS: "Failure injection: unsecured socket when TLS required"
  T->>GW: "Routing activation 0x0005 on TCP 13400"
  GW->>T: "Routing activation response 0x07 secure socket required"
  GW->>IDS: "StbM-stamped security event and socket close"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Unknown tester SA or wrong socket | `SWS_DoIP_00101`/`00104`/`00106`/`00160` | Response `0x00`/`0x02`/`0x06`, socket close | Security-event log; no target DTC |
| TLS required on unsecured socket | `DoIPRoutingActivationSecurityRequired` *(AUTOSAR CP)* | Response `0x07`, socket close | `DIAG_DOIP_TLS_REQUIRED` |
| Vehicle critical during activation | OTA/MRM state flag | Response `0x08`, no routing | `DIAG_DOIP_BUSY_STATE` |
| Activation flood | Token bucket 5 attempts/10 s *(illustrative)* | Reject activation, rate-limit, IDS event | `DIAG_DOIP_FLOOD` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-FR-001`, `REQ-DIAG-SEC-002`, `REQ-DIAG-SEC-003`. **Status**: Approved.
