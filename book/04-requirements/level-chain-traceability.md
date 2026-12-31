# Level-Chain Traceability Hub

This hub connects the [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) to the canonical worked chains. Each chain document decomposes one feature or domain across **DOM** (domain need), **SYS.1** (OEM vehicle/system requirement), **SYS.2** (ECU/system allocation), **HWE** (hardware requirement), **SWE.1** (software requirement), **SWE.2** (software architecture), **SWE.3** (module design contract), and **SWE.4** (code-level MISRA C:2025 implementation), grouped into the nine mandatory categories: Domain, Functional/Algorithmic, Non-Functional, Interface, Safety, Hardware, System-Level, Software-Level, and Security.

For the complete list of 35 chain documents, see the [Level-Chain Index](../06-design/level-chain-index.md).

## Canonical worked chains

| Feature / exemplar | Safety baseline | Vehicle-to-code chain entry points | Requirement / scenario anchors |
|---|---|---|---|
| Electric Parking Brake (reference exemplar) | ASIL D (illustrative HARA) | [EPB chain](../05-scenarios/chains/EPB_electric-parking-brake.md), [chassis domain chain](../02-domains/chassis/level-chain.md) | `StR-CHASSIS-*`, `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-SYS-001..008`, `SCN-CHASSIS-*` |
| Walk-away locking | QM (illustrative) | [spec 001 chain](../../specs/001-walk-away-locking/level-chain.md), [door control chain](../02-domains/body/09-level-chains/door-control.md), [access & security chain](../02-domains/body/09-level-chains/access-and-security.md), [door-and-access deep dive](../02-domains/body/deep-dives/chains/door-and-access.md), [BCM chain](../../ecus/bcm/level-chain.md), [door module chain](../../ecus/door-module/level-chain.md) | `REQ-BODY-DOOR-014`, `StR-BODY-ACCESS-003`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `REQ-DDM-LOCK-011..013` |
| Automatic low-beam control | ASIL B / QM (illustrative) | [spec 002 chain](../../specs/002-auto-light-control/level-chain.md), [exterior lighting chain](../02-domains/body/09-level-chains/exterior-lighting.md), [exterior lighting deep dive](../02-domains/body/deep-dives/chains/exterior-lighting.md), [BCM chain](../../ecus/bcm/level-chain.md), [lighting driver chain](../../ecus/lighting-driver/level-chain.md) | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `REQ-BCM-LIGHT-001..009`, `REQ-LIGHT-BEAM-001..011` |
| Window anti-pinch | ASIL B (illustrative) | [spec 003 chain](../../specs/003-anti-pinch-window/level-chain.md), [window control chain](../02-domains/body/09-level-chains/window-control.md), [door module chain](../../ecus/door-module/level-chain.md) | `REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`, `REQ-DDM-WIN-001..023` |
| Seat memory and comfort | ASIL A/B (illustrative) | [seat comfort chain](../02-domains/body/09-level-chains/seat-comfort.md), [seat deep dive](../02-domains/body/deep-dives/chains/seat-and-comfort.md), [seat module chain](../../ecus/seat-module/level-chain.md) | `REQ-BODY-SEAT-001..025`, `SCN-BODY-SEAT-001..020`, `REQ-SEAT-*` |

## Chain-to-verification handoff

Level-chain documents document the decomposition and design intent; formal verification evidence remains in the paired V-Model specs (`specs/NNN-feature/v-model/`) and the [requirements traceability matrix](traceability-matrix.md):

- **SYS.1 / SYS.2** -> `v-model/requirements.md` (`REQ-*`), `v-model/acceptance-plan.md` (`ATP-*` / `SCN-*`) and `v-model/hazard-analysis.md` (`HAZ-*`)
- **HWE / SYS.2 allocation** -> ECU `architecture.md` and `working-concept.md` under `ecus/<ecu>/`
- **SWE.1 / SWE.2** -> `v-model/system-design.md` (`SYS-*`), `v-model/architecture-design.md` (`ARCH-*`)
- **SWE.3 / SWE.4** -> `v-model/module-design.md` (`MOD-*`), `v-model/unit-test.md` (`UTP-*` / `UTS-*`) and [code-level safety patterns](../06-design/code-level-safety-patterns.md) (`PAT-SWE4-001..010`)

## Evidence discipline

All ASIL ratings, FTTI values, timing budgets, DTC numbers, WCET and RAM/flash limits not backed by a cited standard or public source are explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, timing analysis and calibration. Verified source claims and known cross-document calibration differences are recorded in [REALITY_CHECK_REPORT.md](../../docs/reality-check/REALITY_CHECK_REPORT.md) and [LEVEL_CHAIN_STANDARD_NOTES.md](../../docs/reality-check/LEVEL_CHAIN_STANDARD_NOTES.md).
