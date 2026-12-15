---
id: part3_ch21_time_cost_productivity
title: "Part III — Chapter 21: Time, Cost, and Productivity Bottlenecks"
type: concept
summary: "This chapter collects the bottlenecks that consume engineering time and budget. Quantities are cited only where sourced; estimates are flagged."
layer: process-tooling
tags: [process/toolchain, process/release]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part III — Chapter 21: Time, Cost, and Productivity Bottlenecks

**Book:** *The State of Automotive Software Engineering*  
**Part:** III — Industry Problem Investigation  
**Chapter:** 21 — Time, Cost, and Productivity Bottlenecks  
**Source workstreams:** W1, W3, W4, W5, G1, G3, G4  

---

## 21.0 Chapter purpose and problem map

This chapter collects the bottlenecks that consume engineering time and budget. Quantities are cited only where sourced; estimates are flagged.

| Group | Problem IDs | Count |
|---|---|---|
| Requirements rework | [W1-012](../W1_requirements_system.md#w1-012) | 1 |
| HIL cost/scalability | [W3-010](../W3_testing_validation.md#w3-010), [W4-018](../W4_toolchain_standards.md#w4-018) | 2 |
| Coverage/time pressure | [W3-026](../W3_testing_validation.md#w3-026) | 1 |
| Regression overhead | [W3-028](../W3_testing_validation.md#w3-028) | 1 |
| Build time | [W4-021](../W4_toolchain_standards.md#w4-021) | 1 |
| Tool licensing/cost | [W4-027](../W4_toolchain_standards.md#w4-027) | 1 |
| Glue work | [W4-028](../W4_toolchain_standards.md#w4-028) | 1 |
| AUTOSAR tool lock-in cost | [W4-004](../W4_toolchain_standards.md#w4-004) | 1 |
| Training/onboarding | [W5-013](../W5_skills_ai.md#w5-013), [W4-022](../W4_toolchain_standards.md#w4-022) | 2 |
| Semiconductor shortage/obsolescence | [G1-005](../G1_semiconductor_hardware.md#g1-005), [G1-008](../G1_semiconductor_hardware.md#g1-008), [G1-009](../G1_semiconductor_hardware.md#g1-009) | 3 |
| Cloud cost/lock-in | [G3-007](../G3_cloud_fleet.md#g3-007), [G3-028](../G3_cloud_fleet.md#g3-028) | 2 |
| Cloud data volume | [G3-003](../G3_cloud_fleet.md#g3-003) | 1 |
| Charging interoperability testing | [G4-032](../G4_energy_thermal.md#g4-032) | 1 |
| Test fleet management | [G3-015](../G3_cloud_fleet.md#g3-015) | 1 |

---

## 21.0A Coverage matrix — Task §8 time and cost sub-items

Best available figure per sub-item, with evidence tier and source. "Absent" means no reliable source was found in the repository records or the web verification for this revision; it does not mean the cost is zero.

| Sub-item | Best available figure | Tier | Source |
|---|---|---|---|
| Requirements clarification | No reliable cycle-duration source found — TODO(author) | absent | Gap; see [W1-012](../W1_requirements_system.md#w1-012) for rework consequences, not clarification duration |
| Architecture review | No reliable cycle-duration source found — TODO(author) | absent | Gap |
| Lead time | 40–50 months from project start to software release (conventional OEMs/Tier-1s); more than 1.5 years from requirements freeze to first integrated release | vendor — Tier-2 consultancy estimate, no n published | Tier-2 consultancy estimate (2025): https://www.mckinsey.com/industries/automotive-and-assembly/our-insights/winning-the-automotive-software-development-race |
| Manual config | Hypothesis: 10–30% of engineering effort on data transformation/reconciliation; ARXML conversion incidents "hours–days" per incident, unquantified | hypothesis | [W4-001](../W4_toolchain_standards.md#w4-001), [W4-002](../W4_toolchain_standards.md#w4-002), [W4-003](../W4_toolchain_standards.md#w4-003) |
| Build time | "Hours per full rebuild" as an anecdotal large-codebase scenario; no typical distribution found | hypothesis | [W4-021](../W4_toolchain_standards.md#w4-021) |
| Integration cycles | More than 20 weeks to stabilise CAN/LIN communication changes; more than 1.5 years from requirements freeze to first integrated release | vendor — Tier-2 consultancy estimate, no n published | Tier-2 consultancy estimate (2025): https://www.mckinsey.com/industries/automotive-and-assembly/our-insights/winning-the-automotive-software-development-race |
| Defect reproduction | Mean 3.0 h, median 0.5 h to reproduce (all root causes combined; n=102 programmers reporting their most recent bug fix; general software, not automotive) | survey-citation | Hirsch & Hofer (2021): https://arxiv.org/abs/2103.12447 |
| Debugging | Modal self-estimate band 20–40% of work time on debugging (144 participants, 47%); field study in four web-application companies (8 developers) informed the questionnaire; non-automotive | survey-citation | Perscheid et al. (2017): https://link.springer.com/article/10.1007/s11219-015-9294-2 |
| Test execution | Up to 91% of failed test executions invalid (four projects, one industry partner); V&V cited as most time-consuming activity by 47% of respondents (2024) and 42% of respondents (2025) — **% of respondents citing, NOT a share of effort** | measured case (91%); survey-citation (vendor survey percentages) | Jordan et al., ICSE-SEIP 2022: https://ieeexplore.ieee.org/document/9793982 , [W3-027](../W3_testing_validation.md#w3-027); Tier-2 vendor survey: https://www.perforce.com/resources/sca/2024-state-automotive-software-development-report , https://eco-cdn.iqpc.com/eco/files/channel_content/posts/report-sca-automotive-report-2025DXhKT4lZrBg90v06z5WIq4gRaiLhb1Xahm8USEDC.pdf |
| HIL utilisation | Single case: bench utilisation increased from 40% to 90% after web-based remote HIL automation | measured case | Liu et al., SAE Technical Paper 2015-01-0171: https://doi.org/10.4271/2015-01-0171 |
| Regression overhead | No measured distribution found; [W3-028](../W3_testing_validation.md#w3-028) scenario is "days per regression"; a single Tier-2 vendor claim of 20% unit-test effort reduction is downgraded as unverified and is not used as an anchor | hypothesis; vendor claim (downgraded) | [W3-028](../W3_testing_validation.md#w3-028); [DATA_VERIFY.md](../DATA_VERIFY.md) |
| Release approval | No reliable source found for software-only release-approval cycle time — TODO(author) | absent | Gap |
| Supplier dependency | No reliable supplier-delay distribution found — TODO(author); qualitative late-integration risk only | absent | Gap |
| Engineering change requests | Overall ECO process time: median 39 days, mean 57.7 days (quartiles 21/71 days); n=50,089 ECOs, single OEM, 2005–2010 | measured case | Sharafi et al., DESIGN 2012: https://www.designsociety.org/publication/31997/determining_the_drivers_for_long_lead_times_of_engineering_change_orders_a_data_mining_approach |
| Rework from late discovery | Requirements-driven rework 35–45% of total rework cost (Capers Jones via [W1-012](../W1_requirements_system.md#w1-012); dated secondary citation — see §21.11); avoidable rework 40–50% of effort; post-delivery fix often 100× the requirements/design cost, about 5:1 for small noncritical systems | cross-industry | [W1-012](../W1_requirements_system.md#w1-012); Boehm & Basili (2001), *IEEE Computer*: https://www.cs.umd.edu/projects/SoftEng/ESEG/papers/82.78.pdf |
| Training/onboarding | Hypothesis scenario: 12–24 months to independently own an ASIL B software component (explicitly no primary data); tool-specific onboarding described as "months to productivity", unquantified | hypothesis | [W5-013](../W5_skills_ai.md#w5-013), [W4-022](../W4_toolchain_standards.md#w4-022) |
| Documentation overhead | 41% cited documentation among the most time-consuming activities and 20% named documenting tests a top testing concern (Tier-2 vendor survey via [W3-025](../W3_testing_validation.md#w3-025)) — **% of respondents citing, NOT 41% of effort** | survey-citation | [W3-025](../W3_testing_validation.md#w3-025); [DATA_VERIFY.md](../DATA_VERIFY.md) |

Honest gaps (no reliable source found; TODO(author)): architecture review cycle, requirements-clarification cycle, software-only release approval cycle, and supplier delay distribution. These rows must not be filled with the lead-time or rework figures above, which measure different things.

---

## 21.1 Requirements-driven rework (W1-012)

- **[W1-012](../W1_requirements_system.md#w1-012) — Requirements-driven rework cost and late defect discovery:** estimated 35–45% of total rework cost (Capers Jones, cross-industry, not automotive-specific; recorded in W1-012 via a secondary citation — see the verification caveat in §21.11).

**Lead-time context (Tier-2 consultancy estimate, no n published):** conventional OEMs and Tier-1s "typically have long cycles that run 40 to 50 months from the beginning of the development project to software release", and "following the requirements freeze, it may take more than 1.5 years to progress from architecture and base software development to the first integrated release" (Tier-2 consultancy estimate, 2025: https://www.mckinsey.com/industries/automotive-and-assembly/our-insights/winning-the-automotive-software-development-race). No sample size or sampling method is published with these figures; treat them as consulting estimates, not measurements.

**Late-discovery cost (cross-industry, pre-CI era):** Boehm & Basili (2001) report that "finding and fixing a software problem after delivery is often 100 times more expensive than finding and fixing it during the requirements and design phase", that the cost-escalation factor for small, noncritical systems is "more like 5:1 than 100:1", and that "current software projects spend about 40 to 50 percent of their effort on avoidable rework" (Boehm & Basili, *IEEE Computer*, 2001: https://www.cs.umd.edu/projects/SoftEng/ESEG/papers/82.78.pdf). These are cross-industry figures from 2001, before continuous integration was routine; the denominators differ from the Capers Jones rework share above, so the two percentages must not be added together.

**Engineering change lead time (measured case):** in a dataset of 50,089 engineering change orders from a single OEM over 2005–2010, overall ECO process time had median 39 days and mean 57.7 days, with a strongly positive skew (Sharafi et al., DESIGN 2012: https://www.designsociety.org/publication/31997/determining_the_drivers_for_long_lead_times_of_engineering_change_orders_a_data_mining_approach). This is a large measured dataset, but it is one OEM and one pre-SDV period; it is not an industry distribution.

**Root cause:** compounding effect of [W1-001](../W1_requirements_system.md#w1-001) (ambiguity), [W1-005](../W1_requirements_system.md#w1-005) (late changes), [W1-006](../W1_requirements_system.md#w1-006) (incomplete specs). Rework cost is largely invisible in project accounting.

---

## 21.2 HIL cost and scalability (W3-010, W4-018, W3-016)

- **[W3-010](../W3_testing_validation.md#w3-010) — HIL cost and scalability:** ~$50k+ per bench; ~100–200 tests/day; cannot parallelise.
- **[W4-018](../W4_toolchain_standards.md#w4-018) — HIL test bench scarcity and scheduling bottlenecks.**
- **[W3-016](../W3_testing_validation.md#w3-016) — HIL test environment management (idle benches, scheduling).**

**Utilisation case (measured case, single project):** in one reported HIL environment for Dynamic Skip Fire feature validation, "test bench utilization was increased from 40% to 90%" after introducing an in-house web-based remote-access/automation interface (Liu et al., SAE Technical Paper 2015-01-0171: https://doi.org/10.4271/2015-01-0171). This is a single-case result, not an industry average utilisation rate.

**Root cause:** HIL benches are capital-intensive and non-virtualisable; scheduling is manual; idle time is wasted.

---

## 21.3 Test coverage and time pressure (W3-026, W3-028)

- **[W3-026](../W3_testing_validation.md#w3-026) — Incomplete test coverage and time pressure.**
- **[W3-027](../W3_testing_validation.md#w3-027) — Invalid test failures and unreliable test infrastructure.**
- **[W3-028](../W3_testing_validation.md#w3-028) — Regression testing scalability and overhead.**

**Survey semantics — read carefully:** in the Tier-2 vendor survey series, 47% (2024, n=600) and 42% (2025, n>650) are the percentages of **respondents citing** verifying/validating software as the most time-consuming activity. The 2025 report states this explicitly: the most time-consuming activity "continued to be verifying and validating software, with 42% of respondents citing this activity as a pain point" (Tier-2 vendor survey: https://www.perforce.com/resources/sca/2024-state-automotive-software-development-report , https://eco-cdn.iqpc.com/eco/files/channel_content/posts/report-sca-automotive-report-2025DXhKT4lZrBg90v06z5WIq4gRaiLhb1Xahm8USEDC.pdf). These figures are **not** a 47%/42% share of engineering effort or time, and must not be quoted as such anywhere in this chapter.

**Invalid failures (measured case, narrow scope):** up to 91% of failed test executions were invalid in four system-testing projects from a single industry partner, with 27–53% of failed executions linked to unreliable test infrastructure in the same scope ([W3-027](../W3_testing_validation.md#w3-027); Jordan et al., ICSE-SEIP 2022). Do not cite 91% as an industry-wide rate.

**Defect reproduction and debugging (general software, non-automotive):** Hirsch & Hofer (2021) asked 102 programmers about their most recent bug fix and report reproduction time of mean 3.0 h / median 0.5 h overall, with fault localisation taking longer than reproduction or fixing (https://arxiv.org/abs/2103.12447). Perscheid et al. (2017) report that the largest group of developer respondents (144 participants, 47%) estimated spending 20–40% of work time debugging; their field study of eight developers in four companies creating web applications informed the questionnaire (https://link.springer.com/article/10.1007/s11219-015-9294-2). Neither study is automotive; both are self-reported and must not be presented as automotive measurements.

**Regression overhead:** no measured distribution was found. The "days per regression" framing in [W3-028](../W3_testing_validation.md#w3-028) is a scenario, not a measurement, and a single Tier-2 vendor claim of reduced unit-test effort in the workstream record is downgraded as unverified ([DATA_VERIFY.md](../DATA_VERIFY.md)).

**Root cause:** test suites grow faster than execution capacity; coverage targets are traded against schedule; regression overhead is not measured.

---

## 21.4 Build and compilation time (W4-021)

- **[W4-021](../W4_toolchain_standards.md#w4-021) — Long build/compilation times for large AUTOSAR codebases.**

Build time remains hypothesis-tier evidence: [W4-021](../W4_toolchain_standards.md#w4-021) describes "hours per build (anecdotal)" for a full rebuild of ECU software and lists typical build times as an unanswered question. No automotive build-time distribution was found for this revision.

**Root cause:** ARXML-generated code volume and toolchain inefficiency; builds are not incremental across tool boundaries.

---

## 21.5 Tool licensing, infrastructure, and cost (W4-027, W4-004, W4-028)

- **[W4-027](../W4_toolchain_standards.md#w4-027) — Tool licensing, infrastructure and cost constraints.**
- **[W4-004](../W4_toolchain_standards.md#w4-004) — AUTOSAR configuration tool lock-in and licensing cost.**
- **[W4-028](../W4_toolchain_standards.md#w4-028) — Manual data transformation via spreadsheets/scripts ("glue work").**

Manual configuration and glue work are hypothesis-tier: [W4-001](../W4_toolchain_standards.md#w4-001) records "10–30% of engineering effort spent on data transformation/reconciliation" explicitly as a hypothesis with no independent quantification, and [W4-027](../W4_toolchain_standards.md#w4-027) records licence costs as unquantified because they are not publicly available.

**Spend forecast context (forecast, not measured spend):** a Tier-2 consultancy study (2022), whose charts are sourced to expert interviews, projects OEM automotive software spend from USD 26 billion in 2021 to USD 59 billion in 2030 under an incumbent approach, versus USD 43 billion in 2030 under a software-defined-vehicle approach (Tier-2 consultancy forecast: https://content.rolandberger.com/hubfs/07_presse/Roland_Berger_Article_Computer_on_Wheels_4_2022.pdf). This is a scenario forecast based on expert interviews; it is not observed spending and must be labelled forecast wherever cited.

**Root cause:** expensive per-seat licences, dongles, on-premise infrastructure; a large share of engineering effort is glue work between tools.

---

## 21.6 Training and onboarding (W5-013, W4-022)

- **[W5-013](../W5_skills_ai.md#w5-013) — Training and onboarding time/cost.**
- **[W4-022](../W4_toolchain_standards.md#w4-022) — Tool onboarding, training time, single-person expertise.**

Onboarding duration is hypothesis-tier: [W5-013](../W5_skills_ai.md#w5-013) gives a scenario of 12–24 months for a new graduate to independently own an ASIL B software component, explicitly labelled "(hypothesis — inferred, no primary data)", and records that no automotive-specific quantification was found. [W4-022](../W4_toolchain_standards.md#w4-022) likewise records "months to productivity; unquantified" for specialised tools.

**Root cause:** tools are vendor-specific and complex; training is informal; new engineers take months to become productive.

---

## 21.7 Semiconductor shortage, obsolescence, and inventory (G1-005, G1-008, G1-009)

- **[G1-005](../G1_semiconductor_hardware.md#g1-005) — Chip shortages caused massive production loss and feature deletion.**
- **[G1-008](../G1_semiconductor_hardware.md#g1-008) — Obsolescence-driven ECU redesign and requalification cost.**
- **[G1-009](../G1_semiconductor_hardware.md#g1-009) — Last-time buy inventory risk and capital tie-up.**

**Root cause:** semiconductor supply volatility and EOL mismatch force last-time buys, inventory capital tie-up, and redesign cost.

---

## 21.8 Cloud cost and data volume (G3-003, G3-007, G3-028, G3-015)

- **[G3-003](../G3_cloud_fleet.md#g3-003) — Connected-vehicle data volume overwhelms cloud pipelines.**
- **[G3-007](../G3_cloud_fleet.md#g3-007) — Cloud cost, egress fees and vendor lock-in.**
- **[G3-028](../G3_cloud_fleet.md#g3-028) — Cost and complexity of connected-vehicle cloud infrastructure at scale.**
- **[G3-015](../G3_cloud_fleet.md#g3-015) — Test fleet management and real-world data collection inefficiency.**

**Root cause:** vehicle data volumes exceed pipeline capacity; cloud egress and storage costs scale nonlinearly; test fleet management is inefficient.

---

## 21.9 Charging interoperability testing cost (G4-032)

- **[G4-032](../G4_energy_thermal.md#g4-032) — Charging interoperability testing coverage.**

**Root cause:** charging interoperability requires testing against many charger variants, a cost that scales with the number of EVSE models and firmware versions.

---

## 21.10 Cross-cutting productivity root causes

1. **Rework is the largest invisible cost** ([W1-012](../W1_requirements_system.md#w1-012)). The cross-industry late-fix multiplier (often 100×, about 5:1 for small noncritical systems; Boehm & Basili 2001) explains why requirements-driven rework dominates even when its exact automotive share is unmeasured.
2. **HIL capacity, not methodology, is the constraint** ([W3-010](../W3_testing_validation.md#w3-010), [W4-018](../W4_toolchain_standards.md#w4-018)). The single-case utilisation improvement from 40% to 90% (SAE 2015-01-0171) shows scheduling/remote-access headroom, not a new industry average.
3. **Glue work is unmeasured** ([W4-028](../W4_toolchain_standards.md#w4-028)). The 10–30% effort figure is an explicit hypothesis ([W4-001](../W4_toolchain_standards.md#w4-001)), not a measurement.
4. **Onboarding is months, not weeks** ([W5-013](../W5_skills_ai.md#w5-013), [W4-022](../W4_toolchain_standards.md#w4-022)). The 12–24 month figure is a labelled hypothesis scenario with no primary data.
5. **Supply-chain volatility converts to program cost** ([G1-005](../G1_semiconductor_hardware.md#g1-005), [G1-008](../G1_semiconductor_hardware.md#g1-008)).
6. **Change lead time is long and skewed:** median 39 days but mean 57.7 days for ECOs in one OEM's 2005–2010 dataset (n=50,089; Sharafi et al., DESIGN 2012) — the mean, not the median, is what a portfolio of changes experiences.
7. **Execution capacity is eroded before testing starts:** invalid failures (up to 91% of failed executions in four projects at one industry partner), plus general-software reproduction/debugging time (mean 3.0 h to reproduce; modal 20–40% of time debugging in non-automotive studies), consume the scarce HIL and engineering hours that coverage targets assume are available.
8. **Forecasts are not measurements:** the USD 59bn vs USD 43bn 2030 software-spend figures are an expert-interview forecast (Tier-2 consultancy, 2022); the 40–50 month lead time is a consultancy estimate with no published n. Neither belongs in a measured-cost total.

---

## 21.11 Evidence limitations

- Cost figures (HIL bench cost, build time) are indicative vendor/industry figures, not audited.
- Rework percentage is cross-industry (Capers Jones), not automotive-specific.
- Cloud cost claims are vendor/trade-group estimates.
- The vendor-survey V&V figures (47% in 2024; 42% in 2025) and the documentation figure (41%) are percentages of respondents citing an activity as most time-consuming. They are **not** shares of effort or time, and quoting them as effort shares anywhere would be a misreading of the published instrument.
- The 40–50 month lead time, the >1.5 year freeze-to-first-integrated-release figure, and the >20 week CAN/LIN stabilisation figure are Tier-2 consultancy estimates published without sample size or method; they are directional benchmarks, not measured distributions.
- The ECO median/mean (39d/57.7d, n=50,089) is a genuine measured dataset but covers a single OEM in 2005–2010, before software-defined-vehicle development models; do not generalise it to current multi-OEM practice.
- Boehm & Basili (2001) and the Capers Jones rework share are cross-industry and predate routine CI/CD. Their denominators differ (share of effort vs share of rework cost) and must not be added. Verification note: the current publisher page for the Capers Jones-derived rework material states that no public study isolates requirements changes as a share of total rework, giving instead a wider 40–50%-of-total-cost anchor for reworking defective requirements/design/code; the 35–45% figure in [W1-012](../W1_requirements_system.md#w1-012) is therefore retained only as a dated secondary citation, not as a verified precise share.
- The 91% invalid-failure figure covers four system-testing projects from one industry partner; its authors' scope is narrower than "the automotive industry".
- The HIL utilisation figure (40%→90%) is a single-project case for one validation environment (SAE 2015-01-0171).
- Reproduction (mean 3.0 h/median 0.5 h) and debugging (20–40% modal band) figures come from general, non-automotive, self-reported programmer studies; automotive reproduction/debugging time on real benches and vehicles is likely different and was not found.
- The USD 59bn vs USD 43bn figures are a 2030 forecast from expert interviews under two scenarios (incumbent vs software-defined-vehicle approach), not observed spend.
- Manual config/glue work (10–30%), build time ("hours"), regression overhead ("days"), and onboarding (12–24 months) have no measured distributions in the repository records; they are hypotheses or scenarios and are labelled as such in §21.0A.
- Architecture review cycle, requirements-clarification cycle, software-only release approval, and supplier delay distribution: no reliable source found — TODO(author). Absence here is an evidence gap, not evidence of zero cost.
- Unverified Tier-2 vendor claims in the workstream records (including single-vendor percentage-improvement case claims) are downgraded to "Tier-2 vendor claim" and are not used as anchors in this chapter; see [DATA_VERIFY.md](../DATA_VERIFY.md).

---

## 21.12 Cross-references

- **Chapter 5 (Requirements):** [part2_ch5_requirements.md](part2_ch5_requirements.md) — requirements-driven rework ([W1-012](../W1_requirements_system.md#w1-012)) and the unmeasured clarification cycle.
- **Chapter 10 (Integration):** [part2_ch10_integration.md](part2_ch10_integration.md) — integration cycles, CAN/LIN stabilisation time, and ECO lead time.
- **Chapter 11 (Testing and Validation):** [part2_ch11_testing_validation.md](part2_ch11_testing_validation.md) — test execution capacity, invalid failures, and reproduction/debugging time.
- **Chapter 17 (Testing and Validation Problems):** [part3_ch17_testing_validation_problems.md](part3_ch17_testing_validation_problems.md) — coverage/time pressure ([W3-026](../W3_testing_validation.md#w3-026)), regression overhead ([W3-028](../W3_testing_validation.md#w3-028)), and HIL cost ([W3-010](../W3_testing_validation.md#w3-010)).
- **Chapter 36 (Root Cause Analysis):** [part6_ch36_root_cause_analysis.md](part6_ch36_root_cause_analysis.md) — cross-cutting root causes in §21.10.
- **Chapter 40 (Consolidated Findings):** [part6_ch40_consolidated_findings.md](part6_ch40_consolidated_findings.md) — consolidated cost/schedule findings, including the scoped 91% invalid-failure figure.
- **Chapter 14 (Technical):** build time ([W4-021](../W4_toolchain_standards.md#w4-021)) and HIL ([W3-010](../W3_testing_validation.md#w3-010)).
- **Chapter 18 (Toolchain):** licensing ([W4-027](../W4_toolchain_standards.md#w4-027)) and glue work ([W4-028](../W4_toolchain_standards.md#w4-028)).
- **Chapter 19 (Human Skills):** onboarding ([W5-013](../W5_skills_ai.md#w5-013)).
- **Chapter 20 (Organisational/Supplier):** supply-chain cost ([G1-005](../G1_semiconductor_hardware.md#g1-005)) and the unmeasured supplier-delay distribution.

---

*End of Chapter 21.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)
