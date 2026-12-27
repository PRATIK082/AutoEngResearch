# ECU-AD-GNSS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

## 5. Software Architecture, Power/Signal Path and Mode Logic (SWE.2 / SWE.3)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `SWC-AD-GNSS-RF` | Dual RF chains, antenna current supervision, RTCM correction decode and authentication metadata | ASIL-B | `HPC-ADAS` ASIL-B partition + Classic safety MCU antenna monitor | 10 ms periodic + event-driven correction *(illustrative)* | Multi-band RF samples, antenna current, correction bearer | `GnssObservables`, `AntennaStatus`, `CorrectionState` |
| `SWC-AD-GNSS-INT` | Spoofing, meaconing, jamming and integrity verdict supervision | ASIL-D wrapper | `HPC-ADAS` ASIL-B partition with lockstep safety monitor | 20 ms periodic *(illustrative)* | `GnssObservables`, C/N0, AGC, baseline, innovation residuals, auth status | `IntegrityVerdict`, `SpoofJamFlags`, Dem events |
| `SWC-AD-GNSS-POS` | RTK resolver, tightly coupled GNSS/INS filter and bounded dead-reckoning | ASIL-B | `HPC-ADAS` ASIL-B partition | 20 ms periodic *(illustrative)* | `GnssObservables`, `IntegrityVerdict`, IMU, wheel speed, map lane | `PvtState`, accuracy bound, ambiguity-fix state, `GnssHealth` |
| `SWC-AD-GNSS-TIME` | 1PPS/ToA time discipline, step detection and dual-inverted time-valid gate | ASIL-D | `HPC-ADAS` ASIL-B partition + Classic safety MCU | 1 Hz strobe + 10 ms status *(illustrative)* | Validated UTC time, `IntegrityVerdict`, local oscillator | `TimeValid` strobe to `ECU-NW-TSYNC`, drift/freeze status |
| `SWC-AD-GNSS-DIA` | UDS/Dcm/Dem, signed calibration, variant manifest and A/B rollback | QM / ASIL-B safety wrapper | `HPC-ADAS` diagnostic partition + HSM interface | Event-driven + 100 ms monitor *(illustrative)* | Tester requests, HSM, NvM, OTA slot status | DTC/DID/RID responses, calibration commit, config lock |

Diagram D6 — Cross-SWC integrity decision flow (traces `REQ-AD-GNSS-FUN-001..005`, `REQ-AD-GNSS-SAF-002`, `REQ-AD-GNSS-SAF-003`):

```mermaid
flowchart TD
    A["Dual-band RF observables and RTCM corrections"] --> B{"Correction authentication and age OK?"}
    B -->|"no"| Z["Discard corrections and set CORRECTION_UNAUTH"]
    B -->|"yes"| C{"Antenna currents and dual-chain C/N0 plausible?"}
    Z --> C
    C -->|"no"| Y["Quarantine faulty chain set ANTENNA_FAULT"]
    C -->|"yes"| D["SWC-AD-GNSS-RF publishes observables"]
    D --> E["SWC-AD-GNSS-INT checks AGC baseline residuals and INS innovation"]
    E --> F{"Spoof jam or time step suspected?"}
    F -->|"yes"| G["RF quarantine set SPOOF_SUSPECTED or JAM_DETECTED"]
    F -->|"no"| H["SWC-AD-GNSS-POS RTK solve and tight INS coupling"]
    G --> H
    H --> I{"Accuracy bound and dead-reckoning timer within ODD limit?"}
    I -->|"yes"| J["Publish PvtState with integrity mask"]
    I -->|"no"| K["Set LOCALISATION_UNAVAILABLE and escalate to ECU-AD-ODD"]
    J --> L{"Time valid and UTC traceable?"}
    L -->|"yes"| M["SWC-AD-GNSS-TIME asserts 1PPS TimeValid"]
    L -->|"no"| N["Deassert TimeValid and hold local oscillator"]
    Y --> H
```

Diagram D7 — Spoofing / jamming detection and ODD escalation sequence (traces `REQ-AD-GNSS-FUN-004`, `REQ-AD-GNSS-SAF-002`, `STP-AD-GNSS-002`):

```mermaid
sequenceDiagram
    participant ANT as "Roof dual-antenna module"
    participant RF as "SWC-AD-GNSS-RF"
    participant INT as "SWC-AD-GNSS-INT"
    participant POS as "SWC-AD-GNSS-POS"
    participant ODD as "ECU-AD-ODD"
    participant SF as "ECU-AD-SF"
    participant DEM as "ECU-SY-DEM"
    ANT->>RF: "Multi-band observables and antenna currents"
    RF->>INT: "C/N0 AGC per-band residuals and auth status"
    INT->>POS: "IntegrityVerdict nominal"
    POS->>ODD: "PvtState with accuracy bound"
    Note over ANT,INT: "Fault injection: gradual meaconing with 0.3 m per cycle drift"
    ANT->>RF: "Overpowered replayed observables and AGC step"
    RF->>INT: "C/N0 step and dual-antenna baseline residual"
    INT->>SF: "Request lane-feature and map plausibility"
    SF-->>INT: "Lane geometry disagrees with PVT drift"
    INT->>POS: "IntegrityVerdict SPOOF_SUSPECTED and RF quarantine"
    POS->>ODD: "INS-only PvtState enlarged bound DEGRADED within 20 ms assumption"
    INT->>DEM: "Report spoof event DTC and security log"
    ODD->>ODD: "Evaluate ODD exit and transition demand"
```

Diagram D8 — `ECU-AD-GNSS` operating state machine (traces `REQ-AD-GNSS-SAF-002`, `REQ-AD-GNSS-DIA-001`, `UC-AD-GNSS-006`):

```mermaid
stateDiagram-v2
    state "BOOT_SECURE signed boot and HSM init" as BOOT
    state "ACQUIRE cold sky search and RTCM auth" as ACQ
    state "RTK_FIX dual-antenna carrier phase fix" as FIX
    state "RTK_FLOAT multi-band float or code differential" as FLOAT
    state "DEAD_RECKON INS wheel speed and map aiding" as DR
    state "RF_QUARANTINE spoof jam or antenna fault" as QUAR
    state "UNAVAILABLE no trusted PVT or time" as UNAV
    state "SERVICE UDS diagnostics and signed calibration" as SERV
    [*] --> BOOT
    BOOT --> UNAV : "signature or manifest invalid"
    BOOT --> ACQ : "secure boot pass"
    ACQ --> UNAV : "correction trust anchor invalid"
    ACQ --> FIX : "signed corrections and dual chain healthy"
    ACQ --> FLOAT : "single antenna or corrections stale"
    FIX --> FLOAT : "ambiguity fix lost"
    FIX --> DR : "RF anomaly or short outage"
    FLOAT --> DR : "correction loss or jam detected"
    FIX --> QUAR : "spoof or time step confirmed"
    FLOAT --> QUAR : "jamming or RF desense confirmed"
    QUAR --> DR : "RF quarantined INS within timer"
    QUAR --> UNAV : "INS innovation divergence or timer expiry"
    DR --> FLOAT : "RF healthy for 500 ms assumption"
    DR --> UNAV : "dead-reckoning timer expired"
    FLOAT --> UNAV : "antenna fault and INS unavailable"
    UNAV --> SERV : "authenticated diagnostic session"
    SERV --> BOOT : "signed A/B slot or calibration committed"
```

Diagram D9 — gPTP time-source validation and dual-domain failover sequence (traces `REQ-AD-GNSS-FUN-005`, `REQ-AD-GNSS-PRF-003`, `REQ-AD-GNSS-IF-004`, D7 G3):

```mermaid
sequenceDiagram
    participant RF as "SWC-AD-GNSS-RF"
    participant INT as "SWC-AD-GNSS-INT"
    participant TIME as "SWC-AD-GNSS-TIME"
    participant GM as "ECU-NW-TSYNC primary domain"
    participant HB as "HPC-ADAS secondary domain hot standby"
    participant ISL as "SAFETY-ISLAND time checker"
    RF->>INT: "UTC time flags and leap second validity"
    INT->>TIME: "IntegrityVerdict time trusted"
    TIME->>GM: "1PPS and ToA with TimeValid strobe"
    GM->>ISL: "802.1AS-2025 domain time and skew TLV"
    Note over RF,GM: "Fault injection: 2 ms UTC step from spoofed time message"
    RF->>INT: "Clock offset discontinuity and C/N0 anomaly"
    INT->>TIME: "Reject time update and deassert TimeValid"
    TIME--xGM: "No discipline pulse"
    GM->>HB: "Time-integrity skew rejection and hot standby takeover"
    HB->>ISL: "Secondary domain time with drift tracking"
    ISL->>ISL: "Reject high-skew update and check local oscillator holdover"
```

---
