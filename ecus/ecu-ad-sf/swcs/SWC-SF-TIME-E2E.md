# SWC-SF-TIME-E2E

**Parent ECU:** `ECU-AD-SF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-sf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md).

### 6.1 `SWC-SF-TIME-E2E` — ADI Ingress, Time Alignment & E2E

**Responsibility:** Terminate ISO 23150 logical sensor services via `ara::adi::sensoritf`, validate `SWS_ADI_00010`/`SWS_ADI_00012` capability vectors, check CRC/counter/timeout and IAM authorisation, align every sample to the 802.1AS epoch using its capture timestamp plus calibrated modality latency, and output a validated sensor batch with per-source health. ASIL-D *(illustrative)*; sensor-specific decoding stays in G5/QM partitions behind FFI.

#### 6.1.1 Block Architecture

Traces `REQ-SF-FUN-001`, `REQ-SF-PRF-002`, `REQ-SF-CFG-002`.

```mermaid
flowchart LR
  COM["ara::com DDS SOME-IP subscription"] --> CAP["CapabilityVectorGate"]
  CAP --> E2E["E2E Profile 5 CRC and counter check"]
  TMO["Explicit timeout and liveliness owner"] --> E2E
  E2E --> TS["CaptureTimestampAligner"]
  GP["802.1AS gPTP and holdover"] --> TS
  TS --> LAT["ModalityLatencyCompensator"]
  LAT --> NORM["ISO 23150-1 -2 -20 normaliser"]
  NORM --> OUT["ValidatedSensorBatch and SensorHealth"]
  E2E -->|"Fault"| QUAR["SourceQuarantine"]
  QUAR --> OUT
  QUAR --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-SF-DIA-002`, `REQ-SF-IF-002`, `SWE3-SF-001`.

```mermaid
flowchart TD
  IN["Sensor service sample received"] --> CV{"Capability vector contains required optionals"}
  CV -- "No" --> REJ["Refuse subscription and log config DTC"]
  CV -- "Yes" --> E2E{"CRC counter and timeout valid"}
  E2E -- "No" --> QUAR["Quarantine source and set Dem event"]
  E2E -- "Yes" --> TS{"Capture timestamp within calibrated skew"}
  TS -- "No" --> QUAR
  TS -- "Yes" --> ALIGN["Compensate modality latency to gPTP epoch"]
  ALIGN --> PHY{"Range FOV velocity plausibility pass"}
  PHY -- "No" --> QUAR
  PHY -- "Yes" --> PUB["Publish time aligned ISO 23150 batch"]
  QUAR --> DEG["Set DEGRADED_PERCEPTION bit"]
  DEG --> REC{"Source healthy 500 ms assumption"}
  REC -- "Yes" --> IN
  REC -- "No" --> ODD["Notify health world and ODD supervisor"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-SF-IF-001`, `REQ-SF-PRF-002`, `UTP-SF-001`.

```mermaid
sequenceDiagram
  participant TSN as "TSN switch gPTP grandmaster"
  participant SEN as "ISO 23150 sensor service"
  participant ING as "SWC-SF-TIME-E2E"
  participant FUS as "SWC-SF-TRACK-FUSE"
  participant DEM as "ECU-SY-DEM"
  TSN->>ING: "802.1AS time sync and holdover status"
  SEN->>ING: "Subscribe ack with capability vector"
  ING->>ING: "Validate required ISO 23150 optional signals"
  SEN->>ING: "Object feature health performance with capture time"
  ING->>ING: "Use capture time not arrival time and check E2E"
  ING->>FUS: "Aligned batch and source freshness mask"
  SEN-->>ING: "Frame with E2E counter jump"
  ING->>DEM: "Report U1A1F assumption sensor E2E DTC"
  ING->>FUS: "Quarantine flag and DEGRADED_PERCEPTION"
```

#### 6.1.4 Source Alignment State Machine

Traces `REQ-SF-DIA-002`, `SWE3-SF-001`.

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
  SYNC_OK --> QUARANTINED : "E2E counter CRC or timeout fault"
  QUARANTINED --> RECOVERY : "500 ms assumption healthy stream"
  RECOVERY --> SYNC_OK : "debounce pass"
  RECOVERY --> QUARANTINED : "fault repeated"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | ISO 23150-1/-2/-20 object/feature/detection and `SensorHealthInformationInterface`, `SensorPerformanceService`, `SensorTimeSync`, `SensorExternalDisturbed`, 802.1AS timebase, variant capability manifest, IAM verdict |
| Outputs | `ValidatedSensorBatch` (DDS), `SensorHealth` SOME/IP field, `DEGRADED_PERCEPTION` bitmask, Dem events |
| Units / byte order | SI units (m, m/s, deg, s), big-endian network encoding for SOME/IP, ISO 23150 semantic scaling, explicit time epoch in microseconds *(assumption)* |
| Scheduling | Event-driven `ara::com` callbacks with bounded queue *(assumption: 64 samples)*, periodic alignment runnable 20 ms *(assumption)*, WCET *(assumption: <=3 ms)*, ASIL-D resource group isolated from QM decoders |
| Calibration | Per-sensor capture latency, radar chirp-to-object delay and camera rolling-shutter skew measured at end-of-line and stored in signed calibration DID; AVB +/-500 ns is not used as skew budget |
| Failure modes | Capability mismatch, E2E CRC/counter jump, stale capture timestamp, gPTP holdover expiry, IAM rejection, queue overrun, event-topic delay without external timeout |
| DTC / UDS *(illustrative)* | `U1A1F` fusion degraded, `U1A3B` sensor link CRC, `U1A3C` E2E counter, `U1A3D` timestamp skew, `U1A3E` calibration checksum, `U1A3F` gPTP holdover timeout; DID `0xF1A0` health mask via `0x22`; routine `0x31` signed calibration verify; clear `0x14` after authenticated `0x29` session |

---
