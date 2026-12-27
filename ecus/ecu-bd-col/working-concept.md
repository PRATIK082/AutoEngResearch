# ECU-BD-COL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-COL` is a **logical ECU function** hosted in `ZCU-FL`, not a discrete steering-column ECU: it scans the steering-wheel stalk and switch matrix (turn/hazard, wiper/washer, cruise/ADAS set-resume-cancel, paddle shift, menu), drives electric column telescope/tilt adjustment with obstruction supervision, and publishes authenticated `StalkEvent` and `DriverOverride` signals to `ECU-BD-LCM`, `ECU-BD-WIPER`, `ECU-AD-CTRL`, `ECU-CH-EPS` and `HPC-COCKPIT` over CAN FD with SecOC/E2EXf [Ref 1, Ref 2, Ref 3]. Column adjustment is interlocked to stationary vehicle conditions, and switch-matrix shorts must be fail-silent rather than produce phantom turn, wiper or ADAS-override commands.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-COL-ADJ` reconstructs last confirmed telescope/tilt position from CRC-checked double-buffered NVM; invalid NVM defaults to mid-travel with adjustment inhibited and a diagnostic event *(assumption)*.
2. **Switch-matrix acquisition and validation.** `SWC-BD-STALK-MUX` scans a resistor-ladder/multiplexed switch matrix with debounce and plausibility (mutually exclusive states, ADC window checks) and encodes `StalkEvent` with a sequence counter and E2E protection [Ref 4, Ref 5, Ref 6]. A stuck or shorted switch matrix enters `FAIL_SILENT` so no phantom driver command is emitted.
3. **Driver-override integrity.** `SWC-BD-DRV-OVERRIDE` broadcasts cancel/override and hands-on/paddle events over E2E-protected CAN FD to `ECU-AD-CTRL` / `ECU-CH-EPS` / `ECU-PT-ECM` with fixed priority; it does **not** directly actuate steering or braking, preserving the authority boundary with ASIL-D chassis/ADAS functions [Ref 9]. UN R121 / FMVSS 101 govern control identification and telltale presentation [Ref 7].
4. **Column-adjust anti-pinch safety.** `SWC-BD-COL-ADJ` drives telescope/tilt motors with current and Hall/no-progress sensing, stops and reverses on obstruction, bounds retries and enforces a cooldown. The conservative design target is stop/reverse before squeeze force exceeds 100 N in the 4–200 mm zone **by analogy** to UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 and FMVSS No. 118 S5 [Ref 10, Ref 11]; UN R21 normatively covers power windows and roof panels, not steering-column adjustment, so the final column force target and ASIL require OEM HARA calibration *(assumption)*.
5. **Driving-state interlock.** Column adjustment is permitted only when vehicle speed is below a calibrated threshold *(illustrative 5 km/h)* and transmission is P or neutral with no active driving torque request *(assumption)*; an E2E-valid speed above the threshold immediately stops motor motion and holds position.
6. **Diagnostics and safe state.** `SWC-BD-COL-DIAG` reports switch-matrix short/stuck, motor stall, Hall plausibility and communication faults to `Dem`, and gates protected calibration writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 12, Ref 13].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-COL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional.** Column-adjust obstruction and driver-override integrity are ASIL-B *(illustrative)*; local motor current cut-off and switch interrupt path run in the `ZCU-FL` I/O island, so no separate discrete column ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Switch-matrix ADC/DIO scan, column motor H-bridges and Hall/current sensing are physically hosted in `ZCU-FL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** ADAS availability arbitration, HMI menu presentation and OTA orchestration remain on `HPC-ADAS` / `HPC-COCKPIT`; `ECU-BD-COL` supplies validated driver-intent events only. |
| **G4** | Redundancy, portability, failover across hardware | **Passive / mirrored policy.** Critical `DriverOverride` events are E2E-governed and mirrored to a peer ZCU gateway path; column adjust degrades to position hold on `ZCU-FL` loss *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy steering-column switch modules may persist during phased migration; no new column function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary; steering-column switch matrix, telescope/tilt motors and Hall/current sensors attached per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 4]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions cited where unchanged [Ref 4, Ref 5, Ref 12, Ref 14]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum; local switch-matrix ADC/DIO and column H-bridge *(assumption)* [Ref 6, Ref 13, Ref 15]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 16]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply, and E-22 outputs withstand ≥ 3× nominal for 30 min at `Tmax` [Ref 17]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 16]; LV 124 Part I 12 V limits do not transfer directly [Ref 17]. |
| **Thermal / EMC** | Column motor derate and cut-off *(illustrative thresholds)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 18, Ref 19, Ref 16]. RF immunity must not generate phantom stalk/override events or uncontrolled column motion. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for column-adjust obstruction and `DriverOverride` integrity; QM for comfort memory profile; ISO 26262-9 FFI between ASIL-B column runnables and QM comfort runnables [Ref 8, Ref 9]; ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-COL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Stalks + paddle switches, manual column tilt only; no memory or telescope | `SWC-BD-COL-ADJ` disables motor drive by coding gate; `SWC-BD-STALK-MUX` and `SWC-BD-DRV-OVERRIDE` active |
| `VAR-PSUV-001` (premium SUV) | Power telescope/tilt with driver-profile memory, stalk matrix, paddles, hands-on capacitance interface | All four SWCs active; profile recall interlocked to stationary condition |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, simplified column adjust, reinforced stalk duty, no paddles | 24 V H-bridge trip curve, ISO 16750-2 code E qualification, reduced switch-map table |

### 1.5 Diagram — logical and physical column-control topology

```mermaid
flowchart TD
  SW["Stalk and wheel switch matrix ADC DIO"] --> MUX["SWC-BD-STALK-MUX"]
  HAND["Hands-on and paddle inputs"] --> MUX
  MUX --> OVR["SWC-BD-DRV-OVERRIDE"]
  BCM["ECU-BD-BCM PowerMode and LockState"] -->|"CAN FD with SecOC"| GW["ZCU-FL gateway"]
  EPS["ECU-CH-EPS and ECU-AD-CTRL"] -->|"CAN FD E2E"| GW
  VCU["ECU-PT-VCU VehicleSpeed and Gear"] -->|"CAN FD E2E"| GW
  GW --> DIAG["SWC-BD-COL-DIAG"]
  DIAG --> OVR
  DIAG --> ADJ["SWC-BD-COL-ADJ"]
  CFG["NVM profile and travel limits"] --> ADJ
  SENS["Hall position and motor current sense"] --> ADJ
  ADJ --> HB["Telescope and tilt H-bridge and eFuse"]
  HB --> MOT["Column adjust motors"]
  OVR --> BUS["CAN FD StalkEvent and DriverOverride"]
  BUS --> LCM["ECU-BD-LCM and ECU-BD-WIPER"]
  BUS --> ADAS["ECU-AD-CTRL and HPC-ADAS"]
  ADJ --> DEM["Dcm and Dem"]
  MUX --> DEM
  WDG["SBC independent watchdog"] --> HB
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BD-IF-001`..`004`, `REQ-COL-FN-001`..`003`, `REQ-BD-SF-002`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-STALK-MUX"]
    A2["SWC-BD-COL-ADJ"]
    A3["SWC-BD-DRV-OVERRIDE"]
    A4["SWC-BD-COL-DIAG"]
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
    M3["Switch matrix H-bridge and SBC cut-off"]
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

Traces: `REQ-COL-SF-002`, `REQ-COL-SE-001`, `REQ-COL-IF-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 4, Ref 5].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "STANDBY_SCAN" as SCAN
  state "COLUMN_ADJUST" as ADJ
  state "OBSTRUCTION_CUT_OFF" as CUT
  state "SWITCH_FAIL_SILENT" as SILENT
  state "DEGRADED_COLUMN" as DEG
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake switch matrix activity or CAN FD partial networking"
  WAKE --> SCAN: "SecOC E2E valid and NVM CRC valid"
  WAKE --> DEG: "NVM CRC invalid or switch short"
  SCAN --> ADJ: "Stationary interlock and valid adjust request"
  ADJ --> SCAN: "Hall end-stop or position target reached"
  ADJ --> CUT: "Current trip or Hall no-progress obstruction"
  CUT --> DEG: "Reversal and bounded retries, cooldown active"
  SCAN --> SILENT: "Switch matrix short or stuck detected"
  SILENT --> SCAN: "Matrix healthy after debounce and self-test"
  DEG --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> SCAN: "Fault healed or 0x14 clear and calibration check"
  SCAN --> SLEEP: "Sleep conditions and no active request"
```

Traces: `REQ-COL-FN-001`..`003`, `REQ-COL-SF-003`, `REQ-COL-DI-002`.

---
