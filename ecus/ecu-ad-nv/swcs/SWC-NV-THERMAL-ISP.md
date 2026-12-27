# SWC-NV-THERMAL-ISP

**Parent ECU:** `ECU-AD-NV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-nv.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md).

### 6.2 `SWC-NV-THERMAL-ISP` — Radiometric ISP & Time Alignment

**Responsibility:** Convert corrected LWIR frames into radiometrically consistent imagery and standardised object-level metadata: bad-pixel replacement, temporal noise reduction, automatic gain control, external-disturbance tagging (glare, rain, fog, condensation), hardware capture-timestamp alignment to the 802.1AS domain epoch, and CRC/E2E verification of the incoming ZCU link. ASIL-B *(illustrative)* for timestamp and integrity gating; QM for visual enhancement.

#### 6.2.1 Block Architecture

Traces `REQ-NV-PRF-002`, `REQ-NV-IF-001`, `REQ-NV-SAF-002`.

```mermaid
flowchart LR
  RX["ZCU-FL 1000BASE-T1 frame ingress"] --> CRC["Link CRC and E2E counter check"]
  CRC --> BP["Bad pixel replacement from signed map"]
  BP --> TNR["Temporal noise reduction and AGC"]
  TNR --> DIST["External disturbance classifier"]
  GP["802.1AS gPTP timebase"] --> ALIGN["Capture timestamp aligner"]
  CRC --> ALIGN
  DIST --> OUT["RadiometricFrame and DisturbanceFlags"]
  ALIGN --> OUT
  CRC -->|"Integrity fault"| QUAR["Frame quarantine"]
  QUAR --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-NV-PRF-001`, `REQ-NV-DIA-002`, `SWE3-NV-001`.

```mermaid
flowchart TD
  IN["Radiometric frame received"] --> CRC{"Link CRC and counter valid"}
  CRC -- "No" --> QUAR["Quarantine frame and Dem event"]
  CRC -- "Yes" --> TS{"Capture timestamp within skew budget assumption"}
  TS -- "No" --> QUAR
  TS -- "Yes" --> ALIGN["Compensate capture latency to gPTP epoch"]
  ALIGN --> SAT{"Radiometric saturation or thermal cutoff"}
  SAT -- "Yes" --> DIST["Set thermal crossover disturbance flag"]
  SAT -- "No" --> ENH["Apply bad pixel and temporal filtering"]
  DIST --> OUT["Publish downgraded frame and flags"]
  ENH --> OUT
  QUAR --> REC{"3 frames assumption healthy"}
  REC -- "Yes" --> IN
  REC -- "No" --> VETO["Notify VRU health quarantine"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-NV-PRF-002`, `REQ-NV-IF-002`, `UTP-NV-001`.

```mermaid
sequenceDiagram
  participant TSN as "ECU-NW-TSYNC gPTP grandmaster"
  participant ZCU as "ZCU-FL"
  participant ISP as "SWC-NV-THERMAL-ISP"
  participant VRU as "SWC-NV-VRU-HEALTH"
  participant DEM as "ECU-SY-DEM"
  TSN->>ISP: "802.1AS timebase and holdover status"
  ZCU->>ISP: "LWIR frame capture timestamp CRC counter"
  ISP->>ISP: "Use capture time not arrival time"
  ISP->>VRU: "RadiometricFrame with DisturbanceFlags"
  ZCU-->>ISP: "Frame with E2E counter jump and stale timestamp"
  ISP->>DEM: "Report U1A22 assumption timestamp skew DTC"
  ISP-->>VRU: "Frame quarantined and degrade bit set"
  VRU->>DEM: "Latch 3 frame debounce quarantine"
```

#### 6.2.4 Frame Pipeline State Machine

Traces `REQ-NV-PRF-001`, `REQ-NV-SAF-002`.

```mermaid
stateDiagram-v2
  state "WAIT_FRAME link idle" as WAIT_FRAME
  state "VALIDATED CRC and counter ok" as VALIDATED
  state "ALIGNED capture time compensated" as ALIGNED
  state "DISTURBED glare fog or saturation" as DISTURBED
  state "HOLDOVER gPTP degraded" as HOLDOVER
  state "QUARANTINED integrity fault" as QUARANTINED
  [*] --> WAIT_FRAME
  WAIT_FRAME --> VALIDATED : "frame with valid CRC counter"
  WAIT_FRAME --> QUARANTINED : "CRC or counter fault"
  VALIDATED --> ALIGNED : "capture timestamp in skew budget"
  VALIDATED --> QUARANTINED : "stale timestamp"
  ALIGNED --> DISTURBED : "external disturbance detected"
  ALIGNED --> HOLDOVER : "gPTP holdover active"
  DISTURBED --> ALIGNED : "disturbance cleared"
  HOLDOVER --> ALIGNED : "timebase relocked"
  HOLDOVER --> QUARANTINED : "holdover expired"
  QUARANTINED --> WAIT_FRAME : "3 frame debounce assumption pass"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Corrected LWIR frames over 1000BASE-T1, hardware capture timestamp, gPTP timebase and holdover flag, signed bad-pixel map, variant FOV/range limits |
| Outputs | `RadiometricFrame`, `DisturbanceFlags`, `SensorPerformance` and `SensorExternalDisturbed` aligned with ISO 23150-20 semantics |
| Units / byte order | Radiometric counts 14 bit, time in microseconds, temperature in degC; big-endian network encoding for SOME/IP, SI units for DDS |
| Scheduling | Event-driven bounded queue *(assumption: 16 frames)* with periodic 100 ms *(assumption)* pipeline, WCET *(assumption: <=8 ms/frame)*, CRC/counter check on ASIL-B core |
| Calibration | Per-module capture-latency offset and rolling-shutter-like readout skew measured at end-of-line and stored in signed calibration DID; AVB +/-500 ns not used as skew budget |
| Failure modes | Link CRC/counter jump, stale capture timestamp, gPTP holdover expiry, radiometric saturation, lens icing, queue overrun |
| DTC / UDS *(illustrative)* | `U1A22` timestamp skew, `U1A23` frame CRC/counter, `U1A24` gPTP holdover timeout, `U1A25` external disturbance sustained; DID `0xF1C1` frame status via `0x22`; routine `0x31` capture-latency verify |

---
