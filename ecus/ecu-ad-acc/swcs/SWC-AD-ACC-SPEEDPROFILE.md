# SWC-AD-ACC-SPEEDPROFILE

**Parent ECU:** `ECU-AD-ACC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

### 6.2 `SWC-AD-ACC-SPEEDPROFILE` — Target Speed, Acceleration and Jerk Limiting

**Responsibility:** transform `LeadTarget`, driver setpoint and `SpeedLimit` into a smooth, jerk-limited longitudinal acceleration/speed profile bounded by vehicle and actuator capability. Traces `REQ-ACC-FUN-002`, `REQ-ACC-PRF-004`, `REQ-ACC-SAF-002`, `UTP-ACC-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LeadTarget` | in | `SWC-AD-ACC-HEADWAY` | 20 ms *(illustrative)* | Range, range-rate, time gap, TTC |
| `SpeedLimit` | in | `ECU-AD-TSR` / `ECU-AD-MAP` | 20–100 ms *(illustrative)* | m/s, confidence, source; SOME/IP + DDS QoS deadline |
| `VehicleDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` | 10 ms *(illustrative)* | m/s, a_actual, grade; E2E Profile 5 |
| `LongitudinalProfile` | out | `SWC-AD-ACC-ARBITER` | 10 ms *(illustrative)* | a_target in m/s^2, v_target in m/s, limit source, digest |

Diagram D11 — `SPEEDPROFILE` block architecture:

```mermaid
flowchart LR
  LT["LeadTarget and driver setpoint"] --> GAP["Time-gap error to desired acceleration"]
  SL["SpeedLimit and map preview"] --> LIM["Conservative speed ceiling"]
  VD["VehicleDynamics and grade"] --> COMP["Feed-forward grade and drag compensation"]
  GAP --> JERK["Jerk-limited profile and actuator clamp"]
  LIM --> JERK
  COMP --> JERK
  JERK --> DIG["Profile digest and bound status"]
  DIG --> OUT["LongitudinalProfile publisher"]
```

Diagram D12 — `SPEEDPROFILE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate LeadTarget, SpeedLimit and dynamics"] --> B{"SpeedLimit E2E and confidence OK?"}
  B -->|"no"| Z["Suppress and report U1A58"]
  B -->|"yes"| C{"SpeedLimit and map conflict?"}
  C -->|"yes"| D["Select conservative lower limit and HMI note"]
  C -->|"no"| E["Compute time-gap acceleration request"]
  D --> E
  E --> F{"a_target within acceleration and jerk envelope?"}
  F -->|"no"| G["Clamp to envelope and set CLIPPED flag"]
  F -->|"yes"| H["Compute profile digest"]
  G --> H
  H --> I["Publish LongitudinalProfile"]
```

Diagram D13 — `SPEEDPROFILE` sequence:

```mermaid
sequenceDiagram
  participant HW as "HEADWAY"
  participant TSR as "ECU-AD-TSR"
  participant VD as "VehicleDynamics"
  participant SP as "SPEEDPROFILE"
  participant ARB as "ARBITER"
  HW->>SP: "LeadTarget and time-gap target"
  TSR->>SP: "SpeedLimit with confidence"
  VD->>SP: "Ego speed grade and acceleration"
  SP->>ARB: "LongitudinalProfile and digest"
  Note over TSR,ARB: "Fault injection: implausible speed limit"
  TSR-->>SP: "Conflicting sign and map speed values"
  SP->>ARB: "Conservative limit or U1A58 suppression"
```

**SWE.3 / SWE.4 design rules:** fixed-point scaling *(assumption)*, compile-time acceleration/jerk tables, bounded loops, dual-inverted enable storage, explicit initialisation and MISRA C:2025 / CERT C compliance; scheduling `ACC_Profile()` 10 ms *(illustrative)*, WCET 1–3 ms *(assumption)*.
