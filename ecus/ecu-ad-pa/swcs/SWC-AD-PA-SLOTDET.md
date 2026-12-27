# SWC-AD-PA-SLOTDET

**Parent ECU:** `ECU-AD-PA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

### 6.1 `SWC-AD-PA-SLOTDET` — USS/Camera Slot Detection

**Responsibility:** time-align USS obstacle maps and surround-view objects, filter crosstalk/false echoes and publish parking slot geometry with validity and confidence. Traces `REQ-PA-FUN-001`, `REQ-PA-PRF-001`, `REQ-PA-IF-001`, `REQ-PA-SAF-004`, `UTP-PA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `UssObstacleMap` | in | `ECU-AD-USS` via `ZCU-*` | 20–50 ms *(illustrative)* | m, s; LIN checksum / E2E Profile 1, ISO 23150-14:2026 |
| `SurroundObjects` | in | `ECU-AD-SVC` / `ECU-AD-CAM-R` | 20 ms *(illustrative)* | m, rad; DDS QoS deadline/liveliness, E2E Profile 5 |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `ParkingSlot` | out | `SWC-AD-PA-TRAJPLAN` | 20 ms *(illustrative)* | Slot corners, width/length, confidence, validity |

Diagram D8 — `SLOTDET` block architecture:

```mermaid
flowchart LR
  IN["LIN and E2E check plus timestamp latch"] --> ECHO["USS crosstalk and false-echo filter"]
  ECHO --> FUSE["USS and surround-view slot fusion"]
  CAL["Signed extrinsics and slot calibration"] --> FUSE
  FUSE --> CONF["Slot geometry and confidence gate"]
  CONF --> OUT["ParkingSlot publisher"]
```

Diagram D9 — `SLOTDET` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive UssObstacleMap and SurroundObjects"] --> B{"LIN checksum and E2E Profile 5 OK?"}
  B -->|"no"| E["Increment fault counter and report U1A71"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Filter USS echoes with bounded loops"]
  D --> G{"Slot boundaries agree across USS and camera?"}
  G -->|"no"| H["Mark slot unconfirmed and degrade source"]
  G -->|"yes"| I["Publish ParkingSlot with confidence"]
  E --> K["2-cycle USS or 3-cycle camera debounce then U1A14 stop"]
  F --> K
```

Diagram D10 — `SLOTDET` normal and fault sequence:

```mermaid
sequenceDiagram
  participant USS as "ECU-AD-USS"
  participant SVC as "ECU-AD-SVC"
  participant E2E as "Integrity supervision"
  participant SD as "SLOTDET"
  participant TP as "TRAJPLAN"
  USS->>E2E: "UssObstacleMap and LIN checksum"
  SVC->>E2E: "SurroundObjects with E2E Profile 5"
  E2E->>SD: "Verified obstacle map and capture time"
  SD->>TP: "ParkingSlot geometry and confidence"
  Note over USS,TP: "Fault injection: USS crosstalk and 150 ms timeout"
  USS-->>E2E: "Implausible echo then timeout"
  E2E->>SD: "Quarantine USS after 2-cycle debounce assumption"
  SD->>TP: "Unconfirmed slot and stop recommendation"
```

**Scheduling / calibration / failure modes:** `PA_SlotDetect()` 20 ms periodic *(illustrative)*, WCET 2–4 ms *(assumption)*; static transducer cap *(assumption: <=16 channels, <=64 echoes)*; signed USS/camera extrinsics via `0x31`. Faults: `U1A14` PA emergency stop, `U1A70` timestamp discontinuity, `U1A71` LIN/E2E CRC/counter, `U1A72` USS echo anomaly/crosstalk. MISRA C:2025 / CERT C compliant; no heap or recursion.
