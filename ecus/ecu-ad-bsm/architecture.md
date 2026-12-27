# ECU-AD-BSM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-BSM-ZONEOCC` (`BSM-ZoneOcc`) | Vehicle-coordinate transform, BSIS corridor geometry and radar/camera object occupancy mapping | ASIL-B | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` ASIL-B partition | In: `WorldModel` surround objects, `TimeStamp_gPTP`, signed zone calibration; Out: `ZoneCandidate` (side, range, lateral, relative velocity, class) |
| `SWC-AD-BSM-DEBOUNCE` (`BSM-Debounce`) | Relative-motion and stationary-object veto, M-of-N occupancy debounce and SOTIF plausibility | ASIL-B | Adaptive Platform ASIL-B partition, static resource group | In: `ZoneCandidate`, `VehicleDynamics`, `SensorHealthMask`; Out: `ConfirmedOccupancy` + suppression reason |
| `SWC-AD-BSM-WARNTX` (`BSM-WarnTx`) | HMI warning publication, status/degradation broadcast and advisory-only boundary enforcement | ASIL-B | Adaptive Platform ASIL-B partition + Classic CAN FD supervision via RTE/VFB | In: `ConfirmedOccupancy`, `ActiveMode`; Out: `BsmWarning` SOME/IP/DDS to `HPC-COCKPIT`, `BsmStatus` to `ECU-AD-DC` |
| `SWC-AD-BSM-HEALTH` (`BSM-Health`) | Sensor health, E2E/timebase supervision and UDS/DID/RID calibration gateway | ASIL-B | Adaptive Platform ASIL-B partition + safety diagnostics bridge | In: E2E status, gPTP state, UDS requests; Out: `SensorHealthMask`, degradation bits, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-BSM-FUN-001..003`, `REQ-BSM-SAF-002`, `REQ-BSM-SAF-004`):

```mermaid
flowchart TD
  A["Corner radar and rear camera objects with gPTP stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent warning suppression and U1A13 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E Profile 5 OK?"}
  C -->|"no"| Y["Quarantine source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["ZONEOCC vehicle-coordinate corridor mapping"]
  D --> E{"UN R151 Amd.1 corridor and moving-object gate passed?"}
  E -->|"no"| X["Suppress stationary or out-of-zone object"]
  E -->|"yes"| F["DEBOUNCE M-of-N occupancy and cross-modality plausibility"]
  F --> G{"Occupancy confirmed and health mask healthy?"}
  G -->|"no"| Z
  G -->|"yes"| H["WARNTX advisory HMI warning and status"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-BSM-PRF-001`, `REQ-BSM-SAF-002`, `REQ-BSM-SAF-004`, `STP-BSM-009`):

```mermaid
sequenceDiagram
  participant FR as "ECU-AD-FR corner radar via ZCU-FR"
  participant SF as "ECU-AD-SF"
  participant ZO as "SWC-AD-BSM-ZONEOCC"
  participant DB as "SWC-AD-BSM-DEBOUNCE"
  participant WT as "SWC-AD-BSM-WARNTX"
  participant HMI as "HPC-COCKPIT HMI"
  FR->>SF: "ISO 23150 corner radar objects with capture time"
  SF->>ZO: "Surround objects and gPTP stamp"
  ZO->>DB: "ZoneCandidate with lateral separation and relative velocity"
  DB->>WT: "ConfirmedOccupancy right side"
  WT->>HMI: "BsmWarning visual telltale"
  Note over FR,HMI: "Fault injection: stationary traffic sign and corner radar E2E loss"
  FR-->>SF: "Stationary sign then WRONGSEQUENCE frame"
  SF->>ZO: "Stationary object gated out and source quarantined"
  ZO->>DB: "No moving-object candidate"
  DB->>WT: "Suppress warning and set U1A60"
  WT->>HMI: "Warning cleared and degradation status"
```

Diagram D7 — `ECU-AD-BSM` operating state machine (traces `REQ-BSM-SAF-002`, `REQ-BSM-DIA-001`, `UC-BSM-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and sensor bring-up" as SYNC
  state "ACTIVE_FULL dual-source zone monitoring" as FULL
  state "ACTIVE_DEGRADED single-source or reduced ODD" as DEG
  state "WARNING_ISSUED confirmed occupancy" as WARN
  state "FAIL_SILENT warning suppressed" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and corner sources healthy"
  FULL --> WARN : "UN R151 corridor occupancy confirmed"
  WARN --> FULL : "occupancy cleared with debounce"
  FULL --> DEG : "one source quarantined"
  WARN --> DEG : "radar source quarantined"
  DEG --> FULL : "sources recovered for 500 ms assumption"
  DEG --> SILENT : "second source fault or recovery timeout"
  FULL --> SILENT : "E2E debounce trip or latch fault"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
