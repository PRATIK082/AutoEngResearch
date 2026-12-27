# ECU-NW-HCPM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-NW-HCPM` is the **platform-level supervisor vECU** that owns cross-virtual-machine freedom-from-interference (FFI) enforcement, CPU/GPU/DMA/IOMMU resource budgeting, shared-cache and interconnect interference evidence, and independent safety-island arbitration across the physical central compute nodes. It is **not** a new metal ECU and **not** a fourth HPC anchor: it is a functionally separated, type-bound supervision layer instantiated on each physical HCP (`HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`) as a Type-1 hypervisor host partition plus companion lockstep safety MCU, federated across the vehicle by `ECU-SY-SAFE` and the redundant TSN planes.

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 16 and §3 record that `HPC-CENTRAL`, `HPC-ADAS` and `HPC-COCKPIT` are virtual domain anchors while production E/E uses multiple physical HCPs, and that no existing 153-entry ID owns cross-VM CPU/GPU/DMA/IOMMU budget enforcement, shared-cache FFI evidence or safety-island arbitration. D7 gap `G9` explicitly forbids claiming ASIL-D from hypervisor presence alone ([07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) `G9`), and D5 `GAP-D5-16` requires a common FFI/DFA evidence chain across the three HPC anchors. Existing [hpc-central.md](./hpc-central.md) and [hpc-cockpit.md](./hpc-cockpit.md) describe `SWC-HPC-HYP-PRM` and `SWC-HPC-VM-ISO` per host; `ECU-NW-HCPM` supplies the **vehicle-wide supervision contract, interference budget ontology and safety-island arbitration authority** that those host-local mechanisms implement and evidence.

**Working concept in one paragraph.** After HSM-backed measured boot and signature verification of the static partition manifest, `SWC-NW-HCPM-PART` pins cores, memory regions, interrupts and IOMMU/S2TT device domains for QM, ASIL-B and ASIL-D guests, denying any guest direct actuator access. `SWC-NW-HCPM-BUDG` enforces CPU core reservation, GPU/NPU compute shares, DMA and memory-bandwidth ceilings and last-level-cache way partitioning, continuously measuring cache-miss, bus-contention and WCET interference; a runaway QM guest is throttled or quarantined inside its own partition while a safety guest retains its reserved budget. `SWC-NW-HCPM-ISL` runs on the independent lockstep safety MCU with its own clock and supply domain, supervising hypervisor heartbeats, partition deadlines and thermal/power faults through dual-inverted safe-state words, asserting a bounded minimum-risk safe state through `ECU-SY-SAFE` and the local G1 edge loops when the host is untrustworthy. `SWC-NW-HCPM-FFI` maintains a timestamped, signed interference and dependent-failure ledger that feeds ISO 26262-9:2018 Clause 6 DFA and Clause 5.4.9 / Table 1 decomposition evidence; safety goals are never decomposed and hardware metric targets remain at the parent ASIL. `SWC-NW-HCPM-DIA` gates policy updates and diagnostic routines through UDS `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy fallback) under ISO 14229-1:2026, with UN R156 01 series RXSWIN and A/B rollback interlocks. On ambiguity, interference budget breach or safety-island divergence, the supervisor fails **fail-silent on host arbitration** and delegates to the safety island's independent safe-state path; no hypervisor software fault alone may assert an actuator, and no QM workload may starve a safety partition.

### 1.1 Placement gate G1–G5 decision for `ECU-NW-HCPM`

| Gate | Criterion (from [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D7 domain](../domains/07-zonal-gateways-and-hpc.md)) | Assessment for `ECU-NW-HCPM` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time ASIL-D actuator loop with sub-20 ms FTTI *(illustrative)* | **Triggered for supervision only, excluded for direct actuation.** The safety island owns a bounded safe-state assertion path; brake, steering, airbag and HV contactor loops stay on G1 local edge ECUs | Hypervisor never closes an actuator loop; safety island arbitrates through `ECU-SY-SAFE` and zone safety islands with independent power and clock |
| `G2` | Regional I/O, LIN/CAN FD rim buses, high channel count, local power switching | **Not triggered.** No rim I/O ownership; zone controllers retain all physical rim interfaces | No `ZCU` instantiation of `ECU-NW-HCPM` SWCs; `ZCU-*` supply heartbeat and safe-state acknowledgement only |
| `G3` | Cross-domain consolidation, mixed-criticality resource arbitration, FFI evidence | **Triggered.** Shared SoC hosts QM infotainment, ASIL-B cluster/warning and ASIL-B/ASIL-D ADAS workloads across multiple physical HCPs | Single derived supervisor contract across `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` with federated interference ledger |
| `G4` | Shared / split safety logic with independent supervisor | **Triggered.** Split between hypervisor host partitions, lockstep safety MCU and `ECU-SY-SAFE`; decomposition is valid only with sufficient independence and DFA | `ASIL-B(D)` / `ASIL-D(D)` + `QM(D)` patterns *(illustrative; subject to OEM HARA and DFA)*; safety goal stays at parent ASIL; no ASIL-D claimed from hypervisor alone (`G9`) |
| `G5` | Certified black-box or supplier IP requiring stable toolchain | **Triggered.** Type-1 hypervisor, MMU/IOMMU/S2TT partition map and safety MCU may be SEooCs with certified usage constraints | Signed immutable partition manifest, SEooC-FFI assumption tracing, and HSM-backed anti-rollback; external certification artefacts bound per variant |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Engineering baseline | Marking / basis |
|---|---|---|
| Host | One derived supervisor instantiated per physical HCP board as a Type-1 hypervisor host partition plus companion lockstep safety MCU or in-SoC safety island; cooperates with `ECU-SY-SAFE` | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 16; [hpc-central.md](./hpc-central.md), [hpc-adas.md](./hpc-adas.md), [hpc-cockpit.md](./hpc-cockpit.md) |
| SoC class | Automotive application SoC with hardware virtualisation extensions, MMU and IOMMU/SMMU/S2TT, ECC DDR, GPU/NPU and DMA engines; companion lockstep safety MCU with SMU-class alarm handling *(assumption)* | Type-1 static partitioning and spatial/temporal isolation from 2026-12-26 research corpus ([central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.2); no vendor datasheet claimed |
| Hypervisor stack | Bare-metal Type-1 hypervisor with static core pinning, fixed memory/device partitions, bounded interrupt latency and controlled inter-VM communication; hypervisor alone is **not** a safety mechanism without hardware protection and system safety case | [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.1–§3.2; AUTOSAR R26-11 [release](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), accessed 2026-12-26 |
| Guest stacks | AUTOSAR AP R26-11 Adaptive Applications on safety and service VMs (`ara::exec`, `ara::sm`, `ara::phm`, `ara::com`, `ara::diag`, `ara::log`, `ara::ucm`), AUTOSAR CP R26-11 on lockstep safety MCU, QM POSIX guest for consumer workloads *(assumption)* | AUTOSAR AP EXP Platform Design R25-11 ([PDF](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)), accessed 2026-12-26; R26-11 covers CP and AP updates |
| Interfaces | 100/1000BASE-T1 and 10GBASE-T1 to redundant TSN planes A/B, IEEE 802.1AS gPTP via `ECU-NW-TSYNC`, SOME/IP and DDS via `ECU-NW-CGW` / `ECU-NW-BGW`, DoIP via `ECU-NW-DIAG`, SecOC on CAN FD gateway links, MACsec on Ethernet via `ECU-NW-FW` *(assumption per variant)* | D7 baseline [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) |
| Safety target | `ASIL-D(D)` safety-island arbitration path and `ASIL-B(D)` / `QM(D)` decomposed host supervision *(illustrative; subject to OEM HARA, ISO 26262-9:2018 Clause 5.4.9 / Table 1 and Clause 6 / Clause 7 DFA)*; parent safety goal retains original ASIL and hardware metrics | ISO 26262-9:2018 ([ISO page](https://www.iso.org/standard/68391.html)), accessed 2026-12-26; D7 `G9` |
| Security target | SEC P0 under ISO/SAE 21434 and UN R155 [2025/5]; UN R156 01 series (in force 2026-06-04) for signed partition manifests, RXSWIN and rollback; HSM measured boot and signed ledger | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, 9–16 V static and 7–32 V transient *(assumption, OEM ISO 16750-2 profile pending)*; supervisor incremental share < 3 W *(illustrative)*; liquid cold plate with QM-first thermal throttle *(assumption)* | *(illustrative)* / *(assumption)*; ISO 16750-2:2023 and LV 124 referenced in protocol §2 |
| Budget envelope | Safety-island and supervisor CPU reservation 20 percent *(assumption)*; supervisor isolation tick 10 ms, FFI telemetry cage 100 ms, heartbeat debounce 3 misses / 60 ms *(all illustrative)* | All numeric figures are *(illustrative)* or *(assumption)* until silicon measurement and OEM timing sign-off |

### 1.3 Variant applicability

| Variant | `ECU-NW-HCPM` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Single physical central HCP plus independent safety MCU; reduced GPU/NPU budget, fixed partition manifest without dynamic guest reconfiguration | All 5 SWCs active; two-tier cache way partition *(illustrative)*; no `HPC-ADAS` federation |
| `VAR-PSUV-001` (Premium SUV) | Three physical HCPs federated through `ECU-SY-SAFE` and dual TSN planes; high-performance GPU/NPU shared between ADAS and consumer guests | All 5 SWCs active per HCP plus federated `SWC-NW-HCPM-FFI` ledger aggregation; strict DMA and cache-bandwidth ceiling *(illustrative)* |
| `VAR-CVAN-001` (Commercial van) | Two physical HCPs, extended thermal duty cycle and fleet diagnostic reporting; ADS guest disabled by signed variant binding | `PART`, `BUDG`, `ISL`, `FFI`, `DIA` active with reduced VM set; longer interference log retention *(illustrative)* |

**Trace:** `REQ-NW-HCPM-CFG-001`..`003`, `UC-HCPM-01`..`06`, [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md).

### 1.4 Functional and partition architecture

```mermaid
flowchart TD
    MAN["Signed static partition manifest and HSM measured boot"]
    PART["SWC-NW-HCPM-PART hypervisor host and partition policy"]
    BUDG["SWC-NW-HCPM-BUDG CPU GPU DMA and cache budget governor"]
    FFI["SWC-NW-HCPM-FFI interference and DFA evidence ledger"]
    ISL["SWC-NW-HCPM-ISL lockstep safety island supervisor"]
    DIA["SWC-NW-HCPM-DIA UDS authentication and update gate"]
    VMQ["QM guest consumer and infotainment"]
    VMB["ASIL B warning and cluster guest"]
    VMA["ASIL B D ADAS and control guest"]
    SAFE["ECU-SY-SAFE independent vehicle safety supervisor"]
    EDGE["G1 local ASIL D brake steer HV and airbag loops"]
    BACK["OEM backend and authorised diagnostic tester"]
    MAN -->|"Verified launch"| PART
    PART -->|"Static core memory and IOMMU assignment"| VMQ
    PART -->|"Static core memory and IOMMU assignment"| VMB
    PART -->|"Static core memory and IOMMU assignment"| VMA
    BUDG -->|"Throttle or quarantine"| VMQ
    BUDG -->|"Reserved budget guarantee"| VMB
    BUDG -->|"Reserved budget guarantee"| VMA
    VMQ -->|"Interference counters"| FFI
    VMB -->|"Deadline and E2E status"| FFI
    VMA -->|"Deadline and E2E status"| FFI
    PART -->|"Heartbeat and launch digest"| ISL
    BUDG -->|"Budget breach alarm"| ISL
    FFI -->|"Signed evidence journal"| DIA
    ISL -->|"Dual inverted safe state request"| SAFE
    SAFE -->|"Minimum risk assertion"| EDGE
    ISL -->|"Independent reset and clock gating"| PART
    BACK -->|"DoIP UDS 0x29 or 0x27"| DIA
    DIA -->|"Signed policy or RXSWIN gate"| PART
```

**Diagram trace:** `DOM-NW-HCPM-001`, `SYS1-NW-HCPM-001`, `SYS2-NW-HCPM-001`, `HWE-NW-HCPM-001`, `REQ-NW-SF-004`.

### 1.5 Redundancy, power-domain and signal-isolation topology

```mermaid
flowchart LR
    PWR["Independent SBC and dual power domains"]
    SIA["Safety island lockstep MCU with own clock and SRAM"]
    HYS["Hypervisor host SoC domain"]
    CRQ["QM core cluster and consumer GPU slice"]
    CRS["Reserved safety core and safety VM"]
    IOM["IOMMU S2TT DMA firewall and cache way partition"]
    MEM["ECC DDR and A B UFS storage"]
    ETHA["TSN plane A 1000BASE-T1"]
    ETHB["TSN plane B 1000BASE-T1"]
    ZCU["ZCU FL FR RL RR safety islands"]
    SAFE["ECU-SY-SAFE"]
    PWR -->|"Isolated safety rail"| SIA
    PWR -->|"Main application rail"| HYS
    SIA -->|"Watchdog reset and clock gate"| HYS
    HYS --> CRQ
    HYS --> CRS
    IOM -->|"DMA and cache isolation"| MEM
    CRQ -->|"Bounded shared interconnect"| IOM
    CRS -->|"Reserved bandwidth"| IOM
    SIA -->|"Safe state over independent channel"| ZCU
    SIA -->|"Mode digest and FFI alarm"| SAFE
    ETHA <-->|"MACsec and 802.1AS"| HYS
    ETHB <-->|"FRER redundant path"| HYS
    SAFE -->|"Vehicle level minimum risk"| ZCU
```

**Isolation invariant:** a QM guest may share an interconnect and last-level cache with a safety guest only through `IOM` budget enforcement measured by `SWC-NW-HCPM-FFI`; the `SIA` safe-state path never traverses the hypervisor host or the TSN switch fabric.

### 1.6 Operating modes

```mermaid
stateDiagram-v2
    state "OFF Deep Sleep" as OFF
    state "MEASURED BOOT" as BOOT
    state "PARTITION ACTIVE" as ACTIVE
    state "DEGRADED BUDGET" as DEGRADED
    state "ISLAND ARBITRATION" as ISLAND
    state "SAFE STATE" as SAFE
    state "UPDATE AND VERIFY" as UPDATE
    OFF --> BOOT : Authenticated wake or scheduled timer
    BOOT --> ACTIVE : Manifest signature and IOMMU verified
    BOOT --> SAFE : Boot attestation failure
    ACTIVE --> DEGRADED : Thermal or interference budget breach
    ACTIVE --> UPDATE : Authenticated A B activation request
    ACTIVE --> ISLAND : Heartbeat or deadline miss
    DEGRADED --> ACTIVE : Interference restored and QM throttled
    DEGRADED --> ISLAND : Safety budget violated
    UPDATE --> ACTIVE : VerifyUpdate success
    UPDATE --> SAFE : Rollback and verification failure
    ISLAND --> SAFE : Safe state asserted via ECU-SY-SAFE
    ISLAND --> ACTIVE : Island handback after host recovery
    SAFE --> OFF : Vehicle safe shutdown
```

---
