---
id: NG9_feature_use_cases
title: "NG9 — Feature Use Cases and Engineering Techniques for the Open Next-Generation Stack"
type: report
summary: "Ten concrete automotive features mapped to open-stack layers, techniques and primary-source evidence."
layer: swc-application
tags: [open-platform, next-gen/architecture, domain/adas, domain/body-comfort, domain/powertrain, ota]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG9 — Feature Use Cases and Engineering Techniques for the Open Next-Generation Stack

## 1. Purpose

NG0–NG2 describe *what* an open next-generation stack is (Eclipse OpenBSW, Eclipse S-CORE, AUTOSAR Classic/Adaptive, Automotive Linux). This report grounds the "what would we actually build" question in **concrete vehicle features**. It catalogues ten use cases that an open stack would have to deliver, and for each one names the stack layers it crosses, the signal-versus-service and QM-versus-ASIL boundary, and the engineering pattern that makes it achievable.

The emphasis is on **techniques and patterns**, not vendor products. A pattern is recorded only where at least one primary source (standards body, official project documentation or open-source project documentation) supports it. Where the open stack has no evidence for a pattern, the report says so and adds `TODO(author)`.

This document is strictly additive to the problem-discovery records. It does not restate the book's problem catalogue; it links to the records that motivate each use case. It follows the [NG0 evidence rules](./NG0_scope_method.md) throughout: primary sources first, facts separated from project claims, no invented statistics or dates, OEM / Tier-1 / Tier-2 role language in prose (project, product and standards names retained), and no certification claim where none is published.

## 2. Method and evidence rule

1. Use cases were selected from the domains already catalogued in [G2](../G2_vehicle_domains.md), [G5](../G5_domain_deep_dive.md), [G3](../G3_cloud_fleet.md) and [W6](../W6_bootloader_flash.md), then adjusted to what primary sources actually support. The ten candidate use cases in the task brief all survived verification; two were sharpened (the cockpit case is now a QM/ASIL display-and-app lifecycle case, and the diagnostics case now explicitly includes the DoIP gateway role defined by ISO 13400-2).
2. Each use case carries: a feature definition; stack layers touched (Classic BSW / Adaptive / Linux / toolchain); the signal-vs-service or QM-vs-ASIL boundary; the technique or pattern; source evidence with URL and access date; motivating book record IDs; and honest gaps.
3. Evidence tiers follow NG0: *upstream fact* for published specifications and released project documentation; *project/association claim* for event and roadmap material; *no evidence* where nothing was found. Event demonstrations are labelled demonstrations, not production deployments.
4. Sources were located by web search and fetched on 2026-12-20; the [Sources](#sources-accessed-2026-12-20) section lists the real URLs with one-line annotations and publication dates where the source states one. Relative links and anchors were checked with `research/_local/tools/check_links.py`.
5. Safety caution: a documented ASIL classification of a *feature* or a *process assessment* is never converted into a product safety certificate. S-CORE v1.0, for example, explicitly withholds a safety argumentation and carries known quality deviations [S7]; that status is preserved here.

## 3. Use-case catalogue

### 3.0 Comparison table

| UC | Feature | Domain | Layers touched | Boundary | Core pattern | Motivating records |
|---|---|---|---|---|---|---|
| [UC-1](#uc-1-zonal-body-control-consolidation-with-ota) | Zonal body consolidation + field update | Body / zonal | Classic BSW, Linux/HPC, toolchain | CAN/LIN signals to HPC services; QM–ASIL-B, dependency-critical wake/power | Canonical I/O abstraction + load contract; per-VIN config digest; A/B update | [G5-005](../G5_domain_deep_dive.md#g5-005), [G5-025](../G5_domain_deep_dive.md#g5-025), [G5-027](../G5_domain_deep_dive.md#g5-027) |
| [UC-2](#uc-2-adaptive-adas-service-with-sotifasil-d-boundary) | Adaptive ADAS service with SOTIF/ASIL-D boundary | ADAS | Adaptive, S-CORE runtime, Linux/RT, toolchain | SOME/IP events vs ASIL-D motion; SOTIF insufficiency vs fault | Deterministic task chains; E2E protection; mirrored fail-operational service | [G5-013](../G5_domain_deep_dive.md#g5-013), [G5-014](../G5_domain_deep_dive.md#g5-014), [G2-001](../G2_vehicle_domains.md#g2-001) |
| [UC-3](#uc-3-hpc-service-oriented-cockpit-with-qmasil-coexistence) | HPC cockpit/IVI with QM/ASIL coexistence | Cockpit / IVI | Adaptive, Linux, containers/hypervisor, toolchain | QM IVI to ASIL-B telltale; FFI on shared SoC | Container partitions + SELinux + versioned service interfaces | [G5-018](../G5_domain_deep_dive.md#g5-018), [G5-021](../G5_domain_deep_dive.md#g5-021), [G5-030](../G5_domain_deep_dive.md#g5-030) |
| [UC-4](#uc-4-powertrain-calibration-and-emissions-data-updates) | Powertrain calibration + emissions-relevant updates | Powertrain | Classic BSW (XCP/NvM), bootloader, toolchain, cloud | A2L/XCP memory access, not services; ASIL-C/D torque vs compliance gate | Generic XCP slave + A2L; emission-relevance gate; RXSWIN traceability | [G5-011](../G5_domain_deep_dive.md#g5-011), [G2-004](../G2_vehicle_domains.md#g2-004), [W6-011](../W6_bootloader_flash.md#w6-011) |
| [UC-5](#uc-5-ecu-diagnostics-udsdoip-over-ethernet-gateway) | UDS/DoIP diagnostics through an Ethernet gateway | Diagnostics | Classic BSW/OpenBSW, Linux gateway, toolchain | Diagnostic request/response services carrying signal-level data; QM gateway to ASIL ECUs | DoIP discovery/routing; UDS session-layer independence; SOVD-to-UDS adapter | [G5-001](../G5_domain_deep_dive.md#g5-001), [W6-007](../W6_bootloader_flash.md#w6-007), [W6-016](../W6_bootloader_flash.md#w6-016) |
| [UC-6](#uc-6-fleet-cloud-telemetry-and-ota-campaign) | Fleet telemetry + OTA campaign | Cloud / fleet | Cloud backend, TCU/Linux, Adaptive UCM, bootloader | VSS signals to cloud services; safety-gated activation | SUMS/RXSWIN identity; SBOM eligibility; two-repository update; campaign state machine | [G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018), [G5-003](../G5_domain_deep_dive.md#g5-003) |
| [UC-7](#uc-7-secure-boot-and-rollback-in-the-bootloader) | Secure boot + rollback in bootloader | Boot / security | Bootloader/flash, MCU/HSM, Linux (A/B) | Security vs upgradability; ASIL-relevant boot path | Signature chain; anti-rollback counters; dual-bank A/B recovery | [W6-003](../W6_bootloader_flash.md#w6-003), [W6-005](../W6_bootloader_flash.md#w6-005), [W6-009](../W6_bootloader_flash.md#w6-009) |
| [UC-8](#uc-8-silhil-regression-for-an-ai-perception-function) | SIL/HIL regression for AI perception | ADAS / test | Toolchain, S-CORE FEO, Linux/HIL | QM model vs ASIL monitor; statistical SOTIF assurance | Recorded task-chain reprocessing; scenario generation; AI assurance argument | [G2-001](../G2_vehicle_domains.md#g2-001), [G5-014](../G5_domain_deep_dive.md#g5-014), [G5-015](../G5_domain_deep_dive.md#g5-015) |
| [UC-9](#uc-9-autosar-signal-to-service-migration-of-a-legacy-ecu) | Signal-to-service migration of a legacy ECU | Middleware | Classic RTE/BSW, Adaptive ara::com, toolchain | The signal↔service boundary itself; E2E across it | S2S translation; E2E protection; versioned interfaces; generated gateway config | [G5-001](../G5_domain_deep_dive.md#g5-001), [G5-003](../G5_domain_deep_dive.md#g5-003), [W2-002](../W2_autosar_middleware.md#w2-002) |
| [UC-10](#uc-10-linux-based-infotainment-app-lifecycle) | Linux infotainment app lifecycle | IVI | Linux (AGL/AutoSD), containers/systemd, toolchain | QM apps beside ASIL-B cluster; container/partition FFI | Containerised apps in immutable image; BlueChi orchestration; SELinux policy | [G5-017](../G5_domain_deep_dive.md#g5-017), [G5-019](../G5_domain_deep_dive.md#g5-019), [G5-020](../G5_domain_deep_dive.md#g5-020) |

<a id="uc-1-zonal-body-control-consolidation-with-ota" name="uc-1-zonal-body-control-consolidation-with-ota"></a>
### 3.1 UC-1 — Zonal body-control consolidation with OTA

**Feature definition.** Replace several distributed body ECUs with one zonal controller that owns lighting, wiper, seat, access and power-distribution I/O, and expose its state to a central compute node. In the public Eclipse SDV "Guardian Loop" demonstration, a child-presence risk is evaluated by a decision service on an Automotive Linux-based HPC image, and an OpenBSW-based zonal controller reacts by opening a window, running the fan or sounding an alarm [S24]. The update mechanism must then carry field fixes to both the HPC service and the zonal firmware without losing the vehicle's coding or personalisation.

**Layers touched.** Classic BSW / OpenBSW (BSP I/O, PWM, storage, lifecycle, UDS/DoCAN), Automotive Linux / AutoSD on the HPC (containers, orchestration), Adaptive or an open SOA for the decision service, and the toolchain (CI, HIL, variant/configuration management).

**Boundary.** The hard boundary is *signal-to-service*: per-pin PWM/ADC/GPIO signals become a service consumed by the HPC. Criticality is officially QM–ASIL-B for body functions, but wake, power distribution and access are preconditions for every other domain, so dependency criticality is higher than the per-function ASIL suggests. This is the QM/ASIL trade-off in [G5-006](../G5_domain_deep_dive.md#g5-006) and the dependency argument in [G5-008](../G5_domain_deep_dive.md#g5-008).

**Technique / pattern.** (a) A canonical I/O abstraction model with an explicit load/power contract per output, checked per trim variant; (b) a signal-to-service mapping record with an end-to-end timing budget and negative gateway tests; (c) a per-VIN configuration digest binding VIN, hardware, software and coding, with personalisation-restore tests across OTA version skew; (d) A/B or dual-bank software-cluster update with safe-state preconditions; (e) a vehicle-level wake/power contract with budgets and monitors. AUTOSAR's Adaptive Platform explicitly documents Signal-to-Service Translation as the mechanism for connecting Classic-supplied signals to service-oriented applications [S1].

**Source evidence.** Eclipse SDV Hackathon Chapter Four scenario description [S24] (event page, accessed 2026-12-20); Eclipse SDV 2025 year-in-review, which records the open-source project mix used in such prototypes [S25] (published 2025-12-18); Eclipse SDV hackathon challenge list, including the ADAS virtual lab and zero-copy transports [S9] (published 2025-08-19); AUTOSAR Adaptive Platform overview [S1] (accessed 2026-12-20); UN R156 safe-state and OTA-precondition requirements [S10] (published 2021-03-04).

**Book-record motivation.** [G5-005](../G5_domain_deep_dive.md#g5-005) (pin abstraction and load control), [G5-007](../G5_domain_deep_dive.md#g5-007) (variant/personalisation restore), [G5-008](../G5_domain_deep_dive.md#g5-008) (body as vehicle-level precondition), [G5-025](../G5_domain_deep_dive.md#g5-025) and [G5-027](../G5_domain_deep_dive.md#g5-027) (zonal consolidation and rollback), [G2-003](../G2_vehicle_domains.md#g2-003), [W6-008](../W6_bootloader_flash.md#w6-008).

**Open gaps / TODO(author).** The Guardian Loop is a hackathon demonstration, not a production zonal deployment; no open stack in the reviewed sources claims a certified zonal controller. TODO(author): find a primary source for a production zonal load-budget figure before quoting any number. TODO(author): check whether the demo's zonal firmware repository is complete enough to reuse as a reference integration.

<a id="uc-2-adaptive-adas-service-with-sotifasil-d-boundary" name="uc-2-adaptive-adas-service-with-sotifasil-d-boundary"></a>
### 3.2 UC-2 — Adaptive ADAS service with SOTIF/ASIL-D boundary

**Feature definition.** A forward-collision-warning or emergency-intervention function on high-performance compute consumes fused sensor inputs, publishes a decision as a service, and must degrade safely when it exits its operational design domain (ODD) or when perception performance is insufficient without any hardware fault. The 1.0 S-CORE platform integration tests include a replayed highway-lap forward-collision-warning demonstration [S7].

**Layers touched.** AUTOSAR Adaptive (ara::com, E2E, UCM), S-CORE runtime (Communication, Orchestration/Kyron, FEO), Automotive Linux or a safety OS with real-time scheduling, and the toolchain (scenario simulation, tracing).

**Boundary.** Two boundaries cross here. The *service boundary* is SOME/IP events and methods with E2E protection; the *safety boundary* splits ISO 26262 faults (ASIL-D motion path) from ISO 21448 SOTIF insufficiencies of the intended functionality, which explicitly excludes faults covered by ISO 26262 and cybersecurity threats [S5]. ISO/PAS 8800 then addresses AI-specific output insufficiencies, systematic errors and random hardware errors of AI elements [S6].

**Technique / pattern.** (a) Deterministic task chains with static activity-to-thread mapping, which S-CORE's FEO framework documents as a way to avoid non-deterministic execution-time variation [S8]; (b) E2E protection built into Adaptive Communication Management for events and methods [S2]; (c) a mirrored service on a second hardware unit for fail-operational designs, which AUTOSAR documents as an Adaptive capability [S1]; (d) a separate safety monitor and a defined degraded mode for ODD exit; (e) SOTIF verification/validation plus an ISO/PAS 8800 AI safety argument.

**Source evidence.** ISO 21448:2022 [S5] (published 2022-06); ISO/PAS 8800:2024 [S6] (published 2024-12); AUTOSAR Adaptive Platform [S1] and Communication Management SWS R26-11 [S2] (accessed 2026-12-20); Eclipse S-CORE FEO feature documentation [S8] (accessed 2026-12-20); S-CORE v1.0 release note [S7] (dated 2026-12-14).

**Book-record motivation.** [G5-013](../G5_domain_deep_dive.md#g5-013) (perception/fusion pipeline), [G5-014](../G5_domain_deep_dive.md#g5-014) (SOTIF plus ASIL-D, ODD exits, latency), [G5-016](../G5_domain_deep_dive.md#g5-016), [G2-001](../G2_vehicle_domains.md#g2-001), [G2-002](../G2_vehicle_domains.md#g2-002), [W7-014](../W7_asil_mixed_criticality_multicore.md#w7-014).

**Open gaps / TODO(author).** S-CORE v1.0 records a feature-level `ASIL_B` classification for FEO and an interim ISO 26262 *process* assessment, but no safety argumentation, no completed safety package and known quality deviations [S7]. TODO(author): verify the Adaptive ASIL ceiling recorded in [W2-003](../W2_autosar_middleware.md#w2-003) against the R26-11 safety documents. TODO(author): identify an open, versioned scenario catalogue with an agreed ODD-exit coverage metric; none was found in the reviewed primary sources.

<a id="uc-3-hpc-service-oriented-cockpit-with-qmasil-coexistence" name="uc-3-hpc-service-oriented-cockpit-with-qmasil-coexistence"></a>
### 3.3 UC-3 — HPC service-oriented cockpit with QM/ASIL coexistence

**Feature definition.** Run a digital cluster, head-up display and driver monitoring beside infotainment applications on one high-performance SoC. The telltale and display pipeline must remain ASIL-B while the media/navigation applications are QM, and both consume the same vehicle services.

**Layers touched.** AUTOSAR Adaptive or S-CORE service middleware, Automotive Linux (AutoSD or AGL), containers/partitions and possibly a hypervisor, and CI/toolchain for interface and release gating.

**Boundary.** The QM/ASIL boundary is the display and IPC path: QM applications must not interfere with ASIL-B telltales. The service boundary is between IVI consumers and safety-relevant producers, where interface changes can silently change semantics across software versions. AutoSD documents mixed-criticality architecture with containers and partitioning, and distinguishes root and QM partitions [S16][S17].

**Technique / pattern.** (a) Containerised applications embedded in an immutable OS image, with UNIX-domain-socket and shared-memory IPC between root and QM partitions [S16]; (b) SELinux policies and systemd/BlueChi service orchestration [S17][S18]; (c) one centrally managed service registry with an N-version compatibility matrix and negotiation/fallback tests before release; (d) display-pipeline integrity checks and rendering deadlines owned by the safety partition; (e) zero-copy shared-memory IPC where the platform supports it, which AUTOSAR lists among Adaptive communication bindings [S3].

**Source evidence.** AutoSD "Embed applications" documentation [S16] and "Features and concepts" [S17] (accessed 2026-12-20); AutoSD "Discover" note that safety documents are not part of the upstream preview [S18]; Automotive Grade Linux project page and AGL SoDeV reference-platform announcement [S19] (page updated 2026-10-01); AUTOSAR Adaptive Platform design explanation [S3] (R26-11).

**Book-record motivation.** [G5-017](../G5_domain_deep_dive.md#g5-017), [G5-018](../G5_domain_deep_dive.md#g5-018), [G5-021](../G5_domain_deep_dive.md#g5-021), [G5-022](../G5_domain_deep_dive.md#g5-022), [G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030), [W7-005](../W7_asil_mixed_criticality_multicore.md#w7-005).

**Open gaps / TODO(author).** AutoSD is documented as an in-development preview whose product-level safety documents are not public [S18]; AGL SoDeV is a reference platform, not a certification [S19]. No open hypervisor qualification evidence was found. TODO(author): determine whether any open container runtime has published freedom-from-interference evidence acceptable for an ASIL-B display path. TODO(author): recheck the S-CORE feature-level classification table for the diagnostic and OS features (recorded as QM and invalid respectively in NG2) before mapping them onto this use case.

<a id="uc-4-powertrain-calibration-and-emissions-data-updates" name="uc-4-powertrain-calibration-and-emissions-data-updates"></a>
### 3.4 UC-4 — Powertrain calibration and emissions data updates

**Feature definition.** Update engine/aftertreatment calibration maps in the field for drivability, durability or security reasons, while proving that type-approval-relevant behaviour is unchanged or re-approved. Calibration data are large, variant-specific and emission-relevant.

**Layers touched.** Classic BSW (XCP, NvM, DCM, memory stack), bootloader/flash, calibration toolchain and cloud release infrastructure.

**Boundary.** This is deliberately a *data/memory boundary*, not a service boundary: ASAM MCD-1 XCP uses address-oriented read/write access, with parameter addresses and properties described in the A2L file standardised by ASAM MCD-2 MC, so the ECU needs only a generic XCP slave stack [S20]. The safety boundary is ASIL-C/D torque and speed monitoring, and the regulatory boundary is emission/OBD compliance [G5-010].

**Technique / pattern.** (a) A generic XCP slave plus version-bound A2L description so calibration tasks do not require recompiling application code [S20][S21]; (b) an emission-relevance classification gate in the update pipeline, tracing each calibration baseline to its software-update record; (c) RXSWIN traceability and tamper-evidence checks as release gates, which UN R156 requires to be uniquely identifiable, readable via a standard interface and protected against unauthorised modification [S10]; (d) protected calibration authentication to distinguish workshop updates from tampering.

**Source evidence.** ASAM MCD-1 XCP datasheet and wiki [S20] (version 1.5.0, dated 2017-11-30); AUTOSAR Specification of Module XCP R21-11 [S21] (published 2021-10-25); UN R156 [S10] (published 2021-03-04); ISO 24089:2023 [S11] (published 2023-02).

**Book-record motivation.** [G2-004](../G2_vehicle_domains.md#g2-004) (calibration and emissions complexity), [G5-009](../G5_domain_deep_dive.md#g5-009) (torque path), [G5-010](../G5_domain_deep_dive.md#g5-010) (safety/OBD monitor interplay), [G5-011](../G5_domain_deep_dive.md#g5-011) (emission-relevant updates), [G5-012](../G5_domain_deep_dive.md#g5-012), [W6-011](../W6_bootloader_flash.md#w6-011).

**Open gaps / TODO(author).** ISO 24089 is technology-neutral and does not prescribe how to classify a calibration change [S11]. TODO(author): find a primary source defining an emission-relevance classification rule that survives type-approval audit; none was found. TODO(author): verify how RXSWIN is represented in any open toolchain before claiming tool support.

<a id="uc-5-ecu-diagnostics-udsdoip-over-ethernet-gateway" name="uc-5-ecu-diagnostics-udsdoip-over-ethernet-gateway"></a>
### 3.5 UC-5 — ECU diagnostics UDS/DoIP over Ethernet gateway

**Feature definition.** A workshop or backend tester reaches ECUs behind a vehicle gateway over Ethernet: discover the vehicle, establish a DoIP connection, route diagnostic messages to sub-components, and run UDS services for data read, DTC handling, routine control and flash transfer.

**Layers touched.** Classic BSW / OpenBSW (`uds`, `doip`, `docan`, transport, routing), an Automotive Linux or S-CORE gateway on the central compute node, and diagnostic toolchain/CI.

**Boundary.** Diagnostic services are request/response *services* over IP, but they carry signal-level data and reach ASIL ECUs; the gateway is therefore QM infrastructure with a safety-dependent routing function. ISO 14229-2 provides a common session layer that keeps UDS independent of transport protocols including DoIP and DoCAN [S13].

**Technique / pattern.** (a) DoIP mandatory features — IP address assignment, vehicle announcement/discovery, basic status retrieval, connection establishment, routing to sub-components and error handling — with TLS and firewalling as optional features [S14]; (b) UDS application-layer services kept transport-independent via the ISO 14229-2 session layer [S12][S13]; (c) a SOVD gateway plus a classic diagnostic adapter translating to UDS over DoIP, as shipped in S-CORE v1.0, with the caveat that the showcase uses development credentials [S7]; (d) conformance testing of session transitions and flow-control timing across tool and ECU combinations.

**Source evidence.** ISO 14229-1:2026 [S12] (published 2026-06) and ISO 14229-2:2021 [S13] (published 2021-10); ISO 13400-2:2025 [S14] (published 2025-06); S-CORE v1.0 release note [S7] (dated 2026-12-14); OpenBSW module and diagnostics documentation as recorded in [NG1](./NG1_openbsw.md).

**Book-record motivation.** [G5-001](../G5_domain_deep_dive.md#g5-001) (gateway correctness and timing), [G5-004](../G5_domain_deep_dive.md#g5-004) (integration contract), [W6-007](../W6_bootloader_flash.md#w6-007) (UDS flash sequencing), [W6-016](../W6_bootloader_flash.md#w6-016) (session transition to bootloader), [W4-032](../W4_toolchain_standards.md#w4-032).

**Open gaps / TODO(author).** The S-CORE diagnostics showcase verifies gateway-to-adapter discovery only, not a real ECU or diagnostic operation, and uses development credentials [S7]. TODO(author): confirm whether authentication was hardened after v1.0. TODO(author): determine whether the OpenBSW DoIP version in the reference app (recorded as version 2 to ISO 13400-2:2012 in NG1) has been updated toward ISO 13400-2:2025.

<a id="uc-6-fleet-cloud-telemetry-and-ota-campaign" name="uc-6-fleet-cloud-telemetry-and-ota-campaign"></a>
### 3.6 UC-6 — Fleet cloud telemetry and OTA campaign

**Feature definition.** A backend determines per-vehicle eligibility, stages an update, monitors installation, and can restore a previous version or a safe state after failure; the same backend ingests telemetry for diagnostics and product improvement.

**Layers touched.** Cloud/backend (outside the ECU), vehicle TCU and Linux connectivity, Adaptive UCM or an open software-cluster manager, bootloader/flash, and release toolchain.

**Boundary.** Vehicle signals (for example COVESA VSS signals [S22]) become cloud services and campaign state; the critical boundary is the safety gate on activation — UN R156 requires that an OTA update not affect safety while driving, that the vehicle have enough power to complete the update and any recovery, and that the previous version or a safe state be restorable [S10].

**Technique / pattern.** (a) Software identity (RXSWIN, integrity validation data) as a first-class entity with an auditable register before and after each update [S10]; (b) SBOM-driven eligibility and a dry-run campaign simulation; (c) two-repository update architecture — an Image repository and a Director repository — with release counters and hardware identifiers to prevent rollback and incompatible installs [S15]; (d) campaign state machine with checkpoints and cross-ECU rollback orchestration; (e) a common signal catalog with overlay and serialisation profiles for telemetry [S22].

**Source evidence.** UN R156 [S10] (published 2021-03-04); ISO 24089:2023 [S11] (published 2023-02); ISO/PAS 25090:2026 on vehicle configuration information [S23] (published 2026-10); Uptane Standard 2.1.0 [S15] (released 2023-06-27 per project history) and Uptane deployment best practices [S26] (accessed 2026-12-20); COVESA VSS documentation [S22] (accessed 2026-12-20).

**Book-record motivation.** [G3-001](../G3_cloud_fleet.md#g3-001) (campaign orchestration), [G3-017](../G3_cloud_fleet.md#g3-017) (SUMS evidence and software identity), [G3-018](../G3_cloud_fleet.md#g3-018) (rollback and safe-state activation), [G3-019](../G3_cloud_fleet.md#g3-019) (targeting), [G5-003](../G5_domain_deep_dive.md#g5-003) (mixed-version fleet), [W2-010](../W2_autosar_middleware.md#w2-010), [W4-016](../W4_toolchain_standards.md#w4-016).

**Open gaps / TODO(author).** Uptane explicitly does not specify how updates are installed, how inventory is managed or how devices authenticate to repositories [S15]; those remain integrator work. TODO(author): verify whether any open campaign engine implements the UN R156 safe-state preconditions as machine-checkable gates; none was found. TODO(author): check VSS adoption evidence for the specific telemetry signals this use case would need.

<a id="uc-7-secure-boot-and-rollback-in-the-bootloader" name="uc-7-secure-boot-and-rollback-in-the-bootloader"></a>
### 3.7 UC-7 — Secure boot + rollback in the bootloader

**Feature definition.** Establish a chain of trust from immutable ROM code through the bootloader to the application, verify signatures, store keys in HSM or OTP, prevent downgrade to vulnerable firmware, and recover from an interrupted or corrupt update.

**Layers touched.** Bootloader/flash and MCU/HSM (primary), Classic BSW crypto services, Automotive Linux for HPC-level A/B images, and the toolchain for key provisioning and version audit.

**Boundary.** Security versus upgradability: read-only boot code conflicts with patching the bootloader itself, and anti-rollback counters conflict with legitimate service re-flash. The boot path is also safety-relevant because a failed start affects the ASIL function it hosts.

**Technique / pattern.** (a) Signature-verification chain with keys in HSM/OTP; (b) monotonic release counters and hardware identifiers to reject rollback and incompatible images [S15][S26]; (c) dual-bank A/B layout with restore-to-previous-version or safe state, which UN R156 requires for failed or interrupted OTA [S10]; (d) power-loss recovery tested as a primary path, not an exception [W6-009][W6-014]; (e) OSTree-based atomic, fail-safe updates with rollback for the Linux/HPC side [S17]. AUTOSAR excludes the bootloader from its scope, so there is no standard bootloader contract to reuse [W6-001].

**Source evidence.** UN R156 [S10] (published 2021-03-04); Uptane Standard [S15] and rollback best practices [S26] (accessed 2026-12-20); AutoSD features and concepts [S17] (accessed 2026-12-20); ISO/SAE 21434 catalog page [S27] (published 2021-08); bootloader problem catalogue [W6](../W6_bootloader_flash.md).

**Book-record motivation.** [W6-001](../W6_bootloader_flash.md#w6-001) (no standard bootloader), [W6-003](../W6_bootloader_flash.md#w6-003) (chain-of-trust gaps), [W6-005](../W6_bootloader_flash.md#w6-005) (anti-rollback), [W6-006](../W6_bootloader_flash.md#w6-006) (A/B cost), [W6-009](../W6_bootloader_flash.md#w6-009) (brick prevention), [G5-027](../G5_domain_deep_dive.md#g5-027), [G3-018](../G3_cloud_fleet.md#g3-018).

**Open gaps / TODO(author).** No open, certified bootloader was found; OpenBSW records ISO 26262-supporting mechanisms but no assessment or safety manual [NG1](./NG1_openbsw.md). TODO(author): confirm whether any HSM vendor-neutral abstraction has been upstreamed to an open stack. TODO(author): define a test plan with minimum interruption-point coverage; the reviewed sources do not give one.

<a id="uc-8-silhil-regression-for-an-ai-perception-function" name="uc-8-silhil-regression-for-an-ai-perception-function"></a>
### 3.8 UC-8 — SIL/HIL regression for an AI perception function

**Feature definition.** Prove that an ML-based object-detection function used by ADAS still behaves acceptably after a model, sensor or ODD change, using simulation and reprocessing in CI rather than only vehicle miles.

**Layers touched.** Toolchain (simulator, CI, data pipelines), S-CORE FEO reprocessing, Linux/HIL rigs, and the ADAS application itself.

**Boundary.** The QM/ASIL boundary is between the ML component and its safety monitor; the assurance problem is statistical, not a deterministic pass/fail. ISO/PAS 8800 addresses risk from output insufficiencies, systematic errors and random hardware errors of AI elements [S6], while ISO 21448 frames insufficiencies of intended functionality [S5].

**Technique / pattern.** (a) Recorded task-chain reprocessing: FEO can replay communication messages, time and inputs, reproduce state via external state, and trace activity invocations for inspection [S8]; (b) scenario generation in an open simulator such as CARLA, including Scenic scenario generation and sensor/actor APIs [S28]; (c) an AI assurance argument linking safety requirements, data, verification and in-operation monitoring, as illustrated in a published standards-body object-detection use case [S29]; (d) safety performance indicators and key performance indicators monitored after deployment [S6].

**Source evidence.** ISO/PAS 8800:2024 [S6] (published 2024-12); ISO 21448:2022 [S5] (published 2022-06); Eclipse S-CORE FEO documentation [S8] (accessed 2026-12-20); CARLA documentation [S28] (accessed 2026-12-20; the 0.9.16 docs are marked obsolete in favour of CARLA 1.0); BSI ISO/PAS 8800 object-detection use case [S29] (published 2025-03-04).

**Book-record motivation.** [G2-001](../G2_vehicle_domains.md#g2-001), [G5-013](../G5_domain_deep_dive.md#g5-013), [G5-014](../G5_domain_deep_dive.md#g5-014), [G5-015](../G5_domain_deep_dive.md#g5-015), [W3-032](../W3_testing_validation.md#w3-032), [W3-033](../W3_testing_validation.md#w3-033), [G3-015](../G3_cloud_fleet.md#g3-015).

**Open gaps / TODO(author).** Simulation fidelity and an agreed coverage metric are unresolved in the book records; the primary sources consulted specify the assurance *process* but no numerical coverage threshold. TODO(author): verify whether the CARLA 1.0 documentation changes the reprocessing API assumptions used here. TODO(author): determine whether FEO reprocessing is present in the shipped S-CORE v1.0 module set or remains an experimental feature flag; the FEO page marks it `experimental_feo` [S8] and NG2 records FEO as outside the v1.0 integrated module table.

<a id="uc-9-autosar-signal-to-service-migration-of-a-legacy-ecu" name="uc-9-autosar-signal-to-service-migration-of-a-legacy-ecu"></a>
### 3.9 UC-9 — AUTOSAR signal-to-service migration of a legacy ECU

**Feature definition.** Take an existing Classic ECU whose behaviour is exposed as CAN signals and make it consumable by Adaptive applications and HPC services, without rewriting the ECU, while preserving end-to-end safety and timing semantics.

**Layers touched.** Classic RTE/BSW (signal source), a gateway on Classic or Linux, Adaptive ara::com (service target), and the ARXML/mapping toolchain.

**Boundary.** This use case *is* the signal-to-service boundary. AUTOSAR states that most vehicle signals come from the Classic Platform and that the Adaptive Platform provides Signal-to-Service Translation to connect and integrate those subsystems [S1]; the platform design lists S2S, SOME/IP, DDS, Signal PDU and zero-copy IPC as Communication Management bindings [S3].

**Technique / pattern.** (a) A canonical signal-to-service mapping model with a timing contract per signal group, generating gateway configuration instead of maintaining per-project tables; (b) E2E protection on events and methods across the gateway, which Adaptive Communication Management provides as a built-in safety mechanism [S2]; (c) interface versioning with an N-version compatibility matrix, because SOME/IP serialisation of extensible data structures requires a major interface-version increase for interoperability [S4]; (d) end-to-end timing and negative-case verification across both legs in CI/HIL, not per-leg sign-off.

**Source evidence.** AUTOSAR Adaptive Platform overview [S1]; AUTOSAR AP SWS Communication Management R26-11 [S2]; AUTOSAR AP Explanation of Platform Design R26-11 [S3]; AUTOSAR SOME/IP Protocol Specification R24-11 [S4] (all accessed 2026-12-20).

**Book-record motivation.** [G5-001](../G5_domain_deep_dive.md#g5-001), [G5-002](../G5_domain_deep_dive.md#g5-002) (time base), [G5-003](../G5_domain_deep_dive.md#g5-003), [G5-004](../G5_domain_deep_dive.md#g5-004), [W2-002](../W2_autosar_middleware.md#w2-002), [W4-025](../W4_toolchain_standards.md#w4-025).

**Open gaps / TODO(author).** No open end-to-end gateway timing verifier was found; the reviewed sources define the protocol and the E2E mechanism but not a machine-checked mapping contract. TODO(author): check the S-CORE `someip_gateway` incubation repository against this pattern and record its supported bindings. TODO(author): confirm whether the AUTOSAR S2S translation is specified as a standard mapping or left to implementations; the overview describes a mechanism, not a normative mapping format.

<a id="uc-10-linux-based-infotainment-app-lifecycle" name="uc-10-linux-based-infotainment-app-lifecycle"></a>
### 3.10 UC-10 — Linux-based infotainment app lifecycle

**Feature definition.** Install, start, isolate, update and remove infotainment applications (media, navigation, connected services) on a Linux head unit, with an app-side release cadence much faster than the vehicle release cadence.

**Layers touched.** Automotive Linux (AGL or AutoSD), container tooling and systemd/BlueChi, Adaptive/S-CORE where vehicle services are consumed, and build/CI and image toolchain.

**Boundary.** QM applications share the SoC with ASIL-B cluster functions; container and partition isolation is the freedom-from-interference boundary. The service boundary is the vehicle-data API consumed by the app.

**Technique / pattern.** (a) Package applications as RPMs for system-level integration or as container images for isolation and portability, embedded at build time into an immutable OS image [S16]; (b) use UNIX-domain sockets and shared memory for inter-process communication across root and QM partitions, and BlueChi to orchestrate services across nodes [S16][S18]; (c) apply SELinux policy for fine-grained access across partition boundaries [S17]; (d) use atomic, fail-safe image updates with rollback for the OS layer [S17]; (e) decouple software from hardware through a reference platform layer, as AGL SoDeV states [S19].

**Source evidence.** AutoSD "Embed applications in AutoSD" [S16] and "Features and concepts" [S17] (accessed 2026-12-20); AutoSD overview and technology deep-dive index including secure boot, OSTree, BlueChi and SELinux [S18]; Automotive Grade Linux project page [S19] (updated 2026-10-01).

**Book-record motivation.** [G5-017](../G5_domain_deep_dive.md#g5-017), [G5-019](../G5_domain_deep_dive.md#g5-019) (app-store cadence), [G5-020](../G5_domain_deep_dive.md#g5-020), [G3-011](../G3_cloud_fleet.md#g3-011) (common vehicle-data standards).

**Open gaps / TODO(author).** The reviewed Linux project pages describe packaging and isolation but do not define an application-lifecycle *contract* for safety-relevant service consumption. TODO(author): find an open app-store or lifecycle specification with a version-negotiation rule; none was found. TODO(author): reconcile AGL SoDeV and AutoSD application models before recommending one as the open IVI base.

## 4. Cross-cutting technique taxonomy

The table maps each recurring pattern to the stack layer that should own it and to the book problem IDs it addresses. "Layer" uses the controlled layer vocabulary in [NG0](./NG0_scope_method.md).

| Pattern | Owning layer(s) | Book problems addressed | Use cases | Primary evidence |
|---|---|---|---|---|
| Canonical signal-to-service mapping + timing contract | `bsw-comm`, `adaptive-platform`, `config-arxml` | [G5-001](../G5_domain_deep_dive.md#g5-001), [G5-004](../G5_domain_deep_dive.md#g5-004) | UC-1, UC-9 | [S1][S3] |
| E2E protection on events/methods | `adaptive-platform`, `bsw-comm` | [G5-001](../G5_domain_deep_dive.md#g5-001), [W2-002](../W2_autosar_middleware.md#w2-002) | UC-2, UC-9 | [S2] |
| Deterministic scheduling / fixed execution order | `adaptive-platform`, `os-scheduling` | [G2-002](../G2_vehicle_domains.md#g2-002), [G5-014](../G5_domain_deep_dive.md#g5-014) | UC-2, UC-3 | [S8] |
| Zero-copy shared-memory IPC | `adaptive-platform`, `bsw-comm` | [G5-002](../G5_domain_deep_dive.md#g5-002), [W7-006](../W7_asil_mixed_criticality_multicore.md#w7-006) | UC-2, UC-3 | [S3] |
| Container/partition freedom from interference | `os-scheduling`, `adaptive-platform` | [G5-018](../G5_domain_deep_dive.md#g5-018), [G5-026](../G5_domain_deep_dive.md#g5-026), [G5-030](../G5_domain_deep_dive.md#g5-030) | UC-3, UC-10 | [S16][S17] |
| Versioned interfaces + N-version compatibility matrix | `config-arxml`, `adaptive-platform` | [G5-003](../G5_domain_deep_dive.md#g5-003), [W2-016](../W2_autosar_middleware.md#w2-016) | UC-3, UC-9 | [S4] |
| Software-cluster / A/B update with rollback | `bootloader-flash`, `adaptive-platform`, `bsw-services` | [W6-006](../W6_bootloader_flash.md#w6-006), [G3-018](../G3_cloud_fleet.md#g3-018), [G5-027](../G5_domain_deep_dive.md#g5-027) | UC-1, UC-6, UC-7, UC-10 | [S10][S15][S17] |
| Secure boot chain + anti-rollback counters | `bootloader-flash`, `cybersecurity` | [W6-003](../W6_bootloader_flash.md#w6-003), [W6-005](../W6_bootloader_flash.md#w6-005) | UC-6, UC-7 | [S10][S15][S27] |
| Per-VIN configuration digest + personalisation restore | `bsw-services`, `process-tooling` | [G5-007](../G5_domain_deep_dive.md#g5-007), [W6-011](../W6_bootloader_flash.md#w6-011) | UC-1, UC-4, UC-10 | [S10][S23] |
| Vehicle-level wake/power contract | `bsw-services`, `swc-application` | [G5-008](../G5_domain_deep_dive.md#g5-008) | UC-1 | [S24] |
| Emission-relevance gate + RXSWIN traceability | `process-tooling`, `bootloader-flash` | [G5-011](../G5_domain_deep_dive.md#g5-011), [G3-017](../G3_cloud_fleet.md#g3-017) | UC-4, UC-6 | [S10][S11] |
| SOVD/UDS/DoIP diagnostics gateway | `bsw-diagnostics`, `bsw-services` | [G5-001](../G5_domain_deep_dive.md#g5-001), [W6-007](../W6_bootloader_flash.md#w6-007), [W6-016](../W6_bootloader_flash.md#w6-016) | UC-5 | [S12][S13][S14] |
| Reprocessing + scenario-based AI regression | `test-validation`, `adaptive-platform` | [G2-001](../G2_vehicle_domains.md#g2-001), [G5-014](../G5_domain_deep_dive.md#g5-014), [G5-015](../G5_domain_deep_dive.md#g5-015) | UC-8 | [S5][S6][S8][S28][S29] |
| SBOM-driven eligibility + campaign state machine | `process-tooling`, `bsw-services` | [G3-001](../G3_cloud_fleet.md#g3-001), [G3-019](../G3_cloud_fleet.md#g3-019) | UC-6 | [S10][S11][S15][S22] |
| Time-sync health monitor | `bsw-comm`, `os-scheduling` | [G5-002](../G5_domain_deep_dive.md#g5-002), [W7-007](../W7_asil_mixed_criticality_multicore.md#w7-007) | UC-2, UC-8 | [S3] |

**Reading of the taxonomy.** No single open project covers a whole row. OpenBSW supplies microcontroller lifecycle, communication and diagnostics primitives [NG1](./NG1_openbsw.md); S-CORE supplies HPC middleware, deterministic orchestration and zero-copy IPC but withholds a production safety argumentation [NG2](./NG2_score.md); AUTOSAR supplies normative service, E2E and update semantics [S1][S2][S10]; Automotive Linux supplies container isolation and atomic image updates [S16][S17]. A next-generation open stack is therefore a *composition* of these layers with gateways and machine-checked contracts, not a single drop-in platform.

## 5. Gaps and TODOs

The following open items are consolidated from the ten use cases. Each is deliberately phrased as a verification task, not a claim.

1. `TODO(author)` Find a primary source for a production zonal load-budget figure before quoting any number (UC-1).
2. `TODO(author)` Check whether the Guardian Loop zonal demo repository is complete enough to reuse as a reference integration (UC-1).
3. `TODO(author)` Verify the Adaptive ASIL ceiling recorded in [W2-003](../W2_autosar_middleware.md#w2-003) against the R26-11 safety documents (UC-2).
4. `TODO(author)` Identify an open, versioned scenario catalogue with an agreed ODD-exit coverage metric (UC-2).
5. `TODO(author)` Determine whether any open container runtime has published freedom-from-interference evidence acceptable for an ASIL-B display path (UC-3).
6. `TODO(author)` Recheck the S-CORE feature-level safety classification table for diagnostic and OS features before mapping them onto the cockpit case (UC-3).
7. `TODO(author)` Find a primary source defining an emission-relevance classification rule that survives type-approval audit (UC-4).
8. `TODO(author)` Verify how RXSWIN is represented in any open toolchain before claiming tool support (UC-4).
9. `TODO(author)` Confirm whether S-CORE diagnostics authentication was hardened after v1.0 (UC-5).
10. `TODO(author)` Check whether OpenBSW DoIP has moved from ISO 13400-2:2012 toward ISO 13400-2:2025 (UC-5).
11. `TODO(author)` Verify whether any open campaign engine implements UN R156 safe-state preconditions as machine-checkable gates (UC-6).
12. `TODO(author)` Check VSS adoption evidence for the telemetry signals this use case needs (UC-6).
13. `TODO(author)` Confirm whether any HSM vendor-neutral abstraction has been upstreamed to an open stack (UC-7).
14. `TODO(author)` Define a power-interruption test plan with minimum interruption-point coverage; no primary source gives one (UC-7).
15. `TODO(author)` Verify whether CARLA 1.0 changes the reprocessing API assumptions used here (UC-8).
16. `TODO(author)` Determine whether FEO reprocessing is in the shipped v1.0 module set or remains experimental (UC-8).
17. `TODO(author)` Check the S-CORE `someip_gateway` incubation repository against the signal-to-service pattern and record supported bindings (UC-9).
18. `TODO(author)` Confirm whether AUTOSAR S2S translation is normative or left to implementations (UC-9).
19. `TODO(author)` Find an open app-store or lifecycle specification with a version-negotiation rule (UC-10).
20. `TODO(author)` Reconcile AGL SoDeV and AutoSD application models before recommending one as the open IVI base (UC-10).

The twenty consolidated items (51 inline verification markers across the report in total) are themselves a finding: the patterns are largely specified by standards and demonstrated in prototypes, but the *open, evidence-bearing implementations* that a production programme could pin to are mostly missing.

<a id="sources-accessed-2026-12-20" name="sources-accessed-2026-12-20"></a>
## Sources (accessed 2026-12-20)

- **[S1]** AUTOSAR — Adaptive Platform overview: service-oriented architecture, Signal-to-Service Translation, fail-operational service mirroring, ARA/CM. https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-20).
- **[S2]** AUTOSAR — Specification of Communication Management, AP R26-11, Document UID 717: E2E protection built into CM; SOME/IP binding; IPC transport. https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-20).
- **[S3]** AUTOSAR — Explanation of Adaptive Platform Design, AP R26-11, Document UID 706: CM bindings SOME/IP, S2S, DDS, Signal PDU and zero-copy IPC; Ethernet and CAN XL physical layers. https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-20).
- **[S4]** AUTOSAR — SOME/IP Protocol Specification, R24-11: events, methods, fields, serialisation and interface-version rule for extensible data structs. https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf (accessed 2026-12-20).
- **[S5]** ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality: SOTIF scope, exclusions of ISO 26262 faults and cybersecurity, applicability to automation levels 1–5. https://www.iso.org/standard/77490.html (published 2022-06; accessed 2026-12-20).
- **[S6]** ISO — ISO/PAS 8800:2024, Road vehicles — Safety and artificial intelligence: output insufficiencies, systematic errors, random hardware errors of AI elements; extends ISO 26262 and ISO 21448. https://www.iso.org/standard/83303.html (published 2024-12; accessed 2026-12-20).
- **[S7]** Eclipse S-CORE — Platform v1.0.0 release note: module versions, FEO status, replayed forward-collision-warning demo, diagnostics showcase caveat, interim process assessment, known quality deviations, no safety argumentation. https://eclipse-score.github.io/reference_integration/v1.0.0/releases/release_note_score_v1_0.html (release note dated 2026-12-14; accessed 2026-12-20).
- **[S8]** Eclipse S-CORE — Fixed Execution Order feature documentation: ASIL_B feature metadata, static activity-to-thread mapping, task chains, recording, external state and reprocessing, `experimental_feo` flag. https://eclipse-score.github.io/score/main/features/feo/ (accessed 2026-12-20).
- **[S9]** Eclipse Foundation — Unveiling the 2025 SDV Hackathon Challenges: technologies offered in the ADAS virtual-lab challenge, including OpenBSW, ThreadX, Carla simulator, Ankaios and uProtocol. https://blogs.eclipse.org/post/christian-heissenberger/unveiling-2025-sdv-hackathon-challenges-ideas-impact-%E2%80%93-faster (published 2025-08-19; accessed 2026-12-20).
- **[S10]** UNECE — UN Regulation No. 156 on software update and software update management system: SUMS, RXSWIN, integrity validation data, safe state, restore/safe-state after failed update, power and driving preconditions. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update (published 2021-03-04; accessed 2026-12-20); consolidated text https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf.
- **[S11]** ISO — ISO 24089:2023, Road vehicles — Software update engineering: organisational and project-level requirements, campaigns, technology-neutral, development of vehicle functions out of scope. https://www.iso.org/standard/77796.html (published 2023-02; accessed 2026-12-20).
- **[S12]** ISO — ISO 14229-1:2026, UDS application layer, Edition 4: transport-independent diagnostic services for testers and in-vehicle ECU servers. https://www.iso.org/standard/87962.html (published 2026-06; accessed 2026-12-20).
- **[S13]** ISO — ISO 14229-2:2021, UDS session layer services: common session primitives independent of DoIP, DoCAN, FlexRay and other transports. https://www.iso.org/standard/77322.html (published 2021-10; accessed 2026-12-20).
- **[S14]** ISO — ISO 13400-2:2025, DoIP transport and network layer services, Edition 3: mandatory discovery/routing features, optional TLS and firewall, vehicle gateway requirements. https://www.iso.org/standard/13400-2 (published 2025-06; accessed 2026-12-20).
- **[S15]** Uptane — Uptane Standard for Design and Implementation 2.1.0: Image and Director repositories, release counters, hardware identifiers, rollback and endless-data attacks; what the standard does not specify. https://uptane.org/docs/latest/standard/uptane-standard (version 2.1.0 released 2023-06-27 per project history; accessed 2026-12-20).
- **[S16]** Automotive SIG — Embed applications in AutoSD: RPM versus container embedding, root and QM partitions, UNIX sockets and shared-memory IPC, BlueChi orchestration. https://sigs.centos.org/automotive/latest/deploy/index.html (accessed 2026-12-20).
- **[S17]** Automotive SIG — AutoSD features and concepts: OSTree atomic fail-safe updates with rollback and deltas, mixed-criticality container isolation, SELinux by default, secure-boot deep dive. https://sigs.centos.org/automotive/latest/features-and-concepts/index.html (accessed 2026-12-20).
- **[S18]** Automotive SIG — Discover AutoSD: in-development preview status and note that product-level safety documents are not covered upstream. https://sigs.centos.org/automotive/latest/discover/index.html (accessed 2026-12-20).
- **[S19]** Automotive Grade Linux — project home and AGL SoDeV reference-platform announcement: open stack for the connected car; SoDeV decouples software implementation from hardware requirements. https://www.automotivelinux.org/ (page updated 2026-10-01; accessed 2026-12-20).
- **[S20]** ASAM — MCD-1 XCP datasheet and wiki: bus-independent master/slave protocol, A2L description via MCD-2 MC, calibration, measurement, reprogramming, version 1.5.0. http://asam.net/standards/detail/mcd-1-xcp (dated 2017-11-30; accessed 2026-12-20).
- **[S21]** AUTOSAR — Specification of Module XCP, CP R21-11: synchronous measurement/stimulation, online memory calibration, flash programming for development, optional features. https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_XCP.pdf (published 2021-10-25; accessed 2026-12-20).
- **[S22]** COVESA — Vehicle Signal Specification documentation: syntax and signal catalog, overlays, cybersecurity and network-serialisation profiles, VSS tools; latest released version shown as 6.1. https://covesa.github.io/vehicle_signal_specification/ (accessed 2026-12-20).
- **[S23]** ISO — ISO/PAS 25090:2026, Software update engineering — Vehicle configuration information: guidance on determining configuration information for ISO 24089. https://www.iso.org/standard/88953.html (published 2026-10; accessed 2026-12-20).
- **[S24]** Eclipse SDV — Hackathon Chapter Four event description: Guardian Loop child-presence scenario with a Linux/HPC decision service and an OpenBSW-based zonal controller. https://www.eventbrite.com/e/eclipse-sdv-hackathon-chapter-four-registration-1998344883340 (accessed 2026-12-20). Demonstration material, not a production deployment.
- **[S25]** Eclipse Foundation — Eclipse SDV 2025 year in review: third hackathon, more than 100 participants and 22 teams, open-source project mix used in prototypes. https://blogs.eclipse.org/post/sara-gallian/eclipse-sdv-2025-all-roads-lead-open-source (published 2025-12-18; accessed 2026-12-20).
- **[S26]** Uptane — Deployment Best Practices 2.1.0, §6.1 Rolling back software: metadata version numbers and release counters as anti-rollback mechanisms. https://uptane.org/docs/latest/deployment/best-practices (accessed 2026-12-20).
- **[S27]** ISO — ISO/SAE 21434 catalog page, Road vehicles — Cybersecurity engineering (referenced by the OTA standards overview). https://iso.org/standard/70918.html (published 2021-08; accessed 2026-12-20).
- **[S28]** CARLA — simulator documentation: sensors and data, actors, maps, Python and C++ APIs, Scenic scenario generation; 0.9.16 docs marked obsolete in favour of CARLA 1.0. https://carla.readthedocs.io/en/latest/ (accessed 2026-12-20).
- **[S29]** BSI — ISO/PAS 8800 object-detection use case: ML traffic-sign detection within an ODD, AI safety lifecycle and assurance argument work products. https://www.bsigroup.com/siteassets/pdf/en/products-and-services/uk-ks-stan-strgc-transp-mt-other-cam-isopas8800usecase-0025-report.pdf (published 2025-03-04; accessed 2026-12-20).

---
*End of NG9.* See also: [NG0 scope and method](./NG0_scope_method.md) | [NG1 OpenBSW](./NG1_openbsw.md) | [NG2 S-CORE](./NG2_score.md) | [Topic index](./README.md) | [G2 vehicle domains](../G2_vehicle_domains.md) | [G5 domain deep-dive](../G5_domain_deep_dive.md) | [G3 cloud and fleet](../G3_cloud_fleet.md) | [W6 bootloader and flash](../W6_bootloader_flash.md) | [Book index](../book/INDEX.md)
