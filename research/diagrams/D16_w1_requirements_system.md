---
id: D16_w1_requirements_system
title: "D16 — W1 Requirements and System Engineering Flow"
type: reference
summary: "Requirements and system-engineering workflow with ambiguity, traceability, and change-control decision paths."
layer: cross-domain
tags: [documentation, process/requirements, process/traceability, process/supplier, autosar/arxml]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D16 — W1 Requirements and System Engineering Flow

## Purpose

This diagram summarizes the W1 requirements and system-engineering flow: how natural-language stakeholder requirements move through multi-tier decomposition and where ambiguity, traceability gaps, and uncontrolled change create integration rework. It is grounded in the W1 problem catalogue, not new evidence.

## Diagram 1 — Main workflow / problem flow (requirements to integration rework)

```mermaid
flowchart TB
    OEM["OEM stakeholder intent<br/>(high-level natural-language SHRQ)"] --> HANDOFF["Multi-tier handoff<br/>OEM → Tier-1 → Tier-2 / silicon"]
    HANDOFF --> DECOMP["Requirement decomposition<br/>SHRQ → system → SWRQ/HWRQ"]
    DECOMP --> ASSUME["Underspecified context filled by assumptions<br/>(W1-001, W1-006)"]
    ASSUME --> TRACE["Trace links created manually across tools/levels<br/>(DOORS/Polarion/Codebeamer/spreadsheets)"]
    TRACE --> GAPS["Abstraction and traceability gaps<br/>sparse/stale/wrong links, missing interaction specs<br/>(W1-002, W1-003, W1-007)"]
    GAPS --> ARCH["Architecture/interface decisions<br/>supplier-local vision, drifting ICDs/ARXML<br/>(W1-007, W1-008, W1-013)"]
    ARCH --> CHANGE["Late or uncontrolled requirement change<br/>impact not propagated, supplier update delayed<br/>(W1-005)"]
    CHANGE --> INT["Integration and validation discovery<br/>mismatched interfaces, invalid tests, timing/context surprises"]
    INT --> REWORK["Rework and compliance evidence gaps<br/>requirements-driven rework, schedule/cost slip<br/>(W1-012, W1-014)"]
    REWORK -. "feedback / clarified need" .-> OEM

    VAR["Variant/configuration complexity<br/>(W1-011)"] -. "multiplies scope" .-> DECOMP
    ML["ML/ADAS data-ODD-KPI requirements<br/>(W1-004)"] -. "adds traceability elements" .-> TRACE
```

## Diagram 2 — Condition / solution path (intake, traceability, and change control)

```mermaid
flowchart TD
    IN["New or changed requirement arrives"] --> CTX{"Operational context and<br/>acceptance criteria complete?"}
    CTX -- "No: ambiguous/underspecified (W1-001)" --> ENRICH["Enrich requirement<br/>add context, interfaces, ODD/data where relevant"]
    ENRICH --> REV1["Systems/requirements review"]
    REV1 --> CTX
    CTX -- "Yes" --> TRACE{"Semantic trace links<br/>across SHRQ/SYRQ/SWRQ/HWRQ/test?"}
    TRACE -- "No: missing/stale link (W1-002, W1-003)" --> LINK["Create/update links<br/>validate correctness and affected levels"]
    LINK --> TRACE
    TRACE -- "Yes" --> IMPACT{"Change impact assessed<br/>across domains/suppliers/variants?"}
    IMPACT -- "No: uncontrolled propagation (W1-005, W1-011)" --> ANALYZE["Run change-impact analysis<br/>identify affected interfaces, variants, tests, evidence"]
    ANALYZE --> DECIDE{"Architecture-breaking<br/>or safety/compliance risk?"}
    IMPACT -- "Yes" --> DECIDE
    DECIDE -- "Yes" --> GOV["Architecture/CCB decision<br/>accept, constrain, or reject with owner"]
    GOV --> UPDATE["Synchronized update to OEM/suppliers<br/>refresh baselines and contracts"]
    DECIDE -- "No" --> UPDATE
    UPDATE --> VERIFY["Verify implementation and evidence<br/>integration tests + traceable compliance artifacts"]
    VERIFY --> DONE["Release-ready requirement baseline"]
```

## Source basis

- [W1 — Requirements Engineering and System Engineering/Architecture](../W1_requirements_system.md)

## Notes

- Diagram 1 reflects W1 themes: NL ambiguity (W1-001), abstraction disconnects (W1-002), traceability burden (W1-003), late changes (W1-005), incomplete supplier specs (W1-006), interface/architecture drift (W1-007/W1-008), variant/config complexity (W1-011/W1-013), and requirements-driven rework (W1-012).
- Diagram 2 shows a condition/solution path derived from W1 improvement areas; it is a conceptual control flow, not a validated project process.
- Confidence is `needs-verification` because the source report is draft and marked needs-verification.
