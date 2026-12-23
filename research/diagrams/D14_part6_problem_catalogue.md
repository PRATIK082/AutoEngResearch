---
id: D14_part6_problem_catalogue
title: "D14 — Part VI Problem Catalogue and Root-Cause Diagram"
type: reference
summary: "Part VI flow from problem catalogue to root causes, dependencies, findings, and research backlog."
layer: cross-domain
tags: [documentation, next-gen/gaps, process/toolchain]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D14 — Part VI Problem Catalogue and Root-Cause Diagram

## Purpose

This diagram set summarizes Part VI's problem-discovery consolidation: the catalogue of problem records is analyzed for root causes, mapped for cross-domain dependencies, and consolidated into findings. It also shows how unsolved/underserved problems and emerging challenges feed back into the research backlog. The diagrams are orientation aids only; they do not add evidence or claims beyond the cited Part VI chapters.

## Diagram 1 — Catalogue to consolidated findings flow

```mermaid
flowchart LR
    P["Problem records<br/>(W1-W7, G1-G5, G8-new; 412 standalone + 93 view IDs)"] --> C["Ch35 Problem Catalogue<br/>Canonical IDs, scope, evidence tiers"]
    C --> RC["Ch36 Root-Cause Analysis<br/>5 Whys / fishbone / FMEA / FTA<br/>RC-1..RC-8"]
    RC --> DM["Ch37 Cross-Domain Dependency Mapping<br/>Propagation, blast radius, boundaries"]
    DM --> CF["Ch40 Consolidated Findings<br/>Headline finding, impact, gaps, unknowns"]
    C -. "grouped IDs / themes" .-> DM
    RC -. "root-cause families" .-> CF
    CF -. "input to Part VII conclusions" .-> NA["Research actions / next decisions"]
```

## Diagram 2 — Unsolved and emerging challenges feed the research backlog

```mermaid
flowchart TD
    CF["Ch40 Consolidated Findings"] --> U["Ch38 Unsolved & underserved problems<br/>U-01..U-12 + G-series / Part V gaps"]
    CF --> E["Ch39 Emerging challenges (next 5-10 years)<br/>Centralisation, OTA lifecycle, AI, obsolescence,<br/>connectivity/data, EV energy/thermal"]
    U --> B["Research backlog / open questions"]
    E --> B
    B --> RA["Research actions<br/>Verify, quantify, prototype, standardise"]
    RA --> NG["Next-generation agenda / solution evaluation<br/>(after evidence)"]
    NG -. "new evidence / field signals" .-> CF
    U -. "structural gaps" .-> RC["Ch36 root-cause families (RC-1..RC-8)"]
    E -. "amplifies existing catalogue IDs" .-> C["Ch35 Problem Catalogue"]
```

## Source basis

- Catalogue scope and IDs: [Part VI — Chapter 35: Automotive Engineering Problem Catalogue](../book/part6_ch35_problem_catalogue.md)
- Root-cause methods and families: [Part VI — Chapter 36: Root-Cause Analysis](../book/part6_ch36_root_cause_analysis.md)
- Dependency/propagation maps: [Part VI — Chapter 37: Cross-Domain Dependency Mapping](../book/part6_ch37_cross_domain_dependency.md)
- Unsolved/underserved gaps: [Part VI — Chapter 38: Unsolved and Underserved Problems](../book/part6_ch38_unsolved_underserved.md)
- Emerging challenges: [Part VI — Chapter 39: Emerging Industry Challenges](../book/part6_ch39_emerging_challenges.md)
- Consolidated synthesis: [Part VI — Chapter 40: Consolidated Research Findings](../book/part6_ch40_consolidated_findings.md)

## Reading rule

These diagrams summarize Part VI chapters only. They do not create new problem IDs, counts, or evidence. Use the linked chapters for canonical records, confidence, and open questions.

## See also

- [Research Diagrams Index](./README.md)
- [Part VI — Chapter 35: Automotive Engineering Problem Catalogue](../book/part6_ch35_problem_catalogue.md)
- [Part VI — Chapter 36: Root-Cause Analysis](../book/part6_ch36_root_cause_analysis.md)
- [Part VI — Chapter 37: Cross-Domain Dependency Mapping](../book/part6_ch37_cross_domain_dependency.md)
- [Part VI — Chapter 38: Unsolved and Underserved Problems](../book/part6_ch38_unsolved_underserved.md)
- [Part VI — Chapter 39: Emerging Industry Challenges](../book/part6_ch39_emerging_challenges.md)
- [Part VI — Chapter 40: Consolidated Research Findings](../book/part6_ch40_consolidated_findings.md)

*End of D14.*
