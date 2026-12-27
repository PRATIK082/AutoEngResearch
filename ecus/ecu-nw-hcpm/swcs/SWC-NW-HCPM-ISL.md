# SWC-NW-HCPM-ISL

**Parent ECU:** `ECU-NW-HCPM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

### 6.3 `SWC-NW-HCPM-ISL` — Safety-Island Arbitration and Safe-State Supervisor

**Responsibility:** supervise host heartbeat, partition deadlines, lockstep alarms and supply/thermal faults on an independent safety MCU; arbitrate dual-inverted safe-state requests through `ECU-SY-SAFE` and zone safety islands without traversing the hypervisor. **Partitioning:** AUTOSAR CP on lockstep safety island with its own clock and supply domain. **Contract:** consumes `Heartbeat`, `IslandAlarm`, `SafeStateAck`; produces `SafeState_Request`, `HostReset_Control`, `IslandMode`.

#### Block architecture

```mermaid
flowchart LR
    HB["Host heartbeat and launch digest"]
    LCK["Lockstep and program flow monitor"]
    SUP["Independent supply and clock monitor"]
    WDG["Window watchdog and deadline timer"]
    INV["Dual inverted safe state storage"]
    ARB["Island arbitration state machine"]
    SAF["ECU-SY-SAFE independent channel"]
    RST["Host reset and clock gate driver"]
    HB --> ARB
    LCK --> ARB
    SUP --> ARB
    WDG --> ARB
    ARB --> INV
    INV -->|"Readback valid"| SAF
    ARB -->|"Fatal host fault"| RST
    INV -->|"Mismatch"| SAF
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    TICK["Island supervision tick 10 ms illustrative"] --> WORDS["Check dual inverted enable words"]
    WORDS -->|"Mismatch"| SAFE["Assert island safe state on independent channel"]
    WORDS -->|"Valid"| HB["Evaluate host heartbeat debounce"]
    HB -->|"3 misses or 60 ms illustrative"| SAFE
    HB -->|"Alive"| LCK["Check lockstep and supply alarms"]
    LCK -->|"Alarm"| SAFE
    LCK -->|"Nominal"| ACK["Verify safe state ack and log IslandMode"]
    SAFE --> RST["Reset or clock gate host domain and notify ECU-SY-SAFE"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant HV as "Hypervisor Host"
    participant ISL as "Safety Island ISL"
    participant INV as "Dual Inverted Safe Word"
    participant SAF as "ECU-SY-SAFE"
    participant ZCU as "ZCU Safety Islands"
    HV->>ISL: "Heartbeat and partition digest"
    loop Every 10 ms illustrative
        ISL->>ISL: "Check lockstep supply and deadline"
    end
    alt Heartbeat lost or lockstep alarm
        ISL->>INV: "Write inverted safe state words and read back"
        INV-->>ISL: "Readback valid"
        ISL->>SAF: "Minimum risk request on point to point channel"
        SAF->>ZCU: "Coordinate bounded safe state with G1 edge loops"
        ISL->>HV: "Independent reset or clock gate"
    else Nominal
        ISL->>SAF: "Island mode nominal digest"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "ISLAND ARMED" as ARMED
    state "SUPERVISING HOST" as SUPER
    state "DEBOUNCE PENDING" as DEBOUNCE
    state "ARBITRATING SAFE STATE" as ARBITRATE
    state "SAFE STATE HELD" as HELD
    ARMED --> SUPER : Manifest digest accepted
    SUPER --> DEBOUNCE : Heartbeat miss
    DEBOUNCE --> SUPER : Heartbeat recovered before 3 misses
    DEBOUNCE --> ARBITRATE : Debounce exhausted
    SUPER --> ARBITRATE : Lockstep supply or budget alarm
    ARBITRATE --> HELD : Inverted word readback valid
    ARBITRATE --> HELD : Inverted word mismatch defaults to safe
    HELD --> ARMED : Host recovered and island handback approved
```
