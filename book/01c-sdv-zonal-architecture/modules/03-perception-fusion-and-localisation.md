# MOD-03 — Perception, Fusion and Localisation

**Level:** SYS.1 / SYS.2 / SWE.1 / SWE.2 / SWE.3  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [module-application-catalogue.md](../module-application-catalogue.md)  
**Anchors:** [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [level-chain.md](../level-chain.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md)  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

---

## 1. Scope and requirement trace

MOD-03 derives the sensor-to-perception chain of `HPC-ADAS` and `HPC-COCKPIT`: time-synchronised sensor ingestion and calibration (`APP-03-01`), multi-sensor object fusion and occupancy grid (`APP-03-02`), ego-localisation/map matching/sensor-health supervision (`APP-03-03`), and driver monitoring/in-cabin perception (`APP-03-04`). It realises `DOM-SDV-001`, `DOM-SDV-003`, `SYS2-SDV-002`, `NFR-SDV-001`, `NFR-SDV-002`, `IF-SDV-004`, `SF-SDV-001`/`SF-SDV-002`, `HWE-SDV-003` and `SEC-SDV-002`.

The governing placement decision is **G3** (cross-zone fusion, high-compute inference, map matching) with **G4** wherever an independent safety island or edge ECU (`ECU-SY-SAFE`, `ECU-AD-CA`, `ECU-CH-CA`, `ECU-CH-ESC`) supervises perception output; **G2** applies to sensor front-ends physically terminating at `ZCU-FL/FR/RL/RR`. All perception outputs consumed by ASIL-D planning carry E2E protection, sequence counters and explicit quality/confidence flags; a missing or implausible perception signal must never be interpreted as a free road. All numeric thresholds, grid sizes, latencies and confidence values below are *(illustrative)* or *(assumption)* pending OEM ODD definition, HARA/TARA and sensor-supplier calibration.

## 2. Cross-cutting scenario path map

| Cross-cutting scenario | Concrete path through MOD-03 applications |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | `APP-03-01` sensor warm-up, exposure/calibration validation and gPTP lock; `APP-03-03` GNSS cold start and map load; `APP-03-02` ADS inhibited until minimum sensor set ready; `APP-03-04` IR-camera warm-up and driver-presence initialization |
| Fail-silent / limp-home / minimum-risk manoeuvre | `APP-03-02` confidence collapse or sensor divergence triggers `FUSION_FAULT_SAFE_STOP` and MRM request; `APP-03-03` localisation covariance breach triggers `ODD_EXIT_MRM`; `APP-03-04` driver unavailability escalates to ADS disengage/MRM |
| Zone failover and central HPC degradation | `APP-03-01` loss of `ZCU-FL`-attached front camera/radar prompts sensor-set reconfiguration and degraded quality; `APP-03-02` radar-only fallback and independent `ECU-AD-CA`/`ECU-CH-CA` cross-check; `APP-03-03` dead-reckoning on wheel-speed loss; `APP-03-04` continues on `HPC-COCKPIT` independently of `HPC-CENTRAL` |
| OTA campaign, A/B slot switch and rollback | `APP-03-01` calibration/Intrinsic-extrinsic parameter version bound to A/B slot; `APP-03-02` fusion model and `APP-03-03` HD map slot consistency check; `APP-03-04` DMS model version gating; rollback restores the last verified calibration and map set before ADS enable |
| Cyber incident, secure diagnostic unlock and key rotation | `APP-03-01` MACsec on 1000BASE-T1 sensor streams, GMSL2 CRC and SecOC freshness reject spoofed frames; `APP-03-02` cross-modal plausibility detects single-sensor injection; `APP-03-03` GNSS spoofing/jamming detection via IMU and wheel-odometry consistency; `APP-03-04` on-device inference with privacy boundary and authenticated calibration writes |
| Thermal derate and energy/torque arbitration | `APP-03-01` sensor heating/thermal derate and exposure control; `APP-03-02` `HPC-ADAS` DVFS/compute-budget arbitration under thermal limit; `APP-03-04` `HPC-COCKPIT` GPU/NPU partition budget shared with cluster/HMI |

**Handoff contracts to peer modules and backbone services:**

- **Power modes:** `APP-02-01` `PowerMode` from `HPC-CENTRAL` gates perception streaming (`ACTIVE` enables `APP-03-01`/`APP-03-02`/`APP-03-03` ADS availability; `PARK` retains only `ECU-AD-SVC` surround-view and `APP-03-04` cabin presence), while `APP-01-03` LV shed controls sensor eFuse power and `ECU-SY-SAFE` retains the independent perception-degradation gate.
- **OTA / rollback:** `ECU-SY-OTA` and `APP-07-01`/`APP-07-03` bind sensor calibration, fusion model, HD map and DMS model to one signed A/B slot per HPC; `APP-03-01`/`APP-03-02`/`APP-03-03`/`APP-03-04` withhold ADS and DMS eligibility until slot, calibration and map-signature consistency is verified.
- **Diagnostics routing:** `ECU-SY-DCM` servers in `HPC-ADAS`/`HPC-COCKPIT` and `ZCU-*` route UDS `0x19`/`0x22`/`0x2D`/`0x2E`/`0x31` through `ECU-NW-DIAG` DoIP, confirm faults in `ECU-SY-DEM` and forward conflict/integrity freeze frames to `ECU-SY-EDR` and `ECU-SY-VHM` (no raw video or biometric export).
- **Security:** `APP-09-02` supplies MACsec/SecOC keys and signed-calibration verification via `ECU-SY-HSM`/`ECU-SY-PKI`; `APP-03-01`..`APP-03-04` quarantine spoofed frames, GNSS anomalies and forged `DriverAvailability` messages to `ECU-SY-SEC` and `APP-09-04`.
- **Thermal / failover:** `APP-02-04` thermal budget and `APP-02-02` torque/charge derate interact with `HPC-ADAS` DVFS so perception stays inside its E2E deadline; on `ZCU-FL`/`HPC-CENTRAL` loss, sensor-set reconfiguration and dead-reckoning degrade ODD while `ECU-CH-CA`/`ECU-SY-SAFE` keep the AEB path independent of fusion DDS.

---

## 3. APP-03-01 — Camera/radar/LiDAR ingestion, time sync and calibration

**Host / gate:** `HPC-ADAS` ingestion pipeline (**G3**) with zonal sensor power/deserializer front-ends at `ZCU-FL/FR/RL/RR` (**G2**) and `ECU-SY-SAFE` safety supervision (**G4**). **Gate boundary:** `ECU-AD-LID` (G3+G4+G5) and `ECU-AD-NV` (G3+G5) are `HPC-ADAS`-hosted per [ecu-master-catalogue.md](../ecu-master-catalogue.md) and [zonal-allocation-matrix.md](../zonal-allocation-matrix.md); `ZCU-FR` supplies only their sensor power/eFuse and link-health telemetry, not G2 compute hosting.  
**Canonical ID anchors:** `HPC-ADAS`, `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-NV`, `ECU-AD-SVC`, `ECU-AD-USS`, `ECU-NW-TSYNC`, `ECU-NW-SW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-AD-SF`, `ECU-SY-SAFE`, `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-NW-DIAG`, `ECU-SY-SEC`.

### 3.1 Architecture

```mermaid
flowchart LR
  subgraph SENSORS["Physical sensor modules"]
    CAMF["ECU-AD-CAM-F front camera GMSL2"]
    CAMR["ECU-AD-CAM-R side and rear cameras GMSL2"]
    RAD["ECU-AD-FR front and corner radar"]
    LID["ECU-AD-LID LiDAR point cloud"]
    NV["ECU-AD-NV thermal night vision"]
    USS["ECU-AD-USS ultrasonic array"]
    SVC["ECU-AD-SVC surround view cameras"]
  end
  subgraph ZONE["Zone front end AUTOSAR CP"]
    ZFL["ZCU-FL deserializer and sensor power"]
    ZFR["ZCU-FR deserializer and sensor power"]
    ZRL["ZCU-RL deserializer and sensor power"]
    ZRR["ZCU-RR deserializer and sensor power"]
  end
  subgraph FABRIC["TSN backbone and time"]
    SW["ECU-NW-SW 10GBASE-T1 TSN and VLANs"]
    TSYNC["ECU-NW-TSYNC gPTP grandmaster"]
  end
  subgraph INGEST["HPC-ADAS AUTOSAR AP ingestion partition"]
    PTP["Hardware timestamp and trigger strobe"]
    DEC["Decode rectify undistort and point cloud format"]
    CAL["Intrinsic extrinsic calibration and health"]
    E2E["E2E SecOC MACsec and freshness gate"]
    PUB["DDS topic publisher with quality flags"]
  end
  CAMF --> ZFL
  CAMR --> ZRL
  RAD --> ZFL
  USS --> ZRR
  SVC --> ZRR
  LID -- "10000BASE-T1 with MACsec G3 direct to HPC-ADAS" --> SW
  NV -- "1000BASE-T1 with MACsec G3 direct to HPC-ADAS" --> SW
  ZFR -- "eFuse sensor power and link health only" --> LID
  ZFR -- "eFuse sensor power and link health only" --> NV
  ZFL -- "1000BASE-T1 with MACsec" --> SW
  ZFR -- "1000BASE-T1 with MACsec" --> SW
  ZRL -- "1000BASE-T1 with MACsec" --> SW
  ZRR -- "1000BASE-T1 with MACsec" --> SW
  TSYNC -- "IEEE 802.1AS gPTP and 1 PPS" --> SW
  SW --> PTP
  PTP --> E2E
  E2E --> DEC
  DEC --> CAL
  CAL --> PUB
  PUB -- "DDS SensorFrame and SensorHealth" --> FUS["ECU-AD-SF and APP-03-02"]
  CAL -- "Calibration fault" --> SAFE["ECU-SY-SAFE and ECU-SY-DEM"]
```

### 3.2 Decision and fail-safe flow

```mermaid
flowchart TD
  FRAME["Sensor frame and hardware timestamp received"] --> SYNC{"gPTP locked and timestamp skew within 100 us illustrative"}
  SYNC -- "No" --> DROPT["Drop frame flag DEGRADED_TIMING and report Dem"]
  SYNC -- "Yes" --> AUTH{"MACsec SecOC GMSL CRC and counter valid"}
  AUTH -- "No" --> QUAR["Quarantine source and raise security event"]
  QUAR --> RECFG["Remove source from active sensor set"]
  AUTH -- "Yes" --> CAL{"Calibration ID matches active A/B slot and valid"}
  CAL -- "No" --> CALINH["Inhibit dependent ADS function and request recalibration"]
  CAL -- "Yes" --> HEALTH{"Exposure saturation blockage and temperature OK"}
  HEALTH -- "No" --> DEGRADE["Publish quality DEGRADED and thermal or blockage flag"]
  HEALTH -- "Yes" --> STREAM["Publish time aligned DDS frame with sequence counter"]
  DROPT --> RECFG
  DEGRADE --> RECFG
  RECFG --> CHECK{"Minimum sensor set for ODD still available"}
  CHECK -- "No" --> FAIL["Fail silent stop publishing tracks and request MRM via safety channel"]
  CHECK -- "Yes" --> STREAM
  CALINH --> FAIL
```

### 3.3 Sequence — time-synchronised ingestion with front-camera loss

```mermaid
sequenceDiagram
  participant TSYNC as ECU-NW-TSYNC
  participant CAM as ECU-AD-CAM-F
  participant ZFL as ZCU-FL
  participant SW as ECU-NW-SW TSN
  participant ADAS as HPC-ADAS ingestion
  participant FUS as ECU-AD-SF fusion
  participant SAFE as ECU-SY-SAFE
  TSYNC-->>SW: gPTP Sync and Follow Up grandmaster time
  SW-->>ZFL: gPTP slave sync and camera trigger strobe
  ZFL->>CAM: GMSL2 trigger with frame index
  CAM->>ZFL: Image frame with GMSL2 CRC and sensor temperature
  ZFL->>SW: 1000BASE-T1 frame with MACsec and E2E counter
  SW->>ADAS: Time stamped frame via TSN gate schedule
  ADAS->>ADAS: Verify calibration ID skew less than 100 us illustrative
  ADAS->>FUS: DDS CameraFrame quality OK with gPTP stamp
  CAM--xZFL: GMSL2 link loss three frames illustrative
  ZFL->>ADAS: SensorHealth CAM_F INVALID and link fault
  ADAS->>FUS: DDS SensorHealth degrade active sensor set
  ADAS->>SAFE: Perception degradation flag and Dem event
  FUS-->>ADAS: Minimum sensor set check for current ODD
```

### 3.4 State table — ingestion and calibration states

| State | Entry condition | Published behaviour | Recovery / exit |
|---|---|---|---|
| `INIT` | `HPC-ADAS` boot or sensor power-up | No DDS frames, `SensorHealth NOT_READY` | gPTP locked and calibration verified |
| `SYNCHRONISING` | gPTP offset outside *(illustrative: 100 us)* | Frames timestamped but withheld from fusion | 10 consecutive in-sync frames *(illustrative)* |
| `CALIBRATING` | Cold start, windshield service or slot switch | Intrinsic/extrinsic load and projection check | Calibration CRC and version match active slot |
| `STREAMING` | Auth, sync, calibration and health pass | DDS frames with E2E counter and quality `OK` | Any health, timing or auth fault |
| `DEGRADED_TIMING` | Timestamp skew or dropped frames | Frames with `DEGRADED` flag or dropped | Sync error below threshold for debounce |
| `SENSOR_FAULT` | GMSL2 link loss, blockage, thermal shutdown | `INVALID`, source removed from sensor set | Hardware link restored and self-test pass |
| `SECURITY_QUARANTINE` | MACsec/SecOC/GMSL CRC failure | Source isolated and `ECU-SY-SEC` alerted | Key resync and authenticated re-init |

### 3.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** hardware trigger/strobe from `ZCU-*` and gPTP schedule, sensor power-on, calibration load on boot or slot switch, exposure/thermal control loop, link-state interrupt.
- **Inhibit conditions:** gPTP unlocked, timestamp skew > 100 us *(illustrative)*, calibration ID/slot mismatch, MACsec or SecOC freshness failure, camera condensation/blockage, LiDAR window contamination, sensor overtemperature.
- **Fallback / degradation:** drop mis-timed frames, flag `DEGRADED` and remove the source from the active sensor set, reconfigure fusion to remaining modalities; if minimum ODD sensor set is lost, stop publishing tracks (`fail-silent`) and raise the degradation flag toward `APP-03-02`/`APP-03-03` and `ECU-SY-SAFE`.
- **DTC / UDS:** illustrative DTCs `0xA101` camera GMSL2 link loss, `0xA102` gPTP timestamp skew or sync loss, `0xA103` calibration data invalid or slot mismatch, `0xA104` sensor thermal derate or blockage, `0xA105` MACsec or SecOC authentication failure. Freeze frame records sensor ID, timestamp delta, temperature, calibration CRC and frame counter; UDS `0x19`/`0x22` served by `ECU-SY-DCM` and routed through `ECU-NW-DIAG` DoIP gateway, `0x31` calibration projection and link self-test, `0x2D`/`0x2E` calibration write only under `0x27` unlock with `ECU-SY-HSM` signature verification.

### 3.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Camera video, radar objects, LiDAR points, USS distances | GMSL2/FPD-Link, CAN FD, 100/1000BASE-T1, LIN 2.2A | Camera 30 fps *(illustrative)*, radar 20–50 ms *(illustrative)* |
| In | Common timebase and trigger | IEEE 802.1AS gPTP, 1 PPS, TSN 802.1Qbv gates | Sync <= 1 us *(illustrative, `NFR-SDV-002`)* |
| Out | `SensorFrame`, `SensorHealth` | DDS over 10GBASE-T1 TSN, E2E sequence counters, MACsec | Publish <= 10 ms after capture *(illustrative)* |
| Out | Sensor degradation flags | CAN FD to `ECU-SY-SAFE`, Dem events to `ECU-SY-DEM` | Event-driven, ASIL-B/D supervision |
| Diagnostic | Calibration and link test | UDS ISO 14229, DoIP ISO 13400, signed calibration blobs | `0x27` unlock + HSM signature check |

### 3.7 Cross-cutting paths

- **Cold start:** gPTP grandmaster election and sensor warm-up precede DDS streaming; ADS remains unavailable until calibrated minimum sensor set is healthy.
- **Zone failover:** `ECU-AD-CAM-F` and `ECU-AD-FR` terminate at `ZCU-FL`, so `ZCU-FL` loss removes front camera and corner radar until peer power/recovery; fusion degrades per `APP-03-02` instead of trusting frozen frames.
- **OTA rollback:** calibration bundle, sensor firmware and HPC A/B slot form one signed dependency set; rollback reverts all three together to prevent projection-geometric mismatch.
- **Cyber incident:** MACsec on zone-to-HPC links and GMSL2 CRC plus counter catch frame injection; repeated auth errors trigger `SECURITY_QUARANTINE` and IDS reporting via `ECU-SY-SEC`.

---

## 4. APP-03-02 — Multi-sensor object fusion and occupancy grid

**Host / gate:** `HPC-ADAS` ASIL-D fusion partition (`ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-ADS`); **G3** for cross-modal compute with **G4** shared safety cross-check via `ECU-AD-CA` / `ECU-CH-CA` and `ECU-SY-SAFE`.  
**Canonical ID anchors:** `ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-ADS`, `ECU-AD-RC`, `ECU-AD-BSM`, `ECU-AD-PA`, `ECU-AD-CA`, `ECU-CH-CA`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-AD-V2X`, `HPC-ADAS`, `ZCU-FL`, `ECU-NW-DIAG`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-SEC`.

### 4.1 Architecture

```mermaid
flowchart LR
  subgraph INPUT["Time aligned DDS sensor topics"]
    CAM["Camera detections boxes lanes traffic lights"]
    RAD["Radar objects range range rate RCS"]
    LID["LiDAR clusters and ground plane"]
    USS["Ultrasonic near field"]
    V2X["ECU-AD-V2X cooperative perception"]
  end
  subgraph AP["HPC-ADAS AUTOSAR AP ASIL-D partition"]
    SYNC["Time alignment and sensor health gate"]
    ASSOC["Track association and gating"]
    FILT["Multi modal track state estimation"]
    GRID["Occupancy grid and free space"]
    CONF["Confidence fusion and conflict detection"]
    E2E["E2E and DDS QoS publisher"]
    MON["Safety element monitoring and independent checker"]
  end
  subgraph OUT["Consumers"]
    PLN["ECU-AD-PLN planning"]
    CTRL["ECU-AD-CTRL and APP-04-02 MRM"]
    SAFE["ECU-CH-CA and ECU-SY-SAFE"]
    EDR["ECU-SY-EDR"]
  end
  CAM --> SYNC
  RAD --> SYNC
  LID --> SYNC
  USS --> SYNC
  V2X --> SYNC
  SYNC --> ASSOC
  ASSOC --> FILT
  FILT --> GRID
  GRID --> CONF
  CONF --> E2E
  E2E -- "DDS FusedObjectList and OccupancyGrid" --> PLN
  E2E -- "DDS PerceptionStatus" --> CTRL
  MON -- "Independent cross check" --> CONF
  MON -- "Safety degradation or safe stop" --> SAFE
  CONF -- "Perception conflict event" --> EDR
```

### 4.2 Decision and fail-safe flow

```mermaid
flowchart TD
  START["Fusion cycle 50 ms illustrative"] --> SET{"Active sensor set meets ODD minimum"}
  SET -- "No" --> RADONLY{"Radar available with or without camera"}
  RADONLY -- "Yes" --> DEG["Radar dominant fallback with lowered confidence and speed cap"]
  RADONLY -- "No" --> SSTOP["Perception fail silent request MRM via ECU-AD-CTRL and ECU-SY-SAFE"]
  SET -- "Yes" --> ASSOC["Associate detections to tracks within gating ellipse"]
  ASSOC --> VOTE{"Sensor agreement on position and velocity within threshold illustrative"}
  VOTE -- "Conflict" --> CHECK{"Conflict resolvable by redundancy vote"}
  CHECK -- "No" --> QUAR["Flag suspect sensor degrade mode and log EDR"]
  CHECK -- "Yes" --> TRACK["Fuse weighted track with confidence"]
  VOTE -- "Agree" --> TRACK
  TRACK --> GRID["Update occupancy grid and drivable free space"]
  GRID --> COV{"Track confidence and grid coverage above ODD minimum"}
  COV -- "No" --> DEG
  COV -- "Yes" --> PUB["Publish FusedObjectList OccupancyGrid and PerceptionStatus"]
  DEG --> PUB
  SSTOP --> EDR["Latch EDR and Dem evidence"]
```

### 4.3 Sequence — sensor conflict detection and safe degradation

```mermaid
sequenceDiagram
  participant ING as APP-03-01 ingestion
  participant FUS as ECU-AD-SF fusion
  participant MON as Independent safety checker
  participant PLN as ECU-AD-PLN planning
  participant SAFE as ECU-SY-SAFE
  participant EDR as ECU-SY-EDR
  loop Every 50 ms illustrative
    ING->>FUS: DDS CameraFrame RadarObjectList LiDARClusters with stamps
    FUS->>FUS: Time align gating and track update
  end
  ING->>FUS: Camera object at 60 m versus radar object at 45 m illustrative
  FUS->>MON: Request independent plausibility vote
  MON-->>FUS: Camera confidence low radar and LiDAR agree with radar
  FUS->>FUS: Down weight camera and flag sensor conflict
  FUS->>PLN: DDS FusedObjectList with degraded confidence flag
  FUS->>SAFE: Perception degradation reported within 20 ms illustrative
  SAFE-->>PLN: Confirm reduced ODD speed cap request
  FUS->>EDR: Conflict snapshot with sensor IDs and raw object positions
  ING--xFUS: Radar and LiDAR both INVALID afterwards
  FUS->>SAFE: Minimum sensor set lost and fail silent MRM request
```

### 4.4 State machine

```mermaid
stateDiagram-v2
  [*] --> FUSION_INIT
  FUSION_INIT --> NOMINAL_FUSION: Minimum sensor set ready and time aligned
  NOMINAL_FUSION --> SENSOR_DEGRADED: Single sensor conflict or degraded quality
  SENSOR_DEGRADED --> NOMINAL_FUSION: Agreement restored for debounce window
  NOMINAL_FUSION --> RADAR_ONLY_FALLBACK: Camera and LiDAR unavailable
  SENSOR_DEGRADED --> RADAR_ONLY_FALLBACK: Remaining modalities reduced
  RADAR_ONLY_FALLBACK --> CONFIDENCE_LOW: Track confidence below ODD floor
  CONFIDENCE_LOW --> NOMINAL_FUSION: Sensor set and confidence recovered
  CONFIDENCE_LOW --> FUSION_FAULT_SAFE_STOP: Fail silent and MRM requested
  NOMINAL_FUSION --> FUSION_FAULT_SAFE_STOP: Safety checker disagreement or compute fault
  FUSION_FAULT_SAFE_STOP --> FUSION_INIT: Fault cleared and EDR reviewed
```

### 4.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** cyclic 50 ms fusion cycle *(illustrative)*, `SensorFrame`/`SensorHealth` DDS updates, V2X cooperative perception message, calibration/slot change, thermal/compute-budget event.
- **Inhibit conditions:** missing viable sensor set for active ODD, uncorrected timestamp skew, track confidence below floor, independent safety-checker disagreement, DDS QoS deadline miss *(illustrative: 3 cycles)*, invalid map/localisation covariance from `APP-03-03`.
- **Fallback / degradation:** down-weight conflicting sensor and publish degradation flag; radar-only fallback with reduced speed cap *(illustrative: 40 km/h)* and increased following distance; on fail-silent stop publishing objects and request MRM through `ECU-AD-CTRL` and `ECU-CH-CA`/`ECU-SY-SAFE` so braking and steering remain available on local edge ECUs.
- **DTC / UDS:** illustrative DTCs `0xA201` multi-sensor position conflict, `0xA202` minimum sensor set unavailable, `0xA203` occupancy grid coverage below limit, `0xA204` fusion cycle deadline overrun, `0xA205` independent safety checker disagreement. Freeze frame stores active sensor mask, per-track confidences, grid coverage and E2E counters; UDS `0x19`/`0x22` via `ECU-NW-DIAG` DoIP route, `0x31` fusion replay self-test with signed scenario data under `0x27` unlock.

### 4.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Camera detections, radar objects, LiDAR clusters, USS, V2X | DDS over 10GBASE-T1 TSN with E2E and QoS deadlines | 50 ms cycle *(illustrative)*, ASIL-D partition |
| In | Sensor health and quality flags | DDS `SensorHealth` from `APP-03-01` | Event + cyclic |
| Out | `FusedObjectList`, `OccupancyGrid`, `PerceptionStatus` | DDS with E2E, `ECU-AD-PLN` and `ECU-AD-CTRL` | <= 20 ms latency *(illustrative)* |
| Safety | Degradation and safe-stop request | CAN FD safety gateway to `ECU-CH-CA`/`ECU-SY-SAFE` | Independent of AP scheduling (`SF-SDV-002`) |
| Diagnostic | Conflict replay and fault memory | UDS ISO 14229, DoIP ISO 13400, `ECU-SY-EDR` snapshot | Authenticated read/routine control |

### 4.7 Cross-cutting paths

- **Cold start:** fusion stays `FUSION_INIT` until `APP-03-01` streams from the minimum calibrated sensor set; no object list is published with `NOT_READY` quality.
- **Zone failover / HPC degradation:** `ZCU-FL` loss removes front camera/radar and triggers `SENSOR_DEGRADED` or `RADAR_ONLY_FALLBACK`; independent `ECU-CH-CA` never depends on fusion DDS, preserving AEB path.
- **OTA rollback:** fusion model and calibration IDs are bound to `HPC-ADAS` A/B slot; rollback requires matching `APP-03-01` calibration and `APP-03-03` map slot before ADS release.
- **Cyber incident / thermal-energy arbitration:** a single spoofed sensor modality is outvoted by cross-modal geometric consistency and flagged to `ECU-SY-SEC`; under `HPC-ADAS` thermal limit, DVFS reduces grid resolution and perception rate within the E2E deadline budget, degrading ODD rather than missing deadlines.

---

## 5. APP-03-03 — Ego-localisation, map matching and sensor-health supervision

**Host / gate:** `HPC-ADAS` localisation partition; **G3** (GNSS/IMU/map matching, fleet sensor-health analytics) + **G4** (cross-check against `ECU-CH-ABS` wheel speed, `ECU-CH-EPS` steering angle and `ECU-SY-SAFE` supervision).  
**Canonical ID anchors:** `ECU-AD-MAP`, `ECU-IF-NAV`, `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-CH-ABS`, `ECU-CH-EPS`, `ECU-PT-VCU`, `ZCU-FL`, `ECU-NW-DIAG`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-SY-SEC`.

### 5.1 Architecture

```mermaid
flowchart LR
  subgraph INPUTS["Localisation and health inputs"]
    GNSS["GNSS RTK and ECU-IF-NAV positioning via SOME/IP from HPC-COCKPIT"]
    TSYNC["ECU-NW-TSYNC gPTP timebase"]
    IMU["IMU yaw rate and acceleration"]
    ODO["ECU-CH-ABS wheel speeds and ECU-CH-EPS steering"]
    VIO["Visual odometry from APP-03-01 and APP-03-02"]
    MAP["ECU-AD-MAP HD map lane topology"]
    HEALTH["SensorHealth from APP-03-01"]
  end
  subgraph LOC["HPC-ADAS AUTOSAR AP localisation partition"]
    PRED["Inertial and odometry dead reckoning"]
    FUSE["Extended Kalman or factor graph fusion"]
    MATCH["HD map matching and lane snapping"]
    COV["Covariance and integrity monitor"]
    SPOOF["GNSS spoof and jam plausibility detector"]
    SUP["Sensor health and ODD capability supervisor"]
  end
  subgraph OUT["Consumers"]
    PLN["ECU-AD-PLN planning"]
    SAFE["ECU-SY-SAFE and ECU-SY-EDR"]
    HPC["HPC-CENTRAL VHM health reporting"]
  end
  TSYNC -- "gPTP epoch and 1 PPS" --> PRED
  TSYNC -- "Sensor frame alignment" --> FUSE
  GNSS --> FUSE
  IMU --> PRED
  ODO --> PRED
  VIO --> FUSE
  MAP --> MATCH
  HEALTH --> SUP
  PRED --> FUSE
  FUSE --> COV
  COV --> SPOOF
  SPOOF --> MATCH
  MATCH --> COV
  COV -- "EgoPose and Covariance DDS" --> PLN
  SUP -- "ODD capability and sensor health" --> PLN
  COV -- "Localisation integrity fault" --> SAFE
  SUP -- "Health summary" --> HPC
```

### 5.2 Decision and fail-safe flow

```mermaid
flowchart TD
  START["Localisation cycle 20 ms illustrative"] --> SENSOR{"Wheel speed IMU and GNSS frames valid"}
  SENSOR -- "No" --> DR["Switch to visual odometry and IMU dead reckoning"]
  SENSOR -- "Yes" --> SPOOF{"GNSS position consistent with IMU wheel odom and map"}
  SPOOF -- "No" --> EXCL["Exclude GNSS flag possible spoof or jam and report security"]
  SPOOF -- "Yes" --> FUSE["Fuse GNSS IMU odom and visual odometry"]
  DR --> COV{"Position covariance below ODD threshold illustrative"}
  FUSE --> COV
  EXCL --> COV
  COV -- "No" --> MATCHCHK{"HD map version valid and lane match plausible"}
  COV -- "Yes" --> MATCH
  MATCHCHK -- "No" --> SENSORONLY["Sensor only localisation with reduced ODD"]
  MATCHCHK -- "Yes" --> MATCH["Map match lane snapping and route context"]
  MATCH --> SUP{"Sensor health supports active ODD"}
  SUP -- "No" --> DEG["Publish ODD capability degraded and inform planning"]
  SUP -- "Yes" --> PUB["Publish EgoPose Covariance LaneContext and HealthStatus"]
  COV -- "Severe or sustained" --> MRM["ODD exit and MRM request via ECU-SY-SAFE and EDR"]
  SENSORONLY --> DEG
  DEG --> PUB
```

### 5.3 Sequence — GNSS spoofing detection and dead-reckoning fallback

```mermaid
sequenceDiagram
  participant GNSS as ECU-IF-NAV GNSS RTK
  participant IMU as IMU and ECU-CH-ABS odom
  participant ADAS as HPC-ADAS localisation
  participant MAP as ECU-AD-MAP
  participant SUP as Sensor health supervisor
  participant PLN as ECU-AD-PLN
  participant SAFE as ECU-SY-SAFE
  participant SEC as ECU-SY-SEC
  loop Every 20 ms illustrative
    GNSS->>ADAS: Position velocity and RTK quality with gPTP stamp
    IMU->>ADAS: Wheel speed and inertial measurement
    ADAS->>ADAS: Compute innovation against predicted pose
  end
  GNSS->>ADAS: Sudden lateral jump 15 m illustrative while IMU steady
  ADAS->>ADAS: GNSS spoof plausibility check fails
  ADAS->>SEC: GNSS anomaly event with raw position and covariance
  ADAS->>MAP: Request map lane match from dead reckoning pose
  MAP-->>ADAS: Lane context with reduced confidence
  ADAS->>SUP: Evaluate remaining sensor health for ODD
  SUP-->>ADAS: Camera and LiDAR healthy radar valid
  ADAS->>PLN: DDS EgoPose with quality DEGRADED and covariance increased
  ADAS->>SAFE: Localisation integrity degraded flag
  ADAS->>SAFE: If covariance exceeds ODD floor request ODD exit and MRM
```

### 5.4 State machine

```mermaid
stateDiagram-v2
  [*] --> LOCALISATION_INIT
  LOCALISATION_INIT --> GNSS_RTK_LOCK: Calibration loaded and RTK fix valid
  LOCALISATION_INIT --> DEAD_RECKONING: GNSS unavailable at cold start
  DEAD_RECKONING --> GNSS_RTK_LOCK: GNSS plausibility restored
  GNSS_RTK_LOCK --> MAP_MATCHED: HD map version valid and lane snapped
  MAP_MATCHED --> LOCALISATION_DEGRADED: Covariance rise or GNSS excluded
  DEAD_RECKONING --> LOCALISATION_DEGRADED: Drift beyond confidence budget
  LOCALISATION_DEGRADED --> MAP_MATCHED: Integrity metrics recovered
  LOCALISATION_DEGRADED --> ODD_EXIT_MRM: Covariance exceeds ODD floor
  MAP_MATCHED --> SENSOR_HEALTH_FAULT: Minimum sensor health lost
  ODD_EXIT_MRM --> LOCALISATION_INIT: Hazard cleared and integrity revalidated
  SENSOR_HEALTH_FAULT --> ODD_EXIT_MRM: Dependent ADS feature unavailable
```

### 5.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** 20 ms localisation cycle *(illustrative)*, GNSS/RTK fix update, IMU/wheel-speed/steering updates, HD map tile load, `SensorHealth` change, calibration or A/B slot switch.
- **Inhibit conditions:** HD map slot mismatch or expired map signature, GNSS innovation beyond plausibility gate *(illustrative: 15 m jump)*, covariance above ODD floor *(illustrative: 0.3 m lateral 2 sigma)*, wheel-speed or IMU failure, sensor health below minimum set.
- **Fallback / degradation:** exclude GNSS and continue on IMU + wheel odometry + visual odometry; drop HD map matching if lane snap is implausible and use sensor-only pose; reduce ODD/request MRM if covariance breaches floor; `ECU-SY-SAFE` receives integrity flag independently of DDS.
- **DTC / UDS:** illustrative DTCs `0xA301` GNSS spoof or jam plausibility fault, `0xA302` wheel-speed or IMU signal loss, `0xA303` HD map version mismatch or signature invalid, `0xA304` localisation covariance above ODD limit, `0xA305` sensor health below minimum set. Freeze frame stores pose, covariance, GNSS innovation, sensor health mask and map version; UDS `0x19`/`0x22` served by `ECU-SY-DCM` via `ECU-NW-DIAG` DoIP route, `0x31` map-match and integrity self-test under `0x27` unlock.

### 5.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | GNSS position, RTK correction, heading | SOME/IP from `ECU-IF-NAV`, GNSS receiver interface | 10–100 ms *(illustrative)*, ASIL-B |
| In | Wheel speed, steering angle, yaw rate | CAN FD E2E from `ECU-CH-ABS`, `ECU-CH-EPS`, IMU | 5–10 ms *(illustrative)*, ASIL-D |
| In | HD map tiles and lane topology | SOME/IP + signed map packages via `ECU-AD-MAP` | Load on route/slot change, SEC |
| Out | `EgoPose`, `Covariance`, `LaneContext`, `ODDCapability` | DDS over TSN with E2E to `ECU-AD-PLN` and `ECU-AD-SF` | 20 ms *(illustrative)* |
| Out | Integrity and health events | CAN FD to `ECU-SY-SAFE`, Dem to `ECU-SY-DEM`, EDR | Event-driven, ASIL-D / SEC |

### 5.7 Cross-cutting paths

- **Cold start:** GNSS cold start and map loading take seconds *(assumption)*; ADS stays inhibited until `GNSS_RTK_LOCK` or validated `DEAD_RECKONING` with acceptable covariance.
- **Zone failover:** wheel-speed and steering channels are safety-island/edge ECUs, not ZCU-mediated; `ZCU-FL` loss affects front camera/radar health in `SUP`, causing ODD capability reduction rather than blind localisation.
- **OTA rollback:** HD map version is checked against `HPC-ADAS` A/B slot and signature (`SEC-SDV-001`); rollback reverts map and localisation calibration together.
- **Cyber incident:** GNSS spoofing/jamming is detected by IMU/odometry/camera cross-check and reported to `ECU-SY-SEC`; map package signature failure blocks loading.
- **Thermal/energy arbitration:** under thermal load, localisation keeps its 20 ms *(illustrative)* safety-relevant cycle while non-safety map lookahead and health telemetry to `HPC-CENTRAL` are deferred.

---

## 6. APP-03-04 — Driver monitoring and in-cabin perception

**Host / gate:** `HPC-COCKPIT` ASIL-B / QM partitioned NPU and vision pipeline; **G3** (in-cabin vision inference and HMI integration) with **G4** safety handover to `HPC-ADAS`/`ECU-SY-SAFE` for driver-availability state and **G5** boundary where certified occupant-classification algorithms remain in `ECU-CH-SRS`.  
**Canonical ID anchors:** `ECU-AD-DMS`, `HPC-COCKPIT`, `ECU-IF-CDC`, `ECU-IF-GEST`, `ECU-IF-MIC`, `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP`, `ZCU-FL`, `HPC-ADAS`, `HPC-CENTRAL`, `ECU-CH-EPS`, `ECU-CH-SRS`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-NW-DIAG`.

### 6.1 Architecture

```mermaid
flowchart LR
  subgraph CABIN["Cabin sensing"]
    IR["IR driver camera and near infrared illuminator"]
    GEST["ECU-IF-GEST gesture sensor"]
    MIC["ECU-IF-MIC cabin microphone array"]
    OCC["Seat occupancy and belt sensors via ZCU-FL"]
    SRS["ECU-CH-SRS occupant classification"]
  end
  subgraph COCKPIT["HPC-COCKPIT hypervisor partitions"]
    VIZ["Vision front end face gaze eyelid and head pose"]
    NPU["NPU attention and drowsiness inference"]
    PRIV["Privacy gate on device inference and redaction"]
    AVIL["DriverAvailability state machine"]
    HMI["ECU-IF-IC ECU-IF-CDC ECU-IF-HUD and ECU-IF-DISP warnings"]
    GESTV["Gesture and voice fusion"]
  end
  subgraph SAFETY["Safety and ADS consumers"]
    ADS["HPC-ADAS takeover and disengage logic"]
    SAFE["ECU-SY-SAFE and ECU-SY-EDR"]
    HPC["HPC-CENTRAL VHM health report"]
  end
  IR -- "GMSL or USB video on ZCU-FL trunk" --> VIZ
  GEST --> GESTV
  MIC --> GESTV
  OCC -- "LIN and CAN FD" --> SRS
  SRS -- "Certified occupant class" --> SAFE
  VIZ --> NPU
  NPU --> PRIV
  PRIV --> AVIL
  AVIL -- "SOME/IP DriverAvailability and DDS safety flag" --> ADS
  AVIL --> HMI
  AVIL -- "DMS fault or takeover event" --> SAFE
  GESTV --> HMI
  AVIL -- "Health summary no raw video" --> HPC
```

### 6.2 Decision and fail-safe flow

```mermaid
flowchart TD
  FRAME["Cabin IR frame and health check"] --> OK{"Camera exposure calibration and privacy gate valid"}
  OK -- "No" --> DFAULT["DMS unavailable publish INVALID and inhibit automated driving eligibility"]
  OK -- "Yes" --> INFER["Gaze head pose eyelid closure and hands on inference"]
  INFER --> ATT{"Driver attentive and eyes on road"}
  ATT -- "Yes" --> AVAIL["Publish DRIVER_ATTENTIVE"]
  ATT -- "No" --> WARN{"Drowsiness or eyes off threshold exceeded illustrative"}
  WARN -- "Yes" --> HMIW["Escalate HMI visual audible and haptic warning"]
  WARN -- "No" --> AVAIL
  HMIW --> RESP{"Driver response detected within takeover budget illustrative"}
  RESP -- "Yes" --> AVAIL
  RESP -- "No" --> TAKE["Publish TAKEOVER_REQUEST to HPC-ADAS"]
  TAKE --> CONF{"Driver re engaged"}
  CONF -- "Yes" --> AVAIL
  CONF -- "No" --> MRM["Driver unavailable request ADS disengage or MRM via ECU-SY-SAFE and EDR"]
  DFAULT --> SAFE_INH["Inhibit L3 availability and require driver supervision"]
```

### 6.3 Sequence — drowsiness escalation and ADS disengagement

```mermaid
sequenceDiagram
  participant IR as IR cabin camera
  participant DMS as ECU-AD-DMS on HPC-COCKPIT
  participant HMI as ECU-IF-IC HUD and DISP
  participant ADS as HPC-ADAS
  participant SAFE as ECU-SY-SAFE
  participant EDR as ECU-SY-EDR
  loop Every 100 ms illustrative
    IR->>DMS: IR frame with timestamp and illuminator status
    DMS->>DMS: Gaze head pose and PERCLOS inference on device
  end
  DMS->>DMS: Eyes off path exceeds 2 s illustrative
  DMS->>HMI: SOME/IP DriverWarning level 1 visual
  DMS->>HMI: SOME/IP DriverWarning level 2 audible and seat haptic
  DMS->>ADS: SOME/IP and DDS DriverAvailability TAKEOVER_REQUEST
  ADS->>ADS: Start takeover countdown 10 s illustrative and prepare MRM
  ADS->>HMI: Request takeover display and steering wheel hands prompt
  DMS->>DMS: Driver gaze returns and hands detected
  DMS->>ADS: DriverAvailability ATTENTIVE confirmed
  ADS->>HMI: Cancel takeover and resume ADS
  alt Driver remains unresponsive
    ADS->>SAFE: Driver unavailable MRM request
    SAFE->>EDR: Latch driver unavailability and MRM evidence
  end
```

### 6.4 State table — driver availability states

| State | Entry condition | ADS / HMI action | Exit / recovery |
|---|---|---|---|
| `DMS_INIT` | Boot or camera warm-up | ADS eligibility unavailable, no warnings | Calibration valid and 5 clean frames *(illustrative)* |
| `DRIVER_ATTENTIVE` | Eyes on path, head pose valid, hands-on where required | ADS permitted within ODD, HMI normal | Attention metric threshold breach |
| `HANDS_ON_WARNING` | Hands-off torque threshold exceeded *(illustrative: 5 s)* | Visual then audible/haptic escalation | Driver hands-on detected or escalation |
| `TAKEOVER_REQUEST` | Drowsiness, gaze-off or L3 takeover demanded | ADS countdown and takeover HMI *(illustrative: 10 s)* | Driver re-engaged or timeout |
| `DRIVER_UNAVAILABLE_MRM` | Takeover timeout or confirmed incapacitation | ADS disengage/MRM request via `ECU-SY-SAFE`, EDR event | Safe stop and driver/service acknowledgement |
| `DMS_DEGRADED` | IR camera blocked, low light, calibration invalid or NPU fault | Inhibit automated mode eligibility, fallback to steering-torque hands-on detection | Camera and model health restored |
| `PRIVACY_RESTRICTED` | Privacy policy or regulatory mode forbids storage/export | On-device inference only, no raw frame or biometric template off HPC | Authorised mode change with consent and signed config |

### 6.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** cyclic IR camera inference *(illustrative: 10 fps, 100 ms state update)*, steering hands-on torque, seat occupancy/belt change, driver HMI acknowledgement, ADS takeover request, glass/illuminator temperature change.
- **Inhibit conditions:** IR camera blocked or saturated, NPU overload/deadline miss, calibration or model-slot mismatch, occupant-classification conflict with `ECU-CH-SRS`, privacy policy forbidding biometric export, unauthenticated state override.
- **Fallback / degradation:** on `DMS_DEGRADED` inhibit automated driving eligibility and fall back to steering-torque hands-on supervision where supported; if driver is unavailable, escalate to `HPC-ADAS` and `ECU-SY-SAFE` for MRM while cluster telltales and audible alert continue; `ECU-CH-SRS` occupant classification remains independent under G5.
- **DTC / UDS:** illustrative DTCs `0xA401` IR camera no signal or blocked, `0xA402` DMS inference deadline overrun, `0xA403` DMS calibration or model version mismatch, `0xA404` illuminator fault, `0xA405` driver availability message timeout to `HPC-ADAS`. Freeze frame stores attention state, PERCLOS value, illuminator current, ambient light and model CRC; UDS `0x19`/`0x22` served by `ECU-SY-DCM` via `ECU-NW-DIAG` DoIP route, `0x31` camera/illuminator self-test under `0x27` unlock; no raw video is exposed via diagnostics.

### 6.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | IR video, ambient light, illuminator feedback | GMSL or USB video via `ZCU-FL`, local MCAL | 10 fps *(illustrative)* |
| In | Steering hands-on torque, seat/belt state | CAN FD E2E from `ECU-CH-EPS` and `ZCU-FL`, LIN 2.2A | 20–100 ms *(illustrative)* |
| Out | `DriverAvailability`, `DriverWarning` | SOME/IP over TSN to `HPC-ADAS` and `HPC-COCKPIT` HMI, DDS safety flag | 100 ms *(illustrative)*, ASIL-B |
| Safety | Driver unavailable / DMS fault | CAN FD to `ECU-SY-SAFE`, EDR event, `ECU-CH-SRS` occupant interface via safety gateway | Independent of infotainment QM partition |
| Diagnostic | Health and self-test | UDS ISO 14229, DoIP ISO 13400, privacy redaction | `0x27` unlock, no biometric export |

### 6.7 Cross-cutting paths

- **Cold start:** IR camera and NPU warm-up leave `DMS_INIT` until calibration and model CRC match active A/B slot; ADS eligibility withheld until `DRIVER_ATTENTIVE`.
- **Zone failover / HPC degradation:** `HPC-COCKPIT` is separate from `HPC-CENTRAL`, so DMS and cluster warnings remain functional during central HPC degradation; `ZCU-FL` loss removes cabin IR trunk and forces `DMS_DEGRADED` with ADS eligibility inhibit.
- **OTA rollback:** DMS model, IR calibration and HMI resources belong to the same signed `HPC-COCKPIT` slot; rollback restores verified model and redaction policy before driver-availability output is trusted.
- **Cyber incident / thermal-energy arbitration:** MACsec/E2E and privacy gate prevent forged `DriverAvailability` messages and raw-video exfiltration; under `HPC-COCKPIT` thermal pressure the compositor reduces graphics quality while retaining ASIL-B telltale and DMS inference partitions.

---

## Reality Cross-Check

- **Standards-backed:** IEEE 802.1AS gPTP, IEEE 802.1Qbv/Qci/CB TSN, Automotive Ethernet 100/1000BASE-T1 and 10GBASE-T1, AUTOSAR AP DDS/SOME/IP middleware, SOME/IP-SD, E2E protection, SecOC/MACsec, UDS ISO 14229-1, DoIP ISO 13400, ISO 26262 ASIL decomposition/freedom from interference, ISO/SAE 21434 and UNECE R155/R156 are published standards and public specifications. Splitting high-compute fusion on `HPC-ADAS` from local ASIL-D actuation on edge ECUs reflects `SF-SDV-002` and `SYS2-SDV-002` in [level-chain.md](../level-chain.md).
- **Illustrative / open calibration:** 100 us timestamp skew, 1 us gPTP sync, <= 10 ms ingestion publish, 50 ms fusion cycle, 20 ms localisation cycle, 100 ms DMS state update, 10 fps IR camera, 0.2 m grid cell and 100 m x 40 m ROI *(assumption)*, 40 km/h radar-only cap, 0.3 m lateral 2-sigma covariance floor, 15 m GNSS spoof gate, 2 s eye-off and 10 s takeover countdown, 5 s hands-on torque, and all DTC hex codes are *(illustrative)* or *(assumption)*. Fusion algorithms (association gating, track filtering, occupancy-grid resolution) and DMS PERCLOS thresholds are implementation choices requiring OEM ODD, sensor-datasheet, privacy-law and HIL/sensor-fusion validation.
- **Architecture-level claim:** sensor modality allocation to specific ZCUs follows the topology in [sdv-architecture-overview.md](../sdv-architecture-overview.md) and is variant-dependent (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`); a given production vehicle implements a subset of the 153-entry catalogue. See [REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md).

## References

- AUTOSAR Adaptive Platform specifications: ara::com, SOME/IP, DDS binding, ara::exec, UCM, E2E Protection, ara::log and ISO 26262 safety mechanisms (autosar.org, accessed 2026-12-26); AUTOSAR Classic Platform SWS Dem, SWS SecOC and SWS Com.
- ISO 26262:2018 Road vehicles — Functional safety, Parts 3–6; ISO/SAE 21434:2021; UNECE R155 (CSMS) and R156 (SUMS); ISO 14229-1 (UDS); ISO 13400 (DoIP); ISO 11898-1 (CAN FD); ISO 17987 (LIN); IEEE 802.1AS / 802.1Qbv / 802.1Qci / 802.1CB; IEEE 802.3bp / 802.3ch.
- Public chipset and sensor documentation: NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride, Renesas R-Car, Texas Instruments Jacinto, Infineon AURIX TC4x, NXP S32G/S32Z; public automotive camera serializer, radar MMIC and LiDAR interface specifications (accessed 2026-12-26).
