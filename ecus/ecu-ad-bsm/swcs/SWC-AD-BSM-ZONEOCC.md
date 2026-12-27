# SWC-AD-BSM-ZONEOCC

**Parent ECU:** `ECU-AD-BSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

### 6.1 `SWC-AD-BSM-ZONEOCC` — Corridor Geometry and Zone Occupancy Mapping

**Responsibility:** transform ISO 23150 object coordinates into the vehicle frame, apply the UN R151 Amd.1 BSIS bicycle corridor and near-front-wheel zone geometry, and emit zone candidates with relative velocity. Traces `REQ-BSM-FUN-001`, `REQ-BSM-FUN-002`, `REQ-BSM-PRF-001`, `REQ-BSM-IF-001`, `UTP-BSM-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `WorldModel` | in | `ECU-AD-SF` | 20 ms *(illustrative)* | m, m/s, s; DDS QoS deadline/liveliness, E2E Profile 5, MACsec |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `ZoneCalibration` | in | `SWC-AD-BSM-HEALTH` | boot + on calibration | Signed corridor geometry, radar/camera extrinsics, CRC and version |
| `ZoneCandidate` | out | `SWC-AD-BSM-DEBOUNCE` | 20 ms *(illustrative)* | Side, range, lateral separation, relative velocity, class, confidence |

Diagram D8 — `ZONEOCC` block architecture:

```mermaid
flowchart LR
  IN["E2E check and capture-timestamp latch"] --> XFORM["Vehicle-coordinate transform"]
  XFORM --> COR["UN R151 Amd.1 corridor gate"]
  CAL["Signed zone geometry and extrinsics"] --> COR
  COR --> REL["Relative velocity and lateral separation"]
  REL --> OUT["ZoneCandidate publisher"]
  REL --> DEG["Coverage and blind-zone flags"]
```

Diagram D9 — `ZONEOCC` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive WorldModel surround objects"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report U1A61"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Transform to vehicle coordinates with bounded loops"]
  D --> G{"Within lateral 0.9 to 4.25 m and longitudinal envelope?"}
  G -->|"no"| H["Discard out-of-zone object"]
  G -->|"yes"| I["Compute relative velocity and impact position"]
  I --> J["Publish ZoneCandidate with confidence"]
  E --> K["3-cycle debounce assumption then U1A13 suppression"]
  F --> K
```

Diagram D10 — `ZONEOCC` normal and fault sequence:

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant E2E as "E2E supervision"
  participant ZO as "Zone transform and corridor gate"
  participant DB as "DEBOUNCE"
  SF->>E2E: "WorldModel with counter CRC DataID"
  E2E->>ZO: "Verified surround objects and capture time"
  ZO->>DB: "ZoneCandidate right side with relative velocity"
  Note over SF,DB: "Fault injection: corner radar timeout and raw CRC"
  SF-->>E2E: "60 ms timeout and CRC error"
  E2E->>ZO: "Quarantine corner radar after 3-cycle debounce assumption"
  ZO->>DB: "Coverage degradation flag and no candidate"
```

**Scheduling / calibration / failure modes:** `BSM_ZoneMap()` 20 ms periodic *(illustrative)*, WCET 2–4 ms *(assumption)*; static object cap *(assumption: <=128 objects)*; signed corridor/extrinsics via `0x31` with monotonic version. Faults: `U1A13` BSM unavailable, `U1A60` timestamp discontinuity (1-cycle), `U1A61` E2E CRC/counter (3-cycle), `U1A62` calibration/extrinsics mismatch (immediate). `Dem_ReportErrorStatus()` on debounced faults; no heap or recursion; MISRA C:2025 / CERT C compliant.
