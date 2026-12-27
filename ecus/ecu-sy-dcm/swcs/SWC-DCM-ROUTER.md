# SWC-DCM-ROUTER

**Parent ECU:** `ECU-SY-DCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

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
