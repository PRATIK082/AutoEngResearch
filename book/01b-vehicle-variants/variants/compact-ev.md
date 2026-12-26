# VAR-CEV-001: Compact Electric Vehicle

**Variant ID:** `VAR-CEV-001`  
**Vehicle class:** Compact battery-electric passenger car, volume segment *(assumption)*  
**Catalogue:** [Vehicle Variant Catalogue](README.md) | **Status:** Draft working baseline, 2026-12-26.  
**Architecture references:** [Vehicle E/E architecture](../../01-vehicle-ee-architecture/README.md), [domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md), [central HPC](../../01-vehicle-ee-architecture/central-hpc.md), [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md), [power modes](../../01-vehicle-ee-architecture/power-modes.md).

> **Evidence convention:** every timing, ASIL, bus-load, power and hardware figure on this page is *(illustrative)* or *(assumption)* and pending OEM-specific HARA, TARA and vehicle measurement. All `StR-BODY-*`, `REQ-BODY-*`, `SCN-BODY-*`, `ECU-*` and `SWC-*` IDs below are canonical records from this repository and are not redefined here.

## 1. Vehicle-Level Functions and Feature Set

`VAR-CEV-001` is a cost-disciplined electric passenger car with a zonal wiring posture around one central high-performance computer and two zone gateways *(assumption)*. The body feature set covers regulated and expected functions without premium differentiators.

| Vehicle-level function | Selected content | Canonical source |
|---|---|---|
| Access and theft protection | Passive entry and start with authenticated rolling code, walk-away locking, immobilizer, alarm and mechanical fallback | `StR-BODY-ACCESS-001`..`StR-BODY-ACCESS-005`, `REQ-BODY-DOOR-011`..`REQ-BODY-DOOR-028`, `REQ-BODY-ACC-006`..`REQ-BODY-ACC-010` |
| Exterior visibility | Automatic low beam, DRL, position, stop, turn, reverse and rear fog lamps with lamp-out telltale | `StR-BODY-EXT-001`..`StR-BODY-EXT-005`, `REQ-BODY-EXT-011`..`REQ-BODY-EXT-030` |
| Closures and windows | Central locking, door-ajar warning, child lock, one-touch windows with anti-pinch in all four doors *(assumption)* | `StR-BODY-DOOR-001`..`StR-BODY-DOOR-005`, `StR-BODY-WIN-001`..`StR-BODY-WIN-005`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010` |
| Wipers and washing | Manual and rain-sensing front wipers, rear wiper, washer level warning, park and stall protection | `StR-BODY-WIP-001`..`StR-BODY-WIP-005`, `REQ-BODY-WIP-001`..`REQ-BODY-WIP-010` |
| Climate | Single-zone automatic HVAC with defrost/demist priority and energy-aware compressor control | `StR-BODY-CLI-001`, `StR-BODY-CLI-002`, `StR-BODY-CLI-004`, `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-004` |
| Seats and mirrors | Manual seat adjustment with driver seat heating *(assumption)*; power-adjust and heated exterior mirrors; no memory package | `StR-BODY-SEAT-001`, `StR-BODY-SEAT-003`, `StR-BODY-MIR-001`, `StR-BODY-MIR-003`, `REQ-BODY-SEAT-001`..`REQ-BODY-SEAT-003`, `REQ-BODY-MIR-001`, `REQ-BODY-MIR-004` |
| Interior lighting | Courtesy, reading and battery-rundown-protected dome lamps; no colour ambient package | `REQ-BODY-INT-001`..`REQ-BODY-INT-004` |
| ADAS highlight | Front camera and radar based AEB, LKA and ACC request arbitration over CAN FD and SOME/IP *(assumption)* | [ECU-ADAS-DC](../../../ecus/adas-domain-controller/README.md), `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN` |
| Powertrain highlight | Battery management, inverter control, thermal management and energy coordination with body load shedding | [ECU-PTW-VCU](../../../ecus/vehicle-control-unit/README.md), `SWC-VCU-ENERGY`, `SWC-VCU-THERMAL` |
| Lifecycle | UDS diagnostics, variant coding, staged OTA with rollback and parked quiescent-current control | `StR-BODY-PWR-001`..`StR-BODY-PWR-005`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` |

## 2. Topology Context

The central HPC hosts vehicle state coordination, OTA orchestration and infotainment/ADAS compute partitions *(assumption)*. Two zone controllers terminate local CAN FD and LIN segments and connect to the HPC over an Automotive Ethernet backbone. The BCM remains the body logic master for lighting, access, wipers and LIN sub-bus scheduling, following [body ECUs and components](../../02-domains/body/02-ecus-and-components.md) and [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md).

```mermaid
flowchart LR
    subgraph EXT["External interfaces"]
        TEST["Workshop tester - UDS and DoIP"]
        BACK["OEM update backend - signed package"]
        FOB["Key fob - RKE and passive entry"]
    end
    subgraph CORE["Central compute and backbone"]
        HPC["Central HPC - vehicle state and OTA master"]
        SW["Ethernet switch - 100BASE-T1 or 1000BASE-T1 - illustrative"]
        GW["Central gateway - firewall and diagnostic routing"]
    end
    subgraph ZONES["Zonal gateways and power nodes"]
        ZF["Front zone controller - gateway and local power"]
        ZR["Rear zone controller - gateway and local power"]
    end
    subgraph BODYDOM["Body domain controllers"]
        BCM["ECU-BODY-BCM - lighting access wipers"]
        DDM["ECU-BODY-DDM - four door modules"]
        SEAT["ECU-BODY-SEAT - seat control"]
        HLD["ECU-BODY-HLD - lighting drivers"]
    end
    subgraph OTHER["ADAS and powertrain"]
        ADAS["ECU-ADAS-DC - perception and planning"]
        VCU["ECU-PTW-VCU - torque and energy"]
    end
    BACK --> HPC
    TEST --> GW
    GW <-->|"Automotive Ethernet - illustrative"| SW
    SW <--> HPC
    SW <--> ZF
    SW <--> ZR
    FOB <--> BCM
    ZF <-->|"CAN FD - illustrative"| BCM
    ZF <-->|"CAN FD - illustrative"| ADAS
    ZF <-->|"LIN - illustrative"| HLD
    ZR <-->|"CAN FD - illustrative"| DDM
    ZR <-->|"CAN FD - illustrative"| SEAT
    ZR <-->|"LIN - illustrative"| DDM
    BCM <-->|"Variant coding and diagnostics"| GW
```

Topology notes *(assumption)*:

- Ethernet backbone rate of 100BASE-T1 or 1000BASE-T1 and CAN FD data-phase rate of 2 or 5 Mbit/s follow the technology ranges in [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md); the specific variant allocation is *(assumption)*.
- LIN edge segments operate up to 20 kbit/s with 8-byte frames under ISO 17987; the segment count of 4 *(illustrative)* is a packaging estimate.
- Partial networking and CAN selective wake-up follow `REQ-BODY-SYS-004` and AUTOSAR NM practice; a parked quiescent target below 50 mA vehicle-level *(illustrative)* is pending OEM budget confirmation.

## 3. ECU Allocation and ASIL Overview

| ECU / SWC (canonical) | Vehicle role in `VAR-CEV-001` | Network attachment *(assumption)* | ASIL overview *(illustrative; pending OEM HARA)* |
|---|---|---|---|
| `ECU-BODY-BCM` / `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-PWR`, `SWC-BCM-WIPER` | Body logic master, LIN commander, power-mode and sleep/wake coordination | CAN FD to front zone; LIN to lighting, rain/light sensor and HVAC panel | QM baseline; ASIL B *(illustrative)* only where E2E-protected anti-pinch or active lighting paths are allocated per `REQ-BODY-SYS-021` |
| `ECU-BODY-DDM` / `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG` | Four door modules: latch, lock, window anti-pinch and mirror drive | CAN FD to rear zone plus local LIN and hardwire | QM baseline; ASIL A/B *(illustrative)* for anti-pinch force reversal and child-lock supervision |
| `ECU-BODY-LIGHT` / `ECU-BODY-HLD`, `SWC-LIGHT-BEAM`, `SWC-HL-BEAM`, `SWC-LIGHT-DIAG` | Exterior lamp drivers and diagnostics | LIN sub-bus commanded by BCM | QM *(assumption)*; regulatory telltale and lamp-out detection per `REQ-BODY-EXT-022` |
| `ECU-BODY-SEAT` / `SWC-SEAT-POS`, `SWC-SEAT-OCC` | Driver and passenger seat modules; occupant-classification interface | CAN FD to rear zone; private LIN to sensors | QM baseline; ASIL A/B *(illustrative)* for unintended motion and occupant-classification interface |
| `ECU-ZONE-ZCU` / `SWC-ZC-GATEWAY`, `SWC-ZC-IO`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` | Front and rear zonal gateway, power distribution and NM coordination | 100BASE-T1 or 1000BASE-T1 to Ethernet switch; CAN FD and LIN to edge | QM baseline; ASIL B *(illustrative)* only for safety-related signal routing with FFI evidence per `REQ-BODY-SYS-026` |
| `ECU-PTW-VCU` / `SWC-VCU-ENERGY`, `SWC-VCU-THERMAL` | Propulsion request, energy budgeting and cabin thermal coordination | CAN FD to front zone | ASIL C or D *(illustrative)* for propulsion torque path; body load shedding interface QM |
| `ECU-ADAS-DC` / `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF` | AEB, LKA and ACC with vehicle-interface arbitration | CAN FD and SOME/IP via front zone and switch | ASIL D *(illustrative)* for AEB/MRM path; safety island and FFI per [ECU-ADAS-DC](../../../ecus/adas-domain-controller/README.md) |
| `ECU-INF-CDC` / `SWC-CDC-HMI`, `SWC-CDC-VSTATE` | Cockpit HMI, vehicle-state display and driver information | Ethernet switch | QM *(assumption)*; tell-tale presentation governed by `REQ-BODY-SYS-028` |

### Feature and ECU Allocation Flow

```mermaid
flowchart TD
    subgraph FEATURES["Selected feature content"]
        F1["Walk-away locking - spec 001"]
        F2["Auto low beam - spec 002"]
        F3["Window anti-pinch - spec 003"]
        F4["Single-zone HVAC and wipers"]
        F5["ADAS AEB LKA ACC"]
        F6["EV energy and thermal coordination"]
    end
    subgraph SWCS["Canonical SWCs"]
        S1["SWC-BCM-DOOR and SWC-DDM-LOCK"]
        S2["SWC-BCM-LIGHT and SWC-LIGHT-BEAM"]
        S3["SWC-DDM-WIN"]
        S4["SWC-BCM-WIPER and SWC-BCM-PWR"]
        S5["SWC-ADAS-PERCEPT and SWC-ADAS-PLAN"]
        S6["SWC-VCU-ENERGY and SWC-VCU-THERMAL"]
    end
    subgraph ECUS["Canonical ECUs and edge buses"]
        E1["ECU-BODY-BCM plus ECU-BODY-DDM"]
        E2["ECU-BODY-LIGHT over LIN"]
        E3["ECU-ZONE-ZCU front and rear"]
        E4["ECU-ADAS-DC"]
        E5["ECU-PTW-VCU"]
    end
    F1 --> S1
    F2 --> S2
    F3 --> S3
    F4 --> S4
    F5 --> S5
    F6 --> S6
    S1 --> E1
    S2 --> E2
    S3 --> E1
    S4 --> E1
    S5 --> E4
    S6 --> E5
    E1 --> E3
    E2 --> E1
    E4 --> E3
    E5 --> E3
```

## 4. Variant Use Cases (`VUC-CEV-*`)

| Use case ID | Title and vehicle-level flow | Canonical traceability |
|---|---|---|
| `VUC-CEV-001` | Park, close all doors, walk away with the only fob; BCM and door modules lock all doors and set the immobilizer and alarm *(assumption: lock confirmation within 2 s, illustrative)* | `StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`; [spec 001](../../../specs/001-walk-away-locking/spec.md) |
| `VUC-CEV-002` | Drive in low ambient light with light switch in AUTO; rain/light sensor LIN report leads BCM to command low beam and DRL transition *(assumption: activation within 300 ms, illustrative)* | `StR-BODY-EXT-001`, `REQ-BODY-EXT-011`, `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`; [spec 002](../../../specs/002-auto-light-control/spec.md) |
| `VUC-CEV-003` | Close a window in one-touch auto-up with an obstacle in the pinch zone; door module reverses before the closing force limit (100 N regulatory limit per UN R21 and FMVSS No. 118; variant threshold *(assumption)*) | `StR-BODY-WIN-001`, `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`; [spec 003](../../../specs/003-anti-pinch-window/spec.md) |
| `VUC-CEV-004` | Enter READY and drive in rain; rain/light sensor and BCM coordinate automatic wiper speed with headlamp state, falling back to manual wipe on LIN timeout | `StR-BODY-WIP-001`, `StR-BODY-WIP-004`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003` |
| `VUC-CEV-005` | Low battery state of charge during driving; VCU and BCM shed non-essential comfort loads while retaining defrost and exterior lighting | `StR-BODY-CLI-004`, `StR-BODY-PWR-002`, `REQ-BODY-CLI-004`, `REQ-BODY-EXT-026`, `REQ-BODY-SYS-006` |
| `VUC-CEV-006` | Parked sleep and scheduled OTA wake; gateway routes a signed package to BCM and door modules with power check and rollback path | `StR-BODY-PWR-001`, `StR-BODY-PWR-005`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-030`, `SCN-BODY-SYS-030` |

## 5. Timing, ASIL and Hardware Assumptions

All figures below are *(illustrative)* or *(assumption)* and pending OEM HARA, TARA, bus-load simulation and bench measurement. They are engineering placeholders, not OEM specifications.

| Parameter | Value *(illustrative / assumption)* | Basis and verification owner |
|---|---|---|
| Walk-away lock completion after last fob exit and doors closed | 2 s *(illustrative)* | [spec 001](../../../specs/001-walk-away-locking/spec.md); `SCN-BODY-DOOR-021` HIL and vehicle test |
| Automatic low-beam activation after sensor debounce | 300 ms *(illustrative)* | [spec 002](../../../specs/002-auto-light-control/spec.md); `SCN-BODY-EXT-012` |
| Window anti-pinch reversal before regulatory closing-force limit | 100 N regulatory limit; variant threshold *(assumption)* | `REQ-BODY-WIN-002`, [spec 003](../../../specs/003-anti-pinch-window/spec.md) |
| CAN FD body bus arbitration / data phase | 500 kbit/s arbitration, 2 Mbit/s data phase *(assumption)* | ISO 11898-1 capability; bus-load measurement pending |
| LIN body sub-bus rate and frame length | 20 kbit/s, 8 bytes *(assumption)* | ISO 17987 series; segment schedule pending |
| Ethernet zone-to-core link | 100BASE-T1 for front and rear zones *(assumption)* | IEEE 802.3bw; TSN profile pending |
| Vehicle parked quiescent-current target | below 50 mA *(illustrative)* | `REQ-BODY-SYS-005`, `SCN-BODY-SYS-005`; OEM budget pending |
| ECU count in body scope | 1 BCM, 4 door modules, 2 front/rear lamp drivers, 2 seat modules, 2 zone controllers *(illustrative)* | Derived from [body ECUs and components](../../02-domains/body/02-ecus-and-components.md) |
| Safety allocation | Body QM baseline with ASIL A/B *(illustrative)* on anti-pinch and protected signal paths; ADAS ASIL D *(illustrative)*; VCU ASIL C/D *(illustrative)* | `REQ-BODY-SYS-024`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026`; OEM HARA pending |

## 6. Explicit Traceability to Canonical Records

| Layer | Canonical IDs | Where used in `VAR-CEV-001` |
|---|---|---|
| Stakeholder needs | `StR-BODY-ACCESS-001`, `StR-BODY-ACCESS-002`, `StR-BODY-ACCESS-003`, `StR-BODY-EXT-001`, `StR-BODY-EXT-002`, `StR-BODY-DOOR-001`, `StR-BODY-WIN-001`, `StR-BODY-CLI-001`, `StR-BODY-CLI-004`, `StR-BODY-WIP-001`, `StR-BODY-PWR-001`..`StR-BODY-PWR-005` | [stakeholder-needs.md](../../02-domains/body/04-requirements/stakeholder-needs.md); feature set and use cases above |
| Body requirements | `REQ-BODY-DOOR-011`..`REQ-BODY-DOOR-014`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-022`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `REQ-BODY-CLI-004`, `REQ-BODY-WIP-002`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-024`..`REQ-BODY-SYS-026`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | [requirements-catalogue.md](../../02-domains/body/04-requirements/requirements-catalogue.md); ECU allocation and assumptions |
| Body scenarios | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-SYS-005`, `SCN-BODY-SYS-024`, `SCN-BODY-SYS-030` | [body scenarios](../../02-domains/body/05-scenarios/README.md); `VUC-CEV-*` verification targets |
| Feature specs | [001-walk-away-locking](../../../specs/001-walk-away-locking/spec.md), [002-auto-light-control](../../../specs/002-auto-light-control/spec.md), [003-anti-pinch-window](../../../specs/003-anti-pinch-window/spec.md) | `VUC-CEV-001`, `VUC-CEV-002`, `VUC-CEV-003` |
| Diagnostic and OTA platform | [UDS services](../../03-platform/diagnostics/uds-services.md), [OTA platform](../../03-platform/ota/README.md) | `VUC-CEV-006`; `REQ-BODY-SYS-012`..`REQ-BODY-SYS-015`, `REQ-BODY-SYS-030` |

## 7. Open Items

- OEM HARA and TARA to replace every *(illustrative)* ASIL and every *(assumption)* timing and hardware value.
- Measured CAN FD bus load and lin schedule utilization for the four-door configuration.
- Confirmation of whether front and rear lamp drivers are discrete LIN slaves or integrated into zone power outputs.
- Confirmation of the split between `ECU-BODY-BCM` and `ECU-ZONE-ZCU` for body state coordination and OTA distribution.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Zonal architectures use vehicle computers connected to zone ECUs that aggregate local I/O, power and gateway functions | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/); [Infineon - Continental and Infineon collaborate on zone control units](https://www.infineon.com/press-release/2023/infatv202303-080) | accessed 2026-12-26; vendor claims; the specific `VAR-CEV-001` two-zone partition is *(assumption)* |
| Body functions such as lighting, locking and window anti-pinch are implemented with CAN FD and LIN sub-buses plus smart motor and lamp drivers | [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html); [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) | accessed 2026-12-26; vendor overview plus normative LIN standard; variant node counts are *(illustrative)* |
| ASIL values cannot be assigned from a generic template; HARA and safety-goal allocation are vehicle-specific | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) | accessed 2026-12-26; normative; every ASIL value on this page is *(illustrative)* pending OEM HARA |

## References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
2. [Infineon - Continental and Infineon collaborate on zone control units](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-26.
3. [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) - accessed 2026-12-26.
4. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
5. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html) - accessed 2026-12-26.
6. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-26.
7. [ISO 26262-3:2018 - Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-26.
8. [UNECE R156 - Software update and software update management system](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) - accessed 2026-12-26.
9. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) - accessed 2026-12-26.
