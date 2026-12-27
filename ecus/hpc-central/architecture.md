# HPC-CENTRAL Architecture

> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

## 5. SWC Architecture and Per-SWC Design

### 5.0 SWC inventory

| SWC ID | Name | Allocation | ASIL / SEC *(illustrative / assumption)* | Primary requirements |
|---|---|---|---|---|
| `SWC-HPC-HYP-PRM` | Hypervisor and Partition Resource Manager | Hypervisor control partition plus safety MCU agent | ASIL-D(D) supervisor agent / QM hypervisor control | `REQ-HPC-SF-003`, `REQ-HPC-PERF-002`, `REQ-HPC-CFG-002`, `REQ-HPC-ENV-002` |
| `SWC-HPC-VSTATE-ORCH` | Vehicle State, Energy and Feature Orchestration | AUTOSAR AP adaptive application in ASIL-B(D) VM | ASIL-B(D) / P1 | `REQ-HPC-FR-001`, `REQ-HPC-FR-002`, `REQ-HPC-PERF-001`, `REQ-HPC-IF-001` |
| `SWC-HPC-UCM-BROKER` | OTA/UCM and Cross-HPC Service Broker | AUTOSAR AP `ara::vucm`/`ara::ucm` client plus `ECU-NW-BGW` broker VM | ASIL-B / SEC | `REQ-HPC-FR-003`, `REQ-HPC-SEC-002`, `REQ-HPC-SEC-003`, `REQ-HPC-DIAG-001` |

---

### 5.1 `SWC-HPC-HYP-PRM` — Hypervisor and Partition Resource Manager

Owns deterministic partition creation, CPU/memory/DMA budgeting, startup ordering, thermal/QM shedding, and the independent safety-MCU heartbeat channel. It never interprets vehicle actuation requests; it only enforces isolation and liveness.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
    Boot["HSM verified boot and vehicle variant descriptor"]
    Cfg["Static partition manifest from REQ-HPC-CFG-002"]
    Hyp["SWC-HPC-HYP-PRM hypervisor control"]
    CPU["CPU and vCPU budget police"]
    MEM["Memory and DMA boundary police"]
    THM["Thermal policy agent"]
    SUP["Safety MCU supervisor agent"]
    AP1["ASIL-B(D) vehicle state VM"]
    AP2["QM UCM and broker VM"]
    SAF["ECU-SY-SAFE and safety MCU watchdog"]
    Dem["Dem and security event log"]
    Boot --> Hyp
    Cfg --> Hyp
    Hyp --> CPU --> AP1
    CPU --> AP2
    Hyp --> MEM --> AP1
    MEM --> AP2
    THM --> Hyp
    Hyp --> SUP --> SAF
    Hyp --> Dem
```

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
    Start["20 ms supervisor tick illustrative"]
    CheckHB["Check safety MCU and AP partition heartbeats"]
    CheckRes["Check CPU memory and DMA budgets"]
    CheckThm["Check case temperature against 95 C threshold illustrative"]
    HB_OK{"All mandatory heartbeats valid?"}
    Res_OK{"Budget overrun detected?"}
    Thm_OK{"Thermal budget exceeded?"}
    Quarantine["Quarantine or restart offending QM VM"]
    Shed["Shed QM VMs first and notify ECU-EN-TSUP"]
    Hold["Hold safety MCU reservation and mode digest"]
    Safe["Assert degraded state to ECU-SY-SAFE within FTTI"]
    Report["Report Dem event and timestamped security log"]
    Start --> CheckHB --> CheckRes --> CheckThm --> HB_OK
    HB_OK -->|"No"| Safe
    HB_OK -->|"Yes"| Res_OK
    Res_OK -->|"Yes"| Quarantine --> Report --> Hold
    Res_OK -->|"No"| Thm_OK
    Thm_OK -->|"Yes"| Shed --> Report --> Hold
    Thm_OK -->|"No"| Hold
    Safe --> Report
```

#### 5.1.3 Interaction sequence

```mermaid
sequenceDiagram
    participant BOOT as "HSM and verified boot"
    participant HYP as "SWC-HPC-HYP-PRM"
    participant SAF as "Safety MCU and ECU-SY-SAFE"
    participant VM1 as "ASIL-B(D) vehicle state VM"
    participant VM2 as "QM UCM and broker VM"
    participant DEM as "Dem"
    BOOT->>HYP: "Variant descriptor signature OK and A slot confirmed"
    HYP->>SAF: "Arm independent heartbeat and mode digest check"
    HYP->>VM1: "Launch with pinned vCPU memory and DMA limits"
    HYP->>VM2: "Launch QM partition with strict budget"
    loop Every 20 ms illustrative
        VM1->>HYP: "Partition heartbeat and mode digest"
        VM2->>HYP: "Partition heartbeat and resource usage"
        HYP->>SAF: "Supervisor heartbeat and last authoritative mode"
        SAF-->>HYP: "Supervisor acknowledgement or safe-state assertion"
    end
    alt QM VM overrun
        HYP->>VM2: "Quarantine and bounded restart"
        HYP->>DEM: "Report partition overrun event"
    else Safety MCU heartbeat lost
        SAF->>SAF: "Three-miss debounce and 60 ms timer illustrative"
        SAF->>VM1: "Freeze orchestration writes"
    end
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
    state "Power Off" as OFF
    state "Secure Boot and Manifest Check" as BOOT
    state "Partition Startup" as START
    state "Active Isolated" as ACTIVE
    state "QM Shed and Quarantine" as DEG
    state "Thermal Derate" as THM
    state "Supervisor Safe Handover" as SAFE
    state "Controlled Restart" as REST
    [*] --> OFF
    OFF --> BOOT : "Authenticated wake and eFuse rails stable"
    BOOT --> START : "HSM signature and A/B slot confirmed"
    START --> ACTIVE : "All mandatory heartbeats valid and resource budgets armed"
    ACTIVE --> DEG : "QM CPU memory or DMA overrun"
    ACTIVE --> THM : "Case temperature above 95 C illustrative"
    DEG --> ACTIVE : "QM VM restarted within budget"
    THM --> ACTIVE : "Thermal demand satisfied and cool-down complete"
    ACTIVE --> SAFE : "Supervisor heartbeat lost or lockstep error"
    DEG --> SAFE : "Safety MCU reservation violated"
    THM --> SAFE : "Junction limit approach with coolant fault"
    SAFE --> REST : "Power cycle with UCM confirmation"
    REST --> BOOT : "Verified restart"
    SAFE --> [*] : "Vehicle off and EDR latched"
```

#### 5.1.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `VariantDescriptor` | HSM-signed blob | variant ID, manifest CRC | Signature + HSM | `ECU-SY-PKI` / boot ROM |
| IN | `PartitionHeartbeat` | `ara::com` event / IPC | 20 ms period *(illustrative)* | Sequence counter + deadline | AP VMs |
| IN | `ThermalStatus` | SOME/IP event | C, throttle flag | E2E CRC + counter | `ECU-EN-TSUP` |
| OUT | `SupervisorHeartbeat` | Dedicated safety channel | 20 ms period *(illustrative)* | Dual-inverted safety state *(assumption)* | `ECU-SY-SAFE` |
| OUT | `QuarantineCommand` | Hypervisor IPC | immediate | Authenticated control | QM VM / `ara::exec` |
| OUT | `DemEvent` | AP `ara::diag` / CP `Dem` | on detection | StbM timestamp | `ECU-SY-DEM` |

#### 5.1.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | Safety MCU RTOS plus hypervisor control thread pinned to reserved core *(assumption)* | *(assumption)* |
| Period / WCET | 20 ms / <= 8 ms *(illustrative)* | `REQ-HPC-PERF-002` |
| Priority | Highest non-interrupt safety task; QM VM scheduling strictly lower | *(assumption)* |
| FFI budget | 20 percent reserved CPU, locked memory pages, DMA isolation via IOMMU *(assumption)* | `REQ-HPC-CFG-002` |

#### 5.1.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `HB_PERIOD_MS` | 20 *(illustrative)* | 10–50 *(illustrative)* | All | ASIL-D(D) |
| `HB_MISS_DEBOUNCE` | 3 *(illustrative)* | 2–5 *(illustrative)* | All | ASIL-D(D) |
| `QM_CPU_BUDGET_PCT` | 60 *(assumption)* | 40–70 *(assumption)* | PSUV/CEV | QM |
| `THERMAL_SHED_C` | 95 *(assumption)* | 85–100 *(assumption)* | CVAN higher duty | ASIL-B(D) |

#### 5.1.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Supervisor heartbeat loss | `ECU-SY-SAFE` 3-miss debounce / 60 ms *(illustrative)* | <= 20 ms *(illustrative)* | Freeze orchestration; `ECU-SY-SAFE` asserts controlled deceleration | `U3000-49` | `0x19`, `0x22` read-only; `0x10 0x02` blocked |
| QM VM CPU or DMA overrun | Hypervisor budget police | <= 20 ms *(illustrative)* | Quarantine QM VM; ASIL VM unaffected | `B1D00-49` *(illustrative)* | `0x31 0x0201` self-test, `0x14` clear |
| Thermal shutdown | Case temperature above limit | <= 100 ms *(illustrative)* | QM shed then safe handover | `U3003-16` *(illustrative)* | `0x22` temperature DID; `0x85 02` suppression during OTA |
| Partition manifest CRC fault | HSM boot check | At boot | Refuse launch; last known-good A/B slot | `U0300-56` *(illustrative)* | `0x29` required before `0x2E` |

---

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

### 5.3 `SWC-HPC-UCM-BROKER` — OTA/UCM and Cross-HPC Service Broker

Implements the vehicle-level campaign controller (`ara::vucm`) and local update client (`ara::ucm`) on `HPC-CENTRAL`, plus the allowlisted `ECU-NW-BGW` service broker. UCM is specified as an `ara::com` service (not direct APIs and not diagnostic services), exposes `PackageManagement` with transfer, process, activate, rollback, finish and history operations, and explicitly does **not** enforce client authentication or initiate the update itself; those duties are assigned to this SWC together with `ara::iam`, HSM signature verification and `ECU-SY-OTA`.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
    BACK["OEM backend signed vehicle package"]
    TLS["TLS 1.3 and mutual PKI"]
    IAM["ara::iam and HSM signature verification"]
    TARA["TARA policy and updatable-state gate"]
    VUCM["ara::vucm campaign coordinator"]
    UCM["ara::ucm PackageManagement daemon"]
    SM["ara::sm State Management"]
    AB["A/B inactive slot and UFS"]
    BRK["ECU-NW-BGW allowlisted SOME/IP and DDS broker"]
    FW["ECU-NW-FW policy and IDS mirror"]
    DCM["ECU-SY-DCM Dcm and Dem"]
    BACK --> TLS --> IAM --> TARA --> VUCM
    VUCM --> UCM --> SM --> AB
    VUCM <-->|"Campaign state and consent"| DCM
    VUCM --> BRK --> FW
    BRK <-->|"Authorised offers"| SVC["HPC-ADAS and HPC-COCKPIT services"]
```

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
    Recv["Receive signed vehicle package or service offer"]
    Auth{"HSM signature and ara::iam authorisation OK?"}
    Deny["Deny and log timestamped security event"]
    State{"Vehicle in updatable state and variant compatible?"}
    Defer["Defer campaign and report vehicle condition"]
    Transfer["TransferStart TransferData TransferExit to inactive A/B slot"]
    CRC{"Package CRC and dependency check OK?"}
    Revert["RevertProcessedSwPackages and report Dem"]
    Activate["Activate via ara::sm Verify function groups"]
    Verify{"Activation verification OK?"}
    Rollback["Rollback to known functional state and retain RXSWIN"]
    Finish["Finish cleanup and publish GetHistory GetProgress"]
    Recv --> Auth
    Auth -->|"No"| Deny
    Auth -->|"Yes"| State
    State -->|"No"| Defer
    State -->|"Yes"| Transfer --> CRC
    CRC -->|"No"| Revert
    CRC -->|"Yes"| Activate --> Verify
    Verify -->|"No"| Rollback
    Verify -->|"Yes"| Finish
```

#### 5.3.3 Interaction sequence

```mermaid
sequenceDiagram
    participant BACK as "OEM backend"
    participant VUCM as "ara::vucm campaign"
    participant UCM as "ara::ucm PackageManagement"
    participant SM as "ara::sm State Management"
    participant DCM as "ECU-SY-DCM"
    participant TGT as "ZCU-FL target ECU"
    BACK->>VUCM: "Authenticated vehicle package and campaign consent"
    VUCM->>VUCM: "Verify signature variant applicability and dependencies"
    VUCM->>DCM: "Request updatable state 0x10 0x02 0x28 0x85 02"
    DCM-->>VUCM: "Standstill and voltage conditions satisfied"
    VUCM->>UCM: "TransferStart TransferData TransferExit"
    UCM->>UCM: "ProcessSwPackage into inactive A/B slot"
    VUCM->>UCM: "Activate with GetProgress monitoring"
    UCM->>SM: "Request update session and stop outdated processes"
    SM-->>UCM: "Function groups set to Verify"
    alt Verification positive
        UCM-->>VUCM: "Activate confirmed"
        VUCM->>BACK: "Confirmation and RXSWIN 0xF195 illustrative"
    else Verification failure
        UCM->>SM: "Rollback to previous Software Clusters"
        UCM-->>VUCM: "Rollback complete and Dem event reported"
    end
    VUCM->>TGT: "Dispatch signed target package over secured gateway"
    VUCM->>UCM: "Finish cleanup and GetHistory"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
    state "Idle and Version Reporting" as IDLE
    state "Package Authenticated and Buffered" as BUFFER
    state "Preparation Transfer and Process" as PREP
    state "Activation and Verify" as ACT
    state "Cleanup and Confirmation" as CLEAN
    state "Revert Processed Packages" as REVERT
    state "Rollback to Known Good" as ROLL
    state "Service Broker Active" as BROKER
    [*] --> IDLE
    IDLE --> BUFFER : "HSM signature and IAM authorisation OK"
    BUFFER --> PREP : "Updatable state granted and resources sufficient"
    BUFFER --> IDLE : "Campaign deferred or cancelled"
    PREP --> ACT : "Activate called after dependency checks"
    PREP --> REVERT : "Transfer or CRC error"
    REVERT --> IDLE : "RevertProcessedSwPackages complete"
    ACT --> CLEAN : "State Management Verify positive"
    ACT --> ROLL : "Verify failure or timeout illustrative"
    ROLL --> IDLE : "Previous known functional state restored"
    CLEAN --> IDLE : "Finish cleanup and history recorded"
    IDLE --> BROKER : "Allowlisted SOME/IP-SD or DDS participant"
    BROKER --> IDLE : "Subscription cancelled or policy revoked"
```

#### 5.3.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `VehiclePackage` | TLS 1.3 + signed manifest | bytes, campaign ID | X.509 mTLS + HSM signature | OEM backend |
| IN/OUT | `PackageManagement` | `ara::com` service interface | `TransferData` blocks, `GetProgress` | `ara::iam` access control *(added by this SWC)* | `ECU-SY-OTA`, diagnostic client |
| OUT | `UpdateSessionRequest` | UDS `0x10 0x02`, `0x28`, `0x85 02` | gated on standstill | `0x29` Authentication | `ECU-SY-DCM`, `ZCU-*` |
| IN/OUT | `ServiceOffer` / `SubscribeEvent` | SOME/IP-SD and DDS discovery | event-driven | Signed allowlist + MACsec | `ECU-NW-BGW`, `HPC-ADAS` |
| OUT | `SecurityEvent` | StbM-timestamped log | on rejection | HSM-backed integrity | `ECU-SY-SEC`, `ECU-SY-SOC` |
| OUT | `RXSWIN` | UDS `DID 0xF195` *(illustrative)* | on read | Read-only after confirmation | Workshop tester / R156 audit |

#### 5.3.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | AP adaptive application in QM VM with controlled access to `ara::vucm`/`ara::ucm` daemons *(assumption)* | *(assumption)* |
| Campaign progress tick | 100 ms *(illustrative)*; UCM transfer bounded by available storage | *(illustrative)* |
| Broker offer processing | <= 20 ms per discovery burst *(illustrative)* | `REQ-NW-PERF-002` |
| FFI rule | Broker has no actuator service IDs; safety-related mode updates never depend on campaign progress | `REQ-HPC-SF-003` |

#### 5.3.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `CAMPAIGN_CONSENT_REQUIRED` | true | true/false | CEV/PSUV; fleet policy CVAN | SEC |
| `ACTIVATION_TIMEOUT_MS` | 30000 *(illustrative)* | 10000–60000 *(illustrative)* | All | ASIL-B / SEC |
| `MAX_CONCURRENT_TRANSFERS` | 2 *(assumption)* | 1–4 *(assumption)* | All | QM |
| `BROKER_ALLOWLIST_REVISION` | signed hash | HSM-managed | All | SEC |

#### 5.3.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Tampered or replayed package | HSM signature and monotonic campaign counter | At transfer start | Reject package; log security event | `U0300-56` *(illustrative)* | `0x27`/`0x29` required; NRC `0x34` on writes |
| Activation verification failure | `ara::sm` Verify negative response | `ACTIVATION_TIMEOUT_MS` *(illustrative)* | `Rollback()` to known functional state; keep RXSWIN | `U0300-56` / `B1D00-49` *(illustrative)* | `0x19`, `0x22 0xF195`, `0x31 0x0202` |
| Unlisted SOME/IP-SD or DDS offer | Signed service allowlist in `ECU-NW-BGW` | <= 20 ms *(illustrative)* | Drop offer, rate-limit source, IDS mirror | `U0101-87` *(illustrative)* | `0x22` security-event DID |
| UDS write attempted while moving | Standstill check < 5 km/h *(illustrative)* | Immediate | Reject with NRC `0x22` / `0x34` | No DTC (security event logged) | `0x2E`/`0x31`/`0x34` gated by `0x29` |

---
