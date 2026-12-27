# SWC-SOVD-GW-DISCOVERY

**Parent ECU:** `ECU-D8-SOVD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

### 4.1 `SWC-SOVD-GW-DISCOVERY` — SOVD Gateway, URI Entity Reverse Proxy & DNS-SD/mDNS Discovery

**Role:** Implements the AUTOSAR SOVD reference-architecture edge node (`EXP SOVD` §2.1) configured by `SovdGatewayInstantiation` in `TPS_Manifest`. Extracts the entity segment of the SOVD request URI and forwards on the application layer as an HTTP reverse proxy to statically configured or dynamically mDNS-discovered internal SOVD endpoints; advertises the SOVD service on trusted diagnostic VLANs using DNS-SD/mDNS per `SWS_DM_01370`. **Partitioning / safety:** AP R25-11 `SovdGatewayInstantiation`, QM / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | mDNS/DNS-SD query on UDP 5353; HTTPS request with URI entity segment | DNS-SD answer with local hostname (`SovdServerInstantiation` / `nodeIdentifier`), HTTP reverse-proxy forward | RFC 6762/6763; VLAN allowlist; mDNS answer rate-limit <= 4 replies/s *(illustrative)* |
| Internal | Static internal target table + mDNS-discovered endpoints | Forwarded HTTP request to DM SOVD Server or OTA client; backend connectivity forwarding | `SovdGatewayInstantiation` manifest; TLS to internal endpoint *(assumption)* |
| Boundary | Discovery storm, unknown entity, non-diagnostic VLAN | Drop or HTTP 404, mDNS suppression, timestamped IDS event | `SOVD_DISCOVERY_FLOOD`; no secret in event |

**Scheduling / calibration:** Event-driven proxy handler with bounded worker pool *(illustrative: 4 workers)*; mDNS responder event-driven with <= 4 replies/s *(illustrative)*; HTTP connect timeout <= 2 s *(assumption)*. Calibration: `_sovd._tcp` service instance naming *(assumption)*, trusted VLAN IDs, static vs dynamic endpoint table, answer rate cap, maximum URI entity length *(illustrative: 128 chars)*.

```mermaid
flowchart TD
  subgraph EXT["External and backend boundary"]
    CLI["Proximity client or backend connectivity"]
    VLAN["Trusted diagnostic VLAN and ECU-NW-FW"]
  end
  subgraph CORE["SWC-SOVD-GW-DISCOVERY"]
    MDNS["DNS-SD mDNS announcer and responder"]
    URI["Entity URI extractor and allowlist"]
    PROXY["HTTP reverse proxy forwarder"]
    RATE["mDNS and request rate limiter"]
    EV["Security-event emitter"]
  end
  subgraph INT["Internal SOVD endpoints"]
    DM["DM SOVD Server"]
    OTA["OTA client for vehicle update"]
  end
  CLI --> VLAN
  VLAN --> MDNS
  VLAN --> URI
  MDNS --> RATE
  URI --> RATE
  RATE --> PROXY
  PROXY -->|"Software Cluster entity"| DM
  PROXY -->|"Vehicle update entity"| OTA
  MDNS -->|"Discovered endpoint"| PROXY
  RATE -->|"Flood detected"| EV
  URI -->|"Unknown entity"| EV
```

```mermaid
flowchart TD
  START["Incoming mDNS or HTTPS request"]
  VLAN{"Source on trusted diagnostic VLAN"}
  RATE{"Rate limiter permits request"}
  ENT{"URI entity in signed endpoint catalogue"}
  RES{"Target endpoint reachable"}
  TLS{"Upstream HTTPS TLS valid"}
  FWD["Forward on application layer and log correlation id"]
  FAIL["Drop or HTTP 404 and emit SOVD_DISCOVERY_FLOOD or SOVD_ROUTE_FAIL"]
  START --> VLAN
  VLAN -->|"No"| FAIL
  VLAN -->|"Yes"| RATE
  RATE -->|"No"| FAIL
  RATE -->|"Yes"| ENT
  ENT -->|"No"| FAIL
  ENT -->|"Yes"| RES
  RES -->|"No"| FAIL
  RES -->|"Yes"| TLS
  TLS -->|"No"| FAIL
  TLS -->|"Yes"| FWD
```

```mermaid
sequenceDiagram
  participant C as "Proximity SOVD client"
  participant G as "SWC-SOVD-GW-DISCOVERY"
  participant F as "ECU-NW-FW"
  participant D as "DM SOVD Server"
  C->>G: "mDNS DNS-SD query on trusted VLAN"
  G->>F: "VLAN and rate policy check"
  F-->>G: "Allow"
  G-->>C: "SOVD service instance and hostname"
  C->>G: "GET /components with OAuth bearer token"
  G->>G: "Extract entity and match signed catalogue"
  G->>D: "Forward HTTPS request to internal endpoint"
  D-->>G: "JSON component tree"
  G-->>C: "HTTP 200 JSON response"
  Note over C,D: "Fault injection: mDNS storm from non-diagnostic VLAN"
  G->>F: "Suppress answers and report flood"
  G->>C: "No mDNS answer and IDS event SOVD_DISCOVERY_FLOOD"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| mDNS/DNS-SD flood | Rate limiter > 4 replies/s *(illustrative)* | Suppress answers on affected VLAN, IDS event | `SOVD_DISCOVERY_FLOOD` |
| Unknown URI entity or backend route | Signed endpoint catalogue | HTTP 404, no internal socket opened | `SOVD_ROUTE_FAIL` |
| Internal endpoint mDNS spoof | `SovdGatewayInstantiation` allowlist + TLS chain | Reject discovered endpoint, keep static table | `SOVD_ENDPOINT_UNTRUSTED` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-FR-001`, `REQ-SOVD-SEC-004`, `REQ-SOVD-IF-002`. **Status**: Approved.
