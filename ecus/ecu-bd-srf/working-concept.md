# ECU-BD-SRF Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SRF` is a **logical ECU function** hosted in `ZCU-FL` with a local safety-relevant I/O island (G2 + G1) controlling sunroof tilt and slide through an H-bridge motor stage and local Hall/pinch-strip sensing [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. It must reverse before pinch force exceeds **100 N** within the **4–200 mm** opening at the sliding roof leading edge or tilting roof trailing edge (UN R21 para 5.8.3.1.1 / GB 11552 para 4.8.3.1) and before 100 N / contact on a 4–200 mm semi-rigid rod (FMVSS No. 118 S5) [Ref 8, Ref 9, Ref 10, Ref 11].

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-SRF-POS-DIAG` reconstructs learned closed position, Hall end-stops and pinch thresholds from CRC-checked double-buffered NVM. Invalid NVM disables automatic one-touch close and allows manual close only with full current-based anti-pinch supervision *(assumption)*.
2. **Command authority.** `RoofCmd` arrives over CAN FD from `ZCU-FL` / `HPC-CENTRAL` with AUTOSAR SecOC MAC + freshness and E2EXf CRC/counter/Data-ID; local roof switch is acquired through LIN/CAN FD switch matrix [Ref 3, Ref 4]. SecOC/E2E failure rejects the command and holds motor off.
3. **Dual-channel pinch detection.** `SWC-SRF-PINCH` fuses motor current signature and Hall velocity/position (and optional pinch-strip resistance where fitted) to discriminate a genuine obstruction from road bumps, required by QC/T 1210-2024 para 4.1.1 [Ref 12]. Either channel exceeding its calibrated threshold triggers immediate reversal within the local FHTI *(assumption <= 100 ms detection-to-command, <= 20 ms H-bridge cut-off)*.
4. **Independent hardware cut-off.** eFuse overcurrent comparator and SBC independent watchdog connect to the H-bridge enable through hardware logic so that a stalled or shorted motor is cut off without MCU software [Ref 12, Ref 13, G-09].
5. **Reversal travel compliance.** After reversal the roof reaches at least one UN R21 / GB 11552 compliant position: 200 mm rod clearance, initial position before closing, or >= 50 mm more open; for FMVSS No. 118 the alternatives are initial position, >= 125 mm more open, or 200 mm rod clearance [Ref 8, Ref 9, Ref 10, Ref 11]. Market coding selects the applicable acceptance predicate without forking safety mechanism source code.
6. **Crash and power-mode dominance.** An E2E-valid `CrashUnlockReq` or `CrashInhibitClose` from `ECU-CH-SRS` / `ECU-BD-BCM` inhibits all closing motion and commands safe open/stop [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-FN-004`.
7. **Parked-current and shedding.** Sleep blocks target <100 µA per 12 V ECU *(sourced OEM target)*; cold-crank `ShedCommand` inhibits sunroof motion while retaining pinch supervision and crash-inhibit path [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01, `REQ-BD-EN-004`.
8. **Diagnostics and calibration.** UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` with `0x27` SecurityAccess or `0x29` Authentication gating pinch-learn routines; snapshots include battery voltage, temperature, motor current, Hall position and reversal count [Ref 5, Ref 6].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SRF` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Reversal detection and H-bridge cut-off stay inside the `ZCU-FL` I/O island with local FHTI <= 100 ms *(assumption)* and hardware cut-off <= 20 ms, never routed through `HPC-CENTRAL` or Ethernet [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-PT-001`, `REQ-BD-SF-004`. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-FL` hosts the sunroof control partition, CAN FD zone access, LIN switch acquisition and H-bridge/eFuse motor power stage; physical roof mechanism may remain a smart edge node with local pinch loop (G-02) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Comfort scheduling, remote close and OTA campaign orchestration remain on `HPC-CENTRAL`; sunroof executes authenticated commands and enforces local reversal autonomously. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Roof posture and comfort state may be mirrored on a peer ZCU, but the motor H-bridge cannot be host-swapped at runtime without duplicated power stages (G-11) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** A legacy sunroof module with local anti-pinch may persist during phased migration; no new pinch safety function is introduced under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` control and I/O partition, with local H-bridge/eFuse stage or LIN/CAN FD link to a persistent smart roof edge node per variant (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair, fast ADC and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Networks** | CAN FD zone bus (ISO 11898-1/-2, little-endian unless contract states otherwise), LIN 2.2A / ISO 17987 switch and pinch-strip responder channel at 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes with PID parity and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum [Ref 6, Ref 7]; 1000BASE-T1 SOME/IP comfort commands and DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 13]. Anti-pinch functional operating range 9–16 V and −30 °C to 80 °C per QC/T 1210-2024 para 4.1.1 [Ref 12]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 13]; QC/T 1210-2024 9–16 V range does not apply directly to 24 V hardware. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with wake duty allocated separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 14]. LV 124 E-22 requires outputs to withstand 3× nominal for 30 min at `Tmax` where applicable; motor nominal current and stall trip are *(illustrative)* pending wire/I2t validation [G-09]. |
| **Thermal / EMC** | H-bridge derate at 110 °C and cut-back at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 13]; emissions/immunity qualified under CISPR 25, ISO 11452 and UN R10. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for anti-pinch; published HARA indicates ASIL A for window unintended closing so OEM HARA is required (G-03); SecOC/E2E on roof commands and `0x27`/`0x29` gate on pinch calibration *(assumption)* [Ref 3, Ref 4, Ref 5]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SRF` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Tilt-only or small slide roof, single Hall channel plus motor current sensing | `SWC-SRF-PINCH` uses dual current/Hall plausibility; pinch-strip channel disabled by coding gate |
| `VAR-PSUV-001` (premium SUV) | Large panoramic slide/tilt roof, pinch-strip plus dual Hall, express close and rain-close | Full `0x31` pinch-learn routine; UN R21 + FMVSS 118 market predicates selectable |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, simplified or absent sunroof | Configuration gate disables roof outputs; if fitted, uses 24 V eFuse trip curve and ISO 16750-2 code E qualification |

### 1.5 Diagram — logical and physical sunroof topology

```mermaid
flowchart TD
  HMI["Roof switch and HPC comfort command"] -->|"CAN FD with SecOC and E2E"| GW["ZCU-FL gateway"]
  SRS["ECU-CH-SRS and ECU-BD-BCM crash inhibit"] -->|"CAN FD independent E2E"| DRV["SWC-SRF-DRIVE"]
  GW --> PINCH["SWC-SRF-PINCH"]
  GW --> POS["SWC-SRF-POS-DIAG"]
  PINCH -->|"Reversal and cut-off command"| DRV
  POS -->|"Hall position and end-stop learn"| DRV
  DRV --> HB["H-bridge motor driver and eFuse"]
  SENS["Motor current, Hall and pinch strip"] --> PINCH
  SENS --> POS
  HB --> MOTOR["Sunroof tilt and slide motor"]
  PINCH --> DEM["Dem and Dcm"]
  POS --> DEM
  WDG["SBC independent watchdog"] --> HB
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-SRF-FN-001`..`003`, `REQ-BD-FN-002`, `REQ-BD-SF-002`.

### 1.6 Diagram — reversal power and signal path with hardware cut-off

```mermaid
flowchart LR
  subgraph CTRL["ASIL-B control path"]
    CMD["Authenticated RoofCmd"] --> CHK["E2EXf and SecOC check"]
    CHK --> ARB["Close enable arbiter"]
    ARB --> PINCH["Current and Hall pinch detector"]
    PINCH --> REV["Reversal command within FHTI"]
  end
  subgraph HW["Independent hardware safety path"]
    CMP["eFuse overcurrent comparator"] --> CUT["Hardware H-bridge cut-off"]
    WDG["SBC watchdog"] --> CUT
  end
  REV --> HB["H-bridge"]
  CUT --> HB
  HB --> M["Roof motor"]
  M --> ADC["Current and Hall feedback"]
  ADC --> PINCH
  ADC --> CMP
  REV --> DEM["Dem event and snapshot"]
```

Traces: `REQ-SRF-SF-001`..`003`, `REQ-BD-SF-004`, `REQ-BD-PT-001`; dual-channel detection per [Ref 8, Ref 9, Ref 10, Ref 12].

---
