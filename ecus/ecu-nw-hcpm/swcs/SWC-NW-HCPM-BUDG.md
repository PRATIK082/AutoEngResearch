# SWC-NW-HCPM-BUDG

**Parent ECU:** `ECU-NW-HCPM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

### 6.2 `SWC-NW-HCPM-BUDG` — Cross-VM Resource Budget and Cache Governor

**Responsibility:** enforce per-guest CPU, GPU/NPU, DMA, memory-bandwidth and cache way ceilings; measure interference and throttle or quarantine a violating QM guest while preserving safety-reserved budgets. **Partitioning:** AP platform health management / hypervisor governor; hardware QoS and IOMMU enforcement. **Contract:** consumes `BudgetPolicy`, `GuestTelemetry`, `ThermalLimit`; produces `GuestThrottle`, `BudgetViolation`, `InterferenceCounters`.

#### Block architecture

```mermaid
flowchart LR
    POL["Signed budget policy 20 percent safety reserve assumption"]
    CPU["Core pinning and CPU budget timer"]
    GPU["GPU NPU and DMA quota engines"]
    CACHE["Cache way partition and DRAM QoS"]
    MON["WCET and interference counter monitor"]
    GOV["Throttle and quarantine governor"]
    FFI["SWC-NW-HCPM-FFI journal"]
    ISL["SWC-NW-HCPM-ISL alarm"]
    POL --> CPU
    POL --> GPU
    POL --> CACHE
    CPU --> MON
    GPU --> MON
    CACHE --> MON
    MON -->|"Within ceiling"| GOV
    MON -->|"Violation"| GOV
    GOV -->|"QM throttle"| CPU
    GOV -->|"BudgetViolation event"| FFI
    GOV -->|"Safety budget still violated"| ISL
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    CYCLE["10 ms isolation tick illustrative"] --> READ["Read CPU GPU DMA cache and WCET counters"]
    READ --> VALID["Counter plausibility and StbM window check"]
    VALID -->|"Stale or out of range"| SAFE["Freeze QM scheduling and notify island arbitration"]
    VALID -->|"Valid"| QM["QM guest over budget"]
    QM -->|"Yes"| THROT["Throttle or quarantine QM guest within its partition"]
    QM -->|"No"| SAFEBUD["Safety guest over reserved budget"]
    THROT --> LOG["Emit BudgetViolation and append FFI evidence"]
    SAFEBUD -->|"Yes"| SAFE
    SAFEBUD -->|"No"| LOG
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant QM as "QM Consumer Guest"
    participant GOV as "Budget Governor BUDG"
    participant HW as "IOMMU and QoS Hardware"
    participant SF as "Safety VM"
    participant FFI as "FFI Evidence Ledger"
    participant ISL as "Safety Island ISL"
    QM->>HW: "Burst DMA and GPU workload"
    HW->>GOV: "Bandwidth and cache contention counters"
    GOV->>GOV: "Compare against signed budget policy"
    alt QM exceeds ceiling
        GOV->>HW: "Throttle QM DMA and GPU quota"
        GOV->>FFI: "Append timestamped interference event"
        GOV->>SF: "Reserved safety budget preserved"
    else Safety budget violated
        GOV->>ISL: "Budget breach alarm"
        ISL->>ISL: "Enter island arbitration and safe-state path"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "BUDGET ENFORCED" as NORMAL
    state "QM THROTTLED" as THROTTLE
    state "QM QUARANTINED" as QUARANTINE
    state "ISLAND HANDOVER" as HANDOVER
    NORMAL --> THROTTLE : QM ceiling exceeded
    THROTTLE --> NORMAL : Demand returns within ceiling
    THROTTLE --> QUARANTINE : Repeated violation or runaway DMA
    QUARANTINE --> HANDOVER : Safety reservation still violated
    QUARANTINE --> NORMAL : Authenticated recovery and budget verified
    HANDOVER --> NORMAL : Island handback after host recovery
```
