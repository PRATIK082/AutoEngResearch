# ECU-EN-HEAT ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

# ECU-EN-HEAT — Heat Pump / Refrigerant Compressor ECU Deep V-Model Dossier

**Canonical ID:** `ECU-EN-HEAT` · **Canonical name:** `Heat Pump / Refrigerant Compressor ECU` · **Catalogue entry:** `DERIVED`  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `ZCU-FR` / gate `G2` (with `G1` local compressor inverter safety loop and `G4` HV/shock supervision)  
**Host:** `ZCU-FR` · **SoC class:** 32-bit automotive MCU + integrated refrigerant compressor inverter drive class *(illustrative, S32K3 + inverter drive per catalogue)* · **Stack:** AUTOSAR Classic Platform (CP), CAN FD, LIN, E2E, SecOC, UDS/DoIP · **Safety:** ASIL-B *(illustrative)* allocated safety-goal integrity  
**Input provenance:** `DERIVED` (canonical derived entry for production heat-pump/refrigerant compressor), `WEB-A##` (ITMS / R290 / heat-pump evidence), `USER-##` (D6 domain derivation)  
**Date / access date:** 2026-12-26 · **Branch:** `research/complete-ecu-vcycle-and-architecture`

**Parent links:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 zonal architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

> **Calibration rule:** every ASIL, FTTI, cadence, kW, pressure, refrigerant charge, temperature, flow and threshold figure not quoted verbatim from a cited public standard or study in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, refrigerant selection, pressure-vessel/flammability compliance and thermal-map calibration. ASIL is an attribute of a derived safety goal, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); catalogue `ASIL-B` denotes the allocated safety-goal integrity for compressor inverter and refrigerant-loop protection.

---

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

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenario IDs in `../domains/06-energy-charging-thermal.md` and allocate to the SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | HEAT SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-HEAT-001` Cabin heating with heat-pump mode | Cold ambient, cabin heating demand, HV isolation valid, refrigerant charge/pressure nominal | `ECU-EN-HEAT`, `ECU-EN-TSUP`, `ECU-BD-CLIM-Z`, `ECU-EN-COOLP` | `MODE` -> `COMP` -> `SAFE` | Compressor inverter and EXV schedule deliver heat-pump heating with COP-aware speed control; `SCN-EN-THM-010`, `UC-EN-010` |
| `UC-HEAT-002` Battery fast-charge preconditioning and chiller cooling | Route to DC fast charger, cell temperature outside fast-charge window *(illustrative)* | `ECU-EN-TSUP`, `ECU-EN-HEAT`, `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-PT-BMS` | `MODE` -> `COMP` -> `SAFE` | Chiller mode prioritised over cabin demand per variant calibration *(G-D6-07 assumption)*; `UC-EN-002` |
| `UC-HEAT-003` Cabin versus battery thermal conflict arbitration | Simultaneous battery cooling and cabin heating demand | `ECU-EN-TSUP`, `ECU-EN-HEAT`, `ECU-EN-CTHERM`, `ECU-EN-COOLP` | `MODE` -> `SAFE` | Deterministic priority with transparent driver derate notification; PTC assists if heat-pump capacity insufficient; `SCN-EN-THM-010` |
| `UC-HEAT-004` G3 arbitration loss and local actuator fallback | `ECU-EN-TSUP` SOME/IP supervision lost or stale | `ECU-EN-HEAT`, `ECU-EN-TSUP`, `ECU-EN-COOLP` | `SAFE` -> `MODE` | Local safe cooling mode with bounded compressor speed and EXV position; DTC latched; `G-D6-07` |
| `UC-HEAT-005` Discharge overpressure, inverter overcurrent or refrigerant leak trip | Discharge pressure above cut-off *(illustrative)*, compressor phase overcurrent, or refrigerant leak/flammable-gas sensor active | `ECU-EN-HEAT`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | `SAFE` -> `COMP` | Comparator inverter gate-off, EXV safe position, hard-wired HV shutdown request on HV/isolation fault; `REQ-EN-SAF-001` |
| `UC-HEAT-006` Thermal runaway precursor escalation | Cell temperature or rise-rate exceeds precursor threshold *(illustrative)* | `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-HEAT`, `ECU-SY-SAFE` | `MODE` -> `SAFE` -> `COMP` | Maximum coolant flow, compressor stop where required, hard-wired HV shutdown on escalation; `SCN-EN-TRM-011` |
| `UC-HEAT-007` UDS service and authenticated OTA staging | PARK, IG_OFF, HV contactors open, `0x29` Authentication unlocked | `ECU-EN-HEAT`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `SAFE` -> `MODE` | A/B slot verify with rollback; EXV/inverter self-test via `0x31` only with compressor stopped; `REQ-EN-SEC-004` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-HEAT-001..007`):

```mermaid
flowchart TD
    U1["UC-HEAT-001 Cabin Heat Pump"] --> MD["SWC-EN-HEAT-MODE"]
    U2["UC-HEAT-002 Battery Preconditioning"] --> MD
    U3["UC-HEAT-003 Thermal Conflict"] --> MD
    U4["UC-HEAT-004 G3 Fallback"] --> SF["SWC-EN-HEAT-SAFE"]
    U5["UC-HEAT-005 Pressure And Overcurrent Trip"] --> SF
    U6["UC-HEAT-006 Runaway Precursor"] --> SF
    U7["UC-HEAT-007 UDS And OTA"] --> SF
    MD -->|"comp_speed_setpoint and EXV targets"| CP["SWC-EN-HEAT-COMP"]
    SF -->|"gate_enable and derate"| CP
    CP --> INV["Compressor Inverter Owned By ECU-EN-HEAT"]
    SF --> SYSAFE["ECU-SY-SAFE And ECU-PT-HV-JB"]
    SF --> DEM["Dem Dcm SecOC"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-HEAT` on `ZCU-FR` shall own the refrigerant compressor inverter and execute electric compressor speed/torque control, EXV opening and heat-pump mode scheduling from bounded `ECU-EN-TSUP` mode/derate ceilings and local refrigerant pressure/temperature measurements. | Single inverter authority and deterministic ITMS control | ASIL-B *(illustrative)* / P0 | [R290 ITMS experiment](https://www.mdpi.com/1996-1073/18/4/802), [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031) accessed 2026-12-26; `REQ-EN-FUN-003`, `UC-EN-010` | `ATP-HEAT-SYS1`, `STP-HEAT-SYS2` refrigerant loop HIL | `UC-HEAT-001`, `UC-HEAT-002` |
| `REQ-HEAT-FUN-002` | SYS.2 / SWE.1 | On loss of `ECU-EN-TSUP` G3 supervision, `ECU-EN-HEAT` shall enter a local safe cooling mode with bounded compressor speed and EXV position using last valid coolant-flow and cell-temperature evidence, without waiting for HPC recovery. | Local actuator fallback for multi-port valve contention | ASIL-B *(illustrative)* / P1 | [D6 web evidence §2.6 and §5 G-D6-07](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-FUN-003` | `STP-HEAT-SYS2` G3 loss HIL | `UC-HEAT-004` |
| `REQ-HEAT-FUN-003` | SYS.2 / SWE.1 | The heat-pump controller shall coordinate compressor speed and EXV opening to maintain superheat and discharge pressure limits across heating, cooling, dehumidify, battery-chiller and waste-heat-recovery modes. | COP and refrigerant protection | QM / ASIL-B *(illustrative)* / P1 | [R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729), [CO2 heat-pump study](https://www.sciencedirect.com/science/article/pii/S0196890424002401) accessed 2026-12-26 | `ITP-HEAT-SWE2` mode/superheat simulation | `UC-HEAT-001`, `UC-HEAT-003` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-PER-001` | SYS.2 / HWE | Compressor inverter overcurrent, discharge overpressure and HV isolation faults shall disable inverter gate drive within < 20 ms *(illustrative)* via independent comparator/hardware path without Ethernet dependency. | G1 local fast inverter protection | ASIL-B *(illustrative)* / P0 | `REQ-EN-PER-001`, `REQ-EN-SAF-001` | `STP-HEAT-SYS2` + `STP-HEAT-HWE` fault-injection timing | `UC-HEAT-005` |
| `REQ-HEAT-PER-002` | SWE.1 / SWE.2 | Compressor inverter control runnable shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)*; thermal mode and EXV runnable shall execute at 50–200 ms *(illustrative)* with WCET <= 500 us *(illustrative)*. | Deterministic inverter and thermal-loop control | ASIL-B *(illustrative)* / P0 | `REQ-EN-PER-002`, [D6 web evidence §4](../web-evidence/06-energy-charging-thermal.md) | `ITP-HEAT-SWE2` scheduling trace + WCET | `UC-HEAT-001`, `UC-HEAT-003` |
| `REQ-HEAT-PER-003` | SYS.2 / SWE.1 | `ECU-EN-TSUP` mode/derate supervision timeout shall be <= 200 ms *(illustrative)* before fallback to local safe cooling; `ECU-EN-COOLP` coolant-flow plausibility shall be checked before compressor release. | Prevent valve contention and dry running | ASIL-B *(illustrative)* / P1 | `G-D6-07`; `REQ-EN-FUN-003` | `STP-HEAT-SYS2` HIL timeout injection | `UC-HEAT-004` |

### 3.3 Safety requirements (ISO 26262 / ISO 6469-3 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent uncontrolled compressor inverter energisation, refrigerant overpressure burst or sustained HV output when HVIL/isolation is invalid (below >= 100 ohm/V DC / >= 500 ohm/V AC), discharge pressure exceeds cut-off, coolant flow is lost, or a refrigerant leak/flammable-gas alarm is latched; safe state = inverter gate-driver disable, EXV to safe position and hard-wired HV shutdown request via `ECU-SY-SAFE`. | HARA: electric shock, overpressure, flammable refrigerant release and thermal hazard caused by E/E malfunction | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), [R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729) accessed 2026-12-26; `REQ-EN-SAF-001`, `HAZ-EN-001` | `ATP-HEAT-SYS1`, `STP-HEAT-SYS2`, `STP-HEAT-HWE` | `UC-HEAT-005`, `UC-HEAT-006` |
| `REQ-HEAT-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`comp_rpm`, `evap_temp`, `discharge_p`, `hp_mode`, `coolant_flow`, `cell_t_max`, `derate_ceiling`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 50–200 ms)* and default to bounded safe cooling on E2E loss. | Detect corrupted or stale cross-loop commands | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002` | `ITP-HEAT-SWE2` E2E error injection | `UC-HEAT-003`, `UC-HEAT-004` |
| `REQ-HEAT-SAF-003` | SWE.1 / SWE.3 | Compressor gate enable shall use dual-inverted safety storage with independent comparator overcurrent and discharge-pressure hard trip; software shall verify consistency before every inverter enable and latch a fault on mismatch. | Independent hardware/software safety mechanism and FFI | ASIL-B *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26 | `UTP-HEAT-SWE3`, `UTP-HEAT-SWE4` fault injection | `UC-HEAT-005` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-SEC-001` | SYS.2 / SWE.1 | Safety-relevant CAN FD compressor and valve PDUs shall be SecOC-authenticated with freshness counters; spoofed `derate_ceiling` or `hp_mode` frames shall be discarded with fallback to local safe cooling on repeated loss. | Protect inverter and valve command integrity | SEC / ASIL-B *(illustrative)* / P1 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-HEAT-SWE2` SecOC fuzzing | `UC-HEAT-004` |
| `REQ-HEAT-SEC-002` | SYS.2 / SWE.2 | Diagnostic privilege elevation for refrigerant map or compressor calibration shall use UDS `0x29` Authentication with HSM-backed challenge-response (distinct from legacy `0x27` SecurityAccess); OTA updates shall use signed A/B slots with rollback per UN R156 01 series. | Diagnostic privilege boundary and safe update | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `ITP-HEAT-SWE2` `0x29` + OTA fault injection | `UC-HEAT-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-DIA-001` | SWE.1 / SWE.3 | `ECU-EN-HEAT` shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (compressor speed, inverter phase current, discharge pressure, evaporator temperature, EXV opening, coolant flow, refrigerant leak status) and fault-counter/debounce status. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-HEAT-SWE2` UDS `0x19` bench | `UC-HEAT-005`, `UC-HEAT-006` |
| `REQ-HEAT-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`comp_rpm`, `evap_temp`, `discharge_p`, `hp_mode`, `exv_pos`) and `0x31` RoutineControl for compressor inverter gate, EXV and refrigerant leak self-tests, gated by `0x29` Authentication with compressor stopped and HV contactors open (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe inverter enable | QM / P2 | `REQ-EN-DIA-002` | `ITP-HEAT-SWE2` DID/RID conformance | `UC-HEAT-007` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` and `VAR-PSUV-001` shall enable full heat-pump capability and `VAR-CVAN-001` basic cooling *(assumption)*; refrigerant type, charge mass, EXV set and priority map are variant-coded calibration items. | Vehicle-line thermal architecture differentiation | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md), [D6 web evidence §5 G-D6-07](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-CFG-001..003` | `ATP-HEAT-DOM` variant matrix | `UC-HEAT-001` |
| `REQ-HEAT-CFG-002` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall inhibit compressor inverter enable and default to safe cooling. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-HEAT-SWE3` config corruption injection | `UC-HEAT-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-IF-001` | SYS.2 / HWE | `ECU-EN-HEAT` shall terminate the HV DC-link feed to its compressor inverter via `ECU-PT-HV-JB`, drive the electric compressor and EXVs through local HV/LV outputs, and sample discharge pressure, evaporator temperature, superheat and refrigerant leak sensors; refrigerant charge and pressure rating shall match the selected refrigerant *(assumption)*. | Physical refrigerant and inverter integration with explicit ownership | ASIL-B *(illustrative)* / P0 | [R290 ITMS experiment](https://www.mdpi.com/1996-1073/18/4/802), [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-HEAT-HWE` refrigerant bench + HV isolation test | `UC-HEAT-001`, `UC-HEAT-005` |
| `REQ-HEAT-IF-002` | SYS.2 / SWE.2 | CAN FD signals `comp_rpm`, `evap_temp`, `discharge_p`, `hp_mode`, `coolant_flow`, `cell_t_max`, `derate_ceiling` shall carry E2E CRC + counter with timeout supervision *(illustrative 10–200 ms cycle)* and SecOC MAC on safety-relevant PDUs; LIN connects local valves/sensors; `ZCU-FR` ↔ `HPC-CENTRAL` uses SOME/IP-to-signal translation. | Detect corrupted/stale bus data across thermal loops | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003` | `ITP-HEAT-SWE2` bus fault injection | `UC-HEAT-003`, `UC-HEAT-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HEAT-ENV-001` | HWE / SYS.2 | Compressor inverter and `ZCU-FR` electronics shall satisfy UN R10 conducted/radiated emission and immunity limits without disturbing `PWR-LV-CRITICAL` or `ECU-EN-IBS` sensing. | Type-approval EMC for HV inverter on zonal controller | QM / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-HEAT-HWE` EMC chamber | `UC-HEAT-001` |
| `REQ-HEAT-ENV-002` | HWE | 12 V control electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled compressor inverter enable or loss of EXV safe position. | Automotive electrical transient robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-HEAT-HWE` transient pulse bench | `UC-HEAT-005` |
| `REQ-HEAT-ENV-003` | HWE / SYS.2 | Compressor inverter and motor shall derate on inverter/coil temperature above the calibrated ceiling *(illustrative)* and trip at overtemperature cut-off *(illustrative)*; underhood/front-zone hardware shall meet ISO 16750-4 climatic loads *(assumption)*. | Prevent inverter and compressor overheating | ASIL-B *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-HEAT-HWE` thermal chamber + HIL | `UC-HEAT-005` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001` and `MOD-EN-002` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-HEAT-DOM-001`, `HAZ-EN-001` | Vehicle thermal policy, compressor inverter ownership on `ZCU-FR`, refrigerant and priority-map applicability `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-HEAT-DOM-001` | Vehicle acceptance on cabin/battery thermal conflict, fast-charge preconditioning and refrigerant safety | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 / `**Status**: Approved` |
| `SYS.1` | `REQ-HEAT-SYS1-001` | Customer-visible `UC-HEAT-001..007`, Safety Goal (inverter / overpressure / refrigerant leak), FTTI < 20 ms *(illustrative)* | `ATP-HEAT-SYS1-001` | Vehicle HARA acceptance, safety-goal verification, driver derate notification | `REQ-EN-SYS1-001`, `REQ-HEAT-SAF-001` | G1 / `**Status**: Approved` |
| `SYS.2` | `SYS-HEAT-SYS2-001`, `HAZ-EN-002` | G2 + local G1 allocation, TSR, independent comparator trip, E2E + SecOC, G3 fallback, HW/SW partition | `STP-HEAT-SYS2-001` | HIL: mode conflict, G3 loss, pressure/overcurrent trip, leak alarm, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-HEAT-PER-001` | G2 / `**Status**: Approved` |
| `HWE` | `ARCH-HEAT-HW-001` | HV compressor inverter, isolated gate drivers, EXV drivers, pressure/temp/leak sensors, comparator trip, UN R10 / ISO 16750 margins | `STP-HEAT-HWE-001` | Refrigerant bench, EMC chamber, transient pulses, climatic chamber, isolation measurement | `ARCH-EN-HW-001`, `REQ-HEAT-ENV-001..003` | G3 / `**Status**: Approved` |
| `SWE.1` | `REQ-HEAT-SWE1-001` | SSR for compressor speed, EXV/superheat, mode arbitration, fallback, E2E/SecOC, Dem, config CRC | `STP-HEAT-SWE1-001` | SIL requirement verification with injected pressure, flow and ADC faults | `REQ-EN-SWE1-001`, `REQ-HEAT-FUN-001..003` | G3 / `**Status**: Approved` |
| `SWE.2` | `ARCH-HEAT-SW-001` | AUTOSAR CP layering, 3 SWCs, RTE/VFB ports, runnable scheduling, G3 signal-to-service translation | `ITP-HEAT-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, TSUP/COOLP simulator | `ARCH-EN-SW-001`, `REQ-HEAT-IF-001..002` | G3 / `**Status**: Approved` |
| `SWE.3` | `MOD-HEAT-SWC-001` | Per-SWC runnable and state-machine contracts, EXV and speed limits, safe-state branches (Section 5) | `UTP-HEAT-SWE3-001` | Module unit tests: pressure/speed boundary, injected ADC faults, E2E corruption, stubbed Dem | `MOD-EN-001` | G4 / `**Status**: Approved` |
| `SWE.4` | `MOD-HEAT-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted enable, bounded loops, explicit init | `UTP-HEAT-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET | `MOD-EN-002`, `REQ-HEAT-SAF-003` | G5 / `**Status**: Approved` |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-HEAT-DOM-001 ATP-HEAT-DOM-001"] --> S1["REQ-HEAT-SYS1-001 ATP-HEAT-SYS1-001"]
    S1 --> S2["SYS-HEAT-SYS2-001 STP-HEAT-SYS2-001"]
    S2 --> HW["ARCH-HEAT-HW-001 STP-HEAT-HWE-001"]
    S2 --> SW1["REQ-HEAT-SWE1-001 STP-HEAT-SWE1-001"]
    SW1 --> SW2["ARCH-HEAT-SW-001 ITP-HEAT-SWE2-001"]
    SW2 --> SW3["MOD-HEAT-SWC-001 UTP-HEAT-SWE3-001"]
    SW3 --> SW4["MOD-HEAT-CODE-001 UTP-HEAT-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-HEAT-DOM-001` -> `REQ-HEAT-SYS1-001` -> `SYS-HEAT-SYS2-001` -> `REQ-HEAT-SWE1-001` -> `ARCH-HEAT-SW-001` -> `MOD-HEAT-SWC-001` -> `MOD-HEAT-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-HEAT` slice | **Status**: Approved |
| `ATP-HEAT-DOM-001` <-> `REQ-HEAT-DOM-001`; `ATP-HEAT-SYS1-001` <-> `REQ-HEAT-SYS1-001`; `STP-HEAT-SYS2-001` <-> `SYS-HEAT-SYS2-001`; `STP-HEAT-HWE-001` <-> `ARCH-HEAT-HW-001`; `STP-HEAT-SWE1-001` <-> `REQ-HEAT-SWE1-001`; `ITP-HEAT-SWE2-001` <-> `ARCH-HEAT-SW-001`; `UTP-HEAT-SWE3-001` <-> `MOD-HEAT-SWC-001`; `UTP-HEAT-SWE4-001` <-> `MOD-HEAT-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-EN-002` (TSR) -> `REQ-HEAT-SAF-001..003` (SSR) -> `SWC-EN-HEAT-SAFE` mechanisms -> defensive guards | Safety case D6 FTA/FMEA + refrigerant hazard analysis | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `**Implements**:` directives and paired gate status

| Development artefact | `**Implements**:` directive | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-HEAT-DOM-001` / `HAZ-EN-001` | `**Implements**: REQ-EN-CFG-001..003`, `UC-EN-002`, `UC-EN-010`, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-HEAT-DOM-001` | `**Status**: Approved` |
| `REQ-HEAT-SYS1-001` | `**Implements**: REQ-EN-FUN-003`, `REQ-EN-SAF-001`, `UC-HEAT-001..007` | `ATP-HEAT-SYS1-001` | `**Status**: Approved` |
| `SYS-HEAT-SYS2-001` / `HAZ-EN-002` | `**Implements**: REQ-EN-PER-001..003`, `REQ-EN-SAF-001`, `REQ-EN-SEC-003`, `REQ-EN-IF-002`, `REQ-EN-IF-003` | `STP-HEAT-SYS2-001` | `**Status**: Approved` |
| `ARCH-HEAT-HW-001` | `**Implements**: REQ-EN-ENV-001..004`, `REQ-EN-IF-001`, `REQ-HEAT-PER-001` | `STP-HEAT-HWE-001` | `**Status**: Approved` |
| `REQ-HEAT-SWE1-001` | `**Implements**: REQ-EN-DIA-001..002`, `REQ-EN-SEC-002`, `REQ-EN-CFG-004` | `STP-HEAT-SWE1-001` | `**Status**: Approved` |
| `ARCH-HEAT-SW-001` | `**Implements**: REQ-EN-PER-002`, `REQ-EN-SEC-004`, `REQ-EN-IF-002` | `ITP-HEAT-SWE2-001` | `**Status**: Approved` |
| `MOD-HEAT-SWC-001` | `**Implements**: MOD-EN-001`, `SWC-EN-HEAT-COMP`, `SWC-EN-HEAT-MODE`, `SWC-EN-HEAT-SAFE` | `UTP-HEAT-SWE3-001` | `**Status**: Approved` |
| `MOD-HEAT-CODE-001` | `**Implements**: MOD-EN-002` dual-inverted enable and defensive C guards | `UTP-HEAT-SWE4-001` | `**Status**: Approved` |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The `ECU-EN-HEAT` software is partitioned into three AUTOSAR CP SWCs on `ZCU-FR`. `SWC-EN-HEAT-MODE` resolves thermal mode and EXV/compressor speed setpoints from `ECU-EN-TSUP`, `ECU-BD-CLIM-Z` and local sensors with a G3-loss fallback. `SWC-EN-HEAT-COMP` owns the **compressor inverter** motor-control loop and gate-driver commands on `ZCU-FR`. `SWC-EN-HEAT-SAFE` owns pressure, temperature, leakage, HV isolation, E2E/SecOC, comparator consistency, Dem/UDS and OTA staging.

**Diagram 5 — End-to-end heat-pump start and discharge overpressure trip** (traces `UC-HEAT-001`, `UC-HEAT-005`, `REQ-EN-SAF-001`):

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CLIM as "ECU-BD-CLIM-Z"
    participant COOLP as "ECU-EN-COOLP"
    participant MD as "SWC-EN-HEAT-MODE"
    participant CP as "SWC-EN-HEAT-COMP"
    participant SF as "SWC-EN-HEAT-SAFE"
    participant INV as "Compressor Inverter"
    participant DIA as "Dem"
    TSUP->>MD: "thermal_mode and derate_ceiling SOME IP"
    CLIM->>MD: "cabin_heat_request"
    COOLP->>SF: "coolant_flow E2E"
    MD->>MD: "Resolve mode and EXV and speed targets"
    MD->>CP: "comp_speed_setpoint and exv_opening"
    SF->>CP: "Dual inverted gate enable and isolation valid"
    CP->>INV: "3 phase PWM gate commands at 1 ms illustrative"
    Note over INV,SF: "Fault injection: discharge pressure above cut off"
    INV->>SF: "Pressure sensor and comparator trip"
    SF->>INV: "Independent comparator inverter gate off"
    SF->>MD: "EXV safe position request"
    SF->>DIA: "Latch overpressure DTC with freeze frame"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-HEAT-FUN-001`, `REQ-HEAT-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Pressure Equalised" as STBY
    state "COOLING Chiller Or AC" as COOL
    state "HEATING Heat Pump" as HEAT
    state "PRECONDITION Battery Priority" as PRE
    state "LOCAL_FALLBACK G3 Lost" as FALL
    state "DERATE Thermal Or Capacity" as DER
    state "FAULT_SAFE Gate Off" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on thermal demand"
    STBY --> HEAT : "Cabin heat mode and pressure nominal"
    STBY --> COOL : "Cooling or chiller mode and pressure nominal"
    HEAT --> PRE : "Battery fast charge priority override"
    COOL --> PRE : "Battery fast charge cooling priority"
    PRE --> HEAT : "Battery demand satisfied and cabin heat active"
    PRE --> COOL : "Battery demand satisfied and cooling active"
    HEAT --> DER : "Discharge pressure or inverter temp derate"
    COOL --> DER : "Inverter or coolant ceiling derate"
    DER --> HEAT : "Ceiling recovered"
    DER --> COOL : "Ceiling recovered"
    HEAT --> FALL : "G3 TSUP supervision lost"
    COOL --> FALL : "G3 TSUP supervision lost"
    FALL --> STBY : "G3 restored and mode resynchronised"
    STBY --> FLT : "Refrigerant leak or isolation fault"
    HEAT --> FLT : "Overpressure or overcurrent or coolant loss"
    COOL --> FLT : "Overpressure or overcurrent or coolant loss"
    PRE --> FLT : "Runaway precursor escalation"
    DER --> FLT : "Overtemperature cut off"
    FLT --> DIAG : "Compressor stopped and UDS 0x29 unlocked"
    DIAG --> STBY : "Fault cleared and service reset"
    FLT --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-HEAT-MODE` — Heat-Pump Mode, EXV and Priority Fallback

**Responsibility:** Resolves thermal mode (cabin heating/cooling, dehumidify, battery chiller, waste-heat recovery) from `ECU-EN-TSUP` ceilings, `ECU-BD-CLIM-Z` demand and local sensors, issues bounded `comp_speed_setpoint` and EXV opening targets, and enters local safe cooling when G3 supervision is lost. Implements `REQ-HEAT-FUN-001..003`, `REQ-HEAT-PER-003`, `REQ-HEAT-IF-002`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["Supervisory And Local Inputs"]
        TSUP["ECU-EN-TSUP Mode And Ceiling"]
        CLIM["ECU-BD-CLIM-Z Cabin Demand"]
        SENS["Pressure Evap Temp Superheat"]
        BTH["ECU-EN-BTHERM Cell Temp"]
    end
    subgraph SWC["SWC-EN-HEAT-MODE"]
        E2E["E2E Freshness Check"]
        PRIO["Priority And Conflict Resolver"]
        MODSEL["Heat Pump Mode Selector"]
        EXV["EXV And Superheat Scheduler"]
        FALL["Local Safe Cooling Fallback"]
    end
    TSUP --> E2E
    CLIM --> E2E
    BTH --> E2E
    SENS --> EXV
    E2E --> PRIO
    PRIO --> MODSEL
    MODSEL --> EXV
    E2E --> FALL
    FALL --> MODSEL
    EXV --> OUT["RTE Port To SWC-EN-HEAT-COMP And EXV Drivers"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive mode ceiling and cabin battery demands"] --> B{"E2E and SOME IP supervision fresh?"}
    B -->|"no"| F["LOCAL_FALLBACK Bounded safe cooling mode and speed cap"]
    B -->|"yes"| C{"Battery fast charge or runaway precursor active?"}
    C -->|"yes"| D["Select battery chiller or max cooling priority"]
    C -->|"no"| E{"Cabin heat demand with ambient heat pump feasible?"}
    E -->|"yes"| G["Select heat pump heating mode"]
    E -->|"no"| H["Select cabin cooling or standby"]
    D --> I["Compute EXV opening and compressor speed setpoint"]
    G --> I
    F --> I
    H --> I
    I --> J{"Setpoint within superheat and pressure window?"}
    J -->|"no"| Z["FAIL_SAFE Clamp to bounded minimum and request SAFE check"]
    J -->|"yes"| K["Publish comp_speed_setpoint and exv_targets"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CLIM as "ECU-BD-CLIM-Z"
    participant E2E as "Mode E2E Check"
    participant PRIO as "Priority Resolver"
    participant EXV as "EXV And Speed Scheduler"
    participant COMP as "SWC-EN-HEAT-COMP"
    participant SF as "SWC-EN-HEAT-SAFE"
    TSUP->>E2E: "thermal_mode and derate_ceiling"
    CLIM->>E2E: "cabin_heat_request"
    E2E->>PRIO: "Validated demands"
    PRIO->>EXV: "Selected mode and priority"
    EXV->>COMP: "comp_speed_setpoint and exv_targets"
    Note over TSUP,E2E: "Fault injection: G3 supervision timeout"
    E2E->>EXV: "Local safe cooling fallback and speed cap"
    EXV->>SF: "Fallback mode event for Dem"
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Pressure Equalised" as ID
    state "COOLING Cabin Or Chiller" as COOL
    state "HEATING Heat Pump" as HEAT
    state "DEHUMIDIFY" as DEH
    state "BATTERY_PRIORITY" as BPR
    state "LOCAL_FALLBACK Safe Cooling" as FALL
    state "MODE_FAULT" as ERR
    [*] --> ID
    ID --> HEAT : "Heating mode and pressure nominal"
    ID --> COOL : "Cooling mode and pressure nominal"
    HEAT --> DEH : "Dehumidify request"
    DEH --> HEAT : "Dehumidify complete"
    HEAT --> BPR : "Battery fast charge priority"
    COOL --> BPR : "Battery cooling priority"
    BPR --> COOL : "Battery demand satisfied"
    HEAT --> FALL : "G3 supervision lost"
    COOL --> FALL : "G3 supervision lost"
    BPR --> FALL : "G3 supervision lost"
    FALL --> COOL : "G3 restored and resynchronised"
    ID --> ERR : "Sensor plausibility fault"
    HEAT --> ERR : "Superheat out of window"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `thermal_mode`, `derate_ceiling`, `cabin_heat_request`, `cell_t_max`, `coolant_flow` | enum / kW / bool / degC / L/min | E2E CRC + counter + SOME/IP freshness | `ECU-EN-TSUP`, `ECU-BD-CLIM-Z`, `ECU-EN-BTHERM`, `ECU-EN-COOLP` |
| Input | `discharge_p`, `evap_temp`, `superheat_k` | bar / degC / K | Range + dual-sense plausibility | Refrigerant sensors |
| Output | `comp_speed_setpoint`, `exv_opening`, `hp_mode`, `fallback_flag` | rpm / % / enum / bool | Bounded slew + range clamp | `SWC-EN-HEAT-COMP`, EXV drivers |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModeArbiterRunnable` | 100 ms *(illustrative)*, P2 | <= 300 us *(illustrative)* | Bounded priority table |
| `ExvScheduleRunnable` | 50–200 ms *(illustrative)*, P2 | <= 500 us *(illustrative)* | Fixed-point superheat control |

| Calibration item | Value | Status |
|---|---|---|
| `C_TSUP_SUPERVISION_TIMEOUT_MS` | 200 *(illustrative)* | `REQ-HEAT-PER-003` |
| `C_THERMAL_PRIORITY` | battery > HV electronics > cabin > solar *(assumption, mode-dependent)* | `G-D6-07`; pending OEM calibration |
| `C_EXV_SUPERHEAT_WINDOW_K` | *(illustrative, refrigerant dependent)* | OEM refrigerant calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| G3 `ECU-EN-TSUP` supervision lost | SOME/IP timeout + E2E loss | Local bounded safe cooling mode | `U1011` Thermal arbiter lost *(illustrative)*; `0x19`, DID `0xF2A1` *(illustrative)* |
| Priority conflict unresolved | Conflicting mode flags | Default safe cooling + driver derate notice | `U1012` Thermal mode conflict *(illustrative)* |
| Superheat or EXV feedback implausible | Range + travel plausibility | Clamp EXV, request `SAFE` gate check | `U1013` EXV plausibility *(illustrative)*; `0x22` DID `0xF2A2` *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-HEAT-COMP` — Compressor Inverter Drive (`ECU-EN-HEAT` Ownership)

**Responsibility:** Sole owner of the refrigerant compressor inverter drive on `ZCU-FR`: executes 3-phase motor speed/torque control, phase-current and DC-link sensing, slew-limited speed ramp and hardware comparator gate-driver interface. Implements `REQ-HEAT-FUN-001`, `REQ-HEAT-PER-001..002`, `REQ-HEAT-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Compressor Inverter Hardware Owned By ECU-EN-HEAT"]
        HVIN["HV DC Link From ECU-PT-HV-JB"]
        GST["Isolated 3 Phase Gate Driver"]
        CMPH["Comparator Overcurrent And Desat"]
        CUR["Phase Current And HV Voltage Sense"]
        MOT["Electric Refrigerant Compressor Motor"]
        TEMP["Inverter And Motor Temp Sensors"]
    end
    subgraph SWC["SWC-EN-HEAT-COMP"]
        MEAS["Phase Measurement And Observer"]
        SPD["Speed And Torque Regulator"]
        RAMP["Speed Ramp Limiter"]
        MOD["SVPWM Modulator"]
        THM["Inverter Thermal Derate"]
    end
    HVIN --> GST
    GST --> MOT
    CUR --> MEAS
    TEMP --> THM
    MODE["SWC-EN-HEAT-MODE Setpoint"] --> RAMP
    SAFE["SWC-EN-HEAT-SAFE Gate Enable"] --> RAMP
    THM --> SPD
    RAMP --> SPD
    MEAS --> SPD
    SPD --> MOD
    MOD -->|"PWM duty and phase"| GST
    CMPH -->|"hardware independent gate inhibit"| GST
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Compressor Inverter Task Start Illustrative"] --> B{"Gate enable from SWC-EN-HEAT-SAFE valid?"}
    B -->|"no"| Z["FAIL_SAFE Zero PWM duty and disable inverter gate driver"]
    B -->|"yes"| C{"Phase current and HV DC link plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Apply bounded speed ramp from MODE setpoint"]
    D --> E{"Compressor speed within operating window?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Inverter and motor temperature below cut off?"}
    F -->|"no"| Y["Derate speed then trip at cut off"]
    F -->|"yes"| G["Release SVPWM gate commands"]
    Y --> H{"Cut off exceeded?"}
    H -->|"yes"| Z
    H -->|"no"| G
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant MODE as "SWC-EN-HEAT-MODE"
    participant SAFE as "SWC-EN-HEAT-SAFE"
    participant RAMP as "Speed Ramp And Regulator"
    participant GST as "Compressor Inverter Gate Driver"
    participant ADC as "Phase Current And DC Link ADC"
    participant CMPH as "Hardware Comparator"
    MODE->>RAMP: "comp_speed_setpoint"
    SAFE->>RAMP: "Dual inverted gate enable"
    RAMP->>GST: "SVPWM duty and phase via MCAL"
    ADC->>RAMP: "Phase currents and HV DC link voltage"
    alt "Comparator overcurrent or SAFE trip"
        CMPH->>GST: "Independent hardware gate inhibit"
        SAFE->>RAMP: "gate_enable false"
        GST->>SAFE: "Trip acknowledge and feedback"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "SYNC Rotor Alignment" as SYN
    state "RUNNING Speed Regulated" as RUN
    state "DERATE Thermal Or Pressure" as DER
    state "TRIPPED Comparator Or SAFE" as TRIP
    [*] --> INH
    INH --> SYN : "gate_enable true and pressure nominal"
    SYN --> RUN : "Rotor position locked and speed ramp started"
    RUN --> DER : "Inverter temperature or discharge pressure derate"
    DER --> RUN : "Ceiling recovered and ramp complete"
    RUN --> INH : "Thermal demand satisfied and speed zero"
    SYN --> TRIP : "Comparator or sync fault"
    RUN --> TRIP : "Overcurrent or SAFE or E2E loss"
    DER --> TRIP : "Overtemperature cut off"
    TRIP --> INH : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `i_u`, `i_v`, `i_w`, `hv_dc_v`, `inverter_temp`, `motor_temp` | A / V / degC, 12-bit ADC scaled | ADC plausibility + comparator backup | MCAL ADC / compressor inverter |
| Input | `comp_speed_setpoint`, `gate_enable`, `derate_ceiling` | rpm / bool / rpm | E2E + dual-inverted enable | `SWC-EN-HEAT-MODE`, `SWC-EN-HEAT-SAFE` |
| Output | `pwm_duty`, `pwm_phase`, `comp_rpm`, `inverter_i_rms` | per-mille / deg / rpm / A | Bounded slew + comparator backup | Gate driver / CAN FD E2E (`REQ-HEAT-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `CompressorControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)* | Dedicated core, no Ethernet wait |
| `RampAndObserverRunnable` | 1 ms *(illustrative)* | <= 150 us *(illustrative)* | Fixed-point observer, bounded loops |

| Calibration item | Value | Status |
|---|---|---|
| `C_COMP_TASK_MS` / `C_COMP_WCET_US` | 1 ms / <= 400 us *(illustrative)* | `REQ-HEAT-PER-002` |
| `C_COMP_SPEED_RAMP_RPM_PER_MS` | *(illustrative, compressor supplier calibration)* | Compressor mechanical limits |
| `C_COMP_DERATE_START_C` | *(illustrative)* | `REQ-HEAT-ENV-003` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Phase-current sensor offset or saturation | Three-phase sum plausibility | Gate off and request `SAFE` | `U2011` Compressor phase plausibility *(illustrative)*; `0x19`, DID `0xF2A3` *(illustrative)* |
| HV DC-link overvoltage | ADC + independent comparator | Hardware gate inhibit | `U2012` Inverter DC-link overvoltage *(illustrative)* |
| Comparator overcurrent / desat | Comparator trip pin | Latch-off until service reset | `U2013` Inverter overcurrent trip *(illustrative)*; `0x31` inverter self-test |
| Compressor sync loss or locked rotor | Observer + speed feedback | Gate off, verify pressure equalisation | `U2014` Compressor sync lost *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-HEAT-SAFE` — Pressure, Leak, Isolation, Diagnostics and OTA

**Responsibility:** Independent G1/G4 safety supervisor for the `ECU-EN-HEAT` compressor inverter and refrigerant loop. Monitors discharge pressure, evaporator temperature, refrigerant leak/flammable-gas alarm, HV isolation and HVIL, dual-inverted gate-enable storage, E2E/SecOC, Dem/UDS `0x29` Authentication and A/B OTA rollback. Implements `REQ-HEAT-SAF-001..003`, `REQ-HEAT-PER-001`, `REQ-HEAT-SEC-001..002`, `REQ-HEAT-DIA-001..002`, `REQ-HEAT-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Independent Safety Sensors"]
        PRS["Discharge Pressure Switch And Sensor"]
        LEAK["Refrigerant Leak And Gas Sensor"]
        HVIL["HVIL And Isolation Measurement"]
        CMP("Comparator Hardware Trip")
    end
    subgraph SWC["SWC-EN-HEAT-SAFE"]
        FILT["Debounce And Plausibility"]
        R100["ISO 6469-3 UN R100 Evaluator"]
        LEAKE["Leak And Overpressure Evaluator"]
        INH["Dual Inverted Inhibit Latch"]
        E2E["E2E And SecOC Monitor"]
        DEM["Dem And UDS 0x29 Boundary"]
        CFG["Config CRC And OTA Staging"]
    end
    PRS --> FILT
    LEAK --> LEAKE
    HVIL --> R100
    FILT --> LEAKE
    R100 --> INH
    LEAKE --> INH
    E2E --> INH
    INH -->|"hardwired inverter inhibit and shutdown"| CP["SWC-EN-HEAT-COMP And ECU-SY-SAFE"]
    CMP -->|"independent comparator inhibit"| CP
    INH --> DEM
    CFG --> INH
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Continuous compressor and refrigerant supervision"] --> B{"HVIL closed and isolation above ISO 6469-3 UN R100 limit?"}
    B -->|"no"| Z["FAIL_SAFE Comparator inverter inhibit and hardwired shutdown"]
    B -->|"yes"| C{"Discharge pressure and inverter temp below cut off?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Refrigerant leak and coolant flow plausible?"}
    D -->|"no"| Z
    D -->|"yes"| E{"E2E SecOC and dual inverted enable consistent?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Config CRC and version valid?"}
    F -->|"no"| Y["Inhibit inverter and default safe cooling"]
    F -->|"yes"| G["Release bounded compressor gate enable"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "Pressure Leak And Isolation Sensors"
    participant SAF as "SWC-EN-HEAT-SAFE"
    participant CP as "SWC-EN-HEAT-COMP"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "Dem"
    SENS->>SAF: "discharge_p leak_flag isolation_r E2E"
    SAF->>SAF: "Dual inverted enable consistency check"
    SAF->>CP: "gate_enable true"
    Note over SENS,SAF: "Fault injection: discharge pressure above cut off"
    SENS->>SAF: "discharge_p above cut off and comparator trip"
    SAF->>CP: "Hardware independent inverter gate off"
    SAF->>SYSAFE: "Hardwired HV shutdown request if isolation fault"
    SAF->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Active" as MON
    state "FAULT_PENDING Debounce" as PEN
    state "INHIBITED Gate Off" as INH
    state "SERVICE UDS Session" as DIAG
    [*] --> MON
    MON --> PEN : "Pressure leak isolation or E2E anomaly"
    PEN --> MON : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate hardware trip"
    INH --> DIAG : "Compressor stopped and UDS 0x29 unlocked"
    DIAG --> MON : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `discharge_p`, `evap_temp`, `leak_flag`, `isolation_r`, `hvil_state`, `coolant_flow` | bar / degC / bool / ohm/V / bool / L/min | Dual-sense + comparator + E2E | Refrigerant/HV sensors, `ECU-EN-COOLP`, `ECU-PT-HV-JB` |
| Input | `uds_request`, `config_item`, `ota_image` | UDS PDU / CRC struct / signed blob | `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Output | `gate_enable`, `inhibit_discrete`, `shutdown_req_discrete` | bool / discrete / discrete | Dual-inverted storage + comparator | `SWC-EN-HEAT-COMP`, `ECU-SY-SAFE` |
| Output | `heat_fault_event`, `security_event` | uint16 enum + freeze frame | Dem event, no secrets | Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ProtectionRunnable` | 2 ms *(illustrative)*, highest priority | <= 200 us *(illustrative)* | Independent from MODE/COMP tasks |
| `DemReportRunnable` | 100 ms *(illustrative)*, P3 | <= 150 us *(illustrative)* | Fixed-size freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_COMP_MS` | < 20 *(illustrative)* | `REQ-HEAT-PER-001`, pending OEM HARA |
| `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` | 100 / 500 | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26 |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Discharge overpressure | Pressure sensor + independent switch/comparator | Comparator inverter inhibit, EXV safe | `U3011` Discharge overpressure *(illustrative)*; `0x19`, DID `0xF2A4` *(illustrative)* |
| Refrigerant leak / flammable-gas alarm | Leak sensor + charge-model plausibility | Compressor stop, EXV close, occupant warning | `U3012` Refrigerant leak *(illustrative)* |
| Isolation below ISO 6469-3 / UN R100 | Isolation measurement circuit | Hard-wired HV shutdown via `ECU-SY-SAFE` | `U3013` HV isolation fault *(illustrative)* |
| Dual-inverted enable mismatch | Independent storage readback | Permanent inhibit until service reset | `U3014` Safety enable mismatch *(illustrative)*; `0x31` inhibit self-test |
| Config CRC / OTA signature failure | CRC32 + monotonic version + HSM | Inhibit inverter, rollback A/B slot | `U4011` / `U2101` *(illustrative)*; `0x2E`, `0x19` |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed compressor inverter enable */
#include <stdint.h>
#include <stdbool.h>

#define HEAT_ISO_MIN_DC_OHM_PER_V 100U /* normative floor per ISO 6469-3 / UN R100 */

typedef struct {
    uint16_t isolation_ohm_per_v;
    uint16_t discharge_p_bar;
    uint16_t discharge_cutoff_bar;
    bool     hvil_closed;
    bool     leak_clear;
    bool     coolant_flow_ok;
    bool     e2e_valid;
} HeatSafetyInputsType;

/* Returns true only when every independent thermal and HV predicate is satisfied. */
bool Heat_AllowCompressorGate(const HeatSafetyInputsType *in)
{
    bool allow = false;

    if (in != NULL) {
        allow = in->hvil_closed && in->leak_clear && in->coolant_flow_ok &&
                in->e2e_valid &&
                (in->isolation_ohm_per_v >= HEAT_ISO_MIN_DC_OHM_PER_V) &&
                (in->discharge_p_bar < in->discharge_cutoff_bar);
    }
    return allow; /* fail-closed on NULL or any violated safety predicate */
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..002`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `MODE` | G3 `ECU-EN-TSUP` supervision lost | Local safe cooling fallback | `0x19`, DID `0xF2A1` |
| `U1012` | `MODE` | Thermal mode priority conflict | Default safe cooling + driver notice | `0x19` |
| `U1013` | `MODE` | EXV or superheat plausibility fault | Clamp EXV, request SAFE check | `0x19`, `0x22` DID `0xF2A2` |
| `U2011` | `COMP` | Compressor phase-current plausibility | Gate off + SAFE request | `0x19`, DID `0xF2A3` |
| `U2012` | `COMP` | Inverter DC-link overvoltage | Hardware gate inhibit | `0x19` with freeze frame |
| `U2013` | `COMP` | Comparator overcurrent / desat trip | Latch-off until service reset | `0x31` inverter self-test |
| `U2014` | `COMP` | Compressor sync lost or locked rotor | Gate off + pressure equalisation | `0x19` |
| `U3011` | `SAFE` | Discharge overpressure | Comparator inverter inhibit | `0x19`, DID `0xF2A4` |
| `U3012` | `SAFE` | Refrigerant leak / flammable-gas alarm | Compressor stop, EXV close, warning | `0x19` |
| `U3013` | `SAFE` | HV isolation below ISO 6469-3 / UN R100 | Hard-wired HV shutdown | `0x19` |
| `U3014` | `SAFE` | Dual-inverted enable mismatch | Permanent inhibit until reset | `0x31` inhibit self-test |
| `U4011` | `SAFE` | Variant coding / refrigerant map CRC invalid | Inverter inhibited | `0x2E`, `0x22` |
| `U2101` | `SAFE` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| Compressor inverter ownership `ECU-EN-HEAT` on `ZCU-FR` vs `ECU-EN-TSUP` arbitration | [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) lines 17, 35, 223 allocate `ECU-EN-HEAT` + compressor inverter drive to `ZCU-FR` and `ECU-EN-TSUP` to `HPC-CENTRAL`; published ITMS work describes electric compressor, EXVs, chiller and water-cooled condenser coupled through multi-port valves ([R290 ITMS](https://www.mdpi.com/1996-1073/17/22/5729), [SAE EVTMS](https://legacy.sae.org/publications/technical-papers/content/2020-28-0002), accessed 2026-12-26). | Explicitly assigned: `ECU-EN-HEAT` owns the compressor inverter hardware and gate drive on `ZCU-FR`; `ECU-EN-TSUP` issues bounded mode/derate ceilings only, with local `G3`-loss fallback in `SWC-EN-HEAT-MODE`. |
| Thermal priority (battery > HV electronics > cabin > solar) and 65 °C derate *(assumption)* | [D6 web evidence §2.6 and §5 G-D6-07](../web-evidence/06-energy-charging-thermal.md) (accessed 2026-12-26): ITMS priorities are mode-dependent; battery heating may outrank cabin heating in cold soak; [CO2 heat-pump study](https://www.sciencedirect.com/science/article/pii/S0196890424002401) reports up to 10 % COP improvement via coordinated EXV/compressor control; [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955) compares 1.5 / 2.5 / 3.5 L/min (study-specific). | `C_THERMAL_PRIORITY` and all derate/cut-off temperatures are *(assumption)* / *(illustrative)* pending refrigerant choice, pump curve, multi-port valve topology and OEM thermal maps; `UC-HEAT-003` and `UC-HEAT-004` require transparent driver notification and local fallback. |
| Refrigerant choice and safety | [SAE R290 HP module](https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031) (≈190 g, ≈11 kW cooling / ≈16 kW heating) and [R290 ITMS with 14-way valve](https://www.mdpi.com/1996-1073/17/22/5729) (accessed 2026-12-26) show R290 high efficiency with low charge but cabin flame-propagation considerations. | Refrigerant type, charge limit, leak/flammable-gas sensor architecture and pressure-vessel qualification are programme decisions; `REQ-HEAT-SAF-001` and `SWC-EN-HEAT-SAFE` require independent leak/pressure trip regardless of refrigerant. |
| HV compressor inverter isolation and EMC | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) fix >= 100 ohm/V DC and >= 500 ohm/V AC isolation; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) UN R10 07 series (accessed 2026-12-26). | `C_ISO_MIN_DC_OHM_PER_V` / `C_ISO_MIN_AC_OHM_PER_V` are sourced regulatory floors; OEM trip margin, inverter gate-off FTTI and UN R10 testing with HV compressor active remain open. |

**Open calibration ledger:** (1) Refrigerant selection, charge mass, leak/flammable-gas sensor and pressure cut-off thresholds; (2) compressor inverter rating, motor control bandwidth and comparator trip thresholds; (3) EXV and multi-port valve maps per refrigerant and ambient window; (4) thermal priority order and derate curves versus `ECU-EN-COOLP` pump curves and `ECU-EN-BTHERM` cell chemistry; (5) G3-loss local fallback mode and driver derate notification; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- MDPI Energies 17(22):5729 — Performance and efficiency evaluation of a secondary-loop integrated thermal management system with a multi-port valve (R290, 14-way valve): https://www.mdpi.com/1996-1073/17/22/5729 (accessed 2026-12-26)
- MDPI Energies 18(4):802 — Experimental study on R290 performance of an integrated thermal management system (EXV opening and compressor speed): https://www.mdpi.com/1996-1073/18/4/802 (accessed 2026-12-26)
- SAE 2024-37-0031 — R290 HP-Module for Electric Vehicles (≈190 g, ≈11 kW cooling / ≈16 kW heating): https://saemobilus.sae.org/papers/r290-hp-module-electric-vehicles-2024-37-0031 (accessed 2026-12-26)
- SAE 2020-28-0002 — Universal Electric Vehicle Thermal Management System (shared electric compressor, chiller, coolant-cooled condenser): https://legacy.sae.org/publications/technical-papers/content/2020-28-0002 (accessed 2026-12-26)
- SAE 2020-28-0038 — Refrigerant Valves in AC- and Heat Pump Systems for Electric Vehicles: https://legacy.sae.org/publications/technical-papers/content/2020-28-0038 (accessed 2026-12-26)
- ScienceDirect — CO2 heat-pump thermal management study (coordinated EXV/compressor control): https://www.sciencedirect.com/science/article/pii/S0196890424002401 (accessed 2026-12-26)
- ScienceDirect — R290 plate heat exchanger / BTMS flow study (1.5 / 2.5 / 3.5 L/min): https://www.sciencedirect.com/science/article/pii/S0017931024009955 (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrical safety (100 ohm/V DC, 500 ohm/V AC, de-energization): https://www.iso.org/standard/81746.html ; UN Regulation No. 100 Rev.3: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)

