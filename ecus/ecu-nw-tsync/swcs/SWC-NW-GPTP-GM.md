# SWC-NW-GPTP-GM

**Parent ECU:** `ECU-NW-TSYNC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

### 4.1 `SWC-NW-GPTP-GM` — gPTP Primary Grandmaster & Time Transmitter

**Role:** Implements the IEEE 802.1AS-2025 primary gPTP time transmitter with PHC-disciplined `Sync`, `Follow_Up` and `Announce` generation and pDelay responsiveness; supports BTCA / BMCA for volume variants and static external port configuration for ADS dual-domain hot standby. **Safety/security:** ASIL-D timebase *(illustrative)*. **Status**: Approved · `**Implements**: REQ-TSYNC-FR-001, REQ-TSYNC-PERF-001, REQ-TSYNC-IF-001, REQ-TSYNC-SEC-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Clock | Disciplined PHC from `SWC-NW-TSYNC-GNSS`, holdover drift bound | Qualified primary time scale | IEEE 802.1AS-2025 timeTransmitter |
| Protocol | `Announce`, pDelay requests from bridges/end stations | `Sync`, `Follow_Up`, `Announce`, pDelay responses | Static external port config (ADS) or BTCA (volume) |
| Config | Signed domain number, `syncInterval`/`announceInterval`, asymmetry compensation | Port state and domain activation | HSM CRC + signature; `0x29` gated update |

**Scheduling:** `Runnable_GPtpSyncTx` aligned to `syncInterval` *(illustrative: 125 ms; calibrated per 802.1DG-2025 profile)*; `Runnable_AnnounceTx` aligned to `announceInterval`; `Runnable_PhcSteer` 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Time and configuration"]
    PHC["Disciplined PHC and oscillator quality"]
    GNSSQ["1PPS qualification and holdover flag"]
    CFG["Signed domain and port config"]
    RX["gPTP Announce and pDelay requests"]
  end
  subgraph CORE["SWC-NW-GPTP-GM"]
    PORT["BTCA or static external port configuration"]
    STEER["Bounded PHC steering and drift guard"]
    TX["Sync Follow Up and Announce generator"]
    PDELAY["pDelay responder and asymmetry table"]
    FLAG["Time quality and syncStatus output"]
    SEV["SEv and Dem report"]
  end
  subgraph OUT["Outputs"]
    SW["ECU-NW-SW primary domain"]
    STB["SWC-NW-TSYNC-STBM"]
  end
  PHC --> STEER
  GNSSQ --> STEER
  CFG --> PORT
  RX --> PORT
  PORT --> TX
  PORT --> PDELAY
  STEER --> TX
  STEER --> FLAG
  TX --> SW
  PDELAY --> SW
  FLAG --> STB
  STEER -->|"Drift or phase jump exceeds bound"| SEV
```

```mermaid
flowchart TD
  START["PHC discipline or gPTP port event"]
  QUAL{"1PPS or holdover quality accepted"}
  MODE{"ADS static port config or volume BTCA"}
  ROLE{"Selected as primary timeTransmitter"}
  DRIFT{"Steering delta within bounded rate"}
  TX["Transmit qualified Sync Follow Up Announce"]
  HOLD["Freeze steering and publish quality degradation"]
  PASSIVE["Remain passive timeReceiver or hot standby"]
  START --> QUAL
  QUAL -->|"No"| HOLD
  QUAL -->|"Yes"| MODE
  MODE --> ROLE
  ROLE -->|"No"| PASSIVE
  ROLE -->|"Yes"| DRIFT
  DRIFT -->|"Yes"| TX
  DRIFT -->|"No"| HOLD
```

```mermaid
sequenceDiagram
  participant GNSS as "SWC-NW-TSYNC-GNSS"
  participant GM as "SWC-NW-GPTP-GM"
  participant SW as "ECU-NW-SW time aware bridges"
  participant ES as "HPC-ADAS end station"
  participant DEM as "Dem and IdsM"
  GNSS->>GM: "Qualified 1PPS and oscillator holdover bound"
  GM->>GM: "Bounded PHC steering and port role selection"
  GM->>SW: "Sync Follow Up Announce primary domain"
  SW->>ES: "Forward with residence time correction"
  ES->>SW: "pDelay request"
  SW->>GM: "pDelay request and asymmetry metadata"
  GM->>ES: "pDelay response via bridge"
  Note over GNSS,DEM: "Fault injection: 1PPS phase jump beyond plausibility"
  GNSS->>GM: "1PPS invalid holdover active"
  GM->>DEM: "Report TSYNC_HOLDOVER_ACTIVE and degraded time quality"
  GM->>ES: "Announce quality degradation and discontinuity indication"
```

```mermaid
stateDiagram-v2
  [*] --> FREE_RUN
  FREE_RUN --> DISCIPLINING: "1PPS qualified and steering within bound"
  DISCIPLINING --> PRIMARY_ACTIVE: "TimeTransmitter port selected"
  PRIMARY_ACTIVE --> STATIC_CONFIG: "ADS external port configuration active"
  PRIMARY_ACTIVE --> BTCA_ACTIVE: "Volume BTCA domain active"
  STATIC_CONFIG --> HOLDOVER: "1PPS lost and oscillator qualified"
  BTCA_ACTIVE --> HOLDOVER: "1PPS lost and oscillator qualified"
  HOLDOVER --> PRIMARY_ACTIVE: "1PPS requalified without discontinuity"
  HOLDOVER --> TIME_INVALID: "Holdover expired or drift bound exceeded"
  PRIMARY_ACTIVE --> TIME_INVALID: "Rogue Announce or phase jump"
  TIME_INVALID --> FREE_RUN: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| PHC steering rate violation | Bounded-rate comparator | Freeze steering, publish holdover/degraded quality | `TSYNC_PHC_FAULT`, `TSYNC_DISCONTINUITY` |
| Rogue `Announce` on safety domain | Static port ACL + time-integrity check | Reject rogue timeTransmitter, emit SEv/QSEv | `TSYNC_ROGUE_GM` QSEv |
| pDelay asymmetry out of calibration | Measured offset drift | Flag uncertainty, schedule recalibration | `TSYNC_PDELAY_ASYM` |

---
