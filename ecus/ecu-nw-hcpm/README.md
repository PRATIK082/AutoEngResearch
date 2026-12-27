# ECU-NW-HCPM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

# ECU-NW-HCPM — Central Compute / HCP Hypervisor FFI & Safety-Island Supervisor vECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-HCPM` · **Canonical name:** Central Compute / HCP Hypervisor FFI & Safety-Island Supervisor · **Domain:** `D7 — Zonal Gateways, Central HPC and Networking` · **Layer:** `01d` living engineering handbook
**Baseline / provenance:** `DERIVED` Wave B addition from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 16, §2.1 (`P2` batch), §6 row 16 and §7.1; anchored to D7 gaps `G8`/`G9` and D5 `GAP-D5-16`; cross-checked against the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` anchors
**Parent derivation:** [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) · **Reality ledger:** [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) gaps `G8`, `G9`
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA/TARA, SEooC-FFI qualification, interference measurement on selected silicon and dependent-failure analysis *(assumption)*

---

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

## 2. Use-Case Catalogue (`UC-HCPM-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-HCPM-01` | Authenticated wake source, `ECU-SY-HSM`, `SWC-NW-HCPM-PART`, `ECU-SY-SAFE` | Authenticated wake or power-mode transition | HSM secure boot active; signed static partition manifest bound to variant | Type-1 hypervisor launches in fixed order; core pinning, memory and IOMMU/S2TT maps verified; launch digest sent to safety island and `ECU-SY-SAFE` | Hold board in reset and assert fail-silent safe state on manifest mismatch | `REQ-NW-HCPM-FUN-001`, `REQ-NW-HCPM-SEC-001` |
| `UC-HCPM-02` | `SWC-NW-HCPM-BUDG`, QM guest, safety VM, `SWC-NW-HCPM-FFI` | QM CPU burst, runaway DMA, shared-cache or GPU/NPU contention | Reserved budgets and cache way partition programmed at boot | QM guest throttled or quarantined within its partition; safety VM WCET bound preserved; interference event timestamped and journaled | If safety-reserved budget still violated, hand arbitration to safety island | `REQ-NW-HCPM-FUN-002`, `REQ-NW-HCPM-PERF-001` |
| `UC-HCPM-03` | `SWC-NW-HCPM-ISL`, hypervisor host, `ECU-SY-SAFE`, `ZCU-*` safety islands | Heartbeat miss, deadline overrun, lockstep error, supply or thermal fault | Independent safety rail, clock and dual-inverted safe-state word alive | 3-miss debounce / 60 ms *(illustrative)* then freeze host arbitration, reset or clock-gate offending domain, request bounded minimum-risk state via `ECU-SY-SAFE` | Safe-state request asserted on independent channel; G1 local loops remain intact | `REQ-NW-HCPM-SAF-001`, `REQ-NW-HCPM-SAF-002` |
| `UC-HCPM-04` | `SWC-NW-HCPM-FFI`, OEM safety authority, `ECU-SY-EDR` | Scheduled evidence export or dependent-failure investigation | StbM sync valid; append-only signed journal CRC intact | Export correlated CPU/GPU/DMA/cache/WCET interference counters and DFA candidate logs supporting ISO 26262-9:2018 Clause 6 analysis and decomposed-requirement independence arguments | Withhold corrupted evidence window; log `FfiEvidenceIntegrity` and never infer FFI compliance from missing data | `REQ-NW-HCPM-FUN-004`, `REQ-NW-HCPM-SAF-004` |
| `UC-HCPM-05` | Authorised tester, OEM backend, `SWC-NW-HCPM-DIA`, `ECU-SY-UCM` | Partition manifest update, RID self-test or DTC readout over DoIP | Standstill and updatable state; `0x29` Authentication preferred or `0x27` fallback; RXSWIN assigned under UN R156 01 series | Policy or A/B software cluster activated with anti-rollback and safety-island confirmation; RXSWIN reported | Reject unauthenticated write, restore last known-good manifest, preserve journal | `REQ-NW-HCPM-SEC-003`, `REQ-NW-HCPM-DIA-004` |
| `UC-HCPM-06` | `ECU-NW-TSYNC`, `ECU-NW-FW`, `ECU-NW-BGW`, `SWC-NW-HCPM-BUDG` | Timebase loss, MACsec key rollover or cross-HPC service surge | gPTP sync-status and firewall allowlist active | TSN class-A budget preserved; non-safety SOME/IP and DDS traffic deprioritised; security event mirrored to IDS | On sync invalid, safety VM rejects fusion frames and island maintains safe-state arbitration | `REQ-NW-HCPM-IF-003`, `REQ-NW-HCPM-PERF-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 34 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 16 / §6 row 16, [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) requirements `REQ-NW-SF-004` / `REQ-NW-PERF-002`, and gap ledger `G8` / `G9`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-FUN-001` | `SYS.2` | `ECU-NW-HCPM` shall verify a signed static partition manifest at measured boot and enforce core pinning, memory regions, interrupt ownership and IOMMU/S2TT device domains for each guest before any guest starts | Spatial isolation is the preconditions for FFI; D7 `G9` forbids ASIL-D from hypervisor presence alone | `ASIL-D(D)` *(illustrative)* / P0 | `G8`, `G9`; `REQ-NW-SF-004`; [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.2 | Boot negative test with tampered manifest and unauthorised DMA target | `UC-HCPM-01` |
| `REQ-NW-HCPM-FUN-002` | `SWE.1` | `SWC-NW-HCPM-BUDG` shall enforce per-guest CPU, GPU/NPU, DMA and memory-bandwidth ceilings plus shared-cache way partitioning, and throttle or quarantine a budget-violating QM guest without resetting a safety guest | Bounds shared-cache and interconnect interference across mixed-criticality guests | `ASIL-B(D)` *(illustrative)* / P0 | `G9`; `REQ-NW-PERF-002`; [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) `G9` | HIL resource-starvation stress and cache-contention bench | `UC-HCPM-02` |
| `REQ-NW-HCPM-FUN-003` | `SYS.2` | `SWC-NW-HCPM-ISL` shall monitor host heartbeat, partition deadlines, lockstep alarms and thermal/power faults on an independent safety MCU and arbitrate a bounded safe-state request via `ECU-SY-SAFE` and zone safety islands | Independent supervision when host software or its power/clock domain misbehaves | `ASIL-D(D)` *(illustrative)* / P0 | `REQ-NW-SF-001`, `REQ-NW-SF-002`; `ECU-SY-SAFE`; [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §4 | Fault injection on heartbeat, lockstep and supply; verify independent safe-state path | `UC-HCPM-03` |
| `REQ-NW-HCPM-FUN-004` | `SWE.1` | `SWC-NW-HCPM-FFI` shall collect StbM-timestamped CPU, GPU, DMA, memory-bandwidth, cache-miss and WCET interference evidence into an append-only signed journal for ISO 26262-9:2018 Clause 6 dependent-failure analysis | Makes FFI and independence arguments auditable rather than asserted | `ASIL-B` *(illustrative)* / P0 | ISO 26262-9:2018 Clause 6; `G9`; [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) item 11 | Journal integrity check and DFA evidence review | `UC-HCPM-04` |
| `REQ-NW-HCPM-FUN-005` | `SWE.1` | On interference budget exhaustion, ambiguous telemetry or safety-island divergence, `ECU-NW-HCPM` shall fail silent on host arbitration, freeze non-safety VM scheduling and delegate to the island safe-state path, never asserting an actuator directly | Fail-silent host with independent fallback bounds dependent failures | `ASIL-D(D)` *(illustrative)* / P0 | `G1`, `G9`; `REQ-NW-HCPM-SAF-003` | Injection of ambiguous telemetry and host divergence | `UC-HCPM-02`, `UC-HCPM-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-PERF-001` | `SYS.2` | Safety-island and supervisor partition CPU reservation shall be 20 percent *(assumption)* with isolation tick 10 ms *(illustrative)*, budget enforcement reaction <= 20 ms *(illustrative)* and FFI telemetry cage 100 ms *(illustrative)*, independent of QM guest load | Temporal isolation and bounded interference reaction | `ASIL-D(D)` *(illustrative)* / P0 | `G9`; `REQ-NW-PERF-002`; *(illustrative)* targets | Oversubscribed QM stress test; count safety-tick overruns = 0 | `UC-HCPM-02` |
| `REQ-NW-HCPM-PERF-002` | `SWE.3` | Heartbeat debounce shall be 3 missed frames / 60 ms *(illustrative)* before safe-state arbitration, and the island safe-state word shall be asserted within 20 ms *(illustrative FTTI assumption)* of confirmed host failure | Bounds host failure detection without nuisance trips | `ASIL-D(D)` *(illustrative)* / P0 | `REQ-NW-PERF-003`; `ECU-SY-SAFE` | Timestamped fault-injection trace across power and thermal corners | `UC-HCPM-03` |
| `REQ-NW-HCPM-PERF-003` | `SYS.2` | Cross-HPC supervisor telemetry shall preserve TSN class-A scheduling windows and gPTP sync status from `ECU-NW-TSYNC`, adding <= 5 ms per hop *(illustrative)* while rejecting skewed evidence windows | Interference evidence must be time-correlated across physical HCPs | `ASIL-B(D)` *(illustrative)* / P1 | `REQ-NW-IF-004`; `ECU-NW-TSYNC`; IEEE 802.1AS / 802.1DG | Network stress plus time-skew injection bench | `UC-HCPM-06` |
| `REQ-NW-HCPM-PERF-004` | `HWE` | DMA and memory-bandwidth ceilings shall be enforced in hardware IOMMU/S2TT and interconnect QoS with measured worst-case shared-cache interference below the budgeted margin *(illustrative margin 15 percent)* | Hardware enforcement is required for a defensible FFI claim | `ASIL-B(D)` *(illustrative)* / P0 | `G9`; [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.2 | Silicon interference measurement across cache and DRAM bank contention patterns | `UC-HCPM-02`, `UC-HCPM-04` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-SAF-001` | `SYS.1` | Safety Goal `SG-NW-HCPM-001`: no single host software fault, QM guest memory/DMA corruption or shared-resource starvation shall prevent the safety island from asserting the bounded minimum-risk safe state within FTTI *(illustrative 20 ms)*; safety goal is never decomposed | Parent safety goal retains original ASIL under ISO 26262-9:2018 | `ASIL-D` *(illustrative pending OEM HARA)* / P0 | ISO 26262-9:2018 Clause 5.4.9 / Table 1; `G9`; `SF-SDV-001` | HARA/FTA plus HIL single-fault injection campaign | `UC-HCPM-03` |
| `REQ-NW-HCPM-SAF-002` | `SYS.2` | TSR `TSR-NW-HCPM-01`: the safety island shall use independent supply, clock, SRAM and dual-inverted safe-state storage with program-flow and lockstep monitoring, and read back the safe-state word before assertion | Prevents common-cause loss of host and supervisor | `ASIL-D(D)` *(illustrative)* / P0 | `REQ-NW-SF-002`; ISO 26262-9:2018 Clause 6 DFA | Fault injection on clock, supply and inverted-word mismatch | `UC-HCPM-03` |
| `REQ-NW-HCPM-SAF-003` | `SWE.1` | SSR `SSR-NW-HCPM-01`: hypervisor host partitions shall have no direct actuator signal path; all safety-relevant commands traverse E2E-protected gateway or safety-island arbitration with allowlisted destinations | Enforces `G1` and the `HPC-CENTRAL` / `ZCU-*` ownership firewall | `ASIL-D(D)` *(illustrative)* / P0 | `G1`; `REQ-NW-SF-004`; `ECU-NW-FW` | Static partition review plus negative test of guest actuator frames | `UC-HCPM-01`, `UC-HCPM-03` |
| `REQ-NW-HCPM-SAF-004` | `HAZ` | Dependent-failure analysis per ISO 26262-9:2018 Clause 6 and Clause 7 shall explicitly cover shared SoC die, shared power/clock, shared cache/interconnect, shared hypervisor binary and common calibration/toolchain; every `ASIL-B(D)` claim shall retain hardware metric targets at the parent ASIL | D7 `G9` prohibition on claiming ASIL-D from hypervisor alone | `ASIL-D` / P0 | ISO 26262-9:2018 Clause 5.4.9 Table 1, Clause 6, Clause 7; [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) DFA note | Independent safety assessor DFA sign-off and FFI measurement report | `UC-HCPM-04` |
| `REQ-NW-HCPM-SAF-005` | `SWE.4` | Interference counters and safe-state words shall use bounded loops, static allocation, CRC and independent read-back; any out-of-range or stale counter shall freeze arbitration and demand island handover | Code-level defence against stuck-at and data corruption | `ASIL-D(D)` *(illustrative)* / P1 | `SWE4-NW-HCPM-001`; `REQ-NW-HCPM-SAF-002` | Unit fault injection and MISRA/CERT static analysis | `UC-HCPM-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-SEC-001` | `SYS.2` | `ECU-SY-HSM` shall verify measured boot and signed partition manifest before hypervisor launch; unsigned or rolled-back manifests shall block boot and assert the island safe-state handshake | Prevents malicious repartitioning of a safety guest | SEC P0 | `REQ-SY-BOOT-001`; `ECU-SY-HSM`; UN R155 [2025/5] | Tampered manifest boot test and anti-rollback test | `UC-HCPM-01` |
| `REQ-NW-HCPM-SEC-002` | `SWE.2` | Inter-VM communication shall be allowlisted and rate-limited; guest-to-guest shared memory shall be mediated by the hypervisor with MACsec on Ethernet trunks and SecOC on gateway CAN FD PDUs | Contains a compromised QM guest before it reaches safety services | SEC P0 | `REQ-NW-SEC-001`; `ECU-NW-FW`; `ECU-NW-BGW` | Unauthorised inter-VM channel and replay injection | `UC-HCPM-02`, `UC-HCPM-06` |
| `REQ-NW-HCPM-SEC-003` | `SWE.2` | Partition manifest updates, supervisor diagnostic routines (`0x31`) and interference-journal erase shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy fallback) under ISO 14229-1:2026 with append-only security-event logging | Keeps certificate-based authentication distinct from legacy seed-key access | SEC P0 | ISO 14229-1:2026 (`0x27` + `0x29`); `ECU-SY-DCM` | Negative test of both services; verify `0x29` APCE/ACR path and `0x27` fallback | `UC-HCPM-05` |
| `REQ-NW-HCPM-SEC-004` | `SYS.2` | Hypervisor and safety-island OTA activation shall be inhibited unless standstill, updatable state and sufficient power are confirmed; failed activation shall roll back to last known-good manifest and preserve the signed interference journal | UN R156 01 series safe execution, power sufficiency, rollback and RXSWIN | SEC P0 | UN R156 01 series (in force 2026-06-04); `ECU-SY-UCM`; `ECU-SY-OTA` | Interrupted update and power-loss bench test | `UC-HCPM-05` |
| `REQ-NW-HCPM-SEC-005` | `SWE.3` | `SWC-NW-HCPM-FFI` journal entries shall be integrity-protected with HSM-backed signing and monotonic sequence numbers; export over diagnostic transport shall be read-only unless authenticated | Prevents falsification of safety and forensic evidence | SEC P1 | `ECU-SY-HSM`; `ECU-SY-EDR` | Journal tamper test and unauthenticated export denial | `UC-HCPM-04`, `UC-HCPM-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-DIA-001` | `SYS.1` | `ECU-NW-HCPM` shall expose host-isolation, budget-breach, island-arbitration and evidence-integrity events as local Dem entries readable via UDS `0x19` through `ECU-NW-DIAG` and `ECU-NW-CGW`, without substituting for vehicle-level safety DTC owners | Serviceability with clear diagnostic ownership | `ASIL-B` *(illustrative)* / P1 | `ECU-SY-DEM`, `ECU-NW-DIAG`; ISO 14229-1:2026 | Inject each fault class and verify DTC, freeze frame and severity bit | `UC-HCPM-03`, `UC-HCPM-04` |
| `REQ-NW-HCPM-DIA-002` | `SWE.2` | Diagnostic service set `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x34`, `0x3E`, `0x85` shall be supported over DoIP with routing via `ECU-NW-DIAG`; DID `0xF6A0` active partition digest, `0xF6A1` budget telemetry, `0xF6A2` interference journal summary and `0xF6A3` RXSWIN *(all illustrative DID allocations)* | Standardised bench and field diagnostics with OEM-specific DID table | SEC / `ASIL-B` *(illustrative)* / P2 | ISO 14229-1:2026; ISO 13400-2:2025; `ECU-NW-DIAG` | UDS conformance suite over DoIP | `UC-HCPM-04`, `UC-HCPM-05` |
| `REQ-NW-HCPM-DIA-003` | `SWE.1` | RID `0x0311` shared-cache interference self-test and `0x0312` safety-island arbitration self-test *(illustrative)* shall execute only at standstill with `0x29` Authentication or `0x27` SecurityAccess and shall be aborted if any safety guest misses a deadline | Actuator-safe proof of isolation mechanisms | `ASIL-D(D)` *(illustrative)* / P1 | ISO 14229-1:2026; `REQ-NW-HCPM-SAF-002` | Standstill RID pass plus injected-deadline abort test | `UC-HCPM-05` |
| `REQ-NW-HCPM-DIA-004` | `SYS.2` | `SWC-NW-HCPM-DIA` shall report RXSWIN per UN R156 01 series paragraph `7.2.1.2` and refuse manifest or supervisor activation when RXSWIN is missing or inconsistent with the type-approval configuration | 01-series update precondition and readability | SEC P0 | UN R156 01 series §7.1.1.3, §7.1.4, §7.2.1.2; [08-safety-cyber-ota-diagnostics.md](../web-evidence/08-safety-cyber-ota-diagnostics.md) `G-D8-03` | RXSWIN negative test and OBD/readability check | `UC-HCPM-05` |
| `REQ-NW-HCPM-DIA-005` | `SWE.2` | UDS `0x28` CommunicationControl and `0x85` DTCSetting shall not suppress the safety-island arbitration path or the `ECU-SY-SAFE` minimum-risk channel | Diagnostic sessions must never mute the safety plane | `ASIL-D(D)` *(illustrative)* / P0 | `REQ-D8-SEP-001`; `ECU-SY-SAFE` | Diagnostic session fault injection with simultaneous island fault | `UC-HCPM-03`, `UC-HCPM-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-CFG-001` | `SYS.2` | Partition manifests and resource budgets shall be bound to signed vehicle-variant and type-approval datasets at boot; unsigned or mismatched datasets shall inhibit guest launch | Prevents cross-variant mismanagement of safety budgets | `ASIL-D(D)` *(illustrative)* / P0 | `G8`; `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` | Variant dataset tamper test across all three variants | `UC-HCPM-01` |
| `REQ-NW-HCPM-CFG-002` | `SWE.2` | Dynamic VM reconfiguration shall be disabled in production *(assumption)*; if enabled for development, it shall require `0x29` Authentication, standstill and a fresh DFA impact check before activation | Static partitioning is the basis of the FFI argument | `ASIL-B(D)` *(illustrative)* / P0 | `G9`; [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.2 | Attempt unauthorised runtime repartitioning | `UC-HCPM-05` |
| `REQ-NW-HCPM-CFG-003` | `HWE` | Supervisor calibration constants (CPU reservation 20 percent, cache way mask, DMA ceilings, 3-miss heartbeat debounce) shall be CRC-protected with dual-inverted redundancy and last known-good fallback | Detects stuck-at and corrupted calibration storage | `ASIL-D(D)` *(illustrative)* / P1 | `REQ-NW-CFG-003`; *(all numeric values illustrative or assumption)* | Calibration CRC and inverted-word fault injection | `UC-HCPM-01`, `UC-HCPM-03` |

### 3.7 Interface requirements (signals, services, units, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-IF-001` | `SYS.2` | `ECU-NW-HCPM` shall expose `PartitionDigest`, `BudgetViolation`, `IslandMode` and `FfiEvidenceReady` over SOME/IP with E2E Profile 11 and StbM timestamp on the supervisor VLAN, consumed by `ECU-SY-SAFE` and `ECU-SY-VHM` *(assumption)* | Coherent cross-HPC supervision state | `ASIL-B(D)` *(illustrative)* / P1 | `REQ-NW-IF-001`; AUTOSAR FO E2E Protocol | E2E counter and timestamp corruption test | `UC-HCPM-04`, `UC-HCPM-06` |
| `REQ-NW-HCPM-IF-002` | `SWE.2` | Safety-island safe-state request shall use a dedicated point-to-point channel with dual-inverted words and independent read-back, bypassing the hypervisor host, TSN switches and SOME/IP middleware | Guarantees a single-fault-tolerant safety path | `ASIL-D(D)` *(illustrative)* / P0 | `G1`; `REQ-NW-SF-002` | Cut host power and switch link during arbitration | `UC-HCPM-03` |
| `REQ-NW-HCPM-IF-003` | `SYS.2` | Supervisor telemetry shall consume `SyncStatus` from `ECU-NW-TSYNC` and firewall events from `ECU-NW-FW`; skewed or unauthenticated inputs shall be rejected fail-silent and logged | Prevents corrupted evidence or spoofed sync from masking interference | `ASIL-B(D)` *(illustrative)* / P1 | `REQ-NW-IF-004`; `ECU-NW-TSYNC`, `ECU-NW-FW` | Time-skew and SecOC MAC injection | `UC-HCPM-06` |
| `REQ-NW-HCPM-IF-004` | `SWE.1` | Guest-to-hypervisor hypercalls for budget telemetry shall be bounded in argument size and rate; any out-of-contract hypercall shall be denied without changing partition state | Prevents a compromised guest from manipulating the supervisor | SEC / `ASIL-B(D)` *(illustrative)* / P1 | `G9`; Type-1 static partitioning | Fuzz hypercall interface and verify partition state unchanged | `UC-HCPM-02` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-NW-HCPM-ENV-001` | `HWE` | Supervisor hardware shall meet UN R10 EMC and the OEM ISO 16750-2:2023 electrical-load and LV 124 profile *(variant-specific test plan pending)*; safety-island supply shall ride through ISO 7637-2 transients without losing safe-state authority | EMC or supply dip must not disable independent supervision | `ASIL-D` (supporting) / P1 | `REQ-NW-ENV-003`; ISO 16750-2:2023; UN R10 | EMC chamber, load-dump and transient immunity bench | `UC-HCPM-03` |
| `REQ-NW-HCPM-ENV-002` | `HWE` | Safety island shall retain its own clock, reset and SRAM so thermal shutdown or power gating of the application SoC domain does not suppress safe-state arbitration | Power-domain independence under thermal fault | `ASIL-D(D)` *(illustrative)* / P0 | `G4`; `REQ-NW-ENV-004` | Thermal soak withapplication-rail shutdown | `UC-HCPM-03` |
| `REQ-NW-HCPM-ENV-003` | `SYS.2` | On thermal or power limit, the governor shall throttle QM guests first and preserve safety-reserved budgets before any supervisor degradation; throttle thresholds are variant calibration *(assumption)* | Thermal management must not create a dependent failure with safety partitions | `ASIL-B(D)` *(illustrative)* / P1 | `REQ-NW-ENV-004`; *(illustrative)* thresholds | Thermal soak with stress workload and interference measurement | `UC-HCPM-02` |
| `REQ-NW-HCPM-ENV-004` | `HWE` | Liquid cold plate and ECC memory *(assumption)* shall bound single-event upset and thermal-induced timing drift; uncorrectable ECC in supervisor SRAM shall trigger island arbitration | Hardware fault containment for an ASIL-D supervisor path | `ASIL-D(D)` *(illustrative)* / P1 | `REQ-NW-ENV-003`; *(assumption)* silicon selection | ECC fault injection and thermal cycling | `UC-HCPM-03`, `UC-HCPM-04` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain references (`spec-kit-v-model` v0.7.2) are plain-code notes only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-NW-HCPM-001` Domain intent | Vehicle-wide HCP hypervisor FFI, cross-VM resource budget and safety-island arbitration supervisor across `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` resolving D7 `G8`/`G9` and D5 `GAP-D5-16` | `ATP-HCPM-001`, `ATP-HCPM-002` | `REQ-NW-HCPM-FUN-001`, `REQ-NW-HCPM-SAF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-NW-HCPM-001` Stakeholder + safety goal | `SG-NW-HCPM-001`: no QM guest fault or shared-resource starvation shall prevent bounded minimum-risk safe-state assertion by the independent safety island; parent ASIL retained | `ATP-HCPM-001`, `ATP-HCPM-002` | `DOM-NW-HCPM-001` | **Status**: Approved |
| `HAZ` | `HAZ-NW-HCPM-001` HARA / hazard and DFA basis | QM DMA corruption of safety memory, shared-cache WCET overrun, common power/clock failure, shared hypervisor binary defect, unsafe repartitioning and common calibration fault; ISO 26262-9:2018 Clause 6 / Clause 7 DFA | `ATP-HCPM-002`, `ATP-HCPM-003` | `SYS1-NW-HCPM-001`, `REQ-NW-HCPM-SAF-004` | **Status**: Approved |
| `SYS.2` | `SYS2-NW-HCPM-001` TSR + allocation | Allocate `SWC-NW-HCPM-PART/BUDG/ISL/FFI/DIA` to Type-1 host partition plus lockstep safety MCU; static IOMMU map, hardware QoS ceilings, independent safe-state channel, `0x29`/`0x27` gate, `G1` actuator firewall | `STP-HCPM-001`, `STP-HCPM-002`, `STP-HCPM-004` | `SYS1-NW-HCPM-001`, `REQ-NW-HCPM-SAF-002`, `REQ-NW-HCPM-IF-002` | **Status**: Approved |
| `HWE` | `HWE-NW-HCPM-001` Hardware requirements | Hardware virtualisation extensions, MMU/IOMMU/S2TT, interconnect QoS, cache way partitioning, ECC DDR/SRAM, lockstep safety MCU with independent supply/clock, HSM measured boot, UN R10 / ISO 16750 envelope | `STP-HCPM-003` | `SYS2-NW-HCPM-001`, `REQ-NW-HCPM-ENV-001`..`004` | **Status**: Approved |
| `SWE.1` | `SWE1-NW-HCPM-001` SSR | Manifest verification, per-guest CPU/GPU/DMA/bandwidth/cache budget enforcement, island heartbeat and dual-inverted safe-state handling, signed interference journal, fail-silent host arbitration | `ITP-HCPM-001`, `ITP-HCPM-002` | `SYS2-NW-HCPM-001`, `REQ-NW-HCPM-FUN-002`, `REQ-NW-HCPM-SAF-003` | **Status**: Approved |
| `SWE.2` | `SWE2-NW-HCPM-001` SW architecture | AUTOSAR R26-11 CP on safety island plus AP platform/host services: 5 named SWCs with static VFB/PortInterfaces, allowlisted inter-VM channels, `ara::phm`/`ara::log`/`ara::diag` integration and Dem/Dcm ownership | `ITP-HCPM-003`, `ITP-HCPM-004` | `SWE1-NW-HCPM-001`, `REQ-NW-HCPM-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-NW-HCPM-001` Module / detailed design | `PartitionVerify_Run`, `BudgetGovern_Run`, `IslandArbitrate_Run`, `FfiJournal_Run`, `SupervisorDiag_Run` with bounded state machines and explicit fail-safe branches | `UTP-HCPM-001`, `UTP-HCPM-002` | `SWE2-NW-HCPM-001`, `REQ-NW-HCPM-PERF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-NW-HCPM-001` Code-level design | Static allocation, bounded loops, dual-inverted safe-state words, CRC and independent read-back, monotonic journal sequence, MISRA C:2025 / CERT C oriented guards | `UTP-HCPM-003` | `SWE3-NW-HCPM-001`, `REQ-NW-HCPM-SAF-005` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-HCPM-001`..`003` | `DOM-NW-HCPM-001`, `SYS1-NW-HCPM-001`, `HAZ-NW-HCPM-001` | `REQ-NW-HCPM-FUN-001`, `REQ-NW-HCPM-SAF-001`, `REQ-NW-HCPM-SAF-004` | `**Status**: Approved` on `SYS.1` | HARA/DFA evidence covers shared-die, cache, power, clock, hypervisor binary and calibration; no ASIL-D claimed from hypervisor alone; independent island reaches safe state under single faults |
| System | `STP-HCPM-001`..`004` | `SYS2-NW-HCPM-001`, `HWE-NW-HCPM-001` | `SYS2-NW-HCPM-001`, `HWE-NW-HCPM-001`, `REQ-NW-HCPM-IF-002`, `REQ-NW-HCPM-ENV-002` | `**Status**: Approved` on `HWE` | Host power/clock cut leaves island safe-state path intact; tampered manifest blocks boot; hardware IOMMU denies unauthorised DMA; gPTP skew rejected |
| Integration | `ITP-HCPM-001`..`004` | `SWE1-NW-HCPM-001`, `SWE2-NW-HCPM-001` | `SWE1-NW-HCPM-001`, `SWE2-NW-HCPM-001`, `REQ-NW-HCPM-SEC-003`, `REQ-NW-HCPM-DIA-004` | `**Status**: Approved` on `SWE.2` | QM starvation throttled with zero safety-tick overruns; `0x29`/`0x27` separation, DID `0xF6A0`..`0xF6A3`, RID `0x0311`/`0x0312` and RXSWIN checks pass |
| Unit | `UTP-HCPM-001`..`003` | `SWE3-NW-HCPM-001`, `SWE4-NW-HCPM-001` | `SWE3-NW-HCPM-001`, `SWE4-NW-HCPM-001`, `REQ-NW-HCPM-SAF-005` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-word mismatch, stale counter or journal CRC fault freezes arbitration; 100 percent branch coverage on ASIL-D guards *(illustrative target)* |

```mermaid
flowchart LR
    DOM["DOM NW HCPM 001"] --> S1["SYS1 NW HCPM 001"]
    S1 --> HAZ["HAZ NW HCPM 001"]
    HAZ --> S2["SYS2 NW HCPM 001"]
    S2 --> HWE["HWE NW HCPM 001"]
    S2 --> W1["SWE1 NW HCPM 001"]
    W1 --> W2["SWE2 NW HCPM 001"]
    W2 --> W3["SWE3 NW HCPM 001"]
    W3 --> W4["SWE4 NW HCPM 001"]
    ATP["ATP HCPM 001 to 003"] -. verifies .-> S1
    STP["STP HCPM 001 to 004"] -. verifies .-> S2
    STP -. verifies .-> HWE
    ITP["ITP HCPM 001 to 004"] -. verifies .-> W2
    UTP["UTP HCPM 001 to 003"] -. verifies .-> W4
```

### 4.2 SWE.4 MISRA C:2025 / CERT C excerpt — dual-inverted island arbitration and budget guard

Illustrative production-shaped excerpt for `SWC-NW-HCPM-ISL` / `SWC-NW-HCPM-BUDG`; symbol names are generic and all calibration constants are *(illustrative)* or *(assumption)* pending OEM HARA and silicon measurement.

```c
/* MISRA C:2025 / CERT C oriented: static allocation, no dynamic memory, bounded loops */
#include <stdint.h>
#include <stdbool.h>

#define HCPM_ENABLE_WORD        0xA55AU     /* dual-inverted storage, illustrative */
#define HCPM_ENABLE_INVERSE     0x5AA5U     /* complementary word, illustrative */
#define HCPM_HEARTBEAT_MAX_MISS 3U          /* 3 misses / 60 ms, illustrative */
#define HCPM_BUDGET_MAX_PCT     20U         /* safety reservation, assumption */
#define HCPM_COUNTER_MAX        4000000000U /* saturation bound, illustrative */

typedef enum {
    HCPM_ARB_NORMAL = 0U,
    HCPM_ARB_THROTTLE = 1U,
    HCPM_ARB_ISLAND = 2U,
    HCPM_ARB_SAFE = 3U
} HcpmArbitrationState;

typedef struct {
    uint32_t enable;
    uint32_t enable_inv;
    uint32_t heartbeat_miss;
    uint32_t safety_budget_pct;
    uint32_t interference_events;
    HcpmArbitrationState state;
} HcpmIslandContext;

static HcpmIslandContext isl_ctx;

static bool Hcpm_EnableWordsValid(const HcpmIslandContext *ctx)
{
    bool valid = false;
    if (ctx != NULL) {
        valid = ((ctx->enable == HCPM_ENABLE_WORD) &&
                 (ctx->enable_inv == HCPM_ENABLE_INVERSE));
    }
    return valid;
}

static void Hcpm_RequestIslandSafeState(HcpmIslandContext *ctx)
{
    if (ctx != NULL) {
        ctx->state = HCPM_ARB_SAFE;
    }
    /* Hardware dual-inverted safe-state word written via independent island channel */
}

void Hcpm_IslandArbitrate(HcpmIslandContext *ctx,
                          bool heartbeat_ok,
                          uint32_t measured_safety_budget_pct,
                          uint32_t interference_delta)
{
    if (ctx == NULL) {
        Hcpm_RequestIslandSafeState(ctx);
        return;
    }
    if (interference_delta > (HCPM_COUNTER_MAX - ctx->interference_events)) {
        ctx->interference_events = HCPM_COUNTER_MAX;
    } else {
        ctx->interference_events += interference_delta;
    }
    if (!Hcpm_EnableWordsValid(ctx)) {
        Hcpm_RequestIslandSafeState(ctx);        /* fail-safe on stuck-at or mismatch */
        return;
    }
    if (heartbeat_ok) {
        ctx->heartbeat_miss = 0U;
    } else if (ctx->heartbeat_miss < HCPM_HEARTBEAT_MAX_MISS) {
        ctx->heartbeat_miss++;
    } else {
        /* Bounded debounce elapsed: hand arbitration to independent island */
        ctx->state = HCPM_ARB_ISLAND;
        Hcpm_RequestIslandSafeState(ctx);
        return;
    }
    if (measured_safety_budget_pct > HCPM_BUDGET_MAX_PCT) {
        ctx->state = HCPM_ARB_THROTTLE;          /* throttle QM before safety impact */
    } else {
        ctx->state = HCPM_ARB_NORMAL;
    }
}
```

---

## 5. ECU Context and Software Architecture

### 5.1 Boundary context and host mapping

| Physical host | `ECU-NW-HCPM` instantiation | Cooperating canonical IDs | Placement gate |
|---|---|---|---|
| `HPC-CENTRAL` | Type-1 host `PART`/`BUDG`/`FFI`/`DIA` plus companion lockstep safety MCU `ISL`; supervises orchestration, gateway, VHM and OTA guests | `ECU-SY-SAFE`, `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ECU-SY-UCM`, `ECU-NW-DIAG` | G3 + G4 |
| `HPC-ADAS` | Same 5-SWC set with stricter GPU/NPU/DMA ceilings and fusion timebase checks | `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-NW-BGW`, `ECU-AD-ODD` *(derived)* | G3 + G4 + G1 boundary |
| `HPC-COCKPIT` | Same 5-SWC set with ASIL-B warning-overlay VM and QM consumer VM split | `ECU-SY-SAFE`, `ECU-IF-IC`, `ECU-NW-FW` | G3 + G4 |
| `ZCU-FL/FR/RL/RR` | **No** `ECU-NW-HCPM` SWC; zone safety islands are safe-state sinks and heartbeat sources only | `ECU-ZC-REF`, `ECU-SY-SAFE`, G1 edge ECUs | G2 boundary |

**Trace:** [hpc-central.md](./hpc-central.md), [hpc-adas.md](./hpc-adas.md), [hpc-cockpit.md](./hpc-cockpit.md), [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) §12.

### 5.2 Software component inventory

| SWC ID | AUTOSAR CP/AP partition | Responsibility | Interface / service contract | ASIL / SEC *(illustrative)* |
|---|---|---|---|---|
| `SWC-NW-HCPM-PART` | AP platform / hypervisor host; CP on safety island for boot handshake | Static partition manifest verification, core pinning, memory and IOMMU/S2TT setup, measured launch digest | `PartitionManifest_Read`, `LaunchDigest_Send`, `GuestStart_Control`; HSM verified boot | `ASIL-D(D)` / SEC P0 |
| `SWC-NW-HCPM-BUDG` | AP platform health and hypervisor host governor | CPU, GPU/NPU, DMA, bandwidth and cache way budget enforcement; throttle or quarantine QM guest | `BudgetPolicy_Set`, `BudgetViolation_Event`, `GuestThrottle_Control`; `ara::phm` | `ASIL-B(D)` / SEC P0 |
| `SWC-NW-HCPM-ISL` | AUTOSAR CP on lockstep safety MCU / in-SoC island | Heartbeat and deadline supervision, dual-inverted safe-state arbitration, independent reset and clock gating | `IslandMode_Send`, `SafeState_Request`, `HostReset_Control`; point-to-point E2E channel | `ASIL-D(D)` / SEC P0 |
| `SWC-NW-HCPM-FFI` | AP `ara::log` and platform evidence service | Signed interference and dependent-failure ledger, WCET and cache-contention telemetry, DFA export | `FfiJournal_Append`, `FfiEvidenceReady_Event`, `DfaExport_Read`; StbM timestamp | `ASIL-B` / SEC P1 |
| `SWC-NW-HCPM-DIA` | AP `ara::diag` / CP `Dcm`+`Dem` bridge on island | UDS `0x29`/`0x27` write gate, DID/RID services, RXSWIN and A/B activation interlocks | `UdsService_Dispatch`, `DemEvent_Report`, `Rxswin_Read`; DoIP via `ECU-NW-DIAG` | `ASIL-B` / SEC P0 |

---

## 6. Per-SWC Design (5 SWCs)

### 6.1 `SWC-NW-HCPM-PART` — Partition Policy and Measured Boot

**Responsibility:** verify the signed static partition manifest via `ECU-SY-HSM`, program core pinning, memory regions, interrupts and IOMMU/S2TT DMA domains, and send the launch digest to `SWC-NW-HCPM-ISL` before any guest executes. **Partitioning:** AP platform service on the hypervisor host with CP boot handshake on the safety island. **Contract:** consumes `Manifest_Verified`, `VariantBinding`; produces `PartitionReady`, `LaunchDigest`, `BootAbort`.

#### Block architecture

```mermaid
flowchart LR
    HSM["ECU-SY-HSM key store and signature engine"]
    MAN["Signed static partition manifest"]
    VAR["Variant and type approval dataset"]
    VER["Manifest signature and anti rollback check"]
    CFG["Core pinning and memory region setup"]
    IOM["IOMMU S2TT and interrupt ownership setup"]
    DIG["Launch digest computation"]
    ISL["SWC-NW-HCPM-ISL handshake"]
    HSM --> VER
    MAN --> VER
    VAR --> VER
    VER -->|"Verified"| CFG
    CFG --> IOM
    IOM --> DIG
    DIG -->|"Digest before guest launch"| ISL
    VER -->|"Failure"| ISL
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    START["Boot entry"] --> SIG["Verify HSM signature and monotonic counter"]
    SIG -->|"Invalid or rollback"| FAIL["Abort guest launch and assert island safe handshake"]
    SIG -->|"Valid"| VAR["Match variant and approval dataset"]
    VAR -->|"Mismatch"| FAIL
    VAR -->|"Match"| PIN["Program static core pinning and memory regions"]
    PIN --> DMA["Program IOMMU S2TT and DMA firewall"]
    DMA --> CHECK["Verify register readback"]
    CHECK -->|"Mismatch"| FAIL
    CHECK -->|"Match"| DIG["Compute launch digest and release guests"]
    FAIL --> HALT["Hold host in reset and log Dem BootPartitionFault"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SBC as "System Basis Chip"
    participant HSM as "HSM Key Store"
    participant HV as "Hypervisor Host PART"
    participant ISL as "Safety Island ISL"
    participant SAF as "ECU-SY-SAFE"
    SBC->>HV: "Release main application rail after power good"
    HV->>HSM: "Request manifest signature verification"
    HSM-->>HV: "Signature valid and counter monotonic"
    HV->>HV: "Program core pinning memory and IOMMU S2TT"
    HV->>HV: "Read back partition configuration"
    HV->>ISL: "Launch digest and partition ready"
    alt Digest accepted
        ISL->>HV: "Arm heartbeat and permit guest launch"
        ISL->>SAF: "Partition attestation ok"
    else Digest mismatch or boot abort
        ISL->>SAF: "Safe state request on independent channel"
        ISL->>HV: "Hold host in reset"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "RESET HOLD" as RESET
    state "VERIFY MANIFEST" as VERIFY
    state "PROGRAM PARTITIONS" as PROGRAM
    state "GUESTS LAUNCHED" as RUN
    state "BOOT ABORT SAFE" as ABORT
    RESET --> VERIFY : Power good and SBC release
    VERIFY --> PROGRAM : Signature and variant match
    VERIFY --> ABORT : Signature invalid or rollback
    PROGRAM --> RUN : Register readback and digest accepted
    PROGRAM --> ABORT : Readback mismatch
    ABORT --> RESET : Safe shutdown
```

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

### 6.4 `SWC-NW-HCPM-FFI` — Interference and DFA Evidence Ledger

**Responsibility:** collect StbM-timestamped CPU, GPU, DMA, cache-miss, memory-bandwidth and WCET interference counters plus dependent-failure candidate events into a signed append-only journal for ISO 26262-9:2018 Clause 6 DFA and Clause 5.4.9 / Table 1 independence arguments. **Partitioning:** AP `ara::log` and evidence service on the supervisor partition with HSM signing; read-only diagnostic export via `SWC-NW-HCPM-DIA`. **Contract:** consumes `InterferenceCounters`, `SyncStatus`, `DfaCandidate`; produces `FfiEvidenceReady`, `SignedJournalRecord`, `FfiEvidenceIntegrity` Dem event.

#### Block architecture

```mermaid
flowchart LR
    BUD["BUDG interference counters"]
    PART["PART launch and partition digests"]
    ISL["ISL alarms and mode digests"]
    TS["ECU-NW-TSYNC StbM time"]
    AGG["Correlation and window validator"]
    SEQ["Monotonic sequence and CRC"]
    HSM["HSM signing service"]
    JRN["Append only signed journal"]
    DIA["SWC-NW-HCPM-DIA export"]
    BUD --> AGG
    PART --> AGG
    ISL --> AGG
    TS -->|"Sync status and timestamp"| AGG
    AGG -->|"Valid window"| SEQ
    AGG -->|"Skewed or corrupt"| DIA
    SEQ --> HSM
    HSM --> JRN
    JRN --> DIA
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    IN["Receive interference record 100 ms cage illustrative"] --> SYNC["Validate StbM sync and sequence continuity"]
    SYNC -->|"Skew or gap"| SAFE["Withhold record and log FfiEvidenceIntegrity Dem event"]
    SYNC -->|"Valid"| CRC["Compute CRC and HSM signature"]
    CRC -->|"Signing failure"| SAFE
    CRC -->|"Success"| APP["Append to monotonic journal and set FfiEvidenceReady"]
    APP --> EXP["Read only export for DFA authority on authenticated request"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BUD as "Budget Governor BUDG"
    participant TS as "Time Sync TSYNC"
    participant FFI as "FFI Ledger Service"
    participant HSM as "HSM Signing Service"
    participant DIA as "Diagnostic Supervisor DIA"
    BUD->>FFI: "Interference counters and budget breach flag"
    TS->>FFI: "StbM timestamp and sync status"
    FFI->>FFI: "Validate window and monotonic sequence"
    alt Window valid
        FFI->>HSM: "Sign CRC protected journal record"
        HSM-->>FFI: "Signature and sequence number"
        FFI->>DIA: "FfiEvidenceReady for read only export"
    else Skew or signing failure
        FFI->>DIA: "FfiEvidenceIntegrity Dem event"
        FFI->>FFI: "Withhold untrustworthy evidence window"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "COLLECTING" as COLLECT
    state "CORRELATING" as CORRELATE
    state "SIGNING" as SIGN
    state "JOURNAL HEALTHY" as HEALTHY
    state "EVIDENCE WITHHELD" as WITHHELD
    COLLECT --> CORRELATE : 100 ms cage tick illustrative
    CORRELATE --> SIGN : StbM sync valid and sequence contiguous
    CORRELATE --> WITHHELD : Skew or sequence gap
    SIGN --> HEALTHY : HSM signature verified
    SIGN --> WITHHELD : Signing failure
    WITHHELD --> COLLECT : Next valid cage after recovery
    HEALTHY --> COLLECT : Next cage tick
```

### 6.5 `SWC-NW-HCPM-DIA` — Supervisor Diagnostics, Authentication and Update Gate

**Responsibility:** dispatch UDS services over DoIP through `ECU-NW-DIAG`, gate manifest and policy writes with `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy), enforce UN R156 01 series RXSWIN and A/B rollback preconditions, and keep diagnostic sessions from muting the safety-island channel. **Partitioning:** AP `ara::diag` with CP `Dcm`/`Dem` bridge on the safety island. **Contract:** consumes `UdsRequest`, `Rxswin`, `DemEvent`; produces `PolicyWrite_Gate`, `RidResult`, `Rxswin_Read`, `SecurityEvent`.

#### Block architecture

```mermaid
flowchart LR
    TST["Authorised tester or OEM backend"]
    DIAG["ECU-NW-DIAG DoIP router"]
    DCM["UDS dispatcher 0x10 0x14 0x19 0x22 0x27 0x28 0x29 0x2E 0x31 0x3E 0x85"]
    AUTH["0x29 Authentication preferred with 0x27 fallback"]
    GATE["Standstill power RXSWIN and A B slot gate"]
    DEM["Dem local supervisor events"]
    PART["SWC-NW-HCPM-PART policy store"]
    ISL["SWC-NW-HCPM-ISL safety plane"]
    TST -->|"TLS DoIP"| DIAG
    DIAG --> DCM
    DCM --> AUTH
    AUTH -->|"Authenticated"| GATE
    AUTH -->|"Failed"| DEM
    GATE -->|"Preconditions met"| PART
    GATE -->|"Preconditions failed"| DEM
    DCM -->|"Read only"| DEM
    DCM -.->|"Never gates or mutes"| ISL
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    REQ["UDS write or RID request received"] --> SVC{"Service class"}
    SVC -->|"Read 0x19 0x22 or 0x3E"| READ["Serve read only DID and DTC data"]
    SVC -->|"Write 0x2E or RID 0x31"| AUTH["Require 0x29 Authentication or 0x27 SecurityAccess"]
    AUTH -->|"Authentication failed"| DENY["Deny request and log SecurityEvent"]
    AUTH -->|"Authenticated"| PRE{"Standstill updatable state power and RXSWIN valid"}
    PRE -->|"No"| DENY
    PRE -->|"Yes"| EXEC["Execute with A B rollback and island confirmation"]
    EXEC -->|"Deadline miss or abort"| ROLL["Restore last known good manifest and keep journal"]
    EXEC -->|"Success"| OK["Report positive response and updated RXSWIN"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised Tester"
    participant DIA as "ECU-NW-DIAG"
    participant SUP as "Supervisor DIA"
    participant HSM as "HSM and PKI Verification"
    participant UCM as "ECU-SY-UCM"
    participant ISL as "Safety Island ISL"
    TST->>DIA: "UDS 0x29 Authentication request over DoIP"
    DIA->>SUP: "Route certificate or challenge response"
    SUP->>HSM: "Verify certificate chain and freshness"
    HSM-->>SUP: "Authenticated with session key"
    TST->>SUP: "0x2E partition policy or 0x31 self test"
    SUP->>ISL: "Request standstill and updatable state confirmation"
    ISL-->>SUP: "Standstill confirmed and safety plane unaffected"
    alt RXSWIN and power valid
        SUP->>UCM: "Stage to inactive A B slot with rollback guard"
        UCM-->>SUP: "Activation verified and RXSWIN reported"
    else Precondition failed
        SUP-->>TST: "Negative response and SecurityEvent logged"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "DIAGNOSTIC IDLE" as IDLE
    state "AUTHENTICATING" as AUTH
    state "PRECONDITION CHECK" as CHECK
    state "SERVICE EXECUTION" as EXEC
    state "ROLLBACK RESTORE" as ROLLBACK
    state "SESSION CLOSED SAFE" as CLOSED
    IDLE --> AUTH : Write or RID request
    AUTH --> CHECK : 0x29 or 0x27 passed
    AUTH --> CLOSED : Authentication failed
    CHECK --> EXEC : Standstill power and RXSWIN valid
    CHECK --> CLOSED : Precondition failed
    EXEC --> CLOSED : Positive response
    EXEC --> ROLLBACK : Activation or self test aborted
    ROLLBACK --> IDLE : Last known good manifest restored
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `BootPartitionFault` (local Dem) | Manifest signature invalid, variant mismatch, anti-rollback trip or register readback mismatch | `SWC-NW-HCPM-PART` | Abort guest launch; hold host in reset; island safe handshake | UDS `0x19` local Dem; DID `0xF6A0` *(illustrative)*; `0x29` Authentication or `0x27` for policy recovery |
| `BudgetViolation` (local Dem) | QM CPU, GPU/NPU, DMA, memory-bandwidth or cache ceiling exceeded for calibrated window *(illustrative)* | `SWC-NW-HCPM-BUDG` | Throttle or quarantine QM guest; preserve safety reservation; island handover if violated | UDS `0x19`; DID `0xF6A1` *(illustrative)*; RID `0x0311` standstill interference self-test |
| `IslandArbitrationFault` (local Dem) | Heartbeat debounce exhausted, lockstep alarm, supply/clock fault or dual-inverted word mismatch | `SWC-NW-HCPM-ISL` | Assert bounded minimum-risk safe state via `ECU-SY-SAFE` and zone safety islands; independent host reset | UDS `0x19` read-only; island channel never gated by `0x28`/`0x85`; RID `0x0312` standstill self-test |
| `FfiEvidenceIntegrity` (local Dem) | StbM skew, sequence gap, CRC or HSM signing failure in interference journal | `SWC-NW-HCPM-FFI` | Withhold affected evidence window; never claim FFI compliance from missing data | UDS `0x19`; DID `0xF6A2` *(illustrative)*; export read-only under `0x29`/`0x27` |
| `SupervisorAuthDenied` (security event) | Failed `0x29` Authentication or `0x27` SecurityAccess on manifest write, RID or journal erase | `SWC-NW-HCPM-DIA` | Deny write; preserve last known-good manifest and append-only journal | UDS negative response; security event mirrored to `ECU-SY-SEC` and IDS |
| `RxswinMismatch` (local Dem) | Missing or inconsistent RXSWIN for hypervisor or safety-island update | `SWC-NW-HCPM-DIA` | Refuse activation; retain previous version or safe state under UN R156 01 series | UDS `0x22` DID `0xF6A3` *(illustrative)*; RXSWIN readable via OBD/DoIP |
| `SyncStatusInvalid` (interface event) | `ECU-NW-TSYNC` reports holdover/free-running beyond calibrated skew *(illustrative)* | `SWC-NW-HCPM-FFI` / `BUDG` | Reject cross-HPC evidence window; safety island maintains arbitration | UDS `0x19`; `REQ-NW-HCPM-IF-003` |

---

## Reality Cross-Check

1. **Discovery anchor and canonical status.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 16 classifies `ECU-NW-HCPM` as `P2`, `Forward-looking`, `D7`, `DERIVED` from D7 gaps `G8`/`G9` and D5 `GAP-D5-16`; §2.2 explicitly states that additional physical HCPs are covered parametrically by `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` **plus** this supervisor. The dossier therefore does not invent a fourth metal HPC; it allocates the 5 SWCs to a Type-1 host partition plus companion lockstep safety island on each physical HCP. Cross-references: [hpc-central.md](./hpc-central.md), [hpc-adas.md](./hpc-adas.md), [hpc-cockpit.md](./hpc-cockpit.md), [ecu-sy-safe.md](./ecu-sy-safe.md).
2. **AUTOSAR R26-11 and AP platform design.** AUTOSAR's [R26-11 release announcement](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (accessed 2026-12-26) confirms updates to both Classic and Adaptive Platforms, communication, security and software integration for SDVs; the [AUTOSAR AP EXP Platform Design R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) (accessed 2026-12-26) documents platform partitioning and execution/state management context. Exact R26-11 clause-level hypervisor API bindings and PSE51 restrictions remain an OEM toolchain calibration item *(assumption)*.
3. **ISO 26262-9:2018 FFI/DFA and the `G9` prohibition.** [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-26) provides Clause 5.4.9 / Table 1 ASIL decomposition rules, Clause 6 dependent-failure analysis and Clause 7 evaluation; [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) `G9` and [08-safety-cyber-ota-diagnostics.md](../web-evidence/08-safety-cyber-ota-diagnostics.md) `G-D8-08` record that **safety requirements only, never safety goals, may be decomposed**, hardware metric targets stay at the parent ASIL, and sufficient independence plus DFA must be evidenced. No ASIL-D is claimed from hypervisor certification alone; a commercial Type-1 hypervisor safety brief is a component input, not a vehicle safety case.
4. **Type-1 isolation mechanisms and shared-resource gap.** The 2026-12-26 corpus ([central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.1–§3.2 and [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) §2.2) confirms static core pinning, MMU/IOMMU/SMMU spatial isolation, bounded temporal scheduling and controlled inter-VM communication, and explicitly flags shared GPU/NPU/DMA interference as needing IOMMU and bandwidth analysis. Consequently `SWC-NW-HCPM-BUDG` and `SWC-NW-HCPM-FFI` make cache way partitioning, interconnect QoS and WCET interference measurement first-class requirements rather than assumed properties.
5. **Safety-island architecture.** [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §4 documents the independent lockstep MCU / in-SoC safety island pattern with independent power, reset and clock supervising the application SoC and retaining authority over safety-critical outputs; the dossier maps this to `SWC-NW-HCPM-ISL` and the `G1` boundary firewall (`ECU-SY-SAFE` plus ZCU safety islands).
6. **Diagnostic security separation (`0x27` vs `0x29`) and OTA.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI APCE or challenge-response ACR) as distinct services; `REQ-NW-HCPM-SEC-003` selects `0x29` preferred with `0x27` legacy fallback. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UN R156 01 series (in force 2026-06-04) bound CSMS/SUMS, signed manifests, safe-state/rollback, sufficient power and dedicated RXSWIN per type approval; `REQ-NW-HCPM-DIA-004` and `REQ-NW-HCPM-SEC-004` implement those gates.
7. **SOTIF applicability.** ISO 21448:2022 is **not** the primary hazard basis for a platform FFI supervisor, but informs systematic shared-resource interference and inadequate temporal-isolation specification where QM workload variation can violate safety timing without a single diagnosed fault *(assumption)*.
8. **Web verification limitation and calibration ledger.** Three `websearch` calls returned HTTP 429 in this session; per the brief the fallback used `ctx_index` URL fetches (AUTOSAR R26-11 release, AUTOSAR AP EXP Platform Design R25-11, hypervisor safety brief, ASIL decomposition whitepaper) plus the repository's 2026-12-26 web-verified primary-source corpus. The ISO 26262-9 page returned HTTP 403 on direct fetch and is cited from the audited corpus. Open calibration ledger: parent safety goal ASIL and FTTI, decomposed-requirement ASIL split, CPU reservation 20 percent, cache way mask, DMA and memory-bandwidth ceilings, 10 ms isolation tick, 100 ms FFI cage, 3-miss / 60 ms heartbeat debounce, thermal throttle thresholds, DID `0xF6A0`..`0xF6A3` and RID `0x0311`/`0x0312` allocation, and SEooC-FFI assumption set *(all illustrative or assumption)* require OEM HARA/TARA, silicon interference measurement and safety assessor sign-off before production release.

---

## References

All sources accessed **2026-12-26**:

1. AUTOSAR, AUTOSAR Release R26-11 Now Available (CP and AP updates, communication, security, SDV/CAPI) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available (accessed 2026-12-26)
2. AUTOSAR, AP R25-11 Explanation of Platform Design (partitioning, execution and platform services) — https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-26)
3. AUTOSAR, Adaptive Platform overview — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
4. ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1, Clause 6 DFA, Clause 7) — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
5. ISO 26262-3:2018 — Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
6. ISO 26262-4:2018 — Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
7. ISO 26262-8:2018 — Supporting processes (SEooC and dependent-failure evidence context) — https://www.iso.org/standard/68389.html (accessed 2026-12-26)
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
9. ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
10. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO 13400-2:2025 — Diagnostics over Internet Protocol (DoIP) — https://www.iso.org/fr/standard/13400-2?browse=ics (accessed 2026-12-26)
12. ISO 16750-2:2023 — Environmental conditions and tests for electrical/electronic equipment, Part 2: Electrical loads — https://www.iso.org/standard/76119.html (accessed 2026-12-26)
13. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
14. UN Regulation No. 156 01 series — Software Updates and Software Update Management System (in force 2026-06-04) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-26); ECE/TRANS/WP.29/GRVA/2025/28 RXSWIN justification — https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf (accessed 2026-12-26)
15. UN Regulation No. 10, 07 series amendment 4 — Electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
16. IEEE Std 802.1AS-2025 (gPTP) — https://standards.ieee.org/standard/802_1AS-2025.html (accessed 2026-12-26); IEEE Std 802.1DG-2025 Automotive TSN Profile — https://standards.ieee.org/ieee/802.1DG/7480/ (accessed 2026-12-26)
17. QNX Hypervisor for Safety 8.0 product brief (Type-1 hypervisor partitioning and safety-island context) — https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf (accessed 2026-12-26); QNX for Automotive mixed-criticality brief — https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf (accessed 2026-12-26)
18. Texas Instruments, ASIL decomposition summary (ISO 26262-9:2018 Table 1) — https://ti.com/lit/wp/sway028/sway028.pdf (accessed 2026-12-26)
19. Infineon, ASIL decomposition knowledge base (ISO 26262-9:2018 Table 1 discussion) — https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405 (accessed 2026-12-26)
20. UDS `0x27` vs `0x29` authentication analysis (ISO 14229-1:2020/2026) — https://simmasoftware.com/uds-security-access-authentication (accessed 2026-12-26); ISO 14229-1:2026 edition changes — https://diadrom.com/insights/iso-14229-1-2026-what-changed (accessed 2026-12-26)

