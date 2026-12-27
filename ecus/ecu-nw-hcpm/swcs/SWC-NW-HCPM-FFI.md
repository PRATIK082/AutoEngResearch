# SWC-NW-HCPM-FFI

**Parent ECU:** `ECU-NW-HCPM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

### 6.4 `SWC-NW-HCPM-FFI` — Interference and DFA Evidence Ledger

**Responsibility:** collect StbM-timestamped CPU, GPU, DMA, cache-miss, memory-bandwidth and WCET interference counters plus dependent-failure candidate events into a signed append-only journal for ISO 26262-9:2018 Clause 6 DFA and Clause 5.4.9 / Table 1 independence arguments. **Partitioning:** AP `ara::log` and evidence service on the supervisor partition with HSM signing; read-only diagnostic export via `SWC-NW-HCPM-DIA`. **Contract:** consumes `InterferenceCounters`, `SyncStatus`, `DfaCandidate`; produces `FfiEvidenceReady`, `SignedJournalRecord`, `FfiEvidenceIntegrity` Dem event.

#### Block architecture

```mermaid
flowchart LR
    BUD["BUDG interference counters"]
    PART["PART launch and partition digests"]
    ISL["ISL alarms and mode digests"]
    TS["ECU-NW-TSYNC StbM time"]
    AGG["Correlation and window validator"]
    SEQ["Monotonic sequence and CRC"]
    HSM["HSM signing service"]
    JRN["Append only signed journal"]
    DIA["SWC-NW-HCPM-DIA export"]
    BUD --> AGG
    PART --> AGG
    ISL --> AGG
    TS -->|"Sync status and timestamp"| AGG
    AGG -->|"Valid window"| SEQ
    AGG -->|"Skewed or corrupt"| DIA
    SEQ --> HSM
    HSM --> JRN
    JRN --> DIA
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    IN["Receive interference record 100 ms cage illustrative"] --> SYNC["Validate StbM sync and sequence continuity"]
    SYNC -->|"Skew or gap"| SAFE["Withhold record and log FfiEvidenceIntegrity Dem event"]
    SYNC -->|"Valid"| CRC["Compute CRC and HSM signature"]
    CRC -->|"Signing failure"| SAFE
    CRC -->|"Success"| APP["Append to monotonic journal and set FfiEvidenceReady"]
    APP --> EXP["Read only export for DFA authority on authenticated request"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BUD as "Budget Governor BUDG"
    participant TS as "Time Sync TSYNC"
    participant FFI as "FFI Ledger Service"
    participant HSM as "HSM Signing Service"
    participant DIA as "Diagnostic Supervisor DIA"
    BUD->>FFI: "Interference counters and budget breach flag"
    TS->>FFI: "StbM timestamp and sync status"
    FFI->>FFI: "Validate window and monotonic sequence"
    alt Window valid
        FFI->>HSM: "Sign CRC protected journal record"
        HSM-->>FFI: "Signature and sequence number"
        FFI->>DIA: "FfiEvidenceReady for read only export"
    else Skew or signing failure
        FFI->>DIA: "FfiEvidenceIntegrity Dem event"
        FFI->>FFI: "Withhold untrustworthy evidence window"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "COLLECTING" as COLLECT
    state "CORRELATING" as CORRELATE
    state "SIGNING" as SIGN
    state "JOURNAL HEALTHY" as HEALTHY
    state "EVIDENCE WITHHELD" as WITHHELD
    COLLECT --> CORRELATE : 100 ms cage tick illustrative
    CORRELATE --> SIGN : StbM sync valid and sequence contiguous
    CORRELATE --> WITHHELD : Skew or sequence gap
    SIGN --> HEALTHY : HSM signature verified
    SIGN --> WITHHELD : Signing failure
    WITHHELD --> COLLECT : Next valid cage after recovery
    HEALTHY --> COLLECT : Next cage tick
```
