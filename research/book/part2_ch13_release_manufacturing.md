---
id: part2_ch13_release_manufacturing
title: "Part II — Chapter 13: Release, Manufacturing and Maintenance"
type: concept
summary: "This chapter covers the release, manufacturing and maintenance stage of the automotive lifecycle (Task.md §3.D.8): software release management, configuration baselines, software versioning."
layer: bootloader-flash
tags: [flash, ota, process/release]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Part II — Chapter 13: Release, Manufacturing and Maintenance

## 13.1 Purpose and scope

This chapter covers the **release, manufacturing and maintenance** stage of the automotive lifecycle (Task.md §3.D.8): software release management, configuration baselines, software versioning, ECU flashing, bootloader validation, OTA deployment, software release approval, production programming, manufacturing end-of-line (EOL) testing, software updates, field monitoring, defect analysis, warranty and recall management, and post-production maintenance.

It is the stage where engineering decisions meet the fleet: a release is not complete when the code compiles, but when the correct software is on the correct vehicles, is updateable, is monitorable, and is supportable for the vehicle's service life (15+ years) — against semiconductor EOL of <7 years ([G1-007](../G1_semiconductor_hardware.md#g1-007)).

## 13.2 Release management and configuration baselines

- **[W4-012](../W4_toolchain_standards.md#w4-012)** — safety case maintenance and change-impact re-assessment cost (any change triggers re-assessment; cost grows with system size and change frequency; release approval cycles lengthen).
- **[W4-011](../W4_toolchain_standards.md#w4-011)** — ISO 26262 compliance heavy documentation/process overhead (release approval gated by safety evidence).
- **[W4-013](../W4_toolchain_standards.md#w4-013)** — Automotive SPICE assessment overhead and tailoring burden (process maturity evidence for release).
- **[W4-007](../W4_toolchain_standards.md#w4-007)** — end-to-end traceability gaps (requirements→design→code→tests→safety) (release evidence incomplete without traceability).
- **[W4-024](../W4_toolchain_standards.md#w4-024)** — PLM/PDM vs. engineering-data (ARXML) integration gaps (baselines split between PLM and engineering data; manual synchronisation).
- **[W4-005](../W4_toolchain_standards.md#w4-005)** — configuration diff/merge and variant management in ARXML immature (release baselines for hundreds of variants).
- **[W2-011](../W2_autosar_middleware.md#w2-011)** — variant management complexity and binding-time confusion (which variant ships on which vehicle).
- **[W4-028](../W4_toolchain_standards.md#w4-028)** — manual data transformation via spreadsheets/scripts ("glue work") (baseline reconciliation manual).

**Impact:** release approval cycles are long and error-prone; baselines are not single-source-of-truth; variant explosion multiplies release matrix.

## 13.3 Versioning and software identity

- **[G3-017](../G3_cloud_fleet.md#g3-017)** — SUMS evidence, traceability and software identity at fleet scale (ISO 24089 / UNECE R156) (R156 requires exact knowledge of which software runs on which vehicle; RxSWIN software identity; evidence across all delivery mechanisms: OTA, workshop, manufacturing).
- **[G3-019](../G3_cloud_fleet.md#g3-019)** — OTA campaign targeting and dependency management (per-vehicle eligibility based on hardware/software bill-of-materials; wrong targeting bricks vehicles).
- **[W4-016](../W4_toolchain_standards.md#w4-016)** — UNECE R156 / ISO 24089 software update engineering complexity (versioning, compatibility, rollback, state management, documentation).
- **[W3-030](../W3_testing_validation.md#w3-030)** — test data management and artefact versioning across XiL (reproducibility of release evidence).

**Updated 2026-12-14 (UNECE R156 01 series — adopted, not only proposed):** The 01-series text (ECE/TRANS/WP.29/GRVA/2025/28, adopted by GRVA at its twenty-second session and carried forward as ECE/TRANS/WP.29/2025/142 for WP.29/AC.1) adds new ¶7.1.1.3 requiring a SUMS process whereby the manufacturer assigns a dedicated RXSWIN for every Regulation No. X type approval to which it executes software updates to type-approval-relevant software of the Electronic Control System contributing to that Regulation's relevant characteristics; new ¶7.1.4 bars software updates to vehicles already registered under the 01 series unless an RXSWIN has been assigned for every Regulation No. X assessed under ¶7.1.1.9. RXSWIN is therefore mandatory *for each Regulation actually touched/assessed* — the GRVA justification states it does not apply where Regulation No. X is not among those checked as potentially affected — and the RXSWIN need not be held on the vehicle if the relevant software version(s) are readable/accessible via the auditable register (new Annex 1 §§9.5.1–9.5.2). Transitional ¶13 is narrower than the shorthand "new approvals from 2028 / all approvals from 2030": from 1 September 2028 Contracting Parties are not obliged to accept original-version approvals *first issued after* 1 September 2028 (¶13.2); original-version approvals first issued before that date must be accepted until 1 September 2030 (¶13.3); and from 1 September 2030 original-version approvals need not be accepted (¶13.4) — subject to ¶13.5 (approvals for vehicles unaffected by the 01-series changes continue to be accepted) and ¶13.6 (extensions of existing original-version approvals continue to be granted). Status check (accessed 2026-12-14): UN depositary notification C.N.237.2026.TREATIES-XI.B.16.156 records that no Contracting Party applying UN R156 disagreed within six months of the 4 December 2025 notification of ECE/TRANS/WP.29/2025/142 (as amended by WP.29 session report ¶78(c)), so the amendments are deemed adopted and binding on applying Contracting Parties from 4 June 2026.

**Impact:** OEMs cannot reliably answer "which software version is on VIN X" without manual cross-system queries; SUMS evidence incomplete; type-approval risk (G3-017).

## 13.4 ECU flashing and bootloader validation

- **[W2-010](../W2_autosar_middleware.md#w2-010)** — OTA/FOTA background install, safe-state activation, rollback complexity (bootloader outside AUTOSAR scope; safe-state definition OEM-specific; no standardised rollback protocol; vehicle state uncertainty in cloud).
- **[G3-018](../G3_cloud_fleet.md#g3-018)** — OTA rollback orchestration and safe-state activation at fleet scale (cross-ECU campaign consistency; activation requires parked vehicle; users drive before activation; campaign stalls).
- **[G1-026](../G1_semiconductor_hardware.md#g1-026)** — power management standardisation gap at vehicle level (flash programming requires stable power; cold-crank and low-battery conditions).
- **[G1-025](../G1_semiconductor_hardware.md#g1-025)** — power management complexity (PMIC, cold crank, EMI, thermal) (flash programming reliability under power transients).
- **[G1-012](../G1_semiconductor_hardware.md#g1-012)** — zero-defect (ppm) pressure and screening cost (flashing defects must be caught before shipment).
- **[W6-001](../W6_bootloader_flash.md#w6-001)** — no standardized automotive bootloader (AUTOSAR out of scope); every OEM/Tier-1 implements its own.
- **[W6-002](../W6_bootloader_flash.md#w6-002)** — bootloader memory layout and partitioning complexity (PFLASH/DFLASH/NVM/calibration boundaries).
- **[W6-003](../W6_bootloader_flash.md#w6-003)** — secure boot chain-of-trust implementation gaps (HSM, crypto, key management).
- **[W6-006](../W6_bootloader_flash.md#w6-006)** — dual-bank / A-B update scheme complexity and flash cost.
- **[W6-007](../W6_bootloader_flash.md#w6-007)** — UDS flash programming protocol complexity (0x34/0x36/0x37/0x31, block size, timing).
- **[W6-008](../W6_bootloader_flash.md#w6-008)** — flash programming reliability under power transients (cold crank, low battery).
- **[W6-009](../W6_bootloader_flash.md#w6-009)** — bootloader recovery and brick prevention (fallback, safe mode).
- **[W6-010](../W6_bootloader_flash.md#w6-010)** — application/bootloader interface contract gaps (reset vector, shared data).
- **[W6-012](../W6_bootloader_flash.md#w6-012)** — bootloader testing coverage gaps (unit/integration/HIL, negative tests).
- **[W6-015](../W6_bootloader_flash.md#w6-015)** — manufacturing/EOL flashing and production programming traceability.
- **[W6-016](../W6_bootloader_flash.md#w6-016)** — diagnostic session transitions to bootloader (10 02/03, NRC 0x78).
- **[W6-022](../W6_bootloader_flash.md#w6-022)** — reprogramming throughput (CAN vs. DoIP/Ethernet).
- **[W6-024](../W6_bootloader_flash.md#w6-024)** — bootloader V&V evidence and ISO 26262 compliance.
- **[W6-025](../W6_bootloader_flash.md#w6-025)** — OTA and bootloader orchestration (safe-state, rollback, resumption).
- **[W6-026](../W6_bootloader_flash.md#w6-026)** — multi-ECU campaign consistency and partial-failure recovery.
- **[W6-028](../W6_bootloader_flash.md#w6-028)** — flash image integrity verification (checksums, signatures).
- **[W6-030](../W6_bootloader_flash.md#w6-030)** — late bootloader rework cost.

**Key gap:** bootloader is not standardised (AUTOSAR does not cover it); safe-state definition is OEM-specific; rollback orchestration is bespoke; most OEMs OTA only infotainment, not safety-critical ECUs (G3-018). W6 expands this into 30 dedicated problem records (W6-001..W6-030) covering development, integration, security, testing, manufacturing and OTA.

## 13.5 OTA deployment (field updates)

- **[G3-001](../G3_cloud_fleet.md#g3-001)** — OTA campaign orchestration at fleet scale (millions of heterogeneous vehicles) (targeting, scheduling, staging, monitoring; partial failures; per-vehicle eligibility; most OEMs lack adequate OTA infrastructure, forcing physical visits; estimated ~$900M/year US+Europe cost of inadequate OTA — trade-group estimate, not audited).
- **[G3-002](../G3_cloud_fleet.md#g3-002)** — bandwidth and connectivity heterogeneity for OTA delivery (4G/5G/Wi-Fi variation; large updates fail/stall in poor-coverage regions; interrupted downloads waste bandwidth).
- **[G3-018](../G3_cloud_fleet.md#g3-018)** — OTA rollback orchestration and safe-state activation (above).
- **[G3-019](../G3_cloud_fleet.md#g3-019)** — OTA campaign targeting and dependency management (above).
- **[W4-016](../W4_toolchain_standards.md#w4-016)** — UNECE R156 / ISO 24089 software update engineering complexity (above).
- **[G3-009](../G3_cloud_fleet.md#g3-009)** — cloud/backend cybersecurity attack surface (APIs, vSOC, fleet-scale attacks) (OTA is a high-value attack vector; update integrity/authenticity).
- **[G3-008](../G3_cloud_fleet.md#g3-008)** — data privacy, consent and regulatory compliance (GDPR, CCPA, EU Data Act) (update telemetry and consent).
- **[G3-016](../G3_cloud_fleet.md#g3-016)** — vehicle-to-cloud connectivity reliability (dead zones, intermittent links).
- **[G3-007](../G3_cloud_fleet.md#g3-007)** — cloud cost, egress fees and vendor lock-in (OTA delivery cost at scale).

**Updated 2026-12-14 (NHTSA OTA-remedied recalls, 2025 series):** NHTSA's *2025 Annual Report: Safety Recalls* (published March 2026), table "Number of Recalled Vehicles Remedied by Over-the-Air (OTA) Updates, by Recall Year and Light Vehicle Manufacturer (2021–2025)", reports grand totals of 6,789,628 vehicles for recall year 2024 and 4,404,887 for 2025. For 2025, OEM accounts for 2,365,332 vehicles (~2.37M) and OEM for 679,242 (~0.68M) — i.e. OEM > OEM that year (OEM, at 837,771, was second). Counting method (NHTSA note): the table "represents recalls that are partially or fully remedied using OTA updates" — it counts recalled vehicles associated with such recalls by recall year and manufacturer, not confirmed successful on-vehicle OTA installations, and does not state which ECUs/functions were updated. It therefore evidences OTA as a recall-remedy channel at fleet scale, but not by itself the prevalence of safety-critical (vs. infotainment/other) OTA.

**Impact:** OTA remains largely infotainment-only; safety-critical OTA rare; field updates slow and risky; SDV revenue delayed.

## 13.6 Production programming and manufacturing EOL testing

- **[G1-005](../G1_semiconductor_hardware.md#g1-005)** — chip shortages caused massive production loss and feature deletion (software features deleted to ship vehicles during shortages; production programming of reduced configurations).
- **[G1-001](../G1_semiconductor_hardware.md#g1-001)** — automotive semiconductor content growth outpaces design and manufacturing capacity (manufacturing capacity constraints).
- **[G1-012](../G1_semiconductor_hardware.md#g1-012)** — zero-defect (ppm) pressure and screening cost (manufacturing quality gates).
- **[G1-032](../G1_semiconductor_hardware.md#g1-032)** — HIL hardware dependencies (production test equipment availability).
- **[W4-027](../W4_toolchain_standards.md#w4-027)** — tool licensing, infrastructure and cost constraints (production programming tools).
- **[W4-023](../W4_toolchain_standards.md#w4-023)** — supplier/OEM toolchain mismatch and data exchange friction (production data exchange).

**Manufacturing-specific gaps (synthesised from Task.md §3.D.8 and research):**
- Production programming (flashing software onto ECUs on the line) requires reliable, fast, verified flashing; failures on the line are costly.
- EOL (end-of-line) testing verifies ECU functionality after assembly; coverage is often shallow and time-pressured; diagnostic (UDS) coverage for non-emissions systems inconsistent ([G2-022](../G2_vehicle_domains.md#g2-022)).
- Software version verification at EOL: ensuring the correct software variant is on each vehicle; errors cause field issues.
- Traceability from manufacturing (which software on which vehicle) feeds SUMS ([G3-017](../G3_cloud_fleet.md#g3-017)) and warranty ([G3-005](../G3_cloud_fleet.md#g3-005)).

**Existing solutions:** production programming tools, EOL test rigs, UDS diagnostics, manufacturing execution systems. **Limitations:** tool fragmentation; manual data transformation; variant complexity; shallow coverage.

## 13.7 Field monitoring, defect analysis and feedback loops

- **[G3-003](../G3_cloud_fleet.md#g3-003)** — connected-vehicle data volume overwhelms cloud pipelines (up to ~25 GB/hour per vehicle; ~100 PB/month by 2025; nightly ETL cannot keep up).
- **[G3-004](../G3_cloud_fleet.md#g3-004)** — real-time processing latency: centralized cloud too slow for vehicle-relevant decisions.
- **[G3-005](../G3_cloud_fleet.md#g3-005)** — siloed data systems prevent a comprehensive vehicle/customer view (telemetry, warranty, service, customer, sales data isolated; root-cause analysis takes weeks).
- **[G3-020](../G3_cloud_fleet.md#g3-020)** — cloud data governance, lineage and quality (veracity) at fleet scale (silent sensor field errors; models trained on bad data).
- **[G3-021](../G3_cloud_fleet.md#g3-021)** — real-time fleet health monitoring and anomaly detection (batch/portal-based; anomalies detected late; alert fatigue).
- **[G3-012](../G3_cloud_fleet.md#g3-012)** — remote diagnostics and predictive maintenance data pipeline gaps.
- **[G3-013](../G3_cloud_fleet.md#g3-013)** — digital twin synchronization and fidelity between vehicle and cloud.
- **[G3-025](../G3_cloud_fleet.md#g3-025)** — cloud observability, logging and audit at fleet scale.
- **[G3-011](../G3_cloud_fleet.md#g3-011)** — lack of common vehicle-data standards and interoperability (OEM–supplier–cloud).
- **[W3-022](../W3_testing_validation.md#w3-022)** — test fleet management and real-world data collection inefficiency.
- **[G2-022](../G2_vehicle_domains.md#g2-022)** — vehicle diagnostics: UDS/OBD fragmentation (proprietary DTCs/PIDs; aftermarket tools cannot access all systems).

**Impact:** field issues are detected via warranty claims weeks/months later; root-cause analysis slow; recall scope over- or under-estimated; feedback to engineering is weak (missing engineering feedback loops, Task.md §4).

## 13.8 Warranty, recall and post-production maintenance

- **[G1-007](../G1_semiconductor_hardware.md#g1-007)** — vehicle service life (15+ years) vs. semiconductor EOL (<7 years) mismatch (vehicles engineered for 15+ years, semiconductors reach EOL in <7 years; EOL notices rising; service/spare parts become unavailable; software updates may be blocked by hardware obsolescence).
- **[G1-008](../G1_semiconductor_hardware.md#g1-008)** — obsolescence-driven ECU redesign and requalification cost (LTB, requalify alternative, or redesign; cost, delay, risk, safety re-assessment).
- **[G1-009](../G1_semiconductor_hardware.md#g1-009)** — last-time buy inventory risk and capital tie-up.
- **[G3-006](../G3_cloud_fleet.md#g3-006)** — legacy batch ETL and monolithic databases cannot adapt to new sensors/formats (post-production data systems).
- **[G3-022](../G3_cloud_fleet.md#g3-022)** — data monetization and customer consent economics (post-production service revenue).
- **[G3-027](../G3_cloud_fleet.md#g3-027)** — OEM business-model shift: from hardware maker to platform operator (SDV revenue models depend on post-production updates).
- **[G3-028](../G3_cloud_fleet.md#g3-028)** — cost and complexity of connected-vehicle cloud infrastructure at scale (storage, compute, retention) (long-term field monitoring cost).
- **[G3-007](../G3_cloud_fleet.md#g3-007)** — cloud cost, egress fees and vendor lock-in (long-term).
- **[G3-023](../G3_cloud_fleet.md#g3-023)** — multi-region data residency, sovereignty and hybrid cloud complexity.
- **[G3-026](../G3_cloud_fleet.md#g3-026)** — cloud/edge skill gaps (data engineering, cloud architecture, FinOps).

**Impact:** post-production maintenance is a 15+ year commitment; semiconductor obsolescence is structural (not solvable by better forecasting alone); cloud costs scale with fleet and retention; OEM business model shifts from one-time sale to platform operation.

## 13.9 Cybersecurity in release and field

- **[W4-014](../W4_toolchain_standards.md#w4-014)** — ISO/SAE 21434 cybersecurity engineering integration cost (release-time security verification; TARA).
- **[W4-015](../W4_toolchain_standards.md#w4-015)** — UNECE R155 type-approval and CSMS supply-chain burden (CSMS audited; supply-chain evidence).
- **[G3-009](../G3_cloud_fleet.md#g3-009)** — cloud/backend cybersecurity attack surface (OTA attack vector; vSOC).
- **[G2-023](../G2_vehicle_domains.md#g2-023)** — vehicle security: cybersecurity across zonal HPC (secure boot, HSM, OTA security).
- **[W5-004](../W5_skills_ai.md#w5-004)** — cybersecurity expertise shortage.

## 13.10 Standards and regulatory context

- **UNECE R156 / ISO 24089:** software update engineering (SUMS, RxSWIN, update records).
- **UNECE R155 / ISO/SAE 21434:** cybersecurity management (CSMS type approval).
- **ISO 26262:** safety case maintenance ([W4-012](../W4_toolchain_standards.md#w4-012)).
- **Automotive SPICE:** process maturity ([W4-013](../W4_toolchain_standards.md#w4-013)).
- **ISO 14229 (UDS) / ISO 15765 / ISO 13400:** diagnostics and flashing.
- **UNECE R10, GSR, Euro NCAP:** homologation (Chapter 12).
- **IATF 16949:** automotive QMS (manufacturing).

**Updated 2026-12-14 (China regional requirement):** GB 44496-2024 《汽车软件升级通用技术要求》 (*General technical requirements for software update of vehicles*) is listed by China's National Standard Open System (SAMR/SAC) as current (现行), issued 2024-08-23 by the State Administration for Market Regulation and the Standardization Administration of China, with the Ministry of Industry and Information Technology as competent/coordination department and implementation date 2026-01-01. Filing nuance: a Ministry of Industry and Information Technology Equipment Industry Development Centre notice dated 2026-06-22 states that vehicle models newly applying for type approval from 1 July 2026 shall execute GB 44496-2024 (item 9) — so 1 January 2026 is the standard's implementation date, while 1 July 2026 is the cited new-type-approval filing rule. Track alongside UNECE R156 for China-market programmes.

## 13.11 Quantitative evidence

| Metric | Value | Source |
|---|---|---|
| Cost of inadequate OTA (physical visits) | ~$900M/year US+Europe (trade-group estimate) | S1/S21 ([G3-001](../G3_cloud_fleet.md#g3-001)) |
| Recalled vehicles in recalls partially/fully remedied by OTA — 2024 (all light-vehicle manufacturers) | 6,789,628 | NHTSA, *2025 Annual Report: Safety Recalls* (Mar 2026), OTA table — Updated 2026-12-14 (see §13.5 counting note) |
| Recalled vehicles in recalls partially/fully remedied by OTA — 2025 (all light-vehicle manufacturers) | 4,404,887 | NHTSA, *2025 Annual Report: Safety Recalls* (Mar 2026), OTA table — Updated 2026-12-14 (see §13.5 counting note) |
| Vehicles in OTA-remedied recalls, 2025 — OEM / OEM | 2,365,332 (~2.37M) / 679,242 (~0.68M) | NHTSA, *2025 Annual Report: Safety Recalls* (Mar 2026), OTA table — Updated 2026-12-14 |
| Vehicle service life | 15+ years | [G1-007](../G1_semiconductor_hardware.md#g1-007) |
| Semiconductor EOL | <7 years | G1-007 |
| Connected-vehicle data volume | up to ~25 GB/hour; ~100 PB/month by 2025 | [G3-003](../G3_cloud_fleet.md#g3-003) |
| Climate chamber test duration | 1000–2500 hours | [W3-021](../W3_testing_validation.md#w3-021) |
| Safety case maintenance cost | grows with system size/change frequency | [W4-012](../W4_toolchain_standards.md#w4-012) |
| Cloud egress fees | 10–15% of cloud costs | [G3-007](../G3_cloud_fleet.md#g3-007) |

## 13.12 Root-cause synthesis

- **Why is release so slow?** → Because approval is gated by safety/cybersecurity evidence, traceability is incomplete, and variant explosion multiplies the release matrix.
- **Why is OTA limited to infotainment?** → Because safety-critical OTA requires safe-state activation, cross-ECU rollback, and bootloader standardisation that do not exist.
- **Why are field issues detected late?** → Because data pipelines are batch-oriented and siloed; feedback loops to engineering are weak.
- **Why is post-production maintenance a 15-year burden?** → Because semiconductor obsolescence is structural, cloud costs scale, and OEM business model shifts to platform operation.
- **Underlying:** complexity growth, SDV/OTA, variant explosion, regulatory expansion, talent shortage, cost pressure.

## 13.13 Unanswered research questions

1. OTA failure rates by region; cellular cost per vehicle per year ([G3-002](../G3_cloud_fleet.md#g3-002)).
2. Incidence of mis-targeted OTA; cost of bricking ([G3-019](../G3_cloud_fleet.md#g3-019)).
3. Cost of SUMS implementation/maintenance; audit failure rates ([G3-017](../G3_cloud_fleet.md#g3-017)).
4. Prevalence of safety-critical OTA; rollback success rates ([G3-018](../G3_cloud_fleet.md#g3-018)).
5. Actual OTA failure rates and adoption beyond infotainment.
6. Manufacturing EOL test coverage and false-failure rates (not quantified in sources).
7. Cost of semiconductor obsolescence per vehicle program over 15-year life.
8. Effectiveness of OTA as a revenue model vs. warranty cost.

## 13.14 Problem ID index for this chapter

[W2-010](../W2_autosar_middleware.md#w2-010), [W2-011](../W2_autosar_middleware.md#w2-011), [W3-022](../W3_testing_validation.md#w3-022), [W3-030](../W3_testing_validation.md#w3-030), [W4-005](../W4_toolchain_standards.md#w4-005), [W4-007](../W4_toolchain_standards.md#w4-007), [W4-011](../W4_toolchain_standards.md#w4-011), [W4-012](../W4_toolchain_standards.md#w4-012), [W4-013](../W4_toolchain_standards.md#w4-013), [W4-014](../W4_toolchain_standards.md#w4-014), [W4-015](../W4_toolchain_standards.md#w4-015), [W4-016](../W4_toolchain_standards.md#w4-016), [W4-023](../W4_toolchain_standards.md#w4-023), [W4-024](../W4_toolchain_standards.md#w4-024), [W4-027](../W4_toolchain_standards.md#w4-027), [W4-028](../W4_toolchain_standards.md#w4-028), [W5-004](../W5_skills_ai.md#w5-004), [G1-001](../G1_semiconductor_hardware.md#g1-001), [G1-005](../G1_semiconductor_hardware.md#g1-005), [G1-007](../G1_semiconductor_hardware.md#g1-007), [G1-008](../G1_semiconductor_hardware.md#g1-008), [G1-009](../G1_semiconductor_hardware.md#g1-009), [G1-012](../G1_semiconductor_hardware.md#g1-012), [G1-025](../G1_semiconductor_hardware.md#g1-025), [G1-026](../G1_semiconductor_hardware.md#g1-026), [G1-032](../G1_semiconductor_hardware.md#g1-032), [G2-022](../G2_vehicle_domains.md#g2-022), [G2-023](../G2_vehicle_domains.md#g2-023), [G3-001](../G3_cloud_fleet.md#g3-001), [G3-002](../G3_cloud_fleet.md#g3-002), [G3-003](../G3_cloud_fleet.md#g3-003), [G3-004](../G3_cloud_fleet.md#g3-004), [G3-005](../G3_cloud_fleet.md#g3-005), [G3-006](../G3_cloud_fleet.md#g3-006), [G3-007](../G3_cloud_fleet.md#g3-007), [G3-008](../G3_cloud_fleet.md#g3-008), [G3-009](../G3_cloud_fleet.md#g3-009), [G3-011](../G3_cloud_fleet.md#g3-011), [G3-012](../G3_cloud_fleet.md#g3-012), [G3-013](../G3_cloud_fleet.md#g3-013), [G3-016](../G3_cloud_fleet.md#g3-016), [G3-017](../G3_cloud_fleet.md#g3-017), [G3-018](../G3_cloud_fleet.md#g3-018), [G3-019](../G3_cloud_fleet.md#g3-019), [G3-020](../G3_cloud_fleet.md#g3-020), [G3-021](../G3_cloud_fleet.md#g3-021), [G3-022](../G3_cloud_fleet.md#g3-022), [G3-023](../G3_cloud_fleet.md#g3-023), [G3-025](../G3_cloud_fleet.md#g3-025), [G3-026](../G3_cloud_fleet.md#g3-026), [G3-027](../G3_cloud_fleet.md#g3-027), [G3-028](../G3_cloud_fleet.md#g3-028), [W6-001](../W6_bootloader_flash.md#w6-001), [W6-002](../W6_bootloader_flash.md#w6-002), [W6-003](../W6_bootloader_flash.md#w6-003), [W6-006](../W6_bootloader_flash.md#w6-006), [W6-007](../W6_bootloader_flash.md#w6-007), [W6-008](../W6_bootloader_flash.md#w6-008), [W6-009](../W6_bootloader_flash.md#w6-009), [W6-010](../W6_bootloader_flash.md#w6-010), [W6-012](../W6_bootloader_flash.md#w6-012), [W6-015](../W6_bootloader_flash.md#w6-015), [W6-016](../W6_bootloader_flash.md#w6-016), [W6-022](../W6_bootloader_flash.md#w6-022), [W6-024](../W6_bootloader_flash.md#w6-024), [W6-025](../W6_bootloader_flash.md#w6-025), [W6-026](../W6_bootloader_flash.md#w6-026), [W6-028](../W6_bootloader_flash.md#w6-028), [W6-030](../W6_bootloader_flash.md#w6-030).

---

*Sources: research/W2_autosar_middleware.md, W3_testing_validation.md, W4_toolchain_standards.md, W5_skills_ai.md, W6_bootloader_flash.md, G1_semiconductor_hardware.md, G2_vehicle_domains.md, G3_cloud_fleet.md, CROSS_QUESTIONS.md, DATA_VERIFY.md, KNOWLEDGE_INDEX.md.*

*Updated 2026-12-14 sources (accessed 2026-12-14): UNECE ECE/TRANS/WP.29/GRVA/2025/28, https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf ; ECE/TRANS/WP.29/2025/142, https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf ; UN depositary notification C.N.237.2026.TREATIES-XI.B.16.156, https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf ; SAMR/SAC National Standard listing for GB 44496-2024, https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=8BC0D8B44DD4E71F9557BADE5175565A ; MIIT Equipment Industry Development Centre notice (2026-06-22), https://www.miit-eidc.org.cn/art/2026/6/22/art_1657_12509.html ; NHTSA, 2025 Annual Report: Safety Recalls (Mar 2026), https://www.nhtsa.gov/sites/nhtsa.gov/files/2026-03/2025-annual-recalls-report.pdf .*

*End of Chapter 13.*

---
See also: [CROSS_REFERENCE_INDEX.md](../CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)

