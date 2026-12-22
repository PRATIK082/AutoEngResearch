---
id: D31_g9_domain_views
title: "D31 - G9 Domain Views (Body and Powertrain) Mapping"
type: reference
summary: "Mapping/coverage view showing how G9-001..G9-006 restate canonical G5 body and powertrain records, with overlap context across G9/G10/G11."
layer: cross-domain
tags: [documentation, domain/body-comfort, domain/powertrain, autosar/classic]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D31 - G9 Domain Views (Body and Powertrain) Mapping

## Purpose

This diagram shows how G9 materializes a subset view of canonical G5 records for Body and Powertrain. It is a mapping/coverage orientation view: G9 IDs restate G5 content and claim no separate evidence set.

## Diagram 1 - G9 to canonical G5 mapping and coverage

```mermaid
flowchart LR
    KI["KNOWLEDGE_INDEX.md<br/>(lists G9 IDs title-only)"] --> G9["G9_domain_views.md<br/>materialized subset view"]

    subgraph G9B["G9 Body view"]
        G9001["G9-001 BCM consolidation,<br/>I/O abstraction, load control"]
        G9002["G9-002 Access/security vs safety<br/>and power-state timing"]
        G9003["G9-003 Variant explosion across trims<br/>and personalization data"]
        G9004["G9-004 Cross-domain lesson:<br/>quiet domain that stalls vehicle"]
    end

    subgraph G9P["G9 Powertrain view"]
        G9005["G9-005 EMS/TCM/aftertreatment<br/>coordination and torque path"]
        G9006["G9-006 ASIL-C/D torque monitoring<br/>and OBD interplay"]
    end

    G9 --> G9B
    G9 --> G9P

    G9001 -->|"subset view / no separate evidence"| G5005["G5-005 (canonical)"]
    G9002 -->|"subset view / no separate evidence"| G5006["G5-006 (canonical)"]
    G9003 -->|"subset view / no separate evidence"| G5007["G5-007 (canonical)"]
    G9004 -->|"subset view / no separate evidence"| G5008["G5-008 (canonical)"]
    G9005 -->|"subset view / no separate evidence"| G5009["G5-009 (canonical)"]
    G9006 -->|"subset view / no separate evidence"| G5010["G5-010 (canonical)"]

    G5005 & G5006 & G5007 & G5008 & G5009 & G5010 --> G5["G5_domain_deep_dive.md<br/>canonical evidence lives here"]
```

## Diagram 2 - Overlap/relationship context across domain views

```mermaid
flowchart TB
    G5["G5_domain_deep_dive.md<br/>canonical standalone records"]

    subgraph Views["Overlapping subset views (intentional)"]
        G9["G9 (this view)<br/>Body: G5-005..G5-008<br/>Powertrain: G5-009..G5-010"]
        G10["G10 view<br/>Middleware G5-001..004<br/>Body G5-005..008<br/>Powertrain G5-009..012<br/>AD/ADAS G5-013..015"]
        G11["G11 view<br/>Middleware G5-001..003<br/>Body G5-005..007<br/>Powertrain G5-009..010"]
    end

    G9 -->|"restates 6 records"| G5
    G10 -->|"restates 15 records"| G5
    G11 -->|"restates 8 records"| G5

    G9 -. "shares G5-005..G5-010" .-> G10
    G9 -. "shares G5-005..007,009..010<br/>(G5-008 outside G11)" .-> G11
    G10 -. "broader superset context" .-> G11

    NOTE["Rule: where view wording differs,<br/>canonical G5 heading/evidence controls"]:::note
    G5 --- NOTE

    classDef note fill:#fff8dc,stroke:#999,stroke-dasharray: 4 2;
```

## Source basis

- [G9 - Domain Views: Body and Powertrain (View of G5)](../G9_domain_views.md)
- [G5 - Domain Deep Dive (canonical records)](../G5_domain_deep_dive.md)
- [KNOWLEDGE_INDEX](../KNOWLEDGE_INDEX.md)
- [G10 - Domain Views (overlapping view)](../G10_domain_views.md)
- [G11 - Domain Views (overlapping view)](../G11_domain_views.md)

## Reading rule

This is a mapping/coverage view of G9, not new evidence. G9 IDs claim no separate evidence set; follow the linked canonical G5 record for full evidence and caveats.

## See also

- [D32 - G10 Domain Views Mapping](D32_g10_domain_views.md)
- [D33 - G11 Domain Views Mapping](D33_g11_domain_views.md)

*End of D31.*
