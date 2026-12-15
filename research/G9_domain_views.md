---
id: G9_domain_views
title: "G9 — Domain Views: Body and Powertrain (View of G5)"
type: report
summary: Materialized subset view mapping G9-001 to G9-006 in KNOWLEDGE_INDEX to canonical G5 body and powertrain records.
layer: swc-application
tags: [domain/body-comfort, domain/powertrain, autosar/classic, documentation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---

# G9 — Domain Views: Body and Powertrain (View of G5)

This file is a materialized view/mapping of the G9 IDs listed title-only in [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) to their canonical standalone records. It claims no separate evidence set for restated IDs: canonical evidence lives in the linked file, and readers should follow the canonical link for the full record.

This is one of three overlapping subset views of G5 (alongside G10 and G11 in this folder). G9-001 to G9-004 are the Body view, restating G5-005 to G5-008, and G9-005 to G9-006 are the Powertrain view, restating G5-009 to G5-010. Overlap with G10 and G11 is intentional: the same canonical G5 record may appear in more than one view. KNOWLEDGE_INDEX titles are reproduced verbatim here; where the wording differs from the canonical heading, the canonical heading controls the evidence.

## Mapping table

| ID | KNOWLEDGE_INDEX title | Canonical record | Relationship |
|---|---|---|---|
| G9-001 | Body controller BCM consolidation, I/O abstraction and load control | [G5-005](./G5_domain_deep_dive.md#g5-005) | subset view |
| G9-002 | Body: access/security vs safety and power-state timing | [G5-006](./G5_domain_deep_dive.md#g5-006) | subset view |
| G9-003 | Body: variant explosion across trims and personalization data | [G5-007](./G5_domain_deep_dive.md#g5-007) | subset view |
| G9-004 | Body: cross-domain lesson - the quiet domain that stalls the vehicle | [G5-008](./G5_domain_deep_dive.md#g5-008) | subset view |
| G9-005 | Powertrain: EMS/TCM/aftertreatment coordination and the torque path | [G5-009](./G5_domain_deep_dive.md#g5-009) | subset view |
| G9-006 | Powertrain: ASIL-C/D torque monitoring and OBD interplay | [G5-010](./G5_domain_deep_dive.md#g5-010) | subset view |

## Anchored record stubs

<a id="g9-001" name="g9-001"></a>
### G9-001 — Body controller BCM consolidation, I/O abstraction and load control

- **Domain:** Body
- **Canonical source:** [G5-005](./G5_domain_deep_dive.md#g5-005)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g9-002" name="g9-002"></a>
### G9-002 — Body: access/security vs safety and power-state timing

- **Domain:** Body
- **Canonical source:** [G5-006](./G5_domain_deep_dive.md#g5-006)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g9-003" name="g9-003"></a>
### G9-003 — Body: variant explosion across trims and personalization data

- **Domain:** Body (cross-domain)
- **Canonical source:** [G5-007](./G5_domain_deep_dive.md#g5-007)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g9-004" name="g9-004"></a>
### G9-004 — Body: cross-domain lesson - the quiet domain that stalls the vehicle

- **Domain:** Body (cross-domain)
- **Canonical source:** [G5-008](./G5_domain_deep_dive.md#g5-008)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g9-005" name="g9-005"></a>
### G9-005 — Powertrain: EMS/TCM/aftertreatment coordination and the torque path

- **Domain:** Powertrain
- **Canonical source:** [G5-009](./G5_domain_deep_dive.md#g5-009)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

<a id="g9-006" name="g9-006"></a>
### G9-006 — Powertrain: ASIL-C/D torque monitoring and OBD interplay

- **Domain:** Powertrain
- **Canonical source:** [G5-010](./G5_domain_deep_dive.md#g5-010)
- **Relationship:** subset view; no separate evidence set is claimed for this view ID — canonical evidence lives in the linked record.

## See also

- [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) — index listing these IDs title-only.
- [G5_domain_deep_dive.md](./G5_domain_deep_dive.md) — canonical standalone records for this view.
- [G6_cdi_bootloader.md](./G6_cdi_bootloader.md)
- [G7_asil_mixed_criticality.md](./G7_asil_mixed_criticality.md)
- [G10_domain_views.md](./G10_domain_views.md)
- [G11_domain_views.md](./G11_domain_views.md)
