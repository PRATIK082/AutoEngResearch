# ECU-AD-LID Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | AUTOSAR partitioning / hosting | Interface / signal-service contract |
|---|---|---|---|---|
| `SWC-AD-LID-LASERCTRL` (`LID-LaserCtrl`) | Eye-safety interlock, laser/APD bias control and optical/thermal health monitoring | ASIL-B | Sensor-head SEooC partition behind G5 secured gateway + Adaptive health service | In: `LaserCmd`, temperature, cover-glass heater state; Out: `FiringEnable`, `LaserHealth`, interlock status |
| `SWC-AD-LID-TDC` (`LID-TDC`) | Bounded TDC range/intensity conversion, saturation and out-of-range rejection | ASIL-B | FPGA / Adaptive ASIL-B partition on `HPC-ADAS` | In: `RawReturnSlice`, `FiringEnable`, signed TDC calibration; Out: `CalibratedPoints`, return-quality flags |
| `SWC-AD-LID-PTPSTAMP` (`LID-PtpStamp`) | 802.1AS hardware timestamp latch, scan-slice timebase and holdover supervision | ASIL-B | Adaptive ASIL-B partition + hardware PTP latch at `ZCU-FL` | In: `gPTP_TimeNs`, holdover flag, PPS; Out: `SliceTimestamp`, `TimebaseValid`, sync error DID |
| `SWC-AD-LID-PACKETISE` (`LID-Packetise`) | ISO 23150 point-cloud packetisation, CRC-32, partial-scan veto and UDS/DID/RID gateway | ASIL-B | Adaptive ASIL-B partition + Classic diagnostics bridge | In: `CalibratedPoints`, `SliceTimestamp`, `LaserHealth`, UDS requests; Out: `PointCloud` DDS, `SensorHealthInformationInterface`, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow with fail-safe branch (traces `REQ-LID-FUN-001..003`, `REQ-LID-SAF-002`, `REQ-LID-SAF-004`):

```mermaid
flowchart TD
  A["Laser firing and optical returns with hardware PTP stamp"] --> B{"Laser interlock and calibration bitstream valid?"}
  B -->|"no"| Z["Fail-silent point-cloud veto and U1A16 DTC"]
  B -->|"yes"| C{"Scan slice complete and timestamp valid?"}
  C -->|"no"| Y["Partial-scan veto and set LID_DEGRADED"]
  C -->|"yes"| D["LASERCTRL and TDC bounded range conversion"]
  D --> E{"Saturation, aerosol and thermal quality within bounds?"}
  E -->|"no"| Y
  E -->|"yes"| F["PACKETISE ISO 23150 point cloud and CRC-32"]
  F --> G{"DDS QoS deadline and MACsec healthy?"}
  G -->|"no"| Z
  G -->|"yes"| H["Publish PointCloud and SensorHealthInformationInterface"]
```

Diagram D6 — Nominal cycle and fault-injection sequence (traces `REQ-LID-PRF-001`, `REQ-LID-PRF-002`, `REQ-LID-SAF-002`, `STP-LID-008`):

```mermaid
sequenceDiagram
  participant HEAD as "Optical head and TDC"
  participant ZCU as "ZCU-FL and 1000BASE-T1"
  participant ST as "SWC-AD-LID-PTPSTAMP"
  participant PK as "SWC-AD-LID-PACKETISE"
  participant SF as "ECU-AD-SF"
  participant DC as "ECU-AD-DC"
  HEAD->>ZCU: "Raw return slice with hardware capture pulse"
  ZCU->>ST: "802.1AS timebase and slice pulse"
  ST->>PK: "SliceTimestamp and TimebaseValid"
  HEAD->>PK: "CalibratedPoints over 1000BASE-T1"
  PK->>SF: "PointCloud DDS with CRC-32 and QoS deadline"
  PK->>DC: "SensorHealthInformationInterface"
  Note over HEAD,DC: "Fault injection: truncated scan and timestamp jump"
  HEAD-->>PK: "Partial sector returns and 150 ms timeout"
  ST-->>PK: "gPTP holdover expired"
  PK->>SF: "Partial-scan veto and no publication"
  PK->>DC: "LID_DEGRADED and U1A80"
```

Diagram D7 — `ECU-AD-LID` operating state machine (traces `REQ-LID-SAF-002`, `REQ-LID-DIA-001`, `UC-LID-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed bitstream and boot" as BOOT
  state "CALIB_CHECK signed intrinsics and extrinsics" as CALIB
  state "SYNC_LOCK gPTP holdover and laser interlock" as SYNC
  state "ACTIVE_FULL full point cloud publication" as FULL
  state "ACTIVE_DEGRADED aerosol or soiling flags" as DEG
  state "VETO partial scan or timestamp invalid" as VETO
  state "FAIL_SILENT no point-cloud publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "bitstream or signature invalid"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and eye-safety interlock closed"
  FULL --> DEG : "aerosol backscatter or cover-glass soiling"
  DEG --> FULL : "quality recovered for 500 ms assumption"
  FULL --> VETO : "partial scan or timestamp jump"
  DEG --> VETO : "150 ms timeout"
  VETO --> FULL : "complete healthy scan recovered"
  VETO --> SILENT : "repeated veto or laser APD fault"
  FULL --> SILENT : "CRC-32 or thermal fault debounce trip"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
