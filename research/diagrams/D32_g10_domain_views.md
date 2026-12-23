---
id: D32_g10_domain_views
title: "D32 - G10 Domain Views (Middleware, Body, Powertrain, AD/ADAS) Mapping"
type: reference
summary: "Mapping/coverage view showing how G10-001..G10-015 restate canonical G5 middleware, body, powertrain, and AD/ADAS records, with overlap context across G9/G10/G11."
layer: cross-domain
tags: [documentation, domain/adas, domain/powertrain, domain/body-comfort, autosar/classic]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D32 - G10 Domain Views (Middleware, Body, Powertrain, AD/ADAS) Mapping

## Purpose

This diagram shows how G10 materializes a subset view of canonical G5 records across Middleware, Body, Powertrain, and AD/ADAS. It is a mapping/coverage orientation view: G10 IDs restate G5 content and claim no separate evidence set.

## Diagram 1 - G10 to canonical G5 mapping and coverage

```mermaid
flowchart LR
    KI["KNOWLEDGE_INDEX.md<br/>(lists G10 IDs title-only)"] --> G10["G10_domain_views.md<br/>materialized subset view"]

    subgraph MW["Middleware (G10-001..004)"]
        G10001["G10-001 -> G5-001"]
        G10002["G10-002 -> G5-002"]
        G10003["G10-003 -> G5-003"]
        G10004["G10-004 -> G5-004"]
    end
    subgraph BD["Body (G10-005..008)"]
        G10005["G10-005 -> G5-005"]
        G10006["G10-006 -> G5-006"]
        G10007["G10-007 -> G5-007"]
        G10008["G10-008 -> G5-008"]
    end
    subgraph PT["Powertrain (G10-009..012)"]
        G10009["G10-009 -> G5-009"]
        G10010["G10-010 -> G5-010"]
        G10011["G10-011 -> G5-011"]
        G10012["G10-012 -> G5-012"]
    end
    subgraph AD["AD/ADAS (G10-013..015)"]
        G10013["G10-013 -> G5-013"]
        G10014["G10-014 -> G5-014"]
        G10015["G10-015 -> G5-015"]
    end

    G10 --> MW
    G10 --> BD
    G10 --> PT
    G10 --> AD

    MW -->|"subset view / no separate evidence"| G5A["G5-001..G5-004 canonical"]
    BD -->|"subset view / no separate evidence"| G5B["G5-005..G5-008 canonical"]
    PT -->|"subset view / no separate evidence"| G5C["G5-009..G5-012 canonical"]
    AD -->|"subset view / no separate evidence"| G5D["G5-013..G5-015 canonical"]

    G5A & G5B & G5C & G5D --> G5["G5_domain_deep_dive.md<br/>canonical evidence lives here"]
```

## Diagram 2 - Coverage/overlap relationship across domain views

```mermaid
flowchart TB
    G5["G5_domain_deep_dive.md<br/>canonical standalone records (G5-001..G5-015+)"]

    subgraph Coverage["G10 coverage by domain"]
        direction LR
        M["Middleware<br/>G5-001..004 (4)"]
        B["Body<br/>G5-005..008 (4)"]
        P["Powertrain<br/>G5-009..012 (4)"]
        A["AD/ADAS<br/>G5-013..015 (3)"]
    end

    G10["G10 view (this file)<br/>15 mapped IDs"] --> M
    G10 --> B
    G10 --> P
    G10 --> A
    M & B & P & A --> G5

    G9["G9 view<br/>covers G5-005..010 only"] -. "overlaps Body + part of Powertrain" .-> G10
    G11["G11 view<br/>covers G5-001..003,005..007,009..010"] -. "overlaps MW/Body/Powertrain subset" .-> G10

    NOTE["Intentional overlap: same canonical G5 record<br/>may appear in multiple views.<br/>Canonical heading/evidence controls."]:::note
    G5 --- NOTE

    classDef note fill:#fff8dc,stroke:#999,stroke-dasharray: 4 2;
```

## Source basis

- [G10 - Domain Views: Middleware, Body, Powertrain, AD/ADAS (View of G5)](../G10_domain_views.md)
- [G5 - Domain Deep Dive (canonical records)](../G5_domain_deep_dive.md)
- [KNOWLEDGE_INDEX](../KNOWLEDGE_INDEX.md)
- [G9 - Domain Views (overlapping view)](../G9_domain_views.md)
- [G11 - Domain Views (overlapping view)](../G11_domain_views.md)

## Reading rule

This is a mapping/coverage view of G10, not new evidence. G10 IDs claim no separate evidence set; follow the linked canonical G5 record for full evidence and caveats.

## See also

- [D31 - G9 Domain Views Mapping](D31_g9_domain_views.md)
- [D33 - G11 Domain Views Mapping](D33_g11_domain_views.md)

*End of D32.*
