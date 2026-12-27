# SWC-AD-GNSS-RF

**Parent ECU:** `ECU-AD-GNSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

### 6.1 `SWC-AD-GNSS-RF` — Multi-Band RF Front-End, Antenna Supervision and Correction Decode

**Role:** supervise dual independent RF chains and roof antenna currents, deliver raw multi-band GNSS observables with capture timestamps, and decode RTCM correction frames with authentication and age metadata. Traces `REQ-AD-GNSS-FUN-001`, `REQ-AD-GNSS-SAF-003`, `REQ-AD-GNSS-SEC-001`, `REQ-AD-GNSS-IF-001`, `UTP-AD-GNSS-001`.

**AUTOSAR partitioning:** Adaptive Application on `HPC-ADAS` ASIL-B partition for observable formatting; antenna-current window comparator runs on Classic safety MCU via RTE/VFB and hardwired eFuse feedback *(assumption)*. Correction bearer parsing is QM isolation with memory protection from the ASIL-B path.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RfSamplesA`, `RfSamplesB` | in | Roof dual-antenna module via ZCU | continuous *(assumption)* | multi-band IF samples; independent LNA current and coax fault flags |
| `CorrectionStream` | in | RTCM 10403.4 bearer via `ECU-NW-FW` / `ECU-AD-V2X` | 1 Hz–5 Hz *(assumption)* | signed correction frames, message age, source ID; HSM signature check |
| `GnssObservables` | out | `SWC-AD-GNSS-INT`, `SWC-AD-GNSS-POS` | 20 ms *(illustrative)* | pseudorange, carrier phase, Doppler, C/N0, lock time, capture stamp; E2E Profile 5 |
| `AntennaStatus` | out | `SWC-AD-GNSS-INT`, `ECU-AD-DC` | 10 ms *(illustrative)* | per-chain current window, open/short, LNA overcurrent; E2E Profile 5 |
| `CorrectionState` | out | `SWC-AD-GNSS-POS`, `SWC-AD-GNSS-DIA` | 20 ms *(illustrative)* | auth verdict, age, ambiguity-fix hints, DID `F7A3` *(illustrative)* |

Diagram D10 — `SWC-AD-GNSS-RF` architecture:

```mermaid
flowchart LR
    A["Antenna A LNA and coax"] --> RFA["RF chain A multi-band ADC"]
    B["Antenna B LNA and coax"] --> RFB["RF chain B multi-band ADC"]
    C["RTCM correction bearer"] --> DEC["QM correction parser"]
    HSM["HSM signature and replay check"] --> DEC
    RFA --> OBS["Observable formatter and timestamp stamping"]
    RFB --> OBS
    DEC --> OBS
    MON["Classic MCU antenna current windows"] --> OBS
    OBS --> INT["To SWC-AD-GNSS-INT"]
    OBS --> POS["To SWC-AD-GNSS-POS"]
```

Diagram D11 — `SWC-AD-GNSS-RF` correction and antenna decision with fail-safe branch:

```mermaid
flowchart TD
    A["Correction frame and antenna currents"] --> B{"HSM signature and sequence valid?"}
    B -->|"no"| F["Drop frame set CORRECTION_UNAUTH report DTC"]
    B -->|"yes"| C{"Correction age within assumption?"}
    C -->|"no"| F2["Mark corrections stale downgrade RTK to float"]
    C -->|"yes"| D{"Both antenna current windows OK?"}
    D -->|"no"| G["Disable faulty chain set ANTENNA_FAULT"]
    D -->|"yes"| E["Publish dual-chain GnssObservables"]
    F --> G
    F2 --> E
    G --> E
```

Diagram D12 — `SWC-AD-GNSS-RF` correction authentication sequence:

```mermaid
sequenceDiagram
    participant BR as "Correction bearer"
    participant DEC as "QM correction parser"
    participant HSM as "HSM"
    participant RF as "RF output gate"
    participant DEM as "ECU-SY-DEM"
    BR->>DEC: "RTCM correction frame and sequence number"
    DEC->>HSM: "Verify signature freshness and trust anchor"
    alt "signature valid and not replayed"
        HSM-->>DEC: "Auth OK"
        DEC->>RF: "CorrectionState AUTH_OK with age"
        RF->>RF: "Forward to RTK filter"
    else "signature invalid or replay"
        HSM-->>DEC: "Auth FAIL"
        DEC->>RF: "CorrectionState CORRECTION_UNAUTH"
        RF->>DEM: "Report correction security event"
        RF->>RF: "Discard frame and hold last valid age counter"
    end
```
