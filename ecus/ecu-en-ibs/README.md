# ECU-EN-IBS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ibs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md).

# ECU-EN-IBS — 12V Battery / Intelligent Battery Sensor ECU Deep Dossier

**Canonical ID:** `ECU-EN-IBS` (`DERIVED`) · **Canonical name:** 12V Battery / Intelligent Battery Sensor ECU · **Domain:** D6 Energy, Charging & Thermal  
**Host:** `ZCU-RR` · **SoC class:** `Sensor MCU` · **Stack:** `LIN, CAN FD` · **Safety:** `ASIL-B` · **Placement:** `ZCU`  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date / access date:** 2026-12-26  
**Input provenance:** `DERIVED` from [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row, [D6 domain derivation](../domains/06-energy-charging-thermal.md) §§3–6 and [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) §4/§5; no direct `USER-##` or `WEB-A##` entry.  
**Parent links:** [D6 domain](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

**Calibration rule:** every ASIL, FTTI, cadence, current, voltage, capacity, resistance, SOC error and quiescent figure not quoted verbatim from a cited public standard or public technical datasheet is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, battery chemistry and electrical-load survey. All safety claims are engineering derivations, not certified items.

---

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

## 2. Use cases

| Use case | Trigger and preconditions | Participants | Expected outcome | Linked scenarios |
|---|---|---|---|---|
| `UC-EN-IBS-001` Continuous 12 V current, voltage and temperature sensing | KL30 present, shunt in battery load path, all battery current through sensor *(sourced topology)* | `ECU-EN-IBS`, `ZCU-RR`, `ECU-EN-PWR` | Qualified `lv_i`, `lv_bus_v`, `lv_temp` over LIN 2.0+ and CAN FD | `SCN-EN-LV-007`, `SCN-EN-PWR-009` |
| `UC-EN-IBS-002` SOC/SOH/SOF estimation and sleep-learning recalibration | Quiescent current in −500 mA to +50 mA window over 2–4 h (BEV up to 2 days) *(sourced)* | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-DCDC` | Drift-corrected SOC, SOH and startability estimate; no stale broadcast on LIN loss | `SCN-EN-PWR-009` |
| `UC-EN-IBS-003` Startability prediction and stage-3/4 shedding request | Predicted LV startability margin below calibrated threshold *(illustrative)*; rest current > 80 mA *(sourced threshold)* | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-DCDC` | `startability_ok = false`; comfort channels shed while `PWR-LV-CRITICAL` retained | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `UC-EN-IBS-004` Quiescent-drain detection and spurious-wake forensics | Vehicle parked, repeated sleep interruptions or > 80 mA / 200 mA / 1000 mA escalation *(sourced)* | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-EFUSE` | Quiescent-drain counter and Dem freeze frame identify offending wake window | `SCN-EN-PWR-009` |
| `UC-EN-IBS-005` LV electrical transient and reverse-polarity survival | ISO 16750-2 load dump 4.6.4, 18 V / 60 min overvoltage, 27 V / 1 min jump start or LV 124 E-15 reverse polarity *(OEM mapping assumption)* | `ECU-EN-IBS`, `ZCU-RR`, `ECU-SY-SAFE` | Sensor survives without corrupting SOC or asserting false startability; LIN returns to valid state | `SCN-EN-LV-007` |
| `UC-EN-IBS-006` Shunt, AFE or LIN fault handling | Shunt open/short, ADC saturation, LIN checksum error or timeout *(illustrative)* | `ECU-EN-IBS`, `ZCU-RR`, `ECU-EN-PWR` | `data_valid = false`, Dem DTC latched, gateway marks stale data and preserves critical rail | `SCN-EN-PWR-009` |
| `UC-EN-IBS-007` Diagnostics, battery-profile calibration and service learning | Service tool via DoIP/CAN FD/LIN; `0x29` Authentication or `0x27` SecurityAccess unlocked | `ECU-EN-IBS`, `ZCU-RR`, `Dem`/`Dcm` | `0x19` freeze frame, `0x22` DID read, `0x31` shunt/learning RID, CRC-checked battery-profile write | `SCN-EN-PWR-009` |

---

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-FUN-001` | SYS.1 / SWE.1 | `SWC-EN-IBS-INT` shall measure battery current through the shunt, battery terminal voltage and battery temperature and report qualified values over LIN 2.0+ to `ZCU-RR`. | Basis for 12 V energy management and startability | ASIL-B *(illustrative)* / P0 | [public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/) accessed 2026-12-26; `UC-EN-007` | HIL current/voltage/temperature sweep (`STP-EN-IBS-SYS2`) | `SCN-EN-LV-007`, `SCN-EN-PWR-009` |
| `REQ-EN-IBS-FUN-002` | SYS.1 / SWE.1 | `SWC-EN-IBS-SOC` shall compute SOC and SOH by Coulomb counting with OCV/sleep-window recalibration when battery current is within the −500 mA to +50 mA learning window over 2–4 h *(sourced)*. | Prevent SOC drift and support OTA/startability decisions | ASIL-B *(illustrative)* / P0 | [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) accessed 2026-12-26; `UC-EN-009` | SIL learning-cycle drift test (`UTP-EN-IBS-SWE3`, `STP-EN-IBS-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-FUN-003` | SYS.2 / SWE.1 | `SWC-EN-IBS-START` shall derive SOF/startability (`startability_ok`) and quiescent-drain alarms and publish them with `data_valid` qualification for `ECU-EN-PWR` staged shedding. | Predictive startability and parked-drain control | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-004`; `REQ-EN-PWR-FUN-002` | HIL startability threshold and drain injection (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-PER-001` | SWE.1 / SWE.2 | Current integration shall run at 10 ms *(illustrative)* with WCET <= 1 ms *(illustrative)*; LIN 2.0+ response shall complete within 20–50 ms *(illustrative)* of master request. | Deterministic Coulomb counting and LIN slot compliance | ASIL-B *(illustrative)* / P0 | [ISO 17987](https://www.iso.org/standard/63696.html) accessed 2026-12-26; `ARCH-EN-SW-IBS` | WCET measurement and LIN bus timing trace (`ITP-EN-IBS-SWE2`) | `SCN-EN-LV-007` |
| `REQ-EN-IBS-PER-002` | SYS.2 / SWE.2 | `ZCU-RR` gateway shall detect LIN response timeout or checksum failure and mark CAN FD battery data stale within <= 100 ms *(illustrative)* with E2E CRC + sequence counter supervision. | Stale SOC protection at the zonal boundary | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | LIN/CAN FD fault injection (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-PER-003` | HWE | Sensor sleep current shall be <= 200 µA *(sourced typical variant; <= 120 µA sleep variant)* with 10 mA *(sourced)* normal operating current, and wake-on-current-threshold shall occur within 50 ms *(illustrative)*. | Meet parked quiescent budget | QM / ASIL-B *(illustrative)* / P1 | [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf), [G-D6-08](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26 | Sleep/wake current bench measurement (`STP-EN-IBS-HWE`) | `SCN-EN-PWR-009` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent an erroneous `startability_ok = true` or corrupted current measurement from causing `PWR-LV-CRITICAL` loss; safe state = `data_valid = false` with gateway fallback to battery-voltage-based conservative shedding while independent critical-rail retention remains with `ECU-EN-DCDC` / `ECU-EN-EFUSE`. | HARA: loss of braking/steering/egress due to depleted 12 V battery | ASIL-B *(illustrative)*, FTTI < 100 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `REQ-EN-SAF-004` | FTA/FFI + HIL SOC-drift and LIN-loss injection (`ATP-EN-IBS-SYS1`, `STP-EN-IBS-SYS2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-IBS-SAF-002` | SYS.2 / HWE | Shunt, AFE and MCU shall include open-shunt, saturation and dual voltage-reference plausibility detection so a single stuck ADC or shunt fault cannot produce an unbounded current integral. | Random hardware fault control, FFI | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-IBS-SWE4`, `STP-EN-IBS-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-SAF-003` | SWE.1 / SWE.3 | On any plausibility or communication fault, `SWC-EN-IBS-DIAG` shall set `data_valid = false` within one integration cycle *(illustrative)* and inhibit OTA/EVSE startability approval until a qualified learning cycle completes. | Fail-silent estimation rather than stale SOC broadcast | ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-004`; [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) accessed 2026-12-26 | SIL fault-injection test (`UTP-EN-IBS-SWE3`) | `SCN-EN-PWR-009` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-SEC-001` | SYS.2 / SWE.1 | CAN FD PDUs carrying `lv_soc`, `lv_i` and `startability_ok` from `ZCU-RR` shall carry E2E CRC + counter and SecOC MAC + freshness counter; failed authentication shall be treated as untrusted and force conservative shedding. | Prevent spoofed startability causing parked drain or unnecessary shed | SEC / ASIL-B *(illustrative)* / P0 | [AUTOSAR CP SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26; `REQ-EN-SEC-003` | SecOC negative test and fuzzing (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-SEC-002` | SWE.1 / SWE.2 | Diagnostic write services (`0x2E` battery profile, `0x31` learning reset) shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response at the gateway; no private key material shall be exposed via DID reads. | Protect battery-profile calibration and diagnostic privilege | SEC / P0 | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Diagnostic auth negative test (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-SEC-003` | SWE.1 / SWE.2 | OTA staging of sensor firmware and OCV/SOC calibration shall use A/B slots, signature verification, rollback on boot failure and anti-downgrade; a CRC-invalid battery profile shall default to conservative SOC bounds. | UN R156 01 series SUMS safe update | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-004`, `REQ-EN-IBS-CFG-002` | OTA fault-injection campaign (`STP-EN-IBS-SYS2`) | `SCN-EN-PWR-009` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-DIA-001` | SWE.1 / SWE.3 | The ECU/gateway shall report shunt fault, ADC saturation, SOC drift, LIN timeout and E2E/SecOC failures to Dem with UDS `0x19` ReadDTCInformation, freeze frame (`lv_i`, `lv_bus_v`, `lv_temp`, `lv_soc`, `quiescent_ma`, `data_valid`) and occurrence counter. | Field diagnosability of startability and drain complaints | ASIL-B *(illustrative)* / P0 | [AUTOSAR CP Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-IBS-DIA-002` | SWE.1 / SWE.2 | Diagnostic access via DoIP/CAN FD or LIN shall expose `0x22` DID reads for `lv_soc`, `lv_soh`, `lv_sof`, `lv_i`, `lv_bus_v`, `lv_temp`, `startability_ok`, `quiescent_ma`, `data_valid` and `0x31` RID for shunt offset and learning-window self-test. | Workshop and end-of-line validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-IBS-SYS2`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-DIA-003` | SWE.1 / SWE.3 | Shunt/open-load fault, SOC-drift-out-of-range and LIN communication loss shall be distinct DTCs with separate debounce counters to distinguish battery ageing from sensor failure. | Root-cause isolation between battery and sensor | QM / ASIL-B *(illustrative)* / P1 | `DTC-EN-IBS-01..08` (Section 7) | Channel-level injected fault test (`UTP-EN-IBS-SWE3`) | `SCN-EN-PWR-009` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select battery chemistry/OCV curve, nominal capacity, shunt range and learning criteria from authenticated config items. | Battery chemistry and vehicle-class dependency | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md); [G-D6-08](../web-evidence/06-energy-charging-thermal.md) | Variant matrix build and HIL smoke test (`STP-EN-IBS-SYS2`) | `SCN-EN-PWR-009`, `SCN-EN-V2L-005` |
| `REQ-EN-IBS-CFG-002` | SWE.1 / SWE.2 | Battery profile and SOC calibration shall be stored with CRC and monotonic version; invalid, mismatched or downgraded calibration shall force conservative SOC bounds and set `DTC-EN-IBS-06` *(illustrative)*. | Prevent unsafe SOC after OTA or battery replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-IBS-SEC-003` | Calibration corruption injection (`UTP-EN-IBS-SWE4`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-CFG-003` | SYS.2 / HWE | Hardware config shall select shunt nominal value (68 µΩ *(sourced typical)*), terminal bolt size and LIN/CAN gateway mapping for the target variant. | Prevent shunt mismatch and incorrect current scaling | ASIL-B *(illustrative)* / P0 | `ARCH-EN-HW-001`; `REQ-EN-CFG-003` | Config/strapping mismatch bench test (`STP-EN-IBS-HWE`) | `SCN-EN-LV-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-IF-001` | SYS.2 / SWE.2 | CAN FD signals `lv_soc`, `lv_i`, `lv_bus_v`, `lv_temp`, `startability_ok`, `quiescent_ma`, `data_valid` shall carry E2E CRC + sequence counter and timeout supervision <= 100 ms *(illustrative)* at the `ZCU-RR` gateway. | Detect corrupted or stale battery state | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2EXf SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009`, `SCN-EN-LV-007` |
| `REQ-EN-IBS-IF-002` | SYS.2 / HWE | Hardware interfaces shall include the battery-negative pole terminal, 68 µΩ shunt in the load path, KL30 voltage sense, temperature sensor, LIN 2.0+ transceiver and chassis ground bolt. | Physical current path and regional sensor bus | ASIL-B *(illustrative)* / P0 | `ARCH-EN-HW-001`; [public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/) accessed 2026-12-26 | Pin-level HIL and shunt bench (`STP-EN-IBS-HWE`) | `SCN-EN-LV-007` |
| `REQ-EN-IBS-IF-003` | SYS.2 / SWE.2 | `ZCU-RR` shall act as LIN master (ISO 17987) and perform LIN-to-CAN FD signal-to-service translation with SecOC/E2E protection and stale-data qualification for `ECU-EN-PWR` and `ECU-EN-DCDC`. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; [ISO 17987](https://www.iso.org/standard/63696.html) accessed 2026-12-26 | LIN master and translator conformance (`ITP-EN-IBS-SWE2`) | `SCN-EN-PWR-009` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IBS-ENV-001` | HWE / SYS.2 | Sensor shall withstand ISO 16750-2 Code A 6–16 V / 6–18 V operating window, 18 V / 60 min charge-controller overvoltage, 27 V / 1 min jump start, load-dump 4.6.4 and 4.7 reverse polarity without corrupting SOC or asserting false `startability_ok`; OEM LV 124 E-04/E-11/E-15 mapping *(assumption)*. | Automotive electrical transient robustness at the battery terminal | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf) accessed 2026-12-26 | Transient generator bench (`STP-EN-IBS-HWE`) | `SCN-EN-LV-007` |
| `REQ-EN-IBS-ENV-002` | HWE / SYS.2 | Sensor and LIN harness shall satisfy ECE R10 / UN R10 07-series conducted and radiated emission and immunity requirements. | Type-approval EMC | QM / ASIL-B *(illustrative)* / P0 | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | UN R10 EMC chamber test (`STP-EN-IBS-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-ENV-003` | HWE | Sensor shall meet IP6K9K ingress protection and −40 °C to +105 °C operating temperature (published typical sensor envelope), with ISO 16750-4 climatic and chemical loads for battery-bay mounting *(assumption)*. | Battery-bay environmental qualification | QM / P1 | [public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/), [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26 | Climatic, ingress and chemical chamber qualification (`STP-EN-IBS-HWE`) | `SCN-EN-PWR-009` |
| `REQ-EN-IBS-ENV-004` | HWE | Sleep current shall be <= 200 µA *(sourced typical; <= 120 µA sleep variant)* so the sensor does not itself erode the parked startability margin it monitors. | Parked quiescent budget | QM / P1 | [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf), [G-D6-08](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26 | Sleep-current bench measurement (`STP-EN-IBS-HWE`) | `SCN-EN-PWR-009` |

---

## 4. V-Model chain and paired test artefacts

Development (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) and test (`ATP`, `STP`, `ITP`, `UTP`) artefacts are paired 1:1 under the Spec Kit + `spec-kit-v-model` schema; local toolchain directories are referenced only as plain code (`spec-kit-v-model`, `.opencode/`, `.specify/`), never as links.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-IBS-DOM-001`, `HAZ-EN-IBS-001` | Vehicle 12 V energy-management and parked-drain policy, ISO 16750-2 / LV 124 electrical envelope, variants `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` | `ATP-EN-IBS-DOM-001` | Vehicle acceptance: startability after parked soak, SOC learning, quiescent drain under budget | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-EFUSE` | G0->G1 |
| `SYS.1` | `REQ-EN-IBS-SYS1-001` | Customer-visible functions `UC-EN-IBS-001..007`; Safety Goal (no erroneous startability approval causing loss of critical rail), FTTI *(illustrative)* | `ATP-EN-IBS-SYS1-001` | HARA/SOTIF acceptance, service-learning and driver warning checks | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-SY-SAFE` | G1 |
| `SYS.2` | `SYS-EN-IBS-001`, `HAZ-EN-IBS-002` | `ZCU-RR` allocation, TSR, FTTI budget, G2 LIN master boundary, E2E/SecOC gateway topology, stale-data qualification | `STP-EN-IBS-SYS2-001` | HIL system test: current sweep, SOC learning, LIN loss, transient pulses, E2E/SecOC negative test, OTA precondition | `ECU-EN-IBS`, `ZCU-RR`, `ECU-EN-PWR`, `ECU-EN-DCDC` | G2 |
| `HWE` | `ARCH-EN-IBS-HW-001` | 68 µΩ shunt, KL30/voltage/temperature AFE, LIN transceiver, ISO 16750-2/-4, LV 124 E-series and UN R10 margins | `STP-EN-IBS-HWE-001` | Electrical bench, transient pulse, EMC chamber, climatic/ingress chamber, sleep-current measurement | `ECU-EN-IBS` | G2 |
| `SWE.1` | `REQ-EN-IBS-SWE1-001` | SSR for shunt plausibility, Coulomb counting, OCV/learning recalibration, SOF/startability, Dem reporting, SecOC/E2E, config CRC | `STP-EN-IBS-SWE1-001` | SIL software-requirement verification with shunt fault injection and diagnostic stimulus | `SWC-EN-IBS-INT`, `-SOC`, `-START`, `-DIAG` | G3 |
| `SWE.2` | `ARCH-EN-IBS-SW-001` | AUTOSAR CP layering, SWC partitioning, RTE/VFB ports, LIN schedule and ZCU-RR gateway translation, E2EXf/SecOC/Dem/Dcm wiring | `ITP-EN-IBS-SWE2-001` | SIL/bus integration: LIN frames, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, stale-data qualification | `SWC-EN-IBS-INT`, `-SOC`, `-START`, `-DIAG` | G3 |
| `SWE.3` | `MOD-EN-IBS-001` | Runnable and state-machine contracts, integration bounds, learning-window detector, SOF model, safe-state branches, return codes | `UTP-EN-IBS-SWE3-001` | Module unit test with boundary current/voltage/temperature values, injected LIN/E2E faults, stubbed Dem | `MOD-EN-IBS-INT`, `MOD-EN-IBS-SOC`, `MOD-EN-IBS-START`, `MOD-EN-IBS-DIAG` | G4 |
| `SWE.4` | `MOD-EN-IBS-002` | Static-allocation MISRA C:2025 / CERT C constructs, qualified-data validity flags, bounded integration, explicit initialisation | `UTP-EN-IBS-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET worst-case check | All `SWC-EN-IBS-*` | G5 |

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-EN-IBS-DOM-001` -> `REQ-EN-IBS-SYS1-001` -> `SYS-EN-IBS-001` -> `REQ-EN-IBS-SWE1-001` -> `ARCH-EN-IBS-SW-001` -> `MOD-EN-IBS-001` -> `MOD-EN-IBS-002` | `book/04-requirements/traceability-matrix.md` (D6 `ECU-EN-IBS` rows) | **Status**: Approved |
| `ATP-EN-IBS-DOM-001` <-> `REQ-EN-IBS-DOM-001`; `ATP-EN-IBS-SYS1-001` <-> `REQ-EN-IBS-SYS1-001`; `STP-EN-IBS-SYS2-001` <-> `SYS-EN-IBS-001`; `STP-EN-IBS-HWE-001` <-> `ARCH-EN-IBS-HW-001`; `ITP-EN-IBS-SWE2-001` <-> `ARCH-EN-IBS-SW-001`; `UTP-EN-IBS-SWE3-001` <-> `MOD-EN-IBS-001`; `UTP-EN-IBS-SWE4-001` <-> `MOD-EN-IBS-002` | `specs/*/v-model/traceability-matrix.md` (D6 slice) | **Status**: Approved |
| `HAZ-EN-IBS-001` (Safety Goals) -> `HAZ-EN-IBS-002` (TSR/FSR) -> `REQ-EN-IBS-SWE1-001` (SSR) -> `MOD-EN-IBS-001` (safety mechanism) -> `MOD-EN-IBS-002` (defensive guard) | D6 safety case FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `Implements` directives and paired gate status

| Development artefact | `Implements` directive (explicit requirement IDs) | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-EN-IBS-DOM-001` / `HAZ-EN-IBS-001` | `Implements: REQ-EN-CFG-001..003`, `UC-EN-IBS-001..007`, `REQ-EN-PER-004` | `ATP-EN-IBS-DOM-001` | `**Status**: Approved` |
| `REQ-EN-IBS-SYS1-001` | `Implements: REQ-EN-FUN-004`, `REQ-EN-SAF-004`, `REQ-EN-IBS-FUN-001..002`, `REQ-EN-IBS-SAF-001` | `ATP-EN-IBS-SYS1-001` | `**Status**: Approved` |
| `SYS-EN-IBS-001` / `HAZ-EN-IBS-002` | `Implements: REQ-EN-IF-002`, `REQ-EN-IBS-FUN-003`, `REQ-EN-IBS-PER-001..003`, `REQ-EN-IBS-SAF-002..003`, `REQ-EN-IBS-SEC-001`, `REQ-EN-IBS-IF-001..003` | `STP-EN-IBS-SYS2-001` | `**Status**: Approved` |
| `ARCH-EN-IBS-HW-001` | `Implements: REQ-EN-ENV-002`, `REQ-EN-IBS-ENV-001..004`, `REQ-EN-IBS-IF-002` | `STP-EN-IBS-HWE-001` | `**Status**: Approved` |
| `REQ-EN-IBS-SWE1-001` | `Implements: REQ-EN-DIA-001..002`, `REQ-EN-IBS-DIA-001..003`, `REQ-EN-IBS-SEC-002..003`, `REQ-EN-IBS-CFG-002` | `STP-EN-IBS-SWE1-001` | `**Status**: Approved` |
| `ARCH-EN-IBS-SW-001` | `Implements: REQ-EN-IF-003`, `REQ-EN-IBS-PER-001..002`, `REQ-EN-IBS-IF-001`, `REQ-EN-IBS-IF-003`, `REQ-EN-IBS-CFG-001`, `REQ-EN-IBS-CFG-003` | `ITP-EN-IBS-SWE2-001` | `**Status**: Approved` |
| `MOD-EN-IBS-001` | `Implements: MOD-EN-IBS-INT`, `MOD-EN-IBS-SOC`, `MOD-EN-IBS-START`, `MOD-EN-IBS-DIAG` | `UTP-EN-IBS-SWE3-001` | `**Status**: Approved` |
| `MOD-EN-IBS-002` | `Implements: REQ-EN-IBS-SAF-001..002`, `REQ-EN-IBS-CFG-002` data-validity guard and defensive C guards | `UTP-EN-IBS-SWE4-001` | `**Status**: Approved` |

---

## 5. Function-level decision and interaction views

### 5.1 Current integration, learning and startability decision flowchart (FR / ALG)

Traces `REQ-EN-IBS-FUN-001..003`, `REQ-EN-IBS-SAF-001..003`, `REQ-EN-IBS-CFG-002`; the −500 mA to +50 mA learning window and ~80 mA standby threshold are sourced from [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) (accessed 2026-12-26).

```mermaid
flowchart TD
    A["10 ms integration runnable"] --> B{"Battery profile CRC valid?"}
    B -->|"no"| SAFE["data_valid false and conservative SOC bounds with DTC-EN-IBS-06"]
    B -->|"yes"| C{"Shunt ADC and KL30 voltage and temperature plausible?"}
    C -->|"no"| SAFE
    C -->|"yes"| D{"Current in learning window -500 mA to +50 mA for 2-4 h?"}
    D -->|"yes"| E["OCV recalibration of SOC and SOH"]
    D -->|"no"| F["Coulomb count with temperature compensation"]
    E --> G{"Quiescent current above 80 mA standby threshold?"}
    F --> G
    G -->|"yes"| H["Quiescent alarm and startability downgrade"]
    G -->|"no"| I["Compute SOF and startability_ok"]
    H --> I
    I --> J{"LIN checksum and response timeout OK?"}
    J -->|"no"| SAFE
    J -->|"yes"| K["Publish qualified lv_soc lv_i lv_temp startability_ok"]
    SAFE --> DEM["Dem_SetEventStatus FAILED and freeze frame"]
```

### 5.2 System interaction sequence with fault injection (SYS.2 / SWE.2)

Traces `REQ-EN-IBS-PER-001..003`, `REQ-EN-IBS-SAF-001..003`, `REQ-EN-IBS-IF-001..003`, `REQ-EN-IBS-DIA-001`.

```mermaid
sequenceDiagram
    actor DRV as "Driver"
    participant SH as "68 uOhm Shunt and AFE"
    participant INT as "SWC-EN-IBS-INT"
    participant SOC as "SWC-EN-IBS-SOC"
    participant START as "SWC-EN-IBS-START"
    participant ZCU as "ZCU-RR LIN Master Gateway"
    participant PWR as "ECU-EN-PWR"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DEM as "Dem and Dcm"
    SH->>INT: "Shunt voltage KL30 voltage and battery temperature"
    INT->>SOC: "Plausible lv_i lv_v lv_temp"
    SOC->>START: "SOC SOH and learning status"
    START->>ZCU: "LIN 2.0+ startability_ok data_valid and lv_soc"
    ZCU->>PWR: "CAN FD E2E and SecOC BatteryState"
    Note over SH,EFUSE: "Fault injection: shunt saturation or LIN checksum error"
    alt "AFE or LIN fault"
        START->>ZCU: "data_valid false and Dem event"
        ZCU->>PWR: "Stale data qualification within 100 ms"
        PWR->>EFUSE: "Conservative shed stage preserving PWR-LV-CRITICAL"
        ZCU->>DEM: "Log DTC-EN-IBS-01 or 04 with freeze frame"
        DEM-->>DRV: "Battery or energy-management warning"
    else "Qualified low startability"
        PWR->>EFUSE: "Stage 3 or 4 shed and OTA deferral"
    end
```

### 5.3 Sensor operating and learning state machine (SWE.3)

Traces `REQ-EN-IBS-FUN-001..003`, `REQ-EN-IBS-SAF-001`, `REQ-EN-IBS-CFG-002`.

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent <= 200 uA" as SLEEP
    state "WAKE LIN or Current Threshold" as WAKE
    state "ACTIVE Integration" as ACT
    state "LEARNING OCV Recalibration" as LEARN
    state "QUALIFIED Startability OK" as OK
    state "DERATED Startability Low" as LOW
    state "FAIL_SILENT Data Invalid" as INVALID
    state "SERVICE Diagnostic" as DIAG
    [*] --> SLEEP
    SLEEP --> WAKE : "LIN wake or current threshold exceeded"
    WAKE --> ACT : "Profile CRC OK and AFE plausible"
    ACT --> LEARN : "Current in -500 mA to +50 mA window for 2-4 h"
    LEARN --> OK : "SOC and SOH recalibrated and quiescent within budget"
    ACT --> OK : "Startability margin above floor"
    ACT --> LOW : "Startability margin below floor or quiescent above 80 mA"
    LOW --> OK : "Charge recovered and learning complete"
    ACT --> INVALID : "Shunt AFE LIN or CRC fault"
    LEARN --> INVALID : "Learning window violated by spurious wake"
    INVALID --> ACT : "Fault cleared and qualified learning cycle"
    ACT --> SLEEP : "LIN sleep and current below threshold"
    OK --> SLEEP : "LIN sleep and current below threshold"
    LOW --> SLEEP : "LIN sleep and current below threshold"
    SLEEP --> DIAG : "UDS 0x29 unlocked diagnostic session"
    DIAG --> SLEEP : "Diagnostic session closed"
    INVALID --> [*] : "Permanent fault and DTC latched"
```

---

## 6. Per-SWC design

Four concrete SWCs implement the domain-level allocation (`SWC-EN-IBS-INT`, `-SOC`, `-START`, `-DIAG` per [D6 domain](../domains/06-energy-charging-thermal.md) §6). All run on AUTOSAR CP in the battery-mounted sensor MCU; `ZCU-RR` hosts the LIN master and E2EXf/SecOC gateway translation.

### 6.1 `SWC-EN-IBS-INT` — Shunt, Voltage and Temperature Acquisition

**Responsibility:** acquire shunt voltage, KL30 terminal voltage and battery temperature with offset/saturation plausibility, scale to physical current using the authenticated shunt value, and qualify `data_valid`. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Sensor SWC with 10 ms *(illustrative)* cyclic runnable and hardware-triggered ADC conversion.  
**Interface contract:** reads raw ADC channels, shunt calibration (68 µΩ *(sourced typical)*) and reference voltage status; writes `lv_i`, `lv_bus_v`, `lv_temp`, `afe_fault`, `data_valid`.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SH["Shunt ADC and PGA"] --> SCALE["Shunt scaling 68 uOhm and offset trim"]
    KL["KL30 voltage ADC"] --> PL["Dual reference and plausibility check"]
    TMP["Battery temperature sensor"] --> PL
    SCALE --> PL
    CFG["Authenticated shunt calibration CRC"] --> SCALE
    PL --> SAT["Saturation open-shunt and rate-of-change detector"]
    SAT --> QUANT["Qualified lv_i lv_bus_v lv_temp"]
    SAT --> DEM["Dem AFE fault events"]
```

#### 6.1.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["10 ms acquisition runnable"] --> B{"Shunt calibration CRC OK?"}
    B -->|"no"| Z["data_valid false and Dem calibration event"]
    B -->|"yes"| C{"ADC within range and references plausible?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Shunt voltage implies current outside 1500 A peak?"}
    D -->|"yes"| Z
    D -->|"no"| E["Compute scaled lv_i lv_bus_v lv_temp"]
    E --> F{"Open-shunt or rate-of-change plausibility passed?"}
    F -->|"no"| Z
    F -->|"yes"| G["Publish qualified measurements with data_valid true"]
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant HW as "AFE Shunt and Temperature"
    participant INT as "SWC-EN-IBS-INT"
    participant SOC as "SWC-EN-IBS-SOC"
    participant DIAG as "SWC-EN-IBS-DIAG"
    HW->>INT: "Raw shunt KL30 and temperature ADC"
    INT->>INT: "Scale and check saturation plausibility"
    alt "Plausible"
        INT->>SOC: "lv_i lv_bus_v lv_temp with data_valid true"
    else "AFE fault or calibration CRC invalid"
        INT->>DIAG: "Report Dem event and set data_valid false"
        INT->>SOC: "Inhibit integration update"
    end
```

#### 6.1.4 I/O, scheduling, calibration and failure modes

- **Inputs:** raw shunt/KL30/temperature ADC, reference voltage monitor, shunt calibration CRC.
- **Outputs:** `lv_i`, `lv_bus_v`, `lv_temp`, `afe_fault`, `data_valid`.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable, WCET <= 500 us *(illustrative)*.
- **Calibration (`MOD-EN-IBS-INT`):** shunt nominal 68 µΩ *(sourced typical)*, offset trim, saturation bounds, peak-current limit 1500 A *(sourced)*, plausibility slope — CRC-protected per `REQ-EN-IBS-CFG-002`.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-01` (shunt fault / saturation), `DTC-EN-IBS-02` (SOC drift / integrator fault), `DTC-EN-IBS-06` (profile CRC invalid). UDS `0x19` freeze frame, `0x31` shunt-offset self-test *(illustrative)*.

### 6.2 `SWC-EN-IBS-SOC` — SOC/SOH Coulomb Counting and Learning

**Responsibility:** temperature-compensated Coulomb counting, OCV-based SOC/SOH recalibration in the sourced learning window and conservative bounding on data invalidity. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Application SWC with 10 ms *(illustrative)* integration and event-driven learning runnable.  
**Interface contract:** reads `lv_i`, `lv_bus_v`, `lv_temp`, `data_valid`, `battery_profile_crc`; writes `lv_soc`, `lv_soh`, `learning_active`, Dem events.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    I["Qualified lv_i lv_bus_v lv_temp"] --> CC["Temperature-compensated Coulomb counter"]
    CAP["Authenticated capacity and OCV curve"] --> CC
    CC --> WIN["Learning-window detector -500 mA to +50 mA"]
    WIN --> OCV["OCV SOC and SOH recalibrator"]
    OCV --> BOUND["SOC bound and drift limiter"]
    CC --> BOUND
    VALID["data_valid from SWC-EN-IBS-INT"] --> BOUND
    BOUND --> OUT["lv_soc lv_soh learning_active"]
    BOUND --> DEM["Dem SOC drift event"]
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["10 ms SOC runnable"] --> B{"data_valid true?"}
    B -->|"no"| HOLD["Hold last qualified SOC with conservative bounds"]
    B -->|"yes"| C{"Current in -500 mA to +50 mA window and dwell >= 2 h?"}
    C -->|"yes"| D["OCV recalibration of SOC and SOH"]
    C -->|"no"| E["Integrate current into SOC with efficiency model"]
    D --> F{"Recalibration delta above drift threshold?"}
    F -->|"yes"| G["Report SOC drift learning event and bound step"]
    F -->|"no"| I["Publish lv_soc and lv_soh"]
    E --> I
    HOLD --> I
    G --> I
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant INT as "SWC-EN-IBS-INT"
    participant SOC as "SWC-EN-IBS-SOC"
    participant START as "SWC-EN-IBS-START"
    participant DEM as "Dem"
    INT->>SOC: "lv_i lv_bus_v lv_temp data_valid"
    alt "Learning window valid"
        SOC->>SOC: "OCV recalibration and SOH update"
        SOC->>DEM: "Report learning completion or drift event"
    else "Normal integration"
        SOC->>SOC: "Coulomb count within SOC bounds"
    end
    SOC->>START: "lv_soc lv_soh and learning_active"
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_i`, `lv_bus_v`, `lv_temp`, `data_valid`, `battery_profile_crc`.
- **Outputs:** `lv_soc`, `lv_soh`, `learning_active`, Dem events.
- **Scheduling:** 10 ms *(illustrative)* integration; OCV recalibration on learning-window completion (2–4 h ICE, up to 2 days BEV *(sourced)*).
- **Calibration (`MOD-EN-IBS-SOC`):** capacity, OCV curve, charge efficiency, drift threshold, SOC bounds — chemistry-specific *(assumption)*, CRC-protected.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-02` (SOC drift / integrator fault), `DTC-EN-IBS-06` (profile CRC invalid). UDS `0x22` `lv_soc`, `lv_soh`, `0x31` learning reset RID.

### 6.3 `SWC-EN-IBS-START` — Startability (SOF) and Quiescent-Drain Alarm

**Responsibility:** derive SOF/startability from SOC, SOH, temperature and internal resistance estimate; detect quiescent drain above the sourced ~80 mA standby threshold with staged escalation; publish `startability_ok` and `quiescent_ma`. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Safety-related Application SWC, 100 ms *(illustrative)* cyclic runnable with immediate alarm on persistent drain.  
**Interface contract:** reads `lv_soc`, `lv_soh`, `lv_i`, `lv_temp`, `learning_active`, `data_valid`; writes `startability_ok`, `quiescent_ma`, `drain_alarm`, Dem events.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SOC["lv_soc lv_soh lv_temp"] --> SOF["SOF and cranking margin estimator"]
    I["Qualified lv_i in sleep"] --> Q["Quiescent current averaging 80 mA threshold"]
    CFG["Authenticated battery and vehicle load profile"] --> SOF
    CFG --> Q
    SOF --> OK["startability_ok"]
    Q --> ALM["drain_alarm and quiescent_ma"]
    VALID["data_valid"] --> GATE["Conservative validity gate"]
    OK --> GATE
    ALM --> GATE
    GATE --> OUT["LIN 2.0+ TX to ZCU-RR"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["100 ms startability runnable"] --> B{"data_valid true and learning recent?"}
    B -->|"no"| CON["Conservative startability_ok false and Dem qualification event"]
    B -->|"yes"| C{"SOC SOH and temperature above startability floor?"}
    C -->|"no"| LOW["startability_ok false and shed request"]
    C -->|"yes"| D{"Averaged parked quiescent above 80 mA threshold?"}
    D -->|"yes"| DRN["drain_alarm and escalate at 80-200 / 200-1000 mA"]
    D -->|"no"| HI["startability_ok true"]
    LOW --> OUT["Publish qualified startability and quiescent_ma"]
    DRN --> OUT
    HI --> OUT
    CON --> OUT
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant SOC as "SWC-EN-IBS-SOC"
    participant START as "SWC-EN-IBS-START"
    participant LIN as "LIN 2.0+ Interface"
    participant ZCU as "ZCU-RR Master Gateway"
    participant PWR as "ECU-EN-PWR"
    SOC->>START: "lv_soc lv_soh learning_active"
    START->>START: "Compute SOF and average parked quiescent current"
    alt "Startability low or drain above 80 mA"
        START->>LIN: "startability_ok false drain_alarm true"
        LIN->>ZCU: "LIN response frame"
        ZCU->>PWR: "CAN FD E2E startability_ok false"
        PWR-->>ZCU: "Stage 3 or 4 shed and OTA deferral"
    else "Startability OK"
        START->>LIN: "startability_ok true quiescent_ma"
        LIN->>ZCU: "LIN response frame"
        ZCU->>PWR: "CAN FD E2E BatteryState"
    end
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_soc`, `lv_soh`, `lv_i`, `lv_temp`, `learning_active`, `data_valid`, vehicle load profile.
- **Outputs:** `startability_ok`, `quiescent_ma`, `drain_alarm`, Dem events.
- **Scheduling:** 100 ms *(illustrative)* cyclic; immediate drain alarm on sustained > 80 mA parked current.
- **Calibration (`MOD-EN-IBS-START`):** startability SOC floor, internal-resistance model, quiescent thresholds 80 / 200 / 1000 mA *(sourced)*, dwell debounce *(assumption)*.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-03` (low-voltage prediction error), `DTC-EN-IBS-04` (LIN timeout), `DTC-EN-IBS-07` (quiescent-drain alarm). UDS `0x22` `startability_ok`, `quiescent_ma`.

### 6.4 `SWC-EN-IBS-DIAG` — Diagnostics, UDS/Dem, LIN/CAN E2E & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, LIN checksum/timeout and CAN FD E2E/SecOC fault aggregation, and authenticated battery-profile storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Diagnostics/Com SWC on sensor MCU plus gateway-side Dem/Dcm proxy on `ZCU-RR`.  
**Interface contract:** consumes LIN/E2E/SecOC/CRC statuses; provides Dem events, DID/RID handlers and authenticated battery-profile buffers.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PDU["LIN and CAN FD and DoIP diagnostic PDU"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E profile write"]
    DCM --> RID["0x31 shunt and learning self-test"]
    LIN["LIN checksum and timeout status"] --> AGG["Fault aggregator and debounce"]
    E2E["E2EXf and SecOC error status"] --> AGG
    CRC["Battery profile CRC and version"] --> AGG
    AGG --> DEM["Dem event memory and freeze frame"]
    DEM --> DCM
    DID --> CFG["Authenticated config store"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or network event"] --> B{"UDS write or RID request?"}
    B -->|"yes"| C{"0x29 or 0x27 authentication passed?"}
    C -->|"no"| D["NRC 0x33 and security event"]
    C -->|"yes"| E{"CRC and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-IBS-06"]
    E -->|"yes"| G["Apply profile or run RID"]
    B -->|"no"| H{"LIN E2E SecOC or CRC failure?"}
    H -->|"yes"| I["Report Dem event and set data_valid false"]
    H -->|"no"| J["Refresh DID snapshot"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "Dcm and Dem"
    participant DIAG as "SWC-EN-IBS-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and battery DID"
    DIAG-->>DCM: "lv_soc lv_i lv_temp startability_ok quiescent_ma"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E battery profile write"
    DIAG->>CFG: "Verify CRC and monotonic version"
    alt "CRC valid"
        CFG-->>DIAG: "Stored"
        DCM-->>TST: "Positive response"
    else "CRC invalid or downgrade"
        DIAG->>DCM: "Reject and report DTC-EN-IBS-06"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, LIN checksum/timeout statuses, E2E/SecOC error statuses, calibration CRC/version.
- **Outputs:** Dem events and freeze frames, DID values, RID results, authenticated battery-profile buffers.
- **Scheduling:** event-driven diagnostics plus 100 ms *(illustrative)* cyclic DID snapshot.
- **Failure modes / DTC/UDS:** `DTC-EN-IBS-04` (LIN timeout), `DTC-EN-IBS-06` (profile CRC invalid), `DTC-EN-IBS-08` (E2E/SecOC loss). UDS `0x27` SecurityAccess and `0x29` Authentication per ISO 14229-1:2026 are distinct mechanisms; `0x29` is preferred for authenticated diagnostic access.

### 6.5 SWE.4 code-level safety pattern (ASIL-B qualified-data validity guard)

Static allocation, qualified-data validity flag, bounded integration and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-IBS-002`, illustrative). The `IBS_REST_STANDBY_MA` constant is sourced from public IBS service data; the SOC floor is *(assumption)*:

```c
/* SWE.4: ECU-EN-IBS data-validity and startability guard (illustrative skeleton) */
#include "En_IbsTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define IBS_REST_STANDBY_MA  80U    /* public IBS service bulletin threshold */
#define IBS_SOC_FLOOR_PCT    30U    /* (assumption) pending OEM startability calibration */
#define IBS_DATA_OK          0x5A5AU

static uint16 ibs_valid_a;          /* dual validity storage */
static uint16 ibs_valid_b;
static uint32 ibs_fault_latch;

Std_ReturnType En_Ibs_QualifyState(const uint8 *p_payload, uint16 payload_len,
                                   uint16 soc_pct, uint16 quiescent_ma,
                                   uint16 afe_fault, uint16 lin_ok,
                                   uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    ibs_valid_a = 0U;
    ibs_valid_b = 0xFFFFU;           /* default safe: data invalid */
    if ((p_payload == NULL_PTR) || (payload_len != IBS_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U) || (afe_fault != 0U) || (lin_ok == 0U)) {
        ibs_fault_latch |= IBS_F_AFE_OR_LIN_OR_CFG;
        (void)Dem_SetEventStatus(IBS_DTC_QUALIFICATION, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Ibs_E2EConfig, p_payload, &e2e_st);
    if (e2e_st.State != E2E_P01STATUS_OK) {
        ibs_fault_latch |= IBS_F_E2E;
        (void)Dem_SetEventStatus(IBS_DTC_E2E, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((soc_pct < IBS_SOC_FLOOR_PCT) || (quiescent_ma > IBS_REST_STANDBY_MA)) {
        ibs_fault_latch |= IBS_F_STARTABILITY;
        (void)Dem_SetEventStatus(IBS_DTC_STARTABILITY, DEM_EVENT_STATUS_FAILED);
        /* data remains valid, but startability_ok must be false */
    }
    ibs_fault_latch = 0U;
    ibs_valid_a = IBS_DATA_OK;       /* dual-inverted validity storage */
    ibs_valid_b = (uint16)(~ibs_valid_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-IBS-01` | Shunt open/short, ADC saturation or AFE plausibility fault | `INT` | Shunt voltage range and dual-reference plausibility *(illustrative)* | `data_valid false`; conservative voltage-based shedding | `0x19`, `0x22` `lv_i`, `0x31` shunt self-test |
| `DTC-EN-IBS-02` | Current-integrator drift / SOC out of bounds | `SOC`, `INT` | SOC bound and learning-window delta check | Conservative SOC bounds and Dem learning event | `0x19`, `0x22` `lv_soc`, `0x31` learning reset |
| `DTC-EN-IBS-03` | Low-voltage startability prediction error | `START` | SOC/SOH/temperature vs measured voltage under load *(assumption)* | `startability_ok false` and OTA/EVSE deferral | `0x19`, `0x22` `startability_ok`, `lv_sof` |
| `DTC-EN-IBS-04` | LIN 2.0+ checksum error or response timeout | `DIAG`, `START` | LIN frame checksum and master timeout | `ZCU-RR` marks CAN FD data stale within 100 ms *(illustrative)* | `0x19`, `0x22` `data_valid` |
| `DTC-EN-IBS-05` | Battery temperature sensor plausibility fault | `INT` | Temperature range/slope vs battery model *(assumption)* | Qualified data invalid; conservative SOF | `0x19`, `0x22` `lv_temp` |
| `DTC-EN-IBS-06` | Battery profile / variant config CRC invalid or downgraded | `DIAG`, `SOC` | CRC + monotonic version check | Conservative SOC bounds; inhibit OTA/learning approval | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-IBS-07` | Quiescent-drain alarm (80 / 200 / 1000 mA escalation) | `START` | Averaged parked current vs [public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) thresholds | `startability_ok false` and staged shed request | `0x19`, `0x22` `quiescent_ma` |
| `DTC-EN-IBS-08` | E2E / SecOC / CAN FD gateway authentication failure | `DIAG` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Consumer treats BatteryState as untrusted and sheds conservatively | `0x19`, `0x28` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-IBS` confirming ASIL-B allocation, FTTI < 100 ms *(illustrative)* and proof that critical-rail retention does not depend on IBS or LIN availability.
2. Battery chemistry OCV curve, rated capacity, internal-resistance/SOF model and SOC/SOH drift thresholds *(assumption)*; published IBS sensor capability supports up to 500 Ah battery capacity and starter/gel/AGM chemistries.
3. Vehicle-level parked quiescent budget allocation against the ~80 mA standby threshold and 80–200 / 200–1000 mA escalation bands *(sourced)*; < 0.1 W local sensor contribution *(assumption)*.
4. LIN 2.0+ master schedule on `ZCU-RR`, response timeout and E2E/SecOC freshness synchronization boundary with `ECU-SY-HSM`.
5. Mapping from `DTC-EN-IBS-01..08` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-04 jump start, E-11 start pulses, E-15 reverse polarity and E-19 quiescent current versus ISO 16750-2 pulse set for battery-terminal mounting *(assumption)*.
7. Service-learning procedure alignment: 2–4 h quiescent window (−500 mA to +50 mA), BEV/external-charger cases up to 2 days, and diagnostic `0x31` learning reset policy.

---

## Reality Cross-Check

- **IBS hardware envelope is production-verified.** [Public IBS technical overview](https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/) and [IBS brief](https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf) (accessed 2026-12-26) report 6–18 V / 6–16.5 V operating range, 68 µΩ nominal shunt, ±175 A permanent / 1500 A peak current, 10 mA operating current, <= 200 µA quiescent (<= 120 µA sleep variant), −40 °C to +105 °C, IP6K9K, LIN 2.0+, defined charge controller 18 V / 60 min, jump start 27 V / 1 min and load dump 35 V / 400 ms, plus ECE R10 approval. This validates `ECU-EN-IBS` sensing and LIN architecture while confirming that shunt must sit in the full battery load path.
- **Vehicle-level rest-state monitoring governs parked policy.** [Public IBS service bulletin](https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf) (accessed 2026-12-26) gives the −500 mA to +50 mA quiescent learning window over 2–4 hours (up to 2 days for external-charger or BEV cases) and [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §4 cites the ~80 mA standby threshold with 80–200 mA and 200–1000 mA escalation. The 01c per-ECU quiescent assumptions (< 0.02–0.5 W) must therefore be replaced by an allocated vehicle-level budget (`G-D6-08`).
- **LV 124 vs ISO 16750-2 are distinct qualification sets.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) defines Code A 6–16 V supply, 18 V / 400 ms transient overvoltage, clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms) and 4.7 reverse polarity; [public LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms, functional status B for safety-related components, plus E-19 quiescent current and E-15 reverse polarity (accessed 2026-12-26). Because the IBS is directly connected to KL30 and the negative terminal, both sets and the published 18 V / 60 min, 27 V / 1 min and 35 V / 400 ms component profiles must be reconciled in the OEM qualification plan. Passing ISO 16750-2 does not imply LV 124 compliance.
- **ISO 26262 scope and safety placement.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) supplies the HARA/Safety Goal chain for malfunctioning E/E behaviour that produces an erroneous `startability_ok`. `ECU-EN-IBS` is a G2 sensor: it predicts startability for `ECU-EN-PWR` but never directly disconnects `PWR-LV-CRITICAL`, which remains protected by `ECU-EN-DCDC`, `ECU-EN-EFUSE` and `ECU-SY-SAFE`.
- **Contradictions and calibration gaps.** (1) The master catalogue lists `ECU-EN-IBS` on `ZCU-RR` with `LIN, CAN FD`; real IBS devices attach to the battery negative terminal as LIN slaves, so CAN FD publication is a `ZCU-RR` gateway responsibility, not an on-sensor bus. (2) ASIL-B and FTTI < 100 ms are *(illustrative)* pending OEM HARA. (3) The < 0.1 W local quiescent target is *(assumption)*; the sourced <= 200 µA / <= 120 µA sleep current is component-level, not vehicle-level. (4) Every numeric threshold other than the cited sourced values remains *(illustrative)* or *(assumption)*.

---

## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (HARA, Safety Goals): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level: https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS), `0x27` SecurityAccess and `0x29` Authentication: https://www.iso.org/standard/88226.html (accessed 2026-12-26)
- ISO 17987 — Road vehicles — Local Interconnect Network (LIN): https://www.iso.org/standard/63696.html (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (EUR-Lex 2024/1960) — Software updates and SUMS, in force 2026-06-04: https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump, E-15 reverse polarity, E-19 quiescent current: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- Public IBS technical overview — shunt topology, 68 µΩ, ±175 A / 1500 A, LIN 2.0+, <= 200 µA quiescent, SOC/SOH/SOF: https://www.hella.com/techworld/en/technical/sensors-and-actuators/intelligent-battery-sensor-ibs-design-function-and-diagnostics/ (accessed 2026-12-26)
- Public IBS brief — 6–16.5 V, 18 V / 60 min charge controller, 27 V / 1 min jump start, 35 V / 400 ms load dump, <= 120 µA sleep variant: https://www.hella.com/soe/assets/documents_global/10040043a_AM0.pdf (accessed 2026-12-26)
- Public IBS service bulletin — rest-state quiescent learning window and 80 mA standby escalation thresholds: https://static.nhtsa.gov/odi/tsbs/2025/MC-11013171-0002.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ETransformer R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)

