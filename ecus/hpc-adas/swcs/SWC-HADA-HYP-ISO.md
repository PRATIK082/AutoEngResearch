# SWC-HADA-HYP-ISO

**Parent ECU:** `HPC-ADAS`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

### 6.1 `SWC-HADA-HYP-ISO` — Hypervisor, FFI/SEooC Partition Resource & Safety-Island Supervisor

**Allocation & partition:** Hypervisor control partition plus AUTOSAR CP ASIL-D lockstep safety island agent · **ASIL / SEC** *(illustrative)*: ASIL-D(D) supervisor *(illustrative)* / QM control · **Primary requirements:** `REQ-HADA-FR-004`, `REQ-HADA-SF-002`, `REQ-HADA-SF-004`, `REQ-HADA-ENV-004` · **Domain SWC ancestors:** `SWC-HPC-HYP-PRM`, `SWC-HPC-ADS-SUP`

Owns deterministic partition creation, CPU/memory/IO/DMA/GPU/NPU budgeting, startup ordering, IOMMU ownership, thermal/QM shedding and the independent lockstep safety-island heartbeat and MRM veto. It never interprets perception output; it enforces isolation, liveness and the independent safe-state path, carrying explicit SEooC-FFI assumptions pending OEM HARA/DFA.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    BOOT["HSM verified boot and signed partition manifest"]
    HB["AP/QM partition heartbeats"]
    THERM["Cold-plate and case temperature"]
    ISL["Lockstep core and ECC status"]
    SAFE["ECU-SY-SAFE mode digest"]
  end
  subgraph SWC["SWC-HADA-HYP-ISO Hypervisor + CP safety island"]
    HSM["Secure boot and manifest check"]
    BUD["CPU memory DMA GPU budgets"]
    IOM["IOMMU and DMA isolation"]
    MON["Heartbeat and lockstep monitor"]
    DER["Thermal derate and QM shed"]
    ISO["Independent MRM veto"]
    DEMR["Dem and EDR reporter"]
  end
  subgraph OUT["Downstream ports"]
    PART["Partition create reset and budget commands"]
    MRM["Independent MRM veto to safety CAN FD"]
    SHED["QM shedding and thermal throttle"]
    DEM["Dem and EDR events"]
  end
  BOOT --> HSM
  HSM --> BUD
  BUD --> IOM
  IOM --> PART
  HB --> MON
  ISL --> MON
  MON -->|Fault| ISO
  THERM --> DER
  DER --> SHED
  DER -->|Overtemp| ISO
  SAFE --> ISO
  ISO --> MRM
  MON --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HADA-SF-002`, `REQ-HADA-SF-004`, `REQ-HADA-ENV-004`; [web-evidence gap G9](../web-evidence/07-zonal-gateways-and-hpc.md).

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive partition heartbeat, lockstep compare or thermal sample"] --> N1{Signed partition manifest and resource budget CRC OK}
  N1 -->|No| SAFE["Fail-safe: Quarantine QM VM and assert independent MRM veto via safety island"]
  N1 -->|Yes| N2{Lockstep program-flow and dual-inverted safety state OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Thermal headroom and QM budget within calibrated limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit QM partition restart and unsafe actuator delegation"]
  N3 -->|Yes| ACT["Execute bounded partition scheduling and health digest"]
  SAFE --> DEM["Report Dem DFC `U10D0-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Lockstep mismatch, heartbeat starvation or overtemperature first sheds QM partitions, then asserts independent MRM veto on the direct safety CAN FD path (`REQ-HADA-SF-002`, `REQ-HADA-SF-004`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant HSM as "HSM and secure boot"
  participant HYP as "SWC-HADA-HYP-ISO"
  participant ISL as "ASIL-D lockstep safety island"
  participant QM as "QM perception VM"
  participant AP as "ASIL-B(D) planning VM"
  participant SAFE as "ECU-SY-SAFE"
  participant DEM as "Dem and EDR"
  HSM->HYP: Signed partition manifest and A/B slot verification
  HYP->ISL: Start safety island before AP and QM VMs
  ISL->HYP: Independent supply and lockstep comparison active
  HYP->QM: Launch with fixed CPU DMA GPU budget and IOMMU
  HYP->AP: Launch planning VM with PSE51 isolation
  QM->HYP: Heartbeat and resource-usage digest
  alt QM starvation or thermal limit
  HYP->QM: Quarantine and bounded restart
  ISL->SAFE: Assert MRM veto on independent safety CAN FD
  ISL->DEM: Latch EDR and Dem DFC
  else All partitions within budget
  HYP->SAFE: Publish health digest
  end
```

*Sequence basis:* `UC-HADA-001`, `UC-HADA-005`, `UC-HADA-008`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> BOOT: 12 V valid and HSM verified boot started
  BOOT --> PARTITION_START: Safety island launched before AP and QM VMs
  PARTITION_START --> ACTIVE: Budgets IOMMU and heartbeats established
  ACTIVE --> DEGRADED: QM budget overrun or thermal derate
  ACTIVE --> MINIMAL_RISK: Lockstep mismatch or safety-island fault
  DEGRADED --> MINIMAL_RISK: Debounce expiry or double failure
  MINIMAL_RISK --> ACTIVE: Fault cleared and independent supervisor confirms
  ACTIVE --> SLEEP: Stay-alive sleep policy and no active wake
```

| Aspect | Specification |
|---|---|
| Inputs | HSM secure-boot result and signed partition manifest; AP/QM heartbeats; lockstep and ECC status; cold-plate/case temperature; `ECU-SY-SAFE` mode digest |
| Outputs | Partition create/reset/budget commands; QM shedding and throttle; independent MRM veto on direct safety CAN FD; Dem/EDR events |
| Scheduling / WCET | 10 ms supervisor tick *(illustrative)* on lockstep CP island; hypervisor interrupts pinned; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `SupervisorTickMs` = 10, `HbMissThreshold` = 3, `GpuBudgetPercent`, `DmaBudgetPercent`, `ThermalShedDegC` *(all illustrative)* |
| Failure modes | QM CPU/DMA/NPU starvation, lockstep compare error, ECC uncorrectable error, partition manifest CRC mismatch, coolant loss, common-cause supply fault |
| Safe state | Shed QM partitions and assert independent MRM veto; retain `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW` local paths |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D0-68` (partition health), `U10D1-68` (lockstep or ECC fault), `U10D2-13` (thermal shutdown); `0x22` DID `0xF1D0` partition health, `0x31` RID hypervisor self-test, `0x2F` gated by `0x29` Authentication *(illustrative)* |
