# ECU-BD-LCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-LCM` is the **logical exterior lighting policy and timing function** hosted in `ZCU-FL` with `ZCU-RR` regional mirror for rear lamp switching; high-current LED matrix drivers, thermal derating and levelling steppers remain inside each headlamp assembly (`ECU-BD-HLD-L/R`), while lamp on/off, regulatory flash timing, ADB shading allocation and telltale requests consolidate into the ZCU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-05). It never owns interior courtesy lamps or emergency crash unlock.

1. **Boot and lamp default.** HSM-verified A/B slot boots AUTOSAR CP; on corrupt NVM or reset, lamp drivers hold a defined fail-safe pattern (position lamps/low beam where legal, all other outputs off) and report Dem [Ref 3, Ref 4].
2. **Wake qualification.** Light stalk, brake, hazard switch, LIN wake pulse (250 µs–5 ms, normative [Ref 5]) or CAN FD partial-networking wake qualifies in the SBC; hazard remains operable when propulsion cannot be started [Ref 1].
3. **Authority and message validation.** CAN FD lamp/ADB/brake/speed I-PDUs are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); ADB control-plane timeout falls back to basic passing beam [Ref 6, Ref 7].
4. **Regulatory lamp timing.** `SWC-LCM-TURN-HAZ` enforces direction-indicator/hazard 90 ± 30 flashes/min, ≤1 s from control to emission and ≤1.5 s to first extinction, simultaneous stop lamps, and emergency stop signal 4.0 ± 1.0 Hz in phase only above 50 km/h with emergency braking signal [Ref 1].
5. **Automatic low beam and manual override.** `SWC-LCM-LAMP-CTRL` applies UN R48 Annex 13 (<1,000 lx ON within 2 s; >7,000 lx OFF after 5–300 s) and guarantees manual LOW selection and AUTO engagement at all times [Ref 1, Ref 4].
6. **ADB allocation and cut-off.** `SWC-LCM-ADB-ROUTE` distributes E2E-protected `AdbShadingMask` to `ECU-BD-HLD-L/R`, switches adaptive main beam OFF above 7,000 lx ambient, and respects ≤2.5 s sudden-appearance adaptation (SAE J3069; ~1.1 s measured in NHTSA-cited test) [Ref 1, Ref 2, Ref 3].
7. **Lamp supervision and telltales.** `SWC-LCM-DIAG` monitors open load, short to ground/battery, overtemperature, LIN node discovery/auto-addressing and E2E loss, isolating only the failed channel while requesting UN R121-compliant telltales [Ref 1, Ref 4].
8. **Sleep and update lifecycle.** After all lamp requests release, LIN go-to-sleep (`0x3C`, first byte `0x00`) and µA-class sleep apply [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. A/B updates preserve fail-safe lamp defaults and RXSWIN compatibility per UN R156 01 series [Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-LCM` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Stop-lamp and indicator timing is executed in `ZCU-FL` with local fail-safe driver fallback within 100 ms *(illustrative)*; matrix driver thermal and optical cut-off stays inside the headlamp assembly [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Regional high-side lamp power switching and LIN commander for lamp nodes are hosted in `ZCU-FL` / `ZCU-RR` ([catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** ADB object/shading computation is contributed by `HPC-ADAS`; `ECU-BD-LCM` checks plausibility, regulatory cut-offs and timing before issuing lamp commands. |
| **G4** | Redundancy, portability, failover across hardware | **Active policy mirror.** `ZCU-RR` mirrors rear lamp and turn/hazard timing policy; I/O failover requires redundant power stages and is not assumed [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Persistent headlamp drivers.** Matrix LED driver and levelling ECUs remain local supplier edge nodes; new lighting policy integrates at the ZCU boundary *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary, `ZCU-RR` rear-lamp mirror; `ECU-BD-HLD-L/R` matrix headlamp edge drivers; LIN lamp nodes per variant *(catalogue + G-02/G-05)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 7]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames; auto-addressing via ISO 17987-1 where daisy-chained lamp nodes are used [Ref 5, Ref 4]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; essential stop/indicator/position lamps retained above 6.5 V keep-alive *(illustrative)* [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; lamp outputs and drivers OFF within 2 s of sleep entry [Ref 4]. |
| **Thermal / EMC** | LED driver derate/shutdown on overtemperature inside headlamp/lamp nodes *(150 °C warning / 175 °C shutdown typical from public driver data, illustrative)*; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | ASIL-B *(illustrative pending OEM HARA)* for low-beam output, turn-indicator and ADB deactivation; ISO 21448:2022 SOTIF for ADB glare and automatic-lighting misclassification; ISO/SAE 21434 TARA for SecOC and `0x27`/`0x29` diagnostic gates [Ref 8, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-LCM` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Basic low/high beam, DRL, stop/turn/position/hazard, no ADB or ESS, manual light switch RLS optional | `SWC-LCM-ADB-ROUTE` disabled by coding gate; 2 LIN lamp NADs |
| `VAR-PSUV-001` (premium SUV) | ADB matrix allocation, ESS, welcome/goodbye courtesy, automatic low beam, rear lamp mirror | Full 4 SWCs active; 20 ms ADB E2E control-plane *(illustrative)* |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced stop/indicator duty, trailer lamp interlock, simplified auto-light | 24 V qualification [Ref 11]; market-coded ESS and trailer telltale policy |

### 1.5 Diagram — zonal lighting and headlamp edge topology

```mermaid
flowchart TD
  SW["Light stalk and hazard switch"] --> BCM["ECU-BD-BCM power and door state"]
  BCM -->|"CAN FD SecOC and E2E"| LCTL["SWC-LCM-LAMP-CTRL"]
  RLS["ECU-BD-RLS AmbientLux LIN"] --> LCTL
  HPC["HPC-ADAS AdbShadingMask and ESS"] -->|"CAN FD E2E and SOME/IP"| ADB["SWC-LCM-ADB-ROUTE"]
  BRK["ECU-CH-ESC brake and speed"] -->|"CAN FD E2E"| THZ["SWC-LCM-TURN-HAZ"]
  LCTL --> ADB
  ADB --> HLD["ECU-BD-HLD-L and ECU-BD-HLD-R matrix drivers"]
  LCTL --> OUT["Regional high-side lamp outputs"]
  THZ --> OUT
  OUT --> DIAG["SWC-LCM-DIAG"]
  HLD -->|"LampFaultBitmap and thermal status"| DIAG
  DIAG --> DEM["Dcm and Dem with UDSonLIN gateway"]
  DIAG --> IC["ECU-IF-ICU telltale request"]
  TEST["Authorised tester via DoIP"] --> DEM
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`, `REQ-BD-FN-005`.

### 1.6 Diagram — regulatory timing monitor and power/signal path

```mermaid
flowchart LR
  CMD["Indicator and stop and ADB requests"] --> VAL["E2EXf and SecOC validation"]
  VAL --> TIM["90 +/- 30 per min flash generator"]
  VAL --> ESS["ESS gate speed above 50 km/h"]
  VAL --> ADBVAL["ADB plausibility and 7000 lx cut-off"]
  TIM --> MON["1 s ON and 1.5 s extinction watchdog"]
  ESS --> MON
  ADBVAL --> FALL["Fail to basic passing beam on timeout"]
  MON --> DRV["Lamp high-side and CAN FD headlamp commands"]
  FALL --> DRV
  DRV --> LOAD["Stop turn hazard position low and high beam"]
  LOAD --> SENSE["Current and temperature feedback"]
  SENSE --> FAULT["Open short thermal classifier"]
  FAULT --> DRV
  FAULT --> DEM["Dem event and telltale request"]
```

Traces: `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`, `REQ-BODY-EXT-035`; 90 ± 30/min, ≤1 s ON / ≤1.5 s extinction, ESS 4 ± 1 Hz >50 km/h and 7,000 lx normative [Ref 1, Ref 2].

---
