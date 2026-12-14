---
id: part5_ch32_physical_ai
title: "Part V — Future Automotive Engineering — Chapter 32 — Physical AI and Intelligent Vehicles"
type: concept
summary: "Physical AI is AI that acts in the physical world: perception, prediction, planning, and control running on-vehicle, in real time, under safety."
layer: swc-application
tags: [domain/adas, ai/validation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Part V — Future Automotive Engineering

## Chapter 32 — Physical AI and Intelligent Vehicles

### Summary

Physical AI is AI that acts in the physical world: perception, prediction, planning, and control running on-vehicle, in real time, under safety constraints. In automotive, this is the ADAS/AD perception and planning stack, plus emerging intelligent control (energy management, thermal, motion control). The research record shows Physical AI is where automotive AI is most advanced in capability and most constrained in certification: ML is probabilistic, ISO 26262 is deterministic, scenario coverage is unbounded, and hardware (SoC/GPU/NPU) real-time guarantees are not established in general. Updated 2026-12-14: ISO/PAS 8800:2024 was published 2024-12-13 as a Publicly Available Specification (not a full International Standard) for AI in series-production road vehicles, with a follow-on ISO 8800 series under development, complementing ISO 26262/21448 for on-vehicle AI (§32.6); and AUTOSAR Adaptive R25-11 provides a standards-track partial answer on accelerator execution/testing (§32.5) without closing the real-time guarantee gap ([G2-001](../G2_vehicle_domains.md#g2-001), [G2-031](../G2_vehicle_domains.md#g2-031), [W1-004](../W1_requirements_system.md#w1-004), [W5-019](../W5_skills_ai.md#w5-019), [W4-017](../W4_toolchain_standards.md#w4-017), [G2-022](../G2_vehicle_domains.md#g2-022)). Physical AI is therefore the highest-value, highest-risk frontier of the SDV.

---

### 32.1 What Physical AI requires in a vehicle

Physical AI in vehicles has four layers:

1. **Perception:** sensor fusion (camera, radar, lidar, ultrasonic) into a world model ([G2-001](../G2_vehicle_domains.md#g2-001)).
2. **Prediction:** behaviour prediction of other road users, environment.
3. **Planning and control:** trajectory planning, motion control, actuator commands ([G2-014](../G2_vehicle_domains.md#g2-014), [G2-006](../G2_vehicle_domains.md#g2-006)).
4. **Learning and adaptation:** data collection, model updates, fleet learning ([G3-003](../G3_cloud_fleet.md#g3-003), [G3-012](../G3_cloud_fleet.md#g3-012), [G3-013](../G3_cloud_fleet.md#g3-013)).

Each layer has unsolved problems, and the layers interact: a perception error becomes a planning error becomes an actuator command.

---

### 32.2 Physical AI problem map

| Problem ID | Title | Physical-AI relevance |
|---|---|---|
| [G2-001](../G2_vehicle_domains.md#g2-001) | ADAS perception: sensor fusion, ML lifecycle, ODD | Core of physical AI |
| [G2-002](../G2_vehicle_domains.md#g2-002) | ADAS real-time scheduling and priority risks | Timing of perception/control |
| [G2-006](../G2_vehicle_domains.md#g2-006) | Chassis/vehicle dynamics: ESC/ABS/TCS | AI-assisted control integration |
| [G2-010](../G2_vehicle_domains.md#g2-010) | EV powertrain: inverter, torque management | AI in torque control |
| [G2-014](../G2_vehicle_domains.md#g2-014) | Vehicle motion control: actuator coordination | Shared actuators, safety case |
| [G2-022](../G2_vehicle_domains.md#g2-022) | HPC: resource allocation, scheduling, thermal | Real-time AI on shared accelerators |
| [G2-024](../G2_vehicle_domains.md#g2-024) | Vehicle security: attack surface | AI models as attack target |
| [G2-031](../G2_vehicle_domains.md#g2-031) | ADAS scenario validation and coverage gap | Unbounded scenario space |
| [W1-004](../W1_requirements_system.md#w1-004) | ML/AI-specific requirements and traceability | Data, ODD, monitors not in classic RE |
| [W1-010](../W1_requirements_system.md#w1-010) | Timing analysis unsolved | Perception-to-actuation latency |
| [W4-017](../W4_toolchain_standards.md#w4-017) | SOTIF validation doesn't scale | Unknown unsafe scenarios |
| [W5-005](../W5_skills_ai.md#w5-005) | AI/ML engineering capabilities gap | Few engineers bridge ML and safety |
| [W5-019](../W5_skills_ai.md#w5-019) | AI-generated code safety and certification gap | Probabilistic vs. deterministic |
| [G3-012](../G3_cloud_fleet.md#g3-012) | Remote diagnostics and predictive maintenance | Fleet learning and feedback |
| [G3-013](../G3_cloud_fleet.md#g3-013) | Digital twin sync and fidelity | Simulation and validation support |

---

### 32.3 Perception, sensor fusion, and ODD (G2-001, W1-004)

ADAS perception must fuse heterogeneous sensors into a consistent world model and manage ML model training, data, and ODD ([G2-001](../G2_vehicle_domains.md#g2-001)). ML components are data-driven and opaque; requirements on data, ODD, and monitors are not handled by classic RE ([W1-004](../W1_requirements_system.md#w1-004)). ODD boundaries are poorly specified; training data quality and curation are ongoing burdens; model drift over vehicle life is a field risk (G2-001).

The research record is explicit that **ODD specification is a problem, not a solved input**: how OEMs currently specify training-data requirements is an unanswered question (G2-001 unanswered). Without a well-specified ODD, safety claims cannot be bounded.

---

### 32.4 Scenario coverage and validation (G2-031, W4-017, W3-018–W3-020)

ADAS validation requires scenario coverage across ODD, weather, lighting, and road conditions; the scenario space is effectively unbounded ([G2-031](../G2_vehicle_domains.md#g2-031), [W3-018](../W3_testing_validation.md#w3-018)). Real-world testing is expensive and slow; simulation fidelity is limited; edge cases are rare but critical (G2-031, [W3-019](../W3_testing_validation.md#w3-019), [W3-020](../W3_testing_validation.md#w3-020)). SOTIF (ISO 21448) addresses unknown unsafe scenarios but does not scale to enumeration ([W4-017](../W4_toolchain_standards.md#w4-017)).

AI can assist scenario generation and anomaly detection (G2-031), but coverage metrics are immature and simulation is not accepted as sole evidence (G2-031, W4-017). The research record does not establish achievable scenario coverage or regulatory acceptance of virtual validation.

---

### 32.5 Real-time execution on shared hardware (G2-022, W1-010, G2-002)

Physical AI must run in real time on shared SoC/GPU/NPU with mixed-criticality workloads. The problems:

- **Real-time guarantees on GPU/NPU** are not established as a general, portable guarantee ([G2-022](../G2_vehicle_domains.md#g2-022)). Updated 2026-12-14: AUTOSAR Adaptive R25-11 is a standards-track partial answer, not a closure of this gap — (i) *Specification of Safe Hardware Acceleration* (AP SWS SafeHardwareAcceleration, UID 1088; Document Status: published; Initial release 2025-11-27; Part of Standard Release R25-11) specifies functionality/API/configuration for a Safe Hardware Acceleration Functional Cluster that sends tasks for parallel execution to hardware accelerators, with device status monitoring, mandatory asynchronous error handling and a timeout-based locking concept; and (ii) the AP Hardware Test Manager (HTM) — concept CONC 713.1 "Hardware test manager on AP", Status Valid on the AUTOSAR concept roadmap, with AP RS HWTestManager (UID 1130) as an Initial release in R25-11 — provides standardised interfaces for registration/execution of hardware test patterns, supports DSP/GPU/NPU-class accelerators via a vendor-independent adapter pattern, and collects/reports test results, addressing systematic hardware validation particularly for AI/ML accelerators (sources, accessed 2026-12-14: https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_SafeHardwareAcceleration.pdf; https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf; https://www.autosar.org/standards/autosar-concept-roadmap).
- **Resource allocation, scheduling, and thermal management** under combined AI/graphics/control workloads are unsolved (G2-022, [G2-019](../G2_vehicle_domains.md#g2-019)).
- **Timing analysis** for perception-to-actuation chains is unsolved ([W1-010](../W1_requirements_system.md#w1-010), [G2-002](../G2_vehicle_domains.md#g2-002)).
- **Software portability across SoC generations** is limited, locking OEMs to silicon vendors (G2-022).

Updated 2026-12-14 caveat on the R25-11 partial answer: the Safe Hardware Acceleration concept is still listed as "draft" in concept-lifecycle terms (CONC 712.3 on https://www.autosar.org/standards/autosar-concept-roadmap, accessed 2026-12-14; and Table 2.1 of the AP Release Overview R25-11), even though the SWS document itself is an initial-release published specification; the SWS (§7.2.4) states that Safe Hardware Acceleration does not implement unified hardware resource management (accelerators differ too much) and leaves that to vendor extension, and the companion Explanation (§7.1; https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SafeHardwareAccelerationAPI.pdf, accessed 2026-12-14) states the API on its own cannot provide the required safety level and that actual implementation/integration is the platform vendor's responsibility. HTM in R25-11 is likewise requirements-level (AP RS, initial release) and concerns hardware test/health validation, not a scheduling or worst-case timing guarantee. The research record therefore still treats end-to-end real-time guarantees on shared accelerators as open engineering problems, not as solved by faster silicon or by these specifications alone.

---

### 32.6 Safety certification of ML (W5-019, W4-017, W1-004)

ML-based perception cannot be certified with conventional ISO 26262 evidence alone: ISO 26262 is deterministic/evidence-based; ML is probabilistic/data-driven ([W5-019](../W5_skills_ai.md#w5-019)). Updated 2026-12-14: the earlier literature-scoped ML-enhancement claim and any "PAS still maturing" framing are superseded. ISO/PAS 8800:2024, *Road vehicles — Safety and artificial intelligence*, was published 2024-12-13 (Edition 1; ISO lifecycle stage 60.60) as a Publicly Available Specification — i.e. a PAS, not a full International Standard (source: ISO standard 83303 page, https://www.iso.org/standard/83303.html, accessed 2026-12-14; TODO(author): direct fetch of that page returned 403 on 2026-12-14, so confirm against the live page before publication). Its scope is safety-related systems including E/E systems that use AI technology installed in series-production road vehicles (excluding mopeds), and it describes safety-related properties usable to construct a safety assurance claim for absence of unreasonable risk. A follow-on ISO 8800 series is under development as Approved Work Items (e.g. ISO/AWI 8800-1, https://www.iso.org/standard/94070.html; ISO/AWI 8800-2, https://www.iso.org/standard/94071.html; both accessed 2026-12-14). Assessors and engineers still lack ML safety expertise ([W5-005](../W5_skills_ai.md#w5-005), W5-019).

The consequence is that ML-based features are often scoped to lower ASIL levels or restricted ODDs to remain certifiable (W5-019). Updated 2026-12-14: publication of ISO/PAS 8800:2024 does not by itself establish that position as resolved — full ASIL-D ML certification feasibility/certification precedent remains not established on the evidence here (W5-019 unanswered).

Updated 2026-12-14 — two assurance objects must not be conflated (this chapter is primarily about (a)):

- **(a) AI IN the vehicle** (perception/planning/control and other on-vehicle AI elements): ISO/PAS 8800:2024 applies. Its AI safety assurance lifecycle complements ISO 26262 and ISO 21448 (SOTIF) for safety-related AI elements in series-production road vehicles. It is a PAS, not a full International Standard, and the follow-on ISO 8800 series is still under development (AWIs; see citations above).
- **(b) AI-ASSISTED ENGINEERING** (code/config/test generation and other software tools that use AI methods, including tools used to build the systems in (a)): ISO/PAS 8800:2024 explicitly "does not provide specific guidelines for software tools that use AI methods" (ISO abstract for standard 83303, https://www.iso.org/standard/83303.html, accessed 2026-12-14; TODO(author): direct fetch returned 403 on 2026-12-14 — confirm against the live page), so PAS 8800 does not apply here. Governance for (b) is instead via general AI management/risk frameworks — ISO/IEC 42001 and the NIST AI Risk Management Framework — plus tool-confidence/tool-qualification evidence proportionate to the engineering use; see [automotive_ai_regulation.md](../ai_governance/automotive_ai_regulation.md) and [ai_engineering_accountability.md](../ai_governance/ai_engineering_accountability.md).

---

### 32.7 Cybersecurity and data (G2-024, G3-003, G3-012)

Physical AI models are attack targets (adversarial inputs, model extraction) and depend on data pipelines:

- **Attack surface** expands with connectivity and central compute ([G2-024](../G2_vehicle_domains.md#g2-024), [G3-009](../G3_cloud_fleet.md#g3-009)).
- **Data volume** from perception (video, lidar) overwhelms cloud pipelines ([G3-003](../G3_cloud_fleet.md#g3-003)).
- **Fleet learning** requires data collection, model updates, and validation loops that are not standardised ([G3-012](../G3_cloud_fleet.md#g3-012), [G3-013](../G3_cloud_fleet.md#g3-013)).
- **Data quality (veracity)** at fleet scale is a governance problem ([G3-020](../G3_cloud_fleet.md#g3-020)).

The research record does not establish secure, scalable fleet-learning pipelines for physical AI.

---

### 32.8 Evidence limitations

- Physical AI capability claims are largely vendor/OEM-reported; independent benchmarks are scarce.
- Achievable scenario coverage, real-time performance on shared accelerators, and full ASIL-D ML certification feasibility are not established.
- The long-term equilibrium between rule-based and learning-based control is not settled.

---

### 32.9 Cross-references

- **Chapter 28 (SDV):** the platform on which physical AI runs.
- **Chapter 29 (Zonal/Centralised):** the compute substrate.
- **Chapter 30 (AI-Native):** the engineering-side AI context.
- **Chapter 33 (Autonomous Workflows):** how physical AI is developed and validated.

---

### Problem IDs referenced in this chapter

[W1-004](../W1_requirements_system.md#w1-004), [W1-010](../W1_requirements_system.md#w1-010); [W4-017](../W4_toolchain_standards.md#w4-017); [W5-005](../W5_skills_ai.md#w5-005), [W5-019](../W5_skills_ai.md#w5-019); [G2-001](../G2_vehicle_domains.md#g2-001), [G2-002](../G2_vehicle_domains.md#g2-002), [G2-006](../G2_vehicle_domains.md#g2-006), [G2-010](../G2_vehicle_domains.md#g2-010), [G2-014](../G2_vehicle_domains.md#g2-014), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-024](../G2_vehicle_domains.md#g2-024), [G2-031](../G2_vehicle_domains.md#g2-031); [G3-003](../G3_cloud_fleet.md#g3-003), [G3-009](../G3_cloud_fleet.md#g3-009), [G3-012](../G3_cloud_fleet.md#g3-012), [G3-013](../G3_cloud_fleet.md#g3-013), [G3-020](../G3_cloud_fleet.md#g3-020).

---

*End of Chapter 32.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

