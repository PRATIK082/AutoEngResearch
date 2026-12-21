---
id: NG_INDEX
title: "Next-Generation Open Automotive Software — Research Topic Index"
type: index
summary: "Index for open-source platforms, AUTOSAR, Automotive Linux and open toolchain research extending the book."
layer: open-platform
tags: [open-platform, next-gen/overview, documentation, process/toolchain]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# Next-Generation Open Automotive Software — Research Topic Index

**Opened:** 2026-12-20 · **Branch:** `research/next-gen-open-automotive-software` · **Status:** research in progress

This topic extends *The State of Automotive Software Engineering* with forward-looking, primary-sourced research into building a new generation of automotive software from open-source components, together with AUTOSAR Classic/Adaptive and Automotive Linux. It is linked to the book, not a replacement for it: read [NG0 — Scope, method and link to the book](./NG0_scope_method.md) first.

## Documents

| ID | Document | Question it answers |
|---|---|---|
| NG0 | [Scope and method](./NG0_scope_method.md) | What is in scope, what evidence rules apply, how this links to the 45-chapter book |
| NG1 | [Eclipse OpenBSW](./NG1_openbsw.md) | What the open Classic-basic-software platform actually implements and what it lacks |
| NG2 | [Eclipse S-CORE](./NG2_score.md) | What the open safety-oriented vehicle core delivers, its process status and roadmap |
| NG3 | [AUTOSAR CP/AP current state](./NG3_autosar_cp_ap.md) | What the standards provide in 2026 (CAPI, Rust, R26-11) and where open stacks align or diverge |
| NG4 | [Automotive Linux](./NG4_automotive_linux.md) | What AGL, AutoSD, Yocto, PREEMPT_RT and virtualization offer as the Linux pillar |
| NG5 | [Open toolchain inventory](./NG5_open_toolchain.md) | Which open-source tools exist per lifecycle stage and where the toolchain still breaks |
| NG6 | [Target architecture synthesis](./NG6_target_architecture.md) | How the pieces could be assembled into a coherent next-generation open stack (evidence-bound) |
| NG7 | [Problem records](./NG7_problem_records.md) | The 24-field records for next-generation open-stack gaps |
| NG8 | [Research roadmap](./NG8_roadmap.md) | What must be researched, measured or built next |
| NG9 | [Feature use cases](./NG9_feature_use_cases.md) | 10 concrete features (zonal body+OTA, ADAS service, HPC cockpit, diagnostics gateway, fleet OTA, secure boot, AI-perception V&V, signal→service migration, Linux IVI) and the patterns they use |
| NG10 | [Engineering techniques](./NG10_techniques.md) | 10 reusable techniques with a spec / open-implementation / evidence maturity matrix |

**Status (2026-12-20):** all 10 documents drafted from primary sources; one significant update to the existing book is that Eclipse S-CORE shipped **v1.0.0** (release note 2026-12-14, foundation announcement 15 Dec 2026), superseding the book's 0.5-alpha / "1.0 planned" note in [Chapter 24](../book/part4_ch24_opensource_tools.md); the v1.0 release still carries an incomplete safety package and no product certification (NG2). No claim in this topic is a certification or production-readiness claim.

## Evidence discipline

Every document carries a `## Sources (accessed 2026-12-20)` section with real primary URLs, labels facts vs vendor/roadmap claims, and uses `TODO(author)` where no verifiable evidence exists. No statistics, dates or certifications are invented; company names in prose are replaced by OEM / Tier-1 / Tier-2 roles (project names, standards bodies and URLs are kept).

## Links to the existing research

- [Book index](../book/INDEX.md) (45 complete chapters; new-topic pointer added 2026-12-20)
- [Research master index](../README.md)
- [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md) — 505 distinct problem IDs
- [Chapter 8 — AUTOSAR and Middleware](../book/part2_ch8_autosar_middleware.md), [Chapter 24 — Open-Source Tools](../book/part4_ch24_opensource_tools.md), [Chapter 27 — Limitations](../book/part4_ch27_limitations_existing_solutions.md)

---
*End of topic index.* See also: [NG0 scope and method](./NG0_scope_method.md) | [Research master index](../README.md)
