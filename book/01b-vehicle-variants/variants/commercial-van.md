# VAR-CVAN-001: Commercial Van

**Variant ID:** `VAR-CVAN-001`  
**Vehicle class:** Light commercial van for fleet and trades use, payload and durability oriented *(assumption)*  
**Catalogue:** [Vehicle Variant Catalogue](README.md) | **Baseline comparison:** [VAR-CEV-001](compact-ev.md) | **Status:** Draft working baseline, 2026-12-26.  
**Architecture references:** [Vehicle E/E architecture](../../01-vehicle-ee-architecture/README.md), [domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md), [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md), [power modes](../../01-vehicle-ee-architecture/power-modes.md).

> **Evidence convention:** all timing, ASIL, bus-load, power and hardware figures on this page are *(illustrative)* or *(assumption)* and pending OEM-specific HARA, TARA and vehicle measurement. Canonical `StR-BODY-*`, `REQ-BODY-*`, `SCN-BODY-*`, `ECU-*` and `SWC-*` IDs are cited only, never redefined.

## 1. Vehicle-Level Functions and Fleet Focus

`VAR-CVAN-001` privileges payload, uptime, serviceability and predictable electrical behaviour over comfort differentiation. Body content is a simplified subset of the canonical body domain with reinforced closure and visibility functions *(assumption)*. The E/E posture is domain-centralized around a central gateway, with CAN FD and LIN carrying most body traffic and a narrow Ethernet diagnostic link to the gateway *(assumption)*; this matches the observation that low-bandwidth body domains need not migrate wholesale to Ethernet.

| Concern | Variant content | Canonical source |
|---|---|---|
| Fleet access and anti-theft | Authenticated RKE, immobilizer, mechanical key fallback, optional fleet access logging; walk-away locking optional *(assumption)* | `StR-BODY-ACCESS-002`, `StR-BODY-ACCESS-005`, `REQ-BODY-DOOR-011`, `REQ-BODY-DOOR-013`, `REQ-BODY-DOOR-024`, `REQ-BODY-DOOR-026` |
| Load and closure durability | Reinforced front-door and cargo-door latches, door-ajar warning, high-cycle switch and latch diagnostics *(assumption)* | `StR-BODY-DOOR-001`, `StR-BODY-DOOR-002`, `StR-BODY-DOOR-005`, `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008` |
| Windows | Front power windows with anti-pinch; rear fixed or manual glazing *(assumption)* | `StR-BODY-WIN-001`, `StR-BODY-WIN-004`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-008`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002` |
| Visibility | Automatic low beam, lamp-out telltale, robust wiper park and stall protection, defrost/demist priority under load shedding | `StR-BODY-EXT-001`, `StR-BODY-EXT-003`, `StR-BODY-WIP-001`, `StR-BODY-WIP-003`, `StR-BODY-CLI-002`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-022`, `REQ-BODY-WIP-005`, `REQ-BODY-CLI-004` |
| Simplified comfort | Manual or basic automatic HVAC, manual durable seats, utility interior lighting, no ambient colour or massage *(assumption)* | `StR-BODY-CLI-001`, `StR-BODY-SEAT-001`, `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-SEAT-001`, `REQ-BODY-INT-001` |
| Power modes | Frequent stop-start, long idle, cold-crank resilience, parked quiescent-current control, load shedding before crank | `StR-BODY-PWR-001`..`StR-BODY-PWR-003`, `REQ-BODY-SYS-001`..`REQ-BODY-SYS-009`, `REQ-BODY-SYS-023`, `SCN-BODY-SYS-001`, `SCN-BODY-SYS-008` |
| ADAS and powertrain | Fleet-appropriate AEB, LKA and speed-limit support if fitted *(assumption)*; torque, gear and thermal management with high payload gross-weight calibration *(assumption)* | [ECU-ADAS-DC](../../../ecus/adas-domain-controller/README.md), `SWC-ADAS-VIF`, [ECU-PTW-VCU](../../../ecus/vehicle-control-unit/README.md), `SWC-VCU-TORQUE`, `SWC-VCU-GEAR` |
| Diagnostics and OTA | Workshop UDS over CAN and DoIP via gateway, fleet telematics reporting, signed OTA campaigns with power and rollback checks | `StR-BODY-PWR-004`, `StR-BODY-PWR-005`, `REQ-BODY-SYS-012`..`REQ-BODY-SYS-015`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`; [UDS services](../../03-platform/diagnostics/uds-services.md), [OTA platform](../../03-platform/ota/README.md) |

## 2. CAN/LIN-Heavy Topology Context

The central gateway terminates the diagnostic Ethernet link and routes between body CAN FD, chassis/powertrain CAN FD and LIN sub-buses commanded by the BCM. A single optional zone node may aggregate rear cargo loads and LIN sensors *(assumption)*. No central HPC is assumed for the base fleet configuration; a low-integration vehicle computer may be offered for telematics and OTA orchestration *(assumption)*.

```mermaid
flowchart LR
    subgraph EXT["Fleet and workshop interfaces"]
        TEST["Workshop tester - UDS on CAN or DoIP"]
        BACK["OEM fleet OTA backend"]
        TEL["Telematics unit - fleet status"]
    end
    subgraph CORE["Gateway and diagnostic routing"]
        GW["Central gateway - PDU router firewall"]
        ETH["Diagnostic Ethernet - DoIP - illustrative"]
    end
    subgraph BUSES["CAN FD segments - illustrative"]
        CANB["Body CAN FD - BCM door modules"]
        CANP["Powertrain and chassis CAN FD - VCU and braking"]
    end
    subgraph BODYEDGE["BCM and LIN sub-buses"]
        BCM["ECU-BODY-BCM - body logic master"]
        DDM["ECU-BODY-DDM - front door modules"]
        LIND["LIN - lighting drivers and rain light sensor"]
        LINH["LIN - HVAC panel and cargo switches"]
    end
    subgraph POWERTRAIN["Powertrain and ADAS"]
        VCU["ECU-PTW-VCU - torque and energy"]
        ADAS["ECU-ADAS-DC - optional fleet ADAS"]
    end
    TEST --> ETH
    BACK --> TEL
    TEL --> GW
    ETH --> GW
    GW <--> CANB
    GW <--> CANP
    CANB <--> BCM
    CANB <--> DDM
    CANP <--> VCU
    CANP <--> ADAS
    BCM --> LIND
    BCM --> LINH
    BCM <-->|"Hardwire wake and latch"| DDM
```

Topology notes *(assumption)*:

- CAN FD body and powertrain segments at 500 kbit/s arbitration and 2 Mbit/s data phase *(assumption)* with Classical CAN fallback where legacy modules remain; ISO 11898-2 selective wake-up supports parked sleep per `REQ-BODY-SYS-004`.
- LIN sub-buses at up to 20 kbit/s and 8-byte frames under ISO 17987; two LIN clusters *(illustrative)* for lighting/sensors and HVAC/cargo switches.
- Diagnostic Ethernet from the gateway carries DoIP (ISO 13400-2) and UDS (ISO 14229-1); LIN nodes use UDSonLIN (ISO 14229-7) routed through the BCM commander.

## 3. Feature Variant Deltas vs VAR-CEV-001

| Feature area | `VAR-CEV-001` baseline | `VAR-CVAN-001` delta | Canonical requirement and scenario |
|---|---|---|---|
| Body comfort | Four-door power windows, single-zone automatic HVAC, driver seat heating *(assumption)* | Front power windows only, manual or basic automatic HVAC, manual durable seats; reduced LIN node count *(assumption)* | `REQ-BODY-WIN-001`, `REQ-BODY-CLI-001`, `REQ-BODY-SEAT-001`, `SCN-BODY-WIN-001`, `SCN-BODY-CLI-001` |
| Closures | Conventional passenger-car latches | Reinforced cargo-door latches and high-cycle ajar warning; soft-close and power sliding door omitted *(assumption)* | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008`, `SCN-BODY-DOOR-001` |
| Access | Walk-away locking standard | Mechanical key and dead-fob fallback prioritized; walk-away locking optional *(assumption)* | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-024`, `SCN-BODY-DOOR-022`, `SCN-BODY-ACC-005`; [spec 001](../../../specs/001-walk-away-locking/spec.md) |
| Lighting | Automatic low beam with compact lamp set | Automatic low beam retained; lamp-out telltale, serviceability and load shedding emphasized; adaptive high beam omitted *(assumption)* | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-022`, `REQ-BODY-EXT-026`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-017`, `SCN-BODY-EXT-018`; [spec 002](../../../specs/002-auto-light-control/spec.md) |
| Windows | Four-door anti-pinch | Front anti-pinch retained with 100 N regulatory limit (variant threshold *(assumption)*); rear glazing fixed or manual | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `SCN-BODY-WIN-002`; [spec 003](../../../specs/003-anti-pinch-window/spec.md) |
| Power modes | Zonal partial networking *(assumption)* | CAN selective wake, after-run timers, cold-crank and low-voltage reset behaviour prioritized; fleet parked quiescence | `REQ-BODY-SYS-002`..`REQ-BODY-SYS-009`, `REQ-BODY-SYS-023`, `SCN-BODY-SYS-002`, `SCN-BODY-SYS-008` |
| Compute and network | Central HPC plus two zone gateways *(assumption)* | Central gateway with CAN FD and LIN heavy, no HPC in base fleet configuration *(assumption)* | `ECU-ZONE-ZCU`, [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md) |

## 4. Feature and ECU Allocation Flow

```mermaid
flowchart TD
    subgraph FEATURES["Fleet-oriented feature content"]
        C1["Cargo and front door latch monitoring"]
        C2["Automatic low beam and lamp-out telltale"]
        C3["Front window anti-pinch"]
        C4["Wiper park stall and defrost priority"]
        C5["Power-mode cold crank and load shedding"]
        C6["Workshop UDS and fleet OTA"]
    end
    subgraph SWCS["Canonical SWCs"]
        D1["SWC-BCM-DOOR and SWC-DDM-LOCK"]
        D2["SWC-BCM-LIGHT and SWC-LIGHT-DIAG"]
        D3["SWC-DDM-WIN"]
        D4["SWC-BCM-WIPER and SWC-BCM-PWR"]
        D5["SWC-BCM-PWR and SWC-ZC-POWER"]
        D6["SWC-BCM-DIAG and SWC-ZC-UPDATE"]
    end
    subgraph ECUS["ECUs and bus attachment"]
        E1["ECU-BODY-BCM - CAN FD master"]
        E2["ECU-BODY-DDM - front door modules"]
        E3["ECU-BODY-LIGHT - LIN driver"]
        E4["Central gateway - PDU router"]
        E5["ECU-PTW-VCU - CAN FD"]
    end
    C1 --> D1
    C2 --> D2
    C3 --> D3
    C4 --> D4
    C5 --> D5
    C6 --> D6
    D1 --> E2
    D2 --> E3
    D3 --> E2
    D4 --> E1
    D5 --> E1
    D6 --> E4
    E1 --> E4
    E2 --> E1
    E3 --> E1
    E5 --> E4
```

## 5. Diagnostic and OTA Implications

Fleet operation multiplies diagnostic and update cycles and raises the cost of a bricked or undrivable vehicle. The CAN/LIN-heavy topology has distinct consequences:

| Concern | Implication for `VAR-CVAN-001` | Canonical traceability |
|---|---|---|
| Diagnostic routing | DoIP terminates at the central gateway and is translated to UDS on CAN FD; LIN slaves use UDSonLIN through the BCM commander, so LIN diagnostic coverage is lower than CAN FD *(assumption)* | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-015`; [UDS services](../../03-platform/diagnostics/uds-services.md) |
| Secured writes and routines | Variant coding, actuator tests and configuration writes require SecurityAccess and session rules to prevent unauthorized fleet or aftermarket changes | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-029`, `SCN-BODY-SYS-014` |
| OTA campaign scope | Signed packages target BCM, door modules and powertrain ECUs over CAN FD; no HPC update domain in the base configuration *(assumption)*; staging uses gateway buffering | `REQ-BODY-SYS-030`, `SCN-BODY-SYS-030`, `StR-BODY-PWR-005`; [OTA platform](../../03-platform/ota/README.md) |
| Power and rollback | Updates run only when battery state and parked power state are sufficient; rollback or safe state is mandatory under UNECE R156 *(normative)* | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-030`; [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) |
| Fleet telemetry and uptime | DTC snapshot and healing, odometer-linked service intervals and low-voltage event logs support preventive maintenance *(assumption)* | `REQ-BODY-SYS-013`, `StR-BODY-PWR-004` |

```mermaid
sequenceDiagram
    participant FLEET as Fleet OTA backend
    participant TEL as Telematics unit
    participant GW as Central gateway
    participant BCM as ECU-BODY-BCM
    participant DDM as ECU-BODY-DDM
    FLEET->>TEL: Signed campaign offer and power policy
    TEL->>GW: Campaign manifest and compatibility check
    GW->>BCM: Staged package over CAN FD - illustrative
    BCM->>DDM: Staged segment over CAN FD - illustrative
    BCM-->>GW: Power sufficiency and parked state
    GW-->>TEL: Consent and activation window
    TEL->>GW: Activation command
    GW->>BCM: Activate and verify
    BCM->>DDM: Activate and report
    DDM-->>BCM: Version and DTC status
    BCM-->>GW: Success or rollback request
    GW-->>TEL: Campaign result report
```

## 6. Timing, ASIL and Hardware Assumptions

All figures below are *(illustrative)* or *(assumption)* and pending OEM HARA, TARA, bus-load simulation and bench measurement.

| Parameter | Value *(illustrative / assumption)* | Basis and verification owner |
|---|---|---|
| Body CAN FD arbitration / data phase | 500 kbit/s / 2 Mbit/s *(assumption)* | ISO 11898-1 capability; bus-load measurement pending |
| LIN rate and frame length | up to 20 kbit/s, 8 bytes *(assumption)* | ISO 17987 series; two LIN clusters *(illustrative)* |
| Automatic low-beam activation | 300 ms *(illustrative)* | [spec 002](../../../specs/002-auto-light-control/spec.md), `SCN-BODY-EXT-012` |
| Front window anti-pinch threshold | 100 N regulatory limit; variant threshold *(assumption)* | `REQ-BODY-WIN-002`, [spec 003](../../../specs/003-anti-pinch-window/spec.md) |
| Wake response to door or RKE event | 200 ms *(illustrative)* | `REQ-BODY-SYS-003`, `SCN-BODY-SYS-003`; OEM power-mode spec pending |
| Parked quiescent-current target | below 40 mA vehicle-level *(illustrative)* | `REQ-BODY-SYS-005`, `SCN-BODY-SYS-005`; fleet battery-drain target pending |
| UDS default first-response time | 50 ms P2Server_max *(normative)*; gateway routing margin *(assumption)* | ISO 14229-1, [UDS services](../../03-platform/diagnostics/uds-services.md) |
| ECU count in body scope | 1 BCM, 2 front door modules, 2 LIN lighting drivers, 1 HVAC panel, 1 gateway *(illustrative)* | Derived from [body ECUs and components](../../02-domains/body/02-ecus-and-components.md) |
| ASIL overview | Body QM baseline with ASIL B *(illustrative)* for front anti-pinch and E2E-protected signals; VCU and optional ADAS ASIL C/D *(illustrative)* | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-024`..`REQ-BODY-SYS-026`; OEM HARA pending |

## 7. Explicit Traceability to Canonical Records

| Layer | Canonical IDs | Where used in `VAR-CVAN-001` |
|---|---|---|
| Stakeholder needs | `StR-BODY-ACCESS-002`, `StR-BODY-ACCESS-005`, `StR-BODY-DOOR-001`, `StR-BODY-DOOR-002`, `StR-BODY-DOOR-005`, `StR-BODY-WIN-001`, `StR-BODY-WIN-004`, `StR-BODY-EXT-001`, `StR-BODY-EXT-003`, `StR-BODY-CLI-002`, `StR-BODY-CLI-004`, `StR-BODY-WIP-001`, `StR-BODY-WIP-003`, `StR-BODY-PWR-001`..`StR-BODY-PWR-005` | [stakeholder-needs.md](../../02-domains/body/04-requirements/stakeholder-needs.md); fleet focus and feature deltas |
| Body requirements | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-011`, `REQ-BODY-DOOR-013`, `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-024`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-022`, `REQ-BODY-EXT-026`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-008`, `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-004`, `REQ-BODY-WIP-005`, `REQ-BODY-SYS-001`..`REQ-BODY-SYS-015`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | [requirements-catalogue.md](../../02-domains/body/04-requirements/requirements-catalogue.md); ECU allocation, diagnostics and OTA |
| Body scenarios | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-022`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-017`, `SCN-BODY-EXT-018`, `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-CLI-001`, `SCN-BODY-SYS-001`..`SCN-BODY-SYS-008`, `SCN-BODY-SYS-014`, `SCN-BODY-SYS-030` | [body scenarios](../../02-domains/body/05-scenarios/README.md); verification targets |
| Feature specs | [001-walk-away-locking](../../../specs/001-walk-away-locking/spec.md), [002-auto-light-control](../../../specs/002-auto-light-control/spec.md), [003-anti-pinch-window](../../../specs/003-anti-pinch-window/spec.md) | Delta rows for access, lighting and front-window anti-pinch |
| Platform | [UDS services](../../03-platform/diagnostics/uds-services.md), [OTA platform](../../03-platform/ota/README.md), [power modes](../../01-vehicle-ee-architecture/power-modes.md) | Diagnostic and OTA implications, cold-crank and parked sleep behaviour |

## 8. Open Items

- OEM HARA and TARA to replace every *(illustrative)* ASIL and *(assumption)* timing and hardware value.
- Measured CAN FD bus load during simultaneous cargo-door, wiper, lighting and diagnostic activity.
- Fleet policy for OTA activation windows, rollback authority and workshop diagnostic security access.
- Determination of whether a rear zone node is justified by cargo wiring length or whether direct LIN from the BCM is sufficient.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Not every domain moves to Ethernet; low-bandwidth body functions commonly remain on CAN and LIN with gateway-mediated segmentation | [ITU-T X.1381 - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items); [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-26; normative guideline plus vendor position paper; the base `VAR-CVAN-001` CAN/LIN topology is *(assumption)* |
| UDS over CAN and LIN plus DoIP at the gateway is an established diagnostic architecture, with security controls required for writes and routines | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html); [ISO 13400-2 - DoIP](https://www.iso.org/standard/13400-2) | accessed 2026-12-26; normative standards |
| Software updates require authenticity, rollback or safe state, and sufficient power to complete and recover | [UNECE R156 - Software update and software update management system](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-26; normative regulation and standard; fleet campaign timing is *(assumption)* |
| Low-voltage, cold-crank and transient robustness are verified against standardized electrical load profiles | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) | accessed 2026-12-26; normative; variant voltage thresholds are *(assumption)* |

## References

1. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-26.
2. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
3. [ISO 14229-1:2026 - Road vehicles - Unified diagnostic services (UDS) - Part 1](https://www.iso.org/standard/87962.html) - accessed 2026-12-26.
4. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-26.
5. [ISO 13400-2 - DoIP](https://www.iso.org/standard/13400-2) - accessed 2026-12-26.
6. [UNECE R156 - Software update and software update management system](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) - accessed 2026-12-26.
7. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-26.
8. [ISO 16750-2:2023 - Road vehicles - Environmental conditions and tests for electrical and electronic equipment - Part 2: Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-26.
9. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html) - accessed 2026-12-26.
10. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
11. [ISO 26262-3:2018 - Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-26.
