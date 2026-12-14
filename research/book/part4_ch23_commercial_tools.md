---
id: part4_ch23_commercial_tools
title: "Part IV — Existing Industry Solutions — Chapter 23 — Commercial Automotive Tools"
type: concept
summary: "The commercial automotive tool ecosystem is large, mature in its individual domains, and deeply entrenched. It covers every lifecycle stage from requirements."
layer: build-toolchain
tags: [process/toolchain, testing/hil]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part IV — Existing Industry Solutions

## Chapter 23 — Commercial Automotive Tools

### Summary

The commercial automotive tool ecosystem is large, mature in its individual domains, and deeply entrenched. It covers every lifecycle stage from requirements management (Tier-2 DOORS, Tier-2 Polarion, Tier-2 Codebeamer) through model-based design (MATLAB/Simulink), AUTOSAR configuration (DaVinci Developer/Configurator, EB tresos Studio, SystemDesk), network analysis (CANoe, CANalyzer, CANape), HIL and simulation (Tier-2, Tier-2, Tier-2), static analysis and testing (Tier-2, Tier-2, QAC/PRQA, Tessy, VectorCAST), build/CI (Jenkins, GitLab, GitHub Actions, Docker/Kubernetes) and PLM (Teamcenter, Windchill). Individually these tools solve real, hard problems and embody decades of domain expertise. Collectively, however, they form a **fragmented, heterogeneous, poorly interoperable toolchain** ([W4-001](../W4_toolchain_standards.md#w4-001)) in which data moves by manual export/import, scripts, and spreadsheets, with no end-to-end digital thread. The commercial landscape is also characterised by **vendor lock-in and proprietary project formats** ([W4-004](../W4_toolchain_standards.md#w4-004), [W2-005](../W2_autosar_middleware.md#w2-005)), **high per-seat licensing and infrastructure costs** ([W4-027](../W4_toolchain_standards.md#w4-027)), and **steep, vendor-specific learning curves** ([W4-022](../W4_toolchain_standards.md#w4-022), [W5-011](../W5_skills_ai.md#w5-011)). The problems that commercial tools leave unsolved are not usually problems the tools were never designed to solve; they are problems of *integration between* tools, *semantic* consistency across tools, and *evidence* assembly across tools. This chapter catalogues the commercial landscape, its strengths, and its limits, interlinking the problem IDs that originate in or are amplified by commercial tooling.

---

### 23.1 Purpose and scope

This chapter surveys representative commercial tools by category, following the inventory in Task.md §6 and the toolchain analysis in W4. For each category it records: the problem the tool solves, the lifecycle stage it supports, what it does well, its limitations, what remains manual, its dependencies and interoperability, its licensing/infrastructure constraints, its automation/AI opportunities, and the gaps that remain. It does not rate vendors or recommend purchases; it documents the *state* of the commercial ecosystem as an input to Part VI problem consolidation.

### 23.2 The shape of the commercial landscape

The commercial automotive tool market has four structural features that matter more than any individual product:

1. **Domain specialisation.** Each tool optimises a single engineering discipline (requirements, AUTOSAR configuration, HIL). Cross-domain flow is not a first-class concern of any single vendor.
2. **Proprietary data islands.** Project files, configuration databases, and generated artefacts are stored in vendor-specific formats. Even where a neutral format exists (ARXML, ODX, DBC), tool-specific extensions and version skew fragment it ([W4-002](../W4_toolchain_standards.md#w4-002), [W4-005](../W4_toolchain_standards.md#w4-005)).
3. **Concentrated markets.** Classic AUTOSAR BSW configuration is dominated by a small number of vendors (DaVinci, EB tresos, SystemDesk); network analysis by Tier-2; HIL by Tier-2. Concentration drives lock-in ([W4-004](../W4_toolchain_standards.md#w4-004), [W4-027](../W4_toolchain_standards.md#w4-027)).
4. **Compliance-driven procurement.** Tool selection is often driven by safety/compliance checklists and assessor familiarity rather than usability or flow, which entrenches legacy tools ([W4-006](../W4_toolchain_standards.md#w4-006), [W4-020](../W4_toolchain_standards.md#w4-020)).

These features explain why the commercial ecosystem is simultaneously indispensable and a source of friction ([W4-001](../W4_toolchain_standards.md#w4-001), [W4-023](../W4_toolchain_standards.md#w4-023)).

### 23.3 Requirements management and ALM tools

**Representative tools:** Tier-2 Engineering Requirements Management DOORS (DOORS 9 / DOORS Next), Tier-2 Polarion, Tier-2 Codebeamer (Integrity), Jama Connect.

- **Problem solved:** capture, version, review, and trace requirements; manage baselines; support compliance evidence (ISO 26262, ASPICE, ISO/SAE 21434).
- **Lifecycle stage:** requirements engineering through release.
- **Strengths:** mature traceability features; compliance-oriented workflows; long industry tenure; large installed base; integration with PLM/ALM suites.
- **Limitations:** legacy-heavy, steep learning curves, dated UX, heavy administration; onboarding of new engineers is rough ([W4-006](../W4_toolchain_standards.md#w4-006)); APIs for automation are weak; performance degrades on large modules; migration between tools is risky and costly.
- **What remains manual:** requirement authoring quality, ambiguity resolution, link creation/maintenance, impact analysis, evidence assembly.
- **Dependencies:** integration with modelling, test, and safety tools is via importers/exporters; cross-tool links are fragile ([W4-007](../W4_toolchain_standards.md#w4-007)).
- **Interoperability problems:** supplier/OEM toolchain mismatch; each organisation's tailored workflows do not transfer ([W4-023](../W4_toolchain_standards.md#w4-023)).
- **Licensing/infrastructure:** per-seat licensing; server infrastructure; migration cost.
- **Gaps:** no automated quality checking of natural-language requirements; no semantic consistency enforcement; traceability treated as audit artefact rather than engineering aid ([W1-003](../W1_requirements_system.md#w1-003), W4-007).
- **Automation/AI opportunities:** AI-assisted requirements authoring, ambiguity detection, trace link suggestion, RAG-based compliance Q&A ([W5-006](../W5_skills_ai.md#w5-006), [W4-030](../W4_toolchain_standards.md#w4-030)).

### 23.4 Modelling, architecture and simulation tools

**Representative tools:** MATLAB/Simulink (Tier-2), Tier-2 Rhapsody, Enterprise Architect (Sparx), PREEvision (Tier-2), SystemDesk (Tier-2).

- **Problem solved:** model-based design (MIL), system/architecture modelling (SysML/MBSE), AUTOSAR system description, safety analysis, functional architecture.
- **Lifecycle stage:** system engineering, software design, MIL/SIL.
- **Strengths:** strong model-based development culture; code generation from models; extensive block libraries; industry-standard for control design; safety-analysis integration (PREEvision).
- **Limitations:** MBSE adoption is blocked by culture, skills, tooling, and governance gaps ([W1-009](../W1_requirements_system.md#w1-009)); SysML models are often not kept in sync with implementation; Rhapsody/Enterprise Architect require deep expertise; model quality varies; timing analysis remains unsolved ([W1-010](../W1_requirements_system.md#w1-010)).
- **What remains manual:** architecture trade-off analysis, interface governance, timing verification, model-to-code fidelity validation.
- **Dependencies:** integration with AUTOSAR configuration tools, HIL platforms, and code generators.
- **Interoperability problems:** model formats are tool-specific; exchange with ARXML is lossy; MBSE-to-AUTOSAR alignment is manual.
- **Licensing/infrastructure:** high per-seat cost; floating-licence contention; server infrastructure.
- **Gaps:** no automated architecture consistency checking; no certified timing analysis across tools ([W1-008](../W1_requirements_system.md#w1-008), W1-010, [W1-017](../W1_requirements_system.md#w1-017)).
- **Automation/AI opportunities:** AI-based architecture analysis, dependency/change-impact analysis, automated consistency checks ([W5-007](../W5_skills_ai.md#w5-007)).

### 23.5 AUTOSAR configuration tools

**Representative tools:** DaVinci Developer and Configurator (Tier-2), EB tresos Studio (Tier-2), SystemDesk (Tier-2).

- **Problem solved:** Classic AUTOSAR BSW configuration, SWC design, RTE generation, ECU extract processing, variant handling.
- **Lifecycle stage:** software design, configuration, ECU integration.
- **Strengths:** deep AUTOSAR expertise encoded; mature code generation; support for complex BSW stacks; essential for Classic AUTOSAR programmes.
- **Limitations:** lock-in via proprietary project formats; high licence cost; steep learning curves; tool-specific workflows not transferable ([W4-004](../W4_toolchain_standards.md#w4-004), [W2-005](../W2_autosar_middleware.md#w2-005), [W5-011](../W5_skills_ai.md#w5-011)); ARXML round-trip friction ([W2-015](../W2_autosar_middleware.md#w2-015)); support for newer AUTOSAR releases lags.
- **What remains manual:** BSW parameter tuning, variant binding decisions, configuration diff/merge, consistency validation between SWC descriptions and BSW config ([W2-012](../W2_autosar_middleware.md#w2-012), [W4-005](../W4_toolchain_standards.md#w4-005)).
- **Dependencies:** MCAL from silicon vendors; RTE generation depends on ARXML inputs; integration with modelling and test tools.
- **Interoperability problems:** project formats not portable; generated code tied to tool versions; OEM/supplier tool heterogeneity ([W4-023](../W4_toolchain_standards.md#w4-023)).
- **Licensing/infrastructure:** high per-seat cost; training cost; procurement lead times.
- **Gaps:** no vendor-neutral project format; no automated safe merge of configurations; no open-source reference alternative with certification evidence ([W4-025](../W4_toolchain_standards.md#w4-025)).
- **Automation/AI opportunities:** ARXML intelligence, AI-assisted configuration generation/validation, automated refactoring ([W2-001](../W2_autosar_middleware.md#w2-001), W5).

### 23.6 Network analysis and diagnostic tools

**Representative tools:** CANoe, CANalyzer, CANape (Tier-2); plus protocol-specific analysers.

- **Problem solved:** CAN/CAN FD/LIN/FlexRay/Automotive Ethernet traffic analysis, simulation, rest-bus simulation, ECU diagnostics, measurement and calibration.
- **Lifecycle stage:** integration, testing, diagnostics, calibration.
- **Strengths:** de-facto industry standard; deep protocol support; powerful scripting and automation interfaces; extensive hardware interfaces.
- **Limitations:** vendor-specific scripting and expertise; steep learning curve; high cost; tool onboarding takes months ([W4-022](../W4_toolchain_standards.md#w4-022), [W5-011](../W5_skills_ai.md#w5-011)); rest-bus simulation fidelity depends on manual modelling.
- **What remains manual:** network timing verification ([W1-010](../W1_requirements_system.md#w1-010)), scenario definition, test scripting, trace interpretation.
- **Dependencies:** ECU hardware or vECUs; network databases (DBC, ARXML).
- **Interoperability problems:** proprietary script formats; data exchange with other tools via export.
- **Licensing/infrastructure:** per-seat licensing; hardware dongles; bench hardware.
- **Gaps:** no certified end-to-end timing analysis; no automated scenario coverage ([W1-018](../W1_requirements_system.md#w1-018), [W3-018](../W3_testing_validation.md#w3-018)).
- **Automation/AI opportunities:** automated test scripting, AI-assisted trace analysis, network timing verification.

### 23.7 HIL and simulation platforms

**Representative tools:** Tier-2 (SCALEXIO, AUTERA, vECU), Tier-2 (LABCAR, INTECRIO), Tier-2 (Simulink Real-Time), OPAL-RT, NI VeriStand.

- **Problem solved:** hardware-in-the-loop testing, real-time simulation, vECU-based SIL, plant model execution, bench automation.
- **Lifecycle stage:** integration, validation, HIL.
- **Strengths:** high-fidelity real-time simulation; extensive I/O and sensor/actuator interfaces; industry-standard for safety-critical validation; vECU support for shift-left.
- **Limitations:** capital-intensive; benches are scarce and scheduled ([W4-018](../W4_toolchain_standards.md#w4-018)); setup and reconfiguration take weeks ([W3-011](../W3_testing_validation.md#w3-011)); vECU fidelity gaps and integration friction ([W4-019](../W4_toolchain_standards.md#w4-019)); remote/cloud HIL has latency, cyber, and compliance barriers ([W3-015](../W3_testing_validation.md#w3-015)); model fidelity gaps ([W3-012](../W3_testing_validation.md#w3-012)).
- **What remains manual:** bench configuration, plant model development, test scenario authoring, scheduling, evidence aggregation.
- **Dependencies:** plant models, ECU hardware, network databases, test scripts.
- **Interoperability problems:** bench heterogeneity; vECU standardisation gap (FMI vs AUTOSAR) ([W3-007](../W3_testing_validation.md#w3-007)); tool-specific model formats.
- **Licensing/infrastructure:** high capital cost; maintenance contracts; lab space and power.
- **Gaps:** no clear criteria for when vECU evidence is acceptable to regulators (W4-019, CQ-034); no automated HIL scheduling; no fidelity certification.
- **Automation/AI opportunities:** HIL scheduling optimisation, vECU integration automation, AI-assisted model development.

### 23.8 Testing, static analysis and compliance tools

**Representative tools:** Tessy (Razorcat), VectorCAST (Tier-2), Tier-2 (C/C++test, DTP), Tier-2 (TBrun, LDRAunit), QAC/PRQA (Tier-2), Polyspace (Tier-2), GoogleTest/GoogleMock.

- **Problem solved:** unit/component/integration testing, static analysis, MISRA/CERT compliance, coverage (statement/branch/MC/DC), test evidence generation.
- **Lifecycle stage:** development, verification, compliance.
- **Strengths:** deep static-analysis rule sets; coverage measurement; integration with CI; tool-qualification packages for safety-critical use; MISRA compliance reporting.
- **Limitations:** false positives and manual deviation effort ([W4-008](../W4_toolchain_standards.md#w4-008)); undecidable rules require manual review ([W4-010](../W4_toolchain_standards.md#w4-010)); MISRA version churn and migration burden ([W4-009](../W4_toolchain_standards.md#w4-009)); test evidence aggregation across tools is manual ([W4-029](../W4_toolchain_standards.md#w4-029)); generic unit-testing frameworks lack safety evidence ([W3-032](../W3_testing_validation.md#w3-032)).
- **What remains manual:** triage of findings, deviation records, test-case design, evidence assembly, tool qualification.
- **Dependencies:** compilers, build systems, requirements/test management tools.
- **Interoperability problems:** disparate coverage formats; no common test evidence standard.
- **Licensing/infrastructure:** per-seat licensing; qualification costs.
- **Gaps:** no automated false-positive reduction with proven safety validity; no standard evidence format (W4-008, W4-029).
- **Automation/AI opportunities:** ML-assisted false-positive triage, automated evidence aggregation, AI-assisted test-case generation (W5, [W4-030](../W4_toolchain_standards.md#w4-030)).

### 23.9 Build, CI/CD and DevOps tools

**Representative tools:** Jenkins, GitLab CI/CD, GitHub Actions, Docker, Kubernetes, plus embedded-specific (IAR, Tier-2 CI, Tier-2 CI).

- **Problem solved:** build automation, test execution, artefact management, deployment pipelines.
- **Lifecycle stage:** build, verification, release.
- **Strengths:** mature, open, extensible; large ecosystems; containerisation for reproducibility; widely adopted in software industry.
- **Limitations:** generic CI/CD is unsuitable for safety-critical embedded software without bolting on qualification, reproducibility, and traceability ([W4-020](../W4_toolchain_standards.md#w4-020)); long build/compilation times for large AUTOSAR codebases ([W4-021](../W4_toolchain_standards.md#w4-021)); HIL integration in CI is immature; safety-qualified toolchains are costly.
- **What remains manual:** tool qualification evidence, environment reproducibility, HIL-in-the-loop integration, safety-case impact analysis.
- **Dependencies:** cross-compilers, AUTOSAR generators, test tools, HIL benches.
- **Interoperability problems:** embedded toolchains not container-friendly; licence servers; hardware dependencies.
- **Licensing/infrastructure:** runner infrastructure; licence costs; HIL access.
- **Gaps:** no standard for safety-qualified CI/CD; no reference architecture for HIL-in-CI determinism (W4-020, CQ-058).
- **Automation/AI opportunities:** containerised qualified toolchains, HIL-as-a-service in CI, build caching for generated code.

### 23.10 PLM and engineering-data management

**Representative tools:** Tier-2 Teamcenter, Tier-2 Windchill, Dassault ENOVIA.

- **Problem solved:** product data management, versioning, change management, configuration baselines for mechanical/electrical product data.
- **Lifecycle stage:** configuration, release, manufacturing.
- **Strengths:** mature PDM/PLM for mechanical and electrical data; strong version control; change-management workflows; enterprise integration.
- **Limitations:** PLM does not natively understand AUTOSAR engineering semantics (ARXML, ECU configs); the digital thread between PLM and software engineering data is weak or manual ([W4-024](../W4_toolchain_standards.md#w4-024)); parallel versioning systems persist.
- **What remains manual:** synchronisation between PLM baselines and ARXML configurations; software baseline management; engineering-data lineage.
- **Dependencies:** ARXML, ECU configurations, test evidence.
- **Interoperability problems:** semantic mismatch between mechanical PDM and software engineering data; connectors immature.
- **Licensing/infrastructure:** enterprise licensing; integration project cost.
- **Gaps:** no software-aware PLM; no unified engineering data backbone (W4-024, [W4-001](../W4_toolchain_standards.md#w4-001)).
- **Automation/AI opportunities:** automated PLM↔ARXML synchronisation; engineering data graphs.

### 23.11 AI-assisted features in commercial tools

Several commercial vendors now ship AI-assisted features (e.g., requirements copilots, code suggestions, test generation, compliance Q&A). These are discussed in detail in Chapter 26. Their current state: assistive, not certified, and constrained by the same data, trust, and certification barriers as standalone AI tools ([W4-030](../W4_toolchain_standards.md#w4-030), [W5-016](../W5_skills_ai.md#w5-016)–[W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025)). The appendix rows for Polarion Copilot and Codebeamer AI (§23.16) illustrate the two deployment patterns now sold by Tier-2 ALM vendors: bring-your-own-LLM, where the customer supplies a hosted model, endpoint credentials and internet egress (Polarion Copilot, vendor-documented), versus a vendor AI add-on operating inside the ALM workflow under a separate add-on licence (Codebeamer AI, vendor-documented). Both rows rest on vendor claims — requirement/test assistance and, for Codebeamer AI, suitability for regulated industries within a traceability/audit/governance framework — and neither cited vendor page states a certification of AI-generated outputs. The licensing and infrastructure consequences therefore differ (customer-borne model and egress costs and secret management versus add-on procurement), even though the trust barrier is the same. Consistent with Chapter 26 (§26.5 case (b) and §26.10), AI-assisted engineering tools fall outside ISO/PAS 8800:2024's scope for software tools and none is certified for safety-critical use on the current evidence ([W4-030](../W4_toolchain_standards.md#w4-030)). Detailed assessment is deferred to Chapter 26; the §23.16 rows are pointers to vendor documentation, not evaluations.

### 23.12 What commercial tooling does well

- Deep domain expertise encoded in mature products.
- Safety/compliance support (traceability, coverage, tool qualification) that is hard to replicate.
- Industry-standard status (Tier-2, Tier-2, Tier-2) that enables supplier/OEM common ground.
- Extensive hardware interfaces and protocol support.
- Long-term support and training ecosystems.

### 23.13 What commercial tooling does not solve

Mapping the limitations above to problem IDs:

- **Fragmentation and interoperability:** [W4-001](../W4_toolchain_standards.md#w4-001), [W4-002](../W4_toolchain_standards.md#w4-002), [W4-005](../W4_toolchain_standards.md#w4-005), [W4-023](../W4_toolchain_standards.md#w4-023), [W4-024](../W4_toolchain_standards.md#w4-024), [W4-028](../W4_toolchain_standards.md#w4-028).
- **Lock-in and cost:** [W4-004](../W4_toolchain_standards.md#w4-004), [W4-027](../W4_toolchain_standards.md#w4-027), [W2-005](../W2_autosar_middleware.md#w2-005), [W5-011](../W5_skills_ai.md#w5-011).
- **Requirements and traceability:** [W4-006](../W4_toolchain_standards.md#w4-006), [W4-007](../W4_toolchain_standards.md#w4-007), [W1-001](../W1_requirements_system.md#w1-001), [W1-003](../W1_requirements_system.md#w1-003), [W1-007](../W1_requirements_system.md#w1-007).
- **AUTOSAR configuration:** [W2-001](../W2_autosar_middleware.md#w2-001), [W2-012](../W2_autosar_middleware.md#w2-012), [W2-015](../W2_autosar_middleware.md#w2-015), [W4-003](../W4_toolchain_standards.md#w4-003), W4-005.
- **Static analysis and compliance:** [W4-008](../W4_toolchain_standards.md#w4-008), [W4-009](../W4_toolchain_standards.md#w4-009), [W4-010](../W4_toolchain_standards.md#w4-010), [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W4-016](../W4_toolchain_standards.md#w4-016), [W4-026](../W4_toolchain_standards.md#w4-026).
- **Validation infrastructure:** [W4-018](../W4_toolchain_standards.md#w4-018), [W4-019](../W4_toolchain_standards.md#w4-019), [W3-010](../W3_testing_validation.md#w3-010), [W3-011](../W3_testing_validation.md#w3-011), [W3-012](../W3_testing_validation.md#w3-012), [W3-015](../W3_testing_validation.md#w3-015), [W4-017](../W4_toolchain_standards.md#w4-017).
- **Build/CI:** [W4-020](../W4_toolchain_standards.md#w4-020), [W4-021](../W4_toolchain_standards.md#w4-021).
- **AI trust:** [W4-030](../W4_toolchain_standards.md#w4-030), [W5-016](../W5_skills_ai.md#w5-016)–[W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025).
- **Skills:** [W4-022](../W4_toolchain_standards.md#w4-022), [W5-001](../W5_skills_ai.md#w5-001), [W5-002](../W5_skills_ai.md#w5-002), [W5-009](../W5_skills_ai.md#w5-009), W5-011.

### 23.14 Licensing and economic constraints

Commercial tooling is a significant and often underestimated programme cost. Licence costs are not publicly disclosed ([W4-027](../W4_toolchain_standards.md#w4-027)), but the structure is well understood: per-seat licensing, floating-licence contention, server infrastructure, training, certification/qualification packages, and HIL hardware. These constraints push teams toward older tool versions, reduce adoption of better tooling, and create "shadow IT" (spreadsheets, scripts) that becomes hidden dependencies (W4-027, [W4-028](../W4_toolchain_standards.md#w4-028)). Startups and SMEs are disproportionately affected ([W4-004](../W4_toolchain_standards.md#w4-004)).

### 23.15 Interoperability: the central unsolved problem

The single most consistent finding across W4 is that **tools are strong in isolation and weak in combination**. No commercial vendor owns the end-to-end flow; integration between vendors is via file-based, version-lagged, lossy importers. The result is that a change in one artefact (a signal, a requirement, a configuration parameter) must be manually re-entered across multiple tools, with no automated propagation and no semantic reconciliation ([W4-001](../W4_toolchain_standards.md#w4-001), [W4-028](../W4_toolchain_standards.md#w4-028)). This is the "glue work" that consumes an estimated (but unquantified) 10–30% of engineering effort (W4-001, hypothesis, not verified).

### 23.16 Per-tool limitation appendix (vendor-documented)

Sections 23.3–23.10 assess tools by category. This appendix records specific, named-product limitations documented by the product vendor (labelled "vendor"), except where a competitor or peer-reviewed source is explicitly labelled. Company names are replaced by roles in the text (e.g., a Tier-2 configuration tool (EB tresos), a Tier-2 measurement and calibration tool (INCA), a Tier-2 modelling tool (Rhapsody)); product names and URLs are retained. All sources were accessed 2026-12-15 unless a dated source is flagged in the cell. `TODO(author)` marks a sub-claim that could not be verified against a current vendor source on that date and must not be relied on until confirmed.

| Tool/product | Specific limitation (Q4) | Interop/dependency note (Q6/Q7) | Licence/infra note (Q8) | Source (URL+date) |
|---|---|---|---|---|
| EB tresos Studio / AutoCore (a Tier-2 configuration tool (EB tresos)) | Install only the EB tresos version specified for the MCAL package — "critical to install only the EB Tresos version specified in the Release Notes to ensure compatibility with your MCAL package" (vendor, MCAL vendor guide). Some MCAL configurator packages ship a Windows-only installer (`..._CONFIG-windows-installer.exe`) (vendor). AutoCore OS/Light are marketed up to ASIL-B (safety-ready/ASIL-B ready, vendor claim); ASIL-D is presented as a separate Safety OS product (vendor claim). | Version coupling is to the silicon/MCAL package release notes, not a free choice of latest configurator. The Studio tool itself is also offered for Windows and Linux, so the Windows-only scope is per-package: check the specific MCAL package. | Separate licence administration/activation; only MSI components licensed for the package may be installed. Version-pinned installs complicate shared and CI environments. | https://software-dl.ti.com/C2000/docs/mcal/F29H85x/latest/src/MCAL_Configuration_and_EB_Tresos.html (vendor, accessed 2026-12-15); https://www.elektrobit.com/products/ecu/eb-tresos/autocore-light and https://www.elektrobit.com/blog/better-safe-than-sorry-how-elektrobit-simplifies-safety-critical-software-integration (vendor claims, accessed 2026-12-15) |
| INCA (a Tier-2 measurement and calibration tool (INCA)) | 64-bit integer values are converted to `double` for physical values; `double` has only 52 bits of mantissa, so values needing more than 52 bits lose precision (lower bits cut off, physical values rounded) — for counters/bit arrays the physical-side value may be incorrect; hex/binary/decimal display is recommended instead (vendor). Calibration-dataset bounds are validated against the bounds defined in the linked project description file (`*.a2l`) (vendor). | A2L+HEX matched pair in substance: on HEX import, an online dataset check verifies imported datasets against the project description file used (`*.a2l`), and A2L variables absent from the HEX become fill bytes — mismatched pairs are flagged, not silently accepted. A dataset with no linked A2L has no A2L bounds to check against. Precision-loss checks also differ by path: editors warn/switch to hex view, CDM copy/list/compare warn in the result file, while the COM API and RCI2 client receive the physical value with no precision-loss check (vendor). | HEX post-treatment is not part of the product: it requires a customer-supplied DLL named via `SYSTEM_CONSTANT` entries in the A2L file; if the DLL is missing, unusable HEX files can be generated (vendor). | INCA V7.6.2 manual via https://docs.etas.com/inca/index.html — topics `TeIn_64_Bit_Integer_Support.htm`, `INST_BoundsCheck.htm` (Calibration Data Manager), `Datensatz_durch_Einlesen_ei.htm` (HEX import), `Settings_for_HEX_Files.htm` (vendor, accessed 2026-12-15) |
| LABCAR (a Tier-2 HIL tool (LABCAR)) | TODO(author): "<5 ms raster continuous recording not guaranteed" — dated vendor source not located in the current vendor documentation portal or site search on 2026-12-15 (the portal's public app list contains no LABCAR manual; site search returned installer/training pages only). Manual date/version unknown — flag and confirm before relying on this limit. | TODO(author): confirm the raster/recording dependency and its manual version in the dated source. | LABCAR-OPERATOR and LABCAR-RTPC are distributed as separate installer packages (vendor download pages). | https://www.etas.com/en/downloads/software-downloads-overview/labcar-operator-product-installer/ (vendor, accessed 2026-12-15; no raster statement found on the cited pages) |
| Rhapsody (a Tier-2 modelling tool (Rhapsody)) | Edition split (vendor): Architect for systems engineers "does not support simulation"; Designer for systems engineers is "intended for simulation purposes only, and therefore does not generate code for embedded targets"; Architect for Software generates structural code (code frames) only, with no full behavioural code from statecharts and no build artifacts. | Round-trip is partial (vendor): roundtripping is not supported for changes to data using modifiers not supported by the tool, "for example, mutable or volatile", and must not be used for major model changes requiring a rebuild. | Full behavioural generation for C, C++, Java and Ada is the Developer edition; Architect for Software is positioned as the lower-price entry point (vendor). | https://www.ibm.com/docs/en/engineering-lifecycle-management-suite/design-rhapsody/10.0.1?topic=overview-rhapsody-editions and https://www.ibm.com/docs/en/engineering-lifecycle-management-suite/design-rhapsody/10.0.1?topic=developing-roundtripping-code (vendor, accessed 2026-12-15) |
| Enterprise Architect; Trechoro for SysML v2 (Enterprise Architect) | SysML v2 is not classic Enterprise Architect SysML 1.x: it is the separate, dedicated Trechoro environment — built from the ground up, UML-free and KerML-native, introduced in 2025 (vendor). Classic models are bridged with SysML v2 reference objects rather than directly converted (vendor). | AUTOSAR support is modelling-only in scope: a UML 2.5 Profile/toolbox for VFB modelling (component types, interfaces, runnables, AUTOSAR data types) per the vendor guide — no Classic AUTOSAR BSW configuration or RTE generation is documented. Generic executable code generation from behavioural models exists in higher editions, but is not AUTOSAR configuration/code generation. | Licence tiers gate SysML capability (vendor comparison table): SysML simulation with OpenModelica and SysML 1.4 require Ultimate/Unified; SysML 1.5 Modelling also includes Corporate; Professional has no included SysML MDG. Separately sold MDGs may require an additional licence (vendor note). | https://sparxsystems.com/mbse/sysml2 ; https://sparxsystems.com/products/ea/compare-editions.html ; https://sparxsystems.com/enterprise_architect_user_guide/17.1/modeling_languages/autosar_data_types.html (vendor, accessed 2026-12-15) |
| GoogleMock (GoogleMock) | Expectations must be set before the mock is called: "gMock requires expectations to be set before the mock functions are called, otherwise the behavior is undefined"; do not alternate `EXPECT_CALL()` with mock calls or set expectations after passing the mock to an API (vendor). Setting expectations after code exercising the mock likewise has undefined behaviour (vendor cheat sheet). | Threading is platform-dependent (vendor): the advanced documentation states "Assertions from multiple threads are currently not supported on Windows" (in the `ASSERT_NO_FATAL_FAILURE` context) — multi-threaded mock/assertion use must be checked against the pinned version, not assumed portable. | No upstream-vendor qualification kit for safety-critical use (competitor claim, labelled): a competing Tier-2 test-tool vendor states that the upstream project "does not provide tool certification or qualification" and "does not have a qualification kit", so users must qualify the tool themselves. Third-party qualification kits exist as separate commercial products and do not change the upstream status. | https://google.github.io/googletest/gmock_for_dummies.html and https://google.github.io/googletest/advanced.html (vendor/upstream docs, accessed 2026-12-15); https://www.qa-systems.com/tools/cantatahybrid (competitor claim, accessed 2026-12-15) |
| Kubernetes (container runtimes) | Pre-v1.24 direct Docker Engine integration (`dockershim`) is removed: current Kubernetes requires a Container Runtime Interface (CRI)-conformant runtime on each node (upstream docs). | The kubelet and the container runtime must use the same cgroup driver and be configured the same; with `systemd` as init, using the `cgroupfs` driver creates two cgroup managers, two views of resources, and nodes that "become unstable under resource pressure". Changing the cgroup driver of a joined node can cause errors recreating Pod sandboxes (upstream docs). | Runtime is pluggable (e.g., containerd/CRI-O or Docker Engine via CRI) — infra note is the per-node alignment burden above, not a licence restriction (upstream docs). | https://kubernetes.io/docs/setup/production-environment/container-runtimes/ (upstream docs, accessed 2026-12-15) |
| Kubernetes containers / `SCHED_OTHER` (real-time scheduling) | The default Linux `SCHED_OTHER` policy (fair-share CFS/EEVDF for general-purpose, non-real-time tasks) "does not offer guarantees about when or how quickly a task will execute" (ECRTS 2025 paper). Vanilla Kubernetes/Ray setups were reported to lack scheduling policies guaranteeing real-time constraints and CPU isolation between containers; the subjects had to add a `SCHED_DEADLINE` extension to obtain deadline compliance in their experiments (peer-reviewed paper). | Co-located containers interfere through shared CPU; real-time behaviour requires explicit deadline scheduling/isolation on top of default orchestration, not default container scheduling (paper). | The deadline extension evaluated in the paper is a research prototype, not a vendor product claim (paper). | https://doi.org/10.4230/LIPIcs.ECRTS.2025.3 (ECRTS 2025, publication date 2025-07-07 on the proceedings page, accessed 2026-12-15) |
| GitLab CI/CD (GitLab CI/CD) | Hosted runners: jobs "time out after 3 hours, regardless of the timeout configured in a project"; hosted cache uploads are capped at 5 GB compressed, and cache contents not updated in 14 days are automatically removed (vendor). | Hosted runners are outbound-only: firewall rules allow outbound communication only, inbound from the public internet and VM-to-VM communication are not allowed, and each ephemeral VM serves a single job — pipelines needing inbound reachability cannot use hosted runners unchanged (vendor). | Self-managed executor security varies by executor (vendor): the Shell executor provides no clean build environment and no runner-filesystem protection — jobs can access the entire system, including the runner token and other jobs' cache/code; SSH/Shell/VirtualBox/Parallels/Custom executors are in maintenance mode (critical security updates only). TODO(author): the "device-cloud community-not-product" sub-claim was not verified against a vendor source on 2026-12-15. | https://docs.gitlab.com/ci/runners/hosted_runners/ and https://docs.gitlab.com/runner/executors/ (vendor, accessed 2026-12-15) |
| CANalyzer (CANalyzer) | Expert variant: "creating and executing CAPL programs is not supported in this variant", even though the variant otherwise provides nearly all functions (vendor). MACsec: the full MACsec encryption process is supported in hardware only on specific Ethernet interfaces (VN5650/VN5620A named for use with the analysis tools in the hardware manual, vendor); the product page lists MACsec per IEEE 802.1AE-2018 and MKA per IEEE 802.1X-2020 (vendor). | MACsec operation requires the vendor Security Manager profile (pre-shared connectivity association key/name must match the ECU) plus a MACsec-capable hardware interface; MKA key agreement does not run natively on the hardware and requires the analysis tool (vendor manual/product page). | TODO(author): "v21 generic Ethernet adapter discontinuation" — not verified: the current vendor help portal lists CANalyzer help/release notes only up to 20.2, and no v21 release-notes statement was located on 2026-12-15. Confirm version/date before citing. | https://www.vector.com/en/product/canalyzer/ and https://cdn.vector.com/cms/content/products/VN56xx_5430/docs/VN5000_Manual_EN.pdf (vendor, accessed 2026-12-15) |
| CANape (CANape) | Bypassing: the VN8900 platform provides a real-time runtime environment (better timing than execution on the PC), and "the separate Bypassing option is needed for use of the VN89 family" (vendor, CANape 24 help). TODO(author): "VN8900 bypass one-ECU limit" — not found in the current CANape 24 bypassing/VN89 topics fetched on 2026-12-15; the underlying source appears dated, so confirm its version/date before use. TODO(author): "trace-window deltas (2017)" — dated 2017 source not located; current trace-window topics document display/colour/numeric settings, and no delta statement was verified on 2026-12-15. | Bypassing uses synchronous XCP DAQ/STIM mechanisms — at least two DAQ lists are needed (ECU-to-master and master-to-ECU) (vendor). The VN8900 information device is read-only, is not saved to the project file, and older program versions emit an "Unknown device" error for configurations displaying its system variables (vendor) — a version-compatibility dependency. | The Bypassing option is a separately required option for the VN89 family (vendor) — licence/infra cost is additional to CANape and the VN8900 hardware. | https://help.vector.com/CANape/24/en/Help/html/1206730635.html (Bypassing overview) and https://help.vector.com/CANape/24/en/Help/html/1263039243.html (VN89) (vendor, CANape 24 help, accessed 2026-12-15) |
| Simulink (Simulink) | Code generation covers only a subset: the vendor comparison table lists MATLAB Function as "Supported with exceptions", Level-2 MATLAB S-Function as "Requires a TLC file", and Interpreted MATLAB Function as "Not supported" for code generation (vendor). TODO(author): model-reference limits and Design Verifier "partial via stubbing" specifics were not verified on 2026-12-15 — the vendor help returned 403 to direct fetch, so only search-indexed snippets were available; the Design Verifier limitations page does list extensive unsupported MATLAB-for-code-generation features (vendor). | Unsupported functions can be declared extrinsic and bypass code generation by executing in the MATLAB engine (MEX targets), or must be hand-implemented in supported MATLAB/C/C++ for standalone targets (vendor Coder documentation, search-indexed). | TODO(author): confirm the current licence/product split for code generation and Design Verifier before publication. | https://www.mathworks.com/help/simulink/ug/comparison-of-custom-block-functionality.html and https://www.mathworks.com/help/sldv/ug/support-limitations-for-matlab-for-code-generation-1.html (vendor, accessed 2026-12-15 via search index; direct fetch returned 403) |
| Polarion Copilot (a Tier-2 ALM tool (Polarion Copilot)) | Bring-your-own-LLM (vendor): the customer connects their own hosted LLM — the vendor knowledge base requires an Azure-hosted GPT-4o/GPT-5-class model with model name, service URL and API key, and states internet access is required for Copilot capabilities (vendor claim). Features claimed include INCOSE-rule content validation and similarity analysis (vendor claim). | Configuration is by `copilot.model.*` properties/secrets and a default-model setting; the newer Copilot API requires the Copilot add-on plus a connection to the customer's own LLM, so customisations depend on that configured model (vendor). | Copilot is an add-on on top of the ALM licence (vendor blog: add-on required, available for named Polarion X tiers — confirm tier eligibility with the vendor); model/Azure consumption and data egress sit with the customer. No certification of AI-generated outputs is stated on the cited pages (vendor claim only). | https://support.sw.siemens.com/en-US/okba/KB000216461_EN_US/Polarion-Copilot-in-2512-Polarion/index.html and https://blogs.sw.siemens.com/polarion/polarion-x-2606-whats-new-and-noteworthy (vendor, accessed 2026-12-15) |
| Codebeamer AI (a Tier-2 ALM tool (Codebeamer AI)) | Vendor claims (labelled): generative AI for requirements, testing and traceability — automated requirement generation, test-case creation, ambiguous-language detection, and consistency/coverage improvements (vendor claim, Tier-2). | The AI is an add-on operating inside Codebeamer workflows, presented as working within the platform's traceability, audit and governance framework (vendor claim). | Separate add-on licence: "Codebeamer AI is available as a separate add-on" and is not included in the Codebeamer licence (vendor FAQ). The vendor FAQ also claims suitability for regulated/safety-critical industries — a vendor suitability claim; no named certification of AI-generated outputs is stated on the cited product page. | https://www.ptc.com/en/products/codebeamer (vendor, accessed 2026-12-15) |

### 23.17 Quantitative evidence (commercial tooling)

| Metric | Value | Source / status |
|---|---|---|
| Tools per programme | 10–30+ | [W4-001](../W4_toolchain_standards.md#w4-001) (estimate) |
| Glue-work effort share | 10–30% (hypothesis) | W4-001 (unverified) |
| HIL bench cost | $50k+ per bench (cited) | [W3-010](../W3_testing_validation.md#w3-010) (industry figure, treat as indicative) |
| Onboarding time to tool proficiency | months (6–12) | [W4-022](../W4_toolchain_standards.md#w4-022), [W5-013](../W5_skills_ai.md#w5-013) (inferred) |
| Invalid test failures | up to 91% | [W3-027](../W3_testing_validation.md#w3-027) (single source) |
| V&V share of development cost | up to 50% | W3 (cross-industry, Boehm/Basili) |

Note: most figures are unverified or cross-industry; see DATA_VERIFY.md and each W report's limitations.

### 23.18 Problem ID index for this chapter

[W1-001](../W1_requirements_system.md#w1-001), [W1-003](../W1_requirements_system.md#w1-003), [W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008), [W1-009](../W1_requirements_system.md#w1-009), [W1-010](../W1_requirements_system.md#w1-010), [W1-017](../W1_requirements_system.md#w1-017), [W1-018](../W1_requirements_system.md#w1-018); [W2-001](../W2_autosar_middleware.md#w2-001), [W2-005](../W2_autosar_middleware.md#w2-005), [W2-012](../W2_autosar_middleware.md#w2-012), [W2-015](../W2_autosar_middleware.md#w2-015); [W3-007](../W3_testing_validation.md#w3-007), [W3-010](../W3_testing_validation.md#w3-010), [W3-011](../W3_testing_validation.md#w3-011), [W3-012](../W3_testing_validation.md#w3-012), [W3-015](../W3_testing_validation.md#w3-015), [W3-018](../W3_testing_validation.md#w3-018), [W3-027](../W3_testing_validation.md#w3-027), [W3-032](../W3_testing_validation.md#w3-032); [W4-001](../W4_toolchain_standards.md#w4-001), [W4-002](../W4_toolchain_standards.md#w4-002), [W4-003](../W4_toolchain_standards.md#w4-003), [W4-004](../W4_toolchain_standards.md#w4-004), [W4-005](../W4_toolchain_standards.md#w4-005), [W4-006](../W4_toolchain_standards.md#w4-006), [W4-007](../W4_toolchain_standards.md#w4-007), [W4-008](../W4_toolchain_standards.md#w4-008), [W4-009](../W4_toolchain_standards.md#w4-009), [W4-010](../W4_toolchain_standards.md#w4-010), [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W4-016](../W4_toolchain_standards.md#w4-016), [W4-017](../W4_toolchain_standards.md#w4-017), [W4-018](../W4_toolchain_standards.md#w4-018), [W4-019](../W4_toolchain_standards.md#w4-019), [W4-020](../W4_toolchain_standards.md#w4-020), [W4-021](../W4_toolchain_standards.md#w4-021), [W4-022](../W4_toolchain_standards.md#w4-022), [W4-023](../W4_toolchain_standards.md#w4-023), [W4-024](../W4_toolchain_standards.md#w4-024), [W4-026](../W4_toolchain_standards.md#w4-026), [W4-027](../W4_toolchain_standards.md#w4-027), [W4-028](../W4_toolchain_standards.md#w4-028), [W4-029](../W4_toolchain_standards.md#w4-029), [W4-030](../W4_toolchain_standards.md#w4-030); [W5-001](../W5_skills_ai.md#w5-001), [W5-002](../W5_skills_ai.md#w5-002), [W5-009](../W5_skills_ai.md#w5-009), [W5-011](../W5_skills_ai.md#w5-011), [W5-016](../W5_skills_ai.md#w5-016), [W5-017](../W5_skills_ai.md#w5-017), [W5-018](../W5_skills_ai.md#w5-018), [W5-019](../W5_skills_ai.md#w5-019), [W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025).

### 23.19 Sources

- research/W4_toolchain_standards.md ([W4-001](../W4_toolchain_standards.md#w4-001)..[W4-030](../W4_toolchain_standards.md#w4-030))
- research/W5_skills_ai.md ([W5-001](../W5_skills_ai.md#w5-001)..[W5-025](../W5_skills_ai.md#w5-025))
- research/W1_requirements_system.md, W2_autosar_middleware.md, W3_testing_validation.md
- Task.md §6 (Engineering Tools and Technology Landscape)
- Vendor documentation cited in W4 (Tier-2, Tier-2, Tier-2, Tier-2, Tier-2, Tier-2, Tier-2, Tier-2/PRQA, Tier-2, Tier-2, Tier-2)
- CROSS_QUESTIONS.md (CQ-007, CQ-008, CQ-034, CQ-035, CQ-036, CQ-048, CQ-058, CQ-065, CQ-066)

---

*End of Chapter 23.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

