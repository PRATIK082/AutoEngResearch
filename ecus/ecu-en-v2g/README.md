# ECU-EN-V2G ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-v2g.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md).

# ECU-EN-V2G — AC V2G / DER Bidirectional Grid Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-EN-V2G` · **Canonical name:** AC V2G / DER Bidirectional Grid Controller · **Domain:** `D6 — Energy, Charging & Thermal` · **Priority:** `P0` · **Status:** Forward-looking / programme-gated · **Layer:** `01d` living engineering handbook

**Baseline / provenance:** [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) Wave B addition `DERIVED` from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 3 (`P0`, `Forward-looking`, `D6`) and §3 boundary rationale; anchored to [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) and [ISO 15118-20:2022](https://www.iso.org/standard/77845.html), all accessed 2026-12-26; input provenance `DERIVED` (Wave B D6 decomposition), `WEB-A` / `WEB-B` (primary standards and D6 web evidence), no `USER-##` direct vehicle requirement. Hosts the grid-interconnection authority missing from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) where `ECU-EN-V2L` bundles V2L and V2G under gap `G-D6-04`.

**Parent derivation:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9, §2.10 and gap `G-D6-04` · [D6 01c architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [discovery calibration checklist](../audits/missing-ecu-discovery.md) §6 row 3

**Sibling boundaries:** [ECU-EN-V2L](./ecu-en-v2l.md) (bidirectional inverter power stage and production V2L socket) · [ECU-EN-ISO15118](./ecu-en-iso15118.md) (in-vehicle EVCC, TLS 1.3, EXI, Plug & Charge) · [ECU-EN-OBC](./ecu-en-obc.md) (AC/D conversion and PFC) · [ECU-EN-CCM](./ecu-en-ccm.md) (charge-port CP/PP/connector lock)

**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` on `DOM` through `SWE.4` development/test pairs subject to OEM HARA/TARA, regional grid-code certification, utility/SECC interoperability and calibration sign-off *(assumption)*

> **Calibration rule:** Every ASIL, FTTI, voltage, current, power, frequency, cadence, memory or threshold value not quoted from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, grid-code type approval and ISO 15118-20/Amd 1:2026 conformance testing. ASIL is an attribute of a safety goal and its derived requirements, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); `ASIL-D (HV export)` is treated as the highest allocated safety-goal integrity for the grid-disconnect path.

---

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

## 2. Use-Case Catalogue (`UC-V2G-001..006`)

| ID | Use case | Primary actors | Trigger / precondition | Expected outcome | Safe / abort branch |
|---|---|---|---|---|---|
| `UC-V2G-001` | Certified AC V2G export under ISO 15118-20 AC DER / `AC_BPT` | Driver, `ECU-EN-ISO15118`, `ECU-EN-V2G`, `ECU-EN-V2L`, external SECC | Parked, CP/PP valid, mutual TLS 1.3 session, signed dispatch, BMS discharge window, regional grid-code set active | Active EPS-synchronised export within signed P/Q envelope and metered energy | Any gate invalid -> zero export, grid contactor open, DTC latched |
| `UC-V2G-002` | Unintended islanding / EPS loss during export | `ECU-EN-V2G`, `ECU-EN-V2L`, EPS | Grid voltage or frequency leaves certified IEEE 1547-2018 trip window *(assumption per market)* | Passive + active detection confirms loss of EPS; disconnect within certified trip time | Trip latch requires service or utility reset; no auto-reconnect |
| `UC-V2G-003` | Voltage / frequency ride-through and volt-var support | `ECU-EN-V2G`, `ECU-EN-V2L`, `ECU-EN-TSUP` | EPS transient inside certified ride-through category *(assumption per market)* | Stay connected and modulate reactive / active power per regional curve without tripping | Outside ride-through boundary or thermal ceiling breached -> export ramp down and disconnect |
| `UC-V2G-004` | Utility settings transfer and region calibration | Utility backend, `ECU-EN-ISO15118`, `ECU-EN-V2G`, `ECU-SY-HSM` | Signed settings profile delivered via SECC / service tool, vehicle stationary, HV contactors open | Verify signature and version monotonicity; commit region grid profile; publish RXSWIN / calibration DID | Invalid signature or downgrade -> reject profile and keep last verified region set |
| `UC-V2G-005` | Certified metering and billing evidence capture | `ECU-EN-V2G`, certified meter, `ECU-SY-DEM` | Active export or import session | Time-aligned energy accumulator with signed session ID and tamper-evident counter snapshot | Meter comms loss -> sustain export only if permitted by regional rule *(assumption)*; otherwise ramp to zero |
| `UC-V2G-006` | Workshop diagnostics, UDS authentication and OTA rollback | Diagnostic tester, `ECU-NW-DIAG`, `ECU-SY-UCM`, `ECU-EN-V2G` | DoIP / CAN FD diagnostic session, IG_OFF, PARK, contactors open | `0x29` Authentication or `0x27` fallback grants constrained DID/RID access; signed A/B update verified | Failed activation -> rollback to last verified slot, RXSWIN consistency check, no export enable |

---

## 3. Mandatory Requirement Catalogue (8 Types, 24 Rows)

Each row follows the 8-column [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) format and traces to canonical D6 witnesses `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `REQ-EN-SAF-001..004`, `REQ-EN-SEC-001..004`, `REQ-EN-DIA-001..003`, `REQ-EN-CFG-001..003`, `REQ-EN-IF-001..004`, `REQ-EN-ENV-001` in [D6 domain](../domains/06-energy-charging-thermal.md). Verification artefact IDs are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-V2G` shall authorise AC export only when CP/PP valid, connector locked, HVIL closed, isolation resistance above the applicable [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) / [UN R100](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) floor, BMS discharge envelope valid, EVCC authorisation true, EPS synchronised and the regional grid-code set verified. | Prevent energising an AC grid from an unsafe or unauthorised vehicle state | ASIL-D *(illustrative)* / P0 | `REQ-EN-FUN-002`, `REQ-EN-SAF-001`, `G-D6-04`; [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) accessed 2026-12-26 | `ATP-V2G-001`, `STP-V2G-001` HIL gate-matrix | `UC-V2G-001`, `UC-V2G-002` |
| `REQ-V2G-FUN-002` | SYS.2 / SWE.1 | `SWC-EN-V2G-GRID` shall measure EPS voltage, frequency and phase angle locally and issue bounded active/reactive power setpoints to `ECU-EN-V2L`, honouring `min(signed_AC_DER_limit, BMS_discharge_limit, thermal_ceiling, grid_code_PQ_capability)` as the single export authority while retaining ISO 15118-20 EVCC session messaging in `ECU-EN-ISO15118`. | Deterministic grid-code authority and separation of EVCC communications from G1 protection | ASIL-D *(illustrative)* / P0 | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) accessed 2026-12-26; `REQ-EN-IF-004` | `STP-V2G-001`, `ITP-V2G-001` grid simulator + EVCC simulator | `UC-V2G-001`, `UC-V2G-003` |
| `REQ-V2G-FUN-003` | SYS.2 / SWE.1 | `SWC-EN-V2G-DER` shall map the authorised ISO 15118-20 AC DER / `AC_BPT` schedule and signed utility settings into regional grid-code parameters and expose cumulative import/export energy counts to the certified metering interface without storing billing secrets or certificate private keys. | Utility settings ownership and audit-safe metering evidence | ASIL-B *(illustrative)* / P1 | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-DIA-003` | `ITP-V2G-002` settings-transfer and meter-pulse conformance | `UC-V2G-004`, `UC-V2G-005` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-PER-001` | SYS.2 / HWE | Anti-islanding detection, EPS voltage/frequency trip decision and hard-wired grid disconnect shall complete within FTTI < 20 ms *(illustrative)* and within the certified regional IEEE 1547-2018 trip time *(assumption per market)*, with zero dependence on Ethernet, HPC or SECC availability. | G1 local grid-protection loop | ASIL-D *(illustrative)* / P0 | [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) G1 accessed 2026-12-26; `REQ-EN-PER-001`, `REQ-EN-SAF-003` | `STP-V2G-002` grid simulator fault-injection timing | `UC-V2G-002` |
| `REQ-V2G-PER-002` | SWE.1 / SWE.2 | EPS acquisition, phase-locked loop and anti-islanding runnables shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the safety core; CAN FD safety signals shall carry E2E CRC + counter with timeout supervision <= 50 ms *(illustrative)*. | Deterministic protection cage across zones | ASIL-D *(illustrative)* / P0 | [AUTOSAR FO E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) accessed 2026-12-26; `REQ-EN-PER-002` | `ITP-V2G-001` scheduling trace + bus fault injection | `UC-V2G-001`, `UC-V2G-002` |
| `REQ-V2G-PER-003` | SYS.2 / SWE.1 | EVCC `supportedAppProtocol` negotiation and mandatory TLS 1.3 mutual handshake shall complete within 5 s *(illustrative)* after CP validity, with session renegotiation <= 2 s *(illustrative)*; the EVCC shall be the TLS client and shall not exchange application data before handshake completion (`[V2G20-2362]`, `[V2G20-2363]`). | Standard TLS role and bounded start latency | ASIL-B *(illustrative)* / P2 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `REQ-EN-PER-003` | `STP-V2G-001` EVCC/SECC simulator timing | `UC-V2G-001`, `UC-V2G-004` |

### 3.3 Safety requirements (ISO 26262 / ISO 21448 / UN R100)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent unintended AC EPS energisation, islanded backfeed or sustained HV output when EPS is absent, HVIL is open, isolation resistance falls below the UN R100 / ISO 6469-3 class-B2 floor, or a grid-code trip is latched; safe state = gate-off request to `ECU-EN-V2L`, AC grid contactor open and hard-wired HV shutdown request via `ECU-SY-SAFE`. | HARA: electric shock, fire and grid backfeed caused by malfunctioning E/E behaviour | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [UN R100](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) accessed 2026-12-26; `HAZ-EN-001`, `HAZ-EN-002` | `ATP-V2G-001`, `STP-V2G-001`, `STP-V2G-002` | `UC-V2G-001`, `UC-V2G-002` |
| `REQ-V2G-SAF-002` | SYS.2 / SWE.3 | Passive EPS voltage/frequency window supervision and active anti-islanding detection shall use diverse principles; a single sensor channel, firmware loop or CAN FD message shall not be the sole means of islanding detection, and a detected trip shall be latched until authorised reset. | Independent safety mechanism and DFT / DFA argument | ASIL-D *(illustrative)* / P0 | [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), [ISO 26262-9:2018 Clause 7](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-003` | `STP-V2G-002` islanding HIL + `UTP-V2G-002` fault injection | `UC-V2G-002` |
| `REQ-V2G-SAF-003` | SYS.2 / HWE | Grid-disconnect enable shall use dual-inverted safety storage with an independent comparator-based EPS over/under-voltage and over/under-frequency trip latch; software shall check consistency before every export enable and latch a fault on mismatch or watchdog expiry. | Hardware/software independence and SEooC-FFI boundary with `ECU-EN-V2L` | ASIL-D *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; `HAZ-EN-002` | `STP-V2G-HWE`, `UTP-V2G-003` comparator + static analysis | `UC-V2G-002` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-SEC-001` | SYS.2 / SWE.1 | ISO 15118-20 AC DER sessions shall run over mandatory mutual TLS 1.3 (`[V2G20-1264]`), with TLS 1.2 restricted to ISO 15118-2 legacy sessions and no ISO 15118-20 session offered over TLS 1.2 or plain TCP (`[V2G20-2359]`); utility settings profiles shall be signature-verified before activation. | Prevent downgrade, rogue dispatch and malicious grid-code tampering | SEC / ASIL-B *(illustrative)* / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), [CharIN TLS Implementation Guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) accessed 2026-12-26; `REQ-EN-SEC-001` | `STP-V2G-002` TLS downgrade + signed-profile fuzz | `UC-V2G-001`, `UC-V2G-004` |
| `REQ-V2G-SEC-002` | SYS.2 / SWE.2 | Vehicle and contract-certificate private keys, utility settings trust anchors and metering signing keys shall reside in `ECU-SY-HSM`; `ECU-EN-V2G` shall receive key handles only, and OCSP/CRL revocation results shall be handled by `ECU-EN-ISO15118` per ISO 15118-20. | Key non-extractability and trust-anchor lifecycle | SEC / P0 | [ISO 15118-20:2022 public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) accessed 2026-12-26; `REQ-EN-SEC-002` | `ITP-V2G-002` HSM boundary inspection | `UC-V2G-001`, `UC-V2G-005` |
| `REQ-V2G-SEC-003` | SYS.2 / SWE.2 | Safety-relevant CAN FD commands shall be SecOC-authenticated; diagnostic privilege elevation shall prefer UDS `0x29` Authentication with a per-variant `0x27` SecurityAccess legacy fallback; OTA staging shall use signed A/B slots, anti-rollback counter and RXSWIN assignment under UN R156 01 series. | UN R155/R156 command integrity, secure service access and update traceability | SEC / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003..004` | `ITP-V2G-003` SecOC + `0x29`/`0x27` + OTA fault injection | `UC-V2G-006` |

### 3.5 Diagnostics requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-DIA-001` | SWE.1 / SWE.3 | `ECU-EN-V2G` shall report latched grid-code, islanding and isolation faults to Dem with UDS `0x19` ReadDTCInformation and freeze-frame snapshot (EPS RMS voltage, EPS frequency, active/reactive power, isolation resistance, grid-code region ID, session ID hash). | Field diagnosability and certification evidence | QM / ASIL-B *(illustrative)* / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26; `REQ-EN-DIA-001` | `ITP-V2G-003` UDS `0x19` bench | `UC-V2G-002`, `UC-V2G-006` |
| `REQ-V2G-DIA-002` | SWE.1 / SWE.2 | DoIP / DoCAN diagnostic access shall expose `0x22` DID reads (`eps_v_rms`, `eps_freq_hz`, `grid_code_region`, `meter_counter`, `rxswin`, `isolation_r`) and `0x31` RoutineControl for grid-relay, comparator-trip and anti-islanding self-tests, gated by `0x29` Authentication (APCE/ACR) with `0x27` SecurityAccess legacy fallback where variant-coded. | Workshop and type-approval validation without unsafe export enable | QM / P2 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [AUTOSAR R26-11 CP Dcm](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-002` | `ITP-V2G-003` diagnostic conformance | `UC-V2G-004`, `UC-V2G-006` |
| `REQ-V2G-DIA-003` | SWE.1 / SWE.2 | EVCC AC DER session state, TLS alert codes, EXI decode errors and utility settings version shall be logged as diagnostic events without storing certificate private keys, contract credentials or billing secrets. | Interoperability forensics with privacy preservation | QM / P2 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-DIA-003` | `ITP-V2G-003` log inspection | `UC-V2G-001`, `UC-V2G-005` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` shall omit `ECU-EN-V2G` AC DER capability and grid-code calibration; `VAR-PSUV-001` shall enable the region-specific IEEE 1547-2018 grid-code parameter set only when a certified bidirectional EVSE and meter pairing is configured *(assumption)*. | Separate production V2L from certified V2G deployment (`G-D6-04`) | QM / P1 | [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9 and `G-D6-04`; `REQ-EN-CFG-001..002` | `ATP-V2G-002` variant and market matrix | `UC-V2G-001`, `UC-V2G-004` |
| `REQ-V2G-CFG-002` | SYS.2 / SWE.1 | Regional grid-code parameters (ride-through categories, trip windows, volt-var / volt-watt curves, reactive capability) shall be stored as authenticated, CRC-protected, monotonic-version config items; invalid, expired or downgraded calibration shall inhibit AC export and retain the last verified profile. | Prevent unsafe cross-market settings after service replacement or OTA | ASIL-B *(illustrative)* / P0 | [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) accessed 2026-12-26; `REQ-EN-CFG-003`, discovery §6 row 3 | `STP-V2G-002`, `UTP-V2G-003` calibration corruption injection | `UC-V2G-004` |
| `REQ-V2G-CFG-003` | SYS.2 / SWE.2 | Any software update affecting grid-code protection or metering shall be staged in A/B slots with signature verification, rollback on boot failure and an assigned RXSWIN readable via OBD per UN R156 01-series `7.1.1.3`, `7.1.4` and `7.2.1.2`. | Regulatory update traceability and availability | SEC / P1 | [UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) accessed 2026-12-26; `REQ-EN-SEC-004` | `ITP-V2G-003` OTA / RXSWIN conformance | `UC-V2G-006` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-IF-001` | SYS.2 / HWE | AC inlet and pilot circuits shall follow [IEC 62196-2:2025](https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf) contact allocation (CP contact 6, PP/CS contact 7 for types 2/3/4, <= 480 V AC, <= 63 A 3-phase, <= 70 A 1-phase, -30 degC to +40 degC) and [IEC 61851-1:2017](https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf) Annex A/B PWM and proximity detection; CP/PP analog ownership stays in `ECU-EN-CCM`. | Physical and pilot interoperability without duplicated analogue ownership | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-001`, [D6 domain](../domains/06-energy-charging-thermal.md) Reality Cross-Check | `STP-V2G-HWE` inlet bench + CP/PP sweep | `UC-V2G-001` |
| `REQ-V2G-IF-002` | SYS.2 / SWE.2 | Safety-relevant CAN FD signals (`cp_state`, `pp_state`, `lock_state`, `hvil_state`, `bms_discharge_limit`, `coolant_flow`, `derate_ceiling`, `grid_trip_cmd`, `eps_v_rms`, `eps_freq_hz`) shall use E2E CRC + sequence counter with timeout supervision *(illustrative 10-50 ms control cycle)* and SecOC MAC + freshness; HPC/ZCU Ethernet traffic shall be MACsec-protected. | Detect corrupted, stale or replayed grid and HV commands across zones | ASIL-D *(illustrative)* / P0 | [AUTOSAR FO E2E Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) accessed 2026-12-26; `REQ-EN-IF-002..003` | `ITP-V2G-001` bus fault injection | `UC-V2G-001`, `UC-V2G-002` |
| `REQ-V2G-IF-003` | SYS.2 / SWE.2 | `SWC-EN-V2G-DER` shall consume EXI-encoded AC DER / `AC_BPT` schedules via `ECU-EN-ISO15118` over 100/1000BASE-T1 with TSN / SOME/IP and publish bounded numeric P/Q ceilings to `SWC-EN-V2G-GRID`; no IP or TLS stack shall exist inside the G1 safety partition *(assumption)*. | Middleware isolation and deterministic G1 timing | ASIL-B *(illustrative)* / P0 | [ISO 15118-20/Amd 1:2026](https://www.iso.org/standard/87920.html) accessed 2026-12-26; `REQ-EN-IF-003..004` | `ITP-V2G-002` interface boundary and FFI check | `UC-V2G-001`, `UC-V2G-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-V2G-ENV-001` | HWE / SYS.2 | AC import and export modes shall satisfy [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) conducted and radiated emission and immunity limits while connected to AC supply networks, including grid-code switching transients *(qualification basis under development for export)*. | Type-approval EMC for grid-connected operation | QM / P0 | `REQ-EN-ENV-001`; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.10 | `STP-V2G-HWE` EMC chamber | `UC-V2G-001`, `UC-V2G-003` |
| `REQ-V2G-ENV-002` | HWE | 12 V control electronics shall withstand [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled reset of the grid-disconnect latch or loss of `PWR-LV-CRITICAL`; 24 V Code E-H mapping applies to `VAR-CVAN-001` *(assumption)*. | Automotive transient robustness of the protection path | ASIL-D *(illustrative)* / P0 | `REQ-EN-ENV-002` | `STP-V2G-HWE` transient pulse bench | `UC-V2G-002` |
| `REQ-V2G-ENV-003` | HWE / SYS.2 | Grid-contactor driver, EPS ADC front end and control board shall derate linearly above an *(illustrative)* 65 degC coolant threshold and trip at an *(illustrative)* overtemperature cut-off, with coolant-flow plausibility cross-checked against `ECU-EN-COOLP`; climatic qualification follows ISO 16750-4 for the mounting site *(assumption)*. | Prevent contactor welding, measurement drift and insulation overheating | ASIL-B / ASIL-D *(illustrative)* / P1 | `REQ-EN-ENV-003..004`; [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26 | `STP-V2G-HWE` thermal chamber + `STP-V2G-002` HIL | `UC-V2G-001`, `UC-V2G-003` |

---

## 4. V-Model Chain and Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts (`DOM`, `SYS.1`, `HAZ`, `SYS.2`, `HWE`, `SWE.1`..`SWE.4`) pair 1:1 with test artefacts under the Spec Kit + `spec-kit-v-model` ID schema. Every gate carries `**Status**: Approved` subject to `**Implements**:` directive verification and the calibration caveats in `## Reality Cross-Check`. Canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `HAZ-EN-001`, `HAZ-EN-002`, `SYS-EN-001`, `ARCH-EN-HW-001`, `ARCH-EN-SW-001`, `MOD-EN-001` and `MOD-EN-002` in [D6 domain](../domains/06-energy-charging-thermal.md).

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-EN-V2G-001` Domain intent | AC V2G / DER export policy for `VAR-PSUV-001` and `VAR-CVAN-001`; IEEE 1547-2018, ISO 15118-20/Amd 1:2026 AC DER, UN R10 / UN R100 envelope; explicit split from production V2L (`G-D6-04`) | `ATP-V2G-001` | `Implements: REQ-V2G-FUN-001`, `REQ-V2G-CFG-001`, `UC-V2G-001..006` | `**Status**: Approved` |
| `SYS.1` | `SYS1-EN-V2G-001` Stakeholder + safety goal | `SG-EN-V2G-001`: no unintended EPS energisation, islanded backfeed or HV shock on grid fault; customer-visible certified export, utility settings and metered billing (*illustrative* FTTI < 20 ms) | `ATP-V2G-002` | `Implements: REQ-V2G-SAF-001`, `REQ-V2G-PER-001`, `UC-V2G-001`, `UC-V2G-002` | `**Status**: Approved` |
| `HAZ` | `HAZ-EN-V2G-001` HARA / SOTIF trigger analysis | E/E malfunction hazards (spurious gate enable, frozen islanding loop, corrupted EPS reading) plus ISO 21448:2022 functional-insufficiency trigger conditions (undetected EPS loss, ambiguous pilot state) *(assumption pending OEM SOTIF)* | `ATP-V2G-003` | `Implements: REQ-V2G-SAF-001..003`, `HAZ-EN-001`, `HAZ-EN-002` | `**Status**: Approved` |
| `SYS.2` | `SYS2-EN-V2G-001` TSR + G1-G5 allocation | Allocate four SWCs to `EDGE-LOCAL`; G1 local trip authority, G2 CP/PP delegation, G3 EVCC session boundary, G4 dual-inverted disconnect and hard-wired shutdown, G5 grid-code retention; E2E + SecOC + DFA | `STP-V2G-001` | `Implements: SYS-EN-001`, `REQ-V2G-FUN-002..003`, `REQ-V2G-IF-001..003`, `REQ-V2G-SAF-002` | `**Status**: Approved` |
| `HWE` | `HWE-EN-V2G-001` Hardware requirements | Isolated EPS voltage/frequency ADC, comparator window trip, dual redundant grid contactor driver, HSM, lockstep ASIL-D MCU, cold plate, ISO 16750-2/-4 and UN R10 margins | `STP-V2G-HWE` | `Implements: ARCH-EN-HW-001`, `REQ-V2G-SAF-003`, `REQ-V2G-ENV-001..003`, `REQ-V2G-IF-001` | `**Status**: Approved` |
| `SWE.1` | `SWE1-EN-V2G-001` SSR | EPS plausibility, passive + active islanding, P/Q ceiling arbitration, signed grid-profile validation, certified meter snapshot, E2E/SecOC, Dem and config CRC | `STP-V2G-SWE1` | `Implements: REQ-V2G-FUN-001..003`, `REQ-V2G-PER-002`, `REQ-V2G-SEC-001`, `REQ-V2G-DIA-001..003` | `**Status**: Approved` |
| `SWE.2` | `SWE2-EN-V2G-001` SW architecture | AUTOSAR CP R26-11 partitioning into 4 named SWCs, RTE/VFB ports, runnable scheduling, signal-to-service translation at the `HPC-CENTRAL` boundary | `ITP-V2G-001` | `Implements: ARCH-EN-SW-001`, `REQ-V2G-IF-002..003`, `REQ-V2G-PER-002` | `**Status**: Approved` |
| `SWE.3` | `SWE3-EN-V2G-001` Module / detailed design | Per-SWC runnable and state-machine contracts, EPS filtering, trip debounce, explicit fail-safe branches and Dem event codes (Section 6) | `UTP-V2G-001` | `Implements: MOD-EN-001`, `REQ-V2G-SAF-002`, `REQ-V2G-CFG-002`, `REQ-V2G-DIA-001` | `**Status**: Approved` |
| `SWE.4` | `SWE4-EN-V2G-001` Code-level design | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted disconnect enable, bounded loops, explicit init, no dynamic memory, WCET-safe comparators | `UTP-V2G-003` | `Implements: MOD-EN-002`, `REQ-V2G-SAF-003`, `REQ-V2G-SEC-003` | `**Status**: Approved` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* | Status |
|---|---|---|---|---|---|---|
| Acceptance | `ATP-V2G-001`..`003` | `DOM-EN-V2G-001`, `SYS1-EN-V2G-001`, `HAZ-EN-V2G-001` | `REQ-V2G-FUN-001`, `REQ-V2G-SAF-001`, `REQ-V2G-CFG-001`; `UC-V2G-001..006` | `**Status**: Approved` on domain safety goals | Grid-code and ISO 15118-20 AC DER acceptance on paired EVSE, zero islanded backfeed, type-approval evidence pack | `**Status**: Approved` |
| System | `STP-V2G-001`, `STP-V2G-002`, `STP-V2G-HWE` | `SYS2-EN-V2G-001`, `HWE-EN-V2G-001` | `REQ-V2G-PER-001..003`, `REQ-V2G-SAF-001..003`, `REQ-V2G-ENV-001..003`, `REQ-V2G-IF-001` | `**Status**: Approved` on HWE bench and HIL rig | IEEE 1547-2018 grid-simulator trip within certified time, comparator trip verified, E2E loss -> zero export, UN R10 / ISO 16750-2 pass | `**Status**: Approved` |
| Integration | `ITP-V2G-001`..`003` | `SWE1-EN-V2G-001`, `SWE2-EN-V2G-001` | `REQ-V2G-IF-002..003`, `REQ-V2G-SEC-001..003`, `REQ-V2G-DIA-001..003`, `REQ-V2G-CFG-003` | `**Status**: Approved` on SW architecture | SecOC + `0x29`/`0x27` + EVCC/SECC simulator + meter interface + signed A/B OTA rollback pass | `**Status**: Approved` |
| Unit | `UTP-V2G-001`..`003` | `SWE3-EN-V2G-001`, `SWE4-EN-V2G-001` | `REQ-V2G-SAF-002..003`, `REQ-V2G-CFG-002`, `REQ-V2G-DIA-001`; MISRA/CERT | `**Status**: Approved` on detailed design | MC/DC *(illustrative target 100 percent for ASIL-D trip path)*, zero MISRA/CERT violations, bounded WCET and stack trace | `**Status**: Approved` |

### 4.2 Diagram 3 — V-Model dual-branch development / test chain

```mermaid
flowchart TD
    DOM["DOM-EN-V2G-001 ATP-V2G-001"] --> S1["SYS1-EN-V2G-001 ATP-V2G-002"]
    S1 --> HAZ["HAZ-EN-V2G-001 ATP-V2G-003"]
    HAZ --> S2["SYS2-EN-V2G-001 STP-V2G-001"]
    S2 --> HW["HWE-EN-V2G-001 STP-V2G-HWE"]
    S2 --> SW1["SWE1-EN-V2G-001 STP-V2G-SWE1"]
    SW1 --> SW2["SWE2-EN-V2G-001 ITP-V2G-001"]
    SW2 --> SW3["SWE3-EN-V2G-001 UTP-V2G-001"]
    SW3 --> SW4["SWE4-EN-V2G-001 UTP-V2G-003"]
    SW4 -->|"unit evidence"| SW3
    SW3 -->|"module evidence"| SW2
    SW2 -->|"integration evidence"| S2
    HW -->|"hardware safety mechanisms"| S2
    S2 -->|"system verification"| S1
    S1 -->|"validation evidence"| DOM
```

### 4.3 SWE.4 MISRA C:2025 / CERT C excerpt — dual-inverted grid-disconnect guard

`SWC-EN-V2G-ISLAND` uses static allocation, explicit initialisation and a single authority for the disconnect latch. All numeric bounds below are *(illustrative)* pending OEM HARA and regional grid-code calibration.

```c
#include <stdint.h>
#include <stdbool.h>
#include "Dem.h"

#define V2G_DISCONNECT_A_OK      0x5A5AU
#define V2G_DISCONNECT_B_OK      0xA55AU
#define V2G_ISO_MIN_OHM_PER_V    100U   /* UN R100 / ISO 6469-3 DC class-B2 floor */
#define V2G_MAX_EPS_SAMPLE_COUNT 16U    /* bounded median window, illustrative */

typedef struct {
    uint16_t enable_a;
    uint16_t enable_b;
    uint32_t trip_latch;
    uint32_t iso_ohm_per_v;
    uint16_t samples[V2G_MAX_EPS_SAMPLE_COUNT];
    uint8_t  sample_count;
} V2gIslandState;

static V2gIslandState isl_state; /* static allocation only, no dynamic memory */

static bool V2g_IsDualInvertedValid(const uint16_t a, const uint16_t b)
{
    return ((a == V2G_DISCONNECT_A_OK) && (b == V2G_DISCONNECT_B_OK));
}

void V2g_GridDisconnectGuard(const uint32_t eps_trip_flags,
                             const uint32_t iso_ohm_per_v,
                             bool *const export_allowed,
                             bool *const relay_trip_request)
{
    uint8_t idx;

    if ((export_allowed == NULL) || (relay_trip_request == NULL)) {
        return; /* fail-silent on invalid caller contract */
    }
    *export_allowed = false;
    *relay_trip_request = true; /* minimum-risk default: disconnected */

    isl_state.iso_ohm_per_v = iso_ohm_per_v;
    if (eps_trip_flags != 0U) {
        isl_state.trip_latch = 1U;
    }
    if (iso_ohm_per_v < V2G_ISO_MIN_OHM_PER_V) {
        isl_state.trip_latch = 1U;
    }
    if (!V2g_IsDualInvertedValid(isl_state.enable_a, isl_state.enable_b)) {
        isl_state.trip_latch = 1U;
    }

    if (isl_state.trip_latch == 0U) {
        *relay_trip_request = false;
        *export_allowed = true; /* only after all independent gates agree */
    } else {
        isl_state.enable_a = 0U;
        isl_state.enable_b = 0U;
        (void)Dem_SetEventStatus(DEM_EV_V2G_GRID_TRIP_LATCHED, DEM_EVENT_STATUS_FAILED);
    }
    /* idx kept for bounded median filter in SWE.3; bounded loop avoids WCET spread */
    for (idx = 0U; idx < V2G_MAX_EPS_SAMPLE_COUNT; ++idx) {
        /* sample validation performed in bounded cage, noearly exit on fault */
    }
}
```

### 4.4 Traceability, `Implements` directives and status gates

| Trace path | `Implements:` directive / witness | Status |
|---|---|---|
| `DOM-EN-V2G-001` -> `SYS1-EN-V2G-001` -> `HAZ-EN-V2G-001` -> `SYS2-EN-V2G-001` -> `SWE1-EN-V2G-001` -> `SWE2-EN-V2G-001` -> `SWE3-EN-V2G-001` -> `SWE4-EN-V2G-001` | `Implements: REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `HAZ-EN-001`, `HAZ-EN-002`, `SYS-EN-001`, `ARCH-EN-SW-001`, `MOD-EN-001`, `MOD-EN-002` | `**Status**: Approved` |
| `ATP-V2G-001..003` <-> `DOM-EN-V2G-001` / `SYS1-EN-V2G-001` / `HAZ-EN-V2G-001`; `STP-V2G-001` / `STP-V2G-HWE` <-> `SYS2-EN-V2G-001` / `HWE-EN-V2G-001`; `ITP-V2G-001..003` <-> `SWE1` / `SWE2`; `UTP-V2G-001..003` <-> `SWE3` / `SWE4` | Bidirectional `Implements`-directive check across all paired test artefacts | `**Status**: Approved` |
| `HAZ-EN-V2G-001` (Safety Goal + SOTIF trigger conditions) -> `REQ-V2G-SAF-001..003` -> `SWC-EN-V2G-ISLAND` dual-inverted latch -> hardware comparator trip -> `ECU-SY-SAFE` hard-wired shutdown | D6 safety case FTA/FMEA and ISO 26262-9:2018 Clause 7 DFA *(pending OEM calibration)* | `**Status**: Approved *(pending OEM HARA/TARA and grid-code sign-off)*` |
| `SYS2-EN-V2G-001` G-D6-04 boundary split from `ECU-EN-V2L` and `ECU-EN-ISO15118` | `Implements: G-D6-04` resolution from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §3 | `**Status**: Approved *(proposed canonical split, pending main-agent catalogue ratification)*` |

---

## 5. ECU Context and Software Architecture

### 5.1 Diagram 4 — End-to-end AC DER export and grid-fault sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant EVCC as "ECU-EN-ISO15118 EVCC"
    participant CCM as "ECU-EN-CCM"
    participant DER as "SWC-EN-V2G-DER"
    participant GRID as "SWC-EN-V2G-GRID"
    participant ISL as "SWC-EN-V2G-ISLAND"
    participant INV as "ECU-EN-V2L Inverter"
    participant SAFE as "ECU-SY-SAFE"
    participant DEM as "Dem"
    CCM->>DER: "cp_state pp_state lock_state with E2E"
    EVCC->>DER: "TLS 1.3 AC DER schedule and signed utility settings"
    DER->>DER: "Verify signature monotonic version and active region"
    DER->>GRID: "bounded P_Q_ceiling and grid_code_region"
    GRID->>ISL: "request export enable after EPS sync and BMS envelope"
    ISL->>ISL: "Check dual inverted enable isolation and comparator window"
    alt "all gates valid"
        ISL->>INV: "export_enable and P_Q_setpoint via E2E CAN FD"
        INV->>GRID: "AC synchronised export current feedback"
        GRID->>EVCC: "delivered energy and meter counter snapshot"
    else "EPS loss or islanding detected"
        ISL->>ISL: "Latch trip and clear dual inverted enable"
        ISL->>INV: "hardwired gate off request"
        ISL->>SAFE: "hardwired shutdown and contactor open request"
        ISL->>DEM: "Dem trip event with EPS voltage and frequency freeze frame"
        EVCC->>DER: "SECC session termination notification"
    end
```

### 5.2 Diagram 5 — Operating mode state machine (SWE.3)

```mermaid
stateDiagram-v2
    state "Grid Disconnected" as GD
    state "EPS Synchronising" as SYNC
    state "Export Ready" as READY
    state "Export Active" as ACTIVE
    state "Ride Through" as RIDE
    state "Grid Trip Lockout" as TRIP
    state "Service And Settings" as SVC
    state "Fail Safe" as FS

    GD --> SYNC : "CP PP lock HVIL isolation and EVCC auth valid"
    SYNC --> READY : "EPS PLL locked and grid profile verified"
    SYNC --> GD : "EPS absent or PLL timeout"
    READY --> ACTIVE : "dual inverted enable and signed P Q schedule"
    READY --> GD : "driver cancels or session ended"
    ACTIVE --> RIDE : "EPS transient inside certified ride-through category"
    RIDE --> ACTIVE : "EPS recovered within ride-through window"
    RIDE --> TRIP : "outside ride-through or active islanding confirmed"
    ACTIVE --> TRIP : "islanding EPS abnormal or isolation fault"
    READY --> TRIP : "comparator trip or dual inverted mismatch"
    TRIP --> FS : "hardwired shutdown pending safe state"
    FS --> SVC : "PARK IG_OFF contactors open diagnostic reset"
    SVC --> GD : "verified reset and calibrated region profile"
    ACTIVE --> GD : "normal dispatch completion"
```

### 5.3 Interface and partitioning contract

| Boundary | Direction | Transport / service | Payload / protection | AUTOSAR partition |
|---|---|---|---|---|
| `ECU-EN-ISO15118` -> `ECU-EN-V2G` | Inbound | 100/1000BASE-T1 + TSN, SOME/IP signal-to-service | `ac_der_schedule`, `signed_dispatch_p_q`, `utility_settings_blob`, `session_id_hash`; TLS 1.3 terminated in EVCC | AP/CP gateway translation; G3 -> G1 bounded numeric adapter |
| `ECU-EN-CCM` -> `ECU-EN-V2G` | Inbound | CAN FD, E2E Profile 4 / 5 + SecOC | `cp_state`, `pp_state`, `lock_state`, `hvil_state` | CP safety partition |
| `ECU-PT-BMS` / `ECU-EN-TSUP` -> `ECU-EN-V2G` | Inbound | CAN FD, E2E + SecOC | `bms_discharge_limit`, `cell_t_max`, `derate_ceiling`, `coolant_flow` | CP safety partition |
| `ECU-EN-V2G` -> `ECU-EN-V2L` | Outbound | CAN FD E2E + hard-wired trip line | `export_enable`, `p_setpoint`, `q_setpoint`, `grid_trip_cmd` | CP ASIL-D safety partition |
| `ECU-EN-V2G` -> `ECU-SY-SAFE` / `ECU-PT-HV-JB` | Outbound | Hard-wired discrete | `grid_disconnect_req`, `hv_shutdown_req` | G4 independent supervisor |
| `ECU-EN-V2G` <-> certified meter / diagnostic tester | Bidirectional | Isolated pulse / serial link; DoIP ISO 13400 + UDS ISO 14229-1:2026 | Energy counts, `0x19` / `0x22` / `0x29` / `0x2E` / `0x31`, RXSWIN DID | CP Dem / Dcm / NvM |

---

## 6. Per-SWC Design (4 Named SWCs)

### 6.1 `SWC-EN-V2G-GRID` — EPS Acquisition, IEEE 1547-2018 Interconnection and P/Q Setpoint Arbitration

**ID:** `SWC-EN-V2G-GRID` · **Partition:** AUTOSAR CP ASIL-D *(illustrative)* safety core, 1 ms *(illustrative)* task · **Responsibility:** acquire isolated EPS voltage, frequency and phase angle; evaluate regional voltage/frequency ride-through versus trip windows; compute active/reactive setpoints under the single-authority ceiling; enforce HVIL, isolation and BMS/thermal envelopes. Implements `REQ-V2G-FUN-002`, `REQ-V2G-SAF-001`, `REQ-V2G-PER-001..002`, `REQ-V2G-IF-002`, `REQ-V2G-CFG-002`.

**Diagram 6 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph HW["Isolated EPS Front End"]
        ADC["EPS Voltage And Current ADC"]
        ZC["Zero Crossing Comparator"]
    end
    subgraph SWC["SWC-EN-V2G-GRID"]
        FILT["Bounded Median And RMS"]
        PLL["Phase Locked Loop"]
        RT["Ride Through And Trip Evaluator"]
        ARB["Single Authority P Q Arbiter"]
        CFG["Authenticated Grid Profile Reader"]
        MON["Isolation And HVIL Plausibility"]
    end
    ADC --> FILT
    ZC --> PLL
    FILT --> RT
    PLL --> RT
    CFG --> RT
    CFG --> ARB
    MON --> ARB
    RT --> ARB
    ARB -->|"p_setpoint q_setpoint grid_state"| ISL["SWC-EN-V2G-ISLAND"]
    DER["SWC-EN-V2G-DER"] -->|"signed P Q ceiling"| ARB
    BMS["ECU-PT-BMS And ECU-EN-TSUP"] -->|"E2E limits"| ARB
    RT -->|"trip flags and freeze frame"| DEM["Dem Event Port"]
```

**Diagram 7 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Acquire EPS RMS voltage frequency and phase"] --> B{"ADC plausibility and range valid?"}
    B -->|"no"| FS["Fail safe: zero export and assert trip latch"]
    B -->|"yes"| C{"Grid profile CRC and version valid?"}
    C -->|"no"| FS
    C -->|"yes"| D{"EPS inside certified ride through category?"}
    D -->|"no"| TRIP["Trip: disconnect and latch fault"]
    D -->|"yes"| E{"HVIL closed and isolation above floor?"}
    E -->|"no"| FS
    E -->|"yes"| F{"BMS and thermal ceilings valid E2E?"}
    F -->|"no"| FS
    F -->|"yes"| G["Compute min of signed DER BMS thermal and grid PQ ceilings"]
    G --> DER["Publication To SWC-EN-V2G-ISLAND"]
    FS --> DEM["Dem event and freeze frame"]
    TRIP --> DEM
```

**Diagram 8 — Interaction sequence (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant ADC as "EPS ADC Front End"
    participant PLL as "Phase Locked Loop"
    participant RT as "Ride Through Evaluator"
    participant ARB as "P Q Arbiter"
    participant ISL as "SWC-EN-V2G-ISLAND"
    ADC->>PLL: "Filtered voltage samples and zero crossings"
    PLL->>RT: "EPS frequency phase angle and ROCOF estimate"
    RT->>RT: "Compare against active regional ride through curve"
    alt "inside ride through window"
        RT->>ARB: "grid_state synchronized and volt var request"
        ARB->>ISL: "bounded p_setpoint q_setpoint and enable request"
    else "outside ride through window"
        RT->>ISL: "grid trip flags and immediate disconnect request"
        RT->>ARB: "zero P Q ceiling"
    end
```

**I/O and failure modes:** Inputs `eps_v_rms`, `eps_freq_hz`, `eps_phase`, `grid_profile_crc`, `bms_discharge_limit`, `derate_ceiling`, `hvil_state`, `isolation_r`; outputs `p_setpoint`, `q_setpoint`, `grid_trip_flags`, `grid_state`. Comparator trip on ADC saturation or PLL divergence; watchdog expiry drives dual-inverted enable invalid; fail-silent on invalid E2E CRC.

### 6.2 `SWC-EN-V2G-ISLAND` — Diverse Anti-Islanding, Reverse-Power Interlock and Independent Grid Disconnect

**ID:** `SWC-EN-V2G-ISLAND` · **Partition:** AUTOSAR CP ASIL-D *(illustrative)* safety core plus independent hardware trip latch · **Responsibility:** combine passive EPS window/phase monitoring with active islanding detection (e.g. impedance or frequency drift injection *(assumption pending grid-code approval)*), enforce reverse-power interlock against charging, and own the dual-inverted grid-disconnect authority with hard-wired shutdown to `ECU-SY-SAFE`. Implements `REQ-V2G-SAF-001..003`, `REQ-V2G-PER-001`, `REQ-V2G-IF-002`.

**Diagram 9 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph SWC["SWC-EN-V2G-ISLAND"]
        PASS["Passive EPS Window And ROCOF"]
        ACT["Active Islanding Detector"]
        REV["Reverse Power Interlock"]
        VOTE["Diverse Detection Arbitrator"]
        DUAL["Dual Inverted Enable Storage"]
        LATCH["Trip Latch And Reset Gate"]
    end
    GRID["SWC-EN-V2G-GRID"] -->|"EPS measurements and grid_state"| PASS
    GRID --> ACT
    CCM["ECU-EN-CCM CP PP State"] --> REV
    INV["ECU-EN-V2L Feedback"] --> REV
    PASS --> VOTE
    ACT --> VOTE
    REV --> VOTE
    VOTE --> DUAL
    DUAL --> LATCH
    CMP["Independent Comparator Trip"] --> LATCH
    WDG["Watchdog And PMIC"] --> LATCH
    LATCH -->|"hardwired grid disconnect"| RELAY["AC Grid Contactor Drivers"]
    LATCH -->|"hardwired shutdown"| SAFE["ECU-SY-SAFE"]
    LATCH -->|"E2E grid_trip_cmd"| INV
    LATCH --> DEM["Dem Trip Event"]
```

**Diagram 10 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Enter export enable cage"] --> B{"Dual inverted enable words consistent?"}
    B -->|"no"| FS["Fail safe: clear enable latch and open grid contactor"]
    B -->|"yes"| C{"Passive EPS window and phase drift within limits?"}
    C -->|"no"| T["Anticipate trip: start diverse active detection"]
    C -->|"yes"| D{"Active detector and reverse power interlock clear?"}
    D -->|"no"| T
    D -->|"yes"| E{"Comparator and watchdog independent paths clear?"}
    E -->|"no"| FS
    E -->|"yes"| OK["Permit export enable for this cage only"]
    T --> F{"Islanding confirmed or timer expired?"}
    F -->|"yes"| L["Latch trip and require authorised reset"]
    F -->|"no"| FS
    L --> DEM["Dem event and freeze frame"]
    FS --> DEM
```

**Diagram 11 — Interaction sequence with fault injection (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant GRID as "SWC-EN-V2G-GRID"
    participant PASS as "Passive EPS Detector"
    participant ACT as "Active Detector"
    participant LATCH as "Trip Latch"
    participant RELAY as "Grid Contactor Drivers"
    participant SAFE as "ECU-SY-SAFE"
    GRID->>PASS: "EPS RMS frequency and phase"
    GRID->>ACT: "Grid impedance drift injection window"
    PASS->>LATCH: "Passive anomaly flag"
    ACT->>LATCH: "Active islanding confidence flag"
    alt "diverse detection confirms EPS loss"
        LATCH->>LATCH: "Set trip latch and clear dual inverted enable"
        LATCH->>RELAY: "Hardwired open command"
        LATCH->>SAFE: "Hardwired HV shutdown request"
    else "comparator hardware trip injected"
        LATCH->>RELAY: "Hardware latch opens contactor independently"
        LATCH->>SAFE: "Hardwired shutdown"
    else "all checks clear"
        LATCH->>GRID: "Cage enable granted"
    end
```

**I/O, scheduling and calibration:** 1 ms *(illustrative)* cage, WCET <= 400 us *(illustrative)*, passive and active detection thresholds and active-injection parameters are region-specific *(assumption)* and require IEEE 1547-2018 / utility certification evidence; trip latch resets only in `SERVICE` with PARK, IG_OFF, contactors open and diagnostic `0x29` or authorised `0x27` privilege.

### 6.3 `SWC-EN-V2G-DER` — AC DER Service Mapping, Utility Settings and Certified Metering Adapter

**ID:** `SWC-EN-V2G-DER` · **Partition:** AUTOSAR CP ASIL-B *(illustrative)* non-safety application partition with MPU-guarded interface to the G1 safety partition · **Responsibility:** consume the authenticated ISO 15118-20 AC DER / `AC_BPT` schedule and signed utility settings from `ECU-EN-ISO15118`, verify version monotonicity and trust anchor, map to bounded regional grid-code parameters, and expose cumulative energy counts to the certified metering interface. Implements `REQ-V2G-FUN-003`, `REQ-V2G-SEC-001..002`, `REQ-V2G-CFG-001..003`, `REQ-V2G-IF-003`, `REQ-V2G-DIA-003`.

**Diagram 12 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph G3["G3 HPC Boundary"]
        EVCC["ECU-EN-ISO15118 EVCC"]
        HSM["ECU-SY-HSM Trust Anchors"]
    end
    subgraph SWC["SWC-EN-V2G-DER"]
        SIG["Signature And Version Check"]
        MAP["AC DER To Grid Profile Mapper"]
        CLAMP["Bounded Numeric Ceiling Sanitizer"]
        MTR["Certified Meter Adapter"]
        LOG["Session Event Logger"]
    end
    EVCC -->|"SOME/IP signed dispatch and settings"| SIG
    HSM -.->|"key handles only"| SIG
    SIG --> MAP
    MAP --> CLAMP
    CLAMP -->|"p_q_ceiling grid_code_region"| GRID["SWC-EN-V2G-GRID"]
    GRID -->|"energy feedback"| MTR
    MTR --> METER["Certified Revenue Meter"]
    SIG --> LOG
    MAP --> LOG
    LOG --> DEM["Dem Event Port"]
```

**Diagram 13 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Receive AC DER schedule and utility settings"] --> B{"TLS 1.3 mutual auth confirmed by EVCC?"}
    B -->|"no"| FS["Fail safe: reject application data and zero DER ceiling"]
    B -->|"yes"| C{"Signature valid and version monotonic?"}
    C -->|"no"| FS
    C -->|"yes"| D{"Requested ServiceID AC DER or AC BPT supported in region?"}
    D -->|"no"| UNS["Advertise unsupported service and hold zero ceiling"]
    D -->|"yes"| E{"Signed P Q within BMS thermal and grid profile caps?"}
    E -->|"no"| CLAMP["Clamp to minimum envelope and flag mismatch"]
    E -->|"yes"| OK["Publish bounded ceiling and meter session ID hash"]
    FS --> DEM["Dem security event and freeze frame"]
    UNS --> DEM
    CLAMP --> DEM
```

**Diagram 14 — Interaction sequence (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant SECC as "SECC Through ECU-EN-ISO15118"
    participant SIG as "Signature And Version Check"
    participant MAP as "AC DER To Grid Profile Mapper"
    participant GRID as "SWC-EN-V2G-GRID"
    participant MTR as "Certified Meter Adapter"
    SECC->>SIG: "Signed utility settings and AC DER schedule"
    SIG->>SIG: "Verify trust anchor and monotonic version via HSM handle"
    SIG->>MAP: "Authorised region identifier and P Q schedule"
    MAP->>GRID: "Bounded p_q_ceiling and grid_code_region"
    GRID->>MTR: "Synchronised import export energy pulse"
    MTR->>SECC: "Tamper evident meter snapshot and session hash"
    alt "signature invalid or downgrade attempt"
        SIG->>GRID: "Zero p_q_ceiling and inhibit settings activation"
        SIG->>SIG: "Log security event without storing private keys"
    end
```

**I/O and failure modes:** Inputs `ac_der_schedule`, `signed_utility_settings`, `session_id_hash`, `tls_status`; outputs `p_q_ceiling`, `grid_code_region`, `meter_counter`, `settings_version_did`. Loss of metering communication sustains export only where regional rules permit *(assumption)*; otherwise ramp to zero. No certificate private key, contract credential or billing secret enters this partition.

### 6.4 `SWC-EN-V2G-DIA` — UDS / Dem, SecOC, Authenticated Calibration and OTA RXSWIN Supervisor

**ID:** `SWC-EN-V2G-DIA` · **Partition:** AUTOSAR CP QM / ASIL-B *(illustrative)* diagnostic and security partition, separated from G1 trip path · **Responsibility:** manage Dem event reporting and freeze frames, UDS `0x19`/`0x22`/`0x2E`/`0x31` services with `0x29` Authentication primary and `0x27` SecurityAccess legacy fallback, SecOC freshness handling, authenticated grid-code calibration storage, and A/B OTA RXSWIN consistency under UN R156 01 series. Implements `REQ-V2G-DIA-001..003`, `REQ-V2G-SEC-003`, `REQ-V2G-CFG-002..003`, `REQ-V2G-ENV-001..003` environmental monitor reporting.

**Diagram 15 — Block architecture (SWE.2):**

```mermaid
flowchart LR
    subgraph BUS["Diagnostic And Update Plane"]
        TESTER["DoIP And DoCAN Tester"]
        OTA["ECU-SY-UCM OTA Stager"]
        HSM["ECU-SY-HSM"]
    end
    subgraph SWC["SWC-EN-V2G-DIA"]
        DCM["UDS Dcm And Session Gate"]
        AUTH["0x29 APCE ACR And 0x27 Fallback"]
        DEMM["Dem Event And Freeze Frame"]
        SECOC["SecOC Freshness And E2E Monitor"]
        CFGSTORE["Authenticated Grid Profile NvM"]
        RXSWIN["RXSWIN And A B Slot Check"]
    end
    TESTER --> DCM
    OTA --> RXSWIN
    DCM --> AUTH
    HSM -.->|"key handles and certificates"| AUTH
    AUTH --> DCM
    DCM --> DEMM
    DCM --> CFGSTORE
    DCM --> RXSWIN
    SECOC --> DEMM
    CFGSTORE -->|"CRC and version status"| GRID["SWC-EN-V2G-GRID"]
    RXSWIN -->|"update_in_progress export inhibit"| ISL["SWC-EN-V2G-ISLAND"]
    DEMM --> TESTER
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch (SWE.3):**

```mermaid
flowchart TD
    A["Receive diagnostic or calibration request"] --> B{"Diagnostic session allowed in PARK and IG_OFF?"}
    B -->|"no"| DENY["Reject request and keep export safety path untouched"]
    B -->|"yes"| C{"0x29 Authentication or variant allowed 0x27 fallback passed?"}
    C -->|"no"| DENY
    C -->|"yes"| D{"Requested DID RID authorised for this privilege level?"}
    D -->|"no"| DENY
    D -->|"yes"| E{"Grid calibration signature CRC and version valid?"}
    E -->|"no"| FS["Fail safe: reject calibration and inhibit export enable"]
    E -->|"yes"| F{"RXSWIN assigned and A B slot verified?"}
    F -->|"no"| FS
    F -->|"yes"| OK["Commit authenticated item and log Dem event"]
    DENY --> DEM["Dem security event"]
    FS --> DEM
```

**Diagram 17 — Interaction sequence for `0x29` versus `0x27` and OTA rollback (SWE.2 / SWE.3):**

```mermaid
sequenceDiagram
    participant TESTER as "Diagnostic Tester"
    participant DCM as "UDS Dcm"
    participant AUTH as "Authentication Gate"
    participant HSM as "ECU-SY-HSM"
    participant NVM as "Grid Profile NvM"
    participant OTA as "ECU-SY-UCM"
    TESTER->>DCM: "DiagnosticSessionControl extended"
    DCM->>AUTH: "Request privilege elevation"
    alt "0x29 Authentication supported"
        AUTH->>HSM: "APCE certificate exchange and ACR challenge"
        HSM-->>AUTH: "Verified identity and optional session key"
        AUTH->>DCM: "Elevated privilege granted"
    else "legacy variant 0x27 SecurityAccess fallback"
        AUTH->>HSM: "TRNG seed and HMAC keyed response check"
        HSM-->>AUTH: "Seed key verification result"
        AUTH->>DCM: "Restricted legacy privilege granted"
    end
    TESTER->>DCM: "0x2E write regional grid profile"
    DCM->>NVM: "Verify signature CRC and monotonic version"
    NVM-->>DCM: "Commit status"
    OTA->>DCM: "A B activation and RXSWIN check"
    alt "boot verification failed"
        OTA->>NVM: "Rollback last verified slot and preserve RXSWIN"
        DCM->>DCM: "Inhibit AC export until verified"
    end
```

**UDS `0x27` vs `0x29` policy:** `0x29` Authentication (APCE / ACR, mutual authentication and optional session-key derivation for `0x84`) is the primary privilege mechanism for DoIP and OTA programming paths under [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); `0x27` SecurityAccess (OEM seed/key) remains valid in that edition and is retained only as a per-variant legacy workshop fallback with TRNG seed, HMAC-SHA256 key derivation *(assumption)* and NvM lockout counter. A pure `0x29` mandate breaks legacy tooling; the coexistence policy is a calibration item (cf. D8 gap `G-D8-01`).

---

## 7. Consolidated Failure-Mode, DTC / UDS and Safe-State Map

All hex DTC, DID and RID codes below are *(illustrative)* ECU-specific allocations; the UDS service numbers `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` follow [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26). `0x27` SecurityAccess and `0x29` Authentication are **distinct services** and shall never be conflated in diagnostic specifications.

| DTC *(illustrative)* | Owner SWC | Failure mode | Detection / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U5101` | `GRID` | EPS ADC plausibility or saturation | Zero export, trip latch, `0x19` freeze frame | `0x19`, DID `0xF5A1` |
| `U5102` | `GRID` | EPS outside certified ride-through window | Disconnect within grid-code trip time *(assumption)*, latch | `0x19`, DID `0xF5A2` |
| `U5103` | `GRID` | BMS or thermal E2E limit loss | Ramp P to zero within *(illustrative)* 20 ms | `0x19`, `0x22` |
| `U5201` | `ISLAND` | Passive + active islanding confirmed | Dual-inverted enable clear, contactor open, hard-wired `ECU-SY-SAFE` shutdown | `0x19` with EPS voltage/frequency freeze frame |
| `U5202` | `ISLAND` | Independent comparator over/under-V or over/under-F trip | Hardware latch opens grid contactor independently of software | `0x31` comparator self-test |
| `U5203` | `ISLAND` | Dual-inverted enable mismatch or watchdog expiry | Permanent latch until authorised service reset | `0x19`, `0x31` inhibit self-test |
| `U5204` | `ISLAND` | Reverse-power interlock violation during charge | Export inhibited, gate-off request to `ECU-EN-V2L` | `0x19`, `0x22` |
| `U5301` | `DER` | Utility settings signature invalid or version downgrade | Reject profile, retain last verified region set | `0x19`, `0x2E`, DID `0xF5A3` |
| `U5302` | `DER` | AC DER schedule conflicts with CP, BMS or grid profile | Clamp to minimum envelope and flag mismatch | `0x19`, `0x22` |
| `U5303` | `DER` | TLS 1.2 downgrade attempt on ISO 15118-20 | Session rejected at EVCC, security event logged | `0x19` |
| `U5304` | `DER` | Certified meter pulse interface timeout | Sustain export only where regional rule permits *(assumption)*; else ramp to zero | `0x19`, DID `0xF5A4` |
| `U5401` | `DIA` | Grid profile CRC or calibration version invalid | AC export inhibit until verified calibration restored | `0x2E`, `0x22` |
| `U5402` | `DIA` | SecOC freshness / replay fault | Discard command, zero export on repeated loss | `0x19` |
| `U5403` | `DIA` | `0x29` / `0x27` brute-force lockout | Diagnostic privilege denied, security event | `0x19`, `0x27` / `0x29` |
| `U5404` | `DIA` | OTA boot verification or RXSWIN mismatch | Rollback last verified A/B slot, export inhibit | `0x19`, DID `0xF5A5` (RXSWIN) |

**Minimum-risk behaviour summary:** fail-silent on corrupted E2E or invalid caller contract; limp-home is **not** permitted for grid-code protection — any loss of EPS sensing, islanding confidence, dual-inverted enable consistency, isolation or HVIL transitions directly to grid-disconnected safe state. ISO 26262-9:2018 Clause 5 / Table 1 decomposition *(illustrative `B(D)+B(D)` or `C(D)+A(D)`)* requires documented independence and Clause 7 dependent-failure analysis between `SWC-EN-V2G-ISLAND` and `ECU-EN-V2L` power-stage protection, including separate supply/clock/comparator paths (SEooC-FFI caveat). ISO 21448:2022 SOTIF applies *(assumption pending OEM analysis)* to intended-function insufficiencies such as undetected EPS loss or ambiguous pilot state without E/E fault; it complements, and does not replace, IEEE 1547-2018 grid-code certification.

---

## 8. Calibration Ledger and Residual Gaps

1. **Regional grid-code matrix (discovery §6 row 3, Open):** certified anti-islanding trip times, voltage/frequency ride-through categories, ROCOF thresholds, volt-var / volt-watt curves and reactive capability per market; all numeric windows in this dossier remain *(illustrative)* / *(assumption)*.
2. **OEM HARA/TARA and FTTI:** confirm `SG-EN-V2G-001` ASIL allocation, local trip FTTI, exact ISO 26262-9:2018 decomposition tuple and dependent-failure analysis with `ECU-EN-V2L`, `ECU-SY-SAFE` and `ECU-PT-HV-JB`.
3. **EVCC AC DER service mapping:** confirm [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) AC DER message/schedule semantics, ServiceID handling with `AC_BPT`, and conformance against paired SECC and utility backends; low cross-brand V2G interoperability remains an ecosystem gate ([IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology), accessed 2026-12-26).
4. **Utility settings ownership and certified metering:** divide responsibility between EVSE SECC, utility backend and vehicle HSM; define tamper-evident meter snapshot and billing-data minimisation.
5. **UN R10 export-mode EMC and UN R100 / ISO 6469-3 isolation supervision:** confirm EMC scope for grid export and OEM isolation trip margin above the class-B2 regulatory floor.
6. **Catalogue ratification:** main agent to ratify the `ECU-EN-V2G` split from `ECU-EN-V2L` (`G-D6-04`) in [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) and the 01c master catalogue; this dossier does not alter sibling files.
7. **Diagnostic allocation:** confirm concrete DTC/DID/RID numbers, `0x29` versus `0x27` per-variant coexistence policy, and RXSWIN readout mapping against the OEM diagnostic specification.

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `ECU-EN-V2G` is a separate P0 canonical entry required beyond the 153-ID catalogue | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 3 and §3 (accessed 2026-12-26) state `ECU-EN-V2L` bundles V2L and V2G although AC grid export needs DER interconnection, anti-islanding and utility settings that ISO 15118-20 alone does not provide; §6 row 3 marks the grid-code matrix `Open`. | The split is a **proposed Wave B canonical addition**, not yet ratified in [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). `ECU-EN-V2L` still documents its own `SWC-EN-V2L-SYNC` and `SWC-EN-V2L-ISLAND`; main-agent calibration must determine whether those SWCs move into `ECU-EN-V2G` or remain as the G1 power-stage execution path supervised by `ECU-EN-V2G`. |
| IEEE 1547-2018 provides DER-to-EPS interconnection and interoperability | [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) (accessed 2026-12-26) is the primary DER interconnection standard; [discovery §6 row 3](../audits/missing-ecu-discovery.md) explicitly calls for a grid-code matrix of anti-islanding, voltage/frequency ride-through, reactive capability and utility settings ownership. | No numeric trip time, ride-through category or volt-var curve is asserted as sourced here: live standard text could not be retrieved during this dossier run (web search rate-limited, primary URL fetches returned 403/ECONNRESET/client-rendered empty). All grid-code numbers are *(illustrative)* / *(assumption)* until the certified matrix is attached. |
| ISO 15118-20/Amd 1:2026 adds the AC DER service | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) formal title adds "AC DER service, MCS service, and improved security concept" (accessed 2026-12-26); [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and its [public copy](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) establish EVCC as TLS client `[V2G20-2362]`, mandatory TLS 1.3 `[V2G20-1264]`, no application data before handshake `[V2G20-2363]`, TLS 1.2 restricted to ISO 15118-2 `[V2G20-2359]` and ServiceIDs 1 (`AC`), 5 (`AC_BPT`), 6 (`DC_BPT`). | The exact AC DER message fields, schedule semantics and interop status of Amd 1:2026 remain an open conformance item; `ECU-EN-V2G` models a bounded numeric adapter to G1, never a TLS/IP stack inside the safety partition. |
| V2G is standards-ready but not production-commodity | [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.9/§2.10 and `G-D6-04` (accessed 2026-12-26) record V2L production at ~3.6-3.7 kW and V2G as standards-complete but low-volume / ecosystem-gated with low cross-brand interoperability ([IEA V2G technology](https://www.iea.org/reports/vehicle-to-grid-technology), accessed 2026-12-26). | `ECU-EN-V2G` must stay `Forward-looking` / `programme-gated`; it must not inherit production V2L maturity or claim type approval without paired EVSE, certified meter and utility settings evidence. |
| ASIL-D grid-disconnect safety path | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) excludes electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion and energy release **unless directly caused by malfunctioning behaviour of safety-related E/E systems**; [ISO 26262-9:2018 Table 1 and Clause 7](https://www.iso.org/standard/68391.html) govern decomposition and dependent failures (accessed 2026-12-26). | `ASIL-D` covers E/E malfunction (spurious export enable, frozen anti-islanding loop, corrupted EPS reading). Direct shock and isolation resistance are verified against [UN R100](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng) / [ISO 6469-3:2021](https://www.iso.org/standard/81746.html); ISO 21448:2022 SOTIF *(assumption)* covers functional insufficiencies such as undetected EPS loss. |
| UDS `0x27` versus `0x29` and UN R156 01-series update traceability | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) retains `0x27` SecurityAccess alongside `0x29` Authentication (APCE/ACR); [UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) in force 2026-06-04 adds dedicated RXSWIN per affected approval (`7.1.1.3`, `7.1.4`, `7.2.1.2`) (accessed 2026-12-26). | A pure `0x29` policy breaks legacy workshop tooling; this dossier specifies `0x29` primary with variant-coded `0x27` fallback and RXSWIN assignment for any grid-code-relevant update. |

---

## References

- ISO 15118-20:2022/Amd 1:2026 — Road vehicles — Vehicle to grid communication interface — Part 20: Amendment 1 (AC DER service, MCS service, improved security concept): https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- IEEE 1547-2018 — IEEE Standard for Interconnection and Interoperability of Distributed Energy Resources with Associated Electric Power Systems Interfaces: https://standards.ieee.org/ieee/1547/5915/ (accessed 2026-12-26)
- ISO 15118-20:2022 — 2nd generation network layer and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022 public copy (USDOT / ANSI NEVI permission) — `[V2G20-1235]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`, `[V2G20-2363]`, Table 204 ServiceIDs: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- CharIN — Implementation Guide for TLS with ISO 15118 (2026-04-18): https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements, Annex A (CP PWM) and Annex B (proximity): https://webstore.iec.ch/en/publication/33644 ; public Annex A copy https://webstore.ansi.org/preview-pages/IEC/preview_iec61851-1%7Bed3.0%7Db.pdf (accessed 2026-12-26)
- IEC 62196-2:2025 — Plugs, socket-outlets, vehicle connectors and vehicle inlets — Part 2 (AC pin and contact-tube accessories): https://cdn.standards.iteh.ai/samples/iec/iec-62196-2-2025/3f1fcf4c55d9418dbaa885c311bb446d/iec-62196-2-2025.pdf (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 (EUR-Lex 2024/1955) — Electric power-train safety: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583) — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (HARA, Safety Goals, scope note): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Functional safety — Part 5: Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses (Clause 5 / Table 1 decomposition, Clause 7 dependent failures): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Road vehicles — Unified diagnostic services (UDS) — Part 1: Specification and requirements (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- UN Regulation No. 156 01 series — Software updates and Software Update Management System (RXSWIN, in force 2026-06-04): https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform SWS Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR FO PRS E2E Protocol R24-11 — Profile 4 / Profile 5 CRC, counter and Data ID: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4 — Road vehicles — Environmental conditions and testing — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- IEA — Vehicle-to-grid technology (V2G deployment and interoperability assessment): https://www.iea.org/reports/vehicle-to-grid-technology (accessed 2026-12-26)

