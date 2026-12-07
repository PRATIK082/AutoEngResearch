# Part III — Chapter 22: Quality, Safety, and Cybersecurity Challenges

**Book:** *The State of Automotive Software Engineering*
**Part:** III — Industry Problem Investigation
**Chapter:** 22 — Quality, Safety, and Cybersecurity Challenges
**Source workstreams:** W2, W3, W4, W5, W6, G2, G3, G4, G5

---

**G9-G11** scope-header range `(G9-G11)` — **G9 — Powertrain & EV deep-dive** ([G9-001](../KNOWLEDGE_INDEX.md#g9-001)..G9-006) See `research/G9_powertrain_ev.md`, **G10 — AD/ADAS domain deep-dive** ([G10-001](../KNOWLEDGE_INDEX.md#g10-001)..G10-015) See `research/G10_adadas.md`, **G11 — Infotainment & Cockpit deep-dive** ([G11-001](../KNOWLEDGE_INDEX.md#g11-001)..G11-008) See `research/G11_infotainment.md`

## 22.0 Chapter purpose and problem map

This chapter collects problems of software quality, functional safety (ISO 26262), SOTIF (ISO 21448), and cybersecurity (ISO/SAE 21434, UNECE R155/R156).

| Group | Problem IDs | Count |
|---|---|---|
| Functional safety (W2/W4/W3/W5) | [W2-004](../W2_autosar_middleware.md#w2-004), [W2-018](../W2_autosar_middleware.md#w2-018), [W3-034](../W3_testing_validation.md#w3-034), [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W5-003](../W5_skills_ai.md#w5-003), [W5-019](../W5_skills_ai.md#w5-019) | 7 |
| SOTIF | [W4-017](../W4_toolchain_standards.md#w4-017) | 1 |
| Cybersecurity (W4/W5/G2/G3/G4) | [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W5-004](../W5_skills_ai.md#w5-004), [G2-024](../G2_vehicle_domains.md#g2-024), [G3-009](../G3_cloud_fleet.md#g3-009), [G4-025](../G4_energy_thermal.md#g4-025) | 6 |
| Quality/code (W4/W3) | [W4-008](../W4_toolchain_standards.md#w4-008), [W4-009](../W4_toolchain_standards.md#w4-009), [W4-010](../W4_toolchain_standards.md#w4-010), [W3-003](../W3_testing_validation.md#w3-003), [W3-027](../W3_testing_validation.md#w3-027) | 5 |
| Safety of ADAS/vehicle domains | [G2-007](../G2_vehicle_domains.md#g2-007), [G2-008](../G2_vehicle_domains.md#g2-008), [G2-027](../G2_vehicle_domains.md#g2-027), [G4-024](../G4_energy_thermal.md#g4-024) | 4 |
| Compliance overhead (safety) | [W1-014](../W1_requirements_system.md#w1-014), [W3-025](../W3_testing_validation.md#w3-025), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-026](../W4_toolchain_standards.md#w4-026) | 4 |
| AI safety | [W5-017](../W5_skills_ai.md#w5-017), [W5-020](../W5_skills_ai.md#w5-020) | 2 |
| Cloud/compliance | [G3-017](../G3_cloud_fleet.md#g3-017) | 1 |

---