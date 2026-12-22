---
id: D7_problem_solution_decision
title: "D7 — Problem to Root-Cause to Solution Decision Flow"
type: reference
summary: "Mermaid decision flow for turning problem records into root causes, solutions, gaps, and research actions."
layer: cross-domain
tags: [documentation, process/toolchain, next-gen/gaps, process/requirements]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D7 — Problem to Root-Cause to Solution Decision Flow

This diagram note shows how observations become structured problem records, how those records connect to root-cause and solution analysis, and how unresolved gaps become research actions. It is a synthesis of repository artefacts and book chapters; it does not invent statistics, rates, or cost figures.

## Scope and source basis

- Problem-record index and compact matrix: [Problem-to-Root-Cause Matrix](../artefacts/problem_to_root_cause_matrix.md)
- Existing-solution and residual-gap index: [Existing Solution versus Unresolved Gap Matrix](../artefacts/solution_vs_gap_matrix.md)
- Root-cause method and structural families: [Part VI Ch36 — Root-Cause Analysis](../book/part6_ch36_root_cause_analysis.md)
- Insufficient-solution classification: [Part VII Ch42 — Insufficient Solutions](../book/part7_ch42_insufficient_solutions.md)
- Investigation opportunities and prioritization framing: [Part VII Ch44 — Opportunities for Further Investigation](../book/part7_ch44_opportunities.md)

## 1) Problem-record flow

```mermaid
flowchart TB
    OBS[Observation or signal\nfield issue, test failure, review finding, metric drift] --> PR[Create problem record\n24-field schema]
    PR --> EV{Evidence available\nand traceable?}
    EV -- No --> EVC[Collect evidence\nsource, artifact, reproduction, context]
    EVC --> EV
    EV -- Yes --> QUAL[Classify problem\nsymptom, domain, lifecycle stage,\nfrequency/severity as recorded]
    QUAL --> RC[Map to root cause\n5 Whys / fishbone / FMEA / FTA / systems view]
    RC --> RCQ{Root cause supported\nby evidence?}
    RCQ -- No --> LIM[Mark limitation / needs verification\nadd unanswered question]
    RCQ -- Yes --> FAM[Assign root-cause family\nand contributing factors]
    LIM --> FAM
    FAM --> DOWN[Capture downstream effects\nrework, delay, safety risk, cost impact,\ncompliance or quality impact]
    DOWN --> LINK[Link to affected artifacts\nrequirements, architecture, tests, code, operations]
    LINK --> OUT[Problem record ready for\nsolution and gap review]
```

**Notes:** The problem record is the handoff unit. Evidence gaps are recorded explicitly rather than replaced by invented values.

## 2) Solution decision flow

```mermaid
flowchart TB
    IN[Problem record + root-cause mapping] --> SOL[Identify candidate solution\nprocess, tool, standard, automation, or design change]
    SOL --> EX{Existing solution\nalready in use?}
    EX -- Yes --> EFF{Does it close the\nrecorded gap?}
    EX -- No --> GAP[Record no-effective-solution case]
    EFF -- Yes --> STD[Document as controlled practice\ntrace evidence and owner]
    EFF -- No --> GAP[Perform gap analysis\nwhat remains unresolved and why]
    GAP --> AUTO{Automation feasible\nfor part of the workflow?}
    AUTO -- Yes --> AUTO_PLAN[Define bounded automation step\ninputs, checks, rollback/stop condition]
    AUTO -- No --> MANUAL[Keep manual or semi-manual step\nwith explicit procedure]
    AUTO_PLAN --> AI{AI applicable\nwith verifiable output?}
    MANUAL --> AI
    AI -- Yes --> AIG[Define AI-assisted task\ngrounding, provenance, review checks]
    AI -- No --> NOAI[Use deterministic/non-AI method]
    AIG --> HAP{Human approval required\nfor safety, compliance, release,\nor irreversible action?}
    NOAI --> HAP
    HAP -- Yes --> GATE[Require named human approval gate\nand evidence package]
    HAP -- No --> EXEC[Allow controlled execution\nwithin defined bounds]
    GATE --> PILOT{Pilot or research action\nneeded?}
    EXEC --> PILOT
    PILOT -- Yes --> ACT[Create pilot/research action\nquestion, scope, owner, evidence to collect]
    PILOT -- No --> DONE[Adopt, monitor, and trace outcome]
    ACT --> DONE
    STD --> DONE
```

**Notes:** "Existing solution" does not imply sufficiency. Human approval is required where safety, compliance, release, or irreversible impact is present.

## 3) Problem-to-artefact-to-backlog linkage

```mermaid
flowchart LR
    P[Problem record\nID + evidence] --> A1[Artefact\nproblem_to_root_cause_matrix.md]
    P --> A2[Artefact\nsolution_vs_gap_matrix.md]
    A1 --> C1[Chapter\nPart VI Ch36 Root-Cause Analysis]
    A2 --> C2[Chapter\nPart VII Ch42 Insufficient Solutions]
    C1 --> Q[Backlog / research question\nCROSS_QUESTIONS / Part VII Ch44]
    C2 --> Q
    Q --> R[Investigation action\npilot, measurement, or evidence collection]
    R --> P
```

**Notes:** The loop is evidence-driven: investigations should feed updated problem records rather than replacing them with conclusions.

## Evidence and limits

- The diagrams reflect the structure described in the cited artefacts/chapters (problem records, root-cause families, partial/insufficient solution classification, and P1/P2/P3 investigation framing).
- No new counts, percentages, cost figures, or adoption rates are introduced.
- Where source material is marked draft/needs-verification, this diagram note inherits that status.
