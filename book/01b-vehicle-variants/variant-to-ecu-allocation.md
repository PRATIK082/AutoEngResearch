# Variant-to-ECU Allocation

**Layer:** `book/01b-vehicle-variants/`  
**Scope:** allocation of all 12 ECUs (eight canonical ECU packages plus four small-ECU packages) to `VAR-CEV-001`, `VAR-PSUV-001`, and `VAR-CVAN-001`, with role classification (HPC, zonal, gateway, domain controller, small ECU).  
**Status:** Draft baseline, 2026-12-26.  
**Related:** [Layer overview](README.md) - [Vehicle families](vehicle-families.md) - [Variant matrix](variant-matrix.md) - [Use-case coverage](variant-to-use-case-matrix.md) - [ECU and SWC catalogue](../../ecus/README.md) - [Body ECUs and components](../02-domains/body/02-ecus-and-components.md).

These 12 ECU IDs are the frozen pre-canonical legacy baseline owned by their packages under [ecus/](../../ecus/README.md); the 153-entry canonical SDV taxonomy is [ecu-master-catalogue.md](../01c-sdv-zonal-architecture/ecu-master-catalogue.md) with per-ID V-cycle dossiers under [book/01d-domain-ecu-vmodel/ecus/](../01d-domain-ecu-vmodel/ecus/README.md) and the crosswalk in [legacy-vs-vmodel-coverage-audit.md](../01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md). The eight original ECU packages are listed first; the four small-ECU packages introduced by [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) are `ECU-BODY-HLD` ([headlamp-driver](../../ecus/headlamp-driver/README.md)), `ECU-BODY-HVAC` ([hvac-panel](../../ecus/hvac-panel/README.md)), `ECU-BODY-RLS` ([rain-light-sensor](../../ecus/rain-light-sensor/README.md)), and `ECU-BODY-LWD` ([latch-window-driver](../../ecus/latch-window-driver/README.md)). All presence flags, network assignments, and safety notes are *(illustrative)* or *(assumption)*.

## 1. Role Taxonomy

| Role class | Engineering meaning | ECUs / packages in this taxonomy | Typical compute and network position *(illustrative)* |
|---|---|---|---|
| **HPC** | Vehicle-level high compute, mixed-criticality workloads, sensor fusion, graphics, central services | `ECU-ADAS-DC`, `ECU-IVI-CDC` | High-performance SoC with safety island and hypervisor on Ethernet backbone; Adaptive AUTOSAR / POSIX |
| **Zonal** | Physical rim aggregation of I/O, power distribution, and local bus termination | `ECU-ZONE-ZCU` | Lockstep MCU or mixed MCU/SoC at zone location; CAN FD and LIN edge, Ethernet uplink |
| **Gateway** | Protocol translation, routing, segmentation, partial networking, diagnostics and OTA relay | `ECU-ZONE-ZCU` (zonal gateway role in CEV/PSUV), `ECU-BODY-BCM` (body-to-CAN FD coordination in CVAN) | Gateway MCU with firewall rules and network management; CAN FD / LIN / Ethernet / DoIP |
| **Domain controller** | Feature ownership and coordination for one vehicle domain | `ECU-BODY-BCM`, `ECU-PTW-VCU` | Classic AUTOSAR on real-time MCU; CAN FD and LIN master channels |
| **Small ECU / smart actuator or sensor** | Local drive, sensing, HMI panel, or diagnosis close to the load | `ECU-BODY-DDM`, `ECU-BODY-SEAT`, `ECU-BODY-LIGHT`, `ECU-BODY-HLD`, `ECU-BODY-HVAC`, `ECU-BODY-RLS`, `ECU-BODY-LWD` | Cost-optimised MCU or LIN slave firmware; local H-bridge / PWM / current / Hall / optical sensing |

The boundary between "zonal" and "body domain controller" is pragmatic: [Bosch](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) describes zone controllers as largely geometrically oriented extended body domain controllers, and [book/01-vehicle-ee-architecture/domain-vs-zonal.md](../01-vehicle-ee-architecture/domain-vs-zonal.md) notes that the BCM may absorb some zone functions in a domain-based architecture.

## 2. Complete 12-ECU Allocation Matrix

Presence legend: **Yes** = allocated in the variant baseline; **Optional** = trim- or body-style-dependent *(assumption)*; **Role shift** = present with a different gateway or feature-ownership role. Network segments are *(illustrative)* and are detailed in [book/03b-networks/](../03b-networks/).

| ECU / Package | Role Class | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Primary Segment *(illustrative)* | SWCs / Controlled Functions | Safety, Security and Diagnostics Notes | Authoritative Link |
|---|---|---|---|---|---|---|---|---|
| `ECU-BODY-BCM` | Domain controller + body gateway (CVAN) | Yes - body logic master and LIN commander behind front zone | Yes - body feature owner behind zone gateway | Yes - body feature owner and service-facing coordinator | CAN FD body bus; LIN master sub-buses | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` | QM to B *(illustrative)*; UDS on CAN FD; `REQ-BODY-SYS-012`, `REQ-BODY-SYS-016` | [ecus/bcm/README.md](../../ecus/bcm/README.md) |
| `ECU-BODY-DDM` | Small ECU - door actuator controller | Yes - front doors; rear LIN slave | Yes - all doors with soft close and sliding-door drive | Yes - cab doors; cargo doors optional | Body/zone LIN or CAN FD; local H-bridge and Hall | `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG` | QM to B anti-pinch *(illustrative)*; [specs/003](../../specs/003-anti-pinch-window/spec.md) | [ecus/door-module/README.md](../../ecus/door-module/README.md) |
| `ECU-BODY-SEAT` | Small ECU - seat controller | Reduced - manual/heated seat or omitted *(assumption)* | Yes - memory, heating, ventilation, massage | Reduced - manual or heated cab seat | CAN FD or body LIN; local H-bridge, heater PWM, NTC | `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC` | QM to B unintended motion *(illustrative)*; `SCN-BODY-SEAT-003` | [ecus/seat-module/README.md](../../ecus/seat-module/README.md) |
| `ECU-BODY-LIGHT` | Small ECU - lighting power stage | Yes - LIN slave to BCM | Role shift - zone CAN FD or LIN slave | Yes - LIN slave to BCM | Body/zone LIN or CAN FD; PWM and high-side outputs | `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME`, `SWC-LIGHT-DIAG` | QM to B *(illustrative)*; open/short load diagnostics; [specs/002](../../specs/002-auto-light-control/spec.md) | [ecus/lighting-driver/README.md](../../ecus/lighting-driver/README.md) |
| `ECU-ZONE-ZCU` | Zonal controller + gateway | Yes - front and rear zone gateways, local power and NM | Yes - two or more zone controllers, rim I/O, gateway, OTA relay | Optional - single zone node for rear power distribution | CAN FD, LIN, 100/1000BASE-T1 Ethernet | `SWC-ZC-IO`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` | QM to B routing *(illustrative)*; partial networking; TC10 sleep | [ecus/zone-controller/README.md](../../ecus/zone-controller/README.md) |
| `ECU-ADAS-DC` | HPC - ADAS compute | Reduced - entry ADAS tier *(assumption)* | Yes - perception, fusion, planning, DMS | Optional - fleet safety package *(assumption)* | Automotive Ethernet sensors and backbone; CAN FD motion requests | `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS` | ASIL B to D / SOTIF *(illustrative; HARA and ISO 21448 pending)* | [ecus/adas-domain-controller/README.md](../../ecus/adas-domain-controller/README.md) |
| `ECU-PTW-VCU` | Domain controller - powertrain | Yes - EV torque and energy coordination | Yes - hybrid/EV torque and thermal | Yes - ICE/hybrid/EV torque, READY and crank | CAN FD / FlexRay / Ethernet powertrain segment | `SWC-VCU-TORQUE`, `SWC-VCU-GEAR`, `SWC-VCU-ENERGY`, `SWC-VCU-THERMAL` | ASIL C to D *(illustrative; powertrain HARA pending)* | [ecus/vehicle-control-unit/README.md](../../ecus/vehicle-control-unit/README.md) |
| `ECU-IVI-CDC` | HPC - cockpit and infotainment | Yes - entry cluster and HMI | Yes - high-end cluster, displays, audio | Yes - fleet HMI and service messages | Automotive Ethernet SOME/IP; CAN FD telltales; LVDS displays | `SWC-CDC-HMI`, `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV` | QM to A/B telltale display *(illustrative)*; hypervisor isolation | [ecus/cockpit-domain-controller/README.md](../../ecus/cockpit-domain-controller/README.md) |
| `ECU-BODY-HLD` | Small ECU - headlamp power stage | Yes - low beam, DRL, position lamp drive | Yes - matrix/ADB capable channels *(assumption)* | Yes - robust lamp drive and lamp-out feedback | Body/zone LIN or CAN FD; local PWM and current feedback | `SWC-HL-BEAM`, `SWC-HL-DIAG`; interfaces to `SWC-BCM-LIGHT` | QM to B *(illustrative)*; UN R48 / UN R149 / FMVSS No. 108 compliance; [specs/002](../../specs/002-auto-light-control/spec.md) | [ecus/headlamp-driver/README.md](../../ecus/headlamp-driver/README.md) |
| `ECU-BODY-HVAC` | Small ECU - climate HMI panel | Yes - single-zone panel | Yes - multi-zone panel and rear controls | Yes - cab panel with service diagnostics | HVAC LIN sub-bus or CAN FD | `SWC-HVAC-HMI`, `SWC-HVAC-CTRL`, `SWC-HVAC-DIAG` | QM *(assumption)*; `REQ-BODY-CLI-001`, `SCN-BODY-CLI-001` | [ecus/hvac-panel/README.md](../../ecus/hvac-panel/README.md) |
| `ECU-BODY-RLS` | Small ECU - optical sensor node | Yes - ambient light and rain sensing | Yes - sensor feeding zone and auto-light control | Yes - ambient light; rain sensing optional by trim | Dedicated sensor LIN to BCM or zone | `SWC-RLS-SENSE`, `SWC-RLS-DIAG`; `RlsAmbientLight` to `SWC-BCM-LIGHT` | QM; SOTIF sensing limits *(assumption)*; `SCN-BODY-EXT-012`, `SCN-BODY-WIP-003` | [ecus/rain-light-sensor/README.md](../../ecus/rain-light-sensor/README.md) |
| `ECU-BODY-LWD` | Small ECU - latch and window motor drive | Yes - four-door latch/window drive | Yes - all doors, soft-close and global close | Yes - cab doors; cargo-door latches optional | Body/zone LIN; local H-bridge, Hall and motor-current sense | `SWC-LWD-LATCH`, `SWC-LWD-WIN`, `SWC-LWD-DIAG`; interfaces to `SWC-DDM-LOCK` / `SWC-DDM-WIN` | ASIL A/B anti-pinch where fitted *(illustrative)*; [specs/003](../../specs/003-anti-pinch-window/spec.md) | [ecus/latch-window-driver/README.md](../../ecus/latch-window-driver/README.md) |

## 3. Variant-to-ECU Block View

**Figure - Role placement across the three variants.** HPC and zonal/gateway nodes sit on the backbone, domain controllers coordinate vehicle functions, and small ECUs terminate local sensors and actuators. Labels use all 12 canonical ECU IDs.

```mermaid
flowchart LR
    subgraph CEV["VAR-CEV-001 - entry zonal"]
        C_SMALL["Small ECUs - ECU-BODY-DDM ECU-BODY-SEAT ECU-BODY-LIGHT ECU-BODY-HLD ECU-BODY-HVAC ECU-BODY-RLS ECU-BODY-LWD"]
        C_BCM["Domain - ECU-BODY-BCM body logic master"]
        C_ZCU["Zonal and gateway - ECU-ZONE-ZCU front and rear"]
        C_VCU["Domain - ECU-PTW-VCU"]
        C_HPC["HPC - ECU-ADAS-DC and ECU-IVI-CDC"]
        C_SMALL --> C_BCM
        C_BCM --> C_ZCU
        C_VCU --> C_ZCU
        C_ZCU --> C_HPC
    end
    subgraph PSUV["VAR-PSUV-001 - high-integration zonal plus HPC"]
        P_SMALL["Small ECUs - DDM SEAT LIGHT HLD HVAC RLS LWD"]
        P_ZCU["Zonal and gateway - ECU-ZONE-ZCU"]
        P_BCM["Domain - ECU-BODY-BCM feature owner"]
        P_ETH["Ethernet backbone with TSN and SOME/IP"]
        P_HPC["HPC - ECU-ADAS-DC and ECU-IVI-CDC"]
        P_VCU["Domain - ECU-PTW-VCU"]
        P_SMALL --> P_ZCU
        P_BCM --> P_ZCU
        P_ZCU --> P_ETH
        P_ETH --> P_HPC
        P_VCU --> P_ETH
    end
    subgraph CVAN["VAR-CVAN-001 - domain-centralized serviceable"]
        V_BCM["Domain and body gateway - ECU-BODY-BCM"]
        V_SMALL["Small ECUs - serviceable nodes incl. ECU-BODY-HLD ECU-BODY-HVAC ECU-BODY-RLS ECU-BODY-LWD"]
        V_VCU["Domain - ECU-PTW-VCU"]
        V_GW["Gateway - service port isolation"]
        V_HPC["HPC - ECU-IVI-CDC fleet HMI"]
        V_SMALL --> V_BCM
        V_BCM --> V_GW
        V_VCU --> V_GW
        V_HPC --> V_GW
    end
```

## 4. Role Placement Decision Flow

**Figure - Why an ECU role is chosen for a function.** The decision is architecture- and safety-driven, not a claim that every OEM uses the same partition.

```mermaid
flowchart TD
    F["Function or load to allocate"]
    F --> Q1["High compute, graphics or sensor fusion?"]
    Q1 -->|"Yes"| HPC["HPC role - ADAS or cockpit domain"]
    Q1 -->|"No"| Q2["Physical rim I/O and local power aggregation?"]
    Q2 -->|"Yes - zonal platform"| ZCU["Zonal controller plus gateway role"]
    Q2 -->|"No"| Q3["Close to sensor or actuator with real-time loop?"]
    Q3 -->|"Yes"| SMALL["Small ECU / smart sensor or actuator"]
    Q3 -->|"No"| Q4["Cross-domain coordination or bus master?"]
    Q4 -->|"Yes"| DOM["Domain controller or gateway role"]
    Q4 -->|"No"| SMALL
    HPC --> ISO["Freedom-from-interference and HARA evidence"]
    ZCU --> ISO
    SMALL --> ISO
    DOM --> ISO
```

## 5. Cross-Layer Consistency Rules

- Each variant row in [variant-matrix.md](variant-matrix.md) lists only ECUs present in that variant's column here.
- Each `UC-VEH-*` use case in [variant-to-use-case-matrix.md](variant-to-use-case-matrix.md) resolves to an owning ECU in this table.
- Gateway and segment details (routing rules, signal/service maps, timing budgets, security zones) belong to [book/03b-networks/](../03b-networks/); this page states only allocation.
- The four small-ECU packages are governed by [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md); cite their canonical `ECU-BODY-HLD`, `ECU-BODY-HVAC`, `ECU-BODY-RLS`, and `ECU-BODY-LWD` IDs and link to their own packages rather than redefining their SWCs here.

## 6. Open Questions

- Does `ECU-ZONE-ZCU` replace or coexist with `ECU-BODY-BCM` in top-trim `VAR-PSUV-001`?
- Which small-ECU functions are integrated into `ECU-BODY-DDM` or `ECU-BODY-LIGHT` for `VAR-CEV-001` cost reduction, versus kept as separate replaceable nodes in `VAR-CVAN-001`?
- What are the measured bus-load and quiescent-current effects of four additional small ECUs per variant?
- How do HPC safety-island and zonal safety-island partitions map to the illustrative ASIL targets in [variant-matrix.md](variant-matrix.md)?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Zone controllers aggregate body I/O and power and act as gateways toward the Ethernet backbone, while central HPCs host high compute | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/), [Infineon/Continental zone-control press release](https://www.infineon.com/press-release/2023/infatv202303-080) | accessed 2026-12-25; vendor position paper and press release |
| Body sub-ECUs such as lighting drivers, rain/light sensors, HVAC panels, and latch/window drives sit on LIN or CAN FD at the rim | [Body Domain ECUs and Components](../02-domains/body/02-ecus-and-components.md), [LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) | accessed 2026-12-25; local catalogue plus normative / consortium bus specifications; per-variant placement is *(illustrative)* |
| Mixed-criticality HPC consolidation requires freedom-from-interference evidence and a HARA-based ASIL allocation | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | accessed 2026-12-25; normative; all per-variant ASIL numbers remain *(illustrative)* |

## References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
2. [Infineon/Continental - Zone control units press release](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-25.
3. [LIN Specification Package Revision 2.2A - LIN Consortium](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25.
4. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html) - accessed 2026-12-25.
5. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
6. [ISO 26262-9:2018 - ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) - accessed 2026-12-25.
