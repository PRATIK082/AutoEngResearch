# ECU-EN-EFUSE Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and functional boundary

`ECU-EN-EFUSE` is the **per-zone smart power-distribution authority** instantiated four times as `ZCU-FL`, `ZCU-FR`, `ZCU-RL` and `ZCU-RR`. Each instance controls a bank of high-side smart switches / eFuses over local SPI, executing configurable I2t wire-protection curves, capacitive-load inrush charging, open-load / short-to-ground / short-to-battery detection and staged load shedding directed by `ECU-EN-PWR`. Unlike a melting fuse, an eFuse can report instantaneous current, voltage and temperature, latch off or auto-retry, and enter a low-power idle mode while the output stage stays on. It is a **G2 regional I/O function**, not a central compute function: the protection decision must remain local to the zone so a stalled CAN FD bus or HPC partition cannot leave a shorted harness energized.

Four software components are derived, matching the D6 derivation table: `SWC-EN-EFUSE-CH` (channel state and I2t accumulator), `SWC-EN-EFUSE-LIM` (limit curves, capacitive inrush and selective coordination), `SWC-EN-EFUSE-COORD` (power-mode shed arbitration and cross-zone status), `SWC-EN-EFUSE-DIAG` (Dem/UDS, authentication and configuration integrity).

```mermaid
flowchart TD
    PWR["ECU-EN-PWR power mode and shed_level"] -->|"SOME/IP to CAN FD S2S"| COORD["ECU-EN-EFUSE COORD on ZCU"]
    CAN["Zone CAN FD bus"] -->|"channel_cmd shed_req"| COORD
    IBS["ECU-EN-IBS lv_soc and startability"] -->|"LIN or CAN FD"| COORD
    COORD --> LIM["SWC-EN-EFUSE-LIM curve and inrush"]
    LIM --> CH["SWC-EN-EFUSE-CH I2t and switch drive"]
    CH -->|"local SPI"| SW["Smart high-side eFuse array"]
    BAT["12 V battery and ECU-EN-DCDC rail"] --> SW
    SW -->|"protected 12 V feeds"| LOAD["Zone loads: ECU-EN-CTHERM PTC control, ECU-EN-COOLP, lamps, sensors, HV control aux"]
    SW -->|"i_out v_out temp fault"| ADC["Current sense and SPI diagnostics"]
    ADC --> CH
    CH -->|"trip_flag ch_state I2t_energy"| DIAG["SWC-EN-EFUSE-DIAG"]
    DIAG -->|"UDS 0x19 0x22 0x27 0x29 0x31"| TST["Diagnostic tester"]
    DIAG -->|"CAN FD fault_event"| CAN
    CH -->|"hardwired safe Enable"| SAFE["Independent zone safety enable and HV aux interlock"]
```

### 1.2 I2t 4-zone instance map

The four zone instantiations share one software baseline with per-zone calibration sets; numeric currents, wire gauges and shutoff energy thresholds below are *(illustrative)* placeholders to be replaced by the OEM harness and load survey during `SYS.2`. Public zonal eFuse application notes describe two SPI parameters (nominal current and shutoff energy trigger threshold), configurable capacitive charging, digital I2t wire protection and low-power idle currents below 10 µA per channel ([zonal eFuse application note](https://www.ti.com/lit/ta/ssztd31/ssztd31.pdf), accessed 2026-12-26; [high-side switches for zonal automotive](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444), accessed 2026-12-26; [I2t protection in zonal eFuses](https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf), accessed 2026-12-26).

| Zone instance | Shed group | Representative channels *(assumption)* | I2t curve class *(illustrative)* | Capacitive inrush mode | Criticality / safe state |
|---|---|---|---|---|---|
| `ZCU-FL` | `SHED-1` / `SHED-3` | Cabin PTC control & blower, headlamp modules, front sensors, `ECU-EN-CTHERM` LV feed | Fast trip for 0.5–2 A control lines; slower curve for heater-control feed; shutoff energy sized to harness mm² | Yes for ECU input bulk capacitance | ASIL-B *(illustrative)* for heater-enable supply; off on trip, no auto-retry on stuck-on |
| `ZCU-FR` | `SHED-2` / `SHED-3` | `ECU-EN-COOLP` pump & valve, `ECU-EN-HEAT` LV supply, front powertrain aux, radiator fan | Motor/inductive curve tolerating pump startup current; capacitive curve for actuator ECUs | Yes for pump ECU input and valve driver | ASIL-B *(illustrative)* for coolant-pump feed; trip latches until diagnostic clear |
| `ZCU-RL` | `SHED-3` / `SHED-4` | Rear lamps, door modules, `ECU-EN-IBS` LIN supply, rear HVAC aux | Standard wire curve for lamp and body harness; low-power idle curve for always-on feeds | Limited for lamp drivers | QM / ASIL-B *(illustrative)* on critical LV backup feed; shed last |
| `ZCU-RR` | `SHED-2` / `SHED-4` | `ECU-EN-CCM` charge-port control, `ECU-EN-DCDC` control feed, rear camera/ultrasonic, receptacle lock | Fast discrimination curve for charge-port lock and control pilot supply; idle-capable curve for parked monitoring | Yes for charge-port ECU input cap | ASIL-B *(illustrative)* / G4 interface; never shed below critical rail threshold |

**Selective coordination rule:** a downstream channel trip shall clear within the local hardware discrimination window *(illustrative: < 20 ms)* before the upstream `ECU-EN-DCDC` / 12 V main protection operates, so that a single shorted branch does not collapse the critical rail. Public zonal power-distribution guidance illustrates time-current curves near `I2t = 500 A²·s` with sub-millisecond to multi-second discrimination windows depending on wire class ([smart power distribution whitepaper](https://www.ti.com/lit/wp/slyy246/slyy246.pdf), accessed 2026-12-26); those numbers are study-specific and not normative for this vehicle.

### 1.3 Placement gate assessment G1–G5

| Gate | Criterion (from D6 domain charter) | Assessment for `ECU-EN-EFUSE` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Not primary.** Overcurrent and short-circuit cut-off is implemented in the smart-switch hardware / eFuse state machine on each zone, with software supervision at G2. | Hardware I2t and desat/short-circuit trip are credited for FTTI < 20 ms *(illustrative)*; CAN FD latency is not. |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Primary gate for all 4 instances.** Physical 12 V feeds, current sensing and SPI switch arrays are zonal. | One canonical software baseline, four calibrated zone instances. |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Consumer.** `ECU-EN-PWR` on `HPC-CENTRAL` computes `shed_level`; each zone executes its local shed table. | Local conservative shed table applies on SOME/IP/CAN FD loss. |
| `G4` | Independent safety supervision | **Interface.** Hard-wired safety enable gates heater / HV-aux feeds independently of the zone MCU; `ECU-SY-SAFE` and `ECU-PT-HV-JB` own HV shutdown. | eFuse software cannot be credited as the sole safety mechanism for HV de-energization. |
| `G5` | Retained dedicated ECU to avoid recertification | **Not triggered.** Smart-switch channels are integrated into the zone hardware. | Re-partitioning requires re-verification of channel calibration and wire-protection evidence. |

### 1.4 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | `ZCU-FL/FR/RL/RR`, 4 instances; ASIL-B partition for protection runnables, QM partition for comfort load management *(illustrative split)* | Catalogue baseline |
| SoC class | S32K3 class MCU + multichannel smart high-side eFuse switches with SPI, integrated ADC and digital I2t *(illustrative selection)* | Catalogue baseline |
| Stack | AUTOSAR CP (R24-11 / R26-11 class), CAN FD with E2E protection and SecOC for shed commands, local SPI to switch array, UDS ISO 14229-1 over DoCAN, Dem/FiM, SOME/IP+S2S gateway to `ECU-EN-PWR` *(assumption)* | D6 stack baseline |
| Safety target | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* for short-circuit / overcurrent isolation and stuck-on detection; SEooC-FFI between QM comfort loads and ASIL-B protection channels | Pending OEM HARA |
| Power envelope | 12 V code A operating range 6–16 V DC and 18 V / 60 min long-term overvoltage per ISO 16750-2:2023 *(sourced)*; low-power idle mode < 10 µA per channel *(sourced from public zonal switch documentation)*; vehicle rest-state standby threshold ≈80 mA *(sourced)* | Public source + *(assumption)* |
| Thermal envelope | ISO 16750-4:2023 climatic code per zone mounting *(assumption)*; switch thermal shutdown and SOA management derate channel current before die overtemperature | *(assumption)* |
| EMC | UN R10 07 series (EUR-Lex 2026/2583) conducted/radiated emissions and immunity, including charging-mode grid coupling and switched-load transients | Public standard + *(assumption)* |
| `VAR-CEV-001` | Compact EV: reduced channel count, 3 shed groups, no heated-seat / high-power rear feeds *(assumption)* | Variant applicability |
| `VAR-PSUV-001` | Premium SUV: full channel count, 4 shed groups, heated seats/steering, tow and auxiliary export feeds *(assumption)* | Variant applicability |
| `VAR-CVAN-001` | Commercial van: 24 V-compatible channel variants *(assumption)*, higher continuous rear-cargo and cab-heater feed rating | D6 `REQ-EN-CFG-003` |

---
