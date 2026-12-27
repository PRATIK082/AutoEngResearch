# ECU-CH-PED Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-CH-PED` is the `SAFETY-ISLAND` ASIL-D brake-pedal simulator and redundant demand-sensing ECU. It reads two electrically and physically diverse pedal travel/force sensor channels, synthesises driver pedal feel through a spring/damper simulator plus force-feedback motor in brake-by-wire architectures, and publishes dual independent deceleration demands `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with separate E2E Data IDs to `ECU-CH-EBCM`, `ECU-CH-BBW` and `ECU-CH-ESC`. On channel divergence, sensor fault or force-feedback motor fault it fails silent electronically and opens the hydraulic simulator isolation valve so the driver retains a direct pedal-to-hydraulic or independent backup path via `ECU-CH-BBW-RED` / `ECU-CH-EBCM` (D2 G2). UN R13-H 02 series (EU 2026/502) ETBS requirements govern electrical-energy-only service braking, including electrical storage for **8 full applications** and secondary braking on the **9th**, monitored storage, red warning when two independent circuits no longer ensure secondary performance, acoustic signal <= 60 s after red warning, and low-energy emergency function to <= 20 km/h within 60 s after acoustic ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26).

**Working concept in one paragraph.** After HSM secure boot and signed pedal-feel/variant binding, `SWC-CH-PED-DUAL` samples both pedal sensors with diverse sensing principles and checks range, slope, offset and cross-channel divergence; `SWC-CH-PED-FEEL` drives the simulator spring/force-feedback actuator to reproduce the calibrated force-travel curve and actively disengages the feedback actuator on fault; `SWC-CH-PED-DEMAND` maps dual travel channels to conservative deceleration demands with separate E2E Data IDs and timeout supervision; `SWC-CH-PED-SAFETY` provides an independent monitor core, dual-inverted electronic-demand enable, Dem/UDS diagnostics and the switchover command to the backup/hydraulic fallback path.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([D2 domain §1.2](../domains/02-chassis-braking-dynamics.md)) | Assessment for `ECU-CH-PED` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI under 20 ms *(illustrative)*, fail-safe actuator loop | **PASS — binding.** Lost or unintended brake demand directly threatens service braking | Retain `SAFETY-ISLAND` `AURIX TC3x` with hardware diversity for dual pedal channels and independent watchdog |
| `G2` | Regional high-count I/O, local power switching | Not primary; pedal electronics are local to pedal box / booster assembly | Force-feedback motor driver and isolation solenoid remain local to `ECU-CH-PED` |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | `ECU-CH-BBW`, `ECU-CH-EBCM` and `ECU-CH-VDC` own vehicle-level braking; PED is demand source only |
| `G4` | Safety redundancy / variant portability | **PASS — conditional (G2).** Dual diverse sensors plus independent backup path must be physically evidenced | Separate 12 V `PWR-LV-CRITICAL` feed, separate E2E Data IDs and independent backup handover; DFA before decomposition credit |
| `G5` | Certified legacy algorithm or supplier packaging reuse | **Triggered.** Production pedal simulator is commonly integrated inside the electromechanical booster / integrated power brake assembly | `ECU-CH-PED` remains a functional allocation with its own safety goals, DTC ownership and `Implements` traces when co-packaged |

```mermaid
flowchart TD
  START["Candidate function PED pedal simulator"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH PED"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC advisory only"]
  ISLAND --> G4{"G4 diverse sensors and independent backup"}
  G4 -->|"YES"| DUAL["Dual diverse channels and hydraulic backup path"]
  G4 -->|"NO"| NODEC["Single channel no decomposition credit"]
  DUAL --> G5{"G5 integrated booster packaging"}
  NODEC --> G5
  G5 -->|"YES"| MERGE["Co package with BBW or EBCM keeping PED traces"]
  G5 -->|"NO"| KEEP["Keep standalone PED functional ID"]
```

### 1.2 Host, SoC class, stack, envelopes and variants

| Attribute | Value | Basis |
|---|---|---|
| Host | `SAFETY-ISLAND`, pedal-box / booster-mounted ECU with dual diverse sensor inputs, force-feedback motor driver and hydraulic isolation solenoid | Master catalogue §3 `DERIVED`; D2 `G1`, `G5` |
| SoC class | `AURIX TC3x`-class 32-bit lockstep safety MCU with HSM and hardware safety monitor *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R26-11/R24-11: OSEK/AUTOSAR OS, CAN FD COM, E2E Profile 5 (dual pedal demand, 3-byte overhead) and Profile 4 (high-integrity ADAS/supervision PDUs), SecOC, Dem/Dcm/FiM/NvM/WdgM, Csm/HSM secure boot | [AUTOSAR FO R24-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP R26-11 E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D Safety Goals `SG-CH-PED-001` (prevent loss of driver brake demand) and `SG-CH-PED-002` (prevent unintended brake demand); ASIL-D reference PMHF under 10 FIT (10^-8/h), SPFM >= 99 percent, LFM >= 90 percent *(OEM HARA pending)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [TI FIT/FMEDA summary](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26 |
| FTTI / cycle | Safety FTTI 10–20 ms *(illustrative)*; 10 ms dual-demand task and 5 ms feel-loop task *(illustrative)*; ISO 26262-4 6.4.2 NOTE 3 explicitly uses a brake-by-wire power-supply safety mechanism for emergency operation tolerance interval | `REQ-CH-PERF-003`; [ISO 26262-4:2018](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26; D2 G11 |
| Power / envelope | 9.8–16 V main operating window *(source-quoted production booster envelope)*, 6 V cold-crank hold-up *(illustrative)*, `PWR-LV-CRITICAL` feed, ISO 16750-2 / LV 124 transient survival; supporting booster force up to 6.2 kN and motor mechanical power up to 450 W in integrated booster variants *(production envelope, not a PED motor requirement)* | [Bosch iBooster technical characteristics PDF](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf), accessed 2026-12-26; `REQ-CH-ENV-002/003` |
| Thermal / EMC | -40 to +125 C junction grade *(assumption)*; -40 to +85 C ambient *(illustrative)*; UN R10 EMC compliance; feedback-motor thermal derate never blocks mechanical/hydraulic pedal fallback | `REQ-CH-ENV-001`, `REQ-CH-ENV-004` |
| Compute / memory | <= 20 percent CPU at 10 ms *(illustrative)*; 1–2 MB Flash, 128–256 KB RAM, 32 KB NvM calibration/DTC *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001`: pedal simulator integrated with electromechanical booster / IPB, 0.2–0.3 g regen feel blending and hydraulic fallback on electrical loss; `VAR-PSUV-001`: ADS/ADAS active-pedal mode with ISO 21448:2022 SOTIF gating; `VAR-CVAN-001`: commercial-vehicle pedal-feel map and ETBS reserve warning interaction | D2 §1.2, §6; [Bosch iBooster](https://bosch-mobility.com/en/solutions/braking-systems/ibooster), [Continental brake dossier](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), accessed 2026-12-26 |

```mermaid
flowchart LR
  subgraph DRV["Driver and mechanical path"]
    PEDAL["Brake pedal and pushrod"]
    S1["Travel sensor channel A"]
    S2["Force or travel sensor channel B diverse"]
    SIM["Pedal simulator spring and force feedback motor"]
    ISO["Hydraulic isolation and fallback valve"]
    MASTER["Master cylinder and hydraulic fallback"]
  end
  subgraph PED["ECU CH PED SAFETY ISLAND"]
    DUAL["SWC CH PED DUAL"]
    FEEL["SWC CH PED FEEL"]
    DEMAND["SWC CH PED DEMAND"]
    SAF["SWC CH PED SAFETY"]
  end
  subgraph ACT["Downstream braking"]
    BBW["ECU CH BBW and BBW RED"]
    EBCM["ECU CH EBCM or ESC"]
    VDC["ECU CH VDC"]
  end
  PEDAL --> S1 --> DUAL
  PEDAL --> S2 --> DUAL
  PEDAL --> SIM
  FEEL -->|"Force feedback current"| SIM
  DUAL -->|"Raw travel and force"| DEMAND
  DUAL -->|"Plausibility bitfield"| SAF
  DEMAND -->|"Dual demand E2E P05 separate Data IDs"| SAF
  SAF -->|"Guarded demand publication"| BBW
  SAF -->|"Guarded demand publication"| EBCM
  SAF -->|"Pedal state and fallback flag"| VDC
  SAF -->|"Fail silent isolation release"| ISO
  ISO --> MASTER
  MASTER --> EBCM
```

---
