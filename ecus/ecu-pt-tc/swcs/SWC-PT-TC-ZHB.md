# SWC-PT-TC-ZHB

**Parent ECU:** `ECU-PT-TC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

### 6.3 `SWC-PT-TC-ZHB` — `ZcuHeartbeat_SW` — Zonal Heartbeat and Command Freshness Supervisor

**ASIL:** B *(illustrative)* · **Responsibility:** supervise `ZCU_Heartbeat` and boost-target E2E/SecOC freshness, enforce frame-counter and timeout checks, and drive the passive-safe output on loss of supervision. · **Partition:** ASIL-B 10 ms *(illustrative)* supervisor.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Freshness inputs"]
        HB["ZCU heartbeat counter"]
        TGT["Boost target E2E"]
        SEC["SecOC freshness value"]
    end
    subgraph CHK["Supervision"]
        CNT["Counter gap detector"]
        TO["Alive and deadline timer"]
        ARB["Freshness arbiter"]
    end
    subgraph OUT["Outputs"]
        SAFE["Passive safe output enable"]
        DEM["Communication DTC"]
    end
    HB --> CNT --> TO --> ARB
    TGT --> CNT
    SEC --> CNT
    ARB --> SAFE
    ARB --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["HeartbeatSup_Run 10 ms"] --> E2E["E2E CRC and SecOC MAC valid"]
    E2E -->|no| SAFE["Fail silent and passive safe open"]
    E2E -->|yes| CNT["Heartbeat counter increment within MaxDeltaCounter"]
    CNT -->|no| SAFE
    CNT -->|yes| TO["Message age below calibrated timeout"]
    TO -->|no| SAFE
    TO -->|yes| OK["Allow boost loop actuation"]
    SAFE --> DEM["Report U0100 or U0141 and security event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ZCU as "ZCU FR supervisor"
    participant ECM as "ECU PT ECM or PCM"
    participant HB as "ZcuHeartbeat_SW"
    participant DRV as "Passive safe actuator driver"
    ZCU->>HB: "ZCU_Heartbeat with counter"
    ECM->>HB: "Boost target with E2E and SecOC"
    alt freshness or heartbeat failure
        HB->>DRV: "De energise actuator to passive safe"
        HB->>DEM_HB: "U0100 or U0141 and security log"
    else all fresh
        HB->>DRV: "Permit boost control output"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> SUPERVISE
    SUPERVISE --> DEGRADED : single_counter_gap
    DEGRADED --> SUPERVISE : next_counter_valid
    DEGRADED --> FAIL_SILENT : gap_persistent_or_timeout
    SUPERVISE --> FAIL_SILENT : e2e_or_secoC_fail
    FAIL_SILENT --> SUPERVISE : freshness_resynchronised
```

| Aspect | Specification |
|---|---|
| Inputs | `ZCU_Heartbeat`, boost target PDU, E2E status, SecOC freshness value and MAC status |
| Outputs | Actuator-output permission word, fail-silent flag, `U0100`/`U0141` Dem events, security audit counter |
| Scheduling | 10 ms *(illustrative)* ASIL-B cyclic; heartbeat timeout 100 ms *(illustrative)*; WCET 0.6 ms *(assumption)* |
| Calibration | `MaxDeltaCounter` per PDU, alive/deadline timers, SecOC freshness resync policy — all *(illustrative)* |
| Failure modes | Counter wrap, gateway replay, bus-off, Freshness Manager desync, correlated ZCU partition reset |
| DTC / UDS | `U0100` Lost communication with ECM/PCM, `U0141` Lost communication with front zone module *(illustrative)*, `B1A03` security event *(illustrative)* |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-SAF-002`, `REQ-PT-TC-SAF-003`. **Status**: Approved *(pending calibration sign-off)*.
