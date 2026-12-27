# SWC-HPC-VSTATE-ORCH

**Parent ECU:** `HPC-CENTRAL`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

### 5.2 `SWC-HPC-VSTATE-ORCH` — Vehicle State, Energy and Feature Orchestration

Aggregates zone signals into a coherent vehicle-state snapshot, arbitrates power-mode, energy and thermal demands, and distributes authoritative decisions to zones and upper HPCs. Implements `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-PT-TMS` and VHM aggregation aspects on `HPC-CENTRAL`.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
    ZCU["ZCU-FL FR RL RR state and rim telemetry"]
    BMS["ECU-PT-BMS energy and HV limits"]
    ADAS["HPC-ADAS mode and warning requests"]
    HMI["HPC-COCKPIT HMI and thermal requests"]
    E2E["E2E check and safe-default substitution"]
    S2S["S2S translation and StbM stamping"]
    STORE["Coherent VehicleStateSnapshot"]
    ARB["Priority arbiter safety then propulsion then comfort"]
    PRM["SWC-HPC-HYP-PRM resource and thermal policy"]
    PUB["SOME/IP publish PowerMode ThermalDemand VehicleState"]
    VHM["ECU-SY-VHM health aggregation"]
    SAF["ECU-SY-SAFE mode digest"]
    ZCU --> E2E --> S2S --> STORE
    BMS --> E2E
    ADAS --> E2E
    HMI --> E2E
    STORE --> ARB --> PUB
    PRM --> ARB
    ARB --> VHM
    ARB --> SAF
    PUB --> ZCU
    PUB --> ADAS
    PUB --> HMI
```

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
    Tick["20 ms arbitration cycle illustrative"]
    Collect["Collect E2E-checked zone BMS ADAS and HMI demands"]
    Valid{"All critical inputs valid and fresh?"}
    Default["Substitute configured safe default and report Dem"]
    Thermal{"Thermal or energy limit active?"}
    Shed["Apply comfort shedding and publish ThermalDemand"]
    Safety{"Safety demand or supervisor constraint present?"}
    Priority["Select highest priority authoritative mode"]
    Delta{"Mode changed since last cycle?"}
    Hold["Hold last authoritative mode and publish snapshot"]
    Digest["Send mode digest to ECU-SY-SAFE and publish SOME/IP"]
    Tick --> Collect --> Valid
    Valid -->|"No"| Default --> Thermal
    Valid -->|"Yes"| Thermal
    Thermal -->|"Yes"| Shed --> Safety
    Thermal -->|"No"| Safety
    Safety -->|"Yes"| Priority
    Safety -->|"No"| Delta
    Priority --> Delta
    Delta -->|"Yes"| Digest
    Delta -->|"No"| Hold --> Digest
```

#### 5.2.3 Interaction sequence

```mermaid
sequenceDiagram
    participant ZCU as "ZCU-FL"
    participant BMS as "ECU-PT-BMS"
    participant ORCH as "SWC-HPC-VSTATE-ORCH"
    participant PRM as "SWC-HPC-HYP-PRM"
    participant SAF as "ECU-SY-SAFE"
    participant HMI as "HPC-COCKPIT"
    ZCU->>ORCH: "Zone telemetry and DoorLockCommand status with E2E"
    BMS->>ORCH: "HV energy limit and thermal budget"
    ORCH->>ORCH: "Verify E2E CRC counter and StbM freshness"
    alt Invalid PDU detected
        ORCH->>ORCH: "Substitute safe default and report Dem"
    end
    PRM->>ORCH: "Thermal shed level and partition budget status"
    ORCH->>ORCH: "Arbitrate authoritative power mode"
    ORCH->>SAF: "Mode digest with sequence counter"
    ORCH->>ZCU: "SOME/IP PowerMode and ThermalDemand"
    ORCH->>HMI: "SOME/IP VehicleStateSnapshot and warning flags"
    SAF-->>ORCH: "Supervisor acknowledgement or safe-state assertion"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
    state "Boot and State Resync" as RESYNC
    state "Active Arbitration" as ACTIVE
    state "Thermal or Energy Shed" as SHED
    state "Zone Degraded" as DEG
    state "Frozen Last Mode" as FROZEN
    state "Safe Handover" as SAFE
    [*] --> RESYNC
    RESYNC --> ACTIVE : "Four valid zone heartbeats and coherent snapshot"
    ACTIVE --> SHED : "Thermal or energy demand above threshold illustrative"
    SHED --> ACTIVE : "Demand within threshold and comfort restored"
    ACTIVE --> DEG : "One zone heartbeat invalid or E2E fault"
    DEG --> ACTIVE : "Zone restarted and state resynced"
    ACTIVE --> FROZEN : "Supervisor requests hold or diagnostic session active"
    DEG --> FROZEN : "Multiple zone losses"
    FROZEN --> ACTIVE : "Fault cleared and supervisor release"
    SHED --> SAFE : "Coolant fault and junction limit approach"
    FROZEN --> SAFE : "Supervisor heartbeat lost at ECU-SY-SAFE"
    SAFE --> [*] : "EDR latched and controlled deceleration complete"
```

#### 5.2.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `ZoneState` | SOME/IP event via S2S | 20 ms *(illustrative)* | E2E CRC + counter | `ZCU-*` |
| IN | `EnergyLimit` / `HVLimits` | SOME/IP field | kW, C, V | E2E + TLS for cloud-derived limits | `ECU-PT-BMS` |
| IN | `ThermalStatus` | SOME/IP event | C, W | E2E CRC | `ECU-EN-TSUP`, `ECU-PT-TMS` |
| OUT | `PowerMode` | SOME/IP event | enum, 20 ms *(illustrative)* | E2E + freshness timestamp | `ZCU-*`, `HPC-COCKPIT` |
| OUT | `ThermalDemand` | SOME/IP event | W, pump/fan duty | E2E + counter | `ZCU-*`, `ECU-EN-TSUP` |
| OUT | `ModeDigest` | Safety channel | 20 ms *(illustrative)* | Dual-inverted safety state *(assumption)* | `ECU-SY-SAFE` |

#### 5.2.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | AP adaptive application on ASIL-B(D) VM, PSE51 threads *(assumption)* | AUTOSAR AP R24-11 PSE51 |
| Period / WCET | 20 ms / <= 12 ms *(illustrative)* | `REQ-HPC-PERF-001` |
| Priority | Highest AP VM thread; no direct actuator port | *(assumption)* |
| Resource cap | 2 vCPU, 512 MiB locked RAM *(illustrative)* | `REQ-HPC-CFG-002` |

#### 5.2.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `ARB_CYCLE_MS` | 20 *(illustrative)* | 10–50 *(illustrative)* | All | ASIL-B(D) |
| `INPUT_FRESHNESS_MS` | 60 *(illustrative)* | 40–100 *(illustrative)* | All | ASIL-B(D) |
| `COMFORT_SHED_C` | 90 *(assumption)* | 80–98 *(assumption)* | CVAN extended duty | QM |
| `MODE_HYSTERESIS_MS` | 200 *(illustrative)* | 100–500 *(illustrative)* | All | ASIL-B(D) |

#### 5.2.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Corrupt or stale `ZoneState` | E2E CRC/counter or age > 60 ms *(illustrative)* | <= 60 ms *(illustrative)* | Safe-default substitution, freeze mode changes | `U0140-87` | `0x19`, `0x22` zone DID, `0x85 02` during OTA |
| Implausible BMS energy limit | Plausibility range and cross-check with HV status | <= 100 ms *(illustrative)* | Hold last authoritative mode, request safe handover | `U0401-87` | `0x22` power-mode DID; `0x2E` gated by `0x29` |
| SOME/IP publish deadline miss | Execution-management deadline supervision *(assumption)* | <= 60 ms *(illustrative)* | Freeze orchestration; supervisor mode digest held | `U0422-87` *(illustrative)* | `0x31 0x0201`, `0x14` |
| Thermal demand conflict with cooling availability | `ECU-EN-TSUP` arbitration rejection | <= 100 ms *(illustrative)* | Comfort shed then `ECU-SY-SAFE` handover | `U0293-87` *(illustrative)* | `0x22` thermal DID |

---
