# SWC-PT-TC-BOOST

**Parent ECU:** `ECU-PT-TC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

### 6.1 `SWC-PT-TC-BOOST` — `BoostCtl_SW` — Boost Pressure and Vane Position Loop

**ASIL:** B *(illustrative)* · **Responsibility:** close the boost/position control loop by converting `ECU-PT-ECM`/`ECU-PT-PCM` boost target into actuator position and duty/current commands with feed-forward and anti-windup. · **Partition:** ASIL-B 20 ms *(illustrative)* task on `ZCU-FR`.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        TARGET["Boost target from ECM or PCM"]
        BOOST["Boost pressure sensor"]
        POS["Vane position feedback"]
    end
    subgraph CTL["Control law"]
        FF["Exhaust enthalpy feed forward"]
        PI["Position and pressure PI"]
        LIMIT["End stop and rate limiter"]
    end
    subgraph OUT["Outputs"]
        CMD["Actuator command"]
        PUB["TC_WastegatePos status"]
    end
    TARGET --> PI
    BOOST --> PI
    POS --> PI
    TARGET --> FF --> PI
    PI --> LIMIT --> CMD
    LIMIT --> PUB
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["BoostLoop_Run 20 ms"] --> VAL["Target boost and sensor E2E valid"]
    VAL -->|no| SAFE["Passive safe open actuator"]
    VAL -->|yes| RANGE["Boost and position inside calibrated range"]
    RANGE -->|no| SAFE
    RANGE -->|yes| PROT["CompProt limits permit requested position"]
    PROT -->|no| CLAMP["Clamp to safe position and notify PCM"]
    PROT -->|yes| PI["Compute feed forward plus PI position command"]
    PI --> SLEW["Apply end stop and slew limit"]
    SLEW --> OUT["Publish actuator command and TC_WastegatePos"]
    CLAMP --> OUT
    SAFE --> DEM["Report P0299 or P0234 mirror"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM or PCM"
    participant BOOST as "BoostCtl_SW"
    participant ACT as "LIN or CAN FD actuator driver"
    participant SENS as "Boost and position sensors"
    ECM->>BOOST: "Boost target with E2E Profile 4"
    BOOST->>SENS: "Read boost pressure and vane position"
    alt target or sensor invalid
        BOOST->>ACT: "De energise to passive safe open"
        BOOST->>ECM: "Boost status invalid and DTC mirror"
    else valid control
        BOOST->>ACT: "Position command with counter"
        ACT-->>BOOST: "Position and current read-back"
        BOOST->>ECM: "TC_WastegatePos with E2E"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> SPool : boost_target_above_threshold
    SPool --> REGULATING : position_within_band
    REGULATING --> SPool : new_target
    REGULATING --> CLAMPED : protection_limit_active
    CLAMPED --> REGULATING : limit_recovered
    IDLE --> PASSIVE_SAFE : sensor_or_target_invalid
    REGULATING --> PASSIVE_SAFE : heartbeat_timeout
    PASSIVE_SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Boost target from `ECU-PT-ECM`/`ECU-PT-PCM`, boost pressure, vane/wastegate position, exhaust temperature estimate |
| Outputs | Actuator position/duty command, `TC_WastegatePos`, boost-control status, DTC mirror |
| Scheduling | 20 ms *(illustrative)* ASIL-B cyclic; WCET 2 ms *(assumption)*; WdgM alive supervision 20 ms *(illustrative)* |
| Calibration | Feed-forward enthalpy map, PI gains, end-stops, slew rate, boost tolerance band — all *(illustrative)* per turbocharger supplier |
| Failure modes | Boost sensor drift, vane sticking, pneumatic leak, LIN frame loss, actuator saturation, anti-windup overflow |
| DTC / UDS | `P0299` Turbocharger Underboost, `P0234` Turbocharger Overboost, `P0243` Wastegate Solenoid; DID `0xF40F` |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-FUN-001`, `REQ-PT-TC-IF-001`. **Status**: Approved *(pending calibration sign-off)*.
