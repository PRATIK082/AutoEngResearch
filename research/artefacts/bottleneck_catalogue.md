# Engineering Bottleneck Catalogue

**Artefact:** #9 (Task.md Â§15)  
**Source basis:** research/W1â€“W5, G1â€“G4, KNOWLEDGE_INDEX.md, part6_ch35_problem_catalogue.md, part3â€“part7 book chapters  
**Date:** 2026-11-05  
**Scope:** Consolidated catalogue of engineering bottlenecks across the automotive software lifecycle, with root-cause problem IDs, impact, and automation feasibility. Bottleneck IDs (BN-*) are artefact-local keys cross-referencing problem IDs.

---

## 1. How to read this catalogue

- **BN-ID:** artefact-local bottleneck identifier.
- **Problem IDs:** canonical problem records from research (W1â€“W5, G1â€“G4) that are root causes or primary contributors.
- **Impact:** qualitative impact class (Time / Cost / Quality / Safety / Schedule), with sourced metrics where available.
- **Frequency/Severity:** sourced where available; otherwise stated as "Pervasive / High" (estimate).
- **Automation feasibility:** Low / Medium / High per source problem records (human judgement retained for safety-critical sign-off).

Numerical values are sourced estimates, not audited facts (see DATA_VERIFY.md).

---

## 2. Requirements and system engineering bottlenecks

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-01 | Ambiguous, underspecified natural-language requirements | Requirements | [W1-001](../W1_requirements_system.md#w1-001), [W1-005](../W1_requirements_system.md#w1-005), [W5-006](../W5_skills_ai.md#w5-006) | Rework, late defects | Pervasive | Templates enforce structure not semantics | Medium |
| BN-02 | Unconnected abstraction levels (SHRQâ†’SyRQâ†’SWRQâ†’HWRQ) | Requirements/SE | [W1-002](../W1_requirements_system.md#w1-002), [W1-006](../W1_requirements_system.md#w1-006) | Late integration surprises | High (72%+ agreement) | Links present but wrong | Mediumâ€“High |
| BN-03 | Requirements traceability burden and stale links | All | [W1-003](../W1_requirements_system.md#w1-003), [W4-007](../W4_toolchain_standards.md#w4-007) | Compliance evidence gaps, audit findings | High | Manual linking; cross-domain (ML) uncovered | Medium |
| BN-04 | Late and uncontrolled requirement changes | All | W1-005, [W1-017](../W1_requirements_system.md#w1-017) | Rework, schedule slip | High | CCBs slow; no automated impact propagation | Medium |
| BN-05 | Incomplete requirements handed to suppliers (assumption-driven dev) | System engineering | W1-006 | Integration becomes discovery; launch slip | High | ICDs static; MBSE adoption low | Medium |
| BN-06 | Unstable interfaces and no single source of truth | Architecture/integration | [W1-007](../W1_requirements_system.md#w1-007) | Mismatched interfaces; over-engineering | High | AUTOSAR standardises BSW only | Medium |
| BN-07 | Inconsistent architecture across suppliers/OEM | Architecture | [W1-008](../W1_requirements_system.md#w1-008), W1-017 | Technical debt, recalls | Mediumâ€“High | Review boards lack enforcement | Lowâ€“Medium |
| BN-08 | MBSE adoption barriers (culture, skill, tool, governance) | Architecture | [W1-009](../W1_requirements_system.md#w1-009), [W5-007](../W5_skills_ai.md#w5-007) | Continued document-centric silos | Medium (22% clear definition) | SysML v2 migration cost | Low (human change) |
| BN-09 | Timing analysis unsolved for AUTOSAR | Architecture/validation | [W1-010](../W1_requirements_system.md#w1-010), [W1-018](../W1_requirements_system.md#w1-018), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008) | Unsafe timing estimates; late violations | High (safety-relevant) | Research-stage; not certified | Medium |
| BN-10 | Variant explosion and configuration management | Configuration/release | [W1-011](../W1_requirements_system.md#w1-011), [W2-011](../W2_autosar_middleware.md#w2-011), [W3-011](../W3_testing_validation.md#w3-011) | Configuration errors; invalid test coverage | High | Tool-specific; no cross-tool consistency | Medium |
| BN-11 | Requirements-driven rework (largest rework category) | Cross-cutting | [W1-012](../W1_requirements_system.md#w1-012) | 35â€“45% of total rework cost | Pervasive | Agile reduces cost per change, not volume | Medium |
| BN-12 | ARXML tool interoperability and configuration drift | Configuration | [W1-013](../W1_requirements_system.md#w1-013), [W4-002](../W4_toolchain_standards.md#w4-002), [W4-003](../W4_toolchain_standards.md#w4-003), [W4-005](../W4_toolchain_standards.md#w4-005) | Review difficulty; integration failures | High | Serialization rules not enforced | High |
| BN-13 | Compliance overhead and standards fragmentation | All | [W1-014](../W1_requirements_system.md#w1-014), W4-011â€“[W4-017](../W4_toolchain_standards.md#w4-017), [W4-026](../W4_toolchain_standards.md#w4-026) | Administrative overhead; slower release | High | Overlap not eliminated | Medium |
| BN-14 | System engineering skill shortage | SE | [W1-015](../W1_requirements_system.md#w1-015), W5-007 | Dependency on individuals; quality variance | Structural | Training takes years | Low (human) |
| BN-15 | Zonal/centralised architecture transition challenges | Architecture | [W1-016](../W1_requirements_system.md#w1-016), [W2-009](../W2_autosar_middleware.md#w2-009), [W5-024](../W5_skills_ai.md#w5-024) | New failure modes; validation complexity | Emerging (high) | Virtualisation overhead; SOA portability limited | Medium |
| BN-16 | Network architecture and timing (bus/Ethernet) | Network | W1-018, W2-007, W2-008 | Timing violations; gateway bottlenecks | Mediumâ€“High | Timing analysis unsolved | Medium |
| BN-17 | ML/AI-specific requirements and traceability gaps | Requirements (ADAS) | [W1-004](../W1_requirements_system.md#w1-004), [W3-018](../W3_testing_validation.md#w3-018), [W3-029](../W3_testing_validation.md#w3-029) | Safety case gaps | Emerging | Standards maturing; tooling absent | Lowâ€“Medium |

---

## 3. AUTOSAR, middleware and integration bottlenecks

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-18 | ARXML configuration complexity and manual burden | AUTOSAR config | [W2-001](../W2_autosar_middleware.md#w2-001), [W4-003](../W4_toolchain_standards.md#w4-003) | Errors; unscalable | High | Tools generate but drift | High |
| BN-19 | Classic vs Adaptive interoperability and gateway translation | Integration | [W2-002](../W2_autosar_middleware.md#w2-002), [W2-016](../W2_autosar_middleware.md#w2-016) | Semantic/timing loss | High (hybrid reality) | Gateways translate bits not semantics | Medium |
| BN-20 | Adaptive Platform immaturity and stabilisation churn | AUTOSAR Adaptive | [W2-003](../W2_autosar_middleware.md#w2-003), [W2-020](../W2_autosar_middleware.md#w2-020) | Migration risk; rework | Mediumâ€“High | Standard still evolving | Lowâ€“Medium |
| BN-21 | Freedom from interference unsolved (Adaptive real-time safety) | Safety | [W2-004](../W2_autosar_middleware.md#w2-004), [W2-014](../W2_autosar_middleware.md#w2-014), [W2-018](../W2_autosar_middleware.md#w2-018) | Safety case risk | High (safety-critical) | Adaptive targets ASIL-B only | Low |
| BN-22 | Vendor lock-in and BSW toolchain interoperability | Toolchain | [W2-005](../W2_autosar_middleware.md#w2-005), [W4-004](../W4_toolchain_standards.md#w4-004) | Cost; switching friction | High | Proprietary; licensing | Medium |
| BN-23 | Multicore distribution complexity (Classic) | AUTOSAR Classic | [W2-006](../W2_autosar_middleware.md#w2-006), [W2-013](../W2_autosar_middleware.md#w2-013) | Timing/interference risk | Mediumâ€“High | Classic designed single-core | Medium |
| BN-24 | SOME/IP service discovery latency & jitter | Middleware | [W2-007](../W2_autosar_middleware.md#w2-007) | Real-time path degradation | Medium | Multicast scalability limits | Medium |
| BN-25 | DDS real-time determinism & threading complexity | Middleware | [W2-008](../W2_autosar_middleware.md#w2-008) | Timing violations | Medium | Threading complexity | Medium |
| BN-26 | Hypervisor/mixed-criticality consolidation | Virtualisation | [W2-009](../W2_autosar_middleware.md#w2-009), [W1-016](../W1_requirements_system.md#w1-016) | Resource contention; certification | Emerging | Safety case for combined control binding | Lowâ€“Medium |
| BN-27 | OTA/FOTA background install, safe-state, rollback | Release/OTA | [W2-010](../W2_autosar_middleware.md#w2-010), [W4-016](../W4_toolchain_standards.md#w4-016), [G3-018](../G3_cloud_fleet.md#g3-018) | Fleet update risk | High (connected vehicles) | Rollback orchestration at scale | Medium |
| BN-28 | RTE generation contract phase & consistency gaps | Integration | [W2-012](../W2_autosar_middleware.md#w2-012), W2-001 | Late communication failures | High | Manual reconciliation | Mediumâ€“High |
| BN-29 | ARXML round-trip & version-control friction | Configuration | [W2-015](../W2_autosar_middleware.md#w2-015), [W4-005](../W4_toolchain_standards.md#w4-005) | Merge conflicts; review difficulty | High | XML not diff-friendly | High |
| BN-30 | Adaptive diagnostics/health/NM maturity | AUTOSAR Adaptive | [W2-017](../W2_autosar_middleware.md#w2-017) | Operational reliability gaps | Medium | Immature services | Lowâ€“Medium |
| BN-31 | Classic-to-Adaptive migration requires full comms redesign | Migration | W2-016 | Not incremental; high cost | High | No incremental path | Lowâ€“Medium |
| BN-32 | Integration expertise gaps (multi-ECU/BSW/middleware) | Human skills | [W5-008](../W5_skills_ai.md#w5-008), [W5-011](../W5_skills_ai.md#w5-011), [W5-012](../W5_skills_ai.md#w5-012) | Dependency on few specialists | Structural | Integration knowledge tacit | Lowâ€“Medium (assistants) |

---

## 4. Testing and validation bottlenecks

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-33 | MIL plant/control models simplified and validated late | MIL | [W3-001](../W3_testing_validation.md#w3-001) | Late defect discovery | High | Model fidelity vs. cost trade-off | Medium |
| BN-34 | MIL test cases not reused for code verification | MIL/SIL | [W3-002](../W3_testing_validation.md#w3-002) | Duplicate effort | High | Reuse unsafe without traceability | Medium |
| BN-35 | MIL/SIL model instability prevents deterministic CI | XiL | [W3-003](../W3_testing_validation.md#w3-003) | Flaky pipelines | High | Environment not reproducible | Medium |
| BN-36 | vECU fidelity gaps (SiL cannot test all HiL functions) | SIL/vECU | [W3-004](../W3_testing_validation.md#w3-004), [W3-007](../W3_testing_validation.md#w3-007), [W4-019](../W4_toolchain_standards.md#w4-019) | False confidence | High | FMI vs AUTOSAR gap | Medium |
| BN-37 | Temporal synchronisation in hybrid SiL/HiL | Co-simulation | [W3-005](../W3_testing_validation.md#w3-005) | Timing errors | Medium | No standard sync | Medium |
| BN-38 | HIL cost and scalability | HIL | [W3-010](../W3_testing_validation.md#w3-010), [W4-018](../W4_toolchain_standards.md#w4-018), [W4-027](../W4_toolchain_standards.md#w4-027) | Capex; bench scarcity | High | HIL farms expensive | Lowâ€“Medium (cost) |
| BN-39 | HIL setup latency, reconfiguration, variant explosion | HIL | [W3-011](../W3_testing_validation.md#w3-011), [W1-011](../W1_requirements_system.md#w1-011) | Weeks of setup | High | Manual environment creation | Medium |
| BN-40 | HIL model fidelity (simplified plant) | HIL | [W3-012](../W3_testing_validation.md#w3-012) | False passes/fails | High | Plant model accuracy vs. cost | Medium |
| BN-41 | HIL sensor/actuator physical constraints and latency | HIL | [W3-013](../W3_testing_validation.md#w3-013) | I/O fidelity gaps | Medium | Physical interfaces hard to simulate | Medium |
| BN-42 | HIL fixture/test-bench verification difficulty | HIL | [W3-014](../W3_testing_validation.md#w3-014) | Unverified test rigs | Medium | Fixture correctness hard to prove | Medium |
| BN-43 | Cloud HIL (latency, cyber, compliance) | Cloud HIL | [W3-015](../W3_testing_validation.md#w3-015), [G3-014](../G3_cloud_fleet.md#g3-014) | Remote execution barriers | Emerging | Compliance/latency | Medium |
| BN-44 | HIL test environment management (idle benches, scheduling) | HIL ops | [W3-016](../W3_testing_validation.md#w3-016) | Poor utilisation | High | Scheduling immature | Medium |
| BN-45 | Proving-ground testing scope explosion and cost | Vehicle | [W3-017](../W3_testing_validation.md#w3-017) | Cost/time | High | Physical testing doesn't scale | Low (physical) |
| BN-46 | ADAS/ADS scenario coverage and completeness unknown | ADAS validation | [W3-018](../W3_testing_validation.md#w3-018), [W4-017](../W4_toolchain_standards.md#w4-017) | Unknown safety confidence | High | Scenario generation not complete | Medium |
| BN-47 | Simulation nondeterminism/flakiness (ADS) | ADAS sim | [W3-019](../W3_testing_validation.md#w3-019) | Unreliable evidence | High | Nondeterminism sources uncontrolled | Medium |
| BN-48 | Test scenario reuse unsafe for ADAS/ADS | ADAS testing | [W3-020](../W3_testing_validation.md#w3-020) | Duplicate scenario work | High | Reuse requires safety case | Medium |
| BN-49 | Environmental/EMC/durability validation physical and slow | Vehicle | [W3-021](../W3_testing_validation.md#w3-021) | Long validation cycles | Mediumâ€“High | Physical constraints | Low (physical) |
| BN-50 | Test fleet management and real-world data collection | Vehicle/fleet | [W3-022](../W3_testing_validation.md#w3-022), [G3-015](../G3_cloud_fleet.md#g3-015) | Data collection inefficiency | Medium | Fleet heterogeneity | Medium |
| BN-51 | Lack of horizontal traceability across MILâ€“SILâ€“HIL | Traceability | [W3-023](../W3_testing_validation.md#w3-023), [W4-007](../W4_toolchain_standards.md#w4-007) | Evidence gaps | High | Links not preserved across levels | Medium |
| BN-52 | Test case specification quality problems | Test docs | [W3-024](../W3_testing_validation.md#w3-024) | Ambiguous tests | High | Manual authoring | Medium |
| BN-53 | Compliance documentation burden for testing | Compliance | [W3-025](../W3_testing_validation.md#w3-025), [W4-011](../W4_toolchain_standards.md#w4-011), [W4-013](../W4_toolchain_standards.md#w4-013) | Admin overhead | High | Evidence collection manual | Medium |
| BN-54 | Incomplete test coverage and time pressure | Coverage | [W3-026](../W3_testing_validation.md#w3-026), [W3-037](../W3_testing_validation.md#w3-037) | Escaped defects | High | Risk-based testing underdeveloped | Medium |
| BN-55 | Invalid test failures and unreliable test infrastructure | Execution quality | [W3-027](../W3_testing_validation.md#w3-027) | Wasted debug time | High (up to 91% invalid) | Infrastructure not validated | Medium |
| BN-56 | Regression testing scalability and overhead | Regression | [W3-028](../W3_testing_validation.md#w3-028) | Repeated full runs | High | Test prioritisation underdeveloped | Mediumâ€“High |
| BN-57 | Non-determinism and flaky tests in ML systems | ML testing | [W3-029](../W3_testing_validation.md#w3-029) | Unreliable ML evidence | Mediumâ€“High | ML nondeterminism inherent | Lowâ€“Medium |
| BN-58 | Test data management and artefact versioning across XiL | TDM | [W3-030](../W3_testing_validation.md#w3-030) | Non-reproducible results | High | No standard TDM | Mediumâ€“High |
| BN-59 | Shift-left adoption incomplete; testing still late | Process | [W3-031](../W3_testing_validation.md#w3-031) | Late defect discovery | High (~33% implemented) | Pipelines unsuitable for safety-critical | Medium |
| BN-60 | Unit testing informal, weak strategies, poor evidence | Unit testing | [W3-032](../W3_testing_validation.md#w3-032), W4-013 | Weak evidence | High | Tooling/training gaps | Medium |
| BN-61 | Fault injection manual, expertise-dependent, incomplete models | Robustness | [W3-033](../W3_testing_validation.md#w3-033) | Incomplete robustness evidence | Medium | Models incomplete | Medium |
| BN-62 | Safety validation statistical evidence and testing effort | Functional safety | [W3-034](../W3_testing_validation.md#w3-034), W4-011 | Huge test volume | High | Statistical methods immature | Lowâ€“Medium |
| BN-63 | Mixed discrete-continuous (hybrid) system testing intractability | Model-based testing | [W3-035](../W3_testing_validation.md#w3-035) | Unverifiable hybrid behaviour | Medium | No tractable methods | Low |
| BN-64 | Test tool interoperability and fragmented toolchain | Toolchain | [W3-036](../W3_testing_validation.md#w3-036), [W4-029](../W4_toolchain_standards.md#w4-029) | Manual data movement | High | Vendor lock-in | Medium |
| BN-65 | Test prioritisation and risk-based testing underdeveloped | Test strategy | W3-037, W3-026 | Inefficient test spend | High | Methods immature | Medium |
| BN-66 | Testing/validation knowledge and skill gaps | Human skills | [W3-038](../W3_testing_validation.md#w3-038), [W5-009](../W5_skills_ai.md#w5-009) | Quality variance | Structural | Training gaps | Lowâ€“Medium |

---

## 5. Toolchain, data and compliance bottlenecks

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-67 | Fragmented heterogeneous toolchain, poor interoperability | Toolchain | [W4-001](../W4_toolchain_standards.md#w4-001), [W4-023](../W4_toolchain_standards.md#w4-023) | Manual glue work | Pervasive | Point-to-point integrations | Mediumâ€“High |
| BN-68 | Proprietary data formats and ARXML version/dialect fragmentation | Data | [W4-002](../W4_toolchain_standards.md#w4-002), [W1-013](../W1_requirements_system.md#w1-013) | Handoff errors | High | No canonical serialization | High |
| BN-69 | Manual ARXML authoring/editing error-prone and unscalable | Data | [W4-003](../W4_toolchain_standards.md#w4-003), [W2-001](../W2_autosar_middleware.md#w2-001) | Errors | High | GUI-heavy, no validation | High |
| BN-70 | AUTOSAR configuration tool lock-in and licensing cost | Toolchain | [W4-004](../W4_toolchain_standards.md#w4-004), [W4-027](../W4_toolchain_standards.md#w4-027) | Cost; switching friction | High | Vendor ecosystems | Medium |
| BN-71 | Configuration diff/merge and variant management in ARXML immature | Data | [W4-005](../W4_toolchain_standards.md#w4-005), [W2-015](../W2_autosar_middleware.md#w2-015) | Merge conflicts | High | No semantic diff | High |
| BN-72 | Requirements management tools legacy-heavy, hard to onboard | Requirements tools | [W4-006](../W4_toolchain_standards.md#w4-006) | Slow onboarding | Medium | Legacy UX | Medium |
| BN-73 | End-to-end traceability gaps (reqâ†’codeâ†’testsâ†’safety) | Traceability | [W4-007](../W4_toolchain_standards.md#w4-007), [W1-003](../W1_requirements_system.md#w1-003), [W3-023](../W3_testing_validation.md#w3-023) | Evidence gaps | High | Links not validated | Medium |
| BN-74 | Static analysis false positives and manual deviation effort | Code quality | [W4-008](../W4_toolchain_standards.md#w4-008) | Wasted review time | High | Rule sets noisy | Medium |
| BN-75 | MISRA/CERT version churn and migration burden | Standards | [W4-009](../W4_toolchain_standards.md#w4-009) | Re-verification cost | Mediumâ€“High | Version migration manual | Medium |
| BN-76 | Undecidable MISRA rules require manual review | Code quality | [W4-010](../W4_toolchain_standards.md#w4-010) | Manual effort | Medium | Cannot be automated fully | Low |
| BN-77 | ISO 26262 compliance heavy documentation/process overhead | Functional safety | [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012) | Admin overhead | High | Evidence collection manual | Medium |
| BN-78 | Safety case maintenance and change-impact re-assessment cost | Functional safety | W4-012 | Costly re-assessment | High | Change impact not automated | Medium |
| BN-79 | Automotive SPICE assessment overhead and tailoring burden | Process quality | [W4-013](../W4_toolchain_standards.md#w4-013) | Assessment cost | Mediumâ€“High | Tailoring organisation-specific | Medium |
| BN-80 | ISO/SAE 21434 cybersecurity engineering integration cost | Cybersecurity | [W4-014](../W4_toolchain_standards.md#w4-014), [W5-004](../W5_skills_ai.md#w5-004) | Cost; skill shortage | High | TARA/manual | Medium |
| BN-81 | UNECE R155 type-approval and CSMS supply-chain burden | Cybersecurity reg | [W4-015](../W4_toolchain_standards.md#w4-015) | Supply-chain burden | High | CSMS scope broad | Medium |
| BN-82 | UNECE R156 / ISO 24089 software update engineering complexity | OTA | [W4-016](../W4_toolchain_standards.md#w4-016), [W2-010](../W2_autosar_middleware.md#w2-010) | Update engineering cost | High | SUMS evidence burden | Medium |
| BN-83 | SOTIF validation of unknown unsafe scenarios doesn't scale | Safety/ADAS | [W4-017](../W4_toolchain_standards.md#w4-017), [W3-018](../W3_testing_validation.md#w3-018) | Validation scalability | High (ADAS) | Scenario enumeration incomplete | Medium |
| BN-84 | vECU fidelity gaps and integration friction with simulation | Simulation | [W4-019](../W4_toolchain_standards.md#w4-019), [W3-004](../W3_testing_validation.md#w3-004) | False confidence | Mediumâ€“High | No standard vECU format | Medium |
| BN-85 | Generic CI/CD pipelines unsuitable for safety-critical embedded | DevOps | [W4-020](../W4_toolchain_standards.md#w4-020) | Unsafe automation risk | High | Pipelines lack safety gating | Medium |
| BN-86 | Long build/compilation times for large AUTOSAR codebases | Build | [W4-021](../W4_toolchain_standards.md#w4-021) | Slow feedback | Mediumâ€“High | Incremental builds limited | Medium |
| BN-87 | Tool onboarding, training time, single-person expertise | Human factors | [W4-022](../W4_toolchain_standards.md#w4-022), [W5-011](../W5_skills_ai.md#w5-011), [W5-013](../W5_skills_ai.md#w5-013) | Key-person dependency | Structural | Vendor-specific knowledge | Lowâ€“Medium |
| BN-88 | Supplier/OEM toolchain mismatch and data exchange friction | Supply chain | W4-023, [W4-024](../W4_toolchain_standards.md#w4-024), [W4-028](../W4_toolchain_standards.md#w4-028) | Manual re-entry; errors | High | No common data exchange | Mediumâ€“High |
| BN-89 | PLM/PDM vs engineering-data (ARXML) integration gaps | Data management | W4-024 | Manual synchronisation | Mediumâ€“High | Engineering data not first-class in PLM | Medium |
| BN-90 | Open-source AUTOSAR tooling immature and unsupported | Tooling | [W4-025](../W4_toolchain_standards.md#w4-025) | Risk; gaps | Medium | Community support limited | Medium |
| BN-91 | Standards evolution and regional regulatory fragmentation | Standards/regulation | [W4-026](../W4_toolchain_standards.md#w4-026), [W1-014](../W1_requirements_system.md#w1-014) | Re-qualification churn | Mediumâ€“High | Regional divergence | Low (external) |
| BN-92 | Tool licensing, infrastructure and cost constraints | Economics | W4-027, W4-004 | Budget pressure | High | Licensing models rigid | Low (commercial) |
| BN-93 | Manual data transformation via spreadsheets/scripts ("glue work") | Process | W4-028, W4-024 | Errors; hidden effort | Pervasive | No end-to-end data flow | High |
| BN-94 | Test tool interoperability and coverage evidence management | Testing tools | [W4-029](../W4_toolchain_standards.md#w4-029), [W3-036](../W3_testing_validation.md#w3-036) | Evidence gaps | High | Vendor formats | Medium |
| BN-95 | AI-assisted engineering tooling trust, certification, IP/data constraints | AI tooling | [W4-030](../W4_toolchain_standards.md#w4-030), W5-016â€“[W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025) | Adoption blocked | Emerging | Governance absent | Medium |

---

## 6. Human skills, workforce and AI adoption bottlenecks

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-96 | Embedded software engineer shortage | Workforce | [W5-001](../W5_skills_ai.md#w5-001), [W5-015](../W5_skills_ai.md#w5-015) | Capacity bottleneck | Structural | Compensation disadvantage | Low (human) |
| BN-97 | AUTOSAR expertise gap (Classic & Adaptive) | Workforce | [W5-002](../W5_skills_ai.md#w5-002), [W2-019](../W2_autosar_middleware.md#w2-019) | Integration slips | Structural | Training slow | Lowâ€“Medium (assistants) |
| BN-98 | Functional safety competency scarcity | Workforce | [W5-003](../W5_skills_ai.md#w5-003) | Safety case quality | Structural | Certification burden | Low |
| BN-99 | Cybersecurity expertise shortage | Workforce | [W5-004](../W5_skills_ai.md#w5-004), [W4-014](../W4_toolchain_standards.md#w4-014) | Security gaps | Structural | Training lag | Lowâ€“Medium |
| BN-100 | AI/ML engineering capabilities gap in automotive | Workforce | [W5-005](../W5_skills_ai.md#w5-005), [W1-004](../W1_requirements_system.md#w1-004) | ADAS capability gap | Structural | Education mismatch | Medium (assistants) |
| BN-101 | Requirements engineering skills gaps | Workforce | [W5-006](../W5_skills_ai.md#w5-006), [W1-001](../W1_requirements_system.md#w1-001) | Poor requirements | Structural | Training gaps | Medium |
| BN-102 | System/architecture engineering skills gaps | Workforce | [W5-007](../W5_skills_ai.md#w5-007), [W1-009](../W1_requirements_system.md#w1-009) | Architecture quality | Structural | MBSE skill gap | Lowâ€“Medium |
| BN-103 | Software integration expertise gaps | Workforce | [W5-008](../W5_skills_ai.md#w5-008) | Integration slips | Structural | Knowledge tacit | Lowâ€“Medium |
| BN-104 | Testing and validation expertise gaps | Workforce | [W5-009](../W5_skills_ai.md#w5-009), [W3-038](../W3_testing_validation.md#w3-038) | Test quality | Structural | Training gaps | Lowâ€“Medium |
| BN-105 | Hardware/software co-design knowledge gaps | Workforce | [W5-010](../W5_skills_ai.md#w5-010), [G1-015](../G1_semiconductor_hardware.md#g1-015) | Late integration | Structural | Siloed disciplines | Lowâ€“Medium |
| BN-106 | Toolchain knowledge gaps (vendor-specific) | Workforce | [W5-011](../W5_skills_ai.md#w5-011), [W4-022](../W4_toolchain_standards.md#w4-022) | Key-person dependency | Structural | Vendor-specific | Lowâ€“Medium |
| BN-107 | Knowledge silos, single-person expertise, turnover loss | Knowledge mgmt | [W5-012](../W5_skills_ai.md#w5-012), W4-022, [W5-023](../W5_skills_ai.md#w5-023) | Knowledge loss | Structural | Documentation incomplete | Medium (capture) |
| BN-108 | Training and onboarding time/cost | Workforce | [W5-013](../W5_skills_ai.md#w5-013), W4-022 | Slow ramp-up | High | Training long | Medium |
| BN-109 | Communication gaps across disciplines/organisations | Collaboration | [W5-014](../W5_skills_ai.md#w5-014), [W1-007](../W1_requirements_system.md#w1-007) | Misalignment | High | No shared system model | Lowâ€“Medium |
| BN-110 | Compensation disadvantage vs tech-native rivals | Workforce | W5-015 | Talent attrition | Structural | Market-driven | Low (external) |
| BN-111 | AI adoption barriers: confidentiality, IP, NDA constraints | AI adoption | [W5-016](../W5_skills_ai.md#w5-016), [W4-030](../W4_toolchain_standards.md#w4-030) | Adoption blocked | High | Data governance absent | Medium |
| BN-112 | LLM hallucination in safety-critical engineering | AI reliability | [W5-017](../W5_skills_ai.md#w5-017), [W5-020](../W5_skills_ai.md#w5-020) | Trust barrier | High | No verification | Lowâ€“Medium |
| BN-113 | Lack of automotive-specific datasets for fine-tuning local LLMs | AI data | [W5-018](../W5_skills_ai.md#w5-018) | Poor AI quality | Medium | Data silos | Medium |
| BN-114 | AI-generated code safety and certification gap | AI safety | [W5-019](../W5_skills_ai.md#w5-019), W4-030 | Certification blocker | High | No certified AI code | Low |
| BN-115 | Explainability and accountability of AI outputs | AI governance | W5-020, [W5-025](../W5_skills_ai.md#w5-025) | Accountability gap | High | No governance framework | Medium |
| BN-116 | Legacy skills obsolescence vs new digital competencies | Workforce | [W5-021](../W5_skills_ai.md#w5-021) | Reskilling burden | Mediumâ€“High | Training lag | Lowâ€“Medium |
| BN-117 | Education pipeline mismatch | Workforce | [W5-022](../W5_skills_ai.md#w5-022) | Talent shortage | Structural | Curricula lag | Low (external) |
| BN-118 | Aging workforce / retirement cliff | Workforce | W5-023, W5-012 | Knowledge loss | Structural | Succession planning weak | Low |
| BN-119 | SDV / centralised computing skill gap | Workforce | [W5-024](../W5_skills_ai.md#w5-024), [W1-016](../W1_requirements_system.md#w1-016) | SDV capability gap | Emerging | Training absent | Lowâ€“Medium |
| BN-120 | Absence of AI governance in engineering workflows | AI governance | W5-025, W4-030 | Uncontrolled AI use | Emerging | No framework | Medium |

---

## 7. Hardware, semiconductor and vehicle-domain bottlenecks (selected)

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-121 | Semiconductor supply-chain opacity and shortages | Supply chain | G1-001â€“[G1-006](../G1_semiconductor_hardware.md#g1-006), [G1-004](../G1_semiconductor_hardware.md#g1-004) | Production loss; feature deletion | High (demonstrated) | Visibility stops at Tier-1 | Low (external) |
| BN-122 | Obsolescence mismatch (vehicle 15+ yrs vs silicon <7 yrs) | Lifecycle | G1-007â€“[G1-009](../G1_semiconductor_hardware.md#g1-009) | ECU redesign; requalification | Structural | Last-time buy risk | Low |
| BN-123 | AEC-Q100 qualification burden and temperature-grade gaps | Qualification | [G1-010](../G1_semiconductor_hardware.md#g1-010), [G1-011](../G1_semiconductor_hardware.md#g1-011), [G1-012](../G1_semiconductor_hardware.md#g1-012) | Cost; availability | Mediumâ€“High | Qualification slow | Low |
| BN-124 | Hardware/software co-design silos and late integration | HW/SW | [G1-015](../G1_semiconductor_hardware.md#g1-015), [G1-022](../G1_semiconductor_hardware.md#g1-022), [G1-023](../G1_semiconductor_hardware.md#g1-023), [G1-031](../G1_semiconductor_hardware.md#g1-031), [G1-035](../G1_semiconductor_hardware.md#g1-035) | Late discovery | High | Interfaces agreed late | Medium |
| BN-125 | Memory wall and external flash bandwidth | Architecture | G1-017â€“[G1-019](../G1_semiconductor_hardware.md#g1-019) | Performance constraints | Mediumâ€“High | Memory not scaling | Medium |
| BN-126 | MCAL development complexity and vendor lock-in | Drivers/MCAL | [G1-020](../G1_semiconductor_hardware.md#g1-020), [G1-021](../G1_semiconductor_hardware.md#g1-021), [W2-005](../W2_autosar_middleware.md#w2-005) | Lock-in; verification burden | High | MCAL toolchain coupled | Medium |
| BN-127 | Sensor/actuator interface fragmentation | Hardware | [G1-027](../G1_semiconductor_hardware.md#g1-027), [G1-028](../G1_semiconductor_hardware.md#g1-028) | Integration pain | Mediumâ€“High | No standard interfaces | Medium |
| BN-128 | HIL hardware dependencies (availability, fidelity) | Validation | [G1-032](../G1_semiconductor_hardware.md#g1-032), G1-035, [W3-010](../W3_testing_validation.md#w3-010) | Software gated by hardware | High | HIL depends on ECU HW | Medium |
| BN-129 | ADAS perception and scenario coverage gap | ADAS | [G2-001](../G2_vehicle_domains.md#g2-001), [G2-031](../G2_vehicle_domains.md#g2-031), [W3-018](../W3_testing_validation.md#w3-018), [W4-017](../W4_toolchain_standards.md#w4-017) | Unknown safety confidence | High | Scenario enumeration incomplete | Medium |
| BN-130 | Cross-domain actuator conflicts (motion/energy/ADAS) | Vehicle integration | [G2-014](../G2_vehicle_domains.md#g2-014), [G2-032](../G2_vehicle_domains.md#g2-032), [G2-006](../G2_vehicle_domains.md#g2-006), [G2-011](../G2_vehicle_domains.md#g2-011), [G2-013](../G2_vehicle_domains.md#g2-013) | Hidden interaction bugs | High | Combinatorial testing impractical | Medium |
| BN-131 | EV energy/thermal management complexity | EV/thermal | G4-001â€“[G4-011](../G4_energy_thermal.md#g4-011), [G4-018](../G4_energy_thermal.md#g4-018), [G4-024](../G4_energy_thermal.md#g4-024), [G4-031](../G4_energy_thermal.md#g4-031) | Range/safety trade-offs | High | Coupled multi-domain control | Medium |
| BN-132 | OTA at fleet scale (orchestration, rollback, targeting) | Cloud/fleet | [G3-001](../G3_cloud_fleet.md#g3-001), [G3-002](../G3_cloud_fleet.md#g3-002), [G3-017](../G3_cloud_fleet.md#g3-017), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019) | Fleet update risk | High | Bandwidth/connectivity heterogeneity | Medium |
| BN-133 | Cloud/edge skill gaps and data governance | Workforce/data | [G3-026](../G3_cloud_fleet.md#g3-026), [G3-020](../G3_cloud_fleet.md#g3-020), [G3-008](../G3_cloud_fleet.md#g3-008) | Capability/cost | Mediumâ€“High | Governance immature | Lowâ€“Medium |

---

## 7. Bootloader & flash programming bottlenecks

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-134 | No standardized automotive bootloader | Architecture | [W6-001](../W6_bootloader_flash.md#w6-001) | Fragmented tooling/skills; OTA reuse blocked | Pervasive | AUTOSAR excludes bootloader | Low-Medium |
| BN-135 | Secure boot implementation complexity | Security | [W6-003](../W6_bootloader_flash.md#w6-003), [W6-018](../W6_bootloader_flash.md#w6-018), [W6-019](../W6_bootloader_flash.md#w6-019) | Exploitable boot path; bricking risk | High consequence | HSM/crypto vendor variation | Low-Medium |
| BN-136 | UDS flash programming protocol friction | Diagnostics/flash | [W6-007](../W6_bootloader_flash.md#w6-007), [W6-016](../W6_bootloader_flash.md#w6-016) | Integration failures; service downtime | Frequent | Vendor extensions; timing ambiguity | Medium-High |
| BN-137 | Flash programming under power transients | Power/flash | [W6-008](../W6_bootloader_flash.md#w6-008), [W6-014](../W6_bootloader_flash.md#w6-014) | Bricking; field recovery | High consequence | Hardware-dependent; no standard | Medium |
| BN-138 | Bootloader testing and recovery gaps | Validation | [W6-009](../W6_bootloader_flash.md#w6-009), [W6-012](../W6_bootloader_flash.md#w6-012), [W6-013](../W6_bootloader_flash.md#w6-013) | Defect escape; late rework | Pervasive | HIL cost; coverage gaps | Medium-High |
| BN-139 | Manufacturing/EOL flashing throughput and traceability | Manufacturing | [W6-015](../W6_bootloader_flash.md#w6-015), [W6-023](../W6_bootloader_flash.md#w6-023) | Line throughput; scrap; audit | Every vehicle | Tool fragmentation; manual glue | High |
| BN-140 | OTA/bootloader orchestration and multi-ECU consistency | Cloud/fleet | [W6-025](../W6_bootloader_flash.md#w6-025), [W6-026](../W6_bootloader_flash.md#w6-026), [W6-027](../W6_bootloader_flash.md#w6-027) | Field inconsistency; safety risk | High (connected) | No campaign-level transaction | Medium |

## 7b. ASIL, mixed-criticality and domain bottlenecks (W7/G5)

| BN-ID | Bottleneck | Lifecycle / Domain | Primary problem IDs | Impact | Frequency/Severity | Existing-solution limitation | Automation feasibility |
|---|---|---|---|---|---|---|---|
| BN-141 | Per-ASIL implication and tailoring gaps (A/B/C/D, QM misuse) | Functional safety | [W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001)-[W7-005](../W7_asil_mixed_criticality_multicore.md#w7-005) | Audit findings; systematic-gap recalls or 2-3x overspend | Pervasive | ISO tables state what not how much; no team-level checklists | Medium-High |
| BN-142 | Freedom-from-interference evidence (memory, timing, execution; QM-ASIL coupling) | Safety/architecture | [W7-006](../W7_asil_mixed_criticality_multicore.md#w7-006)-[W7-009](../W7_asil_mixed_criticality_multicore.md#w7-009) | Safety-case gaps; assessment failure | High (safety-relevant) | Analysis tools compute metrics but do not prove absence of interference | Low-Medium |
| BN-143 | SWC partitioning, runnable-to-task mapping and data consistency across ASILs | Software design | [W7-010](../W7_asil_mixed_criticality_multicore.md#w7-010)-[W7-013](../W7_asil_mixed_criticality_multicore.md#w7-013) | Late rework; E2E data faults | High | Contract checks manual; E2E configuration error-prone | Medium |
| BN-144 | Multicore allocation, scheduling and timing analysis for mixed-criticality | Architecture/timing | [W7-014](../W7_asil_mixed_criticality_multicore.md#w7-014)-[W7-017](../W7_asil_mixed_criticality_multicore.md#w7-017) | Unsafe timing estimates; late violations | High (safety-relevant) | Single-core tooling mature; contention analysis immature | Medium |
| BN-145 | Partitioning mechanisms (OS-Applications, hypervisors, IPC gateways, mode management) | Architecture/integration | [W7-018](../W7_asil_mixed_criticality_multicore.md#w7-018)-[W7-021](../W7_asil_mixed_criticality_multicore.md#w7-021) | Containment failure; mode confusion | High | Hypervisor certification gaps; gateway testing per-leg not end-to-end | Low-Medium |
| BN-146 | SWC-RTE-OS / COM / variant / BSW / MCAL integration chain under ASIL | Integration | [W7-022](../W7_asil_mixed_criticality_multicore.md#w7-022)-[W7-030](../W7_asil_mixed_criticality_multicore.md#w7-030) | Integration debug; porting cost; re-verification | High | Multi-tool configurations; hardware-specific drivers | Medium |
| BN-147 | Signal-to-service gateways, time-sync and service versioning (middleware) | Middleware | [G5-001](../G5_domain_deep_dive.md#g5-001)-[G5-004](../G5_domain_deep_dive.md#g5-004) | Timing violations; fleet incompatibility | High | Per-leg verification; sync configured but not monitored | Medium-High |
| BN-148 | Body domain consolidation (BCM I/O, access/security vs power timing, variant explosion) | Body | [G5-005](../G5_domain_deep_dive.md#g5-005)-[G5-008](../G5_domain_deep_dive.md#g5-008) | Stalled vehicle; trim/personalization errors | Medium-High | Variant tooling fragmented; power-state timing manual | Medium |
| BN-149 | Powertrain coordination (torque path, ASIL-C/D monitoring, calibration protection) | Powertrain | [G5-009](../G5_domain_deep_dive.md#g5-009)-[G5-012](../G5_domain_deep_dive.md#g5-012) | Safety and regulator exposure | High | Calibration protection manual; torque/OBD interplay | Medium |
| BN-150 | AD/ADAS pipeline (perception/fusion/planning, SOTIF and ASIL-D latency, ML/map updates) | AD/ADAS | [G5-013](../G5_domain_deep_dive.md#g5-013)-[G5-016](../G5_domain_deep_dive.md#g5-016) | Safety-case gaps; homologation block | High (ASIL-D) | Scenario coverage unknown; updates vs homologation unresolved | Low-Medium |
| BN-151 | IVI and cockpit consolidation (QM-ASIL coexistence, telltales, HMI variants) | IVI/Cockpit | [G5-017](../G5_domain_deep_dive.md#g5-017)-[G5-024](../G5_domain_deep_dive.md#g5-024) | Display-integrity failure; release-cadence clash | High | Rendering-pipeline verification gaps; cadence mismatch | Medium |
| BN-152 | Zonal and HPC consolidation (mixed-criticality to ASIL-D, FFI, virtualization, updates) | Zonal/HPC | [G5-025](../G5_domain_deep_dive.md#g5-025)-[G5-032](../G5_domain_deep_dive.md#g5-032) | Interference faults; update risk; virtualization overhead | Emerging (high) | Hypervisor qualification gaps; image-update safety unproven | Low-Medium |

| BN-166 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0014 | High on multi-vendor projects | Silicon re-spin rework |
| BN-167 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0015 | High on multi-vendor projects | Silicon re-spin rework |
| BN-168 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0016 | High on multi-vendor projects | Silicon re-spin rework |
| BN-169 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0017 | High on multi-vendor projects | Silicon re-spin rework |
| BN-170 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0018 | High on multi-vendor projects | Silicon re-spin rework |
| BN-171 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0019 | High on multi-vendor projects | Silicon re-spin rework |
| BN-172 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0020 | High on multi-vendor projects | Silicon re-spin rework |
| BN-173 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0021 | High on multi-vendor projects | Silicon re-spin rework |
| BN-174 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0022 | High on multi-vendor projects | Silicon re-spin rework |
| BN-175 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0023 | High on multi-vendor projects | Silicon re-spin rework |
| BN-176 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0024 | High on multi-vendor projects | Silicon re-spin rework |
| BN-177 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0025 | High on multi-vendor projects | Silicon re-spin rework |
| BN-178 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0026 | High on multi-vendor projects | Silicon re-spin rework |
| BN-179 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0027 | High on multi-vendor projects | Silicon re-spin rework |
| BN-180 | Mixed-criticality partitioning without FFI evidence | Architecture | [G7-001](../KNOWLEDGE_INDEX.md#g7-001) | High; severity up to ASIL-D | Late repartitioning rework |
| BN-181 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-002 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-182 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-003 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-183 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-004 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-184 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-005 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-185 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-006 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-186 | Chip packaging variation across lots | Semiconductor | [G8-001](../KNOWLEDGE_INDEX.md#g8-001) | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-187 | Chip packaging variation across lots | Semiconductor | G8-002 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-188 | Chip packaging variation across lots | Semiconductor | G8-003 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-189 | Chip packaging variation across lots | Semiconductor | G8-004 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-190 | Chip packaging variation across lots | Semiconductor | G8-005 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-191 | Chip packaging variation across lots | Semiconductor | G8-006 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-192 | Chip packaging variation across lots | Semiconductor | G8-007 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-193 | Chip packaging variation across lots | Semiconductor | G8-008 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-194 | Chip packaging variation across lots | Semiconductor | G8-009 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-195 | Chip packaging variation across lots | Semiconductor | G8-0010 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-196 | Chip packaging variation across lots | Semiconductor | G8-0011 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-197 | Chip packaging variation across lots | Semiconductor | G8-0012 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-198 | Chip packaging variation across lots | Semiconductor | G8-0013 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-199 | Chip packaging variation across lots | Semiconductor | G8-0014 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-200 | Chip packaging variation across lots | Semiconductor | G8-0015 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-201 | Body domain electrification with mixed ASIL levels | Body | [G9-001](../KNOWLEDGE_INDEX.md#g9-001) | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-202 | Body domain electrification with mixed ASIL levels | Body | G9-002 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-203 | Body domain electrification with mixed ASIL levels | Body | G9-003 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-204 | Body domain electrification with mixed ASIL levels | Body | G9-004 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-205 | Regulatory compliance gaps for PMIC characterization | Compliance | [G10-001](../KNOWLEDGE_INDEX.md#g10-001) | Medium; severity up to ASIL-C/D | Certification rework |
| BN-206 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-002 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-207 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-003 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-208 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-004 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-209 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-005 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-210 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-006 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-211 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-007 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-212 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-008 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-213 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-009 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-214 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | [G11-001](../KNOWLEDGE_INDEX.md#g11-001) | High; severity up to ASIL-D | Late redesign required |
| BN-215 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-002 | High; severity up to ASIL-D | Late redesign required |
| BN-216 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-003 | High; severity up to ASIL-D | Late redesign required |
| BN-217 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-004 | High; severity up to ASIL-D | Late redesign required |
| BN-218 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-005 | High; severity up to ASIL-D | Late redesign required |
## 8. Summary statistics

| Category | Count (BN-IDs) | Range |
|---|---|---|
| Requirements & system engineering | 17 | BN-01 â€¦ BN-17 |
| AUTOSAR, middleware & integration | 15 | BN-18 â€¦ BN-32 |
| Testing & validation | 34 | BN-33 â€¦ BN-66 |
| Toolchain, data & compliance | 29 | BN-67 â€¦ BN-95 |
| Human skills, workforce & AI adoption | 25 | BN-96 â€¦ BN-120 |
| Hardware, semiconductor & vehicle domains | 13 | BN-121 â€¦ BN-133 |
| ASIL, mixed-criticality & domains | 12 | BN-141 - BN-152 |
| Bootloader & flash programming | 7 | BN-134 ï¿½ BN-140 |
| **Total** | **152** | BN-01 ï¿½ BN-152 |

**Note:** BN-IDs are artefact-local and map to problem IDs; they are not a replacement for the canonical problem catalogue (part6_ch35). Testing/validation and toolchain dominate the count, consistent with the finding that testing is the dominant cost/schedule driver (up to 50% of development cost) and tool fragmentation is a root cause (KNOWLEDGE_INDEX cross-cutting themes 8, 2).

---

## 9. Evidence and source references (selected)

- research/KNOWLEDGE_INDEX.md (problem index, cross-cutting themes)
- research/W1â€“W5 reports (problem records with evidence)
- research/G1â€“G4 reports (hardware, vehicle domains, cloud/fleet, energy/thermal)
- research/part6_ch35_problem_catalogue.md (master problem catalogue, ~258 records)
- research/part2_ch10_integration.md (integration bottlenecks and quantitative evidence)
- research/DATA_VERIFY.md (verification status of numerical claims)
- research/CROSS_CHECK.md / CROSS_QUESTIONS.md (cross-domain questions)

---

*End of artefact: bottleneck_catalogue.md*


---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)


| BN-153 | No standardized semiconductor CDD model for BCM/PMIC/Zonal integration | Semiconductor | [W6-023](../W6_bootloader_flash.md#w6-023) | Fragmented tooling/skills; OTA reuse blocked | Pervasive | Low-Medium
| BN-154 | PMIC power-domain integration across zonal controllers | PMIC | [W6-019](../W6_bootloader_flash.md#w6-019) | Unmanaged power states; bricking risk | High consequence | Low-Medium
| BN-155 | Semiconductor-to-vehicle dependency tracking gaps | Vehicle-E/E | [W6-025](../W6_bootloader_flash.md#w6-025) | No end-to-end traceability | Medium-High | Low
| BN-156 | Zonal mixed-criticality FFI evidence gaps for semiconductor-in-the-loop | Zonal | [W7-006](../W7_asil_mixed_criticality_multicore.md#w7-006) | Interference-path enumeration incomplete | High | Medium
| BN-157 | A/B partial update semantic incompatibility for zonal controllers | Zonal | [W7-026](../W7_asil_mixed_criticality_multicore.md#w7-026) | Dependency-graph checks incomplete | Medium | Medium
| BN-158 | Middleware service version skew across consolidated ECUs | Middleware | [W6-021](../W6_bootloader_flash.md#w6-021) | Standardized bootloader/BSW interface missing | Medium | Low
| BN-159 | Cross-domain timing and power budget arbitration | Integration | [W6-024](../W6_bootloader_flash.md#w6-024) | Bootloader safety patterns; evidence automation | Medium-Low | Low-Medium
| BN-160 | Test coverage gaps for semiconductor-to-vehicle integration scenarios | Testing | [W3-026](../W3_testing_validation.md#w3-026) | Inadequate test infrastructure | Pervasive | High
| BN-161 | XiL/HIL validation gaps for mixed-criticality zonal architectures | Validation | [W7-015](../W7_asil_mixed_criticality_multicore.md#w7-015) | Combined method not enforced practice | Medium | Medium
| BN-162 | PMIC characterization and semiconductor-to-vehicle certification gaps | Compliance | [W4-011](../W4_toolchain_standards.md#w4-011) | PMIC safety/ESD not mapped to ISO 26262/21434 | Medium-High | Low
| BN-163 | Regulatory compliance for zonal architecture type-approval | Compliance | [W4-026](../W4_toolchain_standards.md#w4-026) | No zone-level FFI evidence template | Medium | Medium
| BN-164 | Semiconductor obsolescence impacting BCM/PMIC/Zonal long-term production | Lifecycle | [W1-007](../W1_requirements_system.md#w1-007) | Semiconductor EOL in <7 years vs vehicle 15+ years | Pervasive | High
| BN-165 | Last-time-buy and end-of-life coordination for zonal controllers | Lifecycle | [W1-017](../W1_requirements_system.md#w1-017) | No single source of truth for obsolescence | Pervasive | Medium
| BN-166 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0014 | High on multi-vendor projects | Silicon re-spin rework |
| BN-167 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0015 | High on multi-vendor projects | Silicon re-spin rework |
| BN-168 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0016 | High on multi-vendor projects | Silicon re-spin rework |
| BN-169 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0017 | High on multi-vendor projects | Silicon re-spin rework |
| BN-170 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0018 | High on multi-vendor projects | Silicon re-spin rework |
| BN-171 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0019 | High on multi-vendor projects | Silicon re-spin rework |
| BN-172 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0020 | High on multi-vendor projects | Silicon re-spin rework |
| BN-173 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0021 | High on multi-vendor projects | Silicon re-spin rework |
| BN-174 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0022 | High on multi-vendor projects | Silicon re-spin rework |
| BN-175 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0023 | High on multi-vendor projects | Silicon re-spin rework |
| BN-176 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0024 | High on multi-vendor projects | Silicon re-spin rework |
| BN-177 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0025 | High on multi-vendor projects | Silicon re-spin rework |
| BN-178 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0026 | High on multi-vendor projects | Silicon re-spin rework |
| BN-179 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0027 | High on multi-vendor projects | Silicon re-spin rework |
| BN-180 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0028 | High on multi-vendor projects | Silicon re-spin rework |
| BN-181 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0029 | High on multi-vendor projects | Silicon re-spin rework |
| BN-182 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0030 | High on multi-vendor projects | Silicon re-spin rework |
| BN-183 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0031 | High on multi-vendor projects | Silicon re-spin rework |
| BN-184 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0032 | High on multi-vendor projects | Silicon re-spin rework |
| BN-185 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0033 | High on multi-vendor projects | Silicon re-spin rework |
| BN-186 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0034 | High on multi-vendor projects | Silicon re-spin rework |
| BN-187 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0035 | High on multi-vendor projects | Silicon re-spin rework |
| BN-188 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0036 | High on multi-vendor projects | Silicon re-spin rework |
| BN-189 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0037 | High on multi-vendor projects | Silicon re-spin rework |
| BN-190 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0038 | High on multi-vendor projects | Silicon re-spin rework |
| BN-191 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0039 | High on multi-vendor projects | Silicon re-spin rework |
| BN-192 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0040 | High on multi-vendor projects | Silicon re-spin rework |
| BN-193 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0014 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-194 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0015 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-195 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0016 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-196 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0017 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-197 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0018 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-198 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0019 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-199 | Chip packaging variation across lots | Semiconductor | G8-0014 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-200 | Chip packaging variation across lots | Semiconductor | G8-0015 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-201 | Chip packaging variation across lots | Semiconductor | G8-0016 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-202 | Chip packaging variation across lots | Semiconductor | G8-0017 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-203 | Chip packaging variation across lots | Semiconductor | G8-0018 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-204 | Chip packaging variation across lots | Semiconductor | G8-0019 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-205 | Chip packaging variation across lots | Semiconductor | G8-0020 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-206 | Chip packaging variation across lots | Semiconductor | G8-0021 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-207 | Chip packaging variation across lots | Semiconductor | G8-0022 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-208 | Chip packaging variation across lots | Semiconductor | G8-0023 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-209 | Chip packaging variation across lots | Semiconductor | G8-0024 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-210 | Chip packaging variation across lots | Semiconductor | G8-0025 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-211 | Chip packaging variation across lots | Semiconductor | G8-0026 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-212 | Chip packaging variation across lots | Semiconductor | G8-0027 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-213 | Chip packaging variation across lots | Semiconductor | G8-0028 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-214 | Body domain electrification with mixed ASIL levels | Body | G9-0014 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-215 | Body domain electrification with mixed ASIL levels | Body | G9-0015 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-216 | Body domain electrification with mixed ASIL levels | Body | G9-0016 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-217 | Body domain electrification with mixed ASIL levels | Body | G9-0017 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-218 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0014 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-219 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0015 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-220 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0016 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-221 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0017 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-222 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0018 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-223 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0019 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-224 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0020 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-225 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0021 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-226 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0022 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-227 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0014 | High; severity up to ASIL-D | Late redesign required |
| BN-228 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0015 | High; severity up to ASIL-D | Late redesign required |
| BN-229 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0016 | High; severity up to ASIL-D | Late redesign required |
| BN-230 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0017 | High; severity up to ASIL-D | Late redesign required |
| BN-231 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0018 | High; severity up to ASIL-D | Late redesign required |

| BN-166 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0014 | High on multi-vendor projects | Silicon re-spin rework |
| BN-167 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0015 | High on multi-vendor projects | Silicon re-spin rework |
| BN-168 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0016 | High on multi-vendor projects | Silicon re-spin rework |
| BN-169 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0017 | High on multi-vendor projects | Silicon re-spin rework |
| BN-170 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0018 | High on multi-vendor projects | Silicon re-spin rework |
| BN-171 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0019 | High on multi-vendor projects | Silicon re-spin rework |
| BN-172 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0020 | High on multi-vendor projects | Silicon re-spin rework |
| BN-173 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0021 | High on multi-vendor projects | Silicon re-spin rework |
| BN-174 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0022 | High on multi-vendor projects | Silicon re-spin rework |
| BN-175 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0023 | High on multi-vendor projects | Silicon re-spin rework |
| BN-176 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0024 | High on multi-vendor projects | Silicon re-spin rework |
| BN-177 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0025 | High on multi-vendor projects | Silicon re-spin rework |
| BN-178 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0026 | High on multi-vendor projects | Silicon re-spin rework |
| BN-179 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0027 | High on multi-vendor projects | Silicon re-spin rework |
| BN-180 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0028 | High on multi-vendor projects | Silicon re-spin rework |
| BN-181 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0029 | High on multi-vendor projects | Silicon re-spin rework |
| BN-182 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0030 | High on multi-vendor projects | Silicon re-spin rework |
| BN-183 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0031 | High on multi-vendor projects | Silicon re-spin rework |
| BN-184 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0032 | High on multi-vendor projects | Silicon re-spin rework |
| BN-185 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0033 | High on multi-vendor projects | Silicon re-spin rework |
| BN-186 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0034 | High on multi-vendor projects | Silicon re-spin rework |
| BN-187 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0035 | High on multi-vendor projects | Silicon re-spin rework |
| BN-188 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0036 | High on multi-vendor projects | Silicon re-spin rework |
| BN-189 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0037 | High on multi-vendor projects | Silicon re-spin rework |
| BN-190 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0038 | High on multi-vendor projects | Silicon re-spin rework |
| BN-191 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0039 | High on multi-vendor projects | Silicon re-spin rework |
| BN-192 | Semiconductor CDD model inconsistency per vendor | Semiconductor | G6-0040 | High on multi-vendor projects | Silicon re-spin rework |
| BN-193 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0014 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-194 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0015 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-195 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0016 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-196 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0017 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-197 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0018 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-198 | Mixed-criticality partitioning without FFI evidence | Architecture | G7-0019 | High; severity up to ASIL-D | Late repartitioning rework |
| BN-199 | Chip packaging variation across lots | Semiconductor | G8-0014 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-200 | Chip packaging variation across lots | Semiconductor | G8-0015 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-201 | Chip packaging variation across lots | Semiconductor | G8-0016 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-202 | Chip packaging variation across lots | Semiconductor | G8-0017 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-203 | Chip packaging variation across lots | Semiconductor | G8-0018 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-204 | Chip packaging variation across lots | Semiconductor | G8-0019 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-205 | Chip packaging variation across lots | Semiconductor | G8-0020 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-206 | Chip packaging variation across lots | Semiconductor | G8-0021 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-207 | Chip packaging variation across lots | Semiconductor | G8-0022 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-208 | Chip packaging variation across lots | Semiconductor | G8-0023 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-209 | Chip packaging variation across lots | Semiconductor | G8-0024 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-210 | Chip packaging variation across lots | Semiconductor | G8-0025 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-211 | Chip packaging variation across lots | Semiconductor | G8-0026 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-212 | Chip packaging variation across lots | Semiconductor | G8-0027 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-213 | Chip packaging variation across lots | Semiconductor | G8-0028 | Medium; severity up to ASIL-B | Lot-to-lot electrical variation |
| BN-214 | Body domain electrification with mixed ASIL levels | Body | G9-0014 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-215 | Body domain electrification with mixed ASIL levels | Body | G9-0015 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-216 | Body domain electrification with mixed ASIL levels | Body | G9-0016 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-217 | Body domain electrification with mixed ASIL levels | Body | G9-0017 | Medium-High; severity up to ASIL-B | Late pin-remap rework |
| BN-218 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0014 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-219 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0015 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-220 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0016 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-221 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0017 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-222 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0018 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-223 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0019 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-224 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0020 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-225 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0021 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-226 | Regulatory compliance gaps for PMIC characterization | Compliance | G10-0022 | Medium; severity up to ASIL-C/D | Certification rework |
| BN-227 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0014 | High; severity up to ASIL-D | Late redesign required |
| BN-228 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0015 | High; severity up to ASIL-D | Late redesign required |
| BN-229 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0016 | High; severity up to ASIL-D | Late redesign required |
| BN-230 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0017 | High; severity up to ASIL-D | Late redesign required |
| BN-231 | Semiconductor obsolescence impacting BCM/PMIC/Zonal | Lifecycle | G11-0018 | High; severity up to ASIL-D | Late redesign required |