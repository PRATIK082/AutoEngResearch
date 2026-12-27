# SWC-NW-T1S-PLCA

**Parent ECU:** `ECU-NW-10T1S`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

### 6.1 `SWC-NW-T1S-PLCA` — PLCA Coordinator, TO Scheduling & Babbling-Node Supervision

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** IEEE 802.3cg-2019 Clause 148 coordinator node 0 BEACON generation, TO slot sequencing, burst count / TO timer supervision, per-node starvation accounting and bounded coordinator handover.

#### Block architecture

```mermaid
flowchart LR
    MAP["Signed node ID and TO slot map"] --> COORD["PLCA node 0 BEACON generator"]
    TMR["Burst count and TO timer"] --> COORD
    COORD --> SEG["10BASE T1S mixing segment"]
    SEG --> MON["TO response and CRC monitor"]
    MON --> STARVE["Per node starvation counter"]
    MON --> BABBLE["Babbling node detector"]
    STARVE --> HANDOVER["Coordinator handover arbiter"]
    BABBLE --> EFUSE["Request branch eFuse isolation"]
    HANDOVER --> STATUS["Segment status and Dem events"]
    EFUSE --> STATUS
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PlcaCoord_Run per cycle"] --> BEACON["Coordinator CRC and signed map valid"]
    BEACON -->|no| FAIL["Fail segment silent and log T1S_CONFIG_CRC"]
    BEACON -->|yes| MASK["Build TO bitmap from allowlisted node IDs"]
    MASK --> GRANT["Emit BEACON and grant TO slots"]
    GRANT --> OBS["All granted nodes answered within TO window"]
    OBS -->|no| STARVE["Increment starvation counter and check limit"]
    STARVE -->|below limit| NEXT["Advance cycle and publish cycle time"]
    STARVE -->|at limit| ISOLATE["Log T1S_STARVATION and request eFuse isolation"]
    OBS -->|yes| BABBLE["Frame length and burst within calibrated bound"]
    BABBLE -->|no| ISOLATE
    BABBLE -->|yes| NEXT
    NEXT --> BEACON_LOSS["Own BEACON timeout detected"]
    BEACON_LOSS -->|yes| CAND["Standby coordinator allowlisted and CRC ok"]
    CAND -->|yes| HOVER["Hand over node 0 role"]
    CAND -->|no| FAIL
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant C0 as "SWC NW T1S PLCA node 0"
    participant PSE as "SWC NW T1S PODL"
    participant N1 as "Rim PD node 1"
    participant N2 as "Rim PD node 2"
    participant DIAG as "SWC NW T1S DIAG"
    C0->>N1: "BEACON and TO grant 1"
    N1->>C0: "Bounded burst frame within TO window"
    C0->>N2: "TO grant 2"
    alt Node 2 silent for configured TO windows
        C0->>DIAG: "T1S_STARVATION with node 2 ID"
        C0->>PSE: "Request branch current check and eFuse isolation"
        PSE-->>C0: "Branch isolated and remaining segment powered"
    else Node 2 responds
        C0->>DIAG: "Cycle time and starvation counters reset for node 2"
    end
```

#### State / timing view (PLCA cycle supervision)

```mermaid
stateDiagram-v2
    [*] --> COORD_INIT
    COORD_INIT --> COORD_RUN : signed_map_valid
    COORD_INIT --> CONFIG_FAULT : crc_mismatch
    COORD_RUN --> TO_STARVED : to_window_expired
    TO_STARVED --> COORD_RUN : below_limit
    TO_STARVED --> BABBLE_QUARANTINE : at_limit
    BABBLE_QUARANTINE --> COORD_RUN : efuse_isolated
    COORD_RUN --> STANDBY_HANDOVER : beacon_timeout
    STANDBY_HANDOVER --> COORD_RUN : standby_allowlisted
    STANDBY_HANDOVER --> SEGMENT_SILENT : no_eligible_standby
    CONFIG_FAULT --> SEGMENT_SILENT : lkg_exhausted
    SEGMENT_SILENT --> COORD_INIT : authenticated_reset
```

| Aspect | Specification |
|---|---|
| Inputs | Signed node/TO map, burst count, TO timer, PHY CRC/status, per-node current telemetry, coordinator CRC word |
| Outputs | BEACON, TO grants, `PlcaCycleTime`, `StarvationBitmap`, `SegmentStatus`, local DFCs |
| Scheduling | Cycle-boundary task driven by 10BASE-T1S PHY/PLCA RS; WCET <= 0.5 ms *(assumption)*; cycle-time target <= 30 ms *(illustrative)* |
| Calibration | `BurstCount`, `ToTimerTicks`, `StarvationLimit`, `BabbleFrameLenMax`, node count >= 8 *(sourced envelope)*; trunk >= 25 m, stubs <= 10 cm *(OPEN Alliance suite)* |
| Failure modes | BEACON loss, coordinator conflict, TO starvation, babbling node, segment open/short, unsigned TO map |
| DTC / UDS | `T1S_PLCA_BEACON_LOSS`, `T1S_PLCA_COORD_CONFLICT`, `T1S_TO_TIMEOUT`, `T1S_BABBLING_NODE`, `T1S_STARVATION`, `T1S_CONFIG_CRC`; DID `0xF7A0`..`0xF7A2` *(illustrative)* |
