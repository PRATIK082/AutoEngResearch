# ECU-BD-AQ ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

# ECU-BD-AQ — Cabin PM/VOC Sensing, Fragrance Dosing and Ioniser: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-AQ` · **Canonical name:** Cabin PM/VOC sensing, fragrance dosing, ioniser · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-21`, hosted in `ZCU-FL`, `S32K3` SoC class, LIN + SOME/IP + AUTOSAR CP, QM, placement `G2 + G3 client` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5; [D4 derivation](../domains/04-body-comfort-lighting.md) §6).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. `ECU-BD-AQ` is a QM comfort/air-quality function; no ISO 26262 ASIL is allocated here, and no cabin-air health or ozone limit is claimed as normative without the applicable market regulation and type-approval test report. DTC hex codes, NADs, dosing periods, sensor thresholds and task periods are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-AQ` is a **logical ECU function** hosted in `ZCU-FL`, not a discrete metal box: it acquires cabin and intake particulate (PM2.5) and volatile-organic-compound (VOC) sensor data over LIN, computes a bounded `AirQualityIndex`, commands fragrance dosing and ioniser high-voltage stages, and publishes air-quality state to `ECU-BD-HVAC` / `ECU-BD-CLIM-Z` for fresh/recirculation decisions and to `HPC-COCKPIT` for driver information [Ref 1, Ref 2, Ref 3]. All actuation is QM and strictly subordinate to defrost/demist visibility priority (`REQ-BODY-CLI-005`): any defrost request forces fresh air and suspends recirculationAdvice, fragrance dosing and ioniser operation *(assumption)*.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-AQ-DIAG` reconstructs fragrance cartridge level and ioniser duty counters from CRC-checked double-buffered NVM; invalid NVM disables dosing and ioniser until a secured recalibration *(assumption)*.
2. **Sensor validation and plausibility.** CAN FD/SOME/IP service requests from `HPC-HMI` and LIN frames from PM/VOC responders are checked by SecOC/E2EXf and LIN PID parity + enhanced checksum [Ref 4, Ref 5, Ref 6]. `SWC-BD-PM-VOC` applies range, rate-of-change and cross-sensor plausibility checks, a 10-min continuous recirculation boundary *(illustrative, aligned with `REQ-BODY-CLI-005`)* and a fresh-air default on LIN timeout `U1D43-87` [Ref 1].
3. **Fragrance dosing safety.** `SWC-BD-FRAGRANCE` drives the dosing pump only while cabin occupancy and ventilation conditions are valid, enforces a bounded dose-per-hour and cartridge-empty detection, and inhibits dosing when recirculation is active beyond the calibrated limit or defrost is requested *(assumption)*.
4. **Ioniser supervision.** `SWC-BD-IONISER` generates the ioniser high-voltage drive with current/leakage read-back, enforces a leakage cut-off and an ozone-critical inhibit that is calibrated against the applicable market cabin-air requirement *(assumption pending OEM cabin-air test)*, and de-energises on door-open or occupancy absence *(assumption)*.
5. **Defrost and visibility dominance.** Auto-recirculation and fragrance/ioniser outputs never override `DefrostReq` from `ECU-BD-HVAC`; fresh air is always available as a manual fallback [Ref 1]. ISO 21448:2022 SOTIF analysis addresses predictable performance limitations such as PM sensor cross-sensitivity, slow response and automatic recirculation reducing fresh-air exchange [Ref 7].
6. **Diagnostics and secure calibration.** `SWC-BD-AQ-DIAG` stores Dem events and supports UDS `0x19`/`0x14`/`0x22`/`0x2E`/`0x2F`/`0x31`, gating protected dosing/ioniser calibration behind `0x27` SecurityAccess or `0x29` Authentication [Ref 8, Ref 9].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-AQ` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Not applicable.** QM air-quality and fragrance/ioniser functions have no < 20 ms safety loop; defrost/visibility safety decisions remain in `ECU-BD-HVAC` / `ECU-BD-CLIM-Z` [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** LIN sensor/actuator commander, dosing pump driver and ioniser HV enable reside in `ZCU-FL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client.** Air-quality index presentation, fragrance profile selection and OTA campaign orchestration remain on `HPC-COCKPIT` / `HPC-CENTRAL`; `ECU-BD-AQ` executes authenticated local commands [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G4** | Redundancy, portability, failover across hardware | **Passive.** On `ZCU-FL` loss, `ECU-BD-HVAC` defaults to fresh-air ventilation; fragrance/ioniser remain off — no active peer takeover is required *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy LIN PM2.5 sensor modules may persist during phased zonal migration; no new air-quality function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary; PM/VOC sensor, fragrance dosing cartridge/pump and ioniser module attached on LIN/private power per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 4]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `LinTp`, `SecOC`, `SomeIpXf` bridge to HPC, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions cited where unchanged [Ref 4, Ref 5, Ref 8, Ref 10]. |
| **Networks** | LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes, PID parity and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum; CAN FD zone/trunk and 1000BASE-T1 + SOME/IP + SD to `HPC-COCKPIT` *(assumption)* [Ref 6, Ref 9, Ref 11]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 12]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply, and E-22 outputs withstand ≥ 3× nominal for 30 min at `Tmax` [Ref 13]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 12]; LV 124 Part I 12 V limits do not transfer directly [Ref 13]. |
| **Thermal / EMC** | Ioniser HV stage and dosing pump thermal cut-back *(illustrative thresholds)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 14, Ref 15, Ref 12]. RF immunity must not trigger spurious dosing or ioniser HV leakage. |
| **Safety / security / SOTIF** | QM for all functions; ISO 21448:2022 SOTIF for PM/VOC sensor performance limits and recirculation side effects [Ref 7]; ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*; cabin-air emission/ozone compliance is a market-specific type-approval/test obligation *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-AQ` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Cabin PM2.5 sensor and AirQualityIndex only; no fragrance or ioniser | `SWC-BD-PM-VOC` active; dosing and ioniser SWCs disabled at coding gate |
| `VAR-PSUV-001` (premium SUV) | PM2.5 + VOC sensor, dual-cartridge fragrance dosing, ioniser with leakage supervision | All four SWCs active; SOME/IP AirQualityIndex to `HPC-COCKPIT` |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, PM2.5 sensor for cargo/cabin filtration monitoring, no fragrance or ioniser | 24 V sensor supply qualification; recirculationAdvice only |

### 1.5 Diagram — logical and physical air-quality topology

```mermaid
flowchart TD
  HPC["HPC-COCKPIT HMI profile and AirQualityIndex presentation"] -->|"SOME/IP and SD over 1000BASE-T1"| GW["ZCU-FL gateway"]
  HVAC["ECU-BD-HVAC and ECU-BD-CLIM-Z defrost and recirc"] -->|"CAN FD with SecOC"| GW
  BCM["ECU-BD-BCM PowerModeState and ajar"] -->|"CAN FD E2E"| GW
  GW --> DIAG["SWC-BD-AQ-DIAG"]
  DIAG --> PM["SWC-BD-PM-VOC"]
  DIAG --> FRAG["SWC-BD-FRAGRANCE"]
  DIAG --> ION["SWC-BD-IONISER"]
  LIN["LIN 2.2A commander 0x3C and 0x3D"] --> SENS["PM2.5 and VOC sensor responder"]
  LIN --> PUMP["Fragrance cartridge and dosing pump"]
  LIN --> IONMOD["Ioniser HV module and leakage sense"]
  PM --> LIN
  FRAG --> LIN
  ION --> LIN
  PM -->|"AirQualityIndex and RecircAdvice"| HVAC
  FRAG --> HS["Dosing pump high-side and cartridge sense"]
  ION --> HV["Isolated HV enable and leakage comparator"]
  ION --> OZ["Ozone-critical inhibit sensor"]
  DIAG --> DEM["Dcm and Dem"]
  PM --> DEM
  FRAG --> DEM
  ION --> DEM
  WDG["SBC independent watchdog"] --> HS
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BODY-CLI-005`, `REQ-AQ-FN-001`..`003`, `REQ-BD-IF-002`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-PM-VOC"]
    A2["SWC-BD-FRAGRANCE"]
    A3["SWC-BD-IONISER"]
    A4["SWC-BD-AQ-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["Dosing pump HV ioniser enable and SBC watchdog"]
  end
  A1 --> R2
  A2 --> R2
  A3 --> R2
  A4 --> R2
  R1 --> R2
  R2 --> C1
  R2 --> S1
  R2 --> S2
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C3 --> M2
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-AQ-SE-001`, `REQ-AQ-IF-001`, `REQ-AQ-DI-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 4, Ref 5].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "MONITOR_ONLY" as MON
  state "ACTIVE_COMFORT" as ACTIVE
  state "DEFROST_SUPPRESS" as SUPPRESS
  state "FAULT_LIMP" as FAULT
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake LIN pulse or CAN FD partial networking"
  WAKE --> MON: "SecOC E2E valid and NVM CRC valid"
  WAKE --> FAULT: "NVM CRC invalid or ioniser leakage"
  MON --> ACTIVE: "Authorised fragrance or ioniser command and ventilation valid"
  ACTIVE --> SUPPRESS: "DefrostReq active or continuous recirc limit reached"
  SUPPRESS --> MON: "Defrost cleared and fresh-air purge complete"
  ACTIVE --> FAULT: "Dosing stall sensor fault or HV leakage"
  FAULT --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> MON: "Fault healed or 0x14 clear and self-test pass"
  MON --> SLEEP: "Sleep conditions and no active request"
```

Traces: `REQ-AQ-FN-001`..`003`, `REQ-AQ-SF-001`, `REQ-AQ-DI-002`.

---

## 2. Use-Case Catalogue (6 `UC-AQ-*`)

All thresholds and timers are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-AQ-01` | PM2.5/VOC acquisition and recirculation advice | KL30 RUN, PM/VOC LIN responder healthy | `SWC-BD-PM-VOC` | QM / SOTIF | Bounded `AirQualityIndex` published over CAN FD/SOME/IP; `RecircAdvice` respects 10-min continuous recirc limit *(illustrative)* [Ref 1] | `REQ-BODY-CLI-005`, `REQ-AQ-FN-001` |
| `UC-AQ-02` | Defrost override and fresh-air purge | `DefrostReq` from `ECU-BD-HVAC` active | `SWC-BD-PM-VOC`, `SWC-BD-FRAGRANCE`, `SWC-BD-IONISER` | QM / visibility priority | Auto-recirculation closed, fragrance dosing and ioniser inhibited, fresh-air default retained | `REQ-BODY-CLI-005`, `REQ-AQ-SF-001` |
| `UC-AQ-03` | Fragrance dosing with cartridge and dose-limit supervision | Authorised profile command, occupancy confirmed, ventilation valid | `SWC-BD-FRAGRANCE` | QM | Bounded dose per hour, cartridge-empty DTC, pump stall detection and fail-off | `REQ-AQ-FN-002`, `REQ-AQ-DI-003` |
| `UC-AQ-04` | Ioniser operation with HV leakage and ozone inhibit | Coded ON, cabin occupied, no defrost or leakage fault | `SWC-BD-IONISER` | QM / cabin-air compliance | HV stage enabled only with valid leakage read-back; de-energised on leakage, ozone-critical signal or door-open | `REQ-AQ-FN-003`, `REQ-AQ-EN-003` |
| `UC-AQ-05` | PM sensor LIN timeout fallback | PM2.5 LIN frame loss or invalid checksum | `SWC-BD-PM-VOC`, `SWC-BD-AQ-DIAG` | QM / SOTIF | Auto-recirculation disabled, fresh air default, `U1D43-87` DTC and `0x19` snapshot [Ref 1] | `UC-BD-05`, `REQ-AQ-DI-003` |
| `UC-AQ-06` | Secured dosing/ioniser calibration and sensor check | Authorised service tester in extended session | `SWC-BD-AQ-DIAG` | QM / security-critical | `0x27`/`0x29` gate for `0x2E` dosing coding and `0x31` sensor/dosing self-test | `REQ-AQ-SE-002`, `REQ-AQ-DI-001` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-AQ-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-CLI-*`, `REQ-BD-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-FN-001` | SYS.1 | The air-quality function shall acquire PM2.5/VOC values over LIN, check range/plausibility/freshness, publish a bounded `AirQualityIndex` and `RecircAdvice`, disable auto-recirculation after 10 min *(illustrative)* of continuous recirculation and force fresh air whenever `DefrostReq` is active [Ref 1]. | Cabin air quality without fogging or stale-air side effects. | QM / P2 | `REQ-BODY-CLI-005`, `REQ-BD-FN-003`, `UC-BD-05` | HIL sensor injection and vehicle air-quality test | `UC-AQ-01`, `UC-AQ-02`, `UC-AQ-05` |
| `REQ-AQ-FN-002` | SWE.1 | Fragrance dosing shall occur only with confirmed occupancy, valid cartridge state and active ventilation, shall enforce a calibrated maximum dose per hour *(illustrative)*, and shall stop immediately on stall, empty cartridge, ajar state or defrost request *(assumption)*. | Prevent uncontrolled dosing and nuisance odour. | QM / P3 | `REQ-BD-FN-005`, `REQ-BODY-CLI-005` | Bench pump stall and HIL inhibit matrix | `UC-AQ-03` |
| `REQ-AQ-FN-003` | SWE.1 | Ioniser HV output shall be enabled only with valid leakage read-back and no ozone-critical or defrost inhibit, and shall de-energise within 100 ms *(illustrative)* on leakage, door-open or loss of command freshness *(assumption)*. | Bound HV leakage and cabin ozone exposure. | QM / P2 | `REQ-BD-FN-005`, `REQ-BD-SF-004` | HV leakage fault injection and ozone test-chamber check | `UC-AQ-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-PT-001` | SYS.2 | PM/VOC LIN timeout shall be detected within 500 ms *(illustrative, aligned with climate `U1D43-87`)*; defrost dominance shall suspend recirculationAdvice, dosing and ioniser within 100 ms *(illustrative)*; ioniser HV de-energise on leakage shall complete within 100 ms *(illustrative)*. | Bound stale-sensor and HV-leakage exposure. | QM / P2 | `REQ-BD-PT-004`, `REQ-BODY-CLI-010` | HIL timeout injection and HV bench timing | `UC-AQ-02`, `UC-AQ-04`, `UC-AQ-05` |
| `REQ-AQ-PT-002` | SWE.2 | `SWC-BD-PM-VOC` shall run in a 100 ms cyclic task, `SWC-BD-FRAGRANCE` and `SWC-BD-IONISER` in a 50 ms task and `SWC-BD-AQ-DIAG` in a 20 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6]. | Deterministic comfort scheduling isolated from ZCU safety tasks. | QM / P2 | `REQ-BD-PT-003` | Target WCET measurement and schedule-table audit | `UC-AQ-01`, `UC-AQ-03` |
| `REQ-AQ-PT-003` | NFR | Air-quality-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 13]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P3 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-AQ-01` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-SF-001` | SYS.1 | Safety Goal / FFI boundary: the QM air-quality function shall never override defrost/demist visibility or inhibit fresh-air ventilation; any fault shall default to outputs off and fresh-air advice, with freedom from interference from ASIL-B ZCU tasks per ISO 26262-9 [Ref 16]. | Visibility safety dominates comfort; QM-to-ASIL coexistence. | QM with ASIL-B interface boundary *(illustrative)* | `REQ-BD-SF-001`, `REQ-BD-SF-003`, `REQ-BODY-CLI-005` | HIL defrost arbitration and FFI review | `UC-AQ-02`, `UC-AQ-04` |
| `REQ-AQ-SF-002` | SYS.2 | TSR: ioniser HV enable shall use dual-inverted storage and an independent hardware leakage comparator; dosing pump output shall have an eFuse cut-off independent of MCU software; safe state = dosing off, HV off, fresh-air default [Ref 13]. | Detect systematic and random faults in HV/pump stages. | QM with safety interface *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-004` | Fault injection on dual-word, leakage comparator and eFuse | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-SF-003` | SWE.1 | SSR: invalid LIN checksum/counter, NVM CRC or SOME/IP sequence shall **not** command dosing or ioniser HV; PM sensor fault shall disable auto-recirculation rather than hold stale advice; ISO 21448:2022 SOTIF mitigations shall bound sensor cross-sensitivity and stale-air effects [Ref 7]. | Fail-safe on communication/sensor loss and predictable performance limits. | QM / P2 | `REQ-BD-SF-003`, `REQ-BODY-CLI-010` | Unit fault injection and SOTIF review | `UC-AQ-01`, `UC-AQ-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-SE-001` | SYS.2 | CAN FD/SOME/IP fragrance, ioniser and air-quality mode commands shall be protected by SecOC MAC + freshness or authenticated service transport through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 5]. | Prevent unauthorised continuous dosing or ioniser activation. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-SE-002` | SWE.1 | Protected diagnostic writes to dosing limits, ioniser HV limits and sensor calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 8, Ref 9]. | Block unauthorised emission/ozone-relevant calibration. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-AQ-06` |
| `REQ-AQ-SE-003` | SWE.2 | The gateway shall reject unauthenticated DoIP routing activation and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-AQ-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-DI-001` | SYS.2 | The air-quality function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 8, Ref 10]. | Common EOL and service diagnostic baseline. | QM / P2 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-AQ-06` |
| `REQ-AQ-DI-002` | SWE.2 | PM/VOC sensor, fragrance pump and ioniser LIN responders shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, unique NAD per responder and functional NAD `0x7E` single-frame only; schedule starvation shall be detected [Ref 6, Ref 9, Ref 11]. | Reach sensor and actuator LIN nodes for EOL/service. | QM / P2 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-AQ-05`, `UC-AQ-06` |
| `REQ-AQ-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, junction temperature, PM2.5/VOC raw value, dosing pump current, ioniser leakage current and SecOC/E2E failure counters; `0x31` RoutineControl shall cover sensor communication check, dosing self-test and HV leakage test *(DTC hex codes illustrative)* [Ref 1, Ref 8]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `U1D43-87` [Ref 1] | Fault injection plus `0x19` snapshot readback | `UC-AQ-03`, `UC-AQ-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent sensor/actuator channels at a configuration gate rather than unconditional branching; invalid CRC defaults to monitor-only with dosing and ioniser off. | One binary across variants with deterministic safe fallback. | QM / P2 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-AQ-01`, `UC-AQ-04` |
| `REQ-AQ-CF-002` | SWE.2 | LDF, NAD tables, PM/VOC calibration curves, dosing limits and ioniser HV limits shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 6, Ref 13]. | Avoid frame collision and calibration drift. | QM / P2 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule trace | `UC-AQ-03`, `UC-AQ-06` |
| `REQ-AQ-CF-003` | SWE.3 | Market coding shall select regional cabin-air test and fragrance/ioniser enable policy by data without forking safety/source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 12]. | Regulatory compliance by configuration. | QM / P2 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-AQ-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 4] and SecOC MAC + freshness value on fragrance/ioniser commands [Ref 5]. | Interoperable, tamper-evident zone communication. | QM / P2 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity and enhanced checksum for 2.x responders; `0x3C`/`0x3D` diagnostic frames always use classic checksum; PM2.5 and VOC frames include a payload counter *(illustrative)* [Ref 6, Ref 11]. | Detect corrupted or stale sensor and dosing frames. | QM / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-AQ-01`, `UC-AQ-05` |
| `REQ-AQ-IF-003` | SWE.1 | `AirQualityIndex`, `RecircAdvice`, `FragranceCmd` and `IoniserState` over SOME/IP + SD / CAN FD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 500 ms; SD TTL 3 s assumption)* shall disable auto-recirculation advice and de-energise dosing/ioniser. | Preserve fresh-air default on service loss. | QM / P2 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-AQ-01`, `UC-AQ-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AQ-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 12]. | Electrical stress survival without unsafe dosing or HV leakage. | QM / P2 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 13]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 14, Ref 15, Ref 12]. | Prevent RF-induced spurious dosing or ioniser leakage. | QM / P2 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-AQ-03`, `UC-AQ-04` |
| `REQ-AQ-EN-003` | HWE | Dosing pump and ioniser HV drivers shall derate on junction-temperature rise and cut off before thermal shutdown *(thresholds illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 13]; ioniser leakage comparator shall be independent of software. | Prevent thermal damage and HV leakage under stress. | QM / P2 | `REQ-BD-EN-003`, `REQ-AQ-SF-002` | Thermal chamber load test and leakage fault injection | `UC-AQ-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AQ-001` | Body cabin-air domain intent: PM/VOC monitoring, bounded recirculation advice, fragrance dosing and ioniser comfort with defrost dominance and cabin-air compliance across `VAR-*` | `REQ-AQ-FN-001`..`003`, `REQ-BODY-CLI-005` | `ATP-AQ-001` (Acceptance Test Plan) | Vehicle-level comfort, SOTIF and cabin-air acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-AQ-001` | Vehicle functional goals: bounded AQI, 10-min recirc limit *(illustrative)*, defrost fresh-air dominance [Ref 1], dose-per-hour bound and ioniser leakage/ozone inhibit *(assumption)* | `REQ-AQ-FN-001`, `REQ-AQ-SF-001`, `REQ-BODY-CLI-005` | `ATP-AQ-002` (Vehicle Acceptance) | Vehicle air-quality test, defrost witness, cabin-air/ozone chamber | **Status**: Approved |
| `HAZ` | `HAZ-AQ-001` | SOTIF / hazard analysis: PM sensor cross-sensitivity, stale recirculation fogging, fragrance nuisance and ioniser HV leakage; QM function with FFI boundary to ASIL-B ZCU visibility tasks [Ref 7, Ref 16] | `REQ-AQ-SF-001`, `REQ-AQ-SF-003` | `ATP-AQ-002` | SOTIF review, FFI and fault-injection sign-off | **Status**: Approved |
| `SYS.2` | `SYS2-AQ-001` | Allocate PM/VOC, fragrance, ioniser and diag SWCs to `ZCU-FL`, LIN 2.2A + CAN FD + SOME/IP health, 500 ms LIN timeout *(illustrative)*, SecOC/E2EXf, G2 + G3 client gates | `REQ-AQ-PT-001`, `REQ-AQ-SF-002`, `REQ-AQ-IF-001` | `STP-AQ-001` (System Test Plan) | HIL sensor injection, defrost arbitration, network fault injection | **Status**: Approved |
| `HWE` | `HWE-AQ-001` | PM/VOC LIN sensor interface, dosing pump driver with eFuse, isolated ioniser HV stage and independent leakage comparator, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-AQ-EN-001`..`003`, `REQ-AQ-SF-002` | `STP-AQ-002` (Hardware Integration Test) | Bench electrical stress, leakage injection, E-19/E-22, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-AQ-001` | Software safety/SOTIF and security requirements: fresh-air default, defrost dominance, dual-inverted HV enable, E2E/SecOC rejection, Dem reporting, FFI | `REQ-AQ-SF-003`, `REQ-AQ-SE-001`..`003` | `ITP-AQ-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, sensor plausibility and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-AQ-001` / `ARCH-AQ-001` | AUTOSAR CP R26-11 SWC partitioning (4 SWCs), RTE/VFB ports, 20/50/100 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 4, Ref 5, Ref 10] | `REQ-AQ-PT-002`, `REQ-AQ-DI-002`, `REQ-AQ-CF-002` | `ITP-AQ-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-AQ-001` / `MOD-AQ-001` | Module/detailed design: per-SWC state machines, AQI bounds, dose-per-hour timer, HV leakage debounce, bounded loop and error return codes | `REQ-AQ-DI-003`, `REQ-AQ-CF-003`, `REQ-AQ-IF-002` | `UTP-AQ-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-AQ-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted HV safety word, explicit init, Dem call | `REQ-AQ-SF-002`, `REQ-AQ-SE-002` | `UTP-AQ-002` (Unit Verification Report) | Static analysis, boundary values, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-AQ-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-AQ-001`/`002`, `HAZ-AQ-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-AQ-001`, `STP-AQ-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-AQ-001` | SOTIF / hazard / FFI analysis for sensor limits, recirculation fogging and ioniser HV | Feeds `SYS1-AQ-001` goals and `SYS2-AQ-001` TSR | SOTIF and FFI review | **Status**: Approved |
| `ARCH-AQ-001`, `ITP-AQ-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-AQ-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-AQ-001`, `UTP-AQ-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-AQ-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-AQ-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-AQ-001` **Implements**: `SYS2-AQ-001`; `SWE2-AQ-001` / `ARCH-AQ-001` **Implements**: `SWE1-AQ-001`; `SWE3-AQ-001` / `MOD-AQ-001` **Implements**: `ARCH-AQ-001`; `SWE4-AQ-001` **Implements**: `MOD-AQ-001`. **Status**: Approved *(pending OEM cabin-air calibration, SOTIF sign-off and market emission/ozone test report)*.

### 4.3 Diagram — global air quality, defrost dominance and fault interaction

```mermaid
sequenceDiagram
  participant "HPC-COCKPIT" as HPC
  participant "ECU-BD-HVAC" as HVAC
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-PM-VOC" as PM
  participant "SWC-BD-FRAGRANCE" as FRAG
  participant "SWC-BD-IONISER" as ION
  participant "Dem" as DEM
  HPC->>DIAG: "FragranceCmd and IoniserCmd SOME/IP with sequence counter"
  DIAG->>PM: "Validated sensor frames via RTE"
  PM->>HVAC: "AirQualityIndex and RecircAdvice"
  DIAG->>FRAG: "Authorised dosing request"
  DIAG->>ION: "Authorised HV enable"
  HVAC->>DIAG: "DefrostReq CAN FD SecOC"
  DIAG->>PM: "Defrost dominance: close auto-recirculation"
  DIAG->>FRAG: "Suspend dosing and fresh-air purge"
  DIAG->>ION: "De-energise HV stage"
  PM->>DEM: "Dem_SetEventStatus PM2.5 LIN timeout U1D43-87"
  DIAG->>HPC: "Air-quality degraded state and fresh-air default"
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-SF-001`, `REQ-AQ-DI-003`, `REQ-BODY-CLI-005`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | AUTOSAR partition | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|---|
| `SWC-BD-PM-VOC` | `SWC-BD-PM-VOC` | CP Application, QM | QM / SOTIF | PM2.5/VOC acquisition, plausibility, bounded AQI and recircAdvice, defrost dominance |
| `SWC-BD-FRAGRANCE` | `SWC-BD-FRAGRANCE` | CP Application, QM | QM | Dosing pump drive, dose-per-hour limiter, cartridge and stall supervision |
| `SWC-BD-IONISER` | `SWC-BD-IONISER` | CP Application, QM with safety interface | QM | Ioniser HV enable, dual-inverted safety word, leakage and ozone inhibit |
| `SWC-BD-AQ-DIAG` | `SWC-BD-DIAG` | CP Application, QM / security-critical | QM / security | SecOC/E2EXf status aggregation, UDS/UDSonLIN gateway, Dem/NvM and security events |

### 5.1 `SWC-BD-PM-VOC` — PM/VOC Acquisition and Recirculation Advice

**Responsibility.** Validate PM2.5/VOC LIN frames, compute a bounded `AirQualityIndex` and `RecircAdvice`, enforce the 10-min continuous recirculation boundary and fresh-air/defrost dominance. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  LIN["LIN PM2.5 VOC frame with checksum counter"] --> VAL["Range rate plausibility and freshness"]
  CFG["NVM AQI curves and recirc timer"] --> AQI["Bounded AQI and RecircAdvice"]
  VAL --> AQI
  DEF["DefrostReq and VehicleState via RTE"] --> OVR["Defrost and recirc dominance"]
  OVR --> AQI
  AQI --> OUT["CAN FD and SOME/IP publisher to HVAC and HPC"]
  VAL --> FAULT["Sensor fault classifier"]
  FAULT --> DEM["Dem event reporting"]
  FAULT --> OVR
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-SF-003`, `REQ-BODY-CLI-005`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["100 ms runnable entry"] --> CFGOK["NVM AQI curve CRC valid"]
  CFGOK -->|"No"| SAFE["Fresh-air default, auto-recirc disabled, Dem NVM fault"]
  CFGOK -->|"Yes"| LINOK["LIN checksum counter range and plausibility OK"]
  LINOK -->|"No"| SAFE2["Fresh-air default, U1D43-87, auto-recirc disabled"]
  LINOK -->|"Yes"| DEF["DefrostReq active"]
  DEF -->|"Yes"| FRESH["Force fresh air and suppress recircAdvice"]
  DEF -->|"No"| TIMER["Continuous recirc below 10 min limit"]
  TIMER -->|"No"| FRESH
  TIMER -->|"Yes"| CALC["Compute bounded AQI and RecircAdvice"]
  CALC --> PUB["Publish validated AQI and advice"]
  FRESH --> PUB
  SAFE --> PUB
  SAFE2 --> PUB
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-DI-003`, `REQ-AQ-SF-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (PM sensor timeout and defrost override)

```mermaid
sequenceDiagram
  participant "LIN PM VOC Sensor" as SENS
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-PM-VOC" as PM
  participant "ECU-BD-HVAC" as HVAC
  participant "Dem" as DEM
  SENS-->>DIAG: "PM2.5 concentration with checksum and counter"
  DIAG->>PM: "Validated PM2.5 frame via RTE"
  PM->>HVAC: "AirQualityIndex and RecircAdvice"
  SENS-->>DIAG: "Frame timeout 500 ms"
  DIAG->>PM: "PMValid false"
  PM->>HVAC: "Fresh-air default and auto-recirc disabled"
  PM->>DEM: "Dem_SetEventStatus U1D43-87 with snapshot"
  HVAC->>DIAG: "DefrostReq ON SecOC"
  DIAG->>PM: "Defrost dominance"
  PM->>HVAC: "Fresh air forced, recircAdvice suppressed"
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-PT-001`, `REQ-AQ-DI-003` [Ref 1].

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "MONITOR" as MON
  state "AUTO_RECIRC_ADVICE" as ADV
  state "FRESH_AIR_DEFAULT" as FRESH
  state "DEFROST_SUPPRESS" as SUP
  state "SENSOR_FAULT" as FAULT
  [*] --> MON
  MON --> ADV: "Valid PM VOC and recirc below limit"
  ADV --> FRESH: "10 min continuous recirc reached"
  ADV --> SUP: "DefrostReq active"
  MON --> SUP: "DefrostReq active"
  MON --> FAULT: "LIN timeout or implausible data"
  FAULT --> FRESH: "Fresh-air default and Dem stored"
  SUP --> MON: "Defrost cleared and purge complete"
  FRESH --> ADV: "Valid sensor and recirc timer reset"
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-SF-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `PM2_5Conc`, `VOCIndex`, `PMValid` via LIN/RTE; `DefrostReq`, `VehicleState` via CAN FD E2E; NVM AQI curves. |
| **Outputs** | `AirQualityIndex`, `RecircAdvice`, `FreshAirDefaultFlag`, `Dem` events. |
| **Scheduling** | 100 ms cyclic runnable in QM partition; LIN timeout supervision 500 ms *(illustrative)*. |
| **Calibration** | PM/VOC scaling curves, AQI band thresholds, recirc timer *(illustrative 10 min)*, fresh-air purge timer *(illustrative)* [Ref 1]. |
| **Failure modes / DTC / UDS** | PM2.5 sensor LIN timeout `U1D43-87` *(canonical climate catalogue)*; implausible VOC `B2222-02` *(illustrative)*; read via `0x19`, sensor communication check via `0x31`. |

### 5.2 `SWC-BD-FRAGRANCE` — Fragrance Dosing and Cartridge Supervision

**Responsibility.** Drive the dosing pump within a bounded dose-per-hour and occupancy/ventilation gate, detect pump stall and empty cartridge, and inhibit on defrost or ajar state. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["FragranceCmd and Profile via RTE"] --> AUTH["E2E and SecOC status gate"]
  OCC["OccupancyState and VentilationActive"] --> GATE["Dose gate and hourly limiter"]
  CFG["NVM fragrance duty and variant map"] --> GATE
  AUTH --> GATE
  SENS["Pump current and cartridge level"] --> SUP["Stall and empty supervision"]
  SUP --> GATE
  GATE --> HS["Dosing pump high-side and eFuse"]
  HS --> PUMP["Fragrance cartridge and dosing pump"]
  SUP --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HS
```

Traces: `REQ-AQ-FN-002`, `REQ-AQ-SF-002`, `REQ-AQ-EN-003`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["50 ms runnable entry"] --> CFGOK["Variant coding CRC valid"]
  CFGOK -->|"No"| OFF["Dosing off, Dem coding fault"]
  CFGOK -->|"Yes"| AUTH["E2E CRC counter and SecOC OK"]
  AUTH -->|"No"| OFF2["Dosing off, Dem comm fault"]
  AUTH -->|"Yes"| GATE["Occupancy valid ventilation active no defrost no ajar"]
  GATE -->|"No"| OFF
  GATE -->|"Yes"| HOURLY["Hourly dose budget remaining"]
  HOURLY -->|"No"| OFF
  HOURLY -->|"Yes"| STALL["Pump current outside expected window or cartridge empty"]
  STALL -->|"Yes"| FAULT["E-fuse cut-off, latch DTC, disable dosing"]
  STALL -->|"No"| DRIVE["Gate pump pulse with bounded duty"]
  DRIVE --> OUT["Publish FragranceStatus and dose counter"]
  OFF --> OUT
  OFF2 --> OUT
  FAULT --> OUT
```

Traces: `REQ-AQ-FN-002`, `REQ-AQ-DI-003`; dose/time/current limits *(illustrative)*.

#### 5.2.3 Interaction sequence (dosing stall and defrost suspend)

```mermaid
sequenceDiagram
  participant "HPC-COCKPIT" as HPC
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-FRAGRANCE" as FRAG
  participant "Dosing Pump and eFuse" as HW
  participant "ECU-BD-HVAC" as HVAC
  participant "Dem" as DEM
  HPC->>DIAG: "FragranceCmd SOME/IP with sequence counter"
  DIAG->>FRAG: "Validated dosing request and occupancy"
  FRAG->>HW: "Bounded pump pulse"
  HW-->>FRAG: "No current rise after debounce"
  FRAG->>HW: "E-fuse cut-off"
  FRAG->>DEM: "Dem_SetEventStatus dosing pump stall"
  HVAC->>DIAG: "DefrostReq ON"
  DIAG->>FRAG: "Suspend dosing"
  FRAG-->>DIAG: "FragranceStatus suspended and fresh-air purge"
```

Traces: `REQ-AQ-FN-002`, `REQ-AQ-SF-002`, `REQ-AQ-DI-003`.

#### 5.2.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `FragranceCmd`, `OccupancyState`, `VentilationActive`, `DefrostReq`, `AjarState` via RTE; pump current/cartridge sense; NVM dose limits. |
| **Outputs** | `FragranceStatus`, `DoseCounter`, pump high-side/eFuse command, `Dem` events. |
| **Scheduling** | 50 ms cyclic runnable in QM partition; eFuse cut-off independent of MCU software. |
| **Calibration** | Dose per pulse, maximum dose per hour, stall debounce, cartridge-empty threshold, purge time *(illustrative)*. |
| **Failure modes / DTC / UDS** | Dosing pump stall `B2222-03` *(illustrative)*; cartridge empty `B2222-04`; E2E invalid `U0140`; read via `0x19`, dosing coding via `0x2E` behind `0x27`/`0x29`, pump test via `0x31`. |

### 5.3 `SWC-BD-IONISER` — Ioniser HV Drive and Leakage/Ozone Inhibit

**Responsibility.** Enable the ioniser HV stage only under valid dual-inverted enable and leakage/ozone conditions, with independent comparator cut-off and fresh-air/defrost inhibit. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["IoniserCmd and OccupancyState via RTE"] --> E2E["E2EXf and SecOC status gate"]
  CFG["NVM HV duty and variant map"] --> EN["Dual-inverted HV enable and duty limiter"]
  E2E --> EN
  LEAK["HV leakage current and ozone signal"] --> CMP["Independent hardware leakage comparator"]
  CMP --> EN
  EN --> HV["Isolated HV stage enable"]
  HV --> ION["Ioniser cell"]
  CMP --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HV
```

Traces: `REQ-AQ-FN-003`, `REQ-AQ-SF-002`, `REQ-AQ-EN-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["50 ms runnable entry"] --> CFGOK["Variant and HV coding CRC valid"]
  CFGOK -->|"No"| SAFE["HV off, Dem coding fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter and SecOC OK"]
  E2EOK -->|"No"| SAFE2["HV off, Dem comm fault"]
  E2EOK -->|"Yes"| GATE["Occupancy valid no defrost door closed"]
  GATE -->|"No"| SAFE
  GATE -->|"Yes"| LEAKOK["Leakage below trip and ozone not critical"]
  LEAKOK -->|"No"| CUT["Independent hardware HV cut-off and Dem"]
  LEAKOK -->|"Yes"| DRIVE["Dual-inverted HV enable with bounded duty"]
  DRIVE --> READ["Leakage and HV readback"]
  READ --> OUT["Publish IoniserState"]
  SAFE --> OUT
  SAFE2 --> OUT
  CUT --> OUT
```

Traces: `REQ-AQ-FN-003`, `REQ-AQ-SF-003`; leakage and ozone thresholds *(assumption)*.

#### 5.3.3 Interaction sequence (HV leakage cut-off and defrost inhibit)

```mermaid
sequenceDiagram
  participant "HPC-COCKPIT" as HPC
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-IONISER" as ION
  participant "HV Stage and Comparator" as HW
  participant "Dem" as DEM
  HPC->>DIAG: "IoniserCmd ON SOME/IP with sequence counter"
  DIAG->>ION: "Validated HV request and occupancy"
  ION->>HW: "Dual-inverted HV enable"
  HW-->>ION: "Leakage current above trip threshold"
  HW->>HW: "Independent comparator cut-off within 100 ms"
  ION->>DEM: "Dem_SetEventStatus HV leakage"
  DIAG->>ION: "DefrostReq dominance"
  ION->>HW: "HV inhibit and fresh-air purge"
  ION-->>DIAG: "IoniserState OFF degraded"
```

Traces: `REQ-AQ-FN-003`, `REQ-AQ-PT-001`, `REQ-AQ-EN-003`.

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `IoniserCmd`, `OccupancyState`, `DefrostReq`, `DoorAjarState` via RTE; HV leakage current and ozone-critical sense; NVM HV limits. |
| **Outputs** | `IoniserState`, dual-inverted HV enable word, `Dem` events. |
| **Scheduling** | 50 ms cyclic runnable in QM partition; hardware comparator cut-off within 100 ms *(illustrative)* independent of MCU software. |
| **Calibration** | HV duty cycle, leakage trip threshold, ozone-critical inhibit threshold, door-open de-energise delay *(assumption pending OEM cabin-air compliance test)*. |
| **Failure modes / DTC / UDS** | Ioniser HV leakage `B2222-05` *(illustrative)*; ozone-critical inhibit `B2222-06`; E2E invalid `U0140`; read via `0x19`, HV limits via `0x2E` behind `0x27`/`0x29`, leakage test via `0x31`. |

### 5.4 `SWC-BD-AQ-DIAG` — Gateway and Diagnostics

**Responsibility.** Validate SecOC/E2EXf status, gateway UDS/UDSonLIN to LIN sensor/actuator responders, manage Dem/NvM and forward security events. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP requests"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> PM["PM-VOC FRAGRANCE IONISER ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-AQ-DI-001`, `REQ-AQ-DI-002`, `REQ-AQ-SE-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33 and log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, outputs off"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, fresh-air default, dosing and HV off"]
  NAD -->|"Yes"| OK["Route sensor data and diagnostics normally"]
```

Traces: `REQ-AQ-SE-001`, `REQ-AQ-DI-002`, `REQ-AQ-SF-003`.

#### 5.4.3 Interaction sequence (UDSonLIN sensor check and secured calibration)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "NvM" as NVM
  participant "LIN PM Sensor" as NODE
  TEST->>DIAG: "UDS 0x10 extendedDiagnosticSession"
  TEST->>DIAG: "UDS 0x29 Authentication"
  DIAG-->>TEST: "Authentication OK"
  TEST->>DIAG: "UDS 0x2E dosing limit DID"
  DIAG->>NVM: "CRC-checked NVM write"
  TEST->>DIAG: "UDS 0x31 sensor communication check"
  DIAG->>NODE: "UDSonLIN 0x3C NAD"
  NODE-->>DIAG: "UDSonLIN 0x3D classic checksum"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot PM value voltage HV leakage"
```

Traces: `REQ-AQ-DI-001`, `REQ-AQ-DI-002`, `REQ-AQ-SE-002`.

#### 5.4.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP requests, UDS frames, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `ECU-SY-SEC` events. |
| **Scheduling** | 20 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 8]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic timeouts [Ref 6, Ref 11]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2222-07` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| PM2.5/VOC LIN timeout or implausible data | Checksum/counter and range/plausibility | Fresh-air default, auto-recirc disabled | `U1D43-87`, `B2222-02` | `0x19`, `0x31` sensor check | `REQ-AQ-FN-001`, `REQ-AQ-DI-003` |
| Dosing pump stall / cartridge empty | Pump current window and cartridge level | E-fuse cut-off, dosing disabled | `B2222-03`, `B2222-04` | `0x19`, `0x2F` output test | `REQ-AQ-FN-002` |
| Ioniser HV leakage / ozone critical | Independent hardware leakage comparator and ozone signal | Hardware HV cut-off within 100 ms *(illustrative)* | `B2222-05`, `B2222-06` | `0x19`, `0x31` leakage test | `REQ-AQ-FN-003`, `REQ-AQ-SF-002` |
| CAN FD / SOME/IP timeout | Sequence counter + SD TTL | Auto-recirc advice disabled, dosing/HV off | `U0140` | `0x19`, `0x22` | `REQ-AQ-SF-003`, `REQ-AQ-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-AQ-SE-001`, `REQ-AQ-SE-002` |
| NVM calibration CRC invalid | CRC on double-buffered dataset | Monitor-only safe coding, dosing/HV off | `B2222-08` | `0x31` restore coding | `REQ-AQ-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-AQ` as one canonical entry, but production cabin-air functions are distributed across LIN PM2.5 sensors, HVAC/climate controllers and fragrance/ioniser modules integrated into the zonal I/O [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. `ECU-BD-AQ` owns air-quality aggregation and local dosing/HV supervision, **not** HVAC defrost or blower actuation, which stay in `ECU-BD-HVAC` / `ECU-BD-CLIM-Z` [Ref 1].
- **No single UNECE air-quality type approval for fragrance/ioniser.** UN R10 07 series is the applicable EMC type-approval anchor [Ref 14, Ref 15]; PM/VOC measurement and cabin-air emissions are governed by market-specific cabin-air test methods and limits (for example ISO 12219 series and GB/T 27630 for passenger-car air quality) that must be selected per target market [Ref 16, Ref 17]. Any numeric ozone, VOC or PM threshold in this dossier is therefore *(assumption)* pending the OEM cabin-air compliance specification, not a claimed normative limit.
- **ISO 21448:2022 SOTIF role.** PM sensor cross-sensitivity, contamination, slow response and automatic recirculation reducing fresh-air exchange are predictable performance limitations rather than random hardware failures; mitigations are conservative fallback timers, plausibility checks, manual defrost priority and driver-visible status [Ref 7]. This SOTIF treatment complements, and does not replace, ISO 26262 FFI analysis for the QM-to-ASIL interface [Ref 16].
- **UN R21 anti-pinch not applicable.** UN R21 para 5.8.3.1 / FMVSS 118 govern power-operated window and roof anti-pinch reversal [Ref 18]. Those clauses do not apply to PM sensing, fragrance dosing or ionisers; they are recorded here as an explicit D4-wide scope boundary, while the visibility-critical defrost dominance (`REQ-BODY-CLI-005`) is the actual safety interface for `ECU-BD-AQ`.
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and quiescent current, not EMC [Ref 12, Ref 13]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 14, Ref 15].
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 8, Ref 9, Ref 6, Ref 11].
- **Quiescent-current tension.** LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 13] conflicts with the D4 domain page's < 5 mA per front ZCU *(assumption)* unless an OEM closed-circuit-current exemption exists; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm market cabin-air test methods and limits (ISO 12219 / GB/T 27630 or equivalent); PM/VOC sensor LIN frames and timeout contract; AQI bands and 10-min recirc timer; fragrance dose-per-hour, cartridge detection and occupancy gate; ioniser HV leakage trip, ozone-critical inhibit and cabin-air emission test report; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification; SOTIF sign-off [Ref 7].

---

## References

1. Body climate function handbook. [Climate control (`REQ-BODY-CLI-005` air quality and recirculation, `U1D43-87` PM2.5 LIN timeout)](../../02-domains/body/03-functions/climate-control.md) and [Climate control level chain](../../02-domains/body/09-level-chains/climate-control.md) (accessed 2026-12-26).
2. D4 body handbook. [Cabin climate scope](../../02-domains/body/01-scope.md) and [Body diagnostics DTC catalogue](../../02-domains/body/07-diagnostics/dtc-catalogue.md) (accessed 2026-12-26).
3. ISO. [ISO 12219 series — Interior air of road vehicles](https://www.iso.org/search.html?q=ISO%2012219) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
5. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
6. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. ISO. [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
8. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
9. ISO. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
11. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf), [ISO 17987-4:2025 — LIN EPL](https://www.iso.org/standard/85128.html) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
12. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
13. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
14. UNECE / EUR-Lex. [UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
15. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
16. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).
17. GB / market cabin-air reference. [GB 11552-2009 interior fittings (D4 cabin/interior reference)](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) and [UNECE R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26); GB/T 27630 passenger-car air quality is named as a market-specific test method *(assumption)* without asserting numeric limits.
18. UNECE / eCFR. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).

