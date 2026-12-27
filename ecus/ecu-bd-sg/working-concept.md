# ECU-BD-SG Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SG` is a **logical ECU function** hosted in `ZCU-FL` controlling electrochromic interior/exterior mirror dimming and switchable privacy glass tint through LIN-connected high-voltage/current tint driver responders, with ambient and rearward glare sensing [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. Electrochromic coating is clear at zero applied voltage and darkens in proportion to applied voltage; changing tint requires a relatively large charge, so the driver must be a controlled capacitive-load amplifier with fast discharge to clear [Ref 4, Ref 5]. The function is QM but preserves driver visibility by **failing clear** rather than failing dark.

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-SG-DIAG` reconstructs last tint command, tint-curve calibration and variant coding from CRC-checked double-buffered NVM. Invalid NVM defaults to **clear / minimum tint** and disables automatic dimming *(assumption)*.
2. **Ambient and glare acquisition.** `SWC-SG-AMBIENT-IN` reads a forward ambient light sensor and rear-facing glare sensor over LIN, checks plausibility against `AmbientLux` from `ECU-BD-RLS`, and rejects stale frames using LIN checksum plus payload counter *(illustrative)* [Ref 4, Ref 5].
3. **Controlled tint ramp.** `SWC-SG-TINT-RAMP` maps glare differential to a target transmittance with hysteresis and a bounded voltage ramp, preventing overshoot, charge starvation, visible banding and electrochromic degradation over switching cycles [Ref 2, Ref 6]. Human-factors trade-off: deeper tint reduces discomfort glare but also reduces rearward visual performance, so ramp limits are calibrated with driver-visibility testing [Ref 6].
4. **Fail-clear behaviour.** On HV tint driver fault, insulation/leakage fault, ramp stall, LIN timeout, over-temperature or loss of `AmbientLux`, the output discharges to clear (0 V) so mirror reflectivity / glass transmittance returns to maximum; manual tint override remains available where fitted *(assumption)*.
5. **Coordination with roof and interior lighting.** Tint level is coordinated with `ECU-BD-SRF` (sunroof), `ECU-BD-SUNSH` (sunshade) and `ECU-BD-IL` (interior lamps) through `ZCU-FL` comfort policy; coordination requests never override the fail-clear path.
6. **Parked-current and shedding.** Sleep blocks target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with periodic ambient-sensing wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; cold-crank `ShedCommand` discharges tint to clear and suspends automatic adjustments *(assumption)*.
7. **Diagnostics and calibration.** UDS `0x10`/`0x3E`/`0x28`/`0x85`/`0x22`/`0x2E`/`0x19`/`0x14` over DoIP/CAN FD (where gateway present) and UDSonLIN `0x3C`/`0x3D` on the LIN cluster; `0x27` SecurityAccess or `0x29` Authentication gates tint-curve writes and `0x31` tint/ramp calibration [Ref 7, Ref 8].
8. **Interface and update lifecycle.** CAN FD / SOME/IP status and coordination messages use E2EXf and SecOC where safety-relevant or security-critical *(assumption)*; UN R156 01-series signed updates preserve fail-clear defaults and calibration checksums on rollback [Ref 9].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SG` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Not applicable.** `ECU-BD-SG` is QM; no fast safety actuator loop or ASIL allocation exists. Fail-clear protects visibility without a discrete safety island [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-FL` hosts the tint control partition and LIN commander toward mirror/privacy-glass tint responders and ambient/glare sensors [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; a persistent smart mirror edge module is permitted (G-02). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Cabin theming, privacy schedules and OTA campaign orchestration remain on `HPC-CENTRAL`; `ECU-BD-SG` executes authenticated tint requests with local fail-clear. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Tint policy may be mirrored on a peer ZCU; electrochromic high-current driver hardware cannot be host-swapped at runtime without duplicated stages (G-11) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy automatic-dimming mirror modules with local ambient/glare sensors may persist during phased migration; no new function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` control partition, LIN commander to mirror/glass tint drivers and ambient/glare sensors; persistent smart mirror edge ECU allowed (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM and SBC watchdog *(assumption)*; DAC and capacitive-load driver resolution are edge-responder properties. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2]. |
| **Networks** | LIN 2.2A / ISO 17987 commander at 19.2 kbit/s typical within 1–20 kbit/s, 1–8 data bytes with PID parity and enhanced checksum; UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum and per-node NAD [Ref 7, Ref 8]; CAN FD zone status and SOME/IP coordination via `ZCU-FL` gateway *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 10]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 10]; 12 V LV 124 limits do not transfer directly. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with periodic ambient-sensing wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 11]. Tint driver peak current is bounded by capacitive-load charge requirements *(illustrative)* [Ref 4, Ref 5]. |
| **Thermal / optical / EMC** | Driver derate at 105 °C and cut-back to clear at 125 °C *(illustrative)*; optical qualification per ISO 11983:2025 covers luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles and radiation durability [Ref 2]; GB/T 46023.1-2025 covers organic electrochromic glazing [Ref 3]. ISO 16750-2 excludes EMC [Ref 10]; CISPR 25, ISO 11452 and UN R10 apply separately. |
| **Safety / security** | QM *(catalogue baseline)*; ISO 15005:2017 dialogue-management principles apply where driver-facing manual tint controls are provided [Ref 12]; ISO 21448:2022 SOTIF analysis covers unintended darkening / glare trade-off *(assumption)* [Ref 13]; SecOC/E2E on coordination messages and `0x27`/`0x29` gate on tint calibration *(assumption)* [Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SG` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Auto-dimming interior mirror only; no privacy glass, no rear sunshade coordination | `SWC-SG-AMBIENT-IN` uses single rear glare sensor; privacy-glass tint channels disabled by configuration gate |
| `VAR-PSUV-001` (premium SUV) | Auto-dimming interior and exterior mirrors, switchable privacy glass, rear sunshade coordination | Full LIN NAD map, two-zone tint ramp and `0x31` tint-curve learn |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, auto-dimming exterior mirrors, simplified or absent privacy glass | 24 V LIN/tint-driver qualification and code E supply profile; comfort tint schedule disabled |

### 1.5 Diagram — logical and physical smart glass topology

```mermaid
flowchart TD
  RLS["ECU-BD-RLS AmbientLux"] -->|"LIN and CAN FD"| AMB["SWC-SG-AMBIENT-IN"]
  SENS["Forward ambient and rear glare sensors"] -->|"LIN 2.2A"| AMB
  HMI["HMI manual tint override and HPC theme"] -->|"SOME/IP via ZCU-FL"| RAMP["SWC-SG-TINT-RAMP"]
  AMB -->|"GlareDifferential and validity"| RAMP
  SRF["ECU-BD-SRF and ECU-BD-SUNSH roof state"] --> RAMP
  RAMP -->|"TintLevel and bounded ramp"| DRV["LIN tint driver responders"]
  DRV --> EC["Electrochromic mirrors and privacy glass"]
  DRV --> FB["Voltage current and die temperature feedback"]
  FB --> DIAG["SWC-SG-DIAG"]
  DIAG --> DEM["Dem and Dcm"]
  WDG["SBC independent watchdog"] --> DRV
  DEM --> TEST["Authorised tester via UDSonLIN 0x3C and 0x3D"]
```

Traces: `REQ-SG-FN-001`..`003`, `REQ-BD-IF-003`, `REQ-BD-DI-002`.

### 1.6 Diagram — electrochromic ramp power path and fail-clear discharge

```mermaid
flowchart LR
  subgraph SENS["Sensor acquisition"]
    FWD["Forward ambient sensor"] --> PL["Glare and ambient plausibility"]
    REAR["Rear-facing glare sensor"] --> PL
    RLS["AmbientLux from RLS"] --> PL
  end
  subgraph CTRL["Ramp control"]
    PL --> MAP["Glare to target transmittance"]
    MAP --> RAMP["Bounded voltage ramp with hysteresis"]
    RAMP --> DAC["DAC and capacitive-load amplifier"]
  end
  subgraph FAIL["Fail-clear path"]
    FAULT["Driver fault or LIN timeout or over-temp"] --> DIS["Fast discharge to 0 V clear"]
    WDG["SBC watchdog"] --> DIS
  end
  DAC --> EC["Electrochromic cell"]
  DIS --> EC
  EC --> FB["Charge current and cell voltage feedback"]
  FB --> RAMP
  FB --> FAULT
  FAULT --> DEM["Dem event and DTC"]
```

Traces: `REQ-SG-SF-001`..`003`, `REQ-SG-FN-003`, ISO 11983:2025 [Ref 2].

---
