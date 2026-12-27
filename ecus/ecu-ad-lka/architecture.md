# ECU-AD-LKA Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-LKA-LANEPATH` (`LKA-LanePath`) | Lane-boundary association, polynomial centre-path fit and lane-confidence estimation | ASIL-D | Adaptive Platform `ara::com` DDS + `ara::adi::sensoritf`, `HPC-ADAS` ASIL-D partition | In: `WorldModel` lane features, `MapAttributes`, `TimeStamp_gPTP`, signed lane extrinsics; Out: `LanePath` (c0/c1/c2/c3, confidence, boundary type) |
| `SWC-AD-LKA-TORQUELIMIT` (`LKA-TorqueLimit`) | Feed-forward + feedback steering request computation and envelope clamping | ASIL-D | Adaptive Platform ASIL-D partition, static resource group | In: `LanePath`, `VehicleDynamics`, signed envelope calibration; Out: `BoundedSteerReq` (torque/angle, lateral-accel bound, request digest) |
| `SWC-AD-LKA-OVERRIDEGATE` (`LKA-OverrideGate`) | Driver-override, mode/ODD interlock and supervisor agreement gate with explicit fail-safe branch | ASIL-D | Adaptive Platform ASIL-D partition + dual-inverted Classic safety-MCU latch | In: `DriverOverride` CAN FD, `ActiveMode`, `ODDStatus`, `SupervisorVerdict`; Out: `ReleaseEnable` (dual-inverted) or `Suppress` |
| `SWC-AD-LKA-REQTX` (`LKA-ReqTx`) | E2E/SecOC encoding, 10 ms CAN FD request publication, health and UDS/DID/RID gateway | ASIL-D | Adaptive Platform ASIL-D partition + Classic CAN FD supervision via RTE/VFB | In: `BoundedSteerReq`, `ReleaseEnable`, E2E status, UDS requests; Out: CAN FD EPS request to `SAFETY-ISLAND`, `LkaStatus` DDS, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-LKA-FUN-001..003`, `REQ-LKA-SAF-002`, `REQ-LKA-SAF-004`):

```mermaid
flowchart TD
  A["WorldModel lane features with gPTP capture stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent cancellation and U1A11 DTC"]
  B -->|"yes"| C{"Timestamp skew and E2E Profile 5 OK?"}
  C -->|"no"| Y["Quarantine lane source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["LANEPATH bounded polynomial fit"]
  D --> E{"Lane confidence above threshold and SOTIF checks OK?"}
  E -->|"no"| Y
  E -->|"yes"| F["TORQUELIMIT envelope clamp"]
  F --> G{"Driver override or mode interlock active?"}
  G -->|"yes"| Z
  G -->|"no"| H{"Supervisor agreement and dual-inverted enable OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["REQTX E2E Profile 5 and SecOC CAN FD"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-LKA-PRF-001`, `REQ-LKA-PRF-003`, `REQ-LKA-SAF-002`, `STP-LKA-009`):

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant LP as "SWC-AD-LKA-LANEPATH"
  participant TL as "SWC-AD-LKA-TORQUELIMIT"
  participant OG as "SWC-AD-LKA-OVERRIDEGATE"
  participant RQ as "SWC-AD-LKA-REQTX"
  participant ISL as "SAFETY-ISLAND supervisor"
  participant EPS as "ECU-CH-EPS"
  SF->>LP: "WorldModel lane boundaries and gPTP stamp"
  LP->>TL: "LanePath with confidence and curvature"
  TL->>OG: "BoundedSteerReq and request digest"
  OG->>RQ: "ReleaseEnable dual-inverted"
  RQ->>ISL: "CAN FD request with E2E Profile 5 and SecOC"
  ISL->>EPS: "Independently checked steering request"
  Note over SF,EPS: "Fault injection: faded lane markings and driver override"
  SF-->>LP: "Low lane confidence and timestamp jump"
  LP->>OG: "Degrade lane path and suppress request"
  OG->>RQ: "Invalidate ReleaseEnable and set U1A11"
  RQ->>ISL: "Cancellation frame and suppression reason"
```

Diagram D7 — `ECU-AD-LKA` operating state machine (traces `REQ-LKA-SAF-002`, `REQ-LKA-DIA-001`, `UC-LKA-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and lane bring-up" as SYNC
  state "ACTIVE_FULL lane centring with supervisor" as FULL
  state "ACTIVE_DEGRADED map held boundary or reduced ODD" as DEG
  state "SUPPRESSED driver override or lane loss" as SUP
  state "FAIL_SILENT no request publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and lane confidence high"
  FULL --> DEG : "map-supported boundary hold active"
  DEG --> FULL : "lane confidence recovered for 500 ms assumption"
  FULL --> SUP : "driver override or faded lane detected"
  DEG --> SUP : "map staleness or confidence collapse"
  SUP --> FULL : "override cleared and lane confidence restored"
  SUP --> SILENT : "suppression timeout or supervisor disagreement"
  FULL --> SILENT : "E2E debounce trip or envelope violation"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
