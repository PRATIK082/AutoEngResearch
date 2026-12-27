# SWC-AD-BSM-WARNTX

**Parent ECU:** `ECU-AD-BSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

### 6.3 `SWC-AD-BSM-WARNTX` — Advisory HMI Warning Publication

**Responsibility:** publish `BsmWarning` to `HPC-COCKPIT` HMI and `BsmStatus` to `ECU-AD-DC` with E2E/SecOC protection, enforcing the advisory-only boundary (no actuation interface). Traces `REQ-BSM-FUN-003`, `REQ-BSM-FUN-004`, `REQ-BSM-DIA-001`, `UTP-BSM-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ConfirmedOccupancy` | in | `SWC-AD-BSM-DEBOUNCE` | 20 ms *(illustrative)* | Left/right bits, confidence, suppression reason |
| `ActiveMode` | in | `ECU-AD-DC` | 10–20 ms *(illustrative)* | SOME/IP service, DDS QoS deadline |
| `BsmWarning` | out | `HPC-COCKPIT` HMI telltale | 20 ms + event *(illustrative)* | SOME/IP + CAN FD status, E2E Profile 5, SecOC |
| `BsmStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM` | 20 ms + event *(illustrative)* | DDS, degradation mask, warning state |

Diagram D14 — `WARNTX` block architecture:

```mermaid
flowchart LR
  OCC["ConfirmedOccupancy and ActiveMode"] --> LATCH["Warning latch with hysteresis"]
  LATCH --> CHK{"Advisory-only and E2E context valid?"}
  CHK -->|"no"| SUPP["Suppress warning and report U1A65"]
  CHK -->|"yes"| P5["E2E Profile 5 and SecOC protect"]
  P5 --> PUB["BsmWarning and BsmStatus publication"]
```

Diagram D15 — `WARNTX` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Prepare HMI warning state"] --> B{"ConfirmedOccupancy valid and fresh?"}
  B -->|"no"| Z["Fail-safe clear warning and report U1A13"]
  B -->|"yes"| C{"Warning latch stuck-active beyond hysteresis?"}
  C -->|"yes"| Z
  C -->|"no"| D{"E2E Profile 5 and SecOC context healthy?"}
  D -->|"no"| Z
  D -->|"yes"| E["Publish BsmWarning and BsmStatus"]
```

Diagram D16 — `WARNTX` sequence:

```mermaid
sequenceDiagram
  participant DB as "DEBOUNCE"
  participant DC as "ECU-AD-DC"
  participant WT as "WARNTX"
  participant HMI as "HPC-COCKPIT HMI"
  DB->>WT: "ConfirmedOccupancy right side"
  DC->>WT: "ActiveMode advisory permitted"
  WT->>HMI: "BsmWarning telltale with E2E"
  Note over DB,HMI: "Fault injection: warning latch stuck active"
  DB-->>WT: "Occupancy cleared and hysteresis expired"
  WT->>HMI: "Warning cleared and U1A65 reported"
```

**Calibration / failure modes:** warning hysteresis and telltale activation delay signed DID via `0x2E` behind `0x27` or `0x29`; `U1A13` BSM unavailable, `U1A65` warning latch stuck. Scheduling: `BSM_WarnTx()` 20 ms *(illustrative)*, WCET <1 ms *(assumption)*.
