# ECU-BD-IL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-IL` is a **logical ECU function** — dome, reading, footwell, courtesy and welcome fade control — hosted as an AUTOSAR CP software partition in `ZCU-FL` with a mirrored non-safety scene profile in `ZCU-RL`, plus LIN RGB/ambient satellite nodes where fitted ([D4 derivation](../domains/04-body-comfort-lighting.md) §6; [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2). It consumes authenticated lock/unlock, door-ajar and power-mode state from [`ECU-BD-BCM`](./ecu-bd-bcm.md), executes battery-rundown protection and fade profiles, and drives local high-side/PWM lamp outputs and LIN ambient nodes. It never owns exterior regulatory lamps or emergency unlock [Ref 1].

1. **Boot and state reconstruction.** HSM-verified A/B slot selection boots the AUTOSAR CP image; `SWC-IL-DIM` reconstructs last non-critical scene and coding from CRC-checked double-buffered NVM, defaulting all interior outputs OFF with PWM idle state on corrupt NVM *(assumption)*.
2. **Wake qualification.** Valid LIN wake pulse (250 µs–5 ms, normative [Ref 5]), door-ajar switch, authenticated unlock or CAN FD partial-networking wake qualify in the SBC before full MCU wake; wake latency *(illustrative 200 ms)* is bounded by the body power-mode arbiter [`ECU-BD-BCM`](./ecu-bd-bcm.md).
3. **Authority and message validation.** CAN FD command I-PDUs are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID invoked by RTE) before delivery; rejected frames hold the last safe lamp state and log a security event [Ref 3, Ref 4].
4. **Courtesy and reading arbitration.** `SWC-IL-DIM` grants a local reading/demand lamp precedence over courtesy fade-out so an in-use lamp is not extinguished by a courtesy timer *(trace: `REQ-BODY-INT-003`)*.
5. **Welcome and fade choreography.** `SWC-IL-WELCOME` ramps brightness in calibrated linear/logarithmic steps *(illustrative 0.5 s fade-in / 3 s fade-out)* and reverses from the current brightness on interruption without a step *(trace: `REQ-BODY-INT-002`)*.
6. **Battery rundown and load shedding.** With ignition OFF, all lamp-on causes are bounded by a calibrated protection timeout *(illustrative 10 min)*; `ShedCommand` from `ECU-EN-PWR` sheds ambient before courtesy/reading groups [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3.
7. **Supervision and safe output state.** `SWC-IL-DIAG` monitors hardwired outputs for open load, short to ground/battery and overcurrent and supervises LIN lighting nodes for stale status; a failed zone fades off or to a safe low-brightness scene while all other zones remain available *(trace: `REQ-BODY-INT-007`)*.
8. **Sleep and OTA lifecycle.** After all requests release, the LIN schedule stops and go-to-sleep command `0x3C` with first data byte `0x00` is issued *(trace: `REQ-BODY-INT-009`)*. A/B image updates under [`ECU-SY-OTA`](./ecu-sy-ota.md) preserve safe output defaults and RXSWIN compatibility per UN R156 01 series [Ref 8].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-IL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Not applicable.** Interior lamps are QM; no collision-avoidance or escape actuator is owned by this function (catalogue baseline) [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Low-current high-side/PWM channels and LIN commander for interior/RGB nodes are hosted in `ZCU-FL` / `ZCU-RL` ([catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Welcome theming and drive-mode scene selection are requested from `HPC-CENTRAL`; `ECU-BD-IL` executes validated scene data and holds safe-off on timeout *(assumption)*. |
| **G4** | Redundancy, portability, failover across hardware | **Configurable non-safety mirror.** `ZCU-RL` holds a reduced scene profile for cabin-zone failover; failover never changes exterior lighting or access state [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) gap G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy LIN RGB satellites may persist during phased migration; no new interior-lighting logic is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary, `ZCU-RL` mirrored peer; LIN RGB/ambient satellites attached per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 4]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `SecOC`, `E2EXf`, `Dcm`, `LinTp`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Pwm`, `Dio`, `Adc`, `Lin`, `Can`, `Gpt`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander on 1–20 kbit/s, 19.2 kbit/s typical, 1–8 data bytes, PID parity; `0x3C` master request and `0x3D` slave response always use classic checksum, LIN 2.x signal frames use enhanced checksum [Ref 5, Ref 2]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump test A or B per vehicle electrical architecture [Ref 7]; LV 124 E-01..E-23 electrical tests apply as OEM-derived [Ref 9]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3 (gap G-01 supersedes mA-class 01c targets); LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable Terminal 30 supply [Ref 9]; LIN node sleep ≤ 60 µA *(illustrative, to be reconciled with E-19)*. |
| **PWM / thermal / EMC** | PWM dimming 200 Hz–4 kHz, ≥8-bit effective resolution, voltage compensation to ±10 % over 9–16 V *(illustrative)* [Ref 10]; PWM idle/OFF during reset *(assumption)*; ISO 16750-2 excludes EMC, so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [Ref 7]. |
| **Safety / security** | QM functional safety *(catalogue baseline)*; ISO 21448:2022 SOTIF review of glare/distraction from high-brightness scenes *(assumption)*; ISO/SAE 21434 TARA-driven SecOC freshness, `0x27` SecurityAccess / `0x29` Authentication for coding writes [Ref 2, Ref 8]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-IL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Dome + 2 reading lamps, single footwell/ambient RGB zone, no rear mirrored scene | `SWC-IL-DIM` disables unused PWM channels via NVM configuration gate; 2-zone rundown table |
| `VAR-PSUV-001` (premium SUV) | 4 reading lamps, 3 RGB zones, welcome choreography with door-zone mapping | Full fade profile map; `ZCU-RL` peer scene mirror active |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, cargo-area lamp group, simplified welcome and ambient scenes | ISO 16750-2 code E qualification; shed order prioritises cargo entry lighting |

### 1.5 Diagram — logical and physical interior lighting topology

```mermaid
flowchart TD
  HPC["HPC-CENTRAL scene theme request"] -->|"SOME/IP with sequence counter"| GW["ZCU-FL gateway and SecOC check"]
  BCM["ECU-BD-BCM lock and door-ajar state"] -->|"CAN FD E2E and SecOC"| GW
  PWR["ECU-EN-PWR ShedCommand"] --> GW
  GW --> WEL["SWC-IL-WELCOME"]
  GW --> DIM["SWC-IL-DIM"]
  SW["Local dome reading and footwell switches"] --> DIM
  WEL --> DIM
  DIM --> PWM["High-side PWM pre-driver and eFuse groups"]
  PWM --> LAMPS["Dome reading footwell and courtesy lamps"]
  DIM -->|"LIN 2.2A commander frames"| RGB["ECU-BD-IL RGB and ambient LIN satellites"]
  DIM --> DIAG["SWC-IL-DIAG"]
  PWM -->|"ADC current and temperature"| DIAG
  RGB -->|"Status response frames"| DIAG
  DIAG --> DEM["Dcm and Dem"]
  TEST["Authorised tester via DoIP or UDSonLIN"] --> DEM
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-BODY-INT-001`, `REQ-BODY-INT-007`, `REQ-BD-CF-001`.

### 1.6 Diagram — AUTOSAR CP R24-11 layered stack and power/signal path

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-IL-DIM"]
    A2["SWC-IL-WELCOME"]
    A3["SWC-IL-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["RTE E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with LinSM LinTp CanTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Pwm Adc Dio Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["High-side PWM drivers and SBC watchdog"]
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
  C3 --> M2
  M1 --> M3
  S2 --> M3
```

Traces: `REQ-IL-PT-002`, `REQ-IL-IF-001`, `REQ-IL-SE-001`; E2EXf RTE invocation and SecOC PduR/CSM integration per [Ref 4].

---
