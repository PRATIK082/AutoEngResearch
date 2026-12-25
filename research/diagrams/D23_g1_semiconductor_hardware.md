---
id: D23_g1_semiconductor_hardware
title: "G1 Semiconductor & Hardware Problem Flows"
type: reference
summary: "Semiconductor lifecycle and supply risks shaping automotive hardware delivery."
layer: cross-domain
tags: [documentation, hardware, process/supplier, architecture/zonal, testing/hil]
status: draft
confidence: needs-verification
related: [G1_semiconductor_hardware]
last_reviewed: 2026-12-22
---

# G1 Semiconductor & Hardware Problem Flows

## Main workflow / problem flow

```mermaid
flowchart TD
    A[Vehicle program plans SDV/ADAS compute] --> B[Chip design & qualification 2-5 years]
    B --> C{Capacity and node fit?}
    C -->|Advanced node/memory contention| D[Allocation vs AI/datacenter demand]
    C -->|Mature-node dependence| E[Mature fab underinvestment/reallocation]
    D --> F[Supply shortage risk]
    E --> F
    F --> G[Production loss or feature deletion]
    H[Semiconductor EOL < 7 years] --> I[Vehicle service life 15+ years]
    I --> J[Obsolescence during production/service]
    J --> K[LTB / redesign / service risk]
    L[Multi-tier supply opacity] --> F
    M[HW/SW co-design silos + BSP coupling] --> N[Hardware revision breaks software validation]
    N --> O[Delayed integration and launch risk]
```

## Condition / solution path

```mermaid
flowchart TD
    S[Obsolescence or shortage signal] --> T{Issue type?}
    T -->|EOL notice| U{Remaining service/production need?}
    U -->|Short horizon, stock feasible| V[Last-time buy + controlled inventory]
    U -->|Long horizon or requal risk high| W[Redesign / alternate source + requalification]
    U -->|Authorized continuation available| X[LTSA / continuation supply]
    T -->|Supply constraint| Y{Constraint source?}
    Y -->|Mature node| Z[Multi-source + mature-node partnership + buffers]
    Y -->|Advanced node/memory| AA[Long-term agreements + chiplet/reuse strategy]
    V --> AB[Validate ECU/software compatibility]
    W --> AB
    X --> AB
    Z --> AB
    AA --> AB
    AB --> AC{Coverage gap or field risk remains?}
    AC -->|Yes| AD[Read source ranges, run HIL/field checks, escalate]
    AC -->|No| AE[Release with monitored lifecycle plan]
```

## Source basis

- [research/G1_semiconductor_hardware.md](../G1_semiconductor_hardware.md)
- Grounded in G1 summary and problem records including G1-001, G1-002, G1-003, G1-004, G1-005, G1-007, G1-017, and G1-023.
