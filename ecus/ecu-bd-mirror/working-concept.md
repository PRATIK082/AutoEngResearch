# ECU-BD-MIRROR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-MIRROR` is a **logical ECU function** hosted in `ZCU-FL` with a `ZCU-FR` peer for the right-hand mirror cluster, not a stand-alone metal box in a zonal E/E architecture. It owns exterior/interior mirror X/Y adjustment with CRC-checked memory recall, power-fold and auto-fold with jam/stall reversal, electrochromic auto-dimming with reverse-gear clear override, heated glass supervision, mirror-integrated repeater coordination and the health handshake for an optional camera-monitor system (CMS) used as a device for indirect vision under UN R46 [Ref 1, Ref 2, Ref 3, Ref 4]. Canonical functional requirements are `REQ-BODY-MIR-001`..`010`; this dossier derives `REQ-MIR-*` rows that **trace to** those IDs without replacing them.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-MIR-FOLD` reconstructs last confirmed fold and X/Y position from CRC-checked double-buffered NVM; invalid NVM defaults to unfolded / mid-travel unknown and inhibits auto-fold *(assumption)*.
2. **Command authentication and validation.** CAN FD `MirrorFoldCmd`, `MirrorAdjustCmd` and `LockState` I-PDUs are checked by AUTOSAR SecOC (MAC + freshness counter at PduR/CSM) and RTE-invoked E2EXf (CRC + counter + Data-ID) before SWC delivery [Ref 12, Ref 13]. LIN 2.2A frames to mirror responder nodes carry PID parity and enhanced checksum; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 14, Ref 15].
3. **Fold pinch and stall supervision.** `SWC-BD-MIR-FOLD` drives the fold motor H-bridge with current and Hall/no-progress sensing, enforces an end-stop timeout and bounds retries to at most two in the same direction, then enters a 3–10 min cooldown after repeated consecutive folds *(illustrative, aligned with `REQ-BODY-MIR-003`)*. The physical safety target is stop-and-reverse before entrapment force exceeds 100 N in the 4–200 mm zone **by analogy** to UN R21 / FMVSS 118 [Ref 5, Ref 6]; UN R21 normatively governs power windows and roof panels, not exterior mirror folds, so the exact mirror fold force target requires OEM HARA calibration *(assumption)*.
4. **Dimming and legal visibility.** `SWC-BD-MIR-DIM` derives electrochromic reflectance from ambient/glare LIN inputs and forces **high-reflectance clear state within 1 s** on reverse gear engagement *(illustrative, from `REQ-BODY-MIR-005`)*; loss of glare sensor or invalid LIN frame defaults to clear rather than fully dimmed [Ref 4]. With a CMS fitted, the indirect-vision display path observes UN R46 field-of-view, activation (`T1` = 120 s after engine switch-off) and overlay caps (2.5% per overlay), and ISO 16505:2015 is the Class I–IV CMS reference [Ref 1, Ref 2, Ref 3].
5. **Heating and repeater coordination.** `SWC-BD-MIR-HEAT` energises the heater grid only while rear-window defogger is active, enforces a maximum continuous on-time *(illustrative 15 min)* and removes power on overcurrent; side repeaters flash in phase at 90 ± 30/min per UN R48 [Ref 7].
6. **Diagnostics and safe state.** `SWC-BD-MIR-DIAG` maps open load, short to ground/battery, stall, electrochromic ramp fault and LIN/SecOC loss to Dem events and UDS `0x19`/`0x14`/`0x2E`/`0x31`; protected calibration writes require `0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026 [Ref 16, Ref 17].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-MIRROR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional.** Fold-pinch and CMS readiness are ASIL-B / regulatory *(illustrative)*; the local H-bridge current cut-off runs in a 2 ms hardware/island loop inside `ZCU-FL`/`ZCU-FR` so no separate discrete mirror ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Mirror H-bridges, electrochromic ramp driver, heater high-side, glare-sense ADC and LIN commander channels reside in `ZCU-FL`/`ZCU-FR` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client / partner.** CMS video rendering and driver HMI live in `HPC-COCKPIT` / display domain; `ECU-BD-MIRROR` supplies mirror state and CMS camera health only, and never certifies the monitor alone [Ref 1]. |
| **G4** | Redundancy, portability, failover across hardware | **Active.** Fold/dim policy is peer-mirrored across `ZCU-FL` and `ZCU-FR`; a single-zone loss degrades to manual mirror position hold with a driver warning rather than uncontrolled fold *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Existing LIN mirror modules may persist during phased zonal migration; no new mirror function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary for left/front cluster and policy, `ZCU-FR` peer for right cluster; LIN mirror responder nodes per variant topology *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 12]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions for E2EXf/SecOC/Dem/Dcm are cited where unchanged [Ref 12, Ref 13, Ref 16, Ref 18]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes and enhanced checksum; UDSonLIN `0x3C` master request / `0x3D` slave response use classic checksum; optional CMS serial video link and 1000BASE-T1 + SOME/IP health handshake to `HPC-COCKPIT` *(assumption)* [Ref 14, Ref 15, Ref 17]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 19]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable Terminal 30 DUTs, and E-22 outputs withstand ≥ 3× nominal load for 30 min at `Tmax` [Ref 20]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 19]; LV 124 Part I 12 V limits do not transfer directly [Ref 20]. |
| **Thermal / EMC** | Heater grid duty derate start at 110 °C and cut-off at 125 °C *(illustrative)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 8, Ref 9, Ref 19]. |
| **Safety / security** | QM for comfort adjustment/dimming/fragrance-free glass; ASIL-B *(illustrative)* for fold-pinch supervision and CMS availability interface; ISO 21448:2022 SOTIF for CMS field-of-view/overlay usability and glare-sensor performance limits [Ref 10, Ref 11, Ref 21]. ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-MIRROR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual-fold mirrors, heated glass, auto-dim interior mirror; no CMS | `SWC-BD-MIR-FOLD` disables auto-fold by coding gate; `SWC-BD-MIR-DIM` runs interior-only profile |
| `VAR-PSUV-001` (premium SUV) | Power fold with memory and kerb tilt, heated/auto-dim exterior mirrors, optional CMS with repeater | All four SWCs active; CMS handshake and `0x31` fold learn enabled |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, wide-angle Class IV/V mirrors per UN R46, reinforced heater duty, no auto-fold | 24 V H-bridge trip curve, UN R46 Class IV/V field-of-view type-approval data, simplified dim profile |

### 1.5 Diagram — logical and physical mirror topology

```mermaid
flowchart TD
  HPC["HPC-CENTRAL and HPC-COCKPIT policy and CMS display"] -->|"SOME/IP and SD over 1000BASE-T1"| GW["ZCU-FL backbone gateway"]
  BCM["ECU-BD-BCM LockState and defogger request"] -->|"CAN FD with SecOC"| GW
  SRS["ECU-CH-SRS crash status"] -->|"CAN FD E2E"| GW
  GW --> FOLD["SWC-BD-MIR-FOLD"]
  GW --> DIM["SWC-BD-MIR-DIM"]
  GW --> HEAT["SWC-BD-MIR-HEAT"]
  GW --> DIAG["SWC-BD-MIR-DIAG"]
  LIN["LIN 2.2A commander 0x3C and 0x3D"] --> MIRNODE["Mirror responder fold motor X Y Hall and heater"]
  FOLD --> LIN
  DIM --> GLARE["Glare and ambient LIN sensor"]
  DIM --> EC["Electrochromic ramp driver interior and exterior"]
  HEAT --> HS["Heater high-side and repeater driver"]
  HEAT --> LOAD["Mirror glass grid and side repeater"]
  FOLD --> HW["H-bridge current sense and SBC hardware cut-off"]
  HW --> MIRNODE
  DIAG --> DEM["Dcm and Dem"]
  FOLD --> DEM
  HEAT --> DEM
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BODY-MIR-001`..`010`, `REQ-MIR-FN-001`..`003`, `REQ-MIR-IF-001`..`003`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-MIR-FOLD"]
    A2["SWC-BD-MIR-DIM"]
    A3["SWC-BD-MIR-HEAT"]
    A4["SWC-BD-MIR-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["E2EXf inverse transformer"]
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
    M3["H-bridge EC ramp heater and SBC cut-off"]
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

Traces: `REQ-MIR-SF-002`, `REQ-MIR-SE-001`, `REQ-MIR-IF-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 12, Ref 13].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "NORMAL" as NORMAL
  state "FOLD_ACTIVE" as FOLD
  state "DIM_REVERSE_CLEAR" as CLEAR
  state "THERMAL_DERATE" as DERATE
  state "DEGRADED_MIRROR" as DEGRADED
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake LIN pulse or CAN FD partial networking"
  WAKE --> NORMAL: "SecOC and E2E valid and NVM CRC valid"
  WAKE --> DEGRADED: "NVM CRC invalid or SecOC reject"
  NORMAL --> FOLD: "Valid MirrorFoldCmd or auto-fold"
  FOLD --> NORMAL: "End-stop reached with Hall confirmation"
  FOLD --> DEGRADED: "Jam stall or overcurrent after bounded retries"
  NORMAL --> CLEAR: "Reverse gear active"
  CLEAR --> NORMAL: "Reverse gear cleared after hysteresis"
  NORMAL --> DERATE: "Junction above derate threshold"
  DERATE --> NORMAL: "Temperature recovered"
  DEGRADED --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> NORMAL: "Fault healed or 0x14 clear and self-test pass"
  DEGRADED --> SLEEP: "Sleep conditions and no active request"
```

Traces: `REQ-MIR-FN-001`..`003`, `REQ-MIR-SF-002`, `REQ-MIR-DI-002`.

---
