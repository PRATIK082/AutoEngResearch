# ECU-EN-REGEN Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-EN-REGEN` is a **torque-arbiter function** (not a separate converter hardware ECU) resident on the `EDGE-LOCAL` vehicle-control compute (`ECU-PT-VCU`) with a dedicated safety partition. It computes the permitted regenerative braking torque from the minimum of traction-battery charge acceptance (`ECU-PT-BMS`), cell-temperature derate (`ECU-EN-BTHERM`), motor/inverter speed-torque capability (`ECU-PT-MCU`, `ECU-PT-EAXLE`) and vehicle-stability limits (`ECU-CH-ESC`, `ECU-CH-ABS`/`ECU-CH-EBCM`), then issues an E2E-protected CAN FD `regen_torque_req` and a friction-blend allocation to the service-brake authority.

UN R13-H (02 series of amendments, [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), accessed 2026-12-26) distinguishes **Category A** electric regenerative braking (not part of the service braking system, activated by accelerator release or neutral) from **Category B** (part of the service braking system, phased with friction braking). Paragraph 5.2.7 permits phasing only when regenerative torque variations are automatically compensated and braking acts on all wheels; paragraph 5.2.18 adds regenerative-specific requirements including immunity from magnetic/electric fields (5.2.18.4), and paragraph 5.2.22.2 governs brake-lamp generation by automatically commanded or regenerative braking above the specified deceleration threshold. Consequently, friction fill must cover any regenerative shortfall, and ABS/ESC intervention overrides regenerative torque with closed-loop friction handover ([UN R13-H 02 series](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), [UNECE R13-H Amendment 5](https://unece.org/sites/default/files/2025-03/R013Hr4am5e.pdf), accessed 2026-12-26).

The safe state is **zero regenerative torque plus immediate friction-brake compensation** within the allocated FTTI, with E2E loss, BMS envelope violation, ABS/ESC slip intervention or plausibility mismatch all routing to that state. Because `ECU-CH-ESC`/`ECU-CH-EBCM` own wheel-slip and brake-pressure modulation, the boundary between `ECU-EN-REGEN` and the brake supplier's ASIL-D safety case is a joint-responsibility calibration item (`G-D6-05` in [D6 web evidence §5](../web-evidence/06-energy-charging-thermal.md)).

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-REGEN` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** Torque-envelope clamping and zero-torque fallback must complete within FTTI < 20 ms *(illustrative)* without Ethernet or HPC availability. | Executed as a safety partition on `EDGE-LOCAL` / `ECU-PT-VCU` with E2E CAN FD to `ECU-PT-MCU` and `ECU-CH-ESC`. |
| `G2` | **No migration.** Regional ZCUs do not host the brake-torque arbiter or receive raw wheel-slip control. | `ECU-EN-BTHERM`, `ECU-EN-TSUP` supply advisory thermal ceilings only. |
| `G3` | **Advisory policy only.** `ECU-EN-TSUP` on `HPC-CENTRAL` publishes vehicle thermal priority; driver regenerative mode selection is a non-safety comfort setting. | Consumed as bounded ceiling over SOME/IP→signal translation; never a sole torque limit. |
| `G4` | **Shared independent supervision.** `ECU-CH-ESC`/`ECU-CH-EBCM` wheel-slip monitor and `ECU-PT-BMS` overcharge supervision can independently force regen to zero. | Independent friction takeover path; dual torque channel plausibility check. |
| `G5` | **Dedicated retention criterion.** Certified torque-split/blend algorithm retained on the VCU safety partition to avoid brake-supplier recertification *(assumption)*. | Versioned, CRC-protected calibration and A/B OTA staging. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `EDGE-LOCAL / ECU-PT-VCU`, gates `G1` + `G4` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `USER-52`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | Lockstep 32-bit automotive safety MCU with HSM and dual CAN FD controllers *(illustrative class)*; no separate converter hardware | Catalogue `AURIX TC3x`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) line 212 |
| Software stack | AUTOSAR CP: E2E (`REQ-EN-IF-002`), SecOC on safety PDUs, Dem/Dcm, WdgM, RTE/VFB; SOME/IP at G3 thermal policy boundary only | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6 |
| Braking regulatory scope | UN R13-H 02 series Category A/B electric regenerative braking, paras 5.2.6, 5.2.7, 5.2.18, 5.2.22.2 | Normative: [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), accessed 2026-12-26 |
| Torque / timing envelope | 10 ms *(illustrative)* torque update, FTTI < 20 ms *(illustrative)*, friction handover closed-loop *(assumption)*; WCET <= 400 us *(illustrative)* | D6 `REQ-EN-PER-002`, `REQ-EN-SAF-002`; [D6 web evidence §2.5](../web-evidence/06-energy-charging-thermal.md) |
| Power / thermal / EMC | 5–15 W shared VCU allocation, < 0.05 W parked *(illustrative / assumption)*; 12 V supply per ISO 16750-2; magnetic/electric field immunity per UN R13-H 5.2.18.4 and UN R10 | [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) §11; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26 |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy), `0x29` (Authentication), `0x2E`, `0x31`; E2E CRC + counter + timeout; SecOC MAC | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; Category B blended regeneration with one-pedal lift-off profile *(assumption)* | α blend schedule and BMS charge acceptance map; low-speed fade calibration *(illustrative)* |
| `VAR-PSUV-001` | Enabled; higher regenerative torque ceiling with trailer/tow derate *(assumption)* | Gross-combination-mass dependent torque map, hill-descent thermal derate |
| `VAR-CVAN-001` | Enabled; commercial-duty thermal and payload-dependent regen ceiling *(assumption)* | Reduced peak regen under high GVW and cold-soak battery conditions |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration forces zero regen torque (`REQ-EN-CFG-004`).

### 1.5 Diagram 1 — ECU context, torque and friction path

```mermaid
flowchart LR
    subgraph DRV["Driver And Vehicle Dynamics"]
        PED["Brake Pedal And Accelerator Demand"]
        WHL["Wheel Speed And Slip Sensors"]
    end
    subgraph G1["G1 EDGE-LOCAL ECU-PT-VCU Safety Partition"]
        ENV["SWC-EN-REGEN-ENV"]
        BLD["SWC-EN-REGEN-BLEND"]
        SAF["SWC-EN-REGEN-SAFE"]
    end
    subgraph G4["G4 Independent Supervision"]
        ESC["ECU-CH-ESC And ECU-CH-ABS"]
        EBCM["ECU-CH-EBCM Friction Brakes"]
        BMS["ECU-PT-BMS Charge Acceptance"]
        BTH["ECU-EN-BTHERM Cell Thermal"]
    end
    subgraph ACT["Propulsion And Energy Sink"]
        MCU["ECU-PT-MCU And ECU-PT-EAXLE"]
        PACK["Traction HV REESS"]
    end
    subgraph G3["G3 HPC-CENTRAL"]
        TSUP["ECU-EN-TSUP Thermal Arbiter"]
    end
    PED --> BLD
    WHL --> ESC
    ESC -->|"stability_slip_limit E2E"| SAF
    BMS -->|"bms_charge_limit_a cell_t_max E2E"| ENV
    BTH -->|"cell_temp_derate E2E"| ENV
    TSUP -->|"advisory_thermal_ceiling SOME IP"| ENV
    ENV -->|"regen_ceiling_nm"| BLD
    SAF -->|"dual torque plausibility gate"| BLD
    BLD -->|"regen_torque_req E2E SecOC"| MCU
    BLD -->|"brake_blend_alpha friction_torque_req"| EBCM
    MCU -->|"generated current"| PACK
    ESC -->|"ABS override regen_to_zero"| SAF
    SAF -->|"zero_torque_safe_state"| MCU
```

### 1.6 Diagram 2 — Placement gates and torque-authority chain

```mermaid
flowchart TD
    A["G0 Driver Deceleration Demand And Variant"] --> B["G4 ECU-CH-ESC ABS Slip And Stability Check"]
    B --> C["G4 ECU-PT-BMS Charge Acceptance And ECU-EN-BTHERM Derate"]
    C --> D["G3 ECU-EN-TSUP Advisory Thermal Ceiling"]
    D --> E["G1 ECU-EN-REGEN Min Envelope And Alpha Blend Arbiter"]
    E --> F{"Dual Torque Channel And E2E Plausible?"}
    F -->|"no"| Z["FAIL_SAFE Zero Regen Torque And Closed Loop Friction Fill"]
    F -->|"yes"| G["G1 E2E SecOC regen_torque_req To ECU-PT-MCU"]
    G --> H["G4 ESC And EBCM Friction Blend Cross-Check"]
    H --> I{"Slip Or Overcharge Or E2E Fault?"}
    I -->|"yes"| Z
    I -->|"no"| J["G5 Lockstep Runnable And MISRA C Guard"]
    J --> E
```

---
