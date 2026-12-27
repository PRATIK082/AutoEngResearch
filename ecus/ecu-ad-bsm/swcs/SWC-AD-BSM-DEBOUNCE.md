# SWC-AD-BSM-DEBOUNCE

**Parent ECU:** `ECU-AD-BSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

### 6.2 `SWC-AD-BSM-DEBOUNCE` — Moving-Object Veto and Occupancy Debounce

**Responsibility:** reject stationary roadside objects per UN R151 paras 6.5.8 and 6.7, apply M-of-N occupancy debounce and cross-modality plausibility, and compute warning hysteresis. Traces `REQ-BSM-FUN-002`, `REQ-BSM-FUN-003`, `REQ-BSM-SAF-004`, `UTP-BSM-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ZoneCandidate` | in | `SWC-AD-BSM-ZONEOCC` | 20 ms *(illustrative)* | Range, lateral, relative velocity, class |
| `VehicleDynamics` | in | `ECU-CH-ESC`, `ECU-PT-VCU` | 10 ms *(illustrative)* | m/s, yaw rate, steering angle; E2E Profile 5 |
| `SensorHealthMask` | in | `SWC-AD-BSM-HEALTH` | 10 ms *(illustrative)* | Per-source validity and degradation bits |
| `ConfirmedOccupancy` | out | `SWC-AD-BSM-WARNTX` | 20 ms *(illustrative)* | Left/right occupancy, confidence, suppression reason |

Diagram D11 — `DEBOUNCE` block architecture:

```mermaid
flowchart LR
  ZC["ZoneCandidate and VehicleDynamics"] --> MV["Relative-motion and stationary-object veto"]
  MV --> CM["Radar and camera cross-modality plausibility"]
  CM --> MFN["M-of-N occupancy debounce"]
  HM["SensorHealthMask"] --> MFN
  MFN --> HYST["Warning hysteresis and suppression reason"]
  HYST --> OUT["ConfirmedOccupancy publisher"]
```

Diagram D12 — `DEBOUNCE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate ZoneCandidate and VehicleDynamics"] --> B{"Relative-motion gate passed?"}
  B -->|"no"| X["Veto stationary sign, parked car or cone"]
  B -->|"yes"| C{"Radar and camera plausibility agree?"}
  C -->|"no"| Y["Hold candidate tentative and set SOTIF degradation"]
  C -->|"yes"| D{"M-of-N hits within debounce window?"}
  D -->|"no"| Y
  D -->|"yes"| E{"SensorHealthMask healthy?"}
  E -->|"no"| Z["Fail-safe suppress warning and report U1A63"]
  E -->|"yes"| F["Publish ConfirmedOccupancy"]
```

Diagram D13 — `DEBOUNCE` sequence:

```mermaid
sequenceDiagram
  participant ZO as "ZONEOCC"
  participant MV as "Motion veto"
  participant MFN as "M-of-N debounce"
  participant WT as "WARNTX"
  ZO->>MV: "ZoneCandidate with relative velocity"
  MV->>MFN: "Moving bicycle candidate or stationary veto"
  MFN->>WT: "ConfirmedOccupancy right side"
  Note over ZO,WT: "Fault injection: stationary traffic sign"
  ZO-->>MV: "Zero relative velocity at sign position"
  MV->>WT: "Veto candidate and log suppression reason U1A64"
```

**SWE.3 / SWE.4 design rules:** fixed-point relative-motion thresholds *(assumption)*, compile-time M-of-N constants, bounded loops, explicit initialisation, no heap or recursion, MISRA C:2025 / CERT C compliance; scheduling `BSM_Debounce()` 20 ms *(illustrative)*, WCET 1–2 ms *(assumption)*. Faults: `U1A13` BSM unavailable, `U1A63` health mask invalid, `U1A64` stationary-object veto diagnostic event (informational), `U1A65` warning-latch stuck.
