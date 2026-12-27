# ECU-BD-WIPER Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-WIPER` is the **logical wiper/washer control function** hosted in `ZCU-FL` with a powered mechatronic wiper motor node (park switch, Hall/angle and current sense) and a LIN rain/light sensor (`ECU-BD-RLS`) behind the rear-view mirror; the safety-relevant speed, park and stall decisions execute in the ZCU/wiper I/O island, not in the sensor [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-07). It owns front/rear wipe modes, rain AUTO mapping, wash-wipe coordination, park/winter/service positions, stall protection, headlamp washer interlock and UDS diagnostics.

1. **Boot and park reconstruction.** HSM-verified A/B slot boots AUTOSAR CP; `SWC-WIPER-PARK` verifies park switch and Hall/angle plausibility before accepting motion; invalid NVM defaults to `PARK_UNKNOWN`, AUTO wiping inhibited and manual Low/High retained *(assumption)*.
2. **Wake qualification.** Stalk action, LIN wake pulse (250 µs–5 ms, normative [Ref 5]) or CAN FD partial-networking wake qualifies in the SBC; wiper operation is permitted once power mode is RUN/READY or ACC where enabled by the OEM [Ref 2].
3. **Authority and message validation.** CAN FD stalk, power-mode and rain-mode commands are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); rejected frames hold the last safe state and report Dem [Ref 6].
4. **Speed and rain mapping.** `SWC-WIPER-SPEED` maps validated stalk and RLS rain intensity to Low (10–55 cycles/min) or High (≥45 cycles/min with ≥15 cycles/min separation) and intermittent dwell; coverage ≥98 % of vision area A and ≥80 % of vision area B is a type-approval obligation [Ref 2].
5. **Park, winter and service positions.** On deselection, the motor drives to the designated rest position using dual position feedback, verifies park within a calibrated timeout *(illustrative 5 s)* and de-energises; winter park raises the target, and the ignition-off stalk sequence enables raised service position [Ref 2, Ref 3].
6. **Stall and overload protection.** `SWC-WIPER-STALL` detects motor current above threshold with Hall speed below minimum or no Hall edges, cuts current before thermal overload, attempts a reverse retry, and honours 15 s stall withstand and 120 s dry wiping at −18 °C [Ref 2, Ref 4].
7. **Washer and headlamp-cleaner interlock.** Washer pump runs only within the calibrated voltage window, coordinates a wash-wipe clearing ≥60 % of vision area A from a reservoir ≥1.0 L, and triggers headlamp cleaning (≥1 cleaning period, ≥70 % efficiency) only when headlamps are ON [Ref 2, Ref 3].
8. **Supervision, sleep and update lifecycle.** LIN RLS/wiper-node timeout falls back to fixed-interval intermittent or safe-off; LIN go-to-sleep (`0x3C`, first byte `0x00`) and µA-class sleep apply [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. A/B updates preserve park state and RXSWIN compatibility per UN R156 01 series [Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-WIPER` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Motor current cut-off and stall detection close inside `ZCU-FL` / wiper-motor I/O island [D4 derivation](../domains/04-body-comfort-lighting.md) §1; no separate ASIL-D ECU is created, but visibility must not depend on `HPC-CENTRAL`. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Wiper motor H-bridge/relay, washer pumps and park/Hall/current acquisition are physically near the front plenum, coordinated by `ZCU-FL` ([catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** HMI sensitivity settings and diagnostic campaign orchestration sit on `HPC-CENTRAL`; `ECU-BD-WIPER` executes validated calibration and holds safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **No runtime I/O failover.** Wiper power stage is physically single-point; mechanical/manual fallback and complementary exterior lighting are the mitigations [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception / persistent mechatronics.** A LIN wiper motor control ECU with local Hall/current and stall protection may persist as a supplier edge node *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary controller; LIN wiper motor control node and LIN `ECU-BD-RLS` sensor as edge devices *(catalogue + G-07)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 6]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames [Ref 5, Ref 7]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; wiper performs over 9–16 V *(illustrative validated window)* with crank-dip PWM compensation [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 12]. |
| **Thermal / EMC** | H-bridge I2t thermal model, stall withstand ≥15 s and 120 s dry wiping at −18 °C [Ref 2]; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | Catalogue ASIL-B *(illustrative)*; canonical `REQ-BODY-WIP-001`/`002`/`003`/`005` ASIL A *(provisional)*; ISO 21448:2022 SOTIF for rain-sensor misperformance and stall blindness; ISO/SAE 21434 TARA for SecOC and `0x27`/`0x29` diagnostic gates [Ref 7, Ref 8, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-WIPER` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Front wipers + front washer, no rear wiper, no headlamp washer, RLS optional | `SWC-WIPER-SPEED` instantiates front channel only; fixed-interval fallback when RLS absent |
| `VAR-PSUV-001` (premium SUV) | Front/rear wipers, front/rear washers, RLS AUTO, winter park, service position, headlamp washer | Full 5 SWC feature gates; hierarchical UDSonLIN to rear wiper node |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced front wiper duty and reservoir ≥1.0 L, simplified rain AUTO | 24 V H-bridge qualification and code E load-dump profile [Ref 11] |

### 1.5 Diagram — logical and physical wiper/washer topology

```mermaid
flowchart TD
  STALK["Wiper stalk and washer switch"] -->|"Hardwired or LIN switch cluster"| SPEED["SWC-WIPER-SPEED"]
  BCM["ECU-BD-BCM power mode and rain policy"] -->|"CAN FD SecOC and E2E"| SPEED
  RLS["ECU-BD-RLS rain and lux LIN sensor"] -->|"LIN 2.2A RainIntensity with counter"| SPEED
  SPEED --> PARK["SWC-WIPER-PARK"]
  SPEED --> STALL["SWC-WIPER-STALL"]
  PARK --> HBR["Front wiper H-bridge and motor"]
  STALL --> HBR
  HBR --> HW["Park switch Hall angle and shunt current"]
  HW --> PARK
  HW --> STALL
  SPEED --> PUMP["Washer pump and headlamp cleaner interlock"]
  LAMP["ECU-BD-LCM headlamp ON status"] --> PUMP
  STALL --> DIAG["SWC-WIPER-DIAG"]
  PARK --> DIAG
  SPEED --> DIAG
  DIAG --> DEM["Dcm and Dem with UDSonLIN gateway"]
  TEST["Authorised tester via DoIP"] --> DEM
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BODY-WIP-007`.

### 1.6 Diagram — stall protection loop and power/signal path

```mermaid
flowchart LR
  SUP["KL30 supply and crank dip monitor"] --> COMP["PWM voltage compensation"]
  CMD["WiperModeCmd and direction"] --> DRV["H-bridge gate with dual-inverted enable"]
  COMP --> DRV
  DRV --> MOT["Wiper motor and linkage"]
  MOT --> CUR["Shunt current sense"]
  MOT --> HALL["Hall angle and park switch"]
  CUR --> ST["Stall classifier current high and speed low"]
  HALL --> ST
  ST -->|"Block detected"| CUT["Hardware current cut-off and reverse retry"]
  ST -->|"Clear"| POS["Park and winter/service target comparator"]
  CUT --> DRV
  POS --> DRV
  CUT --> DEM["Dem event with voltage current and Hall snapshot"]
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`; 15 s stall withstand normative [Ref 2], cut-off timing *(assumption)*.

---
