# ECU-EN-V2G Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept — AC grid-interconnection authority, not a second V2L inverter

`ECU-EN-V2G` is the **programme-gated AC Vehicle-to-Grid / Distributed Energy Resource (DER) grid-interconnection controller**. It owns the certification-relevant grid-code and utility-facing functions that [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) alone does not provide: Electric Power System (EPS) voltage and frequency acquisition, [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) interconnection compliance state, anti-islanding detection, voltage/frequency ride-through versus trip arbitration, reactive-power / volt-var and volt-watt setpoint generation, certified metering interface, and regional utility settings management. Its formal communication anchor is [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), whose title adds the **AC DER service** alongside the MCS service and an improved security concept (accessed 2026-12-26).

It is a **functionally separated ECU / vECU partition at `EDGE-LOCAL`**, not a bolt-on box: in grid-export variants it takes over the grid-code supervision and anti-islanding responsibility currently bundled into `ECU-EN-V2L` under `G-D6-04`, while `ECU-EN-V2L` retains the bidirectional inverter power stage and the production V2L appliance socket, and `ECU-EN-ISO15118` retains the in-vehicle EVCC role (TLS client), EXI codec, Plug & Charge and certificate chain handling. This split keeps production V2L certification untouched while giving the V2G programme an individually testable, regionally calibrated DER authority.

**V2G vs V2L boundary (normative for this dossier):**

| Attribute | `ECU-EN-V2L` (production V2L) | `ECU-EN-V2G` (this dossier, programme-gated AC V2G / DER) |
|---|---|---|
| Electrical destination | Standalone load behind interior socket or Mode 3 adapter; no EPS sync obligation | EPS / distribution grid via certified bidirectional EVSE and AC DER / `AC_BPT` session |
| Standards anchor | Public OEM V2L manuals, ~3.6 kW or 16 A / 3.7 kW at 230 V AC *(sourced class)*; IEC 62196-2 / IEC 61851-1 mechanical and pilot boundary | [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) DER-to-EPS interconnection; [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) AC DER service; [IEC 61851-1:2017](https://webstore.iec.ch/en/publication/33644) CP/PP |
| Communication | Plain V2L socket is outside ISO 15118; Mode 3 V2L adapter uses CP/PP only | ISO 15118-20 EVCC session terminated in `ECU-EN-ISO15118`; `ECU-EN-V2G` consumes bounded, authenticated DER setpoints only |
| Protection scope | Reverse-power interlock against charging, HVIL, isolation, inverter thermal | All V2L protections plus EPS voltage/frequency ride-through, anti-islanding, reactive capability, certified metering and utility settings |
| Authority on fault | Gate-off of inverter bridge, socket de-energization | Gate-off request to `ECU-EN-V2L` **and** independent hard-wired disconnect/relay trip path to `ECU-SY-SAFE` / `ECU-PT-HV-JB` |

Defence in depth uses a **multi-party export enable gate**: `ECU-EN-ISO15118` supplies mutual-TLS 1.3 authenticated EVCC session authorisation and the signed AC DER schedule; `ECU-EN-CCM` validates CP/PP state and connector lock; `ECU-PT-BMS` supplies cell discharge acceptance; `ECU-EN-TSUP` supplies thermal derate ceilings; `ECU-EN-V2L` confirms inverter readiness; `ECU-SY-SAFE` can assert hard-wired HV shutdown. `ECU-EN-V2G` never commands export on a single message, and grid-code trip authority is **local to `EDGE-LOCAL`** with no Ethernet, HPC or SECC dependency, matching the ISO 15118-20 boundary where EVCC/SECC messaging is *not* a safety mechanism ([ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), `[V2G20-1235]`, accessed 2026-12-26).

### 1.2 Placement gate decision G1–G5

| Gate | Assessment for `ECU-EN-V2G` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** IEEE 1547-2018 anti-islanding and voltage/frequency trip functions must act locally on the EPS sensing path within the certified grid-code limit and vehicle FTTI *(illustrative < 20 ms for the local trip path)*, independent of `HPC-CENTRAL` availability. | Retained on `EDGE-LOCAL` with direct analogue EPS sensing and an independent disconnect output. |
| `G2` | **Port sensing delegated.** `ECU-EN-CCM` (`ZCU-RR`) owns CP/PP analog sensing, proximity coding and connector lock; `ECU-EN-V2G` consumes validated pilot state via E2E/SecOC CAN FD. | Avoids duplicate analogue pilot ownership flagged in the D6 Reality Cross-Check. |
| `G3` | **Non-safety centralisation only.** `ECU-EN-ISO15118` (vehicle EVCC, TLS client) owns the AC DER / `AC_BPT` EXI session; `ECU-EN-PWR` owns power-mode reservation; `ECU-EN-TSUP` owns thermal derate advisories. | Consumed as bounded numeric limits; never the sole grid-protection trip path. |
| `G4` | **Independent supervision required.** Dual-inverted grid-disconnect enable in `SWC-EN-V2G-ISLAND`, hard-wired disconnect/relay request to `ECU-SY-SAFE` and `ECU-PT-HV-JB`, plus comparator-based EPS over/under-voltage and over/under-frequency backup. | Enables ISO 26262-9:2018 Clause 7 dependent-failure argument and SEooC-FFI boundary with `ECU-EN-V2L`. |
| `G5` | **Dedicated retention criterion.** Regional grid-code parameter sets, certified metering calibration and utility settings are type-approval-/utility-bound and must not be recertified on zonal compute migration *(assumption)*. | Grid-code calibration stored as authenticated, CRC-protected, versioned NvM items with UN R156 01-series RXSWIN traceability. |

### 1.3 Host, SoC class, stack, safety and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `EDGE-LOCAL` (export-power domain), with `ZCU-RR` port sensing and `HPC-CENTRAL` EVCC session as peers | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 3; [D6 domain](../domains/06-energy-charging-thermal.md) §6 |
| SoC / compute class | ASIL-D safety MCU class with lockstep core, HSM, isolated EPS voltage/frequency ADC front end, comparator trip block and dual-inverted disconnect driver *(illustrative)* | Generic class only; no part number mandated; ISO 26262-5:2018 hardware metrics pending HARA |
| Stack | AUTOSAR Classic Platform (CP) R26-11, CAN FD with E2E Profile 4 / Profile 5 and SecOC, UDS ISO 14229-1:2026 over ISO 15765-2 / DoIP, Dem / Dcm / NvM / WdgM; 100/1000BASE-T1 + TSN / SOME/IP gateway link to `HPC-CENTRAL`; ISO 15118-20 AC DER session consumed via `ECU-EN-ISO15118` | [AUTOSAR R26-11 CP Dcm](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR FO E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety allocation | Highest allocated safety goal `SG-EN-V2G-001`: prevent unintended EPS energisation / islanded backfeed and HV shock on grid fault; ASIL-D *(illustrative)*, local trip FTTI < 20 ms *(illustrative)*; ISO 26262-9:2018 decomposition options `B(D)+B(D)` or `C(D)+A(D)` *(illustrative, pending DFA)* | [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| HV electrical safety | Class-B2 isolation resistance >= 100 Ohm/V DC and >= 500 Ohm/V AC; combined AC/DC >= 500 Ohm/V or >= 100 Ohm/V with additional AC protection; unmated connector < 30 V AC / 60 V DC or <= 0.2 J; touch current <= 2 mA AC / <= 10 mA DC | Normative: [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), accessed 2026-12-26 |
| Electrical / communication boundary | AC inlet per [IEC 62196-2:2025](https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf) (<= 480 V AC, <= 63 A 3-phase or <= 70 A 1-phase, -30 degC to +40 degC; CP contact 6, PP/CS contact 7 for types 2/3/4); CP PWM (1 +/- 5) kHz and duty-to-current mapping per [IEC 61851-1:2017 Annex A](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) | Normative references accessed 2026-12-26 |
| Timing / thermal / power | EPS acquisition and anti-islanding cage 1 ms *(illustrative)*, WCET <= 400 us *(illustrative)*, CAN FD safety timeout <= 50 ms *(illustrative)*, LV ISO 16750-2 pulses 1..5a/5b and UN R10 07-series EMC in export mode *(qualification basis)* | *(illustrative)* numeric budgets pending OEM HARA, regional grid-code and EMC plan |
| Security / update | ISO/SAE 21434 TARA, UN R155 CSMS, UN R156 01-series SUMS with dedicated RXSWIN per affected approval; UDS `0x29` Authentication (APCE / ACR) primary on DoIP and `0x27` SecurityAccess legacy diagnostic fallback | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | `ECU-EN-V2G` disabled *(assumption)*; AC V2G not type-approved for the compact EV line | Grid-code calibration blank, DER service not advertised in EVCC capabilities |
| `VAR-PSUV-001` | Programme-gated option enabled only with certified bidirectional EVSE, certified meter and utility/SECC pairing *(assumption)* | Regional IEEE 1547-2018 grid-code parameter set, AC DER service mapping, metering DID/RID and settings-transfer evidence |
| `VAR-CVAN-001` | Optional mobile-power / depot V2G *(assumption)* | Extended thermal derate map, 24 V LV control qualification per ISO 16750-2 Code E-H, depot microgrid settings |

### 1.5 Diagram 1 — ECU context and AC export energy / control path

Traces `REQ-V2G-FUN-001`, `REQ-V2G-IF-001..003` (all labels quoted ASCII):

```mermaid
flowchart LR
    subgraph EPS["External EPS And Off Board Actors"]
        GRID["Electric Power System EPS"]
        EVSE["Bidirectional EVSE And SECC"]
        METER["Certified Revenue Meter"]
        UTIL["Utility Settings Backend"]
    end
    subgraph G3["G3 HPC CENTRAL Session Layer"]
        EVCC["ECU-EN-ISO15118 EVCC TLS 1.3"]
        PWR["ECU-EN-PWR Power Arbiter"]
        TSUP["ECU-EN-TSUP Thermal Arbiter"]
    end
    subgraph G2["G2 ZCU RR Port Layer"]
        CCM["ECU-EN-CCM CP PP Lock"]
    end
    subgraph G1["G1 EDGE LOCAL Export Layer"]
        V2G["ECU-EN-V2G"]
        GRIDSVC["SWC-EN-V2G-GRID"]
        ISL["SWC-EN-V2G-ISLAND"]
        DERSVC["SWC-EN-V2G-DER"]
        DIA["SWC-EN-V2G-DIA"]
        V2L["ECU-EN-V2L Inverter Stage"]
        ACF["AC Filter And Grid Relay"]
    end
    subgraph G4["G4 Independent Supervisors"]
        HVJB["ECU-PT-HV-JB Contactors"]
        BMS["ECU-PT-BMS Discharge Envelope"]
        SYSAFE["ECU-SY-SAFE Hardwired Shutdown"]
    end
    GRID -->|"L1 L2 L3 N PE"| EVSE
    EVSE -->|"AC export and import"| ACF
    EVSE <-->|"V2GTP IPv6 EXI TLS 1.3"| EVCC
    UTIL -->|"signed grid profile"| EVCC
    EVCC -->|"SOME/IP AC DER schedule"| DERSVC
    CCM -->|"cp_state pp_state lock_state CAN FD E2E"| V2G
    PWR -->|"export_mode_reservation"| DERSVC
    TSUP -->|"thermal_derate_ceiling"| GRIDSVC
    BMS -->|"bms_discharge_limit cell_t_max"| GRIDSVC
    V2G --> GRIDSVC
    V2G --> ISL
    V2G --> DERSVC
    V2G --> DIA
    GRIDSVC -->|"P_and_Q_setpoints ride_through_state"| V2L
    ISL -->|"hardwired grid disconnect request"| ACF
    ISL -->|"hardwired shutdown request"| SYSAFE
    DERSVC -->|"authenticated meter pulse interface"| METER
    V2L -->|"AC current voltage via filter"| ACF
    SYSAFE --> HVJB
    HVJB -->|"HV DC link"| V2L
```

### 1.6 Diagram 2 — Redundancy topology for the grid-disconnect safety path

Traces `REQ-V2G-SAF-001..003`, ISO 26262-9:2018 Clause 7 DFA boundary *(illustrative decomposition)*:

```mermaid
flowchart TD
    EPSADC["Isolated EPS Voltage And Frequency ADC"] --> PRIMARY["Primary PSR And Islanding SWC"]
    EPSCMP["Independent Comparator Window And Zero Crossing"] --> HWTRIP["Hardware Trip Latch"]
    PRIMARY --> VETO["Dual Inverted Disconnect Enable"]
    VETO --> DIS
    HWTRIP --> DIS
    DIS["Dual Redundant Grid Contactor Drivers"] --> GCR["AC Grid Contactor"]
    DIS -->|"hardwired shutdown request"| SYSAFE["ECU-SY-SAFE"]
    SYSAFE --> HVJB["ECU-PT-HV-JB"]
    HVJB --> INV["ECU-EN-V2L Inverter Power Stage"]
    PRIMARY -->|"CAN FD E2E trip request"| INV
    CAN["CAN FD E2E And SecOC Bus"] -->|"bms_discharge_limit and hv_status"| PRIMARY
    WDG["Independent Watchdog And PMIC"] -->|"clock and supply monitor"| HWTRIP
    WDG --> VETO
```

---
