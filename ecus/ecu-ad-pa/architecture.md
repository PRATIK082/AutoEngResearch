# ECU-AD-PA Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-PA-SLOTDET` (`PA-SlotDet`) | USS/camera slot detection and free-space geometry | ASIL-B | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` partition | In: `UssObstacleMap`, surround-view objects, `TimeStamp_gPTP`, signed extrinsics; Out: `ParkingSlot` (geometry, confidence, validity) |
| `SWC-AD-PA-TRAJPLAN` (`PA-TrajPlan`) | Low-speed trajectory generation with curvature/speed/swept-path bounds | ASIL-B | Adaptive Platform partition, static resource group | In: `ParkingSlot`, `Pose`, `WorldModel`; Out: `ParkingTrajectory` (waypoints, curvature, v_max, digest) |
| `SWC-AD-PA-SAFETYCORRIDOR` (`PA-SafetyCorridor`) | Dynamic swept-path corridor check against USS/camera obstacles and VRU candidates | ASIL-D *(illustrative)* | Adaptive Platform ASIL-D partition | In: `ParkingTrajectory`, `UssObstacleMap`, `BsmStatus`, `VehicleDynamics`; Out: `CorridorVerdict` (clear / violation / stop) |
| `SWC-AD-PA-STOPGATE` (`PA-StopGate`) | Dual-inverted stop latch, E2E/SecOC request or emergency-stop transmission and UDS/DID/RID gateway | ASIL-D *(illustrative)* | Adaptive Platform ASIL-D partition + Classic safety-MCU stop gate via RTE/VFB | In: `CorridorVerdict`, `OperatorAuthorisation`, UDS requests; Out: CAN FD EPS/BBW request or stop via `SAFETY-ISLAND`, `PaStatus` DDS, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-PA-FUN-001..003`, `REQ-PA-SAF-002`, `REQ-PA-SAF-004`):

```mermaid
flowchart TD
  A["USS obstacle map and surround-view feed with gPTP stamp"] --> B{"Capability vector, LIN checksum and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent emergency stop and U1A14 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E checks OK?"}
  C -->|"no"| Y["Quarantine source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["SLOTDET slot geometry and free space"]
  D --> E{"Slot confidence and pose valid?"}
  E -->|"no"| Y
  E -->|"yes"| F["TRAJPLAN bounded low-speed trajectory"]
  F --> G{"SAFETYCORRIDOR clear of obstacles and VRU?"}
  G -->|"no"| Z
  G -->|"yes"| H{"Authorisation and independent supervisor agreement OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["STOPGATE E2E Profile 5 and SecOC CAN FD"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-PA-PRF-001`, `REQ-PA-PRF-002`, `REQ-PA-SAF-002`, `STP-PA-010`):

```mermaid
sequenceDiagram
  participant USS as "ECU-AD-USS via ZCU-FL FR RL RR"
  participant SVC as "ECU-AD-SVC"
  participant SD as "SWC-AD-PA-SLOTDET"
  participant TP as "SWC-AD-PA-TRAJPLAN"
  participant SC as "SWC-AD-PA-SAFETYCORRIDOR"
  participant SG as "SWC-AD-PA-STOPGATE"
  participant ISL as "SAFETY-ISLAND supervisor"
  USS->>SD: "UssObstacleMap with LIN checksum and capture time"
  SVC->>SD: "Surround-view objects and calibration valid"
  SD->>TP: "ParkingSlot geometry and confidence"
  TP->>SC: "ParkingTrajectory and swept-path envelope"
  SC->>SG: "CorridorVerdict clear"
  SG->>ISL: "Low-speed EPS and BBW request with E2E Profile 5"
  Note over USS,ISL: "Fault injection: USS echo anomaly and VRU intrusion"
  USS-->>SC: "Implausible echo jump then 150 ms timeout"
  SC->>SG: "CorridorVerdict violation and U1A14"
  SG->>ISL: "Emergency stop request and cancellation frame"
```

Diagram D7 — `ECU-AD-PA` operating state machine (traces `REQ-PA-SAF-002`, `REQ-PA-DIA-001`, `UC-PA-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and USS bring-up" as SYNC
  state "ACTIVE_FULL dual-source parking manoeuvre" as FULL
  state "ACTIVE_DEGRADED reduced speed and margin" as DEG
  state "CORRIDOR_HOLD obstacle or VRU in corridor" as HOLD
  state "EMERGENCY_STOP immediate brake through safety island" as STOP
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> STOP : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> STOP : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> STOP : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and operator authorisation"
  FULL --> HOLD : "VRU or obstacle in swept-path corridor"
  HOLD --> FULL : "corridor clear for 500 ms assumption"
  FULL --> DEG : "camera or USS redundancy reduced"
  DEG --> HOLD : "corridor violation"
  HOLD --> STOP : "violation persists or brake required"
  FULL --> STOP : "USS echo anomaly, E2E debounce trip or supervisor mismatch"
  STOP --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
