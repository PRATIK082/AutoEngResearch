# SWC-NW-CGW-TSN

**Parent ECU:** `ECU-NW-CGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

### 4.2 `SWC-NW-CGW-TSN` — TSN / GCL & gPTP Timebase Manager

**Role:** Bridges the `ECU-NW-TSYNC` grandmaster timebase into `ECU-NW-CGW` `StbM`, validates and loads 802.1Qbv GCLs, configures 802.1Qci per-stream filters/policers and 802.1CB FRER stream identification, and publishes `syncStatus` to AP/CP consumers. **Standards:** IEEE 802.1AS-2025 (gPTP, best timeTransmitter selection, phase/frequency discontinuity indication), IEEE 802.1DG-2025 automotive TSN profile, 802.1Qbv/Qci/Qbu, 802.1CB, 802.1ASdm-2024 hot standby. **Safety:** ASIL-D timebase distribution *(assumption)*.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | gPTP `Sync`, `Follow_Up`, `Announce`, 1PPS from `ECU-NW-TSYNC`, GNSS validity | `StbM` time base, `syncStatus`, PHC timestamp to PFE/GMAC | IEEE 802.1AS-2025; `StbM` time base; drift discontinuity flag |
| Schedule | Signed Qbv GCL, Qci policer and FRER stream-ID tables | PFE/GMAC register configuration | CRC-protected; measured burst-profile derived |
| Plane | Ring A/B link status, FRER sequence numbers | Active plane selection, duplicate elimination hints | 802.1CB FRER; 802.1Qci PSFP |
| Fault | Holdover timer, GCL CRC, sync deadline | `Dem` events, degraded-mode flags | Dual-inverted sync-validity state |

**Scheduling:** `Runnable_GPTP_Rx` event-driven on PHC interrupt; `Runnable_GCL_Apply` aligned to 1 ms GCL cycle *(assumption)* on M7 lockstep; `Runnable_HoldoverMonitor` 10 ms *(illustrative)*; WCET <= 0.8 ms *(illustrative)*, CPU <= 18 % *(illustrative)*.

**Calibration / configuration:** GCL cycle 1 ms *(assumption)*, guard band 10 us *(illustrative)*, class-A window 250 us *(illustrative)*, holdover <= 30 s *(illustrative)*, sync accuracy budget <= 1 us over <= 7 hops *(illustrative; IEEE 802.1AS baseline)*, FRER path A/B stream IDs, Qci token bucket committed burst *(illustrative)*, 802.1ASdm hot-standby drift TLV enable *(assumption)*.

```mermaid
flowchart TD
  subgraph SOURCES["Time and config sources"]
    GM["ECU-NW-TSYNC gPTP grandmaster"]
    GNSS["GNSS 1PPS and holdover oscillator"]
    TBL["Signed GCL Qci and FRER tables"]
    RING["Ring A and Ring B PHY status"]
  end
  subgraph CORE["SWC-NW-CGW-TSN"]
    BMCA["BMCA and hot-standby arbitration"]
    PHC["PHC and StbM time base"]
    HOLD["Holdover and discontinuity monitor"]
    GCL["GCL validation and Qbv loader"]
    PSFP["Qci policer and FRER stream config"]
    FLAG["Dual-inverted syncStatus"]
  end
  subgraph HW["Switch fabric"]
    PFE["PFE2 and GMAC 802.1Qbv Qbu"]
    AP["HPC-ADAS fusion time check"]
  end
  GM --> BMCA
  GNSS --> HOLD
  HOLD --> BMCA
  BMCA --> PHC
  PHC --> FLAG
  TBL --> GCL
  TBL --> PSFP
  GCL --> PFE
  PSFP --> PFE
  RING --> PSFP
  PHC --> PFE
  FLAG --> AP
```

```mermaid
flowchart TD
  START["Timebase or schedule event"]
  GCLC{"Signed GCL and Qci table CRC valid"}
  BMCA{"Best timeTransmitter or hot standby healthy"}
  PPS{"GNSS 1PPS plausible"}
  HOLD{"Holdover within 30 s limit"}
  APPLY["Apply Qbv GCL and Qci policers with FRER paths"]
  SYNC["Publish StbM and syncStatus true"]
  DEGRADE["Publish syncStatus false and inhibit time-critical fusion"]
  START --> GCLC
  GCLC -->|"No"| APPLY
  GCLC -->|"Yes"| BMCA
  BMCA -->|"No"| DEGRADE
  BMCA -->|"Yes"| PPS
  PPS -->|"Yes"| SYNC
  PPS -->|"No"| HOLD
  HOLD -->|"Yes"| DEGRADE
  HOLD -->|"No"| DEGRADE
  SYNC --> APPLY
```

Note: on GCL CRC mismatch the manager retains the last-known-good schedule *(illustrative fail-closed policy)* before continuing the timebase check.

```mermaid
sequenceDiagram
  participant GNSS as "GNSS 1PPS source"
  participant TS as "ECU-NW-TSYNC grandmaster"
  participant MG as "SWC-NW-CGW-TSN"
  participant PFE as "PFE and GMAC GCL"
  participant ADS as "HPC-ADAS fusion"
  participant DEM as "Dem"
  GNSS->>TS: "1PPS and GNSS validity"
  TS->>MG: "802.1AS Sync and Follow_Up"
  MG->>MG: "BMCA select best timeTransmitter"
  MG->>PFE: "Load validated Qbv GCL and Qci policers"
  MG->>ADS: "StbM time with syncStatus true"
  Note over GNSS,DEM: "Fault injection: 1PPS loss and ring A link fault"
  GNSS--xTS: "1PPS invalid"
  TS->>MG: "Announce with discontinuity indication"
  MG->>MG: "Enter holdover within 30 s limit"
  PFE->>PFE: "802.1CB FRER failover to ring B"
  MG->>ADS: "syncStatus false and holdover flag"
  ADS->>ADS: "Reject time-stamped fusion frames"
  MG->>DEM: "Dem_ReportErrorStatus CGW_TIME_SYNC_DEGRADED"
  TS->>MG: "Peer grandmaster elected after BMCA"
  MG->>ADS: "syncStatus true after phase resync"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> GRANDMASTER_SYNC: "Best timeTransmitter selected and GCL CRC OK"
  INIT --> HOT_STANDBY: "802.1ASdm hot standby active"
  GRANDMASTER_SYNC --> HOT_STANDBY: "Peer timeTransmitter takes over"
  GRANDMASTER_SYNC --> HOLDOVER: "1PPS lost and holdover timer running"
  HOLDOVER --> GRANDMASTER_SYNC: "1PPS restored within holdover limit"
  HOLDOVER --> TIME_INVALID: "Holdover expired or phase discontinuity unrecoverable"
  HOT_STANDBY --> GRANDMASTER_SYNC: "BMCA election wins"
  TIME_INVALID --> GRANDMASTER_SYNC: "Valid timebase re-acquired"
  GRANDMASTER_SYNC --> GCL_LKG: "GCL CRC mismatch"
  GCL_LKG --> GRANDMASTER_SYNC: "Signed schedule reloaded"
  TIME_INVALID --> SAFE_GATE: "ADS active and timebase invalid"
  SAFE_GATE --> GRANDMASTER_SYNC: "Minimum risk manoeuvre complete"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| GNSS 1PPS loss | GNSS validity flag + holdover timer <= 30 s *(illustrative)* | Holdover, then BMCA peer re-election, `syncStatus false` | `CGW_TIME_SYNC_DEGRADED`; `0x22` DID for timebase state |
| Phase / frequency discontinuity | IEEE 802.1AS-2025 discontinuity TLV | Inhibit time-stamped fusion distribution until resync | `CGW_TIME_DISCONTINUITY` |
| Qbv GCL or Qci table CRC failure | Load-time CRC | Retain last-known-good GCL; shed best-effort queues first | `CGW_GCL_CRC` |
| Ring A or B loss | PHY link status + FRER sequence gap | 802.1CB FRER switchover to surviving plane | `CGW_BACKBONE_PLANE_LOSS` |
| 802.1Qci policer violation | Per-stream token bucket overflow | Drop offending stream, mirror to IDS | `CGW_STREAM_POLICE_DROP` |

---
