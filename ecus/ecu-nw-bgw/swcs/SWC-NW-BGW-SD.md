# SWC-NW-BGW-SD

**Parent ECU:** `ECU-NW-BGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

### 4.1 `SWC-NW-BGW-SD` — SOME/IP-SD Arbitration & Offer Allowlist

**Role:** Validates SOME/IP-SD `OfferService`, `SubscribeEvent`, `SubscribeEventgroup` and TTL entries against a signed service allowlist with service-ID/instance and major/minor version matching. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-BGW-FR-001, REQ-BGW-SF-002, REQ-BGW-IF-001, REQ-BGW-SEC-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Discovery | UDP SOME/IP-SD OfferService / SubscribeEvent / eventgroup entries | Authorised SD entries, TTL tracking table | Big-endian per AUTOSAR FO R24-11 SOME/IP-SD |
| Config | Signed service allowlist, variant service catalogue | Service-instance / version decision | HSM CRC + signature; dual-inverted cache |
| Status | TTL expiry, duplicate-instance conflict, offer flood | Validated offer set, SEv, `Dem` DFC | Bounded cache <= 1024 entries *(illustrative)* |

**Scheduling:** `Runnable_SdRx` event-driven on SD datagram; `Runnable_SdTtlSweep` 100 ms *(illustrative)*; WCET <= 0.5 ms per burst *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Discovery inputs"]
    SD["SOME-IP-SD OfferService and SubscribeEvent"]
    ALLOW["Signed service allowlist and version map"]
    TTL["SD TTL and cache state"]
  end
  subgraph CORE["SWC-NW-BGW-SD"]
    CRC["Allowlist CRC and signature check"]
    MATCH["Service ID instance major minor match"]
    DUP["Duplicate instance and TTL check"]
    RATE["Offer rate limiter"]
    DECAdmit["Admit or reject decision"]
    SEV["SEv and Dem report"]
  end
  subgraph OUT["Outputs"]
    FWD["Forward authorised SD entry"]
    DROP["Drop unlisted stale or duplicate offer"]
  end
  SD --> CRC
  ALLOW --> CRC
  CRC --> MATCH
  TTL --> DUP
  MATCH --> DUP
  DUP --> RATE
  RATE --> DECAdmit
  DECAdmit -->|"Admit"| FWD
  DECAdmit -->|"Reject"| DROP
  DECAdmit --> SEV
  CRC -->|"CRC invalid"| DROP
```

```mermaid
flowchart TD
  START["SOME-IP-SD entry received"]
  CRC{"Signed allowlist CRC valid"}
  ID{"Service ID instance and version allowed"}
  TTL{"TTL valid and no conflicting instance"}
  RATE{"Offer burst within token budget"}
  ADMIT["Cache and forward authorised entry"]
  LKG["Load last-known-good allowlist"]
  REJECT["Drop entry emit SEv BGW_UNLISTED_OFFER"]
  START --> CRC
  CRC -->|"No"| LKG
  LKG -->|"Valid"| ID
  LKG -->|"Invalid"| REJECT
  CRC -->|"Yes"| ID
  ID -->|"No"| REJECT
  ID -->|"Yes"| TTL
  TTL -->|"No"| REJECT
  TTL -->|"Yes"| RATE
  RATE -->|"No"| REJECT
  RATE -->|"Yes"| ADMIT
```

```mermaid
sequenceDiagram
  participant SRV as "Authorised SOME-IP service server"
  participant SD as "SWC-NW-BGW-SD"
  participant ALL as "HSM signed allowlist"
  participant CLT as "Service client HPC-COCKPIT"
  participant IDSM as "ECU-NW-FW IdsM"
  ALL->>SD: "Verified service allowlist with TTL policy"
  SRV->>SD: "OfferService service ID instance version"
  SD->>SD: "Allowlist instance and version match"
  SD->>CLT: "Forward authorised OfferService"
  CLT->>SD: "SubscribeEventgroup"
  SD->>SRV: "Forward authorised SubscribeEventgroup"
  Note over SD,IDSM: "Fault injection: unlisted service ID offer"
  SRV->>SD: "OfferService unlisted ID"
  SD--xCLT: "Drop offer"
  SD->>IDSM: "SEv BGW_UNLISTED_OFFER with service ID context"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARBITRATING: "Signed allowlist verified"
  INIT --> LKG_ACTIVE: "Allowlist CRC mismatch"
  LKG_ACTIVE --> ARBITRATING: "LKG verified and loaded"
  LKG_ACTIVE --> INHIBITED: "No valid allowlist"
  ARBITRATING --> SUBSCRIBED: "Authorised offer and subscribe active"
  SUBSCRIBED --> ARBITRATING: "TTL renewed"
  ARBITRATING --> QUARANTINED: "Unlisted offer or rate violation"
  QUARANTINED --> ARBITRATING: "Endpoint requalified"
  INHIBITED --> INIT: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Allowlist CRC / signature mismatch | Boot + 100 ms CRC *(illustrative)* | Load LKG; else inhibit discovery | `BGW_SD_ALLOWLIST_CRC`, `BGW_LKG_ALLOWLIST_ACTIVE` |
| Unlisted service ID or version conflict | Allowlist + version match | Drop offer, SEv/QSEv | `BGW_UNLISTED_OFFER` SEv |
| SD offer flood | Token bucket *(illustrative: 100 offers/s, burst 20)* | Rate-limit source, emit QSEv | `BGW_SD_FLOOD` |
| TTL expiry without refresh | 100 ms TTL sweep | Withdraw offer, publish service absence | `BGW_ENDPOINT_TIMEOUT` |

---
