---
id: part6_ch35_problem_catalogue
title: "Part VI — Consolidated Problem Discovery — Chapter 35 — Automotive Engineering Problem Catalogue (W1–W5, G1–G4 rows; pointers to W6, W7 and G5)"
type: concept
summary: "This chapter lists row by row the original W1–W5 and G1–G4 problem records (258 rows in §§35.1–35.9), synthesises every workstream (W1–W7, G1–G5 and the fifteen G8-new full records), and points via the §35.0 pointer table to the remaining standalone records and to the 93 view/restated IDs (G6, G7, G8-view, G9, G10, G11). The reconciled catalogue (2026-12-15) holds 412 standalone full 24-field records and 93 view/restated IDs — 505 distinct IDs in total."
layer: process-tooling
tags: [debugging, documentation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Part VI — Consolidated Problem Discovery

## Chapter 35 — Automotive Engineering Problem Catalogue (W1–W5, G1–G4 rows; pointers to W6, W7 and G5)

**Book:** *The State of Automotive Software Engineering*  
**Part:** VI — Consolidated Problem Discovery  
**Chapter:** 35 — Automotive Engineering Problem Catalogue (W1–W5, G1–G4 rows; pointers to W6, W7 and G5)  
**Sources:** research/W1..W7, G1..G5; KNOWLEDGE_INDEX.md; Part III Chapters 14–22  
**Scope:** §§35.1–35.9 list row by row only the original 258 W1–W5 + G1–G4 records. Every other record is covered by the §35.0 pointer table and the §35.10 per-workstream synthesis: the remaining standalone records (W6 30, W7 30, G5 32, the 47 later W1–W5/G1–G4 records, and the 15 G8-new full records) and the 93 view/restated IDs (G6 45, G7 10, G8-view 9, G9 6, G10 15, G11 8). Reconciled totals (2026-12-15): **412 standalone full records + 93 view/restated IDs = 505 distinct IDs** (see the reconciliation table in §35.0).

> **Editor note — superseded totals (history, not current counts):** Earlier versions of this chapter stated “258 records”, then “305 in W1–W5 + G1–G4” and “397 across the twelve source files”, counting successively the original row-listed records (W1: 18, W2: 20, W3: 38, W4: 30, W5: 25, G1: 35, G2: 32, G3: 28, G4: 32 = 258), the wave-2 additions in those nine files (305), and W6/W7/G5 (397). Those totals are superseded, not deleted: they remain the correct description of narrower scopes, but the full catalogue scope established 2026-12-15 is 412 standalone records (the 397 above plus the 15 G8-new chip-level records in `research/G8_semiconductor_chip.md`) and 505 distinct IDs once the 93 view/restated IDs are included. KNOWLEDGE_INDEX.md is being reconciled separately to the same basis; where its header still shows the older composition, the counts in this chapter govern.

---

## 35.0 How to read this catalogue

This chapter is the consolidated problem catalogue for the whole research corpus. §§35.1–35.9 list the **original 258 records** (W1–W5, G1–G4) row by row with a stable **Problem ID**; the pointer table below and the §35.10 synthesis cover everything else — the later W1–W5/G1–G4 records, W6, W7, G5, the G8-new full records, and the view/restated IDs — which are catalogued in their source files rather than row by row here. Section headings in §§35.1–35.9 retain the original ranges of the rows printed beneath them. IDs are of the form `<workstream>-<number>` (e.g. `W3-018`, `G1-007`, `W6-011`). They are the canonical keys used throughout the book: Part III chapters group them by theme, Part IV maps them to existing solutions, and Part VI (this part) consolidates them.

**Purpose and how to use this chapter.** Find the canonical record before citing: (1) locate the workstream/ID via the table below or §35.13; (2) follow the link into the source file for the full 24-field record (rows here carry ID + short title only); (3) use §35.10 for workstream shape, §35.11 for themes, Chapters 36–37 for causes/propagation. Never cite a view/restated ID as independent evidence — follow it to its canonical record (scope box below).

> **Scope semantics — standalone full records vs view/restated IDs (read before counting).**
> - **Standalone full record (412):** carries its own complete 24 §11 fields in exactly one source file (W1–W7, G1–G5, G8-new); evidence counted once. Cite the standalone ID itself.
> - **View/restated ID (93):** mapping entry restating a topic already recorded in full elsewhere; no separate evidence — follow the link to the canonical record. G6 (45 → W6), G7 (10 → W7), G8-view (9 → G1), G9 (6 → G5), G10 (15 → G5), G11 (8 → G5), materialised in `research/G6_cdi_bootloader.md`, `G7_asil_mixed_criticality.md`, the view section of `G8_semiconductor_chip.md`, and `G9/10/11_domain_views.md`. Cite the canonical record; name the view ID only for the lens applied.
> - **Distinct IDs = 505** (412 + 93) is the union of ID strings, not independent evidence; adding both counts would double-count restatements. **Row-listed here = 258** (original W1–W5/G1–G4 ranges only); the other 247 distinct IDs are pointer/synthesis-covered.

**Evidence tiers (see KNOWLEDGE_INDEX §6 and each source report):**
- Records follow the 24-field §11 format (Domain, Lifecycle, Problem, Root cause, Evidence, feasibility/applicability, approval, Confidence, open questions, etc.).
- Numerical claims are sourced estimates, not audited facts.
- Confidence is stated per record (Medium/Medium-High/High); no value is invented.
- Field presence is not evidence completeness: many fields inserted to complete the 24-field set carry `TODO(author)` where quantification was absent. See §35.12.

**Reconciliation table (2026-12-15)** — standalone full records vs view/restated IDs; “row-listed” means printed as a row in §§35.1–35.9.

| Workstream / set | Standalone full records | Of which row-listed here (original ranges) | View/restated IDs | Focus |
|---|---|---|---|---|
| W1 Requirements & System Engineering | 20 | 18 | — | Requirements, architecture, timing, variants |
| W2 AUTOSAR Classic/Adaptive & Middleware | 32 | 20 | — | ARXML, interop, Adaptive, OTA, middleware |
| W3 Testing & Validation | 46 | 38 | — | MIL–HIL/vehicle, coverage, traceability |
| W4 Toolchain & Standards | 35 | 30 | — | Fragmentation, ARXML, compliance, CI/CD |
| W5 Human Skills & AI/Automation | 29 | 25 | — | Talent, knowledge loss, AI governance |
| W6 Bootloader & Flash Programming | 30 | — (pointer only) | — | Bootloader, secure boot, flash, OTA |
| W7 ASIL, Mixed Criticality & Multicore | 30 | — (pointer only) | — | ASIL, mixed criticality, multicore |
| G1 Semiconductor & Hardware | 44 | 35 | — | Silicon, MCAL/BSP, memory, power, obsolescence |
| G2 Vehicle Domains | 39 | 32 | — | ADAS–HPC domains, zonal |
| G3 Cloud, Backend & Fleet | 28 | 28 | — | OTA, data, latency, privacy, fleet |
| G4 Energy & Thermal | 32 | 32 | — | SoC/SoH, charging, thermal |
| G5 Vehicle Domain Deep-Dive | 32 | — (pointer only) | — | Eight domain deep-dives (×4) |
| G8-new (in `research/G8_semiconductor_chip.md`) | 15 | — (pointer only) | — | Chip-level detail, silicon test |
| **Subtotal — W1–W7 + G1–G5** | **397** | **258** | — | All 397 now carry all 24 §11 fields (audit 2026-12-15: incomplete = 0) |
| **Standalone full records, total** | **412** | **258** | — | 397 + 15 G8-new |
| G6 CDI bootloader waves (→ W6) | — | — | 45 | Restates W6 |
| G7 ASIL / mixed-criticality waves (→ W7) | — | — | 10 | Restates W7-001…010 |
| G8-view (→ G1) | — | — | 9 | Restates G1 topics |
| G9 (6) + G10 (15) + G11 (8) domain views (→ G5 subsets) | — | — | 29 | Overlapping G5 subset views |
| **View/restated IDs, total** | — | — | **93** | 45+10+9+29 |
| **Distinct IDs overall** | **412** | **258 row-listed** | **93** | **505** (= 412 + 93) |

**Pointer table — records catalogued in their source files, not row by row in §§35.1–35.9** (247 distinct IDs = 154 standalone records [47 later W1–W5/G1–G4 records + 30 W6 + 30 W7 + 32 G5 + 15 G8-new] + 93 view/restated IDs):

| Record set | Count | Records (source-file links) |
|---|---|---|
| W6 Bootloader & Flash Programming | 30 | [W6-001](../W6_bootloader_flash.md#w6-001) … [W6-011](../W6_bootloader_flash.md#w6-011) … [W6-030](../W6_bootloader_flash.md#w6-030) in [W6_bootloader_flash.md](../W6_bootloader_flash.md) |
| W7 ASIL, Mixed Criticality & Multicore | 30 | [W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001) … [W7-030](../W7_asil_mixed_criticality_multicore.md#w7-030) in [W7_asil_mixed_criticality_multicore.md](../W7_asil_mixed_criticality_multicore.md) |
| G5 Vehicle Domain Deep-Dive | 32 | [G5-001](../G5_domain_deep_dive.md#g5-001) … [G5-032](../G5_domain_deep_dive.md#g5-032) in [G5_domain_deep_dive.md](../G5_domain_deep_dive.md) |
| Later W1 records | 2 | [W1-019](../W1_requirements_system.md#w1-019) … [W1-020](../W1_requirements_system.md#w1-020) |
| Later W2 records | 12 | [W2-021](../W2_autosar_middleware.md#w2-021) … [W2-032](../W2_autosar_middleware.md#w2-032) |
| Later W3 records | 8 | [W3-039](../W3_testing_validation.md#w3-039) … [W3-046](../W3_testing_validation.md#w3-046) |
| Later W4 records | 5 | [W4-031](../W4_toolchain_standards.md#w4-031) … [W4-035](../W4_toolchain_standards.md#w4-035) |
| Later W5 records | 4 | [W5-026](../W5_skills_ai.md#w5-026) … [W5-029](../W5_skills_ai.md#w5-029) |
| Later G1 records | 9 | [G1-036](../G1_semiconductor_hardware.md#g1-036) … [G1-044](../G1_semiconductor_hardware.md#g1-044) |
| Later G2 records | 7 | [G2-033](../G2_vehicle_domains.md#g2-033) … [G2-039](../G2_vehicle_domains.md#g2-039) |
| Later G3 / G4 records | 0 | None — G3 (28) and G4 (32) are unchanged from the row-listed ranges |
| G8-new full records (no G1 duplicate) | 15 | [G8-006](../G8_semiconductor_chip.md#g8-006) … [G8-024](../G8_semiconductor_chip.md#g8-024) in [G8_semiconductor_chip.md](../G8_semiconductor_chip.md) |
| G6 view (→ W6) | 45 | [G6-001](../G6_cdi_bootloader.md#g6-001) … [G6-045](../G6_cdi_bootloader.md#g6-045) in [G6_cdi_bootloader.md](../G6_cdi_bootloader.md) — restates W6 |
| G7 view (→ W7) | 10 | [G7-001](../G7_asil_mixed_criticality.md#g7-001) … [G7-010](../G7_asil_mixed_criticality.md#g7-010) in [G7_asil_mixed_criticality.md](../G7_asil_mixed_criticality.md) — restates W7-001…W7-010 |
| G8-view (→ G1) | 9 | [G8-001](../G8_semiconductor_chip.md#g8-001) … [G8-021](../G8_semiconductor_chip.md#g8-021) in [G8_semiconductor_chip.md](../G8_semiconductor_chip.md) (canonical evidence in G1) |
| G9 domain views (→ G5 subsets) | 6 | [G9-001](../G9_domain_views.md#g9-001) … [G9-006](../G9_domain_views.md#g9-006) in [G9_domain_views.md](../G9_domain_views.md) |
| G10 domain views (→ G5 subsets) | 15 | [G10-001](../G10_domain_views.md#g10-001) … [G10-015](../G10_domain_views.md#g10-015) in [G10_domain_views.md](../G10_domain_views.md) |
| G11 domain views (→ G5 subsets) | 8 | [G11-001](../G11_domain_views.md#g11-001) … [G11-008](../G11_domain_views.md#g11-008) in [G11_domain_views.md](../G11_domain_views.md) |

---

## 35.1 Semiconductor and hardware (G1-001 … G1-035)

| ID | Title (short) |
|---|---|
| [G1-001](../G1_semiconductor_hardware.md#g1-001) | Semiconductor content growth outpaces design/manufacturing capacity |
| [G1-002](../G1_semiconductor_hardware.md#g1-002) | Automotive SoCs compete with AI/datacenter for advanced nodes and memory |
| [G1-003](../G1_semiconductor_hardware.md#g1-003) | Mature-node fab underinvestment and capacity reallocation |
| [G1-004](../G1_semiconductor_hardware.md#g1-004) | Multi-tier supply-chain opacity beyond Tier-1 |
| [G1-005](../G1_semiconductor_hardware.md#g1-005) | Chip shortages caused massive production loss and feature deletion |
| [G1-006](../G1_semiconductor_hardware.md#g1-006) | Geopolitical concentration of semiconductor manufacturing |
| [G1-007](../G1_semiconductor_hardware.md#g1-007) | Vehicle service life (15+ years) vs semiconductor EOL (<7 years) mismatch |
| [G1-008](../G1_semiconductor_hardware.md#g1-008) | Obsolescence-driven ECU redesign and requalification cost |
| [G1-009](../G1_semiconductor_hardware.md#g1-009) | Last-time buy inventory risk and capital tie-up |
| [G1-010](../G1_semiconductor_hardware.md#g1-010) | AEC-Q100 qualification burden and temperature-grade availability gaps |
| [G1-011](../G1_semiconductor_hardware.md#g1-011) | AEC-Q100 temperature-grade mismatch with real mission profiles |
| [G1-012](../G1_semiconductor_hardware.md#g1-012) | Zero-defect (ppm) pressure and screening cost |
| [G1-013](../G1_semiconductor_hardware.md#g1-013) | Advanced node (<7 nm) reliability and automotive qualification challenges |
| [G1-014](../G1_semiconductor_hardware.md#g1-014) | Chiplet standardisation and automotive qualification gaps |
| [G1-015](../G1_semiconductor_hardware.md#g1-015) | Hardware/software co-design silos and late integration |
| [G1-016](../G1_semiconductor_hardware.md#g1-016) | SoC vs companion MCU split and safety-island complexity |
| [G1-017](../G1_semiconductor_hardware.md#g1-017) | Memory wall: compute growth vs memory bandwidth/capacity/safety |
| [G1-018](../G1_semiconductor_hardware.md#g1-018) | Embedded flash (eNVM) scalability and cost at advanced nodes |
| [G1-019](../G1_semiconductor_hardware.md#g1-019) | External flash bandwidth limitations for execute-in-place (XiP) |
| [G1-020](../G1_semiconductor_hardware.md#g1-020) | MCAL development complexity and verification burden |
| [G1-021](../G1_semiconductor_hardware.md#g1-021) | MCAL vendor lock-in and toolchain coupling |
| [G1-022](../G1_semiconductor_hardware.md#g1-022) | BSP fragility across hardware revisions |
| [G1-023](../G1_semiconductor_hardware.md#g1-023) | Hardware bring-up: late discovery and integration surprises |
| [G1-024](../G1_semiconductor_hardware.md#g1-024) | ECU hardware architecture: mixed-criticality consolidation, thermal, power, redundancy |
| [G1-025](../G1_semiconductor_hardware.md#g1-025) | Power management complexity (PMIC, cold crank, EMI, thermal) |
| [G1-026](../G1_semiconductor_hardware.md#g1-026) | Power management standardisation gap at vehicle level |
| [G1-027](../G1_semiconductor_hardware.md#g1-027) | Sensor and actuator interface fragmentation and proprietary SerDes |
| [G1-028](../G1_semiconductor_hardware.md#g1-028) | Sensor integration pain and lack of standardised hardware interfaces |
| [G1-029](../G1_semiconductor_hardware.md#g1-029) | ASIC/FPGA development: long cycles, tape-out risk, mixed-signal verification |
| [G1-030](../G1_semiconductor_hardware.md#g1-030) | FPGA-to-ASIC conversion portability pitfalls |
| [G1-031](../G1_semiconductor_hardware.md#g1-031) | Hardware revisions and compatibility / BSP patch breakage |
| [G1-032](../G1_semiconductor_hardware.md#g1-032) | HIL hardware dependencies: availability, fidelity, sensor/actuator interfaces |
| [G1-033](../G1_semiconductor_hardware.md#g1-033) | Hardware/software co-configuration complexity (variant binding) |
| [G1-034](../G1_semiconductor_hardware.md#g1-034) | Semiconductor talent shortage (design, process, test) |
| [G1-035](../G1_semiconductor_hardware.md#g1-035) | Hardware-in-the-loop dependency on ECU/hardware availability |

**Cross-cutting root cause:** obsolescence is structural (G1-007 … G1-009); MCAL is the hidden lock-in point (G1-020, G1-021, [W2-005](../W2_autosar_middleware.md#w2-005)); hardware/software co-design is late and siloed (G1-015, G1-022, G1-023); memory and power are first-class constraints (G1-017 … G1-019, G1-025, G1-026); sensor/actuator interfaces are not standardised (G1-027, G1-028).

---

## 35.2 Vehicle domains (G2-001 … G2-032)

| ID | Title (short) |
|---|---|
| [G2-001](../G2_vehicle_domains.md#g2-001) | ADAS perception: sensor fusion, ML model lifecycle, ODD specification |
| [G2-002](../G2_vehicle_domains.md#g2-002) | ADAS real-time scheduling and priority assignment risks |
| [G2-003](../G2_vehicle_domains.md#g2-003) | Body electronics: BCM feature creep and central body controller complexity |
| [G2-004](../G2_vehicle_domains.md#g2-004) | Powertrain/engine management: calibration complexity and emissions compliance |
| [G2-005](../G2_vehicle_domains.md#g2-005) | Transmission/drivetrain control: shift quality and coordination |
| [G2-006](../G2_vehicle_domains.md#g2-006) | Chassis/vehicle dynamics: ESC/ABS/TCS integration and sensor fusion |
| [G2-007](../G2_vehicle_domains.md#g2-007) | Braking and brake-by-wire: safety-critical redundancy and feel |
| [G2-008](../G2_vehicle_domains.md#g2-008) | Steering and steer-by-wire: fault tolerance and driver feel |
| [G2-009](../G2_vehicle_domains.md#g2-009) | Suspension and active suspension: control algorithms and road preview |
| [G2-010](../G2_vehicle_domains.md#g2-010) | EV powertrain: inverter control, e-motor, torque management |
| [G2-011](../G2_vehicle_domains.md#g2-011) | BMS: SoC/SoH estimation accuracy and cell balancing |
| [G2-012](../G2_vehicle_domains.md#g2-012) | Charging systems: protocol interoperability and grid interaction |
| [G2-013](../G2_vehicle_domains.md#g2-013) | Thermal management: coupled multi-domain control |
| [G2-014](../G2_vehicle_domains.md#g2-014) | Vehicle motion control: integrated chassis control and actuator coordination |
| [G2-015](../G2_vehicle_domains.md#g2-015) | Cockpit/digital cockpit: multi-domain display and HMI integration |
| [G2-016](../G2_vehicle_domains.md#g2-016) | IVI: OS fragmentation, app ecosystem, smartphone projection |
| [G2-017](../G2_vehicle_domains.md#g2-017) | Instrument clusters: safety-critical rendering and tell-tales |
| [G2-018](../G2_vehicle_domains.md#g2-018) | Telematics/connectivity: TCU software, OTA, data management |
| [G2-019](../G2_vehicle_domains.md#g2-019) | Gateway and central computing: consolidation and virtualisation |
| [G2-020](../G2_vehicle_domains.md#g2-020) | Vehicle networking: multi-bus gateways and bandwidth constraints |
| [G2-021](../G2_vehicle_domains.md#g2-021) | Zonal architecture: software migration and re-architecture |
| [G2-022](../G2_vehicle_domains.md#g2-022) | HPC: compute resource allocation, scheduling, thermal |
| [G2-023](../G2_vehicle_domains.md#g2-023) | Vehicle diagnostics: DTC standardisation and proprietary extensions |
| [G2-024](../G2_vehicle_domains.md#g2-024) | Vehicle security: attack surface expansion and cybersecurity engineering |
| [G2-025](../G2_vehicle_domains.md#g2-025) | Vehicle energy management: EV range optimisation and energy prediction |
| [G2-026](../G2_vehicle_domains.md#g2-026) | Vehicle access and comfort systems: keyless entry and comfort features |
| [G2-027](../G2_vehicle_domains.md#g2-027) | Safety-critical embedded systems: mixed criticality and freedom from interference |
| [G2-028](../G2_vehicle_domains.md#g2-028) | Aerospace-inspired automotive technologies: certification and reuse gap |
| [G2-029](../G2_vehicle_domains.md#g2-029) | Commercial vehicles and off-highway: harsh environment and diverse variants |
| [G2-030](../G2_vehicle_domains.md#g2-030) | Two-/three-wheeler electronics: cost constraints and feature scaling |
| [G2-031](../G2_vehicle_domains.md#g2-031) | ADAS scenario validation and real-world coverage gap |
| [G2-032](../G2_vehicle_domains.md#g2-032) | Cross-domain integration: motion, energy, ADAS actuator conflicts |

---

## 35.3 Cloud, backend and fleet (G3-001 … G3-028)

| ID | Title (short) |
|---|---|
| [G3-001](../G3_cloud_fleet.md#g3-001) | OTA campaign orchestration at fleet scale |
| [G3-002](../G3_cloud_fleet.md#g3-002) | Bandwidth and connectivity heterogeneity for OTA delivery |
| [G3-003](../G3_cloud_fleet.md#g3-003) | Connected-vehicle data volume overwhelms cloud pipelines |
| [G3-004](../G3_cloud_fleet.md#g3-004) | Real-time processing latency: centralised cloud too slow |
| [G3-005](../G3_cloud_fleet.md#g3-005) | Siloed data systems prevent comprehensive vehicle/customer view |
| [G3-006](../G3_cloud_fleet.md#g3-006) | Legacy batch ETL and monolithic databases cannot adapt |
| [G3-007](../G3_cloud_fleet.md#g3-007) | Cloud cost, egress fees and vendor lock-in |
| [G3-008](../G3_cloud_fleet.md#g3-008) | Data privacy, consent and regulatory compliance (GDPR/CCPA/EU Data Act) |
| [G3-009](../G3_cloud_fleet.md#g3-009) | Cloud/backend cybersecurity attack surface (APIs, vSOC) |
| [G3-010](../G3_cloud_fleet.md#g3-010) | Fleet-management platform fragmentation across mixed-OEM fleets |
| [G3-011](../G3_cloud_fleet.md#g3-011) | Lack of common vehicle-data standards and interoperability |
| [G3-012](../G3_cloud_fleet.md#g3-012) | Remote diagnostics and predictive maintenance pipeline gaps |
| [G3-013](../G3_cloud_fleet.md#g3-013) | Digital twin synchronisation and fidelity |
| [G3-014](../G3_cloud_fleet.md#g3-014) | Cloud HIL latency, security and compliance |
| [G3-015](../G3_cloud_fleet.md#g3-015) | Test fleet management and real-world data collection inefficiency |
| [G3-016](../G3_cloud_fleet.md#g3-016) | Vehicle-to-cloud connectivity reliability (dead zones) |
| [G3-017](../G3_cloud_fleet.md#g3-017) | SUMS evidence, traceability and software identity at fleet scale |
| [G3-018](../G3_cloud_fleet.md#g3-018) | OTA rollback orchestration and safe-state activation at fleet scale |
| [G3-019](../G3_cloud_fleet.md#g3-019) | OTA campaign targeting and dependency management |
| [G3-020](../G3_cloud_fleet.md#g3-020) | Cloud data governance, lineage and quality (veracity) |
| [G3-021](../G3_cloud_fleet.md#g3-021) | Real-time fleet health monitoring and anomaly detection |
| [G3-022](../G3_cloud_fleet.md#g3-022) | Data monetisation and customer consent economics |
| [G3-023](../G3_cloud_fleet.md#g3-023) | Multi-region data residency, sovereignty and hybrid cloud complexity |
| [G3-024](../G3_cloud_fleet.md#g3-024) | Third-party telematics and API integration fragmentation |
| [G3-025](../G3_cloud_fleet.md#g3-025) | Cloud observability, logging and audit at fleet scale |
| [G3-026](../G3_cloud_fleet.md#g3-026) | Cloud/edge skill gaps |
| [G3-027](../G3_cloud_fleet.md#g3-027) | OEM business-model shift to platform operator |
| [G3-028](../G3_cloud_fleet.md#g3-028) | Cost and complexity of connected-vehicle cloud infrastructure at scale |

---

## 35.4 Energy and thermal (G4-001 … G4-032)

| ID | Title (short) |
|---|---|
| [G4-001](../G4_energy_thermal.md#g4-001) | SoC estimation uncertainty and drift |
| [G4-002](../G4_energy_thermal.md#g4-002) | SoH estimation and battery aging model inaccuracy |
| [G4-003](../G4_energy_thermal.md#g4-003) | Cell balancing limitations |
| [G4-004](../G4_energy_thermal.md#g4-004) | Thermal runaway detection latency and false positives/negatives |
| [G4-005](../G4_energy_thermal.md#g4-005) | Battery thermal model fidelity and sensor placement |
| [G4-006](../G4_energy_thermal.md#g4-006) | Fast-charging thermal derating and preconditioning control |
| [G4-007](../G4_energy_thermal.md#g4-007) | Cold-weather range loss and heating energy management |
| [G4-008](../G4_energy_thermal.md#g4-008) | Heat pump software control complexity and efficiency |
| [G4-009](../G4_energy_thermal.md#g4-009) | Cabin HVAC energy consumption vs comfort trade-off |
| [G4-010](../G4_energy_thermal.md#g4-010) | Regenerative braking blending with friction brake |
| [G4-011](../G4_energy_thermal.md#g4-011) | Vehicle energy management optimisation across conflicting objectives |
| [G4-012](../G4_energy_thermal.md#g4-012) | DC fast charging curve control and charger-vehicle communication timing |
| [G4-013](../G4_energy_thermal.md#g4-013) | ISO 15118 Plug & Charge PKI and certificate management complexity |
| [G4-014](../G4_energy_thermal.md#g4-014) | OCPP version fragmentation and interoperability |
| [G4-015](../G4_energy_thermal.md#g4-015) | Charging protocol heterogeneity (CCS/CHAdeMO/GB-T/NACS) |
| [G4-016](../G4_energy_thermal.md#g4-016) | Charging session reliability (timeouts, retries, drops) |
| [G4-017](../G4_energy_thermal.md#g4-017) | V2G bidirectional charging complexity and grid safety |
| [G4-018](../G4_energy_thermal.md#g4-018) | High-voltage safety monitoring (isolation, contactor welding, precharge) |
| [G4-019](../G4_energy_thermal.md#g4-019) | 12V/48V auxiliary power net and load shedding |
| [G4-020](../G4_energy_thermal.md#g4-020) | Range estimation (GOM) uncertainty and driver trust |
| [G4-021](../G4_energy_thermal.md#g4-021) | Battery cell voltage measurement accuracy and scaling (modular BMS) |
| [G4-022](../G4_energy_thermal.md#g4-022) | Thermal management of power electronics and e-motor |
| [G4-023](../G4_energy_thermal.md#g4-023) | Charging software OTA and version management (EVSE + vehicle) |
| [G4-024](../G4_energy_thermal.md#g4-024) | Functional safety (ASIL) of charging and BMS software |
| [G4-025](../G4_energy_thermal.md#g4-025) | Cybersecurity of charging interfaces |
| [G4-026](../G4_energy_thermal.md#g4-026) | Fleet energy management and predictive analytics (cloud) |
| [G4-027](../G4_energy_thermal.md#g4-027) | Battery preconditioning and thermal scheduling for fast charge |
| [G4-028](../G4_energy_thermal.md#g4-028) | Energy recuperation and one-pedal driving calibration |
| [G4-029](../G4_energy_thermal.md#g4-029) | High-voltage battery diagnostics and DTC complexity |
| [G4-030](../G4_energy_thermal.md#g4-030) | Thermal runaway propagation containment and software response |
| [G4-031](../G4_energy_thermal.md#g4-031) | Energy/thermal HIL and vECU validation gaps |
| [G4-032](../G4_energy_thermal.md#g4-032) | Charging interoperability testing coverage |

---

## 35.5 Requirements and system engineering (W1-001 … W1-018)

| ID | Title (short) |
|---|---|
| [W1-001](../W1_requirements_system.md#w1-001) | Ambiguous, underspecified natural-language requirements |
| [W1-002](../W1_requirements_system.md#w1-002) | Unconnected abstraction levels across OEM/Tier-1/Tier-2 |
| [W1-003](../W1_requirements_system.md#w1-003) | Requirements traceability burden and link quality |
| [W1-004](../W1_requirements_system.md#w1-004) | ML/AI-specific requirements and traceability gaps (ADAS/perception) |
| [W1-005](../W1_requirements_system.md#w1-005) | Late and uncontrolled requirement changes |
| [W1-006](../W1_requirements_system.md#w1-006) | Incomplete requirements handed to suppliers (assumption-driven dev) |
| [W1-007](../W1_requirements_system.md#w1-007) | Unstable interfaces and interface governance gaps |
| [W1-008](../W1_requirements_system.md#w1-008) | Inconsistent architecture across suppliers/OEM |
| [W1-009](../W1_requirements_system.md#w1-009) | MBSE adoption barriers (cultural, skill, tool, governance) |
| [W1-010](../W1_requirements_system.md#w1-010) | Timing analysis and predictability unsolved for AUTOSAR |
| [W1-011](../W1_requirements_system.md#w1-011) | Variant explosion and configuration management |
| [W1-012](../W1_requirements_system.md#w1-012) | Requirements-driven rework cost and late defect discovery |
| [W1-013](../W1_requirements_system.md#w1-013) | ARXML tool interoperability and configuration drift |
| [W1-014](../W1_requirements_system.md#w1-014) | Compliance overhead and standards fragmentation |
| [W1-015](../W1_requirements_system.md#w1-015) | System engineering skill and workforce gaps |
| [W1-016](../W1_requirements_system.md#w1-016) | Transition to zonal/centralised architecture: new challenges |
| [W1-017](../W1_requirements_system.md#w1-017) | Architecture consistency and change management without visibility |
| [W1-018](../W1_requirements_system.md#w1-018) | Network architecture and timing of communication (bus/Ethernet) |

---

## 35.6 AUTOSAR Classic/Adaptive and middleware (W2-001 … W2-020)

| ID | Title (short) |
|---|---|
| [W2-001](../W2_autosar_middleware.md#w2-001) | ARXML Configuration Complexity and Manual Burden |
| [W2-002](../W2_autosar_middleware.md#w2-002) | Classic vs Adaptive Interoperability & Gateway Translation |
| [W2-003](../W2_autosar_middleware.md#w2-003) | Adaptive Platform Immaturity & Stabilization Churn |
| [W2-004](../W2_autosar_middleware.md#w2-004) | Freedom from Interference on Adaptive: Unsolved Real-Time Safety |
| [W2-005](../W2_autosar_middleware.md#w2-005) | Vendor Lock-in and BSW Toolchain Interoperability |
| [W2-006](../W2_autosar_middleware.md#w2-006) | Multicore Distribution Complexity in Classic |
| [W2-007](../W2_autosar_middleware.md#w2-007) | SOME/IP Service Discovery Latency & Jitter |
| [W2-008](../W2_autosar_middleware.md#w2-008) | DDS Real-Time Determinism & Threading Complexity |
| [W2-009](../W2_autosar_middleware.md#w2-009) | Hypervisor/Mixed-Criticality Consolidation Challenges |
| [W2-010](../W2_autosar_middleware.md#w2-010) | OTA/FOTA Background Install, Safe-State Activation, Rollback |
| [W2-011](../W2_autosar_middleware.md#w2-011) | Variant Management Complexity and Binding-Time Confusion |
| [W2-012](../W2_autosar_middleware.md#w2-012) | RTE Generation Contract Phase & Consistency Validation Gaps |
| [W2-013](../W2_autosar_middleware.md#w2-013) | Classic OS (OSEK) Scheduling Limitations |
| [W2-014](../W2_autosar_middleware.md#w2-014) | Adaptive Dynamic Memory Allocation Non-Determinism |
| [W2-015](../W2_autosar_middleware.md#w2-015) | ARXML Round-Trip & Version-Control Friction |
| [W2-016](../W2_autosar_middleware.md#w2-016) | Classic-to-Adaptive Migration Requires Full Communication Redesign |
| [W2-017](../W2_autosar_middleware.md#w2-017) | Adaptive Platform Diagnostics, Health Management & NM Maturity |
| [W2-018](../W2_autosar_middleware.md#w2-018) | Safety Integrity Level Gap: Adaptive Targets ASIL-B |
| [W2-019](../W2_autosar_middleware.md#w2-019) | Skill/Knowledge Gaps in AUTOSAR Methodology and Tooling |
| [W2-020](../W2_autosar_middleware.md#w2-020) | Adaptive Application Portability vs. Vendor Implementation Divergence |

---

## 35.7 Testing and validation (W3-001 … W3-038)

| ID | Title (short) |
|---|---|
| [W3-001](../W3_testing_validation.md#w3-001) | MIL plant/control models simplified, validated late |
| [W3-002](../W3_testing_validation.md#w3-002) | MIL test cases not reused for code verification |
| [W3-003](../W3_testing_validation.md#w3-003) | MIL/SIL model instability prevents deterministic CI |
| [W3-004](../W3_testing_validation.md#w3-004) | SiL cannot test all HiL functionalities; vECU fidelity |
| [W3-005](../W3_testing_validation.md#w3-005) | Temporal synchronisation in hybrid SiL/HiL |
| [W3-006](../W3_testing_validation.md#w3-006) | SiL simulation inputs limited; realistic stimuli |
| [W3-007](../W3_testing_validation.md#w3-007) | vECU standardisation gap (FMI vs AUTOSAR) |
| [W3-008](../W3_testing_validation.md#w3-008) | PIL limitations (unsupported modelling features) |
| [W3-009](../W3_testing_validation.md#w3-009) | PIL reveals compiler faults but slow/hardware-dependent |
| [W3-010](../W3_testing_validation.md#w3-010) | HIL cost and scalability |
| [W3-011](../W3_testing_validation.md#w3-011) | HIL setup latency, reconfiguration, variant explosion |
| [W3-012](../W3_testing_validation.md#w3-012) | HIL model fidelity (simplified plant models) |
| [W3-013](../W3_testing_validation.md#w3-013) | HIL sensor/actuator physical constraints and latency |
| [W3-014](../W3_testing_validation.md#w3-014) | HIL fixture/test-bench verification difficulty |
| [W3-015](../W3_testing_validation.md#w3-015) | Cloud-based HIL challenges (latency, cyber, compliance) |
| [W3-016](../W3_testing_validation.md#w3-016) | HIL test environment management (idle benches, scheduling) |
| [W3-017](../W3_testing_validation.md#w3-017) | Physical proving-ground testing scope explosion and cost |
| [W3-018](../W3_testing_validation.md#w3-018) | ADAS/ADS scenario coverage and completeness unknown |
| [W3-019](../W3_testing_validation.md#w3-019) | Simulation nondeterminism/flakiness in ADS testing |
| [W3-020](../W3_testing_validation.md#w3-020) | Test scenario reuse unsafe for ADAS/ADS |
| [W3-021](../W3_testing_validation.md#w3-021) | Environmental/EMC/durability validation physical and slow |
| [W3-022](../W3_testing_validation.md#w3-022) | Test fleet management and real-world data collection |
| [W3-023](../W3_testing_validation.md#w3-023) | Lack of traceability across MIL–SIL–HIL (horizontal) |
| [W3-024](../W3_testing_validation.md#w3-024) | Test case specification quality problems |
| [W3-025](../W3_testing_validation.md#w3-025) | Compliance documentation burden for testing |
| [W3-026](../W3_testing_validation.md#w3-026) | Incomplete test coverage and time pressure |
| [W3-027](../W3_testing_validation.md#w3-027) | Invalid test failures and unreliable test infrastructure |
| [W3-028](../W3_testing_validation.md#w3-028) | Regression testing scalability and overhead |
| [W3-029](../W3_testing_validation.md#w3-029) | Non-determinism and flaky tests in ML systems |
| [W3-030](../W3_testing_validation.md#w3-030) | Test data management and artifact versioning across XiL |
| [W3-031](../W3_testing_validation.md#w3-031) | Shift-left adoption incomplete; testing still late |
| [W3-032](../W3_testing_validation.md#w3-032) | Unit testing informal, weak strategies, poor evidence |
| [W3-033](../W3_testing_validation.md#w3-033) | Fault injection manual, expertise-dependent, incomplete models |
| [W3-034](../W3_testing_validation.md#w3-034) | Safety validation statistical evidence and testing effort |
| [W3-035](../W3_testing_validation.md#w3-035) | Mixed discrete-continuous (hybrid) system testing intractability |
| [W3-036](../W3_testing_validation.md#w3-036) | Test tool interoperability and fragmented toolchain |
| [W3-037](../W3_testing_validation.md#w3-037) | Test prioritisation and risk-based testing underdeveloped |
| [W3-038](../W3_testing_validation.md#w3-038) | Knowledge and skill gaps in testing/validation |

---

## 35.8 Toolchain and standards (W4-001 … W4-030)

| ID | Title (short) |
|---|---|
| [W4-001](../W4_toolchain_standards.md#w4-001) | Fragmented heterogeneous toolchain, poor interoperability |
| [W4-002](../W4_toolchain_standards.md#w4-002) | Proprietary data formats and ARXML version/dialect fragmentation |
| [W4-003](../W4_toolchain_standards.md#w4-003) | Manual ARXML authoring/editing error-prone and unscalable |
| [W4-004](../W4_toolchain_standards.md#w4-004) | AUTOSAR configuration tool lock-in and licensing cost |
| [W4-005](../W4_toolchain_standards.md#w4-005) | Configuration diff/merge and variant management in ARXML immature |
| [W4-006](../W4_toolchain_standards.md#w4-006) | Requirements management tools legacy-heavy, hard to onboard |
| [W4-007](../W4_toolchain_standards.md#w4-007) | End-to-end traceability gaps (req → code → tests → safety) |
| [W4-008](../W4_toolchain_standards.md#w4-008) | Static analysis false positives and manual deviation effort (MISRA/CERT) |
| [W4-009](../W4_toolchain_standards.md#w4-009) | MISRA/CERT standard version churn and migration burden |
| [W4-010](../W4_toolchain_standards.md#w4-010) | Undecidable MISRA rules require manual review |
| [W4-011](../W4_toolchain_standards.md#w4-011) | ISO 26262 compliance heavy documentation/process overhead |
| [W4-012](../W4_toolchain_standards.md#w4-012) | Safety case maintenance and change-impact re-assessment cost |
| [W4-013](../W4_toolchain_standards.md#w4-013) | Automotive SPICE assessment overhead and tailoring burden |
| [W4-014](../W4_toolchain_standards.md#w4-014) | ISO/SAE 21434 cybersecurity engineering integration cost |
| [W4-015](../W4_toolchain_standards.md#w4-015) | UNECE R155 type-approval and CSMS supply-chain burden |
| [W4-016](../W4_toolchain_standards.md#w4-016) | UNECE R156 / ISO 24089 software update engineering complexity |
| [W4-017](../W4_toolchain_standards.md#w4-017) | SOTIF validation of unknown unsafe scenarios doesn't scale |
| [W4-018](../W4_toolchain_standards.md#w4-018) | HIL test bench scarcity and scheduling bottlenecks |
| [W4-019](../W4_toolchain_standards.md#w4-019) | vECU fidelity gaps and integration friction with simulation |
| [W4-020](../W4_toolchain_standards.md#w4-020) | Generic CI/CD pipelines unsuitable for safety-critical embedded |
| [W4-021](../W4_toolchain_standards.md#w4-021) | Long build/compilation times for large AUTOSAR codebases |
| [W4-022](../W4_toolchain_standards.md#w4-022) | Tool onboarding, training time, single-person expertise |
| [W4-023](../W4_toolchain_standards.md#w4-023) | Supplier/OEM toolchain mismatch and data exchange friction |
| [W4-024](../W4_toolchain_standards.md#w4-024) | PLM/PDM vs engineering-data (ARXML) integration gaps |
| [W4-025](../W4_toolchain_standards.md#w4-025) | Open-source AUTOSAR tooling immature and unsupported |
| [W4-026](../W4_toolchain_standards.md#w4-026) | Standards evolution and regional regulatory fragmentation |
| [W4-027](../W4_toolchain_standards.md#w4-027) | Tool licensing, infrastructure and cost constraints |
| [W4-028](../W4_toolchain_standards.md#w4-028) | Manual data transformation via spreadsheets/scripts ("glue work") |
| [W4-029](../W4_toolchain_standards.md#w4-029) | Test tool interoperability and coverage evidence management |
| [W4-030](../W4_toolchain_standards.md#w4-030) | AI-assisted engineering tooling trust, certification, IP/data constraints |

---

## 35.9 Human skills and AI/automation (W5-001 … W5-025)

| ID | Title (short) |
|---|---|
| [W5-001](../W5_skills_ai.md#w5-001) | Embedded software engineer shortage (capacity bottleneck) |
| [W5-002](../W5_skills_ai.md#w5-002) | AUTOSAR expertise gap (Classic & Adaptive) |
| [W5-003](../W5_skills_ai.md#w5-003) | Functional safety (ISO 26262) competency scarcity |
| [W5-004](../W5_skills_ai.md#w5-004) | Cybersecurity expertise shortage |
| [W5-005](../W5_skills_ai.md#w5-005) | AI/ML engineering capabilities gap in automotive |
| [W5-006](../W5_skills_ai.md#w5-006) | Requirements engineering skills gaps |
| [W5-007](../W5_skills_ai.md#w5-007) | System/architecture engineering skills gaps |
| [W5-008](../W5_skills_ai.md#w5-008) | Software integration expertise gaps |
| [W5-009](../W5_skills_ai.md#w5-009) | Testing and validation expertise gaps |
| [W5-010](../W5_skills_ai.md#w5-010) | Hardware/software co-design knowledge gaps |
| [W5-011](../W5_skills_ai.md#w5-011) | Toolchain knowledge gaps (vendor-specific) |
| [W5-012](../W5_skills_ai.md#w5-012) | Knowledge silos, single-person expertise, turnover-driven loss |
| [W5-013](../W5_skills_ai.md#w5-013) | Training and onboarding time/cost |
| [W5-014](../W5_skills_ai.md#w5-014) | Communication gaps across disciplines and organisations |
| [W5-015](../W5_skills_ai.md#w5-015) | Compensation disadvantage vs tech-native rivals |
| [W5-016](../W5_skills_ai.md#w5-016) | AI adoption barriers: confidentiality, IP, NDA constraints |
| [W5-017](../W5_skills_ai.md#w5-017) | LLM hallucination in safety-critical engineering |
| [W5-018](../W5_skills_ai.md#w5-018) | Lack of automotive-specific datasets for fine-tuning local LLMs |
| [W5-019](../W5_skills_ai.md#w5-019) | AI-generated code safety and certification gap |
| [W5-020](../W5_skills_ai.md#w5-020) | Explainability and accountability of AI outputs |
| [W5-021](../W5_skills_ai.md#w5-021) | Legacy skills obsolescence vs new digital competencies |
| [W5-022](../W5_skills_ai.md#w5-022) | Education pipeline mismatch |
| [W5-023](../W5_skills_ai.md#w5-023) | Aging workforce / retirement cliff |
| [W5-024](../W5_skills_ai.md#w5-024) | SDV / centralised computing skill gap |
| [W5-025](../W5_skills_ai.md#w5-025) | Absence of AI governance in engineering workflows |

---

## 35.10 Per-workstream synthesis

Scope, lifecycle/domain coverage, signature themes (from each file's introduction and records), and where detail lives. Counts are the reconciled 2026-12-15 standalone counts (§35.0).

### W1 — Requirements & System Engineering (20; 18 row-listed in §35.5)

**Scope:** requirements/system engineering, OEM→Tier-2→silicon flows. **Themes** ([W1_requirements_system.md](../W1_requirements_system.md)): ambiguous NL requirements; unconnected abstraction levels; fragmented RE tooling/manual traceability; slow MBSE (culture/skills/governance); unsolved timing; variant explosion; unclear compliance boundary. Later records add safety∩cybersecurity requirement duplication ([W1-019](../W1_requirements_system.md#w1-019)) and unresolved fail-safe/fail-secure conflicts ([W1-020](../W1_requirements_system.md#w1-020)). **Detail:** §35.5 rows; full records in source file.

### W2 — AUTOSAR Classic/Adaptive & Middleware (32; 20 row-listed in §35.6)

**Scope:** Classic/Adaptive/Foundation; RTE/BSW/MCAL/OS; SOME/IP, DDS; hypervisors, ARXML. **Themes** ([W2_autosar_middleware.md](../W2_autosar_middleware.md)): Classic↔Adaptive mismatch; Adaptive immaturity ([W2-003](../W2_autosar_middleware.md#w2-003)), unsolved FFI ([W2-004](../W2_autosar_middleware.md#w2-004)); BSW lock-in ([W2-005](../W2_autosar_middleware.md#w2-005)); ARXML friction. Later records (W2-021…032): Foundation churn, CAN FD/FlexRay→TSN, NM, comms/diagnostic/memory/security stacks, ECUAL, containers, scheduling, separation leaks. **Detail:** §35.6 rows; full records in source file.

### W3 — Testing & Validation (46; 38 row-listed in §35.7)

**Scope:** MIL/SIL/PIL/HIL/vehicle V&V, ICE/EV/ADAS/ADS. **Themes** ([W3_testing_validation.md](../W3_testing_validation.md)): V&V dominant cost/schedule driver; invalid failures (scoped, §35.12); HIL scarcity vs SiL fidelity; nondeterminism; unprovable ADAS completeness; weak traceability; shift-left gap. Later records (W3-039…046): stress/boundary/negative testing, system-testing gap, diagnostic/network and adverse-weather perception validation. **Detail:** §35.7 rows; full records in source file.

### W4 — Toolchain & Standards (35; 30 row-listed in §35.8)

**Scope:** tool ecosystem + compliance regimes, dev→maintenance. **Themes** ([W4_toolchain_standards.md](../W4_toolchain_standards.md)): fragmentation/lossy exchange, no digital thread; config-tool lock-in under standard ARXML; manual compliance evidence outscaling value; HIL scarcity; generic CI/CD unsuited to embedded safety. Later records (W4-031…035) cover CAN/DoCAN/DoIP standards, UNECE R10 EMC, and CERT C/C++. **Detail:** §35.8 rows; full records in source file.

### W5 — Human Skills & AI/Automation (29; 25 row-listed in §35.9)

**Scope:** workforce limits lifecycle-wide, knowledge management, automation-vs-judgement-vs-authority. **Themes** ([W5_skills_ai.md](../W5_skills_ai.md)): structural shortage; silos/single-person expertise; communication gaps; AI blocked by confidentiality/IP, hallucination, datasets, certification. Later records (W5-026…029): semiconductor shortage, domain-knowledge gap, SDV collaboration breakdown, documentation debt. **Detail:** §35.9 rows; full records in source file.

### W6 — Bootloader & Flash Programming (30; pointer-only)

**Scope:** bootloader/flash gateway, dev→manufacturing/EOL: startup, secure boot, UDS flash, handover, production programming, validation. **Themes** ([W6_bootloader_flash.md](../W6_bootloader_flash.md)): all releases/OTA/builds depend on it; bootloader↔application contract; chain-of-trust/anti-rollback vs upgradability; power-transient reliability; fault-injection validation. **Detail:** full records in [W6_bootloader_flash.md](../W6_bootloader_flash.md) ([W6-001](../W6_bootloader_flash.md#w6-001)…[W6-030](../W6_bootloader_flash.md#w6-030)); G6's 45 view IDs restate them.

### W7 — ASIL, Mixed Criticality & Multicore (30; pointer-only)

**Scope:** ASIL A–D/QM for SWC design, multicore allocation, BSW/MCAL integration. **Themes** ([W7_asil_mixed_criticality_multicore.md](../W7_asil_mixed_criticality_multicore.md)): ASIL propagating into partitioning, granularity, mapping, BSW/MCAL, interference analysis, test/tool qualification; QM as interference obligation; rigour-vs-reuse, consolidation-vs-isolation, performance-vs-determinism tensions. **Detail:** full records in [W7_asil_mixed_criticality_multicore.md](../W7_asil_mixed_criticality_multicore.md) ([W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001)…[W7-030](../W7_asil_mixed_criticality_multicore.md#w7-030)); G7-001…010 restate W7-001…010.

### G1 — Semiconductor & Hardware (44; 35 row-listed in §35.1)

**Scope:** silicon supply/qualification, chip/ECU architecture, MCAL/BSP, memory/power, validation hardware. **Themes** ([G1_semiconductor_hardware.md](../G1_semiconductor_hardware.md)): 15-yr vehicle vs <7-yr chip-life mismatch; AEC-Q burden; supply opacity/shortage legacy; HW/SW silos, MCAL/BSP coupling; memory wall; HIL hardware-gated. Wave-2 addendum (G1-036…044): EEPROM emulation, GPU/NPU, errata, LPDDR, traction power semiconductors, FPGA safety, PCN requalification, package/board faults presenting as software faults, managed NAND. **Detail:** §35.1 rows; full records in source file.

### G2 — Vehicle Domains (39; 32 row-listed in §35.2)

**Scope:** broad survey — ADAS, body, powertrain, chassis, EV, cockpit, networking, zonal/HPC. **Themes** ([G2_vehicle_domains.md](../G2_vehicle_domains.md)): physics-coupled control; fixed hardware vs software-defined ambition; ASIL-D gradient + mixed-criticality HPC modes; unbounded ADAS validation vs scarce HIL; integration surfacing interaction bugs; variants; zonal/HPC transition. Later records (G2-033…039): ADAS-vs-autonomous fallback, transmission/suspension, commercial/off-highway, 2/3-wheeler, aerospace reuse, digital key. **Detail:** §35.2 rows; full records in source file.

### G3 — Cloud, Backend & Fleet (28; all row-listed in §35.3)

**Scope:** fleet-scale cloud above the vehicle: OTA, data, latency, privacy/security, field monitoring. **Themes** ([G3_cloud_fleet.md](../G3_cloud_fleet.md)): OTA vs bandwidth/dead zones; data volume vs silos; cloud latency; egress/lock-in; consent/residency fragmentation; SUMS identity, rollback, safe-state at fleet scale. **Detail:** §35.3 rows (complete); full records in source file.

### G4 — Energy & Thermal (32; all row-listed in §35.4)

**Scope:** BMS, charging (ISO 15118/OCPP/regional), thermal, energy management, HV safety. **Themes** ([G4_energy_thermal.md](../G4_energy_thermal.md)): SoC/SoH uncertainty on small ASIL compute; safety-range-longevity tension; protocol fragmentation; variant-multiplied calibration. **Detail:** §35.4 rows (complete); full records in source file.

### G5 — Vehicle Domain Deep-Dive (32; pointer-only)

**Scope:** 8 domains × 4 records (architecture, safety/timing, update/data, lesson). **Themes** ([G5_domain_deep_dive.md](../G5_domain_deep_dive.md)): shared actuators/compute/networks: integration turns domain problems into vehicle problems; ASIL/W7 framing per domain. **Detail:** full records in [G5_domain_deep_dive.md](../G5_domain_deep_dive.md) ([G5-001](../G5_domain_deep_dive.md#g5-001)…[G5-032](../G5_domain_deep_dive.md#g5-032)); G9/G10/G11 are overlapping subset views — cite G5.

### G8-new — Chip-level records (15; pointer-only)

**Scope:** chip-level, no G1 duplicate (other nine G8 IDs are G1 views). **Themes** in [G8_semiconductor_chip.md](../G8_semiconductor_chip.md): ESD/latch-up ([G8-006](../G8_semiconductor_chip.md#g8-006)), clock skew ([G8-007](../G8_semiconductor_chip.md#g8-007)), PDN integrity for ASIL-D ([G8-008](../G8_semiconductor_chip.md#g8-008)), thermal hot-spots ([G8-009](../G8_semiconductor_chip.md#g8-009)), chip safety V&V ([G8-010](../G8_semiconductor_chip.md#g8-010)), DAC/ADC calibration ([G8-013](../G8_semiconductor_chip.md#g8-013)), memory-controller/ECC configuration ([G8-014](../G8_semiconductor_chip.md#g8-014)), power-sequencing/reset marginality ([G8-015](../G8_semiconductor_chip.md#g8-015)), JTAG/SWD security ([G8-016](../G8_semiconductor_chip.md#g8-016)), OTP yield ([G8-017](../G8_semiconductor_chip.md#g8-017)), PoP/3D-IC ([G8-018](../G8_semiconductor_chip.md#g8-018)), IP integration ([G8-019](../G8_semiconductor_chip.md#g8-019)), test vectors ([G8-022](../G8_semiconductor_chip.md#g8-022)), analog/mixed-signal test ([G8-023](../G8_semiconductor_chip.md#g8-023)), defect classification ([G8-024](../G8_semiconductor_chip.md#g8-024)). Unverified quantification is `TODO(author)`. **Detail:** source file only.

---

## 35.11 Cross-cutting themes (from KNOWLEDGE_INDEX)

1. Requirements & architecture are coupled — incomplete requirements + no system-level architecture + no interface governance = integration as discovery (W1).
2. Tool fragmentation is a root cause, not just symptom — ALM tools store artifacts but don't enforce semantic consistency; ARXML serialization not canonical (W1, W2, W4).
3. Compliance is both genuine safety work and avoidable overhead — boundary organisation-specific and poorly measured (W1, W4).
4. MBSE is the proposed cure but blocked by culture, skills, tooling, governance (W1).
5. Timing analysis is a safety-relevant unsolved problem underpinning zonal/centralised transition (W1, W2).
6. ML/AI introduces new RE categories (data, ODD, monitors) classic RE/traceability don't cover (W1, W4, W5).
7. Classic AUTOSAR is not going away — Adaptive has not gained traction as hoped; hybrid is reality (W2).
8. Testing is the dominant cost/schedule driver — up to 50% of dev cost; invalid failures up to 91% (W3).
9. Shift-left ambition vs reality gap — ~33% implemented; not testing early enough rising (W3).
10. Talent shortage is structural — embedded, AUTOSAR, safety, cybersecurity, AI/ML, systems (W5).
11. AI adoption blocked by confidentiality, IP, hallucination, certification gaps (W5, [W4-030](../W4_toolchain_standards.md#w4-030)).

**Cross-workstream theme map — where each theme is explained.** Chapter 36 ([part6_ch36_root_cause_analysis.md](part6_ch36_root_cause_analysis.md)) explains *why* problems arise (root causes); Chapter 37 ([part6_ch37_cross_domain_dependency.md](part6_ch37_cross_domain_dependency.md)) explains *how* they propagate across workstreams. Record-level evidence stays in the source files (§35.10).

| # | Theme | Workstreams / IDs | Ch. 36 (root cause) | Ch. 37 (propagation) |
|---|---|---|---|---|
| 1 | Requirements/architecture coupling; integration as discovery | W1 ([W1-001](../W1_requirements_system.md#w1-001), [W1-006](../W1_requirements_system.md#w1-006)); G2-032; G5 | Underspecification, unconnected abstraction levels | Requirements → architecture → implementation → late integration discovery |
| 2 | Tool fragmentation; ARXML non-canonicity | W1-013; W2 ([W2-001](../W2_autosar_middleware.md#w2-001), [W2-015](../W2_autosar_middleware.md#w2-015)); W4 ([W4-001](../W4_toolchain_standards.md#w4-001)) | Lossy file exchange, vendor dialects | Config defect → generated code/RTE → integration/variant faults |
| 3 | Compliance: genuine safety vs avoidable overhead | W1-014; W4; W7; G3-017 | Evidence burden outscaling safety value | Evidence demand → documentation load → capacity/change cost |
| 4 | Timing, determinism, freedom from interference | W1-010, W1-018; W2 ([W2-004](../W2_autosar_middleware.md#w2-004)); W7; G5 | Analysis/platform guarantees lag multicore consolidation | Timing assumption → allocation → FFI failure on shared SoC |
| 5 | Silicon lifecycle: obsolescence, qualification, supply | G1 ([G1-007](../G1_semiconductor_hardware.md#g1-007)…009); G8-new; W3 | 15-yr vehicle vs <7-yr chip life; fab concentration | EOL → redesign/requalification → BSP breakage → validation delay (Ch. 37 example) |
| 6 | Mixed-criticality consolidation (zonal/HPC) | W2-009; W7; G1-016, G1-024; G2-019…022; G5 | Consolidation pressure vs isolation evidence | Shared compute/network → interference, contention across domains |
| 7 | Validation scalability, coverage, flakiness | W3; G2-031; G4-031/032; W4 | Physical-test economics; simulation nondeterminism | Uncertain evidence → SOP risk; flaky results → ignored failures |
| 8 | Update chain: bootloader → flash → OTA → fleet | W6; W2-010; G3 ([G3-001](../G3_cloud_fleet.md#g3-001), [G3-018](../G3_cloud_fleet.md#g3-018)); G4-023 | Contract/security/rollback gaps, vehicle+cloud | Bootloader defect → failed campaign → fleet heterogeneity, SUMS gaps |
| 9 | Energy/thermal coupling | G4; G2-011…013, G2-025; G1 | Coupled electro-thermal limits; fragmented charging protocols | Charge/thermal limits → range, degradation, safety margins |
| 10 | Skills, knowledge loss, collaboration | W5; W1-015; G1-034; G3-026; W5-029 | Structural shortage; silo/single-person knowledge | Expertise gaps → weak review/integration → late discovery (amplifies 1–9) |
| 11 | ML/AI requirements, assurance, governance | W1-004; W3; W4-030; W5 ([W5-017](../W5_skills_ai.md#w5-017)…020, W5-025) | Classic RE/certification lacking data/ODD/monitor categories | Model/data change → requirement/safety-case invalidation → re-verification |

Reading note: themes 1–4 are principally process-originated (Ch. 36), 5–9 propagation-prone (Ch. 37), 10–11 multipliers across both. This table routes; it does not re-analyse — causal argument lives in Chapters 36–37, evidence in the source records.

---

## 35.12 Coverage, completeness and evidence limitations

- **Scope (2026-12-15):** this chapter row-lists only the original 258 W1–W5 + G1–G4 records in §§35.1–35.9. It is **not** a row-by-row listing of the full catalogue: the other 247 distinct IDs — 154 standalone records (W6 30, W7 30, G5 32, 47 later W1–W5/G1–G4 records, 15 G8-new) and 93 view/restated IDs — are covered by the §35.0 pointer table and the §35.10 synthesis and are catalogued in their source files. See the editor note at the head of the chapter for the superseded totals and the reconciled counts (412 standalone + 93 view = 505 distinct IDs).
- The catalogue is **not** a complete enumeration of every sub-issue; each problem record in the source reports contains contributing factors and unanswered questions that expand the scope.
- Problem IDs are stable; new problems discovered in future research should be appended with new IDs rather than renumbering.
- Cross-references in Part III (Chapters 14–22) group these IDs by theme; Part IV (Chapters 23–27) maps them to existing solutions; Part VI Chapters 36–37 analyse root causes and dependencies; Part VII concludes.
- **Field completion is not evidence completion (stated honestly):** the audit of 2026-12-15 found **incomplete = 0** — all 397 W1–G5 standalone records now carry all 24 §11 fields. However, many inserted fields carry `TODO(author)` where quantification was absent (G8-new likewise). “Field present” = *structurally complete*, not *evidentially complete* — never cite TODO-marked quantification as evidence.
- **Evidence limitations:** no OEM-internal data; statistics are estimates (source limitations + [DATA_VERIFY.md](../DATA_VERIFY.md)). Cited figures must carry their scope: “up to 91% invalid failures” = 4 projects, 1 company (ICSE-SEIP 2022), not industry-wide; CARLA flakiness is **31.3% (40/128)**, not 43.6%; “80% of integration issues ~6 months before SOP” / “SOP delays >2 years” are unverified; W1 MBSE “22%” is partially verified (2015 thesis, secondary); W4 “10–30% effort on data transformation” ([W4-001](../W4_toolchain_standards.md#w4-001)) is a labelled hypothesis; “>4 billion ECUs on RTA-CAR” (W2) is vendor-reported.

---

## 35.13 Problem ID index for this chapter

All IDs row-listed in §§35.1–35.9 (original ranges): [G1-001](../G1_semiconductor_hardware.md#g1-001)…[G1-035](../G1_semiconductor_hardware.md#g1-035), [G2-001](../G2_vehicle_domains.md#g2-001)…[G2-032](../G2_vehicle_domains.md#g2-032), [G3-001](../G3_cloud_fleet.md#g3-001)…[G3-028](../G3_cloud_fleet.md#g3-028), [G4-001](../G4_energy_thermal.md#g4-001)…[G4-032](../G4_energy_thermal.md#g4-032), [W1-001](../W1_requirements_system.md#w1-001)…[W1-018](../W1_requirements_system.md#w1-018), [W2-001](../W2_autosar_middleware.md#w2-001)…[W2-020](../W2_autosar_middleware.md#w2-020), [W3-001](../W3_testing_validation.md#w3-001)…[W3-038](../W3_testing_validation.md#w3-038), [W4-001](../W4_toolchain_standards.md#w4-001)…[W4-030](../W4_toolchain_standards.md#w4-030), [W5-001](../W5_skills_ai.md#w5-001)…[W5-025](../W5_skills_ai.md#w5-025).

Pointer-only standalone IDs (see §35.0 pointer table; catalogued in source files, not row-listed here): [W6-001](../W6_bootloader_flash.md#w6-001)…[W6-011](../W6_bootloader_flash.md#w6-011)…[W6-030](../W6_bootloader_flash.md#w6-030), [W7-001](../W7_asil_mixed_criticality_multicore.md#w7-001)…[W7-030](../W7_asil_mixed_criticality_multicore.md#w7-030), [G5-001](../G5_domain_deep_dive.md#g5-001)…[G5-032](../G5_domain_deep_dive.md#g5-032), [W1-019](../W1_requirements_system.md#w1-019)…[W1-020](../W1_requirements_system.md#w1-020), [W2-021](../W2_autosar_middleware.md#w2-021)…[W2-032](../W2_autosar_middleware.md#w2-032), [W3-039](../W3_testing_validation.md#w3-039)…[W3-046](../W3_testing_validation.md#w3-046), [W4-031](../W4_toolchain_standards.md#w4-031)…[W4-035](../W4_toolchain_standards.md#w4-035), [W5-026](../W5_skills_ai.md#w5-026)…[W5-029](../W5_skills_ai.md#w5-029), [G1-036](../G1_semiconductor_hardware.md#g1-036)…[G1-044](../G1_semiconductor_hardware.md#g1-044), [G2-033](../G2_vehicle_domains.md#g2-033)…[G2-039](../G2_vehicle_domains.md#g2-039), and the fifteen G8-new records [G8-006](../G8_semiconductor_chip.md#g8-006), [G8-007](../G8_semiconductor_chip.md#g8-007), [G8-008](../G8_semiconductor_chip.md#g8-008), [G8-009](../G8_semiconductor_chip.md#g8-009), [G8-010](../G8_semiconductor_chip.md#g8-010), [G8-013](../G8_semiconductor_chip.md#g8-013), [G8-014](../G8_semiconductor_chip.md#g8-014), [G8-015](../G8_semiconductor_chip.md#g8-015), [G8-016](../G8_semiconductor_chip.md#g8-016), [G8-017](../G8_semiconductor_chip.md#g8-017), [G8-018](../G8_semiconductor_chip.md#g8-018), [G8-019](../G8_semiconductor_chip.md#g8-019), [G8-022](../G8_semiconductor_chip.md#g8-022), [G8-023](../G8_semiconductor_chip.md#g8-023), [G8-024](../G8_semiconductor_chip.md#g8-024).

View/restated IDs (canonical evidence in the linked standalone records; see §35.0 scope box): [G6-001](../G6_cdi_bootloader.md#g6-001)…[G6-045](../G6_cdi_bootloader.md#g6-045) (→ W6), [G7-001](../G7_asil_mixed_criticality.md#g7-001)…[G7-010](../G7_asil_mixed_criticality.md#g7-010) (→ W7), [G8-001](../G8_semiconductor_chip.md#g8-001), [G8-002](../G8_semiconductor_chip.md#g8-002), [G8-003](../G8_semiconductor_chip.md#g8-003), [G8-004](../G8_semiconductor_chip.md#g8-004), [G8-005](../G8_semiconductor_chip.md#g8-005), [G8-011](../G8_semiconductor_chip.md#g8-011), [G8-012](../G8_semiconductor_chip.md#g8-012), [G8-020](../G8_semiconductor_chip.md#g8-020), [G8-021](../G8_semiconductor_chip.md#g8-021) (→ G1), [G9-001](../G9_domain_views.md#g9-001)…[G9-006](../G9_domain_views.md#g9-006) (→ G5), [G10-001](../G10_domain_views.md#g10-001)…[G10-015](../G10_domain_views.md#g10-015) (→ G5), [G11-001](../G11_domain_views.md#g11-001)…[G11-008](../G11_domain_views.md#g11-008) (→ G5).

---

*End of Chapter 35.*

---
See also: [Chapter 36 — Root-Cause Analysis](part6_ch36_root_cause_analysis.md) | [Chapter 37 — Cross-Domain Dependency Mapping](part6_ch37_cross_domain_dependency.md) | [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

