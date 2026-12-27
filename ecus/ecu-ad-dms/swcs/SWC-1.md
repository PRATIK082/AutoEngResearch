# SWC-1

**Parent ECU:** `ECU-AD-DMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

### 6.1 SWC-1: `DMS-NIRCapture` — IR Camera Acquisition and Face/Gaze Detection

**Responsibility.** Control NIR exposure and pulsed illumination, acquire deserialised frames with gPTP hardware timestamps, verify link CRC/counter and detect face plus eye landmarks under a G5-certified front-end wrapper.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `NIRFrameStream` | GMSL2 / MIPI CSI-2 raw monochrome, 30–60 fps *(illustrative)* | Deserialiser link CRC + frame counter |
| IN | `CaptureTimestamp`, `LEDCurrentFB`, `SensorTemp` | gPTP ns, mA, degC | E2E Profile 5 / analogue plausibility |
| IN | `IntrinsicsCal` | DID-backed calibration blob | SHA-256 checksum + `0x29` write gate |
| OUT | `RawFrameBuffer` | Restricted partition memory handle | Isolation and privacy token only |
| OUT | `FaceBox`, `LandmarkSet`, `ImageQuality`, `FrameValidity` | px, normalised coordinates, lux/blur/occlusion enum, OK/FAULT | E2E CRC + counter to `DMS-GazeInfer` |

**Scheduling and calibration.** Periodic runnable `RE_NIRCapture` at 20 ms *(illustrative)* plus DMA completion ISR; WCET 4 ms *(illustrative)*, deadline 10 ms *(illustrative)*. Calibrations: exposure/LED duty table versus ambient lux and skin tone, lens intrinsics, deserialiser CRC debounce of 3 frames *(illustrative)*.

**Failure modes and DTC/UDS.** Link CRC/counter error `U1A10` *(illustrative)*, frame timeout >100 ms `U1A11` *(illustrative, REQ-AD-PRF-005)*, NIR LED open/short `U1A12` *(illustrative)*, sensor over-temperature `U1A13` *(illustrative)*, calibration checksum `U1A14` *(illustrative)*. UDS `0x19` ReadDTCInformation, `0x22` DID for frame counter/temperature, `0x31` exposure self-test, `0x2E` calibration write under `0x29`.

```mermaid
flowchart LR
  LEDC["LED control and current limit"] --> SEN["NIR imager"]
  SEN --> DES["Deserialiser CRC and timestamp"]
  DES --> VAL["Frame validity and counter check"]
  VAL --> EXP["Exposure and quality estimator"]
  EXP --> FACE["Face and eye landmark detector"]
  FACE --> BUF["Restricted raw frame buffer"]
  FACE --> OUT["FaceBox LandmarkSet ImageQuality"]
  VAL -->|"3-frame fault debounce"| DTC["Dem fault report"]
  BUF --> PRV["PrivacyGate token check"]
```

```mermaid
flowchart TD
  RX["Frame received with timestamp"] --> CRC{"Link CRC and counter valid?"}
  CRC -->|"no"| DEB{"3 consecutive faults?"}
  DEB -->|"no"| DROP["Drop frame and increment counter"]
  DEB -->|"yes"| QUAR["Quarantine source and set U1A10 or U1A11"]
  CRC -->|"yes"| FROZ{"Timestamp newer than previous?"}
  FROZ -->|"no"| QUAR
  FROZ -->|"yes"| Q{"Illumination and blur in calibrated range?"}
  Q -->|"no"| OCC["Set ImageQuality OCCLUDED and adjust LED duty"]
  Q -->|"yes"| FAC{"Face and both eyes detected?"}
  FAC -->|"no"| NOF["Publish NO_FACE with confidence zero"]
  FAC -->|"yes"| PUB["Publish FaceBox LandmarkSet and FrameValidity OK"]
```

```mermaid
sequenceDiagram
  participant SEN as "NIR sensor and deserialiser"
  participant CAP as "DMS-NIRCapture"
  participant INF as "DMS-GazeInfer"
  participant DEM as "ECU-SY-DEM"
  SEN->>CAP: "DMA frame plus hardware timestamp"
  CAP->>CAP: "Verify CRC counter and exposure"
  CAP->>CAP: "Run face and landmark detection"
  CAP->>INF: "LandmarkSet and ImageQuality with E2E"
  Note over SEN,DEM: "Fault injection: three frames with bad link CRC"
  SEN-->>CAP: "Invalid CRC frames"
  CAP->>CAP: "Debounce three-cycle counter"
  CAP->>DEM: "Set U1A10 and sensor quarantine"
  CAP-->>INF: "FrameValidity FAULT and stale flag"
  CAP->>SEN: "Reset deserialiser and re-request LED duty"
```

```mermaid
stateDiagram-v2
  state "INIT exposure table load" as INIT
  state "STREAM nominal acquisition" as STREAM
  state "ADAPT LED duty and exposure adaptation" as ADAPT
  state "DEBOUNCE transient link fault" as DEB
  state "QUARANTINE sensor source" as QUAR
  state "CALIBRATE authenticated service routine" as CAL
  [*] --> INIT
  INIT --> STREAM : "calibration checksum and gPTP pass"
  INIT --> QUAR : "calibration or LED self-test fail"
  STREAM --> ADAPT : "illumination out of range"
  ADAPT --> STREAM : "quality recovered"
  STREAM --> DEB : "single CRC or counter error"
  DEB --> STREAM : "valid frame received"
  DEB --> QUAR : "3 consecutive faults"
  QUAR --> CAL : "authenticated diagnostic routine"
  CAL --> INIT : "signed calibration committed"
```
