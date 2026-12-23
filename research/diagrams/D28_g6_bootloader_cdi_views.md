---
id: D28_g6_bootloader_cdi_views
title: "D28 — G6 CDI Bootloader View/Mapping Coverage Flow"
type: reference
summary: "Mapping and coverage flow for G6 CDI bootloader view IDs, showing how KNOWLEDGE_INDEX titles resolve through G6 stubs to canonical W6 records."
layer: bootloader-flash
tags: [documentation, autosar/classic/bootloader, bootloader, flash, ota, security/secure-boot]
platform: []
status: draft
confidence: needs-verification
related:
  - {id: G6_cdi_bootloader, rel: source}
  - {id: W6_bootloader_flash, rel: see-also}
  - {id: D21_w6_bootloader_flash, rel: see-also}
last_reviewed: "2026-12-22"
---

# D28 — G6 CDI Bootloader View/Mapping Coverage Flow

## Purpose

This diagram summarizes G6 as a materialized view/mapping file: it shows how G6-001..G6-045 (including second-wave restatements) map to canonical W6 bootloader/flash records, and how readers should use the view without treating it as separate evidence. It is grounded in G6's mapping table and stubs, not new evidence.

## Diagram 1 — Main mapping / coverage flow (G6 view to canonical W6)

```mermaid
flowchart LR
    KI["KNOWLEDGE_INDEX.md<br/>lists G6 IDs title-only"] --> G6["G6_cdi_bootloader.md<br/>materialized view/mapping"]

    subgraph WAVE1["First wave: 1:1 restatements"]
        G6A["G6-001..G6-030<br/>CDI wording in some titles"]
    end

    subgraph WAVE2["Second wave: subset restatements"]
        G6B["G6-031..G6-045<br/>restates selected W6 records again"]
    end

    G6 --> G6A
    G6 --> G6B

    G6A -->|"maps to"| W6A["Canonical W6-001..W6-030<br/>W6_bootloader_flash.md"]
    G6B -->|"maps to subset"| W6B["Same canonical W6 targets<br/>e.g. W6-025, W6-026, W6-024, W6-023,<br/>W6-028, W6-029, W6-030, W6-003, W6-002,<br/>W6-011..W6-015"]

    W6A --> EVID["Canonical evidence lives in W6<br/>full problem records + evidence index"]
    W6B --> EVID

    NOTE["Coverage rule:<br/>G6 claims no separate evidence set.<br/>Title wording may differ; canonical heading controls."]:::note
    G6 -.-> NOTE
    NOTE -.-> EVID

    classDef note fill:#eef6ff,stroke:#4a78a8,color:#333;
```

## Diagram 2 — Condition / solution path (how to read and verify a G6 ID)

```mermaid
flowchart TD
    IN["Need to use a G6 ID<br/>(from KNOWLEDGE_INDEX or citation)"] --> LOCATE{"G6 row/stub present<br/>in G6_cdi_bootloader.md?"}
    LOCATE -- "No" --> STOP["Do not invent mapping<br/>check index/source files for scope"]:::risk
    LOCATE -- "Yes" --> MAP["Read mapping row + anchored stub<br/>capture relationship (restatement / second-wave restatement)"]
    MAP --> CANON["Follow canonical link to W6 record<br/>same-file anchor in W6_bootloader_flash.md"]
    CANON --> TITLE{"Title wording differs?"}
    TITLE -- "Yes" --> USECANON["Use canonical W6 heading/record for evidence<br/>treat G6 title as index/view wording"]
    TITLE -- "No" --> USECANON
    USECANON --> EVID{"Need evidence or claim?"}
    EVID -- "Yes" --> CITE["Cite/verify against canonical W6 record<br/>do not cite G6 as separate evidence"]
    EVID -- "No (navigation only)" --> NAV["Use G6 as navigation/coverage aid"]
    CITE --> DONE["Traceable use: G6 ID -> W6 canonical evidence"]
    NAV --> DONE

    classDef risk fill:#fff3cd,stroke:#d39e00,color:#333;
```

## Source basis

- [G6 — CDI Bootloader Waves (View of W6)](../G6_cdi_bootloader.md) (mapping table, anchored stubs, coverage note)

## Notes

- G6-001..G6-030 restate W6-001..W6-030; G6-031..G6-045 are second-wave restatements of a subset of the same W6 records, so some canonical W6 records are referenced more than once.
- The view is for navigation/coverage; canonical evidence remains in [W6 — Bootloader & Flash Programming](../W6_bootloader_flash.md).
- Confidence is `needs-verification` because G6 is draft and marked needs-verification.
