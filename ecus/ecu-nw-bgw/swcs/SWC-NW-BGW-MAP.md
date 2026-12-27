# SWC-NW-BGW-MAP

**Parent ECU:** `ECU-NW-BGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

### 4.3 `SWC-NW-BGW-MAP` — OEM SOME/IP ↔ DDS Service Mapping Bridge

**Role:** Explicitly allowlisted, typed payload mapping between SOME/IP service-events (big-endian serialized) and DDS topics (CDR/XTypes) for variants that require cross-middleware interoperability. **Standard caveat:** no AUTOSAR R24-11 standard cross-protocol bridge service exists; this SWC is an OEM/Tier-1 integration *(assumption)* with full conformance, latency, QoS-mapping and security verification. **Safety/security:** ASIL-B *(assumption)* / TLS + E2E. **Status**: Approved · `**Implements**: REQ-BGW-FR-003, REQ-BGW-PERF-002, REQ-BGW-IF-003, REQ-BGW-SEC-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| SOME/IP → DDS | SOME/IP serialized event, paired Topic/QoS profile | DDS CDR/XTypes sample | Big-endian → CDR; E2E CRC/DataID terminated and recomputed |
| DDS → SOME/IP | DDS sample, paired service-ID/eventgroup | SOME/IP serialized event | CDR → big-endian; E2E recomputed, SecOC boundary where classified |
| Transport | TLS 1.3 *(assumption)* / DDS Security session | Authenticated publish | HSM-backed key material |
| Fault | Conversion bounds failure, E2E mismatch, latency overrun | Drop sample, publish service absence | `Dem` DFC + QSEv |

**Scheduling:** `Runnable_MapEvent` event-driven, WCET <= 0.5 ms per mapped sample *(illustrative)*, one-way latency <= 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Paired endpoints"]
    SI["SOME-IP serialized event"]
    DD["DDS CDR sample"]
    TBL["Signed topic pair and QoS map"]
  end
  subgraph CORE["SWC-NW-BGW-MAP"]
    AUTH["TLS and DDS Security session check"]
    PAIR["Explicit service-to-topic pair lookup"]
    XLAT["Big-endian and CDR payload transform"]
    E2E["E2E CRC DataID termination and recompute"]
    LAT["Bounds and latency budget guard"]
    SEV["Drop and Dem QSEv"]
  end
  subgraph OUT["Outputs"]
    DDOUT["DDS sample publish"]
    SIOUT["SOME-IP event publish"]
  end
  SI --> AUTH
  DD --> AUTH
  TBL --> PAIR
  AUTH --> PAIR
  PAIR --> XLAT
  XLAT --> E2E
  E2E --> LAT
  LAT -->|"Valid"| DDOUT
  LAT -->|"Valid"| SIOUT
  LAT -->|"Bounds or E2E or latency fault"| SEV
  PAIR -->|"No signed pair"| SEV
```

```mermaid
flowchart TD
  START["Bridged sample received"]
  SEC{"TLS or DDS Security authenticated"}
  PAIR{"Explicit signed service topic pair exists"}
  QOS{"Target QoS profile compatible"}
  BOUND{"Payload length and schema within bounds"}
  E2E{"Source E2E CRC DataID valid"}
  XMIT["Transform byte order recompute E2E and publish"]
  DROP["Drop sample publish service absence emit QSEv"]
  START --> SEC
  SEC -->|"No"| DROP
  SEC -->|"Yes"| PAIR
  PAIR -->|"No"| DROP
  PAIR -->|"Yes"| QOS
  QOS -->|"No"| DROP
  QOS -->|"Yes"| BOUND
  BOUND -->|"No"| DROP
  BOUND -->|"Yes"| E2E
  E2E -->|"No"| DROP
  E2E -->|"Yes"| XMIT
```

```mermaid
sequenceDiagram
  participant CP as "ECU-NW-CGW SOME-IP publisher"
  participant MAP as "SWC-NW-BGW-MAP"
  participant TBL as "Signed topic pair table"
  participant DDS as "HPC-ADAS DDS subscriber"
  participant DEM as "Dem and IdsM"
  TBL->>MAP: "Authorised SOME-IP event to DDS Topic pair"
  CP->>MAP: "SOME-IP big-endian event with E2E"
  MAP->>MAP: "Verify TLS E2E schema and bounds"
  MAP->>MAP: "Transform to CDR and recompute E2E CRC"
  MAP->>DDS: "Publish DDS sample within latency budget"
  Note over MAP,DEM: "Fault injection: payload length exceeds schema bound"
  CP->>MAP: "Malformed oversized event"
  MAP--xDDS: "Drop sample"
  MAP->>DEM: "Report BGW_BRIDGE_LATENCY or schema QSEv"
```

```mermaid
stateDiagram-v2
  [*] --> BRIDGE_DISABLED
  BRIDGE_DISABLED --> ACTIVE: "Variant enables bridge and signed pairs verified"
  ACTIVE --> MAPPING: "Authorised sample in flight"
  MAPPING --> ACTIVE: "Transform and E2E recompute complete"
  ACTIVE --> QUARANTINED: "Auth schema bounds or E2E failure"
  QUARANTINED --> ACTIVE: "Endpoint requalified and counters cleared"
  ACTIVE --> BRIDGE_DISABLED: "0x28 CommunicationControl or OTA staging"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| No signed service/topic pair | Pair-table lookup | Drop sample; publish service absence | `BGW_UNMAPPED_SAMPLE` QSEv |
| Schema bounds / byte-order mismatch | Bounds check + conformance test | Drop sample; do not forward corrupt payload | `BGW_BRIDGE_SCHEMA` |
| Source E2E CRC/DataID failure | E2E Transformer | Drop sample; recompute only after valid transform | `BGW_BRIDGE_E2E` |
| Bridge latency overrun | One-way timestamp budget <= 10 ms *(illustrative)* | Shed QM bridge samples; never block class-A | `BGW_BRIDGE_LATENCY` |

---
