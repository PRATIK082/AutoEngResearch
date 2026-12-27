# SWC-NW-T1S-TSYNC

**Parent ECU:** `ECU-NW-10T1S`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

### 6.4 `SWC-NW-T1S-TSYNC` — Shared-Medium Time Distribution & PLCA Cycle-Bound Accounting

**ASIL:** ASIL-B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** consume `ECU-NW-TSYNC` `StbM` / gPTP time, distribute time over 802.3da-2026 multidrop timestamping where available, and publish explicit PLCA cycle-bound uncertainty so no consumer mistakes shared-medium timing for backbone TSN accuracy.

#### Block architecture

```mermaid
flowchart LR
    STBM["ECU NW TSYNC StbM and syncStatus"] --> QUAL["Time quality gate"]
    TS802["802.3da multidrop timestamp unit"] --> QUAL
    CYCLE["Measured PLCA cycle time"] --> BOUND["Cycle bound uncertainty calculator"]
    QUAL --> BOUND
    BOUND --> STATUS["T1S_SYNC_BOUNDED or UNQUALIFIED"]
    STATUS --> RIM["Rim nodes and CAN FD time reference"]
    STATUS --> DIAG["Dem and DID time health"]
    TS802 -->|"PHY timestamp fault"| UNQUAL["Invalidate time status"]
    UNQUAL --> STATUS
```

#### Decision flowchart

```mermaid
flowchart TD
    START["T1sTimeBound_Run 20 ms"] --> SRC["StbM syncStatus valid and 802.3da timestamp healthy"]
    SRC -->|no| UNQ["Publish T1S_SYNC_UNQUALIFIED"]
    SRC -->|yes| CYC["Measured PLCA cycle time inside signed bound"]
    CYC -->|no| UNQ
    CYC -->|yes| JIT["Publish bounded uncertainty and StbM time"]
    JIT --> HOLD["No ASIL D actuation depends on PLCA time"]
    UNQ --> HOLD
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TSYNC as "ECU NW TSYNC"
    participant TIME as "SWC NW T1S TSYNC"
    participant PLCA as "SWC NW T1S PLCA"
    participant RIM as "Rim PD nodes"
    TSYNC->>TIME: "StbM time and syncStatus over ZCU uplink"
    PLCA->>TIME: "Measured PLCA cycle time and jitter"
    alt Cycle bound exceeds signed calibration
        TIME->>RIM: "T1S_SYNC_UNQUALIFIED and no time stamped control"
        TIME->>TSYNC: "Time quality event for IDS mirror"
    else Cycle bound within calibration
        TIME->>RIM: "Qualified StbM time plus PLCA bound uncertainty"
        TIME->>TSYNC: "Rim time health ack"
    end
```

#### State / timing view (rim time quality)

```mermaid
stateDiagram-v2
    [*] --> TIME_INVALID
    TIME_INVALID --> HOLDOVER : stbm_valid
    HOLDOVER --> BOUNDED : cycle_bound_within_limit
    HOLDOVER --> TIME_INVALID : stbm_lost
    BOUNDED --> UNQUALIFIED : cycle_bound_exceeded
    UNQUALIFIED --> BOUNDED : cycle_and_stbm_recovered
    UNQUALIFIED --> TIME_INVALID : timestamp_fault
```

| Aspect | Specification |
|---|---|
| Inputs | `StbM` time and `syncStatus`, 802.3da multidrop timestamp status, measured PLCA cycle time and jitter |
| Outputs | Rim time publication, `T1S_SYNC_BOUNDED` / `T1S_SYNC_UNQUALIFIED`, optional CAN FD time reference, local DFC |
| Scheduling | 20 ms status cage *(illustrative)*; WCET <= 0.5 ms *(assumption)* |
| Calibration | Signed maximum PLCA cycle bound, jitter margin, asymmetry compensation *(all illustrative; hardware measurement gate)* |
| Failure modes | StbM loss, 802.3da PHY timestamp fault, PLCA cycle overrun, unsynchronised rim node |
| DTC / UDS | `T1S_TIME_UNQUALIFIED`, `T1S_PLCA_CYCLE_OVERRUN`; DID `0xF7A5` *(illustrative)* |
