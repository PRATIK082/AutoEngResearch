# VAR-PSUV-001: Premium SUV

**Variant ID:** `VAR-PSUV-001`  
**Vehicle class:** Premium sport utility vehicle, comfort and technology flagship *(assumption)*  
**Catalogue:** [Vehicle Variant Catalogue](README.md) | **Baseline comparison:** [VAR-CEV-001](compact-ev.md) | **Status:** Draft working baseline, 2026-12-26.  
**Architecture references:** [Vehicle E/E architecture](../../01-vehicle-ee-architecture/README.md), [central HPC](../../01-vehicle-ee-architecture/central-hpc.md), [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md), [power modes](../../01-vehicle-ee-architecture/power-modes.md).

> **Evidence convention:** all timing, ASIL, bus-load, power and hardware figures on this page are *(illustrative)* or *(assumption)* and pending OEM-specific HARA, TARA and vehicle measurement. Canonical `StR-BODY-*`, `REQ-BODY-*`, `SCN-BODY-*`, `ECU-*` and `SWC-*` IDs are cited only, never redefined.

## 1. Vehicle-Level Functions and Feature Set

`VAR-PSUV-001` extends the compact-EV body baseline with multi-zone climate, memory and massage seats, colour ambient lighting, soft-close and optional power sliding doors, digital key with secure ranging, and glare-free high beam *(assumption)*. Central compute is consolidated into a higher-integration HPC with front and rear zone controllers plus dedicated ADAS and cockpit domain controllers *(assumption)*.

| Vehicle-level function | Premium content | Canonical source |
|---|---|---|
| Access and security | Walk-away locking plus phone-as-a-key mutual authentication, UWB secure ranging, relay-attack mitigation, credential sharing and revocation | `StR-BODY-ACCESS-001`..`StR-BODY-ACCESS-005`, `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`..`REQ-BODY-ACC-005`, `SCN-BODY-ACC-001`, `SCN-BODY-ACC-002` |
| Exterior lighting | Automatic low beam, adaptive high beam without glare, matrix/segmented beam management where type-approved, welcome lighting and lamp-out telltale | `StR-BODY-EXT-001`..`StR-BODY-EXT-005`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-018`, `REQ-BODY-EXT-024`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-015` |
| Doors and closures | Central locking, soft-close cinching, optional power sliding door with obstruction reversal, child lock and crash unlock | `StR-BODY-DOOR-001`..`StR-BODY-DOOR-005`, `REQ-BODY-DOOR-004`..`REQ-BODY-DOOR-006`, `REQ-BODY-DOOR-023`, `REQ-BODY-DOOR-028`, `SCN-BODY-DOOR-005`..`SCN-BODY-DOOR-008` |
| Windows and mirrors | Four-door one-touch with anti-pinch, global close, ventilation position, mirror memory and reverse kerb tilt | `StR-BODY-WIN-001`..`StR-BODY-WIN-003`, `StR-BODY-MIR-001`..`StR-BODY-MIR-005`, `REQ-BODY-WIN-003`, `REQ-BODY-WIN-004`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007`, `SCN-BODY-WIN-002`, `SCN-BODY-MIR-005` |
| Seats and comfort | Multi-axis power seats, memory and easy entry/exit, heating, ventilation, lumbar and massage, occupant classification | `StR-BODY-SEAT-001`..`StR-BODY-SEAT-005`, `REQ-BODY-SEAT-003`..`REQ-BODY-SEAT-009`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-004` |
| Climate | Multi-zone automatic HVAC with rear zone, air-quality management, particulate filtration and remote preconditioning | `StR-BODY-CLI-001`..`StR-BODY-CLI-005`, `REQ-BODY-CLI-001`..`REQ-BODY-CLI-005`, `REQ-BODY-CLI-008`, `SCN-BODY-CLI-001`, `SCN-BODY-CLI-005` |
| Interior lighting | Theatre fade, demand and reading lamps, colour ambient lighting with day/night dimming and battery rundown protection | `REQ-BODY-INT-001`..`REQ-BODY-INT-007`, `SCN-BODY-INT-001`, `SCN-BODY-INT-003` |
| ADAS and powertrain | Sensor-fusion ADAS with driver monitoring and low-speed automated parking *(assumption)*; energy-aware thermal and battery management | [ECU-ADAS-DC](../../../ecus/adas-domain-controller/README.md), `SWC-ADAS-DMS`, `SWC-ADAS-PLAN`, [ECU-PTW-VCU](../../../ecus/vehicle-control-unit/README.md), `SWC-VCU-THERMAL` |

## 2. HPC, Zone Controller and Domain Topology

A central HPC coordinates vehicle state, OTA orchestration and cross-domain services over a Gigabit Ethernet backbone with gPTP time synchronization *(assumption)*. Front and rear zone controllers act as gateway and power-distribution nodes (`ECU-ZONE-ZCU`), terminating CAN FD and LIN segments. Domain controllers remain for ADAS (`ECU-ADAS-DC`), cockpit (`ECU-INF-CDC`) and body (`ECU-BODY-BCM`), mirroring the mixed domain-plus-zonal production pattern described in [vehicle E/E architecture](../../01-vehicle-ee-architecture/README.md).

```mermaid
flowchart LR
    subgraph EXT["External interfaces"]
        BACK["OEM backend - signed OTA campaign"]
        TEST["Workshop tester - DoIP and UDS"]
        PHONE["Digital key device - UWB and NFC"]
    end
    subgraph CORE["Central compute and backbone"]
        HPC["Central HPC - vehicle state OTA and services"]
        SW["Ethernet switch - 1000BASE-T1 and TSN - illustrative"]
        GW["Central gateway - border firewall"]
    end
    subgraph DOMAIN["Domain controllers"]
        ADAS["ECU-ADAS-DC - perception planning DMS"]
        CDC["ECU-INF-CDC - cockpit HMI"]
        BCM["ECU-BODY-BCM - body logic master"]
    end
    subgraph ZONE["Zone controllers"]
        ZF["Front zone controller - ECU-ZONE-ZCU"]
        ZR["Rear zone controller - ECU-ZONE-ZCU"]
    end
    subgraph EDGE["Body ECUs and LIN edge"]
        DDM["ECU-BODY-DDM - four door modules"]
        SEAT["ECU-BODY-SEAT - memory massage seats"]
        HLD["ECU-BODY-HLD - adaptive lighting drivers"]
        LIN["LIN - HVAC panel ambient lighting and sensors"]
    end
    BACK --> HPC
    TEST --> GW
    PHONE <--> BCM
    GW <--> SW
    SW <--> HPC
    SW <--> ADAS
    SW <--> CDC
    SW <--> ZF
    SW <--> ZR
    ZF <-->|"CAN FD - illustrative"| BCM
    ZF <-->|"LIN - illustrative"| HLD
    ZR <-->|"CAN FD - illustrative"| DDM
    ZR <-->|"CAN FD - illustrative"| SEAT
    BCM --> LIN
    DDM --> LIN
```

Topology notes *(assumption)*:

- Backbone rate of 1000BASE-T1 with IEEE 802.1AS/gPTP synchronization and SOME/IP services follows [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md); TSN traffic-class assignment is pending OEM network design.
- Zone-to-edge CAN FD segments at 500 kbit/s arbitration and 2 or 5 Mbit/s data phase *(assumption)*; LIN sub-buses at up to 20 kbit/s *(assumption)*.
- HPC and zone controllers run mixed-criticality partitions with freedom-from-interference evidence per `REQ-BODY-SYS-026` and [central HPC](../../01-vehicle-ee-architecture/central-hpc.md) *(assumption)*.

## 3. Feature Variant Deltas vs VAR-CEV-001

| Feature area | `VAR-CEV-001` baseline | `VAR-PSUV-001` delta | Canonical requirement and scenario |
|---|---|---|---|
| Access | Rolling-code RKE and walk-away locking | Add UWB secure ranging, mutual authentication, key sharing and revocation; walk-away boundary tightened *(assumption)* | `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`..`REQ-BODY-ACC-005`, `SCN-BODY-DOOR-021`, `SCN-BODY-ACC-001`, `SCN-BODY-ACC-002`; [spec 001](../../../specs/001-walk-away-locking/spec.md) |
| Exterior lighting | Automatic low beam and lamp-out telltale | Add automatic high beam and glare-free beam segments plus welcome/goodbye courtesy lighting *(assumption)* | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-018`, `REQ-BODY-EXT-024`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-015`; [spec 002](../../../specs/002-auto-light-control/spec.md) |
| Windows | Four-door one-touch anti-pinch | Add authenticated global close and ventilation position; retain 100 N regulatory reversal limit (variant threshold *(assumption)*) | `REQ-BODY-WIN-001`..`REQ-BODY-WIN-004`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`; [spec 003](../../../specs/003-anti-pinch-window/spec.md) |
| Doors | Conventional latches | Soft-close cinching and optional power sliding door with obstruction reversal and movement inhibit *(assumption)* | `REQ-BODY-DOOR-004`..`REQ-BODY-DOOR-006`, `SCN-BODY-DOOR-005`, `SCN-BODY-DOOR-007`, `SCN-BODY-DOOR-008` |
| Seats | Manual or basic heated seats *(assumption)* | Power multi-axis, memory, easy entry/exit, ventilation, lumbar, massage, occupant classification | `REQ-BODY-SEAT-003`..`REQ-BODY-SEAT-009`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-004` |
| Climate | Single-zone automatic | Multi-zone automatic with rear zone and remote preconditioning | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-008`, `SCN-BODY-CLI-001`, `SCN-BODY-CLI-005` |
| Interior lighting | Courtesy and reading lamps | Theatre fade, demand lamps and colour ambient with day/night dimming | `REQ-BODY-INT-002`, `REQ-BODY-INT-003`, `REQ-BODY-INT-005`, `REQ-BODY-INT-006`, `SCN-BODY-INT-001`, `SCN-BODY-INT-003` |
| Mirrors | Power adjust and heating | Memory recall, reverse kerb tilt, auto-dimming and camera-monitor readiness *(assumption)* | `REQ-BODY-MIR-005`..`REQ-BODY-MIR-010`, `SCN-BODY-MIR-004`, `SCN-BODY-MIR-005` |
| Compute and network | One HPC and two zone gateways *(assumption)* | Higher-integration HPC, dedicated ADAS and cockpit domain controllers, SOME/IP service backbone *(assumption)* | `ECU-ZONE-ZCU`, `ECU-ADAS-DC`, `ECU-INF-CDC`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-030` |

Fix the nested emphasis in the Windows delta row right away (see edit below).

## 4. Feature and ECU Allocation Flow

```mermaid
flowchart TD
    subgraph FEATURES["Premium feature content"]
        P1["Digital key and UWB ranging"]
        P2["Adaptive glare-free high beam"]
        P3["Global close and ventilation"]
        P4["Soft-close and power sliding door"]
        P5["Memory heated ventilated massage seats"]
        P6["Multi-zone HVAC and ambient lighting"]
    end
    subgraph SWCS["Canonical SWCs"]
        Q1["SWC-BCM-DOOR and SWC-BCM-ACCESS"]
        Q2["SWC-BCM-LIGHT and SWC-HL-BEAM"]
        Q3["SWC-DDM-WIN and SWC-DDM-LOCK"]
        Q4["SWC-DDM-DIAG and SWC-BCM-DOOR"]
        Q5["SWC-SEAT-MEM and SWC-SEAT-HVAC"]
        Q6["SWC-ZC-IO and SWC-ZC-POWER"]
    end
    subgraph ECUS["ECUs and domain controllers"]
        R1["ECU-BODY-BCM - body domain controller"]
        R2["ECU-BODY-HLD - lighting driver"]
        R3["ECU-BODY-DDM - four door modules"]
        R4["ECU-BODY-SEAT - seat modules"]
        R5["ECU-ZONE-ZCU - front and rear zones"]
        R6["Central HPC - OTA and vehicle state"]
    end
    P1 --> Q1
    P2 --> Q2
    P3 --> Q3
    P4 --> Q4
    P5 --> Q5
    P6 --> Q6
    Q1 --> R1
    Q2 --> R2
    Q3 --> R3
    Q4 --> R3
    Q5 --> R4
    Q6 --> R5
    R1 --> R5
    R2 --> R1
    R3 --> R5
    R4 --> R5
    R5 --> R6
```

## 5. Timing, ASIL and Hardware Assumptions

All figures below are *(illustrative)* or *(assumption)* and pending OEM HARA, TARA, bus-load simulation and bench measurement.

| Parameter | Value *(illustrative / assumption)* | Basis and verification owner |
|---|---|---|
| Walk-away lock completion after last authorized device exits | 2 s *(illustrative)* | [spec 001](../../../specs/001-walk-away-locking/spec.md) extended with `REQ-BODY-ACC-002` UWB boundary |
| Automatic low-beam activation after debounce | 300 ms *(illustrative)* | [spec 002](../../../specs/002-auto-light-control/spec.md), `SCN-BODY-EXT-012` |
| Automatic high-beam glare-free reversion | 500 ms *(illustrative)* | `REQ-BODY-EXT-018`, `SCN-BODY-EXT-015`; OEM HARA and photometric validation pending |
| Anti-pinch reversal threshold | 100 N regulatory limit; variant threshold *(assumption)* | `REQ-BODY-WIN-002`, [spec 003](../../../specs/003-anti-pinch-window/spec.md) |
| Power sliding door obstacle reversal latency | 300 ms *(illustrative)* | `REQ-BODY-DOOR-006`, `SCN-BODY-DOOR-007` |
| Ethernet backbone and zone link | 1000BASE-T1 core, 100BASE-T1 or 1000BASE-T1 zone links *(assumption)* | IEEE 802.3bp / 802.3bw; OEM network budget pending |
| LIN edge rate | up to 20 kbit/s *(assumption)* | ISO 17987 series |
| Seat and climate ECU count | 2 front seat modules, 1 rear climate panel and 2 ambient lighting LIN nodes *(illustrative)* | Derived from [body ECUs and components](../../02-domains/body/02-ecus-and-components.md) |
| ASIL overview | Body QM baseline with ASIL B *(illustrative)* for anti-pinch, powered-door obstruction and protected E2E paths; ADAS ASIL D *(illustrative)*; HPC partitioned by ASIL with FFI evidence *(assumption)* | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-024`..`REQ-BODY-SYS-026`; OEM HARA pending |

## 6. Explicit Traceability to Canonical Records

| Layer | Canonical IDs | Where used in `VAR-PSUV-001` |
|---|---|---|
| Stakeholder needs | `StR-BODY-ACCESS-001`..`StR-BODY-ACCESS-005`, `StR-BODY-EXT-001`..`StR-BODY-EXT-005`, `StR-BODY-DOOR-001`..`StR-BODY-DOOR-005`, `StR-BODY-WIN-001`..`StR-BODY-WIN-003`, `StR-BODY-SEAT-001`..`StR-BODY-SEAT-005`, `StR-BODY-CLI-001`..`StR-BODY-CLI-005`, `StR-BODY-MIR-001`..`StR-BODY-MIR-005`, `StR-BODY-PWR-001`..`StR-BODY-PWR-005` | [stakeholder-needs.md](../../02-domains/body/04-requirements/stakeholder-needs.md); feature set and deltas |
| Body requirements | `REQ-BODY-ACC-001`..`REQ-BODY-ACC-005`, `REQ-BODY-DOOR-004`..`REQ-BODY-DOOR-006`, `REQ-BODY-DOOR-014`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-018`, `REQ-BODY-EXT-024`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-004`, `REQ-BODY-SEAT-003`..`REQ-BODY-SEAT-009`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-008`, `REQ-BODY-INT-005`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | [requirements-catalogue.md](../../02-domains/body/04-requirements/requirements-catalogue.md); feature and ECU allocation |
| Body scenarios | `SCN-BODY-ACC-001`, `SCN-BODY-ACC-002`, `SCN-BODY-DOOR-005`, `SCN-BODY-DOOR-007`, `SCN-BODY-DOOR-021`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-015`, `SCN-BODY-WIN-002`, `SCN-BODY-SEAT-002`, `SCN-BODY-SEAT-003`, `SCN-BODY-CLI-001`, `SCN-BODY-INT-001`, `SCN-BODY-MIR-005`, `SCN-BODY-SYS-030` | [body scenarios](../../02-domains/body/05-scenarios/README.md); verification targets |
| Feature specs | [001-walk-away-locking](../../../specs/001-walk-away-locking/spec.md), [002-auto-light-control](../../../specs/002-auto-light-control/spec.md), [003-anti-pinch-window](../../../specs/003-anti-pinch-window/spec.md) | Delta rows for access, lighting and windows |
| Platform | [central HPC](../../01-vehicle-ee-architecture/central-hpc.md), [OTA platform](../../03-platform/ota/README.md), [UDS services](../../03-platform/diagnostics/uds-services.md) | HPC partition, OTA orchestration and DoIP diagnostics |

## 7. Open Items

- OEM HARA and TARA to replace every *(illustrative)* ASIL and *(assumption)* timing and hardware value.
- Homologation scope of matrix or adaptive high-beam features per UN Regulation No. 48 and UN Regulation No. 149.
- Power-mode arbitration between HPC, domain controllers and zone controllers when not all partitions boot on unlock *(assumption)*.
- Diagnostic and OTA orchestration across Classic AUTOSAR body ECUs and Adaptive AUTOSAR HPC services.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Premium and volume vehicles coexist with mixed domain-oriented HPCs, zone controllers and Ethernet/CAN/LIN edges; domain consolidation does not eliminate CAN and LIN at the rim | [Audi - The new Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925); [BMW - Neue Klasse press release PDF](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-26; OEM claims; `VAR-PSUV-001` node allocation is *(assumption)*, not a disclosure of a specific production vehicle |
| Mixed-criticality HPCs use virtualization, safety islands and freedom-from-interference arguments for consolidated functions | [QNX Hypervisor for Safety 8 product brief](https://qnx.software/content/dam/qnx-xwalk/qnx/assets/qnx-hypervisor-for-safety-8-product-brief.pdf); [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) | accessed 2026-12-26; vendor claim plus normative platform spec; ASIL split here is *(illustrative)* |
| UWB ranging and secure credential lifecycle mitigate relay attacks on passive entry | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) | accessed 2026-12-26; functional safety and cybersecurity regulatory frame; specific ranging bounds are *(assumption)* |

## References

1. [Audi - The new Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) - accessed 2026-12-26.
2. [BMW - Neue Klasse press release PDF](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-26.
3. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
4. [QNX Hypervisor for Safety 8 product brief](https://qnx.software/content/dam/qnx-xwalk/qnx/assets/qnx-hypervisor-for-safety-8-product-brief.pdf) - accessed 2026-12-26.
5. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-26.
6. [ISO 26262-3:2018 - Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-26.
7. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-26.
8. [UNECE R156 - Software update and software update management system](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) - accessed 2026-12-26.
9. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html) - accessed 2026-12-26.
10. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
