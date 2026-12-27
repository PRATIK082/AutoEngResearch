# ECU-EN-BTHERM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-btherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md).

## 1. ECU working concept, placement gates and envelope

### 1.1 Working concept

`ECU-EN-BTHERM` is the battery-loop guardian in the D6 integrated thermal management architecture. It acquires cell temperature and rate-of-rise indicators from `ECU-PT-BMS`, battery coolant inlet/outlet temperature and coolant flow from `ECU-EN-COOLP`, and insulation/de-energization state from the HV edge (`ECU-PT-HV-JB`, `ECU-EN-CCM`). It commands battery-pump speed and multi-port valve position through `ECU-EN-COOLP` and requests chiller capacity from `ECU-EN-HEAT`, while publishing charge/discharge derate ceilings to `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-V2L` and `ECU-EN-REGEN`.

Its safety reason d'etre is **thermal-runaway precursor mitigation**: detection of abnormal cell temperature, temperature rise rate, cell-voltage drop or related indicators, followed by maximum battery cooling, power derate, occupant warning and — on escalation — a hard-wired HV shutdown request via `ECU-SY-SAFE`. [UN Regulation No. 100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) paragraph 6.14.1 explicitly names temperature, temperature rise rate, SOC, voltage drop and electrical current as parameters for indicating a thermal event, and paragraph 6.15 addresses thermal propagation (accessed 2026-12-26). [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) adds thermal-incident protection and notes that degraded coolant can reduce insulation resistance (accessed 2026-12-26), so coolant leaks and isolation loss are coupled hazards, not independent faults.

The control concept has two tiers. **Fast local loop (G1):** an ASIL-D safety MCU class *(illustrative)* executes a 10 ms *(illustrative)* precursor and pump/valve command cycle with E2E-protected CAN FD supervision and a direct hard-wired escalation line to `ECU-SY-SAFE` that does not depend on `ECU-EN-TSUP` or any HPC partition. **Supervisory loop (G3):** `ECU-EN-TSUP` publishes loop priority and capacity advisories over SOME/IP; `SWC-EN-BTH-LOOP` consumes them only as bounded, plausibility-checked setpoints. If the HPC advisory disappears, the local actuator fallback keeps battery cooling at a safe minimum.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-BTHERM` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** Thermal-runaway precursor detection, pump/valve fail-safe and hard-wired HV shutdown request must meet FTTI < 20 ms *(illustrative)* with no Ethernet or HPC dependency. | Retained on `EDGE-LOCAL`; safety monitoring and escalation are ECU-local. |
| `G2` | **Local actuation delegated, sensing supervised.** `ECU-EN-COOLP` (ZCU) drives pump PWM and valve end-stops; `ECU-EN-BTHERM` supplies the cooling demand and checks flow plausibility. | Regional actuation stays in the zone; battery-loop safety arbitration stays at the HV edge. |
| `G3` | **Advisory centralisation only.** `ECU-EN-TSUP` on `HPC-CENTRAL` arbitrates cross-loop priority (battery > HV electronics > cabin > solar *(assumption)*) over SOME/IP. | Consumed as bounded setpoints with E2E/SecOC and local fallback; never the sole precursor trip path. |
| `G4` | **Shared independent supervision.** Hard-wired thermal-event escalation to `ECU-SY-SAFE`, `ECU-PT-BMS` and `ECU-PT-HV-JB`; dual-inverted cooling-enable storage in the ECU. | Independent safety monitor can request HV shutdown and maximum cooling even if the primary MCU fails. |
| `G5` | **Certified algorithm retention.** A validated precursor detector and thermal derate map are retained on dedicated hardware to avoid recertification on migration *(assumption)*. | Maps and thresholds are CRC-protected, versioned and A/B staged per `REQ-EN-BTH-CFG-002`. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host | `EDGE-LOCAL` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row |
| SoC / compute class | `S32K3` class ASIL-D safety MCU *(illustrative)* with lockstep core, independent safety monitor, redundant ADC and hard-wired safe-state output | Generic class only; catalogue states `S32K3`, no part number mandated |
| Stack | AUTOSAR Classic Platform (CP), CAN FD with E2E and SecOC, LIN/PWM actuator gateway via `ECU-EN-COOLP`, UDS ISO 14229 over ISO 15765-2 / DoIP, Dem/Dcm, SOME/IP advisory reception | [D6 domain](../domains/06-energy-charging-thermal.md) §6; [AUTOSAR CP E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 |
| Thermal sensing | Cell temperature and dT/dt from `ECU-PT-BMS`; coolant inlet/outlet temperature; coolant flow; coolant level / leak plausibility | [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 parameter list accessed 2026-12-26 |
| Coolant-loop envelope | Nominal battery-loop flow around the 1.5–3.5 L/min study window with 2.5 L/min balanced point *(illustrative, study-specific)*; pump command 0–100% duty *(illustrative)* | [R290 plate heat exchanger / BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955) accessed 2026-12-26 via [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.6 |
| Thermal / derate | Cell and coolant derate ceilings chemistry-dependent *(assumption)*; linear pump/derate response above calibrated coolant ceiling; precursor escalation on rise-rate and voltage-drop trip | Priority and 65 C derate in 01c are *(assumption)* / *(illustrative)* per [G-D6-07](../web-evidence/06-energy-charging-thermal.md) |
| Timing / safety | Precursor and command cycle 10 ms *(illustrative)* with WCET <= 2 ms *(illustrative)*; FTTI < 20 ms *(illustrative)*; CAN FD signal timeout <= 50 ms *(illustrative)* | D6 `REQ-EN-PER-001/002`, `REQ-EN-SAF-001` |
| Diagnostics / security | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`/`0x29`, `0x2E`, `0x31`; E2E CRC + counter on CAN FD; SecOC MAC + freshness on safety PDUs; authenticated calibration CRC | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26 |
| LV electrical / EMC | ISO 16750-2 Code A 6–16 V, transient overvoltage 18 V / 400 ms and load dump 4.6.4; OEM LV 124 E-series reconciliation *(assumption)*; UN R10 07-series immunity | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; battery-loop cooling during drive and DC fast-charge preconditioning *(assumption)* | High-flow fast-charge map; chiller request to `ECU-EN-HEAT` |
| `VAR-PSUV-001` | Enabled; battery cooling retained during V2L/V2G export and high auxiliary load *(assumption)* | Export derate ceiling handshake with `ECU-EN-V2L`; nozzle/valve map variant |
| `VAR-CVAN-001` | Enabled; commercial-duty thermal profile and optional 24 V LV supply *(assumption)* | ISO 16750-2 Code E–H electrical qualification; flow/valve calibration variant |

### 1.5 ECU placement and cooling-loop block architecture

Traces `SYS-EN-BTH-001`, `ARCH-EN-HW-001`, `REQ-EN-IF-002`, `REQ-EN-SAF-001`.

```mermaid
flowchart LR
    subgraph BMS["Battery and HV Edge EDGE-LOCAL"]
        CELL["ECU-PT-BMS Cell Temperature and Voltage"]
        HVJB["ECU-PT-HV-JB Contactors and HVIL"]
        SAFE["ECU-SY-SAFE Hardwired Supervisor"]
    end
    subgraph ECU["ECU-EN-BTHERM EDGE-LOCAL G1"]
        ACQ["Analog and CAN FD Acquisition"]
        PREC["SWC-EN-BTH-PRECURSOR"]
        LOOP["SWC-EN-BTH-LOOP"]
        DER["SWC-EN-BTH-DERATE"]
        DIAG["SWC-EN-BTH-DIAG"]
        MON["Independent Safety Monitor"]
    end
    subgraph ACT["Actuation G2 and Supervision G3"]
        COOLP["ECU-EN-COOLP Pump and Multi-Port Valve"]
        HEAT["ECU-EN-HEAT Chiller and Refrigerant Loop"]
        TSUP["ECU-EN-TSUP Thermal Supervisor HPC"]
        CANFD["CAN FD Bus E2E and SecOC"]
    end
    subgraph LOAD["Derate Consumers"]
        BMSL["ECU-PT-BMS Charge and Discharge Limits"]
        OBC["ECU-EN-OBC"]
        V2L["ECU-EN-V2L"]
        REG["ECU-EN-REGEN"]
    end
    CELL -->|"cell_t_max dT/dt and cell_v_drop"| ACQ
    COOLP -->|"coolant_in_t coolant_out_t coolant_flow"| ACQ
    ACQ --> PREC
    ACQ --> LOOP
    PREC -->|"Precursor level and escalation"| MON
    MON -->|"Hardwired thermal event request"| SAFE
    SAFE -->|"Hardwired HV shutdown"| HVJB
    LOOP -->|"Pump duty and valve setpoint"| COOLP
    LOOP -->|"Chiller capacity request"| HEAT
    DER -->|"Thermal derate ceiling"| CANFD
    CANFD --> BMSL
    CANFD --> OBC
    CANFD --> V2L
    CANFD --> REG
    TSUP -->|"SOME/IP loop priority advisory"| DIAG
    DIAG --> LOOP
    DIAG --> DER
    DIAG --> PREC
```

### 1.6 Signal path, redundancy and local actuator fallback topology

Traces `REQ-EN-BTH-SAF-001..003`, `REQ-EN-BTH-IF-001..003`, `G-D6-07`.

```mermaid
flowchart TD
    P["Cell temp rise rate voltage drop and coolant flow"] --> V{"Dual-channel plausibility and E2E OK?"}
    V -->|"no"| F["Fail-silent: hold safe cooling demand and log Dem event"]
    V -->|"yes"| C{"Precursor threshold exceeded?"}
    C -->|"no"| N["Normal closed-loop pump and valve control"]
    C -->|"yes"| E1["Level 1: maximum battery cooling and power derate"]
    E1 --> E2{"Rise rate or temperature still escalating?"}
    E2 -->|"yes"| E3["Level 2: hardwired thermal event to ECU-SY-SAFE"]
    E3 --> S["HV contactors open via independent G4 path"]
    E2 -->|"no"| R["Recover with hysteresis and BMS confirmation"]
    N --> HPC{"SOME/IP advisory from ECU-EN-TSUP valid?"}
    HPC -->|"no"| FB["Local fallback: minimum safe battery cooling"]
    HPC -->|"yes"| N
    FB --> N
    R --> N
    F --> S
```

---
