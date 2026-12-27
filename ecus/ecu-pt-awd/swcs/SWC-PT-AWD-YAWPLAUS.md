# SWC-PT-AWD-YAWPLAUS

**Parent ECU:** `ECU-PT-AWD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

### 6.3 `SWC-PT-AWD-YAWPLAUS` — Dual-Source Yaw Plausibility and E2E Supervision

**Responsibility:** compare `CH_VDC_YawRate` with independent IMU/local yaw and a kinematic model from wheel speeds and steering angle; supervise E2E/SecOC freshness and timestamp alignment; veto AWD vectoring bias on divergence. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `CH_VDC_YawRate`, `Imu_YawRate`, `WhlSpeed[4]`, `SteerAng`, health/timestamp; outputs `Awd_YawPlaus_b`, `Awd_YawVeto_b`, `Awd_ArbStatus`.

```mermaid
flowchart LR
  VDC["CH_VDC_YawRate"] --> SYNC["Timestamp alignment"]
  IMU["Independent IMU yaw"] --> SYNC
  MOD["Kinematic yaw model"] --> CMP["Triple source comparison"]
  SYNC --> CMP
  E2E["E2E and SecOC status"] --> CMP
  CMP --> VETO["Debounce and yaw veto"]
  VETO --> ARB["To ESCARB"]
  VETO --> DEM["Dem plausibility events"]
```

```mermaid
flowchart TD
  RUN["YawPlaus_Run 5 ms"] --> FRESH["Both yaw sources fresh and E2E ok"]
  FRESH -->|no| VETO["Yaw veto true disable vectoring bias"]
  FRESH -->|yes| DELTA["Source delta below calibrated threshold"]
  DELTA -->|no| VETO
  DELTA -->|yes| MODEL["Model residual below calibrated threshold"]
  MODEL -->|no| VETO
  MODEL -->|yes| OK["Yaw plausibility true allow AWD bias within ESC"]
  VETO --> DTC["Report P1A31 or U0122"]
```

```mermaid
sequenceDiagram
  participant ESC as "ECU CH ESC or VDC"
  participant IMU as "Independent yaw IMU"
  participant SWC as "SWC PT AWD YAWPLAUS"
  participant ARB as "SWC PT AWD ESCARB"
  ESC->>SWC: "CH_VDC_YawRate with timestamp E2E"
  IMU->>SWC: "Independent yaw rate and health"
  SWC->>SWC: "Kinematic model from wheel speeds and steering"
  alt divergence or stale source
    SWC->>ARB: "Awd_YawVeto_b true"
    SWC->>ESC: "Yaw plausibility fault report"
  else sources agree
    SWC->>ARB: "Awd_YawPlaus_b true"
  end
```
