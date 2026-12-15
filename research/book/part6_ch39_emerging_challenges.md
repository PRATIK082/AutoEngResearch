---
id: part6_ch39_emerging_challenges
title: "Part VI — Consolidated Problem Discovery — Chapter 39 — Emerging Industry Challenges (Next 5–10 Years)"
type: concept
summary: "This chapter distinguishes existing problems (Chapters 35–38) from emerging problems that will become more serious over the next 5–10 years. It is."
layer: process-tooling
tags: [architecture/sdv, domain/adas]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Part VI — Consolidated Problem Discovery

## Chapter 39 — Emerging Industry Challenges (Next 5–10 Years)

**Book:** *The State of Automotive Software Engineering*  
**Part:** VI — Consolidated Problem Discovery  
**Chapter:** 39 — Emerging Industry Challenges  
**Sources:** Task.md §12 (discover problems not obvious); Part V Chapters 28–34; KNOWLEDGE_INDEX; Part III/IV

---

## 39.0 Chapter purpose

This chapter distinguishes **existing problems** (Chapters 35–38) from **emerging problems** that will become more serious over the next 5–10 years. It is forward-looking but grounded in the research record: every emerging challenge is tied to problem IDs that already exist in the catalogue, projected forward along the trends the research identifies (SDV, zonal/centralised computing, AI-native engineering, agentic systems, physical AI, autonomous workflows, future workforce).

The research record's framing: "Distinguish existing problems from emerging future risks" (Task.md §16). Many emerging challenges are not new categories but **amplifications** of existing ones under new conditions (centralisation, AI, connectivity, SDV).

---

## 39.1 Trend 1 — Centralisation concentrates risk

The vehicle is moving from dozens of distributed ECUs to a small number of zone controllers + central HPC + Ethernet backbone ([W1-016](../W1_requirements_system.md#w1-016), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022)).

**Emerging challenges:**
- **Single point of failure.** Centralised compute concentrates software, timing, and thermal risk into fewer, more complex nodes (W1-016, G2-022). A fault in the HPC affects more functions than a fault in a single ECU.
- **Mixed-criticality interference.** Shared caches, buses, and memory create interference channels that are hard to analyse ([W1-010](../W1_requirements_system.md#w1-010), [W2-004](../W2_autosar_middleware.md#w2-004), [G2-027](../G2_vehicle_domains.md#g2-027)). Freedom from interference must be proven per platform, not inherited.
- **Thermal and power at the centre.** Consolidating compute multiplies thermal and power-management problems ([G1-024](../G1_semiconductor_hardware.md#g1-024), [G1-025](../G1_semiconductor_hardware.md#g1-025), [G1-026](../G1_semiconductor_hardware.md#g1-026), G2-022).
- **Supplier disruption.** Centralising compute disrupts the traditional ECU-per-function supplier model; OEMs become integrators of software platforms ([G3-027](../G3_cloud_fleet.md#g3-027), G2-019).
- **Migration is a re-architecture, not a refactor.** Legacy software is not designed for zonal deployment (G2-021); migration cost is not well quantified.

**Problem IDs:** W1-010, W1-016, W2-004, [W2-009](../W2_autosar_middleware.md#w2-009), [G1-016](../G1_semiconductor_hardware.md#g1-016), G1-024, G1-025, G2-019, G2-021, G2-022, G2-027, G3-027, [W5-024](../W5_skills_ai.md#w5-024).

---

## 39.2 Trend 2 — OTA becomes the lifecycle, not a feature

In an SDV, OTA is the primary delivery channel for features, fixes, and calibration ([W2-010](../W2_autosar_middleware.md#w2-010), [W4-016](../W4_toolchain_standards.md#w4-016), [G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019)).

**Emerging challenges:**
- **Safety-critical OTA scope.** Most OEMs still OTA only infotainment; safety-critical OTA remains rare (G3-018, W2-010). Widening scope requires solving safe-state activation, rollback, and cross-ECU consistency at fleet scale.
- **Software bill-of-materials tracking.** Vehicle software identity across millions of vehicles is not standardised (G3-019, [G3-017](../G3_cloud_fleet.md#g3-017)). Mis-targeting can brick vehicles (G3-019).
- **Compliance evidence at fleet scale.** UNECE R156 / ISO 24089 requires knowing exactly which software runs on which vehicle and whether an update affects type approval; not yet automatable (W4-016, G3-017).
- **Campaign orchestration maturity.** Stateful, safety-aware campaigns with dependency resolution, partial-failure handling, and rollback are bespoke (G3-001, G3-018, G3-019).
- **Economic pressure.** Inadequate OTA capability is estimated to cost OEMs ~$900M/year in US+Europe in avoidable physical visits (G3-001, trade-group estimate, not audited).

**Problem IDs:** W2-010, W4-016, G3-001, [G3-002](../G3_cloud_fleet.md#g3-002), G3-017, G3-018, G3-019, [G3-007](../G3_cloud_fleet.md#g3-007), [G3-025](../G3_cloud_fleet.md#g3-025).

---

## 39.3 Trend 3 — AI enters engineering and the vehicle

AI is moving from assistive (code suggestions, test generation, RAG) to autonomous agents and on-vehicle intelligence (Part V Chapters 30–33).

**Emerging challenges:**
- **AI-generated code in safety-critical paths.** No AI tool is certified for safety-critical engineering use; hallucination and probabilistic-vs-deterministic safety block adoption ([W5-017](../W5_skills_ai.md#w5-017), [W5-019](../W5_skills_ai.md#w5-019), [W4-030](../W4_toolchain_standards.md#w4-030)).
- **ML-based perception safety (SOTIF).** ISO/PAS 8800 and SOTIF (ISO 21448) must cover ML-based perception running on central HPC; scenario coverage remains unmeasurable ([W4-017](../W4_toolchain_standards.md#w4-017), [W3-018](../W3_testing_validation.md#w3-018), [G2-001](../G2_vehicle_domains.md#g2-001), [W1-004](../W1_requirements_system.md#w1-004)).
- **AI governance absence.** No AI governance framework exists for engineering workflows; accountability for AI outputs is unclear ([W5-020](../W5_skills_ai.md#w5-020), [W5-025](../W5_skills_ai.md#w5-025)).
- **Data confidentiality as a hard wall.** Engineering data is IP-protected; no automotive-specific datasets for fine-tuning local LLMs ([W5-016](../W5_skills_ai.md#w5-016), [W5-018](../W5_skills_ai.md#w5-018)).
- **Explainability and auditability of agentic systems.** Multi-agent engineering systems raise accountability questions (W5-020, Part V Chapter 31).
- **Physical AI and edge AI.** On-vehicle AI introduces new safety, latency, and update challenges (Part V Chapter 32).
- **AI literacy gap.** Engineers must critically evaluate AI output; verification discipline and provenance awareness are not standard (W5-020, W5-025, [W5-005](../W5_skills_ai.md#w5-005)).

**Problem IDs:** W4-030, W5-005, W5-016, W5-017, W5-018, W5-019, W5-020, W5-025, W4-017, W3-018, W1-004, G2-001.

---

## 39.4 Trend 4 — Obsolescence accelerates

Vehicle service life (15+ years) exceeds semiconductor EOL (<7 years) ([G1-007](../G1_semiconductor_hardware.md#g1-007), [G1-008](../G1_semiconductor_hardware.md#g1-008), [G1-009](../G1_semiconductor_hardware.md#g1-009)).

**Emerging challenges:**
- **Last-time buy risk and capital tie-up.** Inventory capital is locked up for years; mis-forecasting creates shortages or waste (G1-009).
- **ECU redesign and requalification cost.** Obsolescence forces redesign and requalification, compounding cost over decades (G1-008, [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012)).
- **Frozen baselines constrain software evolution.** Hardware baselines frozen by obsolescence limit software evolution and SDV updatability.
- **Mature-node fab underinvestment.** Automotive relies on mature nodes that are underinvested relative to advanced nodes ([G1-003](../G1_semiconductor_hardware.md#g1-003), [G1-002](../G1_semiconductor_hardware.md#g1-002)).
- **Geopolitical concentration.** Semiconductor manufacturing concentration creates supply-chain risk ([G1-006](../G1_semiconductor_hardware.md#g1-006), [G1-004](../G1_semiconductor_hardware.md#g1-004), [G1-005](../G1_semiconductor_hardware.md#g1-005)).
- **AEC-Q100 qualification burden.** Temperature-grade availability gaps and zero-defect (ppm) pressure ([G1-010](../G1_semiconductor_hardware.md#g1-010), [G1-011](../G1_semiconductor_hardware.md#g1-011), [G1-012](../G1_semiconductor_hardware.md#g1-012)).

**Problem IDs:** G1-002, G1-003, G1-005, G1-006, G1-007, G1-008, G1-009, G1-010, G1-011, G1-012, [G1-013](../G1_semiconductor_hardware.md#g1-013), [G1-014](../G1_semiconductor_hardware.md#g1-014), [G1-034](../G1_semiconductor_hardware.md#g1-034).

---

## 39.5 Trend 5 — Connectivity, data and cloud scale

Connected vehicles generate up to ~25 GB/hour ([G3-003](../G3_cloud_fleet.md#g3-003)) and the OEM business model is shifting to platform operator ([G3-027](../G3_cloud_fleet.md#g3-027)).

**Emerging challenges:**
- **Data volume vs pipeline capacity.** 100 PB–10 EB/month (forecasts) exceeds legacy batch ETL (G3-003, [G3-006](../G3_cloud_fleet.md#g3-006), [G3-028](../G3_cloud_fleet.md#g3-028)).
- **Real-time latency.** Centralised cloud is too slow for vehicle-relevant decisions; edge/cloud split complicates consistency ([G3-004](../G3_cloud_fleet.md#g3-004), [G3-016](../G3_cloud_fleet.md#g3-016)).
- **Privacy and sovereignty.** GDPR/CCPA/EU Data Act require consent, erasure, and data access at scale ([G3-008](../G3_cloud_fleet.md#g3-008), [G3-022](../G3_cloud_fleet.md#g3-022), [G3-023](../G3_cloud_fleet.md#g3-023)).
- **Cybersecurity attack surface.** Backend APIs and vSOCs are high-value targets; over 95% of automotive attacks in 2023 were remote ([G3-009](../G3_cloud_fleet.md#g3-009), [G2-024](../G2_vehicle_domains.md#g2-024), [G4-025](../G4_energy_thermal.md#g4-025)).
- **Fleet fragmentation.** Mixed-OEM fleets need open data standards that OEMs resist ([G3-010](../G3_cloud_fleet.md#g3-010), [G3-011](../G3_cloud_fleet.md#g3-011), [G3-024](../G3_cloud_fleet.md#g3-024)).
- **Digital twin value.** Twins become stale without event-driven sync; ROI unclear ([G3-013](../G3_cloud_fleet.md#g3-013)).
- **Cloud HIL.** Latency, security, and compliance barriers to remote HIL ([G3-014](../G3_cloud_fleet.md#g3-014), [W3-015](../W3_testing_validation.md#w3-015)).
- **Skills.** Cloud+automotive+data+security combos are scarce ([G3-026](../G3_cloud_fleet.md#g3-026), G3-027).

**Problem IDs:** G3-003, G3-004, [G3-005](../G3_cloud_fleet.md#g3-005), G3-006, [G3-007](../G3_cloud_fleet.md#g3-007), G3-008, G3-009, G3-010, G3-011, [G3-012](../G3_cloud_fleet.md#g3-012), G3-013, G3-014, G3-016, [G3-020](../G3_cloud_fleet.md#g3-020), [G3-021](../G3_cloud_fleet.md#g3-021), G3-022, G3-023, [G3-025](../G3_cloud_fleet.md#g3-025), G3-026, G3-027, G3-028.

---

## 39.6 Trend 6 — EV, charging and energy/thermal

EV systems add coupled control loops across inverter, BMS, charging, thermal, and energy management ([G2-010](../G2_vehicle_domains.md#g2-010)…[G2-013](../G2_vehicle_domains.md#g2-013), [G2-025](../G2_vehicle_domains.md#g2-025), [G4-001](../G4_energy_thermal.md#g4-001)…[G4-032](../G4_energy_thermal.md#g4-032)).

**Emerging challenges:**
- **SoC/SoH estimation accuracy.** Error propagates into range anxiety, charging scheduling, safety decisions (G4-001, [G4-002](../G4_energy_thermal.md#g4-002), [G2-011](../G2_vehicle_domains.md#g2-011)).
- **Thermal runaway detection and containment.** Safety-critical; detection latency; software response ([G4-004](../G4_energy_thermal.md#g4-004), [G4-005](../G4_energy_thermal.md#g4-005), [G4-030](../G4_energy_thermal.md#g4-030)).
- **Charging interoperability.** Depends on charger firmware and grid state; software alone cannot fully solve ([G4-015](../G4_energy_thermal.md#g4-015), [G4-016](../G4_energy_thermal.md#g4-016), G4-032).
- **ISO 15118 PKI / OCPP fragmentation.** Version fragmentation and certificate management ([G4-013](../G4_energy_thermal.md#g4-013), [G4-014](../G4_energy_thermal.md#g4-014)).
- **V2G bidirectional charging.** Grid safety; complexity; standards immature ([G4-017](../G4_energy_thermal.md#g4-017)).
- **High-voltage safety (ASIL) of charging/BMS.** Safety case for charging and BMS software ([G4-024](../G4_energy_thermal.md#g4-024), [G4-018](../G4_energy_thermal.md#g4-018)).
- **Charging cybersecurity.** Attack surface at charging interfaces ([G4-025](../G4_energy_thermal.md#g4-025)).
- **Energy/thermal HIL and vECU validation.** Hard to validate energy/thermal models in HIL ([G4-031](../G4_energy_thermal.md#g4-031)).

**Problem IDs:** G2-010, G2-011, [G2-012](../G2_vehicle_domains.md#g2-012), G2-013, G2-025, G4-001…G4-032.

---

## 39.7 Trend 7 — Workforce transformation

The workforce problem is structural, not cyclical ([W5-001](../W5_skills_ai.md#w5-001)…[W5-005](../W5_skills_ai.md#w5-005), [W5-021](../W5_skills_ai.md#w5-021)…[W5-025](../W5_skills_ai.md#w5-025)).

**Emerging challenges:**
- **Retirement cliff.** Aging workforce and knowledge loss from turnover ([W5-012](../W5_skills_ai.md#w5-012), [W5-023](../W5_skills_ai.md#w5-023)). Replacement cost 16–213% of annual salary by role (unverified - see DATA_VERIFY.md) (W5-012, S11).
- **Skills swap.** Big Three cut 20,000+ salaried roles while posting 2,000+ open roles (nearly 400 AI-specific) — a skills swap, not a net reduction ([W5-015](../W5_skills_ai.md#w5-015)).
- **Education pipeline mismatch.** Graduate supply projected to fall short by 30% in EV/smart-manufacturing fields ([W5-022](../W5_skills_ai.md#w5-022), S2).
- **Compensation disadvantage.** Traditional OEMs pay ~$100K–$158K (median ~$125K), below tech-native rivals (W5-015).
- **AI literacy gap.** AI enters engineering without governance (W5-025); engineers need critical evaluation, verification discipline, provenance awareness.
- **Knowledge capture at scale.** AI knowledge capture (RAG, knowledge graphs) can reduce training time by up to 40% (W5-012, S11), but RAG quality depends on document quality, which is poor (W5-012, [W4-006](../W4_toolchain_standards.md#w4-006)).
- **45% of current automotive roles could be automated by 2030** (unverified; see replacement figures below) (W5-021, S2), requiring reskilling.

**Updated 2026-12-14:** Verified replacement figures (primary/official sources accessed 2026-12-14; survey/vendor figures labelled as such) should be preferred to the unverified 45%-automated-by-2030 claim above (and the ~40%-surge claim in Chapter 34), which this paragraph does not verify: (1) European Chips Skills Academy (ECSA) *Skills Strategy 2025* (EU-funded, Nov 2025) revised the EU semiconductor talent gap from 75,400 to ~65,000 by 2030; its 2025 industry survey (102 respondents, 75 organisations) reports ~114,000 expected retirements in 2024–2030 (~30% of the workforce), software engineers tied as hardest to fill (27% of respondents), and system architecture overtaking AI as the scarcest skill ([ECSA](https://chipsacademy.eu/news/ecsa-skills-strategy-2025/)). (2) Korea SPRi, Jan 2025, sample survey of 360 of 2,485 future-auto firms: SDV software shortage 21.1% (~7,000 people) vs 6.8% for future-auto overall ([SPRi IS-195](https://spri.kr/download/23603)). (3) QNX/Tier-2 *Under the Hood* 2025 (vendor-commissioned survey, n=1,100 embedded developers; perception): skills shortage cited by 44% as a delivery-disconnect cause; most critical skills — cybersecurity 58%, functional safety 53%, AI/ML 51% ([QNX PDF](https://qnx.software/content/dam/qnx-xwalk/pdf/reports/under-the-hood-sdv-developer-report-oct-2025.pdf)). (4) Tier-2 2025 Talent Shortage survey (employer survey, n=40,413, 42 countries): 74% in Transport, Logistics & Automotive report difficulty finding skilled talent ([Tier-2 report](https://www.manpowerthailand.com/-/media/project/superlight/manpower/sl-manpower-thailand/blogs/pdf/mpg-talent-shortage-2025.pdf)). TODO(author): retain the original 45% claim only with a traceable primary source, or remove it.

**Problem IDs:** W5-001…W5-025, [G1-034](../G1_semiconductor_hardware.md#g1-034), [G3-026](../G3_cloud_fleet.md#g3-026).

---

## 39.8 Trend 8 — Standards and regulation evolution

Standards and regulations are themselves a source of emerging challenge ([W4-026](../W4_toolchain_standards.md#w4-026), [W1-014](../W1_requirements_system.md#w1-014)).

**Emerging challenges:**
- **Standards evolution.** ISO, UNECE, AUTOSAR evolve on different cycles; regional regulations diverge; OEMs must satisfy multiple overlapping regimes (W4-026, W1-014).
- **AI governance.** Emerging AI governance requirements (ISO/PAS 8800, EU AI Act) will impose new compliance obligations ([W5-025](../W5_skills_ai.md#w5-025), [W5-019](../W5_skills_ai.md#w5-019), [W5-020](../W5_skills_ai.md#w5-020)).
- **Cybersecurity supply-chain burden.** ISO/SAE 21434 and UNECE R155 require CSMS spanning the supply chain, which most OEMs cannot fully observe ([W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015)).
- **Software update regulation.** UNECE R156 / ISO 24089 require SUMS, software identity, and evidence at fleet scale ([W4-016](../W4_toolchain_standards.md#w4-016), [G3-017](../G3_cloud_fleet.md#g3-017)).
- **SOTIF.** ISO 21448 requires enumerating unknown unsafe scenarios; does not scale ([W4-017](../W4_toolchain_standards.md#w4-017), [W3-018](../W3_testing_validation.md#w3-018)).
- **MISRA/CERT churn.** Standard version churn and migration burden ([W4-009](../W4_toolchain_standards.md#w4-009)); undecidable rules require manual review ([W4-010](../W4_toolchain_standards.md#w4-010)).

**Problem IDs:** W1-014, [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-013](../W4_toolchain_standards.md#w4-013), W4-014, W4-015, W4-016, W4-017, W4-026, W5-019, W5-020, W5-025.

---

## 39.9 Emerging challenge summary matrix

| Emerging challenge | Time horizon | Primary problem IDs | Amplification of |
|---|---|---|---|
| Centralisation concentrates risk | 0–5 yr | [W1-016](../W1_requirements_system.md#w1-016), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-027](../G2_vehicle_domains.md#g2-027) | [W2-004](../W2_autosar_middleware.md#w2-004), [W2-009](../W2_autosar_middleware.md#w2-009), [W1-010](../W1_requirements_system.md#w1-010) |
| Safety-critical OTA scope | 0–5 yr | [G3-018](../G3_cloud_fleet.md#g3-018), [W2-010](../W2_autosar_middleware.md#w2-010), [W4-016](../W4_toolchain_standards.md#w4-016) | [G3-001](../G3_cloud_fleet.md#g3-001), [G3-019](../G3_cloud_fleet.md#g3-019) |
| AI in safety-critical engineering | 0–5 yr | [W5-017](../W5_skills_ai.md#w5-017), [W5-019](../W5_skills_ai.md#w5-019), [W4-030](../W4_toolchain_standards.md#w4-030) | [W5-016](../W5_skills_ai.md#w5-016), [W5-018](../W5_skills_ai.md#w5-018), [W5-025](../W5_skills_ai.md#w5-025) |
| ML-based perception safety (SOTIF) | 0–5 yr | [W4-017](../W4_toolchain_standards.md#w4-017), [W3-018](../W3_testing_validation.md#w3-018), [G2-001](../G2_vehicle_domains.md#g2-001) | [W1-004](../W1_requirements_system.md#w1-004), [W5-005](../W5_skills_ai.md#w5-005) |
| Obsolescence acceleration | 5–10 yr | [G1-007](../G1_semiconductor_hardware.md#g1-007), [G1-008](../G1_semiconductor_hardware.md#g1-008), [G1-009](../G1_semiconductor_hardware.md#g1-009) | [G1-003](../G1_semiconductor_hardware.md#g1-003), [G1-006](../G1_semiconductor_hardware.md#g1-006) |
| Data volume vs pipelines | 0–5 yr | [G3-003](../G3_cloud_fleet.md#g3-003), [G3-006](../G3_cloud_fleet.md#g3-006), [G3-028](../G3_cloud_fleet.md#g3-028) | [G3-005](../G3_cloud_fleet.md#g3-005), [G3-020](../G3_cloud_fleet.md#g3-020) |
| Privacy/sovereignty at scale | 0–5 yr | [G3-008](../G3_cloud_fleet.md#g3-008), [G3-022](../G3_cloud_fleet.md#g3-022), [G3-023](../G3_cloud_fleet.md#g3-023) | [G3-010](../G3_cloud_fleet.md#g3-010), [G3-011](../G3_cloud_fleet.md#g3-011) |
| Cybersecurity attack surface | 0–5 yr | [G3-009](../G3_cloud_fleet.md#g3-009), [G2-024](../G2_vehicle_domains.md#g2-024), [G4-025](../G4_energy_thermal.md#g4-025) | [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W5-004](../W5_skills_ai.md#w5-004) |
| EV/charging/energy-thermal | 0–5 yr | [G4-001](../G4_energy_thermal.md#g4-001)…[G4-032](../G4_energy_thermal.md#g4-032), [G2-010](../G2_vehicle_domains.md#g2-010)…[G2-013](../G2_vehicle_domains.md#g2-013) | [G2-025](../G2_vehicle_domains.md#g2-025), [G2-032](../G2_vehicle_domains.md#g2-032) |
| Workforce retirement cliff | 5–10 yr | [W5-012](../W5_skills_ai.md#w5-012), [W5-023](../W5_skills_ai.md#w5-023) | [W5-001](../W5_skills_ai.md#w5-001)…W5-005, [W5-022](../W5_skills_ai.md#w5-022) |
| AI governance absence | 0–5 yr | W5-025, [W5-020](../W5_skills_ai.md#w5-020) | W4-030, W5-016…W5-020 |
| Standards/regulation evolution | 5–10 yr | [W4-026](../W4_toolchain_standards.md#w4-026), [W1-014](../W1_requirements_system.md#w1-014) | [W4-011](../W4_toolchain_standards.md#w4-011)…W4-017 |

---

## 39.10 What the research record says will NOT be solved soon

Based on the evidence, the following are unlikely to be resolved within the next 5 years:

1. **Timing analysis as a design constraint** ([W1-010](../W1_requirements_system.md#w1-010), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-006](../W2_autosar_middleware.md#w2-006), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008)). Tools do not compose; no industry consensus on method.
2. **Scenario coverage completeness for ADAS/SOTIF** ([W3-018](../W3_testing_validation.md#w3-018), [W4-017](../W4_toolchain_standards.md#w4-017)). The scenario space is unbounded; no completeness metric.
3. **Certified AI in safety-critical engineering** ([W4-030](../W4_toolchain_standards.md#w4-030), [W5-019](../W5_skills_ai.md#w5-019), [W5-020](../W5_skills_ai.md#w5-020)). Regulatory frameworks (ISO/PAS 8800) are still emerging.
4. **vECU fidelity standards and acceptance criteria** ([W4-019](../W4_toolchain_standards.md#w4-019), CQ-034). No regulator-accepted criteria; FMI vs AUTOSAR split.
5. **End-to-end digital thread** ([W4-001](../W4_toolchain_standards.md#w4-001), [W4-007](../W4_toolchain_standards.md#w4-007), [W4-024](../W4_toolchain_standards.md#w4-024), [W4-028](../W4_toolchain_standards.md#w4-028)). Composition gap is structural; no single vendor owns the flow.
6. **Structural talent shortage** ([W5-001](../W5_skills_ai.md#w5-001)…[W5-005](../W5_skills_ai.md#w5-005), [W5-022](../W5_skills_ai.md#w5-022), [W5-023](../W5_skills_ai.md#w5-023)). Education and compensation lag by years.
7. **Obsolescence** ([G1-007](../G1_semiconductor_hardware.md#g1-007)…[G1-009](../G1_semiconductor_hardware.md#g1-009)). Semiconductor EOL mismatch is structural; last-time buys persist.

These are the problems that will dominate the next decade and that the industry has not yet found a way to address (Task.md §12: problems that will emerge over the next 5–10 years; §17: what problems will become more serious).

---

## 39.11 Evidence limitations

- Emerging-challenge projections are extrapolations from current trends and problem records; they are research hypotheses, not forecasts.
- Cost and workforce figures are estimates from commercial reports and industry articles, not audited.
- SDV maturity claims are largely vendor/OEM marketing; independent production-scale evidence is limited.
- No OEM-internal data was available.

---

## 39.12 Cross-references

- **Chapter 35 (Catalogue):** full ID list.
- **Chapter 36 (Root-Cause):** root-cause families.
- **Chapter 37 (Cross-Domain Dependency):** dependency maps.
- **Chapter 38 (Unsolved/Underserved):** gaps with insufficient existing solutions.
- **Chapter 40 (Consolidated Findings):** final synthesis.
- **Part V (Chapters 28–34):** future automotive engineering.

---

*End of Chapter 39.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

