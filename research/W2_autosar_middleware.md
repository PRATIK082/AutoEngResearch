---
id: W2_autosar_middleware
title: "W2 — AUTOSAR Classic/Adaptive and Middleware: Problem Discovery Report"
type: report
summary: "AUTOSAR remains the dominant automotive software standard, but its dual-platform reality (Classic + Adaptive) creates a persistent impedance mismatch. Classic is mature."
layer: bsw-comm
tags: [autosar/classic, autosar/adaptive, some-ip, autosar/arxml]
platform: [AUTOSAR Classic, AUTOSAR Adaptive]
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# W2 — AUTOSAR Classic/Adaptive and Middleware: Problem Discovery Report

**Workstream:** W2 (AUTOSAR Classic/Adaptive and middleware)
**Parent project:** THE STATE OF AUTOMOTIVE SOFTWARE ENGINEERING
**Date:** 2026-11-05
**Scope:** AUTOSAR Classic Platform (CP), AUTOSAR Adaptive Platform (AP), AUTOSAR Foundation, RTE, BSW, MCAL, OS, middleware (SOME/IP, DDS), hypervisors/virtualization, gateways, bootloaders/OTA, ARXML/configuration, interoperability.
**Method:** Deep web research across AUTOSAR specifications (R19–R25), SAE/IEEE papers, vendor whitepapers (Tier-2, Tier-2, Tier-2), academic studies, and practitioner sources. Evidence tiers: primary (standards docs) preferred; secondary (papers/blogs) for context.

---

## 1. Executive Summary

AUTOSAR remains the dominant automotive software standard, but its dual-platform reality (Classic + Adaptive) creates a persistent impedance mismatch. Classic is mature, hard-real-time, signal-based, ASIL-D capable, but rigid; Adaptive is service-oriented, POSIX/C++-based, and intended for HPC/zonal/ADAS, yet still evolving with documented "Known Limitations" across releases. Middleware (SOME/IP, DDS) bridges these worlds but introduces discovery latency, jitter, and real-time determinism problems. Configuration is dominated by ARXML, which is massive, version-fragile, and poorly diffable. Toolchain fragmentation and vendor lock-in persist despite the interoperability standard. Migration between Classic and Adaptive is a communication-model redesign, not a recompile. Safety (freedom from interference) on Adaptive remains an open problem per SAE 2025-01-8074.

Key quantitative anchors (all attributed):
- Tier-2: >4 billion ECUs worldwide rely on RTA-CAR (Classic AUTOSAR); Tier-2 built first multicore AUTOSAR stack for series production in 2009 (Tier-2 white paper, 2025; vendor self-report - see DATA_VERIFY.md).
- DDS data-delivery latency analysis shows DDS threads (dispatch, listen, liveliness, GC) must be scheduled for real-time; FastDDS-based evaluation on Tier-1 WATERS 2019 challenge (ECRTS 2023 paper).
- SOME/IP-SD subscription latency sensitivity analysis (SAE 2015-01-0197).
- SOME/IP+TSN average jitter 17.12 µs in lab (Sungkyunkwan 2025).
- Adaptive DDS-to-SOME/IP bridge median latency ~440 µs (PC) / ~4700 µs (Jetson) at 256 KB (MDPI 2025).
- Only OEM (as of NHTSA 2020 report) performing OTA of safety-critical ECUs (stale 2020 claim - see CROSS_CHECK.md); most OEMs OTA infotainment only.

---

## 2. Problem Catalogue

<a id="w2-001" name="w2-001"></a>
### W2-001 — ARXML Configuration Complexity and Manual Burden

- **Domain:** AUTOSAR Classic/Adaptive, configuration
- **Lifecycle stage:** Software design & development / configuration
- **Problem:** ARXML files are massive, deeply nested, reference-heavy; hand-editing is impractical; schema differs across releases (e.g., CP R4.4.0 vs R4.3.1); a single typo in a reference path breaks the whole configuration.
- **Scenario:** Engineer configures BSW modules, RTE, COM stack, OS tasks for an ECU; thousands of parameters must be consistent; tool generates code. Re-configuring after a system change requires regenerating base ECU configuration.
- **Who:** BSW/configuration engineers, system integrators, Tier-1 suppliers.
- **Root cause:** AUTOSAR principle "configuration instead of implementation" pushes all variability into data; the data format (XML) and schema are the contract; no abstraction layer between engineer intent and serialized XML.
- **Contributing factors:** Release-to-release schema drift; tag reordering by different tools breaks VCS diffs; multi-tool workflows require import/export; MCAL from one vendor (EB tresos) must be referenced by another toolchain.
- **Technical limitations:** XML verbosity; reference integrity; binding-time variability (SystemDesign/CodeGen/PreCompile/Link/PostBuild).
- **Human skill:** Requires deep AUTOSAR M&T knowledge; ESOL reports >90% of CP training Q&A asks "how much AUTOSAR compliance is enough" (single blog; unverified - see DATA_VERIFY.md) — indicating conceptual confusion.
- **Tool limitations:** Commercial tools (DaVinci, EB tresos, SystemDesk) are powerful but proprietary; round-trip engineering requires iterative verification; VCS diffs noisy due to tag reordering.
- **Process limitations:** Configuration is treated as a one-time generation step rather than a maintained asset; limited automated validation of semantics beyond schema.
- **Frequency/severity:** Pervasive; affects every ECU project.
- **Time/cost impact:** Manual configuration time is a named bottleneck in Task.md §8; ESOL notes BSW/RTE config "costs a lot" and leads to "AUTOSAR has no benefit" conclusions.
- **Downstream effects:** Late integration failures; rework; vendor lock-in.
- **Existing solutions:** Specialized configurators (DaVinci, EB tresos), web editors (AutoSAR.io), Tier-2 AUTOSAR Blockset, automated rule-based correction.
- **Why insufficient:** Tools are vendor-specific; round-trip between tools lossy; semantic errors surface late.
- **Potential improvements:** semantic validation of ARXML beyond schema checking; diff normalisation for tag reordering; generation from higher-level models as an abstraction between intent and serialized XML; round-trip fidelity checking between tools.
- **Automation feasibility:** High — validation, diff normalization, config generation from higher-level models.
- **AI applicability:** Medium-High — schema-aware assistants, ARXML intelligence, change-impact analysis.
- **Human approval:** Required for safety-relevant config changes.
- **Evidence:** autosar.io ARXML guide (2026); Tier-2 config article (2014); Tier-2 AUTOSAR guide; ESOL blog (2025); AUTOSAR RTE SWS variant handling.
- **Confidence:** High.
- **Unanswered questions:** How much config can be derived vs authored? What is the minimal human-authored subset?

<a id="w2-002" name="w2-002"></a>
### W2-002 — Classic vs Adaptive Interoperability & Gateway Translation

- **Domain:** Classic/Adaptive interoperability
- **Lifecycle stage:** System architecture / integration
- **Problem:** Classic is signal-based (CAN/LIN/FlexRay, static config); Adaptive is service-based (SOME/IP/DDS over Ethernet, dynamic). Bridging requires gateway ECUs translating signals to services, with conversion of configuration format; signal-to-service mapping is manual and error-prone. Incompatible SOME/IP messages require a gateway.
- **Scenario:** Mixed ECU network: brake ECU (Classic, CAN) → zonal controller (Adaptive, Ethernet). Signals must be packed into services; timing and consistency must be preserved; gateway becomes a bottleneck and single point of failure.
- **Who:** System architects, integration engineers, gateway developers.
- **Root cause:** Two fundamentally different communication paradigms (signal-based static vs service-oriented dynamic) standardized separately; "cross-platform" concepts only introduced R21-11.
- **Contributing factors:** Classic ECUs that are purely signal-based cannot pack signals into services → UDP frames + signal-to-service mapping on Adaptive side; gateway configuration is large; variant explosion.
- **Technical limitations:** Gateway latency; atomicity of signal-group routing; payload length adaptation; SOME/IP message compatibility.
- **Human skill:** Requires expertise in both Classic BSW and Adaptive ARA; scarce.
- **Tool limitations:** PREEvision, SystemDesk support SOA modeling but mixed-view tooling still maturing; AUTOSAR methodology "limited scope" for mixed sub-systems (AP methodology R24-11).
- **Process limitations:** Mixed sub-systems handled with "limited scope" in methodology; no end-to-end verification standard.
- **Frequency/severity:** High — every modern vehicle with mixed architectures.
- **Time/cost impact:** Migration requires complete communication-model redesign (Tier-2 2026).
- **Downstream effects:** Integration failures; timing violations; safety gaps.
- **Existing solutions:** SOME/IP gateways, signal-to-service mapping, unified data models, Tier-2 CANoe CO communication objects for unified testing.
- **Why insufficient:** Gateways add latency and complexity; no standardized end-to-end timing verification; tooling partial.
- **Potential improvements:** gateway configuration generation; signal-to-service mapping consistency checking; end-to-end timing verification for mixed Classic/Adaptive communication paths.
- **Automation feasibility:** Medium — gateway config generation, consistency checking.
- **AI applicability:** Medium — impact analysis, config validation.
- **Human approval:** Required for safety-critical signal routing.
- **Evidence:** Cyient migration whitepaper (2022); Tier-2 SOA article (2019); AUTOSAR AP methodology R24-11/R25-11; Tier-2 (2026); AUTOSAR gateway SRS.
- **Confidence:** High.
- **Unanswered questions:** Is there a standardised end-to-end timing verification approach for a Classic-to-Adaptive gateway path, and how is gateway latency budgeted against the signal timing it replaces? Which mixed-view tooling gaps remain for signal-to-service modelling?

<a id="w2-003" name="w2-003"></a>
### W2-003 — Adaptive Platform Immaturity & Stabilization Churn

- **Domain:** AUTOSAR Adaptive
- **Lifecycle stage:** Architecture / development
- **Problem:** AP specifications are still evolving; even after R24-11 "stabilization release," known technical deficiencies persist (Network Management UdpNM-only, no node detection, cannot be master coordinator; Persistency; PHM; Core; Time Sync; Diagnostics; IDS Manager). R25-11 solved "remaining issues" but minimal C++ raised to C++17; Rust code only released R25-11. Methodology has pending chapters (Software Cluster Integration, Software Packaging) since R24-11.
- **Scenario:** OEM adopts AP for central compute; hits a "Known Limitation" in Execution Management (resource limitation/fault tolerance not complete) or a stabilization gap; must customize or wait for next release; upgrading to newer version "requires enormous effort and time" (Cyient).
- **Who:** Adaptive platform adopters, OEM platform teams, Tier-1 HPC suppliers.
- **Root cause:** AP was introduced 2017 to address HPC/SDV needs; standardization lags implementation needs; market demands stable APIs but spec churn continues.
- **Contributing factors:** Vendor implementations vary; spec depth vs. stabilization tension; annual release cycle.
- **Technical limitations:** Incomplete resource limitation/fault tolerance specs; dynamic deployment complexity; per-vehicle Software Cluster variation.
- **Human skill:** Requires platform expertise; few engineers.
- **Tool limitations:** Adaptive toolchains less mature than Classic (Tier-2 2026).
- **Process limitations:** Methodology gaps; pending chapters.
- **Frequency/severity:** High for early adopters.
- **Time/cost impact:** Enormous upgrade effort; pilot-only maturity historically (R18-03 "recommended for pilot projects only").
- **Downstream effects:** Vendor fragmentation; proprietary extensions; platform debt.
- **Existing solutions:** Stabilization release, CAPI (Common Adaptive Platform Implementation), vendor platforms (EB corbos, Tier-2 MICROSAR Adaptive).
- **Why insufficient:** Known limitations remain; vendor implementations diverge.
- **Potential improvements:** known-limitation and specification-gap tracking per release; conformance-testing support for Adaptive implementations; upgrade-impact analysis estimating the effort of moving to a newer release.
- **Automation feasibility:** Low for spec gaps; medium for conformance testing.
- **AI applicability:** Low-Medium.
- **Human approval:** Required.
- **Evidence:** AUTOSAR AP Release Overview R24-11/R25-11; AP methodology R24-11 known limitations; Cyient whitepaper; Tier-2 (2026); SystemWeaver (2025).
- **Confidence:** High.
- **Unanswered questions:** Which known limitations block a given production application rather than being tolerable workarounds? How is the effort of upgrading to a newer Adaptive release estimated before adoption?

<a id="w2-004" name="w2-004"></a>
### W2-004 — Freedom from Interference on Adaptive: Unsolved Real-Time Safety

- **Domain:** AUTOSAR Adaptive, functional safety
- **Lifecycle stage:** Architecture / safety
- **Problem:** Classic has robust safety mechanisms (memory/timing/execution interference freedom) for ASIL-D; Adaptive struggles to achieve interference-free operation under ISO 26262 due to dynamic memory allocation (fragmentation, non-deterministic alloc time), multi-process scheduling, and shared SoC resources. SAE 2025-01-8074 (Tier-1) explicitly raises open questions on real-time problems in live projects not solved by existing safety mechanisms.
- **Scenario:** ASIL-rated function running as Adaptive application on shared HPC SoC; memory fragmentation or CPU contention from a non-safety app degrades timing; hypervisor partitioning required but adds overhead.
- **Who:** Safety engineers, platform architects.
- **Root cause:** Adaptive targets soft real-time, dynamic deployment, POSIX OS — inherently less deterministic than Classic's static, time-triggered OSEK model; safety must be retrofitted.
- **Contributing factors:** Dynamic memory allocation in C++; ASIL target historically ASIL-B (target D); multi-application resource sharing.
- **Technical limitations:** Deterministic memory allocators; resource limitation incomplete (Execution Management §7.6/7.7); hypervisor overhead.
- **Human skill:** Safety + platform co-design expertise scarce.
- **Tool limitations:** Timing analysis tools (Symtavision) can model but not eliminate.
- **Process limitations:** Safety case for dynamic systems harder; SEooC approach for hypervisors uncertain.
- **Frequency/severity:** High for safety-critical Adaptive use.
- **Time/cost impact:** Significant verification effort; potential re-certification.
- **Downstream effects:** Limits Adaptive to non-safety or ASIL-B domains; Classic retained for ASIL-D.
- **Existing solutions:** ASIL-compliant hypervisors, memory partitioning, Platform Health Management, resource limits, deterministic allocators.
- **Why insufficient:** Open real-time problems remain (SAE 2025); hypervisor certification uncertain.
- **Potential improvements:** interference-freedom analysis for shared-SoC Adaptive deployments; resource-limitation configuration checking; safety-case evidence support for deterministic allocation and scheduling under contention.
- **Automation feasibility:** Medium.
- **AI applicability:** Low (safety-critical).
- **Human approval:** Mandatory.
- **Evidence:** SAE 2025-01-8074; AUTOSAR AP Platform Design (resource limitation); Safety Overview R24-11; arxiv 2607.05227 industry study.
- **Confidence:** High.
- **Unanswered questions:** Which of the open real-time problems raised for live Adaptive projects remain unresolved by current mechanisms? What hypervisor certification path is accepted for freedom-from-interference evidence on a shared SoC?

<a id="w2-005" name="w2-005"></a>
### W2-005 — Vendor Lock-in and BSW Toolchain Interoperability

- **Domain:** Toolchain / BSW
- **Lifecycle stage:** Configuration / integration
- **Problem:** Despite AUTOSAR interoperability standard (TR_InteroperabilityOfAutosarTools), tools use proprietary exchange formats bypassing ARXML; vendor-specific module definitions; MCAL from one vendor (EB tresos) must be configured in that tool and only referenced by others; profile mismatches between producing/consuming tools. Commercial tools are licensed, expensive, and vendor-specific.
- **Scenario:** OEM uses DaVinci for system config, EB tresos for MCAL, Tier-2 for network; importing MCAL ARXML into third-party tool is "for reference purposes only"; MCAL must be configured in EB tresos. Integration friction.
- **Who:** Integrators, toolchain managers, suppliers.
- **Root cause:** Standard specifies data format but not tool behavior; vendors differentiate via proprietary features; no enforcement of interoperability profiles.
- **Contributing factors:** Proprietary extensions; vendor-specific parameters; profile mismatch; licensing.
- **Technical limitations:** ARXML schema version drift; profile compatibility.
- **Human skill:** Tool-specific expertise required.
- **Tool limitations:** Tools strong within domain but gaps between them.
- **Process limitations:** Manual data transformation between tools; no automated profile checking.
- **Frequency/severity:** Pervasive.
- **Time/cost impact:** Repeated configuration work; manual transformation.
- **Downstream effects:** Duplicate effort; late errors; supplier friction.
- **Existing solutions:** Interoperability standard, profile compatibility checker concept, ARXML.
- **Why insufficient:** Standard is advisory; vendors still diverge; profiles often mismatch.
- **Potential improvements:** automated interoperability-profile checking between producing and consuming tools; configuration-consistency checking across multi-tool import/export; automated import/transformation checks for vendor-specific formats.
- **Automation feasibility:** Medium-High (profile checker, automated import).
- **AI applicability:** Medium.
- **Human approval:** Required for toolchain changes.
- **Evidence:** AUTOSAR TR_InteroperabilityOfAutosarTools; TI MCAL integration guide (2025); AutosarToday BSW naming; Tier-2/PREEvision.
- **Confidence:** High.
- **Unanswered questions:** Do tools automatically check interoperability profiles at import, or is profile mismatch still detected manually? Which profile mismatches cause the most repeated configuration work in practice?

<a id="w2-006" name="w2-006"></a>
### W2-006 — Multicore Distribution Complexity in Classic

- **Domain:** AUTOSAR Classic OS / RTE
- **Lifecycle stage:** Development / integration
- **Problem:** Classic was designed single-core; multicore support added later via OS-Applications, IOC, master/satellite BSW pattern. Distribution is manual and non-trivial: Amdahl's law, synchronization overhead, context switching, resource contention, shared memory, legacy integration. Initial AUTOSAR multicore approach had performance issues (all BSW on one core with RPCs). Tier-2 case studies show runtime spikes in brake ECUs requiring Com stack splitting.
- **Scenario:** Multicore brake ECU has runtime spikes; engineers must split Com_MainFunctionRx into multiple functions with different periods; redistribute load; risk of incorrect scheduling.
- **Who:** BSW/performance engineers, OS configurators.
- **Root cause:** Static, partitioned scheduling (OSEK) with no dynamic task migration; coarse-grained OS-Application model; legacy single-core design assumptions.
- **Contributing factors:** No dynamic load balancing; shared resources; memory access times.
- **Technical limitations:** Fixed priority scheduling; IOC overhead; master/satellite pattern complexity.
- **Human skill:** Deep OS + timing expertise; scarce.
- **Tool limitations:** Configurators assist but optimization is manual; Tier-2 provides lock editors.
- **Process limitations:** Optimization done late, after integration; no automated distribution.
- **Frequency/severity:** High for multicore ECUs (increasing).
- **Time/cost impact:** Significant manual tuning; performance bottlenecks late.
- **Downstream effects:** Missed deadlines; safety timing violations.
- **Existing solutions:** Tier-2 RTA-CAR multicore, lock editors, master/satellite, schedule tables per core.
- **Why insufficient:** Manual; Amdahl limits; requires expert tuning.
- **Potential improvements:** automated multicore distribution and load-balancing search support; scheduling/configuration checking for OS-Applications, IOC and master/satellite patterns; earlier runtime validation before late integration.
- **Automation feasibility:** Medium — automated distribution/search is research area.
- **AI applicability:** Medium.
- **Human approval:** Required for safety timing.
- **Evidence:** Tier-2 white paper (2025); Tier-2 case studies; MDH many-core paper (2015); AUTOSAR OS SWS multicore assumptions.
- **Confidence:** High.
- **Unanswered questions:** How early in development can a multicore distribution be validated against measured runtime, rather than after integration? What evidence shows a split of periodic BSW functions preserves timing?

<a id="w2-007" name="w2-007"></a>
### W2-007 — SOME/IP Service Discovery Latency & Jitter

- **Domain:** Middleware (SOME/IP)
- **Lifecycle stage:** Network integration / communication
- **Problem:** SOME/IP-SD subscription latency depends on many factors (TTL, repetitions, multicast); worst-case can be large; Ethernet introduces jitter under congestion; UDP packet loss under heavy load; multicast may be dropped by Docker bridges/unmanaged switches; service discovery failures common in containerized/dev environments.
- **Scenario:** Camera ECU sends emergency braking command over congested Ethernet; delayed 100 ms; too late. Or service discovery fails in Docker due to multicast drop.
- **Who:** Network/middleware engineers, test engineers.
- **Root cause:** SOME/IP designed for automotive but relies on IP multicast/UDP; QoS negotiation dynamic not standardized; network-layer behavior variable.
- **Contributing factors:** Unmanaged switches; container networking; lack of TSN; clock drift.
- **Technical limitations:** No built-in real-time guarantees; QoS static (IEEE 802.1Q priorities) only; dynamic QoS negotiation missing.
- **Human skill:** Network tuning expertise.
- **Tool limitations:** Packet capture/tracing needed; CANoe assists but manual.
- **Process limitations:** Network validation late.
- **Frequency/severity:** Moderate-High.
- **Time/cost impact:** Debugging time; field issues.
- **Downstream effects:** Safety timing; ADAS misalignment.
- **Existing solutions:** TSN + SOME/IP (jitter 17.12 µs lab), CANoe CO, QoS negotiation research, hybrid CAN+Ethernet.
- **Why insufficient:** TSN deployment not universal; lab results not field; discovery failures in dev envs.
- **Potential improvements:** automated SOME/IP-SD latency and jitter measurement in network integration tests; configuration checking for multicast, switch and TSN settings; service-discovery configuration guidance for containerised development environments.
- **Automation feasibility:** Medium.
- **AI applicability:** Low-Medium.
- **Human approval:** Required for safety timing.
- **Evidence:** SAE 2015-01-0197; SOME/IP SOME/IP blog; Gengini troubleshooting; Sungkyunkwan 2025; LHPES blog.
- **Confidence:** Medium-High.
- **Unanswered questions:** Do laboratory TSN jitter results transfer to vehicle Ethernet networks under congestion? How are discovery failures in containerised or unmanaged-switch environments diagnosed and prevented?

<a id="w2-008" name="w2-008"></a>
### W2-008 — DDS Real-Time Determinism & Threading Complexity

- **Domain:** Middleware (DDS)
- **Lifecycle stage:** Network integration / communication
- **Problem:** DDS is a complex multi-threaded middleware (dispatch, listen, liveliness, GC threads) with implementation-specific queuing; achieving real-time guarantees requires careful thread scheduling; latency bounds hard to prove; DDS-to-SOME/IP bridge adds conversion overhead (µs to ms on embedded). DDS QoS rich but configuration complex; memory footprint high for low-end ECUs.
- **Scenario:** ADAS perception pipeline over DDS on Autoware.Auto; communication latencies neglected in local deadline supervision; real-time guarantees unverified.
- **Who:** Middleware engineers, ADAS developers.
- **Root cause:** DDS designed for data-centric pub/sub with rich QoS but not originally for hard real-time embedded; implementation threading dominates latency.
- **Contributing factors:** OS scheduling; garbage collection; QoS misconfiguration.
- **Technical limitations:** No standard real-time profile; thread scheduling OS-dependent; memory footprint.
- **Human skill:** DDS QoS expertise.
- **Tool limitations:** Analysis tools (ECRTS methods) academic; commercial (RTI) expensive.
- **Process limitations:** Real-time verification late.
- **Frequency/severity:** Moderate-High for ADAS/autonomous.
- **Time/cost impact:** Debugging; performance tuning.
- **Downstream effects:** Missed deadlines; safety.
- **Existing solutions:** Real-time DDS profiles, SCHED_DEADLINE, QNX adaptive partitioning, ECRTS latency bounding methods.
- **Why insufficient:** Academic methods not mainstream; config complexity.
- **Potential improvements:** DDS QoS configuration checking; real-time thread-scheduling and latency-bound analysis made usable in integration workflows; memory-footprint assessment for low-end ECUs.
- **Automation feasibility:** Medium.
- **AI applicability:** Low-Medium.
- **Human approval:** Required.
- **Evidence:** ECRTS 2023 paper; DATE 2021 paper; Mizutani 2018 comparison; MDPI bridge 2025; Tier-2 middleware article 2020.
- **Confidence:** Medium-High.
- **Unanswered questions:** Which DDS implementations or real-time profiles provide provable latency bounds on target embedded platforms? How are QoS misconfiguration and threading-related latency detected before late real-time verification?

<a id="w2-009" name="w2-009"></a>
### W2-009 — Hypervisor/Mixed-Criticality Consolidation Challenges

- **Domain:** Virtualization / hypervisors
- **Lifecycle stage:** Architecture / integration
- **Problem:** Consolidating multiple ECUs onto HPC SoCs via hypervisors introduces certification uncertainty (hypervisor as SEooC under ISO 26262), performance overhead, real-time interference, I/O virtualization timing, and shared-resource safety. Open-source hypervisors (Jailhouse) lack certification; commercial ones (QNX, EB corbos) are costly and vendor-locked. Timing analysis shows hypervisor can match AUTOSAR only "under certain circumstances."
- **Scenario:** Domain controller consolidates ASIL-B ADAS + QM infotainment on one SoC; hypervisor must isolate; certification of hypervisor unclear; I/O virtualization adds latency.
- **Who:** Platform architects, safety engineers.
- **Root cause:** Hypervisor is new software element in safety case; ISO 26262 SEooC approach requires extensive evidence; real-time virtualization is hard.
- **Contributing factors:** Mixed OS (Linux/QNX/AUTOSAR); shared peripherals; cost of certified hypervisors.
- **Technical limitations:** I/O virtualization overhead; scheduling; memory footprint; lack of certified open hypervisors.
- **Human skill:** Virtualization + safety expertise.
- **Tool limitations:** Fault injection testing frameworks academic.
- **Process limitations:** Certification path unclear.
- **Frequency/severity:** Growing with zonal/central compute.
- **Time/cost impact:** Certification cost; re-certification risk.
- **Downstream effects:** Limits consolidation; keeps ECU count high.
- **Existing solutions:** Partitioning hypervisors (Jailhouse), QNX Hypervisor, EB corbos, timing analysis tools.
- **Why insufficient:** Certification gaps; overhead; cost.
- **Potential improvements:** SEooC evidence and certification-path support for hypervisors in mixed-criticality consolidation; timing and interference analysis for I/O virtualisation; shared-resource safety analysis for consolidated SoCs.
- **Automation feasibility:** Low-Medium.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence:** SAE 2017-01-1621; arxiv 2205.12596; ACM survey 2025; Biondi 2018; HyFAR 2024.
- **Confidence:** Medium-High.
- **Unanswered questions:** What certification evidence is accepted for a hypervisor used as a safety element out of context? Under what circumstances, beyond laboratory timing studies, does virtualised timing match a non-virtualised baseline?

<a id="w2-010" name="w2-010"></a>
### W2-010 — OTA/FOTA Background Install, Safe-State Activation, Rollback Complexity

- **Domain:** Bootloader / OTA
- **Lifecycle stage:** Release / maintenance
- **Problem:** AUTOSAR FOTA requires background installation without disturbing running SW, activation only in vehicle safe-state, rollback across all affected ECUs on failure, resumption after interruption. Bootloader is out of AUTOSAR scope; bootloader upgradability conflicts with read-only security; most OEMs only OTA infotainment, not safety-critical ECUs (NHTSA 2020). Cross-ECU campaign consistency is hard.
- **Scenario:** OTA campaign updates 5 ECUs; one fails mid-install; must roll back all; activation requires vehicle safe-state (parked); bootloader must recover.
- **Who:** OTA platform engineers, safety, cybersecurity.
- **Root cause:** Bootloader outside standard; safety activation constraints; heterogeneous ECU landscape; security of update channel.
- **Contributing factors:** Battery/power constraints; connectivity; HSM availability; user responsibility shift (NHTSA).
- **Technical limitations:** No standardized bootloader; rollback coordination; safe-state definition OEM-specific.
- **Human skill:** Security + safety + systems.
- **Tool limitations:** FOTA master/target diagnostic services; progress tracking.
- **Process limitations:** Approval cycles; homologation.
- **Frequency/severity:** High for SDV/connected vehicles.
- **Time/cost impact:** Field failure risk; warranty.
- **Downstream effects:** Limits OTA scope; delays features.
- **Existing solutions:** AUTOSAR FOTA requirements, UCM (Adaptive), dual-bank flash, secure boot, HSM.
- **Why insufficient:** Bootloader not standardized; safety-critical OTA rare; complexity.
- **Potential improvements:** cross-ECU campaign consistency checking for OTA updates; rollback-coordination automation across affected ECUs; safe-state activation and interrupted-update recovery checking.
- **Automation feasibility:** Medium.
- **AI applicability:** Low-Medium (risk prediction).
- **Human approval:** Mandatory.
- **Evidence:** AUTOSAR FOTA EXP R19–R22; NHTSA cybersecurity of firmware updates (2020); Tier-2 OTA webinar; AUTOSAR UCM requirements R20/R24.
- **Confidence:** High.
- **Unanswered questions:** How standardised are bootloaders and their upgradability across the heterogeneous ECU landscape? How is coordinated rollback verified when one ECU in a campaign fails mid-install?

<a id="w2-011" name="w2-011"></a>
### W2-011 — Variant Management Complexity and Binding-Time Confusion

- **Domain:** Configuration / variants
- **Lifecycle stage:** Design / integration
- **Problem:** AUTOSAR supports variants at multiple binding times (SystemDesign, CodeGen, PreCompile, Link, PostBuild) with complex condition logic; variant explosion across vehicle lines; consistency of variant conditions across tools; postbuild variants require runtime handling. Tier-2 documents many variant configuration paths; errors surface late.
- **Scenario:** OEM has 30 vehicle variants; SWC has variant-dependent ports; RTE generation must bind variants; mismatched variant conditions cause compile/runtime errors.
- **Who:** System/config engineers, developers.
- **Root cause:** Variability is first-class but binding-time semantics are complex; tools handle subsets differently.
- **Contributing factors:** Vehicle variant explosion; manual condition management.
- **Technical limitations:** No single source of truth for variant conditions; tool-specific handling.
- **Human skill:** Variant modeling expertise.
- **Tool limitations:** Round-trip of variants lossy.
- **Process limitations:** Variant planning late.
- **Frequency/severity:** High.
- **Time/cost impact:** Rework; combinatorial testing.
- **Downstream effects:** Integration failures; test explosion.
- **Existing solutions:** Variant blocks (Simulink), system constants, postbuild conditions.
- **Why insufficient:** Tool-specific; complex; late errors.
- **Potential improvements:** single-source-of-truth management and cross-tool consistency checking for variant conditions; binding-time impact analysis across SystemDesign, CodeGen, PreCompile, Link and PostBuild; earlier detection of variant-condition mismatches.
- **Automation feasibility:** Medium-High.
- **AI applicability:** Medium.
- **Human approval:** Required for variant binding changes.
- **Evidence:** AUTOSAR RTE SWS variant handling; Tier-2 AUTOSAR variants docs; AUTOSAR ARXML serialization variability.
- **Confidence:** Medium-High.
- **Unanswered questions:** How do different tools differ in the subsets of variant binding times they handle? At which binding time do variant errors most often surface, and how is combinatorial variant testing scoped?

<a id="w2-012" name="w2-012"></a>
### W2-012 — RTE Generation Contract Phase & Consistency Validation Gaps

- **Domain:** RTE
- **Lifecycle stage:** Integration
- **Problem:** RTE generation has a contract phase (RTE contract, BSW scheduler contract, PreBuild data set) that must align across tools; inconsistent component implementations rejected at compile time but semantic errors (mapping, timing) surface later; RTE generation is ECU-specific and must be regenerated per mapping; multi-ECU composition consistency manual.
- **Scenario:** Component mapped to different ECU; RTE regenerated; timing assumptions break; contract phase mismatch between tool vendors causes generation failure.
- **Who:** Integration engineers, RTE configurators.
- **Root cause:** RTE is generated per ECU from system description; contract phase is a manual synchronization point; no continuous consistency checking.
- **Contributing factors:** Tool profile mismatches; late changes.
- **Technical limitations:** Contract phase must be repeated; no incremental regeneration standard.
- **Human skill:** RTE generation expertise.
- **Tool limitations:** Vendors' generators differ in contract handling.
- **Process limitations:** Batch generation; late error detection.
- **Frequency/severity:** Moderate-High.
- **Time/cost impact:** Regeneration cycles; debugging.
- **Downstream effects:** Integration delays.
- **Existing solutions:** RTE contract phase, rejection of invalid configs, tracing.
- **Why insufficient:** Still batch; errors late.
- **Potential improvements:** continuous RTE contract-phase consistency checking across tool vendors; regeneration-impact analysis when a component mapping changes; semantic mapping and timing validation before compile-time rejection points.
- **Automation feasibility:** High.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence:** AUTOSAR RTE SWS R21-11/R22-11/R24-11; RTE requirements R19–R24.
- **Confidence:** Medium-High.
- **Unanswered questions:** Is incremental RTE regeneration standardised, or must the contract phase always be repeated in batch? How are semantic mapping and timing errors detected before integration?

<a id="w2-013" name="w2-013"></a>
### W2-013 — Classic OS (OSEK) Scheduling Limitations

- **Domain:** AUTOSAR Classic OS
- **Lifecycle stage:** Development
- **Problem:** Classic OS is OSEK-based: fixed-priority, partitioned per core, no dynamic task migration, no dynamic scheduling, limited to core features (scheduling/sync); multimedia/telematics features (streams, file systems, GUI) are out of scope, requiring other OSs (QNX/Linux) alongside. Schedule tables provide time-triggered execution but require expert configuration; resource locking across cores not supported.
- **Scenario:** Infotainment + safety on same ECU requires AUTOSAR OS + QNX; integration of feature sets into monolithic OS not possible under AUTOSAR.
- **Who:** OS engineers, platform architects.
- **Root cause:** OSEK designed for deeply embedded, single-core, safety-critical control; scope deliberately limited; evolution constrained by backward compat.
- **Contributing factors:** Multicore added later; no dynamic scheduling; safety partitioning.
- **Technical limitations:** Fixed priority; no dynamic migration; resource algorithm not cross-core.
- **Human skill:** OSEK/AUTOSAR OS expertise.
- **Tool limitations:** Configurator-based; manual schedule table design.
- **Process limitations:** OS config treated as static.
- **Frequency/severity:** Moderate-High (increasing with consolidation).
- **Time/cost impact:** Manual tuning; integration complexity.
- **Downstream effects:** Forces hypervisor/multi-OS; complexity.
- **Existing solutions:** OSAL, schedule tables, OS-Applications, memory protection.
- **Why insufficient:** No dynamic capability; scope limits.
- **Potential improvements:** schedule-table design and checking support for Classic OS configurations; consistency checking where AUTOSAR OS coexists with other operating systems on one ECU; cross-core resource and locking analysis.
- **Automation feasibility:** Medium.
- **AI applicability:** Low-Medium.
- **Human approval:** Required.
- **Evidence:** AUTOSAR OS SWS R20-24; OS requirements R20-22; many-core paper; Tier-2 multicore paper.
- **Confidence:** High.
- **Unanswered questions:** Which feature sets routinely force a multi-OS or hypervisor design alongside Classic OS? How are schedule tables validated against the assumptions of the co-resident operating system?

<a id="w2-014" name="w2-014"></a>
### W2-014 — Adaptive Dynamic Memory Allocation Non-Determinism

- **Domain:** AUTOSAR Adaptive
- **Lifecycle stage:** Development / safety
- **Problem:** Adaptive allows dynamic memory allocation in C++; standard allocators cause fragmentation and non-deterministic alloc/dealloc times, violating real-time and safety requirements. Spec discusses deterministic allocators and limiting allocation to certain phases, but leaves implementation to vendors; MISRA C++ constraints add complexity.
- **Scenario:** Adaptive application allocates during runtime; heap fragmentation over time; latency spikes; safety case requires deterministic behavior.
- **Who:** Adaptive developers, safety engineers.
- **Root cause:** POSIX/C++ programming model inherently dynamic; safety requires determinism; tension unresolved by standard.
- **Contributing factors:** C++ exceptions/throwing constructors (spec debates); vendor allocator quality.
- **Technical limitations:** No standard deterministic allocator mandated; phase-limited allocation optional.
- **Human skill:** Memory management expertise.
- **Tool limitations:** Static analysis tools (Tier-2, QAC) can check but not solve.
- **Process limitations:** Safety analysis of dynamic allocation.
- **Frequency/severity:** Moderate-High for safety-rated Adaptive.
- **Time/cost impact:** Verification; custom allocator development.
- **Downstream effects:** Limits Adaptive safety use.
- **Existing solutions:** Deterministic allocators, phase-limited allocation, MISRA C++.
- **Why insufficient:** Optional; vendor-dependent.
- **Potential improvements:** deterministic-allocator conformance checking for safety-rated Adaptive applications; phase-limited allocation checking so runtime allocation is detected statically; long-running fragmentation and allocation-latency verification support.
- **Automation feasibility:** Low-Medium.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence:** AUTOSAR AP SWArchitecturalDecisions (R21-11/R24-11) dynamic memory section; AP Platform Design; SAE 2025-01-8074.
- **Confidence:** High.
- **Unanswered questions:** Which vendor allocators actually provide deterministic guarantees suitable for a safety case? How is heap fragmentation over vehicle lifetime measured rather than only at start-up?

<a id="w2-015" name="w2-015"></a>
### W2-015 — ARXML Round-Trip & Version-Control Friction

- **Domain:** Configuration data management
- **Lifecycle stage:** Configuration / collaboration
- **Problem:** ARXML is text-based and VCS-manageable, but different tools generate tags in different orders; meaningless diffs become massive; semantic merge conflicts; schema version mismatch breaks import; no canonical serialization mandated strongly enough. Large projects (Audi BUSNET) face data volume and performance bottlenecks.
- **Scenario:** Two engineers modify ARXML in different tools; merge produces huge diff; review impossible; integration breaks due to tag reordering.
- **Who:** All AUTOSAR engineers, integrators.
- **Root cause:** Serialization not canonicalized; tool-specific formatting; weak enforcement of interoperability profiles.
- **Contributing factors:** Large file sizes; nested references; version drift.
- **Technical limitations:** No canonical form; diff tools inadequate.
- **Human skill:** ARXML literacy.
- **Tool limitations:** Authoring tools; Git merge conflicts.
- **Process limitations:** Manual review of ARXML.
- **Frequency/severity:** Pervasive.
- **Time/cost impact:** Review overhead; integration friction.
- **Downstream effects:** Knowledge silos; errors.
- **Existing solutions:** Normalization tools; AutoSAR.io; profile checkers.
- **Why insufficient:** Not standard; tool-specific.
- **Potential improvements:** canonical ARXML serialisation and diff normalisation across tools; semantic merge and review support instead of line-based diffs; schema-version compatibility checking on import.
- **Automation feasibility:** High.
- **AI applicability:** Medium-High.
- **Human approval:** Required for merges.
- **Evidence:** autosar.io guide (2026); Audi BUSNET case (Ascendro 2024); AUTOSAR IOAT; ARXML serialization rules.
- **Confidence:** High.
- **Unanswered questions:** Do authoring tools offer a canonical serialisation that makes diffs reviewable, or is normalisation still tool-specific? How are semantic merge conflicts detected when the same file is edited in different tools?

<a id="w2-016" name="w2-016"></a>
### W2-016 — Classic-to-Adaptive Migration Requires Full Communication Redesign

- **Domain:** Migration / architecture
- **Lifecycle stage:** Architecture / development
- **Problem:** Migrating Classic applications to Adaptive is not a recompile: requires redesigning data flow from signals to services; safety partitioning on shared SoC; toolchain maturity gap; OSS evaluation for safety; upgrading to newer AP versions requires enormous effort. Most organizations keep Classic for real-time ECUs and add Adaptive for HPC/zonal controllers (hybrid).
- **Scenario:** OEM wants to move body-control logic to central compute; must rewrite communication model, revalidate safety, retrain team.
- **Who:** OEM platform teams, Tier-1s, engineering service providers.
- **Root cause:** Paradigm shift (signal→service, static→dynamic, C→C++, hard→soft real-time) with no automated migration path.
- **Contributing factors:** Legacy code volume; safety re-certification; skill gaps.
- **Technical limitations:** No automated signal-to-service conversion; hypervisor constraints.
- **Human skill:** Both Classic and Adaptive expertise rare.
- **Tool limitations:** Migration tools limited.
- **Process limitations:** Big-bang migration risky; incremental hybrid adds gateway complexity.
- **Frequency/severity:** High (ongoing).
- **Time/cost impact:** Enormous (Cyient).
- **Downstream effects:** Hybrid complexity; platform debt.
- **Existing solutions:** Hybrid architectures, gateways, unified data models, vendor migration services.
- **Why insufficient:** Manual; costly; risky.
- **Potential improvements:** signal-to-service conversion assistance and migration-impact analysis for Classic-to-Adaptive moves; incremental hybrid-migration planning instead of big-bang redesign; safety-revalidation scoping support after a communication-model change.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (code understanding, reverse engineering).
- **Human approval:** Mandatory.
- **Evidence:** Cyient whitepaper (2022); Tier-2 (2025/2026); SystemWeaver (2025).
- **Confidence:** High.
- **Unanswered questions:** Which parts of a signal-based Classic application convert cleanly to services, and which require redesign? How is safety revalidation scoped after migration to a dynamic service-oriented model?

<a id="w2-017" name="w2-017"></a>
### W2-017 — Adaptive Platform Diagnostics, Health Management & Network Management Maturity

- **Domain:** AUTOSAR Adaptive services
- **Lifecycle stage:** Development / validation
- **Problem:** Several Adaptive functional clusters have documented deficiencies: Network Management only UdpNM, no node detection, cannot be master coordinator; Execution Management resource limitation/fault tolerance incomplete; Software Cluster Integration/Packaging methodology pending; diagnostics maturity. These limit production readiness.
- **Scenario:** Adaptive ECU needs network node detection or master coordination; not available; must implement custom or use Classic gateway.
- **Who:** Adaptive developers, diagnostic engineers.
- **Root cause:** Spec prioritized core communication/execution; advanced features deferred.
- **Contributing factors:** Stabilization focus; vendor divergence.
- **Technical limitations:** Listed above.
- **Human skill:** Spec navigation.
- **Tool limitations:** Tool support for new features lags.
- **Process limitations:** Workarounds accumulate as technical debt.
- **Frequency/severity:** Moderate.
- **Time/cost impact:** Custom development; delays.
- **Downstream effects:** Platform debt; interoperability gaps.
- **Existing solutions:** Vendor extensions; R25-11 improvements.
- **Why insufficient:** Gaps remain; vendor-specific.
- **Potential improvements:** capability-gap tracking for Adaptive functional clusters per release; configuration checking for Network, Execution and Health Management settings; workaround and vendor-extension inventory to control platform debt.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** Required.
- **Evidence:** AUTOSAR AP Release Overview R24-11/R25-11 known deficiencies; AP methodology R24-11.
- **Confidence:** High.
- **Unanswered questions:** Which documented deficiencies block the target production functions, and which remain tolerable? How do vendor workarounds for the same gap differ across implementations?

<a id="w2-018" name="w2-018"></a>
### W2-018 — Safety Integrity Level Gap: Adaptive Targets ASIL-B (Target D)

- **Domain:** Functional safety
- **Lifecycle stage:** Architecture
- **Problem:** Classic supports up to ASIL-D; Adaptive historically targets ASIL-B (target D) and relies on hypervisor/OS isolation for higher ASIL. Safety-critical functions (braking, steering) remain on Classic; Adaptive use for safety is limited and requires extensive additional evidence.
- **Scenario:** OEM wants to run ASIL-D braking control on central compute HPC; cannot rely on Adaptive alone; must partition with Classic or hypervisor; complexity.
- **Who:** Safety engineers, architects.
- **Root cause:** Adaptive's dynamic, soft-real-time, multi-process model is less suited to hard safety; standard targets lower ASIL.
- **Contributing factors:** Freedom from interference unsolved; hypervisor certification gaps.
- **Technical limitations:** ASIL target; memory/timing interference.
- **Human skill:** Safety + platform.
- **Tool limitations:** Safety analysis tools.
- **Process limitations:** Safety case complexity.
- **Frequency/severity:** High for safety-critical consolidation.
- **Time/cost impact:** Keeps ECU count high; limits SDV benefits.
- **Downstream effects:** Hybrid architectures; gateway complexity.
- **Existing solutions:** Classic for ASIL-D, hypervisors, PHM, resource limits.
- **Why insufficient:** Does not close gap.
- **Potential improvements:** interference-freedom evidence support for higher-ASIL Adaptive deployments; memory and timing interference analysis on shared platforms; partitioning guidance between Classic, hypervisor and Adaptive options.
- **Automation feasibility:** Low.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence:** AP vs CP comparison (China Day 2024); Safety Overview R24-11; SAE 2025-01-8074.
- **Confidence:** High.
- **Unanswered questions:** What measurable freedom-from-interference evidence would close the gap between an ASIL-B target and higher-ASIL use? TODO(author): verify current accepted safety-case evidence expectations against primary sources.

<a id="w2-019" name="w2-019"></a>
### W2-019 — Skill/Knowledge Gaps in AUTOSAR Methodology and Tooling

- **Domain:** Human factors
- **Lifecycle stage:** All
- **Problem:** AUTOSAR Methodology and Template require deep understanding; "attachment-level" knowledge insufficient; ESOL reports >90% of CP training Q&A asks about compliance boundaries (single blog; unverified - see DATA_VERIFY.md); onboarding takes long; single-person expertise risk; communication gaps between software/hardware/system teams and OEM/Tier-1/supplier.
- **Scenario:** New engineer cannot determine how much AUTOSAR compliance is "enough"; misuse of ARXML; late errors.
- **Who:** Engineers, managers, training.
- **Root cause:** Standard complexity; lack of pragmatic guidance; tool-centric rather than methodology-centric practice ("code generator's servant").
- **Contributing factors:** Vendor training varies; documentation fragmented; rapid spec evolution.
- **Technical limitations:** N/A (human).
- **Human skill:** Core gap.
- **Tool limitations:** Tools assume expert users.
- **Process limitations:** Training not scaled; knowledge silos.
- **Frequency/severity:** Pervasive.
- **Time/cost impact:** Onboarding time; errors.
- **Downstream effects:** Quality; delays.
- **Existing solutions:** Training courses, vendor docs, methodology docs.
- **Why insufficient:** Attachment-level insufficient (ESOL); gaps persist.
- **Potential improvements:** methodology-centric guidance and standards-aware assistance for compliance-boundary questions; knowledge-graph or search support over the Methodology and Template; tooling that assumes non-expert users rather than only specialists.
- **Automation feasibility:** Medium (AI assistants, knowledge graphs).
- **AI applicability:** High (standards-aware assistants).
- **Human approval:** N/A.
- **Evidence:** ESOL blog (2025); Task.md §5; vendor training.
- **Confidence:** Medium-High.
- **Unanswered questions:** What level of AUTOSAR compliance is enough for a given project, and where is that stated pragmatically? TODO(author): verify the single-blog training-Q&A figure cited in this record before relying on it.

<a id="w2-020" name="w2-020"></a>
### W2-020 — Adaptive Application Portability vs. Vendor Implementation Divergence

- **Domain:** AUTOSAR Adaptive
- **Lifecycle stage:** Development / deployment
- **Problem:** Source-code portability (RS_AP_00111) is a stated goal, but vendor implementations differ; minimal C++ version changes (C++17 in R25-11) break older code; platform extension interfaces require review/approval; proprietary Platform Extension APIs create fragmentation; "platform debt" risk.
- **Scenario:** Adaptive app developed against one vendor's AP compiles but fails on another due to platform extension usage or C++ version; migration effort.
- **Who:** Adaptive developers, OEM platform teams.
- **Root cause:** Spec allows platform extensions; vendor differentiation; standard evolution.
- **Contributing factors:** C++ version bumps; extension interface governance.
- **Technical limitations:** No strict conformance test suite publicly enforcing portability.
- **Human skill:** Platform expertise.
- **Tool limitations:** Vendor toolchains.
- **Process limitations:** Conformance testing.
- **Frequency/severity:** Moderate.
- **Time/cost impact:** Porting effort; vendor lock-in.
- **Downstream effects:** Limits multi-sourcing.
- **Existing solutions:** Conformance testing, CAPI, platform extension review.
- **Why insufficient:** Gaps remain.
- **Potential improvements:** portability conformance checking for Adaptive applications, including platform-extension usage and C++ version; cross-vendor smoke and regression testing support; platform-extension governance and usage inventories.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence:** AUTOSAR AP general requirements R24-11; AP release overview R25-11; Tier-2 (2025); arxiv 2607.05227 (architectural rigidity, vendor coupling).
- **Confidence:** Medium.
- **Unanswered questions:** Is there a strict public conformance test suite enforcing source-code portability across implementations? How widely are proprietary platform extensions used in production Adaptive applications, and is that usage measured?

<a id="w2-021" name="w2-021"></a>
### W2-021 — AUTOSAR Foundation Dependency and Interoperability Churn

- **Domain:** AUTOSAR Foundation / CP–AP interoperability, release management
- **Lifecycle stage:** Platform selection, configuration, integration, maintenance
- **Problem:** The Foundation standard exists to enforce interoperability between Classic and Adaptive (and toward non-AUTOSAR platforms), yet each CP and AP release relies on a dedicated Foundation version. A mixed CP+AP vehicle programme therefore has to pin a compatible triple (CP release, AP release, Foundation release, plus the shared schema/internal numbering from R19-11 onward) and re-check that triple at every annual release step; a mismatch is not a single-module upgrade but a cross-platform compatibility question.
- **Scenario:** An OEM platform team adopts a newer AP release for a zonal controller while body ECUs remain on an older CP release. Integration opens the Foundation release overview and must map platform releases to schema versions and internal release numbers before any tool import, because the applicable Foundation/Schema pairing is defined in tables, not in the ECU configuration itself.
- **Who experiences:** Platform architects, release/configuration managers, integration engineers, Tier-1 suppliers delivering to multiple OEM baselines.
- **Root cause:** Three separately evolved standards (CP, AP, FO) are versioned and released as one AUTOSAR release only from R19-11; before that the platforms were released separately with paired Foundation releases, so compatibility is expressed as mapping tables rather than as a single version identifier.
- **Contributing factors:** Annual release cadence; major/minor/revision semantics differ between published and draft specification parts; precedence rules favouring protocol specifications over software specifications where they overlap complicate which document is authoritative for a given behaviour.
- **Technical limitations:** Compatibility must be established from release-overview mapping tables; the schema version does not itself encode the Foundation dependency, and post-R19-11 a single schema serves the combined release, so older mixed fleets still need explicit release-triple reasoning.
- **Human skill limitations:** Engineers must reason simultaneously about CP, AP and FO numbering schemes (platform release Ryy-mm, internal release number, schema version) and about major-vs-minor release compatibility rules.
- **Tool limitations:** TODO(author): verify whether currently used authoring/configuration tools reject or silently accept a CP/AP/FO triple that the release overview does not list as compatible.
- **Process limitations:** Release management is manual table lookup; the same lookup must be repeated per vehicle programme, per supplier and per annual upgrade.
- **Frequency/severity:** Structural — affects every mixed CP/AP programme and every annual release upgrade; severity high when a mismatched triple surfaces only at system integration.
- **Time/cost impact:** TODO(author): quantify re-validation effort per release-triple change; no programme-level figure is asserted here.
- **Downstream effects:** Late integration failures; duplicated configuration work across suppliers; deferred upgrades that widen CP/AP version skew (see [W2-002](W2_autosar_middleware.md#w2-002), [W2-020](W2_autosar_middleware.md#w2-020), [G5-003](G5_domain_deep_dive.md#g5-003)).
- **Existing solutions:** Foundation release overview dependency chapter and schema-version mapping tables; combined release from R19-11 with one schema version.
- **Why insufficient:** Tables state the pairing but do not automate checking a given project baseline against it, and they do not remove the need to re-verify tool and supplier artefacts after any one leg of the triple moves.
- **Potential improvements:** Machine-readable release-compatibility matrix consumed by configuration tools; baseline checker that flags a CP/AP/FO/schema combination not listed as compatible; upgrade-impact report per programme.
- **Automation feasibility:** High for the compatibility check itself (table-driven); medium for deriving the full re-validation scope.
- **AI applicability:** Medium — mapping-table interpretation and upgrade-impact summarisation, always with a deterministic checker underneath.
- **Human approval:** Required before adopting a new release triple on a production baseline.
- **Evidence/sources:**
  - AUTOSAR Foundation Release Overview (FO, R25-11/R26-11): Foundation's stated purpose is enforcing CP/AP interoperability; each CP/AP release relies on a dedicated Foundation version; schema/internal-number mapping tables. https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Foundation standard page (current and past releases listed). https://www.autosar.org/standards/foundation (accessed 2026-12-14).
- **Confidence:** High for the dependency/mapping structure; TODO(author) for tool-enforcement behaviour.
- **Unanswered questions:** Do authoring tools hard-fail on unsupported release triples, or only warn? What is the measured cost of one annual triple upgrade on a mixed fleet programme?

<a id="w2-022" name="w2-022"></a>
### W2-022 — CAN FD Mixed-Network Migration and CAN-TP Retiming

- **Domain:** Classic communication, CAN/CAN FD, diagnostics transport
- **Lifecycle stage:** Network design, ECU migration, flashing/diagnostics validation
- **Problem:** CAN FD raises per-frame payload (up to 64 bytes) and adds a faster data phase, but a classical-CAN controller treats an FD frame as a protocol error, so a bus cannot simply mix FD transmitters with unmodified classical nodes. On the AUTOSAR side the same migration retimes the transport layer: CAN-TP segmentation only starts above 8 bytes for classical CAN but above 64 bytes for CAN FD, single-frame length encoding widens for FD, and padding/DLC handling differs by frame type — so enabling FD changes when segmentation, flow control and padding occur for diagnostics (UDS/CanTp) even if the application payload is unchanged.
- **Scenario:** A diagnostics flashing path is moved to CAN FD to speed up downloads. Payloads that previously segmented at the classical limit now fit in one FD frame; test equipment and ECUs configured for different limits disagree on frame expectations, and any classical node left on the segment errors on FD frames unless shielding/passive modes or a full segment upgrade are used.
- **Who experiences:** Network designers, BSW configuration engineers, diagnostics/flashing engineers, Tier-1 ECU suppliers.
- **Root cause:** CAN FD is a protocol change at the data-link layer (new FDF/BRS/ESI bits, discrete DLC-to-length mapping beyond 8 bytes), while AUTOSAR maps frame format into interface/transport configuration per PDU; the two changes (wire format and TP segmentation threshold) must be configured consistently on every node.
- **Contributing factors:** Per-PDU FD-vs-classical assignment in interface configuration; discrete valid FD payload lengths requiring padding to the next valid DLC; addressing-format and padding-activation options in CanTp configuration; coexistence workarounds (FD-passive transceiver behaviour, FD-shielding transceivers) that exist only for bounded use cases.
- **Technical limitations:** Classical nodes cannot receive FD frames; FD payload lengths are a discrete set, so arbitrary lengths need padding; functional-addressed segmented transfer is restricted to single frames in CanTp; TP timing parameters (flow control, block sizes) interact with the new frame sizes.
- **Human skill limitations:** Engineers must jointly understand CAN FD framing, interface-level FD flags, and TP segmentation/flow-control/padding rules — three layers that are usually configured by different teams.
- **Tool limitations:** TODO(author): verify how consistently network-design and BSW configurators propagate a frame-format change into CanTp segmentation/padding settings, and whether mismatches are caught at configuration time.
- **Process limitations:** Migration is typically planned per segment/ECU, but the error behaviour of remaining classical nodes makes partial migration a network-level decision, not an ECU-level one.
- **Frequency/severity:** High wherever CAN FD is introduced on a bus that still carries classical nodes, and wherever diagnostics/flashing moves to FD; severity high for flashing correctness.
- **Time/cost impact:** TODO(author): quantify segment-upgrade vs shielding-transceiver cost per network; no figure asserted here. See also reprogramming-throughput trade-offs in [W6-022](W6_bootloader_flash.md#w6-022).
- **Downstream effects:** Bus-error storms on mixed segments; changed diagnostic timing and test-equipment expectations; gateway/TP reconfiguration (see [W2-025](W2_autosar_middleware.md#w2-025), [W2-026](W2_autosar_middleware.md#w2-026); middleware timing context in [G5-001](G5_domain_deep_dive.md#g5-001)).
- **Existing solutions:** Per-PDU configurable classical/FD frame assignment at the CAN interface; CanTp support for both frame types with distinct segmentation thresholds and padding modes; FD-capable controllers that can still send/receive classical frames; bounded coexistence mechanisms in transceivers (vendor claim (Tier-1) for shielding/passive behaviour).
- **Why insufficient:** The stack supports FD once configured, but nothing in the standard configuration flow guarantees that every node on a segment, every tester, and every TP setting was migrated together; coexistence mechanisms are mode-restricted or hardware-specific.
- **Potential improvements:** Segment-level coexistence checker (nodes × frame formats × TP thresholds × tester capability); automated CanTp retiming when a PDU's frame format flips; flashing-path regression tests across the 8/64-byte boundaries.
- **Automation feasibility:** High for configuration consistency checking; medium for predicting bus-level error behaviour of unmodified classical nodes.
- **AI applicability:** Medium — change-impact analysis across network, interface and TP configuration; deterministic protocol checkers remain primary.
- **Human approval:** Required for frame-format changes on production segments and for flashing-path changes.
- **Evidence/sources:**
  - AUTOSAR Specification of CAN Transport Layer (CP R25-11): CanTp segments I-PDUs above 8 bytes, or above 64 bytes with CAN FD; FD frame format and padding/DLC rules; ISO 15765 basis. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANTransportLayer.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of CAN Interface (CP): FD payload/bit-rate support is controller- and configuration-dependent, per PDU. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANInterface.pdf (accessed 2026-12-14, paraphrased).
  - Vendor claim (Tier-1), CAN FD hybrid-network white paper/proceedings: classical controllers report FD frames as errors, mandating separation or shielding/passive transceiver measures. https://www.can-cia.org/fileadmin/cia/documents/proceedings/2015_adamson.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High for AUTOSAR-side behaviour; Medium for coexistence-mechanism generality (vendor-bounded).
- **Unanswered questions:** Which coexistence mechanism, if any, is qualified for general driving operation rather than flashing-only modes? How do tester tools handle the shifted segmentation thresholds in practice?

<a id="w2-023" name="w2-023"></a>
### W2-023 — FlexRay Legacy Schedule/NM Burden and the Ethernet/TSN Replacement Path

- **Domain:** Classic communication, FlexRay, Ethernet/TSN migration
- **Lifecycle stage:** Network design, legacy maintenance, architecture migration
- **Problem:** FlexRay communication is scheduled at system-configuration time — even nominally event-driven data must be placed in static or dynamic slots in advance — and the FlexRay interface executes a per-cluster job list synchronised to FlexRay global time. Network management adds its own scheduling debt: FrNm coordinates sleep/wake by periodic NM-Vote/NM-Data messages whose placement (combined vs separate PDUs, static vs dynamic segment, one vs both channels) has multiple configurable alternatives. Replacing FlexRay with Ethernet/TSN does not remove determinism work; it moves it into TSN features, time synchronisation and stream/schedule configuration, several of which AUTOSAR explicitly does not support.
- **Scenario:** A legacy chassis/safety network on FlexRay is migrated to an Ethernet backbone. The static/dynamic slot plan, frame-construction plans (PDU packing, update bits) and FrNm vote/data placement must all be re-expressed as Ethernet streams, VLAN/priority and TSN shaping/synchronisation settings — and any feature the AUTOSAR TSN profile excludes (for example time-aware shaping) needs a project-specific workaround.
- **Who experiences:** Network architects, FlexRay/Ethernet configuration engineers, Tier-1 suppliers maintaining legacy buses, OEM platform teams planning backbone migration.
- **Root cause:** FlexRay's time-triggered design puts the communication schedule into configuration data; AUTOSAR mirrors that with job lists, frame-triggering and NM schedule alternatives. TSN determinism on Ethernet is likewise configuration-heavy (synchronisation, shaping, filtering, scheduling), so migration trades one configured schedule for another rather than eliminating scheduling.
- **Contributing factors:** Per-cluster independent schedules and main-function periods; PDU packing into frames with update bits; seven enumerated FrNm PDU-placement alternatives; AUTOSAR TSN profile exclusions (time-aware shapers, active stream identification, frame replication not supported; VLAN-aware switches assumed).
- **Technical limitations:** No spontaneous event-driven transmission on FlexRay; dynamic-segment send timing is not anticipatable from a single ECU's view; Ethernet/TSN replacement inherits switch-profile assumptions and unsupported-feature gaps.
- **Human skill limitations:** Scarce combined FlexRay-schedule + TSN-configuration expertise; legacy knowledge concentrated in few engineers.
- **Tool limitations:** TODO(author): verify whether current network tools can round-trip a FlexRay slot plan into an equivalent TSN/Ethernet stream configuration with equivalence checking.
- **Process limitations:** Schedule changes are system-configuration changes with vehicle-wide impact, so iteration is slow and late-binding experimentation is limited.
- **Frequency/severity:** Moderate and declining with new architectures, but severity high on affected legacy networks (safety/chassis domains).
- **Time/cost impact:** TODO(author): quantify per-network migration and re-validation effort; no figure asserted here.
- **Downstream effects:** Migration stalls or hybrid FlexRay+Ethernet gateways persist; determinism regressions if TSN configuration does not reproduce the old slot guarantees (see [W2-017](W2_autosar_middleware.md#w2-017), [G5-002](G5_domain_deep_dive.md#g5-002)).
- **Existing solutions:** FlexRay interface/driver/NM specifications with explicit job-list and schedule alternatives; AUTOSAR Ethernet stack; AUTOSAR TSN explanation and time-synchronisation-over-Ethernet specifications; IEEE 1722 transport for time-sensitive streams and encapsulated bus frames.
- **Why insufficient:** The standards describe both worlds but provide no automated equivalence-migration path, and the AUTOSAR TSN profile excludes some features a like-for-like FlexRay replacement would want.
- **Potential improvements:** Slot-plan-to-stream-plan migration tooling with determinism equivalence reports; explicit unsupported-feature gap reports; phased hybrid-operation tooling.
- **Automation feasibility:** Medium — schedule translation is mechanical once equivalence criteria are defined; proving behavioural equivalence is harder.
- **AI applicability:** Low-Medium — migration assistance and gap analysis; determinism claims still need formal/tool checking.
- **Human approval:** Required for communication-schedule changes on safety-relevant networks.
- **Evidence/sources:**
  - AUTOSAR Specification of FlexRay Interface (CP R25-11): time-driven scheduling at configuration time, per-cluster job lists synchronised to global time, PDU packing/update bits. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FlexRayInterface.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of FlexRay Network Management (CP R25-11): decentralised vote-based coordination, synchronisation to repetition cycles, passive-node option. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FlexRayNetworkManagement.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Explanation of Time Sensitive Network Features (FO R25-11): TSN as deterministic-Ethernet enabler; explicit unsupported-feature list. https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High for FlexRay schedulability burden and TSN-profile exclusions; TODO(author) for migration-tooling maturity.
- **Unanswered questions:** Which TSN features are actually deployed in current vehicle Ethernet backbones, and which FlexRay guarantees have no AUTOSAR-TSN equivalent today?

<a id="w2-024" name="w2-024"></a>
### W2-024 — Network Management (CanNm/FrNm/LinNm/UdpNm) and Partial Networking Coordination Failure

- **Domain:** Classic communication, network/energy management
- **Lifecycle stage:** System design, configuration, validation, field operation
- **Problem:** Sleep/wake coordination is decentralised: each bus-specific NM module (CAN, FlexRay, LIN, UDP/Ethernet) runs its own state machine (repeat-message, normal-operation, ready-sleep, synchronise/bus-sleep variants) above a generic NM interface to Communication Management, and nodes infer "someone still needs the bus" from periodic NM PDUs/Votes. Partial networking extends this with per-cluster requested-partial-network information inside NM PDUs. Mis-coordinated variants of this logic produce vehicle-level failure classes — nodes sleeping while a peer still needs communication, or never sleeping (battery drain) — and the failure only appears when the whole cluster's configuration is considered together.
- **Scenario:** A gateway-coordinated shutdown across multiple connected subnetworks, or a partial-network wake for one function cluster, leaves some ECUs in ready-sleep while others keep voting to stay awake; the vehicle either fails to sleep or drops a requested partial network. Adaptive-side NM compounds this: AP network management has historically been limited (UdpNM-oriented, no node detection/master coordination in earlier releases).
- **Who experiences:** Network/energy-management designers, gateway and Communication Management configurators, validation engineers, field-quality teams.
- **Root cause:** Decentralised consensus by periodic messages with per-bus state machines, timers and repetition cycles; correctness depends on cluster-wide agreement of votes, timeouts, passive/active roles and partial-network mappings, each configured per ECU.
- **Contributing factors:** Multiple NM variants with different PDU contents (control bit vector, user data, partial-network information); coordinator/passive options; gateway shutdown coordination across subnetworks; CP/AP NM capability asymmetry.
- **Technical limitations:** A node only sees received/transmitted NM messages — there is no global view; sleep entry waits out configured repetition cycles after the last positive vote by design; passive nodes follow consensus but cannot influence it.
- **Human skill limitations:** Requires simultaneous reasoning over several bus-specific NM state machines plus gateway coordination; errors are configuration-state errors, not code errors.
- **Tool limitations:** TODO(author): verify whether NM configurators perform cluster-wide consistency checks (vote placement, timeout agreement, partial-network mapping) or only per-ECU schema validation.
- **Process limitations:** Sleep/wake validation typically happens late, on vehicle-HIL or fleet vehicles, where reproducing a specific vote/timeout constellation is tedious.
- **Frequency/severity:** TODO(author): no field-failure rate asserted; severity high per incident (no-sleep battery drain, missed wake, dropped partial network).
- **Time/cost impact:** TODO(author): quantify debug time per sleep/wake incident; historically such issues surface as intermittent fleet complaints, which are expensive to reproduce.
- **Downstream effects:** Battery drain/warranty exposure; functions unreachable after partial wake; gateway workarounds that keep subnetworks awake (see [W2-017](W2_autosar_middleware.md#w2-017); mixed-criticality power context in [W7-019](W7_asil_mixed_criticality_multicore.md#w7-019)).
- **Existing solutions:** Bus-specific NM specifications (CanNm, FrNm, LinNm, UdpNm) over a generic NM interface; partial-networking extensions (PNI bit, cluster filtering/aggregation, coordinator support); immediate NM-PDU transmission and car-wakeup support in CAN NM; coordinated shutdown across gateways.
- **Why insufficient:** Each module is specified correctly in isolation, but the standard does not provide a cluster-level configuration proof; correctness emerges (or fails) from the combination.
- **Potential improvements:** Cluster-wide NM configuration checker (vote/timeout/role/partial-network agreement); sleep/wake scenario simulation before vehicle tests; AP/CP NM capability-matrix guidance.
- **Automation feasibility:** High for static cluster-consistency checking; medium for timing-accurate sleep/wake simulation.
- **AI applicability:** Medium — incident-pattern analysis over bus traces; state-machine consistency itself is better handled by deterministic checkers.
- **Human approval:** Required for NM timer/role/partial-network changes on production baselines.
- **Evidence/sources:**
  - AUTOSAR Specification of CAN Network Management (CP R25-11): partial-networking support, car wakeup, immediate NM-PDU transmission, coordinated multi-gateway shutdown (change history and functional chapters). https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of FlexRay Network Management (CP R25-11): decentralised vote-based algorithm, repetition-cycle synchronisation, passive mode. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FlexRayNetworkManagement.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of the AUTOSAR Network Management Protocol (FO): common NM protocol requirements incl. partial-networking requirements traced to bus-specific modules. https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_NetworkManagementProtocol.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High for mechanism and failure class; TODO(author) for prevalence and tool-checking coverage.
- **Unanswered questions:** How often are sleep/wake field issues traced to NM configuration vs hardware wake sources? Do tools offer cluster-wide NM verification today?

<a id="w2-025" name="w2-025"></a>
### W2-025 — Classic Communication Stack Integration (Com/PduR/Interfaces/Ethernet Stack/IpduM)

- **Domain:** Classic communication stack, BSW integration
- **Lifecycle stage:** BSW configuration, integration, validation
- **Problem:** Every Classic ECU instantiates a layered stack — Com signals/I-PDUs, PDU Router routing, interface modules (CanIf/EthIf/LinIf/FrIf via the L-SDU router), transport-protocol modules, and on Ethernet TcpIp/SoAd/service-discovery (Sd) with IpduM multiplexing beside PduR — where each layer carries its own per-ECU generated types, I-PDU/L-PDU/N-PDU identifiers and routing tables. The two routing personalities differ fundamentally: the communication-interface path forwards whole I-PDUs without modification or payload-dependent decisions, while the transport path buffers, segments and flow-controls. Integration errors (wrong ID mapping, TP-vs-interface path chosen for a PDU, fan-out/fan-in side effects on update bits and confirmations) therefore live between layers, not inside any one module.
- **Scenario:** A signal must reach a diagnostics consumer, an interface destination and a gatewayed segment simultaneously. PduR fans the I-PDU out with per-destination ID conversion; Com's update bits and deadline monitoring now refer to the last confirmation only, and a PDU routed over a TP module instead of an interface module silently changes buffering, segmentation and confirmation semantics.
- **Who experiences:** BSW integrators, communication-stack configurators, gateway developers, Tier-1 suppliers.
- **Root cause:** Static, configuration-defined routing: PduR routes strictly by configured I-PDU identifiers between fixed upper/lower module pairs, performs no signal extraction, integrity checking or payload-dependent routing, and explicitly does not support TP↔interface cross-routing or rate conversion (the latter delegated to upper layers such as Com). Each layer's identifiers are meaningful only within that layer's configuration.
- **Contributing factors:** Mandatory per-ECU PduR instance; fan-out (1:n) and fan-in (n:1) buffering strategies with different confirmation behaviour; IpduM combining static/dynamic parts into multiplexed PDUs with trigger-mode subtleties; Ethernet side adding socket/TLS/service-discovery configuration above EthIf.
- **Technical limitations:** No payload-dependent routing; no PDU modification in PduR; update bits/sequence counters break under fan-in/fan-out; minimum-delay guarantees for multiplexed PDUs depend on IpduM trigger mode; Ethernet discovery behaviour is additional dynamic state above the otherwise static stack.
- **Human skill limitations:** Stack-wide data-path tracing (Com → PduR → IpduM/TP → interface → driver, and back via confirmations) must be done by hand across several generated configurations.
- **Tool limitations:** TODO(author): verify whether integrator tools present one end-to-end data path or force layer-by-layer inspection across separate configuration domains.
- **Process limitations:** Per-ECU generation means the same logical communication is re-verified per ECU; cross-ECU consistency is a system-configuration exercise.
- **Frequency/severity:** Pervasive — every Classic ECU; severity high when path-choice or fan-out semantics silently change signal behaviour.
- **Time/cost impact:** TODO(author): quantify integration/debug effort attributable to cross-layer routing errors; no figure asserted here.
- **Downstream effects:** Gateway timing/atomicity problems (see [W2-002](W2_autosar_middleware.md#w2-002), [W7-023](W7_asil_mixed_criticality_multicore.md#w7-023)); discovery-latency surprises on Ethernet paths (see [W2-007](W2_autosar_middleware.md#w2-007)); RTE contract interactions (see [W2-012](W2_autosar_middleware.md#w2-012)); signal↔service correctness (see [G5-001](G5_domain_deep_dive.md#g5-001), [G5-004](G5_domain_deep_dive.md#g5-004)).
- **Existing solutions:** PduR routing tables with I-PDU-ID conversion per layer; separate communication-interface and transport-protocol routing concepts with explicit buffering strategies; IpduM for multiplexed and container PDUs; Ethernet requirements set covering TcpIp, SoAd, EthIf, Sd, DoIP and UdpNm as a defined module family.
- **Why insufficient:** The mechanisms are individually specified, but path semantics (confirmation aggregation, update-bit loss, TP bridging limits) are emergent properties of the combination and are easy to misread from any single module's specification.
- **Potential improvements:** End-to-end data-path visualisation with per-hop ID/buffer/confirmation semantics; static checker for TP-vs-interface path choices and fan-out/fan-in side effects; golden-path regression configurations per ECU family.
- **Automation feasibility:** High for static path/ID consistency checking; medium for timing-accurate behaviour prediction.
- **AI applicability:** Medium — data-path explanation and change-impact analysis over generated configurations.
- **Human approval:** Required for routing-path and gateway-semantics changes on production baselines.
- **Evidence/sources:**
  - AUTOSAR Specification of PDU Router (CP R25-11/R26-11): central routing role, I-PDU-ID conversion, interface-vs-TP paths, fan-out/fan-in limitations, no-payload-routing/no-cross-routing constraints. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_PDURouter.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Requirements on Ethernet Support in AUTOSAR (CP): TcpIp, SoAd, DoIP, EthIf, Eth, UdpNm, Sd module family. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_RS_Ethernet.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of I-PDU Multiplexer (CP): static/dynamic part combination, selector field, trigger modes, optional direct-Com optimisation. https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_IPDUMultiplexer.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High.
- **Unanswered questions:** How much production integration debug time is attributable to cross-layer path semantics vs simple ID mistakes? Do tools visualise end-to-end paths today?

<a id="w2-026" name="w2-026"></a>
### W2-026 — Diagnostic Stack (Dcm/Dem/FiM, UDS) and DoIP Routing-Activation Security

- **Domain:** Classic diagnostics, DoIP/Ethernet diagnostics, cybersecurity
- **Lifecycle stage:** Design, configuration, production/service diagnostics, security validation
- **Problem:** The diagnostic stack separates concerns across Dcm (UDS services, sessions/security states), Dem (event/fault memory), FiM (function inhibition from Dem events via FIDs and masks), and — on IP — the DoIP module that must only route diagnostics after routing activation. Reachability is not authorisation: a tester can discover a DoIP entity and open a TCP connection, but diagnostic routing activates only after source-address, activation-type, optional authentication/confirmation and (where configured) TLS checks pass — configurations that can legitimately leave TLS off, because ISO 13400-2:2025 lists TLS as an optional feature with secured and unsecured sessions both specified.
- **Scenario:** A workshop or end-of-line tester connects over Ethernet, requests routing activation with a plausible source address, and is rejected (or worse, accepted) depending on per-tester/per-activation-type configuration, secure-socket requirements and authentication callbacks. Meanwhile Dem event status changes must propagate to FiM so inhibited functions actually stop — a second, independent configuration chain that fails silently if masks/FIDs are mismatched.
- **Who experiences:** Diagnostic engineers, cybersecurity engineers, production/service tooling owners, OEM/Tier-1 diagnostic configurators.
- **Root cause:** Layered authorisation: DoIP activation checks (known source address, socket capacity/alive checks, activation type, optional authentication and confirmation callbacks, security-required flags per connection and per activation) sit in front of Dcm routing, while Dem→FiM inhibition is a separate trigger/polling mechanism with its own notify-on-change configuration.
- **Contributing factors:** TLS required-ness is configurable per TCP connection and per routing activation, with a runtime API to allow/disallow non-TLS connections; failed activations generate IDS security events only when security-event reporting is enabled and the event exists; UDS access additionally depends on Dcm session/security state.
- **Technical limitations:** Unsecured DoIP sessions remain conformant where configured; routing-active state is per socket connection; authentication/confirmation are callback-based (project-specific behaviour); FiM inhibition depends on calibrated masks matching Dem monitor/component status semantics.
- **Human skill limitations:** Engineers must reason about three independent gates (DoIP activation, TLS, UDS security access) plus the Dem→FiM inhibition chain; misconfiguration presents as "tester cannot connect" or "function not inhibited" with many possible causes.
- **Tool limitations:** TODO(author): verify tester-tool support for secured vs unsecured DoIP sessions and for surfacing routing-activation rejection reasons in production environments.
- **Process limitations:** Diagnostic security configuration is often finalised late (production/service tooling), after network and ECU baselines are frozen.
- **Frequency/severity:** Pervasive (every DoIP-equipped vehicle); severity high for security exposure and for production/service diagnostability.
- **Time/cost impact:** TODO(author): quantify end-of-line/service diagnostic failure costs attributable to activation misconfiguration; no figure asserted here. Throughput context: [W6-022](W6_bootloader_flash.md#w6-022).
- **Downstream effects:** Unauthorised diagnostic reachability if unsecured activations are broadly configured; dead testers/stations if checks are over-tightened; inhibited functions not actually inhibited (safety-relevant); security-event blind spots (see [W2-017](W2_autosar_middleware.md#w2-017), [W2-028](W2_autosar_middleware.md#w2-028)).
- **Existing solutions:** DoIP routing-activation handler with defined response codes and security events for failed/successful activation; per-connection and per-activation security-required flags; authentication/confirmation callbacks; optional TLS support in TcpIp aligned to ISO 13400-2; Dcm session/security-state management; Dem→FiM trigger-on-status-change and FID permission APIs.
- **Why insufficient:** All gates are configurable, including permissive ones; enabling security-event reporting and requiring TLS/authentication are project decisions, so two conformant configurations can have very different security postures with no default warning.
- **Potential improvements:** Diagnostic-security profile checker (activation × TLS × UDS security × tester inventory); mandatory-reporting profiles for activation failures; Dem→FiM inhibition-coverage audit (every safety-relevant event reaches its FIDs).
- **Automation feasibility:** High for configuration/profile checking; medium for tester-interoperability verification.
- **AI applicability:** Medium — rejection-reason triage over activation traces; authorisation decisions themselves must stay deterministic and reviewable.
- **Human approval:** Mandatory for diagnostic-security configuration changes.
- **Evidence/sources:**
  - ISO 13400-2:2025 (ISO): secured and unsecured diagnostic communication both specified; TLS listed among optional features. https://www.iso.org/standard/13400-2 (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Diagnostic over IP (CP R25-11): routing-activation handler, security-required flags, authentication/confirmation callbacks, activation security events to IdsM, non-TLS allowance API. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Diagnostic Communication Manager (CP R25-11): common UDS API, session/security-state management. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Function Inhibition Manager (CP R24-11) and Diagnostic Event Manager (CP R25-11): FID/mask inhibition model, Dem monitor-status triggers to FiM. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High for activation/TLS-optionality structure; TODO(author) for field misconfiguration prevalence.
- **Unanswered questions:** What fraction of production DoIP deployments require TLS, and how are activation-failure security events typically wired (or not) into fleet monitoring?

<a id="w2-027" name="w2-027"></a>
### W2-027 — Memory Stack (NvM/Fee/Ea/MemIf/MemAcc) and AP Persistency Recovery

- **Domain:** Classic memory services, Adaptive persistency
- **Lifecycle stage:** Design, configuration, shutdown/flashing, field recovery
- **Problem:** Non-volatile storage correctness depends on a queueing/recovery discipline spread across layers: NvM accepts asynchronous single/multi-block jobs (ReadAll/WriteAll at shutdown), serialises them through MemIf to Fee (flash emulation) or Ea (EEPROM abstraction), and relies on block-type mechanisms (native/redundant/dataset, CRCs, administrative blocks) to survive interrupted writes and power loss. The newer MemAcc splits the old Fls/Eep drivers into a technology-agnostic address-based access layer plus per-device Mem drivers, adding job coordination across upper layers (Fee/Ea/bulk-data/update clients) and cores. AP Persistency re-implements the same problem as key-value/file storages with update strategies, sync/recover APIs and redundancy — so "where does my data survive?" has two different AUTOSAR answers depending on platform.
- **Scenario:** Power is lost mid-WriteAll during ECU shutdown. The configuration-ID block must be written last, redundant blocks must be recoverable from their intact twin, retries must be bounded, and a lost-redundancy event must reach Dem — all configured per block. On the AP side, a software update changes a key-value storage's manifest and the update strategy (keep/overwrite/delete) decides whether application data survives, is replaced, or is silently kept stale.
- **Who experiences:** BSW memory configurators, bootloader/update engineers, AP application developers, field-quality teams.
- **Root cause:** Asynchronous job models (`GetJobResult`-style polling/callbacks) layered over devices with erase/program constraints and no atomic multi-block write; safety comes from per-block management-type choice, CRC/redundancy configuration and shutdown sequencing, not from the device.
- **Contributing factors:** Ea accepts only one job at a time (queueing is NvM's job); MemAcc forbids concurrent memory-mapped access during programming-mode accesses and requires application-level coordination; MemAcc/Mem replaces Fls/Eep going forward, creating a migration seam; Persistency read/write access modes are manifest-declared with documented unenforced cases.
- **Technical limitations:** Theoretical addressing limits (65536 blocks × 64 KiB per block in CP schemes); NAND/bad-block devices out of MemAcc scope; file-based access not a MemAcc concern; Persistency rollback does not support downgrade to previous versions (per requirements); recovery granularity is configuration-defined.
- **Human skill limitations:** Block-type, CRC, write-protection and retry configuration must be chosen per data item with shutdown/power-loss failure modes in mind — subtle, rarely exercised until a field incident.
- **Tool limitations:** TODO(author): verify whether memory configurators simulate interrupted-write/power-loss sequences or only validate static consistency.
- **Process limitations:** Shutdown-path testing (WriteAll completion under voltage drop) is typically late-stage; AP manifest-update-strategy review is a design-time activity easy to overlook.
- **Frequency/severity:** Pervasive (every ECU with NVM needs); severity high per incident (data loss, layout mismatch, failed update, loss-of-redundancy escalation).
- **Time/cost impact:** TODO(author): quantify field incidents and debug cost attributable to NVM/Persistency configuration; no figure asserted here.
- **Downstream effects:** Corrupted calibration/configuration data; ECUs failing to start after update; silent stale data after AP updates; Dem error storms at shutdown (see [W6-017](W6_bootloader_flash.md#w6-017); MCAL-driver burden in [G1-020](G1_semiconductor_hardware.md#g1-020), [G1-021](G1_semiconductor_hardware.md#g1-021)).
- **Existing solutions:** NvM redundant/dataset block types with CRC and bounded write retries, deferred WriteAll behind single-block queues, last-write of layout-ID block; MemIf multiplexing of Fee/Ea devices; MemAcc job management, address-area prioritisation and cross-device address virtualisation; AP Persistency key-value/file storages with sync-to-storage, recovery/reset APIs, quota monitoring and manifest update strategies.
- **Why insufficient:** Mechanisms exist per layer, but correct end-to-end behaviour (block type × CRC × retry × shutdown call × manifest strategy) is a configuration proof the standards do not generate automatically, and CP/AP answers diverge.
- **Potential improvements:** Interrupted-write fault-injection harness per block/storage; configuration linter tying block management type to data criticality; AP update-strategy diff review in update pipelines.
- **Automation feasibility:** High for configuration linting and fault-injection test generation; medium for proving shutdown timing under all voltage profiles.
- **AI applicability:** Low-Medium — incident triage and configuration review support; recovery semantics need deterministic verification.
- **Human approval:** Required for block-management, CRC/retry and Persistency update-strategy changes.
- **Evidence/sources:**
  - AUTOSAR Specification of NVRAM Manager (CP R25-11): async jobs, WriteAll deferral and last-write rule, redundant-block recovery, error recovery on read/write. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Memory Access (CP R25-11): MemAcc/Mem split superseding Fls/Eep, job coordination/prioritisation, memory-mapped-access limitation. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_MemoryAccess.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Persistency (AP R24-11) and Requirements on Persistency (AP R25-11): key-value/file storages, update strategies, recovery, no-downgrade rollback. https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Persistency.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High.
- **Unanswered questions:** Are interrupted-write sequences routinely fault-injection tested? How is the Fls/Eep → Mem migration sequenced in current programmes?

<a id="w2-028" name="w2-028"></a>
### W2-028 — Security Stack Gaps (SecOC/KeyM/Crypto/IdsM): What SecOC Cannot Protect

- **Domain:** Classic/Adaptive security, in-vehicle communication security
- **Lifecycle stage:** Architecture, configuration, security validation, operations
- **Problem:** SecOC authenticates PDUs with a MAC and freshness value, but by design it provides authenticity/integrity without confidentiality, and it cannot protect SOME/IP service discovery traffic (and, for SOME/IP, the message ID is stripped before SecOC runs). Freshness explicitly depends on an OEM-specific Freshness Value Manager outside the SecOC module, key management granularity is a project trade-off (global/per-vehicle/per-PDU keys), and truncated MACs on short frames need careful analysis. The result is a standardised core surrounded by project-specific security engineering that is easy to under-scope.
- **Scenario:** A programme "turns on SecOC" for Ethernet service traffic and discovers discovery messages remain unauthenticated, payloads remain readable, freshness counters desynchronise across gateways (on-the-fly gatewaying unsupported), and the freshness manager — the component that makes replay protection real — is an OEM-specific design task that was never resourced.
- **Who experiences:** Cybersecurity architects, communication-stack configurators, Tier-1 suppliers, OEM security teams.
- **Root cause:** SecOC is specified at PDU level above transport, optimised for low-bandwidth buses; discovery protocols, confidentiality, freshness distribution and key lifecycle are deliberately out of its scope and delegated to KeyM/Crypto, TLS where applicable, and OEM-specific freshness management.
- **Contributing factors:** SOME/IP-SD unprotectability (also true for TLS, which is not broadcastable); whole-message-only protection for segmented SOME/IP-TP; separate authentic/crypto PDU splits unavailable for SOME/IP network binding; security events (MAC-verification failure, freshness-not-OK) only exist when reporting is enabled.
- **Technical limitations:** No encryption by design (AEAD confidentiality is a newer protocol-specification option with payload-size costs); MAC truncation below recommended lengths weakens forgery resistance without analysis; per-PDU keys imply large key storage; freshness failure events cannot be made more concrete without OEM freshness design.
- **Human skill limitations:** Requires combined protocol, cryptography and vehicle-architecture expertise; truncation and key-granularity decisions are security-engineering judgements, not configuration defaults.
- **Tool limitations:** TODO(author): verify whether SecOC configurators flag unprotected discovery paths, missing freshness managers, or aggressive truncations automatically.
- **Process limitations:** Security concept work (freshness, keys, event handling in IdsM/SOC processes) runs parallel to communication configuration and is frequently reconciled late.
- **Frequency/severity:** Pervasive wherever SecOC is deployed; severity high (replay/spoofing exposure, false assurance from partial protection).
- **Time/cost impact:** TODO(author): quantify freshness-manager and key-lifecycle engineering effort; no figure asserted here.
- **Downstream effects:** Unauthenticated service discovery undermines service-based trust (see [W2-007](W2_autosar_middleware.md#w2-007)); end-to-end protection expectations shift entirely to profiles such as E2E (see [W7-013](W7_asil_mixed_criticality_multicore.md#w7-013)); security-event pipelines in IdsM receive only what modules were configured to report (see [W2-026](W2_autosar_middleware.md#w2-026)).
- **Existing solutions:** SecOC protocol/SWS with freshness counters/timestamps and optional AEAD confidentiality in the protocol specification; KeyM/Crypto stack (CP) and crypto functional cluster (AP) for key material; IdsM security-event reporting for MAC/freshness failures; TLS for suitable point-to-point paths.
- **Why insufficient:** The standardised pieces authenticate PDUs but do not cover discovery, confidentiality (by design), freshness distribution, or key-lifecycle operations — each needing explicit project design that the configuration formats do not force.
- **Potential improvements:** Protection-coverage matrix per programme (traffic class × mechanism × freshness source × key granularity) reviewed at architecture gates; configurator warnings for truncations/discovery gaps/unreported events; freshness-manager design pattern catalogue.
- **Automation feasibility:** Medium for coverage-matrix generation and config linting; low for freshness/key-lifecycle design itself.
- **AI applicability:** Low — security-relevant design decisions require accountable expert review; AI limited to inventory/completeness checks.
- **Human approval:** Mandatory for SecOC profile, truncation, freshness and key-granularity decisions.
- **Evidence/sources:**
  - AUTOSAR Explanation of Security Overview (FO R25-11): SecOC constraints (SOME/IP-SD cannot be protected), no-encryption-by-design, OEM-specific freshness manager required, MAC-truncation caution, key-granularity trade-offs. https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Secure Onboard Communication (CP R25-11): freshness from external Freshness Manager, SOME/IP-TP whole-message limitation, security events to IdsM. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Secure Onboard Communication Protocol (FO R26-11): AP/CP SOME/IP limitations, optional AEAD confidentiality. https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High.
- **Unanswered questions:** How do current programmes actually implement freshness management and key rotation, and how often is discovery traffic protected by compensating network controls?

<a id="w2-029" name="w2-029"></a>
### W2-029 — ECUAL/IoHwAb: The Deliberately Unstandardised Abstraction Layer

- **Domain:** Classic ECU abstraction, hardware integration
- **Lifecycle stage:** ECU design, BSW integration, hardware-change maintenance
- **Problem:** The I/O Hardware Abstraction is explicitly not a standardised module: its specification states it shall not be considered a single module and is not intended to standardise the module/group, only to guide functional interfaces. It is always an ECU-specific implementation (integration code below the RTE, fitted to a particular MCAL and board), has no standardised configuration parameters (all parameters vendor/project-specific), and its internal behaviour including hardware-protection strategy is project-specific by design. The abstraction that applications depend on for every ECU signal is therefore the least portable part of the Classic stack.
- **Scenario:** A hardware revision changes sensor front-ends or output drivers. Application components see unchanged ports, but the IoHwAb implementation — signal scaling, timing, short-circuit/over-temperature cut-off behaviour — must be reworked per ECU variant with no standard configuration surface to diff, test or reuse against.
- **Who experiences:** Application SWC developers (consumers), ECUAL/hardware-abstraction implementers, integrators, Tier-1 suppliers across ECU variants.
- **Root cause:** Physical I/O behaviour (electrical ranges, failure reactions, scheduling of acquisition) is genuinely ECU-specific; AUTOSAR standardised the port/interface vocabulary (ECU signals, virtual ports concept, SWC-template modelling) and deliberately left implementation, APIs and parameters unstandardised.
- **Contributing factors:** "No scalability" of the internal behaviour by specification statement; failure-recovery decisions reserved to the responsible SWC while protection (cut-off) lives in IoHwAb; two-template modelling burden (BSW module description plus SWC template) noted in the specification itself.
- **Technical limitations:** No standard C APIs from this specification; no formalisation per ECU signal domain; connected-port filtering at RTE generation means unconnected abstraction ports silently vanish; double-template documentation can drift.
- **Human skill limitations:** Requires combined electronics, MCAL and AUTOSAR-model knowledge; much of the behaviour is implicit in project code rather than declared in configuration.
- **Tool limitations:** TODO(author): verify tool support for reviewing/testing IoHwAb implementations across hardware revisions; by specification, parameters are vendor-specific, so cross-vendor comparison surfaces are limited.
- **Process limitations:** Because it is integration code, IoHwAb tends to be treated as project glue: reused by copying, reviewed late, and rarely regression-tested against hardware variants.
- **Frequency/severity:** Pervasive (every ECU with physical I/O); severity medium-high per hardware change (silent behaviour drift under stable application interfaces).
- **Time/cost impact:** TODO(author): quantify rework per hardware revision attributable to unstandardised abstraction; no figure asserted here.
- **Downstream effects:** Apparent application portability that breaks at the hardware boundary; supplier lock-in at ECUAL level (see [G1-021](G1_semiconductor_hardware.md#g1-021)); MCAL coupling (see [G1-020](G1_semiconductor_hardware.md#g1-020)); RTE generation surprises (see [W2-012](W2_autosar_middleware.md#w2-012)).
- **Existing solutions:** ECU-signal/port concept with virtual functional bus mapping; SWC-template modelling of EcuAbstraction components; MCAL standardisation below; project guidelines from the IoHwAb specification (port granularity, one port per ECU signal recommendation).
- **Why insufficient:** Guidance standardises vocabulary, not behaviour: implementations, parameters and protection strategies remain per-project, so reuse is copy-based and equivalence across variants is unproven by construction.
- **Potential improvements:** Project-level IoHwAb behaviour specifications with hardware-variant test suites; explicit protection/recovery responsibility matrices; reuse audits measuring copied-vs-shared abstraction code.
- **Automation feasibility:** Medium for model/parameter consistency and variant-diff reporting; low for automating the hardware-specific behaviour design.
- **AI applicability:** Low-Medium — code-review and variant-diff assistance; hardware-behaviour correctness needs bench/HIL evidence.
- **Human approval:** Required for IoHwAb behaviour and protection-strategy changes.
- **Evidence/sources:**
  - AUTOSAR Specification of I/O Hardware Abstraction (CP R24-11): not a single module, not intended to standardise, ECU-specific integration code, no standardised configuration parameters, protection/recovery split. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IOHardwareAbstraction.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High.
- **Unanswered questions:** How much IoHwAb code is typically reused unchanged across ECU hardware revisions in practice, and how is its behaviour regression-tested?

<a id="w2-030" name="w2-030"></a>
### W2-030 — Containerisation of Adaptive Beyond Updates: Machine, Clusters and Orchestration Debt

- **Domain:** AUTOSAR Adaptive deployment, execution/update management, virtualisation
- **Lifecycle stage:** Platform design, deployment, update operations, qualification
- **Problem:** Adaptive already abstracts deployment above the OS process: a Machine may be a physical machine, a fully/para-virtualised environment or an OS-level container; a Software Cluster is the atomic unit packaged and updated by UCM; Execution Management starts/stops modelled processes and (when configured) controls child-process creation. Containerising Adaptive applications (e.g. OCI images/runtimes) therefore goes beyond update packaging: it re-opens who owns lifecycle (EM per container? external orchestrator?), how manifests/configuration fragments merge across containers, how state/health/network management and diagnostics addressing survive container boundaries, and what qualification evidence a moving container boundary needs. Vendor proposals exist (vendor claim (Tier-2)) but describe concepts and open questions, not a standardised AUTOSAR container profile.
- **Scenario:** An HPC platform team packages each Software Cluster as an OCI container to gain independent deployment. Immediately, EM/PHM must be distributed per container, an orchestrator must manage inter-container dependencies and function-group lifecycles, UCM package workflow must compose with a container registry workflow, and the safety case must argue properties of a runtime that can be re-pulled and restarted independently.
- **Who experiences:** AP platform architects, Tier-1 HPC suppliers, update/OTA engineers, safety/security assessors.
- **Root cause:** AUTOSAR AP standardised machine/cluster/process abstractions with OS-level virtualisation acknowledged as a Machine form, but lifecycle ownership, manifest merging across trust/isolation boundaries and image-registry-based distribution sit at the seams between AP specifications and generic container ecosystems.
- **Contributing factors:** EM restriction model (processes without child-creation permission cannot spawn others; allowed spawners escape EM control and consume unplanned resources); single-AP-instance-per-Machine assumption; function groups must not span software clusters; duplicated metadata between executable/manifest artefacts and container image configuration (vendor claim (Tier-2)).
- **Technical limitations:** Resource-group availability can collapse under OS-level containers (down to a single group in the extreme, per OSI specification); processes not started by EM are outside AP lifecycle control; signalling/termination handling for EM is implementation-defined; distributed EM/PHM/SM are concept proposals, not specified behaviours.
- **Human skill limitations:** Requires AP platform, container-runtime and safety-qualification expertise simultaneously — a rare combination.
- **Tool limitations:** TODO(author): verify production tooling for AP-container lifecycle, manifest-fragment merging and UCM↔registry composition; public evidence is presentation-level (vendor claim (Tier-2)).
- **Process limitations:** Qualification strategy for containerised deployments (what is frozen, what may update independently) must be decided per programme without a standard profile to point at.
- **Frequency/severity:** Emerging/Moderate today, growing with HPC consolidation; severity high for programmes that stake their update/safety architecture on it early.
- **Time/cost impact:** TODO(author): quantify orchestration and re-qualification effort; no figure asserted here.
- **Downstream effects:** Update architecture forks (UCM packages vs container images) (see [W2-010](W2_autosar_middleware.md#w2-010)); fleet-wide atomic-rollout complexity grows (see [G5-031](G5_domain_deep_dive.md#g5-031)); hypervisor/container isolation evidence interacts with mixed-criticality cases (see [W7-019](W7_asil_mixed_criticality_multicore.md#w7-019)).
- **Existing solutions:** Machine-as-container abstraction in AP design/architecture explanations; Software Cluster as UCM-managed atomic package with versioned dependencies; EM process lifecycle with child-creation permissions and resource groups; vendor container concepts including per-container EM/PHM and external orchestration (vendor claim (Tier-2)).
- **Why insufficient:** The abstractions compose on paper, but lifecycle ownership, distributed state/health management, diagnostics/update interplay and qualification evidence remain project- or vendor-defined, with the hardest questions explicitly open in vendor material.
- **Potential improvements:** Standardised AP container profile (lifecycle ownership, manifest fragments, registry/UCM composition, diagnostic addressing); qualification guidance for independently updateable containers; conformance scenarios for cross-container function groups.
- **Automation feasibility:** Medium for packaging/manifest merging; low for qualification-strategy decisions.
- **AI applicability:** Low — architecture/qualification judgements; tooling assistance only for artefact composition.
- **Human approval:** Mandatory for deployment-model and qualification-strategy changes.
- **Evidence/sources:**
  - AUTOSAR Explanation of Adaptive Platform Design (AP R25-11) and Software Architecture explanation: Machine may be an OS-level container; Software Cluster as atomic UCM unit; function groups confined to one cluster. https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Execution Management (AP R25-11): process lifecycle, child-process permission/restriction, machine startup sequence incl. container precedent processes. https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Update and Configuration Management (AP R25-11): software-package/cluster update, verification and rollback responsibilities. https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-14, paraphrased).
  - Vendor claim (Tier-2), "Containerization of AUTOSAR Adaptive" presentation (2022): OCI concepts, per-container EM/PHM, orchestration and open-question list. https://cdn.vector.com/cms/content/products/microsar/MICROSAR-UserDays/Presentations_2022/Vector_User_Day_2022__MICROSAR_Adaptive_Suffel_Vector_Containerization_of_AUTOSAR_Adaptive-Challenges_and_Solutions.pdf (accessed 2026-12-14, paraphrased; source organisation not endorsed).
- **Confidence:** Medium-High for AP abstraction structure; Low-Medium for production containerisation maturity (presentation-level evidence).
- **Unanswered questions:** Is any AP container deployment in series production today, and under what qualification strategy? Who owns cross-container lifecycle in those deployments?

<a id="w2-031" name="w2-031"></a>
### W2-031 — RTOS vs AUTOSAR OS vs POSIX AP Runtime: Three Scheduling Worlds, One Vocabulary

- **Domain:** Classic OS, Adaptive OS interface, cross-platform engineering
- **Lifecycle stage:** Architecture, platform selection, development, safety analysis
- **Problem:** "AUTOSAR OS" means two incompatible things. On Classic it is a specified, statically configured OSEK-based OS (fixed-priority preemptive scheduling, tasks/ISRs/resources, schedule tables, scalability classes) with an API backward-compatible to OSEK. On Adaptive, AUTOSAR specifies no new OS at all: it defines an Operating System Interface exposing POSIX PSE51 (single-process profile) to applications, with the underlying POSIX OS (multi-process, `SCHED_OTHER/FIFO/RR` plus possible vendor policies) chosen by the platform. Teams, tools and safety arguments that conflate the two import Classic assumptions (static configuration, analysable fixed priorities, no dynamic process creation) into a dynamic POSIX world — or vice versa.
- **Scenario:** A Classic-trained team budgets an Adaptive application like a Classic task set (fixed priorities, static periods), then meets process isolation, dynamic spawning restrictions, C++-library-vs-PSE51 threading friction and vendor scheduling policies. Conversely, an AP scheduler policy choice (`SCHED_OTHER` fairness vs real-time policies) silently invalidates timing assumptions carried over from Classic schedulability analysis.
- **Who experiences:** Platform architects, OS/BSW engineers, safety engineers, developers working across CP and AP ECUs.
- **Root cause:** Shared branding over different standardisation objects: CP standardises the OS itself; AP standardises only the interface to an existing POSIX OS, explicitly leaving process-creation interfaces and non-PSE51 platform APIs implementation-defined.
- **Contributing factors:** AP application guidance (PSE51 only) vs platform guidance (full POSIX allowed); need to mix C++ standard-library threading with PSE51 calls for missing functions (e.g. scheduling-policy setting); optional vendor scheduling policies that may not be portable across AP implementations; Classic OS restrictions (e.g. alarm-callback scalability limits) that have no AP analogue.
- **Technical limitations:** CP: no dynamic task migration/creation model; timing proof needs schedulability analysis over execution/blocking times. AP: no standardised process-creation interface in ARA; PSE51 excludes IPC (inter-process communication only via platform mechanisms such as ara::com); scheduling-policy portability is limited.
- **Human skill limitations:** Cross-platform teams must unlearn/relearn scheduling, lifecycle and protection models when switching platforms; documentation and training materials use identical "AUTOSAR OS" naming for both.
- **Tool limitations:** TODO(author): verify whether cross-platform tooling/documentation consistently disambiguates CP OS vs AP OSI, or presents a unified "OS" abstraction that hides the differences.
- **Process limitations:** Platform-selection and safety-concept decisions taken against the wrong OS model are expensive to unwind after ECU hardware and supplier contracts are fixed.
- **Frequency/severity:** Structural wherever mixed CP/AP fleets exist; severity high when timing/safety arguments cross the boundary unexamined.
- **Time/cost impact:** TODO(author): quantify retraining/redesign cost attributable to OS-model conflation; no figure asserted here.
- **Downstream effects:** Invalid timing analyses, mis-scoped safety cases, and integration surprises at CP/AP gateways (see [W2-013](W2_autosar_middleware.md#w2-013), [W2-002](W2_autosar_middleware.md#w2-002)); SWC→RTE→OS chain mismatches (see [W7-022](W7_asil_mixed_criticality_multicore.md#w7-022)).
- **Existing solutions:** CP OS specification with explicit OSEK lineage, scalability classes and schedulability-analysis rationale; AP OSI specification with PSE51 interface, process isolation/virtual-memory requirements and defined default scheduling policies; AP platform pages recommending PSE51 for safety-relevant real-time profiles.
- **Why insufficient:** Each platform is internally coherent, but the shared name invites conflation, and AP deliberately leaves the consequential OS choices (process creation, extra policies, non-PSE51 APIs) to implementers — so "AUTOSAR OS" on AP guarantees far less than the same words on CP.
- **Potential improvements:** Mandatory platform-OS disambiguation in architecture documents (CP OS vs AP OSI + chosen POSIX OS + policies); cross-platform timing-assumption tables in safety concepts; training/tooling that names the actual scheduling model per ECU.
- **Automation feasibility:** Medium — documentation/architecture linting for ambiguous OS claims; low for reconciling incompatible timing models automatically.
- **AI applicability:** Low-Medium — detecting conflated assumptions in documents/designs; scheduling/safety correctness stays expert-verified.
- **Human approval:** Mandatory for OS-model and scheduling-policy choices in safety-relevant designs.
- **Evidence/sources:**
  - AUTOSAR Specification of Operating System (CP R25-11): statically configured/scaled, priority-based, OSEK-based core with backward-compatible API; schedulability-analysis basis. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Specification of Operating System Interface (AP R25-11): no new OS specified; PSE51 interface for applications; process creation platform-dependent; default POSIX scheduling policies with vendor extensions warned as non-portable. https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Adaptive Platform standard page: POSIX-based runtime, PSE51 profile recommendation for safety-relevant embedded use. https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-14, paraphrased).
- **Confidence:** High.
- **Unanswered questions:** How do real AP deployments configure scheduling policies/resource groups, and how are those choices reflected in safety cases handed to OEMs?

<a id="w2-032" name="w2-032"></a>
### W2-032 — Application/Platform Separation and Its Leaks (VFB, Complex Drivers, BSW Scheduler, AP Extensions)

- **Domain:** AUTOSAR architecture, RTE/VFB, platform-extension governance
- **Lifecycle stage:** Architecture, component development, integration, porting
- **Problem:** The Virtual Functional Bus promises strict application/infrastructure separation: components interact only through ports, and mapping onto ECUs/networks is a configuration step. The separation leaks by design at several points: Complex Drivers may bypass RTE control (own ISRs, direct hardware access) while still using RTE APIs; the RTE and BSW Scheduler are generated per ECU and share OS tasks, so scheduling of applications and BSW is "strongly linked and cannot be clearly separated"; IoHwAb sits below the RTE as project-specific integration code; and on AP, platform-extension interfaces/APIs let implementations diverge under a portability goal. Each leak is a deliberate escape hatch — collectively they mean application/platform independence is partial and must be verified, not assumed.
- **Scenario:** An application component is developed against its VFB contract, then redeployed to another ECU. It compiles against a regenerated RTE header, but timing changes because the BSW Scheduler now embeds its runnables in differently loaded OS tasks, a complex driver on the target path uses uncontrolled entities, and an AP platform extension used during development is unavailable or differently behaved on the new platform.
- **Who experiences:** Application developers, integrators, platform-extension owners, Tier-1 suppliers porting components across ECUs/platforms.
- **Root cause:** Separation is specified at interface level (ports, contracts, generated headers), while execution reality (task sharing, ISR-level code, per-ECU generation, hardware abstraction below the RTE, vendor platform extensions) is inherently coupled; the standard sanctions couplings where performance, hardware access or implementation freedom require them.
- **Contributing factors:** Complex Driver entities "not under control of the RTE" that may still call RTE API; CDD internal behaviour and interfaces being project/microcontroller/ECU-dependent; BSW schedulable-entity contracts generated analogously to RTE contracts; AP platform extensions requiring review/approval yet still fragmenting implementations (see [W2-020](W2_autosar_middleware.md#w2-020)).
- **Technical limitations:** Contract-phase headers guarantee API shape, not timing/resource behaviour after per-ECU generation; code entities outside RTE control are invisible to RTE-level plausibility checks; AP extension APIs have no strict public conformance enforcement identified in this file's earlier records.
- **Human skill limitations:** Judgement is required about which couplings are acceptable for a given component's safety/timing class — a per-component architecture decision, not a global setting.
- **Tool limitations:** TODO(author): verify whether integration tooling reports RTE-uncontrolled entities, BSW-scheduler task sharing impacts, and platform-extension usage as first-class porting risks.
- **Process limitations:** Portability is typically claimed from interface compliance and re-verified only by actual redeployment/integration, i.e. late.
- **Frequency/severity:** Pervasive (every redeployment/port); severity high when leaked coupling affects timing or safety behaviour silently.
- **Time/cost impact:** TODO(author): quantify porting effort attributable to separation leaks vs interface mismatches; no figure asserted here.
- **Downstream effects:** Platform debt and vendor coupling (see [W2-020](W2_autosar_middleware.md#w2-020)); RTE generation/consistency failures (see [W2-012](W2_autosar_middleware.md#w2-012)); SWC-to-OS chain mismatches (see [W7-022](W7_asil_mixed_criticality_multicore.md#w7-022)).
- **Existing solutions:** VFB concept with port/interface modelling and system-wide plausibility checks; two-phase RTE contract/generation with per-ECU generated headers; BSW Scheduler contract phase for module interlinking; CDD guidelines requiring user manuals and explicit RTE/BSW interfacing; AP platform-extension review process.
- **Why insufficient:** The escape hatches are sanctioned and necessary, but their usage is not systematically inventoried or priced into portability claims — separation holds exactly where nobody used the exits, which is rarely verified.
- **Potential improvements:** Coupling inventory per component (RTE-uncontrolled entities, direct hardware access, scheduler sharing, platform extensions) attached to portability claims; redeployment smoke/timing regression suites; extension-usage budgets in platform governance.
- **Automation feasibility:** High for inventorying declared couplings in configuration/models; medium for detecting undeclared ones in code.
- **AI applicability:** Medium — code/model analysis to surface hidden coupling; final coupling-risk judgements remain architectural.
- **Human approval:** Required for Complex Driver usage and AP platform-extension adoption on production baselines.
- **Evidence/sources:**
  - AUTOSAR Specification of RTE Software (CP R26-11): RTE as VFB realisation, BSW Scheduler embedding BSW into OS context, per-ECU generation, contract phases, Complex Device Driver entities not under RTE control. https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_RTE.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Virtual Functional Bus explanation (CP R24-11): strict-separation goal, relocatability, Complex Driver direct-hardware/migration roles. https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_VFB.pdf (accessed 2026-12-14, paraphrased).
  - AUTOSAR Complex Driver design and integration guideline (CP R25-11): CDD as non-standardised entity, project/ECU-dependent implementation, RTE interfacing requirements. https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_CDDDesignAndIntegrationGuideline.pdf (accessed 2026-12-14, paraphrased).
- **Confidence:** High for CP-side mechanisms; Medium-High for AP extension-divergence impact (building on [W2-020](W2_autosar_middleware.md#w2-020)).
- **Unanswered questions:** What share of production components actually rely on RTE-uncontrolled entities or platform extensions, and is that share measured anywhere in supplier/OEM processes?

---

## 3. Cross-Cutting Analysis

- **Classic is not going away:** SystemWeaver (2025) confirms Classic still strong for real-time/safety; "no plans to replace." Adaptive has not gained traction as hoped; future may become more proprietary or new standards.
- **Hybrid is the reality:** Most vehicles run Classic + Adaptive + non-AUTOSAR (Linux/Android/QNX) with gateways; middleware bridges are critical and immature.
- **Safety limits Adaptive:** ASIL-D stays on Classic; Adaptive for HPC/ADAS/connectivity; hypervisors for consolidation.
- **Config is the bottleneck:** ARXML dominates effort; variant management multiplies; toolchain fragmentation compounds.
- **Standards evolution creates churn:** Annual releases; stabilization attempts; known limitations persist; upgrade cost enormous.

---

## 4. Consolidated Problem-to-Root-Cause Matrix (summary)

| ID | Problem | Primary root cause |
|---|---|---|
| [W2-001](W2_autosar_middleware.md#w2-001) | ARXML config complexity | Configuration-instead-of-implementation pushes variability into verbose, version-fragile XML |
| [W2-002](W2_autosar_middleware.md#w2-002) | Classic/Adaptive interop | Paradigm mismatch (signal vs service) without automated bridge |
| [W2-003](W2_autosar_middleware.md#w2-003) | AP immaturity | Standardization lags market needs; known limitations persist |
| [W2-004](W2_autosar_middleware.md#w2-004) | FFI on Adaptive | Dynamic/soft-RT model conflicts with safety determinism |
| [W2-005](W2_autosar_middleware.md#w2-005) | Vendor lock-in/toolchain | Standard specifies data format not tool behavior |
| [W2-006](W2_autosar_middleware.md#w2-006) | Multicore distribution | Static partitioned scheduling; manual optimization |
| [W2-007](W2_autosar_middleware.md#w2-007) | SOME/IP discovery/jitter | IP multicast/UDP; no standardized dynamic QoS/TSN |
| [W2-008](W2_autosar_middleware.md#w2-008) | DDS determinism | Multi-threaded middleware; impl-specific scheduling |
| [W2-009](W2_autosar_middleware.md#w2-009) | Hypervisor consolidation | Certification uncertainty; real-time virtualization overhead |
| [W2-010](W2_autosar_middleware.md#w2-010) | OTA/FOTA complexity | Bootloader out of scope; safe-state activation; cross-ECU rollback |
| [W2-011](W2_autosar_middleware.md#w2-011) | Variant management | Multi binding-time semantics; tool-specific handling |
| [W2-012](W2_autosar_middleware.md#w2-012) | RTE contract/validation gaps | Per-ECU generation; batch contract phase |
| [W2-013](W2_autosar_middleware.md#w2-013) | Classic OS scheduling limits | OSEK fixed-priority; scope limits |
| [W2-014](W2_autosar_middleware.md#w2-014) | Adaptive dynamic memory | C++ dynamic alloc vs determinism tension |
| [W2-015](W2_autosar_middleware.md#w2-015) | ARXML VCS friction | Non-canonical serialization; tag reordering |
| [W2-016](W2_autosar_middleware.md#w2-016) | Migration redesign | Signal→service paradigm shift; no automated path |
| [W2-017](W2_autosar_middleware.md#w2-017) | AP service maturity gaps | Deferred features; known deficiencies |
| [W2-018](W2_autosar_middleware.md#w2-018) | ASIL level gap | Adaptive targets lower ASIL; FFI unsolved |
| [W2-019](W2_autosar_middleware.md#w2-019) | Skill/knowledge gaps | Standard complexity; attachment-level training insufficient |
| [W2-020](W2_autosar_middleware.md#w2-020) | Portability vs divergence | Platform extensions; version bumps; conformance gaps |
| [W2-021](W2_autosar_middleware.md#w2-021) | Foundation dependency/interop churn | Dedicated FO version per CP/AP release; triple must be table-checked |
| [W2-022](W2_autosar_middleware.md#w2-022) | CAN FD mixed networks + CanTp retiming | Classical nodes error on FD frames; 8B/64B segmentation thresholds shift |
| [W2-023](W2_autosar_middleware.md#w2-023) | FlexRay schedule/NM burden, Ethernet/TSN replacement | Config-time slot plans and FrNm placement; TSN profile exclusions |
| [W2-024](W2_autosar_middleware.md#w2-024) | NM coordination + partial networking | Decentralised vote consensus; cluster-wide configuration correctness |
| [W2-025](W2_autosar_middleware.md#w2-025) | Com stack integration | Per-ECU layered IDs; TP-vs-interface path semantics; fan-out/in side effects |
| [W2-026](W2_autosar_middleware.md#w2-026) | Dcm/Dem/FiM + DoIP routing activation | Reachability != authorisation; TLS optional per ISO 13400-2:2025 |
| [W2-027](W2_autosar_middleware.md#w2-027) | Memory stack + AP Persistency | Async jobs and per-block recovery configuration; CP/AP divergence |
| [W2-028](W2_autosar_middleware.md#w2-028) | SecOC/KeyM/Crypto/IdsM gaps | No SOME/IP-SD protection, no encryption by design, OEM freshness manager |
| [W2-029](W2_autosar_middleware.md#w2-029) | ECUAL/IoHwAb unstandardised | Deliberately project-specific integration code; no standard parameters |
| [W2-030](W2_autosar_middleware.md#w2-030) | AP containerisation beyond updates | Machine-as-container + cluster atomicity vs lifecycle/orchestration gaps |
| [W2-031](W2_autosar_middleware.md#w2-031) | AUTOSAR OS vs POSIX AP runtime conflation | CP specifies OSEK-based OS; AP specifies only PSE51 interface |
| [W2-032](W2_autosar_middleware.md#w2-032) | App/platform separation leaks | CDDs, BSW-scheduler embedding, per-ECU RTE generation, AP extensions |

---

## 5. Evidence & Source References (selected)

- AUTOSAR Classic Platform page; AUTOSAR Adaptive Platform page; AUTOSAR standards docs R19–R25 (OS, RTE, BSW, Gateway, FOTA, ARXML serialization, interoperability of tools, safety overview, platform design, methodology, release overviews).
- SAE 2025-01-8074, "Freedom from Interference Challenges for Adaptive Autosar Based Platform" (Tier-1, 2025).
- SAE 2015-01-0197, "Insights on the Configuration and Performances of SOME/IP Service Discovery" (Seyler et al., 2015).
- SAE 2017-01-1621, "Timing Analysis for Hypervisor-based I/O Virtualization in Safety-Related Automotive Systems" (Kohn et al., 2017).
- IEEE ICSA 2026, "An Investigation of the AUTOSAR Adaptive Platform from an Industry Perspective" (Haraldsson, Basu et al., 2026); arxiv 2607.05227.
- ECRTS 2023, "Bounding the Data-Delivery Latency of DDS Messages in Real-Time Applications."
- DATE 2021, "Online latency monitoring of time-sensitive event chains..." (Autoware.Auto/DDS).
- Sungkyunkwan 2025, "Approach for Integrating Real-time Service-Oriented Architecture in Automotive Networks" (SOME/IP+TSN, jitter 17.12 µs).
- MDPI Electronics 2025, "A Dynamic Bridge Architecture for Efficient Interoperability Between AUTOSAR Adaptive and ROS2" (DDS↔SOME/IP latency).
- Tier-2 white paper, "Optimizing AUTOSAR Multicore Distributions" (2025); Tier-2 news (2025).
- Cyient whitepaper, "Migrating AUTOSAR Classic to AUTOSAR Adaptive" (2022).
- Tier-2, "Automotive middleware: AUTOSAR Adaptive vs custom stacks" (2025); "AUTOSAR Adaptive on Central Compute..." (2026).
- SystemWeaver, "How automotive software development is changing..." (2025).
- ResearchInChina, "Automotive AUTOSAR Platform Research Report" (2024).
- NHTSA, "Cybersecurity of Firmware Updates" (2020).
- ESOL blog, "AUTOSAR導入で Code Generatorのしもべに?" (2025).
- autosar.io, "What is ARXML? Complete Guide" (2026).
- Tier-2, "User-friendly configuration of AUTOSAR ECUs" (2014); "SOA bridging Classic/Adaptive" (2019); "Middleware protocols" (2020).
- Tier-2, AUTOSAR Blockset docs (variants, limitations, codegen).
- TI, "AUTOSAR Integration Guide" (F29H85x MCAL, 2025).
- Ascendro, "Legacy System Integration: Scaling Audi's BUSNET Platform" (2024).
- ACM Computing Surveys, "Virtualization Technology for Dependable Embedded Systems" (2025).
- arxiv 2205.12596, "Certify the Uncertified..." (hypervisor SEooC).

---

## 6. Research Limitations

- No direct access to proprietary tool implementations; claims based on public docs/vendor marketing, which may overstate capability.
- Quantitative data sparse; most figures are vendor-specific or academic lab results, not industry-wide statistics.
- Adaptive Platform still evolving; findings tied to R24-11/R25-11; future releases may resolve some gaps.
- Scope limited to W2; cross-workstream dependencies (testing, toolchain, skills) referenced but not deeply analyzed here.
- Some sources (Chinese/Japanese) partially interpreted via machine translation.

---

## 7. Open Research Questions

- What is the minimal human-authored ARXML subset if config were derived from higher-level models?
- Can a conformance test suite enforce Adaptive portability across vendors?
- What is the true industry-wide cost of ARXML-related rework?
- Will TSN+SOME/IP achieve field-grade determinism, or will DDS dominate HPC?
- Can hypervisors be certified as SEooC at acceptable cost, enabling true ECU consolidation?
- What fraction of Classic ECUs are realistically migratable to Adaptive within 10 years?
- How much of AUTOSAR config can be safely automated by AI without safety-case invalidation?

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

