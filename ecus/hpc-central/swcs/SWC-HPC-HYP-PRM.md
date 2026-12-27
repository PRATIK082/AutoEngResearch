# SWC-HPC-HYP-PRM

**Parent ECU:** `HPC-CENTRAL`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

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
