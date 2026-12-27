# SWC-PT-TMS-POLICY-GW

**Parent ECU:** `ECU-PT-TMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

### 6.3 `SWC-PT-TMS-POLICY-GW` — SOME/IP Supervisory Policy and CP Gateway Boundary

**ASIL:** B *(illustrative)* · **Function:** publish MACsec-protected `PT.TmsSetpoints` to D6 executors and mirror a deterministic CAN FD status via `ECU-NW-CGW`; block any torque or HV command service.

#### Block architecture

```mermaid
flowchart LR
    ARB["Ranked demand from ARB"] --> FRESH["Freshness counter and TTL"]
    FRESH --> ALLOW["Service allowlist gate no torque no HV"]
    ALLOW --> SOME["SOME/IP PT.TmsSetpoints MACsec"]
    ALLOW --> MIRROR["Signal to Service to CAN FD E2E P4"]
    AUTH["MACsec and HSM keys"] --> ALLOW
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PolicyPublish_Run 20 ms"] --> VALID["Dual inverted policy valid agrees"]
    VALID -->|no| STOP["Stop publication and advertise local fallback"]
    VALID -->|yes| ALLOW["Requested service in allowlist"]
    ALLOW -->|"torque or HVIL or contactor"| DENY["Deny and log security event"]
    ALLOW -->|"PT.TmsSetpoints or status"| FRESH["Attach freshness counter and publish"]
    FRESH --> ACK["Await D6 executor acknowledgement"]
    ACK --> TIMEOUT["Ack within 50 ms"]
    TIMEOUT -->|no| STOP
    STOP --> DEM["Report TmsPolicyTimeout"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ARB as "SWC PT TMS ARB"
    participant GW as "SWC PT TMS POLICY GW"
    participant SW as "ECU NW SW MACsec"
    participant TSUP as "ECU EN TSUP"
    ARB->>GW: "Ranked setpoints and dual inverted valid"
    GW->>GW: "Freshness counter and allowlist check"
    GW->>SW: "SOME/IP PT.TmsSetpoints over MACsec"
    SW->>TSUP: "Protected advisory service"
    TSUP-->>GW: "ArbitratorId ack and local loop status"
    alt Ack timeout or MACsec fail
        GW->>TSUP: "Local fallback advertisement via CAN FD mirror"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> PUBLISH : tick_20ms_and_valid
    PUBLISH --> AWAIT_ACK : service_sent
    AWAIT_ACK --> PUBLISH : ack_fresh
    AWAIT_ACK --> FALLBACK : ack_timeout_or_auth_fail
    PUBLISH --> FALLBACK : denied_service_logged
    FALLBACK --> IDLE : auth_and_freshness_restored
```

| Aspect | Specification |
|---|---|
| Inputs | Ranked setpoints, `policy_valid`/`policy_valid_inv`, MACsec status, D6 acknowledgements |
| Outputs | SOME/IP `PT.TmsSetpoints`, CAN FD `TmsPolicyStatus` mirror (E2E P4 + SecOC), `TmsPolicyTimeout` |
| Scheduling | 20 ms publication *(illustrative)*; 50 ms consumer timeout *(illustrative)* |
| Calibration | `PolicyFreshness_Timeout_ms` *(illustrative 50 ms)*, `Ack_MissThreshold` *(illustrative 3)*, service-ID allowlist |
| Failure modes | MACsec key expiry, SOME/IP-SD discovery failure, gateway translation drop, spoofed torque service |
| DTC / UDS | `TmsPolicyTimeout`, `TmsServiceDenied`; DID `0xF4T2` freshness counter |
