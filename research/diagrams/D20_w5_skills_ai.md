---
id: D20_w5_skills_ai
title: "D20 — Skills, AI Adoption, and Human-Approval Flow"
type: reference
summary: "Mermaid views of automotive skill/knowledge pressures driving AI adoption and the human-approval-gated workflow for AI-assisted engineering."
layer: process-tooling
tags: [documentation, process/skills, ai/automation, ai/agentic, safety/iso26262]
platform: []
status: draft
confidence: needs-verification
related:
  - {id: W5_skills_ai, rel: source}
  - {id: D6_safety_cyber_compliance, rel: see-also}
last_reviewed: "2026-12-22"
---

# D20 — Skills, AI Adoption, and Human-Approval Flow

This diagram note summarizes how workforce skill gaps and knowledge-management failures create pressure for AI/automation in automotive software engineering, and where human approval remains mandatory. It is a synthesis of W5; it does not invent workforce statistics, productivity rates, or certification claims.

## Scope and source basis

- Primary source: [W5 — Human Skills/Knowledge Gaps and AI/Automation](../W5_skills_ai.md).
- Skill and knowledge-gap context: [W5-001](../W5_skills_ai.md#w5-001), [W5-002](../W5_skills_ai.md#w5-002), [W5-003](../W5_skills_ai.md#w5-003), [W5-004](../W5_skills_ai.md#w5-004), [W5-005](../W5_skills_ai.md#w5-005), [W5-006](../W5_skills_ai.md#w5-006), [W5-007](../W5_skills_ai.md#w5-007), [W5-008](../W5_skills_ai.md#w5-008), [W5-009](../W5_skills_ai.md#w5-009), [W5-010](../W5_skills_ai.md#w5-010), [W5-011](../W5_skills_ai.md#w5-011), [W5-012](../W5_skills_ai.md#w5-012), [W5-013](../W5_skills_ai.md#w5-013), [W5-014](../W5_skills_ai.md#w5-014), [W5-015](../W5_skills_ai.md#w5-015), [W5-021](../W5_skills_ai.md#w5-021), [W5-022](../W5_skills_ai.md#w5-022), [W5-023](../W5_skills_ai.md#w5-023), [W5-024](../W5_skills_ai.md#w5-024), [W5-029](../W5_skills_ai.md#w5-029).
- AI-adoption barrier and governance context: [W5-016](../W5_skills_ai.md#w5-016), [W5-017](../W5_skills_ai.md#w5-017), [W5-018](../W5_skills_ai.md#w5-018), [W5-019](../W5_skills_ai.md#w5-019), [W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025).
- Cross-cutting judgement/authority table: [W5 §3](../W5_skills_ai.md) and [W5 §4](../W5_skills_ai.md) (cross-cutting judgement/authority and AI applicability sections in W5).

## 1) Skill/knowledge pressures to AI-adoption flow

```mermaid
flowchart TB
    subgraph Pressures["Workforce and knowledge pressures (W5)"]
        GAP["Role skill gaps<br/>(embedded, AUTOSAR, safety, cyber, AI/ML,<br/>requirements, architecture, integration, test,<br/>HW/SW co-design, toolchain)"]
        KM["Knowledge-management failures<br/>(silos, single-person expertise,<br/>turnover loss, doc debt, onboarding cost)"]
        TRANS["Structural transformation<br/>(SDV/centralized compute, hybrid skill demand,<br/>education mismatch, aging workforce,<br/>compensation disadvantage)"]
    end

    GAP --> RISK["Delivery and quality risk<br/>(capacity bottleneck, late defects,<br/>safety/cyber evidence gaps, rework)"]
    KM --> RISK
    TRANS --> RISK

    RISK --> PRESS["Pressure to adopt AI/automation<br/>and tooling assistance"]

    subgraph Enablers["Where AI can assist (evidence-dependent)"]
        A1["Higher-feasibility assists<br/>(doc/search/RAG capture, static checks,<br/>test execution, summarization)"]
        A2["Experimental assists<br/>(requirements handling, code/config generation,<br/>test scenario generation, compliance Q&A,<br/>debugging/change-impact analysis)"]
    end

    PRESS --> A1
    PRESS --> A2

    subgraph Barriers["Adoption barriers and limits"]
        B1["Data/IP/confidentiality constraints<br/>(NDA-protected artifacts, local deployment cost)"]
        B2["Reliability/governance limits<br/>(hallucination, missing automotive datasets,<br/>explainability/accountability gaps)"]
        B3["Safety/certification limits<br/>(probabilistic vs deterministic evidence,<br/>ML lifecycle/certification unresolved)"]
    end

    A1 --> GATE["AI governance + verification gate<br/>(allowed task, data policy, tool/model choice,<br/>audit trail, review level)"]
    A2 --> GATE
    B1 --> GATE
    B2 --> GATE
    B3 --> GATE

    GATE --> OUT1["Accepted assistive use<br/>(productivity support, evidence retained)"]
    GATE --> OUT2["Restricted / human-only decision<br/>(safety case, certification, security architecture,<br/>release authority)"]

    OUT1 -. "feedback / metrics / incidents" .-> GATE
    KM -. "capture rationale with approval" .-> OUT1
```

**Notes:** The diagram groups W5 problems by pressure and control type. It does not rank organizations or claim quantified adoption rates. "Accepted assistive use" still requires task-appropriate verification and human approval when safety, security, compliance, or release impact exists.

## 2) AI-assisted engineering workflow with human approval

```mermaid
flowchart LR
    START([Engineering task]) --> CLASS{"Task/risk classification<br/>(safety, cyber, compliance,<br/>release, IP sensitivity)"}

    CLASS --> DATA{"Data/IP gate<br/>(NDA/confidentiality ok?<br/>local/on-prem needed?)"}
    DATA -- "Not allowed / unresolved" --> HUMANMAN["Manual/expert workflow<br/>or approved local setup"]
    DATA -- "Allowed with controls" --> SEL["Select permitted AI assist<br/>(RAG/search, summarization,<br/>code/test/config draft, analysis)"]

    SEL --> GEN["AI generates draft/output<br/>(requirements, code, tests,<br/>traceability, docs, analysis)"]
    GEN --> VER{"Verification gate"}

    VER --> V1["Grounding checks<br/>(sources, context, dataset/model limits)"]
    VER --> V2["Engineering checks<br/>(tests, static analysis, simulation/HIL as applicable)"]
    VER --> V3["Safety/cyber/compliance review<br/>(hallucination, explainability,<br/>traceability, certification evidence)"]

    V1 --> DEC{"Evidence sufficient?"}
    V2 --> DEC
    V3 --> DEC

    DEC -- "No / uncertain" --> REWORK["Rework: refine prompt/context,<br/>use approved data, or fall back to manual"]
    REWORK --> SEL

    DEC -- "Yes" --> APPROVAL{"Human approval required?"}
    APPROVAL -- "No: low-risk internal assist" --> ACCEPT["Accept with audit record<br/>(who/what/tool/data basis)"]
    APPROVAL -- "Yes: expert judgement" --> EXPERT["Domain expert review<br/>(requirements, architecture,<br/>test adequacy, calibration)"]
    APPROVAL -- "Yes: mandatory authority" --> AUTH["Human authority sign-off<br/>(safety case, cybersecurity architecture,<br/>certification/release decision)"]

    EXPERT --> SIGN{"Approved?"}
    AUTH --> SIGN
    SIGN -- "No" --> REWORK
    SIGN -- "Yes" --> ACCEPT

    HUMANMAN --> ACCEPT
    ACCEPT --> END([Baselined artifact / decision record])
```

**Notes:** This workflow reflects W5 §3/§4: AI is useful for selected drafting, analysis, and search tasks, but hallucination, confidentiality/IP, missing datasets, explainability, and certification gaps require verification and explicit human authority. Certification and safety-case ownership remain human.

## Source basis

- [W5 — Human Skills/Knowledge Gaps and AI/Automation](../W5_skills_ai.md) (scope, problem catalogue W5-001 to W5-026/W5-029, cross-cutting automation/approval table, AI applicability summary, consolidated matrix, unanswered questions).

## Reading rule

This is a summary view of W5, not new evidence. Use the linked W5 problem records and evidence table before treating any adoption path, control, or approval rule as a project fact.

## See also

- [D6 — Safety, Security, and Compliance Evidence Flow](D6_safety_cyber_compliance.md)
- [D7 — Problem to Solution to Decision Flow](D7_problem_solution_decision.md)
- [D10 — Part II Engineering Lifecycle Diagram](D10_part2_lifecycle.md)
