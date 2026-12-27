# ECU-EN-48VDC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

# ECU-EN-48VDC — 48 V / 12 V Bidirectional DC-DC & Power-Net Supervisor: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-48VDC` · **Canonical name:** `48 V / 12 V Bidirectional DC-DC & Power-Net Supervisor` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Maturity / Priority:** `Production` / `P2` (Wave B, [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2–§3, row 18)  
**Placement / Gate:** `EDGE-LOCAL` / gate `G1` hard real-time conversion and protection, with `G4` independent power-net cross-check and `G2`/`G3` arbitration inputs  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)  
**Baseline:** [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) · [D6 discovery audit](../audits/missing-ecu-discovery.md) · [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

**Input provenance:** `USER-##` (canonical ID, canonical name, D6 allocation and `EDGE-LOCAL` gate archetype in the master catalogue and discovery audit); `WEB-A##` ([UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), [LV 124 E-series overview](https://www.testxchange.com/magazine/lab-tests-lv-124/), [D2 48 V active chassis evidence](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf)); `WEB-B##` ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [UN R155](https://unece.org/sites/default/files/2021-03/R155e.pdf), [UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj)); `DERIVED` (V-Model decomposition, SWC partitioning, DTC/UDS ledger and ATP/STP/ITP/UTP artefacts in this dossier).

> **Calibration rule:** every ASIL, FTTI, cadence, voltage, current, power, temperature, resistance, memory or threshold value not quoted from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, power-net FMEA and type approval. ASIL is an attribute of a safety goal and its derived requirements, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); the catalogue shorthand `ASIL-D` on `ECU-EN-DCDC` is treated here as the highest allocated safety-goal integrity for the 12 V critical-rail supply path, with `ECU-EN-48VDC` allocations derived from the OEM HARA.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and role boundaries

`ECU-EN-48VDC` is the **bidirectional power conversion bridge and supervisor between the 48 V mild-hybrid / active-chassis power net and the 12 V low-voltage net**. It is introduced as a separate canonical ID in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2–§3 because `ECU-EN-DCDC` in the 153-entry catalogue is an **HV-to-12 V only** converter, while D1 G-06 identifies low-voltage MOS 48 V BSG power stages and D2 G13 identifies 48 V active chassis actuators drawing **> 1.5 kW peak per axle** with **12 V Terminal 30 logic plus 48 V Terminal 40 power** ([NHTSA 48 V active suspension bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26; [Schaeffler ATZ Mechatronic Roll Control](https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf), accessed 2026-12-26). No existing ID owns 48 V bus regulation, bidirectional 48 V <-> 12 V transfer or 48 V power-net protection.

The ECU performs three coupled duties:

1. **Primary bidirectional conversion (G1):** a non-isolated or reinforced-isolation *(assumption)* synchronous buck-boost MOS stage transfers energy **48 V -> 12 V** to regulate the 12 V bus during engine-off, sailing and BSG regeneration, and **12 V -> 48 V** to bootstrap a depleted 48 V bus or support 48 V peak assist from the 12 V battery. Conversion uses low-voltage automotive MOS devices, **not SiC**, consistent with D1 G-06 ([D1 web evidence](../web-evidence/01-powertrain-propulsion.md) G-06; [ZF AxTrax 2 fact sheet](https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf), accessed 2026-12-26).
2. **Power-net supervision (G1/G4):** measures 48 V and 12 V bus voltage/current/temperature, supervises 48 V eFuse / contactor coordination and ground-fault/leakage precursors, estimates 48 V state-of-power, and arbitrates load shedding with `ECU-EN-PWR` (power mode), `ECU-EN-EFUSE` (zonal eFuse channels), `ECU-EN-IBS` (12 V battery sensor) and `ECU-EN-DCDC` (HV-to-12 V source).
3. **Minimum-risk power partition:** on any loss of conversion, 48 V bus fault or 12 V undervoltage, the ECU prioritises the `PWR-LV-CRITICAL` 12 V rail that feeds safety-related steering/brake/zonal logic, and requests controlled 48 V actuator derate from `ECU-CH-ASUS` / `ECU-CH-ARS` / `ECU-PT-ISG` rather than allowing an unregulated 48 V collapse or an overvoltage into the 12 V net.

**Authority split (no duplicated ownership):**

| Function | Owner | Rationale |
|---|---|---|
| 48 V <-> 12 V power conversion and local PWM inhibit | `ECU-EN-48VDC` (G1) | Hard real-time current loop and hardware comparator trip must remain autonomous from Ethernet, HPC and zonal gateways |
| HV -> 12 V conversion and HV contactors | `ECU-EN-DCDC`, `ECU-PT-HV-JB` | HV domain stays with the existing HV-to-12 V converter and HV junction box; `ECU-EN-48VDC` only requests source arbitration over CAN FD |
| 12 V battery state and zonal eFuse channel trips | `ECU-EN-IBS`, `ECU-EN-EFUSE` | IBS owns battery SOC/SOH; zonal eFuses own per-channel wire protection; `ECU-EN-48VDC` supplies bus-level current limits |
| Vehicle power mode, sleep and selective shedding policy | `ECU-EN-PWR` (G3) | Central power-mode and quiescent-current policy; `ECU-EN-48VDC` is the local execution authority for the 48 V / 12 V boundary |
| 48 V active chassis motion control and BSG torque | `ECU-CH-ASUS`, `ECU-CH-ARS`, `ECU-PT-ISG` | Actuator ECUs own their motion/torque loops; `ECU-EN-48VDC` publishes the 48 V bus power envelope and fault inhibit only |
| Diagnostic gateway, UDS/DoIP routing and OTA campaign | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-UCM` | Diagnostic and update authority remains with the dedicated D8 endpoints; `ECU-EN-48VDC` implements its own UDS server slice |

**Diagram 1 — ECU context, 48 V / 12 V energy path and control boundaries** (traces `REQ-48V-FUN-001..003`, `REQ-48V-IF-001..003`):

```mermaid
flowchart LR
    subgraph G0["G0 Vehicle Energy Sources"]
        BSG["48 V BSG And Mild Hybrid Machine"]
        HVDC["HV Traction Battery Via ECU-EN-DCDC"]
        BAT12["12 V Battery Via ECU-EN-IBS"]
        ACT["48 V Active Chassis Actuators"]
    end
    subgraph G3["G3 Central Arbitration"]
        PWR["ECU-EN-PWR Power Mode"]
        TSUP["ECU-EN-TSUP Thermal Arbiter"]
        DCM["ECU-SY-DCM And ECU-NW-DIAG"]
    end
    subgraph G2["G2 Zonal Distribution"]
        EFUSE["ECU-EN-EFUSE Zonal Channels"]
    end
    subgraph G1["G1 EDGE-LOCAL ECU-EN-48VDC"]
        CONV["SWC-EN-48VDC-CONV"]
        NET["SWC-EN-48VDC-NET"]
        SAFE["SWC-EN-48VDC-SAFE"]
        DIA["SWC-EN-48VDC-DIA"]
        STAGE["Bidirectional Low Voltage MOS Stage"]
    end
    subgraph G4["G4 Independent Protection"]
        HWS["Comparator And eFuse Hardware Trip"]
        CRIT["PWR-LV-CRITICAL 12 V Rail"]
    end
    BSG <-->|"48 V bus Terminal 40"| STAGE
    ACT <-->|"48 V bus up to 1.5 kW peak per axle sourced"| STAGE
    STAGE <-->|"12 V bus Terminal 30"| BAT12
    HVDC -->|"HV to 12 V source request"| CONV
    PWR -->|"power_mode shed_level CAN FD E2E"| NET
    TSUP -->|"derate_ceiling CAN FD E2E"| CONV
    IBS["ECU-EN-IBS"] -->|"lv_soc lv_v 12 V battery state"| NET
    NET -->|"power_limit_a bus_voltage"| CONV
    SAFE -->|"independent PWM inhibit"| STAGE
    CONV -->|"dual inverted PWM commands"| STAGE
    HWS -->|"hardware overcurrent and overvoltage trip"| STAGE
    DIA <-->|"UDS over CAN FD and DoIP"| DCM
    NET -->|"shed request selective"| EFUSE
    STAGE -->|"regulated 12 V supply"| CRIT
    EFUSE -->|"critical channel status E2E"| SAFE
```

### 1.2 Placement gate decision G1–G5

`ECU-EN-48VDC` is anchored at **G1** because the buck-boost current loop, comparator overcurrent trip and PWM inhibit must act within the electrical fault window even when 100/1000BASE-T1 backbone, zonal gateways or HPC are unavailable. G2 supplies zonal eFuse channel status; G3 supplies power-mode, thermal-derate and diagnostic authority; G4 provides independent hardware trip and critical-rail protection; G5 is the lockstep safety MCU runnable and MISRA/CERT guard. Diagram 2 shows the authority chain.

**Diagram 2 — Placement gates G1–G5 and minimum-risk power partition chain** (traces `SYS-48V-001`, `REQ-48V-SAF-001`, `REQ-48V-PER-001`):

```mermaid
flowchart TD
    A["G0 Variant Coding And Vehicle Power Mode"] --> B["G2 Zonal eFuse And IBS 12 V State E2E"]
    B --> C["G3 ECU-EN-PWR Shed Policy And ECU-EN-TSUP Derate"]
    C --> D["G4 Critical Rail Dedicated eFuse And Hardware Comparator"]
    D --> E{"G1 ECU-EN-48VDC Plausibility All Valid?"}
    E -->|"no"| F["PWM Inhibit And 48 V Actuator Derate Request"]
    E -->|"yes"| G["G1 Bidirectional Current Loop Released"]
    G --> H["G4 Independent Overcurrent Overvoltage And Thermal Trip"]
    H -->|"trip"| F
    H -->|"ok"| I["G5 Lockstep MCU Runnable And MISRA C Guard"]
    I --> J["Continuous Local Sensing At 250 us Illustrative"]
    J --> E
    F --> K["Preserve PWR-LV-CRITICAL 12 V Rail"]
```

### 1.3 Host, SoC class, software stack and power / thermal envelope

| Aspect | Allocation | Evidence / calibration status |
|---|---|---|
| Host / placement | `EDGE-LOCAL`, adjacent to the 48 V distribution junction and 12 V battery feed; liquid or forced-air cooling *(assumption)* | [Discovery audit](../audits/missing-ecu-discovery.md) §2–§3; D1 G-06 and D2 G13 supply packaging evidence |
| SoC / MCU class | Dual-core lockstep 32-bit automotive safety MCU with HSM, local 12-bit SAR/Delta-Sigma ADC, analog comparator trip, high-resolution PWM and SPI gate-driver interface; **no vendor product named** *(illustrative class)* | Derived from G1 hard real-time + critical-rail safety goal; `MOD-EN-EFUSE-DRV` comparator pattern in [D6 domain V-Model](../domains/06-energy-charging-thermal.md) |
| Power stage | Bidirectional synchronous buck-boost with low-voltage automotive MOS FETs, 48 V and 12 V bus current shunts, EMI input/output filter, reverse-blocking protection *(illustrative topology)* | D1 G-06 states 48 V BSG uses low-voltage MOS power stages, not SiC ([D1 web evidence](../web-evidence/01-powertrain-propulsion.md) G-06) |
| Software stack | AUTOSAR Classic Platform on the G1 safety MCU: MCAL (ADC, PWM, GTIM, SPI, CAN FD, LIN), E2E protection, SecOC, Dem/Dcm, WdgM, RTE/VFB, four SWCs in Section 5; SOME/IP + signal-to-service translation only at the G3 boundary to `ECU-EN-PWR` and `ECU-SY-DCM` | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 1–2; `REQ-48V-IF-002..003`; AUTOSAR CP/AP baseline in [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) |
| Conversion envelope | 48 V nominal bus *(assumption operating range 36–56 V DC pending LV 148 profile)*; 12 V regulated setpoint 13.5–14.8 V *(illustrative)*; 2.0–3.0 kW bidirectional peak, 15–30 W control electronics *(illustrative)*; sized against D2 >1.5 kW peak/axle actuator demand and BSG assist | D2 G13 sourced actuator peak in [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); conversion rating *(illustrative)* |
| Standby / quiescent | < 100 µA per 12 V ECU production target *(sourced industry target)*; LV 124 E-19 measurement after 2 h soak | [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) G-01; [LV 124 E-series overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) |
| Thermal envelope | Derate above 75 °C power-module baseplate *(illustrative)*; hardware overtemperature cut-off *(illustrative)*; mounting-site climatic qualification per ISO 16750-4 *(assumption)* | `REQ-48V-ENV-003`; [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) |
| EMC / transients | UN R10 07 series (in force 2025-06-12) vehicle/ESA emission and immunity, 30 V/m >90 % of 20–2000 MHz (min 25 V/m) and 10 V/m >90 % of 2000–6000 MHz (min 8 V/m) for field/ALSE methods, BCI 60/50 mA; ISO 16750-2:2023 12 V code A 6–16 V, 18 V / 60 min overvoltage, load dump Test A 79–101 V and Test B clamped 27–35 V; LV 124 E-01…E-23 on 12 V side, LV 148 on 48 V side *(assumption pending OEM confirmation)* | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), [LV 124 overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) accessed 2026-12-26 |
| Touch / voltage class | 48 V nominal is below the 60 V DC / 30 V AC RMS de-energised threshold in [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), **but transient 48 V bus excursions above 60 V DC must be checked against voltage-class B requirements** *(assumption)* | Reality Cross-Check row 4; OEM HV/LV compliance calibration required |
| Safety scope note | ISO 26262 governs E/E malfunctioning behaviour that can violate power-supply or torque-envelope safety goals; direct electric shock, fire and thermal injury are assessed under UN R100 / ISO 6469-3 and vehicle-level fire safety ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html) Scope) | `HAZ-48V-001`, `REQ-48V-SAF-001` |

### 1.4 Variant applicability

| Variant | `ECU-EN-48VDC` presence and role | Bidirectional / feature content | Calibration status |
|---|---|---|---|
| `VAR-CEV-001` (Compact EV) | Optional mild-hybrid / 48 V active chassis pack only *(assumption)* | 48 V -> 12 V regulation enabled; 12 V -> 48 V bootstrap disabled *(assumption)* | [Vehicle variants](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001` |
| `VAR-PSUV-001` (Premium SUV) | Enabled with 48 V BSG and 48 V active roll/chassis actuators | Full bidirectional 48 V <-> 12 V transfer, active 48 V SOC/state-of-power, BSG crank support and actuator derate arbitration *(assumption)* | D1 G-06 and D2 G13 package evidence; `REQ-EN-CFG-002` |
| `VAR-CVAN-001` (Commercial van) | Enabled with fleet-duty thermal profile and higher 12 V continuous load *(assumption)* | 48 V -> 12 V primary with HV-to-12 V `ECU-EN-DCDC` redundancy; 12 V -> 48 V reverse path limited to bootstrap *(assumption)* | `REQ-EN-CFG-003`; [Vehicle variants](../../01b-vehicle-variants/README.md) |

Authenticated configuration items carry CRC and monotonic version; invalid or downgraded calibration inhibits bidirectional conversion and holds the 12 V critical rail on its dedicated eFuse (`REQ-48V-CFG-003`).

---

## 2. Use-Case Catalogue

All use cases allocate to the SWCs in Section 5 and trace to canonical D6 / D1 / D2 witnesses.

| Use case | Trigger and preconditions | Participating ECUs | `ECU-EN-48VDC` SWC chain | Expected outcome / trace |
|---|---|---|---|---|
| `UC-48V-001` 48 V -> 12 V regulated supply during sailing / engine-off | 48 V bus above minimum, 12 V bus below setpoint, no HV-to-12 V active source | `ECU-EN-48VDC`, `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-EN-EFUSE` | `NET` -> `CONV` -> `SAFE` | Buck conversion holds 12 V within ISO 16750-2 code A window and preserves `PWR-LV-CRITICAL`; `REQ-48V-FUN-001` |
| `UC-48V-002` 12 V -> 48 V bootstrap of depleted 48 V bus | 48 V bus below restart threshold *(illustrative)*, 12 V battery SOC above reserve *(assumption)* | `ECU-EN-48VDC`, `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-PT-ISG` | `NET` -> `CONV` -> `SAFE` | Boost transfer raises 48 V bus to BSG/actuator restart window without collapsing 12 V critical rail; `REQ-48V-FUN-002` |
| `UC-48V-003` Regenerative 48 V peak transfer to 12 V during braking / roll recovery | BSG or 48 V active chassis regeneration raises 48 V bus; 12 V battery charge acceptance valid from `ECU-EN-IBS` | `ECU-EN-48VDC`, `ECU-PT-ISG`, `ECU-CH-ARS`, `ECU-EN-IBS`, `ECU-EN-PWR` | `NET` -> `CONV` -> `DIA` | 48 V surplus transferred to 12 V within battery acceptance and thermal ceiling; 48 V bus clamped below overvoltage trip; `REQ-48V-FUN-003` |
| `UC-48V-004` 48 V actuator peak demand with 5 ms chassis control cycle | `ECU-CH-ASUS` / `ECU-CH-ARS` request >1.5 kW peak/axle *(sourced)* while 12 V logic shares eFuse suppliers | `ECU-EN-48VDC`, `ECU-CH-ASUS`, `ECU-CH-ARS`, `ECU-EN-EFUSE` | `NET` -> `CONV` -> `SAFE` | 48 V bus held within droop limit; if 48 V supply margin exhausted, publish reduced 48 V power envelope rather than resetting 12 V Terminal 30 logic; D2 G13 |
| `UC-48V-005` 48 V overcurrent, short circuit or 12 V overvoltage trip and minimum-risk state | Comparator overcurrent, 12 V bus above clamp or dual-inverted enable mismatch | `ECU-EN-48VDC`, `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ECU-CH-ARS` | `SAFE` -> `CONV` -> `DIA` | PWM disabled and 48 V contactor/eFuse opening requested within FTTI < 20 ms *(illustrative)*; 12 V critical rail retained; DTC latched; `REQ-48V-SAF-001` |
| `UC-48V-006` Crank / start-pulse ride-through and load shedding | 12 V start pulse down to 2.8 V for 15 ms *(ISO 16750-2 cold-crank example, sourced from [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md))* or LV 124 E-11 dip | `ECU-EN-48VDC`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | `SAFE` -> `NET` -> `DIA` | Non-critical 48 V and 12 V loads shed via `ECU-EN-EFUSE`; converter rides through dip without uncontrolled reset; `REQ-48V-ENV-002` |
| `UC-48V-007` Authenticated OTA staging and rollback | PARK, IG_OFF, HV contactors open, 12 V >= 12.4 V *(illustrative)* | `ECU-SY-BOOT`, `ECU-SY-HSM`, `ECU-SY-UCM`, `ECU-EN-48VDC` | `DIA` -> `SAFE` | A/B slot switch with HSM signature and RXSWIN update; on failure restore prior verified slot with power stage held disabled; `REQ-48V-SEC-003` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-48V-001..007`, `REQ-48V-FUN-001..003`):

```mermaid
flowchart TD
    U1["UC-48V-001 48 V To 12 V Regulated Supply"] --> NET["SWC-EN-48VDC-NET"]
    U2["UC-48V-002 12 V To 48 V Bootstrap"] --> NET
    U3["UC-48V-003 Regenerative Transfer"] --> NET
    U4["UC-48V-004 48 V Actuator Peak Demand"] --> NET
    U5["UC-48V-005 Overcurrent And Overvoltage Trip"] --> SAFE["SWC-EN-48VDC-SAFE"]
    U6["UC-48V-006 Crank Ride Through And Shedding"] --> SAFE
    U7["UC-48V-007 OTA And Rollback"] --> DIA["SWC-EN-48VDC-DIA"]
    NET --> CONV["SWC-EN-48VDC-CONV"]
    SAFE -->|"inhibit or derate"| CONV
    DIA -->|"config and diag gate"| SAFE
    CONV --> HW["Bidirectional Low Voltage MOS Stage"]
    SAFE -->|"hardware inhibit"| HW
    DIA --> DEM["Dem Dcm SecOC And HSM Boundary"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical witnesses in the [D6 domain V-Model](../domains/06-energy-charging-thermal.md). Verification artefact IDs are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-48VDC` shall regulate the 12 V bus from the 48 V net in buck mode whenever 48 V bus voltage is inside the calibrated operating window and 12 V battery charge acceptance from `ECU-EN-IBS` is valid, using a single bounded current reference `min(thermal_ceiling, 12 V_acceptance, converter_limit)`. | Deterministic single-authority 12 V supply | ASIL-D *(illustrative)* / P0 | [D6 domain V-Model](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-001`; [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) accessed 2026-12-26 | `ATP-48V-SYS1`, `STP-48V-SYS2` HIL | `UC-48V-001` |
| `REQ-48V-FUN-002` | SYS.1 / SWE.1 | `ECU-EN-48VDC` shall support controlled 12 V -> 48 V boost bootstrap only when 12 V SOC is above the calibrated critical-rail reserve *(assumption)* and 48 V bus undervoltage is confirmed by two independent measurement channels; conversion shall abort immediately if the 12 V bus approaches the undervoltage shedding threshold. | Prevent 12 V critical-rail collapse during 48 V recovery | ASIL-B *(illustrative)* / P1 | [D6 domain V-Model](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-002`; `REQ-48V-SAF-002` | `STP-48V-SYS2`, `ITP-48V-SWE2` bootstrap HIL | `UC-48V-002` |
| `REQ-48V-FUN-003` | SYS.2 / SWE.1 | The power-net supervisor shall publish a bounded 48 V bus power envelope to 48 V BSG and active chassis actuator ECUs, and shall arbitrate 48 V -> 12 V regenerative transfer against `ECU-EN-PWR` shed policy, `ECU-EN-IBS` charge acceptance and `ECU-EN-TSUP` thermal ceiling. | Avoid bus droop and common-cause 12 V logic loss under >1.5 kW peak/axle demand | ASIL-B *(illustrative)* / P0 | [NHTSA 48 V active suspension bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), [Schaeffler ATZ Mechatronic Roll Control](https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf) accessed 2026-12-26; D2 G13 | `STP-48V-SYS2`, `ITP-48V-SWE2` power-envelope HIL | `UC-48V-003`, `UC-48V-004` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-PER-001` | SYS.2 / HWE | 48 V overcurrent, 12 V overvoltage and dual-inverted enable mismatch detection plus PWM inhibit shall complete within FTTI < 20 ms *(illustrative)* with comparator hardware trip acting before software intervention *(illustrative hardware trip < 10 us)* and zero dependence on Ethernet, HPC or zonal availability. | G1 hard real-time local protection loop | ASIL-D *(illustrative)* / P0 | [D6 domain V-Model](../domains/06-energy-charging-thermal.md) `REQ-EN-PER-001`; [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) G-10 device protection vs vehicle FTTI separation | `STP-48V-SYS2` HIL fault-injection timing; `STP-48V-HWE` double-pulse bench | `UC-48V-005` |
| `REQ-48V-PER-002` | SWE.1 / SWE.2 | Buck-boost current control and protection runnables shall execute at 250 us *(illustrative)* with WCET <= 100 us *(illustrative)* on the dedicated safety core; power-net arbitration shall run at 10 ms *(illustrative)* and publish a fresh 48 V power envelope inside the 5 ms chassis control-cycle budget *(sourced from [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md))* without starving the 12 V regulation loop. | Deterministic converter and chassis-envelope timing | ASIL-D *(illustrative)* / P0 | [NHTSA 48 V active suspension bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) accessed 2026-12-26; `REQ-EN-PER-002` | `ITP-48V-SWE2` scheduling trace + WCET measurement | `UC-48V-001`, `UC-48V-004` |
| `REQ-48V-PER-003` | SYS.2 / SWE.1 | 12 V undervoltage/overvoltage and 48 V undervoltage plausibility debounce shall be <= 5 ms *(illustrative)* for protection and >= 20 ms *(illustrative)* for mode transitions to reject LV 124 E-11 start-pulse ringing without false trips. | Reject crank ringing while preserving fast fault response | ASIL-B *(illustrative)* / P1 | [LV 124 E-11 start pulses](https://dewesoft.com/blog/electrical-testing-of-automotive-components) accessed 2026-12-26; `REQ-EN-PER-003` | `STP-48V-SYS2` transient injection HIL | `UC-48V-006` |

### 3.3 Safety requirements (ISO 26262 / ISO 6469-3 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent loss of the `PWR-LV-CRITICAL` 12 V rail or uncontrolled 12 V overvoltage caused by bidirectional converter malfunction; safe state = PWM gate inhibit, 48 V contactor/eFuse opening request via `ECU-EN-EFUSE`, and critical-rail retention through the dedicated 12 V eFuse. | HARA: loss of steering/brake/zonal logic supply, unintended 48 V actuator energy release | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1) accessed 2026-12-26; `HAZ-EN-001`, `REQ-EN-SAF-001` | `ATP-48V-SYS1`, `STP-48V-SYS2`, `STP-48V-HWE` | `UC-48V-005` |
| `REQ-48V-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`power_mode`, `shed_level`, `derate_ceiling`, `lv_soc`, `efuse_critical_ok`, `p48_limit_w`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative timeout 50 ms)* and default to zero-transfer / critical-rail-preserving safe state on E2E loss. | Detect corrupted, stale or replayed power commands | ASIL-D *(illustrative)* / P0 | [D6 domain V-Model](../domains/06-energy-charging-thermal.md) `REQ-EN-SAF-002`; [D2 G13](../web-evidence/02-chassis-braking-dynamics.md) common-cause eFuse gap | `ITP-48V-SWE2` E2E error injection | `UC-48V-001`, `UC-48V-005` |
| `REQ-48V-SAF-003` | SWE.1 / SWE.3 | PWM enable shall use dual-inverted safety storage with independent comparator-based hardware overcurrent/overvoltage trip; software shall verify consistency before every PWM release and latch a permanent fault on mismatch. | Independent hardware/software safety mechanism and FFI against shared cooling/housing | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018 Clause 5.4.9/Table 1](https://www.iso.org/standard/69675.html) accessed 2026-12-26; `MOD-EN-002` | `UTP-48V-SWE3`, `UTP-48V-SWE4` fault injection + static analysis | `UC-48V-005` |
| `REQ-48V-SAF-004` | SYS.2 / SWE.1 | Where 48 V bus transients can exceed 60 V DC, the ECU shall report a voltage-class-B boundary condition to `ECU-SY-SAFE` and enforce touch-protection and isolation supervision per the OEM HV/LV safety concept *(assumption pending classification)*. | Prevent unassessed transition from 60 V DC class-A threshold | ASIL-B *(illustrative)* / P1 | [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) accessed 2026-12-26 | `STP-48V-HWE` bus transient classification bench | `UC-48V-003`, `UC-48V-005` |
| `REQ-48V-SAF-005` | SYS.1 / SWE.1 | ISO 21448:2022 SOTIF trigger-condition analysis shall cover 48 V bus droop or 12 V supply dip that degrades ADS/chassis availability without an E/E fault, feeding minimum-risk behaviour to `ECU-AD-ODD` and `ECU-CH-ARS`. | SOTIF availability hazard beyond ISO 26262 fault model | ASIL-B *(illustrative)* / P1 | [ISO 21448:2022](https://www.iso.org/standard/70939.html) accessed 2026-12-26; `HAZ-EN-001` | `ATP-48V-SYS1` SOTIF trigger-condition review + `STP-48V-SYS2` droop HIL | `UC-48V-004`, `UC-48V-006` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-SEC-001` | SYS.2 / SWE.2 | Safety-relevant CAN FD power commands shall be SecOC-authenticated; 48 V power-envelope messages shall be bounds-checked against burner-side limits so a compromised node cannot request unbounded boost current or disable critical-rail protection. | UN R155 command integrity and bounded actuation | SEC / ASIL-B *(illustrative)* / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-48V-SWE2` SecOC + malicious envelope fuzz test | `UC-48V-003`, `UC-48V-004` |
| `REQ-48V-SEC-002` | SYS.2 / SWE.1 | Diagnostic privilege elevation shall implement UDS `0x29` Authentication (APCE/ACR, HSM-backed certificate chain, derived session key for `0x84`) on the DoIP / OTA programming path, with `0x27` SecurityAccess retained only as an HMAC-SHA256 per-device seed/key fallback on the legacy CAN FD workshop path *(illustrative calibration)*; `0x27` and `0x29` shall never share keys or security levels. | Explicit coexistence and migration policy per ISO 14229-1:2026 and ISO 15765-4 reported deprecation of `0x27` | SEC / P0 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [UDS 0x27 vs 0x29 analysis](https://simmasoftware.com/uds-security-access-authentication) accessed 2026-12-26; [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) G-D8-01 | `ITP-48V-SWE2` `0x27` + `0x29` + `0x84` conformance and downgrade test | `UC-48V-005`, `UC-48V-007` |
| `REQ-48V-SEC-003` | SYS.2 / SWE.2 | OTA staging shall use signed A/B slots with HSM signature verification, monotonic rollback protection and RXSWIN reporting to `ECU-SY-UCM`; on boot failure the previous verified slot shall be restored with the 48 V converter held disabled until plausibility checks pass. | UN R156 01 series (in force 2026-06-04) update authenticity and rollback | SEC / P1 | [UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [ISO 24089:2023](https://www.iso.org/standard/83482.html) accessed 2026-12-26; `REQ-EN-SEC-004` | `ITP-48V-SWE2` OTA fault injection + A/B rollback | `UC-48V-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-DIA-001` | SWE.1 / SWE.3 | The ECU shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze-frame snapshot (48 V bus V, 12 V bus V, converter phase current, baseplate temperature, PWM duty, E2E counter) and fault debounce status. | Field diagnosability and safety evidence | QM / ASIL-B *(illustrative)* / P1 | [D6 domain V-Model](../domains/06-energy-charging-thermal.md) `REQ-EN-DIA-001`; `REQ-EN-DIA-002` | `ITP-48V-SWE2` UDS `0x19` bench | `UC-48V-005` |
| `REQ-48V-DIA-002` | SWE.1 / SWE.2 | Diagnostic access shall expose `0x22` DID reads (`v48_bus`, `v12_bus`, `i_conv`, `p48_envelope_w`, `t_baseplate`, `rxswin`) and `0x31` RoutineControl for gate-driver, comparator-trip, eFuse coordination and thermal-derate self-tests, gated by `0x29` Authentication on DoIP or `0x27` fallback on CAN FD. | Workshop and end-of-line validation without unsafe 48 V/12 V enable | QM / P2 | `REQ-EN-DIA-002`, `REQ-EN-DIA-003`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26 | `ITP-48V-SWE2` diagnostic conformance | `UC-48V-001`, `UC-48V-007` |
| `REQ-48V-DIA-003` | SWE.1 / SWE.2 | E2E loss, SecOC replay and `0x27` lockout events shall be logged as security diagnostic events without storing HSM private keys, session keys or seed/key material. | Cybersecurity forensics with key non-extractability | SEC / P2 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) accessed 2026-12-26; `REQ-EN-DIA-003` | `ITP-48V-SWE2` log inspection | `UC-48V-005`, `UC-48V-007` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` shall enable 48 V -> 12 V regulation only where a 48 V mild-hybrid or active chassis option is fitted and shall disable 12 V -> 48 V boost *(assumption)*. | Compact EV energy architecture | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001` | `ATP-48V-DOM` variant matrix | `UC-48V-001` |
| `REQ-48V-CFG-002` | DOM / SYS.2 | `VAR-PSUV-001` shall enable full bidirectional conversion, 48 V state-of-power estimation and actuator power-envelope arbitration with `ECU-CH-ASUS` / `ECU-CH-ARS` / `ECU-PT-ISG` *(assumption)*. | 48 V mild-hybrid plus active chassis packaging | QM / ASIL-B *(illustrative)* / P0 | [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) G13; `REQ-EN-CFG-002` | `ATP-48V-DOM` variant + HIL | `UC-48V-002`, `UC-48V-004` |
| `REQ-48V-CFG-003` | SWE.1 / SWE.2 | Variant coding and converter calibration shall be authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall inhibit bidirectional conversion and keep the 12 V critical rail supplied through its dedicated eFuse. | Prevent unsafe calibration after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-48V-SWE3` config corruption injection | `UC-48V-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-IF-001` | SYS.2 / HWE | The 48 V Terminal 40 and 12 V Terminal 30 power interfaces shall carry dedicated current shunts, bus-voltage sensing and reverse-blocking protection, with 12 V electrical-load qualification to ISO 16750-2:2023 code A 6–16 V, 18 V / 60 min overvoltage and load dump Test A 79–101 V / Test B 27–35 V, and LV 124 E-01…E-23 on the 12 V side; 48 V-side qualification follows LV 148 *(assumption pending OEM confirmation)*. | Standardised transient and connector boundary | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), [LV 124 overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-48V-HWE` transient pulse bench | `UC-48V-005`, `UC-48V-006` |
| `REQ-48V-IF-002` | SYS.2 / SWE.2 | CAN FD safety signals `power_mode`, `shed_level`, `derate_ceiling`, `lv_soc`, `p48_envelope_w`, `efuse_critical_ok` shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 10–50 ms control cycle)*; zonal/HPC Ethernet traffic shall be MACsec-protected; LIN shall be used only for non-safety 48 V bus temperature/monitor sensors if fitted *(assumption)*. | Detect corrupted or stale power commands across zones | ASIL-D *(illustrative)* / P0 | [D6 domain V-Model](../domains/06-energy-charging-thermal.md) `REQ-EN-IF-002..003`; [AUTOSAR R24-11 Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) accessed 2026-12-26 | `ITP-48V-SWE2` bus fault injection | `UC-48V-001`, `UC-48V-004` |
| `REQ-48V-IF-003` | SYS.2 / SWE.2 | `SWC-EN-48VDC-DIA` shall expose UDS/DoIP diagnostics and signal-to-service translation at the G3 boundary to `ECU-SY-DCM` / `ECU-NW-DIAG`; no IP stack shall exist inside the G1 conversion and protection partition *(assumption)*. | Middleware isolation and deterministic G1 timing | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-004`; [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) | `ITP-48V-SWE2` partition boundary and FFI check | `UC-48V-005`, `UC-48V-007` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-48V-ENV-001` | HWE / SYS.2 | 48 V <-> 12 V conversion shall satisfy UN R10 07-series conducted and radiated emission and immunity limits, including 30 V/m >90 % of 20–2000 MHz (min 25 V/m) and 10 V/m >90 % of 2000–6000 MHz (min 8 V/m) for vehicle field / ALSE methods and BCI 60/50 mA, with no unintended 48 V/12 V bus excursion or PWM inhibit loss during exposure. | Type-approval EMC for dual low-voltage power nets | QM / ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [WP.29-2024/90 test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-48V-HWE` EMC chamber and BCI bench | `UC-48V-001`, `UC-48V-004` |
| `REQ-48V-ENV-002` | HWE | 12 V control electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4, 5a/5b and LV 124 E-05, E-10, E-11, E-17, E-21, E-22 without uncontrolled reset of PWM gate drivers or loss of `PWR-LV-CRITICAL`; 48 V interface shall withstand LV 148 equivalents *(assumption)*. | Automotive transient robustness across cranking and load dump | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), [LV 124 E-series overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-48V-HWE` transient pulse bench + `STP-48V-SYS2` HIL | `UC-48V-005`, `UC-48V-006` |
| `REQ-48V-ENV-003` | HWE / SYS.2 | Converter shall derate linearly above 75 °C baseplate *(illustrative)* and trip at hardware overtemperature cut-off *(illustrative)*, with 12 V/48 V coolant or airflow plausibility cross-checked against `ECU-EN-TSUP`; climatic qualification follows ISO 16750-4 for the mounting site *(assumption)*. | Prevent MOS stage and busbar overheating | ASIL-B *(illustrative)* / P1 | `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-48V-HWE` thermal chamber + `STP-48V-SYS2` HIL | `UC-48V-003`, `UC-48V-004` |
| `REQ-48V-ENV-004` | HWE / SWE.2 | Parked quiescent current drawn from the 12 V net shall target < 100 µA *(sourced industry target)* measured per LV 124 E-19 after 2 h soak, with periodic wake for 48 V bus monitoring budgeted separately from static sleep. | Reconcile mA-class architecture budgets with µA-class production targets | QM / P1 | [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) G-01; [LV 124 E-series overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) accessed 2026-12-26 | `STP-48V-HWE` E-19 parked-current bench | `UC-48V-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `HAZ-EN-001`, `SYS-EN-001`, `HAZ-EN-002`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001` and `MOD-EN-002` in [D6 domain V-Model](../domains/06-energy-charging-thermal.md).

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-48V-DOM-001`, `HAZ-EN-001` | Vehicle dual-net 48 V / 12 V power policy, UN R10 07 series, ISO 16750-2:2023, LV 124 / LV 148 and variant applicability | `ATP-48V-DOM-001` | Vehicle acceptance: 48 V BSG and active chassis operation, 12 V critical-rail continuity, EMC and parked-current compliance | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 |
| `SYS.1` | `REQ-48V-SYS1-001` | Customer-visible `UC-48V-001..007`, Safety Goal (loss of critical 12 V rail / uncontrolled 12 V overvoltage), SOTIF trigger conditions, FTTI < 20 ms *(illustrative)* | `ATP-48V-SYS1-001` | Vehicle HARA/SOTIF acceptance, safety-goal verification, driver warning and minimum-risk behaviour | `REQ-EN-SYS1-001`, `REQ-48V-SAF-001`, `REQ-48V-SAF-005` | G1 |
| `SYS.2` | `SYS-48V-SYS2-001`, `HAZ-48V-002` | G1 allocation, TSR, FTTI budgets, G2/G3/G4 gate chain, E2E + SecOC, 48 V / 12 V HW/SW partition | `STP-48V-SYS2-001` | HIL: buck/boost transitions, 48 V actuator peak demand, comparator trip, E2E loss, crank dip, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-48V-PER-001` | G2 |
| `HWE` | `ARCH-48V-HW-001` | Low-voltage MOS bidirectional stage, dual-channel bus sensing, comparator overcurrent/overvoltage trip, dual-inverted enable, eFuse coordination, ISO 16750-2 / LV 124 / LV 148 / UN R10 margins | `STP-48V-HWE-001` | Electrical bench, double-pulse and short-circuit test, EMC chamber, transient pulses, thermal chamber, E-19 parked-current bench | `ARCH-EN-HW-001`, `REQ-48V-ENV-001..004` | G3 |
| `SWE.1` | `REQ-48V-SWE1-001` | SSR for buck/boost current ceiling, bus plausibility, 48 V power envelope, E2E, Dem, SecOC/`0x27`/`0x29` boundary, config CRC, RXSWIN | `STP-48V-SWE1-001` | SIL requirement verification with ADC fault, E2E corruption and diagnostic stimulus | `REQ-EN-SWE1-001`, `REQ-48V-FUN-001..003` | G3 |
| `SWE.2` | `ARCH-48V-SW-001` | AUTOSAR CP layering, 4 SWCs, RTE/VFB ports, runnable scheduling, signal-to-service translation to `ECU-EN-PWR` and `ECU-SY-DCM` | `ITP-48V-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`/`0x84`, malicious power-envelope fuzz | `ARCH-EN-SW-001`, `REQ-48V-IF-001..003` | G3 |
| `SWE.3` | `MOD-48V-SWC-001` | Per-SWC runnable and state-machine contracts, debounce/filter, safe-state branches, return codes (Section 5) | `UTP-48V-SWE3-001` | Module unit tests: boundary bus voltages, injected ADC faults, E2E CRC corruption, stubbed Dem and eFuse | `MOD-EN-001` | G4 |
| `SWE.4` | `MOD-48V-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enable, bounded loops, explicit init, no dynamic memory | `UTP-48V-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET worst case | `MOD-EN-002`, `REQ-48V-SAF-003` | G5 |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-48V-DOM-001 ATP-48V-DOM-001"] --> S1["REQ-48V-SYS1-001 ATP-48V-SYS1-001"]
    S1 --> S2["SYS-48V-SYS2-001 STP-48V-SYS2-001"]
    S2 --> HW["ARCH-48V-HW-001 STP-48V-HWE-001"]
    S2 --> SW1["REQ-48V-SWE1-001 STP-48V-SWE1-001"]
    SW1 --> SW2["ARCH-48V-SW-001 ITP-48V-SWE2-001"]
    SW2 --> SW3["MOD-48V-SWC-001 UTP-48V-SWE3-001"]
    SW3 --> SW4["MOD-48V-CODE-001 UTP-48V-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-48V-DOM-001` -> `REQ-48V-SYS1-001` -> `SYS-48V-SYS2-001` -> `REQ-48V-SWE1-001` -> `ARCH-48V-SW-001` -> `MOD-48V-SWC-001` -> `MOD-48V-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), 48 V / 12 V power-net slice | **Status**: Approved |
| `ATP-48V-DOM-001` <-> `REQ-48V-DOM-001`; `ATP-48V-SYS1-001` <-> `REQ-48V-SYS1-001`; `STP-48V-SYS2-001` <-> `SYS-48V-SYS2-001`; `STP-48V-HWE-001` <-> `ARCH-48V-HW-001`; `STP-48V-SWE1-001` <-> `REQ-48V-SWE1-001`; `ITP-48V-SWE2-001` <-> `ARCH-48V-SW-001`; `UTP-48V-SWE3-001` <-> `MOD-48V-SWC-001`; `UTP-48V-SWE4-001` <-> `MOD-48V-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-48V-002` (TSR) -> `REQ-48V-SAF-001..005` (SSR/TSR) -> `SWC-EN-48VDC-SAFE` mechanisms -> `MOD-48V-CODE-001` defensive guards | Safety case D6 FTA/FMEA plus D2 G13 shared-eFuse common-cause analysis | **Status**: Approved *(pending OEM HARA/TARA calibration)* |

### 4.2 Implements directives and Approved exit gates

| Level / witness | `Implements`-directive | Paired test witness | Exit gate |
|---|---|---|---|
| `DOM` / `REQ-48V-DOM-001` | **Implements**: `REQ-EN-CFG-001..003`, `UC-48V-001..007`, `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` applicability, UN R10 07 series and ISO 16750-2:2023 envelope | `ATP-48V-DOM-001` | **Status**: Approved |
| `SYS.1` / `REQ-48V-SYS1-001` | **Implements**: `REQ-48V-FUN-001..002`, `REQ-48V-SAF-001`, `REQ-48V-SAF-005`, `HAZ-EN-001` Safety Goal | `ATP-48V-SYS1-001` | **Status**: Approved |
| `HAZ` / `HAZ-48V-002` | **Implements**: `REQ-48V-SAF-001..005`, `REQ-48V-PER-001`, `REQ-48V-SAF-002..003` TSR/FTTI budgets | `STP-48V-SYS2-001`, `STP-48V-HWE-001` | **Status**: Approved *(pending OEM HARA calibration)* |
| `SYS.2` / `SYS-48V-SYS2-001` | **Implements**: `REQ-48V-FUN-003`, `REQ-48V-PER-001`, `REQ-48V-PER-003`, `REQ-48V-SAF-002`, `REQ-48V-SAF-004..005`, `REQ-48V-SEC-001..003`, `REQ-48V-IF-001..003` | `STP-48V-SYS2-001` | **Status**: Approved |
| `HWE` / `ARCH-48V-HW-001` | **Implements**: `REQ-48V-ENV-001..004`, `REQ-48V-IF-001`, `REQ-48V-SAF-003`, `REQ-48V-PER-001` comparator trip | `STP-48V-HWE-001` | **Status**: Approved |
| `SWE.1` / `REQ-48V-SWE1-001` | **Implements**: `REQ-48V-FUN-001..003`, `REQ-48V-SAF-002`, `REQ-48V-SEC-001..002`, `REQ-48V-DIA-001..003`, `REQ-48V-CFG-003` | `STP-48V-SWE1-001` | **Status**: Approved |
| `SWE.2` / `ARCH-48V-SW-001` | **Implements**: `REQ-48V-PER-002`, `REQ-48V-SEC-001`, `REQ-48V-SEC-003`, `REQ-48V-IF-002..003`, `REQ-48V-IF-003` partition boundary | `ITP-48V-SWE2-001` | **Status**: Approved |
| `SWE.3` / `MOD-48V-SWC-001` | **Implements**: `MOD-EN-CCM-PILOT` pattern adapted to dual-bus plausibility, `MOD-EN-EFUSE-DRV` trip latch, per-SWC state machines and safe-state branches in Section 5 | `UTP-48V-SWE3-001` | **Status**: Approved |
| `SWE.4` / `MOD-48V-CODE-001` | **Implements**: `MOD-EN-002`, `REQ-48V-SAF-003` dual-inverted safety enable and MISRA C:2025 / CERT C defensive guard in Section 5.4 | `UTP-48V-SWE4-001` | **Status**: Approved |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The software is partitioned into four AUTOSAR Classic SWCs on the G1 safety MCU. `SWC-EN-48VDC-CONV` owns the deterministic bidirectional buck-boost loop. `SWC-EN-48VDC-NET` owns 48 V / 12 V bus supervision, state-of-power and power-envelope arbitration. `SWC-EN-48VDC-SAFE` owns independent protection, E2E and minimum-risk power partition with authority to inhibit PWM. `SWC-EN-48VDC-DIA` owns Dem/Dcm, authenticated config, SecOC/HSM boundary and OTA staging.

**Diagram 5 — End-to-end buck supply with 48 V actuator peak and fault injection** (traces `UC-48V-001`, `UC-48V-004`, `UC-48V-005`, `REQ-48V-SEC-001`):

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant IBS as "ECU-EN-IBS"
    participant ACT as "ECU-CH-ARS And ECU-CH-ASUS"
    participant NET as "SWC-EN-48VDC-NET"
    participant CONV as "SWC-EN-48VDC-CONV"
    participant SAFE as "SWC-EN-48VDC-SAFE"
    participant DIA as "SWC-EN-48VDC-DIA"
    PWR->>NET: "power_mode shed_level E2E and SecOC"
    IBS->>NET: "lv_soc lv_v charge_acceptance E2E"
    NET->>CONV: "min_envelope current reference and direction buck"
    ACT->>NET: "p48_request_w over 5 ms chassis cycle sourced"
    NET->>ACT: "p48_envelope_w clamped to bus margin"
    SAFE->>CONV: "dual inverted enable consistency check"
    CONV->>CONV: "Buck loop at 250 us illustrative"
    Note over SAFE,CONV: "Fault injection: 12 V overvoltage or comparator overcurrent trip"
    SAFE->>CONV: "Independent PWM inhibit"
    SAFE->>DIA: "Report DTC with freeze frame"
    DIA->>PWR: "Critical rail retained and derate request"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-48V-FUN-001`, `REQ-48V-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Bus Sense" as STBY
    state "BUCK_48_TO_12 Active" as BUCK
    state "BOOST_12_TO_48 Bootstrap" as BOOST
    state "REGEN_TRANSFER Surplus To 12 V" as REGEN
    state "LIMITED Thermal Or Shed Derate" as LIM
    state "FAULT_SAFE PWM Inhibit" as SAFE
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on 48 V or 12 V bus event"
    STBY --> BUCK : "48 V valid and 12 V below setpoint and acceptance OK"
    STBY --> BOOST : "48 V undervoltage confirmed and 12 V reserve OK"
    BUCK --> REGEN : "48 V surplus and IBS acceptance valid"
    REGEN --> BUCK : "12 V below setpoint"
    BUCK --> LIM : "Thermal ceiling or 48 V actuator peak reduced"
    BOOST --> LIM : "12 V approaching critical reserve"
    LIM --> BUCK : "Ceiling recovered and E2E valid"
    LIM --> BOOST : "48 V restart needed and 12 V reserve OK"
    BUCK --> STBY : "12 V at setpoint and current at zero"
    BOOST --> STBY : "48 V above restart threshold"
    STBY --> SAFE : "E2E loss or config CRC mismatch"
    BUCK --> SAFE : "Overcurrent or 12 V overvoltage or enable mismatch"
    BOOST --> SAFE : "12 V critical reserve breach"
    REGEN --> SAFE : "48 V overvoltage or overtemperature cut off"
    LIM --> SAFE : "Precursor latch"
    SAFE --> DIAG : "UDS 0x29 or 0x27 fallback unlocked and 48 V isolated"
    DIAG --> STBY : "Fault cleared and service reset"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-48VDC-CONV` — Bidirectional Buck-Boost Conversion Control

**Responsibility:** Deterministic 250 us *(illustrative)* execution of synchronous buck (48 V -> 12 V), boost (12 V -> 48 V) and regenerative surplus transfer from a single bounded current reference `min(thermal_ceiling, 12 V_acceptance, converter_limit, shed_level)`. Owns phase synchronisation, current ramp slew limiting, dual-inverted PWM release handshake and comparator-trip supervision. Implements `REQ-48V-FUN-001..003`, `REQ-48V-PER-002`, `REQ-48V-IF-002`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph ADCHW["MCAL And Hardware"]
        SHUNT["48 V And 12 V Shunts And Bus ADC"]
        MOS["Low Voltage MOS Buck Boost Stage"]
        CMP["Comparator Overcurrent And 12 V Overvoltage Trip"]
    end
    subgraph SWC["SWC-EN-48VDC-CONV"]
        MEAS["Bus Measurement And Plausibility"]
        ARB["Single Current Ceiling Arbiter"]
        DIR["Direction And Mode Selector"]
        REG["Current And Voltage Regulator"]
        RAMP["Slew Rate And PWM Modulator"]
        TRIP["Trip Latch And Restart Guard"]
    end
    NET["SWC-EN-48VDC-NET"] -->|"p48_limit_w shed_level thermal_ceiling"| ARB
    SAFE["SWC-EN-48VDC-SAFE"] -->|"enable_a enable_b invalidate"| RAMP
    SHUNT --> MEAS
    MEAS --> ARB
    ARB --> DIR
    DIR --> REG
    REG --> RAMP
    RAMP -->|"dual inverted PWM"| MOS
    CMP -->|"hardware trip status"| TRIP
    TRIP -->|"inhibit request"| SAFE
    MOS -->|"48 V and 12 V bus power"| BUSES["48 V Terminal 40 And 12 V Terminal 30"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive current ceiling and bus measurements"] --> B{"Dual channel bus plausibility valid?"}
    B -->|"no"| F["Fail safe: inhibit PWM and request critical rail hold"]
    B -->|"yes"| C{"Comparator trip latched?"}
    C -->|"yes"| F
    C -->|"no"| D{"Direction selected by NET supervisor?"}
    D -->|"buck 48 V to 12 V"| E{"12 V below setpoint and 48 V in window?"}
    D -->|"boost 12 V to 48 V"| G{"48 V restart needed and 12 V reserve OK?"}
    E -->|"no"| H["Set current reference zero and return standby"]
    E -->|"yes"| I["Apply slew limited buck current loop"]
    G -->|"no"| H
    G -->|"yes"| J["Apply slew limited boost current loop"]
    I --> K{"Dual inverted enable match before PWM release?"}
    J --> K
    K -->|"no"| F
    K -->|"yes"| L["Release PWM and run continuous trip supervision"]
    F --> DIA["Latch DTC with freeze frame via SWC-EN-48VDC-DIA"]
```

**Diagram 9 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Awaiting Ceiling" as IDLE
    state "BUCK_REGULATING 48 To 12" as BUCK
    state "BOOST_BOOTSTRAP 12 To 48" as BOOST
    state "REGEN_SURPLUS 48 To 12" as REGEN
    state "RAMP_LIMITED Slew Control" as RAMP
    state "TRIP_LATCHED PWM Inhibit" as TRIP
    [*] --> IDLE
    IDLE --> BUCK : "Valid ceiling and buck direction and buses in window"
    IDLE --> BOOST : "Valid ceiling and bootstrap request and reserve OK"
    BUCK --> REGEN : "48 V surplus detected"
    REGEN --> BUCK : "12 V below setpoint"
    BUCK --> RAMP : "Ceiling reduced or thermal derate"
    BOOST --> RAMP : "12 V reserve threshold approaching"
    RAMP --> BUCK : "Ceiling recovered in buck direction"
    RAMP --> BOOST : "Ceiling recovered in bootstrap direction"
    BUCK --> IDLE : "Current reference zero"
    BOOST --> IDLE : "48 V restarted"
    REGEN --> IDLE : "Surplus absorbed"
    IDLE --> TRIP : "Plausibility or E2E or config fault"
    BUCK --> TRIP : "Comparator overcurrent or 12 V overvoltage or enable mismatch"
    BOOST --> TRIP : "12 V critical reserve breach"
    REGEN --> TRIP : "48 V overvoltage or overtemperature"
    RAMP --> TRIP : "Precursor latch"
    TRIP --> IDLE : "Service reset and verified healthy hardware"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `p48_limit_w`, `shed_level`, `derate_ceiling`, `lv_soc`, `lv_acceptance_a` | W / enum / A | E2E CRC + counter (`REQ-48V-SAF-002`) | `SWC-EN-48VDC-NET` |
| Input | `v48_a`, `v48_b`, `v12_a`, `v12_b`, `i_conv`, `t_baseplate` | V / A / degC | Dual-channel plausibility + range guard | MCAL ADC shunts and NTC |
| Input | `enable_a`, `enable_b`, `invalidate` | bool / bool / bool | Dual-inverted safety storage | `SWC-EN-48VDC-SAFE` |
| Output | `pwm_h`, `pwm_l`, `direction` | PWM duty / enum | Hardware comparator trip + dual-inverted guard | Low-voltage MOS gate driver |
| Output | `trip_status`, `conv_fault_code` | bool / uint16 | Dem event port | `SWC-EN-48VDC-SAFE`, `SWC-EN-48VDC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `CurrentLoopRunnable` | 250 us *(illustrative)*, priority P1 | <= 100 us *(illustrative)* | Lockstep safety core, no blocking calls |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)*, priority P2 | <= 150 us *(illustrative)* | Double-buffered ceiling from `NET` |
| `TripLatchRunnable` | Event-driven on comparator IRQ, priority P1 | <= 20 us *(illustrative)* | Direct hardware inhibit path independent of scheduler |

| Calibration item | Value | Status |
|---|---|---|
| `C_F_SWITCH_KHZ` | 100–250 *(illustrative)* | Align with LV 148 / UN R10 conducted emission margin |
| `C_I_SLEW_A_PER_US` | 0.5 *(illustrative)* | Prevent 12 V bus voltage excursion on mode reversal |
| `C_V12_SETPOINT_V` | 13.5–14.8 *(illustrative)* | Inside ISO 16750-2 code A 6–16 V window |
| `C_V12_OV_TRIP_V` | Above 18 V long-term overvoltage test *(assumption pending OEM clamp)* | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Comparator overcurrent trip | Hardware comparator IRQ + latch | PWM inhibit, latch-off until service reset | `U2011` Converter overcurrent *(illustrative)*; `0x19`, `0x31` gate-driver self-test |
| 12 V overvoltage | Independent 12 V comparator + dual ADC | Buck disable, 48 V derate request, critical eFuse holds | `U2012` 12 V bus overvoltage *(illustrative)*; `0x19` freeze frame |
| 48 V / 12 V shunt plausibility mismatch | Cross-check shunts against bus voltage derivative | Inhibit bidirectional transfer, preserve critical rail | `U2013` Bus measurement plausibility *(illustrative)*; `0x22` DID `0xF1A2` |
| Overtemperature cut-off | Baseplate NTC + comparator | Derate then latch-off | `U2014` Power stage overtemperature *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-48VDC-NET` — 48 V / 12 V Power-Net Supervisor

**Responsibility:** Supervises both bus voltage/current/state-of-power, computes 48 V state-of-power and 12 V reserve, arbitrates source priority between `ECU-EN-DCDC` (HV-to-12 V), `ECU-EN-48VDC` (48 V <-> 12 V) and `ECU-EN-IBS`, publishes the bounded 48 V power envelope to `ECU-CH-ASUS` / `ECU-CH-ARS` / `ECU-PT-ISG`, and issues selective shedding requests to `ECU-EN-EFUSE`. Implements `REQ-48V-FUN-001..003`, `REQ-48V-PER-003`, `REQ-48V-IF-002`, `REQ-48V-SAF-005`.

**Diagram 10 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph INPUTS["G2 G3 And G4 Inputs"]
        PWR["ECU-EN-PWR Power Mode"]
        IBS["ECU-EN-IBS 12 V SOC"]
        DCDC["ECU-EN-DCDC HV To 12 V State"]
        EFUSE["ECU-EN-EFUSE Channel Status"]
        CHAS["ECU-CH-ASUS And ECU-CH-ARS And ECU-PT-ISG"]
        TSUP["ECU-EN-TSUP Thermal Ceiling"]
    end
    subgraph SWC["SWC-EN-48VDC-NET"]
        EST["48 V State Of Power Estimator"]
        RES["12 V Critical Reserve Guard"]
        SRC["Source Priority Arbiter"]
        ENV["48 V Power Envelope Publisher"]
        SHED["Selective Shedding Arbitrator"]
        MON["Bus Trend And SOTIF Trigger Monitor"]
    end
    PWR -->|"power_mode shed_level E2E"| SRC
    IBS -->|"lv_soc lv_v E2E"| RES
    DCDC -->|"hv12_available_w E2E"| SRC
    EFUSE -->|"efuse_critical_ok channel_i E2E"| SHED
    TSUP -->|"derate_ceiling E2E"| ENV
    CHAS -->|"p48_request_w"| ENV
    EST --> SRC
    RES --> SRC
    SRC -->|"current_limit direction"| CONV["SWC-EN-48VDC-CONV"]
    SRC --> ENV
    ENV -->|"p48_envelope_w E2E"| CHAS
    SRC --> SHED
    SHED -->|"shed_request E2E"| EFUSE
    MON -->|"droop_trigger"| SAFE["SWC-EN-48VDC-SAFE"]
```

**Diagram 11 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Read power mode 12 V SOC 48 V state of power and requests"] --> B{"All E2E and SecOC checks valid?"}
    B -->|"no"| F["Fail safe: zero transfer request and critical rail hold"]
    B -->|"yes"| C{"12 V above critical reserve?"}
    C -->|"no"| G["Inhibit boost, shed non critical channels, request HV to 12 V support"]
    C -->|"yes"| D{"48 V actuator request within bus envelope?"}
    D -->|"no"| E["Clamp p48_envelope_w to state of power limit and flag droop risk"]
    D -->|"yes"| H{"48 V surplus available for regenerative transfer?"}
    E --> I["Publish clamped envelope via E2E"]
    H -->|"yes"| J["Set direction regenerative and bound by IBS acceptance"]
    H -->|"no"| K{"12 V below setpoint?"}
    K -->|"yes"| L["Set direction buck and select DCDC or 48 V source by priority"]
    K -->|"no"| M["Set current reference zero and hold standby"]
    G --> F
    F --> DIA["Report E2E or envelope DTC via SWC-EN-48VDC-DIA"]
```

**Diagram 12 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INIT Awaiting E2E" as INIT
    state "NORMAL Source Arbitration" as NORM
    state "BUCK_REQUEST 48 To 12" as BUCK
    state "BOOST_REQUEST 12 To 48" as BOOST
    state "REGEN_ARBITRATION Surplus" as REGEN
    state "SHEDDING Selective Loads" as SHED
    state "SUPERVISOR_SAFE Critical Hold" as SAFE
    [*] --> INIT
    INIT --> NORM : "All E2E and SecOC channels valid"
    NORM --> BUCK : "12 V below setpoint and source priority selects 48 V"
    NORM --> BOOST : "48 V below restart and 12 V reserve OK"
    NORM --> REGEN : "48 V surplus and IBS acceptance valid"
    BUCK --> SHED : "Source deficit or thermal ceiling reduced"
    BOOST --> SHED : "12 V approaching critical reserve"
    REGEN --> NORM : "Surplus absorbed"
    SHED --> NORM : "Loads shed and margins recovered"
    BUCK --> NORM : "12 V at setpoint"
    BOOST --> NORM : "48 V restarted"
    INIT --> SAFE : "E2E loss or config CRC mismatch"
    NORM --> SAFE : "SOTIF droop trigger or persistent plausibility fault"
    BUCK --> SAFE : "Critical reserve breach"
    BOOST --> SAFE : "Critical reserve breach"
    SHED --> SAFE : "Shed command failed or eFuse critical status lost"
    SAFE --> INIT : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `power_mode`, `shed_level`, `derate_ceiling`, `hv12_available_w` | enum / W | E2E CRC + counter | `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-DCDC` |
| Input | `lv_soc`, `lv_v`, `lv_acceptance_a`, `efuse_critical_ok` | % / V / A / bool | E2E CRC + counter | `ECU-EN-IBS`, `ECU-EN-EFUSE` |
| Input | `p48_request_w`, `v48_bus`, `i48_bus` | W / V / A | Bounds check + plausibility | `ECU-CH-ASUS`, `ECU-CH-ARS`, `ECU-PT-ISG`, `SWC-EN-48VDC-CONV` |
| Output | `current_limit`, `direction`, `p48_limit_w` | A / enum / W | Local RTE + range/plausibility guard | `SWC-EN-48VDC-CONV` |
| Output | `p48_envelope_w`, `shed_request`, `droop_trigger` | W / bitmask / bool | E2E CRC + counter + SecOC | 48 V actuator ECUs, `ECU-EN-EFUSE`, `SWC-EN-48VDC-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `StateOfPowerRunnable` | 10 ms *(illustrative)*, priority P2 | <= 200 us *(illustrative)* | Bounded fixed-point estimator, no dynamic allocation |
| `EnvelopePublishRunnable` | 5 ms *(illustrative)*, priority P2 | <= 120 us *(illustrative)* | Matches 5 ms sourced chassis control cycle |
| `ShedArbitrationRunnable` | 20 ms *(illustrative)*, priority P3 | <= 250 us *(illustrative)* | Reads double-buffered eFuse status |

| Calibration item | Value | Status |
|---|---|---|
| `C_V48_RESTART_V` | 36 *(illustrative)* | Align with LV 148 48 V bus profile *(assumption)* |
| `C_V12_CRITICAL_RESERVE_V` | 11.0 *(illustrative)* | Above ISO 16750-2 code A 6 V lower limit with reserve |
| `C_P48_ENVELOPE_HYST_W` | 150 *(illustrative)* | Prevent actuator envelope oscillation |
| `C_SOTIF_DROOP_TRIGGER_MS` | 10 *(illustrative)* | ISO 21448:2022 trigger-condition threshold *(assumption)* |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E / SecOC loss on power command | CRC, counter, freshness check | Zero transfer request, critical rail hold | `U3011` Power command E2E loss *(illustrative)*; `0x19` security event |
| 12 V critical reserve breach | Dual ADC + IBS plausibility | Inhibit boost, shed non-critical channels | `U3012` 12 V critical reserve *(illustrative)*; `0x22` DID `0xF1A3` |
| 48 V actuator request exceeds state of power | Min-envelope clamp | Clamp `p48_envelope_w`, notify actuator ECUs | `U3013` 48 V envelope conflict *(illustrative)* |
| SOTIF bus droop without E/E fault | Trend monitor vs `C_SOTIF_DROOP_TRIGGER_MS` | Request minimum-risk actuator derate | `U3014` Power-net droop trigger *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-48VDC-SAFE` — Independent Protection and Minimum-Risk Partition

**Responsibility:** Independent safety monitor with authority to inhibit PWM, assert hardware comparator enable disable, request 48 V contactor/eFuse opening and guarantee `PWR-LV-CRITICAL` rail preservation. Owns dual-inverted safety storage, E2E/SecOC freshness supervision, watchdog supervision and FFI barrier against the non-safety power-net arbitration path. Implements `REQ-48V-PER-001`, `REQ-48V-SAF-001..004`, `REQ-48V-ENV-002`.

**Diagram 13 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Independent Hardware Safety Path"]
        CMP["Comparator Overcurrent And 12 V Overvoltage"]
        ENIN["Dual Inverted Enable Pins"]
        EFH["Critical 12 V eFuse Hardware Hold"]
    end
    subgraph SWC["SWC-EN-48VDC-SAFE"]
        DUAL["Dual Inverted Safety Storage"]
        E2E["E2E And SecOC Freshness Guard"]
        WDG["WdgM And Task Supervision"]
        FTTI["FTTI Timer And Trip Arbiter"]
        ISO["Voltage Class Boundary Detector"]
    end
    CONV["SWC-EN-48VDC-CONV"] -->|"enable request and status"| DUAL
    NET["SWC-EN-48VDC-NET"] -->|"power mode and shed state"| E2E
    CMP -->|"hardware trip flag"| FTTI
    E2E -->|"timeout or replay"| FTTI
    WDG -->|"deadline miss"| FTTI
    ISO -->|"48 V above 60 V DC boundary"| FTTI
    FTTI -->|"consistency verified"| ENIN
    FTTI -->|"trip"| EFH
    FTTI -->|"mismatch or timeout"| DUAL
    DUAL -->|"invalidate PWM"| CONV
```

**Diagram 14 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Enter 250 us protection runnable illustrative"] --> B{"Comparator trip or WdgM deadline miss?"}
    B -->|"yes"| F["Fail safe: dual inverted inhibit and critical eFuse hold"]
    B -->|"no"| C{"E2E CRC counter and SecOC freshness valid?"}
    C -->|"no"| F
    C -->|"yes"| D{"enable_a equals NOT enable_b?"}
    D -->|"no"| F
    D -->|"yes"| E{"48 V bus below voltage class B boundary or class B controls active?"}
    E -->|"no"| G["Assert class B boundary report and inhibit until verified"]
    E -->|"yes"| H{"FTTI deadline still inside budget?"}
    H -->|"no"| F
    H -->|"yes"| I["Release safety enable to CONV"]
    F --> DIA["Latch DTC with freeze frame via DIA and request 48 V eFuse open"]
    G --> DIA
```

**Diagram 15 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INIT Hardware Self Test" as INIT
    state "ARMED Dual Inverted Enable" as ARMED
    state "MONITORING Active Protection" as MON
    state "CLASS_B_BOUNDARY Above 60 V DC" as CB
    state "TRIP_SAFE PWM Inhibit" as TRIP
    state "SERVICE_LOCKOUT Awaiting Reset" as LOCK
    [*] --> INIT
    INIT --> MON : "Comparator and dual enable self test passed"
    INIT --> TRIP : "Self test failed"
    MON --> ARMED : "All gates valid and enable pair consistent"
    ARMED --> MON : "Safety enable released"
    MON --> CB : "48 V transient above 60 V DC boundary"
    CB --> MON : "Bus returned and class B controls confirmed"
    MON --> TRIP : "Comparator trip or E2E loss or WdgM miss or FTTI breach"
    ARMED --> TRIP : "Enable mismatch"
    CB --> TRIP : "Class B controls unavailable"
    TRIP --> LOCK : "DTC latched and 48 V eFuse open requested"
    LOCK --> INIT : "UDS 0x29 or 0x27 service reset and hardware verified"
```

**MISRA C:2025 / CERT C-oriented safety guard snippet (`MOD-48V-CODE-001`, SWE.4, illustrative skeleton):**

```c
/* SWE.4: MOD-48V-CODE-001 dual-inverted PWM enable guard (illustrative skeleton) */
#include <stdint.h>
#include <stdbool.h>

#define EN48_SAFE_PATTERN_A (0xA5U)
#define EN48_SAFE_PATTERN_B (0x5AU)

typedef struct {
    uint8_t  enable_a;
    uint8_t  enable_b;
    uint16_t e2e_counter;
    bool     trip_latched;
} En48_SafeState;

/* Returns true only when both inverted patterns and fresh E2E agree. */
bool En48_ReleasePwm(En48_SafeState *state, uint16_t e2e_counter, bool comparator_ok)
{
    bool release = false;

    if ((state == NULL) || (!comparator_ok) || state->trip_latched) {
        return false; /* fail-safe branch: never release on unknown state */
    }
    if (e2e_counter == state->e2e_counter) {
        return false; /* stale or replayed frame */
    }
    state->e2e_counter = e2e_counter;

    if ((state->enable_a == EN48_SAFE_PATTERN_A) &&
        (state->enable_b == EN48_SAFE_PATTERN_B)) {
        release = true;
    } else {
        state->trip_latched = true; /* mismatch latches until service reset */
        release = false;
    }
    return release;
}
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `comparator_trip`, `v12_ov_trip`, `enable_a`, `enable_b` | bool / uint8 | Independent hardware path | Analog comparator and `CONV` |
| Input | `e2e_counter`, `secoc_freshness`, `wdg_alive` | uint16 / bool / bool | CRC + counter + MAC freshness | `NET`, `DIA`, WdgM |
| Output | `pwm_inhibit`, `efuse_48v_open_req`, `critical_rail_hold` | bool / bool / bool | Dual-inverted hardware storage | `CONV`, `ECU-EN-EFUSE`, G4 hardware |
| Output | `class_b_boundary_event` | bool | Dem safety event | `DIA`, `ECU-SY-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `ProtectionRunnable` | 250 us *(illustrative)*, priority P1 | <= 60 us *(illustrative)* | Lockstep core, WCET proven by `UTP-48V-SWE4-001` |
| `E2ECheckRunnable` | 10 ms *(illustrative)*, priority P1 | <= 80 us *(illustrative)* | Schedules independently of `NET` arbitration |
| `SelfTestRunnable` | 100 ms *(illustrative)*, priority P3 | <= 200 us *(illustrative)* | Comparator and dual-inverted enable exercise |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_48V_MS` | 20 *(illustrative)* | Pending OEM HARA |
| `C_HW_TRIP_US` | 10 *(illustrative)* | Comparator + gate-driver turn-off, bench-confirmed |
| `C_E2E_TIMEOUT_MS` | 50 *(illustrative)* | Align with `REQ-48V-SAF-002` |
| `C_CLASS_B_BOUNDARY_V` | 60 V DC ([ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1), accessed 2026-12-26) | Sourced threshold; 48 V transient margin *(assumption)* |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual-inverted enable mismatch | Software readback + comparator | Permanent latch-off until service reset | `U4011` Dual enable mismatch *(illustrative)*; `0x31` inhibit self-test |
| E2E / SecOC replay or freshness loss | CRC + counter + MAC freshness | PWM inhibit and critical rail hold | `U4012` Safety bus authentication fault *(illustrative)* |
| WdgM / task deadline miss | WdgM alive counter + timing hook | Hardware comparator inhibit | `U4013` Safety task timeout *(illustrative)* |
| 48 V transient above 60 V DC | Independent voltage comparator | Class-B boundary event, inhibit until verified | `U4014` Voltage class boundary *(illustrative)*; `0x19` |

### 5.5 SWC-4: `SWC-EN-48VDC-DIA` — Diagnostics, Variant Coding and SecOC Supervisor

**Responsibility:** Implements Dem/Dcm event storage and freeze frames, authenticated variant/configuration management, SecOC/HSM key-handling boundary, UDS `0x27` vs `0x29` privilege policy and UN R156 01-series A/B OTA staging with RXSWIN reporting. Implements `REQ-48V-SEC-001..003`, `REQ-48V-DIA-001..003`, `REQ-48V-CFG-001..003`, `REQ-48V-IF-003`.

**Diagram 16 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["G3 And HSM Boundary"]
        DCM["ECU-SY-DCM And ECU-NW-DIAG"]
        HSM["ECU-SY-HSM Key Store"]
        UCM["ECU-SY-UCM OTA Campaign"]
    end
    subgraph SWC["SWC-EN-48VDC-DIA"]
        SESS["UDS Session And 0x27 0x29 Policy"]
        DID["DID And Routine Dispatcher"]
        DEMG["Dem Event And Freeze Frame"]
        CFG["Authenticated Config And RXSWIN"]
        OTA["A B Slot Staging And Rollback"]
        SEC["SecOC And Key Handle Adapter"]
    end
    DCM -->|"DoIP or CAN FD UDS"| SESS
    HSM -.->|"key handles only no private keys"| SEC
    SESS --> DID
    SESS --> OTA
    DID -->|"0x19 0x22 0x2E 0x31"| DEMG
    CFG -->|"CRC and monotonic version"| SAFE["SWC-EN-48VDC-SAFE"]
    OTA -->|"boot signature and A B switch"| SAFE
    SEC -->|"freshness values"| NET["SWC-EN-48VDC-NET"]
    DEMG -->|"events and freeze frames"| DCM
    OTA -->|"RXSWIN"| UCM
```

**Diagram 17 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive diagnostic or OTA request"] --> B{"Transport authenticated per policy?"}
    B -->|"DoIP path: 0x29 APCE ACR valid?"| C{"HSM certificate and revocation valid?"}
    B -->|"CAN FD legacy path: 0x27 HMAC seed key valid?"| C
    B -->|"no"| F["Fail safe: NRC 0x33 and hold converter in current state"]
    C -->|"no"| F
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| G["Inhibit bidirectional conversion and latch U5011"]
    D -->|"yes"| E{"OTA precondition met and boot signature valid?"}
    E -->|"no"| H["Reject OTA staging and roll back previous verified slot"]
    E -->|"yes"| I["Execute DID read or routine with interlock and log event"]
    F --> DEMG["Log security event without key material"]
    G --> DEMG
    H --> DEMG
```

**Diagram 18 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session 0x29 On DoIP" as EXT
    state "PROGRAMMING Session A B Staging" as PROG
    state "CONFIG_LOCKED Invalid Calibration" as LOCK
    state "SECURITY_LOCKOUT 0x27 Counter" as SECL
    state "ROLLBACK Restoring Previous Slot" as ROLL
    [*] --> DEF
    DEF --> EXT : "0x10 extended and 0x29 APCE ACR success"
    DEF --> SECL : "0x27 consecutive invalid key attempts"
    EXT --> DEF : "S3Server timeout or session return"
    EXT --> PROG : "OTA precondition met and 0x29 session key active"
    PROG --> DEF : "A B switch verified and RXSWIN reported"
    PROG --> ROLL : "Boot signature failure or interrupted update"
    ROLL --> DEF : "Previous verified slot restored and converter inhibited until reset"
    EXT --> LOCK : "Config CRC or monotonic version invalid"
    LOCK --> DEF : "Authenticated config rewrite and service reset"
    SECL --> DEF : "NvM lockout counter expired"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `uds_request`, `transport_id` | ISO-TP / DoIP PDU / enum | TLS (DoIP) + `0x29` or `0x27` privilege gate | `ECU-SY-DCM`, `ECU-NW-DIAG` |
| Input | `hsm_key_handle`, `cert_status`, `boot_slot_status` | handle / enum / enum | No private keys in application RAM | `ECU-SY-HSM`, `ECU-SY-BOOT` |
| Output | `dem_event`, `freeze_frame`, `security_event` | uint32 / struct / uint16 | CRC, no secret payload | `Dem`, `ECU-SY-DCM` |
| Output | `config_valid`, `ota_inhibit`, `rxswin` | bool / bool / string | Authenticated CRC + monotonic version | `SAFE`, `ECU-SY-UCM` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `DcmDispatchRunnable` | Event-driven on UDS request, priority P3 | <= 5 ms *(illustrative)* | Outside G1 250 us protection partition |
| `ConfigVerifyRunnable` | On boot and config write, priority P2 | <= 10 ms *(illustrative)* | HSM calls asynchronous, non-blocking |
| `DemReportRunnable` | Event-driven, priority P3 | <= 2 ms *(illustrative)* | Bounded freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_P2SERVER_MAX_MS` | 50 *(illustrative default)* | [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) sourced secondary UDS timing, verify against licensed ISO 14229-2 |
| `C_UDS_S3SERVER_MS` | 5000 *(illustrative default)* | Same secondary source |
| `C_0x27_LOCKOUT_ATTEMPTS` | 3 *(illustrative)* | HMAC-SHA256 per-device seed/key fallback only |
| `C_OTA_MIN_V12_V` | 12.4 *(illustrative)* | UN R156 01 series sufficient-power precondition |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Invalid or downgraded config | CRC + monotonic version | Inhibit bidirectional conversion | `U5011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite |
| `0x27` brute-force attempt | NvM lockout counter | Lock security level, log event | `U5012` SecurityAccess lockout *(illustrative)*; `0x27` NRC `0x36` |
| `0x29` APCE/ACR certificate revocation failure | HSM cert chain + revocation status | Deny DoIP privilege elevation and programming | `U5013` Authentication rejected *(illustrative)*; no session key derived |
| OTA boot signature failure | HSM signature + boot counter | Rollback previous verified slot, hold converter disabled | `U2101` Boot verification failed *(illustrative)*; RXSWIN unchanged |
| Routine requested while converter live | Current-zero + 48 V contactor precondition | NRC `0x22` conditionsNotCorrect | No DTC; diagnostic log entry |

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All DTC hex codes and DID/RID numbers below are *(illustrative)* ECU-specific allocations; UDS service numbers `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E`, `0x84` follow [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26, and DoIP transport follows ISO 13400-2:2025.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U2011` | `CONV` | Comparator overcurrent trip | Latch-off until service reset | `0x19`, `0x31` gate-driver self-test |
| `U2012` | `CONV` | 12 V bus overvoltage | Buck disable and 48 V derate request | `0x19` with freeze frame |
| `U2013` | `CONV` | Bus measurement plausibility mismatch | Inhibit bidirectional transfer | `0x22` DID `0xF1A2` |
| `U2014` | `CONV` | Power stage overtemperature cut-off | Derate then latch-off | `0x19` |
| `U3011` | `NET` | E2E or SecOC loss on power command | Zero transfer and critical rail hold | `0x19` security event |
| `U3012` | `NET` | 12 V critical reserve breach | Inhibit boost and shed non-critical loads | `0x22` DID `0xF1A3` |
| `U3013` | `NET` | 48 V actuator request exceeds state of power | Clamp `p48_envelope_w` | `0x19` |
| `U3014` | `NET` | SOTIF power-net droop trigger | Minimum-risk actuator derate | `0x19`, `0x22` DID `0xF1A4` |
| `U4011` | `SAFE` | Dual-inverted enable mismatch | Permanent latch-off until service reset | `0x31` inhibit self-test |
| `U4012` | `SAFE` | Safety bus authentication or replay fault | PWM inhibit, critical rail hold | `0x19` security event |
| `U4013` | `SAFE` | Safety task or WdgM deadline miss | Hardware comparator inhibit | `0x19` with freeze frame |
| `U4014` | `SAFE` | 48 V transient above 60 V DC boundary | Class-B boundary event and inhibit | `0x19` |
| `U5011` | `DIA` | Variant coding CRC or monotonic version invalid | Bidirectional conversion inhibited | `0x2E` authenticated rewrite, `0x22` |
| `U5012` | `DIA` | `0x27` SecurityAccess lockout | Security level denied | `0x27` NRC `0x36` |
| `U5013` | `DIA` | `0x29` APCE/ACR certificate revocation failure | DoIP privilege and programming denied | `0x29`, no `0x84` session key |
| `U2101` | `DIA` | OTA boot verification failure | A/B rollback, converter held disabled | `0x19`, RXSWIN unchanged |

**`0x27` vs `0x29` policy statement:** `0x29` Authentication (APCE/ACR, mutual authentication, derived session key for `0x84` SecuredDataTransmission) is mandatory on the DoIP and OTA programming path; `0x27` SecurityAccess remains an HMAC-SHA256 per-device seed/key fallback on the legacy CAN FD workshop path *(illustrative calibration)*. They use distinct security levels, distinct keys and distinct NvM lockout counters. This implements the coexistence/migration gap identified in [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) G-D8-01, where ISO 15765-4 is reported to deprecate `0x27` for new designs while `0x27` remains in ISO 14229-1:2026 and dominates fielded tools.

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| LV 124 electrical-load qualification for the 48 V / 12 V ECU | [LV 124 test overview](https://www.testxchange.com/magazine/lab-tests-lv-124/) states explicitly that LV 124 refers to passenger cars with a **12 V** on-board supply and that cars with a **48 V** vehicle electrical system are tested to **LV 148** (accessed 2026-12-26); [LV 124 E-series list](https://dewesoft.com/blog/electrical-testing-of-automotive-components) enumerates E-09 reset, E-10 short interruptions, E-11 start pulses, E-13/E-14 pin/connector interruption, E-15 reverse polarity, E-16 ground offset, E-17 short circuit, E-18 insulation, E-19 quiescent current, E-20 dielectric strength, E-21 backfeeds and E-22 overcurrents. | Split the qualification matrix: LV 124 E-01…E-23 on the 12 V Terminal 30 interface, LV 148 on the 48 V Terminal 40 interface; do not claim a single LV 124 pass covers both nets. Exact LV 148 pulse amplitudes remain *(assumption)* pending OEM test spec. |
| 48 V power-stage semiconductor class | [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) G-06 and [S-37 TI protection note](https://www.ti.com/lit/an/sluaay2/sluaay2.pdf): 48 V BSG uses **low-voltage MOS power stages**, while SiC is the 400/800 V HV traction domain; [ZF AxTrax 2 fact sheet](https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf) documents the HV eAxle separately (accessed 2026-12-26). | `ECU-EN-48VDC` must use low-voltage MOS devices, not SiC; DESAT/SCWT numbers from HV SiC analyses must not be copied into the 48 V FMEA. |
| 48 V active chassis load and shared 12 V logic supply | [D2 G13](../web-evidence/02-chassis-braking-dynamics.md) cites [NHTSA 48 V active suspension bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf) (12 V Terminal 30 logic, 48 V Terminal 40 power, ~2.0 kW peak 48 V motor, 5 ms control signals) and [Schaeffler ATZ Mechatronic Roll Control](https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf) (>1.5 kW peak per axle) (accessed 2026-12-26). | A shared 12 V eFuse fault can disable both logic and backup across axle controllers; `REQ-48V-SAF-001` and `REQ-48V-IF-002` therefore mandate separate critical-rail eFuse and 48 V envelope clamping within the 5 ms chassis cycle. |
| 48 V touch / voltage class | [ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) set 60 V DC / 30 V AC RMS as the de-energised touch-safe boundary and 100 Ω/V DC / 500 Ω/V AC isolation floors for class B2 (accessed 2026-12-26). | 48 V nominal sits below 60 V DC, but regenerative or load-dump transients can cross it; `REQ-48V-SAF-004` keeps class-B classification open pending OEM bus-transient measurement rather than assuming permanent class A. |
| EMC baseline | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), in force 2025-06-12, specify 30 V/m >90 % of 20–2000 MHz (min 25 V/m), 10 V/m >90 % of 2000–6000 MHz (min 8 V/m) and BCI 60/50 mA for vehicle field / ALSE methods; [WP.29-2024/90](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) documents immunity test methods (accessed 2026-12-26). | The bidirectional MOS stage is a broadband switching noise source on both 48 V and 12 V harnesses; EMC filter and BCI immunity must be co-designed with the 250 us *(illustrative)* control loop, not added after layout freeze. |
| 12 V supply window and parked current | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) gives code A 6–16 V, 18 V / 60 min long-term overvoltage, load dump Test A 79–101 V (0.5–4 Ω, 40–400 ms) and Test B clamped 27–35 V; [D4 web evidence](../web-evidence/04-body-comfort-lighting.md) G-01 cites <100 µA per 12 V ECU production targets measured per LV 124 E-19 (accessed 2026-12-26). | The catalogue's mA-class quiescent assumptions are not production-competitive; `REQ-48V-ENV-004` sets a <100 µA target and separates static sleep from periodic 48 V monitoring bursts. |
| OTA, RXSWIN and diagnostic privilege | [UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) in force 2026-06-04 and [UN R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) [2025/5] require update authenticity/integrity, RXSWIN and rollback to safe state; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) retains `0x27` and `0x29` (originated 2020), while [UDS 0x27 vs 0x29 analysis](https://simmasoftware.com/uds-security-access-authentication) reports ISO 15765-4 deprecating `0x27` for new designs (accessed 2026-12-26). | Do not specify `0x29` alone and break legacy workshop tools, nor specify `0x27` alone on DoIP; `REQ-48V-SEC-002` codifies `0x29` on DoIP/OTA with `0x27` HMAC fallback on CAN FD and no shared keys. |
| FFI between 48 V conversion and 12 V critical rail | [ISO 26262-9:2018 Clause 5.4.9/Table 1](https://www.iso.org/standard/69675.html) governs freedom from interference between elements of different ASIL; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) Scope excludes shock/fire unless caused by E/E malfunction (accessed 2026-12-26). | Shared housing, coolant and 12 V supply create common-cause paths; safety evidence rests on comparator hardware trip, dedicated critical-rail eFuse and dual-inverted PWM storage, not solely on software partitioning. |

**Open calibration ledger:** (1) Vehicle HARA, safety-goal ASIL allocation and FTTI for 48 V overcurrent and 12 V overvoltage trips; (2) OEM LV 148 48 V transient profile and 48 V voltage-class-B transient ceiling relative to 60 V DC; (3) converter power class, bidirectional efficiency, switching frequency and EMI filter corner; (4) 48 V state-of-power algorithm and actuator power-envelope hysteresis versus the 5 ms chassis cycle; (5) LV 124 E-19 parked-current budget split between static sleep and periodic 48 V wake; (6) ISO 21448:2022 SOTIF droop trigger thresholds feeding `ECU-AD-ODD` and `ECU-CH-ARS`; (7) concrete DTC/DID/RID allocation and `0x27`/`0x29` security-level matrix to the OEM diagnostic specification.

---

## References

- UN Regulation No. 10, 07 series of amendments (in force 2025-06-12) — EMC of vehicles and electronic sub-assemblies: https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
- EUR-Lex, Regulation (EU) 2026/2583 (UN R10 07-series alignment, immunity field strengths): https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UNECE WP.29-2024/90e — EMC immunity test methods (BCI, ALSE, reverberation): https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html and preview https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf (accessed 2026-12-26)
- LV 124 electrical component test overview (E-11 start pulses, 12 V scope, LV 148 for 48 V systems): https://www.testxchange.com/magazine/lab-tests-lv-124/ (accessed 2026-12-26)
- LV 124 E-series electrical test catalog (E-09…E-22): https://dewesoft.com/blog/electrical-testing-of-automotive-components (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (60 V DC / 30 V AC boundary, 100 Ω/V DC / 500 Ω/V AC): https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1 and https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100, Revision 3 — Electric powertrain safety: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level: https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Safety analyses, Clause 5.4.9/Table 1 (freedom from interference): https://www.iso.org/standard/69675.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/70939.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 155 — Cybersecurity and cybersecurity management system [2025/5]: https://unece.org/sites/default/files/2021-03/R155e.pdf (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04) — Software updates and software update management system: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 24089:2023 — Road vehicles — Software update engineering: https://www.iso.org/standard/83482.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services — Part 1: Application layer (Edition 4; `0x27` SecurityAccess and `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- UDS SecurityAccess (`0x27`) vs Authentication (`0x29`) implementation analysis: https://simmasoftware.com/uds-security-access-authentication (accessed 2026-12-26)
- AUTOSAR R24-11 — SWS CommunicationManagement (MACsec, E2E, signal-to-service translation): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-26)
- NHTSA technical service bulletin — 48 V active suspension / electromechanical roll stabilisation (12 V Terminal 30 logic, 48 V Terminal 40 power, 5 ms control cycle, 2.0 kW peak motor): https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf (accessed 2026-12-26)
- Schaeffler ATZ Mechatronic Roll Control — >1.5 kW peak per axle on 48 V: https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf (accessed 2026-12-26)
- ZF AxTrax 2 integrated and modular e-Axle fact sheet (HV traction domain separation): https://www.zf.com/public/org/ZF_AxTrax_2_FactSheet_EN_WEB_84284.pdf (accessed 2026-12-26)
- Texas Instruments, Choosing Appropriate Protection Approach for IGBT and SiC Power Modules (SLUAAY2): https://www.ti.com/lit/an/sluaay2/sluaay2.pdf (accessed 2026-12-26)

