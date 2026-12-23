---
id: D11_part3_problem_investigation
title: "D11 — Part III Problem Investigation Diagram"
type: reference
summary: "Taxonomy and propagation flow of Part III automotive software problems into quality, safety, and cybersecurity risk."
layer: cross-domain
tags: [documentation, next-gen/gaps, process/toolchain, safety/iso26262]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D11 — Part III Problem Investigation Diagram

This diagram note summarises how Part III groups automotive software problems and how those problem categories propagate into quality, safety, and cybersecurity risk. It is a synthesis of the Part III chapters; it does not add new evidence, statistics, or cost figures.

## Scope and source basis

- [Part III Ch14 — Technical Problems](../book/part3_ch14_technical_problems.md)
- [Part III Ch15 — Architecture Problems](../book/part3_ch15_architecture_problems.md)
- [Part III Ch16 — Integration Problems](../book/part3_ch16_integration_problems.md)
- [Part III Ch17 — Testing and Validation Problems](../book/part3_ch17_testing_validation_problems.md)
- [Part III Ch18 — Toolchain and Interoperability Problems](../book/part3_ch18_toolchain_interop_problems.md)
- [Part III Ch19 — Human Skill and Knowledge Gaps](../book/part3_ch19_human_skill_gaps.md)
- [Part III Ch20 — Organisational and Supplier Problems](../book/part3_ch20_organisational_supplier_problems.md)
- [Part III Ch21 — Time, Cost, and Productivity Problems](../book/part3_ch21_time_cost_productivity.md)
- [Part III Ch22 — Quality, Safety, and Cybersecurity Problems](../book/part3_ch22_quality_safety_cybersecurity.md)

## 1) Problem-category taxonomy

```mermaid
flowchart TB
    P3[Part III problem investigation] --> TECH[Technical problems\nCh14]
    P3 --> ARCH[Architecture problems\nCh15]
    P3 --> INT[Integration problems\nCh16]
    P3 --> TEST[Testing and validation problems\nCh17]
    P3 --> TOOL[Toolchain and interoperability problems\nCh18]
    P3 --> SKILL[Human skill and knowledge gaps\nCh19]
    P3 --> ORG[Organisational and supplier problems\nCh20]
    P3 --> TCP[Time, cost, and productivity problems\nCh21]
    P3 --> QSC[Quality, safety, and cybersecurity problems\nCh22]

    TECH --> TECH1[Hardware/silicon constraints\nreal-time/control limits\nlow-level code quality]
    ARCH --> ARCH1[Authority and source-of-truth gaps\ntiming/resource predictability\nplatform consolidation complexity]
    INT --> INT1[Handoff and contract mismatch\nvariant/config drift\ncross-domain coupling]
    TEST --> TEST1[Fidelity and coverage gaps\nscarce benches/environments\nlate or invalid evidence]
    TOOL --> TOOL1[Fragmented toolchain\nARXML/format drift\ntraceability and evidence friction]
    SKILL --> SKILL1[Scarce combined profiles\ntacit knowledge concentration\nAI/governance boundaries]
    ORG --> ORG1[Ownership and boundary misalignment\nsupplier/OEM coordination gaps\nprocess and incentive conflict]
    TCP --> TCP1[Late discovery rework\nqueueing and capacity limits\nschedule/cost pressure]
    QSC --> QSC1[Defect escape\nhazard and assurance gaps\nvulnerability and compliance exposure]
```

**Notes:** The nine categories mirror Part III chapters Ch14–Ch22. Sub-themes are compact summaries of chapter scope, not exhaustive inventories.

## 2) Problem propagation into quality, safety, and cyber risk

```mermaid
flowchart LR
    subgraph UP[Upstream problem categories]
        TECH[Technical\nCh14]
        ARCH[Architecture\nCh15]
        INT[Integration\nCh16]
        TEST[Testing/validation\nCh17]
        TOOL[Toolchain/interop\nCh18]
        SKILL[Skills/knowledge\nCh19]
        ORG[Org/supplier\nCh20]
        TCP[Time/cost/productivity\nCh21]
    end

    subgraph MECH[Propagation mechanisms]
        REQ[Ambiguous or drifting requirements/contracts]
        CFG[Configuration/version/variant drift]
        COUPLE[Hidden coupling and interface mismatch]
        LATE[Late detection and scarce verification capacity]
        EVD[Missing or weak traceability/evidence]
        HUMAN[Manual workaround and knowledge bottleneck]
    end

    subgraph RISK[Risk outcomes]
        QUAL[Quality risk\ndefects, regressions, rework]
        SAFE[Safety risk\nhazard exposure, assurance gap]
        CYBER[Cybersecurity risk\nattack surface, weak update/monitoring]
        COMP[Compliance risk\nincomplete or fragile evidence]
    end

    TECH --> COUPLE
    TECH --> LATE
    ARCH --> REQ
    ARCH --> COUPLE
    INT --> REQ
    INT --> CFG
    INT --> COUPLE
    TEST --> LATE
    TEST --> EVD
    TOOL --> CFG
    TOOL --> EVD
    SKILL --> HUMAN
    SKILL --> EVD
    ORG --> REQ
    ORG --> HUMAN
    TCP --> LATE
    TCP --> HUMAN

    REQ --> QUAL
    REQ --> SAFE
    CFG --> QUAL
    CFG --> CYBER
    COUPLE --> QUAL
    COUPLE --> SAFE
    LATE --> QUAL
    LATE --> SAFE
    EVD --> COMP
    EVD --> SAFE
    EVD --> CYBER
    HUMAN --> QUAL
    HUMAN --> COMP

    QUAL --> PROG[Program impact\nscrap/rework, delays, field issues]
    SAFE --> PROG
    CYBER --> PROG
    COMP --> PROG
    PROG --> FB[Feedback: more pressure, shortcuts,\nand deferred fixes]
    FB --> TCP
    FB --> ORG
```

**Notes:** Propagation is often multi-hop (for example, architecture/interface ambiguity can surface as integration defects, then as late safety or compliance evidence gaps). The feedback loop indicates pressure effects described across Part III, not a quantified causal model.

## Evidence and limits

- The taxonomy is grounded in the Part III chapter structure (Ch14–Ch22) and their stated problem-group themes.
- The propagation diagram is a qualitative synthesis: arrows show plausible pathways described by the chapters, not measured frequencies or causal weights.
- No new counts, percentages, cost figures, or certification claims are introduced.
- Chapter material is draft/needs-verification; this diagram inherits that status.

## Cross-references

- [Part III Chapter 14](../book/part3_ch14_technical_problems.md) | [Chapter 15](../book/part3_ch15_architecture_problems.md) | [Chapter 16](../book/part3_ch16_integration_problems.md) | [Chapter 17](../book/part3_ch17_testing_validation_problems.md) | [Chapter 18](../book/part3_ch18_toolchain_interop_problems.md) | [Chapter 19](../book/part3_ch19_human_skill_gaps.md) | [Chapter 20](../book/part3_ch20_organisational_supplier_problems.md) | [Chapter 21](../book/part3_ch21_time_cost_productivity.md) | [Chapter 22](../book/part3_ch22_quality_safety_cybersecurity.md)
- Related diagrams: [D7 Problem to Root-Cause to Solution Decision Flow](./D7_problem_solution_decision.md)
- Diagram index: [README](./README.md)
