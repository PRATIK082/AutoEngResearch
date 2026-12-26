# Vehicle Variant Catalogue

**Layer:** `book/01b-vehicle-variants/variants/`  
**Scope:** concrete vehicle variants that bind canonical body, ADAS, powertrain, platform, network and ECU artefacts into vehicle-level configurations.  
**Status:** Draft working baseline, 2026-12-26.  
**Governing decision:** [ADR-006 - Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md).

> **Evidence convention:** **normative** = published standard or regulation; **vendor** = OEM or supplier claim; **illustrative** = example value not backed by a measurement; **assumption** = engineering estimate. All timing, ASIL, bus-load and hardware figures in this layer are *(illustrative)* or *(assumption)* and pending OEM-specific HARA, TARA and vehicle measurements. No variant page invents or renumbers canonical IDs from `book/`, `ecus/` or `specs/`.

## 1. Variant Index

| Variant ID | Page | Vehicle class | E/E posture | Body feature tier | Primary network backbone |
|---|---|---|---|---|---|
| `VAR-CEV-001` | [compact-ev.md](compact-ev.md) | Compact battery-electric passenger car | Zonal with one central HPC and front/rear zone gateways *(assumption)* | Core body set plus three approved feature packages | 100BASE-T1 / 1000BASE-T1 Ethernet backbone with CAN FD and LIN edge *(assumption)* |
| `VAR-PSUV-001` | [premium-suv.md](premium-suv.md) | Premium SUV | Higher-integration HPC plus front/rear zone controllers and domain controllers *(assumption)* | Extended comfort, multi-zone climate, memory seats, ambient lighting, digital key | Gigabit Ethernet backbone with TSN and SOME/IP; CAN FD and LIN edge *(assumption)* |
| `VAR-CVAN-001` | [commercial-van.md](commercial-van.md) | Light commercial van / fleet platform | Domain-centralized with central gateway, CAN FD and LIN heavy; optional single zone node *(assumption)* | Simplified, durability-oriented body set | CAN FD and LIN with a diagnostic Ethernet link to the central gateway *(assumption)* |

## 2. Context Flow

```mermaid
flowchart LR
    subgraph VAR["Variant catalogue"]
        CEV["VAR-CEV-001 - compact EV"]
        PSUV["VAR-PSUV-001 - premium SUV"]
        CVAN["VAR-CVAN-001 - commercial van"]
    end
    subgraph ARCH["Shared architecture and platform"]
        EEA["Vehicle E/E architecture"]
        BODY["Body domain"]
        PLAT["Platform OTA and diagnostics"]
    end
    subgraph TRACE["Canonical traceability"]
        NEED["StR-BODY needs"]
        REQ["REQ-BODY and SCN-BODY"]
        SPEC["specs 001 002 003"]
        ECU["ECU and SWC catalogue"]
    end
    CEV --> EEA
    PSUV --> EEA
    CVAN --> EEA
    EEA --> BODY
    BODY --> NEED
    NEED --> REQ
    REQ --> SPEC
    REQ --> ECU
    BODY --> PLAT
```

## 3. Shared Layer Documentation

| Concern | Shared page |
|---|---|
| Domain-versus-zonal partition | [domain-vs-zonal.md](../../01-vehicle-ee-architecture/domain-vs-zonal.md) |
| Central HPC and mixed criticality | [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) |
| Gateways, buses, routing and segmentation | [gateways-and-networks.md](../../01-vehicle-ee-architecture/gateways-and-networks.md) |
| Power modes, sleep/wake and quiescent current | [power-modes.md](../../01-vehicle-ee-architecture/power-modes.md) |
| Body scope and ECU/component map | [body README](../../02-domains/body/README.md), [body ECUs and components](../../02-domains/body/02-ecus-and-components.md) |
| Body stakeholder needs and requirements | [stakeholder-needs.md](../../02-domains/body/04-requirements/stakeholder-needs.md), [requirements-catalogue.md](../../02-domains/body/04-requirements/requirements-catalogue.md) |
| Body scenarios | [body scenarios](../../02-domains/body/05-scenarios/README.md) |
| Diagnostics and OTA | [UDS services](../../03-platform/diagnostics/uds-services.md), [OTA platform](../../03-platform/ota/README.md) |
| Feature specifications | [specs index](../../../specs/README.md), [001 walk-away locking](../../../specs/001-walk-away-locking/spec.md), [002 auto light control](../../../specs/002-auto-light-control/spec.md), [003 anti-pinch window](../../../specs/003-anti-pinch-window/spec.md) |
| ECU packages | [BCM](../../../ecus/bcm/README.md), [door module](../../../ecus/door-module/README.md), [lighting driver](../../../ecus/lighting-driver/README.md), [seat module](../../../ecus/seat-module/README.md), [zone controller](../../../ecus/zone-controller/README.md), [ADAS DC](../../../ecus/adas-domain-controller/README.md), [VCU](../../../ecus/vehicle-control-unit/README.md) |

## 4. Cross-Variant Feature Allocation

Canonical requirement and scenario IDs remain single-sourced in the body domain; a variant selects, configures or omits them. Configuration integrity follows `REQ-BODY-SYS-029` and `SCN-BODY-SYS-029` *(assumption: variant coding is present on all three variants)*.

| Capability | Canonical source | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` |
|---|---|---|---|---|
| Walk-away locking | `StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | Standard, [spec 001](../../../specs/001-walk-away-locking/spec.md) | Standard with UWB digital key extension `REQ-BODY-ACC-002` | Optional; mechanical key fallback `REQ-BODY-DOOR-024` prominent |
| Auto low beam | `StR-BODY-EXT-001`, `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` | Standard, [spec 002](../../../specs/002-auto-light-control/spec.md) | Standard with adaptive high beam `REQ-BODY-EXT-018` | Standard; robustness and lamp-out telltale emphasis `REQ-BODY-EXT-022` |
| Power window anti-pinch | `StR-BODY-WIN-001`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002` | Standard front and rear, [spec 003](../../../specs/003-anti-pinch-window/spec.md) | Standard plus global close and comfort ventilation `REQ-BODY-WIN-003`, `REQ-BODY-WIN-004` | Front only *(assumption)*; rear cargo glazing fixed or manual |
| Seat comfort | `StR-BODY-SEAT-001`..`StR-BODY-SEAT-005` | Manual or basic heated driver seat *(assumption)* | Memory, heating, ventilation, massage `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-008` | Durable manual seats; heating optional in cold-climate fleet spec *(assumption)* |
| Climate control | `StR-BODY-CLI-001`..`StR-BODY-CLI-005` | Single-zone automatic | Multi-zone automatic with rear zone `REQ-BODY-CLI-003` | Manual or basic automatic with defrost priority `REQ-BODY-CLI-004` |
| Interior and ambient lighting | `StR-BODY-EXT-003`, `REQ-BODY-INT-001`..`REQ-BODY-INT-010` | Courtesy and reading lamps | Ambient colour and theatre fade `REQ-BODY-INT-002`, `REQ-BODY-INT-005` | Cabin utility and cargo lighting *(assumption)*; minimal ambient |
| Door and closure | `StR-BODY-DOOR-001`..`StR-BODY-DOOR-005` | Conventional latches | Soft-close and optional power sliding door `REQ-BODY-DOOR-004`..`REQ-BODY-DOOR-006` | Reinforced cargo door latches and ajar warning `REQ-BODY-DOOR-007` |
| Power and sleep | `StR-BODY-PWR-001`..`StR-BODY-PWR-005` | Partial networking and parked quiescence `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005` | Partial networking plus HPC wake coordination | Fleet parked-drain and low-voltage crank resilience `REQ-BODY-SYS-005`, `REQ-BODY-SYS-008` |
| Diagnostics and OTA | `StR-BODY-PWR-004`, `StR-BODY-PWR-005` | UDS plus staged OTA | UDS, DoIP, HPC-orchestrated OTA | UDS/DoIP workshop and fleet OTA campaign focus `REQ-BODY-SYS-012`, `REQ-BODY-SYS-030` |

## 5. How to Read a Variant Page

1. Start with the vehicle-level context diagram and topology summary.
2. Use the feature and ECU allocation diagram to identify which canonical `ECU-*`, `SWC-*`, `REQ-BODY-*` and `SCN-BODY-*` records are selected.
3. Read the variant use cases and the timing, ASIL and hardware assumption table; every number there is *(illustrative)* or *(assumption)* pending OEM HARA.
4. Follow the explicit traceability table back to `StR-BODY-*`, `REQ-BODY-*`, `SCN-BODY-*` and `specs/001`..`003`.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Production and in-development E/E architectures coexist as distributed, domain-centralized and zonal/vehicle-centralized forms; body loads often remain on CAN and LIN | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/); [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-26; vendor position paper and analyst estimate; variant partitions here are *(assumption)*, not OEM disclosures |
| Mixed CAN/LIN and Ethernet networks with gateway-enforced segmentation remain realistic for body-centric functions | [ITU-T X.1381 - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) | accessed 2026-12-26; normative industry guideline; CAN broadcast property is normative, variant topology is *(assumption)* |
| ASIL allocation is the output of a vehicle-specific hazard analysis and risk assessment, not a fixed per-variant constant | [ISO 26262-3:2018 - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) | accessed 2026-12-26; normative; all ASIL values in this catalogue are *(illustrative)* pending OEM HARA |

## References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
2. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-26.
3. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-26.
4. [ISO 26262-3:2018 - Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-26.
5. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-26.
6. [UNECE R156 - Software update and software update management system](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) - accessed 2026-12-26.
7. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
8. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html) - accessed 2026-12-26.
