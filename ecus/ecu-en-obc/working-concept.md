# ECU-EN-OBC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept

`ECU-EN-OBC` performs **AC-to-DC onboard energy conversion with power-factor correction (PFC)** for Mode 2 / Mode 3 conductive charging, and acts as the local execution authority for ISO 15118-20 `AC` and `AC_BPT` (bidirectional power transfer) sessions. It is the G1 hard real-time endpoint of the charging energy path: it samples AC phase currents, DC-link voltage, isolation resistance, ground-fault/leakage current, coolant and power-module temperatures directly on local ADCs, runs the PFC and AC/DC current-control loops at a fixed task cadence *(illustrative)*, and can disable its own gate drivers without Ethernet, HPC or diagnostic availability.

Defence in depth is enforced by a **multi-party enable gate**: `ECU-EN-CCM` (G2, `ZCU-RR`) validates control-pilot (CP) state and proximity (PP) coding; `ECU-EN-ISO15118` (G3, `HPC-CENTRAL`) negotiates the ISO 15118-20 TLS 1.3 mutual-authentication session and signed energy-transfer schedule; `ECU-PT-BMS` supplies the cell-level charge acceptance envelope; `ECU-PT-HV-JB` owns contactor actuation and isolation supervision; `ECU-SY-SAFE` can assert a hard-wired HV shutdown. `ECU-EN-OBC` never enables its power stage on a single message: all pilot, authorisation, BMS envelope, HVIL, isolation and thermal gates must agree before PWM is released. This matches the D6 baseline gate chain and the ISO 15118-20 boundary where EVCC/SECC messaging is *not* a safety mechanism ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26).

IEC 61851-1:2017 defines the CP PWM and proximity circuits referenced by IEC 62196-2/-3: 1 kHz nominal CP PWM with a (1 ± 5) kHz detection window, and duty-cycle-to-current mapping of `D x 0.6 A` for 10 %..85 %, `(D - 64) x 2.5 A` for 85 %..96 %, 80 A for 96 %..97 %, and 0 A outside the valid range; a 5 % duty cycle requires digital communication (ISO/IEC 15118 series or IEC 61851-24) before energy supply ([IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf), accessed 2026-12-26). IEC 62196-2:2025 covers AC accessories up to 480 V AC, 63 A three-phase or 70 A single-phase in an ambient range of -30 °C to +40 °C, with CP on contact 6 and PP/CS on contact 7 for configuration types 2/3/4 ([IEC 62196-2:2025](https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf), accessed 2026-12-26).

**Diagram 1 — ECU context and energy / control path** (traces `REQ-EN-FUN-001`, `REQ-EN-FUN-002`, `REQ-EN-IF-001..004`):

```mermaid
flowchart LR
    subgraph EXT["External Energy And Station"]
        EVSE["EVSE AC Supply And SECC"]
        GRID["AC Load Or Grid For AC_BPT"]
    end
    subgraph G2["G2 ZCU-RR Regional I O"]
        CCM["ECU-EN-CCM CP PP Lock HVIL"]
    end
    subgraph G3["G3 HPC-CENTRAL"]
        ISO["ECU-EN-ISO15118 EVCC TLS 1.3"]
        TSUP["ECU-EN-TSUP Thermal Arbiter"]
    end
    subgraph G1["G1 EDGE-LOCAL OBC Safety Island"]
        OBC["ECU-EN-OBC"]
        PFC["SWC-EN-OBC-PFC"]
        SAFE["SWC-EN-OBC-SAFE"]
        EVCC["SWC-EN-OBC-EVCC"]
        DIA["SWC-EN-OBC-DIA"]
        POW["SiC PFC And AC DC Stage"]
    end
    subgraph G4["G4 Independent Supervisor"]
        HVJB["ECU-PT-HV-JB Contactors"]
        BMS["ECU-PT-BMS Cell Envelope"]
        SYSAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    EVSE -->|"L1 L2 L3 N PE CP PP"| CCM
    EVSE -->|"AC power over inlet"| POW
    CCM -->|"cp_state pp_state hvil_state CAN FD E2E"| OBC
    ISO <-->|"V2GTP IPv6 EXI over TLS 1.3"| EVCC
    EVCC -->|"session limits and auth gate"| PFC
    BMS -->|"bms_charge_limit cell_t_max"| SAFE
    TSUP -->|"derate_ceiling"| PFC
    OBC --> PFC
    OBC --> SAFE
    OBC --> DIA
    PFC -->|"PWM gate commands"| POW
    SAFE -->|"independent gate disable"| POW
    SAFE -->|"hardwired shutdown request"| SYSAFE
    SYSAFE --> HVJB
    POW -->|"HV DC link"| HVJB
    HVJB --> BMS
    POW <-->|"AC_BPT reverse transfer"| GRID
```

### 1.2 Placement gate decision G1–G5

`ECU-EN-OBC` is anchored at **G1** because its current-control loop, ground-fault detection and gate-driver inhibit must remain functional when Ethernet, HPC and zonal gateways are unavailable. G2 supplies CP/PP and regional eFuse status; G3 supplies the ISO 15118-20 application session and thermal arbitration; G4 provides independent contactor/isolation cross-check and hard-wired shutdown; G5 is the module/code realisation on the lockstep safety MCU. The gate chain is shown in Diagram 2.

**Diagram 2 — Placement gates G1–G5 and HV-enable authority chain** (traces `SYS-EN-001`, `REQ-EN-SAF-001`, `REQ-EN-PER-001`):

```mermaid
flowchart TD
    A["G0 Vehicle Intent And Variant Coding"] --> B["G2 ZCU-RR ECU-EN-CCM CP PP Lock HVIL"]
    B --> C["G3 HPC-CENTRAL ECU-EN-ISO15118 TLS 1.3 Mutual Auth"]
    C --> D["G3 HPC-CENTRAL ECU-EN-TSUP Thermal Derate Ceiling"]
    D --> E["G4 ECU-PT-BMS Cell Envelope And ECU-PT-HV-JB Isolation"]
    E --> F{"G1 ECU-EN-OBC Local Gate Chain All Valid?"}
    F -->|"no"| G["Gate Driver Inhibit And Hardwired Shutdown To ECU-SY-SAFE"]
    F -->|"yes"| H["G1 PFC And AC DC Current Loop Released"]
    H --> I["G4 Independent Contactor And Isolation Cross-Check"]
    I -->|"trip"| G
    I -->|"ok"| J["G5 Lockstep MCU Runnable And MISRA C Guard"]
    J --> K["Continuous Local Monitoring At 1 ms Illustrative"]
    K --> F
```

### 1.3 Host, SoC class, software stack and power / thermal envelope

| Aspect | Allocation | Evidence / calibration status |
|---|---|---|
| Host / placement | `EDGE-LOCAL`, physically adjacent to the charge inlet and HV junction box; liquid cold plate | [D6 baseline](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md); catalogued as `EDGE-LOCAL` |
| SoC / MCU class | Dual-core lockstep 32-bit automotive safety MCU with HSM, local ADC/Sigma-Delta, comparator-based hardware trip, isolated gate-driver SPI; **no vendor product named** *(illustrative class)* | Derived from G1 hard real-time + ASIL-D safety goal; matches catalogue `MCU + SiC power stage` |
| Power stage | SiC totem-pole PFC + isolated AC/DC full-bridge / DC-link stage, HV filter, reinforced HV/LV galvanic barrier *(illustrative topology)* | Catalogue `MCU + SiC power stage`; consistent with [D6 hardware map](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| Software stack | AUTOSAR Classic Platform on the G1 safety MCU: MCAL (ADC, PWM, GTIM, SPI, CAN FD), E2E protection, SecOC, Dem/Dcm, WdgM, RTE/VFB, SWCs in Section 5; SOME/IP + signal-to-service translation only at the G3 boundary to `ECU-EN-ISO15118` | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 1–2; `REQ-EN-IF-002..004` |
| Transfer envelope | 3.7–11 kW AC transfer, 20–40 W control electronics *(illustrative)*; inlet ratings bounded by IEC 62196-2:2025 (<= 480 V AC, <= 63 A 3-phase, <= 70 A 1-phase) | D6 baseline 3.7–11 kW *(illustrative)*; IEC 62196-2:2025 ratings sourced above |
| Standby / quiescent | < 0.1 W equivalent LV draw when parked *(assumption)* | D6 baseline `REQ-EN-PER-004` |
| Thermal envelope | Liquid cold plate; linear derate above 65 °C coolant *(illustrative)*; hardware overtemperature cut-off *(illustrative)*; ambient qualification per ISO 16750-4 for underbody/charge-port mounting *(assumption)* | D6 baseline line 247 and `REQ-EN-ENV-003..004`; [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26 |
| EMC / transients | UN R10 conducted and radiated emission/immunity while connected to AC supply and during `AC_BPT` export; ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4, 5a/5b | `REQ-EN-ENV-001..002`; [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf), [ISO 16750-2:2023](https://standards.iteh.ai/catalog/standards/iso/6ba3ffbe-bac2-4715-bdae-3e78e92681e5/iso-16750-2-2023) accessed 2026-12-26 |
| Isolation / shock | >= 500 ohm/V for AC HV bus to chassis (galvanically separated AC/DC buses), >= 100 ohm/V for DC HV bus; IPXXD in passenger/luggage compartment, IPXXB elsewhere; <= 60 V DC or <= 30 V AC rms within 1 s after connector separation under the R100 connector exception | [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) paras 5.1.1.1, 5.1.1.2, 5.1.3.1, accessed 2026-12-26 |
| Safety scope note | Electric shock, fire, heat and energy-release hazards are excluded from ISO 26262 unless directly caused by malfunctioning E/E behaviour; therefore electrical-safety compliance is anchored in UN R100 and IEC 61851-1, while ISO 26262 governs the E/E malfunctioning behaviour that can violate those limits | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) Scope, accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | OBC presence and power class | Bidirectional / protocol content | Calibration status |
|---|---|---|---|
| `VAR-CEV-001` (Compact EV) | Enabled, single 3-phase or 1-phase 3.7–11 kW class *(illustrative)* | `AC` + ISO 15118-20 PnC; `AC_BPT` disabled by default *(assumption)* | [D6 `REQ-EN-CFG-001`](../domains/06-energy-charging-thermal.md) |
| `VAR-PSUV-001` (Premium SUV) | Enabled, 11 kW 3-phase plus redundant thermal sensing *(illustrative)* | `AC_BPT` enabled with signed dispatch, regional grid-code parameters, `ECU-EN-V2L` coordination | `REQ-EN-CFG-002`; [ISO 15118-20/Amd 1](https://www.iso.org/standard/87920.html) accessed 2026-12-26 |
| `VAR-CVAN-001` (Commercial van) | Enabled, fleet-duty 1-phase/3-phase derated thermal profile *(assumption)* | AC Mode 3 + ISO 15118-20 `AC`; PnC contract-certificate provisioning optional *(assumption)* | `REQ-EN-CFG-003`; `VAR-CVAN-001` variant baseline |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration inhibits HV enable (`REQ-EN-CFG-004`).

---
