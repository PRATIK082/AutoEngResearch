# D6 — Energy, Charging & Thermal Domain Architecture

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Related:** [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) · [soc-and-compute-platforms.md](../soc-and-compute-platforms.md) · [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) · [vehicle-flows-and-sequence-diagrams.md](../vehicle-flows-and-sequence-diagrams.md) · [module-application-catalogue.md](../module-application-catalogue.md) · [level-chain.md](../level-chain.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Network topologies](../../03b-networks/README.md) · [ECU packages](../../../ecus/README.md)

---

## 1. Domain charter and safety boundary

Domain D6 covers all 16 canonical entries in [ecu-master-catalogue.md](../ecu-master-catalogue.md) derived from `USER-09`, `USER-50..54`, one web-inventory item and ten derived additions. It owns three tightly coupled physical processes: **(a) high-voltage energy conversion and external charging**, **(b) low-voltage power distribution, power modes and quiescent-current control**, and **(c) thermal-loop arbitration across battery, cabin and power electronics**. Unlike D5, most D6 entries are hardware-dominant power converters whose safe state is an open contactor or a disabled gate driver, not merely a suppressed display.

Placement follows gates G1–G5 of [sdv-architecture-overview.md](../sdv-architecture-overview.md):

- **Gate G1 (hard real-time, ASIL-D *(illustrative)*, fast FTTI) → EDGE-LOCAL / SAFETY-ISLAND:** `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-WPT`, `ECU-EN-V2L`, `ECU-EN-BTHERM` and `ECU-EN-REGEN` retain dedicated control loops with locally measured current, voltage and isolation. Contactor opening and HVIL supervision cannot depend on Ethernet availability. `ECU-EN-REGEN` executes the torque-split fallback locally through `ECU-PT-VCU` and `ECU-CH-ESC` arbitration *(shared gate G4)*.
- **Gate G2 (regional I/O, local eFuse, local loop actuators) → ZCU:** `ECU-EN-CCM` on `ZCU-RR` owns charge-port sensing and locking actuator; `ECU-EN-IBS` on `ZCU-RR` owns the intelligent battery sensor; `ECU-EN-EFUSE` is instantiated in all four zones; `ECU-EN-HEAT`, `ECU-EN-COOLP`, `ECU-EN-CTHERM` and `ECU-EN-SOLAR` sit in `ZCU-FR`/`ZCU-FL`/`ZCU-RR` according to physical loop location.
- **Gate G3 (cross-zone optimisation, external protocol stack) → HPC-CENTRAL:** `ECU-EN-PWR` coordinates global power modes and load shedding; `ECU-EN-TSUP` arbitrates competing battery/cabin/powertrain thermal requests; `ECU-EN-ISO15118` terminates the in-vehicle EVCC ISO 15118 application layer (TLS 1.2 for -2, TLS 1.3 for -20) with certificate handling; the SECC resides in the off-board EVSE.
- **Gate G4 (independent safety supervisor):** HV contactor state and isolation monitoring are cross-checked by `ECU-PT-HV-JB` and `ECU-PT-BMS` (D1) with an independent supply; `ECU-SY-SAFE` can assert a hard-wired HV shutdown request.

Interfaces to other domains: `ECU-PT-BMS` and `ECU-PT-CMU` provide SOC, SOH, cell temperature and maximum charge/discharge current; `ECU-PT-VCU` and `ECU-CH-ESC` arbitrate `regen_torque_req` against stability limits; `ECU-BD-CLIM-Z` issues cabin setpoints to `ECU-EN-CTHERM` and `ECU-EN-TSUP`; `ECU-EN-EFUSE` publishes per-channel current and trip flags to `ECU-EN-PWR`; `ECU-SY-SEC` and `ECU-SY-PKI` govern ISO 15118 Plug & Charge certificates.

## 2. Per-ECU catalogue (all 16 D6 canonical IDs)

Safety, voltage, current and power figures are *(illustrative)* pending OEM HARA, HV architecture and thermal design. Variant applicability follows [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and is *(assumption)* content mapping.

| Canonical ID | Name | Input | Host / Runtime | Compute class *(illustrative)* | Primary stack | Safety *(illustrative)* | Placement / Gate | Core responsibility and principal signals | CEV | PSUV | CVAN |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `ECU-EN-OBC` | Onboard Charger ECU | USER-50 | EDGE-LOCAL | MCU + SiC power stage | CAN FD, ISO 15118-2/-20 | ASIL-D HV safety | EDGE / G1 | AC-to-DC rectification, PFC, pilot supervision; `cp_duty`, `ac_rms_i`, `hv_dc_v`, `obc_temp` | Yes | Yes | Optional *(assumption)* |
| `ECU-EN-DCDC` | DC-DC Converter ECU | USER-51 | EDGE-LOCAL | MCU + isolated power stage | CAN FD | ASIL-D | EDGE / G1 | HV-to-LV conversion and 12V bus regulation; `lv_bus_v`, `dcdc_i`, `dcdc_mode` | Yes | Yes | Yes |
| `ECU-EN-REGEN` | Regenerative Braking ECU | USER-52 | EDGE-LOCAL / `ECU-PT-VCU` | AURIX TC3x | CAN FD, E2E | ASIL-D | EDGE / G1+G4 | Regen torque limit and blend arbitration with friction brake; `regen_torque_req`, `brake_blend`, `soc_limit` | Yes | Yes | Yes |
| `ECU-EN-WPT` | Wireless Charging ECU | USER-53 | EDGE-LOCAL | MCU + resonant inverter | CAN FD, ISO 15118 | ASIL-B/D | EDGE / G1 | Alignment, resonant transfer, foreign-object and living-object detection; `wpt_align`, `fod_alarm`, `coil_temp` | No *(assumption)* | Optional *(assumption)* | No *(assumption)* |
| `ECU-EN-SOLAR` | Solar Panel Management ECU | USER-54 | `ZCU-FL` | MPPT MCU | LIN / CAN FD | QM | ZCU / G2 | Roof photovoltaic MPPT and trickle feed to 12V; `solar_v`, `solar_i`, `mppt_point` | Optional *(assumption)* | Optional *(assumption)* | Yes *(assumption)* |
| `ECU-EN-CCM` | Charging Control Module / Charge Port | WEB-A19 | `ZCU-RR` | S32K3 | CAN FD, ISO 15118, SecOC | ASIL-D | ZCU / G2 | Proximity/control pilot, port lock, temperature, drain and HVIL gate; `pp_state`, `cp_state`, `port_temp`, `lock_state` | Yes | Yes | Optional *(assumption)* |
| `ECU-EN-HEAT` | Heat Pump / Refrigerant Compressor ECU | DERIVED | `ZCU-FR` | S32K3 + inverter drive | CAN FD, LIN | ASIL-B | ZCU / G2 | Refrigerant compressor, multiple expansion valves, heat-pump mode; `comp_rpm`, `evap_temp`, `hp_mode` | Yes | Yes | Basic *(assumption)* |
| `ECU-EN-BTHERM` | Battery Thermal Loop ECU | DERIVED | EDGE-LOCAL | S32K3 | CAN FD | ASIL-D | EDGE / G1 | Battery coolant loop, cell temperature limits, thermal runaway mitigation; `cell_t_max`, `coolant_in_t`, `coolant_flow` | Yes | Yes | Yes |
| `ECU-EN-CTHERM` | Cabin Thermal / PTC Heater ECU | DERIVED | `ZCU-FL` | S32K3 + PTC driver | LIN, CAN FD | ASIL-B | ZCU / G2 | Cabin PTC auxiliary heating and coolant heater stage; `ptc_i`, `cabin_t`, `ptc_duty` | Yes | Yes | Yes |
| `ECU-EN-PWR` | Power Mode / Quiescent Current Manager vECU | DERIVED | `HPC-CENTRAL` | S32G / HPC partition | SOME/IP, CAN FD | ASIL-B | SHARED / G3+G4 | State machine `OFF`..`ACTIVE`, stay-alive timer, load shedding; `power_mode`, `wake_reason`, `shed_level` | Yes | Yes | Yes |
| `ECU-EN-V2L` | V2L / V2G Bidirectional Power ECU | DERIVED | EDGE-LOCAL | MCU + bidirectional inverter | CAN FD, ISO 15118-20 | ASIL-D | EDGE / G1 | Export power to load or grid, anti-islanding, reverse-power interlock; `export_kw`, `grid_sync`, `anti_island` | No *(assumption)* | Yes | Yes *(assumption)* |
| `ECU-EN-IBS` | 12V Battery / Intelligent Battery Sensor ECU | DERIVED | `ZCU-RR` | Sensor MCU | LIN, CAN FD | ASIL-B | ZCU / G2 | 12V SOC/SOH, current integration, startability and low-voltage prediction; `lv_soc`, `lv_i`, `lv_temp` | Yes | Yes | Yes |
| `ECU-EN-EFUSE` | Power Distribution / eFuse Controller | DERIVED | `ZCU-FL/FR/RL/RR` | S32K3 + smart power switches | CAN FD, local SPI | ASIL-B | ZCU / G2 | Per-channel load switching, current limit and trip reporting; `efuse_i`, `trip_flag`, `ch_state` | Yes | Yes | Yes |
| `ECU-EN-COOLP` | Coolant Pump / Valve Actuator ECU | DERIVED | `ZCU-FR / ZCU-RR` | S32K3 | LIN / PWM | ASIL-B | ZCU / G2 | Pump speed, three-way valve position, flow estimation; `pump_rpm`, `valve_pos`, `coolant_flow` | Yes | Yes | Yes |
| `ECU-EN-ISO15118` | EVCC / ISO 15118 Comms vECU (in-vehicle) | DERIVED | `HPC-CENTRAL` | HPC partition | TLS 1.2 (-2) / TLS 1.3 (-20), SOME/IP | ASIL-B | HPC / G3 | EXI message handling, Plug & Charge, certificate and billing session; `evcc_state`, `pnc_cert`, `session_id` | Yes | Yes | Optional *(assumption)* |
| `ECU-EN-TSUP` | Thermal Supervisor / Loop Arbitration vECU | DERIVED | `HPC-CENTRAL` | HPC partition | SOME/IP, CAN FD | ASIL-B | HPC / G3 | Conflict resolution between battery, cabin and inverter thermal demands; `heat_req`, `cool_req`, `loop_priority` | Yes | Yes | Yes |

**Coverage check:** 16/16 D6 canonical IDs accounted for; `ECU-EN-EFUSE` is instantiated per zone (four physical instances of one canonical entry) and `ECU-EN-COOLP` spans `ZCU-FR`/`ZCU-RR` by loop location.

## 3. Domain architecture — HV conversion, LV distribution and thermal loops

```mermaid
flowchart LR
  subgraph GRID["External energy interface"]
    EVSE["Charging station or wireless pad"]
    SOLAR["Roof solar array"]
    LOAD["V2L or V2G load"]
  end
  subgraph PORT["Rear rim - ZCU-RR"]
    CCM["ECU-EN-CCM charge port"]
    IBS["ECU-EN-IBS 12V sensor"]
    EFUSE_RR["ECU-EN-EFUSE rear"]
  end
  subgraph EDGE["Deterministic HV and safety edge"]
    OBC["ECU-EN-OBC"]
    WPT["ECU-EN-WPT"]
    V2L["ECU-EN-V2L"]
    DCDC["ECU-EN-DCDC"]
    BTH["ECU-EN-BTHERM"]
    REGEN["ECU-EN-REGEN"]
    BMS["ECU-PT-BMS and ECU-PT-HV-JB"]
  end
  subgraph CENTRAL["Orchestration - HPC-CENTRAL"]
    ISO["ECU-EN-ISO15118"]
    TSUP["ECU-EN-TSUP"]
    PWR["ECU-EN-PWR"]
    SEC["ECU-SY-SEC and ECU-SY-PKI"]
  end
  subgraph LOOPS["Zone thermal actuators"]
    HEAT["ECU-EN-HEAT ZCU-FR"]
    COOLP["ECU-EN-COOLP ZCU-FR and ZCU-RR"]
    CTH["ECU-EN-CTHERM ZCU-FL"]
    SOL["ECU-EN-SOLAR ZCU-FL"]
    EFUSE_FL["ECU-EN-EFUSE front"]
  end
  EVSE -- "IEC 62196 CP PP and power" --> CCM
  CCM -- "HVIL gate and CAN FD" --> BMS
  EVSE -- "AC or DC power" --> OBC
  EVSE -- "resonant coupling" --> WPT
  OBC -- "HV DC link" --> BMS
  V2L -- "bidirectional HV DC link" --> BMS
  BMS -- "HV DC link" --> DCDC
  DCDC -- "12V bus" --> IBS
  IBS -- "LIN and CAN FD" --> PWR
  PWR -- "shed commands" --> EFUSE_FL
  PWR -- "shed commands" --> EFUSE_RR
  CCM -- "ISO 15118 EXI" --> ISO
  ISO -- "TLS 1.3" --> SEC
  BTH -- "cell temperature limits" --> TSUP
  TSUP -- "loop priority over SOME/IP" --> HEAT
  TSUP --> COOLP
  TSUP --> CTH
  BMS -- "SOC and regen ceiling" --> REGEN
  SOL -- "MPPT feed" --> EFUSE_FL
```

HV energy path is deliberately short and deterministic: the charge-port pilot (`ECU-EN-CCM`) gates the HV junction box (`ECU-PT-HV-JB`), and the battery master (`ECU-PT-BMS`) authorises contactor closure only after isolation, HVIL and cell-limit checks. `ECU-EN-ISO15118` handles the high-level charging contract but **cannot** close a contactor directly; its commands are interpreted by `ECU-EN-CCM` and `ECU-EN-OBC` with local safety enforcement. LV distribution is zonal: eFuse channels in each `ZCU-*` switch comfort and actuator loads, while the safety island and brake/steering supply are on an unswitched or independently protected rail *(assumption)*.

## 4. Control and logic flowchart — HVIL, charging authorisation and thermal arbitration

```mermaid
flowchart TD
  START["Charge port or drive cycle event"] --> PP["Check proximity pilot and port lock"]
  PP -- "Invalid" --> NOCHG["Inhibit HV charge and report DFC"]
  PP -- "Valid" --> CP["Check control pilot duty and EVSE state"]
  CP -- "Invalid" --> NOCHG
  CP -- "Valid" --> HVIL["Verify HVIL loop and isolation resistance"]
  HVIL -- "Failed" --> OPEN["Open contactors and assert safe HV off"]
  HVIL -- "OK" --> ISO["Run ISO 15118 handshake and certificate check"]
  ISO -- "Auth rejected" --> QUAR["Quarantine session and log security event"]
  ISO -- "OK" --> BMS["Request BMS cell and temperature limits"]
  BMS --> THERM["Any cell or inverter temperature above limit"]
  THERM -- "Yes" --> DERATE["TSUP derates charge power and starts cooling"]
  DERATE --> COOL["Command coolant pump valves and heat pump"]
  THERM -- "No" --> PWRCHG["Accept power setpoint within limits"]
  COOL --> MON["Monitor current voltage and isolation continuously"]
  PWRCHG --> MON
  MON -- "Limit breached" --> OPEN
  MON -- "Normal end" --> STOP["Orderly stop and unlock after current zero"]
  QUAR --> OPEN
  OPEN --> NOCHG
```

The gate chain implements a defence-in-depth rule: no single software message can enable HV power. `pp_state`, `cp_state`, `hvil_state`, `isolation_resistance` *(illustrative threshold)*, `cell_t_max`, `bms_charge_limit` and `evse_current_limit` are all required in agreement before `ECU-EN-OBC` enables its power stage. During thermal derating, `ECU-EN-TSUP` resolves priorities *(assumption)*: battery protection > HV power-electronics protection > cabin comfort > solar trickle feed; battery heating is requested ahead of cabin heating when `cell_t_min` is below the fast-charge preconditioning window *(illustrative)*.

## 5. Interaction sequence — Plug & Charge DC session with battery preconditioning

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant CCM as ECU-EN-CCM ZCU-RR
  participant ISO as ECU-EN-ISO15118 HPC-CENTRAL
  participant SEC as ECU-SY-PKI and ECU-SY-SEC
  participant BMS as ECU-PT-BMS and ECU-PT-HV-JB
  participant TSUP as ECU-EN-TSUP
  participant COOL as ECU-EN-COOLP and ECU-EN-BTHERM
  participant OBC as ECU-EN-OBC or external DC EVSE
  DRV->>CCM: Plug connector and lock port
  CCM->>BMS: PP valid and HVIL gate request
  BMS->>BMS: Check isolation and contactor readiness
  CCM->>ISO: Forward EVSE discovery and EXI messages
  ISO->>SEC: Verify EV certificate and TLS 1.3 session
  SEC-->>ISO: Certificate valid and session authorised
  ISO->>BMS: Request target voltage current from charge schedule
  BMS-->>TSUP: Report cell temperature and derate ceiling
  TSUP->>COOL: Start battery pump valves and heat pump preconditioning
  BMS->>OBC: Authorise contactor closure and power transfer
  loop Charge regulation
    OBC->>BMS: Report HV DC voltage current and temperature
    BMS->>TSUP: Update charge ceiling
    TSUP->>COOL: Adjust flow and compressor demand
  end
  BMS->>OBC: Charge target reached, ramp current to zero
  OBC->>CCM: Current zero confirmed
  CCM->>DRV: Unlock port and report session complete
```

If isolation drops or HVIL opens at any point, `ECU-PT-BMS` opens contactors on the local safety path without waiting for `HPC-CENTRAL`, and `ECU-SY-EDR` records the pre-fault HV measurements *(assumption)*.

## 6. Energy and power-mode state machine

```mermaid
stateDiagram-v2
  [*] --> HV_OFF
  HV_OFF --> PORT_DETECT: PP valid and wake
  PORT_DETECT --> HANDSHAKE: CP valid and HVIL OK
  HANDSHAKE --> PRECHARGE: ISO 15118 authorised and BMS ready
  HANDSHAKE --> FAULT_SAFE: Auth rejected or HVIL lost
  PRECHARGE --> CHARGING: HV DC link within window and contactors closed
  PRECHARGE --> FAULT_SAFE: Isolation or precharge timeout
  CHARGING --> THERMAL_DERATE: Cell or inverter temperature limit
  THERMAL_DERATE --> CHARGING: Temperature recovered
  CHARGING --> EXPORT: V2L or V2G authorised and anti-islanding OK
  EXPORT --> CHARGING: Export request withdrawn
  CHARGING --> SESSION_END: SOC target or EVSE stop
  SESSION_END --> HV_OFF: Current zero and port unlocked
  HV_OFF --> DRIVE_READY: IG_ON and DCDC 12V stable
  DRIVE_READY --> REGEN_ACTIVE: Brake pedal and decel demand with SOC headroom
  REGEN_ACTIVE --> DRIVE_READY: Decel ended or friction blend limit
  DRIVE_READY --> PARK_QUIESCENT: IG_OFF and stay-alive timer
  PARK_QUIESCENT --> HV_OFF: Quiescent timer or low 12V
  FAULT_SAFE --> HV_OFF: Fault cleared and service tool reset
```

`FAULT_SAFE` is an absorbing safe state until a diagnostic reset with authenticated UDS session; HV contactors remain open and `ECU-EN-DCDC` keeps the 12V bus alive where supply permits *(assumption)*. Transition from `CHARGING` to `EXPORT` is forbidden unless `ECU-EN-V2L` confirms grid synchronisation and anti-islanding protection *(illustrative interlock)*.

## 7. Component and BOM inventory

Ratings and quantities are *(illustrative)* architecture-level selections, not a production BOM.

| Subsystem | Representative components | Topology *(illustrative)* | Host | Notes |
|---|---|---|---|---|
| AC/DC onboard charger | SiC PFC and full-bridge stage, HV filter, pilot sense, gate driver | 1 unit, liquid-cooled | `EDGE-LOCAL` | `ECU-EN-OBC`, isolated HV/LV barrier |
| DC-DC converter | Isolated HV-to-LV stage, synchronous rectification, 12V bus filter | 1 unit | `EDGE-LOCAL` | `ECU-EN-DCDC`, continuous 12V regulation |
| HV junction and contactors | Main plus precharge contactors, current sensor, HVIL loop, isolation monitor | 1 assembly | `EDGE-LOCAL` | Shared with `ECU-PT-HV-JB` and `ECU-PT-BMS` (D1) |
| Charge port | IEC 62196 inlet, PP/CP resistors, lock actuator, port thermistor, drain sense | 1 port | `ZCU-RR` | `ECU-EN-CCM` |
| Wireless charging | Ground pad alignment coils, resonant inverter, FOD and LOD sensors | Optional | `EDGE-LOCAL` | `ECU-EN-WPT` |
| Bidirectional export | Bidirectional inverter, AC relay, grid-sync sense, RCD/anti-islanding | Optional | `EDGE-LOCAL` | `ECU-EN-V2L` |
| Battery thermal | Coolant pump, multi-way valve, chiller interface, battery plate loop | 1 to 2 loops | `EDGE-LOCAL` + `ZCU-FR`/`ZCU-RR` | `ECU-EN-BTHERM`, `ECU-EN-COOLP` |
| Cabin thermal | Heat-pump compressor, expansion valves, PTC heater, cabin blower interface | 1 refrigerant loop + PTC | `ZCU-FR` + `ZCU-FL` | `ECU-EN-HEAT`, `ECU-EN-CTHERM` |
| LV power distribution | Smart power switches with current sense, eFuse channels, KL30/KL15 rails | 4 zone units + critical rail | `ZCU-FL/FR/RL/RR` | `ECU-EN-EFUSE` |
| LV sensing | Shunt or Hall sensor, 12V battery temperature, coulomb counter | 1 IBS | `ZCU-RR` | `ECU-EN-IBS` |
| Solar roof | PV cells, MPPT DC-DC, reverse-blocking diode | Optional | `ZCU-FL` | `ECU-EN-SOLAR` |
| Regen torque arbitration edge | AURIX TC3x control board, dual-range current sense, E2E CAN FD transceiver | 1 unit | `EDGE-LOCAL` / `ECU-PT-VCU` | `ECU-EN-REGEN`; shared compute with `ECU-PT-VCU`, no separate converter hardware |
| Supervisory vECU compute | HPC ASIL-B partition resources on `HPC-CENTRAL`, SOME/IP and CAN FD gateway channels | 3 virtual functions, no separate PCB | `HPC-CENTRAL` | `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-ISO15118`; BOM is shared HPC SoC and HSM key slots *(illustrative)* |

## 8. Protocol and stack matrix

| Interface | Protocol / standard | Endpoints | Protection | Typical cycle or latency *(illustrative)* |
|---|---|---|---|---|
| Charging application | ISO 15118-2 / -20 EXI over PLC or Ethernet, TLS 1.3, Plug & Charge | `ECU-EN-ISO15118` ↔ EVSE ↔ `ECU-EN-CCM` | Mutual X.509, certificate pinning, replay counter | Handshake seconds *(assumption)* |
| Charge port and pilot | IEC 61851 control pilot PWM, IEC 62196 proximity pilot, HVIL discrete | `ECU-EN-CCM` ↔ `ECU-PT-HV-JB`, EVSE | Hardware plausibility and dual-sense | < 20 ms hardwired trip *(illustrative)* |
| HV control | CAN FD with E2E profile, direct safety line to contactor driver | `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-V2L` | CRC, counter, timeout, independent supply | 10–50 ms control cycle *(illustrative)* |
| Regen arbitration | CAN FD E2E, torque arbiter in `ECU-PT-VCU` | `ECU-EN-REGEN`, `ECU-CH-ESC`, `ECU-PT-MCU` | Dual torque channel, plausibility check | < 20 ms torque update *(illustrative)* |
| Thermal control | CAN FD and LIN to pumps, valves, PTC, compressor inverter; SOME/IP to HPC | `ECU-EN-TSUP`, `ECU-EN-BTHERM`, `ECU-EN-HEAT`, `ECU-EN-COOLP` | Signal timeout, range check, stuck-valve detection | 50–200 ms loop update *(illustrative)* |
| LV distribution | CAN FD to `ECU-EN-EFUSE`, local SPI to smart switches, LIN to `ECU-EN-IBS` | `ZCU-*`, `ECU-EN-PWR` | SecOC on shed commands, per-channel CRC | 20–100 ms shed reaction *(illustrative)* |
| Cabin thermal and solar feed | LIN and PWM to `ECU-EN-CTHERM` PTC stages and `ECU-EN-SOLAR` MPPT controller; CAN FD status to `ECU-EN-PWR` | `ZCU-FL`, `ECU-EN-TSUP` | Signal timeout, PTC independent thermal cut-out, reverse-blocking | 100–500 ms setpoint update *(illustrative)* |
| Wireless charging | CAN FD alignment and FOD/LOD status, ISO 15118 session binding | `ECU-EN-WPT`, `ECU-EN-CCM`, `ECU-PT-BMS` | E2E CRC and counter, hardwired FOD inhibit | < 50 ms FOD trip *(illustrative)* |
| Diagnostics | UDS ISO 14229 over DoIP ISO 13400 and CAN FD gateway | `ECU-NW-DIAG`, `ECU-SY-DCM` | 0x29 Authentication, signed routines | Diagnostic session < 2 s *(illustrative)* |

## 9. Operating modes and trigger conditions

| Mode | Active D6 entries | Entry condition | Exit condition / constraint |
|---|---|---|---|
| `HV_OFF` | `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-CTHERM`, `ECU-EN-SOLAR` | Contactors open, HV DC link discharged *(illustrative voltage window)*; PTC inhibited and solar trickle active on LV bus | PP/CP valid or `IG_ON` |
| `PORT_DETECT` | `ECU-EN-CCM`, `ECU-EN-ISO15118`, `ECU-EN-WPT` | Proximity pilot valid or wireless pad alignment detected | CP invalid or FOD/LOD active → return to `HV_OFF` |
| `HANDSHAKE` | `ECU-EN-ISO15118`, `ECU-SY-PKI` | Control pilot and HVIL OK | Certificate failure → `FAULT_SAFE` |
| `PRECHARGE` / `CHARGING` | `ECU-EN-OBC` or DC EVSE, `ECU-EN-WPT`, `ECU-EN-BTHERM`, `ECU-EN-COOLP` | BMS limit accepted, precharge complete | Any isolation or thermal breach → `FAULT_SAFE` |
| `THERMAL_DERATE` | `ECU-EN-TSUP`, `ECU-EN-HEAT`, `ECU-EN-COOLP`, `ECU-EN-CTHERM` | Cell or inverter temperature limit reached | Return to `CHARGING` when recovered |
| `EXPORT` | `ECU-EN-V2L`, `ECU-EN-DCDC` | Authorised load or grid, anti-islanding OK | Grid or load protection trip → `FAULT_SAFE` |
| `DRIVE_READY` / `REGEN_ACTIVE` | `ECU-EN-DCDC`, `ECU-EN-REGEN`, `ECU-EN-TSUP`, `ECU-EN-SOLAR` | IG_ON, 12V stable, SOC headroom and brake stability OK | Regen blended out on ABS/ESC intervention |
| `PARK_QUIESCENT` | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-CCM`, `ECU-EN-SOLAR` | IG_OFF and drive cycle complete | Quiescent timer or `lv_soc` threshold → load shed then sleep |
| `FAULT_SAFE` | `ECU-PT-HV-JB`, `ECU-EN-TSUP`, `ECU-SY-DEM` | HVIL, isolation, thermal or auth fault | Authenticated service reset after root cause cleared |

## 10. Power and thermal budgets *(illustrative)*

| Entry / host | Active power *(illustrative)* | Quiescent *(illustrative)* | Thermal / cooling *(illustrative)* | Power domain and eFuse |
|---|---|---|---|---|
| `ECU-EN-OBC` | 3.7–11 kW transfer, 20–40 W control electronics *(illustrative)* | < 0.1 W *(assumption)* | Liquid cold plate, derate at coolant 65 degC *(illustrative)* | PWR-HV-AUX, LV control on PWR-LV-ZONE-RR |
| `ECU-EN-DCDC` | Up to 3 kW 12V output, 15–35 W losses *(illustrative)* | < 0.1 W *(assumption)* | Liquid or chassis conduction | PWR-HV-AUX to PWR-LV-CRITICAL |
| `ECU-EN-CCM` + `ECU-EN-IBS` | 2–8 W *(illustrative)* | < 0.03 W *(assumption)* | Natural convection | PWR-LV-ZONE-RR stay-alive eFuse |
| `ECU-EN-EFUSE` per zone | 1–5 W control *(illustrative)* | < 0.02 W per zone *(assumption)* | Natural convection, channel thermal trip *(illustrative)* | PWR-LV-ZONE-FL/FR/RL/RR |
| `ECU-EN-HEAT` + `ECU-EN-COOLP` | 30–150 W actuator and inverter control *(illustrative)* | < 0.05 W *(assumption)* | Natural convection and coolant | PWR-LV-ZONE-FR / PWR-LV-ZONE-RR |
| `ECU-EN-CTHERM` PTC | Up to 5 kW thermal load *(illustrative)* | < 0.05 W *(assumption)* | Coolant or air heater, thermal cut-out *(illustrative)* | PWR-HV-AUX (HV PTC) + PWR-LV-ZONE-FL control |
| `ECU-EN-WPT` + `ECU-EN-V2L` | Up to 11 kW transfer, 20–45 W control electronics *(illustrative)* | < 0.1 W *(assumption)* | Liquid cold plate on inverter, derate on coil or inverter overtemperature *(illustrative)* | PWR-HV-AUX, LV control on PWR-LV-ZONE-FL / EDGE-LOCAL |
| `ECU-EN-SOLAR` MPPT | Up to 300 W roof feed *(illustrative)* | < 0.02 W *(assumption)* | Natural convection, PV panel derate | PWR-LV-ZONE-FL to 12V bus |
| `ECU-EN-PWR` + `ECU-EN-TSUP` + `ECU-EN-ISO15118` | 10–30 W combined HPC partition *(illustrative)* | < 0.5 W sleep *(assumption)* | HPC common cooling | PWR-LV-HPC |
| `ECU-EN-BTHERM` + `ECU-EN-REGEN` | 5–15 W *(illustrative)* | < 0.05 W *(assumption)* | Natural convection | PWR-LV-CRITICAL |

Load-shedding order on low `lv_soc` *(assumption)*: solar trickle prioritised → PTC and comfort reduced → eFuse comfort channels off → climate reduced → unswitched critical rail retained for braking, steering, HV contactor supervision and eCall. Full power-domain and eFuse map is in [zonal-allocation-matrix.md](../zonal-allocation-matrix.md).

## 11. Safety and security mechanisms

**Safety (ISO 26262:2018 and ISO 6469, illustrative ASIL allocation):** Safety Goal `SG-D6-001` — "HV energy transfer shall be inhibited within FTTI when isolation, HVIL, charge-port or thermal limits are violated" *(illustrative ASIL-D)*. TSRs: redundant HVIL sensing with independent supply; isolation-resistance measurement before and during charge; contactor welded-contact detection; precharge monitoring; dual-range current and voltage sampling cross-check; thermal cut-off independent of software; E2E protection on `regen_torque_req` and BMS charge limits; hardware watchdog and lockstep core on edge converters. Safe state is `FAULT_SAFE` with contactors open and power stage disabled, plus an audible/visual warning via `ECU-IF-IC` and `ECU-IF-AUD` (D5). `ECU-EN-PWR` ASIL-B *(illustrative)* ensures power-mode transitions never remove the safety-island supply before drive state is confirmed; wake and sleep transitions are supervised by `ECU-SY-SAFE`.

**Security (ISO/SAE 21434, UNECE R155/R156):** TARA assets include Plug & Charge private keys, billing identity, charge-session integrity, V2G dispatch authority and 12V load-shedding commands. Controls: X.509 certificate chain and secure-element key storage via `ECU-SY-PKI` and `ECU-SY-HSM`; TLS 1.3 with mutual authentication and freshness for ISO 15118; SecOC on CAN FD shed and export-authorisation frames; MACsec on HPC-to-zone backbone; allowlist of EVSE messages enforced by `ECU-NW-FW` and `ECU-SY-SEC`; no internet-routable path from `ECU-EN-ISO15118` to HV control bypassing `ECU-EN-CCM` and `ECU-PT-BMS`; 0x29 Authentication before any `0x2E` or `0x31` HV calibration or export-enable routine; security-event upload to `ECU-SY-SOC`.

## 12. Diagnostics (UDS / DTC) and vehicle health

| UDS service | D6 usage | Representative DTC / DFC *(illustrative)* | Safe reaction |
|---|---|---|---|
| `0x10` / `0x28` | Extended diagnostic session, disable non-safety communication during HV work | — | Safety frames never disabled |
| `0x14` / `0x19` | Clear and read HV/thermal fault memory with snapshot of HV voltage, current and temperature | `P0AA6` HV isolation fault; `P0AFA` HV battery voltage abnormal; `U0110` lost communication with drive control; `B1281` charge port lock fault; `B1395` HVIL open; `P0A80` battery cell imbalance; `P0CE9` DCDC output abnormal; `U0293` lost communication with BMS; `U2101` energy/charging OTA update failed *(illustrative OEM DTC)* | Open contactors or derate power |
| `0x22` | Read `F190` VIN, HV isolation Resistance, `lv_soc`, coolant flow, eFuse channel state | — | Read-only |
| `0x29` | Authentication before HV enable or export routines | Failed authentication counter | Lock out after limit *(illustrative)* |
| `0x2E` | Variant coding of charger rating, eFuse trip class, thermal map | — | Dual-bank storage with CRC |
| `0x31` | Charge-port lock test, isolation test, eFuse trip test, PTC self-test, anti-islanding verification | Aborted routine on HV live or drive active | Abort and latch DFC if aborted repeatedly |
| `0x85` | Suppress non-safety DTCs in production | — | Isolation and HVIL DTCs never suppressed |

`ECU-SY-DEM` stores DFCs with occurrence and ageing counters; `ECU-SY-EDR` captures HV contactor, isolation, current and thermal signals around a safety-relevant event *(assumption)*, and `ECU-SY-VHM` trends 12V `lv_soc`, eFuse trips and cooling-loop performance for fleet health.

## 13. Failure modes and safe state

| Failure mode | Detection mechanism | Safe state | System impact |
|---|---|---|---|
| HVIL open or connector unlocked | Dual HVIL sense and `lock_state` feedback | Open contactors, inhibit charge and drive, report `B1395` | Vehicle cannot enter READY or charge |
| Isolation resistance below threshold *(illustrative)* | Isolation monitor in `ECU-PT-BMS` / `ECU-PT-HV-JB` | `FAULT_SAFE`, contactors open, discharge HV link | Charge aborted, HV warning tell-tale |
| Contactor welded or stuck | Post-command contact state and HV DC-link residual voltage | Inhibit subsequent drive/charge, service DTC | No re-energisation until repaired |
| Thermal runaway precursor in cell module | `cell_t_max` and rise-rate check in `ECU-EN-BTHERM` | Maximum coolant flow, charge/discharge derate, occupant warning | Reduced power, possible safe stop via `ECU-SY-SAFE` |
| Coolant pump stall or valve stuck | `pump_rpm` vs `coolant_flow` plausibility | Derate OBC, DCDC and regen; request limp thermal mode | Power limited, thermal warning |
| `ECU-EN-DCDC` loss | `lv_bus_v` drop and `ECU-EN-IBS` trend | Critical rail retained by 12V battery, non-critical eFuse channels shed | Load shedding, low-voltage warning |
| eFuse channel short or overcurrent | Per-channel current sense and thermal model | Trip affected channel only, isolate fault, report DFC | Local function loss, safety rails unaffected |
| Regen unavailable or torque implausible | E2E check and dual torque plausibility with `ECU-CH-ESC` | Friction brake blend takes over via `ECU-CH-ESC` / `ECU-CH-BBW` | Reduced energy recovery, braking preserved |
| ISO 15118 certificate invalid or session tampered | TLS/mutual-auth failure and `ECU-SY-SEC` IDS rule | Reject session, quarantine EVSE identity, no HV enable | Charging denied, security event logged |
| V2L anti-islanding or grid-sync loss | `grid_sync`, frequency and voltage window *(illustrative)* | Open export relay, `FAULT_SAFE` for export | Export stopped, vehicle HV preserved |
| OTA image or boot verification failure on OBC / DCDC / CCM | `ECU-SY-BOOT` boot counter and HSM signature check coordinated with [APP-07-02](../modules/07-ota-and-software-lifecycle.md) | Restore previous verified slot; hold HV contactors open and charger power stage disabled until boot confirmation; latch `U2101` *(illustrative)* | Charging blocked, drive preserved on prior firmware or limp thermal mode |
| Low-voltage recovery after 12V battery disconnect or deep crank dip | `ECU-EN-IBS` `lv_soc`, `ECU-EN-DCDC` output and `ECU-EN-EFUSE` trip flags | `ECU-EN-PWR` sheds comfort channels in stages while retaining `PWR-LV-CRITICAL`; defer OTA and EVSE session; re-run HVIL and ISO 15118 freshness resync before charging | Non-critical loads off, HV shutdown and emergency path preserved |

## 14. Use-case coverage

| Use case | Primary D6 IDs | Supporting IDs | Observable outcome |
|---|---|---|---|
| AC home charging with scheduled departure | `ECU-EN-OBC`, `ECU-EN-CCM`, `ECU-EN-ISO15118` | `ECU-PT-BMS`, `ECU-EN-TSUP` | Authorised AC transfer within BMS and EVSE limits |
| DC fast charge with battery preconditioning | `ECU-EN-CCM`, `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP` | `ECU-PT-BMS`, `ECU-EN-ISO15118` | Battery warmed and cooled to target window *(illustrative)* |
| Plug & Charge authentication and billing | `ECU-EN-ISO15118` | `ECU-SY-PKI`, `ECU-SY-HSM`, `ECU-IF-TEL` | Mutual certificate auth without driver app interaction |
| Wireless charging alignment and FOD | `ECU-EN-WPT` | `ECU-PT-BMS`, `ECU-EN-CCM` | Coil alignment and foreign-object detection before transfer |
| V2L power export to external equipment | `ECU-EN-V2L`, `ECU-EN-DCDC` | `ECU-PT-BMS`, `ECU-EN-PWR` | Bidirectional inverter supplies load within SOC floor *(illustrative)* |
| V2G grid service with anti-islanding | `ECU-EN-V2L`, `ECU-EN-ISO15118` | `ECU-SY-SEC`, `ECU-PT-BMS` | Signed dispatch, grid sync, islanding trip |
| Regenerative braking and friction blend | `ECU-EN-REGEN` | `ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-PT-MCU` | Torque request within SOC, temperature and stability limits |
| Parked quiescent drain and load shedding | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | `ECU-SY-SAFE`, `ZCU-*` | Staged channel shutdown, critical rail preserved |
| Cabin and battery thermal conflict | `ECU-EN-TSUP`, `ECU-EN-HEAT`, `ECU-EN-CTHERM`, `ECU-EN-COOLP` | `ECU-BD-CLIM-Z`, `ECU-EN-BTHERM` | Priority arbitration with transparent driver notification |
| Solar roof trickle support | `ECU-EN-SOLAR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | `ECU-EN-PWR` | MPPT feed into 12V bus without overcharge |

### 14.1 Cross-domain and cross-module interface handoffs

| Handoff | Interface contract | Requesting / serving applications | Failure or inhibit behaviour |
|---|---|---|---|
| OTA staging, A/B slot switch and rollback | `APP-07-01` preconditions require `PARK`, IG_OFF, HV contactors open, `ECU-PT-BMS` SOC >= 30 % *(illustrative)*, `ECU-EN-IBS` 12 V >= 12.4 V *(illustrative)* and no `ECU-EN-TSUP` thermal derate; `APP-07-02` flashes G1 edge converters through the ZCU proxy with `ECU-SY-SAFE` veto; `APP-07-04` verifies version hashes before returning to charging readiness | [APP-07-01](../modules/07-ota-and-software-lifecycle.md), [APP-07-02](../modules/07-ota-and-software-lifecycle.md), [APP-07-04](../modules/07-ota-and-software-lifecycle.md) | On boot-confirm failure, `ECU-SY-BOOT` restores the prior slot while `ECU-PT-BMS` and `ECU-PT-HV-JB` keep contactors open; `U2101` *(illustrative)* latched for workshop |
| Diagnostics routing, DTC and freeze-frame | `ECU-NW-DIAG` routes DoIP ISO 13400 to `ECU-SY-DCM` on `HPC-CENTRAL` and `ZCU-RR`; `ECU-SY-DEM` aggregates `P0AA6`, `B1395`, `B1281` and `U2101` with HV voltage, isolation and temperature snapshots; `ECU-SY-EDR` captures pre-fault HV measurements for [APP-08-04](../modules/08-diagnostics-and-vehicle-health.md) | [APP-08-01](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-02](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-04](../modules/08-diagnostics-and-vehicle-health.md) | `0x85` never suppresses isolation or HVIL events; any HV-enable routine requires authenticated `0x29` / `0x27` and parked state |
| Security isolation, Plug & Charge trust and key rotation | `ECU-SY-PKI` and `ECU-SY-HSM` provision ISO 15118 X.509 chain and CRL; `ECU-NW-FW` and `ECU-SY-SEC` quarantine invalid EVSE identities; `APP-09-03` keeps `ECU-EN-ISO15118` in an isolated HPC partition with no direct path to HV contactor drivers | [APP-09-01](../modules/09-security-isolation-and-trust.md), [APP-09-02](../modules/09-security-isolation-and-trust.md), [APP-09-04](../modules/09-security-isolation-and-trust.md) | TLS or certificate failure rejects session; key rotation is inhibited mid-charge unless `ECU-SY-SAFE` confirms a safe handover |
| Energy and thermal arbitration with propulsion | `ECU-EN-TSUP` resolves battery > HV power electronics > cabin > solar priority and provides derate ceilings to `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-V2L` and `ECU-EN-REGEN`; `ECU-PT-VCU` and `ECU-CH-ESC` arbitrate regen torque against friction blend; `ECU-EN-PWR` drives `ECU-EN-EFUSE` shed levels on low `lv_soc` | [APP-02-02](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-03](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-04](../modules/02-power-modes-and-energy-orchestration.md), [APP-08-03](../modules/08-diagnostics-and-vehicle-health.md) | Thermal or LV breach forces `FAULT_SAFE`, regen blend-out to friction brakes, and staged load shedding with `PWR-LV-CRITICAL` retained |
| Zone failover and low-voltage recovery | R1 zone failover mirrors `ZCU-RR` charge-port and IBS state in the paired zone; R2 eFuse trip sheds only the affected channel; R7 opens HV contactors on isolation or HVIL loss | [APP-08-02](../modules/08-diagnostics-and-vehicle-health.md), [APP-09-04](../modules/09-security-isolation-and-trust.md) | Charging and export inhibited on zone or ISO 15118 loss; 12V critical rail and HV shutdown path always retained |

## 15. Open calibration items

1. Vehicle-specific HARA for `ECU-EN-OBC`, `ECU-EN-DCDC`, `ECU-EN-BTHERM`, `ECU-EN-V2L` and `ECU-EN-REGEN`, including FTTI for HVIL and isolation trips *(illustrative today)*.
2. HV architecture parameters: nominal DC-link voltage, precharge time, isolation-resistance thresholds and discharge window *(illustrative)*.
3. Thermal map for battery, inverter and cabin loops: coolant flow, pump curves, valve states and derate curves per ambient condition.
4. eFuse channel list, trip classes, inrush handling and selective coordination with 12V battery and `ECU-EN-DCDC`.
5. Vehicle-level quiescent-current target and allocation across `ZCU-*` eFuse channels and `PARK` sleep states.
6. ISO 15118-20 feature scope (Plug & Charge, V2G, scheduled charging), certificate provisioning with `ECU-SY-PKI` and market-specific back-end integration.
7. Variant content decisions for WPT, solar roof, V2L and OBC power class across `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` *(assumption today)*.
8. Regen-to-friction-blend interface and ABS/ESC override arbitration with `ECU-CH-ESC` and `ECU-CH-BBW`.
9. Diagnostic routine safety interlocks for HV work, high-voltage lockout/tagout procedure and service-tool authentication.
10. EDR pre-fault capture trigger list and signal set for HV and thermal incidents.

## Reality Cross-Check

| Claim | Basis | Limitation |
|---|---|---|
| HV contactor and HVIL safety must be locally enforced and not delegated to a central compute host | ISO 6469 series for electrically propelled road vehicles, ISO 26262:2018, IEC 61851 / IEC 62196 charging pilot practice (accessed 2026-12-26) | Specific thresholds, ASIL and FTTI in this page are *(illustrative)* pending OEM HARA |
| ISO 15118 handles application-layer EVSE communication including Plug & Charge and bidirectional energy | ISO 15118-2:2015 (TLS 1.2) and ISO 15118-20:2022 + Amd 1:2026 (TLS 1.3 mutual X.509, EVCC client / SECC server) (accessed 2026-12-26) | Market back-end support and certificate lifecycle are programme-dependent |
| Zonal eFuse plus central power-mode orchestration enables staged load shedding and low quiescent drain | AUTOSAR CP/AP power-mode and Dem practice; public smart-power-switch datasheet families (accessed 2026-12-26) | Measured quiescent and cost deltas are unavailable *(assumption)* |
| Thermal loop arbitration is a cross-zone optimisation problem with local actuator execution | Derivation from placement gates G2 and G3 in [sdv-architecture-overview.md](../sdv-architecture-overview.md) (2026-12-26) | Priority order and derate curves are *(assumption)* |

## References

1. ISO 26262:2018, Road vehicles — Functional safety, Parts 3, 4, 5 and 8 - accessed 2026-12-26.
2. ISO 6469-1/-2/-3, Electrically propelled road vehicles — Safety specifications, electric shock protection and electrical safety - accessed 2026-12-26.
3. ISO 15118-2 and ISO 15118-20, Road vehicles — Vehicle-to-grid communication interface (EXI, Plug & Charge, bidirectional power transfer) - accessed 2026-12-26.
4. IEC 61851-1 and IEC 62196 series, Electric vehicle conductive charging system and connectors (control pilot, proximity pilot) - accessed 2026-12-26.
5. ISO/SAE 21434:2021, UNECE R155 and UNECE R156, cybersecurity and software-update engineering - accessed 2026-12-26.
6. ISO 14229-1 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD), ISO 17987 (LIN), AUTOSAR Classic and Adaptive Platform specifications - accessed 2026-12-26.
7. Public datasheet and documentation families: Infineon AURIX TC3x/TC4x and SiC power stages, NXP S32G/S32K3, Renesas R-Car, Texas Instruments Jacinto, Analog Devices battery monitoring AFE, smart high-side switch families - accessed 2026-12-26.
8. Baseline repository documents: [sdv-architecture-overview.md](../sdv-architecture-overview.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - 2026-12-26.
