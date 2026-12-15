---
id: part5_ch29_zonal_centralised
title: "Part V — Future Automotive Engineering — Chapter 29 — Zonal and Centralised Computing"
type: concept
summary: "Zonal and centralised computing move vehicle intelligence from dozens of distributed, function-specific ECUs to a small number of zone controllers plus one."
layer: hardware
tags: [architecture/zonal, architecture/hpc]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part V — Future Automotive Engineering

**Book:** *The State of Automotive Software Engineering*  
**Part:** V — Future Automotive Engineering  
**Chapter:** 29 — Zonal and Centralised Computing  
**Source workstreams:** W1, W2, W4, W5, G1, G2, G4, G5

---

## Chapter 29 — Zonal and Centralised Computing

### Summary

Zonal and centralised computing move vehicle intelligence from dozens of distributed, function-specific ECUs to a small number of zone controllers plus one or more central high-performance computers (HPCs), connected by an Automotive Ethernet backbone. The motivation is wiring reduction, cost, and software updatability; the cost is concentrated risk: mixed-criticality interference, timing unpredictability, thermal and power limits, supplier-boundary disruption, and migration of legacy software that was never designed for zonal deployment ([W1-016](../W1_requirements_system.md#w1-016), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022)). The research record treats zonal architecture as an emerging, not solved, transition: timing analysis is unsolved, hypervisor certification is costly and uncertain, and real-time guarantees on shared GPUs/NPUs are not established ([W1-010](../W1_requirements_system.md#w1-010), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-009](../W2_autosar_middleware.md#w2-009), [G2-022](../G2_vehicle_domains.md#g2-022)).

This chapter is the *topology* chapter of the SDV discussion, deliberately narrower than [Chapter 28 (SDV)](part5_ch28_sdv.md). Chapter 28 describes the SDV operating model — how an OEM absorbs platform software and ships software-defined features. Chapter 29 describes what that shift does to E/E topology: the migration problems when I/O, power distribution, and bridging consolidate into zonal controllers and dozens of functions onto a central HPC. A programme can adopt the operating model and still fail on topology, because legacy software, wiring, power stages, and safety cases were designed around the domain-ECU boundaries zonal architecture removes. Conversely, §29.8 evidences a topology outcome (OEM-reported wiring/weight reductions) without closing the operating-model or migration-cost questions in Chapter 28 and §29.6.

---

### 29.0 Chapter purpose and problem map

The generating mechanism is consolidation without a joint budget model. In a domain architecture each ECU owns its pins, power stage, schedule, and bus segment. In a zonal architecture one controller consolidates body/comfort I/O, semiconductor power distribution, and CAN/LIN/Ethernet bridging for a whole zone, so pin, current/thermal, and bandwidth budgets interact in one boundary ([G5-025](../G5_domain_deep_dive.md#g5-025)). On the HPC the same mechanism repeats at larger scale: dozens of functions allocate vCPU/memory/interconnect/accelerator partitions under a hypervisor, and allocation becomes either a machine-checked contract or a late renegotiation ([G5-029](../G5_domain_deep_dive.md#g5-029), [G5-032](../G5_domain_deep_dive.md#g5-032)). Each theme below therefore follows mechanism → evidence → why-insufficient → automation/AI with retained human approval.

| Group | Problem IDs | Theme |
|---|---|---|
| Joint zonal budgets (I/O, power, bridging) | [G5-025](../G5_domain_deep_dive.md#g5-025), [G4-011](../G4_energy_thermal.md#g4-011), [G4-019](../G4_energy_thermal.md#g4-019) | Pin/current/thermal/bandwidth budgets configured in separate tools, reconciled only at HIL |
| Mixed-criticality zonal control | [G5-026](../G5_domain_deep_dive.md#g5-026), [W2-004](../W2_autosar_middleware.md#w2-004), [G2-027](../G2_vehicle_domains.md#g2-027), [G2-028](../G2_vehicle_domains.md#g2-028), [G2-038](../G2_vehicle_domains.md#g2-038) | QM beside ASIL-C/D on one controller; FFI evidence and aerospace-reuse gap |
| Partial updates and rollback | [G5-027](../G5_domain_deep_dive.md#g5-027), [G5-031](../G5_domain_deep_dive.md#g5-031) | Zonal/HPC package dependency graphs, atomic activation, single-zone revert |
| Cross-domain zone collisions | [G5-028](../G5_domain_deep_dive.md#g5-028), [W1-016](../W1_requirements_system.md#w1-016) | Domains meet and conflict inside the zone; no domain owns the zone |
| HPC consolidation and resources | [G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030), [G5-032](../G5_domain_deep_dive.md#g5-032), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-022](../G2_vehicle_domains.md#g2-022) | Allocation contracts, hypervisor FFI evidence, converged budgets, thermal |
| Timing and network determinism | [W1-010](../W1_requirements_system.md#w1-010), [W1-018](../W1_requirements_system.md#w1-018), [W2-006](../W2_autosar_middleware.md#w2-006), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [W2-013](../W2_autosar_middleware.md#w2-013), [G2-002](../G2_vehicle_domains.md#g2-002), [G2-020](../G2_vehicle_domains.md#g2-020), [W2-023](../W2_autosar_middleware.md#w2-023), [G1-017](../G1_semiconductor_hardware.md#g1-017) | Unsolved timing analysis, discovery jitter, gateway latency, FlexRay→Ethernet/TSN, memory wall |
| Migration and single point of failure | [G2-021](../G2_vehicle_domains.md#g2-021), [W2-016](../W2_autosar_middleware.md#w2-016), [G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008) | Legacy re-partitioning, signal-to-service redesign, concentrated failure risk |
| Skills and virtual validation | [W4-019](../W4_toolchain_standards.md#w4-019), [W5-024](../W5_skills_ai.md#w5-024), [W5-014](../W5_skills_ai.md#w5-014) | Scarce hypervisor/SOA/OTA skills, vECU fidelity gaps, cross-discipline gaps |

Every ID in this map occurs in the body of the chapter. Where a source record itself carries a TODO(author) flag — no quantified figure evidenced for migration cost, failure rates, or Ethernet/SoC migration cost — this chapter asserts none, and carries the TODO forward (§29.6, §29.9).

---

### 29.1 Why zonal architecture is hard

Zonal architecture is not a packaging change. It changes the fundamental assumptions of every layer, and the source records are consistent about why: three responsibilities that used to sit in separate ECUs — I/O actuation, power protection/distribution, and gateway/bridging timing — are merged into one controller “without a joint budget model” ([G5-025](../G5_domain_deep_dive.md#g5-025)). The consequences organise into five layers:

- **Physical:** wiring harnesses shrink, but zone controllers must survive harsh environments at the vehicle corners; thermal and power delivery to HPCs become design drivers ([G2-019](../G2_vehicle_domains.md#g2-019), [G2-022](../G2_vehicle_domains.md#g2-022)). Power-stage thermal/current limits bound software actuation duty, and sleep/wake coordination across the zone affects quiescent current ([G5-025](../G5_domain_deep_dive.md#g5-025)).
- **Software:** functions previously owned by a single ECU are now distributed across zone controllers and central compute; interfaces multiply; timing budgets must be re-derived ([W1-016](../W1_requirements_system.md#w1-016), [W1-018](../W1_requirements_system.md#w1-018), [G2-020](../G2_vehicle_domains.md#g2-020), [G2-021](../G2_vehicle_domains.md#g2-021)).
- **Safety:** mixed-criticality workloads share silicon; freedom from interference must be demonstrated, not asserted ([W2-004](../W2_autosar_middleware.md#w2-004), [W2-009](../W2_autosar_middleware.md#w2-009), [G5-026](../G5_domain_deep_dive.md#g5-026), [G2-027](../G2_vehicle_domains.md#g2-027)).
- **Supply chain:** Tier-1s that owned domain ECUs must renegotiate ownership; OEMs must absorb platform software ([G2-019](../G2_vehicle_domains.md#g2-019), [W5-024](../W5_skills_ai.md#w5-024), [W5-014](../W5_skills_ai.md#w5-014)).
- **Migration:** legacy software is tightly coupled to domain ECUs and does not port ([G2-021](../G2_vehicle_domains.md#g2-021), [W2-016](../W2_autosar_middleware.md#w2-016)).

The cross-domain mechanism underneath all five is stated plainly in the zonal deep-dive record: body, powertrain, ADAS, and diagnostics all flow through zonal controllers through shared pins, power stages, schedules, and bridges; every domain’s timing, power, and safety assumptions meet — and conflict — inside the zone, yet no domain owns the zone ([G5-028](../G5_domain_deep_dive.md#g5-028)). Domain teams specify per-function requirements while zonal integration constraints (budgets, interference, update coupling) belong to nobody until HIL or vehicle stage, and the zonal integrator is frequently staffed as a wiring coordinator rather than as a cross-domain release authority ([G5-028](../G5_domain_deep_dive.md#g5-028)). The failure mode is therefore seams, not components: a variant pin reassignment or a bridging load can cause overload shutdowns or missed deadlines precisely because pin, current/thermal, and bandwidth budgets were configured in separate tools and integrated only at HIL ([G5-025](../G5_domain_deep_dive.md#g5-025)).

Existing reference architectures, eFuse stacks, static bridging tables, and power-state concepts assume clean partitioning; per-project budgets are still reconciled manually, which is why they remain insufficient ([G5-025](../G5_domain_deep_dive.md#g5-025)). The recorded improvement is one joint pin/power/bandwidth budget model with a zonal-budget owner, generated bridging tests, sleep/wake and protection verification across temperature/voltage corners ([G5-025](../G5_domain_deep_dive.md#g5-025)), and at zone level a machine-checked contract (budgets, interference, update coupling) in CI under a zone owner with gate power ([G5-028](../G5_domain_deep_dive.md#g5-028)). Automation feasibility is high for budget checks, generated tests, and contract dashboards; AI is medium for conflict/pin-reassignment analysis, high as a zone-conflict *checker*, low as *arbitrator* ([G5-025](../G5_domain_deep_dive.md#g5-025), [G5-028](../G5_domain_deep_dive.md#g5-028)). Human approval is required for power-protection/safety bridging configuration; the vehicle architect signs the zone contract ([G5-025](../G5_domain_deep_dive.md#g5-025), [G5-028](../G5_domain_deep_dive.md#g5-028)).

---

### 29.2 Zonal/centralised problem map

| Problem ID | Title | Centralised-computing relevance |
|---|---|---|
| [W1-010](../W1_requirements_system.md#w1-010) | Timing analysis unsolved for AUTOSAR | End-to-end budgets across zone/HPC boundaries |
| [W1-016](../W1_requirements_system.md#w1-016) | Zonal/centralised architecture new challenges | Mixed criticality, timing, redundancy, thermal, SPOF |
| [W1-018](../W1_requirements_system.md#w1-018) | Network architecture and timing | Ethernet backbone, gateway latency |
| [W2-004](../W2_autosar_middleware.md#w2-004) | Freedom from Interference on Adaptive unsolved | Shared compute interference analysis |
| [W2-006](../W2_autosar_middleware.md#w2-006) | Multicore distribution complexity in Classic | Manual partitioning across cores |
| [W2-007](../W2_autosar_middleware.md#w2-007) | SOME/IP service discovery latency and jitter | Discovery latency on the Ethernet backbone |
| [W2-008](../W2_autosar_middleware.md#w2-008) | DDS real-time determinism and threading | Middleware determinism on shared compute |
| [W2-009](../W2_autosar_middleware.md#w2-009) | Hypervisor/mixed-criticality consolidation | Virtualisation overhead and certification |
| [W2-013](../W2_autosar_middleware.md#w2-013) | Classic OS (OSEK) scheduling limitations | Static scheduling vs. dynamic workloads |
| [W2-016](../W2_autosar_middleware.md#w2-016) | Classic-to-Adaptive migration requires redesign | Signal-to-service communication redesign |
| [W2-023](../W2_autosar_middleware.md#w2-023) | FlexRay schedule/NM burden, Ethernet/TSN path | Slot plans re-expressed as TSN streams; profile exclusions |
| [W4-019](../W4_toolchain_standards.md#w4-019) | vECU fidelity gaps | Virtual validation of consolidated stacks |
| [G1-017](../G1_semiconductor_hardware.md#g1-017) | Memory wall: bandwidth/capacity/safety | Shared DRAM/SRAM bandwidth as the HPC/zonal limiter |
| [G2-002](../G2_vehicle_domains.md#g2-002) | ADAS real-time scheduling and priorities | Priority assignment under consolidated load |
| [G2-007](../G2_vehicle_domains.md#g2-007) | Brake-by-wire redundancy and feel | Redundancy cost on safety-carrying zones |
| [G2-008](../G2_vehicle_domains.md#g2-008) | Steer-by-wire fault tolerance and feel | Redundancy cost on safety-carrying zones |
| [G2-019](../G2_vehicle_domains.md#g2-019) | Gateway and central computing consolidation | Resource contention, thermal, supplier disruption, SPOF |
| [G2-020](../G2_vehicle_domains.md#g2-020) | Vehicle networking multi-bus gateways | Bandwidth and timing across heterogeneous networks |
| [G2-021](../G2_vehicle_domains.md#g2-021) | Zonal architecture software migration | Legacy software not designed for zonal deployment |
| [G2-022](../G2_vehicle_domains.md#g2-022) | HPC resource allocation / scheduling / thermal | Real-time guarantees on shared accelerators |
| [G2-027](../G2_vehicle_domains.md#g2-027) | Safety-critical mixed criticality and FFI | Partitioning, certification, interference |
| [G2-028](../G2_vehicle_domains.md#g2-028) | Aerospace-inspired certification/reuse gap | IMA/ARINC 653 inspiration vs. automotive cost |
| [G2-038](../G2_vehicle_domains.md#g2-038) | DO-178C evidence is not ASIL evidence | Aerospace partitioning transfers as pattern, not certificate |
| [G4-011](../G4_energy_thermal.md#g4-011) | VEM optimisation across conflicting objectives | Zone/HPC power allocation across propulsion, comfort, longevity |
| [G4-019](../G4_energy_thermal.md#g4-019) | 12V/48V auxiliary net and load shedding | Load-shedding policy on consolidated zonal power |
| [G5-025](../G5_domain_deep_dive.md#g5-025) | Zonal I/O, power distribution, bridging in one controller | Joint pin/power/bandwidth budgets fail at the seams |
| [G5-026](../G5_domain_deep_dive.md#g5-026) | Zonal mixed-criticality up to ASIL-D and FFI evidence | QM beside ASIL-C/D; worst-case I/O-storm evidence |
| [G5-027](../G5_domain_deep_dive.md#g5-027) | Zonal packaging, partial updates, rollback | Cross-zone dependency graphs and single-zone revert |
| [G5-028](../G5_domain_deep_dive.md#g5-028) | Zone is where domains collide | No domain owns zone budgets, arbitration, or updates |
| [G5-029](../G5_domain_deep_dive.md#g5-029) | HPC consolidation, virtualisation, SOA deployment | Allocation as checked contract, not VM packing |
| [G5-030](../G5_domain_deep_dive.md#g5-030) | HPC ASIL-D on shared SoC, hypervisor qualification | FFI evidence on the production VM mix |
| [G5-031](../G5_domain_deep_dive.md#g5-031) | HPC image updates, fleet rollout, logging | Joint image/service/data compatibility and budgets |
| [G5-032](../G5_domain_deep_dive.md#g5-032) | HPC as convergence point | Converged compute/FFI/timing/version/update budgets |
| [W5-014](../W5_skills_ai.md#w5-014) | Communication gaps across disciplines | Zonal budget ownership across power/network/safety teams |
| [W5-024](../W5_skills_ai.md#w5-024) | SDV/centralised computing skill gap | Hypervisor, SOA, OTA skills scarce |

---

### 29.3 Timing and predictability

Timing is the load-bearing unsolved problem underneath zonal architecture. The mechanism is that consolidation destroys the isolation that made per-ECU timing budgets meaningful: cache effects, multicore interference, and bus contention now couple workloads that previously ran on separate silicon, so worst-case execution time (WCET) analysis on consolidated hardware is unreliable ([W2-006](../W2_autosar_middleware.md#w2-006)). The research record is explicit on the evidence:

- AUTOSAR Classic has **no standardised timing model** bridging system and implementation; timing analysis is largely unsolved ([W1-010](../W1_requirements_system.md#w1-010), [W2-004](../W2_autosar_middleware.md#w2-004)).
- **Cache effects, multicore interference, and bus contention** make WCET analysis unreliable on consolidated hardware ([W2-006](../W2_autosar_middleware.md#w2-006), [W1-010](../W1_requirements_system.md#w1-010)).
- **SOME/IP service discovery** introduces latency and jitter that are not bounded by the standard ([W2-007](../W2_autosar_middleware.md#w2-007)); **DDS** real-time determinism and threading complexity are similarly unresolved ([W2-008](../W2_autosar_middleware.md#w2-008)).
- **Classic OS (OSEK)** is static and priority-based, not suited to dynamic, service-oriented workloads ([W2-013](../W2_autosar_middleware.md#w2-013)).
- A recorded laboratory result for SOME/IP with TSN reports average jitter of 17.12 µs ([W2-007](../W2_autosar_middleware.md#w2-007)); the record itself flags that TSN deployment is not universal, laboratory results are not field results, and whether lab jitter transfers to vehicle Ethernet networks under congestion is an unanswered question ([W2-007](../W2_autosar_middleware.md#w2-007)). No field figure is asserted here.

Memory is the silent timing neighbour: heterogeneous multi-core/accelerator workloads outpace DRAM/SRAM bandwidth, so memory limits rather than supports the design, with DRAM refresh/ECC/thermal safety concerns ([G1-017](../G1_semiconductor_hardware.md#g1-017)). Cache cannot hold all memory and emerging non-volatile options are immature, so hierarchies, LPDDR, HBM, and co-packaging remain insufficient alone ([G1-017](../G1_semiconductor_hardware.md#g1-017)). Priority assignment compounds this ([G2-002](../G2_vehicle_domains.md#g2-002)): on shared silicon an I/O storm or QM stall can cascade into a safety path unless memory, time, and execution partitioning all hold ([G5-026](../G5_domain_deep_dive.md#g5-026)).

In a zonal architecture, a timing violation in a shared HPC can propagate across domains that were previously physically isolated. The research record therefore treats timing analysis as **safety-relevant**, not merely a performance concern ([W1-010](../W1_requirements_system.md#w1-010), [G2-002](../G2_vehicle_domains.md#g2-002), [G2-020](../G2_vehicle_domains.md#g2-020)). Why existing solutions remain insufficient is structural: timing constraints are not captured in AUTOSAR’s system-level framework, networks are developed by many distributed teams on legacy multi-bus architectures, and timing analysis for heterogeneous networks and gateways remains unsolved even though network simulation exists ([G2-020](../G2_vehicle_domains.md#g2-020), [W1-018](../W1_requirements_system.md#w1-018)). The recorded improvement direction is automated SOME/IP-SD latency and jitter measurement in network integration tests and configuration checking for multicast, switch, and TSN settings ([W2-007](../W2_autosar_middleware.md#w2-007)); automation feasibility for the memory-wall record is low–medium with earlier memory performance modelling and architecture decisions as the improvement ([G1-017](../G1_semiconductor_hardware.md#g1-017)). Human approval remains required for timing-relevant configuration and, on the memory record, for the architecture decisions themselves ([G2-020](../G2_vehicle_domains.md#g2-020), [G1-017](../G1_semiconductor_hardware.md#g1-017)). TODO(author): programme-specific end-to-end timing budgets, bridging-latency budgets across temperature/voltage corners ([G5-025](../G5_domain_deep_dive.md#g5-025)), and field jitter under congestion are not asserted here.

---

### 29.4 Hypervisors, virtualisation, and mixed criticality

Consolidation requires a hypervisor to host ASIL-D safety functions alongside QM infotainment and ADAS on the same SoC. The mechanism is shared-resource coupling: shared cache, memory bandwidth, interconnect, GPU/accelerator, and time must all be partitioned simultaneously, and evidence produced on reference loads no longer holds under the production VM mix with the noisiest QM neighbour running ([G5-030](../G5_domain_deep_dive.md#g5-030), [G2-027](../G2_vehicle_domains.md#g2-027)). The problems, as recorded:

- **Virtualisation overhead** and determinism are not yet at automotive-grade levels for all workloads; timing analysis shows a hypervisor can match a non-virtualised baseline only “under certain circumstances” ([W2-009](../W2_autosar_middleware.md#w2-009), [G2-022](../G2_vehicle_domains.md#g2-022)).
- **Safety certification of virtualised stacks** is costly and the certification path is not well established; the hypervisor as a safety element out of context (SEooC) requires extensive evidence, and what evidence assessors accept per hypervisor class is an open question ([W2-009](../W2_autosar_middleware.md#w2-009), [G2-027](../G2_vehicle_domains.md#g2-027), [G5-030](../G5_domain_deep_dive.md#g5-030)).
- **Resource allocation** (CPU, GPU, NPU, memory bandwidth) across mixed-criticality workloads with AI/ML growth is unsolved; real-time guarantees on non-real-time accelerators and portability across SoC generations are stated technical limits ([G2-022](../G2_vehicle_domains.md#g2-022)).
- **Thermal management** of HPCs under combined AI/graphics/control workloads is a design driver, not an afterthought ([G2-019](../G2_vehicle_domains.md#g2-019), [G2-022](../G2_vehicle_domains.md#g2-022)).
- **Allocation ownership:** consolidation is treated as hardware sizing plus VM packing rather than as a joint compute/safety/communication/update architecture with explicit allocation contracts, so supplier VMs with conflicting assumptions and undeclared resource demands are discovered late, forcing re-partitioning and SOA redeployment ([G5-029](../G5_domain_deep_dive.md#g5-029)).

At zonal scale the same problem appears under sharper packaging pressure: one controller hosts QM comfort beside ASIL-C/D functions (switched safety loads, gatewayed brake/steer signals), and without FFI evidence across memory, timing, and execution the whole controller inherits the highest ASIL ([G5-026](../G5_domain_deep_dive.md#g5-026)). FFI tooling covers memory well; timing interference under worst-case I/O storms is measured ad hoc and rarely recorded ([G5-026](../G5_domain_deep_dive.md#g5-026), [W2-004](../W2_autosar_middleware.md#w2-004)); interference-analysis immaturity and tool qualification are the HPC-scale insufficiencies ([G2-027](../G2_vehicle_domains.md#g2-027)). Aerospace-inspired partitioning (IMA, ARINC 653) is frequently cited as a model, but the certification regimes differ (ISO 26262 vs. DO-178C) and automotive cost constraints are far tighter ([G2-028](../G2_vehicle_domains.md#g2-028)); design-assurance evidence from one regime is not ASIL evidence in the other, so partitioning transfers as an architecture pattern, not as a portable certificate, and the automotive claim must re-establish FFI for its own item, ASIL allocation, and SoC ([G2-038](../G2_vehicle_domains.md#g2-038)). Reuse is limited.

Why existing solutions remain insufficient follows the same pattern at both scales: hypervisors, AUTOSAR OS-Applications with memory/time partitioning, MPU configuration, and qualification kits exist, but allocation tables are documents rather than machine-checked contracts tied to timing, FFI, and update evidence, and FFI evidence is produced once on reference loads instead of on the production configuration ([G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030), [G5-026](../G5_domain_deep_dive.md#g5-026)). The recorded improvements are correspondingly concrete: write allocation as machine-checked contracts tied to timing/FFI/update evidence with manifest-to-hypervisor consistency checks and a consolidation owner assigned before supplier delivery ([G5-029](../G5_domain_deep_dive.md#g5-029)); tie hypervisor qualification scope to the production version, configuration, and VM mix, run interference regression tests on that mix in CI, and assign single-party FFI-evidence ownership per shared resource ([G5-030](../G5_domain_deep_dive.md#g5-030)); treat any schedule or mapping change on a zonal controller as requiring FFI re-verification ([G5-026](../G5_domain_deep_dive.md#g5-026)). Automation feasibility is recorded as high for allocation/consistency checks and interference regression suites, AI applicability as medium for anomaly detection and low as allocator or safety argument, and human approval as mandatory — the safety assessor/manager reviews FFI evidence and hypervisor qualification, with no AI sign-off ([G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030), [G5-026](../G5_domain_deep_dive.md#g5-026), [W2-009](../W2_autosar_middleware.md#w2-009)).

---

### 29.5 Network backbone: Ethernet, gateways, and timing

Zonal architecture depends on an Automotive Ethernet backbone, and the mechanism that makes it hard is heterogeneity that consolidation does not remove. A zonal controller bridges CAN/LIN/Ethernet for its zone; bridging latency adds directly to end-to-end signal timing, and the gateway becomes both a bottleneck and, on the Classic-to-Adaptive boundary, a single point of failure ([G5-025](../G5_domain_deep_dive.md#g5-025), [W2-016](../W2_autosar_middleware.md#w2-016)). The problems, as recorded:

- **Gateway design** is a bottleneck: translating between CAN/CAN FD/LIN/FlexRay and Ethernet at the required latency is hard, and a gateway processing limit or latency delay can break end-to-end timing that was specified per function rather than per ECU ([G2-020](../G2_vehicle_domains.md#g2-020), [W1-018](../W1_requirements_system.md#w1-018)).
- **Bandwidth vs. determinism trade-off:** CAN (1 Mbps) and CAN FD (8 Mbps) versus Ethernet (100 Mbps/1 Gbps) framing is recorded, but automotive real-time guarantees require TSN behaviour (synchronisation, shaping, filtering, scheduling), which is configuration-heavy and still being adopted ([G2-020](../G2_vehicle_domains.md#g2-020), [W2-023](../W2_autosar_middleware.md#w2-023)).
- **Timing constraints are not captured in AUTOSAR** ([W1-018](../W1_requirements_system.md#w1-018), [W1-010](../W1_requirements_system.md#w1-010)), so network-level timing violations are discovered late.
- **Multi-bus legacy** will persist for years, so gateways remain in the architecture ([G2-020](../G2_vehicle_domains.md#g2-020)).
- **Signal-to-service redesign:** in a mixed network a Classic brake ECU on CAN must pack signals into Adaptive services on Ethernet with timing and consistency preserved; signal-to-service mapping is manual and error-prone, and incompatible SOME/IP messages require a gateway ([W2-016](../W2_autosar_middleware.md#w2-016)).
- **Power-state coupling:** zone sleep/wake affects quiescent current ([G5-025](../G5_domain_deep_dive.md#g5-025)); vehicle energy management allocates power across propulsion, comfort, longevity, charging, and auxiliaries with no single objective function ([G4-011](../G4_energy_thermal.md#g4-011)); load-shedding must prevent brownouts while keeping safety loads powered, with manual policy tuning and late load analysis ([G4-019](../G4_energy_thermal.md#g4-019)). Zonal consolidation moves that decision into zone power software — the same joint-budget problem as §29.1.

The FlexRay migration record shows why “replace the legacy bus with Ethernet” is not a simplification. FlexRay communication is scheduled at system-configuration time — even nominally event-driven data occupies static or dynamic slots in advance — and network management adds FrNm vote/data placement alternatives; replacing FlexRay with Ethernet/TSN moves determinism work into TSN features, time synchronisation, and stream/schedule configuration, several of which the AUTOSAR TSN profile explicitly does not support (time-aware shapers, active stream identification, and frame replication are recorded exclusions, with VLAN-aware switches assumed) ([W2-023](../W2_autosar_middleware.md#w2-023)). Migration therefore trades one configured schedule for another rather than eliminating scheduling, hybrid FlexRay+Ethernet gateways persist, and determinism regressions follow if the TSN configuration does not reproduce the old slot guarantees ([W2-023](../W2_autosar_middleware.md#w2-023)).

Why existing solutions remain insufficient is recorded consistently: Ethernet, TSN, AUTOSAR communication stacks, and network simulation exist, but timing analysis across heterogeneous buses and gateways is unsolved, gateway bottlenecks persist, and the standards describe both the legacy and replacement worlds without providing an automated equivalence-migration path ([G2-020](../G2_vehicle_domains.md#g2-020), [W2-023](../W2_autosar_middleware.md#w2-023)). The recorded improvements are slot-plan-to-stream-plan migration tooling with determinism equivalence reports and explicit unsupported-feature gap reports ([W2-023](../W2_autosar_middleware.md#w2-023)), relief of gateway bottlenecks, and earlier load analysis validated against cranking/charging/regen transients for the power side ([G2-020](../G2_vehicle_domains.md#g2-020), [G4-019](../G4_energy_thermal.md#g4-019)). Automation feasibility is recorded as medium — schedule translation is mechanical once equivalence criteria are defined, proving behavioural equivalence is harder — AI applicability as low–medium for migration assistance and gap analysis, and human approval as required for communication-schedule changes on safety-relevant networks and for safety loads on the power net ([W2-023](../W2_autosar_middleware.md#w2-023), [G4-019](../G4_energy_thermal.md#g4-019)). TODO(author): whether current network tools can round-trip a FlexRay slot plan into an equivalent TSN/Ethernet stream configuration with equivalence checking is explicitly unverified in the record ([W2-023](../W2_autosar_middleware.md#w2-023)); per-network migration and re-validation effort, Ethernet migration cost ([G2-020](../G2_vehicle_domains.md#g2-020)), and load-shedding validation/transient failure rates ([G4-019](../G4_energy_thermal.md#g4-019)) are likewise unquantified and not asserted here.

---

### 29.6 Migration cost and legacy software

Moving from domain-based to zonal architecture requires re-partitioning software that was designed around single-ECU ownership. The mechanism is coupling: legacy components tightly coupled to domain ECUs do not port cleanly, so variant, supplier-IP, and certification-reuse constraints resurface during migration, and re-partitioning forces re-validation of functions whose interfaces and safety arguments were tied to the old ECUs ([G2-021](../G2_vehicle_domains.md#g2-021)). Classic-to-Adaptive migration sharpens the same point at middleware level: it is a communication-model redesign from signals to services, not a recompile, requiring safety partitioning on shared SoCs and renewed toolchain evaluation ([W2-016](../W2_autosar_middleware.md#w2-016)). The recorded constraints:

- **Legacy software is tightly coupled to domain ECUs** and does not port ([G2-021](../G2_vehicle_domains.md#g2-021), [W2-016](../W2_autosar_middleware.md#w2-016)).
- **Service-oriented portability is limited:** applications are still platform-specific despite SOA intentions ([G2-019](../G2_vehicle_domains.md#g2-019), [G2-022](../G2_vehicle_domains.md#g2-022)).
- **Safety certification reuse** is limited; re-certification cost is high ([G2-021](../G2_vehicle_domains.md#g2-021), [G2-027](../G2_vehicle_domains.md#g2-027)).
- **Supplier IP and ownership** must be renegotiated; Tier-1s lose domain control ([G2-019](../G2_vehicle_domains.md#g2-019), [W5-014](../W5_skills_ai.md#w5-014)).

Migration cost per program and success rates are **not quantified** in the research record ([G2-021](../G2_vehicle_domains.md#g2-021) unanswered questions). This is a significant evidence gap for planning, and this chapter preserves it as a caveat rather than filling it: TODO(author): quantify migration cost per programme and zonal-transition success rate with a scoped source ([G2-021](../G2_vehicle_domains.md#g2-021)). The same record carries a TODO(author) for its own evidence base, which is one reason §29.9 treats its cost language (“high”) as qualitative only.

Partial updates and rollback are the operational form of the migration problem. Zonal controllers couple power, I/O, and bridging in one flash/power domain, so updating one zone depends on neighbours’ versions; without atomic activation/rollback across those dependencies the zone can be stranded or safety loads disabled ([G5-027](../G5_domain_deep_dive.md#g5-027)). Package managers verify single-ECU images, not cross-zone dependency/rollback graphs; A/B fallback covers boot failure, not semantic incompatibility with old neighbours; rollback is tested for full-vehicle flash, not single-zone revert under skew ([G5-027](../G5_domain_deep_dive.md#g5-027)). At HPC scale, VM/container images plus Adaptive bundles ship with cross-image dependencies while features log/refresh continuously, so partial downloads, incompatible combinations, or unthrottled logging stall campaigns — and tooling tracks delivery, not compatibility, logging feasibility, or rollback proof ([G5-031](../G5_domain_deep_dive.md#g5-031)).

Why existing solutions remain insufficient is therefore a graph problem, not an image problem: UCM-style packaging, A/B partitioning, bootloader fallback images, and dependency manifests version the image, while semantic compatibility lives in the dependency graph ([G5-027](../G5_domain_deep_dive.md#g5-027)). The recorded improvements are to version the package dependency graph, gate partial updates on dependency checks, test single-zone rollback under dependency skew in CI, and — for HPC — gate releases on a joint image/service/data compatibility matrix with atomicity/rollback proof and enforced logging bandwidth/storage budgets ([G5-027](../G5_domain_deep_dive.md#g5-027), [G5-031](../G5_domain_deep_dive.md#g5-031)). Automation feasibility is recorded as high for dependency-graph checks and partial-update/rollback test matrices, AI applicability as medium for dependency-skew and rollback-risk prediction and low as release authority, and human approval as required for zonal/HPC update and rollback release decisions, including safety-related fleet rollouts ([G5-027](../G5_domain_deep_dive.md#g5-027), [G5-031](../G5_domain_deep_dive.md#g5-031)). TODO(author): what single-zone rollback coverage is sufficient given cross-zone dependencies ([G5-027](../G5_domain_deep_dive.md#g5-027)), and what image-size/logging-volume budgets sustain atomic fleet rollout on production networks ([G5-031](../G5_domain_deep_dive.md#g5-031)), are unanswered in the records and are not asserted here.

---

### 29.7 Single point of failure and redundancy

Centralisation concentrates risk, and the mechanism is convergence: every domain problem — middleware timing and versioning, zonal consolidation load, AD compute interference, cockpit deadlines, fleet update pressure — shares the same SoC, hypervisor, network, and release train, so optimising any single domain in isolation moves the failure to a neighbour on the same HPC ([G5-032](../G5_domain_deep_dive.md#g5-032)). The recorded risks:

- **Single point of failure (SPOF):** an HPC failure can disable multiple domains simultaneously ([W1-016](../W1_requirements_system.md#w1-016), [G2-019](../G2_vehicle_domains.md#g2-019)).
- **Redundancy cost and weight** for brake-by-wire and steer-by-wire are already high; centralising does not reduce them ([G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008)).
- **Fail-operational design** for central compute is immature ([G2-019](../G2_vehicle_domains.md#g2-019), [G2-022](../G2_vehicle_domains.md#g2-022)).

The research record does not establish whether centralised architectures improve or worsen fleet-level reliability; this is an open question ([G2-019](../G2_vehicle_domains.md#g2-019) unanswered). Failure rates of consolidated compute and the cost of redundancy are likewise unquantified in the record — TODO(author) quantification required ([G2-019](../G2_vehicle_domains.md#g2-019)) — and no figure is asserted here.

Why existing solutions remain insufficient is that converged failure modes (interference + timing + version + update) have no single-domain test that reproduces them, HPC platform roles are staffed as infrastructure support without gate power, and builds integrate software without machine-checked converged budgets and gates ([G5-032](../G5_domain_deep_dive.md#g5-032)). The recorded improvement is a converged HPC dashboard and release gate covering allocation, FFI, timing, version compatibility, and campaign health, with converged budgets checked in CI and a platform owner holding convergence authority ([G5-032](../G5_domain_deep_dive.md#g5-032)). Automation feasibility is recorded as high for that dashboard/gate, AI applicability as high as a checker (cross-domain inconsistency and interference-risk finder) and low as architect, and human approval as required from the chief architect and safety manager on the converged release ([G5-032](../G5_domain_deep_dive.md#g5-032)). TODO(author): what converged-dashboard coverage best predicts HPC integration success is unanswered in the record ([G5-032](../G5_domain_deep_dive.md#g5-032)).

---

### 29.8 Production case: *Neue Klasse* zonal harness (Updated 2026-12-15)

**Dated update — OEM-reported, accessed 2026-12-15.** The *Neue Klasse* platform of an OEM (see Chapter 28, §28.8, for the SDV case) is a named production-programme example of zonal architecture. The OEM reported that series production of the first *Neue Klasse* model, the fully electric iX3, would get underway in late October 2025 ([OEM press release, 17 September 2025](https://newsroom.bmwgroup.com/global/efficient-sustainable-digital-new-bmw-group-plant-debrecen-set-to-begin-series-production-of-the-bmw-ix3-in-late-october/)).

The OEM describes a zonal wiring-harness architecture divided into four zones (front end, centre, rear, and roof), with its four central high-performance computers (“Superbrains”) connected via high-speed data connections to smaller zonal controllers that manage and consolidate data flow into and out of each zone ([OEM press release, 11 March 2025](https://newsroom.bmwgroup.com/global/four-superbrains-for-the-neue-klasse-more-intelligent-more-efficient-more-powerful/)).

**Wiring and eFuse economics — OEM-reported claims only.** The OEM reports (OEM-reported) 600 metres less wiring (March 2025 release: “600 meters less wiring”) and 30% weight savings for the harness compared with the previous generation/technology; the September 2025 iX3 release repeats “around 600 metres less wiring” and a 30 per cent weight reduction ([OEM press release, 5 September 2025](https://newsroom.bmwgroup.com/global/the-start-of-a-new-era-the-new-bmw-ix3/)). The OEM also reports that programmable “smart eFuses” — digital fuses — replace up to 150 traditional fuses, enable digitally controlled/selective power distribution and power modes for vehicle states such as driving, parking, charging, and upgrading, and are a prerequisite for thinner, lighter wiring (OEM-reported). No audited cost saving, harness baseline specification, or per-vehicle economic figure is given in the sources consulted; the verified figures are the length and weight deltas above, not a monetised saving.

**Migration-cost caveat.** These OEM-reported harness figures do not quantify migration cost. As §29.6 and §29.9 record, migration cost per programme and success rates for re-partitioning legacy domain software to zonal deployment remain unquantified in the research record ([G2-021](../G2_vehicle_domains.md#g2-021)), and the OEM releases consulted publish no migration, re-partitioning, or re-certification cost for this transition. This case therefore evidences a production zonal harness achieving OEM-reported wiring/weight reductions; it does not close the migration-cost evidence gap.

---

### 29.9 Evidence limitations

**Cross-cutting causes.** Five causes recur across §§29.1–29.7: (1) consolidation merges budgets without a joint model or single owner, so integration balances them with harness rework ([G5-025](../G5_domain_deep_dive.md#g5-025), [G5-028](../G5_domain_deep_dive.md#g5-028)); (2) FFI/timing are claimed by slide or reference-load evidence, not production-configuration worst-case evidence ([G5-026](../G5_domain_deep_dive.md#g5-026), [G5-030](../G5_domain_deep_dive.md#g5-030), [W1-010](../W1_requirements_system.md#w1-010)); (3) migration is redesign (signals→services, slots→streams, images→dependency graphs), not repackaging ([W2-016](../W2_autosar_middleware.md#w2-016), [W2-023](../W2_autosar_middleware.md#w2-023), [G5-027](../G5_domain_deep_dive.md#g5-027)); (4) standards describe both worlds without automated equivalence paths ([W2-023](../W2_autosar_middleware.md#w2-023), [G2-020](../G2_vehicle_domains.md#g2-020)); (5) scarce combined power/network/safety/virtualisation expertise concentrates in few engineers ([W5-024](../W5_skills_ai.md#w5-024), [W5-014](../W5_skills_ai.md#w5-014)).

Limitations on the evidence itself:

- Zonal architecture is an emerging transition; most production vehicles are hybrid (domain + some centralisation). Independent, production-scale reliability data is scarce.
- Timing-analysis gaps are reported as unsolved but their quantitative impact on programs is not measured.
- Migration cost and success rates are not quantified ([G2-021](../G2_vehicle_domains.md#g2-021)). Preserved as the §29.6/§29.8 caveat: no per-programme migration, re-partitioning, or re-certification cost is asserted anywhere in this chapter.
- Hypervisor certification paths are evolving; claims of “certified” virtualised stacks should be verified against specific standards and ASIL levels, the production version/configuration/VM mix, and use-case coverage ([W2-009](../W2_autosar_middleware.md#w2-009), [G5-030](../G5_domain_deep_dive.md#g5-030)).
- Harness economics are evidenced only as OEM-reported length/weight deltas in §29.8; no audited baseline specification or monetised saving is given in the sources consulted, and none is asserted here.
- Several central records are explicitly unquantified in their own TODO(author) fields — consolidated-compute failure rates and redundancy cost ([G2-019](../G2_vehicle_domains.md#g2-019)), Ethernet migration cost and production network-timing-violation prevalence ([G2-020](../G2_vehicle_domains.md#g2-020)), SoC migration cost and shared-accelerator real-time performance ([G2-022](../G2_vehicle_domains.md#g2-022)), FlexRay→TSN migration-tooling maturity ([W2-023](../W2_autosar_middleware.md#w2-023)) — and [G2-021](../G2_vehicle_domains.md#g2-021)/[G2-022](../G2_vehicle_domains.md#g2-022) additionally carry TODO(author) evidence-base flags in the source records. Consistent with the repository’s DATA_VERIFY flags, unverified point estimates elsewhere in the corpus are not relied on as measured facts in this chapter; the one laboratory jitter figure cited (§29.3) is labelled lab-only with field transfer unanswered.
- Virtual validation of consolidated stacks remains fidelity-limited ([W4-019](../W4_toolchain_standards.md#w4-019)), so several “high automation feasibility” judgements above depend on vehicle-representative test objects and production-configuration evidence that programmes must still supply; TODO(author): programme-specific budgets, load profiles, and evidence-coverage thresholds are not asserted here.

---

### 29.10 Cross-references

- [Chapter 28 (SDV)](part5_ch28_sdv.md): the broader re-platforming and operating-model context this topology chapter complements; §28.8 carries the SDV case paired with §29.8 here.
- [Chapter 30 (AI-Native)](part5_ch30_ai_native.md): AI workloads on HPC and the resource/thermal pressures behind [G2-022](../G2_vehicle_domains.md#g2-022).
- [Chapter 14 (Technical Problems)](part3_ch14_technical_problems.md): the cross-cutting technical-problem catalogue behind the timing, memory, and middleware records used here.
- [Chapter 15 (Architecture Problems)](part3_ch15_architecture_problems.md): architecture-level problems, including the zonal/centralised challenges of [W1-016](../W1_requirements_system.md#w1-016).
- [Chapter 36 (Root Cause Analysis)](part6_ch36_root_cause_analysis.md): root-cause synthesis for the cross-cutting causes in §29.9.
- [Chapter 32 (Physical AI)](part5_ch32_physical_ai.md): on-vehicle AI execution on consolidated compute.
- [Chapter 34 (Future Workforce)](part5_ch34_future_workforce.md): SDV/centralised computing skill gaps ([W5-024](../W5_skills_ai.md#w5-024)).
- [Chapter 1 (Evolution)](part1_ch1_evolution.md): the architectural generations leading to zonal.

---

### Problem IDs referenced in this chapter

[W1-010](../W1_requirements_system.md#w1-010), [W1-016](../W1_requirements_system.md#w1-016), [W1-018](../W1_requirements_system.md#w1-018); [W2-004](../W2_autosar_middleware.md#w2-004), [W2-006](../W2_autosar_middleware.md#w2-006), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-013](../W2_autosar_middleware.md#w2-013), [W2-016](../W2_autosar_middleware.md#w2-016), [W2-023](../W2_autosar_middleware.md#w2-023); [W4-019](../W4_toolchain_standards.md#w4-019); [W5-014](../W5_skills_ai.md#w5-014), [W5-024](../W5_skills_ai.md#w5-024); [G1-017](../G1_semiconductor_hardware.md#g1-017); [G2-002](../G2_vehicle_domains.md#g2-002), [G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-020](../G2_vehicle_domains.md#g2-020), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-027](../G2_vehicle_domains.md#g2-027), [G2-028](../G2_vehicle_domains.md#g2-028), [G2-038](../G2_vehicle_domains.md#g2-038); [G4-011](../G4_energy_thermal.md#g4-011), [G4-019](../G4_energy_thermal.md#g4-019); [G5-025](../G5_domain_deep_dive.md#g5-025), [G5-026](../G5_domain_deep_dive.md#g5-026), [G5-027](../G5_domain_deep_dive.md#g5-027), [G5-028](../G5_domain_deep_dive.md#g5-028), [G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030), [G5-031](../G5_domain_deep_dive.md#g5-031), [G5-032](../G5_domain_deep_dive.md#g5-032).

---

*End of Chapter 29.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)
