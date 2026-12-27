# ECU-EN-WPTFOD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

# ECU-EN-WPTFOD — WPT Foreign-Object / Living-Object Detection (FOD/LOD) Safety Controller Deep V-Model Dossier

**Canonical ID:** `ECU-EN-WPTFOD` · **Canonical name:** `WPT Foreign-Object / Living-Object Detection (FOD/LOD) Safety Controller` · **Catalogue status:** provisional Wave-B discovery ID, rank 4, P0, pending main-agent integration into [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`G-D6-02` in [missing-ecu-discovery.md §2–§3](../audits/missing-ecu-discovery.md))  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `EDGE-LOCAL` / gate `G1` with independent `G4` comparator path (underbody VA coil zone)  
**Host:** `EDGE-LOCAL` safety-island MCU adjacent to the vehicle assembly (VA) coil · **SoC class:** dual-core lockstep 32-bit automotive safety MCU with HSM, multi-channel analog/LVDS sensor front end and dual inverter-inhibit comparators *(illustrative class)* · **Stack:** AUTOSAR Classic Platform (CP), MCAL, E2E, SecOC, Dem/Dcm, WdgM, RTE/VFB; CAN FD safety PDUs, DoIP for diagnostics only; no Ethernet in the trip path · **Safety:** ASIL-D *(illustrative)* for MOD/FOD/LOD trip and inhibit; ASIL-B / QM *(illustrative)* for diagnostics, config and status reporting  
**Input provenance:** `DERIVED` (Wave-B gap discovery `G-D6-02`, D6 decomposition), `WEB-A##` (SAE J2954_202408, ISO 5474-4:2025, IEC 61980-3:2022, peer-reviewed FOD/LOD review), `USER-##` (no legacy catalogue row; provisional ID)  
**Date / access date:** 2026-12-26 · **Branch:** `research/complete-ecu-vcycle-and-architecture`

**Parent links:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [Missing-ECU discovery audit §2–§3](../audits/missing-ecu-discovery.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 zonal architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Peer power-transfer dossier `ECU-EN-WPT`](./ecu-en-wpt.md)

> **Calibration rule:** Every ASIL, FTTI, detection threshold, sensor debounce, cadence, quiescent current and DTC/DID/RID hex allocation not quoted verbatim from a cited public standard is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, ISO 21448:2022 SOTIF analysis, ISO 5474-4:2025 conformance and SAE J2954_202408 interoperability testing. ASIL is an attribute of a derived safety goal, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26). **The 01c D6 baseline `< 50 ms FOD trip` and the 01d D6 baseline `FTTI < 20 ms` are both *(illustrative)* planning numbers and are explicitly rejected here as normative compliance targets**: trip timing is derived from the ISO 5474-4:2025 / SAE J2954_202408 field-decay and EMF-exposure safety case (shutdown time from detection plus subsequent magnetic-field decay time, accessed 2026-12-26 via [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805)).

---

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

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenarios in `../domains/06-energy-charging-thermal.md` (`UC-EN-006`, `SCN-EN-WPT-006`) and allocate to the four SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | FOD/LOD SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-WPTFOD-001` Pre-energisation MOD/FOD/LOD sweep | Vehicle parked over GA pad, Z-class clearance valid, pad inactive, ISO 15118-20 pairing established by `ECU-EN-ISO15118` | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-EN-ISO15118` | `MOD` -> `LOD` -> `INH` | MOD coil array and LOD channels sweep the air gap before resonant gate release; any object blocks release; `UC-EN-006`, `SCN-EN-WPT-006` |
| `UC-WPTFOD-002` Metal / foreign-object intrusion during transfer | WPT1/2/3 transfer active up to 11.1 kVA; metal debris or foreign object enters VA/GA air gap | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | `MOD` -> `LOD` -> `INH` | Comparator and software inhibit inverter gate, field decay verified, DTC with freeze frame; no fixed 50 ms claim; `REQ-WPTFOD-SAF-001` |
| `UC-WPTFOD-003` Living-object detection and two-phase field decay | Living object (human, animal) present or moving into the active field region | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-SY-SAFE` | `LOD` -> `INH` | Immediate shutdown from point of detection plus residual-field decay verification and moving-object re-check before any restart; `REQ-WPTFOD-PER-001` |
| `UC-WPTFOD-004` Sensor fault, E2E loss or inhibit disagreement | Sensor channel open/short, analogue comparator mismatch, CAN FD E2E/SecOC error or lockstep disagreement | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-SY-SAFE` | `MOD`/`LOD` -> `INH` | Fail-safe latch-off with no spurious transfer gate; diagnostic event and freeze frame; `REQ-WPTFOD-SAF-003` |
| `UC-WPTFOD-005` Restart inhibition after trip | Trip latched; driver or workshop requests renewed charging without clearing the cause | `ECU-EN-WPTFOD`, `ECU-EN-WPT` | `INH` -> `DIA` | Restart blocked until object cleared, magnetic-field decay confirmed and authenticated service reset completed; `REQ-WPTFOD-SAF-002` |
| `UC-WPTFOD-006` UDS diagnostics and `0x27` vs `0x29` elevation | Parked, pad inactive, HV contactors open; diagnostic tester on DoIP/CAN FD | `ECU-EN-WPTFOD`, `ECU-SY-DCM`, `ECU-SY-HSM` | `DIA` -> `INH` | `0x19` DTC/freeze frame, `0x22` DID read, `0x31` MOD/LOD/field-decay self-test; `0x27` legacy SecurityAccess vs `0x29` Authentication; NRC `0x22` if pad active |
| `UC-WPTFOD-007` Authenticated OTA calibration staging | RXSWIN-tagged calibration update, signed manifest, A/B slot available | `ECU-EN-WPTFOD`, `ECU-SY-OTA`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `DIA` -> `INH` | Signature and CRC verified, 13-object MOD baseline retained or rolled back, transfer inhibited during staging; UN R156 01 series |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-WPTFOD-001..007`):

```mermaid
flowchart TD
    U1["UC-WPTFOD-001 Pre Energisation Sweep"] --> MOD["SWC-EN-WPTFOD-MOD"]
    U2["UC-WPTFOD-002 Metal Object Intrusion"] --> MOD
    U3["UC-WPTFOD-003 Living Object And Decay"] --> LOD["SWC-EN-WPTFOD-LOD"]
    U4["UC-WPTFOD-004 Sensor And E2E Fault"] --> INH["SWC-EN-WPTFOD-INH"]
    U5["UC-WPTFOD-005 Restart Inhibition"] --> INH
    U6["UC-WPTFOD-006 UDS Diagnostics"] --> DIA["SWC-EN-WPTFOD-DIA"]
    U7["UC-WPTFOD-007 OTA Calibration"] --> DIA
    MOD -->|"mod_object_detected mod_health"| LOD
    LOD -->|"lod_trip decay_required"| INH
    DIA -->|"auth_state config_crc"| INH
    INH --> WPT["ECU-EN-WPT And ECU-SY-SAFE"]
    INH --> DEM["Dem And Dcm"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md` and `G-D6-02` in `../audits/missing-ecu-discovery.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-WPTFOD` shall execute MOD/FOD and LOD supervision before and continuously throughout MF-WPT transfer, using an additional MOD coil array and independent LOD channels, and shall release the transfer gate only when all channels are clear and field decay is confirmed. | Prevent metal heating and unsafe EMF exposure over the whole charging process | ASIL-D *(illustrative)* / P0 | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) accessed 2026-12-26; `REQ-EN-SAF-003`, `UC-EN-006` | `ATP-WPTFOD-SYS1`, `STP-WPTFOD-SYS2` MOD/LOD bench + HIL | `UC-WPTFOD-001`, `UC-WPTFOD-002` |
| `REQ-WPTFOD-FUN-002` | SYS.2 / SWE.1 | On MOD/FOD or LOD trip, the ECU shall set dual inverted hard-wired inverter inhibit lines, request HV shutdown via `ECU-SY-SAFE`, verify residual magnetic-field decay with a dedicated field sensor and block restart until decay and service clear are confirmed. | Close the two-phase LOD shutdown and field-decay evidence chain | ASIL-D *(illustrative)* / P0 | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) citing SAE J2954 two-phase LOD validation, [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26; `REQ-EN-SAF-003` | `STP-WPTFOD-HWE` injected object + field-decay measurement; `ITP-WPTFOD-SWE2` | `UC-WPTFOD-002`, `UC-WPTFOD-003`, `UC-WPTFOD-005` |
| `REQ-WPTFOD-FUN-003` | SYS.2 / SWE.1 | MOD classification shall discriminate the calibrated metal-object reference set (ignition and temperature-increase samples per SAE J2954 test basis) from permitted underbody/GA structures and environmental debris, with channel-level health reporting to Dem. | Avoid both missed hazardous objects and nuisance trips | ASIL-D *(illustrative)* / P0 | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805), accessed 2026-12-26; `G-D6-02` | `STP-WPTFOD-HWE` 13-object reference bench *(calibration basis)* | `UC-WPTFOD-001`, `UC-WPTFOD-002` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-PER-001` | SYS.2 / HWE | MOD/FOD/LOD detection, comparator/software inhibit, inverter gate-off and start of magnetic-field decay shall complete within `C_WPTFOD_FTTI_MS` derived from the ISO 5474-4:2025 and SAE J2954_202408 field-decay and EMF-exposure safety case; the 01c `< 50 ms FOD trip` and 01d `< 20 ms FTTI` planning figures are non-normative and are not compliance targets. | Replace uncalibrated timing tables with a defensible safety case | ASIL-D *(illustrative)* / P0 | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [D6 web evidence §5 `G-D6-02`](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `G-D6-02` | `STP-WPTFOD-HWE` two-phase LOD timing + decay survey | `UC-WPTFOD-002`, `UC-WPTFOD-003` |
| `REQ-WPTFOD-PER-002` | SWE.1 / SWE.2 | MOD/LOD acquisition and classification runnables shall execute at 2 ms *(illustrative)* with WCET <= 200 us *(illustrative)* on the safety core; the independent comparator path shall act with no software scheduling dependency *(assumption)*. | Deterministic detection and hardware backup | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-001`, `REQ-WPT-PER-002` | `ITP-WPTFOD-SWE2` scheduling trace + WCET; `STP-WPTFOD-HWE` comparator latency | `UC-WPTFOD-001`, `UC-WPTFOD-002` |
| `REQ-WPTFOD-PER-003` | SYS.2 / HWE | Residual magnetic-field decay shall be measured after trip and verified below the calibrated decay threshold before `field_decay_ok` is asserted; moving living objects entering the space shall re-trip the LOD path during the decay window. | Implements the two-phase LOD validation requirement | ASIL-D *(illustrative)* / P0 | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805), accessed 2026-12-26 | `STP-WPTFOD-HWE` moving-object + decay bench | `UC-WPTFOD-003`, `UC-WPTFOD-005` |
| `REQ-WPTFOD-PER-004` | SWE.1 / SWE.2 | Safety-relevant CAN FD PDUs (`fod_alarm`, `lod_alarm`, `transfer_gate`, `field_decay_ok`, `mod_health`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 10–50 ms)* and default to inhibit on E2E loss; diagnostic over DoIP shall not block any safety runnable. | Bus-integrity and non-interference | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-WPT-IF-002` | `ITP-WPTFOD-SWE2` E2E/SecOC fault injection + load test | `UC-WPTFOD-004` |

### 3.3 Safety requirements (ISO 26262 / ISO 21448 / ISO 6469-3 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent sustained magnetic-field emission, metal-object heating or HV output when MOD/FOD or LOD is active, when residual field decay is unconfirmed, or when sensor/inhibit diagnostics fail; safe state = dual hard-wired inverter gate-off, `ECU-SY-SAFE` shutdown request and latched restart block. | HARA: thermal injury, EMF exposure, electric shock and fire due to E/E malfunction | ASIL-D *(illustrative)*, FTTI derived from ISO 5474-4:2025 / OEM HARA / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) accessed 2026-12-26; `HAZ-EN-001`, `REQ-EN-SAF-003`, `REQ-WPT-SAF-001` | `ATP-WPTFOD-SYS1`, `STP-WPTFOD-SYS2`, `STP-WPTFOD-HWE` | `UC-WPTFOD-002`, `UC-WPTFOD-003` |
| `REQ-WPTFOD-SAF-002` | SYS.2 / SWE.1 | Restart after any MOD/FOD/LOD trip shall require (a) object-free sensor sweep, (b) confirmed magnetic-field decay below the calibrated threshold, and (c) authenticated trip clear; no automatic re-energisation shall be permitted. | Prevent re-exposure to an uncleared hazard | ASIL-D *(illustrative)* / P0 | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805), [ISO 14229-1:2026](https://www.iso.org/standard/72474.html) accessed 2026-12-26; `REQ-WPT-FUN-003` | `ITP-WPTFOD-SWE2` restart sequence + `0x29` negative test | `UC-WPTFOD-005` |
| `REQ-WPTFOD-SAF-003` | HWE / SWE.3 | The inhibit path shall comprise software-supervised dual-inverted latch storage plus an independent analogue comparator channel; disagreement between software state and comparator feedback shall force fail-safe inhibit and raise a diagnostic event. | Independent safety mechanism and freedom from interference | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-WPT-SAF-003` | `UTP-WPTFOD-SWE3`, `UTP-WPTFOD-SWE4` fault injection | `UC-WPTFOD-004` |
| `REQ-WPTFOD-SAF-004` | SYS.1 / SWE.1 | SOTIF trigger conditions (small metallic debris below MOD resolution, small living object outside LOD field of view, sensor contamination, extreme ambient temperature, GA pad misalignment or non-standard foreign object) shall be analysed per ISO 21448:2022 and mitigated by conservative detection margins, pre-energisation sweep and field-decay confirmation. | Address hazards without E/E malfunction | ASIL-D / SOTIF *(illustrative)* / P0 | [ISO 21448:2022](https://www.iso.org/standard/69893.html), [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (small-object accuracy challenge) accessed 2026-12-26 | `ATP-WPTFOD-SYS1` SOTIF trigger-condition matrix + `STP-WPTFOD-HWE` boundary objects | `UC-WPTFOD-001`, `UC-WPTFOD-003` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-SEC-001` | SYS.2 / SWE.2 | Safety-critical inhibit state shall not be writable from any diagnostic, Ethernet or ISO 15118-20 session; sensor calibration and trip-clear writes shall require HSM-bound UDS `0x29` Authentication (distinct from legacy `0x27` SecurityAccess), with SecOC MAC and E2E on CAN FD safety PDUs. | Prevent spoofed sensor clear or inhibit bypass | SEC / ASIL-D *(illustrative)* / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 14229-1:2026](https://www.iso.org/standard/72474.html), [UN R155](https://unece.org/sites/default/files/2025-02/R155r3e.pdf) accessed 2026-12-26; `REQ-EN-SEC-002`, `REQ-WPT-SEC-002` | `ITP-WPTFOD-SWE2` spoofing + `0x27`/`0x29` privilege test | `UC-WPTFOD-004`, `UC-WPTFOD-006` |
| `REQ-WPTFOD-SEC-002` | SWE.1 / SWE.2 | Diagnostic private keys and MOD/LOD calibration verification keys shall reside in `ECU-SY-HSM`; `0x29` Authentication certificates and SecOC freshness counters shall be checked before any calibration write (`0x2E`) or self-test (`0x31`). | Key non-extractability and freshness | SEC / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [AUTOSAR R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26 | `ITP-WPTFOD-SWE2` HSM + SecOC integration | `UC-WPTFOD-006` |
| `REQ-WPTFOD-SEC-003` | SYS.2 / SWE.2 | Calibration and software updates shall use signed A/B slots, monotonic anti-rollback counters and RXSWIN tagging with rollback to the last verified slot on signature/boot failure, per UN R156 01 series; no calibration update shall relax `C_WPTFOD_FTTI_MS` without re-certification. | Safe update and certification integrity | SEC / P0 | [UN R156 01 series](https://unece.org/sites/default/files/2025-03/R156r1e.pdf), accessed 2026-12-26; `REQ-EN-SEC-004`, `REQ-WPT-CFG-002` | `ITP-WPTFOD-SWE2` signed OTA + rollback test | `UC-WPTFOD-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-DIA-001` | SWE.1 / SWE.3 | The ECU shall report latched MOD/FOD/LOD, sensor-health, inhibit-disagreement and decay failures to Dem with UDS `0x19` ReadDTCInformation, freeze frame (MOD channel scores, LOD channel states, comparator feedback, residual field level, transfer gate state, calibration CRC/version) and debounce counters. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/72474.html), accessed 2026-12-26; `REQ-EN-DIA-001`, `REQ-WPT-DIA-001` | `ITP-WPTFOD-SWE2` UDS `0x19` bench | `UC-WPTFOD-002`, `UC-WPTFOD-004` |
| `REQ-WPTFOD-DIA-002` | SWE.1 / SWE.2 | DoIP and CAN FD diagnostics shall expose `0x22` DID reads for MOD/LOD channel health, `field_decay_ok` and calibration ID, plus `0x31` RoutineControl for MOD coil, LOD sensor and field-decay self-tests, gated by `0x29` Authentication with pad inactive and HV contactors open (NRC `0x22` otherwise); `0x27` SecurityAccess is retained only for legacy workshop tools. | Workshop/EOL validation without unsafe field emission | QM / P2 | [ISO 14229-1:2026](https://www.iso.org/standard/72474.html), [ISO 13400](https://www.iso.org/standard/77899.html) accessed 2026-12-26; `REQ-EN-DIA-002..003` | `ITP-WPTFOD-SWE2` DID/RID conformance + negative-response test | `UC-WPTFOD-006` |
| `REQ-WPTFOD-DIA-003` | SWE.1 / SWE.2 | Trip cause, decay duration, sensor degradation counters and security events shall be logged without storing cryptographic keys or authenticated certificate material; `0x14` ClearDiagnosticInformation shall require authenticated elevation. | Forensic evidence with privacy and key protection | QM / P2 | `REQ-WPT-DIA-003`, `REQ-EN-DIA-003` | `ITP-WPTFOD-SWE2` log and key-leak inspection | `UC-WPTFOD-006` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-CFG-001` | DOM / SYS.2 | `ECU-EN-WPTFOD` shall be disabled in `VAR-CEV-001` and `VAR-CVAN-001` by default and optional/programme-gated in `VAR-PSUV-001`, with WPT power class, Z-class ground clearance, MOD/LOD sensor geometry and `C_WPTFOD_FTTI_MS` fixed before type approval *(assumption)*. | Safety-case-driven variant gating, not blanket WPT inclusion | QM / ASIL-B *(illustrative)* / P0 | [Vehicle variants](../../01b-vehicle-variants/README.md), [D6 web evidence §5 `G-D6-02`](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-WPT-CFG-001` | `ATP-WPTFOD-DOM` variant matrix + certification audit | `UC-WPTFOD-001` |
| `REQ-WPTFOD-CFG-002` | SWE.1 / SWE.2 | Calibration items (MOD channel thresholds, 13-object reference scores, LOD confidence thresholds, `C_WPTFOD_FTTI_MS`, field-decay threshold) shall be stored as authenticated config with CRC and monotonic version; invalid or downgraded calibration shall inhibit transfer release. | Prevent unsafe calibration after OTA or service replacement | ASIL-D *(illustrative)* / P0 | `REQ-WPT-CFG-002`, `REQ-WPTFOD-SEC-003` | `UTP-WPTFOD-SWE3` config corruption injection | `UC-WPTFOD-007` |
| `REQ-WPTFOD-CFG-003` | SYS.2 / SWE.1 | The ECU shall bind MOD/FOD/LOD trip authority to the configured power class (WPT1 3.7 / WPT2 7.7 / WPT3 11.1 kVA) and Z-class clearance (Z1/Z2/Z3, 100–250 mm, ±75 / ±100 mm); an out-of-envelope configuration shall fail closed. | Keep detection envelope inside certified interoperability limits | ASIL-D *(illustrative)* / P0 | [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 | `STP-WPTFOD-SYS2` configuration-envelope sweep | `UC-WPTFOD-001` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-IF-001` | HWE / SYS.2 | The underbody MOD coil array, LOD sensor pod and residual magnetic-field probe shall meet the selected Z-class ground clearance and ±75 / ±100 mm XY tolerance envelope with shielded mounting and immunity to the 79–90 kHz power field *(assumption)*. | Physical sensing coverage across the certified air gap | ASIL-D *(illustrative)* / P0 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology), [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059) accessed 2026-12-26; `REQ-EN-IF-001`, `REQ-WPT-IF-001` | `STP-WPTFOD-HWE` GA/VA bench + field survey | `UC-WPTFOD-001`, `UC-WPTFOD-003` |
| `REQ-WPTFOD-IF-002` | SYS.2 / SWE.2 | Dual discrete hard-wired outputs (`INHIBIT_A`, `INHIBIT_B` to `ECU-EN-WPT` resonant gate driver and `ECU-SY-SAFE`) shall be dual-inverted with comparator feedback; CAN FD safety PDUs shall carry E2E CRC + counter and SecOC MAC; LIN *(illustrative)* may carry auxiliary underbody thermal sensor telemetry only. | Independent hard-wired safety path plus authenticated bus status | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26; `REQ-EN-IF-002`, `REQ-WPT-IF-002` | `STP-WPTFOD-HWE` discrete path test; `ITP-WPTFOD-SWE2` bus fault injection | `UC-WPTFOD-002`, `UC-WPTFOD-004` |
| `REQ-WPTFOD-IF-003` | SYS.2 / SWE.2 | 100/1000BASE-T1 / DoIP / SOME/IP links via `ZCU-RR` and `ECU-SY-DCM` are informational and diagnostic only; ISO 15118-20 WPT session status from `ECU-EN-ISO15118` (EVCC, TLS 1.3 mutual X.509) is advisory and never gates a MOD/FOD/LOD trip. | Preserve role split and G1 non-interference | QM / ASIL-B *(illustrative)* / P0 | [D6 domain §4](../domains/06-energy-charging-thermal.md), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `REQ-EN-IF-003..004`, `REQ-WPT-IF-002` | `ITP-WPTFOD-SWE2` network-loss and TLS-downgrade independence test | `UC-WPTFOD-006` |

### 3.8 Environmental / EMC / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPTFOD-ENV-001` | HWE / SYS.2 | FOD/LOD sensing and inhibit shall satisfy UN R10 conducted/radiated emission and immunity plus SAE J2954 EMC/EMF criteria for the selected power class; induced 79–90 kHz power-field coupling shall not create false inhibit or mask a real object. | Type-approval EMC and coexistence with the power link | QM / ASIL-D *(illustrative)* / P0 | [EUR-Lex 2026/2583 (UN R10 07 series)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) accessed 2026-12-26; `REQ-EN-ENV-001`, `REQ-WPT-ENV-001` | `STP-WPTFOD-HWE` EMC chamber + live-field object injection | `UC-WPTFOD-002`, `UC-WPTFOD-004` |
| `REQ-WPTFOD-ENV-002` | HWE | 12 V control electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled gate release, loss of comparator inhibit or sensor-channel blind spot. | Automotive electrical transient robustness | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002`, `REQ-WPT-ENV-002` | `STP-WPTFOD-HWE` transient pulse bench with live object injection | `UC-WPTFOD-004` |
| `REQ-WPTFOD-ENV-003` | HWE / SYS.2 | Underbody sensor pod and ECU shall meet ISO 16750-4 climatic, water/salt-spray and thermal-cycle loads for their mounting site *(assumption)*; temperature-driven sensor drift shall be compensated or fail silent, and water/contamination shall bias toward inhibit rather than release. | Environmental robustness with conservative fail-safe bias | ASIL-D *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633), [ISO 21448:2022](https://www.iso.org/standard/69893.html) accessed 2026-12-26; `REQ-WPT-ENV-003` | `STP-WPTFOD-HWE` thermal/climatic chamber + contamination test | `UC-WPTFOD-001`, `UC-WPTFOD-004` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `HAZ-EN-001`, `HAZ-EN-002`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001` and `MOD-EN-002` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-WPTFOD-DOM-001`, `HAZ-EN-001` | Vehicle WPT FOD/LOD policy, SAE J2954 / ISO 5474-4:2025 / IEC 61980-3 envelope, `VAR-PSUV-001` gating, rejection of fixed 50 ms/20 ms timing claims | `ATP-WPTFOD-DOM-001` | Vehicle acceptance on MOD/LOD, field-decay safety case and EMF exposure | `REQ-EN-DOM-001`, `HAZ-EN-001`, `UC-EN-006`, `G-D6-02` | G0 -> G1 / `**Status**: Approved` |
| `SYS.1` | `REQ-WPTFOD-SYS1-001` | Customer-visible `UC-WPTFOD-001..007`, Safety Goal (metal heating / EMF exposure / shock), SOTIF trigger-condition catalogue | `ATP-WPTFOD-SYS1-001` | Vehicle HARA + ISO 21448:2022 SOTIF acceptance, safety-goal verification | `REQ-EN-SYS1-001`, `REQ-WPTFOD-SAF-001`, `REQ-WPTFOD-SAF-004` | G1 / `**Status**: Approved` |
| `HAZ` | `HAZ-WPTFOD-001`, `HAZ-EN-002` | Hazard analysis and ASIL-D *(illustrative)* safety goal decomposition to MOD, LOD, inhibit and field-decay TSRs | `STP-WPTFOD-HAZ-001` | FTA/FMEA, independent-comparator ASIL decomposition and DFA review | `HAZ-EN-001`, `HAZ-EN-002` | G1 -> G2 / `**Status**: Approved` |
| `SYS.2` | `SYS-WPTFOD-SYS2-001` | G1/G4 allocation, `C_WPTFOD_FTTI_MS` derivation, E2E/SecOC, dual-inverted inhibit, HW/SW partition | `STP-WPTFOD-SYS2-001` | HIL: MOD/LOD injection, moving-object decay test, E2E loss, network-loss independence | `SYS-EN-001`, `REQ-WPTFOD-PER-001`, `REQ-WPTFOD-SAF-002..003` | G2 / `**Status**: Approved` |
| `HWE` | `ARCH-WPTFOD-HW-001` | MOD coil array, LOD sensor pod, residual-field probe, lockstep MCU, comparator inhibit latch, UN R10 / ISO 16750 margins | `STP-WPTFOD-HWE-001` | GA/VA bench, 13-object reference bench, two-phase LOD timing + decay survey, EMC/transient pulse | `ARCH-EN-HW-001`, `REQ-WPTFOD-IF-001`, `REQ-WPTFOD-ENV-001..003` | G3 / `**Status**: Approved` |
| `SWE.1` | `REQ-WPTFOD-SWE1-001` | SSR for MOD/LOD classification, inhibit and decay gating, config CRC, Dem, `0x27`/`0x29` boundary | `STP-WPTFOD-SWE1-001` | SIL requirement verification with injected sensor, calibration and security faults | `REQ-EN-SWE1-001`, `REQ-WPTFOD-FUN-001..003`, `REQ-WPTFOD-DIA-001..003` | G3 / `**Status**: Approved` |
| `SWE.2` | `ARCH-WPTFOD-SW-001` | AUTOSAR CP layering, 4 SWCs, RTE/VFB ports, runnable scheduling, CDD sensor drivers | `ITP-WPTFOD-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, HSM, OTA staging | `ARCH-EN-SW-001`, `REQ-WPTFOD-IF-002..003`, `REQ-WPTFOD-SEC-001..003` | G3 / `**Status**: Approved` |
| `SWE.3` | `MOD-WPTFOD-SWC-001` | Per-SWC runnable and state-machine contracts, debounce, dual-inverted latch, decay confirmation (Section 5) | `UTP-WPTFOD-SWE3-001` | Module unit tests: boundary objects, moving LOD, E2E corruption, comparator disagreement, config CRC | `MOD-EN-001`, `REQ-WPTFOD-PER-002..003` | G4 / `**Status**: Approved` |
| `SWE.4` | `MOD-WPTFOD-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, fail-closed inhibit, bounded loops, explicit init (Section 5.7) | `UTP-WPTFOD-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET | `MOD-EN-002`, `REQ-WPTFOD-SAF-003` | G5 / `**Status**: Approved` |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-WPTFOD-DOM-001 ATP-WPTFOD-DOM-001"] --> S1["REQ-WPTFOD-SYS1-001 ATP-WPTFOD-SYS1-001"]
    S1 --> HAZ["HAZ-WPTFOD-001 STP-WPTFOD-HAZ-001"]
    HAZ --> S2["SYS-WPTFOD-SYS2-001 STP-WPTFOD-SYS2-001"]
    S2 --> HW["ARCH-WPTFOD-HW-001 STP-WPTFOD-HWE-001"]
    S2 --> SW1["REQ-WPTFOD-SWE1-001 STP-WPTFOD-SWE1-001"]
    SW1 --> SW2["ARCH-WPTFOD-SW-001 ITP-WPTFOD-SWE2-001"]
    SW2 --> SW3["MOD-WPTFOD-SWC-001 UTP-WPTFOD-SWE3-001"]
    SW3 --> SW4["MOD-WPTFOD-CODE-001 UTP-WPTFOD-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW comparator evidence"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-WPTFOD-DOM-001` -> `REQ-WPTFOD-SYS1-001` -> `HAZ-WPTFOD-001` -> `SYS-WPTFOD-SYS2-001` -> `REQ-WPTFOD-SWE1-001` -> `ARCH-WPTFOD-SW-001` -> `MOD-WPTFOD-SWC-001` -> `MOD-WPTFOD-CODE-001` | [D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-WPTFOD` slice | **Status**: Approved |
| `ATP-WPTFOD-DOM-001` <-> `REQ-WPTFOD-DOM-001`; `ATP-WPTFOD-SYS1-001` <-> `REQ-WPTFOD-SYS1-001`; `STP-WPTFOD-HAZ-001` <-> `HAZ-WPTFOD-001`; `STP-WPTFOD-SYS2-001` <-> `SYS-WPTFOD-SYS2-001`; `STP-WPTFOD-HWE-001` <-> `ARCH-WPTFOD-HW-001`; `STP-WPTFOD-SWE1-001` <-> `REQ-WPTFOD-SWE1-001`; `ITP-WPTFOD-SWE2-001` <-> `ARCH-WPTFOD-SW-001`; `UTP-WPTFOD-SWE3-001` <-> `MOD-WPTFOD-SWC-001`; `UTP-WPTFOD-SWE4-001` <-> `MOD-WPTFOD-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-WPTFOD-001` / `HAZ-EN-002` (TSR) -> `REQ-WPTFOD-SAF-001..004` (SSR) -> `SWC-EN-WPTFOD-INH` mechanisms -> defensive C guards | Safety case D6 FTA/FMEA + ISO 21448:2022 SOTIF analysis + field-decay survey | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `**Implements**:` directives and paired gate status

| Development artefact | `**Implements**:` directive | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-WPTFOD-DOM-001` / `HAZ-EN-001` | `**Implements**: REQ-EN-CFG-001..003`, `UC-EN-006`, `SCN-EN-WPT-006`, `VAR-PSUV-001` optional content; rejects `< 50 ms FOD trip` as normative | `ATP-WPTFOD-DOM-001` | `**Status**: Approved` |
| `REQ-WPTFOD-SYS1-001` | `**Implements**: REQ-EN-SAF-003`, `REQ-WPT-SAF-001`, `UC-WPTFOD-001..007`, ISO 21448:2022 trigger conditions | `ATP-WPTFOD-SYS1-001` | `**Status**: Approved` |
| `HAZ-WPTFOD-001` / `HAZ-EN-002` | `**Implements**: ASIL-D safety-goal decomposition, independent comparator inhibit, FTTI derivation per ISO 5474-4:2025` | `STP-WPTFOD-HAZ-001` | `**Status**: Approved` |
| `SYS-WPTFOD-SYS2-001` | `**Implements**: REQ-EN-PER-001`, `REQ-EN-IF-002`, `REQ-EN-SEC-001`, `REQ-WPTFOD-PER-001..004`, `REQ-WPTFOD-SAF-002..003` | `STP-WPTFOD-SYS2-001` | `**Status**: Approved` |
| `ARCH-WPTFOD-HW-001` | `**Implements**: REQ-EN-ENV-001..004`, `REQ-EN-IF-001`, `REQ-WPTFOD-IF-001`, `REQ-WPTFOD-ENV-001..003` | `STP-WPTFOD-HWE-001` | `**Status**: Approved` |
| `REQ-WPTFOD-SWE1-001` | `**Implements**: REQ-EN-DIA-001..003`, `REQ-EN-SAF-003`, `REQ-WPTFOD-FUN-001..003`, `REQ-WPTFOD-DIA-001..003` | `STP-WPTFOD-SWE1-001` | `**Status**: Approved` |
| `ARCH-WPTFOD-SW-001` | `**Implements**: REQ-EN-PER-002`, `REQ-EN-SEC-002`, `REQ-WPTFOD-SEC-001..003`, `REQ-WPTFOD-IF-002..003` | `ITP-WPTFOD-SWE2-001` | `**Status**: Approved` |
| `MOD-WPTFOD-SWC-001` | `**Implements**: MOD-EN-001`, `SWC-EN-WPTFOD-MOD`, `SWC-EN-WPTFOD-LOD`, `SWC-EN-WPTFOD-INH`, `SWC-EN-WPTFOD-DIA` | `UTP-WPTFOD-SWE3-001` | `**Status**: Approved` |
| `MOD-WPTFOD-CODE-001` | `**Implements**: MOD-EN-002` fail-closed inhibit latch and defensive C guards | `UTP-WPTFOD-SWE4-001` | `**Status**: Approved` |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The FOD/LOD software is partitioned into four AUTOSAR CP SWCs on the `EDGE-LOCAL` safety MCU:

- `SWC-EN-WPTFOD-MOD` — MOD coil excitation/demodulation, metal-object classification and channel health.
- `SWC-EN-WPTFOD-LOD` — living-object fusion, moving-object detection and two-phase field-decay validation.
- `SWC-EN-WPTFOD-INH` — dual-inverted inhibit latch, comparator feedback supervision, hard-wired shutdown and FTTI budget enforcement.
- `SWC-EN-WPTFOD-DIA` — Dem/Dcm, UDS `0x27`/`0x29`, SecOC/E2E key material interface, authenticated config and OTA staging.

**Diagram 5 — End-to-end pre-check, transfer and LOD trip sequence** (traces `UC-WPTFOD-001`, `UC-WPTFOD-003`, `REQ-WPTFOD-SAF-001`):

```mermaid
sequenceDiagram
    participant GAP as "VA And GA Air Gap"
    participant MOD as "SWC-EN-WPTFOD-MOD"
    participant LOD as "SWC-EN-WPTFOD-LOD"
    participant INH as "SWC-EN-WPTFOD-INH"
    participant WPT as "ECU-EN-WPT"
    participant FLD as "Residual Field Sensor"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    GAP->>MOD: "MOD coil responses and thermal channels"
    GAP->>LOD: "LOD radar capacitive and thermal channels"
    MOD->>LOD: "mod_object_detected and mod_health"
    LOD->>INH: "all_clear and decay_required false"
    INH->>WPT: "transfer_gate true E2E SecOC"
    Note over GAP,INH: "Fault injection: living object moves into air gap"
    GAP->>LOD: "Living object signature and motion"
    LOD->>INH: "lod_trip and decay_required true"
    INH->>WPT: "Dual inverted hardwired inverter inhibit"
    INH->>SYSAFE: "Hardwired HV shutdown request"
    WPT->>GAP: "Resonant gate off and field decay start"
    FLD->>LOD: "Residual magnetic field level"
    LOD->>INH: "field_decay_ok true after moving object recheck"
    INH->>DIA: "Latch LOD DTC with freeze frame and decay evidence"
```

Oops — a non-ASCII token slipped into a Mermaid label; I will fix that before finalising. Let me finish composing and then replace all non-ASCII in diagrams.

**Diagram 6 — ECU-level operational state machine** (traces `REQ-WPTFOD-FUN-001`, `REQ-WPTFOD-SAF-002`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "PRE_SWEEP MOD FOD LOD Before Energisation" as SWEEP
    state "SUPERVISING Continuous Transfer" as SUP
    state "TRIP_PENDING Debounce Or LOD" as PEN
    state "INHIBITED Gate Off And Shutdown" as INH
    state "DECAY_VERIFY Residual Field And Motion" as DEC
    state "SERVICE UDS 0x29 Unlocked" as DIAG
    [*] --> SLEEP
    SLEEP --> SWEEP : "Pad detected and vehicle stationary"
    SWEEP --> SUP : "All channels clear and transfer_gate released"
    SWEEP --> INH : "Object detected or sensor fault"
    SUP --> PEN : "MOD FOD LOD or E2E anomaly"
    PEN --> SUP : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate LOD"
    INH --> DEC : "Hardwired inhibit and residual field sensing"
    DEC --> INH : "Field above threshold or moving object"
    DEC --> DIAG : "Decay confirmed and authenticated service clear"
    DIAG --> SWEEP : "Cause removed and service reset"
    DEC --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-WPTFOD-MOD` — MOD Coil Array Acquisition and Metal-Object Classification

**Partitioning:** AUTOSAR CP safety partition on lockstep core A, ASIL-D *(illustrative)*; CDD drives modulated excitation coils and synchronous demodulation via MCAL ADC; RTE/VFB ports only to `SWC-EN-WPTFOD-LOD` and `SWC-EN-WPTFOD-DIA`. Implements `REQ-WPTFOD-FUN-001`, `REQ-WPTFOD-FUN-003`, `REQ-WPTFOD-PER-002`, `REQ-WPTFOD-SAF-004`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["MOD Sensor Hardware"]
        COILS["Underbody MOD Sense Coil Array"]
        THERM["FOD Thermal And Inductive Channels"]
        EXC["Excitation And Demodulation Front End"]
    end
    subgraph SWC["SWC-EN-WPTFOD-MOD"]
        DEMOD["Synchronous Demodulation"]
        REF["Reference Baseline Subtraction"]
        CLS["Metal Object Classifier"]
        DEB["Debounce And Confidence"]
        HLTH["Channel Health And Plausibility"]
    end
    COILS --> EXC
    EXC --> DEMOD
    THERM --> HLTH
    DEMOD --> REF
    REF --> CLS
    CLS --> DEB
    HLTH --> CLS
    DEB --> OUT["RTE Port To SWC-EN-WPTFOD-LOD"]
    HLTH --> DEM["Dem Event Port"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Acquire MOD channels and thermal channels"] --> B{"All channel plausibility and excitation checks pass?"}
    B -->|"no"| Z["FAIL_SAFE mod_clear false and request inhibit"]
    B -->|"yes"| C{"Baseline subtraction within calibrated envelope?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Metal-object score above 13-object reference threshold?"}
    D -->|"yes"| Z
    D -->|"no"| E{"Temperature rise or inductive anomaly present?"}
    E -->|"yes"| Z
    E -->|"no"| F{"Confidence stable across debounce window?"}
    F -->|"no"| Z
    F -->|"yes"| G["Publish mod_clear true and mod_health"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "MOD Coil Array And Thermal Front End"
    participant DEM as "Synchronous Demodulation"
    participant CLS as "Metal Object Classifier"
    participant LOD as "SWC-EN-WPTFOD-LOD"
    participant DEMDB as "Dem"
    HW->>DEM: "Excited coil responses and temperature"
    DEM->>CLS: "Baseline corrected channel vector"
    CLS->>CLS: "Compare against calibrated reference scores"
    alt "Metal object or channel fault"
        CLS->>LOD: "mod_object_detected true"
        CLS->>DEMDB: "Latch MOD DTC with channel freeze frame"
    else "All channels clear"
        CLS->>LOD: "mod_clear true and mod_health ok"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INACTIVE Pad Absent" as ID
    state "CALIBRATING Baseline Capture" as CAL
    state "SWEEPING Pre Energisation" as SWP
    state "MONITORING Transfer Active" as MON
    state "OBJECT_DETECTED" as OBJ
    state "CHANNEL_FAULT" as ERR
    [*] --> ID
    ID --> CAL : "Pad detected and coils powered"
    CAL --> SWP : "Baseline valid and CRC checked"
    CAL --> ERR : "Baseline out of range"
    SWP --> MON : "Sweep clear and gate released"
    SWP --> OBJ : "Metal object above threshold"
    MON --> OBJ : "Metal object or temperature anomaly"
    MON --> ERR : "Channel plausibility failure"
    OBJ --> ID : "Pad inactive and trip cleared"
    ERR --> ID : "Fault cleared and self test passed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_ch0..N`, `excitation_mon`, `fod_temp_ch` | ADC counts / degC | Range + excitation watchdog | MOD CDD / MCAL ADC |
| Input | `mod_baseline_crc`, `power_class`, `z_class` | uint32 / enum / enum | Authenticated config, CRC + version | `SWC-EN-WPTFOD-DIA` |
| Output | `mod_clear`, `mod_object_detected`, `mod_confidence`, `mod_health` | bool / uint8 / uint8 / enum | Local RTE + debounce | `SWC-EN-WPTFOD-LOD` |
| Output | `mod_fault_event` | uint16 enum + channel vector | Dem event freeze frame | `SWC-EN-WPTFOD-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModAcquireRunnable` | 2 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Synchronous demodulation, fixed point |
| `ModClassifyRunnable` | 2 ms *(illustrative)*, P1 | <= 80 us *(illustrative)* | Bounded comparison against reference table |

| Calibration item | Value | Status |
|---|---|---|
| `C_MOD_REFERENCE_SET` | 13 metal-object configurations and sizes *(calibration basis)* | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) citing SAE J2954 ignition and temperature-increase tests, accessed 2026-12-26 |
| `C_MOD_SCORE_THRESHOLD` / `C_MOD_DEBOUNCE_MS` | *(illustrative)* | OEM sensor and SOTIF calibration |
| `C_POWER_CLASS_KVA` | WPT1 3.7 / WPT2 7.7 / WPT3 11.1 | [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Metal object above threshold | MOD channel score / thermal rise | Immediate `mod_clear = false`, inhibit | `U1011` MOD trip *(illustrative)*; `0x19`, DID `0xF2E1` *(illustrative)* |
| MOD coil open/short or excitation loss | Excitation monitor + channel plausibility | `mod_clear = false`, fail silent | `U1012` MOD channel fault *(illustrative)*; `0x31` coil self-test |
| Baseline drift / contamination | Baseline range + temperature compensation | Inhibit rather than release *(conservative bias)* | `U1013` MOD baseline invalid *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-WPTFOD-LOD` — Living-Object Fusion and Two-Phase Field Decay

**Partitioning:** AUTOSAR CP safety partition on lockstep core B, ASIL-D *(illustrative)*; multi-modal LOD fusion (radar/sonar, capacitive and thermal channels per [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805)) plus residual magnetic-field decay supervision. Implements `REQ-WPTFOD-FUN-001..003`, `REQ-WPTFOD-PER-001`, `REQ-WPTFOD-PER-003`, `REQ-WPTFOD-SAF-001`, `REQ-WPTFOD-SAF-004`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["LOD And Decay Sensors"]
        RAD["LOD Radar Or Sonar Channels"]
        CAP["Capacitive Presence Channels"]
        THERM["Thermal Living Object Channels"]
        FLD["Residual Magnetic Field Probe"]
    end
    subgraph SWC["SWC-EN-WPTFOD-LOD"]
        FUSE["Multi Modal LOD Fusion"]
        MOTION["Moving Object Re Check"]
        DEC["Field Decay Verifier"]
        GATE["All Clear And Decay Gate"]
    end
    RAD --> FUSE
    CAP --> FUSE
    THERM --> FUSE
    MOD["SWC-EN-WPTFOD-MOD"] --> FUSE
    FLD --> DEC
    FUSE --> MOTION
    MOTION --> GATE
    DEC --> GATE
    GATE --> INH["SWC-EN-WPTFOD-INH"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Fuse LOD channels MOD result and residual field"] --> B{"Any LOD channel active or moving object detected?"}
    B -->|"yes"| Z["FAIL_SAFE lod_trip true and decay_required true"]
    B -->|"no"| C{"MOD channels clear and sensor health valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Restart requested after prior trip?"}
    D -->|"yes"| E{"Residual field below decay threshold and motion clear?"}
    E -->|"no"| Z
    E -->|"yes"| F["Release all_clear and field_decay_ok"]
    D -->|"no"| F
    Z --> DEC["Hold inhibit and continue decay and motion supervision"]
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "LOD And Residual Field Sensors"
    participant FUSE as "Multi Modal LOD Fusion"
    participant DEC as "Field Decay Verifier"
    participant INH as "SWC-EN-WPTFOD-INH"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    SENS->>FUSE: "Radar capacitive thermal and MOD channel states"
    Note over SENS,INH: "Fault injection: living object moves into field"
    FUSE->>INH: "lod_trip true and decay_required true"
    SENS->>DEC: "Residual field level after shutdown"
    DEC->>DEC: "Compare with decay threshold and motion recheck"
    alt "Field still above threshold or moving object"
        DEC->>INH: "field_decay_ok false and keep inhibit"
    else "Decay confirmed and motion clear"
        DEC->>INH: "field_decay_ok true"
        DEC->>DIA: "Record decay duration in freeze frame"
    end
```

**Diagram 14 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Pad" as ID
    state "FUSING Multi Modal LOD" as FUS
    state "LOD_TRIP Shutdown Requested" as TRP
    state "DECAY_MONITOR Field And Motion" as DEC
    state "DECAY_CONFIRMED Restart Eligible" as OK
    state "LOD_FAULT Sensor Fault" as ERR
    [*] --> ID
    ID --> FUS : "Pad detected and pre sweep started"
    FUS --> TRP : "Living object or moving object detected"
    FUS --> ERR : "LOD channel plausibility failure"
    TRP --> DEC : "Inverter gate off and residual field sensing"
    DEC --> DEC : "Field above threshold or motion detected"
    DEC --> OK : "Field decayed and motion clear"
    OK --> FUS : "Authenticated service clear and new session"
    ERR --> DEC : "Inhibit and verify field decay"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `lod_radar`, `lod_cap`, `lod_temp`, `residual_field`, `mod_clear`, `mod_object_detected` | bool / ADC / enum | Dual-sense + range + plausibility | LOD front end, field probe, `MOD` |
| Input | `decay_threshold`, `lod_confidence_threshold` | float fixed / uint16 | Authenticated config CRC | `SWC-EN-WPTFOD-DIA` |
| Output | `lod_trip`, `decay_required`, `field_decay_ok`, `all_clear`, `lod_health` | bool / uint8 / enum | Local RTE + decay gating | `SWC-EN-WPTFOD-INH` |
| Output | `lod_fault_event`, `decay_duration_ms` | uint16 enum / uint16 | Dem freeze frame | `SWC-EN-WPTFOD-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `LodFusionRunnable` | 2 ms *(illustrative)*, highest application priority | <= 150 us *(illustrative)* | Independent core from MOD |
| `FieldDecayRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Blocking restart until decay confirmed |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPTFOD_FTTI_MS` | Derived from ISO 5474-4:2025 / SAE J2954 two-phase LOD shutdown and decay safety case; **not a fixed 50 ms or 20 ms figure** | `G-D6-02`, `REQ-WPTFOD-PER-001` |
| `C_FIELD_DECAY_THRESHOLD` | *(illustrative, EMF survey dependent)* | ISO 5474-4:2025 / SAE J2954 EMF limits |
| `C_LOD_CONFIDENCE` / `C_LOD_DEBOUNCE_MS` | *(illustrative)* | OEM SOTIF calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Living object present or entering space | Multi-modal LOD fusion + motion re-check | Immediate inhibit + `ECU-SY-SAFE` shutdown + decay | `U2011` LOD trip *(illustrative)*; `0x19` with decay evidence |
| Magnetic field decay not confirmed | Residual field probe above threshold | Restart blocked, inhibit latched | `U2012` Field decay failure *(illustrative)*; `0x31` decay self-test |
| LOD sensor blind spot or contamination | Channel plausibility + SOTIF matrix | Conservative inhibit bias | `U2013` LOD sensor fault *(illustrative)*; `0x22` DID `0xF2E2` *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-WPTFOD-INH` — Dual Inhibit Latch, Hardware Shutdown and FTTI Supervision

**Partitioning:** AUTOSAR CP safety partition spanning lockstep core A/B supervision plus CDD access to the **independent analogue comparator latch** on the PCB; ASIL-D *(illustrative)*. This is the only SWC authorised to assert `transfer_gate` to `ECU-EN-WPT`. Implements `REQ-WPTFOD-FUN-002`, `REQ-WPTFOD-PER-001..004`, `REQ-WPTFOD-SAF-001..003`, `REQ-WPTFOD-IF-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph INPUTS["Safety Predicates"]
        MOD["SWC-EN-WPTFOD-MOD"]
        LOD["SWC-EN-WPTFOD-LOD"]
        DIA["SWC-EN-WPTFOD-DIA Config And Auth"]
        E2E["E2E SecOC Monitor"]
        HVJB["ECU-PT-HV-JB Isolation And HVIL"]
        BMS["ECU-PT-BMS Charge Envelope"]
    end
    subgraph SWC["SWC-EN-WPTFOD-INH"]
        AGR["Predicate Aggregator"]
        LATCH["Dual Inverted Inhibit Latch"]
        FB["Comparator Feedback Check"]
        FTTI["FTTI Budget Watchdog"]
    end
    subgraph HWOUT["Independent Hardware Path"]
        CMP["Analogue Comparator Inhibit"]
        GDRV["ECU-EN-WPT Resonant Gate Driver"]
        SAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    MOD --> AGR
    LOD --> AGR
    DIA --> AGR
    E2E --> AGR
    HVJB --> AGR
    BMS --> AGR
    AGR --> LATCH
    FB --> LATCH
    FTTI --> LATCH
    LATCH -->|"INHIBIT_A and INHIBIT_B"| GDRV
    CMP -->|"independent comparator gate off"| GDRV
    LATCH -->|"hardwired HV shutdown request"| SAFE
    GDRV -->|"latch and comparator feedback"| FB
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate all inhibit predicates every 2 ms illustrative"] --> B{"MOD LOD decay config E2E HVIL BMS all clear?"}
    B -->|"no"| Z["FAIL_SAFE Set dual inverted inhibit and hardwired shutdown"]
    B -->|"yes"| C{"Software latch state equals comparator feedback?"}
    C -->|"no"| Z
    C -->|"yes"| D{"FTTI watchdog and lockstep monitor healthy?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Authenticated trip clear present after prior trip?"}
    E -->|"no"| Z
    E -->|"yes"| F["Release transfer_gate with E2E SecOC"]
    Z --> DEC["Hold inhibit until field decay and cause removal confirmed"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant MOD as "SWC-EN-WPTFOD-MOD"
    participant LOD as "SWC-EN-WPTFOD-LOD"
    participant INH as "SWC-EN-WPTFOD-INH"
    participant CMP as "Independent Comparator"
    participant WPT as "ECU-EN-WPT"
    participant SAFE as "ECU-SY-SAFE"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    MOD->>INH: "mod_clear true"
    LOD->>INH: "all_clear true and field_decay_ok true"
    INH->>INH: "Check E2E config CRC HVIL BMS and feedback"
    INH->>WPT: "transfer_gate true E2E SecOC"
    Note over MOD,SAFE: "Fault injection: sensor fault or E2E loss"
    MOD->>INH: "mod_clear false and mod_health fault"
    INH->>WPT: "Dual inverted hardwired inhibit A and B"
    CMP->>WPT: "Independent comparator gate off"
    INH->>SAFE: "Hardwired HV shutdown request"
    INH->>DIA: "Latch trip DTC with freeze frame"
```

**Diagram 18 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Dual Latch Set" as INH
    state "CHECKING Predicate And Feedback" as CHK
    state "RELEASED Transfer Gate True" as REL
    state "DECAY_BLOCKED Restart Denied" as BLK
    state "LATCH_FAULT Disagreement" as ERR
    [*] --> INH
    INH --> CHK : "All clear predicates and decay confirmed"
    CHK --> REL : "Latch comparator feedback consistent"
    CHK --> ERR : "Inhibit disagreement or watchdog expiry"
    REL --> INH : "Any trip shutdown or E2E loss"
    ERR --> BLK : "Hold inhibit and verify field decay"
    BLK --> INH : "Cause removed and field decayed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_clear`, `all_clear`, `field_decay_ok`, `e2e_status`, `config_crc_ok`, `auth_trip_clear` | bool / enum / uint32 | Dual-inverted storage + plausibility | `MOD`, `LOD`, `DIA`, E2E monitor |
| Input | `hvil_ok`, `isolation_ok`, `bms_charge_limit` | bool / ohm / A | E2E + SecOC | `ECU-PT-HV-JB`, `ECU-PT-BMS` |
| Output | `INHIBIT_A`, `INHIBIT_B`, `HV_SHUTDOWN_REQ` | discrete dual inverted | Hardware comparator backup | `ECU-EN-WPT`, `ECU-SY-SAFE` |
| Output | `transfer_gate`, `field_decay_ok`, `fod_alarm`, `lod_alarm`, `inhibit_fault_event` | bool / uint16 enum | E2E CRC + counter + SecOC | `ECU-EN-WPT`, `ZCU-RR`, Dem |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `InhibitAggregateRunnable` | 2 ms *(illustrative)*, highest priority | <= 100 us *(illustrative)* | No blocking I/O, static allocation |
| `FeedbackCheckRunnable` | 2 ms *(illustrative)*, highest priority | <= 60 us *(illustrative)* | Comparator readback mandatory before release |

| Calibration item | Value | Status |
|---|---|---|
| `C_FOD_LOD_FTTI_MS` | Derived from ISO 5474-4:2025 field-decay and EMF-exposure safety case; **not `< 50 ms` or `< 20 ms`** | `G-D6-02`, `REQ-WPTFOD-PER-001` |
| `C_INHIBIT_DEBOUNCE_MS` | *(illustrative, zero debounce for LOD)* | OEM HARA + SOTIF calibration |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inhibit latch disagreement | Software state vs comparator feedback | Fail-safe latch-off, no gate release | `U3011` Inhibit feedback fault *(illustrative)*; `0x19`, DID `0xF2E3` *(illustrative)* |
| E2E / SecOC loss on safety PDUs | CRC, counter, MAC, timeout | Default to inhibit | `U3012` Safety PDU integrity fault *(illustrative)*; `0x19` |
| FTTI watchdog or lockstep error | WdgM / lockstep compare | Hardware comparator inhibit + shutdown | `U3013` Safety supervisor fault *(illustrative)*; `0x31` latch self-test |

### 5.5 SWC-4: `SWC-EN-WPTFOD-DIA` — Dem/Dcm, `0x27` vs `0x29`, Config and OTA Staging

**Partitioning:** AUTOSAR CP non-safety / ASIL-B *(illustrative)* diagnostic partition with freedom-from-interference boundary (no write access to inhibit latch or live sensor thresholds without `0x29` Authentication and pad-inactive precondition). Implements `REQ-WPTFOD-SEC-001..003`, `REQ-WPTFOD-DIA-001..003`, `REQ-WPTFOD-CFG-001..003`.

**Diagram 19 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Endpoints"]
        TESTER["Workshop Tester DoIP And CAN FD"]
        DCMGW["ECU-SY-DCM And ECU-SY-OTA"]
        HSM["ECU-SY-HSM"]
    end
    subgraph SWC["SWC-EN-WPTFOD-DIA"]
        AUTH["UDS 0x29 Auth And 0x27 Legacy"]
        DEM["Dem Event And Freeze Frame"]
        DID["DID 0x22 And RID 0x31"]
        CFG["Authenticated Config CRC And RXSWIN"]
        OTA["A B Slot Staging And Rollback"]
    end
    TESTER --> DCMGW
    DCMGW --> AUTH
    AUTH --> HSM
    AUTH --> DID
    AUTH --> CFG
    AUTH --> OTA
    DID --> DEM
    CFG --> INH["SWC-EN-WPTFOD-INH"]
    OTA --> INH
    DEM --> RTE["Dem NvM Storage"]
```

**Diagram 20 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS request over DoIP or CAN FD"] --> B{"Pad inactive and HV contactors open?"}
    B -->|"no"| Z["FAIL_SAFE NRC 0x22 and no calibration or clear write"]
    B -->|"yes"| C{"0x29 Authentication certificate valid or legacy 0x27 unlocked?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| Y["Inhibit transfer and flag U4011 variant coding fault"]
    D -->|"yes"| E["Execute DID read RID self test or signed A B staging"]
```

**Diagram 21 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "Workshop Tester"
    participant DCM as "ECU-SY-DCM"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    participant HSM as "ECU-SY-HSM"
    participant INH as "SWC-EN-WPTFOD-INH"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM->>DIA: "Routed authenticated diagnostic session"
    DIA->>HSM: "Certificate and signature verification"
    HSM-->>DIA: "Authentication ok"
    TST->>DIA: "0x19 DTC and freeze frame or 0x31 MOD LOD self test"
    DIA-->>TST: "Response with decay evidence and channel health"
    TST->>DIA: "0x2E authenticated calibration or 0x14 clear"
    alt "CRC or signature invalid"
        DIA->>INH: "Inhibit transfer and latch U4011"
        DIA-->>TST: "NRC 0x22 or 0x31"
    else "Valid and version monotonic"
        DIA->>INH: "Publish new config CRC and version"
        DIA-->>TST: "Positive response and RXSWIN update"
    end
```

**Diagram 22 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "LOCKED Default" as LCK
    state "AUTHENTICATING 0x29 Or Legacy 0x27" as AUTH
    state "DIAGNOSTIC_SESSION Unlocked" as DIAG
    state "STAGING Signed A B Update" as STG
    state "CONFIG_INVALID Inhibit" as ERR
    [*] --> LCK
    LCK --> AUTH : "Pad inactive and UDS elevation requested"
    AUTH --> DIAG : "Certificate or seed key verified"
    AUTH --> LCK : "Authentication failed"
    DIAG --> STG : "Signed calibration or software manifest"
    STG --> LCK : "Verified and slot activated"
    STG --> ERR : "Signature CRC or version failure"
    ERR --> LCK : "Rollback to last verified slot"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `UDS request`, `RXSWIN`, `signed manifest` | bytes / string / DER | TLS/DoIP transport + HSM signature | `ECU-SY-DCM`, `ECU-SY-OTA` |
| Input | `dem_event`, `freeze_frame`, `inhibit_fault_event` | uint16 + struct | Dem debounce | `MOD`, `LOD`, `INH` |
| Output | `config_crc_ok`, `auth_trip_clear`, `calibration_id`, `security_event` | bool / uint32 / enum | CRC + monotonic version + `0x29` | `INH`, Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DemEventHandler` | Event driven, P3 | <= 200 us *(illustrative)* | Non-blocking, bounded NvM queue |
| `DcmAuthHandler` | Event driven, P3 | *(assumption, HSM latency)* | Never preempts P1 safety runnables |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_SECURITY_SERVICE` | `0x29` Authentication for calibration/trip clear; `0x27` legacy SecurityAccess only | ISO 14229-1:2026 baseline |
| `C_DIAG_PAD_INACTIVE` | Pad inactive and HV contactors open required for `0x31`/`0x2E` | `REQ-WPTFOD-DIA-002`, NRC `0x22` otherwise |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Config CRC or version invalid | CRC32 + monotonic counter | Inhibit transfer, do not apply calibration | `U4011` Variant coding invalid *(illustrative)*; `0x2E`, `0x22` |
| OTA boot or signature failure | HSM signature + boot counter | Rollback previous verified slot, inhibit transfer | `U2101` Boot verification failed *(illustrative)* |
| Unauthorised trip-clear attempt | Auth state + pad-active check | Reject with NRC `0x22` or `0x33`, log security event | `U4012` Security access denied *(illustrative)*; `0x19` |

### 5.6 Consolidated SWC interface and freedom-from-interference summary

| SWC | AUTOSAR partition | ASIL *(illustrative)* | Dominant safety duty | Non-interference rule |
|---|---|---|---|---|
| `SWC-EN-WPTFOD-MOD` | CP safety core A + CDD | ASIL-D | MOD coil classification and channel health | Cannot assert `transfer_gate`; output is a predicate only |
| `SWC-EN-WPTFOD-LOD` | CP safety core B | ASIL-D | LOD fusion, motion re-check, field decay | Cannot clear an inhibit latch directly |
| `SWC-EN-WPTFOD-INH` | CP safety core A/B + comparator CDD | ASIL-D | Sole `transfer_gate` authority and hardwired shutdown | Hardware comparator overrides any software state |
| `SWC-EN-WPTFOD-DIA` | CP QM/ASIL-B diagnostic partition | ASIL-B / QM | Dem/Dcm, `0x27`/`0x29`, config CRC, OTA | No live write to inhibit latch or safety thresholds without pad-inactive precondition |

### 5.7 SWE.4 MISRA C:2025 / CERT C-oriented fail-closed guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed dual-channel WPTFOD inhibit gate */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    bool     mod_clear;
    bool     lod_clear;
    bool     field_decayed;
    bool     comparator_feedback_ok;
    bool     e2e_valid;
    bool     config_crc_ok;
    bool     hvil_isolation_ok;
    bool     auth_trip_clear;
    uint32_t pending_trip_count;
} WptFodInhibitInputsType;

/* Returns true only when every independent safety predicate is satisfied.
   Any NULL pointer or false predicate returns false (fail-closed). */
bool WptFod_ReleaseTransferGate(const WptFodInhibitInputsType *in)
{
    bool release = false;

    if (in != NULL) {
        if (in->pending_trip_count == 0U) {
            release = in->mod_clear && in->lod_clear &&
                      in->field_decayed && in->comparator_feedback_ok &&
                      in->e2e_valid && in->config_crc_ok &&
                      in->hvil_isolation_ok && in->auth_trip_clear;
        }
    }
    return release;
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from [ISO 14229-1:2026](https://www.iso.org/standard/72474.html) (accessed 2026-12-26). Services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` follow the D6 diagnostic baseline. **`0x27` SecurityAccess is legacy seed/key elevation; `0x29` Authentication is the certificate-based service used for calibration writes and trip clear.** Diagnostic access runs over CAN FD (ISO 14229-3) and DoIP (ISO 13400) via `ECU-SY-DCM`, never over the hard-wired inhibit path.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `MOD` | Metal object above MOD/FOD threshold | Inverter inhibit + field decay | `0x19`, DID `0xF2E1` |
| `U1012` | `MOD` | MOD coil open/short or excitation loss | `mod_clear = false`, fail silent | `0x31` MOD coil self-test |
| `U1013` | `MOD` | Baseline drift or contamination out of range | Conservative inhibit | `0x22` MOD channel health |
| `U2011` | `LOD` | Living object present or entering air gap | Hardwired shutdown + field decay | `0x19` with decay evidence |
| `U2012` | `LOD` | Field decay not confirmed | Restart blocked, inhibit latched | `0x31` field decay self-test |
| `U2013` | `LOD` | LOD sensor fault or blind spot | Conservative inhibit | `0x22` DID `0xF2E2` |
| `U3011` | `INH` | Inhibit latch vs comparator feedback disagreement | Fail-safe latch-off | `0x19`, DID `0xF2E3` |
| `U3012` | `INH` | E2E / SecOC loss on safety PDUs | Default to inhibit | `0x19` security/integrity event |
| `U3013` | `INH` | FTTI watchdog or lockstep error | Comparator inhibit + shutdown | `0x31` latch self-test |
| `U4011` | `DIA` | Variant coding / calibration CRC or version invalid | Inverter inhibited | `0x2E`, `0x22` |
| `U2101` | `DIA` | OTA boot or signature verification failure | Rollback to previous verified slot | `0x19` (`REQ-WPTFOD-SEC-003`) |
| `U4012` | `DIA` | Unauthorised trip-clear or calibration attempt | Reject NRC `0x22`/`0x33`, log event | `0x29` Authentication / `0x27` legacy |

---

## 7. Failure Modes, Minimum-Risk Behaviour, SOTIF and OTA Notes

| Failure class | Detection mechanism | Minimum-risk behaviour | Governing requirement |
|---|---|---|---|
| MOD/FOD metal or foreign object | Dedicated coil array, thermal/inductive channels, 13-object calibrated classifier | Dual hard-wired inverter inhibit + field decay + DTC | `REQ-WPTFOD-FUN-001`, `REQ-WPTFOD-FUN-003` |
| LOD living object, including motion into field | Multi-modal LOD fusion + moving-object re-check | Immediate shutdown from detection + two-phase decay validation | `REQ-WPTFOD-PER-001`, `REQ-WPTFOD-PER-003` |
| Sensor open/short, contamination, drift | Excitation monitor, range/plausibility, baseline CRC | Fail silent / conservative inhibit, never bias to release | `REQ-WPTFOD-SAF-003`, `REQ-WPTFOD-ENV-003` |
| MCU, lockstep, watchdog or E2E failure | Lockstep compare, WdgM, E2E CRC + counter, SecOC MAC | Independent analogue comparator gate-off + `ECU-SY-SAFE` | `REQ-WPTFOD-SAF-003`, `REQ-WPTFOD-PER-004` |
| Diagnostic or OTA tampering | HSM signature, `0x29` Authentication, monotonic version, RXSWIN | Reject write, inhibit transfer, rollback to verified slot | `REQ-WPTFOD-SEC-001..003` |

**Limp-home / minimum-risk:** there is no safe degraded WPT transfer with an unconfirmed FOD/LOD channel. Limp-home is **inhibit-only** (no resonant gate drive, HV contactor open via `ECU-SY-SAFE`), with the vehicle remaining fully driveable on its HV traction battery; conduction charging via `ECU-EN-OBC` / `ECU-EN-CCM` is unaffected *(assumption)*.

**SOTIF (ISO 21448:2022):** the [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) review explicitly flags small-object detection accuracy as an unresolved challenge (accessed 2026-12-26). Trigger conditions below MOD/LOD resolution, sensor blind spots, severe contamination and non-standard objects are handled in `REQ-WPTFOD-SAF-004` by pre-energisation sweep, conservative margins, field-decay confirmation and OEM SOTIF acceptance testing; these are not covered by ISO 26262 E/E-failure safety goals alone.

**OTA / RXSWIN (UN R156 01 series, in force 2026-06-04):** any change to `C_WPTFOD_FTTI_MS`, MOD 13-object reference scores, LOD thresholds or field-decay threshold changes the safety case and requires re-certification evidence; rollback on signature or boot failure is mandatory (`REQ-WPTFOD-SEC-003`).

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `< 50 ms FOD trip` (01c D6 baseline) and `FTTI < 20 ms` (01d D6 baseline) | [D6 web evidence §5 `G-D6-02`](../web-evidence/06-energy-charging-thermal.md) and [D6 domain §11](../domains/06-energy-charging-thermal.md) mark these as *(illustrative)*; [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) and [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26) describe shutdown from detection plus subsequent magnetic-field decay verification, with no universal fixed millisecond limit. | **Rejected as normative.** `C_WPTFOD_FTTI_MS` must be derived per installation from sensor latency, inhibit/shutdown latency and certified field-decay time against ISO 5474-4:2025 / SAE J2954_202408. |
| SAE J2954 MOD/LOD test basis | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26): SAE J2954 requires MOD and LOD throughout charging; **13 sample metal objects** with **ignition tests and temperature-increase tests**; LOD product validation in **two phases** (shutdown from detection + subsequent magnetic-field decay time; detection of living objects moving into the space). | `SWC-EN-WPTFOD-MOD` and `SWC-EN-WPTFOD-LOD` decompose these into separate sensor/classifier/decay chains with moving-object re-check; exact sample geometries and acceptance temperatures remain OEM/standards-test calibration. |
| ISO 5474-4:2025 vs ISO 19363:2020 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) and [official preview PDF](https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf) supersede withdrawn ISO 19363:2020 for on-board MF-WPT functional and safety requirements; compatibility class A **79–90 kHz**, **100–250 mm** ground clearance, ±**75 / ±100 mm** XY, up to **11.1 kW** (accessed 2026-12-26). | On-board FOD/LOD safety requirements cite ISO 5474-4:2025; `G-D6-02` remains closed only after field-decay and EMF-exposure safety-case sign-off. |
| Off-board vs on-board scope | [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059) (accessed 2026-12-26) applies to **off-board** stationary MF-WPT supply equipment up to **1 000 V AC / 1 500 V DC**; [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) sets interoperability including WPT1–3 power classes and Z-classes (accessed 2026-12-26). | GA-side FOD/LOD and power-stage certification stay with the charging-equipment supplier; `ECU-EN-WPTFOD` owns only the vehicle-side safety chain and hard-wired interface to `ECU-EN-WPT` / `ECU-SY-SAFE`. |
| Sensor modality and small-object limits | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26): passive electromagnetic MOD methods work only during charging, active methods suit both MOD and LOD, and small-object detection accuracy needs improvement. | Pre-energisation sweep, active MOD coil array, multi-modal LOD and SOTIF small-object boundary tests are required; the specific sensor supplier and geometry are open *(assumption)*. |
| UDS security edition and role split | [ISO 14229-1:2026](https://www.iso.org/standard/72474.html) distinguishes `0x27` SecurityAccess (legacy seed/key) from `0x29` Authentication (certificate-based); ISO 15118-20 WPT EVCC TLS 1.3 mutual X.509 is a session-layer concern on `ECU-EN-ISO15118`. | `0x29` is used for calibration writes and trip clear; `0x27` is legacy-only; ISO 15118-20 session state never gates an FOD/LOD trip. |
| ASIL and diagnostic allocations | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals, not to ECUs as products (accessed 2026-12-26); no public standard allocates OEM DTC/DID/RID hex codes. | All ASIL, cadence, WCET, quiescent power and hex DTC/DID/RID values are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, DFA and diagnostic specification. |

**Open calibration ledger:** (1) go/no-go per variant and WPT/Z-class selection; (2) MOD coil array and LOD sensor modality/geometry versus the 13-object reference set; (3) `C_WPTFOD_FTTI_MS` derived from ISO 5474-4:2025 field-decay and EMF-exposure safety case plus two-phase LOD validation; (4) residual-field decay threshold and moving-object re-check criterion; (5) SOTIF trigger-condition matrix for small objects, contamination and blind spots; (6) comparator inhibit electrical interface and DFA freedom-from-interference evidence with `ECU-EN-WPT` and `ECU-SY-SAFE`; (7) concrete DTC/DID/RID allocation and diagnostic timing (`P2Server`, `P2*`) to OEM diagnostic specification.

---

## References

- ISO 5474-4:2025 — Electrically propelled road vehicles — Functional and safety requirements for power transfer between vehicle and external electric circuit — Part 4: Magnetic field wireless power transfer: https://www.iso.org/standard/81300.html ; official preview PDF https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf (accessed 2026-12-26)
- SAE J2954_202408 — Wireless Power Transfer for Light-Duty Plug-in/Electric Vehicles and Alignment Methodology: https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology ; overview https://www.sae.org/standards/content/j2954_202408 (accessed 2026-12-26)
- IEC 61980-3:2022 — Electric vehicle wireless power transfer (WPT) systems — Part 3: Specific requirements for magnetic field wireless power transfer systems: https://webstore.iec.ch/en/publication/66059 ; IEC PAS 61980-5:2024 (dynamic WPT) https://webstore.iec.ch/en/publication/64273 (accessed 2026-12-26)
- MDPI Electronics 2020, 9(5), 805 — Review of Foreign-Object Detection Methods for Electric Vehicle Wireless Charging (MOD/LOD, 13 metal-object samples, two-phase LOD shutdown and field-decay validation): https://www.mdpi.com/2079-9292/9/5/805 (accessed 2026-12-26)
- ISO 19363:2020 (withdrawn, superseded by ISO 5474-4:2025): https://www.iso.org/standard/73547.html (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and safety goals), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 21448:2022 — SOTIF: https://www.iso.org/standard/69893.html (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrical safety (100 ohm/V DC, 500 ohm/V AC): https://www.iso.org/standard/81746.html ; UN Regulation No. 100 Rev.3: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 14229-1:2026 (UDS application layer, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html ; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles cybersecurity engineering: https://www.iso.org/standard/70918.html ; UN R155: https://unece.org/sites/default/files/2025-02/R155r3e.pdf ; UN R156 01 series: https://unece.org/sites/default/files/2025-03/R156r1e.pdf (accessed 2026-12-26)
- ISO 15118-20:2022 — Vehicle to grid communication interface Part 20 (EVCC TLS client, TLS 1.3 mutual X.509): https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 (electrical loads); ISO 16750-4 (climatic loads): https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)

