# SWC-AD-LKA-TORQUELIMIT

**Parent ECU:** `ECU-AD-LKA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

### 6.2 `SWC-AD-LKA-TORQUELIMIT` — Steering Request Computation and Envelope Clamp

**Responsibility:** convert `LanePath` and `VehicleDynamics` into a feed-forward + feedback steering torque/angle request clamped to speed-dependent torque, lateral-acceleration and curvature limits. Traces `REQ-LKA-FUN-002`, `REQ-LKA-PRF-004`, `REQ-LKA-SAF-002`, `UTP-LKA-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LanePath` | in | `SWC-AD-LKA-LANEPATH` | 20 ms *(illustrative)* | Coefficients, confidence, capture time |
| `VehicleDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` via `SAFETY-ISLAND` | 10 ms *(illustrative)* | m/s, yaw rate, steering angle; E2E Profile 5 |
| `EnvelopeCal` | in | `SWC-AD-LKA-REQTX` | boot + on calibration | Signed torque/accel table, CRC and version |
| `BoundedSteerReq` | out | `SWC-AD-LKA-OVERRIDEGATE` | 10 ms *(illustrative)* | Nm or rad, request digest, envelope status |

Diagram D11 — `TORQUELIMIT` block architecture:

```mermaid
flowchart LR
  LP["LanePath and VehicleDynamics"] --> FF["Feed-forward curvature term"]
  LP --> FB["Lateral error and heading feedback"]
  FF --> SUM["Bounded request summation"]
  FB --> SUM
  ENV["Speed-dependent envelope lookup table"] --> CLAMP["Torque and lateral-accel clamp"]
  SUM --> CLAMP
  CLAMP --> DIG["Request digest and envelope status"]
  DIG --> OUT["BoundedSteerReq publisher"]
```

Diagram D12 — `TORQUELIMIT` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["LanePath and VehicleDynamics valid"] --> B{"Vehicle dynamics E2E and plausibility OK?"}
  B -->|"no"| Z["Suppress request and report U1A53"]
  B -->|"yes"| C["Feed-forward plus feedback with bounded gains"]
  C --> D{"Requested torque within speed-dependent envelope?"}
  D -->|"no"| E["Clamp to envelope and set CLIPPED flag"]
  D -->|"yes"| F["Compute request digest"]
  E --> G{"Clipped deviation within hysteresis limit?"}
  G -->|"no"| Z
  G -->|"yes"| F
  F --> H["Publish BoundedSteerReq"]
```

Diagram D13 — `TORQUELIMIT` sequence:

```mermaid
sequenceDiagram
  participant LP as "LANEPATH"
  participant VD as "VehicleDynamics"
  participant FF as "Feed-forward and feedback"
  participant CL as "Envelope clamp"
  participant OG as "OVERRIDEGATE"
  LP->>FF: "LanePath coefficients and confidence"
  VD->>CL: "Ego speed and yaw rate with E2E"
  FF->>CL: "Raw steering request"
  CL->>OG: "BoundedSteerReq and digest"
  Note over VD,OG: "Fault injection: implausible ego speed"
  VD-->>CL: "E2E counter jump and speed spike"
  CL->>OG: "Suppress request and report U1A53"
```

**SWE.3 / SWE.4 design rules:** fixed-point arithmetic with documented scaling *(assumption)*, compile-time gain tables, bounded loops, dual-inverted `enable` / `enable_inv` words, explicit initialisation and MISRA C:2025 / CERT C compliance. Illustrative defensive guard pattern (batch-level C snippet):

```c
/* SWE4-LKA-001: illustrative defensive guard for ASIL-D LKA request */
typedef struct {
    uint16_t enable;
    uint16_t enable_inv;   /* dual-inverted safety storage */
    uint16_t e2e_counter;
} LkaSafetyState;

static LkaSafetyState lka_state = {0U, 0xFFFFU, 0U};

static bool Lka_RequestValid(const LkaBoundedReq *req,
                             const LkaOverrideState *ovr,
                             const LkaSupervisorVerdict *sup)
{
    bool ok = false;
    if ((req == NULL) || (ovr == NULL) || (sup == NULL)) {
        return false;
    }
    if ((lka_state.enable ^ lka_state.enable_inv) != 0xFFFFU) {
        return false; /* dual-inverted storage corrupted */
    }
    if (E2E_CheckProfile5(req->payload, req->crc, req->counter) != E_OK) {
        return false; /* CRC or counter failure */
    }
    if (ovr->driver_override || (ovr->status_valid == false)) {
        return false; /* driver always wins; stale override fails safe */
    }
    if (sup->agreement != AD_AGREE_OK) {
        return false; /* independent evaluator mismatch */
    }
    ok = (req->torque <= LKA_ENVELOPE_TORQUE_MAX) &&
         (req->lat_accel <= LKA_ENVELOPE_LAT_ACCEL_MAX);
    return ok;
}
```

Every rejection path reports a Dem event, sets `U1A11` and suppresses the request; no rejection path may fall through to CAN FD transmission. Scheduling: `LKA_Envelope()` 10 ms *(illustrative)*, WCET 1–2 ms *(assumption)*.
