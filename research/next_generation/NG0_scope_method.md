---
id: NG0_scope_method
title: "NG0 — Next-Generation Open Automotive Software: Scope, Method and Link to the Research Book"
type: report
summary: "Scope, evidence rules and reading path for the next-generation open automotive software research topic."
layer: open-platform
tags: [open-platform, next-gen/overview, process/tooling, documentation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG0 — Next-Generation Open Automotive Software: Scope, Method and Link to the Research Book

## 1. Purpose

This topic investigates whether and how a new generation of automotive software can be built from open-source platforms and tools, in combination with AUTOSAR Classic Platform (CP), AUTOSAR Adaptive Platform (AP), and Automotive Linux. It is a forward-looking research area that **extends** — and does not replace — the problem-discovery research in *The State of Automotive Software Engineering* (45 chapters, 412 standalone problem records, 93 view/restated IDs).

The question is deliberately practical: if the industry problems catalogued in the existing book (tool lock-in, ARXML fragility, platform churn, validation scaling, safety evidence cost, skills shortage) are to be addressed by an open stack, what actually exists today, what is only announced, and what is missing?

## 2. Scope

| Dimension | In scope | Out of scope (linked, not duplicated) |
|---|---|---|
| Basic software | Eclipse OpenBSW, Eclipse S-CORE (NG1, NG2) | Proprietary BSW products (treated as role-labelled comparators in the existing book) |
| Standards | AUTOSAR CP/AP current releases, Foundation, CAPI, Rust bindings (NG3) | Full reproduction of AUTOSAR specifications |
| Operating systems | Automotive Grade Linux, AutoSD, PREEMPT_RT, Yocto, virtualization (NG4) | QNX/Android-specific internal roadmaps |
| Toolchain | Open-source ARXML, modelling, requirements, static analysis, build/CI, test/simulation, OTA tools (NG5) | Vendor tool qualification kits |
| Synthesis | Evidence-bound target architecture and roadmap (NG6, NG7, NG8) | Claims that a production-certified open stack already exists |

## 3. Evidence rules (binding for all NG documents)

1. **Primary sources first:** project sites, official repositories, release notes, foundation/standards-body pages, issue trackers. Media and blog coverage is used only to locate primary sources or is labelled as such.
2. **Access date:** every document ends with `## Sources (accessed 2026-12-20)` listing real URLs with one-line annotations.
3. **No invented facts:** no statistics, dates, quotations, versions or sources are created. Where a source was inaccessible (e.g. HTTP 403) or a claim is unverified, the document says so and adds `TODO(author)`.
4. **Facts vs claims:** upstream code/releases are reported as upstream facts; distro/vendor statements are labelled vendor claims; association roadmaps are labelled planned/target dates, not achievements.
5. **Safety and certification:** absence of certification evidence is never converted into a certification claim. An "audit in progress" statement stays "in progress".
6. **Company-name rule:** prose uses OEM / Tier-1 / Tier-2 roles; no company names in prose. Project names, product names, standards bodies (AUTOSAR, ISO, UNECE, Eclipse Foundation, Linux Foundation) and citation URLs are kept.
7. **Copyright:** sources are summarised in original language; no standard or project document is reproduced verbatim.

## 4. Relationship to the existing book

The existing book establishes *what is wrong*; this topic investigates *what an open next generation could be built from*. The bridging links are:

- [Chapter 8 — AUTOSAR and Middleware Engineering](../book/part2_ch8_autosar_middleware.md) — CP/AP dual-platform reality, CAPI and R26-11 updates.
- [Chapter 24 — Open-Source Engineering Tools](../book/part4_ch24_opensource_tools.md) — existing OpenBSW/S-CORE/AGL treatment; NG1/NG2/NG4 deepen it with primary-source data.
- [Chapter 27 — Limitations of Existing Solutions](../book/part4_ch27_limitations_existing_solutions.md) — why open stacks are not yet like-for-like production substitutes.
- [Chapter 28 — Software-Defined Vehicles](../book/part5_ch28_sdv.md) — operating-model context for continuous updates.
- [Chapter 29 — Zonal and Centralised Computing](../book/part5_ch29_zonal_centralised.md) — hardware topology context.
- [Chapter 31 — Agentic Engineering Systems](../book/part5_ch31_agentic_systems.md) and [Chapter 33 — Autonomous Engineering Workflows](../book/part5_ch33_autonomous_workflows.md) — automation boundaries that an open toolchain must respect.
- [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md) and [W4_toolchain_standards.md](../W4_toolchain_standards.md#w4-025) — the problem records that motivate this topic.

## 5. Reading path

1. Read [NG1](./NG1_openbsw.md) and [NG2](./NG2_score.md) for what the two open platforms actually are.
2. Read [NG3](./NG3_autosar_cp_ap.md) for what the AUTOSAR standards provide and where open implementations align or diverge.
3. Read [NG4](./NG4_automotive_linux.md) for the Linux pillar.
4. Read [NG5](./NG5_open_toolchain.md) for the available tools.
5. Read [NG6](./NG6_target_architecture.md) for the synthesis, then [NG7](./NG7_problem_records.md) for the open problems and [NG8](./NG8_roadmap.md) for the research roadmap.

No conclusion in this topic should be read as a safety certification or a production-readiness claim unless the linked primary source explicitly says so.

---
*End of NG0.* See also: [Next-generation research index](./README.md) | [Research master index](../README.md) | [Book index](../book/INDEX.md)
