# Zonal Host-to-Function / Software Allocation Matrix (153 Canonical IDs)

**Level:** DOM / SYS.1 / SYS.2 / SYS.3  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Baseline:** [sdv-architecture-overview.md](./sdv-architecture-overview.md) · [ecu-master-catalogue.md](./ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md) · [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Related:** [soc-and-compute-platforms.md](./soc-and-compute-platforms.md) · [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) · [vehicle-flows-and-sequence-diagrams.md](./vehicle-flows-and-sequence-diagrams.md) · [module-application-catalogue.md](./module-application-catalogue.md) · [level-chain.md](./level-chain.md) · [Vehicle variants](../01b-vehicle-variants/README.md) · [Network topologies](../03b-networks/README.md) · [ECU packages](../../ecus/README.md) · Domain pages: [D1](./domains/01-powertrain-propulsion.md) · [D2](./domains/02-chassis-braking-dynamics.md) · [D3](./domains/03-adas-autonomous-driving.md) · [D4](./domains/04-body-comfort-lighting.md) · [D5](./domains/05-infotainment-connectivity-hmi.md) · [D6](./domains/06-energy-charging-thermal.md) · [D7](./domains/07-zonal-gateways-and-hpc.md) · [D8](./domains/08-safety-cyber-ota-diagnostics.md)

---

## 1. Purpose, scope and accounting rule

This page is the **repository-wide backbone allocation** for [book/01c-sdv-zonal-architecture/README.md](./README.md). Every one of the 153 canonical entries in [ecu-master-catalogue.md](./ecu-master-catalogue.md) is assigned to exactly one **primary runtime host** in the complete matrix of Section 4, with its gate trace, power domain / eFuse group and redundancy rule. Entries whose catalogue `Host` spans multiple physical locations (for example `ZCU-FL/FR/RL/RR` or `HPC-CENTRAL + ZCU-*`) are listed once under their primary host and the `Catalogue host(s)` column preserves every secondary location and mirrored instance, so there is no double counting and no unaccounted ID.

The matrix is an **architecture-level superset** covering `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` of [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md), not a single production bill of materials. All power, current, thermal, latency, FTTI, bus-load and ASIL numbers are *(illustrative)* or *(assumption)* until replaced by OEM HARA/TARA, bus-load measurements and thermal validation.

## 2. Placement gates G1–G5 and decision procedure

Placement is decided by the ordered gates defined in [sdv-architecture-overview.md](./sdv-architecture-overview.md). Gates are evaluated top-down; the **first matching gate determines the primary host class**, and later gates may add a supervisor or backup host (shared placement).

| Gate | Decision question | Primary outcome | Secondary effect | Typical evidence *(illustrative)* |
|---|---|---|---|---|
| G1 | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | `EDGE-LOCAL` or `SAFETY-ISLAND` | May additionally trigger G4 for a backup channel | Local hardwired sensor-to-actuator path, independent clock and supply |
| G2 | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | `ZCU-<POS>` of the physical zone | G4 when safety-relevant pyrotechnics, HVIL, charging port or emergency call is attached | Harness proximity, eFuse channel, local LIN master |
| G3 | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign or ADAS planning? | `HPC-CENTRAL`, `HPC-ADAS` or `HPC-COCKPIT` | G4 when a local safety supervisor must cross-check the HPC decision | Compute throughput, service-oriented middleware, gPTP timebase |
| G4 | Safety redundancy or OEM variant portability required? | `SHARED`: primary on HPC/ZCU, supervisor or backup on independent ECU | Adds heartbeat, state mirroring and independent power/clock | Dual-channel brake, torque arbitration, fail-operational ADS |
| G5 | Legacy supplier black-box algorithm with certified ASIL? | Retain dedicated `EDGE-LOCAL` ECU | Integrate through secured gateway; avoid recertification | Certified engine, inverter, airbag, lidar or night-vision algorithm |

```mermaid
flowchart TD
  APP["Candidate function or software partition"] --> G1{"G1 ASIL-D or fast fail-safe loop"}
  G1 -- "Yes" --> EDGE["EDGE-LOCAL or SAFETY-ISLAND"]
  G1 -- "No" --> G2{"G2 Regional I/O or local eFuse"}
  G2 -- "Yes" --> ZCU["ZCU of physical zone"]
  G2 -- "No" --> G3{"G3 Fusion optimisation graphics or cloud"}
  G3 -- "Yes" --> HPC["HPC-CENTRAL HPC-ADAS or HPC-COCKPIT"]
  G3 -- "No" --> G5{"G5 Certified supplier black box"}
  G5 -- "Yes" --> EDGE
  G5 -- "No" --> ZCU
  EDGE --> G4{"G4 Redundancy or variant portability"}
  ZCU --> G4
  HPC --> G4
  G4 -- "Yes" --> SHARED["SHARED primary plus independent supervisor or backup"]
  G4 -- "No" --> DONE["Primary host committed"]
  SHARED --> DONE
```

**Gate traces for representative decisions:** `ECU-CH-BBW` → G1 (ASIL-D hydraulic actuator loop, independent brake supply); `ECU-CH-BBW-RED` → G1+G4 (independent backup channel for fail-operational braking); `ECU-BD-DCM-FL` → G2 (door latch, window and mirror LIN trunk in the front-left door); `ECU-EN-CCM` → G2+G4 (charge port in rear-right quarter plus hardwired HVIL gate); `ECU-AD-SF` → G3 (multi-sensor fusion needing gPTP-aligned point clouds); `ECU-AD-CTRL` → G3+G4 (ADS planning on HPC-ADAS, supervision on safety island); `ECU-PT-VCU` → G1+G4 (ASIL-D torque arbitration plus HPC-CENTRAL energy supervisor); `ECU-PT-ECM` and `ECU-AD-NV` → G1 or G3 plus G5 (certified supplier algorithms integrated via secured gateway).

## 3. Physical host and power-domain inventory

Host power and thermal figures are *(illustrative)*; backbone rates are *(illustrative)* architecture targets consistent with IEEE 802.1AS / 802.1Qbv / 802.1CB and 100/1000BASE-T1 / 10GBASE-T1 practice.

| Host group | Representative SoC class *(illustrative)* | Backbone / zone access *(illustrative)* | Active power *(illustrative)* | Quiescent *(illustrative)* | Thermal envelope *(illustrative)* | Primary architectural role |
|---|---|---|---|---|---|---|
| `ZCU-FL` | S32G / S32Z + AURIX safety island | 1000BASE-T1 + 2x CAN FD + LIN + 100BASE-T1S | 6–10 W (16 W eFuse inrush) *(illustrative)* | < 0.3 W sleep *(assumption)* | Conduction to front-left rail, 85 degC ambient *(illustrative)* | Front-left I/O, lighting, front cabin, radio rim, V2X, eFuse |
| `ZCU-FR` | S32G / S32Z + AURIX safety island | 1000BASE-T1 + CAN FD + LIN | 6–10 W (16 W eFuse inrush) *(illustrative)* | < 0.3 W sleep *(assumption)* | Conduction to front-right rail | Front-right I/O, heat pump, coolant, front radar/camera rim |
| `ZCU-RL` | S32G / S32Z + AURIX safety island | 1000BASE-T1 + CAN FD + LIN | 6–10 W (16 W eFuse inrush) *(illustrative)* | < 0.3 W sleep *(assumption)* | Conduction to rear-left rail | Rear-left I/O, EPB local gateway, suspension, rear-left door/seat |
| `ZCU-RR` | S32G / S32Z + AURIX safety island | 1000BASE-T1 + CAN FD + LIN + A2B | 6–10 W (16 W eFuse inrush) *(illustrative)* | < 0.3 W sleep *(assumption)* | Conduction to rear-right rail | Rear-right I/O, charge port, IBS, amplifier, tailgate |
| `HPC-CENTRAL` | Dual high-performance SoC + safety MCU, S32G3 gateway | 10GBASE-T1 redundant TSN ring | 25–45 W (65 W peak) *(illustrative)* | < 1.0 W sleep *(assumption)* | Liquid or forced-air, 105 degC junction *(illustrative)* | Orchestration, power modes, thermal supervisor, networking, OTA, security, diagnostics |
| `HPC-ADAS` | Dual ADAS SoC + ASIL-D safety island | 10GBASE-T1 TSN + direct safety CAN FD | 60–110 W (160 W peak) *(illustrative)* | < 1.0 W sleep *(assumption)* | Liquid cold plate, 105 degC junction *(illustrative)* | Perception, fusion, planning, ADS, sensor-to-actuator safety channel |
| `HPC-COCKPIT` | Cockpit SoC + hypervisor + safety island | 1000/10000BASE-T1 + GMSL2 + A2B | 35–70 W (95 W peak) *(illustrative)* | < 0.5 W sleep *(assumption)* | Forced-air or liquid, 105 degC junction *(illustrative)* | IVI, cluster, HUD, voice, media, DMS, safety HMI surfaces |
| `SAFETY-ISLAND` | AURIX TC3x/TC4x dual-core lockstep | Direct CAN FD + hardwired safety I/O | 4–15 W per ECU *(illustrative)* | < 0.1 W *(assumption)* | Natural convection or chassis conduction | Braking, steering, airbag, dynamics, safety supervisor, EDR |
| `EDGE-LOCAL` | AURIX TC3x/TC4x, S32K3, power-stage MCUs | CAN FD + HVIL + local power stage | 5–40 W control plus converter losses *(illustrative)* | < 0.1 W *(assumption)* | Converter-specific cold plate or chassis | Powertrain, HV conversion, BMS, thermal loop edge, regen |

## 4. Complete host-to-function / software allocation matrix (153 / 153 IDs)

### 4.0 Reading rules and coverage census

- **Primary runtime host** is the first physical location listed in [ecu-master-catalogue.md](./ecu-master-catalogue.md); `Catalogue host(s)` preserves the full multi-host or multi-instance placement.
- **Gate path** records the ordered decision gates G1–G5 from Section 2.
- **Power domain / eFuse** names the supply rail and eFuse group defined in Section 6.
- **Redundancy & failover rule** maps each ID to the rules R1–R8 in Section 7.

| Domain | Title | Canonical count | Detail page |
|---|---|---:|---|
| D1 | Powertrain & Propulsion | 20 | [01-powertrain-propulsion.md](./domains/01-powertrain-propulsion.md) |
| D2 | Chassis, Braking & Dynamics | 22 | [02-chassis-braking-dynamics.md](./domains/02-chassis-braking-dynamics.md) |
| D3 | ADAS & Autonomous Driving | 22 | [03-adas-autonomous-driving.md](./domains/03-adas-autonomous-driving.md) |
| D4 | Body, Comfort & Lighting | 29 | [04-body-comfort-lighting.md](./domains/04-body-comfort-lighting.md) |
| D5 | Infotainment, Connectivity & HMI | 18 | [05-infotainment-connectivity-hmi.md](./domains/05-infotainment-connectivity-hmi.md) |
| D6 | Energy, Charging & Thermal | 16 | [06-energy-charging-thermal.md](./domains/06-energy-charging-thermal.md) |
| D7 | Zonal Gateways, Central HPC & Networking | 14 | [07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) |
| D8 | Safety, Cybersecurity, OTA & Diagnostics | 12 | [08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md) |
| **Total** | **Complete canonical coverage** | **153** | [ecu-master-catalogue.md](./ecu-master-catalogue.md) |

### 4.1 Primary host `ZCU-FL` — front-left zone

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-CH-PED-PROT` | D2 | Pedestrian Protection / Active Hood & AVAS | `ZCU-FL` | G2+G4 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 / R2 pyro driver disable and fail-silent hood actuator |
| `ECU-AD-V2X` | D3 | V2X Communication ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-AD-FR` | D3 | Front / Corner Radar ECU (multi-instance) | `ZCU-FL / ZCU-FR` | G2+G4 | PWR-ZCU-FL / ZONE-FL-LOAD | R4 / R5 primary on ZCU-FL, independent supervisor or backup with heartbeat and state resync |
| `ECU-AD-CAM-F` | D3 | Front Camera Module ECU | `ZCU-FL` | G2+G4 | PWR-ZCU-FL / ZONE-FL-LOAD | R4 / R5 primary on ZCU-FL, independent supervisor or backup with heartbeat and state resync |
| `ECU-AD-USS` | D3 | Ultrasonic / Parking Sensor ECU | `ZCU-FL/FR/RL/RR` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-BCM` | D4 | Body Control Module | `ZCU-FL / ZCU-RL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-HVAC` | D4 | HVAC Control ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-PEPS` | D4 | Smart Key & Immobilizer / PEPS | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SEAT` | D4 | Seat Control ECU (driver/passenger/rear) | `ZCU-FL/FR/RL/RR` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SRF` | D4 | Sunroof Control Unit | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SG` | D4 | Smart Glass / Electrochromic ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-IL` | D4 | Interior Lighting Control ECU | `ZCU-FL/RL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-DOOR` | D4 | Door Control ECU (aggregate entry) | `ZCU-FL/FR/RL/RR` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-WIPER` | D4 | Wiper Control ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-LCM` | D4 | Lighting Control Module | `ZCU-FL / ZCU-RR` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-DCM-FL` | D4 | Door Control Module — Front Left | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SCM-D` | D4 | Seat Control Module — Driver (memory/massage) | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-AMB` | D4 | Ambient Lighting Controller | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-HLD-L` | D4 | Adaptive Matrix Headlight ECU — Left | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-CLIM-Z` | D4 | Multi-Zone Climate Control ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-RLS` | D4 | Rain / Light Sensor ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-MIRROR` | D4 | Mirror Fold / Dimming / Camera ECU | `ZCU-FL / ZCU-FR` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-HORN` | D4 | Horn & Alert Actuator ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-AQ` | D4 | Air Quality / Fragrance / Ioniser ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-COL` | D4 | Steering Column / Wheel Controls ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SUNSH` | D4 | Power Sunshade / Panoramic Roof ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-IF-TEL` | D5 | Telematics Control Unit | `ZCU-FL / HPC-CENTRAL` | G2+G4 | PWR-ZCU-FL / ZONE-FL-LOAD | R4 / R5 primary on ZCU-FL, independent supervisor or backup with heartbeat and state resync |
| `ECU-IF-DKEY` | D5 | Smartphone / Digital Key vECU | `ZCU-FL` | G2+G4 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 / R8 deny unlock on ranging or certificate failure, physical key fallback |
| `ECU-IF-ECL` | D5 | eCall / Emergency Services Module | `ZCU-FL` | G2+G4 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 / R2 independent backup supply and SOS tell-tale on modem fault |
| `ECU-IF-WIFI` | D5 | Wi-Fi / BT / UWB Connectivity Module | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-IF-MIC` | D5 | Cabin Mic Array / Voice Front-End ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-EN-SOLAR` | D6 | Solar Panel Management ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-PWR | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-EN-CTHERM` | D6 | Cabin Thermal / PTC Heater ECU | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-PWR | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-EN-EFUSE` | D6 | Power Distribution / eFuse Controller | `ZCU-FL/FR/RL/RR` | G2 | PWR-ZCU-FL / ZONE-FL-PWR | R2 per-zone channel trip independent of other zones; critical rails bypass |
| `ZCU-FL` | D7 | Front-Left Zonal Controller / Gateway | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-ZC-REF` | D7 | Zone Controller (baseline package `ecus/zone-controller`) | `ZCU-FL` | G2 | PWR-ZCU-FL / ZONE-FL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |

### 4.2 Primary host `ZCU-FR` — front-right zone

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-PT-TC` | D1 | Turbocharger Control ECU | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-PT-EGR` | D1 | Exhaust Gas Recirculation ECU | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-DCM-FR` | D4 | Door Control Module — Front Right | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SCM-P` | D4 | Seat Control Module — Passenger | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-HLD-R` | D4 | Adaptive Matrix Headlight ECU — Right | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-EN-HEAT` | D6 | Heat Pump / Refrigerant Compressor ECU | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-PWR | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-EN-COOLP` | D6 | Coolant Pump / Valve Actuator ECU | `ZCU-FR / ZCU-RR` | G2 | PWR-ZCU-FR / ZONE-FR-PWR | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ZCU-FR` | D7 | Front-Right Zonal Controller / Gateway | `ZCU-FR` | G2 | PWR-ZCU-FR / ZONE-FR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |

### 4.3 Primary host `ZCU-RL` — rear-left zone

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-PT-FUEL` | D1 | Fuel Pump / Supply Module Controller | `ZCU-RL` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-CH-ASUS` | D2 | Adaptive Suspension ECU | `ZCU-RL/RR` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-CH-EPB` | D2 | Electronic Parking Brake ECU | `ZCU-RL` | G2+G4 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 / R2 hold clamp or safe release per ESC command, paired zone mirror |
| `ECU-CH-SCM` | D2 | Suspension Control Module (ride-height variant) | `ZCU-RL` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-CH-CDC` | D2 | Continuous Damping Control ECU | `ZCU-RL` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-AD-CAM-R` | D3 | Rear / Side Camera ECU (multi-instance) | `ZCU-RL / ZCU-RR` | G2+G4 | PWR-ZCU-RL / ZONE-RL-LOAD | R4 / R5 primary on ZCU-RL, independent supervisor or backup with heartbeat and state resync |
| `ECU-BD-DCM-RL` | D4 | Door Control Module — Rear Left | `ZCU-RL` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-SCM-R` | D4 | Seat Control Module — Rear | `ZCU-RL / ZCU-RR` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ZCU-RL` | D7 | Rear-Left Zonal Controller / Gateway | `ZCU-RL` | G2 | PWR-ZCU-RL / ZONE-RL-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |

### 4.4 Primary host `ZCU-RR` — rear-right zone

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-PT-SCR` | D1 | Exhaust Aftertreatment / SCR Controller | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-PT-AEX` | D1 | Active Exhaust Valve Controller | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-CH-ARS` | D2 | Active Roll Stabilization Controller | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-CH-TPMS` | D2 | Tire Pressure Monitoring ECU | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-CH-CAMB` | D2 | Active Camber / Toe Actuator ECU | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-PTG` | D4 | Power Tailgate ECU | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-DCM-RR` | D4 | Door Control Module — Rear Right | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-BD-KICK` | D4 | Kick Sensor / Power Trunk Access ECU | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-IF-AMP` | D5 | Premium Audio Amplifier / DSP ECU | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ECU-EN-CCM` | D6 | Charging Control Module / Charge Port | `ZCU-RR` | G2+G4 | PWR-ZCU-RR / ZONE-RR-PWR | R7 hardwired port lock and HVIL gate to ECU-PT-HV-JB |
| `ECU-EN-IBS` | D6 | 12V Battery / Intelligent Battery Sensor ECU | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-PWR | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |
| `ZCU-RR` | D7 | Rear-Right Zonal Controller / Gateway | `ZCU-RR` | G2 | PWR-ZCU-RR / ZONE-RR-LOAD | R1 fail-silent load off, state mirrored in paired zone, diagnostics retained |

### 4.5 Primary host `HPC-CENTRAL` — middle orchestration HPC

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-PT-TMS` | D1 | Thermal Management ECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R5 guest or partition restart, cluster safety surface retained |
| `ECU-EN-PWR` | D6 | Power Mode / Quiescent Current Manager vECU | `HPC-CENTRAL` | G3+G4 | PWR-LV-HPC / HPC-CENTRAL | R2 / R8 critical rail retained, QM load shedding, supervisor on ECU-SY-SAFE |
| `ECU-EN-ISO15118` | D6 | Charging Station / ISO 15118 Comms vECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R5 guest or partition restart, cluster safety surface retained |
| `ECU-EN-TSUP` | D6 | Thermal Supervisor / Loop Arbitration vECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R5 guest or partition restart, cluster safety surface retained |
| `HPC-CENTRAL` | D7 | Central Vehicle / Orchestration HPC (middle) | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-NW-CGW` | D7 | Central Gateway ECU | `HPC-CENTRAL` | G3+G4 | PWR-LV-HPC / HPC-CENTRAL | R6 redundant gateway service on standby HPC, direct safety CAN FD retained |
| `ECU-NW-FW` | D7 | Firewall & Security ECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R8 fail-closed VLAN isolation, IDS alert to ECU-SY-SOC |
| `ECU-NW-SW` | D7 | Ethernet / TSN Switch ECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 redundant TSN ring path with 802.1CB frame replication and elimination |
| `ECU-NW-BGW` | D7 | Backbone / Service Gateway vECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-NW-TSYNC` | D7 | Time Sync / gPTP Grandmaster vECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 gPTP holdover on grandmaster loss, re-acquire on ring heal |
| `ECU-NW-DIAG` | D7 | Diagnostics / DoIP Router ECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-SY-OTA` | D8 | OTA Update ECU / Campaign Orchestrator | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-SY-VHM` | D8 | Vehicle Health Monitoring ECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-SY-SEC` | D8 | Security / TARA & Intrusion Detection ECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R8 quarantine suspicious service, log and report to ECU-SY-SOC |
| `ECU-SY-HSM` | D8 | Hardware Security Module / Key Management ECU | `HPC-CENTRAL + ZCU-*` | G3+G4 | PWR-LV-HPC / HPC-CENTRAL | R8 key slot lockdown on tamper, certificate renewal via ECU-SY-PKI |
| `ECU-SY-DCM` | D8 | Diagnostics Communication Manager vECU | `HPC-CENTRAL + ZCU-*` | G3+G4 | PWR-LV-HPC / HPC-CENTRAL | R4 / R5 primary on HPC-CENTRAL, independent supervisor or backup with heartbeat and state resync |
| `ECU-SY-DEM` | D8 | Diagnostic Event Manager vECU | `ZCU-* / HPC-*` | G3+G4 | PWR-LV-HPC / HPC-CENTRAL | R1 local DFC buffer in each ZCU and HPC, central mirror on HPC-CENTRAL |
| `ECU-SY-SOC` | D8 | Security Operations Centre Interface vECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-SY-PKI` | D8 | Certificate / PKI Provisioning vECU | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |
| `ECU-SY-BOOT` | D8 | Firmware / Bootloader Orchestrator vECU | `HPC-* + ZCU-*` | G3+G4 | PWR-LV-HPC / HPC-CENTRAL | R8 signed A/B rollback per HPC and ZCU with golden image |
| `ECU-SY-UCM` | D8 | Update & Configuration Manager (AUTOSAR AP UCM) | `HPC-CENTRAL` | G3 | PWR-LV-HPC / HPC-CENTRAL | R6 / R8 redundant service instance on standby HPC, golden-image rollback |

### 4.6 Primary host `HPC-ADAS` — upper ADAS HPC

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-CH-CA` | D2 | Collision Avoidance ECU | `HPC-ADAS` | G3+G4 | PWR-LV-HPC / HPC-ADAS | R5 independent safety-island backup channel via ECU-AD-CA |
| `ECU-AD-RC` | D3 | Radar & Camera ECU | `HPC-ADAS` | G3+G4 | PWR-LV-HPC / HPC-ADAS | R4 / R5 primary on HPC-ADAS, independent supervisor or backup with heartbeat and state resync |
| `ECU-AD-LKA` | D3 | Lane-Keeping Assist ECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-ACC` | D3 | Adaptive Cruise Control ECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-BSM` | D3 | Blind Spot Monitoring ECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-PA` | D3 | Parking Assist ECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-LID` | D3 | LiDAR ECU | `HPC-ADAS` | G3+G4+G5 | PWR-LV-HPC / HPC-ADAS | R4 / R5 primary on HPC-ADAS, independent supervisor or backup with heartbeat and state resync |
| `ECU-AD-SVC` | D3 | Surround View Camera ECU | `HPC-COCKPIT / HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-TSR` | D3 | Traffic Sign Recognition ECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-CA` | D3 | Collision Avoidance (redundant channel to ECU-CH-CA) | `HPC-ADAS + SAFETY-ISLAND` | G3+G4 | PWR-LV-HPC / HPC-ADAS | R5 redundant collision-avoidance channel with direct brake and EPS path |
| `ECU-AD-DC` | D3 | Central ADAS Domain Controller | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-NV` | D3 | Night Vision ECU | `HPC-ADAS` | G3+G5 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-ADS` | D3 | Automated Driving HPC (L3/L4 fail-operational) | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-SF` | D3 | Sensor Fusion vECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-PLN` | D3 | Motion Planning / Behaviour vECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-AD-CTRL` | D3 | ADS Vehicle Control / Fail-Operational vECU | `HPC-ADAS + SAFETY-ISLAND` | G3+G4 | PWR-LV-HPC / HPC-ADAS | R5 minimal risk manoeuvre executed via safety island and ECU-CH-CA |
| `ECU-AD-MAP` | D3 | HD Map / Localisation vECU | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `HPC-ADAS` | D7 | ADAS / Automated Driving HPC (upper) | `HPC-ADAS` | G3 | PWR-LV-HPC / HPC-ADAS | R6 / R8 redundant service instance on standby HPC, golden-image rollback |

### 4.7 Primary host `HPC-COCKPIT` — upper cockpit HPC

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-AD-DMS` | D3 | Driver Monitoring System ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 A/B partition, degrade to minimal risk manoeuvre via safety island |
| `ECU-IF-ICU` | D5 | Infotainment Control Unit / IVI Head Unit | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-NAV` | D5 | Navigation ECU / vECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-AUD` | D5 | Audio System ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-HUD` | D5 | Head-Up Display ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-IC` | D5 | Digital Instrument Cluster ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-GEST` | D5 | Gesture Control ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-VR` | D5 | Voice Recognition ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-RSE` | D5 | Rear Seat Entertainment ECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-CDC` | D5 | Cockpit / Cluster Domain Controller | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-ANC` | D5 | Active Noise Cancellation vECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-DISP` | D5 | Display / Graphics Compositor vECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `ECU-IF-MFM` | D5 | Media & Flow Manager vECU | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R5 guest or partition restart, cluster safety surface retained |
| `HPC-COCKPIT` | D7 | Cockpit / Infotainment HPC (upper) | `HPC-COCKPIT` | G3 | PWR-LV-HPC / HPC-COCKPIT | R6 / R8 redundant service instance on standby HPC, golden-image rollback |

### 4.8 `SAFETY-ISLAND` — deterministic local safety ECUs

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-CH-ABS` | D2 | ABS Control Module | `SAFETY-ISLAND` | G1 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 / R4 fallback to ECU-CH-EBCM or ECU-CH-VDC |
| `ECU-CH-ESC` | D2 | Electronic Stability Control ECU | `SAFETY-ISLAND` | G1+G5 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 / R4 fallback to ECU-CH-VDC plus friction safe state |
| `ECU-CH-TCS` | D2 | Traction Control ECU | `SAFETY-ISLAND` | G1 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 / R5 local fail-safe state and ECU-SY-SAFE hardwired shutdown |
| `ECU-CH-SRS` | D2 | Airbag Control Module / ACM / SRS | `SAFETY-ISLAND` | G1+G5 | PWR-LV-CRITICAL / CRIT-2 | R3 cross-check with ECU-CH-CRASH; pyrotechnic disable on fault |
| `ECU-CH-BBW` | D2 | Brake-by-Wire ECU | `SAFETY-ISLAND` | G1 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 ECU-CH-BBW-RED on independent supply and clock |
| `ECU-CH-EPS` | D2 | Electric Power Steering ECU | `SAFETY-ISLAND` | G1+G5 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R4 ECU-CH-VDC supervision and reduced assistance |
| `ECU-CH-VDC` | D2 | Vehicle Dynamics Control ECU | `SAFETY-ISLAND` | G1 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 / R5 local fail-safe state and ECU-SY-SAFE hardwired shutdown |
| `ECU-CH-EBCM` | D2 | Brake Control Module / EBCM (ABS+ESC merge) | `SAFETY-ISLAND` | G1 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 / R4 fallback to ECU-CH-VDC plus friction safe state |
| `ECU-CH-PED` | D2 | Pedal Simulator / Pedal Feel ECU | `SAFETY-ISLAND` | G1+G4 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 / R5 local fail-safe state and ECU-SY-SAFE hardwired shutdown |
| `ECU-CH-BBW-RED` | D2 | Brake-by-Wire Redundancy / Backup ECU | `SAFETY-ISLAND` | G1+G4 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R3 backup brake execution with independent pedal and pressure sensing |
| `ECU-CH-CRASH` | D2 | Crash / Restraint Sensor Interface ECU | `SAFETY-ISLAND` | G1 | PWR-LV-CRITICAL / CRIT-2 | R3 / R5 local fail-safe state and ECU-SY-SAFE hardwired shutdown |
| `ECU-SY-SAFE` | D8 | Safety Supervisor / Watchdog & Fail-Safe ECU | `SAFETY-ISLAND` | G1+G4 | PWR-LV-CRITICAL / CRIT-1 | R3 / R5 hardwired safe-state assertion on independent supply and clock |
| `ECU-SY-EDR` | D8 | Vehicle Data Recorder / Event Data Recorder | `SAFETY-ISLAND` | G1+G4 | PWR-LV-CRITICAL / CRIT-1 or CRIT-2 | R7 tamper-evident pre-fault capture from safety island |

### 4.9 `EDGE-LOCAL` — dedicated powertrain, HV and thermal edge ECUs

| Canonical ID | Domain | Function / vECU | Catalogue host(s) | Gate path | Power domain / eFuse | Redundancy & failover rule |
|---|---|---|---|---|---|---|
| `ECU-PT-ECM` | D1 | Engine Control Module | `EDGE-LOCAL` | G1+G5 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-TCM` | D1 | Transmission Control Module | `EDGE-LOCAL` | G1+G5 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-PCM` | D1 | Powertrain Control Module (ECM+TCM merge) | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-BMS` | D1 | Battery Management System (master) | `EDGE-LOCAL` | G1+G5 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R7 open contactors on isolation, HVIL or cell-limit violation |
| `ECU-PT-HCU` | D1 | Hybrid Control Unit | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-MCU` | D1 | Motor Control Unit / Traction Inverter | `EDGE-LOCAL` | G1+G5 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-FIC` | D1 | Fuel Injection Control ECU | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-SSS` | D1 | Start-Stop System ECU | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-VCU` | D1 | Vehicle Control Unit (torque & energy arbitration) | `EDGE-LOCAL` | G1+G4 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R5 ASIL-D torque arbitration local, HPC-CENTRAL supervisor, ESC override |
| `ECU-PT-AWD` | D1 | AWD / Torque Vectoring Differential Controller | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-ISG` | D1 | Integrated Starter Generator Controller | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-CMU` | D1 | Battery Cell Monitoring Unit (slave, n-pack) | `EDGE-LOCAL` | G1+G5 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-PT-HV-JB` | D1 | High-Voltage Junction Box / PDU Controller | `EDGE-LOCAL` | G1 | PWR-HV-AUX + PWR-LV-CRITICAL / CRIT-3 | R7 contactor open and HV discharge on local safety path |
| `ECU-PT-EAXLE` | D1 | Dual-Motor / eAxle Coordinator | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-CH-HSA` | D2 | Hill Start Assist ECU | `EDGE-LOCAL` | G1 | PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-CH-RWS` | D2 | Rear-Wheel Steering Controller | `EDGE-LOCAL` | G1 | PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-EN-OBC` | D6 | Onboard Charger ECU | `EDGE-LOCAL` | G1 | PWR-HV-AUX + PWR-LV-CRITICAL / CRIT-3 | R7 gate driver disable and contactor open on pilot or isolation fault |
| `ECU-EN-DCDC` | D6 | DC-DC Converter ECU | `EDGE-LOCAL` | G1 | PWR-HV-AUX + PWR-LV-CRITICAL / CRIT-3 | R2 / R7 12V bus sustained by battery while shedding non-critical eFuse channels |
| `ECU-EN-REGEN` | D6 | Regenerative Braking ECU | `EDGE-LOCAL / VCU` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 friction brake blend takeover by ECU-CH-ESC and ECU-CH-BBW |
| `ECU-EN-WPT` | D6 | Wireless Charging ECU | `EDGE-LOCAL` | G1 | PWR-HV-AUX + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-EN-BTHERM` | D6 | Battery Thermal Loop ECU | `EDGE-LOCAL` | G1 | PWR-HV-TRACTION + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |
| `ECU-EN-V2L` | D6 | V2L / V2G Bidirectional Power ECU | `EDGE-LOCAL` | G1 | PWR-HV-AUX + PWR-LV-CRITICAL / CRIT-3 | R4 / R7 local hardwired safe state; no Ethernet dependency |

### 4.10 Coverage checksum

The nine allocation tables above contain **153 unique canonical IDs** in total: 36 + 8 + 9 + 12 + 21 + 18 + 14 + 13 + 22 = 153, matching the domain census of Section 4.0 (20 + 22 + 22 + 29 + 18 + 16 + 14 + 12 = 153) and [ecu-master-catalogue.md](./ecu-master-catalogue.md). Every ID is accounted for once as a primary runtime assignment; secondary and mirrored instances are recorded in the `Catalogue host(s)` column.

## 5. Edge-vs-ZCU-vs-HPC-vs-shared placement justification

| Placement class | Gate signature | FTTI / timing *(illustrative)* | Network dependency | ASIL / safety role *(illustrative)* | Why this class wins | Representative IDs |
|---|---|---|---|---|---|---|
| Edge / safety island | G1, optionally G5 | < 20 ms, actuator inner loop < 10 ms *(illustrative)* | CAN FD or hardwired only; no Ethernet in safety loop | ASIL-D with independent supply and clock | Deterministic WCET, local sensor and actuator closure, certifiable fail-safe state | `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-SRS`, `ECU-CH-EPS`, `ECU-PT-MCU`, `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-SY-SAFE`, `ECU-SY-EDR` |
| Zonal controller | G2, plus G4 for safety-relevant rim | 50–300 ms body control *(illustrative)* | 1000/100BASE-T1 to backbone, CAN FD/LIN to rim | QM to ASIL-D local gateway supervisor | Harness consolidation, regional I/O and eFuse, local LIN master, zone diagnostics and OTA staging | `ZCU-FL/FR/RL/RR`, `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-EN-EFUSE`, `ECU-EN-CCM`, `ECU-IF-DKEY`, `ECU-IF-ECL`, `ECU-EN-HEAT`, `ECU-AD-USS` |
| HPC compute | G3, optionally G5 | 100–1000 ms infotainment, fusion frame 20–100 ms *(illustrative)* | 10GBASE-T1 TSN backbone, gPTP synchronised | QM to ASIL-D depending on safety partition | Compute density, service-oriented middleware, virtualisation, cross-zone optimisation, OTA A/B | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-EN-TSUP`, `ECU-EN-ISO15118`, `ECU-IF-ICU`, `ECU-SY-UCM` |
| Shared / distributed | G1/G2/G3 + G4 | Primary within class budget, supervisor within FTTI *(illustrative)* | Dual path with independent supply and clock | ASIL-D decomposition or safety supervisor | Fail-operational braking, torque arbitration, ADS minimal risk manoeuvre, variant portability | `ECU-PT-VCU`, `ECU-CH-CA`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-EN-PWR`, `ECU-IF-TEL`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-HSM`, `ECU-SY-BOOT` |

**Detailed justification.** High-current and sub-20 ms loops *(illustrative)* stay at the edge because a backbone switch reset, a gPTP discontinuity or a congested TSN queue cannot be allowed to change brake pressure, steering torque, pyrotechnic firing or HV contactor state. Zone controllers absorb the physical wiring: door modules, seats, lamps, wipers, climate dampers, ultrasonic pods and eFuse channels terminate in the nearest corner, which reduces harness length and enables local sleep/wake and per-zone diagnostics. HPCs take functions that need large memory, graphics, neural inference, global optimisation or external connectivity, and they host virtual ECUs that can be reallocated at OTA time without rewiring. Shared placement is reserved for safety decomposition and cross-domain arbitration: the primary decision is computed where the information lives (often an HPC), while an independent edge ECU supervises plausibility and executes the safe state on its own supply.

**Variant gating *(assumption)*.** `VAR-CEV-001` reduces `HPC-COCKPIT` content to cluster plus basic IVI, omits `ECU-IF-HUD`, `ECU-IF-AMP`, `ECU-IF-RSE`, `ECU-IF-ANC`, `ECU-IF-GEST` and `ECU-EN-WPT`, and may merge `ECU-PT-ECM`/`ECU-PT-TCM` into `ECU-PT-PCM`. `VAR-PSUV-001` activates the full 153-entry superset including dual ADAS compute, premium audio, V2L and wireless charging. `VAR-CVAN-001` retains fleet telematics, eCall, IBS, solar trickle, basic cluster HMI and CAN FD/LIN-heavy zone I/O, with reduced cockpit graphics and ADAS content.

## 6. Power-domain, eFuse, thermal and quiescent budgets *(illustrative)*

Power architecture uses an unswitched 12V safety rail plus switched zone loads managed by `ECU-EN-EFUSE` under `ECU-EN-PWR` supervision. HV domains are isolated from LV by `ECU-EN-DCDC` and monitored by `ECU-PT-BMS` / `ECU-PT-HV-JB`.

```mermaid
flowchart TD
  HV["HV battery and ECU-PT-HV-JB"] --> TRAC["PWR-HV-TRACTION inverter eAxle regen"]
  HV --> AUX["PWR-HV-AUX OBC WPT V2L HV PTC DCDC input"]
  AUX --> DCDC["ECU-EN-DCDC isolated converter"]
  LV12["12V battery and ECU-EN-IBS"] --> CRIT["PWR-LV-CRITICAL unswitched"]
  DCDC --> CRIT
  CRIT --> CRIT1["eFuse CRIT-1 SAFETY-ISLAND brake steering SRS"]
  CRIT --> CRIT3["eFuse CRIT-3 HV control BMS OBC control"]
  LV12 --> ZONES["PWR-ZCU-FL FR RL RR"]
  ZONES --> ZL["ZONE-xx-LOAD body lighting radio"]
  ZONES --> ZP["ZONE-xx-PWR eFuse thermal port IBS"]
  DCDC --> HPC["PWR-LV-HPC eFuse HPC-CENTRAL HPC-ADAS HPC-COCKPIT"]
  CRIT1 --> SUP["ECU-SY-SAFE hardwired shutdown"]
```

| Power domain *(illustrative)* | Nominal voltage *(illustrative)* | Source | Protected load classes | eFuse groups | Active budget *(illustrative)* | Quiescent / sleep target *(illustrative)* |
|---|---|---|---|---|---|---|
| `PWR-HV-TRACTION` | 400–800 V DC *(illustrative)* | HV battery via `ECU-PT-HV-JB` | `ECU-PT-MCU`, `ECU-PT-EAXLE`, `ECU-PT-ISG`, `ECU-PT-AWD`, `ECU-EN-REGEN` path | HV contactor plus pyrofuse | Traction dependent *(illustrative)* | Contactors open in `HV_OFF` |
| `PWR-HV-AUX` | 400–800 V DC *(illustrative)* | HV battery via auxiliary fuse | `ECU-EN-OBC`, `ECU-EN-WPT`, `ECU-EN-V2L`, `ECU-EN-CTHERM` PTC, `ECU-EN-DCDC` input | HV auxiliary contactor | Up to onboard charger rating *(illustrative)* | Isolated when charging inactive |
| `PWR-LV-CRITICAL` | 12 V nominal, 9–16 V operating *(illustrative)* | `ECU-EN-DCDC` + 12V battery direct | `SAFETY-ISLAND` ECUs, `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-EN-BTHERM`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-IF-ECL` backup feed | CRIT-1, CRIT-2, CRIT-3 | 30–80 W combined *(illustrative)* | < 0.3 W ECU sleep *(assumption)* |
| `PWR-ZCU-FL` / `PWR-ZCU-FR` | 12 V switched *(illustrative)* | Zone eFuse from 12V bus | Front body, lighting, radio rim, heat pump, coolant, solar, PTC control | ZONE-FL-LOAD, ZONE-FL-PWR, ZONE-FR-LOAD, ZONE-FR-PWR | 15–70 W per zone *(illustrative)* | < 0.3 W per zone sleep *(assumption)* |
| `PWR-ZCU-RL` / `PWR-ZCU-RR` | 12 V switched *(illustrative)* | Zone eFuse from 12V bus | Rear doors, EPB gateway, suspension, charge port, IBS, amplifier, tailgate | ZONE-RL-LOAD, ZONE-RR-LOAD, ZONE-RR-PWR | 15–80 W per zone *(illustrative)* | < 0.3 W per zone sleep *(assumption)* |
| `PWR-LV-HPC` | 12 V switched *(illustrative)* | HPC eFuse from 12V bus | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` and their vECU partitions | HPC-CENTRAL, HPC-ADAS, HPC-COCKPIT | 120–315 W combined peak *(illustrative)* | < 2.5 W combined sleep *(assumption)* |

**eFuse channel schedule and shedding order *(illustrative)*:** Each `ECU-EN-EFUSE` instance exposes switched channels with current sense, thermal trip and SPI/CAN FD diagnostics. Trip classes are coordinated so a downstream short clears its own channel without dropping the zone controller or the safety rail. On low `ECU-EN-IBS` state of charge or a power-mode `PARK` transition, `ECU-EN-PWR` issues signed `shed_level` commands in this order *(assumption)*: level 1 rear entertainment and premium amplifier → level 2 Wi-Fi hotspot, ambient lighting and comfort seats → level 3 climate blower and PTC boost → level 4 HPC QM guests while retaining `PWR-LV-CRITICAL`, cluster tell-tales, eCall and digital key wake. Channel trip and shed events are latched by `ECU-SY-DEM` with current and voltage snapshots.

**Thermal budget and cooling strategy *(illustrative)*:** `HPC-ADAS` and `HPC-COCKPIT` use liquid or forced-air cooling with junction limit about 105 degC and derate above an ambient threshold *(illustrative)*; `ECU-EN-OBC`, `ECU-EN-DCDC` and `ECU-EN-V2L` use cold plates integrated with the coolant loop managed by `ECU-EN-TSUP`, `ECU-EN-HEAT` and `ECU-EN-COOLP`. Zone controllers and safety-island ECUs rely on chassis conduction with ambient limit about 85 degC *(illustrative)*. `ECU-EN-TSUP` arbitrates battery-first thermal priority against cabin comfort and power-electronics protection, providing derate setpoints to `ECU-PT-BMS`, `ECU-EN-OBC` and `ECU-EN-REGEN` *(assumption)*.

**Quiescent roll-up *(illustrative)*:** With `PARK` stay-alive active, the target budget is *(assumption)* under a vehicle-level quiescent allowance; the dominant contributors are the four `ZCU-*` controllers, `ECU-IF-DKEY`, `ECU-IF-ECL`, `ECU-EN-IBS`, `ECU-EN-CCM` wake sensing and HPC sleep-state retention. `ECU-EN-PWR` verifies measured current against the budget after each wake cycle and reports a health metric to `ECU-SY-VHM`; a rising trend triggers a diagnostic event before startability is affected.

## 7. Redundancy and failover rules

| Rule | Trigger / detection | Transition and responsible IDs | Safe state | Recovery condition |
|---|---|---|---|---|
| R1 Zone heartbeat loss | `ZCU-*` heartbeat timeout on backbone and `ECU-SY-SAFE` supervision *(illustrative timeout)* | `ACTIVE` → `DEGRADED_ZONE`; `HPC-CENTRAL` marks zone unavailable; paired zone mirrors last valid I/O state | Local fail-silent outputs; braking, steering, HV shutdown and propulsion control retained on `SAFETY-ISLAND` and `EDGE-LOCAL` | Zone restart, signed state resync and eFuse channel re-enable |
| R2 Power / eFuse trip | `ECU-EN-EFUSE` current or thermal trip; `ECU-EN-IBS` low voltage | Shed affected channels only; `ECU-EN-PWR` updates `shed_level`; critical rails CRIT-1/2/3 untouched | Affected comfort or thermal load off, warning on `ECU-IF-IC` | Fault cleared, authenticated `0x31` channel test, re-enable |
| R3 Brake redundancy | `ECU-CH-BBW` inconsistency, pressure fault or supply loss | `ECU-CH-BBW-RED` on independent supply assumes braking; `ECU-CH-ESC` / `ECU-CH-VDC` friction fallback | Fail-operational braking, minimal risk manoeuvre if ADS active | Dual-channel self-test and `ECU-SY-SAFE` release |
| R4 Steering / dynamics supervision | `ECU-CH-EPS` torque plausibility failure or `HPC-ADAS` command disagreement | `ECU-CH-VDC` and `ECU-CH-EPS` safety island limit torque; `ECU-AD-CTRL` requests MRM | Reduced assistance + driver warning, safe stop if unrecoverable | Sensor cross-check and watchdog recovery |
| R5 HPC compute failure | `HPC-ADAS` or `HPC-COCKPIT` watchdog, A/B boot failure or sensor disagreement | `ECU-SY-SAFE` asserts safe state; `ECU-AD-CTRL` / `ECU-CH-CA` independent channel executes MRM; cockpit safety island keeps tell-tales | `DEGRADED_ADAS` → `SAFE_STOP`; cluster safety surface retained | Partition restart or signed A/B rollback via `ECU-SY-BOOT` |
| R6 Backbone partition / switch fault | `ECU-NW-SW` link-loss or 802.1CB FRER elimination alarm | Redundant ring path and direct safety CAN FD channel take over; `ECU-NW-TSYNC` holds gPTP holdover | Sensor fusion degrades to available sensors, ADS MRM if timebase invalid | Ring healed and gPTP re-acquired |
| R7 HV / isolation fault | `ECU-PT-BMS` isolation below threshold, HVIL open or `ECU-EN-CCM` port fault *(illustrative)* | `ECU-PT-HV-JB` opens contactors on local safety path; `ECU-SY-EDR` captures pre-fault data | `FAULT_SAFE` HV off, contactors open, warning tell-tale | Root cause cleared and authenticated service reset |
| R8 Security / OTA rollback | `ECU-SY-SEC` IDS alert, failed signature or boot counter exceeded | `ECU-NW-FW` isolates guest or VLAN; `ECU-SY-UCM` / `ECU-SY-BOOT` roll back A/B slot to golden image | Previously verified software slot active, security event uploaded | Signed package verified and PKI certificate valid |

```mermaid
sequenceDiagram
  participant ZFL as ZCU-FL
  participant ZFR as ZCU-FR
  participant SAFE as ECU-SY-SAFE
  participant CH as ECU-CH-BBW and ECU-CH-EPS
  participant CENT as HPC-CENTRAL
  participant COCK as HPC-COCKPIT safety island
  participant DRV as Driver
  ZFL->>ZFR: Mirror front-left I/O and eFuse state
  Note over ZFL,CENT: ZCU-FL loses heartbeat and PWR-ZCU-FL eFuse trips
  SAFE->>SAFE: Detect heartbeat loss within FTTI
  SAFE->>CH: Assert independent safety rail and local safe state
  CH->>DRV: Retain braking and steering assist
  ZFR->>CENT: Report degraded zone and mirrored state
  CENT->>COCK: Publish DEGRADED_ZONE and warning request
  COCK->>DRV: Display zone warning tell-tale
  CENT->>ZFL: Attempt isolated restart and state resync
  ZFL-->>CENT: Heartbeat and eFuse channels recovered
  CENT->>COCK: Clear degraded state after verification
```

The failover principle is **no single zone or HPC is in the actuation path of an ASIL-D function**. `ZCU-FL` loss removes front-left lighting, door and radio rim functions but never removes braking, steering, propulsion or HV shutdown. Similarly, `HPC-ADAS` loss cannot remove `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` or `ECU-CH-ESC`; those ECUs hold the safe state while `ECU-AD-CTRL` or `ECU-CH-CA` completes the minimal risk manoeuvre.

```mermaid
stateDiagram-v2
  [*] --> NOMINAL
  NOMINAL --> DEGRADED_ZONE: ZCU heartbeat loss or eFuse trip
  NOMINAL --> DEGRADED_HPC: HPC watchdog or sensor disagreement
  DEGRADED_ZONE --> NOMINAL: Zone restart and state resync verified
  DEGRADED_ZONE --> SAFE_STOP: Braking or steering path unavailable
  DEGRADED_HPC --> SAFE_STOP: Minimal risk manoeuvre incomplete
  DEGRADED_HPC --> NOMINAL: A/B rollback and partition healthy
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
  NOMINAL --> PARK: IG_OFF with stay-alive retention
  PARK --> NOMINAL: Authenticated wake and boot checks OK
  PARK --> OFF: Quiescent timer expiry or low 12V
  OFF --> NOMINAL: KL30 wake from DKEY or ECL or IG_ON
```

## 8. Software migration path from legacy distributed ECUs to SDV zones

Migration is incremental so that certification evidence, service tooling and supplier algorithms can be reused (gate G5) while the hardware population consolidates. The stages align with `PARK` / `ACTIVE` power-mode changes and signed A/B OTA via `ECU-SY-UCM` and `ECU-SY-BOOT`.

| Phase | Architecture posture | Functions migrated | Gateway / protocol bridge | Certification and rollback strategy *(assumption)* |
|---|---|---|---|---|
| Phase 0 | Legacy distributed CAN FD / LIN / FlexRay / MOST with central gateway | None; baseline 58-user inventory | `ECU-NW-CGW` routing only, signal-level gateway | Retain supplier ASIL certificates; no functional change |
| Phase 1 | Gateway consolidation and service abstraction | Diagnostics, logging, time sync and OTA staging centralised | CAN FD / LIN → SOME/IP and DoIP over 1000BASE-T1; `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG` | Introduce `ECU-SY-UCM` and `ECU-SY-BOOT` A/B slots; golden image retained |
| Phase 2 | Zonal I/O and body migration | BCM, door modules, seats, lighting, wipers, climate, eFuse, rim radio into `ZCU-FL/FR/RL/RR` | Local LIN master and CAN FD termination in ZCU; signal-to-service translation at zone edge | Reuse ASIL-B safety mechanisms where interface is unchanged; per-zone rollback |
| Phase 3 | HPC virtualisation and domain fusion | IVI, cluster, HUD, navigation, voice, ADAS fusion, planning, energy and thermal supervision into `HPC-COCKPIT`, `HPC-ADAS`, `HPC-CENTRAL` | DDS for ADS, SOME/IP for cockpit and vehicle services, TSN gPTP timebase | Hypervisor FFI evidence, A/B partition update, per-partition health gate |
| Phase 4 | Shared safety supervision and SOA dynamic placement | Torque arbitration, fail-operational braking supervision, power-mode orchestration, security/OTA closed loop | Direct ASIL-D safety channels plus SecOC / MACsec service bus | ISO 26262 decomposition and ISO/SAE 21434 TARA sign-off; variant-portable manifests |

```mermaid
flowchart LR
  P0["Phase 0 distributed ECUs and CGW"] --> P1["Phase 1 gateway and OTA abstraction"]
  P1 --> P2["Phase 2 zonal I/O and body migration"]
  P2 --> P3["Phase 3 HPC virtualisation and fusion"]
  P3 --> P4["Phase 4 shared safety supervision and SOA"]
  P2 --> G5["G5 retain certified supplier ECU"]
  G5 --> P4
  P1 --> SEC["SecOC MACsec and PKI enablement"]
  SEC --> P4
```

| Legacy distributed function | Target primary host | Protocol translation | Reuse / recertification decision *(assumption)* | Rollback boundary |
|---|---|---|---|---|
| Standalone BCM, door, seat, lamp, wiper ECUs | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | LIN and CAN FD local termination → SOME/IP zone services | Reuse actuator drivers and anti-pinch logic; re-verify zone eFuse and supply | Per-zone A/B image, golden fallback |
| Head unit, cluster, HUD, navigation, audio head ECUs | `HPC-COCKPIT` | MOST / analogue audio → A2B, GMSL2, SOME/IP | Recertify safety tell-tale path on safety island; QM guests re-hosted | Per-partition A/B slot, safety surface retained |
| Telematics, eCall, key fob, Wi-Fi modules | `ZCU-FL` rim + `HPC-CENTRAL` service proxy | Cellular / GNSS / UWB retained at rim; TLS 1.3 service tunnel | Reuse modem and RF certification; re-run TARA for new service boundary | Modem firmware A/B plus secure element key rollback protection |
| Radar, camera, ultrasonic, parking ECUs | Rim sensors on `ZCU-*`, fusion on `HPC-ADAS` | CAN FD / GMSL2 → DDS with gPTP alignment | Reuse sensor ASIL-B front-ends; recertify fusion and planning | Sensor firmware slot plus HPC-ADAS partition rollback |
| ABS, ESC, airbag, EPS, BbW controllers | `SAFETY-ISLAND` dedicated ECUs | Retain deterministic CAN FD and hardwired safety I/O | G1 / G5: retain certified algorithms, integrate via secured gateway | Dedicated ECU A/B bootloader, independent safe state |
| Engine, transmission, inverter, BMS controllers | `EDGE-LOCAL` dedicated ECUs | Retain CAN FD torque and HVIL paths; `ECU-PT-VCU` arbitration exposed as service | G1 / G5: retain certified powertrain control | Dedicated ECU A/B bootloader, HV safe state |
| OBC, DC-DC, battery thermal, PTC controllers | `EDGE-LOCAL` + `ZCU-*` loop rim + `HPC-CENTRAL` supervisor | CAN FD local control + SOME/IP thermal supervision | Reuse converter safety certification; verify `ECU-EN-TSUP` arbitration | Converter firmware A/B + contactor open safe state |
| Firewall, OTA, VHM, diagnostics boxes | `HPC-CENTRAL` + `ZCU-*` agents | DoIP / UDS routing, MACsec, SecOC, UCM manifests | New SDV-native stack; TARA and SUMS evidence required | Central A/B slot + golden image rollback |

## 9. Cross-domain interfaces, timing and lifecycle placement

- **Timebase:** `ECU-NW-TSYNC` on `HPC-CENTRAL` is the gPTP grandmaster *(IEEE 802.1AS)*; `HPC-ADAS`, `HPC-COCKPIT` and all four `ZCU-*` are slaves with holdover on grandmaster loss. CAN FD sensors use time synchronisation where required for fusion *(illustrative accuracy target)*.
- **Service namespaces:** SOME/IP service instances are partitioned by safety class so QM cockpit guests subscribe to read-only vehicle-state services, while ASIL-B tell-tale and ASIL-D safety channels bypass the service bus through E2E-protected CAN FD or hardwired links.
- **Diagnostics:** `ECU-NW-DIAG` routes DoIP ISO 13400 to `ECU-SY-DCM` instances on `HPC-CENTRAL` and every `ZCU-*`; `ECU-SY-DEM` aggregates DFC/DTC events across all hosts and `ECU-SY-EDR` captures safety-relevant snapshots from the safety island.
- **OTA:** `ECU-SY-OTA` orchestrates campaigns, `ECU-SY-UCM` verifies signed manifests, and `ECU-SY-BOOT` enforces signed A/B slots and rollback on `HPC-*` and `ZCU-*`, with `ECU-SY-PKI` and `ECU-SY-HSM` holding certificates and keys.
- **Security:** `ECU-NW-FW`, `ECU-SY-SEC` and `ECU-SY-SOC` enforce zone segmentation, MACsec on the backbone, SecOC on safety-adjacent CAN FD, IDS rules and SIEM upload per UNECE R155.
- **Energy and thermal arbitration handoff ([APP-02-02](./modules/02-power-modes-and-energy-orchestration.md), [APP-02-03](./modules/02-power-modes-and-energy-orchestration.md), [APP-02-04](./modules/02-power-modes-and-energy-orchestration.md)):** `ECU-EN-TSUP` arbitrates battery, HV power-electronics and cabin thermal demand and returns derate ceilings to `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-V2L` and `ECU-EN-REGEN`; `ECU-PT-VCU` and `ECU-CH-ESC` blend regen against friction braking; `ECU-EN-PWR` issues signed `shed_level` commands to `ECU-EN-EFUSE` on low `ECU-EN-IBS` `lv_soc`, retaining `PWR-LV-CRITICAL`. Diagnostics trend these events in [APP-08-03](./modules/08-diagnostics-and-vehicle-health.md).
- **OTA rollback handoff ([APP-07-01](./modules/07-ota-and-software-lifecycle.md), [APP-07-02](./modules/07-ota-and-software-lifecycle.md), [APP-07-04](./modules/07-ota-and-software-lifecycle.md)):** activation is gated on `PARK`, 12 V and HV SOC thresholds, absent thermal derate and `ECU-SY-SAFE` veto clear *(illustrative)*; on boot-confirm failure `ECU-SY-BOOT` restores the previous verified A/B slot while `ECU-PT-BMS` / `ECU-PT-HV-JB` keep HV contactors open and `HPC-COCKPIT` retains the direct cluster tell-tale. `ECU-SY-PKI`, `ECU-SY-HSM` and [APP-09-01](./modules/09-security-isolation-and-trust.md) enforce signature and monotonic anti-rollback checks.
- **Diagnostics routing and security isolation handoff ([APP-08-01](./modules/08-diagnostics-and-vehicle-health.md), [APP-08-02](./modules/08-diagnostics-and-vehicle-health.md), [APP-09-02](./modules/09-security-isolation-and-trust.md), [APP-09-03](./modules/09-security-isolation-and-trust.md), [APP-09-04](./modules/09-security-isolation-and-trust.md)):** `ECU-NW-DIAG` routes authenticated DoIP/UDS through `ECU-SY-DCM` to ZCU and edge targets, `ECU-SY-DEM` isolates root-cause faults, and [APP-08-04](./modules/08-diagnostics-and-vehicle-health.md) seals forensic and rollback evidence; `ECU-NW-FW`, `ECU-SY-SEC` and hypervisor IOMMU isolation prevent a QM guest or IT-only intrusion from commanding ASIL-D actuators, with `ECU-SY-SAFE` corroborating any MRM.

## 10. Open calibration items

1. Confirm every *(illustrative)* gate classification, ASIL target and FTTI against the OEM HARA and TARA for each variant.
2. Measure bus load on backbone TSN, zone CAN FD and LIN trunks under worst-case start-up, OTA staging and diagnostic sessions; adjust gate bandwidth reservations.
3. Validate measured active and quiescent currents per host against the Section 6 budget and set final eFuse trip classes and shedding order.
4. Complete thermal simulation and coolant-loop derate curves shared by `ECU-EN-TSUP`, `ECU-EN-OBC`, `ECU-EN-DCDC` and `HPC-ADAS`.
5. Define canonical gPTP domain, VLAN plan, SOME/IP service IDs and DDS topics per variant.
6. Freeze variant content matrix for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` *(assumption today)*.
7. Verify FFI evidence for `HPC-COCKPIT` and `HPC-ADAS` hypervisor partitions under ISO 26262 Part 6.
8. Finalise software migration phase gates, supplier certification reuse decisions (G5) and rollback test plans with `ECU-SY-UCM`.

## Reality Cross-Check

| Claim | Basis | Limitation |
|---|---|---|
| Four-zone plus central and dual upper HPC topology with retained deterministic safety island matches published zonal architecture trends | Derivation from [sdv-architecture-overview.md](./sdv-architecture-overview.md) and public Tier-1 / analyst zonal E/E architecture papers, accessed 2026-12-26 | No single OEM production network is claimed; 153 IDs are a superset across ICE, HEV, BEV and SDV variants |
| Placement gates G1–G5 are consistent with ISO 26262 ASIL / FTTI allocation and ISO/SAE 21434 security partitioning | ISO 26262:2018 Parts 3 and 6, ISO/SAE 21434:2021, AUTOSAR CP/AP, UNECE R155/R156, accessed 2026-12-26 | All ASIL, FTTI, latency, power, thermal, quiescent and bus-load figures are *(illustrative)* or *(assumption)* |
| Zone eFuse, central power-mode orchestration and redundant safety rails enable staged load shedding and zone failover | Public smart-power-switch and AUTOSAR power/Dem practice, IEEE 802.1CB frame replication, accessed 2026-12-26 | Measured current, thermal and failover times require hardware-in-the-loop and vehicle validation |

## References

1. ISO 26262:2018, Road vehicles — Functional safety, Parts 3, 4, 6 and 8 - accessed 2026-12-26.
2. ISO/SAE 21434:2021, UNECE R155 (CSMS) and UNECE R156 (SUMS) - accessed 2026-12-26.
3. ISO 14229-1 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD / CAN XL), ISO 17987 (LIN 2.2A) - accessed 2026-12-26.
4. IEEE 802.1AS (gPTP), 802.1Qbv, 802.1Qci, 802.1CB (TSN), IEEE 802.3ch / 802.3cy automotive Ethernet - accessed 2026-12-26.
5. AUTOSAR Classic Platform and Adaptive Platform specifications, SOME/IP, SOME/IP-SD, DDS, SecOC, UCM and Dem - accessed 2026-12-26.
6. Public SoC and platform documentation: Infineon AURIX TC3x/TC4x, NXP S32E/S32G/S32K3/S32Z, Renesas R-Car, Texas Instruments Jacinto, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride and Cockpit - accessed 2026-12-26.
7. Baseline repository documents: [sdv-architecture-overview.md](./sdv-architecture-overview.md), [ecu-master-catalogue.md](./ecu-master-catalogue.md), [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md), [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md) - 2026-12-26.
