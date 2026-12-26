# Variant-to-Use-Case Coverage Matrix

**Layer:** `book/01b-vehicle-variants/`  
**Scope:** vehicle-level use cases `UC-VEH-001` to `UC-VEH-010`, their coverage by `VAR-CEV-001`, `VAR-PSUV-001`, and `VAR-CVAN-001`, and their trace into canonical body requirements, scenarios, and V-Model spec packages.  
**Status:** Draft baseline, 2026-12-26.  
**Related:** [Layer overview](README.md) - [Vehicle families](vehicle-families.md) - [Variant matrix](variant-matrix.md) - [Variant-to-ECU allocation](variant-to-ecu-allocation.md) - [Body scenarios overview](../02-domains/body/05-scenarios/README.md).

This page defines the `UC-VEH-NNN` use-case IDs used across the variant layer. They are **vehicle-level capability labels**, not new requirements and not replacements for canonical `REQ-BODY-*`, `SCN-BODY-*`, or V-Model `FR-*` / `REQ-*` IDs. Coverage states (**Included**, **Reduced**, **Optional**, **N/A**) are *(illustrative)* or *(assumption)* feature-content decisions for the three archetypes.

## 1. Use-Case Index

| Use Case ID | Vehicle-level use case | Canonical body requirements | Canonical body scenarios | Spec / V-Model package | Owning ECUs |
|---|---|---|---|---|---|
| `UC-VEH-001` | Walk-away locking and passive entry with mis-lock inhibition | `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`, `REQ-BODY-SYS-016` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-ACC-002` | [specs/001-walk-away-locking/spec.md](../../specs/001-walk-away-locking/spec.md) (`REQ-001..015`, `REQ-NF-001..006`, `REQ-IF-001..005`, `REQ-CN-001..004`) | `ECU-BODY-BCM`, `ECU-BODY-DDM`, `ECU-BODY-LWD` |
| `UC-VEH-002` | Automatic low-beam activation with sensor fault fallback and telltale | `REQ-BODY-EXT-011`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-012` | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-019` | [specs/002-auto-light-control/spec.md](../../specs/002-auto-light-control/spec.md) (`FR-001..012`, `REQ-001..013`) | `ECU-BODY-BCM`, `ECU-BODY-LIGHT`, `ECU-BODY-HLD`, `ECU-BODY-RLS` |
| `UC-VEH-003` | One-touch window close with anti-pinch, global close and child lock | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `REQ-BODY-WIN-005` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` | [specs/003-anti-pinch-window/spec.md](../../specs/003-anti-pinch-window/spec.md) (`FR-001..015`, `REQ-001..015`) | `ECU-BODY-DDM`, `ECU-BODY-LWD`, `ECU-BODY-BCM` |
| `UC-VEH-004` | Central and remote locking, soft close, power sliding door and child lock-out | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-011`, `REQ-BODY-DOOR-031` | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-005`, `SCN-BODY-DOOR-007`, `SCN-BODY-DOOR-026` | Body function baseline: [door-control.md](../02-domains/body/03-functions/door-control.md) | `ECU-BODY-BCM`, `ECU-BODY-DDM`, `ECU-BODY-LWD` |
| `UC-VEH-005` | Automatic climate, defrost/demist and authenticated remote preconditioning | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-010`, `REQ-BODY-SYS-019` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` | Body function baseline: [climate-control.md](../02-domains/body/03-functions/climate-control.md) | `ECU-BODY-BCM`, `ECU-ZONE-ZCU`, `ECU-BODY-HVAC`, `ECU-PTW-VCU` |
| `UC-VEH-006` | Rain-sensing wiping, washer cycle and winter park | `REQ-BODY-WIP-001`, `REQ-BODY-WIP-010` | `SCN-BODY-WIP-001`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003`, `SCN-BODY-WIP-005` | Body function baseline: [wiper-and-washer.md](../02-domains/body/03-functions/wiper-and-washer.md) | `ECU-BODY-BCM`, `ECU-BODY-RLS` |
| `UC-VEH-007` | Seat adjustment, memory recall, heating and occupant detection interface | `REQ-BODY-SEAT-001`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-011` | `SCN-BODY-SEAT-001`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-004` | Body function baseline: [seat-comfort.md](../02-domains/body/03-functions/seat-comfort.md) | `ECU-BODY-SEAT`, `ECU-BODY-BCM` |
| `UC-VEH-008` | Mirror adjustment, auto-fold, heat, memory and reverse tilt | `REQ-BODY-MIR-001`, `REQ-BODY-MIR-010` | `SCN-BODY-MIR-001`, `SCN-BODY-MIR-002`, `SCN-BODY-MIR-005` | Body function baseline: [mirror-control.md](../02-domains/body/03-functions/mirror-control.md) | `ECU-BODY-DDM`, `ECU-BODY-BCM` |
| `UC-VEH-009` | Secure diagnostics, variant coding and OTA update with rollback | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | `SCN-BODY-DOOR-034`, `SCN-BODY-EXT-023`, `SCN-BODY-INT-003` | Platform baseline: [diagnostics/UDS services](../03-platform/diagnostics/uds-services.md), [OTA lifecycle](../03-platform/ota/update-lifecycle.md) | `ECU-BODY-BCM`, `ECU-ZONE-ZCU`, `ECU-IVI-CDC` |
| `UC-VEH-010` | Parked energy budget, sleep/wake coordination and interior courtesy lighting | `REQ-BODY-SYS-006`, `REQ-BODY-INT-001`, `REQ-BODY-INT-010` | `SCN-BODY-INT-002`, `SCN-BODY-INT-004`, `SCN-BODY-INT-005` | Body function baseline: [interior-lighting.md](../02-domains/body/03-functions/interior-lighting.md), [power modes](../01-vehicle-ee-architecture/power-modes.md) | `ECU-BODY-BCM`, `ECU-ZONE-ZCU`, `ECU-BODY-DDM` |

## 2. Variant Coverage Matrix

Coverage states are feature-content decisions *(assumption)*; the regulatory and safety constraints in the canonical requirements still apply wherever a feature is fitted. `N/A` means the function is not present in that archetype's baseline, not that its canonical requirement is waived globally.

| Use Case ID | Use Case Short Name | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Coverage Notes *(illustrative / assumption)* |
|---|---|---|---|---|---|
| `UC-VEH-001` | Walk-away locking and passive entry | Included | Included | Reduced | Van fleet use favours authenticated remote locking; UWB phone-as-key optional *(assumption)* |
| `UC-VEH-002` | Automatic low-beam and telltales | Included | Included | Included | ADB/matrix beam on `VAR-PSUV-001` only; all variants keep manual fallback per `SCN-BODY-EXT-012` |
| `UC-VEH-003` | Anti-pinch window and global close | Included | Included | Reduced | Cargo van body styles may omit rear powered windows *(assumption)* |
| `UC-VEH-004` | Central locking, soft close, sliding door | Reduced | Included | Reduced | Soft close and power sliding door concentrated in `VAR-PSUV-001` |
| `UC-VEH-005` | Climate and remote preconditioning | Reduced | Included | Reduced | Single-zone cab HVAC in CEV/CVAN; multi-zone and remote preconditioning in PSUV |
| `UC-VEH-006` | Rain-sensing wiper and washer | Included | Included | Included | Heated washer jets and service position on PSUV/CVAN *(assumption)* |
| `UC-VEH-007` | Seat comfort and memory | Reduced | Included | Reduced | Memory and ventilation on PSUV; manual or heated-only on CEV/CVAN |
| `UC-VEH-008` | Mirror adjust, fold, memory | Reduced | Included | Reduced | Auto-fold and reverse kerb tilt on PSUV; manual fold on CEV/CVAN |
| `UC-VEH-009` | Diagnostics, coding and OTA | Included | Included | Included | All variants require UNECE R155 / R156 controls; service-port isolation emphasized on CVAN |
| `UC-VEH-010` | Sleep/wake and courtesy lighting | Included | Included | Included | Ethernet TC10 sleep in PSUV; linear/LIN sleep in CEV/CVAN *(illustrative)* |

## 3. Use-Case Coverage Flow

**Figure - From vehicle variants through `UC-VEH-*` to canonical verification.** Every use-case box cites canonical IDs owned elsewhere in the handbook; the three V-Model packages receive direct edges from the canonical requirement layer.

```mermaid
flowchart LR
    V1["VAR-CEV-001 - compact EV"]
    V2["VAR-PSUV-001 - premium SUV"]
    V3["VAR-CVAN-001 - commercial van"]

    U1["UC-VEH-001 - walk-away locking"]
    U2["UC-VEH-002 - auto low beam"]
    U3["UC-VEH-003 - anti-pinch window"]
    U4["UC-VEH-004 to UC-VEH-010 - body and platform use cases"]

    V1 --> U1
    V1 --> U2
    V1 --> U3
    V1 --> U4
    V2 --> U1
    V2 --> U2
    V2 --> U3
    V2 --> U4
    V3 --> U1
    V3 --> U2
    V3 --> U3
    V3 --> U4

    R1["REQ-BODY-DOOR-014 and REQ-BODY-ACC-001"]
    R2["REQ-BODY-EXT-011 and REQ-BODY-SYS-002"]
    R3["REQ-BODY-WIN-001 and REQ-BODY-WIN-002"]
    R4["REQ-BODY-SYS-006 and REQ-BODY-SYS-012"]

    U1 --> R1
    U2 --> R2
    U3 --> R3
    U4 --> R4

    S1["SCN-BODY-DOOR-021 and SCN-BODY-DOOR-022"]
    S2["SCN-BODY-EXT-012"]
    S3["SCN-BODY-WIN-002"]
    S4["SCN-BODY-INT-004"]

    R1 --> S1
    R2 --> S2
    R3 --> S3
    R4 --> S4

    P1["specs/001 - walk-away locking"]
    P2["specs/002 - auto light control"]
    P3["specs/003 - anti-pinch window"]

    S1 --> P1
    S2 --> P2
    S3 --> P3
    S4 --> P1
```

## 4. Traceability Rules

- `UC-VEH-NNN` is a coverage index only. Any change to a requirement or scenario must be made on the owning body function page, the [requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md), or the owning spec package, then reflected here.
- Feature-level specs keep their own V-Model IDs (`REQ-001`, `REQ-NF-001`, `REQ-IF-001`, `REQ-CN-001`, `FR-*`); this page links to them without renumbering them.
- For `UC-VEH-001`, the mandatory walk-away locking chain is `StR-BODY-ACCESS-003` -> `REQ-BODY-DOOR-014` -> `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022` -> [specs/001](../../specs/001-walk-away-locking/spec.md) `FR-002` (`REQ-002`) and `FR-003` (`REQ-003`), as recorded in the V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
- For `UC-VEH-002`, `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012` feed [specs/002](../../specs/002-auto-light-control/spec.md) `FR-001` (`REQ-001`) and `FR-004` (`REQ-005`).
- For `UC-VEH-003`, `REQ-BODY-WIN-001` / `REQ-BODY-WIN-002` and `SCN-BODY-WIN-001` / `SCN-BODY-WIN-002` feed [specs/003](../../specs/003-anti-pinch-window/spec.md) `FR-001`..`FR-005`; the 100 N force limit is a regulatory test target under FMVSS No. 118 and UN R21 (see [Source Register T3](../../docs/reality-check/SOURCES.md)).

## 5. Open Questions

- Which optional use cases in `VAR-CVAN-001` become mandatory when a specific cargo body style or market is chosen?
- Should `UC-VEH-009` be split into separate diagnostic, coding, and OTA use cases for UI filtering?
- How are use-case coverage decisions versioned and linked to variant coding data (`REQ-BODY-SYS-029`) across an OTA campaign?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| The three V-Model feature packages trace to canonical body requirements and scenarios rather than defining standalone vehicle features | [specs/001-walk-away-locking/spec.md](../../specs/001-walk-away-locking/spec.md), [specs/002-auto-light-control/spec.md](../../specs/002-auto-light-control/spec.md), [specs/003-anti-pinch-window/spec.md](../../specs/003-anti-pinch-window/spec.md) | local canonical artifacts; verified links |
| Variant feature content and coding must be managed through an authorized software-update process | [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO 24089:2023 - Software update engineering](https://www.iso.org/standard/77796.html) | accessed 2026-12-25; normative; coverage labels themselves are *(assumption)* |
| Automatic low-beam and powered-window behavior are subject to market regulations across vehicle classes | [UNECE 1958 Agreement - Regulations 41-60 including UN R48](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60), [49 CFR 571.108 / FMVSS No. 108](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108) | accessed 2026-12-25; normative; applicability by vehicle class must be confirmed per market |

## References

1. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
2. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
3. [UNECE 1958 Agreement - Regulations 41-60 including UN R48](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60) - accessed 2026-12-25.
4. [49 CFR 571.108 / FMVSS No. 108 - Lamps, reflective devices, and associated equipment](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108) - accessed 2026-12-25.
