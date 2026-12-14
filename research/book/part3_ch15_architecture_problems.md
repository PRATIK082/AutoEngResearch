---
id: part3_ch15_architecture_problems
title: "Part III — Chapter 15: Architecture Problems"
type: concept
summary: "Architecture problems are the structural problems of how automotive software is organised: layered stacks, Classic vs Adaptive, zonal/centralised computing, mixed-criticality consolidation, middleware."
layer: adaptive-platform
tags: [architecture/mixed-criticality, architecture/zonal, autosar/adaptive]
platform: [AUTOSAR Classic, AUTOSAR Adaptive]
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Part III — Chapter 15: Architecture Problems

**Book:** *The State of Automotive Software Engineering*
**Part:** III — Industry Problem Investigation
**Chapter:** 15 — Architecture Problems
**Source workstreams:** W1, W2, G1, G2, G3, W7

---

**G7** scope-header range `(G7)` — **G7 — CDI Waves** ([G7-001](../KNOWLEDGE_INDEX.md#g7-001)..G7-010). Records are listed in `KNOWLEDGE_INDEX.md`; no standalone G7 source file is present in the repository.

## 15.0 Chapter purpose and problem map

Architecture problems are the structural problems of how automotive software is organised: layered stacks, Classic vs Adaptive, zonal/centralised computing, mixed-criticality consolidation, middleware, and cloud/edge architecture. They are distinct from low-level technical problems (Chapter 14) and from integration execution (Chapter 16).

| Group | Problem IDs | Count |
|---|---|---|
| System/architecture (W1) | [W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008), [W1-009](../W1_requirements_system.md#w1-009), [W1-016](../W1_requirements_system.md#w1-016), [W1-017](../W1_requirements_system.md#w1-017) | 5 |
| Timing/network (W1) | [W1-010](../W1_requirements_system.md#w1-010), [W1-018](../W1_requirements_system.md#w1-018) | 2 |
| AUTOSAR Classic/Adaptive & middleware (W2) | [W2-002](../W2_autosar_middleware.md#w2-002), [W2-003](../W2_autosar_middleware.md#w2-003), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-005](../W2_autosar_middleware.md#w2-005), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-016](../W2_autosar_middleware.md#w2-016), [W2-018](../W2_autosar_middleware.md#w2-018), [W2-020](../W2_autosar_middleware.md#w2-020) | 8 |
| Hardware architecture (G1) | [G1-015](../G1_semiconductor_hardware.md#g1-015), [G1-016](../G1_semiconductor_hardware.md#g1-016), [G1-024](../G1_semiconductor_hardware.md#g1-024), [G1-033](../G1_semiconductor_hardware.md#g1-033) | 4 |
| Vehicle-domain architecture (G2) | [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-027](../G2_vehicle_domains.md#g2-027), [G2-032](../G2_vehicle_domains.md#g2-032) | 5 |
| Cloud/edge architecture (G3) | [G3-004](../G3_cloud_fleet.md#g3-004), [G3-005](../G3_cloud_fleet.md#g3-005), [G3-006](../G3_cloud_fleet.md#g3-006), [G3-007](../G3_cloud_fleet.md#g3-007), [G3-013](../G3_cloud_fleet.md#g3-013), [G3-023](../G3_cloud_fleet.md#g3-023) | 6 |

---

## 15.1 Introduction

Architecture problems are the structural problems of automotive software: how responsibilities are decomposed across platforms, ECUs, hypervisors, vehicle domains, and cloud services; how interfaces and timing budgets are owned; and how change is governed across organisational boundaries. They are not fixed by better code or more test cases, because the defect lies in the decomposition or in the authority structure around it. This chapter draws on W1 (system engineering and timing), W2 (AUTOSAR Classic/Adaptive and middleware), W7 (ASIL and mixed-criticality), G1 (semiconductor and hardware architecture), G2 (vehicle-domain architecture), and G3 (cloud and fleet architecture), with the G7 index-only record set noted in §15.11.

Five themes recur across the problem groups:

1. **Missing architectural authority and a single source of truth.** Interfaces, system requirements, and architecture versions are distributed across OEM and supplier toolchains without an enforceable owner ([W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008), [W1-017](../W1_requirements_system.md#w1-017)).
2. **Timing and resource predictability.** The AUTOSAR standard abstracts away mapping and bus details that determine application timing, while new networks and consolidated compute add interference paths ([W1-010](../W1_requirements_system.md#w1-010), [W1-018](../W1_requirements_system.md#w1-018)).
3. **Dual-platform AUTOSAR impedance.** Classic is signal-based, static, and capable of ASIL-D; Adaptive is service-based, POSIX/C++, and still maturing. Bridging or migrating between them requires redesign, not recompilation ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-016](../W2_autosar_middleware.md#w2-016)).
4. **Consolidation onto zonal and central high-performance compute.** Putting mixed-criticality workloads on shared SoCs creates interference, thermal, redundancy, and certification problems that the existing ECU-per-function architecture did not have ([W1-016](../W1_requirements_system.md#w1-016), [G1-024](../G1_semiconductor_hardware.md#g1-024), [G2-019](../G2_vehicle_domains.md#g2-019)).
5. **Cloud/edge data topology.** Centralised cloud processing conflicts with vehicle latency, intermittent connectivity, data sovereignty, and cost structures ([G3-004](../G3_cloud_fleet.md#g3-004), [G3-007](../G3_cloud_fleet.md#g3-007), [G3-023](../G3_cloud_fleet.md#g3-023)).

## 15.2 Architecture governance and model-based systems engineering

[W1-007](../W1_requirements_system.md#w1-007) captures the interface-governance gap: interface definitions are ambiguous enough to allow different interpretations, change mid-development, and may not reach every supplier; no single source of truth exists. AUTOSAR standardises BSW interfaces rather than application interfaces, ARXML descriptions drift, and interface control documents (ICDs) are not enforced. The record links this to mismatched interfaces, integration failures, and over-engineering such as oversized ECUs or redundant sensors.

[W1-008](../W1_requirements_system.md#w1-008) extends the problem to architecture ownership: suppliers develop against their own architectural vision while the OEM architecture evolves separately, with no shared system-level requirements or architecture governance. Review boards exist but lack enforcement authority, and platform strategies are slow to change. The record traces this to missing top-down authority, late architecture definition, and organisational silos, with technical debt and future cost growth as downstream effects.

[W1-017](../W1_requirements_system.md#w1-017) describes the change-management consequence: change requests ignore cross-domain impacts, system-level requirements are not updated after changes, version control is incoherent across suppliers, and no one has authority to reject architecture-breaking changes. Siloed tools with no end-to-end dependency graph make the impact invisible until late integration.

[W1-009](../W1_requirements_system.md#w1-009) covers model-based systems engineering (MBSE) adoption barriers: cultural resistance, modelling skill gaps, tool integration, model governance, and cost, plus the perception that MBSE is diagramming and uncertainty about ROI and regulatory acceptance. The record cites a survey figure that only 22% of systems-engineering participants could give a clear definition of MBSE, but marks its market statistics as needing verification (Medium confidence). SysML v2 migration cost and partial tool interoperability are listed as reasons current practice remains document-centric.

## 15.3 Timing and network architecture

[W1-010](../W1_requirements_system.md#w1-010) states that timing predictability and timing analysis remain largely unsolved for AUTOSAR software. The standard lacks timing aspects, cache effects complicate analysis, and application timing depends on implementation details (ECU mapping, bus assignment) that AUTOSAR abstracts away. The gap is attributed to a mismatch between industry requirements and academic timing analysis and to the complexity of the abstraction. The record notes that timing analysis remains research-stage, is not integrated into standard toolchains, and is not certified, producing pessimistic or unsafe estimates and late timing violations.

[W1-018](../W1_requirements_system.md#w1-018) addresses network architecture: integrating Automotive Ethernet into legacy multi-bus architectures (CAN, LIN, FlexRay), expressing timing constraints across distributed ECUs, reconciling function-based and ECU-based timing constraints, and designing gateways. Heterogeneous legacy networks, multi-team development, and the absence of timing constraints in AUTOSAR are the stated root causes; the consequences are timing violations, network congestion, and integration delays. Service-level timing behaviour of SOME/IP and DDS is analysed separately in Chapter 8 ([W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008)).

## 15.4 AUTOSAR platform and middleware architecture

Chapter 8 analyses the 20 W2 records in full; this section records the architecture-level findings.

- **Paradigm split.** [W2-002](../W2_autosar_middleware.md#w2-002) describes signal-based Classic (CAN/LIN/FlexRay, static configuration) versus service-based Adaptive (SOME/IP/DDS over Ethernet, dynamic), bridged by gateway ECUs that translate signals to services. Signal-to-service mapping is manual and error-prone; incompatible SOME/IP messages require a gateway. Cross-platform concepts only appeared from R21-11.
- **Migration is redesign.** [W2-016](../W2_autosar_middleware.md#w2-016) states that moving Classic applications to Adaptive is not a recompile: data flow must be redesigned from signals to services, safety partitioning reworked on shared SoCs, and toolchain maturity gaps closed. Most organisations therefore keep Classic for real-time ECUs and add Adaptive for HPC/zonal controllers.
- **Platform maturity.** [W2-003](../W2_autosar_middleware.md#w2-003) lists specification churn and residual deficiencies even after the R24-11 "stabilization release" (Network Management, Persistency, PHM, Core, Time Sync, Diagnostics, IDS Manager), with R25-11 raising the minimal C++ level to C++17 and pending methodology chapters.
- **Safety ceiling.** [W2-004](../W2_autosar_middleware.md#w2-004) explains why freedom from interference on Adaptive is unsolved (dynamic memory allocation, multi-process scheduling, shared SoC resources), and [W2-018](../W2_autosar_middleware.md#w2-018) notes that Adaptive historically targets ASIL-B with ASIL-D as an aspiration, relying on hypervisor/OS isolation; hard-safety functions such as braking and steering remain on Classic.
- **Toolchain and portability.** [W2-005](../W2_autosar_middleware.md#w2-005) documents proprietary exchange formats that bypass ARXML, vendor-specific module definitions, and profile mismatches between producing and consuming tools. [W2-020](../W2_autosar_middleware.md#w2-020) contrasts the stated portability goal with vendor platform-extension APIs, minimal C++ version changes that break older code, and "platform debt".

## 15.5 Zonal, centralised and high-performance computing

The shift from distributed ECUs to zonal and centralised HPC is the single largest architectural transition in the corpus.

[W1-016](../W1_requirements_system.md#w1-016) lists the new engineering challenges: mixed-criticality integration on shared compute, resource allocation and scheduling, redundancy and fault tolerance, thermal and power management, cybersecurity, and supplier ecosystem disruption, plus the "thinking vs. acting" separation and new single-point-of-failure modes. The record notes that virtualisation overhead remains and that SOA portability is limited — citing a 2025 Tieto source that applications are still platform-specific — while standards are still evolving.

[G2-019](../G2_vehicle_domains.md#g2-019) covers vehicle gateways and central computing consolidation: mixed-criticality integration, resource contention, thermal/power challenges, supplier renegotiation, and single-point-of-failure risk. The record notes that virtualisation overhead and immature standards limit the promised SOA portability.

[G2-021](../G2_vehicle_domains.md#g2-021) frames zonal migration as re-architecture: repartitioning software across zonal ECUs and central compute, redefining interfaces, and re-validating, with legacy software tightly coupled to domain ECUs, few portable software components, and immature SOA adding cost and risk (Medium confidence).

[G2-022](../G2_vehicle_domains.md#g2-022) focuses on the HPC itself: hosting ADAS, IVI, cockpit, and connectivity workloads of mixed criticality on shared SoC/GPU/NPU. Resource allocation, scheduling, and thermal management are described as unsolved, together with real-time guarantees on non-real-time accelerators, portability across SoC generations, SoC vendor lock-in, and thermal limits (Medium confidence).

[G1-024](../G1_semiconductor_hardware.md#g1-024) reaches the same conclusion from the ECU hardware side: consolidating dozens of ECUs onto a few HPCs imports mixed-criticality integration, resource allocation and scheduling, redundancy and fault tolerance, thermal and power management, and single-point-of-failure risk.

## 15.6 Mixed-criticality and freedom from interference

[G2-027](../G2_vehicle_domains.md#g2-027) states the core safety-architecture problem: ASIL-B/C/D software must demonstrate freedom from interference when integrated with non-safety software on shared compute, requiring mixed-criticality scheduling, certified safety OS/hypervisor, tool qualification, and interference analysis. The record attributes the difficulty to consolidation pressure, certification cost, and immature interference analysis (Medium–High confidence).

[W2-009](../W2_autosar_middleware.md#w2-009) adds the hypervisor dimension: a hypervisor is a new software element in the safety case, certification through the ISO 26262 SEooC approach demands extensive evidence, and performance overhead, real-time interference, I/O-virtualisation timing, and shared-resource safety must all be argued. Open-source hypervisors such as Jailhouse lack certification, while commercial ones (QNX, EB corbos) are costly and vendor-locked; timing analysis shows a hypervisor can match AUTOSAR timing only under certain circumstances.

The deeper safety mechanisms ([W2-004](../W2_autosar_middleware.md#w2-004), [W2-018](../W2_autosar_middleware.md#w2-018)) are covered in Chapter 8. The W7 workstream develops the ASIL-by-ASIL consequences across 30 records, [W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-030](../W7_asil_mixed_criticality_multicore.md#w7-030): ASIL-A to ASIL-D implication sets, QM obligations, freedom from interference for memory, timing and control flow, QM–ASIL coupling through shared libraries, SWC partitioning and runnable-to-task mapping, end-to-end protection, multicore core allocation and timing verification, hypervisor guests, inter-partition gateways, mode management, RTE/BSW contracts, and MCAL drivers.

## 15.7 Hardware architecture and hardware/software co-design

[G1-015](../G1_semiconductor_hardware.md#g1-015) describes hardware and software as separate organisational silos, with a hardware-centric approach that couples software tightly to discrete hardware, multi-year (2–5 year) cycles with little iteration, and integration that becomes discovery rather than verification. The stated root causes are organisational structure, waterfall processes, and missing shared models.

[G1-016](../G1_semiconductor_hardware.md#g1-016) explains the SoC/companion-MCU split: high-performance SoCs are designed for performance rather than safety and lack built-in safety mechanisms and safety documentation, so real-time and safety functions are placed on companion MCUs (ASIL B–D) or a "safety island" inside the SoC, with OS functions separated from real-time functions. The split increases architecture complexity and cost trade-offs.

[G1-033](../G1_semiconductor_hardware.md#g1-033) highlights hardware/software co-configuration: hardware and software configurations are interdependent but managed separately, variant binding across design and run time is complex, and configuration systems derived from hardware-only management do not reflect the coupling.

## 15.8 Cross-domain architecture and shared actuators

[G2-032](../G2_vehicle_domains.md#g2-032) covers the integration of motion control, energy management, and ADAS, which share brakes, steering, and powertrain actuators. Conflicts surface where domains meet — the record's example set includes ADAS emergency braking versus energy-regeneration blending versus ESC — and the combinatorial space of scenarios makes exhaustive testing impractical. Domain silos, shared actuators, incomplete interface specifications, and the combinatorial explosion of scenarios are the stated root causes; simulation fidelity and test capacity are the limiting factors (Medium confidence). Domain-specific technical problems are catalogued in Chapter 14 ([G2-001](../G2_vehicle_domains.md#g2-001)..G2-032), and vehicle-domain deep-dives in G5 ([G5-001](../G5_domain_deep_dive.md#g5-001)..G5-032).

## 15.9 Cloud, edge and data architecture

Six G3 records treat cloud and fleet systems as an architectural layer with its own failure modes:

- [G3-004](../G3_cloud_fleet.md#g3-004) — centralised cloud processing is too slow for vehicle-relevant decisions: cloud-first designs assume low-latency links, while vehicles are mobile with intermittent connectivity and limited by the physics of distance.
- [G3-005](../G3_cloud_fleet.md#g3-005) — siloed data systems prevent a comprehensive vehicle/customer view, rooted in departmental system ownership, proprietary formats, and the absence of a domain data-ownership model.
- [G3-006](../G3_cloud_fleet.md#g3-006) — legacy batch ETL and monolithic databases cannot absorb new sensors and formats; rigid schemas, batch-first design, and missing schema-evolution strategy are the stated causes.
- [G3-007](../G3_cloud_fleet.md#g3-007) — cloud cost, egress fees, and vendor lock-in follow from asymmetric pricing (cheap ingress, expensive egress), proprietary APIs, and no abstraction layer.
- [G3-013](../G3_cloud_fleet.md#g3-013) — digital-twin synchronisation and fidelity between vehicle and cloud suffer from no standardised twin interface, synchronisation not tied to OTA/configuration events, and cost.
- [G3-023](../G3_cloud_fleet.md#g3-023) — multi-region data residency, sovereignty, and hybrid-cloud complexity stem from regional regulation, legacy on-premise systems, and the absence of a global data fabric.

## 15.10 Cross-cutting root causes

1. **No enforceable architectural authority or single source of truth.** Interface and architecture definitions are distributed across teams and suppliers with no one empowered to reject breaking changes ([W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008), [W1-017](../W1_requirements_system.md#w1-017)).
2. **Timing and resource predictability are treated as downstream details.** AUTOSAR abstracts the mapping and bus choices that determine timing, and timing constraints are not first-class in the standard ([W1-010](../W1_requirements_system.md#w1-010), [W1-018](../W1_requirements_system.md#w1-018)).
3. **Paradigm and abstraction mismatches.** Signal-to-service translation and Classic-to-Adaptive migration have no automated path ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-016](../W2_autosar_middleware.md#w2-016)).
4. **Consolidation outpaces safety and timing evidence.** Zonal/HPC integration introduces shared-resource interference, thermal, and single-point-of-failure arguments that the existing ECU architecture did not require ([W1-016](../W1_requirements_system.md#w1-016), [G1-024](../G1_semiconductor_hardware.md#g1-024), [G2-027](../G2_vehicle_domains.md#g2-027), [W2-009](../W2_autosar_middleware.md#w2-009)).
5. **Tool and data silos with proprietary formats.** Vendor-specific exchange formats, unenforced ICDs, rigid schemas, and proprietary cloud APIs defeat end-to-end consistency ([W2-005](../W2_autosar_middleware.md#w2-005), [G3-005](../G3_cloud_fleet.md#g3-005), [G3-006](../G3_cloud_fleet.md#g3-006), [G3-007](../G3_cloud_fleet.md#g3-007)).
6. **Evolving standards and platform churn.** Adaptive Platform specifications, SOA tooling, and zonal architectures are still changing while products depend on them ([W2-003](../W2_autosar_middleware.md#w2-003), [W2-020](../W2_autosar_middleware.md#w2-020), [G2-021](../G2_vehicle_domains.md#g2-021)).
7. **Organisational structure and skills.** Hardware/software silos, divergent supplier architectures, and MBSE adoption barriers sustain the other causes ([W1-008](../W1_requirements_system.md#w1-008), [W1-009](../W1_requirements_system.md#w1-009), [G1-015](../G1_semiconductor_hardware.md#g1-015), [G1-016](../G1_semiconductor_hardware.md#g1-016)).

## 15.11 Evidence limitations

- **Confidence and evidence type.** Most records in this chapter carry Medium or Medium–High confidence and are qualitative syntheses of vendor, analyst, academic, and practitioner sources. Only a few are rated High — for example [W1-007](../W1_requirements_system.md#w1-007) and [W1-010](../W1_requirements_system.md#w1-010). No new quantitative data was collected for this chapter; figures are those reported in the cited records.
- **Unverified statistics.** The 22% MBSE-definition figure in [W1-009](../W1_requirements_system.md#w1-009) is flagged in the record itself as needing verification, and the Tieto 2025 portability statement in [W1-016](../W1_requirements_system.md#w1-016) is a single cited source.
- **Index-only G7 records.** The G7 CDI Waves set ([G7-001](../KNOWLEDGE_INDEX.md#g7-001)..G7-010) exists only as titles in `KNOWLEDGE_INDEX.md`; no standalone G7 source file is present in the repository, so the records' evidence fields cannot be cited here. The 10 G7 titles correspond to [W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-010](../W7_asil_mixed_criticality_multicore.md#w7-010); whether this is duplication or an intentional CDI restatement is unresolved. The G9–G11 domain-label mismatch noted in `TASK_COVERAGE.md` also remains open.
- **Field drift across workstreams.** W1, W2, G1, G2, G3 records use differing field names and depth; CROSS_CHECK.md and QUALITY_REVIEW.md flag schema harmonisation as an ongoing issue. Cross-record comparisons in this chapter rely on the shared concepts (problem, root cause, why insufficient, confidence) rather than identical schemas.
- **Scope.** This chapter is a synthesis of research records current to the corpus date; vendor product status, specification releases, and standards maturity change quickly and should be rechecked before external use.

## 15.12 Cross-references

- **Chapter 6 — System Engineering and Architecture:** requirements-to-architecture decomposition behind [W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008), and [W1-009](../W1_requirements_system.md#w1-009).
- **Chapter 7 — Software Design and Development:** implementation-level consequences of AUTOSAR and multicore choices ([W2-006](../W2_autosar_middleware.md#w2-006), [W2-013](../W2_autosar_middleware.md#w2-013)).
- **Chapter 8 — AUTOSAR and Middleware Engineering:** full treatment of the 20 W2 records, including [W2-001](../W2_autosar_middleware.md#w2-001)..[W2-020](../W2_autosar_middleware.md#w2-020).
- **Chapter 9 — Configuration and Engineering Data:** ARXML, variant binding, and interface data behind [W1-007](../W1_requirements_system.md#w1-007), [G1-033](../G1_semiconductor_hardware.md#g1-033), and [W2-011](../W2_autosar_middleware.md#w2-011).
- **Chapter 10 — Software Integration:** how the architecture problems here surface during integration.
- **Chapter 14 — Technical Problems:** hardware, timing, and domain-level technical problems that feed architecture decisions.
- **Chapter 16 — Integration Problems:** execution-time consequences of interface, timing, and configuration drift.
- **Chapter 17 — Testing and Validation Problems:** validation limits for mixed-criticality and cross-domain systems.
- **Chapter 18 — Toolchain and Interoperability Problems:** vendor lock-in and exchange-format gaps ([W2-005](../W2_autosar_middleware.md#w2-005), [G2-021](../G2_vehicle_domains.md#g2-021)).
- **Chapter 19 — Human Skill and Knowledge Gaps:** MBSE and systems-engineering skills ([W1-009](../W1_requirements_system.md#w1-009), [W1-015](../W1_requirements_system.md#w1-015)).
- **Chapter 22 — Quality, Safety, and Cybersecurity Challenges:** ASIL, freedom from interference, and hypervisor certification ([G2-027](../G2_vehicle_domains.md#g2-027), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-018](../W2_autosar_middleware.md#w2-018)).
- **Chapter 28 — Software-Defined Vehicles** and **Chapter 29 — Zonal and Centralised Computing:** the transition summarised in §15.5 ([W1-016](../W1_requirements_system.md#w1-016), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022)).
- **Chapter 36 — Root-Cause Analysis** and **Chapter 37 — Cross-Domain Dependency Mapping:** how the root causes in §15.10 propagate across domains.
- Indexes: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

---

*End of Chapter 15.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)