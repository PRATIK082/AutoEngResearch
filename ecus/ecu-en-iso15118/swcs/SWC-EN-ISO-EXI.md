# SWC-EN-ISO-EXI

**Parent ECU:** `ECU-EN-ISO15118`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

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
