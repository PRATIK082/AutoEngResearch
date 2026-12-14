---
id: part3_ch22_quality_safety_cybersecurity
title: "Part III — Chapter 22: Quality, Safety, and Cybersecurity Challenges"
type: concept
summary: "This chapter collects problems of software quality, functional safety (ISO 26262), SOTIF (ISO 21448), and cybersecurity (ISO/SAE 21434, UNECE R155/R156)."
layer: safety
tags: [safety/iso26262, safety/asil, cybersecurity/iso21434, cybersecurity/unece-r155]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Part III — Chapter 22: Quality, Safety, and Cybersecurity Challenges

**Book:** *The State of Automotive Software Engineering*
**Part:** III — Industry Problem Investigation
**Chapter:** 22 — Quality, Safety, and Cybersecurity Challenges
**Source workstreams:** W2, W3, W4, W5, W6, G2, G3, G4, G5

---

**G9-G11** scope-header range `(G9-G11)` — **G9 — CDI Waves** ([G9-001](../KNOWLEDGE_INDEX.md#g9-001)..G9-006), **G10 — CDI Waves** ([G10-001](../KNOWLEDGE_INDEX.md#g10-001)..G10-015), **G11 — CDI Waves** ([G11-001](../KNOWLEDGE_INDEX.md#g11-001)..G11-008). Records are listed in `KNOWLEDGE_INDEX.md`; no standalone G9-G11 source files are present in the repository.

## 22.0 Chapter purpose and problem map

This chapter collects problems of software quality, functional safety (ISO 26262), SOTIF (ISO 21448), and cybersecurity (ISO/SAE 21434, UNECE R155/R156).

| Group | Problem IDs | Count |
|---|---|---|
| Functional safety (W2/W4/W3/W5) | [W2-004](../W2_autosar_middleware.md#w2-004), [W2-018](../W2_autosar_middleware.md#w2-018), [W3-034](../W3_testing_validation.md#w3-034), [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W5-003](../W5_skills_ai.md#w5-003), [W5-019](../W5_skills_ai.md#w5-019) | 7 |
| SOTIF | [W4-017](../W4_toolchain_standards.md#w4-017) | 1 |
| Cybersecurity (W4/W5/G2/G3/G4) | [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W5-004](../W5_skills_ai.md#w5-004), [G2-024](../G2_vehicle_domains.md#g2-024), [G3-009](../G3_cloud_fleet.md#g3-009), [G4-025](../G4_energy_thermal.md#g4-025) | 6 |
| Quality/code (W4/W3) | [W4-008](../W4_toolchain_standards.md#w4-008), [W4-009](../W4_toolchain_standards.md#w4-009), [W4-010](../W4_toolchain_standards.md#w4-010), [W3-003](../W3_testing_validation.md#w3-003), [W3-027](../W3_testing_validation.md#w3-027) | 5 |
| Safety of ADAS/vehicle domains | [G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008), [G2-027](../G2_vehicle_domains.md#g2-027), [G4-024](../G4_energy_thermal.md#g4-024) | 4 |
| Compliance overhead (safety) | [W1-014](../W1_requirements_system.md#w1-014), [W3-025](../W3_testing_validation.md#w3-025), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-026](../W4_toolchain_standards.md#w4-026) | 4 |
| AI safety | [W5-017](../W5_skills_ai.md#w5-017), [W5-020](../W5_skills_ai.md#w5-020) | 2 |
| Cloud/compliance | [G3-017](../G3_cloud_fleet.md#g3-017) | 1 |

---

## 22.1 Introduction

Quality, functional safety, SOTIF and cybersecurity are treated together in this chapter because they draw on the same engineering evidence and collide in the same programme schedules. The 30 problem records in scope show five recurring tensions:

- **Deterministic safety standards versus dynamic software platforms.** ISO 26262 was built around deterministic, statically scheduled systems; Adaptive AUTOSAR's dynamic memory, multi-process scheduling and shared SoC resources reopen freedom-from-interference questions that Classic largely closed ([W2-004](../W2_autosar_middleware.md#w2-004), [W2-018](../W2_autosar_middleware.md#w2-018)).
- **Open-ended validation obligations.** SOTIF unknown unsafe scenarios, statistical safety validation and degraded-mode testing for brake- and steer-by-wire all demand evidence whose sufficiency cannot be fully enumerated ([W4-017](../W4_toolchain_standards.md#w4-017), [W3-034](../W3_testing_validation.md#w3-034), [G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008)).
- **Compliance overhead versus engineering value.** Documentation, assessment and re-assessment consume effort that teams often experience as administrative rather than safety-improving ([W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W3-025](../W3_testing_validation.md#w3-025), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-026](../W4_toolchain_standards.md#w4-026)).
- **Security as a parallel lifecycle.** ISO/SAE 21434 and UNECE R155/R156 add threat analysis, CSMS audits, software-identity evidence and a vehicle-to-cloud attack surface on top of safety-centric processes ([W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [G2-024](../G2_vehicle_domains.md#g2-024), [G3-009](../G3_cloud_fleet.md#g3-009), [G4-025](../G4_energy_thermal.md#g4-025), [G3-017](../G3_cloud_fleet.md#g3-017)).
- **Probabilistic tools in a deterministic evidence chain.** Static-analysis false positives, flaky test infrastructure and LLM hallucination each break the assumption that tool output can be trusted without expert review ([W4-008](../W4_toolchain_standards.md#w4-008), [W4-010](../W4_toolchain_standards.md#w4-010), [W3-003](../W3_testing_validation.md#w3-003), [W3-027](../W3_testing_validation.md#w3-027), [W5-017](../W5_skills_ai.md#w5-017), [W5-020](../W5_skills_ai.md#w5-020)).

## 22.2 Functional safety on Classic versus Adaptive AUTOSAR

[W2-004](../W2_autosar_middleware.md#w2-004) describes freedom from interference on Adaptive as an unsolved real-time safety problem. Classic provides memory, timing and execution isolation suited to ASIL-D; Adaptive, with dynamic memory allocation, POSIX-based multi-process scheduling and shared SoC resources, makes the same argument harder, and a 2025 SAE paper (2025-01-8074, Tier-1) cited in the record raises open real-time questions from live projects. Hypervisor partitioning helps but adds overhead and its own certification uncertainty.

[W2-018](../W2_autosar_middleware.md#w2-018) states the resulting gap plainly: Adaptive historically targets ASIL-B with ASIL-D as a long-term goal, so ASIL-D braking or steering stays on Classic or depends on a certified hypervisor partition. The consequence is hybrid architectures: Classic ECUs remain for hard-safety functions while Adaptive handles service-oriented, higher-compute workloads, preserving gateway complexity and ECU count (see [Chapter 8](part2_ch8_autosar_middleware.md) and [Chapter 15](part3_ch15_architecture_problems.md)).

## 22.3 Safety validation evidence and testing effort

[W3-034](../W3_testing_validation.md#w3-034) frames safety validation as a statistical-evidence problem: demonstrating that safety goals are not violated over operation within a manageable test volume. The record cites a 2013 Scitepress source reporting that safety testing accounts for more than 50% of cost for safety-critical software, and notes that the combinatorial state space plus late defect detection make test volume a pervasive challenge for ASIL C/D programmes. Suggested directions in the record include early triage of safety-relevant defects, fault injection, model-based testing and probabilistic safety arguments; none is integrated by default, and the safety case still requires human approval.

## 22.4 Safety-case maintenance and change impact

[W4-011](../W4_toolchain_standards.md#w4-011) records the documentation and process weight of ISO 26262: hazard analysis, ASIL decomposition, safety requirements, V&V evidence and a maintained safety case. In the recorded scenario a team spends more time on plans, checklists and traceability matrices than on design, and minor changes trigger re-certification. The record notes that the standard is process-heavy by design, that auditors and suppliers interpret evidence expectations conservatively, and that reusable safety assets are scarce. The time/cost share is described as a hypothesis rather than a measured figure.

[W4-012](../W4_toolchain_standards.md#w4-012) isolates the change-impact half of the same problem: without automated safety-impact analysis, teams either over-reassess every change or under-assess risk. Safety cases are monolithic, dependency analysis is manual, and ALM links track artefacts rather than the validity of safety arguments. Confidence is recorded as Low–Medium because the evidence is inferred from ISO 26262 process descriptions rather than measured case data.

## 22.5 SOTIF and unknown unsafe scenarios

[W4-017](../W4_toolchain_standards.md#w4-017) describes why ISO 21448 (SOTIF) validation does not scale: known and unknown unsafe scenarios arising from functional insufficiencies and misuse form an open-ended space, and scenario-based testing cannot demonstrate their absence. Simulation fidelity, the oracle problem, environment variability and ML non-determinism compound the issue, and there is no agreed sufficiency criterion. The record characterises this as structural for ADAS/AD rather than a tool gap, with continuous field feedback and better scenario generation listed as partial mitigations (see [Chapter 17](part3_ch17_testing_validation_problems.md)).

## 22.6 Safety competency and AI-generated code certification

[W5-003](../W5_skills_ai.md#w5-003) finds the functional safety shortage concentrated rather than general: engineers who can connect quantitative hardware analysis (for example FMEDA on a new SoC) to system-level safety goals are hardest to source, even when safety managers are in post. External analyses produced without that context can fail to survive assessment, stalling the safety case. ISO 26262 requires competency management, and the record rates automation Low–Medium because AI can draft artefacts but cannot own the safety argument.

[W5-019](../W5_skills_ai.md#w5-019) extends the gap to AI itself: ML introduces probabilistic, data-driven behaviour into an ISO 26262 framework built on deterministic evidence, literature cited in the record focuses on ASIL A/B, and certification of AI-assisted or AI-implemented safety functions is unresolved. ISO 21448 covers part of the problem, but the record rates automation Low and human approval Mandatory (see [Chapter 30](part5_ch30_ai_native.md) and the [AI governance research](../ai_governance/automotive_ai_regulation.md)).

## 22.7 Cybersecurity engineering and regulation

Four records cover the engineering burden and three the attack surface:

- **Process integration.** [W4-014](../W4_toolchain_standards.md#w4-014) describes ISO/SAE 21434 as a parallel lifecycle of cybersecurity goals, TARA, requirements, verification and monitoring layered onto safety-centric processes; safety and security teams maintain separate requirement sets and evidence, TARA workshops are manual and infrequent, and unified safety-and-security modelling tools are not widely adopted.
- **Type-approval cascade.** [W4-015](../W4_toolchain_standards.md#w4-015) covers UNECE R155: a certified Cybersecurity Management System (CSMS) and vehicle type approval, with evidence obligations cascading to suppliers who vary in maturity and no standardised evidence exchange format. The record rates human approval High.
- **Skills.** [W5-004](../W5_skills_ai.md#w5-004) cites an approximately 25% vacancy rate in automotive cybersecurity roles (source S2 in the record) and a cross-disciplinary skill set spanning embedded systems, cryptography, threat modelling and compliance.
- **Vehicle attack surface.** [G2-024](../G2_vehicle_domains.md#g2-024) lists TCU, IVI, OBD, V2X and OTA as exposure points; legacy ECUs were not designed for security, while constrained MCUs make crypto, secure boot, key management and intrusion detection costly.
- **Cloud and backend.** [G3-009](../G3_cloud_fleet.md#g3-009) reports that over 95% of automotive attacks in 2023 were remote (source S4 in the record), describes API flaws enabling remote vehicle control, and argues that a vehicle security operations centre (vSOC) differs from an IT SOC because endpoints are mobile vehicles.
- **Charging interfaces.** [G4-025](../G4_energy_thermal.md#g4-025) covers Plug & Charge, OCPP and EVSE attack surfaces (certificate spoofing, session hijacking, firmware tampering), multi-party trust and the difficulty of patching an installed base; ISO 15118 security concerns are cited (see [Chapter 14](part3_ch14_technical_problems.md) and the [AI governance section](../ai_governance/README.md) for the regulatory timeline).

## 22.8 Safety-critical vehicle domains

[G2-007](../G2_vehicle_domains.md#g2-007) and [G2-008](../G2_vehicle_domains.md#g2-008) address brake-by-wire and steer-by-wire. Removing the mechanical or hydraulic fallback shifts the safety argument onto redundant sensing, actuation, power and fail-operational software at ASIL-D, with degraded-mode validation and subjective pedal/steering feel as additional burdens that empirical tuning handles poorly. [G2-027](../G2_vehicle_domains.md#g2-027) states the mixed-criticality integration problem in general form: ASIL-B/C/D software sharing compute with non-safety software must demonstrate freedom from interference across memory, cache, bus and timing, with safety OS and hypervisor certification and tool qualification as cost drivers. [G4-024](../G4_energy_thermal.md#g4-024) applies the same argument to BMS and charging software at ASIL-C/D, where a supplier/OEM responsibility split, ISO 26262 Part 8 tool qualification and independent safety monitors make change velocity a safety-case cost.

## 22.9 Code quality and MISRA/CERT compliance

Three records in [W4_toolchain_standards.md](../W4_toolchain_standards.md) describe a compliance regime whose limits are structural:

- [W4-008](../W4_toolchain_standards.md#w4-008) documents false positives and manual deviation effort. In the recorded scenario a static-analysis run over a 500k-LOC codebase yields thousands of findings and weeks of triage; the record notes that "zero false positives" is unattainable and that audited deviation records are themselves work.
- [W4-010](../W4_toolchain_standards.md#w4-010) distinguishes decidable from undecidable MISRA rules. Undecidable rules always need human review, reviewers vary across sites, and evidence of coverage is hard to assemble.
- [W4-009](../W4_toolchain_standards.md#w4-009) covers version churn (MISRA C:2012 → MISRA C:2023, MISRA C++:2008 → MISRA C++:2023, CERT updates): re-baselining, tool re-qualification, retraining and audit re-scoping can take months on large codebases, and tool support lags the standards.

## 22.10 Test execution quality and CI dependability

Two [W3_testing_validation.md](../W3_testing_validation.md) records show how test infrastructure undermines the evidence it is meant to produce. [W3-003](../W3_testing_validation.md#w3-003) describes HIL plant models that initialise unstably after flashing depending on initial conditions and real-time delays, requiring multiple restarts and breaking deterministic CI; the record rates confidence High based on SIMEA 2026 and PulseMo material. [W3-027](../W3_testing_validation.md#w3-027) cites an ACM ICSE-SEIP 2022 study finding up to 91% of failed test executions invalid and 27–53% of failures linked to unreliable test infrastructure. Both records identify the absence of quarantine/flakiness policies, readiness handshakes and automated failure classification as process gaps rather than tool gaps (see [Chapter 12](part2_ch12_hil_vehicle_certification.md)).

## 22.11 Compliance documentation, assessment and regulatory fragmentation

[W1-014](../W1_requirements_system.md#w1-014) surveys the overlapping standards stack (ISO 26262, ASPICE, ISO/SAE 21434, ISO 21448, ISO 24089, ISO/PAS 8800, UNECE R155/R156, MISRA) and notes that ISO 26262 Edition 3 adds cross-references to SOTIF and AI guidance. [W3-025](../W3_testing_validation.md#w3-025) provides testing-specific figures from a Tier-2 2024 source cited in the record: 20% cite documentation as a top testing concern, 41% rank documentation as the second most time-consuming activity, and 50% find ensuring ISO 26262 requirements challenging and time-consuming. [W4-013](../W4_toolchain_standards.md#w4-013) describes Automotive SPICE assessment preparation as months of assembling artefacts, with incentives that can favour passing an assessment over improving engineering. [W4-026](../W4_toolchain_standards.md#w4-026) adds regional fragmentation: a feature compliant in one market may require changes and re-homologation for another, multiplying variants. The records repeatedly ask a question they cannot answer with current evidence: how much compliance effort is genuine safety work and how much is avoidable overhead (see [Chapter 18](part3_ch18_toolchain_interop_problems.md) and [Chapter 21](part3_ch21_time_cost_productivity.md)).

## 22.12 AI safety, hallucination and accountability

[W5-017](../W5_skills_ai.md#w5-017) treats hallucination as a systematic risk rather than an occasional bug: an LLM can produce compilable, MISRA-shaped C that encodes the wrong safety logic and passes a naive review. The record cites statistical next-token prediction and Degeneration-of-Thought overconfidence, notes that static analysis checks syntax rather than intent, and lists RAG grounding, multi-agent debate, self-consistency and formal-methods loops as partial mitigations only. [W5-020](../W5_skills_ai.md#w5-020) adds the governance dimension: AI outputs used in engineering decisions lack provenance, confidence is poorly calibrated, and no AI governance policy exists in most engineering workflows. Both records assign Mandatory human approval for safety-relevant use (see [Chapter 31](part5_ch31_agentic_systems.md) and [W5_skills_ai.md](../W5_skills_ai.md)).

## 22.13 Software update evidence and software identity

[G3-017](../G3_cloud_fleet.md#g3-017) connects safety, cybersecurity and compliance to the cloud. UNECE R156 requires an audited Software Update Management System that can state which software runs on which vehicle and whether an update affects type approval; ISO 24089 adds traceable requirements, impact analysis, verification and RxSWIN identity across OTA, workshop and manufacturing delivery. The record's scenario is an auditor asking which software version is on a specific VIN and the OEM being unable to answer without manual cross-system queries. Root causes are that R156 specifies activities rather than implementation, and that evidence is scattered across PLM, OTA cloud and supplier systems. Confidence is Medium–High; the record cites sources S11–S16 and S23 (see [Chapter 13](part2_ch13_release_manufacturing.md) and [Chapter 28](part5_ch28_sdv.md)).

## 22.14 Cross-cutting root causes

1. **Safety standards assume deterministic execution; software platforms are becoming more dynamic.** Adaptive AUTOSAR, centralised HPC and ML components all stretch ISO 26262's evidence model ([W2-004](../W2_autosar_middleware.md#w2-004), [W5-019](../W5_skills_ai.md#w5-019)).
2. **Validation obligations are open-ended.** Unknown SOTIF scenarios and degraded-mode validation cannot be shown complete by finite test campaigns ([W4-017](../W4_toolchain_standards.md#w4-017), [G2-007](../G2_vehicle_domains.md#g2-007)).
3. **Compliance evidence is assembled manually across fragmented tools.** Plans, traceability, test logs, TARA and SUMS records live in separate systems ([W4-011](../W4_toolchain_standards.md#w4-011), [W4-014](../W4_toolchain_standards.md#w4-014), [G3-017](../G3_cloud_fleet.md#g3-017)).
4. **Safety, security and quality processes run in parallel.** Separate requirement sets, evidence and review cycles duplicate effort and surface issues late ([W4-014](../W4_toolchain_standards.md#w4-014), [W4-026](../W4_toolchain_standards.md#w4-026)).
5. **Regulatory scope keeps expanding.** R155/R156 moved cybersecurity and update management into type approval, and AI governance is arriving on top of existing standards ([W4-015](../W4_toolchain_standards.md#w4-015), [W1-014](../W1_requirements_system.md#w1-014)).
6. **Expert judgement stays concentrated in scarce specialists.** FMEDA-capable safety engineers, cybersecurity specialists, integration experts and scenario engineers gate progress ([W5-003](../W5_skills_ai.md#w5-003), [W5-004](../W5_skills_ai.md#w5-004)).
7. **Automation produces candidates, not conclusions.** Static analysers, test benches and LLMs each require human classification or approval before their output can enter a safety or compliance argument ([W4-010](../W4_toolchain_standards.md#w4-010), [W3-027](../W3_testing_validation.md#w3-027), [W5-020](../W5_skills_ai.md#w5-020)).

## 22.15 Evidence limitations

- Confidence varies by record: High for [W4-008](../W4_toolchain_standards.md#w4-008), [W3-003](../W3_testing_validation.md#w3-003), [W3-025](../W3_testing_validation.md#w3-025), [W3-027](../W3_testing_validation.md#w3-027), [W5-017](../W5_skills_ai.md#w5-017), [G4-024](../G4_energy_thermal.md#g4-024) and [W2-018](../W2_autosar_middleware.md#w2-018); Low–Medium for [W4-012](../W4_toolchain_standards.md#w4-012) because it is inferred from process descriptions rather than measured cases; Medium for several compliance and cybersecurity records. Records mark cost figures as hypotheses where no measurement exists.
- Several quantitative anchors come from single or secondary sources (the 2013 Scitepress safety-testing cost figure in [W3-034](../W3_testing_validation.md#w3-034); the Tier-2 2024 survey in [W3-025](../W3_testing_validation.md#w3-025); the 2023 remote-attack share in [G3-009](../G3_cloud_fleet.md#g3-009); the ~25% vacancy rate in [W5-004](../W5_skills_ai.md#w5-004)) and are reported here as attributed claims, not independently verified statistics.
- The chapter metadata lists W6 among source workstreams, but no W6 record appears in this chapter's problem map; bootloader and flash safety evidence is covered in [Chapter 13](part2_ch13_release_manufacturing.md) and [W6_bootloader_flash.md](../W6_bootloader_flash.md).
- The G9–G11 records referenced in the scope line exist only in [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md); no standalone source files are present. The G9–G11 domain labels remain inconsistent with their record titles and are flagged in [TASK_COVERAGE.md](../TASK_COVERAGE.md) for reconciliation.
- Standards status and regulatory interpretations change; reference dates should be rechecked before publication or reuse. This chapter summarises the research records and is not legal or certification advice; items requiring professional interpretation are flagged in the [AI governance methodology](../ai_governance/regulatory_research_methodology.md).

## 22.16 Cross-references

- Lifecycle and process context: [Chapter 7](part2_ch7_software_design.md), [Chapter 8](part2_ch8_autosar_middleware.md), [Chapter 11](part2_ch11_testing_validation.md), [Chapter 12](part2_ch12_hil_vehicle_certification.md), [Chapter 13](part2_ch13_release_manufacturing.md).
- Problem-domain siblings: [Chapter 14](part3_ch14_technical_problems.md), [Chapter 15](part3_ch15_architecture_problems.md), [Chapter 16](part3_ch16_integration_problems.md), [Chapter 17](part3_ch17_testing_validation_problems.md), [Chapter 18](part3_ch18_toolchain_interop_problems.md), [Chapter 19](part3_ch19_human_skill_gaps.md), [Chapter 20](part3_ch20_organisational_supplier_problems.md), [Chapter 21](part3_ch21_time_cost_productivity.md).
- Solutions and future context: [Chapter 23](part4_ch23_commercial_tools.md), [Chapter 24](part4_ch24_opensource_tools.md), [Chapter 25](part4_ch25_existing_automation.md), [Chapter 26](part4_ch26_current_ai_adoption.md), [Chapter 27](part4_ch27_limitations_existing_solutions.md), [Chapter 28](part5_ch28_sdv.md), [Chapter 29](part5_ch29_zonal_centralised.md), [Chapter 30](part5_ch30_ai_native.md), [Chapter 31](part5_ch31_agentic_systems.md), [Chapter 33](part5_ch33_autonomous_workflows.md), [Chapter 34](part5_ch34_future_workforce.md).
- Synthesis: [Chapter 36](part6_ch36_root_cause_analysis.md), [Chapter 37](part6_ch37_cross_domain_dependency.md), [Chapter 38](part6_ch38_unsolved_underserved.md), [Chapter 39](part6_ch39_emerging_challenges.md), [Chapter 40](part6_ch40_consolidated_findings.md), [Chapter 41](part7_ch41_significant_problem_categories.md), [Chapter 42](part7_ch42_insufficient_solutions.md), [Chapter 43](part7_ch43_technology_process_gaps.md), [Chapter 44](part7_ch44_opportunities.md), [Chapter 45](part7_ch45_open_research_questions.md).
- Indexes and governance: [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md), [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md), [AI governance](../ai_governance/README.md), [Global AI governance](../ai_governance/global_ai_governance.md), [AI engineering accountability](../ai_governance/ai_engineering_accountability.md), [Copyright and IP compliance](../ai_governance/copyright_ip_compliance.md).

*End of Chapter 22.*

---

See also: [Book index](INDEX.md) | [Research master index](../README.md) | [KNOWLEDGE_INDEX](../KNOWLEDGE_INDEX.md)