# ECU and SWC Catalogue

**Layer:** `ecus/` (ECU -> SWC -> use cases -> working concept -> traceability)  
**Status:** Frozen pre-canonical legacy baseline (2026-12-25)  
**Related:** Spec Kit + V-Model playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - [ECU template](../templates/ecu-template.md) - [153-entry canonical catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) - [legacy-vs-V-Model coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md) - [SWC template](../templates/swc-template.md) - [Use-case template](../templates/use-case-template.md) - [Body requirements](../book/02-domains/body/04-requirements/requirements-catalogue.md)

This catalogue is the entry point to the ECU layer. The [book](../book/02-domains/body/04-requirements/README.md) layer owns the domain-first narrative: vehicle features, system functions, body requirements (`REQ-BODY-*`), and body scenarios (`SCN-BODY-*`). The `ecus/` layer owns the ECU and software-component view: which ECU hosts which SWC, which ports and interfaces it exposes, how it behaves in normal and fault conditions, and how its requirements trace back to the body domain.

The BCM (`ECU-BODY-BCM`) is the first deep-dive ECU in this repository and is documented in full under [`ecus/bcm/`](bcm/README.md). The other seven cross-domain ECUs plus four small body/sensor ECUs complete the catalogue. All twelve ECU folders have a `README.md`, architecture, working concept, requirements trace and level-chain document. The body component map is in [Body Domain ECUs and Components](../book/02-domains/body/02-ecus-and-components.md); feature-level V-Model specifications are published under `specs/` ([001 walk-away locking](../specs/001-walk-away-locking/spec.md), [002 auto light control](../specs/002-auto-light-control/v-model/requirements.md), [003 anti-pinch window](../specs/003-anti-pinch-window/spec.md)).

These 12 ECU IDs and 43 SWCs are **pre-canonical legacy identifiers**. Their exact mapping to the 153 canonical IDs is recorded in [legacy-vs-V-Model coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md) section 3.1; committed upgraded dossiers are linked in section 3.3 and tracked in [COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md).

| Legacy ECU ID | Canonical successor ID(s) |
|---|---|
| `ECU-BODY-BCM` | `ECU-BD-BCM` |
| `ECU-BODY-DDM` | `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR` |
| `ECU-BODY-SEAT` | `ECU-BD-SEAT`, `ECU-BD-SCM-D/P/R` |
| `ECU-BODY-LIGHT` | `ECU-BD-LCM`, `ECU-BD-IL`, `ECU-BD-AMB` |
| `ECU-ZONE-ZCU` | `ECU-ZC-REF`, `ZCU-FL/FR/RL/RR` |
| `ECU-ADAS-DC` | `ECU-AD-DC`, `HPC-ADAS` |
| `ECU-PTW-VCU` | `ECU-PT-VCU` |
| `ECU-IVI-CDC` | `ECU-IF-CDC` |
| `ECU-BODY-HLD` | `ECU-BD-HLD-L/R` |
| `ECU-BODY-HVAC` | `ECU-BD-HVAC`, `ECU-BD-CLIM-Z` |
| `ECU-BODY-RLS` | `ECU-BD-RLS` |
| `ECU-BODY-LWD` | `ECU-BD-DCM-FL/FR/RL/RR` |

## 1. ECU Catalogue

| ECU ID | Domain | Role | Platform (illustrative) | Key Interfaces | Canonical ID(s) | SWCs | ASIL range (illustrative) | README |
|---|---|---|---|---|---|---|---|---|
| `ECU-BODY-BCM` | Body | Body control module: lighting coordination, door/access supervision, wiper/washer, body power modes, sleep/wake, UDS diagnostics | Classic AUTOSAR on dual-core lockstep MCU (Infineon AURIX TC3xx class), CAN FD + LIN master, SBC with low-power modes | CAN FD (body/zone bus, ISO 11898-2), LIN master (lighting driver, RLS, wiper ECU), hardwired switches, KL30/KL15, UDS over CAN FD (ISO 14229-1 / ISO 15765-2) | `ECU-BD-BCM` | [SWC-BCM-LIGHT](bcm/swcs/SWC-BCM-LIGHT.md), [SWC-BCM-DOOR](bcm/swcs/SWC-BCM-DOOR.md), [SWC-BCM-WIPER](bcm/swcs/SWC-BCM-WIPER.md), [SWC-BCM-PWR](bcm/swcs/SWC-BCM-PWR.md), [SWC-BCM-DIAG](bcm/swcs/SWC-BCM-DIAG.md) | QM to B (lighting, door, wiper, power features; some QM) | [ecus/bcm/README.md](bcm/README.md) |
| `ECU-BODY-DDM` | Body | Door module: latch and lock motor drive, door ajar and lock-state sensing, window lift with anti-pinch, mirror adjustment where integrated | Classic AUTOSAR on lockstep MCU or cost-optimised 32-bit MCU with LIN/CAN FD, local H-bridge drives, Hall/current sensing | CAN FD (lock/unlock commands, status), LIN (window switch, mirror switch, ambient lamps), hardwired latch/handle switches, motor H-bridges | `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR` | [SWC-DDM-LOCK](door-module/swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](door-module/swcs/SWC-DDM-WIN.md), [SWC-DDM-MIR](door-module/swcs/SWC-DDM-MIR.md), [SWC-DDM-DIAG](door-module/swcs/SWC-DDM-DIAG.md) | QM to B (anti-pinch window control ASIL B illustrative; locking QM security-relevant) | [ecus/door-module/README.md](door-module/README.md) |
| `ECU-BODY-SEAT` | Body | Seat module: seat position adjustment, memory recall, heating, ventilation, massage, lumbar support, easy entry/exit, occupant detection interface | Classic AUTOSAR or AUTOSAR-less RTOS on 32-bit MCU with LIN slave and local H-bridges, seat heater PWM drivers | LIN (seat switch panel, motor commands), CAN FD (memory/easy-entry commands, status), hardwired occupant detection and belt switch inputs | `ECU-BD-SEAT`, `ECU-BD-SCM-D/P/R` | [SWC-SEAT-POS](seat-module/swcs/SWC-SEAT-POS.md), [SWC-SEAT-MEM](seat-module/swcs/SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](seat-module/swcs/SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](seat-module/swcs/SWC-SEAT-OCC.md) | QM to B (seat motion/obstruction protection illustrative; comfort QM) | [ecus/seat-module/README.md](seat-module/README.md) |
| `ECU-BODY-LIGHT` | Body | Lighting driver: exterior and interior lamp power stages (LED driver, PWM, high-side switches), open/short load diagnostics, LIN slave to BCM | LIN slave lighting controller or smart LED driver IC cluster with local MCU; CAN FD variant for zonal lighting | LIN (lamp commands, status/failure feedback), CAN FD variant (zone lighting requests), hardwired lamp outputs, current/voltage feedback | `ECU-BD-LCM`, `ECU-BD-IL`, `ECU-BD-AMB` | [SWC-LIGHT-BEAM](lighting-driver/swcs/SWC-LIGHT-BEAM.md), [SWC-LIGHT-TURN](lighting-driver/swcs/SWC-LIGHT-TURN.md), [SWC-LIGHT-WELCOME](lighting-driver/swcs/SWC-LIGHT-WELCOME.md), [SWC-LIGHT-DIAG](lighting-driver/swcs/SWC-LIGHT-DIAG.md) | QM to B (lamp drive and failure detection illustrative) | [ecus/lighting-driver/README.md](lighting-driver/README.md) |
| `ECU-ZONE-ZCU` | Body / Zone | Zone controller: zonal I/O aggregation, power distribution switching, body bus routing to central compute, partial-networking gateway, OTA relay | Classic AUTOSAR (or mixed Classic + Adaptive island) on lockstep MCU/SoC, CAN FD, LIN, automotive Ethernet (IEEE 802.3), smart fuses | CAN FD (zone/body bus), automotive Ethernet (backbone to HPC/cockpit, DoIP path per ISO 13400-2), LIN, hardwired zone loads and wake inputs | `ECU-ZC-REF`, `ZCU-FL/FR/RL/RR` | [SWC-ZC-IO](zone-controller/swcs/SWC-ZC-IO.md), [SWC-ZC-GATEWAY](zone-controller/swcs/SWC-ZC-GATEWAY.md), [SWC-ZC-POWER](zone-controller/swcs/SWC-ZC-POWER.md), [SWC-ZC-UPDATE](zone-controller/swcs/SWC-ZC-UPDATE.md) | QM to B (gateway/power distribution safety island illustrative) | [ecus/zone-controller/README.md](zone-controller/README.md) |
| `ECU-ADAS-DC` | ADAS | ADAS domain controller: sensor fusion, perception, planning, vehicle motion request generation, SOTIF-relevant functions | Adaptive AUTOSAR on high-performance SoC with safety island/MCU, automotive Ethernet, CAN FD | Automotive Ethernet (sensors, backbone, SOME/IP), CAN FD (motion requests, lighting/warning requests via gateway), hardwired safety paths | `ECU-AD-DC`, `HPC-ADAS` | [SWC-ADAS-PERCEPT](adas-domain-controller/swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](adas-domain-controller/swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](adas-domain-controller/swcs/SWC-ADAS-VIF.md), [SWC-ADAS-DMS](adas-domain-controller/swcs/SWC-ADAS-DMS.md) | ASIL B to D (illustrative; per ADAS safety concept) | [ecus/adas-domain-controller/README.md](adas-domain-controller/README.md) |
| `ECU-PTW-VCU` | Powertrain | Vehicle control unit: torque coordination, vehicle power mode and READY/crank arbitration, charging state, speed source for body and ADAS | Classic AUTOSAR on lockstep MCU with FlexRay/CAN FD/Ethernet options, functional-safety island | CAN FD / FlexRay (powertrain/chassis), automotive Ethernet, hardwired ignition/start inputs | `ECU-PT-VCU` | [SWC-VCU-TORQUE](vehicle-control-unit/swcs/SWC-VCU-TORQUE.md), [SWC-VCU-GEAR](vehicle-control-unit/swcs/SWC-VCU-GEAR.md), [SWC-VCU-ENERGY](vehicle-control-unit/swcs/SWC-VCU-ENERGY.md), [SWC-VCU-THERMAL](vehicle-control-unit/swcs/SWC-VCU-THERMAL.md) | ASIL C to D (illustrative; per powertrain safety concept) | [ecus/vehicle-control-unit/README.md](vehicle-control-unit/README.md) |
| `ECU-IVI-CDC` | Cockpit / Infotainment | Cockpit domain controller: instrument cluster, telltales/HMI, infotainment, audio, user settings that feed body SWCs | Adaptive AUTOSAR with hypervisor (cluster + infotainment VMs) on high-performance SoC, automotive Ethernet, CAN FD | Automotive Ethernet (SOME/IP to HPC/zone controller), CAN FD (telltale requests, HMI settings, status), LVDS/display links | `ECU-IF-CDC` | [SWC-CDC-HMI](cockpit-domain-controller/swcs/SWC-CDC-HMI.md), [SWC-CDC-VSTATE](cockpit-domain-controller/swcs/SWC-CDC-VSTATE.md), [SWC-CDC-AUDIO](cockpit-domain-controller/swcs/SWC-CDC-AUDIO.md), [SWC-CDC-NAV](cockpit-domain-controller/swcs/SWC-CDC-NAV.md) | QM to A/B (telltale/warning display illustrative) | [ecus/cockpit-domain-controller/README.md](cockpit-domain-controller/README.md) |
| `ECU-BODY-HLD` | Body | Headlamp driver: beam/power LED stages, open/short load diagnostics, welcome lighting, thermal derating | LIN or CAN FD smart LED driver with local current/thermal feedback | LIN/CAN FD from BCM or zone controller, hardwired lamp outputs, current/temperature feedback | `ECU-BD-HLD-L/R` | [SWC-HL-BEAM](headlamp-driver/swcs/SWC-HL-BEAM.md), [SWC-HL-DIAG](headlamp-driver/swcs/SWC-HL-DIAG.md) | QM to B (illustrative; pending HARA) | [ecus/headlamp-driver/README.md](headlamp-driver/README.md) |
| `ECU-BODY-HVAC` | Body | HVAC panel: climate control HMI, blower/temperature/air-flap requests, diagnostics | Classic AUTOSAR or RTOS on cost-optimised 32-bit MCU with LIN/CAN FD | LIN to HVAC actuator module, CAN FD to BCM/zone controller, hardwired panel keys and display | `ECU-BD-HVAC`, `ECU-BD-CLIM-Z` | [SWC-HVAC-CTRL](hvac-panel/swcs/SWC-HVAC-CTRL.md), [SWC-HVAC-HMI](hvac-panel/swcs/SWC-HVAC-HMI.md), [SWC-HVAC-DIAG](hvac-panel/swcs/SWC-HVAC-DIAG.md) | QM (illustrative) | [ecus/hvac-panel/README.md](hvac-panel/README.md) |
| `ECU-BODY-RLS` | Body | Rain/light sensor: ambient lux and rain sensing, invalid-signal handling, low-power sleep/wake | Optical front end + low-power MCU, LIN slave to BCM (CAN FD variant) | LIN (lux/rain reports, invalid sentinel `0xFFFF`), hardwired wake, UDS over LIN | `ECU-BD-RLS` | [SWC-RLS-SENSE](rain-light-sensor/swcs/SWC-RLS-SENSE.md), [SWC-RLS-DIAG](rain-light-sensor/swcs/SWC-RLS-DIAG.md) | QM to A provisional (illustrative; pending HARA) | [ecus/rain-light-sensor/README.md](rain-light-sensor/README.md) |
| `ECU-BODY-LWD` | Body | Latch/window driver: latch motor and lock actuator drive, window lift with anti-pinch supervision, local diagnostics | Classic AUTOSAR or RTOS on 32-bit MCU with H-bridge, Hall/current sensing, LIN/CAN FD | LIN/CAN FD from BCM/DDM, hardwired latch and window switches, motor H-bridges | `ECU-BD-DCM-FL/FR/RL/RR` | [SWC-LWD-LATCH](latch-window-driver/swcs/SWC-LWD-LATCH.md), [SWC-LWD-WIN](latch-window-driver/swcs/SWC-LWD-WIN.md), [SWC-LWD-DIAG](latch-window-driver/swcs/SWC-LWD-DIAG.md) | QM to B (anti-pinch illustrative; pending HARA) | [ecus/latch-window-driver/README.md](latch-window-driver/README.md) |

**Notes on the table.**

- The **SWCs** column lists the SWC pages published in each sibling ECU folder in this wave; each ECU's own README is authoritative for its SWC inventory, and this column should be refreshed if a sibling agent renames or adds an SWC.
- Platform, memory, SWC counts and ASIL ranges are **illustrative reference choices**, not vendor claims. Each ECU's own README carries the sourced evidence and the open questions for its hardware baseline.
- `ECU-BODY-DDM`, `ECU-BODY-SEAT` and `ECU-BODY-LIGHT` are body-domain actuator controllers. The BCM is their command counterpart; they retain local actuation, current/Hall sensing and local fault reaction, and the BCM never drives door, seat or lamp loads directly in this reference architecture (the BCM keeps hardwired telltale and washer-pump outputs only).
- The zone controller is shown as a separate `ECU-ZONE-ZCU` because `Task.md` requires the body ECU and component map to include it. In a domain-based body architecture the BCM may absorb some zone functions; in a zonal architecture the zone controller owns the physical I/O and power switching while the BCM remains the body feature owner. See [Domain vs zonal](../book/01-vehicle-ee-architecture/domain-vs-zonal.md).
- `ECU-ADAS-DC`, `ECU-PTW-VCU` and `ECU-IVI-CDC` are included so the catalogue spans every vehicle domain that exchanges signals with the body ECUs. They are documented in their own folders (folders under `ecus/` were created in the same wave).

## 2. System Context Diagram

The diagram below is the **illustrative reference context** for the original eight ECUs. This diagram shows 8 of the 12 legacy packages; see the [153-entry canonical catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) for the canonical target topology. It shows the main interaction paths that matter to the body domain; it is not a complete wiring or network topology. See [variant-to-network overview](../diagrams/variant-to-network-overview.md) for the twelve-ECU, three-variant view. Solid arrows carry the signal direction; the label names the protocol and the principal content.

```mermaid
flowchart LR
    subgraph CENTRAL["Central compute and propulsion"]
        VCU["ECU-PTW-VCU Vehicle Control Unit"]
        ADAS["ECU-ADAS-DC ADAS Domain Controller"]
        CDC["ECU-IVI-CDC Cockpit Domain Controller"]
    end
    subgraph BODYNET["Zonal and body network"]
        ZCU["ECU-ZONE-ZCU Zone Controller"]
        BCM["ECU-BODY-BCM Body Control Module"]
        DDM["ECU-BODY-DDM Door Module"]
        SEAT["ECU-BODY-SEAT Seat Module"]
        LIGHT["ECU-BODY-LIGHT Lighting Driver"]
    end
    VCU -->|"CAN FD: vehicle power mode, speed, charging"| BCM
    VCU -->|"CAN FD: power mode request, READY, charging"| ZCU
    BCM -->|"CAN FD: lock/unlock/alarm commands"| DDM
    DDM -->|"CAN FD: latch, ajar, lock and window status"| BCM
    BCM -->|"LIN: exterior lighting commands"| LIGHT
    LIGHT -->|"LIN: lamp status and open-load feedback"| BCM
    BCM -->|"CAN FD: seat request and status"| SEAT
    BCM <-->|"CAN FD: body power mode and zone status"| ZCU
    BCM -->|"CAN FD: telltales, door ajar, warnings"| CDC
    CDC -->|"CAN FD: HMI light and lock settings"| BCM
    ADAS -->|"CAN FD: lighting and warning requests"| ZCU
    ZCU -->|"CAN FD: routed requests and wake frames"| BCM
```

**Reading the diagram.**

- The BCM is the **body feature owner**: it arbitrates lighting, access, wiper and power-mode logic and sends commands to the door, seat and lighting controllers.
- The door and seat modules are **CAN FD nodes** on the body/zone bus in this reference architecture. The lighting driver is a **LIN slave** under the BCM's LIN master in the baseline; CAN FD lighting drivers can replace it where a zone controller drives lamps directly (see the BCM README and [lighting driver](lighting-driver/README.md)).
- The zone controller carries the power and network backbone. It distributes the body power mode, routes frames between the body bus and central compute, and can hold individual zones asleep using partial networking ([AUTOSAR CAN NM](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf), accessed 2026-12-25).
- Signal content, cycle times and timeouts are defined in the individual ECU and SWC interface tables. In the BCM they use `IF-BCM-<SWC>-NNN` identifiers.

## 3. Navigation Guide

### 3.1 Layer model

```text
Vehicle feature (Task.md, book/02-domains/body/)
  -> System function page (book/02-domains/body/03-functions/)
    -> Body requirement REQ-BODY-<FUNC>-NNN and body scenario SCN-BODY-<FUNC>-NNN
      -> ECU / SWC allocation (this catalogue, ecus/<ecu>/README.md)
        -> SWC requirement REQ-BCM-<SWC>-NNN, scenario SCN-BCM-<SWC>-NNN,
           use case UC-BCM-<SWC>-NNN, interface IF-BCM-<SWC>-NNN
          -> Working concept and traceability (ecus/bcm/*.md)
            -> Feature-level V-Model artifacts (specs/NNN-feature/v-model/ legacy body flagships 001..003; canonical flagship V-cycles 101..103 in book/01d-domain-ecu-vmodel/specs/)
```

### 3.2 What each ECU folder contains

| File | Purpose | Template / convention |
|---|---|---|
| `README.md` | ECU role, variants, I/O, network interfaces, power modes, safety/security, diagnostics, SWC inventory, open questions | [templates/ecu-template.md](../templates/ecu-template.md) |
| `architecture.md` | Layered software architecture, SWC interactions, interface table, scheduling and memory, startup/shutdown | Playbook section 7 |
| `working-concept.md` | Deep-dive ECUs only: power budget, pin/interface budget, timing, diagrams for a featured behaviour, degradation | Playbook section 7 |
| `swcs/SWC-<ECU>-<NAME>.md` | One software component: purpose, ports, state machine, sequence diagram, use cases, requirements, scenarios, error handling, verification, traceability | [templates/swc-template.md](../templates/swc-template.md) |
| `requirements-trace.md` | SWC requirement -> body requirement -> scenario -> test, with coverage gaps | Playbook section 7 |

### 3.3 Start here

| If you want to understand... | Read |
|---|---|
| The body feature narrative and mandatory examples | [Body domain README](../book/02-domains/body/README.md), [body ECUs and components](../book/02-domains/body/02-ecus-and-components.md), [body requirements catalogue](../book/02-domains/body/04-requirements/requirements-catalogue.md), [stakeholder needs](../book/02-domains/body/04-requirements/stakeholder-needs.md), [body traceability](../book/02-domains/body/04-requirements/traceability.md) |
| The BCM as the body hub | [ecus/bcm/README.md](bcm/README.md), [BCM architecture](bcm/architecture.md), [BCM working concept](bcm/working-concept.md), [BCM requirements trace](bcm/requirements-trace.md) |
| Lighting coordination and auto light control | [SWC-BCM-LIGHT](bcm/swcs/SWC-BCM-LIGHT.md), body [exterior lighting](../book/02-domains/body/03-functions/exterior-lighting.md), [interior lighting](../book/02-domains/body/03-functions/interior-lighting.md), feature [auto light control V-Model requirements](../specs/002-auto-light-control/v-model/requirements.md) |
| Locking, walk-away locking, alarm and ajar monitoring | [SWC-BCM-DOOR](bcm/swcs/SWC-BCM-DOOR.md), body [door control](../book/02-domains/body/03-functions/door-control.md), [access and security](../book/02-domains/body/03-functions/access-and-security.md), feature [walk-away locking spec](../specs/001-walk-away-locking/spec.md) |
| Wipers and washers | [SWC-BCM-WIPER](bcm/swcs/SWC-BCM-WIPER.md), body [wiper and washer](../book/02-domains/body/03-functions/wiper-and-washer.md) |
| Power modes, sleep/wake and quiescent current | [SWC-BCM-PWR](bcm/swcs/SWC-BCM-PWR.md), [power modes](../book/01-vehicle-ee-architecture/power-modes.md) |
| UDS, DTCs, routines and update coordination | [SWC-BCM-DIAG](bcm/swcs/SWC-BCM-DIAG.md), [UDS services](../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../book/03-platform/diagnostics/dtc-and-dem.md) |
| Doors, seat and lighting hardware allocation | [door module](door-module/README.md), [seat module](seat-module/README.md), [lighting driver](lighting-driver/README.md) |
| Zonal backbone and routing | [zone controller](zone-controller/README.md), [domain vs zonal](../book/01-vehicle-ee-architecture/domain-vs-zonal.md), [gateways and networks](../book/01-vehicle-ee-architecture/gateways-and-networks.md) |
| Legacy body-domain flagship V-cycles (001..003) | [walk-away locking 001](../specs/001-walk-away-locking/spec.md), [auto light control 002](../specs/002-auto-light-control/v-model/requirements.md), [anti-pinch window 003](../specs/003-anti-pinch-window/spec.md), [canonical flagship V-cycles 101..103](../book/01d-domain-ecu-vmodel/specs/README.md), [coverage manifest](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) |

### 3.4 ID conventions used in this layer

| Entity | Pattern | BCM example |
|---|---|---|
| ECU | `ECU-<DOMAIN>-<CODE>` | `ECU-BODY-BCM` |
| SWC | `SWC-<ECU>-<NAME>` | `SWC-BCM-LIGHT` |
| SWC requirement | `REQ-<ECU>-<SWC>-NNN` | `REQ-BCM-LIGHT-001` |
| SWC scenario | `SCN-<ECU>-<SWC>-NNN` | `SCN-BCM-LIGHT-001` |
| SWC use case | `UC-<ECU>-<SWC>-NNN` | `UC-BCM-LIGHT-001` |
| Interface or signal group | `IF-<ECU>-<SWC>-NNN` | `IF-BCM-LIGHT-001` |

Authoritative ID rules and validator expectations are in the playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). ID namespaces are layer-scoped: `REQ-BODY-*` are owned by `book/02-domains/body/`; legacy `ecus/` SWC IDs and canonical `REQ-<DOM>-<CAT>-NNN` IDs are distinct namespaces cross-linked in [the coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md). `REQ-BODY-*` IDs are never redefined in `ecus/`; the ECU layer only references them.

### 3.5 Status and ownership

| Folder | Status | Owner |
|---|---|---|
| `ecus/README.md` | Frozen pre-canonical legacy baseline (this catalogue) | Wave C - ECU catalogue agent |
| `ecus/bcm/` | Complete: README, architecture, working concept, 5 SWCs, traceability | Wave C - BCM agent |
| `ecus/door-module/`, `ecus/seat-module/`, `ecus/lighting-driver/` | README and SWCs published by sibling Wave C agents | Sibling Wave C agents |
| `ecus/zone-controller/`, `ecus/adas-domain-controller/`, `ecus/cockpit-domain-controller/`, `ecus/vehicle-control-unit/` | README and SWCs published by sibling Wave C agents | Sibling Wave C agents |
| `ecus/headlamp-driver/`, `ecus/hvac-panel/`, `ecus/rain-light-sensor/`, `ecus/latch-window-driver/` | Frozen pre-canonical legacy baseline: README, architecture, working concept, requirements trace, level-chain and SWC pages (four-layer expansion) | Four-layer expansion agents |
| `book/01d-domain-ecu-vmodel/ecus/` | Authoritative 153-ID dossiers; see [COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) | Complete-153-ECU-V-cycle orchestration |

All twelve ECU folders have a published `README.md` and level-chain document.

## 4. References and Reality Cross-Check

### References

- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25).
- [AUTOSAR Specification of CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) (accessed 2026-12-25).
- [AUTOSAR Layered Software Architecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-25).
- [ISO 11898-2:2026 CAN high-speed physical medium attachment](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [LIN Consortium standards (LIN 2.x and ISO 17987 series)](https://lin-cia.org/standards) (accessed 2026-12-25).
- [ISO 14229-1:2026 UDS application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-2:2021 session layer](https://www.iso.org/standard/77322.html) (accessed 2026-12-25).
- [ISO 13400-2:2025 DoIP](https://www.iso.org/standard/13400-2) (accessed 2026-12-25).
- [Infineon AURIX TC3xx product family](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) (accessed 2026-12-25).
- [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) and [ISO 26262-9:2018 ASIL-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
- [ISO/SAE 21434:2021 cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25).
- [UNECE Regulation No. 155 (cybersecurity)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UNECE Regulation No. 156 (software update)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| A body controller can be built on a Classic AUTOSAR stack with CAN FD and LIN | AUTOSAR Classic Platform defines the layered software architecture (BSW, RTE, SWCs) used by body ECUs ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [Layered Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), accessed 2026-12-25); CAN FD is standardised in ISO 11898-2:2026 and LIN in the ISO 17987 series / LIN 2.x ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [LIN standards](https://lin-cia.org/standards), accessed 2026-12-25) | The specific MCU, core count and memory in the table are illustrative reference choices, not a vendor claim |
| Dual-core lockstep MCUs are used for safety-related automotive control | Infineon positions the AURIX TC3xx family for automotive safety and security applications with lockstep cores ([Infineon AURIX TC3xx](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx), accessed 2026-12-25) | Used only as an illustrative MCU class; the actual part is an OEM/Tier-1 sourcing decision |
| Body features need ASIL allocation per function, not per ECU | ISO 26262-3 requires HARA and ASIL assignment per hazardous event, and ISO 26262-9 covers ASIL-tailored decomposition and coexistence of elements ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25) | The "QM to B" range in the table is an illustrative planning envelope; the authoritative allocation is in each body function's HARA |
| Zonal controllers own power distribution and gateway functions | The repository's [domain vs zonal](../book/01-vehicle-ee-architecture/domain-vs-zonal.md) page compares both architectures; OEM/industry sources cited there describe zonal aggregation of power and I/O | The reference context diagram is one illustrative topology; production vehicles differ in how many zone controllers they use and where the BCM sits |
| Automotive cybersecurity and software updates need a managed process | UNECE R155 and R156 require a certified CSMS and SUMS; ISO/SAE 21434 defines the engineering process ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25) | Each ECU page that touches external interfaces carries its own TARA/security section |

## 5. Canonical 172-ID coverage (post-2026-12-27 expansion)

The 12 packages above are the frozen pre-canonical rich-package examples. The complete canonical 172-ID ECU/vECU/ZCU/HPC set is covered by 01d single-file V-cycle dossiers:

- Coverage audit and per-ID matrix: [ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md](../docs/ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md)
- Authoritative 172-ID dossiers: [book/01d-domain-ecu-vmodel/ecus/](../book/01d-domain-ecu-vmodel/ecus/README.md)
- Canonical catalogue: [ecu-master-catalogue.md](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) + [addendum 2026](../book/01c-sdv-zonal-architecture/ecu-master-catalogue-addendum-2026.md)
- Vehicle-program concepts (homologation, safety/cyber case, manufacturing/EOL, calibration/release, APQP/PPAP, service): [VEHICLE_PROGRAM_CONCEPTS.md](../docs/VEHICLE_PROGRAM_CONCEPTS.md)
- Deterministic package skeleton generator (lighting-driver structure from a 01d dossier): `node scripts/generate-ecu-package-skeleton.mjs <canonical-id>`
