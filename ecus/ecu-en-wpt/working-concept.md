# ECU-EN-WPT Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wpt.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-EN-WPT` is the vehicle-side **magnetic-field wireless power transfer (MF-WPT) authority**. It receives alternating magnetic flux at the underbody vehicle assembly (VA) coil from the off-board ground assembly (GA) pad, rectifies and conditions the energy to the HV DC link, and enforces alignment, pairing, metal-object detection (MOD/FOD), living-object detection (LOD) and coil/inverter thermal supervision locally at the `EDGE-LOCAL` safety island. It never depends on Ethernet or `HPC-CENTRAL` for an LOD/FOD trip.

SAE J2954_202408 defines light-duty WPT interoperability, EMC, EMF, minimum performance, safety and alignment methodology: WPT1 **3.7 kVA**, WPT2 **7.7 kVA**, WPT3 **11.1 kVA** (22 kVA / 60 kVA under consideration); Z-classes by VA coil ground clearance **Z1 100–150 mm**, **Z2 140–210 mm**, **Z3 170–250 mm**; XY parking tolerance **±75 mm** longitudinal and **±100 mm** lateral; and Differential Inductive Positioning System (DIPS) as the standardised alignment methodology in the 85 kHz band ([SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [preview Table 2](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), [SAE DIPS overview](http://sae.org/blog/J2954-WPT-DIPS-taskforce-gp-1), accessed 2026-12-26).

**ISO 5474-4:2025 has superseded withdrawn ISO 19363:2020** for on-board vehicle equipment MF-WPT, defining compatibility class A operation in **79–90 kHz**, secondary device ground clearance **100–250 mm**, x **±75 mm**, y **±100 mm**, output up to **11.1 kW** and voltage class A/B according to ISO 6469-3 ([ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [catalog preview](https://ecommerce.sist.si/catalog/standards/iso/81a061c1-0633-4284-8ef8-39a3ef1e5a97/iso-5474-4-2025), accessed 2026-12-26). IEC 61980 covers off-board WPT supply equipment and IEC PAS 61980-5:2024 addresses dynamic WPT ([IEC PAS 61980-5:2024](https://webstore.iec.ch/en/publication/64273), accessed 2026-12-26).

The application session is carried by `ECU-EN-ISO15118` acting as the vehicle **EVCC** (TLS client): **TLS 1.3 with mutual X.509 authentication is mandatory for every ISO 15118-20 WPT session**, while **TLS 1.2 is restricted to ISO 15118-2 legacy sessions** and ISO 15118-20 shall never be offered over TLS 1.2 or plaintext ([ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`, accessed 2026-12-26). HV shock protection stays anchored in [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) (>= 100 ohm/V DC, >= 500 ohm/V AC), not in ISO 15118.

**FOD/LOD gap:** the D6 baseline `< 50 ms FOD trip` is *(illustrative)* and is **not** a normative value; MOD/FOD/LOD must be active before and throughout transfer, with shutdown and magnetic-field decay verification on LOD trigger, and timing derived from the ISO 5474-4:2025 / SAE J2954 safety case and EMF exposure limits (`G-D6-02` in [D6 web evidence §5](../web-evidence/06-energy-charging-thermal.md)).

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-WPT` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** MOD/FOD/LOD, resonant inverter gate-off and field-decay verification must execute locally with no Ethernet or HPC dependency. | Retained on `EDGE-LOCAL` with hard-wired inverter inhibit and `ECU-SY-SAFE` request. |
| `G2` | **No migration.** `ECU-EN-CCM` on `ZCU-RR` owns conductive inlet/pilot; the underbody VA coil and FOD/LOD sensors stay at the HV edge. | Zonal I/O supplies only LV power and status; no safety-relay dependency. |
| `G3` | **Non-safety session only.** `ECU-EN-ISO15118` on `HPC-CENTRAL` terminates EVCC TLS 1.3 WPT session and signed power schedule. | Advisory schedule clamped by local alignment, MOD/FOD/LOD and BMS envelope. |
| `G4` | **Shared independent supervision.** `ECU-PT-BMS` charge acceptance, `ECU-PT-HV-JB` isolation/HVIL and independent analogue LOD comparator. | Independent sensor channel can force inverter gate-off on primary monitor failure. |
| `G5` | **Dedicated retention criterion.** Certified resonant inverter / FOD sensor algorithms stay on dedicated hardware to avoid recertification on migration *(assumption)*. | Versioned CRC-protected calibration with A/B OTA staging. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `EDGE-LOCAL`, gate `G1`, underbody VA coil | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `USER-53`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | Lockstep 32-bit automotive safety MCU with HSM, high-speed ADC, FOD/LOD sensor front end, isolated gate driver + resonant inverter *(illustrative class)* | Catalogue `MCU + resonant inverter`; no vendor part mandated |
| Software stack | AUTOSAR CP: MCAL, E2E, SecOC, Dem/Dcm, WdgM, RTE/VFB; ISO 15118-20 WPT session adapter via `ECU-EN-ISO15118` G3 boundary | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6 |
| Interoperability envelope | WPT1 3.7 kVA / WPT2 7.7 kVA / WPT3 11.1 kVA; 79–90 kHz band; Z1/Z2/Z3 ground clearance 100–250 mm; x ±75 mm, y ±100 mm; DIPS alignment; WPT3 minimum GA efficiency 85 % centered / 80 % in tolerance | Normative / sourced: [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [preview](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), accessed 2026-12-26 |
| HV safety limits | >= 100 ohm/V DC, >= 500 ohm/V AC (500 ohm/V combined AC/DC unless extra AC protection); unmated accessible parts <= 30 V AC / 60 V DC or <= 0.2 J; field-decay verification on LOD trip | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 |
| Timing / safety | MOD/FOD/LOD trip and inverter gate-off within FTTI derived from ISO 5474-4:2025 field-decay assessment *(not fixed 50 ms)*; control cycle 1 ms *(illustrative)*; WCET <= 400 us *(illustrative)* | `REQ-EN-SAF-003`, `G-D6-02`; `REQ-EN-PER-001..002` |
| Power / thermal / EMC | Up to 11.1 kVA transfer, 20–45 W control electronics *(illustrative)*; liquid cold plate on inverter and derate on coil/inverter overtemperature *(illustrative)*; UN R10 and SAE J2954 EMC/EMF | [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) §11; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26 |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy), `0x29` (Authentication), `0x2E`, `0x31`; E2E + SecOC on CAN FD; HSM-bound `0x29` | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Disabled by default *(assumption)* | WPT hardware and calibration absent; no ISO 15118-20 WPT ServiceID offered |
| `VAR-PSUV-001` | Optional *(assumption)*, programme-gated on WPT1/2/3 power class and pad ecosystem | Z-class ground clearance and DIPS pairing calibration; ISO 5474-4:2025 type approval |
| `VAR-CVAN-001` | Disabled by default *(assumption)* | Higher ground clearance would require separate Z-class qualification outside current J2954 light-duty envelope |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration inhibits resonant inverter enable.

### 1.5 Diagram 1 — ECU context, magnetic link and safety path

```mermaid
flowchart LR
    subgraph EXT["Off Board Ground Assembly"]
        PAD["GA Pad DIPS Auxiliary Coils"]
        GA["Off Board Inverter Per IEC 61980"]
    end
    subgraph G1["G1 EDGE-LOCAL ECU-EN-WPT"]
        VA["VA Coil And Resonant Compensation"]
        ALN["SWC-EN-WPT-ALIGN"]
        RES["SWC-EN-WPT-RES"]
        FOD["SWC-EN-WPT-FOD"]
        RECT["Active Rectifier And HV Filter"]
    end
    subgraph G3["G3 HPC-CENTRAL"]
        ISO["ECU-EN-ISO15118 EVCC TLS 1.3 WPT"]
        TSUP["ECU-EN-TSUP Thermal Arbiter"]
    end
    subgraph G4["G4 Independent Safety"]
        BMS["ECU-PT-BMS Charge Envelope"]
        HVJB["ECU-PT-HV-JB Isolation And HVIL"]
        SYSAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    GA -->|"79 to 90 kHz magnetic field"| PAD
    PAD -->|"Magnetic coupling and DIPS pilot field"| VA
    VA -->|"coil temp and coupling"| RES
    PAD --> ALN
    ALN -->|"alignment_ok and pairing_id"| FOD
    FOD -->|"MOD FOD LOD and field decay inhibit"| RES
    ISO -->|"ISO 15118-20 WPT signed schedule TLS 1.3"| RES
    BMS -->|"bms_charge_limit E2E"| FOD
    TSUP -->|"derate_ceiling"| RES
    RES --> RECT
    RECT -->|"HV DC link"| HVJB
    FOD -->|"hardwired inverter inhibit and shutdown"| SYSAFE
    SYSAFE --> HVJB
```

### 1.6 Diagram 2 — Placement gates and WPT-enable authority chain

```mermaid
flowchart TD
    A["G0 Variant Coding And Parked Vehicle"] --> B["G1 DIPS Alignment And GA Pairing Within Z Class"]
    B --> C["G3 ECU-EN-ISO15118 EVCC TLS 1.3 Mutual Auth WPT Session"]
    C --> D["G4 ECU-PT-BMS Envelope And ECU-PT-HV-JB Isolation"]
    D --> E{"G1 MOD FOD LOD Clear And Magnetic Field Decay Verified?"}
    E -->|"no"| Z["FAIL_SAFE Inverter Gate Off And Hardwired Shutdown"]
    E -->|"yes"| F["G1 Resonant Transfer Released With E2E SecOC"]
    F --> G["Continuous MOD FOD LOD And Coil Thermal Monitoring"]
    G --> E
    E -->|"yes"| H["G5 Lockstep Runnable And MISRA C Guard"]
    H --> F
```

---
