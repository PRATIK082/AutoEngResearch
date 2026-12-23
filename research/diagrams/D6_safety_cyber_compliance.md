---
id: D6_safety_cyber_compliance
title: "D6 — Safety, Cybersecurity and Compliance Evidence Flow"
type: reference
summary: "Mermaid view of ISO 26262, SOTIF, ISO/SAE 21434 and UNECE evidence/approval flows."
layer: safety
tags: [documentation, safety/iso26262, safety/sotif, cybersecurity/iso21434, cybersecurity/unece-r155]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D6 — Safety, Cybersecurity and Compliance Evidence Flow

## Purpose

This diagram set summarizes evidence and approval flows referenced in the repository's safety, cybersecurity, and AI-governance research. It separates functional-safety work (ISO 26262), SOTIF considerations (ISO 21448) where they interface with safety arguments, cybersecurity/update-management work (ISO/SAE 21434, UNECE R155/R156, with ISO 24089 as supporting software-update engineering context), and a combined human-approval gate for AI-assisted engineering. The diagrams are orientation aids only; they do not replace the licensed standard texts, type-approval rules, or project-specific safety/cybersecurity plans.

## Diagram 1 — ISO 26262 safety case flow (functional safety)

```mermaid
flowchart TB
    ID["Item definition<br/>(item, boundaries, interfaces, assumptions)"] --> HARA["Hazard analysis and risk assessment (HARA)<br/>(hazardous events, ASIL determination)"]
    HARA --> SG["Safety goals<br/>(top-level safety requirements)"]
    SG --> FSC["Functional safety concept<br/>(functional safety requirements, allocation)"]
    FSC --> TSR["Technical safety concept / system design<br/>(technical safety requirements, HW/SW allocation)"]
    TSR --> HWSW["HW/SW safety requirements<br/>and implementation<br/>(design, coding/configuration, integration)"]
    HWSW --> VER["Verification & validation evidence<br/>(reviews, analyses, tests, coverage/timing evidence<br/>per planned methods)"]
    VER --> SC["Safety case<br/>(argument + compiled work products/evidence)"]
    SC --> REL["Release for production / operation<br/>(only after required approvals)"]

    CONF["Confirmation measures / independent reviews<br/>(planning, reviews, audits/assessments per ISO 26262 process)"] -. "applies across lifecycle" .-> HARA
    CONF -. "confirmation / assessment gates" .-> FSC
    CONF -. "confirmation / assessment gates" .-> VER
    CONF -. "functional safety assessment before release<br/>(as required by project/ASIL context)" .-> REL

    SOTIF["ISO 21448 (SOTIF) interface<br/>(functional insufficiencies / unknown unsafe scenarios<br/>need separate argument where applicable)"] -. "feeds hazards/validation scope" .-> HARA
    SOTIF -. "additional V&V / field-monitoring evidence" .-> VER

    CI["Change request / field issue"] -. "impact analysis and re-assessment" .-> HARA
    CI -. "update affected work products and evidence" .-> SC
```

## Diagram 2 — ISO/SAE 21434 and UNECE R155/R156 evidence flow (cybersecurity and software updates)

```mermaid
flowchart TB
    ASSET["Item / system context<br/>(assets, interfaces, operational environment)"] --> TARA["TARA / threat analysis<br/>(threats, attack paths, damage scenarios, risk treatment)"]
    TARA --> SEC_REQ["Cybersecurity goals / requirements<br/>(concept and product-level controls)"]
    SEC_REQ --> CTRL["Implementation of controls<br/>(secure design, hardening, key/config management,<br/>supplier requirements as applicable)"]
    CTRL --> SEC_VER["Verification & validation<br/>(reviews, testing, vulnerability handling evidence)"]
    SEC_VER --> CSMS["CSMS / SUMS evidence package<br/>(process evidence, risk treatment, audit/assessment records,<br/>vehicle/type-approval support as applicable)"]
    CSMS --> RELEASE["Release / type-approval readiness<br/>(UNECE R155 CSMS + vehicle cybersecurity evidence;<br/>UNECE R156 SUMS + software-update readiness where applicable)"]
    RELEASE --> FIELD["Production / field monitoring<br/>(vulnerability monitoring, incident response,<br/>fleet/software version awareness)"]
    FIELD --> INCIDENT["Incident / vulnerability / update trigger<br/>(new threat, defect, regulatory or safety impact)"]
    INCIDENT --> TRIAGE["Triage and impact analysis<br/>(safety/security/regulatory impact, affected versions/vehicles)"]
    TRIAGE --> UPDATE["Managed update or remediation<br/>(ISO/SAE 21434 + ISO 24089/R156 SUMS process;<br/>verify compatibility, approve, deploy, record RXSWIN/config as applicable)"]
    UPDATE --> FIELD

    GOV["Governance / audits<br/>(CSMS/SUMS organizational processes,<br/>supplier evidence, human approval)"] -. "governs" .-> TARA
    GOV -. "approval / audit gate" .-> CSMS
    GOV -. "release authorization" .-> RELEASE
```

## Diagram 3 — Combined gate: AI/automation assistance vs human approval

```mermaid
flowchart LR
    IN["Engineering input<br/>(requirement, code, config, test, safety/cybersecurity artefact)"] --> AI["AI/automation may assist<br/>(draft, analyze, generate candidates,<br/>summarize evidence, propose tests/checks)"]
    AI --> EVID["Evidence package<br/>(provenance, tool/version record, diffs,<br/>verification results, known limits)"]
    EVID --> REVIEW["Human review & accountability<br/>(named author/reviewer/approver;<br/>independent review where required)"]
    REVIEW --> RISK{"Safety/security/<br/>regulatory release impact?"}
    RISK -- "No release-impacting decision" --> ACCEPT["Human may accept for controlled workflow<br/>(with recorded review and evidence)"]
    RISK -- "Yes: safety case, CSMS/SUMS, release,<br/>type-approval, or risk acceptance" --> HUMAN["Mandatory human approval / sign-off<br/>(AI output is not self-approving)"]
    HUMAN --> RELEASE["Approved baseline / release decision"]
    ACCEPT --> RELEASE
    RELEASE --> MON["Post-release monitoring / incident learning"]
    MON -. "new evidence or defect" .-> IN
```

## Source basis

- Functional-safety and SOTIF problem framing, ISO 26262/SOTIF/cybersecurity overlap: [Part III — Chapter 22: Quality, Safety, and Cybersecurity Challenges](../book/part3_ch22_quality_safety_cybersecurity.md) (esp. [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-017](../W4_toolchain_standards.md#w4-017))
- Cybersecurity/update-management problem framing (ISO/SAE 21434, UNECE R155/R156, ISO 24089): [Part III — Chapter 22](../book/part3_ch22_quality_safety_cybersecurity.md) (esp. [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [G3-017](../G3_cloud_fleet.md#g3-017)); W4 context for [W4-011](../W4_toolchain_standards.md#w4-011)..[W4-017](../W4_toolchain_standards.md#w4-017) in [W4 Toolchain and Standards](../W4_toolchain_standards.md)
- AI accountability rule ("AI assists, human approves/adopts; no self-approving safety rationale"): [AI used in engineering workflows: accountability for AI-generated artefacts](../ai_governance/ai_engineering_accountability.md)
- Standard boundary/characterization (ISO 26262 malfunctioning behaviour, ISO 21448 SOTIF, ISO/SAE 21434, ISO 24089, UNECE R155/R156, ISO/PAS 8800 status): [Automotive AI regulation and safety](../ai_governance/automotive_ai_regulation.md)

## Reading rule

These diagrams are summaries of repository research sources, not new compliance claims. Standards are named where the source material supports them; project-specific clause selection, ASIL/TARA tailoring, approval authority expectations, and legal applicability must be confirmed against the applicable standard/regulation texts and project process.

## See also

- [D1 — Automotive Software Lifecycle and V-Model Flow](D1_lifecycle_vmodel.md)
- [D2 — Integration and XiL Validation Flow](D2_integration_validation_xil.md)
- [D4 — OTA and Bootloader Update Flow](D4_ota_bootloader_update.md)
- [AI Governance](../ai_governance/README.md)
- [Part III — Chapter 22: Quality, Safety, and Cybersecurity Challenges](../book/part3_ch22_quality_safety_cybersecurity.md)

*End of D6.*
