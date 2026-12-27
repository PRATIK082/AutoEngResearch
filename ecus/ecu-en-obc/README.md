# ECU-EN-OBC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-obc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md).

# ECU-EN-OBC — On-Board Charger Deep V-Model Dossier

**Canonical ID:** `ECU-EN-OBC` · **Catalogue entry:** `USER-50`, `Onboard Charger ECU`  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `EDGE-LOCAL` / gate `G1` (with `G4` hard-wired safety supervision)  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Baseline:** [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)  
**Method:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

> **Calibration rule:** Every ASIL, FTTI, cadence, voltage, current, power, temperature, memory or threshold value not quoted from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, ISO 15118-20 interop testing and UN R100 type approval. ASIL is an attribute of a safety goal and its derived requirements, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); `ASIL-D (HV safety)` in the catalogue is treated as the highest allocated safety-goal integrity for the OBC safety path.

---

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

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenario IDs in `../domains/06-energy-charging-thermal.md` and allocate to the SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | OBC SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-OBC-001` AC Mode 3 scheduled home charge | Plug connected, CP state B/C with valid duty cycle, PP coding valid, HVIL closed, BMS envelope valid | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-HV-JB`, `ECU-PT-BMS`, `ECU-EN-TSUP` | `EVCC` -> `PFC` -> `SAFE` | PFC-corrected AC/DC transfer at min(CP limit, BMS limit, thermal ceiling); `SCN-EN-AC-001`, `UC-EN-001` |
| `UC-OBC-002` ISO 15118-20 Plug & Charge authenticated session | CP 5 % duty cycle indicating digital communication required, TLS 1.3 mutual X.509 auth, HSM certificate chain | `ECU-EN-ISO15118`, `ECU-SY-HSM`, `ECU-EN-CCM`, `ECU-EN-OBC` | `EVCC` -> `DIA` -> `PFC` | Contract certificate authorised, signed `AC` session schedule mapped to local current ceiling; `UC-EN-003` |
| `UC-OBC-003` Dynamic CP duty-cycle reduction during charging | EVSE lowers PWM duty cycle dynamically (load management) | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-BMS` | `SAFE` -> `PFC` -> `DIA` | AC current ramp-down within the IEC 61851-1 Table A.6 response sequence; no overcurrent trip; `REQ-EN-FUN-001` |
| `UC-OBC-004` AC_BPT bidirectional home / grid export | `VAR-PSUV-001`, SECC supports `AC_BPT`, signed dispatch, anti-islanding gate, grid-code variant active | `ECU-EN-ISO15118`, `ECU-EN-V2L`, `ECU-EN-OBC`, `ECU-PT-BMS`, `ECU-SY-HSM` | `EVCC` -> `SAFE` -> `PFC` -> `DIA` | Reverse AC transfer within signed limit; hard trip on islanding or reverse-power interlock loss; `UC-EN-004`, `REQ-EN-CFG-002` |
| `UC-OBC-005` Isolation / ground-fault / HVIL trip and safe state | Isolation resistance falls below R100-derived trip threshold *(illustrative)*, HVIL opens, or residual current exceeds threshold *(illustrative)* | `ECU-EN-OBC`, `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ECU-PT-BMS` | `SAFE` -> `PFC` -> `DIA` | Gate drivers disabled and hard-wired HV shutdown asserted within FTTI < 20 ms *(illustrative)*, DTC latched; `REQ-EN-SAF-001`, `REQ-EN-PER-001` |
| `UC-OBC-006` Thermal derate and coolant-plausibility fallback | Coolant temperature above calibrated derate ceiling or pump stall detected by `ECU-EN-COOLP` | `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-OBC`, `ECU-PT-BMS` | `SAFE` -> `PFC` -> `DIA` | Linear power derate, then safe-state trip at cut-off; freeze frame recorded; `REQ-EN-ENV-003`, `REQ-EN-FUN-003` |
| `UC-OBC-007` Authenticated OTA staging and rollback | PARK, IG_OFF, HV contactors open, SOC >= 30 % *(illustrative)*, 12 V >= 12.4 V *(illustrative)* | `ECU-SY-BOOT`, `ECU-SY-HSM`, `ECU-EN-OBC` | `DIA` -> `SAFE` | A/B slot switch with HSM signature check; on failure restore prior verified slot and hold power stage disabled, latch `U2101` *(illustrative)*; `REQ-EN-SEC-004` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-OBC-001..007`, `REQ-EN-FUN-001..004`):

```mermaid
flowchart TD
    U1["UC-OBC-001 Mode 3 Scheduled Charge"] --> EVCC["SWC-EN-OBC-EVCC"]
    U2["UC-OBC-002 ISO 15118-20 PnC"] --> EVCC
    U4["UC-OBC-004 AC_BPT Export"] --> EVCC
    U3["UC-OBC-003 Dynamic CP Limit"] --> SAFE["SWC-EN-OBC-SAFE"]
    U5["UC-OBC-005 Isolation HVIL Trip"] --> SAFE
    U6["UC-OBC-006 Thermal Derate"] --> SAFE
    U7["UC-OBC-007 OTA And Rollback"] --> DIA["SWC-EN-OBC-DIA"]
    EVCC --> PFC["SWC-EN-OBC-PFC"]
    SAFE -->|"trip or derate"| PFC
    DIA -->|"config and diag gate"| SAFE
    PFC --> HW["SiC PFC And AC DC Stage"]
    SAFE -->|"hardwired inhibit"| HW
    DIA --> DEM["Dem Dcm And SecOC"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each requirement row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefact IDs are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-OBC` shall accept AC energy only when CP state, PP current coding, HVIL, BMS charge limit and EVSE current limit are simultaneously valid, with the CP limit derived from IEC 61851-1 Table A.8 (`D x 0.6 A` for 10 %..85 %, `(D - 64) x 2.5 A` for 85 %..96 %, 80 A for 96 %..97 %, 0 A otherwise) and frequency inside (1 ± 5) kHz. | Prevent energising an unlatched or incompatible connector; standard current-limit derivation | ASIL-D *(illustrative)* / P0 | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) accessed 2026-12-26; `REQ-EN-FUN-001`, `REQ-EN-IF-001` | `ATP-OBC-SYS1`, `STP-OBC-SYS2` CP sweep bench + HIL | `UC-OBC-001`, `UC-OBC-003` |
| `REQ-OBC-FUN-002` | SYS.1 / SWE.1 | The OBC gateway shall support ISO 15118-20 `AC` (ServiceID 1) and, for `VAR-PSUV-001`, `AC_BPT` (ServiceID 5), relaying EXI-encoded V2GTP/IPv6 session limits from `ECU-EN-ISO15118` into the local converter ceiling without ever closing a contactor directly. | Standardised bidirectional contract and separation of safety authority | ASIL-B *(illustrative)* / P1 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `REQ-EN-FUN-002`, `REQ-EN-IF-004` | `STP-OBC-SWE1` EVCC/SECC simulator interop | `UC-OBC-002`, `UC-OBC-004` |
| `REQ-OBC-FUN-003` | SYS.2 / SWE.1 | The PFC and AC/DC stage shall regulate DC-link voltage and AC phase currents to unity power factor *(assumption target > 0.98 at rated load)* while enforcing `min(CP_limit, EVSE_digital_limit, BMS_limit, thermal_ceiling)` as the single current reference. | Deterministic single-authority current limiting | ASIL-D *(illustrative)* / P0 | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) accessed 2026-12-26; `REQ-EN-FUN-001`, `MOD-EN-OBC-CTRL` | `ITP-OBC-SWE2`, `UTP-OBC-SWE3` closed-loop SIL/HIL | `UC-OBC-001`, `UC-OBC-006` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-PER-001` | SYS.2 / HWE | Isolation fault, ground-fault and HVIL detection plus gate-driver inhibit shall complete within FTTI < 20 ms *(illustrative)* with zero dependence on Ethernet or HPC availability. | G1 hard real-time local safety loop | ASIL-D *(illustrative)* / P0 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) G1; `REQ-EN-PER-001`, `REQ-EN-SAF-001` | `STP-OBC-SYS2` HIL fault-injection timing | `UC-OBC-005` |
| `REQ-OBC-PER-002` | SWE.1 / SWE.2 | PFC current-control and protection runnables shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the dedicated safety core; CP duty-cycle and frequency measurement debounce <= 20 ms *(illustrative)*. | Deterministic converter envelope and CP response | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002` | `ITP-OBC-SWE2` scheduling trace + WCET measurement | `UC-OBC-001`, `UC-OBC-003` |
| `REQ-OBC-PER-003` | SYS.2 / SWE.1 | ISO 15118-20 `supportedAppProtocol` negotiation and TLS 1.3 handshake shall complete within 5 s *(illustrative)* after CP validity, with session renegotiation bounded to 2 s *(illustrative)*; the EVCC shall be the TLS client and shall not request application data before handshake completion ([V2G20-2362], [V2G20-2363]). | User-visible start latency and standard TLS role | QM / ASIL-B *(illustrative)* / P2 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `REQ-EN-PER-003` | `STP-OBC-SYS2` EVCC/SECC simulator timing | `UC-OBC-002` |

### 3.3 Safety requirements (ISO 26262 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended HV output or sustained AC energy transfer when HVIL is open, isolation resistance is below the UN R100-derived limit (>= 500 ohm/V AC bus, >= 100 ohm/V DC bus), or a thermal precursor is latched; safe state = gate-driver disable plus independent hard-wired HV shutdown request via `ECU-SY-SAFE`. | HARA: electric shock, fire and uncontrolled energy release caused by E/E malfunction | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) accessed 2026-12-26; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; `REQ-EN-SAF-001`, `HAZ-EN-001` | `ATP-OBC-SYS1`, `STP-OBC-SYS2`, `STP-OBC-HWE` | `UC-OBC-005` |
| `REQ-OBC-SAF-002` | SYS.2 / SWE.1 | Safety-relevant CAN FD signals (`cp_state`, `pp_state`, `hvil_state`, `bms_charge_limit`, `coolant_flow`, `derate_ceiling`) shall carry E2E CRC + sequence counter with timeout supervision *(illustrative timeout 50 ms)* and default to zero-power safe state on E2E loss. | Detect corrupted, stale or replayed safety commands | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-001` | `ITP-OBC-SWE2` E2E error injection | `UC-OBC-001`, `UC-OBC-005` |
| `REQ-OBC-SAF-003` | SWE.1 / SWE.3 | Gate-driver enable shall use dual-inverted safety storage with independent comparator-based hardware overcurrent and overtemperature trip; software shall verify consistency before every PWM release and latch a fault on mismatch. | Independent hardware/software safety mechanism and FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `REQ-EN-SAF-004`, `MOD-EN-001` | `UTP-OBC-SWE3`, `UTP-OBC-SWE4` fault injection + static analysis | `UC-OBC-005` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-SEC-001` | SYS.2 / SWE.1 | ISO 15118-20 sessions shall enforce mutual authentication with TLS 1.3 ([V2G20-1264]); TLS 1.2 shall be restricted to ISO 15118-2 legacy sessions and ISO 15118-20 shall never be offered over TLS 1.2 or plain TCP ([V2G20-2359], Table 5). | Mandatory mTLS and avoidance of downgrade interop failure | SEC / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `REQ-EN-SEC-001` | `STP-OBC-SYS2` TLS downgrade fuzz test | `UC-OBC-002` |
| `REQ-OBC-SEC-002` | SYS.2 / SWE.2 | Vehicle and contract-certificate private keys shall remain in `ECU-SY-HSM` and never enter OBC application RAM; OCSP/CRL revocation handling for public SECC and vehicle certificate chains shall follow ISO 15118-20. | Key non-extractability and trust-anchor lifecycle | SEC / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `REQ-EN-SEC-002` | `ITP-OBC-SWE2` HSM boundary inspection | `UC-OBC-002`, `UC-OBC-004` |
| `REQ-OBC-SEC-003` | SYS.2 / SWE.1 | Safety-relevant CAN FD commands shall be SecOC-authenticated; diagnostic privilege elevation shall use UDS `0x29` HSM-backed challenge-response; OTA staging shall use signed A/B slots with rollback on boot failure. | UN R155/R156 command integrity and safe update | SEC / P1 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003`, `REQ-EN-SEC-004` | `ITP-OBC-SWE2` SecOC + `0x29` + OTA fault injection | `UC-OBC-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-DIA-001` | SWE.1 / SWE.3 | The OBC shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze-frame snapshot (AC RMS current, DC-link voltage, isolation resistance, module temperature, CP duty) and fault-counter/debounce status. | Field diagnosability and safety evidence | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001` | `ITP-OBC-SWE2` UDS `0x19` bench | `UC-OBC-005`, `UC-OBC-006` |
| `REQ-OBC-DIA-002` | SWE.1 / SWE.2 | DoIP diagnostic access shall expose `0x22` DID reads (`cp_duty`, `pp_state`, `hv_dc_v`, `ac_rms_i`, `isolation_r`, `obc_temp`) and `0x31` RoutineControl for gate-driver, isolation-measurement and thermal-derate self-tests, gated by `0x29` SecurityAccess. | Workshop and end-of-line validation without unsafe HV enable | QM / P2 | `REQ-EN-DIA-002`, `REQ-EN-DIA-003` | `ITP-OBC-SWE2` diagnostic conformance | `UC-OBC-001`, `UC-OBC-007` |
| `REQ-OBC-DIA-003` | SWE.1 / SWE.2 | EVCC/SECC session state, TLS alert codes and EXI decode errors shall be logged as diagnostic events without storing certificate private keys, contract credentials or billing secrets. | Interoperability forensics with privacy preservation | QM / P2 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-DIA-003` | `ITP-OBC-SWE2` log inspection | `UC-OBC-002` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` shall enable `ECU-EN-OBC` at the calibrated 3.7–11 kW class *(illustrative)* with `AC` and PnC enabled and `AC_BPT` disabled *(assumption)*. | Compact EV energy architecture | QM / P1 | [Vehicle variants](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001` | `ATP-OBC-DOM` variant matrix | `UC-OBC-001` |
| `REQ-OBC-CFG-002` | DOM / SYS.2 | `VAR-PSUV-001` shall enable `AC_BPT`, signed dispatch and regional grid-code parameters in coordination with `ECU-EN-V2L` and `ECU-EN-ISO15118` *(assumption)*. | Bidirectional export feature | QM / P1 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-CFG-002` | `ATP-OBC-DOM` regional grid-code test | `UC-OBC-004` |
| `REQ-OBC-CFG-003` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded calibration shall inhibit HV enable and default to safe cooling (`REQ-EN-CFG-004`). | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004` | `UTP-OBC-SWE3` config corruption injection | `UC-OBC-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-IF-001` | SYS.2 / HWE | The AC inlet shall follow IEC 62196-2 configuration type 2/3/4 contact allocation (CP on contact 6, PP/CS on contact 7 for types 2/3/4) with ratings <= 480 V AC, <= 63 A 3-phase, <= 70 A 1-phase and ambient -30 °C to +40 °C; CP/PP electronics follow IEC 61851-1 Annex A / Annex B. | Physical and pilot interoperability | ASIL-D *(illustrative)* / P0 | [IEC 62196-2:2025](https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf), [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-OBC-HWE` inlet bench + CP/PP sweep | `UC-OBC-001` |
| `REQ-OBC-IF-002` | SYS.2 / SWE.2 | CAN FD safety signals `cp_duty`, `pp_state`, `hvil_state`, `hv_dc_v`, `ac_rms_i`, `bms_charge_limit`, `coolant_flow`, `derate_ceiling` shall be transmitted with E2E CRC + sequence counter and timeout supervision *(illustrative 10–50 ms control cycle)*; HPC/ZCU Ethernet traffic shall be MACsec-protected. | Detect corrupted or stale bus data across zones | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`, `REQ-EN-IF-003` | `ITP-OBC-SWE2` bus fault injection | `UC-OBC-001`, `UC-OBC-005` |
| `REQ-OBC-IF-003` | SYS.2 / SWE.2 | `SWC-EN-OBC-EVCC` shall consume EXI-encoded V2GTP/IPv6 messages via `ECU-EN-ISO15118` over TLS 1.3 and publish only bounded numeric energy limits to `SWC-EN-OBC-PFC`; no IP stack shall exist inside the G1 safety partition *(assumption)*. | Middleware isolation and deterministic G1 timing | ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26; `REQ-EN-IF-004`, `REQ-EN-IF-003` | `ITP-OBC-SWE2` interface boundary and FFI check | `UC-OBC-002`, `UC-OBC-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-OBC-ENV-001` | HWE / SYS.2 | Charging and `AC_BPT` export modes shall satisfy UN R10 conducted and radiated emission and immunity limits while connected to AC or DC supply networks. | Type-approval EMC for grid-connected operation | QM / P0 | [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-OBC-HWE` EMC chamber | `UC-OBC-001`, `UC-OBC-004` |
| `REQ-OBC-ENV-002` | HWE | 12 V control electronics shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled reset of HV gate drivers or loss of `PWR-LV-CRITICAL`. | Automotive transient robustness | ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://standards.iteh.ai/catalog/standards/iso/6ba3ffbe-bac2-4715-bdae-3e78e92681e5/iso-16750-2-2023) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-OBC-HWE` transient pulse bench | `UC-OBC-005` |
| `REQ-OBC-ENV-003` | HWE / SYS.2 | Liquid-cooled OBC shall derate linearly above 65 °C coolant *(illustrative)* and trip at overtemperature cut-off *(illustrative)*, with coolant-flow plausibility cross-checked against `ECU-EN-COOLP`; climatic qualification follows ISO 16750-4 for the mounting site *(assumption)*. | Prevent semiconductor and insulation overheating | ASIL-B / ASIL-D *(illustrative)* / P1 | `REQ-EN-ENV-003`, `REQ-EN-ENV-004`; [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26 | `STP-OBC-HWE` thermal chamber + `STP-OBC-SYS2` HIL | `UC-OBC-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001`, `MOD-EN-002` and `MOD-EN-OBC-CTRL` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-OBC-DOM-001`, `HAZ-EN-001` | Vehicle charging policy, UN R10 / UN R100 / IEC 61851-1 / ISO 15118-20 regulatory envelope, `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` applicability | `ATP-OBC-DOM-001` | Vehicle acceptance on public AC charging, PnC, `AC_BPT` export, EMC and shock protection | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 |
| `SYS.1` | `REQ-OBC-SYS1-001` | Customer-visible `UC-OBC-001..007`, Safety Goal (unintended HV energisation / shock), FTTI < 20 ms *(illustrative)* | `ATP-OBC-SYS1-001` | Vehicle HARA/SOTIF acceptance, safety-goal verification, driver notification | `REQ-EN-SYS1-001`, `REQ-OBC-SAF-001` | G1 |
| `SYS.2` | `SYS-OBC-SYS2-001`, `HAZ-EN-002` | G1 allocation, TSR, FTTI budgets, G2/G3/G4 gate chain, E2E + SecOC, HW/SW partition | `STP-OBC-SYS2-001` | HIL: CP duty sweep, isolation/HVIL fault, thermal conflict, E2E loss, TLS downgrade, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-OBC-PER-001` | G2 |
| `HWE` | `ARCH-OBC-HW-001` | CP/PP analog front end, ISO 15118-20 link boundary, isolation measurement, ground-fault sensor, SiC gate drivers, dual-inverted enable, cold plate, ISO 16750-2/-4 and UN R10 margins | `STP-OBC-HWE-001` | Electrical bench, EMC chamber, transient pulses, thermal chamber, isolation resistance measurement per UN R100 Annex 5A | `ARCH-EN-HW-001`, `REQ-OBC-ENV-001..003` | G3 |
| `SWE.1` | `REQ-OBC-SWE1-001` | SSR for CP plausibility, current-ceiling arbitration, E2E, isolation/thermal monitors, Dem, SecOC/TLS boundary, config CRC | `STP-OBC-SWE1-001` | SIL requirement verification with ADC fault, EXI decode error and diagnostic stimulus | `REQ-EN-SWE1-001`, `REQ-OBC-FUN-001..003` | G3 |
| `SWE.2` | `ARCH-OBC-SW-001` | AUTOSAR CP layering, 4 SWCs, RTE/VFB ports, runnable scheduling, RTE-to-HPC signal-to-service translation | `ITP-OBC-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, EVCC/SECC simulator | `ARCH-EN-SW-001`, `REQ-OBC-IF-001..003` | G3 |
| `SWE.3` | `MOD-OBC-SWC-001` | Per-SWC runnable and state-machine contracts, debounce/filter, safe-state branches, return codes (Section 5) | `UTP-OBC-SWE3-001` | Module unit tests: boundary CP duty, injected ADC faults, E2E CRC corruption, stubbed Dem | `MOD-EN-001`, `MOD-EN-OBC-CTRL` | G4 |
| `SWE.4` | `MOD-OBC-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enable, bounded loops, explicit init, no dynamic memory | `UTP-OBC-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET worst case | `MOD-EN-002`, `REQ-OBC-SAF-003` | G5 |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-OBC-DOM-001 ATP-OBC-DOM-001"] --> S1["REQ-OBC-SYS1-001 ATP-OBC-SYS1-001"]
    S1 --> S2["SYS-OBC-SYS2-001 STP-OBC-SYS2-001"]
    S2 --> HW["ARCH-OBC-HW-001 STP-OBC-HWE-001"]
    S2 --> SW1["REQ-OBC-SWE1-001 STP-OBC-SWE1-001"]
    SW1 --> SW2["ARCH-OBC-SW-001 ITP-OBC-SWE2-001"]
    SW2 --> SW3["MOD-OBC-SWC-001 UTP-OBC-SWE3-001"]
    SW3 --> SW4["MOD-OBC-CODE-001 UTP-OBC-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-OBC-DOM-001` -> `REQ-OBC-SYS1-001` -> `SYS-OBC-SYS2-001` -> `REQ-OBC-SWE1-001` -> `ARCH-OBC-SW-001` -> `MOD-OBC-SWC-001` -> `MOD-OBC-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-OBC` slice | **Status**: Approved |
| `ATP-OBC-DOM-001` <-> `REQ-OBC-DOM-001`; `ATP-OBC-SYS1-001` <-> `REQ-OBC-SYS1-001`; `STP-OBC-SYS2-001` <-> `SYS-OBC-SYS2-001`; `STP-OBC-HWE-001` <-> `ARCH-OBC-HW-001`; `STP-OBC-SWE1-001` <-> `REQ-OBC-SWE1-001`; `ITP-OBC-SWE2-001` <-> `ARCH-OBC-SW-001`; `UTP-OBC-SWE3-001` <-> `MOD-OBC-SWC-001`; `UTP-OBC-SWE4-001` <-> `MOD-OBC-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-EN-002` (TSR) -> `REQ-OBC-SAF-001..003` (SSR) -> `SWC-EN-OBC-SAFE` mechanisms -> defensive guards | Safety case D6 FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The OBC software is partitioned into four AUTOSAR Classic SWCs on the G1 safety MCU. `SWC-EN-OBC-EVCC` handles the ISO 15118-20 contract/session boundary via `ECU-EN-ISO15118` (G3) and never touches power hardware. `SWC-EN-OBC-PFC` owns the deterministic PFC and AC/DC control loop. `SWC-EN-OBC-SAFE` owns isolation, ground-fault, HVIL and thermal protection with authority to inhibit gate drivers and request hard-wired shutdown. `SWC-EN-OBC-DIA` owns Dem/Dcm, variant coding, SecOC key-handling boundary and OTA staging.

**Diagram 5 — End-to-end AC Mode 3 + PnC session with fault injection** (traces `UC-OBC-001`, `UC-OBC-002`, `UC-OBC-005`, `REQ-EN-SEC-001`):

```mermaid
sequenceDiagram
    participant DRV as "Driver And Plug"
    participant CCM as "ECU-EN-CCM"
    participant ISO as "ECU-EN-ISO15118"
    participant EVCC as "SWC-EN-OBC-EVCC"
    participant PFC as "SWC-EN-OBC-PFC"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant DIA as "SWC-EN-OBC-DIA"
    participant BMS as "ECU-PT-BMS"
    DRV->>CCM: "Insert connector and lock"
    CCM->>SAFE: "pp_state cp_state hvil_state E2E"
    CCM->>ISO: "CP 5 percent duty digital comms required"
    ISO->>EVCC: "ServiceDiscovery and TLS 1.3 ClientHello relay"
    EVCC->>ISO: "Mutual X.509 auth and contract certificate check"
    ISO->>EVCC: "AC ServiceID 1 signed energy limits"
    EVCC->>PFC: "evse_current_limit and session_authorisation"
    BMS->>SAFE: "bms_charge_limit cell_t_max E2E"
    SAFE->>PFC: "All gates valid and derate_ceiling released"
    PFC->>PFC: "PFC and AC DC loop at 1 ms illustrative"
    Note over SAFE,PFC: "Fault injection: isolation below 500 ohm/V illustrative"
    SAFE->>PFC: "Independent gate-driver inhibit"
    SAFE->>DIA: "Report isolation DTC with freeze frame"
    DIA->>ISO: "Terminate V2G session and log TLS neutral event"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-OBC-FUN-001`, `REQ-OBC-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Pilot Sense" as STBY
    state "AUTH TLS 1.3 PnC" as AUTH
    state "PRECHARGE DC Link" as PRE
    state "CHARGING PFC Active" as CHG
    state "AC_BPT Export Active" as BPT
    state "DERATE Thermal Or CP Limit" as DER
    state "FAULT_SAFE Gate Inhibit" as SAFE
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake on CP or plug event"
    STBY --> AUTH : "CP state B and PP valid and 5 percent duty"
    AUTH --> PRE : "TLS 1.3 mutual auth and BMS envelope valid"
    PRE --> CHG : "HVIL closed and isolation valid and contactors closed"
    CHG --> BPT : "AC_BPT authorised and grid code valid"
    CHG --> DER : "Coolant or CP or BMS ceiling reduced"
    BPT --> DER : "Islanding guard or thermal ceiling reduced"
    DER --> CHG : "Ceiling recovered and E2E valid"
    DER --> BPT : "Ceiling recovered and signed dispatch valid"
    CHG --> STBY : "Session complete and current at zero"
    PRE --> SAFE : "HVIL open or isolation trip"
    CHG --> SAFE : "HVIL open or ground fault or thermal cut-off or E2E loss"
    BPT --> SAFE : "Anti-islanding or reverse-power interlock loss"
    DER --> SAFE : "Precursor latch or config CRC mismatch"
    SAFE --> DIAG : "UDS 0x29 unlocked and HV contactors open"
    DIAG --> STBY : "Fault cleared and service reset"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

### 5.2 SWC-1: `SWC-EN-OBC-EVCC` — ISO 15118-20 EVCC / Plug & Charge Communication

**Responsibility:** Terminal of the ISO 15118-20 EVCC-side application contract received from `ECU-EN-ISO15118` (G3), including `supportedAppProtocol` selection, ServiceID negotiation (`1` = `AC`, `5` = `AC_BPT`), PnC contract-certificate authorisation status, EXI decoder error supervision and mapping of signed energy limits into bounded local numeric ceilings for `SWC-EN-OBC-PFC`. Implements `REQ-OBC-FUN-002`, `REQ-OBC-SEC-001..002`, `REQ-OBC-DIA-003`, `REQ-OBC-IF-003`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph G3["G3 HPC Boundary"]
        ISO["ECU-EN-ISO15118 TLS 1.3 And V2GTP"]
        HSM["ECU-SY-HSM Certificate Store"]
    end
    subgraph SWC["SWC-EN-OBC-EVCC"]
        SAP["AppProtocol Negotiator"]
        SVC["ServiceID Mapper AC And AC_BPT"]
        EXI["EXI Schema Validator"]
        PNC["PnC Authorisation State"]
        LIM["Signed Limit Sanitizer"]
        LOG["Session Event Logger"]
    end
    ISO -->|"EXI stream and TLS status"| EXI
    EXI --> SAP
    SAP --> SVC
    SVC --> PNC
    HSM -.->|"key handles only no private keys"| PNC
    PNC --> LIM
    LIM -->|"evse_current_limit session_id"| OUT["RTE Port To SWC-EN-OBC-PFC"]
    EXI --> LOG
    LOG --> DEM["Dem Event Port"]
```

**Diagram 8 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["Receive EXI session message from ECU-EN-ISO15118"] --> B{"TLS 1.3 mutual auth complete?"}
    B -->|"no"| C["Reject application data and log V2G security event"]
    B -->|"yes"| D{"supportedAppProtocol matches ISO 15118-20?"}
    D -->|"no"| E["Hold legacy path at G3 and inhibit session gate"]
    D -->|"yes"| F{"Requested ServiceID in AC 1 or AC_BPT 5?"}
    F -->|"no"| G["Send unsupported service and keep current limit zero"]
    F -->|"yes"| H{"PnC contract certificate and revocation valid?"}
    H -->|"no"| I["Fall back to EIM at G3 and inhibit local authorisation"]
    H -->|"yes"| J{"Signed energy limit within CP and BMS envelopes?"}
    J -->|"no"| K["Clamp to minimum envelope and flag mismatch"]
    J -->|"yes"| L["Publish bounded current limit and session gate"]
    C --> DEM["Dem event and freeze frame"]
    E --> DEM
    G --> DEM
    I --> DEM
    K --> DEM
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SECC as "SECC Via ECU-EN-ISO15118"
    participant EXI as "EXI Schema Validator"
    participant PNC as "PnC Authorisation State"
    participant LIM as "Signed Limit Sanitizer"
    participant PFC as "SWC-EN-OBC-PFC"
    participant DEM as "Dem"
    SECC->>EXI: "SupportedAppProtocolReq with ISO 15118-20"
    EXI->>EXI: "Decode W3C EXI 1.0 schema check"
    EXI->>PNC: "ServiceDiscoveryRes ServiceID 5 AC_BPT"
    PNC->>PNC: "Verify TLS 1.3 mutual auth and contract status"
    PNC->>LIM: "Authorised schedule and signed limits"
    LIM->>LIM: "Clamp against CP duty and BMS envelope"
    LIM->>PFC: "session_authorisation and evse_current_limit"
    alt "EXI decode error or TLS alert"
        EXI->>DEM: "Log session diagnostic event without secrets"
        LIM->>PFC: "session_authorisation false"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE No Session" as IDLE
    state "NEGOTIATING AppProtocol" as NEG
    state "AUTHENTICATING PnC" as AUTH
    state "ACTIVE Signed Limits" as ACT
    state "LIMIT_CLAMPED Envelope Conflict" as CLM
    state "SESSION_ERROR" as ERR
    [*] --> IDLE
    IDLE --> NEG : "CP 5 percent duty and TLS 1.3 up"
    NEG --> AUTH : "ISO 15118-20 selected and ServiceID valid"
    AUTH --> ACT : "Contract certificate and revocation OK"
    ACT --> CLM : "Signed limit exceeds CP or BMS envelope"
    CLM --> ACT : "Resynchronised within envelope"
    ACT --> IDLE : "SessionStop and current zero"
    NEG --> ERR : "EXI decode error or TLS 1.2 downgrade attempt"
    AUTH --> ERR : "Revocation failure or auth timeout"
    ACT --> ERR : "Session timeout or TLS alert"
    ERR --> IDLE : "Session closed and diagnostic event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `exi_payload`, `tls_state`, `service_id`, `pnc_status` | EXI schema / enum | TLS 1.3 channel integrity; no private keys | `ECU-EN-ISO15118` via RTE/VFB signal-to-service boundary |
| Input | `cp_limit_a`, `bms_charge_limit_a`, `config_variant` | A / enum | E2E CRC + counter (`REQ-OBC-SAF-002`) | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-DIA` |
| Output | `session_authorisation`, `evse_current_limit_a`, `service_active` | bool / A / enum | Local RTE + range/plausibility guard | `SWC-EN-OBC-PFC` |
| Output | `evcc_session_event`, `exi_error_code`, `tls_alert_code` | uint16 / enum | Dem event, no secret payload | `SWC-EN-OBC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `ExiDecodeRunnable` | Event-driven on V2GTP frame, priority P2 | <= 2 ms *(illustrative)* | G3 interface task on safety MCU, bounded EXI buffer *(assumption)* |
| `SessionStateRunnable` | 20 ms *(illustrative)*, priority P2 | <= 300 us *(illustrative)* | No blocking HSM calls; HSM responses asynchronous |
| `LimitPublishRunnable` | 10 ms *(illustrative)*, priority P1 | <= 200 us *(illustrative)* | Writes double-buffered limits to `PFC` |

| Calibration item | Value | Status |
|---|---|---|
| `C_EVCC_SESSION_TIMEOUT_MS` | 5000 *(illustrative)* | Align with `REQ-OBC-PER-003` |
| `C_EVCC_RENEG_TIMEOUT_MS` | 2000 *(illustrative)* | Align with `REQ-OBC-PER-003` |
| `C_EVCC_SERVICE_MASK` | `AC=1`, `AC_BPT=5` ([ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26) | Variant-gated by `REQ-OBC-CFG-001..002` |
| `C_EVCC_TLS_MIN_VERSION` | TLS 1.3 ([V2G20-1264](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26) | Sourced; no ISO 15118-20 over TLS 1.2 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| EXI decode error / malformed schema | Schema validator return code | Inhibit authorisation, terminate session | `U1011` EXI decode error *(illustrative)*; `0x19`, `0x22` DID `0xF1A1` session state *(illustrative)* |
| TLS 1.2 downgrade attempt on ISO 15118-20 | TLS version check `[V2G20-1264]` | Reject session, log security event | `U1012` TLS downgrade blocked *(illustrative)*; `0x19` security event |
| Signed limit exceeds CP/BMS envelope | Sanitizer min-envelope check | Clamp limit to minimum, flag mismatch | `U1013` Energy limit conflict *(illustrative)*; `0x31` routine self-test *(illustrative)* |
| Session timeout / SECC silent | watchdog on `SessionStateRunnable` | `session_authorisation = false` | `U1014` EVCC session timeout *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-OBC-PFC` — PFC & AC/DC Power Conversion Control

**Responsibility:** Deterministic 1 ms *(illustrative)* execution of totem-pole PFC shaping, AC phase-current regulation, DC-link voltage control, `AC_BPT` reverse-current control and slew-rate-limited current referencing from `min(CP_limit, EVSE_digital_limit, BMS_limit, thermal_ceiling)`. Implements `REQ-OBC-FUN-001`, `REQ-OBC-FUN-003`, `REQ-OBC-PER-002`, `REQ-OBC-IF-002`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph ADCHW["MCAL And Hardware"]
        ADC["Phase Current And Voltage ADC"]
        GDRV["Isolated SiC Gate Driver"]
        CMP["Hardware Comparator Trip"]
    end
    subgraph SWC["SWC-EN-OBC-PFC"]
        MEAS["Phase Measurement And RMS"]
        PLL["Grid Sync And Phase Lock"]
        LIM["Current Ceiling Arbiter"]
        CTRL["PFC And AC DC Regulator"]
        RAMP["Slew Rate And PWM Modulator"]
        BPT["AC_BPT Reverse Controller"]
    end
    ADC --> MEAS
    MEAS --> PLL
    MEAS --> CTRL
    LIM --> RAMP
    LIM --> BPT
    PLL --> CTRL
    CTRL --> RAMP
    BPT --> RAMP
    RAMP -->|"PWM duty and phase"| GDRV
    CMP -->|"hardware overcurrent inhibit"| GDRV
    SAFE["SWC-EN-OBC-SAFE"] -->|"gate_enable and derate_ceiling"| LIM
    EVCC["SWC-EN-OBC-EVCC"] -->|"evse_current_limit_a"| LIM
    CCM["ECU-EN-CCM via RTE"] -->|"cp_limit_a"| LIM
```

**Diagram 12 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["1 ms Task Start Illustrative"] --> B{"Gate enable from SWC-EN-OBC-SAFE valid?"}
    B -->|"no"| Z["Zero PWM duty and disable gate drivers"]
    B -->|"yes"| C{"E2E and ADC plausibility valid?"}
    C -->|"no"| Z
    C -->|"yes"| D["Compute I_ref equals min CP EVSE BMS thermal"]
    D --> E{"AC_BPT dispatch active?"}
    E -->|"yes"| F["Execute reverse-current control and anti-islanding guard"]
    E -->|"no"| G["Execute PFC shaping and DC link voltage loop"]
    F --> H{"Phase current and DC link within limits?"}
    G --> H
    H -->|"no"| Y["Ramp to zero and request SAFE trip"]
    H -->|"yes"| I{"Slew-rate limiter converged?"}
    I -->|"no"| J["Apply bounded slew step to PWM"]
    I -->|"yes"| K["Release PWM duty and phase commands"]
    Y --> Z
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant ADC as "MCAL ADC"
    participant MEAS as "Measurement And PLL"
    participant LIM as "Ceiling Arbiter"
    participant CTRL as "PFC Regulator"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant GDRV as "SiC Gate Driver"
    ADC->>MEAS: "Phase currents and AC DC voltages"
    MEAS->>LIM: "ac_rms_i hv_dc_v pll_lock"
    SAFE->>LIM: "gate_enable and derate_ceiling"
    LIM->>CTRL: "i_ref_clamped and mode AC or AC_BPT"
    CTRL->>CTRL: "Current loop and PFC duty computation"
    CTRL->>GDRV: "PWM duty and phase via MCAL"
    alt "Comparator overcurrent or thermal trip"
        SAFE->>GDRV: "Hardware independent inhibit"
        SAFE->>LIM: "gate_enable false"
        GDRV->>CTRL: "Trip acknowledge and feedback"
    end
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INHIBITED Gate Off" as INH
    state "PRECHARGE DC Link Ramp" as PRE
    state "PFC_REGULATING Forward" as FWD
    state "BPT_REGULATING Reverse" as REV
    state "SLEW_LIMITED Derate" as SLEW
    state "TRIPPED Comparator Or SAFE" as TRIP
    [*] --> INH
    INH --> PRE : "gate_enable true and grid sync locked"
    PRE --> FWD : "DC link within window and current zero"
    FWD --> REV : "AC_BPT dispatch and SAFE interlock valid"
    REV --> FWD : "Dispatch ended and current zero"
    FWD --> SLEW : "CP or thermal ceiling reduced"
    REV --> SLEW : "Ceiling reduced or grid guard active"
    SLEW --> FWD : "Ceiling recovered and ramp complete"
    SLEW --> REV : "Signed dispatch valid and ramp complete"
    FWD --> INH : "Session complete and PWM zero"
    PRE --> TRIP : "Overcurrent or DC link fault"
    FWD --> TRIP : "Comparator or SAFE or E2E loss"
    REV --> TRIP : "Anti-islanding or reverse-power fault"
    SLEW --> TRIP : "Thermal cut-off or plausibility fault"
    TRIP --> INH : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `i_a`, `i_b`, `i_c`, `v_ac`, `hv_dc_v`, `ac_rms_i`, `obc_temp` | A / V / degC, 12-bit ADC counts scaled | ADC plausibility + range check | MCAL ADC / `SWC-EN-OBC-SAFE` |
| Input | `cp_limit_a`, `evse_current_limit_a`, `bms_charge_limit_a`, `derate_ceiling_a`, `gate_enable` | A / bool | E2E + dual-inverted enable check | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-EVCC`, `ECU-EN-CCM` |
| Output | `pwm_duty`, `pwm_phase`, `bpt_mode`, `ac_rms_i`, `hv_dc_v` | per-mille / deg / enum / A / V | Bounded slew, comparator backup | Gate driver / CAN FD E2E (`REQ-OBC-IF-002`) |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `PfcControlRunnable` | 1 ms *(illustrative)*, highest application priority | <= 400 us *(illustrative)*, aligned with `REQ-OBC-PER-002` | Dedicated safety core, no Ethernet wait |
| `RmsAndPllRunnable` | 1 ms *(illustrative)* | <= 150 us *(illustrative)* | Fixed-point arithmetic, bounded loops |
| `CeilingArbiterRunnable` | 10 ms *(illustrative)* plus immediate on gate change | <= 100 us *(illustrative)* | Double-buffered inputs |

| Calibration item | Value | Status |
|---|---|---|
| `C_PFC_TASK_MS` / `C_PFC_WCET_US` | 1 ms / <= 400 us *(illustrative)* | `REQ-EN-PER-002` |
| `C_PFC_CURRENT_SLEW_A_PER_MS` | *(illustrative, to be set from EVSE response sequence)* | IEC 61851-1 Table A.6 response timing ([IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf), accessed 2026-12-26) |
| `C_PFC_DERATE_START_COOLANT_C` | 65 degC *(illustrative)* | D6 baseline |
| `C_PFC_PF_TARGET` | > 0.98 at rated load *(assumption)* | Typical PFC engineering target, not standard-mandated |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Phase-current sensor offset or saturation | Redundant phase sum / neutral plausibility *(illustrative)* | Ramp to zero, request `SAFE` inhibit | `U2011` AC current plausibility *(illustrative)*; `0x22` DID `0xF1A2` `ac_rms_i` *(illustrative)* |
| DC-link overvoltage | ADC + independent comparator | Hardware inhibit + software inhibit | `U2012` HV DC link overvoltage *(illustrative)*; freeze frame |
| Hardware comparator overcurrent | Comparator trip pin | Latch-off until service reset | `U2013` Gate drive overcurrent *(illustrative)*; `0x31` gate-driver test *(illustrative)* |
| Grid phase-lock loss or `AC_BPT` islanding | PLL / grid guard | Inhibit reverse power, leave forward charge gated by `SAFE` | `U2014` Grid sync lost *(illustrative)* |

### 5.4 SWC-3: `SWC-EN-OBC-SAFE` — Isolation, Ground-Fault, HVIL & Thermal Protection

**Responsibility:** Independent G1/G4 safety supervisor. Samples isolation resistance (derived from injected measurement voltage per UN R100 Annex 5A principle), residual/ground-fault current, HVIL loop and module/coolant temperatures; cross-checks all HV-enable predicates; drives independent gate-driver inhibit and asserts hard-wired HV shutdown through `ECU-SY-SAFE` within FTTI < 20 ms *(illustrative)*. Implements `REQ-OBC-SAF-001..003`, `REQ-OBC-PER-001`, `REQ-OBC-ENV-003`, `REQ-OBC-IF-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Local Hardware Sensors"]
        ISO_S["Isolation Measurement Circuit"]
        GFC["Ground Fault And Residual Current Sensor"]
        HVIL["HVIL Loop"]
        TEMP["IGBT SiC And Coolant Temp Sensors"]
    end
    subgraph SWC["SWC-EN-OBC-SAFE"]
        FILT["Debounce And Plausibility"]
        R100["UN R100 Isolation Evaluator"]
        THERM["Thermal Derate And Cut-Off"]
        GATE["Multi Party Enable Gate"]
        INHIB["Dual Inverted Inhibit Driver"]
    end
    ISO_S --> FILT
    GFC --> FILT
    HVIL --> FILT
    TEMP --> FILT
    FILT --> R100
    FILT --> THERM
    R100 --> GATE
    THERM --> GATE
    CCM["ECU-EN-CCM CP PP E2E"] --> GATE
    BMS["ECU-PT-BMS Envelope E2E"] --> GATE
    EVCC["SWC-EN-OBC-EVCC Auth Gate"] --> GATE
    GATE --> INHIB
    INHIB -->|"independent hardware inhibit"| HW["SiC Gate Driver"]
    INHIB -->|"hardwired shutdown request"| SYSAFE["ECU-SY-SAFE"]
    GATE -->|"derate_ceiling gate_enable"| PFC["SWC-EN-OBC-PFC"]
    GATE --> DEM["Dem And Dcm Via SWC-EN-OBC-DIA"]
```

**Diagram 16 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["Sample Isolation And Ground Fault And HVIL And Temp"] --> B{"E2E and ADC plausibility valid?"}
    B -->|"no"| F["Fail Safe Gate Driver Inhibit"]
    B -->|"yes"| C{"Isolation >= 500 ohm/V AC or >= 100 ohm/V DC R100?"}
    C -->|"no"| F
    C -->|"yes"| D{"Ground fault and HVIL within calibrated trip?"}
    D -->|"no"| F
    D -->|"yes"| E{"Coolant and module temp above derate ceiling 65 degC Illustrative?"}
    E -->|"yes"| G["Issue linear derate ceiling to SWC-EN-OBC-PFC"]
    E -->|"no"| H{"CP PP BMS EVCC gates all valid?"}
    G --> H
    H -->|"no"| F
    H -->|"yes"| I["Release dual inverted gate enable and monitor consistency"]
    I --> J{"Dual inverted storage consistent?"}
    J -->|"no"| F
    J -->|"yes"| K["Continue 1 ms monitoring Illustrative"]
    F --> L["Assert hardwired shutdown to ECU-SY-SAFE and latch DTC"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "Isolation GFC HVIL Temp Sensors"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant GATE as "Gate Driver And ECU-SY-SAFE"
    participant PFC as "SWC-EN-OBC-PFC"
    participant DIA as "SWC-EN-OBC-DIA"
    SENS->>SAFE: "isolation_r i_ground_fault hvil_state obc_temp"
    SAFE->>SAFE: "Debounce and dual-inverted consistency check"
    alt "Isolation below UN R100 limit illustrative"
        SAFE->>GATE: "Hardware inhibit and hardwired HV shutdown within 20 ms illustrative"
        SAFE->>PFC: "gate_enable false and i_ref zero"
        SAFE->>DIA: "Latch isolation DTC and freeze frame"
    else "Thermal ceiling exceeded"
        SAFE->>PFC: "Reduced derate_ceiling_a"
        PFC->>SAFE: "Acknowledge reduced current"
        SAFE->>DIA: "Report thermal derate event"
    else "All gates valid"
        SAFE->>PFC: "gate_enable true and dual-inverted enable"
    end
```

**Diagram 18 — Safety state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "MONITORING Gates Open" as MON
    state "DERATING Thermal Or CP" as DER
    state "TRIP_PENDING Debounce" as PEND
    state "SAFE_STATE Hardware Inhibit" as SAFE
    state "SERVICE_RESET" as RST
    [*] --> MON
    MON --> DER : "Coolant or CP or BMS ceiling reduced"
    DER --> MON : "Ceiling recovered and plausibility OK"
    MON --> PEND : "Isolation GFC HVIL or E2E fault detected"
    DER --> PEND : "Thermal cut-off or precursor latched"
    PEND --> SAFE : "Debounce elapsed within FTTI 20 ms illustrative"
    SAFE --> SAFE : "Hardwired shutdown held and DTC latched"
    SAFE --> RST : "UDS 0x29 unlocked and fault cleared"
    RST --> MON : "Dual inverted self test passed"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `isolation_r_ohm_per_v`, `i_ground_fault_ma`, `hvil_state`, `obc_temp_c`, `coolant_temp_c`, `coolant_flow` | ohm/V / mA / bool / degC / rpm | Debounce + plausibility | Local ADC / `ECU-EN-COOLP` E2E |
| Input | `cp_state`, `pp_state`, `bms_charge_limit_a`, `session_authorisation` | enum / A / bool | E2E CRC + counter + timeout | `ECU-EN-CCM`, `ECU-PT-BMS`, `SWC-EN-OBC-EVCC` |
| Output | `gate_enable`, `gate_enable_inv`, `derate_ceiling_a`, `hw_shutdown_req` | bool pair / A / bool | Dual-inverted storage + comparator | `SWC-EN-OBC-PFC`, gate driver, `ECU-SY-SAFE` |
| Output | `safe_fault_code`, `freeze_frame` | uint16 / struct | Dem latched event | `SWC-EN-OBC-DIA` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `SafetyMonitorRunnable` | 1 ms *(illustrative)*, highest ASIL priority | <= 300 us *(illustrative)* | Independent core / lockstep monitoring |
| `IsolationEvalRunnable` | 10 ms *(illustrative)* | <= 400 us *(illustrative)* | Measurement window bounded; UN R100 500 ohm/V AC / 100 ohm/V DC limit ([UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26) |
| `InhibitCheckRunnable` | 1 ms *(illustrative)* | <= 100 us *(illustrative)* | Runs before PWM release every cycle |

| Calibration item | Value | Status |
|---|---|---|
| `C_ISO_LIMIT_AC_OHM_PER_V` / `C_ISO_LIMIT_DC_OHM_PER_V` | >= 500 / >= 100 ([UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26) | Sourced regulatory floor; OEM trip margin *(assumption)* |
| `C_FTTI_MS` | < 20 *(illustrative)* | `REQ-EN-PER-001`; pending OEM HARA |
| `C_GFC_TRIP_MA` / `C_HVIL_DEBOUNCE_MS` | *(illustrative, OEM-specific)* | Requires electrical-safety validation |
| `C_THERM_DERATE_C` / `C_THERM_CUTOFF_C` | 65 / *(illustrative)* | D6 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Isolation resistance below UN R100 limit | `IsolationEvalRunnable` threshold with debounce | Hardware inhibit + hard-wired HV shutdown + contactor open request | `U3011` Isolation resistance low *(illustrative)*; `0x22` DID `0xF1A3` `isolation_r` *(illustrative)* |
| Ground-fault / residual current trip | GFC sensor + comparator | Independent gate inhibit within FTTI | `U3012` Ground fault detected *(illustrative)*; freeze frame |
| HVIL open or connector unlocked | HVIL loop + `pp_state` / `lock_state` | Inhibit power stage, request `ECU-SY-SAFE` | `U3013` HVIL open during charge *(illustrative)*; `0x19` |
| Dual-inverted enable mismatch or config CRC fault | Consistency check / authenticated config CRC | Permanent inhibit until service reset | `U3014` Safety enable inconsistency *(illustrative)*; `0x31` inhibit self-test *(illustrative)* |
| Overtemperature cut-off | Module and coolant sensors + comparator | Latch-off, request thermal derate across D6 | `U3015` OBC overtemperature *(illustrative)*; `0x19` |

### 5.5 SWC-4: `SWC-EN-OBC-DIA` — Diagnostics, Variant Coding & SecOC Supervisor

**Responsibility:** Dem/Dcm event handling, UDS `0x19`/`0x22`/`0x29`/`0x31` services over DoIP, authenticated variant-coding storage, SecOC freshness/key-handling boundary with `ECU-SY-HSM`, OTA A/B slot staging coordination and safe-state boot confirmation. Implements `REQ-OBC-DIA-001..003`, `REQ-OBC-SEC-003`, `REQ-OBC-CFG-003`.

**Diagram 19 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    TEST["DoIP Tester And ECU-SY-BOOT"] --> DCM["Dcm UDS Dispatcher"]
    subgraph SWC["SWC-EN-OBC-DIA"]
        SEC["UDS 0x29 SecurityAccess"]
        DID["DID Data Provider"]
        RID["0x31 Routine Control"]
        DEMMGR["Dem Event Manager"]
        CFG["Authenticated Variant Coding"]
        SECINC["SecOC Freshness Supervisor"]
        OTA["OTA Slot And Boot Confirm"]
    end
    DCM --> SEC
    DCM --> DID
    DCM --> RID
    SEC --> HSM["ECU-SY-HSM Challenge Response"]
    DID --> CFG
    RID --> SAFE["SWC-EN-OBC-SAFE"]
    DEMMGR --> DCM
    CFG --> SAFE
    SECINC --> PFC["SWC-EN-OBC-PFC"]
    OTA --> SAFE
```

**Diagram 20 — Decision flowchart** (SWE.3):

```mermaid
flowchart TD
    A["UDS Request Received Over DoIP"] --> B{"Service allowed in current session?"}
    B -->|"no"| X["NRC 0x22 Conditions Not Correct"]
    B -->|"yes"| C{"0x29 SecurityAccess passed with HSM?"}
    C -->|"no"| Y["NRC 0x33 Security Access Denied"]
    C -->|"yes"| D{"HV contactors open and current zero?"}
    D -->|"no"| Z["Block actuator routine and report condition"]
    D -->|"yes"| E{"Service is 0x19 or 0x22 or 0x31?"}
    E -->|"0x19"| F["Return DTC freeze frame and fault counters"]
    E -->|"0x22"| G["Return DID snapshot with no secrets"]
    E -->|"0x31"| H["Run bounded self test in SAFE and return result"]
    F --> DEM["Dem Read"]
    G --> DEM
    H --> DEM
```

**Diagram 21 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "DoIP Tester"
    participant DCM as "SWC-EN-OBC-DIA Dcm"
    participant HSM as "ECU-SY-HSM"
    participant SAFE as "SWC-EN-OBC-SAFE"
    participant DEM as "Dem"
    TST->>DCM: "0x29 requestSeed"
    DCM->>HSM: "Challenge generation"
    HSM-->>DCM: "Seed and key verification handle"
    TST->>DCM: "0x29 sendKey"
    DCM->>HSM: "Verify challenge response"
    HSM-->>DCM: "Authenticated"
    TST->>DCM: "0x19 ReadDTCInformation"
    DCM->>DEM: "Read isolation or thermal DTC and freeze frame"
    DEM-->>DCM: "DTC status and snapshot"
    DCM-->>TST: "DTC response without certificate secrets"
    TST->>DCM: "0x31 RoutineControl gate driver test"
    DCM->>SAFE: "Check contactors open and current zero"
    SAFE-->>DCM: "Preconditions OK and test result"
    DCM-->>TST: "Routine result"
```

**Diagram 22 — Diagnostic state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT SESSION" as DEF
    state "EXTENDED SESSION" as EXT
    state "SECURITY_UNLOCKED" as SEC
    state "ROUTINE_ACTIVE" as RID
    state "OTA_STAGING" as OTA
    state "FAIL_SAFE_DIAG" as ERR
    [*] --> DEF
    DEF --> EXT : "0x10 diagnostic session control"
    EXT --> SEC : "0x29 seed key verified by HSM"
    SEC --> RID : "0x31 with HV contactors open"
    RID --> SEC : "Bounded self test complete"
    SEC --> OTA : "Authenticated A/B slot switch and boot confirm"
    OTA --> DEF : "Rollback or verified boot and power stage release"
    EXT --> ERR : "Invalid config CRC or unsigned image"
    ERR --> DEF : "Restore prior verified slot and latch U2101 illustrative"
```

| Port direction | Signal / service | Unit / encoding | Protection | Source / sink |
|---|---|---|---|---|
| Input | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x29`, `0x31`, `0x2E`, `0x3E` | ISO 14229-1 messages over ISO 13400 DoIP | `0x29` HSM-backed challenge-response | Workshop tester / `ECU-SY-BOOT` |
| Input | `safe_fault_code`, `freeze_frame`, `evcc_session_event`, `secoc_freshness` | uint16 / struct / enum / counter | Dem latched storage | `SWC-EN-OBC-SAFE`, `SWC-EN-OBC-EVCC`, `SWC-EN-OBC-PFC` |
| Output | `variant_code`, `config_crc`, `config_version`, `boot_confirm` | enum / uint32 / uint32 / bool | Authenticated config item + monotonic version | `SWC-EN-OBC-SAFE`, `ECU-SY-BOOT` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DemEventHandler` | Event-driven, priority P3 | <= 200 us *(illustrative)* | Static event buffer, no dynamic allocation |
| `DcmServiceRunnable` | 10 ms *(illustrative)*, priority P3 | <= 1 ms *(illustrative)* | Actuator routines gated on contactors open and current zero |
| `SecocFreshnessRunnable` | 10 ms *(illustrative)*, priority P2 | <= 150 us *(illustrative)* | Freshness counter persisted safely |

| Calibration item | Value | Status |
|---|---|---|
| `C_CFG_AUTH_CRC` / `C_CFG_MONOTONIC_VERSION` | Authenticated config item per `REQ-EN-CFG-004` | Sourced from D6 standard |
| `C_DIAG_SESSION_TIMEOUT_MS` | 5000 *(illustrative)* | OEM diagnostic policy |
| `C_OTA_PRECOND_SOC_PCT` / `C_OTA_PRECOND_LV_V` | >= 30 % / >= 12.4 V *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Invalid or downgraded calibration | CRC / monotonic version check | Inhibit HV enable, default safe cooling | `U4011` Variant coding invalid *(illustrative)*; `0x2E` authenticated rewrite *(illustrative)* |
| OTA image / boot signature failure | HSM signature check + boot counter | Rollback previous verified slot, hold power stage disabled | `U2101` Boot verification failed *(illustrative)* (`REQ-EN-SEC-004`) |
| SecOC freshness or replay fault | Counter / MAC verification | Discard command, request safe state on repeated loss | `U4012` SecOC authentication failure *(illustrative)*; `0x19` security event |
| UDS routine requested while HV live | Contactor + current-zero precondition | NRC `0x22`, no routine execution | No DTC; diagnostic log entry |

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1; service numbers `0x10`, `0x14`, `0x19`, `0x22`, `0x29`, `0x2E`, `0x31`, `0x3E` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..003`).

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `EVCC` | EXI decode error | Session inhibited | `0x19`, DID `0xF1A1` |
| `U1012` | `EVCC` | TLS 1.2 downgrade attempt on ISO 15118-20 | Session rejected, security event | `0x19` |
| `U1013` | `EVCC` | Signed limit conflicts with CP/BMS envelope | Clamp to minimum envelope | `0x19`, `0x22` |
| `U1014` | `EVCC` | EVCC session timeout | Authorisation false | `0x19` |
| `U2011` | `PFC` | AC current plausibility | Ramp to zero | `0x19`, DID `0xF1A2` |
| `U2012` | `PFC` | HV DC-link overvoltage | Comparator + software inhibit | `0x19` with freeze frame |
| `U2013` | `PFC` | Gate-driver overcurrent trip | Latch-off until service reset | `0x31` gate-driver self-test |
| `U2014` | `PFC` | Grid phase-lock / islanding loss | Reverse transfer inhibited | `0x19` |
| `U3011` | `SAFE` | Isolation below UN R100 limit | Hard-wired shutdown < 20 ms *(illustrative)* | `0x19`, DID `0xF1A3` |
| `U3012` | `SAFE` | Ground-fault / residual-current trip | Hardware inhibit | `0x19` with freeze frame |
| `U3013` | `SAFE` | HVIL open during charge | Power stage disabled, contactor open request | `0x19` |
| `U3014` | `SAFE` | Dual-inverted enable mismatch | Permanent inhibit until reset | `0x31` inhibit self-test |
| `U3015` | `SAFE` | OBC overtemperature cut-off | Latch-off + D6 thermal derate | `0x19` |
| `U4011` | `DIA` | Variant coding CRC / version invalid | HV enable inhibited | `0x2E`, `0x22` |
| `U4012` | `DIA` | SecOC freshness / replay fault | Discard command, safe state on repeated loss | `0x19` |
| `U2101` | `DIA` | OTA boot verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| ISO 26262 ASIL-D safety allocation for HV OBC behaviour | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) explicitly excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and energy release **unless directly caused by malfunctioning behaviour of safety-related E/E systems** (accessed 2026-12-26). | The `ASIL-D (HV safety)` catalogue shorthand must be decomposed: ISO 26262 covers E/E malfunction (e.g. spurious gate enable, frozen protection loop), while direct-contact/shock and isolation resistance are verified against UN R100 and IEC 61851-1. Vehicle-specific HARA remains open (`HAZ-EN-001` calibration). |
| Isolation and shock thresholds | [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) para 5.1.3.1 requires >= 500 ohm/V for AC HV buses and >= 100 ohm/V for DC HV buses when AC/DC buses are galvanically separated; paras 5.1.1.1/5.1.1.2 require IPXXD/IPXXB; para 5.1.1.1 exception requires <= 60 V DC or <= 30 V AC rms within 1 s after connector separation (accessed 2026-12-26). | `C_ISO_LIMIT_AC_OHM_PER_V` and `C_ISO_LIMIT_DC_OHM_PER_V` are sourced regulatory floors; OEM trip margin, measurement injection method per Annex 5A and FTTI < 20 ms *(illustrative)* still need calibration. |
| CP duty cycle and current limit derivation | [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) Annex A Tables A.7/A.8 define 10 %..85 % -> `D x 0.6 A`, 85 %..96 % -> `(D - 64) x 2.5 A`, 96 %..97 % -> 80 A, 0 A outside valid band, 5 % -> digital communication required, and frequency window (1 ± 5) kHz (accessed 2026-12-26). | `SWC-EN-OBC-SAFE` and `SWC-EN-OBC-PFC` both consume CP limits; the D6 baseline places CP/PP sensing on `ECU-EN-CCM` (G2), so the OBC must treat `cp_duty` as an E2E-protected remote signal plus a local pilot plausibility check, not as an independent analogue source. |
| AC inlet ratings | [IEC 62196-2:2025](https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf) covers <= 480 V AC, <= 63 A three-phase or <= 70 A single-phase, -30 °C to +40 °C, with CP on contact 6 and PP/CS on contact 7 for types 2/3/4 (accessed 2026-12-26); [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) applies to EVSE up to 1000 V AC / 1500 V DC (accessed 2026-12-26). | The D6 baseline 3.7–11 kW OBC envelope *(illustrative)* is consistent with these coupler ratings; a higher-power OBC class would require a different coupler/standard boundary and is out of scope here. |
| ISO 15118-20 security and bidirectional services | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and its [public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) require mutual TLS 1.3 `[V2G20-1264]`, EVCC as TLS client `[V2G20-2362]`, no application data before handshake `[V2G20-2363]`, EXI 1.0 schemas, and ServiceIDs 1 (`AC`), 5 (`AC_BPT`), 6 (`DC_BPT`); TLS 1.2 is permitted only for ISO 15118-2 backwards compatibility `[V2G20-2359]` (accessed 2026-12-26). | Mixed TLS 1.3 / ISO 15118-2 interoperability failures are a known field class; `REQ-OBC-SEC-001` therefore forbids offering ISO 15118-20 over TLS 1.2. ISO 15118-20/Amd 1:2026 adds AC DER and MCS services ([ISO 15118-20/Amd 1](https://www.iso.org/standard/87920.html), accessed 2026-12-26) — future AC DER calibration ledger item. |
| G3/G1 protocol split | D6 baseline allocates the ISO 15118 application layer to `ECU-EN-ISO15118` on `HPC-CENTRAL` (G3) and the converter loop to `ECU-EN-OBC` on `EDGE-LOCAL` (G1) ([D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md)). | This dossier models `SWC-EN-OBC-EVCC` as the G1-side *contract/session adapter*, not a full TLS/IP stack, preserving G1 determinism and freedom from interference; exact RTE/signal-to-service boundary and HSM key-handling latency are *(assumption)* pending integration. |

**Open calibration ledger:** (1) Vehicle HARA and FTTI for OBC isolation/ground-fault/HVIL trips; (2) OEM isolation trip margin above UN R100 floors and ground-fault threshold; (3) PFC current-loop bandwidth, slew rate and IEC 61851-1 Table A.6 response compliance; (4) derate/cut-off curve versus coolant flow and `ECU-EN-COOLP` plausibility; (5) OBC power class and `AC_BPT` / AC DER enablement per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- ISO 15118-20:2022 — Road vehicles — Vehicle to grid communication interface — Part 20: 2nd generation network layer and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022 public copy (copied with permission of ANSI on behalf of ISO for the USDOT NEVI programme) — `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`, `[V2G20-2363]`, Table 5, Table 204 ServiceIDs, EXI 1.0 schema namespaces: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements, Annex A (normative, control pilot PWM) and Annex B (normative, proximity detection): https://webstore.iec.ch/en/publication/33644 and preview https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf (accessed 2026-12-26)
- IEC 62196-2:2025 — Plugs, socket-outlets, vehicle connectors and vehicle inlets — Part 2: Dimensional compatibility requirements for AC pin and contact-tube accessories: https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf (accessed 2026-12-26)
- IEC 62196-3:2022 — Dimensional compatibility requirements for DC and AC/DC pin and contact-tube vehicle couplers: https://standards.iteh.ai/catalog/standards/iec/86e054c8-de5a-4cb4-a814-907ad14f18cb/iec-62196-3-2022 (accessed 2026-12-26)
- UN Regulation No. 100, Revision 3 — Uniform provisions concerning the approval of vehicles with regard to specific requirements for the electric power train, paras 5.1.1–5.1.3 and Annex 5A: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope note): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Product development at the system level (TSR and technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10 — Electromagnetic compatibility (amendment series): https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://standards.iteh.ai/catalog/standards/iso/6ba3ffbe-bac2-4715-bdae-3e78e92681e5/iso-16750-2-2023 (accessed 2026-12-26)
- ISO 16750-4 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)

