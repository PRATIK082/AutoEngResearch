# ECU-BD-PTG Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-PTG` is a **logical ECU function** hosted in `ZCU-RR` with a local safety-relevant I/O island (G2 + G1) controlling a power tailgate/liftgate motor, power latch, height memory and pinch-strip/bottom-zone anti-pinch [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. It complements `ECU-BD-KICK` (gesture auth), `ECU-BD-BCM` (central latch/alarm policy) and `ECU-BD-PEPS` (key proximity) while keeping the anti-pinch and hardware cut-off loop local to `ZCU-RR`.

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-PTG-HEIGHT-DIAG` reconstructs learned open/closed end-stops, saved height-memory stops and pinch thresholds from CRC-checked double-buffered NVM. Invalid NVM disables hands-free and height-memory close and forces full-supervision close *(assumption)*.
2. **Command authority and authentication.** `TailgateCmd` from HMI/HPC and `KickAuth` from `ECU-BD-KICK` are validated by SecOC MAC + freshness at PduR and E2EXf CRC/counter/Data-ID at RTE before RTE delivery [Ref 3, Ref 4]. Kick-gesture opening requires valid proximity authorisation from `ECU-BD-PEPS`/`ECU-BD-BCM` *(assumption)*.
3. **Pinch-strip and bottom-zone protection.** `SWC-PTG-PINCH` combines pinch-strip force (<=50 N norm) with motor-current/Hall force estimation for the bottom zone (<=150 N norm), discriminating road bumps from genuine obstructions over 9–16 V and −30 °C to 80 °C [Ref 10, Ref 12]. On detection it pauses or reverses motion within local FHTI *(assumption <=100 ms)*.
4. **Independent hardware cut-off.** eFuse overcurrent comparator, SBC independent watchdog and hardware H-bridge cut-off act without MCU software on stall or short circuit; dual-inverted direction enables prevent stuck-high close [Ref 10, Ref 14, G-09].
5. **Height memory and latch coordination.** `SWC-PTG-HEIGHT-DIAG` enforces a user-programmed opening height with end-stop learn (`0x31`) and coordinates the power latch with `ECU-BD-BCM` so that a closed tailgate cannot be left unlatched.
6. **Crash and low-voltage behaviour.** An E2E-valid crash signal from `ECU-CH-SRS` / `ECU-BD-BCM` inhibits all closing motion and unlocks the latch [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-FN-004`; cold-crank `ShedCommand` inhibits tailgate motion while retaining pinch monitoring and latch state [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-EN-004`.
7. **Parked current and failover honesty.** Always-on blocks target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. Only logic (height policy, latch state) can fail over to a peer ZCU; the motor power stage cannot be host-swapped at runtime (G-11).
8. **Diagnostics and updates.** UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` over DoIP/CAN FD and UDSonLIN `0x3C`/`0x3D` for local kick/latch responders; protected calibration behind `0x27` SecurityAccess / `0x29` Authentication; UN R156 01-series signed A/B rollback preserves height memory and pinch thresholds [Ref 5, Ref 16].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-PTG` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Tailgate pinch reaction and H-bridge cut-off stay inside the `ZCU-RR` I/O island with local FHTI <=100 ms *(assumption)* and hardware cut-off <=20 ms, independent of `HPC-CENTRAL` and Ethernet [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-PT-001`, `REQ-BD-SF-004`. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-RR` hosts tailgate control logic, CAN FD zone access, LIN to kick/latch responders and the H-bridge/eFuse motor power stage [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; a persistent smart tailgate edge ECU with local pinch loop is an allowed variant (G-02). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Hands-free choreography, cargo-height preferences and OTA campaign orchestration remain on `HPC-CENTRAL`; tailgate executes authenticated commands with local anti-pinch. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Latch policy and height preference may be mirrored on a peer ZCU; motor/latch power stages cannot be host-swapped at runtime without duplicated high-side drivers (G-11). |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** A legacy power-liftgate ECU with local obstacle sensors may persist during phased migration; no new pinch safety function is introduced under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RR` control and I/O partition, LIN/CAN FD to `ECU-BD-KICK`, `ECU-BD-BCM` and power-latch responder; persistent smart tailgate edge node permitted (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair, fast ADC and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Networks** | CAN FD zone bus (ISO 11898-1/-2, little-endian unless contract states otherwise), LIN 2.2A / ISO 17987 at 19.2 kbit/s typical within 1–20 kbit/s, 1–8 data bytes, PID parity and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum [Ref 6, Ref 7]; 1000BASE-T1 SOME/IP comfort requests and DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle electrical architecture [Ref 13]. Anti-pinch functional operating range 9–16 V and −30 °C to 80 °C per QC/T 1210-2024 para 4.1.1 [Ref 10]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 13]; QC/T 1210-2024 9–16 V test conditions do not transfer directly. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with kick/wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 14]. E-22 withstand 3× nominal for 30 min at `Tmax` where applicable; motor nominal current, stall trip and eFuse I2t curve are *(illustrative)* pending wire validation [G-09]. |
| **Thermal / EMC** | H-bridge derate at 110 °C and cut-back at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 13]; qualified separately under CISPR 25, ISO 11452 and UN R10. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for anti-pinch trap prevention and safe latch; QM for comfort height memory; SecOC/E2E and `0x27`/`0x29` gate on pinch calibration *(assumption)* [Ref 3, Ref 5, Ref 15]. FMVSS 206 latch/retention compliance applies to the tailgate latch [Ref 11]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-PTG` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual hatch or simpler power liftgate, no hands-free kick, single pinch strip | `SWC-PTG-HEIGHT-DIAG` disables `KickAuth` and height memory; bottom-zone current estimator remains active |
| `VAR-PSUV-001` (premium SUV) | Power liftgate with hands-free kick, programmable height memory, dual pinch strip plus power latch | Full `0x31` height/pinch learn; QC/T 1210-2024 strip <=50 N / bottom <=150 N predicates active |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced cargo access duty, simplified or absent power liftgate | Configuration gate disables absent channels; if fitted, 24 V eFuse trip curve and code E qualification |

### 1.5 Diagram — logical and physical power tailgate topology

```mermaid
flowchart TD
  HMI["HMI, key fob and HPC comfort command"] -->|"CAN FD with SecOC and E2E"| GW["ZCU-RR gateway"]
  KICK["ECU-BD-KICK gesture auth"] -->|"LIN and CAN FD"| AUTH["Kick and proximity gate"]
  PEPS["ECU-BD-PEPS and ECU-BD-BCM"] -->|"AuthStatus and LockPolicy"| AUTH
  AUTH --> DRV["SWC-PTG-DRIVE"]
  GW --> PINCH["SWC-PTG-PINCH"]
  GW --> HEIGHT["SWC-PTG-HEIGHT-DIAG"]
  SRS["ECU-CH-SRS and ECU-BD-BCM crash inhibit"] -->|"CAN FD independent E2E"| DRV
  PINCH -->|"Pause or reverse request"| DRV
  HEIGHT -->|"Height stop and end-stop learn"| DRV
  DRV --> HB["H-bridge motor driver, eFuse and power latch"]
  SENS["Pinch strip, Hall, motor current and latch switch"] --> PINCH
  SENS --> HEIGHT
  HB --> MOTOR["Tailgate lift motor and latch"]
  PINCH --> DEM["Dem and Dcm"]
  HEIGHT --> DEM
  WDG["SBC independent watchdog"] --> HB
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-PTG-FN-001`..`003`, `REQ-BD-FN-002`, `REQ-BD-SF-002`.

### 1.6 Diagram — power/signal path and shunt-free force estimation

```mermaid
flowchart LR
  subgraph CMD["Authenticated command path"]
    REQ["TailgateCmd and KickAuth"] --> CHK["SecOC and E2EXf check"]
    CHK --> ARB["Close arbiter and height limit"]
  end
  subgraph PINCH["Pinch detection path"]
    STRIP["Pinch strip force <= 50 N zone"] --> FUSE["Zone-aware force fusion"]
    CURR["Motor current and Hall in bottom zone <= 150 N"] --> FUSE
    FUSE --> PAUSE["Pause or reverse within FHTI"]
  end
  subgraph HW["Independent hardware path"]
    CMP["eFuse overcurrent comparator"] --> CUT["Hardware H-bridge cut-off"]
    WDG["SBC watchdog"] --> CUT
  end
  ARB --> DRV["Dual-inverted H-bridge"]
  PAUSE --> DRV
  CUT --> DRV
  DRV --> M["Lift motor and power latch"]
  M --> FB["Current Hall strip and latch feedback"]
  FB --> FUSE
  FB --> CMP
  PAUSE --> DEM["Dem event and snapshot"]
```

Traces: `REQ-PTG-SF-001`..`003`, `REQ-BD-SF-004`, QC/T 1210-2024 4.2.4 [Ref 10].

---
