# ECU-EN-WPT ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wpt.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md).

# ECU-EN-WPT — Wireless Charging ECU Deep V-Model Dossier

**Canonical ID:** `ECU-EN-WPT` · **Canonical name:** `Wireless Charging ECU` · **Catalogue entry:** `USER-53`  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `EDGE-LOCAL` / gate `G1`  
**Host:** `EDGE-LOCAL` (vehicle assembly VA adjacent to underbody coil) · **SoC class:** 32-bit safety MCU + resonant inverter power stage class *(illustrative, MCU + resonant inverter per catalogue)* · **Stack:** AUTOSAR Classic Platform (CP), CAN FD, E2E, SecOC, UDS/DoIP, ISO 15118-20 WPT session adapter · **Safety:** ASIL-B/D *(illustrative)* allocated safety-goal integrity  
**Input provenance:** `USER-53` (canonical entry), `WEB-A##` (SAE J2954 / ISO 5474-4 evidence), `DERIVED` (D6 decomposition)  
**Date / access date:** 2026-12-26 · **Branch:** `research/complete-ecu-vcycle-and-architecture`

**Parent links:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 zonal architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

> **Calibration rule:** every ASIL, FTTI, cadence, kVA, frequency, ground clearance, alignment tolerance, temperature and threshold figure not quoted verbatim from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, EMF exposure assessment, ISO 5474-4:2025 conformance and SAE J2954 interoperability testing. ASIL is an attribute of a derived safety goal, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); catalogue `ASIL-B/D` is split here into ASIL-D for MOD/FOD/LOD trip and ASIL-B for alignment/resonant control *(illustrative)*.

---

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

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenario IDs in `../domains/06-energy-charging-thermal.md` and allocate to the SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | WPT SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-WPT-001` DIPS parking alignment and GA pairing | Vehicle stationary over GA pad, Z-class ground clearance valid, ±75/±100 mm parking tolerance | `ECU-EN-WPT`, `ECU-EN-ISO15118`, `ECU-EN-CCM` | `ALIGN` -> `FOD` | DIPS coarse/fine alignment and unique GA pairing before any high-field energisation; `SCN-EN-WPT-006`, `UC-EN-006` |
| `UC-WPT-002` ISO 15118-20 WPT PnC session and resonant transfer | CP-equivalent digital comms with EVCC TLS 1.3 mutual X.509 auth, MOD/FOD/LOD clear, BMS envelope valid | `ECU-EN-ISO15118`, `ECU-SY-HSM`, `ECU-EN-WPT`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | `ALIGN` -> `FOD` -> `RES` | Signed WPT power schedule mapped to local resonant transfer ceiling ≤ 11.1 kVA; `UC-EN-003` |
| `UC-WPT-003` Legacy -2 session rejection and TLS downgrade block | EVSE or SECC attempts ISO 15118-20 WPT over TLS 1.2 or plaintext | `ECU-EN-ISO15118`, `ECU-EN-WPT` | `ALIGN` -> `FOD` | `-20` session rejected, no resonant gate release, security event logged; `REQ-EN-SEC-001` |
| `UC-WPT-004` Foreign / metal object detection during transfer | Metallic object enters active field region, detected by MOD/FOD sensor channel | `ECU-EN-WPT`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | `FOD` -> `RES` | Inverter gate-off and magnetic-field decay verification; no fixed 50 ms claim; DTC with freeze frame; `REQ-EN-SAF-003` |
| `UC-WPT-005` Living-object protection and field decay | LOD sensor channel flags living object near VA/GA air gap | `ECU-EN-WPT`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | `FOD` -> `RES` | Immediate shutoff plus field-decay verification per ISO 5474-4:2025 before any restart; `UC-EN-006` |
| `UC-WPT-006` Coil/inverter overtemperature derate and isolation fault | Coil temperature above derate ceiling *(illustrative)* or HV isolation below UN R100 floor | `ECU-EN-WPT`, `ECU-EN-TSUP`, `ECU-PT-HV-JB` | `RES` -> `FOD` | Linear power derate then latch-off; isolation trip forces hard-wired shutdown; `REQ-EN-ENV-003` |
| `UC-WPT-007` UDS diagnostics and authenticated OTA staging | Parked, HV contactors open, `0x29` Authentication unlocked | `ECU-EN-WPT`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `FOD` -> `RES` | Signed A/B slot switch with rollback; sensor self-test via `0x31` with pad inactive; `REQ-EN-SEC-004` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-WPT-001..007`):

```mermaid
flowchart TD
    U1["UC-WPT-001 DIPS Alignment"] --> ALN["SWC-EN-WPT-ALIGN"]
    U2["UC-WPT-002 ISO 15118-20 WPT Session"] --> ALN
    U3["UC-WPT-003 TLS Downgrade Block"] --> FOD["SWC-EN-WPT-FOD"]
    U4["UC-WPT-004 MOD FOD Trip"] --> FOD
    U5["UC-WPT-005 LOD And Field Decay"] --> FOD
    U6["UC-WPT-006 Thermal And Isolation"] --> RES["SWC-EN-WPT-RES"]
    U7["UC-WPT-007 UDS And OTA"] --> FOD
    ALN -->|"alignment_ok pairing_id"| FOD
    FOD -->|"transfer_gate and inhibit"| RES
    RES --> INV["Resonant Inverter And VA Coil"]
    FOD --> SYSAFE["ECU-SY-SAFE And ECU-PT-HV-JB"]
    RES --> DEM["Dem Dcm SecOC"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-WPT` shall verify DIPS alignment and unique GA pairing within the configured Z-class ground clearance (Z1/Z2/Z3, 100–250 mm) and XY tolerance (±75 mm longitudinal, ±100 mm lateral) before releasing resonant inverter gate drive. | Prevent high-field transfer with misaligned or wrong pad | ASIL-B *(illustrative)* / P0 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26; `REQ-EN-FUN-002` | `ATP-WPT-SYS1`, `STP-WPT-SYS2` alignment bench + HIL | `UC-WPT-001` |
| `REQ-WPT-FUN-002` | SYS.1 / SWE.1 | The WPT ECU shall execute resonant transfer within the selected power class (WPT1 3.7 kVA, WPT2 7.7 kVA, WPT3 11.1 kVA) in the 79–90 kHz band, regulating VA-side power to `min(signed ISO 15118-20 schedule, BMS charge acceptance, thermal ceiling)` and rectifying to the HV DC link. | Standardised interoperable MF-WPT energy transfer | ASIL-B *(illustrative)* / P1 | [SAE J2954_202408](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), [ISO 5474-4:2025](https://ecommerce.sist.si/catalog/standards/iso/81a061c1-0633-4284-8ef8-39a3ef1e5a97/iso-5474-4-2025) accessed 2026-12-26; `REQ-EN-FUN-002` | `STP-WPT-SYS2` GA/VA simulator + efficiency test | `UC-WPT-002` |
| `REQ-WPT-FUN-003` | SYS.2 / SWE.1 | MOD/FOD and LOD shall be active before and continuously throughout resonant transfer, with inverter shutoff and magnetic-field decay verification on any detection; restart shall be blocked until the trip is cleared and field decay is confirmed. | Prevent metal heating and unsafe EMF exposure | ASIL-D *(illustrative)* / P0 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [FOD review](https://www.mdpi.com/2079-9292/9/5/805) accessed 2026-12-26; `REQ-EN-SAF-003` | `STP-WPT-HWE` FOD/LOD bench + field-decay measurement | `UC-WPT-004`, `UC-WPT-005` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-PER-001` | SYS.2 / HWE | MOD/FOD/LOD trip, inverter gate-off and start of magnetic-field decay shall complete within the FTTI derived from the ISO 5474-4:2025 field-decay and EMF-exposure safety case *(no fixed 50 ms normative value)*, with zero dependence on Ethernet or HPC availability. | G1 hard real-time WPT safety loop; closes `G-D6-02` | ASIL-D *(illustrative)* / P0 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [D6 web evidence §2.8 and §5](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-PER-001`, `REQ-EN-SAF-003` | `STP-WPT-HWE` injected object trip + field-decay timing | `UC-WPT-004`, `UC-WPT-005` |
| `REQ-WPT-PER-002` | SWE.1 / SWE.2 | Resonant inverter control and protection runnables shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the dedicated safety core; DIPS alignment update <= 100 ms *(illustrative)*. | Deterministic resonant control and alignment | ASIL-B / ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002` | `ITP-WPT-SWE2` scheduling trace + WCET | `UC-WPT-001`, `UC-WPT-002` |
| `REQ-WPT-PER-003` | SYS.2 / SWE.1 | ISO 15118-20 WPT `supportedAppProtocol` negotiation and TLS 1.3 mutual handshake shall complete within 5 s *(illustrative)* after alignment and pairing; ISO 15118-20 shall never be offered over TLS 1.2 or plaintext. | Session start latency and TLS profile split | QM / ASIL-B *(illustrative)* / P2 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) `[V2G20-1237]`, `[V2G20-1264]`, accessed 2026-12-26; `REQ-EN-PER-003` | `STP-WPT-SYS2` EVCC/SECC simulator timing + downgrade test | `UC-WPT-002`, `UC-WPT-003` |
| `REQ-WPT-PER-004` | SYS.2 / HWE | WPT3 Class I GA minimum efficiency at full power shall be >= 85 % centered and >= 80 % within alignment tolerance *(sourced SAE J2954 Table 8)*; vehicle thermal derate curve shall preserve this envelope where achievable. | Interoperability performance floor | QM / P2 | [SAE J2954 preview](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), [D6 web evidence §4](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26 | `STP-WPT-HWE` GA/VA efficiency bench | `UC-WPT-002` |

### 3.3 Safety requirements (ISO 26262 / ISO 6469-3 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent sustained magnetic-field emission or HV output when MOD/FOD or LOD is active, alignment is outside the certified window, HVIL/isolation is invalid, or resonant inverter overtemperature is latched; safe state = inverter gate-driver disable, field-decay verification and hard-wired HV shutdown request via `ECU-SY-SAFE`. | HARA: metal heating, EMF exposure, electric shock and fire caused by E/E malfunction | ASIL-D *(illustrative)*, field-decay FTTI derived from ISO 5474-4:2025 / OEM HARA / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) accessed 2026-12-26; `REQ-EN-SAF-001`, `REQ-EN-SAF-003`, `HAZ-EN-001` | `ATP-WPT-SYS1`, `STP-WPT-SYS2`, `STP-WPT-HWE` | `UC-WPT-004`, `UC-WPT-005` |
| `REQ-WPT-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`wpt_align`, `fod_alarm`, `lod_alarm`, `coil_temp`, `transfer_gate`, `bms_charge_limit`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative 50 ms)* and default to zero transfer on E2E loss. | Detect corrupted or stale WPT safety commands | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-003` | `ITP-WPT-SWE2` E2E error injection | `UC-WPT-004` |
| `REQ-WPT-SAF-003` | SWE.1 / SWE.3 | FOD/LOD shall use an independent sensor channel and comparator-based hardware inverter inhibit in addition to software supervision; software shall verify inhibit consistency before every resonant gate release. | Independent safety mechanism and FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `REQ-EN-SAF-003` | `UTP-WPT-SWE3`, `UTP-WPT-SWE4` fault injection | `UC-WPT-004`, `UC-WPT-005` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-SEC-001` | SYS.2 / SWE.1 | ISO 15118-20 WPT sessions shall enforce TLS 1.3 mutual X.509 authentication `[V2G20-1264]` with EVCC as TLS client `[V2G20-2362]`; TLS 1.2 shall be restricted to ISO 15118-2 legacy sessions and `-20` shall never be offered over TLS 1.2 or plain TCP `[V2G20-2359]`. | Mandatory mTLS and downgrade avoidance | SEC / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) accessed 2026-12-26; `REQ-EN-SEC-001` | `STP-WPT-SYS2` TLS downgrade negative test | `UC-WPT-002`, `UC-WPT-003` |
| `REQ-WPT-SEC-002` | SYS.2 / SWE.2 | WPT contract-certificate private keys shall stay in `ECU-SY-HSM`; CAN FD safety PDUs shall be SecOC-authenticated; diagnostic privilege elevation shall use UDS `0x29` Authentication (distinct from legacy `0x27` SecurityAccess); OTA shall use signed A/B slots with rollback per UN R156 01 series. | Key non-extractability, command integrity and safe update | SEC / P0 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2 accessed 2026-12-26; `REQ-EN-SEC-002..004` | `ITP-WPT-SWE2` HSM + SecOC + `0x29` + OTA test | `UC-WPT-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-DIA-001` | SWE.1 / SWE.3 | The WPT ECU shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (alignment offsets, pairing ID hash, FOD/LOD channel states, coil/inverter temperature, field-decay confirmation, isolation resistance) and debounce/fault-counter status. | Field diagnosability and safety-case evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-WPT-SWE2` UDS `0x19` bench | `UC-WPT-004`, `UC-WPT-006` |
| `REQ-WPT-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`wpt_align`, `fod_alarm`, `lod_alarm`, `coil_temp`, `field_decay_ok`) and `0x31` RoutineControl for FOD/LOD sensor and field-decay self-tests, gated by `0x29` Authentication with pad inactive and HV contactors open (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe field emission | QM / P2 | `REQ-EN-DIA-002`, `REQ-EN-DIA-003` | `ITP-WPT-SWE2` DID/RID conformance | `UC-WPT-007` |
| `REQ-WPT-DIA-003` | SWE.1 / SWE.2 | EVCC WPT session state, TLS alert codes and EXI decode errors shall be logged as diagnostic events without storing private keys or billing secrets. | Interoperability forensics with privacy protection | QM / P2 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-DIA-003` | `ITP-WPT-SWE2` log inspection | `UC-WPT-002` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-CFG-001` | DOM / SYS.2 | `ECU-EN-WPT` shall be disabled in `VAR-CEV-001` and `VAR-CVAN-001` by default and optional/programme-gated in `VAR-PSUV-001` with explicit WPT power class (WPT1/2/3 ≤ 11.1 kVA) and Z-class ground clearance *(assumption)*. | WPT is standards-complete but low-volume; power/Z-class must be fixed before certification | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md), [D6 web evidence §5](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-CFG-001..003` | `ATP-WPT-DOM` variant matrix + conformance audit | `UC-WPT-001` |
| `REQ-WPT-CFG-002` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded WPT calibration shall inhibit resonant inverter enable. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-D *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-WPT-SWE3` config corruption injection | `UC-WPT-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-IF-001` | SYS.2 / HWE | The VA coil and DIPS auxiliary sense coils shall meet the selected SAE J2954 WPT/Z-class and ISO 5474-4:2025 compatibility class A envelope (79–90 kHz, 100–250 mm ground clearance, ±75/±100 mm XY tolerance) with shielded underbody mounting and liquid-cooled resonant inverter *(assumption)*. | Physical interoperability and EMF containment | ASIL-B *(illustrative)* / P0 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html), [IEC PAS 61980-5:2024](https://webstore.iec.ch/en/publication/64273) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-WPT-HWE` GA/VA interoperability bench | `UC-WPT-001`, `UC-WPT-002` |
| `REQ-WPT-IF-002` | SYS.2 / SWE.2 | CAN FD safety signals `wpt_align`, `fod_alarm`, `lod_alarm`, `coil_temp`, `transfer_gate`, `bms_charge_limit` shall carry E2E CRC + counter with timeout supervision *(illustrative 10–50 ms cycle)* and SecOC MAC; off-board WPT communication is mediated by `ECU-EN-ISO15118` EVCC over ISO 15118-20. | Detect corrupted/stale bus data and preserve role split | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003`, `REQ-EN-IF-004` | `ITP-WPT-SWE2` bus fault injection + EVCC role test | `UC-WPT-002`, `UC-WPT-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WPT-ENV-001` | HWE / SYS.2 | WPT charging mode shall satisfy UN R10 conducted/radiated emission and immunity plus SAE J2954 EMC and EMF exposure requirements for the selected power class, including grid-conduction tests. | Type-approval EMC and EMF compliance | QM / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [EMF exposure best-practice guide](https://iris.inrim.it/bitstream/11696/67612/1/BPG_Micev_2021.pdf) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-WPT-HWE` EMC chamber + EMF survey | `UC-WPT-002`, `UC-WPT-005` |
| `REQ-WPT-ENV-002` | HWE | 12 V WPT control electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled inverter gate release or loss of FOD/LOD inhibit. | Automotive electrical transient robustness | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-WPT-HWE` transient pulse bench | `UC-WPT-004` |
| `REQ-WPT-ENV-003` | HWE / SYS.2 | Resonant inverter and VA coil shall derate linearly above the calibrated coolant/coil ceiling *(illustrative)* and trip at overtemperature cut-off *(illustrative)*; underbody hardware shall meet ISO 16750-4 climatic loads for its mounting site *(assumption)*. | Prevent coil/inverter overheating and insulation degradation | ASIL-B / ASIL-D *(illustrative)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-WPT-HWE` thermal chamber + HIL | `UC-WPT-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001` and `MOD-EN-002` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-WPT-DOM-001`, `HAZ-EN-001` | Vehicle WPT policy, SAE J2954 / ISO 5474-4:2025 / IEC 61980 / UN R10 / ISO 6469-3 envelope, `VAR-PSUV-001` optional applicability | `ATP-WPT-DOM-001` | Vehicle acceptance on DIPS alignment, MOD/FOD/LOD, EMF exposure and HV shock protection | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 / `**Status**: Approved` |
| `SYS.1` | `REQ-WPT-SYS1-001` | Customer-visible `UC-WPT-001..007`, Safety Goal (MOD/FOD/LOD and field decay), FTTI derived from ISO 5474-4:2025 | `ATP-WPT-SYS1-001` | Vehicle HARA/SOTIF acceptance, safety-goal verification, EMF exposure report | `REQ-EN-SYS1-001`, `REQ-WPT-SAF-001` | G1 / `**Status**: Approved` |
| `SYS.2` | `SYS-WPT-SYS2-001`, `HAZ-EN-002` | G1 allocation, TSR, independent LOD comparator, E2E + SecOC, HW/SW partition | `STP-WPT-SYS2-001` | HIL: alignment sweep, FOD/LOD injection, TLS downgrade, thermal conflict, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-WPT-PER-001` | G2 / `**Status**: Approved` |
| `HWE` | `ARCH-WPT-HW-001` | VA coil, DIPS sense coils, resonant inverter, active rectifier, FOD/LOD sensor front end, comparator inhibit, cold plate, UN R10 / ISO 16750 margins | `STP-WPT-HWE-001` | GA/VA bench, EMC chamber, EMF survey, FOD/LOD trip + field-decay timing, transient pulses | `ARCH-EN-HW-001`, `REQ-WPT-ENV-001..003` | G3 / `**Status**: Approved` |
| `SWE.1` | `REQ-WPT-SWE1-001` | SSR for DIPS alignment, resonant power limit, MOD/FOD/LOD, E2E/SecOC, Dem, config CRC | `STP-WPT-SWE1-001` | SIL requirement verification with injected sensor faults, EXI decode errors | `REQ-EN-SWE1-001`, `REQ-WPT-FUN-001..003` | G3 / `**Status**: Approved` |
| `SWE.2` | `ARCH-WPT-SW-001` | AUTOSAR CP layering, 3 SWCs, RTE/VFB ports, runnable scheduling, EVCC session adapter | `ITP-WPT-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, EVCC/SECC simulator | `ARCH-EN-SW-001`, `REQ-WPT-IF-001..002` | G3 / `**Status**: Approved` |
| `SWE.3` | `MOD-WPT-SWC-001` | Per-SWC runnable and state-machine contracts, debounce, field-decay confirmation, return codes (Section 5) | `UTP-WPT-SWE3-001` | Module unit tests: boundary alignment, FOD/LOD injection, E2E CRC corruption, stubbed Dem | `MOD-EN-001` | G4 / `**Status**: Approved` |
| `SWE.4` | `MOD-WPT-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, independent inhibit, bounded loops, explicit init | `UTP-WPT-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET | `MOD-EN-002`, `REQ-WPT-SAF-003` | G5 / `**Status**: Approved` |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-WPT-DOM-001 ATP-WPT-DOM-001"] --> S1["REQ-WPT-SYS1-001 ATP-WPT-SYS1-001"]
    S1 --> S2["SYS-WPT-SYS2-001 STP-WPT-SYS2-001"]
    S2 --> HW["ARCH-WPT-HW-001 STP-WPT-HWE-001"]
    S2 --> SW1["REQ-WPT-SWE1-001 STP-WPT-SWE1-001"]
    SW1 --> SW2["ARCH-WPT-SW-001 ITP-WPT-SWE2-001"]
    SW2 --> SW3["MOD-WPT-SWC-001 UTP-WPT-SWE3-001"]
    SW3 --> SW4["MOD-WPT-CODE-001 UTP-WPT-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-WPT-DOM-001` -> `REQ-WPT-SYS1-001` -> `SYS-WPT-SYS2-001` -> `REQ-WPT-SWE1-001` -> `ARCH-WPT-SW-001` -> `MOD-WPT-SWC-001` -> `MOD-WPT-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-WPT` slice | **Status**: Approved |
| `ATP-WPT-DOM-001` <-> `REQ-WPT-DOM-001`; `ATP-WPT-SYS1-001` <-> `REQ-WPT-SYS1-001`; `STP-WPT-SYS2-001` <-> `SYS-WPT-SYS2-001`; `STP-WPT-HWE-001` <-> `ARCH-WPT-HW-001`; `STP-WPT-SWE1-001` <-> `REQ-WPT-SWE1-001`; `ITP-WPT-SWE2-001` <-> `ARCH-WPT-SW-001`; `UTP-WPT-SWE3-001` <-> `MOD-WPT-SWC-001`; `UTP-WPT-SWE4-001` <-> `MOD-WPT-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-EN-002` (TSR) -> `REQ-WPT-SAF-001..003` (SSR) -> `SWC-EN-WPT-FOD` mechanisms -> defensive guards | Safety case D6 FTA/FMEA + EMF exposure report | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `**Implements**:` directives and paired gate status

| Development artefact | `**Implements**:` directive | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-WPT-DOM-001` / `HAZ-EN-001` | `**Implements**: REQ-EN-CFG-001..003`, `UC-EN-006`, `VAR-PSUV-001` optional content | `ATP-WPT-DOM-001` | `**Status**: Approved` |
| `REQ-WPT-SYS1-001` | `**Implements**: REQ-EN-FUN-002`, `REQ-EN-SAF-003`, `UC-WPT-001..007` | `ATP-WPT-SYS1-001` | `**Status**: Approved` |
| `SYS-WPT-SYS2-001` / `HAZ-EN-002` | `**Implements**: REQ-EN-PER-001..003`, `REQ-EN-SAF-001`, `REQ-EN-SEC-001`, `REQ-EN-IF-002`, `REQ-EN-IF-004` | `STP-WPT-SYS2-001` | `**Status**: Approved` |
| `ARCH-WPT-HW-001` | `**Implements**: REQ-EN-ENV-001..004`, `REQ-EN-IF-001`, `REQ-EN-SAF-003` | `STP-WPT-HWE-001` | `**Status**: Approved` |
| `REQ-WPT-SWE1-001` | `**Implements**: REQ-EN-DIA-001..003`, `REQ-EN-SEC-002..003`, `REQ-EN-CFG-004` | `STP-WPT-SWE1-001` | `**Status**: Approved` |
| `ARCH-WPT-SW-001` | `**Implements**: REQ-EN-PER-002`, `REQ-EN-SEC-004`, `REQ-EN-IF-002` | `ITP-WPT-SWE2-001` | `**Status**: Approved` |
| `MOD-WPT-SWC-001` | `**Implements**: MOD-EN-001`, `SWC-EN-WPT-ALIGN`, `SWC-EN-WPT-RES`, `SWC-EN-WPT-FOD` | `UTP-WPT-SWE3-001` | `**Status**: Approved` |
| `MOD-WPT-CODE-001` | `**Implements**: MOD-EN-002` independent inhibit and defensive C guards | `UTP-WPT-SWE4-001` | `**Status**: Approved` |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The WPT software is partitioned into three AUTOSAR CP SWCs on the G1 safety MCU. `SWC-EN-WPT-ALIGN` owns DIPS coarse/fine alignment, GA pairing and Z-class validation. `SWC-EN-WPT-RES` owns resonant inverter frequency/phase control, active rectification and thermal derate. `SWC-EN-WPT-FOD` owns MOD/FOD/LOD sensor fusion, magnetic-field decay verification and the independent hard-wired inverter inhibit.

**Diagram 5 — End-to-end alignment, TLS 1.3 session and LOD trip** (traces `UC-WPT-001`, `UC-WPT-002`, `UC-WPT-005`, `REQ-EN-SEC-001`):

```mermaid
sequenceDiagram
    participant GA as "GA Pad And Off Board Inverter"
    participant ALN as "SWC-EN-WPT-ALIGN"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant FOD as "SWC-EN-WPT-FOD"
    participant RES as "SWC-EN-WPT-RES"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DIA as "Dem"
    GA->>ALN: "DIPS auxiliary field and pad identity"
    ALN->>ALN: "Verify Z class and +/-75 mm +/-100 mm window"
    ALN->>FOD: "alignment_ok and pairing_id"
    FOD->>FOD: "MOD FOD LOD pre check clear"
    FOD->>RES: "transfer_gate released"
    ISO->>RES: "ISO 15118-20 WPT signed schedule over TLS 1.3"
    RES->>GA: "Resonant transfer at 79 to 90 kHz illustrative band"
    Note over GA,FOD: "Fault injection: living object enters air gap"
    FOD->>RES: "Independent comparator inverter inhibit"
    RES->>GA: "Stop resonant gate drive and verify field decay"
    FOD->>SYSAFE: "Hardwired HV shutdown request"
    FOD->>DIA: "Latch LOD DTC with freeze frame and decay evidence"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-WPT-FUN-001`, `REQ-WPT-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "PAIRING DIPS And Z Class" as PAIR
    state "EVCC_AUTH TLS 1.3 WPT" as AUTH
    state "PRE_CHECK MOD FOD LOD" as PRE
    state "TRANSFER Active Resonant" as TRF
    state "DERATE Thermal Or Power" as DER
    state "FIELD_DECAY Shutdown" as DEC
    state "FAULT_SAFE Inhibit Latched" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> PAIR : "Parked over pad and DIPS detected"
    PAIR --> AUTH : "Alignment within Z class and pad paired"
    AUTH --> PRE : "TLS 1.3 mutual auth and signed schedule"
    PRE --> TRF : "MOD FOD LOD clear and BMS envelope valid"
    TRF --> DER : "Coil or inverter thermal ceiling reduced"
    DER --> TRF : "Ceiling recovered and sensors clear"
    PRE --> FLT : "MOD FOD LOD trip or isolation fault"
    TRF --> FLT : "FOD LOD E2E loss or overtemperature cut off"
    DER --> FLT : "Object detected or field decay required"
    FLT --> DEC : "Inverter gate off and field decay verification"
    DEC --> DIAG : "Decay confirmed and UDS 0x29 unlocked"
    DIAG --> PAIR : "Fault cleared and service reset"
    DEC --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-WPT-ALIGN` — DIPS Alignment, Pairing and Z-Class Validation

**Responsibility:** Processes DIPS auxiliary magnetic-field measurements, computes X/Y offset and Z-class ground clearance, authenticates GA pairing identity from the ISO 15118-20 WPT session boundary and issues `alignment_ok` only inside the certified tolerance window. Implements `REQ-WPT-FUN-001`, `REQ-WPT-PER-002`, `REQ-WPT-IF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["DIPS And Vehicle Sensors"]
        DIPS["DIPS Auxiliary Coil Receivers"]
        CLR["Ground Clearance Sensor"]
    end
    subgraph SWC["SWC-EN-WPT-ALIGN"]
        FILT["DIPS Field Demodulation"]
        XY["X Y Offset Estimator"]
        ZC["Z Class Validator"]
        PAIR["GA Pairing Identity Check"]
        GATE["Alignment Gate"]
    end
    DIPS --> FILT
    CLR --> ZC
    FILT --> XY
    XY --> GATE
    ZC --> GATE
    ISO["ECU-EN-ISO15118 Pairing ID"] --> PAIR
    PAIR --> GATE
    GATE --> OUT["RTE Port To SWC-EN-WPT-FOD"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample DIPS auxiliary field and ground clearance"] --> B{"GA pairing identity unique and authorised?"}
    B -->|"no"| Z["FAIL_SAFE alignment_ok false and inhibit transfer"]
    B -->|"yes"| C{"Ground clearance inside configured Z class 100 to 250 mm?"}
    C -->|"no"| Z
    C -->|"yes"| D["Estimate X and Y offset"]
    D --> E{"Absolute X <= 75 mm and absolute Y <= 100 mm?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Offset estimate stable across debounce window?"}
    F -->|"no"| Z
    F -->|"yes"| G["Publish alignment_ok and offset_xy"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant GA as "GA Pad DIPS Coils"
    participant RX as "DIPS Receiver Front End"
    participant EST as "X Y Offset Estimator"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant GATE as "Alignment Gate"
    participant FOD as "SWC-EN-WPT-FOD"
    GA->>RX: "Auxiliary DIPS field and pad signature"
    RX->>EST: "Demodulated channel amplitudes"
    EST->>GATE: "x_offset_mm y_offset_mm"
    ISO->>GATE: "pairing_id and WPT session state"
    GATE->>GATE: "Check Z class and +/-75 +/-100 mm tolerance"
    alt "Outside tolerance or unknown pad"
        GATE->>FOD: "alignment_ok false"
    else "Inside tolerance"
        GATE->>FOD: "alignment_ok true and pairing_id"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Pad" as ID
    state "DETECTING DIPS Field" as DET
    state "PAIRED Identity Valid" as PAI
    state "ALIGNED Inside Tolerance" as ALN
    state "ALIGN_FAULT" as ERR
    [*] --> ID
    ID --> DET : "DIPS auxiliary field detected"
    DET --> PAI : "GA pairing identity authorised"
    DET --> ERR : "Unknown pad or ambiguous signature"
    PAI --> ALN : "Z class and XY tolerance valid"
    PAI --> ERR : "Ground clearance outside Z class"
    ALN --> PAI : "Offset drift beyond tolerance"
    ALN --> ID : "Pad inactive"
    ERR --> ID : "Pad removed and fault cleared"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `dips_ch0..4`, `ground_clearance_mm`, `pairing_id` | ADC counts / mm / hash | Range + plausibility | DIPS front end, `ECU-EN-ISO15118` |
| Output | `alignment_ok`, `x_offset_mm`, `y_offset_mm`, `z_class` | bool / mm / enum | Local RTE + debounce | `SWC-EN-WPT-FOD` |
| Output | `align_fault_event` | uint16 enum | Dem event | `SWC-EN-WPT-FOD` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DipsDemodRunnable` | 20 ms *(illustrative)*, P2 | <= 200 us *(illustrative)* | Fixed-point demodulation |
| `AlignmentGateRunnable` | 100 ms *(illustrative)*, P2 | <= 120 us *(illustrative)* | Bounded debounce counter |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPT_X_TOL_MM` / `C_WPT_Y_TOL_MM` | ±75 / ±100 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 |
| `C_WPT_Z_CLASS_RANGE_MM` | Z1 100–150, Z2 140–210, Z3 170–250 | [SAE J2954 preview Table 2](https://www.avadocuments.com/preview/sae-j2954-202408.pdf) accessed 2026-12-26 |
| `C_ALIGN_DEBOUNCE_MS` | *(illustrative)* | OEM alignment calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Ambiguous DIPS signature or unknown GA | Pairing ID mismatch / channel plausibility | `alignment_ok = false`, no transfer | `U1011` WPT alignment or pairing fault *(illustrative)*; `0x19`, DID `0xF1E1` *(illustrative)* |
| XY offset beyond ±75 / ±100 mm | Offset estimator range check | Inhibit resonant gate | `U1012` WPT misalignment *(illustrative)*; `0x22` DID `0xF1E2` *(illustrative)* |
| Ground clearance outside Z class | Clearance plausibility | Inhibit resonant gate | `U1013` Z-class violation *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-WPT-RES` — Resonant Inverter, Rectification and Thermal Control

**Responsibility:** Executes the 79–90 kHz resonant inverter frequency/phase control and active rectification into the HV DC link, clamps transfer power to `min(signed ISO 15118-20 WPT schedule, BMS charge acceptance, thermal ceiling)` and executes gate-off on `transfer_gate` loss or comparator trip. Implements `REQ-WPT-FUN-002`, `REQ-WPT-PER-002..004`, `REQ-WPT-ENV-003`, `REQ-WPT-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Resonant Power Hardware"]
        GA["GA Pad Magnetic Coupling"]
        COMP["Compensation Network And VA Coil"]
        INV["Resonant Inverter And Active Rectifier"]
        CMP["Comparator Overcurrent And Overtemp Trip"]
        TEMP["Coil And Inverter Temp Sensors"]
    end
    subgraph SWC["SWC-EN-WPT-RES"]
        SYNC["Frequency And Phase Sync"]
        PWR["Power Ceiling Arbiter"]
        REG["Resonant Regulator"]
        RAMP["Slew And Gate Modulator"]
        THM["Coil Thermal Derate"]
    end
    GA --> COMP
    COMP --> INV
    TEMP --> THM
    ISO["ECU-EN-ISO15118 Signed Schedule"] --> PWR
    BMS["ECU-PT-BMS Charge Limit E2E"] --> PWR
    THM --> PWR
    FOD["SWC-EN-WPT-FOD Transfer Gate"] --> RAMP
    COMP --> SYNC
    SYNC --> REG
    PWR --> REG
    REG --> RAMP
    RAMP -->|"PWM frequency phase"| INV
    CMP -->|"hardware independent inhibit"| INV
    INV -->|"HV DC link"| HVJB["ECU-PT-HV-JB"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Resonant Task Start Illustrative"] --> B{"transfer_gate from SWC-EN-WPT-FOD true?"}
    B -->|"no"| Z["FAIL_SAFE Zero PWM duty and disable resonant inverter"]
    B -->|"yes"| C{"E2E and ADC plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute P_ref min signed schedule BMS thermal"]
    D --> E{"Frequency and phase locked in 79 to 90 kHz band?"}
    E -->|"no"| Z
    E -->|"yes"| F{"Coil and inverter temperature within limits?"}
    F -->|"no"| Y["Apply linear thermal derate then trip at cut off"]
    F -->|"yes"| G["Release bounded frequency phase commands"]
    Y --> H{"Cut off threshold exceeded?"}
    H -->|"yes"| Z
    H -->|"no"| G
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant BMS as "ECU-PT-BMS"
    participant PWR as "Power Ceiling Arbiter"
    participant REG as "Resonant Regulator"
    participant FOD as "SWC-EN-WPT-FOD"
    participant INV as "Resonant Inverter"
    ISO->>PWR: "Signed WPT power schedule TLS 1.3"
    BMS->>PWR: "bms_charge_limit E2E SecOC"
    PWR->>REG: "p_ref_clamped and thermal_derate"
    FOD->>REG: "transfer_gate true"
    REG->>INV: "Frequency phase and PWM via MCAL"
    alt "Comparator trip or FOD LOD inhibit"
        FOD->>INV: "Independent hardware gate off"
        FOD->>PWR: "transfer_gate false"
        INV->>INV: "Field decay verification"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "SYNC_LOCKED Frequency Capture" as SYN
    state "TRANSFERRING Regulated" as TRF
    state "DERATE Thermal Or Schedule" as DER
    state "TRIPPED Comparator Or FOD" as TRIP
    [*] --> INH
    INH --> SYN : "transfer_gate true and DIPS aligned"
    SYN --> TRF : "Frequency phase locked and current zero"
    TRF --> DER : "Thermal or signed schedule ceiling reduced"
    DER --> TRF : "Ceiling recovered and ramp complete"
    TRF --> INH : "Session complete and field decay confirmed"
    SYN --> TRIP : "Comparator or sync fault"
    TRF --> TRIP : "FOD LOD or comparator or E2E loss"
    DER --> TRIP : "Thermal cut off"
    TRIP --> INH : "Fault cleared and field decay verified"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `va_current`, `va_voltage`, `hv_dc_v`, `coil_temp`, `inverter_temp` | A / V / degC, 12-bit ADC scaled | ADC plausibility + comparator backup | MCAL ADC / temperature sensors |
| Input | `signed_wpt_power_kw`, `bms_charge_limit_a`, `thermal_ceiling_kw`, `transfer_gate` | kW / A / kW / bool | E2E + SecOC + range check | `ECU-EN-ISO15118`, `ECU-PT-BMS`, `SWC-EN-WPT-FOD` |
| Output | `pwm_freq_khz`, `pwm_phase`, `hv_dc_v`, `coil_temp` | kHz / deg / V / degC | Bounded slew + comparator backup | Resonant inverter / CAN FD E2E (`REQ-WPT-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ResonantControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)* | Dedicated safety core, no Ethernet wait |
| `ThermalDerateRunnable` | 20 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Fixed-point thermal map |

| Calibration item | Value | Status |
|---|---|---|
| `C_WPT_FREQ_BAND_KHZ` | 79–90 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) accessed 2026-12-26 |
| `C_WPT_POWER_CLASS_KVA` | WPT1 3.7 / WPT2 7.7 / WPT3 11.1 | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408) accessed 2026-12-26 |
| `C_WPT_DERATE_START_C` | *(illustrative, coil/inverter supplier calibration)* | `REQ-WPT-ENV-003` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VA coil or resonant current sensor plausibility fault | Redundant current sum + range check | Gate off + field decay | `U2011` WPT current plausibility *(illustrative)*; `0x19`, DID `0xF1E3` *(illustrative)* |
| Resonant inverter overcurrent / DC-link overvoltage | ADC + independent comparator | Hardware inhibit | `U2012` Resonant inverter trip *(illustrative)*; `0x31` inverter self-test |
| Coil or inverter overtemperature | Dual temperature sensors | Linear derate then latch-off | `U2013` WPT overtemperature *(illustrative)* |
| Frequency lock loss | Sync monitor | Inhibit gate, verify field decay | `U2014` Resonant sync lost *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-WPT-FOD` — MOD/FOD/LOD, Field Decay and Diagnostics

**Responsibility:** Independent G1/G4 safety supervisor fusing MOD, FOD and LOD sensor channels, driving the comparator-based hardware inverter inhibit and `ECU-SY-SAFE` request, verifying magnetic-field decay before permitting restart, and owning Dem/UDS, `0x29` Authentication boundary, SecOC freshness and authenticated OTA staging. Implements `REQ-WPT-SAF-001..003`, `REQ-WPT-PER-001`, `REQ-WPT-FUN-003`, `REQ-WPT-SEC-001..002`, `REQ-WPT-DIA-001..003`, `REQ-WPT-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Independent Safety Sensors"]
        MOD["Metal Object Detection Coils"]
        FODS["Foreign Object Thermal And Inductive Channel"]
        LODS["Living Object Detection Channel"]
        FLD["Residual Magnetic Field Sensor"]
        CMP["Comparator Hardware Inhibit"]
    end
    subgraph SWC["SWC-EN-WPT-FOD"]
        FUSE["MOD FOD LOD Sensor Fusion"]
        DECAY["Field Decay Verifier"]
        INH["Dual Inverted Inhibit Latch"]
        E2E["E2E And SecOC Monitor"]
        DEM["Dem And UDS 0x29 Boundary"]
        CFG["Config CRC And OTA Staging"]
    end
    MOD --> FUSE
    FODS --> FUSE
    LODS --> FUSE
    FLD --> DECAY
    ALN["SWC-EN-WPT-ALIGN"] --> FUSE
    BMS["ECU-PT-BMS Envelope"] --> FUSE
    FUSE --> INH
    DECAY --> INH
    E2E --> INH
    INH -->|"hardwired inverter inhibit and shutdown"| RES["SWC-EN-WPT-RES And ECU-SY-SAFE"]
    CMP -->|"independent comparator inhibit"| RES
    INH --> DEM
    CFG --> INH
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Continuous MOD FOD LOD supervision"] --> B{"Any MOD FOD LOD channel active?"}
    B -->|"yes"| Z["FAIL_SAFE Comparator inverter inhibit and field decay verification"]
    B -->|"no"| C{"Alignment and BMS and isolation predicates valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"E2E SecOC and dual inverted inhibit storage consistent?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Restart requested after prior trip?"}
    E -->|"yes"| F{"Magnetic field decay confirmed below threshold?"}
    F -->|"no"| Z
    F -->|"yes"| G["Release transfer_gate"]
    E -->|"no"| G
    Z --> DEC["Verify field decay and latch DTC with freeze frame"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "MOD FOD LOD Sensors"
    participant FUSE as "Sensor Fusion"
    participant INH as "Inhibit Latch"
    participant RES as "SWC-EN-WPT-RES"
    participant FLD as "Field Decay Sensor"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DEM as "Dem"
    SENS->>FUSE: "MOD FOD LOD channel states E2E"
    FUSE->>INH: "All clear request"
    INH->>RES: "transfer_gate true"
    Note over SENS,INH: "Fault injection: metal object enters field"
    SENS->>FUSE: "FOD channel active"
    FUSE->>INH: "Trip request"
    INH->>RES: "Hardwired inverter gate off"
    INH->>SYSAFE: "Hardwired HV shutdown request"
    FLD->>INH: "Field decay below threshold confirmation"
    INH->>DEM: "Latch FOD DTC with decay evidence"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "SUPERVISING Clear" as SUP
    state "TRIP_PENDING Debounce" as PEN
    state "INHIBITED Gate Off" as INH
    state "DECAY_VERIFY Field Measurement" as DEC
    state "SERVICE UDS Session" as DIAG
    [*] --> SUP
    SUP --> PEN : "MOD FOD LOD or E2E anomaly"
    PEN --> SUP : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate LOD"
    INH --> DEC : "Inverter gate off and field sensing"
    DEC --> INH : "Field above decay threshold"
    DEC --> DIAG : "Decay confirmed and UDS 0x29 unlocked"
    DIAG --> SUP : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_ch`, `fod_ch`, `lod_ch`, `residual_field`, `align_ok`, `bms_charge_limit` | bool / ADC / enum / A | Independent sensor channels + dual-sense | MOD/FOD/LOD hardware, `ALIGN`, `ECU-PT-BMS` |
| Input | `tls_state`, `wpt_session_authorisation`, `config_item` | enum / bool / CRC struct | TLS 1.3 for `-20`, TLS 1.2 for `-2`, CRC + version | `ECU-EN-ISO15118`, `ECU-SY-BOOT` |
| Output | `transfer_gate`, `hardwired_inhibit`, `shutdown_req` | bool / discrete / discrete | Dual-inverted storage + comparator | `SWC-EN-WPT-RES`, `ECU-SY-SAFE` |
| Output | `fod_lod_fault_event`, `field_decay_ok`, `security_event` | uint16 enum + freeze frame / bool | Dem event, no secrets | Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModFodLodRunnable` | 2 ms *(illustrative)*, highest priority | <= 200 us *(illustrative)* | Independent from RES core |
| `FieldDecayRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Blocking restart until confirmed |

| Calibration item | Value | Status |
|---|---|---|
| `C_FOD_LOD_FTTI_MS` | *(to be derived from ISO 5474-4:2025 field-decay and EMF safety case; NOT a fixed 50 ms figure)* | Closes `G-D6-02` |
| `C_FIELD_DECAY_THRESHOLD` | *(illustrative, EMF survey dependent)* | ISO 5474-4:2025 / SAE J2954 EMF limits |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| MOD/FOD metal object detected | Dedicated sensor channel + comparator | Inverter inhibit + field decay | `U3011` WPT FOD trip *(illustrative)*; `0x19`, DID `0xF1E4` *(illustrative)* |
| LOD living object detected | Independent LOD channel | Immediate inhibit + hard-wired shutdown + field decay | `U3012` WPT LOD trip *(illustrative)*; `0x19` with decay evidence |
| Field decay not confirmed | Residual magnetic field sensor | Block restart and keep inhibit latched | `U3013` Field decay failure *(illustrative)*; `0x31` decay self-test |
| ISO 15118-20 over TLS 1.2 / plaintext | TLS version + namespace check | Reject WPT session, no transfer gate | `U3014` TLS downgrade blocked *(illustrative)*; `0x19` security event |
| Config CRC / version invalid | CRC32 + monotonic counter | Inhibit resonant inverter | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot / signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed WPT transfer gate */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    bool     mod_clear;
    bool     fod_clear;
    bool     lod_clear;
    bool     aligned;
    bool     field_decayed;
    bool     e2e_valid;
    bool     inhibit_storage_ok;
} WptSafetyInputsType;

/* Returns true only when every independent safety predicate is satisfied. */
bool Wpt_ReleaseTransferGate(const WptSafetyInputsType *in)
{
    bool release = false;

    if (in != NULL) {
        release = in->mod_clear && in->fod_clear && in->lod_clear &&
                  in->aligned && in->field_decayed && in->e2e_valid &&
                  in->inhibit_storage_ok;
    }
    return release; /* any NULL or false input -> false (fail-closed) */
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..003`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `ALIGN` | DIPS pairing or signature invalid | `alignment_ok = false` | `0x19`, DID `0xF1E1` |
| `U1012` | `ALIGN` | XY offset beyond ±75 / ±100 mm | Transfer inhibited | `0x19`, `0x22` DID `0xF1E2` |
| `U1013` | `ALIGN` | Ground clearance outside Z class | Transfer inhibited | `0x19` |
| `U2011` | `RES` | VA coil current plausibility fault | Gate off + field decay | `0x19`, DID `0xF1E3` |
| `U2012` | `RES` | Resonant inverter overcurrent / DC-link overvoltage | Hardware inhibit | `0x31` inverter self-test |
| `U2013` | `RES` | Coil or inverter overtemperature | Derate then latch-off | `0x19` with freeze frame |
| `U2014` | `RES` | Resonant frequency / phase lock lost | Inhibit gate + field decay | `0x19` |
| `U3011` | `FOD` | MOD/FOD metal object detected | Inverter inhibit + field decay | `0x19`, DID `0xF1E4` |
| `U3012` | `FOD` | LOD living object detected | Hardwired shutdown + field decay | `0x19` with decay evidence |
| `U3013` | `FOD` | Magnetic-field decay not confirmed | Restart blocked | `0x31` field decay self-test |
| `U3014` | `FOD` | ISO 15118-20 offered over TLS 1.2 / plaintext | WPT session rejected | `0x19` security event |
| `U4011` | `FOD` | Variant coding CRC / version invalid | Inverter inhibited | `0x2E`, `0x22` |
| `U2101` | `FOD` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `< 50 ms FOD trip` in the 01c D6 baseline | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) defines on-board MF-WPT functional and safety requirements; [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408) and [FOD review](https://www.mdpi.com/2079-9292/9/5/805) require MOD/FOD/LOD throughout transfer with shutdown and field-decay verification on LOD trigger (accessed 2026-12-26). | `G-D6-02`: the 50 ms figure is *(illustrative)* and **not normative**; `C_FOD_LOD_FTTI_MS` must be derived from the ISO 5474-4:2025 field-decay and EMF-exposure safety case, sensor latency and inverter decay time, not copied from a fixed table. |
| ISO 5474-4:2025 vs ISO 19363:2020 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) (published 2025-03-11) supersedes withdrawn ISO 19363:2020; [catalog preview](https://ecommerce.sist.si/catalog/standards/iso/81a061c1-0633-4284-8ef8-39a3ef1e5a97/iso-5474-4-2025) gives compatibility class A 79–90 kHz, ground clearance 100–250 mm, x ±75 mm, y ±100 mm, up to 11.1 kW (accessed 2026-12-26). | All vehicle-side safety and compatibility requirements must cite ISO 5474-4:2025; off-board SAE J2954 / IEC 61980 conformance is a separate GA deliverable. |
| Power classes, Z-classes, DIPS alignment and efficiency | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [preview Table 2](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), [SAE DIPS blog](http://sae.org/blog/J2954-WPT-DIPS-taskforce-gp-1) and [EMF best-practice guide](https://iris.inrim.it/bitstream/11696/67612/1/BPG_Micev_2021.pdf) (accessed 2026-12-26): WPT1 3.7 / WPT2 7.7 / WPT3 11.1 kVA; Z1 100–150, Z2 140–210, Z3 170–250 mm; ±75/±100 mm XY; DIPS alignment; WPT3 Class I minimum efficiency 85 % centered / 80 % in tolerance. | `REQ-WPT-FUN-001`, `REQ-WPT-PER-004` and `SWC-EN-WPT-ALIGN` use sourced values; production volume remains low/optional, so `VAR-PSUV-001` WPT is programme-gated rather than baseline. |
| ISO 15118-20 EVCC/SECC TLS split | [ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]` and [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) (accessed 2026-12-26): EVCC = TLS client; TLS 1.3 mutual X.509 mandatory for `-20` including WPT; TLS 1.2 only for `-2`. | `ECU-EN-ISO15118` terminates the WPT application session on `HPC-CENTRAL`; `ECU-EN-WPT` consumes bounded signed schedules and never claims the SECC role or enforces LOD from TLS state. |
| HV shock protection and EMF | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) fix >= 100 ohm/V DC and >= 500 ohm/V AC isolation and de-energization floors; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) extends UN R10 07 series immunity to 6 GHz (accessed 2026-12-26). | ISO 15118-20 governs the signalling session, not shock or EMF limits; `REQ-WPT-SAF-001` and `REQ-WPT-ENV-001` anchor safety in ISO 6469-3, UN R100, ISO 5474-4:2025 and UN R10. |

**Open calibration ledger:** (1) WPT go/no-go per variant and power/Z-class selection; (2) FOD/LOD sensor architecture, detection thresholds and FTTI derived from ISO 5474-4:2025 field-decay and EMF exposure assessment; (3) DIPS pairing identity binding to the ISO 15118-20 WPT session; (4) coil/inverter derate and liquid-cold-plate thermal map; (5) GA/VA interoperability test matrix across WPT1/2/3 and ±75/±100 mm tolerance; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- ISO 5474-4:2025 — Electrically propelled road vehicles — Functional and safety requirements for power transfer between vehicle and external electric circuit — Part 4: Magnetic field wireless power transfer: https://www.iso.org/standard/81300.html ; catalog preview https://ecommerce.sist.si/catalog/standards/iso/81a061c1-0633-4284-8ef8-39a3ef1e5a97/iso-5474-4-2025 (accessed 2026-12-26)
- SAE J2954_202408 — Wireless Power Transfer for Light-Duty Plug-in/Electric Vehicles and Alignment Methodology: https://www.sae.org/standards/content/j2954_202408 ; preview https://www.avadocuments.com/preview/sae-j2954-202408.pdf ; SAE DIPS overview http://sae.org/blog/J2954-WPT-DIPS-taskforce-gp-1 (accessed 2026-12-26)
- IEC PAS 61980-5:2024 — Electric vehicle wireless power transfer systems — Part 5: Dynamic WPT: https://webstore.iec.ch/en/publication/64273 (accessed 2026-12-26)
- MDPI Electronics — Foreign-Object Detection review for EV WPT: https://www.mdpi.com/2079-9292/9/5/805 (accessed 2026-12-26)
- INRiM — Best practice guide for the assessment of EMF exposure from vehicle WPT systems: https://iris.inrim.it/bitstream/11696/67612/1/BPG_Micev_2021.pdf (accessed 2026-12-26)
- ISO 15118-20:2022 — Vehicle to grid communication interface — Part 20: https://www.iso.org/standard/77845.html ; public copy with `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026: https://www.iso.org/standard/87920.html ; CharIN TLS implementation guide: https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrical safety (100 ohm/V DC, 500 ohm/V AC, de-energization): https://www.iso.org/standard/81746.html ; UN Regulation No. 100 Rev.3: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)

