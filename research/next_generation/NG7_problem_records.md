---
id: NG7_problem_records
title: "NG7 — Next-Generation Open Stack Problem Records"
type: report
summary: "Twenty-four-field problem records for fifteen next-generation open-automotive-stack gaps, grounded in NG1-NG5 evidence and existing book problem IDs."
layer: open-platform
tags: [open-platform, next-gen/gaps, autosar/classic, autosar/adaptive, safety/iso26262]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG7 — Next-Generation Open Stack Problem Records

## Introduction

This document contains fifteen **full-field (24-field) problem records** for the next-generation open automotive software topic. They follow the canonical record definition in Task.md §11 (`../../Task.md`, local-only) and the evidence rules in [NG0](./NG0_scope_method.md): primary sources first, facts separated from roadmap/vendor claims, OEM / Tier-1 / Tier-2 role language in prose, and `TODO(author)` where a source is absent or a figure is unquantified.

**Identifier note.** The `NG-001`…`NG-015` identifiers introduced here are **new** and do **not** collide with the `W*` / `G*` problem IDs catalogued in [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md). They identify next-generation open-stack gaps only; records such as [W4-025](../W4_toolchain_standards.md#w4-025), [W2-003](../W2_autosar_middleware.md#w2-003) and [W2-021](../W2_autosar_middleware.md#w2-021) remain the authoritative book IDs and are cited here as evidence, not restated.

**Evidence basis at 2026-12-20.** The records are grounded in [NG1 — Eclipse OpenBSW](./NG1_openbsw.md), [NG2 — Eclipse S-CORE](./NG2_score.md), [NG3 — AUTOSAR CP/AP](./NG3_autosar_cp_ap.md), [NG4 — Automotive Linux](./NG4_automotive_linux.md) and [NG5 — Open toolchain](./NG5_open_toolchain.md), all of which were re-read before completion, plus the linked book records and the real primary URLs those documents list. The synthesis documents NG6/NG8 are not treated as achieved integrations: where a claim would depend on that synthesis, it is marked `TODO(author)`. Nothing here is a safety-certification or production-readiness claim.

## Section index

| ID | Title | Primary evidence |
|---|---|---|
| NG-001 | OpenBSW module coverage versus production BSW scope | [NG1](./NG1_openbsw.md), [NG3 §9](./NG3_autosar_cp_ap.md), [W4-004](../W4_toolchain_standards.md#w4-004) |
| NG-002 | MCAL hardware dependency and MCU porting | [NG1](./NG1_openbsw.md), [NG3 §10](./NG3_autosar_cp_ap.md), [W4-025](../W4_toolchain_standards.md#w4-025) |
| NG-003 | S-CORE 1.0 incomplete safety package and no product certification | [NG2](./NG2_score.md), [NG4 §7](./NG4_automotive_linux.md), [W2-018](../W2_autosar_middleware.md#w2-018) |
| NG-004 | S-CORE QM modules versus feature-level ASIL tags | [NG2](./NG2_score.md), [NG3 §6](./NG3_autosar_cp_ap.md), [W2-018](../W2_autosar_middleware.md#w2-018) |
| NG-005 | AUTOSAR AP known limitations versus open HPC implementations | [NG3 §8–§9](./NG3_autosar_cp_ap.md), [NG2](./NG2_score.md), [W2-003](../W2_autosar_middleware.md#w2-003) |
| NG-006 | CAPI version-base lag versus R26-11 | [NG3 §3–§4](./NG3_autosar_cp_ap.md), [W2-021](../W2_autosar_middleware.md#w2-021) |
| NG-007 | Rust/AP binding interoperability gap | [NG3 §5](./NG3_autosar_cp_ap.md), [NG2](./NG2_score.md) |
| NG-008 | ARXML toolchain fragmentation around open stacks | [NG5 §3.1/§4](./NG5_open_toolchain.md), [NG1](./NG1_openbsw.md), [W4-025](../W4_toolchain_standards.md#w4-025) |
| NG-009 | Automotive Linux determinism and PREEMPT_RT safety-evidence gap | [NG4 §6–§7](./NG4_automotive_linux.md), [W2-004](../W2_autosar_middleware.md#w2-004) |
| NG-010 | Linux distribution fragmentation versus application portability | [NG4 §3–§5](./NG4_automotive_linux.md), [G2-016](../G2_vehicle_domains.md#g2-016) |
| NG-011 | Open toolchain qualification-kit gap | [NG5 §3.4/§4](./NG5_open_toolchain.md), [NG2](./NG2_score.md), [W4-012](../W4_toolchain_standards.md#w4-012) |
| NG-012 | SOME/IP–DDS gateway timing evidence gap | [NG3 §8/§10](./NG3_autosar_cp_ap.md), [NG5 §3.11](./NG5_open_toolchain.md), [NG2](./NG2_score.md) |
| NG-013 | OTA / UCM software-cluster update evidence in open stacks | [NG3 §7](./NG3_autosar_cp_ap.md), [NG4 §8](./NG4_automotive_linux.md), [NG5 §3.9](./NG5_open_toolchain.md) |
| NG-014 | Skills and ownership for open-stack maintenance | [NG1](./NG1_openbsw.md), [NG2](./NG2_score.md), [NG5 §4](./NG5_open_toolchain.md), [W5-003](../W5_skills_ai.md#w5-003) |
| NG-015 | Conformance and certification test infrastructure gap | [NG2](./NG2_score.md), [NG3 §10](./NG3_autosar_cp_ap.md), [W2-021](../W2_autosar_middleware.md#w2-021) |

---

<a id="ng-001" name="ng-001"></a>
### NG-001 — OpenBSW module coverage versus production BSW scope

- **Problem ID:** NG-001
- **Domain:** AUTOSAR Classic / open basic software; BSW and RTE scope.
- **Lifecycle stage:** Platform selection, BSW configuration, ECU integration, maintenance.
- **Problem:** Eclipse OpenBSW is an Apache-2.0, code-first C++ microcontroller BSW stack, but its own scope statement explicitly puts AUTOSAR BSW components and the RTE **out of scope** because of AUTOSAR licensing terms. Its module inventory has no AUTOSAR MCAL interface and no `NvM`/`Dcm`/`Dem`/`FiM` module name; it uses its own `bsp`, `storage` and `uds` abstractions. [NG3 §9](./NG3_autosar_cp_ap.md) confirms it is AUTOSAR-*adjacent*, not an open implementation of CP BSW. An integrator needing ASIL-relevant DEM/DCM/NvM artefacts or ARXML-driven configuration must supply them separately.
- **Scenario:** An OEM platform team and a Tier-1 ECU supplier evaluate OpenBSW for a microcontroller ECU. The published modules cover lifecycle, DoCAN/DoIP/UDS and BSP I/O, and the reference app runs on POSIX without hardware, but the diagnostic memory and AUTOSAR communication stacks are absent. Project talks describe an *additional*, non-open-source layer for AUTOSAR ICC1-style integration (SWCs on an RTE, ARXML handling, diagnostic adapters); that layer is not in the repository inventory.
- **Who experiences:** Platform architects, BSW integration engineers, diagnostics engineers, Tier-1 ECU suppliers, OEM release managers.
- **Root cause:** The project chose "configuration as code" and plain C++ in git to avoid model-driven workflow and licensing constraints; consequently it implements protocol-level alignment (ISO 15765-2/4, ISO 13400-2, ISO 14229) through its own modules rather than AUTOSAR BSW deliverables.
- **Contributing factors:** Apache-2.0 versus AUTOSAR specification licensing; an inventory that is a list of module *names*, not a claim of conformance; no named AUTOSAR Classic release tied to the ICC1 add-on; roadmap items in [NG1](./NG1_openbsw.md) still need status re-checking.
- **Technical limitations:** No MCAL, no NvM/Dcm/Dem/FiM; POSIX is the no-hardware target; board drivers are project BSP code; no AUTOSAR version identifier is encoded in the software; the integration layer required for ICC1 is not open.
- **Human skill limitations:** Engineers must bridge an AUTOSAR deliverable mindset with project-specific C++ modules and distinguish protocol alignment from AUTOSAR conformance. No separate skill-gap measurement is evidenced in the source record; `TODO(author)`.
- **Tool limitations:** CMake presets and Bazel are supported, but no ARXML-driven configuration flow is present in the open inventory; [NG5 §3.1](./NG5_open_toolchain.md) describes only design-level ARXML tools with no RTE headers or BSW configuration.
- **Process limitations:** Tags and release notes exist (`v0.1.0`, `v0.2.0`, `2026-10`), but the Eclipse foundation reports no registered release, so a downstream consumer has no versioned, supported release to pin; versioning and bugfix policy were still open questions in a 2026-03 release-team discussion.
- **Frequency/severity:** Structural for any programme considering OpenBSW as a production Classic substitute; severity high when ASIL-relevant DEM/DCM/NvM artefacts are contractually required. No frequency figure is evidenced in the source record; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Prevents like-for-like replacement of a qualified commercial Classic stack; forces a hybrid architecture with separately supplied AUTOSAR artefacts ([W4-004](../W4_toolchain_standards.md#w4-004), [W4-025](../W4_toolchain_standards.md#w4-025), [Chapter 27](../book/part4_ch27_limitations_existing_solutions.md)); keeps the [toolchain map](../artefacts/toolchain_map.md) "incomplete BSW coverage" row valid; belongs to the "cannot inherit" set in [NG3 §10](./NG3_autosar_cp_ap.md).
- **Existing solutions:** OpenBSW lifecycle/communication/diagnostics modules and reference application; `openbsw-zephyr` example repository; the non-open ICC1 add-on described in project presentations.
- **Why insufficient:** Deliberate exclusion of AUTOSAR BSW/RTE; no MCAL or standard memory/diagnostic modules; the add-on that would restore an AUTOSAR-shaped integration is not open source.
- **Potential improvements:** Publish a module-to-AUTOSAR-BSW coverage matrix; define an open MCAL-like abstraction boundary; establish a conformance profile and a registered release cadence; quantify the residual integration effort.
- **Automation feasibility:** High for inventory/conformance mapping and release checks; low for producing safety-relevant BSW artefacts.
- **AI applicability:** Medium — code-to-standard gap analysis and documentation mapping, with deterministic checklists underneath.
- **Human approval:** Required before selecting OpenBSW for a production ECU or declaring AUTOSAR alignment.
- **Evidence/sources:**
  - [NG1 — Eclipse OpenBSW](./NG1_openbsw.md), "Scope note", "Architecture and module inventory", "AUTOSAR release alignment", "Gaps versus production needs" (items 1 and 5); [NG3 §9](./NG3_autosar_cp_ap.md); [NG5 §3.1](./NG5_open_toolchain.md).
  - [W4-004](../W4_toolchain_standards.md#w4-004), [W4-025](../W4_toolchain_standards.md#w4-025), [Chapter 24](../book/part4_ch24_opensource_tools.md), [Chapter 27](../book/part4_ch27_limitations_existing_solutions.md).
  - https://projects.eclipse.org/projects/automotive.openbsw, https://projects.eclipse.org/proposals/eclipse-openbsw, https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/modules/common.html — listed in [NG1 Sources](./NG1_openbsw.md), accessed 2026-12-20.
- **Confidence:** High for the stated scope and module inventory; `TODO(author)` for presentation-level "on the road" adoption claims.
- **Unanswered questions:** Does any production integration use the ICC1 add-on, and under what terms? Which named AUTOSAR Classic release, if any, does that add-on map to?

<a id="ng-002" name="ng-002"></a>
### NG-002 — MCAL hardware dependency and MCU porting

- **Problem ID:** NG-002
- **Domain:** BSP/MCAL, microcontroller porting, hardware abstraction and safety-platform binding.
- **Lifecycle stage:** Hardware selection, BSW porting, integration, hardware-in-the-loop verification, maintenance.
- **Problem:** OpenBSW exposes ADC/PWM/GPIO, UART, CAN, Ethernet, watchdog and clock drivers through its own `bsp` layer rather than an AUTOSAR MCAL interface. Its ISO 26262-supporting mechanisms are demonstrated on a specific platform (S32K1XX) and the documentation states that functional safety depends on platform-specific features, the controller safety manual and project requirements. [NG3 §10](./NG3_autosar_cp_ap.md) lists production ARXML authoring, MCAL and configured BSW/RTE generators among what an open stack **cannot** inherit as turnkey assets. Supporting a new MCU therefore means a new BSP port and a new safety binding rather than a standardised MCAL swap.
- **Scenario:** A Tier-1 ports the stack from the S32K148 evaluation board to another microcontroller family for an OEM programme. The `async` abstraction maps execution contexts to FreeRTOS tasks (with a ThreadX implementation also listed), but the driver layer and the platform-specific safety code must be reworked; hardware testing is manual because no automatic target runner exists; example DoCAN timeouts (1 s), 1 ms ticks and block size 0 cannot be copied into production.
- **Who experiences:** BSP/driver engineers, safety engineers, hardware-in-the-loop test engineers, Tier-1 platform teams.
- **Root cause:** The project deliberately supplies BSP abstractions instead of an AUTOSAR MCAL layer, and its safety mechanisms are tied to controller-specific hardware features rather than to a hardware-independent safety API.
- **Contributing factors:** Multiple OS/platform targets (POSIX, S32K1xx, STM32 Nucleo, a separate Zephyr example repository); dual build systems; a Hardware Testing Guide that documents manual testing; meeting minutes showing a label-based merge gate under discussion; roadmap items around broader BSP coverage still open.
- **Technical limitations:** No MCAL API; platform-specific safety implementation; example communication parameters are not production values; no automated hardware regression runner; dual C++/ETL and C++17 migration adds porting surface.
- **Human skill limitations:** Porting requires combined MCU, RTOS (FreeRTOS/ThreadX), C++17/ETL and ISO 26262 safety-manual competence. No separate evidence of this skill gap is recorded in NG1; `TODO(author)`.
- **Tool limitations:** CMake presets and Bazel configurations ease builds, but there is no automated target runner; [NG5 §3.7](./NG5_open_toolchain.md) lists labgrid for board control but explicitly notes it does not replace a real-time automotive HIL bench.
- **Process limitations:** Hardware-testing policy was settled in public monthly meetings and remained manual in 2025-12/2026-02 minutes; porting and lab scheduling are local programme responsibilities.
- **Frequency/severity:** Repeated for every new MCU or board target; severity high where safety mechanisms must be re-established on new silicon. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Limits reuse across ECU families; keeps hardware verification confidence dependent on manual testing ([NG1 gap 3](./NG1_openbsw.md)); relates to the HIL-fidelity gap in [NG5 §4](./NG5_open_toolchain.md) and [W4-025](../W4_toolchain_standards.md#w4-025).
- **Existing solutions:** `bsp` module, `asyncFreeRtos`/`asyncThreadX`, POSIX no-hardware target, STM32/Zephyr examples, Hardware Testing Guide, Docker development image with host-matched debugger paths; labgrid/QEMU for board and SIL automation.
- **Why insufficient:** These are porting aids, not a standardised MCAL contract or an automated hardware regression gate; platform-specific safety code still has to be re-derived, and labgrid is not a calibrated automotive HIL bench.
- **Potential improvements:** Define an open MCAL-like porting interface and porting test suite; automate a target runner; publish per-platform parameter profiles with rationale; capture stable coverage/stack-usage figures.
- **Automation feasibility:** Medium for port scaffolding and test execution once hardware is available; low for safety-manual alignment.
- **AI applicability:** Medium — port scaffolding and configuration-diff assistance; deterministic hardware tests and human safety review remain primary.
- **Human approval:** Required for an MCU port and for production safety-parameter selection.
- **Evidence/sources:**
  - [NG1](./NG1_openbsw.md), "Architecture and module inventory", "AUTOSAR release alignment", "Build, integration and toolchain support", "Certification, safety and security status", "Gaps versus production needs" (items 3 and 6); [NG3 §10](./NG3_autosar_cp_ap.md); [NG5 §3.7](./NG5_open_toolchain.md).
  - https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/features/functional_safety.html, https://eclipse-openbsw.github.io/openbsw/sphinx_docs/libs/bsw/docan/doc/user/index.html, https://github.com/eclipse-openbsw/openbsw/discussions/365 — listed in [NG1 Sources](./NG1_openbsw.md), accessed 2026-12-20.
- **Confidence:** High for platform-specificity and manual testing; `TODO(author)` for porting effort.
- **Unanswered questions:** What is the measured effort to port to a new MCU family? Do any production integrations place a commercial MCAL above the OpenBSW BSP?

<a id="ng-003" name="ng-003"></a>
### NG-003 — S-CORE 1.0 incomplete safety package and no product certification

- **Problem ID:** NG-003
- **Domain:** Functional safety (ISO 26262), open HPC middleware, release approval.
- **Lifecycle stage:** Safety engineering, release/certification planning, series integration sign-off.
- **Problem:** Eclipse S-CORE v1.0.0 shipped in December 2026, but the release note states it does not "release for production" because there is no safety argumentation and no performed safety assessment; its known issues record "Safety Package(s) not completed for modules and platform", and a separate quality statement says the release is approved with known quality deviations and is not fully conformant with the defined quality process. The associated independent assessment is an interim ISO 26262 *process* assessment, not product safety certification. [NG4 §7](./NG4_automotive_linux.md) records the same boundary: adopters remain responsible for demonstrating compliance in their own implementations; "designed to support certification" must not be rewritten as "certified".
- **Scenario:** A Tier-1 plans a series HPC programme around S-CORE 1.0 and asks whether the shipped platform can be treated as safety-certifiable middleware. The evidence shows: a process assessment with no direct conflict with ISO 26262 objectives in the processes audited, but also open actions, recommendations and one audit activity not yet started; a major finding about confidence in software tools; and a project statement that S-CORE is not a ready-to-integrate series product.
- **Who experiences:** OEM functional-safety managers, Tier-1 safety engineers, independent assessors, release managers, adopter programme leads.
- **Root cause:** The open project can prepare a certifiable *process* and artefacts but cannot certify a product or assume liability; the v1.0 scope ends at "qualifiable state" while the safety argument and assessment are adopter work.
- **Contributing factors:** Interim audit result (reported as eight open actions, seven recommendations, one activity not started — to be verified directly); v0.6.0 revoked for module incompatibility; v0.8 still QM; v0.10 explicitly not a production release or certification; 14 versus 15 December 2026 date discrepancy between release note and announcement/roadmap.
- **Technical limitations:** No completed safety argumentation or safety assessment; incomplete safety packages; no product safety manual evidenced; known quality deviations; feature-level `ASIL_B` tags are documentation metadata, not an ASIL product certificate.
- **Human skill limitations:** Adopters must construct the safety argument, close the open actions and interpret the interim process assessment without converting it into a certification claim.
- **Tool limitations:** Verification reports, SBOM artefacts and common analysis policies are published, but no tool-qualification or safety-case tool is evidenced; [NG5 §4](./NG5_open_toolchain.md) states no open tool reviewed ships an ISO 26262 qualification kit.
- **Process limitations:** The Eclipse Foundation Functional Safety Process (EFFSP) distinguishes assessment (foundation-owned report) from certification (separate, funded foundation action); adopters may certify their own products based on Eclipse technology. Funding and ownership of that step remain unresolved in the source record.
- **Frequency/severity:** Decisive for any safety-related series adoption; severity high because it blocks production sign-off. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`. The 20–40%/3–10-month benefits quoted around 1.0 are explicitly *projected industry benefits*, not measured S-CORE outcomes, and must not be used as a gap-cost estimate.
- **Downstream effects:** Restricts S-CORE to adopter distributions and certification work; underlies the "no certification evidence" row in [Chapter 27 §27.4](../book/part4_ch27_limitations_existing_solutions.md) and the [W2-018](../W2_autosar_middleware.md#w2-018) ASIL-ceiling discussion; motivates [NG-004](#ng-004), [NG-011](#ng-011) and [NG-015](#ng-015).
- **Existing solutions:** v1.0.0 platform with module versions, SBOM for all modules, verification reports and cross-module analysis rules; an interim independent ISO 26262 process assessment; the EFFSP route; the Eclipse Trustable Software Framework assessment; the S-CORE Verified conformance project.
- **Why insufficient:** A process assessment with open actions is not a product certificate; safety packages and safety argumentation are incomplete; known quality deviations remain; no foundation or adopter certification is documented.
- **Potential improvements:** Complete safety packages per module and platform; publish a safety manual; fund the EFFSP certification route; track closure of the open actions; reconcile the two 1.0 dates.
- **Automation feasibility:** Low for generating a safety argument; medium for automated completeness/traceability checks over safety artefacts.
- **AI applicability:** Low-to-medium — evidence traceability and consistency checking only; safety judgement and sign-off remain human.
- **Human approval:** Required for any production release decision or safety-case sign-off.
- **Evidence/sources:**
  - [NG2](./NG2_score.md), "Status note", §4, §5, §10, gaps 1, 5, 9 and 15; [NG4 §7](./NG4_automotive_linux.md); [NG5 §4](./NG5_open_toolchain.md).
  - [W2-018](../W2_autosar_middleware.md#w2-018), [Chapter 27 §27.4](../book/part4_ch27_limitations_existing_solutions.md), [toolchain_map.md](../artefacts/toolchain_map.md).
  - https://newsroom.eclipse.org/news/announcements/automotive-industry-delivers-landmark-open-source-software-platform-eclipse-s, https://eclipse-score.github.io/reference_integration/v1.0.0/releases/release_note_score_v1_0.html, https://www.eclipse.org/projects/effsp/ — listed in [NG2 Sources](./NG2_score.md), accessed 2026-12-20.
- **Confidence:** High for the documented release status; `TODO(author)` for the audit counts until read in the linked process-description release note and audit summary.
- **Unanswered questions:** When will the module/platform safety packages be completed? Is S-CORE formally an EFFSP Functional Safety Project, and which framework does it use? What is the cost of closing the eight open actions?

<a id="ng-004" name="ng-004"></a>
### NG-004 — S-CORE QM modules versus feature-level ASIL tags

- **Problem ID:** NG-004
- **Domain:** Safety classification, feature-level ASIL tagging, mixed-criticality middleware.
- **Lifecycle stage:** Safety concept, architecture, release classification, assessment.
- **Problem:** The S-CORE feature/architecture tables mark most features (Baselibs, Communication, Persistency, Orchestration, Lifecycle, Log and Trace, Time, AI Platform, Code Generation, DAAL, FEO, Configuration Management, System Monitoring) as `ASIL_B`, while Crypto and Diagnostics are `QM` and the OS feature is marked invalid. The v1.0 release note carries `safety: QM` metadata and delivers Crypto `v0.1.0` and Diagnostics `v0.6.1` for the first time. These classifications are documented feature metadata, not evidence of an ASIL B product certificate. [NG3 §6](./NG3_autosar_cp_ap.md) sharpens the contrast: AUTOSAR's own Safety Overview sets an ASIL-D architectural *goal* while stating that ASIL ratings cannot be assigned to individual architectural items and that the SEooC question is unresolved.
- **Scenario:** An OEM safety manager reads a feature table showing `ASIL_B` and assumes the platform supports ASIL B diagnostics and crypto. The delivered modules are QM, fault management and other diagnostics capabilities are deferred until at least v2.0.0, the UDS data bridge is a prototype outside delivery, and the maturity labels (Experimental/Preview/Release) per module at v1.0 have not been captured in the source record.
- **Who experiences:** Functional-safety engineers, OEM safety managers, Tier-1 integrators, assessors, configuration managers.
- **Root cause:** The tags express a development-target classification of features, not a certified capability of delivered modules; module maturity and scope evolved independently; neither the open stack nor the standard assigns an ASIL rating to the architectural items themselves.
- **Contributing factors:** v1.0 added Crypto and Diagnostics; DR-003-strat defines maturity classes but had status *proposed*; the `safety: ASIL_B` metadata on 0.5/architecture documents versus `safety: QM` on the v1.0 release note; diagnostics prototype credentials; deferred fault management; the ASIL-B practical ceiling in [W2-018](../W2_autosar_middleware.md#w2-018).
- **Technical limitations:** No ASIL B certificate; the OS feature is invalid; no production authentication in the diagnostics showcase; no per-module maturity labels captured at v1.0.
- **Human skill limitations:** Engineers must distinguish a feature tag, a release metadata field, a maturity label, a specification-level ASIL goal and a product certificate — five different notions that appear as short strings in the documentation.
- **Tool limitations:** Verification reports exist for Baselibs, Crypto, Kyron, Lifecycle, Logging, Persistency and Time, but no tool that aggregates these into a classifiable safety dossier is evidenced; `TODO(author)`.
- **Process limitations:** Design decision DR-003-strat is *proposed*; the series project retains responsibility for the final safety classification.
- **Frequency/severity:** Structural for every adoption that reads the feature tables; severity high when an ASIL B claim is inferred from a tag. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Incorrect ASIL assumptions propagate into the safety concept and assessor discussions; overlaps the Adaptive ASIL-B ceiling problem in [W2-018](../W2_autosar_middleware.md#w2-018), the unresolved SEooC status in [NG3 §6](./NG3_autosar_cp_ap.md) and the mixed-criticality context of [W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001).
- **Existing solutions:** Feature and architecture documentation with per-feature safety/status tables; DR-003-strat maturity definitions; v1.0 release note and verification reports; AUTOSAR Safety Overview and Foundation safety requirements.
- **Why insufficient:** Tags are documentation metadata; QM modules were shipped; no certificate or coherent platform safety argument accompanies the `ASIL_B` labels; the standard explicitly declines to assign item-level ratings.
- **Potential improvements:** Publish a safety-case-ready dossier per module; flag non-certifiable modules explicitly; align feature tags with release metadata; capture and publish per-module maturity labels at every release.
- **Automation feasibility:** High for metadata contradiction checks; low for producing an ASIL claim.
- **AI applicability:** Medium — detecting inconsistencies between feature tables, release notes and maturity labels; a human safety decision is mandatory.
- **Human approval:** Required for any ASIL classification or safety-argument statement.
- **Evidence/sources:**
  - [NG2](./NG2_score.md), §3 (maturity signalling), §4 (feature-level safety tags), §7, §8, gaps 4 and 7; [NG3 §6](./NG3_autosar_cp_ap.md).
  - https://eclipse-score.github.io/score/main/features/index.html, https://eclipse-score.github.io/score/main/architecture/index.html, https://github.com/eclipse-score/score/blob/main/docs/design_decisions/strategy/DR-003-strat.md — listed in [NG2 Sources](./NG2_score.md), accessed 2026-12-20; https://www.autosar.org/fileadmin/standards/R18-10_R4.4.0_R1.5.0/AP/AUTOSAR_EXP_SafetyOverview.pdf — listed in [NG3 Sources](./NG3_autosar_cp_ap.md).
- **Confidence:** High for the recorded tag values and disclaimers; `TODO(author)` for per-module maturity labels at v1.0 and for the formal meaning of the metadata fields.
- **Unanswered questions:** What do `safety: ASIL_B` and `safety: QM` formally denote in the documentation model? Which modules hold Release maturity at v1.0?

<a id="ng-005" name="ng-005"></a>
### NG-005 — AUTOSAR AP known limitations versus open HPC implementations

- **Problem ID:** NG-005
- **Domain:** AUTOSAR Adaptive Platform, service-oriented middleware, HPC ECUs.
- **Lifecycle stage:** Platform selection, architecture, safety concept, integration.
- **Problem:** The book records Adaptive Platform stabilisation churn, unsolved freedom-from-interference/real-time safety and an ASIL-B practical ceiling ([W2-003](../W2_autosar_middleware.md#w2-003), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-018](../W2_autosar_middleware.md#w2-018)). [NG3 §8](./NG3_autosar_cp_ap.md) adds that *specification-level* technical deficiencies persist in R26-11 — UdpNM-only Network Management with no node detection or NM-coordinator role, no CAN NM/partial networking or PNC gateway, preliminary Remote Persistency without file access, Diagnostics items, and `ara::core` memory-allocation behaviour merely "implementation-defined". S-CORE overlaps AP's HPC territory but is not ARA/AP-conformant ([NG3 §9](./NG3_autosar_cp_ap.md)), so an open alternative does not by itself close these limitations.
- **Scenario:** A Tier-1 evaluates S-CORE for a zonal/HPC controller currently planned on AP. Reuse of AP service interfaces and manifests is not available, so the team must assess an alternative interface model and decide whether it closes the AP FFI/ASIL-B concerns and the R26-11 deficiencies; [NG2 §8](./NG2_score.md) records that it makes no AP-conformance claim and that a heterogeneous stack with gateways is a synthesis question, not an achieved integration.
- **Who experiences:** Platform architects, adaptive-application engineers, functional-safety engineers, Tier-1s serving multiple OEM baselines.
- **Root cause:** AP's specification/implementation churn and limited practical safety target coexist with an open stack that deliberately defines its own interfaces and logical contracts instead of implementing the AP standard; persistent R26-11 deficiencies are specification-level and only an implementation could fill them.
- **Contributing factors:** AP standardised services/manifests/UCM; S-CORE zero-copy shared-memory IPC (`score::mw::com` LoLa binding) and orchestration; mixed CP/AP baseline pinning ([W2-021](../W2_autosar_middleware.md#w2-021)); QM Crypto/Diagnostics ([NG-004](#ng-004)); no standardised end-to-end timing verification across a Classic/Adaptive gateway ([W2-002](../W2_autosar_middleware.md#w2-002)).
- **Technical limitations:** No AP manifests or AP conformance in the open stack; no UCM module in S-CORE's v1.0 table; freedom-from-interference concerns from [W2-004](../W2_autosar_middleware.md#w2-004) remain open; no independent verification that any implementation fills the R26-11 deficiencies is asserted.
- **Human skill limitations:** Architects must reason about both AP and S-CORE abstractions and about which safety arguments transfer. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** `TODO(author)`: verify whether any AP authoring/manifest tool can consume S-CORE Feature/Logical-Interface models — no such tool is evidenced in NG1/NG2.
- **Process limitations:** Platform choice is an architectural decision with contractual conformance implications; migration is not a drop-in substitution; R24-11's "stabilization" is a specification-intent label, not evidence that implementations converged.
- **Frequency/severity:** Structural for AP-based HPC programmes evaluating open alternatives; severity high where AP conformance is contractual. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** [W2-002](../W2_autosar_middleware.md#w2-002), [W2-003](../W2_autosar_middleware.md#w2-003), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-017](../W2_autosar_middleware.md#w2-017) and [W2-018](../W2_autosar_middleware.md#w2-018) remain open; gateway needs feed [NG-012](#ng-012); version-baseline issues feed [NG-006](#ng-006).
- **Existing solutions:** AP standardised services, manifests, UCM/V-UCM and PSE51/E2E mechanisms; S-CORE open HPC middleware with published requirements, architecture and verification reports; the book's AP problem records.
- **Why insufficient:** Neither path closes the recorded AP limitations; the open stack lacks AP-conformant interfaces, and no measured closure evidence is published; the standard itself lists unresolved deficiencies in R26-11.
- **Potential improvements:** Define and measure an AP compatibility/gateway profile against the W2 records; publish an explicit conformance statement; quantify FFI and ASIL-B differences with test evidence.
- **Automation feasibility:** Medium for interface mapping and compatibility checking; low for safety-argument transfer.
- **AI applicability:** Medium — change-impact and mapping analysis; deterministic conformance checks remain primary.
- **Human approval:** Required for a platform decision affecting safety or contractual conformance.
- **Evidence/sources:**
  - [NG3](./NG3_autosar_cp_ap.md), §6, §8 (R26-11 known technical deficiencies), §9 (three candidate open paths); [NG2](./NG2_score.md), §8 and §10.
  - [W2-002](../W2_autosar_middleware.md#w2-002), [W2-003](../W2_autosar_middleware.md#w2-003), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-017](../W2_autosar_middleware.md#w2-017), [W2-018](../W2_autosar_middleware.md#w2-018).
  - https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf and https://www.autosar.org/standards/adaptive-platform — listed in [NG3 Sources](./NG3_autosar_cp_ap.md), accessed 2026-12-20.
- **Confidence:** High for the cited R26-11 deficiencies and for "not AP-conformant"; `TODO(author)` for any direct measurement of limitation closure.
- **Unanswered questions:** Does any open stack claim AP ARA conformance in 2026? Is there measured evidence that an open implementation closes AP's FFI/ASIL-B limitations or the R26-11 deficiencies?

<a id="ng-006" name="ng-006"></a>
### NG-006 — CAPI version-base lag versus R26-11

- **Problem ID:** NG-006
- **Domain:** AUTOSAR Adaptive implementation baseline, CAPI, release management.
- **Lifecycle stage:** Platform selection, reuse planning, tool import, maintenance.
- **Problem:** [NG3 §4](./NG3_autosar_cp_ap.md) records that AUTOSAR's code-first initiative CAPI is the only path where AUTOSAR itself publishes AP source code, implementing all 15 core functional clusters with code generators, but **CAPI 1.0 source code follows AP R20-11**, with forward-looking compatibility with *some* R23-11 interfaces. The current CP and AP release is **R26-11** (published 01.12.2026). The baseline is therefore a common starting point, not R25-11/R26-11 parity. CAPI files are supplied "for information only" under copyright/IP terms requiring a commercial licence for exploitation, and contribution is restricted by partnership level.
- **Scenario:** A Tier-1 plans to reuse CAPI as an open AP foundation and must reconcile a R20-11-based codebase with an R26-11 target platform. The R23-11 compatibility is partial ("some interfaces"), and the licence position blocks treating CAPI as freely reusable open-source code in a product baseline; an IP/licence review is an explicit open decision in [NG3 §10](./NG3_autosar_cp_ap.md).
- **Who experiences:** Platform architects, reuse/IP managers, release/configuration managers, Tier-1s delivering to multiple OEM baselines.
- **Root cause:** CAPI was deliberately based on an earlier AP release to provide a stable pre-competitive foundation, while AP continued annual releases to R26-11; the code is published under information-only terms rather than an open-source licence.
- **Contributing factors:** Annual AUTOSAR release cadence; partial R23-11 interface compatibility; "certification-ready" and "designed for ISO 26262 / ISO/SAE 21434" are AUTOSAR *claims*, not a certificate; mixed CP/AP/Foundation baseline pinning in [W2-021](../W2_autosar_middleware.md#w2-021); OpenBSW states no named Classic release and S-CORE claims no AP conformance.
- **Technical limitations:** A R20-11 baseline versus a R26-11 platform; no evidence of R25-11/R26-11 parity; compatibility limited to some R23-11 interfaces; licence terms restrict commercial exploitation.
- **Human skill limitations:** Engineers must reason about platform release (Ryy-mm), internal release number and schema version at once ([W2-021](../W2_autosar_middleware.md#w2-021)), and assess partial-forward-compatibility risk.
- **Tool limitations:** `TODO(author)`: verify whether authoring/configuration tools reject or silently accept a baseline combination that the release overview does not list as compatible — the same open question is recorded in [W2-021](../W2_autosar_middleware.md#w2-021).
- **Process limitations:** Reuse of CAPI requires an IP/licence review and a partnership-level decision; compatibility must be re-checked at every annual release step.
- **Frequency/severity:** Affects every programme considering CAPI reuse and every AP baseline upgrade; severity high when licence or compatibility gaps surface late. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Late integration failures, duplicated supplier work and version skew ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-020](../W2_autosar_middleware.md#w2-020)); constrains the "can inherit" list in [NG3 §10](./NG3_autosar_cp_ap.md) (CAPI baseline subject to licence review).
- **Existing solutions:** CAPI 1.0 with all 15 functional clusters, generators and quarterly automotive-grade releases; Foundation release overview mapping tables; combined release with one schema from R19-11.
- **Why insufficient:** The code baseline trails R26-11 by several release steps with only partial forward compatibility, and information-only/IP terms prevent treating it as an open-licensed stack.
- **Potential improvements:** Rebase CAPI on a current AP release or publish an explicit compatibility matrix; complete an IP/licence review; add a machine-readable baseline checker; publish upgrade-impact reports.
- **Automation feasibility:** High for table-driven baseline/compatibility checks; medium for deriving full re-validation scope; low for licence decisions.
- **AI applicability:** Medium — mapping-table interpretation and upgrade-impact summarisation over a deterministic checker.
- **Human approval:** Required before adopting a CAPI/AP baseline combination or concluding an IP/licence review.
- **Evidence/sources:**
  - [NG3](./NG3_autosar_cp_ap.md), §3 (release timeline and R26-11 published 01.12.2026), §4 (CAPI R20-11 base, licence and claims), §9, §10.
  - [W2-021](../W2_autosar_middleware.md#w2-021), [Chapter 8](../book/part2_ch8_autosar_middleware.md).
  - https://www.autosar.org/capi/capi-release, https://github.com/AUTOSAR/capi/releases/tag/v1.0.0, https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available — listed in [NG3 Sources](./NG3_autosar_cp_ap.md), accessed 2026-12-20.
  - https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — cited by [W2-021](../W2_autosar_middleware.md#w2-021), accessed 2026-12-14, paraphrased.
- **Confidence:** High for the R20-11 CAPI base, the R26-11 current release and the information-only licence statement; `TODO(author)` for the LICENSE-file details and any third-party assessment.
- **Unanswered questions:** What is the measured effort to bring a R20-11-based CAPI project to a R26-11 platform? Does CAPI's licence permit any product use without a commercial agreement?

<a id="ng-007" name="ng-007"></a>
### NG-007 — Rust/AP binding interoperability gap

- **Problem ID:** NG-007
- **Domain:** Programming-language bindings, AUTOSAR AP service interfaces, mixed-language runtime.
- **Lifecycle stage:** Software design, implementation, integration, toolchain selection.
- **Problem:** [NG3 §5](./NG3_autosar_cp_ap.md) records the precise status of Rust in AP: the relevant document `AUTOSAR_AP_EXP_ARARustApplications` is **explanatory**, first released at R23-11 with **no content changes** in R24-11, R25-11 or R26-11. Bindings are **manually implemented**, not generated; there is **no common binary interoperability between Rust and C++ objects** and an ABI is required; the described approach uses the C-compatible subset with `cbindgen` generating C(++) headers from the Rust side, plus an `aragen-rs` example for communication wrappers. It is not a normative ARA language binding or a published open SDK. Open stacks do use Rust — S-CORE's Kyron async runtime and the (later revoked) v0.6.0 dual-language milestone — but no open implementation of the EXP toolchain is evidenced.
- **Scenario:** An HPC programme wants to implement AP services in Rust and connect them to S-CORE's Kyron tasks and C++ modules. It cannot rely on a generated, normative ARA binding; it would have to follow a manually maintained C-compatible ABI approach whose binary-interoperation limitation is explicitly documented, with no published open SDK to reuse.
- **Who experiences:** Software architects, Rust and C++ engineers, toolchain leads, functional-safety engineers.
- **Root cause:** AP's Rust material is explanatory and deliberately manual to obtain community-reviewed bindings and avoid inconsistent automated type conversion; open-stack Rust adoption is concentrated in runtimes and toolchains rather than standard service interfaces.
- **Contributing factors:** No content changes to the EXP document across R24-11/R25-11/R26-11; revoked v0.6.0 dual-language milestone; maturity classes still *proposed*; OpenBSW's Rust items are roadmap entries; no open implementation of `aragen-rs` evidenced.
- **Technical limitations:** No normative ARA Rust binding; no common Rust/C++ binary interoperability; manually implemented bindings; example toolchain only; no verified safety argument for a mixed-language service boundary.
- **Human skill limitations:** Teams need both Rust and AUTOSAR/C++ service-interface competence plus C-ABI expertise. No measured skill gap is evidenced; `TODO(author)`.
- **Tool limitations:** `cbindgen` and `aragen-rs` are described in the explanatory document; `TODO(author)`: verify whether any open project implements this toolchain and whether the binary-interop limitation still holds for current toolchains.
- **Process limitations:** The EXP document is not normative; language support cannot be treated as a stable baseline while the milestone that introduced dual-language support was revoked.
- **Frequency/severity:** Emergent wherever Rust is proposed for service-layer code; severity medium-to-high where a safety argument depends on the ABI boundary. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Couples to [NG-005](#ng-005) (AP interface alignment), [NG-006](#ng-006) (R20-11 baseline) and [NG-011](#ng-011) (tool qualification for a non-standard language path).
- **Existing solutions:** The EXP C-compatible ABI approach with `cbindgen`-generated headers; Kyron Rust runtime and Ferrocene toolchain in [NG2](./NG2_score.md); OpenBSW Rust roadmap items.
- **Why insufficient:** An explanatory, manually maintained, non-normative approach with documented binary-interop limits is not a reusable, verified ARA binding; no open implementation is evidenced.
- **Potential improvements:** Stabilise a normative or conformance-tested Rust binding; publish an open implementation of the EXP toolchain; add FFI conformance tests and mixed-language safety evidence.
- **Automation feasibility:** Medium for binding generation and header/interface checks; low for a safety proof.
- **AI applicability:** Medium — binding-code assistance and interface-diff analysis; deterministic conformance tests and human safety review primary.
- **Human approval:** Required before a production mixed-language service interface is accepted.
- **Evidence/sources:**
  - [NG3](./NG3_autosar_cp_ap.md), §5 (Rust specification status, manual bindings, no binary interop, `cbindgen`/`aragen-rs`) and §9; [NG2](./NG2_score.md), §3 (Kyron, Ferrocene), §5 (v0.6.0 revoked).
  - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_ARARustApplications.pdf and https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — listed in [NG3 Sources](./NG3_autosar_cp_ap.md), accessed 2026-12-20.
- **Confidence:** High for the explanatory/manual-binding/no-binary-interop status; `TODO(author)` for any open implementation of the EXP toolchain.
- **Unanswered questions:** Has any open project implemented the EXP Rust toolchain? Does the no-binary-interop limitation still hold for current toolchains?

<a id="ng-008" name="ng-008"></a>
### NG-008 — ARXML toolchain fragmentation around open stacks

- **Problem ID:** NG-008
- **Domain:** Configuration data, ARXML tooling, model-driven versus code-first workflows.
- **Lifecycle stage:** Requirements/configuration, BSW generation, migration, maintenance.
- **Problem:** Production Classic workflows are ARXML-driven and tool-locked ([W4-004](../W4_toolchain_standards.md#w4-004)); open-source ARXML tooling is immature and unsupported ([W4-025](../W4_toolchain_standards.md#w4-025)). [NG5 §3.1/§4](./NG5_open_toolchain.md) shows the concrete limits: ARForge exports ARXML but does not import it and generates neither RTE contract headers nor BSW configuration; the `autosar-data` Rust crate validates structure/references but is not a conformance checker; RMF/ProR is effectively lapsed; no open three-way semantic ARXML merge was identified. OpenBSW deliberately uses "configuration as code", and project talks locate ARXML handling only in a non-open ICC1 add-on. S-CORE is not a Classic BSW/RTE implementation.
- **Scenario:** A Tier-1 migrates an existing ARXML-configured Classic ECU toward an open stack. Its configuration artefacts do not feed OpenBSW or S-CORE; engineers must re-express configuration as code and, if ICC1-style reuse is needed, rely on a non-open layer. The [W4-004](../W4_toolchain_standards.md#w4-004) lock-in problem is changed, not removed.
- **Who experiences:** Configuration engineers, toolchain leads, Tier-1 migration teams, OEM platform owners.
- **Root cause:** The open stacks' code-first thesis deliberately rejects model-driven ARXML configuration, while the incumbent ecosystem keeps configuration in proprietary ARXML tools; open ARXML tools cover file handling and design, not production integration.
- **Contributing factors:** AUTOSAR licensing scope; annual release/schema churn ([W2-021](../W2_autosar_middleware.md#w2-021)); no named Classic release in NG1; small or lapsed maintainer base for open ARXML tools ([NG5 §4](./NG5_open_toolchain.md)).
- **Technical limitations:** No ARXML import in the open stacks; the ARXML-aware add-on is not open; open tools generate no RTE/BSW configuration; no verified round trip between open producers/consumers.
- **Human skill limitations:** Engineers must maintain two configuration representations and validate semantic equivalence by hand. No separate measurement is evidenced; `TODO(author)`.
- **Tool limitations:** ARForge (`v1.5.0`, 191 validation rules reported), `autosar-data` (`v0.24.1`, 23 AUTOSAR 4 revisions) and lapsed RMF/ProR are documented in [NG5 §3.1](./NG5_open_toolchain.md); a real-ECU round-trip test is an open `TODO(author)`.
- **Process limitations:** Migration requires per-ECU manual translation and re-validation; no open reference process is published.
- **Frequency/severity:** Occurs for every migration of an existing ARXML-based ECU toward an open stack; severity high where configuration errors reach generated code. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Keeps [W4-004](../W4_toolchain_standards.md#w4-004) and [W4-025](../W4_toolchain_standards.md#w4-025) open; maintains the limitation rows in [Chapter 27](../book/part4_ch27_limitations_existing_solutions.md) and [toolchain_map.md](../artefacts/toolchain_map.md); couples to [NG-001](#ng-001) and to the "cannot inherit" ARXML/MCAL generators in [NG3 §10](./NG3_autosar_cp_ap.md).
- **Existing solutions:** Code-first configuration in git; the non-open ICC1 add-on; open ARXML tools (ARForge, `autosar-data`) surveyed in [NG5](./NG5_open_toolchain.md) and [Chapter 24](../book/part4_ch24_opensource_tools.md).
- **Why insufficient:** The add-on is not open; open tools do not import ARXML or generate RTE/BSW configuration; no supported, traceable ARXML-to-code flow exists for a production ECU.
- **Potential improvements:** Open ARXML↔code bridge with round-trip fixtures; RTE/BSW contract generation; publish a configuration compatibility matrix and traceability from ARXML elements to code objects.
- **Automation feasibility:** High for syntactic format translation; medium for semantic equivalence checking.
- **AI applicability:** Medium — mapping assistance and diff summarisation; deterministic validation tests remain primary.
- **Human approval:** Required before a migrated configuration is accepted for a production ECU.
- **Evidence/sources:**
  - [NG5](./NG5_open_toolchain.md), §3.1 (ARForge, `autosar-data`), §4 gap 2 (ARXML interoperability), §5; [NG1](./NG1_openbsw.md), "Purpose and scope" and "AUTOSAR release alignment", gap 1; [NG3 §10](./NG3_autosar_cp_ap.md).
  - [W4-004](../W4_toolchain_standards.md#w4-004), [W4-025](../W4_toolchain_standards.md#w4-025), [W2-021](../W2_autosar_middleware.md#w2-021), [Chapter 24](../book/part4_ch24_opensource_tools.md).
  - https://github.com/bzivkovic1986/arforge and https://docs.rs/autosar-data/latest/autosar_data — listed in [NG5 Sources](./NG5_open_toolchain.md), accessed 2026-12-20.
- **Confidence:** High for the deliberate scope exclusion and the documented tool limits; `TODO(author)` for round-trip behaviour on a real ECU extract.
- **Unanswered questions:** Is there an open ARXML front end that generates RTE/BSW configuration? What is the measured cost and error rate of an ARXML-to-code migration?

<a id="ng-009" name="ng-009"></a>
### NG-009 — Automotive Linux determinism and PREEMPT_RT safety-evidence gap

- **Problem ID:** NG-009
- **Domain:** Automotive Linux, real-time determinism, OS safety evidence.
- **Lifecycle stage:** OS selection, platform integration, real-time verification, safety assessment.
- **Problem:** [NG4 §6](./NG4_automotive_linux.md) records that PREEMPT_RT was included in the mainline kernel with Linux 6.12 for x86, ARM64 and RISC-V, and that even kernels at or above 6.12 are recommended to take the latest patch — an upstream integration fact. But the Real-Time Linux project explicitly says "Real-Time Linux does not mean fast Linux": the aim is lower latency and jitter, not a guaranteed worst-case execution time. Neither the upstream nor the AutoSD source supplies a target-specific WCET measurement or an interrupt-latency bound for a production SoC, and [NG4 §7](./NG4_automotive_linux.md) notes that ELISA was created because *there is no clear method for certifying Linux*. A mainline merge removes a patch-integration obstacle but does not close the timing-analysis gap.
- **Scenario:** An OEM or Tier-1 wants to run safety-related S-CORE services on an Automotive Linux target with deterministic timing. The available evidence is platform archives, functional integration tests and an experimental safety-oriented image, not measured latency distributions or an accepted certification method; AutoSD publishes its automotive real-time kernel description while withholding safety requirements/documents to downstream customers only.
- **Who experiences:** OS/platform engineers, real-time and safety engineers, Tier-1 HPC integrators, OEM assessors.
- **Root cause:** Real-time-capable kernel configuration is distinct from a deterministic, certifiable system; certification-method and timing-analysis gaps are upstream/open problems, and safety evidence stays with the series programme.
- **Contributing factors:** "Real-Time Linux does not mean fast Linux" caveat; no WCET/interrupt-latency numbers for production silicon; ELISA/SIL2LinuxMP are shared approaches ("compliant non-compliant development") rather than accepted certificates; AutoSD customer-only safety documents; S-CORE v1.0 withholds production/safety argumentation ([NG-003](#ng-003)); FFI concerns in [W2-004](../W2_autosar_middleware.md#w2-004) and timing-analysis gaps in [W1-010](../W1_requirements_system.md#w1-010).
- **Technical limitations:** No evidenced WCET/latency figures; no accepted Linux certification method; no public safety manual for the open stack; PREEMPT_RT support is architecture-specific and patch guidance remains.
- **Human skill limitations:** Engineers must interpret kernel configuration, jitter data and open certification-method work without asserting determinism. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** `TODO(author)`: add measured latency/WCET evidence on a production-representative target; [NG5 §3.7](./NG5_open_toolchain.md) notes no open real-time automotive HIL bench was identified.
- **Process limitations:** ELISA aims and historical AGL collaboration statements are recorded intents, not achieved certification; SIL2LinuxMP's "proven in use" route is impractical because evidence is tied to a specific hardware/software version.
- **Frequency/severity:** Applies to every safety-related Linux deployment; severity high if determinism is assumed without measurement. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Feeds [W2-004](../W2_autosar_middleware.md#w2-004), [W1-010](../W1_requirements_system.md#w1-010), [NG-010](#ng-010) portability and the NG6/NG8 synthesis questions in [NG0](./NG0_scope_method.md).
- **Existing solutions:** Mainline PREEMPT_RT since 6.12 with ongoing patches; AutoSD automotive kernel (PREEMPT_RT, static priorities, POSIX clocks); ELISA and SIL2LinuxMP approaches; S-CORE Linux platform archives; a Tier-2 safety-oriented Linux product whose free package is prototyping-only.
- **Why insufficient:** Mainline inclusion and process scaffolding do not evidence deterministic timing or safety; no target-specific WCET/latency bound, no accepted certification method, and the safety-oriented product claim is a vendor claim with a prototyping-only package.
- **Potential improvements:** Publish latency/WCET measurements for a production-representative SoC; support an accepted certification method; qualify a real-time reference configuration and provide public safety evidence.
- **Automation feasibility:** Medium for latency measurement harnesses; low for safety qualification.
- **AI applicability:** Low-to-medium — measurement analysis and report generation; human safety judgement required.
- **Human approval:** Required before a safety-related Linux deployment is accepted.
- **Evidence/sources:**
  - [NG4](./NG4_automotive_linux.md), §6 (PREEMPT_RT status and caveats), §7 (ELISA/SIL2LinuxMP, distribution-level limits), §10 gaps 6 and 7; [NG5 §3.7](./NG5_open_toolchain.md).
  - https://realtime-linux.org/, https://sigs.centos.org/automotive/autosd-9/about/con_real-time-linux-kernel/, https://linuxfoundation.org/press/press-release/the-linux-foundation-launches-elisa-project-enabling-linux-in-safety-critical-systems, https://www.osadl.org/SIL2LinuxMP.sil2-linux-project.0.html — listed in [NG4 Sources](./NG4_automotive_linux.md), accessed 2026-12-20.
  - [W2-004](../W2_autosar_middleware.md#w2-004), [W1-010](../W1_requirements_system.md#w1-010).
- **Confidence:** High for the documented upstream/evidence status; `TODO(author)` for any determinism or certification claim and for direct kernel.org merge-commit citation.
- **Unanswered questions:** Are there measured latency/WCET figures for a production-representative SoC with PREEMPT_RT? Has ELISA produced an accepted certification method for Linux?

<a id="ng-010" name="ng-010"></a>
### NG-010 — Linux distribution fragmentation versus application portability

- **Problem ID:** NG-010
- **Domain:** Automotive Linux distributions, application portability, build-system diversity.
- **Lifecycle stage:** Target selection, application porting, integration, release.
- **Problem:** [NG4](./NG4_automotive_linux.md) shows a distribution landscape with different bases and maturity: AGL Unified Code Base is Yocto-based (Vibrant Vimba v22.0.0 on Yocto Wrynose 6.0.2; earlier Ultimate Unagi on Scarthgap LTS), AutoSD is OSBuild/RPM-based with an OSTree A/B update model and a QM partition, and the SoDeV reference platform combines UCB with containers, VirtIO, Xen, Yocto and Zephyr. S-CORE ships Linux archives and marks AutoSD/corbos images Experimental while not publishing QNX images. [G2-016](../G2_vehicle_domains.md#g2-016) records the underlying IVI OS fragmentation and app-ecosystem problem.
- **Scenario:** An application developed against AGL UCB or the S-CORE Linux archive is assumed portable to AutoSD, a safety-oriented Linux product or a QNX target. In practice the build systems (Yocto versus OSBuild), isolation models (containers/QM partition), image availability and safety-document access differ; AGL's published licence position is also per-component (Apache-2.0 project code, MIT recipes, other per-file licences).
- **Who experiences:** Platform engineers, application developers, Tier-1 integration teams, OEM release managers.
- **Root cause:** Distributions are assembled from different build stacks and isolation mechanisms, and neither a common application-portability contract nor a distribution-wide licence position is published.
- **Contributing factors:** AGL/AutoSD build-system divergence; experimental target status in S-CORE; unpublished QNX images with token-based artefacts; AGL legacy-wiki retirement moving release notes to Confluence; per-component SPDX audit still open in [NG4 §10](./NG4_automotive_linux.md).
- **Technical limitations:** No cross-distribution portability evidence; different packaging (RPM versus Yocto recipes), QM partitioning and hypervisor patterns; no production-series deployment of the SoDeV reference platform is evidenced.
- **Human skill limitations:** Engineers must port and re-verify per distribution and interpret experimental/reference-platform labels. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** `TODO(author)`: verify a cross-distribution portability CI matrix; [NG5](./NG5_open_toolchain.md) inventories CMake/Bazel/Yocto but no portability conformance tool.
- **Process limitations:** Release-note citation targets are in flux after the AGL wiki retirement; licensing and adoption decisions require per-component review.
- **Frequency/severity:** Occurs for every additional target distribution; severity medium-to-high when portability is assumed in a programme plan. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Limits reuse across OEM/Tier-1 programmes; couples to [NG-009](#ng-009) (determinism per target), [NG-013](#ng-013) (update flows per target) and the IVI fragmentation in [G2-016](../G2_vehicle_domains.md#g2-016).
- **Existing solutions:** AGL UCB and SoDeV reference platform; AutoSD with containers/QM partition; S-CORE multi-target archives; Yocto and OSBuild/Automotive Image Builder; planned consolidation patterns using Xen/KVM and containers.
- **Why insufficient:** Reference platforms and per-distribution images demonstrate buildability, not cross-distribution application portability; several targets remain Experimental, unpublished or prototyping-only, and licence positions are per-component.
- **Potential improvements:** Define a portable application contract; maintain a cross-distribution CI matrix; publish per-target conformance, availability and SPDX positions.
- **Automation feasibility:** High for a CI matrix; medium for automated port verification.
- **AI applicability:** Medium — port-diff analysis and release-note summarisation; deterministic builds/tests primary.
- **Human approval:** Required for production target selection and licence acceptance.
- **Evidence/sources:**
  - [NG4](./NG4_automotive_linux.md), §3 (AGL UCB/SoDeV), §4 (AutoSD), §5 (Yocto), §9 (layered comparison), §10 gaps 1–3 and 12; [NG2](./NG2_score.md), §6; [NG5 §3.10](./NG5_open_toolchain.md).
  - [G2-016](../G2_vehicle_domains.md#g2-016), [DOMAIN_MAP](../DOMAIN_MAP.md), [Chapter 28](../book/part5_ch28_sdv.md).
  - https://automotivelinux.org/software/unified-code-base, https://automotivelinux.org/announcements/sodev, https://sigs.centos.org/automotive/autosd-9 — listed in [NG4 Sources](./NG4_automotive_linux.md), accessed 2026-12-20.
- **Confidence:** High for the documented distribution/build differences and image status; `TODO(author)` for series-production adoption and per-component SPDX results.
- **Unanswered questions:** Is there a measured cross-distribution portability result? Does any series-production programme deploy the AGL SoDeV reference platform?

<a id="ng-011" name="ng-011"></a>
### NG-011 — Open toolchain qualification-kit gap

- **Problem ID:** NG-011
- **Domain:** Tool qualification, safety process tooling, build/CI evidence.
- **Lifecycle stage:** Tool selection, safety planning, verification, certification preparation.
- **Problem:** [NG5 §3.4/§4](./NG5_open_toolchain.md) states the qualification limit up front: **none** of the reviewed open analysis tools ships an ISO 26262 tool-qualification kit. Cppcheck's open MISRA addon checks a subset and does not ship rule texts (full coverage is a separate product tier); Frama-C's certification-usage reports are secondary; TSF's assessment is of a methodology, not a product; and no out-of-the-box qualification kit exists for any row. This matches S-CORE's interim ISO 26262 process assessment, which includes a major finding concerning confidence in software tools.
- **Scenario:** A Tier-1 safety manager needs to qualify the compiler, static analyser and build toolchain used by an open stack for an ASIL project. The available artefacts are process/CI indicators, verification reports and SBOMs, not a qualification kit or an ASIL tool classification, so a tool-confidence argument must be built from scratch.
- **Who experiences:** Functional-safety engineers, tool-qualification leads, Tier-1 process owners, OEM assessors.
- **Root cause:** Open toolchains optimise for CI hygiene and reproducibility while tool qualification requires classified evidence and a funded assessment/certification route that the projects have not published; MISRA rule texts are copyrighted and not shipped with open checkers.
- **Contributing factors:** S-CORE v1.0 withholds production/safety argumentation ([NG-003](#ng-003)); interim assessment open actions; no completed ISO/SAE 21434 audit; manual hardware testing in OpenBSW ([NG-002](#ng-002)); [W4-004](../W4_toolchain_standards.md#w4-004) tool-lock framing; GitHub Actions is a hosted service, not an open component.
- **Technical limitations:** No qualification kit; no published ASIL tool classification; a major finding on tool confidence; analysis coverage is partial (MISRA subset, no rule texts).
- **Human skill limitations:** Safety engineers must assemble and defend a tool-confidence argument. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** Cppcheck/clang-tidy/Frama-C, Bazel, SBOM tools and TSF are inventoried in [NG5](./NG5_open_toolchain.md), but none provides qualification evidence; `TODO(author)`: collect primary qualification/certification artefacts for each analyser and state which standard clauses each covers.
- **Process limitations:** The adopter retains compliance responsibility; EFFSP assessment versus certification distinction and funding requirement apply; TSF's successful ASIL-D assessment is a framework assessment, not a product certificate.
- **Frequency/severity:** Encountered for any safety-related use of the open toolchain; severity high when the tool-confidence finding is unremedied. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Blocks safety sign-off; couples to [NG-003](#ng-003), [NG-004](#ng-004) and [NG-015](#ng-015); leaves [W4-012](../W4_toolchain_standards.md#w4-012) and [W4-025](../W4_toolchain_standards.md#w4-025) concerns open.
- **Existing solutions:** EFFSP approved-framework route with TSF; S-CORE common analysis policies, verification reports and SBOM; OpenBSW `ci-gate`/ECA process signals; SBOM tooling (ScanCode, syft, SPDX libraries) and StrictDoc/TRLC traceability.
- **Why insufficient:** Process indicators and analysis policies are not qualification kits; the audit's tool-confidence finding is open; no funded certification of the toolchain is documented.
- **Potential improvements:** Publish tool qualification kits; classify tools by ASIL and intended use; link evidence packages to each release; close the open tool-confidence actions.
- **Automation feasibility:** High for generating evidence packages from CI/SBOM data; low for the qualification judgement itself.
- **AI applicability:** Medium — evidence assembly and traceability checks; human safety approval mandatory.
- **Human approval:** Required for tool qualification in a safety project.
- **Evidence/sources:**
  - [NG5](./NG5_open_toolchain.md), §3.4 (qualification limit), §3.12 (TSF/EFFSP), §4 gap 1, §6 assembly limits; [NG2](./NG2_score.md), §3 and §4; [NG1](./NG1_openbsw.md), "Build, integration and toolchain support".
  - [W4-012](../W4_toolchain_standards.md#w4-012), [W4-004](../W4_toolchain_standards.md#w4-004), [toolchain_map.md](../artefacts/toolchain_map.md).
  - https://github.com/cppcheck-opensource/cppcheck, https://projects.eclipse.org/projects/technology.tsf, https://www.eclipse.org/projects/effsp/ — listed in [NG5 Sources](./NG5_open_toolchain.md) and [NG2 Sources](./NG2_score.md), accessed 2026-12-20.
- **Confidence:** High for the documented absence of qualification kits and the tool-confidence finding; `TODO(author)` for exact audit counts and clause-level coverage.
- **Unanswered questions:** Which open tools already have qualification evidence? What specifically does the tool-confidence finding require before closure, and which standard clauses would a kit need to cover?

<a id="ng-012" name="ng-012"></a>
### NG-012 — SOME/IP–DDS gateway timing evidence gap

- **Problem ID:** NG-012
- **Domain:** In-vehicle communication gateways, SOME/IP, DDS, middleware timing.
- **Lifecycle stage:** Network design, middleware integration, timing verification, system integration.
- **Problem:** [NG5 §3.11](./NG5_open_toolchain.md) inventories open middleware implementations — COVESA vSomeIP (with service discovery and E2E modules), Eclipse Cyclone DDS, Fast DDS and iceoryx zero-copy IPC — while noting iceoryx classic is in maintenance mode. [NG3 §10](./NG3_autosar_cp_ap.md) lists *field-proven SOME/IP/DDS timing behaviour* among what an open stack cannot inherit as a turnkey asset, and [NG3 §8](./NG3_autosar_cp_ap.md) recalls that no standardised end-to-end timing verification exists across a Classic/Adaptive gateway ([W2-002](../W2_autosar_middleware.md#w2-002)). OpenBSW provides SOME/IP abstractions and S-CORE has an incubation `inc_someip_gateway` repository, but [NG2 §8](./NG2_score.md) calls a gateway-based heterogeneous stack a synthesis question, not an achieved integration.
- **Scenario:** A zonal/centralised E/E design needs to translate service traffic between an OpenBSW-based microcontroller ECU and an S-CORE HPC ECU, potentially bridging SOME/IP and DDS domains. Open implementations exist for both protocol families, but no measured gateway latency/jitter, no conformance result and no achieved integration is published.
- **Who experiences:** Network designers, middleware engineers, timing/safety engineers, Tier-1 integrators.
- **Root cause:** The two stacks and protocol domains evolved separately; the gateway is an incubation project; end-to-end timing verification across CP/AP gateways is unstandardised; the synthesis is explicitly deferred.
- **Contributing factors:** Roadmap items still need re-checking in NG1; S-CORE `inc_someip_gateway` incubation status; iceoryx classic maintenance mode; no named AUTOSAR release mapping ([NG-001](#ng-001), [NG-006](#ng-006)); manual hardware testing in OpenBSW.
- **Technical limitations:** No measured latency/jitter; no conformance claim for the gateway; no achieved cross-stack integration in the reviewed evidence; no field-proven timing behaviour for the open SOME/IP/DDS combination.
- **Human skill limitations:** Engineers must measure and reason about gateway timing themselves. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** Protocol stacks are inventoried in [NG5 §3.11](./NG5_open_toolchain.md), but no timing-trace or benchmark harness for the gateway is evidenced; `TODO(author)`.
- **Process limitations:** Synthesis is deferred to NG6; gateway maturity and ownership are not established in the reviewed sources.
- **Frequency/severity:** Applies to every heterogeneous open-stack design with service gateways; severity high when timing is safety-relevant. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Affects interoperability reasoning in [W2-021](../W2_autosar_middleware.md#w2-021), gateway reconfiguration in [W2-025](../W2_autosar_middleware.md#w2-025) and [W2-026](../W2_autosar_middleware.md#w2-026), service-version coexistence in [G5-003](../G5_domain_deep_dive.md#g5-003), and the "cannot inherit" list in [NG3 §10](./NG3_autosar_cp_ap.md).
- **Existing solutions:** OpenBSW SOME/IP abstractions and inter-core signal/RPC framework; COVESA vSomeIP, Cyclone DDS and Fast DDS implementations; S-CORE LoLa binding and incubation gateway repository.
- **Why insufficient:** The gateway is incubation, not an achieved integration; open protocol stacks exist but no timing evidence or field-proven behaviour is published.
- **Potential improvements:** Publish gateway latency/jitter benchmarks with load profiles; add a conformance and timing suite; demonstrate an achieved OpenBSW↔S-CORE integration with traceable results.
- **Automation feasibility:** High for benchmark harnesses; medium for protocol mapping and trace analysis.
- **AI applicability:** Medium — trace analysis and regression detection; deterministic measurement primary.
- **Human approval:** Required for production gateway timing sign-off.
- **Evidence/sources:**
  - [NG5](./NG5_open_toolchain.md), §3.11 (vSomeIP, Cyclone DDS, Fast DDS, iceoryx); [NG3](./NG3_autosar_cp_ap.md), §8 (gateway timing verification gap) and §10 ("cannot inherit" field-proven timing); [NG1](./NG1_openbsw.md), module inventory; [NG2](./NG2_score.md), §3 and §8.
  - [W2-002](../W2_autosar_middleware.md#w2-002), [W2-021](../W2_autosar_middleware.md#w2-021), [W2-025](../W2_autosar_middleware.md#w2-025), [W2-026](../W2_autosar_middleware.md#w2-026), [G5-003](../G5_domain_deep_dive.md#g5-003).
  - https://covesa.global/project/vsomeip/, https://projects.eclipse.org/projects/iot.cyclonedds, https://github.com/eProsima/Fast-DDS, https://github.com/eclipse-iceoryx/iceoryx — listed in [NG5 Sources](./NG5_open_toolchain.md), accessed 2026-12-20.
- **Confidence:** High for the availability of open stacks and the incubation/not-achieved status; `TODO(author)` for any gateway timing claim.
- **Unanswered questions:** Are there measured SOME/IP↔DDS latency figures for open stacks in a representative zonal configuration? Has the incubation gateway been demonstrated in an achieved integration?

<a id="ng-013" name="ng-013"></a>
### NG-013 — OTA / UCM software-cluster update evidence in open stacks

- **Problem ID:** NG-013
- **Domain:** OTA updates, AUTOSAR Update and Configuration Management, software clusters, image update tooling.
- **Lifecycle stage:** Release, deployment, fleet update campaign, maintenance.
- **Problem:** [NG3 §7](./NG3_autosar_cp_ap.md) details AP's UCM/V-UCM semantics — SoftwareCluster as the atomic updateable unit, UCM handle/update/remove/record-keeping, and V-UCM campaign coordination with recovery — but states what the standard does **not** supply: vehicle-side safe state, cross-ECU rollback consistency and bootloader upgradability remain OEM/project engineering. [NG4 §8](./NG4_automotive_linux.md) and [NG5 §3.9](./NG5_open_toolchain.md) inventory OSTree, RAUC, Uptane and aktualizr, which address update integrity, atomicity and rollback but explicitly do **not** produce fleet-campaign evidence (eligibility, safe-state activation, cross-ECU consistency, type-approval traceability). S-CORE's v1.0 table has no UCM module; OpenBSW has a UDS programming-session option and a roadmap DoIP-flashing item.
- **Scenario:** An OEM fleet programme wants an open HPC stack update delivered as an AP-style SoftwareCluster with safe-state activation and rollback. The standard defines semantics but not the vehicle-side engineering; open image-update tools provide A/B rollback and signed bundles but no R156-compliant campaign evidence; no open implementation of UCM/V-UCM with those properties is evidenced.
- **Who experiences:** OTA/release engineers, fleet managers, Tier-1 integration teams, functional-safety and type-approval engineers.
- **Root cause:** Scope boundaries: the open HPC stack does not implement AP interfaces, the BSW stack treats flashing as a diagnostics roadmap item, the bootloader is outside AUTOSAR scope, and image-update tools stop at transport/integrity rather than campaign semantics.
- **Contributing factors:** S-CORE not AP-conformant ([NG3 §9](./NG3_autosar_cp_ap.md)); v1.0 defers diagnostics capabilities to at least v2.0.0; aktualizr maintenance status unconfirmed in [NG5 §3.9](./NG5_open_toolchain.md); UNECE R155/R156 obligations are organisational/type-approval requirements, not certifications of a stack ([NG4 §7](./NG4_automotive_linux.md)).
- **Technical limitations:** No UCM/V-UCM implementation evidenced; no safe-state activation or cross-ECU rollback evidence; no fleet-campaign traceability; no UCM conformance evidence for open stacks.
- **Human skill limitations:** Engineers must assemble an update flow from primitives and maintain update-safety and type-approval evidence. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** RAUC, OSTree, Uptane, aktualizr and MCUboot are inventoried in [NG5 §3.9](./NG5_open_toolchain.md); `TODO(author)`: establish whether any is deployed in series production with R156-compliant campaign evidence.
- **Process limitations:** Update-campaign responsibility stays with the vehicle manufacturer; SUMS depends on a CSMS and type approval depends on a Certificate of Compliance for the management system, not on a certified Linux kernel or stack.
- **Frequency/severity:** Relevant to every fleet-update programme; severity high where update safety or rollback is unverified. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Couples to [NG-005](#ng-005) (AP alignment), [NG-006](#ng-006) (release baselines), [NG-010](#ng-010) (per-target updates) and the SDV/zonal context of [Chapter 28](../book/part5_ch28_sdv.md) and [Chapter 29](../book/part5_ch29_zonal_centralised.md).
- **Existing solutions:** AP UCM/V-UCM and SoftwareCluster semantics; OSTree immutable images with A/B rollback, RAUC signed A/B bundles, Uptane update-security framework, aktualizr client, MCUboot signed boot; OpenBSW UDS programming-session option.
- **Why insufficient:** Standards define semantics but leave safe state, rollback consistency and bootloader to projects; open tools provide transfer/integrity/rollback but not campaign evidence; no open UCM implementation with those properties is evidenced.
- **Potential improvements:** Define an open UCM-compatible update flow with safe-state and cross-ECU rollback; publish an OTA reference integration with R156 traceability; validate software-cluster manifests against the standard semantics.
- **Automation feasibility:** High for artefact/manifest generation and A/B update tooling; low for safety approval of update campaigns.
- **AI applicability:** Medium — manifest validation and campaign evidence summarisation; human approval mandatory.
- **Human approval:** Required for production OTA campaigns and update-safety sign-off.
- **Evidence/sources:**
  - [NG3](./NG3_autosar_cp_ap.md), §7 (UCM/V-UCM and what is not supplied), §9, §10; [NG4](./NG4_automotive_linux.md), §8 (OTA patterns and campaign-evidence limit), §7 (R155/R156); [NG5](./NG5_open_toolchain.md), §3.9; [NG2](./NG2_score.md), §7 and §8; [NG1](./NG1_openbsw.md), diagnostics and gap 8.
  - [W2-003](../W2_autosar_middleware.md#w2-003), [W2-010](../W2_autosar_middleware.md#w2-010), [W2-021](../W2_autosar_middleware.md#w2-021), [Chapter 28](../book/part5_ch28_sdv.md).
  - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf, https://github.com/rauc/rauc, https://uptane.github.io/, https://github.com/uptane/aktualizr — listed in [NG3 Sources](./NG3_autosar_cp_ap.md) and [NG5 Sources](./NG5_open_toolchain.md), accessed 2026-12-20.
- **Confidence:** High for the documented UCM semantics, tool capabilities and their stated limits; `TODO(author)` for any series-production R156 campaign evidence.
- **Unanswered questions:** Does any open implementation offer UCM/V-UCM with safe-state activation and cross-ECU rollback? Is any OSTree/RAUC/Uptane/aktualizr deployment in series production with R156-compliant campaign evidence?

<a id="ng-014" name="ng-014"></a>
### NG-014 — Skills and ownership for open-stack maintenance

- **Problem ID:** NG-014
- **Domain:** Skills, governance and long-term ownership of open-source automotive platforms.
- **Lifecycle stage:** Programme planning, contribution, maintenance, safety-evidence ownership.
- **Problem:** NG1 reports nine registered committers (seven active in the last 12 months), nine organisations represented by committer commits, 511 commits by 46 people and 361 reviews by 51 people across two repositories; release policy and versioning were still open questions in 2026. NG2 reports more than 30 companies and hundreds of developers, an Incubating state even after 1.0, and two founding formulations to reconcile. [NG5 §4 gap 5](./NG5_open_toolchain.md) adds maintenance concentration: several open tools (ARForge, `autosar-data`, udsoncan, OSRMT, RMF/ProR) are small, single-maintainer or lapsed, iceoryx classic is in maintenance mode and aktualizr's activity is unconfirmed. Activity counts are process indicators, not ownership guarantees or bus-factor measurements.
- **Scenario:** A Tier-1 building a series programme on OpenBSW/S-CORE and surrounding tools must plan who maintains upstream modules, who reviews changes, and who funds and owns the safety evidence. The source records give activity counts and governance structures but no module-level ownership matrix, succession plan or skill-gap measurement.
- **Who experiences:** Open-source programme managers, platform leads, functional-safety managers, OEM/Tier-1 adopters, contributor communities.
- **Root cause:** Foundation/vendor-neutral governance distributes ownership across many organisations, small tools concentrate maintenance in few hands, and the projects deliberately leave certification/compliance to adopters; long-term funding of safety-evidence work is not established.
- **Contributing factors:** Incubating status after 1.0; 14 versus 15 December 2026 date discrepancy; unresolved release cadence; X-CORE Platform Council and Functional Safety Committee structures; ECA, web sign-off and AI-contribution policy (AI-assisted contributions accepted but neither marked nor disclosed, with full responsibility retained by contributors).
- **Technical limitations:** Effective contribution requires combined embedded C++, Rust, Bazel, AUTOSAR and ISO 26262 competence; this is a skill-combination claim derived from the stack architecture, not a measured statistic.
- **Human skill limitations:** `TODO(author)`: no quantified skills/competency gap is evidenced in NG1/NG2/NG5 for open-stack maintenance; see [W5-003](../W5_skills_ai.md#w5-003) and [W5-019](../W5_skills_ai.md#w5-019) for the book's skills records.
- **Tool limitations:** CI gates, metrics dashboards and contribution workflows support throughput but do not establish ownership; no bus-factor tool is evidenced.
- **Process limitations:** Governance and release questions remain on project roadmaps; ownership of safety evidence is contractually with the adopter.
- **Frequency/severity:** Continuous maintenance concern; severity medium-to-high if maintainer capacity or review throughput falls. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Affects the feasibility of [NG-003](#ng-003) safety-package completion, [NG-011](#ng-011) tool qualification, [NG-013](#ng-013) update-tool maintenance and [NG-015](#ng-015) conformance work; links to [W5-003](../W5_skills_ai.md#w5-003).
- **Existing solutions:** Eclipse Foundation governance, X-CORE Platform Council, Eclipse SDV Functional Safety Committee, public metrics, contributor workflow and code of conduct; project roadmaps.
- **Why insufficient:** Metrics report activity and diversity, not succession, ownership or funded safety-evidence responsibility; small/lapsed upstream tools add discontinuity risk; founding/member formulations still need reconciliation.
- **Potential improvements:** Module-level ownership matrix; maintainer succession plan; funded safety-evidence ownership model; measurable onboarding and review-throughput targets; bus-factor and fork-continuation plans for selected tools.
- **Automation feasibility:** High for metrics dashboards; low for ownership and succession decisions.
- **AI applicability:** Medium — onboarding knowledge support and metrics summarisation; human governance decisions required.
- **Human approval:** Required for governance, ownership and funding commitments.
- **Evidence/sources:**
  - [NG1](./NG1_openbsw.md), "Project identity and governance" and "Maturity evidence"; [NG2](./NG2_score.md), §2 and §10; [NG5](./NG5_open_toolchain.md), §4 gap 5 (maintenance concentration).
  - [W5-003](../W5_skills_ai.md#w5-003), [W5-019](../W5_skills_ai.md#w5-019).
  - https://metrics.eclipse.org/projects/automotive.openbsw/, https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/CONTRIBUTING.md, https://projects.eclipse.org/projects/automotive.score — listed in [NG1 Sources](./NG1_openbsw.md) and [NG2 Sources](./NG2_score.md), accessed 2026-12-20.
- **Confidence:** High for the reported counts, tool-maintenance labels and governance statements; `TODO(author)` for their interpretation as ownership or skill evidence.
- **Unanswered questions:** What is the bus factor per module? Who funds and owns long-term safety-evidence maintenance and the continuation of lapsed tools?

<a id="ng-015" name="ng-015"></a>
### NG-015 — Conformance and certification test infrastructure gap

- **Problem ID:** NG-015
- **Domain:** Conformance testing, certification infrastructure, release verification.
- **Lifecycle stage:** Verification, release readiness, certification assessment, adoption QA.
- **Problem:** Eclipse S-CORE Verified is a separate Incubating Apache-2.0 project that exercises candidate distributions against an open, versioned suite derived from upstream S-CORE (API/interfaces, runtime behaviour, integration contracts and traceable identity to a stated upstream version). It is explicitly intended as reproducible evidence against "release-ready" claims, **not** as a safety certificate. [NG3 §10](./NG3_autosar_cp_ap.md) lists cross-vendor conformance enforcement among what cannot be inherited as a turnkey asset. No equivalent conformance suite is evidenced for OpenBSW: its AUTOSAR alignment is at protocol/architecture level with no conformance or interoperability certificate in the reviewed sources, and the SDV HackFest demo is integration intent, not AUTOSAR conformance. [W2-021](../W2_autosar_middleware.md#w2-021) still asks whether a strict public conformance test suite enforces source-code portability.
- **Scenario:** An OEM QA/certification team wants to verify that a supplier's "S-CORE 1.0-based" distribution really corresponds to a stated upstream version and conforms to the published interfaces. Verified offers a mechanism, but it is Incubating and not a certificate; for OpenBSW there is no comparable versioned suite, and EFFSP certification of products would be a separate funded foundation action; TSF's assessment is of a methodology, not a product ([NG5 §3.12](./NG5_open_toolchain.md)).
- **Who experiences:** OEM/Tier-1 QA and certification engineers, foundation project teams, assessors, adopter programme leads.
- **Root cause:** Conformance and certification are distinct activities owned by different projects; AUTOSAR conformance testing is out of scope for the open stacks; cross-vendor conformance enforcement is not a standardised, inherited asset; EFFSP certification is unfunded/unstarted in the reviewed evidence.
- **Contributing factors:** S-CORE v1.0 no safety argumentation or assessment and known quality deviations ([NG-003](#ng-003)); QM modules ([NG-004](#ng-004)); no ISO/SAE 21434 audit verified; no named Classic release for OpenBSW ([NG-001](#ng-001)); Verified's Incubating state; no tool-qualification kits ([NG-011](#ng-011)).
- **Technical limitations:** Verified covers API/runtime/integration contracts and upstream identity but not safety assessment; no AUTOSAR ARXML/conformance suite for the open stacks; no certification artefact published.
- **Human skill limitations:** Teams must interpret Verified evidence without treating it as a certificate. No separate skill measurement is evidenced; `TODO(author)`.
- **Tool limitations:** `TODO(author)`: verify the maturity and coverage of the Verified suite against the S-CORE interfaces; no quantified coverage figure is in NG2.
- **Process limitations:** EFFSP distinguishes foundation-owned assessment reports from certification; adopters may certify their own products, subject to funding; TSF is an approved framework whose assessment is not a product certificate.
- **Frequency/severity:** Relevant at every release/adoption decision; severity high when "release-ready" or "certified" is asserted without evidence. No frequency figure is evidenced; `TODO(author)`.
- **Time/cost impact:** No quantified figure is evidenced in the source record; `TODO(author)`.
- **Downstream effects:** Governs whether [NG-003](#ng-003), [NG-004](#ng-004) and [NG-006](#ng-006) claims can be independently checked; underlies [W2-021](../W2_autosar_middleware.md#w2-021) and the Chapter 27 limitation rows.
- **Existing solutions:** S-CORE Verified versioned conformance suite; EFFSP assessment/certification routes; Trustable Software Framework assessment; HackFest virtual-ECU/diagnostics integration demo; SBOM/SPDX supply-chain tooling in [NG5 §3.12](./NG5_open_toolchain.md).
- **Why insufficient:** Verified is Incubating and not a certificate; there is no OpenBSW equivalent; no AUTOSAR conformance suite, cross-vendor enforcement or funded product certification is evidenced.
- **Potential improvements:** Promote Verified to a Release-stage suite; extend conformance evidence to OpenBSW; publish version-identity badges with each release; establish a funded certification route with published scope.
- **Automation feasibility:** High for executing a versioned conformance suite; low for awarding certification.
- **AI applicability:** Medium — evidence triage and anomaly detection over suite results; deterministic suite execution and human assessor decisions primary.
- **Human approval:** Required before declaring conformance or certification.
- **Evidence/sources:**
  - [NG2](./NG2_score.md), §2 (Verified project), §4 (EFFSP), §9 (gaps 5, 13 and 15); [NG3](./NG3_autosar_cp_ap.md), §10 (cross-vendor conformance enforcement); [NG5](./NG5_open_toolchain.md), §3.12 (TSF assessment) and §4 gap 1.
  - [W2-021](../W2_autosar_middleware.md#w2-021), [Chapter 27 §27.4](../book/part4_ch27_limitations_existing_solutions.md).
  - https://projects.eclipse.org/projects/automotive.score-verified, https://www.eclipse.org/projects/effsp/, https://projects.eclipse.org/projects/technology.tsf, https://eclipsesdv.org/blogs/the-first-sdv-hackfest-esslingen-2026-hands-on-integration-real-vehicles-and-open-code — listed in [NG2 Sources](./NG2_score.md) and [NG5 Sources](./NG5_open_toolchain.md), accessed 2026-12-20.
- **Confidence:** High for the existence and stated purpose of Verified, the EFFSP/TSF distinction and the absence of an OpenBSW conformance certificate; `TODO(author)` for Verified's maturity/coverage.
- **Unanswered questions:** When will Verified reach a Release stage? Is there an AUTOSAR conformance suite for open BSW or any cross-vendor enforcement? Is there any funded product-certification route with published scope?

---

*End of NG7.* See also: [Next-generation research index](./README.md) | [NG0 scope and method](./NG0_scope_method.md) | [NG1 OpenBSW](./NG1_openbsw.md) | [NG2 S-CORE](./NG2_score.md) | [NG3 AUTOSAR CP/AP](./NG3_autosar_cp_ap.md) | [NG4 Automotive Linux](./NG4_automotive_linux.md) | [NG5 Open toolchain](./NG5_open_toolchain.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md) | Task.md §11 — canonical record fields (`../../Task.md`, local-only)
