---
id: part5_ch28_sdv
title: "Part V — Future Automotive Engineering — Chapter 28 — Software-Defined Vehicles (SDV)"
type: concept
summary: "A Software-Defined Vehicle (SDV) reorganises the vehicle around centralised compute, service-oriented software, and over-the-air (OTA) updatability, so that vehicle capability is delivered."
layer: adaptive-platform
tags: [architecture/sdv, autosar/adaptive, ota]
platform: [AUTOSAR Classic, AUTOSAR Adaptive]
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part V — Future Automotive Engineering

## Chapter 28 — Software-Defined Vehicles (SDV)

### Summary

A Software-Defined Vehicle (SDV) reorganises the vehicle around centralised compute, service-oriented software, and over-the-air (OTA) updatability, so that vehicle capability is delivered and evolved primarily through software rather than hardware. The SDV is best understood not as a technology upgrade but as a socio-technical re-platforming: it exposes every legacy assumption in the industry's ECUs, toolchains, standards, organisations, and skills ([W1-016](../W1_requirements_system.md#w1-016), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-010](../W2_autosar_middleware.md#w2-010), [W5-024](../W5_skills_ai.md#w5-024)). The research record does not support the view that SDV is already achieved; it shows a large gap between vision and production reality, concentrated in mixed-criticality consolidation, timing predictability, OTA scope, variant management, cybersecurity, and workforce readiness ([G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022), [G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018)). This chapter maps those gaps and links them to the underlying problem records.

---

### 28.1 What an SDV actually requires

The SDV vision rests on several simultaneous shifts:

1. **Centralised / zonal compute** replaces dozens of domain ECUs with a small number of high-performance computers and zone controllers ([G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022)).
2. **Service-oriented software** replaces static, signal-based AUTOSAR Classic communication with dynamic service discovery (SOME/IP, DDS) ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008)).
3. **Hypervisors / virtualisation** host mixed-criticality workloads on shared silicon ([W2-009](../W2_autosar_middleware.md#w2-009), [G2-027](../G2_vehicle_domains.md#g2-027)).
4. **OTA as the primary delivery channel** for features, fixes, and calibration ([W2-010](../W2_autosar_middleware.md#w2-010), [W4-016](../W4_toolchain_standards.md#w4-016), [G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019)).
5. **Continuous development and data feedback** from the fleet ([G3-003](../G3_cloud_fleet.md#g3-003), [G3-005](../G3_cloud_fleet.md#g3-005), [G3-021](../G3_cloud_fleet.md#g3-021)).

Each of these is individually hard; doing them together, while maintaining ASIL-D safety and UNECE R155/R156 compliance, is the core unsolved problem of the decade ([W1-016](../W1_requirements_system.md#w1-016), [W4-015](../W4_toolchain_standards.md#w4-015), W4-016).

---

### 28.2 SDV problem map

| Problem ID | Title | Why it blocks SDV |
|---|---|---|
| [W1-016](../W1_requirements_system.md#w1-016) | Zonal/centralised architecture: new challenges | Mixed criticality, timing, redundancy, thermal, single point of failure |
| [W2-002](../W2_autosar_middleware.md#w2-002) | Classic vs. Adaptive interoperability | Signal-based and service-based models must coexist for years |
| [W2-003](../W2_autosar_middleware.md#w2-003) | Adaptive Platform immaturity | Stabilisation churn; limited production traction |
| [W2-009](../W2_autosar_middleware.md#w2-009) | Hypervisor/mixed-criticality consolidation | Virtualisation overhead and certification uncertainty |
| [W2-010](../W2_autosar_middleware.md#w2-010) | OTA/FOTA safe-state activation and rollback | Complex, safety-relevant, immature |
| [W2-016](../W2_autosar_middleware.md#w2-016) | Classic-to-Adaptive migration requires full redesign | Communication model mismatch |
| [W2-018](../W2_autosar_middleware.md#w2-018) | Adaptive targets ASIL-B only | Safety-integrity gap vs. ASIL-D Classic |
| [W4-016](../W4_toolchain_standards.md#w4-016) | UNECE R156 / ISO 24089 software-update complexity | Evidence and identity at fleet scale |
| [W4-019](../W4_toolchain_standards.md#w4-019) | vECU fidelity gaps | Virtual validation cannot fully replace HIL |
| [W5-024](../W5_skills_ai.md#w5-024) | SDV / centralised computing skill gap | Hypervisor, SOA, OTA skills scarce |
| [G2-019](../G2_vehicle_domains.md#g2-019) | Gateway and central computing consolidation | Resource contention, thermal, supplier disruption |
| [G2-021](../G2_vehicle_domains.md#g2-021) | Zonal architecture software migration | Legacy software not designed for zonal deployment |
| [G2-022](../G2_vehicle_domains.md#g2-022) | HPC resource allocation / scheduling / thermal | Real-time guarantees on shared accelerators |
| [G3-001](../G3_cloud_fleet.md#g3-001) | OTA campaign orchestration at fleet scale | Stateful, safety-aware campaigns unsolved |
| [G3-018](../G3_cloud_fleet.md#g3-018) | OTA rollback and safe-state activation | Cross-ECU consistency at fleet scale |
| [G3-019](../G3_cloud_fleet.md#g3-019) | OTA targeting and dependency management | SBOM-driven eligibility error-prone |

---

### 28.3 The "thinking vs. acting" separation

A recurring architectural pattern in SDV roadmaps is the separation of **thinking** (high-level, AI/ADAS, infotainment, cloud-connected) from **acting** (real-time, safety-critical control of brakes, steering, powertrain). The research record shows this separation is conceptually clean but practically difficult:

- **Timing analysis is unsolved** for AUTOSAR and consolidated compute ([W1-010](../W1_requirements_system.md#w1-010), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [W2-013](../W2_autosar_middleware.md#w2-013)). Without end-to-end timing guarantees, the "thinking" layer cannot safely command the "acting" layer under all conditions.
- **Freedom from Interference (FFI) on consolidated compute** is not yet demonstrated to the satisfaction of assessors (W2-004, [G2-027](../G2_vehicle_domains.md#g2-027)). Shared caches, buses, and memory create interference channels that are hard to analyse (W1-010).
- **Hypervisor certification** for mixed-criticality automotive workloads remains costly and uncertain ([W2-009](../W2_autosar_middleware.md#w2-009), G2-027, [G2-028](../G2_vehicle_domains.md#g2-028)). Aerospace-inspired partitioning (ARINC 653) is an inspiration, not a drop-in solution (G2-028).

The result is that most production "SDVs" today are **partial**: they centralise infotainment and some ADAS while retaining distributed safety-critical ECUs. This hybrid is likely to persist (cross-cutting theme 7 in the knowledge index).

---

### 28.4 OTA is the SDV lifecycle, not a feature

In an SDV, OTA is not a delivery mechanism bolted on at the end; it is the lifecycle. The research record shows OTA is currently the single biggest gap between SDV ambition and reality:

- **Vehicle-side OTA is immature** for safety-critical ECUs: background install, safe-state activation, rollback, and cross-ECU consistency are unsolved ([W2-010](../W2_autosar_middleware.md#w2-010), [G3-018](../G3_cloud_fleet.md#g3-018)).
- **Cloud-side OTA orchestration** at fleet scale (targeting, campaigns, dependencies) is bespoke and error-prone ([G3-001](../G3_cloud_fleet.md#g3-001), [G3-019](../G3_cloud_fleet.md#g3-019)).
- **Compliance evidence** (UNECE R156 / ISO 24089) requires knowing exactly which software runs on which vehicle and whether an update affects type approval; this is not yet automatable at scale ([W4-016](../W4_toolchain_standards.md#w4-016), [G3-017](../G3_cloud_fleet.md#g3-017)).
- **Most OEMs still OTA only infotainment**; safety-critical OTA remains rare (G3-018, W2-010).

The economic consequence is large: inadequate OTA capability is estimated to cost OEMs ~$900M/year in US+Europe in avoidable physical visits (G3-001, trade-group estimate, not audited). Until OTA scope widens to safety-critical ECUs, the "defined by software" claim is only partially true.

---

### 28.5 Variant and configuration complexity does not disappear in SDV

SDV proponents sometimes imply that software can absorb variant complexity. The research record shows the opposite: **SDV multiplies variant complexity** by adding software versions, feature flags, and OTA eligibility to the existing hardware/regional/regulatory matrix ([W1-011](../W1_requirements_system.md#w1-011), [W2-011](../W2_autosar_middleware.md#w2-011), [G3-019](../G3_cloud_fleet.md#g3-019)).

- Vehicle software bill-of-materials (SBOM) tracking across millions of vehicles is not standardised (G3-019, [G3-017](../G3_cloud_fleet.md#g3-017)).
- Targeting an update to the correct subset of vehicles is error-prone; mis-targeting can brick vehicles (G3-019).
- Variant binding-time confusion (design-time vs. run-time configuration) persists from Classic AUTOSAR into SDV (W2-011).

SDV therefore requires **stronger**, not weaker, configuration management. This is a recurring theme: centralisation concentrates complexity rather than eliminating it.

---

### 28.6 Safety, cybersecurity, and compliance in SDV

SDV enlarges the safety and cybersecurity surface area:

- **Mixed-criticality consolidation** raises freedom-from-interference and certification challenges ([W2-004](../W2_autosar_middleware.md#w2-004), [W2-009](../W2_autosar_middleware.md#w2-009), [G2-027](../G2_vehicle_domains.md#g2-027), [G2-028](../G2_vehicle_domains.md#g2-028)).
- **Cybersecurity attack surface** expands with connectivity, OTA, and central compute; ISO/SAE 21434 and UNECE R155 impose lifecycle-wide engineering ([W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [G2-024](../G2_vehicle_domains.md#g2-024), [G3-009](../G3_cloud_fleet.md#g3-009)).
- **SOTIF (ISO 21448) and emerging AI-safety standards** (ISO/PAS 8800) must cover ML-based perception that increasingly runs on central HPC ([W4-017](../W4_toolchain_standards.md#w4-017), [W5-019](../W5_skills_ai.md#w5-019), [G2-001](../G2_vehicle_domains.md#g2-001)).
- **Compliance cost** (ISO 26262, ASPICE, ISO/SAE 21434, UNECE R155/R156) is a genuine, not merely administrative, burden that SDV increases ([W1-014](../W1_requirements_system.md#w1-014), [W4-011](../W4_toolchain_standards.md#w4-011)–[W4-013](../W4_toolchain_standards.md#w4-013), [W4-016](../W4_toolchain_standards.md#w4-016)).

The boundary between genuine safety work and avoidable overhead remains organisation-specific and poorly measured (W1-014). SDV does not resolve this; it intensifies it.

---

### 28.7 Organisation and skills

SDV requires skills that the industry structurally lacks:

- **Hypervisor, service-oriented middleware, OTA orchestration, cloud, and data engineering** are scarce ([W5-024](../W5_skills_ai.md#w5-024), [W5-001](../W5_skills_ai.md#w5-001), [W5-005](../W5_skills_ai.md#w5-005), [W5-007](../W5_skills_ai.md#w5-007)).
- **Compensation disadvantage** vs. tech-native rivals drives talent away ([W5-015](../W5_skills_ai.md#w5-015)).
- **Education pipeline** produces general-purpose software engineers, not SDV engineers ([W5-022](../W5_skills_ai.md#w5-022)).
- **Aging workforce and knowledge loss** threaten the tacit integration knowledge that SDV programs depend on ([W5-012](../W5_skills_ai.md#w5-012), [W5-023](../W5_skills_ai.md#w5-023)).

The research record shows SDV roadmaps are frequently blocked not by technology but by the absence of people who can operate the new stack (W5-024, upperlev/S7, S10).

---

### 28.8 Production case: *Neue Klasse* (Updated 2026-12-15)

**Dated update — OEM-reported, accessed 2026-12-15.** The *Neue Klasse* platform of an OEM provides a named production-programme case for the architecture described in §28.1. The OEM reported that series production of the first *Neue Klasse* model, the fully electric iX3, would get underway in late October 2025, with the first variant rolling off the production line from autumn 2025 ([OEM press release, 17 September 2025](https://newsroom.bmwgroup.com/global/efficient-sustainable-digital-new-bmw-group-plant-debrecen-set-to-begin-series-production-of-the-bmw-ix3-in-late-october/); [OEM press release, 5 September 2025](https://newsroom.bmwgroup.com/global/the-start-of-a-new-era-the-new-bmw-ix3/)). Series production is not the same as market launch: the same OEM release puts European market launch in spring 2026.

The OEM describes the platform's electronic architecture as the basis for its next-generation SDV, and the iX3 as a software-defined vehicle built on four central high-performance computers (“Superbrains”) pooling processing power for driving dynamics, automated driving, infotainment, and basic/body-and-comfort functions (vehicle access, climate control, and comfort). The OEM reports (OEM-reported) that the four Superbrains provide more than 20 times the computing power of the current vehicle generation, and that the architecture is intended to scale across all drivetrain variants and vehicle segments — with the first model, iX3, being fully electric ([OEM press release, 11 March 2025](https://newsroom.bmwgroup.com/global/four-superbrains-for-the-neue-klasse-more-intelligent-more-efficient-more-powerful/)). Software platforms run on the Superbrains with vehicle functions on top and a shared service/middleware layer providing cybersecurity and over-the-air update capability, which the OEM presents as decoupling vehicle and software development so models can receive over-the-air upgrades across generations (OEM-reported).

On software scale, the OEM reported (OEM-reported, March 2025, before series production) that development teams were working on well over 1,000 software modules, around 40 GB of software, and over 500 million lines of code for *Neue Klasse*, to be integrated into the Superbrains and the rest of the vehicle electronics (see Chapter 1 audit of comparable lines-of-code claims).

**Caveat.** This is OEM-reported evidence for one programme, accessed 2026-12-15, not an independent audit. It narrows the “SDV is not yet in production” gap for this programme, but the sources consulted disclose no independent production data on timing guarantees, freedom from interference, hypervisor certification, safety-critical OTA scope, variant/SBOM management, or workforce readiness, so the gaps in §28.2–§28.7 remain open. The production-start and architecture claims are dated September/March 2025 OEM releases respectively; no post-launch operational evidence is cited here.

---

### 28.9 Evidence limitations

- SDV maturity claims are largely vendor/OEM marketing; independent production-scale evidence is limited.
- Cost figures (e.g., $900M/year) are trade-group estimates, not audited ([G3-001](../G3_cloud_fleet.md#g3-001)).
- Scenario-coverage and timing-analysis gaps are reported as unsolved in the literature, but their quantitative impact on SDV programs is not measured.
- The long-term equilibrium between Classic (safety-critical) and Adaptive (service-oriented) AUTOSAR is not settled; hybrid is the current reality (knowledge index theme 7).

---

### 28.10 Cross-references

- **Chapter 29 (Zonal and Centralised Computing):** the hardware/compute substrate of SDV.
- **Chapter 30 (AI-Native Automotive Engineering):** AI workloads on central compute.
- **Chapter 32 (Physical AI):** on-vehicle AI and its safety case.
- **Chapter 33 (Autonomous Engineering Workflows):** how SDV software is developed and released.
- **Chapter 34 (Future Workforce):** the human side of the SDV transition.
- **Part IV (Existing Solutions):** commercial tools and current AI adoption that SDV programs depend on.

---

### Problem IDs referenced in this chapter

[W1-010](../W1_requirements_system.md#w1-010), [W1-011](../W1_requirements_system.md#w1-011), [W1-014](../W1_requirements_system.md#w1-014), [W1-016](../W1_requirements_system.md#w1-016); [W2-002](../W2_autosar_middleware.md#w2-002), [W2-003](../W2_autosar_middleware.md#w2-003), [W2-004](../W2_autosar_middleware.md#w2-004), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-010](../W2_autosar_middleware.md#w2-010), [W2-011](../W2_autosar_middleware.md#w2-011), [W2-013](../W2_autosar_middleware.md#w2-013), [W2-016](../W2_autosar_middleware.md#w2-016), [W2-018](../W2_autosar_middleware.md#w2-018); [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W4-016](../W4_toolchain_standards.md#w4-016), [W4-017](../W4_toolchain_standards.md#w4-017), [W4-019](../W4_toolchain_standards.md#w4-019); [W5-001](../W5_skills_ai.md#w5-001), [W5-005](../W5_skills_ai.md#w5-005), [W5-007](../W5_skills_ai.md#w5-007), [W5-012](../W5_skills_ai.md#w5-012), [W5-015](../W5_skills_ai.md#w5-015), [W5-019](../W5_skills_ai.md#w5-019), [W5-022](../W5_skills_ai.md#w5-022), [W5-023](../W5_skills_ai.md#w5-023), [W5-024](../W5_skills_ai.md#w5-024); [G2-001](../G2_vehicle_domains.md#g2-001), [G2-019](../G2_vehicle_domains.md#g2-019), [G2-021](../G2_vehicle_domains.md#g2-021), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-024](../G2_vehicle_domains.md#g2-024), [G2-027](../G2_vehicle_domains.md#g2-027), [G2-028](../G2_vehicle_domains.md#g2-028), [G2-031](../G2_vehicle_domains.md#g2-031); [G3-001](../G3_cloud_fleet.md#g3-001), [G3-003](../G3_cloud_fleet.md#g3-003), [G3-005](../G3_cloud_fleet.md#g3-005), [G3-009](../G3_cloud_fleet.md#g3-009), [G3-017](../G3_cloud_fleet.md#g3-017), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019), [G3-021](../G3_cloud_fleet.md#g3-021).

---

*End of Chapter 28.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

