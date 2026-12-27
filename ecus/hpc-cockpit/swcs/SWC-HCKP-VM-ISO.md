# SWC-HCKP-VM-ISO

**Parent ECU:** `HPC-COCKPIT`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

### 6.1 `SWC-HCKP-VM-ISO` — Hypervisor, SEooC-FFI Partition Resource & Safety-VM Supervisor

**Allocation & partition:** Hypervisor control partition plus ASIL-B safety island agent · **ASIL / SEC** *(illustrative)*: ASIL-B(D) supervisor *(illustrative)* / QM control · **Primary requirements:** `REQ-HCKP-FR-004`, `REQ-HCKP-SF-002`, `REQ-HCKP-SF-004`, `REQ-HCKP-ENV-004` · **Domain SWC ancestors:** `SWC-HPC-HYP-PRM`, `SWC-HPC-VM-ISO`

Owns deterministic partition creation, fixed CPU/memory/IO/DMA/GPU budgeting, IOMMU ownership, startup ordering (safety VM before QM guests), QM quarantine/restart, thermal/QM shedding and the independent safety-VM heartbeat. Carries explicit SEooC-FFI assumptions on shared GPU/display bandwidth pending OEM HARA/DFA.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    BOOT["HSM verified boot and signed partition manifest"]
    HB["Safety VM and QM guest heartbeats"]
    THERM["Case and coolant temperature"]
    ISL["Safety-island and display-path status"]
    SAFE["ECU-SY-SAFE mode digest"]
  end
  subgraph SWC["SWC-HCKP-VM-ISO Hypervisor + safety island"]
    HSM["Secure boot and manifest check"]
    BUD["CPU memory DMA GPU budgets"]
    IOM["IOMMU and DMA isolation"]
    MON["Heartbeat and safety-VM monitor"]
    DER["Thermal derate and QM shed"]
    ISO["Direct display path guard"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    PART["Partition create reset and budget commands"]
    DIRECT["Direct safety display path enable"]
    SHED["QM shedding and GPU throttle"]
    DEM["Dem events"]
  end
  BOOT --> HSM
  HSM --> BUD
  BUD --> IOM
  IOM --> PART
  HB --> MON
  ISL --> ISO
  MON -->|"QM fault"| ISO
  MON -->|"Restart QM"| PART
  THERM --> DER
  DER --> SHED
  DER -->|"Retain safety"| ISO
  SAFE --> ISO
  ISO --> DIRECT
  MON --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HCKP-SF-004`, `REQ-HCKP-ENV-004`; [web-evidence gap G9](../web-evidence/07-zonal-gateways-and-hpc.md).

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive partition heartbeat, GPU/DMA budget or thermal sample"] --> N1{Signed partition manifest and resource budget CRC OK}
  N1 -->|No| SAFE["Fail-safe: Quarantine or restart QM guest and hold direct safety display path"]
  N1 -->|Yes| N2{Safety-VM heartbeat and direct display path OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{GPU DMA and thermal headroom within calibrated limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit QM display takeover and non-safety media restart"]
  N3 -->|Yes| ACT["Execute bounded partition scheduling and health digest"]
  SAFE --> DEM["Report Dem DFC `U10C0-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* QM hang, DMA violation or overtemperature first sheds QM graphics, then quarantines the QM guest while the ASIL-B safety VM and direct cluster tell-tale path stay active (`REQ-HCKP-SF-001`, `REQ-HCKP-SF-004`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant HSM as "HSM and secure boot"
  participant HYP as "SWC-HCKP-VM-ISO"
  participant ISL as "ASIL-B safety island"
  participant SVM as "ASIL-B safety VM"
  participant QM as "QM IVI compositor VM"
  participant DISP as "Direct cluster display path"
  participant DEM as "Dem"
  HSM->HYP: Signed partition manifest and A/B slot verification
  HYP->SVM: Launch safety VM first with direct display path
  SVM->HYP: Safety heartbeat and tell-tale surface ready
  HYP->QM: Launch QM guest with fixed CPU DMA GPU budget and IOMMU
  QM->HYP: Heartbeat and GPU usage digest
  alt QM compositor hang or GPU starvation
  HYP->QM: Quarantine and bounded restart
  HYP->DISP: Hold direct safety display path and overlay
  HYP->DEM: Report partition and display DFC
  else All partitions within budget
  HYP->ISL: Publish health digest
  end
```

*Sequence basis:* `UC-HCKP-001`, `UC-HCKP-005`, `UC-HCKP-008`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> BOOT: 12 V valid and HSM verified boot started
  BOOT --> PARTITION_START: Safety VM launched before QM guests
  PARTITION_START --> ACTIVE: Budgets IOMMU and heartbeats established
  ACTIVE --> DEGRADED: QM budget overrun or thermal derate
  ACTIVE --> SAFE_HMI: Safety VM fault or ECU-SY-SAFE tell-tale command
  DEGRADED --> SAFE_HMI: QM quarantine or debounce expiry
  SAFE_HMI --> ACTIVE: Fault cleared and direct display confirmed
  ACTIVE --> SLEEP: Stay-alive sleep policy and no active wake
```

| Aspect | Specification |
|---|---|
| Inputs | HSM secure-boot result and signed partition manifest; safety-VM and QM heartbeats; safety-island and direct display-path status; case temperature; `ECU-SY-SAFE` mode digest |
| Outputs | Partition create/reset/budget commands; direct safety display path enable; QM shedding and GPU throttle; Dem events |
| Scheduling / WCET | 10 ms supervisor tick *(illustrative)* on ASIL-B safety island; hypervisor interrupts pinned; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `SupervisorTickMs` = 10, `HbMissThreshold` = 3, `GpuBudgetPercent`, `DmaBudgetPercent`, `ThermalShedDegC` *(all illustrative)* |
| Failure modes | QM compositor hang, runaway DMA, GPU/NPU starvation, safety-VM heartbeat loss, manifest CRC mismatch, shared display-path fault, coolant loss |
| Safe state | Shed QM graphics, hold direct cluster tell-tale and warning overlay path; report Dem DFC and retain independent safety supply |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C0-68` (partition health), `U10C1-68` (safety-VM heartbeat), `U10C2-13` (thermal shutdown); `0x22` DID `0xF1C0` partition health, `0x31` RID hypervisor self-test *(illustrative)* |
