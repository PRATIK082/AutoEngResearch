# Part III — Chapter 16: Integration Problems

**Book:** *The State of Automotive Software Engineering*
**Part:** III — Industry Problem Investigation
**Chapter:** 16 — Integration Problems
**Source workstreams:** W1, W2, W3, W4, W5, W6, W7, G1, G2, G3

---

**G8** scope-header range `(G8)` — **G8 — Body & comfort deep-dive** ([G8-001](../KNOWLEDGE_INDEX.md#g8-001)..G8-024) See `research/G8_body_comfort.md`

## 16.0 Chapter purpose and problem map

Integration is where automotive programs fail late and expensively. This chapter collects problems of component, ECU, network, supplier, and fleet integration. It complements Chapter 14 (technical) and Chapter 17 (testing).

| Group | Problem IDs | Count |
|---|---|---|
| Requirements/supplier handoff | [W1-006](../W1_requirements_system.md#w1-006), [W1-007](../W1_requirements_system.md#w1-007) | 2 |
| Integration execution (W5) | [W5-008](../W5_skills_ai.md#w5-008) | 1 |
| RTE/contract | [W2-012](../W2_autosar_middleware.md#w2-012) | 1 |
| Variant/binding | [W1-011](../W1_requirements_system.md#w1-011), [W2-011](../W2_autosar_middleware.md#w2-011), [G1-033](../G1_semiconductor_hardware.md#g1-033) | 3 |
| ARXML/interop | [W1-013](../W1_requirements_system.md#w1-013), [W4-002](../W4_toolchain_standards.md#w4-002), [W4-003](../W4_toolchain_standards.md#w4-003), [W4-005](../W4_toolchain_standards.md#w4-005) | 4 |
| Supplier/OEM toolchain | [W4-023](../W4_toolchain_standards.md#w4-023) | 1 |
| Hardware/software integration | [G1-015](../G1_semiconductor_hardware.md#g1-015), [G1-023](../G1_semiconductor_hardware.md#g1-023), [G1-031](../G1_semiconductor_hardware.md#g1-031) | 3 |
| Network integration | [W1-018](../W1_requirements_system.md#w1-018), [G2-020](../G2_vehicle_domains.md#g2-020), [G2-032](../G2_vehicle_domains.md#g2-032) | 3 |
| Vehicle-domain integration | [G2-006](../G2_vehicle_domains.md#g2-006), [G2-014](../G2_vehicle_domains.md#g2-014), [G2-015](../G2_vehicle_domains.md#g2-015) | 3 |
| Test-tool integration | [W3-036](../W3_testing_validation.md#w3-036), [W4-029](../W4_toolchain_standards.md#w4-029) | 2 |
| Cloud/fleet integration | [G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019), [G3-024](../G3_cloud_fleet.md#g3-024) | 4 |
| Configuration drift | W4-005 | (included above) |

---