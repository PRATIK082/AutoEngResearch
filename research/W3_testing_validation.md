---
id: W3_testing_validation
title: "W3 — Testing and Validation (SIL/MIL/PIL/HIL/Vehicle)"
type: report
summary: "Testing and validation (V&V) is the dominant cost and schedule driver in automotive software engineering. Across sources:"
layer: test-validation
tags: [testing/hil, testing/sil, testing/mil, testing/vehicle]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# W3 — Testing and Validation (SIL/MIL/PIL/HIL/Vehicle)

## Research Report: Automotive Software Testing and Validation Problems

**Workstream:** W3 (Testing and validation: MIL/SIL/PIL/HIL/vehicle)
**Parent task:** `Task.md` — DEEP RESEARCH MASTER PROMPT
**Date produced:** 2026-11-05
**Scope:** Global automotive software industry; ICE/hybrid/EV/ADAS/ADS; Classic + Adaptive AUTOSAR; OEM/Tier-1/Tier-2 perspectives.
**Evidence tier:** Verify (Tier 2) — graph not applicable (research subagent); findings grounded in published sources, surveys, case studies, and standards. No invented statistics.

---

## 1. Executive Summary

Testing and validation (V&V) is the dominant cost and schedule driver in automotive software engineering. Across sources:

- **Verifying and validating software is the most time-consuming activity (47%)** among ~600 automotive software professionals surveyed (Tier-2 2024 State of Automotive Software Development Report).
- **"Testing efforts are not exhaustive — and we do not have time to test more"** is the top quality concern (24%), with 44% of respondents with 5–10 years experience citing it.
- **Struggling to test efficiently** is the top testing concern (26%); **not testing early enough** (bugs found late) is 2nd (24%); **documenting automated/manual tests for compliance** is 3rd (20%).
- **Software testing accounts for up to ~50% of total software development cost** (Boehm/Basili 2001; Jones 2001; cited in ISO 26262 context).
- **Invalid test failures dominate:** in four automotive system-testing projects, **up to 91% of failed test executions were invalid**; **27–53% of failed executions were linked to unreliable test infrastructure** (ACM ICSE-SEIP 2022).
- **HIL benches cost ~$50k+ each**, handle only ~100–200 tests/day, and cannot parallelize; SiL is orders of magnitude cheaper per test.
- **80% of integration issues surface ~6 months before SOP**; feedback to dev teams traditionally takes 4-6 weeks (Tier-2 2025; unverified — no URL located, see DATA_VERIFY.md).
- **OEMs face SOP timeline delays of >2 years** due to late identification of software errors in the V-cycle (Tier-2 2025; unverified — no URL located, see DATA_VERIFY.md).
- **31.3% of benchmark ADAS/ADS scenarios are flaky** due to simulation nondeterminism in CARLA (2026 study; corrected from 43.6% per DATA_VERIFY.md — 40/128 scenarios).
- **MIL/SIL are the most challenging XiL loops** for development; SiL must simulate the whole vehicle computationally (rapid review SAST 2024).
- **Traceability across MIL–SIL–HIL is lacking** (SIMEA 2026); vertical requirement-to-test traceability exists but not horizontal across XiL levels.
- **HIL model instability** prevents deterministic CI execution; **plant models must be simplified** (nonlinearities, thermal effects omitted), limiting fidelity in safety-critical scenarios.

Key theme: **testing is the last bottleneck standing between shift-left ambition and SDV reality.** The industry is moving from physical-prototype-centric V-model to layered XiL + cloud + AI, but gaps (traceability, fidelity, standardization of vECUs, scenario coverage/completeness, test data management, fixture verification, test case quality) remain severe and largely unsolved.

---

## 2. Methodology and Scope

### 2.1 Research approach
- Web search across academic (IEEE, ACM, SAE, Springer, MDPI, arXiv), industry (Tier-2, Tier-2, NI, AVL, Tier-2, IPG, Tier-2), standards (ISO 26262, ASPICE, ASAM, AUTOSAR, UNECE), and practitioner sources.
- Cross-referenced findings; distinguished facts vs estimates vs hypotheses.
- No fabricated statistics; all quantitative claims cite sources.

### 2.2 Problem record format
Each problem uses the structured fields: ID, Domain, Lifecycle stage, Problem, Scenario, Who, Root cause, Contributing factors, Technical limits, Human/skill limits, Tool limits, Process limits, Frequency/severity, Time/cost impact, Downstream effects, Existing solutions, Why insufficient, Improvement areas, Automation feasibility, AI applicability, Human approval, Evidence, Confidence, Unanswered questions.

### 2.3 Evidence tiers
Tier 2 (Verify) default. Sources dated 2020–2026; older sources (2011–2018) cited only for structural context.

---

## 3. Problem Catalogue

### 3.1 MIL (Model-in-the-Loop) Problems

<a id="w3-001" name="w3-001"></a>
#### W3-001 — MIL plant/control models are simplified and validated late, masking real-world behavior
- **Domain:** MIL / model-based development
- **Lifecycle stage:** Software design & development / unit verification (SWE.4)
- **Problem:** Plant models used in MIL must be simplified to meet real-time/computational constraints (reduced nonlinearities, omitted thermal effects and wear, reduced-order models). As a result, physical behaviors observed in real vehicles are not fully reproduced, especially in safety-critical scenarios.
- **Scenario:** Control algorithm validated in MIL passes; same algorithm in vehicle exhibits instability due to unmodeled thermal/aging effects.
- **Who experiences:** Control engineers, model-based developers, safety engineers.
- **Root cause:** Computational/real-time constraints force model reduction; plant model validation (V&V of the model itself) is under-resourced and treated as secondary.
- **Contributing factors:** Lack of standardized model validation methodology; no "model V-cycle" routinely run; model fidelity not tracked as a KPI.
- **Technical limitations:** Real-time execution constraints; inability to capture second/third-order effects.
- **Human skill limitations:** Shortage of multidisciplinary modeling expertise (mechanical + control + software).
- **Tool limitations:** Simulink/MATLAB model fidelity tools; co-simulation interfaces.
- **Process limitations:** Model validation not gated; no model credibility assessment in CI.
- **Frequency/severity:** Pervasive in MIL-heavy workflows; severity high for safety-critical (ASIL C/D).
- **Time/cost impact:** Late discovery in HIL/vehicle rework; defect escape to integration.
- **Downstream effects:** False confidence; rework from early stages; safety-case gaps.
- **Existing solutions:** Digital twins; model credibility frameworks; VIL/road-to-rig; model validation V-cycle (Tier-2/Harlammer).
- **Why insufficient:** Regulators still mandate physical testing; model validation requires continuous real-world data feed; high initial investment.
- **Potential improvements:** Automated model validation against recorded data; model fidelity metrics; model versioning in CI.
- **Automation feasibility:** Medium (model validation can be automated; fidelity assessment needs expert judgement).
- **AI applicability:** Medium — AI for model calibration and anomaly detection; hallucination risk for safety claims.
- **Human approval:** Required for safety-relevant model acceptance.
- **Evidence:** SIMEA 2026 paper (simplified models, model instability); IEEE/AV whitepaper (simulation realism gap); IPG whitepaper (models only as good as hardware mimicked).
- **Confidence:** High.
- **Unanswered questions:** How much model error is acceptable per ASIL? No unified KPIs for model fidelity.

<a id="w3-002" name="w3-002"></a>
#### W3-002 — MIL test cases are not reused for code verification; disconnect between model and code tests
- **Domain:** MIL/SIL
- **Lifecycle stage:** Software unit verification
- **Problem:** MIL random test cases generated for the model are not reused to verify generated production code; completely different test cases are used for model and code, increasing effort and missing equivalence checking.
- **Scenario:** Model passes MIL; generated code fails SIL on cases never run at MIL; back-to-back comparison missing.
- **Who experiences:** Software developers, test engineers.
- **Root cause:** Tool/workflow gap; test case portability not designed in; manual test case creation dominates.
- **Contributing factors:** Lack of automated test case generation from models; domain terminology ambiguity.
- **Technical limitations:** Continuous sample times, multiword fixed-point signals not supported in SIL/PIL (Tier-2 limitations).
- **Human skill limitations:** Test engineers lack modeling skills; modelers lack test skills.
- **Tool limitations:** Simulink Test harness generation; SIL/PIL Manager restrictions.
- **Process limitations:** No mandatory back-to-back (model vs code) equivalence gate in CI.
- **Frequency/severity:** Common in MBD workflows; severity medium-high.
- **Time/cost impact:** Duplicated test effort; late defect discovery.
- **Downstream effects:** Rework; compliance evidence gaps.
- **Existing solutions:** Simulink Test equivalence tests; Tier-2 AUTOSAR SIL/PIL verification.
- **Why insufficient:** Tool-specific; partial feature support; manual harness setup.
- **Potential improvements:** Automated equivalence test generation; unified test case format.
- **Automation feasibility:** High for code-generated paths; medium for hand-written.
- **AI applicability:** Medium — AI test generation from models.
- **Human approval:** Required for safety-relevant equivalence claims.
- **Evidence:** Tier-2 MIL/SIL/PIL paradigm doc (reuse problem); arXiv test case spec review; OEM MBTCC survey.
- **Confidence:** High.
- **Unanswered questions:** Which model features (continuous sample times, multiword fixed-point signals) can be equivalently covered in SIL/PIL for a given programme, and how is back-to-back equivalence evidenced when model test cases are not reused for the code?

<a id="w3-003" name="w3-003"></a>
#### W3-003 — MIL/SIL model instability prevents deterministic CI execution
- **Domain:** MIL/SIL/HIL
- **Lifecycle stage:** CI/CT
- **Problem:** Complex plant models in HIL exhibit unstable behavior during initialization depending on initial conditions and real-time delays, requiring multiple restarts before stable state; this breaks deterministic automated test execution in CI.
- **Scenario:** Overnight CI regression fails because ECU not operational after flashing new software; flaky test results.
- **Who experiences:** CI/CT engineers, validation engineers.
- **Root cause:** Real-time delay sensitivity; model initialization transients; lack of stabilization procedures.
- **Contributing factors:** Simplified models; hardware timing jitter; no health-check gating.
- **Technical limitations:** Real-time constraints; model stiffness.
- **Human skill limitations:** Limited expertise in numerical stabilization.
- **Tool limitations:** HIL real-time OS; model compilation.
- **Process limitations:** No standardized "ECU ready" handshake; no retry/quarantine policy.
- **Frequency/severity:** Frequent in complex HIL; severity high for CI adoption.
- **Time/cost impact:** Wasted CI cycles; manual intervention; reduced automation coverage.
- **Downstream effects:** Low CI trust; fallback to manual testing.
- **Existing solutions:** Health checks; retry policies; model warm-up procedures; Rapid HIL.
- **Why insufficient:** Not standardized; vendor-specific.
- **Potential improvements:** Deterministic initialization contracts; model health telemetry; quarantine + auto-retry.
- **Automation feasibility:** Medium-High.
- **AI applicability:** Medium — anomaly detection on init telemetry.
- **Human approval:** For safety-critical test gating.
- **Evidence:** SIMEA 2026 (model instability); PulseMo metrics.
- **Confidence:** High.
- **Unanswered questions:** What initialisation-stability criteria and health-check/handshake define "ECU ready" for deterministic CI, and when should an unstable run be retried or quarantined rather than treated as a failure?

---

### 3.2 SIL (Software-in-the-Loop) Problems

<a id="w3-004" name="w3-004"></a>
#### W3-004 — SiL cannot test all functionalities that HiL can; hardware coupling limits vECU fidelity
- **Domain:** SIL/vECU
- **Lifecycle stage:** Software integration verification (SWE.5)
- **Problem:** SiL cannot test all functionalities a HiL can. Hardware-specific tests (timing, electrical effects, bus latency, interrupts, multi-core parallelism) remain majority. vECU creation requires considerable effort with strong hardware coupling or platform-specific code; host-compiled is faster but less accurate; target-compiled is slower but more accurate.
- **Scenario:** SiL passes; HiL fails on interrupt timing; bug escapes to vehicle.
- **Who experiences:** Software/integration engineers, test engineers.
- **Root cause:** Abstraction gap between virtual and physical; host PC single-task execution vs MCU microsecond real-time; analog signal response <1ms hard to simulate.
- **Contributing factors:** No uniform vECU approach; proprietary formats (Silver, VEOS, Simulink); varying quality.
- **Technical limitations:** Multi-core parallelism; interrupts; analog; microsecond timing; cloud scaling vs fidelity trade-off.
- **Human skill limitations:** vECU development expertise scarce.
- **Tool limitations:** vECU levels 0–4; commercial tools up to Level 3; Level 4 needs custom peripheral models.
- **Process limitations:** No standardized vECU exchange format (ProSTEP SmartSE requirements vs. reality).
- **Frequency/severity:** Pervasive; severity high for MCAL/CDD and timing-critical code.
- **Time/cost impact:** Duplicated HiL effort; limited SiL ROI.
- **Downstream effects:** Late hardware-dependent defect discovery.
- **Existing solutions:** Level-4 vECU (Renode, QEMU); ProSTEP SmartSE vECU standardization; AUTOSAR vECU requirements.
- **Why insufficient:** Level-4 custom per MCU; no universal standard; IP protection; scalability vs fidelity trade-off; false positives at high parallelism (Robot Framework slower than vECU).
- **Potential improvements:** Standardized vECU container (FMI 3.0 + bus interface); cloud-native Level-4; automated hardware-dependency classification.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium — AI for vECU model generation; verification needed.
- **Human approval:** Required for hardware-dependent claims.
- **Evidence:** MDPI vECU evaluation; Synopsys vECU WP; ProSTEP SmartSE; MDPI Level-4 vECU paper (false positives at 40+ jobs).
- **Confidence:** High.
- **Unanswered questions:** Which hardware-dependent behaviours (timing, interrupts, electrical effects, multi-core parallelism) must remain on HIL rather than be trusted in a vECU for a given function, and how is vECU fidelity quantified beyond level labels?

<a id="w3-005" name="w3-005"></a>
#### W3-005 — Temporal synchronization in hybrid SiL/HiL environments
- **Domain:** SiL/HiL co-simulation
- **Lifecycle stage:** Integration testing
- **Problem:** Simulators operate on different time bases (virtual vs real time), making precise co-simulation difficult; leads to communication delays and data loss, affecting test reliability.
- **Scenario:** Multi-ECU co-simulation with mixed real-time/virtual nodes produces intermittent message loss; false failures.
- **Who experiences:** Integration/test engineers.
- **Root cause:** Heterogeneous time bases; no unified time synchronization standard across tools.
- **Contributing factors:** Vendor-specific simulators; network jitter.
- **Technical limitations:** Real-time constraints; distributed clocks.
- **Human skill limitations:** Expertise in distributed timing/time-synchronisation across heterogeneous simulators is scarce.
- **Tool limitations:** FMI co-simulation; tool interoperability.
- **Process limitations:** No standard time-sync contract.
- **Frequency/severity:** Common in multi-ECU; severity medium-high.
- **Time/cost impact:** Flaky results; manual triage.
- **Downstream effects:** Loss of trust in automation.
- **Existing solutions:** Relative time sync; formal analysis of time effects (SAST 2024); FMI 3.0.
- **Why insufficient:** Still vendor-fragmented; no industry-wide adoption.
- **Potential improvements:** Standardized time-sync protocol; deterministic replay.
- **Automation feasibility:** Medium.
- **AI applicability:** Low-Medium.
- **Human approval:** For safety-relevant timing claims.
- **Evidence:** SIMEA 2026 (temporal sync); SAST rapid review.
- **Confidence:** High.
- **Unanswered questions:** What time-synchronisation accuracy and determinism contract is required across mixed real-time/virtual nodes, and how are communication delay and data loss bounded and evidenced?

<a id="w3-006" name="w3-006"></a>
#### W3-006 — SiL simulation inputs limited; realistic stimuli hard to generate
- **Domain:** SIL
- **Lifecycle stage:** Software unit/integration verification
- **Problem:** A weakness of SiL is limitation in simulating inputs to the system. Generating realistic, varied input stimuli (sensor signals, bus traffic) is hard; GAN-based approaches explored but not mainstream.
- **Scenario:** SiL tests use idealized inputs; real sensor noise/latency not captured; defects escape.
- **Who experiences:** Test engineers, developers.
- **Root cause:** Lack of realistic environment models; input space explosion.
- **Contributing factors:** Simplified plant models; no standardized scenario databases for component-level.
- **Technical limitations:** Input space dimensionality; real-time.
- **Human skill limitations:** Scenario engineering expertise.
- **Tool limitations:** Stimulus generation tools.
- **Process limitations:** No systematic input coverage criteria.
- **Frequency/severity:** Pervasive; severity medium.
- **Time/cost impact:** Incomplete coverage; false confidence.
- **Downstream effects:** Late defect discovery in HiL/vehicle.
- **Existing solutions:** GAN-based stimuli (research); scenario databases; data replay.
- **Why insufficient:** Research-stage; not integrated.
- **Potential improvements:** Automated realistic stimulus generation from recorded data; coverage metrics.
- **Automation feasibility:** Medium-High (with data).
- **AI applicability:** High — generative models for stimuli.
- **Human approval:** For safety-relevant stimuli.
- **Evidence:** SAST rapid review (SiL input limitation, GAN exploration); ASAM scenario standardization.
- **Confidence:** Medium-High.
- **Unanswered questions:** What input-coverage criteria and realism thresholds for sensor/bus stimuli make SIL evidence credible, and how are generated stimuli validated before use?

<a id="w3-007" name="w3-007"></a>
#### W3-007 — vECU standardization gap (FMI vs AUTOSAR; bus communication representation)
- **Domain:** vECU / toolchain
- **Lifecycle stage:** Integration testing
- **Problem:** Lack of consolidated standardization for vECUs. Initiatives based on FMI and AUTOSAR exist but limitations remain in bus communication representation and interoperability among vendor tools. Heterogeneity increases costs and complexity in OEM-supplier collaboration.
- **Scenario:** Supplier delivers vECU in proprietary format; OEM cannot run in own SiL farm; rework/re-creation.
- **Who experiences:** OEMs, Tier-1 suppliers, tool vendors.
- **Root cause:** No single standard covering all vECU levels + bus/network simulation + IP protection + multi-simulator execution; FMI too simple for bus comms; AUTOSAR too complex for non-AUTOSAR.
- **Contributing factors:** Vendor lock-in; IP protection requirements; time pressure.
- **Technical limitations:** Complex data exchange; real-time vs non-real-time platforms.
- **Human skill limitations:** Standardization expertise.
- **Tool limitations:** Vendor-specific containers.
- **Process limitations:** No enforced standard in procurement.
- **Frequency/severity:** Pervasive in multi-party; severity high.
- **Time/cost impact:** Duplicated vECU creation; integration delays.
- **Downstream effects:** Reduced SiL reuse; late integration.
- **Existing solutions:** ProSTEP SmartSE requirements (9 reqs); AUTOSAR vECU; FMI 3.0; ASAM.
- **Why insufficient:** Requirements not fully met; "enormous time pressure"; no short-term roadmap clarity.
- **Potential improvements:** Industry-wide vECU standard with bus interface; procurement mandates.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** Standards governance.
- **Evidence:** SIMEA 2026; ProSTEP SmartSE V4; MDPI vECU eval (no uniform approach across 5 ECUs).
- **Confidence:** High.
- **Unanswered questions:** Which vECU level, bus-communication representation, and IP-protection properties must a single standard guarantee for OEM/supplier exchange, and how complete must it be before proprietary containers can be retired?

---

### 3.3 PIL (Processor-in-the-Loop) Problems

<a id="w3-008" name="w3-008"></a>
#### W3-008 — PIL limitations: unsupported modeling features and tool-specific restrictions
- **Domain:** PIL
- **Lifecycle stage:** Software unit verification
- **Problem:** PIL (and SIL) have significant limitations: no local data stores, no multiword fixed-point signals across boundaries, no continuous sample times at component boundary (top-model), no tunable dialog box parameters, no code coverage for SIL blocks (Tier-2), conditional execution restrictions, sample-time-independent model constraints. PIL block code coverage depends on target connectivity.
- **Scenario:** PIL run fails or silently skips coverage due to unsupported feature; team unaware of gaps.
- **Who experiences:** Developers using Tier-2/AUTOSAR toolchains.
- **Root cause:** Code generation/runtime instrumentation constraints; host-target mismatch.
- **Contributing factors:** Tool-specific feature matrices; poor documentation awareness.
- **Technical limitations:** As listed.
- **Human skill limitations:** Engineers not aware of limitations.
- **Tool limitations:** Embedded Coder, AUTOSAR target.
- **Process limitations:** No tool-limitation checklist in test planning.
- **Frequency/severity:** Frequent in complex models; severity medium.
- **Time/cost impact:** Rework; false coverage claims.
- **Downstream effects:** Compliance evidence gaps.
- **Existing solutions:** Tier-2 documentation; workarounds; different SIL/PIL modes.
- **Why insufficient:** Tool-specific; requires manual adaptation.
- **Potential improvements:** Automated tool-capability checking; standard feature matrix.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** For coverage claims.
- **Evidence:** Tier-2 SIL/PIL limitations doc; AUTOSAR SIL/PIL verification doc.
- **Confidence:** High.
- **Unanswered questions:** For a given model and toolchain, which unsupported PIL/SIL features and silent coverage gaps apply, and how are they detected in test planning before coverage is claimed?

<a id="w3-009" name="w3-009"></a>
#### W3-009 — PIL reveals compiler/processor faults but is slow and hardware-dependent
- **Domain:** PIL
- **Lifecycle stage:** Software unit verification
- **Problem:** PIL validates object code on production target hardware, revealing compiler/processor/architecture faults, but is slower than SIL, hardware-dependent, and harder to parallelize; target connectivity for code coverage varies.
- **Scenario:** PIL campaign takes days on single target; cannot scale for regression.
- **Who experiences:** Developers, test engineers.
- **Root cause:** Physical target dependency; serial execution.
- **Contributing factors:** Limited target boards; probe/debug setup complexity.
- **Technical limitations:** Target throughput; debug probe bandwidth.
- **Human skill limitations:** Target toolchain expertise.
- **Tool limitations:** Target connectivity.
- **Process limitations:** No PIL-in-CI strategy.
- **Frequency/severity:** Common; severity medium.
- **Time/cost impact:** Slow feedback; limited coverage.
- **Downstream effects:** Defects escape to HiL.
- **Existing solutions:** Instruction set simulators; cloud emulation; rapid PIL.
- **Why insufficient:** ISS fidelity gaps; cloud target emulation costly/complex.
- **Potential improvements:** Scalable target farms; ISS validation; cloud PIL.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** For safety-critical object code claims.
- **Evidence:** Tier-2 MIL/SIL/PIL doc (PIL reveals compiler faults); NI HIL fundamentals.
- **Confidence:** High.
- **Unanswered questions:** How many physical targets and what parallelisation are needed to make PIL regression viable at scale, and when is instruction-set/cloud emulation fidelity sufficient instead of the production target?

---

### 3.4 HIL (Hardware-in-the-Loop) Problems

<a id="w3-010" name="w3-010"></a>
#### W3-010 — HIL cost and scalability: expensive, slow, not parallelizable
- **Domain:** HIL
- **Lifecycle stage:** System/integration verification
- **Problem:** Enterprise HIL systems cost ~$50k+ each (up to much more), handle ~100–200 tests/day per bench, cannot parallelize on a single bench; scaling requires ~10x benches/engineers/capital. Conventional system HIL is too expensive, too slow, not scalable; becomes bottleneck in validation.
- **Scenario:** Team needs 10,000 tests; one bench takes ~50 days; cannot add benches fast enough.
- **Who experiences:** Validation managers, test engineers, OEMs/Tier-1s.
- **Root cause:** Physical hardware dependency; capital-intensive; single-DUT-per-bench architecture.
- **Contributing factors:** Long procurement; lab space; maintenance; specialized staff.
- **Technical limitations:** I/O, real-time compute, ECU count per bench.
- **Human skill limitations:** HIL setup expertise; model fidelity.
- **Tool limitations:** Vendor platforms (Tier-2, NI, OPAL-RT).
- **Process limitations:** No shared/scalable resource model; poor scheduling.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Capital ~$50k+/bench; throughput wall; schedule risk.
- **Downstream effects:** Late validation; SOP delays.
- **Existing solutions:** Rapid HIL (IPG); HIL farms (Aliaro, Renault Tier-2 HELIUM); shared scalable platforms (AVL Nexus); cloud-based HIL (research).
- **Why insufficient:** Still hardware-bound; reconfiguration time; cloud HIL latency/cybersecurity/compliance concerns; legacy integration.
- **Potential improvements:** vECU-first filtering; HIL farms with swappable I/O; centralized scheduling (test.guide, PulseMo).
- **Automation feasibility:** Medium-High (scheduling/automation); hardware remains.
- **AI applicability:** Medium — scheduling optimization; predictive maintenance.
- **Human approval:** For safety-critical HIL acceptance.
- **Evidence:** NTQ Europe cost analysis; IPG Rapid HIL; HIL challenges article; AVL Nexus; Aliaro HIL farm; Renault/Tier-2.
- **Confidence:** High.
- **Unanswered questions:** What throughput, cost-per-test, and reconfiguration-time targets justify HIL farms, cloud HIL, or vECU-first filtering for a given programme, and which tests must remain physical?

<a id="w3-011" name="w3-011"></a>
#### W3-011 — HIL setup latency, reconfiguration, and variant explosion
- **Domain:** HIL
- **Lifecycle stage:** Test environment preparation
- **Problem:** HIL test benches need frequent updates to support new hardware/test scenarios/variants; reconfiguration can take weeks; supporting multiple vehicle platforms/incarnations requires version control of the test tool; variant explosion (drive/gearbox/vehicle combos) makes manual env creation unmanageable.
- **Scenario:** New vehicle program requires weeks to reconfigure HIL; test start delayed.
- **Who experiences:** HIL engineers, test managers.
- **Root cause:** Monolithic bench customization; no automated env build; manual signal mapping.
- **Contributing factors:** Lack of variant management; tool fragmentation.
- **Technical limitations:** I/O reconfiguration; model assembly.
- **Human skill limitations:** Specialized HIL engineers.
- **Tool limitations:** Configuration tools; SYNECT/HELIUM.
- **Process limitations:** Manual env creation; no CI for test env.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Weeks per reconfiguration; idle benches.
- **Downstream effects:** Reduced test throughput; capacity planning failures.
- **Existing solutions:** OEM SYNECT data-driven HIL; Renault HELIUM; Tier-2 variant-based automation; Rapid HIL (reconfigure in a day).
- **Why insufficient:** Requires significant upfront investment and toolchain adoption; vendor lock-in.
- **Potential improvements:** Automated env build pipelines; infrastructure-as-code for HIL; variant-aware scheduling.
- **Automation feasibility:** High (with tooling investment).
- **AI applicability:** Medium — config generation.
- **Human approval:** For env acceptance.
- **Evidence:** OEM/Tier-2 case; Renault/Tier-2; Tier-2 variant automation; HIL challenges article.
- **Confidence:** High.
- **Unanswered questions:** How are bench configurations and variants identified, versioned, and reproduced, and what automated environment-build coverage and reconfiguration-time target are required?

<a id="w3-012" name="w3-012"></a>
#### W3-012 — HIL model fidelity: simplified plant models and missing second/third-order effects
- **Domain:** HIL
- **Lifecycle stage:** System verification
- **Problem:** HIL models are only as good as hardware mimicked; capturing second/third-order effects and dynamic behaviors makes models complex and demands powerful simulation hardware; inaccurate/incomplete models lead to misleading test outcomes.
- **Scenario:** HIL passes; vehicle fails due to unmodeled actuator dynamics.
- **Who experiences:** Validation engineers, model engineers.
- **Root cause:** Computational/real-time constraints; model simplification; cost.
- **Contributing factors:** Lack of high-fidelity component data; supplier model quality.
- **Technical limitations:** Real-time execution; I/O bandwidth.
- **Human skill limitations:** Multidisciplinary modeling.
- **Tool limitations:** Real-time simulators.
- **Process limitations:** No model credibility assessment.
- **Frequency/severity:** Pervasive; severity high for safety-critical.
- **Time/cost impact:** False passes; late rework.
- **Downstream effects:** Safety-case gaps; recalls.
- **Existing solutions:** Digital twins; component characterization; road-to-rig; component test benches.
- **Why insufficient:** Requires physical characterization; expensive; time-consuming.
- **Potential improvements:** Automated model calibration from test data; fidelity KPIs; hybrid testing.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium-High — AI for model calibration/surrogate models.
- **Human approval:** Required.
- **Evidence:** HIL challenges article; IPG whitepaper; IPG virtual endurance.
- **Confidence:** High.
- **Unanswered questions:** What model-fidelity KPIs and thresholds for second/third-order effects are required per safety-critical function, and how is supplier model quality assessed?

<a id="w3-013" name="w3-013"></a>
#### W3-013 — HIL sensor/actuator physical constraints and latency/desynchronization
- **Domain:** HIL
- **Lifecycle stage:** System verification
- **Problem:** Sensors, actuators, other hardware have physical/signal constraints; some real-world behavior cannot be fully replicated; even minor latency or signal desynchronization skews results and masks faults. Hardware must coordinate multiple ECUs/protocols avoiding timing mismatches.
- **Scenario:** Timing-sensitive function passes HIL but fails in vehicle due to bus latency differences.
- **Who experiences:** HIL engineers.
- **Root cause:** Lab hardware cannot replicate all physical signal characteristics; real-time latency.
- **Contributing factors:** Incomplete characterization; cost of high-fidelity I/O.
- **Technical limitations:** Signal fidelity; latency; jitter.
- **Human skill limitations:** Expertise to identify and close gaps.
- **Tool limitations:** I/O modules; real-time OS.
- **Process limitations:** No documented "simulation limits" per bench.
- **Frequency/severity:** Common; severity medium-high.
- **Time/cost impact:** Misleading results; engineering time to uncover gaps.
- **Downstream effects:** False confidence; late discovery.
- **Existing solutions:** High-fidelity I/O; characterization; documented limitations.
- **Why insufficient:** Cost; cannot close all gaps.
- **Potential improvements:** Standardized fidelity documentation; gap-tracking per bench.
- **Automation feasibility:** Low-Medium.
- **AI applicability:** Low.
- **Human approval:** Required.
- **Evidence:** HIL challenges article.
- **Confidence:** High.
- **Unanswered questions:** Which physical signal characteristics, latency/jitter bounds, and unreplicable behaviours must be documented per bench, and how are residual fidelity gaps tracked?

<a id="w3-014" name="w3-014"></a>
#### W3-014 — HIL fixture/test-bench verification is itself difficult; "quality of test fixture" unquantified
- **Domain:** HIL
- **Lifecycle stage:** Test infrastructure qualification
- **Problem:** The test and verification of the test fixture becomes more difficult with HIL complexity; making tangible statements about quality/limits of HIL takes time and effort; understanding veracity and limits of HIL is nontrivial. No standardized fixture qualification.
- **Scenario:** HIL reports pass; later found bench wiring fault caused false pass; no fixture-level evidence.
- **Who experiences:** HIL engineers, quality.
- **Root cause:** Fixture complexity; lack of fixture V&V standards; no "golden" fixture data.
- **Contributing factors:** Configuration drift; manual wiring.
- **Technical limitations:** Fixture complexity.
- **Human skill limitations:** Specialized knowledge.
- **Tool limitations:** No fixture test tools.
- **Process limitations:** No fixture qualification gate.
- **Frequency/severity:** Common; severity medium-high.
- **Time/cost impact:** False results; rework.
- **Downstream effects:** Loss of trust; audit findings.
- **Existing solutions:** ASAM XIL; configuration management; golden test data.
- **Why insufficient:** Not standardized; manual.
- **Potential improvements:** Automated fixture health checks; golden data comparison; fixture V&V standard.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium — anomaly detection.
- **Human approval:** Required.
- **Evidence:** HIL challenges article ("veracity and limits of the HIL").
- **Confidence:** Medium-High.
- **Unanswered questions:** What fixture-qualification criteria, golden data, and health-check coverage define a trustworthy bench, and how is configuration drift detected?

<a id="w3-015" name="w3-015"></a>
#### W3-015 — Cloud-based HIL: latency, cybersecurity, compliance, legacy integration
- **Domain:** Cloud HIL
- **Lifecycle stage:** System verification
- **Problem:** Cloud-based HIL offers virtualization/scalability but faces latency constraints for real-time, cybersecurity and regulatory compliance concerns, integration complexity with legacy systems, connectivity dependence.
- **Scenario:** OEM wants cloud HIL for global teams; real-time constraints and compliance block adoption.
- **Who experiences:** IT, validation, security.
- **Root cause:** Real-time requirements vs cloud latency; regulatory mandate for physical testing; legacy.
- **Contributing factors:** Data sovereignty; safety certification.
- **Technical limitations:** Latency; bandwidth; determinism.
- **Human skill limitations:** Cloud + safety expertise.
- **Tool limitations:** Cloud real-time platforms.
- **Process limitations:** Compliance acceptance.
- **Frequency/severity:** Emerging; severity medium.
- **Time/cost impact:** Delayed cloud adoption; continued capital spend.
- **Downstream effects:** Slower scaling.
- **Existing solutions:** Cloud-based HIL research; hybrid edge-cloud.
- **Why insufficient:** Not yet production-ready for safety-critical real-time.
- **Potential improvements:** Edge-real-time + cloud orchestration; compliance frameworks.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required for safety/compliance.
- **Evidence:** SIMEA 2026 (cloud HIL challenges); Tier-2 (regulatory concerns).
- **Confidence:** Medium.
- **Unanswered questions:** What latency, determinism, cybersecurity, and regulatory-acceptance criteria would allow cloud HIL for safety-critical real-time tests, and which tests must remain on hardware/edge?

<a id="w3-016" name="w3-016"></a>
#### W3-016 — HIL test environment management: idle benches, scheduling, utilization
- **Domain:** HIL operations
- **Lifecycle stage:** Test execution management
- **Problem:** HIL labs suffer underutilized/idle benches, fragmented scheduling across teams, manual regression, limited visibility into bench health/availability, repeated config/troubleshooting, increasing operational costs.
- **Scenario:** Benches idle while other teams queue; no centralized scheduling; utilization low.
- **Who experiences:** Lab managers, test engineers.
- **Root cause:** Fragmented tooling; no centralized orchestration; manual scheduling.
- **Contributing factors:** Departmental silos; proprietary tools.
- **Technical limitations:** Heterogeneous benches.
- **Human skill limitations:** Lab ops expertise.
- **Tool limitations:** Scheduling tools (test.guide, PulseMo, SYNECT).
- **Process limitations:** No KPI-driven lab management.
- **Frequency/severity:** Pervasive; severity medium.
- **Time/cost impact:** Wasted capital; delays.
- **Downstream effects:** Reduced throughput.
- **Existing solutions:** test.guide, PulseMo Edge, SYNECT, HELIUM.
- **Why insufficient:** Requires adoption/investment; integration effort.
- **Potential improvements:** Centralized orchestration; utilization KPIs; remote access.
- **Automation feasibility:** High.
- **AI applicability:** Medium — predictive scheduling.
- **Human approval:** For lab policy.
- **Evidence:** PulseMo; test.guide; HIL farm docs.
- **Confidence:** High.
- **Unanswered questions:** What utilisation KPIs and centralised scheduling coverage are needed across heterogeneous benches, and how are idle, queueing, and troubleshooting time measured?

---

### 3.5 Vehicle-Level Validation Problems

<a id="w3-017" name="w3-017"></a>
#### W3-017 — Physical proving-ground testing scope explosion and cost
- **Domain:** Vehicle testing
- **Lifecycle stage:** System/vehicle validation
- **Problem:** **Proving-ground track:** Regulatory tightening (GSR, Euro NCAP, UNECE) increases scope/cost of proving-ground testing for ADAS/ADS; >60 dynamic test case variations per regulation set, doubling if all cases included; physical testing remains indispensable for type approval.
- **Scenario:** ADAS validation requires hundreds of proving-ground runs; budget/time overrun.
- **Who experiences:** Validation engineers, homologation teams.
- **Root cause:** Regulatory expansion; scenario combinatorics; physical test dependency.
- **Contributing factors:** Variant explosion; regional differences.
- **Technical limitations:** Track capacity; weather/season.
- **Human skill limitations:** Test drivers; scenario engineers.
- **Tool limitations:** Track instrumentation.
- **Process limitations:** No systematic scenario reduction methodology.
- **Frequency/severity:** Pervasive for ADAS/ADS; severity high.
- **Time/cost impact:** Weeks of track time; high cost.
- **Downstream effects:** SOP delays; homologation risk.
- **Existing solutions:** Complex scenario construction methodology (ZalaZONE); virtual testing; **Road testing:** real-world data collection.
- **Why insufficient:** Regulators still require physical end testing; virtual results need credibility analysis; standardization of simulation credibility lacking.
- **Potential improvements:** Scenario prioritization; combined complex scenarios; virtual type-approval acceptance.
- **Automation feasibility:** Medium (scenario generation); physical execution remains.
- **AI applicability:** Medium — scenario selection.
- **Human approval:** Regulators.
- **Evidence:** Future Transportation 2025 (GSR, >60 variations); Euro NCAP feature; SAE 2025-01-8052.
- **Confidence:** High.
- **Unanswered questions:** Which proving-ground cases can be credibly virtualised or reduced, and what scenario-reduction and simulation-credibility criteria are accepted in place of physical runs?

<a id="w3-018" name="w3-018"></a>
#### W3-018 — ADAS/ADS scenario coverage and completeness unknown; ODD coverage metrics immature
- **Domain:** ADAS/ADS validation
- **Lifecycle stage:** System/vehicle validation
- **Problem:** Impossible to cover all real-world situations; Euro NCAP "can barely scratch the surface"; scenario-based testing can only cover parameters in ODD spec; many parameters/critical scenarios (fault injection) not in ODD specs; coverage metrics for scenario databases are research-stage; 100% coverage claims need conditions.
- **Scenario:** System passes all Euro NCAP tests but fails in untested real-world edge case; recall.
- **Who experiences:** ADAS/ADS developers, safety engineers.
- **Root cause:** Infinite scenario space; ODD specification limits; lack of standardized scenario validation.
- **Contributing factors:** Data acquisition scale; scenario parameter explosion.
- **Technical limitations:** Computational; data volume.
- **Human skill limitations:** Scenario engineering.
- **Tool limitations:** Scenario databases; coverage tools.
- **Process limitations:** No agreed completeness criterion.
- **Frequency/severity:** Pervasive; severity very high.
- **Time/cost impact:** Unbounded testing effort; residual risk.
- **Downstream effects:** Safety incidents; regulatory pushback.
- **Existing solutions:** Scenario databases; coverage metrics (arXiv 2024); ASAM OpenSCENARIO; critical scenario identification (ACM TOSEM 2024).
- **Why insufficient:** Coverage metrics research-stage; industry lacks joint effort; tools/platforms lacking; critical scenario identification approaches have limitations.
- **Potential improvements:** Standardized ODD coverage criteria; scenario completeness metrics; fault-injection scenario integration.
- **Automation feasibility:** Medium-High (generation); completeness judgement human.
- **AI applicability:** High — scenario generation/mining; risk of hallucinated scenarios.
- **Human approval:** Safety case; regulators.
- **Evidence:** Euro NCAP (Bernal); ACM TOSEM 2024; arXiv coverage metrics; IEEE STV2 whitepaper; SAE 2025-01-8052.
- **Confidence:** High.
- **Unanswered questions:** What ODD coverage/completeness criteria, including fault-injection scenarios outside ODD specifications, are sufficient, and how is residual risk from the uncovered scenario space quantified?

<a id="w3-019" name="w3-019"></a>
#### W3-019 — Simulation nondeterminism/flakiness in ADS testing
- **Domain:** ADAS/ADS simulation
- **Lifecycle stage:** System verification
- **Problem:** 31.3% of benchmark scenarios flaky due to nondeterministic executions in CARLA; test scenarios produce varying outcomes; breaks reproducibility and trust. MetaDrive shows high repeatability, indicating simulator-dependent.
- **Scenario:** Same scenario passes/fails across reruns; CI cannot gate on flaky tests.
- **Who experiences:** ADS developers, CI engineers.
- **Root cause:** Simulator internal nondeterminism (physics, rendering, multi-threading); randomness in events.
- **Contributing factors:** Lack of deterministic execution contracts; floating point; scheduling.
- **Technical limitations:** Simulator architecture.
- **Human skill limitations:** Debugging nondeterminism.
- **Tool limitations:** CARLA vs MetaDrive differences.
- **Process limitations:** No flakiness tracking/quarantine.
- **Frequency/severity:** 31.3% (CARLA) — significant; severity high.
- **Time/cost impact:** Repeated runs; false confidence; wasted compute.
- **Downstream effects:** Unreliable safety evidence.
- **Existing solutions:** Deterministic mode configs; multiple reevaluations; MetaDrive repeatability; DeFT deterministic test extraction.
- **Why insufficient:** Not standardized; simulator-specific; extraction adds effort.
- **Potential improvements:** Determinism standards for simulators; flakiness dashboards; deterministic replay.
- **Automation feasibility:** Medium-High.
- **AI applicability:** Medium — flakiness prediction.
- **Human approval:** For safety evidence.
- **Evidence:** Osikowicz 2026 (31.3% flaky); DeFT ICSE 2026.
- **Confidence:** High.
- **Unanswered questions:** What determinism contract (physics, rendering, threading, scheduling) must a simulator meet for safety evidence, and how are flaky scenarios triaged consistently across simulators?

<a id="w3-020" name="w3-020"></a>
#### W3-020 — Test scenario reuse is unsafe for ADAS/ADS (system-dependent quality)
- **Domain:** ADAS/ADS testing
- **Lifecycle stage:** Regression testing
- **Problem:** Concrete test scenarios are system-dependent; reusing recorded/catalog scenarios for new system versions may not trigger relevant behavior; faulty behavior can stay unrevealed. Naive reuse cannot guarantee test quality; regression testing methodology needs rethinking.
- **Scenario:** Best scenario for version A fails to reveal bug in version B; regression passes falsely.
- **Who experiences:** Test engineers, safety engineers.
- **Root cause:** System behavior changes alter scenario effectiveness; scenario quality not invariant.
- **Contributing factors:** Lack of system-specific scenario generation; reliance on catalogs.
- **Technical limitations:** Scenario space.
- **Human skill limitations:** Scenario quality assessment.
- **Tool limitations:** Scenario management.
- **Process limitations:** Reuse assumed without quality verification.
- **Frequency/severity:** Pervasive in ADS; severity high.
- **Time/cost impact:** False regression confidence; missed defects.
- **Downstream effects:** Safety risk; late discovery.
- **Existing solutions:** System-specific scenario generation; quality metrics; re-evaluation.
- **Why insufficient:** Generation cost; no standard quality metric.
- **Potential improvements:** Automated scenario quality scoring; regeneration triggers on system change.
- **Automation feasibility:** Medium.
- **AI applicability:** High — scenario generation/optimization.
- **Human approval:** For safety regression claims.
- **Evidence:** TUM paper (reusing concrete scenarios generally bad idea).
- **Confidence:** High.
- **Unanswered questions:** How is concrete-scenario quality/effectiveness measured for each new system version, and what triggers regeneration instead of reuse of a catalogued scenario?

<a id="w3-021" name="w3-021"></a>
#### W3-021 — Environmental/EMC/durability validation remains largely physical and slow
- **Domain:** Environmental validation
- **Lifecycle stage:** Vehicle/system validation
- **Problem:** **EMC/EMI:** EMC, climate, durability, vibration testing require physical prototypes, environmental chambers, proving grounds; **Durability:** physical dissection destructive; virtual robust design emerging but not replacing; test-to-pass qualification provides little engineering info; **Chamber/climate:** extreme conditions (-40 to +85°C, etc.) hard to virtualize.
- **Scenario:** **Chamber/climate:** Climate chamber test runs 1000–2500 hours; virtual replication in progress but not validated.
- **Who experiences:** Reliability/robustness engineers, OEMs.
- **Root cause:** Physical phenomena complexity; lack of validated virtual models; regulatory requirements.
- **Contributing factors:** Prototype availability; seasonal/weather dependence.
- **Technical limitations:** Virtual model fidelity; computational.
- **Human skill limitations:** Robustness engineering.
- **Tool limitations:** Virtual robust design tools.
- **Process limitations:** Test-to-pass culture.
- **Frequency/severity:** Pervasive; severity medium-high.
- **Time/cost impact:** Weeks-months; prototype consumption.
- **Downstream effects:** Late defect discovery; SOP risk.
- **Existing solutions:** Virtual robust design (Audi); virtual endurance (IPG); customized env simulation (Tier-2).
- **Why insufficient:** Not yet validated/replacement; regulators require physical.
- **Potential improvements:** Virtual-physical correlation programs; damage-equivalent condensation.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium — report analysis, surrogate models.
- **Human approval:** Required.
- **Evidence:** Audi virtual robust design; IPG virtual endurance; ZVEI robustness handbook; Tier-2 bulletproof validation; UNECE R10 (Regulation No. 10, electromagnetic compatibility, EMC-adjacent approval context): https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R010r4e.pdf
- **Confidence:** High.
- **Unanswered questions:** Which environmental, EMC, and durability cases can be credibly virtualised, and what virtual-physical correlation evidence would regulators accept in place of physical chamber/proving-ground tests?

<a id="w3-022" name="w3-022"></a>
#### W3-022 — Test fleet management and real-world data collection inefficiency
- **Domain:** Vehicle/fleet validation
- **Lifecycle stage:** Vehicle validation
- **Problem:** Managing test fleets, data collection, health monitoring, campaign planning is complex; disruptions detected late; data silos; remote diagnostics/OTA updates needed; efficiency of data collection determines cost/time.
- **Scenario:** Test drive data unusable due to vehicle health issue discovered post-hoc; wasted campaign.
- **Who experiences:** Test fleet managers, developers.
- **Root cause:** Fragmented data management; lack of real-time health monitoring; manual planning.
- **Contributing factors:** Tool fragmentation; connectivity.
- **Technical limitations:** Data volume; bandwidth.
- **Human skill limitations:** Fleet ops expertise.
- **Tool limitations:** Fleet management platforms (CONiX.tfs).
- **Process limitations:** No standardized data pipeline.
- **Frequency/severity:** Common; severity medium.
- **Time/cost impact:** Wasted test miles; delayed feedback.
- **Downstream effects:** Incomplete ODD coverage data.
- **Existing solutions:** Fleet management systems; remote diagnostics; OTA.
- **Why insufficient:** Integration effort; vendor-specific.
- **Potential improvements:** Standardized test data management; real-time health monitoring; cloud analytics.
- **Automation feasibility:** High.
- **AI applicability:** Medium-High — anomaly detection, campaign optimization.
- **Human approval:** For campaign changes.
- **Evidence:** ADT test fleet management; IEEE scenario coverage.
- **Confidence:** Medium-High.
- **Unanswered questions:** What real-time vehicle-health monitoring and standardised data pipeline are required to avoid wasted campaigns, and how is collected-data completeness for ODD coverage judged?

---

### 3.6 Cross-Cutting Testing Problems

<a id="w3-023" name="w3-023"></a>
#### W3-023 — Lack of traceability across MIL–SIL–HIL (horizontal) levels
- **Domain:** Test traceability
- **Lifecycle stage:** V&V across lifecycle
- **Problem:** Traceability is primarily vertical (requirements↔tests) for ISO 26262 compliance but does not systematically extend across MIL/SIL/HIL levels. If a test fails in HIL, no established traceability to determine whether equivalent MIL test functioned. Hinders result comparison, test reuse, fault origin identification.
- **Scenario:** HIL failure; team cannot determine if MIL equivalent passed; manual investigation weeks.
- **Who experiences:** Test managers, quality, safety.
- **Root cause:** Different tools/models/time bases; no common test case identity across levels; vertical-only ALM.
- **Contributing factors:** Tool fragmentation; lack of standard test case format.
- **Technical limitations:** Model differences; time bases; stimulation methods.
- **Human skill limitations:** Traceability engineering.
- **Tool limitations:** ALM/PLM tools; test management.
- **Process limitations:** Compliance focuses on vertical traceability.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Weeks of investigation; reduced reuse.
- **Downstream effects:** Late fault origin; audit gaps.
- **Existing solutions:** ALM tools; ASAM test spec standard (proposed); requirements-to-test mapping.
- **Why insufficient:** Horizontal traceability not standardized; tool-specific.
- **Potential improvements:** Unified cross-level test case identity; standardized test spec format (ASAM); automated result correlation.
- **Automation feasibility:** Medium-High.
- **AI applicability:** Medium — traceability mining.
- **Human approval:** For compliance claims.
- **Evidence:** SIMEA 2026 (lack of traceability MIL-SIL-HIL); ASAM recommendations (test spec standard); Magna SiL article (traceability).
- **Confidence:** High.
- **Unanswered questions:** What common test-case identity/format and cross-level result correlation are required to trace a HIL failure back to its MIL/SIL equivalent?

<a id="w3-024" name="w3-024"></a>
#### W3-024 — Test case specification quality problems
- **Domain:** Test documentation
- **Lifecycle stage:** Test design
- **Problem:** Test case specifications suffer availability/content problems with input artifacts, lack of knowledge, description ambiguity, process/communication/tool issues, weak quality assurance. Producers and consumers differ; faulty specs cause testing to take too long, be too expensive, or detect no defects. High communication effort to clarify ambiguities; incorrectly implemented test cases.
- **Scenario:** Test designer writes spec; tester implements wrong case due to ambiguity; defect missed.
- **Who experiences:** Test designers, testers, OEMs/suppliers.
- **Root cause:** Informal specs; poor input artifact quality; knowledge gaps; no quality gates.
- **Contributing factors:** Time pressure; distributed teams; tool limitations.
- **Technical limitations:** Natural language ambiguity.
- **Human skill limitations:** Test design skills; domain knowledge.
- **Tool limitations:** Test spec tools; ALM.
- **Process limitations:** No spec review/quality criteria; no traceability to requirements.
- **Frequency/severity:** Pervasive (26 internal + 10 external assessed); severity high.
- **Time/cost impact:** Redundant tests; missed defects; clarifications.
- **Downstream effects:** Late defect discovery; compliance gaps.
- **Existing solutions:** Reviews; templates; ISO 29119; machine-readable test specs (Springer 2024 XML schema).
- **Why insufficient:** Manual; inconsistent; tool-specific.
- **Potential improvements:** Machine-readable test spec standard; automated spec quality checks; NLP-based ambiguity detection.
- **Automation feasibility:** Medium-High (NLP).
- **AI applicability:** High — LLM for spec drafting/review; risk of hallucination.
- **Human approval:** Required for safety-relevant specs.
- **Evidence:** Juhnke et al. 2020 (9 challenge categories, 36 assessors); Springer 2024 (machine-readable spec); arXiv test case spec review 2025.
- **Confidence:** High.
- **Unanswered questions:** What test-specification quality criteria, review gates, and machine-readable format are required, and how are ambiguity and input-artifact gaps measured before implementation?

<a id="w3-025" name="w3-025"></a>
#### W3-025 — Compliance documentation burden (ISO 26262/ASPICE) for testing
- **Domain:** Compliance
- **Lifecycle stage:** V&V documentation
- **Problem:** Documenting automated and manual testing efforts for compliance is difficult (20% top testing concern); ISO 26262/ASPICE require extensive evidence (verification plans/specs/logs/reports); 50% find ensuring ISO 26262 requirements challenging and time-consuming; documentation is 2nd most time-consuming activity (41%).
- **Scenario:** Team spends weeks assembling compliance evidence; audit findings due to missing logs.
- **Who experiences:** Quality, safety managers, developers.
- **Root cause:** Standards demand extensive documentation; manual collection; tool fragmentation.
- **Contributing factors:** Late documentation; poor traceability.
- **Technical limitations:** Evidence formats; tool interoperability.
- **Human skill limitations:** Compliance expertise.
- **Tool limitations:** ALM/CM tools.
- **Process limitations:** Documentation as afterthought.
- **Frequency/severity:** Pervasive; severity medium-high.
- **Time/cost impact:** 41% time-consuming; audit risk.
- **Downstream effects:** Release delays; certification delays.
- **Existing solutions:** Automated reporting; SCADE; Tier-2; VectorCAST; tool qualification.
- **Why insufficient:** Still manual gaps; tool qualification costs; hidden costs (Tier-2 whitepaper).
- **Potential improvements:** Automated evidence generation in CI; continuous compliance.
- **Automation feasibility:** High.
- **AI applicability:** Medium-High — report summarization; risk of hallucination in safety evidence.
- **Human approval:** Required for certification.
- **Evidence:** Tier-2 2024 (20% doc concern; 47% V&V most time-consuming; 41% documentation); Tier-2 hidden cost WP; SCADE handbook.
- **Confidence:** High.
- **Unanswered questions:** What automated evidence generation in CI and continuous-compliance coverage are achievable, and how are tool-qualification and hidden compliance costs quantified per programme?

<a id="w3-026" name="w3-026"></a>
#### W3-026 — Incomplete test coverage and time pressure ("not enough time to test more")
- **Domain:** Test coverage
- **Lifecycle stage:** All test levels
- **Problem:** "Testing efforts are not exhaustive — and we do not have time to test more" is top quality concern (24% overall; 44% for 5–10 yrs exp). Testing verifies/vast software complexity; coverage metrics often structural only; requirements coverage gaps; corner cases missed in SDV transition.
- **Scenario:** Release with known untested corner cases; post-SOP defect.
- **Who experiences:** Developers, test managers, quality.
- **Root cause:** Exponential scenario growth; limited time/resources; coverage metrics inadequate.
- **Contributing factors:** Late testing; poor prioritization; tool limitations.
- **Technical limitations:** State space explosion; continuous dynamics.
- **Human skill limitations:** Test design expertise.
- **Tool limitations:** Coverage tools (structural vs requirements).
- **Process limitations:** No coverage gating; no risk-based prioritization.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Defect escape; recalls.
- **Downstream effects:** Safety incidents; warranty.
- **Existing solutions:** Risk-based testing; coverage tools; MBT; AI test generation.
- **Why insufficient:** Coverage ≠ correctness; structural coverage misses requirements; MBT model effort.
- **Potential improvements:** Requirements-based coverage metrics; risk-based prioritization; AI-assisted test generation with human review.
- **Automation feasibility:** Medium-High.
- **AI applicability:** High — test generation; must verify.
- **Human approval:** Required for coverage claims.
- **Evidence:** Tier-2 2024 (24%); IPG whitepaper (corner cases); IEEE scenario coverage.
- **Confidence:** High.
- **Unanswered questions:** What requirements-based coverage and risk-based prioritisation criteria demonstrate sufficient testing beyond structural coverage, given that coverage alone does not prove correctness?

<a id="w3-027" name="w3-027"></a>
#### W3-027 — Invalid test failures and unreliable test infrastructure
- **Domain:** Test execution quality
- **Lifecycle stage:** System testing
- **Problem:** Up to 91% of failed test executions are invalid (non-responding components, faulty sim models, faulty test case impl, misconfigurations); 27–53% of failed executions linked to unreliable test infrastructure (four projects at one company; see DATA_VERIFY.md). Manual triage tedious and costly.
- **Scenario:** CI red; engineer spends days determining failure is infra-related; real defects masked.
- **Who experiences:** Test engineers, CI engineers.
- **Root cause:** Fragile test infra; lack of automated failure classification; environment drift.
- **Contributing factors:** Hardware flakiness; config errors.
- **Technical limitations:** Infra reliability.
- **Human skill limitations:** Triage expertise.
- **Tool limitations:** No automated failure classification.
- **Process limitations:** No quarantine/flakiness policy.
- **Frequency/severity:** Up to 91% invalid failures (four projects at one company; see DATA_VERIFY.md); severity high.
- **Time/cost impact:** Massive wasted effort; delayed feedback.
- **Downstream effects:** Loss of trust in automation; manual fallback.
- **Existing solutions:** Failure classification research; quarantine; retry; infra monitoring.
- **Why insufficient:** Not productized; vendor-specific.
- **Potential improvements:** Automated failure root-cause classification; infra health monitoring; deterministic env.
- **Automation feasibility:** High.
- **AI applicability:** High — ML classification of failure causes.
- **Human approval:** For quarantining tests.
- **Evidence:** ACM ICSE-SEIP 2022 (91% invalid; 27–53% infra; four projects at one company — see DATA_VERIFY.md).
- **Confidence:** High.
- **Unanswered questions:** How are invalid and infrastructure-related failures classified automatically at scale, and what quarantine/retry policy prevents them from masking real defects?

<a id="w3-028" name="w3-028"></a>
#### W3-028 — Regression testing scalability and repeated regression overhead
- **Domain:** Regression testing
- **Lifecycle stage:** All levels
- **Problem:** Regression testing overhead grows with codebase; repeated regression across ECUs/targets/environments; regression testing does not scale efficiently; manual unit testing limited scalability (SRM Tech case: automated framework reduced effort 20%).
- **Scenario:** Every change triggers full regression; days to complete; blocks releases.
- **Who experiences:** Developers, test managers.
- **Root cause:** Test suite growth; lack of impact-based selection; environment constraints.
- **Contributing factors:** Test duplication; no test prioritization.
- **Technical limitations:** Execution time; parallelism.
- **Human skill limitations:** Test architecture.
- **Tool limitations:** Test runners; CI.
- **Process limitations:** No risk-based regression selection.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Days per regression; release delays.
- **Downstream effects:** Reduced change velocity.
- **Existing solutions:** Impact-based test selection; test parallelization; cloud; test.guide.
- **Why insufficient:** Requires test metadata; tooling.
- **Potential improvements:** Change-impact analysis for tests; predictive test selection; cloud parallelization.
- **Automation feasibility:** High.
- **AI applicability:** High — predictive test selection.
- **Human approval:** For skipping tests.
- **Evidence:** SRM Tech case study; Tier-2 (QA cycles long decreasing); industry.
- **Confidence:** High.
- **Unanswered questions:** What change-impact metadata and predictive test-selection accuracy are required to safely reduce regression scope, and how is the risk of skipped tests measured?

<a id="w3-029" name="w3-029"></a>
#### W3-029 — Non-determinism and flaky tests in ML-based automotive systems
- **Domain:** ML testing
- **Lifecycle stage:** Software testing
- **Problem:** ML systems introduce non-determinism, large input spaces, non-explainable code; flaky tests; tolerant oracles needed; test maintenance burden; knowledge sharing gaps.
- **Scenario:** ML-based perception test fails intermittently; team cannot distinguish SUT vs test flakiness.
- **Who experiences:** ML engineers, test engineers.
- **Root cause:** ML non-determinism; tolerance thresholds; large input spaces.
- **Contributing factors:** Lack of ML test practices; explainability gaps.
- **Technical limitations:** Determinism.
- **Human skill limitations:** ML testing expertise.
- **Tool limitations:** Test frameworks.
- **Process limitations:** No ML-specific test strategy.
- **Frequency/severity:** Growing; severity medium-high.
- **Time/cost impact:** Maintenance effort; delayed feedback.
- **Downstream effects:** Coverage gaps; safety concerns.
- **Existing solutions:** Tolerant oracles; forced determinism; test maintenance practices (Chalmers study).
- **Why insufficient:** Emerging; not standardized.
- **Potential improvements:** ML test patterns; deterministic replay; tolerance frameworks.
- **Automation feasibility:** Medium.
- **AI applicability:** High (but self-referential risk).
- **Human approval:** Required.
- **Evidence:** Chalmers ML test maintenance study.
- **Confidence:** Medium-High.
- **Unanswered questions:** What tolerance thresholds, determinism, and oracle criteria distinguish a genuine SUT failure from ML/test flakiness, and how is the resulting test-maintenance burden measured?

<a id="w3-030" name="w3-030"></a>
#### W3-030 — Test data management and artifact versioning across XiL
- **Domain:** Test data management
- **Lifecycle stage:** All test levels
- **Problem:** Test data, models, software, parameters, results must be versioned and correlated across MIL/SIL/HIL/VIL/proving ground; without TDM, reproducibility breaks; large-scale simulation needs cloud data management; ASAM recommends TDM deep dive; traceability of test data not sufficiently considered.
- **Scenario:** Cannot reproduce a 6-month-old HIL result; model/software versions unknown.
- **Who experiences:** All test stakeholders.
- **Root cause:** Fragmented data storage; no unified TDM; tool-specific formats.
- **Contributing factors:** Data volume; IP protection.
- **Technical limitations:** Storage; bandwidth; versioning.
- **Human skill limitations:** Data engineering.
- **Tool limitations:** TDM platforms.
- **Process limitations:** No TDM standard; traceability gaps.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Wasted reruns; audit gaps.
- **Downstream effects:** Non-reproducible results; compliance risk.
- **Existing solutions:** SYNECT; cloud workflow management (IEEE 2025); ASAM TDM recommendations.
- **Why insufficient:** Not standardized; integration effort.
- **Potential improvements:** Standardized TDM; cloud-native; automated provenance.
- **Automation feasibility:** High.
- **AI applicability:** Medium — data mining.
- **Human approval:** For data governance.
- **Evidence:** ASAM recommendations; IEEE 2025 customized data/workflow; OEM/SYNECT.
- **Confidence:** High.
- **Unanswered questions:** What standardised test-data management and provenance (data, model, software, parameter, and result versions) are needed to reproduce results across MIL/SIL/HIL/VIL and proving ground, subject to IP constraints?

<a id="w3-031" name="w3-031"></a>
#### W3-031 — Shift-left adoption incomplete; testing still late
- **Domain:** Process
- **Lifecycle stage:** Development lifecycle
- **Problem:** 15% have no plan to implement shift-left (up 6% YoY); not testing early enough is 2nd top testing concern (24%, up 5%); 33% implemented, 26% in process, 26% aware. Traditional hardware-centric sequential validation too slow; real ECU dependency delays decoupling.
- **Scenario:** Bugs found months before SOP; 4–6 week feedback loops; SOP delays >2 years.
- **Who experiences:** OEMs, suppliers.
- **Root cause:** Cultural resistance; legacy systems; high initial investment; talent shortage; regulatory physical testing mandates.
- **Contributing factors:** Hardware dependency; organizational inertia.
- **Technical limitations:** Tool integration; legacy.
- **Human skill limitations:** Simulation/ML/cloud talent shortage.
- **Tool limitations:** Legacy toolchains.
- **Process limitations:** V-model culture; supplier contracts with uncertainty.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** SOP delays >2 years; 4–6 week feedback.
- **Downstream effects:** Cost overruns; competitive disadvantage.
- **Existing solutions:** Virtual validation; CI/CD; vECU; shift-left strategies.
- **Why insufficient:** Cultural; investment; regulatory; talent.
- **Potential improvements:** Incremental adoption; training; virtual-first pilots.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Organizational change.
- **Evidence:** Tier-2 2024 (shift-left stats); Tier-2 2025; Tier-2 2025 (4–6 weeks; >2 years).
- **Confidence:** High.
- **Unanswered questions:** Which barriers (culture, legacy toolchains, investment, talent shortage, physical-testing mandates) bind shift-left adoption per organisation/programme, and what incremental sequence measurably shortens feedback loops?

<a id="w3-032" name="w3-032"></a>
#### W3-032 — Unit testing informal, weak strategies, poor evidence (ASPICE SWE.4 weakness)
- **Domain:** Unit testing
- **Lifecycle stage:** Software unit verification
- **Problem:** Software unit verification (SWE.4) and integration (SWE.5) practices often perform poorly due to informal execution and lack of well-defined test strategies (no explicit scope, plans, methods); little evidence (specs/logs/reports); heavy reliance on verifier experience; no clear targets/procedures.
- **Scenario:** Unit tests run ad hoc; no coverage evidence; audit findings.
- **Who experiences:** Developers, quality.
- **Root cause:** Standards require but don't prescribe concrete methods; tooling gaps; culture.
- **Contributing factors:** Time pressure; skill gaps.
- **Technical limitations:** Tool support.
- **Human skill limitations:** Test design expertise.
- **Tool limitations:** Unit test frameworks; coverage tools.
- **Process limitations:** No defined unit test strategy.
- **Frequency/severity:** Pervasive; severity medium-high.
- **Time/cost impact:** Rework; compliance risk.
- **Downstream effects:** Late defect discovery.
- **Existing solutions:** Automated unit test frameworks (SRM Tech 20% effort reduction); VectorCAST; GoogleTest; Tessy.
- **Why insufficient:** Adoption; integration; maintenance.
- **Potential improvements:** Standardized unit test strategy templates; automated coverage reporting; CI integration.
- **Automation feasibility:** High.
- **AI applicability:** Medium — test generation.
- **Human approval:** For safety-relevant unit tests.
- **Evidence:** arXiv review 2025; SAST rapid review; SRM Tech case.
- **Confidence:** High.
- **Unanswered questions:** What defined unit/integration test strategy, scope, methods, and coverage evidence are required for consistent SWE.4/SWE.5 execution instead of reliance on individual verifier experience?

<a id="w3-033" name="w3-033"></a>
#### W3-033 — Fault injection: manual, expertise-dependent, incomplete fault models
- **Domain:** Fault injection / robustness
- **Lifecycle stage:** Safety validation
- **Problem:** Fault injection (FI) is strongly recommended by ISO 26262 but standard provides limited guidance on design/implementation/execution; FI often manual and expertise-dependent; standard fault models (bit flips) don't represent timing/software faults; simulation-based FI can't assess real-time properties; random fault injection misses safety-relevant combos; test pattern generation for fault excitation is the bottleneck; FI tools not ready-to-use; no open AUTOSAR FI framework; FI underused in design stage.
- **Scenario:** Safety mechanism claimed effective; FI campaign uses bit flips only; timing faults escape; FMEDA numbers rely on assumed detection.
- **Who experiences:** Safety engineers, V&V engineers.
- **Root cause:** Standard vagueness; lack of AUTOSAR-specific fault models; tool gaps; manual process.
- **Contributing factors:** Domain knowledge not public; timing representation hard.
- **Technical limitations:** Simulation real-time; fault model representativeness.
- **Human skill limitations:** FI expertise; safety analysis.
- **Tool limitations:** FI frameworks (GRINDER); tool qualification.
- **Process limitations:** FI as late verification only.
- **Frequency/severity:** Pervasive for ASIL B+; severity high.
- **Time/cost impact:** Manual effort; incomplete coverage; safety-case gaps.
- **Downstream effects:** Undetected safety gaps; recalls.
- **Existing solutions:** AUTOSAR FI frameworks; formal-assisted fault campaigns; NLP+HIL FI automation; ASFIT.
- **Why insufficient:** Research-stage; not standardized; tool qualification.
- **Potential improvements:** AUTOSAR-specific fault models; automated FI test generation (NLP); formal methods for untestable faults; FI in design stage.
- **Automation feasibility:** Medium-High.
- **AI applicability:** Medium-High — NLP-based fault scenario generation.
- **Human approval:** Required for safety claims.
- **Evidence:** Lancs AUTOSAR FI paper; DVCon formal fault campaign; beefed.ai; PMC NLP+HIL FI; ASFIT MDPI; Koopman 2018.
- **Confidence:** High.
- **Unanswered questions:** What fault models (timing/software/AUTOSAR-specific, beyond bit flips) and coverage criteria credibly represent safety-relevant faults, and how are faults that simulation cannot assess handled in the safety case?

<a id="w3-034" name="w3-034"></a>
#### W3-034 — Safety validation: statistical evidence and testing effort manageability
- **Domain:** Functional safety validation
- **Lifecycle stage:** Safety validation
- **Problem:** Major challenge in ISO 26262 compliance is providing statistical evidence that safety goals won't be violated during operation within reasonable testing effort; safety testing accounts for >50% of cost for safety-critical software; defect inflow profiles show late detection.
- **Scenario:** Safety case requires unmanageable test volume; effort/cost overrun.
- **Who experiences:** Safety managers, OEMs.
- **Root cause:** Combinatorial safety state space; late detection; standards stringent.
- **Contributing factors:** Lack of early defect classification (safety-relevant vs not).
- **Technical limitations:** State space.
- **Human skill limitations:** Safety engineering.
- **Tool limitations:** Safety analysis tools.
- **Process limitations:** Late V&V.
- **Frequency/severity:** Pervasive for ASIL C/D; severity high.
- **Time/cost impact:** >50% of dev cost for safety-critical.
- **Downstream effects:** Release/certification delays.
- **Existing solutions:** Early defect classification; fault injection; MBT; shift-left.
- **Why insufficient:** Not integrated; standards vague.
- **Potential improvements:** Safety-relevant defect triage early; probabilistic safety arguments; virtual safety validation.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium — risk prediction.
- **Human approval:** Required (safety case).
- **Evidence:** Scitepress 2013 (50% cost); ISO 26262 context.
- **Confidence:** Medium-High.
- **Unanswered questions:** What statistical/probabilistic safety argument within a reasonable testing effort demonstrates that safety goals will not be violated, and how early are safety-relevant defects classified?

<a id="w3-035" name="w3-035"></a>
#### W3-035 — Mixed discrete-continuous (hybrid) system testing intractability
- **Domain:** Model-based testing
- **Lifecycle stage:** System verification
- **Problem:** Automotive systems exhibit hybrid (discrete+continuous) behavior; state space explosion makes automated test generation intractable; continuous imprecision requires fuzziness in time/values; test case generation difficult.
- **Scenario:** MBT tool cannot generate tests for hybrid powertrain controller; manual fallback.
- **Who experiences:** Test engineers, modelers.
- **Root cause:** Hybrid state space explosion; numerical precision.
- **Contributing factors:** Lack of hybrid test methods; tool limitations.
- **Technical limitations:** State space; computation.
- **Human skill limitations:** Hybrid systems expertise.
- **Tool limitations:** MBT tools.
- **Process limitations:** No hybrid test strategy.
- **Frequency/severity:** Common in powertrain/chassis; severity medium-high.
- **Time/cost impact:** Manual test creation; coverage gaps.
- **Downstream effects:** Late defects.
- **Existing solutions:** Separate discrete/continuous models; tolerance-based oracles.
- **Why insufficient:** Manual split; not integrated.
- **Potential improvements:** Hybrid-aware test generation; surrogate models.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium-High — surrogate models.
- **Human approval:** Required.
- **Evidence:** TUM hybrid testing paper; MBT review.
- **Confidence:** Medium-High.
- **Unanswered questions:** What tolerance/fuzziness bounds and hybrid test-generation coverage are achievable for discrete-continuous systems, and when must generation fall back to manual testing?

<a id="w3-036" name="w3-036"></a>
#### W3-036 — Test tool interoperability and fragmented toolchain
- **Domain:** Toolchain
- **Lifecycle stage:** All
- **Problem:** Fragmented automotive engineering tools; poor interoperability; manual data transformation; proprietary formats; legacy tool dependencies; gaps between tools; no seamless chain from requirements to integration/testing.
- **Scenario:** Test results cannot flow from HIL tool to ALM; manual re-entry; errors.
- **Who experiences:** All engineers.
- **Root cause:** Vendor silos; proprietary formats; historical tool evolution.
- **Contributing factors:** Standards lag; IP.
- **Technical limitations:** Format heterogeneity.
- **Human skill limitations:** Toolchain expertise.
- **Tool limitations:** Most tools.
- **Process limitations:** No integration architecture.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Manual effort; errors; delays.
- **Downstream effects:** Reduced automation; data silos.
- **Existing solutions:** Standards (ASAM, AUTOSAR, FMI, OSLC); middleware; integrations (SYNECT).
- **Why insufficient:** Partial adoption; vendor resistance.
- **Potential improvements:** Open standards mandates; API-first tooling; data fabric.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium — data transformation.
- **Human approval:** Procurement/governance.
- **Evidence:** Task.md cross-industry; arXiv review; tool docs.
- **Confidence:** High.
- **Unanswered questions:** What open standards, interfaces, and integration architecture are required for a seamless requirements-to-test toolchain, and how is interoperability measured across vendor tools?

<a id="w3-037" name="w3-037"></a>
#### W3-037 — Test prioritization and risk-based testing underdeveloped
- **Domain:** Test strategy
- **Lifecycle stage:** Test planning
- **Problem:** Lack of systematic risk-based test prioritization; test decisions often ad hoc; no unified KPIs for test quality; no consolidated quality indicators across XiL levels.
- **Scenario:** Teams run all tests every cycle; no prioritization; wasted effort.
- **Who experiences:** Test managers.
- **Root cause:** No standard KPIs; lack of data; organizational inertia.
- **Contributing factors:** Immature metrics.
- **Technical limitations:** Measurement.
- **Human skill limitations:** Test management expertise.
- **Tool limitations:** Test management tools.
- **Process limitations:** No KPI framework.
- **Frequency/severity:** Pervasive; severity medium.
- **Time/cost impact:** Inefficient allocation.
- **Downstream effects:** Missed high-risk areas.
- **Existing solutions:** KPI frameworks (PulseMo metrics); risk-based testing research.
- **Why insufficient:** Not standardized.
- **Potential improvements:** Industry-wide test KPI standard; risk-based prioritization.
- **Automation feasibility:** Medium-High.
- **AI applicability:** High — predictive prioritization.
- **Human approval:** For risk acceptance.
- **Evidence:** SIMEA 2026 (lack of unified KPIs); PulseMo metrics.
- **Confidence:** Medium-High.
- **Unanswered questions:** What standardised test-quality KPIs and risk/prioritisation data are required across XiL levels, and how are such KPIs validated before use for risk acceptance?

<a id="w3-038" name="w3-038"></a>
#### W3-038 — Knowledge and skill gaps in testing/validation
- **Domain:** Human skills
- **Lifecycle stage:** All
- **Problem:** Shortage of testing/validation expertise (HIL, simulation, ML, cloud, functional safety, cybersecurity); onboarding time; knowledge silos; single-person expertise; training gaps; communication between software/hardware/system teams.
- **Scenario:** HIL bench down; only one engineer can fix; weeks delay.
- **Who experiences:** All.
- **Root cause:** Rapid tech evolution; education lag; specialization.
- **Contributing factors:** Turnover; silos.
- **Technical limitations:** n/a.
- **Human skill limitations:** As above.
- **Tool limitations:** Complexity.
- **Process limitations:** Poor knowledge transfer.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Delays; quality gaps.
- **Downstream effects:** Automation failures.
- **Existing solutions:** Training; documentation; knowledge bases; AI assistants.
- **Why insufficient:** Slow; not scaled.
- **Potential improvements:** Standardized training; AI-assisted knowledge capture; pair engineering.
- **Automation feasibility:** Low (human).
- **AI applicability:** High — knowledge retrieval; risk of hallucination.
- **Human approval:** Required.
- **Evidence:** Tier-2 (talent shortage); HIL challenges (specialized skill); Tier-2.
- **Confidence:** High.
- **Unanswered questions:** Which testing/validation roles and skills are scarcest per domain, and what training and knowledge-transfer measures measurably reduce onboarding time and single-point-expertise risk?

---

### 3.7 Performance, Robustness and System-Level Validation Problems

<a id="w3-039" name="w3-039"></a>
#### W3-039 — Performance testing of distributed ECU functions under load (timing under load, bus-load/response-time) is late and incomplete
- **Domain:** Performance testing / distributed systems
- **Lifecycle stage:** System/integration verification
- **Problem:** Distributed ECU functions are validated mostly at nominal load; timing under load — end-to-end response time as bus load, gateway queueing, and concurrent function activity rise — is tested late, if at all, so load-dependent latency growth and deadline misses escape (cf. [W3-004](#w3-004), [W3-013](#w3-013)).
- **Scenario:** A function meets its response-time budget on a lightly loaded bench but misses deadlines in the vehicle at high bus load / peak concurrent activity.
- **Who:** System engineers, performance test engineers, Tier-1 integrators, OEM validators.
- **Root cause:** Response-time-under-load budgets are often missing, nominal-only, or not measurable in the test environment; load generation is not part of standard regression.
- **Contributing factors:** Load profiles differ across OEMs and Tier-1s; distributed-clock and scheduling interactions only visible at system level; timing observability limited (cf. [W3-001](#w3-001)).
- **Technical limits:** Real-time execution; bus arbitration and gateway queueing; measurement overhead perturbs the system under test.
- **Human/skill limits:** Performance engineering (timing analysis under load) is a scarce specialism.
- **Tool limits:** CANoe covers simulation/testing of distributed embedded systems and entire networks in SIL and HIL (vendor claim, Tier-2); fidelity of generated load and timing evaluation remains configuration-dependent. TODO(author): programme-specific bus-load/response-time budgets are not asserted here.
- **Process limits:** Nominal-load sign-off; no performance-under-load gate in CI/CT; load cases defined late.
- **Frequency/severity:** Common in distributed/networked functions; severity high for timing-critical and safety-relevant paths.
- **Time/cost impact:** Late defect discovery and retest on scarce benches (cf. [W3-010](#w3-010)); schedule risk near SOP.
- **Downstream effects:** Deadline misses in vehicle; false confidence from unloaded passes; integration rework.
- **Existing solutions:** Network/bus simulation and timing/sequence evaluation in CANoe (vendor claim, Tier-2); HIL timing measurement; analytical response-time methods.
- **Why insufficient:** Tool capability claims do not supply programme load budgets or standard load profiles; fidelity/scalability trade-off remains (cf. [W3-004](#w3-004)); bench load rarely reproduces vehicle peak load.
- **Improvement areas:** Explicit response-time-under-load budgets per function; standard nominal/peak/degraded load profiles; automated load sweeps in CI/CT; timing observability by design.
- **Automation feasibility:** Medium-High (load generation and reporting automatable; budget definition needs expert judgement).
- **AI applicability:** Medium — anomaly detection on timing traces; not usable as safety evidence without verification.
- **Human approval:** Required for timing and safety-relevant performance claims.
- **Evidence:** CANoe product page — development/simulation/testing of distributed systems and entire distributed networks, planning to system testing, SIL/HIL (vendor claim, Tier-2): https://www.vector.com/int/en/products/products-a-z/software/canoe/ ; cross-links [W3-001](#w3-001), [W3-004](#w3-004), [W3-010](#w3-010), [W3-013](#w3-013).
- **Confidence:** Medium.
- **Unanswered questions:** Which bus-load/response-time budgets and load profiles must sign-off cover per programme? TODO(author). How is measurement overhead bounded in performance evidence?

<a id="w3-040" name="w3-040"></a>
#### W3-040 — Stress testing (sustained overload, resource exhaustion behaviour) is rarely specified or gated
- **Domain:** Robustness / stress testing
- **Lifecycle stage:** System verification / robustness validation
- **Problem:** Behaviour under sustained overload and resource exhaustion (CPU/RAM saturation, queue/bus saturation, error floods, diagnostic-request floods) is rarely specified, so graceful degradation versus uncontrolled failure, hang, or restart is undefined and untested until late (cf. [W3-013](#w3-013), [W3-021](#w3-021)).
- **Scenario:** Sustained overload exhausts queues/memory; ECU hangs or resets instead of degrading gracefully; failure only seen in vehicle or fleet.
- **Who:** System/robustness engineers, Tier-1 integrators, OEM validators.
- **Root cause:** Requirements specify nominal and fault behaviour, not sustained-overload degradation; no standard stress profiles or pass criteria.
- **Contributing factors:** Overload sources combine (bus + diagnostic + application load); invalid-failure triage masks genuine stress failures (cf. [W3-027](#w3-027)).
- **Technical limits:** Real-time limits; saturation/nonlinear queueing; distinguishing system stress failure from test-infrastructure failure.
- **Human/skill limits:** Robustness/stress engineering expertise; credible overload modelling.
- **Tool limits:** CANoe supports simulation of error situations early (vendor claim, Tier-2); sustained-overload fidelity and resource-exhaustion observability remain configuration-dependent. TODO(author): sustained-overload durations and limits are not asserted here.
- **Process limits:** No stress gate; overload testing ad hoc/late; degradation mode not in acceptance criteria.
- **Frequency/severity:** Common where overload is possible; severity high when degraded behaviour affects safety or availability (cf. [W3-033](#w3-033)).
- **Time/cost impact:** Late vehicle/fleet discovery; prolonged triage; retest cost.
- **Downstream effects:** Hangs/resets in field; loss of availability; safety-evidence gaps.
- **Existing solutions:** Error-situation simulation in CANoe (vendor claim, Tier-2); software-download under/overvoltage and abort/interruption tests in CANoe.DiVa (vendor claim, Tier-2) as adjacent generated robustness cases; fault injection (cf. [W3-033](#w3-033)) — related but not a substitute for sustained-overload testing.
- **Why insufficient:** Error/abort cases are discrete events, not sustained resource-exhaustion profiles; no standard stress profiles/pass criteria across OEM/Tier-1.
- **Improvement areas:** Specified degradation modes per overload source; sustained-overload profiles with observable resource metrics; stress cases in regression/CI where feasible.
- **Automation feasibility:** Medium (generation/execution automatable; pass criteria and safety judgement human).
- **AI applicability:** Medium — overload-pattern generation and failure classification; verify before safety use.
- **Human approval:** Required for robustness/safety claims.
- **Evidence:** CANoe product page — simulation of error situations early in development (vendor claim, Tier-2): https://www.vector.com/int/en/products/products-a-z/software/canoe/ ; CANoe.DiVa product page — software-download tests incl. under/overvoltage and abort/interruption (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; cross-links [W3-013](#w3-013), [W3-021](#w3-021), [W3-027](#w3-027), [W3-033](#w3-033).
- **Confidence:** Medium.
- **Unanswered questions:** What sustained-overload profiles, durations, and degradation criteria apply per function/programme? TODO(author). How are stress failures distinguished from infrastructure failures at scale?

<a id="w3-041" name="w3-041"></a>
#### W3-041 — Boundary testing (value-limit/edge cases at interfaces, diagnostic boundary values) is under-specified
- **Domain:** Interface / boundary testing
- **Lifecycle stage:** Software unit/integration verification; diagnostic conformance
- **Problem:** Value-limit and edge cases at interfaces (minimum/maximum, just-below/just-above limits, type and scaling boundaries, length limits) and diagnostic boundary values (data types and value limits) are systematically under-tested, so off-by-one, saturation, wrap-around, and out-of-range rejection defects escape (cf. [W3-026](#w3-026), [W3-032](#w3-032)).
- **Scenario:** Nominal values pass; values at/just beyond a limit are accepted, truncated, or wrapped instead of being handled/rejected as specified.
- **Who:** Test engineers, diagnostic engineers, Tier-1/OEM validators.
- **Root cause:** Boundary sets are derived manually, if at all; specifications often omit limit behaviour; coverage metrics reward nominal paths.
- **Contributing factors:** Interface types/scales multiply boundary combinations; diagnostic limits live in descriptions (ODX/CANdela) separated from test design (cf. [W3-044](#w3-044)).
- **Technical limits:** Combinatorial boundary explosion across signals/services; oracle needs exact limit semantics.
- **Human/skill limits:** Systematic boundary-selection expertise.
- **Tool limits:** CANoe.DiVa protocol validation explicitly covers data types and value limits (vendor claim, Tier-2); general interface boundary generation still largely manual/tool-specific. TODO(author): per-interface boundary sets are programme-specific and not asserted here.
- **Process limits:** No mandatory boundary-case checklist/gate; boundary tests defined late.
- **Frequency/severity:** Pervasive; severity medium-high (higher where limits guard safety/security).
- **Time/cost impact:** Late rework; compliance evidence gaps.
- **Downstream effects:** Incorrect acceptance/saturation in vehicle; diagnostic non-conformance (see [W3-044](#w3-044)).
- **Existing solutions:** Generated protocol tests incl. data-types/value-limits checks in CANoe.DiVa (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; equivalence-class/boundary methods in test design.
- **Why insufficient:** Generated checks cover described diagnostic parameters, not all application interfaces; boundary completeness not measured.
- **Improvement areas:** Automatic boundary derivation from interface/diagnostic descriptions; limit-semantics oracles; boundary coverage metric per interface.
- **Automation feasibility:** High for described interfaces; medium for application semantics.
- **AI applicability:** Medium — boundary-set generation from specs; human review of limit semantics.
- **Human approval:** Required for safety/security-relevant limit behaviour.
- **Evidence:** CANoe.DiVa product page — Protocol Validation incl. "Data types and value limits" (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; cross-links [W3-026](#w3-026), [W3-032](#w3-032), [W3-044](#w3-044).
- **Confidence:** Medium-High.
- **Unanswered questions:** Which boundary values (at/below/above each limit) must be evidenced per interface/diagnostic parameter? TODO(author) per programme. How is boundary completeness measured independently of structural coverage?

<a id="w3-042" name="w3-042"></a>
#### W3-042 — Negative testing (invalid requests, rejection at session/security levels) is happy-path biased
- **Domain:** Negative / robustness testing (diagnostics and interfaces)
- **Lifecycle stage:** System verification; diagnostic conformance
- **Problem:** Invalid-request handling — malformed, out-of-sequence, wrong-session or insufficient-security-level requests — is under-tested because test suites favour valid sequences; expected rejection behaviour (negative response, no state change, no side effect) at session and security levels is often unspecified (cf. [W3-032](#w3-032), [W3-033](#w3-033)).
- **Scenario:** ECU accepts a service in a session/security level where it must be rejected, or produces side effects on invalid requests; defect found in audit/vehicle testing.
- **Who:** Diagnostic/system test engineers, Tier-1/OEM validators, security engineers.
- **Root cause:** Negative requirements (must-reject cases with expected response and state invariants) are rarely specified machine-readably; generated tests default to good cases.
- **Contributing factors:** Session/security state dependencies are complex; invalid-state oracles need state models; valid-only regression gives false confidence (cf. [W3-026](#w3-026)).
- **Technical limits:** State-dependent rejection semantics; timing of negative responses; distinguishing reject vs ignore vs accept.
- **Human/skill limits:** Diagnostic state/security expertise.
- **Tool limits:** CANoe.DiVa covers processing of valid and invalid requests and execution or rejection of services at various session and security levels, with good and bad cases per configured test depth (vendor claim, Tier-2); coverage depends on description quality/completeness. TODO(author): programme-specific session/security matrices are not asserted here.
- **Process limits:** No mandatory negative-case quota/matrix; must-reject requirements not traced to tests.
- **Frequency/severity:** Pervasive in diagnostic conformance; severity high (security-relevant acceptance defects).
- **Time/cost impact:** Late conformance/audit failures; rework of diagnostic implementation.
- **Downstream effects:** Security exposure; diagnostic non-conformance; field diagnostic failures (cf. [G4-029](G4_energy_thermal.md#g4-029)).
- **Existing solutions:** Generated valid/invalid protocol tests in CANoe.DiVa incl. session/security-level execution-or-rejection checks (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; manual negative testing.
- **Why insufficient:** Generation quality bounded by diagnostic description and test-depth configuration; application-level negative semantics beyond protocol remain manual.
- **Improvement areas:** Machine-readable must-reject matrices (request x session x security level x expected response/state invariant); generated negative suites in CI; negative-case coverage metric.
- **Automation feasibility:** High where descriptions/state models exist; medium otherwise.
- **AI applicability:** Medium — negative-case generation from specs/descriptions; human-verified oracles required.
- **Human approval:** Required for security/session claims.
- **Evidence:** CANoe.DiVa product page — Protocol Validation: valid/invalid requests; execution or rejection at various session and security levels; good and bad cases (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; cross-links [W3-026](#w3-026), [W3-032](#w3-032), [W3-033](#w3-033), [G4-029](G4_energy_thermal.md#g4-029).
- **Confidence:** Medium-High.
- **Unanswered questions:** What is the complete must-reject matrix per service/session/security level, and how is negative coverage measured? TODO(author) per programme/description version.

<a id="w3-043" name="w3-043"></a>
#### W3-043 — System testing gap: whole-vehicle system-level testing between component and vehicle stages
- **Domain:** System testing
- **Lifecycle stage:** System/vehicle validation (between software integration and vehicle validation)
- **Problem:** There is no scaled, gated whole-vehicle system-testing stage between component/ECU testing and full-vehicle/proving-ground stages: multi-ECU, network, power, environment, and usage interactions are discovered late at vehicle stage, while component/HIL stages cannot reproduce them (cf. [W3-004](#w3-004), [W3-010](#w3-010), [W3-017](#w3-017)).
- **Scenario:** All ECUs pass bench/HIL; whole-vehicle system behaviour (start-up sequences, bus/network interactions, degraded modes) fails only on the vehicle.
- **Who:** System integration/validation engineers, OEM validators, Tier-1s.
- **Root cause:** V-cycle stages are component- and vehicle-centric; system-level environments (restbus-complete vehicle benches, vehicle-ready test objects) are expensive, late, and unstandardized.
- **Contributing factors:** Fidelity/scalability trade-off (cf. [W3-004](#w3-004)); variant explosion; horizontal traceability across test levels weak (cf. [W3-010](#w3-010)).
- **Technical limits:** Whole-vehicle real-time simulation fidelity; environment/power/activity completeness.
- **Human/skill limits:** System architects/testers spanning functions and networks.
- **Tool limits:** CANoe claims coverage from software component to entire real system and entire distributed networks, planning to system testing, in SIL/HIL (vendor claim, Tier-2); a tool capability claim does not close the organizational stage gap (vehicle-ready objects, environments, gates). TODO(author): programme system-test stage definitions vary and are not asserted here.
- **Process limits:** No dedicated system-test entry/exit criteria between component sign-off and vehicle campaign; system defects reclassified as vehicle defects.
- **Frequency/severity:** Pervasive; severity high.
- **Time/cost impact:** Late vehicle-stage discovery; expensive vehicle/proving-ground retest (cf. [W3-017](#w3-017), [W3-021](#w3-021)).
- **Downstream effects:** SOP risk; safety-case gaps; repeated vehicle campaigns.
- **Existing solutions:** Distributed-network SIL/HIL testing in CANoe (vendor claim, Tier-2); HIL benches/farms (cf. [W3-010](#w3-010)); proving-ground/road stages (cf. [W3-017](#w3-017), [W3-022](#w3-022)).
- **Why insufficient:** Bench scale/fidelity and vehicle-stage cost/timing leave the middle uncovered; no standardized system-level test objects or gates.
- **Improvement areas:** Defined system-test stage with entry criteria (vehicle-representative objects/restbus), exit gates, and traceability to component and vehicle tests; system-level regression where virtual.
- **Automation feasibility:** Medium (virtual system benches scalable; physical whole-vehicle execution remains).
- **AI applicability:** Medium — system-scenario generation/reduction; human safety judgement required.
- **Human approval:** Required for system/safety release claims.
- **Evidence:** CANoe product page — "from the software component to the entire real system", entire distributed networks, planning to system testing (vendor claim, Tier-2): https://www.vector.com/int/en/products/products-a-z/software/canoe/ ; cross-links [W3-001](#w3-001), [W3-004](#w3-004), [W3-010](#w3-010), [W3-011](#w3-011), [W3-012](#w3-012), [W3-013](#w3-013), [W3-014](#w3-014), [W3-015](#w3-015), [W3-016](#w3-016), [W3-017](#w3-017), [W3-018](#w3-018), [W3-019](#w3-019), [W3-020](#w3-020), [W3-021](#w3-021), [W3-022](#w3-022), [W4-017](W4_toolchain_standards.md#w4-017), [G4-031](G4_energy_thermal.md#g4-031).
- **Confidence:** Medium.
- **Unanswered questions:** What defines sufficient system-test evidence between component sign-off and vehicle campaign? TODO(author) per programme. Which system interactions must be covered virtually vs physically?

<a id="w3-044" name="w3-044"></a>
#### W3-044 — Diagnostic validation: UDS/OBD conformance from diagnostic descriptions (CANdela/ODX-generated cases)
- **Domain:** Diagnostic validation / conformance testing
- **Lifecycle stage:** ECU diagnostic verification (component to vehicle acceptance)
- **Problem:** UDS/OBD conformance is still largely manual/late despite machine-readable diagnostic descriptions; description-to-implementation divergence, OEM-specific interpretations, and protocol-versus-application scope cause conformance defects that generated tests could catch earlier (cf. [W3-032](#w3-032)).
- **Scenario:** ECU passes functional tests but fails OBD conformance/vehicle acceptance on protocol details (addressing, timing, session/security rejection, value limits).
- **Who:** Diagnostic engineers, Tier-1 developers, OEM validators.
- **Root cause:** Diagnostic descriptions (CANdela/ODX), implementation, and tests are maintained separately; conformance oracles tied to descriptions are not consistently generated.
- **Contributing factors:** OEM-specific templates/interpretations; protocol scope (ISO 14229 UDS, ISO 15765, OBD SAE J1699) vs application scope (DTCs, parameters, sequences) tested by different means.
- **Technical limits:** Description completeness/consistency bounds generation; state-dependent tests need session/security models.
- **Human/skill limits:** Diagnostic specification expertise.
- **Tool limits:** CANdelaStudio authors formal ECU diagnostic specifications with consistency checks and ODX import/export (vendor claim, Tier-2); CANoe.DiVa automatically generates reproducible test cases from CANdela/ODX descriptions covering protocol and application scope (vendor claim, Tier-2). TODO(author): generation coverage for a specific programme/description version must be verified per project — no coverage figure asserted here.
- **Process limits:** Descriptions updated without regenerating tests; conformance gated late (EOL/vehicle acceptance).
- **Frequency/severity:** Pervasive; severity high (regulatory OBD acceptance, after-sales diagnostics).
- **Time/cost impact:** Late rework of diagnostic implementation; repeated conformance runs.
- **Downstream effects:** Failed acceptance tests; field diagnostic/DTC defects (cf. [G4-029](G4_energy_thermal.md#g4-029)).
- **Existing solutions:** CANdelaStudio (diagnostic specification authoring, ODX/AUTOSAR DEXT exchange) and CANoe.DiVa (auto-generated good/bad test cases, protocol validation, OBD tests, requirements mapping) — Tier-2 tool-vendor documentation, vendor claim, Tier-2: https://www.vector.com/en/product/canoediva/ ; https://www.vector.com/int/en/products/products-a-z/software/candelastudio/
- **Why insufficient:** Vendor generation claims do not guarantee description correctness/completeness; OEM-specific extensions and application semantics still need expert review; tool lock-in/format dependence.
- **Improvement areas:** Description-driven conformance in CI from first implementation; description-change to test-regeneration pipelines; traceability description/test/requirement; independent review of generated oracles.
- **Automation feasibility:** High (generation/execution/reporting); medium (oracle correctness judgement).
- **AI applicability:** Medium — vendor AI features claim result analysis/traceability support (vendor claim, Tier-2); human-verified oracles required for conformance claims.
- **Human approval:** Required for conformance/acceptance claims.
- **Evidence:** CANoe.DiVa product page — auto-generated test cases from CANdela/ODX descriptions; UDS/ISO 14229, OBD2/OBDonUDS/ZEVonUDS/WWH-OBD, SAE J1699-3/-5 conformance support; protocol + application scope (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; CANdelaStudio product page — formal diagnostic specifications, consistency checks, ODX import/export, UDS/OBD protocol support (vendor claim, Tier-2): https://www.vector.com/int/en/products/products-a-z/software/candelastudio/ ; cross-links [W3-026](#w3-026), [W3-032](#w3-032), [W3-041](#w3-041), [W3-042](#w3-042), [G4-029](G4_energy_thermal.md#g4-029).
- **Confidence:** Medium-High.
- **Unanswered questions:** What fraction of a programme's conformance obligations is actually generated from its current description version? TODO(author) per programme. How are OEM-specific interpretations kept consistent between description, implementation, and generated oracles?

<a id="w3-045" name="w3-045"></a>
#### W3-045 — Network validation: OEM serial-data validation under high bus load, NM supervision, restbus
- **Domain:** Network validation / serial communication
- **Lifecycle stage:** System/integration verification (network level)
- **Problem:** OEM serial-data validation under high bus load — including network-management (NM) supervision behaviour and restbus (remaining-bus) completeness — is fragmented across single-ECU benches: wake/sleep, supervision/timeout, and degraded-communication behaviour emerge only with representative restbus peers under load (cf. [W3-011](#w3-011), [W3-012](#w3-012), [W3-021](#w3-021)).
- **Scenario:** ECU passes alone on bench; in network under high bus load its NM supervision times out, fails to wake correctly, or degrades incorrectly.
- **Who:** Network/system engineers, Tier-1 integrators, OEM validators.
- **Root cause:** Restbus/NM models incomplete or late; OEM serial-data requirements are programme documents not generally available as testable specs; load + NM cases not gated together.
- **Contributing factors:** Variant/network-configuration explosion (cf. [W3-011](#w3-011)); EMC-adjacent disturbance behaviour is approval context, not network-test evidence (UNECE R10, see Evidence).
- **Technical limits:** Real-time restbus fidelity at high bus load; NM state/timeout interaction with communication scheduling.
- **Human/skill limits:** Network/NM engineering expertise.
- **Tool limits:** CANoe Remaining Bus Simulation is referenced for HIL end-to-end setups (vendor claim, Tier-2) and CANoe offers OEM-specific extensions based on standards with OEM add-ons (vendor claim, Tier-2); fidelity/completeness of restbus + NM supervision remains configuration-dependent.
- **Process limits:** Single-ECU sign-off precedes network validation; NM/load cases late or manual.
- **Frequency/severity:** Common in networked ECUs; severity high for wake/sleep and availability-critical networks.
- **Time/cost impact:** Late network-integration rework; bench/vehicle retest.
- **Downstream effects:** Wake/sleep and availability defects in vehicle; interoperability failures (cf. [G4-032](G4_energy_thermal.md#g4-032)).
- **Existing solutions:** AUTOSAR CAN Network Management specification (CanNm) as standards-defined NM behaviour (AUTOSAR): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf ; CANoe distributed-network/restbus simulation and OEM-specific extensions (vendor claim, Tier-2).
- **Why insufficient:** Standards + tool capabilities do not supply programme serial-data requirements or restbus completeness; high-load NM supervision rarely gated end-to-end.
- **Improvement areas:** Restbus-complete network benches with NM supervision under defined load profiles; serial-data requirements as executable/testable descriptions; network-level gates before vehicle stage (cf. [W3-043](#w3-043)).
- **Automation feasibility:** Medium-High (restbus/load execution automatable; requirement completeness expert judgement).
- **AI applicability:** Medium — network anomaly/timeout analysis; verify before safety use.
- **Human approval:** Required for network/availability claims.
- **Evidence:** AUTOSAR_CP_SWS_CANNetworkManagement (R24-11) — CanNm concept/core functionality/interfaces (standards source): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf ; CANoe product page — distributed networks, OEM-specific extensions (vendor claim, Tier-2): https://www.vector.com/int/en/products/products-a-z/software/canoe/ ; CANoe.DiVa page — CANoe Remaining Bus Simulation in HIL end-to-end setups (vendor claim, Tier-2): https://www.vector.com/en/product/canoediva/ ; UNECE R10 (Regulation No. 10, electromagnetic compatibility — EMC-adjacent approval context only, not a network-validation method): https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R010r4e.pdf ; OEM serial-data validation under high bus load / NM supervision / restbus material — vendor/OEM composite source (labelled vendor claim, Tier-2; specific OEM document TODO(author), not verified here); cross-links [W3-011](#w3-011), [W3-012](#w3-012), [W3-014](#w3-014), [W3-015](#w3-015), [W3-016](#w3-016), [W3-021](#w3-021), [W3-043](#w3-043), [G4-031](G4_energy_thermal.md#g4-031), [G4-032](G4_energy_thermal.md#g4-032).
- **Confidence:** Medium.
- **Unanswered questions:** Which OEM serial-data requirements, load profiles, and NM supervision parameters apply per network/programme? TODO(author). What restbus completeness is sufficient evidence for wake/sleep claims?

<a id="w3-046" name="w3-046"></a>
#### W3-046 — Perception-sensor validation across weather/lighting (adverse-weather degradation per modality: camera/radar/lidar)
- **Domain:** Perception-sensor validation (ADAS/ADS)
- **Lifecycle stage:** System/vehicle validation
- **Problem:** Camera, radar, and lidar performance is validated mainly in clear/nominal weather and lighting; adverse-weather degradation is modality-specific (fog, rain/spray, snow, glare/lighting, dirty sensor surfaces) and rarely gated, while, as the WeatherSafe D2.2 deliverable notes, Euro NCAP tests were not conducted under adverse weather conditions (cf. [W3-017](#w3-017), [W3-018](#w3-018), [W4-017](W4_toolchain_standards.md#w4-017)).
- **Scenario:** Perception passes clear-weather tests but detection degrades in fog/heavy rain/glare (e.g. camera in heavy rain, lidar in fog/spray), causing late/no detection in adverse weather.
- **Who:** ADAS/ADS perception and validation engineers, OEM/Tier-1 validators, regulators/assessment programmes.
- **Root cause:** Weather/lighting parameter space (intensity, droplet/fog characteristics, glare, surface state) is hard to reproduce and specify as tests; sensor-cleanliness and target-reflectivity conditions vary.
- **Contributing factors:** Loss of visibility and loss of grip co-occur; virtual sensor models need validation against lab/open-road tests (cf. [W3-019](#w3-019), [W3-020](#w3-020), [W3-022](#w3-022)).
- **Technical limits:** Controlled rain/fog/spray/glare generation and repeatability; dirty-sensor representativeness; low-contrast/low-reflectivity target definition.
- **Human/skill limits:** Perception/weather-phenomena expertise scarce.
- **Tool limits:** Virtual sensor modelling combined with laboratory and open-road testing is reported as enabler (WeatherSafe final insights); spray-generation comparability and dirty-sensor fixtures remain programme-specific. TODO(author): do not assert per-modality numeric degradation curves beyond sourced scores below.
- **Process limits:** Adverse-weather cases optional/late; ODD weather claims broader than test evidence.
- **Frequency/severity:** Pervasive for ADAS/ADS claims in degraded environments; severity very high.
- **Time/cost impact:** Seasonal/track/lab time; repeated campaigns (cf. [W3-017](#w3-017)).
- **Downstream effects:** Undetected degradation in service; SOTIF/ODD evidence gaps (cf. [W4-017](W4_toolchain_standards.md#w4-017)).
- **Existing solutions:** WeatherSafe project: six representative scenarios (rain, solar glare, road grip among factors); AEB tests in fog/low visibility; spray-system comparisons; virtual sensor modelling + lab/open-road evaluation (project reports/pages, see Evidence).
- **Why insufficient:** Representative scenarios and guidelines are emerging; assessment protocols/standards integration still in development; per-modality evidence is score-level, not universal pass thresholds.
- **Improvement areas:** Modality-specific adverse-weather test matrices (weather x lighting x surface state x target properties, incl. dirty sensors); validated virtual sensor models; ODD-bounded weather claims with matching evidence.
- **Automation feasibility:** Medium (scenario/virtual execution automatable; physical weather generation remains).
- **AI applicability:** Medium — virtual sensor modelling/surrogate weather effects; hallucinated degradation must be validated against physical tests.
- **Human approval:** Required for safety/ODD claims; regulators/assessment programmes for approval-relevant protocols.
- **Evidence:** UTAC WEATHERSAFE (WeatherSafe) project page: https://www.utac.com/weathersafe ; Deliverable D2.2 "Sensors limits under Adverse Weather Conditions" — Table 10 impact scores (1 severe to 3 negligible): fog radar 3/camera 1/lidar 1; heavy rain radar 2/camera 1/lidar 1; spray/splash radar 3/camera 1/lidar 1; lighting effects radar 3/camera 1/lidar 2; radar little affected apart from heavy rain, cameras very affected by precipitation/lighting, lidar strongly affected by rain/fog/snow and requires clean surface: https://www.utac.com/fileadmin/Deliverable_2.2_SensorsVsWeather_V1.0_20260616.pdf ; Deliverable D2.1 "Phenomena characterization" (rain/fog/glare/spray parameters): https://www.utac.com/fileadmin/Deliverable_2.1_Phenomena_characterization_V1.1_20260616.pdf ; WeatherSafe news (Jul 2025: camera heavy-rain detection drop; Apr 2026 final insights: six scenarios, virtual sensor modelling): https://www.utac.com/news/weather-safe-an-innovative-project-to-enhance-automotive-safety-in-adverse-weather-conditions and https://www.utac.com/news/weathersafe-final-insights-on-weather-impact-for-adas-avs ; cross-links [W3-017](#w3-017), [W3-018](#w3-018), [W3-019](#w3-019), [W3-020](#w3-020), [W3-021](#w3-021), [W3-022](#w3-022), [W4-017](W4_toolchain_standards.md#w4-017).
- **Confidence:** Medium-High.
- **Unanswered questions:** What per-modality performance thresholds (detection range/quality vs rain rate, fog/MOR, glare, surface state) should gate ODD weather claims? TODO(author): extract/verify quantitative curves from D2.1/D2.2 deliverables before asserting thresholds. How continuous must weather/lighting coverage be for SOTIF sufficiency (cf. [W4-017](W4_toolchain_standards.md#w4-017))?

---

## 4. Cross-Cutting Themes

1. **Shift-left vs reality gap:** Ambition (33% implemented) vs barriers (culture, investment, talent, regulation); not testing early enough rising.
2. **Fidelity vs scalability trade-off:** Higher fidelity (Level-4 vECU, HIL) = lower scalability; SiL scales but misses hardware effects.
3. **Traceability gap (horizontal):** Vertical traceability for compliance exists; horizontal across XiL levels missing.
4. **Scenario completeness unknown:** No agreed completeness criterion for ADAS/ADS; coverage metrics research-stage.
5. **Invalid failures dominate:** Up to 91% invalid failures; infra reliability is itself a problem.
6. **Cost concentration:** Testing ~50% of dev cost; HIL capital ~$50k+/bench; proving-ground scope explosion.
7. **Standardization lag:** vECU, test spec, TDM, fault models all lack consolidated standards.
8. **Non-determinism:** 31.3% flaky scenarios in CARLA; MIL/SIL/HIL time-base mismatches.
9. **Compliance overhead:** Documentation 41% time-consuming; hidden costs.
10. **Skill gaps:** Talent shortage across simulation, safety, cybersecurity, ML.

---

## 5. Quantitative Evidence Summary

| Metric | Value | Source |
|---|---|---|
| V&V most time-consuming activity | 47% | Tier-2 2024 |
| Testing efforts not exhaustive / no time | 24% (44% for 5–10 yrs) | Tier-2 2024 |
| Struggling to test efficiently (top testing concern) | 26% | Tier-2 2024 |
| Not testing early enough (bugs late) | 24% | Tier-2 2024 |
| Documenting tests for compliance | 20% | Tier-2 2024 |
| QA cycles long | 8% (down from 22%) | Tier-2 2024 |
| ISO 26262 requirements challenging/time-consuming | 50% | Tier-2 2024 (DE) |
| Testing cost share of dev | up to 50% | Boehm/Basili 2001; Jones 2001 |
| Invalid failed test executions | up to 91% | ACM ICSE-SEIP 2022 |
| Failed executions linked to unreliable infra | 27–53% | ACM ICSE-SEIP 2022 |
| HIL bench cost | ~$50k+ (enterprise) | NTQ Europe 2026 |
| HIL throughput | ~100–200 tests/day/bench | NTQ Europe 2026 |
| Integration issues surface pre-SOP | ~6 months | Tier-2 2025 |
| Feedback to dev team (traditional) | 4–6 weeks | Tier-2/Tier-2 2025 |
| SOP delays due to late software errors | >2 years | Tier-2 2025 |
| Flaky scenarios in CARLA | 31.3% | Osikowicz 2026 |
| ADAS test case variations per regulation set | 60+ | Future Transportation 2025 |
| Shift-left implemented | 33% | Tier-2 2024 |
| No plan for shift-left | 15% (up 6%) | Tier-2 2024 |
| Code LoC per vehicle | up to 100M | IPG whitepaper |
| Tata Elxsi testing time reduction via SIL | 10 days → 8 hours | Tier-2 case study |
| SRM Tech unit test effort reduction | 20% | SRM Tech case |
| SiL share of tests (research/pre/series) | 17–23% | Altinger et al. (cited MDPI) |

---

## 6. Standards and Regulatory Context

- **ISO 26262:** strongly recommends fault injection; limited guidance on design/implementation/execution; requires traceability/evidence; testing cost overhead; statistical evidence challenge.
- **ASPICE:** SWE.4/SWE.5 weaknesses (informal execution, poorly defined strategies); process improvement focus.
- **ISO 21448 (SOTIF):** scenario-based safety for intended functionality; completeness challenge.
- **ISO/SAE 21434 / UNECE R155/R156:** cybersecurity validation; testing overhead.
- **UNECE R157/R10, GSR, Euro NCAP:** ADAS/ADS scenario validation; proving-ground scope.
- **AUTOSAR:** Classic/Adaptive; vECU levels; BSW/MCAL; no vECU standard yet.
- **ASAM:** test specification standard recommended; test data management deep dive; OpenSCENARIO/OpenDRIVE.
- **FMI:** co-simulation standard; simpler interface; insufficient for bus comms.
- **MISRA C/C++:** coding standards; static analysis.

---

## 7. Existing Solutions Landscape (and limitations)

- **XiL (MIL/SIL/PIL/HIL/VIL):** layered validation; gaps in traceability/fidelity/standardization.
- **vECU (Levels 0–4):** enables SiL; proprietary formats; fidelity/scalability trade-off.
- **Rapid HIL (IPG):** DUT physical + rest virtual; deploy in weeks; reconfigure in a day.
- **HIL farms (Aliaro, Renault HELIUM, OEM SYNECT):** parallelization; scheduling; variant management.
- **Cloud-based HIL/SIL:** scalability; latency/compliance/legacy barriers.
- **Model-based testing (MBT):** automated generation; model effort; hybrid intractability.
- **Automated unit testing frameworks (SRM Tech, VectorCAST, GoogleTest):** effort reduction; integration effort.
- **Test management (test.guide, SYNECT, PulseMo):** scheduling/utilization; adoption.
- **Scenario-based testing (ASAM OpenSCENARIO, Euro NCAP):** standardization; completeness gaps.
- **Digital twins / virtual robust design (Audi, IPG):** emerging; validation needed.
- **AI-assisted testing (test generation, report analysis, scheduling):** promising; verification/hallucination risks.

---

## 8. Root-Cause Synthesis (5 Whys style)

- **Why is testing the bottleneck?** → Because validation is hardware-dependent, late, manual, and fragmented.
- **Why hardware-dependent?** → Because real-time/physical effects cannot be fully virtualized; vECU standardization lacking.
- **Why late?** → Because V-model culture, supplier uncertainty, real ECU availability, and organizational inertia.
- **Why manual?** → Because test case creation, environment setup, triage, documentation not automated; tool gaps.
- **Why fragmented?** → Because vendor silos, proprietary formats, no end-to-end standards, organizational boundaries.
- **Underlying:** Complexity growth (100M LoC), SDV/OTA, variant explosion, regulatory expansion, talent shortage, cost pressure.

---

## 9. Unanswered Research Questions

1. What is the acceptable model fidelity threshold per ASIL for virtual validation?
2. How to measure scenario completeness/coverage for ADAS/ADS ODDs with agreed criteria?
3. Can a universal vECU standard (FMI 3.0 + bus interface) achieve industry adoption?
4. What is the true cost/benefit of SiL-first vs HiL-first across vehicle programs (quantified)?
5. How to automate failure root-cause classification at scale (infra vs SUT vs test)?
6. How to make simulation deterministic enough for safety evidence?
7. What test KPIs should be standardized across XiL levels?
8. How much of environmental/EMC/durability testing can be credibly virtualized?
9. How to balance AI-generated tests with human safety assurance?
10. What organizational changes enable shift-left in legacy OEMs?

---

## 10. Confidence and Limitations

- Findings based on published sources (2020–2026); some statistics from vendor-sponsored surveys (Tier-2) — treat as indicative, not audited.
- No direct access to OEM internal data; case studies are success stories (selection bias).
- Quantitative values not independently verified; ranges cited as reported.
- Graph/coverage tools not applicable (research subagent); no codebase indexing performed.
- Some sources are marketing content; technical claims cross-checked where possible.

---

## 11. Source Bibliography (selected)

1. Tier-2 Software (2024). *2024 State of Automotive Software Development Report* (with Automotive IQ & Eclipse Foundation). https://propermotors.co.uk/wp-content/uploads/2024/05/report-sa-2024-state-of-automotive-software-development.pdf
2. IPG Automotive (2024/2025). *The Evolution of Testing in Automotive Development – From Validation Bottlenecks to Strategic Enablers* (whitepaper). https://www.ipg-automotive.com/fileadmin/data/consulting_and_services/consulting/Test-Strategy_Whitepaper_EN_final.pdf
3. Tier-2 (2025-04-15). *Shift-Left validation for software-defined vehicles*. https://www.hcltech.com/en-us/trends-and-insights/software-defined-vehicles-new-era-validation-shift-left-strategies
4. Tier-2/MATLAB (2025). *Accelerating Automotive Software Defect Detection via Shift-Left with Virtual ECU Testing*. https://www.mathworks.com/content/dam/mathworks/mathworks-dot-com/company/events/conferences/automotive-conference-india/2025/in-mac-2025-kpit-software-defect-detection.pdf
5. AutoElectronics (2025-04-10). *Automotive Software Validation with Shift-Left and AI-driven Approach*. https://www.autoelectronics.co.kr/article/articleView.asp?idx=6150
6. SIMEA 2026 paper (Blucher). *MIL, SIL and HIL Testing Strategies for Automotive Software*. https://pdf.blucher.com.br/engineeringproceedings/SIMEA2026/PAP79.pdf
7. SAST 2024 rapid review. *A Rapid Review on Advanced Software-in-the-Loop Methods for Automotive Software Verification*. https://doi.org/10.5753/sast.2024.3883
8. MDPI (2024-04-18). *Evaluation of SiL Testing Potential—Shifting from HiL by Identifying Compatible Requirements with vECUs*. https://www.mdpi.com/2624-8921/6/2/44
9. MDPI (2024-08-02). *AUTOSAR-Compatible Level-4 Virtual ECU for the Verification of the Target Binary for Cloud-Native Development*. https://www.mdpi.com/2079-9292/13/18/3704
10. Synopsys (2024). *Accelerating Development of Software Defined Vehicles with Virtual ECUs* (whitepaper). https://www.synopsys.com/content/dam/synopsys/verification/white-papers/virtual-ecu-wp.pdf
11. ProSTEP (SmartSE V4). *PART F VIRTUAL ELECTRONIC CONTROL UNITS*. https://www.prostep.org/fileadmin/prod-pay-download-8c1d/PSI_11_V4_SmartSE_Part_F_VECU.pdf
12. NI (2024/2025). *HIL Testing Fundamentals*; *Software Validation for SDVs*. https://www.ni.com/content/dam/web/pdfs/niconnect/2024/automotive/HIL_Testing_Fundamentals.pdf
13. Automotive Testing Technology International (2025-09-16). *Hardware-in-the-loop: key challenges and considerations*. https://www.automotivetestingtechnologyinternational.com/industry-opinion/hardware-in-the-loop-key-challenges-and-considerations.html
14. IPG Automotive (2025-08-26). *Rapid HIL*. https://www.ipg-automotive.com/company/who-we-are/corporate-news/news/news-detail/rapid-hil-the-next-step-in-modern-vehicle-development
15. AVL. *AVL HiL Nexus*. https://www.avl.com/en/development-speed-and-methodology/avl-hil
16. Tier-2/OEM (case study). *OEM: New Approaches to Variant Management*. https://www.dspace.com/en/pub/home/applicationfields/stories/ford-new-approaches.cfm
17. Tier-2/Renault (case study). *RENAULT: Cumulative Test Power*. https://www.dspace.com/en/pub/home/applicationfields/stories/renault-cumulative-test-power.cfm
18. Tier-2. *Variant-based Automation* use case. https://www.dspace.com/en/pub/home/applicationfields/stories/variant-based-automation.cfm
19. Aliaro (whitepaper). *Leveraging the xMove HIL Platform in a HIL Farm*. https://www.aliaro.com/files/_LeveragingthexMoveHILPlatforminaHILFarm.pdf
20. PulseMo. *Managed HIL Testing & Lab Operations*; *PulseMo Edge*. https://www.pulsemo.com/services/hil-as-a-managed-service ; https://www.pulsemo.com/edge
21. tracetronic. *test.guide*. https://www.tracetronic.com/products/test-guide/
22. NTQ Europe (2026-10-16). *HiL vs SiL: Where Should Automotive Teams Invest First?* https://ntq-europe.com/hil-vs-sil-where-to-invest-first/
23. Magna (2026). *Why Software-in-the-Loop Testing is Only as Strong as the System Around It*. https://www.magna.com/stories/tech-talks/2026/why-software-in-the-loop-testing-is-only-as-strong-as-the-system-around-it
24. Juhnke, K., Tichy, M., Houdek, F. (2020). *Challenges concerning test case specifications in automotive software testing*. Software Quality Journal 29:39–100. https://doi.org/10.1007/s11219-020-09523-0
25. arXiv (2025-12-29). *Test Case Specification Techniques and System Testing Tools in the Automotive Industry: A Review*. https://arxiv.org/html/2512.23780v1
26. Springer (2024-12-16). *Machine-readable specification and intelligent cloud-based execution of logical test cases for automated driving functions*. https://link.springer.com/article/10.1007/s10515-024-00481-6
27. Springer (2020). *Unreliable test infrastructures in automotive testing setups*. ACM ICSE-SEIP 2022. https://dl.acm.org/doi/10.1145/3510457.3513069
28. Osikowicz (2026). *Simulation Nondeterminism and Its Impact on ...* (PDF). https://olek-osikowicz.github.io/assets/pdf/2026/osikowicz2026nondeterminism.pdf
29. DeFT (ICSE 2026). *Maintaining Determinism and Extracting Unit Tests for Autonomous Driving Planning*. https://conf.researchr.org/details/icse-2026/icse-2026-research-track/210/...
30. TUM paper. *Re-Using Concrete Test Scenarios Generally Is a Bad Idea*. https://mediatum.ub.tum.de/doc/1602418/1602418.pdf
31. arXiv (2024-09). *Coverage Metrics for a Scenario Database for the Scenario-Based Assessment of Automated Driving Systems*. https://arxiv.org/html/2409.01139v2
32. ACM TOSEM (2024-04-18). *Industry Practices for Challenging Autonomous Driving Systems with Critical Scenarios*. https://dl.acm.org/doi/10.1145/3640334
33. SAE (2025-03-31). *Advancing Verification and Validation for ADAS and ADS*. https://doi.org/10.4271/2025-01-8052
34. Future Transportation (2025-12-19). *Complex Test Scenarios for Functional Validation Prior to Type Approval*. https://doi.org/10.3390/futuretransp6010001
35. IEEE STV2 whitepaper (2024-10). *Simulation, Testing, Verification, and Validation of Autonomous Driving*. https://sagroups.ieee.org/adwg/wp-content/uploads/sites/661/2024/10/ADWG_STV2_whitepaper.pdf
36. Euro NCAP feature (2024-11-17). ADAS & Autonomous Vehicle International. https://www.autonomousvehicleinternational.com/news/testing/feature-nhtsa-and-euro-ncap-look-to-update-test-procedures-and-technologies.html
37. ADT (2025-04-07). *Efficient Test Fleet Management for ADAS and Autonomous Vehicles*. https://www.adt.media/autonomous-driving-systems/efficient-test-fleet-management-for-adas-and-ad/104389
38. Autonomous Vehicle International (2024-11-29). *Can virtual testing meet robust validation requirements?* https://www.autonomousvehicleinternational.com/features/feature-can-virtual-testing-meet-robust-validation-requirements.html
39. Lancs (Thorsten). *On the Effective Use of Fault Injection for the Assessment of AUTOSAR Safety Mechanisms*. https://ssg.lancs.ac.uk/wp-content/uploads/thorsten-on-the.pdf
40. DVCon (formal-assisted fault campaign). https://dvcon-proceedings.org/wp-content/uploads/formal-assisted-fault-campaign-for-iso26262-certification.pdf
41. PMC/MDPI (2024). *Automating Fault Test Cases Generation and Execution for Automotive Safety Validation via NLP and HIL Simulation*. https://pmc.ncbi.nlm.nih.gov/articles/PMC11125427/
42. MDPI (2020). *ASFIT: AUTOSAR-Based Software Fault Injection Test for Vehicles*. https://www.mdpi.com/2079-9292/9/5/850
43. Koopman (2018). *Practical Experience Report: Automotive Safety Practices vs. Accepted Principles*. https://users.ece.cmu.edu/~koopman/pubs/koopman18_safecomp.pdf
44. Sture (2019). *Fault Injection Testing for Automotive Software*. https://www.stureid.info/wp-content/uploads/2019/11/Fault-Injection-Testing-for-Automotive-Software.pdf
45. beefed.ai. *Fault Injection Techniques for Automotive Safety Testing*. https://beefed.ai/en/fault-injection-techniques-automotive-safety
46. Chalmers (2023). *Test Maintenance for Machine Learning Systems: A Case Study in the Automotive Industry*. https://research.chalmers.se/publication/536373/file/536373_Fulltext.pdf
47. Tier-2. *SIL and PIL Limitations*; *Verify AUTOSAR Code with SIL and PIL*. https://ww2.mathworks.cn/help/ecoder/ug/sil-and-pil-simulation-limitations.html
48. Tier-2 (2014). *MIL, SIL and PIL: A New Paradigm in Model-Based Development*. https://www.mathworks.com/content/dam/mathworks/mathworks-dot-com/solutions/automotive/files/in-expo-2014/mil-sil-pil-a-new-paradigm-in-model-based-development.pdf
49. OEM/SERWTH. *Improving Model-Based Testing in Automotive Software Engineering*. https://www.se-rwth.de/publications/Improving-Model-based-Testing-in-Automotive-Software-Engineering.pdf
50. ACM (2015). *Model-based testing of automotive software: some challenges and solutions*. https://dl.acm.org/doi/10.1145/2744769.2747935
51. arXiv (1303.1006). *Industrial-Strength Model-Based Testing*. https://ar5iv.labs.arxiv.org/html/1303.1006
52. Quviq/Model-Based Testing of AUTOSAR. *Modelling of Autosar Libraries for Large Scale Testing*. https://doi.org/10.4204/eptcs.244.7
53. Tasking (whitepaper). *The hidden cost of ISO 26262 compliance*. https://www.tasking.com/files/content/technical-papers/tasking-whitepaper-the-hidden-cost-of-iso-26262-compliance.pdf
54. Tier-2/SCADE (2022). *Efficient Development of Safe Automotive Software with ISO 26262 and ASPICE using SCADE*. https://ansys.synopsys.com/content/dam/amp/2022/april/webpage-requests/2022-ansys-scade-handbook.pdf
55. Qt. *Navigating Automotive Software Compliance: ASPICE vs. ISO 26262*. https://www.qt.io/software-insights/navigating-automotive-software-compliance-aspice-vs.-iso-26262
56. SRM Tech (2026-01-30). *Automated Unit Testing Framework for Automotive Embedded Software*. https://www.srmtech.com/knowledge-base/case-studies/enhancing-productivity-with-an-automated-unit-testing-framework-for-automotive-embedded-software/
57. Tier-2/Tata Elxsi (case study). *ECU Virtualization for Automated SIL Testing*. https://www.vector.com/en/industries/automotive/magazine/case-study-tata-elxsi-ecu-virtualization-for-automated-sil-testing/
58. Tier-2/Tier-1 (2024). *How to Simulate and Test Heterogeneous AUTOSAR Software Compositions in Simulink*. https://www.mathworks.com/content/dam/mathworks/mathworks-dot-com/company/events/conferences/automotive-conference-stuttgart/2024/emea-mac-2024-continental-autosar-simulation.pdf
59. IEEE (2025-09-30). *Customized Data and Workflow Management for Continuous Development and Testing of Driving Functions*. https://doi.org/10.1109/iavvc61942.2025.11219482
60. AUDI (2026-03-23). *With virtual methods towards the future*. https://www.audi.com/en/articles/with-virtual-methods-towards-the-future-learn-more-about-robust-design-and-ai-at-audi-17878
61. IPG (2026-09-30). *No seasons, no limits: Rethink how vehicles are validated*. https://www.ipg-automotive.com/blog/no-seasons-no-limits-rethink-how-vehicles-are-validated
62. Tier-2 (2025-07-05). *Building bulletproof validation workflows*. https://blogs.sw.siemens.com/electronics-semiconductors/2025/07/05/bulletproof-validation/
63. ZVEI (2013). *Handbook for Robustness Validation of Automotive Electrical/Electronic Modules*. https://www.zvei.org/fileadmin/user_upload/Presse_und_Medien/Publikationen/2013/Oktober/Handbook_for_Robustness_Validation_of_Automotive_Electrical/Robust-Validation-EE-Modules.pdf
64. IEEE (2020). *An Automotive EHPS Software Reliability and Testing*. https://doi.org/10.1109/rams48030.2020.9153725
65. ASAM (2021-12-07). *Recommendations (Test Specification Study)*. https://report.asam.net/recommendations
66. NI (2023-11-02). *Shifting Left: The Evolution of Automotive Validation Test*. https://www.ni.com/en/solutions/transportation/adas-and-autonomous-driving-testing/adas-and-autonomous-driving-validation/shifting-left-the-evolution-of-automotive-validation-test.html
67. AUTOSAR (2020). *Overview of Functional Safety Measures in AUTOSAR* (cited in Lancs paper).
68. Scitepress (2013). *Increasing Efficiency of ISO 26262 V&V by Combining Fault Injection and Mutation Testing with Model based Development*. https://www.scitepress.org/papers/2013/45920/45920.pdf
69. DATE 2011. *Formal Specification and Systematic Model-Driven Testing of Embedded Automotive Systems*. https://past.date-conference.com/proceedings-archive/2011/DATE11/PDFFILES/02.7_5.PDF
70. Tier-2/NI (2025). *Validation of AUTOSAR Software Via Virtual ECU Using MATLAB and Simulink*. https://ww2.mathworks.cn/content/dam/mathworks/mathworks-dot-com/company/events/conferences/automotive-conference-india/2022/validation-of-autosar-software-via-virtual-ecu-using-matlab-and-simulink.pdf
71. FPT Software (2024). *Hitting The Road Faster with Virtual ECU Based On AUTOSAR*. https://fptsoftware.com/resource-center/blogs/hitting-the-road-faster-with-virtual-ecu-based-on-autosar
72. NI STL. *vECU Abstraction Levels*. https://ni.github.io/stl-model-framework-documentation/topic/vecu-abstraction-levels.html
73. Wayve (job posting). *HIL Platform Scalability Engineer*. https://jobsbyculture.com/jobs/wayve/hil-platform-scalability-engineer
74. TUM (2018). *Tests for mixed discrete-continuous systems*. https://mediatum.ub.tum.de/doc/1253910/1253910.pdf
75. SERWTH (2019). *Model-Based Testing of Software-Based System Functions*. https://www.se-rwth.de/publications/Model-Based-Testing-of-Software-Based-System-Functions.pdf

---

## 12. Closing

W3 documents 46 distinct problem records spanning MIL, SIL, PIL, HIL, vehicle-level validation, and cross-cutting test concerns. The dominant pattern: **testing is the last hardware-bound, late, manual, fragmented bottleneck** in automotive software. Shift-left/virtualization offers a path, but gaps in fidelity, traceability, standardization, scenario completeness, and skill remain the binding constraints. Quantitative anchors (47% V&V time, 91% invalid failures, 31.3% flaky scenarios, ~50% dev cost, $50k+/bench HIL) support prioritization but are indicative, not audited.

**End of W3 report.**


---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

