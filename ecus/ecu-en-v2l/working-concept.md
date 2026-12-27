# ECU-EN-V2L Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md).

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
