---
id: G6_cdi_bootloader
title: "G6 — CDI Bootloader Waves (View of W6)"
type: report
summary: Materialized view mapping G6-001 to G6-045 in KNOWLEDGE_INDEX to canonical W6 bootloader and flash records.
layer: bootloader-flash
tags: [autosar/classic/bootloader, bootloader, flash, ota, security/secure-boot, documentation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---

# G6 — CDI Bootloader Waves (View of W6)

This file is a materialized view/mapping of the G6 IDs listed title-only in [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) to their canonical standalone records. It claims no separate evidence set for restated IDs: canonical evidence lives in the linked file, and readers should follow the canonical link for the full record.

G6-001 to G6-030 restate W6-001 to W6-030, with 'CDI' wording in several KNOWLEDGE_INDEX titles. G6-031 to G6-045 are a second wave restating subsets of the same W6 records, so some canonical records (for example W6-025) are restated more than once in this view. KNOWLEDGE_INDEX titles are reproduced verbatim here; where the wording differs from the canonical heading, the canonical heading controls the evidence.

## Mapping table

| ID | KNOWLEDGE_INDEX title | Canonical record | Relationship |
|---|---|---|---|
| G6-001 | No standardized CDI bootloader (AUTOSAR out of scope) | [W6-001](./W6_bootloader_flash.md#w6-001) | restatement |
| G6-002 | CDI memory layout and partitioning complexity | [W6-002](./W6_bootloader_flash.md#w6-002) | restatement |
| G6-003 | Secure boot chain-of-trust implementation gaps | [W6-003](./W6_bootloader_flash.md#w6-003) | restatement |
| G6-004 | CDI startup time and fast-boot constraints | [W6-004](./W6_bootloader_flash.md#w6-004) | restatement |
| G6-005 | Anti-rollback and version monotonicity enforcement gaps | [W6-005](./W6_bootloader_flash.md#w6-005) | restatement |
| G6-006 | Dual-bank / A-B update scheme complexity and flash cost | [W6-006](./W6_bootloader_flash.md#w6-006) | restatement |
| G6-007 | UDS flash programming protocol complexity | [W6-007](./W6_bootloader_flash.md#w6-007) | restatement |
| G6-008 | Flash programming reliability under power transients | [W6-008](./W6_bootloader_flash.md#w6-008) | restatement |
| G6-009 | Bootloader recovery and brick prevention | [W6-009](./W6_bootloader_flash.md#w6-009) | restatement |
| G6-010 | Application/bootloader interface contract gaps | [W6-010](./W6_bootloader_flash.md#w6-010) | restatement |
| G6-011 | Calibration data and flash interaction | [W6-011](./W6_bootloader_flash.md#w6-011) | restatement |
| G6-012 | Bootloader testing coverage gaps | [W6-012](./W6_bootloader_flash.md#w6-012) | restatement |
| G6-013 | Flash endurance and wear-leveling validation | [W6-013](./W6_bootloader_flash.md#w6-013) | restatement |
| G6-014 | Power-loss and interrupted programming recovery testing | [W6-014](./W6_bootloader_flash.md#w6-014) | restatement |
| G6-015 | Manufacturing/EOL flashing and production programming traceability | [W6-015](./W6_bootloader_flash.md#w6-015) | restatement |
| G6-016 | Diagnostic session transitions to bootloader | [W6-016](./W6_bootloader_flash.md#w6-016) | restatement |
| G6-017 | Flash driver (MCAL) portability and abstraction gaps | [W6-017](./W6_bootloader_flash.md#w6-017) | restatement |
| G6-018 | Bootloader security vs. upgradability conflict | [W6-018](./W6_bootloader_flash.md#w6-018) | restatement |
| G6-019 | Key and certificate management lifecycle | [W6-019](./W6_bootloader_flash.md#w6-019) | restatement |
| G6-020 | Bootloader size constraints and feature creep | [W6-020](./W6_bootloader_flash.md#w6-020) | restatement |
| G6-021 | Bootloader integration with AUTOSAR BSW | [W6-021](./W6_bootloader_flash.md#w6-021) | restatement |
| G6-022 | Reprogramming throughput (CAN vs. DoIP/Ethernet) | [W6-022](./W6_bootloader_flash.md#w6-022) | restatement |
| G6-023 | Flash toolchain fragmentation | [W6-023](./W6_bootloader_flash.md#w6-023) | restatement |
| G6-024 | Bootloader V&V evidence and ISO 26262 compliance | [W6-024](./W6_bootloader_flash.md#w6-024) | restatement |
| G6-025 | OTA and bootloader orchestration | [W6-025](./W6_bootloader_flash.md#w6-025) | restatement |
| G6-026 | Multi-ECU campaign consistency and partial-failure recovery | [W6-026](./W6_bootloader_flash.md#w6-026) | restatement |
| G6-027 | Bootloader self-update complexity | [W6-027](./W6_bootloader_flash.md#w6-027) | restatement |
| G6-028 | Flash image integrity verification | [W6-028](./W6_bootloader_flash.md#w6-028) | restatement |
| G6-029 | Human skill gaps in CDI/flash/security expertise | [W6-029](./W6_bootloader_flash.md#w6-029) | restatement |
| G6-030 | Late bootloader rework cost | [W6-030](./W6_bootloader_flash.md#w6-030) | restatement |
| G6-031 | OTA success rate for CDI bootloader updates | [W6-025](./W6_bootloader_flash.md#w6-025) | second-wave restatement |
| G6-032 | Multi-ECU campaign consistency for CDI | [W6-026](./W6_bootloader_flash.md#w6-026) | second-wave restatement |
| G6-033 | CDI bootloader V&V evidence gaps | [W6-024](./W6_bootloader_flash.md#w6-024) | second-wave restatement |
| G6-034 | CDI toolchain fragmentation | [W6-023](./W6_bootloader_flash.md#w6-023) | second-wave restatement |
| G6-035 | CDI OTA orchestration consistency | [W6-025](./W6_bootloader_flash.md#w6-025) | second-wave restatement |
| G6-036 | CDI flash image integrity verification | [W6-028](./W6_bootloader_flash.md#w6-028) | second-wave restatement |
| G6-037 | CDI human skill gaps in bootloader expertise | [W6-029](./W6_bootloader_flash.md#w6-029) | second-wave restatement |
| G6-038 | CDI late rework cost | [W6-030](./W6_bootloader_flash.md#w6-030) | second-wave restatement |
| G6-039 | CDI secure boot chain-of-trust | [W6-003](./W6_bootloader_flash.md#w6-003) | second-wave restatement |
| G6-040 | CDI memory partitioning complexity | [W6-002](./W6_bootloader_flash.md#w6-002) | second-wave restatement |
| G6-041 | CDI calibration data interaction | [W6-011](./W6_bootloader_flash.md#w6-011) | second-wave restatement |
| G6-042 | CDI bootloader testing coverage | [W6-012](./W6_bootloader_flash.md#w6-012) | second-wave restatement |
| G6-043 | CDI flash endurance and wear leveling | [W6-013](./W6_bootloader_flash.md#w6-013) | second-wave restatement |
| G6-044 | CDI power-loss recovery testing | [W6-014](./W6_bootloader_flash.md#w6-014) | second-wave restatement |
| G6-045 | CDI manufacturing/EOL flashing traceability | [W6-015](./W6_bootloader_flash.md#w6-015) | second-wave restatement |

## Anchored record stubs

<a id="g6-001" name="g6-001"></a>
### G6-001 — No standardized CDI bootloader (AUTOSAR out of scope)

- **Domain:** CDI bootloader architecture
- **Canonical source:** [W6-001](./W6_bootloader_flash.md#w6-001)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-002" name="g6-002"></a>
### G6-002 — CDI memory layout and partitioning complexity

- **Domain:** CDI / memory
- **Canonical source:** [W6-002](./W6_bootloader_flash.md#w6-002)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-003" name="g6-003"></a>
### G6-003 — Secure boot chain-of-trust implementation gaps

- **Domain:** CDI security
- **Canonical source:** [W6-003](./W6_bootloader_flash.md#w6-003)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-004" name="g6-004"></a>
### G6-004 — CDI startup time and fast-boot constraints

- **Domain:** CDI / timing
- **Canonical source:** [W6-004](./W6_bootloader_flash.md#w6-004)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-005" name="g6-005"></a>
### G6-005 — Anti-rollback and version monotonicity enforcement gaps

- **Domain:** CDI security / update
- **Canonical source:** [W6-005](./W6_bootloader_flash.md#w6-005)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-006" name="g6-006"></a>
### G6-006 — Dual-bank / A-B update scheme complexity and flash cost

- **Domain:** CDI / update strategy
- **Canonical source:** [W6-006](./W6_bootloader_flash.md#w6-006)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-007" name="g6-007"></a>
### G6-007 — UDS flash programming protocol complexity

- **Domain:** Diagnostics / flash programming
- **Canonical source:** [W6-007](./W6_bootloader_flash.md#w6-007)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-008" name="g6-008"></a>
### G6-008 — Flash programming reliability under power transients

- **Domain:** Flash programming / power
- **Canonical source:** [W6-008](./W6_bootloader_flash.md#w6-008)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-009" name="g6-009"></a>
### G6-009 — Bootloader recovery and brick prevention

- **Domain:** CDI reliability
- **Canonical source:** [W6-009](./W6_bootloader_flash.md#w6-009)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-010" name="g6-010"></a>
### G6-010 — Application/bootloader interface contract gaps

- **Domain:** Integration
- **Canonical source:** [W6-010](./W6_bootloader_flash.md#w6-010)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-011" name="g6-011"></a>
### G6-011 — Calibration data and flash interaction

- **Domain:** Calibration / flash
- **Canonical source:** [W6-011](./W6_bootloader_flash.md#w6-011)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-012" name="g6-012"></a>
### G6-012 — Bootloader testing coverage gaps

- **Domain:** Testing / bootloader
- **Canonical source:** [W6-012](./W6_bootloader_flash.md#w6-012)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-013" name="g6-013"></a>
### G6-013 — Flash endurance and wear-leveling validation

- **Domain:** Flash memory / reliability
- **Canonical source:** [W6-013](./W6_bootloader_flash.md#w6-013)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-014" name="g6-014"></a>
### G6-014 — Power-loss and interrupted programming recovery testing

- **Domain:** Testing / robustness
- **Canonical source:** [W6-014](./W6_bootloader_flash.md#w6-014)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-015" name="g6-015"></a>
### G6-015 — Manufacturing/EOL flashing and production programming traceability

- **Domain:** Manufacturing / EOL
- **Canonical source:** [W6-015](./W6_bootloader_flash.md#w6-015)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-016" name="g6-016"></a>
### G6-016 — Diagnostic session transitions to bootloader

- **Domain:** Diagnostics / bootloader
- **Canonical source:** [W6-016](./W6_bootloader_flash.md#w6-016)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-017" name="g6-017"></a>
### G6-017 — Flash driver (MCAL) portability and abstraction gaps

- **Domain:** Flash driver / MCAL
- **Canonical source:** [W6-017](./W6_bootloader_flash.md#w6-017)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-018" name="g6-018"></a>
### G6-018 — Bootloader security vs. upgradability conflict

- **Domain:** CDI security
- **Canonical source:** [W6-018](./W6_bootloader_flash.md#w6-018)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-019" name="g6-019"></a>
### G6-019 — Key and certificate management lifecycle

- **Domain:** Security / provisioning
- **Canonical source:** [W6-019](./W6_bootloader_flash.md#w6-019)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-020" name="g6-020"></a>
### G6-020 — Bootloader size constraints and feature creep

- **Domain:** CDI / resources
- **Canonical source:** [W6-020](./W6_bootloader_flash.md#w6-020)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-021" name="g6-021"></a>
### G6-021 — Bootloader integration with AUTOSAR BSW

- **Domain:** Integration / AUTOSAR
- **Canonical source:** [W6-021](./W6_bootloader_flash.md#w6-021)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-022" name="g6-022"></a>
### G6-022 — Reprogramming throughput (CAN vs. DoIP/Ethernet)

- **Domain:** Flash programming / performance
- **Canonical source:** [W6-022](./W6_bootloader_flash.md#w6-022)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-023" name="g6-023"></a>
### G6-023 — Flash toolchain fragmentation

- **Domain:** Toolchain
- **Canonical source:** [W6-023](./W6_bootloader_flash.md#w6-023)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-024" name="g6-024"></a>
### G6-024 — Bootloader V&V evidence and ISO 26262 compliance

- **Domain:** Functional safety / CDI
- **Canonical source:** [W6-024](./W6_bootloader_flash.md#w6-024)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-025" name="g6-025"></a>
### G6-025 — OTA and bootloader orchestration

- **Domain:** OTA / CDI
- **Canonical source:** [W6-025](./W6_bootloader_flash.md#w6-025)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-026" name="g6-026"></a>
### G6-026 — Multi-ECU campaign consistency and partial-failure recovery

- **Domain:** OTA / integration
- **Canonical source:** [W6-026](./W6_bootloader_flash.md#w6-026)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-027" name="g6-027"></a>
### G6-027 — Bootloader self-update complexity

- **Domain:** CDI / update
- **Canonical source:** [W6-027](./W6_bootloader_flash.md#w6-027)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-028" name="g6-028"></a>
### G6-028 — Flash image integrity verification

- **Domain:** Security / reliability
- **Canonical source:** [W6-028](./W6_bootloader_flash.md#w6-028)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-029" name="g6-029"></a>
### G6-029 — Human skill gaps in CDI/flash/security expertise

- **Domain:** Human skills
- **Canonical source:** [W6-029](./W6_bootloader_flash.md#w6-029)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-030" name="g6-030"></a>
### G6-030 — Late bootloader rework cost

- **Domain:** Process / lifecycle
- **Canonical source:** [W6-030](./W6_bootloader_flash.md#w6-030)
- **Relationship:** restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-031" name="g6-031"></a>
### G6-031 — OTA success rate for CDI bootloader updates

- **Domain:** OTA / CDI
- **Canonical source:** [W6-025](./W6_bootloader_flash.md#w6-025)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-032" name="g6-032"></a>
### G6-032 — Multi-ECU campaign consistency for CDI

- **Domain:** OTA / integration
- **Canonical source:** [W6-026](./W6_bootloader_flash.md#w6-026)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-033" name="g6-033"></a>
### G6-033 — CDI bootloader V&V evidence gaps

- **Domain:** Functional safety / CDI
- **Canonical source:** [W6-024](./W6_bootloader_flash.md#w6-024)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-034" name="g6-034"></a>
### G6-034 — CDI toolchain fragmentation

- **Domain:** Toolchain
- **Canonical source:** [W6-023](./W6_bootloader_flash.md#w6-023)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-035" name="g6-035"></a>
### G6-035 — CDI OTA orchestration consistency

- **Domain:** OTA / CDI
- **Canonical source:** [W6-025](./W6_bootloader_flash.md#w6-025)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-036" name="g6-036"></a>
### G6-036 — CDI flash image integrity verification

- **Domain:** Security / reliability
- **Canonical source:** [W6-028](./W6_bootloader_flash.md#w6-028)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-037" name="g6-037"></a>
### G6-037 — CDI human skill gaps in bootloader expertise

- **Domain:** Human skills
- **Canonical source:** [W6-029](./W6_bootloader_flash.md#w6-029)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-038" name="g6-038"></a>
### G6-038 — CDI late rework cost

- **Domain:** Process / lifecycle
- **Canonical source:** [W6-030](./W6_bootloader_flash.md#w6-030)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-039" name="g6-039"></a>
### G6-039 — CDI secure boot chain-of-trust

- **Domain:** CDI security
- **Canonical source:** [W6-003](./W6_bootloader_flash.md#w6-003)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-040" name="g6-040"></a>
### G6-040 — CDI memory partitioning complexity

- **Domain:** CDI / memory
- **Canonical source:** [W6-002](./W6_bootloader_flash.md#w6-002)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-041" name="g6-041"></a>
### G6-041 — CDI calibration data interaction

- **Domain:** Calibration / flash
- **Canonical source:** [W6-011](./W6_bootloader_flash.md#w6-011)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-042" name="g6-042"></a>
### G6-042 — CDI bootloader testing coverage

- **Domain:** Testing / bootloader
- **Canonical source:** [W6-012](./W6_bootloader_flash.md#w6-012)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-043" name="g6-043"></a>
### G6-043 — CDI flash endurance and wear leveling

- **Domain:** Flash memory / reliability
- **Canonical source:** [W6-013](./W6_bootloader_flash.md#w6-013)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-044" name="g6-044"></a>
### G6-044 — CDI power-loss recovery testing

- **Domain:** Testing / robustness
- **Canonical source:** [W6-014](./W6_bootloader_flash.md#w6-014)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g6-045" name="g6-045"></a>
### G6-045 — CDI manufacturing/EOL flashing traceability

- **Domain:** Manufacturing / EOL
- **Canonical source:** [W6-015](./W6_bootloader_flash.md#w6-015)
- **Relationship:** second-wave restatement; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

## See also

- [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) — index listing these IDs title-only.
- [W6_bootloader_flash.md](./W6_bootloader_flash.md) — canonical standalone records for this view.
- [G7_asil_mixed_criticality.md](./G7_asil_mixed_criticality.md)
- [G9_domain_views.md](./G9_domain_views.md)
- [G10_domain_views.md](./G10_domain_views.md)
- [G11_domain_views.md](./G11_domain_views.md)
