# SWC-AD-LID-PTPSTAMP

**Parent ECU:** `ECU-AD-LID`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

### 6.3 `SWC-AD-LID-PTPSTAMP` — Hardware Timebase and Holdover Supervision

**Responsibility:** latch 802.1AS hardware capture timestamps for scan slices, monitor gPTP holdover and BMCA discontinuities, and publish `SliceTimestamp` plus `TimebaseValid`. Traces `REQ-LID-PRF-002`, `REQ-LID-FUN-003`, `REQ-LID-IF-004`, `UTP-LID-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `gPTP_TimeNs` / PPS | in | `ECU-NW-TSYNC` via `ZCU-FL` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover and discontinuity flags |
| `SlicePulse` | in | Optical head | per scan slice | Hardware capture strobe |
| `SliceTimestamp` | out | `SWC-AD-LID-PACKETISE` | per scan slice | 64-bit domain timestamp, quality |
| `TimebaseValid` | out | `SWC-AD-LID-TDC`, `SWC-AD-LID-PACKETISE` | 10 ms *(illustrative)* | Boolean + last gPTP sync error DID |

Diagram D14 — `PTPSTAMP` block architecture:

```mermaid
flowchart LR
  PTP["802.1AS domain time and PPS"] --> BMCA["BMCA and discontinuity monitor"]
  PULSE["Scan slice hardware strobe"] --> LATCH["Hardware timestamp latch"]
  BMCA --> HOLD["Holdover timer 100 ms assumption"]
  LATCH --> VAL["SliceTimestamp and TimebaseValid"]
  HOLD --> VAL
```

Diagram D15 — `PTPSTAMP` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate 802.1AS state and slice strobe"] --> B{"gPTP locked and no phase discontinuity?"}
  B -->|"no"| C{"Holdover within 100 ms assumption?"}
  C -->|"no"| Z["Fail-safe TimebaseValid false and U1A80"]
  C -->|"yes"| D["Latch hardware strobe with holdover flag"]
  B -->|"yes"| D
  D --> E{"Timestamp delta within 1 ms assumption?"}
  E -->|"no"| Z
  E -->|"yes"| F["Publish SliceTimestamp and TimebaseValid"]
```

Diagram D16 — `PTPSTAMP` sequence:

```mermaid
sequenceDiagram
  participant TSYNC as "ECU-NW-TSYNC"
  participant HEAD as "Optical head"
  participant ST as "PTPSTAMP"
  participant PK as "PACKETISE"
  TSYNC->>ST: "802.1AS domain time and PPS"
  HEAD->>ST: "Slice hardware strobe"
  ST->>PK: "SliceTimestamp and TimebaseValid"
  Note over TSYNC,PK: "Fault injection: grandmaster switch and timestamp jump"
  TSYNC-->>ST: "Phase discontinuity and 100 ms holdover expiry"
  ST->>PK: "TimebaseValid false and U1A80"
```

**Calibration / failure modes:** per-modality capture latency and scan-start offset calibrated via `0x31` signed DID; `U1A80` timestamp discontinuity/holdover expiry. Scheduling: `LID_TimeGuard()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*.
