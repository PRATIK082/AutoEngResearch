# ECU-BD-HVAC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

# ECU-BD-HVAC — HVAC Control ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-HVAC` · **Canonical name:** HVAC Control ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-22`, hosted in `ZCU-FL`, `S32K3` SoC class, `LIN, CAN FD`, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B on defrost is the catalogue allocation, not a certified rating; ISO 26262 ASIL attribution requires vehicle-level HARA [Ref 6, Ref 7]. DTC hex codes, NADs, signal cycles, dispatcher periods, flap travel times and current thresholds are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-HVAC` is a **logical ECU function**, not a single metal box: the HVAC control logic resides in `ZCU-FL` while the air-handling power electronics (front blower module and 5–8 LIN flap actuators) and rear blower feed remain at the edge / rear zone [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §4 G-08. It owns windshield defrost/defog safety demand, blower speed command and supervision, blend/recirculation door positioning, multi-zone setpoint arbitration from `ECU-BD-CLIM-Z` / `HPC-CENTRAL`, and LIN/UDS diagnostics for the air-handling cluster [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6.

1. **Boot and state reconstruction.** HSM-verified A/B image boots an AUTOSAR Classic Platform (CP) R24-11 / R26-11 image; `SWC-HVAC-BLEND-DIAG` reconstructs last confirmed zone setpoints, recirculation state and learned flap end-stops from CRC-checked double-buffered NVM. Corrupt or absent NVM defaults to **outside-air recirculation OFF and defrost-capable blend** *(assumption)*, never to full recirculation with unknown flap position.
2. **Defrost dominance.** `SWC-HVAC-DEFROST` accepts `DefrostReq` from the HMI, `HPC-CENTRAL` or a cabin humidity/frost-risk inference, overrides comfort recirculation and seeks windshield air distribution with *[illustrative] 2 s* command issuance; the safety path never waits on 1000BASE-T1 or `HPC-CENTRAL` [Ref 6, Ref 7].
3. **Authority and message validation.** CAN FD command I-PDUs pass AUTOSAR SecOC (MAC + freshness counter via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE) before delivery to SWCs [Ref 3, Ref 4]. SOME/IP climate-setpoint services over 1000BASE-T1 carry a sequence counter with MACsec *(illustrative)*; timeout holds the last safe local climate state [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-IF-002`.
4. **Blower and flap actuation.** `SWC-HVAC-BLOWER` commands the front blower power stage over LIN and supervises current/temperature via the edge module and ZCU eFuse channel; `SWC-HVAC-BLEND-DIAG` commands 5–8 LIN flap nodes at 20 kbit/s with 2–5 s full travel *[sourced]* [Ref 12].
5. **Stall and thermal supervision.** Blower stall, flap end-stop stall and overcurrent are detected by current-sense plausibility against commanded speed/position; eFuse I2t wire protection and hardware comparator cut-off act independently of MCU software [Ref 12, Ref 13].
6. **Load shedding and parked current.** During cold-crank dip the HVAC blower is shed before exterior lighting, PEPS wake and emergency unlock [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-EN-004`; always-on blocks target **<100 µA per 12 V ECU** *(sourced OEM target)* rather than superseded mA-class 01c figures [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §4 G-01.
7. **Diagnostics and calibration.** UDS `0x10`/`0x3E`/`0x28`/`0x85`/`0x22`/`0x2E`/`0x19`/`0x14` over DoIP/CAN FD and UDSonLIN `0x3C`/`0x3D` to the blower/flap responders; `0x27` SecurityAccess or `0x29` Authentication gates writes to defrost curves, shed order and eFuse trip tables [Ref 5, Ref 13].
8. **Update and security lifecycle.** UN R156 01-series signed A/B images preserve learned flap positions and defrost policy on rollback; security events are forwarded to `ECU-SY-SEC` without exporting key material *(assumption)* [Ref 5, Ref 11].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-HVAC` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / not primary.** Defrost is an availability safety goal with a seconds-scale driver reaction, so no discrete edge safety ECU is mandated; the blower eFuse comparator and stall cut-off remain in the ZCU/edge I/O island *(assumption)* [D4 domain](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-FL` hosts the HVAC control partition, CAN FD zone access and LIN 2.2A commander toward front blower and flap responders; 24 V `VAR-CVAN-001` uses code E hardware *(catalogue baseline)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-08. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Multi-zone comfort optimisation, cabin predictive preconditioning and OTA campaign orchestration remain on `HPC-CENTRAL` / `ECU-BD-CLIM-Z`; HVAC executes authenticated setpoints and holds safe defrost-capable state on timeout [D4 domain](../domains/04-body-comfort-lighting.md) §1. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Climate policy can be mirrored on a peer ZCU, but blower/flap power stages cannot be host-swapped at runtime without duplicated high-side drivers (G-11) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** A legacy climate control unit with front/rear LIN blower modules may persist during phased migration; no new HVAC safety function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` control partition; front blower power module and 5–8 LIN flap responders at the air-handling edge; rear blower feed via `ZCU-RL`/`ZCU-RR` (G-08, G-10) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no unstated ADC or DMA performance claim. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `SomeIpSd`) and System Services (`Dem`, `NvM`, `WdgM`, `WdgIf`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise), LIN 2.2A / ISO 17987 commander on 1–20 kbit/s (20 kbit/s typical per HVAC cluster [Ref 12]), 1–8 data bytes, PID parity and checksum; diagnostic frames `0x3C` master request / `0x3D` slave response always classic checksum [Ref 12, Ref 13]; 1000BASE-T1 SOME/IP + SD to `HPC-CENTRAL` and `ECU-BD-CLIM-Z`, DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 8]. QC/T 1210-2024 anti-pinch operating range 9–16 V, −30 °C to 80 °C applies to pinch-relevant body mechanisms [Ref 9]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 8]; 12 V LV 124 limits do not transfer directly. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with ZCU/edge allocation and wake duty cycle set by OEM budget *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3; LV 124 E-19 closed-circuit criterion is measured after 2 h soak and reconciled with that target [Ref 10]. LV 124 E-22 requires outputs to withstand 3× nominal load for 30 min at `Tmax` where applicable [Ref 10]. Blower/fuse nominal currents are *(illustrative)* pending load list and wire gauge [G-09]. |
| **Thermal / EMC** | Blower power-stage derate start 105 °C and cut-back 125 °C *(illustrative)*; ISO 16750-2 explicitly excludes EMC [Ref 8]; emissions/immunity qualified separately under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §2. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for windshield defrost availability and heater/blower fault reaction; QM for comfort setpoint choreography; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 5, Ref 11]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-HVAC` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2-zone front HVAC, single front blower module, 5 LIN flap nodes, heat-pump coupled defrost request | `SWC-HVAC-BLEND-DIAG` disables rear flap NADs by configuration gate; `SWC-HVAC-BLOWER` uses single blower I2t curve |
| `VAR-PSUV-001` (premium SUV) | 3–4 zone climate with rear LIN blower feed and 8 LIN flap nodes, extended defrost/steering-wheel heating | Full flap NAD map; hierarchical UDSonLIN ZCU ↔ rear climate gateway active [G-10] |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced defrost duty, cargo-zone ventilation node, simplified recirculation | 24 V eFuse trip curve and ISO 16750-2 code E qualification; shed order prioritises windshield defrost |

### 1.5 Diagram — logical and physical HVAC topology

```mermaid
flowchart TD
  HMI["HMI and HPC-CENTRAL climate policy"] -->|"SOME/IP and SD over 1000BASE-T1"| GW["ZCU-FL gateway"]
  RLS["ECU-BD-RLS ambient lux frame"] -->|"LIN and CAN FD"| AMB["SWC-HVAC-AMBIENT-IN"]
  GW --> DEF["SWC-HVAC-DEFROST"]
  GW --> BLEND["SWC-HVAC-BLEND-DIAG"]
  DEF -->|"DefrostOverride"| BLOW["SWC-HVAC-BLOWER"]
  DEF -->|"WindshieldBlendCmd"| BLEND
  PWR["ECU-EN-PWR ShedCommand"] --> BLOW
  BLOW --> EFUSE["eFuse and blower current sense"]
  EFUSE --> BMOD["Front blower power module"]
  BLEND -->|"LIN 2.2A 20 kbit/s"| FLAP["5 to 8 LIN flap actuators"]
  BLEND -->|"UDSonLIN 0x3C and 0x3D"| REAR["Rear blower and climate LIN cluster"]
  BLOW --> DEM["Dem and Dcm"]
  BLEND --> DEM
  DEF --> WDG["SBC independent watchdog"]
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-HVAC-FN-001`..`003`, `REQ-BD-IF-001`..`003`, `REQ-BD-CF-001`.

### 1.6 Diagram — AUTOSAR CP R24-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-HVAC-DEFROST"]
    A2["SWC-HVAC-BLOWER"]
    A3["SWC-HVAC-BLEND-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["RTE E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with CanTp and LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["eFuse drivers and SBC watchdog"]
  end
  A1 --> R2
  A2 --> R2
  A3 --> R2
  R1 --> R2
  R2 --> C1
  R2 --> S1
  R2 --> S2
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C4 --> S1
  C3 --> M2
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-HVAC-SW-001`..`003`, `REQ-BD-SE-002`; E2EXf via RTE and SecOC at PduR/CSM per [Ref 2, Ref 3, Ref 4].

---

## 2. Use-Case Catalogue (6 `UC-HVAC-*`)

All ASIL tags, budgets and debounce values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-HVAC-01` | Manual and automatic windshield defrost | HMI `DefrostReq` or inferred frost/humidity risk; KL15 RUN or remote preconditioning | `SWC-HVAC-DEFROST`, `SWC-HVAC-BLEND-DIAG` | ASIL-B availability *(illustrative)* | Recirculation inhibited, windshield blend commanded, blower ramped to calibrated defrost duty within *2 s (illustrative)* | `UC-BD-05`, `REQ-BD-FN-001`, `REQ-BD-SF-001` |
| `UC-HVAC-02` | Defrost dominance over comfort recirculation | Active recirculation and simultaneous defrost request or SOME/IP timeout | `SWC-HVAC-DEFROST`, `SWC-HVAC-BLEND-DIAG` | ASIL-B *(illustrative)* | Outside-air mode forced and held; comfort request denied until defrost cleared and flap position confirmed | `REQ-BD-IF-002`, `REQ-BD-SF-003` |
| `UC-HVAC-03` | Multi-zone setpoint and flap positioning | Authenticated driver/passenger/rear setpoints; 5–8 LIN flap nodes online | `SWC-HVAC-BLEND-DIAG` | QM / P1 | 0.1 K tracking / 0.3 K disturbance rejection target *[sourced research control benchmark]* [Ref 12]; flap end-stop learn via `0x31` | `REQ-BD-CF-002`, `REQ-BD-DI-004` |
| `UC-HVAC-04` | Blower stall, overcurrent and thermal derate | Blower current above trip or junction temperature rising | `SWC-HVAC-BLOWER` | ASIL-B *(illustrative)* / P0 | eFuse I2t trip or PWM derate; Dem snapshot of voltage, current and temperature; defrost-capable fallback where possible | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `B2216` |
| `UC-HVAC-05` | Cold-crank load shedding and recovery | ISO 16750-2 starting dip / `ShedCommand` from `ECU-EN-PWR` [Ref 8] | `SWC-HVAC-BLOWER`, `SWC-HVAC-DEFROST` | ASIL-B defrost retention *(illustrative)* | Blower and rear zone shed first; exterior lighting, PEPS wake and emergency unlock retained; state resync before motor re-enable | `UC-BD-11`, `REQ-BD-EN-004`, `REQ-BD-EN-005` |
| `UC-HVAC-06` | Diagnostics, calibration and signed update | Authorised tester via DoIP/UDS or UDSonLIN; `0x27`/`0x29` before protected writes | `SWC-HVAC-BLEND-DIAG`, all SWCs | QM / security-critical P1 | `0x22` DID read, `0x2E` gated write, `0x31` flap/blower calibration, `0x19`/`0x14` DTC, UN R156 A/B rollback preserving defrost defaults | `UC-BD-12`, `REQ-BD-DI-001`..`004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-HVAC-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-FN-001` | SYS.1 | On `DefrostReq` from HMI, `HPC-CENTRAL` or validated frost-risk inference, the ECU shall inhibit recirculation, command windshield air distribution and request blower duty within the calibrated defrost FTTI *(illustrative 200 ms command, 2 s air response)* with no dependence on 1000BASE-T1 availability. | Preserve driver forward visibility as an availability safety goal. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `REQ-BODY-SEAT-001`, `REQ-BD-FN-001`, `UC-BD-05` | HIL defrost arbitration plus windshield fog chamber | `UC-HVAC-01`, `UC-HVAC-02` |
| `REQ-HVAC-FN-002` | SWE.1 | The ECU shall arbitrate front and rear zone setpoints, map them to blend/recirculation flap commands over LIN and report actual flap position and blower duty back to `ECU-BD-CLIM-Z` with invalid/stale flags. | Deterministic closed-loop multi-zone comfort. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-IF-003`, `REQ-BODY-SYS-003` | LIN schedule trace and HIL setpoint sweep | `UC-HVAC-03` |
| `REQ-HVAC-FN-003` | SWE.1 | On blower stall, flap end-stop stall, open/short load or over-temperature, the ECU shall derate or cut back to a defrost-capable safe state, report a Dem event with snapshot and keep manual defrost available. | Prevent heater/blower fire and retain visibility. | ASIL-B *(illustrative)* | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `REQ-BD-DI-003` | Fault injection on LIN responder, current sense and thermal ADC | `UC-HVAC-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-PT-001` | SYS.2 | Defrost command issuance from valid input shall complete within 50 ms *(illustrative)* and end-to-end availability reaction within FTTI <= 200 ms *(illustrative)*; flap full travel is 2–5 s *[sourced]* and is explicitly decoupled from the defrost command FTTI. | Separate fast safety arbitration from slow mechanical travel. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002`, [Ref 12] | Timestamped HIL bus trace with Ethernet severed | `UC-HVAC-01` |
| `REQ-HVAC-PT-002` | SWE.2 | `SWC-HVAC-DEFROST` shall run in a 10 ms cyclic task, `SWC-HVAC-BLOWER` in a 5 ms task and `SWC-HVAC-BLEND-DIAG` in a 20 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander runs at 20 kbit/s typical within the 1–20 kbit/s LIN 2.2A range with 150 ms frame timeout *(illustrative)* [Ref 12, Ref 14]. | Deterministic isolation of safety-relevant defrost and current supervision. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET target measurement and LIN schedule audit | `UC-HVAC-03`, `UC-HVAC-04` |
| `REQ-HVAC-PT-003` | NFR | HVAC-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* with <500 µA at 24 V and periodic wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 10, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class targets with µA-class budgets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-HVAC-05`, `UC-HVAC-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-SF-001` | SYS.1 | Safety Goal: preserve windshield defrost/defog capability and prevent blower/heater thermal hazard under single-point faults in `ECU-BD-HVAC`; ASIL-B is the catalogue allocation pending OEM HARA [Ref 6, Ref 7]. | Concept-phase safety goal derived from severity, exposure and controllability. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA, FTA, FMEDA sign-off | `UC-HVAC-01`, `UC-HVAC-04` |
| `REQ-HVAC-SF-002` | SYS.2 | TSR: defrost enable and blower power enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, eFuse hardware comparator cut-off and an SBC independent watchdog; safe state = outside-air recirculation OFF, defrost-capable blend, blower off or derated. | Detect random and systematic faults; ensure FFI between ASIL-B defrost and QM comfort runnables per ISO 26262-9 [Ref 7]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-004`, `REQ-BD-EN-003` | Fault injection on CRC, counter, dual-word, current sense and watchdog | `UC-HVAC-01`, `UC-HVAC-04` |
| `REQ-HVAC-SF-003` | SWE.1 | SSR: a `ShedCommand` shall never shed the defrost minimum duty or recirculation-veto state; E2E/SecOC rejection shall hold last safe state and report `Dem`; loss of LIN flap feedback shall not command an unverified recirculation close. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* | `REQ-BD-SF-003`, `REQ-BD-IF-004`, `REQ-BD-EN-004` | Unit fault injection and integration HIL | `UC-HVAC-02`, `UC-HVAC-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-SE-001` | SYS.2 | CAN FD defrost, blower and shed command I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Authenticity and freshness of actor commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-HVAC-01` |
| `REQ-HVAC-SE-002` | SWE.1 | Protected diagnostic writes to defrost curves, blower I2t/eFuse trip curves and flap calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 5, Ref 11]. | Block unauthorised calibration and downgrade. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-HVAC-06` |
| `REQ-HVAC-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, duplicate LIN NAD responses and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on diagnostic and service ports | `UC-HVAC-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-DI-001` | SYS.2 | The HVAC partition shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` storing events and snapshots; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 5, Ref 13]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-HVAC-06` |
| `REQ-HVAC-DI-002` | SWE.2 | LIN blower and flap responders shall be reachable via UDSonLIN segmented transport on `0x3C` master request / `0x3D` slave response with classic checksum, unique NAD and functional NAD `0x7E` single-frame only; hierarchical ZCU ↔ rear climate ↔ leaf gateway and schedule starvation detection apply where a DCU/climate unit commands leaf nodes (G-10) [Ref 12, Ref 13]. | Reach front and rear air-handling responders. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002`, G-10 | Multi-frame gateway and starvation fault test | `UC-HVAC-03`, `UC-HVAC-06` |
| `REQ-HVAC-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, ambient/junction temperature, blower current, flap position and SecOC/E2E failure counters; `0x31` RoutineControl shall cover flap end-stop learn, blower stall self-test and eFuse self-test with checksummed NVM result *(DTC hex codes illustrative)* [Ref 5, Ref 13]. | Traceable diagnosis and EOL calibration. | QM / ASIL-B *(illustrative)* | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-HVAC-04`, `UC-HVAC-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent blower/flap groups at a configuration gate rather than by unconditional software branching; invalid CRC defaults to defrost-capable safe coding. | One binary family across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-HVAC-03`, `UC-HVAC-05` |
| `REQ-HVAC-CF-002` | SWE.2 | LDF, NAD tables, flap mapping and blower eFuse trip curves shall be generated from canonical D4 topology with CRC-protected calibration sets; each eFuse channel is bound to wire gauge, inrush profile and I2t curve (G-09) [Ref 12, Ref 13]. | Avoid frame collision, calibration drift and wire damage. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004`, G-09 | LDF static audit and eFuse I2t bench trace | `UC-HVAC-03`, `UC-HVAC-04` |
| `REQ-HVAC-CF-003` | SWE.3 | Market coding shall select UN R21/R48-linked defrost and regional defog policy by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 8]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-HVAC-01`, `UC-HVAC-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE [Ref 2] and SecOC MAC + freshness on defrost, blower and shed commands [Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-HVAC-01`, `UC-HVAC-05` |
| `REQ-HVAC-IF-002` | SYS.2 | Climate setpoints and defrost requests over SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe local defrost-capable state and never assert recirculation. | SOA orchestration without comfort or safety downgrade. | ASIL-B *(illustrative)* | `REQ-BD-IF-002` | SiL service-loss test | `UC-HVAC-02` |
| `REQ-HVAC-IF-003` | SWE.2 | LIN blower/flap frames shall carry 1–8 data bytes with PID parity and enhanced checksum for 2.x responders; diagnostic frames `0x3C`/`0x3D` use classic checksum; safety-relevant blower/flap frames add a payload counter *(illustrative)* at 20 kbit/s typical [Ref 12, Ref 14]. | Detect corrupted or stale LIN actuator data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-HVAC-03`, `UC-HVAC-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HVAC-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B as specified by the vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 8]. | Electrical stress survival without unsafe blower state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-HVAC-05` |
| `REQ-HVAC-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 10]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 8]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-HVAC-04` |
| `REQ-HVAC-EN-003` | HWE | Blower power stage and eFuse channels shall derate current on junction-temperature rise and cut back to a defrost-capable state before thermal shutdown *(derate 105 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` where applicable [Ref 10, G-09]. | Prevent thermal damage and preserve visibility. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004`, G-09 | Thermal chamber load test and eFuse trip measurement | `UC-HVAC-04`, `UC-HVAC-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HVAC-001` | D4 HVAC intent: windshield visibility, zone comfort, safe blower/flap actuation, µA parked current and diagnostic service across `VAR-*` | `ATP-HVAC-001` (Acceptance Test Plan) | Vehicle-level defrost, comfort and energy acceptance | `REQ-HVAC-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-HVAC-001` | Vehicle functional and safety goals: defrost availability, recirculation veto, blower thermal safety, HARA confirmation of ASIL-B *(illustrative)* | `ATP-HVAC-002` (Vehicle Acceptance) | HARA validation, fog-chamber and cold-crank acceptance | `REQ-HVAC-FN-001`, `REQ-HVAC-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-HVAC-001` | Allocation to `ZCU-FL` + edge blower/flap modules; CAN FD + LIN + SOME/IP; TSR, FTTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G3 client | `STP-HVAC-001` (System Test Plan) | HIL network fault injection, defrost FTTI, crank dips, rear-zone gateway | `REQ-HVAC-PT-001`, `REQ-HVAC-SF-002`, `REQ-HVAC-IF-001` | **Status**: Approved |
| `HWE` | `HWE-HVAC-001` | Blower eFuse groups, current/temperature sensing, LIN/CAN FD transceivers, SBC watchdog and hardware cut-off, ISO 16750-2 / LV 124 limits | `STP-HVAC-002` (Hardware Integration Test) | Bench electrical stress, stall/short circuit, E-19/E-22, thermal derate | `REQ-HVAC-EN-001`..`003`, `REQ-BD-SF-004` | **Status**: Approved |
| `SWE.1` | `SWE1-HVAC-001` | Software safety and security requirements: dual-inverted enables, E2E checks, SecOC rejection, defrost dominance, shed priority, Dem reporting, FFI | `ITP-HVAC-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-HVAC-SF-003`, `REQ-HVAC-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-HVAC-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-HVAC-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-HVAC-PT-002`, `REQ-HVAC-DI-002`, `REQ-HVAC-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-HVAC-001` | Module/detailed design: per-SWC state machines, defrost arbitration table, flap/blower plausibility, bounded loops and error return codes | `UTP-HVAC-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-HVAC-DI-003`, `REQ-HVAC-CF-003`, `REQ-HVAC-IF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-HVAC-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-HVAC-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-HVAC-SF-002`, `REQ-HVAC-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-HVAC-001`..`002` | `DOM-HVAC-001`, `SYS1-HVAC-001` | `REQ-HVAC-FN-001`..`003`, `REQ-HVAC-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-HVAC-01`..`06` pass; fog-chamber defrost and crank acceptance witnessed |
| System | `STP-HVAC-001`..`002` | `SYS2-HVAC-001`, `HWE-HVAC-001` | **Implements**: `SYS2-HVAC-001`, `HWE-HVAC-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FTTI, E-19/E-22 and thermal derate pass |
| Integration | `ITP-HVAC-001`..`002` | `SWE1-HVAC-001`, `SWE2-HVAC-001` | **Implements**: `SWE1-HVAC-001`, `SWE2-HVAC-001` | `**Status**: Approved` on `SWE.2` | SecOC/E2EXf, UDS/UDSonLIN, variant coding and rear-zone gateway pass |
| Unit | `UTP-HVAC-001`..`002` | `SWE3-HVAC-001`, `SWE4-HVAC-001` | **Implements**: `SWE3-HVAC-001`, `SWE4-HVAC-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on safety guards; WCET within budget |

`SWE1-HVAC-001` **Implements**: `SYS2-HVAC-001`; `SWE2-HVAC-001` **Implements**: `SWE1-HVAC-001`; `SWE3-HVAC-001` **Implements**: `SWE2-HVAC-001`; `SWE4-HVAC-001` **Implements**: `SWE3-HVAC-001`. **Status**: Approved *(pending OEM HARA, TARA and calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-HVAC-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-HVAC-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-HVAC-001`, `STP-HVAC-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-HVAC-001` | HARA / FTA / FMEA for defrost, blower stall and thermal | Feeds `SYS1-HVAC-001` Safety Goal and `SYS2-HVAC-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-HVAC-001`, `ITP-HVAC-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-HVAC-001`, `UTP-HVAC-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-HVAC-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — global defrost, cold-crank and rear-zone interaction

```mermaid
sequenceDiagram
  participant "HMI or HPC" as HPC
  participant "ECU-EN-PWR" as PWRMGR
  participant "SWC-HVAC-DEFROST" as DEF
  participant "SWC-HVAC-BLOWER" as BLOW
  participant "SWC-HVAC-BLEND-DIAG" as BLEND
  participant "LIN blower and flap nodes" as LIN
  participant "Dem and Dcm" as DEM
  HPC->>DEF: "DefrostReq SOME/IP with sequence counter"
  DEF->>BLEND: "OutsideAir and WindshieldBlend override"
  DEF->>BLOW: "DefrostBlowerDuty with E2E"
  BLEND->>LIN: "LIN flap position commands"
  LIN-->>BLEND: "FlapPos and stall status with counter"
  PWRMGR->>BLOW: "ShedCommand cold crank"
  BLOW->>BLOW: "Shed comfort blower, keep defrost minimum"
  BLOW->>DEM: "Dem event on stall or eFuse trip"
  DEF->>DEM: "Snapshot voltage and defrost state"
```

Traces: `REQ-HVAC-FN-001`, `REQ-HVAC-PT-001`, `REQ-HVAC-SF-003`, `REQ-HVAC-EN-001`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-HVAC-DEFROST` | `SWC-BD-DEFROST` | ASIL-B | Windshield defrost/defog safety arbitration, recirculation veto, safe-state retention |
| `SWC-HVAC-BLOWER` | `SWC-BD-BLOWER` | ASIL-B | Blower duty command, eFuse/I2t supervision, stall/thermal derate and crank shedding |
| `SWC-HVAC-BLEND-DIAG` | `SWC-BD-BLEND` + `SWC-BD-DIAG` | QM / ASIL-B availability | Zone setpoint and 5–8 LIN flap arbitration, position learn, UDS/UDSonLIN gateway |

### 5.1 `SWC-HVAC-DEFROST` — Windshield Defrost and Visibility Safety Arbiter

**Responsibility.** Arbitrate HMI, `HPC-CENTRAL` and inferred frost/humidity defrost requests with top priority over comfort recirculation; issue defrost blend and blower minimum duty over E2E-protected RTE ports and hold defrost-capable state on communication loss [D4 domain](../domains/04-body-comfort-lighting.md) §5.8.

**Implements**: `SWE1-HVAC-001`, `REQ-HVAC-FN-001`, `REQ-HVAC-SF-003`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  HMI["DefrostReq HMI and HPC SOME/IP"] --> E2E["RTE E2EXf and SecOC status"]
  SENS["Cabin humidity and temperature plausibility"] --> PL["Frost risk estimator"]
  PWR["PowerModeState from BCM"] --> ARB["Defrost priority arbiter"]
  E2E --> ARB
  PL --> ARB
  ARB --> VETO["Recirculation veto and dual-inverted enable"]
  VETO --> BLEND["WindshieldBlendCmd to BLEND-DIAG"]
  VETO --> BLOW["DefrostBlowerDuty to BLOWER"]
  ARB --> DEM["Dem defrost fault reporting"]
  WDG["SBC independent watchdog"] --> VETO
```

Traces: `REQ-HVAC-FN-001`, `REQ-HVAC-SF-002`, `REQ-HVAC-IF-002`.

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["Outside air, recirculation OFF, Dem NVM fault"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID OK"]
  E2E -->|"No"| HOLD["Hold last safe defrost state and Dem E2E fault"]
  E2E -->|"Yes"| REQ["DefrostReq active or frost risk above threshold"]
  REQ -->|"Yes"| OVR["Override recirculation and set windshield blend"]
  REQ -->|"No"| CLR["Clear override only on confirmed defrost OFF"]
  OVR --> SEND["Publish dual-inverted enable and blower minimum duty"]
  CLR --> SEND
  SEND --> END["Publish DefrostState and Dem status"]
```

Traces: `REQ-HVAC-FN-002`, `REQ-HVAC-SF-003`; frost-risk thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (defrost override and SOME/IP timeout)

```mermaid
sequenceDiagram
  participant "HPC" as HPC
  participant "SWC-HVAC-DEFROST" as DEF
  participant "SWC-HVAC-BLEND-DIAG" as BLEND
  participant "SWC-HVAC-BLOWER" as BLOW
  participant "Dem" as DEM
  HPC->>DEF: "Recirculation ON comfort request"
  DEF->>DEF: "Defrost active, deny recirculation"
  DEF->>BLEND: "OutsideAir and WindshieldBlend with E2E"
  DEF->>BLOW: "DefrostBlowerDuty minimum"
  BLEND-->>DEF: "FlapPos confirmed after LIN travel"
  HPC--xDEF: "SOME/IP timeout 300 ms"
  DEF->>DEF: "Hold last safe defrost-capable state"
  DEF->>DEM: "Dem event SOME/IP timeout with snapshot"
```

Traces: `REQ-HVAC-IF-002`, `REQ-HVAC-SF-003`, `REQ-HVAC-PT-001`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "DEFROST_IDLE" as IDLE
  state "DEFROST_ACTIVE" as ACTIVE
  state "RECIRC_VETO_HOLD" as HOLD
  state "DEFROST_SAFE" as SAFE
  [*] --> IDLE
  IDLE --> ACTIVE: "Valid DefrostReq or frost risk"
  ACTIVE --> HOLD: "Command source timeout"
  HOLD --> ACTIVE: "Valid command restored"
  ACTIVE --> IDLE: "Defrost OFF and flap confirmed"
  ACTIVE --> SAFE: "E2E or NVM or watchdog fault"
  HOLD --> SAFE: "Dual-inverted enable invalid"
  SAFE --> ACTIVE: "Fault cleared and calibrated retry"
```

Traces: `REQ-HVAC-FN-001`, `REQ-HVAC-SF-002`, `REQ-HVAC-SF-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `DefrostReq`, `ClimateSetpoint`, `PowerModeState` via RTE; humidity/temperature plausibility; `E2EXf` and SecOC status; NVM variant defrost table. |
| **Outputs** | `WindshieldBlendCmd`, `RecircVeto`, `DefrostBlowerDuty`, `DefrostState`, dual-inverted enable word, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; WCET <= 30 % of period *(illustrative)* [Ref 6, Ref 7]. |
| **Calibration** | Defrost FTTI, frost-risk hysteresis, minimum blower duty, flap confirmation timeout *(illustrative)*; CRC-protected NVM dataset selected by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Defrost command E2E invalid `U0140` *(illustrative)*; recirculation flap stuck `B2216-01` *(illustrative)*; defrost minimum duty unavailable `B2216-02` *(illustrative)*; read via `0x19`, clear via `0x14`, defrost policy learn via `0x31` [Ref 5, Ref 13]. |

---

### 5.2 `SWC-HVAC-BLOWER` — Blower Drive, eFuse and Thermal Supervision

**Responsibility.** Convert validated `BlowerDuty` and `DefrostBlowerDuty` into a LIN blower-module speed request with ZCU eFuse current and temperature supervision; enforce crank shedding priority and hardware cut-off independent of MCU software [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-08, G-09.

**Implements**: `SWE1-HVAC-001`, `REQ-HVAC-FN-003`, `REQ-HVAC-EN-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  IN1["BlowerDuty and DefrostBlowerDuty"] --> E2E["RTE E2EXf check"]
  SHED["ShedCommand from ECU-EN-PWR"] --> ARB["Duty arbiter and shed gate"]
  E2E --> ARB
  ADC["ADC current sense and die temperature"] --> SUP["eFuse I2t supervisor"]
  CFG["NVM eFuse trip curve and wire gauge"] --> SUP
  ARB --> LIN["LIN 2.2A commander to blower module"]
  SUP --> ARB
  SUP --> DEM["Dem stall overcurrent thermal event"]
  HW["Hardware comparator cut-off"] --> LIN
  WDG["SBC independent watchdog"] --> HW
```

Traces: `REQ-HVAC-FN-003`, `REQ-HVAC-SF-002`, `REQ-HVAC-EN-003`, G-09.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFG["Variant and eFuse CRC valid"]
  CFG -->|"No"| SAFE["Safe-off with defrost-capable flag and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID OK"]
  E2E -->|"No"| HOLD["Hold last safe duty and Dem E2E fault"]
  E2E -->|"Yes"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| MIN["Apply defrost minimum duty or shed comfort blower"]
  SHED -->|"No"| TRIP["eFuse I2t or hardware comparator trip"]
  MIN --> TRIP
  TRIP -->|"Yes"| CUT["Hardware cut-off and Dem overcurrent"]
  TRIP -->|"No"| STALL["Blower stall signature current high and no speed feedback"]
  STALL -->|"Yes"| LATCH["Latch DTC and disable blower group"]
  STALL -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate, retain defrost minimum if possible"]
  TEMP -->|"No"| DRIVE["Publish LIN blower duty with counter"]
  DERATE --> DRIVE
  LATCH --> DEM["Dem event with voltage current temperature snapshot"]
  CUT --> DEM
```

Traces: `REQ-HVAC-FN-003`, `REQ-HVAC-EN-003`, `REQ-HVAC-PT-002`; trip and derate thresholds *(illustrative)*.

#### 5.2.3 Interaction sequence (blower stall and diagnostic readback)

```mermaid
sequenceDiagram
  participant "SWC-HVAC-DEFROST" as DEF
  participant "SWC-HVAC-BLOWER" as BLOW
  participant "Blower module and eFuse" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  DEF->>BLOW: "DefrostBlowerDuty 60 percent with E2E"
  BLOW->>HW: "LIN blower speed command with counter"
  HW-->>BLOW: "Current sense and speed feedback"
  HW-->>BLOW: "Stall signature and I2t threshold exceeded"
  BLOW->>HW: "Hardware cut-off and latch-off"
  BLOW->>DEM: "Dem_SetEventStatus blower stall with snapshot"
  DCM->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>DCM: "DTC B2216-03 and snapshot"
  BLOW-->>DEF: "BlowerStatus degraded"
```

Traces: `REQ-HVAC-DI-001`, `REQ-HVAC-DI-003`, `REQ-HVAC-SF-002`; DTC hex illustrative.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "BLOWER_OFF" as OFF
  state "BLOWER_RUN" as RUN
  state "CRANK_SHED" as SHED
  state "THERMAL_DERATE" as DERATE
  state "STALL_LATCH" as STALL
  state "EFUSE_TRIP" as TRIP
  [*] --> OFF
  OFF --> RUN: "E2E OK and duty above zero"
  RUN --> SHED: "ShedCommand cold crank"
  SHED --> RUN: "Supply recovered and resync complete"
  RUN --> DERATE: "Junction above derate threshold"
  DERATE --> RUN: "Temperature recovered"
  RUN --> STALL: "Stall signature confirmed"
  RUN --> TRIP: "Hardware comparator trip"
  STALL --> OFF: "Root cause cleared and calibrated retry"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
  OFF --> RUN: "Defrost demand overrides comfort shed"
```

Traces: `REQ-HVAC-FN-003`, `REQ-HVAC-EN-003`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `BlowerDuty`, `DefrostBlowerDuty`, `ShedCommand`, `PowerModeState` via RTE; ADC current/temperature; LIN speed feedback; NVM eFuse curves; `E2EXf` return code. |
| **Outputs** | `BlowerStatus`, `BlowerFaultBitmap`, `Dem` events, LIN blower speed frame with counter, dual-inverted hardware cut-off enable. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; immediate hardware comparator interrupt path for overcurrent cut-off; WCET <= 30 % of period *(illustrative)* [Ref 6, Ref 7]. |
| **Calibration** | Per-channel nominal current, I2t curve, wire gauge, derate start 105 °C / cut-off 125 °C, stall debounce *(illustrative)*; CRC-protected NVM selected by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Blower open load `B2216-01` *(illustrative)*; short to ground `B2216-02` *(illustrative)*; motor stall `B2216-03` *(illustrative)*; overcurrent/thermal cut-back `B2216-04` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` [Ref 5, Ref 13]. |

---

### 5.3 `SWC-HVAC-BLEND-DIAG` — Zone Flap, LIN Gateway and Diagnostics

**Responsibility.** Arbitrate front/rear zone setpoints, drive and learn 5–8 LIN flap end-stops, route DoIP/UDS to blower and rear-zone LIN responders, and manage NVM calibration with authentication gates [Ref 12, Ref 13, G-10].

**Implements**: `SWE1-HVAC-001`, `REQ-HVAC-DI-002`, `REQ-HVAC-CF-002`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  ZONE["Zone setpoints from CLIM-Z and HPC"] --> ARB["Setpoint to flap map"]
  DEF["WindshieldBlendCmd from DEFROST"] --> ARB
  ARB --> LIN["LIN 2.2A commander 20 kbit/s"]
  LIN --> FLAP["5 to 8 flap responders"]
  LIN --> REAR["Rear blower and climate LIN cluster"]
  DCM["Dcm UDS L5 to L7"] --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN
  CFG["LDF NAD and calibration NVM"] --> GW
  GW --> DEM["Dem and FiM"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> CFG
```

Traces: `REQ-HVAC-DI-002`, `REQ-HVAC-CF-002`, `REQ-HVAC-IF-003`, G-10.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> LDF["LDF and NAD map CRC valid"]
  LDF -->|"No"| SAFE["Safe flap position outside air and Dem"]
  LDF -->|"Yes"| DIAG["Diagnostic request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected write"]
  AUTH -->|"No"| NEG["Send UDS negative response and log event"]
  AUTH -->|"Yes"| ROUTE["Segment 0x3C and 0x3D to target NAD"]
  DIAG -->|"No"| E2E["Zone setpoint E2E OK"]
  E2E -->|"No"| HOLD["Hold last confirmed flap position and Dem"]
  E2E -->|"Yes"| STALL["Flap stall or position implausible"]
  STALL -->|"Yes"| LATCH["Latch DTC and inhibit unverified recirculation"]
  STALL -->|"No"| CMD["Publish flap target with counter"]
  ROUTE --> END["Publish gateway status"]
  CMD --> END
  LATCH --> END
  NEG --> END
```

Traces: `REQ-HVAC-DI-002`, `REQ-HVAC-DI-003`, `REQ-HVAC-SE-002`; UDS service mapping per [Ref 5, Ref 13].

#### 5.3.3 Interaction sequence (UDSonLIN flap calibration through rear gateway)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-FL" as DCM
  participant "SWC-HVAC-BLEND-DIAG" as BLEND
  participant "Rear climate LIN commander" as REAR
  participant "Flap responder NAD" as FLAP
  participant "Dem" as DEM
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 flap end-stop learn"
  DCM->>BLEND: "Gated routine request"
  BLEND->>REAR: "DoIP UDS gateway to rear climate"
  REAR->>FLAP: "UDSonLIN 0x3C segmented request"
  FLAP-->>REAR: "UDSonLIN 0x3D segmented response"
  REAR-->>BLEND: "Learn result plus checksum"
  BLEND->>DEM: "Store calibration result in NVM"
  BLEND-->>DCM: "Routine positive response"
```

Traces: `REQ-HVAC-DI-002`, `REQ-HVAC-DI-003`, `REQ-BD-SE-003`, G-10.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "FLAP_INIT" as INIT
  state "FLAP_TRACK" as TRACK
  state "FLAP_LEARN" as LEARN
  state "FLAP_STALL" as STALL
  state "GATEWAY_ACTIVE" as GW
  state "FLAP_SAFE" as SAFE
  [*] --> INIT
  INIT --> TRACK: "End-stop learn valid"
  TRACK --> LEARN: "UDS 0x31 with authentication"
  LEARN --> TRACK: "Learn result checksummed in NVM"
  TRACK --> STALL: "Position stall or LIN timeout"
  STALL --> SAFE: "Outside air, recirculation inhibited"
  SAFE --> TRACK: "Fault cleared and end-stop relearned"
  TRACK --> GW: "Diagnostic session active"
  GW --> TRACK: "Session timeout S3Server"
```

Traces: `REQ-HVAC-FN-002`, `REQ-HVAC-DI-002`, `REQ-HVAC-DI-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `ClimateSetpoint`, `WindshieldBlendCmd`, `RecircVeto`, LDF/NAD NVM, UDS requests from `Dcm`, LIN flap position/counter frames. |
| **Outputs** | LIN flap targets, UDSonLIN `0x3C` segmented frames, `FlapPosState`, `Dem` events, checksummed NVM calibration. |
| **Scheduling** | 20 ms cyclic runnable in QM partition with ASIL-B flap veto port; UDSonLIN gateway in 10 ms diagnostic task; WCET <= 30 % of period *(illustrative)* [Ref 1, Ref 13]. |
| **Calibration** | 5–8 flap NAD map, 2–5 s full travel *[sourced]*, 150 ms LIN frame timeout *(illustrative)*, end-stop learn offsets, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 12, Ref 13]. |
| **Failure modes / DTC / UDS** | Flap stall `B2216-05` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; NAD collision `B2216-07` *(illustrative)*; NVM calibration CRC `B2216-06` *(illustrative)*; read via `0x19`, clear via `0x14`, learn via `0x31` [Ref 5, Ref 13]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define HVAC_ENABLE_OK        UINT16_C(0xA55Cu)
#define HVAC_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  defrost_veto;
} Hvac_SafetyEnableType;

static Hvac_SafetyEnableType g_hvac_enable = {
    HVAC_ENABLE_OK, HVAC_ENABLE_INVERSE, 0u, 0u, 1u
};

uint8_t Hvac_IsDefrostEnableValid(const Hvac_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == HVAC_ENABLE_OK) &&
        (p->inverse == HVAC_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->defrost_veto == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check: hold last safe outside-air defrost state,
   call Dem_SetEventStatus, and never assert the dual-inverted enable word. */
```

Traces: `REQ-HVAC-SF-002`, `REQ-HVAC-SF-003`, `REQ-HVAC-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Blower motor stall / open load | Current-sense vs speed feedback, off-state diagnostic window | Cut blower group, preserve defrost demand and report | `B2216-01`, `B2216-03` | `0x19`, `0x14`, `0x31` blower self-test | `REQ-HVAC-FN-003` |
| Blower short to ground or overcurrent | Hardware comparator + I2t wire model | Hardware latch-off, Dem snapshot | `B2216-02`, `B2216-04` | `0x19` snapshot, `0x22` current DID | `REQ-HVAC-EN-003`, G-09 |
| Thermal overload | Junction temperature model / sensor | PWM derate then cut-back, defrost minimum retained if feasible | `B2216-04` | `0x22` temperature DID | `REQ-HVAC-EN-003` |
| Flap stall or LIN timeout | Position plausibility + LIN frame counter | Outside air, recirculation inhibited | `B2216-05`, `U0140` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-HVAC-DI-002` |
| NVM calibration CRC invalid | Double-buffer CRC compare | Safe defrost-capable coding | `B2216-06` | `0x31` restore calibration | `REQ-HVAC-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, hold last safe state, log security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-HVAC-SE-001` |
| SOME/IP climate request timeout | Sequence counter + SD TTL | Hold last safe defrost-capable state | `U0140` | `0x19`, `0x22` | `REQ-HVAC-IF-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-HVAC` as one canonical entry, but D4 reality analysis splits HVAC control logic (ZCU/HPC) from air-handling power electronics (front/rear blower modules and 5–8 LIN flap actuators) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §4 G-08. Treating all HVAC functions as software inside `ZCU-FL` without describing the edge blower power stage is an oversimplification.
- **Flap count, bit rate and travel time.** 5–8 LIN flap nodes at 20 kbit/s and 2–5 s full travel are *[sourced]* production-cluster characteristics [Ref 12]; 0.1 K tracking / 0.3 K disturbance rejection is a research MPC benchmark, **not** a normative requirement. All defrost FTTI, 150 ms LIN timeout, 30 % WCET, 105/125 °C derate/cut-off and DTC hex values remain *(illustrative)* / *(assumption)* pending OEM HARA, TARA, thermal and electrical validation.
- **Parked-current reconciliation (G-01).** Superseded 01c D4 figures (<5 mA per ZCU, <25 mA aggregate) are replaced here by <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, allocated across ZCU sleep blocks and always-on LIN wake circuitry; LV 124 E-19 is measured after 2 h soak with periodic wake duty accounted separately [Ref 10, G-01].
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE and treats the communication stack as a QM black channel; the receiving SWC **must evaluate the E2E check return code** [Ref 2]. SecOC is integrated at PduR with CSM and a Freshness Manager [Ref 3]. Dcm is network-independent at OSI layers 5–7, with PduR handling network-specific transport [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Safety attribution and SEooC caveat (G-03).** ASIL-B on defrost is the catalogue allocation pending OEM HARA; ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs ASIL decomposition and coexistence criteria, and no FFI claim is made without a partition proof [Ref 6, Ref 7]. Where automatic frost-risk inference uses sensor fusion, ISO 21448:2022 SOTIF plausibility analysis is an *(assumption)* follow-up; UN R156 01 series (in force 2026-06-04) applies to signed A/B climate-map updates [Ref 11].
- **Electrical and EMC scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 8]; LV 124 Part I covers electrical tests E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) but is not an EMC standard [Ref 10]. EMC is qualified separately under CISPR 25, ISO 11452 and UN R10.
- **Failover honesty (G-11).** Climate policy may fail over logically to a peer ZCU, but blower and flap power stages cannot be host-swapped at runtime without duplicated high-side drivers; safe-state proof must cover ZCU reset, eFuse trip and Ethernet loss [G-11].
- **Open calibration ledger.** OEM HARA/ASIL sign-off for defrost; eFuse I2t curve per wire gauge and blower inrush [G-09]; µA sleep allocation and wake duty cycle [G-01]; LDF schedules, NAD assignments and rear-zone UDSonLIN gateway hierarchy [G-10]; SecOC freshness sync and HSM key provisioning; production DID/RID/DTC numbers; 24 V `VAR-CVAN-001` supply-code qualification; thermal derate curves and 2 h E-19 soak results.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [current release overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_TR_Methodology R24-11 (E2E Transformer and SecOC integration)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [UDSonLIN addressing reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
6. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 — concept phase](https://www.iso.org/standard/68383.html) (accessed 2026-12-26).
7. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
8. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
9. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2 (9–16 V, -30 °C to 80 °C)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
10. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests, public copy (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [test overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).
11. UNECE. [UN Regulation No. 156, 01 series (software updates and software update management system, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) and [UN R155 cybersecurity](https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system) (accessed 2026-12-26).
12. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html); [HVAC ECU architecture guide (5–8 LIN flap nodes, 20 kbit/s, 2–5 s travel, 0.1 K / 0.3 K research controller)](https://www.embien.com/automotive-insights/climate-control-module-ecu-hvac-architecture) (accessed 2026-12-26).
13. ISO. [ISO 14229-7 sample — UDSonLIN 0x3C/0x3D and NAD addressing](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf); AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
14. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).

