# ECU-BD-AQ Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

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
