---
id: part3_ch20_organisational_supplier_problems
title: "Part III — Chapter 20: Organisational and Supplier Problems"
type: concept
summary: "This chapter collects problems that arise from organisational structure, supply-chain boundaries, and stakeholder misalignment rather than from technology alone."
layer: process-tooling
tags: [process/supplier, process/requirements]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part III — Chapter 20: Organisational and Supplier Problems

**Book:** *The State of Automotive Software Engineering*  
**Part:** III — Industry Problem Investigation  
**Chapter:** 20 — Organisational and Supplier Problems  
**Source workstreams:** W1, W4, W5, G1, G2, G3  

---

## 20.0 Chapter purpose and problem map

This chapter collects problems that arise from organisational structure, supply-chain boundaries, and stakeholder misalignment rather than from technology alone. Its records share a recognisable shape: an OEM is accountable for a vehicle outcome it does not fully build, a Tier-1 builds to requirements it did not fully write, a Tier-2 supplies components or silicon that neither party can fully see, and engineering service providers (ESPs) execute contracted work inside toolchains and specifications owned by others. Ownership — of system requirements, interfaces, architecture, evidence, and knowledge — is lost at exactly those seams. The stakeholder analysis ([stakeholders.md](../stakeholders.md)) summarises the pattern as twelve cross-stakeholder ownership gaps; this chapter narrates the ones that arise before and around integration, leaving the integration mechanics themselves to [Chapter 16](part3_ch16_integration_problems.md).

| Group | Problem IDs | Count |
|---|---|---|
| Requirements/supplier handoff | [W1-002](../W1_requirements_system.md#w1-002), [W1-006](../W1_requirements_system.md#w1-006), [W1-007](../W1_requirements_system.md#w1-007) | 3 |
| Architecture consistency across suppliers | [W1-008](../W1_requirements_system.md#w1-008) | 1 |
| Collaboration breakdown (SDV) / communication | [W5-028](../W5_skills_ai.md#w5-028), [W5-014](../W5_skills_ai.md#w5-014) | 2 |
| Silos, single-person expertise, documentation debt | [W5-012](../W5_skills_ai.md#w5-012), [W5-029](../W5_skills_ai.md#w5-029), [W4-022](../W4_toolchain_standards.md#w4-022) | 3 |
| Supplier/OEM toolchain & data exchange | [W4-023](../W4_toolchain_standards.md#w4-023) | 1 |
| Supply-chain opacity/shortage | [G1-004](../G1_semiconductor_hardware.md#g1-004), [G1-005](../G1_semiconductor_hardware.md#g1-005), [G1-006](../G1_semiconductor_hardware.md#g1-006) | 3 |
| Semiconductor talent | [G1-034](../G1_semiconductor_hardware.md#g1-034), [W5-026](../W5_skills_ai.md#w5-026) | 2 |
| Vehicle-domain variants | [G2-029](../G2_vehicle_domains.md#g2-029), [G2-030](../G2_vehicle_domains.md#g2-030) | 2 |
| Fleet/platform business model | [G3-010](../G3_cloud_fleet.md#g3-010), [G3-027](../G3_cloud_fleet.md#g3-027) | 2 |
| Data privacy/consent economics | [G3-008](../G3_cloud_fleet.md#g3-008), [G3-022](../G3_cloud_fleet.md#g3-022) | 2 |
| Cloud/security attack surface | [G3-009](../G3_cloud_fleet.md#g3-009) | 1 |
| Cybersecurity supply chain | [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015) | 2 |
| Compliance overhead (organisational) | [W1-014](../W1_requirements_system.md#w1-014), [W4-013](../W4_toolchain_standards.md#w4-013) | 2 |

---

## 20.1 Requirements and supplier handoff: assumption-driven development (W1-002, W1-006, W1-007)

[Incomplete requirements handed to suppliers](../W1_requirements_system.md#w1-006) ([W1-006](../W1_requirements_system.md#w1-006)) is the chapter's foundational mechanism. The OEM, under capacity and time pressure, issues high-level specifications that state individual functions but not their interactions; ownership of system-level requirements between OEM and Tier-1 is unclear; and the supplier therefore fills gaps with assumptions and designs component-wise ("inside-out"). The integration phase then reveals interactions nobody specified, and integration becomes discovery — redesign, rework, retest, schedule slip and warranty exposure. The stakeholder analysis records the same loss from both sides: the OEM section (§2.1 in [stakeholders.md](../stakeholders.md)) lists unclear system-requirements ownership as its first ownership gap, and the Tier-1 section (§2.2) lists receiving incomplete specifications and filling them with assumptions as its own. Existing remedies — systems-engineering frameworks, MBSE, interface control documents (ICDs) — are marked insufficient in the record because ICDs are static and drift and MBSE adoption is low; automation and AI feasibility are Medium, and human approval is required. The evidence base behind the record is practitioner literature rather than measured defect attribution (the record's unanswered question — what share of integration defects trace to incomplete requirements versus implementation error — remains open), so the mechanism is well attested qualitatively and unquantified.

[Unconnected abstraction levels](../W1_requirements_system.md#w1-002) ([W1-002](../W1_requirements_system.md#w1-002)) is the same handoff seen vertically. Stakeholder, system, software and hardware requirements live in separate tools and teams at mismatched granularity, traceability links are sparse or stale, refinement across the OEM/Tier-1/Tier-2 boundaries is manual, and reusable specification requirements are instantiated across many product contexts with no automated impact propagation. The record cites a case-study finding of 72%+ practitioner agreement on "unconnected abstraction levels" (Liebel et al.) and empirical work finding refinement complexity driven by architectural scope rather than verbosity, with extreme decompositions reaching 67 product requirements per stakeholder requirement; tools store links but do not validate their semantic correctness, and links can be present yet wrong. MBSE and traceability modules exist; adoption is low and correctness checking is absent — hence Medium-High automation feasibility for semantic link suggestion and gap detection, with human approval required.

[Unstable interfaces and interface governance gaps](../W1_requirements_system.md#w1-007) ([W1-007](../W1_requirements_system.md#w1-007)) complete the handoff picture. Interface definitions are ambiguous enough to admit different interpretations, requirements and interfaces change mid-development, suppliers may not receive updates, and there is no single source of truth — the stakeholder matrix's second ownership gap. AUTOSAR standardises basic-software interfaces, not application interfaces; ARXML interface descriptions drift from models; ICDs are not enforced. The recorded consequences include mismatched interfaces at integration and defensive over-engineering (oversized ECUs, redundant sensors) whose cost the record leaves unquantified.

Supplier parallelism multiplies each of these mechanisms: every additional concurrent supplier development is another set of assumptions, interpretations and interface versions that must converge at integration. A qualitative figure sometimes used to illustrate the scale — on the order of 50 parallel developments at a large OEM (ICSE-SEIP 2018) — could **not** be verified against the repository records searched for this edition: the ICSE-SEIP records present concern 2022 invalid-test-failure rates, not parallel-development counts. TODO(author): verify the "50 parallel developments" claim against its primary ICSE-SEIP 2018 source (with page/figure) or remove it; until then the parallelism argument above rests on the W1-006/W1-007 mechanisms, not on that number.

**Root cause:** system-level requirements ownership is unclear between OEM and suppliers; OEMs deliver high-level specs and suppliers fill gaps with assumptions; integration then becomes discovery ([Chapter 16](part3_ch16_integration_problems.md)).

---

## 20.2 Architecture consistency and SDV collaboration breakdown (W1-008, W5-028)

[Inconsistent architecture across suppliers](../W1_requirements_system.md#w1-008) ([W1-008](../W1_requirements_system.md#w1-008)) follows when handoff quality is weak: each supplier develops to its own architectural vision, misaligned with the OEM's evolving architecture, because there are no shared system-level requirements and no architecture governance with authority to reject architecture-breaking change. Architecture review boards exist but lack enforcement, platforms evolve slowly, and the record rates both automation feasibility (Low-Medium) and AI applicability (Low) as judgement-bound. The stakeholder analysis (§2.1–§2.2) puts it as architecture authority without enforcement: defined at OEM level, implemented at supplier level, with the interface between the two being a document rather than a governed model.

The SDV-era form of the problem is [OEM/Tier-1/semiconductor collaboration breakdown](../W5_skills_ai.md#w5-028) ([W5-028](../W5_skills_ai.md#w5-028); treated from the skills side in Chapter 19). Value-chain roles are shifting — OEMs moving down the stack into software and silicon decisions, Tier-2 and technology entrants moving in, semiconductor firms moving from silicon into software, systems and reference environments — faster than interfaces, responsibilities and collaboration models are agreed. The record's converging sources (a consultancy survey panel, a COVESA SDV USA 2024 panel, a labelled vendor software-factory white paper, and a consultancy perspective article) agree on the symptoms: non-standardised data formats and APIs, disconnected CI/CD and validation environments, late architecture and chip lock-in before joint OEM–semiconductor alignment, and a supplier capability shortfall measured against the seven capabilities OEMs rank most important. They do not agree on, or provide, a measured failure rate or programme cost, and the record rates confidence accordingly. Remedies (standardised APIs such as the Vehicle Signal Specification, pre-integrated semiconductor reference environments, interconnected pipelines with cross-boundary traceability, strategic roadmap/demand sharing) are each marked insufficient on adoption, investment, IP or governance grounds; automation is Medium-High for artefact interchange once interfaces exist and Low for the trust, sourcing and architecture decisions themselves, which remain human-approved.

**Root cause:** architecture is defined at OEM level but implemented at supplier level; in SDV programmes the three roles' responsibilities shift faster than their shared interfaces and governance ([W1-008](../W1_requirements_system.md#w1-008), [W5-028](../W5_skills_ai.md#w5-028)).

---

## 20.3 Silos, single-person expertise, and communication (W5-012, W5-014, W5-029, W4-022)

Inside each organisation, the handoff problem repeats between teams. [Knowledge silos and turnover-driven loss](../W5_skills_ai.md#w5-012) ([W5-012](../W5_skills_ai.md#w5-012)) mean that critical know-how — safety-decision rationale, integration quirks, configuration history — resides in individuals because documentation is deprioritised and tools store artefacts rather than rationale; a departure or retirement then imposes months of reconstruction, a risk the stakeholder matrix lists as its eighth ownership gap (skills concentrated in individuals). [Documentation debt](../W5_skills_ai.md#w5-029) ([W5-029](../W5_skills_ai.md#w5-029)) is the artefact-level form: tacit knowledge held socially in one studied OEM department, and documentation defects that drift from code and surface as maintenance rework in the (non-automotive, scope-bound) studies the record cites — mechanisms, not automotive rates (see Chapter 19, §19.3). [Communication gaps](../W5_skills_ai.md#w5-014) ([W5-014](../W5_skills_ai.md#w5-014)) connect the silos badly: software, hardware and system teams use different vocabularies and tools, OEM/supplier communication is contract-driven rather than engineering-driven, and a hardware revision such as a pinout change reaches software late, so integration fails and accountability becomes dispute. [Tool onboarding and single-person expertise](../W4_toolchain_standards.md#w4-022) ([W4-022](../W4_toolchain_standards.md#w4-022)) give the pattern its sharpest scenario — the departing CANoe/CANalyzer expert whose test scripts nobody else can maintain — and its usual cause: complex, vendor-specific tools, uneven documentation, expensive training and no structured onboarding, so vendor training and mentoring remain unscalable because the knowledge leaves with the person. The record boundaries are consistent: Low automation feasibility for expertise itself (Medium for assistance), human approval required.

**Root cause:** software, hardware and system teams use different vocabularies and tools; knowledge is tacit and concentrated in individuals; and OEM/supplier communication is contract-driven, not engineering-driven ([W5-014](../W5_skills_ai.md#w5-014), [W5-012](../W5_skills_ai.md#w5-012)).

---

## 20.4 Supplier/OEM toolchain mismatch and data exchange (W4-023)

[Supplier/OEM toolchain mismatch](../W4_toolchain_standards.md#w4-023) ([W4-023](../W4_toolchain_standards.md#w4-023)) turns organisational boundaries into data boundaries. OEMs and suppliers choose different tool stacks and versions for local optimisation; exchanging ARXML, DBC files or test evidence then requires conversion and reconciliation, and mismatches cause integration failures and acceptance disputes — in the recorded scenario a supplier's test evidence cannot be imported by the OEM tool, forcing manual rework. Neutral formats (ARXML, ODX) exist but remain version- and tool-fragmented — ARXML fragmentation ([W4-002](../W4_toolchain_standards.md#w4-002)) compounds the problem, as Chapter 18 details — interface control documents are often incomplete, and importers/exporters lag. Automation feasibility is Medium (common data contracts, automated validation at exchange, shared environments are the record's proposed directions), AI applicability Low-Medium, and human approval High, because accepting exchanged evidence is an engineering decision. The stakeholder matrix frames this as tool fragmentation across organisations (gap 5), present at every lifecycle stage.

**Root cause:** toolchains are chosen per organisation; data exchange is manual and error-prone; and neutral formats fragment by version and tool ([W4-023](../W4_toolchain_standards.md#w4-023)).

---

## 20.5 The engineering service provider perspective (stakeholders §2.7; W4 records)

An engineering service provider (ESP) experiences every problem above from the executing end, without owning the artefacts it works on. In the stakeholder analysis ([stakeholders.md](../stakeholders.md) §2.7, Engineering service provider), the ESP's objectives are capacity and utilisation, skill availability, tool access, margins, delivery against contract, and knowledge retention; the processes it owns are contracted engineering — software component development, BSW configuration, integration, testing, test-bench operation, documentation and knowledge transfer — performed inside the customer's requirements, architecture and toolchain. Its RACI position is "R (contract)" for domain software requirements, configuration, application development, ECU integration and unit/component/HIL testing, but only "C" (consulted) for vehicle architecture, system requirements, vehicle-level validation, the safety and cybersecurity cases, and release. That asymmetry is the ESP's organisational problem in one line: responsible for producing work, consulted on the decisions that determine whether the work is coherent.

Four consequences follow in the records. First, *onboarding is priced into every contract*: tool onboarding and training time and single-person expertise ([W4-022](../W4_toolchain_standards.md#w4-022)) and supplier/OEM toolchain mismatch ([W4-023](../W4_toolchain_standards.md#w4-023)) mean an ESP engineer must first become productive in the customer's exact tool versions, data formats and access regime before producing billable engineering — and loses that productivity at contract boundaries. Second, the ESP *inherits assumption-driven development*: incomplete requirements handed to suppliers ([W1-006](../W1_requirements_system.md#w1-006)), inconsistent architecture implemented to documents rather than governed models ([W1-008](../W1_requirements_system.md#w1-008)), and unstable interfaces ([W1-007](../W1_requirements_system.md#w1-007)) arrive as contract inputs, so ESP effort absorbs the OEM/Tier-1 handoff gap as rework. Third, *knowledge retention is structurally weak*: knowledge silos and turnover loss ([W5-012](../W5_skills_ai.md#w5-012)) are amplified because tacit knowledge accumulated on a customer programme may leave with the contract, while the ESP's own utilisation objective rewards redeploying the expert rather than documenting the expertise. Fourth, *compliance evidence is produced without owning the case*: ASPICE preparation ([W4-013](../W4_toolchain_standards.md#w4-013)), ISO/SAE 21434 integration ([W4-014](../W4_toolchain_standards.md#w4-014)) and UNECE R155 CSMS evidence ([W4-015](../W4_toolchain_standards.md#w4-015)) flow through the ESP as contributor, while accountability stays with the OEM/Tier-1 — the cascade described in §20.9.

The adjacent service form, the testing service provider ([stakeholders.md](../stakeholders.md) §2.9), sharpens the same point for validation: it owns HIL bench operation, vehicle-level and homologation testing and scenario/test-fleet management under contract (RACI "R (contract)" for HIL and vehicle-level validation), so its binding constraints are equipment utilisation, HIL scarcity and fidelity, and the portability of test evidence back into customer toolchains ([W4-018](../W4_toolchain_standards.md#w4-018), [W4-019](../W4_toolchain_standards.md#w4-019), [W3-038](../W3_testing_validation.md#w3-038)) rather than test-method ownership. For both service forms, the records' proposed improvements are unglamorous — common data contracts and automated exchange validation, structured onboarding and knowledge capture, standardised supplier evidence (§20.9) — and none is shown in the records to be widely adopted. TODO(author): the book-wide treatment of ESPs has until now been a few lines (Chapter 2's stakeholder chain and Chapter 38's underserved-stakeholder table); a quantified account of ESP market scale, contract forms, or onboarding cost does not exist in the current records and should not be invented here.

**Root cause (this section):** ESPs are responsible for contracted execution inside requirements, architectures and toolchains they do not own, so handoff gaps, tool mismatch and knowledge loss are absorbed as ESP rework and onboarding cost ([stakeholders.md](../stakeholders.md) §2.7; [W4-022](../W4_toolchain_standards.md#w4-022), [W4-023](../W4_toolchain_standards.md#w4-023)).

---

## 20.6 Supply-chain opacity and semiconductor shortage (G1-004, G1-005, G1-006, G1-034)

[Multi-tier supply-chain opacity](../G1_semiconductor_hardware.md#g1-004) ([G1-004](../G1_semiconductor_hardware.md#g1-004)) is the supply-side version of unclear ownership. Because ECU design was historically outsourced to Tier-1s, semiconductors sit at Tier-2/3 beyond the OEM's visibility; there is no shared bill of materials or standardised component identification across tiers, proprietary data and contracts block what sharing exists, and disruptions — fire, flood, geopolitical shock — propagate unseen. The record notes that during 2021–2022 many OEMs did not know which chips were in their vehicles; it cites 2.3M vehicles lost in North America in 2021 within a wider ~$210B 2021 loss estimate. [Chip-shortage consequences](../G1_semiconductor_hardware.md#g1-005) ([G1-005](../G1_semiconductor_hardware.md#g1-005)) quantify the cascade: ~15M vehicles cancelled worldwide in 2021–2022, inventories drawn down from ~40 days to <5 days, features deleted and high-margin models prioritised — with long-run quality and customer-satisfaction effects the record leaves unanswered. Direct OEM–foundry partnerships, multi-sourcing and buffers exist but cover few parts and are costly; automation (supply-chain digital twins, BOM harmonisation, demand forecasting) is Medium, human approval required. [Geopolitical concentration](../G1_semiconductor_hardware.md#g1-006) ([G1-006](../G1_semiconductor_hardware.md#g1-006)) makes the opacity structural: roughly half of planned future fab capacity in mainland China on the record's 2022 consultancy estimate, packaging/assembly concentrated in Asia, export controls and single-source chokepoints disrupting supply, and automotive a small share of capacity whose reshoring is slow and costly.

The human counterpart is the [semiconductor talent shortage](../G1_semiconductor_hardware.md#g1-034) ([G1-034](../G1_semiconductor_hardware.md#g1-034)): an aging workforce, declining STEM enrolment, a perception gap against software employers, and a projected 23,000 US chip-designer shortfall by 2030, with automation feasibility Low. Chapter 19 (§19.4) sets out the fuller, scope-labelled SIA/US projection in [W5-026](../W5_skills_ai.md#w5-026) and warns against transferring it directly to automotive; the organisational point here is that a Tier-2/Tier-1 semiconductor firm that cannot staff design, process or test roles for automotive-grade programmes is a capacity constraint its OEM customers cannot observe until it binds ([G1-004](../G1_semiconductor_hardware.md#g1-004)).

**Root cause:** OEMs lack visibility beyond Tier-1; semiconductor supply is concentrated geographically; and shortages cascade into feature deletion and production loss ([G1-004](../G1_semiconductor_hardware.md#g1-004), [G1-005](../G1_semiconductor_hardware.md#g1-005), [G1-006](../G1_semiconductor_hardware.md#g1-006)).

---

## 20.7 Vehicle-domain variants and cost constraints (G2-029, G2-030)

Organisational problems also follow vehicle-domain economics. [Commercial vehicles and off-highway](../G2_vehicle_domains.md#g2-029) ([G2-029](../G2_vehicle_domains.md#g2-029)) combine harsh environments, 10–20-year lifecycles, diverse duty cycles and body-builder interfaces, telematics obligations and common aftermarket modification; the passenger-car toolchain does not serve body-builder integration or two-decade maintenance well, and the record leaves the 20-year software maintenance cost unanswered. [Two-/three-wheeler electronics](../G2_vehicle_domains.md#g2-030) ([G2-030](../G2_vehicle_domains.md#g2-030)) pose the opposite constraint: severe cost limits and low-compute MCUs against growing mandated and market features (ABS, connectivity, EV battery management and charging), so safety and feature delivery must be engineered at a cost point the car toolchain does not target. Both records are Medium confidence and largely qualitative; their lesson for this chapter is that supplier and toolchain structures optimised for passenger-car programmes misfit domains with extreme variant diversity or extreme cost pressure.

**Root cause:** commercial/off-highway and two-/three-wheeler markets have extreme variant diversity and cost constraints that the passenger-car toolchain does not serve ([G2-029](../G2_vehicle_domains.md#g2-029), [G2-030](../G2_vehicle_domains.md#g2-030)).

---

## 20.8 Fleet platforms, business models, data privacy, and cloud attack surface (G3-010, G3-027, G3-008, G3-022, G3-009)

The OEM's shift toward platform operation creates organisational problems outside the vehicle. [Fleet-management platform fragmentation](../G3_cloud_fleet.md#g3-010) ([G3-010](../G3_cloud_fleet.md#g3-010)) burden-shifts integration onto fleet operators: mixed-OEM fleets face several proprietary telematics portals or paid aggregation, inconsistent data fields, and manual compliance reporting, because OEMs treat connected-vehicle data as proprietary revenue and no industry-wide open data standard exists. The [business-model shift](../G3_cloud_fleet.md#g3-027) ([G3-027](../G3_cloud_fleet.md#g3-027)) behind it is strategic: hardware-era stage-gate organisations must operate software platforms, cloud services and recurring-revenue products without SRE, product-management or data-product operating models, and the record rates transformation success and ROI as unanswered questions, not measured outcomes. [Data privacy and consent](../G3_cloud_fleet.md#g3-008) ([G3-008](../G3_cloud_fleet.md#g3-008)) cross-cut both: consent, erasure and regional-law duties (GDPR, CCPA) must be honoured while the EU Data Act requires customer access to vehicle-generated data, yet there is no central consent registry and copies cannot be located across suppliers and analytics vendors. [Data-monetisation economics](../G3_cloud_fleet.md#g3-022) ([G3-022](../G3_cloud_fleet.md#g3-022)) then stall on unclear value propositions, un-captured consent and brand risk — revenue figures in the record are forecasts, and actual uptake is unanswered. Finally, [cloud/backend cybersecurity](../G3_cloud_fleet.md#g3-009) ([G3-009](../G3_cloud_fleet.md#g3-009)) expands the organisational attack surface beyond the vehicle: APIs, OTA and telematics backends are high-value remote targets, vehicle-aware security operations and penetration-testing cadence lag deployment, and third-party integration imports third-party risk (see §20.9). The record's "over 95% of 2023 automotive attacks were remote" figure is a single-source claim within that record and is not asserted here as an industry rate.

**Root cause:** OEMs are becoming platform operators faster than their operating models, consent infrastructure and security organisations mature; fleet and data ecosystems remain fragmented across proprietary boundaries ([G3-027](../G3_cloud_fleet.md#g3-027), [G3-008](../G3_cloud_fleet.md#g3-008), [G3-010](../G3_cloud_fleet.md#g3-010)).

---

## 20.9 Cybersecurity supply-chain burden and compliance overhead (W4-014, W4-015, W1-014, W4-013)

Regulation makes the cascade explicit. [ISO/SAE 21434 integration](../W4_toolchain_standards.md#w4-014) ([W4-014](../W4_toolchain_standards.md#w4-014)) layers threat analysis (TARA), cybersecurity requirements, verification and monitoring onto safety-centric processes, often as parallel requirement sets and evidence maintained by separate safety and security teams, with scarce automotive security expertise and weak ALM integration; threats are then identified late and effort duplicated with ISO 26262 evidence. [UNECE R155/CSMS](../W4_toolchain_standards.md#w4-015) ([W4-015](../W4_toolchain_standards.md#w4-015)) makes the OEM accountable for supply-chain cybersecurity: a certified Cybersecurity Management System must cascade to Tier-1s and beyond, evidence formats are unstandardised, audit readiness is heavy, and smaller suppliers struggle — approval delays and supplier exclusion are the recorded downstream effects, unquantified. This is the stakeholder matrix's compliance-cascade gap (gap 6): obligations span organisations that cannot observe each other, and ESPs and Tier-2s produce much of the underlying evidence (§20.5).

[Compliance overhead generally](../W1_requirements_system.md#w1-014) ([W1-014](../W1_requirements_system.md#w1-014)) adds the multiplication effect: ISO 26262, ASPICE, ISO/SAE 21434, ISO 21448, ISO 24089, ISO/PAS 8800, UNECE R155/R156 and MISRA overlap in scope, OEM interpretations differ, and tailoring is organisation-specific, so evidence burden grows with the number of standards × organisations. [ASPICE assessment overhead](../W4_toolchain_standards.md#w4-013) ([W4-013](../W4_toolchain_standards.md#w4-013)) is the process-assessment instance — months assembling plans, reviews and test reports for a level rating, with assessment-gaming risk when evidence collection is manual. Both records mark time/cost impact unquantified and automation Medium to Medium-High for evidence collection, with human approval mandatory for compliance sign-off: the boundary between genuine safety work and avoidable overhead is organisation-specific and poorly measured, and no record here supplies the fraction.

**Root cause:** cybersecurity and compliance obligations must span a supply chain the accountable OEM cannot fully observe or control, and are organised per-project and per-supplier ([W4-015](../W4_toolchain_standards.md#w4-015), [W4-014](../W4_toolchain_standards.md#w4-014)).

---

## 20.10 Cross-cutting root causes

1. **System-level requirements ownership is unclear** ([W1-006](../W1_requirements_system.md#w1-006)); suppliers and ESPs fill the gap with assumptions, and integration becomes discovery.
2. **Interface and architecture authority lack enforcement** ([W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008)); documents substitute for a governed, shared model.
3. **Supply-chain visibility stops at Tier-1** ([G1-004](../G1_semiconductor_hardware.md#g1-004)); silicon, Tier-2 components and their talent base are invisible until they constrain production.
4. **Toolchains are chosen per organisation** ([W4-023](../W4_toolchain_standards.md#w4-023), [W4-001](../W4_toolchain_standards.md#w4-001)); exchange is manual, and service providers pay the onboarding cost repeatedly.
5. **Knowledge and evidence are concentrated in individuals and organisations** ([W5-012](../W5_skills_ai.md#w5-012), [W4-015](../W4_toolchain_standards.md#w4-015)): turnover loses the rationale, and compliance evidence does not flow across boundaries.
6. **Business models shift faster than capabilities** ([G3-027](../G3_cloud_fleet.md#g3-027)): platform operation, fleet data and monetisation demand operating models the hardware-era organisation does not yet have.

---

## 20.11 Evidence limitations

- Most records here are Medium to Medium-High confidence and qualitative; the handoff records ([W1-006](../W1_requirements_system.md#w1-006), [W1-007](../W1_requirements_system.md#w1-007)) rest substantially on practitioner literature, and no record establishes what share of integration defects or cost traces to incomplete requirements.
- Supply-chain and shortage impact figures ([G1-004](../G1_semiconductor_hardware.md#g1-004), [G1-005](../G1_semiconductor_hardware.md#g1-005)) are industry estimates for a specific disruption period; business-model claims ([G3-027](../G3_cloud_fleet.md#g3-027), [G3-022](../G3_cloud_fleet.md#g3-022)) are strategic observations and forecasts, not measured outcomes, and the collaboration record ([W5-028](../W5_skills_ai.md#w5-028)) provides no failure rate or programme cost.
- The ICSE-SEIP 2018 "50 parallel developments" figure could not be verified in repository records (see §20.1 TODO); the ESP perspective (§20.5) is synthesised from stakeholder role analysis and W4 records, with no quantified ESP market or onboarding-cost data in the records.
- Time/cost impacts for toolchain exchange ([W4-023](../W4_toolchain_standards.md#w4-023)), cybersecurity integration ([W4-014](../W4_toolchain_standards.md#w4-014)) and ASPICE preparation ([W4-013](../W4_toolchain_standards.md#w4-013)) are marked unquantified in their records.

---

## 20.12 Cross-references

- **[Chapter 16 — Integration Problems](part3_ch16_integration_problems.md):** where handoff and interface gaps surface as integration discovery ([W1-006](../W1_requirements_system.md#w1-006), [W1-007](../W1_requirements_system.md#w1-007)).
- **[Chapter 18 — Toolchain and Interoperability Problems](part3_ch18_toolchain_interop_problems.md):** toolchain mismatch and data-exchange friction ([W4-023](../W4_toolchain_standards.md#w4-023)), including ARXML fragmentation.
- **[Chapter 19 — Human Skill and Knowledge Gaps](part3_ch19_human_skill_gaps.md):** communication gaps ([W5-014](../W5_skills_ai.md#w5-014)), silos and documentation debt ([W5-012](../W5_skills_ai.md#w5-012), [W5-029](../W5_skills_ai.md#w5-029)), and the skills side of SDV collaboration ([W5-028](../W5_skills_ai.md#w5-028)).
- **[Chapter 22 — Quality, Safety, and Cybersecurity Challenges](part3_ch22_quality_safety_cybersecurity.md):** cybersecurity supply chain and compliance overhead ([W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W1-014](../W1_requirements_system.md#w1-014)).
- **[Chapter 34 — Future Workforce and Engineering Skills](part5_ch34_future_workforce.md):** the workforce constraints behind ESP capacity, onboarding and single-person expertise (§20.5).
- Indexes: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

---

*End of Chapter 20.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)
