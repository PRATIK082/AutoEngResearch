# ECU-EN-REGEN ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-regen.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md).

# ECU-EN-REGEN — Regenerative Braking ECU Deep V-Model Dossier

**Canonical ID:** `ECU-EN-REGEN` · **Canonical name:** `Regenerative Braking ECU` · **Catalogue entry:** `USER-52`  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `EDGE-LOCAL` / `ECU-PT-VCU` / gates `G1` + `G4`  
**Host:** `EDGE-LOCAL` (shared compute with `ECU-PT-VCU`) · **SoC class:** 32-bit lockstep safety MCU class *(illustrative, AURIX TC3x class per catalogue)* · **Stack:** AUTOSAR Classic Platform (CP), CAN FD, E2E, SecOC, UDS/DoIP · **Safety:** ASIL-D *(illustrative)* allocated safety-goal integrity  
**Input provenance:** `USER-52` (canonical entry), `DERIVED` (D6 domain decomposition), `WEB-A##` (UN R13-H / SAE blending evidence)  
**Date / access date:** 2026-12-26 · **Branch:** `research/complete-ecu-vcycle-and-architecture`

**Parent links:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 zonal architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

> **Calibration rule:** every ASIL, FTTI, cadence, torque, speed, SOC, temperature and threshold figure not quoted verbatim from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, brake-supplier safety case and UN R13-H type approval. ASIL is an attribute of a derived safety goal, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); catalogue `ASIL-D` denotes the highest allocated safety-goal integrity for the regen torque-envelope path.

---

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

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenario IDs in `../domains/06-energy-charging-thermal.md` and allocate to the SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | REGEN SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-REG-001` Category B blended service-brake stop | Brake pedal demand, SOC and cell temperature inside charge acceptance, stable tyre-road friction | `ECU-EN-REGEN`, `ECU-CH-ESC`, `ECU-CH-EBCM`, `ECU-PT-BMS`, `ECU-PT-MCU` | `ENV` -> `BLEND` -> `SAFE` | Torque split α with friction fill; total deceleration tracks demand per UN R13-H 5.2.7; `SCN-EN-REG-008`, `UC-EN-008` |
| `UC-REG-002` Category A lift-off / one-pedal regeneration | Accelerator released, no service-brake application, SOC headroom valid | `ECU-EN-REGEN`, `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-CH-ESC` | `ENV` -> `BLEND` -> `SAFE` | Regen activated by accelerator reduction only; brake-lamp logic per UN R13-H 5.2.22.2 *(deceleration threshold calibrated)* |
| `UC-REG-003` ABS/ESC intervention on low-mu or mu-split | Wheel slip or yaw-rate deviation detected | `ECU-CH-ESC`, `ECU-CH-EBCM`, `ECU-EN-REGEN`, `ECU-PT-MCU` | `SAFE` -> `BLEND` | Regen torque removed or reduced under ABS control; friction brakes maintain braking rate and stability; `REQ-EN-SAF-002` |
| `UC-REG-004` BMS charge-acceptance or thermal clamp | SOC near upper limit, cell temperature low/high, or fast-charge thermal conflict | `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-REGEN` | `ENV` -> `BLEND` -> `SAFE` | `regen_ceiling_nm` clamped to min(BMS, thermal, motor); friction covers shortfall; `SCN-EN-THM-010` |
| `UC-REG-005` E2E/SecOC loss or torque plausibility fault | CAN FD CRC/counter timeout, contradictory dual torque channel, or MCU torque feedback deviation | `ECU-EN-REGEN`, `ECU-PT-MCU`, `ECU-CH-EBCM`, `ECU-SY-SAFE` | `SAFE` -> `BLEND` | Zero regen within FTTI < 20 ms *(illustrative)*, friction takeover, DTC latched; `REQ-EN-IF-002` |
| `UC-REG-006` Authenticated calibration and OTA rollback | PARK, IG_OFF, HV contactors open, `0x29` Authentication unlocked | `ECU-EN-REGEN`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `SAFE` -> `ENV` | Signed A/B slot switch with rollback; invalid α map inhibits regen and defaults friction-only; `REQ-EN-SEC-004` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-REG-001..006`):

```mermaid
flowchart TD
    U1["UC-REG-001 Category B Blend"] --> BL["SWC-EN-REGEN-BLEND"]
    U2["UC-REG-002 Category A Lift Off"] --> BL
    U3["UC-REG-003 ABS ESC Override"] --> SAF["SWC-EN-REGEN-SAFE"]
    U4["UC-REG-004 BMS And Thermal Clamp"] --> ENV["SWC-EN-REGEN-ENV"]
    U5["UC-REG-005 E2E And Torque Fault"] --> SAF
    U6["UC-REG-006 OTA And Calibration"] --> SAF
    ENV -->|"regen_ceiling_nm"| BL
    SAF -->|"zero torque or plausibility gate"| BL
    BL --> MCU["ECU-PT-MCU"]
    BL --> EBCM["ECU-CH-EBCM Friction"]
    SAF --> DEM["Dem Dcm SecOC"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-REGEN` shall compute `regen_torque_req` bounded by `min(BMS_charge_acceptance, cell_temperature_derate, motor_speed_torque_limit, ESC_stability_limit)` and publish an E2E-protected CAN FD command to `ECU-PT-MCU` together with a friction-blend allocation to `ECU-CH-EBCM`. | Prevent cell overcharge and loss of braking stability during recuperation | ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) paras 5.2.7, 5.2.18 accessed 2026-12-26; `REQ-EN-FUN-003`, `REQ-EN-SAF-002` | `ATP-REG-SYS1`, `STP-REG-SYS2` HIL envelope sweep | `UC-REG-001`, `UC-REG-004` |
| `REQ-REG-FUN-002` | SYS.2 / SWE.1 | For Category B blending the arbiter shall automatically compensate variations in regenerative torque by varying the phasing relationship with friction braking such that total braking force remains related to driver demand and acts on all wheels; for Category A the regenerative function shall be activated only by reduction of acceleration demand or neutral position. | UN R13-H Category A/B compliance | ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) paras 5.2.7, 5.2.18.1.1 accessed 2026-12-26; `UC-EN-008` | `STP-REG-SYS2` brake-distribution HIL + vehicle dynamic test | `UC-REG-001`, `UC-REG-002` |
| `REQ-REG-FUN-003` | SYS.2 / SWE.1 | On ABS/ESC intervention the arbiter shall remove or reduce regenerative torque and command closed-loop friction fill so driver deceleration demand is maintained without wheel lock. | ABS override of regenerative torque | ASIL-D *(illustrative)* / P0 | [UNECE R13-H Amendment 5](https://unece.org/sites/default/files/2025-03/R013Hr4am5e.pdf), [TRL regenerative braking investigation](https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf) accessed 2026-12-26; `REQ-EN-SAF-002` | `STP-REG-SYS2` low-mu / mu-split HIL | `UC-REG-003` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-PER-001` | SYS.2 / HWE | Zero regenerative torque plus friction takeover shall complete within FTTI < 20 ms *(illustrative)* of E2E loss, BMS envelope violation or ABS/ESC override, with no Ethernet or HPC dependency. | G1 hard real-time braking safety loop | ASIL-D *(illustrative)* / P0 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) G1; `REQ-EN-PER-001`, `REQ-EN-SAF-002` | `STP-REG-SYS2` HIL fault-injection timing | `UC-REG-003`, `UC-REG-005` |
| `REQ-REG-PER-002` | SWE.1 / SWE.2 | Envelope and blend runnables shall execute at 10 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the VCU safety core; E2E timeout supervision *(illustrative 50 ms)* shall trigger zero-torque fallback. | Deterministic torque envelope control | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002` | `ITP-REG-SWE2` scheduling trace + WCET | `UC-REG-001`, `UC-REG-005` |
| `REQ-REG-PER-003` | SYS.2 / SWE.1 | Regenerative braking operation shall not be adversely affected by magnetic or electric fields, and brake-lamp activation by regenerative deceleration shall follow the applicable UN R13-H deceleration bands *(calibrated to current text)*. | UN R13-H 5.2.18.4 and 5.2.22.2 | ASIL-B *(illustrative)* / P1 | [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), [UNECE R13-H Amendment 4](https://unece.org/sites/default/files/2023-05/R013hr4am4e.pdf) accessed 2026-12-26 | `STP-REG-HWE` field immunity + lamp logic test | `UC-REG-002` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended regenerative torque causing cell overcharge or vehicle instability; safe state = zero regenerative torque with friction-brake compensation and driver warning on persistent loss. | HARA: overcharge, thermal runaway precursor, loss of stability | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) accessed 2026-12-26; `HAZ-EN-001`, `REQ-EN-SAF-002` | `ATP-REG-SYS1`, `STP-REG-SYS2`, `UTP-REG-SWE4` | `UC-REG-003`, `UC-REG-004` |
| `REQ-REG-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`regen_torque_req`, `bms_charge_limit`, `cell_t_max`, `stability_slip_limit`, `brake_blend`, `motor_torque_actual`) shall carry E2E CRC + sequence counter with timeout supervision and default to zero regen with friction fill on E2E loss. | Detect corrupted, stale or replayed torque commands | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-002` | `ITP-REG-SWE2` E2E corruption injection | `UC-REG-005` |
| `REQ-REG-SAF-003` | SWE.1 / SWE.3 | Regenerative torque command shall use dual-channel plausibility against `ECU-PT-MCU` torque feedback and an independent brake-supplier torque ceiling; mismatch latches zero-regime safe state. | Independent monitor and FFI with brake/propulsion safety cases | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `MOD-EN-REG-ENV` | `UTP-REG-SWE3`, `UTP-REG-SWE4` fault injection | `UC-REG-005` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-SEC-001` | SYS.2 / SWE.1 | Safety-relevant torque and blend CAN FD PDUs shall be SecOC-authenticated with freshness counters; spoofed `bms_charge_limit` or `stability_slip_limit` frames shall be discarded with zero-regime fallback on repeated loss. | Protect command integrity against torque manipulation | SEC / ASIL-D *(illustrative)* / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-REG-SWE2` SecOC fuzzing | `UC-REG-005` |
| `REQ-REG-SEC-002` | SYS.2 / SWE.2 | Diagnostic privilege elevation for regen map rewrite shall use UDS `0x29` Authentication with HSM-backed challenge-response (distinct from legacy `0x27` SecurityAccess); OTA updates shall be A/B staged with signature verification and rollback per UN R156 01 series. | Diagnostic privilege boundary and safe update | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `ITP-REG-SWE2` `0x29` + OTA fault injection | `UC-REG-006` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-DIA-001` | SWE.1 / SWE.3 | The arbiter shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (vehicle speed, demanded deceleration, α blend, regen torque, BMS charge limit, slip flag) and debounce/fault-counter status. | Field diagnosability and brake-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-REG-SWE2` UDS `0x19` bench | `UC-REG-003`, `UC-REG-005` |
| `REQ-REG-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`regen_torque_req`, `brake_blend_alpha`, `bms_charge_limit`, `motor_torque_actual`) and `0x31` RoutineControl for blend plausibility self-test, gated by `0x29` Authentication and standstill/contactors-open precondition (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe torque release | QM / P2 | `REQ-EN-DIA-002` | `ITP-REG-SWE2` DID/RID conformance | `UC-REG-006` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall enable `ECU-EN-REGEN` with variant-specific α blend schedule, GVW-dependent torque ceiling and low-speed fade map *(assumption)*. | Vehicle-line brake and battery differentiation | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001..003` | `ATP-REG-DOM` variant matrix | `UC-REG-001` |
| `REQ-REG-CFG-002` | SWE.1 / SWE.2 | Variant coding and α blend maps shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall force zero regen torque and friction-only braking. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-D *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-REG-SWE3` config corruption injection | `UC-REG-006` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-IF-001` | SYS.2 / SWE.2 | CAN FD safety signals `regen_torque_req`, `brake_blend`, `bms_charge_limit`, `cell_t_max`, `stability_slip_limit`, `motor_torque_actual` shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 10–50 ms cycle)* and SecOC MAC on safety-relevant PDUs. | Detect corrupted or stale bus data across brake and propulsion domains | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002` | `ITP-REG-SWE2` bus fault injection | `UC-REG-001`, `UC-REG-005` |
| `REQ-REG-IF-002` | SYS.2 / SWE.2 | `ECU-EN-TSUP` advisory thermal ceilings shall cross the G3→G1 boundary via SOME/IP-to-signal translation with range and freshness checks; the G1 arbiter shall retain a local fallback ceiling if G3 supervision is lost. | Zonal-to-HPC middleware interoperability and FFI | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`, `REQ-EN-FUN-003` | `ITP-REG-SWE2` translator conformance + G3 loss test | `UC-REG-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-REG-ENV-001` | HWE / SYS.2 | Regenerative braking function shall satisfy UN R10 emission/immunity limits and UN R13-H 5.2.18.4 immunity to magnetic and electric fields so braking performance is not adversely affected. | Type-approval EMC and braking regulation | QM / ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-REG-HWE` EMC chamber + field immunity | `UC-REG-003` |
| `REQ-REG-ENV-002` | HWE | 12 V VCU supply shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without loss of the zero-torque / friction-fill path or `PWR-LV-CRITICAL`. | Automotive transient robustness | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-REG-HWE` transient pulse bench | `UC-REG-005` |
| `REQ-REG-ENV-003` | HWE / SYS.2 | VCU hardware shall meet ISO 16750-4 climatic loads for its mounting zone *(assumption)* and derive torque derate from cell and inverter temperatures with coolant plausibility from `ECU-EN-COOLP`. | Thermal derate and environmental qualification | ASIL-B *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-REG-HWE` thermal chamber + `STP-REG-SYS2` HIL | `UC-REG-004` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001`, `MOD-EN-REG-ENV` and `MOD-EN-002` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-REG-DOM-001`, `HAZ-EN-001` | Vehicle regen policy, UN R13-H 02 series Category A/B envelope, variant applicability `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-REG-DOM-001` | Vehicle acceptance on brake distribution, ABS override, brake lamp and energy recovery | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 / `**Status**: Approved` |
| `SYS.1` | `REQ-REG-SYS1-001` | Customer-visible `UC-REG-001..006`, Safety Goal (overcharge / instability), FTTI < 20 ms *(illustrative)* | `ATP-REG-SYS1-001` | Vehicle HARA/SOTIF acceptance, safety-goal verification, driver warning | `REQ-EN-SYS1-001`, `REQ-REG-SAF-001` | G1 / `**Status**: Approved` |
| `SYS.2` | `SYS-REG-SYS2-001`, `HAZ-EN-002` | G1/G4 shared VCU partition, TSR, brake-supplier FFI, E2E + SecOC, dual torque channel | `STP-REG-SYS2-001` | HIL: envelope sweep, low-mu/mu-split ABS override, E2E loss, G3 ceiling loss, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-REG-PER-001` | G2 / `**Status**: Approved` |
| `HWE` | `ARCH-REG-HW-001` | Lockstep VCU compute, dual CAN FD transceivers, ISO 16750-2/-4 and UN R10 / UN R13-H field immunity margins | `STP-REG-HW-001` | Electrical bench, EMC chamber, transient pulses, climatic chamber | `ARCH-EN-HW-001`, `REQ-REG-ENV-001..003` | G3 / `**Status**: Approved` |
| `SWE.1` | `REQ-REG-SWE1-001` | SSR for torque envelope, α blend, ABS override, E2E/SecOC, plausibility, Dem, config CRC | `STP-REG-SWE1-001` | SIL requirement verification with injected BMS/ESC/ADC faults | `REQ-EN-SWE1-001`, `REQ-REG-FUN-001..003` | G3 / `**Status**: Approved` |
| `SWE.2` | `ARCH-REG-SW-001` | AUTOSAR CP layering, 3 SWCs, RTE/VFB ports, runnable scheduling, G3 thermal translator | `ITP-REG-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, brake/ESC simulator | `ARCH-EN-SW-001`, `REQ-REG-IF-001..002` | G3 / `**Status**: Approved` |
| `SWE.3` | `MOD-REG-SWC-001` | Per-SWC runnable and state-machine contracts, α schedule, fade and zero-torque branch (Section 5) | `UTP-REG-SWE3-001` | Module unit tests: boundary SOC/torque/speed, injected E2E CRC corruption, stubbed Dem | `MOD-EN-001`, `MOD-EN-REG-ENV` | G4 / `**Status**: Approved` |
| `SWE.4` | `MOD-REG-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, bounded loops, explicit init, saturated arithmetic | `UTP-REG-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET | `MOD-EN-002`, `REQ-REG-SAF-003` | G5 / `**Status**: Approved` |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-REG-DOM-001 ATP-REG-DOM-001"] --> S1["REQ-REG-SYS1-001 ATP-REG-SYS1-001"]
    S1 --> S2["SYS-REG-SYS2-001 STP-REG-SYS2-001"]
    S2 --> HW["ARCH-REG-HW-001 STP-REG-HW-001"]
    S2 --> SW1["REQ-REG-SWE1-001 STP-REG-SWE1-001"]
    SW1 --> SW2["ARCH-REG-SW-001 ITP-REG-SWE2-001"]
    SW2 --> SW3["MOD-REG-SWC-001 UTP-REG-SWE3-001"]
    SW3 --> SW4["MOD-REG-CODE-001 UTP-REG-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-REG-DOM-001` -> `REQ-REG-SYS1-001` -> `SYS-REG-SYS2-001` -> `REQ-REG-SWE1-001` -> `ARCH-REG-SW-001` -> `MOD-REG-SWC-001` -> `MOD-REG-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-REGEN` slice | **Status**: Approved |
| `ATP-REG-DOM-001` <-> `REQ-REG-DOM-001`; `ATP-REG-SYS1-001` <-> `REQ-REG-SYS1-001`; `STP-REG-SYS2-001` <-> `SYS-REG-SYS2-001`; `STP-REG-HW-001` <-> `ARCH-REG-HW-001`; `STP-REG-SWE1-001` <-> `REQ-REG-SWE1-001`; `ITP-REG-SWE2-001` <-> `ARCH-REG-SW-001`; `UTP-REG-SWE3-001` <-> `MOD-REG-SWC-001`; `UTP-REG-SWE4-001` <-> `MOD-REG-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-EN-002` (TSR) -> `REQ-REG-SAF-001..003` (SSR) -> `SWC-EN-REGEN-SAFE` mechanisms -> defensive guards | Safety case D6 + brake-supplier FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `**Implements**:` directives and paired gate status

| Development artefact | `**Implements**:` directive | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-REG-DOM-001` / `HAZ-EN-001` | `**Implements**: REQ-EN-CFG-001..003`, `UC-EN-008`, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-REG-DOM-001` | `**Status**: Approved` |
| `REQ-REG-SYS1-001` | `**Implements**: REQ-EN-FUN-003`, `REQ-EN-SAF-002`, `UC-REG-001..006` | `ATP-REG-SYS1-001` | `**Status**: Approved` |
| `SYS-REG-SYS2-001` / `HAZ-EN-002` | `**Implements**: REQ-EN-PER-001..002`, `REQ-EN-SAF-002`, `REQ-EN-IF-002`, `REQ-EN-ENV-001` | `STP-REG-SYS2-001` | `**Status**: Approved` |
| `ARCH-REG-HW-001` | `**Implements**: REQ-EN-ENV-002..004`, `REQ-REG-ENV-001..003` | `STP-REG-HW-001` | `**Status**: Approved` |
| `REQ-REG-SWE1-001` | `**Implements**: REQ-EN-DIA-001..002`, `REQ-EN-SEC-003`, `REQ-EN-CFG-004` | `STP-REG-SWE1-001` | `**Status**: Approved` |
| `ARCH-REG-SW-001` | `**Implements**: REQ-EN-IF-002..003`, `REQ-EN-SEC-002`, `REQ-EN-SEC-004` | `ITP-REG-SWE2-001` | `**Status**: Approved` |
| `MOD-REG-SWC-001` | `**Implements**: MOD-EN-REG-ENV`, `MOD-EN-001` | `UTP-REG-SWE3-001` | `**Status**: Approved` |
| `MOD-REG-CODE-001` | `**Implements**: MOD-EN-002` defensive C guards | `UTP-REG-SWE4-001` | `**Status**: Approved` |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The regen arbiter is partitioned into three AUTOSAR CP SWCs on the VCU safety partition. `SWC-EN-REGEN-ENV` computes the physical charge-acceptance and thermal ceiling. `SWC-EN-REGEN-BLEND` splits demanded deceleration into regenerative and friction shares (α) with low-speed fade and handover compensation. `SWC-EN-REGEN-SAFE` owns E2E/SecOC supervision, dual-channel plausibility, zero-torque fail-safe, Dem reporting and authenticated calibration.

**Diagram 5 — End-to-end blended stop with ABS override** (traces `UC-REG-001`, `UC-REG-003`, `REQ-EN-SAF-002`):

```mermaid
sequenceDiagram
    participant DRV as "Driver Brake Demand"
    participant ESC as "ECU-CH-ESC"
    participant BMS as "ECU-PT-BMS"
    participant ENV as "SWC-EN-REGEN-ENV"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant SAF as "SWC-EN-REGEN-SAFE"
    participant MCU as "ECU-PT-MCU"
    participant EBCM as "ECU-CH-EBCM"
    participant DIA as "Dem"
    DRV->>BL: "Brake pedal demand and deceleration target"
    BMS->>ENV: "bms_charge_limit and cell_t_max E2E SecOC"
    ENV->>BL: "regen_ceiling_nm"
    ESC->>SAF: "stability_slip_limit E2E"
    SAF->>BL: "Plausibility gate passed"
    BL->>MCU: "regen_torque_req E2E SecOC"
    BL->>EBCM: "brake_blend_alpha and friction_torque_req"
    Note over ESC,SAF: "Fault injection: wheel slip above ABS threshold"
    ESC->>SAF: "ABS override and regen_to_zero"
    SAF->>MCU: "Zero regen torque within FTTI illustrative"
    SAF->>EBCM: "Closed loop friction fill"
    SAF->>DIA: "Latch regen override DTC with freeze frame"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-REG-FUN-001`, `REQ-REG-SAF-001`):

```mermaid
stateDiagram-v2
    state "INACTIVE Zero Regen" as INACT
    state "CAT_A Lift Off Regen" as CATA
    state "CAT_B Blended Service Brake" as CATB
    state "FADE Low Speed Or Torque Limit" as FADE
    state "DERATE BMS Or Thermal Clamp" as DER
    state "ABS_OVERRIDE Friction Only" as ABS
    state "FAULT_SAFE Zero Regen" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> INACT
    INACT --> CATA : "Accelerator release and SOC headroom valid"
    INACT --> CATB : "Service brake demand and E2E valid"
    CATB --> DER : "BMS or cell temperature ceiling reduced"
    CATA --> DER : "Charge acceptance reduced"
    DER --> CATB : "Ceiling recovered and friction compensated"
    CATB --> FADE : "Speed below fade threshold illustrative"
    FADE --> INACT : "Standstill reached"
    CATA --> INACT : "Accelerator reapplied"
    CATB --> ABS : "ABS or ESC slip intervention"
    CATA --> ABS : "ABS or ESC slip intervention"
    ABS --> CATB : "Slip cleared and friction handover stable"
    CATB --> FLT : "E2E loss or torque plausibility fault"
    CATA --> FLT : "BMS overcharge envelope violation"
    DER --> FLT : "Config CRC invalid or thermal cut-off"
    FLT --> DIAG : "Standstill and UDS 0x29 unlocked"
    DIAG --> INACT : "Fault cleared and service reset"
    FLT --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-REGEN-ENV` — Battery Charge Acceptance and Thermal Envelope

**Responsibility:** Computes the allowable regenerative torque ceiling from BMS charge acceptance, cell-temperature derate, SOC headroom, motor speed-torque capability and advisory `ECU-EN-TSUP` thermal limit with local G1 fallback. Implements `REQ-REG-FUN-001`, `REQ-REG-FUN-003`, `REQ-REG-PER-002`, `REQ-REG-SAF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["E2E Protected Inputs"]
        BMS["ECU-PT-BMS Charge Limit And SOC"]
        BTH["ECU-EN-BTHERM Cell Temp"]
        MCU["ECU-PT-MCU Speed And Torque Capability"]
        TSUP["ECU-EN-TSUP Advisory Ceiling"]
    end
    subgraph SWC["SWC-EN-REGEN-ENV"]
        E2E["E2E And SecOC Check"]
        SOC["SOC Headroom Evaluator"]
        THERM["Cell And Inverter Derate"]
        SPEED["Motor Speed Torque Map"]
        MIN["Single Authority Min Envelope"]
        FB["Local Fallback Ceiling"]
    end
    BMS --> E2E
    BTH --> E2E
    MCU --> E2E
    TSUP --> FB
    E2E --> SOC
    E2E --> THERM
    E2E --> SPEED
    SOC --> MIN
    THERM --> MIN
    SPEED --> MIN
    FB --> MIN
    MIN --> OUT["RTE Port To SWC-EN-REGEN-BLEND"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive BMS cell SOC temperature and motor speed"] --> B{"E2E CRC counter and freshness valid?"}
    B -->|"no"| Z["FAIL_SAFE regen_ceiling_nm zero and request SAFE"]
    B -->|"yes"| C{"Cell temperature and SOC within charge acceptance?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute SOC and temperature derate factor"]
    D --> E{"Motor speed and inverter capability valid?"}
    E -->|"no"| Z
    E -->|"yes"| F["Compute min of BMS thermal motor and fallback ceilings"]
    F --> G{"Ceiling continuous and rate plausible?"}
    G -->|"no"| Z
    G -->|"yes"| H["Publish regen_ceiling_nm to BLEND"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant BMS as "ECU-PT-BMS"
    participant BTH as "ECU-EN-BTHERM"
    participant TSUP as "ECU-EN-TSUP"
    participant E2E as "Envelope E2E Check"
    participant MIN as "Min Envelope Arbiter"
    participant BL as "SWC-EN-REGEN-BLEND"
    BMS->>E2E: "bms_charge_limit and soc E2E SecOC"
    BTH->>E2E: "cell_t_max and cell_t_min E2E"
    TSUP->>MIN: "advisory thermal ceiling SOME IP"
    E2E->>MIN: "validated charge acceptance"
    MIN->>MIN: "Clamp min BMS thermal motor fallback"
    MIN->>BL: "regen_ceiling_nm"
    alt "E2E loss or cell overcharge risk"
        E2E->>BL: "regen_ceiling_nm zero"
        E2E->>MIN: "Request SAFE zero torque and friction fill"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "UNSUPERVISED No Valid Envelope" as UNS
    state "FULL_CHARGE_ACCEPTANCE" as FULL
    state "SOC_CLAMPED" as SOC
    state "THERMAL_DERATED" as THM
    state "FALLBACK_LOCAL_CEILING" as FB
    state "ENVELOPE_FAULT" as ERR
    [*] --> UNS
    UNS --> FULL : "BMS and thermal E2E valid"
    FULL --> SOC : "SOC headroom below calibrated threshold"
    FULL --> THM : "Cell or inverter temperature derate"
    SOC --> FULL : "Headroom recovered"
    THM --> FULL : "Temperature recovered"
    FULL --> FB : "G3 TSUP lost and local ceiling active"
    FB --> FULL : "G3 TSUP restored and plausible"
    UNS --> ERR : "E2E timeout"
    FULL --> ERR : "Charge acceptance collapses"
    SOC --> ERR : "SOC at upper limit"
    THM --> ERR : "Overtemperature cut-off"
    ERR --> UNS : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `bms_charge_limit_a`, `soc_pct`, `cell_t_max`, `cell_t_min`, `motor_torque_cap_nm`, `vehicle_speed` | A / % / degC / Nm / km/h | E2E CRC + counter, SecOC | `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-PT-MCU` |
| Input | `advisory_thermal_ceiling` | Nm | SOME/IP→signal translation + range/freshness | `ECU-EN-TSUP` via G3 |
| Output | `regen_ceiling_nm`, `env_valid` | Nm / bool | Local RTE + rate limiter | `SWC-EN-REGEN-BLEND` |
| Output | `envelope_fault_event` | uint16 enum | Dem event with freeze frame | `SWC-EN-REGEN-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ChargeAcceptanceRunnable` | 10 ms *(illustrative)*, P1 | <= 200 us *(illustrative)* | Fixed-point interpolated maps |
| `ThermalDerateRunnable` | 20 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Bounded lookup tables |

| Calibration item | Value | Status |
|---|---|---|
| `C_REGEN_TASK_MS` / `C_REGEN_WCET_US` | 10 ms / <= 400 us *(illustrative)* | `REQ-REG-PER-002` |
| `C_SOC_HEADROOM_PCT` | *(illustrative, cell-chemistry dependent)* | OEM BMS calibration |
| `C_CELL_T_DERATE_WINDOW_C` | *(illustrative, cell-chemistry dependent)* | OEM BMS calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| BMS charge limit E2E loss or stale | E2E CRC/counter/timeout | `regen_ceiling_nm = 0`, friction fill | `U1011` BMS envelope signal lost *(illustrative)*; `0x19`, DID `0xF1D1` *(illustrative)* |
| Cell temperature outside charge window | Range + dual-sensor plausibility | Zero regen with friction fill | `U1012` Cell temperature derate fault *(illustrative)*; `0x22` DID `0xF1D2` *(illustrative)* |
| G3 thermal ceiling stale or out of range | Freshness + range check | Local fallback ceiling, flag advisory loss | `U1013` Thermal advisory lost *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-REGEN-BLEND` — Category A/B Torque Split and Friction Handover

**Responsibility:** Converts driver deceleration demand and `regen_ceiling_nm` into a Category A or Category B regen torque request (`regen_torque_req`) and friction-blend allocation (`brake_blend_alpha`, `friction_torque_req`), including low-speed fade, handover rate limiting and ABS/ESC override response. Implements `REQ-REG-FUN-001..003`, `REQ-REG-SAF-001`, `REQ-REG-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["Demands And Limits"]
        PED["Pedal And Lift Off Demand"]
        ENV["SWC-EN-REGEN-ENV Ceiling"]
        ESC["ECU-CH-ESC Stability Limit"]
    end
    subgraph SWC["SWC-EN-REGEN-BLEND"]
        CAT["Category A B Selector"]
        ALPHA["Alpha Blend Schedule"]
        FADE["Low Speed And Handover Fade"]
        RATE["Torque Rate Limiter"]
        FILL["Friction Fill Calculator"]
    end
    PED --> CAT
    CAT --> ALPHA
    ENV --> ALPHA
    ESC --> FADE
    ALPHA --> FADE
    FADE --> RATE
    FADE --> FILL
    RATE -->|"regen_torque_req E2E SecOC"| MCU["ECU-PT-MCU"]
    FILL -->|"brake_blend_alpha friction_torque_req"| EBCM["ECU-CH-EBCM"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Compute demanded deceleration and regen ceiling"] --> B{"Category B service brake or Category A lift off?"}
    B -->|"Category A"| C{"Accelerator released or neutral and no service brake?"}
    C -->|"no"| Z["FAIL_SAFE regen zero and friction covers demand"]
    B -->|"Category B"| D["Compute alpha from speed SOC and demand map"]
    C -->|"yes"| D
    D --> E{"ABS or ESC override active?"}
    E -->|"yes"| Z
    E -->|"no"| F["Clamp regen to min alpha demand ceiling and motor speed"]
    F --> G{"Low speed fade or rapid handover?"}
    G -->|"yes"| H["Apply fade and closed loop friction compensation"]
    G -->|"no"| I["Apply torque rate limit"]
    H --> J["Publish regen_torque_req and friction_torque_req"]
    I --> J
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant DRV as "Driver Input"
    participant ENV as "SWC-EN-REGEN-ENV"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant ESC as "ECU-CH-ESC"
    participant MCU as "ECU-PT-MCU"
    participant EBCM as "ECU-CH-EBCM"
    DRV->>BL: "Brake pedal demand or lift off"
    ENV->>BL: "regen_ceiling_nm"
    BL->>BL: "Compute alpha and friction fill"
    BL->>MCU: "regen_torque_req E2E SecOC"
    BL->>EBCM: "brake_blend_alpha and friction_torque_req"
    MCU-->>BL: "motor_torque_actual feedback"
    Note over ESC,BL: "Fault injection: regen torque loss during blend"
    ESC->>BL: "Deceleration error and ABS override"
    BL->>EBCM: "Increased friction_torque_req closed loop"
    BL->>MCU: "regen_torque_req zero"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Demand" as ID
    state "CAT_A_COAST Lift Off" as CA
    state "CAT_B_BLEND Active" as CB
    state "HANDOVER_FADE Speed Or Loss" as HO
    state "ABS_FRICTION_ONLY" as AF
    state "BLEND_FAULT" as ERR
    [*] --> ID
    ID --> CA : "Lift off and SOC headroom"
    ID --> CB : "Service brake demand"
    CB --> HO : "Low speed or regen ceiling drop"
    CA --> HO : "Ceiling drop or low speed"
    HO --> CB : "Fade complete and ceiling stable"
    HO --> AF : "ABS or ESC override"
    AF --> CB : "Slip cleared and friction stable"
    CA --> ERR : "E2E loss or torque mismatch"
    CB --> ERR : "E2E loss or torque mismatch"
    HO --> ERR : "Friction fill unavailable"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `brake_demand`, `accel_released`, `regen_ceiling_nm`, `stability_slip_limit`, `vehicle_speed`, `motor_torque_actual` | Nm / bool / Nm / enum / km/h / Nm | E2E + plausibility | Driver interface, `ENV`, `ESC`, `MCU` |
| Output | `regen_torque_req`, `brake_blend_alpha`, `friction_torque_req`, `brake_lamp_req` | Nm / ratio / Nm / bool | E2E CRC + SecOC on regen PDU; rate limiter | `ECU-PT-MCU`, `ECU-CH-EBCM`, body lamp function |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `BlendComputeRunnable` | 10 ms *(illustrative)*, P1 | <= 250 us *(illustrative)* | Saturated arithmetic, bounded α table |
| `HandoverMonitorRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Closed-loop deceleration error check |

| Calibration item | Value | Status |
|---|---|---|
| `C_BLEND_ALPHA_MAP` | *(illustrative, OEM brake calibration)* | Must satisfy UN R13-H 5.2.7 all-wheel distribution |
| `C_LOW_SPEED_FADE_KMH` | *(illustrative, motor/loss dependent)* | Calibrate on dynamometer |
| `C_HANDOVER_RATE_NM_PER_MS` | *(illustrative)* | Friction fill timing per [TRL regenerative braking investigation](https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Regen torque unavailable or motor feedback mismatch | Dual torque channel comparison | Zero regen + closed-loop friction fill | `U2011` Regen torque plausibility *(illustrative)*; `0x19`, DID `0xF1D3` *(illustrative)* |
| ABS/ESC override during blend | ESC override flag + slip flag | Immediate regen removal, friction takeover | `U2012` ABS regen override *(illustrative)* |
| Friction fill shortfall | Demanded vs delivered deceleration error | Driver warning + brake-assist escalation | `U2013` Brake blend shortfall *(illustrative)*; `0x31` self-test |

### 5.4 SWC-3: `SWC-EN-REGEN-SAFE` — E2E/SecOC, Plausibility, Diagnostics and OTA

**Responsibility:** Supervises E2E/SecOC on regen and stability PDUs, dual-channel torque plausibility, fail-safe zero-torque arbitration, Dem freeze-frame reporting, `0x29` Authentication boundary and authenticated A/B OTA rollback. Implements `REQ-REG-SAF-002..003`, `REQ-REG-SEC-001..002`, `REQ-REG-DIA-001..002`, `REQ-REG-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph BUS["CAN FD And Diagnostic Boundary"]
        CAN["Safety Relevant CAN FD PDUs"]
        TST["DoIP Tester And HSM"]
        BOOT["ECU-SY-BOOT"]
    end
    subgraph SWC["SWC-EN-REGEN-SAFE"]
        E2EV["E2E And SecOC Verifier"]
        DUAL["Dual Torque Channel Check"]
        ZERO["Zero Torque Fail Safe Arbiter"]
        DEM["Dem And Freeze Frame"]
        AUTH["UDS 0x29 Authentication"]
        CFG["Config CRC And OTA Staging"]
    end
    CAN --> E2EV
    E2EV --> DUAL
    DUAL --> ZERO
    ZERO -->|"zero_torque_req"| MCU["ECU-PT-MCU"]
    ZERO -->|"friction_fill_req"| EBCM["ECU-CH-EBCM"]
    E2EV --> DEM
    TST --> AUTH
    AUTH --> CFG
    CFG --> BOOT
    CFG -->|"config_valid"| ZERO
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Supervise safety PDUs and torque channels"] --> B{"E2E CRC counter and SecOC MAC valid?"}
    B -->|"no"| Z["FAIL_SAFE Zero regen torque and friction fill"]
    B -->|"yes"| C{"Dual torque channels agree within calibrated tolerance?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Dem freeze frame and security event captured?"}
    E -->|"no"| F["Log event without blocking safety path"]
    E -->|"yes"| G["Allow blended regen command"]
    F --> G
    Z --> DEM["Latch DTC and driver warning"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant CAN as "CAN FD Bus"
    participant SAF as "SWC-EN-REGEN-SAFE"
    participant BL as "SWC-EN-REGEN-BLEND"
    participant TST as "DoIP Tester"
    participant HSM as "ECU-SY-HSM"
    participant DEM as "Dem"
    CAN->>SAF: "regen_torque_req and motor_torque_actual E2E SecOC"
    SAF->>SAF: "Verify CRC counter MAC and dual channel"
    alt "E2E or SecOC fault"
        SAF->>BL: "Zero regen gate"
        SAF->>DEM: "Latch U3011 with freeze frame"
    else "Valid"
        SAF->>BL: "Plausibility gate passed"
    end
    TST->>SAF: "0x2E regen map write request"
    SAF->>HSM: "UDS 0x29 challenge response"
    HSM-->>SAF: "Authentication verified"
    SAF->>SAF: "CRC and monotonic version check"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Active" as MON
    state "FAULT_PENDING Debounce" as PEN
    state "ZERO_REGEN_SAFE" as ZERO
    state "SERVICE_AUTH 0x29" as AUTH
    state "OTA_STAGED A B" as OTA
    state "SERVICE UDS Session" as SRV
    [*] --> MON
    MON --> PEN : "E2E or plausibility anomaly"
    PEN --> MON : "Anomaly cleared before debounce"
    PEN --> ZERO : "Debounce expired"
    ZERO --> SRV : "Standstill and UDS 0x29 unlocked"
    SRV --> MON : "Fault cleared and service reset"
    ZERO --> MON : "Fault cleared and service reset"
    MON --> AUTH : "0x29 Authentication requested"
    AUTH --> OTA : "Signed A B image staged"
    OTA --> MON : "Rollback or verified slot switch"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `regen_torque_req`, `motor_torque_actual`, `bms_charge_limit`, `stability_slip_limit` | Nm / A / enum | E2E CRC + counter + SecOC MAC | CAN FD safety PDUs |
| Input | `uds_request`, `config_item`, `ota_image` | UDS PDU / CRC struct / signed blob | `0x29` Authentication + HSM signature | Tester / `ECU-SY-BOOT` |
| Output | `zero_torque_gate`, `friction_fill_req` | bool / bool | Independent from BLEND path | `SWC-EN-REGEN-BLEND`, `ECU-CH-EBCM` |
| Output | `regen_fault_event`, `security_event` | uint16 enum + freeze frame | Dem event, no secrets | `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `SafetySupervisorRunnable` | 5 ms *(illustrative)*, highest priority | <= 180 us *(illustrative)* | No blocking HSM or diagnostic call |
| `DemReportRunnable` | 100 ms *(illustrative)*, P3 | <= 150 us *(illustrative)* | Fixed-size freeze-frame buffer |

| Calibration item | Value | Status |
|---|---|---|
| `C_E2E_TIMEOUT_MS` | 50 *(illustrative)* | `REQ-REG-SAF-002` |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC/counter or SecOC MAC fault | E2E + SecOC verification | Zero regen + friction fill | `U3011` Regen safety PDU fault *(illustrative)*; `0x19` |
| Dual torque channel mismatch | Independent torque comparison | Zero regen + friction fill | `U3012` Torque plausibility fault *(illustrative)*; `0x31` self-test |
| Config CRC / version invalid | CRC32 + monotonic counter | Friction-only braking | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: saturating bounded envelope clamp */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    uint16_t bms_limit_nm;
    uint16_t thermal_ceiling_nm;
    uint16_t motor_ceiling_nm;
    uint16_t stability_ceiling_nm;
    bool     e2e_valid;
    bool     abs_override;
} RegenEnvelopeType;

/* Safe state: returns 0 Nm whenever supervision is invalid or ABS overrides. */
uint16_t Regen_ClampTorque(const RegenEnvelopeType *env)
{
    uint16_t ceiling = 0U;

    if ((env != NULL) && env->e2e_valid && (!env->abs_override)) {
        ceiling = env->bms_limit_nm;
        if (env->thermal_ceiling_nm < ceiling) {
            ceiling = env->thermal_ceiling_nm;
        }
        if (env->motor_ceiling_nm < ceiling) {
            ceiling = env->motor_ceiling_nm;
        }
        if (env->stability_ceiling_nm < ceiling) {
            ceiling = env->stability_ceiling_nm;
        }
    }
    return ceiling;
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..002`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `ENV` | BMS envelope E2E loss or stale | Zero regen + friction fill | `0x19`, DID `0xF1D1` |
| `U1012` | `ENV` | Cell temperature outside charge window | Zero regen + friction fill | `0x19`, `0x22` DID `0xF1D2` |
| `U1013` | `ENV` | G3 thermal advisory lost | Local fallback ceiling | `0x19` |
| `U2011` | `BLEND` | Regen torque plausibility or feedback mismatch | Zero regen + closed-loop friction fill | `0x19`, DID `0xF1D3` |
| `U2012` | `BLEND` | ABS/ESC regen override active | Friction-only braking | `0x19` with freeze frame |
| `U2013` | `BLEND` | Friction fill shortfall | Driver warning + brake assist | `0x19`, `0x31` blend self-test |
| `U3011` | `SAFE` | E2E CRC/counter or SecOC MAC fault | Zero regen within FTTI *(illustrative)* | `0x19` |
| `U3012` | `SAFE` | Dual torque channel mismatch | Zero regen + friction fill | `0x31` plausibility self-test |
| `U4011` | `SAFE` | Variant coding / α map CRC invalid | Friction-only braking | `0x2E`, `0x22` |
| `U2101` | `SAFE` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `ECU-EN-REGEN` as a separate `EDGE-LOCAL / VCU` ASIL-D entry with < 20 ms torque update | [UN R13-H 02 series](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) paras 5.2.6, 5.2.7, 5.2.18, 5.2.22.2 (accessed 2026-12-26) define Category A/B regenerative braking and phasing conditions; [TRL investigation](https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf) and [Chalmers blending study](https://odr.chalmers.se/server/api/core/bitstreams/7c015d06-9139-47d1-a877-01eda5b32b54/content) (accessed 2026-12-26) document ABS removal of regen torque and closed-loop friction compensation; [D6 web evidence §2.5](../web-evidence/06-energy-charging-thermal.md) flags the boundary as `G-D6-05`. | The catalogue entry is correctly modelled as a **torque-arbiter function** on `ECU-PT-VCU` with no separate converter hardware, but the < 20 ms torque update and ASIL-D allocation are *(illustrative)* pending OEM brake HARA, UN R13-H brake-distribution evidence and brake-supplier FFI sign-off (`MOD-EN-REG-ENV`). |
| Friction fallback and all-wheel braking distribution | UN R13-H 5.2.7 permits regenerative phasing only when variations in regenerative torque are automatically compensated and the phased braking acts on all wheels; 5.2.22.2 governs brake-lamp generation by regenerative deceleration (accessed 2026-12-26). | `REQ-REG-FUN-002` and `SWC-EN-REGEN-BLEND` explicitly close the loop on deceleration error; brake-lamp thresholds and hysteresis must be calibrated against the current UN R13-H text rather than assumed. |
| Functional safety scope and E/E malfunction | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) HARA allocates ASIL to safety goals derived from E/E malfunctioning behaviour, not to the ECU as a product (accessed 2026-12-26). | Catalogue `ASIL-D` is treated as the highest allocated safety-goal integrity on the zero-regime / stability path; thermal-runaway precursor handling remains anchored with `ECU-PT-BMS` and `ECU-EN-BTHERM`. |
| Security and software updates | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) TARA and UN R156 01 series (in force 2026-06-04) per [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2. | `REQ-REG-SEC-001..002` enforce SecOC freshness, `0x29` Authentication (distinct from `0x27` SecurityAccess) and A/B rollback; concrete key/counter allocation remains programme calibration. |

**Open calibration ledger:** (1) Joint OEM brake-supplier HARA and FFI for `ECU-EN-REGEN` / `ECU-CH-ESC` / `ECU-CH-EBCM`; (2) α blend schedule, low-speed fade and friction handover delay budget against UN R13-H 5.2.7 and 5.2.22.2; (3) BMS charge acceptance and cell-temperature derate maps; (4) E2E timeout and FTTI < 20 ms *(illustrative)* verification on HIL; (5) brake-lamp deceleration thresholds and hysteresis; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- UN Regulation No. 13-H (02 series of amendments) — Uniform provisions concerning the approval of passenger cars with regard to braking, paras 5.2.6, 5.2.7, 5.2.18, 5.2.22.2: https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502 (accessed 2026-12-26)
- UNECE R13-H Amendment 5 — paragraph 5.2.18 amendments: https://unece.org/sites/default/files/2025-03/R013Hr4am5e.pdf ; Amendment 4 (brake lamp signal thresholds): https://unece.org/sites/default/files/2023-05/R013hr4am4e.pdf (accessed 2026-12-26)
- TRL PPR582 — Investigation into regenerative braking systems (Category A/B and ABS interaction): https://www.trl.co.uk/uploads/trl/documents/PPR582.pdf (accessed 2026-12-26)
- Chalmers — Blending regenerative and friction ABS braking of an electrified vehicle: https://odr.chalmers.se/server/api/core/bitstreams/7c015d06-9139-47d1-a877-01eda5b32b54/content (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)

