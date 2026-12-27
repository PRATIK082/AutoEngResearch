# SWC-BD-IONISER

**Parent ECU:** `ECU-BD-AQ`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

### 5.3 `SWC-BD-IONISER` — Ioniser HV Drive and Leakage/Ozone Inhibit

**Responsibility.** Enable the ioniser HV stage only under valid dual-inverted enable and leakage/ozone conditions, with independent comparator cut-off and fresh-air/defrost inhibit. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["IoniserCmd and OccupancyState via RTE"] --> E2E["E2EXf and SecOC status gate"]
  CFG["NVM HV duty and variant map"] --> EN["Dual-inverted HV enable and duty limiter"]
  E2E --> EN
  LEAK["HV leakage current and ozone signal"] --> CMP["Independent hardware leakage comparator"]
  CMP --> EN
  EN --> HV["Isolated HV stage enable"]
  HV --> ION["Ioniser cell"]
  CMP --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HV
```

Traces: `REQ-AQ-FN-003`, `REQ-AQ-SF-002`, `REQ-AQ-EN-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["50 ms runnable entry"] --> CFGOK["Variant and HV coding CRC valid"]
  CFGOK -->|"No"| SAFE["HV off, Dem coding fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter and SecOC OK"]
  E2EOK -->|"No"| SAFE2["HV off, Dem comm fault"]
  E2EOK -->|"Yes"| GATE["Occupancy valid no defrost door closed"]
  GATE -->|"No"| SAFE
  GATE -->|"Yes"| LEAKOK["Leakage below trip and ozone not critical"]
  LEAKOK -->|"No"| CUT["Independent hardware HV cut-off and Dem"]
  LEAKOK -->|"Yes"| DRIVE["Dual-inverted HV enable with bounded duty"]
  DRIVE --> READ["Leakage and HV readback"]
  READ --> OUT["Publish IoniserState"]
  SAFE --> OUT
  SAFE2 --> OUT
  CUT --> OUT
```

Traces: `REQ-AQ-FN-003`, `REQ-AQ-SF-003`; leakage and ozone thresholds *(assumption)*.

#### 5.3.3 Interaction sequence (HV leakage cut-off and defrost inhibit)

```mermaid
sequenceDiagram
  participant "HPC-COCKPIT" as HPC
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-IONISER" as ION
  participant "HV Stage and Comparator" as HW
  participant "Dem" as DEM
  HPC->>DIAG: "IoniserCmd ON SOME/IP with sequence counter"
  DIAG->>ION: "Validated HV request and occupancy"
  ION->>HW: "Dual-inverted HV enable"
  HW-->>ION: "Leakage current above trip threshold"
  HW->>HW: "Independent comparator cut-off within 100 ms"
  ION->>DEM: "Dem_SetEventStatus HV leakage"
  DIAG->>ION: "DefrostReq dominance"
  ION->>HW: "HV inhibit and fresh-air purge"
  ION-->>DIAG: "IoniserState OFF degraded"
```

Traces: `REQ-AQ-FN-003`, `REQ-AQ-PT-001`, `REQ-AQ-EN-003`.

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `IoniserCmd`, `OccupancyState`, `DefrostReq`, `DoorAjarState` via RTE; HV leakage current and ozone-critical sense; NVM HV limits. |
| **Outputs** | `IoniserState`, dual-inverted HV enable word, `Dem` events. |
| **Scheduling** | 50 ms cyclic runnable in QM partition; hardware comparator cut-off within 100 ms *(illustrative)* independent of MCU software. |
| **Calibration** | HV duty cycle, leakage trip threshold, ozone-critical inhibit threshold, door-open de-energise delay *(assumption pending OEM cabin-air compliance test)*. |
| **Failure modes / DTC / UDS** | Ioniser HV leakage `B2222-05` *(illustrative)*; ozone-critical inhibit `B2222-06`; E2E invalid `U0140`; read via `0x19`, HV limits via `0x2E` behind `0x27`/`0x29`, leakage test via `0x31`. |
