# ECU-BD-HVAC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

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
