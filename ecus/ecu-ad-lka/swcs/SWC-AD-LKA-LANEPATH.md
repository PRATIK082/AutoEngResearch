# SWC-AD-LKA-LANEPATH

**Parent ECU:** `ECU-AD-LKA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

### 6.1 `SWC-AD-LKA-LANEPATH` — Lane-Boundary Association and Centre-Path Fit

**Responsibility:** time-align ISO 23150 lane features and `WorldModel` ego pose, associate left/right boundaries, fit a bounded cubic polynomial centre path and emit lane confidence with SOTIF degradation flags. Traces `REQ-LKA-FUN-001`, `REQ-LKA-PRF-001`, `REQ-LKA-IF-001`, `REQ-LKA-SAF-004`, `UTP-LKA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `WorldModel` | in | `ECU-AD-SF` | 20 ms *(illustrative)* | m, s, rad; DDS QoS deadline/liveliness, E2E Profile 5, MACsec |
| `MapAttributes` | in | `ECU-AD-MAP` | 20 ms *(illustrative)* | Lane width and curvature attributes, signed map tile version |
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `HPC-ADAS` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `LanePath` | out | `SWC-AD-LKA-TORQUELIMIT` | 20 ms *(illustrative)* | c0..c3 coefficients, confidence, boundary type, capture time |

Diagram D8 — `LANEPATH` block architecture:

```mermaid
flowchart LR
  IN["E2E check and capture-timestamp latch"] --> ASSOC["Left and right boundary association"]
  ASSOC --> FIT["Bounded cubic polynomial fit"]
  CAL["Signed lane extrinsics and map tile version"] --> FIT
  FIT --> CONF["Confidence and SOTIF plausibility gate"]
  CONF --> OUT["LanePath publisher"]
  CONF --> DEG["Lane degradation flags"]
```

Diagram D9 — `LANEPATH` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive WorldModel lane features"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report U1A51"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["Associate boundaries with bounded index loops"]
  D --> G{"Left and right boundary confidence valid?"}
  G -->|"no"| H["Map-supported boundary hold or confidence collapse"]
  G -->|"yes"| I["Fit polynomial with curvature bound"]
  H --> J["Publish LanePath with DEGRADED flag"]
  I --> J
  E --> K["3-cycle debounce assumption then fail-silent U1A11"]
  F --> K
```

Diagram D10 — `LANEPATH` normal and fault sequence:

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant E2E as "E2E supervision"
  participant FIT as "Boundary fit"
  participant TL as "TORQUELIMIT"
  SF->>E2E: "WorldModel with counter CRC DataID"
  E2E->>FIT: "Verified lane features and capture time"
  FIT->>TL: "LanePath coefficients and confidence"
  Note over SF,TL: "Fault injection: glare-induced lane dropout"
  SF-->>E2E: "Low-confidence boundary and timestamp jump"
  E2E->>FIT: "Quarantine lane source after 3-cycle debounce assumption"
  FIT->>TL: "Confidence collapse and suppression request"
```

**Scheduling / calibration / failure modes:** `LKA_LaneFit()` 20 ms periodic *(illustrative)*, WCET 3–5 ms *(assumption)*; static boundary buffer *(assumption: <=16 boundaries)*; signed lane extrinsics via `0x31` with monotonic version. Faults: `U1A11` lane confidence collapse (immediate suppression), `U1A50` timestamp discontinuity (1-cycle), `U1A51` E2E CRC/counter (3-cycle debounce), `U1A52` map/lane disagreement (3-cycle). `Dem_ReportErrorStatus()` on debounced faults; no heap or recursion; MISRA C:2025 / CERT C compliant.
