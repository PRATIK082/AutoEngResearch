---
id: G11_domain_views
title: "G11 — Domain Views: Middleware, Body, Powertrain (View of G5)"
type: report
summary: Materialized subset view mapping G11-001 to G11-008 in KNOWLEDGE_INDEX to canonical G5 middleware, body, and powertrain records.
layer: swc-application
tags: [domain/body-comfort, domain/powertrain, autosar/classic, documentation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---

# G11 — Domain Views: Middleware, Body, Powertrain (View of G5)

This file is a materialized view/mapping of the G11 IDs listed title-only in [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) to their canonical standalone records. It claims no separate evidence set for restated IDs: canonical evidence lives in the linked file, and readers should follow the canonical link for the full record.

This is one of three overlapping subset views of G5 (alongside G9 and G10 in this folder). G11-001 to G11-003 are the Middleware view, restating G5-001 to G5-003; G11-004 to G11-006 are the Body view, restating G5-005 to G5-007; and G11-007 to G11-008 are the Powertrain view, restating G5-009 to G5-010. G5-004, G5-008, and G5-011 onward are outside this view. Overlap with G9 and G10 is intentional: the same canonical G5 record may appear in more than one view. KNOWLEDGE_INDEX titles are reproduced verbatim here; where the wording differs from the canonical heading, the canonical heading controls the evidence.

## Mapping table

| ID | KNOWLEDGE_INDEX title | Canonical record | Relationship |
|---|---|---|---|
| G11-001 | Middleware: signal↔service gateway correctness and timing | [G5-001](./G5_domain_deep_dive.md#g5-001) | subset view |
| G11-002 | Middleware: time synchronisation and deterministic communication | [G5-002](./G5_domain_deep_dive.md#g5-002) | subset view |
| G11-003 | Middleware: service versioning and mixed-version fleet coexistence | [G5-003](./G5_domain_deep_dive.md#g5-003) | subset view |
| G11-004 | Body: BCM consolidation, I/O abstraction and load control | [G5-005](./G5_domain_deep_dive.md#g5-005) | subset view |
| G11-005 | Body: access/security vs safety and power-state timing | [G5-006](./G5_domain_deep_dive.md#g5-006) | subset view |
| G11-006 | Body: variant explosion across trims and personalization data | [G5-007](./G5_domain_deep_dive.md#g5-007) | subset view |
| G11-007 | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | [G5-009](./G5_domain_deep_dive.md#g5-009) | subset view |
| G11-008 | Powertrain: ASIL-C/D torque monitoring and OBD interplay | [G5-010](./G5_domain_deep_dive.md#g5-010) | subset view |

## Anchored record stubs

<a id="g11-001" name="g11-001"></a>
### G11-001 — Middleware: signal↔service gateway correctness and timing

- **Domain:** Middleware
- **Canonical source:** [G5-001](./G5_domain_deep_dive.md#g5-001)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-002" name="g11-002"></a>
### G11-002 — Middleware: time synchronisation and deterministic communication

- **Domain:** Middleware
- **Canonical source:** [G5-002](./G5_domain_deep_dive.md#g5-002)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-003" name="g11-003"></a>
### G11-003 — Middleware: service versioning and mixed-version fleet coexistence

- **Domain:** Middleware
- **Canonical source:** [G5-003](./G5_domain_deep_dive.md#g5-003)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-004" name="g11-004"></a>
### G11-004 — Body: BCM consolidation, I/O abstraction and load control

- **Domain:** Body
- **Canonical source:** [G5-005](./G5_domain_deep_dive.md#g5-005)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-005" name="g11-005"></a>
### G11-005 — Body: access/security vs safety and power-state timing

- **Domain:** Body
- **Canonical source:** [G5-006](./G5_domain_deep_dive.md#g5-006)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-006" name="g11-006"></a>
### G11-006 — Body: variant explosion across trims and personalization data

- **Domain:** Body (cross-domain)
- **Canonical source:** [G5-007](./G5_domain_deep_dive.md#g5-007)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-007" name="g11-007"></a>
### G11-007 — Powertrain: EMS/TCM/aftertreatment coordination and the torque path

- **Domain:** Powertrain
- **Canonical source:** [G5-009](./G5_domain_deep_dive.md#g5-009)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g11-008" name="g11-008"></a>
### G11-008 — Powertrain: ASIL-C/D torque monitoring and OBD interplay

- **Domain:** Powertrain
- **Canonical source:** [G5-010](./G5_domain_deep_dive.md#g5-010)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

## See also

- [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) — index listing these IDs title-only.
- [G5_domain_deep_dive.md](./G5_domain_deep_dive.md) — canonical standalone records for this view.
- [G6_cdi_bootloader.md](./G6_cdi_bootloader.md)
- [G7_asil_mixed_criticality.md](./G7_asil_mixed_criticality.md)
- [G9_domain_views.md](./G9_domain_views.md)
- [G10_domain_views.md](./G10_domain_views.md)
