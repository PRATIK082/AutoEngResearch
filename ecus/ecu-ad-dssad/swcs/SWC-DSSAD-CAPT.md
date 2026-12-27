# SWC-DSSAD-CAPT

**Parent ECU:** `ECU-AD-DSSAD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

### 6.1 SWC `SWC-DSSAD-CAPT` — Occurrence Capture and Timebase Alignment

**Role:** subscribe to ADS occurrence notifications, validate E2E/SecOC and domain timestamps, assemble the signed data-element snapshot and hand it to `SWC-DSSAD-SEAL` with a strictly monotonic sequence number. Traces `REQ-DSSAD-FUN-001`, `REQ-DSSAD-FUN-002`, `REQ-DSSAD-PRF-001`, `REQ-DSSAD-IF-001..003`, `UTP-DSSAD-001`.

**AUTOSAR partitioning:** AP `ara::com` DDS/SOME/IP occurrence subscription on `HPC-ADAS` (`ECU-AD-ADS`, `ECU-AD-DC`), secured gateway/E2EXf translation, CP RTE runnables on `SAFETY-ISLAND` receiving `StbM` time and feeding `SWC-DSSAD-SEAL` via a queued sender-receiver port.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ADS_OccurrenceEvent` | in | `ECU-AD-ADS` via `HPC-ADAS` AP `ara::com` | event *(illustrative)* | Occurrence code, mode, ODD state, E2E Profile 5, MACsec |
| `TdAndMrmEvent` | in | `ECU-AD-DC`, `ECU-AD-CTRL` | event *(illustrative)* | Transition demand, MRM phase, driver availability, SecOC MAC |
| `TimeStamp_StbM` | in | `ECU-NW-TSYNC` / `StbM` | 10 ms + event *(illustrative)* | 802.1AS domain time, sync status, discontinuity flag |
| `VariantSchema` | in | `SWC-DSSAD-RETR` | boot + on signed update | Signed data-element dictionary and checksum |
| `OccurrenceSnapshot` | out | `SWC-DSSAD-SEAL` | event *(illustrative)* | SI units, monotonic sequence, CRC, capture health |
| `CaptureHealth` | out | `SWC-DSSAD-SEAL`, `ECU-SY-DEM` | 10 ms *(illustrative)* | E2E status, timebase status, dropped-event count |

Diagram D8 — `SWC-DSSAD-CAPT` block architecture:

```mermaid
flowchart LR
  SUB["AP ara::com occurrence subscriptions"] --> E2E["E2E Profile 5 and SecOC verify"]
  STB["StbM and 802.1AS time latch"] --> ALIGN["Time validity and sequence gate"]
  E2E --> ALIGN
  SCH["Signed data-element dictionary"] --> ASM["Bounded snapshot assembly"]
  ALIGN --> ASM
  ASM --> SEQ["Monotonic sequence assign and CRC"]
  SEQ --> OUT["OccurrenceSnapshot to SWC-DSSAD-SEAL"]
  ALIGN --> HLTH["CaptureHealth dropped events and sync status"]
  HLTH --> DEM["ECU-SY-DEM"]
```

Diagram D9 — `SWC-DSSAD-CAPT` decision flowchart:

```mermaid
flowchart TD
  A["Receive ADS occurrence event"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report"]
  B -->|"yes"| C{"StbM sync or valid holdover?"}
  C -->|"no"| F["Queue in bounded volatile buffer and set DEGRADED_RECORDING"]
  C -->|"yes"| D{"Timestamp delta and schema version valid?"}
  D -->|"no"| F
  D -->|"yes"| G{"Occurrence sequence strictly monotonic?"}
  G -->|"no"| Z["Reject duplicate or rollback and set U1D12"]
  G -->|"yes"| H["Assemble snapshot within static size cap"]
  H --> I{"Capture within 10 ms assumption?"}
  I -->|"no"| Y["Flag deadline miss and U1D13"]
  I -->|"yes"| J["Publish OccurrenceSnapshot to SWC-DSSAD-SEAL"]
  E --> M["3-cycle debounce assumption then capture quarantine"]
```

Diagram D10 — `SWC-DSSAD-CAPT` sequence (normal + fault):

```mermaid
sequenceDiagram
  participant ADS as "ECU-AD-ADS"
  participant TSYNC as "ECU-NW-TSYNC"
  participant E2E as "E2EXf and SecOC"
  participant CPT as "SWC-DSSAD-CAPT"
  participant SEAL as "SWC-DSSAD-SEAL"
  ADS->>E2E: "Transition demand occurrence with Counter CRC MAC"
  TSYNC->>CPT: "StbM domain time and sync status"
  E2E->>CPT: "Verified occurrence payload"
  CPT->>CPT: "Assign monotonic sequence and assemble snapshot"
  CPT->>SEAL: "OccurrenceSnapshot and capture health"
  Note over ADS,SEAL: "Fault injection: E2E counter jump and StbM discontinuity"
  E2E-->>CPT: "WRONGSEQUENCE frame"
  CPT->>SEAL: "Quarantine event and increment dropped counter"
```

Diagram D11 — `SWC-DSSAD-CAPT` state view:

```mermaid
stateDiagram-v2
  state "INIT load signed schema and sequence" as INIT
  state "ACQUIRE E2E and timebase check" as ACQ
  state "ASSEMBLE bounded snapshot" as ASM
  state "PUBLISH snapshot to sealer" as PUB
  state "BUFFER volatile holdover" as BUF
  state "QUARANTINE capture degraded" as QUAR
  [*] --> INIT
  INIT --> QUAR : "schema checksum failed"
  INIT --> ACQ : "schema valid and timebase locked"
  ACQ --> BUF : "StbM sync lost"
  BUF --> ACQ : "timebase restored within 500 ms assumption"
  BUF --> QUAR : "holdover expired or buffer full"
  ACQ --> QUAR : "E2E error debounce tripped"
  ACQ --> ASM : "valid occurrence and timestamp"
  ASM --> PUB : "size cap and WCET within budget"
  PUB --> ACQ : "next occurrence"
  QUAR --> INIT : "diagnostic reset and signed re-init"
```

**Scheduling:** `DSSAD_CaptureMain()` event-driven on occurrence arrival *(illustrative)*, WCET 2–4 ms *(assumption)*; `DSSAD_TimebaseMonitor()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*; static occurrence queue *(assumption: <= 16 pending snapshots)*, no heap, bounded loop caps.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| E2E CRC / counter jump | AUTOSAR E2E Profile 5 `E2E_P05Check` | 3 cycles *(illustrative)* | `U1D11` | `0x19` read, quarantine source, `DEGRADED_RECORDING` |
| Duplicate or regressed sequence | Monotonic sequence comparator | immediate | `U1D12` | `0x19`, `0x22` head/tail sequence DID, reject record |
| StbM / gPTP sync loss | 802.1AS state and 500 ms holdover timer *(assumption)* | immediate on expiry | `U1D13` | `0x19`, bounded volatile queue then fail-closed sealing |
| Signed schema checksum mismatch | HSM hash compare at boot | immediate | `U1D14` | Retain golden manifest, fail-closed sealing |
| Capture queue overflow | Bounded-index guard | immediate | `U1D15` | `0x19`, drop newest non-MRM occurrence, flag partial evidence |

**SWE.3 / SWE.4 design rules:** static snapshot array, compile-time loop bounds, explicit zero-initialisation, E2E status consumed before assembly, dual-inverted `recording_enable` / `recording_enable_inv` words checked by the safety monitor, MISRA C:2025 / CERT C compliant static helpers with no recursion.

---
