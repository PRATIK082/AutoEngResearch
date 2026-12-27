# SWC-PT-PCM-FFI

**Parent ECU:** `ECU-PT-PCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

### 6.4 `SWC-PT-PCM-FFI` — `FfiPartition_SW` — FFI, WdgM and Shared-Resource Guardian

**ASIL:** D *(illustrative)* · **Responsibility:** enforce ISO 26262-9 coexistence on the merged MCU (MPU regions, core scheduling, shared PMIC/clock/HSM dependent-failure monitoring, WdgM alive/logical supervision) and isolate QM diagnostics/OTA/calibration from ASIL-D torque partitions. · **Partition:** ASIL-D supervisor with QM-facing interface.

#### Block architecture

```mermaid
flowchart LR
    subgraph CFG["Boot and runtime checks"]
        MPUCFG["Signed MPU manifest"]
        SHARED["PMIC clock HSM DFA"]
        BUDGET["QM CPU and resource budget"]
    end
    subgraph SUP["Supervision"]
        WDGM["WdgM alive and logical"]
        FFI["Cross partition access guard"]
        WDG["External watchdog service"]
    end
    subgraph ACT["Reaction"]
        PARTRESET["QM partition reset"]
        SAFE["ASIL D safe state if FFI breached"]
    end
    MPUCFG --> FFI
    SHARED --> SAFE
    BUDGET --> FFI
    FFI --> WDGM --> WDG
    FFI --> PARTRESET
    FFI --> SAFE
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FfiGuard_Run 5 ms"] --> MPU["MPU regions match signed manifest"]
    MPU -->|no| SAFE["ASIL D safe state and no watchdog service"]
    MPU -->|yes| SHARED["PMIC clock HSM fault flags clear"]
    SHARED -->|no| SAFE
    SHARED -->|yes| BUDGET["QM CPU and bus budget within limit"]
    BUDGET -->|no| QMRST["Reset QM partition and log FFI event"]
    BUDGET -->|yes| WDGM["All ASIL D runnables alive and logical OK"]
    WDGM -->|no| SAFE
    WDGM -->|yes| SERVICE["Service external watchdog"]
    QMRST --> DEM["Log security and FFI DTC"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BOOT as "Secure boot and HSM"
    participant FFI as "FfiPartition_SW"
    participant QM as "ObdMon_SW and OTA partition"
    participant TORQ as "UnifiedTorque_SW"
    participant WDG as "External watchdog"
    BOOT->>FFI: "Signed MPU manifest and key status"
    alt manifest or shared resource fault
        FFI->>TORQ: "Request ASIL D safe state"
        FFI->>WDG: "Inhibit watchdog service"
    else partitioning valid
        FFI->>QM: "Grant bounded QM CPU and memory window"
        FFI->>TORQ: "Confirm ASIL D alive and logical checks"
        FFI->>WDG: "Service external watchdog"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> BOOT_CONFIG
    BOOT_CONFIG --> MONITOR : mpu_manifest_verified
    BOOT_CONFIG --> SAFE_STATE : manifest_mismatch
    MONITOR --> QM_CONTAINED : qm_budget_exceeded
    QM_CONTAINED --> MONITOR : qm_partition_reset_ok
    MONITOR --> SAFE_STATE : shared_resource_or_alive_fault
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Signed MPU manifest, PMIC/clock/HSM status, per-partition CPU/bus counters, WdgM alive and logical flags |
| Outputs | QM partition reset, external watchdog service enable, ASIL-D safe-state request, FFI event Dem log |
| Scheduling | 5 ms *(illustrative)* supervisor; external watchdog window *(assumption)*; WCET 0.8 ms *(assumption)* |
| Calibration | QM CPU/bus budget limits, watchdog alive window, logical supervision deadlines, HSM fault mask — all *(assumption)* |
| Failure modes | Common-cause PMIC failure, clock jitter, DMA cross-partition write, OTA overrun, watchdog service starvation |
| DTC / UDS | `P0606` PCM Processor Fault, `U0100` internal communication loss, `B1A01` security/FFI event *(illustrative)*; audit via `0x19` |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-SAF-003`, `REQ-PT-PCM-PERF-004`. **Status**: Approved *(pending DFA/FFI evidence sign-off)*.
