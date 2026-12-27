# SWC-DC-SENSOR-SYNC

**Parent ECU:** `ECU-AD-DC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md).

### 6.1 `SWC-DC-SENSOR-SYNC` — Sensor Abstraction & Time-Sync

**Responsibility:** Terminate ISO 23150 logical sensor services from `ZCU-*` and `ECU-AD-SF`, verify capability vectors and E2E protection, resample to the 802.1AS domain timebase using capture timestamps (AUTOSAR AP R24-11 `SWS_ADI_00005`), and publish a validated sensor batch plus per-source health to `SWC-DC-FUSION-WORLD`. ASIL-D *(illustrative)* partition; QM sensor-specific decoding isolated by FFI.

#### 6.1.1 Block Architecture

Traces `REQ-DCDC-IF-001`, `REQ-DCDC-PRF-002`, `REQ-DCDC-CFG-002`.

```mermaid
flowchart LR
  COM["ara::com DDS SOME-IP subscription"] --> CAP["CapabilityVectorGate"]
  CAP --> TS["CaptureTimestampAligner"]
  GP["802.1AS gPTP timebase"] --> TS
  TS --> E2E["E2E Profile 5 and CRC check"]
  E2E --> PLAUS["Range FOV freshness plausibility"]
  PLAUS --> NORM["ISO 23150-1 -2 -20 semantic normaliser"]
  NORM --> OUT["ValidatedSensorBatch and SensorHealth"]
  E2E -->|"Failure"| QUAR["SourceQuarantine"]
  QUAR --> OUT
  QUAR --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-DCDC-DIA-002`, `SWE3-DCDC-001`.

```mermaid
flowchart TD
  IN["Sensor service event received"] --> CV{"Capability vector contains required optionals"}
  CV -- "No" --> REJ["Refuse subscription and log config DTC"]
  CV -- "Yes" --> E2E{"CRC counter and timeout valid"}
  E2E -- "No" --> QUAR["Quarantine source and set Dem event"]
  E2E -- "Yes" --> TS{"Capture timestamp within skew window assumption"}
  TS -- "No" --> QUAR
  TS -- "Yes" --> ALIGN["Compensate vehicle motion to gPTP epoch"]
  ALIGN --> PHY{"FOV range and velocity plausibility pass"}
  PHY -- "No" --> QUAR
  PHY -- "Yes" --> PUB["Publish time-aligned ISO 23150 batch"]
  QUAR --> DEG["Set DEGRADED_PERCEPTION bit"]
  DEG --> REC{"Source healthy for 500 ms assumption"}
  REC -- "Yes" --> IN
  REC -- "No" --> ODD["Notify ODD supervisor"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-DCDC-IF-003`, `REQ-DCDC-PRF-002`, `UTP-DCDC-001`.

```mermaid
sequenceDiagram
  participant TSN as "TSN switch gPTP grandmaster"
  participant SEN as "Sensor service provider"
  participant SYNC as "SWC-DC-SENSOR-SYNC"
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant DEM as "ECU-SY-DEM"
  TSN->>SYNC: "802.1AS time sync and holdover status"
  SEN->>SYNC: "Subscribe ack with capability vector"
  SYNC->>SYNC: "Validate required ISO 23150 optional signals"
  SEN->>SYNC: "Periodic object feature health performance"
  SYNC->>SYNC: "Use capture timestamp not arrival time"
  SYNC->>FUS: "Aligned batch and source freshness mask"
  SEN-->>SYNC: "Frame with E2E counter jump"
  SYNC->>DEM: "Report U1A12 assumption sensor E2E DTC"
  SYNC->>FUS: "Quarantine flag and DEGRADED_PERCEPTION"
```

#### 6.1.4 Source State Machine

Traces `REQ-DCDC-DIA-002`, `SWE3-DCDC-001`.

```mermaid
stateDiagram-v2
  state "UNSUBSCRIBED no service discovery" as UNSUBSCRIBED
  state "CAP_CHECK capability vector verified" as CAP_CHECK
  state "SYNC_OK aligned and healthy" as SYNC_OK
  state "HOLDOVER gPTP degraded" as HOLDOVER
  state "QUARANTINED E2E or plausibility fault" as QUARANTINED
  state "RECOVERY debounce pending" as RECOVERY
  [*] --> UNSUBSCRIBED
  UNSUBSCRIBED --> CAP_CHECK : "service found and IAM authorised"
  CAP_CHECK --> SYNC_OK : "optionals complete and timestamp valid"
  CAP_CHECK --> QUARANTINED : "capability mismatch"
  SYNC_OK --> HOLDOVER : "gPTP holdover active"
  HOLDOVER --> SYNC_OK : "timebase relocked"
  SYNC_OK --> QUARANTINED : "E2E counter CRC or freshness fault"
  QUARANTINED --> RECOVERY : "500 ms assumption healthy stream"
  RECOVERY --> SYNC_OK : "debounce pass"
  RECOVERY --> QUARANTINED : "fault repeated"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | ISO 23150-1/-2/-20 object, feature, detection, sensor performance and health services; 802.1AS timebase and holdover flag; variant capability manifest; IAM authorisation verdict |
| Outputs | `ValidatedSensorBatch` (DDS), `SensorHealth` SOME/IP field, `DEGRADED_PERCEPTION` bitmask, Dem events |
| Units / byte order | SI units (m, m/s, deg, s) with big-endian network encoding for SOME/IP and ISO 23150 semantic scaling; explicit time epoch in microseconds *(assumption)* |
| Scheduling | Event-driven `ara::com` callbacks with bounded queue *(assumption: 64 samples)*, periodic alignment runnable 20 ms *(assumption)*, WCET *(assumption: <=3 ms)*, ASIL-D resource group isolated from QM decoders |
| Calibration | Sensor extrinsics/intrinsics hashes and FOV/range limits from signed calibration dataset via UDS `0x2E`/`0x31`; capability vector fixed at design time per `SWS_ADI_00010`; runtime optional presence never changes |
| Failure modes | Capability mismatch, E2E CRC/counter jump, stale capture timestamp, gPTP holdover expiry, IAM rejection, queue overrun |
| DTC / UDS *(illustrative)* | `U1A10` sensor link CRC, `U1A11` E2E counter, `U1A12` timestamp skew, `U1A13` calibration checksum, `U1A14` gPTP holdover timeout; read via `0x19` `0x02`, DID `0xF1A0` health mask via `0x22`, routine `0x31` signed calibration verify; clear via `0x14` after authenticated `0x29` session |

---
