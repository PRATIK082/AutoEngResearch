# SWC-PEPS-RANGING

**Parent ECU:** `ECU-BD-PEPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-peps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md).

### 6.1 `SWC-PEPS-RANGING` — LF/UWB Ranging & Key Localisation

**Responsibility.** Acquire LF RSSI, BLE RSSI, handle capacitive state and IEEE 802.15.4z HRP-ERDEV UWB DS-TWR ranges with STS, filter outliers and classify each key into `OUTSIDE`, `APPROACH` or `INTERIOR` zones with hysteresis *[Ref 5, Ref 6]*. Owns antenna health supervision and range plausibility; never decides authorisation alone.

#### 6.1.1 Block architecture (SWE.2)

Diagram 3 traces `SWE2-PEPS-001`, `REQ-PEPS-IF-003` and `REQ-PEPS-PT-001`.

```mermaid
flowchart LR
  subgraph IN["Sensor ports via RTE"]
    UWBIN["UWB timestamp and STS correlation port"]
    LFIN["LF RSSI and handle capacitance port"]
    BLEIN["BLE RSSI and link quality port"]
    CFG["Variant anchor map and trim DID port"]
  end
  subgraph MOD["SWC-PEPS-RANGING internal modules"]
    PRE["Timestamp scaling range validity and CRC check"]
    DS["DS-TWR estimator per anchor"]
    MED["Median filter and LOS NLOS plausibility"]
    ZONE["Zone classifier with hysteresis timer"]
    ANT["Antenna open short and timeout monitor"]
  end
  subgraph OUT["Published ports"]
    RANGEOUT["Per-key per-anchor range cm and quality"]
    ZONEOUT["Zone enum confidence and freshness"]
    DIAGOUT["Dem antenna and ranging events"]
  end
  UWBIN --> PRE
  LFIN --> PRE
  BLEIN --> PRE
  CFG --> ZONE
  PRE --> DS
  DS --> MED
  MED --> ZONE
  PRE --> ANT
  ANT --> DIAGOUT
  ZONE --> ZONEOUT
  MED --> RANGEOUT
```

#### 6.1.2 Decision flowchart (SWE.1 / SWE.3)

Diagram 4 realises `REQ-PEPS-FN-001`, `REQ-PEPS-IF-004` and `REQ-PEPS-SE-001`; the 30 ms median window and 50 ms zone debounce are *(illustrative)*.

```mermaid
flowchart TD
  START["Receive frame batch from configured anchors"] --> C1{"Frame CRC counter and STS correlation pass"}
  C1 -->|"No"| REJECT["Discard frame and increment anomaly counter"]
  C1 -->|"Yes"| C2{"DS-TWR timestamps within physical window"}
  C2 -->|"No"| REJECT
  C2 -->|"Yes"| CALC["Compute range cm and apply antenna trim offset"]
  CALC --> C3{"Range consistent with LF coarse zone"}
  C3 -->|"No"| FLAG["Mark NLOS or relay suspect and suppress zone update"]
  C3 -->|"Yes"| FILT["Three-sample median filter 30 ms window"]
  FILT --> C4{"Zone boundary exceeded for debounce 50 ms"}
  C4 -->|"No"| HOLD["Hold previous zone"]
  C4 -->|"Yes"| UPDATE["Update OUTSIDE APPROACH or INTERIOR zone"]
  REJECT --> C5{"Anomaly count exceeds calibrated limit"}
  FLAG --> C5
  C5 -->|"Yes"| DTC["Report Dem ranging anomaly and invalidate zone"]
  C5 -->|"No"| HOLD
  UPDATE --> PUB["Publish range zone freshness and quality"]
  HOLD --> PUB
```

#### 6.1.3 Interaction sequence (SYS.2 / SWE.2)

Diagram 5 realises `REQ-PEPS-PT-001`, `REQ-PEPS-SE-001` and `UC-PEPS-01`.

```mermaid
sequenceDiagram
  participant KEY as Smart key or digital key device
  participant ANC as UWB anchor front-end
  participant RNG as SWC-PEPS-RANGING
  participant AUTH as SWC-PEPS-AUTH
  participant DEM as Dem and NvM
  KEY->>ANC: LF wake and UWB poll request with STS index
  ANC->>RNG: Poll response and four-way DS-TWR timestamps
  RNG->>RNG: Verify CRC counter STS correlation and physical window
  alt Frame invalid or STS mismatch
    RNG->>DEM: Report UWB anomaly DTC with anchor ID and RSSI
    RNG->>AUTH: Publish range invalid flag and deny localisation
  else Frames valid
    RNG->>RNG: Median filter and multi-anchor zone classification
    RNG->>AUTH: Publish range cm zone enum confidence and freshness
    AUTH->>RNG: Acknowledge distance-bound gate result
  end
```

#### 6.1.4 State machine (SWE.3)

Diagram 6 covers normal, degraded and safe states of `SWC-PEPS-RANGING` (`REQ-PEPS-PT-003`, `REQ-PEPS-DI-003`).

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_POLL: LF BLE or handle wake
  WAKE_POLL --> RANGING_ACTIVE: Anchor frames valid
  WAKE_POLL --> ANCHOR_FAULT: Anchor timeout or open short
  RANGING_ACTIVE --> ZONE_CONFIRMED: Hysteresis elapsed
  ZONE_CONFIRMED --> RANGING_ACTIVE: New poll cycle
  RANGING_ACTIVE --> RELAY_SUSPECT: STS mismatch or inconsistent range
  RELAY_SUSPECT --> RANGING_ACTIVE: Consistent frames recovered and counter cleared
  ANCHOR_FAULT --> DEGRADED_LF: Configured anchor count below quorum
  DEGRADED_LF --> RANGING_ACTIVE: Anchor health restored
  DEGRADED_LF --> SAFE_INVALID: LF coarse check fails
  RELAY_SUSPECT --> SAFE_INVALID: Anomaly threshold exceeded
  SAFE_INVALID --> SLEEP: Wake inactivity timer elapsed
  ZONE_CONFIRMED --> SLEEP: Wake inactivity timer elapsed
```

#### 6.1.5 Inputs, outputs, scheduling and calibration

| Direction | Port / signal | Type and unit | Timing / protection |
|---|---|---|---|
| Input | `UwbTimestamps[]`, `StsCorr[]` | 4 x uint64 counter ticks, uint8 quality per anchor | 10 ms cyclic; CRC + frame counter *[Ref 5]* |
| Input | `LfRssi[]`, `HandleCap`, `BleRssi` | int8 dBm, uint16 raw ADC, int8 dBm | 20 ms LIN/CAN FD cycle; timeout 150 ms *(illustrative)* |
| Input | `AnchorMap`, `TrimOffset[]` | variant-generated DID, int16 cm | Authenticated NVM with CRC |
| Output | `RangeCm[]`, `ZoneEnum`, `RangeQuality` | uint16 cm, enum, uint8 | 10 ms to `SWC-PEPS-AUTH`; E2E Profile 2 *(illustrative)* |
| Output | `RangingEvent` | Dem event ID + snapshot | On anomaly, rate-limited *(illustrative)* |

**Scheduling.** 10 ms cyclic runnable `Rng_MainFunction` with WCET at most 2 ms *(illustrative)*; triggered `Rng_WakeHandler` on LF/BLE edge with latency at most 100 ms *(illustrative)*. LF antenna scan is round-robin over enabled channels so total wake duty meets the quiescent target (`REQ-PEPS-PT-003`).

**Calibration (DID / `0x31` routine).** Per-anchor range offset in cm *(illustrative: -15..+15 cm)*, LF wake threshold in dBm *(illustrative)*, zone hysteresis in cm and 50 ms *(illustrative)*, median window 3 samples *(illustrative)*, NLOS consistency margin in cm *(illustrative)*. All parameters stored with CRC and authenticated `0x2E` write gate.

#### 6.1.6 Failure modes and DTC / UDS

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS service |
|---|---|---|---|---|
| UWB anchor open / short circuit | LF driver current sense and antenna health monitor | Disable affected anchor; require remaining anchor quorum | `B1A01` Antenna circuit open/short | `0x19`, `0x22` DID snapshot |
| UWB ranging timeout / no STS | Frame counter gap + STS correlation below threshold | Invalidate zone; deny access/start | `B1A02` UWB ranging timeout | `0x19`, `0x14` |
| Relay suspect / NLOS inconsistency | DS-TWR range vs LF coarse zone contradiction | Suppress zone update and raise security event | `B1A03` Ranging plausibility anomaly | `0x19`, `0x2A` if supported *(assumption)* |
| Stale LF/BLE responder signal | LIN/CAN FD timeout 150 ms *(illustrative)* | Hold last valid with freshness invalid flag; deny start | `U0140` Lost communication *(illustrative)* | `0x19`, `0x85` |

---
