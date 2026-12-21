---
id: NG10_techniques
title: "NG10 — Engineering Techniques for an Open Next-Generation Automotive Software Stack"
type: report
summary: "Mechanism-level survey of ten reusable engineering techniques for an open automotive stack, separating standardised patterns from verified open implementations."
layer: adaptive-platform
tags: [open-platform, next-gen/architecture, autosar/adaptive, architecture/mixed-criticality, testing/fault-injection, debugging]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---

# NG10 — Engineering Techniques for an Open Next-Generation Automotive Software Stack

## 1. Purpose

[NG0](./NG0_scope_method.md) asks whether a next-generation automotive stack can be assembled from open platforms and tools; [NG1](./NG1_openbsw.md) and [NG2](./NG2_score.md) describe the two most substantive open pillars currently evidenced. This report asks the *how* question that those documents leave open: which reusable engineering techniques — at mechanism level — make such a stack feasible, where each technique is defined, which open component could carry it, and what evidence actually exists that it works.

The unit of analysis is the **technique**, not the product. A technique such as end-to-end (E2E) protection or static partitioning can be specified by a standards body, implemented in an open project, and verified to different degrees; conflating those three states is the most common error in open-stack advocacy. NG9 covers *feature use cases*; this document covers the *patterns* those use cases draw on. [NG6 (target architecture)](./NG6_target_architecture.md) and [NG9 (feature use cases)](./NG9_feature_use_cases.md) were written in parallel; §5 is reconciled against the documents as published.

Scope rules follow [NG0 §3](./NG0_scope_method.md): primary sources first; access date on every source; no invented statistics, dates or sources; upstream facts separated from association or vendor claims; OEM / Tier-1 / Tier-2 role language in prose; standards and project names retained; `TODO(author)` wherever a claim could not be closed.

## 2. Evidence rule

Every technique below is classified in three independent dimensions. These dimensions are **not** cumulative in the sense that a specification implies an implementation, or that an implementation implies verification.

| Dimension | Question answered | Typical artefact |
|---|---|---|
| **S — Specified** | Is the mechanism formally described by a standards body or an official project design document? | AUTOSAR SWS/TPS/PRS, OMG specification, ISO publication, project feature/architecture document |
| **I — Implemented (open)** | Does an open-source component contain the mechanism, in code or in a shipped release? | Eclipse S-CORE module, OpenBSW module, U-Boot / MCUboot / Jailhouse source, kernel option |
| **E — Evidenced** | Is there reproducible evidence — tests, reports, assessments, conformance suites — that the implementation behaves as claimed in the relevant configuration? | Verified suite, coverage/verification report, independent process assessment, published benchmark |

The exact wording used below is deliberate:

- **S:yes / I:no / E:none** means "a pattern exists on paper only for this stack".
- **S:yes / I:partial / E:none** means "some open component carries part of the mechanism, but no evidence package exists".
- **S:yes / I:yes / E:partial** means "implemented and partly evidenced; still not a certification or a production claim".

A *feature document marked valid or ASIL_B* is a design classification, not a certificate; a *process assessment* is not a product assessment; a *project roadmap* is not a shipped capability. The same distinction applies to the trust chain: an open project can produce evidence suitable for an adopter's safety case without itself holding a certificate.

`NG1–NG5` in the mapping below are the sibling reports listed in the [topic index](./README.md): [NG1 Eclipse OpenBSW](./NG1_openbsw.md), [NG2 Eclipse S-CORE](./NG2_score.md), [NG3 AUTOSAR CP/AP](./NG3_autosar_cp_ap.md), [NG4 Automotive Linux](./NG4_automotive_linux.md), [NG5 open toolchain](./NG5_open_toolchain.md). All five existed when this section was reconciled; references below are citations of their published content.

## 3. Technique catalogue

### 3.0 Summary table

| # | Technique family | S (specified) | I (open implementation) | E (evidence) | Possible open carrier | Book problem IDs |
|---|---|---|---|---|---|---|
| 1 | Signal-to-service gateway + timing budgets | yes (AUTOSAR Signal-to-Service Translation; TIMEX) | partial (S-CORE gateway feature request; open SOME/IP stack) | none found for a verified gateway | NG2 (+ NG1 at MCU edge) | [W2-002](../W2_autosar_middleware.md#w2-002), [W2-016](../W2_autosar_middleware.md#w2-016), [G2-020](../G2_vehicle_domains.md#g2-020) |
| 2 | Service discovery: SOME/IP vs DDS semantics | yes (AUTOSAR SOME/IP-SD; OMG DDS 1.4) | partial (S-CORE multi-binding `mw::com`) | none comparative in open source | NG2, NG3 | [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008) |
| 3 | Mixed-criticality partitioning, FFI, E2E | yes (AUTOSAR FFI/OS/E2E; ISO 26262 framing) | partial (Jailhouse; S-CORE ASIL-B/QM split; OpenBSW safety shell) | partial (interim process assessment; academic hypervisor assessment) | NG1, NG2, NG4 | [W2-004](../W2_autosar_middleware.md#w2-004), [W2-009](../W2_autosar_middleware.md#w2-009), [G5-030](../G5_domain_deep_dive.md#g5-030) |
| 4 | Deterministic scheduling + timing verification | yes (TIMEX CP/AP; PREEMPT_RT Kconfig) | partial (S-CORE Orchestrator/Executor; mainline PREEMPT_RT) | partial (kernel docs; no open end-to-end timing prover found) | NG2, NG4 | [W1-010](../W1_requirements_system.md#w1-010), [W2-013](../W2_autosar_middleware.md#w2-013), [G2-002](../G2_vehicle_domains.md#g2-002) |
| 5 | Configuration-as-code + model consistency | yes as project proposal/draft (OpenBSW; S-CORE config model) | partial (OpenBSW code-first; S-CORE config daemon; schema model is draft) | partial (CI, verification reports; no canonical ARXML merge) | NG1, NG2, NG5 | [W2-001](../W2_autosar_middleware.md#w2-001), [W2-015](../W2_autosar_middleware.md#w2-015), [W4-005](../W4_toolchain_standards.md#w4-005) |
| 6 | Software clusters, UCM, update atomicity/rollback | yes (AUTOSAR UCM / V-UCM / UCM Master; software cluster model) | partial (MCUboot slots and revert; no open UCM found) | partial (MCUboot design doc; UCM evidence not found) | NG2, NG3, NG4 | [W2-010](../W2_autosar_middleware.md#w2-010), [G5-027](../G5_domain_deep_dive.md#g5-027), [G5-031](../G5_domain_deep_dive.md#g5-031) |
| 7 | Secure boot / chain of trust in open bootloaders | yes as project design docs (U-Boot, MCUboot); bootloader outside AUTOSAR | yes (U-Boot FIT signature; MCUboot image TLVs) | partial (project docs; no certification) | NG1, NG4 | [W2-010](../W2_autosar_middleware.md#w2-010), [G2-024](../G2_vehicle_domains.md#g2-024) |
| 8 | Zero-copy IPC / shared memory | yes as S-CORE feature specification (LoLa) | yes (S-CORE `mw::com`, shared memory + message passing) | partial (0.5/v1.0 integration tests; no published latency bound) | NG2 | [W2-004](../W2_autosar_middleware.md#w2-004), [G1-017](../G1_semiconductor_hardware.md#g1-017) |
| 9 | Evidence generation and reuse | yes (GSN, TSF, EFFSP, S-CORE Verified) | partial (TSF releases; Verified project Incubating) | partial (TSF assessment; S-CORE interim process assessment) | NG2, NG5 | [W4-011](../W4_toolchain_standards.md#w4-011), [W4-025](../W4_toolchain_standards.md#w4-025) |
| 10 | AI/ML component assurance | yes (ISO/PAS 8800, ISO/IEC 42001, NIST AI RMF, AUTOSAR R25-11 accelerator specs) | partial (S-CORE AI Platform feature; no open assurance runtime found) | none found (certification precedent unresolved) | NG2, NG3, NG5 | [W5-019](../W5_skills_ai.md#w5-019), [W4-030](../W4_toolchain_standards.md#w4-030), [G2-022](../G2_vehicle_domains.md#g2-022) |

### 3.1 Signal-to-service gateway patterns and timing budgets

**Mechanism.** Classic communication is signal-based and statically scheduled; service-oriented layers use SOME/IP or DDS over Ethernet. A gateway maps named signals or signal groups into service methods/events/fields, preserving grouping atomicity and an end-to-end budget. AUTOSAR's mechanism is *Signal-to-Service Translation*: the System Template records signal-to-service mapping and alternative timing properties (trigger type, period, priority); the Adaptive Platform methodology states that the Signal-to-Service Translation description contains the details needed to establish Classic-to-Adaptive communication ([S9]–[S11]). The budget itself is expressed with AUTOSAR Timing Extensions (TIMEX): timing events and event chains carrying constraints such as "maximum latency from sensor sampling to actuator access", organised in VFB, Swc, System, BswModule and Ecu timing views ([S1]–[S3]). In an open stack the gateway is therefore not only a protocol converter but the point where a *signal timing contract* becomes a *service timing contract*.

An open design for exactly this seam exists as the S-CORE SOME/IP-Gateway feature: a transparent bridge between internal zero-copy IPC and SOME/IP that transforms data layout, performs signal/data mapping, integrates service discovery, and relocates E2E protection into an ASIL-B context because the SOME/IP stack itself is expected to be QM ([S12]). The gateway is described as a *feature request* (status valid, feature flag `experimental_some-ip-gateway`), not as a shipped certified component.

**Status:** S:yes (AUTOSAR translation + TIMEX; S-CORE design document). I:partial (open SOME/IP implementation named by S-CORE; gateway in incubation/feature-request form per [NG2](./NG2_score.md)). E:none found for a verified signal-to-service gateway with a machine-checked timing budget.

**Source evidence (accessed 2026-12-20):** [S9] [S10] [S11] [S1] [S2] [S3] [S12]; full URLs in §7.

**Open component:** NG2 (S-CORE gateway and `mw::com`) for the HPC-side translation; NG1 (OpenBSW DoCAN/DoIP/UDS) for the MCU-side signal source; NG5 for timing-budget checking in CI.

**Book problems addressed:** signal/service paradigm mismatch and gateway bottleneck [W2-002](../W2_autosar_middleware.md#w2-002), migration as redesign [W2-016](../W2_autosar_middleware.md#w2-016), multi-bus gateway timing [G2-020](../G2_vehicle_domains.md#g2-020), unsolved timing analysis [W1-010](../W1_requirements_system.md#w1-010).

**Limits / TODO(author):** (a) No open artefact was found that emits a TIMEX-conformant budget and checks a gateway implementation against it; (b) the S-CORE gateway's E2E and discovery behaviour is specified, not published as a conformance result; (c) `TODO(author)` determine whether any open gateway demonstrates atomic signal-group routing and payload-length adaptation under load; (d) `TODO(author)` confirm the maturity and licence of the open SOME/IP implementation referenced by the S-CORE docs before treating it as a candidate for a safety-related build.

### 3.2 Service discovery: SOME/IP versus DDS semantics

**Mechanism.** SOME/IP-SD is a UDP-only protocol (SOME/IP itself supports TCP and UDP) whose tasks are to locate service instances, detect availability and implement publish/subscribe. Its semantics are entry/option based: FindService, OfferService, StopOfferService, SubscribeEventgroup and Ack/Nack, with TTL fields, an initial-wait/repetition/main phase model and multicast offers; the R25-11 specification also defines a mandatory basic feature set and compliance checklist ([S4], [S5]). DDS is a data-centric publish/subscribe model over a "global data space": typed DataWriter/DataReader entities attached to Publishers/Subscribers, topics, domains, and a rich QoS policy set (reliability, deadlines, resource limits, liveliness). DDS discovery is decentralised and automatic between matching peers, and wire interoperability is a separate specification (DDSI-RTPS) ([S6]–[S8]). The practical distinction for an open stack is that SOME/IP-SD offers service-instance lifecycle control with modest QoS, while DDS offers data-centric QoS and discovery with a larger implementation and scheduling surface.

The open pattern that avoids choosing one globally is the S-CORE communication framework: a binding-agnostic `mw::com` API with bindings for IPC, SOME/IP, DDS and a mock binding, plus partial deployment information read at runtime and enriched by runtime discovery. Compatibility is versioned over both syntax and semantics of a service instance, and service discovery is expected to consider that compatibility ([S14]). This is a *design-level* answer to the semantic mismatch; it is not evidence that either binding is certified or bound-conflict-free.

**Status:** S:yes (AUTOSAR FO PRS SOME/IP-SD R25-11; OMG DDS 1.4, formal, March 2015). I:partial (S-CORE multi-binding framework; open SOME/IP stack referenced in S-CORE docs). E:none found comparing discovery latency or determinism across open bindings.

**Source evidence (accessed 2026-12-20):** [S4] [S5] [S6] [S7] [S8] [S14] [S12].

**Open component:** NG2 (`score::mw::com`, LoLa/SOME/IP/DDS bindings); NG3 for the AUTOSAR SOME/IP-SD conformance baseline; NG5 for discovery stress/fault-injection tests (multicast loss, duplicate offers, TTL expiry).

**Book problems addressed:** SOME/IP discovery latency and jitter [W2-007](../W2_autosar_middleware.md#w2-007), DDS real-time determinism [W2-008](../W2_autosar_middleware.md#w2-008), Adaptive Platform maturity [W2-003](../W2_autosar_middleware.md#w2-003).

**Limits / TODO(author):** (a) The AUTOSAR SOME/IP-SD document specifies message formats and state machines but no real-time bound; (b) DDS QoS is rich but its scheduling behaviour is implementation-specific; (c) `TODO(author)` run a reproducible open benchmark of SOME/IP-SD and DDS discovery on the same open stack and publish the raw traces; (d) `TODO(author)` check how S-CORE resolves syntactic versus semantic version incompatibility at runtime and whether a downgrade is rejected.

### 3.3 Mixed-criticality partitioning: hypervisor, OS, ASIL/QM, FFI and E2E

**Mechanism.** Freedom from interference (FFI) is the requirement that a lower-criticality element cannot violate a higher-criticality element's safety requirements. AUTOSAR's documented mechanisms are memory partitioning and user/supervisor mode in the OS: the OS must be able to partition OS-Applications by memory and prevent one from modifying another's memory; the functional-safety overview states that memory partitioning does not provide FFI between software components assigned to the same OS-Application ([S20], [S21]). Above the OS, a static partitioning hypervisor removes sharing: Jailhouse configures CPU and device virtualisation so that domains ("cells") cannot interfere in an unacceptable way, does not overcommit CPUs/RAM/devices, performs no scheduling, and runs bare-metal after being enabled from a normal Linux system ([S22]). E2E protection supplies the communication-side mechanism: CRC, sequence or alive counters, data IDs and timeout detection are combined into profiles; the E2E library explicitly states that using it alone is not sufficient for ASIL-D communication and that the user must demonstrate sufficient error-detection capability for the considered network ([S17]–[S19]).

The open-stack composition pattern is visible in S-CORE's gateway design: the SOME/IP stack and OS network stack are treated as QM, the gateway's E2E checks and data mapping as ASIL-B, IPC channels to the central E2E service must be ASIL-B-qualified, and the QM stack must be kept free from interfering with the safety-classified `mw::com` component ([S12]). S-CORE's communication feature defines communication failure modes from ISO 26262 — data corruption, reordering, repetition and loss — and states that timing failure modes are handled at a more generic level ([S14]). OpenBSW contributes a complementary microcontroller-side pattern: a "safety shell" around a non-ASIL OS with watchdog, MPU protection of safety RAM/stack, ECC and CRC checks, documented as *supporting* ISO 26262 compliance in the reference application, not as a certificate ([NG1](./NG1_openbsw.md)).

**Status:** S:yes (AUTOSAR OS/FFI/E2E specifications; S-CORE safety design documents). I:partial (Jailhouse static partitioning; S-CORE ASIL-B/QM split in design; OpenBSW safety mechanisms). E:partial — S-CORE v1.0 records an *interim* independent process assessment with no direct conflict found in the processes audited, but explicitly no safety argumentation, no performed safety assessment and incomplete safety packages ([NG2](./NG2_score.md), [S48]); an academic assessment of an open partitioning hypervisor for mixed-criticality automotive use treats certification as an open problem ([S23]).

**Source evidence (accessed 2026-12-20):** [S17] [S18] [S19] [S20] [S21] [S22] [S23] [S12] [S14] [S48].

**Open component:** NG2 (ASIL-B `mw::com`, IPC FFI, E2E gateway), NG1 (OpenBSW safety shell and safe modules), NG4 (Linux host and hypervisor enablement), NG5 (FFI/interference regression tests in CI).

**Book problems addressed:** FFI on Adaptive [W2-004](../W2_autosar_middleware.md#w2-004), hypervisor consolidation [W2-009](../W2_autosar_middleware.md#w2-009), ASIL ceiling [W2-018](../W2_autosar_middleware.md#w2-018), production-VM-mix FFI evidence [G5-030](../G5_domain_deep_dive.md#g5-030), zonal QM-beside-ASIL-D [G5-026](../G5_domain_deep_dive.md#g5-026).

**Limits / TODO(author):** (a) No open hypervisor certification evidence was found; (b) AUTOSAR E2E library prose warns that profile choice must be justified per network, which an open integrator still must do; (c) `TODO(author)` verify whether FFI evidence exists for the *production* VM mix rather than a reference load; (d) `TODO(author)` establish whether any open E2E implementation is independently assessed, not merely spec-derived.

### 3.4 Deterministic scheduling and timing verification

**Mechanism.** TIMEX supplies the *specification* side: timing requirements and constraints on events/event chains, usable top-down and bottom-up, with the explicit note that it enables analysis and validation but does not itself specify analysis results ([S1]–[S3]). On the execution side, Linux's `CONFIG_PREEMPT_RT` replaces spinlocks with priority-inheritance-aware rtmutexes, forces interrupt threading and breaks long non-preemptible sections, leaving only low-level entry, scheduler and interrupt paths non-preemptible ([S24], [S26]). Its limits are equally primary-source facts: user-space tasks must opt into `SCHED_FIFO`/`SCHED_RR` and be pinned to isolated cores to benefit; RT tasks are throttled by `sched_rt_runtime_us`; debug options can raise latencies; and mainline support in 6.12 covered x86, arm64 and RISC-V, not every architecture ([S24]–[S28]).

S-CORE's Executor/Orchestrator is an open design that addresses the *application* side of determinism: cooperative user-space tasks over statically configured thread pools (fixed thread count, common OS priority, optional affinity), preemptive "special safety tasks" for timing monitoring and fault response, and a declarative Program graph with events, logical delays, deadlines/timeouts and execution monitors. Programs map to one Executor; an Integrator wires events into a Program-of-Programs; observability hooks correlate program, executor and OS-scheduler events and are intended to integrate with tracing frameworks ([S15]). This is a way to make timing contracts explicit rather than discovered at integration — but the feature document itself marks timing-validation and static-resource analysers as anticipated tooling *out of scope*, and states that all tasks in a thread pool share one criticality level.

**Status:** S:yes (TIMEX CP/AP; PREEMPT_RT Kconfig semantics). I:partial (mainline PREEMPT_RT; S-CORE Orchestrator/Executor and Kyron per [NG2](./NG2_score.md)). E:partial for the kernel mechanism (official kernel documentation); none found for an open end-to-end timing verifier that closes a TIMEX event chain.

**Source evidence (accessed 2026-12-20):** [S1] [S2] [S3] [S15] [S24] [S25] [S26] [S27] [S28].

**Open component:** NG4 (PREEMPT_RT kernel, isolation/tuning), NG2 (Orchestrator/Executor, FEO), NG5 (CI timing checks and trace analysis); NG3 for the TIMEX model baseline.

**Book problems addressed:** timing analysis unsolved [W1-010](../W1_requirements_system.md#w1-010), Classic OS scheduling limits [W2-013](../W2_autosar_middleware.md#w2-013), multicore distribution [W2-006](../W2_autosar_middleware.md#w2-006), ADAS priority assignment [G2-002](../G2_vehicle_domains.md#g2-002), HPC converged timing budgets [G5-032](../G5_domain_deep_dive.md#g5-032).

**Limits / TODO(author):** (a) PREEMPT_RT reduces worst-case latency; it does not prove an application deadline; (b) S-CORE's timing-validation tooling is explicitly future work; (c) `TODO(author)` find or build an open tool that consumes TIMEX event chains and emits a checkable budget, then link it to NG5; (d) `TODO(author)` record measured open-stack jitter/latency under the same congestion conditions rather than reusing lab-only figures quoted in [Chapter 8](../book/part2_ch8_autosar_middleware.md).

### 3.5 Configuration-as-code and machine-checkable model consistency

**Mechanism.** "Configuration as code" means plain-text models in a normal git/IDE workflow with CI validation, instead of a proprietary model-driven authoring round-trip. The Eclipse OpenBSW proposal explicitly argued this case and declared the initial contribution not production ready ([S29]); its README and CI show C++/CMake/Bazel builds with text-based configuration and automated checks ([S30], [NG1](./NG1_openbsw.md)). S-CORE's Configuration Model proposal goes further toward *machine-checkability*: a common format described by a formal schema (JSON Schema named, FlatBuffers considered), a validation engine that checks schema compliance **and** consistency across components, self-contained component configuration, schema versioning for backward compatibility, automated compliance checking in CI, and explicit open issues on schema language and validation granularity ([S16]). The document's status is draft, safety QM, with feature flag `experimental_configuration_model`; S-CORE v1.0 did ship a Configuration Management daemon/proxy module ([NG2](./NG2_score.md)).

For ARXML specifically, the standards provide schemas and a meta-model but the book records that no canonical serialisation or robust semantic three-way merge is mandated ([Chapter 8 §8.7](../book/part2_ch8_autosar_middleware.md)). The transferable technique is therefore: keep a single machine-readable source of truth, validate it against a published schema, and run cross-model consistency checks in CI — while accepting that XML tag-order churn and version-fragile references remain an integrator problem.

**Status:** S:yes as *project specifications* rather than an AUTOSAR standard (OpenBSW proposal; S-CORE Configuration Model draft). I:partial (OpenBSW code-first stack; S-CORE config daemon; schema model still draft). E:partial (OpenBSW CI/coverage badges and S-CORE verification reports per NG1/NG2; no evidence of a canonical ARXML diff/merge in open source).

**Source evidence (accessed 2026-12-20):** [S29] [S30] [S16]; [NG1](./NG1_openbsw.md), [NG2](./NG2_score.md).

**Open component:** NG1 (OpenBSW configuration-as-code), NG2 (S-CORE Configuration Management/Model), NG5 (schema validation, semantic diff, CI gates).

**Book problems addressed:** ARXML configuration complexity [W2-001](../W2_autosar_middleware.md#w2-001), version-control friction [W2-015](../W2_autosar_middleware.md#w2-015), variant/binding-time confusion [W2-011](../W2_autosar_middleware.md#w2-011), safe refactoring/merge gaps [W4-005](../W4_toolchain_standards.md#w4-005), toolchain fragmentation [W4-002](../W4_toolchain_standards.md#w4-002).

**Limits / TODO(author):** (a) The S-CORE configuration model is a draft with unanswered schema-language and granularity questions; (b) OpenBSW's configuration approach is not an AUTOSAR ARXML deliverable; (c) `TODO(author)` evaluate whether a schema-driven open representation can round-trip to a named AUTOSAR release without semantic loss; (d) `TODO(author)` identify an open semantic three-way merge for ARXML and record its coverage.

### 3.6 Software clusters, UCM, update atomicity and rollback

**Mechanism.** AUTOSAR Adaptive's Update and Configuration Management (UCM) is responsible for installing, updating and removing software safely and securely, version reporting, buffering updates, resource checks, validation and rollback to a known functional state. It exposes functionality as an `ara::com` service, not direct APIs. A Software Package addresses one SoftwareCluster; an update runs in three phases — preparation, activation (dependency checks, activation, verification with State Management), cleanup — and a SoftwareCluster has lifecycle states `kAdded`, `kPresent`, `kUpdating`, `kRemoved` with `Finish` and `RevertProcessedSwPackages` transitions. Dependency checking compares only MajorVersion and MinorVersion, and a downgrade requires repackaging the old cluster with a higher version ([S31]). V-UCM extends this to multiple clients and local/remote updates ([S32], [S33]); the Methodology defines Software Cluster design ([S34]). The atomicity technique is therefore a *versioned dependency graph plus a revertible state machine*, not just A/B flash.

An open bootloader demonstrates the lower layer of the same pattern. MCUboot uses primary/secondary slots and a trailer whose swap-status records allow an interrupted swap to be resumed; a test swap can be reverted at the next boot unless the new image marks itself OK, and direct-XIP/RAM-load modes have equivalent revert flows. Images carry TLVs including SHA-256, signature and a security counter for anti-rollback, and multiple-image boot checks dependencies across images ([S36]). This is bootloader-level atomicity and rollback, not UCM software-cluster dependency checking.

**Status:** S:yes (AUTOSAR AP UCM/V-UCM and software cluster specifications). I:partial (open bootloader with slot/revert/dependency logic; no open UCM implementation identified). E:partial (MCUboot design document is primary implementation evidence; no open UCM conformance evidence found).

**Source evidence (accessed 2026-12-20):** [S31] [S32] [S33] [S34] [S36].

**Open component:** NG3 (UCM/V-UCM semantics), NG2 (S-CORE Persistency/Orchestration as update participants), NG4 (bootloader/FIT and fleet rollout), NG5 (dependency-graph and rollback test matrices).

**Book problems addressed:** OTA activation and rollback [W2-010](../W2_autosar_middleware.md#w2-010), cross-zone partial updates and single-zone revert [G5-027](../G5_domain_deep_dive.md#g5-027), HPC image/service/data compatibility [G5-031](../G5_domain_deep_dive.md#g5-031), campaign mis-targeting [G3-019](../G3_cloud_fleet.md#g3-019).

**Limits / TODO(author):** (a) UCM's own "Known Limitations" state that the caller must verify the vehicle is in an updatable state, UCM does not authenticate its interfaces, and metadata can get out of sync if clusters are updated outside UCM; (b) `TODO(author)` the task brief names "OCM"; no distinct OCM specification was found in the primary AUTOSAR sources reviewed — the reviewed terms are UCM, V-UCM and UCM Master. Confirm the intended term before reusing it; (c) `TODO(author)` find an open UCM implementation, or document that the open stack currently stops at bootloader-level rollback.

### 3.7 Secure boot and chain of trust in open bootloaders

**Mechanism.** A chain of trust is built by each stage verifying the next before handing over control. U-Boot's verified boot supports signed configurations: FIT images contain hashes and signatures, the public key is stored in a standard place in the device tree (or otherwise non-volatile), multiple keys/signatures are supported, and verification walks the image tree checking the hash against the signed configuration ([S35]). MCUboot's image format carries KEYHASH, SHA-256/384/512 and signature TLVs; protected TLVs are included in the hash calculation, and a security-counter TLV plus a hardware rollback counter provides anti-rollback ([S36]). Both are open projects with design documents that describe the mechanism and its configuration choices, which is exactly the level an open stack needs in order to integrate its own keys and layout.

The technique boundary matters: [Chapter 8 §8.8](../book/part2_ch8_autosar_middleware.md) records that the bootloader is outside AUTOSAR's scope and that bootloader upgradability conflicts with read-only security requirements. Secure boot is therefore an *open-stack assembly technique* around AUTOSAR UCM, not an AUTOSAR UCM feature.

**Status:** S:yes as official project design documentation; no AUTOSAR bootloader standard in scope. I:yes (U-Boot, MCUboot). E:partial (documented verification flows and failure behaviour; no independent certification or hardware root-of-trust assessment found).

**Source evidence (accessed 2026-12-20):** [S35] [S36].

**Open component:** NG4 (U-Boot verified boot on Linux targets), NG1 (MCUboot-style bootloader for microcontroller targets), NG5 (key-management and signing pipeline in CI).

**Book problems addressed:** safe-state activation/update chain [W2-010](../W2_autosar_middleware.md#w2-010), vehicle attack surface [G2-024](../G2_vehicle_domains.md#g2-024), bootloader/flash workstream [W6-002](../W6_bootloader_flash.md#w6-002).

**Limits / TODO(author):** (a) Trust anchors (ROM/TPM/HSM) are platform-specific and not supplied by these documents; (b) key provisioning and revocation are integrator duties; (c) `TODO(author)` verify which automotive target boards have a documented open chain-of-trust bring-up with measured boot and anti-rollback enabled together; (d) `TODO(author)` check ISO/SAE 21434-aligned evidence for open bootloaders before making any cybersecurity claim.

### 3.8 Zero-copy IPC and shared-memory patterns

**Mechanism.** S-CORE's Inter-process Communication feature (LoLa) uses two OS facilities: **shared memory for the heavy lifting of data exchange** and **message passing as the notification mechanism**. It is optimised for microkernel-style OS targets and is intended to support mixed-criticality systems by implementation choices and safety mechanisms that preserve freedom from interference between processes of different integrity levels. Security goals are confidentiality, integrity and availability *per criticality level* ([S13]). At the framework level, zero-copy is a stated performance requirement, tracing must itself be zero-copy and binding-agnostic, and the public API is binding-agnostic so that IPC, SOME/IP and DDS can be selected by deployment configuration ([S14]). Communication framework support is documented up to ASIL-B, with ASIL-D extension explicitly out of scope for now ([S14]).

This is the strongest "technique implemented in an open project" case in the catalogue: [NG2](./NG2_score.md) records `score::mw::com` with the LoLa binding, `score::memory::shared` and `score::message_passing`, with zero-copy shared-memory IPC described in the 0.5 note and v1.0 integration tests covering multi-module startup and crash recovery. But the absence of a published worst-case latency or a certified FFI argument keeps evidence at partial.

**Status:** S:yes (official S-CORE feature/architecture documents). I:yes (S-CORE IPC/SHM modules in released platform artefacts). E:partial (0.5 QNX QEMU integration tests and v1.0 platform integration tests per NG2; no published latency bound or independent FFI assessment found).

**Source evidence (accessed 2026-12-20):** [S13] [S14]; [NG2](./NG2_score.md).

**Open component:** NG2 (S-CORE Communication/IPC), NG4 (OS shared-memory and message-passing primitives), NG5 (zero-copy-aware tracing and latency tests).

**Book problems addressed:** FFI on Adaptive [W2-004](../W2_autosar_middleware.md#w2-004), ASIL ceiling [W2-018](../W2_autosar_middleware.md#w2-018), memory wall on shared SoCs [G1-017](../G1_semiconductor_hardware.md#g1-017), vECU fidelity [W4-019](../W4_toolchain_standards.md#w4-019).

**Limits / TODO(author):** (a) LoLa is described as optimised for a microkernel-style OS; portability to a generic Linux process model needs verification; (b) "zero-copy" removes data copies, not scheduling or cache interference; (c) `TODO(author)` locate a published worst-case or percentile latency measurement for the shipped LoLa binding on a named open target; (d) `TODO(author)` check the IPC safety work products referenced by the S-CORE docs for an FFI argument against ASIL-D neighbours.

### 3.9 Evidence generation and reuse

**Mechanism.** Reusable evidence has three layers:

1. **Argument structure.** Goal Structuring Notation (GSN) decomposes a top-level claim into goals, strategies, solutions and context. The Safety Critical Systems Club hosts the GSN standardisation work, its pattern catalogue, and a liaison with the OMG Structured Assurance Case Metamodel (SACM); the material is CC BY 4.0 licensed ([S37]). A pattern is a reusable argument template; reusing it does not by itself make the instantiated case valid.
2. **Evidence in the repository.** Eclipse Trustable Software Framework stores claims, evidence and *requests* as statements in a git repository; they form a directed acyclic graph in which Expectations are supported by Assertions and ultimately by Evidence referencing artefacts (files or results of automated processes). TSF releases v0.1.0–v0.5.0 are listed for 2026 ([S39]). [Chapter 24 §24.9](../book/part4_ch24_opensource_tools.md) records a positive independent functional-safety assessment of TSF framed as IEC 61508 SIL 3 with ISO 26262 compatibility, carried out by an independent assessment body in a Tier-2 role — a framework assessment, not a product certificate.
3. **Conformance and governance.** Eclipse S-CORE Verified exercises a candidate distribution against an open, versioned suite derived from the upstream S-CORE codebase: API behaviour, runtime characteristics, integration contracts and traceable identity to a stated upstream version; the project is Incubating and Apache-2.0 ([S38]). The Eclipse Foundation Functional Safety Process v1.0 distinguishes assessment (result: a report owned by the foundation) from certification (only the foundation can seek certification of a project's products, while adopters may certify their own products; both efforts must be funded) ([S40]). S-CORE v1.0 ships module verification reports and SBOM artefacts, but withholds a safety argumentation and performed safety assessment ([S48], [NG2](./NG2_score.md)).

**Status:** S:yes (GSN/SACM, TSF statement model, EFFSP, Verified suite description). I:partial (TSF with releases; Verified project Incubating; S-CORE verification reports shipped). E:partial (TSF framework assessment; S-CORE interim *process* assessment; no product safety certificate found for the open stack).

**Source evidence (accessed 2026-12-20):** [S37] [S38] [S39] [S40] [S48]; [Chapter 24](../book/part4_ch24_opensource_tools.md).

**Open component:** NG2 (S-CORE Verified, verification reports, SBOM), NG5 (TSF-style git-resident evidence, CI evidence collection), NG3 (AUTOSAR conformance baseline).

**Book problems addressed:** ISO 26262 overhead [W4-011](../W4_toolchain_standards.md#w4-011), open-toolchain evidence gap [W4-025](../W4_toolchain_standards.md#w4-025), qualified CI/tool evidence [W4-020](../W4_toolchain_standards.md#w4-020), traceability [W4-007](../W4_toolchain_standards.md#w4-007), test-evidence aggregation [W3-032](../W3_testing_validation.md#w3-032).

**Limits / TODO(author):** (a) An open suite proves conformance to a declared baseline, not fitness for a safety item; (b) S-CORE Verified was Incubating on 2026-12-20, so suite stability must be checked per version; (c) `TODO(author)` read the interim audit summary and process-description v2.3.0 release note directly to confirm the reported open-action counts; (d) `TODO(author)` determine whether any adopter has published a GSN/safety case built from TSF evidence for an open-stack product.

### 3.10 AI/ML component assurance in an open stack

**Mechanism.** Two assurance objects must be kept separate, as [Chapter 30 §30.5](../book/part5_ch30_ai_native.md), [Chapter 32 §32.6](../book/part5_ch32_physical_ai.md) and [Chapter 31 §31.6](../book/part5_ch31_agentic_systems.md) establish:

- **(a) AI in the vehicle** — perception/planning/control elements. ISO/PAS 8800:2024 was published 2024-12-13 as a Publicly Available Specification (not a full International Standard), complementing ISO 26262 and ISO 21448 (SOTIF) for safety-related AI in series-production road vehicles; a follow-on ISO 8800 series is under development as Approved Work Items ([S41], [S42]). Certification precedent, especially at higher ASILs, remains unresolved in the research record.
- **(b) AI-assisted engineering** — tools that generate or check requirements, code, configuration and tests. ISO/PAS 8800 explicitly does not provide guidelines for software tools that use AI methods, so case (b) is governed instead by general frameworks such as ISO/IEC 42001 and the NIST AI RMF, plus tool-confidence evidence under ISO 26262-8 with human safety-case ownership retained ([S43], [S44]). The NIST AI RMF Core organises risk work into Govern, Map, Measure and Manage functions; it is voluntary and does not certify a tool.

On the standards/execution side, AUTOSAR Adaptive R25-11 introduced a Safe Hardware Acceleration functional cluster (parallel execution to accelerators with device status monitoring, asynchronous error handling and a timeout-based locking concept) and a Hardware Test Manager at requirements level for DSP/GPU/NPU-class accelerators ([S45], [S46]); these are partial answers and the specifications themselves state that the API alone cannot provide the required safety level. S-CORE documents an AI Platform feature with an ASIL_B classification in its feature tables, and [NG2](./NG2_score.md) flags the meaning of that metadata as unresolved.

For an open stack, the transferable technique is to treat an ML component as an *item with a bounded ODD*, require data/model/scenario traceability, wrap it with independent monitors and fallbacks, and keep the safety argument human-owned — while refusing to let an AI-assisted engineering tool become its own verifier.

**Status:** S:yes (ISO/PAS 8800; ISO/IEC 42001; NIST AI RMF; AUTOSAR R25-11 accelerator specs). I:partial (S-CORE AI Platform feature; no open assurance runtime identified). E:none found for certification of an AI/ML component in an open stack.

**Source evidence (accessed 2026-12-20):** [S41] [S42] [S43] [S44] [S45] [S46]; [S47] for the S-CORE feature classification; Chapters [30](../book/part5_ch30_ai_native.md), [31](../book/part5_ch31_agentic_systems.md), [32](../book/part5_ch32_physical_ai.md), [33](../book/part5_ch33_autonomous_workflows.md).

**Open component:** NG2 (AI Platform, Orchestrator monitors and error paths), NG3 (Safe Hardware Acceleration / Hardware Test Manager baseline), NG5 (provenance capture, dataset/model traceability, governance gates).

**Book problems addressed:** AI-generated code safety/certification gap [W5-019](../W5_skills_ai.md#w5-019), AI tooling trust [W4-030](../W4_toolchain_standards.md#w4-030), ML requirements/traceability [W1-004](../W1_requirements_system.md#w1-004), scenario coverage [W3-018](../W3_testing_validation.md#w3-018), ADAS perception lifecycle [G2-001](../G2_vehicle_domains.md#g2-001), real-time AI on shared accelerators [G2-022](../G2_vehicle_domains.md#g2-022), AI governance absence [W5-025](../W5_skills_ai.md#w5-025).

**Limits / TODO(author):** (a) Direct fetch of the ISO pages returned HTTP 403 on 2026-12-14 (recorded in the book) and again on 2026-12-20; the publication facts above are therefore taken from the book's cited ISO page metadata and must be re-confirmed against the live page before publication; (b) the follow-on ISO 8800 documents were not re-fetched; (c) `TODO(author)` find any open-tool chain that produces tool-confidence evidence acceptable to an assessor for case (b); (d) `TODO(author)` check whether S-CORE's AI Platform documentation defines concrete monitor/fallback interfaces rather than a classification label.

## 4. Maturity matrix

Legend: **Y** = evidenced in primary sources for the named open component; **P** = partially present (design/draft/reference implementation, or evidence with a stated caveat); **N** = not found in the sources reviewed; **—** = not applicable. "Y" never means certified, production-ready or field-proven.

| Technique | S: specified | I: open implementation | E: evidence | Strongest evidence actually found |
|---|---|---|---|---|
| 1 Signal-to-service gateway | Y | P | N | AUTOSAR translation/TIMEX specs; S-CORE gateway feature document |
| 2 SOME/IP vs DDS discovery | Y | P | N | AUTOSAR SOME/IP-SD PRS; OMG DDS 1.4; S-CORE multi-binding design |
| 3 Partitioning / FFI / E2E | Y | P | P | AUTOSAR OS/E2E specs; Jailhouse; S-CORE interim process assessment |
| 4 Determinism / timing verification | Y | P | P | TIMEX specs; PREEMPT_RT kernel docs; S-CORE orchestration design |
| 5 Configuration-as-code | P | P | P | OpenBSW proposal/CI; S-CORE config model draft and config module |
| 6 Software clusters / UCM rollback | Y | P | P | AUTOSAR UCM state machine; MCUboot revert/resume design |
| 7 Secure boot / chain of trust | P | Y | P | U-Boot FIT signature docs; MCUboot image TLV/security-counter docs |
| 8 Zero-copy IPC / shared memory | Y | Y | P | S-CORE LoLa feature and shipped IPC modules; 0.5/v1.0 integration tests |
| 9 Evidence generation and reuse | Y | P | P | GSN/SACM; TSF releases and assessment; S-CORE Verified (Incubating) |
| 10 AI/ML assurance | Y | P | N | ISO/PAS 8800 (PAS), NIST AI RMF, AUTOSAR R25-11 accelerator specs |

Reading of the matrix: the open stack is strongest where the technique is a **software mechanism in a shipped module** (zero-copy IPC, bootloader verification) and weakest where the technique requires **an assessable argument across organisational boundaries** (gateway timing budgets, end-to-end timing proof, AI assurance). The middle column is consistently "P", which is the honest summary of the current open ecosystem: mechanisms are being implemented, but conformance and safety evidence lag.

## 5. Relation to NG6 architecture and NG9 use cases

[NG6 (target architecture)](./NG6_target_architecture.md) and [NG9 (feature use cases)](./NG9_feature_use_cases.md) were written in parallel and are now present in `research/next_generation/`; the relations below were reconciled against those documents (NG6 §3–§4, NG9 use-case catalogue) on 2026-12-20.

Relations (reconciled):

- **NG6 → NG10.** An open target architecture can only place a technique in a layer if the technique has an owner. §3 suggests: MCU rung (NG1/OpenBSW) for safety-shell mechanisms, bootloader and signal sources; HPC rung (NG2/S-CORE) for zero-copy IPC, E2E gateway and orchestration; POSIX/virtualisation rung (NG4) for PREEMPT_RT and partitioning; tooling plane (NG5) for configuration validation, evidence capture and conformance runs. NG6 must not assign an ASIL-bearing role to a component whose column I is "P" and column E is "N" without an explicit adopter-side evidence duty.
- **NG10 → NG9.** Use cases that cross Classic/Adaptive boundaries consume technique 1; connected services consume 2; zonal/HPC consolidation consumes 3 and 4; OTA-driven use cases consume 6 and 7; ADAS/ML use cases consume 10. A use case should not be marked "feasible with open components" unless both its technique rows have at least partial implementation *and* the evidence gap is stated.
- **Back to the book.** The techniques map onto the root-cause families in [Chapter 36](../book/part6_ch36_root_cause_analysis.md): RC-1 (fragmentation) is attacked by 5 and 9, RC-2 (late discovery) by 1, 4 and 5, RC-5 (manual compliance) by 9, RC-6 (timing) by 1, 3 and 4, RC-7 (fidelity) by 9, and RC-8 (AI trust) by 10. This is a mapping of *mechanisms to causes*, not a claim that any root cause is resolved.

## 6. Gaps and TODOs

1. `TODO(author)` Find a machine-checkable bridge from TIMEX event chains to an open timing-verification tool; none was identified.
2. `TODO(author)` Establish whether any open signal-to-service gateway demonstrates atomic signal-group routing and published timing behaviour.
3. `TODO(author)` Benchmark SOME/IP-SD versus DDS discovery on one open stack with raw traces, rather than restating lab figures from the book.
4. `TODO(author)` Verify FFI evidence on the production VM mix rather than a reference workload.
5. `TODO(author)` Determine whether any open E2E implementation has been independently assessed.
6. `TODO(author)` Clamp down the PREEMPT_RT claim to the architectures and kernel versions actually supported, and record measured open-stack latency under congestion.
7. `TODO(author)` Check whether an open TIMEX-consistent configuration can round-trip to a named AUTOSAR release without semantic loss.
8. `TODO(author)` Identify or build an open semantic three-way merge for ARXML and record its coverage.
9. `TODO(author)` Clarify the brief's term "OCM": no distinct specification was found; reviewed terms are UCM, V-UCM and UCM Master.
10. `TODO(author)` Find an open UCM implementation, or record explicitly that open rollback currently stops at the bootloader layer.
11. `TODO(author)` Document a measured open chain-of-trust bring-up on a named automotive target, including anti-rollback.
12. `TODO(author)` Obtain a published worst-case or percentile latency figure for the shipped S-CORE LoLa binding.
13. `TODO(author)` Read the IPC safety work products referenced by the S-CORE docs for an FFI argument against ASIL-D neighbours.
14. `TODO(author)` Read the interim audit summary and process-description v2.3.0 release note directly to confirm reported open-action counts.
15. `TODO(author)` Re-check the ISO/PAS 8800 ISO pages (HTTP 403 on 2026-12-14 and 2026-12-20) and the ISO 8800 follow-on AWIs against the live pages.
16. `TODO(author)` Determine what monitor/fallback interfaces the S-CORE AI Platform feature actually defines, beyond its classification label.
17. Resolved 2026-12-20: §5 now links [NG6](./NG6_target_architecture.md) and [NG9](./NG9_feature_use_cases.md) explicitly; retained here as a reconciliation record.
18. `TODO(author)` Reclassify any "P" cell in §4 to "Y" or "N" only with a named artefact and an access date; do not upgrade on roadmap language.

## 7. Sources (accessed 2026-12-20)

All URLs below were located or fetched during this research; the date in parentheses is the publication/change-history date where the source states one, otherwise the access date. Where direct PDF/ISO fetching was unsupported or returned HTTP 403, the annotation says so and the claim is marked accordingly in §3.

- **[S1]** AUTOSAR, *Specification of Timing Extensions for Classic Platform*, R25-11, document 411, change history 2025-11-27 — https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TPS_TimingExtensions.pdf
- **[S2]** AUTOSAR, *Specification of Timing Extensions for Adaptive Platform*, R24-11, document 968, change history 2024-11-27 — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TPS_TimingExtensions.pdf
- **[S3]** AUTOSAR, *Requirements on Timing Extensions*, R24-11 — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_TimingExtensions.pdf
- **[S4]** AUTOSAR, *SOME/IP Service Discovery Protocol Specification*, R25-11, document 802, change history 2025-11-27 — https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf
- **[S5]** AUTOSAR, *SOME/IP Protocol Specification*, R25-11, document 696 — https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf
- **[S6]** OMG, *About the Data Distribution Service Specification Version 1.4*, publication March 2015 — https://www.omg.org/spec/DDS/1.4/About-DDS
- **[S7]** OMG, *Data Distribution Service v1.4 PDF*, formal/2015-04-10, April 2015 — https://www.omg.org/spec/DDS/1.4/PDF/
- **[S8]** OMG / DDS Foundation, DDS PSIG and standard-family pages: decentralised discovery, rich QoS, DDSI-RTPS wire protocol — https://www.omg.org/dds/ ; https://www.dds-foundation.org/omg-dds-standard/
- **[S9]** AUTOSAR, *Layered Software Architecture*, R25-11 (signal-to-service translation) — https://autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf
- **[S10]** AUTOSAR, *System Template*, R19-11, 2019-11-28 (added Signal-To-Service Translation; alternative timing properties) — https://autosar.org/fileadmin/standards/R19-11/CP/AUTOSAR_TPS_SystemTemplate.pdf
- **[S11]** AUTOSAR, *Methodology for Adaptive Platform*, R20-11 (Signal-to-Service Translation description) — https://www.autosar.org/fileadmin/standards/R20-11/AP/AUTOSAR_TR_AdaptiveMethodology.pdf
- **[S12]** Eclipse S-CORE, *SOME/IP-Gateway feature* (feature request; IPC↔SOME/IP mapping, service discovery, E2E in ASIL-B context, QM stack) — https://eclipse-score.github.io/score/main/features/communication/some_ip_gateway/index.html
- **[S13]** Eclipse S-CORE, *Inter-process Communication feature* (LoLa; shared memory + message passing; FFI; security goals) — https://eclipse-score.github.io/score/main/features/communication/ipc/index.html
- **[S14]** Eclipse S-CORE, *Communication feature* (binding-agnostic API, multi-binding, zero-copy, runtime discovery, ASIL-B support) — https://eclipse-score.github.io/score/main/features/communication/index.html
- **[S15]** Eclipse S-CORE, *Orchestration feature* (Executor/Orchestrator, cause-effect chains, timing contracts, observability; analysers out of scope) — https://eclipse-score.github.io/score/main/features/orchestration/index.html
- **[S16]** Eclipse S-CORE, *Configuration Model* (draft, QM; JSON Schema/FlatBuffers, validation engine, open issues) — https://eclipse-score.github.io/score/main/features/configuration/config_model/index.html
- **[S17]** AUTOSAR, *Specification of SW-C End-to-End Communication Protection Library*, R26-11, document 428, change history 2026-11-26 — https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf
- **[S18]** AUTOSAR, *E2E Protocol Specification*, R22-11 (profiles, CRC/counters/data IDs/timeouts) — https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
- **[S19]** AUTOSAR, *Requirements on E2E*, R26-11 (abstract mechanisms for ISO 26262:2018) — https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf
- **[S20]** AUTOSAR, *Overview of Functional Safety Measures in AUTOSAR*, R23-11 (memory partitioning; FFI limits) — https://autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf
- **[S21]** AUTOSAR, *Requirements on Operating System*, R24-11 (partitioning OS-Applications by memory) — https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_RS_OS.pdf
- **[S22]** *Jailhouse* project README (Linux-based partitioning hypervisor; cells; no overcommitment; no scheduling; bare-metal after activation) — https://github.com/siemens/jailhouse
- **[S23]** *Certify the Uncertified: Towards Assessment of Virtualization for Mixed-criticality in the Automotive Domain*, arXiv:2205.12596 (2022) — https://arxiv.org/html/2205.12596v1
- **[S24]** The Linux Kernel documentation, *Theory of operation* (PREEMPT_RT: rtmutex, threaded interrupts, `SCHED_FIFO`/`SCHED_RR`, throttling) — https://www.kernel.org/doc/html/latest/core-api/real-time/theory.html
- **[S25]** The Linux Kernel documentation, *Real-Time Kernel configuration* (fatal/severe config expectations, e.g. `CONFIG_PREEMPT_RT`) — https://docs.kernel.org/core-api/real-time/kernel-configuration.html
- **[S26]** Linux v6.12 `kernel/Kconfig.preempt` (`CONFIG_PREEMPT_RT` description) — https://raw.githubusercontent.com/torvalds/linux/v6.12/kernel/Kconfig.preempt
- **[S27]** Linux Kernel Newbies, *Linux 6.12*, published 2024-12-13; release dated 2024-11-17 (RT patchset merged) — https://kernelnewbies.org/Linux_6.12
- **[S28]** Realtime Linux community, *Getting Started with PREEMPT_RT Guide*, 2025-08-07 (mainline 6.12 scope; patch queue for more architectures) — https://realtime-linux.org/getting-started-with-preempt_rt-guide/
- **[S29]** Eclipse Foundation, *Eclipse OpenBSW proposal*, 2024-05-25 (configuration-as-code thesis; "not complete or production ready") — https://projects.eclipse.org/proposals/eclipse-openbsw
- **[S30]** Eclipse OpenBSW, repository README (C++/CMake/Bazel, modules, CI/roadmap) — https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/README.md
- **[S31]** AUTOSAR, *Specification of Update and Configuration Management*, AP R25-11 (three phases, software cluster lifecycle, dependency check, revert) — https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf
- **[S32]** AUTOSAR, *Specification of Vehicle Update and Configuration Management*, AP R26-11 — https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf
- **[S33]** AUTOSAR, *Requirements on Update and Configuration Management*, AP R26-11 (authenticity/integrity, dependency check, recovery) — https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf
- **[S34]** AUTOSAR, *Methodology for Adaptive Platform*, AP R25-11 (software cluster design) — https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_Methodology.pdf
- **[S35]** U-Boot project, *FIT Signature Verification*, v2025.01 (signed configurations, public key, hashed nodes) — https://docs.u-boot.org/en/v2025.01/usage/fit/signature.html ; *Verified Boot* — https://docs.u-boot-project.org/en/latest/usage/fit/verified-boot.html
- **[S36]** MCUboot, *Design* (image TLVs: SHA, signature, KEYHASH, security counter; slots; test/permanent/revert swap types; resumable swap status; multi-image dependencies) — https://docs.mcuboot.com/design.html ; project page — https://mcuboot.com/design/
- **[S37]** Safety Critical Systems Club, *Goal Structuring Notation* (GSN standardisation, pattern catalogue, SACM liaison, CC BY 4.0) — https://scsc.uk/gsn
- **[S38]** Eclipse Foundation, *Eclipse S-CORE Verified project page* (versioned conformance suite, traceable identity, Incubating, Apache-2.0) — https://projects.eclipse.org/projects/automotive.score-verified
- **[S39]** Eclipse Foundation, *Eclipse Trustable Software Framework project page* (claims/evidence/requests DAG in git; 2026 releases v0.1.0–v0.5.0) — https://projects.eclipse.org/projects/technology.tsf
- **[S40]** Eclipse Foundation, *Functional Safety Process v1.0* (December 2025; assessment report vs certification; adopter rights; funding) — https://www.eclipse.org/projects/effsp/
- **[S41]** ISO, *ISO/PAS 8800:2024 — Road vehicles — Safety and artificial intelligence*, standard 83303; direct fetch returned HTTP 403 on 2026-12-20 (publication facts as recorded in Chapters 30/31/32, accessed 2026-12-14) — https://www.iso.org/standard/83303.html
- **[S42]** ISO, *ISO/AWI 8800-1* — https://www.iso.org/standard/94070.html ; *ISO/AWI 8800-2* — https://www.iso.org/standard/94071.html (follow-on work items; not re-fetched)
- **[S43]** ISO, *ISO/IEC 42001* (AI management system), standard 81230 — https://www.iso.org/standard/81230.html
- **[S44]** NIST, *AI Risk Management Framework — AI RMF Core* (Govern, Map, Measure, Manage; voluntary) — https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- **[S45]** AUTOSAR, *Specification of Safe Hardware Acceleration*, AP R25-11 — https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_SafeHardwareAcceleration.pdf
- **[S46]** AUTOSAR, *Adaptive Platform Release Overview*, R25-11 (Safe Hardware Acceleration, Hardware Test Manager) — https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf
- **[S47]** Eclipse S-CORE, *feature and architecture documentation* (per-feature status/security/safety tables, incl. AI Platform) — https://eclipse-score.github.io/score/main/features/index.html ; https://eclipse-score.github.io/score/main/architecture/index.html
- **[S48]** Eclipse S-CORE, *Platform v1.0.0 release note* (interim process assessment, no safety argumentation/assessment, known quality deviations, verification reports, SBOM) — https://eclipse-score.github.io/reference_integration/v1.0.0/releases/release_note_score_v1_0.html

Local evidence used for the open-stack state: [NG0](./NG0_scope_method.md), [NG1](./NG1_openbsw.md), [NG2](./NG2_score.md) and [the topic index](./README.md); book chapters [8](../book/part2_ch8_autosar_middleware.md), [24](../book/part4_ch24_opensource_tools.md), [29](../book/part5_ch29_zonal_centralised.md), [30](../book/part5_ch30_ai_native.md), [31](../book/part5_ch31_agentic_systems.md), [32](../book/part5_ch32_physical_ai.md), [33](../book/part5_ch33_autonomous_workflows.md) and [36](../book/part6_ch36_root_cause_analysis.md).

---
*End of NG10.* See also: [Next-generation research index](./README.md) | [NG0 scope and method](./NG0_scope_method.md) | [NG1 OpenBSW](./NG1_openbsw.md) | [NG2 S-CORE](./NG2_score.md) | [Chapter 8 — AUTOSAR and middleware](../book/part2_ch8_autosar_middleware.md) | [Chapter 36 — Root-cause analysis](../book/part6_ch36_root_cause_analysis.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)
