# SWC-BD-DRV-OVERRIDE

**Parent ECU:** `ECU-BD-COL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

### 5.3 `SWC-BD-DRV-OVERRIDE` — Driver Override Distribution and Authority Boundary

**Responsibility.** Publish E2E-protected cancel/paddle/hands-on driver-intent events with fixed priority while never directly actuating steering, braking or propulsion. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  EVT["Validated StalkEvent and paddle or hands-on"] --> PRI["Override priority and mutual exclusion"]
  CFG["NVM override policy and market coding"] --> PRI
  AUTH["SecOC and E2EXf status"] --> GATE["Authenticated publish gate"]
  PRI --> GATE
  GATE --> CAN["CAN FD StalkEvent and DriverOverride I-PDUs"]
  GATE --> HPC["SOME/IP DriverIntent to HPC-ADAS"]
  PRI --> DEM["Dem event reporting"]
  MON["Consumer acknowledgement and timeout monitor"] --> DEM
```

Traces: `REQ-COL-FN-003`, `REQ-COL-SF-003`, `REQ-COL-SE-001`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> MUXOK["Switch matrix health OK"]
  MUXOK -->|"No"| SILENT["Suppress all override outputs and Dem matrix fault"]
  MUXOK -->|"Yes"| AUTH["SecOC MAC freshness and E2E OK"]
  AUTH -->|"No"| SILENT2["Hold last safe no-override state and Dem comm fault"]
  AUTH -->|"Yes"| EVT["Valid cancel paddle or hands-on event"]
  EVT -->|"No"| NOEVT["Publish neutral DriverOverride state"]
  EVT -->|"Yes"| PRI["Apply fixed priority and mutual exclusion"]
  PRI --> PUB["Publish E2E-protected DriverOverride"]
  PUB --> ACK["Monitor consumer timeout and log"]
  SILENT --> OUT["Notify DIAG and consumers of suppression"]
  SILENT2 --> OUT
  NOEVT --> OUT
  ACK --> OUT
```

Traces: `REQ-COL-FN-003`, `REQ-COL-SF-003`, `REQ-COL-SE-003`.

#### 5.3.3 Interaction sequence (ADAS cancel override and matrix fault)

```mermaid
sequenceDiagram
  participant "SWC-BD-STALK-MUX" as MUX
  participant "SWC-BD-DRV-OVERRIDE" as OVR
  participant "ECU-AD-CTRL" as ADAS
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "Dem" as DEM
  MUX->>OVR: "StalkEvent CANCEL with counter"
  OVR->>ADAS: "DriverOverride CANCEL CAN FD E2E and SecOC"
  ADAS-->>OVR: "Acknowledgement and state change"
  MUX->>DIAG: "MatrixHealth FAULT"
  DIAG->>OVR: "Fail-silent command"
  OVR->>ADAS: "OverrideOutputsSuppressed flag"
  OVR->>DEM: "Dem_SetEventStatus fail-silent override"
```

Traces: `REQ-COL-FN-003`, `REQ-COL-SF-003`, `REQ-BD-IF-004`.

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `StalkEvent`, `MatrixHealth`, `PaddleState`, `HandsOnState` via RTE; SecOC/E2EXf status codes. |
| **Outputs** | `DriverOverride`, `OverrideOutputsSuppressed`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Override priority order, mutual-exclusion mask, consumer timeout *(illustrative 300 ms)*, hands-on hysteresis *(illustrative)*. |
| **Failure modes / DTC / UDS** | Override lost `U0100` *(illustrative)*; matrix-induced suppression `B2223-01`; read via `0x19`, override policy coding via `0x2E` behind `0x27`/`0x29`. |
