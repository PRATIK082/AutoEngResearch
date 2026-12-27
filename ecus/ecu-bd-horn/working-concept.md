# ECU-BD-HORN Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-HORN` is a **logical ECU function** hosted in `ZCU-FL`, not a separate horn relay box: it owns the dual-tone horn actuator driver and the arbitration of competing acoustic alerts — mandatory audible warning device (UN R28), theft-alarm audible warning (UN R116), lock/unlock answer-back chirp and vehicle-finder, pedestrian alerting interface, and crash/escape acoustic signalling [Ref 1, Ref 2, Ref 3, Ref 4]. It consumes priority-arbitrated requests from `ECU-BD-BCM`, `ECU-BD-PEPS`, `ECU-CH-SRS` and `HPC-CENTRAL` over CAN FD with SecOC/E2EXf, drives a local high-side relay or solid-state H-bridge with current read-back, and keeps the mandatory horn path independent of cockpit compute availability.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-HORN-DRIVE` initialises outputs to de-energised (fail-silent) and reconstructs last confirmed relay weld/self-test state from CRC-checked NVM; invalid NVM forces a conservative self-test on first activation *(assumption)*.
2. **Authority and message validation.** CAN FD `HornCmd`, `ChirpReq`, `AlarmAudibleReq` and `PedestrianAlertReq` I-PDUs are checked by SecOC (MAC + freshness counter at PduR/CSM) and RTE-invoked E2EXf (CRC + counter + Data-ID) before SWC delivery [Ref 10, Ref 11]. A local hardwired steering-column horn switch path bypasses comfort authentication so the mandatory audible warning remains available even when CAN FD or central compute is unavailable *(assumption, subject to OEM type-approval wiring)*.
3. **Priority arbitration.** `SWC-BD-ALERT-ARB` applies fixed priority: mandatory driver horn switch / UN R28 audible warning > crash/escape alert > theft-alarm audible warning (25–30 s per UN R116) > pedestrian alert interface > answer-back chirp / vehicle finder [Ref 1, Ref 2, Ref 4]. A lower-priority request never truncates a higher-priority acoustic signal.
4. **Actuator supervision.** `SWC-BD-HORN-DRIVE` drives the dual-tone horn pair with current-sense and relay-contact feedback, detects relay weld (current present with command OFF), coil open, short to ground/battery and overcurrent, and enforces a bounded duty cycle for chirps while preserving the regulatory horn duty *(illustrative)* [Ref 5].
5. **Alarm circuit independence.** Per UN R116 paragraph 6.2.8, shorting one warning circuit must not disable the other alarm aspects; the horn/alarm output is independent of the direction-indicator and interior-lamp alarm paths [Ref 4].
6. **Acoustic alert boundary.** Where a quiet-road-vehicle pedestrian alert is fitted, it is governed by UN R138 / FMVSS 141 with speed-gated waveforms and separate type approval — not by UN R28 horn rules [Ref 6, Ref 7]. `ECU-BD-HORN` exposes a gated actuator interface, and arbitration guarantees pedestrian alerting never suppresses the mandatory horn.
7. **Diagnostics and safe state.** `SWC-BD-HORN-DIAG` reports Dem events and supports UDS `0x19`/`0x14`/`0x2F`/`0x31` with `0x27` SecurityAccess or `0x29` Authentication for protected calibration writes [Ref 12, Ref 13].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-HORN` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / not primary.** Horn availability is ASIL-B *(illustrative)*; the hardwired horn switch and local eFuse/current cut-off run inside `ZCU-FL` I/O island, so no separate discrete edge ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** High-side/relay driver, current sense, LIN/CAN FD transceiver and local horn switch acquisition are physically hosted in `ZCU-FL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Comfort answer-back and vehicle-finder choreography stay on `HPC-CENTRAL`; the horn function executes authenticated requests and holds fail-silent state on timeout *(assumption)*. |
| **G4** | Redundancy, portability, failover across hardware | **Partial.** Alarm and chirp policy is peer-mirrored on `ZCU-RL`; hardwired mandatory horn switch path remains locally available on `ZCU-FL` *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy LIN horn/alarm modules may persist during phased migration; no new horn function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary; `ZCU-RL` peer for alarm/chirp policy mirror; dual-tone horn and optional siren loads attached per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 10]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `Dcm`, `LinTp`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions for E2EXf/SecOC/Dem/Dcm are cited where unchanged [Ref 10, Ref 11, Ref 12, Ref 14]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum; hardwired horn switch and high-side/relay actuator outputs *(assumption)* [Ref 15, Ref 16]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 17]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable Terminal 30 supply, and E-22 outputs withstand ≥ 3× nominal for 30 min at `Tmax` [Ref 18]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 17]; LV 124 Part I 12 V limits do not transfer directly [Ref 18]. |
| **Thermal / EMC** | Horn coil/relay thermal duty derate and cut-off *(illustrative thresholds pending load list)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 7, Ref 19, Ref 17]. RF immunity must not produce spurious horn actuation or acoustic drop-out. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for mandatory audible warning and alarm availability; QM for answer-back chirp; ISO 26262-9 FFI between ASIL-B horn path and QM comfort runnables [Ref 8, Ref 9]; ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-HORN` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Dual-tone horn, lock chirp, theft-alarm horn output; pedestrian alert routed to external AVAS module | `SWC-BD-ALERT-ARB` disables local AVAS waveform; mandatory horn and alarm paths active |
| `VAR-PSUV-001` (premium SUV) | Dual-tone horn + separate alarm siren, vehicle-finder, pedestrian alert actuator shared by gated interface | Full arbitration matrix; independent siren/horn circuit supervision per UN R116 6.2.8 |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced horn duty for commercial use, reduced chirp features | 24 V coil/relay trip curve, ISO 16750-2 code E qualification, simplified arbiter priority table |

### 1.5 Diagram — logical and physical horn topology

```mermaid
flowchart TD
  SW["Hardwired steering-column horn switch"] --> ARB["SWC-BD-ALERT-ARB"]
  BCM["ECU-BD-BCM LockState alarm and chirp"] -->|"CAN FD with SecOC"| GW["ZCU-FL gateway"]
  PEPS["ECU-BD-PEPS auth and finder"] -->|"CAN FD E2E"| GW
  SRS["ECU-CH-SRS crash status"] -->|"CAN FD E2E"| GW
  HPC["HPC-CENTRAL pedestrian alert request"] -->|"SOME/IP over 1000BASE-T1"| GW
  GW --> DIAG["SWC-BD-HORN-DIAG"]
  DIAG --> ARB
  ARB --> DRV["SWC-BD-HORN-DRIVE"]
  CFG["NVM horn duty and variant map"] --> DRV
  SENS["Coil current and relay contact feedback"] --> DRV
  DRV --> HS["High-side relay or solid-state H-bridge and eFuse"]
  HS --> LOAD["Dual-tone horn pair and optional alarm siren"]
  DRV --> DEM["Dcm and Dem"]
  DIAG --> DEM
  WDG["SBC independent watchdog"] --> HS
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BD-FN-004`, `REQ-BD-SF-002`, `REQ-HRN-FN-001`..`003`, `REQ-BD-IF-001`..`004`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-HORN-DRIVE"]
    A2["SWC-BD-ALERT-ARB"]
    A3["SWC-BD-HORN-DIAG"]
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
    M3["Horn high-side relay eFuse and SBC cut-off"]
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
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-HRN-SF-002`, `REQ-HRN-SE-001`, `REQ-HRN-IF-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 10, Ref 11].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "IDLE_SILENT" as IDLE
  state "MANDATORY_HORN" as HORN
  state "ALARM_ACTIVE" as ALARM
  state "CHIRP_FEEDBACK" as CHIRP
  state "PED_ALERT_GATED" as PED
  state "FAULT_LIMP" as FAULT
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake LIN pulse CAN FD partial networking or local switch"
  WAKE --> IDLE: "SecOC E2E valid and NVM CRC valid"
  WAKE --> FAULT: "NVM CRC invalid or relay weld detected"
  IDLE --> HORN: "Hardwired switch or E2E-valid HornCmd"
  IDLE --> ALARM: "Armed alarm trigger from BCM"
  IDLE --> CHIRP: "Authenticated lock feedback and no higher priority"
  IDLE --> PED: "Speed-gated pedestrian alert and no higher priority"
  HORN --> IDLE: "Switch released or command cleared"
  ALARM --> IDLE: "25 s to 30 s elapsed or valid unset [Ref 4]"
  CHIRP --> IDLE: "Chirp pulse complete"
  PED --> IDLE: "Speed above AVAS gate or horn preempts"
  HORN --> FAULT: "Overcurrent coil open or relay weld"
  FAULT --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> IDLE: "Fault healed or 0x14 clear and self-test pass"
```

Traces: `REQ-HRN-FN-001`..`003`, `REQ-HRN-SF-003`, `REQ-HRN-DI-002`.

---
