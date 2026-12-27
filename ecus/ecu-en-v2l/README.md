# ECU-EN-V2L ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md).

# ECU-EN-V2L — V2L / V2G Bidirectional Power ECU Deep Dossier

**Canonical ID:** `ECU-EN-V2L` (`DERIVED`) · **Canonical name:** V2L / V2G Bidirectional Power ECU · **Domain:** D6 Energy, Charging & Thermal  
**Host:** `EDGE-LOCAL` · **SoC class:** `MCU + bidirectional inverter` · **Stack:** `CAN FD, ISO 15118-20` · **Safety:** `ASIL-D` · **Placement:** `EDGE`  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date / access date:** 2026-12-26  
**Input provenance:** `DERIVED` from [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row, [D6 domain derivation](../domains/06-energy-charging-thermal.md) §§2–6 and [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) §2.9/§5 `G-D6-04`; no direct `USER-##` or `WEB-A##` entry.  
**Parent links:** [D6 domain](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

**Calibration rule:** every ASIL, FTTI, cadence, power, voltage, current, grid-code trip time and isolation threshold not quoted verbatim from a cited public standard is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, HV architecture and regional grid-code certification. All safety claims are engineering derivations, not certified items.

---

## 1. ECU working concept, placement gates and envelope

### 1.1 Working concept — separating production V2L from programme-gated V2G

`ECU-EN-V2L` is the AC/DC export power-stage controller on `EDGE-LOCAL`. Its **production-mature feature** is Vehicle-to-Load (V2L): the stationary vehicle supplies single-phase AC power up to **3.6 kW / 16 A at 230 V AC or 3.7 kW / 16 A** from the traction battery through an interior socket or a Mode 3 adapter, with parking brake applied and reverse-power interlock against charging ([public OEM V2L manual](http://www.user-manual.renault.com/en/content/renault-5-e-tech-electric/getting-know-your-vehicle/electric-vehicle/vehicle-load-v2l), accessed 2026-12-26; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9). A plain V2L socket is a standalone vehicle inverter and sits **outside** the IEC 61851 control-pilot and ISO 15118 communication framework; it must not be described as an ISO 15118 session.

Its **programme-gated feature** is grid-interactive V2G / V2H bidirectional power transfer via [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) (`AC_BPT` / `DC_BPT`, plus AC DER service in [Amd 1:2026](https://www.iso.org/standard/87920.html)). Here the **vehicle EVCC role (TLS client)** and mutual X.509 authentication with TLS 1.3 reside in `ECU-EN-ISO15118` on `HPC-CENTRAL`, *not* in `ECU-EN-V2L`; `ECU-EN-V2L` consumes the authorised export setpoint through the gateway with E2E/SecOC and enforces local electrical safety, anti-islanding and inverter limits. [IEA V2G technology assessment](https://www.iea.org/reports/vehicle-to-grid-technology) (accessed 2026-12-26) states that although CCS via ISO 15118-20 defines a fully standardised V2G communication pathway, interoperability between chargers and EVs is "currently extremely low" and commercial offerings are bundled EV + charger + utility packages. This is `G-D6-04`: the 01c catalogue's single "Yes" for V2L/V2G conflates a production feature with a standards-ready, ecosystem-gated one.

The two-tier control concept: **Fast local loop (G1):** an ASIL-D safety MCU class *(illustrative)* executes a 1 ms *(illustrative)* inverter current/voltage loop with dual-inverted gate enables, hard-wired HVIL/isolation/anti-islanding trip path and independent safety monitor, meeting FTTI < 20 ms *(illustrative)* with no Ethernet or HPC dependency. **Supervisory loop (G3):** `ECU-EN-ISO15118` provides the authorised BPT schedule over SOME/IP; `ECU-EN-PWR` publishes power-mode reservation; `ECU-EN-TSUP` publishes thermal derate ceilings; `ECU-PT-BMS` publishes discharge envelope. On any safety-relevant violation the ECU disables its gate driver and asserts a hard-wired safe-state request to `ECU-SY-SAFE` / `ECU-PT-HV-JB`, de-energizing the export path within the certified grid-code and ISO 6469-3 limits.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-V2L` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** Inverter gate-off, isolation/HVIL enforcement and regional anti-islanding trip must execute locally within FTTI < 20 ms *(illustrative)* with no HPC dependency. | Retained on `EDGE-LOCAL`; safety loop and gate-off are ECU-local. |
| `G2` | **Port sensing delegated.** `ECU-EN-CCM` (ZCU-RR) owns charge-port PP/CP analog sensing and connector lock; `ECU-EN-V2L` consumes validated adapter/socket state. | Prevents duplicate pilot ownership flagged in D6 Reality Cross-Check. |
| `G3` | **Non-safety centralisation only.** `ECU-EN-ISO15118` (vehicle EVCC, TLS 1.3) supplies the authorised V2G/BPT schedule; `ECU-EN-PWR` and `ECU-EN-TSUP` supply mode and derate advisories. | Consumed as bounded, E2E/SecOC-authenticated setpoints; never the sole G1 trip path. |
| `G4` | **Shared independent supervision.** Hard-wired HV shutdown and HVIL handoff with `ECU-SY-SAFE`, `ECU-PT-BMS` and `ECU-PT-HV-JB`; dual-inverted export-enable storage in the ECU. | Independent monitor can force gate-off even if the primary inverter core fails. |
| `G5` | **Dedicated retention criterion.** A certified bidirectional inverter control and grid-code protection algorithm is retained on dedicated hardware to avoid recertification on migration *(assumption)*. | Grid-code parameter sets are region-specific, CRC-protected and A/B staged per `REQ-EN-V2L-CFG-002`. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host | `EDGE-LOCAL` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row |
| SoC / compute class | `MCU + bidirectional inverter` class with ASIL-D safety MCU, isolated gate drivers, AC voltage/current sensing and reinforced HV-LV barrier *(illustrative)* | Generic class only; no part number mandated |
| Stack | AUTOSAR Classic Platform (CP), CAN FD with E2E and SecOC, UDS ISO 14229 over ISO 15765-2 / DoIP, Dem/Dcm; ISO 15118-20 EVCC session consumed via gateway (EVCC stack itself in `ECU-EN-ISO15118`) | [D6 domain](../domains/06-energy-charging-thermal.md) §6; [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26 |
| Production V2L rating | Up to 3.6 kW or 16 A / 3.7 kW AC at 230 V nominal; stationary, parking brake applied, SOC above export floor *(illustrative)* | Sourced: [public OEM V2L manual](http://www.user-manual.renault.com/en/content/renault-5-e-tech-electric/getting-know-your-vehicle/electric-vehicle/vehicle-load-v2l), [OEM bidirectional charging documentation](https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html) accessed 2026-12-26 via [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9 |
| V2G / V2G programme-gated scope | ISO 15118-20 `AC_BPT` / `DC_BPT`, Amd 1:2026 AC DER, TLS 1.3 mutual X.509 in `ECU-EN-ISO15118`; certified meter, utility/SECC pairing and regional grid-code certification required | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), [IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology), [UNECE GRPE roadmap](https://unece.org/sites/default/files/2026-10/GRPE-95-12e.pdf) accessed 2026-12-26 |
| HV electrical safety | Class-B2 isolation resistance >= 100 Ohm/V DC, >= 500 Ohm/V AC; combined AC/DC >= 500 Ohm/V or >= 100 Ohm/V with additional AC protection; unmated connector < 30 V AC / 60 V DC or <= 0.2 J stored energy with <= 2 mA AC / <= 10 mA DC touch current | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) accessed 2026-12-26 |
| Timing / safety | Inverter current loop 1 ms *(illustrative)*, WCET <= 400 us *(illustrative)*; FTTI < 20 ms *(illustrative)*; grid-code anti-islanding trip time region-specific *(assumption)*; CAN FD timeout <= 50 ms *(illustrative)* | D6 `REQ-EN-PER-001/002`, `REQ-EN-SAF-001/003`; OEM HARA + grid code pending |
| Diagnostics / security | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`/`0x29`, `0x2E`, `0x31`; E2E CRC + counter and SecOC MAC + freshness on CAN FD; authenticated grid-code calibration CRC | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26 |
| LV electrical / EMC | LV control board ISO 16750-2 Code A 6–16 V, 18 V / 400 ms transient overvoltage and load dump 4.6.4; OEM LV 124 E-series mapping *(assumption)*; UN R10 07-series charging and export-mode EMC | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | V2L optional *(assumption)*; V2G disabled by default | If enabled, 3.6–3.7 kW V2L only; no grid-code anti-islanding certification |
| `VAR-PSUV-001` | Production V2L enabled (~3.6–3.7 kW class); V2G programme-gated option requiring certified meter and SECC pairing | Region-specific grid-code parameter set, certified metering interface and ISO 15118-20 BPT handshake via `ECU-EN-ISO15118` *(assumption)* |
| `VAR-CVAN-001` | V2L/V2G optional for mobile power / worksite export *(assumption)* | Higher continuous export thermal derate map and 24 V LV control qualification per ISO 16750-2 Code E–H |

### 1.5 ECU placement and bidirectional power-path architecture

Traces `SYS-EN-V2L-001`, `ARCH-EN-HW-001`, `REQ-EN-IF-001`, `REQ-EN-SAF-001`.

```mermaid
flowchart LR
    subgraph HV["HV Edge EDGE-LOCAL"]
        PACK["Traction HV REESS"]
        HVJB["ECU-PT-HV-JB Contactors and HVIL"]
        SAFE["ECU-SY-SAFE Hardwired Supervisor"]
        BMS["ECU-PT-BMS Discharge Envelope"]
    end
    subgraph ECU["ECU-EN-V2L EDGE-LOCAL G1"]
        HVFE["HV DC Sense and EMI Filter"]
        INV["Bidirectional Isolated Inverter Stage"]
        ACFE["AC Output Filter Relay and Current Sense"]
        INVC["SWC-EN-V2L-INV"]
        SYNC["SWC-EN-V2L-SYNC"]
        ISL["SWC-EN-V2L-ISLAND"]
        DIAG["SWC-EN-V2L-DIAG"]
        GATE["Hardware Gate Driver and Desat"]
        MON["Independent Safety Monitor"]
    end
    subgraph OUT["Export Interfaces"]
        SOCK["Interior V2L Socket or Mode 3 Adapter"]
        GRID["External EVSE and Certified Meter G3 V2G"]
    end
    subgraph SUP["Supervision G2 and G3"]
        CCM["ECU-EN-CCM Plug PP CP and Lock"]
        ISO["ECU-EN-ISO15118 Vehicle EVCC TLS 1.3"]
        PWR["ECU-EN-PWR Power Mode"]
        TSUP["ECU-EN-TSUP Thermal Derate"]
        CANFD["CAN FD E2E and SecOC"]
    end
    PACK --> HVJB
    HVJB -->|"HV DC and HVIL state"| HVFE
    HVFE --> INV
    INV --> ACFE
    ACFE --> SOCK
    ACFE --> GRID
    HVFE --> ISL
    ACFE --> INVC
    ACFE --> SYNC
    INVC --> GATE
    SYNC -->|"Sync and islanding inhibit"| GATE
    ISL -->|"Reverse-power and HVIL trip"| GATE
    MON -->|"Independent gate-off"| GATE
    GATE --> INV
    GATE -->|"Hardwired trip status"| SAFE
    SAFE -->|"Hardwired HV shutdown"| HVJB
    CCM -->|"Validated adapter and lock state"| CANFD
    ISO -->|"Authorised BPT schedule"| CANFD
    PWR -->|"EXPORT mode reservation"| CANFD
    TSUP -->|"Thermal derate ceiling"| CANFD
    BMS -->|"Discharge current limit"| CANFD
    CANFD --> DIAG
    DIAG --> INVC
    DIAG --> ISL
```

### 1.6 Isolation, reverse-power interlock and anti-islanding redundancy topology

Traces `REQ-EN-V2L-SAF-001..003`, `REQ-EN-V2L-IF-001..002`, `G-D6-04`.

```mermaid
flowchart TD
    A["Export request V2L socket or ISO 15118-20 BPT"] --> B{"Parked brake applied adapter detected?"}
    B -->|"no"| STBY["Export inhibited and contactors open"]
    B -->|"yes"| C{"Reverse-power interlock: no active AC or DC charge?"}
    C -->|"no"| STBY
    C -->|"yes"| D{"HVIL closed and isolation >= 100 Ohm/V DC?"}
    D -->|"no"| TRIP["Gate off within FTTI and hardwired HV trip"]
    D -->|"yes"| E{"V2G grid sync and anti-islanding certified parameter set valid?"}
    E -->|"no"| V2L["Production V2L standalone AC inverter only"]
    E -->|"yes"| F["Grid synchronized export with active islanding detection"]
    V2L --> G{"BMS SOC temp and thermal derate ceiling OK?"}
    F --> G
    G -->|"no"| DER["Derate or stop export"]
    G -->|"yes"| H["Gate enable A B and export within 3.6-3.7 kW V2L class"]
    H --> I{"Islanding grid desync or overcurrent or HVIL open?"}
    I -->|"yes"| TRIP
    I -->|"no"| H
    TRIP --> SAFE["Independent G4 HV shutdown and Dem freeze frame"]
```

---

## 2. Use cases

| Use case | Trigger and preconditions | Participants | Expected outcome | Linked scenarios |
|---|---|---|---|---|
| `UC-EN-V2L-001` Production V2L AC export to external equipment (~3.6–3.7 kW class) | Stationary, parking brake applied, interior socket or adapter detected, SOC above export floor *(illustrative)*; plain V2L outside ISO 15118 | `ECU-EN-V2L`, `ECU-EN-CCM`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-PT-BMS`, `ECU-EN-PWR` | Bidirectional inverter supplies 230 V AC within SOC/temperature/current limits; reverse-power interlock held | `SCN-EN-V2L-005` |
| `UC-EN-V2L-002` Reverse-power interlock during charging session | AC or DC charge active, plug/CP valid per IEC 61851-1 | `ECU-EN-V2L`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-HV-JB` | Export permanently inhibited while charging; no simultaneous charge and export | `SCN-EN-AC-001`, `SCN-EN-V2L-005` |
| `UC-EN-V2L-003` Programme-gated V2G / V2H bidirectional export via ISO 15118-20 | EVCC SECC mutual TLS 1.3, `AC_BPT`/`DC_BPT` authorized, certified meter, regional grid-code approval *(assumption)* | `ECU-EN-V2L`, `ECU-EN-ISO15118`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-BMS` | Dynamic-control-mode export with anti-islanding and BMS discharge envelope | `SCN-EN-BPT-004` |
| `UC-EN-V2L-004` Anti-islanding and grid-desync protection | Utility grid loss or frequency/voltage excursion beyond certified grid-code limits *(assumption)* | `ECU-EN-V2L`, `ECU-EN-ISO15118`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | Export gate disabled within certified trip time, contactors open, DTC latched | `SCN-EN-BPT-004` |
| `UC-EN-V2L-005` HV isolation and HVIL breach during export | Isolation resistance below ISO 6469-3 / UN R100 floor or HVIL opens (including connector unmating) | `ECU-EN-V2L`, `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ECU-PT-BMS` | Gate off within FTTI, hard-wired HV shutdown, <= 0.2 J or < 30 V AC / 60 V DC at exposed contacts | `SCN-EN-TRM-011`, `SCN-EN-V2L-005` |
| `UC-EN-V2L-006` Thermal or BMS discharge-envelope derate during export | Cell temperature, SOC or coolant ceiling approached; derate from `ECU-EN-TSUP` / `ECU-PT-BMS` | `ECU-EN-V2L`, `ECU-EN-TSUP`, `ECU-PT-BMS`, `ECU-EN-PWR` | Export power linearly reduced or stopped without grid-desync hazard | `SCN-EN-THM-010`, `SCN-EN-V2L-005` |
| `UC-EN-V2L-007` Diagnostics, grid-code calibration and export functional test | Service tool via DoIP/CAN FD; `0x29` Authentication or `0x27` SecurityAccess unlocked | `ECU-EN-V2L`, `ECU-EN-CCM`, `Dem`/`Dcm` | `0x19` freeze frame, `0x22` DID read, `0x31` islanding/relay self-test, CRC-checked grid-code calibration write | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |

---

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-FUN-001` | SYS.1 / SWE.1 | In production V2L configuration, `ECU-EN-V2L` shall supply single-phase AC export up to the 3.6 kW / 3.7 kW / 16 A class from the traction battery only when vehicle is stationary, parking brake applied, adapter/socket detected and no charging session is active. | Production-mature V2L feature boundary | ASIL-D *(illustrative)* / P0 | `REQ-EN-FUN-002`, `REQ-EN-CFG-002`, `UC-EN-005`; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9 | HIL V2L export acceptance and interlock test (`ATP-EN-V2L-SYS1`, `STP-EN-V2L-SYS2`) | `SCN-EN-V2L-005` |
| `REQ-EN-V2L-FUN-002` | SYS.1 / SWE.1 | In programme-gated V2G configuration, `ECU-EN-V2L` shall consume authorised `AC_BPT` / `DC_BPT` export setpoints from `ECU-EN-ISO15118` (vehicle EVCC) via the gateway and execute grid-synchronized bidirectional transfer within the certified grid-code parameter set. | Standards-ready V2G separated from production V2L | ASIL-D *(illustrative)* / P0 | [ISO 15118-20:2022](https://www.iso.org/standard/77845.html), [Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-FUN-002` | EVCC/SECC simulator + grid-simulator HIL (`STP-EN-V2L-SYS2`) | `SCN-EN-BPT-004` |
| `REQ-EN-V2L-FUN-003` | SYS.2 / SWE.1 | `SWC-EN-V2L-INV` shall execute bounded bidirectional AC current/voltage control with soft-start, current limiting and controlled shutdown, respecting BMS discharge envelope and `ECU-EN-TSUP` thermal ceilings. | Prevent inverter overcurrent and cell over-discharge | ASIL-D *(illustrative)* / P0 | `MOD-EN-V2L-INV`; `REQ-EN-ENV-003` | HIL load-step and derate propagation (`ITP-EN-V2L-SWE2`) | `SCN-EN-V2L-005`, `SCN-EN-THM-010` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-PER-001` | SWE.1 / SWE.2 | Inverter current control runnable shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the dedicated core. | Deterministic AC waveform and current limiting | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002`; `ARCH-EN-SW-V2L` | WCET measurement and scheduling trace (`ITP-EN-V2L-SWE2`) | `SCN-EN-V2L-005` |
| `REQ-EN-V2L-PER-002` | SYS.2 / HWE | Isolation/HVIL fault or anti-islanding trip plus local gate-driver disable shall complete within FTTI < 20 ms *(illustrative)* and within the certified regional grid-code trip time *(assumption)* without Ethernet or HPC involvement. | G1 hard real-time safety loop and grid anti-islanding | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-001`, `REQ-EN-SAF-001/003`; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) accessed 2026-12-26 | HIL fault-injection timing capture and grid-islanding bench (`STP-EN-V2L-SYS2`, `STP-EN-V2L-HWE`) | `SCN-EN-BPT-004`, `SCN-EN-TRM-011` |
| `REQ-EN-V2L-PER-003` | SYS.2 / SWE.2 | CAN FD safety-relevant signals shall be supervised with E2E CRC + counter and timeout <= 50 ms *(illustrative)*; SecOC authentication failure shall force export-inhibit within one control period *(illustrative)*. | Stale or spoofed setpoint protection | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E/SecOC corruption and bus-loss injection (`ITP-EN-V2L-SWE2`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended energized export connector, sustained export on HVIL open or isolation breach, and grid backfeed during islanding; safe state = gate-driver disable plus hard-wired HV shutdown via `ECU-SY-SAFE`, with unmated live parts < 30 V AC / 60 V DC or <= 0.2 J and <= 2 mA AC / <= 10 mA DC touch current. | HARA: electric shock, fire, personnel and grid-maintenance backfeed | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) accessed 2026-12-26; `REQ-EN-SAF-001`, `REQ-EN-SAF-003` | FTA/FFI + dual-fault HIL injection and isolation/de-energization measurement (`ATP-EN-V2L-SYS1`, `STP-EN-V2L-SYS2`) | `SCN-EN-TRM-011`, `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-V2L-SAF-002` | SYS.2 / HWE | The bidirectional stage and independent monitor shall use dual-inverted export-enable storage (`enable_a` / `enable_b`) and hardware gate-off so a single stuck bit or monitor fault cannot enable export. | Random hardware fault control, FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-V2L-SWE4`, `STP-EN-V2L-HWE`) | `SCN-EN-V2L-005` |
| `REQ-EN-V2L-SAF-003` | SWE.1 / SWE.3 | `SWC-EN-V2L-ISLAND` shall enforce regional grid-code anti-islanding and reverse-power interlock before and during export, tripping within the certified grid-code limit *(assumption)*; ISO 15118-20 governs the signalling session, not grid-code or electrical-shock limits. | Prevent backfeed to personnel or grid maintenance | ASIL-D *(illustrative)* / P0 | `REQ-EN-SAF-003`; [SAE J3072](https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26 | Grid-simulator islanding test (`STP-EN-V2L-HWE`) | `SCN-EN-BPT-004`, `SCN-EN-V2L-005` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-SEC-001` | SYS.2 / SWE.1 | Safety-relevant CAN FD PDUs from and to `ECU-EN-V2L` shall carry SecOC MAC with freshness counter; failed authentication shall be reported to Dem and force export-inhibit. | Prevent spoofed export setpoints or forged islanding-clear flags | SEC / ASIL-D *(illustrative)* / P0 | [AUTOSAR CP SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26; `REQ-EN-SEC-003` | SecOC negative test and fuzzing (`ITP-EN-V2L-SWE2`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-V2L-SEC-002` | SWE.1 / SWE.2 | Diagnostic write services (`0x2E` grid-code calibration, `0x31` export routine control) shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response; no private key or billing material shall be exposed via DID reads. | Protect grid-code calibration and diagnostic privilege | SEC / P0 | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Diagnostic auth negative test (`ITP-EN-V2L-SWE2`) | `SCN-EN-BPT-004` |
| `REQ-EN-V2L-SEC-003` | SWE.1 / SWE.2 | OTA staging of inverter firmware and regional grid-code parameter sets shall use A/B slots, signature verification, rollback on boot failure and anti-downgrade; a CRC-invalid grid-code set shall inhibit export. | UN R156 01 series SUMS safe update and regional certification integrity | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-004`, `REQ-EN-V2L-CFG-002`; [UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng) accessed 2026-12-26 | OTA fault-injection campaign (`STP-EN-V2L-SYS2`) | `SCN-EN-BPT-004` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-DIA-001` | SWE.1 / SWE.3 | The ECU shall report latched islanding, grid desync, reverse-power interlock, isolation and inverter overcurrent faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (`export_kw`, `ac_v`, `ac_i`, `grid_freq`, `iso_res_ohm_per_v`, `power_mode`) and occurrence counter. | Field diagnosability and grid-event forensics | ASIL-B *(illustrative)* / P0 | [AUTOSAR CP Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-V2L-SWE2`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-V2L-DIA-002` | SWE.1 / SWE.2 | Diagnostic access over DoIP/CAN shall expose `0x22` DID reads for `export_kw`, `ac_v`, `ac_i`, `grid_freq`, `grid_sync`, `anti_island`, `bpt_setpoint`, `iso_res_ohm_per_v`, `v2l_mode` and `0x31` RID for relay, isolation and anti-islanding self-test. | Workshop and type-approval validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-V2L-SYS2`) | `SCN-EN-V2L-005` |
| `REQ-EN-V2L-DIA-003` | SWE.1 / SWE.3 | V2L standalone export faults and V2G/BPT session faults shall be recorded in separate DTCs with distinct freeze frames to preserve the production-versus-programme-gated boundary. | Root-cause isolation across feature variants | QM / ASIL-B *(illustrative)* / P1 | `DTC-EN-V2L-01..10` (Section 7); `G-D6-04` | Feature-segmented injected fault test (`UTP-EN-V2L-SWE3`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select V2L enable, V2G programme gate, regional grid-code parameter set, AC export rating and certified metering interface from authenticated config items. | Separate production V2L from ecosystem-gated V2G | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md); [G-D6-04](../web-evidence/06-energy-charging-thermal.md) | Variant matrix build and HIL smoke test (`STP-EN-V2L-SYS2`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-V2L-CFG-002` | SWE.1 / SWE.2 | Grid-code, islanding and export calibration shall be stored with CRC and monotonic version; invalid, region-mismatched or downgraded calibration shall inhibit export and set `DTC-EN-V2L-08` *(illustrative)*. | Prevent uncertified grid-code operation after OTA or service | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-V2L-SEC-003` | Calibration corruption injection (`UTP-EN-V2L-SWE4`) | `SCN-EN-BPT-004` |
| `REQ-EN-V2L-CFG-003` | SYS.2 / HWE | Hardware strapping or authenticated config shall select HV voltage class (400 V / 800 V *(assumption)*), reinforced isolation component set and socket/adapter wiring for the target variant. | Prevent overvoltage and incompatible export connector | ASIL-D *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) accessed 2026-12-26; `ARCH-EN-HW-001` | Config/strapping mismatch bench test (`STP-EN-V2L-HWE`) | `SCN-EN-V2L-005` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-IF-001` | SYS.2 / SWE.2 | CAN FD signals `export_kw`, `grid_sync`, `anti_island`, `bpt_setpoint`, `ac_v`, `ac_i`, `v2l_mode`, `iso_res_ohm_per_v` shall carry E2E CRC + sequence counter and timeout supervision *(illustrative)*. | Detect corrupted or stale export commands | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2EXf SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-V2L-SWE2`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-V2L-IF-002` | SYS.2 / HWE | Hardware interfaces shall include HV DC+ / DC- sense, HVIL loop, isolated AC voltage/current sense, export relay and proximity/interlock input, isolation monitor interface and hard-wired gate-off/status lines to `ECU-SY-SAFE`. | Physical export and safety handoff | ASIL-D *(illustrative)* / P0 | `ARCH-EN-HW-001`; `REQ-EN-IF-001` | Pin-level HIL and isolation bench (`STP-EN-V2L-HWE`) | `SCN-EN-TRM-011`, `SCN-EN-V2L-005` |
| `REQ-EN-V2L-IF-003` | SYS.2 / SWE.2 | `ECU-EN-V2L` shall consume authorised BPT schedule from `ECU-EN-ISO15118` (vehicle EVCC, TLS 1.3 client) and mode/derate advisories from `ECU-EN-PWR` / `ECU-EN-TSUP` via SOME/IP-to-CAN FD gateway translation with local plausibility bounds. | Zonal-to-HPC interoperability without delegating G1 safety | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003/004`; [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) accessed 2026-12-26 | SOME/IP-SD and translator conformance (`ITP-EN-V2L-SWE2`) | `SCN-EN-BPT-004`, `SCN-EN-V2L-005` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-V2L-ENV-001` | HWE / SYS.2 | LV control electronics shall withstand ISO 16750-2 Code A 6–16 V, 18 V / 400 ms transient overvoltage and load-dump pulse 4.6.4 without uncontrolled gate-driver enable or loss of hard-wired trip; OEM LV 124 E-series mapping *(assumption)*. | Automotive electrical transient robustness | ASIL-B / ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [LV 124 E-05 public copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-V2L-HWE`) | `SCN-EN-V2L-005` |
| `REQ-EN-V2L-ENV-002` | HWE / SYS.2 | V2L and V2G export modes shall satisfy UN R10 07-series conducted and radiated emission and immunity requirements while connected to AC or DC supply networks and while exporting power. | Type-approval EMC for grid-connected and export operation | QM / ASIL-D *(illustrative)* / P0 | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-ENV-001` accessed 2026-12-26 | UN R10 EMC chamber test in export mode (`STP-EN-V2L-HWE`) | `SCN-EN-V2L-005`, `SCN-EN-BPT-004` |
| `REQ-EN-V2L-ENV-003` | HWE / SYS.2 | The HV-LV and HV-AC barriers shall maintain >= 100 Ohm/V DC isolation resistance (and >= 500 Ohm/V AC or combined AC/DC per ISO 6469-3 route) over life, with periodic or continuous monitoring and driver warning below limit. | Electric-shock protection in export mode | ASIL-D *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) accessed 2026-12-26 | Isolation measurement per UN R100 Annex 5A (`STP-EN-V2L-HWE`) | `SCN-EN-TRM-011`, `SCN-EN-V2L-005` |
| `REQ-EN-V2L-ENV-004` | HWE | Hardware shall meet ISO 16750-4 climatic loads for its mounting location (HV bay / charge port), including low/high-temperature storage and thermal shock *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-004` | Climatic chamber qualification (`STP-EN-V2L-HWE`) | `SCN-EN-V2L-005` |

---

## 4. V-Model chain and paired test artefacts

Development (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) and test (`ATP`, `STP`, `ITP`, `UTP`) artefacts are paired 1:1 under the Spec Kit + `spec-kit-v-model` schema; local toolchain directories are referenced only as plain code (`spec-kit-v-model`, `.opencode/`, `.specify/`), never as links.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-V2L-DOM-001`, `HAZ-EN-V2L-001` | V2L production-vs-V2G programme-gated policy, ISO 6469-3 / UN R100 electrical safety, ISO 15118-20 / Amd 1:2026 and regional grid-code envelope, variants `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` | `ATP-EN-V2L-DOM-001` | Vehicle acceptance: 3.6–3.7 kW V2L export, reverse interlock, isolation, anti-islanding certification evidence | `ECU-EN-V2L`, `ECU-EN-CCM`, `ECU-EN-ISO15118` | G0->G1 |
| `SYS.1` | `REQ-EN-V2L-SYS1-001` | Customer-visible functions `UC-EN-V2L-001..007`; Safety Goal (no unintended energized export or grid backfeed), FTTI *(illustrative)* | `ATP-EN-V2L-SYS1-001` | HARA/SOTIF acceptance, V2L/V2G feature-gate audit, driver warning checks | `ECU-EN-V2L`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | G1 |
| `SYS.2` | `SYS-EN-V2L-001`, `HAZ-EN-V2L-002` | `EDGE-LOCAL` allocation, TSR, FTTI budget, G1/G4 hard-wired safe-state path, E2E/SecOC topology, EVCC setpoint boundary | `STP-EN-V2L-SYS2-001` | HIL system test: V2L load sweep, charging interlock, islanding, isolation fault, E2E loss, OTA precondition | `ECU-EN-V2L`, `ECU-EN-CCM`, `ECU-EN-ISO15118`, `ECU-EN-PWR` | G2 |
| `HWE` | `ARCH-EN-V2L-HW-001` | Bidirectional isolated inverter, AC relay and sense, reinforced barrier, independent monitor, ISO 16750-2/-4, UN R10 and grid-code margins | `STP-EN-V2L-HWE-001` | Electrical bench, transient pulse, EMC chamber, thermal chamber, isolation and grid-islanding measurement | `ECU-EN-V2L` | G2 |
| `SWE.1` | `REQ-EN-V2L-SWE1-001` | SSR for inverter control, grid sync, islanding, reverse interlock, dual-inverted enable, Dem reporting, SecOC/E2E, config CRC | `STP-EN-V2L-SWE1-001` | SIL software-requirement verification with ADC fault injection and diagnostic stimulus | `SWC-EN-V2L-INV`, `-SYNC`, `-ISLAND`, `-DIAG` | G3 |
| `SWE.2` | `ARCH-EN-V2L-SW-001` | AUTOSAR CP layering, SWC partitioning, RTE/VFB ports, runnable scheduling, E2EXf/SecOC/Dem/Dcm wiring and SOME/IP advisory translation | `ITP-EN-V2L-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, BPT setpoint translation | `SWC-EN-V2L-INV`, `-SYNC`, `-ISLAND`, `-DIAG` | G3 |
| `SWE.3` | `MOD-EN-V2L-001` | Runnable and state-machine contracts, PI state, sync/islanding detectors, debounce filters, safe-state branches, return codes | `UTP-EN-V2L-SWE3-001` | Module unit test with boundary AC/grid values, injected E2E CRC corruption, stubbed Dem | `MOD-EN-V2L-INV`, `MOD-EN-V2L-SYNC`, `MOD-EN-V2L-ISLAND`, `MOD-EN-V2L-DIAG` | G4 |
| `SWE.4` | `MOD-EN-V2L-002` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enables, bounded loops, explicit initialisation | `UTP-EN-V2L-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET worst-case check | All `SWC-EN-V2L-*` | G5 |

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-EN-V2L-DOM-001` -> `REQ-EN-V2L-SYS1-001` -> `SYS-EN-V2L-001` -> `REQ-EN-V2L-SWE1-001` -> `ARCH-EN-V2L-SW-001` -> `MOD-EN-V2L-001` -> `MOD-EN-V2L-002` | `book/04-requirements/traceability-matrix.md` (D6 `ECU-EN-V2L` rows) | **Status**: Approved |
| `ATP-EN-V2L-DOM-001` <-> `REQ-EN-V2L-DOM-001`; `ATP-EN-V2L-SYS1-001` <-> `REQ-EN-V2L-SYS1-001`; `STP-EN-V2L-SYS2-001` <-> `SYS-EN-V2L-001`; `STP-EN-V2L-HWE-001` <-> `ARCH-EN-V2L-HW-001`; `ITP-EN-V2L-SWE2-001` <-> `ARCH-EN-V2L-SW-001`; `UTP-EN-V2L-SWE3-001` <-> `MOD-EN-V2L-001`; `UTP-EN-V2L-SWE4-001` <-> `MOD-EN-V2L-002` | `specs/*/v-model/traceability-matrix.md` (D6 slice) | **Status**: Approved |
| `HAZ-EN-V2L-001` (Safety Goals) -> `HAZ-EN-V2L-002` (TSR/FSR) -> `REQ-EN-V2L-SWE1-001` (SSR) -> `MOD-EN-V2L-001` (safety mechanism) -> `MOD-EN-V2L-002` (defensive guard) | D6 safety case FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `Implements` directives and paired gate status

| Development artefact | `Implements` directive (explicit requirement IDs) | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-EN-V2L-DOM-001` / `HAZ-EN-V2L-001` | `Implements: REQ-EN-CFG-001..003`, `UC-EN-V2L-001..007`, `REQ-EN-CFG-002` (V2L vs V2G gate) | `ATP-EN-V2L-DOM-001` | `**Status**: Approved` |
| `REQ-EN-V2L-SYS1-001` | `Implements: REQ-EN-FUN-002`, `REQ-EN-SAF-001`, `REQ-EN-SAF-003`, `REQ-EN-V2L-FUN-001..002`, `REQ-EN-V2L-SAF-001` | `ATP-EN-V2L-SYS1-001` | `**Status**: Approved` |
| `SYS-EN-V2L-001` / `HAZ-EN-V2L-002` | `Implements: REQ-EN-PER-001`, `REQ-EN-V2L-FUN-003`, `REQ-EN-V2L-PER-001..003`, `REQ-EN-V2L-SAF-002..003`, `REQ-EN-V2L-SEC-001`, `REQ-EN-V2L-IF-001..003` | `STP-EN-V2L-SYS2-001` | `**Status**: Approved` |
| `ARCH-EN-V2L-HW-001` | `Implements: REQ-EN-ENV-001`, `REQ-EN-V2L-ENV-001..004`, `REQ-EN-V2L-IF-002` | `STP-EN-V2L-HWE-001` | `**Status**: Approved` |
| `REQ-EN-V2L-SWE1-001` | `Implements: REQ-EN-DIA-001..002`, `REQ-EN-V2L-DIA-001..003`, `REQ-EN-V2L-SEC-002..003`, `REQ-EN-V2L-CFG-002` | `STP-EN-V2L-SWE1-001` | `**Status**: Approved` |
| `ARCH-EN-V2L-SW-001` | `Implements: REQ-EN-V2L-PER-001`, `REQ-EN-V2L-PER-003`, `REQ-EN-V2L-IF-001`, `REQ-EN-V2L-IF-003`, `REQ-EN-IF-002..004` | `ITP-EN-V2L-SWE2-001` | `**Status**: Approved` |
| `MOD-EN-V2L-001` | `Implements: MOD-EN-V2L-INV`, `MOD-EN-V2L-SYNC`, `MOD-EN-V2L-ISLAND`, `MOD-EN-V2L-DIAG` | `UTP-EN-V2L-SWE3-001` | `**Status**: Approved` |
| `MOD-EN-V2L-002` | `Implements: REQ-EN-V2L-SAF-001..002`, `REQ-EN-V2L-CFG-002` dual-inverted safety enable and defensive C guards | `UTP-EN-V2L-SWE4-001` | `**Status**: Approved` |

---

## 5. Function-level decision and interaction views

### 5.1 Export enable decision flowchart (FR / ALG)

Traces `REQ-EN-V2L-FUN-001..003`, `REQ-EN-V2L-SAF-001..003`, `REQ-EN-V2L-CFG-002`, `REQ-EN-V2L-IF-001`; the isolation floor follows [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) / [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) (accessed 2026-12-26).

```mermaid
flowchart TD
    A["Export request socket adapter or ISO 15118-20 BPT"] --> B{"Variant gate and grid-code CRC valid?"}
    B -->|"no"| SAFE["Export inhibit and DTC-EN-V2L-08"]
    B -->|"yes"| C{"Stationary brake applied and reverse interlock clear?"}
    C -->|"no"| INH["Export inhibited and contactors open"]
    C -->|"yes"| D{"HVIL closed and isolation >= 100 Ohm/V DC?"}
    D -->|"no"| SAFE
    D -->|"yes"| E{"E2E and SecOC on CAN FD valid?"}
    E -->|"no"| F["Inhibit export and Dem security event"]
    E -->|"yes"| G{"V2G BPT session active?"}
    G -->|"no"| V2L["Production V2L path: standalone 3.6-3.7 kW AC inverter"]
    G -->|"yes"| H{"Grid sync and anti-islanding criteria met?"}
    H -->|"no"| TRIP["Islanding trip and gate off"]
    H -->|"yes"| SYNC["Grid-synchronized export with anti-islanding active"]
    V2L --> I{"BMS SOC temp and thermal ceiling OK?"}
    SYNC --> I
    I -->|"no"| DER["Linear derate or export stop"]
    I -->|"yes"| EN["Dual-inverted export gate enable A B"]
    EN --> J{"Overcurrent desync isolation or HVIL fault?"}
    J -->|"yes"| TRIP
    J -->|"no"| EN
    TRIP --> SAFE
    SAFE --> HV["Hardwired HV shutdown via ECU-SY-SAFE"]
    F --> HV
```

### 5.2 System interaction sequence with fault injection (SYS.2 / SWE.2)

Traces `REQ-EN-V2L-PER-002`, `REQ-EN-V2L-SAF-001..003`, `REQ-EN-V2L-IF-001..003`, `REQ-EN-V2L-DIA-001`.

```mermaid
sequenceDiagram
    actor DRV as "Driver"
    participant CCM as "ECU-EN-CCM"
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant V2L as "ECU-EN-V2L"
    participant INVC as "SWC-EN-V2L-INV"
    participant ISL as "SWC-EN-V2L-ISLAND"
    participant BMS as "ECU-PT-BMS"
    participant SAFE as "ECU-SY-SAFE"
    participant HVJB as "ECU-PT-HV-JB"
    participant DEM as "Dem and Dcm"
    DRV->>CCM: "Adapter detected and parking brake applied"
    CCM->>V2L: "Validated adapter and no active charge via E2E CAN FD"
    ISO->>V2L: "Authorised BPT setpoint with SecOC MAC"
    BMS->>V2L: "Discharge current limit and SOC envelope"
    INVC->>V2L: "Soft-start and controlled AC export"
    Note over CCM,BMS: "Fault injection: grid islanding or isolation below ISO 6469-3 floor"
    alt "Islanding or isolation or HVIL fault"
        ISL->>V2L: "Gate-off request inside FTTI"
        V2L->>SAFE: "Hardwired export trip status"
        SAFE->>HVJB: "Open HV contactors"
        V2L->>DEM: "Log DTC-EN-V2L-04 or 05 and freeze frame"
        DEM-->>DRV: "Warning telltale"
    else "Normal export"
        V2L-->>DRV: "Export power within 3.6-3.7 kW V2L class or BPT setpoint"
    end
```

### 5.3 Export operating state machine (SWE.3)

Traces `REQ-EN-V2L-FUN-001..003`, `REQ-EN-V2L-SAF-001`, `REQ-EN-V2L-CFG-002`.

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY Export Inhibited" as STBY
    state "ARMED Interlocks Valid" as ARM
    state "V2L_AC Standalone Export" as V2L
    state "V2G_BPT Grid Synchronized" as BPT
    state "DERATE Thermal or BMS Limited" as DER
    state "SAFE_STATE Gate Off" as SAFE
    state "SERVICE Diagnostic" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake reason valid and config CRC OK"
    STBY --> ARM : "Stationary brake adapter and reverse interlock clear"
    ARM --> V2L : "V2L feature enabled and isolation OK"
    ARM --> BPT : "V2G programme gate and BPT authorization valid"
    V2L --> DER : "Thermal or BMS or export ceiling reached"
    BPT --> DER : "Thermal or BMS or grid-setpoint derate"
    DER --> V2L : "Margin recovered in V2L mode"
    DER --> BPT : "Margin recovered in BPT mode"
    V2L --> STBY : "Adapter removed or session stopped"
    BPT --> STBY : "BPT session ended"
    V2L --> SAFE : "Isolation HVIL overcurrent or interlock fault"
    BPT --> SAFE : "Islanding grid desync or isolation fault"
    DER --> SAFE : "Escalated fault or overtemperature trip"
    SAFE --> STBY : "Fault cleared and service reset"
    STBY --> DIAG : "UDS 0x29 unlocked diagnostic session"
    DIAG --> STBY : "Diagnostic session closed"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

---

## 6. Per-SWC design

Four concrete SWCs implement the domain-level allocation (`SWC-EN-V2L-INV`, `-SYNC`, `-ISLAND`, `-DIAG` per [D6 domain](../domains/06-energy-charging-thermal.md) §6). All run on AUTOSAR CP with RTE/VFB ports, E2EXf inverse transformers for safety-relevant CAN FD I-signals and Dem/Dcm BSW services.

### 6.1 `SWC-EN-V2L-INV` — Bidirectional Inverter Control and Soft-Start

**Responsibility:** bounded bidirectional AC current/voltage regulation, soft-start, current limiting, export ceiling enforcement and dual-inverted gate-enable handoff. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC on dedicated core, 1 ms *(illustrative)* cyclic runnable.  
**Interface contract:** reads `ac_v`, `ac_i`, `hv_dc_v`, `export_target_kw`, `bms_discharge_limit`, `thermal_ceiling`, `inhibit_mask`; writes `pwm_duty`, `enable_a`, `enable_b`, `export_kw`, Dem events.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    ADC["AC voltage current and HV DC sense"] --> FILT["Slope filter and ADC plausibility"]
    SET["Rte_Read_ExportTarget and BMSLimit"] --> CLAMP["Ceiling clamp and rate limiter"]
    FILT --> PI["AC current PI regulator with anti-windup"]
    CLAMP --> PI
    PI --> PWM["PWM duty limiter and deadtime"]
    PWM --> DUAL["Dual-inverted safety enable A B"]
    INH["Rte_Read_Inhibit from SYNC ISLAND and DIAG"] --> DUAL
    DUAL --> GATE["Hardware Gate Driver and Desat"]
    PWM --> MON["Independent monitor cross-check"]
    MON --> GATE
```

#### 6.1.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["1 ms inverter runnable"] --> B{"Inhibit flag set?"}
    B -->|"yes"| Z["Zero duty and disable A B"]
    B -->|"no"| C{"State SOFT_START?"}
    C -->|"yes"| D{"AC current below inrush ceiling?"}
    D -->|"yes"| E["Advance soft-start ramp"]
    D -->|"no"| T["Increment inrush timeout counter"]
    T --> U{"Counter above calibrated limit?"}
    U -->|"yes"| Z
    U -->|"no"| E
    C -->|"no"| F{"AC current above export ceiling or BMS limit?"}
    F -->|"yes"| J["Clamp duty to safe export ceiling and set derate flag"]
    F -->|"no"| K["PI update with anti-windup"]
    E --> L["Write dual-inverted enables"]
    J --> L
    K --> L
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant INVC as "SWC-EN-V2L-INV"
    participant ISL as "SWC-EN-V2L-ISLAND"
    participant GATE as "Hardware Gate Driver"
    participant DEM as "Dem"
    RTE->>INVC: "Read ac_v ac_i hv_dc_v and export_target_kw"
    INVC->>ISL: "Request export permission"
    ISL-->>INVC: "Envelope OK or inhibit reason"
    alt "Envelope OK"
        INVC->>GATE: "Ramp duty and set enable_a 0x5A5A enable_b 0xA5A5"
        GATE-->>RTE: "Report export_kw and desat status"
    else "Inhibit or inrush timeout"
        INVC->>GATE: "Clear enable_a and set enable_b to safe inverse"
        INVC->>DEM: "Dem_SetEventStatus FAILED for overcurrent or inhibit"
    end
```

#### 6.1.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "RAMP_INIT" as RI
    state "RAMP_ACTIVE" as RA
    state "REGULATE_EXPORT" as RG
    state "CURRENT_LIMIT" as CL
    state "GATE_OFF" as GO
    [*] --> RI
    RI --> RA : "Interlocks clear and isolation OK"
    RA --> RG : "AC output stable within debounce window"
    RA --> GO : "Inrush trip or soft-start timeout"
    RG --> CL : "Export current above calibrated ceiling"
    CL --> RG : "Current below ceiling with hysteresis"
    RG --> GO : "Isolation HVIL islanding or desat fault"
    CL --> GO : "Sustained short circuit"
    GO --> RI : "Fault cleared and restart command"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `ac_v`, `ac_i`, `hv_dc_v`, `export_target_kw`, `bms_discharge_limit`, `thermal_ceiling`, `inhibit_mask`.
- **Outputs:** `pwm_duty`, `enable_a`, `enable_b`, `export_kw`, `inverter_derate_flag`, Dem events.
- **Scheduling:** 1 ms *(illustrative)* cyclic runnable, WCET <= 400 us *(illustrative)*; inhibit evaluation precedes PI update in the same cycle.
- **Calibration (`MOD-EN-V2L-INV`):** soft-start ramp 50–200 ms *(illustrative)*, 3.6–3.7 kW V2L export ceiling *(sourced class)*, PI gains, inrush ceiling, current-limit hysteresis — CRC-protected.
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-06` (inverter overcurrent/short circuit), `DTC-EN-V2L-07` (soft-start timeout), `DTC-EN-V2L-09` (gate-driver desat/stuck). UDS `0x19` freeze frame + `0x31` inverter self-test *(illustrative)*.

### 6.2 `SWC-EN-V2L-SYNC` — Grid Synchronization (V2G Programme Gate)

**Responsibility:** AC phase/frequency/voltage synchronization and BPT setpoint plausibility for programme-gated V2G/V2H; inhibited in plain V2L standalone mode. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC, 1 ms *(illustrative)* sync estimator.  
**Interface contract:** reads `grid_v`, `grid_freq`, `bpt_setpoint`, `grid_code_crc`; writes `grid_sync`, `sync_ok`, `sync_inhibit`.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    AC["Grid voltage and frequency sensing"] --> PLL["Phase locked loop and ROCOF estimator"]
    BPT["Authorised BPT setpoint via E2E"] --> LIM["Setpoint plausibility clamp"]
    GC["Authenticated regional grid-code CRC"] --> LIM
    PLL --> CMP["Voltage frequency and phase window check"]
    LIM --> CMP
    CMP --> SYNC["grid_sync and sync_ok"]
    SYNC --> INH["sync_inhibit to SWC-EN-V2L-INV"]
```

#### 6.2.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Sync runnable"] --> B{"V2G programme gate and grid-code CRC valid?"}
    B -->|"no"| OFF["sync_ok false and inhibit V2G export"]
    B -->|"yes"| C{"BPT setpoint inside BMS and grid-code window?"}
    C -->|"no"| OFF
    C -->|"yes"| D{"Grid voltage frequency phase and ROCOF within certified window?"}
    D -->|"no"| OFF
    D -->|"yes"| E["Publish grid_sync true and setpoint to INV"]
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant ISO as "ECU-EN-ISO15118 EVCC"
    participant SYNC as "SWC-EN-V2L-SYNC"
    participant INVC as "SWC-EN-V2L-INV"
    participant ISL as "SWC-EN-V2L-ISLAND"
    ISO->>SYNC: "Authorised BPT schedule and active power setpoint"
    SYNC->>SYNC: "PLL lock and grid-code window check"
    alt "Grid synchronized"
        SYNC->>INVC: "sync_ok true and bounded export setpoint"
    else "Out of window"
        SYNC->>ISL: "sync_inhibit and Dem event"
        ISL->>INVC: "Gate-off request"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `grid_v`, `grid_freq`, `bpt_setpoint`, `grid_code_crc`, `v2g_gate`.
- **Outputs:** `grid_sync`, `sync_ok`, `sync_inhibit`, Dem events.
- **Scheduling:** 1 ms *(illustrative)* PLL update; DTC on sync loss.
- **Calibration (`MOD-EN-V2L-SYNC`):** regional voltage/frequency/ROCOF windows and PLL bandwidth *(assumption)* pending grid-code certification.
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-03` (grid desynchronization), `DTC-EN-V2L-08` (grid-code CRC invalid). UDS `0x22` `grid_sync`, `0x22` `grid_freq`.

### 6.3 `SWC-EN-V2L-ISLAND` — Anti-Islanding, Reverse-Power & HV Safety Interlock

**Responsibility:** enforce reverse-power interlock against charging, regional anti-islanding detection, HVIL/isolation boundary and hard-wired safe-state escalation independent of HPC availability. ASIL-D *(illustrative)*.  
**AUTOSAR partition:** CP Safety SWC with direct access to independent safety monitor and hard-wired escalation line.  
**Interface contract:** reads `charge_active`, `adapter_state`, `hvil_ok`, `iso_res_ohm_per_v`, `islanding_flags`, `sync_ok`; writes `export_inhibit`, `escalation_req`, `enable_a`, `enable_b`, Dem events.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    CHG["Charge active and adapter state from CCM"] --> REV["Reverse-power interlock"]
    HV["HVIL and isolation resistance monitor"] --> ISOK["ISO 6469-3 boundary check"]
    ISL["Islanding detectors ROCOF frequency voltage"] --> TRIP["Regional grid-code trip evaluator"]
    SYNC["sync_ok from SWC-EN-V2L-SYNC"] --> TRIP
    REV --> OR["Safety OR tree"]
    ISOK --> OR
    TRIP --> OR
    OR --> DUAL["Dual-inverted export-inhibit storage"]
    DUAL --> HW["Independent monitor and hardwired safe-state line"]
    OR --> DEM["Dem event reporting"]
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Interlock and islanding runnable"] --> B{"Charge active or adapter invalid?"}
    B -->|"yes"| INH["Assert export_inhibit and clear enables A B"]
    B -->|"no"| C{"HVIL closed and isolation >= 100 Ohm/V DC?"}
    C -->|"no"| TRIP["Assert hardwired thermal or electrical trip and HV shutdown"]
    C -->|"yes"| D{"V2G active and islanding or sync criteria failed?"}
    D -->|"yes"| TRIP
    D -->|"no"| E["Release inhibit with dual-inverted validity check"]
    INH --> DEM["Report DTC and freeze frame"]
    TRIP --> DEM
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant CCM as "ECU-EN-CCM"
    participant ISL as "SWC-EN-V2L-ISLAND"
    participant MON as "Independent Safety Monitor"
    participant SAFE as "ECU-SY-SAFE"
    participant HVJB as "ECU-PT-HV-JB"
    participant DEM as "Dem"
    CCM->>ISL: "charge_active false and adapter lock valid"
    ISL->>ISL: "Check HVIL and ISO 6469-3 isolation floor"
    alt "Islanding or isolation or interlock fault"
        ISL->>MON: "Clear dual-inverted enables and assert hardwired line"
        MON->>SAFE: "Electrical safe-state request inside FTTI"
        SAFE->>HVJB: "Open HV contactors"
        ISL->>DEM: "Log DTC-EN-V2L-04 or 05 with freeze frame"
    else "All interlocks clear"
        ISL-->>MON: "Export inhibit released"
    end
```

#### 6.3.4 I/O, scheduling, calibration and failure modes

- **Inputs:** `charge_active`, `adapter_state`, `hvil_ok`, `iso_res_ohm_per_v`, `islanding_flags`, `sync_ok`, `enable_a`/`enable_b` feedback.
- **Outputs:** `export_inhibit`, `escalation_req`, Dem events, hard-wired trip status.
- **Scheduling:** 1 ms *(illustrative)* cyclic check with immediate hard-wired path on isolation/HVIL breach.
- **Calibration (`MOD-EN-V2L-ISLAND`):** regional anti-islanding thresholds and trip times *(assumption)*; ISO 6469-3 / UN R100 isolation floor is normative (100 Ohm/V DC, 500 Ohm/V AC).
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-02` (reverse-power interlock violation), `DTC-EN-V2L-04` (anti-islanding trip), `DTC-EN-V2L-05` (isolation/HVIL fault). UDS `0x19` freeze frame, `0x31` islanding self-test.

### 6.4 `SWC-EN-V2L-DIAG` — Diagnostics, UDS/Dem, SecOC & Calibration

**Responsibility:** Dem event memory and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x29`/`0x31` handling, E2E/SecOC fault aggregation, SOME/IP advisory translation and authenticated grid-code calibration storage. QM / ASIL-B *(illustrative)*.  
**AUTOSAR partition:** CP Diagnostics/Com SWC interfacing Dem, Dcm, E2EXf, SecOC and SOME/IP gateway.  
**Interface contract:** consumes E2E/SecOC error states, advisory timeouts and CRC checks; provides Dem events, DID/RID handlers and authenticated calibration buffers.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PDU["CAN FD and DoIP diagnostic PDU"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication or 0x27 SecurityAccess"]
    AUTH --> DID["0x22 DID read and 0x2E grid-code write"]
    DCM --> RID["0x31 relay and islanding test"]
    E2E["E2EXf and SecOC error status"] --> AGG["Fault aggregator and debounce"]
    SOME["SOME/IP BPT and advisory translation"] --> AGG
    CRC["Grid-code CRC and monotonic version"] --> AGG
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
    C -->|"yes"| E{"CRC region match and monotonic version valid?"}
    E -->|"no"| F["Reject write and set DTC-EN-V2L-08"]
    E -->|"yes"| G["Apply calibration or run RID"]
    B -->|"no"| H{"E2E SecOC or advisory timeout?"}
    H -->|"yes"| I["Report Dem event and export inhibit"]
    H -->|"no"| J["Refresh DID snapshot"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester"
    participant DCM as "Dcm and Dem"
    participant DIAG as "SWC-EN-V2L-DIAG"
    participant CFG as "Authenticated Config Store"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Authentication result"
    TST->>DCM: "UDS 0x19 ReadDTCInformation and 0x22 DID read"
    DCM->>DIAG: "Read freeze frame and export DID"
    DIAG-->>DCM: "export_kw ac_v ac_i grid_freq anti_island"
    DCM-->>TST: "DTC and DID response"
    TST->>DCM: "UDS 0x2E grid-code calibration write"
    DIAG->>CFG: "Verify CRC region and monotonic version"
    alt "CRC and region valid"
        CFG-->>DIAG: "Stored"
        DCM-->>TST: "Positive response"
    else "Invalid or downgraded"
        DIAG->>DCM: "Reject and report DTC-EN-V2L-08"
        DCM-->>TST: "Negative response"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** UDS requests, E2E/SecOC error statuses, SOME/IP advisory timeouts, calibration CRC/version.
- **Outputs:** Dem events and freeze frames, DID values, RID actuation results, authenticated calibration buffers.
- **Scheduling:** event-driven diagnostic tasks plus 100 ms *(illustrative)* cyclic DID snapshot refresh.
- **Failure modes / DTC/UDS:** `DTC-EN-V2L-08` (grid-code calibration CRC invalid), `DTC-EN-V2L-10` (E2E/SecOC loss). UDS `0x27` SecurityAccess and `0x29` Authentication per ISO 14229-1:2026 are distinct mechanisms; `0x29` is preferred for authenticated diagnostic access.

### 6.5 SWE.4 code-level safety pattern (ASIL-D export-enable guard)

Static allocation, dual-inverted safety storage, E2E/SecOC-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-V2L-002`, illustrative). The `V2L_ISO_MIN_OHM_PER_V` constant maps to the [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) / [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) 100 Ohm/V DC floor (accessed 2026-12-26); the AC export ceiling is the production 3.7 kW class *(sourced)*:

```c
/* SWE.4: ECU-EN-V2L dual-inverted export-enable guard (illustrative skeleton) */
#include "En_V2lTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

#define V2L_ISO_MIN_OHM_PER_V 100U /* ISO 6469-3 / UN R100 DC floor */
#define V2L_ENABLE_A_OK       0x5A5AU
#define V2L_AC_CEILING_W      3700U /* production 3.7 kW / 16 A class */

static uint16 v2l_enable_a;        /* 0x5A5AU = export permitted */
static uint16 v2l_enable_b;        /* 0xA5A5U = dual-inverted */
static uint32 v2l_fault_latch;

Std_ReturnType En_V2l_EnableExport(const uint8 *p_payload, uint16 payload_len,
                                   uint16 iso_ohm_per_v, uint16 hvil_ok,
                                   uint16 charge_active, uint16 export_w,
                                   uint16 island_ok, uint16 cfg_crc_ok)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    v2l_enable_a = 0U;
    v2l_enable_b = 0xFFFFU;         /* default safe: export disabled */
    if ((p_payload == NULL_PTR) || (payload_len != V2L_PAYLOAD_LEN) ||
        (cfg_crc_ok == 0U) || (charge_active != 0U) ||
        (export_w > V2L_AC_CEILING_W)) {
        v2l_fault_latch |= V2L_F_INTERLOCK_OR_CFG;
        (void)Dem_SetEventStatus(V2L_DTC_INTERLOCK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_V2l_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) || (hvil_ok == 0U) ||
        (iso_ohm_per_v < V2L_ISO_MIN_OHM_PER_V) || (island_ok == 0U)) {
        v2l_fault_latch |= V2L_F_HV_OR_GRID;
        (void)Dem_SetEventStatus(V2L_DTC_HV_OR_GRID, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    v2l_fault_latch = 0U;
    v2l_enable_a = V2L_ENABLE_A_OK;  /* dual-inverted safety storage */
    v2l_enable_b = (uint16)(~v2l_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA and regional grid-code certification.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-V2L-01` | V2L AC overvoltage / overload at socket or adapter | `INV`, `ISLAND` | AC voltage/current sense + overload debounce *(illustrative)* | Gate off and relay open | `0x19`, `0x22` `ac_v`, `ac_i`, `export_kw` |
| `DTC-EN-V2L-02` | Reverse-power interlock violation (charging active) | `ISLAND` | `charge_active` cross-check with `ECU-EN-CCM`/`ECU-EN-OBC` | Export inhibit, contactors remain in charge state | `0x19`, `0x22` `v2l_mode` |
| `DTC-EN-V2L-03` | V2G grid desynchronization | `SYNC` | PLL phase/frequency/ROCOF window check *(assumption)* | Gate off and BPT session abort | `0x19`, `0x22` `grid_sync`, `grid_freq` |
| `DTC-EN-V2L-04` | Anti-islanding trip (grid loss) | `ISLAND`, `SYNC` | Regional grid-code islanding detector *(assumption)* | Gate off within certified trip time, HV shutdown | `0x19`, `0x31` islanding self-test |
| `DTC-EN-V2L-05` | HV-LV/HV-AC isolation below limit or HVIL open | `ISLAND` | Isolation monitor >= 100 Ohm/V DC / >= 500 Ohm/V AC [ISO 6469-3](https://www.iso.org/standard/81746.html) accessed 2026-12-26 | Gate off within FTTI + hard-wired HV trip | `0x19`, `0x22` `iso_res_ohm_per_v`, `0x31` isolation test |
| `DTC-EN-V2L-06` | Inverter overcurrent / short circuit | `INV` | Current sense + hardware desat | Latch-off until service reset | `0x19`, `0x14` |
| `DTC-EN-V2L-07` | Soft-start timeout / inrush trip | `INV` | Ramp timer + inrush ceiling | Gate off and restart inhibit | `0x19`, `0x31` inverter self-test |
| `DTC-EN-V2L-08` | Grid-code calibration CRC invalid, region mismatch or downgraded | `DIAG`, `SYNC` | CRC + region tag + monotonic version | Export enable inhibit | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-V2L-09` | Gate-driver stuck / desaturation fault | `INV`, `ISLAND` | Independent monitor cross-check + desat | Independent hardware gate-off | `0x19`, `0x31` gate-driver test |
| `DTC-EN-V2L-10` | E2E / SecOC / CAN FD timeout or SOME/IP setpoint loss | `DIAG`, `ISLAND` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Export inhibit and Dem security event | `0x19`, `0x28` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-BTHERM`-adjacent export hazards and `ECU-EN-V2L` confirming ASIL-D allocation and FTTI < 20 ms *(illustrative)*; ISO 26262-3:2018 excludes electric-shock and fire hazards unless caused by malfunctioning E/E behaviour, so ISO 6469-3, ISO 17409 and UN R100 are complementary.
2. Regional grid-code parameter sets and certified anti-islanding trip times *(assumption)*; [SAE J3072](https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems) System Type E references ISO 15118 and Amd 1:2026 for onboard grid-support inverters, but approval remains jurisdiction-specific.
3. V2L vs V2G variant gate per `G-D6-04`: production 3.6–3.7 kW V2L separate from programme-gated V2G requiring certified metering, utility/SECC pairing and ISO 15118-20 / Amd 1:2026 conformance.
4. HV voltage class (400 V / 800 V *(assumption)*), DC-link capacitance, contactor/isolation measurement margin and active discharge time for export connector de-energization (<= 0.2 J or < 30 V AC / 60 V DC).
5. Mapping from `DTC-EN-V2L-01..10` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
6. LV 124 E-series versus ISO 16750-2 pulse-set mapping *(assumption)* and UN R10 07-series export-mode EMC qualification plan.
7. SecOC freshness-value synchronization and key provisioning boundary with `ECU-SY-HSM`; diagnostic authentication level (`0x29`) for grid-code calibration writes.

---

## Reality Cross-Check

- **Production V2L is ~3.6–3.7 kW and stands outside ISO 15118.** [Public OEM V2L manual](http://www.user-manual.renault.com/en/content/renault-5-e-tech-electric/getting-know-your-vehicle/electric-vehicle/vehicle-load-v2l) (accessed 2026-12-26) specifies up to 16 A / 3.7 kW AC with vehicle stationary and parking brake applied; [OEM bidirectional charging documentation](https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html) states 3.6 kW V2L via interior socket or Mode 3 adapter ([D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9). Public V2L standards guidance confirms that a plain V2L socket is a standalone AC inverter outside IEC 61851 control pilot and ISO 15118 communication; therefore `REQ-EN-V2L-FUN-001` and `SWC-EN-V2L-SYNC` explicitly isolate V2L from V2G.
- **V2G via ISO 15118-20 is standards-ready but ecosystem-gated (`G-D6-04`).** [IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology) (accessed 2026-12-26) states that CCS via ISO 15118-20 is the only fully standardised V2G communication pathway yet interoperability between chargers and EVs is "currently extremely low"; [UNECE GRPE roadmap](https://unece.org/sites/default/files/2026-10/GRPE-95-12e.pdf) (accessed 2026-12-26) warns that adopting ISO 15118-20 is necessary but not sufficient for interoperability. [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) adds AC DER service, MCS and an improved security concept; [SAE J3072](https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems) addresses onboard grid-support inverter interconnection. ISO 15118-20 governs the signalling session, not grid-code anti-islanding or electrical-shock protection.
- **ISO 6469-3 HV isolation is normative, not illustrative.** [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) (accessed 2026-12-26) sets >= 100 Ohm/V DC and >= 500 Ohm/V AC for class-B2 circuits, >= 500 Ohm/V combined AC/DC or >= 100 Ohm/V with additional AC protection, and unmated-connector de-energization below 30 V AC / 60 V DC or <= 0.2 J with <= 2 mA AC / <= 10 mA DC touch current; [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) repeats the 100/500 Ohm/V thresholds with Annex 5A measurement. `REQ-EN-V2L-SAF-001` and `REQ-EN-V2L-ENV-003` use these floors directly; reinforced creepage/clearance remains *(assumption)* pending package selection.
- **ISO 26262 scope boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and energy-release hazards unless directly caused by malfunctioning E/E behaviour. `ECU-EN-V2L` ASIL-D addresses malfunctioning E/E behaviour that creates an unintended energized export or fails to enforce interlocks; shock, fire and grid-code hazards are anchored in ISO 6469-3, ISO 17409, UN R100 and regional grid codes.
- **LV 124 vs ISO 16750-2.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) specifies Code A 6–16 V, 18 V / 400 ms transient overvoltage and clause 4.6.4 load dump (79–101 V unsuppressed, 0.5–4 Ohm, 40–400 ms); the public [LV 124 edition 2013-02-28 copy](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) defines E-05 load dump at 27 V (+4%, 0%) / 32 V with 300 ms and functional status B for safety-related components (accessed 2026-12-26). The two pulse sets are not interchangeable; OEM mapping for the LV control board is unresolved. UN R10 07-series export-mode EMC is separately required.
- **Contradictions and calibration gaps.** (1) The master catalogue bundles V2L and V2G under one `ASIL-D` `EDGE-LOCAL` ID with `CAN FD, ISO 15118-20`; this obscures the fact that vehicle EVCC/TLS 1.3 lives in `ECU-EN-ISO15118` on `HPC-CENTRAL` and that plain V2L does not use ISO 15118. (2) Anti-islanding trip times and grid-code windows are region-specific *(assumption)*. (3) The OBC bidirectional topology (`G-D6-06`) must be co-designed with V2L/V2G from programme start. (4) Every ASIL, FTTI, power, thermal and quiescent number other than the cited sourced values remains *(illustrative)* or *(assumption)*.

---

## References

- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (class-B2 100 Ohm/V DC / 500 Ohm/V AC, unmated-connector de-energization, thermal incident protection): https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- ISO 6469-3:2021 clause text — isolation resistance, touch-current basis and insulation coordination: https://ecommerce.sist.si/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
- UN Regulation No. 100 (2024/1955), electric power-train safety, isolation measurement Annex 5A: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 17409:2020 — Electrically propelled road vehicles — Conductive connection with an external electric power supply: https://www.iso.org/standard/70886.html (accessed 2026-12-26)
- ISO 15118-20:2022 — Road vehicles — Vehicle-to-grid communication interface — Part 20 (bidirectional power transfer messaging): https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service and improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- SAE J3072_202612 — Interconnection Requirements for Onboard, Grid Support Inverter Systems (System Type E uses ISO 15118): https://www.sae.org/standards/j3072_202612-interconnection-requirements-onboard-grid-support-inverter-systems (accessed 2026-12-26)
- IEA — Vehicle-to-grid technology (V2G interoperability assessment): https://www.iea.org/reports/vehicle-to-grid-technology (accessed 2026-12-26)
- UNECE GRPE — Roadmap on smart and bidirectional charging (GRPE-95-12e): https://unece.org/sites/default/files/2026-10/GRPE-95-12e.pdf (accessed 2026-12-26)
- Public OEM V2L user manual — up to 16 A / 3.7 kW AC with vehicle stationary and parking brake applied: http://www.user-manual.renault.com/en/content/renault-5-e-tech-electric/getting-know-your-vehicle/electric-vehicle/vehicle-load-v2l (accessed 2026-12-26)
- Public OEM bidirectional charging documentation — 3.6 kW V2L and software/hardware-gated V2H/V2G: https://www.volkswagen.co.uk/en/electric-and-hybrid/charging-and-range/charging/bidirectional-charging.html (accessed 2026-12-26)
- ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- LV 124 edition 2013-02-28 public copy — E-05 load dump parameters and functional status classes: http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 10, 07 series (EUR-Lex 2026/2583), EMC including charging-mode grid tests: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (EUR-Lex 2024/1960) — Software updates and SUMS: https://eur-lex.europa.eu/eli/reg/2024/1960/oj/eng (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)

