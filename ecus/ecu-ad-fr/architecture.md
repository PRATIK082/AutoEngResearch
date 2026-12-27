# ECU-AD-FR Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-fr.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `FR-MMICCtrl` | FMCW chirp scheduling, TX/RX channel config, radome heater, MMIC/PLL supervision | ASIL-B | `ZCU-FL/FR` Classic power-safe partition | 10 ms control + chirp trigger *(illustrative)* | Chirp config, temperature, VSWR, eFuse status | ADC sample buffers, `MMICHealth`, heater request |
| `FR-DopplerDSP` | Range/Doppler/angle FFT, CFAR, clustering, interference detection | ASIL-B | `ZCU-FL/FR` DSP partition | 20–60 ms frame *(illustrative)* | ADC buffers, static window coefficients | `RadarDetection`, `RadarCluster`, `DSPHealth` |
| `FR-ObjGen` | Track association, RCS/covariance estimation, gPTP stamping, ISO 23150 formatting | ASIL-B | `ZCU-FL/FR` Classic safety partition | 20–60 ms frame | `RadarDetection`, `RadarCluster`, gPTP time | `RadarObjectList`, `SensorHealthInformation` |
| `FR-E2ETx` | E2E Profile 5 + SecOC protection, CAN FD / 100BASE-T1 publication, UDS/Dem interface | ASIL-B / CAL 2 | `ZCU-FL/FR` Classic communication partition | 10 ms + frame event | `RadarObjectList`, health flags, UDS requests | `RadarObjectsTx`, DTC/DID/RID, `RadarHealth` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-FR-FUN-001..004`, `REQ-FR-SAF-002`, `REQ-FR-SAF-004`):

```mermaid
flowchart TD
  A["Chirp trigger and MMIC status"] --> B{"PLL temperature and heater OK?"}
  B -->|"no"| Z["Fail-silent object output and set U1A1C"]
  B -->|"yes"| C["FR-DopplerDSP FFT CFAR cluster"]
  C --> D{"Detection and cluster caps respected?"}
  D -->|"no"| Y["Truncate and set sensor-performance flag"]
  D -->|"yes"| E["FR-ObjGen track and gPTP stamp"]
  Y --> E
  E --> F{"Timestamp and ISO 23150 health OK?"}
  F -->|"no"| Z
  F -->|"yes"| G["FR-E2ETx E2E Profile 5 and SecOC"]
  G --> H{"E2E and link status OK?"}
  H -->|"no"| Z
  H -->|"yes"| I["Publish RadarObjects and SensorHealth"]
```

Diagram D6 — Chirp-to-publication and radome-icing fault sequence (traces `REQ-FR-PRF-001`, `REQ-FR-IF-003`, `STP-FR-006`):

```mermaid
sequenceDiagram
  participant MMIC as "FR-MMICCtrl"
  participant DSP as "FR-DopplerDSP"
  participant OBJ as "FR-ObjGen"
  participant TX as "FR-E2ETx"
  participant RC as "ECU-AD-RC"
  participant DC as "ECU-AD-DC"
  MMIC->>DSP: "ADC samples and chirp capture time"
  DSP->>OBJ: "RadarDetection and RadarCluster"
  OBJ->>TX: "RadarObjectList and ISO 23150 health"
  TX->>RC: "100BASE-T1 objects with E2E and SecOC"
  TX->>DC: "RadarHealth OK"
  Note over MMIC,DC: "Fault injection: radome icing and E2E counter jump"
  MMIC->>TX: "Thermal attenuation and heater fault"
  TX->>RC: "SensorExternalDisturbed and U1A93"
  TX->>DC: "Radar source DEGRADED bit"
```

Diagram D7 — `ECU-AD-FR` operating state machine (traces `REQ-FR-SAF-002`, `REQ-FR-DIA-001`, `UC-FR-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and MMIC BIST" as BOOT
  state "CALIB_CHECK alignment hash and variant" as CALIB
  state "HEATER_WARM radome de-icing and gPTP lock" as WARM
  state "ACTIVE_FULL chirp DSP object publication" as FULL
  state "ACTIVE_DEGRADED reduced power or interference flag" as DEG
  state "FAIL_SILENT no radar object publication" as SILENT
  state "SERVICE UDS diagnostics and alignment" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or MMIC BIST failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "alignment hash or manifest invalid"
  CALIB --> WARM : "signed alignment accepted"
  WARM --> SILENT : "100 ms holdover expired assumption"
  WARM --> FULL : "gPTP lock and radome clear"
  FULL --> DEG : "interference or heater fault flagged"
  DEG --> FULL : "clean spectrum and heater healthy for 500 ms assumption"
  DEG --> SILENT : "E2E debounce or MMIC fault trip"
  FULL --> SILENT : "PLL fault or timestamp jump"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or alignment committed"
```

---
