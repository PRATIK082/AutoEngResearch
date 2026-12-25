---
id: D33_g11_domain_views
title: "D33 - G11 Domain Views (Middleware, Body, Powertrain) Mapping"
type: reference
summary: "Mapping/coverage view showing how G11-001..G11-008 restate selected canonical G5 middleware, body, and powertrain records, with overlap context across G9/G10/G11."
layer: cross-domain
tags: [documentation, domain/body-comfort, domain/powertrain, autosar/classic]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D33 - G11 Domain Views (Middleware, Body, Powertrain) Mapping

## Purpose

This diagram shows how G11 materializes a subset view of canonical G5 records for Middleware, Body, and Powertrain. It is a mapping/coverage orientation view: G11 IDs restate G5 content and claim no separate evidence set. G5-004, G5-008, and G5-011 onward are outside this view.

## Diagram 1 - G11 to canonical G5 mapping and coverage

```mermaid
flowchart LR
    KI["KNOWLEDGE_INDEX.md<br/>(lists G11 IDs title-only)"] --> G11["G11_domain_views.md<br/>materialized subset view"]

    subgraph MW["G11 Middleware view"]
        G11001["G11-001 signal-service gateway<br/>correctness and timing"]
        G11002["G11-002 time synchronisation and<br/>deterministic communication"]
        G11003["G11-003 service versioning and<br/>mixed-version fleet coexistence"]
    end

    subgraph BD["G11 Body view"]
        G11004["G11-004 BCM consolidation,<br/>I/O abstraction, load control"]
        G11005["G11-005 access/security vs safety<br/>and power-state timing"]
        G11006["G11-006 variant explosion across trims<br/>and personalization data"]
    end

    subgraph PT["G11 Powertrain view"]
        G11007["G11-007 EMS/TCM/aftertreatment<br/>coordination and torque path"]
        G11008["G11-008 ASIL-C/D torque monitoring<br/>and OBD interplay"]
    end

    G11 --> MW
    G11 --> BD
    G11 --> PT

    G11001 -->|"subset view / no separate evidence"| G5001["G5-001 (canonical)"]
    G11002 -->|"subset view / no separate evidence"| G5002["G5-002 (canonical)"]
    G11003 -->|"subset view / no separate evidence"| G5003["G5-003 (canonical)"]
    G11004 -->|"subset view / no separate evidence"| G5005["G5-005 (canonical)"]
    G11005 -->|"subset view / no separate evidence"| G5006["G5-006 (canonical)"]
    G11006 -->|"subset view / no separate evidence"| G5007["G5-007 (canonical)"]
    G11007 -->|"subset view / no separate evidence"| G5009["G5-009 (canonical)"]
    G11008 -->|"subset view / no separate evidence"| G5010["G5-010 (canonical)"]

    G5001 & G5002 & G5003 & G5005 & G5006 & G5007 & G5009 & G5010 --> G5["G5_domain_deep_dive.md<br/>canonical evidence lives here"]
```

## Diagram 2 - Coverage boundaries and overlap context

```mermaid
flowchart TB
    G5["G5_domain_deep_dive.md canonical records"]

    subgraph Covered["Covered by G11 (8 records)"]
        C1["G5-001, G5-002, G5-003"]
        C2["G5-005, G5-006, G5-007"]
        C3["G5-009, G5-010"]
    end

    subgraph Outside["Outside G11 (not in this view)"]
        O1["G5-004 middleware cross-domain lesson"]
        O2["G5-008 body cross-domain lesson"]
        O3["G5-011 onward (powertrain/calibration/ADAS etc.)"]
    end

    G11["G11 view (this file)"] --> Covered
    Covered --> G5
    Outside -. "exists in canonical G5 / other views" .-> G5

    G9["G9 view<br/>G5-005..G5-010"] -. "shares 5 records; G9 also includes G5-008" .-> G11
    G10["G10 view<br/>G5-001..G5-015"] -. "superset coverage over G11 scope" .-> G11

    NOTE["Intentional overlap. Canonical G5 heading/evidence controls."]:::note
    G5 --- NOTE

    classDef note fill:#fff8dc,stroke:#999,stroke-dasharray: 4 2;
```

## Source basis

- [G11 - Domain Views: Middleware, Body, Powertrain (View of G5)](../G11_domain_views.md)
- [G5 - Domain Deep Dive (canonical records)](../G5_domain_deep_dive.md)
- [KNOWLEDGE_INDEX](../KNOWLEDGE_INDEX.md)
- [G9 - Domain Views (overlapping view)](../G9_domain_views.md)
- [G10 - Domain Views (overlapping view)](../G10_domain_views.md)

## Reading rule

This is a mapping/coverage view of G11, not new evidence. G11 IDs claim no separate evidence set; follow the linked canonical G5 record for full evidence and caveats.

## See also

- [D31 - G9 Domain Views Mapping](D31_g9_domain_views.md)
- [D32 - G10 Domain Views Mapping](D32_g10_domain_views.md)

*End of D33.*
