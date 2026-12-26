# Vehicle Variants Layer

**Layer:** `book/01b-vehicle-variants/`  
**Purpose:** bind concrete vehicle variants to E/E architecture archetypes, domains, features, use cases, ECUs, network segments, and safety targets.  
**Status:** Draft baseline, 2026-12-26.  
**Governance:** [ADR-006 - Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), [ADR-001 - Domain-Based Repository Taxonomy](../../adr/ADR-001-domain-based-repository-taxonomy.md), [ADR-002 - Separate Requirements, Scenarios and Design Artifacts](../../adr/ADR-002-separate-requirements-scenarios-and-design-artifacts.md), Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

This layer is an **additive navigation and allocation view**. It does not redefine domain requirements, scenarios, ECU contracts, or V-Model feature packages. All canonical IDs remain owned by their original pages; this layer only references them and adds two ID families of its own:

- `VAR-<CLASS>-NNN` - vehicle variant identifiers defined in [vehicle-families.md](vehicle-families.md) and used consistently in [variant-matrix.md](variant-matrix.md), [variant-to-use-case-matrix.md](variant-to-use-case-matrix.md), and [variant-to-ecu-allocation.md](variant-to-ecu-allocation.md).
- `UC-VEH-NNN` - vehicle-level use-case identifiers defined in [variant-to-use-case-matrix.md](variant-to-use-case-matrix.md).

The three variants below are **illustrative engineering archetypes**, not representations of a specific OEM model, trim level, or production BOM. All variant-specific ECU counts, baud rates, timing budgets, and ASIL targets are *(illustrative)* or *(assumption)* until an OEM HARA, TARA, and bus-load measurement exist, as anticipated in [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md).

| Variant ID | Archetype | Platform / architecture anchor | Primary purpose of the archetype |
|---|---|---|---|
| `VAR-CEV-001` | Compact EV | Entry zonal posture with central HPC, front/rear zone gateways and BCM body logic master; CAN FD and LIN edge *(assumption)* | Cost- and efficiency-sensitive high-volume electric passenger car |
| `VAR-PSUV-001` | Premium SUV | High-integration zonal plus HPC with redundant automotive Ethernet, TSN, SOME/IP, and domain controllers *(assumption)* | Feature-rich flagship with high compute and extensive body convenience content |
| `VAR-CVAN-001` | Commercial van | Domain-centralized with central gateway, CAN FD and LIN heavy, optional single zone node; serviceability emphasis *(assumption)* | Fleet duty cycle, payload, uptime, and parked-energy constraints |

## 1. Repository Map

### 1.1 Pages in this layer

| Page | Question answered | Key artifacts |
|---|---|---|
| [vehicle-families.md](vehicle-families.md) | What distinguishes the three vehicle families and their platform architectures? | Family definitions, platform differences, sourced production anchors, Mermaid family comparison |
| [variant-matrix.md](variant-matrix.md) | Which domain, feature, requirement, scenario, ECU, network, and safety target applies to each variant? | 11-column variant x domain x feature x ECU x network x safety matrix, Mermaid decomposition |
| [variant-to-use-case-matrix.md](variant-to-use-case-matrix.md) | Which `UC-VEH-*` use cases are covered by which variant, and how do they trace into canonical requirements and spec packages? | `UC-VEH-001..010`, coverage matrix, Mermaid use-case coverage flow |
| [variant-to-ecu-allocation.md](variant-to-ecu-allocation.md) | How are all 12 ECUs allocated across variants, and which role (HPC, zonal, gateway, domain, small ECU) does each play? | 12-ECU allocation matrix, role taxonomy, Mermaid variant-to-ECU block view |

### 1.2 Adjacent layers

| Layer | Relative link | Relationship to variants |
|---|---|---|
| Vehicle E/E architecture | [book/01-vehicle-ee-architecture/](../01-vehicle-ee-architecture/README.md) | Supplies the domain-vs-zonal, central-HPC, gateway/network, and power-mode vocabulary used by every family |
| Domains | [book/02-domains/](../02-domains/) , [Body domain](../../book/02-domains/body/README.md) | Owns `REQ-BODY-*`, `SCN-BODY-*`, `StR-BODY-*`, function pages, and domain traceability |
| ECUs and SWCs | [ecus/](../../ecus/README.md) | Owns `ECU-*`, `SWC-*`, ECU architecture, working concepts, and SWC requirements |
| Networks | [book/03b-networks/](../03b-networks/) | Consumes variant topology, gateway routing, signal/service maps, timing budgets, and security zones |
| Visual explorer | [ui/](../../ui/) | Read-only browser view generated from committed Markdown and JSON |
| V-Model features | [specs/](../../specs/README.md) | Owns [001 walk-away locking](../../specs/001-walk-away-locking/spec.md), [002 auto light control](../../specs/002-auto-light-control/spec.md), [003 anti-pinch window](../../specs/003-anti-pinch-window/spec.md) |
| Requirements decomposition | [docs/REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Defines DOM, SYS.1, SYS.2, HWE, SWE.1-SWE.4, and the level-chain contract |

### 1.3 Companion pages in this layer

The following pages in the same directory are maintained by companion authors and should be read alongside the four core pages above for the full layer map:

| Page | Scope |
|---|---|
| [variant-requirements.md](variant-requirements.md) | Variant-level `DOM` and `SYS.1` requirements (`REQ-VAR-*`) traced to canonical `REQ-BODY-*` records |
| [variants/README.md](variants/README.md) | Variant catalogue index for `VAR-CEV-001`, `VAR-PSUV-001`, and `VAR-CVAN-001` |
| [variants/compact-ev.md](variants/compact-ev.md) | Detailed `VAR-CEV-001` variant page with its topology and allocation |

## 2. Variant Decomposition Flowchart

**Figure - From vehicle variant to verification.** Each variant selects an architecture archetype and a feature content set; feature content maps to canonical domain requirements and scenarios, ECU/SWC allocations, network segments, and safety targets. The diagram uses illustrative labels and canonical IDs only.

```mermaid
flowchart TD
    VAR["Variant family - illustrative archetypes"]
    VAR --> CEV["VAR-CEV-001 - Compact EV"]
    VAR --> PSUV["VAR-PSUV-001 - Premium SUV"]
    VAR --> CVAN["VAR-CVAN-001 - Commercial van"]

    CEV --> CEV_ARCH["Entry zonal gateways plus BCM CAN FD and LIN"]
    PSUV --> PSUV_ARCH["High-integration HPC plus zones and Ethernet TSN"]
    CVAN --> CVAN_ARCH["Domain-centralized gateway with CAN FD and LIN"]

    CEV_ARCH --> FEAT["Feature content sets - UC-VEH-001 to UC-VEH-010"]
    PSUV_ARCH --> FEAT
    CVAN_ARCH --> FEAT

    FEAT --> REQ["Canonical body requirements - REQ-BODY-SYS and REQ-BODY-FUNC"]
    FEAT --> SCN["Canonical body scenarios - SCN-BODY-FUNC"]
    FEAT --> SPEC["V-Model feature packages - specs 001 002 003"]

    REQ --> ECU["ECU and SWC allocation - 12 ECUs incl. 4 small ECUs"]
    SCN --> ECU
    SPEC --> ECU

    ECU --> NET["Network segments - CAN FD LIN Ethernet FlexRay"]
    ECU --> SAF["Safety and security targets - ISO 26262 and ISO/SAE 21434"]
    NET --> VER["Verification - scenario tests and V-Model acceptance"]
    SAF --> VER
```

## 3. Navigation Paths

1. **Start from a vehicle:** [vehicle-families.md](vehicle-families.md) picks the archetype, then [variant-matrix.md](variant-matrix.md) shows the domain-by-domain allocation.
2. **Start from a use case:** [variant-to-use-case-matrix.md](variant-to-use-case-matrix.md) maps `UC-VEH-*` to variants, canonical `REQ-BODY-*` / `SCN-BODY-*` IDs, and [specs/001-walk-away-locking/spec.md](../../specs/001-walk-away-locking/spec.md), [specs/002-auto-light-control/spec.md](../../specs/002-auto-light-control/spec.md), [specs/003-anti-pinch-window/spec.md](../../specs/003-anti-pinch-window/spec.md).
3. **Start from an ECU:** [variant-to-ecu-allocation.md](variant-to-ecu-allocation.md) maps each of the 12 ECUs to variants and roles, then follows the link into [ecus/README.md](../../ecus/README.md).
4. **Follow into networks:** the network column of [variant-matrix.md](variant-matrix.md) and the segment column of [variant-to-ecu-allocation.md](variant-to-ecu-allocation.md) are the input to [book/03b-networks/](../03b-networks/).

## 4. Traceability and Authoring Rules

- `REQ-BODY-*` and `SCN-BODY-*` definitions stay in [book/02-domains/body/04-requirements/requirements-catalogue.md](../02-domains/body/04-requirements/requirements-catalogue.md) and the function pages under [book/02-domains/body/03-functions/](../02-domains/body/03-functions/). Variant pages cite them without redefining them.
- `ECU-*` and `SWC-*` definitions stay under [ecus/](../../ecus/README.md). The four additional small-ECU packages (`headlamp-driver`, `hvac-panel`, `rain-light-sensor`, `latch-window-driver`) are linked by folder path here so that their own packages remain authoritative for ECU IDs.
- Variant-specific numbers (ECU counts, network rates, timing, ASIL) are labelled *(illustrative)* or *(assumption)* and must not be read as an OEM type approval or HARA result. ISO 26262 assigns ASIL from a vehicle-specific HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html)) **(normative)**.
- All Mermaid blocks are ASCII-only and GitHub-renderable, in line with [ADR-005](../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and the Playbook Mermaid rules (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

## 5. Open Questions

- Which body functions migrate from LIN to 10BASE-T1S at the rim in each family, and what is the measured harness and quiescent-current delta?
- How do per-variant ASN.1 / SOME/IP service sets and variant coding parameters stay synchronized with `REQ-BODY-SYS-029` and `REQ-BODY-SYS-030`?
- What OEM-specific HARA and TARA results would replace the illustrative ASIL and security zones in this layer?
- How are commercial-van uptime and fleet-diagnostic requirements mapped to UNECE R155 / R156 evidence without duplicating passenger-car assumptions?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Industry architectures coexist across distributed, domain-based, and zonal/central-HPC patterns, so a variant layer must not assume a single topology | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/), [McKinsey - Next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-25; vendor position paper and analyst forecast; McKinsey 2030 shares are forecasts, not measurements |
| ASIL is allocated by a vehicle-specific hazard analysis and risk assessment, not by architecture archetype alone | [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html), [ISO 26262-1:2018 - Vocabulary](https://www.iso.org/standard/68383.html) | accessed 2026-12-25; normative; all ASIL values in this layer are therefore marked *(illustrative)* |
| Cybersecurity and software-update obligations are vehicle-type management-system requirements relevant to every variant | [UNECE R155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | accessed 2026-12-25; normative; variant-specific TARA is not published here |

## References

1. [ADR-006 - Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - local, 2026-12-26.
2. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
3. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
4. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
5. [ISO 26262-3:2018 - Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
6. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
7. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
