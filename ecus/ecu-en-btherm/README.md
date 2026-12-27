# ECU-EN-BTHERM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-btherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md).

# ECU-EN-BTHERM — Battery Thermal Loop ECU Deep Dossier

**Canonical ID:** `ECU-EN-BTHERM` (`DERIVED`) · **Canonical name:** Battery Thermal Loop ECU · **Domain:** D6 Energy, Charging & Thermal  
**Host:** `EDGE-LOCAL` · **SoC class:** `S32K3` · **Stack:** `CAN FD` · **Safety:** `ASIL-D` · **Placement:** `EDGE`  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date / access date:** 2026-12-26  
**Input provenance:** `DERIVED` from [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row, [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6 and [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) §2.6; no direct `USER-##` or `WEB-A##` entry.  
**Parent links:** [D6 domain](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

**Calibration rule:** every ASIL, FTTI, cadence, temperature, flow, resistance, power and threshold figure not quoted verbatim from a cited public standard is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, cell chemistry and coolant-loop design. All safety claims are engineering derivations, not certified items.

---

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

## 2. Use cases

| Use case | Trigger and preconditions | Participants | Expected outcome | Linked scenarios |
|---|---|---|---|---|
| `UC-EN-BTH-001` Battery-loop temperature regulation during drive and DC fast charge | DC fast-charge route or high load; coolant pump and valve operational *(illustrative)* | `ECU-EN-BTHERM`, `ECU-PT-BMS`, `ECU-EN-COOLP`, `ECU-EN-HEAT` | Cell temperature held inside charge-acceptance window; pump/valve setpoints bounded and flow-plausible | `SCN-EN-DC-002`, `SCN-EN-THM-010` |
| `UC-EN-BTH-002` Thermal-runaway precursor detection and derate | Cell temperature, rise rate or voltage drop crosses calibrated precursor threshold *(illustrative)*; [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 parameters | `ECU-EN-BTHERM`, `ECU-PT-BMS`, `ECU-EN-TSUP`, `ECU-EN-COOLP` | Maximum coolant flow, charge/discharge derate ceilings, occupant warning via cluster/HPC | `SCN-EN-TRM-011` |
| `UC-EN-BTH-003` Hard-wired thermal-event escalation to HV shutdown | Precursor escalation or independent monitor trip; FTTI < 20 ms *(illustrative)* | `ECU-EN-BTHERM`, `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ECU-PT-BMS` | Contactors opened on independent hard-wired path, DTC latched, minimum-risk state | `SCN-EN-TRM-011` |
| `UC-EN-BTH-004` Coolant leak, pump stall or flow-loss mitigation | `coolant_flow` below floor or pump stall reported by `ECU-EN-COOLP` *(illustrative)* | `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-EN-DCDC`, `ECU-SY-SAFE` | Derate, isolation plausibility check (coolant degradation per ISO 6469-3), controlled shutdown if isolation below floor | `SCN-EN-TRM-011`, `SCN-EN-THM-010` |
| `UC-EN-BTH-005` Cross-loop thermal conflict arbitration during cabin heating | Simultaneous battery fast-charge cooling and cabin heating demand; SOME/IP advisory from `ECU-EN-TSUP` | `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-HEAT`, `ECU-BD-CLIM-Z` | Deterministic priority with local actuator fallback if HPC arbitration is lost | `SCN-EN-THM-010` |
| `UC-EN-BTH-006` Sensor plausibility and E2E/SecOC loss handling | Corrupted CAN FD signal, stale BMS temperature or LIN actuator timeout *(illustrative)* | `ECU-EN-BTHERM`, `ECU-PT-BMS`, `ECU-EN-COOLP`, `ECU-SY-SAFE` | Fail-silent to safe cooling demand, no spurious derate-induced unsafe control, Dem event logged | `SCN-EN-THM-010` |
| `UC-EN-BTH-007` Diagnostics, calibration and workshop coolant-loop test | Service tool connected via DoIP/CAN FD; `0x29` Authentication or `0x27` SecurityAccess unlocked | `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `Dem`/`Dcm` | `0x19` freeze frame, `0x22` DID read, `0x31` pump/valve actuation RID, CRC-checked calibration write | `SCN-EN-TRM-011` |

---

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-BTHERM` shall regulate battery coolant flow and multi-port valve position to hold cell temperature inside the BMS-defined charge/discharge window whenever HV is available and no inhibit is latched. | Cell life, charge acceptance, thermal safety | ASIL-D *(illustrative)* / P0 | [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-003`, `UC-EN-002`, `UC-EN-011`; `ECU-EN-BTHERM` | HIL coolant-loop thermal sweep (`STP-EN-BTH-SYS2`) | `SCN-EN-DC-002`, `SCN-EN-THM-010` |
| `REQ-EN-BTH-FUN-002` | SYS.1 / SWE.1 | `SWC-EN-BTH-PRECURSOR` shall monitor cell temperature, temperature rise rate, cell-voltage drop and coolant-flow plausibility and classify precursor severity levels 0..2. | UN R100 thermal-event indication parameters | ASIL-D *(illustrative)* / P0 | [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 accessed 2026-12-26; `UC-EN-011` | FTA and HIL precursor injection (`ATP-EN-BTH-SYS1`, `STP-EN-BTH-SYS2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-FUN-003` | SYS.2 / SWE.1 | `SWC-EN-BTH-DERATE` shall publish bounded charge/discharge and export derate ceilings to `ECU-PT-BMS`, `ECU-EN-OBC`, `ECU-EN-V2L` and `ECU-EN-REGEN` on precursor, overtemperature or coolant-loss detection. | Coordinated power reduction across energy consumers | ASIL-D *(illustrative)* / P0 | `REQ-EN-FUN-003`; `MOD-EN-BTH-DERATE` | HIL derate propagation and ceiling audit (`ITP-EN-BTH-SWE2`) | `SCN-EN-TRM-011`, `SCN-EN-THM-010` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-PER-001` | SWE.1 / SWE.2 | Precursor evaluation and pump/valve command runnables shall execute at 10 ms *(illustrative)* with WCET <= 2 ms *(illustrative)* on the dedicated core. | Deterministic detection of fast temperature rise | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002`; `ARCH-EN-SW-BTH` | WCET measurement and scheduling trace (`ITP-EN-BTH-SWE2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-PER-002` | SYS.2 / HWE | Precursor detection plus hard-wired thermal-event escalation to `ECU-SY-SAFE` shall complete within FTTI < 20 ms *(illustrative)* without Ethernet or HPC involvement. | G1 hard real-time safety loop | ASIL-D *(illustrative)* / P0 | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `REQ-EN-PER-001`, `REQ-EN-SAF-001` | HIL fault-injection timing capture (`STP-EN-BTH-SYS2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-PER-003` | SYS.2 / SWE.2 | CAN FD E2E check, SecOC verification and safe-state fallback on safety-relevant signals shall complete within one 10 ms *(illustrative)* control cycle with timeout <= 50 ms *(illustrative)*. | Stale-command protection on BMS and actuator signals | ASIL-D *(illustrative)* / P0 | [AUTOSAR CP E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26; `REQ-EN-IF-002` | E2E corruption and bus-loss injection (`ITP-EN-BTH-SWE2`) | `SCN-EN-THM-010` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent failure to mitigate a thermal-runaway precursor or an unsafe coolant/derate command caused by malfunctioning E/E behaviour; safe state = maximum battery cooling, derate ceiling to zero power and hard-wired thermal-event request to `ECU-SY-SAFE` for HV contactor opening. | HARA: thermal hazard caused by E/E malfunction; electric shock from coolant-isolation degradation | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14/§6.15 accessed 2026-12-26; `REQ-EN-SAF-001` | FTA/FFI + dual-fault HIL injection (`ATP-EN-BTH-SYS1`, `STP-EN-BTH-SYS2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-SAF-002` | SYS.2 / HWE | The precursor monitor and independent safety monitor shall use dual-inverted cooling-enable storage (`enable_a` / `enable_b`) and a hard-wired thermal-event line so a single stuck bit or monitor fault cannot suppress escalation. | Random hardware fault control, FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-BTH-SWE4`, `STP-EN-BTH-HWE`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-SAF-003` | SWE.1 / SWE.3 | On coolant leak or flow loss, `SWC-EN-BTH-LOOP` shall request an HV isolation plausibility check and inhibit cooling pump/valve commands if isolation resistance falls below the class-B2 floor of >= 100 Ohm/V DC (and >= 500 Ohm/V AC when connected AC/DC buses require it). | Coolant degradation can reduce HV insulation | ASIL-D *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) §6.3.2.1 note 1 and [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) accessed 2026-12-26 | Isolation-resistor injection bench and HIL (`STP-EN-BTH-HWE`) | `SCN-EN-TRM-011` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-SEC-001` | SYS.2 / SWE.1 | Safety-relevant CAN FD PDUs to and from `ECU-EN-BTHERM` shall carry SecOC MAC with freshness counter; failed authentication shall be reported to Dem and treated as untrusted data that forces safe cooling demand. | Prevent spoofed cell temperature or false cooling shutdown | SEC / ASIL-D *(illustrative)* / P0 | [AUTOSAR CP SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26; `REQ-EN-SEC-003` | SecOC negative test and fuzzing (`ITP-EN-BTH-SWE2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-SEC-002` | SWE.1 / SWE.2 | Diagnostic write services (`0x2E` calibration, `0x31` pump/valve routine control) shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response; no private key material shall be exposed via DID reads. | Protect precursor thresholds and diagnostic privilege | SEC / P0 | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Diagnostic auth negative test (`ITP-EN-BTH-SWE2`) | `SCN-EN-THM-010` |
| `REQ-EN-BTH-SEC-003` | SWE.1 / SWE.2 | OTA staging of thermal maps and ECU firmware shall use A/B slots with signature verification, rollback on boot failure and anti-downgrade; a CRC-invalid precursor map shall inhibit normal cooling control and default to safe cooling. | UN R156 01 series SUMS safe update | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-004`, `REQ-EN-BTH-CFG-002` | OTA fault-injection campaign (`STP-EN-BTH-SYS2`) | `SCN-EN-THM-010` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-DIA-001` | SWE.1 / SWE.3 | The ECU shall report latched precursor, flow-loss, sensor-plausibility and E2E/SecOC events to Dem with UDS `0x19` ReadDTCInformation, freeze frame (`cell_t_max`, `dT/dt`, `coolant_in_t`, `coolant_flow`, `iso_res_ohm_per_v`) and occurrence counter. | Field diagnosability and thermal-event forensics | ASIL-B *(illustrative)* / P0 | [AUTOSAR CP Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-BTH-SWE2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-DIA-002` | SWE.1 / SWE.2 | Diagnostic access over DoIP/CAN shall expose `0x22` DID reads for `cell_t_max`, `cell_tr_rate`, `coolant_in_t`, `coolant_out_t`, `coolant_flow`, `pump_duty`, `valve_pos`, `derate_ceiling`, `prec_level`, `iso_res_ohm_per_v` and `0x31` RID for pump/valve self-test. | Workshop and end-of-line thermal-loop validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-BTH-SYS2`) | `SCN-EN-THM-010` |
| `REQ-EN-BTH-DIA-003` | SWE.1 / SWE.3 | Precursor level 1 and level 2 shall be distinct DTCs with separate debounce counters and freeze frames, distinguishing sensor plausibility faults from verified thermal events. | Root-cause isolation and warranty analysis | ASIL-B *(illustrative)* / P1 | `DTC-EN-BTH-01..08` (Section 7); `REQ-EN-DIA-003` | Channel-level injected fault test (`UTP-EN-BTH-SWE3`) | `SCN-EN-TRM-011` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select cell chemistry derate curves, pump map, valve topology and coolant-loop capacity from authenticated config items. | Chemistry- and topology-dependent thermal limits | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md); [G-D6-07](../web-evidence/06-energy-charging-thermal.md) | Variant matrix build and HIL smoke test (`STP-EN-BTH-SYS2`) | `SCN-EN-DC-002`, `SCN-EN-V2L-005` |
| `REQ-EN-BTH-CFG-002` | SWE.1 / SWE.2 | Variant coding and precursor calibration shall be stored with CRC and monotonic version; invalid, mismatched or downgraded calibration shall force safe cooling demand and set `DTC-EN-BTH-07` *(illustrative)*. | Prevent unsafe calibration after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-BTH-SEC-003` | Calibration corruption injection (`UTP-EN-BTH-SWE4`) | `SCN-EN-THM-010` |
| `REQ-EN-BTH-CFG-003` | SYS.2 / HWE | Hardware strapping or authenticated config shall select the coolant sensor type, pump PWM frequency and valve channel count for the target variant. | Prevent actuator mismatch and undetected flow loss | ASIL-B *(illustrative)* / P0 | `ARCH-EN-HW-001`; `REQ-EN-CFG-003` | Config/strapping mismatch bench test (`STP-EN-BTH-HWE`) | `SCN-EN-THM-010` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-IF-001` | SYS.2 / SWE.2 | CAN FD signals `cell_t_max`, `cell_tr_rate`, `coolant_in_t`, `coolant_out_t`, `coolant_flow`, `prec_level`, `derate_ceiling`, `pump_duty`, `valve_pos` shall carry E2E CRC + sequence counter and timeout supervision *(illustrative)*. | Detect corrupted or stale safety-relevant signals | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2EXf SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-BTH-SWE2`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-IF-002` | SYS.2 / HWE | Hardware interfaces shall include redundant coolant-temperature ADC inputs, flow sensor input, CAN FD transceiver, local PWM/LIN actuator gateway to `ECU-EN-COOLP`, and a hard-wired thermal-event line to `ECU-SY-SAFE`. | Physical sensing and independent G4 escalation | ASIL-D *(illustrative)* / P0 | `ARCH-EN-HW-001`; `REQ-EN-IF-001` | Pin-level HIL and fault-injection bench (`STP-EN-BTH-HWE`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-IF-003` | SYS.2 / SWE.2 | `ECU-EN-BTHERM` shall consume SOME/IP `LoopPriority` and `ThermalCapacity` advisories from `ECU-EN-TSUP` via the zonal gateway with signal-to-service translation, local plausibility bounds and safe-cooling fallback on loss. | Zonal-to-HPC middleware interoperability without G1 dependence | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; [D6 domain](../domains/06-energy-charging-thermal.md) §3.7 | SOME/IP-SD and translator conformance (`ITP-EN-BTH-SWE2`) | `SCN-EN-THM-010` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-BTH-ENV-001` | HWE / SYS.2 | Control electronics shall withstand ISO 16750-2 Code A 6–16 V, transient overvoltage 18 V / 400 ms and load-dump pulse 4.6.4 without uncontrolled reset of pump/valve command or suppression of the hard-wired thermal-event line; OEM LV 124 E-series mapping *(assumption)*. | Automotive electrical transient robustness | ASIL-B / ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-BTH-HWE`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-ENV-002` | HWE / SYS.2 | The ECU and actuator harness shall satisfy UN R10 07-series conducted and radiated emission and immunity requirements in drive and charging modes. | Type-approval EMC | QM / ASIL-D *(illustrative)* / P0 | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | UN R10 EMC chamber test (`STP-EN-BTH-HWE`) | `SCN-EN-THM-010` |
| `REQ-EN-BTH-ENV-003` | HWE / SYS.2 | Hardware in the HV bay shall meet ISO 16750-4 climatic loads for its mounting location, including coolant exposure, high-temperature storage and thermal shock *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-004` | Climatic and coolant-ingress chamber qualification (`STP-EN-BTH-HWE`) | `SCN-EN-TRM-011` |
| `REQ-EN-BTH-ENV-004` | HWE | Parked quiescent equivalent draw shall stay below 0.1 W *(assumption)* while retaining thermal-event wake capability. | Parked startability budget | QM / P2 | `REQ-EN-PER-004`; [G-D6-08](../web-evidence/06-energy-charging-thermal.md) | Sleep/wake current bench measurement (`STP-EN-BTH-HWE`) | `SCN-EN-PWR-009` |

---

## 4. V-Model chain and paired test artefacts

Development (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) and test (`ATP`, `STP`, `ITP`, `UTP`) artefacts are paired 1:1 under the Spec Kit + `spec-kit-v-model` schema; local toolchain directories are referenced only as plain code (`spec-kit-v-model`, `.opencode/`, `.specify/`), never as links.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-BTH-DOM-001`, `HAZ-EN-BTH-001` | Battery thermal policy, UN R100 §6.14/§6.15 thermal-event envelope, ISO 6469-3 thermal-incident protection, variants `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` | `ATP-EN-BTH-DOM-001` | Vehicle acceptance: precursor warning, thermal propagation mitigation, coolant-isolation compliance | `ECU-EN-BTHERM`, `ECU-PT-BMS`, `ECU-EN-TSUP` | G0->G1 |
| `SYS.1` | `REQ-EN-BTH-SYS1-001` | Customer-visible functions `UC-EN-BTH-001..007`; Safety Goal (no unmitigated thermal precursor caused by E/E malfunction), FTTI *(illustrative)* | `ATP-EN-BTH-SYS1-001` | HARA/SOTIF acceptance, UN R100 thermal-event parameter review, warning checks | `ECU-EN-BTHERM`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | G1 |
| `SYS.2` | `SYS-EN-BTH-001`, `HAZ-EN-BTH-002` | `EDGE-LOCAL` allocation, TSR, FTTI budget, G1/G4 hard-wired safe-state path, E2E/SecOC topology, local actuator fallback | `STP-EN-BTH-SYS2-001` | HIL system test: precursor injection, coolant loss, isolation degradation, derate propagation, E2E loss, OTA precondition | `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `ECU-EN-TSUP`, `ECU-SY-SAFE` | G2 |
| `HWE` | `ARCH-EN-BTH-HW-001` | Redundant ADC/flow front end, pump/valve gateway, independent monitor, hard-wired escalation line, ISO 16750-2/-4 and UN R10 margins | `STP-EN-BTH-HWE-001` | Electrical bench, transient pulse, EMC chamber, thermal chamber, isolation measurement | `ECU-EN-BTHERM` | G2 |
| `SWE.1` | `REQ-EN-BTH-SWE1-001` | SSR for precursor classification, PI/flow control, derate ceilings, dual-inverted enable, Dem reporting, SecOC/E2E, config CRC | `STP-EN-BTH-SWE1-001` | SIL software-requirement verification with ADC fault injection and diagnostic stimulus | `SWC-EN-BTH-PRECURSOR`, `-LOOP`, `-DERATE`, `-DIAG` | G3 |
| `SWE.2` | `ARCH-EN-BTH-SW-001` | AUTOSAR CP layering, SWC partitioning, RTE/VFB ports, runnable scheduling, E2EXf/SecOC/Dem/Dcm wiring and SOME/IP advisory translation | `ITP-EN-BTH-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, SOME/IP fallback | `SWC-EN-BTH-PRECURSOR`, `-LOOP`, `-DERATE`, `-DIAG` | G3 |
| `SWE.3` | `MOD-EN-BTH-001` | Runnable and state-machine contracts, precursor debounce counters, PI state, flow estimator, safe-state branches, return codes | `UTP-EN-BTH-SWE3-001` | Module unit test with boundary temperature/rise-rate values, injected E2E CRC corruption, stubbed Dem | `MOD-EN-BTH-PRECURSOR`, `MOD-EN-BTH-LOOP`, `MOD-EN-BTH-DERATE`, `MOD-EN-BTH-DIAG` | G4 |
| `SWE.4` | `MOD-EN-BTH-002` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enables, bounded loops, explicit initialisation | `UTP-EN-BTH-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET worst-case check | All `SWC-EN-BTH-*` | G5 |

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-EN-BTH-DOM-001` -> `REQ-EN-BTH-SYS1-001` -> `SYS-EN-BTH-001` -> `REQ-EN-BTH-SWE1-001` -> `ARCH-EN-BTH-SW-001` -> `MOD-EN-BTH-001` -> `MOD-EN-BTH-002` | `book/04-requirements/traceability-matrix.md` (D6 `ECU-EN-BTHERM` rows) | **Status**: Approved |
| `ATP-EN-BTH-DOM-001` <-> `REQ-EN-BTH-DOM-001`; `ATP-EN-BTH-SYS1-001` <-> `REQ-EN-BTH-SYS1-001`; `STP-EN-BTH-SYS2-001` <-> `SYS-EN-BTH-001`; `STP-EN-BTH-HWE-001` <-> `ARCH-EN-BTH-HW-001`; `ITP-EN-BTH-SWE2-001` <-> `ARCH-EN-BTH-SW-001`; `UTP-EN-BTH-SWE3-001` <-> `MOD-EN-BTH-001`; `UTP-EN-BTH-SWE4-001` <-> `MOD-EN-BTH-002` | `specs/*/v-model/traceability-matrix.md` (D6 slice) | **Status**: Approved |
| `HAZ-EN-BTH-001` (Safety Goals) -> `HAZ-EN-BTH-002` (TSR/FSR) -> `REQ-EN-BTH-SWE1-001` (SSR) -> `MOD-EN-BTH-001` (safety mechanism) -> `MOD-EN-BTH-002` (defensive guard) | D6 safety case FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `Implements` directives and paired gate status

| Development artefact | `Implements` directive (explicit requirement IDs) | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-EN-BTH-DOM-001` / `HAZ-EN-BTH-001` | `Implements: REQ-EN-CFG-001..003`, `UC-EN-BTH-001..007`, `REQ-EN-CFG-004` | `ATP-EN-BTH-DOM-001` | `**Status**: Approved` |
| `REQ-EN-BTH-SYS1-001` | `Implements: REQ-EN-FUN-001..002`, `REQ-EN-SAF-001`, `REQ-EN-BTH-FUN-001..003`, `REQ-EN-BTH-SAF-001` | `ATP-EN-BTH-SYS1-001` | `**Status**: Approved` |
| `SYS-EN-BTH-001` / `HAZ-EN-BTH-002` | `Implements: REQ-EN-PER-001..003`, `REQ-EN-SAF-001`, `REQ-EN-BTH-SAF-002..003`, `REQ-EN-BTH-IF-001..003`, `REQ-EN-BTH-SEC-001` | `STP-EN-BTH-SYS2-001` | `**Status**: Approved` |
| `ARCH-EN-BTH-HW-001` | `Implements: REQ-EN-ENV-002..004`, `REQ-EN-BTH-ENV-001..004`, `REQ-EN-BTH-IF-002` | `STP-EN-BTH-HWE-001` | `**Status**: Approved` |
| `REQ-EN-BTH-SWE1-001` | `Implements: REQ-EN-DIA-001..003`, `REQ-EN-BTH-SEC-002..003`, `REQ-EN-BTH-CFG-002`, `REQ-EN-CFG-004` | `STP-EN-BTH-SWE1-001` | `**Status**: Approved` |
| `ARCH-EN-BTH-SW-001` | `Implements: REQ-EN-BTH-PER-001`, `REQ-EN-BTH-PER-003`, `REQ-EN-BTH-IF-001`, `REQ-EN-BTH-IF-003`, `REQ-EN-IF-002..003` | `ITP-EN-BTH-SWE2-001` | `**Status**: Approved` |
| `MOD-EN-BTH-001` | `Implements: MOD-EN-BTH-PRECURSOR`, `MOD-EN-BTH-LOOP`, `MOD-EN-BTH-DERATE`, `MOD-EN-BTH-DIAG` | `UTP-EN-BTH-SWE3-001` | `**Status**: Approved` |
| `MOD-EN-BTH-002` | `Implements: REQ-EN-BTH-SAF-001..002`, `REQ-EN-BTH-CFG-002` dual-inverted safety enable and defensive C guards | `UTP-EN-BTH-SWE4-001` | `**Status**: Approved` |

---

## 5. Function-level decision and interaction views

### 5.1 Precursor and cooling decision flowchart (FR / ALG)

Traces `REQ-EN-BTH-FUN-001..003`, `REQ-EN-BTH-SAF-001..003`, `REQ-EN-BTH-CFG-002`, `REQ-EN-BTH-IF-001`; the escalation parameters follow [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 (accessed 2026-12-26).

```mermaid
flowchart TD
    A["10 ms runnable entry"] --> B{"Config CRC and variant valid?"}
    B -->|"no"| SAFE["Safe cooling demand and DTC-EN-BTH-07"]
    B -->|"yes"| C{"CAN FD E2E and SecOC valid?"}
    C -->|"no"| F["Fail-silent safe cooling and Dem event"]
    C -->|"yes"| D{"Cell temp rise rate or voltage drop above Level 2?"}
    D -->|"yes"| E2["Level 2: hardwired thermal event to ECU-SY-SAFE"]
    E2 --> HV["Independent G4 HV contactor opening"]
    D -->|"no"| E1{"Cell temp rise rate or temp above Level 1?"}
    E1 -->|"yes"| M["Max coolant flow and zero-power derate ceiling"]
    E1 -->|"no"| G{"Coolant flow plausible and isolation OK?"}
    G -->|"no"| SAFE
    G -->|"yes"| H{"SOME/IP priority advisory from ECU-EN-TSUP valid?"}
    H -->|"no"| FB["Local fallback minimum safe battery cooling"]
    H -->|"yes"| I["Closed-loop pump duty and valve setpoint"]
    FB --> I
    M --> I
    I --> J{"Flow and temperature inside calibrated window?"}
    J -->|"no"| SAFE
    J -->|"yes"| K["Publish bounded derate ceiling and continue"]
    SAFE --> DEM["Dem_SetEventStatus FAILED and freeze frame"]
    DEM --> M
```

### 5.2 System interaction sequence with fault injection (SYS.2 / SWE.2)

Traces `REQ-EN-BTH-PER-002`, `REQ-EN-BTH-SAF-001..003`, `REQ-EN-BTH-IF-001..003`, `REQ-EN-BTH-DIA-001`.

```mermaid
sequenceDiagram
    actor DRV as "Driver"
    participant BMS as "ECU-PT-BMS"
    participant BTH as "ECU-EN-BTHERM"
    participant PREC as "SWC-EN-BTH-PRECURSOR"
    participant CTRL as "SWC-EN-BTH-LOOP"
    participant COOLP as "ECU-EN-COOLP"
    participant TSUP as "ECU-EN-TSUP"
    participant SAFE as "ECU-SY-SAFE"
    participant HVJB as "ECU-PT-HV-JB"
    participant DEM as "Dem and Dcm"
    BMS->>BTH: "cell_t_max dT/dt and cell_v_drop via E2E CAN FD"
    COOLP->>BTH: "coolant_in_t coolant_out_t and coolant_flow"
    TSUP->>BTH: "SOME/IP LoopPriority advisory"
    CTRL->>COOLP: "Pump duty and valve setpoint"
    Note over BMS,COOLP: "Fault injection: rapid cell temperature rise and coolant flow loss"
    alt "Level 2 precursor or escalation"
        PREC->>BTH: "Hardwired thermal event inside FTTI"
        BTH->>SAFE: "Assert thermal-event line"
        SAFE->>HVJB: "Open HV contactors"
        BTH->>COOLP: "Command maximum battery cooling"
        BTH->>DEM: "Log DTC-EN-BTH-02 and freeze frame"
        DEM-->>DRV: "Occupant thermal warning"
    else "Level 1 precursor only"
        PREC->>CTRL: "Max flow request"
        CTRL->>COOLP: "Maximum pump duty and chiller request"
        BTH->>BMS: "Zero-power derate ceiling via E2E"
        BTH->>DEM: "Log DTC-EN-BTH-01"
    end
```

### 5.3 Thermal-loop operating state machine (SWE.3)

Traces `REQ-EN-BTH-FUN-001..003`, `REQ-EN-BTH-SAF-001`, `REQ-EN-BTH-CFG-002`.

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Monitoring" as STBY
    state "NORMAL Loop Control" as NORM
    state "FALLBACK Local Safe Cooling" as FB
    state "PRECURSOR Level 1 Derate" as P1
    state "ESCALATION Level 2 HV Trip" as P2
    state "SAFE_STATE Thermal Event" as SAFE
    state "SERVICE Diagnostic" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake reason valid and config CRC OK"
    STBY --> NORM : "HVIL closed and cell and flow signals plausible"
    NORM --> FB : "SOME/IP advisory lost or implausible"
    FB --> NORM : "Advisory restored and E2E valid"
    NORM --> P1 : "Precursor Level 1 threshold crossed"
    P1 --> NORM : "Temperature and rise rate recover with hysteresis"
    P1 --> P2 : "Rise rate or temperature escalates"
    P2 --> SAFE : "Hardwired thermal event asserted"
    NORM --> SAFE : "Coolant loss with isolation below floor"
    FB --> SAFE : "Isolation or sensor plausibility fault"
    SAFE --> STBY : "Fault cleared and service reset"
    STBY --> DIAG : "UDS 0x29 unlocked diagnostic session"
    DIAG --> STBY : "Diagnostic session closed"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

---

## 6. Per-SWC design

Four concrete SWCs implement the domain-level allocation (`SWC-EN-BTH-PRECURSOR`, `-LOOP`, `-DERATE`, `-DIAG` per [D6 domain](../domains/06-energy-charging-thermal.md) §6). All run on AUTOSAR CP with RTE/VFB ports, E2EXf inverse transformers for safety-relevant CAN FD I-signals and Dem/Dcm BSW services.

### 6.1 `SWC-EN-BTH-PRECURSOR` — Thermal-Runaway Precursor Detection

**Responsibility:** acquire and plausibility-check cell temperature, rise rate and cell-voltage drop indicators; classify severity levels 0..2 with debounce; drive dual-inverted safe-state storage and hard-wired escalation. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC on dedicated core, 10 ms *(illustrative)* cyclic runnable with higher priority than loop control.  
**Interface contract:** RTE reads `cell_t_max`, `cell_tr_rate`, `cell_v_drop`, `coolant_flow`, `iso_res_ohm_per_v` (E2E/SecOC protected); writes `prec_level`, `escalation_req`, `inhibit_mask`, Dem events; hard-wired escalation output to independent safety monitor.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    CAN["CAN FD E2EXf and SecOC I-PDU"] --> PL["Signal plausibility and timeout check"]
    ADC["Redundant coolant ADC inputs"] --> PL
    PL --> FILT["Slope filter and rate-of-rise estimator"]
    FILT --> DEB["Level 1 and Level 2 debounce counters"]
    CFG["Authenticated precursor threshold map CRC"] --> DEB
    DEB --> LVL["Severity classifier 0 1 2"]
    LVL --> DUAL["Dual-inverted safety storage A B"]
    LVL --> HW["Hardwired escalation line"]
    DUAL --> HW
    LVL --> DEM["Dem event reporting"]
```

#### 6.1.2 Decision flowchart (SWE.3)

Control period is 10 ms *(illustrative)* per `REQ-EN-BTH-PER-001`.

```mermaid
flowchart TD
    A["10 ms precursor runnable"] --> B{"E2E and SecOC status OK?"}
    B -->|"no"| Z["Level 0 safe cooling with Dem E2E event"]
    B -->|"yes"| C{"Sensor plausibility OK?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Level 2 rate temperature or voltage-drop criteria met?"}
    D -->|"yes"| E["Increment Level 2 debounce"]
    E --> F{"Debounce above calibrated limit?"}
    F -->|"yes"| G["Assert hardwired thermal event and clear enable A B"]
    F -->|"no"| H["Hold Level 1 maximum cooling"]
    D -->|"no"| I{"Level 1 criteria met?"}
    I -->|"yes"| H
    I -->|"no"| J["Level 0 normal control and decay debounce counters"]
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant PREC as "SWC-EN-BTH-PRECURSOR"
    participant MON as "Independent Safety Monitor"
    participant BMS as "ECU-PT-BMS"
    participant DEM as "Dem"
    RTE->>PREC: "Read cell_t_max cell_tr_rate cell_v_drop and coolant_flow"
    PREC->>PREC: "Run plausibility slope filter and debounce"
    alt "Level 2 precursor"
        PREC->>MON: "Assert dual-inverted escalation and hardwired line"
        MON->>BMS: "Independent thermal-event notification"
        PREC->>DEM: "Dem_SetEventStatus FAILED for DTC-EN-BTH-02"
    else "Level 1 precursor"
        PREC->>RTE: "Write prec_level 1 and max cooling flag"
        PREC->>DEM: "Dem_SetEventStatus FAILED for DTC-EN-BTH-01"
    else "Normal"
        PREC->>RTE: "Write prec_level 0"
    end
```

#### 6.1.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "MONITOR Level 0" as M0
    state "WARN Level 1" as M1
    state "TRIP Level 2" as M2
    state "PLAUSIBILITY_FAULT" as PF
    [*] --> M0
    M0 --> M1 : "Level 1 criteria met and debounced"
    M1 --> M2 : "Level 2 criteria met and debounced"
    M2 --> M1 : "Service reset and recovered"
    M1 --> M0 : "Recovered with hysteresis"
    M0 --> PF : "E2E or ADC plausibility fault"
    PF --> M0 : "Signals valid for debounce window"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `cell_t_max`, `cell_tr_rate`, `cell_v_drop`, `coolant_flow`, `coolant_in_t`, `iso_res_ohm_per_v`, `prec_threshold_map_crc`.
- **Outputs:** `prec_level`, `escalation_req`, `enable_a`, `enable_b`, `inhibit_mask`, Dem events.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable, WCET <= 800 us *(illustrative)*; plausibility runs before debounce in the same cycle.
- **Calibration (`MOD-EN-BTH-PRECURSOR`):** Level 1/2 temperature ceilings, rise-rate threshold, voltage-drop threshold, debounce counts and hysteresis — chemistry-specific *(assumption)*, CRC-protected per `REQ-EN-BTH-CFG-002`.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-01` (Level 1 precursor), `DTC-EN-BTH-02` (Level 2 escalation), `DTC-EN-BTH-05` (sensor plausibility), `DTC-EN-BTH-06` (E2E/SecOC loss). UDS `0x19` freeze frame + `0x22` `prec_level` *(illustrative)*.

### 6.2 `SWC-EN-BTH-LOOP` — Battery Coolant Flow and Valve Control

**Responsibility:** bounded closed-loop pump duty and multi-port valve control, chiller request to `ECU-EN-HEAT`, flow estimation and local safe-cooling fallback when `ECU-EN-TSUP` advisories are unavailable. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Control SWC with RTE ports to `ECU-EN-COOLP` actuator gateway and `ECU-EN-HEAT`.  
**Interface contract:** reads `coolant_in_t`, `coolant_out_t`, `coolant_flow`, `prec_level`, `loop_priority`, `thermal_capacity`; writes `pump_duty`, `valve_pos`, `chiller_req`, `flow_ok`.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    SET["Rte_Read_TargetCellTemp and LoopPriority"] --> CLAMP["Bounded setpoint clamp and rate limiter"]
    FLOW["Coolant flow and inlet outlet temp"] --> EST["Flow estimator and pump curve plausibility"]
    EST --> PI["PI pump duty controller with anti-windup"]
    CLAMP --> PI
    PREC["prec_level from SWC-EN-BTH-PRECURSOR"] --> OVER["Max cooling override"]
    OVER --> PI
    PI --> LIM["Duty ceiling and stall detection"]
    LIM --> OUT["pump_duty valve_pos chiller_req"]
    FB["HPC advisory timeout"] --> OVER
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["10 ms loop runnable"] --> B{"Inhibit or prec_level 2?"}
    B -->|"yes"| MAX["Command maximum safe cooling duty and valve"]
    B -->|"no"| C{"HPC advisory valid?"}
    C -->|"no"| D["Local fallback minimum safe battery cooling"]
    C -->|"yes"| E{"Flow below calibrated floor?"}
    D --> E
    E -->|"yes"| F["Pump stall or leak flag and derate request"]
    E -->|"no"| G["PI duty and valve update within rate limits"]
    F --> MAX
    G --> H{"Actuator feedback matches command?"}
    H -->|"no"| MAX
    H -->|"yes"| I["Publish flow_ok and pump_duty"]
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant CTRL as "SWC-EN-BTH-LOOP"
    participant COOLP as "ECU-EN-COOLP"
    participant HEAT as "ECU-EN-HEAT"
    participant DER as "SWC-EN-BTH-DERATE"
    RTE->>CTRL: "Read flow target loop priority and flow sensor"
    CTRL->>COOLP: "Command pump_duty and valve_pos with E2E"
    COOLP-->>CTRL: "Report actual pump_rpm valve_pos and coolant_flow"
    alt "Flow below floor or actuator mismatch"
        CTRL->>DER: "Request coolant-loss derate ceiling"
        CTRL->>HEAT: "Request chiller support if available"
        CTRL->>RTE: "Set flow_ok false and Dem event"
    else "Flow plausible"
        CTRL->>RTE: "Set flow_ok true"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `coolant_in_t`, `coolant_out_t`, `coolant_flow`, `pump_rpm`, `valve_pos`, `loop_priority`, `thermal_capacity`, `prec_level`.
- **Outputs:** `pump_duty`, `valve_pos`, `chiller_req`, `flow_ok`, `coolant_loss_flag`.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable; local fallback activates within one cycle of advisory timeout.
- **Calibration (`MOD-EN-BTH-LOOP`):** pump curve, flow floor, PI gains, valve transit limits, chiller request ceiling; 1.5–3.5 L/min study window *(illustrative, study-specific)*.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-03` (coolant flow loss / pump stall), `DTC-EN-BTH-04` (valve end-stop / actuator mismatch), `DTC-EN-BTH-08` (HPC advisory loss fallback active). UDS `0x31` pump/valve actuation RID *(illustrative)*.

### 6.3 `SWC-EN-BTH-DERATE` — Thermal Derate Ceiling Publisher

**Responsibility:** compute bounded charge/discharge/export/regen derate ceilings from precursor level, coolant temperature and BMS limits, and publish them with E2E/SecOC to all D6 power consumers. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC with sender-receiver and client-server RTE ports.  
**Interface contract:** reads `prec_level`, `cell_t_max`, `coolant_in_t`, `flow_ok`, `bms_power_limit`; writes `derate_ceiling`, `export_inhibit`, `regen_limit_factor`.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    IN["Precursor level cell temp coolant temp flow_ok"] --> MIN["Minimum-of ceilings selector"]
    BMS["BMS power limit via E2E"] --> MIN
    MAP["Authenticated chemistry derate map CRC"] --> MIN
    MIN --> RATE["Downward-fast upward-slow rate limiter"]
    RATE --> ENF["Dual-inverted ceiling validity storage"]
    ENF --> PDU["CAN FD E2EXf and SecOC TX PDUs"]
    PDU --> CONS["BMS OBC V2L and REGEN"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Derate runnable"] --> B{"Config CRC valid?"}
    B -->|"no"| Z["Zero-power derate ceiling and inhibit"]
    B -->|"yes"| C{"prec_level 2 or coolant loss?"}
    C -->|"yes"| Z
    C -->|"no"| D{"prec_level 1 or cell temp above derate start?"}
    D -->|"yes"| E["Apply linear map ceiling and downward rate limit"]
    D -->|"no"| F["Recover ceiling with slow upward hysteresis"]
    E --> G["Publish E2E and SecOC protected derate_ceiling"]
    F --> G
    Z --> G
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant PREC as "SWC-EN-BTH-PRECURSOR"
    participant DER as "SWC-EN-BTH-DERATE"
    participant RTE as "RTE and E2EXf"
    participant BMS as "ECU-PT-BMS"
    participant V2L as "ECU-EN-V2L"
    PREC->>DER: "prec_level 1 and max cooling flag"
    DER->>DER: "Compute min ceiling from chemistry derate map"
    DER->>RTE: "Write derate_ceiling and export_inhibit"
    RTE->>BMS: "E2E and SecOC CAN FD ceiling"
    RTE->>V2L: "E2E export inhibit and derate ceiling"
    BMS-->>DER: "Acknowledge applied charge and discharge limit"
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `prec_level`, `cell_t_max`, `coolant_in_t`, `flow_ok`, `bms_power_limit`, `derate_map_crc`.
- **Outputs:** `derate_ceiling`, `export_inhibit`, `regen_limit_factor`, Dem events.
- **Scheduling:** 10 ms *(illustrative)* cyclic runnable; downward transitions execute immediately, upward transitions rate-limited.
- **Calibration (`MOD-EN-BTH-DERATE`):** chemistry derate curves, hysteresis, upward recovery slope — *(assumption)* pending cell supplier data.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-01`, `DTC-EN-BTH-03`, `DTC-EN-BTH-07` (calibration fault). UDS `0x22` `derate_ceiling` *(illustrative)*.

### 6.4 `SWC-EN-BTH-DIAG` — Diagnostics, UDS/Dem, SecOC & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, SecOC/E2E fault aggregation, SOME/IP advisory translation and authenticated calibration storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Diagnostics/Com SWC interfacing Dem, Dcm, E2EXf, SecOC and SOME/IP gateway.  
**Interface contract:** consumes E2E/SecOC error states, advisory timeouts and CRC checks; provides Dem event reports, DID/RID handlers and authenticated calibration buffers to `SWC-EN-BTH-PRECURSOR` and `-LOOP`.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PDU["CAN FD and DoIP diagnostic PDU"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E calibration write"]
    DCM --> RID["0x31 RoutineControl pump valve test"]
    E2E["E2EXf and SecOC error status"] --> AGG["Fault aggregator and debounce"]
    SOME["SOME/IP advisory translation"] --> AGG
    CRC["Monotonic calibration CRC check"] --> AGG
    AGG --> DEM["Dem event memory and freeze frame"]
    DEM --> DCM
    DID --> CFG["Authenticated config store"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or network event"] --> B{"UDS write or RID request?"}
    B -->|"yes"| C{"0x29 or 0x27 authentication passed?"}
    C -->|"no"| D["UDS NRC 0x33 and security event"]
    C -->|"yes"| E{"CRC and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-BTH-07"]
    E -->|"yes"| G["Apply calibration or run RID"]
    B -->|"no"| H{"E2E SecOC CRC or advisory timeout?"}
    H -->|"yes"| I["Report Dem event and safe cooling flag"]
    H -->|"no"| J["Update DID snapshot and continue"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "Dcm and Dem"
    participant DIAG as "SWC-EN-BTH-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Seed and authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and DID snapshot"
    DIAG-->>DCM: "cell_t_max dT/dt coolant_flow prec_level"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E precursor calibration write"
    DIAG->>CFG: "Check CRC and monotonic version"
    alt "CRC valid"
        CFG-->>DIAG: "Stored and checksum confirmed"
        DCM-->>TST: "Positive response"
    else "CRC invalid or downgrade"
        DIAG->>DCM: "Reject and report DTC-EN-BTH-07"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, E2E/SecOC error statuses, SOME/IP advisory timeouts, calibration CRC/version.
- **Outputs:** Dem events and freeze frames, DID values, RID actuation results, authenticated calibration buffers.
- **Scheduling:** event-driven diagnostic tasks plus 100 ms *(illustrative)* cyclic DID snapshot refresh.
- **Failure modes / DTC/UDS:** `DTC-EN-BTH-06` (E2E/SecOC loss), `DTC-EN-BTH-07` (config CRC invalid), `DTC-EN-BTH-08` (HPC advisory loss). UDS `0x27` SecurityAccess and `0x29` Authentication per ISO 14229-1:2026 are distinct mechanisms; `0x29` is preferred for authenticated diagnostic access.

### 6.5 SWE.4 code-level safety pattern (ASIL-D precursor escalation guard)

Static allocation, dual-inverted safety storage, E2E-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-BTH-002`, illustrative). The `BTH_ISO_MIN_OHM_PER_V` constant maps to the [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) / [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) 100 Ohm/V DC floor (accessed 2026-12-26); the rise-rate and temperature thresholds are *(assumption)*:

```c
/* SWE.4: ECU-EN-BTHERM dual-inverted precursor escalation guard (illustrative) */
#include "En_BthTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define BTH_ISO_MIN_OHM_PER_V 100U /* ISO 6469-3 / UN R100 DC floor */
#define BTH_LEVEL2_RATE_RAW   40U  /* (assumption) C per minute scaled */

static uint16 bth_enable_a;        /* 0x5A5AU = cooling control permitted */
static uint16 bth_enable_b;        /* 0xA5A5U = dual-inverted */
static uint32 bth_fault_latch;

Std_ReturnType En_Bth_CheckPrecursor(const uint8 *p_payload, uint16 payload_len,
                                     uint16 cell_rate_raw, uint16 flow_raw,
                                     uint16 iso_ohm_per_v, uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    bth_enable_a = 0U;
    bth_enable_b = 0xFFFFU;         /* default safe: escalation path enabled */
    if ((p_payload == NULL_PTR) || (payload_len != BTH_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U)) {
        bth_fault_latch |= BTH_F_CONFIG_OR_E2E;
        (void)Dem_SetEventStatus(BTH_DTC_CONFIG, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Bth_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) ||
        (flow_raw == 0U) ||
        (iso_ohm_per_v < BTH_ISO_MIN_OHM_PER_V)) {
        bth_fault_latch |= BTH_F_ENVELOPE;
        (void)Dem_SetEventStatus(BTH_DTC_FLOW_OR_ISO, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if (cell_rate_raw >= BTH_LEVEL2_RATE_RAW) {
        bth_fault_latch |= BTH_F_LEVEL2;
        (void)Dem_SetEventStatus(BTH_DTC_LEVEL2, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;            /* leave enables in safe state */
    }
    bth_fault_latch = 0U;
    bth_enable_a = 0x5A5AU;         /* dual-inverted safety storage */
    bth_enable_b = (uint16)(~bth_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-BTH-01` | Thermal-runaway precursor Level 1 | `PRECURSOR`, `DERATE` | Cell temp, rise-rate and voltage-drop thresholds per [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 *(illustrative thresholds)* | Maximum battery cooling and power derate | `0x19`, `0x22` `prec_level`, `cell_t_max` |
| `DTC-EN-BTH-02` | Thermal-runaway precursor Level 2 escalation | `PRECURSOR` | Escalating rate or temperature debounce | Hard-wired thermal event to `ECU-SY-SAFE`, HV contactors open | `0x19` freeze frame, `0x22` `cell_tr_rate` |
| `DTC-EN-BTH-03` | Coolant leak, flow loss or pump stall | `LOOP`, `DERATE` | Flow floor and pump-curve plausibility *(illustrative)* | Max cooling demand, derate, isolation check | `0x19`, `0x22` `coolant_flow`, `0x31` pump test |
| `DTC-EN-BTH-04` | Multi-port valve end-stop or actuator mismatch | `LOOP` | Command/feedback comparison | Hold safe valve position and derate | `0x19`, `0x22` `valve_pos`, `0x31` valve test |
| `DTC-EN-BTH-05` | Coolant temperature or BMS sensor plausibility fault | `PRECURSOR` | Dual ADC and cross-signal plausibility | Fail-silent safe cooling and Dem event | `0x19`, `0x22` `coolant_in_t`, `coolant_out_t` |
| `DTC-EN-BTH-06` | E2E / SecOC / CAN FD timeout | `DIAG`, `PRECURSOR` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Safe cooling demand; escalate on sustained loss | `0x19`, `0x28` |
| `DTC-EN-BTH-07` | Variant coding / precursor calibration CRC invalid or downgraded | `DIAG`, `PRECURSOR` | CRC + monotonic version check | Safe cooling default; normal control inhibited | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-BTH-08` | SOME/IP `ECU-EN-TSUP` advisory lost (local fallback active) | `LOOP`, `DIAG` | Signal-to-service timeout supervision | Local minimum safe battery cooling | `0x19`, `0x22` `loop_priority` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-BTHERM` confirming ASIL-D allocation and FTTI < 20 ms *(illustrative)*; ISO 26262-3:2018 excludes thermal-runaway and electric-shock hazards unless directly caused by malfunctioning E/E behaviour, so UN R100 §6.14/§6.15 and ISO 6469-3 complement the HARA.
2. Cell-chemistry-specific Level 1/2 precursor temperature, dT/dt and voltage-drop thresholds, debounce counters and hysteresis *(assumption)* per [UN R100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 parameter classes.
3. Battery-loop pump curve, valve topology and nominal flow calibration within the 1.5–3.5 L/min study window; 2.5 L/min balanced point is study-specific *(illustrative)*, not a universal setpoint ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.6).
4. Cross-loop priority (battery > HV electronics > cabin > solar) and 65 C coolant derate point are *(assumption)* / *(illustrative)* per `G-D6-07`; calibrate against refrigerant choice, valve topology and cold-soak battery heating demands.
5. Mapping from `DTC-EN-BTH-01..08` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-series versus ISO 16750-2 pulse-set mapping for the ECU's mounting location *(assumption)*; UN R10 07-series EMC qualification plan.
7. SecOC freshness-value synchronization and key provisioning boundary with `ECU-SY-HSM`; diagnostic authentication level (`0x29`) for precursor calibration writes.

---

## Reality Cross-Check

- **UN R100 thermal-event parameters are real, the numeric thresholds are not.** [UN Regulation No. 100 Rev. 3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) §6.14.1 (accessed 2026-12-26) requires documentation of the parameters and threshold levels used to indicate a thermal event — explicitly temperature, temperature rise rate, SOC level, voltage drop and electrical current — and §6.15 addresses thermal propagation. This validates the `SWC-EN-BTH-PRECURSOR` parameter set, but the Level 1/2 numeric thresholds remain *(assumption)* pending cell-chemistry and OEM safety-case calibration.
- **ISO 6469-3:2021 couples coolant integrity to HV isolation.** [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) (accessed 2026-12-26) specifies thermal-incident protection, class-B2 minimum isolation resistance of >= 100 Ohm/V DC and >= 500 Ohm/V AC, and notes in its insulation clause that deteriorated cooling liquids of certain battery types can lower isolation resistance. `REQ-EN-BTH-SAF-003` therefore ties coolant loss to isolation plausibility rather than treating them as independent events. Component-level isolation must be budgeted above the vehicle floor because resistance scales with working voltage.
- **ISO 26262 scope boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes hazards of electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion, release of energy and similar hazards unless directly caused by malfunctioning behaviour of safety-related E/E systems. `ECU-EN-BTHERM` ASIL-D therefore addresses malfunctioning E/E behaviour that fails to detect, mitigate or escalate a precursor; physical thermal propagation and electrical shock are anchored in UN R100 and ISO 6469-3.
- **Integrated thermal management reality.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.6 (accessed 2026-12-26) documents multi-port valve ITMS architectures, a 1.5 / 2.5 / 3.5 L/min battery-loop flow comparison with 2.5 L/min as a balanced point in one study, and refrigerant-dependent heat-pump and expansion-valve optimization. The 65 C derate point and priority order in the 01c baseline are *(assumption)* / *(illustrative)* per `G-D6-07`, and local actuator fallback is required when `ECU-EN-TSUP` SOME/IP arbitration is lost.
- **LV 124 vs ISO 16750-2 are not interchangeable.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) defines international electrical-load tests including clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms), while the public [LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms duration and functional status B for safety-related components (accessed 2026-12-26). OEM-specific mapping of the two pulse sets for `ECU-EN-BTHERM` is an open calibration item; satisfying one does not automatically prove the other.
- **Contradictions and calibration gaps.** (1) The master catalogue lists `ECU-EN-BTHERM` as `CAN FD` only, but coolant temperature ADC, flow sensing and a hard-wired G4 escalation line are required physical interfaces not captured by the bus tag. (2) The 01c battery-loop flow and derate numbers are *(illustrative)* and chemistry-dependent. (3) UN R100 §6.14 parameter classes are normative, whereas the derived precursor trip values and FTTI are *(assumption)*. (4) Every ASIL, FTTI, power, flow and quiescent number in this dossier other than the cited normative statements remains *(illustrative)* or *(assumption)*.

---

- **Vehicle-level failure-point handoff (`VLP-023`, `VLP-024` (P0-5 / P1-3)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), thermal-runaway egress warning and derate arbitration must not depend on an unbroken CMU daisy-chain or a healthy `HPC-CENTRAL`; capacitor-backed or independent warning path proof remains open *(residual vehicle-level proof item)*.
## References

- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (class-B2 isolation, thermal-incident protection, coolant-degradation note): https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- ISO 6469-3:2021 clause text — 100 Ohm/V DC / 500 Ohm/V AC, IEC 60479-1 touch-current basis, §6.4.5 insulation coordination: https://ecommerce.sist.si/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
- UN Regulation No. 100 Rev. 3 — Uniform provisions concerning the approval of vehicles with regard to specific requirements for the electric power train, §6.14.1 thermal-event parameters and §6.15 thermal propagation: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- UN Regulation No. 100 (2024/1955), Annex 5A isolation measurement: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level (TSR, technical safety concept): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump parameters and functional status classes: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ETransformer R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- R290 plate heat exchanger / battery thermal management flow-rate study — 1.5 / 2.5 / 3.5 L/min comparison: https://www.sciencedirect.com/science/article/pii/S0017931024009955 (accessed 2026-12-26)

