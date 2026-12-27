# ECU-AD-ACC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-ACC-HEADWAY` (`ACC-Headway`) | Lead-object selection, lane corridor gating and time-gap target computation | ASIL-D | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` ASIL-D partition | In: `WorldModel` lead tracks, `TimeStamp_gPTP`, signed headway calibration; Out: `LeadTarget` (ID, range, range-rate, TTC, time-gap target) |
| `SWC-AD-ACC-SPEEDPROFILE` (`ACC-SpeedProfile`) | Target speed, acceleration/deceleration profile, jerk limiting and speed-limit reconciliation | ASIL-D | Adaptive Platform ASIL-D partition, static resource group | In: `LeadTarget`, `SpeedLimit`, driver setpoint, `VehicleDynamics`; Out: `LongitudinalProfile` (a_target, v_target, limit source) |
| `SWC-AD-ACC-ARBITER` (`ACC-Arbiter`) | Pedal override, AEBS priority, ADS/ODD interlock and supervisor agreement gate with explicit fail-safe branch | ASIL-D | Adaptive Platform ASIL-D partition + dual-inverted Classic safety-MCU latch | In: `LongitudinalProfile`, `DriverOverride`, `ActiveMode`, `AebsPriority`, `SupervisorVerdict`; Out: `ReleaseEnable` (dual-inverted) or `Suppress` |
| `SWC-AD-ACC-REQTX` (`ACC-ReqTx`) | E2E/SecOC encoding, 10 ms CAN FD request publication, health and UDS/DID/RID gateway | ASIL-D | Adaptive Platform ASIL-D partition + Classic CAN FD supervision via RTE/VFB | In: `LongitudinalProfile`, `ReleaseEnable`, E2E status, UDS requests; Out: CAN FD VCU/ESC request via `SAFETY-ISLAND`, `AccStatus` DDS, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-ACC-FUN-001..003`, `REQ-ACC-SAF-002`, `REQ-ACC-SAF-004`):

```mermaid
flowchart TD
  A["WorldModel lead objects and SpeedLimit with gPTP stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A12 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E Profile 5 OK?"}
  C -->|"no"| Y["Quarantine source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["HEADWAY lead selection and time-gap target"]
  D --> E{"Lead track or free-road mode plausible?"}
  E -->|"no"| Y
  E -->|"yes"| F["SPEEDPROFILE acceleration and jerk limits"]
  F --> G{"Driver pedal override or AEBS / ADS priority active?"}
  G -->|"yes"| Z
  G -->|"no"| H{"Supervisor agreement and dual-inverted enable OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["REQTX E2E Profile 5 and SecOC CAN FD"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-ACC-PRF-001`, `REQ-ACC-PRF-003`, `REQ-ACC-SAF-002`, `STP-ACC-009`):

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant TSR as "ECU-AD-TSR"
  participant HW as "SWC-AD-ACC-HEADWAY"
  participant SP as "SWC-AD-ACC-SPEEDPROFILE"
  participant ARB as "SWC-AD-ACC-ARBITER"
  participant RQ as "SWC-AD-ACC-REQTX"
  participant ISL as "SAFETY-ISLAND supervisor"
  SF->>HW: "WorldModel lead tracks and gPTP stamp"
  TSR->>SP: "SpeedLimit SOME/IP service"
  HW->>SP: "LeadTarget with time-gap target"
  SP->>ARB: "LongitudinalProfile and a_target"
  ARB->>RQ: "ReleaseEnable dual-inverted"
  RQ->>ISL: "CAN FD request with E2E Profile 5 and SecOC"
  Note over SF,ISL: "Fault injection: stationary cut-in and AEBS emergency decel"
  SF-->>HW: "Sudden close-range stationary target"
  HW->>SP: "TTC below headway threshold"
  SP->>ARB: "Maximum comfortable decel then AEBS priority"
  ARB->>RQ: "Invalidate ReleaseEnable and set U1A12"
  RQ->>ISL: "Cancellation frame and AEBS delegation"
```

Diagram D7 — `ECU-AD-ACC` operating state machine (traces `REQ-ACC-SAF-002`, `REQ-ACC-DIA-001`, `UC-ACC-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and lead bring-up" as SYNC
  state "ACTIVE_CRUISE speed and headway control" as CRUISE
  state "ACTIVE_STOPGO standstill and creep hold" as STOPGO
  state "CANCELLED driver override or lead loss" as CANC
  state "FAIL_SILENT no request publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> CRUISE : "gPTP lock and engaged by driver"
  CRUISE --> STOPGO : "lead stop below 3 km/h assumption"
  STOPGO --> CRUISE : "lead departs and driver resumes"
  CRUISE --> CANC : "driver pedal override or AEBS priority"
  STOPGO --> CANC : "lead drop or headway timer expiry"
  CANC --> CRUISE : "re-engaged by driver with healthy inputs"
  CANC --> SILENT : "supervisor disagreement or E2E debounce trip"
  CRUISE --> SILENT : "envelope violation or deadline miss"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
