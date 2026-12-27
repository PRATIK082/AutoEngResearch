# SWC-SOC-QSEV

**Parent ECU:** `ECU-SY-SOC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-soc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md).

### 6.1 `SWC-SOC-QSEV` — IdsR Qualification and Deduplication

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  IDSM["ECU-SY-SEC IdsM QSEv over SOME/IP"] --> E2E["E2E CRC counter DataID and SecOC MAC check"]
  SEV44["SecOC SEV 44 MAC fail and SEV 45 freshness fail"] --> E2E
  E2E --> SYNC["StbM timestamp and sync status attach"]
  SYNC --> DED["Dedup by sensor ID event ID and time window"]
  DED --> PRIO["Assign retention priority tamper over health"]
  PRIO --> OUT["CanonicalQsev with monotonic sequence"]
  E2E -- "Integrity or freshness fail" --> REJ["Reject event and emit local health record"]
```

Diagram 5 cites `REQ-SOC-FUN-001`, `REQ-SOC-SAFE-002`, `REQ-SOC-IF-001` and the AUTOSAR SecOC SEV catalogue.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  Q["QSEv received"] --> CHK{"E2E and authenticator and freshness valid"}
  CHK -- "No" --> SAFE["Discard untrusted QSEv and emit SWC-SOC-HEALTH event"]
  CHK -- "Yes" --> DUP{"Duplicate within dedup window"}
  DUP -- "Yes" --> MERGE["Increment duplicate counter on existing record"]
  DUP -- "No" --> SZ{"Payload within 16 kByte recommended maximum"}
  SZ -- "No" --> TRUNC["Reject oversize QSEv and report formatting fault"]
  SZ -- "Yes" --> SEQ["Assign monotonic sequence and priority"]
  SEQ --> ENQ["Forward CanonicalQsev to SWC-SOC-PRIV"]
```

Diagram 6 realises `UC-SOC-001` with fail-safe rejection instead of enqueuing spoofed or malformed evidence.
