# ECU-EN-48VDC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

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
