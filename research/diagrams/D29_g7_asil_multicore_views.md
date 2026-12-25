---
id: D29_g7_asil_multicore_views
title: "D29 — G7 ASIL/Mixed-Criticality View/Mapping Coverage Flow"
type: reference
summary: "Mapping and coverage flow for G7 ASIL and mixed-criticality view IDs, showing how KNOWLEDGE_INDEX titles resolve through G7 stubs to canonical W7 records."
layer: safety
tags: [documentation, safety/iso26262, safety/asil, architecture/mixed-criticality, architecture/multicore]
platform: []
status: draft
confidence: needs-verification
related:
  - {id: G7_asil_mixed_criticality, rel: source}
  - {id: W7_asil_mixed_criticality_multicore, rel: see-also}
  - {id: D22_w7_asil_multicore, rel: see-also}
last_reviewed: "2026-12-22"
---

# D29 — G7 ASIL/Mixed-Criticality View/Mapping Coverage Flow

## Purpose

This diagram summarizes G7 as a materialized view/mapping file: it shows how G7-001..G7-010 restate W7-001..W7-010 one-for-one, and how readers should resolve titles and evidence through the canonical W7 records. It is grounded in G7's mapping table and stubs, not new evidence.

## Diagram 1 — Main mapping / coverage flow (G7 view to canonical W7)

```mermaid
flowchart LR
    KI["KNOWLEDGE_INDEX.md<br/>lists G7 IDs title-only"] --> G7["G7_asil_mixed_criticality.md<br/>materialized view/mapping"]

    subgraph MAP["One-for-one restatements (G7 -> W7)"]
        A["G7-001..G7-004<br/>ASIL A-D implication sets"] --> W1["W7-001..W7-004"]
        B["G7-005<br/>QM obligations/limits/misuse"] --> W2["W7-005"]
        C["G7-006..G7-008<br/>FFI: memory, timing, execution/control-flow"] --> W3["W7-006..W7-008"]
        D["G7-009<br/>QM-ASIL coupling / common-cause paths"] --> W4["W7-009"]
        E["G7-010<br/>SWC partitioning by ASIL"] --> W5["W7-010"]
    end

    G7 --> MAP
    W1 --> CANON["Canonical W7_asil_mixed_criticality_multicore.md<br/>full records + evidence"]
    W2 --> CANON
    W3 --> CANON
    W4 --> CANON
    W5 --> CANON

    RULE["Coverage rule:<br/>no separate evidence set in G7.<br/>Where wording differs, canonical W7 heading controls."]:::note
    G7 -.-> RULE
    RULE -.-> CANON

    classDef note fill:#eef6ff,stroke:#4a78a8,color:#333;
```

## Diagram 2 — Condition / solution path (safe use of G7 view IDs)

```mermaid
flowchart TD
    IN["Need to cite or navigate a G7 ID"] --> FOUND{"G7 mapping/stub exists?"}
    FOUND -- "No" --> FIX["Stop: do not infer mapping<br/>verify against KNOWLEDGE_INDEX and W7 source"]:::risk
    FOUND -- "Yes" --> READ["Read G7 row/stub<br/>relationship = restatement"]
    READ --> OPEN["Open canonical W7 anchor"]
    OPEN --> CHECK{"Title/wording differs from W7?"}
    CHECK -- "Yes" --> CANON["Use canonical W7 heading and record content"]
    CHECK -- "No" --> CANON
    CANON --> NEED{"Need evidence, ASIL claim,<br/>or implementation decision?"}
    NEED -- "Yes" --> VERIFY["Use W7 canonical evidence/context<br/>treat G7 as navigation only"]
    NEED -- "No" --> TRACE["Use G7 as index/navigation trace"]
    VERIFY --> OUT["Traceable reference:<br/>G7 ID -> W7 canonical record"]
    TRACE --> OUT

    classDef risk fill:#fff3cd,stroke:#d39e00,color:#333;
```

## Source basis

- [G7 — ASIL and Mixed-Criticality Waves (View of W7)](../G7_asil_mixed_criticality.md) (mapping table, anchored stubs, coverage note)

## Notes

- G7-001..G7-010 map record-for-record to W7-001..W7-010 (ASIL A-D, QM, FFI memory/timing/execution, QM-ASIL coupling, SWC partitioning by ASIL).
- G7 is a view for navigation/coverage; canonical evidence and full problem records remain in [W7 — ASIL and Mixed-Criticality / Multicore](../W7_asil_mixed_criticality_multicore.md).
- Confidence is `needs-verification` because G7 is draft and marked needs-verification.
