---
id: oem_supplier_compliance_challenges
title: "OEM and supplier compliance challenges"
type: reference
summary: "This matrix sets out, for each stakeholder in an automotive supply chain, the compliance obligations most likely to bite when AI assistance"
layer: process-tooling
tags: [ai/governance, process/supplier, cybersecurity/unece-r155]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# OEM and supplier compliance challenges

This matrix sets out, for each stakeholder in an automotive supply chain, the compliance obligations most likely to bite when AI assistance is used in engineering, the practical challenge each stakeholder faces in discharging them, and the artefacts that evidence compliance. The frame draws on UNECE Regulation No. 155 (cybersecurity management system covering development, production and post-production, including supplier dependencies) and Regulation No. 156 (software update management system with auditable records of versions, target vehicles and update assessments), ISO 26262's supplier-related and safety-lifecycle expectations, and the AI-governance expectation in ISO/IEC 42001 and the NIST AI RMF that third-party AI risks be managed contractually and technically. EU AI Act obligations are noted only where a stakeholder's AI system could fall in scope; automotive safety components are not automatically high-risk AI systems. This is a research summary, not legal advice.

| Stakeholder | Obligations | Challenges | Evidence artefacts |
|---|---|---|---|
| OEM (vehicle manufacturer / type-approval holder) | Maintain CSMS (R155) and SUMS (R156); demonstrate risk assessment, mitigations and testing before type approval; identify and manage supplier-related risks; keep update information available to approval authorities | Aggregating credible evidence from many suppliers; knowing where suppliers used AI and under what tool conditions; keeping assessments current post-production | CSMS/SUMS documentation, supplier risk assessments, type-approval information package, RXSWIN/version register (R156), audit findings |
| Tier-1 supplier (system integrator) | Development interface agreement with OEM; deliver safety-lifecycle work products, cybersecurity measures and software-update inputs aligned to OEM processes | Flow-down of OEM CSMS/SUMS and safety requirements without full visibility of Tier-2 AI use; tool-qualification evidence for AI-assisted development | Development interface agreement, safety plan, tool qualification/usage records, delivered test and cybersecurity evidence packages |
| Tier-2 / component supplier | Meet Tier-1 and OEM-specified process, safety and security requirements; provide traceable development evidence proportionate to item criticality | Limited leverage to obtain AI-tool terms from sub-suppliers; documenting AI use in low-margin component development | Component development records, requirement-to-test traceability, declaration of AI/tool use (TODO(author): confirm contractual disclosure format) |
| Semiconductor vendor | Provide hardware safety evidence (e.g. functional-safety manuals, FMEDA, errata) and lifecycle support for safety-related devices | Safety evidence assumes specified use conditions; customer AI-generated integration/config may fall outside assumed conditions | Safety manual, FMEDA/failure-rate data, errata and tool/application notes, assumed-use conditions |
| Tool / BSW vendor | Supply tool documentation, known-constraints and qualification support; licence terms covering AI-assisted use of generated code/config | Vendor qualification evidence may not cover customer's AI-toolchain combination; generated BSW interacting with AI-generated application code | Tool user manual, qualification kit/report where offered, licence terms, known-malfunction/workaround notices |
| Testing / validation provider | Execute agreed verification with traceable, reproducible results; preserve independence where assessment role requires it | AI-generated test cases supplied by customer may embed unreviewed assumptions; reproducibility of AI-assisted test generation | Test plans and reports with environment/config IDs, coverage analysis, independence/competence records |
| Startup / new entrant (AI or EV) | Same type-approval, safety and cybersecurity duties as incumbents once integrated into a vehicle programme, plus investor/customer due-diligence on AI governance | Small compliance function; pressure to use external AI services with confidential data; proving process maturity to OEM assessors | AIMS/governance documentation proportionate to scale, data-processing terms, audit trail of AI use, corrective-action records |
| EV maker | As OEM, plus heightened scrutiny of software-defined-vehicle update, battery/thermal safety interfaces and data handling where applicable | Frequent over-the-air changes increase SUMS evidence load; AI-assisted change generation raises volume of updates needing safety/security assessment | SUMS records per update, update impact assessments, target-vehicle compatibility records, pre-update user information (R156) |
| AD / automated-driving company | Safety case for the driving system, cybersecurity and software-update compliance, and evidence tailored to the operational design domain and fallback behaviour | Defining evidence boundaries for learned components and AI-assisted development; explaining capability limits and monitoring to approval authorities | Safety case and ODD documentation, scenario/test coverage evidence, monitoring and incident-response records; TODO(author): confirm which UNECE/EU instruments apply to the specific AD function and market |
| Approval authority / technical service (context stakeholder) | Assess CSMS/SUMS and vehicle-type requirements; verify documented information is available on request | Assessing AI-assisted development evidence without a common disclosure format across applicants | Assessment reports, information-package checklists, recorded nonconformities and closure evidence |

Notes: R155 places the CSMS duty on the vehicle manufacturer and explicitly expects management of dependencies with contracted suppliers; R156 expects the manufacturer to record and store defined information per update and make defined items available to authorities. Supplier-side detail beyond those duties is largely contractual — TODO(author): verify flow-down clauses per programme before treating this matrix as a compliance checklist.

## Sources (accessed 2026-12-14)

- UNECE, *UN Regulation No. 155 — Cyber security and cyber security management system*: https://unece.org/sites/default/files/2023-02/R155e%20(2).pdf
- UNECE, *UN Regulation No. 156 — Software update and software update management system*: https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
- ISO, *ISO/IEC 42001:2023 — AI management systems* (standard landing page): https://www.iso.org/standard/42001
- NIST, *AI Risk Management Framework (AI RMF 1.0)*, AI RMF Core (Govern 6 / Manage 3 — third-party risk): https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- ISO, *ISO 26262-8:2018 — Supporting processes* (standard landing page): https://www.iso.org/standard/68390.html
- ISO, *ISO 26262-11:2018 — Guidelines on application of ISO 26262 to semiconductors* (standard landing page): https://www.iso.org/standard/69604.html
