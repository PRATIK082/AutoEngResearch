---
id: KNOWLEDGE_INDEX
title: "Knowledge Index — Automotive Software Engineering Problem Catalogue"
type: index
summary: "<a id='g6-001' name='g6-001'></a>"
layer: process-tooling
tags: [documentation, process/traceability, debugging]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Knowledge Index — Automotive Software Engineering Problem Catalogue

**Source reports:** `research/W1_requirements_system.md`, `W2_autosar_middleware.md`, `W3_testing_validation.md`, `W4_toolchain_standards.md`, `W5_skills_ai.md`, `W6_bootloader_flash.md`, `W7_asil_mixed_criticality_multicore.md`, `G1_semiconductor_hardware.md`, `G2_vehicle_domains.md`, `G3_cloud_fleet.md`, `G4_energy_thermal.md`, `G5_domain_deep_dive.md`, `G8_semiconductor_chip.md` (15 new full records; 9 view entries). G6/G7/G9/G10/G11 are materialized as mapping/view files (`G6_cdi_bootloader.md`, `G7_asil_mixed_criticality.md`, `G9_domain_views.md`, `G10_domain_views.md`, `G11_domain_views.md`) whose canonical evidence lives in W6/W7/G5 respectively.
**Compiled:** 2026-11-07 (reconciled 2026-12-15)
**Total problem records (standalone, full 24-field):** 412 (W1: 20, W2: 32, W3: 46, W4: 35, W5: 29, W6: 30, W7: 30, G1: 44, G2: 39, G3: 28, G4: 32, G5: 32, G8-new: 15). The 397 W1-G5 records all carry all 24 Task.md section 11 fields as of 2026-12-15 (audit: incomplete = 0 in every workstream file; many inserted fields carry TODO(author) where quantification is absent — field present does not mean evidence complete). Before this reconciliation the standalone total was 397; G8-new adds 15 (G8-006, 007, 008, 009, 010, 013, 014, 015, 016, 017, 018, 019, 022, 023, 024).
**View/restated IDs:** 93 (G6: 45 -> W6, G7: 10 -> W7, G8-view: 9 -> G1, G9: 6, G10: 15, G11: 8 -> G5 subsets). These IDs are listed in this index and materialized as anchored stubs/mappings in their G-files; no separate evidence set is claimed for them. This replaces the earlier '369 index-listed' counting convention (wave-2 editor note in section 6 kept as dated history).
**Distinct IDs overall:** 505 (412 standalone + 93 view/restated).

---

## 1. Quick stats

| Workstream | Count | Focus |
|---|---|---|
| W1 Requirements & System Engineering | 20 | Requirements, architecture, timing, variants, compliance, skills |
| W2 AUTOSAR Classic/Adaptive & Middleware | 32 | ARXML, interop, Adaptive maturity, safety, OTA, middleware, skills |
| W3 Testing & Validation | 46 | MIL/SIL/PIL/HIL/vehicle, scenario coverage, traceability, compliance |
| W4 Toolchain & Standards | 35 | Fragmentation, ARXML, compliance overhead, HIL, CI/CD, cost |
| W5 Human Skills & AI/Automation | 29 | Talent gaps, knowledge loss, AI barriers, governance |
| W6 Bootloader & Flash Programming | 30 | Bootloader architecture, flash programming, integration, security, testing, manufacturing |
| G6 CDI Waves | 45 | CDI/CDD problem catalogue, bootloader, flash, OTA, toolchain, standards |
| G7 CDI Waves | 10 | CDI mixed-criticality, FFI, SWC partitioning, multicore |
| G8 Chip-Level Semiconductor | 24 | 15 new full chip-level records + 9 view entries -> G1 (ESD, clock skew, PDN, DAC/ADC, ECC, JTAG security, OTP, 3D IC, test coverage) |
| G9 Domain Views | 6 | Body + Powertrain subset views of G5-005..G5-010 |
| G10 Domain Views | 15 | Middleware/Body/Powertrain/AD-ADAS subset views of G5-001..G5-015 |
| G11 Domain Views | 8 | Middleware/Body/Powertrain subset views of G5-001..G5-010 |
| W7 ASIL & Mixed-Criticality / Multicore | 30 | ASIL-A/B/C/D implications, FFI, SWC partitioning, multicore, multi-partition, SWC-BSW-MCAL integration |
| G5 Vehicle Domain Deep-Dive | 32 | Middleware, Body, Powertrain, AD/ADAS, IVI, Cockpit, Zonal, HPC (4 records each) |
| G2 Vehicle Domains (wave-2 addendum only) | 7 | Autonomous driving vs ADAS, transmission, suspension, commercial vehicles, two/three-wheelers, aerospace reuse, digital key |
| G1 Semiconductor & Hardware (wave-2 addendum only) | 9 | EEPROM emulation, GPU/NPU, silicon errata, LPDDR, power semiconductors, FPGA, PCN/fab transfer, package/board reliability, managed NAND |

---

## 2. Index by workstream

### W1 — Requirements & System Engineering

| ID | Title | Domain |
|---|---|---|
| [W1-001](W1_requirements_system.md#w1-001) | Ambiguous, underspecified natural-language requirements | Requirements engineering |
| [W1-002](W1_requirements_system.md#w1-002) | Unconnected abstraction levels across OEM/Tier-1/Tier-2 | Requirements / system engineering |
| [W1-003](W1_requirements_system.md#w1-003) | Requirements traceability burden and link quality | Requirements / compliance |
| [W1-004](W1_requirements_system.md#w1-004) | ML/AI-specific requirements and traceability gaps (ADAS/perception) | Requirements (AI/ML) |
| [W1-005](W1_requirements_system.md#w1-005) | Late and uncontrolled requirement changes | Requirements / change management |
| [W1-006](W1_requirements_system.md#w1-006) | Incomplete requirements handed to suppliers (assumption-driven dev) | System engineering / supplier management |
| [W1-007](W1_requirements_system.md#w1-007) | Unstable interfaces and interface governance gaps | System engineering / interface management |
| [W1-008](W1_requirements_system.md#w1-008) | Inconsistent architecture across suppliers/OEM | System engineering / architecture |
| [W1-009](W1_requirements_system.md#w1-009) | MBSE adoption barriers (cultural, skill, tool, governance) | System engineering / MBSE |
| [W1-010](W1_requirements_system.md#w1-010) | Timing analysis and predictability unsolved for AUTOSAR | System engineering / timing |
| [W1-011](W1_requirements_system.md#w1-011) | Variant explosion and configuration management | System engineering / configuration |
| [W1-012](W1_requirements_system.md#w1-012) | Requirements-driven rework cost and late defect discovery | Cross-cutting |
| [W1-013](W1_requirements_system.md#w1-013) | ARXML tool interoperability and configuration drift | Configuration / engineering data |
| [W1-014](W1_requirements_system.md#w1-014) | Compliance overhead and standards fragmentation | Standards / regulations |
| [W1-015](W1_requirements_system.md#w1-015) | System engineering skill and workforce gaps | Human skills |
| [W1-016](W1_requirements_system.md#w1-016) | Transition to zonal/centralised architecture: new challenges | System engineering / architecture |
| [W1-017](W1_requirements_system.md#w1-017) | Architecture consistency and change management without visibility | System engineering / change management |
| [W1-018](W1_requirements_system.md#w1-018) | Network architecture and timing of communication (bus/Ethernet) | System engineering / network |
| [W1-019](W1_requirements_system.md#w1-019) | Requirement duplication and inconsistency between parallel safety and cybersecurity analyses | Requirements engineering / functional safety and cybersecurity interface |
| [W1-020](W1_requirements_system.md#w1-020) | Safety and cybersecurity requirement conflicts are not resolved by independent sign-off (fail-safe vs. fail-secure, encryption latency vs. hard-real-time) | Requirements engineering / functional safety and cybersecurity interface |

### W2 — AUTOSAR Classic/Adaptive & Middleware

| ID | Title | Domain |
|---|---|---|
| [W2-001](W2_autosar_middleware.md#w2-001) | ARXML Configuration Complexity and Manual Burden | AUTOSAR / configuration |
| [W2-002](W2_autosar_middleware.md#w2-002) | Classic vs Adaptive Interoperability & Gateway Translation | Classic/Adaptive interop |
| [W2-003](W2_autosar_middleware.md#w2-003) | Adaptive Platform Immaturity & Stabilization Churn | AUTOSAR Adaptive |
| [W2-004](W2_autosar_middleware.md#w2-004) | Freedom from Interference on Adaptive: Unsolved Real-Time Safety | AUTOSAR Adaptive / safety |
| [W2-005](W2_autosar_middleware.md#w2-005) | Vendor Lock-in and BSW Toolchain Interoperability | Toolchain / BSW |
| [W2-006](W2_autosar_middleware.md#w2-006) | Multicore Distribution Complexity in Classic | AUTOSAR Classic OS / RTE |
| [W2-007](W2_autosar_middleware.md#w2-007) | SOME/IP Service Discovery Latency & Jitter | Middleware (SOME/IP) |
| [W2-008](W2_autosar_middleware.md#w2-008) | DDS Real-Time Determinism & Threading Complexity | Middleware (DDS) |
| [W2-009](W2_autosar_middleware.md#w2-009) | Hypervisor/Mixed-Criticality Consolidation Challenges | Virtualization / hypervisors |
| [W2-010](W2_autosar_middleware.md#w2-010) | OTA/FOTA Background Install, Safe-State Activation, Rollback | Bootloader / OTA |
| [W2-011](W2_autosar_middleware.md#w2-011) | Variant Management Complexity and Binding-Time Confusion | Configuration / variants |
| [W2-012](W2_autosar_middleware.md#w2-012) | RTE Generation Contract Phase & Consistency Validation Gaps | RTE |
| [W2-013](W2_autosar_middleware.md#w2-013) | Classic OS (OSEK) Scheduling Limitations | AUTOSAR Classic OS |
| [W2-014](W2_autosar_middleware.md#w2-014) | Adaptive Dynamic Memory Allocation Non-Determinism | AUTOSAR Adaptive |
| [W2-015](W2_autosar_middleware.md#w2-015) | ARXML Round-Trip & Version-Control Friction | Configuration data management |
| [W2-016](W2_autosar_middleware.md#w2-016) | Classic-to-Adaptive Migration Requires Full Communication Redesign | Migration / architecture |
| [W2-017](W2_autosar_middleware.md#w2-017) | Adaptive Platform Diagnostics, Health Management & NM Maturity | AUTOSAR Adaptive services |
| [W2-018](W2_autosar_middleware.md#w2-018) | Safety Integrity Level Gap: Adaptive Targets ASIL-B | Functional safety |
| [W2-019](W2_autosar_middleware.md#w2-019) | Skill/Knowledge Gaps in AUTOSAR Methodology and Tooling | Human factors |
| [W2-020](W2_autosar_middleware.md#w2-020) | Adaptive Application Portability vs. Vendor Implementation Divergence | AUTOSAR Adaptive |
| [W2-021](W2_autosar_middleware.md#w2-021) | AUTOSAR Foundation Dependency and Interoperability Churn | AUTOSAR Foundation / CP/AP interoperability, release management |
| [W2-022](W2_autosar_middleware.md#w2-022) | CAN FD Mixed-Network Migration and CAN-TP Retiming | Classic communication, CAN/CAN FD, diagnostics transport |
| [W2-023](W2_autosar_middleware.md#w2-023) | FlexRay Legacy Schedule/NM Burden and the Ethernet/TSN Replacement Path | Classic communication, FlexRay, Ethernet/TSN migration |
| [W2-024](W2_autosar_middleware.md#w2-024) | Network Management (CanNm/FrNm/LinNm/UdpNm) and Partial Networking Coordination Failure | Classic communication, network/energy management |
| [W2-025](W2_autosar_middleware.md#w2-025) | Classic Communication Stack Integration (Com/PduR/Interfaces/Ethernet Stack/IpduM) | Classic communication stack, BSW integration |
| [W2-026](W2_autosar_middleware.md#w2-026) | Diagnostic Stack (Dcm/Dem/FiM, UDS) and DoIP Routing-Activation Security | Classic diagnostics, DoIP/Ethernet diagnostics, cybersecurity |
| [W2-027](W2_autosar_middleware.md#w2-027) | Memory Stack (NvM/Fee/Ea/MemIf/MemAcc) and AP Persistency Recovery | Classic memory services, Adaptive persistency |
| [W2-028](W2_autosar_middleware.md#w2-028) | Security Stack Gaps (SecOC/KeyM/Crypto/IdsM): What SecOC Cannot Protect | Classic/Adaptive security, in-vehicle communication security |
| [W2-029](W2_autosar_middleware.md#w2-029) | ECUAL/IoHwAb: The Deliberately Unstandardised Abstraction Layer | Classic ECU abstraction, hardware integration |
| [W2-030](W2_autosar_middleware.md#w2-030) | Containerisation of Adaptive Beyond Updates: Machine, Clusters and Orchestration Debt | AUTOSAR Adaptive deployment, execution/update management, virtualisation |
| [W2-031](W2_autosar_middleware.md#w2-031) | RTOS vs AUTOSAR OS vs POSIX AP Runtime: Three Scheduling Worlds, One Vocabulary | Classic OS, Adaptive OS interface, cross-platform engineering |
| [W2-032](W2_autosar_middleware.md#w2-032) | Application/Platform Separation and Its Leaks (VFB, Complex Drivers, BSW Scheduler, AP Extensions) | AUTOSAR architecture, RTE/VFB, platform-extension governance |

### W3 — Testing & Validation

| ID | Title | Domain |
|---|---|---|
| [W3-001](W3_testing_validation.md#w3-001) | MIL plant/control models simplified, validated late | MIL / model-based dev |
| [W3-002](W3_testing_validation.md#w3-002) | MIL test cases not reused for code verification | MIL/SIL |
| [W3-003](W3_testing_validation.md#w3-003) | MIL/SIL model instability prevents deterministic CI | MIL/SIL/HIL |
| [W3-004](W3_testing_validation.md#w3-004) | SiL cannot test all HiL functionalities; vECU fidelity | SIL/vECU |
| [W3-005](W3_testing_validation.md#w3-005) | Temporal synchronization in hybrid SiL/HiL | SiL/HiL co-simulation |
| [W3-006](W3_testing_validation.md#w3-006) | SiL simulation inputs limited; realistic stimuli | SIL |
| [W3-007](W3_testing_validation.md#w3-007) | vECU standardization gap (FMI vs AUTOSAR) | vECU / toolchain |
| [W3-008](W3_testing_validation.md#w3-008) | PIL limitations (unsupported modeling features) | PIL |
| [W3-009](W3_testing_validation.md#w3-009) | PIL reveals compiler faults but slow/hardware-dependent | PIL |
| [W3-010](W3_testing_validation.md#w3-010) | HIL cost and scalability | HIL |
| [W3-011](W3_testing_validation.md#w3-011) | HIL setup latency, reconfiguration, variant explosion | HIL |
| [W3-012](W3_testing_validation.md#w3-012) | HIL model fidelity (simplified plant models) | HIL |
| [W3-013](W3_testing_validation.md#w3-013) | HIL sensor/actuator physical constraints and latency | HIL |
| [W3-014](W3_testing_validation.md#w3-014) | HIL fixture/test-bench verification difficulty | HIL |
| [W3-015](W3_testing_validation.md#w3-015) | Cloud-based HIL challenges (latency, cyber, compliance) | Cloud HIL |
| [W3-016](W3_testing_validation.md#w3-016) | HIL test environment management (idle benches, scheduling) | HIL operations |
| [W3-017](W3_testing_validation.md#w3-017) | Physical proving-ground testing scope explosion and cost | Vehicle testing |
| [W3-018](W3_testing_validation.md#w3-018) | ADAS/ADS scenario coverage and completeness unknown | ADAS/ADS validation |
| [W3-019](W3_testing_validation.md#w3-019) | Simulation nondeterminism/flakiness in ADS testing | ADAS/ADS simulation |
| [W3-020](W3_testing_validation.md#w3-020) | Test scenario reuse unsafe for ADAS/ADS | ADAS/ADS testing |
| [W3-021](W3_testing_validation.md#w3-021) | Environmental/EMC/durability validation physical and slow | Environmental validation |
| [W3-022](W3_testing_validation.md#w3-022) | Test fleet management and real-world data collection | Vehicle/fleet validation |
| [W3-023](W3_testing_validation.md#w3-023) | Lack of traceability across MIL–SIL–HIL (horizontal) | Test traceability |
| [W3-024](W3_testing_validation.md#w3-024) | Test case specification quality problems | Test documentation |
| [W3-025](W3_testing_validation.md#w3-025) | Compliance documentation burden for testing | Compliance |
| [W3-026](W3_testing_validation.md#w3-026) | Incomplete test coverage and time pressure | Test coverage |
| [W3-027](W3_testing_validation.md#w3-027) | Invalid test failures and unreliable test infrastructure | Test execution quality |
| [W3-028](W3_testing_validation.md#w3-028) | Regression testing scalability and overhead | Regression testing |
| [W3-029](W3_testing_validation.md#w3-029) | Non-determinism and flaky tests in ML systems | ML testing |
| [W3-030](W3_testing_validation.md#w3-030) | Test data management and artifact versioning across XiL | Test data management |
| [W3-031](W3_testing_validation.md#w3-031) | Shift-left adoption incomplete; testing still late | Process |
| [W3-032](W3_testing_validation.md#w3-032) | Unit testing informal, weak strategies, poor evidence | Unit testing |
| [W3-033](W3_testing_validation.md#w3-033) | Fault injection manual, expertise-dependent, incomplete models | Fault injection / robustness |
| [W3-034](W3_testing_validation.md#w3-034) | Safety validation statistical evidence and testing effort | Functional safety validation |
| [W3-035](W3_testing_validation.md#w3-035) | Mixed discrete-continuous (hybrid) system testing intractability | Model-based testing |
| [W3-036](W3_testing_validation.md#w3-036) | Test tool interoperability and fragmented toolchain | Toolchain |
| [W3-037](W3_testing_validation.md#w3-037) | Test prioritization and risk-based testing underdeveloped | Test strategy |
| [W3-038](W3_testing_validation.md#w3-038) | Knowledge and skill gaps in testing/validation | Human skills |
| [W3-039](W3_testing_validation.md#w3-039) | Performance testing of distributed ECU functions under load (timing under load, bus-load/response-time) is late and incomplete | Performance testing / distributed systems |
| [W3-040](W3_testing_validation.md#w3-040) | Stress testing (sustained overload, resource exhaustion behaviour) is rarely specified or gated | Robustness / stress testing |
| [W3-041](W3_testing_validation.md#w3-041) | Boundary testing (value-limit/edge cases at interfaces, diagnostic boundary values) is under-specified | Interface / boundary testing |
| [W3-042](W3_testing_validation.md#w3-042) | Negative testing (invalid requests, rejection at session/security levels) is happy-path biased | Negative / robustness testing (diagnostics and interfaces) |
| [W3-043](W3_testing_validation.md#w3-043) | System testing gap: whole-vehicle system-level testing between component and vehicle stages | System testing |
| [W3-044](W3_testing_validation.md#w3-044) | Diagnostic validation: UDS/OBD conformance from diagnostic descriptions (ODX-generated cases) | Diagnostic validation / conformance testing |
| [W3-045](W3_testing_validation.md#w3-045) | Network validation: OEM serial-data validation under high bus load, NM supervision, restbus | Network validation / serial communication |
| [W3-046](W3_testing_validation.md#w3-046) | Perception-sensor validation across weather/lighting (adverse-weather degradation per modality: camera/radar/lidar) | Perception-sensor validation (ADAS/ADS) |

### W4 — Toolchain & Standards

| ID | Title | Domain |
|---|---|---|
| [W4-001](W4_toolchain_standards.md#w4-001) | Fragmented heterogeneous toolchain, poor interoperability | Engineering tools |
| [W4-002](W4_toolchain_standards.md#w4-002) | Proprietary data formats and ARXML version/dialect fragmentation | Configuration / engineering data |
| [W4-003](W4_toolchain_standards.md#w4-003) | Manual ARXML authoring/editing error-prone and unscalable | Configuration / engineering data |
| [W4-004](W4_toolchain_standards.md#w4-004) | AUTOSAR configuration tool lock-in and licensing cost | Toolchain / commercial tools |
| [W4-005](W4_toolchain_standards.md#w4-005) | Configuration diff/merge and variant management in ARXML immature | Configuration / engineering data |
| [W4-006](W4_toolchain_standards.md#w4-006) | Requirements management tools legacy-heavy, hard to onboard | Requirements tools |
| [W4-007](W4_toolchain_standards.md#w4-007) | End-to-end traceability gaps (req → code → tests → safety) | Traceability / compliance |
| [W4-008](W4_toolchain_standards.md#w4-008) | Static analysis false positives and manual deviation effort (MISRA/CERT) | Code quality / standards |
| [W4-009](W4_toolchain_standards.md#w4-009) | MISRA/CERT standard version churn and migration burden | Standards / code quality |
| [W4-010](W4_toolchain_standards.md#w4-010) | Undecidable MISRA rules require manual review | Code quality / standards |
| [W4-011](W4_toolchain_standards.md#w4-011) | ISO 26262 compliance heavy documentation/process overhead | Functional safety |
| [W4-012](W4_toolchain_standards.md#w4-012) | Safety case maintenance and change-impact re-assessment cost | Functional safety |
| [W4-013](W4_toolchain_standards.md#w4-013) | Automotive SPICE assessment overhead and tailoring burden | Process quality |
| [W4-014](W4_toolchain_standards.md#w4-014) | ISO/SAE 21434 cybersecurity engineering integration cost | Cybersecurity |
| [W4-015](W4_toolchain_standards.md#w4-015) | UNECE R155 type-approval and CSMS supply-chain burden | Cybersecurity regulation |
| [W4-016](W4_toolchain_standards.md#w4-016) | UNECE R156 / ISO 24089 software update engineering complexity | Software update / OTA |
| [W4-017](W4_toolchain_standards.md#w4-017) | SOTIF validation of unknown unsafe scenarios doesn't scale | Safety / ADAS validation |
| [W4-018](W4_toolchain_standards.md#w4-018) | HIL test bench scarcity and scheduling bottlenecks | Testing infrastructure |
| [W4-019](W4_toolchain_standards.md#w4-019) | vECU fidelity gaps and integration friction with simulation | Simulation / virtual validation |
| [W4-020](W4_toolchain_standards.md#w4-020) | Generic CI/CD pipelines unsuitable for safety-critical embedded | DevOps / CI/CD |
| [W4-021](W4_toolchain_standards.md#w4-021) | Long build/compilation times for large AUTOSAR codebases | Build / tooling |
| [W4-022](W4_toolchain_standards.md#w4-022) | Tool onboarding, training time, single-person expertise | Human factors / tooling |
| [W4-023](W4_toolchain_standards.md#w4-023) | Supplier/OEM toolchain mismatch and data exchange friction | Supply chain / tooling |
| [W4-024](W4_toolchain_standards.md#w4-024) | PLM/PDM vs engineering-data (ARXML) integration gaps | Data management |
| [W4-025](W4_toolchain_standards.md#w4-025) | Open-source AUTOSAR tooling immature and unsupported | Open-source tooling |
| [W4-026](W4_toolchain_standards.md#w4-026) | Standards evolution and regional regulatory fragmentation | Standards / regulation |
| [W4-027](W4_toolchain_standards.md#w4-027) | Tool licensing, infrastructure and cost constraints | Toolchain economics |
| [W4-028](W4_toolchain_standards.md#w4-028) | Manual data transformation via spreadsheets/scripts ("glue work") | Process / tooling |
| [W4-029](W4_toolchain_standards.md#w4-029) | Test tool interoperability and coverage evidence management | Testing tools |
| [W4-030](W4_toolchain_standards.md#w4-030) | AI-assisted engineering tooling trust, certification, IP/data constraints | AI in engineering tools |
| [W4-031](W4_toolchain_standards.md#w4-031) | ISO 11898 CAN family: five-option interoperability matrix, FD-rate physical-layer failure, and timing re-analysis on migration | Vehicle networks / CAN data-link and physical layer |
| [W4-032](W4_toolchain_standards.md#w4-032) | ISO 15765 DoCAN/ISO-TP: silent aborts, flow-control state-machine races, and no inherent security | Vehicle networks / diagnostics transport |
| [W4-033](W4_toolchain_standards.md#w4-033) | ISO 13400 DoIP: spoofable discovery and routing activation, optional TLS, and per-OEM tester burden | Vehicle networks / diagnostics over IP |
| [W4-034](W4_toolchain_standards.md#w4-034) | UNECE R10 EMC type approval: dual vehicle/ESA routes, widening charging-mode matrix, and the 06-to-07 series transition | Regulation / electromagnetic compatibility (homologation) |
| [W4-035](W4_toolchain_standards.md#w4-035) | CERT C/C++ as a standalone standard: 2016-edition anchoring, mapping asymmetry versus MISRA, and bare-metal fit | Code quality / secure-coding standards |

### W5 — Human Skills & AI/Automation

| ID | Title | Domain |
|---|---|---|
| [W5-001](W5_skills_ai.md#w5-001) | Embedded software engineer shortage (capacity bottleneck) | Human skills / embedded |
| [W5-002](W5_skills_ai.md#w5-002) | AUTOSAR expertise gap (Classic & Adaptive) | Human skills / AUTOSAR |
| [W5-003](W5_skills_ai.md#w5-003) | Functional safety (ISO 26262) competency scarcity | Human skills / safety |
| [W5-004](W5_skills_ai.md#w5-004) | Cybersecurity expertise shortage | Human skills / cybersecurity |
| [W5-005](W5_skills_ai.md#w5-005) | AI/ML engineering capabilities gap in automotive | Human skills / AI-ML |
| [W5-006](W5_skills_ai.md#w5-006) | Requirements engineering skills gaps | Human skills / RE |
| [W5-007](W5_skills_ai.md#w5-007) | System/architecture engineering skills gaps | Human skills / systems |
| [W5-008](W5_skills_ai.md#w5-008) | Software integration expertise gaps | Human skills / integration |
| [W5-009](W5_skills_ai.md#w5-009) | Testing and validation expertise gaps | Human skills / testing |
| [W5-010](W5_skills_ai.md#w5-010) | Hardware/software co-design knowledge gaps | Human skills / HW-SW |
| [W5-011](W5_skills_ai.md#w5-011) | Toolchain knowledge gaps (vendor-specific) | Human skills / toolchain |
| [W5-012](W5_skills_ai.md#w5-012) | Knowledge silos, single-person expertise, turnover-driven loss | Human skills / KM |
| [W5-013](W5_skills_ai.md#w5-013) | Training and onboarding time/cost | Human skills / training |
| [W5-014](W5_skills_ai.md#w5-014) | Communication gaps across disciplines and organizations | Human skills / collaboration |
| [W5-015](W5_skills_ai.md#w5-015) | Compensation disadvantage vs tech-native rivals | Human skills / compensation |
| [W5-016](W5_skills_ai.md#w5-016) | AI adoption barriers: confidentiality, IP, NDA constraints | AI/automation / data governance |
| [W5-017](W5_skills_ai.md#w5-017) | LLM hallucination in safety-critical engineering | AI/automation / reliability |
| [W5-018](W5_skills_ai.md#w5-018) | Lack of automotive-specific datasets for fine-tuning local LLMs | AI/automation / data |
| [W5-019](W5_skills_ai.md#w5-019) | AI-generated code safety and certification gap | AI/automation / safety |
| [W5-020](W5_skills_ai.md#w5-020) | Explainability and accountability of AI outputs | AI/automation / governance |
| [W5-021](W5_skills_ai.md#w5-021) | Legacy skills obsolescence vs new digital competencies | Human skills / transformation |
| [W5-022](W5_skills_ai.md#w5-022) | Education pipeline mismatch | Human skills / education |
| [W5-023](W5_skills_ai.md#w5-023) | Aging workforce / retirement cliff | Human skills / demographics |
| [W5-024](W5_skills_ai.md#w5-024) | SDV / centralized computing skill gap | Human skills / SDV |
| [W5-025](W5_skills_ai.md#w5-025) | Absence of AI governance in engineering workflows | AI/automation / governance |
| [W5-026](W5_skills_ai.md#w5-026) | Semiconductor expertise shortage | Human skills / semiconductor workforce |
| [W5-027](W5_skills_ai.md#w5-027) | Domain-specific vehicle engineering knowledge gap | Human skills / domain knowledge (vehicle software, data, architecture, platforms) |
| [W5-028](W5_skills_ai.md#w5-028) | OEM/Tier-1/semiconductor collaboration breakdown in SDV programmes | Human skills / OEM / Tier-1 / semiconductor collaboration |
| [W5-029](W5_skills_ai.md#w5-029) | Documentation debt & knowledge-transfer failure | Human skills / knowledge management / documentation |

### G2 — Vehicle Domains (wave-2 addendum: G2-033..G2-039)

G2-001..G2-032 are standalone records listed in `G2_vehicle_domains.md` itself and are not reproduced in this index; only the wave-2 records G2-033..G2-039 are listed here.

| ID | Title | Domain |
|---|---|---|
| [G2-033](G2_vehicle_domains.md#g2-033) | Autonomous driving distinct from ADAS: fallback ownership (L3 human vs L4 system minimal-risk condition) and remote-assistance governance | Autonomous driving (ADS) distinct from ADAS driver support |
| [G2-034](G2_vehicle_domains.md#g2-034) | Transmission and drivetrain control deepening: shift-quality calibration explosion and feedforward-led control where direct clutch sensing is limited (extends G2-005) | Transmission / drivetrain control |
| [G2-035](G2_vehicle_domains.md#g2-035) | Suspension and active suspension deepening: road-preview envelope collapse (extends G2-009, which lacked Evidence) | Suspension / semi-active and active chassis control with road preview |
| [G2-036](G2_vehicle_domains.md#g2-036) | Commercial vehicles split: (A) road commercial-vehicle/body-builder interfaces and (B) off-highway/agriculture ISOBUS interoperability (extends G2-029) | Commercial vehicles / (A) road CV/body-builder; (B) off-highway and agriculture |
| [G2-037](G2_vehicle_domains.md#g2-037) | Two/three-wheeler electronics: ABS cost threshold at low displacement/power and EV battery/charger safety at minimal cost | Two/three-wheeler electronics / micromobility battery safety |
| [G2-038](G2_vehicle_domains.md#g2-038) | Aerospace-inspired reuse gap: DO-178C design-assurance evidence is not ISO 26262 ASIL evidence (extends G2-028) | Cross-industry platform reuse / avionics-to-automotive evidence |
| [G2-039](G2_vehicle_domains.md#g2-039) | Vehicle access and comfort digital key: PKES relay theft, UWB secure ranging, BLE session security, secure element and phone-as-key lifecycle (extends G2-026, G5-006) | Vehicle access / comfort and security (PKES and phone-as-key) |

### W6 — Bootloader & Flash Programming

| ID | Title | Domain |
|---|---|---|
| [W6-001](W6_bootloader_flash.md#w6-001) | No standardized automotive bootloader (AUTOSAR out of scope) | Bootloader architecture |
| [W6-002](W6_bootloader_flash.md#w6-002) | Bootloader memory layout and partitioning complexity | Bootloader / memory |
| [W6-003](W6_bootloader_flash.md#w6-003) | Secure boot chain-of-trust implementation gaps | Bootloader security |
| [W6-004](W6_bootloader_flash.md#w6-004) | Bootloader startup time and fast-boot constraints | Bootloader / timing |
| [W6-005](W6_bootloader_flash.md#w6-005) | Anti-rollback and version monotonicity enforcement gaps | Bootloader security / update |
| [W6-006](W6_bootloader_flash.md#w6-006) | Dual-bank / A-B update scheme complexity and flash cost | Bootloader / update strategy |
| [W6-007](W6_bootloader_flash.md#w6-007) | UDS flash programming protocol complexity | Diagnostics / flash programming |
| [W6-008](W6_bootloader_flash.md#w6-008) | Flash programming reliability under power transients | Flash programming / power |
| [W6-009](W6_bootloader_flash.md#w6-009) | Bootloader recovery and brick prevention | Bootloader reliability |
| [W6-010](W6_bootloader_flash.md#w6-010) | Application/bootloader interface contract gaps | Integration |
| [W6-011](W6_bootloader_flash.md#w6-011) | Calibration data and flash interaction | Calibration / flash |
| [W6-012](W6_bootloader_flash.md#w6-012) | Bootloader testing coverage gaps | Testing / bootloader |
| [W6-013](W6_bootloader_flash.md#w6-013) | Flash endurance and wear-leveling validation | Flash memory / reliability |
| [W6-014](W6_bootloader_flash.md#w6-014) | Power-loss and interrupted programming recovery testing | Testing / robustness |
| [W6-015](W6_bootloader_flash.md#w6-015) | Manufacturing/EOL flashing and production programming traceability | Manufacturing / EOL |
| [W6-016](W6_bootloader_flash.md#w6-016) | Diagnostic session transitions to bootloader | Diagnostics / bootloader |
| [W6-017](W6_bootloader_flash.md#w6-017) | Flash driver (MCAL) portability and abstraction gaps | Flash driver / MCAL |
| [W6-018](W6_bootloader_flash.md#w6-018) | Bootloader security vs. upgradability conflict | Bootloader security |
| [W6-019](W6_bootloader_flash.md#w6-019) | Key and certificate management lifecycle | Security / provisioning |
| [W6-020](W6_bootloader_flash.md#w6-020) | Bootloader size constraints and feature creep | Bootloader / resources |
| [W6-021](W6_bootloader_flash.md#w6-021) | Bootloader integration with AUTOSAR BSW | Integration / AUTOSAR |
| [W6-022](W6_bootloader_flash.md#w6-022) | Reprogramming throughput (CAN vs. DoIP/Ethernet) | Flash programming / performance |
| [W6-023](W6_bootloader_flash.md#w6-023) | Flash toolchain fragmentation | Toolchain |
| [W6-024](W6_bootloader_flash.md#w6-024) | Bootloader V&V evidence and ISO 26262 compliance | Functional safety / bootloader |
| [W6-025](W6_bootloader_flash.md#w6-025) | OTA and bootloader orchestration | OTA / bootloader |
| [W6-026](W6_bootloader_flash.md#w6-026) | Multi-ECU campaign consistency and partial-failure recovery | OTA / integration |
| [W6-027](W6_bootloader_flash.md#w6-027) | Bootloader self-update complexity | Bootloader / update |
| [W6-028](W6_bootloader_flash.md#w6-028) | Flash image integrity verification | Security / reliability |
| [W6-029](W6_bootloader_flash.md#w6-029) | Human skill gaps in bootloader/flash/security expertise | Human skills |
| [W6-030](W6_bootloader_flash.md#w6-030) | Late bootloader rework cost | Process / lifecycle |

### G6 — CDI Waves
<a id="g6-001" name="g6-001"></a>
| [G6-001](G6_cdi_bootloader.md#g6-001) | No standardized CDI bootloader (AUTOSAR out of scope) | CDI bootloader architecture |
| <a id="g6-002" name="g6-002"></a>[G6-002](G6_cdi_bootloader.md#g6-002) | CDI memory layout and partitioning complexity | CDI / memory |
| <a id="g6-003" name="g6-003"></a>[G6-003](G6_cdi_bootloader.md#g6-003) | Secure boot chain-of-trust implementation gaps | CDI security |
| <a id="g6-004" name="g6-004"></a>[G6-004](G6_cdi_bootloader.md#g6-004) | CDI startup time and fast-boot constraints | CDI / timing |
| <a id="g6-005" name="g6-005"></a>[G6-005](G6_cdi_bootloader.md#g6-005) | Anti-rollback and version monotonicity enforcement gaps | CDI security / update |
| <a id="g6-006" name="g6-006"></a>[G6-006](G6_cdi_bootloader.md#g6-006) | Dual-bank / A-B update scheme complexity and flash cost | CDI / update strategy |
| <a id="g6-007" name="g6-007"></a>[G6-007](G6_cdi_bootloader.md#g6-007) | UDS flash programming protocol complexity | Diagnostics / flash programming |
| <a id="g6-008" name="g6-008"></a>[G6-008](G6_cdi_bootloader.md#g6-008) | Flash programming reliability under power transients | Flash programming / power |
| <a id="g6-009" name="g6-009"></a>[G6-009](G6_cdi_bootloader.md#g6-009) | Bootloader recovery and brick prevention | CDI reliability |
| <a id="g6-010" name="g6-010"></a>[G6-010](G6_cdi_bootloader.md#g6-010) | Application/bootloader interface contract gaps | Integration |
| <a id="g6-011" name="g6-011"></a>[G6-011](G6_cdi_bootloader.md#g6-011) | Calibration data and flash interaction | Calibration / flash |
| <a id="g6-012" name="g6-012"></a>[G6-012](G6_cdi_bootloader.md#g6-012) | Bootloader testing coverage gaps | Testing / bootloader |
| <a id="g6-013" name="g6-013"></a>[G6-013](G6_cdi_bootloader.md#g6-013) | Flash endurance and wear-leveling validation | Flash memory / reliability |
| <a id="g6-014" name="g6-014"></a>[G6-014](G6_cdi_bootloader.md#g6-014) | Power-loss and interrupted programming recovery testing | Testing / robustness |
| <a id="g6-015" name="g6-015"></a>[G6-015](G6_cdi_bootloader.md#g6-015) | Manufacturing/EOL flashing and production programming traceability | Manufacturing / EOL |
| <a id="g6-016" name="g6-016"></a>[G6-016](G6_cdi_bootloader.md#g6-016) | Diagnostic session transitions to bootloader | Diagnostics / bootloader |
| <a id="g6-017" name="g6-017"></a>[G6-017](G6_cdi_bootloader.md#g6-017) | Flash driver (MCAL) portability and abstraction gaps | Flash driver / MCAL |
| <a id="g6-018" name="g6-018"></a>[G6-018](G6_cdi_bootloader.md#g6-018) | Bootloader security vs. upgradability conflict | CDI security |
| <a id="g6-019" name="g6-019"></a>[G6-019](G6_cdi_bootloader.md#g6-019) | Key and certificate management lifecycle | Security / provisioning |
| <a id="g6-020" name="g6-020"></a>[G6-020](G6_cdi_bootloader.md#g6-020) | Bootloader size constraints and feature creep | CDI / resources |
| <a id="g6-021" name="g6-021"></a>[G6-021](G6_cdi_bootloader.md#g6-021) | Bootloader integration with AUTOSAR BSW | Integration / AUTOSAR |
| <a id="g6-022" name="g6-022"></a>[G6-022](G6_cdi_bootloader.md#g6-022) | Reprogramming throughput (CAN vs. DoIP/Ethernet) | Flash programming / performance |
| <a id="g6-023" name="g6-023"></a>[G6-023](G6_cdi_bootloader.md#g6-023) | Flash toolchain fragmentation | Toolchain |
| <a id="g6-024" name="g6-024"></a>[G6-024](G6_cdi_bootloader.md#g6-024) | Bootloader V&V evidence and ISO 26262 compliance | Functional safety / CDI |
| <a id="g6-025" name="g6-025"></a>[G6-025](G6_cdi_bootloader.md#g6-025) | OTA and bootloader orchestration | OTA / CDI |
| <a id="g6-026" name="g6-026"></a>[G6-026](G6_cdi_bootloader.md#g6-026) | Multi-ECU campaign consistency and partial-failure recovery | OTA / integration |
| <a id="g6-027" name="g6-027"></a>[G6-027](G6_cdi_bootloader.md#g6-027) | Bootloader self-update complexity | CDI / update |
| <a id="g6-028" name="g6-028"></a>[G6-028](G6_cdi_bootloader.md#g6-028) | Flash image integrity verification | Security / reliability |
| <a id="g6-029" name="g6-029"></a>[G6-029](G6_cdi_bootloader.md#g6-029) | Human skill gaps in CDI/flash/security expertise | Human skills |
| <a id="g6-030" name="g6-030"></a>[G6-030](G6_cdi_bootloader.md#g6-030) | Late bootloader rework cost | Process / lifecycle |
| <a id="g6-031" name="g6-031"></a>[G6-031](G6_cdi_bootloader.md#g6-031) | OTA success rate for CDI bootloader updates | OTA / CDI |
| <a id="g6-032" name="g6-032"></a>[G6-032](G6_cdi_bootloader.md#g6-032) | Multi-ECU campaign consistency for CDI | OTA / integration |
| <a id="g6-033" name="g6-033"></a>[G6-033](G6_cdi_bootloader.md#g6-033) | CDI bootloader V&V evidence gaps | Functional safety / CDI |
| <a id="g6-034" name="g6-034"></a>[G6-034](G6_cdi_bootloader.md#g6-034) | CDI toolchain fragmentation | Toolchain |
| <a id="g6-035" name="g6-035"></a>[G6-035](G6_cdi_bootloader.md#g6-035) | CDI OTA orchestration consistency | OTA / CDI |
| <a id="g6-036" name="g6-036"></a>[G6-036](G6_cdi_bootloader.md#g6-036) | CDI flash image integrity verification | Security / reliability |
| <a id="g6-037" name="g6-037"></a>[G6-037](G6_cdi_bootloader.md#g6-037) | CDI human skill gaps in bootloader expertise | Human skills |
| <a id="g6-038" name="g6-038"></a>[G6-038](G6_cdi_bootloader.md#g6-038) | CDI late rework cost | Process / lifecycle |
| <a id="g6-039" name="g6-039"></a>[G6-039](G6_cdi_bootloader.md#g6-039) | CDI secure boot chain-of-trust | CDI security |
| <a id="g6-040" name="g6-040"></a>[G6-040](G6_cdi_bootloader.md#g6-040) | CDI memory partitioning complexity | CDI / memory |
| <a id="g6-041" name="g6-041"></a>[G6-041](G6_cdi_bootloader.md#g6-041) | CDI calibration data interaction | Calibration / flash |
| <a id="g6-042" name="g6-042"></a>[G6-042](G6_cdi_bootloader.md#g6-042) | CDI bootloader testing coverage | Testing / bootloader |
| <a id="g6-043" name="g6-043"></a>[G6-043](G6_cdi_bootloader.md#g6-043) | CDI flash endurance and wear leveling | Flash memory / reliability |
| <a id="g6-044" name="g6-044"></a>[G6-044](G6_cdi_bootloader.md#g6-044) | CDI power-loss recovery testing | Testing / robustness |
| <a id="g6-045" name="g6-045"></a>[G6-045](G6_cdi_bootloader.md#g6-045) | CDI manufacturing/EOL flashing traceability | Manufacturing / EOL |
| G6 Domain | CDI bootloader, flash, OTA, toolchain, standards | — |
### G7 — CDI Waves
<a id="g7-001" name="g7-001"></a>
| [G7-001](G7_asil_mixed_criticality.md#g7-001) | ASIL-A implication set (design, process, testing, evidence) | Functional safety / ASIL-A |
| <a id="g7-002" name="g7-002"></a>[G7-002](G7_asil_mixed_criticality.md#g7-002) | ASIL-B implication set (design, process, testing, evidence) | Functional safety / ASIL-B |
| <a id="g7-003" name="g7-003"></a>[G7-003](G7_asil_mixed_criticality.md#g7-003) | ASIL-C implication set (design, process, testing, evidence) | Functional safety / ASIL-C |
| <a id="g7-004" name="g7-004"></a>[G7-004](G7_asil_mixed_criticality.md#g7-004) | ASIL-D implication set (design, process, testing, evidence) | Functional safety / ASIL-D |
| <a id="g7-005" name="g7-005"></a>[G7-005](G7_asil_mixed_criticality.md#g7-005) | QM components: obligations, limits, and misuse | Functional safety / QM |
| <a id="g7-006" name="g7-006"></a>[G7-006](G7_asil_mixed_criticality.md#g7-006) | Freedom from interference: memory interference | Mixed-criticality / FFI |
| <a id="g7-007" name="g7-007"></a>[G7-007](G7_asil_mixed_criticality.md#g7-007) | Freedom from interference: timing interference | Mixed-criticality / FFI |
| <a id="g7-008" name="g7-008"></a>[G7-008](G7_asil_mixed_criticality.md#g7-008) | Freedom from interference: execution / control-flow interference | Mixed-criticality |
| <a id="g7-009" name="g7-009"></a>[G7-009](G7_asil_mixed_criticality.md#g7-009) | QM-ASIL coupling through shared libraries and common-cause paths | Mixed-criticality / dependent failure |
| <a id="g7-010" name="g7-010"></a>[G7-010](G7_asil_mixed_criticality.md#g7-010) | SWC partitioning by ASIL (granularity, allocation, interface discipline) | SW component design / mixed-criticality |
| G7 Domain | CDI mixed-criticality, FFI, SWC partitioning, multicore | — |
### G8 — CDI Waves
Materialized in `G8_semiconductor_chip.md`: 15 new full records (G8-006..010, 013..019, 022..024) and 9 view entries whose canonical evidence is in G1 (G8-001..005, 011, 012, 020, 021).
<a id="g8-001" name="g8-001"></a>
| [G8-001](G8_semiconductor_chip.md#g8-001) | Semiconductor content growth outpaces design and manufacturing capacity | Semiconductor architecture / chip design |
| <a id="g8-002" name="g8-002"></a>[G8-002](G8_semiconductor_chip.md#g8-002) | Automotive SoCs compete with AI/datacenter for advanced nodes and memory | Semiconductor supply chain / advanced nodes |
| <a id="g8-003" name="g8-003"></a>[G8-003](G8_semiconductor_chip.md#g8-003) | Memory hierarchy and bandwidth constraints for zonal E/E architectures | Semiconductor memory / bandwidth |
| <a id="g8-004" name="g8-004"></a>[G8-004](G8_semiconductor_chip.md#g8-004) | Chiplet integration and interconnect standardization gaps | Chiplet integration / interconnect |
| <a id="g8-005" name="g8-005"></a>[G8-005](G8_semiconductor_chip.md#g8-005) | Advanced-node fabrication capacity limits for automotive-grade silicon | Foundry capacity / automotive-grade |
| <a id="g8-006" name="g8-006"></a>[G8-006](G8_semiconductor_chip.md#g8-006) | ESD and Latch-up protection in mixed-signal chip domains | ESD / latch-up protection |
| <a id="g8-007" name="g8-007"></a>[G8-007](G8_semiconductor_chip.md#g8-007) | Clock distribution and timing skew in high-speed chip domains | Clock distribution / timing skew |
| <a id="g8-008" name="g8-008"></a>[G8-008](G8_semiconductor_chip.md#g8-008) | Power distribution network (PDN) integrity for ASIL-D domains | PDN integrity / ASIL-D |
| <a id="g8-009" name="g8-009"></a>[G8-009](G8_semiconductor_chip.md#g8-009) | Thermal management and hot-spot mitigation in dense chip domains | Thermal management / hot-spot |
| <a id="g8-010" name="g8-010"></a>[G8-010](G8_semiconductor_chip.md#g8-010) | Verification and validation coverage for chip-level safety | Chip-level V&V / coverage |
| <a id="g8-011" name="g8-011"></a>[G8-011](G8_semiconductor_chip.md#g8-011) | Qualification pipeline latency and regulatory compliance gaps | Qualification / regulatory |
| <a id="g8-012" name="g8-012"></a>[G8-012](G8_semiconductor_chip.md#g8-012) | Silicon bring-up and bring-up debug methodology gaps | Silicon bring-up / debug |
| <a id="g8-013" name="g8-013"></a>[G8-013](G8_semiconductor_chip.md#g8-013) | DAC/ADC calibration and validation accuracy gaps | DAC/ADC / calibration |
| <a id="g8-014" name="g8-014"></a>[G8-014](G8_semiconductor_chip.md#g8-014) | Memory controller and ECC configuration errors in automotive MCUs | Memory controller / ECC |
| <a id="g8-015" name="g8-015"></a>[G8-015](G8_semiconductor_chip.md#g8-015) | Power sequencing and reset timing marginality issues | Power sequencing / reset timing |
| <a id="g8-016" name="g8-016"></a>[G8-016](G8_semiconductor_chip.md#g8-016) | JTAG/SWD debug port security and exploitation risks | Debug port / security |
| <a id="g8-017" name="g8-017"></a>[G8-017](G8_semiconductor_chip.md#g8-017) | OTP/One-Time-Programmability fuse programming yield issues | OTP / yield |
| <a id="g8-018" name="g8-018"></a>[G8-018](G8_semiconductor_chip.md#g8-018) | Package-on-Package (PoP) and 3D IC integration risks | 3D IC / integration |
| <a id="g8-019" name="g8-019"></a>[G8-019](G8_semiconductor_chip.md#g8-019) | IP block integration and interface compliance gaps | IP block / integration |
| <a id="g8-020" name="g8-020"></a>[G8-020](G8_semiconductor_chip.md#g8-020) | Silicon lifecycle management and end-of-life tracking | Silicon lifecycle / EOL |
| <a id="g8-021" name="g8-021"></a>[G8-021](G8_semiconductor_chip.md#g8-021) | Package thermal resistance and board-level co-design | Package thermal / co-design |
| <a id="g8-022" name="g8-022"></a>[G8-022](G8_semiconductor_chip.md#g8-022) | Silicon test vector generation and exhaustiveness | Silicon test / vector generation |
| <a id="g8-023" name="g8-023"></a>[G8-023](G8_semiconductor_chip.md#g8-023) | Analog/mixed-signal test coverage gaps | Analog test / coverage |
| <a id="g8-024" name="g8-024"></a>[G8-024](G8_semiconductor_chip.md#g8-024) | Silicon manufacturing defect classification | Manufacturing defect / classification |
| G8 Domain | CDI semiconductor/hardware, memory, chip packaging | — |
### G9 — CDI Waves
<a id="g9-001" name="g9-001"></a>
| [G9-001](G9_domain_views.md#g9-001) | Body controller BCM consolidation, I/O abstraction and load control | Body |
| <a id="g9-002" name="g9-002"></a>[G9-002](G9_domain_views.md#g9-002) | Body: access/security vs safety and power-state timing | Body |
| <a id="g9-003" name="g9-003"></a>[G9-003](G9_domain_views.md#g9-003) | Body: variant explosion across trims and personalization data | Body (cross-domain) |
| <a id="g9-004" name="g9-004"></a>[G9-004](G9_domain_views.md#g9-004) | Body: cross-domain lesson - the quiet domain that stalls the vehicle | Body (cross-domain) |
| <a id="g9-005" name="g9-005"></a>[G9-005](G9_domain_views.md#g9-005) | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | Powertrain |
| <a id="g9-006" name="g9-006"></a>[G9-006](G9_domain_views.md#g9-006) | Powertrain: ASIL-C/D torque monitoring and OBD interplay | Powertrain |
| G9 Domain | CDI chassis/domain deep-dive (6 records) | — |
### G10 — CDI Waves
<a id="g10-001" name="g10-001"></a>
| [G10-001](G10_domain_views.md#g10-001) | Middleware: signal-service gateway correctness and timing | Middleware |
| <a id="g10-002" name="g10-002"></a>[G10-002](G10_domain_views.md#g10-002) | Middleware: time synchronisation and deterministic communication | Middleware |
| <a id="g10-003" name="g10-003"></a>[G10-003](G10_domain_views.md#g10-003) | Middleware: service versioning and mixed-version fleet coexistence | Middleware |
| <a id="g10-004" name="g10-004"></a>[G10-004](G10_domain_views.md#g10-004) | Middleware: cross-domain lesson - middleware as the integration contract | Middleware (cross-domain) |
| <a id="g10-005" name="g10-005"></a>[G10-005](G10_domain_views.md#g10-005) | Body: BCM consolidation, I/O abstraction and load control | Body |
| <a id="g10-006" name="g10-006"></a>[G10-006](G10_domain_views.md#g10-006) | Body: access/security vs safety and power-state timing | Body |
| <a id="g10-007" name="g10-007"></a>[G10-007](G10_domain_views.md#g10-007) | Body: variant explosion across trims and personalization data | Body (cross-domain) |
| <a id="g10-008" name="g10-008"></a>[G10-008](G10_domain_views.md#g10-008) | Body: cross-domain lesson - the quiet domain that stalls the vehicle | Body (cross-domain) |
| <a id="g10-009" name="g10-009"></a>[G10-009](G10_domain_views.md#g10-009) | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | Powertrain |
| <a id="g10-010" name="g10-010"></a>[G10-010](G10_domain_views.md#g10-010) | Powertrain: ASIL-C/D torque monitoring and OBD interplay | Powertrain |
| <a id="g10-011" name="g10-011"></a>[G10-011](G10_domain_views.md#g10-011) | Powertrain: emission-relevant calibration protection and field updates under regulation | Powertrain |
| <a id="g10-012" name="g10-012"></a>[G10-012](G10_domain_views.md#g10-012) | Powertrain: cross-domain lesson - torque and calibration as vehicle contracts | Powertrain (cross-domain) |
| <a id="g10-013" name="g10-013"></a>[G10-013](G10_domain_views.md#g10-013) | AD/ADAS: perception/fusion/planning pipeline and sensor integration | AD/ADAS |
| <a id="g10-014" name="g10-014"></a>[G10-014](G10_domain_views.md#g10-014) | AD/ADAS: SOTIF + ASIL-D motion control, ODD exits, and latency budgets | AD/ADAS |
| <a id="g10-015" name="g10-015"></a>[G10-015](G10_domain_views.md#g10-015) | AD/ADAS: ML model, map-data, and calibration updates vs homologation | AD/ADAS |
| G10 Domain | CDI middleware, body, powertrain, AD/ADAS (15 records) | — |
### G11 — CDI Waves
<a id="g11-001" name="g11-001"></a>
| [G11-001](G11_domain_views.md#g11-001) | Middleware: signal↔service gateway correctness and timing | Middleware |
| <a id="g11-002" name="g11-002"></a>[G11-002](G11_domain_views.md#g11-002) | Middleware: time synchronisation and deterministic communication | Middleware |
| <a id="g11-003" name="g11-003"></a>[G11-003](G11_domain_views.md#g11-003) | Middleware: service versioning and mixed-version fleet coexistence | Middleware |
| <a id="g11-004" name="g11-004"></a>[G11-004](G11_domain_views.md#g11-004) | Body: BCM consolidation, I/O abstraction and load control | Body |
| <a id="g11-005" name="g11-005"></a>[G11-005](G11_domain_views.md#g11-005) | Body: access/security vs safety and power-state timing | Body |
| <a id="g11-006" name="g11-006"></a>[G11-006](G11_domain_views.md#g11-006) | Body: variant explosion across trims and personalization data | Body (cross-domain) |
| <a id="g11-007" name="g11-007"></a>[G11-007](G11_domain_views.md#g11-007) | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | Powertrain |
| <a id="g11-008" name="g11-008"></a>[G11-008](G11_domain_views.md#g11-008) | Powertrain: ASIL-C/D torque monitoring and OBD interplay | Powertrain |
| G11 Domain | CDI middleware, body, powertrain (8 records) | — |

### W7 — ASIL & Mixed-Criticality / Multicore

| ID | Title | Domain |
|---|---|---|
| [W7-001](W7_asil_mixed_criticality_multicore.md#w7-001) | ASIL-A implication set (design, process, testing, evidence) | Functional safety / ASIL-A |
| [W7-002](W7_asil_mixed_criticality_multicore.md#w7-002) | ASIL-B implication set (design, process, testing, evidence) | Functional safety / ASIL-B |
| [W7-003](W7_asil_mixed_criticality_multicore.md#w7-003) | ASIL-C implication set (design, process, testing, evidence) | Functional safety / ASIL-C |
| [W7-004](W7_asil_mixed_criticality_multicore.md#w7-004) | ASIL-D implication set (design, process, testing, evidence) | Functional safety / ASIL-D |
| [W7-005](W7_asil_mixed_criticality_multicore.md#w7-005) | QM components: obligations, limits, and misuse | Functional safety / QM |
| [W7-006](W7_asil_mixed_criticality_multicore.md#w7-006) | Freedom from interference: memory interference | Mixed-criticality / FFI |
| [W7-007](W7_asil_mixed_criticality_multicore.md#w7-007) | Freedom from interference: timing interference | Mixed-criticality / FFI |
| [W7-008](W7_asil_mixed_criticality_multicore.md#w7-008) | Freedom from interference: execution / control-flow interference | Mixed-criticality / FFI |
| [W7-009](W7_asil_mixed_criticality_multicore.md#w7-009) | QM-ASIL coupling through shared libraries and common-cause paths | Mixed-criticality / dependent failure |
| [W7-010](W7_asil_mixed_criticality_multicore.md#w7-010) | SWC partitioning by ASIL (granularity, allocation, interface discipline) | SW component design / mixed-criticality |
| [W7-011](W7_asil_mixed_criticality_multicore.md#w7-011) | Runnable-to-task mapping under ASIL constraints | SW component design / AUTOSAR OS |
| [W7-012](W7_asil_mixed_criticality_multicore.md#w7-012) | Data consistency across ASIL boundaries | Mixed-criticality / RTE communication |
| [W7-013](W7_asil_mixed_criticality_multicore.md#w7-013) | End-to-end protection (E2E profiles, CRC/sequence) | Safety communication / E2E |
| [W7-014](W7_asil_mixed_criticality_multicore.md#w7-014) | Multicore core allocation for mixed-criticality | Multicore architecture / mixed-criticality |
| [W7-015](W7_asil_mixed_criticality_multicore.md#w7-015) | Multicore scheduling and timing analysis gaps | Multicore timing / AUTOSAR OS |
| [W7-016](W7_asil_mixed_criticality_multicore.md#w7-016) | Inter-core communication and spinlocks (shared-memory hazards, lock ordering, deadlock) | Multicore / mixed-criticality |
| [W7-017](W7_asil_mixed_criticality_multicore.md#w7-017) | Multicore timing verification (contention, cache effects, measurement vs analysis) | Multicore timing / V&V |
| [W7-018](W7_asil_mixed_criticality_multicore.md#w7-018) | OS-Applications and memory partitions (trusted vs untrusted, restart, containment) | Multi-partition / OS separation |
| [W7-019](W7_asil_mixed_criticality_multicore.md#w7-019) | Hypervisor guests for mixed-criticality (ASIL guest beside QM Linux/Android) | Virtualization / mixed-criticality |
| [W7-020](W7_asil_mixed_criticality_multicore.md#w7-020) | Inter-partition communication gateways (I/O routing, FFI boundary, covert channels) | Multi-partition communication / mixed-criticality |
| [W7-021](W7_asil_mixed_criticality_multicore.md#w7-021) | Mode management across partitions (ECU modes, partition requests, inconsistent assumptions) | Multi-partition / mode management |
| [W7-022](W7_asil_mixed_criticality_multicore.md#w7-022) | SWC to RTE to OS integration chain (contract vs execution phase, generation mismatch) | Application/BSW integration / RTE contract |
| [W7-023](W7_asil_mixed_criticality_multicore.md#w7-023) | COM and signal-service mapping under ASIL (grouping, atomicity, gateway timing) | Communication / mixed-criticality integration |
| [W7-024](W7_asil_mixed_criticality_multicore.md#w7-024) | Variant and calibration binding in mixed-criticality builds (post-build variants, sprawl, wrong-variant flashing) | Variants / calibration / production |
| [W7-025](W7_asil_mixed_criticality_multicore.md#w7-025) | Application integration testing across ASILs (SiL/HiL coverage, fault injection, robustness) | Integration testing / mixed-criticality V&V |
| [W7-026](W7_asil_mixed_criticality_multicore.md#w7-026) | BSW module integration under ASIL (mixed-ASIL stacking, scheduler, ownership) | BSW stack integration / mixed-criticality |
| [W7-027](W7_asil_mixed_criticality_multicore.md#w7-027) | BSW configuration consistency (ECUC parameters, multi-tool, post-build loadables) | BSW configuration / integration |
| [W7-028](W7_asil_mixed_criticality_multicore.md#w7-028) | RTE/BSW contract gaps (BswM/EcuM states, NvM job results, Dem discipline) | RTE/BSW contracts / state and fault handling |
| [W7-029](W7_asil_mixed_criticality_multicore.md#w7-029) | MCAL portability and verification burden (MCU change, re-verification, safety-manual assumptions) | MCAL / hardware-software interface |
| [W7-030](W7_asil_mixed_criticality_multicore.md#w7-030) | MCU driver safety challenges (watchdog, GPT, ADC, DMA, HSI and lockstep/EDC interaction) | MCAL drivers / safety mechanisms |

### G5 — Vehicle Domain Deep-Dive

| ID | Title | Domain |
|---|---|---|
| [G5-001](G5_domain_deep_dive.md#g5-001) | Middleware: signal-service gateway correctness and timing | Middleware |
| [G5-002](G5_domain_deep_dive.md#g5-002) | Middleware: time synchronisation and deterministic communication | Middleware |
| [G5-003](G5_domain_deep_dive.md#g5-003) | Middleware: service versioning and mixed-version fleet coexistence | Middleware |
| [G5-004](G5_domain_deep_dive.md#g5-004) | Middleware: cross-domain lesson - middleware as the integration contract | Middleware (cross-domain) |
| [G5-005](G5_domain_deep_dive.md#g5-005) | Body: BCM consolidation, I/O abstraction and load control | Body |
| [G5-006](G5_domain_deep_dive.md#g5-006) | Body: access/security vs safety and power-state timing | Body |
| [G5-007](G5_domain_deep_dive.md#g5-007) | Body: variant explosion across trims and personalization data | Body |
| [G5-008](G5_domain_deep_dive.md#g5-008) | Body: cross-domain lesson - the quiet domain that stalls the vehicle | Body (cross-domain) |
| [G5-009](G5_domain_deep_dive.md#g5-009) | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | Powertrain |
| [G5-010](G5_domain_deep_dive.md#g5-010) | Powertrain: ASIL-C/D torque monitoring and OBD interplay | Powertrain |
| [G5-011](G5_domain_deep_dive.md#g5-011) | Powertrain: emission-relevant calibration protection and field updates under regulation | Powertrain |
| [G5-012](G5_domain_deep_dive.md#g5-012) | Powertrain: cross-domain lesson - torque and calibration as vehicle contracts | Powertrain (cross-domain) |
| [G5-013](G5_domain_deep_dive.md#g5-013) | AD/ADAS: perception/fusion/planning pipeline and sensor integration | AD/ADAS |
| [G5-014](G5_domain_deep_dive.md#g5-014) | AD/ADAS: SOTIF + ASIL-D motion control, ODD exits, and latency budgets | AD/ADAS |
| [G5-015](G5_domain_deep_dive.md#g5-015) | AD/ADAS: ML model, map-data, and calibration updates vs homologation | AD/ADAS |
| [G5-016](G5_domain_deep_dive.md#g5-016) | AD/ADAS: cross-domain lesson - ADAS turns every shared resource into a safety case | AD/ADAS (cross-domain) |
| [G5-017](G5_domain_deep_dive.md#g5-017) | IVI/Infotainment: head-unit SoC with audio/nav stacks beside safety | IVI/Infotainment |
| [G5-018](G5_domain_deep_dive.md#g5-018) | IVI/Infotainment: QM-ASIL coexistence and telltale/display integrity | IVI/Infotainment |
| [G5-019](G5_domain_deep_dive.md#g5-019) | IVI/Infotainment: app-store cadence vs vehicle release discipline | IVI/Infotainment |
| [G5-020](G5_domain_deep_dive.md#g5-020) | IVI/Infotainment: cross-domain lesson - QM exuberance must not sink ASIL neighbours | IVI/Infotainment (cross-domain) |
| [G5-021](G5_domain_deep_dive.md#g5-021) | Cockpit: cluster/HUD/driver-monitoring consolidation on shared SoC | Cockpit |
| [G5-022](G5_domain_deep_dive.md#g5-022) | Cockpit: ASIL-B telltales, display-pipeline integrity, and rendering deadlines | Cockpit |
| [G5-023](G5_domain_deep_dive.md#g5-023) | Cockpit: HMI personalization and variants vs safety-constrained configuration | Cockpit |
| [G5-024](G5_domain_deep_dive.md#g5-024) | Cockpit: cross-domain lesson - the display is a safety actuator | Cockpit (cross-domain) |
| [G5-025](G5_domain_deep_dive.md#g5-025) | Zonal: I/O consolidation, power distribution, and network bridging in one controller | Zonal |
| [G5-026](G5_domain_deep_dive.md#g5-026) | Zonal: mixed-criticality up to ASIL-D on one controller and FFI evidence | Zonal |
| [G5-027](G5_domain_deep_dive.md#g5-027) | Zonal: software packaging, partial updates, and rollback for zonal controllers | Zonal |
| [G5-028](G5_domain_deep_dive.md#g5-028) | Zonal: cross-domain lesson - the zone is where domains collide | Zonal (cross-domain) |
| [G5-029](G5_domain_deep_dive.md#g5-029) | HPC: central-compute consolidation, virtualization strategy, and SOA deployment | HPC |
| [G5-030](G5_domain_deep_dive.md#g5-030) | HPC: mixed-criticality up to ASIL-D on shared SoC, hypervisor qualification, and interference evidence | HPC |
| [G5-031](G5_domain_deep_dive.md#g5-031) | HPC: container/VM image updates, atomic fleet rollout, and data-driven logging pipelines | HPC |
| [G5-032](G5_domain_deep_dive.md#g5-032) | HPC: cross-domain lesson - HPC as the convergence point | HPC (cross-domain) |

## G1 addendum (G1-036..G1-044)

G1-001..G1-035 predate this index and are listed in `G1_semiconductor_hardware.md` itself; only the wave-2 records G1-036..G1-044 are listed here. These 9 rows are part of the 397 standalone records but are excluded from the 369 index-listed count in the header, which covers W1-W7, G5 and G6-G11 plus the G2 addendum rows.

| ID | Title | Domain |
|---|---|---|
| [G1-036](G1_semiconductor_hardware.md#g1-036) | EEPROM emulation on data flash: endurance/retention budget shrinks with temperature and cycling | Non-volatile memory / data flash |
| [G1-037](G1_semiconductor_hardware.md#g1-037) | GPU/NPU accelerators: determinism, safety mechanisms and compiler/toolchain lock-in | Accelerator architecture / HPC software |
| [G1-038](G1_semiconductor_hardware.md#g1-038) | Silicon errata propagate into MCAL/driver workarounds, placement rules and feature bans | Silicon errata / MCAL and device drivers |
| [G1-039](G1_semiconductor_hardware.md#g1-039) | LPDDR safety ceiling: SECDED diagnostic coverage does not close ASIL-B KPIs; multi-bit/addressing FIT dominates the residual | DRAM / functional safety |
| [G1-040](G1_semiconductor_hardware.md#g1-040) | Traction power semiconductors (SiC/IGBT): dead-time and gate-drive parameters land in software | Power semiconductors / traction inverter control |
| [G1-041](G1_semiconductor_hardware.md#g1-041) | FPGA soft errors and the safety-architecture cost of mitigation (TMR, scrubbing, isolation) | FPGA / programmable logic safety |
| [G1-042](G1_semiconductor_hardware.md#g1-042) | PCN and fab-transfer delta requalification latency gates the whole supply chain | Supply chain / change management |
| [G1-043](G1_semiconductor_hardware.md#g1-043) | Package/board reliability degradation presents as intermittent software faults | Package and board-level reliability |
| [G1-044](G1_semiconductor_hardware.md#g1-044) | Managed NAND (eMMC/UFS) lifetime in HPCs: wear, housekeeping and power-loss behaviour are opaque to the host | Managed storage (eMMC/UFS) / HPC platform |

---

## 3. Domain index

### Requirements engineering
[W1-001](W1_requirements_system.md#w1-001), [W1-002](W1_requirements_system.md#w1-002), [W1-003](W1_requirements_system.md#w1-003), [W1-004](W1_requirements_system.md#w1-004), [W1-005](W1_requirements_system.md#w1-005), [W1-006](W1_requirements_system.md#w1-006), [W5-006](W5_skills_ai.md#w5-006)

### System engineering / architecture
[W1-006](W1_requirements_system.md#w1-006), [W1-007](W1_requirements_system.md#w1-007), [W1-008](W1_requirements_system.md#w1-008), [W1-009](W1_requirements_system.md#w1-009), [W1-016](W1_requirements_system.md#w1-016), [W1-017](W1_requirements_system.md#w1-017), [W1-018](W1_requirements_system.md#w1-018), [W5-007](W5_skills_ai.md#w5-007)

### Timing (AUTOSAR / network)
[W1-010](W1_requirements_system.md#w1-010), [W1-018](W1_requirements_system.md#w1-018), [W2-007](W2_autosar_middleware.md#w2-007), [W2-008](W2_autosar_middleware.md#w2-008), [W2-013](W2_autosar_middleware.md#w2-013)

### Variant / configuration management
[W1-011](W1_requirements_system.md#w1-011), [W1-013](W1_requirements_system.md#w1-013), [W2-001](W2_autosar_middleware.md#w2-001), [W2-011](W2_autosar_middleware.md#w2-011), [W2-015](W2_autosar_middleware.md#w2-015), [W4-002](W4_toolchain_standards.md#w4-002), [W4-003](W4_toolchain_standards.md#w4-003), [W4-005](W4_toolchain_standards.md#w4-005)

### AUTOSAR Classic
[W2-001](W2_autosar_middleware.md#w2-001), [W2-005](W2_autosar_middleware.md#w2-005), [W2-006](W2_autosar_middleware.md#w2-006), [W2-012](W2_autosar_middleware.md#w2-012), [W2-013](W2_autosar_middleware.md#w2-013)

### AUTOSAR Adaptive
[W2-002](W2_autosar_middleware.md#w2-002), [W2-003](W2_autosar_middleware.md#w2-003), [W2-004](W2_autosar_middleware.md#w2-004), [W2-014](W2_autosar_middleware.md#w2-014), [W2-016](W2_autosar_middleware.md#w2-016), [W2-017](W2_autosar_middleware.md#w2-017), [W2-018](W2_autosar_middleware.md#w2-018), [W2-020](W2_autosar_middleware.md#w2-020)

### Middleware (SOME/IP, DDS)
[W2-007](W2_autosar_middleware.md#w2-007), [W2-008](W2_autosar_middleware.md#w2-008), [G5-001](G5_domain_deep_dive.md#g5-001)..[G5-004](G5_domain_deep_dive.md#g5-004)

### Virtualization / hypervisors
[W2-009](W2_autosar_middleware.md#w2-009), [W1-016](W1_requirements_system.md#w1-016)

### OTA / bootloader / software update
[W2-010](W2_autosar_middleware.md#w2-010), [W4-016](W4_toolchain_standards.md#w4-016), [W6-001](W6_bootloader_flash.md#w6-001)..[W6-030](W6_bootloader_flash.md#w6-030), [W7-024](W7_asil_mixed_criticality_multicore.md#w7-024), [G5-027](G5_domain_deep_dive.md#g5-027), [G5-031](G5_domain_deep_dive.md#g5-031), G6-025..G6-036, G7-007..G7-010

### Bootloader / flash programming
[W6-001](W6_bootloader_flash.md#w6-001)..[W6-030](W6_bootloader_flash.md#w6-030), [G6-001](KNOWLEDGE_INDEX.md#g6-001)..G6-030

### CDI / chip-domain interface
[G6-001](KNOWLEDGE_INDEX.md#g6-001)..G6-045, [G7-001](KNOWLEDGE_INDEX.md#g7-001)..G7-010, [G8-001](KNOWLEDGE_INDEX.md#g8-001)..G8-024, [G9-001](KNOWLEDGE_INDEX.md#g9-001)..G9-006, [G10-001](KNOWLEDGE_INDEX.md#g10-001)..G10-015, [G11-001](KNOWLEDGE_INDEX.md#g11-001)..G11-008

### ASIL / mixed-criticality
[W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-030](W7_asil_mixed_criticality_multicore.md#w7-030)

### ASIL / mixed-criticality
[W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-030](W7_asil_mixed_criticality_multicore.md#w7-030)

### Multicore / multi-partition
[W7-014](W7_asil_mixed_criticality_multicore.md#w7-014)..[W7-021](W7_asil_mixed_criticality_multicore.md#w7-021)

### Vehicle domains (deep-dive)
[G5-001](G5_domain_deep_dive.md#g5-001)..[G5-032](G5_domain_deep_dive.md#g5-032), [G6-001](KNOWLEDGE_INDEX.md#g6-001)..G6-045, [G7-001](KNOWLEDGE_INDEX.md#g7-001)..G7-010

### Testing & validation (general)
[W3-001](W3_testing_validation.md#w3-001)..[W3-038](W3_testing_validation.md#w3-038) (all), [W4-018](W4_toolchain_standards.md#w4-018), [W4-019](W4_toolchain_standards.md#w4-019), [W4-029](W4_toolchain_standards.md#w4-029)

### MIL / SIL / PIL
[W3-001](W3_testing_validation.md#w3-001), [W3-002](W3_testing_validation.md#w3-002), [W3-003](W3_testing_validation.md#w3-003), [W3-004](W3_testing_validation.md#w3-004), [W3-005](W3_testing_validation.md#w3-005), [W3-006](W3_testing_validation.md#w3-006), [W3-008](W3_testing_validation.md#w3-008), [W3-009](W3_testing_validation.md#w3-009)

### HIL
[W3-010](W3_testing_validation.md#w3-010), [W3-011](W3_testing_validation.md#w3-011), [W3-012](W3_testing_validation.md#w3-012), [W3-013](W3_testing_validation.md#w3-013), [W3-014](W3_testing_validation.md#w3-014), [W3-016](W3_testing_validation.md#w3-016), [W4-018](W4_toolchain_standards.md#w4-018)

### vECU
[W3-004](W3_testing_validation.md#w3-004), [W3-007](W3_testing_validation.md#w3-007), [W4-019](W4_toolchain_standards.md#w4-019)

### ADAS / ADS scenario validation
[W3-017](W3_testing_validation.md#w3-017), [W3-018](W3_testing_validation.md#w3-018), [W3-019](W3_testing_validation.md#w3-019), [W3-020](W3_testing_validation.md#w3-020), [W4-017](W4_toolchain_standards.md#w4-017)

### Environmental / durability / EMC
[W3-021](W3_testing_validation.md#w3-021)

### Compliance (ISO 26262, ASPICE, etc.)
[W1-014](W1_requirements_system.md#w1-014), [W3-025](W3_testing_validation.md#w3-025), [W4-011](W4_toolchain_standards.md#w4-011), [W4-012](W4_toolchain_standards.md#w4-012), [W4-013](W4_toolchain_standards.md#w4-013), [W4-017](W4_toolchain_standards.md#w4-017), [W4-026](W4_toolchain_standards.md#w4-026)

### Standards / regulations / cybersecurity
[W4-014](W4_toolchain_standards.md#w4-014), [W4-015](W4_toolchain_standards.md#w4-015), [W4-016](W4_toolchain_standards.md#w4-016), [W4-026](W4_toolchain_standards.md#w4-026), [W1-014](W1_requirements_system.md#w1-014)

### Traceability
[W1-003](W1_requirements_system.md#w1-003), [W3-023](W3_testing_validation.md#w3-023), [W4-007](W4_toolchain_standards.md#w4-007)

### Static analysis / code quality (MISRA/CERT)
[W4-008](W4_toolchain_standards.md#w4-008), [W4-009](W4_toolchain_standards.md#w4-009), [W4-010](W4_toolchain_standards.md#w4-010)

### Toolchain / tooling
[W2-005](W2_autosar_middleware.md#w2-005), [W4-001](W4_toolchain_standards.md#w4-001), [W4-004](W4_toolchain_standards.md#w4-004), [W4-006](W4_toolchain_standards.md#w4-006), [W4-020](W4_toolchain_standards.md#w4-020), [W4-021](W4_toolchain_standards.md#w4-021), [W4-022](W4_toolchain_standards.md#w4-022), [W4-023](W4_toolchain_standards.md#w4-023), [W4-024](W4_toolchain_standards.md#w4-024), [W4-025](W4_toolchain_standards.md#w4-025), [W4-027](W4_toolchain_standards.md#w4-027), [W4-028](W4_toolchain_standards.md#w4-028), [W4-030](W4_toolchain_standards.md#w4-030)

### Build / CI/CD
[W4-020](W4_toolchain_standards.md#w4-020), [W4-021](W4_toolchain_standards.md#w4-021)

### Data management / PLM / glue work
[W4-024](W4_toolchain_standards.md#w4-024), [W4-028](W4_toolchain_standards.md#w4-028)

### Human skills / workforce
[W1-015](W1_requirements_system.md#w1-015), [W2-019](W2_autosar_middleware.md#w2-019), [W3-038](W3_testing_validation.md#w3-038), [W4-022](W4_toolchain_standards.md#w4-022), [W5-001](W5_skills_ai.md#w5-001)..[W5-025](W5_skills_ai.md#w5-025)

### AI / automation
[W4-030](W4_toolchain_standards.md#w4-030), [W5-016](W5_skills_ai.md#w5-016), [W5-017](W5_skills_ai.md#w5-017), [W5-018](W5_skills_ai.md#w5-018), [W5-019](W5_skills_ai.md#w5-019), [W5-020](W5_skills_ai.md#w5-020), [W5-025](W5_skills_ai.md#w5-025)

### Knowledge management / training / communication
[W5-012](W5_skills_ai.md#w5-012), [W5-013](W5_skills_ai.md#w5-013), [W5-014](W5_skills_ai.md#w5-014), [W5-022](W5_skills_ai.md#w5-022), [W5-023](W5_skills_ai.md#w5-023)

---

## 4. Key terms index (term → problem IDs)

- **ADAS/ADS** — [W1-004](W1_requirements_system.md#w1-004), [W3-017](W3_testing_validation.md#w3-017), [W3-018](W3_testing_validation.md#w3-018), [W3-019](W3_testing_validation.md#w3-019), [W3-020](W3_testing_validation.md#w3-020), [W4-017](W4_toolchain_standards.md#w4-017), [W5-005](W5_skills_ai.md#w5-005), [G5-013](G5_domain_deep_dive.md#g5-013)..[G5-016](G5_domain_deep_dive.md#g5-016)
- **Ambiguity (requirements)** — [W1-001](W1_requirements_system.md#w1-001), [W1-005](W1_requirements_system.md#w1-005), [W5-006](W5_skills_ai.md#w5-006)
- **ARXML** — [W1-013](W1_requirements_system.md#w1-013), [W2-001](W2_autosar_middleware.md#w2-001), [W2-015](W2_autosar_middleware.md#w2-015), [W4-002](W4_toolchain_standards.md#w4-002), [W4-003](W4_toolchain_standards.md#w4-003), [W4-005](W4_toolchain_standards.md#w4-005)
- **ASPICE** — [W1-014](W1_requirements_system.md#w1-014), [W3-025](W3_testing_validation.md#w3-025), [W3-032](W3_testing_validation.md#w3-032), [W4-013](W4_toolchain_standards.md#w4-013)
- **AUTOSAR Classic** — [W2-006](W2_autosar_middleware.md#w2-006), [W2-013](W2_autosar_middleware.md#w2-013), [W4-004](W4_toolchain_standards.md#w4-004)
- **AUTOSAR Adaptive** — [W2-003](W2_autosar_middleware.md#w2-003), [W2-004](W2_autosar_middleware.md#w2-004), [W2-014](W2_autosar_middleware.md#w2-014), [W2-017](W2_autosar_middleware.md#w2-017), [W2-018](W2_autosar_middleware.md#w2-018), [W2-020](W2_autosar_middleware.md#w2-020)
- **Bus/Ethernet/network timing** — [W1-018](W1_requirements_system.md#w1-018), [W2-007](W2_autosar_middleware.md#w2-007), [W2-008](W2_autosar_middleware.md#w2-008)
- **Change management / late changes** — [W1-005](W1_requirements_system.md#w1-005), [W1-017](W1_requirements_system.md#w1-017), [W4-012](W4_toolchain_standards.md#w4-012)
- **Cloud HIL** — [W3-015](W3_testing_validation.md#w3-015)
- **Compliance overhead** — [W1-014](W1_requirements_system.md#w1-014), [W3-025](W3_testing_validation.md#w3-025), [W4-011](W4_toolchain_standards.md#w4-011), [W4-013](W4_toolchain_standards.md#w4-013), [W4-026](W4_toolchain_standards.md#w4-026)
- **Cybersecurity** — [W4-014](W4_toolchain_standards.md#w4-014), [W4-015](W4_toolchain_standards.md#w4-015), [W5-004](W5_skills_ai.md#w5-004)
- **DDS** — [W2-008](W2_autosar_middleware.md#w2-008)
- **Fault injection** — [W3-033](W3_testing_validation.md#w3-033)
- **Flakiness / nondeterminism** — [W3-003](W3_testing_validation.md#w3-003), [W3-019](W3_testing_validation.md#w3-019), [W3-029](W3_testing_validation.md#w3-029)
- **Functional safety (ISO 26262)** — [W2-004](W2_autosar_middleware.md#w2-004), [W2-018](W2_autosar_middleware.md#w2-018), [W3-034](W3_testing_validation.md#w3-034), [W4-011](W4_toolchain_standards.md#w4-011), [W4-012](W4_toolchain_standards.md#w4-012), [W5-003](W5_skills_ai.md#w5-003), [W5-019](W5_skills_ai.md#w5-019), [W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-030](W7_asil_mixed_criticality_multicore.md#w7-030)
- **Hallucination (LLM)** — [W5-017](W5_skills_ai.md#w5-017), [W5-020](W5_skills_ai.md#w5-020)
- **HIL** — [W3-010](W3_testing_validation.md#w3-010)..[W3-016](W3_testing_validation.md#w3-016), [W4-018](W4_toolchain_standards.md#w4-018)
- **Hypervisor / virtualization** — [W2-009](W2_autosar_middleware.md#w2-009), [W1-016](W1_requirements_system.md#w1-016), [W7-019](W7_asil_mixed_criticality_multicore.md#w7-019), [G5-030](G5_domain_deep_dive.md#g5-030)
- **Integration (multi-ECU)** — [W5-008](W5_skills_ai.md#w5-008), [W1-006](W1_requirements_system.md#w1-006), [W1-007](W1_requirements_system.md#w1-007)
- **Interface governance** — [W1-007](W1_requirements_system.md#w1-007), [W1-008](W1_requirements_system.md#w1-008)
- **Knowledge silos / turnover** — [W5-012](W5_skills_ai.md#w5-012), [W5-023](W5_skills_ai.md#w5-023), [W4-022](W4_toolchain_standards.md#w4-022)
- **MBSE** — [W1-009](W1_requirements_system.md#w1-009), [W5-007](W5_skills_ai.md#w5-007)
- **MIL/SIL/PIL** — [W3-001](W3_testing_validation.md#w3-001)..[W3-009](W3_testing_validation.md#w3-009)
- **MISRA/CERT** — [W4-008](W4_toolchain_standards.md#w4-008), [W4-009](W4_toolchain_standards.md#w4-009), [W4-010](W4_toolchain_standards.md#w4-010)
- **ML/AI requirements** — [W1-004](W1_requirements_system.md#w1-004)
- **Multicore** — [W2-006](W2_autosar_middleware.md#w2-006), [W7-014](W7_asil_mixed_criticality_multicore.md#w7-014)..[W7-017](W7_asil_mixed_criticality_multicore.md#w7-017)
- **Mixed-criticality / FFI** — [W7-006](W7_asil_mixed_criticality_multicore.md#w7-006)..[W7-009](W7_asil_mixed_criticality_multicore.md#w7-009), [W7-018](W7_asil_mixed_criticality_multicore.md#w7-018)..[W7-021](W7_asil_mixed_criticality_multicore.md#w7-021), [G5-026](G5_domain_deep_dive.md#g5-026), [G5-030](G5_domain_deep_dive.md#g5-030), G7-006..G7-008
- **CDD / chip-domain interface** — [G6-001](KNOWLEDGE_INDEX.md#g6-001)..G6-045, [G7-001](KNOWLEDGE_INDEX.md#g7-001)..G7-010
- **ASIL-D** — [W7-004](W7_asil_mixed_criticality_multicore.md#w7-004), G7-004, [G5-026](G5_domain_deep_dive.md#g5-026), G5-030
- **ODD / scenario coverage** — [W3-018](W3_testing_validation.md#w3-018), [W4-017](W4_toolchain_standards.md#w4-017)
- **Onboarding / training cost** — [W5-013](W5_skills_ai.md#w5-013), [W4-022](W4_toolchain_standards.md#w4-022)
- **OTA / FOTA** — [W2-010](W2_autosar_middleware.md#w2-010), [W4-016](W4_toolchain_standards.md#w4-016), [W7-024](W7_asil_mixed_criticality_multicore.md#w7-024), [G5-027](G5_domain_deep_dive.md#g5-027), [G5-031](G5_domain_deep_dive.md#g5-031)
- **Bootloader / flash programming** — [W6-001](W6_bootloader_flash.md#w6-001)..[W6-030](W6_bootloader_flash.md#w6-030), [W7-024](W7_asil_mixed_criticality_multicore.md#w7-024)
- **Proving ground** — [W3-017](W3_testing_validation.md#w3-017)
- **Regression testing** — [W3-028](W3_testing_validation.md#w3-028)
- **Requirements traceability** — [W1-003](W1_requirements_system.md#w1-003), [W4-007](W4_toolchain_standards.md#w4-007)
- **Rework cost** — [W1-012](W1_requirements_system.md#w1-012), [W1-001](W1_requirements_system.md#w1-001)
- **Scenario reuse** — [W3-020](W3_testing_validation.md#w3-020)
- **Shift-left** — [W3-031](W3_testing_validation.md#w3-031)
- **Skill gaps** — [W1-015](W1_requirements_system.md#w1-015), [W2-019](W2_autosar_middleware.md#w2-019), [W5-001](W5_skills_ai.md#w5-001)..[W5-011](W5_skills_ai.md#w5-011), [W5-021](W5_skills_ai.md#w5-021)..[W5-024](W5_skills_ai.md#w5-024)
- **SOME/IP** — [W2-007](W2_autosar_middleware.md#w2-007)
- **SOTIF (ISO 21448)** — W1-014, W4-017
- **Talent shortage (embedded)** — [W5-001](W5_skills_ai.md#w5-001)
- **Test case spec quality** — [W3-024](W3_testing_validation.md#w3-024)
- **Test data management (TDM)** — [W3-030](W3_testing_validation.md#w3-030)
- **Test tool interoperability** — [W3-036](W3_testing_validation.md#w3-036), [W4-029](W4_toolchain_standards.md#w4-029)
- **Timing analysis unsolved** — [W1-010](W1_requirements_system.md#w1-010), W2-004
- **Tool lock-in / licensing** — [W4-004](W4_toolchain_standards.md#w4-004), [W4-027](W4_toolchain_standards.md#w4-027)
- **Traceability (horizontal XiL)** — [W3-023](W3_testing_validation.md#w3-023)
- **Unit testing** — [W3-032](W3_testing_validation.md#w3-032)
- **vECU** — [W3-004](W3_testing_validation.md#w3-004), [W3-007](W3_testing_validation.md#w3-007), [W4-019](W4_toolchain_standards.md#w4-019)
- **Variant explosion** — [W1-011](W1_requirements_system.md#w1-011), [W2-011](W2_autosar_middleware.md#w2-011), [W3-011](W3_testing_validation.md#w3-011)
- **Vendor lock-in** — [W2-005](W2_autosar_middleware.md#w2-005), W4-004
- **Zonal / centralised architecture** — [W1-016](W1_requirements_system.md#w1-016), [W2-009](W2_autosar_middleware.md#w2-009), [W5-024](W5_skills_ai.md#w5-024), [G5-025](G5_domain_deep_dive.md#g5-025)..[G5-032](G5_domain_deep_dive.md#g5-032)

---

## 5. Cross-cutting themes (from reports)

1. **Requirements & architecture are coupled** — incomplete requirements + no system-level architecture + no interface governance = integration as discovery (W1).
2. **Tool fragmentation is a root cause, not just symptom** — ALM tools store artifacts but don't enforce semantic consistency; ARXML serialization not canonical (W1, W2, W4).
3. **Compliance is both genuine safety work and avoidable overhead** — boundary organisation-specific and poorly measured (W1, W4).
4. **MBSE is the proposed cure but blocked** by culture, skills, tooling, governance (W1).
5. **Timing analysis is a safety-relevant unsolved problem** underpinning zonal/centralised transition (W1, W2).
6. **ML/AI introduces new RE categories** (data, ODD, monitors) classic RE/traceability don't cover (W1, W4, W5).
7. **Classic AUTOSAR is not going away** — Adaptive has not gained traction as hoped; hybrid is reality (W2).
8. **Testing is the dominant cost/schedule driver** — up to 50% of dev cost; invalid failures up to 91% (W3).
9. **Shift-left ambition vs reality gap** — 33% implemented; not testing early enough rising (W3).
10. **Talent shortage is structural** — embedded, AUTOSAR, safety, cybersecurity, AI/ML, systems (W5).
11. **AI adoption blocked by confidentiality, IP, hallucination, certification gaps** (W5, [W4-030](W4_toolchain_standards.md#w4-030)).

---

## 6. Notes

- **Editor note (2026-12-15) - G8/G6-G11 reconciliation:** Standalone total updated 397 -> 412 (+15 G8-new full records in `G8_semiconductor_chip.md`); 93 view/restated IDs (G6 45, G7 10, G8-view 9, G9 6, G10 15, G11 8) now materialized as mapping/view files linked from their rows above; distinct IDs overall unchanged at 505 (412 + 93). The earlier 369 index-listed convention is superseded by the header definitions; the wave-2 note below is kept as dated history. All 397 W1-G5 legacy records were field-completed 2026-12-15 (audit incomplete = 0; TODO(author) remains where quantification is absent).

- **Editor note (2026-12-15) — wave-2 integration:** Added 47 wave-2 records to this index, with titles verified against the source headings: W1-019..W1-020 (+2), W2-021..W2-032 (+12), W3-039..W3-046 (+8), W4-031..W4-035 (+5), W5-026..W5-029 (+4), G2-033..G2-039 (+7, new G2 addendum section) and G1-036..G1-044 (+9, new G1 addendum section). Standalone records now total 397 and index-listed records 369 (see header for both breakdowns; distinct IDs overall 505). G1 addendum scope: G1-001..G1-035 predate this index and remain listed in `G1_semiconductor_hardware.md` itself, so only G1-036..G1-044 appear above; likewise only G2-033..G2-039 appear in the G2 section, with G2-001..G2-032 listed in `G2_vehicle_domains.md` itself.
- Problem records follow the structured format in each W*.md (Domain, Lifecycle stage, Problem, Root cause, Evidence, Automation feasibility, AI applicability, Human approval, Confidence, Unanswered questions).
- Numerical claims are sourced; treat market/workforce stats as estimates (see each report's limitations).
- This index is a navigation aid; consult the source reports for full evidence and citations.

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)
