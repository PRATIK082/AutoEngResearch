# SWC-HADA-FUSION

**Parent ECU:** `HPC-ADAS`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

### 6.2 `SWC-HADA-FUSION` — gPTP-Aligned Perception, DDS Sensor Fusion & SOTIF Monitor

**Allocation & partition:** AUTOSAR AP adaptive application in isolated ASIL-D(D) / ASIL-B(D) fusion VM (PSE51) · **ASIL / SEC** *(illustrative)*: ASIL-D(D) / ASIL-B(D) *(illustrative)* · **Primary requirements:** `REQ-HADA-FR-001`, `REQ-HADA-PERF-001`, `REQ-HADA-SF-003`, `REQ-HADA-IF-004` · **Domain SWC ancestors:** `SWC-HPC-ADS-SUP`, `ECU-AD-SF`

Ingests ingress-timestamped GMSL2 camera, radar, LiDAR and ultrasonic feeds over dual-domain TSN, validates time-integrity skew against the IWF-selected gPTP domain, performs ODD-bounded DDS fusion and publishes time-coherent object and occupancy models to planning. Monitors SOTIF sensor degradation and unknown-unsafe scenarios per ISO 21448:2022.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAM["GMSL2 camera frames with ingress timestamp"]
    RAD["Radar and LiDAR point clouds"]
    TSN["Dual-domain gPTP and IWF quality"]
    ODD["HD map and ODD limits"]
    SEC["MACsec and E2E status"]
  end
  subgraph SWC["SWC-HADA-FUSION AP PSE51 fusion VM"]
    TI["Time-integrity skew check"]
    E2E["E2E and MACsec verify"]
    CAL["Sensor calibration and extrinsic check"]
    ALN["Spatial and temporal alignment"]
    FUS["DDS fusion and track manager"]
    SOT["SOTIF ODD monitor"]
    DEMR["Dem and EDR reporter"]
  end
  subgraph OUT["Downstream ports"]
    OBJ["DDS fused object and occupancy topics"]
    TIME["Time-integrity and fusion quality status"]
    SOTIF["SOTIF degradation and hazard signals"]
    DEM["Dem and EDR events"]
  end
  CAM --> TI
  RAD --> TI
  TSN --> TI
  SEC --> E2E
  TI -->|"Valid time"| ALN
  TI -->|"High skew"| SOT
  E2E --> CAL
  CAL --> ALN
  ALN --> FUS
  ODD --> SOT
  FUS --> OBJ
  FUS --> TIME
  SOT --> SOTIF
  SOT --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HADA-FR-001`, `REQ-HADA-PERF-001`, `REQ-HADA-IF-004`.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive camera radar or LiDAR frame with ingress timestamp"] --> N1{MACsec SecOC and E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Reject frame, mark timebase untrusted and degrade fusion confidence"]
  N1 -->|Yes| N2{Dual-domain gPTP time-integrity skew within threshold}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Sensor calibration and ODD confidence within limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit unsynchronised fusion publication and ODD-exceeded planning"]
  N3 -->|Yes| ACT["Execute DDS fused object and occupancy topic with StbM timestamp"]
  SAFE --> DEM["Report Dem DFC `U10D3-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* A high-skew or unauthenticated frame is rejected before fusion; if both time domains fail, fusion is inhibited and planning requests MRM via `SWC-HADA-PLN-CTRL` (`REQ-HADA-PERF-001`, `REQ-HADA-SF-003`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "HPC-ADAS secondary domain"
  participant IWF as "IWF and time-integrity check"
  participant FUS as "SWC-HADA-FUSION"
  participant SEN as "Camera radar LiDAR front ends"
  participant PLN as "SWC-HADA-PLN-CTRL"
  participant DEM as "Dem and EDR"
  GM1->IWF: Primary domain Sync Follow_Up Announce
  GM2->IWF: Secondary domain Announce and drift TLV
  IWF->>IWF: Select trusted domain and reject high skew
  SEN->FUS: Ingress-timestamped sensor frames with E2E and MACsec
  IWF->FUS: Trusted StbM timebase and quality flag
  FUS->>FUS: Spatial temporal alignment and DDS fusion
  alt Timebase invalid or sensor disagreement
  FUS->PLN: Publish fusion-invalid and MRM request
  FUS->DEM: Latch timebase or SOTIF DFC and EDR snapshot
  else Timebase and sensors valid
  FUS->PLN: Publish DDS fused objects with StbM timestamp
  end
```

*Sequence basis:* `UC-HADA-002`, `UC-HADA-006`, ISO 21448:2022.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> TIME_CHECK: Sensor front ends and dual-domain client started
  TIME_CHECK --> ACTIVE: Trusted time domain and calibration valid
  ACTIVE --> DEGRADED: Single-sensor loss or reduced ODD confidence
  ACTIVE --> INHIBITED: Both time domains invalid or high skew
  DEGRADED --> ACTIVE: Sensor recovery and confidence restored
  INHIBITED --> TIME_CHECK: Trusted domain restored and skew within threshold
  ACTIVE --> SLEEP: Park sleep and sensor power-down
```

| Aspect | Specification |
|---|---|
| Inputs | Ingress-timestamped GMSL2 camera, radar, LiDAR and ultrasonic streams; dual-domain 802.1AS and IWF quality; MACsec/SecOC/E2E status; HD map and ODD limits |
| Outputs | DDS fused object/occupancy topics with StbM timestamps; fusion quality and time-integrity status; SOTIF degradation signals; Dem/EDR events |
| Scheduling / WCET | 20-100 ms fusion frame deadline *(illustrative)*; DDS QoS deadline and lifespan enforced; WCET budget allocated per partition manifest |
| Calibration *(illustrative)* | `TimeSkewRejectNs`, `FusionDeadlineMs` = 50 *(illustrative)*, `SensorTimeoutMs`, `OddConfidenceMin`, `TrackDropThreshold` *(all illustrative)* |
| Failure modes | GMSL2 link loss, LiDAR packet corruption, sensor extrinsic drift, dual-domain gPTP skew, GNSS spoof, DDS participant liveness loss, SOTIF unknown-unsafe scenario |
| Safe state | Reject unsynchronised or corrupted frames, degrade fusion confidence, inhibit ODD-exceeded planning and request MRM |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D3-68` (timebase or fusion invalid), `U10D4-87` (sensor link loss), `U10D5-68` (SOTIF degradation); `0x22` DID `0xF1D2` timebase status, `0x31` RID sensor time-sync self-test *(illustrative)* |
