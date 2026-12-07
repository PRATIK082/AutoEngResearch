# Part III — Chapter 15: Architecture Problems

**Book:** *The State of Automotive Software Engineering*
**Part:** III — Industry Problem Investigation
**Chapter:** 15 — Architecture Problems
**Source workstreams:** W1, W2, G1, G2, G3, W7

---

**G7** scope-header range `(G7)` — **G7 — SWC partitioning & multicore** ([G7-001](../KNOWLEDGE_INDEX.md#g7-001)..G7-010) See `research/G7_swc_partitioning.md`

## 15.0 Chapter purpose and problem map

Architecture problems are the structural problems of how automotive software is organised: layered stacks, Classic vs Adaptive, zonal/centralised computing, mixed-criticality consolidation, middleware, and cloud/edge architecture. They are distinct from low-level technical problems (Chapter 14) and from integration execution (Chapter 16).

| Group | Problem IDs | Count |
|---|---|---|
| System/architecture (W1) | [W1-007](../W1_requirements_system.md#w1-007), [W1-008](../W1_requirements_system.md#w1-008), [W1-009](../W1_requirements_system.md#w1-009), [W1-016](../W1_requirements_system.md#w1-016), [W1-017](../W1_requirements_system.md#w1-017) | 5 |
| Timing/network (W1) | [W1-010](../W1_requirements_system.md#w1-010), [W1-018](../W1_requirements_system.md#w1-018) | 2 |
| AUTOSAR Classic/Adaptive & middleware (W2) | [W2-002](../W2_autosar_middleware.md#w2-002), [W2-003](../W2_autosar_middleware.md#w2-003), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-005](../W2_autosar_middleware.md#w2-005), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-016](../W2_autosar_middleware.md#w2-016), [W2-018](../W2_autosar_middleware.md#w2-018), [W2-020](../W2_autosar_middleware.md#w2-020) | 8 |
| Hardware architecture (G1) | [G1-015](../G1_semiconductor_hardware.md#g1-015), [G1-016](../G1_semiconductor_hardware.md#g1-016), [G1-024](../G1_semiconductor_hardware.md#g1-024), [G1-033](../G1_semiconductor_hardware.md#g1-033) | 4 |
| Vehicle-domain architecture (G2) | [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-027](../G2_vehicle_domains.md#g2-027), [G2-032](../G2_vehicle_domains.md#g2-032) | 5 |
| Cloud/edge architecture (G3) | [G3-004](../G3_cloud_fleet.md#g3-004), [G3-005](../G3_cloud_fleet.md#g3-005), [G3-006](../G3_cloud_fleet.md#g3-006), [G3-007](../G3_cloud_fleet.md#g3-007), [G3-013](../G3_cloud_fleet.md#g3-013), [G3-023](../G3_cloud_fleet.md#g3-023) | 6 |

---