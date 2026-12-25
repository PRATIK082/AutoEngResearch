---
id: D22_w7_asil_multicore
title: "D22 — W7 ASIL/Mixed-Criticality/Multicore Diagram"
type: reference
summary: "Mixed-criticality partitioning/scheduling and ASIL decomposition/verification decision flows from W7."
layer: safety
tags: [documentation, safety/asil, architecture/mixed-criticality, architecture/multicore]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D22 — W7 ASIL/Mixed-Criticality/Multicore Diagram

## Purpose

This diagram summarizes two W7 decision flows: how mixed-criticality software is partitioned and scheduled on shared multicore/partitioned platforms, and how ASIL decomposition and verification depth are chosen and evidenced. It is an orientation view grounded in W7, not new evidence.

## Diagram 1 — Mixed-criticality partitioning and scheduling flow

```mermaid
flowchart TD
    A["ASIL allocation per safety goal/item<br/>(W7-001..W7-005)"] --> B{"QM coexists with ASIL<br/>on shared resources?"}
    B -- "yes" --> C["Draw boundary at interference paths<br/>QM->ASIL reuse needs gap analysis<br/>(W7-005, W7-009)"]
    B -- "no / isolated" --> D["Record ASIL scope and tailoring"]
    C --> D

    D --> E["Decompose SWCs by ASIL homogeneity<br/>per-port safety contracts<br/>(W7-010)"]
    E --> F["Map runnables to OS tasks<br/>per-task ASIL ceiling, priority/preemption,<br/>blocking budget (W7-011)"]
    F --> G["Allocate tasks to cores/partitions<br/>(OS-Application, memory partition,<br/>hypervisor guest)"]

    G --> H["Define FFI mechanisms"]
    H --> H1["Memory: MPU/MMU map,<br/>DMA allow-list, stack/heap isolation<br/>(W7-006)"]
    H --> H2["Timing: budgets, runtime enforcement,<br/>deadline monitoring, contention model<br/>(W7-007)"]
    H --> H3["Execution/control-flow: privilege,<br/>OS access matrix, ASIL-owned watchdog<br/>(W7-008)"]
    H --> H4["Data consistency: coherency class,<br/>implicit/explicit, protection<br/>(W7-012)"]
    H --> H5["Communication: E2E profile,<br/>protect/check placement, CRC/counter<br/>(W7-013)"]

    H1 --> I{"FFI argument complete<br/>and measured on target?"}
    H2 --> I
    H3 --> I
    H4 --> I
    H5 --> I

    I -- "no: gap / interference found" --> J["Re-partition, remap, or add monitor<br/>update coupling/DFA register (W7-009)"]
    J --> E
    I -- "yes" --> K["Integration + V&V evidence<br/>fault injection, negative tests,<br/>timing annex, config consistency<br/>(W7-027, W7-028, W7-030)"]
    K --> L["Safety case / assessment gate<br/>AoU + DFA + FFI signed"]
```

## Diagram 2 — ASIL decomposition and verification decision flow

```mermaid
flowchart TD
    S["Safety goal / requirement<br/>with ASIL (A-D) assigned"] --> Q1{"Can one element meet<br/>ASIL and metrics<br/>(SPFM/LFM, systematic)?"}
    Q1 -- "yes" --> P["Implement as single ASIL element<br/>keep ASIL-homogeneous boundary"]
    Q1 -- "no / cost or feasibility" --> D1["Propose ASIL decomposition<br/>into independent elements"]

    D1 --> D2{"Independence/coupling<br/>argued? (DFA, shared resources,<br/>libs/tools/people)"}
    D2 -- "no: common cause remains" --> D3["Remove shared cause or<br/>raise element ASIL / add redundancy"]
    D3 --> D2
    D2 -- "yes" --> D4["Assign decomposed ASILs<br/>document rationale and AoUs"]

    P --> V0["Define coexistence/FFI obligations<br/>for QM/lower-ASIL neighbors<br/>(W7-005..W7-009)"]
    D4 --> V0

    V0 --> V1{"ASIL-dependent verification<br/>depth selected?"}
    V1 --> A1["ASIL A: tailoring rationale,<br/>systematic-fault measures,<br/>integration evidence (W7-001)"]
    V1 --> B1["ASIL B: SPFM/LFM + DFA + AoU,<br/>SEooC evidence where applicable (W7-002)"]
    V1 --> C1["ASIL C: independence matrix,<br/>HSI validation, robustness/fault injection (W7-003)"]
    V1 --> D0["ASIL D: full method set,<br/>tool qualification, proven-in-use evidence,<br/>change discipline (W7-004)"]

    A1 --> G1{"Evidence complete and<br/>independence/FFI proven?"}
    B1 --> G1
    C1 --> G1
    D0 --> G1

    G1 -- "no: gap" --> G2["Close evidence gap / rework design<br/>or re-scope ASIL claim"]
    G2 --> V0
    G1 -- "yes" --> G3["Safety manager / independent assessor<br/>sign-off; release allowed for scope"]
```

## Source basis

- [W7 — ASIL A/B/C/D, Mixed-Criticality, Multicore & Multi-Partition Integration](../W7_asil_mixed_criticality_multicore.md)
- [Book Index](../book/INDEX.md)

## Reading rule

This is a summary view of W7, not new evidence. Use the linked W7 problem records for evidence, caveats, and confidence before treating any flow as a project fact.

## See also

- [D3 — AUTOSAR Architecture (Classic and Adaptive)](D3_autosar_architecture.md)
- [End-to-End Automotive Software Lifecycle Map](../artefacts/lifecycle_map.md)
