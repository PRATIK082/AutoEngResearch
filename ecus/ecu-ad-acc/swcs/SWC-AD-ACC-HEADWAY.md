# SWC-AD-ACC-HEADWAY

**Parent ECU:** `ECU-AD-ACC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

### 6.1 `SWC-AD-ACC-HEADWAY` — Lead-Object Selection and Time-Gap Target

**Responsibility:** time-align `WorldModel` lead-object tracks, select the in-path lead by lane corridor and TTC gating, and compute the target time gap with cut-in/cut-out hysteresis. Traces `REQ-ACC-FUN-001`, `REQ-ACC-PRF-001`, `REQ-ACC-IF-001`, `REQ-ACC-SAF-004`, `UTP-ACC-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `WorldModel` | in | `ECU-AD-SF` | 20 ms *(illustrative)* | m, m/s, s; DDS QoS deadline/liveliness, E2E Profile 5, MACsec |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `HeadwayCal` | in | `SWC-AD-ACC-REQTX` | boot + on calibration | Signed time-gap and corridor table, CRC and version |
| `LeadTarget` | out | `SWC-AD-ACC-SPEEDPROFILE` | 20 ms *(illustrative)* | Lead ID, range, range-rate, TTC, time-gap target, degradation |

Diagram D8 — `HEADWAY` block architecture:

```mermaid
flowchart LR
  IN["E2E check and capture-timestamp latch"] --> COR["Ego-lane corridor filter"]
  COR --> TTC["Range-rate and TTC gate"]
  TTC --> HYST["Lead selection with cut-in hysteresis"]
  CAL["Signed headway calibration"] --> HYST
  HYST --> OUT["LeadTarget publisher"]
  HYST --> DEG["Source degradation flags"]
```

Diagram D9 — `HEADWAY` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive WorldModel lead tracks"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report U1A57"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Filter by lane corridor with bounded loops"]
  D --> G{"Plausible lead or free-road condition?"}
  G -->|"no"| H["Hold last lead for 500 ms assumption then request cancel"]
  G -->|"yes"| I["Compute time gap and TTC with hysteresis"]
  I --> J["Publish LeadTarget"]
  E --> K["3-cycle debounce assumption then U1A12 cancellation"]
  F --> K
```

Diagram D10 — `HEADWAY` normal and fault sequence:

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant E2E as "E2E supervision"
  participant SEL as "Lead corridor and TTC"
  participant SP as "SPEEDPROFILE"
  SF->>E2E: "WorldModel with counter CRC DataID"
  E2E->>SEL: "Verified lead tracks and capture time"
  SEL->>SP: "LeadTarget with time-gap target"
  Note over SF,SP: "Fault injection: stationary cut-in and radar dropout"
  SF-->>E2E: "Close-range stationary target then E2E counter jump"
  E2E->>SEL: "Quarantine radar track after 3-cycle debounce assumption"
  SEL->>SP: "TTC collapse then cancellation request"
```

**Scheduling / calibration / failure modes:** `ACC_LeadSelect()` 20 ms periodic *(illustrative)*, WCET 2–4 ms *(assumption)*; static candidate cap *(assumption: <=32 tracks)*; signed headway calibration via `0x31` with monotonic version. Faults: `U1A12` ACC cancelled, `U1A56` timestamp discontinuity (1-cycle), `U1A57` E2E CRC/counter (3-cycle), `U1A58` lead-target drop/implausible TTC (500 ms hold). `Dem_ReportErrorStatus()` on debounced faults; no heap or recursion; MISRA C:2025 / CERT C compliant.
