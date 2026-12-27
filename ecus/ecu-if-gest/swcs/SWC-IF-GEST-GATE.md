# SWC-IF-GEST-GATE

**Parent ECU:** `ECU-IF-GEST`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

### 5.3 `SWC-IF-GEST-GATE` — Occupancy, Gaze and ISO 15005 Dialogue Gate

**Block architecture (Diagram D7).** Traces `REQ-IF-GEST-F03`, `REQ-IF-GEST-S02`, `REQ-IF-GEST-S03`. The gate combines `cabin_occ`, `gaze_plausible`, `veh_speed`, `power_mode` and ISO 15005 dialogue suitability before any gesture intent is released; failure drives `R_InhibitSafe` and leaves touch/voice controls reachable.

```mermaid
flowchart LR
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> OG["R_OccupancyCheck E2E verify"]
  CDC["ECU-IF-CDC veh_speed and power_mode"] --> DG["R_DialogGate ISO 15005"]
  CLS["SWC-IF-GEST-CLS gesture_id"] --> DG
  OG --> DG
  DG --> INH["R_InhibitSafe deny or permit"]
  INH --> VISS["SWC-IF-GEST-VISS"]
  INH --> DEM["ECU-SY-DEM B22A1 and U0100"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-GEST-03`, `REQ-IF-GEST-S02`.

```mermaid
flowchart TD
  GEST["Candidate gesture intent"] --> OCC{"Driver occupancy and gaze E2E valid"}
  OCC -- "No" --> SAFE["R_InhibitSafe deny intent and latch U0100"]
  OCC -- "Yes" --> GAZE{"Driver gaze plausible and gesture zone driver"}
  GAZE -- "No" --> SAFE
  GAZE -- "Yes" --> MOT{"ISO 15005 motion suitability and glance budget OK"}
  MOT -- "No" --> SIMPLE["Restrict to simple non-safety dialogue or deny"]
  MOT -- "Yes" --> DEB{"Debounce and cooldown elapsed"}
  DEB -- "No" --> SAFE
  DEB -- "Yes" --> OK["Permit intent publication"]
  SIMPLE --> VISS["Forward to VISS with restriction metadata"]
  SAFE --> VISS
```

**Sequence diagram (Diagram D9).** Passenger gesture and gaze-away inhibition (traces `UC-IF-GEST-03`, `REQ-IF-GEST-S02`).

```mermaid
sequenceDiagram
  participant DMS as "ECU-AD-DMS"
  participant CLS as "SWC-IF-GEST-CLS"
  participant GATE as "SWC-IF-GEST-GATE"
  participant HUB as "HPC-CENTRAL"
  participant DEM as "ECU-SY-DEM"
  DMS->>GATE: cabin_occ driver plus gaze_plausible false
  CLS->>GATE: gesture_id volume_down confidence 90 percent illustrative
  GATE->>GATE: R_OccupancyCheck and R_InhibitSafe deny
  GATE->>HUB: No intent emitted
  GATE->>DEM: Log inhibition event with gPTP snapshot
  DMS--xGATE: E2E counter break on occupancy feed
  GATE->>GATE: Fail-safe inhibit all gesture intents
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_DmsState` | In | `cabin_occ`, `gaze_plausible` | Enum, bool | 20 ms *(illustrative)* | E2E CRC + counter + deadline |
| `CH_VehState` | In | `veh_speed`, `power_mode` via `ECU-IF-CDC` | km/h, enum | 20 ms | E2E from vehicle-state proxy |
| `CH_GestureRaw` | In | `gesture_id`, `confidence` | Enum, percent | Event | Internal CRC |
| `CH_GesturePermit` | Out | `gesture_id`, `restriction`, `permit` | Struct | Event | Signed gateway request |

**Scheduling and calibration.** 20 ms cyclic / event *(illustrative)*, ≤ 2 ms WCET *(illustrative)*. Calibration: motion lockout threshold 5 km/h *(assumption)*, glance budget <= 2 s / <= 12 s *(NHTSA [R16])*, debounce 120 ms and cooldown 500 ms *(assumption)*, ISO 15005 dialogue priority [R7].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| DMS occupancy E2E loss | CRC/counter/deadline | Inhibit all gesture intents; hold touch/voice | `U0100`, `B22A1` | `0x19` snapshot; `0x85` denied for inhibition events |
| Passenger-only or gaze-away gesture | Occupancy/gaze plausibility | Deny intent without HMI action | `B22A1` | `0x22` DID `F195`; SOTIF counter read |
| Dialogue conflict with ASIL-B warning | ISO 15005 priority arbitration | Suppress gesture feedback and confirmation | `U2101` | `0x31` dialogue-gate routine under `0x29` auth |
