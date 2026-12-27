# SWC-AD-GNSS-POS

**Parent ECU:** `ECU-AD-GNSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

### 6.3 `SWC-AD-GNSS-POS` — RTK Resolver and Tightly Coupled GNSS/INS Positioning

**Role:** resolve RTK carrier-phase ambiguities, run the tightly coupled GNSS/INS/wheel-speed/map filter, bound dead-reckoning validity and publish ISO 23150-20 `PvtState` and `GnssHealth`. Traces `REQ-AD-GNSS-FUN-002`, `REQ-AD-GNSS-FUN-003`, `REQ-AD-GNSS-PRF-001`, `REQ-AD-GNSS-PRF-004`, `REQ-AD-GNSS-IF-001`, `UTP-AD-GNSS-001`.

**AUTOSAR partitioning:** Adaptive Application ASIL-B on `HPC-ADAS`, static memory pools and fixed-size state vector; safety verdict gating from `SWC-AD-GNSS-INT` is ASIL-D wrapper.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `GnssObservables`, `CorrectionState` | in | `SWC-AD-GNSS-RF` | 20 ms *(illustrative)* | pseudorange, phase, Doppler, correction age |
| `IntegrityVerdict` | in | `SWC-AD-GNSS-INT` | 20 ms *(illustrative)* | RF measurement accept / quarantine mask |
| `InsAiding`, `WheelSpeed`, `SteerAngle` | in | `ECU-AD-SF`, `ECU-CH-ESC`, `ECU-CH-EPS` | 10–20 ms *(illustrative)* | accelerations, angular rates, wheel pulses; E2E Profile 5 |
| `MapLaneConstraint` | in | `ECU-AD-MAP` | 100 ms *(illustrative)* | lane centre offset bound, map tile age |
| `PvtState` | out | `ECU-AD-SF`, `ECU-AD-MAP`, `ECU-AD-ODD`, `SAFETY-ISLAND` | 20 ms *(illustrative)* | ECEF/vehicle frame position, velocity, heading, accuracy bound, fix state, integrity mask; DDS QoS deadline + E2E Profile 5 |
| `GnssHealth` | out | `ECU-AD-DC` | 100 ms *(illustrative)* | ISO 23150-20 `SensorHealthInformationInterface` compatible health/calibration/disturbance flags |

Diagram D16 — `SWC-AD-GNSS-POS` architecture:

```mermaid
flowchart LR
    O["GnssObservables and corrections"] --> RTK["RTK ambiguity resolver"]
    V["IntegrityVerdict gate"] --> RTK
    I["IMU wheel speed steering"] --> KF["Tightly coupled filter"]
    RTK --> KF
    M["Map lane constraint"] --> KF
    KF --> B["Dead-reckoning timer and bound"]
    B --> P["PvtState publisher"]
    B --> H["GnssHealth publisher"]
```

Diagram D17 — `SWC-AD-GNSS-POS` decision with fail-safe branch:

```mermaid
flowchart TD
    A["RTK filter cycle"] --> B{"IntegrityVerdict NOMINAL?"}
    B -->|"yes"| C{"Carrier-phase fix and age within assumption?"}
    C -->|"yes"| D["Publish RTK-fixed PvtState with tight bound"]
    C -->|"no"| E["Publish RTK-float or code differential PvtState"]
    B -->|"no"| F["Freeze GNSS measurement update and run INS prediction"]
    F --> G{"Dead-reckoning timer not expired?"}
    G -->|"yes"| H["Publish INS-only PvtState enlarged bound DEGRADED"]
    G -->|"no"| I["Fail-safe: PVT_UNAVAILABLE and ODD exit request"]
    E --> J["Emit GnssHealth and accuracy bound"]
    D --> J
    H --> J
```

Diagram D18 — `SWC-AD-GNSS-POS` RTK-to-dead-reckoning sequence:

```mermaid
sequenceDiagram
    participant RF as "SWC-AD-GNSS-RF"
    participant INT as "SWC-AD-GNSS-INT"
    participant POS as "SWC-AD-GNSS-POS"
    participant IMU as "ECU-AD-SF IMU and odometry"
    participant ODD as "ECU-AD-ODD"
    RF->>POS: "Observables and signed corrections"
    INT->>POS: "IntegrityVerdict NOMINAL"
    POS->>IMU: "Request synchronised inertial and wheel data"
    POS->>ODD: "PvtState RTK fixed with bound"
    Note over RF,POS: "Fault injection: enter tunnel and lose RF lock"
    INT->>POS: "IntegrityVerdict RF_QUARANTINE"
    POS->>IMU: "Tightly coupled INS prediction"
    POS->>ODD: "PvtState DEAD_RECKON and enlarged bound"
    POS->>ODD: "PVT_UNAVAILABLE when timer expires assumption"
```
