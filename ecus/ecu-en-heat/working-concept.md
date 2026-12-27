# ECU-EN-HEAT Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and compressor inverter ownership

**`ECU-EN-HEAT` on `ZCU-FR` is the sole owner of the refrigerant compressor inverter drive** — including its HV DC-link interface, isolated gate drivers, motor phase current sensing, speed/torque control and hardware overcurrent/overtemperature trip. `ECU-EN-TSUP` on `HPC-CENTRAL` is the cross-loop *arbitrator* that issues thermal mode and derate ceilings (battery > HV power electronics > cabin > solar is an *(assumption)* priority, explicitly mode-dependent per `G-D6-07`), but it **never** commands compressor gate drive directly. `ECU-EN-COOLP` owns coolant pumps and multi-port valves on their respective zone controllers; `ECU-EN-CTHERM` owns the cabin PTC stages; `ECU-BD-CLIM-Z` owns cabin HVAC air-side control. `ECU-EN-HEAT` holds the local actuator fallback when `ECU-EN-TSUP` SOME/IP supervision is lost.

Integrated thermal management (ITMS) in production and near-production EVs couples a refrigerant loop (electric compressor, expansion valves, chiller, water-cooled condenser) with one or more coolant loops through multi-port valves; published work describes a **14-way valve** selecting flow direction and rate between battery, motor/inverter and cabin loops ([R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729), accessed 2026-12-26). A prototype R290 heat-pump module with **≈190 g refrigerant** achieved **≈11 kW cooling / ≈16 kW heating** under investigated conditions ([SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031), accessed 2026-12-26). Experimental R290 ITMS work shows electronic expansion valve (EXV) opening and compressor speed are the dominant control variables for COP and heat-transfer rate ([R290 ITMS experiment](https://www.mdpi.com/1996-1073/18/4/802), accessed 2026-12-26), while CO2 heat-pump studies report up to 10 % COP improvement through coordinated expansion-valve/compressor control ([CO2 heat-pump study](https://www.sciencedirect.com/science/article/pii/S0196890424002401), accessed 2026-12-26). Battery-loop flow studies compared 1.5 / 2.5 / 3.5 L/min with 2.5 L/min as a balanced point in the studied plate heat exchanger ([R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955), accessed 2026-12-26).

Refrigerant choice is a programme decision with safety consequences: R290 (propane, GWP 3) offers high efficiency at low charge but is A3 flammable, requiring charge-limit, leak-detection and cabin flame-propagation analysis; R1234yf/R134a or CO2 alternatives have different pressure and flammability envelopes. HV shock protection for the compressor inverter follows [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) (>= 100 ohm/V DC, >= 500 ohm/V AC), not ISO 15118.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-HEAT` | Consequence |
|---|---|---|
| `G1` | **Local fast inverter protection retained.** Compressor inverter overcurrent, discharge overpressure and HV isolation trips must execute on the `ZCU-FR` inverter board without Ethernet dependency. | Dedicated hardware comparator gate-off and local safety runnable; no HPC dependency for safe state. |
| `G2` | **Pass / dominant.** Compressor, EXVs, refrigerant sensors and front thermal actuators are physically `ZCU-FR` I/O. | Host `ZCU-FR`; LIN to local valves/sensors and CAN FD E2E to `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-BTHERM`. |
| `G3` | **Advisory arbitration only.** `ECU-EN-TSUP` on `HPC-CENTRAL` publishes mode and derate ceilings over SOME/IP; `ECU-BD-CLIM-Z` publishes cabin demand. | Consumed as bounded setpoints with range/freshness check; local fallback mode active on G3 loss. |
| `G4` | **Shared independent supervision.** `ECU-PT-HV-JB` isolation/HVIL and `ECU-SY-SAFE` hard-wired HV shutdown; independent pressure/temperature cut-out on refrigerant loop. | Independent hardware cut-off can stop compressor even if primary inverter control fails. |
| `G5` | **Dedicated retention criterion.** Certified compressor inverter motor-control and EXV scheduling algorithms stay on `ZCU-FR` to avoid refrigerant-system recertification on migration *(assumption)*. | Versioned CRC-protected calibration and A/B OTA staging. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `ZCU-FR`, gates `G2` + local `G1` inverter protection | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `DERIVED`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | 32-bit automotive MCU with hardware compressor inverter gate driver, 3-phase current/voltage sense, LIN/CAN FD, HSM *(illustrative class)* | Catalogue `S32K3 + inverter drive`; no vendor part mandated |
| Software stack | AUTOSAR CP: MCAL (ADC, PWM, LIN, CAN FD), E2E, SecOC, Dem/Dcm, WdgM, RTE/VFB; SOME/IP↔signal translation at `ZCU-FR` ↔ `HPC-CENTRAL` boundary | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6 |
| Refrigerant / actuator envelope | 30–150 W actuator and inverter control *(illustrative)* from D6 baseline; R290 prototype ≈11 kW cooling / ≈16 kW heating with ≈190 g charge (sourced study-specific, not a vehicle target); EXV, chiller, water-cooled condenser, multi-port valve interface | [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031), [R290 ITMS](https://www.mdpi.com/1996-1073/17/22/5729), [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) §11 accessed 2026-12-26 |
| HV / LV electrical | HV inverter fed from HV DC link via `ECU-PT-HV-JB` with isolation >= 100 ohm/V DC; 12 V control electronics ISO 16750-2 Code A 6–16 V and load dump pulses | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26 |
| Timing / safety | Compressor inverter loop 1 ms *(illustrative)*; thermal mode/EXV update 50–200 ms *(illustrative)*; inverter fault trip < 20 ms *(illustrative)*; parked quiescent < 0.05 W *(assumption)* | D6 `REQ-EN-PER-001..002`, `REQ-EN-ENV-003`, [D6 web evidence §4](../web-evidence/06-energy-charging-thermal.md) |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy SecurityAccess), `0x29` (Authentication), `0x2E`, `0x31`; E2E + SecOC on safety PDUs; HSM-backed `0x29` | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; heat-pump cabin + battery chiller/heating *(assumption)* | Compressor displacement/inverter map and refrigerant charge per platform |
| `VAR-PSUV-001` | Enabled; higher cabin and battery thermal capacity *(assumption)* | Dual evaporator / multi-port valve map, battery fast-charge preconditioning mode |
| `VAR-CVAN-001` | Basic *(assumption)* refrigerant cooling with reduced heat-pump modes | Simplified EXV map and cargo/cabin isolation valve configuration |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration inhibits compressor inverter enable and defaults to safe cooling mode.

### 1.5 Diagram 1 — ECU context, refrigerant and coolant path

```mermaid
flowchart LR
    subgraph EXT["Thermal Loads And HV Supply"]
        HVJB["ECU-PT-HV-JB HV DC Link And HVIL"]
        BATT["Traction Battery Loop"]
        CAB["Cabin Air And Heater Core"]
        PWR["Power Electronics Loop"]
    end
    subgraph G2["G2 ZCU-FR ECU-EN-HEAT Compressor Inverter Owner"]
        COMP["Electric Compressor And Inverter"]
        EXV["Electronic Expansion Valves"]
        CHIL["Chiller And Water Cooled Condenser"]
        CMOD["SWC-EN-HEAT-COMP"]
        MMOD["SWC-EN-HEAT-MODE"]
        SMOD["SWC-EN-HEAT-SAFE"]
    end
    subgraph G3["G3 HPC-CENTRAL"]
        TSUP["ECU-EN-TSUP Loop Arbitrator"]
        CLIM["ECU-BD-CLIM-Z Cabin Demand"]
    end
    subgraph G4["G4 Independent Supervision"]
        CP["ECU-EN-COOLP Pumps And Valves"]
        BTH["ECU-EN-BTHERM Cell Thermal"]
        CTH["ECU-EN-CTHERM PTC Heater"]
        SYSAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    HVJB -->|"HV DC and isolation state"| COMP
    TSUP -->|"thermal mode and derate ceiling SOME IP"| MMOD
    CLIM -->|"cabin demand"| MMOD
    BTH -->|"cell_t E2E"| SMOD
    MMOD -->|"comp_speed_setpoint and EXV opening"| CMOD
    MMOD --> EXV
    SMOD -->|"inverter gate enable and comparator trip"| COMP
    COMP --> CHIL
    EXV --> CHIL
    CHIL -->|"coolant heat transfer"| BATT
    CHIL --> PWR
    CHIL --> CAB
    CP -->|"coolant flow E2E"| SMOD
    SMOD -->|"hardwired shutdown request"| SYSAFE
    CTH -->|"PTC status"| TSUP
```

### 1.6 Diagram 2 — Placement gates and compressor-enable authority chain

```mermaid
flowchart TD
    A["G0 Thermal Demand And Variant Coding"] --> B["G3 ECU-EN-TSUP Mode And Derate Ceiling"]
    B --> C["G2 ECU-EN-HEAT Local Mode And EXV Schedule"]
    C --> D["G4 ECU-PT-HV-JB Isolation And ECU-EN-COOLP Flow Plausibility"]
    D --> E{"G1 Inverter Current Pressure Temp And Refrigerant Leak Clear?"}
    E -->|"no"| Z["FAIL_SAFE Compressor Gate Off And Hardwired Shutdown"]
    E -->|"yes"| F["G2 Compressor Inverter Released At Bounded Speed"]
    F --> G["Continuous Discharge Pressure And Superheat Monitoring"]
    G --> E
    E -->|"yes"| H["G5 Lockstep Runnable And MISRA C Guard"]
    H --> F
```

---
