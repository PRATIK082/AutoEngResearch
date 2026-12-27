# ECU-EN-IBS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ibs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md).

## 1. ECU working concept, placement gates and envelope

### 1.1 Working concept

`ECU-EN-IBS` is the 12 V battery-mounted intelligent sensor that closes the energy-management loop for `ECU-EN-PWR`, `ECU-EN-DCDC`, `ECU-EN-EFUSE` and `ECU-SY-SAFE`. It is mechanically clamped to the battery negative terminal with a low-ohmic shunt placed in the battery load path between the pole and chassis ground so **all charging and discharging battery current passes through the sensor**; it simultaneously measures terminal voltage and temperature, and computes state of charge (SOC), state of health (SOH) and state of function (SOF / startability) ([public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/), accessed 2026-12-26). It reports via LIN 2.0+ as a slave to the `ZCU-RR` LIN master, with CAN FD E2E-protected publication of `lv_soc`, `lv_i`, `lv_temp` and `startability_ok` to the power-mode and DC-DC controllers.

Public IBS technical data anchors the hardware envelope: 6–18 V operating voltage, 68 µΩ nominal shunt, ±175 A permanent load current, 1500 A maximum current (500 ms), 10 mA normal operating current, <= 200 µA quiescent current (<= 120 µA in a published sleep variant), −40 °C to +105 °C operating temperature, IP6K9K, LIN 2.0 or higher, ECE R10 approval ([IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/), [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf), accessed 2026-12-26). Service learning conditions are equally production-real: quiescent/sleep battery current between −500 mA and +50 mA over 2–4 hours (up to 2 days for BEV or external-charger cases), with an approximately 80 mA rest-state standby threshold and staged escalation at 80–200 mA and 200–1000 mA ([public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf), accessed 2026-12-26).

The control concept has two tiers. **Sensor-local loop (G2):** `SWC-EN-IBS-INT` performs shunt/voltage/temperature acquisition with offset and saturation detection; `SWC-EN-IBS-SOC` runs Coulomb counting with OCV/sleep recalibration; `SWC-EN-IBS-START` derives SOF/startability and quiescent-drain alarms. **Vehicle coordination (G3 via ZCU-RR):** `ECU-EN-PWR` consumes `startability_ok` to authorise staged eFuse shedding and OTA/EVSE deferral; `ECU-EN-DCDC` uses LV bus state for charge acceptance. If LIN or CAN FD communication is lost, the sensor continues local SOC integration and reports a qualified `data_valid = false` on recovery rather than broadcasting stale SOC.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-IBS` | Consequence |
|---|---|---|
| `G1` | **Not eligible (G2 placement).** IBS is a sensing and estimation function with FTTI < 100 ms *(illustrative)*; it must never be the sole HV/LV trip path. | Hard real-time critical-rail protection stays with `ECU-EN-DCDC`, `ECU-EN-EFUSE` and `ECU-SY-SAFE`; IBS supplies predictive startability input. |
| `G2` | **Pass / dominant.** Battery-mounted shunt, temperature sensing and LIN 2.0+ slave interface are physically regional to `ZCU-RR`. | `ZCU-RR` acts as LIN master, performs LIN-to-CAN FD E2E translation and publishes validated battery state. |
| `G3` | **Advisory consumer / policy upstream.** `ECU-EN-PWR` on `HPC-CENTRAL` consumes `lv_soc` and `startability_ok` to schedule shedding and OTA windows. | IBS does not execute central policy; its estimates are bounded and plausibility-checked at the gateway. |
| `G4` | **Input to independent supervision.** `ECU-SY-SAFE` may consume qualified LV status via a hard-wired or gateway path, but startability estimation is not an independent safety monitor. | No G4 safety obligation placed on the shunt sensor; critical-rail retention is independent of IBS availability. |
| `G5` | **No dedicated hardware retention.** Sensor MCU firmware and SOC/SOF calibration are A/B staged with signature verification and calibration CRC under UN R156 01 series. | Anti-rollback and monotonic calibration version enforced per `REQ-EN-IBS-CFG-002`. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host | `ZCU-RR` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row |
| SoC / compute class | `Sensor MCU` class with low-power ADC/PGA, shunt amplifier, LIN 2.0+ transceiver and calibration CRC support *(illustrative)* | Generic class only; no part number mandated |
| Stack | AUTOSAR Classic Platform (CP), LIN 2.0+ slave to `ZCU-RR` LIN master (ISO 17987), CAN FD E2E/SecOC publication via ZCU gateway, UDS ISO 14229 over LIN/CAN FD/DoIP, Dem/Dcm | [public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/), [ISO 17987](https://www.iso.org/standard/63696.html) accessed 2026-12-26 |
| Sensing envelope | 68 µΩ nominal shunt, ±175 A permanent, 1500 A peak (500 ms), 6–18 V operating, −40 °C to +105 °C, IP6K9K | Sourced: [IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/), [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf) accessed 2026-12-26 |
| Quiescent / learning | 10 mA normal operating current, <= 200 µA quiescent (<= 120 µA sleep variant); service learning window −500 mA to +50 mA over 2–4 h, BEV up to 2 days; ~80 mA standby threshold with 80–200 / 200–1000 mA escalation | Sourced: [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf), [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) accessed 2026-12-26 |
| Timing / safety | LIN response 20–50 ms *(illustrative)*, CAN FD E2E timeout <= 100 ms *(illustrative)*, ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* on startability prediction | D6 `REQ-EN-PER-004`, `REQ-EN-SAF-004`; OEM HARA pending |
| Diagnostics / security | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`/`0x29`, `0x2E`, `0x31`; LIN checksum and response timeout; E2E CRC + counter and SecOC on forwarded CAN FD PDUs; authenticated battery-profile CRC | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26 |
| LV electrical / EMC | ISO 16750-2 Code A 6–16 V, 18 V / 60 min charge-controller overvoltage, 27 V / 1 min jump start, clause 4.6.4 load dump and 4.7 reverse polarity; LV 124 E-04 jump start, E-11 start pulses, E-15 reverse polarity, E-19 quiescent mapping *(assumption)*; ECE R10 / UN R10 07-series immunity | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; SOC/SOH/SOF for 12 V battery supporting HV contactors, DC-DC and egress *(assumption)* | BEV service SOC learning up to 2 days; parked quiescent budget tuned to 80 mA threshold |
| `VAR-PSUV-001` | Enabled; startability margin also gates V2L export and auxiliary loads *(assumption)* | Export-mode discharge ceiling and enhanced quiescent-drain counter |
| `VAR-CVAN-001` | Enabled; commercial-duty deep-cycle / AGM battery profile and optional 24 V LV variant *(assumption)* | Alternate battery chemistry OCV curve, capacity class up to published 500 Ah sensor range *(sourced capability)*, ISO 16750-2 Code E–H qualification |

### 1.5 ECU placement and shunt/signal architecture

Traces `SYS-EN-IBS-001`, `ARCH-EN-HW-001`, `REQ-EN-IF-001`, `REQ-EN-ENV-001`.

```mermaid
flowchart LR
    subgraph LV["12V Battery and Load Path"]
        BAT["12V Battery Negative Pole"]
        SHUNT["68 uOhm Shunt in Load Path"]
        CHASSIS["Chassis Ground"]
        LOADS["Starter Contactors EFUSE Channels"]
    end
    subgraph ECU["ECU-EN-IBS ZCU-RR G2"]
        AFE["Shunt ADC PGA Voltage Temp AFE"]
        INT["SWC-EN-IBS-INT"]
        SOC["SWC-EN-IBS-SOC"]
        START["SWC-EN-IBS-START"]
        DIAG["SWC-EN-IBS-DIAG"]
        LINIF["LIN 2.0+ Slave Interface"]
    end
    subgraph ZONE["ZCU-RR Master and Vehicle Coordination"]
        MASTER["ZCU-RR LIN Master and Gateway"]
        PWR["ECU-EN-PWR HPC Power Mode"]
        DCDC["ECU-EN-DCDC HV to LV"]
        EFUSE["ECU-EN-EFUSE Zones"]
        SAFE["ECU-SY-SAFE"]
    end
    BAT --> SHUNT
    SHUNT --> CHASSIS
    LOADS --> SHUNT
    SHUNT -->|"Shunt voltage and KL30 voltage"| AFE
    AFE --> INT
    INT --> SOC
    SOC --> START
    DIAG --> INT
    DIAG --> SOC
    DIAG --> START
    INT --> LINIF
    SOC --> LINIF
    START --> LINIF
    LINIF -->|"LIN 2.0+ frames"| MASTER
    MASTER -->|"CAN FD E2E and SecOC"| PWR
    MASTER -->|"lv_bus_v and battery acceptance"| DCDC
    MASTER -->|"startability_ok and shed request"| EFUSE
    MASTER -->|"Qualified LV status"| SAFE
```

### 1.6 Current-integration, sleep-learning and fail-silent redundancy topology

Traces `REQ-EN-IBS-SAF-001..002`, `REQ-EN-IBS-FUN-001..003`, `G-D6-08`.

```mermaid
flowchart TD
    A["Shunt ADC and KL30 voltage and temperature"] --> B{"AFE offset saturation and plausibility OK?"}
    B -->|"no"| Z["data_valid false and fail-silent hold last qualified SOC"]
    B -->|"yes"| C["Coulomb counting with temperature compensation"]
    C --> D{"Sleep-learning window -500 mA to +50 mA for 2-4 h?"}
    D -->|"yes"| E["OCV based SOC and SOH recalibration"]
    D -->|"no"| F["Integrate current and track quiescent counter"]
    E --> G{"Rest current above 80 mA threshold?"}
    F --> G
    G -->|"yes"| H["Quiescent drain alarm and startability downgrade"]
    G -->|"no"| I["Compute SOF and startability_ok"]
    H --> I
    I --> J{"LIN checksum and response timeout OK?"}
    J -->|"no"| Z
    J -->|"yes"| K["Publish lv_soc lv_i lv_temp startability_ok"]
    Z --> L["ZCU-RR marks stale data and preserves critical rail"]
```

---
