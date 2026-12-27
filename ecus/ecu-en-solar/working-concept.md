# ECU-EN-SOLAR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-EN-SOLAR` performs **maximum power point tracking (MPPT)** on roof-integrated photovoltaic (VIPV) strings and feeds a regulated DC-DC converter into the 12 V bus with reverse-blocking and overcharge protection. It is hosted on `ZCU-FL` (gate `G2`), reports `solar_v`, `solar_i`, `mppt_point`, `pv_fault` and `shed_ready` over E2E-protected CAN FD to `ECU-EN-PWR`, `ECU-EN-IBS` and `ECU-EN-EFUSE`, and participates in staged parked load shedding without ever energising an HV circuit directly.

Production-reality evidence shows VIPV roof glazing with an embedded solar ECU and MPPT converter is mass-production-capable and commonly supplies 12–48 V auxiliary loads, with HV main-battery trickle charging as an option on few vehicles ([VIPV roof technical overview](https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof), accessed 2026-12-26). A dual-circuit PV system demonstrates the **12 V-buffer-first then HV-converter charging sequence** with MPPT and overcharge protection ([dual-circuit PV converter study](https://www.mdpi.com/1996-1073/12/20/4010), accessed 2026-12-26). A light-commercial-vehicle demonstrator used **10 independent 12 V MPPTs**, a **1.14 kWh LV buffer battery** (0.74 kWh exploitable above 35 % SoC) and activated the LV-to-HV buck-boost only when **LV SoC > 90 % and HV SoC < 98 %** to minimise parasitic losses ([VIPV LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897), [HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516), accessed 2026-12-26). IEEE-reviewed topology work evaluates DAB, LLC and flyback DC-DC converters transferring PV energy to 12 V / 48 V auxiliary buses ([VIPV converter topology analysis](https://ieeexplore.ieee.org/document/11131317), accessed 2026-12-26).

**Gap `G-D6-03`:** the 01c `QM` classification for `ECU-EN-SOLAR` is acceptable for MPPT energy optimisation but may be insufficient if PV contributes to safety-relevant 12 V supply during long parked periods. This dossier therefore decomposes the **reverse-blocking and 12 V overcharge cut-out** into an ASIL-B *(assumption)* protection path pending OEM HARA, with independent hardware overvoltage cut-off that does not depend on software.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-SOLAR` | Consequence |
|---|---|---|
| `G1` | **No migration of HV loops.** PV never drives an HV power stage; the LV DC-DC belongs to `ZCU-FL` regional power electronics. | No G1 hard real-time loop required; hardware overvoltage cut-off stays local. |
| `G2` | **Pass / dominant.** Roof PV strings, MPPT buck/boost and reverse-blocking are `ZCU-FL` physical functions. | Host `ZCU-FL`; publish E2E CAN FD to `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-EN-EFUSE`. |
| `G3` | **Policy only.** `ECU-EN-PWR` on `HPC-CENTRAL` issues shed levels and parked power-mode; `ECU-PT-BMS` supplies HV charge acceptance if HV trickle is enabled. | Advisory targets only; local overcharge and reverse-blocking hardware remain authoritative. |
| `G4` | **Independent LV protection.** `ECU-EN-IBS` monitors 12 V SOC/voltage and `ECU-EN-EFUSE` protects channels; independent comparator cut-off on PV output. | PV isolated from `PWR-LV-CRITICAL` unless validated by `ECU-EN-IBS` and hardware cut-off. |
| `G5` | **Dedicated retention criterion.** Certified MPPT algorithm retained on `ZCU-FL` MPPT controller to avoid recertification on consolidation *(assumption)*. | Versioned CRC-protected calibration and A/B OTA staging. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `ZCU-FL`, gate `G2`, roof PV harness termination | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `USER-54`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | Automotive MPPT MCU with multi-channel PV voltage/current ADC, buck/boost PWM, temperature sense and hardware overvoltage comparator *(illustrative class)* | Catalogue `MPPT MCU`; no vendor part mandated |
| Software stack | AUTOSAR CP on `ZCU-FL`: MCAL, E2E, Dem/Dcm, WdgM, RTE/VFB; LIN/CAN FD to `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-EFUSE`; SOME/IP signal-to-service at G3 boundary | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6 |
| Harvest envelope | Up to 300 W roof feed *(illustrative, from 01c)*; demonstrator LCV roof modules 4 x 170.1 Wp + 1 x 194.4 Wp with 10 x 12 V MPPTs (sourced example, not a vehicle requirement) | *(illustrative)* / sourced: [VIPV LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897) accessed 2026-12-26 |
| LV supply / protection | 12 V nominal Code A 6–16 V per ISO 16750-2; hardware reverse-blocking and overvoltage cut-out before connection to 12 V bus; HV trickle feed only via 12 V buffer and separate HV-qualified DC-DC *(programme option)* | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [dual-circuit PV study](https://www.mdpi.com/1996-1073/12/20/4010) accessed 2026-12-26 |
| Timing / quiescent | MPPT update 100–500 ms *(illustrative)*; overcharge cut-off < 20 ms *(illustrative)*; parked quiescent < 0.02 W *(assumption)* aligned with vehicle rest-state budget | D6 `REQ-EN-CFG-003`, `REQ-EN-PER-004`, `REQ-EN-ENV-002` |
| Thermal / EMC / environmental | Natural convection, PV panel derate *(illustrative)*; ISO 16750-4 roof/climatic loads; UN R10 emission/immunity for PV converter conducted onto LV harness | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633), [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy SecurityAccess), `0x29` (Authentication), `0x2E`, `0x31`; E2E CRC on CAN FD; authenticated calibration | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Optional *(assumption)*, LV-only 12 V trickle | 300 W *(illustrative)* roof class, reverse-blocking enabled, HV feed disabled |
| `VAR-PSUV-001` | Optional *(assumption)*, LV-only or dual-circuit HV trickle programme option | PV string count and MPPT channel map; HV feed gated on `ECU-PT-BMS` acceptance *(assumption)* |
| `VAR-CVAN-001` | Enabled *(assumption)* fleet roof auxiliary support | Higher roof area possible; LV-buffer-first and overcharge cut-off mandatory *(assumption)* |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration inhibits PV converter enable.

### 1.5 Diagram 1 — ECU context, PV power path and protection

```mermaid
flowchart LR
    subgraph EXT["Roof And Vehicle Energy"]
        PV["Roof PV String Array"]
        LV["12 V Bus And LV Battery"]
        HV["HV REESS Optional Programme"]
    end
    subgraph G2["G2 ZCU-FL ECU-EN-SOLAR"]
        MPPT["SWC-EN-SOL-MPPT"]
        PROT["SWC-EN-SOL-PROT"]
        DIAG["SWC-EN-SOL-DIAG"]
        BUCK["MPPT Buck Boost Stage"]
        BLOCK["Reverse Blocking And Hardware Cut Off"]
    end
    subgraph G3G4["G3 G4 Supervisors"]
        PWR["ECU-EN-PWR Power Mode And Shedding"]
        IBS["ECU-EN-IBS LV SOC And Voltage"]
        EFUSE["ECU-EN-EFUSE Zonal Channels"]
        BMS["ECU-PT-BMS HV Acceptance"]
    end
    PV -->|"PV voltage and current"| BUCK
    MPPT -->|"PWM duty"| BUCK
    BUCK --> BLOCK
    PROT -->|"overvoltage comparator and reverse blocking"| BLOCK
    BLOCK --> LV
    PROT -->|"optional gated HV trickle"| HV
    IBS -->|"lv_soc lv_voltage E2E"| PROT
    BMS -->|"hv_charge_acceptance E2E"| PROT
    PWR -->|"shed_level power_mode SOME IP"| DIAG
    DIAG -->|"enable and derate ceiling"| PROT
    EFUSE -->|"channel_status"| DIAG
```

### 1.6 Diagram 2 — Placement gates and PV-enable authority chain

```mermaid
flowchart TD
    A["G0 Variant Coding And Irradiance Available"] --> B["G2 ECU-EN-SOLAR PV String Plausibility"]
    B --> C["G4 ECU-EN-IBS LV SOC And Voltage Via E2E"]
    C --> D["G3 ECU-EN-PWR Power Mode And Shed Level"]
    D --> E{"Hardware Reverse Blocking And Overvoltage Cut Off Clear?"}
    E -->|"no"| Z["FAIL_SAFE PV Converter Gate Off And Reverse Block"]
    E -->|"yes"| F{"LV Battery Charge Acceptance Valid?"}
    F -->|"no"| Z
    F -->|"yes"| G["G2 MPPT Buck Boost Released To 12 V Bus"]
    G --> H{"Optional HV Trickle Gated On BMS And LV SoC Ceiling?"}
    H -->|"no"| I["LV Only Feed Continue"]
    H -->|"yes"| J["G5 Lockstep Runnable And MISRA C Guard"]
    J --> G
```

---
