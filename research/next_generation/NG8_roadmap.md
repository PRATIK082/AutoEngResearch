---
id: NG8_roadmap
title: "NG8 — Next-Generation Open Automotive Software: Research Roadmap"
type: report
summary: "Researched, measured and prototyped next steps for the open automotive stack, with honest dependencies, gates and decision criteria."
layer: open-platform
tags: [open-platform, next-gen/overview, process/toolchain, next-gen/gaps]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG8 — Next-Generation Open Automotive Software: Research Roadmap

## 1. Purpose and relation to the book's problem catalogue

This roadmap converts the next-generation topic — [NG0 scope and method](./NG0_scope_method.md), [NG1 on Eclipse OpenBSW](./NG1_openbsw.md), [NG2 on Eclipse S-CORE](./NG2_score.md) and the companion documents listed in the [topic index](./README.md) — into a sequenced plan of what should be **researched, measured, prototyped and decided next**. It is a plan, not a result: every target below is a proposal, and no statement here is a safety certification, a conformance claim or a production-readiness claim unless a linked primary source explicitly says so.

The book establishes *what is wrong*; this topic asks *what an open next generation could be built from*. The roadmap therefore inherits the book's problem catalogue rather than duplicating it: [Chapter 8 — AUTOSAR and Middleware](../book/part2_ch8_autosar_middleware.md), [Chapter 9 — Configuration and Engineering Data](../book/part2_ch9_configuration_data.md), [Chapter 18 — Toolchain and Interoperability Problems](../book/part3_ch18_toolchain_interop_problems.md), [Chapter 24 — Open-Source Engineering Tools](../book/part4_ch24_opensource_tools.md), [Chapter 27 — Limitations of Existing Solutions](../book/part4_ch27_limitations_existing_solutions.md), [Chapter 38 — Unsolved and Underserved Problems](../book/part6_ch38_unsolved_underserved.md) and the [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md) problem IDs. The corpus scale is recorded as 45 chapters, 412 standalone problem records, 93 view/restated IDs and 505 distinct problem IDs in [NG0](./NG0_scope_method.md), the [topic index](./README.md) and [TASK_COVERAGE.md](../TASK_COVERAGE.md). The binding evidence rules are those of [NG0 §3](./NG0_scope_method.md): primary sources first, access date on every document, facts separated from vendor/association claims, no invented figures, OEM/Tier-1/Tier-2 role language in prose, and `TODO(author)` where a source cannot be verified.

**Availability note (reconciled 2026-12-20).** NG0–NG10 are now present in the topic directory. This roadmap was first drafted while only NG0–NG2 existed, so workstream items that name NG3–NG7 are proposals based on their assigned scope; use [NG3 AUTOSAR CP/AP](./NG3_autosar_cp_ap.md), [NG4 Automotive Linux](./NG4_automotive_linux.md), [NG5 open toolchain](./NG5_open_toolchain.md), [NG6 target architecture](./NG6_target_architecture.md) and [NG7 problem records](./NG7_problem_records.md) as the current sources. The three prototype use cases in W-C match [NG6 §4](./NG6_target_architecture.md); [NG9 feature use cases](./NG9_feature_use_cases.md) and [NG10 techniques](./NG10_techniques.md) add detail. Re-check the phase priorities against those documents before execution; no priority is a completed result.

## 2. Workstreams, phases and gates

### W-A — Source refresh (keep every claim current)

**Purpose.** Re-fetch the primary sources behind NG0–NG2 on a defined cadence so that later workstreams do not inherit a stale snapshot. Phases are proposals; no refresh date beyond the 2026-12-20 access date is asserted.

| Phase | Proposed refresh target | Questions to re-answer | Exit evidence |
|---|---|---|---|
| A1 | Eclipse S-CORE 1.0 (NG2) | Reconcile the recorded v1.0.0 date discrepancy (release-note/metadata 2026-12-14 versus announcement/roadmap 15 December 2026); capture per-module Experimental/Preview/Release labels; confirm audit counts and EFFSP status; check ISO/SAE 21434 wording. | Access-dated source extracts for each claim; changed claims flagged in the diff. |
| A2 | Eclipse OpenBSW current release (NG1) | Re-fetch tags and the release-notes directory; confirm whether `2027-01` is planned or tagged; record coverage-badge scope; re-check the AUTOSAR ICC1 version mapping and certificate absence. | Tag/notes listing plus a stability note for any figure reused. |
| A3 | AUTOSAR CP/AP, including the R26-11 / CAPI / Rust topics assigned to NG3 in the [topic index](./README.md) | Establish which release elements are published, which are planned, and which are implemented by any open stack. | Primary specification/foundation pages with release labels; no roadmap item promoted to shipped status. |
| A4 | Automotive Grade Linux, AutoSD and related Linux-pillar releases assigned to NG4 in the [topic index](./README.md) | Track release cadence, experimental-image status and PREEMPT_RT/Yocto alignment; note where an image is marked experimental rather than production. | Release pages plus an explicit shipped/experimental label per artefact. |

`TODO(author)`: define and record the refresh cadence before any W-A phase is treated as complete.

**Gate A (source-valid).** Every downstream claim carries an access-dated primary source; every unverified claim remains `TODO(author)`; roadmap/target language is labelled as planned. A phase is *not* complete because a page was merely re-opened — the claim-level diff is the deliverable.

### W-B — Gap quantification (turn open markers into measurable questions)

**Purpose.** Convert each `TODO(author)` marker in NG1–NG7 into an answerable question with a stated evidence type. Counts observed at review: NG1 contains 11 such markers and NG2 contains 35; identical markers are folded below only where the same question is asked twice, and the folded origin is shown. **No numeric answer is invented** — where a value is needed it is written as a proposal to be measured, never as a result.

| ID | Origin | Measurable question | Evidence that would answer it |
|---|---|---|---|
| B01 | NG1 (AUTOSAR mapping; two markers folded) | Which named AUTOSAR Classic release, if any, does the ICC1 add-on map to, and is any conformance or interoperability certificate published? | Project document naming the release and certificate ID, or a documented negative with source. |
| B02 | NG1 (coverage badges; two markers folded) | What are the current line/function coverage figures and their exact scope, and are they stable across releases? | Badge values, scope definition and access date. |
| B03 | NG1 (safety-evidence absence) | Has any functional-safety certificate, assessment report or safety manual for OpenBSW itself been published? | Issuer/document ID and date, or confirmed negative from the project. |
| B04 | NG1 (security work) | Which security modules (e.g. secure onboard communication or crypto) are upstreamed today, and what standard, if any, do they claim? | Repository paths and release-note entries. |
| B05 | NG1 (release status) | Is `2027-01` a planned or tagged release, and what does its note actually contain? | Tag API result plus release-note diff. |
| B06 | NG1 (adoption claims) | Which independently checkable deployments support the series-vehicle and multiple-MCU claims? | One citable source per claim, in role language (OEM/Tier-1/Tier-2). |
| B07 | NG1 (post-review re-check) | Did the next project progress review change any safety, security or release-status answer above? | Review minutes with access date. |
| B08 | NG1 (DoCAN parameters) | Which timeout and block-size values does any documented integration use, and what rationale is recorded? | Integration configuration plus integrator rationale; example values are not treated as production values. |
| B09 | NG1 (roadmap items) | For each 2025 roadmap item (DoIP flashing via UDS, independent signal DSL, multi-core, SOME/IP, broader BSP cover), is there merged code or an open issue? | Commit or issue link per item. |
| B10 | NG2 (v1.0.0 date) | Which date is authoritative for v1.0.0 — 2026-12-14 or 15 December 2026 — and what does each document actually mean? | Release note, project metadata, announcement and roadmap side by side. |
| B11 | NG2 (book URL) | Can the book's now-404 v0.5-alpha `main`-branch URL be replaced by a working versioned URL? | A URL that resolves on the access date. |
| B12 | NG2 (beta content) | What did v0.5.0-beta change relative to v0.5.0-alpha? | Beta release-note diff. |
| B13 | NG2 (maturity labels; two markers folded) | Which Experimental/Preview/Release label applies to each v1.0 module? | Per-module documentation or release metadata. |
| B14 | NG2 (audit counts) | Do the reported eight open actions, seven recommendations and one not-yet-started audit activity appear in the interim audit summary and the process-description v2.3.0 release note? | Those two documents read directly; counts remain "as reported in NG2" until then. |
| B15 | NG2 (EFFSP status; two markers folded) | Is S-CORE formally an EFFSP Functional Safety Project, and which approved Functional Safety Framework does it use? | Foundation/project record naming the status and framework. |
| B16 | NG2 (safety metadata semantics) | What do `safety: ASIL_B` and `safety: QM` document metadata mean, and how are they prevented from becoming a product ASIL claim? | Design-decision or documentation note defining the field. |
| B17 | NG2 (cybersecurity) | Has any ISO/SAE 21434 audit completed, beyond "being prepared to comply"? | Audit report or documented negative. |
| B18 | NG2 (hardware role wording) | Which role label is supported by the primary retrospective for the 0.5 hardware showcase? | Primary retrospective text; kept as OEM/Tier-1/Tier-2 role wording. |
| B19 | NG2 (licence exceptions) | Which delivered modules carry terms other than Apache-2.0? | Per-module NOTICE/header audit. |
| B20 | NG2 (repository count) | What is the current repository count, and is the figure stable enough to cite? | Point-in-time organisation count with access date. |
| B21 | NG2 (post-1.0 schedule) | Is there a dated v1.5/v2.0 schedule, given the deferred diagnostics scope? | Dated project page or roadmap entry, or documented negative. |
| B22 | NG2 (economic projections) | What does the cited consultancy study actually measure, and how does it compare with the MoU's "up to 40%" and "up to 30%" claims? | The study itself; both sets stay labelled projections. |
| B23 | NG2 (MoU wording) | Do clause-level statements in the signed MoU match the press-release paraphrase? | Parseable MoU text or clause extract. |
| B24 | NG2 (book refresh) | Have Chapter 24 §24.9, Chapter 27 §27.4 and the [toolchain map](../artefacts/toolchain_map.md) been updated with the shipped 1.0 status and the Verified-project distinction? | Merged documentation change. |
| B25 | NG2 (founding roles) | What founding-member role mapping is supported by a primary project-history source? | Primary history/membership record in role language. |
| B26 | NG2 (Incubating status) | What does Incubating project status imply after a 1.0 release? | Foundation status definition. |
| B27 | NG2 (population figures) | What are the current, separately sourced counts for MoU signatories, S-CORE community and working-group membership? | Three distinct primary counts; never conflated. |
| B28 | NG2 (framework assessor) | Which organisation was assessed and which body performed the assessment, in role language? | Primary retrospective text. |

`TODO(author)`: convert the `TODO(author)` markers now present in [NG3](./NG3_autosar_cp_ap.md), [NG4](./NG4_automotive_linux.md), [NG5](./NG5_open_toolchain.md), [NG6](./NG6_target_architecture.md) and [NG7](./NG7_problem_records.md) into measurable questions in this table. They were not available when W-B was first drafted; no numeric answer is asserted here.

**Gate B (question-answered).** Each row is either answered with an access-dated source or retained as `TODO(author)` with the reason it is still open. A numeric placeholder may not be substituted for a missing measurement.

### W-C — Prototype experiments

**Purpose.** Build three small, reproducible experiments from the NG6 synthesis brief. Each is a **proposal**: scope, measurement list, success criterion and safety boundary are defined *before* execution. No ASIL, conformance or production claim attaches to a prototype.

| Use case (proposed) | What to build | What to measure | Proposed success criterion | Safety gate |
|---|---|---|---|---|
| C1 — Classic signal + OTA | A minimal Classic-oriented signal path on the OpenBSW reference runtime, with a proposed OTA update flow and rollback path; virtual ECU first, hardware optional. | End-to-end signal latency distribution, update success/rollback behaviour, diagnostics (UDS over DoIP) observability, reproducibility of the build. | Signals are traceable end to end; a failed update returns to a known state; all results reproducible from pinned sources. Numeric budgets are `TODO(author)` to be agreed with integrators, not assumed. | QM/dev boundary only; do not claim AUTOSAR conformance, ISO 26262 coverage or UNECE compliance; treat DoCAN timeout values as integrator decisions (B08). |
| C2 — Adaptive service + HPC | A service-oriented showcase on the S-CORE platform (IPC/persistency/lifecycle/crypto/diagnostics) running on a Linux HPC target, with an explicit gateway boundary to Classic. | IPC latency/throughput, startup sequencing, persistency across power cycles, diagnostics-gateway discovery, build reproducibility with SBOM. | Services communicate and recover as documented; gateway boundary is explicit; measured values are published with the exact image and version used. | Do not interpret feature-level `ASIL_B` tags or the interim process assessment as a product certificate (B13–B16); S-CORE 1.0 itself withholds a production release. |
| C3 — Linux HMI container | A containerised HMI on an Automotive Grade Linux or AutoSD target, consuming data published by C1/C2. | Container start/stop time, resource footprint, update/rollback behaviour, interface stability against the service boundary. | HMI starts, updates and rolls back against a documented interface; footprint and timing are reported with the target image labelled shipped or experimental. | No real-ECU or diagnostic operation is claimed from a showcase; keep development credentials distinct from production authentication. |

`TODO(author)`: confirm the three use cases against NG6, agree numeric success budgets with integrators, and record the exact pinned versions used by each experiment.

**Gate C (prototype-observed).** Reproducible artefacts, a measurement log, pre-registered success criteria, and a stated safety boundary all exist. "It ran once" does not pass the gate.

### W-D — Evidence and qualification experiments

**Purpose.** Establish what evidence an open stack can actually produce, without converting process evidence into product evidence.

| Phase | Proposed experiment | What would count as output | Boundary |
|---|---|---|---|
| D1 | Open toolchain qualification study — assess tool-confidence evidence for the compilers/analysers used by NG1/NG2 builds. | Tool-confidence argument tied to the reported major audit finding concerning confidence in software tools (B14). | A study, not a qualified-tool certificate. |
| D2 | Conformance tests — protocol-level checks (e.g. DoCAN/UDS) and, where a published suite exists, open-stack conformance runs. | Test results with version and configuration recorded; pass/fail per case. | Protocol conformance is not AUTOSAR platform conformance. |
| D3 | Eclipse S-CORE Verified — exercise candidate distributions against its versioned, open suite (API/interfaces, runtime behaviour, integration contracts, traceable upstream identity). | Reproducible conformance evidence against a stated upstream version. | Explicitly evidence for "release-ready" claims, not a safety certificate. |
| D4 | ASPICE / ISO 26262 / ISO/SAE 21434 evidence mapping — map available work products to the standards named in NG2, including the EFFSP route. | A work-product-to-requirement map with gaps marked; audit-in-progress stays in progress. | No product certification is asserted; certification of a project's products is a separate, funded foundation action. |

`TODO(author)`: decide which of D1–D4 is feasible with the available evidence and who performs the independent review before any result is reused.

**Gate D (evidence-packaged).** Work products exist, are version-identified and independently reviewed; unresolved findings are listed. Process assessment, framework assessment and conformance testing are reported as distinct evidence classes.

### W-E — Skills and economics research

**Purpose.** Replace projected benefits with measured ones, and study how an open stack would be owned and maintained.

| Phase | Proposed question | Method proposal | Boundary |
|---|---|---|---|
| E1 | Open-stack maintenance cost | Compare measured effort for maintaining a pinned open stack against a role-labelled comparator, with a published counting method. | The "up to 40%"/"up to 30%" and 20–40%/three-to-ten-month figures in NG2 are projections until the underlying study is checked (B22). |
| E2 | Ownership models | Study foundation/consortium governance and OEM / Tier-1 / Tier-2 responsibility split for safety evidence and maintenance, using [EFFSP](https://www.eclipse.org/projects/effsp/) and the MoU framing as primary material. | Describe roles, not named companies; do not assume maintainer capacity. |
| E3 | Maintainer concentration | Measure contribution distribution for the open projects (NG1 records a small committer set; NG2 reports a larger community as an announcement claim). | Recount on the access date; do not present a point-in-time figure as stable. |

`TODO(author)`: define the measurement method for E1 and the contributor metric for E3 before collecting data.

**Gate E (measured-not-projected).** Every economic or skills statement is either measured with a stated method or explicitly labelled a projection/claim from a primary source.

## 3. Dependency graph and priority table

```text
  [NG0 evidence rules]        [book problem catalogue / KNOWLEDGE_INDEX]
          |                                    |
          +-----------------+------------------+
                            v
                   W-A  source refresh
             (S-CORE 1.0, OpenBSW, R26-11, AGL/AutoSD)
                            |
                            v
                   W-B  gap quantification
              (each TODO(author) -> measured question)
                    /                      \
                   v                        v
        W-C  prototype experiments   W-D  evidence / qualification
        (C1 classic signal + OTA,    (D1 toolchain, D2 conformance,
         C2 adaptive service + HPC,   D3 Verified, D4 ASPICE/ISO)
         C3 Linux HMI container)
                   \                        /
                    v                      v
                   W-E  skills / economics research
                            |
                            v
                   Decision gates G0 -> G4
                            |
                            v
        Book + index refresh (Section 6)
                    ^                 |
                    +--- feedback ----+
              new TODOs from C/D/E return to W-A/W-B
```

| Priority | Workstream / phase | Rationale |
|---|---|---|
| **Now** | W-A (all phases), W-B (all rows) | Every later claim depends on current, access-dated sources and on questions stated precisely enough to measure. W-B also feeds the book-refresh list. |
| **Next** | W-C (C1–C3), W-D (D1–D4) | Experiments need W-A versions and W-B questions to define measurements; they can run in parallel once those exist. D3 depends on S-CORE Verified being available as described in NG2. |
| **Later** | W-E (E1–E3), decision gates G3–G4, book/index merge | Economics needs measured prototype and evidence output, otherwise it merely repeats projections. A production claim needs explicit primary-source evidence that is not present in the reviewed sources. |

## 4. Decision gates — from experiment to production claim

| Gate | Question | Evidence required to pass | What passing does **not** permit |
|---|---|---|---|
| G0 — source-valid | Is every claim tied to a primary source with an access date? | Claim-by-claim source list; `TODO(author)` retained where absent. | Does not convert a roadmap or announcement into a shipped fact. |
| G1 — question-answered | Is each W-B row answered or explicitly retained? | Source-backed answer or documented reason for retention; no invented number. | Does not imply the underlying capability is production-ready. |
| G2 — prototype-observed | Did the experiment produce reproducible evidence against pre-registered criteria? | Artefacts, measurement log, pinned versions, safety-boundary statement. | Does not imply ASIL, AUTOSAR conformance or UNECE compliance. |
| G3 — evidence-packaged | Is there independently reviewed, version-identified evidence? | Work products from D1–D4, with gaps listed and evidence classes kept distinct. | Does not turn an interim process assessment or a framework assessment into a product certificate. |
| G4 — production claim | Does a primary source explicitly support a production/safety/conformance claim for the exact artefact? | Named certificate/assessment/conformance record with issuer, scope and date. | On the reviewed evidence this gate cannot be passed for the S-CORE/OpenBSW stack: NG2 records that v1.0.0 withholds a production release and safety argumentation, and NG1 records no OpenBSW safety or conformance certificate. The honest outcome is to keep the claim at "experiment". |

A gate failure is a result, not a defect: it identifies the next research question and returns to W-A/W-B via the feedback path in Section 3.

## 5. Risks and mitigations

| Risk (source) | Mitigation proposal |
|---|---|
| Licensing exceptions — NG1 and NG2 both note that some sources/binaries may carry terms beyond Apache-2.0 (B19). | Audit per-module NOTICE/header files before any blanket licence statement; keep the result version-specific. |
| Certification misinterpretation — interim ISO 26262 process assessment, feature-level `ASIL_B` tags and TSF framework assessment are not product certificates (B14–B16, B28). | Label evidence class explicitly in every claim; keep "audit in progress" as in progress; route product certification questions through EFFSP only where a source supports them. |
| Maintainer concentration — NG1 reports a small committer set; NG2 reports a larger community as an announcement claim (E3). | Measure contribution distribution on the access date; treat population figures as distinct and point-in-time; avoid relying on a single maintainer in experiment plans. |
| Standards churn — the book's ARXML fragility, tool lock-in and platform-churn problems (e.g. [W4-004](../W4_toolchain_standards.md#w4-004) and [W4-025](../W4_toolchain_standards.md#w4-025)) remain open. | Pin versions in every experiment; keep gateways (Classic/Adaptive/Linux) explicit as integration work; track R26-11 deltas without asserting implementation. |
| Source availability — NG2 records HTTP 404, unsupported PDF content and blocked direct fetches (B11, B23). | Record the failed fetch as `TODO(author)` and use an alternative primary URL; never substitute media coverage for a primary source. |
| Prototype-to-production leap — C1–C3 run without safety argumentation. | Enforce the QM/dev boundary in Gate C; no prototype result may satisfy Gate G4 by itself. |
| Projection reuse — economic figures in NG2 are explicitly projections. | Gate E requires a stated method or an explicit "projection" label; do not present them as measured open-stack outcomes. |

## 6. How this topic updates the book

The following refreshes are proposed when findings land; each is a link to the existing canonical file, not a new duplicate record.

| Finding from | Refresh target | What to change |
|---|---|---|
| NG1 OpenBSW release/coverage/safety status (A2, B02–B09) | [Chapter 24 — Open-Source Engineering Tools](../book/part4_ch24_opensource_tools.md), [Chapter 27 — Limitations](../book/part4_ch27_limitations_existing_solutions.md), [toolchain_map.md](../artefacts/toolchain_map.md), [W4-032](../W4_toolchain_standards.md#w4-032) | Update release and coverage detail; keep "incomplete BSW coverage" and the absence of certification evidence accurate. |
| NG2 S-CORE 1.0 and S-CORE Verified (A1, B10–B28) | [Chapter 24 §24.9](../book/part4_ch24_opensource_tools.md), [Chapter 27 §27.4](../book/part4_ch27_limitations_existing_solutions.md), [toolchain_map.md](../artefacts/toolchain_map.md) | Replace "no certification evidence" with "interim process assessment and no product certification"; add the Verified-project distinction; fix the 0.5-alpha URL (B11). |
| AUTOSAR R26-11 / CAPI / Rust alignment (A3) | [Chapter 8 — AUTOSAR and Middleware](../book/part2_ch8_autosar_middleware.md), [Chapter 9 — Configuration and Engineering Data](../book/part2_ch9_configuration_data.md), [W4-025](../W4_toolchain_standards.md#w4-025) | Record published versus planned release elements; do not assert open-stack conformance. |
| AGL/AutoSD/Linux-pillar status (A4) | [Chapter 24](../book/part4_ch24_opensource_tools.md), [Chapter 28 — SDV](../book/part5_ch28_sdv.md), [Chapter 29 — Zonal and Centralised Computing](../book/part5_ch29_zonal_centralised.md) | Label shipped/experimental images; keep the operating-model context separate from product claims. |
| Prototype results (W-C) | [Chapter 25 — Existing Automation Approaches](../book/part4_ch25_existing_automation.md), [Chapter 18 — Toolchain and Interoperability Problems](../book/part3_ch18_toolchain_interop_problems.md) | Add measured integration evidence and remaining gateway gaps. |
| Evidence/qualification results (W-D) | [Chapter 22 — Quality, Safety and Cybersecurity](../book/part3_ch22_quality_safety_cybersecurity.md), [Chapter 12 — HIL, Vehicle Testing and Certification](../book/part2_ch12_hil_vehicle_certification.md) | Distinguish tool confidence, conformance and certification; no promotion of process evidence. |
| Skills and economics results (W-E) | [Chapter 19 — Human Skill Gaps](../book/part3_ch19_human_skill_gaps.md), [Chapter 21 — Time, Cost and Productivity](../book/part3_ch21_time_cost_productivity.md), [Chapter 34 — Future Workforce](../book/part5_ch34_future_workforce.md) | Add measured data or explicit projection labels. |
| Consolidated gaps and unanswered items | [Chapter 38 — Unsolved and Underserved Problems](../book/part6_ch38_unsolved_underserved.md), [Chapter 42 — Insufficient Solutions](../book/part7_ch42_insufficient_solutions.md), [Chapter 44 — Opportunities](../book/part7_ch44_opportunities.md), [Chapter 45 — Open Research Questions](../book/part7_ch45_open_research_questions.md) | Carry forward unresolved Section 7 questions. |
| Index/status housekeeping | [Book index](../book/INDEX.md), [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md), [TASK_COVERAGE.md](../TASK_COVERAGE.md), [topic index](./README.md) | Keep the next-generation pointer, problem-ID reconciliation and coverage notes current. |

## 7. Open research questions

1. Which named AUTOSAR Classic release, if any, does the OpenBSW ICC1 add-on map to, and does any conformance or interoperability certificate exist (B01)?
2. What are the stable coverage figures and their exact scope for OpenBSW (B02)?
3. Has any OpenBSW functional-safety or cybersecurity evidence been published, and what is the current upstream security-module set (B03, B04, B07)?
4. Is `2027-01` a planned or tagged OpenBSW release, and which 2025 roadmap items have since landed (B05, B09)?
5. Which v1.0.0 date is authoritative for S-CORE, and which per-module maturity labels apply (B10, B13)?
6. Do the reported interim-audit counts hold against the audit summary, and is S-CORE formally an EFFSP Functional Safety Project (B14, B15)?
7. What is the precise meaning of feature-level `ASIL_B` and `safety: QM` metadata, and how is it kept distinct from a product claim (B16)?
8. Has any ISO/SAE 21434 audit completed, and which role wording is supported for the hardware showcase (B17, B18)?
9. What does S-CORE Verified actually certify or evidence, and can its suite be used as reproducible conformance evidence across distributions (D3)?
10. Which measured success budgets should govern C1–C3, and who agrees them?
11. Do the projected economic benefits survive checking against the underlying study, and what is the measured maintenance cost of a pinned open stack (B22, E1)?
12. How concentrated is maintenance, and what ownership model keeps safety evidence and maintenance responsibilities explicit (E2, E3)?
13. Which `TODO(author)` markers in NG3–NG7 remain unanswered once those documents are available?

## Sources (accessed 2026-12-20)

- [NG0 — Scope, method and link to the book](./NG0_scope_method.md) — binding evidence rules, corpus scale and book bridge used throughout.
- [NG1 — Eclipse OpenBSW](./NG1_openbsw.md) — OpenBSW module inventory, release/status detail and 11 `TODO(author)` markers feeding W-B.
- [NG2 — Eclipse S-CORE](./NG2_score.md) — S-CORE 1.0 status, interim process assessment, Verified project and 35 `TODO(author)` markers feeding W-B.
- [Next-generation topic index](./README.md) — planned NG3–NG7 document IDs and their assigned questions.
- [Book index](../book/INDEX.md) — 45-chapter status and next-generation pointer.
- [TASK_COVERAGE.md](../TASK_COVERAGE.md) and [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md) — corpus coverage and 505-distinct-problem-ID reconciliation.
- [toolchain_map.md](../artefacts/toolchain_map.md) — existing open-stack coverage rows to be refreshed.
- Eclipse OpenBSW project page — https://projects.eclipse.org/projects/automotive.openbsw — project scope, state and licence (cited in NG1).
- Eclipse OpenBSW repository — https://github.com/eclipse-openbsw/openbsw — module layout, build and CI (cited in NG1).
- Eclipse OpenBSW metrics — https://metrics.eclipse.org/projects/automotive.openbsw/ — committer activity, health KPIs and "no releases found" (cited in NG1).
- OpenBSW 2026-10 and 2027-01 release notes — https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/doc/release_notes/2026-10.md and https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/doc/release_notes/2027-01.md — release status questions B05/B09 (cited in NG1).
- Eclipse S-CORE project page — https://projects.eclipse.org/projects/automotive.score — aim, Incubating state, standards framing (cited in NG2).
- S-CORE v1.0.0 release note — https://eclipse-score.github.io/reference_integration/v1.0.0/releases/release_note_score_v1_0.html — disclaimers, quality statement and deferred scope (cited in NG2).
- S-CORE project roadmap — https://eclipse.dev/score/roadmap.html — shipped/date and gate information (cited in NG2).
- Foundation 1.0 announcement — https://newsroom.eclipse.org/news/announcements/automotive-industry-delivers-landmark-open-source-software-platform-eclipse-s — "safety-certifiable" framing, Verified project and projection labels (cited in NG2).
- Eclipse S-CORE Verified project page — https://projects.eclipse.org/projects/automotive.score-verified — versioned conformance suite purpose (cited in NG2).
- Eclipse Foundation Functional Safety Process — https://www.eclipse.org/projects/effsp/ — assessment versus certification route (cited in NG2).
- VDA MoU press release — https://www.vda.de/en/press/press-releases/2025/250624_PM_Automotive_industry_signs_Memorandum_of_Understanding — "preparation for certification" framing (cited in NG2).
- Foundation/VDA MoU expansion announcement — https://newsroom.eclipse.org/news/announcements/automotive-innovation-through-open-collaboration-momentum-builds-around-open — signatory count and economic projections (cited in NG2).
- Eclipse SDV year-in-review — https://eclipsesdv.org/blogs/a-year-in-review-and-a-bold-look-ahead-to-2026/ — audits-in-progress wording and framework-assessment framing (cited in NG2).

---
*End of NG8.* See also: [Next-generation research index](./README.md) | [NG0 scope and method](./NG0_scope_method.md) | [NG1 OpenBSW](./NG1_openbsw.md) | [NG2 S-CORE](./NG2_score.md) | [NG3 AUTOSAR CP/AP](./NG3_autosar_cp_ap.md) | [NG4 Automotive Linux](./NG4_automotive_linux.md) | [NG5 toolchain](./NG5_open_toolchain.md) | [NG6 architecture](./NG6_target_architecture.md) | [NG7 problem records](./NG7_problem_records.md) | [NG9 use cases](./NG9_feature_use_cases.md) | [NG10 techniques](./NG10_techniques.md) | [Research master index](../README.md) | [Book index](../book/INDEX.md)
