# SWC-EN-IMD-WARN

**Parent ECU:** `ECU-EN-IMD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

### 6.4 `SWC-EN-IMD-WARN` — Driver Tell-Tale and Service Warning Publisher

**ASIL:** ASIL-B interface / QM legislated *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** present ISO 6469-3 / UN R100 driver warning on isolation breach or IMD fault through E2E-protected CAN FD to `ECU-IF-IC` / `HPC-COCKPIT` and a local lamp-check path *(assumption)*.

#### Block architecture

```mermaid
flowchart LR
    TRIP["ImdTripLatch and floor degradation"] --> DEB["Warning debounce and hysteresis"]
    SELF["ImdSelfTestFault and supply status"] --> DEB
    DEB --> LAMP["Tell tale request and lamp check"]
    DEB --> TEXT["Warning text ID and severity"]
    LAMP --> HMI["ECU IF IC and HPC COCKPIT display only"]
    TEXT --> HMI
    DEB --> FALLBACK["Local independent lamp drive"]
    SUP["Supply and WdgM supervision"] --> FALLBACK
    DEB -->|"warning path dead"| DIA["WarnPathFault Dem event"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdWarn_Run 100 ms"] --> COND["Trip latched or degradation or self test fault"]
    COND -->|no| OFF["No warning request and lamp check only"]
    COND -->|yes| DEB["Debounce elapsed and tell tale lamp check ok"]
    DEB -->|no| SAFE["Force local lamp drive and log WarnPathFault"]
    DEB -->|yes| PUB["Publish E2E protected warning to HMI"]
    PUB --> VERIFY["HMI acknowledgement received"]
    VERIFY -->|no| SAFE
    VERIFY -->|yes| DONE["Warning active with Dem freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant GATE as "SWC EN IMD GATE"
    participant WARN as "SWC EN IMD WARN"
    participant HMI as "ECU IF IC and HPC COCKPIT"
    participant DIA as "SWC EN IMD DIA"
    GATE->>WARN: "TripLatch and degradation severity"
    WARN->>HMI: "Tell tale request and warning text ID with E2E"
    HMI-->>WARN: "WarningAck and lamp check result"
    alt HMI path dead or lamp check fail
        WARN->>DIA: "WarnPathFault Dem event"
        WARN->>WARN: "Local independent lamp fallback asserted"
    else Warning presented
        WARN->>DIA: "Warning confirmation for service record"
    end
```

#### State / timing view (warning cage)

```mermaid
stateDiagram-v2
    [*] --> NO_WARNING
    NO_WARNING --> LAMP_CHECK : key_on
    LAMP_CHECK --> NO_WARNING : lamp_check_passed
    LAMP_CHECK --> LAMP_FAULT : lamp_check_failed
    NO_WARNING --> WARNING_ACTIVE : trip_or_degradation_confirmed
    WARNING_ACTIVE --> NO_WARNING : authenticated_reset_and_above_floor
    WARNING_ACTIVE --> LAMP_FAULT : hmi_ack_lost
    LAMP_FAULT --> WARNING_ACTIVE : local_fallback_active
```

| Aspect | Specification |
|---|---|
| Inputs | `ImdTripLatch`, `RisoValid`, `R_iso_DC/AC`, `LampCheckResult`, `HmiAck`, `SupplyVoltage_V` |
| Outputs | `ImdWarnReq`, warning text ID, local lamp fallback drive, `WarnPathFault` |
| Scheduling | 100 ms warning cage *(assumption)*; warning issue <= 500 ms after confirmed trip *(assumption)* |
| Calibration | Degradation warning threshold above regulatory floor *(illustrative)*, debounce count *(assumption)*, lamp-check cadence |
| Failure modes | HPC or cluster unavailable, tell-tale bulb/LED fault, stale E2E HMI acknowledgement, spurious warning on self-test window |
| DTC / UDS | Local Dem `WarnPathFault`; UN R100 paragraph 5.2.3 tell-tale visibility and lamp-check evidence *(standard requirement; IMD-specific lamp allocation assumption)* |
