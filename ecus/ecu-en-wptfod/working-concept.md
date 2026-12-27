# ECU-EN-WPTFOD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and role split

`ECU-EN-WPTFOD` is the **independent vehicle-side safety controller for metal-object detection (MOD), foreign-object detection (FOD) and living-object detection (LOD)** in stationary magnetic-field wireless power transfer (MF-WPT). It is *not* the resonant power-transfer ECU: `[ECU-EN-WPT](./ecu-en-wpt.md)` owns DIPS alignment, the 79–90 kHz resonant inverter, active rectification and thermal derate. `ECU-EN-WPTFOD` owns the separate safety-case-driven sensor/actuator chain identified as `G-D6-02` in [missing-ecu-discovery.md §2–§3](../audits/missing-ecu-discovery.md): the underbody MOD coil array, FOD thermal/inductive channels, LOD radar/capacitive/thermal channels, residual magnetic-field sensor, dual-inverted comparator inhibit, hard-wired inverter gate-off and HV shutdown request, and magnetic-field decay verification that blocks any restart. A trip executes locally on `EDGE-LOCAL` with **zero dependence on Ethernet, `HPC-CENTRAL`, ISO 15118-20 session state or `ECU-EN-WPT` software**.

Public-source anchors retrieved for this dossier:

- [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) (accessed 2026-12-26) sets light-duty WPT interoperability, alignment, EMC/EMF and safety criteria: WPT1 **3.7 kVA**, WPT2 **7.7 kVA**, WPT3 **11.1 kVA**; Z-classes Z1 **100–150 mm**, Z2 **140–210 mm**, Z3 **170–250 mm**; ±**75 mm** longitudinal and ±**100 mm** lateral parking tolerance; WPT3 Class I GA minimum efficiency **85 % centered / 80 % in alignment tolerance** ([SAE J2954 standard page](https://www.sae.org/standards/content/j2954_202408), accessed 2026-12-26).
- [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) (accessed 2026-12-26; [official preview PDF](https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf)) supersedes withdrawn ISO 19363:2020 for on-board vehicle MF-WPT functional and safety requirements: compatibility class A **79–90 kHz**, secondary-device ground clearance **100–250 mm**, ±**75 mm** / ±**100 mm** XY tolerance, output up to **11.1 kW**.
- [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059) (accessed 2026-12-26) specifies **off-board** MF-WPT supply equipment for stationary transfer at supply ratings up to **1 000 V AC / 1 500 V DC**; it is a GA boundary input, not an on-board FOD/LOD homologation substitute.
- [MDPI Electronics 9(5):805 — FOD methods for EV WPT](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26) states that FOD comprises **MOD and LOD**, both required during charging; SAE J2954 requires sensors to protect against hazardous FOD conditions, identifies **13 sample metal objects** of differing configurations and sizes for **ignition tests and temperature-increase tests**, and validates LOD products in **two phases**: (1) measuring **system shutdown from the point of living-object detection and the subsequent decay time of the magnetic field after the detection sensor is triggered**, and (2) verifying suitable detection of **living objects moving into the space**. The review classifies MOD/LOD sensing into mechanical/thermal (light, imaging, temperature, radar/sonar) and electromagnetic methods (with or without an additional detection circuit; active vs passive), notes active methods suit both MOD and LOD, passive suit MOD only, and identifies small-object detection accuracy as an open challenge.

**Safety-case consequence:** A fixed `< 50 ms FOD trip` or `< 20 ms FTTI` figure cannot be asserted as compliance. `C_WPTFOD_FTTI_MS` is a calibrated sum of sensor detection latency, comparator/software inhibit latency, inverter shutdown latency and certified field-decay time, signed off against the ISO 5474-4:2025 and SAE J2954_202408 two-phase LOD validation protocol *(assumption)*.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-WPTFOD` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** MOD/FOD/LOD supervision, comparator inverter inhibit and field-decay verification are hard real-time local functions with no Ethernet or HPC dependency. | Retained on `EDGE-LOCAL` with dual hard-wired inhibit lines to the resonant gate driver and `ECU-SY-SAFE`. |
| `G2` | **No migration.** Underbody MOD coil array, LOD sensors, residual-field probe and comparator front end are physically bonded to the VA coil assembly; `ZCU-RR` supplies LV power and non-safety status only. | Zonal I/O never carries the trip path or inhibit release authority. |
| `G3` | **Non-safety session only.** `ECU-EN-ISO15118` on `HPC-CENTRAL` terminates the ISO 15118-20 WPT EVCC session over TLS 1.3 mutual X.509; FOD/LOD never derives its trip predicate from TLS or schedule state. | Signed power schedule is consumed by `ECU-EN-WPT` and clamped by local safety predicates. |
| `G4` | **Shared independent supervision.** `ECU-SY-SAFE`, `ECU-PT-HV-JB` (HVIL/isolation) and `ECU-PT-BMS` charge envelope provide independent shutdown and plausibility supervision; a separate analogue comparator can force inverter gate-off on primary MCU failure. | Independent inhibit channel closes the single-point-failure argument for the ASIL-D safety goal *(illustrative)*. |
| `G5` | **Dedicated retention criterion.** Certified MOD/FOD/LOD sensor algorithms and calibrated 13-object test baselines stay on dedicated safety hardware to avoid full recertification on zonal migration *(assumption)*. | Versioned CRC-protected calibration with A/B OTA staging and rollback per UN R156 01 series. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `EDGE-LOCAL`, gate `G1` + `G4` comparator, underbody VA coil perimeter | [missing-ecu-discovery.md §2](../audits/missing-ecu-discovery.md) rank 4; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | Lockstep 32-bit automotive safety MCU with HSM, 12-bit multi-channel ADC, LVDS sensor deserialiser, dual diverse watchdog and independent comparator inhibit latch *(illustrative class)* | No vendor part mandated; ASIL-D capability *(illustrative)* |
| Software stack | AUTOSAR CP: MCAL, Complex Device Drivers (MOD coil excitation, LOD front end), E2E Profile 11/5 *(illustrative)*, SecOC, Dem/Dcm, WdgM, RTE/VFB; UDS over CAN FD and DoIP via `ECU-SY-DCM` | [D6 domain derivation](../domains/06-energy-charging-thermal.md); AUTOSAR R26-11 |
| Interoperability envelope | WPT1 3.7 / WPT2 7.7 / WPT3 11.1 kVA; 79–90 kHz class A; Z1 100–150, Z2 140–210, Z3 170–250 mm; ±75 / ±100 mm XY | Sourced: [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), accessed 2026-12-26 |
| LOD / MOD validation basis | Two-phase LOD validation (shutdown from detection + field decay after trigger; moving living-object detection); 13 metal-object ignition and temperature-increase samples | Sourced: [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) citing SAE J2954, accessed 2026-12-26 |
| Timing / safety | FTTI derived from ISO 5474-4:2025 field-decay and EMF-exposure safety case; **`< 50 ms FOD trip` and `< 20 ms FTTI` rejected as non-normative**; MOD/LOD cycle 2 ms *(illustrative)*, WCET <= 200 us *(illustrative)* | `REQ-WPTFOD-PER-001`, `G-D6-02`, `C_WPTFOD_FTTI_MS` |
| HV / EMF boundary | >= 100 ohm/V DC, >= 500 ohm/V AC isolation; <= 30 V AC / 60 V DC or <= 0.2 J on unmated accessible parts; UN R10 EMC/EMF | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26 |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy SecurityAccess), `0x29` (Authentication), `0x2E`, `0x31`, `0x3E`; E2E + SecOC on CAN FD; HSM-bound `0x29`; DoIP ISO 13400 for workshop access only | ISO 14229-1:2026 (`0x27` + `0x29`), ISO 13400, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |
| Power / environmental | 12 V control supply, 8–20 W *(illustrative)*; ISO 16750-2 load-dump immunity, ISO 16750-4 underbody thermal/climatic loads *(assumption)* | D6 baseline; `REQ-WPTFOD-ENV-001..003` |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Disabled by default *(assumption)* | No WPT hardware, MOD coil array or LOD sensor pod; no ISO 15118-20 WPT ServiceID offered. |
| `VAR-PSUV-001` | Optional, programme-gated on WPT1/2/3 power class and pad ecosystem *(assumption)* | Z-class ground clearance, 13-object MOD calibration, LOD sensor geometry, `C_WPTFOD_FTTI_MS` and field-decay threshold fixed before ISO 5474-4:2025 / SAE J2954 type approval. |
| `VAR-CVAN-001` | Disabled by default *(assumption)* | Higher commercial-vehicle ground clearance and underbody geometry fall outside the class A 100–250 mm envelope. |

Authenticated configuration items carry CRC and monotonic version; invalid, downgraded or mismatched calibration inhibits inverter enable and sets a latched diagnostic event.

### 1.5 Diagram 1 — Functional/block architecture and G1 safety path

```mermaid
flowchart LR
    subgraph EXT["Underbody WPT Interface"]
        GAP["VA Coil And GA Air Gap"]
        MODS["MOD Coil Array And Thermal Channels"]
        LODS["LOD Radar Capacitive And Thermal Channels"]
        FLDS["Residual Magnetic Field Sensor"]
    end
    subgraph G1["G1 EDGE-LOCAL ECU-EN-WPTFOD"]
        MOD["SWC-EN-WPTFOD-MOD"]
        LOD["SWC-EN-WPTFOD-LOD"]
        INH["SWC-EN-WPTFOD-INH"]
        DIA["SWC-EN-WPTFOD-DIA"]
        CMP["Independent Analogue Comparator Inhibit"]
    end
    subgraph PEER["G1 Peer And G4 Independent Safety"]
        WPT["ECU-EN-WPT Resonant Inverter"]
        SYSAFE["ECU-SY-SAFE Hardwired Shutdown"]
        HVJB["ECU-PT-HV-JB Isolation And HVIL"]
        BMS["ECU-PT-BMS Charge Envelope"]
    end
    GAP --> MODS
    GAP --> LODS
    GAP --> FLDS
    MODS --> MOD
    LODS --> LOD
    FLDS --> INH
    MOD -->|"mod_object_detected and confidence"| LOD
    LOD -->|"lod_trip and decay_required"| INH
    INH -->|"dual inverted hardwired gate off"| WPT
    CMP -->|"independent comparator gate off"| WPT
    INH -->|"hardwired HV shutdown request"| SYSAFE
    SYSAFE --> HVJB
    BMS -->|"charge envelope E2E"| INH
    INH -->|"transfer_gate and field_decay_ok E2E SecOC"| WPT
    INH --> DIA
    DIA -->|"Dem Dcm UDS 0x29"| DCM["ECU-SY-DCM"]
```

### 1.6 Diagram 2 — Sensor-to-inhibit signal path and redundancy topology

```mermaid
flowchart TD
    PWR["12 V Regulated Supply And Independent Watchdog"] --> AFE["MOD Excitation And LOD Analogue Front End"]
    AFE --> CHA["Channel A Lockstep Core MOD Classifier"]
    AFE --> CHB["Channel B Independent LOD Classifier"]
    CHA --> VOTE["Diverse Agreement And Comparator Monitor"]
    CHB --> VOTE
    VOTE --> Q{"All MOD FOD LOD Channels Clear And Field Decayed?"}
    Q -->|"no"| TRIP["Dual Inverted Inhibit Latch Set"]
    Q -->|"yes"| REL["Dual Inverted Inhibit Latch Cleared"]
    TRIP --> HW1["Hardware Inhibit A To Resonant Gate Driver"]
    TRIP --> HW2["Hardware Inhibit B To ECU-SY-SAFE"]
    TRIP --> DEC["Residual Field Decay Verification Loop"]
    DEC -->|"field above threshold"| TRIP
    DEC -->|"decay confirmed"| WAIT["Restart Blocked Until Service Clear"]
    REL --> GATE["transfer_gate True With E2E SecOC"]
    HW1 --> WPT["ECU-EN-WPT"]
    HW2 --> SAFE["ECU-SY-SAFE And ECU-PT-HV-JB"]
```

---
