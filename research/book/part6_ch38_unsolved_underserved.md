---
id: part6_ch38_unsolved_underserved
title: "Part VI — Consolidated Problem Discovery — Chapter 38 — Unsolved and Underserved Problems"
type: concept
summary: "This chapter identifies the problems for which no existing solution category is adequate. It consolidates the twelve items from Chapter 27 §27.6."
layer: process-tooling
tags: [debugging, ai/automation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part VI — Consolidated Problem Discovery

## Chapter 38 — Unsolved and Underserved Problems

**Book:** *The State of Automotive Software Engineering*  
**Part:** VI — Consolidated Problem Discovery  
**Chapter:** 38 — Unsolved and Underserved Problems  
**Sources:** Part IV Chapter 27 §27.6; KNOWLEDGE_INDEX; Part V; Part III Chapters 14–22

---

## 38.0 Chapter purpose

This chapter identifies the problems for which **no existing solution category is adequate**. It consolidates the twelve items from Chapter 27 §27.6 with additional gaps surfaced by Part V (future engineering) and the G-series workstreams (semiconductor, vehicle domains, cloud/fleet, energy/thermal). It is the "where the market has not delivered" view: the problems that persist *despite* the existence of commercial tools, open source, automation, AI, and standards.

The conclusion of Part IV stands: **the gap is not absence of tools; it is composition.** Tools do not compose into an end-to-end, semantically consistent, evidence-producing flow (Chapter 27 §27.5).

---

## 38.1 The twelve structural gaps (from Chapter 27 §27.6)

| # | Gap | Problem IDs | Why existing solutions fall short |
|---|---|---|---|
| U-01 | End-to-end digital thread | [W4-001](../W4_toolchain_standards.md#w4-001), [W4-007](../W4_toolchain_standards.md#w4-007), [W4-024](../W4_toolchain_standards.md#w4-024), [W4-028](../W4_toolchain_standards.md#w4-028) | Tools are strong in isolation; data moves by file export/import and glue work; no shared semantic model |
| U-02 | Semantic reconciliation across tools | [W4-002](../W4_toolchain_standards.md#w4-002), [W4-005](../W4_toolchain_standards.md#w4-005), W4-024 | ARXML is not canonical; PLM does not understand AUTOSAR semantics; no semantic diff/merge |
| U-03 | Automated safety evidence and safety-case maintenance | [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-029](../W4_toolchain_standards.md#w4-029) | Safety cases are maintained manually; change-impact re-assessment is costly; no standard evidence format |
| U-04 | Certified AI in engineering | [W4-030](../W4_toolchain_standards.md#w4-030), [W5-019](../W5_skills_ai.md#w5-019), [W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025) | No AI tool is certified for safety-critical use; hallucination, IP, governance gaps |
| U-05 | Scenario coverage completeness for ADAS/SOTIF | [W3-018](../W3_testing_validation.md#w3-018), [W4-017](../W4_toolchain_standards.md#w4-017) | Scenario space is unbounded; no completeness metric; SOTIF does not scale |
| U-06 | Timing analysis across XiL | [W1-010](../W1_requirements_system.md#w1-010), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [W3-005](../W3_testing_validation.md#w3-005) | Timing tools do not compose with configuration and CI; end-to-end budgets are manual |
| U-07 | vECU fidelity standards and acceptance criteria | [W4-019](../W4_toolchain_standards.md#w4-019), CQ-034 | vECU interfaces are not standardised (FMI vs AUTOSAR); no regulator-accepted fidelity criteria |
| U-08 | Knowledge capture and tacit expertise at scale | [W5-012](../W5_skills_ai.md#w5-012), [W5-013](../W5_skills_ai.md#w5-013) | Knowledge is tacit and concentrated; documentation is a by-product; RAG quality depends on poor docs |
| U-09 | Requirements quality automation | [W1-001](../W1_requirements_system.md#w1-001), [W5-006](../W5_skills_ai.md#w5-006) | ALM tools store but do not validate; ambiguity detection is not automated |
| U-10 | Architecture governance enforcement | [W1-008](../W1_requirements_system.md#w1-008), [W1-017](../W1_requirements_system.md#w1-017) | Architecture is defined at OEM level but implemented at supplier level; no enforcement tooling |
| U-11 | Variant management across the lifecycle | [W1-011](../W1_requirements_system.md#w1-011), [W2-011](../W2_autosar_middleware.md#w2-011), [W3-011](../W3_testing_validation.md#w3-011), W4-005 | Variant dimensions are managed independently; binding time is implicit |
| U-12 | HIL scarcity and scheduling | [W4-018](../W4_toolchain_standards.md#w4-018), W3-011 | Benches are capital-intensive and non-virtualisable; scheduling is manual |

---

## 38.2 Additional unsolved/underserved problems from G-series and Part V

Beyond the twelve, the following remain unsolved by any existing solution category:

### 38.2.1 Semiconductor and hardware (G1)

| Gap | Problem IDs | Why unsolved |
|---|---|---|
| Obsolescence and 15+ year service life vs <7 year semiconductor EOL | [G1-007](../G1_semiconductor_hardware.md#g1-007), [G1-008](../G1_semiconductor_hardware.md#g1-008), [G1-009](../G1_semiconductor_hardware.md#g1-009) | Last-time buys and ECU redesign are the only levers; no industry-standard obsolescence-management protocol |
| MCAL vendor lock-in | [G1-020](../G1_semiconductor_hardware.md#g1-020), [G1-021](../G1_semiconductor_hardware.md#g1-021), [W2-005](../W2_autosar_middleware.md#w2-005) | AUTOSAR standardises interfaces, not implementations; changing silicon vendor requires re-qualifying MCAL |
| Hardware/software co-design silos | [G1-015](../G1_semiconductor_hardware.md#g1-015), [G1-022](../G1_semiconductor_hardware.md#g1-022), [G1-023](../G1_semiconductor_hardware.md#g1-023), [G1-031](../G1_semiconductor_hardware.md#g1-031) | BSP patches break compatibility; bring-up surprises surface at integration |
| Sensor/actuator interface standardisation | [G1-027](../G1_semiconductor_hardware.md#g1-027), [G1-028](../G1_semiconductor_hardware.md#g1-028) | Proprietary SerDes; no standardised hardware interfaces; scales with ADAS sensor count |
| Memory wall and embedded-flash scalability | [G1-017](../G1_semiconductor_hardware.md#g1-017), [G1-018](../G1_semiconductor_hardware.md#g1-018), [G1-019](../G1_semiconductor_hardware.md#g1-019) | Limits model complexity and feature growth; no standard mitigation |
| Mixed-criticality consolidation certification | [G1-016](../G1_semiconductor_hardware.md#g1-016), [G1-024](../G1_semiconductor_hardware.md#g1-024), [G2-027](../G2_vehicle_domains.md#g2-027), [W2-009](../W2_autosar_middleware.md#w2-009) | Freedom from interference must be proven per platform; hypervisor evidence lags hardware |
| Semiconductor talent shortage | [G1-034](../G1_semiconductor_hardware.md#g1-034), [G3-026](../G3_cloud_fleet.md#g3-026) | Automotive is a secondary customer; expertise concentrated in few regions |

### 38.2.2 Vehicle domains (G2)

| Gap | Problem IDs | Why unsolved |
|---|---|---|
| ADAS perception/ML lifecycle and ODD specification | [G2-001](../G2_vehicle_domains.md#g2-001), [G2-031](../G2_vehicle_domains.md#g2-031), [W1-004](../W1_requirements_system.md#w1-004), [W3-018](../W3_testing_validation.md#w3-018) | ODD specified informally; ML safety (ISO/PAS 8800) evolving; scenario coverage unmeasurable |
| Brake-by-wire / steer-by-wire validation | [G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008) | Fault-tolerance and haptics are safety-critical and hard to validate; no standard method |
| EV coupled control loops (inverter/BMS/charging/thermal/energy) | [G2-010](../G2_vehicle_domains.md#g2-010), [G2-011](../G2_vehicle_domains.md#g2-011), [G2-012](../G2_vehicle_domains.md#g2-012), [G2-013](../G2_vehicle_domains.md#g2-013), [G2-025](../G2_vehicle_domains.md#g2-025), [G4-001](../G4_energy_thermal.md#g4-001)…[G4-032](../G4_energy_thermal.md#g4-032) | Cross-domain actuator conflicts ([G2-032](../G2_vehicle_domains.md#g2-032)) more frequent as domains consolidate |
| Zonal/centralised migration | [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022), [W1-016](../W1_requirements_system.md#w1-016) | Re-architecture, not refactor; timing, redundancy, thermal, single point of failure |
| Cross-domain actuator conflicts | G2-032, [G2-006](../G2_vehicle_domains.md#g2-006), [G2-014](../G2_vehicle_domains.md#g2-014) | Current ECU-per-function architecture does not support cross-domain coordination natively |
| Commercial/off-highway and two-/three-wheeler toolchains | [G2-029](../G2_vehicle_domains.md#g2-029), [G2-030](../G2_vehicle_domains.md#g2-030) | Passenger-car toolchain does not serve extreme variant diversity and cost constraints |

### 38.2.3 Cloud, backend and fleet (G3)

| Gap | Problem IDs | Why unsolved |
|---|---|---|
| OTA as a safety-aware, stateful lifecycle (not file distribution) | [G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019), [W2-010](../W2_autosar_middleware.md#w2-010), [W4-016](../W4_toolchain_standards.md#w4-016) | Bootloader outside AUTOSAR scope; safe-state OEM-specific; no standard rollback protocol; most OEMs OTA only infotainment |
| Connected-vehicle data volume vs legacy pipelines | [G3-003](../G3_cloud_fleet.md#g3-003), [G3-006](../G3_cloud_fleet.md#g3-006), [G3-028](../G3_cloud_fleet.md#g3-028) | 25 GB/hour/vehicle exceeds batch ETL; streaming-first requires skills and cost |
| Real-time latency for vehicle-relevant decisions | [G3-004](../G3_cloud_fleet.md#g3-004), [G3-016](../G3_cloud_fleet.md#g3-016) | Cloud-first assumes connectivity; physics of distance; no deterministic QoS end-to-end |
| Data silos (engineering/customer/geographic/vendor/temporal) | [G3-005](../G3_cloud_fleet.md#g3-005), [G3-020](../G3_cloud_fleet.md#g3-020) | Organisational, not just technical; requires data mesh and domain ownership |
| Fleet-management platform fragmentation (mixed-OEM) | [G3-010](../G3_cloud_fleet.md#g3-010), [G3-011](../G3_cloud_fleet.md#g3-011), [G3-024](../G3_cloud_fleet.md#g3-024) | OEMs treat connected data as proprietary; no open data standard; competitive differentiation |
| Cloud cybersecurity at fleet scale | [G3-009](../G3_cloud_fleet.md#g3-009), [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015) | vSOC different from IT SOC; API security immature in automotive; skills scarce |
| Privacy/consent/sovereignty enforcement at scale | [G3-008](../G3_cloud_fleet.md#g3-008), [G3-022](../G3_cloud_fleet.md#g3-022), [G3-023](../G3_cloud_fleet.md#g3-023) | Multi-party enforcement; evolving regulation; no central consent registry |
| Digital twin value and synchronisation | [G3-013](../G3_cloud_fleet.md#g3-013) | Cost vs fidelity; sync not tied to OTA/config events; unclear ROI |
| SUMS evidence and software identity at fleet scale | [G3-017](../G3_cloud_fleet.md#g3-017), W4-016 | R156 specifies activities, not implementation; evidence scattered across PLM/cloud/supplier systems |
| Cloud HIL certification and latency | [G3-014](../G3_cloud_fleet.md#g3-014), [W3-015](../W3_testing_validation.md#w3-015) | HIL requires deterministic low-latency I/O; cloud introduces non-determinism and trust boundaries |
| OEM business-model shift to platform operator | [G3-027](../G3_cloud_fleet.md#g3-027) | Hardware-era organisation; lack of software platform operating model; skills |

### 38.2.4 Energy and thermal (G4)

| Gap | Problem IDs | Why unsolved |
|---|---|---|
| SoC/SoH estimation accuracy | [G4-001](../G4_energy_thermal.md#g4-001), [G4-002](../G4_energy_thermal.md#g4-002), [G2-011](../G2_vehicle_domains.md#g2-011) | Estimation error propagates into range anxiety, charging scheduling, safety decisions |
| Thermal runaway detection and containment | [G4-004](../G4_energy_thermal.md#g4-004), [G4-005](../G4_energy_thermal.md#g4-005), [G4-030](../G4_energy_thermal.md#g4-030) | Safety-critical; detection latency; false positives/negatives; software response |
| Charging interoperability (protocols, chargers, grid) | [G4-012](../G4_energy_thermal.md#g4-012), [G4-015](../G4_energy_thermal.md#g4-015), [G4-016](../G4_energy_thermal.md#g4-016), [G4-032](../G4_energy_thermal.md#g4-032) | Depends on charger firmware and grid state; software alone cannot fully solve |
| ISO 15118 PKI / OCPP fragmentation | [G4-013](../G4_energy_thermal.md#g4-013), [G4-014](../G4_energy_thermal.md#g4-014) | Version fragmentation; certificate management complexity |
| V2G bidirectional charging | [G4-017](../G4_energy_thermal.md#g4-017) | Grid safety; complexity; standards immature |
| High-voltage safety (ASIL) of charging/BMS | [G4-024](../G4_energy_thermal.md#g4-024), [G4-018](../G4_energy_thermal.md#g4-018) | Safety case for charging and BMS software; ASIL allocation |
| Charging cybersecurity | [G4-025](../G4_energy_thermal.md#g4-025) | Attack surface at charging interfaces |
| Energy/thermal HIL and vECU validation | [G4-031](../G4_energy_thermal.md#g4-031) | Hard to validate energy/thermal models in HIL |

### 38.2.5 Human skills, AI and future engineering (W5, Part V)

| Gap | Problem IDs | Why unsolved |
|---|---|---|
| Structural talent shortage (embedded, AUTOSAR, safety, cyber, AI/ML, systems) | [W5-001](../W5_skills_ai.md#w5-001)…[W5-005](../W5_skills_ai.md#w5-005), [W5-024](../W5_skills_ai.md#w5-024), [G1-034](../G1_semiconductor_hardware.md#g1-034), [G3-026](../G3_cloud_fleet.md#g3-026) | Education and compensation lag by years; not solvable by hiring alone |
| Knowledge silos and turnover-driven loss | [W5-012](../W5_skills_ai.md#w5-012), [W5-023](../W5_skills_ai.md#w5-023) | Tacit knowledge; documentation is a by-product; bus factor |
| AI adoption barriers (confidentiality, IP, hallucination, certification, governance) | [W5-016](../W5_skills_ai.md#w5-016)…[W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025), [W4-030](../W4_toolchain_standards.md#w4-030) | No certified AI; no automotive datasets; no governance framework |
| Education pipeline mismatch | [W5-022](../W5_skills_ai.md#w5-022), [W5-021](../W5_skills_ai.md#w5-021) | University curricula lag industry; 30% shortfall in EV/smart-mfg fields |
| Compensation disadvantage | [W5-015](../W5_skills_ai.md#w5-015) | Pay parity not realistic near term; HR practices not adapted |
| SDV skill gap | W5-024, [W5-007](../W5_skills_ai.md#w5-007) | Hypervisor, SOA, OTA, cloud, data skills scarce |

---

## 38.3 Stakeholder view: who is underserved

| Stakeholder | Most underserved problems |
|---|---|
| OEMs | End-to-end digital thread (U-01), variant management (U-11), OTA lifecycle ([G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018)), SDV skills ([W5-024](../W5_skills_ai.md#w5-024)), business-model shift ([G3-027](../G3_cloud_fleet.md#g3-027)) |
| Tier-1 suppliers | Toolchain mismatch ([W4-023](../W4_toolchain_standards.md#w4-023)), MCAL lock-in ([G1-020](../G1_semiconductor_hardware.md#g1-020), [G1-021](../G1_semiconductor_hardware.md#g1-021)), safety evidence (U-03), HIL scarcity (U-12) |
| Tier-2 / semiconductor suppliers | Obsolescence ([G1-007](../G1_semiconductor_hardware.md#g1-007)…[G1-009](../G1_semiconductor_hardware.md#g1-009)), supply opacity ([G1-004](../G1_semiconductor_hardware.md#g1-004)), talent ([G1-034](../G1_semiconductor_hardware.md#g1-034)) |
| Engineering service providers | Onboarding/training ([W5-013](../W5_skills_ai.md#w5-013), [W4-022](../W4_toolchain_standards.md#w4-022)), toolchain knowledge ([W5-011](../W5_skills_ai.md#w5-011)), skills gaps ([W5-006](../W5_skills_ai.md#w5-006)…W5-011) |
| Tool vendors | Interoperability expectations ([W4-001](../W4_toolchain_standards.md#w4-001), [W4-002](../W4_toolchain_standards.md#w4-002)), open-source competition ([W4-025](../W4_toolchain_standards.md#w4-025)), AI trust ([W4-030](../W4_toolchain_standards.md#w4-030)) |
| Testing service providers | HIL scarcity (U-12), scenario coverage (U-05), vECU fidelity (U-07), cloud HIL ([G3-014](../G3_cloud_fleet.md#g3-014)) |
| Startups / SMEs | Licensing/cost ([W4-027](../W4_toolchain_standards.md#w4-027), [W4-004](../W4_toolchain_standards.md#w4-004)), open-source immaturity (W4-025), skills ([W5-001](../W5_skills_ai.md#w5-001)) |
| EV manufacturers | Energy/thermal (G4), charging interop ([G4-032](../G4_energy_thermal.md#g4-032)), BMS ([G2-011](../G2_vehicle_domains.md#g2-011), [G4-001](../G4_energy_thermal.md#g4-001), [G4-002](../G4_energy_thermal.md#g4-002)) |
| Autonomous-driving companies | Scenario coverage (U-05), ML safety ([G2-001](../G2_vehicle_domains.md#g2-001), [W1-004](../W1_requirements_system.md#w1-004)), sensor interfaces ([G1-027](../G1_semiconductor_hardware.md#g1-027)) |
| Fleet operators | Mixed-OEM fragmentation ([G3-010](../G3_cloud_fleet.md#g3-010)), predictive maintenance ([G3-012](../G3_cloud_fleet.md#g3-012)), connectivity ([G3-016](../G3_cloud_fleet.md#g3-016)) |

---

## 38.4 Why these remain unsolved: structural barriers

Drawing on Chapter 36 (root causes) and Chapter 27 (limitations):

1. **Composition gap, not tool gap.** Tools exist; they do not compose (RC-1). Solving composition requires standardisation and governance that no single vendor has incentive to provide.
2. **Safety evidence is a liability, not a feature.** Vendors cannot certify AI or vECU fidelity without regulatory frameworks that do not yet exist (RC-5, RC-8).
3. **Economics of lock-in.** Vendor lock-in ([W4-004](../W4_toolchain_standards.md#w4-004), [W4-027](../W4_toolchain_standards.md#w4-027)) is economically rational; switching costs are high; procurement is compliance-driven.
4. **Skills are the binding constraint.** Even where technology exists, the people to operate it do not (RC-4). Training takes years.
5. **Standards evolve slower than technology.** Regulatory and standards cycles (RC-5) lag the SDV/AI transition by years.
6. **Organisational inertia.** Hardware-era organisations, contracts, and incentives (RC-3) resist the socio-technical changes SDV requires.
7. **Data confidentiality is a hard wall.** IP and NDA constraints ([W5-016](../W5_skills_ai.md#w5-016)) prevent the data sharing needed for AI and cross-org learning (RC-8).

---

## 38.5 The "completeness illusion" (from Chapter 27 §27.5)

A recurring trap: assuming that because a tool exists for a problem, the problem is solved.

- Requirements tools exist, yet ambiguity and traceability burden persist ([W1-001](../W1_requirements_system.md#w1-001), [W1-003](../W1_requirements_system.md#w1-003), [W4-006](../W4_toolchain_standards.md#w4-006), [W4-007](../W4_toolchain_standards.md#w4-007)).
- AUTOSAR exists, yet configuration complexity and lock-in persist ([W2-001](../W2_autosar_middleware.md#w2-001), [W4-004](../W4_toolchain_standards.md#w4-004)).
- Static analysers exist, yet false positives and deviation effort persist ([W4-008](../W4_toolchain_standards.md#w4-008)).
- HIL exists, yet bench scarcity and fidelity gaps persist ([W4-018](../W4_toolchain_standards.md#w4-018), [W4-019](../W4_toolchain_standards.md#w4-019)).
- AI assistants exist, yet hallucination and certification gaps persist ([W5-017](../W5_skills_ai.md#w5-017), [W4-030](../W4_toolchain_standards.md#w4-030)).

The gap is not absence of tools; it is **composition**: tools do not compose into an end-to-end, semantically consistent, evidence-producing flow.

---

## 38.6 What can be automated vs. what requires human judgement

From the problem records (automation feasibility and AI applicability fields):

| Category | Can be automated (with caveats) | Requires human judgement / approval |
|---|---|---|
| Mechanical data transformation | Glue work ([W4-028](../W4_toolchain_standards.md#w4-028)), ARXML bulk edits ([W4-003](../W4_toolchain_standards.md#w4-003)), build/test execution | Safety-critical decisions |
| Orchestration | HIL scheduling ([W3-010](../W3_testing_validation.md#w3-010), [W3-016](../W3_testing_validation.md#w3-016)), OTA campaigns ([G3-001](../G3_cloud_fleet.md#g3-001)) | Safety activation, rollback ([W2-010](../W2_autosar_middleware.md#w2-010), [G3-018](../G3_cloud_fleet.md#g3-018)) |
| Detection/anomaly | Fleet health ([G3-021](../G3_cloud_fleet.md#g3-021)), data quality ([G3-020](../G3_cloud_fleet.md#g3-020)), defect prediction | Incident response, recall scope |
| Generation (assistive) | Code for scripts ([W4-030](../W4_toolchain_standards.md#w4-030)), test scenarios ([W3-018](../W3_testing_validation.md#w3-018)), documentation | Safety-critical code ([W5-019](../W5_skills_ai.md#w5-019)), certification evidence |
| Verification | Static analysis triage ([W4-008](../W4_toolchain_standards.md#w4-008)), trace link suggestion ([W4-007](../W4_toolchain_standards.md#w4-007)) | Safety case argumentation ([W4-012](../W4_toolchain_standards.md#w4-012)), SOTIF completeness ([W4-017](../W4_toolchain_standards.md#w4-017)) |
| Governance | Cost optimisation ([G3-007](../G3_cloud_fleet.md#g3-007)), retention tiering ([G3-028](../G3_cloud_fleet.md#g3-028)) | Policy, legal, contract decisions ([G3-008](../G3_cloud_fleet.md#g3-008), [G3-022](../G3_cloud_fleet.md#g3-022)) |

**Human authority must remain** for: safety-critical activation/rollback, certification sign-off, policy/legal/contract decisions, SOTIF completeness judgement, AI governance, and strategic decisions. (Task.md §5: identify what engineers can realistically automate, what requires expert judgement, and what should remain under human authority.)

---

## 38.7 Evidence limitations

- The "unsolved" assessment is based on Part IV's solution analysis (Chapters 23–27) and the problem records; no primary vendor interviews or hands-on tool evaluations were conducted (Chapter 27 §27.7).
- Licence costs and adoption rates are not publicly available ([W4-027](../W4_toolchain_standards.md#w4-027)).
- AI adoption evidence derives from a small survey (n=9, S9); treat as directional.
- The matrix maps solution categories to problem IDs; it does not quantify effectiveness or ROI.

---

## 38.8 Cross-references

- **Chapter 35 (Catalogue):** full ID list.
- **Chapter 36 (Root-Cause):** root-cause families.
- **Chapter 37 (Cross-Domain Dependency):** dependency maps and solution-vs-gap matrix.
- **Chapter 39 (Emerging):** problems that will become more serious.
- **Chapter 40 (Consolidated Findings):** final synthesis.
- **Part IV (Chapters 23–27):** existing solutions and limitations.

---

## 38.9 Hidden problems (Task section 12) — added 2026-12-15

Seven further problems are documented here because they are easy to miss in the existing records: each passes its local test, checklist, or business-as-usual review while failing at vehicle, fleet, or multi-vendor scale. Sources were checked on 2026-12-15 against a primary, paper, standards, or publisher source; vendor, survey, consortium, and advocacy sources are labelled as such and are not presented as independent audits. Confidence labels apply to the claim as worded in the Evidence bullet. Where a figure or passage could not be retrieved from the primary source on 2026-12-15, it is marked TODO(author) and must not be upgraded until the primary text is pinned. Company names are rendered generically in prose (OEM / Tier-1 / Tier-2); product and standards names and URLs are kept.

### 38.9.1 TSN gate-control lists built from theory fail under mixed traffic

- **Problem:** Time-sensitive networking configuration — in particular IEEE 802.1Qbv gate-control lists and gPTP (IEEE 802.1AS) recovery — derived from a theoretical or synthetic traffic model passes single-domain testing, then fails when production traffic classes (ADAS perception, infotainment, navigation, OTA, diagnostics) compete on the same zonal backbone.
- **Why hidden:** Single-stream and single-domain integration passes; the failure appears only when a precise traffic combination lines up, and the underlying hardware tests as healthy in isolation.
- **Evidence (accessed 2026-12-15; Tier-2 vendor engineering account, single source; Medium confidence):** A Tier-2 vendor engineering account dated 11 March 2026 states that single-stream integration passes while mixed-traffic production load exposes TSN misconfiguration, and gives three figures exactly as published there: (1) ADAS camera latency overruns a 10 ms bound by 3–5 ms under concurrent 4K infotainment plus active navigation, because the gate-control lists were built against a synthetic traffic model instead of a measured per-stream bandwidth profile; (2) OTA sequences dropped 12% of ECU reachability across certain wake–sleep transitions in the account's integration-testing narrative; (3) gPTP recovery after zone-controller wake-up measured 180 ms against a 50 ms assumption in the timing budget. The fix described there is a traffic-model rebuild from measured per-stream profiles, gate-control-list re-derivation, and gPTP recovery optimisation in zone-controller firmware ([Tier-2 account](https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production)). TODO(author): seek a second, independent OEM or Tier-1 account before upgrading confidence; no figure in this bullet should be quoted without the single-source label.
- **Affected stakeholders:** OEMs and Tier-1 suppliers integrating zonal/centralised E/E architectures, SDV backbones, and zone-controller firmware; ADAS perception, OTA, and diagnostics owners.
- **Cross-check against existing records:** Nearest records are [G5-002](../G5_domain_deep_dive.md#g5-002) (time synchronisation and deterministic communication) and [W2-007](../W2_autosar_middleware.md#w2-007) (timing analysis across XiL), consolidated here as U-06 — none of which previously stated the theory-versus-measured-traffic failure mode or its magnitudes.

### 38.9.2 The foundational integration tax on development time

- **Problem:** A large, normalised share of developer effort goes into foundational software infrastructure and integration — gluing components, domains, and suppliers together — rather than into application-layer features, and this cost is booked as ordinary development time instead of as a separate, reducible tax.
- **Why hidden:** Integration effort is treated as an unavoidable phase cost inside feature estimates; the foundational layer it services is rarely measured, priced, or owned as a product.
- **Evidence (accessed 2026-12-15; Tier-2 vendor-commissioned survey, n=1,100; Medium confidence for the survey findings as labelled):** The Tier-2 vendor survey *Under the Hood: SDV Developer Report* (fieldwork July–August 2025, report October 2025, n=1,100 embedded automotive software developers) reports integration complexity cited by 36% of developers among the biggest challenges hampering software development (long development cycles 37%, debugging/testing 36%, lack of scalability 36%, regulatory compliance 35%), with 52% of vice-presidents of engineering citing integration complexity versus 36% of all developers, and 80% of developers saying businesses should focus on the application layer rather than foundational software infrastructure ([survey report PDF](https://qnx.software/content/dam/qnx-xwalk/pdf/reports/under-the-hood-sdv-developer-report-oct-2025.pdf)). TODO(author): the shorthand claim that integration consumes "~35% of development time" was not found in the 2025 report text retrieved on 2026-12-15 (in that report 35% denotes regulatory-compliance citation and AI-role replacement, not a share of time); pin the exact figure, wave, and table to a 2025/2026 primary source before stating any percentage-of-time claim, and do not convert "% citing a challenge" into "% of time".
- **Affected stakeholders:** OEMs and Tier-1 suppliers paying the integration cost on every programme; engineering service providers and tool vendors whose products are blamed for, or credited with, removing it.
- **Cross-check against existing records:** Nearest records are [W4-001](../W4_toolchain_standards.md#w4-001) (end-to-end digital thread / glue work, U-01) and [W2-005](../W2_autosar_middleware.md#w2-005) (middleware configuration and integration burden); this item adds a surveyed magnitude and the foundational-versus-application split, which those records do not quantify.

### 38.9.3 Variant Pareto tail and self-testing circularity

- **Problem:** Feature/software variants multiply engineering complexity and production-defect risk, while a long tail of low-volume variants still has to be configured, tested, released, and maintained for the full service life — so variant-reduction decisions and variant testing become circular: the variant set that creates the test burden also defines what counts as sufficient testing.
- **Why hidden:** Each low-volume variant looks commercially negligible, but the tail is collectively expensive; and self-referential test selection (testing the variants and configurations the current process already produces) hides the untested combinations.
- **Evidence (accessed 2026-12-15; peer-reviewed industry paper, abstract and bibliographic record verified; High confidence for the abstract claim, Low/TODO for the figures):** Antinyan, "Pursuit of Automotive Software Variant Reduction for Engineering Simplicity", FSE Companion '25 (33rd ACM International Conference on the Foundations of Software Engineering), pp. 87–92, DOI 10.1145/3696630.3728534, presents research on reducing automotive software variants without compromising customer choice, on the stated basis that variants enable automakers to meet diverse customer needs while increasing engineering complexity and the risk of production defects ([DOI](https://doi.org/10.1145/3696630.3728534)). TODO(author): the "~700 variants" and "bottom 140 variants in fewer than 1,000 cars" figures were not verifiable from the abstract/metadata retrieved on 2026-12-15 (publisher full text returned 403 to automated fetch); verify both figures in the full text before quoting them. TODO(author): pin the exact self-testing-circularity passage in the full text before describing its mechanism beyond the abstract.
- **Affected stakeholders:** OEMs owning variant portfolios and release matrices; Tier-1 suppliers delivering variant-rich software; test organisations whose coverage argument depends on the variant set.
- **Cross-check against existing records:** Nearest records are [W1-011](../W1_requirements_system.md#w1-011) (variant management) and [W4-005](../W4_toolchain_standards.md#w4-005) (configuration diff/merge and variant management in ARXML), consolidated as U-11; this item adds the measured Pareto shape (pending the TODO above) and the circularity risk.

### 38.9.4 Mandatory RXSWIN extension breaks the pre-SUMS supplier flow

- **Problem:** A software supplier can historically deliver type-approval-relevant software into an OEM programme before any per-Regulation software identification exists; requiring a dedicated RXSWIN, assigned and auditable before field updates, inserts a manufacturer-side gate into that flow, so identification, auditability, and update eligibility must be settled upstream of delivery rather than reconstructed afterwards.
- **Why hidden:** RXSWIN looks like a reporting label added at type approval; in practice it changes when software can be updated in the field and who must hold the auditable register.
- **Evidence (accessed 2026-12-15; UNECE proposal and UN depositary adoption record; High confidence for adoption status):** At proposal time this was a proposal, not adopted law: ECE/TRANS/WP.29/GRVA/2025/28 (May 2025, UNECE GRVA twenty-second session) proposed new R156 ¶7.1.1.3 (a SUMS process assigning a dedicated RXSWIN for every Regulation No. X to which the manufacturer executes updates to type-approval-relevant software) and ¶7.1.4 (no updates to vehicles registered under the 01 series unless an RXSWIN is assigned for every Regulation assessed), with the RXSWIN need not be held on the vehicle if versions are readable via the auditable register (Annex 1 §§9.5.1–9.5.2) ([proposal PDF](https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf)). Adoption status per Chapter 13 must be stated alongside it: the text was carried forward as ECE/TRANS/WP.29/2025/142, and UN depositary notification C.N.237.2026.TREATIES-XI.B.16.156 (12 June 2026) records that no Contracting Party applying UN R156 disagreed within six months of the 4 December 2025 notification, so the amendments are deemed adopted and binding on applying Contracting Parties from 4 June 2026 ([depositary notification](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf); see [Chapter 13](part2_ch13_release_manufacturing.md) §13.3 for the transitional ¶13 dates and the "each Regulation actually touched/assessed" scope). The depositary PDF was retrieved on 2026-12-15; the UNECE proposal PDF returned 403 to automated fetch on 2026-12-15 and its paragraph content is cross-checked against Chapter 13 (verified there on 2026-12-14).
- **Affected stakeholders:** OEMs as SUMS holders and RXSWIN assigners; Tier-1/Tier-2 suppliers delivering type-approval-relevant software; approval authorities auditing the register.
- **Cross-check against existing records:** Nearest records are [G5-011](../G5_domain_deep_dive.md#g5-011) (RXSWIN/version reporting for field updates) and [G3-017](../G3_cloud_fleet.md#g3-017) (SUMS evidence and software identity at fleet scale); this item adds the proposal-versus-adoption timeline that changes the supplier-flow obligation.

### 38.9.5 Second-stage manufacturers cannot comply with R155/R156 as written

- **Problem:** A second-stage manufacturer that completes vehicles from a base vehicle is, on an industry association's argument, placed under CSMS (UN R155) and SUMS (UN R156) duties written for a single type-approval holder, without a workable path to obtain the base-vehicle cybersecurity and software-update information needed to comply for the completed vehicle.
- **Why hidden:** The regulations' mental model is one manufacturer per vehicle; multi-stage completion is invisible in that model, so the compliance gap surfaces only when a completed vehicle needs approval, monitoring, or an update.
- **Evidence (accessed 2026-12-15; industry-association advocacy — label applies; Low confidence pending the primary text):** The claim as briefed is from a CLCCR submission to a UNECE GRVA workshop in January 2025 arguing that second-stage manufacturers cannot comply with R155/R156 as written. The exact UNECE workshop document symbol, date, and wording were not retrieved on 2026-12-15 (UNECE returned 403 to automated fetch, and no GRVA document was found on the association website checked the same day): TODO(author) pin the workshop document ID/URL and the exact "cannot comply" passage, and state which duties (CSMS, SUMS, information supply from the base manufacturer) the submission addresses, before quoting it as more than advocacy.
- **Affected stakeholders:** Second-stage/bodybuilder manufacturers and their approval authorities; base-vehicle OEMs as the information holders; Tier-1 suppliers to both stages.
- **Cross-check against existing records:** Nearest records are [G3-017](../G3_cloud_fleet.md#g3-017) (SUMS evidence scattered across supplier systems) and [W4-016](../W4_toolchain_standards.md#w4-016) (R156/ISO 24089 update-engineering complexity), plus Chapter 13 §13.3; none previously recorded the second-stage compliance impossibility argument.

### 38.9.6 Recalls detectable earlier from connected data

- **Problem:** Most recall-causing defects emit connected-vehicle signals long before warranty claims, complaints, or field failures trigger a recall investigation, so recall detection lags data that fleets already transmit.
- **Why hidden:** Field, warranty, and engineering data sit in separate silos with separate owners; a defect is recognised organisation-by-organisation instead of once, early, from the combined signal.
- **Evidence (accessed 2026-12-15; Tier-2 vendor retrospective analysis and consortium case, neither an independent audit; Medium confidence):** (a) A Tier-2 vendor analysis dated 9 July 2025, analysing more than 5,000 US recall campaigns and more than 30,000 consumer complaints, reports that the causes of 70% of all recalls since 2020 (and almost 90% of those involving EVs) could have been detected earlier using connected-vehicle signals, with the detectable share rising from 69% in 2020 to 75% so far in 2025 ([vendor analysis](https://upstream.io/press-releases/vehicle-recalls-detection-by-using-connected-vehicle-data/)). (b) A Catena-X consortium quality-management success story reports that, by sharing field data between an OEM and its Tier-1 suppliers, errors are detected an average of 4 months earlier than through traditional methods, with a results box stating "4 months earlier detection of errors through data exchange (on average)" and 5 weeks from kick-off to data exchange with a new supplier ([consortium case](https://catena-x.net/success-stories/quality-management/)). Both figures are retrospective/self-reported by interested parties; neither was retrieved as an independent audit.
- **Affected stakeholders:** OEM quality and recall organisations; Tier-1 suppliers receiving field data; regulators and fleet operators affected by recall scope and timing.
- **Cross-check against existing records:** Nearest records are [G3-012](../G3_cloud_fleet.md#g3-012) (remote diagnostics and predictive-maintenance pipeline gaps) and [G3-021](../G3_cloud_fleet.md#g3-021) (fleet health detection), with the silo cause in [G3-005](../G3_cloud_fleet.md#g3-005); this item adds quantified earlier-detectability and earlier-detection magnitudes.

### 38.9.7 No single HAL satisfies SDV multi-vendor needs

- **Problem:** No existing hardware abstraction layer approach — middleware/API-based or hypervisor-based — simultaneously delivers the full SDV spectrum of safety, scalability, real-time performance, OTA capability, and multi-vendor support, so architects must compose approaches (typically hypervisor isolation plus middleware standardisation) and own the seam.
- **Why hidden:** Each HAL approach passes the criteria of its home domain (portability for middleware, isolation for hypervisors); the unmet criteria appear only under cross-vendor, safety-critical, OTA-inclusive evaluation at vehicle level.
- **Evidence (accessed 2026-12-15; peer-reviewed conference paper, full text retrieved; Medium–High confidence):** Narla et al., "Evaluating Hardware Abstraction Layer Concepts for Software Defined Vehicles: Insights into Applicability and Effectiveness", 2025 IEEE International Automated Vehicle Validation Conference (IAVVC), DOI 10.1109/IAVVC61942.2025.11219503, systematically evaluates automotive HALs against SDV-specific criteria and concludes that "none of the approaches single-handedly address the full spectrum of SDV requirements" and that "no single existing HAL fully meets all SDV requirements yet", recommending a hybrid HAL integrating hypervisor isolation with middleware standardisation ([DOI](https://doi.org/10.1109/iavvc61942.2025.11219503); [open-access author copy](https://arxiv.org/pdf/2607.00039)). The evaluation criteria and scores are the authors'; the conclusion is quoted here from the paper, not independently re-derived.
- **Affected stakeholders:** OEM platform architects; Tier-1/Tier-2 silicon, OS, and middleware suppliers; AUTOSAR/API and hypervisor product teams.
- **Cross-check against existing records:** Nearest records are [G1-020](../G1_semiconductor_hardware.md#g1-020) and [G1-021](../G1_semiconductor_hardware.md#g1-021) (MCAL/vendor lock-in) with [W2-005](../W2_autosar_middleware.md#w2-005); those records state that interfaces are standardised but implementations are not, and this item adds a criteria-driven demonstration that no single HAL implementation class closes the gap.

---

*End of Chapter 38.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

