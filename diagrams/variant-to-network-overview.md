# Variant-to-Network Overview

**Status:** Draft cross-cutting overview, 2026-12-26.
**Scope:** Connects the three canonical vehicle variants (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`) to the six vehicle domains, the twelve ECU packages, the in-vehicle network segments (`NET-TOPO-001`..`NET-TOPO-016`), and the three validator-checked V-Model feature specs.
**Rules:** [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - [Diagram catalogue](README.md) - [Notation and conventions](../book/00-front-matter/notation-and-conventions.md)

## 1. Purpose and provenance

This page is a navigation map, not a new source of requirements, ECU contracts, or network budgets. The owning sources are:

- Vehicle families, variant matrices, use-case coverage and variant-to-ECU allocation: [variant layer overview](../book/01b-vehicle-variants/README.md), [vehicle families](../book/01b-vehicle-variants/vehicle-families.md), [variant matrix](../book/01b-vehicle-variants/variant-matrix.md), and `book/01b-vehicle-variants/variant-to-use-case-matrix.md`, `book/01b-vehicle-variants/variant-to-ecu-allocation.md`.
- Network topology catalogue, per-variant topologies, gateway routing, timing budgets and security zones: [network layer overview](../book/03b-networks/README.md), [topology catalogue](../book/03b-networks/topology-catalogue.md), and `book/03b-networks/variant-topologies/`.
- Domain scope and component baselines: [vehicle E/E architecture](../book/01-vehicle-ee-architecture/README.md), [gateways and networks](../book/01-vehicle-ee-architecture/gateways-and-networks.md), [body ECUs and components](../book/02-domains/body/02-ecus-and-components.md), and the domain folders under `book/02-domains/`.
- ECU and SWC design: [ECU catalogue](../ecus/README.md) and the twelve packages under `ecus/`.
- Feature-level V-Model packages: [specs index](../specs/README.md).
- Cross-cutting formal models: [SysML v2 catalogue](sysml/README.md).

The three variant IDs are canonical labels for **illustrative engineering archetypes** defined in [vehicle families](../book/01b-vehicle-variants/vehicle-families.md): compact EV, premium SUV and commercial van. All variant-specific feature content, bus rates, timing budgets and ASIL targets below are *(illustrative)* or *(assumption)* until an OEM HARA, TARA and bus-load measurement exist, as stated in [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md).

## 2. Variant, domain and ECU overview

The flowchart follows one direction of allocation: a vehicle variant selects domain content, and each domain owns ECU packages. All twelve ECU IDs are canonical, owned by their respective `ecus/` packages. `CH-EEA-001` in [the E/E architecture level chain](../book/01-vehicle-ee-architecture/level-chain.md) records the underlying domain-versus-zonal decision.

```mermaid
flowchart LR
    subgraph VAR["Vehicle variants - book/01b-vehicle-variants"]
        V1["VAR-CEV-001<br/>compact EV assumption"]
        V2["VAR-PSUV-001<br/>premium SUV assumption"]
        V3["VAR-CVAN-001<br/>commercial van assumption"]
    end
    subgraph DOM["Six domains - book/02-domains"]
        D1["body"]
        D2["chassis"]
        D3["powertrain"]
        D4["ADAS and AD"]
        D5["infotainment and cockpit"]
        D6["connectivity"]
    end
    subgraph ECU["Twelve ECU packages - ecus/"]
        E1["ECU-BODY-BCM<br/>ecus/bcm"]
        E2["ECU-BODY-DDM<br/>ecus/door-module"]
        E3["ECU-BODY-SEAT<br/>ecus/seat-module"]
        E4["ECU-BODY-LIGHT<br/>ecus/lighting-driver"]
        E5["ECU-BODY-HLD<br/>ecus/headlamp-driver"]
        E6["ECU-BODY-HVAC<br/>ecus/hvac-panel"]
        E7["ECU-BODY-RLS<br/>ecus/rain-light-sensor"]
        E8["ECU-BODY-LWD<br/>ecus/latch-window-driver"]
        E9["ECU-ZONE-ZCU<br/>ecus/zone-controller"]
        E10["ECU-ADAS-DC<br/>ecus/adas-domain-controller"]
        E11["ECU-PTW-VCU<br/>ecus/vehicle-control-unit"]
        E12["ECU-IVI-CDC<br/>ecus/cockpit-domain-controller"]
    end

    V1 --> D1
    V1 --> D2
    V1 --> D3
    V1 --> D5
    V2 --> D1
    V2 --> D2
    V2 --> D3
    V2 --> D4
    V2 --> D5
    V2 --> D6
    V3 --> D1
    V3 --> D2
    V3 --> D3
    V3 --> D5
    V3 --> D6
    D1 --> E1
    D1 --> E2
    D1 --> E3
    D1 --> E4
    D1 --> E5
    D1 --> E6
    D1 --> E7
    D1 --> E8
    D2 --> E9
    D3 --> E11
    D4 --> E10
    D5 --> E12
    D6 --> E9
```

**Reading note (assumption).** All three variants use the body, chassis, powertrain and cockpit domains; `VAR-PSUV-001` adds the full ADAS sensor suite and cellular connectivity, while `VAR-CEV-001` and `VAR-CVAN-001` differ in feature content and I/O density rather than domain count. See [variant-to-ECU allocation](../book/01b-vehicle-variants/variant-to-ecu-allocation.md) for the per-variant 12-ECU table and [variant matrix](../book/01b-vehicle-variants/variant-matrix.md) for domain-level traceability. Safety targets apply from a vehicle-specific HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26), not from this overview.

## 3. Network segments, ECU groups and V-Model specs

The network view groups the twelve ECUs by bus attachment and labels segments with the canonical `NET-TOPO-*` IDs defined in [topology catalogue](../book/03b-networks/topology-catalogue.md): `NET-TOPO-001` CAN FD, `NET-TOPO-002` LIN, `NET-TOPO-003` 100BASE-T1, `NET-TOPO-004` 1000BASE-T1, `NET-TOPO-006` TSN and gPTP, `NET-TOPO-008` DoIP, `NET-TOPO-009` UDS, `NET-TOPO-010` central and zonal gateway pattern, plus patterns `NET-TOPO-011` (zonal star, `VAR-CEV-001`), `NET-TOPO-012` (redundant dual-star, `VAR-PSUV-001`) and `NET-TOPO-013` (distributed CAN FD and LIN trunks, `VAR-CVAN-001`) *(illustrative)*. End-to-end paths `NET-TOPO-014` (diagnostics), `NET-TOPO-015` (OTA) and `NET-TOPO-016` (coordinated sleep/wake) are documented in the same catalogue. Dash-directed arrows connect segments to the V-Model feature packages whose behaviour depends on them.

```mermaid
flowchart LR
    subgraph SEG["Network segments - book/03b-networks"]
        N1["NET-TOPO-003 and 004<br/>Ethernet and TSN backbone"]
        N2["NET-TOPO-001<br/>CAN FD body backbone"]
        N3["NET-TOPO-001<br/>CAN FD powertrain and chassis"]
        N4["NET-TOPO-002<br/>LIN body sub-bus"]
        N5["NET-TOPO-002<br/>LIN lighting and climate sub-bus"]
        N6["NET-TOPO-008 and 009<br/>DoIP and UDS diagnostics"]
    end
    subgraph GRP["ECU groups - ecus/"]
        G1["Zone and compute nodes<br/>ECU-ZONE-ZCU, ECU-ADAS-DC, ECU-IVI-CDC"]
        G2["Body controllers<br/>ECU-BODY-BCM, ECU-BODY-DDM, ECU-BODY-SEAT"]
        G3["Powertrain node<br/>ECU-PTW-VCU"]
        G4["Small body ECUs<br/>ECU-BODY-LIGHT, ECU-BODY-HLD, ECU-BODY-HVAC, ECU-BODY-RLS, ECU-BODY-LWD"]
    end
    subgraph SPEC["V-Model feature specs - specs/"]
        S1["001-walk-away-locking<br/>REQ-BODY-DOOR-014<br/>SCN-BODY-DOOR-021 and 022"]
        S2["002-auto-light-control<br/>REQ-BODY-EXT-011<br/>SCN-BODY-EXT-012"]
        S3["003-anti-pinch-window<br/>REQ-BODY-WIN-001 to 010"]
    end

    N1 <--> G1
    N2 <--> G1
    N2 <--> G2
    N3 <--> G1
    N3 <--> G3
    N4 <--> G2
    N4 <--> G4
    N5 <--> G4
    N6 --> G1
    N4 -.-> S1
    N4 -.-> S3
    N5 -.-> S2
    N2 -.-> S1
```

**Traceability anchors.** `StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` for [001-walk-away-locking](../specs/001-walk-away-locking/v-model/requirements.md); `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` for [002-auto-light-control](../specs/002-auto-light-control/v-model/requirements.md); `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` for [003-anti-pinch-window](../specs/003-anti-pinch-window/v-model/requirements.md). Standard bus limits are from [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) (64-byte CAN FD data field), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) (LIN up to 20 kbit/s) and [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5765/) (100BASE-T1) (all accessed 2026-12-26). Selected bit rates, bus loads and routing delays are *(illustrative)* until a communication matrix is approved; see `REQ-BODY-SYS-020` and `REQ-BODY-SYS-022` for the body-domain baseline.

## 4. Cross-variant sequence: from variant selection to verification

The sequence below is an **illustrative** engineering flow for walk-away locking on `VAR-CEV-001` (assumption: CAN FD body backbone with a LIN latch channel, `NET-TOPO-011` zonal star). It shows how a variant-level `SYS.1` intent is routed by `ECU-ZONE-ZCU` and `ECU-BODY-BCM`, executed by `ECU-BODY-DDM`, and verified against the canonical spec records. The same pattern applies to `VAR-PSUV-001` and `VAR-CVAN-001` with their own `NET-TOPO-012` / `NET-TOPO-013` topology in `book/03b-networks/variant-topologies/`.

```mermaid
sequenceDiagram
    participant VAR as VAR-CEV-001 SYS.1
    participant ZCU as ECU-ZONE-ZCU
    participant BCM as ECU-BODY-BCM SWC-BCM-DOOR
    participant DDM as ECU-BODY-DDM SWC-DDM-LOCK
    participant SPEC as 001-walk-away-locking

    VAR->>ZCU: Variant content and power mode OFF or ACC
    ZCU->>BCM: Route vehicle state over CAN FD NET-TOPO-001
    BCM->>BCM: Arm walk-away monitor on authenticated fob exit
    BCM->>DDM: Lock command on LIN NET-TOPO-002
    DDM-->>BCM: Latch feedback and locked status
    BCM->>ZCU: Publish confirmed lock status over CAN FD
    ZCU->>SPEC: Evidence for REQ-BODY-DOOR-014 and SCN-BODY-DOOR-021
    SPEC-->>VAR: HIL and vehicle test verdict
```

The 2 s post-exit lock threshold in `REQ-BODY-DOOR-014` is inherited from the handbook and marked *(illustrative)*; it is not a regulatory limit. DoIP diagnostic access (`NET-TOPO-014`, `NET-TOPO-008`) is routed through the zone or central gateway and has no built-in authentication ([ITU-T X.1381](https://www.itu.int/rec/T-REC-X.1381/en), accessed 2026-12-26; [UNECE R155](https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms), accessed 2026-12-26).

## 5. How to use this map with the visual explorer

The static [UI architecture](ui-architecture.md) consumes generated catalogue data rather than this prose. When updating a variant, ECU package, network segment or spec, update the owning page first, then regenerate `ui/data/catalogue.json` and run `ui/tests/validate-ui.mjs`; see [UI validation](../ui/VALIDATION.md). Do not add a second diagram source: link to the page that owns the diagram ([diagram catalogue](README.md), [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)).

## Reality Cross-Check

| Claim or value | Evidence | Status |
|---|---|---|
| Variant IDs `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` and their archetypes | [variant layer overview](../book/01b-vehicle-variants/README.md) and [vehicle families](../book/01b-vehicle-variants/vehicle-families.md) | Canonical IDs / (assumption) archetypes |
| Twelve canonical ECU IDs, including the four small-ECU packages | `ecus/*/README.md` titles and [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) section 3 | Verified repository baseline |
| `NET-TOPO-001` to `NET-TOPO-016`, topology choices per variant | [topology catalogue](../book/03b-networks/topology-catalogue.md) sections 2-4 | Verified repository baseline / (illustrative) segment choices |
| Six domains, LIN 20 kbit/s, CAN FD 64-byte payload, 100/1000BASE-T1, SOME/IP and DoIP framing | [gateways and networks](../book/01-vehicle-ee-architecture/gateways-and-networks.md) section 1; [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 11898-1:2024](https://www.iso.org/standard/86384.html); [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5765/) | Standard / Verified repository baseline |
| 2 s walk-away threshold, 200 ms arm window, 10 ms routing task class, bus timeout figures | [001-walk-away-locking requirements](../specs/001-walk-away-locking/v-model/requirements.md); [E/E architecture level chain](../book/01-vehicle-ee-architecture/level-chain.md) | (illustrative) - OEM calibration and HARA required |
| Diagram notation and validation approach | [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and [diagram catalogue](README.md) section 5 | Verified repository rule |

## References

1. [ADR-005: Mermaid and SysML v2 Diagram Standard](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - accessed 2026-12-26; repository governance.
2. [ADR-006: Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - accessed 2026-12-26; repository governance.
3. [Diagram Catalogue](README.md) and [SysML v2 catalogue](sysml/README.md) - accessed 2026-12-26; repository baseline.
4. [Vehicle Variants Layer](../book/01b-vehicle-variants/README.md), [Vehicle Families](../book/01b-vehicle-variants/vehicle-families.md) and [Variant Matrix](../book/01b-vehicle-variants/variant-matrix.md) - accessed 2026-12-26; verified repository baseline.
5. [Network Topology Layer](../book/03b-networks/README.md) and [Topology Catalogue](../book/03b-networks/topology-catalogue.md) - accessed 2026-12-26; verified repository baseline.
6. [Gateways and In-Vehicle Networks](../book/01-vehicle-ee-architecture/gateways-and-networks.md) and [E/E architecture level chain](../book/01-vehicle-ee-architecture/level-chain.md) - accessed 2026-12-26; verified repository baseline.
7. [Body Domain ECUs and Components](../book/02-domains/body/02-ecus-and-components.md) and [ECU catalogue](../ecus/README.md) - accessed 2026-12-26; verified repository baseline.
8. [Feature Specifications index](../specs/README.md), [001-walk-away-locking requirements](../specs/001-walk-away-locking/v-model/requirements.md), [002-auto-light-control requirements](../specs/002-auto-light-control/v-model/requirements.md), [003-anti-pinch-window requirements](../specs/003-anti-pinch-window/v-model/requirements.md) - accessed 2026-12-26; verified repository baseline.
9. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) - accessed 2026-12-26; functional safety standard.
10. [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-26; LIN standard.
11. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) - accessed 2026-12-26; CAN data link layer standard.
12. [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5765/) - accessed 2026-12-26; 100BASE-T1 physical-layer standard.
13. [ITU-T X.1381](https://www.itu.int/rec/T-REC-X.1381/en) - accessed 2026-12-26; in-vehicle network security recommendation.
14. [UNECE R155](https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms) - accessed 2026-12-26; cyber security management regulation.
