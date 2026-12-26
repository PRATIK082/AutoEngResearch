# D3 — ADAS & Autonomous Driving Domain Derivation

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [SDV zonal architecture overview](../sdv-architecture-overview.md) · [Canonical ECU master catalogue](../ecu-master-catalogue.md) · [User ECU derivation trace](../user-ecu-derivation-trace.md) · [Protocol and stack matrix](../protocol-and-stack-matrix.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Domain scope:** 22 canonical IDs `ECU-AD-*` (D3), hosted on `HPC-ADAS`, `HPC-COCKPIT`, four `ZCU-*`, and the local `SAFETY-ISLAND`. Date: 2026-12-26.

---

## 1. Architecture thesis and placement gates

D3 is the sensor-to-actuator intelligence of the SDV zonal architecture. The 22 canonical entries split into three runtime layers rather than 22 metal boxes:

1. **Sensor front-end ECUs (edge and zone):** `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-USS`, `ECU-AD-V2X`, `ECU-AD-NV`. They terminate optics, RF or MEMS, perform exposure/trigger/raw preprocessing, apply hardware timestamps and forward object or raw streams upstream. Their placement follows physical zone (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`) with a short serial or local Ethernet link to avoid analogue loss and harness length.
2. **HPC virtual ECUs (service and compute partitions):** `ECU-AD-DC`, `ECU-AD-RC`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-BSM`, `ECU-AD-PA`, `ECU-AD-TSR`, `ECU-AD-SVC`, `ECU-AD-DMS`, `ECU-AD-MAP`, `ECU-AD-ADS`. These run as ASIL-separated containers or partitions on `HPC-ADAS` (and `HPC-COCKPIT` for cabin-facing vision), sharing an 802.1AS timebase and an object/model bus.
3. **Fail-operational safety channel (shared):** `ECU-AD-CA` and `ECU-AD-CTRL` have a primary partition on `HPC-ADAS` plus an independent supervisor/backup on a lockstep safety MCU in `SAFETY-ISLAND` with separate power, clock and CAN FD channel. They never trust a single high-performance SoC decision.

Applying the G1–G5 placement gates from [sdv-architecture-overview.md](../sdv-architecture-overview.md): G1 forces the emergency-braking and emergency-steering supervisor onto the safety island; G2 puts USS, V2X and camera terminations in the nearest ZCU; G3 centralises fusion, planning and HD-map localisation on `HPC-ADAS`; G4 splits `ECU-AD-ADS`/`ECU-AD-CTRL` across primary and independent safety channels; G5 keeps supplier-certified radar/LiDAR object generation inside its own front-end partition and integrates via a secured gateway.

The fundamental architectural rule is **actuation authority stays in D2/D1**: `HPC-ADAS` issues E2E-protected deceleration, steering-angle/torque and traction requests; `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED` and `ECU-PT-VCU` arbitrate against driver input, stability limits and their own diagnostics before physical actuation.

```mermaid
flowchart TD
  subgraph FRONT["Front and zone sensor terminations"]
    CAMF["ECU-AD-CAM-F front stereo and mono camera"]
    FR["ECU-AD-FR front and corner radar"]
    LID["ECU-AD-LID LiDAR point cloud"]
    USS["ECU-AD-USS ultrasonic array"]
    V2X["ECU-AD-V2X C-V2X PC5 and ITS messages"]
    CAMR["ECU-AD-CAM-R rear and side cameras"]
    NV["ECU-AD-NV thermal night camera"]
  end
  subgraph ZONES["Zonal access and aggregation"]
    ZFL["ZCU-FL front-left I/O and power"]
    ZFR["ZCU-FR front-right I/O and power"]
    ZRL["ZCU-RL rear-left I/O and power"]
    ZRR["ZCU-RR rear-right I/O and power"]
  end
  subgraph BACKBONE["TSN backbone 1000BASE-T1 and 10GBASE-T1"]
    SW["Redundant TSN switch fabric and 802.1AS grandmaster"]
  end
  subgraph HPCADAS["HPC-ADAS virtual ECU partitions"]
    DC["ECU-AD-DC domain coordinator"]
    RC["ECU-AD-RC radar and camera fusion"]
    SF["ECU-AD-SF world-model sensor fusion"]
    MAP["ECU-AD-MAP HD map and localisation"]
    PLN["ECU-AD-PLN motion and behaviour planning"]
    ADS["ECU-AD-ADS L3 fail-operational supervisor"]
    ACC["ECU-AD-ACC longitudinal control"]
    LKA["ECU-AD-LKA lateral assistance"]
    BSM["ECU-AD-BSM blind-spot warning"]
    PA["ECU-AD-PA parking assist"]
    TSR["ECU-AD-TSR traffic sign recognition"]
    CA["ECU-AD-CA primary collision-avoidance channel"]
  end
  subgraph HPCCOCKPIT["HPC-COCKPIT vision and HMI partitions"]
    DMS["ECU-AD-DMS driver monitoring"]
    SVC["ECU-AD-SVC surround view stitching"]
  end
  subgraph SAFETY["SAFETY-ISLAND independent ASIL-D channel"]
    CTRL["ECU-AD-CTRL ADS vehicle control backup"]
    CAS["ECU-AD-CA redundant evaluator"]
  end
  subgraph ACT["Deterministic actuator island D2 and D1"]
    ESC["ECU-CH-ESC and ECU-CH-BBW"]
    EPS["ECU-CH-EPS"]
    VCU["ECU-PT-VCU"]
    HMI["Cluster and HUD warning path"]
  end

  CAMF --> ZFL
  FR --> ZFL
  FR --> ZFR
  LID --> ZFL
  USS --> ZFL
  USS --> ZFR
  USS --> ZRL
  USS --> ZRR
  V2X --> ZFL
  CAMR --> ZRL
  CAMR --> ZRR
  NV --> ZFL
  ZFL --> SW
  ZFR --> SW
  ZRL --> SW
  ZRR --> SW
  SW --> DC
  DC --> RC
  DC --> SF
  RC --> SF
  MAP --> SF
  SF --> PLN
  PLN --> ACC
  PLN --> LKA
  PLN --> PA
  PLN --> ADS
  TSR --> PLN
  BSM --> SF
  ADS --> CA
  CA --> CTRL
  CAS --> CTRL
  SF --> SVC
  DMS --> SW
  SVC --> HMI
  CTRL -- "CAN FD E2E direct safety channel" --> ESC
  CTRL -- "CAN FD E2E direct safety channel" --> EPS
  ACC -- "SOME/IP and gateway CAN FD" --> VCU
  LKA -- "SOME/IP and gateway CAN FD" --> EPS
```

## 2. Per-ECU canonical inventory (all 22 D3 IDs)

All safety ratings, hardware classes and timing budgets below are *(illustrative)* pending OEM HARA, SOTIF analysis and timing verification. `Host`, `Input` and `Placement` values reproduce [ecu-master-catalogue.md](../ecu-master-catalogue.md) so the catalogue remains the single source of truth for IDs.

| ID | Role | Physical host | SoC class *(illustrative)* | Components | Bus / stack | Safety *(illustrative)* | Placement rationale |
|---|---|---|---|---|---|---|---|
| ECU-AD-RC | Radar and camera combined perception cluster and object association | HPC-ADAS | ADAS SoC plus safety MCU | Front radar MMIC, camera ISP, timestamp unit, object association accelerator, safety MCU | DDS, SOME/IP, CAN FD, gPTP | ASIL-D | SHARED: front-object criticality needs independent MCU supervision of fusion output |
| ECU-AD-LKA | Lane-keeping assist and lane-centring torque or angle request generation | HPC-ADAS | ADAS SoC partition | Lane-detection consumer, path-limit monitor, EPS request gate, driver-hands monitor client | DDS, CAN FD EPS gateway | ASIL-D | HPC: laptop-class vision and path optimisation belong on shared compute; actuator firewall is on EPS |
| ECU-AD-ACC | Adaptive cruise control, headway and speed-profile request generation | HPC-ADAS | ADAS SoC partition | Headway controller, speed-profile state machine, torque and deceleration arbiter client | DDS, SOME/IP | ASIL-D | HPC: longitudinal planning shares the world model and needs no hard real-time edge loop |
| ECU-AD-BSM | Blind-spot and rear-cross-traffic warning from corner radar and rear camera | HPC-ADAS | ADAS SoC plus corner-radar front-end | Corner radar object consumer, rear camera consumer, zone occupancy map, warning debounce | DDS, CAN FD | ASIL-B | HPC: warning-only function consolidated with fusion; no direct actuation authority |
| ECU-AD-PA | Parking assist, trajectory generation, low-speed automated parking and USS fusion | HPC-ADAS | ADAS SoC partition | Slot detector, trajectory planner, USS gateway client, low-speed brake request gate | DDS, USS gateway, CAN FD | ASIL-B/D | HPC: SLAM and path planning on HPC; emergency stop supervisor on safety island |
| ECU-AD-DMS | Cabin IR camera driver gaze, head pose, fatigue and distraction scoring | HPC-COCKPIT | Vision SoC / HPC partition | NIR camera, IR LED driver, face/eye inference accelerator, privacy gate, degradation monitor | SOME/IP, DDS | ASIL-B | HPC: shares cockpit camera ISP and HMI; raw frames remain in a restricted partition |
| ECU-AD-LID | LiDAR sensor front-end, point-cloud formatting and hardware timestamping | HPC-ADAS | FPGA / ADAS SoC | Laser driver, APD or SPAD receiver, TDC/FPGA packetiser, PTP timestamp logic, thermal sensor | 1000BASE-T1, gPTP, DDS | ASIL-B | SHARED: raw sensor head at roof/bumper; timestamp and integrity checked by HPC safety MCU |
| ECU-AD-V2X | C-V2X PC5 radio, ITS message encoding, security and signature validation | ZCU-FL | V2X SoC with HSM | RF front-end, PC5 modem, GNSS time reference, ITS codec, HSM certificate store | 100BASE-T1, SOME/IP | ASIL-B | ZCU: antenna and RF termination belong in the front zone; HPC-ADAS consumes validated messages |
| ECU-AD-SVC | Surround-view camera stitching, calibration and 360-degree display feed | HPC-COCKPIT / HPC-ADAS | Vision SoC | 4–6 camera deserialisers, ISP, extrinsic calibration store, stitching and projection pipeline | GMSL2 / FPD-Link, SOME/IP | ASIL-B | HPC: high-bandwidth image processing and calibration storage belong on shared vision compute |
| ECU-AD-TSR | Traffic-sign detection, classification and speed-limit semantic output | HPC-ADAS | Vision SoC partition | Sign detector, OCR/classifier, confidence and plausibility filter, map-speed comparator | DDS | ASIL-B | HPC: vision app partition; semantic output feeds ACC/PLN and cockpit HMI |
| ECU-AD-CA | Collision-avoidance redundant channel to `ECU-CH-CA`, independent evaluator | HPC-ADAS + SAFETY-ISLAND | Safety MCU | Dual-channel decel and steering plausibility evaluator, independent CAN FD transceiver, watchdog | CAN FD, direct brake and EPS channel | ASIL-D | SHARED: independent power and clock detect SoC compute faults and command MRM braking |
| ECU-AD-DC | Central ADAS domain coordinator, mode arbitration and sensor-health orchestration | HPC-ADAS | High-end ADAS SoC | Service registry client, ODD manager, mode arbiter, sensor-health aggregator, diagnostic proxy | DDS, TSN, SOME/IP | ASIL-D | HPC: cross-function supervision and service orchestration require central compute |
| ECU-AD-FR | Front and corner radar multi-instance, object and raw-doppler generation | ZCU-FL / ZCU-FR | Radar MMIC plus MCU | 77 GHz MMIC, patch antenna array, DSP/MCU, CAN FD or 100BASE-T1 PHY, heating control | CAN FD / 100BASE-T1 | ASIL-B | SHARED: radar heads are zone-terminated; object plausibility is cross-checked in HPC-ADAS |
| ECU-AD-NV | Thermal night-vision sensing and pedestrian or animal classification | HPC-ADAS | Thermal inference SoC | LWIR bolometer, shutter/calibration source, thermal ISP, inference accelerator | 1000BASE-T1, DDS | ASIL-B | HPC: thermal inference and fusion share the ADAS accelerator pool |
| ECU-AD-ADS | Automated driving L3/L4 fail-operational host and ODD supervisor | HPC-ADAS | Dual ADAS SoC plus safety island | Redundant inference pipelines, ODD monitor, fallback-ready-user manager, MRM coordinator | DDS, TSN, SOME/IP | SIL-3 / ASIL-D | HPC: dual-compute diversity and hypervisor isolation enable conditional automation |
| ECU-AD-SF | Sensor fusion vECU, time-aligned world model and track management | HPC-ADAS | ADAS SoC partition | gPTP alignment buffer, track fusion, occupancy grid, sensor-degradation flags, integrity monitor | DDS, gPTP | ASIL-D | HPC: cross-sensor association needs central timebase and large memory bandwidth |
| ECU-AD-PLN | Motion planning and behaviour vECU, manoeuvre selection and trajectory optimisation | HPC-ADAS | ADAS SoC partition | Behaviour state machine, trajectory optimiser, ODD constraint checker, cost evaluator | DDS | ASIL-D | HPC: global optimisation over map, objects and comfort constraints is compute-bound |
| ECU-AD-CTRL | ADS vehicle control and fail-operational vECU, request firewall and MRM fallback | HPC-ADAS + SAFETY-ISLAND | Safety MCU | Request arbiter, actuator envelope check, dual-inverted safety enable, independent watchdog | CAN FD, DDS | ASIL-D | SHARED: primary on HPC, independent supervisor on safety island with direct brake/steer path |
| ECU-AD-CAM-F | Front camera module, stereo or mono sensing and initial detection | ZCU-FL | Vision SoC | CMOS imagers, ISP, exposure synchroniser, GMSL2 serialiser, lens heating and cleaning interface | GMSL2, 100BASE-T1 | ASIL-B | SHARED: front windscreen mount wired to ZCU-FL; raw frames feed HPC-ADAS via deserialiser |
| ECU-AD-CAM-R | Rear and side camera multi-instance, parking and mirror-substitute feeds | ZCU-RL / ZCU-RR | Vision SoC | CMOS imager, ISP, GMSL2 serialiser, trigger input, heater interface | GMSL2, 100BASE-T1 | ASIL-B | SHARED: physical corner placement with zonal power and deserialisation |
| ECU-AD-USS | Ultrasonic parking sensor ECU, echo processing and close-range obstacle map | ZCU-FL/FR/RL/RR | Sensor MCU | 8–12 ultrasonic transducers per zone, analogue front-end, echo DSP, relay or LIN gateway | LIN / CAN FD | ASIL-B | ZCU: bumper-local analogue wiring terminated in each zone ZCU |
| ECU-AD-MAP | HD map and localisation vECU, GNSS/IMU fusion and map-matching | HPC-ADAS | ADAS SoC plus GNSS/IMU | GNSS receiver, MEMS IMU, wheel-odometry client, map tile cache, localisation filter | SOME/IP, DDS | ASIL-B | HPC: map storage and pose estimation are shared across all D3 planning partitions |

## 3. Component and BOM inventory (illustrative engineering baseline)

| Assembly group | Representative hardware *(illustrative)* | Quantity per full variant *(assumption)* | Nominal power *(illustrative)* | Notes |
|---|---|---:|---:|---|
| Front camera `ECU-AD-CAM-F` | Stereo or mono CMOS pair, ISP SoC, GMSL2 serialiser, lens heater | 1 *(assumption)* | 4–8 W *(illustrative)* | Heater peak *(illustrative)* adds 3–5 W briefly |
| Surround and rear cameras `ECU-AD-CAM-R`, `ECU-AD-SVC` | Wide-angle CMOS imagers, GMSL2/FPD-Link III serialisers, deserialiser card in HPC | 4–6 *(assumption)* | 2–4 W per head *(illustrative)* | Deserialisers centralised on HPC vision board |
| Front and corner radar `ECU-AD-FR` | 77 GHz MMIC, antenna PCB, MCU/DSP, CAN FD or 100BASE-T1 PHY | 1 front plus 4 corners *(assumption)* | 3–6 W per head *(illustrative)* | Corner units share ZCU-FL/FR power |
| LiDAR `ECU-AD-LID` | Laser/APD or SPAD array, FPGA packetiser, 1000BASE-T1 PHY | 1–2 *(assumption)* | 8–15 W *(illustrative)* | Roof or bumper mount; heating load separate |
| Ultrasonic `ECU-AD-USS` | Ultrasonic transducer set, AFE, zone MCU or LIN slave | 12 transducers in 4 zone groups *(assumption)* | <2 W per zone *(illustrative)* | ZCU-integrated variant removes separate boxes |
| V2X `ECU-AD-V2X` | C-V2X PC5 SoC, RF front-end, HSM, antenna | 1 *(assumption)* | 3–5 W *(illustrative)* | ZCU-FL host; antenna coax loss budget required |
| Night vision `ECU-AD-NV` | LWIR bolometer, thermal ISP, 1000BASE-T1 PHY | 0–1 *(assumption)* | 4–7 W *(illustrative)* | Optional luxury/low-light variant |
| Cabin DMS `ECU-AD-DMS` | NIR camera, IR LED driver, inference accelerator | 1 *(assumption)* | 2–4 W *(illustrative)* | Hosted on `HPC-COCKPIT` |
| Compute host `HPC-ADAS` | Dual ADAS SoC class, lockstep safety MCU, hypervisor, LPDDR, UFS, TSN NIC, HSM, dual redundant supplies | 1 *(assumption)* | 120–250 W peak, 25–45 W cruise *(illustrative)* | Liquid or forced-air cooling depending on variant |
| Safety island and network | AURIX-class lockstep MCU, independent clock and PMIC, redundant CAN FD transceivers, TSN switch fabric | 1 per HPC plus 4 ZCU switches *(assumption)* | 3–8 W *(illustrative)* | Must survive single 12 V supply fault via independent feed |

## 4. D3 protocol and stack matrix

All cycle, timeout, debounce and latency figures are *(illustrative)*; E2E profiles follow AUTOSAR E2E specification and are selected by the safety integrity of the receiving SWC.

| Link / interface | Physical and data link | Transport / middleware | E2E and security | Cycle / timeout / debounce *(illustrative)* | Primary IDs |
|---|---|---|---|---|---|
| Camera serial | GMSL2 or FPD-Link III coax, MIPI CSI-2 at deserialiser | Proprietary frame transport, hardware trigger, PTP/frame timestamp | Link CRC, frame counter, CRC-16 over metadata | 30–60 fps; frame timeout 100 ms; sensor fault debounce 3 frames *(illustrative)* | ECU-AD-CAM-F, ECU-AD-CAM-R, ECU-AD-SVC |
| Radar object link | CAN FD ISO 11898-1 at 2–5 Mbit/s data phase *(illustrative)*, or 100BASE-T1 | CAN FD PduR/Com or UDP over 100BASE-T1 | AUTOSAR E2E Profile 2 or 5, SecOC MAC on CAN FD | 20 ms cycle; timeout 60 ms; miss debounce 3 cycles *(illustrative)* | ECU-AD-FR, ECU-AD-RC |
| LiDAR point cloud | 1000BASE-T1 Automotive Ethernet, TSN priority queue | UDP/DDS RTPS with gPTP capture timestamp | DDS domain integrity plus CRC-32 payload check, MACsec on backbone | 10–20 Hz; timeout 150 ms; partial-scan veto *(illustrative)* | ECU-AD-LID, ECU-AD-SF |
| Ultrasonic | LIN 2.2A or CAN FD to ZCU, then 1000BASE-T1 | LIN scheduled frames or CAN FD Com, SOME/IP service at ZCU | E2E Profile 1 on CAN FD, LIN checksum on LIN | 20–50 ms; timeout 150 ms; echo debounce 2 cycles *(illustrative)* | ECU-AD-USS, ECU-AD-PA |
| V2X message ingress | 100BASE-T1 to ZCU-FL, 1000BASE-T1 to HPC-ADAS | SOME/IP + SOME/IP-SD, ITS message container | Certificate signature verification in V2X HSM, freshness, SecOC on internal bus | Event-driven; validity TTL 500 ms *(assumption)*; replay window 5 s *(assumption)* | ECU-AD-V2X, ECU-AD-ADS |
| HPC internal world model | Shared memory plus DDS RTPS over virtual TSN switch | DDS DataWriter/DataReader with QoS deadline and liveliness | DDS QoS deadline, CRC-32, partition-level FFI | 20 ms cycle for fusion/plan; deadline miss >50 ms triggers degraded mode *(illustrative)* | ECU-AD-SF, ECU-AD-PLN, ECU-AD-DC |
| Vehicle motion requests | Redundant CAN FD to safety island, plus 1000BASE-T1 SOME/IP | CAN FD Com with E2E Profile 5 or 11, SOME/IP service mirror | AUTOSAR E2E Profile 5 with CRC-16 and counter; SecOC; safety-island plausibility | 10 ms TX; 30 ms timeout; 3-cycle debounce *(illustrative)* | ECU-AD-LKA, ECU-AD-ACC, ECU-AD-CA, ECU-AD-CTRL |
| Diagnostics and update | DoIP ISO 13400 over 1000BASE-T1, UDS ISO 14229 | UDSonIP via DCM/DoIP, routed to CAN FD/LIN slaves | UDS 0x29 Authentication, TLS 1.3 for backend, signed UCM packages | P2Server 50 ms, P2* 5000 ms *(standard)*; S3Server 5000 ms *(standard)* | All D3 IDs |

See [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) for normative details, frame layouts and E2E calculations.

```mermaid
flowchart TD
  START["Sensor frame or radar object arrives"] --> SYNC["Apply gPTP capture timestamp"]
  SYNC --> INTEG{"Link CRC and E2E counter valid"}
  INTEG -->|"No"| QUAR["Quarantine source and increment Dem fault"]
  QUAR --> DEGRADE["Enter DEGRADED_PERCEPTION"]
  INTEG -->|"Yes"| PL["Plausibility gate: FOV, range, velocity, sensor agreement"]
  PL -->|"Disagreement"| VETO["Veto track and mark sensor degraded"]
  VETO --> DEGRADE
  PL -->|"Pass"| FUSE["Fuse into world model with covariance"]
  FUSE --> ODD{"ODD and localisation valid"}
  ODD -->|"No"| MRM["Request minimal risk manoeuvre"]
  ODD -->|"Yes"| PLAN["Behaviour and trajectory planning"]
  PLAN --> ENVELOPE{"Actuator envelope and driver-override check"}
  ENVELOPE -->|"Reject"| FALLBACK["Suppress request and notify HMI"]
  ENVELOPE -->|"Accept"| E2E["Encode E2E Profile 5 motion request"]
  E2E --> SAFE["Safety-island independent plausibility evaluator"]
  SAFE -->|"Mismatch"| MRM
  SAFE -->|"Match"| ACT["CAN FD direct channel to ESC, EPS, BBW, VCU"]
  DEGRADE --> RECOV{"Degraded sources recover for 500 ms"}
  RECOV -->|"Yes"| START
  RECOV -->|"No"| MRM
  MRM --> STOP["SAFE_STOP and driver takeover request"]
```

## 5. Operating modes and conditions

| Mode | Entry conditions *(illustrative)* | Active D3 functions | Exit conditions |
|---|---|---|---|
| `OFF` | KL30 absent or quiescent sleep timer expired | None; wake logic only | KL15 or CAN/Ethernet wake |
| `BOOT_CALIB` | KL15 on, gPTP not yet locked, camera/radar self-test | Sensor bring-up, calibration checksum, HSM secure boot | All sensors healthy and gPTP offset <1 ms *(illustrative)* |
| `PARK_ASSIST_READY` | Speed <5 km/h *(illustrative)*, gear P/R/D, park request or USS detection | `ECU-AD-USS`, `ECU-AD-PA`, `ECU-AD-SVC` | Park complete, driver cancel, or fault |
| `ACTIVE_L0_L2` | Driver supervising, ODD valid, speed within design range | `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-BSM`, `ECU-AD-TSR`, `ECU-AD-DMS`, `ECU-AD-RC`/`SF` | Driver takeover, ODD exit, or ASIL-D fault *(illustrative)* |
| `ACTIVE_L3_ODD` | ODD bounds satisfied, fallback-ready user confirmed by `ECU-AD-DMS`, redundant channels healthy | `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-DC`, `ECU-AD-MAP`, full fusion | ODD exit, user non-responsive, compute fault |
| `HANDOVER` | L3 exit imminent or system-requested takeover | Escalating visual, acoustic and haptic alerts via HPC-COCKPIT and body horn; DMS attention check | Driver acknowledges within takeover budget or MRM |
| `DEGRADED_PERCEPTION` | One modality timed out or confidence below threshold *(assumption)* | Reduced-speed or lane-only fallback functions; HMI limitation tells | Source recovery or MRM |
| `MRM` | Fallback failure, dual-channel disagreement, or lost actuator path | `ECU-AD-CA`/`ECU-CH-CA` and `ECU-AD-CTRL` request controlled deceleration and lane-keep within ODD | Vehicle stationary and hazard cleared |
| `SAFE_STOP` | MRM complete or unrecoverable fault | Minimal risk stop, hazard lamps, unlock doors after standstill, EDR snapshot | Diagnostic clear and driver restart |
| `PARK` | `SAFE_STOP` hazard cleared, driver acknowledgement and standstill confirmed | Sensors quiesced, parking assist and surround view available if requested, D3 fault-free wake retained | Quiescent timer expired → `OFF` |

## 6. Interaction sequence: obstacle detection, arbitration and fault injection

```mermaid
sequenceDiagram
  participant SEN as Front camera and radar
  participant ZCU as ZCU-FL and ZCU-FR
  participant SF as ECU-AD-SF fusion vECU
  participant PLN as ECU-AD-PLN and ECU-AD-ADS
  participant CTRL as ECU-AD-CTRL safety island
  participant CH as ESC and EPS and BBW
  participant HMI as HPC-COCKPIT HMI

  SEN->>ZCU: Frame plus radar object with gPTP capture timestamp
  ZCU->>SF: DDS object topic and CAN FD E2E profile 2
  SF->>SF: Check CRC and counter, associate tracks, compute confidence
  alt Radar timeout and camera confidence below threshold
    SF->>PLN: Publish DEGRADED_PERCEPTION with source invalid flag
    PLN->>HMI: Request function-unavailable telltale and driver alert
    PLN->>CTRL: Request controlled deceleration within safe envelope
  else Objects agree above threshold
    SF->>PLN: Publish fused obstacle track and ODD status
    PLN->>CTRL: Deceleration and steering avoidance request with E2E counter
    CTRL->>CTRL: Independent plausibility check on safety MCU
    CTRL->>CH: CAN FD E2E Profile 5 brake and steering request at 10 ms
    CH-->>CTRL: Actuator availability and achieved deceleration
    CTRL->>HMI: AEB intervention and hazard status
  end
  Note over CTRL,CH: If CH rejects request or E2E counter jumps, ECU-AD-CA redundant evaluator commands MRM braking
```

## 7. State machine: ADS operational and fail-operational states

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_CALIB: KL15 on and secure boot OK
  BOOT_CALIB --> ACTIVE_L0_L2: Sensor self-test and gPTP lock
  BOOT_CALIB --> SAFE_STOP: Boot or calibration fatal fault
  ACTIVE_L0_L2 --> PARK_ASSIST_READY: Speed low and park request
  PARK_ASSIST_READY --> ACTIVE_L0_L2: Park exit
  ACTIVE_L0_L2 --> ACTIVE_L3_ODD: ODD valid and fallback-ready user confirmed
  ACTIVE_L3_ODD --> HANDOVER: ODD boundary or system takeover request
  HANDOVER --> ACTIVE_L3_ODD: Driver acknowledges inside budget
  HANDOVER --> MRM: Takeover timeout or driver unresponsive
  ACTIVE_L0_L2 --> DEGRADED_PERCEPTION: Sensor timeout or confidence loss
  ACTIVE_L3_ODD --> DEGRADED_PERCEPTION: Redundant channel mismatch
  DEGRADED_PERCEPTION --> ACTIVE_L0_L2: Sources recover and self-test passes
  DEGRADED_PERCEPTION --> MRM: Recovery timeout expired
  MRM --> SAFE_STOP: Standstill reached
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
  PARK --> OFF: Quiescent timer expired
```

## 8. Power and thermal budgets

| Host / assembly | Supply rails *(illustrative)* | Peak power *(illustrative)* | Cruise power *(illustrative)* | Thermal mechanism |
|---|---|---:|---:|---|
| `HPC-ADAS` dual-SoC host | KL30 plus independent safety-island feed, 12 V and 48 V option *(illustrative)* | 250 W *(illustrative)* | 45 W *(illustrative)* | Cold plate or directed airflow, junction temperature monitor, DVFS throttling |
| `SAFETY-ISLAND` channel | Independent KL30 branch and local hold-up capacitor | 8 W *(illustrative)* | 3 W *(illustrative)* | Conduction-cooled metal housing, no fan dependency |
| `ZCU-FL/FR/RL/RR` sensor aggregation | KL30 with eFuse per sensor group | 25 W per zone shared with D4 loads *(illustrative)* | 6 W per zone *(illustrative)* | PCB thermal spreading, eFuse thermal foldback |
| Camera and radar heads | 12 V switched by ZCU eFuse | 8 W per head incl. heater *(illustrative)* | 3–6 W per head *(illustrative)* | Heater duty-limited by ambient temperature |
| LiDAR and night vision | 12 V switched by ZCU eFuse | 15 W and 7 W *(illustrative)* | 10 W and 5 W *(illustrative)* | Internal heat sink and diagnostic thermal derate |
| V2X `ECU-AD-V2X` | 12 V from ZCU-FL | 5 W *(illustrative)* | 2 W *(illustrative)* | Shielded RF enclosure |

Redundancy rule: the `SAFETY-ISLAND` and the redundant CAN FD transceiver must remain supplied for at least the MRM duration *(assumption: 10 s after loss of main KL15 or main HPC supply)* via an independent feed or hold-up storage.

## 9. Safety, SOTIF and security mechanisms

- **Functional safety (ISO 26262:2018):** HARA-derived safety goals for unintended braking, missing braking, unintended lane departure and loss of ADS fallback; ASIL-D decomposition *(illustrative, pending OEM HARA)* across `ECU-AD-PLN`/`ECU-AD-DC` primary channel and `ECU-AD-CA`/`ECU-AD-CTRL` safety MCU; independent power, clock, watchdog and CAN FD channel for freedom from interference (FFI). E2E Profile 5 protects motion requests *(illustrative)*; sensor links use Profile 2 or 11 with sequence counter and timeout supervision *(illustrative)*.
- **SOTIF (ISO 21448:2022):** ODD definition and monitoring (`ECU-AD-ADS`), sensor-performance degradation flags (`ECU-AD-SF`), known-unknown hazard catalogue and trigger-condition coverage for glare, occlusion, adverse weather, unusual objects and map staleness; `ECU-AD-DMS` monitors driver state for L3 fallback readiness.
- **Regulatory alignment:** UNECE R157 for automated lane-keeping systems, UNECE R152 for AEBS, UNECE R151 for BSIS, GSR (EU) 2019/2144 and UNECE R155/R156 for cybersecurity and software updates (access dates 2026-12-26). All applicability claims are *(assumption)* pending market and variant confirmation.
- **Cybersecurity (ISO/SAE 21434:2021):** HSM-backed secure boot and signed model/package verification; MACsec on backbone TSN links, SecOC on CAN FD safety and sensor buses, TLS 1.3 to backend services, certificate validation of C-V2X messages in `ECU-AD-V2X`, sensor-spoofing and jamming detection via cross-modality plausibility, and secure diagnostic access UDS 0x29 for sensor calibration writes.

## 10. Diagnostics: UDS services and DTC strategy

All DTC hex codes below are *(illustrative)*; production values are OEM-assigned.

| Service / DTC | Scope | Trigger and data |
|---|---|---|
| UDS `0x10` DiagnosticSessionControl, `0x3E` TesterPresent | All D3 hosts and front-end ECUs | Default, extended and safety-routine sessions over DoIP or CAN FD gateway |
| UDS `0x22` ReadDataByIdentifier | Sensor calibration ID, ODD version, model hash, gPTP offset, supply voltage | Supports service-tool traceability of perception configuration |
| UDS `0x2E` WriteDataByIdentifier with `0x29` SecurityAccess | Camera/radar extrinsic calibration, V2X certificates | Gated by HSM signature and security level *(assumption)* |
| UDS `0x31` RoutineControl | Sensor self-test, camera focus/checkerboard, radar loopback, E2E stress, safety-island cross-check | Results written to DTC snapshot and EDR |
| UDS `0x19` ReadDTCInformation, `0x14` ClearDiagnosticInformation | All D3 IDs | Status mask, occurrence counter, snapshot of speed, ODD, sensor flags |
| UDS `0x85` ControlDTCSetting and `0x28` CommunicationControl | Diagnostic and EOL only | Silences non-safety warnings during controlled end-of-line tests |
| UDS `0x34`–`0x37` RequestDownload to RequestExitTransfer | OTA staging of perception models and application containers | Signed A/B slot via `ECU-SY-UCM`; rollback on CRC or boot failure |
| DTC `B1301` *(illustrative)* | `ECU-AD-CAM-F` / `ECU-AD-CAM-R` | Camera frame loss or deserialiser CRC error, 3 consecutive frames |
| DTC `B1302` *(illustrative)* | `ECU-AD-FR` / `ECU-AD-LID` | Radar or LiDAR timeout, 3 cycles, triggers `DEGRADED_PERCEPTION` |
| DTC `B1303` *(illustrative)* | `ECU-AD-SF` | Cross-sensor plausibility or time-sync offset out of range |
| DTC `B1304` *(illustrative)* | `ECU-AD-CA` / `ECU-AD-CTRL` | E2E counter jump, MAC mismatch, or dual-channel disagreement |
| DTC `B1305` *(illustrative)* | `ECU-AD-DMS` | NIR camera blocked, IR overcurrent, or persistent driver-unavailable state |
| DTC `U0140` / `U0101` *(illustrative)* | HPC-ADAS | Lost communication with body or chassis node per ISO 15031-6 style U-code convention |

## 11. Failure modes and safe states

| Failure mode | Detection | Safe state | Affected IDs |
|---|---|---|---|
| Single camera blinded by glare or obstruction | Frame quality metric, cross-sensor disagreement | Exclude camera from fusion, warn driver, reduce ODD | ECU-AD-CAM-F, ECU-AD-CAM-R, ECU-AD-SF |
| Radar jamming or persistent false objects | Object density and track-lifetime plausibility | Quarantine radar track set, rely on camera/LiDAR, degrade | ECU-AD-FR, ECU-AD-RC |
| gPTP grandmaster or time-sync loss | Clock offset and gPTP announcement timeout *(assumption: 100 ms)* | Freeze cross-sensor fusion timestamp alignment, inhibit L3, MRM if active | ECU-AD-SF, ECU-AD-ADS |
| `HPC-ADAS` SoC hang or thermal throttle | Safety-island heartbeat and watchdog | Safety-island `ECU-AD-CA` and `ECU-AD-CTRL` command controlled MRM braking | ECU-AD-ADS, ECU-AD-PLN, ECU-AD-DC |
| E2E CRC or sequence counter error on motion request | AUTOSAR E2E check in chassis ECU | Reject frame, fall back to driver command or backup channel | ECU-AD-LKA, ECU-AD-ACC, ECU-AD-CTRL |
| Actuator rejection or saturation | ESC/EPS/BBW status feedback mismatch | Abort automated manoeuvre, escalate HMI, request safe stop | ECU-AD-CTRL, ECU-CH-EPS, ECU-CH-BBW |
| V2X spoofed or replayed message | HSM certificate validation and freshness window | Discard message and log security event, no actuation from V2X alone | ECU-AD-V2X, ECU-AD-ADS |
| DMS camera unavailable during L3 | IR current fault, face-detection loss | Invalidate fallback-ready-user flag, issue handover then MRM | ECU-AD-DMS, ECU-AD-ADS |
| Cold start / gPTP not yet locked | Self-test and calibration checksum failure, gPTP announce timeout | Hold `BOOT_CALIB`; inhibit L2/L3 automation and motion requests until timebase valid | All D3 IDs, ECU-NW-TSYNC |
| Low-voltage crank dip or 12 V recovery | ZCU sensor eFuse undervoltage, camera/radar reset counter | Shed sensor heaters and non-safety vision loads; re-run sensor calibration checksum and E2E resync before enabling AEB/LKA | ECU-AD-CAM-F/R, ECU-AD-FR, ECU-AD-USS, ZCU-FL/FR/RL/RR |
| Zone failover (`ZCU-FL` or `ZCU-FR` loss) | ZCU heartbeat timeout and sensor power loss | Quarantine affected camera/radar/USS sources; `DEGRADED_PERCEPTION` then `MRM` if ODD invalid; no automation on stale objects | ECU-AD-SF, ECU-AD-ADS, ECU-AD-FR, ECU-AD-USS |
| OTA A/B boot or model rollback | Signature/CRC mismatch or boot failure on new perception/planning slot | Revert to golden ADAS image and model hash; inhibit ADS until self-test passes | ECU-AD-DC, ECU-AD-SF, ECU-AD-PLN, ECU-SY-OTA |
| Cyber incident (MACsec/SecOC failure or V2X certificate compromise) | Authentication failure counter, IDS alert, certificate revocation | Drop unauthenticated sensor/V2X frames, rotate HSM keys, quarantine source; never actuate from V2X alone | ECU-AD-V2X, ECU-AD-SF, ECU-AD-CTRL, ECU-SY-SEC |
| `HPC-ADAS` thermal throttling | Junction temperature monitor and DVFS budget cap | Shed QM/non-safety inference first; never throttle `SAFETY-ISLAND` evaluator; reduce ODD or MRM if compute budget breached | ECU-AD-ADS, ECU-AD-PLN, ECU-AD-CA, ECU-AD-CTRL |
| Diagnostics routing loss or gateway isolation | DoIP routing activation failure or security-level denial | Retain active safety perception and driver braking; block calibration writes until authenticated route restored | ECU-NW-DIAG, ECU-SY-DCM, HPC-ADAS |

## 12. Use-case coverage matrix

| Use case | Lead canonical IDs | Supporting interfaces |
|---|---|---|
| Autonomous emergency braking with pedestrian and cyclist detection | `ECU-AD-RC`, `ECU-AD-SF`, `ECU-AD-CA`, `ECU-AD-CTRL` | `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-AD-CAM-F`, `ECU-AD-FR` |
| Adaptive cruise control and cut-in handling | `ECU-AD-ACC`, `ECU-AD-SF`, `ECU-AD-MAP` | `ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-AD-TSR` |
| Lane-keeping assist and highway lane centring | `ECU-AD-LKA`, `ECU-AD-SF`, `ECU-AD-PLN` | `ECU-CH-EPS`, `ECU-BD-COL` driver override sensing |
| Blind-spot and rear cross-traffic warning | `ECU-AD-BSM`, `ECU-AD-FR`, `ECU-AD-CAM-R` | HMI telltale and mirror warning via `HPC-COCKPIT` |
| Automated and remote parking with USS and surround view | `ECU-AD-PA`, `ECU-AD-USS`, `ECU-AD-SVC` | `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-BD-LCM` |
| Driver monitoring, fatigue and L3 fallback readiness | `ECU-AD-DMS`, `ECU-AD-ADS` | `HPC-COCKPIT` HMI, `ECU-BD-HORN` alert path |
| Traffic-sign recognition and speed-limit assist | `ECU-AD-TSR`, `ECU-AD-MAP`, `ECU-AD-ACC` | `HPC-COCKPIT` cluster and HUD |
| Night-vision pedestrian and animal warning | `ECU-AD-NV`, `ECU-AD-SF` | `HPC-COCKPIT` display, `ECU-AD-PLN` deceleration hint |
| Conditional L3 automated driving inside ODD with MRM | `ECU-AD-ADS`, `ECU-AD-DC`, `ECU-AD-PLN`, `ECU-AD-CTRL` | `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-SY-EDR` |
| V2X intersection and emergency-vehicle warnings | `ECU-AD-V2X`, `ECU-AD-ADS` | `ECU-NW-FW` security monitoring, `HPC-COCKPIT` HMI |
| Cold start, sensor bring-up and time sync | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-CAM-F`, `ECU-AD-FR` | `ECU-NW-TSYNC` gPTP grandmaster, `ZCU-FL/FR/RL/RR` sensor eFuse |
| Crank dip and low-voltage recovery | `ECU-AD-CAM-F/R`, `ECU-AD-FR`, `ECU-AD-USS` via `ZCU-*` | `ECU-EN-EFUSE` load shedding, `ECU-SY-DEM` reset logging, calibration checksum re-verify |
| Zone failover and sensor quarantine | `ECU-AD-SF`, `ECU-AD-ADS`, `ECU-AD-CTRL` | Adjacent ZCU heartbeat, `DEGRADED_PERCEPTION`/`MRM`, `ECU-CH-BBW-RED` fallback |
| Fail-silent, limp-home and MRM | `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-CH-CA` | `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`/`BBW-RED`, `ECU-SY-EDR` |
| OTA A/B rollback of perception or planning | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ADS` | `ECU-SY-OTA`/`ECU-SY-UCM` signed package, golden boot slot, model-hash DID |
| Cyber incident and V2X certificate revocation | `ECU-AD-V2X`, `ECU-AD-SF`, `ECU-AD-CTRL` | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-HSM` key rotation, `ECU-SY-DEM` security log |
| Diagnostics routing and calibration write gate | `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-SVC` | `ECU-NW-DIAG`/`ECU-SY-DCM` DoIP allow-list, UDS `0x29`, `ECU-SY-PKI` |
| Thermal derate and compute/energy arbitration | `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CA` | `ECU-EN-TSUP` cooling priority, `HPC-CENTRAL` power-mode budget, safety-island compute reserve |

## 13. Open calibration items

1. OEM HARA confirmation of ASIL decomposition between `HPC-ADAS` compute partitions and the `SAFETY-ISLAND` supervisor, including FFI evidence for shared GPU/NPU/DDR.
2. SOTIF ODD boundaries, sensor degradation thresholds, minimum risk manoeuvre deceleration and lateral limits *(all illustrative here)*.
3. End-to-end FTTI allocation across camera exposure, serial link, fusion, planning, safety-island check and chassis actuation; target braking chain *(illustrative: 100–150 ms total, ASIL-D sub-chain <20 ms)*.
4. gPTP synchronisation accuracy and holdover budget for cross-modality association *(assumption: <1 ms in-vehicle, 100 ms holdover)*.
5. Compute throughput, memory footprint and thermal design power per ADAS variant (L2 versus L3/L4) against selected public SoC families.
6. DTC numbers, DID/RID assignments, security levels, sensor-calibration write policy and EDR trigger set.
7. V2X certificate lifecycle, pseudonym rotation and regional spectrum/regulatory applicability.

## 14. Cross-domain interface handoffs and lifecycle contracts

All thresholds, cycle times, power figures and holdover budgets in this section are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, timing analysis and thermal validation. D3 produces perception and motion requests but never assumes direct actuator authority.

| Handoff class | Source → target | Interface and payload | Protection / safe default | Calibration backlog link |
|---|---|---|---|---|
| Signal: sensor rim to zonal gateways | `ECU-AD-CAM-F/R`, `ECU-AD-FR`, `ECU-AD-USS`, `ECU-AD-V2X` → `ZCU-FL/FR/RL/RR` | GMSL2/FPD-Link frames, CAN FD objects, LIN USS, 100BASE-T1 PoDL power and hardware capture timestamps | Link CRC, frame counter, E2E Profile 2/5; loss → source quarantine and `DEGRADED_PERCEPTION` | Items 2, 4 |
| Signal: zone and backbone to HPC | `ZCU-*` → `HPC-ADAS` `ECU-AD-SF` / `ECU-AD-DC` | 1000/10GBASE-T1 TSN with 802.1Qbv gates, DDS world-model topics, gPTP alignment, MACsec and 802.1CB FRER | Deadline/liveliness QoS, CRC-32, single timebase; timeout → freeze fusion and inhibit L3 | Items 3, 4 |
| Signal: motion request to safety island and D2/D1 | `ECU-AD-PLN`/`ACC`/`LKA`/`CA`/`CTRL` → `ECU-CH-VDC`/`BBW`/`EPS`, `ECU-PT-VCU` | Redundant CAN FD E2E Profile 5 at 10 ms TX and 30 ms timeout *(illustrative)*, direct ASIL-D channel via `SAFETY-ISLAND` | Independent plausibility evaluator; rejected or unauthenticated request → cancel automation, retain driver control or MRM | Items 1, 3 |
| Power and sensor eFuse | `ECU-EN-EFUSE`/`ECU-EN-PWR` → `ZCU-*` sensor heads and `HPC-ADAS` | Switched `PWR-ZCU-*` sensor groups, unswitched safety-island branch, hold-up storage for MRM *(assumption: 10 s)* | Crank dip → shed lens/radar heaters and QM inference; keep `SAFETY-ISLAND` and redundant CAN FD supplied | Items 3, 4, 5 |
| Thermal and compute arbitration | `ECU-EN-TSUP` / `HPC-CENTRAL` → `HPC-ADAS` and `HPC-COCKPIT` | Cold-plate cooling priority, partition DVFS caps, ODD reduction when inference budget falls | Shed QM and non-safety perception first; safety island never throttled | Item 5 |
| OTA, diagnostics and security | `ECU-SY-OTA`/`ECU-SY-UCM`/`ECU-SY-DCM`/`ECU-SY-SEC`/`ECU-SY-HSM` → D3 hosts | Signed A/B image and model hashes, UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x34`–`0x37` over DoIP, HSM key rotation, TLS 1.3 backend and V2X PKI | Calibration writes gated by UDS `0x29`; failed boot rolls back; security events logged to `ECU-SY-DEM` | Items 1, 6, 7 |

**Lifecycle use-case contract.** Cold start holds `BOOT_CALIB` until secure boot, sensor self-test and gPTP lock succeed; crank and low-voltage recovery re-verify calibration hashes and E2E counters before releasing AEB/LKA. Zone failover quarantines sensors behind the lost ZCU and escalates to `MRM` when ODD validity fails. Fail-silent and limp-home keep deceleration authority in D2 (`ECU-CH-ESC`/`BBW`/`BBW-RED`), OTA rollback restores a certified perception/planning slot, cyber incidents drop unauthenticated frames, diagnostics routing stays behind DoIP allow-lists, and thermal/energy arbitration protects the independent safety island.

## Reality Cross-Check

- The 22 D3 IDs are an architecture-level superset derived from `USER-18`, `USER-40..49`, `WEB-B` ADAS modules and fail-operational/ADS-native additions in [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md); no single production vehicle necessarily implements all 22 as separate hardware pieces.
- Sensor care, exposure control, package handling and actuation authority for AEB/LKA remain with the named front-end and chassis ECUs; the HPC does not directly drive brake or steering motors.
- All numeric thresholds, ASIL/SIL targets, power figures, DTC codes and timing budgets in this page are *(illustrative)* or *(assumption)* until confirmed by OEM HARA, TARA, SOTIF, timing analysis and thermal validation. Fusion latency and SOME/IP/DDS jitter are known integration risks documented in the frozen `research/` corpus and must be measured on the target platform.
- The `cockpit` substring refers only to the neutral cockpit/HMI domain; no proprietary organisation token appears in this page.

## References

- ISO 26262:2018 (Road vehicles — Functional safety), Parts 3, 4, 5, 6, 8; ISO 21448:2022 (SOTIF); ISO/SAE 21434:2021; ISO 14229-1/-7 (UDS); ISO 13400 (DoIP); ISO 11898-1/-2 (CAN FD); ISO 17987 (LIN); ISO 15031-6 (DTC convention) — accessed 2026-12-26.
- UNECE R152 (AEBS), R151 (BSIS), R157 (ALKS), R155 (Cybersecurity), R156 (Software Updates); Regulation (EU) 2019/2144 (GSR) — accessed 2026-12-26.
- IEEE 802.1AS (gPTP), 802.1Qbv, 802.1Qci, 802.1CB; IEEE 802.3bp (1000BASE-T1), 802.3bw (100BASE-T1), 802.3cy (10GBASE-T1); AUTOSAR Classic Platform, Adaptive Platform and E2E Protocol specifications — accessed 2026-12-26.
- Public silicon/platform documentation: Infineon AURIX TC3x/TC4x, NXP S32G/S32E/S32Z, Renesas R-Car, Texas Instruments Jacinto, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride, MIPI A-PHY and GMSL/FPD-Link public interface datasheets — accessed 2026-12-26.
- Repository baseline: [book/01c-sdv-zonal-architecture/README.md](../README.md), [sdv-architecture-overview.md](../sdv-architecture-overview.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — accessed 2026-12-26.
