---
id: G10_domain_views
title: "G10 — Domain Views: Middleware, Body, Powertrain, AD/ADAS (View of G5)"
type: report
summary: Materialized subset view mapping G10-001 to G10-015 in KNOWLEDGE_INDEX to canonical G5 middleware, body, powertrain, and AD/ADAS records.
layer: swc-application
tags: [domain/adas, domain/powertrain, domain/body-comfort, autosar/classic, documentation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---

# G10 — Domain Views: Middleware, Body, Powertrain, AD/ADAS (View of G5)

This file is a materialized view/mapping of the G10 IDs listed title-only in [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) to their canonical standalone records. It claims no separate evidence set for restated IDs: canonical evidence lives in the linked file, and readers should follow the canonical link for the full record.

This is one of three overlapping subset views of G5 (alongside G9 and G11 in this folder). G10-001 to G10-015 follow G5 order: Middleware (G5-001 to G5-004), Body (G5-005 to G5-008), Powertrain (G5-009 to G5-012, including calibration-protection and the cross-domain lesson), and AD/ADAS (G5-013 to G5-015). Overlap with G9 and G11 is intentional: the same canonical G5 record may appear in more than one view. KNOWLEDGE_INDEX titles are reproduced verbatim here; where the wording differs from the canonical heading, the canonical heading controls the evidence.

## Mapping table

| ID | KNOWLEDGE_INDEX title | Canonical record | Relationship |
|---|---|---|---|
| G10-001 | Middleware: signal-service gateway correctness and timing | [G5-001](./G5_domain_deep_dive.md#g5-001) | subset view |
| G10-002 | Middleware: time synchronisation and deterministic communication | [G5-002](./G5_domain_deep_dive.md#g5-002) | subset view |
| G10-003 | Middleware: service versioning and mixed-version fleet coexistence | [G5-003](./G5_domain_deep_dive.md#g5-003) | subset view |
| G10-004 | Middleware: cross-domain lesson - middleware as the integration contract | [G5-004](./G5_domain_deep_dive.md#g5-004) | subset view |
| G10-005 | Body: BCM consolidation, I/O abstraction and load control | [G5-005](./G5_domain_deep_dive.md#g5-005) | subset view |
| G10-006 | Body: access/security vs safety and power-state timing | [G5-006](./G5_domain_deep_dive.md#g5-006) | subset view |
| G10-007 | Body: variant explosion across trims and personalization data | [G5-007](./G5_domain_deep_dive.md#g5-007) | subset view |
| G10-008 | Body: cross-domain lesson - the quiet domain that stalls the vehicle | [G5-008](./G5_domain_deep_dive.md#g5-008) | subset view |
| G10-009 | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | [G5-009](./G5_domain_deep_dive.md#g5-009) | subset view |
| G10-010 | Powertrain: ASIL-C/D torque monitoring and OBD interplay | [G5-010](./G5_domain_deep_dive.md#g5-010) | subset view |
| G10-011 | Powertrain: emission-relevant calibration protection and field updates under regulation | [G5-011](./G5_domain_deep_dive.md#g5-011) | subset view |
| G10-012 | Powertrain: cross-domain lesson - torque and calibration as vehicle contracts | [G5-012](./G5_domain_deep_dive.md#g5-012) | subset view |
| G10-013 | AD/ADAS: perception/fusion/planning pipeline and sensor integration | [G5-013](./G5_domain_deep_dive.md#g5-013) | subset view |
| G10-014 | AD/ADAS: SOTIF + ASIL-D motion control, ODD exits, and latency budgets | [G5-014](./G5_domain_deep_dive.md#g5-014) | subset view |
| G10-015 | AD/ADAS: ML model, map-data, and calibration updates vs homologation | [G5-015](./G5_domain_deep_dive.md#g5-015) | subset view |

## Anchored record stubs

<a id="g10-001" name="g10-001"></a>
### G10-001 — Middleware: signal-service gateway correctness and timing

- **Domain:** Middleware
- **Canonical source:** [G5-001](./G5_domain_deep_dive.md#g5-001)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-002" name="g10-002"></a>
### G10-002 — Middleware: time synchronisation and deterministic communication

- **Domain:** Middleware
- **Canonical source:** [G5-002](./G5_domain_deep_dive.md#g5-002)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-003" name="g10-003"></a>
### G10-003 — Middleware: service versioning and mixed-version fleet coexistence

- **Domain:** Middleware
- **Canonical source:** [G5-003](./G5_domain_deep_dive.md#g5-003)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-004" name="g10-004"></a>
### G10-004 — Middleware: cross-domain lesson - middleware as the integration contract

- **Domain:** Middleware (cross-domain)
- **Canonical source:** [G5-004](./G5_domain_deep_dive.md#g5-004)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-005" name="g10-005"></a>
### G10-005 — Body: BCM consolidation, I/O abstraction and load control

- **Domain:** Body
- **Canonical source:** [G5-005](./G5_domain_deep_dive.md#g5-005)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-006" name="g10-006"></a>
### G10-006 — Body: access/security vs safety and power-state timing

- **Domain:** Body
- **Canonical source:** [G5-006](./G5_domain_deep_dive.md#g5-006)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-007" name="g10-007"></a>
### G10-007 — Body: variant explosion across trims and personalization data

- **Domain:** Body (cross-domain)
- **Canonical source:** [G5-007](./G5_domain_deep_dive.md#g5-007)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-008" name="g10-008"></a>
### G10-008 — Body: cross-domain lesson - the quiet domain that stalls the vehicle

- **Domain:** Body (cross-domain)
- **Canonical source:** [G5-008](./G5_domain_deep_dive.md#g5-008)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-009" name="g10-009"></a>
### G10-009 — Powertrain: EMS/TCM/aftertreatment coordination and the torque path

- **Domain:** Powertrain
- **Canonical source:** [G5-009](./G5_domain_deep_dive.md#g5-009)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-010" name="g10-010"></a>
### G10-010 — Powertrain: ASIL-C/D torque monitoring and OBD interplay

- **Domain:** Powertrain
- **Canonical source:** [G5-010](./G5_domain_deep_dive.md#g5-010)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-011" name="g10-011"></a>
### G10-011 — Powertrain: emission-relevant calibration protection and field updates under regulation

- **Domain:** Powertrain
- **Canonical source:** [G5-011](./G5_domain_deep_dive.md#g5-011)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-012" name="g10-012"></a>
### G10-012 — Powertrain: cross-domain lesson - torque and calibration as vehicle contracts

- **Domain:** Powertrain (cross-domain)
- **Canonical source:** [G5-012](./G5_domain_deep_dive.md#g5-012)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-013" name="g10-013"></a>
### G10-013 — AD/ADAS: perception/fusion/planning pipeline and sensor integration

- **Domain:** AD/ADAS
- **Canonical source:** [G5-013](./G5_domain_deep_dive.md#g5-013)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-014" name="g10-014"></a>
### G10-014 — AD/ADAS: SOTIF + ASIL-D motion control, ODD exits, and latency budgets

- **Domain:** AD/ADAS
- **Canonical source:** [G5-014](./G5_domain_deep_dive.md#g5-014)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g10-015" name="g10-015"></a>
### G10-015 — AD/ADAS: ML model, map-data, and calibration updates vs homologation

- **Domain:** AD/ADAS
- **Canonical source:** [G5-015](./G5_domain_deep_dive.md#g5-015)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

## See also

- [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) — index listing these IDs title-only.
- [G5_domain_deep_dive.md](./G5_domain_deep_dive.md) — canonical standalone records for this view.
- [G6_cdi_bootloader.md](./G6_cdi_bootloader.md)
- [G7_asil_mixed_criticality.md](./G7_asil_mixed_criticality.md)
- [G9_domain_views.md](./G9_domain_views.md)
- [G11_domain_views.md](./G11_domain_views.md)
