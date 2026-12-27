# SWC-NW-TSYNC-GNSS

**Parent ECU:** `ECU-NW-TSYNC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

### 4.3 `SWC-NW-TSYNC-GNSS` — GNSS 1PPS Plausibility & OCXO/TCXO Holdover

**Role:** Qualifies GNSS 1PPS and time-of-day against spoof/jump/plausibility rules, steers the OCXO/TCXO with bounded slew rate, and implements oscillator holdover with drift estimation and explicit quality status. **Safety/security:** ASIL-D / SEC. **Status**: Approved · `**Implements**: REQ-TSYNC-PERF-003, REQ-TSYNC-SEC-001, REQ-TSYNC-SF-002, REQ-TSYNC-ENV-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| GNSS | 1PPS pulse, time-of-day, satellite count, spoof/jam indicator *(assumption)* | Qualified 1PPS or rejection reason | HSM-signed calibration thresholds |
| Oscillator | OCXO/TCXO frequency/temperature telemetry | Disciplined frequency control, holdover drift bound | Temperature-compensated drift model *(illustrative)* |
| Status | 1PPS jump, spoof alert, holdover timer | `SYNCED` / `HOLDOVER` / `FREE_RUNNING` / `TIME_INVALID`, SEv/QSEv | Dual-inverted quality state |

**Scheduling:** `Runnable_GnssQualify` event-driven on 1PPS interrupt; `Runnable_OscSteer` 10 ms *(illustrative)*; `Runnable_HoldoverMonitor` 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["GNSS and oscillator inputs"]
    PPS["GNSS 1PPS and time of day"]
    IND["Satellite count and spoof jam indicators"]
    OSC["OCXO TCXO frequency and temperature"]
    CAL["Signed plausibility and holdover calibration"]
  end
  subgraph CORE["SWC-NW-TSYNC-GNSS"]
    PL["Jump rate and spoof plausibility"]
    STEER["Bounded frequency steering"]
    HOLD["Holdover timer and drift estimator"]
    QUAL["Dual-inverted clock quality"]
    SEV["SEv and Dem report"]
  end
  subgraph OUT["Outputs"]
    PHC["Disciplined PHC"]
    GM["SWC-NW-GPTP-GM"]
    STB["SWC-NW-TSYNC-STBM"]
  end
  PPS --> PL
  IND --> PL
  CAL --> PL
  OSC --> STEER
  OSC --> HOLD
  PL -->|"Qualified"| STEER
  PL -->|"Rejected"| HOLD
  STEER --> PHC
  HOLD --> PHC
  STEER --> QUAL
  HOLD --> QUAL
  QUAL --> GM
  QUAL --> STB
  PL --> SEV
  HOLD --> SEV
```

```mermaid
flowchart TD
  START["1PPS pulse or 1PPS timeout"]
  VALID{"GNSS validity and jump rate within bound"}
  SPOOF{"Spoof jam and satellite indicators clean"}
  HOLD{"Holdover timer and drift within calibrated budget"}
  LOCK["Disciplined SYNCED quality"]
  HOLDOVER["HOLDOVER quality with drift bound published"]
  INVALID["TIME_INVALID quality and SEv"]
  START --> VALID
  VALID -->|"No"| HOLD
  VALID -->|"Yes"| SPOOF
  SPOOF -->|"No"| HOLD
  SPOOF -->|"Yes"| LOCK
  HOLD -->|"Yes"| HOLDOVER
  HOLD -->|"No"| INVALID
```

```mermaid
sequenceDiagram
  participant GNSS as "GNSS receiver"
  participant Q as "SWC-NW-TSYNC-GNSS"
  participant OSC as "OCXO TCXO"
  participant GM as "SWC-NW-GPTP-GM"
  participant IDSM as "ECU-NW-FW IdsM"
  GNSS->>Q: "1PPS pulse ToD satellite count and validity"
  Q->>Q: "Jump rate and spoof plausibility check"
  Q->>OSC: "Bounded frequency steering command"
  OSC-->>Q: "Frequency and temperature telemetry"
  Q->>GM: "SYNCED quality and disciplined PHC"
  Note over GNSS,IDSM: "Fault injection: GNSS 1PPS spoof jump"
  GNSS->>Q: "1PPS with phase step beyond plausibility bound"
  Q--xGM: "Freeze steering and reject GNSS"
  Q->>OSC: "Switch to holdover drift estimator"
  Q->>GM: "HOLDOVER quality and drift bound"
  Q->>IDSM: "SEv TSYNC_GNSS_PLAUSIBILITY"
```

```mermaid
stateDiagram-v2
  [*] --> ACQUIRING
  ACQUIRING --> SYNCED: "1PPS valid spoof clean steering bounded"
  ACQUIRING --> HOLDOVER: "1PPS absent oscillator qualified"
  SYNCED --> HOLDOVER: "1PPS lost or spoof suspected"
  HOLDOVER --> SYNCED: "1PPS requalified without discontinuity"
  HOLDOVER --> TIME_INVALID: "Holdover timer expired or drift bound exceeded"
  SYNCED --> TIME_INVALID: "Oscillator fault"
  TIME_INVALID --> ACQUIRING: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| GNSS 1PPS phase jump / spoof indicator | Jump-rate and plausibility check | Reject GNSS, enter holdover, QSEv | `TSYNC_GNSS_PLAUSIBILITY` |
| GNSS antenna loss | 1PPS timeout | OCXO/TCXO holdover with drift bound | `TSYNC_HOLDOVER_ACTIVE` |
| Holdover expiry / oscillator drift | Holdover timer + temperature model | `TIME_INVALID`, ADS rejects stamped frames | `TSYNC_HOLDOVER_EXPIRED` |

---
